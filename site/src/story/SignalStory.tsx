import type { CSSProperties, ReactNode } from "react";
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Icon } from "../components/Icon";
import { analysis, answers, money } from "../demo/scenarios";
import messages from "../data/demoMessages.json";

// One beat per FraudSignal tier, all text taken from the real "task" scenario output.
export const BEAT = 120;
export const STORY_FRAMES = BEAT * 3;
export const STORY_FPS = 30;

const task = analysis.scenarios.task;
const steps = [200000, 800000, task.input.amount];
const chainSignal =
  task.tier0.signals.find((s) => s.startsWith("Lần thứ")) ??
  task.tier0.signals[0];
const shownAnswers = answers.filter(([id]) =>
  ["buy", "deposit", "task", "family"].includes(id),
);
const message = messages.find((m) => m.id === "task")?.text ?? "";
const flagged = ["nạp 3.000.000đ", "Hệ thống tự khóa sau 15 phút"];

const ease = (f: number, from: number, to: number) =>
  interpolate(f, [from, to], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

function useRise(delay: number) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({
    frame: frame - delay,
    fps,
    config: { damping: 18, stiffness: 120 },
  });
  return { opacity: p, transform: `translateY(${(1 - p) * 18}px)` };
}

// Every beat fades in, holds, then hands over to the next one.
function Beat({ children }: { children: ReactNode }) {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 12, BEAT - 12, BEAT], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const y = interpolate(frame, [0, 14], [14, 0], {
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill
      className="story-beat"
      style={{ opacity, transform: `translateY(${y}px)` }}
    >
      {children}
    </AbsoluteFill>
  );
}

function LookBeat() {
  const frame = useCurrentFrame();
  const amount =
    Math.round(
      interpolate(frame, [4, 42], [0, task.input.amount], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }) / 1000,
    ) * 1000;
  const chip = [useRise(34), useRise(46), useRise(58)];
  const signal = useRise(74);
  return (
    <Beat>
      <span className="story-label">Giao dịch đang chờ xác nhận</span>
      <strong className="story-amount">{money(amount)}</strong>
      <span className="story-recipient">
        {task.input.name} · ****{task.input.account.slice(-4)}
      </span>
      <div className="story-chain">
        {steps.map((s, i) => (
          <span
            key={s}
            className={i === steps.length - 1 ? "is-last" : undefined}
            style={chip[i]}
          >
            {money(s)}
          </span>
        ))}
      </div>
      <p className="story-signal" style={signal}>
        <Icon name="activity" size={22} /> {chainSignal}
      </p>
    </Beat>
  );
}

function AskBeat() {
  const frame = useCurrentFrame();
  const rises = [useRise(14), useRise(22), useRise(30), useRise(38)];
  const picked = ease(frame, 62, 72);
  return (
    <Beat>
      <span className="story-label">Một câu hỏi, chỉ khi cần</span>
      <strong className="story-question">Ai đang yêu cầu bạn chuyển tiền?</strong>
      <div className="story-answers">
        {shownAnswers.map(([id, label], i) => {
          const isPick = id === "task";
          const style: CSSProperties = {
            ...rises[i],
            ...(isPick
              ? ({ "--pick": picked } as CSSProperties)
              : { opacity: Number(rises[i].opacity) * (1 - picked * 0.55) }),
          };
          return (
            <span
              key={id}
              className={isPick ? "story-answer is-pick" : "story-answer"}
              style={style}
            >
              {label}
              {isPick && picked > 0.5 && <Icon name="check" size={20} />}
            </span>
          );
        })}
      </div>
    </Beat>
  );
}

function ReadBeat() {
  const frame = useCurrentFrame();
  const sweep = [ease(frame, 24, 40), ease(frame, 40, 56)];
  const warn = useRise(70);
  const parts = message.split(new RegExp(`(${flagged.join("|")})`));
  return (
    <Beat>
      <span className="story-label">Bạn dán tin, bộ phân tích chỉ ra câu đáng ngờ</span>
      <p className="story-message">
        {parts.map((part, i) => {
          const k = flagged.indexOf(part);
          return k < 0 ? (
            part
          ) : (
            <mark
              key={i}
              style={{ "--sweep": sweep[k] } as CSSProperties}
            >
              {part}
            </mark>
          );
        })}
      </p>
      <div className="story-warning" style={warn}>
        <Icon size={26} />
        <span>
          <strong>Dừng lại trước khi nạp thêm</strong>
          Mẫu “việc nhẹ lương cao, làm nhiệm vụ”.
        </span>
      </div>
    </Beat>
  );
}

export function SignalStory() {
  return (
    <AbsoluteFill className="story-canvas">
      <Sequence durationInFrames={BEAT} layout="none">
        <LookBeat />
      </Sequence>
      <Sequence from={BEAT} durationInFrames={BEAT} layout="none">
        <AskBeat />
      </Sequence>
      <Sequence from={BEAT * 2} durationInFrames={BEAT} layout="none">
        <ReadBeat />
      </Sequence>
    </AbsoluteFill>
  );
}
