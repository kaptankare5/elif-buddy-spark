// ÜÇLÜ EŞLEŞTİR — ÇİZİM (tuvale ÖNCEDEN çizilen "sprite"lar).
//
// ⚠️ HER KAREDE YOL ÇİZİLMEZ: şekerin gövdesi, parlaması, gölgesi ve yüzü
// tür başına BİR KEZ ayrı bir tuvale çizilir; oyun döngüsü yalnız
// `drawImage` yapar (ölçeklenmiş, ezilmiş, döndürülmüş). 42 taş + 300
// parçacık zayıf telefonda bile böyle rahat döner. Görüntü dosyası YOK —
// hepsi kod (lisans/indirme yükü yok, internetsiz çalışır).
//
// ⚠️ KART YÜZÜ ÇİZİM TALİMATI OLABİLİR ("num:17:#…", "rect:…", "hex:…"):
// `fillText`ten ÖNCE `ozelYuzCoz` denenir (bekçi: kartYuzu.test.ts).
import {
  KART_TUVAL_AGIRLIK, KART_TUVAL_FONT, kartFontunuYukle, kartFontuHazir, ozelYuzCiz, ozelYuzCoz,
} from "@/lib/kartYuzu";
import type { OzelTur } from "./_ucluMantik";

// ⚠️ Tuvale kart fontuyla çizen modül fontu ÖNDEN yükletir (bekçi: yaziTipi.test.ts).
void kartFontunuYukle();

export type SekerSekil = "yastik" | "daire" | "altigen" | "yaprak" | "cicek" | "kalkan" | "bulut";

export interface SekerRenk {
  ad: string;
  /** Parlak taraf · ana renk · gölge tarafı · kenar çizgisi */
  acik: string; ana: string; koyu: string; kenar: string;
  /** Renk tonu (derece) — yüzün baskın rengine en yakın şekeri bulmak için. */
  ton: number;
  /**
   * ⚠️ HER RENGİN KENDİ ŞEKLİ VAR: renk körü çocuk (erkeklerin ~%8'i) iki
   * türü renkten değil biçimden ayırır. Türün klasik kuralı — şekerler hem
   * renk hem siluetle kodlanır.
   */
  sekil: SekerSekil;
}

/**
 * ŞEKER PALETİ — doygun "şeker" renkleri (eski pastel taşlar koyu tahtada
 * soluk kalıyordu). ⚠️ Palet, tahtanın alabileceği en çok türden (6) KÜÇÜK
 * OLAMAZ — iki tür aynı renge düşerdi (bekçi: ucluEslestir.test.ts).
 */
export const SEKER_PALET: ReadonlyArray<SekerRenk> = [
  { ad: "çilek", acik: "#ffb3c4", ana: "#ff4d6d", koyu: "#c9184a", kenar: "#8a0f33", ton: 349, sekil: "yastik" },
  { ad: "deniz", acik: "#a9d4ff", ana: "#3a86ff", koyu: "#1d4ed8", kenar: "#14307f", ton: 217, sekil: "daire" },
  { ad: "limon", acik: "#fff0a3", ana: "#ffc300", koyu: "#e08e00", kenar: "#8f5200", ton: 46, sekil: "altigen" },
  { ad: "nane", acik: "#a6f7b8", ana: "#2dc653", koyu: "#14913a", kenar: "#0b5c24", ton: 135, sekil: "yaprak" },
  { ad: "üzüm", acik: "#dcb8ff", ana: "#9d4edd", koyu: "#6a1fb0", kenar: "#431074", ton: 272, sekil: "cicek" },
  { ad: "portakal", acik: "#ffd0a1", ana: "#ff8c1a", koyu: "#d9600b", kenar: "#8f3b04", ton: 28, sekil: "kalkan" },
  { ad: "buz", acik: "#a8f4ff", ana: "#12c2e9", koyu: "#0a8fb3", kenar: "#05586e", ton: 192, sekil: "bulut" },
];

export const SEKER_PALET_BOYU = SEKER_PALET.length;

// ------------------------------------------------------------ renk ataması

export interface YuzTonu { ton: number; doygun: number; kapsama: number }

const tonFarki = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

/**
 * Düz renk kartı mı (Renkler konusu: 🟥 🟦 🟨 …, Şekiller: rect:/hex:)?
 * ⚠️ PİKSEL SAYARAK AYIRT EDİLEMEZ: ölçüldü, Noto emojileri düz boyalı —
 * kedinin doygun piksel oranı 0.98, elmanın 0.98, portakalın 1.0; "tek renk
 * kaplıyor" ölçütü kediyi renk kartı sanıp SARI şekere koydu (ekranda görüldü).
 * Karar yüzün KENDİSİNDEN: geometrik renk emojisi ya da renkli şekil talimatı.
 */
const DUZ_RENK = /^(?:🟥|🟧|🟨|🟩|🟦|🟪|🟫|⬛|⬜|🔴|🟠|🟡|🟢|🔵|🟣|🟤|⚫|⚪)\uFE0F?$/u;
export function duzRenkMi(yuz: string): boolean { return DUZ_RENK.test(yuz) || /^(?:rect|hex):/.test(yuz); }
/** Resimli kart bu kadar yakın tondaki şekerden kaçar (kontrast). */
const KACIN_DERECE = 60;

/**
 * Türlere şeker rengi atar. Dönen dizi: tür sırası → palet sırası.
 *
 * ⚠️ RENK TÜRÜN SIRASINDAN (ve yüzün kendi renginden) GELİR, KİMLİĞİN
 * ÖZETİNDEN DEĞİL: özetle iki tür aynı renge düşebilirdi. Kural iki yönlü:
 *   1. DÜZ RENK KARTI (🟥 🟦 🟨 — Renkler konusu; `duzRenkMi`) KENDİ
 *      rengindeki şekere oturur: "red" kartı kırmızı şekerde. Mavi şekerin
 *      üstünde kırmızı kare çocuğun kafasını karıştırırdı — renk öğreten
 *      oyunda renk yalan söylemez.
 *   2. RESİMLİ KART (🐎 🐈 🍊 🐸) kendi tonuna 60°'den YAKIN şekerden KAÇAR:
 *      ilk sürüm "en yakın tona koy" diyordu; ekranda turuncu at turuncu
 *      şekerde, sarı kedi sarı şekerde kayboldu. Resim kelimenin kendisi —
 *      zeminden ayrılmak zorunda.
 *   3. Kalanlar paletin varsayılan sırasıyla (en ayırt edici sıra).
 * Renkler HEP birbirinden farklı (palet tahtanın en çok türünden büyük).
 */
