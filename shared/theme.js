(function () {
  const STORAGE_KEY = 'notapp-theme';

  // Aplicar el tema guardado inmediatamente para evitar parpadeos
  const savedTheme = localStorage.getItem(STORAGE_KEY) || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);

  window.NotAppTheme = {
    get() {
      return document.documentElement.getAttribute('data-theme') || 'light';
    },
    set(theme) {
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem(STORAGE_KEY, theme);
    },
    toggle() {
      const next = this.get() === 'dark' ? 'light' : 'dark';
      this.set(next);
      return next;
    }
  };
})();