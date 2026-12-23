/* Renders a course overview from the ?id= query parameter. Reusable for every domain. */
(function () {
  const data = window.LINUXLEARN_DATA || { courses: [] };
  const id = new URLSearchParams(window.location.search).get('id');
  const course = data.courses.find((c) => c.id === id);
  if (!course) return;

  const set = (sel, text) => { const el = document.querySelector(sel); if (el) el.textContent = text; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

  document.title = course.title + ' | LinuxLearn';
  set('#course-title', course.title);
  set('#crumb-title', course.title);
  set('#course-desc', course.description);
  set('#side-difficulty', course.difficulty);
  set('#side-chapters', String(course.chapters.length));

  document.getElementById('course-meta').innerHTML =
    '<span class="badge badge--' + course.difficulty.toLowerCase() + '">' + esc(course.difficulty) + '</span>' +
    '<span class="badge">' + course.chapters.length + ' chapters</span>';

  const check = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
  document.getElementById('course-objectives').innerHTML =
    course.objectives.map((o) => '<li>' + check + '<span>' + esc(o) + '</span></li>').join('');
  document.getElementById('course-chapters').innerHTML =
    course.chapters.map((c) => '<li><span class="chapter-list__title">' + esc(c) + '</span><span class="chapter-list__status">Coming soon</span></li>').join('');

  document.getElementById('course-body').hidden = false;
})();
