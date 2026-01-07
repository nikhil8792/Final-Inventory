// public/js/stock.js

document.addEventListener('DOMContentLoaded', () => {
  const forms = document.querySelectorAll('form[data-no-reload]');

  forms.forEach(form => {
    form.setAttribute('target', 'hiddenFrame');

    form.addEventListener('submit', () => {
      // Reload only the current page content after a small delay
      setTimeout(() => {
        location.reload();
      }, 100); // Adjust if needed
    });
  });
});
