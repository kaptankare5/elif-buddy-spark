// 🌱 Kelime Çiftliği — 3B BİTKİ, MEYVE VE ÜRÜN MODELLERİ (kodla kurulur, dosya yok).
//
// Kullanıcı (31 Ekim 2026): *"İki boyutlu elma falan çok kötü olmuş — çimenin
// üzerine sticker yapıştırmış gibi. Bitkilerin yaprağını falan da yap; 2D değil
// 3D gibi gözüksün. Oyunlarda araştırma yapabilirsin."*
//
// ⚠️ NEDEN EMOJİ DEĞİL: kameraya dönük tek düzlem ("billboard") yassı bir kâğıt
// gibi durur — gölgesi, kalınlığı, ışığı yoktur; yere değmez. Çiftlik oyunlarının
// 3B yolu (Animal Crossing, Pokopia, Dragon Quest Builders — `docs/ciftlik-tasarim.md`
// §4e): düşük poligonlu GERÇEK modeller ve dört ipucu:
//  1. **Hacim**: küre/koni/silindirden kurulu meyve, yüzlü (faceted) yaprak.
//  2. **Kökten uca gölgeleme** (`koyu`): her parçanın altı koyu, üstü açık —
//     "yukarıdan ışık + temas gölgesi" hissi, dokusuz.
//  3. **Parlama**: meyve/sebze `urunMat` (Phong) ile ışığı yansıtır; yaprak mat.
//  4. **Rüzgâr**: yaprak UÇLARI sallanır, kök sabit kalır (`salinim` = yükseklik) —
//     çocuk bitkinin yerde DURDUĞUNU görür. Altına yumuşak temas gölgesi düşer.
//
// ⚠️ PERFORMANS: bütün tarla tek bir geometride (bitki + ürün = 2 çizim çağrısı +
// gölge). Model başına şablon BİR KEZ kurulur (`sablon` önbelleği); kare değişince
// yalnız şablonun köşeleri kopyalanıp döndürülür.
import * as THREE from "three";
import { EKINLER, type EkinId, type MeyveId } from "./_ciftlikMantik";
import { perdeTak, type PerdeUniform } from "./_ciftlikGorunurluk";

export interface Tampon3 { pos: number[]; nor: number[]; renk: number[] }
export interface Sablon {
  /** Mat (yaprak, gövde, toprak) ve parlak (meyve, sebze) parçalar — yerel koordinat, köken zeminde. */
  mat: Tampon3; parlak: Tampon3;
  /** Temas gölgesinin çapı (blok). 0: gölge yok. */
  golge: number;
}

// ---------------------------------------------------------------------------
// Şablon kurucu
// ---------------------------------------------------------------------------
const _n = new THREE.Matrix3();
const _p = new THREE.Vector3();
const _q = new THREE.Vector3();
const _c = new THREE.Color();

/** Yerel konuma göre rengi değiştiren desen (karpuz şeridi, balkabağı oluğu…). */
type Desen = (yerel: THREE.Vector3, renk: THREE.Color) => void;

class Kurucu {
  mat: Tampon3 = { pos: [], nor: [], renk: [] };
  parlak: Tampon3 = { pos: [], nor: [], renk: [] };

  ekle(geo: THREE.BufferGeometry, renk: number, m: THREE.Matrix4, o: { parlak?: boolean; koyu?: number; desen?: Desen; bicim?: (p: THREE.Vector3) => void } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const P = g.getAttribute("position"), N = g.getAttribute("normal");
    const hedef = o.parlak ? this.parlak : this.mat;
    _n.getNormalMatrix(m);
    const temel = new THREE.Color(renk);
    const son: number[] = [];
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < P.count; i++) {
      _p.set(P.getX(i), P.getY(i), P.getZ(i));
      o.bicim?.(_p);
      _p.applyMatrix4(m);
      son.push(_p.x, _p.y, _p.z);
      y0 = Math.min(y0, _p.y); y1 = Math.max(y1, _p.y);
    }
    const koyu = o.koyu ?? 0.68;
    for (let i = 0; i < P.count; i++) {
      const x = son[i * 3], y = son[i * 3 + 1], z = son[i * 3 + 2];
      _q.set(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(_n).normalize();
      _c.copy(temel);
      if (o.desen) { _p.set(P.getX(i), P.getY(i), P.getZ(i)); o.desen(_p, _c); }
      const t = y1 > y0 ? (y - y0) / (y1 - y0) : 1;
      _c.multiplyScalar(koyu + (1 - koyu) * t);
      hedef.pos.push(x, y, z);
      hedef.nor.push(_q.x, _q.y, _q.z);
      hedef.renk.push(_c.r, _c.g, _c.b);
    }
    if (g !== geo) g.dispose();
    geo.dispose();
  }
  bitir(golge: number): Sablon { return { mat: this.mat, parlak: this.parlak, golge }; }
}

// ---- yardımcılar -----------------------------------------------------------
const T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
const RY = (a: number) => new THREE.Matrix4().makeRotationY(a);
const RX = (a: number) => new THREE.Matrix4().makeRotationX(a);
const RZ = (a: number) => new THREE.Matrix4().makeRotationZ(a);
const S = (x: number, y = x, z = x) => new THREE.Matrix4().makeScale(x, y, z);
const zincir = (...m: THREE.Matrix4[]) => m.reduce((a, b) => a.multiply(b), new THREE.Matrix4());

const kure = (r = 1, w = 10, h = 7) => new THREE.SphereGeometry(r, w, h);
const yarimKure = (r = 1, w = 10, h = 5) => new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, 0, Math.PI / 2);
const koni = (r: number, h: number, s = 8) => new THREE.ConeGeometry(r, h, s);
const silindir = (rt: number, rb: number, h: number, s = 7) => new THREE.CylinderGeometry(rt, rb, h, s);
const okta = () => new THREE.OctahedronGeometry(1, 0);

