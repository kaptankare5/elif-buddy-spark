// 🎚️ KELİME ÇİFTLİĞİ — ayar paneline açılan "his" sayıları (`src/lib/ayarPaneli.ts`).
//
// ⚠️ VARSAYILANLAR OYUNUN KENDİ SAYILARIDIR, kopya yok:
//  · Yürüme hızı: CiftlikGame `ciftlikHisiKur({ YURUME_HIZI, … })` ile kendi `const`unu verir (bekçi
//    `ciftlik.test.ts` o satırı `_ciftlikBahce.YURUME` ile kıyaslar), oyun her karede DÖNEN nesneden okur.
//  · Kamera eğimi `KAMERA_EGIM`den (`_ciftlikHarita.ts`) alınır. Uzaklık çarpanı (1), takip (5) ve görüş
//    açısı (42) `_ciftlikSahne.ts`te satır içiydi; burada adlandırıldı (`CIFTLIK_KAMERA`), değerleri aynı.
//  · Joystick: ortak kanca (`useYuzenJoystick`) yarıçapı ve sürükleme eşiğini SEÇENEK olarak alır; çiftlik
//    onları bu nesneden verir. Varsayılanlar ortak sayılardır (`JOY_YARICAP`, `SURUKLEME_ESIGI`); öteki oyunlar
//    etkilenmez. Eşik dokunuş sınırına da uygulanır, halka yarıçapla ölçeklenir (`<YuzenJoystick yaricap>`).
//
// ⚠️ İKİ KURAL BU SAYILARA BAĞLI (panel uyarır, `ciftlikUyarilari`):
//  · Elma yağmurunda "kusursuz oyun hep mümkün" (`yetisir`) 3,7 blok/sn yürüme hızıyla hesaplanır
//    (`_ciftlikBahce.YURUME`): yürüme bunun altına çekilirse ardışık iki meyveye yetişilemeyebilir.
//  · Kamera güneyden `KAMERA_EGIM` ile bakar: "yüksek şey kuzeyini örter" bekçileri, ağaç tacı ışını ve ürün
//    düzlemlerinin kameraya dönüş açısı bu sayıyla hesaplı. Eğim değişince bunlar ÖLÇÜLMEMİŞ olur.
import { ayarlariKaydet, type AyarBagi } from "@/lib/ayarPaneli";
import { KAMERA_EGIM } from "./_ciftlikHarita";
import { YURUME } from "./_ciftlikBahce";
import { JOY_YARICAP, SURUKLEME_ESIGI } from "@/lib/yuzenJoystick";

export interface CiftlikHisi {
  /** Yürüme hızı (blok/sn). */
  YURUME_HIZI: number;
}

/** Kamera (eski satır içi: `uzak` ×1, takip `1 − e^(−dt·5)`, `PerspectiveCamera(42, …)`, eğim `KAMERA_EGIM`). */
export const CIFTLIK_KAMERA = {
  /** Uzaklık çarpanı: her alanın hesaplanan kamera uzaklığı bununla çarpılır. */
  UZAK: 1,
  /** Bakış eğimi (radyan, yataydan aşağı; 0,96 ≈ 55°). */
  EGIM: KAMERA_EGIM,
  /** Takip sıkılığı (1/sn; büyük = sıkı). */
  TAKIP: 5,
  /** Görüş açısı (derece, dikey). */
  FOV: 42,
};

/** Yüzen joystick seçenekleri (ortak kancaya verilir). */
export const CIFTLIK_JOY = {
  /** Topuzun tabandan en uzak gidebildiği yer (px; varsayılan ortak `JOY_YARICAP`). Halka da bununla ölçeklenir. */
  YARICAP: JOY_YARICAP,
  /**
   * Bu kadar kayan parmak joystick'tir, kaymayan dokunuş "iş yap" (px; varsayılan ortak `SURUKLEME_ESIGI`). Kanca
   * dokunuş sınırı için de AYNI eşiği kullanır (ölü bölge yok).
   */
  ESIK: SURUKLEME_ESIGI,
};

export function ciftlikAyarListesi(his: CiftlikHisi): AyarBagi[] {
  const Y = "Yürüme", C = "Kamera", J = "Joystick";
  return [
    { nesne: his, anahtar: "YURUME_HIZI", ad: "Yürüme hızı", grup: Y, min: 2, max: 6, adim: 0.1, birim: "blok/sn", not: "3,7'nin altı elma yağmurunun yetişme hesabını bozar" },

    { nesne: CIFTLIK_KAMERA, anahtar: "KAM.UZAK", alan: "UZAK", ad: "Kamera uzaklığı (çarpan)", grup: C, min: 0.6, max: 1.6, adim: 0.05, birim: "×" },
    { nesne: CIFTLIK_KAMERA, anahtar: "KAM.EGIM", alan: "EGIM", ad: "Kamera eğimi", grup: C, min: 0.7, max: 1.3, adim: 0.01, birim: "rad", not: "0,96 ≈ 55°; örtme bekçileri bununla ölçüldü" },
    { nesne: CIFTLIK_KAMERA, anahtar: "KAM.TAKIP", alan: "TAKIP", ad: "Takip yumuşaklığı", grup: C, min: 1, max: 15, adim: 0.5, birim: "1/sn", not: "küçük = daha yumuşak" },
    { nesne: CIFTLIK_KAMERA, anahtar: "KAM.FOV", alan: "FOV", ad: "Görüş açısı", grup: C, min: 30, max: 60, adim: 1, birim: "°" },

    { nesne: CIFTLIK_JOY, anahtar: "JOY.YARICAP", alan: "YARICAP", ad: "Joystick yarıçapı", grup: J, min: 30, max: 90, adim: 1, birim: "px" },
    { nesne: CIFTLIK_JOY, anahtar: "JOY.ESIK", alan: "ESIK", ad: "Sürükleme eşiği (dokun-yürü / joystick)", grup: J, min: 6, max: 30, adim: 1, birim: "px", not: "madende zıplarken 7 kalır" },
    // 🪵 "Yerdeki kütük biçimi" seçeneği kalktı (tur 61): iki biçim karışık, karesinden türer (`_ciftlikKutukBicim.ts`).
  ];
}

/** Şu anki değerlerle bozulan oyun kuralları (panelde uyarı). Varsayılanlarla boş döner. */
export function ciftlikUyarilari(his: CiftlikHisi): string[] {
  const out: string[] = [];
  if (his.YURUME_HIZI < YURUME - 1e-9) {
    out.push(`Yürüme ${his.YURUME_HIZI} blok/sn < ${YURUME}: elma yağmurunda ardışık iki iyi meyveye yetişme hesabı ${YURUME} ile yapıldı.`);
  }
  if (Math.abs(CIFTLIK_KAMERA.EGIM - KAMERA_EGIM) > 1e-9) {
    out.push(`Kamera eğimi ${CIFTLIK_KAMERA.EGIM} (ölçülen ${KAMERA_EGIM}): "yüksek şey kuzeyini örter" bekçileri ve ürün düzlemleri eski açıyla hesaplı, ekran görüntüsüyle bak.`);
  }
  return out;
}

/** CiftlikGame modül yüklenirken bir kez çağırır; dönen nesneden okur. */
export function ciftlikHisiKur(sabitler: CiftlikHisi): CiftlikHisi {
  const his: CiftlikHisi = { ...sabitler };
  ayarlariKaydet("ciftlik", ciftlikAyarListesi(his), { uyarilar: () => ciftlikUyarilari(his) });
  return his;
}
