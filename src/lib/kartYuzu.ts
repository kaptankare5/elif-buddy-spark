// ÖZEL KART YÜZLERİ — emoji olmayan işaretler ve TUVALE çizilmeleri.
//
//   "num:17:#ec4899" → içinde sayı olan renkli kare (11-20 arası sayılar;
//                      1-10'un keycap emojisi var, 11-20'nin yok)
//   "rect:#f97316"   → renkli uzun dikdörtgen (Şekiller)
//   "hex:#a855f7"    → renkli altıgen (Şekiller)
//   "cizim:toprak"   → çizilmiş piksel resim (`CIZIMLER`; emojisi kötü kelimeler)
//
// ⚠️ BU İŞARETLER METİN DEĞİL, ÇİZİM TALİMATIDIR. Onları anlayan tek yer
// `EmojiView` idi; tuvale çizen her kod (3B kapı panoları, Koşu panoları,
// Macera blokları) ve kartın yüzünü düz `{item.emoji}` diye basan sayfalar
// işareti OLDUĞU GİBİ yazıyordu. Ekran görüntüsünde Parti ve Yarış
// kapılarının ortasında "num:17:#ec4899" yazıyordu: çocuk "on yedi" sesini
// duyup doğru panoya bakıyor, orada sayı değil kod görüyordu.
// Ayrıştırma TEK yerde (burada) durur; DOM `EmojiView`, tuval `ozelYuzCiz`
// kullanır. Bekçi: `kartYuzu.test.ts`.

/**
 * TUVALE çizilen kart yüzlerinin yazı tipi — DOM'daki `font-display` ile AYNI.
 *
 * ⚠️ Eski uygulamadan "Amiri Quran" (Arapça) kalmıştı; o font artık hiç
 * YÜKLENMİYOR, yani 3B kapı panoları, Koşu panoları ve Macera blokları
 * Latin harfleri tarayıcının düz `serif` yedeğiyle (Times benzeri) çiziyordu.
 * Kartında yuvarlak Fredoka "a" gören çocuk kapıda başka biçimli bir "a"
 * görüyordu — harf tanımayı öğreten bir uygulamada iki ayrı harf biçimi.
 */
// ⚠️ ELİF BA: harf kartlarının yüzü ARAPÇA glif. Fredoka ve Nunito'da Arapça
// yok; tuval her glif için yığında sıradaki fonta düşer, yani Arapça harfler
// "Amiri Quran" ile (konu sayfalarıyla AYNI hat), Latin yazılar Fredoka ile
// çizilir. Amiri yığından çıkarılırsa harfler sistemin Arapça yedeğine düşer.
export const KART_TUVAL_FONT = '"Fredoka", "Nunito", "Amiri Quran", "Scheherazade New", system-ui, sans-serif';
/** Kart yüzü punto kalınlığı (Fredoka 600 = arayüzdeki kart harfleri). */
export const KART_TUVAL_AGIRLIK = 600;

/**
 * Tuval fontunun hazırlığı bu metinle sorulur/yüklenir: Latin + rakam + Türkçe.
 * ⚠️ Fredoka'da ğ · ş · İ YOK; onları yığındaki Nunito çizer — yalnız "Aa7"
 * ile sorulsaydı Nunito yüzleri hiç inmez, Türkçe kelimenin ortasındaki harf
 * sistem yazısıyla çizilip önbelleğe girerdi.
 */
const KART_FONT_ORNEK = "Aa7ğĞşŞİبجث";

/**
 * Tuval fontu yüklendi mi? Yüklenmeden çizilen doku YEDEK fontla kalır;
 * önbelleğe ALINMAMALI (bir sonraki çağrıda doğru fontla yeniden çizilsin).
 * `document.fonts` olmayan ortamda (test) hazır sayılır.
 * ⚠️ `check()` eşleşen @font-face HİÇ YOKSA da `true` döner: yazı tipleri
 * Google Fonts'tan gelirken internetsiz açılışta tam bu oluyordu — "hazır"
 * sanılıp sistem yazısıyla çizilen dokular kalıcı önbelleğe giriyordu.
 * Yazı tipleri artık pakette (`src/yaziTipleri.css`), soru anlamlı.
 */
export function kartFontuHazir(): boolean {
  try {
    return typeof document === "undefined" || !document.fonts?.check
      ? true
      : document.fonts.check(`${KART_TUVAL_AGIRLIK} 64px ${KART_TUVAL_FONT}`, KART_FONT_ORNEK);
  } catch {
    return true;
  }
}

