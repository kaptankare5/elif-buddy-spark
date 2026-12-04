// 🦅 Kelime Çiftliği — BİNA YERLEŞTİRME KİPİ: kuşbakışı, parmakla sürükle, Tamam (24 Kasım 2026).
//
// Kullanıcı: *"karakter yürürken yeri değişiyor (gölge çocuğun önünde onu izliyor), o biraz kötü. Daha güzel olur:
// kuşbakışı görsek, yakınlaştırıp uzaklaştırabilse, o kulübeyi istediği yere parmağıyla koysa, en sonda 'bu olur' deyip
// Tamam'a bassa."*
//
// Kip açılınca (`CiftlikGame.tsx` → `yerlesBaslat`):
//  · Kamera yumuşakça KUŞBAKIŞINA geçer (`SahneCiftlik.kusBakis`; daha dik eğim `KUS.EGIM`, daha uzak). Çocuk yürümez:
//    joystick ve klavye yürüyüşü kapalı; dokunuşları tuvalin üstündeki yerleştirme yüzeyi alır.
//  · Tek parmak GÖLGENİN ÜSTÜNDE başlarsa gölgeyi sürükler (kareye oturarak: tutulan kare parmağın altında kalır);
//    başka yerde başlayıp kayarsa haritayı kaydırır; kaymadan kalkarsa gölge o kareye gelir (ortası oraya).
//  · İki parmak yakınlaştırır/uzaklaştırır (cimdik); masaüstünde fare tekerleği. Sınırlar: `kusUzakAraligi`,
//    `kusMerkezSinirla` (kameranın baktığı nokta haritanın dışına çıkmaz).
//  · Kırmızı gölgenin nedeni kısa bir simgeyle (`yerNedenSimgesi`): 🌱 tarla, 🏠 bina, 🛤️ yol, 🪨 büyük engel…
// Kurallar (`binaYeriUygunMu`) ve kurma/taşıma akışı (`yerlestirmeBitir`) değişmedi; yalnız giriş yolu yeni.
import * as THREE from "three";
import { W, D, BL, ZEMIN_Y, haritadaMi, ilkHarita, blokAl, kix } from "./_ciftlikHarita";
import {
  binaBloklari, binaKareleri, binaOnSeridi, binaCitKareleri, binaYeriBul, binaBoyu, tuccarAlanindaMi, evYasakKaresiMi,
  yerlestirmeBaslat, yerlestirmeDokun, yerlestirmeEngeli, yapiKareleri, yapiOnKareleri, yapiYeriBul, type BinaYerlestirme, type BinaTur, type Kare,
} from "./_ciftlikBina";
import { devEngelVarMi } from "./_ciftlikDevEngel";
import type { CiftlikDurum, YapiId } from "./_ciftlikMantik";

/** Kuşbakışı kameranın sayıları. */
export const KUS = {
  /** Eğim (radyan; normal kamera `KAMERA_EGIM` 0,96 ≈ 55°): ≈ 72°, yukarıdan ama binaların yüzü hâlâ seçilir. */
  EGIM: 1.25,
  /** Açılışta ekranın KISA kenarına sığan blok sayısı (telefonda dikeyde ≈ 16 blok genişlik: çiftliğin geniş bir kısmı). */
  ACILIS_BLOK: 16,
  /** Yakınlaştırma sınırları: kısa kenarda en az / en çok bu kadar blok görünür. */
  EN_YAKIN_BLOK: 7,
  EN_UZAK_BLOK: 26,
  /** Geçiş hızı (1/sn): kuşbakışına giriş ve çocuğa dönüş `1 − e^(−dt·GECIS)` ile (≈ 0,6 sn). */
  GECIS: 5,
  /** Kameranın baktığı nokta haritanın kenarından en çok bu kadar içeride kalır (blok). */
  KENAR: 1,
  /** Parmak bu kadar (px) kaymadan kalkarsa dokunuş; daha çok kayarsa sürükleme. */
  ESIK: 12,
  /** Fare tekerleğinin bir "tıkı" (deltaY ≈ 100) uzaklığı ≈ %16 değiştirir. */
  TEKERLEK: 0.0015,
} as const;

