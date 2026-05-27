let dashM = new Date().getMonth();
let dashY = new Date().getFullYear();

function initDashboard() {
  document.getElementById('dash-label').textContent = window.monthLabel(dashM, dashY);
  loadDashboard();

  document.getElementById('dash-prev').addEventListener('click', () => {
    if (dashM === 0) { dashM = 11; dashY--; } else dashM--;
    document.getElementById('dash-label').textContent = window.monthLabel(dashM, dashY);
    loadDashboard();
  });
  document.getElementById('dash-next').addEventListener('click', () => {
    if (dashM === 11) { dashM = 0; dashY++; } else dashM++;
    document.getElementById('dash-label').textContent = window.monthLabel(dashM, dashY);
    loadDashboard();
  });
}

async function loadDashboard() {
  const el = document.getElementById('dashboard-content');
  el.innerHTML = '<div class="loading">Cargando...</div>';

  const { start, end } = window.monthRange(dashM, dashY);

  const [
    { data: ventas },
    { data: gastos },
    { data: config },
  ] = await Promise.all([
    window.db.from('ventas').select('cantidad, producto:productos(nombre, precio, costo)').gte('fecha', start).lte('fecha', end),
    window.db.from('gastos_extras').select('monto').gte('fecha', start).lte('fecha', end),
    window.db.from('configuracion').select('clave, valor'),
  ]);

  const gastoFijo      = config?.find(c => c.clave === 'gasto_fijo_mensual')?.valor ?? 100000;
  const totalVentas    = (ventas || []).reduce((s, v) => s + (v.producto?.precio ?? 0) * v.cantidad, 0);
  const totalCostos    = (ventas || []).reduce((s, v) => s + (v.producto?.costo  ?? 0) * v.cantidad, 0);
  const totalUnidades  = (ventas || []).reduce((s, v) => s + v.cantidad, 0);
  const gananciaBruta  = totalVentas - totalCostos;
  const gastosExtras   = (gastos  || []).reduce((s, g) => s + g.monto, 0);
  const gastosOp       = gastoFijo + gastosExtras;
  const utilidadNeta   = gananciaBruta - gastosOp;
  const margen         = totalVentas > 0 ? Math.round(gananciaBruta / totalVentas * 100) : 0;

  // 50/30/20
  const reinversion = Math.max(0, utilidadNeta * 0.5);
  const sueldo      = Math.max(0, utilidadNeta * 0.3);
  const ahorro      = Math.max(0, utilidadNeta * 0.2);

  // Punto de equilibrio
  const ganPorUnidad = totalUnidades > 0 ? gananciaBruta / totalUnidades : 0;
  const peUnidades   = ganPorUnidad > 0 ? Math.ceil(gastosOp / ganPorUnidad) : null;
  const peGs         = totalVentas > 0 && gananciaBruta > 0 ? Math.ceil(gastosOp / (gananciaBruta / totalVentas)) : null;

  // Top productos
  const byProducto = {};
  (ventas || []).forEach(v => {
    const n = v.producto?.nombre ?? 'Desconocido';
    if (!byProducto[n]) byProducto[n] = { u: 0, ing: 0 };
    byProducto[n].u   += v.cantidad;
    byProducto[n].ing += (v.producto?.precio ?? 0) * v.cantidad;
  });
  const top = Object.entries(byProducto).sort((a, b) => b[1].ing - a[1].ing).slice(0, 5);

  el.innerHTML = `
    <!-- KPIs -->
    <div class="kpi-grid">
      <div class="kpi-card">
        <span class="kpi-label">Total ventas</span>
        <span class="kpi-value">${window.fmt(totalVentas)}</span>
        <span class="kpi-sub">${window.fmtNum(totalUnidades)} unidades</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Costos directos</span>
        <span class="kpi-value text-dim">${window.fmt(totalCostos)}</span>
      </div>
      <div class="kpi-card ${gananciaBruta >= 0 ? 'kpi-green' : 'kpi-red'}">
        <span class="kpi-label">Ganancia bruta</span>
        <span class="kpi-value">${window.fmt(gananciaBruta)}</span>
        <span class="kpi-sub">Margen: ${margen}%</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Gastos operativos</span>
        <span class="kpi-value text-dim">${window.fmt(gastosOp)}</span>
        <span class="kpi-sub">Fijo ${window.fmt(gastoFijo)} + Extras ${window.fmt(gastosExtras)}</span>
      </div>
      <div class="kpi-card ${utilidadNeta >= 0 ? 'kpi-neon' : 'kpi-red'} kpi-large">
        <span class="kpi-label">Utilidad neta</span>
        <span class="kpi-value" style="font-size:2rem">${window.fmt(utilidadNeta)}</span>
      </div>
    </div>

    <!-- 50/30/20 -->
    ${utilidadNeta > 0 ? `
    <div class="card" style="margin-top:1.5rem">
      <div class="card-title">Modelo 50 / 30 / 20</div>
      <div class="split-grid">
        <div class="split-item">
          <span class="split-pct">50%</span>
          <span class="split-label">Reinversión</span>
          <span class="split-value">${window.fmt(reinversion)}</span>
        </div>
        <div class="split-item">
          <span class="split-pct">30%</span>
          <span class="split-label">Tu sueldo</span>
          <span class="split-value">${window.fmt(sueldo)}</span>
        </div>
        <div class="split-item">
          <span class="split-pct">20%</span>
          <span class="split-label">Ahorro / fondo</span>
          <span class="split-value">${window.fmt(ahorro)}</span>
        </div>
      </div>
    </div>
    ` : `
    <div class="card warn-card" style="margin-top:1.5rem">
      ⚠️ La utilidad neta es ${utilidadNeta === 0 ? 'cero' : 'negativa'}. Registrá ventas para ver el modelo 50/30/20.
    </div>
    `}

    <!-- Punto de equilibrio -->
    <div class="card" style="margin-top:1.5rem">
      <div class="card-title">Punto de equilibrio</div>
      ${peUnidades !== null ? `
        <div class="eq-grid">
          <div class="eq-item">
            <span class="eq-label">Unidades necesarias</span>
            <span class="eq-value">${window.fmtNum(peUnidades)} und.</span>
          </div>
          <div class="eq-item">
            <span class="eq-label">Ventas necesarias en Gs</span>
            <span class="eq-value">${window.fmt(peGs)}</span>
          </div>
          <div class="eq-item">
            <span class="eq-label">Ganancia por unidad (prom.)</span>
            <span class="eq-value">${window.fmt(Math.round(ganPorUnidad))}</span>
          </div>
        </div>
        <p style="margin-top:.875rem;font-size:.85rem;color:${totalUnidades >= peUnidades ? 'var(--neon)' : 'var(--dim)'}">
          ${totalUnidades >= peUnidades
            ? '✅ ¡Ya superaste el punto de equilibrio este mes!'
            : `Faltan ${window.fmtNum(peUnidades - totalUnidades)} unidades para cubrir gastos.`}
        </p>
      ` : '<p class="text-dim" style="font-size:.875rem">Sin ventas suficientes para calcular.</p>'}
    </div>

    <!-- Top productos -->
    ${top.length > 0 ? `
    <div class="card" style="margin-top:1.5rem">
      <div class="card-title">Top productos del mes</div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Producto</th><th>Unidades</th><th>Ingresos</th></tr></thead>
          <tbody>
            ${top.map(([nombre, d]) => `
              <tr>
                <td>${nombre}</td>
                <td>${window.fmtNum(d.u)}</td>
                <td>${window.fmt(d.ing)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
    ` : ''}
  `;
}
