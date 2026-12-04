// ⚡ Kelime Çiftliği — ENERJİ + YEMEK GÜÇLERİ (saf kurallar; React/three yok).
//
// Kullanıcı (Kasım 2026): *"yemek yapıyoruz ama çok işe yaramıyor; enerji versin, oyuna enerji
// sistemi getirilebilir — Stardew'i ve başka oyunları incele, dengelemeyi nasıl yapmışlar."*
// Araştırma + sayılar: `docs/ciftlik-dengeleme.md`.
//
// ÖLÇEK (Stardew'den, bizim gün uzunluğuna göre): Stardew'de gün ~14 dk, enerji 270, alet 2 →
// günde ~135 alet vuruşu (~6 sn'de bir). Bizim gün Orta'da 5 dk: aynı tempo ~50 vuruş → taban
// 100 enerji, alet 1-2. Azami enerji seviyeyle ve "yıldız meyveleriyle" büyür (Stardew'in
// Stardrop'ları: 7 × 34 → 270'ten 508'e; bizde 6 × 20 + seviye).
//
// ⚠️ ÇOCUK İÇİN ÜÇ KURAL (araştırmanın ortak dersi — Dreamlight Valley, Animal Crossing, Sun Haven):
//  1. BOŞ ÇUBUK CEZALANDIRILMAZ: bayılma, para/eşya kaybı, maden sıfırlama YOK. Stardew'in
//     −15'te bayılıp %10 altın kaybı bizde hiç yok.
//  2. Moda göre: 🌼 Sakin'de iş HİÇ DURMAZ (maliyet yarım; çubuk bitince çocuk yalnız esner ve
//     biraz yavaş yürür). 🗺️ Macera / ⚔️ Kahraman'da enerji isteyen iş durur ("😴 yorgunsun"):
//     ye, masada otur ya da uyu. Dreamlight Valley'in modeli — iş reddedilir, zarar yok.
//  3. BAŞARISIZLIĞA ENERJİ HARCANMAZ (Dreamlight'ın en çok eleştirilen yanı: kaçan balık da enerji
//     yiyordu): balıkta enerji yalnız YAKALAYINCA düşer. Hasat, ekim, toplama, konuşma bedava.
// Yemek ENERJİ verir ve bir GÜÇ (Stardew'in yemek tamponları): hız, madenci, balıkçı, şans, dinç.
// Tam enerjiyle yenen yemek de boşa gitmez — gücü yine verir.
import type { OyunModu } from "./_ciftlikMod";
import type { YemekId } from "./_ciftlikMantik";

export type EnerjiIs = "capala" | "sula" | "maden" | "agac" | "balik" | "hayvan" | "kazi";
/**
 * Taban maliyet (Macera). Stardew: çapa/kova/kazma/balta 2, olta 8. ⚖️ ÖLÇÜLDÜ (görev benzetimi,
 * Macera): ilk ayarla (sula 1, ağaç 1, balık 3) çalışkan oyuncu günde ~85 harcıyor, bütün oyunda
 * yalnız 2-6 kez yemek yemek zorunda kalıyordu — enerji bağlamıyor, yemek yine işe yaramıyordu.
 * Stardew oranına çekildi (sulama 2) ve seviye artışı 8 → 6.
 */
export const ENERJI_MALIYET: Record<EnerjiIs, number> = { capala: 2, sula: 2, maden: 1, agac: 2, balik: 4, hayvan: 2, kazi: 4 };
export const ENERJI_IS_IKON: Record<EnerjiIs, string> = { capala: "⛏️", sula: "💧", maden: "⛏️", agac: "🌳", balik: "🎣", hayvan: "🐄", kazi: "✖" };

export const ENERJI_TABAN = 100;
/** Her seviyede azami enerji artışı (seviye 20'de +114). */
export const ENERJI_SEVIYE = 6;
/** ⭐ Yıldız meyvesi: büyük bir işi ilk kez bitirince azami enerji kalıcı +20. */
export const YILDIZ_MEYVESI = 20;
export type YildizKaynak = "kalbi" | "mercan" | "bulmaca" | "kahraman" | "enIyiDost" | "muze";
export const YILDIZ_KAYNAKLARI: Record<YildizKaynak, string> = {
  kalbi: "Kristal Kalbi'ni buldun",
  mercan: "Mercan Koyu iyileşti",
  bulmaca: "Taş Bahçesi'nin bütün odaları",
  kahraman: "Köy Kahramanı oldun",
  enIyiDost: "İlk en iyi dostun",
  muze: "Müze salonlarının hepsi doldu",
};
/** `YILDIZ_KAYNAKLARI`nın İngilizcesi (ayrı tablo: o tablonun anahtar sayısı enerji hesabına girer). */
export const YILDIZ_KAYNAKLARI_EN: Record<YildizKaynak, string> = {
  kalbi: "You found the Crystal Heart",
  mercan: "Coral Bay is healed",
  bulmaca: "All the rooms of the Stone Garden",
  kahraman: "You became the Village Hero",
  enIyiDost: "Your first best friend",
  muze: "All the museum halls are full",
};
/** Moda göre maliyet çarpanı (Olive Town'ın "Seedling" kipi gibi: küçük çocukta çubuk yavaş iner). */
export const MOD_KAT: Record<OyunModu, number> = { sakin: 0.5, macera: 1, kahraman: 1.25 };
/** Enerji bitince iş durur mu (Sakin'de hiç durmaz). */
export const isDururMu = (mod: OyunModu) => mod !== "sakin";
/** Sakin'de çubuk boşken yürüyüş çarpanı (tek "bedel": esneyip biraz yavaş yürümek). */
export const YORGUN_YURUYUS = 0.8;
/** Masada oturunca saniyede dolan enerji (evin işi olsun: Sandrock'un bankları gibi yavaş). */
export const OTUR_DOLUM_SN = 0.5;
/** Deneyim indirimi: her seviye maliyeti %2 azaltır, en çok %30 (Stardew: beceri başına 0.1). */
export const SEVIYE_INDIRIM = 0.02;
export const INDIRIM_AZAMI = 0.3;