export function renkAta(yuzler: readonly string[], tonBul: (yuz: string) => YuzTonu | null = yuzTonu): number[] {
  const P = SEKER_PALET_BOYU;
  const sonuc = new Array<number>(yuzler.length).fill(-1);
  const dolu = new Set<number>();
  const tonlar = yuzler.map((y, i) => (i < P ? tonBul(y) : null));
  const enYakin = (ton: number) => {
    let en = -1, enFark = 999;
    for (let k = 0; k < P; k++) {
      if (dolu.has(k)) continue;
      const f = tonFarki(ton, SEKER_PALET[k].ton);
      if (f < enFark) { enFark = f; en = k; }
    }
    return { en, enFark };
  };
  // 1) düz renk kartları — en doygun olan önce seçer. Kahverengi/siyah/beyaz
  // karşılığı olmayan renklerdir (doygunluk düşük ya da ton çok uzak): varsayılana düşer.
  const duzler = tonlar
    .map((t, i) => ({ t, i }))
    .filter((x): x is { t: YuzTonu; i: number } => !!x.t && duzRenkMi(yuzler[x.i]) && x.t.doygun >= 0.55)
    .sort((a, b) => b.t.doygun - a.t.doygun || a.i - b.i);
  for (const { t, i } of duzler) {
    const { en, enFark } = enYakin(t.ton);
    if (en >= 0 && enFark <= 30) { sonuc[i] = en; dolu.add(en); }
  }
  // 2-3) kalanlar varsayılan sırayla; resimli kart kendi tonuna yakın şekeri atlar
  for (let i = 0; i < yuzler.length; i++) {
    if (sonuc[i] >= 0) continue;
    const t = tonlar[i];
    const renkli = !!t && !duzRenkMi(yuzler[i]) && t.doygun >= 0.35 && t.kapsama >= 0.2;
    let sec = -1;
    for (let k = 0; k < P; k++) {
      if (dolu.has(k)) continue;
      if (renkli && tonFarki(t!.ton, SEKER_PALET[k].ton) < KACIN_DERECE) continue;
      sec = k;
      break;
    }
    if (sec < 0) for (let k = 0; k < P; k++) if (!dolu.has(k)) { sec = k; break; }
    if (sec < 0) sec = i % P;
    sonuc[i] = sec;
    dolu.add(sec);
  }
  return sonuc;
}

function hexTonu(hex: string): YuzTonu | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const v = parseInt(m[1], 16);
  const [h, s] = hsl((v >> 16) & 255, (v >> 8) & 255, v & 255);
  return { ton: h, doygun: s, kapsama: 1 };
}

function hsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn;
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h: number;
  if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (mx === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

/**
 * Yüzün baskın rengi: küçük bir tuvale çizip pikselleri sayar. Tuval yoksa
 * (test ortamı) null — renk ataması varsayılan sıraya düşer.
 */
export function yuzTonu(yuz: string): YuzTonu | null {
  const ozel = ozelYuzCoz(yuz);
  if (ozel) return hexTonu(ozel.renk);
  if (typeof document === "undefined") return null;
  try {
    const S = 40;
    const c = document.createElement("canvas");
    c.width = S; c.height = S;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (!g) return null;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `${KART_TUVAL_AGIRLIK} 30px ${KART_TUVAL_FONT}`;
    g.fillStyle = "#808080";
    g.fillText(yuz, S / 2, S / 2);
    const d = g.getImageData(0, 0, S, S).data;
    let opak = 0, renkli = 0, cx = 0, cy = 0, sTop = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 140) continue;
      opak++;
      const [h, s, l] = hsl(d[i], d[i + 1], d[i + 2]);
      if (s < 0.3 || l < 0.18 || l > 0.88) continue;
      renkli++;
      cx += Math.cos((h * Math.PI) / 180) * s;
      cy += Math.sin((h * Math.PI) / 180) * s;
      sTop += s;
    }
    if (!opak || !renkli) return null;
    const ton = ((Math.atan2(cy, cx) * 180) / Math.PI + 360) % 360;
    return { ton, doygun: sTop / renkli, kapsama: renkli / opak };
  } catch {
    return null;
  }
}

// ------------------------------------------------------------ şekil yolları

/** Şeker gövdesinin yolu — (0,0) merkezli, R yarıçaplı. */
function sekilYolu(g: CanvasRenderingContext2D, sekil: SekerSekil, R: number) {
  g.beginPath();
  switch (sekil) {
    case "yastik": koseliKutu(g, -R, -R * 0.94, R * 2, R * 1.88, [R * 0.42, R * 0.42, R * 0.42, R * 0.42]); break;
    case "daire": g.arc(0, 0, R, 0, Math.PI * 2); break;
    case "altigen": {
      const kose: Array<[number, number]> = [];
      for (let i = 0; i < 6; i++) { const a = (Math.PI / 3) * i; kose.push([Math.cos(a) * R * 1.04, Math.sin(a) * R * 1.04]); }
      yuvarlakCokgen(g, kose, R * 0.26);
      break;
    }
    case "yaprak": koseliKutu(g, -R * 0.96, -R * 0.96, R * 1.92, R * 1.92, [R * 0.96, R * 0.16, R * 0.96, R * 0.16]); break;
    case "cicek":
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (Math.PI * 2 * i) / 5;
        g.moveTo(Math.cos(a) * R * 0.52 + R * 0.5, Math.sin(a) * R * 0.52);
        g.arc(Math.cos(a) * R * 0.52, Math.sin(a) * R * 0.52, R * 0.5, 0, Math.PI * 2);
      }
      g.moveTo(R * 0.62, 0);
      g.arc(0, 0, R * 0.62, 0, Math.PI * 2);
      break;
    case "kalkan":
      g.moveTo(-R, -R * 0.5);
      g.quadraticCurveTo(-R, -R * 0.98, -R * 0.52, -R * 0.98);
      g.lineTo(R * 0.52, -R * 0.98);
      g.quadraticCurveTo(R, -R * 0.98, R, -R * 0.5);
      g.lineTo(R, R * 0.02);
      g.quadraticCurveTo(R * 0.96, R * 0.62, 0, R * 1.02);
      g.quadraticCurveTo(-R * 0.96, R * 0.62, -R, R * 0.02);
      g.closePath();
      break;
    case "bulut":
      g.moveTo(R * 0.8, 0);
      g.arc(0, 0, R * 0.8, 0, Math.PI * 2);
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8 + Math.PI / 8;
        const x = Math.cos(a) * R * 0.7, y = Math.sin(a) * R * 0.7;
        g.moveTo(x + R * 0.32, y);
        g.arc(x, y, R * 0.32, 0, Math.PI * 2);
      }
      break;
  }
}

