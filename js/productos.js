function initProductos() {
  loadProductos();

  document.getElementById('btn-add-producto').addEventListener('click', () => openProductoForm());
  document.getElementById('cancel-producto').addEventListener('click', () => closeProductoForm());
  document.getElementById('producto-form').addEventListener('submit', saveProducto);
}

async function loadProductos() {
  const { data } = await window.db.from('productos').select('*').order('nombre');
  const el = document.getElementById('productos-list');

  if (!data?.length) {
    el.innerHTML = '<p class="empty-state">No hay productos. Agregá el primero.</p>';
    return;
  }

  el.innerHTML = `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Precio</th>
            <th>Costo</th>
            <th>Margen</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${data.map(p => {
            const margen = p.precio > 0 ? Math.round((p.precio - p.costo) / p.precio * 100) : 0;
            const badge  = margen >= 40 ? 'badge-green' : margen >= 20 ? 'badge-yellow' : 'badge-red';
            return `
              <tr>
                <td style="font-weight:600">${p.nombre}</td>
                <td>${window.fmt(p.precio)}</td>
                <td>${window.fmt(p.costo)}</td>
                <td><span class="badge ${badge}">${margen}%</span></td>
                <td style="text-align:right">
                  <button class="btn-sm btn-edit"   onclick="editProducto(${p.id})">Editar</button>
                  <button class="btn-sm btn-delete" onclick="deleteProducto(${p.id}, '${p.nombre.replace(/'/g, "\\'")}')">Eliminar</button>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function openProductoForm(p = null) {
  document.getElementById('producto-form-title').textContent = p ? 'Editar producto' : 'Nuevo producto';
  document.getElementById('producto-id').value      = p?.id ?? '';
  document.getElementById('producto-nombre').value  = p?.nombre ?? '';
  document.getElementById('producto-precio').value  = p?.precio ?? '';
  document.getElementById('producto-costo').value   = p?.costo ?? '';
  document.getElementById('producto-form-wrap').classList.remove('hidden');
  document.getElementById('producto-form-wrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function closeProductoForm() {
  document.getElementById('producto-form-wrap').classList.add('hidden');
  document.getElementById('producto-form').reset();
}

async function saveProducto(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button[type=submit]');
  btn.textContent = 'Guardando...'; btn.disabled = true;

  const id   = document.getElementById('producto-id').value;
  const data = {
    nombre: document.getElementById('producto-nombre').value.trim(),
    precio: parseInt(document.getElementById('producto-precio').value) || 0,
    costo:  parseInt(document.getElementById('producto-costo').value)  || 0,
  };

  if (id) {
    await window.db.from('productos').update(data).eq('id', id);
  } else {
    await window.db.from('productos').insert(data);
  }

  btn.textContent = 'Guardar'; btn.disabled = false;
  closeProductoForm();
  loadProductos();
  window.refreshProductoSelect?.();
}

window.editProducto = async function (id) {
  const { data } = await window.db.from('productos').select('*').eq('id', id).single();
  if (data) openProductoForm(data);
};

window.deleteProducto = async function (id, nombre) {
  if (!confirm(`¿Eliminar "${nombre}"?\nSe eliminarán también todas sus ventas registradas.`)) return;
  await window.db.from('productos').delete().eq('id', id);
  loadProductos();
  window.refreshProductoSelect?.();
};
