// ÖNCEDEN ÇİZİM — `vite build`den SONRA çalışır (`npm run build`), `dist/`e her arama adresi için ayrı HTML yazar.
//
// Neden: site tek sayfalık uygulama; Cloudflare her adrese aynı `index.html`i veriyor ve içerik ancak JavaScript
// çalışınca çiziliyor. JavaScript çalıştırmayan okuyucu (Google'ın ilk geçişi, WhatsApp/Facebook önizlemesi, yapay
// zekâ arama botları) her sayfada aynı başlığı ve yalnız "Yükleniyor…" yazısını görüyordu (Aralık 2026 ölçümü:
// Google'da sitenin hiç sayfası yoktu).
//
// Ne yapar: `dist/index.html`i kalıp alır; her adres için başlığı, açıklamayı, canonical'ı, og/twitter etiketlerini
// o sayfanın metniyle (`src/lib/aramaMetni.ts`) doldurur ve `#root`un içine kısa bir metin + bağlantılar koyar.
// React ilk çizimde `#root`un içini siler; uygulama aynen eskisi gibi açılır, yalnız açılıştaki birkaç saniyede
// dönen halkanın altında bu metin görünür.
//
// ⚠️ Dosya adı `/konu/a/b` → `dist/konu/a/b.html`: Cloudflare (html_handling varsayılanı) sonu eğik çizgisiz adrese
// `.html` dosyasını yönlendirmesiz verir. `b/index.html` yazılsaydı her adres `/b/`ye yönlenirdi.
// ⚠️ Adres listesi site haritasıyla AYNI kaynaktan gelir (`aramaSayfalari()`); buraya elle adres eklenmez.

import { mkdirSync, readFileSync, writeFileSync } from "fs";
import { dirname, resolve } from "path";
import { OYUN_BILGISI, SITE, aramaSayfalari, sayfaMetni, type AramaSayfasi } from "../src/lib/aramaMetni.ts";

const DIST = resolve("dist");
const kalip = readFileSync(resolve(DIST, "index.html"), "utf8");
const sayfalar = aramaSayfalari();

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Başlığın sondaki marka eki olmadan hâli (sayfadaki ana başlık için). */
const h1 = (baslik: string) => baslik.replace(/\s*[|—]\s*ElifMim$/, "");
const a = (yol: string, yazi: string) => `<a href="${esc(yol)}">${esc(yazi)}</a>`;
const konular = sayfalar.filter((p): p is Extract<AramaSayfasi, { tur: "konu" }> => p.tur === "konu");
const sureler = sayfalar.filter((p): p is Extract<AramaSayfasi, { tur: "sure" }> => p.tur === "sure");
const oyunlar = sayfalar.filter((p): p is Extract<AramaSayfasi, { tur: "oyun" }> => p.tur === "oyun");

const konuListesi = () => `<ul>${konular.map((k) => `<li>${a(k.yol, h1(sayfaMetni(k).baslik))}</li>`).join("")}</ul>`;
const oyunListesi = (tanimli: boolean) =>
  `<ul>${oyunlar.map((o) => `<li>${a(o.yol, OYUN_BILGISI[o.oyun]?.title ?? o.oyun)}${tanimli ? `: ${esc(OYUN_BILGISI[o.oyun]?.desc ?? "")}` : ""}</li>`).join("")}</ul>`;
const sureListesi = () => `<ul>${sureler.map((s) => `<li>${a(s.yol, s.sure.title)}</li>`).join("")}</ul>`;

function altBaglantilar(): string {
  return `<p>${a("/", "Ana sayfa")} · ${a("/oyunlar", "Elif Ba oyunları")} · ${a("/ezber", "Ezber")} · ${a("/yazilis-hafiza", "Yazılış Hafıza Yöntemi")}</p>`;
}

