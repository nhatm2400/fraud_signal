import "./ui.css";

/** Thanh đo có nhãn cho trình đọc màn hình; số luôn hiện bằng chữ bên cạnh, thanh chỉ để nhìn nhanh. */
export function Meter({ value, max, label, big }: { value: number; max: number; label: string; big?: boolean }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <span
      className={"ui-bar" + (big ? " lg" : "")}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
    >
      <i style={{ width: pct + "%" }} />
    </span>
  );
}
