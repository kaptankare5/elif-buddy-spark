// 🧱 KELİME YARIŞI — PİKSEL DOKULAR (blok diorama dünyası).
//
// Bütün dokular KODLA çizilir (hazır dosya yok): telif temiz, pakete 0 bayt.
// Görsel dil iki kaynaktan (araştırma: `docs/yaris-tasarim.md`):
//  · MİNECRAFT'IN PİKSEL KURALLARI — her yüz 16×16 piksel, blok başına aynı
//    yoğunluk (1 blok = 2 birim = 16 piksel), en yakın komşu büyütme. Palet
//    küçük: orta ton + bir gölge + bir ışık, gölgeler daha soğuk/doygun,
//    ışıklar daha sıcak (ton KAYDIRILIR, yalnız açıklık değil). Ayrıntı
//    seyrek ve KÜMELİ (rastgele kumlama değil), ışık hep SOL ÜSTTEN.
//  · ZELDA: ECHOES OF WISDOM'IN OYUNCAK DİORAMA TONU — pastel ama doygun,
//    sıcak renkler; sert siyah yok, en koyu ton bile renkli.
// ⚠️ Çim tepesi ve yapraklar GRİ TONLU çizilir, rengi vertex renginden alır
// (Minecraft'ın biyom boyaması): aynı doku çayırda yeşil, sonbaharda turuncu,
// gecede mavi olur — katman sayısı patlamaz.
// ⚠️ Doku dizisi (`DataArrayTexture`) her katmana AYRI mipmap üretir:
// atlas kullanılsaydı uzaktaki karolar komşusunun rengine taşardı (araştırma:
// "atlas sızıntısı her mip düzeyinde olur, dolgu tam çözmez").
import * as THREE from "three";

export const PX = 16;

type Renk = string;
type Rng = () => number;

