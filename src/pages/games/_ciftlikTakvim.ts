// 📅 Kelime Çiftliği — TAKVİM OLAYLARI: doğum günleri, Gezgin Tüccar, Denizanası Gecesi,
// Balık Derbisi (tablolar; kurallar `_ciftlikMantik.ts`'te). Paket M + N (`docs/ciftlik-arastirma-3.md`).
//
// Haftanın düzeni (mevsim 7 gün):
//   1 · mevsim başı (büyük sipariş)   2 · 🛒 tüccar   3 · 🎂   4 · 🪁 etkinlik günü
//   5 · 🛒 tüccar (+ 🎣 derbi: ilkbahar/sonbahar)   6 · 🎂 / 🪼 Denizanası Gecesi (yaz)   7 · 🎪 şenlik
// ⚠️ Doğum günleri 1., 3. ve 6. günlere düşer — etkinlik (4) ve şenlik (7) günleriyle ÇAKIŞMAZ
// (bekçisi var); yazın 6. günü Denizanası Gecesi olduğu için yazın doğum günleri 1 ve 3.
// ⚠️ Stardew'de oyuncular doğum günlerini KAÇIRIYOR (takvimi izlemek zor) → pano bir gün önceden
// haber verir, ev takviminde 🎂 görünür, o gün Pıtırcık şapkalıdır.
import type { PitirId } from "./_ciftlikHarita";

export const DOGUM_GUNLERI: Record<PitirId, { mevsim: 0 | 1 | 2 | 3; gun: number }> = {
  damla: { mevsim: 0, gun: 3 }, filiz: { mevsim: 0, gun: 6 },
  pofu: { mevsim: 1, gun: 1 }, piril: { mevsim: 1, gun: 3 },
  kipir: { mevsim: 2, gun: 1 }, vizviz: { mevsim: 2, gun: 6 },
  kartopu: { mevsim: 3, gun: 3 }, aycik: { mevsim: 3, gun: 6 },
};
/** Doğum günü hediyesi: sevdiği şey bir kalp DAHA verir (günlük sınırın üstüne) + altın. */
export const DOGUM_GUNU_ALTIN = 30;

// ---- Gezgin Tüccar (Stardew'in Traveling Cart'ı, Animal Crossing'in gezgin satıcıları) ----
export const TUCCAR_GUNLERI = [2, 5];
/** Arabanın yeri (meydanın güneybatısı, yolu kesmez) ve önünde durulan nokta. */
export const TUCCAR_YERI = { x: 23.5, z: 15.5 };
export const TUCCAR_TEKLIF_SAYI = 4;

// ---- Denizanası Gecesi (yazın 6. günü, akşam) ----
export const DENIZANASI_GUNU = { mevsim: 1, gun: 6 } as const;
/** İskelenin ucunda bu saatten sonra denizanaları geçer (≈ 18:30). */
export const DENIZANASI_SAAT = 0.7;
export const DENIZANASI_ODUL = 40;

// ---- Balık Derbisi (ilkbahar ve sonbaharın 5. günü) ----
export const DERBI_MEVSIMLERI = [0, 2] as const;
export const DERBI_GUNU = 5;
/** Derbi günü tutulan her canlının bu olasılıkla 🏷️ etiketi çıkar; üç etiket = ödül. */
export const DERBI_ETIKET_OLASILIK = 0.45;
export const DERBI_HEDEF = 3;
export const DERBI_ODUL = 80;
