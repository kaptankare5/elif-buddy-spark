// 🕌 Site simgesini (sekme simgesi, ana ekran simgesi) üretir: public/favicon.png (512), icon-192.png, apple-touch-icon.png (180), favicon-32.png.
// Kullanıcı (9 Aralık 2026): "sekmelerde kedi gözüküyor… İslam'la alakalı bir şeyler yapsak". Eski simge İngilizce
// uygulamanın kedisiydi. Yeni: zümrüt zemin + altın SEKİZ KÖŞELİ YILDIZ (İslami geometri, iki iç içe kare) + ortada
// Kur'an fontuyla "اب" (elif-be: Elifbâ'nın ilk iki harfi). 16-32 px'te harfler seçilmese de yıldız tanınır.
// Dev sunucusu (port 8080) AÇIK olmalı — Amiri Quran fontu oradan yüklenir.
// Çalıştırma: node tools/favicon.mjs public
// ⚠️ Playwright projede kurulu değil: npx önbelleğindekinin YOLUNU ver (PLAYWRIGHT=file:///…/node_modules/playwright/index.mjs)
// ve bilgisayardaki Chrome kullanılır (`channel: "chrome"`).
import { writeFileSync } from "node:fs";
const { chromium } = await import(process.env.PLAYWRIGHT ?? "playwright");
const out = process.argv[2] ?? "public";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage();
await p.goto("http://localhost:8080/", { waitUntil: "networkidle" });
const r = await p.evaluate(async (boylar) => {
  await document.fonts.load('400 100px "Amiri Quran"');
  await document.fonts.ready;
  const ciz = (n) => {
    const c = document.createElement("canvas"); c.width = c.height = n;
    const g = c.getContext("2d"), k = n / 512;
    // Zümrüt, köşeleri yuvarlak kare (uygulamanın ana rengi).
    g.fillStyle = "#1f7a58";
    g.beginPath(); g.roundRect(0, 0, n, n, 112 * k); g.fill();
    // Altın sekiz köşeli yıldız: iki kare, biri 45° döndürülmüş.
    const yildiz = (yr, renk) => {
      g.fillStyle = renk;
      for (const a of [0, Math.PI / 4]) {
        g.save(); g.translate(n / 2, n / 2); g.rotate(a);
        g.fillRect(-yr, -yr, 2 * yr, 2 * yr); g.restore();
      }
    };
    yildiz(170 * k, "#e8b73c");
    yildiz(146 * k, "#fdf6e8");
    // Elif-be, Kur'an fontuyla, mürekkebi ölçülüp ortalanır.
    g.fillStyle = "#1f7a58";
    g.font = `${230 * k}px "Amiri Quran"`;
    g.textAlign = "center"; g.textBaseline = "alphabetic"; g.direction = "rtl";
    const yazi = "اب";
    const m = g.measureText(yazi);
    const y = n / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    g.fillText(yazi, n / 2, y);
    return c.toDataURL("image/png");
  };
  return boylar.map(ciz);
}, [512, 192, 180, 32]);
const adlar = ["favicon.png", "icon-192.png", "apple-touch-icon.png", "favicon-32.png"];
r.forEach((url, i) => writeFileSync(`${out}/${adlar[i]}`, Buffer.from(url.split(",")[1], "base64")));
await b.close();
console.log("ok", adlar.join(" "));
