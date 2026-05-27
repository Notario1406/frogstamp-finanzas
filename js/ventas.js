let ventasM = new Date().getMonth();
let ventasY = new Date().getFullYear();

function initVentas() {
  document.getElementById('venta-fecha').value = new Date().toISOString().slice(0, 10);
  document.getElementById('ventas-label').textContent = window.monthLabel(ventasM, ventasY);

  refreshProductoSelect();
  loadVentas();

  document.getElementById('ventas-prev').addEventListener('click', () => {
    if (ventasM === 0) { ventasM = 11; ventasY--; } else ventasM--;
    document.getElementById('ventas-label').textContent = window.monthLabel(ventasM, ventasY);
    loadVentas();
  });
  document.getElementById('ventas-next').addEventListener('click', () => {
    if (ventasM === 11) { ventasM = 0; ventasY++; } else ventasM++;
    document.getElementById('ventas-label').textContent = window.monthLabel(ventasM, ventasY);
    loadVentas();
  });

  document.getElementById('venta-form').addEventListener('submit', saveVenta);
}

window.refreshProductoSelect = async function () {
  const { data } = await window.db.from('productos').select('id, nombre, precio').order('nombre');
  const sel = document.getElementById('venta-producto');
  if (!sel) return;
  sel.innerHTML = '<option value="">Seleccioná un producto</option>' +
    (data || []).map(p => `<option value="${p.id}">${p.nombre} — ${window.fmt(p.precio)}</option>`).join('');
};

async function loadVentas() {
  const { start, end } = window.monthRange(ventasM, ventasY);
  const { data } = await window.db
    .from('ventas')
    .select('id, cantidad, fecha, producto:productos(nombre, precio)')
    .gte('fecha', start).lte('fecha', end)
    .order('fecha', { ascending: false });

  const el = document.getElementById('ventas-list');

  if (!data?.length) {
    el.innerHTML = '<p class="empty-state">Sin ventas este mes.</p>';
    return;
  }

  const total = data.reduce((s, v) => s + (v.producto?.precio ?? 0) * v.cantidad, 0);

  el.innerHTML = `
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>Fecha</th><th>Producto</th><th>Cant.</th><th>Total</th><th></th></tr></thead>
        <tbody>
          ${data.map(v => `
            <tr>
              <td>${v.fecha}</td>
              <td>${v.producto?.nombre ?? '—'}</td>
              <td>${v.cantidad}</td>
              <td>${window.fmt((v.producto?.precio ?? 0) * v.cantidad)}</td>
              <td style="text-align:right">
                <button class="btn-sm btn-delete" onclick="deleteVenta(${v.id})">✕</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="3" style="text-align:right;color:var(--dim);font-size:.8rem;padding:.75rem 1rem">Total del mes</td>
            <td colspan="2" style="font-weight:800;color:var(--neon);padding:.75rem 1rem">${window.fmt(total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  `;
}

async function saveVenta(e) {
  e.preventDefault();
  const productoId = document.getElementById('venta-producto').value;
  if (!productoId) return;

  const btn = e.target.querySelector('button');
  btn.textContent = 'Registrando...'; btn.disabled = true;

  await window.db.from('ventas').insert({
    producto_id: parseInt(productoId),
    cantidad:    parseInt(document.getElementById('venta-cantidad').value) || 1,
    fecha:       document.getElementById('venta-fecha').value,
  });

  btn.textContent = 'Registrar'; btn.disabled = false;
  document.getElementById('venta-cantidad').value = 1;

  // Navegar al mes de la venta registrada
  const fecha = new Date(document.getElementById('venta-fecha').value + 'T12:00:00');
  ventasM = fecha.getMonth();
  ventasY = fecha.getFullYear();
  document.getElementById('ventas-label').textContent = window.monthLabel(ventasM, ventasY);
  loadVentas();
}

window.deleteVenta = async function (id) {
  if (!confirm('¿Eliminar esta venta?')) return;
  await window.db.from('ventas').delete().eq('id', id);
  loadVentas();
};
