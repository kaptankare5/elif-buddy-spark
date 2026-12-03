// 🎚️ KELİME MACERASI — ayar paneline açılan "his" sayıları (`src/lib/ayarPaneli.ts`).
//
// ⚠️ VARSAYILANLAR `_maceraSabit.ts`TEDİR (tek yer; oyun, panel ve bekçi oradan okur): PlatformGame
// `maceraHisiKur({ RUN_SPEED, … })` ile onları verir, oyun adımı (`step`) her karede DÖNEN nesneden okur. Zıplayan canavarın yatay hızı
// PlatformGame'de satır içiydi (118); `HOPPER_SPEED` adıyla çıkarıldı, değeri aynı.
// Birimler mantıksal pikseldir (görünüm yüksekliği 360).
//
// ⚠️ SÜRGÜ KURALI SESSİZCE BOZMASIN (`oyun-macera.md`: "hiçbir blok ulaşılmaz olmamalı"): zıplama oyunun
// KENDİ tümlevlemesiyle benzetilir (`maceraZiplama`; asimetrik yerçekimi `HIS`ten) ve şu sınırlar denetlenir:
//  · Tepe ≥ 110 px: soru bloklarının en yükseği zeminden 138'de (kafa 36 + 102), tek yönlü platform 108'de.
//    Oyunun kare adımında (1/60) varsayılan tepe 112 px: pay yalnız 2-4 px. Bu yüzden zıplama gücünün EN ZAYIF
//    ucu ve yerçekiminin EN AĞIR ucu bugünkü değerdir; iki sürgünün bütün köşelerinde tepe ≥ 110 (bekçi
//    `ayarOyunlar.test.ts` köşeleri tarar). Uyarı yine de durur (aralık genişletilirse söylesin).
//  · Yatay atlayış ≥ en geniş yürüme çukuru (106 px, 10. bölüm) + pay.
//  · Koşu hızı boss bekçisinin hesapladığı hızın (`OYUNCU_HIZ` = 200) altına inerse uyarı: saldırı
//    gölgesinden uyarı süresinde çıkma hesabı o hızla yapılır.
import { ayarlariKaydet, type AyarBagi } from "@/lib/ayarPaneli";
import { HIS } from "@/lib/gameFeel";
import { OYUNCU_HIZ } from "./_bulutBoss";
import * as MS from "./_maceraSabit";

export interface MaceraHisi {
  RUN_SPEED: number; JUMP_V: number; JUMP_CUT: number; GRAVITY: number;
  COYOTE: number; JUMP_BUFFER: number;
  WALKER_SPEED: number; FLYER_SPEED: number; HOPPER_SPEED: number;
}
export type MaceraSabitleri = MaceraHisi & { MAX_FALL: number };

/** Soru bloğunun en yükseği (alt kenarı zeminden, `placeTrio`) ve oyuncu boyu. */
export const MACERA_BLOK_YUKSEK = 138, MACERA_OYUNCU_BOY = 36;
/** Zeminden zıplanarak çıkılan en yüksek tek yönlü platform (`plat(…, GROUND_Y - 108)`). */
export const MACERA_PLATFORM_YUKSEK = 108;
/** En geniş yürüme çukuru: `64 + 22 + min(20, lv·2)` (ritim çukurları, 10. bölüm). */
export const MACERA_EN_GENIS_CUKUR = 106;

export function maceraAyarListesi(his: MaceraHisi): AyarBagi[] {
  const K = "Koşu", Z = "Zıplama", A = "Affedicilik", C = "Canavarlar";
  return [
    { nesne: his, anahtar: "RUN_SPEED", ad: "Koşu hızı", grup: K, min: 150, max: 300, adim: 5, birim: "px/sn", not: "200'ün altı boss bekçisinin hesabını bozar" },

    { nesne: his, anahtar: "JUMP_V", ad: "Zıplama gücü", grup: Z, min: -800, max: -660, adim: 5, birim: "px/sn", not: "eksi = yukarı; varsayılan en alçağı: daha zayıfı 108'lik platforma yetişmez" },
    { nesne: his, anahtar: "JUMP_CUT", ad: "Kısa zıplama (tuş bırakınca)", grup: Z, min: -400, max: -100, adim: 10, birim: "px/sn" },
    { nesne: his, anahtar: "GRAVITY", ad: "Yerçekimi", grup: Z, min: 1400, max: 1900, adim: 25, birim: "px/sn²", not: "varsayılan en ağırı: daha ağırı 108'lik platforma yetişmez; zıplayan canavarın düşüşünü de etkiler" },

    { nesne: his, anahtar: "COYOTE", ad: "Kenardan sonra zıplama payı", grup: A, min: 0, max: 0.25, adim: 0.01, birim: "sn" },
    { nesne: his, anahtar: "JUMP_BUFFER", ad: "Erken basış tamponu", grup: A, min: 0, max: 0.3, adim: 0.01, birim: "sn" },

    { nesne: his, anahtar: "WALKER_SPEED", ad: "Yürüyen canavar hızı", grup: C, min: 20, max: 110, adim: 5, birim: "px/sn", not: "zorlukla çarpılır" },
    { nesne: his, anahtar: "FLYER_SPEED", ad: "Uçan canavar hızı", grup: C, min: 20, max: 130, adim: 5, birim: "px/sn", not: "zorlukla çarpılır" },
    { nesne: his, anahtar: "HOPPER_SPEED", ad: "Zıplayan canavarın yatay hızı", grup: C, min: 40, max: 200, adim: 2, birim: "px/sn" },
  ];
}

