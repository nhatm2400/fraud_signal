"use strict";
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (iso) => iso ? new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";
const LEVEL = { red: "Dừng lại", yellow: "Cẩn thận", white: "Chưa thấy dấu hiệu" };
const ENGINE = { llm: "AI", "llm-cache": "AI, kết quả đã lưu", offline: "Bộ luật dự phòng, không dùng AI", rules: "Bộ luật đã đủ, không gọi AI" };
const FALLBACK = { quota: "Đã hết hạn mức gọi AI hôm nay", llm_error: "AI lỗi, đã chuyển sang bộ luật", rules_red: "Luật đã ra Đỏ nên không tốn lượt gọi AI" };
const HOLDER = { individual: "đứng tên cá nhân", organization: "đứng tên tổ chức", unknown: "chưa tra được chủ tài khoản" };

async function api(path, opts = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  let res;
  try { res = await fetch(path, { headers: { "Content-Type": "application/json" }, signal: ctrl.signal, ...opts }); }
  catch (err) { throw new Error(err.name === "AbortError" ? "Máy chủ phản hồi quá lâu, thử lại sau" : "Mất kết nối, thử lại sau"); }
  finally { clearTimeout(timer); }
  if (res.status === 401 && path !== "/api/login") { showLogin(); throw new Error("Chưa đăng nhập"); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Có lỗi, thử lại sau");
  return data;
}

function showLogin() { $("#app").classList.add("hidden"); $("#login").classList.remove("hidden"); }
async function showApp(user) {
  $("#login").classList.add("hidden"); $("#app").classList.remove("hidden");
  $("#who").textContent = user;
  const samples = await api("/api/samples");
  $("#samples").innerHTML = samples.map((s, i) => `<button class="chip" data-i="${i}">${esc(s.title)}</button>`).join(" ");
  $("#samples").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const s = samples[+b.dataset.i];
    $("#text").value = s.text; $("#qr").value = s.qr || "";
    $("#qr-box").open = !!s.qr; $("#qr-msg").textContent = s.qr ? "Đã điền mã QR mẫu." : "";
  };
}

$("#login-form").onsubmit = async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  $("#login-error").textContent = "";
  try {
    const r = await api("/api/login", { method: "POST", body: JSON.stringify({ username: f.get("username"), password: f.get("password") }) });
    if (new URLSearchParams(location.search).get("next") === "vi") { location.href = "/vi"; return; }
    showApp(r.user);
  } catch (err) { $("#login-error").textContent = err.message; }
};
$("#logout").onclick = async () => { await api("/api/logout", { method: "POST" }); showLogin(); };
$("#reset").onclick = async () => {
  $("#reset").disabled = true;
  try { await api("/api/reset", { method: "POST" }); $("#result").innerHTML = ""; currentCampaign = null; $("#detail").innerHTML = ""; if (!$("#tab-radar").classList.contains("hidden")) loadRadar(); }
  finally { $("#reset").disabled = false; }
};

document.querySelectorAll(".tabs button").forEach((b) => b.onclick = () => {
  document.querySelectorAll(".tabs button").forEach((x) => x.classList.toggle("active", x === b));
  document.querySelectorAll(".tab").forEach((t) => t.classList.add("hidden"));
  $("#tab-" + b.dataset.tab).classList.remove("hidden");
  if (b.dataset.tab === "radar") loadRadar();
  if (b.dataset.tab === "accuracy") loadAccuracy();
});

// Giải mã ảnh QR ngay trên trình duyệt, chỉ gửi chuỗi QR lên máy chủ.
$("#qr-file").onchange = (e) => {
  const file = e.target.files[0]; if (!file) return;
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas"); const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
    c.width = img.width * scale; c.height = img.height * scale;
    const ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0, c.width, c.height);
    const code = window.jsQR ? jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height) : null;
    $("#qr-msg").textContent = code ? "Đã đọc được mã QR." : "Không đọc được mã QR từ ảnh này. Thử ảnh rõ hơn hoặc dán chuỗi QR.";
    if (code) $("#qr").value = code.data;
    URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(file);
};

