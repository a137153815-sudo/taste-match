import { questionsFor, tasteQuestions, tasteQuizId } from "./questions.js";
import { makeTasteCard } from "./taste-card.js";
import { createStaticChallenge, readStaticChallenge, readStaticResult, submitStaticRound } from "./static-game.js";

const $ = selector => document.querySelector(selector);
const screens = ["intro", "quiz", "name-screen", "share-screen", "invite-screen", "result-screen", "taste-result-screen", "leaderboard-screen"];
const staticMode = document.documentElement.dataset.gameMode === "static";
const query = new URLSearchParams(location.search);
const sharedData = staticMode ? new URLSearchParams(location.hash.slice(1)) : query;
const challengeId = sharedData.get("c") || (staticMode ? query.get("c") : null);
const source = query.get("src") || (challengeId ? "challenge_link" : "direct");
const anonymousId = staticMode ? null : getAnonymousId();
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const state = {
  answers: [],
  question: 0,
  questions: tasteQuestions,
  created: null,
  invite: null,
  parentId: null,
  requestId: null,
  submitting: false,
  tasteResult: null
};
let boardLink;
let boardRequest;
const originalResultMessages = [
  "这下得重新认识一下了",
  "这题我真没想到",
  "平时真有在听我说话",
  "你是不是住我脑子里"
];
const resultMessages = [
  "这下得重新认识一下了",
  "猜中的那题，你是不是蒙的",
  "你认识的可能是以前的我",
  "我发的语音你是不是只转文字",
  "再翻两页聊天记录试试",
  "平时有在听，但只听了一半",
  "群里老潜水，原来都看了",
  "下次我说「随便」，你直接点菜",
  "就差这题，我要跟你掰扯一下",
  "说吧，你住我脑子里哪一间"
];

function makeId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("");
}

function getAnonymousId() {
  const key = "friend-guess-anonymous-id";
  let value = makeId();
  try {
    value = localStorage.getItem(key) || value;
    localStorage.setItem(key, value);
  } catch {}
  return value;
}

async function post(path, fields) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ anonymousId, source, ...fields }),
    keepalive: path === "/api/events"
  });
  if (!response.ok) throw new Error("Request failed");
  if (response.status !== 204) return response.json();
}

function track(event, id = "") {
  if (staticMode) return;
  post("/api/events", { event, challengeId: id }).catch(() => {});
}

function show(id, focus = true) {
  for (const screen of screens) $("#" + screen).hidden = screen !== id;
  window.scrollTo(0, 0);
  if (focus) $("#" + id).querySelector("h1, h2")?.focus({ preventScroll: true });
}

function animateIn(element) {
  if (reducedMotion.matches || !element.animate) return;
  element.getAnimations?.().forEach(animation => animation.cancel());
  element.animate([
    { opacity: .35, transform: "translateY(6px)" },
    { opacity: 1, transform: "translateY(0)" }
  ], { duration: 210, easing: "cubic-bezier(.2,.7,.25,1)" });
}

function renderQuestion() {
  const question = state.questions[state.question];
  $("#answers").hidden = false;
  $("#round-reveal").hidden = true;
  $("#quiz-retry").hidden = true;
  $("#quiz-status").textContent = "";
  $("#question-title").textContent = question.title;
  $("#progress-label").textContent = `${state.question + 1} / ${state.questions.length}`;
  $("#progress-bar").style.transform = `scaleX(${(state.question + 1) / state.questions.length})`;
  const choices = question.choices || { a: question.a, b: question.b };
  $("#answers").replaceChildren(...Object.entries(choices).map(([key, label]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-button";
    button.innerHTML = `<span class="option-key" aria-hidden="true">${key.toUpperCase()}</span><span class="option-text"></span><span class="arrow" aria-hidden="true">›</span>`;
    button.querySelector(".option-text").textContent = label;
    button.addEventListener("click", () => answer(key));
    return button;
  }));
  if (!$("#quiz").hidden) animateIn($("#question-content"));
}

function startQuiz() {
  state.answers = [];
  state.question = state.invite?.answered || 0;
  state.questions = !state.invite || state.invite.quizId === tasteQuizId
    ? tasteQuestions : questionsFor(state.invite.questionCount);
  state.requestId = makeId();
  $("#quiz-status").textContent = "";
  $("#quiz-retry").hidden = true;
  $("#back-button").hidden = state.invite?.quizId === tasteQuizId;
  $("#question-mode").textContent = state.invite && state.questions !== tasteQuestions ? "猜 TA 的答案" : "选你的口味";
  renderQuestion();
  show("quiz");
  track(state.invite ? "invite_start" : "game_start", state.invite?.id);
}

