// 🍯 Kelime Çiftliği — KOVANDA SORU (kurallar; React/three yok).
//
// Tarladaki hasat sorusunun (`docs/ciftlik-ana-plan.md` §9.6, 6. madde) kovanlara yayılmış hâli. Kurallar hayvan ürünü
// sorusuyla AYNIDIR (`_ciftlikHayvanSoru.ts`): bal alan çocuğa, balı hazır en az iki kovan daha varken ve soru temposu izin
// verince kovanların üstünde resimli kart belirir, kelime SESLE sorulur; doğru kovandan bal alan fazladan bal alır, yanlışta
// normal bal (ceza yok). Kartlı kovandan ses bitmeden bal alınmaz. Burada yalnız "kovan" o kurallara çevrilir (kimlik = yer indisi).
import { KOVAN_SLOTLARI } from "./_ciftlikHarita";
import type { Kare } from "./_ciftlikHasatSoru";
import { hayvanSoruAdaylari, hayvanSoruBitmeli, hayvanToplamaKarari, oncelikliHayvan, type HayvanKart, type HayvanSoruHali, type ToplamaKarari } from "./_ciftlikHayvanSoru";
import type { CiftlikDurum } from "./_ciftlikMantik";

/** Açık soru durumunun bu kurallara gereken kısmı: `kovan`, kartlı kovanlar (şık sırasıyla; `id` = yer indisi). */
export type KovanSoruHali = Omit<HayvanSoruHali, "hayvan"> & { kovan?: readonly HayvanKart[] };
const hayvanca = (q: KovanSoruHali | null): HayvanSoruHali | null => q && { hayvan: q.kovan, acik: q.acik, bitti: q.bitti, s: q.s };

export const kovanOrtasi = (i: number): Kare | null => (KOVAN_SLOTLARI[i] ? { x: KOVAN_SLOTLARI[i].x + 0.5, z: KOVAN_SLOTLARI[i].z + 0.5 } : null);
const kovanlar = (d: Pick<CiftlikDurum, "kovanlar">) => KOVAN_SLOTLARI.map((_s, i) => ({ id: i, urunHazir: !!d.kovanlar[String(i)]?.hazir }));

/** Kart konacak kovanlar: balı hazır, çocuğa yakın, kartları ekranda üst üste binmeyen; ikiden azsa null (soru yok). */
export const kovanSoruAdaylari = (d: Pick<CiftlikDurum, "kovanlar">, ox: number, oz: number): HayvanKart[] | null =>
  hayvanSoruAdaylari(kovanlar(d), kovanOrtasi, ox, oz);
/** Kovana "topla" denince: kartsızsa normal; kartlı ve ses bitmediyse bekle; kartlı ve açıksa cevap. */
export const kovanToplamaKarari = (q: KovanSoruHali | null, i: number): ToplamaKarari => hayvanToplamaKarari(hayvanca(q), i);
/** Soru açıkken düğme hangi kartlı kovana gider (kart sırası)? −1 = hiçbiri. */
export const oncelikliKovan = (q: KovanSoruHali | null, ox: number, oz: number, yon: number): number => oncelikliHayvan(hayvanca(q), ox, oz, yon);
/** Süre doldu ya da doğru kovanın balı artık yok: soru cevapsız kapanır (yazılmaz). */
export const kovanSoruBitmeli = (q: KovanSoruHali, d: Pick<CiftlikDurum, "kovanlar">, gecen: number): boolean => hayvanSoruBitmeli(hayvanca(q)!, kovanlar(d), gecen);
