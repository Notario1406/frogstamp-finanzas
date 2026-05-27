// ── Supabase client ────────────────────────────────────────────
const { createClient } = window.supabase;
window.db = createClient(SUPABASE_URL, SUPABASE_KEY);

// ── Helpers globales ───────────────────────────────────────────
const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
window.MONTHS = MONTHS;

window.fmt    = (n) => (n ?? 0).toLocaleString('es-PY') + ' Gs';
window.fmtNum = (n) => (n ?? 0).toLocaleString('es-PY');

window.monthLabel = (m, y) => `${MONTHS[m]} ${y}`;

window.monthRange = (m, y) => {
  const pad = (n) => String(n).padStart(2, '0');
  const lastDay = new Date(y, m + 1, 0).getDate();
  return {
    start: `${y}-${pad(m + 1)}-01`,
    end:   `${y}-${pad(m + 1)}-${pad(lastDay)}`,
  };
};

// ── Navegación ─────────────────────────────────────────────────
window.navigateTo = function (name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(`section-${name}`)?.classList.add('active');
  document.querySelector(`.nav-btn[data-section="${name}"]`)?.classList.add('active');
};

function initNav() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      navigateTo(btn.dataset.section);
      document.getElementById('sidebar').classList.remove('open');
    });
  });

  document.getElementById('logout-btn').addEventListener('click', async () => {
    await window.db.auth.signOut();
  });

  document.getElementById('menu-toggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });

  // Cerrar sidebar al tocar fuera (mobile)
  document.getElementById('content').addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('open');
  });
}

// ── Bootstrap ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  const { data: { session } } = await window.db.auth.getSession();
  if (session) showApp(); else showLogin();

  window.db.auth.onAuthStateChange((_event, session) => {
    if (session) showApp(); else showLogin();
  });
});

function showLogin() {
  document.getElementById('login-screen').classList.remove('hidden');
  document.getElementById('main-app').classList.add('hidden');
}

function showApp() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('main-app').classList.remove('hidden');
  initNav();
  initDashboard();
  initProductos();
  initVentas();
  initGastos();
  initConfiguracion();
  initReportes();
}
