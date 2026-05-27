function initConfiguracion() {
  loadConfiguracion();
  document.getElementById('config-form').addEventListener('submit', saveConfiguracion);
}

async function loadConfiguracion() {
  const { data } = await window.db
    .from('configuracion')
    .select('valor')
    .eq('clave', 'gasto_fijo_mensual')
    .single();

  if (data) document.getElementById('config-gasto-fijo').value = data.valor;
}

async function saveConfiguracion(e) {
  e.preventDefault();
  const btn   = document.getElementById('config-btn');
  const valor = parseInt(document.getElementById('config-gasto-fijo').value) || 0;

  btn.textContent = 'Guardando...'; btn.disabled = true;

  await window.db.from('configuracion').upsert(
    { clave: 'gasto_fijo_mensual', valor, updated_at: new Date().toISOString() },
    { onConflict: 'clave' }
  );

  btn.textContent = '✓ Guardado';
  setTimeout(() => { btn.textContent = 'Guardar'; btn.disabled = false; }, 1800);
}
