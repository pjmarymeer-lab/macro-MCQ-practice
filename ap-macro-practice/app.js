const questions = window.AP_MACRO_QUESTIONS || [];
const reviewLog = window.AP_MACRO_REVIEW_LOG || [];
const SECONDS_PER_QUESTION = 72;

const els = {
  stats: document.querySelector("#stats"),
  unitFilter: document.querySelector("#unitFilter"),
  topicFilter: document.querySelector("#topicFilter"),
  orderedMode: document.querySelector("#orderedMode"),
  randomMode: document.querySelector("#randomMode"),
  wrongMode: document.querySelector("#wrongMode"),
  quizMode: document.querySelector("#quizMode"),
  setCount: document.querySelector("#setCount"),
  answeredCount: document.querySelector("#answeredCount"),
  wrongCount: document.querySelector("#wrongCount"),
  clearWrong: document.querySelector("#clearWrong"),
  quizPanel: document.querySelector("#quizPanel"),
  trainingTitle: document.querySelector("#trainingTitle"),
  timer: document.querySelector("#timer"),
  quizScore: document.querySelector("#quizScore"),
  finishQuiz: document.querySelector("#finishQuiz"),
  emptyState: document.querySelector("#emptyState"),
  questionCard: document.querySelector("#questionCard"),
  questionMeta: document.querySelector("#questionMeta"),
  stem: document.querySelector("#stem"),
  questionMedia: document.querySelector("#questionMedia"),
  options: document.querySelector("#options"),
  prevQuestion: document.querySelector("#prevQuestion"),
  nextQuestion: document.querySelector("#nextQuestion"),
  answerPanel: document.querySelector("#answerPanel"),
  answerTitle: document.querySelector("#answerTitle"),
  analysis: document.querySelector("#analysis"),
  wrongNotes: document.querySelector("#wrongNotes"),
  framework: document.querySelector("#framework"),
};

const state = {
  mode: "ordered",
  index: 0,
  currentSet: [],
  selected: new Map(),
  randomSet: [],
  randomSignature: "",
  quizSet: [],
  timedEndsAt: 0,
  timerId: null,
  timedMode: "",
  finished: false,
};

const store = {
  wrong: new Set(JSON.parse(localStorage.getItem("apMacroWrong") || "[]")),
  answered: new Set(JSON.parse(localStorage.getItem("apMacroAnswered") || "[]")),
};

function saveStore() {
  localStorage.setItem("apMacroWrong", JSON.stringify([...store.wrong]));
  localStorage.setItem("apMacroAnswered", JSON.stringify([...store.answered]));
}

