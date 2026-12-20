// 🌳 Elifbâ Partisi yol kenarı: yumuşak çimen tepeler, üstünde AZ sayıda iri ağaç, seyrek ot ve çiçek.
//
// Kullanıcı, 13 Aralık 2026: önce "sağ sol aşırı az şeyler var", sonra kalabalık sürüme "Bu sefer de iğrenç olmuş.
// Dop dolu bir sürü şey... Benim Survival Akademi oyun var. Onun fotoğraflarına bak... Ağaçlar ne kadar iğrenç."
// Hedef o fotoğraflardaki görünüm: SAKİN ve FERAH. Kalabalık (çit, tabela, tarla, anıt yapı, gölet, balon) söküldü.
//
// Kurallar (bekçi `partiCevre.test.ts`, oyunla aynı dizilimi kullanır):
//  - hiçbir şey yola `roadHalf + 1.2`den yakın durmaz; `roadHalf + 3.5` içinde yol düzeyini (y = 0) aşan şey olmaz
//    (yere dikilen her şey zaten 3.5'in dışına konur; zemin o payda −1'de düzdür);
//  - dizilim saf işlevdir (`karma`), aynı girdi aynı dünyayı verir.
//
// Çizim: zemin tek parça yükseklik ağıdır (kutu değil; yumuşak tepe). Kutular örnekleme yerine tek geometriye
// işlenir, çünkü benekli doku dünya ölçüsünde döşenmeli (ölçeklenen kutuda doku uzardı). Kamera hep ileri bakar:
// kutunun yalnız üst, kameraya bakan ve yola bakan yüzü çizilir. Parkur dilimlere bölünür, görüş dışı dilim çizilmez.
import * as THREE from "three";
import { karma } from "./_parcacik";
import type { PartiTemaAd } from "./_partiTema";
import { CEVRE_PALET, type Agirlikli } from "./_partiCevrePalet";
import { AGAC, UZAK_AGAC, buzSutunu, cicekObegi, ev, kaya, otObegi, type CevreParca, type Kalip } from "./_partiCevreParca";

type Birak = <T extends { dispose(): void }>(x: T) => T;

export interface CevreKutu { x: number; y: number; z: number; w: number; h: number; d: number; renk: number }
export interface CevreAgac { x: number; z: number; y: number; h: number }
export interface CevreDizilim {
  /** Zemin bantları: yükseklik ağının her şeridinin EN YÜKSEK noktasına kadar bir kutu (bekçi için özet). */
  teraslar: CevreKutu[];
  /** Kayalar (ve kar dünyasında buz sütunları). */
  bloklar: CevreKutu[];
  agaclar: CevreAgac[];
  evler: CevreKutu[];
  bulutlar: CevreKutu[];
  cicekler: CevreKutu[];
  /** Oyunun çizdiği bütün kutular (ağaç, ot, çiçek, kaya, ev). */
  parcalar: CevreParca[];
  /** Emniyet süzgecinin attığı kutu sayısı. Bekçi 0 ister: atılan kutu, eksik parçalı ağaç demektir. */
  atilan: number;
}

const YOL_PAY = 1.2;
const YUKSEK_PAY = 3.5;
const TABAN = -12;
/** Zemin ağının yoldan uzaklık düğümleri (yakında sık, uzakta seyrek). */
export const CEVRE_A = [1, 3.5, 6, 9, 12.5, 16.5, 21, 26, 32, 39, 47, 57, 70, 88] as const;
/** Zemin ağının parkur boyunca adımı ve parkurun önüne, arkasına taşan pay. */
const Z_ADIM = 5, Z_ON = 30, Z_ARKA = 90;

const yumusak = (t: number) => t * t * (3 - 2 * t);
/** Yumuşak değer gürültüsü, −1..1. */
function gurultu(z: number, a: number, si: number, lz: number, la: number, tohum: number): number {
  const u = z / lz, v = a / la;
  const i = Math.floor(u), j = Math.floor(v);
  const fu = yumusak(u - i), fv = yumusak(v - j);
  const g = (ii: number, jj: number) => karma(ii * 7.13 + si * 91.7 + tohum, jj * 3.71 + 17.3);
  const x0 = g(i, j) + (g(i + 1, j) - g(i, j)) * fu;
  const x1 = g(i, j + 1) + (g(i + 1, j + 1) - g(i, j + 1)) * fu;
  return (x0 + (x1 - x0) * fv) * 2 - 1;
}

