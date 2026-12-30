// Keep the current page hash and the user's experiment settings intact.
document.querySelectorAll('.lab-diagram [data-jump]').forEach(control => {
  const target = document.getElementById(control.dataset.jump);
  target.tabIndex = -1;
  target.classList.add('flow-destination');
  control.setAttribute('aria-controls', target.id);
  function jump() {
    target.focus({ preventScroll: true });
    target.scrollIntoView({
      block: 'start',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    });
  }
  control.addEventListener('click', jump);
  // SVG regions have no native keyboard activation.
  if (control.matches('rect')) {
    control.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        jump();
      }
    });
  }
});
