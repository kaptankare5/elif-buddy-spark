// ⛏️ KRİSTAL MAĞARASI — katın ÇİZİMİ (düz three.js; kural yok, kurallar `_ciftlikMagara.ts`).
//
// Kat 40×32 (1280 hücre, `docs/ciftlik-buyuk-maden-plan.md`). Eskiden `magaraKur` her kırılışta bütün
// katı söküp kuruyordu ("120 hücre, ucuz"); artık kat BİR KEZ kurulur (`kur`), kırılış/patlama/yıldızın
// sönmesi/merdivenin açılması yalnız ilgili örnekleri gizler ya da gösterir (`guncelle`, ~0,1 ms).
//
// ÇİZİM ÇAĞRISI (kat başına, böcek ve kalp hariç): durağan örgü 1 (zemin + kaya + uçurum kenarı + köprü +
// eşyalar, tek malzeme) · uçurum yüzeyi 0-1 (zehir/su/lav) · zehir kabarcığı 0-1 · taş+cevher gövdesi 1 · cevher beneği 1 · kristal 1 ·
// yıldız 1 · duvar feneri 1 · merdiven 2/adet (saklı merdiven çıkınca eklenir).
//
// ⚠️ KAMERA GÜNEYDEN (dik ekranda DOĞUDAN) BAKAR: yüksek kaya KUZEYİNİ (dik ekranda BATISINI) örter. Bu
// yüzden kayanın boyu, iki bakış yönündeki "önünde açık yer var mı" uzaklığından hesaplanır (`kayaBoyu`):
// zeminin güneyindeki/doğusundaki kaya alçak ve kapkara (karanlık zemine dil gibi girer), kuzeydeki/
// batıdaki kaya yüksek duvar yüzü gösterir. Kaya kütlesinin içi karanlık, açık yerden 3 hücreden uzağı
// hiç çizilmez (arka plan rengi). Çocuk, taş, merdiven ve taşçık hiçbir kayanın arkasında kalmaz.
import * as THREE from "three";
import type { Atlas } from "./_ciftlikDoku";
import { tohumluRastgele } from "./_ciftlikHarita";
import { MAGARA, hix, madenRenk, ucurumTemasi, ON_SALON_KAT, ON_SALON_ALAN, ON_SALON_MERDIVEN, type Kat, type HucreTur } from "./_ciftlikMagara";

const DUV = 0, ZEM = 1, UCU = 2;
/** Kaya boyu: açık yere uzaklık 0 → dudak; sonra her hücre `KAYA_EGIM` yükselir, en çok `KAYA_AZAMI`. */
const KAYA_DUDAK = 0.7, KAYA_EGIM = 0.55, KAYA_AZAMI = 2.4;
/** Bakış konisinin yana açılması (dikdörtgen değil koni: perspektif ve yandaki kamera çaprazı da örter; 1 adımda çapraz komşu dahil). */
const KONI = 0.6;
/** Açık yerden bu kadar (8 komşulu) hücreden uzak kaya çizilmez: karanlık. */
const KAYA_GORUS = 3;
const SU_Y = -0.38, LAV_Y = -0.42;
/**
 * ☠️ ZEHİRLİ BATAKLIK (1-20. kat uçurumu). Eskiden kapkara "boşluk"tu (dip −2.6): yukarıdan bakan kamerada
 * derinlik okunmuyor, boyanmamış zemin gibi duruyordu. Şimdi zeminden biraz aşağıda, kendi ışığıyla parlayan
 * zehir yeşili bir yüzey (su mavi, lav kızıl: tek bakışta ayrışır); kenarında kaya dikey yüzü görünür.
 */
const ZEHIR = {
  /** Yüzeyin yüksekliği (zemin 0). */
  y: -0.4,
  /** Köşe renk dalgası: koyu çukur → parlak damar (doğrusal renk). */
  koyu: [0.03, 0.15, 0.07] as [number, number, number],
  acik: [0.42, 0.95, 0.12] as [number, number, number],
  /** Yavaş nabız: parlaklık `taban ± genlik`, açısal hız (rad/sn). Lav 1.7; bu daha ağır. */
  nabizTaban: 0.86, nabizGenlik: 0.12, nabizHiz: 1.1,
  /** Kenar zemine yansıyan yeşil ışığın kanal çarpanları (lavınki sıcak: 1.7 / 0.45 / −0.35). */
  isik: [0.1, 0.95, -0.15] as [number, number, number],
} as const;
/** Zehir yüzeyinde belirip patlayan kabarcıklar (tek toplu çizim; kare başına nesne ayrılmaz). */
const ZEHIR_KABARCIK = {
  /** Kaç uçurum hücresine bir kabarcık; en az ve en çok. */
  hucreBasina: 5, enAz: 4, azami: 28,
  /** Bir kabarcığın döngüsü (sn, en kısa / en uzun): bekler → yükselip şişer → patlar. */
  sureEnAz: 1.8, sureEnCok: 3.4,
  /** En büyük yarıçap (birim). */
  boy: 0.2,
} as const;

/** Hücre türünden çizim sınıfı (duvar / uçurum / geri kalanı zemin). */
const tipOf = (t: HucreTur) => (t === "duvar" ? DUV : t === "ucurum" ? UCU : ZEM);
/** Köprü: iki yanında (doğu-batı ya da kuzey-güney) 4 hücre içinde uçurum olan zemin. `tip`: hücre başına DUV/ZEM/UCU. */
function kopruHaritasi(tip: Uint8Array): Uint8Array {
  const { gen, der } = MAGARA;
  const kopru = new Uint8Array(gen * der);
  const tipAl = (x: number, z: number) => (x >= 0 && z >= 0 && x < gen && z < der ? tip[hix(x, z)] : DUV);
  const tara = (x: number, z: number, dx: number, dz: number) => {
    for (let d = 1; d <= 4; d++) { const t = tipAl(x + dx * d, z + dz * d); if (t === UCU) return d; if (t === DUV) return 99; }
    return 99;
  };
  for (let z = 0; z < der; z++) for (let x = 0; x < gen; x++) {
    if (tip[hix(x, z)] !== ZEM) continue;
    const yatay = tara(x, z, 1, 0) + tara(x, z, -1, 0), dikey = tara(x, z, 0, 1) + tara(x, z, 0, -1);
    if (yatay <= 7 || dikey <= 7) kopru[hix(x, z)] = 1;
  }
  return kopru;
}
/** Katta kaç köprü hücresi var (çizimle aynı tanım; Deneme Alanı köprülü katı seçerken kullanır). */
export const kopruSay = (k: Pick<Kat, "hucreler">) => kopruHaritasi(Uint8Array.from(k.hucreler, (c) => tipOf(c.tur))).reduce((n, v) => n + v, 0);

type Rgb = [number, number, number];
/** Yüz yönleri: +X −X +Y −Y +Z −Z (a = sağ, b = yukarı, dışarıdan bakınca). */
const YON: Array<{ n: Rgb; a: Rgb; b: Rgb; golge: number }> = [
  { n: [1, 0, 0], a: [0, 0, -1], b: [0, 1, 0], golge: 0.84 },
  { n: [-1, 0, 0], a: [0, 0, 1], b: [0, 1, 0], golge: 0.84 },
  { n: [0, 1, 0], a: [1, 0, 0], b: [0, 0, -1], golge: 1 },
  { n: [0, -1, 0], a: [1, 0, 0], b: [0, 0, 1], golge: 0.62 },
  { n: [0, 0, 1], a: [1, 0, 0], b: [0, 1, 0], golge: 0.92 },
  { n: [0, 0, -1], a: [-1, 0, 0], b: [0, 1, 0], golge: 0.8 },
];
const PX = 0, NX = 1, PY = 2, PZ = 4, NZ = 5;

