// ⭐ Kelime Çiftliği — SEVİYE ve XP (saf; React/three yok).
//
// `_ciftlikMantik.ts`'ten ayrıldı (22 Kasım 2026, binalar): `_ciftlikBina.ts` seviye sorar ve XP verir ama Mantik'i
// çalışma zamanında içe aktaramaz (Mantik onu içe aktarıyor: döngüsel import kuralı). Mantik bunları aynen dışa aktarır.
import type { CiftlikDurum } from "./_ciftlikMantik";

/** Seviye eşikleri (toplam XP), 20 seviye — 20'ye ~10 saatte varılır. */
export const SEVIYE_XP = [0, 25, 70, 140, 240, 380, 560, 800, 1100, 1500, 2000, 2600, 3300, 4100, 5000, 6400, 8300, 10800, 13800, 17500];
export const AZAMI_SEVIYE = SEVIYE_XP.length;

export function seviyeOf(xp: number): number {
  let s = 1;
  for (let i = 1; i < SEVIYE_XP.length; i++) if (xp >= SEVIYE_XP[i]) s = i + 1;
  return s;
}

/** XP ekler; seviye atladıysa YENİ seviyeyi döndürür. */
export function xpEkle(d: CiftlikDurum, n: number): number | null {
  const once = seviyeOf(d.xp);
  d.xp += n;
  const sonra = seviyeOf(d.xp);
  d.sayac.seviye = sonra;
  return sonra > once ? sonra : null;
}
