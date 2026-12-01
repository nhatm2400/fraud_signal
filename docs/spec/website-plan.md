# Website giới thiệu FraudSignal — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Website tĩnh 4 trang phong cách Liquid Glass, có Demo điện thoại mô phỏng chạy hoàn toàn trên trình duyệt, deploy lên Vercel sau khi kiểm kỹ trên máy.

**Architecture:** Ứng dụng Vite + React + TypeScript trong `site/`. Hiệu ứng kính gói trong một component `<Glass>` và một file CSS; khúc xạ SVG chỉ bật khi trình duyệt là Chromium. Demo là máy trạng thái thuần (`reduce(state, action)`) đọc JSON do script Python sinh sẵn từ `transfer.tier0()`, `transfer.decide()` và `analyzer.assess()` offline. Luật chạy thật trên dữ liệu ví mô phỏng; không gọi API, không ghi DB.

**Tech Stack:** Node 24, Vite, React, React Router, TypeScript, Vitest + Testing Library + jsdom, Playwright, Vercel. Python 3 (chỉ cho script xuất dữ liệu demo).

**Spec:** `docs/spec/website-spec.md` (quyết định W-D1 đến W-D10). Bản rà soát trước triển khai: 4 kịch bản, xuất cả 3 tầng thật, giao diện tối chủ đạo/teal, Bàn chiến dịch là mock HTML/CSS, deploy qua Git do chủ repo kết nối.

## Skill dùng cho spec này

| Skill | Dùng ở | Để làm gì |
|---|---|---|
| `vite` | Task 1, 8 | Khởi tạo, cấu hình build, preview |
| `react` | Task 1–7 | Component, router, hook |
| `vitest` | Task 1–7 | Test đơn vị và component |
| `superpowers:test-driven-development` | Mọi task có code | Viết test trước |
| `ui-ux-pro-max:ui-ux-pro-max` | Task 2, 3, 6, 7 | Hệ màu, font, phong cách glassmorphism, kiểm tra UI |
| `design-taste-frontend` | Task 2, 7 | Tránh giao diện kiểu template |
| `accessibility` | Task 2, 3, 6, 8 | Tương phản, bàn phím, ARIA, giảm chuyển động và trong suốt |
| `python` | Task 4 | Script xuất dữ liệu demo |
| `mermaid` | Task 7 | Phác sơ đồ 3 tầng trước khi dựng bằng HTML/CSS |
| `playwright` | Task 8 | Test end-to-end trên trình duyệt thật |
| `web-vitals`, `performance-budget` | Task 8 | LCP, CLS, kích thước bundle |
| `seo` | Task 7 | Tiêu đề, mô tả, Open Graph cho từng trang |
| `run` | Task 8 | Chạy và xem website trên máy |
| `superpowers:verification-before-completion` | Task 8, 9 | Có bằng chứng trước khi nói "xong" |
| `engineering:deploy-checklist` | Task 9 | Danh sách kiểm trước khi lên production |

## Global Constraints

- Làm trên nhánh `feat/site` tách từ `origin/main` sau khi fetch. Commit spec và plan vào commit đầu của nhánh khi triển khai; `_claude/` giữ untracked, chỉ đọc làm tham khảo. Không tự thêm các file untracked khác. Commit theo conventional commits, không thêm dòng Co-Authored-By. Không sửa gì trong `app/`.
- Mọi dependency cài bằng `npm install -E` (ghim đúng phiên bản), chọn bản phát hành ít nhất 2 tuần.
- Copy tiếng Việt, câu ngắn, giọng chủ động. `<html lang="vi">`.
- Font: Inter (Google Fonts) cho chữ, kèm danh sách font dự phòng. Không dùng SF Pro, không dùng logo Apple, không dùng tên, màu, logo của ví thật.
- Kính chỉ dùng cho thanh điều hướng, nút, tab, thanh dưới của điện thoại. Khối nội dung dùng nền đục.
- `@media (prefers-reduced-transparency: reduce)` và `@media (prefers-contrast: more)`: kính thành nền đục. `@media (prefers-reduced-motion: reduce)`: tắt mọi animation.
- Mọi số liệu thống kê trên website phải có link nguồn. Số minh họa phải có chữ "minh họa".
- Tầng 0, ánh xạ câu trả lời tầng 1, phân tích tin nhắn và mức cuối mang nhãn "Kết quả thật của bộ luật (chạy sẵn, chế độ offline)". Ghi rõ lịch sử ví là dữ liệu mô phỏng. Xin quyền, embedding, tín hiệu cộng đồng và chiến dịch giả mang nhãn "Thiết kế mô phỏng"; không nói chúng thực sự hoạt động trên máy người xem.
- Tối làm chủ đạo, màu nhấn teal, vẫn hỗ trợ sáng. Không ép màu hồng của ví thật.
- Deploy production chỉ khi người dùng nói đồng ý rõ ràng trong chat.

