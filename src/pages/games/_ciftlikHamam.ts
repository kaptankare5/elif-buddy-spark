// ♨️ KÖY HAMAMININ İÇİ — düzen ve çarpışma (saf mantık; çizim `_ciftlikSahne.ts` → `hamamKur`).
//
// Kullanıcı (12 Kasım 2026): *"direkt suyun üzerinde yürüyormuş gibi olmasın; açık alanda olmasın, ayrı
// bir alan olsun. Önce soyunma odaları falan olsun, bir anda havuza girilmesin."* İlk sürümde hamam bir
// PENCEREYDİ (soyunma → duş → havuz üç simge); artık gezilen bir iç mekân ve sıra GERÇEKTEN uygulanır:
//   0 · girdin        → havuz kapalı (kordon), soyunma kabinine git
//   1 · üstünü değiştin → duşa git
//   2 · duş aldın      → havuza basamaklardan in; suyun İÇİNDE durursun (çocuk beline kadar batar)
//   3 · dinlendin      → enerji doldu; çık
// Salon müzeyle AYNI kutuyu ve dünyadaki aynı yeri kullanır (`MUZE`): aynı anda yalnız biri kurulu olur,
// kamera ve çıkış kodu ortaktır.
import { MUZE } from "./_ciftlikMuze";

export const HAMAM = { gen: MUZE.gen, der: MUZE.der, giris: 7 };
/** Gömme havuz (yerel dikdörtgen): salonun kuzey yarısı. */
export const HAMAM_HAVUZ = { x0: 3.2, z0: 1.3, x1: 11.8, z1: 4.7 };
/** Havuza inen basamakların x aralığı (güney kenarın ortası). */
export const HAMAM_BASAMAK = { x0: 6.6, x1: 8.4 };
/** Batı duvarındaki üç soyunma kabini (yürünmez) ve doğu duvarındaki duş bölmesinin arka duvarı. */
export const HAMAM_KABINLER = { x0: 0.4, z0: 5.6, x1: 2.3, z1: 9.9 };
export const HAMAM_DUSLAR = { x0: 13.3, z0: 5.6, x1: 14.6, z1: 9.9 };
/** Kabinin kapısının önü ve duşun altı (hedef bulma bunlara bakar). */
export const HAMAM_SOYUNMA_ONU = { x: 3.1, z: 7.7 };
export const HAMAM_DUS_ALTI = { x: 12.6, z: 7.7 };
/** Havuzda dinlenme süresi (sn): dolunca enerji tamamlanır. */
export const HAMAM_DINLENME_SN = 2.6;
/** Suda durunca çocuğun battığı derinlik (blok). */
export const HAMAM_BATMA = 0.48;
export type HamamAdim = 0 | 1 | 2 | 3;

const ic = (a: { x0: number; z0: number; x1: number; z1: number }, x: number, z: number, pay = 0) => x > a.x0 - pay && x < a.x1 + pay && z > a.z0 - pay && z < a.z1 + pay;
/** Nokta havuzun içinde mi (suda). */
export const hamamHavuzdaMi = (x: number, z: number) => ic(HAMAM_HAVUZ, x, z, -0.15);
/** Salon içinde yürünür mü. Havuz, duş alınana dek (adım < 2) kapalıdır. */
export function hamamNoktaGecer(x: number, z: number, adim: number): boolean {
  if (z >= HAMAM.der - 0.02) return x > HAMAM.giris && x < HAMAM.giris + 1 && z < HAMAM.der + 0.8;
  if (x < 0.4 || x > HAMAM.gen - 0.4 || z < 0.5) return false;
  if (ic(HAMAM_KABINLER, x, z) || ic(HAMAM_DUSLAR, x, z)) return false;
  if (adim < 2 && ic(HAMAM_HAVUZ, x, z, 0.12)) return false;
  return true;
}
/** Çocuk soyunma kabinlerinin önünde mi / duşun altında mı. */
export const hamamSoyunmaOnunde = (x: number, z: number) => x < 4.3 && z > HAMAM_KABINLER.z0 - 0.4 && z < HAMAM_KABINLER.z1 + 0.4;
export const hamamDusAltinda = (x: number, z: number) => x > 11.6 && z > HAMAM_DUSLAR.z0 - 0.4 && z < HAMAM_DUSLAR.z1 + 0.4;
/** Her adımda çocuğa söylenen yönerge. */
export const HAMAM_YONERGE: Record<HamamAdim, string> = {
  0: "Önce soldaki soyunma kabininde üstünü değiştir 🚪",
  1: "Şimdi sağdaki duşa gir 🚿",
  2: "Hazırsın! Basamaklardan havuza in ♨️",
  3: "Dinlendin. Çıkış aşağıda 🚪",
};
/** `HAMAM_YONERGE`nin İngilizcesi. */
export const HAMAM_YONERGE_EN: Record<HamamAdim, string> = {
  0: "First change your clothes in the changing room on the left 🚪",
  1: "Now go into the shower on the right 🚿",
  2: "You are ready! Go down the steps into the pool ♨️",
  3: "You had a good rest. The exit is down there 🚪",
};
