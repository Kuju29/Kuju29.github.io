(function () {
  "use strict";

  const cfg = (typeof DATA !== "undefined" && DATA.analytics && DATA.analytics.goatcounter) || null;
  const code = cfg && typeof cfg.code === "string" ? cfg.code.trim() : "";

  if (!code) {
    console.info("[KUJU] ตัวนับผู้เข้าชมปิดอยู่ — ใส่รหัส GoatCounter ที่ js/data.js เพื่อเปิดใช้");
    return;
  }
  if (!/^[a-z0-9-]+$/i.test(code)) {
    console.error('[KUJU] รหัส GoatCounter "' + code + '" ผิดรูปแบบ ' +
      "ต้องเป็นชื่อ subdomain เท่านั้น เช่น kuju29 (ไม่ใช่ URL เต็ม)");
    return;
  }

  const BASE = "https://" + code + ".goatcounter.com";

  const s = document.createElement("script");
  s.async = true;
  s.src = "https://gc.zgo.at/count.js";
  s.setAttribute("data-goatcounter", BASE + "/count");
  s.addEventListener("error", () => {
    console.error("[KUJU] โหลด count.js ของ GoatCounter ไม่สำเร็จ — สถิติรอบนี้ไม่ถูกบันทึก");
  });
  document.head.appendChild(s);

  if (cfg.showCounter === false) return;

  const box = document.getElementById("visit-count");
  if (!box) {
    console.error("[KUJU] ไม่พบ #visit-count ใน index.html — ตัวเลขผู้เข้าชมจะไม่แสดง");
    return;
  }

  const label = { en: "visitors so far", th: "คนแวะมาแล้ว" };
  let lang = document.documentElement.lang === "th" ? "th" : "en";
  let total = null;

  function paint() {
    if (total === null) return;
    box.textContent = total + " " + (label[lang] || label.en);
  }

  window.addEventListener("kuju:lang", (e) => {
    if (e.detail && e.detail.lang) lang = e.detail.lang;
    paint();
  });

  fetch(BASE + "/counter/TOTAL.json", { mode: "cors" })
    .then((res) => {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then((data) => {
      if (typeof data.count !== "string" && typeof data.count !== "number") {
        throw new Error("ไม่มีฟิลด์ count ในคำตอบ");
      }
      total = String(data.count);
      box.hidden = false;
      paint();
    })
    .catch((err) => {
      box.hidden = true;
      console.error("[KUJU] ดึงยอดผู้เข้าชมไม่สำเร็จ:", err.message,
        "\nเช็ค 2 อย่าง: (1) รหัสเว็บใน data.js ถูกไหม " +
        '(2) เปิด "Allow adding visitor counts on your website" ใน Settings ของ GoatCounter แล้วหรือยัง');
    });
})();
