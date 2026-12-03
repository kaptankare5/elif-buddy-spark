// 🧱 KELİME YARIŞI — BLOK DİORAMA DÜNYASI (arazi, dekor, bölgeler, kemerler, gök).
//
// Kullanıcı isteği (Kasım 2026): *"Minecraft piksel tarzı ile Zelda: Echoes of
// Wisdom sanat tarzının birleşimi; yarışlar uzun, yollar Mario Kart World
// gibi büyük."* Araştırma ve kararlar: `docs/yaris-tasarim.md`. Özet:
//  · ARAZİ = yolun çevresindeki KORİDORDA, dünya eksenine hizalı blok
//    sütunları (1 blok = 2 birim = 16 piksel). Yol pürüzsüz bir şerit; blok
//    ızgarası onun altında ve çevresinde. Koridorun dış kenarı tabana inen
//    blok duvar: oyuncak masası gibi bir "diorama tablası".
//  · IŞIK PİŞİRİLİR: her yüzün tonu (üst 1.0 · yan 0.86/0.74 · alt 0.6) ×
//    köşe gölgesi (0fps kuralı) × biyom rengi → vertex rengi. Malzeme IŞIKSIZ,
//    gölge haritası YOK (mobilde en pahalı iş). Minecraft'ın sabit yüz tonu
//    ile EoW'un yumuşak köşe gölgesi aynı sayıda buluşuyor.
//  · TEK MALZEME, TEK DOKU DİZİSİ: arazi + dekor + yapı aynı
//    `DataArrayTexture`ı kullanır → parça başına TEK çizim çağrısı.
//  · AKIŞ (Slow Roads tarifi): parçalar kamera yaklaştıkça kurulur (karede
//    en fazla iki tane), uzaklaşınca bırakılır.
//  · ÜÇ BÖLGE (MKW'nin "iklim değişimi + bölge sınırında büyük yapı"
//    dersi): her pist turun üçte birinde başka bir yerden geçer — çayır →
//    köy → göl kıyısı gibi. Arazi geçişi yumuşak, sınırda yolun üstünden
//    geçen tema KEMERİ "yeni bir yere geldin" der.
// ⚠️ OYUN MANTIĞINA DOKUNMAZ: çarpışma yok; kapının görüş koridoruna
// (`inGateSight`) yola yakın dekor, kemer konmaz.
import * as THREE from "three";
import type { PistOrnek, PistTema } from "./_kartPist";
import { K, katmanDizisi, katmanOrtalamasi, katmanTuvali, pikselle, KATMAN_ADLARI, type KatmanAdi } from "./_kartDoku";
import { BUKUM, BUKUM_GLSL, bukumEkle } from "./_kartBukum";

/** 1 blok = 2 birim (kart ~1.8 blok uzunluğunda). */
export const BLOK = 2;
const N = 32;                       // parça kenarı (hücre)
const PARCA = N * BLOK;             // 64 birim
/** Yol kenarından sonraki düz omuz (birim) — kerb + çakıl bandı. */
export const OMUZ = 5;
/** Bölge sınırları (tur oranı). */
export const BOLGE_SINIR = [0, 0.34, 0.67] as const;
/** Bölgeler arası arazi geçişi (birim). */
const GECIS = 110;

// ── IŞIK SABİTLERİ (algısal; doğrusala çevrilerek çarpılır) ──────────────────
const ALG = (x: number) => Math.pow(x, 2.2);
const TON = { kd: ALG(0.86), bd: ALG(0.74), alt: ALG(0.6) };
/** Köşe gölgesi düzeyleri (0 = en kapalı). Kara olmasın: tavanlı. */
const AO = [ALG(0.62), ALG(0.76), ALG(0.89), 1];
/** Dekorun yere değen alt kenarı (diorama "temas gölgesi"). */
const TEMAS = ALG(0.72);
const AGAC_GOLGE = ALG(0.8);

// ── BİYOMLAR VE BÖLGELER ─────────────────────────────────────────────────────
type DekorTur = "agac" | "sonbahar" | "cam" | "karliCam" | "palmiye" | "kaktus" | "cali" | "kaya" | "cicek" | "ot"
  | "ev" | "mantar" | "lolipop" | "sekerKamis" | "pasta" | "kristal" | "kardanAdam" | "cit";
type IsaretTur = "yeldegirmeni" | "kale" | "mesa" | "piramit" | "rasathane" | "devKristal" | "zirve" | "fener"
  | "gemi" | "pastaKule" | "devAgac" | "mantarEv" | "adaKale" | "kardanDev" | "ada";
/** Bölge sınırındaki kemerin malzeme ailesi. */
type KemerTur = "tahta" | "kumtasi" | "kristal" | "buz" | "halat" | "seker" | "kutuk" | "gokkusagi";

interface Bolge {
  ad: string;
  /** İlerleme şeridindeki simge (okuma bilmeyen çocuk yeri resimden tanır). */
  simge: string;
  dekor: Array<[DekorTur, number]>;
  isaret: IsaretTur[];
  tepe?: number;
  duvar?: number;
  /** Gölet çukuru derinliği (birim): su seviyesinin altına inen yamalar. */
  cukur?: number;
  yogunluk?: number;
}

export interface Biyom {
  ust: KatmanAdi; yan: KatmanAdi; alt: KatmanAdi; derin: KatmanAdi; omuz: KatmanAdi;
  /** Çim tepesi boyası (gri doku bununla çarpılır). */
  cim: number;
  /** Yaprak boyaları (ağaç başına biri seçilir). */
  yaprak: number[];
  tepe: number; olcek: number;
  /** Vadi duvarı: yol kenarından `duvarBas` birim sonra birim başına yükselme. */
  duvar: number; duvarBas: number; tavan: number;
  /** Arazinin yol kenarından sonra uzandığı genişlik. */
  koridor: number;
  /** Su yüzeyi: en alçak yol noktasına göre (null = su yok). */
  su: number | null;
  /** Deniz: pistin güneyi (sahil). Uzak zemin suyun altında kalır → ada. */
  deniz?: boolean;
  zeminYok?: boolean;
  /** 1000 birim² başına dekor denemesi. */
  yogunluk: number;
  /** Malzeme çarpanı (gece mavimsi ve kısık). */
  isik: [number, number, number];
  bulut: number | null;
  /** Uzak zeminin rengi (çarpan). */
  uzak: number;
  kemer: KemerTur;
  bolgeler: [Bolge, Bolge, Bolge];
}

export const BIYOM: Record<PistTema, Biyom> = {
  bahce: {
    ust: "cim", yan: "cimYanYesil", alt: "toprak", derin: "tas", omuz: "cakil",
    cim: 0x8fd463, yaprak: [0x6cc657, 0x86d35f, 0x5fb85a, 0xa3dc6a],
    tepe: 10, olcek: 90, duvar: 0.3, duvarBas: 36, tavan: 18, koridor: 72, su: -3,
    yogunluk: 14, isik: [1, 1, 1], bulut: 0xffffff, uzak: 0x7cc65a, kemer: "tahta",
    bolgeler: [
      { ad: "Çiçek Çayırı", simge: "🌼", dekor: [["cicek", 9], ["ot", 7], ["agac", 3], ["cali", 2], ["kaya", 0.5]], isaret: ["yeldegirmeni"], tepe: 8 },
      { ad: "Köy", simge: "🏡", dekor: [["ev", 2.6], ["cit", 3], ["agac", 2], ["cicek", 3], ["cali", 2]], isaret: ["kale"], tepe: 4 },
      { ad: "Göl Kıyısı", simge: "💧", dekor: [["agac", 4], ["cali", 3], ["ot", 6], ["kaya", 1.5]], isaret: ["yeldegirmeni"], tepe: 11, cukur: 9 },
    ],
  },
  col: {
    ust: "kum", yan: "kumtasi", alt: "kumtasi", derin: "kumtasi", omuz: "cakil",
    cim: 0xffffff, yaprak: [0x7fcf6a, 0x8bd86e],
    tepe: 8, olcek: 70, duvar: 0.55, duvarBas: 28, tavan: 30, koridor: 70, su: -2,
    yogunluk: 8, isik: [1, 1, 1], bulut: 0xfff4e6, uzak: 0xe9c789, kemer: "kumtasi",
    bolgeler: [
      { ad: "Kum Tepeleri", simge: "🏜️", dekor: [["kaktus", 4], ["kaya", 2], ["ot", 2]], isaret: ["piramit"], tepe: 11, duvar: 0.3 },
      { ad: "Kanyon", simge: "🪨", dekor: [["kaktus", 2], ["kaya", 4]], isaret: ["mesa"], tepe: 6, duvar: 0.85 },
      { ad: "Vaha", simge: "🌴", dekor: [["palmiye", 5], ["ot", 3], ["kaktus", 1]], isaret: ["mesa"], tepe: 7, cukur: 8 },
    ],
  },
  gece: {
    ust: "cim", yan: "cimYanGece", alt: "toprak", derin: "tas", omuz: "cakil",
    cim: 0x6c79da, yaprak: [0x5866c9, 0x7a68dd, 0x4f86c9],
    tepe: 12, olcek: 80, duvar: 0.32, duvarBas: 34, tavan: 20, koridor: 70, su: -4,
    yogunluk: 11, isik: [0.7, 0.74, 1], bulut: null, uzak: 0x4d58a8, kemer: "kristal",
    bolgeler: [
      { ad: "Kristal Bahçesi", simge: "💎", dekor: [["kristal", 4], ["cicek", 3], ["ot", 3]], isaret: ["devKristal"] },
      { ad: "Mantar Vadisi", simge: "🍄", dekor: [["mantar", 4], ["agac", 2], ["ot", 2]], isaret: ["rasathane"], tepe: 8 },
      { ad: "Yıldız Tepesi", simge: "⭐", dekor: [["agac", 3], ["kristal", 1.5], ["kaya", 2]], isaret: ["devKristal"], tepe: 16 },
    ],
  },
  kar: {
    ust: "kar", yan: "cimYanKar", alt: "toprak", derin: "tas", omuz: "cakil",
    cim: 0xffffff, yaprak: [0x3f9f7f, 0x46a888],
    tepe: 14, olcek: 85, duvar: 0.42, duvarBas: 32, tavan: 34, koridor: 72, su: null,
    yogunluk: 12, isik: [1, 1, 1], bulut: 0xf1f5ff, uzak: 0xeef4fc, kemer: "buz",
    bolgeler: [
      { ad: "Çam Ormanı", simge: "🌲", dekor: [["karliCam", 7], ["kaya", 1]], isaret: ["zirve"] },
      { ad: "Kardan Köy", simge: "⛄", dekor: [["kardanAdam", 2], ["ev", 1.4], ["karliCam", 3]], isaret: ["kardanDev"], tepe: 8 },
      { ad: "Zirve", simge: "🏔️", dekor: [["kaya", 3], ["karliCam", 2]], isaret: ["zirve"], tepe: 20, duvar: 0.55 },
    ],
  },
  sahil: {
    ust: "kum", yan: "kum", alt: "kum", derin: "kumtasi", omuz: "kum",
    cim: 0xffffff, yaprak: [0x5cc46a, 0x6fd16f],
    tepe: 7, olcek: 80, duvar: 0.2, duvarBas: 38, tavan: 12, koridor: 70, su: -2.5, deniz: true,
    yogunluk: 8, isik: [1, 1, 1], bulut: 0xffffff, uzak: 0xf3dfa8, kemer: "halat",
    bolgeler: [
      { ad: "Kumsal", simge: "🏖️", dekor: [["palmiye", 5], ["ot", 2], ["kaya", 1]], isaret: ["gemi"] },
      { ad: "Liman", simge: "⚓", dekor: [["ev", 2.4], ["cit", 2], ["palmiye", 2]], isaret: ["fener"], tepe: 4 },
      { ad: "Kayalık", simge: "🪨", dekor: [["kaya", 4], ["cali", 2], ["palmiye", 1]], isaret: ["fener"], duvar: 0.45, tepe: 10 },
    ],
  },
  seker: {
    ust: "cim", yan: "cimYanPembe", alt: "cikolata", derin: "cikolata", omuz: "krema",
    cim: 0xffc6e3, yaprak: [0xff9ccf, 0xb79cff, 0x9be8d0],
    tepe: 9, olcek: 75, duvar: 0.3, duvarBas: 34, tavan: 18, koridor: 70, su: null,
    yogunluk: 11, isik: [1, 1, 1], bulut: 0xffe4f2, uzak: 0xf7b5d6, kemer: "seker",
    bolgeler: [
      { ad: "Lolipop Bahçesi", simge: "🍭", dekor: [["lolipop", 5], ["cicek", 3], ["cali", 2]], isaret: ["pastaKule"] },
      { ad: "Pasta Tepeleri", simge: "🎂", dekor: [["pasta", 3], ["sekerKamis", 3], ["cali", 1]], isaret: ["kale"], tepe: 13 },
      { ad: "Şeker Kamışı Ormanı", simge: "🍬", dekor: [["sekerKamis", 4], ["lolipop", 2], ["cali", 2]], isaret: ["pastaKule"] },
    ],
  },
  orman: {
    ust: "cim", yan: "cimYanTuruncu", alt: "toprak", derin: "tas", omuz: "cakil",
    cim: 0xe0ac58, yaprak: [0xf2a541, 0xe86a3e, 0xf5c542, 0xd9552f],
    tepe: 12, olcek: 85, duvar: 0.35, duvarBas: 32, tavan: 22, koridor: 72, su: -4,
    yogunluk: 15, isik: [1, 1, 1], bulut: 0xffffff, uzak: 0xcf9a52, kemer: "kutuk",
    bolgeler: [
      { ad: "Sonbahar Ormanı", simge: "🍂", dekor: [["sonbahar", 8], ["cali", 2]], isaret: ["devAgac"] },
      { ad: "Mantar Köyü", simge: "🍄", dekor: [["mantar", 4], ["ev", 1], ["sonbahar", 3]], isaret: ["mantarEv"], tepe: 7 },
      { ad: "Dere Kıyısı", simge: "🦆", dekor: [["sonbahar", 4], ["kaya", 2], ["ot", 3]], isaret: ["devAgac"], cukur: 9 },
    ],
  },
  gokkusagi: {
    ust: "cim", yan: "cimYanGece", alt: "toprak", derin: "tas", omuz: "cakil",
    cim: 0x9f8cff, yaprak: [0xf783ac, 0x74c0fc, 0xffd43b, 0x69db7c],
    tepe: 0, olcek: 80, duvar: 0, duvarBas: 0, tavan: 0, koridor: 0, su: null, zeminYok: true,
    yogunluk: 0, isik: [0.92, 0.92, 0.98], bulut: 0xf3d9ff, uzak: 0x000000, kemer: "gokkusagi",
    bolgeler: [
      { ad: "Bulut Adaları", simge: "☁️", dekor: [], isaret: ["ada", "ada", "adaKale"] },
      { ad: "Kristal Adaları", simge: "💎", dekor: [], isaret: ["devKristal", "ada", "ada"] },
      { ad: "Gökkuşağı Köprüsü", simge: "🌈", dekor: [], isaret: ["adaKale", "ada", "ada"] },
    ],
  },
};