let _kartFontYukleme: Promise<unknown> | null = null;
/**
 * Tuval fontunu ÖNDEN yükletir (bir kez; sonraki çağrılar aynı sözü alır).
 *
 * ⚠️ Tanımlı ama henüz inmemiş bir font tuvalde kullanılınca O ÇİZİM yedek
 * fontla yapılır, yükleme ancak o an başlar. Parti ve Yarış'ın seçme
 * ekranında 600 kalınlıkta yazı yok: uygulama doğrudan oyun adresinden
 * açılınca ilk kapının üç panosu da yedek fontla çiziliyordu (ölçüldü, iki
 * oyunda da). Tuvale kart fontuyla çizen her modül bunu yüklenirken çağırır;
 * bekçi `yaziTipi.test.ts`.
 */
export function kartFontunuYukle(): Promise<unknown> {
  if (!_kartFontYukleme) {
    try {
      _kartFontYukleme = typeof document !== "undefined" && document.fonts?.load
        ? document.fonts.load(`${KART_TUVAL_AGIRLIK} 64px ${KART_TUVAL_FONT}`, KART_FONT_ORNEK).catch(() => [])
        : Promise.resolve([]);
    } catch {
      _kartFontYukleme = Promise.resolve([]);
    }
  }
  return _kartFontYukleme;
}

/**
 * ÇİZİLMİŞ RESİM — emojisi kötü görünen kelimeler için ("cizim:toprak").
 *
 * ⚠️ Toprağın emojisi yok; "🟫🌱" telefonda pembe-kahve degrade bir kare ile
 * yanında fide gibi görünüyordu (kullanıcı, ekran görüntüsü, 24 Kas 2026).
 * Resim VERİ olarak burada durur: DOM (`EmojiView`, satır içi SVG) ve tuval
 * (`ozelYuzCiz`) AYNI listeden çizer — biri değişip öteki geride kalmasın.
 *
 * Birim ızgarası 16×16 (kartın 1 em'lik karesi). Çizim sırası:
 *   1. `golge`: gövdenin aşağı kaymış koyu kopyası (hafif alt gölge)
 *   2. `govde`: yuvarlak köşeli kutu, `zemin` rengiyle dolar; içi kırpılır
 *   3. `desen`: gövdenin içinde piksel satırları (`palet` harfleri; "." boş →
 *      zemin görünür). Her piksel 1×1 birim, gövdenin sol üstünden.
 *   4. `alt`: gövdenin içinde alt kenar karartması (basamak hissi)
 *   5. `cerceve`: gövdenin ince dış çizgisi
 *   6. `ekler`: kırpmasız, gövdenin üstüne taşan parçalar (filiz)
 * `renk`: yüzün baskın tonu — şeker oyununun renk ataması bunu okur.
 */
export type CizimTanimi = {
  renk: string;
  govde: { x: number; y: number; w: number; h: number; r: number };
  golge: { dy: number; renk: string };
  zemin: string;
  palet: Readonly<Record<string, string>>;
  desen: readonly string[];
  alt: { h: number; renk: string };
  cerceve: { kalinlik: number; renk: string };
  ekler: ReadonlyArray<readonly [x: number, y: number, w: number, h: number, renk: string]>;
};

