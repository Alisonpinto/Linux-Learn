/* Mobile menu toggle and active nav state. */
(function () {
  const toggle = document.querySelector('[data-nav-toggle]');
  const panel = document.getElementById('nav-panel');
  if (!toggle || !panel) return;

  const setOpen = (open) => {
    panel.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    toggle.innerHTML = open
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    document.body.style.overflow = open ? 'hidden' : '';
  };

  toggle.addEventListener('click', () => setOpen(!panel.classList.contains('is-open')));
  panel.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => {
    if (e.matches) setOpen(false);
  });

  // Mark the current page in the nav using the URL path.
  const path = window.location.pathname;
  const current = path.endsWith('/') || path.endsWith('index.html') ? 'home' : null;
  if (current) {
    document.querySelectorAll('.nav__link').forEach((a) => {
      a.setAttribute('aria-current', a.dataset.nav === current ? 'page' : 'false');
      if (a.dataset.nav !== current) a.removeAttribute('aria-current');
    });
  }
})();