function rngOf(tohum: number): Rng {
  let a = (tohum * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 16×16'lık bir kareye çizen küçük kalem. */
class Kalem {
  constructor(private ctx: CanvasRenderingContext2D, private ox: number, private oy: number, public r: Rng) {}
  p(x: number, y: number, c: Renk) {
    x = ((x % PX) + PX) % PX; y = ((y % PX) + PX) % PX;   // sarmalı: dokular döşenir
    this.ctx.fillStyle = c;
    this.ctx.fillRect(this.ox + x, this.oy + y, 1, 1);
  }
  sil(x: number, y: number) {
    if (x < 0 || y < 0 || x >= PX || y >= PX) return;
    this.ctx.clearRect(this.ox + x, this.oy + y, 1, 1);
  }
  kutu(x: number, y: number, w: number, h: number, c: Renk) {
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) this.p(x + i, y + j, c);
  }
  doldur(c: Renk) { this.kutu(0, 0, PX, PX, c); }
  /** Seyrek, KÜMELİ benek: `adet` küme, her biri 1-3 piksel. */
  benek(c: Renk, adet: number, boy = 2) {
    for (let k = 0; k < adet; k++) {
      const x = Math.floor(this.r() * PX), y = Math.floor(this.r() * PX);
      this.p(x, y, c);
      const n = Math.floor(this.r() * boy);
      for (let i = 0; i < n; i++) this.p(x + (this.r() < 0.5 ? 1 : 0), y + (this.r() < 0.5 ? 1 : 0), c);
    }
  }
  /** Damalı kumlama (Minecraft'ın seyrek dama deseni) — yalnız verilen alanda. */
  dama(c: Renk, x0: number, y0: number, w: number, h: number, oran = 0.5) {
    for (let x = x0; x < x0 + w; x++) for (let y = y0; y < y0 + h; y++) {
      if ((x + y) % 2 === 0 && this.r() < oran) this.p(x, y, c);
    }
  }
  /** Sol-üst ışıklı, sağ-alt gölgeli pah — blok/tuğla/tahta karolarına "oyuncak" hacmi. */
  pah(x: number, y: number, w: number, h: number, isik: Renk, golge: Renk) {
    for (let i = 0; i < w; i++) { this.p(x + i, y, isik); this.p(x + i, y + h - 1, golge); }
    for (let j = 1; j < h - 1; j++) { this.p(x, y + j, isik); this.p(x + w - 1, y + j, golge); }
  }
}

// ── PALETLER (orta · gölge · ışık; ton kaydırmalı) ──────────────────────────
const TOPRAK = { o: "#b07a4f", g: "#8c5a3c", k: "#6e4232", i: "#c99766" };
const TAS = { o: "#a7adb8", g: "#878d9c", k: "#6d7184", i: "#c3c8d1" };
const KUM = { o: "#f2d999", g: "#ddbd78", i: "#fbecbf" };
const KUMTASI = { o: "#e8bf7d", g: "#c9945b", k: "#a8714a", i: "#f6d9a0" };
const KAR = { o: "#f4f8ff", g: "#d6e3f5", k: "#b8cbe8", i: "#ffffff" };
const KABUK = { o: "#8f6340", g: "#6f4a33", k: "#553729", i: "#a97b52" };
const TAHTA = { o: "#e2b47a", g: "#c38f58", k: "#a06f45", i: "#f2cd98" };
/** Gri tonlu çim/yaprak — renk vertex boyamasından gelir (biyom). */
const GRI = { o: "#d8d8d8", g: "#b4b4b4", k: "#969696", i: "#f0f0f0" };

type Cizer = (k: Kalem) => void;

/** Katman tablosu. SIRA = dizideki indeks; yeni katman SONA eklenir. */
const KATMANLAR = {
  // ── zemin ──
  cim(k) {
    k.doldur(GRI.o);
    k.dama(GRI.i, 0, 0, PX, PX, 0.22);
    k.benek(GRI.g, 14, 2);
    k.benek(GRI.k, 5, 1);
    // birkaç ot ucu (dikey 2 piksel)
    for (let i = 0; i < 6; i++) { const x = Math.floor(k.r() * PX), y = Math.floor(k.r() * PX); k.p(x, y, GRI.i); k.p(x, y + 1, GRI.o); }
  },
  toprak(k) {
    k.doldur(TOPRAK.o);
    k.benek(TOPRAK.g, 16, 2);
    k.benek(TOPRAK.k, 6, 1);
    k.benek(TOPRAK.i, 8, 1);
  },
  tas(k) {
    k.doldur(TAS.o);
    k.benek(TAS.g, 14, 3);
    k.benek(TAS.i, 9, 2);
    // çatlak
    let x = Math.floor(k.r() * 10) + 3, y = 2;
    for (let i = 0; i < 6; i++) { k.p(x, y, TAS.k); y += 1; x += k.r() < 0.5 ? 1 : 0; }
  },
  kum(k) {
    k.doldur(KUM.o);
    k.dama(KUM.i, 0, 0, PX, PX, 0.25);
    k.benek(KUM.g, 10, 1);
  },
  kumtasi(k) {
    // yatay katmanlı kanyon taşı
    for (let y = 0; y < PX; y++) {
      const band = [KUMTASI.i, KUMTASI.o, KUMTASI.o, KUMTASI.g][Math.floor(y / 4)];
      for (let x = 0; x < PX; x++) k.p(x, y, band);
    }
    for (let y = 3; y < PX; y += 4) for (let x = 0; x < PX; x++) if (k.r() < 0.7) k.p(x, y, KUMTASI.k);
    k.benek(KUMTASI.i, 5, 1);
  },
  kar(k) {
    k.doldur(KAR.o);
    k.dama(KAR.g, 0, 0, PX, PX, 0.12);
    k.benek(KAR.i, 10, 2);
    k.benek(KAR.k, 3, 1);
  },
  buz(k) {
    k.doldur("#bfe6fb");
    k.benek("#e9f8ff", 10, 3);
    for (let i = 0; i < 3; i++) { const y = Math.floor(k.r() * PX); for (let x = 0; x < 5; x++) k.p(x + Math.floor(k.r() * 10), y + x, "#ffffff"); }
    k.benek("#9fd2f2", 6, 2);
  },
  cakil(k) {
    k.doldur("#b9b2a6");
    for (let i = 0; i < 22; i++) {
      const x = Math.floor(k.r() * PX), y = Math.floor(k.r() * PX);
      const c = k.r() < 0.5 ? "#a39a8c" : "#d4cec3";
      k.p(x, y, c); k.p(x + 1, y, c);
    }
  },
  // ── çim bloğunun YANI: toprak + üstte biyom renkli dudak (5 biyom) ──
  cimYanYesil(k) { cimYan(k, ["#8fd462", "#74bd4c", "#a8e37d"]); },
  cimYanKar(k) { cimYan(k, [KAR.o, KAR.g, KAR.i]); },
  cimYanPembe(k) { cimYan(k, ["#ffc3e1", "#f59cc9", "#ffe0ef"], "#8a5b46"); },
  cimYanTuruncu(k) { cimYan(k, ["#e9a34e", "#cf7d34", "#f6c072"]); },
  cimYanGece(k) { cimYan(k, ["#6d79d6", "#5560b8", "#8b97ea"], "#5b4a6a"); },
  // ── ağaç ──
  kabuk(k) {
    for (let x = 0; x < PX; x++) {
      const c = x % 4 === 0 ? KABUK.g : x % 4 === 3 ? KABUK.k : KABUK.o;
      for (let y = 0; y < PX; y++) k.p(x, y, c);
    }
    for (let i = 0; i < 6; i++) { const x = Math.floor(k.r() * PX), y = Math.floor(k.r() * 13); k.p(x, y, KABUK.i); k.p(x, y + 1, KABUK.i); }
    for (let i = 0; i < 4; i++) { const x = Math.floor(k.r() * PX), y = Math.floor(k.r() * 14); k.p(x, y, KABUK.k); k.p(x, y + 2, KABUK.k); }
  },
  kutukUst(k) {
    k.doldur(KABUK.o);
    for (let r = 7; r >= 1; r -= 2) for (let x = 0; x < PX; x++) for (let y = 0; y < PX; y++) {
      const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      if (Math.abs(d - r) < 0.6) k.p(x, y, r % 4 === 1 ? TAHTA.g : TAHTA.o);
      else if (d < r - 0.5 && r === 7) k.p(x, y, TAHTA.i);
    }
  },
  yaprak(k) {
    k.doldur(GRI.o);
    for (let i = 0; i < 18; i++) {
      const x = Math.floor(k.r() * PX), y = Math.floor(k.r() * PX);
      k.p(x, y, GRI.g); k.p(x + 1, y + 1, GRI.k);
    }
    k.benek(GRI.i, 12, 2);
  },
  // ── yapı ──
  tahta(k) {
    for (let r = 0; r < 4; r++) {
      const ofs = r % 2 ? 8 : 0;
      k.kutu(0, r * 4, PX, 4, TAHTA.o);
      k.pah(0, r * 4, PX, 4, TAHTA.i, TAHTA.g);
      k.p(ofs + 3, r * 4 + 2, TAHTA.k);
      k.p((ofs + 11) % PX, r * 4 + 1, TAHTA.g);
    }
  },
  kiremit(k) {
    const o = "#e46a55", g = "#bd4c43", i = "#f59474";
    k.doldur(o);
    for (let r = 0; r < 4; r++) {
      const ofs = r % 2 ? 4 : 0;
      for (let c = 0; c < 2; c++) {
        const x = (ofs + c * 8) % PX;
        for (let j = 0; j < 8; j++) k.p(x + j, r * 4 + 3, g);
        k.p(x, r * 4, i); k.p(x + 1, r * 4, i);
        k.p(x + 7, r * 4 + 1, g); k.p(x + 7, r * 4 + 2, g);
      }
    }
  },
  kiremitMavi(k) {
    const o = "#5c8fe0", g = "#4670c2", i = "#86b0f2";
    k.doldur(o);
    for (let r = 0; r < 4; r++) {
      const ofs = r % 2 ? 4 : 0;
      for (let c = 0; c < 2; c++) {
        const x = (ofs + c * 8) % PX;
        for (let j = 0; j < 8; j++) k.p(x + j, r * 4 + 3, g);
        k.p(x, r * 4, i); k.p(x + 1, r * 4, i);
      }
    }
  },
  tugla(k) {
    const har = "#e9dcc6";
    k.doldur(har);
    for (let r = 0; r < 4; r++) {
      const ofs = r % 2 ? 4 : 0;
      for (let c = -1; c < 2; c++) {
        const x = ofs + c * 8;
        k.kutu(x + 1, r * 4, 7, 3, "#d9785a");
        k.pah(x + 1, r * 4, 7, 3, "#ec9a78", "#b85b45");
      }
    }
  },
  duvar(k) {
    // beyaz sıva + ahşap kiriş (diorama köyü)
    k.doldur("#fbf3e4");
    k.dama("#efe3cc", 0, 0, PX, PX, 0.18);
    k.kutu(0, 0, PX, 2, TAHTA.g); k.kutu(0, 14, PX, 2, TAHTA.g);
    k.kutu(0, 0, 2, PX, TAHTA.g);
    for (let i = 0; i < PX; i++) { k.p(i, 0, TAHTA.o); k.p(0, i, TAHTA.o); }
  },
  pencere(k) {
    k.doldur("#fbf3e4");
    k.kutu(3, 3, 10, 10, TAHTA.g);
    k.kutu(4, 4, 8, 8, "#8fd3f5");
    k.kutu(4, 4, 3, 3, "#d8f3ff");
    k.kutu(7, 4, 1, 8, TAHTA.o); k.kutu(4, 7, 8, 1, TAHTA.o);
  },
  kapi(k) {
    k.doldur(TAHTA.o);
    k.pah(0, 0, PX, PX, TAHTA.i, TAHTA.k);
    for (let x = 4; x < PX; x += 4) for (let y = 1; y < PX - 1; y++) k.p(x, y, TAHTA.g);
    k.kutu(11, 8, 2, 2, "#f4c430");
  },
  kaleTas(k) {
    const o = "#d9d4e6", g = "#b4aec8", i = "#f0edf7";
    k.doldur(g);
    for (let r = 0; r < 2; r++) {
      const ofs = r ? 4 : 0;
      for (let c = -1; c < 2; c++) {
        const x = ofs + c * 8;
        k.kutu(x + 1, r * 8 + 1, 7, 7, o);
        k.pah(x + 1, r * 8 + 1, 7, 7, i, "#a49dba");
      }
    }
  },
  altin(k) {
    k.doldur("#f7c948");
    k.pah(0, 0, PX, PX, "#fff0a8", "#d99a1e");
    k.pah(1, 1, PX - 2, PX - 2, "#ffe082", "#e8ac2c");
    k.benek("#fff7d1", 4, 2);
  },
  // ── çöl ──
  kaktus(k) {
    const o = "#6cc35c", g = "#4fa346", i = "#8fdc78";
    k.doldur(o);
    for (let x = 0; x < PX; x += 4) for (let y = 0; y < PX; y++) k.p(x, y, g);
    for (let x = 2; x < PX; x += 4) for (let y = 1; y < PX; y += 3) { k.p(x, y, i); }
    for (let x = 2; x < PX; x += 4) for (let y = 2; y < PX; y += 5) k.p(x + 1, y, "#fff6d6");
  },
  kaktusUst(k) {
    k.doldur("#6cc35c");
    k.pah(0, 0, PX, PX, "#8fdc78", "#4fa346");
    k.p(7, 7, "#ff8fb3"); k.p(8, 7, "#ff8fb3"); k.p(7, 8, "#ff8fb3"); k.p(8, 8, "#ffd166");
  },
  // ── şeker diyarı ──
  sekerPembe(k) {
    k.doldur("#ffb3d6");
    k.pah(0, 0, PX, PX, "#ffd6ea", "#f28dbf");
    k.benek("#ffffff", 5, 1);
    k.benek("#f28dbf", 4, 1);
  },
  sekerCizgi(k) {
    for (let x = 0; x < PX; x++) for (let y = 0; y < PX; y++) {
      const band = Math.floor(((x + y) % 16) / 4) % 2 === 0;
      k.p(x, y, band ? "#ff5d8f" : "#fff5fa");
    }
  },
  krema(k) {
    k.doldur("#fff8ee");
    k.dama("#f3e6d3", 0, 0, PX, PX, 0.2);
    // serpme şeker
    const renk = ["#ff7eb6", "#7cc8ff", "#ffd166", "#8ee28e"];
    for (let i = 0; i < 9; i++) { const x = Math.floor(k.r() * PX), y = Math.floor(k.r() * PX); k.p(x, y, renk[i % 4]); }
  },
  cikolata(k) {
    k.doldur("#8a5236");
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) k.pah(c * 8, r * 8, 8, 8, "#a86a48", "#6c3d29");
  },
  nane(k) {
    k.doldur("#a8f0d4");
    k.pah(0, 0, PX, PX, "#d2fbea", "#7fd6b4");
    k.benek("#ffffff", 6, 1);
  },
  // ── gece / yıldız ──
  kristal(k) {
    // ⚠️ Çapraz X deseni ince uzun sütunlarda blok blok üst üste binip
    // İSKELE gibi görünüyordu (ekran taraması). Prizma: dikey parlak kenar,
    // gölgeli yüz, birkaç pırıltı.
    k.doldur("#9b8cff");
    for (let y = 0; y < PX; y++) {
      k.p(3, y, "#efeaff"); k.p(4, y, "#d6ceff");
      k.p(11, y, "#8172ea"); k.p(12, y, "#7466dc");
    }
    k.benek("#ffffff", 4, 1);
    k.pah(0, 0, PX, PX, "#ece8ff", "#5d4fc8");
  },
  yildizBlok(k) {
    k.doldur("#3b3f8f");
    k.benek("#ffe680", 6, 1);
    k.benek("#ffffff", 4, 1);
    k.pah(0, 0, PX, PX, "#5a5fb8", "#2b2e6c");
  },
  // ── mantar ──
  mantarKirmizi(k) {
    k.doldur("#ef5a5a");
    k.pah(0, 0, PX, PX, "#ff8282", "#c94343");
    for (const [x, y] of [[3, 3], [10, 5], [5, 11], [12, 12]]) k.kutu(x, y, 2, 2, "#fff7f0");
  },
  mantarSap(k) {
    k.doldur("#f6ead6");
    k.dama("#e7d6bc", 0, 0, PX, PX, 0.3);
  },
  // ── gök ──
  bulut(k) {
    k.doldur("#ffffff");
    k.dama("#eef4ff", 0, 0, PX, PX, 0.2);
  },
  gokkusagi(k) {
    const r = ["#ff6b6b", "#ffa94d", "#ffd43b", "#69db7c", "#4dabf7", "#9775fa", "#f783ac", "#ff6b6b"];
    for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) k.p(x, y, r[Math.floor(y / 2)]);
    k.dama("#ffffff", 0, 0, PX, PX, 0.06);
  },
  // ── çiçek ve ot (KESİK: saydam pikseller atılır — çapraz düzlem) ──
  cicekKirmizi(k) { cicek(k, "#ff6b8a", "#ffd166"); },
  cicekSari(k) { cicek(k, "#ffd43b", "#ff8c42"); },
  cicekMavi(k) { cicek(k, "#74c0fc", "#ffffff"); },
  ot(k) {
    for (let i = 0; i < 7; i++) {
      const x = 1 + i * 2 + Math.floor(k.r() * 2);
      const h = 6 + Math.floor(k.r() * 7);
      for (let y = 0; y < h; y++) k.p(x + (y > h - 3 && i % 2 ? 1 : 0), 15 - y, y > h - 3 ? GRI.i : GRI.o);
    }
  },
  // ── yol kenarı / kerb (yükseltilmiş oyuncak bordür) ──
  bordur(k) {
    k.doldur("#f3f3f3");
    k.pah(0, 0, PX, PX, "#ffffff", "#cfcfd6");
    k.pah(1, 1, PX - 2, PX - 2, "#fbfbfb", "#dcdce3");
  },
  /** Başlangıç kemerinin damalı bayrağı (siyah-beyaz 4×4 kareler). */
  damali(k) {
    for (let x = 0; x < PX; x++) for (let y = 0; y < PX; y++) {
      const a = (Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0;
      k.p(x, y, a ? "#fafafa" : "#2b2d42");
    }
  },
  // Su ayrı malzemede (saydam) ama dokusu buradan.
  su(k) {
    k.doldur("#59b8f0");
    for (let i = 0; i < 5; i++) {
      const y = Math.floor(k.r() * PX), x = Math.floor(k.r() * PX);
      for (let j = 0; j < 4; j++) k.p(x + j, y, "#9ad8ff");
    }
    k.benek("#3f9ad6", 6, 2);
  },
} satisfies Record<string, Cizer>;