/** Renkleri karıştır (hex). */
function karis(a: number, b: number, t: number): number {
  return new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
}
/** Yerel konumdan küçük, tekrarlanabilir gürültü (benek, tohum noktası). */
const hash = (p: THREE.Vector3) => {
  const s = Math.sin(p.x * 127.1 + p.y * 311.7 + p.z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Bıçak yaprak: tabanı (x,y,z)'de, `az` yönünde `egim` kadar dışa yatık. */
function yaprak(K: Kurucu, renk: number, x: number, y: number, z: number, az: number, egim: number, uzun: number, gen: number, kalin = 0.3) {
  K.ekle(okta(), renk, zincir(T(x, y, z), RY(az), RX(egim), T(0, uzun / 2, 0), S(gen, uzun / 2, gen * kalin)), { koyu: 0.55 });
}
/** Yuvarlak yaprak (çilek, patates, kabak): tabandan dışa uzanan yassı küre; egim>0 ucu kaldırır. */
function yuvarlakYaprak(K: Kurucu, renk: number, x: number, y: number, z: number, az: number, egim: number, r: number) {
  K.ekle(kure(1, 7, 4), renk, zincir(T(x, y, z), RY(az), RX(-egim), T(0, 0, r * 0.85), S(r * 0.8, r * 0.2, r)), { koyu: 0.6 });
}
/** İnce gövde/boru (soğan yaprağı, sap). */
function boru(K: Kurucu, renk: number, x: number, y: number, z: number, az: number, egim: number, uzun: number, r: number) {
  K.ekle(silindir(r * 0.7, r, uzun, 5), renk, zincir(T(x, y, z), RY(az), RX(egim), T(0, uzun / 2, 0)), { koyu: 0.6 });
}

const YESIL = 0x4caf50, KOYU_YESIL = 0x2e7d32, ACIK_YESIL = 0x8bc34a, KAHVE = 0x8d6e63, TOPRAK = 0x7a5233;
const HAM = 0x9ccc65;

/** Fide (her ekinin 0. evresi): küçük toprak tümseği + iki minik yaprak. */
function fide(K: Kurucu) {
  K.ekle(kure(0.17, 8, 4), TOPRAK, zincir(T(0, 0, 0), S(1, 0.32, 1)), { koyu: 0.8 });
  boru(K, YESIL, 0, 0.03, 0, 0, 0, 0.08, 0.012);
  yuvarlakYaprak(K, ACIK_YESIL, 0, 0.1, 0, 0, 0.5, 0.06);
  yuvarlakYaprak(K, ACIK_YESIL, 0, 0.1, 0, Math.PI, 0.5, 0.06);
}

// ---------------------------------------------------------------------------
// Ekinler — evre 0 fide · 1 küçük · 2 büyük (ham meyve) · 3 olgun
// ---------------------------------------------------------------------------
function ekinKur(K: Kurucu, tur: EkinId, evre: number): number {
  if (evre <= 0) { fide(K); return 0.4; }
  const b = evre === 1 ? 0.5 : evre === 2 ? 0.8 : 1;
  const olgun = evre >= 3;
  const meyveVar = evre >= 2;
  const tam = Number.parseInt(EKINLER[tur].renk.slice(1), 16);
  const urun = olgun ? tam : karis(tam, HAM, 0.72);
  const ms = olgun ? 1 : 0.62;           // ham meyve küçük
  const P = { parlak: true, koyu: 0.62 } as const;
  const tepe = (n: number, f: (i: number, a: number) => void) => { for (let i = 0; i < n; i++) f(i, (i / n) * Math.PI * 2 + 0.3); };

  switch (tur) {
    case "havuc": {
      tepe(6, (i, a) => yaprak(K, i % 2 ? YESIL : 0x43a047, 0, 0.12, 0, a, 0.25 + (i % 2) * 0.2, 0.42 * b, 0.05 * b + 0.01));
      if (olgun) {
        K.ekle(koni(0.1, 0.36, 9), 0xf28c28, zincir(T(0, -0.04, 0), RX(Math.PI)), { ...P, koyu: 0.75 });
        K.ekle(kure(0.1, 9, 4), 0xf7a144, zincir(T(0, 0.135, 0), S(1, 0.35, 1)), P);
      }
      return 0.45;
    }
    case "patates": {
      tepe(8, (i, a) => yuvarlakYaprak(K, i % 2 ? 0x558b2f : YESIL, 0, (0.08 + (i % 3) * 0.06) * b, 0, a, 0.35, 0.11 * b + 0.02));
      if (olgun) {
        for (const [x, z, a] of [[-0.18, 0.15, 0.4], [0.17, 0.12, 1.3], [0.0, 0.25, 2.2]]) {
          K.ekle(kure(0.1, 9, 6), 0xc99a5b, zincir(T(x, 0.03, z), RY(a), S(1.15, 0.8, 0.9)), {
            ...P, parlak: false, desen: (p, c) => { if (hash(p) < 0.12) c.multiplyScalar(0.7); },
          });
        }
      }
      return 0.6;
    }
    case "sogan": {
      tepe(5, (i, a) => boru(K, YESIL, 0, 0.1, 0, a, 0.12 + (i % 2) * 0.12, 0.48 * b, 0.026 * b + 0.006));
      if (olgun) {
        K.ekle(kure(0.13, 11, 8), 0xb56fc4, zincir(T(0, 0.07, 0), S(1, 0.85, 1)), {
          ...P, desen: (p, c) => { if (Math.cos(Math.atan2(p.z, p.x) * 6) > 0.85) c.multiplyScalar(1.18); },
        });
        K.ekle(koni(0.045, 0.1, 7), 0xc98ad4, T(0, 0.23, 0), P);
      }
      return 0.4;
    }
    case "sarimsak": {
      tepe(5, (i, a) => yaprak(K, YESIL, 0, 0.1, 0, a, 0.15 + (i % 2) * 0.15, 0.42 * b, 0.04 * b + 0.008));
      if (olgun) {
        K.ekle(kure(0.11, 11, 8), 0xf3ecd9, zincir(T(0, 0.06, 0), S(1, 0.9, 1)), {
          ...P, desen: (p, c) => c.multiplyScalar(0.86 + 0.14 * Math.abs(Math.cos(Math.atan2(p.z, p.x) * 4))),
        });
        K.ekle(koni(0.035, 0.1, 6), 0xe8dcc0, T(0, 0.2, 0), P);
      }
      return 0.38;
    }
    case "cilek": {
      tepe(7, (i, a) => {
        boru(K, 0x558b2f, 0, 0.02, 0, a, 0.6, 0.12 * b, 0.012);
        yuvarlakYaprak(K, i % 2 ? KOYU_YESIL : YESIL, Math.sin(a) * 0.08 * b, 0.1 * b, Math.cos(a) * 0.08 * b, a, 0.3, 0.1 * b + 0.02);
      });
      if (meyveVar) {
        const kirmizi = olgun ? 0xe8344e : 0xe8f5c8;
        for (const a of [0.4, 1.9, 3.4, 4.9]) {
          const x = Math.sin(a) * 0.2, z = Math.cos(a) * 0.2, s = ms;
          K.ekle(koni(0.055 * s, 0.11 * s, 9), kirmizi, zincir(T(x, 0.07 * s, z), RX(Math.PI)), {
            ...P, desen: (p, c) => { if (olgun && hash(p) < 0.18) c.lerp(new THREE.Color(0xffe082), 0.7); },
          });
          K.ekle(kure(0.056 * s, 9, 5), kirmizi, T(x, 0.125 * s, z), P);
          K.ekle(koni(0.05 * s, 0.025, 6), YESIL, T(x, 0.17 * s, z), { koyu: 0.8 });
        }
      }
      return 0.6;
    }
    case "domates": {
      boru(K, KAHVE, 0, 0, 0, 0, 0, 0.78 * b, 0.016);
      for (let k = 0; k < 6; k++) yaprak(K, k % 2 ? YESIL : 0x388e3c, 0, (0.12 + k * 0.1) * b, 0, k * 1.3, 0.95, 0.24 * b, 0.075 * b, 0.25);
      if (meyveVar) {
        for (const [x, y, z] of [[0.11, 0.32, 0.09], [-0.1, 0.46, 0.06], [0.03, 0.22, -0.11], [-0.04, 0.6, 0.1]]) {
          K.ekle(kure(0.085 * ms, 11, 8), urun, T(x, y * b, z), P);
          K.ekle(koni(0.04 * ms, 0.02, 5), YESIL, T(x, y * b + 0.085 * ms, z), { koyu: 0.8 });
        }
      }
      return 0.55;
    }
    case "biber": {
      tepe(8, (i, a) => yaprak(K, i % 2 ? KOYU_YESIL : 0x1b5e20, 0, 0.06, 0, a, 0.7, 0.32 * b, 0.08 * b, 0.25));
      if (meyveVar) {
        const renk = olgun ? 0x5ec43a : 0xa5d17a;
        for (const a of [0.5, 2.6, 4.6]) {
          const x = Math.sin(a) * 0.15, z = Math.cos(a) * 0.15, y = 0.2 * b, s = ms;
          K.ekle(silindir(0.06 * s, 0.045 * s, 0.13 * s, 9), renk, T(x, y, z), {
            ...P, desen: (p, c) => c.multiplyScalar(0.85 + 0.15 * Math.abs(Math.cos(Math.atan2(p.z, p.x) * 1.5))),
          });
          K.ekle(kure(0.046 * s, 9, 5), renk, T(x, y - 0.065 * s, z), P);
          K.ekle(silindir(0.012, 0.016, 0.06, 5), 0x33691e, T(x, y + 0.09 * s, z), { koyu: 0.8 });
        }
      }
      return 0.6;
    }
    case "salatalik": {
      tepe(5, (i, a) => yuvarlakYaprak(K, i % 2 ? YESIL : 0x43a047, 0, 0.05, 0, a, 0.15, 0.16 * b + 0.02));
      if (meyveVar) {
        if (!olgun) K.ekle(kure(0.035, 6, 4), 0xffeb3b, T(0.05, 0.16, 0.1), { koyu: 0.9 });
        for (const [x, z, a] of [[0.12, 0.2, 0.3], [-0.2, 0.05, 1.9]]) {
          const s = ms;
          const m = zincir(T(x, 0.06, z), RY(a), RZ(Math.PI / 2));
          const desen: Desen = (p, c) => c.multiplyScalar(0.82 + 0.18 * Math.abs(Math.cos(Math.atan2(p.z, p.x) * 3)));
          K.ekle(silindir(0.05 * s, 0.05 * s, 0.22 * s, 9), olgun ? 0x2f7d32 : 0x7cb342, m, { ...P, desen });
          K.ekle(kure(0.05 * s, 9, 5), olgun ? 0x2f7d32 : 0x7cb342, zincir(m.clone(), T(0, 0.11 * s, 0)), P);
          K.ekle(kure(0.05 * s, 9, 5), olgun ? 0x2f7d32 : 0x7cb342, zincir(m.clone(), T(0, -0.11 * s, 0)), P);
        }
      }
      return 0.65;
    }
    case "uzum": {
      for (const x of [-0.32, 0.32]) K.ekle(silindir(0.02, 0.026, 0.78 * b, 5), KAHVE, T(x, 0.39 * b, 0), { koyu: 0.7 });
      K.ekle(silindir(0.016, 0.016, 0.7, 5), KAHVE, zincir(T(0, 0.74 * b, 0), RZ(Math.PI / 2)), { koyu: 0.85 });
      for (const [x, a] of [[-0.22, 0.2], [0.05, 2.9], [0.24, 0.5], [-0.05, 3.6]]) yuvarlakYaprak(K, YESIL, x, 0.74 * b, 0, a, -0.4, 0.14 * b + 0.02);
      if (meyveVar) {
        const renk = olgun ? 0x7b3fa0 : 0xb5d98a;
        for (const bx of [-0.14, 0.15]) {
          const ust = 0.66 * b;
          [[4, 0], [3, 1], [2, 2], [1, 3]].forEach(([n, sira]) => {
            for (let i = 0; i < n; i++) {
              const a = (i / n) * Math.PI * 2 + sira;
              const r = n === 1 ? 0 : 0.04 * (n / 3);
              K.ekle(kure(0.042 * ms, 6, 4), renk, T(bx + Math.cos(a) * r, ust - sira * 0.065 * ms, 0.06 + Math.sin(a) * r), P);
            }
          });
        }
      }
      return 0.7;
    }
    case "misir": {
      boru(K, 0x7cb342, 0, 0, 0, 0, 0, 1.38 * b, 0.034);
      for (let k = 0; k < 7; k++) yaprak(K, k % 2 ? 0x689f38 : 0x7cb342, 0, (0.15 + k * 0.16) * b, 0, k * 2.4, 0.75, 0.5 * b, 0.055 * b + 0.01, 0.22);
      if (olgun) for (let k = 0; k < 4; k++) yaprak(K, 0xd7b65a, 0, 1.36, 0, k * 1.6, 0.4, 0.16, 0.02);
      if (meyveVar) {
        for (const a of [0.6, 3.3]) {
          const s = ms;
          const m = zincir(T(Math.sin(a) * 0.06, 0.7 * b, Math.cos(a) * 0.06), RY(a), RX(0.4));
          K.ekle(silindir(0.058 * s, 0.05 * s, 0.24 * s, 10), olgun ? 0xf5d33b : 0xe6ee9c, zincir(m.clone(), T(0, 0.12 * s, 0)), {
            ...P, desen: (p, c) => { if ((Math.floor(Math.atan2(p.z, p.x) * 3) + Math.floor(p.y * 45)) % 2) c.multiplyScalar(0.85); },
          });
          K.ekle(kure(0.054 * s, 9, 5), olgun ? 0xf5d33b : 0xe6ee9c, zincir(m.clone(), T(0, 0.24 * s, 0)), P);
          for (const k of [-0.5, 0.6]) yaprak(K, 0x9ccc65, Math.sin(a) * 0.06, 0.7 * b, Math.cos(a) * 0.06, a + k, 0.45, 0.2 * s, 0.05);
        }
      }
      return 0.55;
    }
    case "bugday":
    case "pirinc": {
      const pirinc = tur === "pirinc";
      for (let i = 0; i < 4; i++) yaprak(K, YESIL, 0, 0.02, 0, i * 1.6, 0.5, 0.25 * b, 0.03);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, r = 0.06 + (i % 3) * 0.07;
        const x = Math.sin(a) * r, z = Math.cos(a) * r, boy = (0.5 + (i % 2) * 0.08) * b;
        const sap = olgun ? (pirinc ? 0xc5d07a : 0xd4b04a) : 0x7cb342;
        const egim = 0.08 + (i % 3) * 0.06;
        K.ekle(silindir(0.009, 0.012, boy, 4), sap, zincir(T(x, 0, z), RY(a), RX(egim), T(0, boy / 2, 0)), { koyu: 0.6 });
        if (meyveVar) {
          const bas = olgun ? (pirinc ? 0xeee6c4 : 0xe8c35a) : 0xaed581;
          const sarkma = pirinc ? 0.9 : 0.15;
          K.ekle(kure(0.03, 6, 5), bas, zincir(T(x, 0, z), RY(a), RX(egim), T(0, boy, 0), RX(sarkma), T(0, 0.07, 0), S(1, 2.4, 1)), P);
        }
      }
      return 0.5;
    }
    case "brokoli": {
      tepe(6, (i, a) => yaprak(K, i % 2 ? 0x4e8c6a : 0x5b9b76, 0, 0.04, 0, a, 0.9, 0.34 * b, 0.1 * b, 0.22));
      K.ekle(silindir(0.045, 0.06, 0.18 * b, 7), 0x9ccc65, T(0, 0.09 * b, 0), { koyu: 0.7 });
      if (meyveVar) {
        const renk = olgun ? 0x2e7d32 : 0x7cb342;
        const s = ms;
        K.ekle(kure(0.085 * s, 9, 7), renk, T(0, 0.27 * b, 0), { ...P, desen: (p, c) => { if (hash(p) < 0.3) c.multiplyScalar(0.75); } });
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05;
          K.ekle(kure(0.07 * s, 8, 6), renk, T(Math.sin(a) * 0.08 * s, 0.23 * b, Math.cos(a) * 0.08 * s), { ...P, desen: (p, c) => { if (hash(p) < 0.3) c.multiplyScalar(0.75); } });
        }
      }
      return 0.6;
    }
    case "lahana": {
      tepe(6, (i, a) => yuvarlakYaprak(K, i % 2 ? 0x9ccc65 : 0x8bc34a, 0, 0.04, 0, a, 0.55, 0.17 * b + 0.02));
      if (meyveVar) {
        K.ekle(kure(0.17 * ms, 12, 8), olgun ? 0xc5e1a5 : 0xaed581, T(0, 0.16 * b, 0), {
          ...P, desen: (p, c) => { if (Math.cos(Math.atan2(p.z, p.x) * 7 + p.y * 9) > 0.9) c.multiplyScalar(1.12); },
        });
      }
      return 0.65;
    }
    case "ananas": {
      tepe(9, (i, a) => yaprak(K, i % 2 ? KOYU_YESIL : 0x388e3c, 0, 0.03, 0, a, 0.95 - (i % 3) * 0.2, 0.38 * b, 0.05, 0.22));
      if (meyveVar) {
        const s = ms, y = 0.22 * b;
        K.ekle(kure(0.12 * s, 11, 9), olgun ? 0xf5b82e : 0xc5d99a, zincir(T(0, y, 0), S(1, 1.45, 1)), {
          ...P, desen: (p, c) => {
            const a = Math.atan2(p.z, p.x) * 6;
            if (Math.abs(Math.sin(a + p.y * 9)) < 0.18 || Math.abs(Math.sin(a - p.y * 9)) < 0.18) c.multiplyScalar(0.62);
          },
        });
        tepe(6, (i, a) => yaprak(K, 0x2e7d32, 0, y + 0.16 * s, 0, a, 0.35, 0.17 * s, 0.035));
      }
      return 0.6;
    }
    case "karpuz": {
      tepe(4, (i, a) => yuvarlakYaprak(K, YESIL, 0, 0.03, 0, a + 0.7, 0.1, 0.14 * b + 0.02));
      if (meyveVar) {
        const s = ms;
        K.ekle(kure(0.25 * s, 14, 10), 0x2e7d32, zincir(T(0, 0.2 * s, 0.05), RY(0.5), S(1.2, 0.82, 0.95)), {
          ...P, desen: (p, c) => { if (Math.sin(Math.atan2(p.z, p.y) * 7) > 0.2) c.lerp(new THREE.Color(0x9ccc65), olgun ? 0.75 : 0.4); },
        });
      }
      return 0.85;
    }
    case "balkabagi": {
      tepe(4, (i, a) => yuvarlakYaprak(K, i % 2 ? YESIL : 0x43a047, 0, 0.03, 0, a + 0.4, 0.15, 0.16 * b + 0.02));
      if (meyveVar) {
        const s = ms;
        K.ekle(kure(0.24 * s, 16, 9), urun, zincir(T(0, 0.17 * s, 0.04), S(1.15, 0.76, 1.15)), {
          ...P,
          bicim: (p) => { const k = 1 + 0.07 * Math.cos(Math.atan2(p.z, p.x) * 8); p.x *= k; p.z *= k; },
          desen: (p, c) => c.multiplyScalar(0.78 + 0.22 * (0.5 + 0.5 * Math.cos(Math.atan2(p.z, p.x) * 8))),
        });
        K.ekle(silindir(0.025, 0.04, 0.12, 6), 0x6d8b3a, zincir(T(0, 0.34 * s, 0.04), RZ(0.3)), { koyu: 0.7 });
      }
      return 0.9;
    }
    case "mantar": {
      const kapak = olgun ? 0xd9442b : 0xe8a090;
      for (const [x, z, s0] of [[0, 0, 1], [0.17, 0.1, 0.75], [-0.15, 0.13, 0.6]]) {
        const s = s0 * b;
        K.ekle(silindir(0.035 * s, 0.045 * s, 0.16 * s, 7), 0xf5efe2, T(x, 0.08 * s, z), { koyu: 0.75 });
        K.ekle(yarimKure(0.1 * s, 11, 5), kapak, zincir(T(x, 0.15 * s, z), S(1, 0.75, 1)), {
          ...P, desen: (p, c) => { if (hash(new THREE.Vector3(Math.round(p.x * 30), Math.round(p.y * 30), Math.round(p.z * 30))) < 0.16) c.set(0xfafafa); },
        });
      }
      return 0.5;
    }
  }
  return 0.5;
}