export const CIZIMLER: Readonly<Record<string, CizimTanimi>> = {
  /** Minecraft havasında toprak bloğu: üstte çimen, pikselli toprak, taşlar, üstünden çıkan filiz. */
  toprak: {
    renk: "#8a5a2e",
    govde: { x: 1, y: 5, w: 14, h: 10.5, r: 2 },
    golge: { dy: 0.5, renk: "rgba(40,22,8,0.35)" },
    zemin: "#8a5a2e",
    palet: {
      L: "#8fdc5c", // çimen, ışık
      G: "#5cb338", // çimen
      g: "#43932a", // çimen, gölge
      l: "#a8743f", // açık toprak
      D: "#6b4322", // koyu toprak
      k: "#4a2d15", // koyu benek
      s: "#c9c3ba", // taş, ışık
      S: "#8f877e", // taş, gölge
    },
    desen: [
      "LLLLLLLLLLLLLL",
      "GGLGGGGGGLGGGG",
      "GgGGgGGgGGGgGG",
      "g.gg.g.g.gg.g.",
      ".l..D...l..D.l",
      "..k...ss....k.",
      "D.l..lSS.D....",
      ".D..k...l..l.D",
      "l...D.D..k.ss.",
      ".k.l.....D.SS.",
      "D..D.l.k...l.D",
    ],
    alt: { h: 1, renk: "rgba(0,0,0,0.22)" },
    cerceve: { kalinlik: 0.45, renk: "#3d2410" },
    ekler: [
      // sap — çimene gömülü
      [7.5, 2, 1, 3.5, "#3f9a2f"],
      [8.2, 2, 0.3, 3.5, "#2f7a22"],
      // sol yaprak: dolgun, ucu sola-yukarı
      [4.5, 1, 2, 1, "#8fe066"],
      [3.5, 2, 4, 1, "#62c23f"],
      [4.5, 3, 3, 0.9, "#45a12f"],
      [4.5, 1, 1, 0.5, "#b8f08e"],
      // sağ yaprak: biraz daha büyük ve yukarıda
      [9.5, 0, 2.5, 1, "#8fe066"],
      [8.5, 1, 4.5, 1, "#62c23f"],
      [8.5, 2, 3.5, 0.9, "#45a12f"],
      [10, 0, 1.2, 0.5, "#b8f08e"],
    ],
  },
};

export type OzelYuz =
  | { tur: "num"; sayi: string; renk: string }
  | { tur: "rect"; renk: string }
  | { tur: "hex"; renk: string }
  | { tur: "cizim"; ad: string; cizim: CizimTanimi; renk: string };

/** Desenin dolu pikselleri: [x, y, renk] — 16×16 ızgarada. */
export function cizimPikselleri(c: CizimTanimi): Array<[number, number, string]> {
  const out: Array<[number, number, string]> = [];
  c.desen.forEach((satir, j) => {
    [...satir].forEach((h, i) => {
      const renk = c.palet[h];
      if (renk) out.push([c.govde.x + i, c.govde.y + j, renk]);
    });
  });
  return out;
}

/** İşaret değilse `null` — düz emoji/harf/kelime olarak çizilir. */
export function ozelYuzCoz(deger: string | null | undefined): OzelYuz | null {
  if (!deger) return null;
  if (deger.startsWith("num:")) {
    const [, sayi = "", renk] = deger.split(":");
    return { tur: "num", sayi, renk: renk || "#3b82f6" };
  }
  if (deger.startsWith("rect:")) {
    const [, renk] = deger.split(":");
    return { tur: "rect", renk: renk || "#f59e0b" };
  }
  if (deger.startsWith("hex:")) {
    const [, renk] = deger.split(":");
    return { tur: "hex", renk: renk || "#a855f7" };
  }
  if (deger.startsWith("cizim:")) {
    // Bilinmeyen ad → null (bekçi "çizicisi olmayan işaret yok" yakalar).
    const ad = deger.slice("cizim:".length);
    const cizim = Object.prototype.hasOwnProperty.call(CIZIMLER, ad) ? CIZIMLER[ad] : undefined;
    return cizim ? { tur: "cizim", ad, cizim, renk: cizim.renk } : null;
  }
  return null;
}

/** Altıgenin köşeleri — `EmojiView`'deki SVG ile AYNI (100×100 birim). */
export const ALTIGEN: ReadonlyArray<readonly [number, number]> = [
  [50, 4], [94, 27], [94, 73], [50, 96], [6, 73], [6, 27],
];

/**
 * Yuvarlak köşeli dikdörtgen yolu. `ctx.roundRect` eski WebView'lerde yok
 * (Android System WebView 99'dan önce); `arcTo` her yerde çalışıyor.
 */
function yuvarlakKutu(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}

/**
 * Çizilmiş resmi tuvale çizer: 16×16 ızgara (cx, cy) merkezli `boy` kareye
 * ölçeklenir. Sıra ve parçalar `EmojiView`'deki SVG ile AYNI (`CizimTanimi`).
 * Pikseller komşusuna 0.04 birim taşar: kesirli piksel sınırlarında ince
 * zemin çizgisi (dikiş) görünmesin.
 */
