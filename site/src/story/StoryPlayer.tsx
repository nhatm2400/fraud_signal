import { useEffect, useRef, useState } from "react";
import { Player, type PlayerRef } from "@remotion/player";
import { Icon } from "../components/Icon";
import { BEAT, STORY_FPS, STORY_FRAMES, SignalStory } from "./SignalStory";

const beats = [
  ["Nhìn giao dịch", "Người nhận mới? Số tiền khác thói quen? Nhiều lần nạp liên tiếp?"],
  ["Hỏi đúng một câu", "Ai đang yêu cầu bạn chuyển tiền? Một câu trả lời để hiểu ngữ cảnh."],
  ["Đọc dấu hiệu trong tin", "Khi bạn chọn dán tin, bộ phân tích trích đúng câu đáng ngờ."],
] as const;

// Narrow screens get a narrower canvas so the scaled text stays readable.
const compact = () =>
  window.matchMedia?.("(max-width: 640px)").matches ?? false;

const reduceMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

// Remotion owns the frames; React only re-renders when the active beat changes.
export default function StoryPlayer() {
  const player = useRef<PlayerRef>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const [beat, setBeat] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reduced] = useState(reduceMotion);
  const [size] = useState(() => (compact() ? [400, 540] : [640, 500]));

  useEffect(() => {
    const p = player.current;
    if (!p) return;
    const onFrame = (e: { detail: { frame: number } }) => {
      const f = e.detail.frame;
      const i = Math.min(beats.length - 1, Math.floor(f / BEAT));
      setBeat(i);
      bars.current.forEach((bar, k) => {
        if (bar) bar.style.transform = `scaleX(${k === i ? (f % BEAT) / BEAT : 0})`;
      });
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    p.addEventListener("frameupdate", onFrame);
    p.addEventListener("play", onPlay);
    p.addEventListener("pause", onPause);
    // Only play while on screen, and never on its own under reduced motion.
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            ([entry]) => {
              if (reduced) return;
              if (entry.isIntersecting) p.play();
              else p.pause();
            },
            { threshold: 0.4 },
          );
    if (io && wrap.current) io.observe(wrap.current);
    return () => {
      io?.disconnect();
      p.removeEventListener("frameupdate", onFrame);
      p.removeEventListener("play", onPlay);
      p.removeEventListener("pause", onPause);
    };
  }, [reduced]);

  const show = (i: number) => {
    const p = player.current;
    if (!p) return;
    // Reduced motion jumps to the settled end of the beat instead of replaying it.
    p.seekTo(i * BEAT + (reduced ? BEAT - 20 : 0));
    setBeat(i);
    if (!reduced) p.play();
  };

  return (
    <div className="story" ref={wrap}>
      <ol className="story-beats">
        {beats.map(([title, text], i) => (
          <li key={title}>
            <button
              type="button"
              className={i === beat ? "is-active" : undefined}
              aria-current={i === beat ? "step" : undefined}
              onClick={() => show(i)}
            >
              <strong>{title}</strong>
              <span>{text}</span>
              <span className="story-bar" aria-hidden="true">
                <span ref={(el) => { bars.current[i] = el; }} />
              </span>
            </button>
          </li>
        ))}
      </ol>
      <figure className="story-stage">
        <Player
          ref={player}
          component={SignalStory}
          durationInFrames={STORY_FRAMES}
          fps={STORY_FPS}
          compositionWidth={size[0]}
          compositionHeight={size[1]}
          initialFrame={reduced ? BEAT - 20 : 16}
          loop
          controls={false}
          clickToPlay={false}
          spaceKeyToPlayOrPause={false}
          numberOfSharedAudioTags={0}
          acknowledgeRemotionLicense
          style={{ width: "100%", aspectRatio: `${size[0]} / ${size[1]}` }}
        />
        <button
          type="button"
          className="story-toggle"
          aria-label={playing ? "Tạm dừng minh họa" : "Phát minh họa"}
          onClick={() => (playing ? player.current?.pause() : player.current?.play())}
        >
          <Icon name={playing ? "pause" : "play"} size={18} />
        </button>
        <figcaption>Minh họa bằng kết quả thật của tình huống “Làm nhiệm vụ”.</figcaption>
      </figure>
    </div>
  );
}