/** Kuşbakışı kameranın durumu: baktığı yer noktası ve uzaklığı (sahne bunu yumuşakça izler). */
export interface KusKamera { x: number; z: number; uzak: number }

/**
 * Ekranın kısa kenarına `blok` kadar yer sığdıran uzaklık. `yarimTan`: dikey görüş açısının yarısının tanjantı,
 * `oran`: en / boy. (Kuşbakışında eğim dik olduğundan düz bakış yaklaşımı yeterli.)
 */
export const kusUzakligi = (blok: number, yarimTan: number, oran: number) => blok / (2 * yarimTan * Math.min(1, Math.max(0.2, oran)));
/** Yakınlaştırma aralığı (pinch / tekerlek bunun dışına çıkmaz). */
export const kusUzakAraligi = (yarimTan: number, oran: number) => ({ min: kusUzakligi(KUS.EN_YAKIN_BLOK, yarimTan, oran), max: kusUzakligi(KUS.EN_UZAK_BLOK, yarimTan, oran) });
export const kusUzakSinirla = (uzak: number, a: { min: number; max: number }) => Math.min(a.max, Math.max(a.min, uzak));
/** Kameranın baktığı nokta harita içinde (`KUS.KENAR` pay): kaydırınca okyanusa uçup gitmez. */
export function kusMerkezSinirla(k: KusKamera): KusKamera {
  k.x = Math.min(W - KUS.KENAR, Math.max(KUS.KENAR, k.x));
  k.z = Math.min(D - KUS.KENAR, Math.max(KUS.KENAR, k.z));
  return k;
}

/**
 * EKRAN → DÜNYA: ekran noktasının (CSS px, `rect` tuvalin kutusu) zemin düzlemindeki (y = `zeminY`) karşılığı.
 * Işın yere inmiyorsa (ufka bakış) null.
 */
export function ekranZeminNoktasi(camera: THREE.Camera, rect: { left: number; top: number; width: number; height: number }, cx: number, cy: number, zeminY = ZEMIN_Y): { x: number; z: number } | null {
  const nd = new THREE.Vector2(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(nd, camera);
  const t = (zeminY - ray.ray.origin.y) / ray.ray.direction.y;
  if (!(t > 0) || !Number.isFinite(t)) return null;
  const p = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
  return { x: p.x, z: p.z };
}
/** DÜNYA → KARE: noktanın oturduğu kare (tam sayı). */
export const noktaKaresi = (p: { x: number; z: number } | null): Kare | null => (p ? { x: Math.floor(p.x), z: Math.floor(p.z) } : null);

/** Gölgenin kapladığı kutu (bina + kapı önü şeridi + bahçe çiti; kareler [x0, x1) × [z0, z1)). */
export function golgeKutusu(y: BinaYerlestirme): { x0: number; z0: number; x1: number; z1: number } {
  if (y.yapi) return { x0: y.x, z0: y.z, x1: y.x + 2, z1: y.z + 3 };
  const b = { tur: y.tur, x: y.x, z: y.z, kademe: y.kademe, yon: y.yon };
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  const ekle = (x: number, z: number) => { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x + 1); z1 = Math.max(z1, z + 1); };
  for (const k of binaKareleri(y.tur, y.x, y.z, y.kademe, y.yon)) ekle(k.x, k.z);
  for (const k of binaOnSeridi(y.tur, y.x, y.z, y.kademe, y.yon)) ekle(k.x, k.z);
  for (const [x, , z] of binaBloklari(b)) ekle(x, z);
  return { x0, z0, x1, z1 };
}
/** Bu kareye dokunmak gölgeyi TUTMAK mı (gölgenin kutusunda mı). */
export function golgeyeDegdiMi(y: BinaYerlestirme, kx: number, kz: number): boolean {
  const k = golgeKutusu(y);
  return kx >= k.x0 && kx < k.x1 && kz >= k.z0 && kz < k.z1;
}
/** Gölgenin ortası (dünya): kamera ilk ona bakar, neden simgesi onun üstünde durur. */
export function golgeOrtasi(y: BinaYerlestirme): { x: number; z: number } {
  if (y.yapi) return { x: y.x + 1, z: y.z + 1 };
  const t = binaBoyu(y.tur, y.kademe, y.yon);
  return { x: y.x + t.en / 2, z: y.z + t.boy / 2 };
}