// ---------------------------------------------------------------------------
// Meyveler (ağaçta) — yerel köken meyvenin ortası
// ---------------------------------------------------------------------------
export type MeyveSablonu = "elma" | MeyveId;

function meyveKur(K: Kurucu, tur: MeyveSablonu, ham: boolean) {
  const P = { parlak: true, koyu: 0.6 } as const;
  const s = ham ? 0.62 : 1;
  const sap = (y: number) => {
    K.ekle(silindir(0.008, 0.012, 0.07, 4), 0x6d4c41, T(0, y + 0.03, 0), { koyu: 0.8 });
    yaprak(K, YESIL, 0, y + 0.05, 0, 0.8, 1.1, 0.09, 0.035);
  };
  switch (tur) {
    case "elma": {
      // ⚠️ GERÇEK ELMA BİÇİMİ (kullanıcı: *"elma üç boyutlu değil gibi"*): düz küre top gibi
      // duruyordu. Elmayı elma yapan üç şey: üstte SAP ÇUKURU, altta küçük çukur ve ÜSTE doğru
      // genişleyen gövde — torna (lathe) profiliyle. Bir yanı güneşe bakmış gibi sarıya çalar,
      // üstünde açık benekler; sap hafif eğik, yaprağı yana yatık.
      const R = 0.12 * s;
      const profil: Array<[number, number]> = [
        [0, -0.78], [0.2, -0.86], [0.42, -0.9], [0.64, -0.8], [0.84, -0.55], [0.97, -0.18],
        [1, 0.18], [0.95, 0.52], [0.8, 0.78], [0.55, 0.92], [0.3, 0.88], [0.12, 0.74], [0, 0.66],
      ];
      const torna = new THREE.LatheGeometry(profil.map(([r, y]) => new THREE.Vector2(r * R, y * R)), 14);
      const kirmizi = new THREE.Color(0xd8202a), sari = new THREE.Color(0xffc93c), koyuKirmizi = new THREE.Color(0x8e1018);
      K.ekle(torna, ham ? HAM : 0xd8202a, new THREE.Matrix4(), {
        ...P, koyu: 0.72,
        desen: (p, c) => {
          if (ham) { if (p.x > R * 0.3) c.lerp(new THREE.Color(0xd4e157), 0.35); return; }
          // Güneşli yan: sarıya çalan yanak; gölge yan: koyu kırmızı; ara ara açık benek.
          const yan = (p.x * 0.8 + p.z * 0.6) / R;
          c.copy(kirmizi);
          if (yan > 0.25) c.lerp(sari, Math.min(0.45, (yan - 0.25) * 0.6));
          if (yan < -0.4) c.lerp(koyuKirmizi, Math.min(0.5, (-0.4 - yan) * 0.8));
          if (hash(p) < 0.12) c.lerp(new THREE.Color(0xffe0a0), 0.3);
        },
      });
      const ust = R * 0.66;
      K.ekle(silindir(0.009 * s, 0.013 * s, 0.09 * s, 5), 0x5d4037, zincir(T(0.006, ust + 0.04 * s, 0), RZ(-0.25)), { koyu: 0.8 });
      yaprak(K, YESIL, 0.012 * s, ust + 0.06 * s, 0, 0.6, 1.25, 0.12 * s, 0.05 * s);
      return;
    }
    case "portakal":
      K.ekle(kure(0.11 * s, 11, 8), ham ? HAM : 0xff9f1a, new THREE.Matrix4(), { ...P, desen: (p, c) => { if (hash(p) < 0.2) c.multiplyScalar(0.92); } });
      sap(0.1 * s);
      return;
    case "armut":
      K.ekle(kure(0.09 * s, 10, 7), ham ? HAM : 0xc5d94a, T(0, -0.03 * s, 0), P);
      K.ekle(kure(0.062 * s, 9, 6), ham ? HAM : 0xcddc39, T(0, 0.06 * s, 0), P);
      sap(0.11 * s);
      return;
    case "kiraz":
      for (const x of [-0.05, 0.05]) {
        K.ekle(kure(0.055 * s, 9, 6), ham ? HAM : 0xc4152b, T(x, -0.04, 0), P);
        K.ekle(silindir(0.006, 0.006, 0.12, 4), 0x558b2f, zincir(T(x / 2, 0.02, 0), RZ(-x * 6)), { koyu: 0.8 });
      }
      yaprak(K, YESIL, 0, 0.08, 0, 0.5, 1.0, 0.09, 0.035);
      return;
    case "limon":
      K.ekle(kure(0.075 * s, 10, 7), ham ? HAM : 0xffe14d, S(1, 1, 1.4), P);
      for (const z of [-1, 1]) K.ekle(koni(0.025 * s, 0.04 * s, 6), ham ? HAM : 0xffd600, zincir(T(0, 0, z * 0.11 * s), RX(z * Math.PI / 2)), P);
      return;
    case "muz": {
      K.ekle(silindir(0.015, 0.02, 0.16, 5), 0x6d8b3a, T(0, 0.02, 0), { koyu: 0.8 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const egri = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -0.04, 0), new THREE.Vector3(Math.cos(a) * 0.12, -0.12, Math.sin(a) * 0.12), new THREE.Vector3(Math.cos(a) * 0.1, 0.06, Math.sin(a) * 0.1));
        K.ekle(new THREE.TubeGeometry(egri, 6, 0.028 * s, 5, false), ham ? HAM : 0xffd23f, new THREE.Matrix4(), P);
      }
      return;
    }
  }
}

