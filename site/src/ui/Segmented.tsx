import type { ReactNode } from "react";
import "./ui.css";

export type SegOption<T extends string> = { value: T; label: ReactNode; title?: string };

type Props<T extends string> = {
  label: string;
  value: T;
  options: SegOption<T>[];
  onChange: (v: T) => void;
};

/** Nhóm nút bật/tắt loại trừ nhau. Mỗi nút có aria-pressed để trình đọc màn hình biết nút nào đang chọn. */
export function Segmented<T extends string>({ label, value, options, onChange }: Props<T>) {
  return (
    <div className="ui-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="ui-seg-b"
          aria-pressed={o.value === value}
          aria-label={o.title}
          title={o.title}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
