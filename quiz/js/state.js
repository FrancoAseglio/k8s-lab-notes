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

  /** Begin a fresh run over the given questions. */
  function resetRun(questions) {
    state.activeQuestions = [...questions];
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
