/* เข้าสู่ระบบผู้ดูแล (หน้า admin.html และ settings.html)
   - ชื่อผู้ใช้และรหัสผ่านไม่ถูกเก็บไว้ที่ใด เก็บเฉพาะค่าตรวจสอบที่ย้อนกลับไม่ได้ใน assets/admin-auth.js
   - token ของ GitHub ถูกเข้ารหัสด้วยรหัสผ่านก่อนจำไว้ในเครื่อง คนที่ใช้เครื่องเดียวกันแต่ไม่รู้รหัสผ่านจึงใช้ไม่ได้ */
(function (g) {
  "use strict";
  const ENC_KEY = "itw-admin-gh-enc";      // token ที่เข้ารหัสแล้ว (localStorage)
  const OLD_KEY = "itw-admin-gh";          // token แบบเดิม (ยังไม่เข้ารหัส) จะถูกย้ายแล้วลบทิ้ง
  const SES_KEY = "itw-admin-session";     // กุญแจของแท็บนี้ หายเมื่อปิดแท็บ
  const SES_USER = "itw-admin-user";       // ชื่อผู้ใช้ที่เข้าสู่ระบบอยู่ (เฉพาะแท็บนี้)
  const ITER = 200000;
  const te = new TextEncoder(), td = new TextDecoder();
  const b64 = u8 => btoa(String.fromCharCode(...u8));
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const hex = u8 => Array.from(u8, b => b.toString(16).padStart(2, "0")).join("");
  const norm = (u, p) => String(u || "").trim().toLowerCase() + "\n" + String(p || "");

  let key = null;          // CryptoKey AES-GCM
  let gh = null;           // { owner, repo, branch, token }
  const waiters = [];

  async function derive(user, pass, saltB64, iter) {
    const base = await crypto.subtle.importKey("raw", te.encode(norm(user, pass)), "PBKDF2", false, ["deriveBits"]);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unb64(saltB64), iterations: iter }, base, 512));
    return { raw: bits.slice(0, 32), check: hex(bits.slice(32)) };
  }
  const importKey = raw => crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
  async function enc(obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, te.encode(JSON.stringify(obj))));
    return JSON.stringify({ iv: b64(iv), ct: b64(ct) });
  }
  async function dec(s) {
    const o = JSON.parse(s);
    return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(o.iv) }, key, unb64(o.ct))));
  }
  const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }, del: k => { try { localStorage.removeItem(k); } catch {} } };
  const ss = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} }, del: k => { try { sessionStorage.removeItem(k); } catch {} } };

  async function loadGh() {
    gh = null;
    const e = ls.get(ENC_KEY);
    if (e) { try { gh = await dec(e); } catch { gh = null; } }
    const old = ls.get(OLD_KEY);   // ย้าย token แบบเดิมมาเข้ารหัส
    if (old) {
      try { const o = JSON.parse(old); if (o && o.token && !gh) { gh = o; ls.set(ENC_KEY, await enc(o)); } } catch {}
      ls.del(OLD_KEY);
    }
  }
  async function unlock(raw) {
    key = await importKey(raw);
    ss.set(SES_KEY, b64(raw));
    await loadGh();
    document.documentElement.classList.remove("auth-locked");
    const gate = document.getElementById("authGate"); if (gate) gate.remove();
    addLogout();
    while (waiters.length) { try { waiters.shift()(); } catch (e) { console.error(e); } }
  }
  function lock() {
    key = null; gh = null; ss.del(SES_KEY); ss.del(SES_USER);
    location.reload();
  }
  function addLogout() {
    const bar = document.getElementById("bandActions");
    if (!bar || document.getElementById("authLogout")) return;
    const b = document.createElement("button");
    b.type = "button"; b.id = "authLogout"; b.className = "btn ghost"; b.textContent = "ออกจากระบบ";
    b.onclick = lock; bar.appendChild(document.createTextNode(" ")); bar.appendChild(b);
  }

  /* ---------- หน้าจอเข้าสู่ระบบ ---------- */
  function gateHtml(setup) {
    const eye = `<button type="button" class="pw-eye" data-eye aria-label="แสดงรหัสผ่าน"><svg class="eye-open" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg><svg class="eye-off" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.9 9.9 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>`;
    return `<form class="card auth-card" id="authForm" autocomplete="on">
      <h1>${setup ? "ตั้งค่าบัญชีผู้ดูแลครั้งแรก" : "เข้าสู่ระบบผู้ดูแล"}</h1>
      <p class="lead">${setup ? "ตั้งชื่อผู้ใช้และรหัสผ่านสำหรับเข้าหน้าผู้ดูแลและหน้าตั้งค่า ต้องใช้ token ของ GitHub เพื่อบันทึกบัญชีขึ้นเว็บ (ใส่ครั้งเดียว)" : "ใส่ชื่อผู้ใช้และรหัสผ่านผู้ดูแล"}</p>
      <label for="auUser">ชื่อผู้ใช้ (อีเมล)</label>
      <input id="auUser" type="text" autocomplete="username" required>
      <label for="auPass">รหัสผ่าน${setup ? ' <span class="hint">อย่างน้อย 8 ตัวอักษร อย่าใช้รหัสผ่านอีเมลจริง</span>' : ""}</label>
      <div class="pw-wrap"><input id="auPass" type="password" autocomplete="${setup ? "new-password" : "current-password"}" required>${eye}</div>
      ${setup ? `<label for="auPass2">ยืนยันรหัสผ่าน</label><input id="auPass2" type="password" autocomplete="new-password" required>
      <div class="row"><div><label for="auOwner">ชื่อบัญชี GitHub (owner)</label><input id="auOwner" type="text"></div>
      <div><label for="auRepo">ชื่อ repository</label><input id="auRepo" type="text"></div></div>
      <label for="auToken">Personal access token</label><input id="auToken" type="password" placeholder="github_pat_…">` : ""}
      <div class="btnrow"><button class="btn" type="submit" id="auBtn">${setup ? "บันทึกบัญชีและเข้าสู่ระบบ" : "เข้าสู่ระบบ"}</button></div>
      <div class="log" id="auLog" role="alert"></div>
    </form>`;
  }
  function guessRepo() {
    const m = /^([^.]+)\.github\.io$/i.exec(location.hostname);
    if (!m) return {};
    const seg = location.pathname.split("/").filter(Boolean)[0];
    return { owner: m[1], repo: seg && !/\.html$/.test(seg) ? seg : m[1] + ".github.io" };
  }
  let fails = 0;
  async function onLogin(ev) {
    ev.preventDefault();
    const A = g.ITW_ADMIN_AUTH, log = document.getElementById("auLog"), btn = document.getElementById("auBtn");
    btn.disabled = true; log.textContent = "กำลังตรวจสอบ…";
    try {
      const d = await derive(document.getElementById("auUser").value, document.getElementById("auPass").value, A.salt, A.iter);
      if (d.check !== A.check) {
        fails++;
        log.textContent = "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง";
        await new Promise(r => setTimeout(r, Math.min(8000, 600 * 2 ** fails)));
        return;
      }
      document.getElementById("auPass").value = "";
      ss.set(SES_USER, document.getElementById("auUser").value.trim().toLowerCase());
      await unlock(d.raw);
    } catch (e) { log.textContent = "เข้าสู่ระบบไม่สำเร็จ: " + (e.message || e); }
    finally { if (document.getElementById("auBtn")) btn.disabled = false; }
  }
  async function onSetup(ev) {
    ev.preventDefault();
    const v = id => document.getElementById(id).value.trim();
    const log = document.getElementById("auLog"), btn = document.getElementById("auBtn");
    const user = v("auUser"), pass = document.getElementById("auPass").value, pass2 = document.getElementById("auPass2").value;
    const s = { owner: v("auOwner"), repo: v("auRepo"), branch: "main", token: v("auToken") };
    if (!user) { log.textContent = "ใส่ชื่อผู้ใช้"; return; }
    if (pass.length < 8) { log.textContent = "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร"; return; }
    if (pass !== pass2) { log.textContent = "ยืนยันรหัสผ่านไม่ตรงกัน"; return; }
    if (!s.owner || !s.repo || !s.token) { log.textContent = "ใส่ชื่อบัญชี GitHub ชื่อ repository และ token"; return; }
    btn.disabled = true; log.textContent = "กำลังบันทึกบัญชี…";
    try {
      const auth = await makeAuth(user, pass);
      await commitAuth(s, auth.fileObj);
      g.ITW_ADMIN_AUTH = auth.fileObj;
      key = await importKey(auth.raw);
      ls.set(ENC_KEY, await enc(s));
      ss.set(SES_USER, user.toLowerCase());
      await unlock(auth.raw);
    } catch (e) { log.textContent = e.status === 401 ? "Token ไม่ถูกต้องหรือหมดอายุ" : e.status === 404 ? "ไม่พบ repository หรือ token ไม่มีสิทธิ์" : "บันทึกไม่สำเร็จ: " + (e.message || e); btn.disabled = false; }
  }
  async function makeAuth(user, pass) {
    const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
    const d = await derive(user, pass, salt, ITER);
    return { raw: d.raw, fileObj: { v: 1, salt, iter: ITER, check: d.check } };
  }
  async function ghApi(s, path, opts = {}) {
    const r = await fetch(`https://api.github.com/repos/${encodeURIComponent(s.owner)}/${encodeURIComponent(s.repo)}${path}`, { ...opts,
      headers: { "Authorization": "Bearer " + s.token, "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...(opts.body ? { "Content-Type": "application/json" } : {}) } });
    if (!r.ok) { let m = ""; try { m = (await r.json()).message || ""; } catch {} const e = new Error(m || "HTTP " + r.status); e.status = r.status; throw e; }
    return r.json();
  }
  // บันทึก assets/admin-auth.js ขึ้น GitHub
  async function commitAuth(s, obj) {
    const js = "/* บัญชีผู้ดูแล: เก็บเฉพาะค่าตรวจสอบที่ย้อนกลับไม่ได้ ไม่มีรหัสผ่านอยู่ในไฟล์นี้ */\nwindow.ITW_ADMIN_AUTH = " + JSON.stringify(obj) + ";\n";
    const branch = s.branch || "main";
    const ref = await ghApi(s, `/git/ref/heads/${encodeURIComponent(branch)}`);
    const head = await ghApi(s, `/git/commits/${ref.object.sha}`);
    const blob = await ghApi(s, "/git/blobs", { method: "POST", body: JSON.stringify({ content: js, encoding: "utf-8" }) });
    const tree = await ghApi(s, "/git/trees", { method: "POST", body: JSON.stringify({ base_tree: head.tree.sha, tree: [{ path: "assets/admin-auth.js", mode: "100644", type: "blob", sha: blob.sha }] }) });
    const cm = await ghApi(s, "/git/commits", { method: "POST", body: JSON.stringify({ message: "ตั้งค่าบัญชีผู้ดูแล", tree: tree.sha, parents: [ref.object.sha] }) });
    await ghApi(s, `/git/refs/heads/${encodeURIComponent(branch)}`, { method: "PATCH", body: JSON.stringify({ sha: cm.sha }) });
  }

  function showGate() {
    const A = g.ITW_ADMIN_AUTH;
    const setup = !(A && A.salt && A.check);
    const wrap = document.createElement("main");
    wrap.id = "authGate"; wrap.className = "wrap admin";
    wrap.innerHTML = gateHtml(setup);
    document.body.insertBefore(wrap, document.body.querySelector("main") || null);
    document.getElementById("authForm").addEventListener("submit", setup ? onSetup : onLogin);
    wrap.querySelectorAll("[data-eye]").forEach(b => b.onclick = () => {
      const i = b.parentElement.querySelector("input"); const on = i.type === "password";
      i.type = on ? "text" : "password"; b.classList.toggle("on", on);
    });
    if (setup) { const r = guessRepo(); document.getElementById("auOwner").value = r.owner || ""; document.getElementById("auRepo").value = r.repo || ""; }
    document.getElementById("auUser").focus();
  }

  async function start() {
    const raw = ss.get(SES_KEY);
    if (raw && g.ITW_ADMIN_AUTH && g.ITW_ADMIN_AUTH.check) { try { await unlock(unb64(raw)); return; } catch { ss.del(SES_KEY); } }
    showGate();
  }
  document.documentElement.classList.add("auth-locked");
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  g.ITW_AUTH = {
    whenReady(fn) { if (key) fn(); else waiters.push(fn); },
    getGh: () => gh ? Object.assign({}, gh) : null,
    async setGh(s) { gh = Object.assign({}, s); if (key) ls.set(ENC_KEY, await enc(gh)); },
    clearGh() { gh = null; ls.del(ENC_KEY); ls.del(OLD_KEY); },
    // เปลี่ยนชื่อผู้ใช้/รหัสผ่าน: บันทึกค่าตรวจสอบใหม่ขึ้น GitHub แล้วเข้ารหัส token ใหม่
    currentUser: () => ss.get(SES_USER) || "",
    async checkPassword(user, pass) {
      const A = g.ITW_ADMIN_AUTH;
      return !!(A && A.check) && (await derive(user, pass, A.salt, A.iter)).check === A.check;
    },
    async changeCredentials(user, pass) {
      if (!gh || !gh.token) throw new Error("ยังไม่มี token ในเครื่องนี้");
      const auth = await makeAuth(user, pass);
      await commitAuth(gh, auth.fileObj);
      g.ITW_ADMIN_AUTH = auth.fileObj;
      key = await importKey(auth.raw); ss.set(SES_KEY, b64(auth.raw)); ss.set(SES_USER, String(user).trim().toLowerCase());
      ls.set(ENC_KEY, await enc(gh));
    },
    lock
  };
})(window);
