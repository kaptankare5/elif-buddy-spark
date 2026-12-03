// 🎚️ KELİME KOŞUSU — ayar paneline açılan "his" sayıları (`src/lib/ayarPaneli.ts`).
//
// ⚠️ VARSAYILANLAR `_kosuSabit.ts`TEDİR (tek yer; oyun, panel ve bekçi oradan okur): SubwayGame
// `kosuHisiKur({ BASE_SPEED, … })` ile onları verir, oyun sonra DÖNEN nesneden okur. Kamera sayıları SubwayGame'de satır içiydi
// (`camera.position.set(…, 4.7 + …, 8.6)`, `lookAt(0, 1.5 + …, -10)`); burada adlandırıldı (`KOSU_KAMERA`),
// değerleri aynı — davranış değişmedi.
//
// ⚠️ KAMERA YANAL TAKİP ETMEZ VE ASLA YATMAZ (kullanıcı şartı, `oyun-kosu.md`): yanal takip ya da yatış
// için sürgü YOK. Kamera sürgüleri yalnız yükseklik, uzaklık, bakış ve görüş açısıdır.
// ⚠️ ŞERİT ARALIĞI (`LANE_GAP`) SÜRGÜ DEĞİL: trenlerin, bariyerlerin, rayların ve zeminin genişliği kurulumda
// ondan türetilir (`WSCALE`, `GROUND_HALF`…); çalışma anında değişirse panolar ve trenler şeritten taşar.
// ⚠️ ADALET SÜREYLE ÖLÇÜLÜR (`oyun-ortak.md`, `_kosuKoridor.ts`): kapının arkasındaki pay hızla ölçeklenir
// (`kapiPayi`), yani hız sürgüleri onu bozmaz. Sabit kalan iki ölçü (kapıya giriş payı `GATE_APPROACH`
// birimi ve kapının doğduğu 70 birim) hız arttıkça SÜRE olarak kısalır; bekçi `kosuKapi.test.ts` Zor'un
// bugünkü tavanı 32 b/sn ile ölçer. Bu sınırı aşan birleşim `kosuUyarilari`nda panelde söylenir.
import { ayarlariKaydet, type AyarBagi } from "@/lib/ayarPaneli";
import { GATE_APPROACH } from "./_kosuKoridor";
import { ZORLUKLAR } from "@/lib/zorluk";
import * as KS from "./_kosuSabit";

export interface KosuSabitleri {
  BASE_SPEED: number; MAX_SPEED: number; SPEED_FULL: number;
  JUMP_V: number; GRAVITY: number;
  /** Şeride çekilme hızı (1/sn; `s.x += (hedef − x) · min(1, dt · k)`). */
  SERIT_CEKIM: number;
  /** Tren üstü yüksekliği (sürgü değil; zıplama uyarısı için). */
  TRAIN_TOP: number;
  /** Kapının doğduğu uzaklık (sürgü değil; görüş süresi uyarısı için, pozitif birim). */
  KAPI_UZAKLIK: number;
}

/** Oyunun okuduğu nesne. Yerçekimi panelde POZİTİF gösterilir (`YERCEKIMI = −GRAVITY`). */
export interface KosuHisi {
  BASE_SPEED: number; MAX_SPEED: number; SPEED_FULL: number;
  JUMP_V: number; YERCEKIMI: number; SERIT_CEKIM: number;
}

/** Kamera (eski satır içi: `position.set(sx, 4.7 + y·0.3 + sy, 8.6)`, `lookAt(0, 1.5 + y·0.25, -10)`, FOV 64 + 9·k). */
export const KOSU_KAMERA = {
  /** Yükseklik (birim; zıplayınca + y·0.3). */
  Y: 4.7,
  /** Uzaklık (karakterin arkasında, birim). */
  Z: 8.6,
  /** Bakış noktasının yüksekliği (birim; zıplayınca + y·0.25). */
  BAKIS_Y: 1.5,
  /** Bakış noktası ileride (negatif z, birim). */
  BAKIS_Z: -10,
  /** Görüş açısı tabanı (derece; durunca). */
  FOV_TABAN: 64,
  /** Tam hızda görüş eki (derece). */
  FOV_ARALIK: 9,
};

