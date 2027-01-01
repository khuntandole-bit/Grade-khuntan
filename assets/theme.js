/* ใช้การตั้งค่าหน้าตา (assets/site-config.js) กับทุกหน้า: ชื่อ สกร. สี ฟอนต์ ภาพพื้นหลัง โลโก้ และรูปแบบหน้าเข้าสู่ระบบ */
(function (g) {
  "use strict";
  const DEFAULTS = {
    orgName: "ศูนย์ส่งเสริมการเรียนรู้ระดับอำเภอ", systemName: "ตรวจสอบผลการเรียน",
    loginTitle: "เข้าสู่ระบบ", loginSub: "ดูผลการเรียนรายวิชา เกรดเฉลี่ย และชั่วโมง กพช.",
    helpContact: "ติดต่อครูประจำกลุ่ม", ownerLine: "",
    brand: "#5B2C83", accent: "#B7791F", headFont: "K2D", bodyFont: "Sarabun",
    layout: "card", resultLayout: "classic", logo: "assets/logo.png", background: "assets/login-bg.jpg",
    bgPosMobile: "center bottom", bgPosDesktop: "center 42%"
  };
  // ฟอนต์ภาษาไทยจาก Google Fonts ที่เลือกได้
  const FONTS = {
    "K2D": "K2D:wght@500;600;700", "Kanit": "Kanit:wght@400;500;600;700", "Prompt": "Prompt:wght@400;500;600;700",
    "Mitr": "Mitr:wght@400;500;600", "Sarabun": "Sarabun:wght@400;500;600;700", "Chakra Petch": "Chakra+Petch:wght@400;500;600;700",
    "Noto Sans Thai": "Noto+Sans+Thai:wght@400;500;600;700", "IBM Plex Sans Thai": "IBM+Plex+Sans+Thai:wght@400;500;600;700",
    "Bai Jamjuree": "Bai+Jamjuree:wght@400;500;600;700", "Krub": "Krub:wght@400;500;600;700", "Niramit": "Niramit:wght@400;500;600;700",
    "Athiti": "Athiti:wght@400;500;600;700", "Mali": "Mali:wght@400;500;600;700", "Pridi": "Pridi:wght@400;500;600;700",
    "Noto Serif Thai": "Noto+Serif+Thai:wght@400;600;700"
  };
  const LAYOUTS = { card: "การ์ดขาวบนภาพ", glass: "กระจกเต็มจอ", plain: "เรียบ ไม่มีภาพพื้นหลัง" };
  const RESULTS = { classic: "คลาสสิก", hero: "แถบสีหัวโปรไฟล์", soft: "การ์ดนุ่ม" };
  const hex = v => /^#[0-9a-f]{6}$/i.test(v || "") ? v : null;
  const safeText = v => String(v == null ? "" : v).slice(0, 200);
  const safePath = v => {   // รับเฉพาะไฟล์ในเว็บเอง หรือ data:image (ใช้ตอนดูตัวอย่าง)
    v = String(v || "").trim();
    if (!v) return "";
    if (/^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,/i.test(v)) return v;
    return /^[\w\-./]+(\?[\w=&.-]*)?$/.test(v) && !v.includes("..") ? v : "";
  };
  const safePos = v => /^[a-z0-9 %.]+$/i.test(v || "") ? v : "";

  function normalize(c) {
    c = Object.assign({}, DEFAULTS, c || {});
    return {
      orgName: safeText(c.orgName), systemName: safeText(c.systemName), loginTitle: safeText(c.loginTitle),
      loginSub: safeText(c.loginSub), helpContact: safeText(c.helpContact), ownerLine: safeText(c.ownerLine),
      brand: hex(c.brand) || DEFAULTS.brand, accent: hex(c.accent) || DEFAULTS.accent,
      headFont: FONTS[c.headFont] ? c.headFont : DEFAULTS.headFont,
      bodyFont: FONTS[c.bodyFont] ? c.bodyFont : DEFAULTS.bodyFont,
      layout: LAYOUTS[c.layout] ? c.layout : DEFAULTS.layout,
      resultLayout: RESULTS[c.resultLayout] ? c.resultLayout : DEFAULTS.resultLayout,
      logo: safePath(c.logo), background: safePath(c.background),
      bgPosMobile: safePos(c.bgPosMobile) || DEFAULTS.bgPosMobile, bgPosDesktop: safePos(c.bgPosDesktop) || DEFAULTS.bgPosDesktop
    };
  }
  const abs = p => p.startsWith("data:") ? p : new URL(p, document.baseURI).href;

  let current = null;
  function applyVars(c) {
    const r = document.documentElement.style;
    r.setProperty("--brand", c.brand);
    r.setProperty("--accent", c.accent);
    r.setProperty("--gold", c.accent);
    r.setProperty("--hfont", `"${c.headFont}","Sarabun",sans-serif`);
    r.setProperty("--bfont", `"${c.bodyFont}","Sarabun","Leelawadee UI","Thonburi","Tahoma",system-ui,sans-serif`);
    r.setProperty("--login-bg", c.background ? `url("${abs(c.background)}")` : "none");
    r.setProperty("--bgpos-m", c.bgPosMobile);
    r.setProperty("--bgpos-d", c.bgPosDesktop);
    document.documentElement.dataset.layout = c.layout;
    document.documentElement.dataset.result = c.resultLayout;
    document.documentElement.dataset.hasBg = c.background ? "1" : "0";
    // ฟอนต์
    const fams = [...new Set([c.headFont, c.bodyFont, "Sarabun"])].map(f => "family=" + FONTS[f]).join("&");
    let link = document.getElementById("siteFonts");
    if (!link) { link = document.createElement("link"); link.id = "siteFonts"; link.rel = "stylesheet"; document.head.appendChild(link); }
    const href = "https://fonts.googleapis.com/css2?" + fams + "&display=swap";
    if (link.href !== href) link.href = href;
    let meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = c.layout === "card" ? "#ffffff" : c.brand;
  }
  function applyText(c) {
    const set = (sel, v) => document.querySelectorAll(sel).forEach(el => { el.textContent = v; });
    set('[data-site="orgName"]', c.orgName);
    set('[data-site="systemName"]', c.systemName);
    set('[data-site="loginTitle"]', c.loginTitle);
    set('[data-site="loginSub"]', c.loginSub);
    set('[data-site="helpContact"]', c.helpContact);
    document.querySelectorAll('[data-site="ownerLine"]').forEach(el => { el.textContent = c.ownerLine; el.hidden = !c.ownerLine; });
    document.querySelectorAll('[data-site="logo"]').forEach(el => setLogo(el, c));
    const page = document.documentElement.dataset.page;
    document.title = page === "admin" ? "ผู้ดูแลระบบ: " + c.systemName : page === "settings" ? "ตั้งค่าหน้าตา: " + c.systemName : c.systemName + " " + c.orgName;
  }
  // โลโก้: ถ้าไม่มีไฟล์ ใช้วงกลมตัวอักษร "สกร." แทน
  function setLogo(slot, c) {
    slot.innerHTML = "";
    const seal = () => { const d = document.createElement("div"); d.className = "org-logo org-seal"; d.textContent = "สกร."; return d; };
    if (!c.logo) { slot.appendChild(seal()); return; }
    const img = document.createElement("img");
    img.className = "org-logo"; img.alt = "โลโก้" + c.orgName; img.src = c.logo;
    img.onerror = () => img.replaceWith(seal());
    slot.appendChild(img);
  }
  function apply(cfg) {
    current = normalize(cfg);
    applyVars(current);
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => applyText(current), { once: true });
    else applyText(current);
    return current;
  }
  // หน้าตั้งค่าส่งค่าตัวอย่างมาให้ดูสด ๆ (เฉพาะหน้าที่เปิดด้วย ?preview=1 จากเว็บเดียวกัน)
  if (/[?&]preview=1\b/.test(location.search)) {
    g.addEventListener("message", e => {
      if (e.origin !== location.origin || !e.data || e.data.type !== "itw-theme") return;
      apply(e.data.cfg);
      if (e.data.view === "student" && g.ITW_DEMO_STUDENT) g.ITW_DEMO_STUDENT();
      if (e.data.view === "login" && g.ITW_DEMO_LOGIN) g.ITW_DEMO_LOGIN();
    });
  }
  g.ITW_THEME = { DEFAULTS, FONTS, LAYOUTS, RESULTS, normalize, apply, get: () => current };
  apply(g.ITW_SITE);
})(window);