/**
 * Zeminin yüksekliği. `uz` yol kenarından uzaklık, `si` yan (0 sol, 1 sağ), `tepe` temanın dalga katsayısı.
 * Yola yakın payda (≤ 3.5) düz ve yol düzeyinin altındadır; dışarı doğru yumuşak tepelerle yükselir.
 */
export function cevreZeminY(uz: number, z: number, si: number, tepe = 1): number {
  if (uz <= YUKSEK_PAY) return -1;
  const t = uz - YUKSEK_PAY;
  const taban = -1 + 0.1 * t + 0.0015 * t * t;
  const genlik = (Math.min(3, t * 0.15) + Math.max(0, t - 28) * 0.08) * tepe;
  const n = gurultu(z, uz, si, 26, 15, 0) * 0.7 + gurultu(z, uz, si, 11, 7, 50) * 0.3;
  return taban + genlik * n;
}

const agirlikli = <T,>(l: Agirlikli<T>, v: number): T => {
  let toplam = 0;
  for (const [, w] of l) toplam += w;
  let k = v * toplam;
  for (const [ad, w] of l) { k -= w; if (k < 0) return ad; }
  return l[l.length - 1][0];
};
const karistir = (c1: number, c2: number, f: number) => {
  const k = (s: number) => Math.round(((c1 >> s) & 255) * (1 - f) + ((c2 >> s) & 255) * f);
  return (k(16) << 16) | (k(8) << 8) | k(0);
};

