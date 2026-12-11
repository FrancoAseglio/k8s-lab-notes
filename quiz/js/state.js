(function (Quiz) {
  // The single mutable object shared by all modules.
  const state = {
    modules: [],                 // loaded question modules (see data/loader.js)
    selectedModuleIds: new Set(),
    selectedDifficulties: new Set(Quiz.DIFFICULTIES),
    activeQuestions: [],         // the run currently in progress
    currentIndex: 0,
    instantFeedback: true,
    userAnswers: {},             // { [questionId]: { answer, isCorrect, submitted } }
    pendingMatches: {},          // matching question: { leftIndex: rightIndex } before submit
    selectedLeftIdx: null,
    selectedRightIdx: null,
    shuffledRightMaps: {},       // matching question: shuffled right-hand order per question id
    showAllInReview: false
  };

  function setModules(modules) {
    state.modules = modules;
    state.selectedModuleIds = new Set(modules.map((m) => m.id));
  }

  /** Questions matching the selected modules and difficulty levels. */
  function getPool() {
    return state.modules
      .filter((m) => state.selectedModuleIds.has(m.id))
      .flatMap((m) => m.questions.filter((q) => state.selectedDifficulties.has(q.difficulty)));
  }

  function getMissedQuestions() {
    return state.activeQuestions.filter((q) => !state.userAnswers[q.id]?.isCorrect);
  }

  /**
   * A copy of a multiple-choice question with its options in a new random
   * order. `correct` is remapped, so the right answer stays the right answer.
   */
  function withShuffledOptions(q) {
    if (q.type !== 'mcq') return q;
    const order = Quiz.shuffledIndices(q.options.length);  // order[newPos] = oldPos
    return { ...q, options: order.map((i) => q.options[i]), correct: order.indexOf(q.correct) };
  }

  /** Begin a fresh run: questions in a random order, options shuffled. */
  function resetRun(questions) {
    const order = Quiz.shuffledIndices(questions.length);
    state.activeQuestions = order.map((i) => withShuffledOptions(questions[i]));
    state.currentIndex = 0;
    state.userAnswers = {};
    state.pendingMatches = {};
    state.selectedLeftIdx = null;
    state.selectedRightIdx = null;
    state.shuffledRightMaps = {};
    state.showAllInReview = false;
  }

  Object.assign(Quiz, { state, setModules, getPool, getMissedQuestions, resetRun });
})(window.Quiz = window.Quiz || {});