/** Bekçinin (`kosuKapi.test.ts`) ölçtüğü Zor tavan hızı. */
export const KOSU_BEKCI_HIZ = 32;

export function kosuAyarListesi(his: KosuHisi): AyarBagi[] {
  const H = "Hız", S = "Şerit ve zıplama", C = "Kamera";
  return [
    { nesne: his, anahtar: "BASE_SPEED", ad: "Başlangıç hızı", grup: H, min: 8, max: 20, adim: 0.5, birim: "b/sn", not: "zorlukla çarpılır" },
    { nesne: his, anahtar: "MAX_SPEED", ad: "Tavan hız", grup: H, min: 16, max: 30, adim: 0.5, birim: "b/sn", not: "Zor'da ×1,33; 24'ün üstü bekçinin ölçtüğü hızı aşar" },
    { nesne: his, anahtar: "SPEED_FULL", ad: "Tavana kaç doğruda varılır", grup: H, min: 10, max: 80, adim: 1, birim: "doğru", not: "Orta'da; zorlukla ölçeklenir" },

    { nesne: his, anahtar: "SERIT_CEKIM", ad: "Şerit geçiş hızı", grup: S, min: 5, max: 20, adim: 0.5, birim: "1/sn", not: "büyük = daha çabuk" },
    { nesne: his, anahtar: "JUMP_V", ad: "Zıplama hızı", grup: S, min: 9, max: 14, adim: 0.1, birim: "b/sn" },
    { nesne: his, anahtar: "YERCEKIMI", ad: "Yerçekimi", grup: S, min: 18, max: 45, adim: 0.5, birim: "b/sn²" },

    { nesne: KOSU_KAMERA, anahtar: "KAM.Y", alan: "Y", ad: "Kamera yüksekliği", grup: C, min: 2.5, max: 8, adim: 0.1, birim: "b" },
    { nesne: KOSU_KAMERA, anahtar: "KAM.Z", alan: "Z", ad: "Kamera uzaklığı", grup: C, min: 5, max: 14, adim: 0.1, birim: "b" },
    { nesne: KOSU_KAMERA, anahtar: "KAM.BAKIS_Y", alan: "BAKIS_Y", ad: "Bakış yüksekliği", grup: C, min: 0, max: 4, adim: 0.05, birim: "b" },
    { nesne: KOSU_KAMERA, anahtar: "KAM.BAKIS_Z", alan: "BAKIS_Z", ad: "Bakış uzaklığı (ileri)", grup: C, min: -30, max: 0, adim: 0.5, birim: "b" },
    { nesne: KOSU_KAMERA, anahtar: "KAM.FOV_TABAN", alan: "FOV_TABAN", ad: "Görüş açısı tabanı", grup: C, min: 50, max: 80, adim: 1, birim: "°" },
    { nesne: KOSU_KAMERA, anahtar: "KAM.FOV_ARALIK", alan: "FOV_ARALIK", ad: "Hızda görüş eki", grup: C, min: 0, max: 16, adim: 0.5, birim: "°", not: "fazlası harfleri kenara iter" },
  ];
}

/** Hız rampasının iki ucu (SubwayGame'in formülü: taban = BASE·başlangıç, tavan = MAX·(tavan/1.8)). */
export function kosuHizBandi(his: Pick<KosuHisi, "BASE_SPEED" | "MAX_SPEED">, z: { baslangic: number; tavan: number }) {
  return { taban: his.BASE_SPEED * z.baslangic, tavan: his.MAX_SPEED * (z.tavan / 1.8) };
}

/** Rampa: `correctCount` doğrudaki hız (SubwayGame bunu çağırır; bekçi aynı işlevi çağırır). */
export function kosuHizi(his: KosuHisi, z: { baslangic: number; tavan: number; tavanDogru: number }, dogru: number): number {
  const t = Math.min(1, dogru / (his.SPEED_FULL * (z.tavanDogru / 25)));
  const { taban, tavan } = kosuHizBandi(his, z);
  return taban + (tavan - taban) * (t * t * 0.45 + t * 0.55);
}