function answer(key) {
  if (state.submitting) return;
  if (state.questions === tasteQuestions && state.invite) {
    submitTasteRound(key);
    return;
  }
  state.answers[state.question] = key;
  if (state.questions === tasteQuestions) {
    const question = state.questions[state.question];
    showRound("已选 · " + question.choices[key]);
    return;
  }
  nextQuestion();
}

function nextQuestion() {
  if (state.question < state.questions.length - 1) {
    state.question += 1;
    renderQuestion();
    $("#question-title").focus({ preventScroll: true });
  } else if (state.invite) {
    submitPrediction();
  } else {
    show("name-screen");
  }
}

function showRound(choices, reaction = "", matched = false, result = null) {
  const feedback = $("#round-feedback");
  feedback.dataset.tone = reaction ? (matched ? "same" : "different") : "selected";
  $("#round-choices").textContent = choices;
  $("#round-reaction").textContent = reaction;
  $("#round-reaction").hidden = !reaction;
  $("#answers").hidden = true;
  const reveal = $("#round-reveal");
  reveal.hidden = false;
  const next = $("#round-next");
  next.textContent = state.question === state.questions.length - 1
    ? (result ? "查看口味对比" : "完成选题") : "下一题";
  next.onclick = result ? () => {
    history.replaceState({}, "", tasteResultLink(state.invite.id, result.resultId, source));
    renderTasteResult({ ...result, isGuest: true });
  } : nextQuestion;
  animateIn(reveal);
  next.focus({ preventScroll: true });
}

function tasteReaction(question, guestChoice, hostChoice) {
  if (guestChoice !== hostChoice) return question.different;
  return question.choices[guestChoice] === "都吃" ? "高山流水遇知音" : question.same;
}

async function submitTasteRound(choice) {
  state.submitting = true;
  const buttons = [...$("#answers").children];
  buttons.forEach(button => { button.disabled = true; });
  $("#quiz-status").textContent = "正在揭晓…";
  try {
    const guessName = $("#guess-name").value;
    const round = staticMode ? submitStaticRound(state.invite, state.question, choice, guessName)
      : await post(`/api/challenges/${state.invite.id}/answer`, { index: state.question, choice, guessName });
    const question = tasteQuestions[state.question];
    const matched = round.choice === round.creatorChoice;
    state.invite.answered = Math.max(state.invite.answered || 0, state.question + 1);
    $("#quiz-status").textContent = "";
    showRound(`你选 ${question.choices[round.choice]} · TA 选 ${question.choices[round.creatorChoice]}`,
      tasteReaction(question, round.choice, round.creatorChoice), matched, round.result);
  } catch {
    $("#quiz-status").textContent = "这一题暂时没能揭晓，再点一次选项重试。";
  } finally {
    state.submitting = false;
    buttons.forEach(button => { button.disabled = false; });
  }
}

function back() {
  if (state.submitting) return;
  if (!$("#round-reveal").hidden) {
    renderQuestion();
    $("#question-title").focus({ preventScroll: true });
    return;
  }
  $("#quiz-status").textContent = "";
  $("#quiz-retry").hidden = true;
  if (state.question > 0) {
    state.question -= 1;
    renderQuestion();
    $("#question-title").focus({ preventScroll: true });
  } else {
    show(state.invite ? "invite-screen" : "intro");
  }
}

function inviteLink(id, channel = "share", resultId = null) {
  const url = new URL(staticMode ? location.pathname : "/", location.origin);
  const payload = staticMode ? new URLSearchParams() : url.searchParams;
  payload.set("c", id);
  url.searchParams.set("src", channel);
  if (resultId) payload.set("r", resultId);
  if (staticMode) url.hash = payload.toString();
  return url.href;
}

function tasteResultLink(id, resultId, channel = "result") {
  return inviteLink(id, channel, resultId);
}

async function saveChallenge(creatorName, answers) {
  const saved = staticMode ? createStaticChallenge(creatorName, answers, state.requestId) : await post("/api/challenges", {
    creatorName,
    answers,
    requestId: state.requestId,
    parentId: state.parentId,
    quizId: tasteQuizId
  });
  history.replaceState({}, "", inviteLink(saved.id, source));
  renderShare(saved);
}

async function createChallenge(event) {
  event.preventDefault();
  const button = $("#create-button");
  button.disabled = true;
  $("#create-error").textContent = "";
  try {
    await saveChallenge($("#creator-name").value, state.answers);
  } catch {
    $("#create-error").textContent = "挑战生成失败，请重试。";
  } finally {
    button.disabled = false;
  }
}

