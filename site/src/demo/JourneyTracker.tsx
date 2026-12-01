import type { Step } from "./flow";
import { analysis } from "./scenarios";
import type { ScenarioId } from "../data/types";

interface Phase {
  title: string;
  steps: Step[];
}

// The four moments of a transfer, mapped onto the real flow steps.
const phases: Phase[] = [
  { title: "Mở giao dịch", steps: ["notif", "bank"] },
  { title: "Trả lời một câu", steps: ["ask"] },
  { title: "Xem kết quả kiểm tra", steps: ["stop", "family", "pay"] },
  { title: "Bạn quyết định", steps: ["otp", "success", "end", "consent"] },
];

interface JourneyTrackerProps {
  scenario: ScenarioId;
  step: Step;
}

export function JourneyTracker({ scenario, step }: JourneyTrackerProps) {
  const current = phases.findIndex((p) => p.steps.includes(step));
  const asks = analysis.scenarios[scenario].initialStage === "ask";
  return (
    <ol
      className="journey"
      aria-label="Tiến trình giao dịch"
      style={{ "--journey": current / (phases.length - 1) } as React.CSSProperties}
    >
      {phases.map((p, i) => {
        const skipped = i === 1 && !asks;
        const state =
          i === current ? "is-current" : i < current ? "is-done" : "is-next";
        return (
          <li
            key={p.title}
            className={`${state}${skipped ? " is-skipped" : ""}`}
            aria-current={i === current ? "step" : undefined}
          >
            <span className="journey-mark" aria-hidden="true" />
            <span className="journey-title">{p.title}</span>
            {skipped && (
              <span className="journey-note">
                Không cần hỏi ở tình huống này
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
