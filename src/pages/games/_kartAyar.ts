// 🎚️ KELİME YARIŞI — ayar paneline açılan "his" sayıları (`src/lib/ayarPaneli.ts`).
//
// ⚠️ VARSAYILANLAR `_kartSabit.ts`TEDİR (tek yer; oyun, panel ve bekçiler oradan okur): KartGame
// `kartHisiKur({ BASE_MAX, … })` ile onları verir, oyun sonra her karede DÖNEN nesneden okur. Sürüş modelinin sayıları `SURUS` nesnesinin kendi alanlarıdır
// (`_kartSurus.ts` işlevleri her çağrıda `SURUS.X` okur). Kamera sayıları KartGame'de satır içiydi;
// burada adlandırıldı (`KART_KAMERA`), değerleri aynı — davranış değişmedi.
// ⚠️ Sürgülerin aralıkları tek başına güvenli seçildi; BİRLİKTE uçlara çekilince bozulabilecek
// kurallar (`kartUyarilari`) panelde uyarı olarak görünür.
import { ayarlariKaydet, type AyarBagi } from "@/lib/ayarPaneli";
import { SURUS } from "./_kartSurus";
import { ZIPLA_UCUS } from "./_kartPist";
import * as KS from "./_kartSabit";

/** KartGame'in ayara açılan sabitleri (değerler KartGame'den gelir). */
export interface KartSabitleri {
  BASE_MAX: number; TURBO_MAX: number; OFFROAD_MAX: number;
  TURBO_TIME: number; MUD_TIME: number; SPIN_TIME: number;
  HOP_V: number; ZIPLA_V: number; GRAVITY: number;
  MAX_LOCK: number; STEER_INPUT: number;
}

/**
 * Yarış kamerası (eski satır içi sayılar). Değerler YATAY/geniş ekranındır; dikey (dar, en/boy < 0.9)
 * ekranda `KART_KAMERA_DIKEY_EK` eklenir — eski `dar ? 18 : 15`, `dar ? 13.5 : 11`, `dar ? 62 : 52`.
 */
export const KART_KAMERA = {
  /** Geri mesafe (birim, + hız·0.08 + itiş payı). */
  GERI: 15,
  /** Yükseklik (birim). */
  YUKSEK: 11,
  /** Konum takibinin yumuşaklığı (1/sn; büyük = sıkı). */
  TAKIP: 6,
  /** Bakış noktası ileride (birim). */
  BAKIS: 18,
  /** Görüş açısı tabanı (derece). */
  FOV: 52,
  /** Turboda görüş açısı eki (derece). */
  FOV_TURBO: 6,
  /** Kameranın aracın yönünü izleme hızı (1/sn; küçük = daha gecikmeli). */
  YON: 3.2,
};
export const KART_KAMERA_DIKEY_EK = { GERI: 3, YUKSEK: 2.5, FOV: 10 } as const;

export type KartHisi = KartSabitleri;

const SURUS_A = SURUS as unknown as Record<string, number>;

export function kartAyarListesi(his: KartHisi): AyarBagi[] {
  const S = "Sürüş", D = "Direksiyon", K = "Kayma", Z = "Zıplama", C = "Kamera", T = "Süreler";
  return [
    { nesne: his, anahtar: "BASE_MAX", ad: "Azami hız", grup: S, min: 20, max: 45, adim: 1, birim: "b/sn" },
    { nesne: his, anahtar: "TURBO_MAX", ad: "Turbo hızı", grup: S, min: 36, max: 60, adim: 1, birim: "b/sn" },
    { nesne: his, anahtar: "OFFROAD_MAX", ad: "Çimde (arazi) hız", grup: S, min: 8, max: 30, adim: 1, birim: "b/sn" },
    { nesne: SURUS_A, anahtar: "SURUS.GAZ_K", ad: "Hızlanma katsayısı", grup: S, min: 0.5, max: 3, adim: 0.05 },
    { nesne: SURUS_A, anahtar: "SURUS.FREN_K", ad: "Yavaşlama katsayısı", grup: S, min: 1, max: 5, adim: 0.1 },

    { nesne: SURUS_A, anahtar: "SURUS.PSI_MAX", ad: "En büyük burun açısı", grup: D, min: 0.3, max: 1, adim: 0.02, birim: "rad" },
    { nesne: SURUS_A, anahtar: "SURUS.YON_HIZ", ad: "Dönme hızı tavanı", grup: D, min: 1.5, max: 8, adim: 0.1, birim: "rad/sn" },
    { nesne: SURUS_A, anahtar: "SURUS.TAKIP_SN", ad: "Takip noktası (ileri bakış)", grup: D, min: 0.12, max: 0.8, adim: 0.02, birim: "sn" },
    { nesne: his, anahtar: "STEER_INPUT", ad: "Teker dönüşü (görsel girdi payı)", grup: D, min: 0.1, max: 0.8, adim: 0.02, birim: "rad" },
    { nesne: his, anahtar: "MAX_LOCK", ad: "Teker kilidi (görsel)", grup: D, min: 0.2, max: 0.9, adim: 0.02, birim: "rad" },

    { nesne: SURUS_A, anahtar: "SURUS.KAYMA_GIR", ad: "Drift başlama eğriliği", grup: K, min: 0.0035, max: 0.012, adim: 0.0005, not: "küçük = daha çok drift" },

    { nesne: his, anahtar: "HOP_V", ad: "Tüy zıplaması", grup: Z, min: 10, max: 26, adim: 0.5, birim: "b/sn" },
    { nesne: his, anahtar: "ZIPLA_V", ad: "Rampa zıplaması", grup: Z, min: 8, max: 18, adim: 0.5, birim: "b/sn" },
    { nesne: his, anahtar: "GRAVITY", ad: "Yerçekimi", grup: Z, min: 18, max: 45, adim: 1, birim: "b/sn²" },

    { nesne: KART_KAMERA, anahtar: "KAM.GERI", alan: "GERI", ad: "Kamera geri mesafe", grup: C, min: 8, max: 28, adim: 0.5, birim: "b", not: "dikey ekranda +3" },
    { nesne: KART_KAMERA, anahtar: "KAM.YUKSEK", alan: "YUKSEK", ad: "Kamera yüksekliği", grup: C, min: 5, max: 22, adim: 0.5, birim: "b", not: "dikey ekranda +2,5" },
    { nesne: KART_KAMERA, anahtar: "KAM.TAKIP", alan: "TAKIP", ad: "Takip sıkılığı", grup: C, min: 1, max: 15, adim: 0.5, birim: "1/sn" },
    { nesne: KART_KAMERA, anahtar: "KAM.BAKIS", alan: "BAKIS", ad: "İleri bakış", grup: C, min: 6, max: 40, adim: 1, birim: "b" },
    { nesne: KART_KAMERA, anahtar: "KAM.FOV", alan: "FOV", ad: "Görüş açısı tabanı", grup: C, min: 40, max: 75, adim: 1, birim: "°", not: "dikey ekranda +10" },
    { nesne: KART_KAMERA, anahtar: "KAM.FOV_TURBO", alan: "FOV_TURBO", ad: "Turbo görüş eki", grup: C, min: 0, max: 14, adim: 0.5, birim: "°" },
    { nesne: KART_KAMERA, anahtar: "KAM.YON", alan: "YON", ad: "Yön izleme hızı", grup: C, min: 0.5, max: 10, adim: 0.1, birim: "1/sn", not: "küçük = daha gecikmeli" },

    { nesne: his, anahtar: "TURBO_TIME", ad: "Turbo süresi", grup: T, min: 1, max: 5, adim: 0.1, birim: "sn" },
    { nesne: his, anahtar: "MUD_TIME", ad: "Çamur süresi", grup: T, min: 0.4, max: 3, adim: 0.1, birim: "sn" },
    { nesne: his, anahtar: "SPIN_TIME", ad: "Muzda dönme süresi", grup: T, min: 0.3, max: 2, adim: 0.05, birim: "sn" },
  ];
}