function highlight(text, quotes) {
  const ranges = [];
  for (const q of quotes) { const i = text.indexOf(q); if (q && i >= 0) ranges.push([i, i + q.length]); }
  ranges.sort((a, b) => a[0] - b[0]);
  let out = "", pos = 0;
  for (const [s, e] of ranges) { if (s < pos) continue; out += esc(text.slice(pos, s)) + "<mark>" + esc(text.slice(s, e)) + "</mark>"; pos = e; }
  return out + esc(text.slice(pos));
}

const vnd = (usd) => usd ? `${Math.round(usd * USD_VND).toLocaleString("vi-VN")} đồng` : "0 đồng";
let USD_VND = 26000;
function trace(r) {
  if (!r.trace) return "";
  const total = r.trace.reduce((a, t) => a + t.cost_usd, 0);
  return `<details class="trace" open><summary>Hậu trường: lượt kiểm tra này chạy qua đâu</summary>
    <table class="small">${r.trace.map((t, i) => `<tr><td>${i + 1}</td><td><b>${esc(t.step)}</b><br><span class="muted">${esc(t.by)}</span></td>
      <td>${esc(t.detail)}</td><td class="nowrap">${t.ms} ms<br>${vnd(t.cost_usd)}</td></tr>`).join("")}</table>
    <p class="muted small">Tổng chi phí lượt này: ${vnd(total)} (${total.toFixed(6)} USD). Chỉ bước AI tốn tiền; các bước khác chạy bằng luật trên máy chủ.</p></details>`;
}