function cimYan(k: Kalem, dudak: [Renk, Renk, Renk], toprakKoyu = TOPRAK.g) {
  KATMANLAR.toprak(k);
  // Satır 0 dokunun ÜSTÜ (dizide satırlar ters çevrilir: bkz. katmanDizisi).
  for (let x = 0; x < PX; x++) {
    const d = 3 + (k.r() < 0.45 ? 1 : 0) + (k.r() < 0.2 ? 1 : 0);
    for (let y = 0; y < d; y++) k.p(x, y, y === 0 ? dudak[2] : y === d - 1 ? dudak[1] : dudak[0]);
    k.p(x, d, toprakKoyu);
  }
}

function cicek(k: Kalem, yaprak: Renk, orta: Renk) {
  // sap
  for (let y = 7; y < PX; y++) k.p(7, y, "#4fa346");
  k.p(6, 11, "#6cc35c"); k.p(5, 10, "#6cc35c"); k.p(8, 12, "#6cc35c"); k.p(9, 11, "#6cc35c");
  // taç
  for (const [x, y] of [[7, 3], [6, 4], [8, 4], [7, 5], [5, 4], [9, 4], [7, 2], [6, 3], [8, 3], [6, 5], [8, 5]]) k.p(x, y, yaprak);
  k.p(7, 4, orta);
}

