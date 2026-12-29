/* Interactive multiple-choice quiz logic with score persistence. */
(function () {
  const progress = window.LINUXLEARN_PROGRESS;

  const initQuiz = (quizEl) => {
    const quizId = quizEl.getAttribute('data-quiz-id') || 'default-quiz';
    const questions = Array.from(quizEl.querySelectorAll('[data-quiz-question]'));
    const submitBtn = quizEl.querySelector('[data-quiz-submit]');
    const resetBtn = quizEl.querySelector('[data-quiz-reset]');
    const resultEl = quizEl.querySelector('[data-quiz-result]');

    if (!questions.length) return;

    const gradeQuiz = () => {
      let score = 0;

      questions.forEach((qEl) => {
        const correct = qEl.getAttribute('data-answer');
        const explanation = qEl.getAttribute('data-explanation') || '';
        const selected = qEl.querySelector('input[type="radio"]:checked');
        const feedbackEl = qEl.querySelector('[data-quiz-feedback]');

        qEl.classList.remove('is-correct', 'is-incorrect');

        if (!selected) {
          qEl.classList.add('is-incorrect');
          if (feedbackEl) {
            feedbackEl.textContent = 'Please select an answer.' + (explanation ? ' ' + explanation : '');
          }
          return;
        }

        const isCorrect = selected.value === correct;
        if (isCorrect) score += 1;

        qEl.classList.add(isCorrect ? 'is-correct' : 'is-incorrect');
        if (feedbackEl) {
          feedbackEl.textContent = (isCorrect ? 'Correct! ' : 'Incorrect. ') + explanation;
        }
      });

      if (resultEl) {
        resultEl.textContent = 'Score: ' + score + ' / ' + questions.length;
      }
      if (progress) {
        progress.saveQuizScore(quizId, score, questions.length);
      }
    };

    const resetQuiz = () => {
      questions.forEach((qEl) => {
        qEl.classList.remove('is-correct', 'is-incorrect');
        qEl.querySelectorAll('input[type="radio"]').forEach((input) => {
          input.checked = false;
        });
        const feedbackEl = qEl.querySelector('[data-quiz-feedback]');
        if (feedbackEl) feedbackEl.textContent = '';
      });
      if (resultEl) resultEl.textContent = '';
    };

    if (submitBtn) submitBtn.addEventListener('click', gradeQuiz);
    if (resetBtn) resetBtn.addEventListener('click', resetQuiz);
  };

  const init = () => {
    const quizzes = document.querySelectorAll('[data-quiz]');
    if (!quizzes.length) return;
    quizzes.forEach(initQuiz);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
