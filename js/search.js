/* Client-side search over commands and courses. Keyboard friendly. */
(function () {
  const data = window.LINUXLEARN_DATA || { commands: [], courses: [] };
  const dialog = document.getElementById('search');
  const input = document.getElementById('search-input');
  const list = document.getElementById('search-results');
  if (!dialog || !input || !list) return;

  const inPages = !window.location.pathname.endsWith('index.html') && !window.location.pathname.endsWith('/');
  const base = inPages ? '../' : '';

  const COURSE_CHAPTERS = {
    'linux-fundamentals': 'linux-intro',
    'command-line-shell': 'shell-navigation',
    'file-system-storage': 'fs-hierarchy',
    'users-groups-security': 'users-and-groups',
    'system-administration': 'managing-processes',
    'networking-automation': 'network-interfaces',
  };

  const index = [
    ...data.commands.map((c) => ({
      type: 'Command',
      title: c.name,
      desc: c.description,
      href: base + 'pages/commands.html#' + c.id,
      haystack: (c.name + ' ' + c.description).toLowerCase(),
    })),
    ...data.courses.map((c) => ({
      type: 'Course',
      title: c.title,
      desc: c.difficulty,
      href: base + 'pages/courses.html' + (COURSE_CHAPTERS[c.id] ? '#' + COURSE_CHAPTERS[c.id] : ''),
      haystack: (c.title + ' ' + c.description + ' ' + c.difficulty).toLowerCase(),
    })),
  ];

  let results = [];
  let active = 0;
  let lastFocus = null;

  const render = () => {
    const q = input.value.trim().toLowerCase();
    results = q
      ? index.filter((item) => item.haystack.includes(q)).slice(0, 8)
      : index.slice(0, 6);
    active = 0;

    if (!results.length) {
      list.innerHTML = '<li class="search__empty">No matches for "' + escapeHtml(q) + '"</li>';
      input.setAttribute('aria-expanded', 'false');
      return;
    }

    list.innerHTML = results.map((item, i) =>
      '<li class="search__result" role="option" id="sr-' + i + '" aria-selected="' + (i === 0) + '" data-index="' + i + '">' +
        '<span class="search__result-type">' + item.type + '</span>' +
        '<span class="search__result-title">' + escapeHtml(item.title) + '</span>' +
        '<span class="search__result-desc">' + escapeHtml(item.desc) + '</span>' +
      '</li>'
    ).join('');
    input.setAttribute('aria-expanded', 'true');
    input.setAttribute('aria-activedescendant', 'sr-0');
  };

  const setActive = (i) => {
    const items = list.querySelectorAll('.search__result');
    if (!items.length) return;
    active = (i + items.length) % items.length;
    items.forEach((el, idx) => el.setAttribute('aria-selected', String(idx === active)));
    input.setAttribute('aria-activedescendant', 'sr-' + active);
    items[active].scrollIntoView({ block: 'nearest' });
  };

  const open = () => {
    lastFocus = document.activeElement;
    dialog.hidden = false;
    dialog.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    input.value = '';
    render();
    input.focus();
  };

  const close = () => {
    dialog.classList.remove('is-open');
    dialog.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  };

  const go = (i) => {
    const item = results[i];
    if (item) window.location.href = item.href;
  };

  document.querySelectorAll('[data-search-open]').forEach((btn) => btn.addEventListener('click', open));
  input.addEventListener('input', render);

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); go(active); }
    else if (e.key === 'Escape') { close(); }
  });

  list.addEventListener('click', (e) => {
    const row = e.target.closest('.search__result');
    if (row) go(Number(row.dataset.index));
  });

  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });

  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing && dialog.hidden) {
      e.preventDefault();
      open();
    } else if (e.key === 'Escape' && !dialog.hidden) {
      close();
    }
  });

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[ch]));
  }
})();