function renderShare(challenge) {
  state.created = challenge;
  const isTaste = challenge.quizId === tasteQuizId;
  $("#share-title").firstChild.textContent = isTaste ? "发给你的" : "发给那个";
  $("#share-title em").textContent = isTaste ? "饭搭子" : "说很懂你的人";
  $("#share-card-copy").textContent = isTaste ? "你到底懂不懂我？"
    : `我选了 ${challenge.questionCount} 道题。你平时不是说很懂我吗？来猜。`;
  $("#share-button").dataset.link = inviteLink(challenge.id);
  $("#share-button").dataset.challenge = challenge.id;
  $("#share-status").textContent = "";
  $("#share-manual").hidden = true;
  show("share-screen");
}

async function loadChallenge() {
  try {
    let challenge;
    if (staticMode) {
      challenge = readStaticChallenge(challengeId);
      if (!challenge) throw new Error("missing");
    } else {
      const response = await fetch(`/api/challenges/${encodeURIComponent(challengeId)}`, {
        headers: { "X-Player-Id": anonymousId }
      });
      if (!response.ok) throw new Error(response.status === 404 ? "missing" : "network");
      challenge = await response.json();
    }
    state.invite = challenge;
    const resultId = sharedData.get("r") || challenge.resultId;
    if (challenge.quizId === tasteQuizId && resultId) {
      let result;
      if (staticMode) {
        result = readStaticResult(challenge, resultId) ??
          (challenge.resultId ? readStaticResult(challenge, challenge.resultId) : null);
      } else {
        const response = await fetch(`/api/challenges/${challenge.id}/results/${encodeURIComponent(resultId)}`, {
          headers: { "X-Player-Id": anonymousId }
        });
        if (response.ok) result = await response.json();
      }
      if (result) {
        renderTasteResult(result);
        return;
      }
    }
    if (challenge.isCreator) {
      renderShare(challenge);
      return;
    }
    const isTaste = challenge.quizId === tasteQuizId;
    if (staticMode) $("#guess-name").value = challenge.guestName;
    $("#invite-hook").textContent = isTaste ? "想和你测口味" : "想知道你到底懂不懂 TA";
    $("#creator-display").textContent = state.invite.creatorName;
    $("#invite-description").textContent = isTaste ? "按你自己的口味选，答一题就揭晓一题。"
      : `猜猜 TA 会怎么选。共 ${challenge.questionCount} 道题。`;
    $("#invite-start-button").firstChild.textContent = isTaste ? (challenge.answered ? "继续选 " : "开始选 ") : "开始猜 ";
    $("#invite-status").textContent = "";
    show("invite-screen");
    track("invite_open", challengeId);
  } catch (error) {
    state.invite = null;
    show("intro");
    $("#invite-status").textContent = error.message === "missing"
      ? "这个挑战链接已失效。你可以发起自己的挑战。"
      : "暂时打不开挑战，请刷新重试。";
  }
}

async function submitPrediction() {
  if (state.submitting) return;
  state.submitting = true;
  const controls = [...$("#answers").children, $("#back-button"), $("#quiz-retry")];
  for (const control of controls) control.disabled = true;
  $("#quiz-status").textContent = "正在提交…";
  try {
    const result = await post(`/api/challenges/${state.invite.id}/predict`, {
      answers: state.answers,
      guessName: $("#guess-name").value
    });
    renderResult(result);
  } catch {
    $("#quiz-status").textContent = "答案提交失败，请重试。";
    $("#quiz-retry").hidden = false;
  } finally {
    state.submitting = false;
    for (const control of controls) control.disabled = false;
  }
}

function renderResult(result) {
  const total = state.questions.length;
  const titles = total === originalResultMessages.length - 1 ? originalResultMessages : resultMessages;
  const wrongQuestions = [];
  $("#score").textContent = result.score;
  $("#score-total").textContent = total;
  $("#result-title").textContent = titles[result.score];
  $("#match-list").replaceChildren(...result.matches.map((hit, index) => {
    const question = state.questions[index];
    const item = document.createElement("li");
    item.className = `match-item ${hit ? "hit" : "miss"}`;
    item.textContent = `${hit ? "猜中" : "猜反"} · ${question.title}`;
    if (!hit) {
      const guess = result.guesses[index];
      const answer = guess === "a" ? "b" : "a";
      wrongQuestions.push({ title: question.title, guess: question[guess], answer: question[answer] });
    }
    return item;
  }));
  const picker = $("#wrong-question");
  picker.replaceChildren(...wrongQuestions.map((question, index) => new Option(question.title, index)));
  $("#wrong-question-panel").hidden = wrongQuestions.length === 0;
  const updateShare = () => {
    const question = wrongQuestions[picker.selectedIndex];
    const score = `我猜中了 ${result.score}/${total} 题。`;
    if (question) {
      $("#wrong-question-answer").textContent = `我猜你会选「${question.guess}」，结果你选了「${question.answer}」。`;
      $("#result-share-button").dataset.text = [
        score + "但这题我真没想到。",
        question.title,
        $("#wrong-question-answer").textContent
      ].join("\n");
    } else {
      $("#result-share-button").dataset.text = score + "说吧，我们是不是共用一个脑子？";
    }
  };
  picker.onchange = updateShare;
  updateShare();
  show("result-screen");
}

