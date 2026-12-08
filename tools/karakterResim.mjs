// 🧒 Karakter seçim resimlerini üretir: public/karakter/mim.png ve elif.png.
// Resimler Harf Çiftliği'nin 3B modelinden (`oyuncuOnizlemeResmi`, _ciftlikSahne.ts) önden çizilir; model değişirse
// bu betik yeniden çalıştırılır. Dev sunucusu (port 8080) AÇIK olmalı.
// Çalıştırma: node tools/karakterResim.mjs public/karakter
// ⚠️ Playwright projede kurulu değil; npx önbelleğindekiyle çalışır (import yolunu ona göre düzelt) ve kendi tarayıcısı
// indirilmediği için bilgisayardaki Chrome kullanılır (`channel: "chrome"`).
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
const out = process.argv[2];
const b = await chromium.launch({ channel: "chrome", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage();
await p.goto("http://localhost:8080/", { waitUntil: "networkidle" });
const r = await p.evaluate(async () => {
  const S = await import("/src/pages/games/_ciftlikSahne.ts");
  return { mim: S.oyuncuOnizlemeResmi("mim", 320), kiz: S.oyuncuOnizlemeResmi("kiz", 320) };
});
for (const [ad, url] of [["mim", r.mim], ["elif", r.kiz]]) {
  writeFileSync(`${out}/${ad}.png`, Buffer.from(url.split(",")[1], "base64"));
}
await b.close();
console.log("ok", r.mim.length, r.kiz.length);
