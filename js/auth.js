document.addEventListener('DOMContentLoaded', () => {
  const form  = document.getElementById('login-form');
  const error = document.getElementById('login-error');
  const btn   = document.getElementById('login-btn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.textContent = '';
    btn.textContent = 'Ingresando...';
    btn.disabled = true;

    const email    = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    const { error: err } = await window.db.auth.signInWithPassword({ email, password });

    if (err) {
      error.textContent = 'Email o contraseña incorrectos.';
      btn.textContent = 'Ingresar';
      btn.disabled = false;
    }
  });
});
