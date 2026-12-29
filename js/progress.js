/* Progress tracking in localStorage for completed lessons and quiz scores. */
(function () {
  const STORAGE_KEY = 'linuxlearn_progress';

  const defaultState = () => ({
    lessons: {},
    quizzes: {},
  });

  const getProgress = () => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return {
        lessons: parsed && typeof parsed.lessons === 'object' ? parsed.lessons : {},
        quizzes: parsed && typeof parsed.quizzes === 'object' ? parsed.quizzes : {},
      };
    } catch {
      return defaultState();
    }
  };

  const saveState = (state) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota or private-mode errors.
    }
  };

  const markLessonComplete = (lessonId) => {
    if (!lessonId) return getProgress();
    const state = getProgress();
    state.lessons[String(lessonId)] = true;
    saveState(state);
    updateUI();
    return state;
  };

  const isLessonComplete = (lessonId) => {
    if (!lessonId) return false;
    const state = getProgress();
    return Boolean(state.lessons[String(lessonId)]);
  };

  const saveQuizScore = (quizId, score, total) => {
    if (!quizId) return getProgress();
    const state = getProgress();
    state.quizzes[String(quizId)] = {
      score: Number(score) || 0,
      total: Number(total) || 0,
      updatedAt: new Date().toISOString(),
    };
    saveState(state);
    updateUI();
    return state;
  };

  const resetProgress = () => {
    const empty = defaultState();
    saveState(empty);
    updateUI();
    return empty;
  };

  const updateUI = () => {
    const state = getProgress();
    const completedCount = Object.keys(state.lessons).filter((id) => state.lessons[id]).length;

    document.querySelectorAll('[data-progress-count]').forEach((el) => {
      el.textContent = String(completedCount);
    });

    document.querySelectorAll('[data-progress-bar]').forEach((bar) => {
      const total = Number(bar.getAttribute('data-progress-total')) || 0;
      const pct = total > 0 ? Math.min(100, Math.round((completedCount / total) * 100)) : 0;
      bar.style.width = pct + '%';
      bar.setAttribute('aria-valuenow', String(pct));
    });

    document.querySelectorAll('[data-lesson-badge]').forEach((badge) => {
      const id = badge.getAttribute('data-lesson-badge');
      const done = isLessonComplete(id);
      badge.classList.toggle('is-complete', done);
      if (badge.hasAttribute('data-complete-text') && done) {
        badge.textContent = badge.getAttribute('data-complete-text');
      }
    });
  };

  window.LINUXLEARN_PROGRESS = {
    markLessonComplete,
    isLessonComplete,
    saveQuizScore,
    getProgress,
    resetProgress,
    updateUI,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateUI);
  } else {
    updateUI();
  }
})();