export function partiCevreDizilimi(uzunluk: number, roadHalf: number, temaAd: PartiTemaAd = "gunduz"): CevreDizilim {
  const R = roadHalf, p = CEVRE_PALET[temaAd];
  const z0 = -Z_ON, z1 = uzunluk + Z_ARKA;
  const yan = (si: number) => (si === 0 ? -1 : 1);
  let sayac = 0;
  const yeniId = () => ++sayac;
  const zemin = (si: number, uz: number, z: number) => cevreZeminY(uz, z, si, p.tepe);
  /** Bundan küçük z'deki nesne kameraya hiç girmez (kamera oyuncunun gerisinde, dar açıyla ileri bakar). */
  const ilkZ = (uz: number) => Math.max(z0 + 4, 2 * uz - 6);

  const teraslar: CevreKutu[] = [], bloklar: CevreKutu[] = [], evler: CevreKutu[] = [];
  const bulutlar: CevreKutu[] = [], cicekler: CevreKutu[] = [];
  const agaclar: CevreAgac[] = [];
  const parcalar: CevreParca[] = [];

  // ---- zemin bantları (özet): her şeridin en yüksek noktası ----
  for (const si of [0, 1]) {
    for (let k = 0; k + 1 < CEVRE_A.length; k++) {
      const a0 = CEVRE_A[k], a1 = CEVRE_A[k + 1];
      let ust = -Infinity;
      for (let z = z0; z <= z1; z += Z_ADIM) ust = Math.max(ust, zemin(si, a0, z), zemin(si, a1, z));
      teraslar.push({ x: yan(si) * (R + (a0 + a1) / 2), y: TABAN, z: (z0 + z1) / 2, w: a1 - a0, h: ust - TABAN, d: z1 - z0, renk: 0 });
    }
  }

  // ---- kalıp yerleştirme: yere oturtur, yakın paya taşanı DIŞARI iter (geri çevirmez) ----
  type Yerel = { a: number; y: number; b: number; wa: number; h: number; wb: number; renk: number; tur: number };
  type Yer = { uz: number; y: number; tepe: number; aMin: number; aMax: number; bMin: number; bMax: number };
  const gecici: Yerel[] = [];
  const yerlestir = (
    kalip: Kalip, si: number, uzIstek: number, z: number, olcek: number, tac: readonly number[], soluk = 0,
  ): Yer => {
    const id = yeniId();
    gecici.length = 0;
    kalip((a, y, b, wa, h, wb, renk, tur = 0) => {
      gecici.push({ a: a * olcek, y: y * olcek, b: b * olcek, wa: wa * olcek, h: h * olcek, wb: wb * olcek, renk, tur });
    }, p, (i) => karma(id * 13 + i, 211), tac);
    let aMin = Infinity, aMax = -Infinity, bMin = Infinity, bMax = -Infinity, tepe = -Infinity;
    let fMin = Infinity, fMax = -Infinity;
    for (const g of gecici) {
      aMin = Math.min(aMin, g.a - g.wa / 2); aMax = Math.max(aMax, g.a + g.wa / 2);
      bMin = Math.min(bMin, g.b - g.wb / 2); bMax = Math.max(bMax, g.b + g.wb / 2);
      tepe = Math.max(tepe, g.y + g.h);
      if (g.y <= 0.01) { fMin = Math.min(fMin, g.a - g.wa / 2); fMax = Math.max(fMax, g.a + g.wa / 2); }
    }
    // Kalıbın BÜTÜNÜ yakın payın dışında durur (kutu kutu değil): taç da, taban da.
    const uz = Math.max(uzIstek, YUKSEK_PAY + 0.1 - aMin);
    // Yamaçta havada kalmasın: tabanın en alçak ucuna oturur, biraz da gömülür.
    const y = Math.min(zemin(si, uz + fMin, z), zemin(si, uz + fMax, z), zemin(si, uz, z)) - 0.15;
    const s = yan(si);
    for (const g of gecici) {
      const q: CevreParca = {
        x: s * (R + uz + g.a), y: y + g.y, z: z + g.b, w: g.wa, h: g.h, d: g.wb,
        renk: soluk > 0 ? karistir(g.renk, p.uzak, soluk) : g.renk,
      };
      if (g.tur === 1) q.yaprak = true;
      if (g.tur === 2) q.isik = true;
      parcalar.push(q);
    }
    return { uz, y, tepe, aMin, aMax, bMin, bMax };
  };
  const ozet = (si: number, z: number, yer: Yer): CevreKutu => ({
    x: yan(si) * (R + yer.uz + (yer.aMin + yer.aMax) / 2), y: yer.y, z: z + (yer.bMin + yer.bMax) / 2,
    w: yer.aMax - yer.aMin, h: yer.tepe, d: yer.bMax - yer.bMin, renk: 0,
  });

  // ---- evler: çok seyrek ve sade (150 birimde bir, yan değiştirerek, geride) ----
  const evYeri: Array<{ si: number; z: number; uz: number }> = [];
  for (let z = 95, n = 0; z < z1 - 30; z += 150, n++) {
    const si = n % 2, uz = 21 + karma(n, 41) * 4;
    evler.push(ozet(si, z, yerlestir(ev, si, uz, z, 1.25, p.yaprak)));
    evYeri.push({ si, z, uz });
  }
  const eveYakin = (si: number, uz: number, z: number) =>
    evYeri.some((e) => e.si === si && Math.abs(e.z - z) < 11 && Math.abs(e.uz - uz) < 11);

  // ---- ağaçlar: üç derinlik; öndekiler iri ve SEYREK, uzaktakiler soluk siluet ----
  const agacSirasi = (uzA: number, uzB: number, adim: number, olA: number, olB: number, atla: number, uzak: boolean) => {
    for (const si of [0, 1]) {
      let z = ilkZ(uzA) + karma(si + 1, uzA) * adim;
      while (z < z1 - 6) {
        const id = yeniId();
        const uz = uzA + karma(id, 7) * (uzB - uzA);
        if (karma(id, 5) >= atla && !eveYakin(si, uz, z)) {
          const olcek = olA + karma(id, 8) * (olB - olA);
          if (uzak) {
            const soluk = 0.3 + ((uz - uzA) / (uzB - uzA)) * 0.3;
            const yer = yerlestir(UZAK_AGAC[p.uzakAgac], si, uz, z, olcek, p.yaprak, soluk);
            agaclar.push({ x: yan(si) * (R + yer.uz), z, y: yer.y, h: yer.tepe });
          } else {
            const ad = agirlikli(p.agac, karma(id, 9));
            const yer = yerlestir(AGAC[ad], si, uz, z, olcek, p.tac?.[ad] ?? p.yaprak);
            agaclar.push({ x: yan(si) * (R + yer.uz), z, y: yer.y, h: yer.tepe });
          }
        }
        z += adim * (0.65 + karma(id, 3) * 0.7);
      }
    }
  };
  agacSirasi(9.5, 15, 36, 1.35, 1.65, 0.15, false);
  agacSirasi(20, 34, 26, 1.35, 1.75, 0.1, false);
  agacSirasi(42, 80, 15, 1.6, 2.4, 0, true);

  // ---- ot öbekleri: ince, alçak; çoğu yola yakın çayırda ----
  for (const si of [0, 1]) {
    let z = ilkZ(4) + karma(si, 61) * p.otAdim;
    while (z < z1 - 4) {
      const id = yeniId();
      const k = karma(id, 62);
      yerlestir(otObegi, si, 4.4 + k * k * 12, z, 1, p.yaprak);
      z += p.otAdim * (0.5 + karma(id, 63));
    }
  }
  // ---- çiçekler: SEYREK küçük öbekler ----
  for (const si of [0, 1]) {
    let z = ilkZ(4) + 3 + karma(si, 71) * p.cicekAdim;
    while (z < z1 - 4) {
      const id = yeniId();
      cicekler.push(ozet(si, z, yerlestir(cicekObegi, si, 4.6 + karma(id, 72) * 5.5, z, 1, p.yaprak)));
      z += p.cicekAdim * (0.6 + karma(id, 73) * 0.8);
    }
  }
  // ---- tek tük kaya (kar dünyasında ayrıca buz sütunları) ----
  for (const si of [0, 1]) {
    let z = ilkZ(6) + 8 + karma(si, 81) * 30;
    while (z < z1 - 4) {
      const id = yeniId();
      bloklar.push(ozet(si, z, yerlestir(kaya, si, 6 + karma(id, 82) * 9, z, 0.9 + karma(id, 84) * 0.5, p.yaprak)));
      z += 55 * (0.7 + karma(id, 83) * 0.6);
    }
    if (p.kar) {
      z = ilkZ(8) + 20 + karma(si, 91) * 20;
      while (z < z1 - 4) {
        const id = yeniId();
        bloklar.push(ozet(si, z, yerlestir(buzSutunu, si, 8 + karma(id, 92) * 12, z, 1, p.yaprak)));
        z += 38 * (0.7 + karma(id, 93) * 0.6);
      }
    }
  }

  // ---- bulutlar: birkaç yassı küme, yüksekte ----
  for (let z = 30, n = 0; z < z1 + 60; z += 46, n++) {
    const s = n % 2 ? 1 : -1;
    const x = s * (16 + karma(n, 21) * 60), y = 36 + karma(n, 22) * 14;
    const w = 10 + karma(n, 23) * 8, d = 5 + karma(n, 24) * 3;
    bulutlar.push({ x, y, z, w, h: 2.2, d, renk: 0 });
    bulutlar.push({ x: x + w * 0.2, y: y + 2.2, z: z + 0.5, w: w * 0.55, h: 1.8, d: d * 0.7, renk: 0 });
  }

  // Son süzgeç: kuralı tutmayan kutu çizilmez (yerleştirme zaten dışarı iter; bu yalnız emniyet).
  const uygun = parcalar.filter((q) => {
    const ic = Math.abs(q.x) - q.w / 2;
    return ic >= R + YOL_PAY && (q.y + q.h <= 0 || ic >= R + YUKSEK_PAY);
  });
  return { teraslar, bloklar, agaclar, evler, bulutlar, cicekler, parcalar: uygun, atilan: parcalar.length - uygun.length };
}