export type KatmanAdi = keyof typeof KATMANLAR;
export const KATMAN_ADLARI = Object.keys(KATMANLAR) as KatmanAdi[];
/** Katman → dizideki indeks. */
export const K = Object.fromEntries(KATMAN_ADLARI.map((a, i) => [a, i])) as Record<KatmanAdi, number>;

let kanvasOnbellek: HTMLCanvasElement | null = null;
/** Bütün katmanları tek şeride çizer (sütun = katman). */
function katmanKanvasi(): HTMLCanvasElement {
  if (kanvasOnbellek) return kanvasOnbellek;
  const c = document.createElement("canvas");
  c.width = PX * KATMAN_ADLARI.length;
  c.height = PX;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  KATMAN_ADLARI.forEach((ad, i) => {
    const k = new Kalem(ctx, i * PX, 0, rngOf(1000 + i * 17));
    (KATMANLAR[ad] as Cizer)(k);
  });
  kanvasOnbellek = c;
  return c;
}

/**
 * Bütün katmanlar tek `DataArrayTexture` (WebGL2). Tekrarlı sarmalama +
 * katman başına mipmap: açgözlü birleştirilmiş 5×1'lik yüz u = 0..5 alır ve
 * doku sızıntısız döşenir.
 * ⚠️ Satırlar TERS çevrilir: dizi verisinde ilk satır v=0 (dokunun ALTI),
 * tuvalde ilk satır ÜST. Çevrilmezse çim yanının yeşil dudağı bloğun
 * ALTINDA çıkar.
 */
