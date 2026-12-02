import { useEffect, useState } from "react";
import { api } from "../demo/live";
import { useSession } from "../components/Login";
import { addEntry } from "../history/store";
import type { CheckResult } from "./Result";
import { readQr } from "./qr";

export type Sample = { id: string; title: string; text: string; qr: string };

/** Trạng thái và thao tác của ô kiểm tra nhanh; lưu bản tóm tắt đã che số vào lịch sử khi kiểm tra xong. */
export function useQuickCheck() {
  const user = useSession()?.user ?? null;
  const [samples, setSamples] = useState<Sample[]>([]);
  const [text, setText] = useState("");
  const [qr, setQr] = useState("");
  const [qrMsg, setQrMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api<Sample[]>("/api/samples").then(setSamples, (e: Error) => setError(e.message));
  }, []);

  const pick = (s: Sample) => {
    setText(s.text);
    setQr(s.qr || "");
    setQrMsg(s.qr ? "Đã điền mã QR mẫu." : "");
  };

  const onFile = async (f?: File) => {
    if (!f) return;
    try {
      const code = await readQr(f);
      if (code) setQr(code);
      setQrMsg(code ? "Đã đọc được mã QR." : "Không đọc được mã QR từ ảnh này. Thử ảnh rõ hơn.");
    } catch (e) {
      setQrMsg((e as Error).message);
    }
  };

  const go = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await api<CheckResult>("/api/check", { text, qr });
      setResult(r);
      if (user) {
        addEntry(user, {
          level: r.level,
          scenario: r.scenario?.name ?? null,
          engine: r.engine,
          campaign_id: r.campaign_id,
          text: text.trim() || "(chỉ có mã QR chuyển khoản)",
        });
      }
      setSaved(!!user);
    } catch (e) {
      setResult(null);
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return { samples, text, setText, qr, setQr, qrMsg, busy, error, result, saved, pick, onFile, go };
}