/** Tur içi s → bölge indeksi. */
export function bolgeIndeksi(s: number, TRACK_LEN: number): 0 | 1 | 2 {
  const f = (((s % TRACK_LEN) + TRACK_LEN) % TRACK_LEN) / TRACK_LEN;
  return f < BOLGE_SINIR[1] ? 0 : f < BOLGE_SINIR[2] ? 1 : 2;
}

// ── GÜRÜLTÜ ─────────────────────────────────────────────────────────────────
function karma2(x: number, z: number, t: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(t | 0, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function gurultu(x: number, z: number, t: number): number {
  const xi = Math.floor(x), zi = Math.floor(z);
  const xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = karma2(xi, zi, t), b = karma2(xi + 1, zi, t), c = karma2(xi, zi + 1, t), d = karma2(xi + 1, zi + 1, t);
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}
function fbm(x: number, z: number, t: number): number {
  return gurultu(x, z, t) * 0.6 + gurultu(x * 2.1, z * 2.1, t + 7) * 0.28 + gurultu(x * 4.3, z * 4.3, t + 13) * 0.12;
}
const yumusak = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Tohumlu sıradan rastgele. */
function rng(tohum: number) {
  let a = (tohum * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── YOL İNDEKSİ (en yakın yol noktası) ─────────────────────────────────────
const KOVA = 32;
class YolIndeks {
  private kovalar = new Map<number, number[]>();
  constructor(private o: PistOrnek, private adim = 4) {
    const n = o.pts.length - 1;
    for (let i = 0; i < n; i += adim) {
      const p = o.pts[i];
      const k = this.anahtar(Math.floor(p.x / KOVA), Math.floor(p.z / KOVA));
      const l = this.kovalar.get(k);
      if (l) l.push(i); else this.kovalar.set(k, [i]);
    }
  }
  private anahtar(i: number, j: number) { return (i + 4096) * 8192 + (j + 4096); }
  /** (x,z) çevresinde r yarıçapındaki KABA örnekler. */
  yakinlar(x: number, z: number, r: number): number[] {
    const out: number[] = [];
    const i0 = Math.floor((x - r) / KOVA), i1 = Math.floor((x + r) / KOVA);
    const j0 = Math.floor((z - r) / KOVA), j1 = Math.floor((z + r) / KOVA);
    const r2 = r * r;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const l = this.kovalar.get(this.anahtar(i, j));
      if (!l) continue;
      for (const k of l) { const p = this.o.pts[k]; const dx = p.x - x, dz = p.z - z; if (dx * dx + dz * dz <= r2) out.push(k); }
    }
    return out;
  }
  /** Adaylar arasından en yakını bulup ince örneklerle inceltir. */
  enYakin(x: number, z: number, aday: number[], out: { d: number; i: number }) {
    const pts = this.o.pts;
    let best = Infinity, bi = -1;
    for (const k of aday) { const p = pts[k]; const dx = p.x - x, dz = p.z - z; const d = dx * dx + dz * dz; if (d < best) { best = d; bi = k; } }
    if (bi < 0) { out.d = Infinity; out.i = -1; return out; }
    const n = pts.length - 1;
    const kaba = bi;
    for (let o = -this.adim; o <= this.adim; o++) {
      const k = ((kaba + o) % n + n) % n;
      const p = pts[k]; const dx = p.x - x, dz = p.z - z; const d = dx * dx + dz * dz;
      if (d < best) { best = d; bi = k; }
    }
    out.d = Math.sqrt(best); out.i = bi;
    return out;
  }
}

// ── GEOMETRİ YAPICI ─────────────────────────────────────────────────────────
const BEYAZ = new THREE.Color(1, 1, 1);
type KutuSecenek = { altYok?: boolean; temas?: boolean; isik?: number; alt?: KatmanAdi; on?: KatmanAdi };
class Yapici {
  pos: number[] = []; uv: number[] = []; kat: number[] = []; renk: number[] = []; idx: number[] = [];
  n = 0;
  constructor(public ox = 0, public oy = 0, public oz = 0) {}
  /**
   * Dörtgen: a=alt, b=üst (aynı u), c=üst, d=alt; dışarıdan bakınca saat
   * yönünün TERSİ. `r/g/b` biyom rengi, `t0..t3` köşe başına ton.
   */
  dort(
    ax: number, ay: number, az: number, bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number, dx: number, dy: number, dz: number,
    u0: number, v0: number, u1: number, v1: number, katman: number,
    r: number, g: number, b: number, t0: number, t1: number, t2: number, t3: number,
  ) {
    const { pos, uv, kat, renk, idx, ox, oy, oz } = this;
    pos.push(ax - ox, ay - oy, az - oz, bx - ox, by - oy, bz - oz, cx - ox, cy - oy, cz - oz, dx - ox, dy - oy, dz - oz);
    uv.push(u0, v0, u0, v1, u1, v1, u1, v0);
    kat.push(katman, katman, katman, katman);
    const ek = (t: number) => {
      renk.push(Math.min(255, Math.round(r * t * 255)), Math.min(255, Math.round(g * t * 255)), Math.min(255, Math.round(b * t * 255)));
    };
    ek(t0); ek(t1); ek(t2); ek(t3);
    const n = this.n;
    // 0fps: köşe gölgesi anizotropisi — köşegen karanlık köşeleri birleştirmesin.
    if (t0 + t2 < t1 + t3) idx.push(n + 1, n + 2, n + 3, n + 1, n + 3, n);
    else idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    this.n += 4;
  }
  /** Eksen hizalı kutu: dünya koordinatlı UV (dokular blok ızgarasına oturur). */
  kutu(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number,
    yan: KatmanAdi, ust: KatmanAdi, renk: THREE.Color = BEYAZ, o: KutuSecenek = {}) {
    const { r, g, b } = renk;
    const k = o.isik ?? 1;
    const tb = o.temas ? TEMAS : 1;
    const B = BLOK;
    const Y = K[yan], U = K[ust], A = K[o.alt ?? yan], O = K[o.on ?? yan];
    this.dort(x0, y1, z0, x0, y1, z1, x1, y1, z1, x1, y1, z0, x0 / B, z0 / B, x1 / B, z1 / B, U, r, g, b, k, k, k, k);
    const kd = TON.kd * k, bd = TON.bd * k;
    this.dort(x1, y0, z0, x1, y1, z0, x1, y1, z1, x1, y0, z1, -z0 / B, y0 / B, -z1 / B, y1 / B, Y, r, g, b, kd * tb, kd, kd, kd * tb);
    this.dort(x0, y0, z1, x0, y1, z1, x0, y1, z0, x0, y0, z0, z1 / B, y0 / B, z0 / B, y1 / B, Y, r, g, b, kd * tb, kd, kd, kd * tb);
    // ±Z: a=alt, b=üst AYNI u'da (dort'un UV düzeni) — yoksa doku 90° döner
    // ve çim dudağı bloğun yanında dikey şerit olur.
    this.dort(x1, y0, z1, x1, y1, z1, x0, y1, z1, x0, y0, z1, x1 / B, y0 / B, x0 / B, y1 / B, O, r, g, b, bd * tb, bd, bd, bd * tb);
    this.dort(x0, y0, z0, x0, y1, z0, x1, y1, z0, x1, y0, z0, -x0 / B, y0 / B, -x1 / B, y1 / B, Y, r, g, b, bd * tb, bd, bd, bd * tb);
    if (!o.altYok) {
      const al = TON.alt * k;
      this.dort(x1, y0, z0, x1, y0, z1, x0, y0, z1, x0, y0, z0, x1 / B, z0 / B, x0 / B, z1 / B, A, r, g, b, al, al, al, al);
    }
  }
  /** Merkez + boyutla kutu (dekor kolaylığı). */
  k(cx: number, y0: number, cz: number, w: number, h: number, d: number, yan: KatmanAdi, ust: KatmanAdi = yan,
    renk: THREE.Color = BEYAZ, o: KutuSecenek = {}) {
    this.kutu(cx - w / 2, y0, cz - d / 2, cx + w / 2, y0 + h, cz + d / 2, yan, ust, renk, o);
  }
  /** Çapraz düzlem (çiçek, ot): iki dikey kesik dörtgen, iki yüzlü. */
  capraz(x: number, y: number, z: number, boy: number, katman: KatmanAdi, renk: THREE.Color) {
    const h = boy * 0.5;
    const { r, g, b } = renk;
    const L = K[katman];
    for (const [ax, az, bx, bz] of [[-h, -h, h, h], [-h, h, h, -h]]) {
      this.dort(x + ax, y, z + az, x + ax, y + boy, z + az, x + bx, y + boy, z + bz, x + bx, y, z + bz, 0, 0, 1, 1, L, r, g, b, TEMAS, 1, 1, TEMAS);
      this.dort(x + bx, y, z + bz, x + bx, y + boy, z + bz, x + ax, y + boy, z + az, x + ax, y, z + az, 1, 0, 0, 1, L, r, g, b, TEMAS, 1, 1, TEMAS);
    }
  }
  geometri(): THREE.BufferGeometry | null {
    if (this.n === 0) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("katman", new THREE.BufferAttribute(new Uint8Array(this.kat), 1));
    g.setAttribute("renk", new THREE.BufferAttribute(new Uint8Array(this.renk), 3, true));
    g.setIndex(this.n > 65000 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    // GPU'ya gidince JS kopyasını bırak (akışta parçalar birikiyordu).
    for (const ad of ["position", "uv", "katman", "renk"]) {
      const a = g.getAttribute(ad) as THREE.BufferAttribute;
      a.onUpload(function (this: THREE.BufferAttribute) { (this as unknown as { array: unknown }).array = null; });
    }
    return g;
  }
}

// ── MALZEMELER ───────────────────────────────────────────────────────────────
export interface BlokSecenek {
  /** WebGL2 yoksa doku dizisi derlenmez: katmanın ORTALAMA rengiyle düz boya. */
  webgl2: boolean;
  /**
   * Kendi sisi (uzak yapı, bulut): sahnenin sisi parçaların akış kenarını
   * gizlemek için kısa; dev yapılar ondan daha uzaktan görünmeli (MKW: "yön
   * okla değil uzaktaki yapıyla bulunur").
   */
  sis?: { renk: THREE.Color; yakin: number; uzak: number };
}

/**
 * Işıksız blok malzemesi: doku dizisi × vertex rengi (pişmiş ışık) × biyom
 * çarpanı + sis + dünya bükülmesi. `discard`: kesik katmanlar (çiçek/ot).
 */
export function blokMalzemesi(dizi: THREE.DataArrayTexture | null, carpan: THREE.Color, o: BlokSecenek): THREE.ShaderMaterial {
  const tanim: Record<string, string> = {};
  if (!o.webgl2) tanim.DUZ_RENK = "";
  if (o.sis) tanim.OZEL_SIS = "";
  const m = new THREE.ShaderMaterial({
    defines: tanim,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      carpan: { value: new THREE.Color(1, 1, 1) },
      sisYakin: { value: 0 }, sisUzak: { value: 1 },
    }]),
    vertexShader: /* glsl */ `
      attribute float katman;
      attribute vec3 renk;
      uniform float bukum;
      varying vec2 vUv;
      varying float vKat;
      varying vec3 vRenk;
      #ifdef DUZ_RENK
        uniform vec3 katRenk[${KATMAN_ADLARI.length}];
      #endif
      #ifdef OZEL_SIS
        varying float vDerin;
      #endif
      #include <fog_pars_vertex>
      void main() {
        vUv = uv; vKat = katman; vRenk = renk;
        #ifdef DUZ_RENK
          vRenk *= katRenk[int(katman + 0.5)];
        #endif
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        ${BUKUM_GLSL}
        gl_Position = projectionMatrix * mvPosition;
        #ifdef OZEL_SIS
          vDerin = -mvPosition.z;
        #endif
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 carpan;
      varying vec2 vUv;
      varying float vKat;
      varying vec3 vRenk;
      #ifndef DUZ_RENK
        uniform sampler2DArray harita;
      #endif
      #ifdef OZEL_SIS
        uniform float sisYakin;
        uniform float sisUzak;
        uniform vec3 sisRenk;
        varying float vDerin;
      #endif
      #include <fog_pars_fragment>
      void main() {
        #ifdef DUZ_RENK
          gl_FragColor = vec4(vRenk * carpan, 1.0);
        #else
          vec4 t = texture(harita, vec3(vUv, floor(vKat + 0.5)));
          if (t.a < 0.5) discard;
          gl_FragColor = vec4(t.rgb * vRenk * carpan, 1.0);
        #endif
        #include <colorspace_fragment>
        #ifdef OZEL_SIS
          gl_FragColor.rgb = mix(gl_FragColor.rgb, sisRenk, smoothstep(sisYakin, sisUzak, vDerin));
        #else
          #include <fog_fragment>
        #endif
      }`,
    fog: !o.sis,
  });
  // ⚠️ `UniformsUtils.merge` doku/renkleri KLONLAR — paylaşılanlar sonradan atanır.
  m.uniforms.bukum = BUKUM;
  (m.uniforms.carpan.value as THREE.Color).copy(carpan);
  if (dizi && o.webgl2) m.uniforms.harita = { value: dizi };
  if (!o.webgl2) m.uniforms.katRenk = { value: katmanOrtalamasi() };
  if (o.sis) {
    m.uniforms.sisRenk = { value: o.sis.renk };
    m.uniforms.sisYakin.value = o.sis.yakin;
    m.uniforms.sisUzak.value = o.sis.uzak;
  }
  return m;
}

// ── DÜNYA ───────────────────────────────────────────────────────────────────
export interface DunyaBaglam {
  tema: PistTema;
  scene: THREE.Scene;
  keep: <T extends { dispose(): void }>(x: T) => T;
  ornek: PistOrnek;
  ROAD_HALF: number;
  /** Soru kapılarının yeri — bölge kemeri onların yaklaşımına konmaz. */
  gateSs: number[];
  inGateSight: (s: number) => boolean;
  /** Düşük kalite: daha dar koridor, daha az dekor, daha kısa görüş. */
  dusuk: boolean;
  webgl2: boolean;
}

export interface Dunya {
  /** Kameranın çevresindeki parçaları kurar/bırakır, bulutları kaydırır. */
  guncelle: (dt: number, kamera: THREE.Camera) => void;
  /** Görüş uzaklığı (sis bitişi). */
  gorus: number;
  /** Ölçüm: kurulu parça sayısı. */
  parcaSayisi: () => number;
  /** Başlangıç kemerinin geri sayım lambaları: 3,2,1 kırmızı yanar; 0 yeşil. */
  lambalar: (sayi: number | null) => void;
  /** Bölge adları ve simgeleri (ilerleme şeridi için). */
  bolgeler: Array<{ ad: string; simge: string; bas: number }>;
  /**
   * Oyunun kendi blok nesneleri (kapı çerçevesi) için: dünyayla AYNI malzeme
   * ve piksel yoğunluğu. Kutular yerel koordinatta, `y` tabandır.
   */
  kutuMesh: (kutular: KutuTanim[]) => THREE.Mesh;
}

export interface KutuTanim { x: number; y: number; z: number; w: number; h: number; d: number; yan: KatmanAdi; ust?: KatmanAdi; renk?: number }

interface Parca { cx: number; cz: number; mx: number; mz: number; mesh: THREE.Mesh | null; su: THREE.Mesh | null; kuruldu: boolean }

export function dunyaKur(b: DunyaBaglam): Dunya {
  const { tema, scene, keep, ornek, ROAD_HALF, inGateSight, dusuk, gateSs } = b;
  const bi = BIYOM[tema];
  const { pts, normals, tangents, SEG, TRACK_LEN, wrapS } = ornek;
  const NS = pts.length - 1;

  // pistin sınırları
  let minY = Infinity, maxY = -Infinity;
  const kutu = new THREE.Box3();
  for (const p of pts) { minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); kutu.expandByPoint(p); }
  const merkez = kutu.getCenter(new THREE.Vector3());
  const suY = bi.su !== null ? minY + bi.su : -Infinity;
  /** Uzak zemin ve diorama tablasının alt kenarı. */
  const tabanY = bi.deniz ? suY - 3 : Math.min(minY - 6, bi.su !== null ? suY - 1.5 : Infinity);
  const tohum = tema.length * 101 + Math.round(merkez.x);

  const dizi = b.webgl2 ? keep(katmanDizisi()) : null;
  const carpan = new THREE.Color().setRGB(...bi.isik);
  const mat = keep(blokMalzemesi(dizi, carpan, { webgl2: b.webgl2 }));
  const sisRengi = (scene.fog as THREE.Fog | null)?.color ?? new THREE.Color(0xffffff);
  const uzakMat = keep(blokMalzemesi(dizi, carpan, { webgl2: b.webgl2, sis: { renk: sisRengi, yakin: 420, uzak: 1250 } }));

  const koridor = bi.koridor * (dusuk ? 0.8 : 1);
  const DMAX = ROAD_HALF + koridor;
  const indeks = new YolIndeks(ornek);
  const yakinOut = { d: 0, i: 0 };

  // ── bölge parametreleri (s'e göre, sınırda yumuşak geçiş) ──
  const sinirS = BOLGE_SINIR.map((f) => f * TRACK_LEN);
  const bolgeParam = (s: number, ad: "tepe" | "duvar" | "cukur", varsayilan: number): number => {
    const w = wrapS(s);
    const i = bolgeIndeksi(w, TRACK_LEN);
    const deger = (j: number) => bi.bolgeler[j][ad] ?? varsayilan;
    const bu = deger(i);
    // en yakın sınır ve öbür yanındaki bölge
    const sonrakiS = i < 2 ? sinirS[i + 1] : TRACK_LEN;
    const oncekiS = sinirS[i];
    const dIleri = sonrakiS - w, dGeri = w - oncekiS;
    if (dIleri < GECIS) {
      const t = 0.5 - 0.5 * (dIleri / GECIS);
      return bu + (deger((i + 1) % 3) - bu) * t;
    }
    if (dGeri < GECIS) {
      const t = 0.5 - 0.5 * (dGeri / GECIS);
      return bu + (deger((i + 2) % 3) - bu) * t;
    }
    return bu;
  };

  // deniz çizgisi (sahil): pistin en güney noktası + pay
  const denizZ = kutu.max.z + ROAD_HALF + 22;

  /** Hücre yüksekliği. */
  const hucre = (x: number, z: number, d: number, i: number) => {
    const yolY = pts[i].y;
    const e = d - ROAD_HALF;
    if (e < OMUZ) return { h: yolY - 0.08, e };
    const s = i * SEG;
    const tepe = bolgeParam(s, "tepe", bi.tepe);
    const duvar = bolgeParam(s, "duvar", bi.duvar);
    const cukur = bolgeParam(s, "cukur", 0);
    let dogal = tepe * (fbm(x / bi.olcek, z / bi.olcek, tohum) - 0.38) * 2.2;
    dogal += duvar * Math.max(0, e - bi.duvarBas);
    if (tema === "col") {
      const n = fbm(x / 60, z / 60, tohum + 3);
      if (n > 0.6 && e > 24) dogal = Math.max(dogal, 12 + (n - 0.6) * 60 * Math.min(1, duvar / 0.55));
    }
    dogal = Math.min(dogal, bi.tavan);
    // gölet: alçak gürültü yamaları su seviyesinin altına iner
    if (cukur > 0 && e > 14) dogal -= cukur * yumusak(0.52, 0.72, gurultu(x / 70, z / 70, tohum + 21));
    if (bi.deniz && z > denizZ - 30) dogal -= (z - (denizZ - 30)) * 0.45;
    const t = yumusak(OMUZ, OMUZ + 24, e);
    let h = yolY - 0.08 + t * dogal;
    if (t > 0.12) h = Math.round(h / BLOK) * BLOK;
    return { h, e };
  };

  // ── dekor modelleri ──
  const yaprakRengi = (r: () => number) => new THREE.Color(bi.yaprak[Math.floor(r() * bi.yaprak.length)]);

  /** Dekor modeli: Yapici'ya kutular ekler. */
  const dekorKur = (Y: Yapici, tur: DekorTur, x: number, y: number, z: number, r: () => number) => {
    const B = BLOK;
    switch (tur) {
      case "agac":
      case "sonbahar": {
        const buyuk = tur === "sonbahar" ? 1.3 : 1;   // yalnız boy; en ızgarada kalır
        const govde = (2 + Math.floor(r() * 2)) * B;
        Y.k(x, y, z, B, govde + B, B, "kabuk", "kutukUst", BEYAZ, { altYok: true, temas: true });
        const t = yaprakRengi(r);
        const w = 3 * B, ty = y + govde;
        Y.k(x, ty, z, w, 2.5 * B * buyuk, w, "yaprak", "yaprak", t);
        Y.k(x, ty + 2.5 * B * buyuk, z, w - 2 * B, B, w - 2 * B, "yaprak", "yaprak", t);
        if (tur === "sonbahar") Y.k(x, ty + B, z, w + 2 * B, B * 1.4, w - 2 * B, "yaprak", "yaprak", t);
        if (r() < 0.4) Y.k(x + (r() < 0.5 ? -1 : 1) * w * 0.5, ty + B * 0.5, z, B, B * 1.5, B * 1.5, "yaprak", "yaprak", t);
        return;
      }
      case "cam":
      case "karliCam": {
        const t = yaprakRengi(r);
        const kar = tur === "karliCam";
        Y.k(x, y, z, B * 0.8, 2 * B, B * 0.8, "kabuk", "kutukUst", BEYAZ, { altYok: true, temas: true });
        let yy = y + 1.5 * B, w = 4 * B;
        for (let k = 0; k < 3; k++) {
          Y.k(x, yy, z, w, 1.5 * B, w, "yaprak", kar ? "kar" : "yaprak", t);
          if (kar) Y.k(x, yy + 1.5 * B, z, w - B, 0.3, w - B, "kar", "kar");
          yy += 1.5 * B; w -= 1.2 * B;
        }
        Y.k(x, yy, z, B * 0.8, B, B * 0.8, kar ? "kar" : "yaprak", kar ? "kar" : "yaprak", kar ? BEYAZ : t);
        return;
      }
      case "palmiye": {
        // eğik gövde: basamaklı kutular
        const yon = r() < 0.5 ? -1 : 1;
        let px = x, py = y;
        for (let k = 0; k < 5; k++) {
          Y.k(px, py, z, 1.2, 1.7, 1.2, "kabuk", "kabuk", BEYAZ, { altYok: k > 0, temas: k === 0 });
          py += 1.7; if (k % 2) px += yon * 0.5;
        }
        const t = yaprakRengi(r);
        Y.k(px, py, z, 2, 1, 2, "yaprak", "yaprak", t);
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          Y.k(px + dx * 2.6, py + 0.2, z + dz * 2.6, dx ? 3.4 : 1.2, 0.7, dz ? 3.4 : 1.2, "yaprak", "yaprak", t);
          Y.k(px + dx * 4.6, py - 0.6, z + dz * 4.6, dx ? 1.4 : 1.1, 0.7, dz ? 1.4 : 1.1, "yaprak", "yaprak", t);
        }
        return;
      }
      case "kaktus": {
        const h = (2.5 + r() * 2) * B;
        Y.k(x, y, z, 1.4, h, 1.4, "kaktus", "kaktusUst", BEYAZ, { altYok: true, temas: true });
        const kol = (sx: number, ky: number, kh: number) => {
          Y.k(x + sx * 1.3, y + ky, z, 1.2, 1, 1, "kaktus", "kaktus");
          Y.k(x + sx * 2.0, y + ky, z, 1, kh, 1, "kaktus", "kaktusUst");
        };
        if (r() < 0.8) kol(1, h * 0.45, 2.6);
        if (r() < 0.6) kol(-1, h * 0.3, 2.2);
        return;
      }
      case "cali": {
        const t = yaprakRengi(r);
        Y.k(x, y, z, 1.6 * B, 1.1 * B, 1.6 * B, "yaprak", "yaprak", t, { altYok: true, temas: true });
        Y.k(x, y + 1.1 * B, z, B, 0.5 * B, B, "yaprak", "yaprak", t);
        return;
      }
      case "kaya": {
        const w = (1 + Math.floor(r() * 2)) * B;
        Y.k(x, y, z, w, w * 0.8, w, "tas", "tas", BEYAZ, { altYok: true, temas: true });
        if (r() < 0.5) Y.k(x + w * 0.5, y, z + w * 0.3, B, B * 0.6, B, "tas", "tas", BEYAZ, { altYok: true, temas: true });
        return;
      }
      case "cicek": {
        const turler: KatmanAdi[] = tema === "gece" ? ["cicekMavi"] : ["cicekKirmizi", "cicekSari", "cicekMavi"];
        const n = 2 + Math.floor(r() * 3);
        for (let k = 0; k < n; k++) Y.capraz(x + (r() - 0.5) * 3, y, z + (r() - 0.5) * 3, 1.5, turler[Math.floor(r() * turler.length)], BEYAZ);
        return;
      }
      case "ot": {
        const t = new THREE.Color(bi.cim === 0xffffff ? 0x9ccc65 : bi.cim);
        const n = 2 + Math.floor(r() * 3);
        for (let k = 0; k < n; k++) Y.capraz(x + (r() - 0.5) * 3, y, z + (r() - 0.5) * 3, 1.4 + r() * 0.8, "ot", t);
        return;
      }
      case "ev": {
        const w = 6, d = 6, h = 5;
        const kar = tema === "kar";
        Y.k(x, y, z, w, h, d, "duvar", "duvar", BEYAZ, { altYok: true, temas: true, on: "kapi" });
        Y.k(x - w / 2 - 0.05, y + 1.6, z, 0.1, 2, 2, "pencere", "pencere");
        Y.k(x + w / 2 + 0.05, y + 1.6, z, 0.1, 2, 2, "pencere", "pencere");
        const cati: KatmanAdi = tema === "sahil" ? "kiremitMavi" : "kiremit";
        Y.k(x, y + h, z, w + 1, 1.5, d + 1, cati, kar ? "kar" : cati);
        Y.k(x, y + h + 1.5, z, w - 1, 1.5, d - 1, cati, kar ? "kar" : cati);
        Y.k(x, y + h + 3, z, w - 3, 1, d - 3, cati, kar ? "kar" : cati);
        Y.k(x + 1.8, y + h + 1.5, z - 1.4, 1, 3, 1, "tugla", "tugla");
        return;
      }
      case "mantar": {
        const h = 3 + r() * 3;
        Y.k(x, y, z, 1.6, h, 1.6, "mantarSap", "mantarSap", BEYAZ, { altYok: true, temas: true });
        Y.k(x, y + h, z, 5, 1.6, 5, "mantarKirmizi", "mantarKirmizi");
        Y.k(x, y + h + 1.6, z, 3, 0.8, 3, "mantarKirmizi", "mantarKirmizi");
        return;
      }
      case "lolipop": {
        const h = 4 + r() * 3;
        Y.k(x, y, z, 0.6, h, 0.6, "krema", "krema", BEYAZ, { altYok: true, temas: true });
        const t = yaprakRengi(r);
        Y.k(x, y + h, z, 3.6, 3.6, 1.2, "sekerCizgi", "sekerPembe", t.lerp(BEYAZ, 0.6));
        return;
      }
      case "sekerKamis": {
        Y.k(x, y, z, 1, 6, 1, "sekerCizgi", "sekerCizgi", BEYAZ, { altYok: true, temas: true });
        Y.k(x + 1, y + 6, z, 3, 1, 1, "sekerCizgi", "sekerCizgi");
        Y.k(x + 2, y + 4.6, z, 1, 1.4, 1, "sekerCizgi", "sekerCizgi");
        return;
      }
      case "pasta": {
        Y.k(x, y, z, 6, 2.4, 6, "sekerPembe", "krema", BEYAZ, { altYok: true, temas: true });
        Y.k(x, y + 2.4, z, 4, 2, 4, "nane", "krema");
        Y.k(x, y + 4.4, z, 2, 1.4, 2, "sekerPembe", "krema");
        Y.k(x, y + 5.8, z, 0.8, 0.8, 0.8, "mantarKirmizi", "mantarKirmizi");
        return;
      }
      case "kristal": {
        for (let k = 0; k < 3; k++) {
          const h = 3 + r() * 5;
          Y.k(x + (r() - 0.5) * 3, y, z + (r() - 0.5) * 3, 1.1, h, 1.1, "kristal", "kristal", BEYAZ, { altYok: true });
        }
        return;
      }
      case "kardanAdam": {
        Y.k(x, y, z, 3, 3, 3, "kar", "kar", BEYAZ, { altYok: true, temas: true });
        Y.k(x, y + 3, z, 2.4, 2.4, 2.4, "kar", "kar");
        Y.k(x, y + 5.4, z, 1.8, 1.8, 1.8, "kar", "kar");
        Y.k(x, y + 7.2, z, 1.4, 1.2, 1.4, "cikolata", "cikolata");
        Y.k(x, y + 6.1, z + 1.1, 0.35, 0.35, 0.8, "bordur", "bordur", new THREE.Color(0xff8c42));
        return;
      }
      case "cit": {
        const boy = 3 + Math.floor(r() * 3);
        const yonX = r() < 0.5;
        for (let k = 0; k < boy; k++) {
          const px = x + (yonX ? k * B : 0), pz = z + (yonX ? 0 : k * B);
          Y.k(px, y, pz, 0.5, 1.8, 0.5, "tahta", "tahta", BEYAZ, { altYok: true, temas: true });
        }
        const L = (boy - 1) * B;
        const mx = x + (yonX ? L / 2 : 0), mz = z + (yonX ? 0 : L / 2);
        Y.k(mx, y + 0.6, mz, yonX ? L : 0.3, 0.3, yonX ? 0.3 : L, "tahta", "tahta");
        Y.k(mx, y + 1.3, mz, yonX ? L : 0.3, 0.3, yonX ? 0.3 : L, "tahta", "tahta");
        return;
      }
    }
  };
  /** Ağaç altına düşen gölgenin hücre yarıçapı. */
  const golgeYaricapi = (tur: DekorTur) =>
    tur === "agac" || tur === "sonbahar" || tur === "cam" || tur === "karliCam" || tur === "mantar" || tur === "ev" ? 2
      : tur === "cali" || tur === "palmiye" ? 1 : 0;

  // ── PARÇALAR ──
  const parcalar = new Map<number, Parca>();
  const anahtar = (cx: number, cz: number) => (cx + 4096) * 8192 + (cz + 4096);
  if (!bi.zeminYok) {
    for (let i = 0; i < NS; i += 6) {
      const p = pts[i];
      const r = DMAX + 4;
      for (let cx = Math.floor((p.x - r) / PARCA); cx <= Math.floor((p.x + r) / PARCA); cx++) {
        for (let cz = Math.floor((p.z - r) / PARCA); cz <= Math.floor((p.z + r) / PARCA); cz++) {
          const k = anahtar(cx, cz);
          if (!parcalar.has(k)) parcalar.set(k, { cx, cz, mx: (cx + 0.5) * PARCA, mz: (cz + 0.5) * PARCA, mesh: null, su: null, kuruldu: false });
        }
      }
    }
  }

  const suMat = bi.su !== null && !bi.deniz ? keep(bukumEkle(new THREE.MeshBasicMaterial({
    map: keep(pikselle(new THREE.CanvasTexture(katmanTuvali("su", 1)))),
    transparent: true, opacity: 0.86, depthWrite: false,
  }))) : null;

  const W = N + 2;
  const H = new Float32Array(W * W);
  const E = new Float32Array(W * W);
  const IDX = new Int32Array(W * W);
  const GOLGE = new Uint8Array(W * W);

  const parcaKur = (pc: Parca) => {
    pc.kuruldu = true;
    const x0 = pc.cx * PARCA, z0 = pc.cz * PARCA;
    const aday = indeks.yakinlar(pc.mx, pc.mz, PARCA * 0.72 + DMAX + 12);
    if (aday.length === 0) return;
    // 1) hücreler (+1 kenar halkası)
    let bos = true;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const x = x0 + (i - 0.5) * BLOK, z = z0 + (j - 0.5) * BLOK;
      const q = indeks.enYakin(x, z, aday, yakinOut);
      const o = j * W + i;
      if (q.d > DMAX || q.i < 0) { H[o] = NaN; E[o] = Infinity; IDX[o] = -1; continue; }
      const c = hucre(x, z, q.d, q.i);
      H[o] = c.h; E[o] = c.e; IDX[o] = q.i;
      if (i > 0 && j > 0 && i <= N && j <= N) bos = false;
    }
    if (bos) return;
    GOLGE.fill(0);
    const Y = new Yapici(x0, 0, z0);
    // 2) dekor yerleri (önce: ağaç altı gölgesi araziye işlensin)
    const rr = rng(pc.cx * 7919 + pc.cz * 104729 + tohum);
    const dekorlar: Array<{ tur: DekorTur; x: number; y: number; z: number; tohum: number }> = [];
    // bölge: parçanın merkezine en yakın yol noktasından
    const merkezYol = indeks.enYakin(pc.mx, pc.mz, aday, { d: 0, i: 0 });
    const bolge = bi.bolgeler[bolgeIndeksi(merkezYol.i * SEG, TRACK_LEN)];
    const dekor = bolge.dekor;
    const toplam = dekor.reduce((a, [, w]) => a + w, 0);
    const deneme = Math.round((PARCA * PARCA / 1000) * (bolge.yogunluk ?? bi.yogunluk) * (dusuk ? 0.6 : 1));
    for (let k = 0; k < deneme && toplam > 0; k++) {
      const i = 1 + Math.floor(rr() * N), j = 1 + Math.floor(rr() * N);
      const o = j * W + i;
      const h = H[o], e = E[o];
      if (Number.isNaN(h) || e < OMUZ + 3 || e > koridor - 3) continue;
      if (h < suY + 0.5) continue;
      // eğim: dört komşu aynı basamakta olmalı (dik yamaçta havada durmasın)
      if ([o - 1, o + 1, o - W, o + W].some((n) => Number.isNaN(H[n]) || Math.abs(H[n] - h) > 0.6)) continue;
      // kapının görüş koridoru: yola yakın dekor yok
      if (e < 28 && inGateSight(IDX[o] * SEG)) continue;
      let x = rr() * toplam, tur: DekorTur = dekor[0][0];
      for (const [t, w] of dekor) { x -= w; if (x <= 0) { tur = t; break; } }
      // büyük şeyler yoldan uzakta
      if ((tur === "ev" || tur === "sonbahar" || tur === "agac") && e < OMUZ + 8) continue;
      dekorlar.push({ tur, x: x0 + (i - 0.5) * BLOK, y: h, z: z0 + (j - 0.5) * BLOK, tohum: Math.floor(rr() * 1e9) });
      const gy = golgeYaricapi(tur);
      for (let dj = -gy; dj <= gy; dj++) for (let di = -gy; di <= gy; di++) {
        const ii = i + di, jj = j + dj;
        if (ii >= 0 && jj >= 0 && ii < W && jj < W) GOLGE[jj * W + ii] = 1;
      }
    }
    // 3) arazi üst yüzleri (x yönünde birleştirilmiş koşular)
    const cimRenk = new THREE.Color(bi.cim);
    const katUst = (e: number, h: number, yolY: number): KatmanAdi => {
      if (e < OMUZ - 1) return bi.omuz;
      if (bi.ust === "cim" && bi.su !== null && h < suY + 1.2) return "kum";
      if (tema === "col" && h - yolY > 9) return "kumtasi";
      return bi.ust;
    };
    const boyali = (k: KatmanAdi) => k === "cim";
    const aoDeger = (o: number, h: number, dx: number, dz: number) => {
      const s1 = H[o + dx] > h + 0.5 ? 1 : 0;
      const s2 = H[o + dz * W] > h + 0.5 ? 1 : 0;
      const c = H[o + dx + dz * W] > h + 0.5 ? 1 : 0;
      return AO[s1 && s2 ? 0 : 3 - (s1 + s2 + c)];
    };
    /** "Keçe" çeşitlemesi: 8×8 hücrelik yamalarda ±%4 açıklık (birleşmeyi bozmaz). */
    const jitter = (i: number, j: number) => (Math.floor(gurultu((x0 / BLOK + i) / 8, (z0 / BLOK + j) / 8, tohum + 5) * 3) - 1) * 0.04;
    for (let j = 1; j <= N; j++) {
      let i = 1;
      while (i <= N) {
        const o = j * W + i;
        const h = H[o], e = E[o];
        if (Number.isNaN(h) || e < -1.8) { i++; continue; }
        const yolY = pts[IDX[o]].y;
        const kat = katUst(e, h, yolY);
        const a0 = aoDeger(o, h, -1, -1), a1 = aoDeger(o, h, -1, 1), a2 = aoDeger(o, h, 1, 1), a3 = aoDeger(o, h, 1, -1);
        const gol = GOLGE[o] ? AGAC_GOLGE : 1;
        const jit = jitter(i, j);
        let son = i;
        const duz = a0 === 1 && a1 === 1 && a2 === 1 && a3 === 1 && !GOLGE[o];
        if (duz) {
          while (son + 1 <= N) {
            const o2 = j * W + son + 1;
            if (H[o2] !== h || GOLGE[o2] || Number.isNaN(H[o2]) || E[o2] < -1.8) break;
            if (katUst(E[o2], H[o2], pts[IDX[o2]].y) !== kat) break;
            if (jitter(son + 1, j) !== jit) break;
            if (aoDeger(o2, h, -1, -1) !== 1 || aoDeger(o2, h, -1, 1) !== 1 || aoDeger(o2, h, 1, 1) !== 1 || aoDeger(o2, h, 1, -1) !== 1) break;
            son++;
          }
        }
        const xa = x0 + (i - 1) * BLOK, xb = x0 + son * BLOK;
        const za = z0 + (j - 1) * BLOK, zb = za + BLOK;
        const c = boyali(kat) ? cimRenk : BEYAZ;
        const m = (1 + jit) * gol;
        Y.dort(xa, h, za, xa, h, zb, xb, h, zb, xb, h, za, xa / BLOK, za / BLOK, xb / BLOK, zb / BLOK, K[kat],
          c.r, c.g, c.b, a0 * m, a1 * m, a2 * m, a3 * m);
        i = son + 1;
      }
    }
    // 4) yan yüzler (komşu daha alçaksa; komşu yoksa tablanın kenarı)
    const yanKatman = (ust: KatmanAdi, derinlik: number): KatmanAdi => {
      if (derinlik <= 0) {
        if (ust === "cim") return bi.yan;
        if (ust === "kar") return "cimYanKar";
        if (ust === "cakil" || ust === "krema") return bi.alt === "cikolata" ? "cikolata" : "toprak";
        return ust;
      }
      return derinlik >= 2 ? bi.derin : bi.alt;
    };
    for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) {
      const o = j * W + i;
      const h = H[o];
      if (Number.isNaN(h) || E[o] < -1.8) continue;
      const ust = katUst(E[o], h, pts[IDX[o]].y);
      const xa = x0 + (i - 1) * BLOK, xb = xa + BLOK;
      const za = z0 + (j - 1) * BLOK, zb = za + BLOK;
      for (const [dn, yon] of [[1, 0], [-1, 1], [W, 2], [-W, 3]] as const) {
        const hn0 = H[o + dn];
        const hn = Number.isNaN(hn0) ? tabanY : hn0;
        if (hn >= h - 0.02) continue;
        // Üç kesim: üst blok (çim dudağı), iki blok toprak, altı taş.
        const kesim = [h, Math.max(hn, h - BLOK), Math.max(hn, h - 3 * BLOK), hn];
        const ton = yon < 2 ? TON.kd : TON.bd;
        for (let sk = 0; sk < 3; sk++) {
          const ust1 = kesim[sk], alt1 = kesim[sk + 1];
          if (ust1 - alt1 < 0.02) continue;
          const kat = K[yanKatman(ust, sk)];
          const tAlt = alt1 <= hn + 0.01 ? ton * TEMAS : ton;
          const v0 = alt1 / BLOK, v1 = ust1 / BLOK;
          if (yon === 0) Y.dort(xb, alt1, za, xb, ust1, za, xb, ust1, zb, xb, alt1, zb, -za / BLOK, v0, -zb / BLOK, v1, kat, 1, 1, 1, tAlt, ton, ton, tAlt);
          else if (yon === 1) Y.dort(xa, alt1, zb, xa, ust1, zb, xa, ust1, za, xa, alt1, za, zb / BLOK, v0, za / BLOK, v1, kat, 1, 1, 1, tAlt, ton, ton, tAlt);
          else if (yon === 2) Y.dort(xb, alt1, zb, xb, ust1, zb, xa, ust1, zb, xa, alt1, zb, xb / BLOK, v0, xa / BLOK, v1, kat, 1, 1, 1, tAlt, ton, ton, tAlt);
          else Y.dort(xa, alt1, za, xa, ust1, za, xb, ust1, za, xb, alt1, za, -xa / BLOK, v0, -xb / BLOK, v1, kat, 1, 1, 1, tAlt, ton, ton, tAlt);
        }
      }
    }
    // 5) dekor
    for (const d of dekorlar) dekorKur(Y, d.tur, d.x, d.y, d.z, rng(d.tohum));
    const g = Y.geometri();
    if (g) {
      const mesh = new THREE.Mesh(g, mat);
      mesh.position.set(x0, 0, z0);
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      scene.add(mesh);
      pc.mesh = mesh;
    }
    // 6) gölet suyu (yalnız suyun altında kalan hücrelere)
    if (suMat) {
      const pos: number[] = [], uv: number[] = [];
      for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) {
        const h = H[j * W + i];
        if (Number.isNaN(h) || h >= suY) continue;
        const xa = (i - 1) * BLOK, za = (j - 1) * BLOK;
        pos.push(xa, suY, za, xa, suY, za + BLOK, xa + BLOK, suY, za + BLOK, xa, suY, za, xa + BLOK, suY, za + BLOK, xa + BLOK, suY, za);
        const u = (x0 + xa) / BLOK, v = (z0 + za) / BLOK;
        uv.push(u, v, u, v + 1, u + 1, v + 1, u, v, u + 1, v + 1, u + 1, v);
      }
      if (pos.length) {
        const sg = new THREE.BufferGeometry();
        sg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        sg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        sg.computeBoundingSphere();
        const su = new THREE.Mesh(sg, suMat);
        su.position.set(x0, 0, z0);
        su.renderOrder = 2;
        scene.add(su);
        pc.su = su;
      }
    }
  };
  const parcaBirak = (pc: Parca) => {
    for (const m of [pc.mesh, pc.su]) {
      if (!m) continue;
      scene.remove(m);
      m.geometry.dispose();
    }
    pc.mesh = null; pc.su = null; pc.kuruldu = false;
  };
  keep({ dispose: () => { for (const pc of parcalar.values()) parcaBirak(pc); } });

  // ── UZAK ZEMİN / DENİZ ──
  if (!bi.zeminYok) {
    const tx = keep(pikselle(new THREE.CanvasTexture(katmanTuvali(bi.ust, 1))));
    tx.repeat.set(3000, 3000);
    const zemin = new THREE.Mesh(
      keep(new THREE.PlaneGeometry(6000, 6000)),
      keep(bukumEkle(new THREE.MeshBasicMaterial({ map: tx, color: new THREE.Color(bi.uzak).multiply(carpan) }))),
    );
    zemin.rotation.x = -Math.PI / 2;
    zemin.position.set(merkez.x, tabanY - 0.05, merkez.z);
    zemin.frustumCulled = false;
    scene.add(zemin);
  }
  let denizDoku: THREE.CanvasTexture | null = null;
  if (bi.deniz) {
    denizDoku = keep(pikselle(new THREE.CanvasTexture(katmanTuvali("su", 1))));
    denizDoku.repeat.set(3000, 3000);
    const deniz = new THREE.Mesh(
      keep(new THREE.PlaneGeometry(6000, 6000)),
      keep(bukumEkle(new THREE.MeshBasicMaterial({ map: denizDoku, color: 0xcff6ff, transparent: true, opacity: 0.92 }))),
    );
    deniz.rotation.x = -Math.PI / 2;
    deniz.position.set(merkez.x, suY, merkez.z);
    deniz.renderOrder = 2;
    deniz.frustumCulled = false;
    scene.add(deniz);
  }

  // ── UZAK YAPILAR (dünyayı büyük gösteren dönüm noktaları) ──
  // MKW geliştiricileri: oyuncuyu ok değil uzaktaki büyük yapılar yönlendirir.
  const isaretY = new Yapici(merkez.x, 0, merkez.z);
  const pervaneler: THREE.Mesh[] = [];
  const pisteUzaklik = (x: number, z: number) => {
    let d = Infinity;
    for (let i = 0; i < NS; i += 6) d = Math.min(d, Math.hypot(pts[i].x - x, pts[i].z - z));
    return d;
  };
  /** Yüzen ada: tepesi çimen, altı basamaklı sarkıt (gökkuşağı pisti). */
  const adaKaidesi = (x: number, y: number, z: number, w: number, r: () => number) => {
    const c = new THREE.Color(bi.cim);
    isaretY.k(x, y - 2, z, w, 2, w, "cimYanGece", "cim", c);
    isaretY.k(x, y - 6, z, w - 2, 4, w - 2, "toprak", "toprak");
    isaretY.k(x, y - 10, z, Math.max(2, w - 6), 4, Math.max(2, w - 6), "tas", "tas");
    isaretY.k(x, y - 13, z, Math.max(2, w - 12), 3, Math.max(2, w - 12), r() < 0.5 ? "kristal" : "tas", "tas");
  };
  const isaretKur = (tur: IsaretTur, x: number, y: number, z: number, r: () => number) => {
    const Y = isaretY;
    /**
     * Kaide: yapı havada durmasın — tabana kadar inen basamaklı blok tepe
     * (diorama kaidesi). ⚠️ Çim dudağı YALNIZ en üst blokta: bütün yüze
     * dudaklı doku verilince her blok sırasında yeşil şerit çıkıyordu.
     */
    const kaide = (w: number, ust: KatmanAdi, dudak: KatmanAdi, govde: KatmanAdi) => {
      const boy = y - tabanY;
      if (boy <= 0.1) return;
      const altBoy = Math.max(0.5, boy * 0.55);
      // geniş alt basamak
      if (altBoy > BLOK) Y.k(x, tabanY, z, w + 6, altBoy - BLOK, w + 6, govde, govde);
      Y.k(x, tabanY + Math.max(0, altBoy - BLOK), z, w + 6, Math.min(BLOK, altBoy), w + 6, dudak, ust);
      // üst basamak
      if (boy - BLOK > altBoy) Y.k(x, tabanY + altBoy, z, w, boy - BLOK - altBoy, w, govde, govde);
      Y.k(x, Math.max(tabanY + altBoy, y - BLOK), z, w, Math.min(BLOK, boy - altBoy), w, dudak, ust);
    };
    switch (tur) {
      case "yeldegirmeni": {
        kaide(16, "cim", "cimYanYesil", "toprak");
        Y.k(x, y, z, 8, 16, 8, "duvar", "duvar", BEYAZ, { on: "kapi" });
        Y.k(x, y + 16, z, 7, 4, 7, "duvar", "duvar");
        Y.k(x, y + 20, z, 9, 2, 9, "kiremit", "kiremit");
        Y.k(x, y + 22, z, 6, 2, 6, "kiremit", "kiremit");
        Y.k(x, y + 24, z, 3, 1.5, 3, "kiremit", "kiremit");
        // pervane ayrı ağ (döner)
        const P = new Yapici(0, 0, 0);
        P.k(0, -1, 0, 2, 2, 2, "tahta", "tahta");
        P.k(0, 1, 0, 1, 13, 0.6, "tahta", "tahta");
        P.k(0, -14, 0, 1, 13, 0.6, "tahta", "tahta");
        P.k(7, -0.5, 0, 13, 1, 0.6, "tahta", "tahta");
        P.k(-7, -0.5, 0, 13, 1, 0.6, "tahta", "tahta");
        P.k(0, 6, 0.4, 3.2, 8, 0.3, "bulut", "bulut");
        P.k(0, -9, 0.4, 3.2, 8, 0.3, "bulut", "bulut");
        P.k(4.5, -0.5, 0.4, 8, 3.2, 0.3, "bulut", "bulut");
        P.k(-4.5, -0.5, 0.4, 8, 3.2, 0.3, "bulut", "bulut");
        const g = P.geometri();
        if (g) {
          const m = new THREE.Mesh(keep(g), uzakMat);
          // Pervane en yakın yola bakar, kulenin ÖNÜNDE durur.
          let yi = 0, yd = Infinity;
          for (let i = 0; i < NS; i += 8) { const dd = Math.hypot(pts[i].x - x, pts[i].z - z); if (dd < yd) { yd = dd; yi = i; } }
          const dx = pts[yi].x - x, dz = pts[yi].z - z, dl = Math.hypot(dx, dz) || 1;
          m.position.set(x + (dx / dl) * 5, y + 17, z + (dz / dl) * 5);
          m.rotation.order = "YXZ";
          m.rotation.y = Math.atan2(dx, dz);
          m.frustumCulled = false;
          scene.add(m);
          pervaneler.push(m);
        }
        break;
      }
      case "kale": {
        const tas: KatmanAdi = tema === "seker" ? "sekerPembe" : "kaleTas";
        const cati: KatmanAdi = tema === "seker" ? "nane" : "kiremitMavi";
        if (tema === "seker") kaide(40, "krema", "cimYanPembe", "cikolata");
        else kaide(40, "cim", "cimYanYesil", "toprak");
        Y.k(x, y, z, 18, 22, 18, tas, tas, BEYAZ, { on: "kapi" });
        Y.k(x, y + 22, z, 20, 2, 20, tas, tas);
        for (const [dx, dz] of [[-12, -12], [12, -12], [-12, 12], [12, 12]]) {
          Y.k(x + dx, y, z + dz, 7, 28, 7, tas, tas);
          Y.k(x + dx, y + 28, z + dz, 9, 2, 9, cati, cati);
          Y.k(x + dx, y + 30, z + dz, 6, 2, 6, cati, cati);
          Y.k(x + dx, y + 32, z + dz, 3, 2, 3, cati, cati);
        }
        for (const [dx, dz, w, d] of [[0, -12, 18, 3], [0, 12, 18, 3], [-12, 0, 3, 18], [12, 0, 3, 18]]) Y.k(x + dx, y, z + dz, w, 12, d, tas, tas);
        Y.k(x, y + 24, z, 8, 10, 8, tas, tas);
        Y.k(x, y + 34, z, 10, 2, 10, cati, cati);
        Y.k(x, y + 36, z, 6, 3, 6, cati, cati);
        Y.k(x, y + 39, z, 2, 3, 2, "altin", "altin");
        break;
      }
      case "mesa": {
        const w = 26 + r() * 18, h = 26 + r() * 24;
        Y.k(x, tabanY, z, w, y - tabanY + h, w * 0.8, "kumtasi", "kum");
        Y.k(x + w * 0.2, tabanY, z + w * 0.1, w * 0.7, y - tabanY + h + 6, w * 0.5, "kumtasi", "kum");
        Y.k(x - w * 0.25, tabanY, z - w * 0.2, w * 0.5, y - tabanY + h * 0.6, w * 0.6, "kumtasi", "kum");
        break;
      }
      case "piramit": {
        let w = 46, yy = y - 2;
        kaide(50, "kum", "kum", "kumtasi");
        while (w > 6) { Y.k(x, yy, z, w, 6, w, "kumtasi", "kum"); yy += 6; w -= 9; }
        Y.k(x, yy, z, 5, 4, 5, "altin", "altin");
        break;
      }
      case "rasathane": {
        kaide(22, "cim", "cimYanGece", "toprak");
        Y.k(x, y, z, 12, 24, 12, "kaleTas", "kaleTas", BEYAZ, { on: "kapi" });
        Y.k(x, y + 24, z, 14, 3, 14, "kiremitMavi", "kiremitMavi");
        Y.k(x, y + 27, z, 10, 3, 10, "kiremitMavi", "kiremitMavi");
        Y.k(x, y + 30, z, 6, 2, 6, "kiremitMavi", "kiremitMavi");
        Y.k(x + 3, y + 29, z + 4, 2, 2, 10, "altin", "altin");
        break;
      }
      case "devKristal": {
        if (tema !== "gokkusagi") kaide(24, "cim", "cimYanGece", "toprak");
        else adaKaidesi(x, y, z, 22, r);
        for (let k = 0; k < 5; k++) {
          const h = 18 + r() * 30;
          Y.k(x + (r() - 0.5) * 12, y, z + (r() - 0.5) * 12, 4 + r() * 3, h, 4 + r() * 3, "kristal", "kristal");
        }
        break;
      }
      case "zirve": {
        let w = 90 + r() * 30, yy = tabanY;
        const tepe = y + 50 + r() * 40;
        const adim = (tepe - yy) / 6;
        for (let k = 0; k < 6; k++) {
          Y.k(x + (r() - 0.5) * 8, yy, z + (r() - 0.5) * 8, w, adim, w * 0.85, "tas", "kar");
          yy += adim; w *= 0.74;
        }
        break;
      }
      case "kardanDev": {
        kaide(24, "kar", "cimYanKar", "toprak");
        Y.k(x, y, z, 16, 14, 16, "kar", "kar");
        Y.k(x, y + 14, z, 12, 11, 12, "kar", "kar");
        Y.k(x, y + 25, z, 9, 8, 9, "kar", "kar");
        Y.k(x, y + 33, z, 10, 1, 10, "cikolata", "cikolata");
        Y.k(x, y + 34, z, 6, 6, 6, "cikolata", "cikolata");
        Y.k(x, y + 28, z + 5.5, 1.6, 1.6, 4, "bordur", "bordur", new THREE.Color(0xff8c42));
        Y.k(x, y + 22, z, 13, 2, 13, "tugla", "tugla", new THREE.Color(0xff6b6b));
        break;
      }
      case "fener": {
        kaide(20, "kum", "kum", "kumtasi");
        let yy = y;
        for (let k = 0; k < 7; k++) { Y.k(x, yy, z, 8 - k * 0.4, 4, 8 - k * 0.4, k % 2 ? "bulut" : "tugla", k % 2 ? "bulut" : "tugla", k % 2 ? BEYAZ : new THREE.Color(0xff6b6b)); yy += 4; }
        Y.k(x, yy, z, 7, 1, 7, "kaleTas", "kaleTas");
        Y.k(x, yy + 1, z, 4.5, 4, 4.5, "altin", "altin");
        Y.k(x, yy + 5, z, 6, 1.5, 6, "kiremit", "kiremit");
        Y.k(x, yy + 6.5, z, 3, 2, 3, "kiremit", "kiremit");
        break;
      }
      case "gemi": {
        const yy = suY - 1.5;
        Y.k(x, yy, z, 24, 4, 9, "tahta", "tahta");
        Y.k(x + 12.5, yy + 1, z, 3, 3, 6, "tahta", "tahta");
        Y.k(x, yy + 4, z, 1.2, 22, 1.2, "kabuk", "kabuk");
        Y.k(x + 1.5, yy + 8, z, 0.5, 14, 10, "bulut", "bulut");
        Y.k(x - 6, yy + 4, z, 6, 3, 6, "duvar", "kiremit");
        break;
      }
      case "pastaKule": {
        kaide(30, "krema", "cimYanPembe", "cikolata");
        let w = 26, yy = y;
        const kat: KatmanAdi[] = ["sekerPembe", "nane", "cikolata", "sekerPembe", "nane"];
        for (let k = 0; k < 5; k++) { Y.k(x, yy, z, w, 7, w, kat[k], "krema"); yy += 7; w -= 4.5; }
        Y.k(x, yy, z, 1, 8, 1, "krema", "krema");
        Y.k(x, yy + 8, z, 7, 7, 2, "sekerCizgi", "sekerPembe");
        break;
      }
      case "devAgac": {
        kaide(24, "cim", "cimYanTuruncu", "toprak");
        Y.k(x, y, z, 7, 34, 7, "kabuk", "kutukUst");
        Y.k(x + 5, y + 20, z, 6, 2, 2, "kabuk", "kabuk");
        const t = new THREE.Color(bi.yaprak[Math.floor(r() * bi.yaprak.length)]);
        Y.k(x, y + 30, z, 30, 14, 30, "yaprak", "yaprak", t);
        Y.k(x, y + 44, z, 20, 7, 20, "yaprak", "yaprak", t);
        Y.k(x + 12, y + 26, z - 6, 12, 8, 12, "yaprak", "yaprak", new THREE.Color(bi.yaprak[Math.floor(r() * bi.yaprak.length)]));
        break;
      }
      case "mantarEv": {
        kaide(24, "cim", "cimYanTuruncu", "toprak");
        Y.k(x, y, z, 9, 14, 9, "mantarSap", "mantarSap", BEYAZ, { on: "kapi" });
        Y.k(x - 4.55, y + 7, z, 0.1, 3, 3, "pencere", "pencere");
        Y.k(x, y + 14, z, 24, 6, 24, "mantarKirmizi", "mantarKirmizi");
        Y.k(x, y + 20, z, 16, 4, 16, "mantarKirmizi", "mantarKirmizi");
        Y.k(x, y + 24, z, 8, 2, 8, "mantarKirmizi", "mantarKirmizi");
        break;
      }
      case "adaKale": {
        adaKaidesi(x, y, z, 30, r);
        Y.k(x, y, z, 12, 14, 12, "kaleTas", "kaleTas", BEYAZ, { on: "kapi" });
        Y.k(x, y + 14, z, 14, 2, 14, "kiremitMavi", "kiremitMavi");
        Y.k(x, y + 16, z, 8, 3, 8, "kiremitMavi", "kiremitMavi");
        Y.k(x + 9, y, z + 9, 4, 20, 4, "kaleTas", "kaleTas");
        Y.k(x + 9, y + 20, z + 9, 5, 2, 5, "altin", "altin");
        break;
      }
      case "ada": {
        const w = 8 + Math.floor(r() * 9) * 2;   // 8-24: küçükler hız, büyükler ölçek hissi
        adaKaidesi(x, y, z, w, r);
        if (r() < 0.6) {
          const c = new THREE.Color(bi.yaprak[Math.floor(r() * bi.yaprak.length)]).lerp(BEYAZ, 0.3);
          Y.k(x, y, z, 1.2, 3, 1.2, "kabuk", "kutukUst");
          Y.k(x, y + 3, z, 4, 3, 4, "yaprak", "yaprak", c);
        } else {
          Y.k(x, y, z, 1.4, 4 + r() * 4, 1.4, "kristal", "kristal");
        }
        break;
      }
    }
  };

  // Her bölgeye 2-3 yapı (düşükte 1), taraf sırayla.
  const uzakR = rng(tohum + 77);
  bi.bolgeler.forEach((bolge, bno) => {
    const bas = sinirS[bno], son = bno < 2 ? sinirS[bno + 1] : TRACK_LEN;
    const adet = dusuk ? 1 : 2 + (bolge.isaret.length > 2 ? 1 : 0);
    for (let k = 0; k < adet; k++) {
      const tur = bolge.isaret[k % bolge.isaret.length];
      const s = bas + (son - bas) * ((k + 0.5) / adet);
      const i = Math.floor(s / SEG) % NS;
      const taraf = (k + bno) % 2 ? 1 : -1;
      const p = pts[i], n = normals[i];
      const yakinlik = tur === "ada" ? ROAD_HALF + 30 : DMAX + 40;
      let uz = yakinlik + uzakR() * 60;
      const gerek = tur === "zirve" ? DMAX + 90 : tur === "mesa" ? DMAX + 30 : tur === "ada" ? ROAD_HALF + 22 : DMAX + 25;
      let x = p.x + n.x * uz * taraf, z = p.z + n.z * uz * taraf;
      while (pisteUzaklik(x, z) < gerek && uz < 520) { uz += 20; x = p.x + n.x * uz * taraf; z = p.z + n.z * uz * taraf; }
      if (tur === "ada" && uz < ROAD_HALF + 60 && inGateSight(i * SEG)) continue;
      if (bi.deniz && tur === "gemi") z = Math.max(z, denizZ + 60 + uzakR() * 80);
      const y = tema === "gokkusagi" ? p.y + (uzakR() - 0.35) * 36 : (tur === "gemi" ? suY : p.y - 0.5 + (tur === "zirve" ? 0 : 2));
      isaretKur(tur, Math.round(x / BLOK) * BLOK, y, Math.round(z / BLOK) * BLOK, rng(tohum + bno * 101 + k * 31));
    }
  });
  // gökkuşağı: yolun çevresinde süzülen adalar (arazi yerine).
  // ⚠️ Ekran taramasında (Kasım 2026) adalar yoldan 24-134 birim uzaktaydı:
  // telefonda (dikey) yatay görüş ~31°, yani 60 birim ileride görünen yarı
  // genişlik ~17 birim — adalar ancak çok uzakta, sisin içinde görünüyor,
  // yol boş morun içinde tek başına kalıyordu. Şimdi adaların çoğu yolun
  // HEMEN KENARINDA ve ALTINDA (yol adaların üstünden geçen bir gök yolu;
  // tepeleri yol yüzeyinin altında kalır, görüşü kapatmaz), kalanı uzakta.
  if (bi.zeminYok) {
    const r = rng(tohum + 5);
    const adet = dusuk ? 40 : 80;
    for (let k = 0; k < adet; k++) {
      const i = Math.floor(r() * NS);
      const taraf = r() < 0.5 ? -1 : 1;
      const p = pts[i], n = normals[i];
      const yakin = r() < 0.6;
      const uz = yakin ? ROAD_HALF + 8 + r() * 14 : ROAD_HALF + 30 + r() * r() * 130;
      const x = p.x + n.x * uz * taraf, z = p.z + n.z * uz * taraf;
      if (pisteUzaklik(x, z) < (yakin ? ROAD_HALF + 6 : ROAD_HALF + 16)) continue;
      if (!yakin && uz < ROAD_HALF + 60 && inGateSight(i * SEG)) continue;
      // yakın ada: tepesi yolun 9-23 birim altında (ağaç/kristal de yolun altında kalır)
      const y = yakin ? p.y - 9 - r() * 14 : p.y - 16 + r() * 40;
      isaretKur("ada", Math.round(x / BLOK) * BLOK, y, Math.round(z / BLOK) * BLOK, rng(tohum + 900 + k));
    }
  }

  // ── KEMERLER: başlangıç (geri sayım lambalı) + bölge sınırları ──
  const lambaMat = [0, 1, 2].map(() => keep(bukumEkle(new THREE.MeshBasicMaterial({ color: 0x4b4660 }))));
  const kemerKur = (s: number, tur: KemerTur | "baslangic") => {
    const i = Math.floor(wrapS(s) / SEG) % NS;
    const p = pts[i], t = tangents[i];
    const Y = new Yapici(0, 0, 0);
    const yari = ROAD_HALF + 4.5;
    const boy = 15;
    // Yerel çerçeve: +Z ileri (teğet), X yanal. Ayaklar yolun DIŞINDA.
    const ayak = (kat: KatmanAdi, ust: KatmanAdi) => {
      for (const sx of [-1, 1]) Y.k(sx * yari, -6, 0, 4, boy + 6, 4, kat, ust);
    };
    const kiris = (kat: KatmanAdi, ust: KatmanAdi, renk = BEYAZ, kalin = 3) => Y.k(0, boy, 0, yari * 2 + 6, kalin, 4, kat, ust, renk);
    switch (tur) {
      case "baslangic":
        ayak("kaleTas", "kaleTas");
        kiris("damali", "damali", BEYAZ, 4);
        Y.k(0, boy + 4, 0, 10, 3, 3, "kaleTas", "altin");
        break;
      case "tahta":
        ayak("kabuk", "kutukUst");
        kiris("tahta", "tahta");
        for (let k = -2; k <= 2; k++) Y.capraz(k * 4, boy + 3, 0, 2.4, k % 2 ? "cicekKirmizi" : "cicekSari", BEYAZ);
        break;
      case "kumtasi":
        ayak("kumtasi", "kum");
        kiris("kumtasi", "kum", BEYAZ, 4);
        Y.k(0, boy + 4, 0, 8, 3, 4, "kumtasi", "altin");
        break;
      case "kristal":
        for (const sx of [-1, 1]) Y.k(sx * yari, -6, 0, 3, boy + 10, 3, "kristal", "kristal");
        kiris("yildizBlok", "yildizBlok");
        break;
      case "buz":
        ayak("buz", "kar");
        kiris("buz", "kar");
        for (let k = -4; k <= 4; k += 2) Y.k(k * 3, boy - 2.5, 0, 0.8, 2.5, 0.8, "buz", "buz");   // buz sarkıtları
        break;
      case "halat":
        ayak("tahta", "tahta");
        kiris("tahta", "tahta", BEYAZ, 2);
        Y.k(0, boy + 2, 0, 9, 4, 0.6, "bulut", "bulut");   // tabela
        break;
      case "seker":
        for (const sx of [-1, 1]) Y.k(sx * yari, -6, 0, 3, boy + 6, 3, "sekerCizgi", "sekerPembe");
        kiris("sekerPembe", "krema", BEYAZ, 3);
        break;
      case "kutuk":
        ayak("kabuk", "kutukUst");
        kiris("kabuk", "yaprak", new THREE.Color(0xf2a541));
        break;
      case "gokkusagi": {
        // yarım daire kemer: altı renk bandı, blok blok
        const renkler = [0xff6b6b, 0xffa94d, 0xffd43b, 0x69db7c, 0x4dabf7, 0x9775fa];
        renkler.forEach((hex, bnd) => {
          const R = yari + 6 - bnd * 1.6;
          const c = new THREE.Color(hex);
          for (let a = 0; a <= 16; a++) {
            const ang = (a / 16) * Math.PI;
            Y.k(Math.cos(ang) * R, Math.sin(ang) * R * 0.85 - 2, 0, 2, 1.8, 2, "bulut", "bulut", c);
          }
        });
        break;
      }
    }
    const g = Y.geometri();
    if (!g) return;
    const m = new THREE.Mesh(keep(g), mat);
    m.position.set(p.x, p.y, p.z);
    m.rotation.y = Math.atan2(t.x, t.z);
    m.frustumCulled = false;
    scene.add(m);
    if (tur === "baslangic") {
      // Üç lamba kirişin GELİŞ yanında (kartlar çizgiye doğru bakar).
      const lg = keep(new THREE.BoxGeometry(2.4, 2.4, 1));
      lambaMat.forEach((lm, k) => {
        const l = new THREE.Mesh(lg, lm);
        l.position.set((k - 1) * 3.4, boy + 1.6, -2.6);
        m.add(l);
      });
    }
  };
  kemerKur(0, "baslangic");
  /** Sınır kemeri soru kapısının yaklaşımına ve dibine düşmesin. */
  const kemerYeri = (s0: number): number | null => {
    for (let d = 0; d <= 240; d += 12) {
      for (const s of [s0 + d, s0 - d]) {
        const w = wrapS(s);
        const uzak = gateSs.every((g) => { const ileri = wrapS(g - w), geri = wrapS(w - g); return ileri > 300 && geri > 60; });
        if (uzak && !inGateSight(w)) return w;
      }
    }
    return null;
  };
  for (const sinir of [sinirS[1], sinirS[2]]) {
    const s = kemerYeri(sinir);
    if (s !== null) kemerKur(s, bi.kemer);
  }

  {
    const g = isaretY.geometri();
    if (g) {
      const m = new THREE.Mesh(keep(g), uzakMat);
      m.position.set(merkez.x, 0, merkez.z);
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      m.frustumCulled = false;   // bükülme: uzak tepe sınır küresi dışına iner
      scene.add(m);
    }
  }

  // ── BULUTLAR (blok bulut, yavaşça kayar — Minecraft'ın düz bulutları) ──
  let bulutMesh: THREE.Mesh | null = null;
  if (bi.bulut !== null) {
    const Y = new Yapici(merkez.x, 0, merkez.z);
    const r = rng(tohum + 9);
    const c = new THREE.Color(bi.bulut);
    const bulutY = bi.zeminYok ? minY - 40 : maxY + 70;
    const adet = bi.zeminYok ? 60 : 34;
    const yay = Math.max(kutu.max.x - kutu.min.x, kutu.max.z - kutu.min.z) * 0.8 + 400;
    for (let k = 0; k < adet; k++) {
      const x = merkez.x + (r() - 0.5) * yay * 2, z = merkez.z + (r() - 0.5) * yay * 2;
      const y = bulutY + r() * (bi.zeminYok ? 30 : 50);
      const parca = 2 + Math.floor(r() * 3);
      for (let p = 0; p < parca; p++) {
        const w = 18 + r() * 26, d = 14 + r() * 20;
        Y.k(x + (r() - 0.5) * 24, y + (p === 0 ? 0 : 2), z + (r() - 0.5) * 18, Math.round(w / BLOK) * BLOK, 4 + (p === 0 ? 2 : 0), Math.round(d / BLOK) * BLOK, "bulut", "bulut", c);
      }
    }
    const g = Y.geometri();
    if (g) {
      bulutMesh = new THREE.Mesh(keep(g), uzakMat);
      bulutMesh.position.set(merkez.x, 0, merkez.z);
      bulutMesh.frustumCulled = false;
      scene.add(bulutMesh);
    }
  }

  // ── AKIŞ ──
  const gorus = dusuk ? 430 : 600;
  const KUR_R = gorus + 40;
  const SIL_R = gorus + 200;
  let siraT = 0;
  let sira: Parca[] = [];
  const liste = [...parcalar.values()];
  const siraKur = (x: number, z: number) => {
    sira = [];
    for (const pc of liste) {
      const d = Math.hypot(pc.mx - x, pc.mz - z);
      if (!pc.kuruldu && d < KUR_R) sira.push(pc);
      else if (pc.kuruldu && d > SIL_R) parcaBirak(pc);
    }
    sira.sort((a, c) => Math.hypot(a.mx - x, a.mz - z) - Math.hypot(c.mx - x, c.mz - z));
  };
  // Başlangıç: çizginin çevresi HEMEN kurulur (ilk kare boş dünyaya açılmasın).
  {
    const p0 = pts[0];
    for (const pc of liste) if (Math.hypot(pc.mx - p0.x, pc.mz - p0.z) < 300) parcaKur(pc);
    siraKur(p0.x, p0.z);
  }
  let zaman = 0;
  return {
    gorus,
    bolgeler: bi.bolgeler.map((bo, k) => ({ ad: bo.ad, simge: bo.simge, bas: BOLGE_SINIR[k] })),
    parcaSayisi: () => liste.filter((p) => p.mesh).length,
    kutuMesh: (kutular) => {
      const Y = new Yapici(0, 0, 0);
      for (const k of kutular) Y.k(k.x, k.y, k.z, k.w, k.h, k.d, k.yan, k.ust ?? k.yan, k.renk !== undefined ? new THREE.Color(k.renk) : BEYAZ);
      const g = keep(Y.geometri()!);
      return new THREE.Mesh(g, mat);
    },
    lambalar: (sayi) => {
      // 3 → bir lamba, 2 → iki, 1 → üç kırmızı; 0 → hepsi yeşil; null → sönük
      lambaMat.forEach((lm, k) => {
        const yanik = sayi !== null && (sayi === 0 || k < 4 - sayi);
        lm.color.setHex(!yanik ? 0x4b4660 : sayi === 0 ? 0x4ade80 : 0xff4d4d);
      });
    },
    guncelle: (dt, kamera) => {
      zaman += dt;
      const kp = kamera.position;
      siraT -= dt;
      if (siraT <= 0) { siraT = 0.3; siraKur(kp.x, kp.z); }
      // karede en fazla 2 parça (her biri birkaç ms) — kare atlamasın
      let butce = 2;
      while (butce > 0 && sira.length) {
        const pc = sira.shift()!;
        if (pc.kuruldu) continue;
        parcaKur(pc);
        butce--;
      }
      for (const p of pervaneler) p.rotation.z += dt * 0.9;
      if (bulutMesh) bulutMesh.position.x = merkez.x + zaman * 1.6;
      if (denizDoku) denizDoku.offset.set((zaman * 0.02) % 1, (zaman * 0.012) % 1);
      if (suMat?.map) suMat.map.offset.set((zaman * 0.03) % 1, 0);
    },
  };
}
