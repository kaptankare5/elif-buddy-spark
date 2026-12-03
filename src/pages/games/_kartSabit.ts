// 🏎️ KELİME YARIŞI — ayar paneline açılan sabitlerin varsayılanları (TEK YER).
//
// ⚠️ OYUN (`KartGame.tsx`), AYAR PANELİ (`_kartAyar.ts`) VE BEKÇİLER (`kartSurus.test.ts`, `kartSoruSesi.test.ts`,
// `ayarPaneli.test.ts`) BU SAYILARI BURADAN OKUR; kopya sabit yazma. Gerekçeleri `KartGame.tsx`te tanımın eski
// yerinde duruyor. Oyun çalışırken panelin geçersiz kıldığı değeri `kartHisiKur`un döndürdüğü nesneden okur.

export const BASE_MAX = 30;  // düz yolda üst hız
export const TURBO_MAX = 46;  // 🍄 / doğru kapı
export const OFFROAD_MAX = 16;  // çimde üst hız (Mario Kart klasiği: yavaşlarsın)
export const TURBO_TIME = 2.8;  // "doğru kapıya giderse 2-3 saniye hız"
export const MUD_TIME = 1.6;
export const SPIN_TIME = 0.9;  // muza değince savrulma
export const HOP_V = 18;
export const ZIPLA_V = 13;
export const GRAVITY = 30;
export const MAX_LOCK = 0.52;
export const STEER_INPUT = 0.42;
