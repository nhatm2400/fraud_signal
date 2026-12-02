import {
  MAX_ENTRIES,
  addEntry,
  clearHistory,
  historyKey,
  maskPreview,
  readHistory,
} from "./store";

const base = { level: "red" as const, scenario: "Giả danh công an", engine: "llm", campaign_id: 12 };

beforeEach(() => localStorage.clear());

test("keeps at most 50 entries, newest first", () => {
  for (let i = 0; i < 55; i++) addEntry("an", { ...base, text: "tin " + i }, 1000 + i);
  const list = readHistory("an");
  expect(list).toHaveLength(MAX_ENTRIES);
  expect(list[0].preview).toBe("tin 54");
  expect(list[49].preview).toBe("tin 5");
});

test("history is stored per user key", () => {
  addEntry("an", { ...base, text: "của An" });
  addEntry("binh", { ...base, text: "của Bình" });
  expect(historyKey("an")).toBe("fs-history:an");
  expect(readHistory("an").map((e) => e.preview)).toEqual(["của An"]);
  expect(readHistory("binh").map((e) => e.preview)).toEqual(["của Bình"]);
  expect(localStorage.getItem("fs-history:an")).toContain("của An");
});

test("masks phone numbers, account numbers and links, caps preview at 80 chars", () => {
  const p = maskPreview(
    "Gọi 0912 345 678 hoặc +84912345678, chuyển vào STK 1903456789012 tại https://vi-xac-thuc.top/a?b=1 ngay",
  );
  expect(p).not.toMatch(/0912|345 678|84912345678|1903456789012|vi-xac-thuc/);
  expect(p).toContain("[số đã che]");
  expect(p).not.toMatch(/\[[^\]]*…$/); // never cut inside a placeholder
  expect(maskPreview("Bấm https://vi-xac-thuc.top/a hoặc giaohang.vn-check.com")).toBe(
    "Bấm [đường dẫn đã che] hoặc [đường dẫn đã che]",
  );
  expect(maskPreview("a ".repeat(100)).length).toBeLessThanOrEqual(80);
  expect(maskPreview("phí lưu kho 35.000đ")).toBe("phí lưu kho 35.000đ");
});

test("never stores the full raw text", () => {
  const raw = "x".repeat(200) + " 0912345678";
  addEntry("an", { ...base, text: raw });
  const stored = localStorage.getItem("fs-history:an") ?? "";
  expect(stored).not.toContain(raw);
  expect(stored).not.toContain("0912345678");
  expect(Object.keys(readHistory("an")[0]).sort()).toEqual(
    ["at", "campaign_id", "engine", "id", "level", "preview", "scenario"].sort(),
  );
});

test("clear removes only that user's history", () => {
  addEntry("an", { ...base, text: "a" });
  addEntry("binh", { ...base, text: "b" });
  clearHistory("an");
  expect(readHistory("an")).toEqual([]);
  expect(readHistory("binh")).toHaveLength(1);
});

test("ignores corrupted storage", () => {
  localStorage.setItem("fs-history:an", "{not json");
  expect(readHistory("an")).toEqual([]);
  localStorage.setItem("fs-history:an", JSON.stringify([{ level: "purple" }, null]));
  expect(readHistory("an")).toEqual([]);
});