export function katmanDizisi(): THREE.DataArrayTexture {
  const c = katmanKanvasi();
  const ctx = c.getContext("2d")!;
  const n = KATMAN_ADLARI.length;
  const data = new Uint8Array(PX * PX * 4 * n);
  const img = ctx.getImageData(0, 0, c.width, c.height).data;
  for (let l = 0; l < n; l++) {
    for (let y = 0; y < PX; y++) {
      for (let x = 0; x < PX; x++) {
        const src = ((PX - 1 - y) * c.width + l * PX + x) * 4;
        const dst = ((l * PX + y) * PX + x) * 4;
        data[dst] = img[src]; data[dst + 1] = img[src + 1]; data[dst + 2] = img[src + 2]; data[dst + 3] = img[src + 3];
      }
    }
  }
  const t = new THREE.DataArrayTexture(data, PX, PX, n);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  // Uzakta parıldamasın diye mipmap ŞART (kart hızında geniş çim/yol karıncalanıyordu);
  // NearestMipmapLinear yakında net pikseli korur, uzakta yumuşak geçer.
  t.minFilter = THREE.NearestMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** Tek katmanın kendi tuvali (su, bordür gibi ayrı malzemeli şeyler için). */
export function katmanTuvali(ad: KatmanAdi, tekrar = 1): HTMLCanvasElement {
  const kaynak = katmanKanvasi();
  const i = KATMAN_ADLARI.indexOf(ad);
  const c = document.createElement("canvas");
  c.width = c.height = PX * tekrar;
  const ctx = c.getContext("2d")!;
  for (let a = 0; a < tekrar; a++) for (let b = 0; b < tekrar; b++) ctx.drawImage(kaynak, i * PX, 0, PX, PX, a * PX, b * PX, PX, PX);
  return c;
}

/** Katmanın ortalama rengi (WebGL1 yedeği: doku yoksa vertex rengi taşır). */
export function katmanOrtalamasi(): THREE.Color[] {
  const c = katmanKanvasi();
  const img = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
  return KATMAN_ADLARI.map((_, l) => {
    let r = 0, g = 0, b = 0, n = 0;
    for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
      const o = (y * c.width + l * PX + x) * 4;
      if (img[o + 3] < 128) continue;
      r += img[o]; g += img[o + 1]; b += img[o + 2]; n++;
    }
    return new THREE.Color().setRGB(r / n / 255, g / n / 255, b / n / 255, THREE.SRGBColorSpace);
  });
}

