(function () {
  "use strict";

  const cfg = (typeof DATA !== "undefined" && DATA.visits) || null, box = document.getElementById("visit-count");
  if (!cfg || !cfg.project || !cfg.name || !box) return;

  const ROOT = "projects/" + cfg.project + "/databases/(default)/documents", DOC = ROOT + "/sites/" + cfg.name, API = "https://firestore.googleapis.com/v1/";
  const label = { en: "visitors so far", th: "คนแวะมาแล้ว" }, KEY = "kuju:visit";
  const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  let lang = document.documentElement.lang === "th" ? "th" : "en", total = null;

  function paint() {
    box.hidden = total === null;
    if (total !== null) box.textContent = total.toLocaleString("en-US") + " " + (label[lang] || label.en);
  }
  function show(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) throw new Error("no number in the answer");
    total = n + (cfg.start || 0);
    paint();
  }
  function ask(path, options) {
    return fetch(API + path, Object.assign({ cache: "no-store" }, options)).then((res) => {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    });
  }

  const robot = navigator.webdriver === true || /bot\b|bot\/|crawl|spider|slurp|preview|headless|lighthouse/i.test(navigator.userAgent);
  const home = location.hostname === "kuju29.com" || location.hostname === "www.kuju29.com";
  let seen = "";
  try { seen = localStorage.getItem(KEY) || ""; } catch (e) { seen = ""; }

  const add = () => ask(ROOT + ":commit", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ writes: [{ transform: { document: DOC, fieldTransforms: [{ fieldPath: "n", increment: { integerValue: "1" } }] } }] })
  }).then((data) => {
    show(data.writeResults[0].transformResults[0].integerValue);
    try { localStorage.setItem(KEY, today); } catch (e) { return; }
  });
  const read = () => ask(DOC).then((data) => show(data.fields.n.integerValue));

  window.addEventListener("kuju:lang", (e) => {
    if (e.detail && e.detail.lang) lang = e.detail.lang;
    paint();
  });
  (home && !robot && seen !== today ? add() : read()).catch((err) => console.error("[KUJU] visitor count unavailable:", err.message));
})();