/** Köşe başına yarıçaplı kutu (sol-üst, sağ-üst, sağ-alt, sol-alt). `roundRect` eski WebView'de yok. */
function koseliKutu(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rr: [number, number, number, number]) {
  const [a, b, c, d] = rr.map((r) => Math.min(r, w / 2, h / 2));
  g.moveTo(x + a, y);
  g.arcTo(x + w, y, x + w, y + h, b);
  g.arcTo(x + w, y + h, x, y + h, c);
  g.arcTo(x, y + h, x, y, d);
  g.arcTo(x, y, x + w, y, a);
  g.closePath();
}

function yuvarlakCokgen(g: CanvasRenderingContext2D, k: Array<[number, number]>, r: number) {
  const n = k.length;
  const orta = (i: number) => { const a = k[i], b = k[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  const [sx, sy] = orta(n - 1);
  g.moveTo(sx, sy);
  for (let i = 0; i < n; i++) {
    const [nx, ny] = orta(i);
    g.arcTo(k[i][0], k[i][1], nx, ny, r);
  }
  g.closePath();
}

function tuval(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

/**
 * Emoji mi (renkli glif), yazı mı (harf, kısaltma, düz şekil glifi)?
 * ⚠️ `Emoji_Presentation`: ♥ ★ ● gibi düz glifler (Şekiller konusu) YAZIDIR —
 * beyaz dolgu + kenarla çizilir; ⭐ ⚽ 🐈 gibi renkli emojiler haleyle.
 */
export function emojiMi(s: string): boolean {
  return /\p{Emoji_Presentation}|️|⃣/u.test(s);
}

// ------------------------------------------------------------ sprite fabrikası

/**
 * Sprite tuvali hücreden bu kadar büyük: gölge, hale ve okların payı.
 * ⚠️ BÜYÜTMEK BEDAVA DEĞİL: her karede 48 taş bu boyutla çiziliyor; 1.5'ten
 * 1.32'ye inmek doldurulan pikseli %23 azalttı (ölçek/ezilme çizimde
 * uygulandığı için onların payı gerekmez).
 */
export const SPRITE_PAY = 1.32;

export interface Sprite { c: HTMLCanvasElement; /** çizim boyu (hücre biriminde) */ boy: number }

/**
 * Bir tahtanın bütün sprite'ları. Hücre boyu ya da türler değişince yenisi
 * kurulur. `fontHazir` false ise motor font gelince yeniden kurar — yedek
 * fontla çizilen yüz kalıcı olmasın (kartFontuHazir kuralı).
 */
export class SekerCizer {
  readonly px: number;
  readonly fontHazir: boolean;
  private tasS: HTMLCanvasElement[] = [];
  private yuzS: HTMLCanvasElement[] = [];
  private ozelS = new Map<string, HTMLCanvasElement>();
  private parcaS: HTMLCanvasElement[] = [];
  private yildizS: HTMLCanvasElement | null = null;
  private isikS: HTMLCanvasElement | null = null;
  private tahtaS: HTMLCanvasElement | null = null;
  readonly renkler: number[];

  constructor(hucreCss: number, readonly dpr: number, readonly yuzler: readonly string[], renkler: number[]) {
    this.px = Math.max(8, Math.round(hucreCss * dpr));
    this.fontHazir = kartFontuHazir();
    this.renkler = renkler;
  }

  renk(tur: number): SekerRenk { return SEKER_PALET[this.renkler[tur] ?? 0] ?? SEKER_PALET[0]; }

  /** Sıradan şeker: gölge + gövde + parlama + yüz. Boy = SPRITE_PAY hücre. */
  tas(tur: number): HTMLCanvasElement {
    let s = this.tasS[tur];
    if (!s) { s = this.tasCiz(tur); this.tasS[tur] = s; }
    return s;
  }

  /** Yalnız yüz (sipariş paneline uçan resim). */
  yuz(tur: number): HTMLCanvasElement {
    let s = this.yuzS[tur];
    if (!s) {
      const S = this.px * SPRITE_PAY;
      s = tuval(S, S);
      const g = s.getContext("2d")!;
      g.translate(S / 2, S / 2);
      this.yuzCiz(g, this.yuzler[tur] ?? "", this.px * 0.46, this.renk(tur), true);
      this.yuzS[tur] = s;
    }
    return s;
  }

  private tasCiz(tur: number): HTMLCanvasElement {
    const S = this.px * SPRITE_PAY;
    const c = tuval(S, S);
    const g = c.getContext("2d")!;
    const R = this.px * 0.44;
    const renk = this.renk(tur);
    g.translate(S / 2, S / 2);
    govdeCiz(g, renk.sekil, R, renk);
    this.yuzCiz(g, this.yuzler[tur] ?? "", R, renk, false);
    return c;
  }

  /**
   * Kart yüzü: emoji beyaz haleyle, yazı beyaz dolgu + koyu kenarla (şeker
   * üstünde okunur), özel yüz soluk bir disk üstünde.
   */
  private yuzCiz(g: CanvasRenderingContext2D, yuz: string, R: number, renk: SekerRenk, tekBasina: boolean) {
    const ozel = ozelYuzCoz(yuz);
    if (ozel) {
      if (!tekBasina) {
        g.beginPath();
        g.arc(0, 0, R * 0.7, 0, Math.PI * 2);
        g.fillStyle = "rgba(255,255,255,0.88)";
        g.fill();
      }
      ozelYuzCiz(g, ozel, 0, 0, R * (tekBasina ? 1.5 : 1.02));
      return;
    }
    const metin = yuz || "?";
    const emoji = emojiMi(metin);
    // Yüz şekerin ~%62'si: resim kelimenin kendisi, gövde onun çerçevesi.
    const kutu = R * (tekBasina ? 1.9 : emoji ? 1.36 : 1.26);
    let boy = R * (emoji ? 1.3 : 1.16);
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    g.font = `${KART_TUVAL_AGIRLIK} ${boy}px ${KART_TUVAL_FONT}`;
    let m = g.measureText(metin);
    const gen = (mm: TextMetrics) => Math.max((mm.actualBoundingBoxLeft || 0) + (mm.actualBoundingBoxRight || 0), mm.width, 1);
    const yuk = (mm: TextMetrics) => (mm.actualBoundingBoxAscent || boy * 0.75) + (mm.actualBoundingBoxDescent || boy * 0.2);
    const olcek = Math.min(kutu / gen(m), kutu / yuk(m), 1.25);
    boy = Math.floor(boy * olcek);
    g.font = `${KART_TUVAL_AGIRLIK} ${boy}px ${KART_TUVAL_FONT}`;
    m = g.measureText(metin);
    const ust = m.actualBoundingBoxAscent || boy * 0.75;
    const alt = m.actualBoundingBoxDescent || boy * 0.2;
    // Mürekkep dikeyde ortalanır (taban çizgisine güvenme — glifOlcu kuralı);
    // "tam ortanın çok az üstü" (YUKARI_PAY ile aynı his).
    const y = (ust - alt) / 2 - R * 0.04;
    if (emoji) {
      // İnce beyaz hare + altta yumuşak koyu gölge: resim şekerden AYRILIR
      // (kalın beyaz hare açık renkli emojiyi — köpek, at — yıkıyordu).
      g.save();
      g.shadowColor = "rgba(40,0,60,0.35)";
      g.shadowBlur = R * 0.1;
      g.shadowOffsetY = R * 0.05;
      g.fillStyle = "#1f2937";
      g.fillText(metin, 0, y);
      g.restore();
      g.save();
      g.shadowColor = "rgba(255,255,255,0.75)";
      g.shadowBlur = R * 0.12;
      g.fillStyle = "#1f2937";
      g.fillText(metin, 0, y);
      g.restore();
    } else {
      g.lineJoin = "round";
      g.lineWidth = Math.max(2, boy * 0.16);
      g.strokeStyle = renk.kenar;
      g.strokeText(metin, 0, y);
      g.fillStyle = "#ffffff";
      g.fillText(metin, 0, y);
    }
  }

  /** Özel taş sprite'ı (kelebekte kanat evresi: 0 açık … 2 kapalı). */
  ozel(o: OzelTur, evre = 0): HTMLCanvasElement {
    const k = o === "kelebek" ? `${o}${evre}` : o;
    let s = this.ozelS.get(k);
    if (!s) {
      const S = this.px * SPRITE_PAY;
      s = tuval(S, S);
      const g = s.getContext("2d")!;
      g.translate(S / 2, S / 2);
      const R = this.px * 0.44;
      if (o === "roketY" || o === "roketD") roketCiz(g, R, o === "roketD");
      else if (o === "kutu") kutuCiz(g, R);
      else if (o === "kelebek") kelebekCiz(g, R, [1, 0.74, 0.46][evre] ?? 1);
      else topCiz(g, R);
      this.ozelS.set(k, s);
    }
    return s;
  }

  /**
   * TAHTA DIŞI SORUNUN ŞIK TAŞI: geçici yüz NÖTR gövdede (beyaza yakın, aynı biçim) — gövde rengi
   * ipucu vermesin. ⚠️ Düz renk kartında renk İÇERİKTİR: gövde o renge en yakın şekerdir (`renkAta`
   * ile aynı eşik). Yüz başına bir kez çizilir.
   */
  gecici(yuz: string): HTMLCanvasElement {
    const k = `g:${yuz}`;
    let s = this.ozelS.get(k);
    if (!s) {
      const S = this.px * SPRITE_PAY;
      s = tuval(S, S);
      const g = s.getContext("2d")!;
      g.translate(S / 2, S / 2);
      const R = this.px * 0.44;
      let renk: SekerRenk = NOTR_RENK;
      if (duzRenkMi(yuz)) {
        const t = yuzTonu(yuz);
        if (t && t.doygun >= 0.55) {
          let en = -1, enFark = 999;
          SEKER_PALET.forEach((p, i) => { const f = tonFarki(t.ton, p.ton); if (f < enFark) { enFark = f; en = i; } });
          if (en >= 0 && enFark <= 30) renk = { ...SEKER_PALET[en], sekil: NOTR_RENK.sekil };
        }
      }
      govdeCiz(g, renk.sekil, R, renk);
      this.yuzCiz(g, yuz, R, renk, false);
      this.ozelS.set(k, s);
    }
    return s;
  }

  /** Kurdele işareti: taşın üst kenarında büyük fiyonk (yüzü örtmez; uzaktan okunur). Taşla aynı boyda çizilir. */
  kurdele(): HTMLCanvasElement {
    let s = this.ozelS.get("kurdele");
    if (!s) {
      const S = this.px * SPRITE_PAY;
      s = tuval(S, S);
      const g = s.getContext("2d")!;
      g.translate(S / 2, S / 2);
      fiyonkCiz(g, this.px * 0.44);
      this.ozelS.set("kurdele", s);
    }
    return s;
  }

  /** Küçük hoparlör rozeti (olgun kurdelenin köşesinde). */
  hoparlor(): HTMLCanvasElement {
    let s = this.ozelS.get("hoparlor");
    if (!s) {
      const S = Math.max(10, Math.round(this.px * 0.46));
      s = tuval(S, S);
      const g = s.getContext("2d")!;
      g.translate(S / 2, S / 2);
      const r = S * 0.46;
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2);
      g.fillStyle = "#ffffff"; g.fill();
      g.lineWidth = Math.max(1, S * 0.08); g.strokeStyle = "#7c3aed"; g.stroke();
      hoparlorYolu(g, r * 0.62, "#7c3aed");
      this.ozelS.set("hoparlor", s);
    }
    return s;
  }

  /** Gökkuşağı topunun DÖNEN renk katmanı (parlaması ayrı, sabit). */
  topRenk(): HTMLCanvasElement {
    let s = this.ozelS.get("topRenk");
    if (!s) {
      const S = this.px * SPRITE_PAY;
      s = tuval(S, S);
      const g = s.getContext("2d")!;
      g.translate(S / 2, S / 2);
      topRenkCiz(g, this.px * 0.44);
      this.ozelS.set("topRenk", s);
    }
    return s;
  }

  /** Kırıntı: türün renginde küçük parlak parça. */
  parca(tur: number): HTMLCanvasElement {
    const i = this.renkler[tur] ?? 0;
    let s = this.parcaS[i];
    if (!s) {
      const S = Math.max(6, Math.round(this.px * 0.3));
      s = tuval(S, S);
      const g = s.getContext("2d")!;
      const r = SEKER_PALET[i];
      g.translate(S / 2, S / 2);
      g.beginPath();
      g.moveTo(0, -S * 0.46);
      g.quadraticCurveTo(S * 0.5, -S * 0.1, S * 0.3, S * 0.4);
      g.quadraticCurveTo(0, S * 0.5, -S * 0.36, S * 0.34);
      g.quadraticCurveTo(-S * 0.5, -S * 0.1, 0, -S * 0.46);
      const gr = g.createLinearGradient(-S / 2, -S / 2, S / 2, S / 2);
      gr.addColorStop(0, r.acik); gr.addColorStop(0.5, r.ana); gr.addColorStop(1, r.koyu);
      g.fillStyle = gr;
      g.fill();
      g.fillStyle = "rgba(255,255,255,0.75)";
      g.beginPath();
      g.ellipse(-S * 0.08, -S * 0.16, S * 0.12, S * 0.07, -0.6, 0, Math.PI * 2);
      g.fill();
      this.parcaS[i] = s;
    }
    return s;
  }

  /** Dört köşeli parıltı yıldızı. */
  yildiz(): HTMLCanvasElement {
    if (!this.yildizS) {
      const S = Math.max(8, Math.round(this.px * 0.5));
      const s = tuval(S, S);
      const g = s.getContext("2d")!;
      g.translate(S / 2, S / 2);
      const isik = g.createRadialGradient(0, 0, 0, 0, 0, S / 2);
      isik.addColorStop(0, "rgba(255,255,230,0.9)");
      isik.addColorStop(0.35, "rgba(255,240,170,0.35)");
      isik.addColorStop(1, "rgba(255,230,150,0)");
      g.fillStyle = isik;
      g.fillRect(-S / 2, -S / 2, S, S);
      g.beginPath();
      const u = S * 0.48, i = S * 0.07;
      g.moveTo(0, -u); g.quadraticCurveTo(i, -i, u, 0); g.quadraticCurveTo(i, i, 0, u);
      g.quadraticCurveTo(-i, i, -u, 0); g.quadraticCurveTo(-i, -i, 0, -u);
      g.fillStyle = "#ffffff";
      g.fill();
      this.yildizS = s;
    }
    return this.yildizS;
  }

  /** Yumuşak ışık (toplanır karışımla çizilir: parlama, iz, seçim halesi). */
  isik(): HTMLCanvasElement {
    if (!this.isikS) {
      const S = Math.max(8, Math.round(this.px * 1.2));
      const s = tuval(S, S);
      const g = s.getContext("2d")!;
      const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      gr.addColorStop(0, "rgba(255,255,255,0.95)");
      gr.addColorStop(0.25, "rgba(255,245,210,0.55)");
      gr.addColorStop(0.6, "rgba(255,220,250,0.16)");
      gr.addColorStop(1, "rgba(255,220,250,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, S, S);
      this.isikS = s;
    }
    return this.isikS;
  }

  /**
   * Tahta: beyaz parlak çerçeve + koyu mor iç + damalı hücreler.
   * ⚠️ KOYU TAHTA ŞART: türün ortak dili — doygun şekerler ancak koyu zeminde
   * "patlar" (aydınlık zeminde sınırları kaybolur).
   */
  tahta(sutun: number, satir: number, hucreCss: number): { c: HTMLCanvasElement; pay: number } {
    const pay = hucreCss * 0.24;
    if (!this.tahtaS) {
      const d = this.dpr, h = hucreCss * d, p = pay * d;
      const W = sutun * h + p * 2, H = satir * h + p * 2;
      const c = tuval(W + p, H + p * 1.4);
      const g = c.getContext("2d")!;
      g.translate(p / 2, p / 3);
      // dış gölge
      g.save();
      g.shadowColor = "rgba(70,20,110,0.38)";
      g.shadowBlur = h * 0.35;
      g.shadowOffsetY = h * 0.1;
      g.beginPath(); koseliKutu(g, 0, 0, W, H, [h * 0.42, h * 0.42, h * 0.42, h * 0.42]);
      const cer = g.createLinearGradient(0, 0, 0, H);
      cer.addColorStop(0, "#ffffff"); cer.addColorStop(0.5, "#f5ecff"); cer.addColorStop(1, "#e3d0ff");
      g.fillStyle = cer;
      g.fill();
      g.restore();
      // iç koyu alan
      const k = p * 0.45;
      g.beginPath(); koseliKutu(g, k, k, W - k * 2, H - k * 2, [h * 0.3, h * 0.3, h * 0.3, h * 0.3]);
      const ic = g.createLinearGradient(0, k, 0, H - k);
      ic.addColorStop(0, "#40207a"); ic.addColorStop(1, "#24104d");
      g.fillStyle = ic;
      g.fill();
      g.lineWidth = Math.max(1, d * 1.5);
      g.strokeStyle = "rgba(255,255,255,0.18)";
      g.stroke();
      // damalı hücreler
      for (let r = 0; r < satir; r++) {
        for (let cc = 0; cc < sutun; cc++) {
          const x = p + cc * h, y = p + r * h, i = h * 0.045;
          g.beginPath(); koseliKutu(g, x + i, y + i, h - i * 2, h - i * 2, [h * 0.2, h * 0.2, h * 0.2, h * 0.2]);
          g.fillStyle = (r + cc) % 2 ? "rgba(255,255,255,0.11)" : "rgba(255,255,255,0.055)";
          g.fill();
        }
      }
      this.tahtaS = c;
    }
    return { c: this.tahtaS, pay };
  }
}

// ------------------------------------------------------------ gövde ve özel taşlar

function govdeCiz(g: CanvasRenderingContext2D, sekil: SekerSekil, R: number, r: SekerRenk) {
  // gölge (biraz aşağıda, yumuşak)
  g.save();
  g.translate(0, R * 0.12);
  g.shadowColor = "rgba(20,0,40,0.45)";
  g.shadowBlur = R * 0.22;
  sekilYolu(g, sekil, R);
  g.fillStyle = "rgba(20,0,40,0.35)";
  g.fill();
  g.restore();
  // kenar (biraz büyük şekil, kenar renginde) — birleşik şekillerde çizgi
  // yerine bu: çiçeğin yaprak dairelerinin İÇ kesişimleri görünmesin.
  g.save();
  g.scale(1.085, 1.085);
  sekilYolu(g, sekil, R);
  g.fillStyle = r.kenar;
  g.fill();
  g.restore();
  // gövde: sol-üstten ışık alan şeker
  sekilYolu(g, sekil, R);
  const gr = g.createRadialGradient(-R * 0.38, -R * 0.48, R * 0.1, 0, 0, R * 1.35);
  gr.addColorStop(0, r.acik);
  gr.addColorStop(0.42, r.ana);
  gr.addColorStop(1, r.koyu);
  g.fillStyle = gr;
  g.fill();
  // iç ışık + parlama: şeklin içine kırpılır
  g.save();
  sekilYolu(g, sekil, R);
  g.clip();
  // alttan sızan ışık (şeffaf şeker hissi)
  const alt = g.createRadialGradient(R * 0.1, R * 0.95, R * 0.05, R * 0.1, R * 0.95, R * 0.8);
  alt.addColorStop(0, "rgba(255,255,255,0.32)");
  alt.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = alt;
  g.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4);
  // üst parlama şeridi
  g.save();
  g.translate(-R * 0.16, -R * 0.56);
  g.rotate(-0.28);
  const pr = g.createLinearGradient(0, -R * 0.26, 0, R * 0.3);
  pr.addColorStop(0, "rgba(255,255,255,0.85)");
  pr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = pr;
  g.beginPath();
  g.ellipse(0, 0, R * 0.62, R * 0.26, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.restore();
  // parlak nokta
  g.fillStyle = "rgba(255,255,255,0.95)";
  g.beginPath();
  g.arc(-R * 0.56, -R * 0.34, R * 0.085, 0, Math.PI * 2);
  g.fill();
}

const GOKKUSAGI = ["#ff4d6d", "#ff8c1a", "#ffc300", "#2dc653", "#12c2e9", "#3a86ff", "#9d4edd"];

/**
 * Çift yönlü ok şekeri (dikeyse 90° döndürülmüş çizilir).
 * ⚠️ OKLAR YÖNÜ SÖYLER: hangi çizgiyi temizleyeceği okumadan anlaşılsın.
 */
function roketCiz(g: CanvasRenderingContext2D, R: number, dikey: boolean) {
  g.save();
  if (dikey) g.rotate(Math.PI / 2);
  const hale = g.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.3);
  hale.addColorStop(0, "rgba(255,240,180,0.6)");
  hale.addColorStop(1, "rgba(255,240,180,0)");
  g.fillStyle = hale;
  g.fillRect(-R * 1.4, -R * 1.4, R * 2.8, R * 2.8);
  // gölge
  g.save();
  g.translate(0, R * 0.14);
  g.fillStyle = "rgba(20,0,40,0.32)";
  g.beginPath(); koseliKutu(g, -R * 0.82, -R * 0.46, R * 1.64, R * 0.92, [R * 0.46, R * 0.46, R * 0.46, R * 0.46]); g.fill();
  g.restore();
  // oklar (iki uçta)
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    g.beginPath();
    g.moveTo(R * 0.66, -R * 0.62);
    g.quadraticCurveTo(R * 0.76, -R * 0.66, R * 0.84, -R * 0.56);
    g.lineTo(R * 1.16, -R * 0.08);
    g.quadraticCurveTo(R * 1.22, 0, R * 1.16, R * 0.08);
    g.lineTo(R * 0.84, R * 0.56);
    g.quadraticCurveTo(R * 0.76, R * 0.66, R * 0.66, R * 0.62);
    g.closePath();
    g.lineJoin = "round";
    g.lineWidth = R * 0.13;
    g.strokeStyle = "#5b1aa6";
    g.stroke();
    const og = g.createLinearGradient(R * 0.6, -R * 0.6, R * 1.15, R * 0.6);
    og.addColorStop(0, "#ffffff"); og.addColorStop(1, "#ffd34d");
    g.fillStyle = og;
    g.fill();
    g.restore();
  }
  // kapsül gövde: gökkuşağı şeritli
  g.save();
  g.beginPath(); koseliKutu(g, -R * 0.8, -R * 0.44, R * 1.6, R * 0.88, [R * 0.44, R * 0.44, R * 0.44, R * 0.44]);
  g.lineWidth = R * 0.13;
  g.strokeStyle = "#5b1aa6";
  g.stroke();
  g.clip();
  const w = R * 0.3;
  for (let i = -9; i < 9; i++) {
    g.fillStyle = GOKKUSAGI[((i % 7) + 7) % 7];
    g.beginPath();
    g.moveTo(i * w, -R * 0.5);
    g.lineTo(i * w + w, -R * 0.5);
    g.lineTo(i * w + w - R * 0.4, R * 0.5);
    g.lineTo(i * w - R * 0.4, R * 0.5);
    g.closePath();
    g.fill();
  }
  const pr = g.createLinearGradient(0, -R * 0.44, 0, R * 0.44);
  pr.addColorStop(0, "rgba(255,255,255,0.8)");
  pr.addColorStop(0.42, "rgba(255,255,255,0.1)");
  pr.addColorStop(1, "rgba(60,0,90,0.28)");
  g.fillStyle = pr;
  g.fillRect(-R, -R * 0.5, R * 2, R);
  g.restore();
  g.restore();
}

/** Hediye kutusu: pembe kutu, altın kurdele, fiyonk. */
function kutuCiz(g: CanvasRenderingContext2D, R0: number) {
  const R = R0 * 1.12;
  const hale = g.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.25);
  hale.addColorStop(0, "rgba(255,200,240,0.5)");
  hale.addColorStop(1, "rgba(255,200,240,0)");
  g.fillStyle = hale;
  g.fillRect(-R * 1.3, -R * 1.3, R * 2.6, R * 2.6);
  g.save();
  g.translate(0, R * 0.12);
  g.fillStyle = "rgba(20,0,40,0.3)";
  g.beginPath(); koseliKutu(g, -R * 0.76, -R * 0.42, R * 1.52, R * 1.24, [R * 0.16, R * 0.16, R * 0.2, R * 0.2]); g.fill();
  g.restore();
  const cizgi = "#6b0f4f";
  // kutu
  g.beginPath(); koseliKutu(g, -R * 0.72, -R * 0.34, R * 1.44, R * 1.12, [R * 0.12, R * 0.12, R * 0.2, R * 0.2]);
  const kg = g.createLinearGradient(0, -R * 0.34, 0, R * 0.78);
  kg.addColorStop(0, "#ff6fb5"); kg.addColorStop(1, "#c2187a");
  g.fillStyle = kg; g.fill();
  g.lineWidth = R * 0.1; g.strokeStyle = cizgi; g.stroke();
  // kapak
  g.beginPath(); koseliKutu(g, -R * 0.84, -R * 0.58, R * 1.68, R * 0.36, [R * 0.12, R * 0.12, R * 0.08, R * 0.08]);
  const lg = g.createLinearGradient(0, -R * 0.58, 0, -R * 0.22);
  lg.addColorStop(0, "#ff9fd0"); lg.addColorStop(1, "#e0388f");
  g.fillStyle = lg; g.fill(); g.stroke();
  // kurdele
  const kur = g.createLinearGradient(-R * 0.14, 0, R * 0.14, 0);
  kur.addColorStop(0, "#ffd34d"); kur.addColorStop(0.5, "#fff3b0"); kur.addColorStop(1, "#f0a500");
  g.fillStyle = kur;
  g.fillRect(-R * 0.14, -R * 0.58, R * 0.28, R * 1.36);
  g.lineWidth = R * 0.06; g.strokeStyle = "#a36200";
  g.strokeRect(-R * 0.14, -R * 0.58, R * 0.28, R * 1.36);
  // fiyonk
  for (const s of [-1, 1]) {
    g.save(); g.scale(s, 1);
    g.beginPath();
    g.moveTo(0, -R * 0.6);
    g.bezierCurveTo(R * 0.2, -R * 1.08, R * 0.66, -R * 0.98, R * 0.46, -R * 0.62);
    g.bezierCurveTo(R * 0.36, -R * 0.5, R * 0.14, -R * 0.56, 0, -R * 0.6);
    g.fillStyle = kur; g.fill();
    g.lineWidth = R * 0.07; g.strokeStyle = "#a36200"; g.stroke();
    g.restore();
  }
  g.beginPath(); g.arc(0, -R * 0.62, R * 0.12, 0, Math.PI * 2);
  g.fillStyle = "#ffe066"; g.fill(); g.lineWidth = R * 0.06; g.stroke();
  // parlama
  g.fillStyle = "rgba(255,255,255,0.45)";
  g.beginPath(); g.ellipse(-R * 0.42, -R * 0.1, R * 0.14, R * 0.3, 0.25, 0, Math.PI * 2); g.fill();
}

