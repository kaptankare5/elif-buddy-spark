// 🏛️ Kelime Çiftliği — KOLEKSİYON SALONU (müze; saf yerleşim + kayıt, React/three yok).
//
// Kullanıcı (Kasım 2026): *"müze/koleksiyon salonu … ne kadar çok içerik o kadar iyi."*
// Araştırma (`docs/ciftlik-dengeleme.md`): Stardew'in müzesi 95 bağış, kilometre taşlarında
// ödül (5 → tohum … 95 → Stardrop); Coral Island 5/10/20/30'da hediye; Animal Crossing'de
// bağışlanan şey GÖRÜNÜR durur — koleksiyonun değeri görünmesinden gelir.
// Bizde: evin arka duvarındaki kapıdan girilen 3B salon. Üç vitrin: 🌾 ürünler · 💎 taşlar ·
// 🍲 yemekler. Bağış masasında elindekini bağışlarsın, vitrinde o an belirir. Sıra serbest,
// süre yok; kilometre taşlarında hediye, hepsi dolunca ⭐ yıldız meyvesi.
// Salonun İÇERİĞİ (hangi ürünler) mantıkta (`MUZE_SALONLARI`, _ciftlikMantik) — bu dosya
// mantığı import etmez (döngü olmasın).

/*
 * 🏛️ SALON YENİDEN TASARLANDI (kullanıcı, 12 Kasım 2026: *"müze çok kötü; müzeler nasıl olur araştır,
 * daha görkemli olsun"*). Gerçek müze salonlarının ortak dili: yüksek tavanlı uzun bir hol, mermer
 * zemin, girişten ana esere uzanan kırmızı halı ve kadife kordonlar, iki yanda sütun sırası, camlı ve
 * ışıklı vitrinler, köşelerde kaideli "yıldız" eserler, oturup bakılan banklar, uzun pencereler.
 * (Stardew'in müzesi raflı tek oda; Animal Crossing'inki kanatlara ayrılmış görkemli bir hol.)
 * Salon 11×9'dan 15×11'e büyüdü; yürünmeyen her şey (`MUZE_ENGELLER`) hem çizimi hem çarpışmayı besler.
 */
export const MUZE = { x0: 1200, z0: 200, gen: 15, der: 11 };
/** Güney kenarındaki çıkış (eve döner). */
export const MUZE_GIRIS = { x0: 7, x1: 7 };
/** Bağış masası (2×1, yürünmez) — salonun ortası. */
export const MUZE_MASA = { x: 7, z: 4 };

export type MuzeSalonId = "urun" | "tas" | "yemek";
/**
 * Vitrinler. Ürünler arka duvarda (dik pano); taşlar ve yemekler salonun önünde camlı YATAY
 * vitrin masalarında. ⚠️ İlk sürümde onlar yan duvarlardaydı: kamera güneyden ~55° baktığı için
 * yan duvara YANDAN bakıyor, vitrin koyu bir şerit gibi görünüyordu (tarayıcıda görüldü).
 * Yatay yüzeyi bu kamera iyi görür. `alan` = masanın yerel dikdörtgeni [x0, z0, x1, z1].
 */
export const MUZE_SALON_BILGI: Record<MuzeSalonId, { ad: string; adEn: string; ikon: string; sutun: number; alan?: [number, number, number, number] }> = {
  urun: { ad: "Ürünler", adEn: "Crops", ikon: "🌾", sutun: 10 },
  tas: { ad: "Taşlar", adEn: "Stones", ikon: "💎", sutun: 4, alan: [1.5, 6.6, 4.5, 8.3] },
  yemek: { ad: "Yemekler", adEn: "Meals", ikon: "🍲", sutun: 5, alan: [10.2, 6.0, 13.5, 8.7] },
};
export const MUZE_SALON_SIRASI: MuzeSalonId[] = ["urun", "tas", "yemek"];

/** Kilometre taşları (Stardew: 5, 10, 15 … 95; Coral Island 5/10/20/30). Sonuncusu "hepsi". */
export const MUZE_ESIKLERI = [5, 10, 20, 30, 40, 50] as const;
export interface MuzeOdul { altin: number; tohum: number; maden: string[]; yildiz: boolean }
export const MUZE_ESIK_ODUL: Record<number, MuzeOdul> = {
  5: { altin: 50, tohum: 3, maden: [], yildiz: false },
  10: { altin: 150, tohum: 0, maden: ["mavi", "pembe"], yildiz: false },
  20: { altin: 250, tohum: 4, maden: [], yildiz: false },
  30: { altin: 350, tohum: 0, maden: ["sari", "beyaz"], yildiz: false },
  40: { altin: 450, tohum: 6, maden: [], yildiz: false },
  50: { altin: 600, tohum: 0, maden: ["beyaz", "altin", "gumus"], yildiz: false },
};
export const MUZE_TAMAM_ODUL: MuzeOdul = { altin: 1000, tohum: 0, maden: [], yildiz: true };

