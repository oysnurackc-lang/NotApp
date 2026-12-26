document.addEventListener('DOMContentLoaded', () => {
  const themeToggle = document.getElementById('themeToggle');
  const cursorGlow = document.getElementById('cursorGlow');
  const btnLogin = document.getElementById('btnLogin');
  const btnRegister = document.getElementById('btnRegister');
  const toast = document.getElementById('toast');

  let toastTimer = null;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 2400);
  }

  // Cambio de tema persistente
  themeToggle.addEventListener('click', () => {
    window.NotAppTheme.toggle();
  });

  // Efecto de luz sutil que sigue al cursor
  window.addEventListener('pointermove', (e) => {
    cursorGlow.style.opacity = '1';
    cursorGlow.style.left = `${e.clientX}px`;
    cursorGlow.style.top = `${e.clientY}px`;
  });

  document.addEventListener('mouseleave', () => {
    cursorGlow.style.opacity = '0';
  });

  // Acciones provisionales de los botones
  btnLogin.addEventListener('click', () => {
    showToast('Pantalla de inicio de sesión próximamente');
  });

  // Navegación a la pantalla de registro
  btnRegister.addEventListener('click', () => {
    window.location.href = '../register/index.html';
  });
});