function renderResult(r) {
  const rc = r.recipient;
  const camp = r.campaign ? `<div class="banner"><b>Chiến dịch đã được chuyên viên xác nhận: ${esc(r.campaign.name)}</b><br>${esc(r.campaign.warning || "")}</div>` : "";
  $("#result").innerHTML = `
    <div class="card">
      <div class="level ${r.level}"><h2>${esc(LEVEL[r.level])}</h2>
        ${r.reasons.length ? `<ul class="clean">${r.reasons.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : `<div>${esc(r.note || "")}</div>`}
      </div>
      ${camp}
      ${r.scenario ? `<div class="section-title">Giống kịch bản: ${esc(r.scenario.name)} <span class="badge">${r.scenario.strength === "strong" ? "khớp rõ" : "khớp một phần"}</span></div><div class="muted">${esc(r.scenario.summary)}</div>` : ""}
      ${rc ? `<div class="section-title">Người nhận trong mã QR</div>
        <div>${esc(rc.bank)} ${esc(rc.account_masked)}, ${esc(HOLDER[rc.holder_type])}. ${esc(rc.note)}
        ${rc.source === "sample" ? '<span class="badge">dữ liệu mẫu</span>' : ""}</div>` : ""}
      ${r.qr_error ? `<div class="error">${esc(r.qr_error)}</div>` : ""}
      ${r.qr && !r.qr.crc_ok ? `<div class="error">Mã QR sai mã kiểm tra (CRC): có thể đã bị sửa sau khi tạo.</div>` : ""}
      ${r.signals.length ? `<div class="section-title">Dấu hiệu tìm thấy</div>${r.signals.map((s) => `<div class="signal"><b>${esc(s.label)}</b><span class="quote">“${esc(s.quote)}”</span></div>`).join("")}` : ""}
      ${r.masked_text ? `<div class="section-title">Tin nhắn (đã che số)</div><div class="msg">${highlight(r.masked_text, r.signals.map((s) => s.quote))}</div>` : ""}
      <div class="section-title">Việc nên làm</div>
      <ul class="clean">${r.actions.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>
      <div class="meta"><span class="badge">${esc(ENGINE[r.engine] || r.engine)}</span>
        ${r.fallback_reason ? `<span>${esc(FALLBACK[r.fallback_reason] || r.fallback_reason)}</span>` : ""}
        <span>${r.latency_ms} ms</span>${r.campaign_id ? `<span>Đã gom vào chiến dịch #${r.campaign_id} trên bàn chiến dịch</span>` : ""}</div>
      ${trace(r)}
    </div>`;
}

$("#go").onclick = async () => {
  const btn = $("#go"); btn.disabled = true; btn.textContent = "Đang kiểm tra...";
  try {
    const r = await api("/api/check", { method: "POST", body: JSON.stringify({ text: $("#text").value, qr: $("#qr").value }) });
    renderResult(r); $("#result").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (err) { $("#result").innerHTML = `<div class="card error">${esc(err.message)}</div>`; }
  finally { btn.disabled = false; btn.textContent = "Kiểm tra giúp tôi"; }
};

let currentCampaign = null;
async function loadRadar() {
  const list = await api("/api/campaigns");
  $("#campaigns").innerHTML = list.map((c) => `
    <button class="camp ${c.id === currentCampaign ? "active" : ""}" data-id="${c.id}">
      <div class="title">${esc(c.name)} <span class="pill ${c.status}">${esc(c.status_label)}</span></div>
      ${c.tag ? `<div class="muted small">Nhận diện: ${esc(c.tag)}</div>` : ""}
      <div class="muted small">${c.count} lượt · ${c.accounts} số tài khoản · ${c.red} lượt Đỏ · gần nhất ${fmt(c.last_seen)}</div>
      <div class="small">Hệ thống phát hiện ở lượt ${c.detected_at ?? "chưa"} · Luật 3 báo cáo cùng số TK: ${c.baseline_at ? "lượt " + c.baseline_at : "chưa kích hoạt"}</div>
    </button>`).join("") || `<p class="muted">Chưa có chiến dịch.</p>`;
  $("#campaigns").onclick = (e) => { const b = e.target.closest(".camp"); if (b) openCampaign(+b.dataset.id); };
  if (currentCampaign) openCampaign(currentCampaign);
}

async function openCampaign(id) {
  currentCampaign = id;
  document.querySelectorAll(".camp").forEach((b) => b.classList.toggle("active", +b.dataset.id === id));
  let d;
  try { d = await api(`/api/campaigns/${id}`); }
  catch (err) { currentCampaign = null; $("#detail").innerHTML = `<p class="error">${esc(err.message)}</p>`; return; }
  const KIND = { account: "Số tài khoản", phone: "Số điện thoại", domain: "Tên miền", email: "Email" };
  $("#detail").innerHTML = `
    <h3>${esc(d.name)} <span class="pill ${d.status}">${esc(d.status_label)}</span></h3>
    <p>${esc(d.summary)} <span class="badge">${d.draft_engine === "llm" ? "AI soạn nháp" : "nháp theo mẫu"}</span></p>
    <div class="stats">
      <div class="stat"><b>${d.count}</b>lượt hỏi</div>
      <div class="stat"><b>${d.detected_at ? "Lượt " + d.detected_at : "Chưa"}</b>Hệ thống phát hiện</div>
      <div class="stat"><b>${d.baseline_at ? "Lượt " + d.baseline_at : "Chưa"}</b>Luật 3 báo cáo cùng số TK</div>
    </div>
    <div class="section-title">Dấu hiệu thường gặp</div>
    <div>${d.signals.map(([k, n]) => `<span class="badge">${esc(k)}: ${n}</span>`).join(" ")}</div>
    <div class="section-title">Thực thể dùng chung</div>
    ${d.entities.length ? `<table><tr><th>Loại</th><th>Giá trị (đã che)</th><th>Số lượt</th></tr>${d.entities.slice(0, 12).map((e) => `<tr><td>${esc(KIND[e.kind] || e.kind)}</td><td>${esc(e.display)}</td><td>${e.count}</td></tr>`).join("")}</table>` : `<p class="muted">Không có số tài khoản, số điện thoại hay tên miền.</p>`}
    <div class="section-title">Dòng thời gian (mới nhất trước)</div>
    <div class="timeline"><table>${d.timeline.slice(0, 40).map((t) => `<tr><td><span class="dot ${t.level}"></span>${fmt(t.at)}</td><td>${esc(t.quote)} ${t.synthetic ? '<span class="badge">tổng hợp</span>' : ""}</td></tr>`).join("")}</table></div>
    <div class="section-title">Cảnh báo gửi người dùng (sửa trước khi duyệt)</div>
    <textarea id="warning" rows="4" maxlength="600">${esc(d.warning || "")}</textarea>
    <div class="actions">
      ${d.status !== "approved" ? `<button class="primary" data-act="approve">Duyệt và phát cảnh báo</button>` : `<button data-act="revoke">Gỡ duyệt</button>`}
      ${d.status !== "dismissed" ? `<button data-act="dismiss">Bỏ qua</button>` : ""}
    </div>
    <p id="act-error" class="error"></p>
    <div class="section-title">Nhật ký duyệt</div>
    ${d.audit.length ? `<ul class="clean small">${d.audit.map((a) => `<li>${fmt(a.at)} · ${esc(a.actor)} · ${esc(a.action)}</li>`).join("")}</ul>` : `<p class="muted small">Chưa có thao tác.</p>`}`;
  $("#detail").querySelector(".actions").onclick = async (e) => {
    const act = e.target.dataset.act; if (!act) return;
    try {
      const body = act === "approve" ? JSON.stringify({ warning: $("#warning").value }) : undefined;
      await api(`/api/campaigns/${id}/${act}`, { method: "POST", body });
      loadRadar();
    } catch (err) { $("#act-error").textContent = err.message; }
  };
}

async function loadCost() {
  const c = await api("/api/cost");
  USD_VND = c.usd_vnd;
  const pct = (x) => c.checks ? `${Math.round(x / c.checks * 100)}%` : "0%";
  return `<div class="card"><h2>Chi phí vận hành</h2>
    <p class="muted small">Tính từ các lượt kiểm tra thật của tài khoản này, không tính dữ liệu tổng hợp. ${c.model ? `Model ${esc(c.model)}, giá ${c.price_per_1m[0]} / ${c.price_per_1m[1]} USD cho 1 triệu token vào / ra.` : "Chưa bật AI: mọi lượt chạy bằng luật, chi phí 0."}</p>
    <table><tr><td>Số lượt kiểm tra</td><td><b>${c.checks}</b></td></tr>
      <tr><td>Luật tự quyết, không gọi AI</td><td><b>${c.rules_only} (${pct(c.rules_only)})</b></td></tr>
      <tr><td>Dùng lại kết quả AI đã lưu</td><td><b>${c.cache_hits} (${pct(c.cache_hits)})</b></td></tr>
      <tr><td>Phải gọi AI</td><td><b>${c.ai_calls} (${pct(c.ai_calls)})</b></td></tr>
      <tr><td>Tổng chi phí</td><td><b>${c.usd} USD (~${c.vnd.toLocaleString("vi-VN")} đồng)</b></td></tr>
      <tr><td>Chi phí cho 1.000 lượt</td><td><b>${c.usd_per_1000 == null ? "chưa có lượt nào" : `${c.usd_per_1000} USD (~${Math.round(c.usd_per_1000 * c.usd_vnd).toLocaleString("vi-VN")} đồng)`}</b></td></tr>
    </table></div>`;
}

async function loadAccuracy() {
  const costCard = await loadCost().catch(() => "");
  const rows = await api("/api/accuracy");
  if (!rows.length) {
    $("#accuracy").innerHTML = costCard + `<div class="card"><h2>Độ chính xác</h2><p class="muted">Chưa có số đo. Nhóm sẽ chạy <code>python -m eval.run</code> và <code>python -m eval.radar</code>, kết quả hiện ở đây. Trang này không hiển thị số nào chưa đo.</p></div>`;
    return;
  }
  $("#accuracy").innerHTML = costCard + rows.map((r) => `
    <div class="card"><h3>${r.kind === "radar" ? "Gom chiến dịch" : "Cổng kiểm tra"}: ${esc(r.dataset)} · ${esc(r.engine)}</h3>
      <p class="muted small">Đo lúc ${fmt(r.run_at)} trên ${r.n} mẫu. ${esc(r.note || "")}</p>
      <table>${Object.entries(r.metrics).map(([k, v]) => `<tr><td>${esc(k)}</td><td><b>${esc(v)}</b></td></tr>`).join("")}</table>
      ${r.errors && r.errors.length ? `<details><summary>${r.errors.length} ca sai</summary><ul class="small">${r.errors.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></details>` : ""}
    </div>`).join("");
}

api("/api/me").then((r) => showApp(r.user)).catch(() => showLogin());