## Review Focus

1. Firefox và Safari đọc được `backdrop-filter: url()` nhưng không vẽ gì, làm kính biến mất. Pin: `test_glass_refraction_only_when_chromium` ở Task 2; lớp khúc xạ chỉ gắn khi `supportsBackdropSvg()` trả true.
2. Người dùng bật giảm trong suốt hoặc tăng tương phản thì chữ trên kính phải đọc được. Pin: test `supportsBackdropSvg returns false when reduced transparency is on` ở Task 2, cộng kiểm thủ công và điểm Accessibility của Lighthouse ở Task 8 Step 3.
3. Tải lại trang ở `/demo` hoặc `/rieng-tu` trên Vercel không được ra 404. Pin: `vercel.json` rewrite ở Task 1 và bước kiểm trên bản xem trước ở Task 9.
4. Điện thoại trên màn hẹp 375 px không được làm trang cuộn ngang. Pin: `test_no_horizontal_scroll_at_375` ở Task 8.
5. Người dùng chỉ dùng bàn phím vẫn phải đi hết kịch bản và thấy được focus. Pin: `task flow by keyboard` ở Task 8.

---

### Task 1: Khởi tạo `site/` với router và 4 trang rỗng

**Skills:** `vite`, `react`, `vitest`, `superpowers:test-driven-development`

**Files:**
- Create: `site/` (từ template `react-ts`), `site/vercel.json`, `site/src/App.tsx`, `site/src/pages/{Home,Demo,HowItWorks,Privacy,NotFound}.tsx`, `site/src/test/setup.ts`, `site/src/App.test.tsx`
- Modify: `.gitignore` (thêm `site/node_modules`, `site/dist`, `site/test-results`)

**Interfaces:**
- Produces: `routes` trong `App.tsx`: `/` → `Home`, `/demo` → `Demo`, `/cach-hoat-dong` → `HowItWorks`, `/rieng-tu` → `Privacy`, `*` → `NotFound`. Mỗi trang có đúng một `<h1>`. `App` nhận prop `router?: "browser" | "memory"` và `initialPath?: string` để test.
- `site/vercel.json`: `{"rewrites": [{"source": "/(.*)", "destination": "/index.html"}]}`

- [ ] **Step 1: Khởi tạo**

Trước khi scaffold: `git fetch origin`, tạo `feat/site` từ `origin/main`, rồi commit riêng `docs/spec/website-spec.md` và `docs/spec/website-plan.md`. Không dùng `git add .`.

Chọn phiên bản cụ thể đã phát hành ít nhất 2 tuần cho công cụ scaffold và từng dependency; không dùng `@latest`. Khởi tạo template `react-ts` trong `site/`, cài bằng `npm install -E` (dependency phát triển thêm `-D`): React Router, Vitest, Testing Library, jest-dom, user-event, jsdom. Kiểm tra package.json và lockfile đều ghim phiên bản theo ràng buộc chung.
Thêm script `"test": "vitest run"` và cấu hình `test: { environment: "jsdom", setupFiles: "./src/test/setup.ts" }` vào `vite.config.ts`.

- [ ] **Step 2: Viết test thất bại**

```tsx
// site/src/App.test.tsx
import { render, screen } from "@testing-library/react";
import App from "./App";

const cases: [string, RegExp][] = [
  ["/", /FraudSignal/],
  ["/demo", /Demo/],
  ["/cach-hoat-dong", /Cách hoạt động/],
  ["/rieng-tu", /Quyền riêng tư/],
  ["/khong-co", /Không tìm thấy trang/],
];

test.each(cases)("route %s renders its h1", (path, title) => {
  render(<App router="memory" initialPath={path} />);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(title);
});
```

- [ ] **Step 3: Chạy test, xác nhận thất bại**

Run: `cd site && npm test`
Expected: FAIL, `App` không nhận `initialPath`

- [ ] **Step 4: Viết `App.tsx` và 5 trang theo Interfaces**
- [ ] **Step 5: Chạy test**

Run: `npm test`
Expected: 5 passed

- [ ] **Step 6: Commit**

```bash
git add site .gitignore
git commit -m "feat(site): scaffold Vite React site with four routes"
```

---

### Task 2: Hệ Liquid Glass

**Skills:** `ui-ux-pro-max:ui-ux-pro-max`, `design-taste-frontend`, `accessibility`, `react`, `vitest`

**Files:**
- Create: `site/src/styles/tokens.css`, `site/src/styles/glass.css`, `site/src/glass/displacement.ts`, `site/src/glass/support.ts`, `site/src/glass/Glass.tsx`, `site/src/glass/GlassFilter.tsx`, `site/src/glass/glass.test.tsx`

