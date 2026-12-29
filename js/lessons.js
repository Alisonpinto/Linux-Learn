/* Lesson interactivity: completion toggles, expandable hints, and snippet copy. */
(function () {
  const progress = window.LINUXLEARN_PROGRESS;

  const initCompleteButtons = () => {
    const buttons = document.querySelectorAll('[data-lesson-complete]');
    if (!buttons.length) return;

    buttons.forEach((btn) => {
      const lessonId = btn.getAttribute('data-lesson-complete');
      const syncLabel = () => {
        const done = progress ? progress.isLessonComplete(lessonId) : false;
        btn.classList.toggle('is-complete', done);
        btn.setAttribute('aria-pressed', String(done));
        if (done) {
          btn.textContent = btn.getAttribute('data-done-label') || 'Completed';
        }
      };

      syncLabel();
      btn.addEventListener('click', () => {
        if (progress) progress.markLessonComplete(lessonId);
        syncLabel();
      });
    });
  };

  const initHintToggles = () => {
    const toggles = document.querySelectorAll('[data-hint-toggle]');
    if (!toggles.length) return;

    toggles.forEach((btn) => {
      const targetId = btn.getAttribute('aria-controls') || btn.getAttribute('data-hint-toggle');
      const target = targetId ? document.getElementById(targetId) : null;
      if (!target) return;

      btn.addEventListener('click', () => {
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!expanded));
        target.hidden = expanded;
      });
    });
  };

  const initCopyButtons = () => {
    const buttons = document.querySelectorAll('[data-copy-code]');
    if (!buttons.length) return;

    buttons.forEach((btn) => {
      btn.addEventListener('click', async () => {
        const selector = btn.getAttribute('data-copy-code');
        const source = selector ? document.querySelector(selector) : btn.previousElementSibling;
        const text = source ? source.textContent.trim() : '';
        if (!text || !navigator.clipboard) return;

        const original = btn.textContent;
        try {
          await navigator.clipboard.writeText(text);
          btn.textContent = 'Copied!';
          window.setTimeout(() => {
            btn.textContent = original;
          }, 1500);
        } catch {
          // Clipboard access denied or unavailable.
        }
      });
    });
  };

  const init = () => {
    initCompleteButtons();
    initHintToggles();
    initCopyButtons();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