/** CanvasTexture'ı piksel sanatına ayarla (yakında keskin, uzakta yumuşak). */
export function pikselle<T extends THREE.Texture>(t: T, tekrar = true): T {
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestMipmapLinearFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  if (tekrar) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// ── YOL ─────────────────────────────────────────────────────────────────────
/**
 * Yol dokusu: 16×16, taş döşeme gibi okunan iri pikseller (asfalt gürültüsü
 * değil — gerçekçi asfalt "piksel dünyada" yabancı duruyordu). Renk vertex
 * yerine dokuda: yol tek malzeme, tema rengi buradan.
 */
export function yolDokusu(taban: string, koyu: string, acik: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = PX;
  const ctx = c.getContext("2d")!;
  const k = new Kalem(ctx, 0, 0, rngOf(77));
  k.doldur(taban);
  // iri, yuvarlatılmış döşeme taşları: 4 taş, aralarında ince derz
  for (const [x, y, w, h] of [[0, 0, 8, 8], [8, 0, 8, 8], [4, 8, 8, 8], [12, 8, 8, 8]] as const) {
    k.pah(x, y, w, h, acik, koyu);
  }
  k.dama(acik, 0, 0, PX, PX, 0.08);
  k.benek(koyu, 4, 1);
  return pikselle(new THREE.CanvasTexture(c));
}

/** Orta şerit: kesikli beyaz çizgi (16×32 — yarısı boş). */
export function seritDokusu(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 4; c.height = 16;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 4, 9);
  ctx.fillStyle = "#e8e8f0";
  ctx.fillRect(3, 0, 1, 9);
  const t = pikselle(new THREE.CanvasTexture(c));
  return t;
}

