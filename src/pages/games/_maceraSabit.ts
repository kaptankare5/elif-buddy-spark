// 🍄 KELİME MACERASI — ayar paneline açılan sabitlerin varsayılanları (TEK YER; mantıksal piksel, sn).
//
// ⚠️ OYUN (`PlatformGame.tsx`), AYAR PANELİ VE BEKÇİLER (`ayarOyunlar.test.ts`) BU SAYILARI BURADAN OKUR; kopya
// sabit yazma. Gerekçeleri `PlatformGame.tsx`te tanımın eski yerinde duruyor. Oyun adımı (`step`) panelin
// geçersiz kıldığı değeri `maceraHisiKur`un döndürdüğü nesneden okur.

export const GRAVITY = 1900;
export const JUMP_V = -660;  // zıplama tepe ≈ 115px — 138'lik bloklara yetişir
export const JUMP_CUT = -220;  // tuş erken bırakılınca kısa zıplama
export const MAX_FALL = 950;
export const RUN_SPEED = 200;
export const WALKER_SPEED = 55;
export const FLYER_SPEED = 70;
export const HOPPER_SPEED = 118;  // zıplayan canavarın havadaki yatay hızı (zorlukla ölçeklenmez)
export const COYOTE = 0.1;  // sekmeli zaman (sn)
export const JUMP_BUFFER = 0.12;  // zıplama tamponu (sn)