/**
 * Tuş basılı tam zıplama, oyunun tümlevlemesiyle (60 kare/sn): `vy = min(vy + G·k·dt, MAX_FALL)`, `y += vy·dt`,
 * k = asimetrik yerçekimi çarpanı (`HIS`). Döner: tepe (px), havada kalma (sn), yatay atlayış (px).
 */
export function maceraZiplama(his: MaceraHisi, maxFall: number, dt = 1 / 60) {
  let y = 0, vy = his.JUMP_V, t = 0, tepe = 0;
  while (t < 5) {
    const k = Math.abs(vy) < HIS.APEX_ESIK ? HIS.APEX_CARPAN : vy > 0 ? HIS.DUSUS_CARPANI : 1;
    vy = Math.min(vy + his.GRAVITY * k * dt, maxFall);
    y += vy * dt;
    t += dt;
    tepe = Math.min(tepe, y);
    if (y >= 0) break;
  }
  return { tepe: -tepe, sure: t, yatay: his.RUN_SPEED * t };
}

/** Şu anki değerlerle bozulan oyun kuralları (panelde uyarı). Varsayılanlarla boş döner. */
export function maceraUyarilari(his: MaceraHisi, maxFall: number): string[] {
  const out: string[] = [];
  const z = maceraZiplama(his, maxFall);
  const gerek = Math.max(MACERA_BLOK_YUKSEK - MACERA_OYUNCU_BOY, MACERA_PLATFORM_YUKSEK) + 2;
  if (z.tepe < gerek) {
    out.push(`Zıplama tepesi ${z.tepe.toFixed(0)} px (gerekli ${gerek}): 138'lik soru bloğuna ya da 108'lik platforma yetişilmez.`);
  }
  if (z.yatay < MACERA_EN_GENIS_CUKUR + 10) {
    out.push(`Yatay atlayış ${z.yatay.toFixed(0)} px: en geniş çukur (${MACERA_EN_GENIS_CUKUR}) geçilemeyebilir.`);
  }
  if (his.RUN_SPEED < OYUNCU_HIZ) {
    out.push(`Koşu hızı ${his.RUN_SPEED} < ${OYUNCU_HIZ}: boss saldırısının gölgesinden uyarı süresinde çıkma hesabı ${OYUNCU_HIZ} ile yapıldı.`);
  }
  return out;
}

/** Oyunun varsayılanları (`_maceraSabit.ts`). */
export const MACERA_VARSAYILAN: MaceraSabitleri = {
  RUN_SPEED: MS.RUN_SPEED, JUMP_V: MS.JUMP_V, JUMP_CUT: MS.JUMP_CUT, GRAVITY: MS.GRAVITY, COYOTE: MS.COYOTE,
  JUMP_BUFFER: MS.JUMP_BUFFER, WALKER_SPEED: MS.WALKER_SPEED, FLYER_SPEED: MS.FLYER_SPEED,
  HOPPER_SPEED: MS.HOPPER_SPEED, MAX_FALL: MS.MAX_FALL,
};

/** PlatformGame modül yüklenirken bir kez çağırır; dönen nesneden okur. */
export function maceraHisiKur(sabitler: MaceraSabitleri = MACERA_VARSAYILAN): MaceraHisi {
  const { MAX_FALL, ...his } = sabitler;
  ayarlariKaydet("platform", maceraAyarListesi(his), { uyarilar: () => maceraUyarilari(his, MAX_FALL) });
  return his;
}

type Kutu = Pick<DOMRect, "left" | "top" | "bottom">;
/**
 * 🎚️ Ayar düğmesinin (48 px) Macera'daki yeri, ekrandaki öğelerden HESAPLANIR (yüzde, kısa telefonda "Sola yürü"ye
 * biniyordu). Geniş ekranda sayfa kabının solundaki boş şerit (her yükseklikte boş; kaydırmada da güvenli);
 * dar ekranda kontrol sırasının hemen üstü, alt talimat yazısının altında kalan boşluk. Yer yoksa `null`
 * (düğme `konum` sınıfına düşer). Dönen değer `position: fixed` içindir (ekran pikseli).
 */
export function maceraAyarYeri(kap: Kutu, ipucu: Kutu | null, kontrol: Kutu, ekranY: number, boy = 48, pay = 8) {
  if (kap.left >= boy + 2 * pay) {
    return { left: Math.round((kap.left - boy) / 2), top: Math.round(Math.min(ekranY - boy - pay, Math.max(pay, ekranY * 0.3))) };
  }
  const top = kontrol.top - boy - pay;
  const ust = ipucu ? ipucu.bottom + 2 : -Infinity;
  if (top >= ust && top >= pay) return { left: Math.round(kontrol.left), top: Math.round(top) };
  return null;
}