/**
 * Kerb blokları: sırayla dizilen renkli oyuncak bordür (her blok bir renk).
 * Doku dikeyde renk sayısı kadar karo — v = s / (2·BLOK·n) ile döşenir.
 */
export function kerbBlokDokusu(...renkler: string[]): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = PX; c.height = PX * renkler.length;
  const ctx = c.getContext("2d")!;
  renkler.forEach((r, i) => {
    const k = new Kalem(ctx, 0, i * PX, rngOf(5 + i));
    k.doldur(r);
    k.pah(0, 0, PX, PX, "rgba(255,255,255,0.45)", "rgba(0,0,0,0.18)");
  });
  // Kalem `p` 16'ya sarar; kerb karoları alt alta, bu yüzden her karo kendi
  // kalemiyle (oy = i·PX) çizilir ve sarma karo İÇİNDE kalır.
  return pikselle(new THREE.CanvasTexture(c));
}

/** Piksel MUZ (16×16, saydam zemin) — emoji yerine: dünyanın piksel yoğunluğunda. */
export function muzDokusu(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = PX;
  const ctx = c.getContext("2d")!;
  const p = (x: number, y: number, r: string) => { ctx.fillStyle = r; ctx.fillRect(x, y, 1, 1); };
  const govde: Array<[number, number]> = [[3, 4], [3, 5], [3, 6], [4, 7], [4, 8], [5, 9], [6, 10], [7, 11], [8, 11], [9, 12], [10, 12], [11, 12], [12, 11]];
  for (const [x, y] of govde) {
    p(x, y, "#ffd43b"); p(x + 1, y, "#ffe066"); p(x, y + 1, "#f2b705");
  }
  p(3, 3, "#7a5a1e"); p(3, 2, "#7a5a1e"); p(13, 11, "#7a5a1e");
  for (const [x, y] of [[5, 7], [6, 8], [7, 9], [8, 10]]) p(x, y, "#fff3b0");
  return pikselle(new THREE.CanvasTexture(c), false);
}

/** Kare kıvılcım (Minecraft parçacığı gibi, yuvarlak değil). */
export function kivilcimDokusu(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 8;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff6c8"; ctx.fillRect(1, 1, 6, 6);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(2, 2, 4, 4);
  return pikselle(new THREE.CanvasTexture(c), false);
}

/**
 * Zıplama rampası: turuncu-beyaz şerit + yukarı bakan ok. OYUN NESNESİ —
 * araştırma (Sesame): etkileşimli şeyler çevrede olmayan ayrılmış bir renkte.
 */
