(function (Quiz) {
  const { state, getPool } = Quiz;
  const { DIFFICULTIES } = Quiz;
  const { els } = Quiz;
  const { el, escapeHtml } = Quiz;
  const { showScoreBadge } = Quiz;
  /** Fills the header badge, the data-error banner and the topic picker. */
  function renderStartScreen(problems = []) {
    const total = state.modules.reduce((sum, m) => sum + m.questions.length, 0);
    els.repoBadge.textContent = `${total} questions • ${state.modules.length} modules`;

    if (problems.length) console.warn('Quiz data problems:\n' + problems.join('\n'));
    els.problemsBanner.classList.toggle('hidden', problems.length === 0);
    els.problemsList.innerHTML = problems.map((p) => `<li>${escapeHtml(p)}</li>`).join('');

    els.difficultyList.replaceChildren(...DIFFICULTIES.map(difficultyChoice));
    els.moduleList.replaceChildren(...state.modules.map(moduleChip));
    refreshModuleChips();
  }

  function difficultyChoice(difficulty) {
    const choice = el('label', 'difficulty-choice');
    const checkbox = el('input');
    checkbox.type = 'checkbox';
    checkbox.value = difficulty;
    checkbox.checked = state.selectedDifficulties.has(difficulty);
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) state.selectedDifficulties.add(difficulty);
      else state.selectedDifficulties.delete(difficulty);
      refreshModuleChips();
    });

    choice.append(
      checkbox,
      el('span', 'difficulty-choice__name', escapeHtml(difficulty)),
      el('span', 'difficulty-choice__count')
    );
    return choice;
  }

  function moduleChip(mod) {
    const chip = el('button', 'module-chip');
    chip.type = 'button';
    chip.dataset.moduleId = mod.id;
    chip.innerHTML = `
      <span class="module-chip__check">✓</span>
      <span>
        <span class="module-chip__head">
          <span class="module-chip__title">${escapeHtml(mod.title)}</span>
          <span class="module-chip__count">${availableQuestionCount(mod)} q</span>
        </span>
        ${mod.description ? `<span class="module-chip__desc">${escapeHtml(mod.description)}</span>` : ''}
      </span>`;
    chip.addEventListener('click', () => {
      if (state.selectedModuleIds.has(mod.id)) state.selectedModuleIds.delete(mod.id);
      else state.selectedModuleIds.add(mod.id);
      refreshModuleChips();
    });
    return chip;
  }

  /** Re-applies selected styling and updates the count + Start button. */
  function refreshModuleChips() {
    els.moduleList.querySelectorAll('.module-chip').forEach((chip) => {
      const on = state.selectedModuleIds.has(chip.dataset.moduleId);
      chip.classList.toggle('is-on', on);
      chip.setAttribute('aria-pressed', String(on));
      const module = state.modules.find((item) => item.id === chip.dataset.moduleId);
      chip.querySelector('.module-chip__count').textContent = `${availableQuestionCount(module)} q`;
    });

    els.difficultyList.querySelectorAll('.difficulty-choice').forEach((choice) => {
      const checkbox = choice.querySelector('input');
      checkbox.checked = state.selectedDifficulties.has(checkbox.value);
      const count = state.modules
        .filter((module) => state.selectedModuleIds.has(module.id))
        .reduce((sum, module) => sum + module.questions.filter((q) => q.difficulty === checkbox.value).length, 0);
      choice.querySelector('.difficulty-choice__count').textContent = count;
    });

    const count = getPool().length;
    els.syllabusTitle.textContent = `Syllabus Coverage (${count} question${count === 1 ? '' : 's'} selected)`;
    els.startQuizBtn.disabled = count === 0;
    const emptyLabel = state.selectedModuleIds.size === 0
      ? 'Select at least one topic'
      : state.selectedDifficulties.size === 0
        ? 'Select at least one difficulty'
        : 'No questions match your selection';
    els.startQuizBtnLabel.textContent = count === 0 ? emptyLabel : `Start Lab Assessment (${count})`;
  }

  function availableQuestionCount(module) {
    return module.questions.filter((question) => state.selectedDifficulties.has(question.difficulty)).length;
  }

  function setAllModules(on) {
    state.selectedModuleIds = new Set(on ? state.modules.map((m) => m.id) : []);
    refreshModuleChips();
  }

  function setAllDifficulties(on) {
    state.selectedDifficulties = new Set(on ? DIFFICULTIES : []);
    refreshModuleChips();
  }

  /** Shown instead of the picker when question data could not be loaded at all. */
  function showLoadError(error) {
    els.repoBadge.textContent = 'no data';
    els.loadError.classList.remove('hidden');
    els.loadError.innerHTML = `
      <strong>Couldn't load the questions.</strong>
      Check that the question scripts are included in <code>index.html</code> and contain valid data.
      <br>Details: ${escapeHtml(error.message)}`;
    els.startQuizBtn.disabled = true;
    els.startQuizBtnLabel.textContent = 'Questions unavailable';
    els.syllabusTitle.textContent = 'Syllabus Coverage';
  }

  /** Shows the quiz home screen from study, results, or a confirmed exit. */
  function showStartScreen() {
    els.resultsScreen.classList.add('hidden');
    els.studyScreen.classList.add('hidden');
    els.quizScreen.classList.add('hidden');
    els.startScreen.classList.remove('hidden');
    showScoreBadge(false);
    refreshModuleChips();
  }

  Object.assign(Quiz, { renderStartScreen, refreshModuleChips, setAllModules, setAllDifficulties, showLoadError, showStartScreen });
})(window.Quiz = window.Quiz || {});