export function enerjiAzami(seviye: number, yildiz: number): number {
  return ENERJI_TABAN + ENERJI_SEVIYE * Math.max(0, seviye - 1) + YILDIZ_MEYVESI * Math.max(0, Math.min(Object.keys(YILDIZ_KAYNAKLARI).length, yildiz));
}

// ---- yemek güçleri ------------------------------------------------------------
export type GucTur = "hiz" | "madenci" | "balikci" | "sans" | "dinc";
export const GUCLER: Record<GucTur, { ikon: string; ad: string; adEn: string; metin: string; metinEn: string }> = {
  hiz: { ikon: "🏃", ad: "Hız", adEn: "Speed", metin: "Daha hızlı yürürsün", metinEn: "You walk faster" },
  madenci: { ikon: "⛏️", ad: "Madenci", adEn: "Miner", metin: "Taşlar bir vuruş erken kırılır", metinEn: "Stones break one hit sooner" },
  balikci: { ikon: "🎣", ad: "Balıkçı", adEn: "Fisher", metin: "Balık bölgesi büyür", metinEn: "The fish zone gets bigger" },
  sans: { ikon: "🍀", ad: "Şans", adEn: "Luck", metin: "Hasatta bazen bir ürün fazla çıkar", metinEn: "Sometimes you get one more crop at harvest" },
  dinc: { ikon: "💪", ad: "Dinç", adEn: "Strong", metin: "İşler yarı enerji harcar", metinEn: "Work uses half the energy" },
};
/** Gücün süresi: gün oranı (0.5 = 9 oyun saati; Orta'da 2.5 dk). Stardew: 480-960 oyun dakikası, günün %40-80'i. */
export const GUC_SURE = 0.5;
export const HIZ_KAT = 1.25;
export const BALIKCI_EK = 0.08;
/** Şans gücü: hasatta bir ürün fazla çıkma olasılığı. */
export const SANS_EK = 0.25;
export interface GucDurum { tur: GucTur; /** Mutlak bitiş: gün + saat. */ bitis: number }

/** Her tarifin gücü (Stardew: her yemeğin kendi tamponu). Çeşit dengeli: her güçten 3-5 tarif. */
export const YEMEK_GUCU: Record<YemekId, GucTur> = {
  meyveSuyu: "hiz", limonata: "hiz", meyveliSut: "hiz", patlamis: "hiz",
  ekmek: "madenci", corba: "madenci", guvec: "madenci", misirEkmegi: "madenci",
  salata: "balikci", sandvic: "balikci", kizartma: "balikci",
  pasta: "sans", dondurma: "sans", meyveSalatasi: "sans", kurabiye: "sans", muhallebi: "sans",
  peynir: "dinc", pizza: "dinc", krep: "dinc", turta: "dinc",
};

/** Pişmiş yemeğin enerjisi tarifin seviyesinden (Dreamlight: zor tarif = çok enerji). */
export const yemekEnerjisi = (tarifSeviye: number) => 25 + tarifSeviye * 7;
/** Çiğ ürünün enerjisi (Stardew: ham ürün az verir) — fiyatın ~yarısı, 4-25 arası. */
export const cigEnerjisi = (fiyat: number) => Math.max(4, Math.min(25, Math.round(fiyat * 0.6)));
/** Yenmez şeyler (yün, kristal…) ve bal/süt gibi malzemeler yenebilir mi — oyun tarafı karar verir. */

/** Bu iş bu durumda kaç enerji (kesirli olabilir; ekranda yuvarlanır). */
export function isMaliyeti(is: EnerjiIs, mod: OyunModu, seviye: number, dinc: boolean): number {
  const indirim = 1 - Math.min(INDIRIM_AZAMI, SEVIYE_INDIRIM * Math.max(0, seviye - 1));
  return ENERJI_MALIYET[is] * MOD_KAT[mod] * indirim * (dinc ? 0.5 : 1);
}

/** Kayıttaki enerji: o anki değer, etkin güç, kazanılmış yıldız meyveleri. */
export interface EnerjiKayit { deger: number; guc: GucDurum | null; yildiz: YildizKaynak[] }
export const yeniEnerji = (): EnerjiKayit => ({ deger: ENERJI_TABAN, guc: null, yildiz: [] });
export function enerjiCoz(v: unknown, azamiTahmin: number): EnerjiKayit {
  const o = (v && typeof v === "object" ? v : {}) as Partial<EnerjiKayit>;
  const yildiz = Array.isArray(o.yildiz) ? [...new Set(o.yildiz.filter((k): k is YildizKaynak => k in YILDIZ_KAYNAKLARI))] : [];
  const e = Number(o.deger);
  const guc = o.guc && typeof o.guc === "object" && (o.guc.tur in GUCLER) && Number.isFinite(Number(o.guc.bitis))
    ? { tur: o.guc.tur, bitis: Number(o.guc.bitis) } : null;
  return { deger: Number.isFinite(e) ? Math.max(0, Math.min(azamiTahmin, e)) : azamiTahmin, guc, yildiz };
}