function cizimCiz(g: CanvasRenderingContext2D, c: CizimTanimi, cx: number, cy: number, boy: number) {
  const k = boy / 16, x0 = cx - boy / 2, y0 = cy - boy / 2;
  const X = (u: number) => x0 + u * k, Y = (u: number) => y0 + u * k;
  const { x, y, w, h, r } = c.govde;
  // 1. gölge
  yuvarlakKutu(g, X(x), Y(y + c.golge.dy), w * k, h * k, r * k);
  g.fillStyle = c.golge.renk;
  g.fill();
  // 2. gövde zemini
  yuvarlakKutu(g, X(x), Y(y), w * k, h * k, r * k);
  g.fillStyle = c.zemin;
  g.fill();
  // 3-4. desen + alt karartma, gövdeye kırpılarak
  g.save();
  g.clip();
  const e = 0.04 * k;
  for (const [px, py, renk] of cizimPikselleri(c)) {
    g.fillStyle = renk;
    g.fillRect(X(px), Y(py), k + e, k + e);
  }
  g.fillStyle = c.alt.renk;
  g.fillRect(X(x), Y(y + h - c.alt.h), w * k, c.alt.h * k);
  g.restore();
  // 5. çerçeve (yarısı içeride kalsın diye yarım kalınlık kadar içeri)
  const t = c.cerceve.kalinlik;
  yuvarlakKutu(g, X(x + t / 2), Y(y + t / 2), (w - t) * k, (h - t) * k, Math.max(0, r - t / 2) * k);
  g.lineWidth = t * k;
  g.strokeStyle = c.cerceve.renk;
  g.stroke();
  // 6. ekler (filiz)
  for (const [ex, ey, ew, eh, renk] of c.ekler) {
    g.fillStyle = renk;
    g.fillRect(X(ex), Y(ey), ew * k, eh * k);
  }
}

/**
 * Özel yüzü tuvale, (cx, cy) merkezli ve `boy` kenarlı bir KAREYE sığacak
 * biçimde çizer. Görünüş `EmojiView` ile aynı: renkli zemin, altta koyu
 * "basamak" gölgesi (keycap hissi), sayıda beyaz kalın rakam.
 */
export function ozelYuzCiz(
  g: CanvasRenderingContext2D, yuz: OzelYuz, cx: number, cy: number, boy: number,
): void {
  g.save();
  if (yuz.tur === "num") {
    const x = cx - boy / 2, y = cy - boy / 2;
    yuvarlakKutu(g, x, y, boy, boy, boy * 0.22);
    g.fillStyle = yuz.renk;
    g.fill();
    // Alt basamak gölgesi — kutunun İÇİNDE kalsın diye kırpılarak çizilir.
    g.save();
    g.clip();
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.fillRect(x, y + boy * 0.9, boy, boy * 0.1);
    g.restore();
    // Rakam: ölçülüp mürekkebi ortalanır (taban çizgisi tahminine güvenme).
    let px = Math.round(boy * 0.56);
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    const font = (p: number) => `900 ${p}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
    g.font = font(px);
    // İki basamaklı sayı kutuya sığsın.
    while (px > 8 && g.measureText(yuz.sayi).width > boy * 0.78) {
      px -= 2;
      g.font = font(px);
    }
    const m = g.measureText(yuz.sayi);
    const ust = m.actualBoundingBoxAscent || px * 0.72;
    const alt = m.actualBoundingBoxDescent || 0;
    // Basamak gölgesi payı kadar hafif yukarı.
    g.fillText(yuz.sayi, cx, cy + (ust - alt) / 2 - boy * 0.04);
  } else if (yuz.tur === "rect") {
    const h = boy / 2;
    yuvarlakKutu(g, cx - boy / 2, cy - h / 2, boy, h, boy * 0.15);
    g.fillStyle = yuz.renk;
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = "rgba(0,0,0,0.2)";
    g.fillRect(cx - boy / 2, cy + h / 2 - boy * 0.05, boy, boy * 0.05);
    g.restore();
  } else if (yuz.tur === "cizim") {
    cizimCiz(g, yuz.cizim, cx, cy, boy);
  } else {
    const k = boy / 100;
    g.beginPath();
    ALTIGEN.forEach(([px, py], i) => {
      const X = cx - boy / 2 + px * k, Y = cy - boy / 2 + py * k;
      if (i === 0) g.moveTo(X, Y); else g.lineTo(X, Y);
    });
    g.closePath();
    g.fillStyle = yuz.renk;
    g.fill();
    g.lineWidth = Math.max(1, 3 * k);
    g.strokeStyle = "rgba(0,0,0,0.18)";
    g.stroke();
  }
  g.restore();
}
