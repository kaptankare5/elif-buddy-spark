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

/** Kamera hedefi yerden bu kadar yukarıda (`kamHedef.y − ZEMIN_Y`; `_ciftlikSahne.yerUzanim` ile aynı sayı). */
export const KAMERA_HEDEF_YUKSEKLIK = 0.8;
/**
 * 📏 Ekranın alt (güney) kenarı kamera hedefinden YERDE `uzak` uzaklıkta kaç blok güneyde (`yerUzanim().alt` ile aynı hesap;
 * `yv`: dikey görüş açısının yarısı, radyan).
 */
export function guneyUzanimi(uzak: number, egim: number, yv: number): number {
  return Math.cos(egim) * uzak - (Math.sin(egim) * uzak + KAMERA_HEDEF_YUKSEKLIK) / Math.tan(egim + yv);
}
/**
 * 📐 ODAYA SABİT KAMERA (ev içi, müze, iç mekân, Taş Bahçesi): hedefin `guney` blok güneyi ekranın içinde kalsın diye
 * gereken en küçük uzaklık (`guneyUzanimi`nin tersi). Uzaklık eskiden yalnız odanın GENİŞLİĞİNE göre seçiliyordu: yatay
 * ekranda kamera yakında kalıyor (13), müzenin güney kapısı ve içeri giren çocuk ekranın altında kalıyordu (canlı
 * kontrol, 19 Aralık 2026). Dikey ekranda genişlik zaten daha uzağı ister, bu sayı etkisizdir.
 */
export function guneyeYetenUzaklik(guney: number, egim: number, yv: number): number {
  const t = Math.tan(egim + yv);
  return (guney + KAMERA_HEDEF_YUKSEKLIK / t) / (Math.cos(egim) - Math.sin(egim) / t);
}
/** Odaya sabit kamerada odanın güney kenarının ötesinde görünen pay (blok): kapıdaki çocuk ekranın dibine yapışmasın. */
export const ODA_GUNEY_PAYI = 0.9;
/**
 * 📏 Ekranın üstten `oran`ında (0 üst kenar, 1 alt kenar) görünen yer noktası kamera hedefinin kaç blok KUZEYİNDE (eksi:
 * güneyinde). `_ciftlikSahne.yerOfset` bunu çağırır.
 */
export function yerOfsetiHesapla(uzak: number, oran: number, egim: number, yv: number): number {
  const yuk = Math.sin(egim) * uzak + KAMERA_HEDEF_YUKSEKLIK, yat = Math.cos(egim) * uzak;
  const a = Math.atan((1 - 2 * oran) * Math.tan(yv));
  return yuk / Math.tan(Math.max(0.2, egim - a)) - yat;
}
/**
 * 💬 ALTTAKİ BANT (konuşma bandı ekranın altını örter; `perde`: örttüğü pay, 0-1): odaya sabit kamerada çocuğun ayağı bandın
 * üstünde kalsın diye kamera hedefi güneye kayar (`hz`, en az bu kadar). Yatay ekranda müzeye giren çocuğun yalnız şapkası
 * görünüyordu, gövdesi Müzeci'nin bandının altındaydı (ikinci canlı kontrol, 19 Aralık 2026). Bant yokken hedef değişmez.
 */
export const BANT_UST_PAYI = 0.06;
export function bantliHedefZ(hz: number, cocukZ: number, perde: number, uzak: number, egim: number, yv: number): number {
  if (!(perde > 0)) return hz;
  const oran = Math.min(0.92, Math.max(0.45, 1 - perde - BANT_UST_PAYI));
  return Math.max(hz, cocukZ + yerOfsetiHesapla(uzak, oran, egim, yv));
}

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
