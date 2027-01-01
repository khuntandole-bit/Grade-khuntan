/* หน้าตั้งค่าหน้าตา: แก้ชื่อ สี ฟอนต์ โลโก้ ภาพพื้นหลัง รูปแบบหน้าเข้าสู่ระบบ แล้ว commit ขึ้น GitHub */
(function () {
"use strict";
const $ = id => document.getElementById(id);
const T = window.ITW_THEME;

const BRANDS = [["ม่วง", "#5B2C83"], ["น้ำเงิน", "#1D4E89"], ["ฟ้า", "#0E6E9E"], ["เขียว", "#1F6B4A"], ["เขียวมะกอก", "#4D6B1F"],
  ["แดงเลือดหมู", "#8E1B2C"], ["ชมพู", "#B0306A"], ["ส้มอิฐ", "#C2410C"], ["น้ำตาล", "#7A4A22"], ["เทาเข้ม", "#334155"]];
const ACCENTS = [["ทอง", "#B7791F"], ["ทองอ่อน", "#E0B04A"], ["เงิน", "#94A3B8"], ["ขาว", "#FFFFFF"], ["แดง", "#C62828"], ["เขียว", "#2E7D32"]];

let saved = T.normalize(window.ITW_SITE);   // ค่าที่อยู่บนเว็บตอนนี้
let cfg = Object.assign({}, saved);
let logoUpload = null, bgUpload = null;      // { dataUrl, b64, ext }
let view = "login";

/* ---------- ฟอร์ม ---------- */
const TEXTS = ["orgName", "systemName", "loginTitle", "loginSub", "helpContact", "ownerLine"];
function swatches(el, list, key) {
  el.innerHTML = "";
  for (const [name, hex] of list) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "sw"; b.title = name; b.setAttribute("aria-label", name);
    b.style.background = hex; b.dataset.hex = hex;
    b.onclick = () => { cfg[key] = hex; fill(); update(); };
    el.appendChild(b);
  }
  const pick = document.createElement("input");
  pick.type = "color"; pick.title = "เลือกสีเอง"; pick.setAttribute("aria-label", "เลือกสีเอง");
  pick.oninput = () => { cfg[key] = pick.value.toUpperCase(); mark(el, cfg[key]); update(); };
  el.appendChild(pick);
}
function mark(el, hex) {
  el.querySelectorAll(".sw").forEach(b => b.setAttribute("aria-pressed", b.dataset.hex.toUpperCase() === hex.toUpperCase()));
  el.querySelector("input[type=color]").value = hex;
}
function buildForm() {
  swatches($("brandSw"), BRANDS, "brand");
  swatches($("accentSw"), ACCENTS, "accent");
  for (const id of ["headFont", "bodyFont"]) {
    $(id).innerHTML = Object.keys(T.FONTS).map(f => `<option value="${f}">${f}</option>`).join("");
    $(id).onchange = () => { cfg[id] = $(id).value; update(); };
  }
  $("layouts").innerHTML = Object.entries(T.LAYOUTS).map(([v, n]) =>
    `<button type="button" class="lay" data-v="${v}"><div class="mini"><b></b><i></i></div>${n}</button>`).join("");
  $("layouts").querySelectorAll(".lay").forEach(b => b.onclick = () => { cfg.layout = b.dataset.v; setView("login"); fill(); update(); });
  $("results").innerHTML = Object.entries(T.RESULTS).map(([v, n]) =>
    `<button type="button" class="lay res" data-v="${v}"><div class="mini"><b></b><i></i></div>${n}</button>`).join("");
  $("results").querySelectorAll(".lay").forEach(b => b.onclick = () => { cfg.resultLayout = b.dataset.v; setView("student"); fill(); update(); });
  for (const id of TEXTS) $(id).oninput = () => { cfg[id] = $(id).value; update(); };
  for (const id of ["bgPosMobile", "bgPosDesktop"]) $(id).onchange = () => { cfg[id] = $(id).value; update(); };
}
function fill() {
  for (const id of TEXTS) if ($(id).value !== cfg[id]) $(id).value = cfg[id];
  mark($("brandSw"), cfg.brand); mark($("accentSw"), cfg.accent);
  $("headFont").value = cfg.headFont; $("bodyFont").value = cfg.bodyFont;
  $("layouts").querySelectorAll(".lay").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === cfg.layout));
  $("results").querySelectorAll(".lay").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === cfg.resultLayout));
  $("bgPosMobile").value = cfg.bgPosMobile; $("bgPosDesktop").value = cfg.bgPosDesktop;
  const lg = logoUpload ? logoUpload.dataUrl : cfg.logo, bg = bgUpload ? bgUpload.dataUrl : cfg.background;
  $("logoThumb").style.backgroundImage = lg ? `url("${lg}")` : "none"; $("logoThumb").textContent = lg ? "" : "ไม่มี";
  $("bgThumb").style.backgroundImage = bg ? `url("${bg}")` : "none"; $("bgThumb").textContent = bg ? "" : "ไม่มี";
}

