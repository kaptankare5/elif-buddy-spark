// 🕹️ YÜZEN JOYSTICK — saf hesap (React/three yok, testi kolay).
//
// İlk kez Kelime Çiftliği'nde yazıldı (31 Ekim 2026); kullanıcı beğenip "başka
// oyunlarda da kullanılsın, özellikle üstten görünen oyunlarda" dedi, bu yüzden
// ortak katmana taşındı. React tarafı `src/hooks/useYuzenJoystick.ts`, görünüm
// `src/components/YuzenJoystick.tsx`; nasıl eklenir: `.claude/skills/yuzen-joystick`.
//
// Kullanıcı (ilk istek): *"Joystick sabit bir yerde kalıyor, bayağı kötü —
// ekranda istediğim yerde yapabileyim."* Sabit joystick'te çocuk önce parmağını
// sol alttaki halkaya götürmek zorundaydı; halkanın dışına kayan parmak girdiyi
// bırakıyordu. Yüzen joystick'te ekranın HERHANGİ bir yerine basıp sürüklemek
// yürütür: tabanı parmağın İLK değdiği yerde belirir.
//
// ⚠️ DOKUN-YÜRÜ KORUNUR: aynı yüzey hem joystick hem "dokun, oraya git" işini
// yapabilir. Ayrım SÜRÜKLEME EŞİĞİ: parmak `SURUKLEME_ESIGI`ni aşmadan ve
// `DOKUNUS_AZAMI_MS` dolmadan kalkarsa DOKUNUŞ, eşiği aşarsa JOYSTICK. Joystick
// eşik aşılınca belirir — her dokunuşta bir an görünüp kaybolan halka gözü yorar.
//
// ⚠️ TABAN PARMAĞI İZLER: parmak yarıçaptan öteye giderse taban arkasından
// sürüklenir. Sabit tabanda yön değiştirmek için parmağı geri getirmek
// gerekiyordu; izleyen tabanda parmağın son hareketi yönü belirler.

/** Topuzun tabandan en uzak gidebildiği yer (px). Görsel halka 128 px. */
export const JOY_YARICAP = 52;
/** Ölü bölge (px): titreyen parmak karakteri kımıldatmasın. */
export const JOY_OLU = 6;
/** Tam hız için yarıçapın bu kadarı yeter (çocuk parmağı kenara kadar itmesin). */
export const JOY_TAM_HIZ = 0.75;
/** Bunu aşan parmak hareketi joystick'tir; aşmayan dokunuş "dokun-yürü". */
export const SURUKLEME_ESIGI = 14;
export const DOKUNUS_AZAMI_MS = 450;

export interface JoyDurum {
  /** Tabanın ekran konumu (px). */
  tx: number; ty: number;
  /** Topuzun tabana göre kayması (px, en çok yarıçap). */
  kx: number; ky: number;
  /** Yürüme girdisi: x ekranın sağı, z ekranın AŞAĞISI; boyu 0..1. */
  girdi: { x: number; z: number };
}

/** Parmak (px, py) konumundayken joystick: taban gerekirse parmağın arkasından gelir. */
export function joyGuncelle(tx: number, ty: number, px: number, py: number, R = JOY_YARICAP): JoyDurum {
  let dx = px - tx, dy = py - ty;
  let m = Math.hypot(dx, dy);
  if (m > R) {
    tx = px - (dx / m) * R;
    ty = py - (dy / m) * R;
    dx = px - tx; dy = py - ty;
    m = R;
  }
  if (m < JOY_OLU) return { tx, ty, kx: dx, ky: dy, girdi: { x: 0, z: 0 } };
  const kuvvet = Math.min(1, m / (R * JOY_TAM_HIZ));
  return { tx, ty, kx: dx, ky: dy, girdi: { x: (dx / m) * kuvvet, z: (dy / m) * kuvvet } };
}

/**
 * Kalkan parmak bir DOKUNUŞ muydu (sürükleme değil)? `esik`, joystick'in açıldığı eşikle AYNI olmalı:
 * ayrı olursa ikisinin arasında kalan parmak ne yürütür ne iş yapar (ölü bölge).
 */
export function dokunusMu(mesafe: number, sureMs: number, esik = SURUKLEME_ESIGI): boolean {
  return mesafe <= esik && sureMs <= DOKUNUS_AZAMI_MS;
}

/**
 * Ekran girdisini dünya düzlemine çevirir — kamera Y ekseninde `kameraAci`
 * kadar dönükse (üstten görünen oyunda kamera kuzeye bakarken 0). Ekranın
 * aşağısı kameraya doğrudur; dönük kamerada "aşağı" dünyada başka yöne düşer.
 */
export function dunyaGirdisi(g: { x: number; z: number }, kameraAci = 0): { x: number; z: number } {
  if (!kameraAci) return g;
  const c = Math.cos(kameraAci), s = Math.sin(kameraAci);
  return { x: g.x * c + g.z * s, z: -g.x * s + g.z * c };
}
