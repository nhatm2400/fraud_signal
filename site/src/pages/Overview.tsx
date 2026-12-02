import { useEffect, useState } from "react";
import { PageMeta } from "../components/PageMeta";
import { api } from "../demo/live";
import { useSession } from "../components/Login";
import { useHistory } from "../history/useHistory";
import { visibleFirst, type Camp } from "../campaigns/types";
import { trustOf, type Run, type Trust } from "../accuracy/trust";
import { RecentCard, SpreadCard, StartCard, TrustLine, type Loaded } from "../overview/cards";
import "../ui/ui.css";
import "../check/history.css";
import "../overview/overview.css";

function useLoad<T, R = T>(path: string, map: (v: T) => R = (v) => v as unknown as R): Loaded<R> {
  const [v, setV] = useState<Loaded<R>>(undefined);
  useEffect(() => {
    api<T>(path).then(
      (x) => setV(map(x)),
      () => setV(null),
    );
  }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}

/** Trang tóm tắt: việc chính (kiểm tra tin) ở trên, cảnh báo và lịch sử ở giữa, độ chính xác ở dưới. */
export default function Overview() {
  const session = useSession();
  const { entries } = useHistory();
  const camps = useLoad<Camp[]>("/api/campaigns", visibleFirst);
  const trust = useLoad<Run[], Trust | false>("/api/accuracy", (r) => trustOf(r) ?? false);
  return (
    <>
      <PageMeta title="Tổng quan" description="Chiêu lừa đang lan truyền, các lần kiểm tra gần đây và độ chính xác đã đo." />
      <StartCard user={session?.user ?? ""} />
      <div className="ov-grid">
        <SpreadCard camps={camps} />
        <RecentCard entries={entries} />
      </div>
      <TrustLine trust={trust} />
    </>
  );
}
