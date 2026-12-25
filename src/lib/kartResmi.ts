// Kart yüzünün RESMİ (PNG data URL) — three.js'siz.
//
// Survival Academy (iframe'deki blok oyunu) şıkları dünyaya plaka olarak
// koyar; kartın neye benzediğini bilmez, resmini ev sahibinden alır. Çizim
// `_letterTexture.ts`'teki pano dokusuyla aynı kuralı izler: özel yüz
// ("num:17:#…", "rect:…", "hex:…") METİN DEĞİL, çizim talimatıdır; metin
// ölçülüp kartın içine sığdırılır ve mürekkebi dikeyde ortalanır.
// ⚠️ three.js İÇE AKTARILMAZ: bu modül oyun sayfasının küçük parçasına girer,
// 3B motoru oraya çekmek sayfanın açılışını ağırlaştırırdı.
import { KART_TUVAL_AGIRLIK, KART_TUVAL_FONT, kartFontunuYukle, ozelYuzCiz, ozelYuzCoz } from "@/lib/kartYuzu";

// ⚠️ Tuvale kart fontuyla çizen modül fontu ÖNDEN yükletir (bekçi: yaziTipi.test.ts).
void kartFontunuYukle();

/** Kartın resmi: krem zemin, yuvarlak köşe, koyu kenar, ortada yüz. Tuval yoksa "". */
export function kartResmi(yuz: string, S = 256): string {
  const c = document.createElement("canvas");
  c.width = S; c.height = S;
  const g = c.getContext("2d");
  if (!g) return "";
  // kart zemini: blok yüzünden ayrışsın diye açık renk + kalın kenar
  const r = S * 0.14, k = S * 0.035;
  g.beginPath();
  g.moveTo(k + r, k);
  g.arcTo(S - k, k, S - k, S - k, r);
  g.arcTo(S - k, S - k, k, S - k, r);
  g.arcTo(k, S - k, k, k, r);
  g.arcTo(k, k, S - k, k, r);
  g.closePath();
  g.fillStyle = "#fffdf5";
  g.fill();
  g.lineWidth = k * 1.6;
  g.strokeStyle = "#3a2e22";
  g.stroke();

  const ozel = ozelYuzCoz(yuz);
  if (ozel) {
    ozelYuzCiz(g, ozel, S / 2, S / 2, S * 0.62);
    return c.toDataURL("image/png");
  }
  const base = S * 0.6;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.font = `${KART_TUVAL_AGIRLIK} ${base}px ${KART_TUVAL_FONT}`;
  const m = g.measureText(yuz);
  const asc = m.actualBoundingBoxAscent || base * 0.75;
  const desc = m.actualBoundingBoxDescent || base * 0.25;
  const w = Math.max((m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || 0), m.width, 1);
  const pad = S * 0.16;
  const olcek = Math.min((S - pad * 2) / (asc + desc), (S - pad * 2) / w, 1.6);
  const boy = Math.floor(base * olcek);
  g.font = `${KART_TUVAL_AGIRLIK} ${boy}px ${KART_TUVAL_FONT}`;
  const m2 = g.measureText(yuz);
  const a2 = m2.actualBoundingBoxAscent || boy * 0.75;
  const d2 = m2.actualBoundingBoxDescent || boy * 0.25;
  g.fillStyle = "#1f2937";
  g.fillText(yuz, S / 2, (S - (a2 + d2)) / 2 + a2);
  return c.toDataURL("image/png");
}

/**
 * UZAKTAN OKUNAN LEVHANIN RESMİ (Rüzgâr Rallisi'nin kapıları): çerçevesiz düz beyaz zemin, siyaha yakın mürekkep, harf kenarlara kadar.
 * Yazı tipi ve ölçerek sığdırma kart resmiyle aynıdır; ağırlık 400'dür: Kur'an yazı tipinin tek ağırlığı budur, tarayıcının kalınlaştırması
 * ت ve ث'nin noktalarını birbirine yapıştırıyordu (yan yana bakıldı). Tuval yoksa "".
 */
export function levhaResmi(yuz: string, S = 256): string {
  const c = document.createElement("canvas");
  c.width = S; c.height = S;
  const g = c.getContext("2d");
  if (!g) return "";
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, S, S);
  const ozel = ozelYuzCoz(yuz);
  if (ozel) {
    ozelYuzCiz(g, ozel, S / 2, S / 2, S * 0.8);
    return c.toDataURL("image/png");
  }
  const ic = S * 0.9, font = (boy: number) => `400 ${boy}px ${KART_TUVAL_FONT}`;
  /** Mürekkebin yazım noktasına göre kutusu. */
  const olc = (boy: number) => {
    g.font = font(boy);
    const m = g.measureText(yuz);
    return { sol: m.actualBoundingBoxLeft || 0, sag: m.actualBoundingBoxRight || m.width, ust: m.actualBoundingBoxAscent || boy * 0.75, alt: m.actualBoundingBoxDescent || boy * 0.25 };
  };
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  const a = olc(S * 0.6);
  // Elif gibi ince uzun harf boyuna, Be gibi yayvan harf enine dolar; kısa harf (د ر و) ötekilerin yanında dev durmasın diye sınırlı.
  const boy = Math.floor(S * 0.6 * Math.min(2, ic / (a.sol + a.sag), ic / (a.ust + a.alt)));
  const k = olc(boy), x = (S - (k.sag + k.sol)) / 2 + k.sol, y = (S - (k.ust + k.alt)) / 2 + k.ust;
  g.fillStyle = "#0b1220";
  g.fillText(yuz, x, y);
  return c.toDataURL("image/png");
}