/**
 * Şu anki değerlerle bozulan oyun kuralları (panelde uyarı). Varsayılanlarla boş döner.
 *  · En büyük mini turbo doğru kapının turbosundan YAVAŞ (`oyun-yaris.md`).
 *  · Zıplama uçuşu `ZIPLA_UCUS` boyunu aşmaz (iniş sesi soru penceresine düşmesin).
 *  · Soru pencereleri turbo 46'ya göre hesaplı (`_kartPist.ts` → HIZ_TAVAN): turbo onu aşmasın.
 *  · Çim cezası: çimde hız düz yoldan düşük.
 */
export function kartUyarilari(his: KartHisi, varsayilanTurbo: number): string[] {
  const out: string[] = [];
  const mtEnBuyuk = SURUS.MT[SURUS.MT.length - 1].kat;
  if (his.BASE_MAX * mtEnBuyuk >= his.TURBO_MAX) {
    out.push(`Mini turbo (${(his.BASE_MAX * mtEnBuyuk).toFixed(1)}) turbodan (${his.TURBO_MAX}) hızlı: en büyük itiş doğru cevabın ödülü olmalı.`);
  }
  const ucus = (2 * his.ZIPLA_V / his.GRAVITY) * his.TURBO_MAX;
  if (ucus > ZIPLA_UCUS + 0.5) {
    out.push(`Zıplama uçuşu ${ucus.toFixed(1)} birim (sınır ${ZIPLA_UCUS}): iniş sesi soruya binebilir.`);
  }
  if (his.TURBO_MAX > varsayilanTurbo) {
    out.push(`Turbo varsayılanın (${varsayilanTurbo}) üstünde: soru pencereleri o hıza göre hesaplı, soru kayabilir.`);
  }
  if (his.OFFROAD_MAX >= his.BASE_MAX) out.push("Çimde hız düz yoldan düşük değil: çim cezası kalktı.");
  // Mini turbonun görüş eki 2.5 + kademe (en çok 5.5°, KartGame `wantFov`): turbonunki ondan büyük kalmalı.
  if (KART_KAMERA.FOV_TURBO <= 2.5 + SURUS.MT.length) {
    out.push("Turbo görüş eki mini turbonunkinden (5,5°) büyük değil: turbo daha hızlı görünmüyor.");
  }
  return out;
}

/** Oyunun varsayılanları (`_kartSabit.ts`; oyun ve bekçiler de oradan okur). */
export const KART_VARSAYILAN: KartSabitleri = {
  BASE_MAX: KS.BASE_MAX, TURBO_MAX: KS.TURBO_MAX, OFFROAD_MAX: KS.OFFROAD_MAX, TURBO_TIME: KS.TURBO_TIME,
  MUD_TIME: KS.MUD_TIME, SPIN_TIME: KS.SPIN_TIME, HOP_V: KS.HOP_V, ZIPLA_V: KS.ZIPLA_V, GRAVITY: KS.GRAVITY,
  MAX_LOCK: KS.MAX_LOCK, STEER_INPUT: KS.STEER_INPUT,
};

/** KartGame modül yüklenirken bir kez çağırır; dönen nesneden okur. */
export function kartHisiKur(sabitler: KartSabitleri = KART_VARSAYILAN): KartHisi {
  const his: KartHisi = { ...sabitler };
  const turbo = sabitler.TURBO_MAX;
  ayarlariKaydet("kart", kartAyarListesi(his), { uyarilar: () => kartUyarilari(his, turbo) });
  return his;
}