// ---------------------------------------------------------------------------
// Diğerleri: bal kavanozu, fidan, boş yer tümseği, hayvan ürünleri, şenlik avı
// ---------------------------------------------------------------------------
export type DigerSablon = "bal" | "fidan" | "tumsek" | "yumurta" | "sut" | "yun" | "av0" | "av1" | "av2" | "av3" | "saman"
  | "cicekK" | "mantarK" | "kestane" | "kazi" | "kozalak" | "kuruDal" | "parasut";

function digerKur(K: Kurucu, tur: DigerSablon): number {
  const P = { parlak: true, koyu: 0.62 } as const;
  switch (tur) {
    case "bal":
      K.ekle(silindir(0.11, 0.12, 0.16, 12), 0xf0a020, T(0, 0.08, 0), { ...P, koyu: 0.7 });
      K.ekle(silindir(0.125, 0.125, 0.035, 12), 0xfff3e0, T(0, 0.175, 0), { koyu: 0.85 });
      K.ekle(kure(0.04, 8, 6), 0xffb300, T(0.08, 0.13, 0.08), P);
      return 0;
    case "fidan":
      K.ekle(silindir(0.025, 0.035, 0.5, 6), 0x8d6e63, T(0, 0.25, 0), { koyu: 0.7 });
      for (let i = 0; i < 5; i++) yuvarlakYaprak(K, i % 2 ? YESIL : ACIK_YESIL, 0, 0.42 + (i % 2) * 0.06, 0, i * 1.26, 0.45, 0.13);
      return 0.45;
    case "tumsek":
      K.ekle(kure(0.28, 10, 4), TOPRAK, S(1, 0.22, 1), { koyu: 0.8 });
      return 0;
    case "yumurta":
      K.ekle(kure(0.075, 11, 8), 0xfff3e0, S(1, 1.28, 1), { ...P, koyu: 0.75 });
      return 0;
    case "sut":
      K.ekle(silindir(0.06, 0.065, 0.15, 12), 0xfafafa, T(0, 0, 0), { ...P, koyu: 0.7 });
      K.ekle(silindir(0.035, 0.06, 0.05, 12), 0xfafafa, T(0, 0.1, 0), P);
      K.ekle(silindir(0.037, 0.037, 0.03, 12), 0x42a5f5, T(0, 0.14, 0), P);
      K.ekle(silindir(0.0605, 0.0655, 0.04, 12), 0x90caf9, T(0, -0.02, 0), P);
      return 0;
    case "yun":
      K.ekle(kure(0.09, 12, 9), 0xf48fb1, new THREE.Matrix4(), {
        ...P, desen: (p, c) => { if (Math.abs(Math.sin(p.y * 70 + Math.atan2(p.z, p.x) * 2)) < 0.3) c.multiplyScalar(0.8); },
      });
      return 0;
    case "av0": // 🌸 çiçek
      boru(K, YESIL, 0, -0.25, 0, 0, 0, 0.25, 0.012);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        K.ekle(kure(1, 8, 5), 0xf8bbd0, zincir(RX(Math.PI / 2), T(Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0), RZ(a), S(0.07, 0.045, 0.022)), P);
      }
      K.ekle(kure(0.035, 8, 6), 0xffd54f, T(0, 0, 0.01), P);
      return 0;
    case "av1": // 🐚 deniz kabuğu
      K.ekle(new THREE.SphereGeometry(0.15, 14, 6, 0, Math.PI, 0, Math.PI / 2), 0xffccbc, zincir(RX(-Math.PI / 2), S(1, 1, 0.35)), {
        ...P, desen: (p, c) => c.multiplyScalar(0.78 + 0.22 * Math.abs(Math.cos(Math.atan2(p.y, p.x) * 6))),
      });
      K.ekle(kure(0.035, 8, 5), 0xffab91, T(0, -0.01, 0), P);
      return 0;
    case "av2": // 🍁 yaprak
      boru(K, 0x8d6e63, 0, -0.18, 0, 0, 0, 0.12, 0.01);
      for (let i = -2; i <= 2; i++) yaprak(K, i % 2 ? 0xe65100 : 0xf57c00, 0, -0.06, 0, Math.PI / 2, i * 0.55, 0.17 - Math.abs(i) * 0.02, 0.05, 0.2);
      return 0;
    case "av3": // ❄️ kar tanesi
      for (let i = 0; i < 3; i++) {
        K.ekle(silindir(0.012, 0.012, 0.3, 5), 0xe3f2fd, zincir(RZ((i / 3) * Math.PI)), P);
        for (const u of [-1, 1]) for (const v of [-1, 1]) {
          K.ekle(silindir(0.008, 0.008, 0.07, 4), 0xbbdefb, zincir(RZ((i / 3) * Math.PI), T(0, u * 0.09, 0), RZ(v * 0.7), T(0, u * 0.03, 0)), P);
        }
      }
      return 0;
    case "cicekK": { // 🌼 kır çiçeği: sarı taç yapraklar, turuncu göbek, iki yaprak
      boru(K, YESIL, 0, 0, 0, 0, 0, 0.3, 0.014);
      for (const a of [0.4, 3.5]) yuvarlakYaprak(K, ACIK_YESIL, 0, 0.1, 0, a, -0.5, 0.08);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        K.ekle(kure(1, 8, 5), 0xffe066, zincir(T(0, 0.31, 0), RY(a), T(0.07, 0, 0), S(0.065, 0.02, 0.035)), P);
      }
      K.ekle(kure(0.04, 8, 6), 0xff9800, zincir(T(0, 0.32, 0), S(1, 0.6, 1)), P);
      return 0.4;
    }
    case "mantarK": // 🍄 kırmızı şapkalı, beyaz benekli yabani mantar
      K.ekle(silindir(0.045, 0.06, 0.16, 10), 0xfff8e1, T(0, 0.08, 0), { koyu: 0.75 });
      K.ekle(yarimKure(0.15, 14, 7), 0xe53935, zincir(T(0, 0.15, 0), S(1, 0.75, 1)), {
        ...P, desen: (p, c) => { if (hash(p.clone().multiplyScalar(4).floor()) < 0.18 && p.y > 0.03) c.setRGB(1, 1, 0.95); },
      });
      return 0;
    case "kestane": // 🌰 parlak kahve, açık tepeli
      K.ekle(kure(0.1, 12, 9), 0x8d4a2b, S(1, 0.9, 0.85), { ...P, koyu: 0.7 });
      K.ekle(kure(0.045, 10, 6), 0xd7b98e, zincir(T(0, 0.075, 0), S(1.6, 0.5, 1.4)), { koyu: 0.9 });
      return 0;
    case "kozalak": // ✨ altın kozalak (Fısıltı Ormanı): üst üste daralan pullu dilimler
      for (let i = 0; i < 4; i++) K.ekle(silindir(0.05 + (3 - i) * 0.02, 0.07 + (3 - i) * 0.025, 0.09, 8), 0xf2c230, T(0, 0.05 + i * 0.075, 0), { ...P, koyu: 0.8 });
      K.ekle(silindir(0.012, 0.02, 0.08, 5), 0x8d6a2b, T(0, 0.36, 0), { koyu: 0.9 });
      return 0;
    case "kuruDal": {
      // 🪵 Meyve yağmurunun "toplanmayacak" şeyi (bomba yerine — şiddetsiz): kuru, eğri bir dal,
      // iki kısa çatal ve iki KAHVERENGİ kuru yaprak. Yeşil hiçbir şey yok: meyveden bir bakışta ayrılsın.
      const DAL = 0x6b4a2e;
      K.ekle(silindir(0.022, 0.032, 0.62, 6), DAL, RZ(Math.PI / 2 - 0.25), { koyu: 0.75 });
      K.ekle(silindir(0.014, 0.02, 0.22, 5), DAL, zincir(T(0.1, 0.07, 0), RZ(-0.7)), { koyu: 0.75 });
      K.ekle(silindir(0.012, 0.018, 0.18, 5), DAL, zincir(T(-0.14, -0.02, 0.02), RZ(0.9), RX(0.4)), { koyu: 0.75 });
      yaprak(K, 0x9a6b3a, 0.2, 0.15, 0.02, 0.4, 0.5, 0.12, 0.05);
      yaprak(K, 0x8a5a30, -0.2, 0.06, -0.02, 2.6, 0.7, 0.1, 0.045);
      return 0;
    }
    case "parasut": {
      // 🍃 Meyvenin YAPRAK PARAŞÜTÜ: iki yaprak pervane gibi çapraz — dönerek süzülür (akçaağaç
      // tohumu). Çocuğa meyvenin neden YAVAŞ düştüğünü gösterir. Köken pervanenin ortası.
      for (const a of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) yaprak(K, a % Math.PI === 0 ? 0x66bb6a : 0x43a047, 0, 0, 0, a, 1.45, 0.24, 0.1, 0.25);
      K.ekle(silindir(0.012, 0.012, 0.12, 4), 0x5d4037, T(0, -0.06, 0), { koyu: 0.8 });
      return 0;
    }
    case "kazi": // ✖ hazine: toprak tümseği + üstünde koyu çapraz
      K.ekle(kure(0.3, 10, 4), TOPRAK, S(1, 0.2, 1), { koyu: 0.8 });
      for (const a of [Math.PI / 4, -Math.PI / 4]) K.ekle(new THREE.BoxGeometry(0.46, 0.04, 0.1), 0xc62828, zincir(T(0, 0.07, 0), RY(a)), { koyu: 0.95 });
      return 0;
    case "saman":
      // Saman balyası: yuvarlatılmış kutu + iki ip.
      K.ekle(new THREE.BoxGeometry(0.5, 0.32, 0.36, 2, 2, 2), 0xe8c35a, T(0, 0.16, 0), {
        koyu: 0.72, desen: (p, c) => { if (hash(p) < 0.25) c.multiplyScalar(0.88); },
      });
      for (const x of [-0.12, 0.12]) K.ekle(new THREE.BoxGeometry(0.03, 0.33, 0.37), 0xa1887f, T(x, 0.16, 0), { koyu: 0.8 });
      return 0.6;
  }
  return 0;
}

