// KELİME PARTİSİ — BÖLÜMLER, ENGEL TÜRLERİ VE KAPI YERLEŞİMİ
//
// ⚠️ NEDEN AYRI MODÜL: bölüm tablosu oyun dosyasının içindeydi; 15 bölüme
// çıkarken kuralların (kapı arası nefes payı, zorluk merdiveni, yeni
// engellerin tanıtım sırası) korunduğu ancak AYNI hesabı çalıştırarak
// görülebilir. Oyun ve bekçi (`partiBolum.test.ts`) bu modülü kullanır.
import type { PartiTemaAd } from "./_partiTema";

// ---- 11-15. bölümlerin engelleri ----
/** Kapanan duvarların yüksekliği; üstünden zıplayarak da geçilir. */
export const KAPI_CLEAR = 2.3;
/** Duvarlar arası boşluğun YARI genişliği: en dar / en geniş. */
export const KAPI_MIN = 1.5, KAPI_MAX = 7.2;
/** Zıplatan mantarın çarpışma yarıçapı ve yana itiş hızı. */
export const TAMPON_R = 1.7, TAMPON_ITIS = 10;
/** Trambolinin yarıçapı ve fırlatma hızı (normal zıplamanın katı). */
export const TRAMBOLIN_R = 2.3, TRAMBOLIN_V = 1.3;

// Soru sesinin kapıdan KAÇ BİRİM ÖNCE çalacağı. 40 birim (≈3.5 sn) çok geçti:
// çocuk sesi duyup harfi hatırlayıp şeridi seçmeye ancak yetişiyordu —
// bilinmeyen bir harf + çocuk refleksi birleşince imkânsıza yakındı.
// 100 birim ≈ 9 sn: dinle, düşün, yerleş.
export const PROMPT_LEAD = 100;

/** İlk ve son kapının parkurdaki yeri (baştan / sondan). */
const KAPI_BAS = 82, KAPI_SON_PAY = 50;

// 15 bölüm, giderek zorlaşır. Her bölüm bir "reçete": hangi engel tipleri,
// ne sıklıkta, ne hızda, kaç soru kapısı. Engeller reçeteden PROSEDÜREL
// yerleştirilir (elle 200 satır koordinat yazmak yerine) — bölüm eklemek
// tabloya bir satır yazmaktır.
export type ObsKind = "hammer" | "pendulum" | "spinner" | "roller" | "mud"
  // 11-15. bölümlerle gelen üç engel (hepsi şiddetsiz):
  //  kapi      — iki yandan kapanıp açılan yumuşak duvarlar: ortada kal ya da zıpla
  //  tampon    — zıplatan mantar: değeni YANA sektirir, takla attırmaz
  //  trambolin — engel değil ÖDÜL: basanı havaya fırlatır
  | "kapi" | "tampon" | "trambolin";

export interface LevelDef {
  name: string;
  /** Görsel dünya (gök, ışık, süs) — bkz. `_partiTema.ts`. */
  tema: PartiTemaAd;
  len: number;          // parkur uzunluğu
  gates: number;        // soru kapısı sayısı
  kinds: ObsKind[];     // sırayla dizilecek engel tipleri
  gap: number;          // engeller arası mesafe
  speed: number;        // engel hız çarpanı
  botSkill: [number, number];
}

