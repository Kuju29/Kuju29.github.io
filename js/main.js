(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const load = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { console.warn("[KUJU] settings not saved:", e.message); } };
  const ARROW =
    '<svg viewBox="0 0 24 24"><path d="M7 17L17 7M9 7h8v8"/></svg>';
  const COPY =
    '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/>' +
    '<path d="M5 15V5a2 2 0 012-2h8"/></svg>';

  function pick(value, lang) {
    if (value == null) return "";
    if (typeof value === "string") return value;
    return value[lang] || value.en || "";
  }

  let lang = load("kuju_lang");
  if (!lang) {
    lang = (navigator.language || "en").toLowerCase().startsWith("th") ? "th" : "en";
  }
  let theme = document.documentElement.dataset.theme;

  function buildItem(entry) {
    const isCopy = entry.action === "copy";
    const a = document.createElement("a");
    a.className = "item";
    a.href = entry.url;
    if (isCopy) {

      a.addEventListener("click", (ev) => {
        ev.preventDefault();
        copyToClipboard(entry.url);
      });
    } else {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }

    const color = ICON_COLORS[entry.icon] || ICON_COLORS.link;
    const badge =
      '<span class="icon" style="background:' + color.bg + ";color:" + color.fg + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[entry.icon] || ICONS.link) + "</svg></span>";

    a.innerHTML =
      (entry.hang ? '<span class="hang" data-hang="' + entry.hang + '">' + badge + "</span>" : badge) +
      '<span class="text"><b></b><span></span></span>' +
      '<span class="go">' + (isCopy ? COPY : ARROW) + "</span>";

    if (entry.hang) {
      const spot = a.firstChild;
      spot.dataset.icon = entry.icon;
      if (entry.tint) spot.dataset.tint = entry.tint;
    }
    a.querySelector(".text b").textContent = pick(entry.title, lang);
    if (entry.short) {
      const b = a.querySelector(".text b");
      b.innerHTML = '<span class="full"></span><span class="mini" aria-hidden="true"></span>';
      b.firstChild.textContent = pick(entry.title, lang);
      b.lastChild.textContent = pick(entry.short, lang);
    }
    a.querySelector(".text > span").textContent = pick(entry.desc, lang);
    if (entry.hang) {
      const to = document.createElement("i");
      to.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>';
      to.prepend(new URL(entry.url).hostname.replace(/^www\./, ""));
      a.querySelector(".text").appendChild(to);
    }
    return a;
  }

  function copyToClipboard(text) {
    if (!navigator.clipboard) {

      window.prompt(I18N[lang].copyManual, text);
      return;
    }
    navigator.clipboard.writeText(text).then(
      () => toast(I18N[lang].copied),
      () => window.prompt(I18N[lang].copyManual, text)
    );
  }

  function fillList(container, entries) {
    if (!container) return;
    container.textContent = "";
    entries.forEach((e) => container.appendChild(buildItem(e)));
  }

  function render() {
    const t = I18N[lang];

    document.documentElement.lang = lang;
    document.title = t.pagetitle;

    document.querySelectorAll("[data-t]").forEach((el) => {
      const key = el.dataset.t;
      if (t[key]) el.textContent = t[key];
    });

    fillList($("#list-social"), DATA.social);
    fillList($("#list-works"), DATA.works);
    fillList($("#list-donate"), DATA.donate);

    $("#qr-img").src = DATA.promptpay.image;
    $("#langLabel").textContent = t.otherLang;
    updateThemeLabel();

    save("kuju_lang", lang);

    window.dispatchEvent(new CustomEvent("kuju:lang", { detail: { lang: lang } }));
  }

  function updateThemeLabel() {
    const t = I18N[lang];
    $("#themeLabel").textContent = theme === "dark" ? t.themeDark : t.themeLight;
  }

  function applyTheme() {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === "dark" ? "#0b1420" : "#e9cfd6";
    updateThemeLabel();
    save("kuju_theme", theme);
    window.dispatchEvent(new CustomEvent("kuju:theme", { detail: { theme: theme } }));
  }

  let toastTimer = null;
  function toast(message) {
    const el = $("#toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 1800);
  }

  $("#langBtn").addEventListener("click", () => {
    lang = lang === "en" ? "th" : "en";
    render();
  });

  $("#themeBtn").addEventListener("click", () => {
    theme = theme === "dark" ? "light" : "dark";
    applyTheme();
  });

  async function saveQrImage() {
    const url = DATA.promptpay.card;
    let blobUrl = null;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("HTTP " + res.status);
      const blob = await res.blob();

      blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = DATA.promptpay.downloadName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast(I18N[lang].qrSaved);
    } catch (err) {

      console.error("[KUJU] บันทึก QR ไม่สำเร็จ:", err);
      toast(I18N[lang].qrSaveFailed);
    } finally {
      if (blobUrl) setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    }
  }

  $("#qr-save").addEventListener("click", saveQrImage);

  const sheet = $("#donate");
  function showDonate(on) {
    sheet.classList.toggle("open", on);
    document.documentElement.classList.toggle("sheet", on);
    (on ? $("#donateClose") : $("#donateOpen")).focus();
  }
  $("#donateOpen").addEventListener("click", () => showDonate(true));
  $("#donateClose").addEventListener("click", () => showDonate(false));
  document.addEventListener("pointerdown", (e) => {
    if (sheet.classList.contains("open") && !e.target.closest("#donate, #donateOpen")) showDonate(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && sheet.classList.contains("open")) showDonate(false);
  });

  const WEIGHT = { "vendor-three.min.js": 0.06, "models.js": 0.46, "scene.js": 0.03, "critters.js": 0.03 };
  let boot = 0;
  window.KUJU_BOOT = (v) => {
    if (v <= boot) return;
    boot = v;
    document.documentElement.style.setProperty("--boot", v.toFixed(3));
  };
  if (window.PerformanceObserver && (PerformanceObserver.supportedEntryTypes || []).includes("resource")) {
    let got = 0.04;
    new PerformanceObserver((list) => list.getEntries().forEach((e) => {
      const name = e.name.split("/").pop().split("?")[0];
      if (!WEIGHT[name]) return;
      got += WEIGHT[name];
      WEIGHT[name] = 0;
      window.KUJU_BOOT(got);
    })).observe({ type: "resource", buffered: true });
  }
  window.KUJU_BOOT(0.04);
  $("#boot").hidden = false;

  $("#year").textContent = new Date().getFullYear();
  applyTheme();
  render();
})();