export interface MuzeDurum {
  /** Bağışlanan şeyler (ürün/maden kimliği). */
  bagis: string[];
  /** Alınmış kilometre taşları (0 = "hepsi"). */
  esik: number[];
}
export const yeniMuze = (): MuzeDurum => ({ bagis: [], esik: [] });
export function muzeCoz(v: unknown, gecerli: readonly string[]): MuzeDurum {
  const t = yeniMuze();
  if (!v || typeof v !== "object") return t;
  const o = v as Partial<MuzeDurum>;
  if (Array.isArray(o.bagis)) t.bagis = [...new Set(o.bagis.filter((x): x is string => typeof x === "string" && gecerli.includes(x)))];
  if (Array.isArray(o.esik)) t.esik = [...new Set(o.esik.filter((x): x is number => x === 0 || (MUZE_ESIKLERI as readonly number[]).includes(x as number)))];
  return t;
}

/** 🧑‍🏫 Müzeci: bağış masasının yanında durur, girenleri karşılar. */
export const MUZECI = { ad: "Müzeci Bilge", adEn: "Museum Keeper Bilge", x: 9.05, z: 4.25 };
/**
 * Evdeki "Koleksiyon" kapısı müzeye KESTİRMEDİR ve sonradan açılır (kullanıcı: *"evden müzeye ışınlanma
 * gibi bir kapı var; o ilerleyen aşamalarda gelsin"*): müzeye bu kadar bağış yapınca Müzeci kapıyı açar.
 */
export const MUZE_EV_KAPISI = 8;
/** Halının iki yanındaki sütunlar (merkez x, z). */
// ⚠️ Öndeki (kameraya yakın) sütun çifti YOK: kamera güneyden baktığı için vitrin masalarının üstünü örtüyordu.
export const MUZE_SUTUNLAR: Array<[number, number]> = [[5.3, 2.4], [9.7, 2.4], [5.3, 5.4], [9.7, 5.4]];
/** Köşelerdeki kaideli "yıldız" eserler ve kanatlardaki banklar. */
export const MUZE_KAIDELER: Array<{ x: number; z: number; tur: "kristal" | "kupa" }> = [{ x: 2, z: 2.2, tur: "kristal" }, { x: 13, z: 2.2, tur: "kupa" }];
export const MUZE_BANKLAR: Array<[number, number, number, number]> = [[2.0, 4.2, 4.0, 4.9], [11.0, 3.8, 13.0, 4.5]];
/** Yürünmeyen her şey (yerel dikdörtgen): sütunlar, kaideler, banklar. Çizim de bunları kullanır. */
export const MUZE_ENGELLER: Array<[number, number, number, number]> = [
  ...MUZE_SUTUNLAR.map(([x, z]): [number, number, number, number] => [x - 0.38, z - 0.38, x + 0.38, z + 0.38]),
  ...MUZE_KAIDELER.map((k): [number, number, number, number] => [k.x - 0.55, k.z - 0.55, k.x + 0.55, k.z + 0.55]),
  ...MUZE_BANKLAR,
];
/** Salon içinde yürünür mü (yerel koordinat): duvarlar, vitrinlerin önü, masa. */
export function muzeNoktaGecer(x: number, z: number): boolean {
  if (z >= MUZE.der - 0.02) return x > MUZE_GIRIS.x0 && x < MUZE_GIRIS.x1 + 1 && z < MUZE.der + 0.8;
  if (x < 0.4 || x > MUZE.gen - 0.4 || z < 0.85) return false;          // duvarlar + arka vitrinin kaidesi
  if (Math.abs(x - (MUZE_MASA.x + 0.5)) < 1.05 && Math.abs(z - (MUZE_MASA.z + 0.5)) < 0.65) return false;
  for (const e of MUZE_ENGELLER) if (x > e[0] - 0.02 && x < e[2] + 0.02 && z > e[1] - 0.02 && z < e[3] + 0.02) return false;
  for (const sl of MUZE_SALON_SIRASI) {
    const a = MUZE_SALON_BILGI[sl].alan;
    if (a && x > a[0] - 0.02 && x < a[2] + 0.02 && z > a[1] - 0.02 && z < a[3] + 0.02) return false;
  }
  return true;
}
/** Bağış masasının önü (dokununca oraya yürünür). */
export const MUZE_MASA_ONU = { x: MUZE_MASA.x + 0.5, z: MUZE_MASA.z + 1.6 };