**Interfaces:**
- Produces:
  - `tokens.css`: biến `--bg`, `--fg`, `--muted`, `--accent`, `--stop` (đỏ, mức Dừng lại), `--caution` (cam, mức Cẩn thận), `--info`, `--glass-tint`, `--glass-rim`, `--glass-shadow`, `--radius-l`, `--font-sans`. Tối là mặc định/chủ đạo; có bộ token sáng khi `prefers-color-scheme: light`. Màu nhấn teal, **không** dùng hồng của ví thật.
  - `glass.css`: lớp `.glass` (lớp 1 như spec W-D3, blur nhỏ 6–10 px, `-webkit-backdrop-filter` đi trước), biến thể `.glass--clear`. Trong `@media (prefers-reduced-transparency: reduce), (prefers-contrast: more)`: `backdrop-filter: none` và nền đục `var(--bg)`.
  - `makeDisplacementMap(width: number, height: number, radius: number, bezel: number): ImageData`: phần trong (cách mép lớn hơn `bezel`) có R = G = 128; trong dải `bezel`, R và G lệch khỏi 128 theo pháp tuyến hướng ra ngoài của mép gần nhất, độ lệch tăng dần về phía mép; A = 255.
  - `supportsBackdropSvg(): boolean`: true chỉ khi `CSS.supports("-webkit-app-region", "inherit")` (dấu hiệu Chromium) và không có `prefers-reduced-transparency: reduce`.
  - `<GlassFilter id: string width: number height: number />`: thẻ `<svg aria-hidden="true">` 0×0 (không `display:none`) chứa `<filter color-interpolation-filters="sRGB">` gồm `feImage` (map dạng data URL) và `feDisplacementMap`.
  - `<Glass as?: keyof JSX.IntrinsicElements; variant?: "regular" | "clear"; refract?: boolean; className?: string; children>`: render phần tử có lớp `glass`; khi `refract` và `supportsBackdropSvg()` thì gắn `GlassFilter` và `style.backdropFilter = "url(#id) blur(2px) saturate(150%)"`.

- [ ] **Step 1: Viết test thất bại**

```tsx
// site/src/glass/glass.test.tsx
import { render } from "@testing-library/react";
import { vi } from "vitest";
import { makeDisplacementMap } from "./displacement";
import * as support from "./support";
import { Glass } from "./Glass";

test("displacement map is neutral in the middle and pushes at the left rim", () => {
  const m = makeDisplacementMap(100, 60, 20, 12);
  const px = (x: number, y: number) => m.data.slice((y * 100 + x) * 4, (y * 100 + x) * 4 + 4);
  expect(Array.from(px(50, 30))).toEqual([128, 128, 128, 255]);
  expect(px(1, 30)[0]).not.toBe(128);
});

test("glass_refraction_only_when_chromium", () => {
  vi.spyOn(support, "supportsBackdropSvg").mockReturnValue(false);
  const { container, rerender } = render(<Glass refract>hi</Glass>);
  expect((container.firstChild as HTMLElement).style.backdropFilter).toBe("");
  vi.spyOn(support, "supportsBackdropSvg").mockReturnValue(true);
  rerender(<Glass refract>hi</Glass>);
  expect((container.querySelector(".glass") as HTMLElement).style.backdropFilter).toContain("url(#");
});

test("supportsBackdropSvg returns false when reduced transparency is on", () => {
  vi.restoreAllMocks();
  vi.stubGlobal("CSS", { supports: () => true });
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduced-transparency"), media: q }));
  expect(support.supportsBackdropSvg()).toBe(false);
  vi.unstubAllGlobals();
});

test("glass renders the requested element", () => {
  const { container } = render(<Glass as="nav">x</Glass>);
  expect(container.querySelector("nav.glass")).not.toBeNull();
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại** (`npm test`, lỗi import)
- [ ] **Step 3: Viết các file theo Interfaces.** Thêm comment `// ponytail: map tính lại khi đổi kích thước, không theo từng khung hình; WebGL nếu cần khúc xạ trên Safari`.
- [ ] **Step 4: Chạy test** (`npm test`, tất cả pass)
- [ ] **Step 5: Commit**

```bash
git add site/src/styles site/src/glass
git commit -m "feat(site): add Liquid Glass styles and refraction component"
```

---

### Task 3: Khung trang — thanh điều hướng kính, chân trang, link bỏ qua

**Skills:** `react`, `accessibility`, `ui-ux-pro-max:ui-ux-pro-max`, `vitest`