function renderTasteResult(result) {
  const rows = tasteQuestions.map((question, index) => ({
    label: question.label,
    host: question.choices[result.creatorAnswers[index]],
    guest: question.choices[result.guesses[index]],
    matched: result.matches[index],
    reaction: tasteReaction(question, result.guesses[index], result.creatorAnswers[index])
  }));
  const percent = Math.round(result.score / rows.length * 100);
  const reaction = (rows.find(row => !row.matched) || rows[0]).reaction;
  state.tasteResult = { ...result, rows, percent, reaction, nextRequestId: makeId() };
  $("#taste-result-heading").textContent = "口味对比清单";
  $("#taste-reaction").textContent = reaction;
  $("#taste-percentage").textContent = percent + "%";
  $("#taste-score").textContent = `${result.score}/${rows.length} 合拍`;
  $("#taste-host").textContent = result.creatorName;
  $("#taste-guest").textContent = result.guestName;
  $("#taste-rows").replaceChildren(...rows.map(item => {
    const row = document.createElement("tr");
    row.dataset.match = item.matched ? "same" : "different";
    const label = document.createElement("th");
    label.scope = "row";
    label.textContent = item.label;
    row.append(label);
    row.insertCell().textContent = item.host;
    row.insertCell().textContent = item.guest;
    row.insertCell().textContent = item.matched ? "相同" : "不同";
    return row;
  }));
  $("#taste-next-invite").firstChild.textContent = result.isGuest ? "找下一个饭搭子 "
    : result.isCreator ? "再找一个饭搭子 " : "我也来测 ";
  $("#taste-share-link").dataset.link = tasteResultLink(state.invite.id, result.resultId);
  show("taste-result-screen");
}

async function nextTasteInvite() {
  const result = state.tasteResult;
  if (result.isCreator) {
    history.replaceState({}, "", inviteLink(state.invite.id, source));
    renderShare(state.invite);
    return;
  }
  if (!result.isGuest) {
    location.assign(inviteLink(state.invite.id, "result"));
    return;
  }
  const button = $("#taste-next-invite");
  button.disabled = true;
  $("#taste-share-status").textContent = "";
  state.parentId = state.invite.id;
  state.requestId = result.nextRequestId;
  try {
    await saveChallenge(result.guestName, result.guesses);
  } catch {
    $("#taste-share-status").textContent = "邀请链接生成失败，请再试一次。";
  } finally {
    button.disabled = false;
  }
}

async function showTasteStats() {
  if (!this.open) return;
  const status = $("#taste-stats-status");
  const polls = $("#taste-stats-polls");
  status.textContent = "正在加载票数…";
  try {
    const response = await fetch("/api/taste/stats");
    if (!response.ok) throw new Error("Stats request failed");
    const { total, counts } = await response.json();
    status.textContent = total ? `${total} 份答卷 · 每个浏览器按最近一份统计` : "还没有答卷。";
    polls.replaceChildren(...tasteQuestions.map((question, index) => {
      const group = document.createElement("section");
      const title = document.createElement("h3");
      title.textContent = question.title;
      const options = document.createElement("ul");
      for (const [key, choice] of Object.entries(question.choices)) {
        const count = counts[index][key];
        const option = document.createElement("li");
        option.textContent = `${choice} · ${count} 票 · ${total ? Math.round(count / total * 100) : 0}%`;
        options.append(option);
      }
      group.append(title, options);
      return group;
    }));
  } catch {
    status.textContent = "暂时取不到票数，收起后再打开重试。";
  }
}

