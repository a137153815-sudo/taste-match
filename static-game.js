import { tasteQuestions, tasteQuizId } from "./questions.js";

const savedRounds = new Map();
const questionCount = tasteQuestions.length;

function cleanNickname(name) {
  return name.trim().slice(0, 20);
}

function encodePayload(payload) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  return "v1." + btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodePayload(token, size) {
  if (!/^v1\.[a-zA-Z0-9_-]{1,512}$/.test(token)) return null;
  try {
    const base64 = token.slice(3).replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(base64), character => character.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (!Array.isArray(payload) || payload.length !== size) return null;
    const [name, answers] = payload;
    if (typeof name !== "string" || !name.trim() || name.length > 20 || !validAnswers(answers, questionCount)) return null;
    return payload;
  } catch {
    return null;
  }
}

function validAnswers(answers, length) {
  return typeof answers === "string" && answers.length === length && length <= questionCount &&
    [...answers].every((choice, index) => Object.hasOwn(tasteQuestions[index].choices, choice));
}

function readRound(id) {
  if (savedRounds.has(id)) return savedRounds.get(id);
  try {
    return JSON.parse(localStorage.getItem("friend-guess-static:" + id));
  } catch {}
}

function saveRound(id, round) {
  try {
    localStorage.setItem("friend-guess-static:" + id, JSON.stringify(round));
    savedRounds.delete(id);
  } catch {
    savedRounds.set(id, round);
  }
}

export function createStaticChallenge(name, answers, nonce) {
  const id = encodePayload([cleanNickname(name) || "你的朋友", answers.join(""), nonce]);
  saveRound(id, { isCreator: true });
  return readStaticChallenge(id);
}

export function readStaticChallenge(id) {
  const payload = decodePayload(id, 3);
  if (!payload || typeof payload[2] !== "string" || !/^[a-f0-9]{32}$/.test(payload[2])) return null;
  const [creatorName, creatorAnswers] = payload;
  const { isCreator = false, answers = "", guestName = "", resultId } = readRound(id) || {};
  return {
    id, quizId: tasteQuizId, questionCount, creatorName, creatorAnswers,
    isCreator, answered: typeof answers === "string" ? answers.length : 0, guestName, resultId
  };
}

export function readStaticResult(challenge, resultId) {
  const payload = decodePayload(resultId, 2);
  if (!payload) return null;
  const [guestName, answers] = payload;
  const guesses = [...answers];
  const matches = guesses.map((answer, index) => answer === challenge.creatorAnswers[index]);
  return {
    score: matches.filter(Boolean).length,
    matches, guesses, guestName, resultId,
    creatorName: challenge.creatorName,
    creatorAnswers: [...challenge.creatorAnswers],
    isCreator: challenge.isCreator,
    isGuest: readRound(challenge.id)?.resultId === resultId
  };
}

export function submitStaticRound(challenge, index, choice, name) {
  const previousRound = readRound(challenge.id);
  const previousAnswers = previousRound?.answers || "";
  if (challenge.isCreator || !tasteQuestions[index] || index > previousAnswers.length) throw new Error("Invalid round");
  const answers = index === previousAnswers.length ? previousAnswers + choice : previousAnswers;
  if (!validAnswers(answers, answers.length)) throw new Error("Invalid choice");
  const guestName = previousRound?.resultId ? previousRound.guestName : cleanNickname(name) || "匿名好友";
  const resultId = answers.length === questionCount ? previousRound?.resultId || encodePayload([guestName, answers]) : null;
  saveRound(challenge.id, { answers, guestName, resultId });
  return {
    choice: answers[index],
    creatorChoice: challenge.creatorAnswers[index],
    result: resultId && index === questionCount - 1 ? readStaticResult(challenge, resultId) : null
  };
}
