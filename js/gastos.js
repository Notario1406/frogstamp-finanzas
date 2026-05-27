let gastosM = new Date().getMonth();
let gastosY = new Date().getFullYear();

function initGastos() {
  document.getElementById('gasto-fecha').value = new Date().toISOString().slice(0, 10);
  document.getElementById('gastos-label').textContent = window.monthLabel(gastosM, gastosY);

  loadGastos();

  document.getElementById('gastos-prev').addEventListener('click', () => {
    if (gastosM === 0) { gastosM = 11; gastosY--; } else gastosM--;
    document.getElementById('gastos-label').textContent = window.monthLabel(gastosM, gastosY);
    loadGastos();
  });
  document.getElementById('gastos-next').addEventListener('click', () => {
    if (gastosM === 11) { gastosM = 0; gastosY++; } else gastosM++;
    document.getElementById('gastos-label').textContent = window.monthLabel(gastosM, gastosY);
    loadGastos();
  });

  document.getElementById('gasto-form').addEventListener('submit', saveGasto);
}

async function loadGastos() {
  const { start, end } = window.monthRange(gastosM, gastosY);
  const { data } = await window.db
    .from('gastos_extras')
    .select('*')
    .gte('fecha', start).lte('fecha', end)
    .order('fecha', { ascending: false });

  const el = document.getElementById('gastos-list');

  if (!data?.length) {
    el.innerHTML = '<p class="empty-state">Sin gastos extras este mes.</p>';
    return;
  }

  const total = data.reduce((s, g) => s + g.monto, 0);

  el.innerHTML = `
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>Fecha</th><th>Concepto</th><th>Monto</th><th></th></tr></thead>
        <tbody>
          ${data.map(g => `
            <tr>
              <td>${g.fecha}</td>
              <td>${g.concepto}</td>
              <td>${window.fmt(g.monto)}</td>
              <td style="text-align:right">
                <button class="btn-sm btn-delete" onclick="deleteGasto(${g.id})">✕</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="2" style="text-align:right;color:var(--dim);font-size:.8rem;padding:.75rem 1rem">Total del mes</td>
            <td colspan="2" style="font-weight:800;color:var(--red);padding:.75rem 1rem">${window.fmt(total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  `;
}

async function saveGasto(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button');
  btn.textContent = 'Registrando...'; btn.disabled = true;

  const fecha = document.getElementById('gasto-fecha').value;

  await window.db.from('gastos_extras').insert({
    concepto: document.getElementById('gasto-concepto').value.trim(),
    monto:    parseInt(document.getElementById('gasto-monto').value) || 0,
    fecha,
  });

  btn.textContent = 'Registrar'; btn.disabled = false;
  e.target.reset();
  document.getElementById('gasto-fecha').value = new Date().toISOString().slice(0, 10);

  const d = new Date(fecha + 'T12:00:00');
  gastosM = d.getMonth(); gastosY = d.getFullYear();
  document.getElementById('gastos-label').textContent = window.monthLabel(gastosM, gastosY);
  loadGastos();
}

window.deleteGasto = async function (id) {
  if (!confirm('¿Eliminar este gasto?')) return;
  await window.db.from('gastos_extras').delete().eq('id', id);
  loadGastos();
};