function govde(p: AramaSayfasi): string {
  const m = sayfaMetni(p);
  const parca: string[] = [`<h1>${esc(h1(m.baslik))}</h1>`, `<p>${esc(m.aciklama)}</p>`];
  switch (p.tur) {
    case "ana":
      parca.push(
        "<p>ElifMim, çocukların Kur'an harflerini ve okuma kurallarını oyunlarla öğrendiği reklamsız bir uygulamadır. Harf ve hece sesleri gerçek hoca kaydıdır; konular Diyanet Elifbası sırasını izler. Tarayıcıda açılır.</p>",
        "<h2>Konular</h2>", konuListesi(),
        `<h2>${a("/oyunlar", "Oyunlar")}</h2>`, oyunListesi(false),
        `<h2>${a("/ezber", "Kısa sureler ve dualar")}</h2>`, sureListesi(),
      );
      break;
    case "oyunlar":
      parca.push(oyunListesi(true));
      break;
    case "ezber":
      parca.push(sureListesi());
      break;
    case "yazilis-hafiza":
      parca.push(`<p>Bu yöntem ${a("/konu/elifba/yazilislar", "harflerin yazılışları")} konusunun yardımcısıdır.</p>`);
      break;
    case "konu": {
      const kartlar = p.konu.items.filter((it) => it.practice !== false);
      parca.push(
        `<h2>Bu konudaki kartlar</h2>`,
        `<ul>${kartlar.slice(0, 60).map((it) => `<li><span lang="ar" dir="rtl">${esc(it.emoji ?? "")}</span> — ${esc(it.translit ?? it.label)}</li>`).join("")}</ul>`,
        `<p>Her kartın gerçek hoca sesiyle kaydı var. Karta dokununca ses çalar; ardından test ve ${a("/oyunlar", "oyunlarla")} tekrar edilir.</p>`,
        "<h2>Bütün konular</h2>", konuListesi(),
      );
      break;
    }
    case "sure":
      parca.push(
        `<h2>Parça parça okunuşu</h2>`,
        `<ol>${p.sure.segments.map((s) => `<li><span lang="ar" dir="rtl">${esc(s.ar)}</span> — ${esc(s.tr)}</li>`).join("")}</ol>`,
        `<p>${a("/ezber", "Bütün sureler ve dualar")}.</p>`,
      );
      break;
    case "oyun":
      parca.push(`<p>Oyunda sorular gerçek hoca sesiyle sorulur; çocuk duyduğu harfi seçer. ${a("/oyunlar", "Bütün oyunlar")}.</p>`);
      break;
    case "gizlilik":
      parca.push(`<p>Gizlilik politikasının tam metni sayfa açılınca görünür.</p>`);
      break;
  }
  parca.push(altBaglantilar());
  return `<div id="on-metin" style="max-width:40rem;margin:0 auto;padding:0 16px 32px;color:hsl(172 12% 36%);font:14px/1.5 system-ui,sans-serif">${parca.join("")}</div>`;
}

/** Kalıptaki tek bir etiketin değerini değiştirir; etiket bulunmazsa durur (kalıp değişmiş demektir). */
function degistir(html: string, desen: RegExp, deger: string, ad: string): string {
  if (!desen.test(html)) throw new Error(`on-cizim: index.html'de ${ad} etiketi bulunamadı`);
  return html.replace(desen, (_t, on: string, son: string) => `${on}${esc(deger)}${son}`);
}

function sayfa(p: AramaSayfasi): string {
  const m = sayfaMetni(p);
  const url = `${SITE}${p.yol}`;
  let h = kalip;
  h = degistir(h, /(<title>)[^<]*(<\/title>)/, m.baslik, "title");
  h = degistir(h, /(<meta name="description" content=")[^"]*(")/, m.aciklama, "description");
  h = degistir(h, /(<link rel="canonical" href=")[^"]*(")/, url, "canonical");
  h = degistir(h, /(<meta property="og:url" content=")[^"]*(")/, url, "og:url");
  h = degistir(h, /(<meta property="og:title" content=")[^"]*(")/, m.baslik, "og:title");
  h = degistir(h, /(<meta property="og:description" content=")[^"]*(")/, m.aciklama, "og:description");
  h = degistir(h, /(<meta name="twitter:title" content=")[^"]*(")/, m.baslik, "twitter:title");
  h = degistir(h, /(<meta name="twitter:description" content=")[^"]*(")/, m.aciklama, "twitter:description");
  const acilis = /(<div id="root"><div id="acilis"[^]*?<\/p><\/div>)(<\/div>)/;
  if (!acilis.test(h)) throw new Error("on-cizim: #root içindeki açılış perdesi bulunamadı");
  return h.replace(acilis, (_t, perde: string, kapanis: string) => `${perde}${govde(p)}${kapanis}`);
}

for (const p of sayfalar) {
  const dosya = p.yol === "/" ? resolve(DIST, "index.html") : resolve(DIST, `.${p.yol}.html`);
  mkdirSync(dirname(dosya), { recursive: true });
  writeFileSync(dosya, sayfa(p));
}
console.log(`on-cizim: ${sayfalar.length} sayfa yazıldı`);
