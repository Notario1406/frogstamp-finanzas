let repM = new Date().getMonth();
let repY = new Date().getFullYear();
let repSnapshot = { ventas: [], gastos: [], gastoFijo: 100000 };

function initReportes() {
  document.getElementById('rep-label').textContent = window.monthLabel(repM, repY);
  loadReportes();

  document.getElementById('rep-prev').addEventListener('click', () => {
    if (repM === 0) { repM = 11; repY--; } else repM--;
    document.getElementById('rep-label').textContent = window.monthLabel(repM, repY);
    loadReportes();
  });
  document.getElementById('rep-next').addEventListener('click', () => {
    if (repM === 11) { repM = 0; repY++; } else repM++;
    document.getElementById('rep-label').textContent = window.monthLabel(repM, repY);
    loadReportes();
  });

  document.getElementById('btn-export-csv').addEventListener('click', exportCSV);
}

async function loadReportes() {
  const el = document.getElementById('reportes-content');
  el.innerHTML = '<div class="loading">Cargando...</div>';

  const { start, end } = window.monthRange(repM, repY);

  const [
    { data: ventas },
    { data: gastos },
    { data: config },
  ] = await Promise.all([
    window.db.from('ventas').select('id, cantidad, fecha, producto:productos(nombre, precio, costo)').gte('fecha', start).lte('fecha', end).order('fecha', { ascending: false }),
    window.db.from('gastos_extras').select('*').gte('fecha', start).lte('fecha', end).order('fecha', { ascending: false }),
    window.db.from('configuracion').select('clave, valor'),
  ]);

  const gastoFijo     = config?.find(c => c.clave === 'gasto_fijo_mensual')?.valor ?? 100000;
  const totalVentas   = (ventas || []).reduce((s, v) => s + (v.producto?.precio ?? 0) * v.cantidad, 0);
  const totalCostos   = (ventas || []).reduce((s, v) => s + (v.producto?.costo  ?? 0) * v.cantidad, 0);
  const totalUnidades = (ventas || []).reduce((s, v) => s + v.cantidad, 0);
  const gananciaBruta = totalVentas - totalCostos;
  const gastosExtras  = (gastos || []).reduce((s, g) => s + g.monto, 0);
  const gastosOp      = gastoFijo + gastosExtras;
  const utilidadNeta  = gananciaBruta - gastosOp;

  repSnapshot = { ventas: ventas || [], gastos: gastos || [], gastoFijo };

  const color = (n) => n >= 0 ? 'var(--neon)' : 'var(--red)';

  el.innerHTML = `
    <!-- Resumen financiero -->
    <div class="card" style="margin-bottom:1.5rem">
      <div class="card-title">Resumen — ${window.monthLabel(repM, repY)}</div>
      <div class="table-wrap">
        <table class="data-table">
          <tbody>
            <tr><td>Total ventas</td>                         <td style="text-align:right;font-weight:700">${window.fmt(totalVentas)}</td></tr>
            <tr><td style="color:var(--dim)">Unidades vendidas</td>                    <td style="text-align:right">${window.fmtNum(totalUnidades)}</td></tr>
            <tr><td style="color:var(--dim)">Costos directos</td>                      <td style="text-align:right;color:var(--red)">− ${window.fmt(totalCostos)}</td></tr>
            <tr><td style="font-weight:600">Ganancia bruta</td>                        <td style="text-align:right;font-weight:700;color:${color(gananciaBruta)}">${window.fmt(gananciaBruta)}</td></tr>
            <tr><td style="color:var(--dim)">Gasto fijo mensual</td>                   <td style="text-align:right;color:var(--red)">− ${window.fmt(gastoFijo)}</td></tr>
            <tr><td style="color:var(--dim)">Gastos extras</td>                        <td style="text-align:right;color:var(--red)">− ${window.fmt(gastosExtras)}</td></tr>
            <tr style="border-top:2px solid var(--border)">
              <td style="font-weight:800;font-size:1.05rem">Utilidad neta</td>
              <td style="text-align:right;font-weight:900;font-size:1.2rem;color:${color(utilidadNeta)}">${window.fmt(utilidadNeta)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Detalle ventas -->
    <div class="card" style="margin-bottom:1.5rem">
      <div class="card-title">Detalle de ventas (${(ventas || []).length} registros)</div>
      ${ventas?.length ? `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Fecha</th><th>Producto</th><th>Cant.</th><th>Precio unit.</th><th>Total</th></tr></thead>
            <tbody>
              ${ventas.map(v => `
                <tr>
                  <td>${v.fecha}</td>
                  <td>${v.producto?.nombre ?? '—'}</td>
                  <td>${v.cantidad}</td>
                  <td>${window.fmt(v.producto?.precio ?? 0)}</td>
                  <td style="font-weight:600">${window.fmt((v.producto?.precio ?? 0) * v.cantidad)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : '<p class="empty-state">Sin ventas.</p>'}
    </div>

    <!-- Detalle gastos -->
    <div class="card">
      <div class="card-title">Gastos extras (${(gastos || []).length} registros)</div>
      ${gastos?.length ? `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Fecha</th><th>Concepto</th><th>Monto</th></tr></thead>
            <tbody>
              ${gastos.map(g => `
                <tr>
                  <td>${g.fecha}</td>
                  <td>${g.concepto}</td>
                  <td style="color:var(--red)">${window.fmt(g.monto)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : '<p class="empty-state">Sin gastos extras.</p>'}
    </div>
  `;
}

function exportCSV() {
  const { ventas, gastos, gastoFijo } = repSnapshot;
  const totalVentas   = ventas.reduce((s, v) => s + (v.producto?.precio ?? 0) * v.cantidad, 0);
  const totalCostos   = ventas.reduce((s, v) => s + (v.producto?.costo  ?? 0) * v.cantidad, 0);
  const gastosExtras  = gastos.reduce((s, g) => s + g.monto, 0);
  const gastosOp      = gastoFijo + gastosExtras;
  const utilidadNeta  = totalVentas - totalCostos - gastosOp;
  const mes           = window.monthLabel(repM, repY);

  const rows = [
    ['FROGSTAMP — Reporte Financiero'],
    [`Mes: ${mes}`],
    [],
    ['RESUMEN'],
    ['Concepto', 'Monto (Gs)'],
    ['Total ventas',           totalVentas],
    ['Costos directos',        totalCostos],
    ['Ganancia bruta',         totalVentas - totalCostos],
    ['Gasto fijo mensual',     gastoFijo],
    ['Gastos extras',          gastosExtras],
    ['Gastos operativos',      gastosOp],
    ['Utilidad neta',          utilidadNeta],
    [],
    ['VENTAS'],
    ['Fecha', 'Producto', 'Cantidad', 'Precio unitario (Gs)', 'Total (Gs)', 'Costo unitario (Gs)', 'Costo total (Gs)'],
    ...ventas.map(v => [
      v.fecha,
      v.producto?.nombre ?? '',
      v.cantidad,
      v.producto?.precio ?? 0,
      (v.producto?.precio ?? 0) * v.cantidad,
      v.producto?.costo ?? 0,
      (v.producto?.costo ?? 0) * v.cantidad,
    ]),
    [],
    ['GASTOS EXTRAS'],
    ['Fecha', 'Concepto', 'Monto (Gs)'],
    ...gastos.map(g => [g.fecha, g.concepto, g.monto]),
  ];

  const csv  = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `frogstamp-finanzas-${repY}-${String(repM + 1).padStart(2, '0')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