// ---------------------------------------------------------------------------
// Ev eşyaları (evin içi) — bloklu ama hacimli; köken eşyanın taban ortası.
// ---------------------------------------------------------------------------
export type EsyaSablon =
  | "yatak" | "kitaplik" | "mutfak" | "masa" | "hediye" | "hediyeAcik" | "koltuk" | "saksi"
  | "ayicik" | "piyano" | "akvaryumSehpa" | "raf" | "kupa" | "minder" | "hali" | "lamba" | "balik"
  | "kuyu" | "kulucka" | "tabela" | "civciv" | "yemlik";

const kutu = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const AHSAP = 0x9c6b43, KOYU_AHSAP = 0x6d4c41;

function esyaKur(K: Kurucu, tur: EsyaSablon) {
  const P = { parlak: true, koyu: 0.7 } as const;
  const M = { koyu: 0.72 } as const;
  switch (tur) {
    case "yatak": // 1.5 × 2.45, başı -z (arka duvar)
      K.ekle(kutu(1.5, 0.3, 2.45), AHSAP, T(0, 0.15, 0), M);
      K.ekle(kutu(1.5, 0.85, 0.12), KOYU_AHSAP, T(0, 0.42, -1.17), M);
      K.ekle(kutu(1.5, 0.5, 0.1), KOYU_AHSAP, T(0, 0.25, 1.18), M);
      K.ekle(kutu(1.38, 0.16, 2.3), 0xfafafa, T(0, 0.38, 0), { koyu: 0.85 });
      K.ekle(new THREE.BoxGeometry(1.42, 0.13, 1.45, 1, 1, 12), 0x64b5f6, T(0, 0.47, 0.42), { ...M, desen: (p, c) => { if (Math.sin(p.z * 18) > 0.6) c.multiplyScalar(0.86); } });
      K.ekle(kure(0.3, 10, 6), 0xffffff, zincir(T(0, 0.52, -0.82), S(1.6, 0.4, 0.75)), { koyu: 0.85 });
      return;
    case "kitaplik": { // 1.2 × 0.55, 2 m
      K.ekle(kutu(1.2, 2.0, 0.08), KOYU_AHSAP, T(0, 1.0, -0.24), M);
      for (const x of [-0.58, 0.58]) K.ekle(kutu(0.06, 2.0, 0.55), AHSAP, T(x, 1.0, 0), M);
      const renkler = [0xe53935, 0x1e88e5, 0x43a047, 0xfdd835, 0x8e24aa, 0xfb8c00, 0x00897b];
      for (let r = 0; r < 4; r++) {
        const y = 0.05 + r * 0.5;
        K.ekle(kutu(1.12, 0.05, 0.52), AHSAP, T(0, y, 0), M);
        let x = -0.5;
        for (let i = 0; x < 0.48; i++) {
          const w = 0.09 + ((i * 7 + r * 3) % 4) * 0.025, h = 0.3 + ((i * 5 + r) % 3) * 0.06;
          K.ekle(kutu(w, h, 0.36), renkler[(i + r * 2) % renkler.length], T(x + w / 2, y + 0.025 + h / 2, 0.02), { koyu: 0.78 });
          x += w + 0.015;
        }
      }
      K.ekle(kutu(1.2, 0.06, 0.55), AHSAP, T(0, 2.0, 0), M);
      return;
    }
    case "mutfak": { // 1.95 × 0.95
      K.ekle(kutu(1.95, 0.85, 0.9), 0xeceff1, T(0, 0.425, 0), { koyu: 0.8 });
      K.ekle(kutu(2.0, 0.07, 0.97), 0xbcaaa4, T(0, 0.885, 0), M);
      for (const x of [-0.65, 0.0, 0.65]) K.ekle(kutu(0.56, 0.62, 0.03), 0x90caf9, T(x, 0.4, 0.46), M);
      // Ocak: koyu tabla + iki göz + kırmızı tencere.
      K.ekle(kutu(0.8, 0.03, 0.7), 0x37474f, T(-0.5, 0.93, 0), M);
      for (const x of [-0.7, -0.3]) K.ekle(silindir(0.13, 0.13, 0.02, 12), 0x212121, T(x, 0.95, 0.05), M);
      K.ekle(silindir(0.15, 0.13, 0.2, 12), 0xe53935, T(-0.7, 1.06, 0.05), P);
      K.ekle(silindir(0.155, 0.155, 0.02, 12), 0xc62828, T(-0.7, 1.17, 0.05), P);
      // Lavabo + musluk, raf + kavanozlar.
      K.ekle(kutu(0.5, 0.04, 0.45), 0xb0bec5, T(0.55, 0.93, 0.05), P);
      K.ekle(silindir(0.02, 0.02, 0.25, 6), 0x90a4ae, zincir(T(0.55, 1.05, -0.25)), P);
      K.ekle(kutu(1.6, 0.05, 0.3), AHSAP, T(0.1, 1.75, -0.3), M);
      [0xffb74d, 0x81c784, 0xf06292, 0xfff176].forEach((r, i) => K.ekle(silindir(0.08, 0.08, 0.2, 8), r, T(-0.45 + i * 0.32, 1.88, -0.3), P));
      return;
    }
    case "masa": { // yuvarlak masa + iki tabure + meyve kâsesi
      K.ekle(silindir(0.6, 0.6, 0.07, 18), AHSAP, T(0, 0.72, 0), M);
      K.ekle(silindir(0.08, 0.12, 0.7, 8), KOYU_AHSAP, T(0, 0.35, 0), M);
      for (const x of [-0.85, 0.85]) {
        K.ekle(silindir(0.24, 0.24, 0.07, 12), 0xffb74d, T(x, 0.45, 0), M);
        K.ekle(silindir(0.05, 0.07, 0.42, 6), KOYU_AHSAP, T(x, 0.21, 0), M);
      }
      K.ekle(yarimKure(0.2, 12, 5), 0xfafafa, zincir(T(0, 0.92, 0), RX(Math.PI)), P);
      [[0.06, 0xd32f2f], [-0.07, 0xff9f1a], [0.0, 0xffd23f]].forEach(([x, r], i) => K.ekle(kure(0.08, 9, 6), r, T(x, 0.86 + (i === 2 ? 0.08 : 0), i === 2 ? 0.02 : 0.05), P));
      return;
    }
    case "hediye":
      K.ekle(kutu(0.55, 0.45, 0.55), 0xe53935, T(0, 0.225, 0), P);
      K.ekle(kutu(0.6, 0.1, 0.6), 0xef5350, T(0, 0.5, 0), P);
      K.ekle(kutu(0.1, 0.56, 0.62), 0xffd54f, T(0, 0.28, 0), P);
      K.ekle(kutu(0.62, 0.56, 0.1), 0xffd54f, T(0, 0.28, 0), P);
      for (const a of [-0.6, 0.6]) K.ekle(kure(0.12, 9, 6), 0xffca28, zincir(T(Math.sin(a) * 0.12, 0.62, 0), RZ(a), S(1, 0.55, 0.6)), P);
      return;
    case "hediyeAcik":
      K.ekle(kutu(0.55, 0.03, 0.55), 0xc62828, T(0, 0.015, 0), M);
      for (const [x, z, w, d] of [[0, -0.26, 0.55, 0.03], [0, 0.26, 0.55, 0.03], [-0.26, 0, 0.03, 0.55], [0.26, 0, 0.03, 0.55]] as const) {
        K.ekle(kutu(w, 0.42, d), 0xe53935, T(x, 0.21, z), M);
      }
      K.ekle(kutu(0.6, 0.1, 0.6), 0xef5350, zincir(T(0.48, 0.2, 0.1), RZ(-1.2)), M);
      return;
    case "koltuk": // 0.95 × 1.7, odaya (+x) bakar
      K.ekle(kutu(0.85, 0.4, 1.6), 0x8e24aa, T(0, 0.2, 0), M);
      K.ekle(kutu(0.25, 0.85, 1.6), 0x7b1fa2, T(-0.33, 0.48, 0), M);
      for (const z of [-0.72, 0.72]) K.ekle(kutu(0.85, 0.6, 0.18), 0x7b1fa2, T(0, 0.32, z), M);
      for (const z of [-0.33, 0.33]) K.ekle(kure(0.3, 10, 6), 0xab47bc, zincir(T(0.05, 0.47, z), S(1.2, 0.35, 1.05)), { koyu: 0.8 });
      return;
    case "saksi":
      K.ekle(silindir(0.25, 0.18, 0.38, 12), 0xd84315, T(0, 0.19, 0), P);
      K.ekle(silindir(0.27, 0.27, 0.06, 12), 0xbf360c, T(0, 0.38, 0), M);
      for (let i = 0; i < 9; i++) yaprak(K, i % 2 ? YESIL : KOYU_YESIL, 0, 0.38, 0, i * 0.7, 0.35 + (i % 3) * 0.2, 0.55, 0.11, 0.2);
      return;
    case "ayicik":
      K.ekle(kure(0.17, 10, 8), 0xa1887f, zincir(T(0, 0.17, 0), S(1, 1.1, 0.9)), M);
      K.ekle(kure(0.14, 10, 8), 0xa1887f, T(0, 0.42, 0), M);
      for (const x of [-0.1, 0.1]) {
        K.ekle(kure(0.05, 8, 6), 0x8d6e63, T(x, 0.54, 0), M);
        K.ekle(kure(0.07, 8, 6), 0x8d6e63, T(x * 1.9, 0.2, 0.06), M);
        K.ekle(kure(0.07, 8, 6), 0x8d6e63, T(x * 1.2, 0.05, 0.1), M);
        K.ekle(kure(0.018, 6, 4), 0x212121, T(x * 0.45, 0.45, 0.13), P);
      }
      K.ekle(kure(0.055, 8, 6), 0xd7ccc8, T(0, 0.4, 0.12), M);
      K.ekle(kure(0.022, 6, 4), 0x3e2723, T(0, 0.42, 0.17), P);
      return;
    case "piyano": // 0.7 × 1.65, sağ duvara yaslı, odaya (−x) bakar
      K.ekle(kutu(0.55, 1.15, 1.6), 0x3e2723, T(0.05, 0.575, 0), P);
      K.ekle(kutu(0.3, 0.08, 1.45), 0xfafafa, T(-0.33, 0.78, 0), { koyu: 0.9 });
      for (let i = 0; i < 9; i++) if (i % 7 !== 2 && i % 7 !== 6) K.ekle(kutu(0.16, 0.05, 0.06), 0x212121, T(-0.27, 0.84, -0.62 + i * 0.155), P);
      K.ekle(kutu(0.25, 0.65, 1.5), 0x4e342e, T(-0.23, 0.33, 0), M);
      return;
    case "akvaryumSehpa": // 0.9 × 1.0
      K.ekle(kutu(0.9, 0.5, 1.0), AHSAP, T(0, 0.25, 0), M);
      K.ekle(kutu(0.86, 0.06, 0.96), 0xffe082, T(0, 0.53, 0), { koyu: 0.85 });
      for (let i = 0; i < 4; i++) yaprak(K, i % 2 ? YESIL : 0x26a69a, (i - 1.5) * 0.18, 0.55, -0.2 + (i % 2) * 0.3, i, 0.1, 0.4, 0.05);
      return;
    case "raf":
      K.ekle(kutu(0.3, 0.06, 1.1), AHSAP, T(0, 0, 0), M);
      for (const z of [-0.4, 0.4]) K.ekle(kutu(0.06, 0.22, 0.06), KOYU_AHSAP, T(0.1, -0.13, z), M);
      return;
    case "kupa":
      K.ekle(kutu(0.14, 0.05, 0.14), 0x8d6e63, T(0, 0.025, 0), M);
      K.ekle(silindir(0.025, 0.04, 0.08, 8), 0xffc107, T(0, 0.09, 0), P);
      K.ekle(silindir(0.08, 0.04, 0.12, 10), 0xffd54f, T(0, 0.19, 0), P);
      for (const x of [-1, 1]) K.ekle(new THREE.TorusGeometry(0.035, 0.01, 4, 8), 0xffca28, zincir(T(x * 0.085, 0.2, 0), RY(Math.PI / 2)), P);
      return;
    case "minder":
      K.ekle(silindir(0.42, 0.45, 0.14, 16), 0xe57373, T(0, 0.07, 0), M);
      K.ekle(silindir(0.32, 0.32, 0.08, 16), 0xffcdd2, T(0, 0.13, 0), { koyu: 0.85 });
      return;
    case "hali":
      // ⚠️ Desen köşe rengiyle çizilir: kutu bölünmezse yalnız 8 köşesi olur ve hepsi "kenar".
      K.ekle(new THREE.BoxGeometry(3.0, 0.025, 1.8, 24, 1, 14), 0xc0392b, T(0, 0.012, 0), {
        koyu: 1, desen: (p, c) => {
          const kenar = Math.abs(p.x) > 1.32 || Math.abs(p.z) > 0.72;
          if (kenar) c.set(0xf5cba7); else if (Math.sin(p.x * 9) * Math.sin(p.z * 9) > 0.5) c.multiplyScalar(0.8);
        },
      });
      return;
    case "lamba":
      K.ekle(silindir(0.15, 0.18, 0.05, 10), KOYU_AHSAP, T(0, 0.025, 0), M);
      K.ekle(silindir(0.025, 0.025, 1.3, 6), KOYU_AHSAP, T(0, 0.67, 0), M);
      K.ekle(silindir(0.14, 0.26, 0.3, 12), 0xfff59d, T(0, 1.42, 0), { koyu: 0.95 });
      return;
    case "kuyu": { // taş bilezik + su + iki direk + çatı + kova (köken: kuyunun ortası)
      const tas = 0x9e9e9e;
      K.ekle(silindir(0.62, 0.66, 0.6, 14, ), tas, T(0, 0.3, 0), {
        koyu: 0.6, desen: (p, c) => { if ((Math.floor(Math.atan2(p.z, p.x) * 3) + Math.floor(p.y * 9)) % 2) c.multiplyScalar(0.84); },
      });
      K.ekle(silindir(0.5, 0.5, 0.04, 14), 0x29b6f6, T(0, 0.5, 0), P);
      for (const x of [-0.6, 0.6]) K.ekle(kutu(0.12, 1.5, 0.12), KOYU_AHSAP, T(x, 0.75, 0), M);
      K.ekle(silindir(0.05, 0.05, 1.3, 6), AHSAP, zincir(T(0, 1.25, 0), RZ(Math.PI / 2)), M);
      for (const s of [-1, 1]) K.ekle(kutu(1.6, 0.06, 0.62), 0xc62828, zincir(T(0, 1.68, s * 0.24), RX(s * 0.55)), M);
      K.ekle(silindir(0.008, 0.008, 0.45, 4), 0x6d4c41, T(0.1, 1.0, 0), M);
      K.ekle(silindir(0.11, 0.08, 0.16, 10), 0x90a4ae, T(0.1, 0.72, 0), P);
      return;
    }
    case "kulucka": { // küçük sarı kulübe, saman çatı, önünde yuva + yumurtalar
      K.ekle(kutu(1.3, 0.9, 1.1), 0xffe082, T(0, 0.45, -0.2), { koyu: 0.75 });
      for (const s of [-1, 1]) K.ekle(kutu(1.5, 0.08, 0.8), 0xd4b04a, zincir(T(0, 1.05, -0.2 + s * 0.3), RX(s * 0.7)), {
        koyu: 0.7, desen: (p, c) => { if (hash(p) < 0.3) c.multiplyScalar(0.85); },
      });
      K.ekle(kutu(0.4, 0.5, 0.05), 0x6d4c41, T(0, 0.25, 0.36), M);
      K.ekle(silindir(0.36, 0.3, 0.12, 14), 0xd4b04a, T(0, 0.06, 0.75), { koyu: 0.7, desen: (p, c) => { if (hash(p) < 0.35) c.multiplyScalar(0.8); } });
      for (const [x, z] of [[-0.1, 0.72], [0.1, 0.78], [0.0, 0.62]]) K.ekle(kure(0.07, 9, 7), 0xfff3e0, zincir(T(x, 0.16, z), S(1, 1.25, 1)), P);
      return;
    }
    case "civciv":
      K.ekle(kure(0.11, 10, 8), 0xffeb3b, T(0, 0.11, 0), P);
      K.ekle(kure(0.08, 9, 7), 0xffee58, T(0, 0.27, 0.04), P);
      K.ekle(koni(0.03, 0.06, 6), 0xff9800, zincir(T(0, 0.27, 0.14), RX(Math.PI / 2)), P);
      for (const x of [-0.04, 0.04]) K.ekle(kure(0.014, 6, 4), 0x212121, T(x, 0.3, 0.1), P);
      return;
    case "tabela": { // "burası yapı yeri": direk + tahta levha + üstünde çekiç
      K.ekle(kutu(0.1, 0.9, 0.1), KOYU_AHSAP, T(0, 0.45, 0), M);
      K.ekle(kutu(0.7, 0.42, 0.06), AHSAP, T(0, 0.85, 0.06), M);
      K.ekle(kutu(0.07, 0.38, 0.05), 0x8d6e63, zincir(T(0, 0.86, 0.13), RZ(-0.7)), M);
      K.ekle(kutu(0.22, 0.09, 0.08), 0x78909c, zincir(T(0.1, 0.98, 0.13), RZ(-0.7)), P);
      return;
    }
    case "yemlik": // ağıldaki yemlik; içinde saman (tok gün dolu)
      K.ekle(kutu(1.4, 0.3, 0.5), AHSAP, T(0, 0.15, 0), M);
      K.ekle(kutu(1.25, 0.12, 0.38), 0xe8c35a, T(0, 0.3, 0), { koyu: 0.8, desen: (p, c) => { if (hash(p) < 0.3) c.multiplyScalar(0.85); } });
      return;
    case "balik": // akvaryumda yüzer (renk örnekten gelir — burada beyaz)
      K.ekle(kure(0.07, 9, 6), 0xffffff, S(1.5, 1, 0.6), P);
      K.ekle(koni(0.05, 0.08, 5), 0xffffff, zincir(T(-0.13, 0, 0), RZ(Math.PI / 2), S(1, 1, 0.35)), P);
      return;
  }
}

