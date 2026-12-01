import { analysis } from "./scenarios";
import type { AnswerId, ScenarioId } from "../data/types";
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
};
export type Action =
  | { type: "start"; scenario: ScenarioId }
  | { type: "answer"; value: AnswerId }
  | { type: "verify"; value: boolean }
  | { type: "toggle"; level: 1 | 2 }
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
});
export function currentDecision(s: State) {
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