/** Köşe renkli örgü tamponu (`_ciftlikSahne` Tampon'unun renkli kardeşi). */
class Orgu {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = []; idx: number[] = [];
  /** Kutunun `yon` yüzü; `alt`/`ust` = yüzün alt ve üst kenarının rengi (yan yüzde dikey geçiş). */
  yuz(yon: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, uv: [number, number, number, number], alt: Rgb, ust: Rgb = alt) {
    const Y = YON[yon];
    const boy = [x1 - x0, y1 - y0, z1 - z0];
    const cx = (x0 + x1) / 2 + Y.n[0] * boy[0] / 2, cy = (y0 + y1) / 2 + Y.n[1] * boy[1] / 2, cz = (z0 + z1) / 2 + Y.n[2] * boy[2] / 2;
    const ea = Math.abs(Y.a[0]) * boy[0] + Math.abs(Y.a[1]) * boy[1] + Math.abs(Y.a[2]) * boy[2];
    const eb = Math.abs(Y.b[0]) * boy[0] + Math.abs(Y.b[1]) * boy[1] + Math.abs(Y.b[2]) * boy[2];
    const b = this.pos.length / 3;
    const uvs = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
    const kose = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let k = 0; k < 4; k++) {
      const [sa, sb] = kose[k];
      this.pos.push(cx + (sa * Y.a[0] * ea + sb * Y.b[0] * eb) / 2, cy + (sa * Y.a[1] * ea + sb * Y.b[1] * eb) / 2, cz + (sa * Y.a[2] * ea + sb * Y.b[2] * eb) / 2);
      this.nor.push(Y.n[0], Y.n[1], Y.n[2]);
      this.uv.push(uvs[k][0], uvs[k][1]);
      const c = sb < 0 ? alt : ust;
      this.col.push(c[0] * Y.golge, c[1] * Y.golge, c[2] * Y.golge);
    }
    this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  /** Yatay üst yüz, dört köşe ayrı renkli (sol-ön, sağ-ön, sağ-arka, sol-arka = x0z1, x1z1, x1z0, x0z0). */
  ust(x0: number, z0: number, x1: number, z1: number, y: number, uv: [number, number, number, number], c: [Rgb, Rgb, Rgb, Rgb]) {
    const b = this.pos.length / 3;
    const k = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
    const uvs = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
    for (let i = 0; i < 4; i++) {
      this.pos.push(k[i][0], y, k[i][1]); this.nor.push(0, 1, 0); this.uv.push(uvs[i][0], uvs[i][1]);
      this.col.push(c[i][0], c[i][1], c[i][2]);
    }
    // Köşegen parlak çift üzerinden (AO anizotropisi olmasın).
    const p = (i: number) => c[i][0] + c[i][1] + c[i][2];
    if (p(0) + p(2) < p(1) + p(3)) this.idx.push(b + 1, b + 2, b + 3, b + 1, b + 3, b);
    else this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  /** Dokunun orantılı parçasıyla kapalı kutu (eşyalar). */
  kutu(atlas: Atlas, ad: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, renk: Rgb = [1, 1, 1], altsiz = false) {
    for (let yon = 0; yon < 6; yon++) {
      if (altsiz && yon === 3) continue;
      const ea = yon < 2 ? z1 - z0 : x1 - x0, eb = yon === 2 || yon === 3 ? z1 - z0 : y1 - y0;
      const pa = Math.max(1, Math.min(16, Math.round(ea * 16))), pb = Math.max(1, Math.min(16, Math.round(eb * 16)));
      this.yuz(yon, x0, y0, z0, x1, y1, z1, atlas.uvParca(ad, 0, 16 - pb, pa, 16), renk);
    }
  }
  /** Yüksek dikey yüz: dokusu gerilmesin diye 1 birimlik dilimlere bölünür; renk alttan üste geçer. */
  dikey(atlas: Atlas, ad: string, yon: number, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, alt: Rgb, ust: Rgb) {
    const boy = y1 - y0;
    if (boy <= 0.001) return;
    const n = Math.max(1, Math.ceil(boy - 1e-6));
    for (let s = 0; s < n; s++) {
      const a = y0 + (boy * s) / n, b = y0 + (boy * (s + 1)) / n;
      const ta = (a - y0) / boy, tb = (b - y0) / boy;
      const pb = Math.max(1, Math.min(16, Math.round((b - a) * 16)));
      this.yuz(yon, x0, a, z0, x1, b, z1, atlas.uvParca(ad, 0, 16 - pb, 16, 16), karis(alt, ust, ta), karis(alt, ust, tb));
    }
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
const karis = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const kat3 = (a: Rgb, k: number): Rgb => [a[0] * k, a[1] * k, a[2] * k];
const kirp = (a: Rgb): Rgb => [Math.min(1, a[0]), Math.min(1, a[1]), Math.min(1, a[2])];
const kesir = (x: number, z: number) => { const f = Math.sin(x * 12.99 + z * 78.23) * 437.5; return f - Math.floor(f); };
const kirilir = (t: HucreTur) => t === "tas" || t === "kristal" || t === "cevher";

/** Hücrenin örnek yuvaları (kırılınca gizlenir). */
interface Yuva { tur: HucreTur; maden?: string; kaya: number; benek: number[]; kristal: number[]; yildiz: number }
interface Iz { tur: HucreTur; maden?: string; soru: boolean }

export interface MagaraCizimAyar {
  atlas: Atlas;
  /** Dünyanın blok malzemesi (atlas + köşe rengi + karakter perdesi). PAYLAŞILIR, atılmaz. */
  opak: THREE.Material;
  yildizDoku: THREE.Texture;
  suDoku: THREE.Texture;
}

/**
 * Katın çizimi. Sahne bir tane tutar; malzemeler ve paylaşılan geometriler kalıcıdır, kata ait örgüler
 * `kur`da yenilenir. Grubu sahneden söken taraf kata ait geometrileri atar; `userData.paylasik` taşıyan
 * nesnelerin geometrisi ATILMAZ (sonraki katta yine kullanılır).
 */
export class MagaraCizim {
  /** Yürünür alanın (zemin: duvar ve uçurum dışı) sınır kutusu, kat koordinatında [x0, x1) × [z0, z1). */
  sinir = { x0: 0, x1: MAGARA.gen, z0: 0, z1: MAGARA.der };
  /** Kristal Kalbi (döner); yoksa null. */
  kalbi: THREE.Mesh | null = null;
  /** Kaya hücrelerinin çizilen boyu (0 = çizilmeyen ya da kaya değil) — örtme bekçisi ve ölçüm için. */
  kayaBoyu = new Float32Array(0);
  /** Son ölçüm (geliştirme): kurma ve güncelleme süresi (ms). */
  olcum = { kur: 0, guncelle: 0, ucgen: 0 };

  private readonly benekMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x222222 });
  private readonly kristalMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x555566 });
  private readonly yildizMat: THREE.MeshBasicMaterial;
  private readonly fenerMat = new THREE.MeshBasicMaterial({ color: 0xffc56a });
  private readonly suMat: THREE.MeshLambertMaterial;
  private readonly lavMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  private readonly zehirMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  private readonly kabarcikMat = new THREE.MeshBasicMaterial({ color: 0xc8ff7a });
  private readonly delikMat = new THREE.MeshBasicMaterial({ color: 0x050508 });
  private readonly cesmeSuMat = new THREE.MeshBasicMaterial({ color: 0x6fd6ff, transparent: true, opacity: 0.85 });
  private readonly kalbiMat = new THREE.MeshLambertMaterial({ color: 0xff80ab, emissive: 0xc2185b });
  private readonly kayaGeo: THREE.BufferGeometry;
  private readonly benekGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
  /**
   * 🧱 Kristal parçası KÜP (kullanıcı, 24 Kasım 2026: elmas biçimli kristaller *"çok iyi gözükmüyor"*; *"topraklı kristalli
   * küp gibi"*). Kristal hücresi artık toprak renkli küp + yüzeylerinden taşan parlak renkli küçük küpler; çeşmedeki küme de küp.
   */
  private readonly kristalGeo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
  private readonly yildizGeo = new THREE.PlaneGeometry(1, 1);
  private readonly fenerGeo = new THREE.BoxGeometry(0.2, 0.26, 0.2);
  private readonly delikGeo = new THREE.PlaneGeometry(0.84, 0.64).rotateX(-Math.PI / 2);
  private readonly cesmeSuGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  private readonly kalbiGeo = new THREE.OctahedronGeometry(0.55, 0);
  private readonly kabarcikGeo = new THREE.IcosahedronGeometry(1, 0);

  private grup: THREE.Group | null = null;
  private katNo = -1;
  private bicim = "";
  private iz: Iz[] = [];
  private yuva = new Map<number, Yuva>();
  private kayaIm: THREE.InstancedMesh | null = null;
  private benekIm: THREE.InstancedMesh | null = null;
  private kristalIm: THREE.InstancedMesh | null = null;
  private yildizIm: THREE.InstancedMesh | null = null;
  /** Örneklerin gerçek matrisleri (gizlenen geri gösterilebilsin). */
  private kayaM = new Float32Array(0);
  private benekM = new Float32Array(0);
  private kristalM = new Float32Array(0);
  /** Yıldızlar: hücre merkezi + faz + görünür mü. */
  private yildizlar: Array<{ x: number; z: number; faz: number; acik: boolean }> = [];
  private merdivenler = new Map<number, THREE.Object3D>();
  private lav = false;
  private zehir = false;
  /** Zehir kabarcıkları: örnekli çizim + uçurum hücreleri (x, z çiftleri) + kabarcık başına süre ve faz. */
  private kabarcikIm: THREE.InstancedMesh | null = null;
  private kabarcikHucre = new Float32Array(0);
  private kabarcikSure = new Float32Array(0);
  private kabarcikFaz = new Float32Array(0);
  private readonly _q0 = new THREE.Quaternion();
  private readonly _m = new THREE.Matrix4();
  private readonly _v = new THREE.Vector3();
  private readonly _s = new THREE.Vector3();
  private readonly _q = new THREE.Quaternion();
  private readonly sifir = new THREE.Matrix4().makeScale(0, 0, 0);

  constructor(private readonly ayar: MagaraCizimAyar) {
    this.yildizMat = new THREE.MeshBasicMaterial({ map: ayar.yildizDoku, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.suMat = new THREE.MeshLambertMaterial({ map: ayar.suDoku, color: 0x5d9ff0, emissive: 0x0b2c66 });
    // Taş gövdesi: birim kutu (taban 0, üst 1), "kaya" dokusu, yüz gölgesi köşe renginde (altı çizilmez).
    const o = new Orgu();
    o.kutu(ayar.atlas, "kaya", -0.5, 0, -0.5, 0.5, 1, 0.5, [1, 1, 1], true);
    this.kayaGeo = o.geometri();
  }

  /** Kalıcı malzeme ve geometrileri atar (sahne sökülürken). İki kez çağrılırsa zararsız. */
  dispose() {
    for (const m of [this.benekMat, this.kristalMat, this.yildizMat, this.fenerMat, this.suMat, this.lavMat, this.zehirMat, this.kabarcikMat, this.delikMat, this.cesmeSuMat, this.kalbiMat]) m.dispose();
    for (const g of [this.kayaGeo, this.benekGeo, this.kristalGeo, this.yildizGeo, this.fenerGeo, this.delikGeo, this.cesmeSuGeo, this.kalbiGeo, this.kabarcikGeo]) g.dispose();
  }

  /** Katı baştan kur; yeni grup döner (eskisini sahneden söken ve atan sahnedir). */
  kur(k: Kat): THREE.Group {
    const t0 = performance.now();
    const { gen, der } = MAGARA;
    const A = this.ayar.atlas;
    const H = k.hucreler;
    const G = new THREE.Group();
    this.grup = G;
    this.katNo = k.kat; this.bicim = k.bicim;
    this.iz = H.map((c) => ({ tur: c.tur, maden: c.maden, soru: !!c.soru }));
    this.yuva.clear(); this.merdivenler.clear(); this.yildizlar = []; this.kalbi = null;
    const tema = ucurumTemasi(k.kat);
    this.lav = tema === "lav";
    this.zehir = tema === "zehir";
    this.kabarcikIm = null;

    // ---- Hücre sınıfları ve sınır kutusu ------------------------------------------------
    const tip = new Uint8Array(gen * der);
    let sx0 = gen, sx1 = 0, sz0 = der, sz1 = 0, tohum = k.kat * 131 + 7;
    for (let i = 0; i < H.length; i++) {
      const t = H[i].tur;
      tip[i] = tipOf(t);
      if (tip[i] === ZEM) {
        const x = i % gen, z = (i / gen) | 0;
        sx0 = Math.min(sx0, x); sx1 = Math.max(sx1, x + 1); sz0 = Math.min(sz0, z); sz1 = Math.max(sz1, z + 1);
      }
      tohum = (Math.imul(tohum, 31) + tip[i] * (i + 1)) | 0;
    }
    this.sinir = sx1 > sx0 ? { x0: sx0, x1: sx1, z0: sz0, z1: sz1 } : { x0: 0, x1: gen, z0: 0, z1: der };
    const rng = tohumluRastgele(tohum);
    const ic = (x: number, z: number) => x >= 0 && z >= 0 && x < gen && z < der;
    const tipAl = (x: number, z: number) => (ic(x, z) ? tip[hix(x, z)] : DUV);
    const acik = (x: number, z: number) => ic(x, z) && tip[hix(x, z)] !== DUV;

    // ---- Kaya boyu: iki bakış yönünde (güneyden → kuzeye, doğudan → batıya) önündeki açık yere uzaklık ----
    const boy = new Float32Array(gen * der);
    const alcak = new Uint8Array(gen * der);
    const uzak = new Uint8Array(gen * der).fill(9);
    for (let z = 0; z < der; z++) for (let x = 0; x < gen; x++) {
      const i = hix(x, z);
      if (tip[i] !== DUV) continue;
      let gK = 4, gB = 4;
      for (let d = 1; d <= 4 && gK === 4; d++) { const L = Math.round(d * KONI); for (let e = -L; e <= L; e++) if (acik(x + e, z - d)) { gK = d - 1; break; } }
      for (let d = 1; d <= 4 && gB === 4; d++) { const L = Math.round(d * KONI); for (let e = -L; e <= L; e++) if (acik(x - d, z + e)) { gB = d - 1; break; } }
      const g = Math.min(gK, gB);
      boy[i] = Math.min(KAYA_AZAMI, KAYA_DUDAK + g * KAYA_EGIM);   // ilk basamak da yüksek: "zıplayınca çıkılır" gibi durmasın (kullanıcı, 22 Kasım 2026)
      alcak[i] = g < 3 ? 1 : 0;
    }
    // Açık yere (8 komşulu) uzaklık: kaya kütlesinin içi kararır, uzağı çizilmez.
    {
      const q: number[] = [];
      for (let i = 0; i < tip.length; i++) if (tip[i] !== DUV) { uzak[i] = 0; q.push(i); }
      for (let h = 0; h < q.length; h++) {
        const i = q[h], x = i % gen, z = (i / gen) | 0;
        if (uzak[i] >= KAYA_GORUS) continue;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, nz = z + dz;
          if (!ic(nx, nz)) continue;
          const j = hix(nx, nz);
          if (uzak[j] > uzak[i] + 1) { uzak[j] = uzak[i] + 1; q.push(j); }
        }
      }
    }

    this.kayaBoyu = new Float32Array(gen * der);
    for (let i = 0; i < boy.length; i++) if (tip[i] === DUV && uzak[i] <= KAYA_GORUS) this.kayaBoyu[i] = boy[i];

    // ---- Köprü: iki yanında (doğu-batı ya da kuzey-güney) 4 hücre içinde uçurum olan zemin ----
    const kopru = kopruHaritasi(tip);

    // ---- Duvar fenerleri (ışık kaynağı değil: parlak kutu + çevresine köşe renginde sıcak ışık) ----
    const fenerler: Array<{ x: number; z: number; yon: number }> = [];
    {
      const aday: Array<{ x: number; z: number; yon: number }> = [];
      for (let z = 0; z < der; z++) for (let x = 0; x < gen; x++) {
        const i = hix(x, z);
        if (tip[i] !== DUV || boy[i] < 1.5) continue;
        if (tipAl(x, z + 1) === ZEM) aday.push({ x: x + 0.5, z: z + 1.13, yon: PZ });
        else if (tipAl(x + 1, z) === ZEM) aday.push({ x: x + 1.13, z: z + 0.5, yon: PX });
      }
      for (let a = aday.length - 1; a > 0; a--) { const b = Math.floor(rng() * (a + 1)); [aday[a], aday[b]] = [aday[b], aday[a]]; }
      let zemin = 0;
      for (const t of tip) if (t === ZEM) zemin++;
      // 🛗 Ön salon küçük ama aydınlık: dört fener, birbirinden 3,5 hücre arayla.
      const salon = k.kat === ON_SALON_KAT;
      const azami = salon ? 4 : Math.max(1, Math.min(10, Math.round(zemin / 60)));
      const ara = salon ? 3.5 : 6;
      for (const f of aday) {
        if (fenerler.length >= azami) break;
        if (fenerler.every((g) => Math.hypot(g.x - f.x, g.z - f.z) >= ara)) fenerler.push(f);
      }
    }
    /** Kendi ışığı olan uçuruma (lav, zehir) yakınlık 0..1: kenar zemine onun renginde ışık düşer. */
    const isikliUcurum = this.lav || this.zehir;
    const lavYakin = (x: number, z: number) => {
      if (!isikliUcurum) return 0;
      let en = 9;
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (tipAl(Math.floor(x) + dx, Math.floor(z) + dz) === UCU) en = Math.min(en, Math.hypot(dx, dz));
      return Math.max(0, 1 - en / 2.6);
    };
    /** Uçurumun kenara düşen ışığının kanal çarpanları: lav sıcak turuncu, zehir yeşil. */
    const UI: Rgb = this.zehir ? [ZEHIR.isik[0], ZEHIR.isik[1], ZEHIR.isik[2]] : [1.7, 0.45, -0.35];
    /** Köşe rengine ışık (fener sıcak; lav ya da zehir kendi renginde): renk × (1 + ışık × renk). */
    const isikla = (c: Rgb, x: number, y: number, z: number): Rgb => {
      let f = 0;
      for (const fe of fenerler) { const d = Math.hypot(fe.x - x, (1.25 - y) * 0.7, fe.z - z); if (d < 3.4) f += (1 - d / 3.4) ** 2 * 0.9; }
      const l = lavYakin(x, z);
      if (f + l <= 0) return c;
      return kirp([c[0] * (1 + f * 1.0 + l * UI[0]), c[1] * (1 + f * 0.62 + l * UI[1]), c[2] * (1 + f * 0.25 + l * UI[2])]);
    };

    // ---- Zemin lekeleri: tohumlu kaba gürültü (6 hücrelik ızgara, çift doğrusal) ----
    // Kullanıcının örneğindeki açık lila alan gibi GENİŞ ve SEÇİLİR lekeler: eşik sabit değil, katın kendi
    // zemininden yüzdelikle seçilir (her katta zeminin ~%30'u leke). Kenar üç basamakta yumuşar (blok üslubu).
    const LG = 6, lgx = Math.ceil(gen / LG) + 2, lgz = Math.ceil(der / LG) + 2;
    const kafes = Array.from({ length: lgx * lgz }, () => rng());
    const leke = (x: number, z: number) => {
      const fx = x / LG, fz = z / LG, ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
      const v = (a: number, b: number) => kafes[a + b * lgx];
      const s = (t: number) => t * t * (3 - 2 * t);
      const u = s(tx), w = s(tz);
      return (v(ix, iz) * (1 - u) + v(ix + 1, iz) * u) * (1 - w) + (v(ix, iz + 1) * (1 - u) + v(ix + 1, iz + 1) * u) * w;
    };

    const lekeEsik = (() => {
      const v: number[] = [];
      for (let i = 0; i < tip.length; i++) if (tip[i] === ZEM) v.push(leke((i % gen) + 0.5, ((i / gen) | 0) + 0.5));
      v.sort((a, b) => a - b);
      const q = (p: number) => (v.length ? v[Math.min(v.length - 1, Math.floor(v.length * p))] : 2);
      return [q(0.66), q(0.7), q(0.76)];
    })();
    /** Lekenin gücü 0 · ⅓ · ⅔ · 1 (basamaklı yumuşak kenar). */
    const lekeGucu = (l: number) => (l >= lekeEsik[2] ? 1 : l >= lekeEsik[1] ? 2 / 3 : l >= lekeEsik[0] ? 1 / 3 : 0);

    const O = new Orgu();
    // ⚠️ Renk DOĞRUSALDIR (ekranda sRGB'ye çevrilir): açık leke zeminin ~2 katı olmazsa ekranda seçilmiyordu.
    const ZEMIN: Rgb = [0.58, 0.56, 0.8], LEKE: Rgb = [1.3, 1.06, 1.28], KOPRU: Rgb = [0.95, 0.9, 0.85];
    const uvTas = A.uv("tas"), uvKopru = A.uv("kopru");
    /** Zemin köşesinin karanlığı: değdiği kaya (alçak olan daha çok) — karanlık zemine dil gibi girer. */
    const koseAO = (cx: number, cz: number) => {
      let w = 0, al = 0;
      for (const [dx, dz] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) {
        const x = cx + dx, z = cz + dz;
        if (tipAl(x, z) !== DUV) continue;
        w++;
        if (!ic(x, z) || alcak[hix(x, z)]) al++;
      }
      return Math.max(0.3, 1 - w * 0.12 - al * 0.13);
    };

    // ---- Zemin (ve köprü) üst yüzleri + uçurum kenarları ----
    for (let z = 0; z < der; z++) for (let x = 0; x < gen; x++) {
      const i = hix(x, z);
      if (tip[i] !== ZEM) continue;
      const kp = !!kopru[i];
      const j = 0.96 + kesir(x, z) * 0.08;
      const l = leke(x + 0.5, z + 0.5);
      const taban = kp ? KOPRU : karis(ZEMIN, LEKE, lekeGucu(l));
      const kose = (cx: number, cz: number): Rgb => isikla(kat3(taban, j * koseAO(cx, cz)), cx, 0, cz);
      O.ust(x, z, x + 1, z + 1, 0, kp ? uvKopru : uvTas, [kose(x, z + 1), kose(x + 1, z + 1), kose(x + 1, z), kose(x, z)]);
      // Uçurum kenarı: zeminin dikey yüzü aşağı iner (köprüde ince tahta).
      const dip = (tema === "zehir" ? ZEHIR.y : tema === "su" ? SU_Y : LAV_Y) - 0.06;
      for (const [yon, dx, dz] of [[PX, 1, 0], [NX, -1, 0], [PZ, 0, 1], [NZ, 0, -1]] as const) {
        if (tipAl(x + dx, z + dz) !== UCU) continue;
        if (kp) {
          O.dikey(A, "kutuk_yan", yon, x, z, x + 1, z + 1, -0.22, 0, [0.55, 0.45, 0.38], [0.85, 0.75, 0.65]);
          // Korkuluk: kenarın iki ucunda dikme + üstte tırabzan (alçak: görüşü kapatmaz).
          const [ax, az, bx, bz] = dx > 0 ? [x + 0.86, z, x + 0.98, z + 1] : dx < 0 ? [x + 0.02, z, x + 0.14, z + 1] : dz > 0 ? [x, z + 0.86, x + 1, z + 0.98] : [x, z + 0.02, x + 1, z + 0.14];
          O.kutu(A, "kutuk_yan", ax, 0.3, az, bx, 0.38, bz, [0.9, 0.85, 0.8]);
          const ust = dx !== 0 ? [[ax, az + 0.04], [ax, bz - 0.16]] : [[ax + 0.04, az], [bx - 0.16, az]];
          for (const [px, pz] of ust) O.kutu(A, "kutuk_yan", px, 0, pz, px + 0.12, 0.42, pz + 0.12, [0.8, 0.75, 0.7]);
        } else {
          const ustR = isikla(kat3([0.5, 0.5, 0.62], j), x + 0.5, 0, z + 0.5);
          O.dikey(A, "tas", yon, x, z, x + 1, z + 1, dip, 0, kat3(ustR, 0.55), ustR);
        }
      }
    }

    // ---- Uçurum yüzeyi: zehir, su ya da lav ----
    const yuzey = new Orgu();
    const ucurumlar: number[] = [];
    for (let z = 0; z < der; z++) for (let x = 0; x < gen; x++) {
      if (tip[hix(x, z)] !== UCU) continue;
      if (tema === "zehir") {
        // Zehir yeşili bataklık: koyu çukurlar, parlak damarlar (lavınkiyle aynı dalga düzeni, başka evrede).
        const zc = (cx: number, cz: number): Rgb => {
          const n = 0.5 + 0.5 * Math.sin(cx * 2.3 + cz * 2.9 + 1.1) * Math.cos(cz * 2.1 - cx * 1.7);
          return karis(ZEHIR.koyu, ZEHIR.acik, n * n * n);
        };
        yuzey.ust(x, z, x + 1, z + 1, ZEHIR.y, [0, 0, 1, 1], [zc(x, z + 1), zc(x + 1, z + 1), zc(x + 1, z), zc(x, z)]);
        ucurumlar.push(x, z);
      } else if (tema === "su") yuzey.ust(x, z, x + 1, z + 1, SU_Y, [x * 0.5, -z * 0.5, (x + 1) * 0.5, -(z + 1) * 0.5], [[1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]]);
      else {
        // Erimiş kaya: koyu kızıl taban, sarı damarlar (köşe başına dalga; `leke` ızgarası yalnız kat boyunda).
        const lc = (cx: number, cz: number): Rgb => {
          const n = 0.5 + 0.5 * Math.sin(cx * 1.7 + cz * 2.3) * Math.cos(cz * 1.3 - cx * 0.9);
          return karis([0.78, 0.12, 0.02], [1, 0.72, 0.18], n * n);
        };
        yuzey.ust(x, z, x + 1, z + 1, LAV_Y, [0, 0, 1, 1], [lc(x, z + 1), lc(x + 1, z + 1), lc(x + 1, z), lc(x, z)]);
      }
    }
    if (yuzey.pos.length) {
      const m = new THREE.Mesh(yuzey.geometri(), tema === "su" ? this.suMat : tema === "zehir" ? this.zehirMat : this.lavMat);
      m.frustumCulled = false;
      G.add(m);
    }
    // Zehir kabarcıkları: az sayıda, tek toplu çizim; her döngüde başka bir uçurum hücresinde belirir (`kare`).
    if (tema === "zehir" && ucurumlar.length) {
      const hucre = ucurumlar.length / 2;
      const n = Math.max(ZEHIR_KABARCIK.enAz, Math.min(ZEHIR_KABARCIK.azami, Math.round(hucre / ZEHIR_KABARCIK.hucreBasina)));
      this.kabarcikHucre = Float32Array.from(ucurumlar);
      this.kabarcikSure = new Float32Array(n);
      this.kabarcikFaz = new Float32Array(n);
      const im = new THREE.InstancedMesh(this.kabarcikGeo, this.kabarcikMat, n);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (let b = 0; b < n; b++) {
        this.kabarcikSure[b] = ZEHIR_KABARCIK.sureEnAz + rng() * (ZEHIR_KABARCIK.sureEnCok - ZEHIR_KABARCIK.sureEnAz);
        this.kabarcikFaz[b] = rng() * 50;
        im.setMatrixAt(b, this.sifir);
      }
      this.kabarcikIm = this.ornekle(G, im);
    }

    // ---- Kaya: üst yüz (içi karanlık) + boy farkı olan yanlar (açık yere bakan duvar yüzü aydınlık) ----
    // Ortam ışığı açıldı (zemin seçilsin): kaya rengi aynı oranda kısıldı, kaya ve uçurum koyu kalır.
    const KAYA_YUZ: Rgb = [0.56, 0.46, 0.39];
    // 22 Kasım 2026 (kullanıcı, tablette): alçak kayaların üstü kapkaraydı, "boyanmamış boşluk" gibi duruyordu
    // ("ister uçurum yap ister duvar ör"). Artık KAYA gibi: kahverengi, ışık alan üst yüz + görünür basamak.
    // Öndeki (güney/doğu) kayalar yine alçak kalır: çocuğu ve zemini örtmez.
    const ustRenk = (i: number): Rgb => {
      const u = uzak[i], x = i % gen, z = (i / gen) | 0;
      const j = 0.92 + kesir(x, z) * 0.16;
      const k = (u <= 1 ? 0.62 : u === 2 ? 0.46 : 0.34) * j * (alcak[i] ? 1 : 0.85);
      return isikla(kat3(KAYA_YUZ, k), x + 0.5, boy[i], z + 0.5);
    };
    for (let z = 0; z < der; z++) for (let x = 0; x < gen; x++) {
      const i = hix(x, z);
      if (tip[i] !== DUV || uzak[i] > KAYA_GORUS) continue;
      const h = boy[i];
      const uc = ustRenk(i);
      O.ust(x, z, x + 1, z + 1, h, uvTas, [uc, uc, uc, uc]);
      for (const [yon, dx, dz] of [[PX, 1, 0], [NX, -1, 0], [PZ, 0, 1], [NZ, 0, -1]] as const) {
        const nx = x + dx, nz = z + dz;
        if (!ic(nx, nz)) continue;
        const j = hix(nx, nz), t = tip[j];
        if (t === DUV) {
          if (uzak[j] > KAYA_GORUS || boy[j] >= h - 0.01) continue;
          O.dikey(A, "tas", yon, x, z, x + 1, z + 1, boy[j], h, uc, uc);
          continue;
        }
        const alt = t === UCU ? (tema === "zehir" ? ZEHIR.y : tema === "su" ? SU_Y : LAV_Y) - 0.06 : 0;
        const mx = x + 0.5 + dx * 0.5, mz = z + 0.5 + dz * 0.5;
        const aC = isikla(kat3(KAYA_YUZ, 0.95), mx, 0.3, mz), uC = isikla(kat3(KAYA_YUZ, 0.5), mx, h, mz);
        O.dikey(A, "tas", yon, x, z, x + 1, z + 1, alt, h, aC, uC);
      }
    }
    // Fener askısı (kütük) — lamba örnekli çizimde.
    for (const f of fenerler) {
      if (f.yon === PZ) O.kutu(A, "kutuk_yan", f.x - 0.05, 0.9, f.z - 0.16, f.x + 0.05, 1.12, f.z - 0.02);
      else O.kutu(A, "kutuk_yan", f.x - 0.16, 0.9, f.z - 0.05, f.x - 0.02, 1.12, f.z + 0.05);
    }
    // Giriş: yukarı çıkan merdiven basamakları (eşiğin dışında).
    for (let r = 0; r < 3; r++) O.kutu(A, "kutuk_yan", MAGARA.giris.x + 0.1, -0.25 + r * 0.02, der + r * 0.25, MAGARA.giris.x + 0.9, 0.02 + r * 0.22, der + r * 0.25 + 0.25);

    // ---- Hücre eşyaları ve kırılabilirler ----
    const kaya: Array<{ i: number; x: number; z: number; w: number; h: number; renk: string | null; oran?: number }> = [];
    const benek: Array<{ i: number; x: number; y: number; z: number; renk: string }> = [];
    /** `parca`: [dx, y, dz, ölçek, dönüş] — verilmezse eski üçlü küme (çeşme). */
    const kristal: Array<{ i: number; x: number; z: number; renk: string; boy: number; parca?: number[][] }> = [];
    for (let z = 0; z < der; z++) for (let x = 0; x < gen; x++) {
      const i = hix(x, z);
      const c = H[i];
      const fr = kesir(x, z);
      switch (c.tur) {
        case "tas": {
          const p = 0.06 + fr * 0.05;
          kaya.push({ i, x: x + 0.5, z: z + 0.5, w: 1 - 2 * p, h: 0.78 + fr * 0.12, renk: null });
          if (c.soru) this.yildizlar.push({ x: x + 0.5, z: z + 0.5, faz: fr * 6, acik: true });
          break;
        }
        case "cevher": {
          kaya.push({ i, x: x + 0.5, z: z + 0.5, w: 0.84, h: 0.84, renk: madenRenk(c.maden!) });
          const r = madenRenk(c.maden!);
          for (const [bx, by, bz] of [[0.25, 0.5, 0.93], [0.68, 0.3, 0.93], [0.5, 0.86, 0.45], [0.93, 0.55, 0.4], [0.3, 0.86, 0.7]]) benek.push({ i, x: x + bx, y: by, z: z + bz, renk: r });
          break;
        }
        case "kristal": {
          // 🟫💎 Topraklı kristalli küp: kahverengi toprak gövde, üstünden ve yanlarından taşan parlak kristal küpler.
          kaya.push({ i, x: x + 0.5, z: z + 0.5, w: 0.84, h: 0.8 + fr * 0.06, renk: "#7a5236", oran: 0.62 });
          const a = fr * 6.28;
          kristal.push({ i, x: x + 0.5, z: z + 0.5, renk: madenRenk(c.maden!), boy: 1, parca: [
            [0.18, 0.9, 0.12, 1.25, a], [-0.2, 0.88, -0.16, 0.95, a + 1], [-0.05, 0.92, 0.26, 0.7, a + 2],
            [0.12, 0.42, 0.42, 1.0, 0.3], [-0.24, 0.62, 0.42, 0.75, -0.4],
            [0.42, 0.3, -0.12, 0.9, 0.5], [-0.42, 0.52, 0.16, 0.85, -0.2], [0.05, 0.36, -0.42, 0.8, 0.2],
          ] });
          break;
        }
        case "merdiven": this.merdivenKur(G, i); break;
        case "cesme": {
          O.kutu(A, "tas", x - 0.15, 0, z - 0.15, x + 1.15, 0.38, z + 1.15);
          const su = new THREE.Mesh(this.cesmeSuGeo, this.cesmeSuMat);
          su.position.set(x + 0.5, 0.39, z + 0.5); su.userData.paylasik = true;
          G.add(su);
          kristal.push({ i: -1, x: x + 0.5, z: z + 0.5, renk: "#b3e5fc", boy: 0.9 });
          break;
        }
        case "kalbi": {
          O.kutu(A, "tas", x + 0.1, 0, z + 0.1, x + 0.9, 0.3, z + 0.9);
          const m = new THREE.Mesh(this.kalbiGeo, this.kalbiMat);
          m.scale.set(1, 1.5, 1); m.position.set(x + 0.5, 1.1, z + 0.5); m.userData.paylasik = true;
          G.add(m); this.kalbi = m;
          break;
        }
        case "sandik": {
          // 🎁 Hazine sandığı: tahta gövde + altın kuşak.
          O.kutu(A, "kutuk_yan", x + 0.18, 0, z + 0.25, x + 0.82, 0.42, z + 0.75);
          O.kutu(A, "kutuk_yan", x + 0.16, 0.42, z + 0.23, x + 0.84, 0.56, z + 0.77);
          benek.push({ i: -1, x: x + 0.5, y: 0.4, z: z + 0.77, renk: "#ffca28" }, { i: -1, x: x + 0.25, y: 0.28, z: z + 0.77, renk: "#ffca28" }, { i: -1, x: x + 0.75, y: 0.28, z: z + 0.77, renk: "#ffca28" });
          break;
        }
        case "asansor":
          // 🛗 Asansör: A2 tahta asansörün 3B modeli `_ciftlikAsansor.ts`ten (kendi kuyu ağzı ve fenerleriyle); hücre boş kalır.
          break;
      }
    }
    if (k.kat === ON_SALON_KAT) this.salonSusu(O, benek);
    const sabit = new THREE.Mesh(O.geometri(), this.ayar.opak);
    sabit.frustumCulled = false;
    G.add(sabit);

    // ---- Örnekli çizimler ----
    const yuvaAl = (i: number): Yuva => {
      let y = this.yuva.get(i);
      if (!y) { y = { tur: H[i].tur, maden: H[i].maden, kaya: -1, benek: [], kristal: [], yildiz: -1 }; this.yuva.set(i, y); }
      return y;
    };
    const cl = new THREE.Color();
    this.kayaIm = null; this.benekIm = null; this.kristalIm = null; this.yildizIm = null;
    if (kaya.length) {
      const im = new THREE.InstancedMesh(this.kayaGeo, this.ayar.opak, kaya.length);
      this.kayaM = new Float32Array(kaya.length * 16);
      const gri = new THREE.Color();
      kaya.forEach((t, n) => {
        this._m.makeScale(t.w, t.h, t.w).setPosition(t.x, 0, t.z);
        this._m.toArray(this.kayaM, n * 16);
        im.setMatrixAt(n, this._m);
        const v = 0.86 + kesir(t.z, t.x) * 0.14;
        cl.setRGB(v, v, v);
        if (t.renk) cl.lerp(gri.set(t.renk), t.oran ?? 0.18);
        im.setColorAt(n, cl);
        yuvaAl(t.i).kaya = n;
      });
      this.kayaIm = this.ornekle(G, im);
    }
    if (benek.length) {
      const im = new THREE.InstancedMesh(this.benekGeo, this.benekMat, benek.length);
      this.benekM = new Float32Array(benek.length * 16);
      benek.forEach((b, n) => {
        this._m.makeTranslation(b.x, b.y, b.z);
        this._m.toArray(this.benekM, n * 16);
        im.setMatrixAt(n, this._m); im.setColorAt(n, cl.set(b.renk));
        if (b.i >= 0) yuvaAl(b.i).benek.push(n);
      });
      this.benekIm = this.ornekle(G, im);
    }
    if (kristal.length) {
      const adet = kristal.reduce((t, k) => t + (k.parca?.length ?? 3), 0);
      const im = new THREE.InstancedMesh(this.kristalGeo, this.kristalMat, adet);
      this.kristalM = new Float32Array(adet * 16);
      const e = new THREE.Euler();
      let n = 0;
      for (const kr of kristal) {
        // Çeşmenin kümesi (parca yok): üç küp üst üste dizili; ölçek 0.2'lik küpten eski boya (~0.4) getirir.
        const parcalar = kr.parca ?? [[0, 0.42 * kr.boy * 1.5, 0, 2 * kr.boy, 0.6], [0.2, 0.42 * kr.boy * 0.65 * 1.5, 0.1, 1.3 * kr.boy, 1.1], [-0.18, 0.42 * kr.boy * 0.55 * 1.5, -0.12, 1.1 * kr.boy, -0.5]];
        for (const [ox, oy, oz, b, don] of parcalar) {
          e.set(0, don, 0);
          this._q.setFromEuler(e);
          const bb = kr.boy * b;
          this._m.compose(this._v.set(kr.x + ox, oy, kr.z + oz), this._q, this._s.set(bb, bb, bb));
          this._m.toArray(this.kristalM, n * 16);
          im.setMatrixAt(n, this._m); im.setColorAt(n, cl.set(kr.renk));
          if (kr.i >= 0) yuvaAl(kr.i).kristal.push(n);
          n++;
        }
      }
      this.kristalIm = this.ornekle(G, im);
    }
    if (this.yildizlar.length) {
      const im = new THREE.InstancedMesh(this.yildizGeo, this.yildizMat, this.yildizlar.length);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.yildizlar.forEach((y, n) => { yuvaAl(hix(Math.floor(y.x), Math.floor(y.z))).yildiz = n; im.setMatrixAt(n, this.sifir); });
      this.yildizIm = this.ornekle(G, im);
    }
    if (fenerler.length) {
      const im = new THREE.InstancedMesh(this.fenerGeo, this.fenerMat, fenerler.length);
      fenerler.forEach((f, n) => im.setMatrixAt(n, this._m.makeTranslation(f.x, 1.25, f.z)));
      this.ornekle(G, im);
    }
    this.olcum.kur = performance.now() - t0;
    this.olcum.ucgen = (sabit.geometry.index?.count ?? 0) / 3;
    return G;
  }

  private ornekle(G: THREE.Group, im: THREE.InstancedMesh): THREE.InstancedMesh {
    im.frustumCulled = false;
    im.userData.paylasik = true;           // geometri kalıcı (örnek tamponları `dispose` ile atılır)
    G.add(im);
    return im;
  }

  /**
   * Merdiven: kara bir delik + içine inen tahta basamaklar. Saklı merdiven önceden çizilmez: kural onu çocuğun
   * kırdığı N'inci kırılabilirin (taş, cevher, kristal) hücresinde açar (`Kat.sakliMerdiven`); o kırılışta `guncelle` taşı gizler, burada kurar.
   */
  /**
   * 🛗 MADEN ÖN SALONUNUN süsü (`onSalonKati`): ahşap tahkimat (duvar boyunca direk + üst kiriş; kiriş odanın
   * üstünden geçmez, kamerayı örtmez), kuyu ağzının (merdiven) çerçevesi ve Madenci'nin ilan panosu (batı duvarında:
   * dik ekranda kamera doğudan bakar, pano ona döner). Yalnız süs: yürünürlük değişmez.
   */
  private salonSusu(O: Orgu, benek: Array<{ i: number; x: number; y: number; z: number; renk: string }>) {
    const A = this.ayar.atlas;
    const S = ON_SALON_ALAN;
    const bx = S.x0, dx = S.x1 + 1, kz = S.z0;           // batı ve doğu duvarının yüzü, kuzey duvarının yüzü
    const H = 2.05, K = 0.14;
    // Duvar tahkimatı: batı ve doğu duvarında iki çift direk, aralarında duvara yaslı kiriş.
    for (const z of [kz + 1, kz + 4]) {
      O.kutu(A, "kutuk_yan", bx, 0, z - K / 2, bx + K, H, z + K / 2);
      O.kutu(A, "kutuk_yan", dx - K, 0, z - K / 2, dx, H, z + K / 2);
    }
    O.kutu(A, "kutuk_yan", bx, H - 0.02, kz + 1 - K / 2, bx + K + 0.04, H + 0.14, kz + 4 + K / 2);
    O.kutu(A, "kutuk_yan", dx - K - 0.04, H - 0.02, kz + 1 - K / 2, dx, H + 0.14, kz + 4 + K / 2);
    // Kuzey duvarı: köşe direkleri ve duvar boyu kiriş.
    for (const x of [bx + 0.5, dx - 0.5]) O.kutu(A, "kutuk_yan", x - K / 2, 0, kz, x + K / 2, H, kz + K);
    O.kutu(A, "kutuk_yan", bx + 0.4, H - 0.02, kz, dx - 0.4, H + 0.14, kz + K + 0.04);
    // Kuyu ağzının çerçevesi: merdivenin iki kenarında kalın direk (kendi karesinin içinde, yan karelere taşmaz),
    // üstte kiriş, kirişte sarı uyarı şeridi.
    const mx = ON_SALON_MERDIVEN.x, mz = ON_SALON_MERDIVEN.z;
    for (const x of [mx + 0.11, mx + 0.89]) O.kutu(A, "kutuk_yan", x - 0.09, 0, mz + 0.03, x + 0.09, 1.75, mz + 0.22);
    O.kutu(A, "kutuk_yan", mx + 0.01, 1.7, mz + 0.01, mx + 0.99, 1.9, mz + 0.3);
    O.kutu(A, "ev_sari", mx + 0.05, 1.74, mz + 0.32, mx + 0.95, 1.86, mz + 0.34);
    for (const t of [0.2, 0.5, 0.8]) benek.push({ i: -1, x: mx + t, y: 1.8, z: mz + 0.36, renk: "#2b2b2b" });
    // İlan panosu (batı duvarı, odanın ortası): iki ayak, tahta pano, üstünde maden haritası (renkli noktalar).
    const pz = kz + 2.5;
    for (const z of [pz - 0.55, pz + 0.55]) O.kutu(A, "kutuk_yan", bx + 0.04, 0, z - 0.05, bx + 0.14, 1.75, z + 0.05);
    O.kutu(A, "tahta", bx + 0.05, 0.85, pz - 0.65, bx + 0.17, 1.7, pz + 0.65);
    O.kutu(A, "ev_beyaz", bx + 0.17, 0.95, pz - 0.52, bx + 0.19, 1.6, pz - 0.02);
    O.kutu(A, "ev_sari", bx + 0.17, 1.02, pz + 0.08, bx + 0.19, 1.55, pz + 0.52);
    for (const [y, z, r] of [[1.45, -0.4, "#4fa3f7"], [1.25, -0.25, "#d9804a"], [1.1, -0.38, "#ffca28"], [1.42, 0.2, "#e53935"], [1.2, 0.36, "#5dff8a"]] as Array<[number, number, string]>) {
      benek.push({ i: -1, x: bx + 0.2, y, z: pz + z, renk: r });
    }
  }

  private merdivenKur(G: THREE.Group, i: number) {
    const var_ = this.merdivenler.get(i);
    if (var_) { var_.visible = true; return; }
    const A = this.ayar.atlas;
    const x = i % MAGARA.gen, z = Math.floor(i / MAGARA.gen);
    const o = new Orgu();
    o.kutu(A, "kutuk_yan", x + 0.08, 0, z + 0.08, x + 0.92, 0.05, z + 0.18);
    o.kutu(A, "kutuk_yan", x + 0.08, 0, z + 0.82, x + 0.92, 0.05, z + 0.92);
    for (const lx of [0.3, 0.7]) o.kutu(A, "kutuk_yan", x + lx - 0.04, 0.0, z + 0.3, x + lx + 0.04, 0.55, z + 0.38);
    o.kutu(A, "kutuk_yan", x + 0.26, 0.46, z + 0.3, x + 0.74, 0.52, z + 0.38);
    const g = new THREE.Group();
    const m = new THREE.Mesh(o.geometri(), this.ayar.opak);
    const delik = new THREE.Mesh(this.delikGeo, this.delikMat);
    delik.position.set(x + 0.5, 0.012, z + 0.5); delik.userData.paylasik = true;
    g.add(m, delik);
    G.add(g);
    this.merdivenler.set(i, g);
  }

  /**
   * Aynı katın yeni hâli (kırılış, patlama halkası, yıldızın sönmesi, merdivenin açılması): yalnız değişen
   * hücrelerin örnekleri gizlenir/gösterilir. Çizimle karşılanamayan bir değişiklik varsa (başka kat, duvar
   * ya da uçurum değişti, yuvası olmayan taş) `false` döner: sahne baştan kurar.
   */
  guncelle(k: Kat): boolean {
    if (!this.grup || k.kat !== this.katNo || k.bicim !== this.bicim || k.hucreler.length !== this.iz.length) return false;
    const t0 = performance.now();
    const H = k.hucreler;
    // Önce sına (yarım uygulanmış güncelleme kalmasın), sonra uygula.
    const degisen: number[] = [];
    for (let i = 0; i < H.length; i++) {
      const a = this.iz[i], b = H[i];
      if (a.tur === b.tur && a.maden === b.maden && a.soru === !!b.soru) continue;
      const yv = this.yuva.get(i);
      const aK = kirilir(a.tur), bK = kirilir(b.tur);
      const bosA = a.tur === "bos" || a.tur === "merdiven", bosB = b.tur === "bos" || b.tur === "merdiven";
      if (aK && bK) { if (a.tur !== b.tur || a.maden !== b.maden || (b.soru && (!yv || yv.yildiz < 0))) return false; }
      else if (aK && bosB) { /* kırıldı */ }
      else if (bosA && bK) { if (!yv || yv.tur !== b.tur || yv.maden !== b.maden || (b.soru && yv.yildiz < 0)) return false; }
      else if (bosA && bosB) { /* merdiven ↔ boş */ }
      else return false;
      degisen.push(i);
    }
    let kM = false, bM = false, krM = false;
    for (const i of degisen) {
      const b = H[i], yv = this.yuva.get(i);
      const goster = kirilir(b.tur);
      if (yv) {
        if (yv.kaya >= 0 && this.kayaIm) { this.kayaIm.setMatrixAt(yv.kaya, goster ? this._m.fromArray(this.kayaM, yv.kaya * 16) : this.sifir); kM = true; }
        for (const n of yv.benek) if (this.benekIm) { this.benekIm.setMatrixAt(n, goster ? this._m.fromArray(this.benekM, n * 16) : this.sifir); bM = true; }
        for (const n of yv.kristal) if (this.kristalIm) { this.kristalIm.setMatrixAt(n, goster ? this._m.fromArray(this.kristalM, n * 16) : this.sifir); krM = true; }
        if (yv.yildiz >= 0) this.yildizlar[yv.yildiz].acik = goster && !!b.soru;
      }
      if (b.tur === "merdiven") this.merdivenKur(this.grup, i);
      else { const mg = this.merdivenler.get(i); if (mg) mg.visible = false; }
      this.iz[i] = { tur: b.tur, maden: b.maden, soru: !!b.soru };
    }
    if (kM && this.kayaIm) this.kayaIm.instanceMatrix.needsUpdate = true;
    if (bM && this.benekIm) this.benekIm.instanceMatrix.needsUpdate = true;
    if (krM && this.kristalIm) this.kristalIm.instanceMatrix.needsUpdate = true;
    this.olcum.guncelle = performance.now() - t0;
    return true;
  }

  /** Her kare: yıldızlar kameraya döner ve nabız gibi atar; lav hafifçe parlar; zehir yavaşça nabız atar, kabarcıklar belirip patlar. */
  kare(zaman: number, kamera: THREE.Camera) {
    const im = this.yildizIm;
    if (im) {
      kamera.getWorldQuaternion(this._q);
      this.yildizlar.forEach((y, n) => {
        if (!y.acik) { im.setMatrixAt(n, this.sifir); return; }
        const o = 0.32 + Math.sin(zaman * 3 + y.faz) * 0.1;
        this._m.compose(this._v.set(y.x, 1.05, y.z), this._q, this._s.set(o, o, o));
        im.setMatrixAt(n, this._m);
      });
      im.instanceMatrix.needsUpdate = true;
    }
    if (this.lav) { const p = 0.86 + Math.sin(zaman * 1.7) * 0.1; this.lavMat.color.setRGB(p, p, p); }
    if (this.zehir) {
      const p = ZEHIR.nabizTaban + Math.sin(zaman * ZEHIR.nabizHiz) * ZEHIR.nabizGenlik;
      this.zehirMat.color.setRGB(p, p, p);
      this.kabarciklar(zaman);
    }
  }

  /**
   * Kabarcık döngüsü (u = 0..1): %0-35 yok · %35-85 yüzeyden yükselip şişer · %85-100 yassılıp genişleyerek
   * patlar. Her döngüde başka bir uçurum hücresine geçer; yer döngü sayacından türer (kare başına rastgele yok).
   */
  private kabarciklar(zaman: number) {
    const im = this.kabarcikIm;
    if (!im) return;
    const H = this.kabarcikHucre, hn = H.length / 2;
    for (let b = 0; b < im.count; b++) {
      const t = (zaman + this.kabarcikFaz[b]) / this.kabarcikSure[b];
      const dongu = Math.floor(t), u = t - dongu;
      if (u < 0.35) { im.setMatrixAt(b, this.sifir); continue; }
      const h = (((dongu * 7919 + b * 104729) % hn) + hn) % hn;
      const x = H[h * 2] + 0.2 + kesir(dongu + b, b * 3.1) * 0.6, z = H[h * 2 + 1] + 0.2 + kesir(b * 1.7, dongu * 0.9) * 0.6;
      let r: number, sy: number, y: number;
      if (u < 0.85) { const g = (u - 0.35) / 0.5; r = ZEHIR_KABARCIK.boy * (0.3 + 0.7 * g); sy = r; y = ZEHIR.y + r * (0.2 + 0.4 * g); }
      else { const g = (u - 0.85) / 0.15; r = ZEHIR_KABARCIK.boy * (1 + 0.6 * g) * (1 - g * g); sy = r * (1 - 0.7 * g); y = ZEHIR.y + sy * 0.3; }
      this._m.compose(this._v.set(x, y, z), this._q0, this._s.set(r, sy, r));
      im.setMatrixAt(b, this._m);
    }
    im.instanceMatrix.needsUpdate = true;
  }

  /** Bu hücrenin çizimdeki hâli (geliştirme ölçümü için). */
  hucreIzi(i: number): Iz | undefined { return this.iz[i]; }
}