// ---------------------------------------------------------------------------
// Önbellek
// ---------------------------------------------------------------------------
const _onbellek = new Map<string, Sablon>();
function al(anahtar: string, kur: (K: Kurucu) => number): Sablon {
  let s = _onbellek.get(anahtar);
  if (!s) { const K = new Kurucu(); s = K.bitir(kur(K)); _onbellek.set(anahtar, s); }
  return s;
}
export const ekinSablonu = (tur: EkinId, evre: number) => al(`ekin:${tur}:${evre}`, (K) => ekinKur(K, tur, evre));
export const meyveSablonu = (tur: MeyveSablonu, ham = false) => al(`meyve:${tur}:${ham ? 1 : 0}`, (K) => { meyveKur(K, tur, ham); return 0; });
export const digerSablon = (tur: DigerSablon) => al(`diger:${tur}`, (K) => digerKur(K, tur));
export const esyaSablon = (tur: EsyaSablon) => al(`esya:${tur}`, (K) => { esyaKur(K, tur); return 0; });

/** Şablonun üçgen sayısı (ölçüm/bekçi). */
export const ucgenSayisi = (s: Sablon) => (s.mat.pos.length + s.parlak.pos.length) / 9;

// ---------------------------------------------------------------------------
// Dünya geometrisi: şablonları yerlerine kopyalar (döndürür, ölçekler).
// ---------------------------------------------------------------------------
export class ModelDunyasi {
  private m = { pos: [] as number[], nor: [] as number[], renk: [] as number[], sal: [] as number[] };
  private p = { pos: [] as number[], nor: [] as number[], renk: [] as number[], sal: [] as number[] };
  private g = { pos: [] as number[], uv: [] as number[] };