/** Kelebek — `acik` kanat açıklığı (1 açık, 0.28 neredeyse kapalı). */
function kelebekCiz(g: CanvasRenderingContext2D, R0: number, acik: number) {
  const R = R0 * 1.22;
  const hale = g.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.2);
  hale.addColorStop(0, "rgba(200,255,250,0.45)");
  hale.addColorStop(1, "rgba(200,255,250,0)");
  g.fillStyle = hale;
  g.fillRect(-R * 1.3, -R * 1.3, R * 2.6, R * 2.6);
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s * acik, 1);
    // üst kanat
    g.beginPath();
    g.moveTo(R * 0.05, -R * 0.1);
    g.bezierCurveTo(R * 0.3, -R * 1.0, R * 1.1, -R * 0.95, R * 0.95, -R * 0.25);
    g.bezierCurveTo(R * 0.85, R * 0.05, R * 0.35, R * 0.05, R * 0.05, -R * 0.02);
    const ust = g.createLinearGradient(0, -R, R, 0);
    ust.addColorStop(0, "#ffd166"); ust.addColorStop(0.55, "#ff7eb6"); ust.addColorStop(1, "#c86bfa");
    g.fillStyle = ust; g.fill();
    g.lineWidth = R * 0.08; g.strokeStyle = "#5b1aa6"; g.stroke();
    // alt kanat
    g.beginPath();
    g.moveTo(R * 0.05, R * 0.02);
    g.bezierCurveTo(R * 0.55, R * 0.05, R * 0.85, R * 0.55, R * 0.55, R * 0.82);
    g.bezierCurveTo(R * 0.3, R * 1.0, R * 0.08, R * 0.6, R * 0.05, R * 0.2);
    const alt = g.createLinearGradient(0, 0, R * 0.8, R * 0.9);
    alt.addColorStop(0, "#7ef0ff"); alt.addColorStop(1, "#3a86ff");
    g.fillStyle = alt; g.fill(); g.stroke();
    // benekler
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.beginPath(); g.arc(R * 0.62, -R * 0.48, R * 0.11, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(R * 0.42, R * 0.52, R * 0.08, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  // gövde
  g.beginPath();
  g.ellipse(0, R * 0.05, R * 0.12, R * 0.6, 0, 0, Math.PI * 2);
  const gv = g.createLinearGradient(-R * 0.12, 0, R * 0.12, 0);
  gv.addColorStop(0, "#7a3cc8"); gv.addColorStop(1, "#3d0f78");
  g.fillStyle = gv; g.fill();
  g.beginPath(); g.arc(0, -R * 0.56, R * 0.16, 0, Math.PI * 2); g.fill();
  // antenler
  g.lineWidth = R * 0.06; g.strokeStyle = "#3d0f78"; g.lineCap = "round";
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(s * R * 0.04, -R * 0.68);
    g.quadraticCurveTo(s * R * 0.2, -R * 1.0, s * R * 0.32, -R * 0.98); g.stroke();
    g.beginPath(); g.arc(s * R * 0.33, -R * 0.98, R * 0.06, 0, Math.PI * 2); g.fillStyle = "#ffd166"; g.fill();
  }
  // gözler
  g.fillStyle = "#ffffff";
  g.beginPath(); g.arc(-R * 0.06, -R * 0.58, R * 0.045, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(R * 0.06, -R * 0.58, R * 0.045, 0, Math.PI * 2); g.fill();
}

/** Gökkuşağı topunun DÖNEN katmanı: renk dilimleri. */
function topRenkCiz(g: CanvasRenderingContext2D, R: number) {
  // ⚠️ HALE BU KATMANDA, RENKLERİN ALTINDA: üst (cam) katmanda olunca beyaz
  // hale renk dilimlerinin üstüne biniyor ve top soluk pastel görünüyordu.
  const hale = g.createRadialGradient(0, 0, R * 0.7, 0, 0, R * 1.35);
  hale.addColorStop(0, "rgba(255,255,255,0.6)");
  hale.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = hale;
  g.fillRect(-R * 1.4, -R * 1.4, R * 2.8, R * 2.8);
  const n = GOKKUSAGI.length;
  for (let i = 0; i < n; i++) {
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, R * 0.94, (Math.PI * 2 * i) / n, (Math.PI * 2 * (i + 1)) / n + 0.02);
    g.closePath();
    g.fillStyle = GOKKUSAGI[i];
    g.fill();
  }
}