// ------------------------------------------------------------------ çizim ------------------------------------------------------------------

/** Dilim boyu (parkur birimi): her dilim ayrı çizilir, görüş dışındaysa ayıklanır. */
const DILIM = 150;
/** Tabanı bundan yüksekte duran kutunun ALT yüzü kameradan görünebilir (kamera 12.5-15 yüksekte). */
export const ALT_GORUNUR = 10;
/** Dokunun bir döşemesi kaç birim eder (32 beneklik karo; bir benek 0.4 birim). */
const DOKU_BOY = 12.8;

/**
 * Yordamsal benek dokusu (kendi üretimimiz; hiçbir oyundan alınmadı): gri tonlu, örnek rengiyle çarpılır.
 * `koyu` koyu benek payı, `dip` en koyu benek. Yakında keskin piksel, uzakta ortalamaya karışır.
 */
function benekDoku(tohum: number, koyu: number, dip: number, orta: number): THREE.CanvasTexture {
  const N = 32;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d");
  if (g) {
    const im = g.createImageData(N, N);
    for (let i = 0; i < N * N; i++) {
      const v = karma(i + tohum, tohum * 3.3 + 1);
      const ton = v < koyu ? dip : v < koyu + 0.3 ? orta : v < 0.93 ? 0.94 : 1;
      const b = Math.round(ton * 255);
      im.data[i * 4] = b; im.data[i * 4 + 1] = b; im.data[i * 4 + 2] = b; im.data[i * 4 + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Köşeleri biriktirip tek geometri kuran yardımcı. */
class Yapi {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = []; idx: number[] = [];
  get bos() { return this.idx.length === 0; }
  /** Dört köşe (çevre sırasıyla), yüzün normali, köşe başına doku koordinatı, renk. Sarım normale göre düzeltilir. */
  dortgen(k: number[][], n: [number, number, number], uv: number[][], c: THREE.Color) {
    const [a, b, d] = [k[0], k[1], k[2]];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const ters = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0;
    const t = this.pos.length / 3;
    for (let i = 0; i < 4; i++) {
      this.pos.push(k[i][0], k[i][1], k[i][2]);
      this.nor.push(n[0], n[1], n[2]);
      this.uv.push(uv[i][0], uv[i][1]);
      this.col.push(c.r, c.g, c.b);
    }
    if (ters) this.idx.push(t, t + 2, t + 1, t, t + 3, t + 2);
    else this.idx.push(t, t + 1, t + 2, t, t + 2, t + 3);
  }
  geometri(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

export function partiCevreKur(o: {
  tema: { yildiz: boolean };
  temaAd?: PartiTemaAd;
  scene: THREE.Scene;
  birak: Birak;
  roadHalf: number;
  uzunluk: number;
  /** Mantıksal z → sahne z (yarış −Z yönünde koşulur, bkz. PartyGame). */
  wz: (z: number) => number;
}): void {
  const { scene, birak, roadHalf: R, uzunluk, wz } = o;
  const temaAd = o.temaAd ?? "gunduz";
  const p = CEVRE_PALET[temaAd];
  const dz = partiCevreDizilimi(uzunluk, R, temaAd);
  const z0 = -Z_ON, z1 = uzunluk + Z_ARKA;

  const hafif = birak(benekDoku(7, 0.18, 0.9, 0.95));
  const benek = birak(benekDoku(31, 0.28, 0.66, 0.83));
  const duzMat = birak(new THREE.MeshLambertMaterial({ map: hafif, vertexColors: true }));
  const yaprakMat = birak(new THREE.MeshLambertMaterial({ map: benek, vertexColors: true }));
  const isikMat = birak(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const ekle = (y: Yapi, mat: THREE.Material, ayikla: boolean) => {
    if (y.bos) return;
    const m = new THREE.Mesh(birak(y.geometri()), mat);
    m.frustumCulled = ayikla;
    scene.add(m);
  };
  const C = new THREE.Color(), C2 = new THREE.Color();
  const T = DOKU_BOY;
  // Kameraya bakan yüzün sahne z yönü (yarış −Z'ye koşulur → +1).
  const onYon = Math.sign(wz(0) - wz(1)) || 1;

  // ---- zemin: yumuşak yükseklik ağı, dilim dilim ----
  const cim = new THREE.Color(p.cim), cimKoyu = new THREE.Color(p.cimKoyu), uzakRenk = new THREE.Color(p.uzak);
  const h = (si: number, uz: number, z: number) => cevreZeminY(uz, z, si, p.tepe);
  for (let zs = z0; zs < z1; zs += DILIM) {
    const ze = Math.min(z1, zs + DILIM);
    const nz = Math.round((ze - zs) / Z_ADIM) + 1, na = CEVRE_A.length;
    const y = new Yapi();
    for (const si of [0, 1]) {
      const s = si === 0 ? -1 : 1;
      const taban = y.pos.length / 3;
      for (let iz = 0; iz < nz; iz++) {
        const z = Math.min(ze, zs + iz * Z_ADIM);
        for (let ia = 0; ia < na; ia++) {
          const a = CEVRE_A[ia];
          const yy = h(si, a, z);
          const x = s * (R + a), zz = wz(z);
          y.pos.push(x, yy, zz);
          // Normal sürekli işlevden alınır (dilim sınırında dikiş görünmesin).
          const da = (h(si, a + 0.6, z) - h(si, Math.max(0, a - 0.6), z)) / 1.2;
          const dzz = (h(si, a, z + 0.6) - h(si, a, z - 0.6)) / 1.2;
          const nx = -da * s, nzz = dzz * onYon, l = Math.hypot(nx, 1, nzz);
          y.nor.push(nx / l, 1 / l, nzz / l);
          y.uv.push(x / T, zz / T);
          const ton = 0.5 + 0.5 * gurultu(z, a, si, 19, 10, 123);
          C.copy(cim).lerp(cimKoyu, ton);
          if (a > 40) C.lerp(uzakRenk, Math.min(0.35, (a - 40) / 120));
          y.col.push(C.r, C.g, C.b);
        }
      }
      for (let iz = 0; iz + 1 < nz; iz++) for (let ia = 0; ia + 1 < na; ia++) {
        const i0 = taban + iz * na + ia, i1 = i0 + 1, i2 = i0 + na, i3 = i2 + 1;
        // Üst yüz yukarı baksın: sarım yana ve koşu yönüne göre değişir.
        if ((s > 0) === (onYon > 0)) y.idx.push(i0, i1, i2, i1, i3, i2);
        else y.idx.push(i0, i2, i1, i1, i2, i3);
      }
    }
    ekle(y, duzMat, true);
  }

  // ---- kutular: üst + kameraya bakan + yola bakan yüz (yüksektekilerde alt yüz de) ----
  const kutu = (y: Yapi, q: { x: number; y: number; z: number; w: number; h: number; d: number }, c: THREE.Color) => {
    const x0 = q.x - q.w / 2, x1 = q.x + q.w / 2, y0 = q.y, y1 = q.y + q.h;
    const zo = wz(q.z - q.d / 2), za = wz(q.z + q.d / 2);
    const xi = q.x > 0 ? x0 : x1;
    y.dortgen([[x0, y1, zo], [x1, y1, zo], [x1, y1, za], [x0, y1, za]], [0, 1, 0],
      [[x0 / T, zo / T], [x1 / T, zo / T], [x1 / T, za / T], [x0 / T, za / T]], c);
    y.dortgen([[x0, y0, zo], [x1, y0, zo], [x1, y1, zo], [x0, y1, zo]], [0, 0, onYon],
      [[x0 / T, y0 / T], [x1 / T, y0 / T], [x1 / T, y1 / T], [x0 / T, y1 / T]], c);
    y.dortgen([[xi, y0, zo], [xi, y0, za], [xi, y1, za], [xi, y1, zo]], [q.x > 0 ? -1 : 1, 0, 0],
      [[zo / T, y0 / T], [za / T, y0 / T], [za / T, y1 / T], [zo / T, y1 / T]], c);
    if (q.y > ALT_GORUNUR) {
      C2.copy(c).multiplyScalar(0.8);
      y.dortgen([[x0, y0, zo], [x1, y0, zo], [x1, y0, za], [x0, y0, za]], [0, -1, 0],
        [[x0 / T, zo / T], [x1 / T, zo / T], [x1 / T, za / T], [x0 / T, za / T]], C2);
    }
  };
  const dilimler = new Map<number, { duz: Yapi; yaprak: Yapi }>();
  const isik = new Yapi();
  for (const q of dz.parcalar) {
    C.setHex(q.renk);
    if (q.isik) { kutu(isik, q, C); continue; }
    const di = Math.floor((q.z - z0) / DILIM);
    let d = dilimler.get(di);
    if (!d) { d = { duz: new Yapi(), yaprak: new Yapi() }; dilimler.set(di, d); }
    kutu(q.yaprak ? d.yaprak : d.duz, q, C);
  }
  for (const d of dilimler.values()) {
    ekle(d.duz, duzMat, true);
    ekle(d.yaprak, yaprakMat, true);
  }
  // Bulut da ışıklıdır: Lambert'te alt yüzü gri kalıyordu.
  C.setHex(p.bulut);
  for (const b of dz.bulutlar) kutu(isik, b, C);
  ekle(isik, isikMat, false);
}