  /**
   * Şablonu (x, y, z)'ye koy. `aci` Y ekseni dönüşü, `olcek` boy. `sallanir`:
   * rüzgârda uçları oynar (yerdeki bitki evet, ağaçtaki meyve hafif, kavanoz hayır).
   */
  koy(s: Sablon, x: number, y: number, z: number, aci = 0, olcek = 1, sallanir = 1) {
    const c = Math.cos(aci), sn = Math.sin(aci);
    const kopyala = (k: Tampon3, h: { pos: number[]; nor: number[]; renk: number[]; sal: number[] }) => {
      for (let i = 0; i < k.pos.length; i += 3) {
        const lx = k.pos[i] * olcek, ly = k.pos[i + 1] * olcek, lz = k.pos[i + 2] * olcek;
        h.pos.push(x + lx * c + lz * sn, y + ly, z - lx * sn + lz * c);
        const nx = k.nor[i], nz = k.nor[i + 2];
        h.nor.push(nx * c + nz * sn, k.nor[i + 1], -nx * sn + nz * c);
        h.renk.push(k.renk[i], k.renk[i + 1], k.renk[i + 2]);
        // Kök sabit, uç sallanır: yerel yükseklikle artar.
        h.sal.push(sallanir * Math.min(1, Math.max(0, ly / 0.9)) ** 1.3);
      }
    };
    kopyala(s.mat, this.m);
    kopyala(s.parlak, this.p);
    if (s.golge > 0) this.golge(x, y, z, s.golge * olcek);
  }