/* ---------- ตัวอย่างสด ---------- */
function previewCfg() {
  return Object.assign({}, cfg, { logo: logoUpload ? logoUpload.dataUrl : cfg.logo, background: bgUpload ? bgUpload.dataUrl : cfg.background });
}
function update() {
  T.apply(Object.assign({}, previewCfg(), { layout: cfg.layout }));   // หน้านี้เองเปลี่ยนสีและฟอนต์ตามด้วย
  const w = $("prev").contentWindow;
  try { w.postMessage({ type: "itw-theme", cfg: previewCfg(), view }, location.origin); } catch {}
}
$("prev").addEventListener("load", update);
function setView(v) {
  view = v;
  document.querySelectorAll(".prev-tabs [data-view]").forEach(x => x.setAttribute("aria-pressed", x.dataset.view === v));
}
document.querySelectorAll(".prev-tabs [data-view]").forEach(b => b.onclick = () => { setView(b.dataset.view); update(); });
$("openFull").onclick = () => { const w = window.open("index.html?preview=1", "_blank"); if (w) w.addEventListener("load", () => w.postMessage({ type: "itw-theme", cfg: previewCfg(), view }, location.origin)); };

/* ---------- รูปภาพ: ย่อขนาดก่อนอัปโหลด ---------- */
function loadImage(file) {
  return new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = rej; img.src = URL.createObjectURL(file); });
}
async function shrink(file, maxW, type, quality) {
  const img = await loadImage(file);
  const k = Math.min(1, maxW / img.naturalWidth);
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  const dataUrl = c.toDataURL(type, quality);
  return { dataUrl, b64: dataUrl.split(",")[1], ext: type === "image/png" ? "png" : "jpg" };
}
$("logoPick").onclick = () => $("logoFile").click();
$("bgPick").onclick = () => $("bgFile").click();
$("logoFile").onchange = async () => {
  const f = $("logoFile").files[0]; $("logoFile").value = ""; if (!f) return;
  try { logoUpload = await shrink(f, 360, "image/png"); fill(); update(); } catch { $("saveLog").textContent = "เปิดรูปโลโก้ไม่ได้ ลองใช้ไฟล์ PNG หรือ JPG"; }
};
$("bgFile").onchange = async () => {
  const f = $("bgFile").files[0]; $("bgFile").value = ""; if (!f) return;
  try { bgUpload = await shrink(f, 1600, "image/jpeg", 0.82); fill(); update(); } catch { $("saveLog").textContent = "เปิดภาพไม่ได้ ลองใช้ไฟล์ JPG หรือ PNG"; }
};
$("logoNone").onclick = () => { logoUpload = null; cfg.logo = ""; fill(); update(); };
$("bgNone").onclick = () => { bgUpload = null; cfg.background = ""; fill(); update(); };