/**
 * Kipin ilk gölgesi: `yerlestirmeBaslat` (karakterin yakınındaki ilk uygun yer, `binaYeriBul`, 13 blok içinde); orada yer
 * yoksa uzaklık sınırı olmadan en yakın uygun yer (artık kamera gölgeye bakıyor: uzak yer de görünür). Hiç yer yoksa önü.
 */
export function kipBaslat(d: CiftlikDurum, tur: BinaTur, tasi: boolean, px: number, pz: number, bakis: number, yapi?: YapiId): BinaYerlestirme {
  if (yapi) {
    // 🪚 Küçük yapı (2×2): çocuğun yakınındaki ilk uygun yer; yoksa önü (kırmızı).
    const k = yapiYeriBul(d, px, pz + 4) ?? { x: Math.floor(px) - 1, z: Math.floor(pz) + 1 };
    return { tur, tasi: false, x: k.x, z: k.z, on: "", kademe: 1, yon: 0, yapi };
  }
  const y = yerlestirmeBaslat(d, tur, tasi, px, pz, bakis);
  if (yerlestirmeEngeli(d, y)) {
    const k = binaYeriBul(d, tur, px, pz, tasi ? tur : undefined, y.kademe, y.yon);
    if (k) { y.x = k.x; y.z = k.z; y.yon = k.yon; }
  }
  return y;
}

/**
 * Kırmızı gölgenin NEDENİ (kısa simge; uygunsa null). `binaYeriUygunMu`nun üç cevabını çocuğun anlayacağı şeye ayırır:
 *  · "tarla" → 🌱 · "bina" → 🪨 (çok büyük engel) ya da 🏠 (başka bina / bahçesi / evin önü)
 *  · "bolge" → 🚫 (harita dışı) · 🛒 (tüccarın yeri) · 🏠 (ev, dükkân, evin önü) · 🛤️ (yol) · 💧 (su) · 🌳 (ağaç) · yoksa 🚫 (izin verilmeyen yer)
 */
export function yerNedenSimgesi(d: CiftlikDurum, y: BinaYerlestirme): string | null {
  const neden = yerlestirmeEngeli(d, y);
  if (!neden) return null;
  if (neden === "tarla") return "🌱";
  // 🌿 Alanda çalı, taş, kütük ya da kaya var: önce çocuk temizler (24 Kasım 2026).
  if (neden === "yabani") return "🌿";
  const b = { tur: y.tur, x: y.x, z: y.z, kademe: y.kademe, yon: y.yon };
  const kareler = y.yapi ? [...yapiKareleri(y.x, y.z), ...yapiOnKareleri(y.x, y.z)]
    : [...binaKareleri(y.tur, y.x, y.z, y.kademe, y.yon), ...binaOnSeridi(y.tur, y.x, y.z, y.kademe, y.yon), ...binaCitKareleri(b)];
  if (neden === "bina") return kareler.some((k) => devEngelVarMi(d, k.x, k.z)) ? "🪨" : "🏠";
  if (kareler.some((k) => !haritadaMi(k.x, k.z))) return "🚫";
  if (kareler.some((k) => tuccarAlanindaMi(k.x, k.z))) return "🛒";
  const h = ilkHarita();
  const blok = (k: Kare, dy: number) => blokAl(h, k.x, ZEMIN_Y + dy, k.z);
  // Ev, dükkân, Pıtırcık evleri (duvar, çatı, tezgâh…) ve evin önündeki sabit yerler: 🏠 (yoldan önce: evin önü de yol).
  const yapiMi = (k: Kare) => { for (let dy = 0; dy <= 4; dy++) if (YAPI_BLOKLARI.has(blok(k, dy))) return true; return false; };
  if (kareler.some((k) => yapiMi(k) || evYasakKaresiMi(k.x, k.z))) return "🏠";
  if (kareler.some((k) => blok(k, -1) === BL.YOL || blok(k, 0) === BL.YOL)) return "🛤️";
  if (kareler.some((k) => blok(k, -1) === BL.SU || blok(k, 0) === BL.SU || h.golKareleri.some((g) => Math.abs(g.x - k.x) <= 1 && Math.abs(g.z - k.z) <= 1))) return "💧";
  const agac = new Set(h.agaclar.map((a) => kix(a.x, a.z)));
  if (kareler.some((k) => agac.has(kix(k.x, k.z)) || blok(k, 0) === BL.KUTUK || blok(k, 1) === BL.YAPRAK || blok(k, 1) === BL.KUTUK)) return "🌳";
  return "🚫";
}