**Files:**
- Create: `site/src/layout/{Layout,NavBar,Footer}.tsx`, `site/src/layout/layout.test.tsx`
- Modify: `site/src/App.tsx` (bọc các route trong `Layout`)

**Interfaces:**
- Consumes: `<Glass>` (Task 2)
- Produces: `NavBar` là `<Glass as="nav" refract aria-label="Điều hướng chính">`, cố định ở trên, chứa 4 link: "Trang chủ", "Demo", "Cách hoạt động", "Quyền riêng tư". Link đang mở có `aria-current="page"`. Màn hẹp dưới 640 px: nút "Menu" (`aria-expanded`). `Layout` có link "Bỏ qua tới nội dung" trỏ `#main`, và `<main id="main">`. `Footer` ghi "Bài dự thi MoMo Tech Contest 2026 · Ví trong demo là mô phỏng".

- [ ] **Step 1: Viết test thất bại**

```tsx
// site/src/layout/layout.test.tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";

test("active link has aria-current", () => {
  render(<App router="memory" initialPath="/demo" />);
  expect(screen.getByRole("link", { name: "Demo" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Trang chủ" })).not.toHaveAttribute("aria-current");
});

test("skip link targets main", () => {
  render(<App router="memory" initialPath="/" />);
  expect(screen.getByRole("link", { name: "Bỏ qua tới nội dung" })).toHaveAttribute("href", "#main");
  expect(document.getElementById("main")).not.toBeNull();
});

test("mobile menu toggles", async () => {
  render(<App router="memory" initialPath="/" />);
  const btn = screen.getByRole("button", { name: "Menu" });
  await userEvent.click(btn);
  expect(btn).toHaveAttribute("aria-expanded", "true");
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**
- [ ] **Step 3: Viết layout theo Interfaces**
- [ ] **Step 4: Chạy test** (tất cả pass)
- [ ] **Step 5: Commit** — `git commit -m "feat(site): add glass navigation, footer and skip link"`

---

### Task 4: Xuất kết quả thật của 3 tầng cho Demo

**Skills:** `python`, `superpowers:test-driven-development`

**Files:**
- Create: `eval/export_demo.py`, `tests/test_export_demo.py`, `site/src/data/demoMessages.json` (đầu vào tin nhắn), `site/src/data/demoFixtures.json` (đầu vào giao dịch, mốc thời gian và chiến dịch giả), `site/src/data/analysis.json` (file sinh ra, có commit), `site/src/data/types.ts`

**Interfaces:**
- Produces:
  - `demoMessages.json`: `[{"id": "task" | "deposit" | "auto", "text": str}]`. Lấy nội dung từ prototype; nếu sửa số tài khoản cho khớp fixture thì ghi rõ thay đổi. Tin đặt cọc chưa có đầy đủ trong prototype phải soạn và duyệt trước khi xuất.
  - `demoFixtures.json`: 4 fixture `normal`, `task`, `notification`, `deposit`; chứa giao dịch, tên khóa lịch sử trong `transfer.SCENARIOS`, `now` cố định và `mockCampaign` nullable. `task` dùng nguyên lịch sử `SCENARIOS["task"]`, tài khoản `6629104837`, 3.000.000đ. `normal`, `deposit` dùng lịch sử cùng tên; `notification` dùng lịch sử `normal` và chiến dịch giả đã duyệt có nhãn minh họa. SCENARIOS chỉ chứa lịch sử, không chứa tên người nhận/số tiền giao dịch mới: các trường này khai báo rõ trong fixture, không nói là lấy từ SCENARIOS.
  - `eval.export_demo.export(messages: list[dict], fixtures: dict) -> dict`: chuyển lịch sử tương đối trong SCENARIOS thành thời điểm tuyệt đối theo `now`; gọi `transfer.tier0()` và `transfer.decide()`, không gọi `transfer.assess()` vì hàm đó dùng DB. Không sửa core. Băm tài khoản bằng cùng hàm PII của core, không tự thiết kế lại.
  - Tính `initialStage` đúng nhánh điều phối của `transfer.assess()`: có campaign đã duyệt → `result`; severity `none` → `pass`; còn lại → `ask`, kể cả `strong`. Xuất kết quả cho cả 7 khóa trong `transfer.ANSWERS` và trường hợp không có câu trả lời; mỗi kết quả có bản chưa dán tin và bản đã dán tin (nếu có message).
  - Phân tích tin bằng `analyzer.assess(text)` không truyền `extract`: offline, không ghi DB. Mức cuối lấy từ `transfer.decide(tier0, answer, messageAnalysis)`; giữ nguyên kết quả luật, không ép theo storyboard.
  - JSON đầu ra: `{generated_at, engine: "offline", fixture_now, items: {messageId: {level, label, scenario, signals, masked_text}}, scenarios: {scenarioId: {input, historySource, mockCampaign, tier0, initialStage, withoutAnswer: {beforePaste, afterPaste}, answers: {answerId: {beforePaste, afterPaste}}}}}`. Kết quả quyết mức gồm `{level, scenarioId, reasons}`; `afterPaste` nullable khi không có tin. Đầu vào có nguồn mô phỏng rõ ràng; không xuất mã băm nội bộ không cần thiết.
  - CLI: `python -m eval.export_demo --in site/src/data/demoMessages.json --fixtures site/src/data/demoFixtures.json --out site/src/data/analysis.json`
  - `types.ts`: kiểu `Analysis` khớp JSON, dùng chung trong scenario, reducer và Backstage.

- [ ] **Step 1: Viết test thất bại**

```python
# tests/test_export_demo.py
from eval import export_demo