/* ---------- GitHub ---------- */
function ghSettings() {
  return ITW_AUTH.getGh() || {};   // ใช้ token เดียวกับหน้าผู้ดูแล (เข้ารหัสด้วยรหัสผ่านผู้ดูแล)
}
function guessRepo() {
  const m = /^([^.]+)\.github\.io$/i.exec(location.hostname);
  if (!m) return {};
  const seg = location.pathname.split("/").filter(Boolean)[0];
  return { owner: m[1], repo: seg && !/\.html$/.test(seg) ? seg : m[1] + ".github.io" };
}
function currentGh() {
  const s = ghSettings();
  if (s.token) return s;
  return { owner: $("ghOwner").value.trim(), repo: $("ghRepo").value.trim(), branch: "main", token: $("ghToken").value.trim() };
}
function initGh() {
  const s = ghSettings();
  if (s.token) { $("ghState").textContent = `ใช้ token ที่จำไว้ในเครื่องนี้ (${s.owner}/${s.repo})`; return; }
  const g = guessRepo();
  $("ghOwner").value = g.owner || ""; $("ghRepo").value = g.repo || "";
  $("ghForm").hidden = false;
  $("ghState").textContent = "ยังไม่มี token ในเครื่องนี้ ใส่ครั้งเดียว ระบบจะจำไว้ให้ทั้งหน้านี้และหน้าผู้ดูแล";
}
async function gh(s, path, opts = {}) {
  const r = await fetch(`https://api.github.com/repos/${encodeURIComponent(s.owner)}/${encodeURIComponent(s.repo)}${path}`, {
    ...opts,
    headers: { "Authorization": "Bearer " + s.token, "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...(opts.body ? { "Content-Type": "application/json" } : {}) }
  });
  if (!r.ok) { let d = ""; try { d = (await r.json()).message || ""; } catch {} const e = new Error(d || ("HTTP " + r.status)); e.status = r.status; throw e; }
  return r.status === 204 ? null : r.json();
}
function ghError(e) {
  if (e.status === 401) return "Token ไม่ถูกต้องหรือหมดอายุ สร้าง token ใหม่แล้วใส่อีกครั้ง";
  if (e.status === 403) return "Token ไม่มีสิทธิ์เขียนไฟล์ ตั้งค่า Contents เป็น Read and write";
  if (e.status === 404) return "ไม่พบ repository นี้ หรือ token ไม่ได้รับสิทธิ์เข้าถึง";
  return "บันทึกไม่สำเร็จ: " + (e.message || e);
}

/* ---------- ไฟล์ที่จะบันทึก ---------- */
function buildFiles() {
  const stamp = Date.now().toString(36);
  const out = Object.assign({}, cfg);
  const files = [];   // { path, content, encoding }
  if (logoUpload) { out.logo = `assets/site-logo.${logoUpload.ext}?v=${stamp}`; files.push({ path: `assets/site-logo.${logoUpload.ext}`, content: logoUpload.b64, encoding: "base64" }); }
  if (bgUpload) { out.background = `assets/site-bg.${bgUpload.ext}?v=${stamp}`; files.push({ path: `assets/site-bg.${bgUpload.ext}`, content: bgUpload.b64, encoding: "base64" }); }
  const js = "/* การตั้งค่าหน้าตาของแต่ละ สกร. แก้ได้ที่หน้า settings.html (ไม่ต้องแก้ไฟล์นี้เอง) */\nwindow.ITW_SITE = " + JSON.stringify(T.normalize(out), null, 2) + ";\n";
  files.push({ path: "assets/site-config.js", content: js, encoding: "utf-8" });
  return { files, out: T.normalize(out) };
}

async function save() {
  const btn = $("saveBtn"), log = $("saveLog");
  const s = currentGh();
  if (!s.owner || !s.repo || !s.token) { log.textContent = "กรอกชื่อบัญชี ชื่อ repository และ token ก่อน"; $("ghForm").hidden = false; return; }
  btn.disabled = true; log.textContent = "กำลังบันทึก…";
  try {
    const { files, out } = buildFiles();
    const branch = s.branch || "main";
    const ref = await gh(s, `/git/ref/heads/${encodeURIComponent(branch)}`);
    const head = await gh(s, `/git/commits/${ref.object.sha}`);
    const tree = [];
    for (const f of files) {
      const blob = await gh(s, "/git/blobs", { method: "POST", body: JSON.stringify({ content: f.content, encoding: f.encoding }) });
      tree.push({ path: f.path, mode: "100644", type: "blob", sha: blob.sha });
    }
    const nt = await gh(s, "/git/trees", { method: "POST", body: JSON.stringify({ base_tree: head.tree.sha, tree }) });
    const cm = await gh(s, "/git/commits", { method: "POST", body: JSON.stringify({ message: "ตั้งค่าหน้าตา: " + out.orgName, tree: nt.sha, parents: [ref.object.sha] }) });
    await gh(s, `/git/refs/heads/${encodeURIComponent(branch)}`, { method: "PATCH", body: JSON.stringify({ sha: cm.sha }) });
    if (!ghSettings().token) { await ITW_AUTH.setGh({ owner: s.owner, repo: s.repo, branch, token: s.token }); $("ghForm").hidden = true; initGh(); }
    saved = out; cfg = Object.assign({}, out); logoUpload = bgUpload = null;
    log.textContent = "บันทึกเรียบร้อย หน้าเว็บจะเปลี่ยนภายในประมาณ 1–5 นาที (ถ้ายังเห็นแบบเดิม กด Ctrl + F5)";
  } catch (e) {
    log.textContent = e.status ? ghError(e) : "บันทึกไม่สำเร็จ: " + (e.message || e);
  } finally { btn.disabled = false; }
}

async function download() {
  const { files } = buildFiles();
  const zip = new JSZip();
  for (const f of files) zip.file(f.path, f.content, { base64: f.encoding === "base64" });
  const blob = await zip.generateAsync({ type: "blob" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "site-settings.zip";
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  $("saveLog").textContent = "ดาวน์โหลด site-settings.zip แล้ว แตกไฟล์ แล้วอัปโหลดไฟล์ในโฟลเดอร์ assets ขึ้นโฟลเดอร์ assets ของ repository";
}

$("saveBtn").onclick = save;
$("dlBtn").onclick = download;
$("resetBtn").onclick = () => { cfg = Object.assign({}, saved); logoUpload = bgUpload = null; fill(); update(); $("saveLog").textContent = "คืนค่าเป็นแบบที่บันทึกไว้บนเว็บแล้ว"; };
$("setForm").addEventListener("submit", e => e.preventDefault());

/* ---------- เปลี่ยนชื่อผู้ใช้/รหัสผ่านผู้ดูแล ---------- */
$("pwBtn").onclick = async () => {
  const log = $("pwLog"), u = $("newUser").value.trim(), p1 = $("newPass").value, p2 = $("newPass2").value, cur = $("curPass").value;
  if (!cur) { log.textContent = "ใส่รหัสผ่านปัจจุบัน"; return; }
  if (!u) { log.textContent = "ใส่ชื่อผู้ใช้"; return; }
  if (p1.length < 8) { log.textContent = "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร"; return; }
  if (p1 !== p2) { log.textContent = "ยืนยันรหัสผ่านไม่ตรงกัน"; return; }
  $("pwBtn").disabled = true; log.textContent = "กำลังตรวจสอบ…";
  try {
    if (!(await ITW_AUTH.checkPassword(ITW_AUTH.currentUser(), cur))) { log.textContent = "รหัสผ่านปัจจุบันไม่ถูกต้อง"; return; }
    log.textContent = "กำลังบันทึก…";
    await ITW_AUTH.changeCredentials(u, p1); $("curPass").value = $("newPass").value = $("newPass2").value = ""; log.textContent = "เปลี่ยนเรียบร้อย ครั้งต่อไปใช้ชื่อผู้ใช้และรหัสผ่านใหม่ (ทุกเครื่องที่เคยจำ token ไว้ต้องใส่ token ใหม่หนึ่งครั้ง)"; }
  catch (e) { log.textContent = e.status ? ghError(e) : "เปลี่ยนไม่สำเร็จ: " + (e.message || e); }
  finally { $("pwBtn").disabled = false; }
};

buildForm(); fill(); update();
ITW_AUTH.whenReady(() => {
  initGh();
  $("newUser").value = ITW_AUTH.currentUser();
  if (location.hash === "#account") setTimeout(() => { $("account").scrollIntoView({ block: "start" }); $("curPass").focus(); }, 50);
});
})();
