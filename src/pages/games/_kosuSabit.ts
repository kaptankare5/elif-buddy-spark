// 🏃 KELİME KOŞUSU — ayar paneline açılan sabitlerin varsayılanları (TEK YER).
//
// ⚠️ OYUN (`SubwayGame.tsx`), AYAR PANELİ VE BEKÇİLER (`ayarOyunlar.test.ts`) BU SAYILARI BURADAN OKUR; kopya sabit
// yazma. Gerekçeleri `SubwayGame.tsx`te tanımın eski yerinde duruyor. Oyun çalışırken panelin geçersiz
// kıldığı değeri `…HisiKur`un döndürdüğü nesneden okur.

export const GATE_Z = -70;  // pano dalgasının doğduğu yerel z
export const BASE_SPEED = 13;
export const MAX_SPEED = 24;
export const SPEED_FULL = 40;
export const GRAVITY = -30;
export const JUMP_V = 11.6;  // tepe ≈ 2.24 — tren üstüne (1.7) rahat çıkar
export const TRAIN_TOP = 1.7;  // tren üstü koşu yüzeyi
export const SERIT_CEKIM = 10;