/** Gökkuşağı topunun SABİT katmanı: hale, kenar, cam parlaması (renkler alttan doygun görünür). */
function topCiz(g: CanvasRenderingContext2D, R: number) {
  // cam: yalnız sol-üstte parlak, kenara doğru hızla saydamlaşır
  const ic = g.createRadialGradient(-R * 0.3, -R * 0.36, R * 0.02, -R * 0.1, -R * 0.1, R * 0.95);
  ic.addColorStop(0, "rgba(255,255,255,0.8)");
  ic.addColorStop(0.3, "rgba(255,255,255,0.12)");
  ic.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = ic;
  g.beginPath(); g.arc(0, 0, R * 0.92, 0, Math.PI * 2); g.fill();
  // kenar: dışta ince koyu, içte kalın beyaz
  g.beginPath(); g.arc(0, 0, R * 0.98, 0, Math.PI * 2);
  g.lineWidth = R * 0.06; g.strokeStyle = "#4c1d95"; g.stroke();
  g.beginPath(); g.arc(0, 0, R * 0.9, 0, Math.PI * 2);
  g.lineWidth = R * 0.1; g.strokeStyle = "#ffffff"; g.stroke();
  g.fillStyle = "rgba(255,255,255,0.95)";
  g.beginPath(); g.ellipse(-R * 0.34, -R * 0.48, R * 0.26, R * 0.12, -0.55, 0, Math.PI * 2); g.fill();
  // ortada küçük parlak yıldız
  g.save();
  g.translate(R * 0.04, R * 0.06);
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / 5, rr = i % 2 ? R * 0.13 : R * 0.3;
    if (i === 0) g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  g.closePath();
  g.fillStyle = "#fffbe0";
  g.lineJoin = "round"; g.lineWidth = R * 0.07; g.strokeStyle = "#b45309";
  g.stroke(); g.fill();
  g.restore();
}

