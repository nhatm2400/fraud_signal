import { analysis } from "./scenarios";
import type { AnswerId, Decision, ScenarioId } from "../data/types";
import { liveKey, type LiveResult } from "./live";
export type Step =
  | "notif"
  | "bank"
  | "ask"
  | "stop"
  | "pay"
  | "otp"
  | "success"
  | "consent"
  | "family"
  | "end";
export type State = {
  scenario: ScenarioId;
  step: Step;
  answer: AnswerId | null;
  evidence: boolean;
  warned: boolean;
  caution: boolean;
  verified: boolean;
  countdown: number;
  m1: boolean;
  m2: boolean;
  live: LiveResult | null;
};
export type Action =
  | { type: "start"; scenario: ScenarioId }
  | { type: "answer"; value: AnswerId }
  | { type: "verify"; value: boolean }
  | { type: "toggle"; level: 1 | 2 }
  | { type: "live"; key: string; result: LiveResult }
  | {
      type:
        | "next"
        | "paste"
        | "cancel"
        | "proceed"
        | "confirm"
        | "otp"
        | "tick"
        | "family"
        | "back";
    };
export const initial = (scenario: ScenarioId): State => ({
  scenario,
  step: scenario === "notification" ? "notif" : "bank",
  answer: null,
  evidence: false,
  warned: false,
  caution: false,
  verified: false,
  countdown: 0,
  m1: false,
  m2: false,
  live: null,
});
export function currentDecision(s: State): Decision {
  // Kết quả từ máy chủ thật thắng kết quả chạy sẵn; chạy sẵn chỉ là dự phòng khi mất mạng.
  if (s.live?.stage === "result" && s.live.level)
    return {
      level: s.live.level,
      scenarioId: null,
      reasons: (s.live.reasons ?? []).map((r) => [r.tag, r.text]),
    };
  const a = analysis.scenarios[s.scenario];
  const pair = s.answer ? a.answers[s.answer] : a.withoutAnswer;
  return (s.evidence && pair.afterPaste) || pair.beforePaste;
}
function result(s: State): State {
  const level = currentDecision(s).level;
  return {
    ...s,
    step: level === "red" ? "stop" : "pay",
    caution: level === "yellow",
    countdown: level === "red" ? (s.step === "stop" ? s.countdown : 5) : 0,
  };
}
export function reduce(s: State, a: Action): State {
  if (a.type === "start") return initial(a.scenario);
  if (a.type === "live") {
    // Bỏ kết quả về muộn của một lượt cũ.
    if (a.key !== liveKey(s) || !["stop", "pay"].includes(s.step)) return s;
    const next = { ...s, live: a.result };
    return a.result.stage === "result" && !s.warned ? result(next) : next;
  }
  if (a.type === "answer" || a.type === "paste") s = { ...s, live: null };
  if (a.type === "next") {
    if (s.step === "notif") return { ...s, step: "bank" };
    if (s.step === "bank")
      return analysis.scenarios[s.scenario].initialStage === "ask"
        ? { ...s, step: "ask" }
        : result(s);
  }
  if (a.type === "answer" && s.step === "ask")
    return result({ ...s, answer: a.value });
  if (
    a.type === "paste" &&
    ["stop", "pay"].includes(s.step) &&
    analysis.scenarios[s.scenario].messageId
  )
    return result({ ...s, evidence: true });
  if (a.type === "tick" && s.step === "stop")
    return { ...s, countdown: Math.max(0, s.countdown - 1) };
  if (a.type === "proceed" && s.step === "stop" && s.countdown === 0)
    return { ...s, step: "pay", warned: true };
  if (a.type === "verify" && s.step === "pay")
    return { ...s, verified: a.value };
  if (a.type === "confirm" && s.step === "pay" && (!s.caution || s.verified))
    return { ...s, step: "otp" };
  if (a.type === "otp" && s.step === "otp") return { ...s, step: "success" };
  if (a.type === "cancel" && ["stop", "pay", "ask"].includes(s.step))
    return { ...s, step: s.scenario === "task" ? "consent" : "end" };
  if (a.type === "toggle" && s.step === "consent")
    return a.level === 1
      ? { ...s, m1: !s.m1, m2: s.m1 ? false : s.m2 }
      : { ...s, m2: !s.m2, m1: !s.m2 ? true : s.m1 };
  if (a.type === "confirm" && s.step === "consent")
    return { ...s, step: "end" };
  if (a.type === "family" && s.step === "stop") return { ...s, step: "family" };
  if (a.type === "back")
    return s.step === "family" ? { ...s, step: "stop" } : initial(s.scenario);
  return s;
}