def test_export_runs_offline_rules_and_keeps_quotes():
    out = export_demo.export([{"id": "x", "text": "Tôi là cán bộ điều tra công an, chuyển tiền vào tài khoản tạm giữ ngay hôm nay, giữ bí mật."}], fixtures={})
    item = out["items"]["x"]
    assert out["engine"] == "offline" and item["level"] == "red"
    assert all(s["quote"] in item["masked_text"] for s in item["signals"])
```

Thêm test fixture: normal → pass; task → strong nhưng vẫn ask, đỏ với cả 7 câu trả lời trước khi dán; deposit → ask và đáp án deposit → vàng; notification → result do chiến dịch giả đã duyệt. Kiểm sau dán khớp `transfer.decide()` và không hạ mức. Chặn mọi đường ghi DB/gọi mạng trong test. So sánh dữ liệu nghiệp vụ qua hai lần export (bỏ `generated_at`) để bảo đảm tái lập.

- [ ] **Step 2: Chạy test, xác nhận thất bại** (`.venv\Scripts\pytest tests/test_export_demo.py -v`, lỗi import)
- [ ] **Step 3: Viết `eval/export_demo.py`, `demoMessages.json`, `types.ts`**
- [ ] **Step 4: Chạy test, rồi sinh file**

Run: `.venv\Scripts\pytest tests/test_export_demo.py -v` rồi `.venv\Scripts\python -m eval.export_demo --in site/src/data/demoMessages.json --fixtures site/src/data/demoFixtures.json --out site/src/data/analysis.json`
Expected: pass; JSON có 3 phân tích tin nhắn, 4 kịch bản và đủ 7 đáp án/kịch bản. Ghi lại mức thật từng tin và mức gộp từng giao dịch. Nếu khác thiết kế, **giữ nguyên kết quả thật**, điều chỉnh flow/test theo code và ghi phát hiện; không ngụy tạo kết quả.

- [ ] **Step 5: Commit** — `git commit -m "feat: export real offline three-tier results for site demo"`

---

### Task 5: Máy trạng thái của Demo

**Skills:** `react`, `vitest`, `superpowers:test-driven-development`

**Files:**
- Create: `site/src/demo/scenarios.ts`, `site/src/demo/flow.ts`, `site/src/demo/flow.test.ts`

**Interfaces:**
- Consumes: `Analysis` (Task 4)
- Produces:
  - `type ScenarioId = "normal" | "task" | "notification" | "deposit"` (thứ tự hiển thị như khai báo).
  - `scenarios: Record<ScenarioId, Scenario>`: metadata hiển thị `{id, label, recipient, amount, note, messageId, start, simulated: {community, consent, embedding}}`. Giao dịch đọc từ JSON đã xuất; tên hiển thị tham khảo prototype, tài khoản task đổi thành `6629104837`. Không có `simulated.tier1` hay `simulated.overall`; stage/mức phải đọc từ `analysis.scenarios[id]`.
  - `type Step = "notif" | "bank" | "ask" | "stop" | "pay" | "otp" | "success" | "consent" | "family" | "end"`
  - `type State = { scenario: ScenarioId; step: Step; answer: AnswerId | null; evidence: boolean; warned: boolean; caution: boolean; verified: boolean; countdown: number; m1: boolean; m2: boolean }`; `AnswerId` là 7 khóa trong bảng ANSWERS, không phải chuỗi tùy ý.
  - `type Action = { type: "start"; scenario: ScenarioId } | { type: "next" } | { type: "answer"; value: AnswerId } | { type: "paste" } | { type: "cancel" } | { type: "proceed" } | { type: "verify"; value: boolean } | { type: "confirm" } | { type: "otp" } | { type: "tick" } | { type: "toggle"; level: 1 | 2 } | { type: "family" } | { type: "back" }`
  - `initial(scenario: ScenarioId): State`; `reduce(state: State, action: Action): State` (hàm thuần). `next` từ notif → bank; từ bank đọc `initialStage` trong JSON: ask → ask, pass → pay, result → mức của `withoutAnswer.beforePaste`. `answer` lưu đáp án và đọc kết quả tương ứng: red → stop, yellow → pay có caution, white → pay. `paste` đọc bản afterPaste, không tự suy diễn kết quả. Vào stop đặt countdown = 5, nhưng dán tin khi đang stop không khởi động lại bộ đếm. Task strong vẫn hỏi, rồi đỏ với mọi đáp án. `proceed` bị bỏ qua khi countdown > 0. `confirm` bị bỏ qua khi caution && !verified. `cancel` ở task → consent, còn lại → end. Đổi kịch bản/reset phải xóa đáp án, bằng chứng, đồng ý và bộ đếm cũ.

- [ ] **Step 1: Viết test thất bại**

```ts
// site/src/demo/flow.test.ts
import { initial, reduce } from "./flow";