/**
 * Şu anki değerlerle bozulan oyun kuralları (panelde uyarı). Varsayılanlarla boş döner.
 *  · Zor'un tavanı bekçinin ölçtüğü hızı (32) aşarsa sabit kalan kapı ölçüleri süre olarak kısalır.
 *  · Hız rampası her kademede yukarı gitmeli (taban < tavan).
 *  · Şerit geçişi yavaşlarsa kapıya giriş payı (18 birim) Zor tavanında yetmeyebilir.
 *  · Zıplama tren üstüne (1,7) çıkmalı; üst tabelanın altından geçiş (2,55) kaymayı gerektirmeli.
 */
export function kosuUyarilari(his: KosuHisi, sabit: Pick<KosuSabitleri, "TRAIN_TOP" | "KAPI_UZAKLIK">): string[] {
  const out: string[] = [];
  const zor = ZORLUKLAR.zor;
  const zorTavan = kosuHizBandi(his, zor).tavan;
  if (zorTavan > KOSU_BEKCI_HIZ + 1e-9) {
    out.push(`Zor'da tavan hız ${zorTavan.toFixed(1)} b/sn (bekçinin ölçtüğü tavan: ${KOSU_BEKCI_HIZ} b/sn): kapı ${(sabit.KAPI_UZAKLIK / zorTavan).toFixed(2)} sn önce görünür, kapıya giriş payı ${(GATE_APPROACH / zorTavan).toFixed(2)} sn kalır.`);
  }
  for (const z of Object.values(ZORLUKLAR)) {
    const b = kosuHizBandi(his, z);
    if (b.taban >= b.tavan) { out.push(`${z.ad}: başlangıç hızı (${b.taban.toFixed(1)}) tavandan (${b.tavan.toFixed(1)}) yüksek, doğru cevap oyunu yavaşlatır.`); break; }
  }
  // Şerit değişimi `1 − e^(−k·t)`: %90'a varış ln(10)/k sn. Varsayılan (10) ≈ 0,23 sn.
  const gecis = Math.log(10) / his.SERIT_CEKIM;
  if (gecis > (GATE_APPROACH / Math.max(zorTavan, KOSU_BEKCI_HIZ)) * 0.5) {
    out.push(`Şerit geçişi ${gecis.toFixed(2)} sn: Zor'da kapıya girişin yarısından uzun, son anda şerit değiştiren çocuk kapıyı kaçırabilir.`);
  }
  const tepe = (his.JUMP_V * his.JUMP_V) / (2 * his.YERCEKIMI);
  if (tepe < sabit.TRAIN_TOP + 0.2) out.push(`Zıplama tepesi ${tepe.toFixed(2)} b: tren üstüne (${sabit.TRAIN_TOP}) zor çıkılır.`);
  if (tepe >= 2.55) out.push(`Zıplama tepesi ${tepe.toFixed(2)} b: üst tabelanın üstünden atlanır, kayma gereksizleşir.`);
  return out;
}

/** Oyunun varsayılanları (`_kosuSabit.ts`). */
export const KOSU_VARSAYILAN: KosuSabitleri = {
  BASE_SPEED: KS.BASE_SPEED, MAX_SPEED: KS.MAX_SPEED, SPEED_FULL: KS.SPEED_FULL, JUMP_V: KS.JUMP_V,
  GRAVITY: KS.GRAVITY, SERIT_CEKIM: KS.SERIT_CEKIM, TRAIN_TOP: KS.TRAIN_TOP, KAPI_UZAKLIK: -KS.GATE_Z,
};

/** SubwayGame modül yüklenirken bir kez çağırır; dönen nesneden okur. */
export function kosuHisiKur(sabitler: KosuSabitleri = KOSU_VARSAYILAN): KosuHisi {
  const his: KosuHisi = {
    BASE_SPEED: sabitler.BASE_SPEED, MAX_SPEED: sabitler.MAX_SPEED, SPEED_FULL: sabitler.SPEED_FULL,
    JUMP_V: sabitler.JUMP_V, YERCEKIMI: -sabitler.GRAVITY, SERIT_CEKIM: sabitler.SERIT_CEKIM,
  };
  ayarlariKaydet("subway", kosuAyarListesi(his), { uyarilar: () => kosuUyarilari(his, sabitler) });
  return his;
}
