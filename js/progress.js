/* Progress tracking in localStorage for completed chapters and quiz scores. */
(function () {
  const STORAGE_KEY = 'linuxlearn_progress';

  const defaultState = () => ({
    completedChapters: [],
    quizScores: {},
  });

  const getProgress = () => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return {
        completedChapters: Array.isArray(parsed && parsed.completedChapters) ? parsed.completedChapters : [],
        quizScores: parsed && typeof parsed.quizScores === 'object' && parsed.quizScores !== null ? parsed.quizScores : {},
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

  const isChapterComplete = (chapterId) => {
    if (!chapterId) return false;
    return getProgress().completedChapters.includes(String(chapterId));
  };

  const markChapterComplete = (chapterId) => {
    if (!chapterId) return getProgress();
    const id = String(chapterId);
    const state = getProgress();
    if (!state.completedChapters.includes(id)) {
      state.completedChapters.push(id);
      saveState(state);
    }
    return state;
  };

  const toggleChapterComplete = (chapterId) => {
    if (!chapterId) return getProgress();
    const id = String(chapterId);
    const state = getProgress();
    const idx = state.completedChapters.indexOf(id);
    if (idx === -1) {
      state.completedChapters.push(id);
    } else {
      state.completedChapters.splice(idx, 1);
    }
    saveState(state);
    return state;
  };

  const saveQuizScore = (quizId, score, total) => {
    if (!quizId) return getProgress();
    const state = getProgress();
    state.quizScores[String(quizId)] = {
      score: Number(score) || 0,
      total: Number(total) || 0,
      updatedAt: new Date().toISOString(),
    };
    saveState(state);
    return state;
  };

  const getQuizScore = (quizId) => {
    if (!quizId) return null;
    return getProgress().quizScores[String(quizId)] || null;
  };

  const resetProgress = () => {
    const empty = defaultState();
    saveState(empty);
    return empty;
  };

  window.LinuxProgress = {
    getProgress,
    isChapterComplete,
    markChapterComplete,
    toggleChapterComplete,
    saveQuizScore,
    getQuizScore,
    resetProgress,
  };
})();