const run = (s: Parameters<typeof initial>[0], ...acts: any[]) => acts.reduce(reduce, initial(s));

test("normal goes straight to payment", () => {
  expect(run("normal", { type: "next" }).step).toBe("pay");
});
test("task asks then stops with countdown", () => {
  const s = run("task", { type: "next" }, { type: "answer", value: "task" });
  expect([s.step, s.countdown]).toEqual(["stop", 5]);
  expect(reduce(s, { type: "proceed" }).step).toBe("stop");
  const done = [1, 2, 3, 4, 5].reduce((x) => reduce(x, { type: "tick" }), s);
  expect(reduce(done, { type: "proceed" })).toMatchObject({ step: "pay", warned: true });
});
test("deposit needs verification before OTP", () => {
  const s = run("deposit", { type: "next" }, { type: "answer", value: "deposit" });
  expect(s).toMatchObject({ step: "pay", caution: true });
  expect(reduce(s, { type: "confirm" }).step).toBe("pay");
  expect(reduce(reduce(s, { type: "verify", value: true }), { type: "confirm" }).step).toBe("otp");
});
test("notification starts on lock screen and stops without asking", () => {
  expect(initial("notification").step).toBe("notif");
  expect(run("notification", { type: "next" }, { type: "next" }).step).toBe("stop");
});
test("task remains red for every exported answer", () => {
  for (const value of ["buy", "deposit", "task", "gov", "family", "self", "skip"]) {
    expect(run("task", { type: "next" }, { type: "answer", value }).step).toBe("stop");
  }
});
test("cancel on task offers consent", () => {
  const s = run("task", { type: "next" }, { type: "answer", value: "task" }, { type: "cancel" });
  expect(s.step).toBe("consent");
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**
- [ ] **Step 3: Viết `scenarios.ts`, `flow.ts`**
- [ ] **Step 4: Chạy test** (toàn bộ pass, gồm đủ đáp án, dán tin tùy chọn, reset, back và action không hợp lệ ở từng màn)
- [ ] **Step 5: Commit** — `git commit -m "feat(site): add pure demo flow state machine"`

---

### Task 6: Giao diện Demo — điện thoại, các màn, bảng hậu trường

**Skills:** `react`, `ui-ux-pro-max:ui-ux-pro-max`, `accessibility`, `vitest`

**Files:**
- Create: `site/src/demo/{PhoneFrame,Backstage,ScenarioTabs}.tsx`, `site/src/demo/screens/{Bank,AskSheet,Stop,Pay,Otp,Success,Consent,Family,Notification,End}.tsx`, `site/src/demo/demo.test.tsx`
- Modify: `site/src/pages/Demo.tsx`

**Interfaces:**
- Consumes: `scenarios`, `initial`, `reduce` (Task 5), `analysis.json` (Task 4), `<Glass>` (Task 2)
- Produces: trang Demo gồm `ScenarioTabs` (4 tab, `role="tablist"`), `PhoneFrame` (khung 390×844 thu nhỏ theo bề ngang, ghi "Ví mô phỏng"), `Backstage`. Khi chưa dán tin không hiển thị như thể đã phân tích tin; nút dán nạp đúng tin fixture, không đọc clipboard thật. Sau dán, câu trích tô sáng lấy từ `analysis.items[messageId].signals[].quote` trên `masked_text`. `Backstage` có 2 khối tiêu đề cố định: "Kết quả thật của bộ luật (chạy sẵn, chế độ offline)" (tầng 0, đáp án tầng 1, kết quả tin nếu đã dán và mức gộp từ JSON) và "Thiết kế mô phỏng" (xin quyền, embedding, cộng đồng, chiến dịch giả). Hiện rõ lịch sử ví giả lập và không gọi API. Bộ đếm dùng `setInterval` 1 giây gửi tick, dọn khi đổi màn/kịch bản và unmount. Nút "Vẫn chuyển" disabled khi countdown > 0.

- [ ] **Step 1: Viết test thất bại**

```tsx
// site/src/demo/demo.test.tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";

test("task flow reaches stop screen with real and simulated sections", async () => {
  render(<App router="memory" initialPath="/demo" />);
  await userEvent.click(screen.getByRole("tab", { name: /Làm nhiệm vụ/ }));
  await userEvent.click(screen.getByRole("button", { name: "Tiếp tục" }));
  await userEvent.click(screen.getByRole("button", { name: "Bên tuyển dụng, giao nhiệm vụ" }));
  expect(screen.getByRole("heading", { name: "Dừng lại" })).toBeInTheDocument();
  expect(screen.getByText("Kết quả thật của bộ luật (chạy sẵn, chế độ offline)")).toBeInTheDocument();
  expect(screen.getAllByText("Thiết kế mô phỏng").length).toBeGreaterThan(0);
  expect(screen.getByRole("button", { name: /Vẫn chuyển/ })).toBeDisabled();
});

test("phone is labelled as a simulated wallet", () => {
  render(<App router="memory" initialPath="/demo" />);
  expect(screen.getByText("Ví mô phỏng")).toBeInTheDocument();
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**
- [ ] **Step 3: Viết các component.** Chuyển bố cục từng màn từ `_claude/momo-flow-prototype.html`, đổi sang token của Task 2. Kính chỉ dùng cho thanh dưới của điện thoại, bảng hỏi, và tab kịch bản.
- [ ] **Step 4: Chạy test** (tất cả pass)
- [ ] **Step 5: Commit** — `git commit -m "feat(site): add interactive demo phone with backstage panel"`

---

### Task 7: Nội dung 3 trang còn lại

**Skills:** `react`, `design-taste-frontend`, `mermaid`, `seo`, `vitest`

**Files:**
- Modify: `site/src/pages/{Home,HowItWorks,Privacy}.tsx`, `site/index.html`
- Create: `site/src/pages/pages.test.tsx`, `site/src/content/sources.ts`, `site/src/components/CampaignDeskMock.tsx` (Bàn chiến dịch tĩnh bằng HTML/CSS, theo nhận diện mới, có nhãn "minh họa")

**Interfaces:**
- Produces:
  - `sources.ts`: `export const sources = { flagged592k: { label, url }, simo: { label, url }, vec2text: { label, url } }`. Lấy đúng link trong spec. Bỏ mpsLoss2025 (8.000 tỷ) và circular64 vì không có URL nguồn đã chốt.
  - Mỗi trang đặt `document.title` dạng `"<Tên trang> · FraudSignal"`, và có thẻ mô tả.
  - Trang chủ: hero (kính có khúc xạ, chỉ lớp điều khiển/điều hướng; nội dung vẫn nền đục), 2 nhóm số liệu kèm link từ `sources`, nút "Xem demo" (`<a href="/demo">`).
  - Cách hoạt động: 3 tầng dựng bằng HTML/CSS (phác trước bằng skill `mermaid`, không nhúng thư viện), "Ai quyết mức", `CampaignDeskMock` có tiêu đề/mô tả và nhãn "minh họa". Không giả nút hoạt động trên mock tĩnh, không cần ảnh và không sửa giao diện FastAPI trong `app/`.
  - Quyền riêng tư: 3 mức đồng ý, danh sách "Không bao giờ rời máy", giới hạn iOS, đoạn về Vec2Text kèm link.

- [ ] **Step 1: Viết test thất bại**

```tsx
// site/src/pages/pages.test.tsx
import { render, screen } from "@testing-library/react";
import App from "../App";

test("home statistics all link to a source", () => {
  render(<App router="memory" initialPath="/" />);
  const links = screen.getAllByRole("link", { name: /Nguồn/ });
  expect(links.length).toBeGreaterThanOrEqual(2);
  links.forEach((a) => expect(a.getAttribute("href")).toMatch(/^https:\/\//));
});

test("privacy page lists what never leaves the phone", () => {
  render(<App router="memory" initialPath="/rieng-tu" />);
  expect(screen.getByRole("heading", { name: /Không bao giờ rời máy/ })).toBeInTheDocument();
});

test("pages set document title", () => {
  render(<App router="memory" initialPath="/cach-hoat-dong" />);
  expect(document.title).toBe("Cách hoạt động · FraudSignal");
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**
- [ ] **Step 3: Viết nội dung 3 trang**
- [ ] **Step 4: Chạy test** (tất cả pass)
- [ ] **Step 5: Commit** — `git commit -m "feat(site): add home, how-it-works and privacy content"`

---

### Task 8: Kiểm kỹ trên máy trước khi deploy

**Skills:** `playwright`, `run`, `accessibility`, `web-vitals`, `performance-budget`, `superpowers:verification-before-completion`

**Files:**
- Create: `site/playwright.config.ts`, `site/e2e/site.spec.ts`

**Interfaces:**
- Consumes: toàn bộ website
- Produces: `playwright.config.ts` chạy `npm run build && npm run preview -- --port 4173` làm `webServer`, project `chromium`, `firefox`, `webkit`.

- [ ] **Step 1: Cài và viết test e2e**

Run: `cd site && npm install -E -D @playwright/test && npx playwright install chromium firefox webkit`

```ts
// site/e2e/site.spec.ts
import { test, expect } from "@playwright/test";

for (const path of ["/", "/demo", "/cach-hoat-dong", "/rieng-tu"]) {
  test(`reload works on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
}

test("no horizontal scroll at 375", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of ["/", "/demo", "/cach-hoat-dong", "/rieng-tu"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});

test("task flow by keyboard", async ({ page }) => {
  await page.goto("/demo");
  await page.getByRole("tab", { name: /Làm nhiệm vụ/ }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Tiếp tục" }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Bên tuyển dụng, giao nhiệm vụ" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Dừng lại" })).toBeVisible();
});

test("reduced motion stops animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
  expect(running).toBe(0);
});
```

Ghi chú cho người làm: Playwright không giả lập được `prefers-reduced-transparency`, nên phần này kiểm bằng tay ở Step 3. Phần logic đã có unit test: thêm vào `glass.test.tsx` test `supportsBackdropSvg returns false when reduced transparency is on` (mock `window.matchMedia` trả `matches: true`).

- [ ] **Step 2: Chạy toàn bộ kiểm tra tự động**

Run: `npm run build && npm test && npx playwright test`
Expected: build không lỗi, mọi test pass trên chromium, firefox, webkit.

- [ ] **Step 3: Kiểm thủ công bằng `npm run dev`** trên Chrome, Edge, Firefox:
  - Chrome và Edge: thanh điều hướng và hero có khúc xạ ở mép kính. Firefox: chỉ kính mờ, không có ô trống.
  - Windows: bật Settings › Accessibility › Visual effects › Transparency effects = Off, rồi tải lại. Kính phải thành nền đục, chữ vẫn đọc được.
   - Chạy đủ 4 kịch bản Demo, đối chiếu JSON thật; task đỏ với mọi đáp án, notification bỏ qua hỏi chỉ do chiến dịch giả đã duyệt. Kiểm nhãn minh họa và trạng thái trước/sau dán.
  - Mở DevTools › Lighthouse cho `/` và `/demo` (Mobile). Ghi điểm Performance, Accessibility, và LCP, CLS vào mô tả PR. Mục tiêu: Accessibility ≥ 95, CLS < 0.1, LCP < 2.5 s.

- [ ] **Step 4: Commit** — `git commit -m "test(site): add end-to-end checks across three browsers"`

---

### Task 9: Bản xem trước Vercel, rồi production

**Skills:** `engineering:deploy-checklist`, `superpowers:verification-before-completion`

**Files:**
- Modify: `site/README.md` (cách chạy, cách deploy)

- [ ] **Step 1: Chủ repo kết nối Git với Vercel** cho repo `nhatm2400/fraud_signal`, Root Directory là `site`, Framework là Vite. Kiểm tra quyền và cấu hình production branch trước khi push/merge; không cho merge lên main kích hoạt production trước khi người dùng đồng ý. Không dùng CLI hay fork làm luồng deploy mặc định.
- [ ] **Step 2: Deploy bản xem trước**

Sau Task 8, push nhánh `feat/site` và mở PR khi được yêu cầu. Chủ repo xác nhận tích hợp Git tạo Preview Deployment, chưa merge production.
Expected: link xem trước từ PR. Mở link, tải lại ở `/demo` và `/rieng-tu` (không ra 404). Nhóm kiểm trên iPhone Safari: kính mờ hiện đúng, không có ô trống. Playwright WebKit không thay thế kiểm Safari thật trên iPhone.

- [ ] **Step 3: Dừng lại, hỏi người dùng** với link xem trước và kết quả Task 8. Chỉ khi người dùng nói đồng ý rõ ràng mới làm Step 4.
- [ ] **Step 4: Deploy production**

Chủ repo merge PR vào production branch hoặc promote deployment đã kiểm, chỉ sau đồng ý rõ ràng trong chat. Không tự chạy `npx vercel --prod`.
Expected: link production mở được cả 4 trang, tải lại route không 404.

- [ ] **Step 5: Commit** — `git commit -m "docs(site): add run and deploy instructions"`