/** İnsan yapısı bloklar (ev, dükkân, Pıtırcık evleri): üstüne gelen gölgenin nedeni 🏠. */
const YAPI_BLOKLARI: ReadonlySet<number> = new Set([
  BL.TAHTA, BL.CATI, BL.CAM, BL.KAPI, BL.SANDIK, BL.TENTE_K, BL.TENTE_B, BL.TEZGAH, BL.AHIR, BL.PANO, BL.KAPI_UST, BL.CATI_GRI, BL.OCAK,
  BL.EV_MAVI, BL.EV_YESIL, BL.EV_PEMBE, BL.EV_SARI, BL.EV_TURUNCU, BL.EV_MOR, BL.EV_BEYAZ, BL.EV_LACIVERT,
]);
/** Jestin ekranı dünyaya çevirmesi için (oyunda kamera + tuval; testte sahte). */
export interface JestGoz {
  /** Ekran noktasının zemindeki karşılığı (kesirli); yoksa null. */
  nokta(cx: number, cy: number): { x: number; z: number } | null;
}
export type JestSonuc = "yok" | "golge" | "kamera" | "dokun";
type Parmak = { x: number; y: number; sx: number; sy: number };

/**
 * 👆 Yerleştirme yüzeyinin dokunuş kuralları (saf: ekran → dünya `JestGoz`tan). Kipler:
 *  · "golge": gölgenin üstünde başlayan tek parmak — tutulan kare parmağın altında kalır, gölge kareye oturur.
 *  · "bekle" → "kaydir": başka yerde başlayan parmak eşiği (`KUS.ESIK`) geçince harita kayar (parmağın altındaki yer
 *    parmakla gider); eşiği geçmeden kalkarsa DOKUNUŞ: gölge o kareye gelir (`yerlestirmeDokun`).
 *  · "cimdik": ikinci parmak değince (gölge sürüklemesi de biter): iki parmağın arası açıldıkça yakınlaşır.
 */
export class YerlesJest {
  private p = new Map<number, Parmak>();
  mod: "yok" | "bekle" | "golge" | "kaydir" | "cimdik" = "yok";
  private tut: { kx: number; kz: number; gx: number; gz: number } | null = null;
  private cimdik0: { d: number; uzak: number } | null = null;

