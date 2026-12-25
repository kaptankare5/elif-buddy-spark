// 🎯 Kelime Çiftliği — DOKUNUŞUN ve DÜĞMENİN HEDEFİ: aynı bakışa birden çok şey düşerse hangisi (saf; React ve three yok).
//
// Kullanıcı (15 Aralık 2026): *"marketin yanında çalılar var. Çalıları keseyim diyorum, market açılıyor. Sonra Pıtırcık
// falan çiftliğe geliyor. Çiftliği sulamak istiyorum ama Pıtırcığa dokunuyorum. Ama ayrı düğme olsun da istemiyorum.
// … Pıtırcıktır, çimenlerdir, böyle basacak yerlerde çıkmazlar veya oraya gitmezler."*
// Hata TÜRÜ, sırasıyla:
//  1. İŞ YAPAN HEDEF ÖNCE: bakılan karede bir iş YAPILABİLİYORSA (ek, sula, topla, çalı/ot/taş kes…) o kazanır; kişi, kapı,
//     tezgâh ancak sonra. Gri bilgi hâli ("Bekle", "Kova boş", "Tohum yok", çok büyük engel) iş YAPMAZ: kişiden ve
//     sabit yerden SONRA gelir (yoksa ekili karenin arkasındaki Tüccar'a ya da kapıya ulaşılamıyordu; denetçi). Sabit
//     yerlerin dokunma alanı BURADA tanımlıdır, oyuna pay eklenmez.
//  2. Kişiler (Pıtırcık) iş alanında DURMAZ, beklemez; üstünden yürüyerek geçebilir (`kisiDurusKaresi`).
//  3. İş otları sabit yerin dibinde doğmaz (`yerDibiMi`: yabani ve yeni ot çıkmaz; tarla kuralı değişmez).
// Oyunun `hedefBul`'u ve bekçi AYNI işlevleri çağırır.
// ⚠️ Yalnız sabit tablolar içe aktarılır (`_ciftlikArazi` ve `_ciftlikMantik` bunu çalışma zamanında içe aktarır).
import { NOKTALAR } from "./_ciftlikHarita";
import { TUCCAR_YERI } from "./_ciftlikTakvim";
import { ORMAN_KAPISI } from "./_ciftlikOrman";
import type { KareEylemi } from "./_ciftlikMantik";

// ---- 📍 sabit yerlerin dokunma alanı ----------------------------------------------------------------------------
export type SabitYerTur = "kapi" | "sandik" | "pano" | "ocak" | "dukkan" | "orman" | "tuccar";
type Alan = { daire: { x: number; z: number; r: number } } | { dik: { x0: number; z0: number; x1: number; z1: number } };
const K = NOKTALAR;
/**
 * Bakılan nokta (çocuğun önündeki nokta, dünya) bu alanın içindeyse yer seçilir. Alan yerin gövdesi ve önündeki
 * duruş yeridir (çocuk yerin önünde durup ona bakınca bakılan nokta buraya düşer); fazladan pay yok.
 */
export const SABIT_YER_ALANLARI: Readonly<Record<SabitYerTur, Alan>> = {
  kapi: { daire: { x: K.kapi.x + 0.5, z: K.kapi.z + 1, r: 0.95 } },
  sandik: { daire: { x: K.sandik.x + 0.5, z: K.sandik.z + 0.5, r: 1.05 } },
  pano: { daire: { x: K.pano.x + 0.5, z: K.pano.z + 0.5, r: 1.05 } },
  ocak: { daire: { x: K.ocak.x + 0.5, z: K.ocak.z + 0.5, r: 1.05 } },
  dukkan: { dik: { x0: K.dukkan.x0 - 0.4, x1: K.dukkan.x1 + 1.4, z0: K.dukkan.z + 0.2, z1: K.dukkan.z + 1.8 } },
  orman: { daire: { x: ORMAN_KAPISI.x + 0.5, z: ORMAN_KAPISI.z + 0.5, r: 0.95 } },
  // 🛒 Gezgin Tüccar'ın tezgâhı (yalnız tüccar günü kurulur; alanı her gün ayrılır: dibinde çalı doğmaz).
  tuccar: { daire: { x: TUCCAR_YERI.x, z: TUCCAR_YERI.z - 0.9, r: 1.1 } },
};
/** Bakılan nokta (dünya) yerin dokunma alanında mı. */
export function sabitYerAlaninda(tur: SabitYerTur, x: number, z: number): boolean {
  const a = SABIT_YER_ALANLARI[tur];
  if ("daire" in a) return Math.hypot(x - a.daire.x, z - a.daire.z) < a.daire.r;
  return x > a.dik.x0 && x < a.dik.x1 && z > a.dik.z0 && z < a.dik.z1;
}
/** Tüccar alanının merkezine uzaklık (tarlanın içindeki çocuk için "tam önünde mi" ölçüsü). */
export const tuccarUzakligi = (x: number, z: number) => { const a = SABIT_YER_ALANLARI.tuccar; return "daire" in a ? Math.hypot(x - a.daire.x, z - a.daire.z) : Infinity; };
/**
 * 🌿 Karenin herhangi bir noktası bir sabit yerin dokunma alanına düşüyor mu ("yerin dibi"). Böyle karede yabani ve yeni
 * ot çıkmaz (tarla kuralı değişmez): yoksa çalıya bakan çocuğun bakışı aynı anda tezgâha da düşerdi.
 */
