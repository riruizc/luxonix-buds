// LUXONIX — interacciones de la página (vanilla JS)

document.addEventListener('DOMContentLoaded', () => {
  initAccordion();
});

function initAccordion() {
  const items = document.querySelectorAll('.accordion__item');

  items.forEach((button) => {
    button.addEventListener('click', () => {
      const isOpen = button.getAttribute('aria-expanded') === 'true';
      const panel = button.nextElementSibling;

      // Cierra los demás acordeones abiertos (comportamiento tipo "solo uno a la vez")
      items.forEach((other) => {
        if (other !== button) {
          other.setAttribute('aria-expanded', 'false');
          other.nextElementSibling.style.maxHeight = null;
        }
      });

      if (isOpen) {
        button.setAttribute('aria-expanded', 'false');
        panel.style.maxHeight = null;
      } else {
        button.setAttribute('aria-expanded', 'true');
        panel.style.maxHeight = panel.scrollHeight + 'px';
      }
    });
  });
}
