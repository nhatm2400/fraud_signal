export type Level = "white" | "yellow" | "red";
export type ScenarioId = "normal" | "task" | "notification" | "deposit";
export type AnswerId =
  | "buy"
  | "deposit"
  | "task"
  | "gov"
  | "family"
  | "self"
  | "skip";
export type Decision = {
  level: Level;
  scenarioId: string | null;
  reasons: [string, string][];
};
export type MessageAnalysis = {
  level: Level;
  label: string;
  scenario: { id: string; name: string } | null;
  signals: { type: string; label: string; quote: string }[];
  masked_text: string;
};
export type ScenarioAnalysis = {
  input: {
    name: string;
    bank: string;
    account: string;
    amount: number;
    note: string;
  };
  historySource: string;
  messageId: string | null;
  mockCampaign: { name: string; warning: string; entity_match: boolean } | null;
  tier0: { severity: string; signals: string[]; known: boolean };
  initialStage: "pass" | "ask" | "result";
  withoutAnswer: Pair;
  answers: Record<AnswerId, Pair>;
};
type Pair = { beforePaste: Decision; afterPaste: Decision | null };
export type Analysis = {
  generated_at: string;
  engine: string;
  fixture_now: string;
  items: Record<string, MessageAnalysis>;
  scenarios: Record<ScenarioId, ScenarioAnalysis>;
};