export function rampaDokusu(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = PX;
  const ctx = c.getContext("2d")!;
  const k = new Kalem(ctx, 0, 0, rngOf(41));
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) k.p(x, y, Math.floor((x + y) / 4) % 2 ? "#ff922b" : "#fff4e6");
  for (const [x, y] of [[7, 3], [8, 3], [6, 4], [9, 4], [5, 5], [10, 5], [7, 4], [8, 4], [7, 5], [8, 5], [7, 6], [8, 6], [7, 7], [8, 7], [7, 8], [8, 8]]) k.p(x, y, "#e8590c");
  return pikselle(new THREE.CanvasTexture(c));
}

// ── OYUN NESNELERİ ──────────────────────────────────────────────────────────
/** Altın (para): 16×16 piksel yıldızlı madeni para — iki yüzü de aynı. */
export function paraDokusu(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = PX;
  const ctx = c.getContext("2d")!;
  const k = new Kalem(ctx, 0, 0, rngOf(3));
  for (let x = 0; x < PX; x++) for (let y = 0; y < PX; y++) {
    const d = Math.hypot(x - 7.5, y - 7.5);
    if (d < 7.6) k.p(x, y, d > 6.4 ? "#d99a1e" : d > 5.4 ? "#f7c948" : "#ffd96a");
  }
  // yıldız
  for (const [x, y] of [[7, 3], [8, 3], [7, 4], [8, 4], [4, 6], [5, 6], [6, 6], [7, 6], [8, 6], [9, 6], [10, 6], [11, 6],
    [5, 7], [6, 7], [7, 7], [8, 7], [9, 7], [10, 7], [6, 8], [7, 8], [8, 8], [9, 8], [5, 9], [6, 9], [9, 9], [10, 9], [5, 10], [10, 10]]) {
    k.p(x, y, "#fff7d1");
  }
  // köşeler saydam
  for (let x = 0; x < PX; x++) for (let y = 0; y < PX; y++) if (Math.hypot(x - 7.5, y - 7.5) >= 7.6) k.sil(x, y);
  return pikselle(new THREE.CanvasTexture(c), false);
}

/** Yuvarlak, yumuşak kenarlı gölge lekesi (karakter altı — EoW figür gölgesi). */
export function golgeLekesi(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 31);
  g.addColorStop(0, "rgba(40,30,60,0.55)");
  g.addColorStop(0.6, "rgba(40,30,60,0.32)");
  g.addColorStop(1, "rgba(40,30,60,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * OYUNCU HALKASI (yerde, oyuncunun kartının çevresi): 40×40 piksel yeşil
 * halka + önde yön oku, beyaz dış hat. Dünyayla aynı piksel dili.
 * ⚠️ Havadaki "Sen" tabelası ve ok YÜKSEK kamerada (diorama) ÖNDEKİ arabanın
 * üstüne izdüşüyordu — ekran taramasında ok başka arabayı gösteriyordu.
 * Yerdeki halka hep oyuncunun ETRAFINDA görünür (parti oyunlarının oyuncu
 * halkası). Düzlem `rotateX(-π/2)` ile yatırılır: tuvalin ALT kenarı +Z
 * (aracın önü) olur, ok o yüzden aşağıyı gösterir.
 */
export function oyuncuHalkasiDokusu(): THREE.CanvasTexture {
  const N = 40, M = 19.5;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const ctx = c.getContext("2d")!;
  const yesil = "#22c55e", koyu = "#15803d", beyaz = "#ffffff";
  const boya = (x: number, y: number, renk: string) => { ctx.fillStyle = renk; ctx.fillRect(x, y, 1, 1); };
  // ok: ucu tuvalin altında (aracın önü), kanatları halkaya doğru
  const okMu = (x: number, y: number) => {
    const ileri = y - M, yan = Math.abs(x - M);
    return ileri >= 14 && ileri <= 19 && Math.abs(ileri - (19 - yan)) <= 1.2 && yan <= 5.5;
  };
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const d = Math.hypot(x - M, y - M);
      const halka = d >= 11 && d < 14;
      if (halka || okMu(x, y)) boya(x, y, halka && d >= 13 ? koyu : yesil);
    }
  }
  // beyaz dış hat: dolu piksele komşu boş pikseller
  const veri = ctx.getImageData(0, 0, N, N).data;
  const dolu = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N && veri[(y * N + x) * 4 + 3] > 0;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (dolu(x, y)) continue;
      if (dolu(x - 1, y) || dolu(x + 1, y) || dolu(x, y - 1) || dolu(x, y + 1)) boya(x, y, beyaz);
    }
  }
  return pikselle(new THREE.CanvasTexture(c), false);
}