  /** Yere yumuşak temas gölgesi (dörtgen). */
  golge(x: number, y: number, z: number, cap: number) {
    const r = cap / 2, yy = y + 0.012;
    this.g.pos.push(x - r, yy, z + r, x + r, yy, z + r, x + r, yy, z - r, x - r, yy, z + r, x + r, yy, z - r, x - r, yy, z - r);
    this.g.uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  }

  private static geo(h: { pos: number[]; nor: number[]; renk: number[]; sal: number[] }): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(h.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(h.nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(h.renk, 3));
    g.setAttribute("salinim", new THREE.Float32BufferAttribute(h.sal, 1));
    g.computeBoundingSphere();
    return g;
  }
  bitkiGeo() { return ModelDunyasi.geo(this.m); }
  urunGeo() { return ModelDunyasi.geo(this.p); }
  golgeGeo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.g.pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.g.uv, 2));
    g.computeBoundingSphere();
    return g;
  }
  get ucgen() { return (this.m.pos.length + this.p.pos.length) / 9; }
}

/** Tek bir şablonun (hareketli eşya için) geometrisi — InstancedMesh'e verilir. */
export function sablonGeo(s: Sablon): THREE.BufferGeometry {
  const D = new ModelDunyasi();
  D.koy({ ...s, golge: 0 }, 0, 0, 0, 0, 1, 0);
  // Mat ve parlak tek geometride (hareketli küçük eşyada iki malzemeye gerek yok).
  const a = D.bitkiGeo(), b = D.urunGeo();
  const g = new THREE.BufferGeometry();
  for (const ad of ["position", "normal", "color"]) {
    const x = a.getAttribute(ad).array as Float32Array, y = b.getAttribute(ad).array as Float32Array;
    const z = new Float32Array(x.length + y.length); z.set(x); z.set(y, x.length);
    g.setAttribute(ad, new THREE.BufferAttribute(z, 3));
  }
  a.dispose(); b.dispose();
  g.computeBoundingSphere();
  return g;
}

// ---------------------------------------------------------------------------
// Malzemeler: perde (karakter arkada kalınca delik) + RÜZGÂR (uç sallanır).
// ---------------------------------------------------------------------------
export interface RuzgarUniform { uRuzgar: { value: number } }

/**
 * 🍎 MEYVEYE HACİM (kullanıcı, 8 Kasım 2026: *"elmalar 3 boyutlu olsun, diğer meyveler de"*).
 * Sahnenin ORTAM ışığı güçlü (2.0 — pastel dünya soluk durmasın diye) ve yönlü ışıktan büyük:
 * meyvenin gölgede kalan yanı ışıklı yanı kadar aydınlık çıkıyor, kırmızı elma ekranda düz
 * bir disk gibi duruyordu (5 ve 8 Kasım ekran görüntüleri). Meyve malzemesinde ortam payı
 * kısılır (`MEYVE_ORTAM`), yönlü ışık olduğu gibi kalır, kenara ince bir ışık halkası eklenir
 * (`MEYVE_KENAR`, Fresnel): gölgeli yan koyu, ışıklı yan parlak + parlama noktası → TOP gibi
 * okunur. Ortam kısıldığı için genel parlaklık düşmesin diye renk `MEYVE_PARLAK` ile çarpılır.
 */
export const MEYVE_ORTAM = 0.45, MEYVE_KENAR = 0.3, MEYVE_PARLAK = 1.25;
export function meyveMalzemesi(o: THREE.MeshPhongMaterialParameters = {}): THREE.MeshPhongMaterial {
  const m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x6a6a6a, ...o });
  m.color.multiplyScalar(MEYVE_PARLAK);
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
  reflectedLight.indirectDiffuse *= ${MEYVE_ORTAM.toFixed(3)};`)
      .replace("#include <opaque_fragment>", `{
  float meyveKenar = pow( 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 ), 2.2 );
  outgoingLight += meyveKenar * ${MEYVE_KENAR.toFixed(3)};
}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `ciftlik-meyve-3b-${o.vertexColors === false ? 0 : 1}`;
  return m;
}

/** Dünya malzemesine perdeyi takar, üstüne rüzgâr ekler (sıra önemli: perde önce). */
export function bitkiMalzemesiKur(mat: THREE.Material, perde: PerdeUniform, ruzgar: RuzgarUniform) {
  perdeTak(mat, perde);
  const perdeKur = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    perdeKur.call(mat, sh, r);
    sh.uniforms.uRuzgar = ruzgar.uRuzgar;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float salinim;\nuniform float uRuzgar;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
  float rzFaz = uRuzgar * 1.7 + position.x * 0.9 + position.z * 1.3;
  transformed.x += sin(rzFaz) * 0.05 * salinim;
  transformed.z += sin(rzFaz * 0.71 + 1.7) * 0.035 * salinim;`,
      );
  };
  mat.customProgramCacheKey = () => "ciftlik-perde-ruzgar";
  mat.needsUpdate = true;
}