function shuffle(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function populateFilters() {
  const units = [...new Set(questions.map((q) => q.unit))].sort((a, b) => a - b);
  els.unitFilter.innerHTML = `<option value="all">全部 Unit</option>` +
    units.map((u) => `<option value="${u}">Unit ${u}</option>`).join("");
  refreshTopicFilter();
}

function refreshTopicFilter() {
  const unit = els.unitFilter.value;
  const topics = questions
    .filter((q) => unit === "all" || String(q.unit) === unit)
    .map((q) => `${q.topic}|${q.topicTitle}`)
    .filter((value, index, arr) => arr.indexOf(value) === index)
    .sort();
  els.topicFilter.innerHTML = `<option value="all">全部 Topic</option>` +
    topics.map((entry) => {
      const [id, title] = entry.split("|");
      return `<option value="${id}">${id} ${title}</option>`;
    }).join("");
}

function baseFilteredQuestions() {
  const unit = els.unitFilter.value;
  const topic = els.topicFilter.value;
  return questions.filter((q) => {
    const unitOk = unit === "all" || String(q.unit) === unit;
    const topicOk = topic === "all" || q.topic === topic;
    return unitOk && topicOk;
  });
}

function filterSignature() {
  return `${els.unitFilter.value}|${els.topicFilter.value}`;
}

function coveredTopicSample(set, targetCount) {
  const byTopic = new Map();
  for (const q of set) {
    if (!byTopic.has(q.topic)) byTopic.set(q.topic, []);
    byTopic.get(q.topic).push(q);
  }
  const selected = [];
  for (const topic of shuffle([...byTopic.keys()])) {
    selected.push(shuffle(byTopic.get(topic))[0]);
  }
  const selectedIds = new Set(selected.map((q) => q.id));
  const remaining = shuffle(set.filter((q) => !selectedIds.has(q.id)));
  const target = Math.min(set.length, Math.max(targetCount, selected.length));
  return shuffle([...selected, ...remaining.slice(0, Math.max(0, target - selected.length))]);
}

function buildRandomTrainingSet() {
  const set = baseFilteredQuestions();
  if (!set.length) return [];
  const unit = els.unitFilter.value;
  const topic = els.topicFilter.value;
  if (topic !== "all") {
    return shuffle(set).slice(0, Math.min(set.length, randomInt(3, 5)));
  }
  if (unit !== "all") {
    return coveredTopicSample(set, randomInt(10, 15));
  }
  return shuffle(set).slice(0, Math.min(set.length, 15));
}

function buildSet() {
  let set = baseFilteredQuestions();
  if (state.mode === "wrong") {
    set = set.filter((q) => store.wrong.has(q.id));
  }
  if (state.mode === "random") {
    const signature = filterSignature();
    if (!state.randomSet.length || state.randomSignature !== signature) {
      state.randomSet = buildRandomTrainingSet();
      state.randomSignature = signature;
      startTimedSession("随机限时", state.randomSet.length);
    }
    set = state.randomSet;
  }
  if (state.mode === "quiz") {
    set = state.quizSet.length ? state.quizSet : shuffle(set).slice(0, 5);
    state.quizSet = set;
    if (!state.timedMode) startTimedSession("5 题 Quiz", set.length);
  }
  state.currentSet = set;
  state.index = Math.min(state.index, Math.max(0, set.length - 1));
}

function setMode(mode) {
  state.mode = mode;
  state.index = 0;
  state.selected.clear();
  state.finished = false;
  state.quizSet = [];
  state.randomSet = [];
  state.randomSignature = "";
  for (const button of [els.orderedMode, els.randomMode, els.wrongMode, els.quizMode]) {
    button.classList.remove("active");
  }
  els[`${mode}Mode`]?.classList.add("active");
  if (mode !== "quiz" && mode !== "random") stopTimedSession();
  render();
}

function startTimedSession(title, count) {
  if (!count) {
    stopTimedSession();
    return;
  }
  state.timedMode = state.mode;
  state.finished = false;
  state.timedEndsAt = Date.now() + count * SECONDS_PER_QUESTION * 1000;
  els.trainingTitle.textContent = title;
  els.quizPanel.hidden = false;
  if (state.timerId) clearInterval(state.timerId);
  state.timerId = setInterval(updateTimer, 500);
  updateTimer();
}

function stopTimedSession() {
  els.quizPanel.hidden = true;
  if (state.timerId) clearInterval(state.timerId);
  state.timerId = null;
  state.timedMode = "";
  state.timedEndsAt = 0;
  state.finished = false;
}

function updateTimer() {
  const left = Math.max(0, state.timedEndsAt - Date.now());
  const totalSeconds = Math.ceil(left / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  els.timer.textContent = `${minutes}:${seconds}`;
  if (left <= 0) {
    finishTimedSession();
  }
}

function finishTimedSession() {
  state.finished = true;
  for (const q of state.currentSet) {
    if (!state.selected.has(q.id)) state.selected.set(q.id, "");
  }
  if (state.timerId) clearInterval(state.timerId);
  state.timerId = null;
  render();
}

function renderStats() {
  const confirmed = questions.length;
  const pending = reviewLog.filter((r) => r.status === "pending").length;
  const excluded = reviewLog.filter((r) => r.status === "excluded").length;
  els.stats.innerHTML = [
    `已确认 ${confirmed}`,
    `待确认 ${pending}`,
    `已剔除 ${excluded}`,
  ].map((text) => `<span>${text}</span>`).join("");
  els.setCount.textContent = state.currentSet.length;
  els.answeredCount.textContent = store.answered.size;
  els.wrongCount.textContent = store.wrong.size;
}

function renderMedia(q) {
  els.questionMedia.innerHTML = "";
  for (const item of q.media || []) {
    if (item.type === "image" && item.src) {
      const figure = document.createElement("figure");
      const img = document.createElement("img");
      img.src = item.src;
      img.alt = item.caption || `${q.id} source visual`;
      figure.appendChild(img);
      if (item.caption) {
        const caption = document.createElement("figcaption");
        caption.textContent = item.caption;
        figure.appendChild(caption);
      }
      els.questionMedia.appendChild(figure);
    }
    if (item.type === "table" && item.html) {
      const tableWrap = document.createElement("div");
      tableWrap.className = "source-table";
      tableWrap.innerHTML = item.html;
      els.questionMedia.appendChild(tableWrap);
    }
    if (item.type === "text" && item.lines?.length) {
      const exhibit = document.createElement("div");
      exhibit.className = "source-exhibit";
      const title = document.createElement("strong");
      title.textContent = item.caption || "Source material";
      const list = document.createElement("ul");
      for (const line of item.lines) {
        const li = document.createElement("li");
        li.textContent = line;
        list.appendChild(li);
      }
      exhibit.appendChild(title);
      exhibit.appendChild(list);
      els.questionMedia.appendChild(exhibit);
    }
  }
}

function render() {
  buildSet();
  renderStats();
  const q = state.currentSet[state.index];
  els.emptyState.hidden = Boolean(q);
  els.questionCard.hidden = !q;
  if (!q) return;

  els.questionMeta.innerHTML = [
    q.id,
    `Unit ${q.unit}`,
    q.apTopic,
    q.skill,
  ].map((item) => `<span>${item}</span>`).join("");
  els.stem.textContent = q.stem;
  renderMedia(q);

  const hasAnswered = state.selected.has(q.id);
  const selected = state.selected.get(q.id);
  els.options.innerHTML = "";
  for (const option of q.options) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "option";
    if (hasAnswered || state.finished) {
      if (option.label === q.answer) button.classList.add("correct");
      if (option.label === selected && option.label !== q.answer) button.classList.add("wrong");
    }
    button.innerHTML = `<span class="label">${option.label}</span><span>${option.text}</span>`;
    button.addEventListener("click", () => choose(q, option.label));
    els.options.appendChild(button);
  }

  els.prevQuestion.disabled = state.index === 0;
  els.nextQuestion.textContent = state.index === state.currentSet.length - 1 ? "回到开头" : "下一题";
  renderAnswer(q, selected);
  renderQuizScore();
}

function choose(q, label) {
  if ((state.mode === "quiz" || state.mode === "random") && (state.selected.has(q.id) || state.finished)) return;
  state.selected.set(q.id, label);
  store.answered.add(q.id);
  if (label === q.answer) {
    store.wrong.delete(q.id);
  } else {
    store.wrong.add(q.id);
  }
  saveStore();
  render();
}

function renderAnswer(q, selected) {
  const shouldShow = Boolean(selected) || (state.finished && state.selected.has(q.id));
  els.answerPanel.hidden = !shouldShow;
  if (!shouldShow) return;
  const correct = selected === q.answer;
  els.answerTitle.textContent = correct ? `答对了：${q.answer}` : `本题答案：${q.answer}`;
  els.analysis.textContent = q.analysisCn;
  els.wrongNotes.innerHTML = q.options.map((option) => {
    const note = q.wrongNotes[option.label];
    return `<div class="wrong-note"><strong>${option.label}.</strong> ${note}</div>`;
  }).join("");
  els.framework.innerHTML = [
    ["中文考点", q.topicCn],
    ["AP Topic", q.apTopic],
    ["Skill", `${q.skill} - ${q.skillCn}`],
    ["Learning Objective", `${q.learningObjective}: ${q.learningObjectiveCn}`],
  ].map(([term, desc]) => `<dt>${term}</dt><dd>${desc}</dd>`).join("");
}

function renderQuizScore() {
  if (state.mode !== "quiz" && state.mode !== "random") return;
  const answered = state.currentSet.filter((q) => state.selected.has(q.id));
  const correct = answered.filter((q) => state.selected.get(q.id) === q.answer).length;
  els.quizScore.textContent = `${correct} / ${state.currentSet.length || 0}`;
}

els.unitFilter.addEventListener("change", () => {
  refreshTopicFilter();
  state.index = 0;
  state.quizSet = [];
  state.randomSet = [];
  state.randomSignature = "";
  state.selected.clear();
  state.finished = false;
  if (state.mode === "random" || state.mode === "quiz") stopTimedSession();
  render();
});
els.topicFilter.addEventListener("change", () => {
  state.index = 0;
  state.quizSet = [];
  state.randomSet = [];
  state.randomSignature = "";
  state.selected.clear();
  state.finished = false;
  if (state.mode === "random" || state.mode === "quiz") stopTimedSession();
  render();
});
els.orderedMode.addEventListener("click", () => setMode("ordered"));
els.randomMode.addEventListener("click", () => setMode("random"));
els.wrongMode.addEventListener("click", () => setMode("wrong"));
els.quizMode.addEventListener("click", () => setMode("quiz"));
els.prevQuestion.addEventListener("click", () => {
  state.index = Math.max(0, state.index - 1);
  render();
});
els.nextQuestion.addEventListener("click", () => {
  state.index = (state.index + 1) % Math.max(1, state.currentSet.length);
  render();
});
els.clearWrong.addEventListener("click", () => {
  store.wrong.clear();
  saveStore();
  render();
});
els.finishQuiz.addEventListener("click", finishTimedSession);

populateFilters();
setMode("ordered");
