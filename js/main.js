/* Homepage rendering: domain cards, command cards, and reveal-on-scroll. */
(function () {
  const data = window.LINUXLEARN_DATA || { commands: [], courses: [] };
  const domainGrid = document.getElementById('domain-grid');
  const commandGrid = document.getElementById('command-grid');

  const ICONS = {
    fundamentals: '<path d="M12 2l9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 17l9 5 9-5"/>',
    terminal: '<path d="M4 17l6-6-6-6M12 19h8"/>',
    storage: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    security: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    admin: '<path d="M4 6h16M4 12h16M4 18h10"/><circle cx="18" cy="18" r="2"/>',
    network: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v4M12 11l-5 6M12 11l5 6"/>',
  };

  const svg = (paths, size) =>
    '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';

  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5z"/></svg>';

  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));

  const COURSE_CHAPTERS = {
    'linux-fundamentals': 'linux-intro',
    'command-line-shell': 'shell-navigation',
    'file-system-storage': 'fs-hierarchy',
    'users-groups-security': 'users-and-groups',
    'system-administration': 'managing-processes',
    'networking-automation': 'network-interfaces',
  };

  if (domainGrid) {
    domainGrid.innerHTML = data.courses.map((course) => {
      const level = course.difficulty.toLowerCase();
      const chapterHash = COURSE_CHAPTERS[course.id] ? '#' + COURSE_CHAPTERS[course.id] : '';
      return (
        '<a class="card reveal" href="pages/courses.html' + chapterHash + '">' +
          '<span class="card__icon">' + svg(ICONS[course.icon] || '', 22) + '</span>' +
          '<h3 class="card__title">' + escapeHtml(course.title) + '</h3>' +
          '<p class="card__desc">' + escapeHtml(course.description) + '</p>' +
          '<div class="card__meta">' +
            '<span class="card__meta-item">' + BOOK + course.chapters.length + ' chapters</span>' +
            '<span class="badge badge--' + level + '">' + escapeHtml(course.difficulty) + '</span>' +
            '<span class="card__cta">Explore course ' + ARROW + '</span>' +
          '</div>' +
        '</a>'
      );
    }).join('');
  }

  if (commandGrid) {
    const featured = data.commands.slice(0, 12);
    commandGrid.innerHTML = featured.map((cmd) =>
      '<a class="cmd reveal" href="pages/commands.html#' + cmd.id + '">' +
        '<div class="cmd__head"><span class="cmd__name">' + escapeHtml(cmd.name) + '</span><span class="cmd__prompt">$</span></div>' +
        '<p class="cmd__desc">' + escapeHtml(cmd.description) + '</p>' +
        '<code>' + escapeHtml(cmd.example) + '</code>' +
      '</a>'
    ).join('');
  }

  // Reveal on scroll, with a fallback for browsers without IntersectionObserver.
  const revealables = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealables.forEach((el) => io.observe(el));
  } else {
    revealables.forEach((el) => el.classList.add('is-visible'));
  }
})();