// gates sayısı bilinçli olarak AZ: kapılar arası mesafe PROMPT_LEAD'i (100
// birim) aşmalı, yoksa soru sesleri birbirine giriyor. len büyüdükçe kapı
// eklenebilir; oran kabaca "her 150 birime bir kapı".
export const LEVELS: LevelDef[] = [
  { name: "Isınma Turu",     tema: "gunduz",    len: 320, gates: 2, kinds: ["mud", "spinner"],                                  gap: 40, speed: 0.8, botSkill: [0.40, 0.62] },
  { name: "Çekiç Tarlası",   tema: "gunduz",    len: 360, gates: 2, kinds: ["hammer", "mud", "hammer", "spinner"],               gap: 38, speed: 0.9, botSkill: [0.45, 0.66] },
  { name: "Sallanan Toplar", tema: "gunduz",    len: 400, gates: 2, kinds: ["pendulum", "spinner", "pendulum", "mud"],           gap: 37, speed: 0.95, botSkill: [0.48, 0.70] },
  { name: "Yuvarlananlar",   tema: "gunbatimi", len: 440, gates: 3, kinds: ["roller", "spinner", "roller", "mud"],               gap: 36, speed: 1.0, botSkill: [0.50, 0.72] },
  { name: "Karışık Parti",   tema: "gunbatimi", len: 480, gates: 3, kinds: ["hammer", "pendulum", "spinner", "roller", "mud"],   gap: 35, speed: 1.05, botSkill: [0.52, 0.74] },
  { name: "Hızlı Çekiçler",  tema: "gunbatimi", len: 520, gates: 3, kinds: ["hammer", "hammer", "spinner", "mud"],               gap: 34, speed: 1.3, botSkill: [0.55, 0.76] },
  { name: "Dar Geçit",       tema: "gece",      len: 560, gates: 3, kinds: ["roller", "spinner", "pendulum", "spinner"],         gap: 33, speed: 1.25, botSkill: [0.57, 0.78] },
  { name: "Zıpla Zıpla",     tema: "gece",      len: 600, gates: 4, kinds: ["spinner", "spinner", "hammer", "mud", "spinner"],   gap: 32, speed: 1.35, botSkill: [0.58, 0.80] },
  { name: "Fırtına",         tema: "gece",      len: 650, gates: 4, kinds: ["hammer", "pendulum", "roller", "spinner", "hammer"],gap: 31, speed: 1.45, botSkill: [0.60, 0.82] },
  // 10. bölüm eskiden "Büyük Final"di; oyun 15 bölüme çıkınca ilk dünyanın
  // kupası oldu. Yıldız kaydı bölüm NUMARASIYLA tutulduğu için ad değişikliği
  // kazanılmış yıldızı etkilemez.
  { name: "Altın Kupa 🏆",   tema: "altin",     len: 720, gates: 5, kinds: ["hammer", "pendulum", "spinner", "roller", "hammer", "mud", "spinner"], gap: 30, speed: 1.6, botSkill: [0.62, 0.85] },
  // ---- 11-15: yeni engeller tek tek tanıtılır, sonra karışır ----
  { name: "Kar Festivali",   tema: "kar",       len: 760, gates: 5, kinds: ["kapi", "spinner", "trambolin", "pendulum", "kapi", "hammer"], gap: 30, speed: 1.6, botSkill: [0.63, 0.86] },
  { name: "Buz Kapıları",    tema: "kar",       len: 800, gates: 5, kinds: ["kapi", "hammer", "tampon", "roller", "kapi", "spinner"], gap: 29, speed: 1.65, botSkill: [0.64, 0.87] },
  { name: "Şeker Fabrikası", tema: "seker",     len: 840, gates: 5, kinds: ["tampon", "trambolin", "hammer", "kapi", "mud", "pendulum", "tampon"], gap: 29, speed: 1.7, botSkill: [0.65, 0.88] },
  { name: "Jelibon Tepesi",  tema: "seker",     len: 880, gates: 6, kinds: ["kapi", "tampon", "spinner", "trambolin", "roller", "hammer"], gap: 28, speed: 1.7, botSkill: [0.66, 0.89] },
  { name: "Büyük Final 👑",  tema: "final",     len: 940, gates: 6, kinds: ["hammer", "kapi", "pendulum", "tampon", "spinner", "trambolin", "roller", "kapi", "mud"], gap: 28, speed: 1.75, botSkill: [0.68, 0.90] },
];

/**
 * Soru kapılarının z'leri. Kapılar parkurun İKİ UCUNA YAYILIR (eşit parçalara
 * bölmek yerine): aralarında PROMPT_LEAD'den fazla mesafe kalması şart, yoksa
 * bir kapıyı geçer geçmez sonrakinin sesi çalıp çocuk hiç nefes alamıyor.
 */
export function kapiZleri(def: Pick<LevelDef, "len" | "gates">): number[] {
  const gEnd = def.len - KAPI_SON_PAY;
  const z: number[] = [];
  for (let i = 0; i < def.gates; i++) {
    const t = def.gates === 1 ? 0.5 : i / (def.gates - 1);
    z.push(Math.round(KAPI_BAS + t * (gEnd - KAPI_BAS)));
  }
  return z;
}