  bas(id: number, cx: number, cy: number, y: BinaYerlestirme, kam: KusKamera, g: JestGoz) {
    this.p.set(id, { x: cx, y: cy, sx: cx, sy: cy });
    if (this.p.size >= 2) {
      const [a, b] = [...this.p.values()];
      this.mod = "cimdik"; this.tut = null;
      this.cimdik0 = { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), uzak: kam.uzak };
      return;
    }
    const k = noktaKaresi(g.nokta(cx, cy));
    if (k && golgeyeDegdiMi(y, k.x, k.z)) { this.mod = "golge"; this.tut = { kx: k.x, kz: k.z, gx: y.x, gz: y.z }; }
    else this.mod = "bekle";
  }

  kay(id: number, cx: number, cy: number, y: BinaYerlestirme, kam: KusKamera, g: JestGoz, aralik: { min: number; max: number }): JestSonuc {
    const q = this.p.get(id);
    if (!q) return "yok";
    let ox = q.x, oy = q.y;
    q.x = cx; q.y = cy;
    if (this.mod === "cimdik") {
      if (this.p.size < 2 || !this.cimdik0) return "yok";
      const [a, b] = [...this.p.values()];
      const dd = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      const yeni = kusUzakSinirla(this.cimdik0.uzak * (this.cimdik0.d / dd), aralik);
      if (yeni === kam.uzak) return "yok";
      kam.uzak = yeni;
      return "kamera";
    }
    if (this.mod === "golge" && this.tut) {
      const k = noktaKaresi(g.nokta(cx, cy));
      if (!k) return "yok";
      const nx = this.tut.gx + k.x - this.tut.kx, nz = this.tut.gz + k.z - this.tut.kz;
      if (nx === y.x && nz === y.z) return "yok";
      y.x = nx; y.z = nz;
      return "golge";
    }
    if (this.mod === "bekle") {
      if (Math.hypot(cx - q.sx, cy - q.sy) <= KUS.ESIK) return "yok";
      // Eşik geçildi: kaydırma parmağın İLK değdiği yerden sayılır (eşiğin altındaki kayma kaybolmasın).
      this.mod = "kaydir"; ox = q.sx; oy = q.sy;
    }
    if (this.mod === "kaydir") {
      const a = g.nokta(ox, oy), b = g.nokta(cx, cy);
      if (!a || !b) return "yok";
      kam.x += a.x - b.x; kam.z += a.z - b.z;
      kusMerkezSinirla(kam);
      return "kamera";
    }
    return "yok";
  }

  birak(id: number, cx: number, cy: number, y: BinaYerlestirme, g: JestGoz): JestSonuc {
    const q = this.p.get(id);
    if (!q) return "yok";
    this.p.delete(id);
    if (this.mod === "cimdik") {
      // Bir parmak kaldı: o artık haritayı kaydırır (gölgeyi değil; dokunuş da sayılmaz).
      this.cimdik0 = null;
      this.mod = this.p.size ? "kaydir" : "yok";
      return "yok";
    }
    const mod = this.mod;
    this.mod = "yok"; this.tut = null;
    if (mod === "bekle" && Math.hypot(cx - q.sx, cy - q.sy) <= KUS.ESIK) {
      const k = noktaKaresi(g.nokta(cx, cy));
      if (!k) return "yok";
      yerlestirmeDokun(y, k.x, k.z);
      return "dokun";
    }
    return "yok";
  }

  /** Fare tekerleği: aşağı (deltaY > 0) uzaklaşır. */
  tekerlek(deltaY: number, kam: KusKamera, aralik: { min: number; max: number }): JestSonuc {
    const yeni = kusUzakSinirla(kam.uzak * Math.exp(deltaY * KUS.TEKERLEK), aralik);
    if (yeni === kam.uzak) return "yok";
    kam.uzak = yeni;
    return "kamera";
  }

  /**
   * Sistem parmağı iptal etti (pointercancel). Hiç parmak kalmadıysa sıfırlanır; cimdikten bir parmak kaldıysa o
   * parmak haritayı kaydırmayı sürdürür (ölü kalmasın; denetçi, 24 Kasım 2026).
   */
  iptal(id: number) {
    this.p.delete(id);
    if (!this.p.size) { this.sifirla(); return; }
    if (this.mod === "cimdik") { this.cimdik0 = null; this.mod = "kaydir"; }
  }
  sifirla() { this.p.clear(); this.mod = "yok"; this.tut = null; this.cimdik0 = null; }
}