export function yerDibiMi(x: number, z: number): boolean {
  for (const a of Object.values(SABIT_YER_ALANLARI)) {
    if ("daire" in a) {
      const yx = Math.max(x, Math.min(a.daire.x, x + 1)), yz = Math.max(z, Math.min(a.daire.z, z + 1));
      if (Math.hypot(yx - a.daire.x, yz - a.daire.z) < a.daire.r) return true;
    } else if (x + 1 > a.dik.x0 && x < a.dik.x1 && z + 1 > a.dik.z0 && z < a.dik.z1) return true;
  }
  return false;
}

// ---- 🎯 öncelik -----------------------------------------------------------------------------------------------
/** Bakılan şeyin basamağı: `is` iş YAPAR · `gri` yalnız bilgi verir (gri düğme) · `capa` boş çimeni çapalamak. */
export type BakisSinifi = "is" | "gri" | "capa";
/**
 * Tarla karesinin eylemi hangi basamakta: ek, sula, hasat, fıskiye koy, çimene çevir İŞ YAPAR; bekle, kova boş, tohum yok,
 * fıskiye var, tarla dolu yalnız BİLGİDİR (gri); boş çimeni çapalamak en zayıftır (çiftliğin her boş çimeni çapalanabilir:
 * Pıtırcığın durduğu çimene bakan çocuk onunla konuşur).
 */
export function kareSinifi(e: KareEylemi | null): BakisSinifi | null {
  if (e === null) return null;
  if (e === "capala") return "capa";
  return e === "ek" || e === "sula" || e === "hasat" || e === "fiskiye" || e === "cimen" ? "is" : "gri";
}
/** Bakılan karenin eylemi bir iş YAPIYOR mu (sıranın ilk basamağı). */
export const gercekIsMi = (e: KareEylemi | null): boolean => kareSinifi(e) === "is";
/**
 * Düğmenin ve dokunuşun TEK sırası (çiftlikte; soru, kardan, dev ürün, şenlik ve kurt `ciftlikDugmeSec`'te daha önce):
 *  1. `is`: bakılan karede iş YAPAN hedef (ek, sula, topla; yabani kesilir) · 2. `canli`: bina kapısı, ürünü hazır hayvan,
 *  Pıtırcık, hayvan, at · 3. `yer`: sabit yerler (ev kapısı, sandık, pano, dükkân, tüccar, ağaç, su…) · 4. `gri`: bilgi
 *  hâli (bekle, kova boş, tohum yok; çok büyük engel aletle kırılmaz, yalnız uyarır) · 5. `capa`: boş çimeni çapalamak, çevredeki işe yarar kare,
 *  kesilecek ağaç. Her basamak yalnız gerekirse hesaplanır.
 */
export function bakisHedefiSec<H>(k: { is: () => H | null; canli: () => H | null; yer: () => H | null; gri: () => H | null; capa: () => H | null }): H | null {
  return k.is() ?? k.canli() ?? k.yer() ?? k.gri() ?? k.capa();
}

// ---- 🧍 kişinin duruş yeri ---------------------------------------------------------------------------------------
/**
 * `(cx, cz)`'ye en yakın durulabilir kare (ortası, dünya). Merkezin karesi uygunsa merkezin kendisi. Halka halka TARAR
 * (rastgele deneme yok), `r` kareden uzağa bakmaz; yoksa null. `durabilir(x, z)`: kare yürünür ve iş alanı değil.
 */
export function kisiDurusKaresi(cx: number, cz: number, durabilir: (x: number, z: number) => boolean, r = 6): { x: number; z: number } | null {
  const fx = Math.floor(cx), fz = Math.floor(cz);
  if (durabilir(fx, fz)) return { x: cx, z: cz };
  let en: { x: number; z: number; m: number } | null = null;
  for (let h = 1; h <= r; h++) {
    for (let dz = -h; dz <= h; dz++) for (let dx = -h; dx <= h; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== h || !durabilir(fx + dx, fz + dz)) continue;
      const x = fx + dx + 0.5, z = fz + dz + 0.5, m = Math.hypot(x - cx, z - cz);
      if (!en || m < en.m) en = { x, z, m };
    }
    if (en) return { x: en.x, z: en.z };
  }
  return null;
}
/** Düz yol (her 0,25 blokta) bir iş alanı karesinden geçer mi; başlangıç karesi sayılmaz (iş alanındaysa dışarı çıkar). */
export function duzYolIsAlanindanGecerMi(x0: number, z0: number, x1: number, z1: number, isAlani: (x: number, z: number) => boolean): boolean {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 0.25));
  const bx = Math.floor(x0), bz = Math.floor(z0);
  for (let i = 1; i <= n; i++) {
    const x = Math.floor(x0 + ((x1 - x0) * i) / n), z = Math.floor(z0 + ((z1 - z0) * i) / n);
    if ((x !== bx || z !== bz) && isAlani(x, z)) return true;
  }
  return false;
}
