// 🔥 ERİTME OCAĞI (Madenci) — cevherden külçe (saf mantık).
//
// Ana plandaki "külçe" maddesi: geç oyunda biriken cevherin ve odunun bir YUTAĞI ve küçük bir
// "bugün koy, yarın al" döngüsü (türün ortak kalıbı: Stardew'de ocak, Coral Island'da eritme).
// 5 cevher + 2 odun → 1 külçe; külçe 5 cevherin toplam fiyatından %60 pahalıdır. Ocağa bir seferde tek
// parti konur (en çok `OCAK_AZAMI` külçe), ERTESİ SABAH hazır olur. Külçe yalnız satılır (şimdilik):
// kazanç artışı sabırdan gelir, yeni bir kilit getirmez.
import type { CiftlikDurum } from "./_ciftlikMantik";
import { madenBirimFiyat, type MadenId } from "./_ciftlikMagara";

export type KulceId = "bakir" | "gumus" | "altin";
export const KULCE_SIRASI: KulceId[] = ["bakir", "gumus", "altin"];
export const KULCE_AD: Record<KulceId, string> = { bakir: "Bakır külçe", gumus: "Gümüş külçe", altin: "Altın külçe" };
export const KULCE_CEVHER = 5;
export const KULCE_ODUN = 2;
export const KULCE_KAT = 1.6;
export const OCAK_AZAMI = 6;
export interface OcakDurum { maden: KulceId; adet: number; gun: number }

export const kulceAdet = (d: CiftlikDurum, m: KulceId) => d.esya[`kulce:${m}`] ?? 0;
/** Bir külçenin satış fiyatı: 5 cevherin (o günkü) fiyatının 1,6 katı. */
export const kulceBirimFiyat = (d: CiftlikDurum, m: KulceId) => Math.round(madenBirimFiyat(d, m as MadenId) * KULCE_CEVHER * KULCE_KAT);
/** Eldeki cevher ve odunla en çok kaç külçelik parti konabilir. */
export const ocakEnCok = (d: CiftlikDurum, m: KulceId) => Math.max(0, Math.min(OCAK_AZAMI, Math.floor((d.maden[m] ?? 0) / KULCE_CEVHER), Math.floor(d.kaynak.odun / KULCE_ODUN)));
export const ocakHazirMi = (d: CiftlikDurum) => !!d.ocak && d.gun > d.ocak.gun;
/** Neden konamaz: ocak dolu ya da malzeme eksik (null = konur). */
export function ocakEngel(d: CiftlikDurum, m: KulceId, adet = 1): null | "dolu" | "eksik" {
  if (d.ocak) return "dolu";
  return adet >= 1 && ocakEnCok(d, m) >= adet ? null : "eksik";
}
/** Ocağa `adet` külçelik parti koy: cevher ve odun düşer, ertesi sabah hazır olur. */
export function ocakBaslat(d: CiftlikDurum, m: KulceId, adet: number): boolean {
  const n = Math.floor(adet);
  if (ocakEngel(d, m, n)) return false;
  d.maden[m] = (d.maden[m] ?? 0) - n * KULCE_CEVHER;
  if ((d.maden[m] ?? 0) <= 0) delete d.maden[m];
  d.kaynak.odun -= n * KULCE_ODUN;
  d.ocak = { maden: m, adet: n, gun: d.gun };
  return true;
}
/** Hazır külçeleri ocaktan al. Alınan adedi döndürür (hazır değilse 0). */
export function ocakAl(d: CiftlikDurum): number {
  if (!d.ocak || !ocakHazirMi(d)) return 0;
  const { maden, adet } = d.ocak;
  d.esya[`kulce:${maden}`] = kulceAdet(d, maden) + adet;
  d.sayac.kulce = (d.sayac.kulce ?? 0) + adet;
  d.ocak = null;
  return adet;
}
export function kulceSat(d: CiftlikDurum, m: KulceId, adet: number): number {
  const n = Math.max(0, Math.min(Math.floor(adet), kulceAdet(d, m)));
  const altin = n * kulceBirimFiyat(d, m);
  if (!n) return 0;
  d.esya[`kulce:${m}`] = kulceAdet(d, m) - n;
  if (d.esya[`kulce:${m}`] <= 0) delete d.esya[`kulce:${m}`];
  d.altin += altin;
  d.bugunKazanc += altin;
  d.sayac.kazanc = (d.sayac.kazanc ?? 0) + altin;
  return altin;
}
/** Kayıt göçü. */
export function ocakCoz(v: unknown): OcakDurum | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Partial<OcakDurum>;
  if (!KULCE_SIRASI.includes(o.maden as KulceId) || !Number.isFinite(o.adet) || !Number.isFinite(o.gun)) return null;
  const adet = Math.floor(o.adet as number);
  return adet >= 1 && adet <= OCAK_AZAMI ? { maden: o.maden as KulceId, adet, gun: Math.floor(o.gun as number) } : null;
}