async function refreshLeaderboard() {
  boardRequest?.abort();
  const request = new AbortController();
  boardRequest = request;
  const challenge = boardLink.dataset.leaderboardFrom === "share-screen" ? state.created : state.invite;
  const status = $("#leaderboard-status");
  const refresh = $("#leaderboard-refresh");
  const table = $("#leaderboard-table");
  refresh.disabled = true;
  status.textContent = "正在加载排名…";
  try {
    const response = await fetch(`/api/challenges/${challenge.id}/leaderboard`, {
      headers: { "X-Player-Id": anonymousId },
      signal: request.signal
    });
    if (!response.ok) throw new Error("Leaderboard request failed");
    const { entries, questionCount } = await response.json();
    if (request.signal.aborted) return;
    table.hidden = entries.length === 0;
    status.textContent = entries.length ? `${entries.length} 位好友已上榜` : "还没有好友答完。";
    $("#leaderboard-entries").replaceChildren(...entries.map(entry => {
      const row = document.createElement("tr");
      row.classList.toggle("current-player", entry.isYou);
      const rank = row.insertCell();
      rank.textContent = entry.rank;
      const name = row.insertCell();
      name.textContent = entry.nickname + (entry.isYou ? "（你）" : "");
      if (entry.resultId) {
        const link = document.createElement("a");
        link.href = tasteResultLink(challenge.id, entry.resultId, source);
        link.textContent = "看对比";
        name.append(link);
      }
      const score = row.insertCell();
      const percentage = document.createElement("strong");
      percentage.textContent = Math.round(entry.score / questionCount * 100) + "%";
      const fraction = document.createElement("small");
      fraction.textContent = `${entry.score} / ${questionCount} 题`;
      score.append(percentage, fraction);
      return row;
    }));
  } catch {
    if (!request.signal.aborted) status.textContent = "排名加载失败，点刷新再试。";
  } finally {
    if (!request.signal.aborted) refresh.disabled = false;
  }
}

async function copyShare(button, status, manual, message) {
  const link = button.dataset.link;
  const content = link ? `${message}\n${link}` : message;
  try {
    await navigator.clipboard.writeText(content);
    manual.hidden = true;
    status.textContent = "已复制，可以发给朋友。";
    if (link && button.dataset.challenge) track("link_copy", button.dataset.challenge);
  } catch {
    status.textContent = "请长按或选中文字，再复制分享。";
    manual.value = content;
    manual.hidden = false;
    manual.select();
  }
}

$("#start-button").addEventListener("click", startQuiz);
$("#invite-form").addEventListener("submit", event => {
  event.preventDefault();
  startQuiz();
});
$("#back-button").addEventListener("click", back);
$("#name-back-button").addEventListener("click", () => {
  renderQuestion();
  show("quiz");
});
$("#name-form").addEventListener("submit", createChallenge);
$("#quiz-retry").addEventListener("click", submitPrediction);
$("#share-button").addEventListener("click", event => {
  copyShare(event.currentTarget, $("#share-status"), $("#share-manual"), $("#share-card-copy").textContent);
});
$("#result-share-button").addEventListener("click", event => {
  copyShare(event.currentTarget, $("#result-status"), $("#result-manual"), event.currentTarget.dataset.text);
});
$("#taste-next-invite").addEventListener("click", nextTasteInvite);
$("#taste-share-link").addEventListener("click", event => {
  const { reaction, score, rows, isGuest, isCreator } = state.tasteResult;
  const pair = isGuest || isCreator ? "我俩" : "这俩人";
  const message = `${pair} ${score}/${rows.length} 合拍。\n${reaction}\n换你来测，看看能不能吃到一桌。`;
  copyShare(event.currentTarget, $("#taste-share-status"), $("#taste-share-manual"), message);
});
$(".taste-stats").addEventListener("toggle", showTasteStats);
$("#taste-open-image").addEventListener("click", () => {
  const url = makeTasteCard(state.tasteResult);
  $("#taste-image").src = url;
  $("#taste-download").href = url;
  $("#taste-image-dialog").showModal();
});
for (const button of document.querySelectorAll("[data-leaderboard-from]")) {
  button.addEventListener("click", () => {
    boardLink = button;
    $("#leaderboard-table").hidden = true;
    show("leaderboard-screen");
    refreshLeaderboard();
  });
}
$("#leaderboard-refresh").addEventListener("click", refreshLeaderboard);
$("#leaderboard-back").addEventListener("click", () => {
  boardRequest?.abort();
  show(boardLink.dataset.leaderboardFrom, false);
  boardLink.focus();
});
$("#new-challenge-button").addEventListener("click", () => {
  history.replaceState({}, "", location.pathname);
  state.parentId = state.invite?.id;
  state.invite = null;
  startQuiz();
});

track("page_view", challengeId || "");
if (staticMode) {
  $("#name-form .name-label span").textContent = "选填 · 链接内可见";
  $("#invite-form .name-label").firstChild.textContent = "昵称 ";
  window.addEventListener("hashchange", () => location.reload());
}
if (challengeId) loadChallenge();