// ------------------------------------------------------------ tahta dışı soru: nötr gövde, kurdele, hoparlör

/** Şık taşının nötr gövdesi: beyaza yakın, bütün şıklarda aynı biçim (renk ve biçim ipucu vermesin). */
const NOTR_RENK: SekerRenk = { ad: "nötr", acik: "#ffffff", ana: "#f3effa", koyu: "#c9bfe0", kenar: "#5b4b8a", ton: 0, sekil: "yastik" };

/**
 * Fiyonk: taşın üst kenarında, iki ilmek + düğüm + iki kuyruk. Dışta kalın beyaz, içte ince koyu
 * çizgi — her şeker renginin ve koyu tahtanın üstünde seçilsin.
 */
function fiyonkCiz(g: CanvasRenderingContext2D, R: number) {
  g.save();
  // Yüzün ÜSTÜNDE: yüz kutusu ≈ −0.68R'de başlar; fiyonk −0.7R'nin üstünde kalır (yüzü az örter).
  g.translate(0, -R * 1.0);
  g.lineJoin = "round";
  const w = R * 0.56, h = R * 0.3;
  const boya = (yol: () => void, dolgu: string | CanvasGradient) => {
    yol(); g.lineWidth = R * 0.2; g.strokeStyle = "#ffffff"; g.stroke();
    yol(); g.lineWidth = R * 0.08; g.strokeStyle = "#6b0f3f"; g.stroke();
    yol(); g.fillStyle = dolgu; g.fill();
  };
  const gr = g.createLinearGradient(0, -h, 0, h);
  gr.addColorStop(0, "#ff7cc0"); gr.addColorStop(1, "#d61f7a");
  for (const s of [-1, 1]) {
    boya(() => {
      g.beginPath();
      g.moveTo(s * R * 0.05, 0);
      g.lineTo(s * R * 0.3, R * 0.28);
      g.lineTo(s * R * 0.19, R * 0.24);
      g.lineTo(s * R * 0.12, R * 0.31);
      g.closePath();
    }, gr);
  }
  for (const s of [-1, 1]) {
    boya(() => {
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(s * w * 0.5, -h * 1.3, s * w * 1.15, -h * 0.9, s * w, 0);
      g.bezierCurveTo(s * w * 1.15, h * 0.9, s * w * 0.5, h * 1.1, 0, 0);
      g.closePath();
    }, gr);
  }
  boya(() => { g.beginPath(); g.ellipse(0, 0, R * 0.14, R * 0.15, 0, 0, Math.PI * 2); }, "#ffd34d");
  g.fillStyle = "rgba(255,255,255,0.7)";
  g.beginPath(); g.ellipse(-w * 0.55, -h * 0.35, w * 0.16, h * 0.2, -0.5, 0, Math.PI * 2); g.fill();
  g.restore();
}

/** Hoparlör işareti (gövde + koni + iki ses dalgası), (0,0) merkezli, yarıçap `r`. */
function hoparlorYolu(g: CanvasRenderingContext2D, r: number, renk: string) {
  g.save();
  g.translate(-r * 0.12, 0);
  g.fillStyle = renk;
  g.beginPath();
  g.moveTo(-r * 0.85, -r * 0.3); g.lineTo(-r * 0.4, -r * 0.3); g.lineTo(r * 0.08, -r * 0.78);
  g.lineTo(r * 0.08, r * 0.78); g.lineTo(-r * 0.4, r * 0.3); g.lineTo(-r * 0.85, r * 0.3);
  g.closePath(); g.fill();
  g.strokeStyle = renk; g.lineWidth = r * 0.17; g.lineCap = "round";
  for (const rr of [0.42, 0.78]) { g.beginPath(); g.arc(r * 0.14, 0, r * rr, -0.85, 0.85); g.stroke(); }
  g.restore();
}
