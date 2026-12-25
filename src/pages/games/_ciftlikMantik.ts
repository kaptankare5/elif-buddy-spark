// 🌾 KELİME ÇİFTLİĞİ — oyun kuralları (saf mantık, three.js ve React YOK).
//
// Döngü (türün ortak iskeleti — bkz. docs/ciftlik-tasarim.md):
//   ⛏️ çapala → 🌱 ek → 💧 sula → 🛏️ uyu → (ekin büyür) → 🧺 topla → 📦 sat
//   → 🛒 tohum / hayvan / tarla al → daha çok ürün.
// İÇERİK (10 Kasım 2026 dökümü, `docs/ciftlik-mevcut-durum.md`): 4 mevsim × 7 gün, mevsim tohumları
// ve şenlikleri, Doğu Adası, balık tutma (yakala-tanı-bırak), mutfak (20 tarif), hayvanlar, 8 Pıtırcık,
// 50 katlı maden, orman, zindan, bulmaca, dalış, müze, 20 seviye, 101 ana + 26 diyar görevi.
// ⚠️ ÖLÇÜLEN UZUNLUK 43-45 oyun günü ≈ 4-6 saat ("~10 saat" hiç ölçülmemişti). Yeniden kurma
// planı: `docs/ciftlik-ana-plan.md`.
//
// ⚠️ CEZA YOK (3-11 yaş): ekin kurumaz, ölmez; sulanmayan ekin yalnız o gece
// BÜYÜMEZ. ENERJİ VAR (`_ciftlikEnerji.ts`) ama varsayılan Sakin modda işi DURDURMAZ; yalnız
// Macera/Kahraman'da durdurur. Gece yarısı "bayılma" cezası yok, çocuk eve döner.
// Mevsim değişince ekin ÖLMEZ (Stardew'in en sert kuralı bilerek alınmadı);
// mevsim yalnız hangi TOHUMUN dükkânda satıldığını değiştirir.
// Envanter sınırsız (Pokopia'nın en çok eleştirilen yanı dar çantaydı).
//
// ⚠️ ÖĞRENME BURADA DEĞİL: soru kurmak/cevap yazmak `_ciftlikSoru.ts`'te,
// öteki oyunlarla aynı kurallarla. Bu dosya yalnız "parıltılı ürün çıktı mı",
// "kalp verildi mi" gibi OYUN sonuçlarını bilir.
import { ocakCoz, type OcakDurum } from "./_ciftlikKulce";
import type { IkiDil } from "./_ciftlikDil";
import {
  TARLA_ALANLARI, dikIcinde, PITIR_IDLERI, MEYVE_SLOTLARI, KOVAN_SLOTLARI,
  type PitirId, type DinamikEngel, tohumluRastgele, serbestBolgedeMi, bolgeKareleri,
} from "./_ciftlikHarita";
import { yabaniVarMi, otGece, yabaniEngelMaskesi, devEngelKarar } from "./_ciftlikArazi";
import { devEngelAcilisBitir, devEngelCoz, devEngelGunBitti, devEngelIsCoz, devEngelVarMi, yeniDevEngelKaydi, type BitenDevEngel, type DevEngelDurum, type DevEngelIs } from "./_ciftlikDevEngel";
import { SEVIYE_XP, AZAMI_SEVIYE, seviyeOf, xpEkle } from "./_ciftlikSeviye";
import { kuruluYapilar, binaAl, binaAltiVeyaOnuMu, binaEngeli, binaKademe, binaKaresiMi, binaKurulumda, binaOnKaresiMi, binaVarMi, binaYapimBitir, binaYerTemizle, binalarDogrula, gelisimEsitle, HAYVAN_BINASI, type BinaKaydi, type BitenYapim } from "./_ciftlikBina";
export { SEVIYE_XP, AZAMI_SEVIYE, seviyeOf, xpEkle } from "./_ciftlikSeviye";
import { yeniMagara, magaraCoz, magaraGece, madenEkle, KRISTALLER, madenIkon, madenAd, madenAdEn, type MagaraDurum, type MadenId, type KristalRenk } from "./_ciftlikMagara";
import { yeniCoban, cobanCoz, cobanSabah, yaylaSabahYunu, type CobanDurum } from "./_ciftlikCoban";
import { yeniKaynak, kaynakCoz, bedelYeterMi, bedelDus, type KaynakDurum, type Bedel } from "./_ciftlikKaynak";
import { yeniBahceOyun, bahceOyunCoz, type BahceOyun } from "./_ciftlikBahce";
import { yeniSenlikOyun, senlikOyunCoz, senlikOyunBitir, oynandiMi, kardanDerece, type SenlikOyunDurum, type Derece } from "./_ciftlikSenlik";
import { gecerliMod, type OyunModu } from "./_ciftlikMod";
import { yeniMuze, muzeCoz, MUZE_ESIKLERI, MUZE_ESIK_ODUL, MUZE_TAMAM_ODUL, type MuzeDurum, type MuzeSalonId, type MuzeOdul } from "./_ciftlikMuze";
import {
  yeniEnerji, enerjiCoz, enerjiAzami, isMaliyeti, isDururMu, YEMEK_GUCU, yemekEnerjisi, cigEnerjisi, GUC_SURE, OTUR_DOLUM_SN,
  YILDIZ_MEYVESI, SANS_EK, type EnerjiKayit, type EnerjiIs, type GucTur, type YildizKaynak,
} from "./_ciftlikEnerji";
import {
  DOGUM_GUNLERI, DOGUM_GUNU_ALTIN, TUCCAR_GUNLERI, TUCCAR_TEKLIF_SAYI, DENIZANASI_GUNU, DENIZANASI_SAAT, DENIZANASI_ODUL,
  DERBI_MEVSIMLERI, DERBI_GUNU, DERBI_ETIKET_OLASILIK, DERBI_HEDEF, DERBI_ODUL,
} from "./_ciftlikTakvim";
import { MERCAN_YERLERI, MERCAN_ODUL, MASKE_FIYAT, MASKE_SEVIYE, copNo, mercanCoz, yeniMercan, type MercanDurum, type ResifCanli } from "./_ciftlikMercan";
import { ODA_SAYISI, BAHCE_ODA_ODUL, BAHCE_KUPA, BAHCE_SORU, bulmacaCozKayit, yeniBulmaca, type BulmacaDurum } from "./_ciftlikBulmaca";
import { ETKINLIKLER, ETKINLIK_GUNU, ETKINLIK_SAYI, ETKINLIK_ODUL, etkinlikCoz, yeniEtkinlik, type Etkinlik, type EtkinlikDurum } from "./_ciftlikEtkinlik";
import {
  TOZ_ODUL, SON_KAT_ALTIN, KORU_TOZ, KORU_BOCEK, GOLGE_KAT_SAYISI, golgeCoz, yeniGolge, koruBugun, type GolgeDurum,
} from "./_ciftlikGolge";
import {
  ORMAN_ODUL, KACIS_AZAMI, ormanBugun, ormanCoz, yeniOrman,
  type Orman, type OrmanDurum, type OrmanHayvanId, type OrmanToplamaTur,
} from "./_ciftlikOrman";
import {
  KOY_SEPETLERI, KOY_ODALARI, KAHRAMAN_ODALARI, ODA_ODUL, KOY_KAHRAMANI_ODUL, FENER_SABAH_ALTIN, yeniKoySepet, koySepetCoz,
  sepetTamamMi, odaTamamMi, acilisVarMi, type KoySepetDurum, type SepetParca, type KoyOdasi,
} from "./_ciftlikSepet";

// ---- mevsimler -----------------------------------------------------------
export type Mevsim = 0 | 1 | 2 | 3;
export const MEVSIM_GUN = 7;
// 🌐 İNGİLİZCE: görünen her metnin İngilizcesi KARDEŞ ALANDIR (`ad` → `adEn`, `metin` → `metinEn` …) ve
// tipte ZORUNLUDUR (eksik çeviri tsc hatası). Bu modül dil ÇÖZMEZ (`getGameLang` yok): seçim arayüzde
// (`adi(x, dil)`, `cdil`). Özel adlar (Pıtırcık, Damla, Minnoş…) değişmez. Bekçi `ciftlikDilA1.test.ts`.
export const MEVSIMLER: Array<{ ad: string; adEn: string; ikon: string }> = [
  { ad: "İlkbahar", adEn: "Spring", ikon: "🌸" }, { ad: "Yaz", adEn: "Summer", ikon: "☀️" },
  { ad: "Sonbahar", adEn: "Autumn", ikon: "🍂" }, { ad: "Kış", adEn: "Winter", ikon: "❄️" },
];
export const mevsimOf = (gun: number): Mevsim => (Math.floor((gun - 1) / MEVSIM_GUN) % 4) as Mevsim;
export const yilOf = (gun: number) => Math.floor((gun - 1) / (MEVSIM_GUN * 4)) + 1;
export const mevsimGunu = (gun: number) => ((gun - 1) % MEVSIM_GUN) + 1;
/** Her mevsimin SON günü şenliktir. */
export const senlikMi = (gun: number) => mevsimGunu(gun) === MEVSIM_GUN;
export const SENLIKLER: Record<Mevsim, { ad: string; adEn: string; ikon: string }> = {
  0: { ad: "Çiçek Şenliği", adEn: "Flower Festival", ikon: "🌷" },
  1: { ad: "Karpuz Şenliği", adEn: "Watermelon Festival", ikon: "🍉" },
  2: { ad: "Hasat Şenliği", adEn: "Harvest Festival", ikon: "🎃" },
  3: { ad: "Kar Şenliği", adEn: "Snow Festival", ikon: "⛄" },
};

// ---- ekinler -------------------------------------------------------------
export type EkinId =
  | "havuc" | "patates" | "cilek" | "sogan" | "domates" | "misir" | "biber" | "brokoli" | "karpuz"
  | "bugday" | "salatalik" | "pirinc" | "ananas" | "uzum" | "mantar" | "balkabagi" | "sarimsak" | "lahana";
export type EkinSekli = "kok" | "cali" | "uzun" | "bas" | "blok" | "ot" | "mantar";

export interface EkinTanimi {
  id: EkinId;
  ad: string;
  adEn: string;
  /** UI simgesi (DOM). ⚠️ Alanın adı `emoji` DEĞİL: `{x.emoji}` kart yüzü bekçisine takılır. */
  ikon: string;
  tohumFiyat: number;
  satis: number;
  /** Olgunlaşmak için kaç SULANMIŞ gece. */
  buyume: number;
  /** Hasattan sonra yeniden ürün verir mi (gece sayısı). */
  yeniden?: number;
  /** Dükkânda açıldığı çiftlik seviyesi. */
  seviye: number;
  sekil: EkinSekli;
  /** Ürünün rengi (doku çizimi). */
  renk: string;
  /** Yalnız bu mevsimde dükkânda satılır (büyümesi her mevsim sürer). */
  mevsim?: Mevsim;
}

/**
 * ⚠️ İLK HASAT DA KÂR ETMELİ — yeniden veren ekinler dahil. Yetişkin oyunlarında
 * çilek ilk hasatta zarar ettirip uzun vadede kazandırır; 5 yaşındaki çocuk
 * "aldım, ektim, sattım, param azaldı" diye görür ve bir daha almaz.
 */
/*
 * 🪙 22 Kasım 2026 İKİNCİ tur (kullanıcı: *"altın kazandığı miktarı daha da azaltalım, bunlar sadece sayı"*): çalışkan
 * oyuncunun altını artık en çok hayvan ürünü ve yemekten geliyordu. Ekin satış ve tohum ×0,7 · yemek ve meyve ×0,6 ·
 * yumurta, süt, yün, bal, elma ×0,5 (`URUNLER`).
 * 🌾 22 Kasım 2026 dengesi (kullanıcı: *"4 saatlik oyunda 74 000 altın fazla"* · *"tohumların alış fiyatını, satış fiyatını
 * da azaltırsın"* · *"süreleri ikiye katlayabiliriz"*): büyüme ve yeniden verme süreleri ×2, tohum ve satış fiyatı ×0,6
 * (tohum en az 2). Ölçüm: altının %70-90'ı ekinden geliyordu (karpuz, balkabağı başta).
 */
export const EKINLER: Record<EkinId, EkinTanimi> = {
  havuc: { id: "havuc", ad: "Havuç", adEn: "Carrot", ikon: "🥕", tohumFiyat: 2, satis: 6, buyume: 4, seviye: 1, sekil: "kok", renk: "#f28c28" },
  patates: { id: "patates", ad: "Patates", adEn: "Potato", ikon: "🥔", tohumFiyat: 4, satis: 9, buyume: 6, seviye: 1, sekil: "kok", renk: "#c99a5b" },
  cilek: { id: "cilek", ad: "Çilek", adEn: "Strawberry", ikon: "🍓", tohumFiyat: 5, satis: 7, buyume: 6, yeniden: 4, seviye: 2, sekil: "cali", renk: "#e8344e" },
  sogan: { id: "sogan", ad: "Soğan", adEn: "Onion", ikon: "🧅", tohumFiyat: 4, satis: 11, buyume: 6, seviye: 2, sekil: "kok", renk: "#b56fc4" },
  bugday: { id: "bugday", ad: "Buğday", adEn: "Wheat", ikon: "🌾", tohumFiyat: 2, satis: 4, buyume: 4, seviye: 3, sekil: "ot", renk: "#e8c35a" },
  domates: { id: "domates", ad: "Domates", adEn: "Tomato", ikon: "🍅", tohumFiyat: 6, satis: 8, buyume: 8, yeniden: 4, seviye: 3, sekil: "cali", renk: "#e5392f" },
  misir: { id: "misir", ad: "Mısır", adEn: "Corn", ikon: "🌽", tohumFiyat: 10, satis: 13, buyume: 8, yeniden: 6, seviye: 4, sekil: "uzun", renk: "#f5d33b" },
  biber: { id: "biber", ad: "Biber", adEn: "Pepper", ikon: "🫑", tohumFiyat: 7, satis: 9, buyume: 8, yeniden: 4, seviye: 4, sekil: "cali", renk: "#3fb24a" },
  brokoli: { id: "brokoli", ad: "Brokoli", adEn: "Broccoli", ikon: "🥦", tohumFiyat: 13, satis: 29, buyume: 10, seviye: 5, sekil: "bas", renk: "#2f8f3a" },
  karpuz: { id: "karpuz", ad: "Karpuz", adEn: "Watermelon", ikon: "🍉", tohumFiyat: 19, satis: 55, buyume: 12, seviye: 6, sekil: "blok", renk: "#3e9a45" },
  // Mevsim tohumları: yalnız kendi mevsiminde satılır, daha kârlı.
  salatalik: { id: "salatalik", ad: "Salatalık", adEn: "Cucumber", ikon: "🥒", tohumFiyat: 6, satis: 10, buyume: 6, yeniden: 4, seviye: 3, sekil: "cali", renk: "#3e8e41", mevsim: 0 },
  pirinc: { id: "pirinc", ad: "Pirinç", adEn: "Rice", ikon: "🍚", tohumFiyat: 5, satis: 13, buyume: 8, seviye: 4, sekil: "ot", renk: "#f2eedc", mevsim: 0 },
  uzum: { id: "uzum", ad: "Üzüm", adEn: "Grapes", ikon: "🍇", tohumFiyat: 13, satis: 14, buyume: 10, yeniden: 4, seviye: 5, sekil: "cali", renk: "#8e44ad", mevsim: 1 },
  ananas: { id: "ananas", ad: "Ananas", adEn: "Pineapple", ikon: "🍍", tohumFiyat: 17, satis: 46, buyume: 10, seviye: 6, sekil: "bas", renk: "#f5b82e", mevsim: 1 },
  mantar: { id: "mantar", ad: "Mantar", adEn: "Mushroom", ikon: "🍄", tohumFiyat: 8, satis: 17, buyume: 6, yeniden: 6, seviye: 4, sekil: "mantar", renk: "#d9442b", mevsim: 2 },
  balkabagi: { id: "balkabagi", ad: "Balkabağı", adEn: "Pumpkin", ikon: "🎃", tohumFiyat: 21, satis: 67, buyume: 12, seviye: 7, sekil: "blok", renk: "#f39c12", mevsim: 2 },
  sarimsak: { id: "sarimsak", ad: "Sarımsak", adEn: "Garlic", ikon: "🧄", tohumFiyat: 6, satis: 15, buyume: 6, seviye: 5, sekil: "kok", renk: "#efe6d0", mevsim: 3 },
  lahana: { id: "lahana", ad: "Lahana", adEn: "Cabbage", ikon: "🥬", tohumFiyat: 11, satis: 25, buyume: 8, seviye: 6, sekil: "bas", renk: "#6abf4b", mevsim: 3 },
};
export const EKIN_SIRASI: EkinId[] = [
  "havuc", "patates", "cilek", "sogan", "bugday", "domates", "misir", "biber", "brokoli", "karpuz",
  "salatalik", "pirinc", "uzum", "ananas", "mantar", "balkabagi", "sarimsak", "lahana",
];
export const mevsimTohumuMu = (e: EkinId) => EKINLER[e].mevsim !== undefined;
/**
 * ⚠️ YENİDEN VEREN EKİN SONSUZA DEK KALMAZ: en çok bu kadar hasat verir, sonra
 * toprak boşalır. Sınırsız olsaydı çilek/domatesle dolan tarlada yeni tohuma yer
 * kalmıyordu — ekini sökmenin bir yolu yok ve "bir mevsim tohumu ek" görevi
 * KİLİTLENİYORDU (benzetimde 400 gün takıldı).
 */
export const YENIDEN_AZAMI = 4;

// ---- meyve ağaçları ------------------------------------------------------
export type MeyveId = "portakal" | "armut" | "kiraz" | "limon" | "muz";
export const MEYVELER: Record<MeyveId, { ad: string; adEn: string; ikon: string; fidan: number; satis: number; seviye: number; renk: string }> = {
  portakal: { ad: "Portakal", adEn: "Orange", ikon: "🍊", fidan: 120, satis: 11, seviye: 6, renk: "#ff9f1a" },
  armut: { ad: "Armut", adEn: "Pear", ikon: "🍐", fidan: 120, satis: 11, seviye: 6, renk: "#c5d94a" },
  kiraz: { ad: "Kiraz", adEn: "Cherry", ikon: "🍒", fidan: 150, satis: 13, seviye: 7, renk: "#c4152b" },
  limon: { ad: "Limon", adEn: "Lemon", ikon: "🍋", fidan: 150, satis: 13, seviye: 8, renk: "#ffe14d" },
  muz: { ad: "Muz", adEn: "Banana", ikon: "🍌", fidan: 200, satis: 17, seviye: 9, renk: "#ffd23f" },
};
export const MEYVE_SIRASI: MeyveId[] = ["portakal", "armut", "kiraz", "limon", "muz"];
/**
 * Fidan kaç gecede ağaç olur, sonra kaç günde bir meyve verir.
 * ⚠️ 24 = EN UZUN EKİNİN (karpuz, balkabağı: 12; 22 Kasım 2026 büyümeler ikiye katlandı) İKİ KATI (kullanıcı, Kasım 2026: *"ağaçların büyümesi
 * zaman alsın — normal bitkiler 7 günde büyüyorsa ağaç 14 günde"*). Eskiden 6'ydı, yani bir ağaç en
 * uzun ekinle aynı sürede büyüyordu. Fidan her gece biraz büyür (`bahceBuyume`) — çocuk bekler ama
 * beklediğini GÖRÜR.
 */
export const AGAC_BUYUME = 24;
export const AGAC_MEYVE_ARALIK = 3;
export const AGAC_MEYVE_ADET = 3;

// ---- yemekler ------------------------------------------------------------
export type YemekId =
  | "meyveSuyu" | "ekmek" | "corba" | "peynir" | "salata" | "pasta" | "dondurma"
  | "pizza" | "krep" | "turta" | "limonata" | "meyveSalatasi"
  // Mutfak v2 (Paket D): özgün, çocuğun tanıdığı yemekler.
  | "kizartma" | "patlamis" | "kurabiye" | "guvec" | "misirEkmegi" | "muhallebi" | "meyveliSut" | "sandvic";

export type UrunId = EkinId | MeyveId | YemekId | "elma" | "yumurta" | "sut" | "yun" | "bal" | "saman";

export interface YemekTanimi { ad: string; adEn: string; ikon: string; fiyat: number; seviye: number; malzeme: Partial<Record<UrunId, number>> }
export const YEMEKLER: Record<YemekId, YemekTanimi> = {
  meyveSuyu: { ad: "Elma suyu", adEn: "Apple juice", ikon: "🧃", fiyat: 24, seviye: 3, malzeme: { elma: 3 } },
  ekmek: { ad: "Ekmek", adEn: "Bread", ikon: "🍞", fiyat: 27, seviye: 3, malzeme: { bugday: 3 } },
  corba: { ad: "Sebze çorbası", adEn: "Vegetable soup", ikon: "🍲", fiyat: 54, seviye: 4, malzeme: { havuc: 1, patates: 1, sogan: 1 } },
  peynir: { ad: "Peynir", adEn: "Cheese", ikon: "🧀", fiyat: 60, seviye: 5, malzeme: { sut: 2 } },
  salata: { ad: "Salata", adEn: "Salad", ikon: "🥗", fiyat: 60, seviye: 5, malzeme: { salatalik: 1, domates: 1, sogan: 1 } },
  pasta: { ad: "Çilekli pasta", adEn: "Strawberry cake", ikon: "🍰", fiyat: 72, seviye: 7, malzeme: { bugday: 1, yumurta: 1, sut: 1, cilek: 1 } },
  dondurma: { ad: "Dondurma", adEn: "Ice cream", ikon: "🍦", fiyat: 108, seviye: 8, malzeme: { sut: 1, kiraz: 1, bal: 1 } },
  pizza: { ad: "Pizza", adEn: "Pizza", ikon: "🍕", fiyat: 156, seviye: 9, malzeme: { ekmek: 1, domates: 1, peynir: 1 } },
  krep: { ad: "Ballı krep", adEn: "Honey pancakes", ikon: "🥞", fiyat: 120, seviye: 10, malzeme: { bugday: 1, yumurta: 1, sut: 1, bal: 1 } },
  turta: { ad: "Balkabağı turtası", adEn: "Pumpkin pie", ikon: "🥧", fiyat: 156, seviye: 10, malzeme: { balkabagi: 1, bugday: 1, yumurta: 1 } },
  limonata: { ad: "Limonata", adEn: "Lemonade", ikon: "🍹", fiyat: 90, seviye: 11, malzeme: { limon: 2, bal: 1 } },
  meyveSalatasi: { ad: "Meyve salatası", adEn: "Fruit salad", ikon: "🍨", fiyat: 84, seviye: 12, malzeme: { muz: 1, uzum: 1, cilek: 1 } },
  kizartma: { ad: "Patates kızartması", adEn: "French fries", ikon: "🍟", fiyat: 36, seviye: 4, malzeme: { patates: 2 } },
  patlamis: { ad: "Patlamış mısır", adEn: "Popcorn", ikon: "🍿", fiyat: 36, seviye: 4, malzeme: { misir: 2 } },
  kurabiye: { ad: "Elmalı kurabiye", adEn: "Apple cookie", ikon: "🍪", fiyat: 54, seviye: 5, malzeme: { bugday: 1, elma: 2 } },
  guvec: { ad: "Sebze güveci", adEn: "Vegetable stew", ikon: "🥘", fiyat: 66, seviye: 6, malzeme: { patates: 1, domates: 1, havuc: 1 } },
  misirEkmegi: { ad: "Mısır ekmeği", adEn: "Corn bread", ikon: "🫓", fiyat: 60, seviye: 6, malzeme: { misir: 2, yumurta: 1 } },
  muhallebi: { ad: "Muhallebi", adEn: "Milk pudding", ikon: "🍮", fiyat: 72, seviye: 7, malzeme: { sut: 1, yumurta: 1, pirinc: 1 } },
  meyveliSut: { ad: "Meyveli süt", adEn: "Fruit milkshake", ikon: "🥤", fiyat: 96, seviye: 9, malzeme: { cilek: 1, muz: 1, sut: 1 } },
  sandvic: { ad: "Sandviç", adEn: "Sandwich", ikon: "🥪", fiyat: 132, seviye: 9, malzeme: { ekmek: 1, peynir: 1, domates: 1 } },
};
export const YEMEK_SIRASI = Object.keys(YEMEKLER) as YemekId[];

export const URUNLER: Record<UrunId, { ad: string; adEn: string; ikon: string; fiyat: number }> = {
  ...Object.fromEntries(EKIN_SIRASI.map((e) => [e, { ad: EKINLER[e].ad, adEn: EKINLER[e].adEn, ikon: EKINLER[e].ikon, fiyat: EKINLER[e].satis }])),
  ...Object.fromEntries(MEYVE_SIRASI.map((m) => [m, { ad: MEYVELER[m].ad, adEn: MEYVELER[m].adEn, ikon: MEYVELER[m].ikon, fiyat: MEYVELER[m].satis }])),
  ...Object.fromEntries(YEMEK_SIRASI.map((y) => [y, { ad: YEMEKLER[y].ad, adEn: YEMEKLER[y].adEn, ikon: YEMEKLER[y].ikon, fiyat: YEMEKLER[y].fiyat }])),
  elma: { ad: "Elma", adEn: "Apple", ikon: "🍎", fiyat: 5 },
  yumurta: { ad: "Yumurta", adEn: "Egg", ikon: "🥚", fiyat: 9 },
  sut: { ad: "Süt", adEn: "Milk", ikon: "🥛", fiyat: 18 },
  yun: { ad: "Yün", adEn: "Wool", ikon: "🧶", fiyat: 20 },
  bal: { ad: "Bal", adEn: "Honey", ikon: "🍯", fiyat: 30 },
  // 🌾 Çalı kesilince sepete saman gelir (kullanıcı, 9 Aralık 2026: "çalıdan kütük olmaz… saman falan olsun"). Manav alır.
  // ⚠️ İkon 🍃: 🌾 Buğday'ın. Saman YENMEZ, defterde keşif açmaz, şenlik siparişi olmaz.
  saman: { ad: "Saman", adEn: "Hay", ikon: "🍃", fiyat: 2 },
} as Record<UrunId, { ad: string; adEn: string; ikon: string; fiyat: number }>;
export const yemekMi = (u: string): u is YemekId => u in YEMEKLER;

/** Altın (parıltılı) ürün kaç kat değerli. */
export const ALTIN_KAT = 3;
/** Sepet anahtarı: "havuc" normal, "havuc*" altın. */
export const altinAnahtar = (u: UrunId) => `${u}*`;
export function anahtarCoz(a: string): { urun: UrunId; altin: boolean } {
  const altin = a.endsWith("*");
  return { urun: (altin ? a.slice(0, -1) : a) as UrunId, altin };
}
export const anahtarFiyati = (a: string) => {
  const { urun, altin } = anahtarCoz(a);
  return (URUNLER[urun]?.fiyat ?? 0) * (altin ? ALTIN_KAT : 1);
};

// ---- su canlıları (yakala · tanı · bırak) ---------------------------------
// ⚠️ ÇOCUK UYGULAMASI: canlı SEPETE girmez, satılmaz — çocuk yakalar, defterine
// yazar, adını İngilizce duyar ve SUYA BIRAKIR; ödül "keşif ödülü" altınıdır.
export type CanliId = "balik" | "kaplumbaga" | "yengec" | "ahtapot" | "denizanasi" | "fok" | "kopekbaligi" | "yunus" | "balina";
export interface CanliTanimi {
  ad: string; adEn: string; ikon: string; odul: number; yer: "gol" | "deniz" | "ikisi";
  agirlik: number; seviye: number; mevsim?: Mevsim; gece?: boolean; yagmur?: boolean;
  /** Mini oyunda ne kadar kıpır kıpır (1 sakin … 5 çok hareketli). */
  zorluk: 1 | 2 | 3 | 4 | 5;
}
export const CANLILAR: Record<CanliId, CanliTanimi> = {
  balik: { ad: "Balık", adEn: "Fish", ikon: "🐟", odul: 15, yer: "ikisi", agirlik: 10, seviye: 1, zorluk: 1 },
  kaplumbaga: { ad: "Kaplumbağa", adEn: "Turtle", ikon: "🐢", odul: 60, yer: "gol", agirlik: 2, seviye: 1, mevsim: 1, zorluk: 1 },
  yengec: { ad: "Yengeç", adEn: "Crab", ikon: "🦀", odul: 25, yer: "deniz", agirlik: 6, seviye: 1, yagmur: true, zorluk: 2 },
  ahtapot: { ad: "Ahtapot", adEn: "Octopus", ikon: "🐙", odul: 45, yer: "deniz", agirlik: 3, seviye: 4, zorluk: 3 },
  denizanasi: { ad: "Denizanası", adEn: "Jellyfish", ikon: "🪼", odul: 40, yer: "deniz", agirlik: 3, seviye: 4, gece: true, zorluk: 2 },
  fok: { ad: "Fok", adEn: "Seal", ikon: "🦭", odul: 90, yer: "deniz", agirlik: 2, seviye: 6, mevsim: 3, zorluk: 3 },
  kopekbaligi: { ad: "Köpekbalığı", adEn: "Shark", ikon: "🦈", odul: 120, yer: "deniz", agirlik: 1, seviye: 8, zorluk: 4 },
  yunus: { ad: "Yunus", adEn: "Dolphin", ikon: "🐬", odul: 150, yer: "deniz", agirlik: 1, seviye: 10, zorluk: 4 },
  balina: { ad: "Balina", adEn: "Whale", ikon: "🐋", odul: 300, yer: "deniz", agirlik: 0.5, seviye: 12, mevsim: 1, zorluk: 5 },
};
export const CANLI_SIRASI = Object.keys(CANLILAR) as CanliId[];

// ---- hayvanlar -----------------------------------------------------------
export type HayvanTuru = "tavuk" | "inek" | "koyun";
export const HAYVANLAR: Record<HayvanTuru, { ad: string; adEn: string; ikon: string; fiyat: number; seviye: number; urun: UrunId; azami: number }> = {
  tavuk: { ad: "Tavuk", adEn: "Chicken", ikon: "🐔", fiyat: 80, seviye: 2, urun: "yumurta", azami: 4 },
  inek: { ad: "İnek", adEn: "Cow", ikon: "🐄", fiyat: 200, seviye: 4, urun: "sut", azami: 3 },
  koyun: { ad: "Koyun", adEn: "Sheep", ikon: "🐑", fiyat: 250, seviye: 5, urun: "yun", azami: 3 },
};
export type EvcilTuru = "kedi" | "kopek";
export const EVCILLER: Record<EvcilTuru, { ad: string; adEn: string; ikon: string; isim: string }> = {
  kedi: { ad: "Kedi", adEn: "Cat", ikon: "🐈", isim: "Minnoş" },
  kopek: { ad: "Köpek", adEn: "Dog", ikon: "🐕", isim: "Paşa" },
};
export const EVCIL_SEVIYE = 3;

/**
 * OLTALAR: balık mini oyununda yakalama bölgesinin BOYU (kanalın oranı) —
 * Stardew Valley'deki gibi daha iyi olta = daha geniş bölge = daha kolay.
 */
export const OLTALAR: Record<1 | 2 | 3 | 4, { ad: string; adEn: string; ikon: string; bolge: number; fiyat: number; seviye: number }> = {
  1: { ad: "Bambu olta", adEn: "Bamboo rod", ikon: "🎋", bolge: 0.28, fiyat: 0, seviye: 1 },
  2: { ad: "Güçlü olta", adEn: "Strong rod", ikon: "🎣", bolge: 0.35, fiyat: 120, seviye: 3 },
  3: { ad: "Altın olta", adEn: "Golden rod", ikon: "🪝", bolge: 0.43, fiyat: 400, seviye: 6 },
  4: { ad: "Usta oltası", adEn: "Master rod", ikon: "🌟", bolge: 0.5, fiyat: 1000, seviye: 10 },
};

/** Ev süsleri: evin içinde görünür; akvaryum yakalanan canlıları gösterir. */
export type DekorId = "saksi" | "ayicik" | "tablo" | "akvaryum" | "koltuk" | "piyano";
export const DEKORLAR: Record<DekorId, { ad: string; adEn: string; ikon: string; fiyat: number; seviye: number }> = {
  saksi: { ad: "Saksı çiçeği", adEn: "Potted flower", ikon: "🪴", fiyat: 50, seviye: 2 },
  ayicik: { ad: "Oyuncak ayı", adEn: "Teddy bear", ikon: "🧸", fiyat: 80, seviye: 3 },
  tablo: { ad: "Çiftlik tablosu", adEn: "Farm painting", ikon: "🖼️", fiyat: 120, seviye: 4 },
  akvaryum: { ad: "Akvaryum (yakaladıkların yüzer)", adEn: "Fish tank (your catches swim in it)", ikon: "🐠", fiyat: 250, seviye: 5 },
  koltuk: { ad: "Rahat koltuk", adEn: "Comfy armchair", ikon: "🛋️", fiyat: 200, seviye: 6 },
  piyano: { ad: "Piyano (çalar!)", adEn: "Piano (it plays!)", ikon: "🎹", fiyat: 400, seviye: 8 },
};
export const DEKOR_SIRASI = Object.keys(DEKORLAR) as DekorId[];
export const dekorSayisi = (d: CiftlikDurum) => DEKOR_SIRASI.filter((k) => d.dekor[k]).length;

/** Evin hediye kutusu: günde bir — eve girmenin her gün bir sebebi olsun. */
export const hediyeVarMi = (d: CiftlikDurum) => d.hediyeGunu !== d.gun;
export function hediyeAc(d: CiftlikDurum, rng: () => number = Math.random): { altin: number; tohum: EkinId; adet: number } | null {
  if (!hediyeVarMi(d)) return null;
  d.hediyeGunu = d.gun;
  const sev = seviyeOf(d.xp);
  const mev = mevsimOf(d.gun);
  const aday = EKIN_SIRASI.filter((e) => EKINLER[e].seviye <= sev && (EKINLER[e].mevsim === undefined || EKINLER[e].mevsim === mev));
  const tohum = aday[Math.floor(rng() * aday.length)] ?? "havuc";
  const altin = 10 + Math.floor(rng() * 4) * 5 + sev * 2;
  d.tohum[tohum] = (d.tohum[tohum] ?? 0) + 2;
  kazan(d, altin);
  say(d, "hediye");
  return { altin, tohum, adet: 2 };
}

// ---- şenlik ----------------------------------------------------------------
/** Şenlik avında adaya saklanan şey (mevsime göre). */
export const SENLIK_AV: Record<Mevsim, { ikon: string; ad: string; adEn: string }> = {
  0: { ikon: "🌸", ad: "çiçek", adEn: "flower" },
  1: { ikon: "🐚", ad: "deniz kabuğu", adEn: "seashell" },
  2: { ikon: "🍁", ad: "yaprak", adEn: "leaf" },
  3: { ikon: "❄️", ad: "kar tanesi", adEn: "snowflake" },
};
export const SENLIK_AV_SAYI = 8;
export const SENLIK_AV_ODUL = 120;
/**
 * Şenliğe katılım GÜNDE BİR sayılır (sipariş de av da aynı şenlik): "3 şenliğe
 * katıl" görevi aynı günün iki etkinliğiyle iki kez ilerlemesin.
 */
function senlikKatil(d: CiftlikDurum) {
  if (d.senlikYapildi) return;
  d.senlikYapildi = true;
  say(d, "senlik");
}
/** Bugünün avı (şenlik günü değilse null). Yeni gün gelince sıfırlanır. */
export function senlikAvi(d: CiftlikDurum): { gun: number; bulunan: number[] } | null {
  if (!senlikMi(d.gun)) return null;
  if (!d.senlikAv || d.senlikAv.gun !== d.gun) d.senlikAv = { gun: d.gun, bulunan: [] };
  return d.senlikAv;
}
/** Saklı şeyi bul. Hepsi bulununca ödül döner. */
export function senlikAvBul(d: CiftlikDurum, i: number): { bitti: boolean; odul: number } | null {
  const av = senlikAvi(d);
  if (!av || i < 0 || i >= SENLIK_AV_SAYI || av.bulunan.includes(i)) return null;
  av.bulunan.push(i);
  xpEkle(d, 2);
  if (av.bulunan.length < SENLIK_AV_SAYI) return { bitti: false, odul: 0 };
  kazan(d, SENLIK_AV_ODUL);
  xpEkle(d, 25);
  say(d, "senlikAv");
  senlikKatil(d);
  return { bitti: true, odul: SENLIK_AV_ODUL };
}
// ---- günün keşifleri (kullanıcı: "yapacak bir şey olmadığından sürekli uyuyorum") ----
/**
 * Her sabah adanın dört bir yanında mevsimin şeyleri belirir (çiçek, mantar,
 * kabuk, yaprak, kestane, kar tanesi) ve bir ✖ HAZİNE noktası. Amaç: çocuk
 * tarlayı bitirince hemen yatmasın, adayı DOLAŞSIN (Animal Crossing'in günlük
 * kabuk/fosil turu, Stardew'in toplayıcılığı — türün ortak mekaniği).
 * Yerler şenlik avıyla aynı kurallardan (yürünerek ulaşılır, kameradan görünür,
 * tarlada değil) ama BAŞKA tohumla. Şenlik günü keşif yok — o gün av var.
 * ⚠️ CEZA YOK: toplanmayan keşif yarına devretmez ama hiçbir şey kaybettirmez.
 */
export type KesifTur = "cicek" | "mantar" | "kabuk" | "yaprak" | "kar" | "kestane";
export const KESIFLER: Record<KesifTur, { ikon: string; ad: string; adEn: string; altin: number; urun?: UrunId }> = {
  cicek: { ikon: "🌼", ad: "Kır çiçeği", adEn: "Wildflower", altin: 6 },
  mantar: { ikon: "🍄", ad: "Yabani mantar", adEn: "Wild mushroom", altin: 0, urun: "mantar" as UrunId },
  kabuk: { ikon: "🐚", ad: "Deniz kabuğu", adEn: "Seashell", altin: 9 },
  yaprak: { ikon: "🍁", ad: "Renkli yaprak", adEn: "Colorful leaf", altin: 6 },
  kar: { ikon: "❄️", ad: "Kar tanesi", adEn: "Snowflake", altin: 6 },
  kestane: { ikon: "🌰", ad: "Kestane", adEn: "Chestnut", altin: 8 },
};
export const MEVSIM_KESIF: Record<Mevsim, KesifTur[]> = {
  0: ["cicek", "mantar"], 1: ["cicek", "kabuk"], 2: ["yaprak", "mantar", "kestane"], 3: ["kar", "kestane"],
};
export const KESIF_SAYI = 6;
/** Hazine: ya 2 tohum ya altın (her zaman bir şey çıkar). */
export const HAZINE_ALTIN = 25;
export interface GunKesif { gun: number; bulunan: number[]; kazildi: boolean }
export const kesifTuru = (gun: number, i: number): KesifTur => {
  const l = MEVSIM_KESIF[mevsimOf(gun)];
  return l[(i * 7 + gun * 3) % l.length];
};
/** Bugünün keşifleri (şenlik günü null). Yeni gün gelince sıfırlanır. */
export function gununKesfi(d: CiftlikDurum): GunKesif | null {
  if (senlikMi(d.gun)) return null;
  if (!d.kesif || d.kesif.gun !== d.gun) d.kesif = { gun: d.gun, bulunan: [], kazildi: false };
  return d.kesif;
}
/** i. keşfi topla: mantar sepete, ötekiler keşif altını. */
export function kesifTopla(d: CiftlikDurum, i: number): { tur: KesifTur; altin: number; urun: UrunId | null } | null {
  const k = gununKesfi(d);
  if (!k || i < 0 || i >= KESIF_SAYI || k.bulunan.includes(i)) return null;
  k.bulunan.push(i);
  const tur = kesifTuru(d.gun, i), t = KESIFLER[tur];
  if (t.urun) sepeteEkle(d, t.urun, 1); else kazan(d, t.altin);
  xpEkle(d, 1);
  say(d, "kesif");
  return { tur, altin: t.urun ? 0 : t.altin, urun: t.urun ?? null };
}
/** Uygun (mevsim + seviye) rastgele tohum. */
function uygunTohum(d: CiftlikDurum, rng: () => number): EkinId {
  const sev = seviyeOf(d.xp), mev = mevsimOf(d.gun);
  const aday = EKIN_SIRASI.filter((e) => EKINLER[e].seviye <= sev && (EKINLER[e].mevsim === undefined || EKINLER[e].mevsim === mev));
  return aday[Math.floor(rng() * aday.length)] ?? "havuc";
}
/** ✖ Hazineyi kaz (günde bir). */
export function hazineKaz(d: CiftlikDurum, rng: () => number = Math.random): { altin: number; tohum: EkinId | null; adet: number } | null {
  const k = gununKesfi(d);
  if (!k || k.kazildi) return null;
  k.kazildi = true;
  say(d, "kazi");
  xpEkle(d, 3);
  if (rng() < 0.5) {
    const e = uygunTohum(d, rng);
    d.tohum[e] = (d.tohum[e] ?? 0) + 2;
    return { altin: 0, tohum: e, adet: 2 };
  }
  const altin = HAZINE_ALTIN + 3 * seviyeOf(d.xp);
  kazan(d, altin);
  return { altin, tohum: null, adet: 0 };
}

// ---- günün 3 işi (kullanıcı: "beni oyalayacak şeyler lazım") ----------------
/**
 * Her sabah DEĞİŞEN üç küçük iş; üçü bitince hediye sandığı. İş, mutlak bir
 * sayacın günün başındaki değerinden ne kadar arttığıyla ölçülür (`bas`).
 * ⚠️ HER İŞ O GÜN YAPILABİLİR OLMAK ZORUNDA: hedef günün başında elde olandan
 * hesaplanır (olgun ekin kadar hasat, susuz kare kadar sulama…). "6 ürün
 * topla" diyip tarlada olgun ürün yoksa çocuk yapılamaz bir işe bakardı.
 */
export interface GunlukIs { id: string; ikon: string; metin: string; sayac: SayacId; hedef: number; bas: number }
export interface Gunluk { gun: number; isler: GunlukIs[]; odulVerildi: boolean }
/** `metinEn`: İngilizce şablon (kendi söz dizimi; `n === 1` tekil). */
interface GunlukSablon { id: string; ikon: string; metin: (n: number) => string; metinEn: (n: number) => string; sayac: SayacId; hedef: (d: CiftlikDurum) => number }
/** İngilizce çoğul: `n === 1` tekil. */
const cogulEn = (n: number, tekil: string, cogul = `${tekil}s`) => `${n} ${n === 1 ? tekil : cogul}`;
/** Sabahki tarlada koşulu tutan kare sayısı: serbest bölgenin her karesi + bölge dışında kalmış eski ekinler. */
function tarlaSay(d: CiftlikDurum, kosul: (e: KareEylemi | null) => boolean): number {
  let n = 0;
  for (const k of bolgeKareleri()) if (kosul(kareEylemi(d, k.x, k.z, null))) n++;
  for (const a of Object.keys(d.kareler)) {
    const [x, z] = a.split(",").map(Number);
    if (!serbestBolgedeMi(x, z) && kosul(kareEylemi(d, x, z, null))) n++;
  }
  return n;
}
const GUNLUK_SABLON: GunlukSablon[] = [
  { id: "kesif", ikon: "🔍", metin: (n) => `Adada ${n} keşif topla`, metinEn: (n) => `Collect ${cogulEn(n, "find")} on the island`, sayac: "kesif", hedef: (d) => (senlikMi(d.gun) ? 0 : 3) },
  { id: "kazi", ikon: "✖️", metin: () => "Hazineyi kaz", metinEn: () => "Dig up the treasure", sayac: "kazi", hedef: (d) => (senlikMi(d.gun) ? 0 : 1) },
  { id: "hasat", ikon: "🧺", metin: (n) => `${n} olgun ürün topla`, metinEn: (n) => `Pick ${cogulEn(n, "ripe crop")}`, sayac: "hasat", hedef: (d) => Math.min(6, tarlaSay(d, (e) => e === "hasat")) },
  { id: "sulama", ikon: "💧", metin: (n) => `${n} kare sula`, metinEn: (n) => `Water ${cogulEn(n, "square")}`, sayac: "sulama", hedef: (d) => Math.min(8, tarlaSay(d, (e) => e === "sula")) },
  { id: "capa", ikon: "⛏️", metin: (n) => `${n} kare çapala`, metinEn: (n) => `Hoe ${cogulEn(n, "square")}`, sayac: "capa", hedef: (d) => Math.min(4, tarlaSay(d, (e) => e === "capala")) },
  { id: "ekim", ikon: "🌱", metin: (n) => `${n} tohum ek`, metinEn: (n) => `Plant ${cogulEn(n, "seed")}`, sayac: "ekim", hedef: (d) => Math.min(4, Object.values(d.tohum).reduce((a, b) => a + (b ?? 0), 0)) },
  { id: "hayvan", ikon: "🥚", metin: (n) => `${n} hayvan ürünü topla`, metinEn: (n) => `Collect ${cogulEn(n, "thing")} from your animals`, sayac: "hayvanUrun", hedef: (d) => (dostMu(d, "pofu") ? 0 : Math.min(3, d.hayvanlar.filter((h) => h.urunHazir).length)) },
  { id: "elma", ikon: "🍎", metin: () => "Bir elma ağacını salla", metinEn: () => "Shake an apple tree", sayac: "elma", hedef: () => 1 },
  { id: "balik", ikon: "🎣", metin: () => "Bir su canlısı yakala", metinEn: () => "Catch a water animal", sayac: "balik", hedef: () => 1 },
  { id: "satis", ikon: "📦", metin: () => "Sandığa ürün koy", metinEn: () => "Put crops in the chest", sayac: "satis", hedef: () => 1 },
];
/**
 * 🌐 Günün işinin metni iki dilde. ⚠️ Kayıttaki `metin` Türkçe ve ÇÖZÜLMÜŞ yazılı (`d.gunluk[].metin`); kayıt
 * biçimi değişmesin diye İngilizcesi kayıttan değil `id` + `hedef`ten şablonla üretilir. Türkçesi kayıttaki
 * metnin AYNISI (Türkçe kipte hiçbir şey değişmez). Bilinmeyen iş kimliğinde (bozuk kayıt) İngilizcesi boş kalmaz:
 * Türkçeye düşer.
 */
export function gunlukMetni(i: Pick<GunlukIs, "id" | "metin" | "hedef">): IkiDil {
  const sb = GUNLUK_SABLON.find((s) => s.id === i.id);
  return { tr: i.metin, en: sb ? sb.metinEn(i.hedef) : i.metin };
}
/** Şablonların kimlikleri (bekçi her şablonu `gunlukMetni` ile dener). */
export const GUNLUK_IS_KIMLIKLERI: readonly string[] = GUNLUK_SABLON.map((s) => s.id);
/** Hedefi 2'den az olan sayılı iş seçilmez (çok kolay) — tek seferlik işler hariç. */
const TEK_SEFERLIK = new Set(["kazi", "elma", "balik", "satis"]);
const isUygun = (sb: GunlukSablon, n: number) => n >= 1 && (n >= 2 || TEK_SEFERLIK.has(sb.id));
export function gunlukKur(d: CiftlikDurum, rng: () => number = tohumluRastgele(0x9a11 + d.gun * 131)): Gunluk {
  const aday = GUNLUK_SABLON.map((sb) => ({ sb, n: sb.hedef(d) })).filter(({ sb, n }) => isUygun(sb, n));
  // Keşif varsa İLK iş odur (çocuğu adaya çıkarır); ötekiler karışık.
  const kesif = aday.find((a) => a.sb.id === "kesif");
  const kalan = aday.filter((a) => a !== kesif);
  for (let i = kalan.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [kalan[i], kalan[j]] = [kalan[j], kalan[i]]; }
  const sec = [...(kesif ? [kesif] : []), ...kalan].slice(0, 3);
  return {
    gun: d.gun, odulVerildi: false,
    isler: sec.map(({ sb, n }) => ({ id: sb.id, ikon: sb.ikon, metin: sb.metin(n), sayac: sb.sayac, hedef: n, bas: sayacAl(d, sb.sayac) })),
  };
}
/** Bugünün işleri (yoksa ya da eski günse kurar). */
export function gununIsleri(d: CiftlikDurum): Gunluk {
  if (!d.gunluk || d.gunluk.gun !== d.gun) d.gunluk = gunlukKur(d);
  return d.gunluk;
}
export const isIlerleme = (d: CiftlikDurum, i: GunlukIs) => Math.max(0, Math.min(i.hedef, sayacAl(d, i.sayac) - i.bas));
export const GUNLUK_ODUL_TABAN = 20;
/**
 * ⚠️ ÖDÜLLER İLERLEMEYİ HIZLANDIRMAMALI (kullanıcı aynı mesajda: *"oyun çok hızlı
 * ilerliyor"*). Keşif + hazine + sandık ilk ayarla (30+6·sv altın, 15 XP)
 * 65 görev 41-46 günden 35-40 güne indi — yeni iş gün DOLDURSUN, oyunu kısaltmasın.
 */
export const GUNLUK_ODUL_SEVIYE = 3;
/** Üç iş de bittiyse (ve ödül verilmediyse) hediye sandığını açar. */
export function gunlukKontrol(d: CiftlikDurum, rng: () => number = Math.random): { altin: number; tohum: EkinId; adet: number } | null {
  const g = gununIsleri(d);
  if (g.odulVerildi || !g.isler.length || g.isler.some((i) => isIlerleme(d, i) < i.hedef)) return null;
  g.odulVerildi = true;
  const altin = GUNLUK_ODUL_TABAN + GUNLUK_ODUL_SEVIYE * seviyeOf(d.xp);
  kazan(d, altin);
  const tohum = uygunTohum(d, rng);
  d.tohum[tohum] = (d.tohum[tohum] ?? 0) + 2;
  xpEkle(d, 6);
  say(d, "gunluk");
  return { altin, tohum, adet: 2 };
}

// ---- yapılar (kullanıcı: "tavuklar, inekler için yerler; samanları koyacak yer; yeni şeyler yapalım") ----
/**
 * Ağılın güneyindeki YAPI YERLERİNE kurulan yapılar (yerler `_ciftlikHarita`
 * → `YAPI_YERLERI`). Her yapı bir kez kurulur, istenen yere. ⚠️ CEZA YOK:
 * ambarda saman bitse de hayvan yine 1 ürün verir; saman yalnız ARTI'dır.
 */
export type YapiId = "kuyu" | "ambar" | "kulucka";
export const YAPILAR: Record<YapiId, { ad: string; adEn: string; ikon: string; fiyat: number; seviye: number; aciklama: string; aciklamaEn: string; bedel: Bedel }> = {
  kuyu: { ad: "Su kuyusu", adEn: "Water well", ikon: "💧", bedel: { tas: 20 }, fiyat: 150, seviye: 3, aciklama: "Kova burada da dolar", aciklamaEn: "Your bucket fills up here too" },
  ambar: { ad: "Saman ambarı", adEn: "Hay barn", ikon: "🌾", bedel: { odun: 40, tas: 20 }, fiyat: 250, seviye: 4, aciklama: "Buğdayı samana çevirir; sabah samanla doyan hayvan 2 ürün verir", aciklamaEn: "Turns wheat into hay. An animal that eats hay in the morning gives 2 things" },
  kulucka: { ad: "Civciv yuvası", adEn: "Chick nest", ikon: "🐣", bedel: { odun: 30 }, fiyat: 300, seviye: 5, aciklama: "Üç günde bir civciv çıkar (kümes doluysa komşuya gider, teşekkür altını gelir)", aciklamaEn: "A chick hatches every three days (if the coop is full, it goes to a neighbor and you get thank-you gold)" },
};
export const YAPI_SIRASI = Object.keys(YAPILAR) as YapiId[];
/** Ambar: bir buğday kaç saman; en çok kaç saman sığar. */
export const SAMAN_BUGDAY = 3;
export const SAMAN_AZAMI = 60;
export const KULUCKA_ARALIK = 3;
/**
 * ⚠️ KÜMES DOLUYSA CİVCİV YİNE ÇIKAR, komşu çiftliğe gider ve teşekkür altını gelir.
 * İlk sürümde dolu kümeste civciv hiç çıkmıyordu: tavuklarını dükkândan alıp kümesi
 * dolduran çocuğun "civciv çıksın" görevi SONSUZA DEK takılıyordu (benzetim, 12
 * tohumun 1'i). Ceza yok — yuva her zaman bir şey verir.
 */
export const CIVCIV_TESEKKUR = 40;

export const yapiVarMi = (d: CiftlikDurum, id: YapiId) => Object.values(d.yapilar).includes(id);
/** Yapı yerine yapı kur (yer boş, yapı daha önce kurulmamış, seviye ve para yetiyor). */
export function yapiKur(d: CiftlikDurum, yer: number, id: YapiId, yerSayisi = 3): boolean {
  const t = YAPILAR[id];
  if (yer < 0 || yer >= yerSayisi || d.yapilar[String(yer)] || yapiVarMi(d, id)) return false;
  if (seviyeOf(d.xp) < t.seviye || d.altin < t.fiyat || !bedelYeterMi(d, t.bedel)) return false;
  d.altin -= t.fiyat;
  bedelDus(d, t.bedel);
  d.yapilar[String(yer)] = id;
  say(d, "yapi");
  say(d, `yapi:${id}`);
  xpEkle(d, 12);
  return true;
}
/** Sepetteki buğdayı ambara koy (önce normal, sonra altın buğday). Konan buğday sayısı. */
export function samanKoy(d: CiftlikDurum): number {
  if (!yapiVarMi(d, "ambar")) return 0;
  // 🌾 Yel Değirmeni onarıldıysa hayvanlar samanı hiç yemez (`gunuBitir`): ambar dolu kalır ve "ambara 5 buğday koy"
  // görevi sonsuza dek takılırdı (benzetim, 22 Kasım 2026). Değirmen varken dolu ambara konan buğdayı değirmen öğütür:
  // buğday alınır, sayaç artar, saman tavanda kalır.
  const degirmen = d.onarim.includes("degirmen");
  let yer = degirmen ? Infinity : Math.floor((SAMAN_AZAMI - d.saman) / SAMAN_BUGDAY);
  let n = 0;
  for (const a of ["bugday", altinAnahtar("bugday")]) {
    while (yer > 0 && (d.sepet[a] ?? 0) > 0) {
      d.sepet[a]--; if (d.sepet[a] <= 0) delete d.sepet[a];
      d.saman = Math.min(SAMAN_AZAMI, d.saman + SAMAN_BUGDAY); yer--; n++;
    }
  }
  if (n) { say(d, "samanKoy", n); xpEkle(d, n); }
  return n;
}
/**
 * 🍃 Çalıdan gelen samanı (sepetteki "saman" ürünü) ambara koy: 1 saman = 1 saman, ambarda yer olduğu kadar.
 * Kullanıcı (9 Aralık 2026): *"Çalı saman da ambara niye konulmasın ki?"* Konan saman sayısını döndürür.
 * "Ambara 5 buğday koy" görevini İLERLETMEZ (o sayaç buğday sayar: `samanKoy`).
 */
export function caliSamaniKoy(d: CiftlikDurum): number {
  const n = Math.min(d.sepet.saman ?? 0, caliSamaniYeri(d));
  if (n <= 0) return 0;
  sepeteEkle(d, "saman", -n);
  d.saman += n;
  say(d, "caliSaman", n);
  xpEkle(d, 1);
  return n;
}
/** "Ambara 5 buğday koy" görevinin hedefi (görev listesindeki `samanKoy@5` ile aynı). */
const SAMAN_GOREV_BUGDAY = 5;
/**
 * Ambara şu an kaç çalı samanı sığar. İki koruma (denetçi, 9 Aralık 2026):
 *  · Yel Değirmeni onarıldıysa hayvanlar samanı hiç yemez: saman alınmaz (çocuk Manav'a satacağı samanı boşa vermesin).
 *  · "Ambara 5 buğday koy" görevi bitmediyse o buğdayların yeri AYRILIR; yoksa ambarı çalı samanıyla dolduran
 *    çocukta görev, hayvanlar yer açana dek "Ambar dolu" diye takılırdı (görevler sırayla gelir).
 */
export function caliSamaniYeri(d: CiftlikDurum): number {
  if (!yapiVarMi(d, "ambar") || d.onarim.includes("degirmen")) return 0;
  const ayrilan = Math.max(0, SAMAN_GOREV_BUGDAY - sayacAl(d, "samanKoy")) * SAMAN_BUGDAY;
  return Math.max(0, Math.floor(SAMAN_AZAMI - ayrilan - d.saman));
}
/** Evinin kademesine göre o türden en çok kaç hayvan: tavuk → kümes, inek → ahır, koyun → koyun ağılı (`HAYVAN_BINASI`). */
export function hayvanAzami(d: CiftlikDurum, tur: HayvanTuru): number {
  return HAYVANLAR[tur].azami * binaKademe(d, HAYVAN_BINASI[tur]);
}
/** Toplanınca kaç ürün verir (tok hayvan 2). */
export const hayvanUrunAdet = (h: Hayvan) => (h.tok ? 2 : 1);

export const AT_FIYAT = 500;
export const AT_SEVIYE = 7;

// ---- Pıtırcıklar ---------------------------------------------------------
export interface PitirTanimi {
  id: PitirId; ad: string; ikon: string; renk: string;
  /** Dost olunca ne yapar (kısa, simgeli). */
  yetenek: string;
  yetenekEn: string;
  /** Gelmesi için ne yapılmalı (görev ipucu). */
  sartMetni: string;
  sartMetniEn: string;
  sevdigi: UrunId;
  /** 6. kalpte açılan ikinci sevdiği ürün. */
  sevdigi2: UrunId;
  /** 4. kalpten sonra sabah bıraktığı hediye. */
  hediye: PitirHediye;
  /** 5. kalpte güçlenen yeteneğin kısa adı. */
  guclu: string;
  gucluEn: string;
}
/** Sabah hediyesi: ürün, mevsim tohumu ya da altın. */
export type PitirHediye = { tur: "urun"; urun: UrunId; adet: number } | { tur: "tohum"; adet: number } | { tur: "altin"; adet: number };
export const PITIRLER: Record<PitirId, PitirTanimi> = {
  damla: { id: "damla", ad: "Damla", ikon: "💧", renk: "#5ec8ff", yetenek: "Her sabah 8 ekini sular", yetenekEn: "Waters 8 crops every morning", sartMetni: "12 kez sula", sartMetniEn: "Water 12 times", sevdigi: "cilek", sevdigi2: "elma", hediye: { tur: "tohum", adet: 2 }, guclu: "10 ekini sular", gucluEn: "Waters 10 crops" },
  filiz: { id: "filiz", ad: "Filiz", ikon: "🌱", renk: "#8fdc6a", yetenek: "Ekinler bazen bir gün erken büyür", yetenekEn: "Crops sometimes grow a day early", sartMetni: "10 tohum ek", sartMetniEn: "Plant 10 seeds", sevdigi: "havuc", sevdigi2: "bugday", hediye: { tur: "tohum", adet: 2 }, guclu: "Ekinler daha sık erken büyür", gucluEn: "Crops grow early more often" },
  pofu: { id: "pofu", ad: "Pofu", ikon: "☁️", renk: "#fff3fb", yetenek: "Her sabah yumurta ve sütü toplar", yetenekEn: "Collects the eggs and milk every morning", sartMetni: "İlk hayvanını al", sartMetniEn: "Buy your first animal", sevdigi: "misir", sevdigi2: "yun", hediye: { tur: "urun", urun: "yumurta", adet: 2 }, guclu: "Hayvanlar bazen fazladan ürün verir", gucluEn: "Animals sometimes give an extra one" },
  piril: { id: "piril", ad: "Pırıl", ikon: "✨", renk: "#ffcf3f", yetenek: "Daha çok parıltılı ürün çıkar", yetenekEn: "More crops come out sparkly", sartMetni: "15 ürün topla", sartMetniEn: "Pick 15 crops", sevdigi: "domates", sevdigi2: "bal", hediye: { tur: "altin", adet: 20 }, guclu: "Parıltılı ürün daha da sık", gucluEn: "Sparkly crops even more often" },
  kipir: { id: "kipir", ad: "Kıpır", ikon: "🐠", renk: "#ff9a5c", yetenek: "Balık tutarken ısırık çabuk gelir", yetenekEn: "Fish bite fast when you fish", sartMetni: "6 su canlısı yakala", sartMetniEn: "Catch 6 water animals", sevdigi: "ekmek", sevdigi2: "elma", hediye: { tur: "altin", adet: 25 }, guclu: "Oltada yeşil bölge daha büyük", gucluEn: "The green zone on the rod is bigger" },
  vizviz: { id: "vizviz", ad: "Vızvız", ikon: "🐝", renk: "#ffd54a", yetenek: "Kovanlar her gün bal verir", yetenekEn: "Beehives give honey every day", sartMetni: "Bir arı kovanı kur", sartMetniEn: "Build a beehive", sevdigi: "uzum", sevdigi2: "cilek", hediye: { tur: "urun", urun: "bal", adet: 1 }, guclu: "Kovanlar 2 bal verir", gucluEn: "Beehives give 2 honey" },
  kartopu: { id: "kartopu", ad: "Kartopu", ikon: "⛄", renk: "#f2f8ff", yetenek: "Her sabah 2 tohum hediye eder", yetenekEn: "Gives you 2 seeds every morning", sartMetni: "Kışın ilk kardan adamını yap", sartMetniEn: "Make your first snowman in winter", sevdigi: "havuc", sevdigi2: "lahana", hediye: { tur: "tohum", adet: 3 }, guclu: "Her sabah 3 tohum getirir", gucluEn: "Brings 3 seeds every morning" },
  aycik: { id: "aycik", ad: "Ayçık", ikon: "🌕", renk: "#b9a6ff", yetenek: "Her sabah bir ekini olgunlaştırıp parlatır", yetenekEn: "Every morning makes one crop ripe and sparkly", sartMetni: "Gece 22'den sonra dışarıda kal", sartMetniEn: "Stay outside after 22:00 at night", sevdigi: "cilek", sevdigi2: "bal", hediye: { tur: "altin", adet: 20 }, guclu: "İki günde bir 2 ekini parlatır", gucluEn: "Every two days makes 2 crops sparkly" },
};
export const DOST_KALP = 3;
/**
 * DOSTLUK 10 KALBE KADAR SÜRER (kullanıcı: "yapacak bir şey yok, yat kalk").
 * Dost olunca ilişki bitmiyordu ama sonrası boştu. Artık her kalpte görünür bir
 * şey olur ve günde en çok KALP_GUNLUK kalp alınır — her gün geri gelme sebebi.
 * ⚠️ Günlük sınır YALNIZ dostluktan sonra: misafirden dosta giden ilk 3 kalp
 * eskisi gibi (oyunun ilk dakikalarını yavaşlatmasın).
 */
export const KALP_AZAMI = 10;
/** 💞 Dostluk sahnesi eşikleri (3: dost olma, 7: sır, 10: en iyi dost); sahneler `_ciftlikHikaye.ts`te. */
export const DOST_SAHNE_ESIKLERI = [3, 7, 10] as const;
/** Dostluk sahnesinin `gorulenSahne` kimliği. */
export const dostSahneKimligi = (id: PitirId, esik: (typeof DOST_SAHNE_ESIKLERI)[number]) => `dost:${id}:${esik}`;
export const KALP_GUNLUK = 2;
/** Dost sohbetinde doğru cevabın altını (7. kalpten sonra iki katı). */
export const DOST_ODUL = 5;
/** Kalp → o kalpte ne olur (Pıtırcık penceresinde kalp yolu olarak gösterilir). */
export const KALP_OLAYLARI: Record<number, { ikon: string; metin: string; metinEn: string }> = {
  3: { ikon: "🏡", metin: "Dost olur, evine taşınır", metinEn: "Becomes your friend and moves into its house" },
  4: { ikon: "🎁", metin: "Üç günde bir sabah hediye bırakır", metinEn: "Brings you a gift in the morning every three days" },
  5: { ikon: "⚡", metin: "Yeteneği güçlenir", metinEn: "Its skill gets stronger" },
  6: { ikon: "💝", metin: "İkinci sevdiği şeyi söyler", metinEn: "Tells you the second thing it loves" },
  7: { ikon: "🪙", metin: "Sohbet altını iki katı", metinEn: "Two times the gold when you talk" },
  8: { ikon: "🎶", metin: "Sana bir dans gösterir", metinEn: "Shows you a dance" },
  9: { ikon: "🎁", metin: "Her sabah hediye", metinEn: "A gift every morning" },
  10: { ikon: "🏆", metin: "En iyi dost!", metinEn: "Best friend!" },
};
export const EN_IYI_DOST_ODUL = 100;
/** Damla'nın her sabah suladığı ekin sayısı. */
export const DAMLA_SULAR = 8;
export const FILIZ_SANS = 0.35;
export const FILIZ_SANS_GUCLU = 0.45;
export const DAMLA_SULAR_GUCLU = 10;
export const POFU_EK_SANS = 0.2;
export const PARILTI_SANS = 0.3;
export const PIRIL_EK = 0.15;
export const YAGIS_SANS = 0.2;
/** Dükkândaki yükseltmelerin üst sınırları. */
export const FISKIYE_AZAMI = 16;

// ---- durum ---------------------------------------------------------------
/** Sayaçlar: bilinen adlar + "ek:<ekin>", "hasat:<ürün>", "yemek:<yemek>", "canli:<canlı>", "dost:<pıtırcık>". */
export type SayacId = string;

export interface Ekin {
  tur: EkinId; gun: number; parilti: boolean;
  /** Yeniden veren ekinde şimdiye dek kaç hasat alındı (bkz. YENIDEN_AZAMI). */
  hasat?: number;
}
export interface Kare { surulu: boolean; islak: boolean; ekin?: Ekin; fiskiye?: boolean }
export interface Hayvan {
  id: number; tur: HayvanTuru; urunHazir: boolean;
  /** Bu sabah ambardan saman yedi mi (tok hayvan 2 ürün verir). */
  tok?: boolean;
  /** En son sevildiği gün: bugünse üstündeki "sev beni" işareti görünmez. */
  sevGun?: number;
}
export interface Siparis {
  id: number; urun: UrunId; adet: number; odul: number; xp: number; senlik?: boolean;
  /** Pano v2: bu siparişi bir dost Pıtırcık verdi (teslim edince bir kalp). */
  pitir?: PitirId;
  /** Haftalık büyük sipariş: `sonGun`e kadar panoda kalır, üç kat ödül. */
  buyuk?: boolean; sonGun?: number;
}
export interface PitirDurum {
  durum: "yok" | "misafir" | "dost"; kalp: number; sonBesleme: number;
  /** Dostluk kalpleri (3'ten sonrası): hangi gün kaç kalp alındı (günlük sınır). */
  kalpGun?: number; kalpBugun?: number;
  /** Dost sohbetindeki sorudan en son kalp alınan gün (günde bir). */
  soruGun?: number;
}
export interface MeyveAgaci { tur: MeyveId; gun: number; hazir: boolean }
export interface Kovan { gun: number; hazir: boolean }

export interface CiftlikDurum {
  /** Kaydın BİÇİM sürümü (`KAYIT_SURUM`); yapı kökten değişince artar ve `GOCLER`e adım eklenir. */
  surum: number;
  gun: number;
  /** Günün ilerleyişi: 0 = 06:00, 1 = 24:00. */
  saat: number;
  altin: number;
  xp: number;
  tarlaSeviye: 1 | 2 | 3;
  kovaKapasite: number;
  kovaSu: number;
  kareler: Record<string, Kare>;
  tohum: Partial<Record<EkinId, number>>;
  sepet: Record<string, number>;
  hayvanlar: Hayvan[];
  pitir: Record<PitirId, PitirDurum>;
  sayac: Record<string, number>;
  /**
   * Tamamlanan görev SAYISI (gösterim ve eski kod için). ⚠️ İlerlemenin asıl kaydı
   * `gorevBitti`: liste ortasına yeni görev eklendiğinde indis kayıyordu (bkz. aktifGorev).
   */
  gorev: number;
  /** Biten görevlerin kimlikleri (`gorevKimligi`). */
  gorevBitti: string[];
  /** 📌 Çocuğun görev penceresinde seçtiği hedefin kimliği: görev sırası oradan sürer (bkz. `aktifGorevIndisi`, `gorevTakipEt`). */
  gorevTakip?: string;
  siparisler: Siparis[];
  /** Elma ağacı (anahtar "x,z") → son elma verdiği gün. */
  agacMeyve: Record<string, number>;
  hava: "gunes" | "yagmur" | "kar";
  /** 🦉 Baykuşun söylediği yarının havası (`yarinHavasi`; o gün gelince `gunuBitir` bunu kullanır). */
  havaTahmin?: { gun: number; hava: "gunes" | "yagmur" | "kar" };
  bugunKazanc: number;
  siparisNo: number;
  satinAlinan: Record<string, boolean>;
  // ---- 10 saatlik içerik (eski kayıtlarda yok → `kayitCoz` tamamlar) ----
  /** Alet kademeleri: kova 1 (20) · 2 (40) · 3 (60, üç kare); çapa 1 · 2 (üç kare). */
  aletler: { kova: 1 | 2 | 3 | 4; capa: 1 | 2 | 3; olta: 1 | 2 | 3 | 4; balta: 1 | 2 | 3 | 4 };
  /** Yerleştirilecek eşyalar: "fiskiye", "kovan", "fidan:<meyve>". */
  esya: Record<string, number>;
  /** Meyve bahçesi: yer indisi → ağaç. */
  bahce: Record<string, MeyveAgaci>;
  /** Kovan yerleri: yer indisi → kovan. */
  kovanlar: Record<string, Kovan>;
  /** 🌉 Doğu Adası köprüsü. 24 Kasım 2026'dan beri HEP `true` (köprü baştan sağlam; eski kayıt da açılışta `true` olur). */
  kopru: boolean;
  at: boolean;
  evcil: EvcilTuru | null;
  /** Koleksiyon defteri: anahtar → ilk bulunduğu gün. */
  defter: Record<string, number>;
  /** Bu gün gece 22'yi gördü mü (Ayçık). */
  geceGoruldu: boolean;
  /** Bu günün şenliğine katıldı mı (sipariş ya da av — sayaç günde bir). */
  senlikYapildi: boolean;
  // ---- ev, şenlik avı, oltalar (sonradan eklendi; eski kayıtlarda yok) ----
  /** Evin süsleri (dekor kimliği → var). */
  dekor: Record<string, boolean>;
  /** Evdeki hediye kutusunun en son açıldığı gün. */
  hediyeGunu: number;
  /** Şenlik avı: hangi günün avı, bulunan saklı şeylerin indisleri. */
  senlikAv: { gun: number; bulunan: number[] } | null;
  // ---- yapılar (sonradan eklendi) ----
  /** Yapı yeri indisi → kurulan yapı. */
  yapilar: Record<string, YapiId>;
  /**
   * 🪚 Yapının yeri (indis → sol üst köşe, 2×2; 24 Kasım 2026: Marangoz kurar, çocuk kuşbakışı yer seçer). Yazılmayan
   * indis eski sabit yerindedir (`YAPI_YERLERI`; eski kayıtlar, botlar).
   */
  yapiKonum?: Record<string, { x: number; z: number }>;
  /** Ambardaki saman. */
  saman: number;
  /**
   * Kümesin ve ahırın kademesi (0 = yok; yeni oyun böyle başlar). ⚠️ TÜRETİLİR: binalardan yazılır (`gelisimEsitle`,
   * `_ciftlikBina.ts`); görev, bölüm ve dükkân zinciri buna bakar. Elle yazma.
   */
  gelisim: { kumes: 0 | 1 | 2 | 3; ahir: 0 | 1 | 2 | 3 };
  /** 🏗️ Çiftlikteki binalar (kümes, ahır, koyun ağılı, at ahırı; türü başına en çok bir). `_ciftlikBina.ts`. */
  binalar: BinaKaydi[];
  /**
   * 🪙 Kümes, ahır ve at ahırının içine altınla alınan eşyalar ("kumes:fener" → var; `_ciftlikBinaIci.ts`). Sonradan eklendi:
   * eski kayıtta yoksa boş (`kayitTamamla`; alan eklemek sürüm artırmaz). Bina taşınınca ya da büyüyünce eşya kalır.
   */
  binaEsya: Record<string, boolean>;
  // ---- günün keşifleri ve işleri (sonradan eklendi) ----
  kesif: GunKesif | null;
  gunluk: Gunluk | null;
  // ---- Kristal Mağarası (Paket B) ----
  magara: MagaraDurum;
  /** Kristaller ve cevherler (satılmaz; Atölye'de harcanır). */
  maden: Partial<Record<MadenId, number>>;
  // ---- Hayvan oyunları (Paket C) ----
  coban: CobanDurum;
  // ---- Tarla/bahçe oyunları (Paket D) ----
  bahceOyun: BahceOyun;
  // ---- Şenlik oyunları (Paket E) ----
  senlikOyun: SenlikOyunDurum;
  // ---- Oyun modu (Paket F; veli seçer) ----
  oyunModu: OyunModu;
  // ---- Köy Sepetleri (Paket G) ----
  koySepet: KoySepetDurum;
  // ---- Fısıltı Ormanı (Paket H; günlük) ----
  orman: OrmanDurum;
  // ---- Gölge Mağarası + Ateşböceği Korusu (Paket I) ----
  golge: GolgeDurum;
  // ---- Etkinlik günü (Paket J; her mevsimin 4. günü) ----
  etkinlik: EtkinlikDurum;
  // ---- Taş Bahçesi (Paket L) ----
  bulmaca: BulmacaDurum;
  // ---- Mercan Koyu (Paket K) ----
  mercan: MercanDurum;
  // ---- Takvim olayları (Paket M + N) ----
  takvim: TakvimDurum;
  // ---- Enerji + yemek güçleri (dengeleme turu) ----
  enerji: EnerjiKayit;
  // ---- Koleksiyon salonu + diyar görevleri ----
  muze: MuzeDurum;
  /** Biten diyar görevleri (kimlik). */
  diyarBitti: string[];
  // ---- 🪵 odun, 🪨 taş, 🌟 kelime yıldızı (`_ciftlikKaynak.ts`) ----
  kaynak: KaynakDurum;
  /** 🗿 Onarılan anıtlar (`_ciftlikOnarim.ts` → `OnarimId`). */
  onarim: string[];
  /** 🔥 Madenci'nin eritme ocağındaki parti (`_ciftlikKulce.ts`). */
  ocak: OcakDurum | null;
  /** 🔨 Süren anıt onarımı: usta `bitis` gününün sabahına kadar çalışır (`_ciftlikOnarim.ts`). */
  insaat: { id: string; bitis: number } | null;
  /** 🏠 Ev kademesi: 1 kulübe · 2 rahat ev · 3 konak (dükkân → Ev; odun ve taşın büyük yutağı). */
  evKademe: 1 | 2 | 3;
  /** 🗺️ Ödülü verilmiş yolculuk bölümleri (`_ciftlikBolum.ts` → bölüm numarası). */
  bolumOdul: number[];
  /** 📜 Bulunan tarif sayfaları (yemek kimliği): seviyesi gelmeden pişirilebilen tarifler. */
  tarifler: string[];
  /** 🏘️ Köy gezisi: açılan saklı sandıklar ve bugün ziyaret edilen komşular (`_ciftlikKoy.ts` → `KoyGezi`). */
  koyGezi: { sandik: number[]; zGun: number; ziyaret: string[] };
  /** 📖 Görülen hikâye sahneleri (`_ciftlikHikaye.ts` → `SahneId`). */
  gorulenSahne: string[];
  /**
   * 💞 Dostluk sahnesi göçü yapıldı mı (20 Kasım 2026). Yoksa (eski kayıt) `kayitTamamla` o anda eşiğe VARMIŞ her
   * dost Pıtırcığın o ve altındaki eşik sahnelerini görüldü sayar: eski kayıtta geçmiş sahneler arka arkaya oynamasın.
   */
  dostSahneGoc: boolean;
  /** 🌿 Temizlenen İLK yabani kareler (`_ciftlikArazi.ts`; kalıcı küme, kare anahtarları). */
  arazi: string[];
  /** 🍃 Sonradan çıkan otlar: kare anahtarı → çıktığı gün (`otGece`). */
  ot: Record<string, number>;
  /** 🧹 Son `OT_BEKLEME_GUN` günde temizlenen kareler → temizlendiği gün (süresi dolan silinir; ot bekleme süresi). */
  temizGun: Record<string, number>;
  /**
   * 🪨 Çok büyük engeller (`_ciftlikDevEngel.ts`): kimlik → "var" (duruyor) · "isleniyor" (Marangoz'un işi sürüyor ya da
   * sırada; engel hâlâ durur) · "kalkti" (Marangoz kaldırdı) · "yok" (bu kayıtta
   * hiç çıkmadı: eski kayıtta yeri doluydu ya da bir yolu keserdi). Eksik kimliğe ilk açılışta bir kez karar verilir.
   */
  devEngel: Record<string, DevEngelDurum>;
  /**
   * 👷 Marangoz'un çok büyük engel işleri: kimlik → `{ bitisGun }` (o günün sabahı biter; bina `yapim` gibi). Anahtar sırası
   * iş sırasıdır (tek usta: bina yapımı önce, sonra ilk başlatılan engel). Alanı olmayan eski kayıtta iş yok.
   */
  devEngelIs: Record<string, DevEngelIs>;
}

/** Doğum günü hediyesi verildi mi (gün), tüccardan alınanlar, denizanası izlendi mi, derbi etiketleri. */
export interface TakvimDurum {
  dg: Partial<Record<PitirId, number>>;
  tuccar: { gun: number; alinan: number[] };
  dz: number;
  derbi: { gun: number; etiket: number; odul: boolean };
  /** ❄️ Kış hediyesi verilen son yıl (`yilOf`, 1'den başlar; −1 = hiç). */
  kis: number;
  /** O yılın gizli dostu — kış boyunca SABİT (liste değişince kaymasın). */
  kisKime?: { yil: number; id: PitirId };
  /** ⛄ Son kardan adamın yapıldığı gün (0 = hiç): kışın serbest kardan adamı günde bir kez. */
  kardan: number;
}
export const yeniTakvim = (): TakvimDurum => ({ dg: {}, tuccar: { gun: 0, alinan: [] }, dz: 0, derbi: { gun: 0, etiket: 0, odul: false }, kis: -1, kardan: 0 });
function takvimCoz(v: unknown): TakvimDurum {
  const t = yeniTakvim();
  if (!v || typeof v !== "object") return t;
  const o = v as Partial<TakvimDurum>;
  const sayi = (x: unknown) => Math.max(0, Math.floor(Number(x) || 0));
  if (o.dg && typeof o.dg === "object") for (const id of PITIR_IDLERI) { const g = (o.dg as Record<string, unknown>)[id]; if (g !== undefined) t.dg[id] = sayi(g); }
  if (o.tuccar && typeof o.tuccar === "object") {
    t.tuccar.gun = sayi(o.tuccar.gun);
    if (Array.isArray(o.tuccar.alinan)) t.tuccar.alinan = [...new Set(o.tuccar.alinan.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < TUCCAR_TEKLIF_SAYI))];
  }
  t.dz = sayi(o.dz);
  if (o.derbi && typeof o.derbi === "object") t.derbi = { gun: sayi(o.derbi.gun), etiket: Math.min(DERBI_HEDEF, sayi(o.derbi.etiket)), odul: o.derbi.odul === true };
  t.kis = Number.isInteger(o.kis) && (o.kis as number) >= 0 ? (o.kis as number) : -1;
  if (o.kisKime && PITIR_IDLERI.includes(o.kisKime.id) && Number.isInteger(o.kisKime.yil)) t.kisKime = { yil: o.kisKime.yil, id: o.kisKime.id };
  t.kardan = sayi(o.kardan);
  return t;
}

export const kareAnahtari = (x: number, z: number) => `${x},${z}`;

export function yeniDurum(): CiftlikDurum {
  return {
    surum: KAYIT_SURUM, gun: 1, saat: 0, altin: 30, xp: 0, tarlaSeviye: 1,
    kovaKapasite: 20, kovaSu: 20, kareler: {},
    tohum: { havuc: 6 }, sepet: {}, hayvanlar: [],
    pitir: Object.fromEntries(PITIR_IDLERI.map((p) => [p, { durum: "yok", kalp: 0, sonBesleme: 0 }])) as Record<PitirId, PitirDurum>,
    // İlk gün panoda tek, kolay bir sipariş (ilk hasadın hemen işe yaradığını görsün).
    sayac: {}, gorev: 0, gorevBitti: [], siparisler: [{ id: 1, urun: "havuc", adet: 3, odul: 63, xp: 8 }],
    agacMeyve: {}, hava: "gunes", bugunKazanc: 0, siparisNo: 1,
    satinAlinan: {},
    aletler: { kova: 1, capa: 1, olta: 1, balta: 1 }, esya: {}, bahce: {}, kovanlar: {}, kopru: true, at: false, evcil: null,
    defter: {}, geceGoruldu: false, senlikYapildi: false,
    dekor: {}, hediyeGunu: 0, senlikAv: null,
    yapilar: {}, yapiKonum: {}, saman: 0, gelisim: { kumes: 0, ahir: 0 }, binalar: [], binaEsya: {},
    kesif: null, gunluk: null,
    magara: yeniMagara(), maden: {}, coban: yeniCoban(), bahceOyun: yeniBahceOyun(), senlikOyun: yeniSenlikOyun(),
    oyunModu: "sakin", koySepet: yeniKoySepet(), orman: yeniOrman(), golge: yeniGolge(), etkinlik: yeniEtkinlik(), bulmaca: yeniBulmaca(), mercan: yeniMercan(), takvim: yeniTakvim(), enerji: yeniEnerji(), muze: yeniMuze(), diyarBitti: [],
    kaynak: yeniKaynak(), onarim: [], arazi: [], ot: {}, temizGun: {}, devEngel: yeniDevEngelKaydi(), devEngelIs: {}, gorulenSahne: [], dostSahneGoc: true, koyGezi: { sandik: [], zGun: 0, ziyaret: [] }, evKademe: 1, bolumOdul: [], tarifler: [], insaat: null, ocak: null,
  };
}

// ---- seviye --------------------------------------------------------------
// Eşikler, `seviyeOf`, `xpEkle`: `_ciftlikSeviye.ts` (dosyanın başındaki dışa aktarım).
/**
 * ⭐13-20: her seviye bir şey açar (`docs/ciftlik-ana-plan.md` §6.2 — eskiden ⭐12'den sonra hiçbir şey
 * açılmıyordu). Açılan şeyler Atölye'de (`ATOLYE.seviye`) ve Çiftçi'de (binaların 3. kademesi, `BINALAR`) durur; bu
 * tablo seviye atlayınca NE açıldığını söyler. Bekçi her satırın gerçek bir kilide bağlı olduğunu sınar.
 */
export const SEVIYE_ACILIM: Record<number, string> = {
  13: "🪓 Gümüş balta (Demirci) ve 🏡 konak (dükkân → Ev)",
  14: "🐔 Kümesin üçüncü katı: 12 tavuk ve ⛏️ kristal çapa (Demirci)",
  15: "🪓 Altın balta (Demirci)",
  16: "🐄 Ahırın üçüncü katı: 9 inek, 🐑 büyük ağıl: 9 koyun ve 🪣 kristal kova (Demirci)",
  17: "💎 Kristal kazma (Demirci)",
  18: "🧤 Hasat eldiveni (Demirci)",
  19: "🏅 Yıldız madalyonu (Demirci)",
  20: "👑 Usta Çiftçi oldun!",
};
/** `SEVIYE_ACILIM`'in İngilizcesi (aynı anahtarlar; bekçi eşitliği sınar). Demirci → Blacksmith, dükkân → shop. */
export const SEVIYE_ACILIM_EN: Record<number, string> = {
  13: "🪓 Silver axe (Blacksmith) and 🏡 mansion (shop → House)",
  14: "🐔 Third floor of the coop: 12 chickens and ⛏️ crystal hoe (Blacksmith)",
  15: "🪓 Golden axe (Blacksmith)",
  16: "🐄 Third floor of the barn: 9 cows, 🐑 big sheep pen: 9 sheep and 🪣 crystal bucket (Blacksmith)",
  17: "💎 Crystal pickaxe (Blacksmith)",
  18: "🧤 Harvest gloves (Blacksmith)",
  19: "🏅 Star medal (Blacksmith)",
  20: "👑 You are a Master Farmer!",
};
/** Seviye içi ilerleme 0..1 (son seviyede 1). */
export function seviyeIlerleme(xp: number): number {
  const s = seviyeOf(xp);
  if (s >= SEVIYE_XP.length) return 1;
  const a = SEVIYE_XP[s - 1], b = SEVIYE_XP[s];
  return Math.min(1, (xp - a) / (b - a));
}

const say = (d: CiftlikDurum, s: SayacId, n = 1) => { d.sayac[s] = (d.sayac[s] ?? 0) + n; };
export const sayacAl = (d: CiftlikDurum, s: SayacId) => d.sayac[s] ?? 0;
function kazan(d: CiftlikDurum, n: number) {
  d.altin += n;
  d.bugunKazanc += n;
  say(d, "kazanc", n);
}

// ---- koleksiyon defteri --------------------------------------------------
export type DefterGrubu = "urun" | "canli" | "yemek" | "dost";
export interface DefterSatiri { anahtar: string; ikon: string; ad: string; adEn: string; grup: DefterGrubu }
export const DEFTER: DefterSatiri[] = [
  ...EKIN_SIRASI.map((e) => ({ anahtar: `urun:${e}`, ikon: EKINLER[e].ikon, ad: EKINLER[e].ad, adEn: EKINLER[e].adEn, grup: "urun" as const })),
  { anahtar: "urun:elma", ikon: "🍎", ad: "Elma", adEn: "Apple", grup: "urun" },
  ...MEYVE_SIRASI.map((m) => ({ anahtar: `urun:${m}`, ikon: MEYVELER[m].ikon, ad: MEYVELER[m].ad, adEn: MEYVELER[m].adEn, grup: "urun" as const })),
  ...(["yumurta", "sut", "yun", "bal"] as const).map((u) => ({ anahtar: `urun:${u}`, ikon: URUNLER[u].ikon, ad: URUNLER[u].ad, adEn: URUNLER[u].adEn, grup: "urun" as const })),
  ...CANLI_SIRASI.map((c) => ({ anahtar: `canli:${c}`, ikon: CANLILAR[c].ikon, ad: CANLILAR[c].ad, adEn: CANLILAR[c].adEn, grup: "canli" as const })),
  ...YEMEK_SIRASI.map((y) => ({ anahtar: `yemek:${y}`, ikon: YEMEKLER[y].ikon, ad: YEMEKLER[y].ad, adEn: YEMEKLER[y].adEn, grup: "yemek" as const })),
  ...PITIR_IDLERI.map((p) => ({ anahtar: `dost:${p}`, ikon: PITIRLER[p].ikon, ad: PITIRLER[p].ad, adEn: PITIRLER[p].ad, grup: "dost" as const })),
  { anahtar: "dost:tavuk", ikon: "🐔", ad: "Tavuk", adEn: "Chicken", grup: "dost" },
  { anahtar: "dost:inek", ikon: "🐄", ad: "İnek", adEn: "Cow", grup: "dost" },
  { anahtar: "dost:koyun", ikon: "🐑", ad: "Koyun", adEn: "Sheep", grup: "dost" },
  { anahtar: "dost:at", ikon: "🐎", ad: "At", adEn: "Horse", grup: "dost" },
  { anahtar: "dost:evcil", ikon: "🐾", ad: "Evcil dost", adEn: "Pet", grup: "dost" },
];
export const DEFTER_TOPLAM = DEFTER.length;
const DEFTER_ANAHTARLARI = new Set(DEFTER.map((x) => x.anahtar));

/** Deftere yazar; YENİ ise true. */
export function kesfet(d: CiftlikDurum, anahtar: string): boolean {
  if (d.defter[anahtar] !== undefined) return false;
  d.defter[anahtar] = d.gun;
  // ⚠️ Yalnız DEFTER listesindeki kayıt "defter" sayılır: orman hayvanı gibi sonradan eklenen
  // kayıtlar sayacı şişirip "Defterin tamamını doldur" görevini defter dolmadan bitirirdi.
  if (DEFTER_ANAHTARLARI.has(anahtar)) say(d, "defter");
  if (anahtar.startsWith("canli:")) say(d, "canliTur");
  if (anahtar.startsWith("yemek:")) say(d, "yemekTur");
  xpEkle(d, 3);
  return true;
}

// ---- tarla ---------------------------------------------------------------
/*
 * 🌾 SERBEST TARLA (Kasım 2026, `docs/ciftlik-serbest-tarla-plan.md`). Kullanıcı: *"Tarla içinde ilk başta hiç tarla
 * olmasın."* Hazır dikdörtgen tarla, "kilitli kare", halka ile büyüme ve dükkândan alınan serbest yatak KALKTI: serbest
 * bölgenin (`serbestBolgedeMi`) her karesi, üstünde yabani bir şey yoksa (`_ciftlikArazi.ts`) çapayla sürülür.
 * `tarlaSeviye` eski kayıttan okunur ama oynanışı etkilemez.
 */
/** Kare tarlanın bir parçası mı (sürülü, ekili ya da fıskiyeli). */
export const tarlaKaresiMi = (d: CiftlikDurum, x: number, z: number) => { const k = d.kareler[kareAnahtari(x, z)]; return !!k && (k.surulu || !!k.ekin || !!k.fiskiye); };
/** Tarlanın kare sayısı (sürülü, ekili ya da fıskiyeli): "Tarlan N kare olsun" görevleri buna bakar. */
export function tarlaKareSayisi(d: CiftlikDurum): number {
  let n = 0;
  for (const k of Object.values(d.kareler)) if (k.surulu || k.ekin || k.fiskiye) n++;
  return n;
}
/**
 * 🔒 TARLA SINIRI (kullanıcı, 22 Kasım 2026: *"belli bir sınır olsun, çapayı geliştirdikçe o miktar artabilir"*). Tarla
 * (sürülü, ekili ya da fıskiyeli kare) çapanın kademesinden büyük olamaz: tahta 24 · altın 60 · kristal 120 (görevler
 * "Tarlan 24 / 60 kare olsun" bununla aynı). Sınırı aşmış eski kayıt karelerini KAYBETMEZ; yalnız yeni kare açamaz.
 * Yanlış yeri kapatmak: tohum tepsisindeki 🌿 Çimen tohumu boş toprağı çimene çevirir (`cimenEk`).
 */
export const TARLA_SINIRI: Record<1 | 2 | 3, number> = { 1: 24, 2: 60, 3: 120 };
export const tarlaSiniri = (d: CiftlikDurum) => TARLA_SINIRI[d.aletler.capa >= 3 ? 3 : d.aletler.capa >= 2 ? 2 : 1];
/**
 * Düğmedeki tarla sayısı ("18/24"), HER ZAMAN. Tur 64 sınır dolunca sayıyı gizlemişti; tur 65'te kullanıcı:
 * *"Tarla sayısı neden çıkmıyor? Çıksın, görelim."* Dolunca "24/24"; eski kayıtta sınır aşılmışsa gerçek sayı
 * ("50/24": serbest tarla göçüyle 8×6 = 48 kare + sınır kuralından önce sürülenler). Fazla kareler ekinleriyle kalır;
 * yalnız yeni kare açılmaz. Tarla doluyken basınca düğmedeki bu sayı sallanır.
 */
export function tarlaSayiYazisi(d: CiftlikDurum): string {
  return `${tarlaKareSayisi(d)}/${tarlaSiniri(d)}`;
}
/** Eski kaydın yatağı (göç) için: bir yatağın dükkân fiyatı (iade edilir). */
export const EK_TARLA_FIYAT = 40;

export function kareAl(d: CiftlikDurum, x: number, z: number): Kare {
  return d.kareler[kareAnahtari(x, z)] ?? { surulu: false, islak: false };
}
function kareYaz(d: CiftlikDurum, x: number, z: number, k: Kare) {
  d.kareler[kareAnahtari(x, z)] = k;
}

export const olgunMu = (e: Ekin) => e.gun >= EKINLER[e.tur].buyume;
/** Görünen evre: 0 tohum · 1 filiz · 2 genç · 3 olgun. */
export function ekinEvresi(e: Ekin): 0 | 1 | 2 | 3 {
  const b = EKINLER[e.tur].buyume;
  if (e.gun >= b) return 3;
  if (e.gun <= 0) return 0;
  return e.gun / b <= 0.5 ? 1 : 2;
}

export type KareEylemi = "capala" | "ek" | "sula" | "hasat" | "bekle" | "tohumYok" | "kovaBos" | "fiskiye" | "fiskiyeVar" | "tarlaDolu" | "cimen";

/**
 * Bir karede düğme ne yapar? Serbest bölgenin dışında ve üstünde yabani bir şey duran karede null (yabaniyi oyun
 * ayrıca temizletir: `_ciftlikArazi.ts`). `fiskiyeKoy`: elde fıskiye seçiliyse boş kareye fıskiye konur. `cimenKoy`: 🌿 Çimen
 * tohumu seçiliyse yalnız boş sürülü toprak "cimen" olur (öteki kareler null: yanlışlıkla çapalanmasın).
 */
export function kareEylemi(d: CiftlikDurum, x: number, z: number, secili: EkinId | null, fiskiyeKoy = false, cimenKoy = false): KareEylemi | null {
  if (!serbestBolgedeMi(x, z)) {
    // 🌿 Bölgenin dışında SÜRÜLMEZ ama orada zaten büyüyen ekin (eski kaydın tarla yatağı) sahipsiz kalmaz: sulanır ve
    // hasat edilir (kullanıcı: *"ağaçlık bölgede toprağı süremeyelim; mevcut olanlar hasat edilebilsin"*).
    const y = kareAl(d, x, z);
    if (!y.ekin) return null;
    if (olgunMu(y.ekin)) return "hasat";
    if (!y.islak) return d.kovaSu > 0 ? "sula" : "kovaBos";
    return "bekle";
  }
  // 🏗️ Binanın altı tarla olamaz (`_ciftlikBina.ts`).
  // 🪨 Çok büyük engelin altı da (yalnız Çiftçi kaldırır).
  if (yabaniVarMi(d, x, z) || binaKaresiMi(d, x, z) || devEngelVarMi(d, x, z)) return null;
  const k = kareAl(d, x, z);
  // 🐾 Binanın kapı önü hayvanların yeri: yeni sürülmez, fıskiye konmaz (eski kaydın orada kalan ekini hasat edilir).
  if (!k.surulu && !k.ekin && !k.fiskiye && binaOnKaresiMi(d, x, z)) return null;
  if (k.fiskiye) return "fiskiyeVar";
  if (cimenKoy) return k.surulu && !k.ekin ? "cimen" : null;
  if (fiskiyeKoy && !k.ekin && (d.esya.fiskiye ?? 0) > 0) return "fiskiye";
  if (!k.surulu) return tarlaKareSayisi(d) >= tarlaSiniri(d) ? "tarlaDolu" : "capala";
  if (k.ekin) {
    if (olgunMu(k.ekin)) return "hasat";
    if (!k.islak) return d.kovaSu > 0 ? "sula" : "kovaBos";
    return "bekle";
  }
  if (secili && (d.tohum[secili] ?? 0) > 0) return "ek";
  if (!k.islak) return d.kovaSu > 0 ? "sula" : "kovaBos";
  return "tohumYok";
}

export function capala(d: CiftlikDurum, x: number, z: number): boolean {
  if (kareEylemi(d, x, z, null) !== "capala") return false;
  // Yağışlı günde yeni sürülen toprak da ıslaktır.
  kareYaz(d, x, z, { surulu: true, islak: d.hava !== "gunes" });
  say(d, "capa");
  return true;
}

/** 🌿 Boş sürülü toprağı çimene çevirir (tarla sınırında bir yer açılır; ot oraya 10 gün çıkmaz). */
export function cimenEk(d: CiftlikDurum, x: number, z: number): boolean {
  if (kareEylemi(d, x, z, null, false, true) !== "cimen") return false;
  const a = kareAnahtari(x, z);
  delete d.kareler[a];
  d.temizGun[a] = d.gun;
  say(d, "cimen");
  return true;
}

export function ek(d: CiftlikDurum, x: number, z: number, tur: EkinId): boolean {
  const k = kareAl(d, x, z);
  if (!serbestBolgedeMi(x, z) || !k.surulu || k.ekin || k.fiskiye || (d.tohum[tur] ?? 0) <= 0) return false;
  d.tohum[tur] = (d.tohum[tur] ?? 0) - 1;
  kareYaz(d, x, z, { ...k, ekin: { tur, gun: 0, parilti: false } });
  say(d, "ekim");
  say(d, `ek:${tur}`);
  if (mevsimTohumuMu(tur)) say(d, "mevsimEkim");
  return true;
}

export function sula(d: CiftlikDurum, x: number, z: number): boolean {
  const k = kareAl(d, x, z);
  if ((!serbestBolgedeMi(x, z) && !k.ekin) || !k.surulu || k.islak || k.fiskiye || d.kovaSu <= 0) return false;
  if (k.ekin && olgunMu(k.ekin)) return false;
  d.kovaSu -= 1;
  kareYaz(d, x, z, { ...k, islak: true });
  say(d, "sulama");
  return true;
}

/**
 * GENİŞ ALET: altın çapa / büyük kova ÖNDEKİ kare + iki yanındaki kareye işler
 * (bakış yönüne DİK). Tek kare aletinde yalnız öndeki.
 */
/** Aletin işlediği kareler: önündeki kare + bakışa DİK yönde iki yanı. `genis`: false = 1 · true = 3 · sayı = o kadar kare (tek sayı). */
export function aletKareleri(x: number, z: number, fx: number, fz: number, genis: boolean | number): Array<[number, number]> {
  const en = genis === true ? 3 : genis === false ? 1 : Math.max(1, Math.floor(genis));
  if (en <= 1) return [[x, z]];
  const yatay = Math.abs(fx) >= Math.abs(fz), out: Array<[number, number]> = [[x, z]];
  for (let i = 1; i <= Math.floor(en / 2); i++) { if (yatay) out.push([x, z - i], [x, z + i]); else out.push([x - i, z], [x + i, z]); }
  return out;
}
export const capaGenisMi = (d: CiftlikDurum) => d.aletler.capa >= 2;
export const kovaGenisMi = (d: CiftlikDurum) => d.aletler.kova >= 3;
/** Alet kademesine göre bir vuruşta işlenen kare: çapa 1 · 3 · 5 (kristal) — kova 1 · 1 · 3 · 5 (kristal). */
export const capaEni = (d: CiftlikDurum) => (d.aletler.capa >= 3 ? 5 : d.aletler.capa >= 2 ? 3 : 1);
export const kovaEni = (d: CiftlikDurum) => (d.aletler.kova >= 4 ? 5 : d.aletler.kova >= 3 ? 3 : 1);
/** Kristal kovanın suyu. */
export const KOVA4_SU = 100;

export function fiskiyeKur(d: CiftlikDurum, x: number, z: number): boolean {
  const k = kareAl(d, x, z);
  if (!serbestBolgedeMi(x, z) || yabaniVarMi(d, x, z) || devEngelVarMi(d, x, z) || binaKaresiMi(d, x, z) || (!k.surulu && binaOnKaresiMi(d, x, z)) || k.ekin || k.fiskiye || (d.esya.fiskiye ?? 0) <= 0) return false;
  d.esya.fiskiye -= 1;
  kareYaz(d, x, z, { surulu: false, islak: false, fiskiye: true });
  say(d, "fiskiye");
  return true;
}

export function kovaDoldur(d: CiftlikDurum): boolean {
  if (d.kovaSu >= d.kovaKapasite) return false;
  d.kovaSu = d.kovaKapasite;
  return true;
}

/**
 * Olgun ekini topla. Parıltılıysa ürün SEPETE KONMAZ — soru sonucu belirler
 * (`parlakHasatBitir`). Yeniden veren ekin tarlada kalır.
 */
export function hasatEt(d: CiftlikDurum, x: number, z: number, rng: () => number = Math.random): { urun: EkinId; parilti: boolean; bitti: boolean; sans?: boolean } | null {
  const k = kareAl(d, x, z);
  if (!k.ekin || !olgunMu(k.ekin)) return null;
  const { tur, parilti } = k.ekin;
  const t = EKINLER[tur];
  const kacinci = (k.ekin.hasat ?? 0) + 1;
  const kalir = !!t.yeniden && kacinci < YENIDEN_AZAMI;
  if (kalir) kareYaz(d, x, z, { ...k, islak: false, ekin: { tur, gun: t.buyume - t.yeniden!, parilti: false, hasat: kacinci } });
  // Bölgenin dışındaki son hasat (eski yatak): kare çimene döner (orası sürülemez).
  else if (!serbestBolgedeMi(x, z)) delete d.kareler[kareAnahtari(x, z)];
  else kareYaz(d, x, z, { surulu: true, islak: k.islak });
  say(d, "hasat");
  say(d, `hasat:${tur}`);
  if (parilti) say(d, "parilti");
  else sepeteEkle(d, tur, 1);
  // 🍀 Şans gücü (yemekten): hasatta bazen bir ürün fazla.
  const sans = !parilti && aktifGuc(d) === "sans" && rng() < SANS_EK;
  if (sans) { sepeteEkle(d, tur, 1); say(d, "sansHasat"); }
  xpEkle(d, 2);
  return { urun: tur, parilti, bitti: !!t.yeniden && !kalir, ...(sans ? { sans } : {}) };
}

/**
 * Parıltılı ürünün ödülü: `PARILTI_ODUL` (2) TANE ürün (`dogru` false → 1; 8 Kasım 2026'dan beri
 * oyun hep `true` verir: parıltılı ekin soru sormaz, dev ürün olup topraktan ÇEKİLİR).
 * ⚠️ Eskiden doğru cevap 1 "altın ürün" (3 kat fiyat) veriyordu; kullanıcı:
 * *"bir tane altın vermek yerine mesela bir elma ise iki elma versin"* — çocuk
 * "altın havuç"un ne kazandırdığını anlamıyordu, İKİ havucu görüyor. Eski
 * kayıtlardaki altın ürünler satılmaya/harcanmaya devam eder (`altinAnahtar`).
 * Kaç tane verdiğini döndürür (ekrandaki uçuş animasyonu için).
 */
export const PARILTI_ODUL = 2;
export function parlakHasatBitir(d: CiftlikDurum, urun: UrunId, dogru: boolean): number {
  const n = dogru ? PARILTI_ODUL : 1;
  sepeteEkle(d, urun, n);
  if (dogru) { say(d, "parlakDogru"); xpEkle(d, 5); }
  return n;
}

export function sepeteEkle(d: CiftlikDurum, anahtar: string, n: number) {
  d.sepet[anahtar] = (d.sepet[anahtar] ?? 0) + n;
  if (d.sepet[anahtar] <= 0) delete d.sepet[anahtar];
  if (n > 0 && anahtarCoz(anahtar).urun !== "saman") {
    const { urun } = anahtarCoz(anahtar);
    kesfet(d, yemekMi(urun) ? `yemek:${urun}` : `urun:${urun}`);
  }
}
export const sepetToplami = (d: CiftlikDurum) => Object.values(d.sepet).reduce((a, b) => a + b, 0);
export const sepetDegeri = (d: CiftlikDurum) =>
  Object.entries(d.sepet).reduce((a, [k, n]) => a + anahtarFiyati(k) * n, 0);

/** Sat: anahtar verilmezse hepsi. Kazanılan altını döndürür. */
export function sat(d: CiftlikDurum, anahtar?: string): number {
  const liste = anahtar ? [anahtar] : Object.keys(d.sepet);
  let kazanc = 0;
  for (const a of liste) {
    const n = d.sepet[a] ?? 0;
    if (n <= 0) continue;
    kazanc += anahtarFiyati(a) * n;
    delete d.sepet[a];
  }
  if (kazanc > 0) { kazan(d, kazanc); say(d, "satis"); }
  return kazanc;
}

// ---- dükkân --------------------------------------------------------------
export type DukkanId =
  | `tohum:${EkinId}` | `fidan:${MeyveId}` | HayvanTuru | "at"
  | "kova2" | "kova3" | "capa2" | "fiskiye" | "kovan" | "tarla2" | "tarla3"
  | "olta2" | "olta3" | "olta4" | `dekor:${DekorId}` | "ev2" | "ev3" | "hamam" | "maske";
/** "atolye": kristal/cevherle yapılanlar (liste `_ciftlikMagara` → ATOLYE). */
export type DukkanKategori = "tohum" | "fidan" | "hayvan" | "alet" | "gelisim" | "ev" | "atolye";
export interface DukkanUrunu {
  id: DukkanId; ikon: string; ad: string; adEn: string; fiyat: number; seviye: number;
  /** Bir kez alınır (geliştirme) mi? */
  tek: boolean;
  /** Neden alınamaz (yoksa alınabilir). */
  /** "yapim": hayvanın binası kuruluyor (🔨 bitince alınır). */
  engel: null | "seviye" | "para" | "sahip" | "dolu" | "once" | "mevsim" | "maden" | "yapim";
  kategori: DukkanKategori;
  mevsim?: Mevsim;
  /** ⛏️🪵 Altının yanında istenen maden, odun ve taş (`DUKKAN_MADEN`). */
  maden?: Bedel;
}
/**
 * 🔗 ZİNCİR (`docs/ciftlik-ana-plan.md` §5): büyük alımlar altının YANINDA maden ister.
 *
 * Eskiden her şey yalnız altınla alınıyordu ve altın yalnız uyuyarak birikiyordu: hiç madene inmeyen
 * oyuncu bütün aletleri alıyordu (bot ölçümü: uykucu bot 1. saatte dengelinin 3,3 katı altın kazanıyor,
 * maden kazanca hiçbir şey katmıyordu). Artık ilerleme altınla SATIN ALINAMAZ; maden gündüz işidir.
 * ⚠️ Mağara artık baştan açık (eskiden ⭐3): ⭐3'ten önce alınabilenler (büyük kova, 8×6 tarla) maden İSTEMEZ.
 * ⚠️ Altın fiyatları değişmedi (görev benzetiminin süresi korunsun); sayılar BAŞLANGIÇ DEĞERİ.
 */
export const DUKKAN_MADEN: Partial<Record<DukkanId, Bedel>> = {
  // 🪵🪨 Yapı işleri odun ve taş da ister (`_ciftlikKaynak.ts`): odun köydeki kütüklerden, taş madenden.
  // 🐔 Kümes, ahır, ağıl, at ahırı: dükkânda değil, Çiftçi'de (bedelleri `BINALAR`, `_ciftlikBina.ts`).
  // 🏠 Ev: odunun ve taşın BÜYÜK yutağı (geç oyunda biriken odun buraya gider).
  ev2: { odun: 150, tas: 60 },
  ev3: { odun: 400, tas: 200, altin: 10 },
  // ♨️ Hamam: enerjiyi dolduran TEK yer; bilerek pahalı ve geç (oyunun sonlarına doğru).
  hamam: { odun: 150, tas: 150, gumus: 10 },
  capa2: { gumus: 6 },
  kova3: { gumus: 6, mavi: 2 },
  olta2: { bakir: 4 },
  olta3: { gumus: 6 },
  olta4: { altin: 8, sari: 2 },
  fiskiye: { bakir: 2 },
};
/** İstenen madenlerden eksik olan var mı. */
export const madenYeterMi = (d: CiftlikDurum, b: Bedel | undefined) => bedelYeterMi(d, b);

/** 🌱 Sera: Mevsim Odası'nın dört sepeti tamamlanınca (ya da altıncı anıt onarılınca) mevsim kısıtı kalkar. */
export const seraVarMi = (d: CiftlikDurum) => d.onarim.includes("isik") || d.koySepet.odalar.includes("mevsim");
/*
 * 🧑‍🔧 HER İŞİN AYRI USTASI (kullanıcı, 12 Kasım 2026: *"her şeyi marketten almayalım: Madenci ayrı,
 * Manav ayrı olsun… Marangoz diye bir bölüm ekle, kendine ait bir yeri olsun; evi, çiftlikteki yapıları
 * o yapsın"*). Çiftlikteki dükkân yalnız tohum, fidan, hayvan ve basit alet satar. Yapı işleri (kümes,
 * ahır, ev, köprü, hamam, mobilya) köydeki 🪚 Marangoz Atölyesi'nde; kazmalar ve cevher satışı maden
 * ağzındaki ⛏️ Madenci'de; öteki aletler ⚒️ Demirci'de. Kural ve fiyat DEĞİŞMEDİ, yalnız YER değişti.
 */
export type DukkanSatici = "ciftlik" | "marangoz";
const MARANGOZ_ISLERI: ReadonlySet<string> = new Set(["ev2", "ev3", "hamam"]);
export const dukkanSaticisi = (id: string): DukkanSatici => (MARANGOZ_ISLERI.has(id) || id.startsWith("dekor:") ? "marangoz" : "ciftlik");
/** ♨️ Köy hamamı: fiyatı ve açıldığı seviye (geç oyun). */
export const HAMAM_FIYAT = 8000;
export const HAMAM_SEVIYE = 12;
/**
 * ⚠️ ELİF BA: KÖY HAMAMI KAPALI (kullanıcı kararı, 4 Aralık 2026 — soyunma/duş/havuz içeriği uygun görülmedi).
 * Tek kapı bu: dükkânda satılmaz, köyde bina çizilmez, kapısı ve iç mekânı yoktur, hamam dinlenmesi tetiklenmez.
 * Hiçbir görev/bölüm hamama bağlı değil (ölçüldü), ilerleme kilitlenmez. Eski kayıttaki `esya.hamam` zararsız kalır.
 */
export const HAMAM_ACIK: boolean = false;
/** 🌐 Dükkândaki tohumun İngilizce adı ("Carrot seeds"); Türkçesi `${ad} tohumu`. */
export const tohumAdiEn = (e: EkinId) => `${EKINLER[e].adEn} seeds`;
/** 🌐 Fidanın İngilizce adı ("Orange sapling"); Türkçesi `${ad} fidanı`. */
export const fidanAdiEn = (m: MeyveId) => `${MEYVELER[m].adEn} sapling`;
export function dukkanListesi(d: CiftlikDurum): DukkanUrunu[] {
  const sev = seviyeOf(d.xp);
  const mev = mevsimOf(d.gun);
  const out: DukkanUrunu[] = [];
  const engel = (fiyat: number, seviye: number): DukkanUrunu["engel"] =>
    sev < seviye ? "seviye" : d.altin < fiyat ? "para" : null;
  for (const e of EKIN_SIRASI) {
    const t = EKINLER[e];
    // 🌱 Sera: Işık Kulesi onarılınca her mevsimin tohumu her zaman satılır (`seraVarMi`).
    const mevsimDisi = t.mevsim !== undefined && t.mevsim !== mev && !seraVarMi(d);
    out.push({
      id: `tohum:${e}`, ikon: t.ikon, ad: `${t.ad} tohumu`, adEn: tohumAdiEn(e), fiyat: t.tohumFiyat, seviye: t.seviye, tek: false,
      engel: sev < t.seviye ? "seviye" : mevsimDisi ? "mevsim" : engel(t.tohumFiyat, t.seviye), kategori: "tohum", mevsim: t.mevsim,
    });
  }
  const fidanSayisi = MEYVE_SIRASI.reduce((a, m) => a + (d.esya[`fidan:${m}`] ?? 0), 0) + Object.keys(d.bahce).length;
  for (const m of MEYVE_SIRASI) {
    const t = MEYVELER[m];
    out.push({
      id: `fidan:${m}`, ikon: t.ikon, ad: `${t.ad} fidanı`, adEn: fidanAdiEn(m), fiyat: t.fidan, seviye: t.seviye, tek: false,
      engel: fidanSayisi >= MEYVE_SLOTLARI.length ? "dolu" : engel(t.fidan, t.seviye), kategori: "fidan",
    });
  }
  for (const h of ["tavuk", "inek", "koyun"] as HayvanTuru[]) {
    const t = HAYVANLAR[h];
    const sayi = d.hayvanlar.filter((a) => a.tur === h).length;
    // 🔨 Binası kuruluyorsa "yapim" (yapılıyor kilidi), hiç yoksa "önce bina kur".
    const kurulum = binaKurulumda(binaAl(d, HAYVAN_BINASI[h]));
    out.push({ id: h, ikon: t.ikon, ad: t.ad, adEn: t.adEn, fiyat: t.fiyat, seviye: t.seviye, tek: false, engel: sev < t.seviye ? "seviye" : kurulum ? "yapim" : hayvanAzami(d, h) === 0 ? "once" : sayi >= hayvanAzami(d, h) ? "dolu" : engel(t.fiyat, t.seviye), kategori: "hayvan" });
  }
  // 🏗️ Kümes, ahır, ağıl ve at ahırı dükkândan kalktı: Çiftçi'den kurulur (`_ciftlikBina.ts`). Hayvan "önce bina kur" (once) gösterir.
  out.push({ id: "at", ikon: "🐎", ad: "At (bin, hızlı koş!)", adEn: "Horse (ride it and run fast!)", fiyat: AT_FIYAT, seviye: AT_SEVIYE, tek: true, engel: d.at ? "sahip" : binaKurulumda(binaAl(d, "atAhiri")) ? "yapim" : !binaVarMi(d, "atAhiri") ? "once" : engel(AT_FIYAT, AT_SEVIYE), kategori: "hayvan" });
  out.push({ id: "kova2", ikon: "🪣", ad: "Büyük kova (40 su)", adEn: "Big bucket (40 water)", fiyat: 60, seviye: 2, tek: true, engel: d.aletler.kova >= 2 ? "sahip" : engel(60, 2), kategori: "alet" });
  out.push({ id: "kova3", ikon: "🪣", ad: "Büyük kova (3 kareyi sular)", adEn: "Big bucket (waters 3 squares)", fiyat: 400, seviye: 8, tek: true, engel: d.aletler.kova >= 3 ? "sahip" : d.aletler.kova < 2 ? "once" : engel(400, 8), kategori: "alet" });
  out.push({ id: "maske", ikon: "🤿", ad: "Dalış maskesi (iskelenin ucundan Mercan Koyu'na dal)", adEn: "Diving mask (dive into Coral Cove from the end of the pier)", fiyat: MASKE_FIYAT, seviye: MASKE_SEVIYE, tek: true, engel: d.esya.maske ? "sahip" : engel(MASKE_FIYAT, MASKE_SEVIYE), kategori: "alet" });
  out.push({ id: "capa2", ikon: "⛏️", ad: "Altın çapa (3 kare çapalar)", adEn: "Golden hoe (hoes 3 squares)", fiyat: 300, seviye: 6, tek: true, engel: d.aletler.capa >= 2 ? "sahip" : engel(300, 6), kategori: "alet" });
  for (const k of [2, 3, 4] as const) {
    const o = OLTALAR[k];
    out.push({
      id: `olta${k}` as DukkanId, ikon: o.ikon, ad: `${o.ad} (daha kolay yakalar)`, adEn: `${o.adEn} (catches more easily)`, fiyat: o.fiyat, seviye: o.seviye, tek: true,
      engel: d.aletler.olta >= k ? "sahip" : d.aletler.olta < k - 1 ? "once" : engel(o.fiyat, o.seviye), kategori: "alet",
    });
  }
  out.push({ id: "ev2", ikon: "🏠", ad: "Evi büyüt: rahat ev (en çok enerji +15)", adEn: "Bigger house: cozy house (max energy +15)", fiyat: 1500, seviye: 6, tek: true, engel: d.evKademe >= 2 ? "sahip" : engel(1500, 6), kategori: "ev" });
  out.push({ id: "ev3", ikon: "🏡", ad: "Evi büyüt: konak (en çok enerji +15 daha)", adEn: "Bigger house: mansion (max energy +15 more)", fiyat: 6000, seviye: 13, tek: true, engel: d.evKademe >= 3 ? "sahip" : sev < 13 ? "seviye" : d.evKademe < 2 ? "once" : engel(6000, 13), kategori: "ev" });
  if (HAMAM_ACIK) out.push({ id: "hamam", ikon: "♨️", ad: "Köy hamamını aç (günde bir kez enerjini doldurur)", adEn: "Open the village bathhouse (fills your energy once a day)", fiyat: HAMAM_FIYAT, seviye: HAMAM_SEVIYE, tek: true, engel: d.esya.hamam ? "sahip" : engel(HAMAM_FIYAT, HAMAM_SEVIYE), kategori: "gelisim" });
  for (const k of DEKOR_SIRASI) {
    const t = DEKORLAR[k];
    out.push({ id: `dekor:${k}`, ikon: t.ikon, ad: t.ad, adEn: t.adEn, fiyat: t.fiyat, seviye: t.seviye, tek: true, engel: d.dekor[k] ? "sahip" : engel(t.fiyat, t.seviye), kategori: "ev" });
  }
  const fiskiyeToplam = (d.esya.fiskiye ?? 0) + Object.values(d.kareler).filter((k) => k.fiskiye).length;
  out.push({ id: "fiskiye", ikon: "⛲", ad: "Fıskiye (her sabah çevresini sular)", adEn: "Sprinkler (waters around it every morning)", fiyat: 120, seviye: 5, tek: false, engel: fiskiyeToplam >= FISKIYE_AZAMI ? "dolu" : engel(120, 5), kategori: "alet" });
  const kovanToplam = (d.esya.kovan ?? 0) + Object.keys(d.kovanlar).length;
  out.push({ id: "kovan", ikon: "🍯", ad: "Arı kovanı", adEn: "Beehive", fiyat: 150, seviye: 6, tek: false, engel: kovanToplam >= KOVAN_SLOTLARI.length ? "dolu" : engel(150, 6), kategori: "alet" });
  // 🌉 Köprü onarımı kalktı (24 Kasım 2026): köprü baştan sağlam, Doğu Adası ilk günden açık.
  // 🌿 Tarla artık dükkândan BÜYÜMEZ: çevresindeki yabani arazi temizlenince büyür (`_ciftlikArazi.ts`).
  // 🔗 Maden bedeli: başka engeli olmayan ürün, madeni eksikse "maden" engeline düşer.
  for (const u of out) {
    const b = DUKKAN_MADEN[u.id];
    if (!b) continue;
    u.maden = b;
    if (u.engel === null && !madenYeterMi(d, b)) u.engel = "maden";
  }
  return out;
}

export function satinAl(d: CiftlikDurum, id: DukkanId): boolean {
  const u = dukkanListesi(d).find((x) => x.id === id);
  if (!u || u.engel) return false;
  d.altin -= u.fiyat;
  bedelDus(d, u.maden);
  if (id.startsWith("tohum:")) {
    const e = id.slice(6) as EkinId;
    d.tohum[e] = (d.tohum[e] ?? 0) + 1;
    say(d, "tohumAlim");
  } else if (id.startsWith("fidan:")) {
    d.esya[id] = (d.esya[id] ?? 0) + 1;
  } else if (id === "tavuk" || id === "inek" || id === "koyun") {
    const yeniId = d.hayvanlar.reduce((m, a) => Math.max(m, a.id), 0) + 1;
    d.hayvanlar.push({ id: yeniId, tur: id, urunHazir: false });
    say(d, id);
    kesfet(d, `dost:${id}`);
    xpEkle(d, 10);
  } else if (id === "at") {
    d.at = true;
    say(d, "at");
    kesfet(d, "dost:at");
    xpEkle(d, 15);
  } else if (id === "kova2" || id === "kova3") {
    d.aletler.kova = id === "kova2" ? 2 : 3;
    d.kovaKapasite = id === "kova2" ? 40 : 60;
    d.kovaSu = d.kovaKapasite;
    d.satinAlinan[id] = true;
  } else if (id === "capa2") {
    d.aletler.capa = 2;
  } else if (id === "maske") {
    d.esya.maske = 1;
    say(d, "maske");
  } else if (id === "hamam" && HAMAM_ACIK) {
    d.esya.hamam = 1;
    say(d, "hamam");
    xpEkle(d, 30);
  } else if (id === "ev2" || id === "ev3") {
    d.evKademe = id === "ev2" ? 2 : 3;
    d.enerji.deger = enerjiAzamiD(d);
    say(d, "evBuyut");
    xpEkle(d, 25);
  } else if (id === "olta2" || id === "olta3" || id === "olta4") {
    d.aletler.olta = Number(id.slice(4)) as 2 | 3 | 4;
    say(d, "olta");
  } else if (id.startsWith("dekor:")) {
    d.dekor[id.slice(6)] = true;
    say(d, "dekor");
    xpEkle(d, 5);
  } else if (id === "fiskiye" || id === "kovan") {
    d.esya[id] = (d.esya[id] ?? 0) + 1;
  }
  return true;
}

// ---- hayvan / ağaç / bahçe / kovan -----------------------------------------
/** Hayvan bugün sevilmeyi bekliyor mu (işaret bununla çizilir). */
export const sevgiBekliyor = (d: Pick<CiftlikDurum, "gun">, h: Hayvan) => h.sevGun !== d.gun;
/** Hayvanı sev: günün İLK sevgisiyse işaret kalkar (true). Ceza yok — sevilmeyen hayvan küsmez. */
export function hayvanSev(d: CiftlikDurum, id: number): boolean {
  const h = d.hayvanlar.find((a) => a.id === id);
  if (!h || h.sevGun === d.gun) return false;
  h.sevGun = d.gun;
  xpEkle(d, 1);
  say(d, "sevgi");
  return true;
}
export function hayvanTopla(d: CiftlikDurum, id: number): UrunId | null {
  const h = d.hayvanlar.find((a) => a.id === id);
  if (!h || !h.urunHazir) return null;
  h.urunHazir = false;
  const urun = HAYVANLAR[h.tur].urun;
  const n = hayvanUrunAdet(h);           // ambardan saman yiyen hayvan iki tane verir
  h.tok = false;
  sepeteEkle(d, urun, n);
  say(d, "hayvanUrun");
  say(d, `hasat:${urun}`, n);
  xpEkle(d, 2);
  return urun;
}

/** Elma ağacı iki günde bir elma verir. */
export const ELMA_ARALIK = 2;
export function agacMeyveVarMi(d: CiftlikDurum, x: number, z: number): boolean {
  const son = d.agacMeyve[kareAnahtari(x, z)];
  return son === undefined || d.gun - son >= ELMA_ARALIK;
}
export function agacSalla(d: CiftlikDurum, x: number, z: number): number {
  if (!agacMeyveVarMi(d, x, z)) return 0;
  d.agacMeyve[kareAnahtari(x, z)] = d.gun;
  // Koca ağaç (eskiden üç küçük ağaç × 2): sallayınca 3 elma doğrudan, ardından elma yağmuru.
  const n = 3;
  sepeteEkle(d, "elma", n);
  say(d, "elma", n);
  return n;
}

export type BahceDurumu = "bos" | "fidan" | "buyuyor" | "meyveli" | "agac";
export function bahceDurumu(d: CiftlikDurum, i: number): BahceDurumu {
  const a = d.bahce[String(i)];
  if (!a) return "bos";
  if (a.gun < 2) return "fidan";
  if (a.gun < AGAC_BUYUME) return "buyuyor";
  return a.hazir ? "meyveli" : "agac";
}
/** Genç ağacın büyüklüğü 0..1 (fidan → ağaç): sahne gövdeyi ve tacı buna göre büyütür. */
export function bahceBuyume(d: CiftlikDurum, i: number): number {
  const a = d.bahce[String(i)];
  if (!a) return 0;
  return Math.max(0, Math.min(1, (a.gun - 2) / Math.max(1, AGAC_BUYUME - 2)));
}
export function fidanDik(d: CiftlikDurum, i: number, tur: MeyveId): boolean {
  if (i < 0 || i >= MEYVE_SLOTLARI.length || d.bahce[String(i)] || (d.esya[`fidan:${tur}`] ?? 0) <= 0) return false;
  d.esya[`fidan:${tur}`] -= 1;
  d.bahce[String(i)] = { tur, gun: 0, hazir: false };
  say(d, "fidan");
  say(d, `fidan:${tur}`);
  return true;
}
export function meyveTopla(d: CiftlikDurum, i: number): { tur: MeyveId; adet: number } | null {
  const a = d.bahce[String(i)];
  if (!a || !a.hazir) return null;
  a.hazir = false;
  sepeteEkle(d, a.tur, AGAC_MEYVE_ADET);
  say(d, "meyve", AGAC_MEYVE_ADET);
  xpEkle(d, 3);
  return { tur: a.tur, adet: AGAC_MEYVE_ADET };
}
export const ilkFidan = (d: CiftlikDurum): MeyveId | null =>
  MEYVE_SIRASI.find((m) => (d.esya[`fidan:${m}`] ?? 0) > 0) ?? null;

export function kovanKur(d: CiftlikDurum, i: number): boolean {
  if (i < 0 || i >= KOVAN_SLOTLARI.length || d.kovanlar[String(i)] || (d.esya.kovan ?? 0) <= 0) return false;
  d.esya.kovan -= 1;
  d.kovanlar[String(i)] = { gun: 0, hazir: false };
  say(d, "kovan");
  return true;
}
export const KOVAN_ARALIK = 3;
export function balTopla(d: CiftlikDurum, i: number): boolean {
  const k = d.kovanlar[String(i)];
  if (!k || !k.hazir) return false;
  k.hazir = false;
  k.gun = 0;
  sepeteEkle(d, "bal", pitirGuclu(d, "vizviz") ? 2 : 1);
  say(d, "bal");
  xpEkle(d, 3);
  return true;
}

// ---- evcil dost ------------------------------------------------------------
export const evcilTeklifiMi = (d: CiftlikDurum) => !d.evcil && seviyeOf(d.xp) >= EVCIL_SEVIYE;
export function evcilSahiplen(d: CiftlikDurum, tur: EvcilTuru): boolean {
  if (d.evcil) return false;
  d.evcil = tur;
  say(d, "evcil");
  kesfet(d, "dost:evcil");
  xpEkle(d, 10);
  return true;
}

// ---- balık tutma -----------------------------------------------------------
/** Yerde / mevsimde / saatte yakalanabilecek canlılar ve ağırlıkları. */
export const YENI_CANLI_KAT = 4;
export function canliTablosu(d: CiftlikDurum, yer: "gol" | "deniz"): Array<[CanliId, number]> {
  const sev = seviyeOf(d.xp);
  const mev = mevsimOf(d.gun);
  const gece = d.saat >= 0.78;
  const out: Array<[CanliId, number]> = [];
  for (const id of CANLI_SIRASI) {
    const c = CANLILAR[id];
    if (c.yer !== "ikisi" && c.yer !== yer) continue;
    if (sev < c.seviye) continue;
    if (c.mevsim !== undefined && c.mevsim !== mev) continue;
    if (c.gece && !gece) continue;
    let w = c.agirlik;
    if (c.yagmur && d.hava !== "gunes") w *= 2;
    // ⚠️ HENÜZ GÖRÜLMEMİŞ CANLI DAHA SIK GELİR (`YENI_CANLI_KAT`): balina yalnız
    // yazın, 12. seviyeden sonra ve %3 olasılıkla çıkıyordu — benzetimde 900
    // av ve 4 yaz boyunca hiç gelmeyen bir tohum oldu ("Bir balina gör" görevi
    // takıldı). Çocuk oyununda keşif şansa kilitlenmemeli; görülünce olağan
    // nadirliğine döner.
    if (d.defter[`canli:${id}`] === undefined) w *= YENI_CANLI_KAT;
    out.push([id, w]);
  }
  return out;
}
export function canliSec(d: CiftlikDurum, yer: "gol" | "deniz", rng: () => number = Math.random): CanliId {
  const t = canliTablosu(d, yer);
  let r = rng() * t.reduce((a, [, w]) => a + w, 0);
  for (const [id, w] of t) { r -= w; if (r <= 0) return id; }
  return t[t.length - 1]?.[0] ?? "balik";
}
/** Yakala · tanı · bırak: keşif ödülü (parıltılıysa ve doğru bildiyse ×3). */
export function canliYakala(d: CiftlikDurum, id: CanliId, carpan = 1): { odul: number; yeni: boolean } {
  const c = CANLILAR[id];
  const odul = c.odul * carpan;
  kazan(d, odul);
  say(d, "balik");
  say(d, `canli:${id}`);
  xpEkle(d, 4 + Math.round(c.odul / 30));
  const yeni = kesfet(d, `canli:${id}`);
  return { odul, yeni };
}

// ---- mutfak --------------------------------------------------------------
/** Malzeme yeter mi? (altın ürün de malzeme sayılır, önce normali harcanır) */
/** Bu tarif bir kez elle (sırayla) başarıyla pişti mi: mutfakta "⚡ hızlı pişir" açılır (plan §5.6). */
export const tarifUstasiMi = (d: CiftlikDurum, y: YemekId) => (d.sayac[`usta:${y}`] ?? 0) > 0;
/*
 * 📜 TARİFLER ŞARTLA AÇILIR (kullanıcı, 12 Kasım 2026: *"bir sandık açtım, bütün tarifleri biliyorsun
 * diyor… yavaş yavaş açılsın: madende şu kadar kat inersen şu tarif, ananastan 20 tane toplarsan
 * ananaslı pasta gibi"*). Eskiden tarif SEVİYEYLE açılıyordu; seviyesi yüksek oyuncu hepsini biliyordu.
 * Artık her tarifin bir ŞARTI var (türün ortak kalıbı: Stardew'de dostluk ve beceri, Pokopia'da
 * toplama ve keşif): malzemesinden şu kadar topla, şu yemeği şu kadar pişir, madende şu kata in.
 * Şart sağlanınca tarif kendiliğinden açılır (`tarifKontrol`) ve mutfakta ilerlemesi yazar.
 * 📜 Tarif sayfası (maden sandığı, saklı sandık, arena, bölüm ödülü) şartı beklemeden sıradaki tarifi açar.
 * ⚠️ Eski kayıt: daha önce pişirilmiş (defterde) ya da o seviyede açık olan tarifler açık kalır.
 */
export type TarifSarti =
  | { tur: "sayac"; sayac: string; adet: number; metin: string; metinEn: string }
  | { tur: "maden"; kat: number; metin: string; metinEn: string };
export const TARIF_SARTLARI: Record<YemekId, TarifSarti> = {
  meyveSuyu: { tur: "sayac", sayac: "elma", adet: 6, metin: "6 elma topla", metinEn: "Collect 6 apples" },
  ekmek: { tur: "sayac", sayac: "hasat:bugday", adet: 6, metin: "6 buğday hasat et", metinEn: "Harvest 6 wheat" },
  kizartma: { tur: "sayac", sayac: "hasat:patates", adet: 6, metin: "6 patates hasat et", metinEn: "Harvest 6 potatoes" },
  patlamis: { tur: "sayac", sayac: "hasat:misir", adet: 6, metin: "6 mısır hasat et", metinEn: "Harvest 6 corn" },
  corba: { tur: "sayac", sayac: "hasat:havuc", adet: 15, metin: "15 havuç hasat et", metinEn: "Harvest 15 carrots" },
  kurabiye: { tur: "sayac", sayac: "yemek:ekmek", adet: 2, metin: "2 ekmek pişir", metinEn: "Bake bread 2 times" },
  peynir: { tur: "sayac", sayac: "hasat:sut", adet: 6, metin: "6 süt topla", metinEn: "Collect 6 milk" },
  salata: { tur: "sayac", sayac: "hasat:domates", adet: 8, metin: "8 domates hasat et", metinEn: "Harvest 8 tomatoes" },
  guvec: { tur: "sayac", sayac: "yemek:corba", adet: 3, metin: "3 sebze çorbası pişir", metinEn: "Cook vegetable soup 3 times" },
  pasta: { tur: "sayac", sayac: "hasat:yumurta", adet: 10, metin: "10 yumurta topla", metinEn: "Collect 10 eggs" },
  dondurma: { tur: "maden", kat: 10, metin: "Madende 10. kata in", metinEn: "Go down to floor 10 in the mine" },
  pizza: { tur: "sayac", sayac: "yemek:peynir", adet: 3, metin: "3 peynir yap", metinEn: "Make cheese 3 times" },
  krep: { tur: "sayac", sayac: "bal", adet: 3, metin: "3 bal topla", metinEn: "Collect 3 honey" },
  turta: { tur: "sayac", sayac: "hasat:balkabagi", adet: 4, metin: "4 balkabağı hasat et", metinEn: "Harvest 4 pumpkins" },
  limonata: { tur: "sayac", sayac: "meyve", adet: 9, metin: "Bahçeden 9 meyve topla", metinEn: "Pick 9 fruits in the garden" },
  meyveSalatasi: { tur: "maden", kat: 25, metin: "Madende 25. kata in", metinEn: "Go down to floor 25 in the mine" },
  misirEkmegi: { tur: "sayac", sayac: "hasat:misir", adet: 14, metin: "14 mısır hasat et", metinEn: "Harvest 14 corn" },
  muhallebi: { tur: "sayac", sayac: "hasat:sut", adet: 14, metin: "14 süt topla", metinEn: "Collect 14 milk" },
  meyveliSut: { tur: "sayac", sayac: "meyve", adet: 3, metin: "Bahçeden 3 meyve topla", metinEn: "Pick 3 fruits in the garden" },
  sandvic: { tur: "sayac", sayac: "yemek:ekmek", adet: 5, metin: "5 ekmek pişir", metinEn: "Bake bread 5 times" },
};
/** Şartın ilerlemesi: [şimdiki, gereken]. */
export function tarifIlerleme(d: CiftlikDurum, y: YemekId): [number, number] {
  const s = TARIF_SARTLARI[y];
  if (s.tur === "maden") return [Math.min(s.kat, d.magara.enDerin), s.kat];
  return [Math.min(s.adet, d.sayac[s.sayac] ?? 0), s.adet];
}
export const tarifSartiTamamMi = (d: CiftlikDurum, y: YemekId) => { const [a, b] = tarifIlerleme(d, y); return a >= b; };
/** Tarif biliniyor mu: açılmış (şart, sayfa) ya da daha önce pişirilmiş. */
export const tarifBiliniyorMu = (d: CiftlikDurum, y: YemekId) => d.tarifler.includes(y) || d.defter[`yemek:${y}`] !== undefined || tarifSartiTamamMi(d, y);
/** Şartı yeni sağlanan (henüz DUYURULMAMIŞ) tarifleri işaretler ve döndürür: oyun "Yeni tarif" diye duyurur. */
export function tarifKontrol(d: CiftlikDurum): YemekId[] {
  const yeni: YemekId[] = [];
  for (const y of YEMEK_SIRASI) if (!d.tarifler.includes(y) && d.defter[`yemek:${y}`] === undefined && tarifSartiTamamMi(d, y)) { d.tarifler.push(y); yeni.push(y); }
  return yeni;
}
/** 📜 Tarif sayfası: bilinmeyen tariflerin en kolayını (seviyesi en düşük) şartı beklemeden açar. Hepsi biliniyorsa null. */
export function tarifBul(d: CiftlikDurum): YemekId | null {
  const y = [...YEMEK_SIRASI].sort((a, b) => YEMEKLER[a].seviye - YEMEKLER[b].seviye).find((t) => !tarifBiliniyorMu(d, t));
  if (!y) return null;
  d.tarifler.push(y);
  d.sayac.tarifSayfasi = (d.sayac.tarifSayfasi ?? 0) + 1;
  return y;
}
/** Tarif sayfası çıkmayınca (hepsi biliniyor) verilen altın. */
export const TARIF_YERINE_ALTIN = 60;
export function pisirebilirMi(d: CiftlikDurum, y: YemekId): boolean {
  if (!tarifBiliniyorMu(d, y)) return false;
  return Object.entries(YEMEKLER[y].malzeme).every(([u, n]) => eldekiAdet(d, u as UrunId) >= (n ?? 0));
}
/**
 * Pişir. `sirali` = çocuk malzemeleri ocağa DOĞRU SIRAYLA attı (mutfak v2 ritmi):
 * parıltılı yemek, yani iki tane. Yanlış sıra ceza değil — normal bir yemek.
 */
export function pisir(d: CiftlikDurum, y: YemekId, sirali = false): boolean {
  if (!pisirebilirMi(d, y)) return false;
  for (const [u, n] of Object.entries(YEMEKLER[y].malzeme)) harca(d, u as UrunId, n ?? 0);
  sepeteEkle(d, y, sirali ? 2 : 1);
  if (sirali) say(d, "ritmikPisir");
  // 🍳 Ustalık: tarif bir kez SIRAYLA pişince (tek malzemeli tarifte ilk pişirişte) "⚡ hızlı pişir" açılır.
  if (sirali || Object.keys(YEMEKLER[y].malzeme).length < 2) d.sayac[`usta:${y}`] = (d.sayac[`usta:${y}`] ?? 0) + 1;
  say(d, "yemek");
  say(d, `yemek:${y}`);
  xpEkle(d, 5);
  return true;
}

// ---- Pıtırcıklar ---------------------------------------------------------
/** Gelme şartı. Şart sağlanınca Pıtırcık MİSAFİR olarak çiftliğe gelir. */
export function pitirSarti(d: CiftlikDurum, id: PitirId): boolean {
  switch (id) {
    case "damla": return sayacAl(d, "sulama") >= 12;
    case "filiz": return sayacAl(d, "ekim") >= 10;
    case "pofu": return d.hayvanlar.length >= 1;
    case "piril": return sayacAl(d, "hasat") >= 15;
    case "kipir": return sayacAl(d, "balik") >= 6;
    case "vizviz": return sayacAl(d, "kovan") >= 1;
    // ⛄ Kartopu'yu çocuk kendisi yapar (kullanıcı kararı, 21 Kas 2026): ilk kardan adam tamamlanınca canlanır.
    // Kış şenliği her kış olduğu için yol hep açık. Eski kayıtta zaten misafir/dost olan Kartopu'ya dokunulmaz
    // (bu işlev yalnız "yok" olanı getirir).
    case "kartopu": return sayacAl(d, "kardanAdam") + sayacAl(d, "senlik:kardan") >= 1;
    case "aycik": return sayacAl(d, "gece") >= 1;
  }
}
// ---- ⛄ kardan adam köşesi (kış boyunca) ------------------------------------------------------------
/*
 * Kardan adam köşesi (kaide + toplar) BÜTÜN KIŞ açıktır (bağımsız denetim, 21 Kas 2026: Kartopu'ya yılda tek gün
 * yol vardı). Şenlik günü madalyalı yarışma (tezgâhtan); öteki kış günlerinde serbest kardan adam (topa yaklaşıp
 * "Yuvarla" demek başlatır), günde bir kez, küçük ödüllü. İlk kardan adam (hangisi olursa) canlanıp Kartopu olur.
 */
/** Serbest kardan adamın ödülü (altın; şenlikteki madalya ödülünün yanında küçük). */
export const KARDAN_SERBEST_ODUL = 10;
/** Bugün kardan adam köşesinde ne yapılır: şenlik yarışması, serbest kardan adam ya da hiçbir şey (kış dışı / bugün yapıldı). */
export function kardanKosesi(d: CiftlikDurum): "senlik" | "serbest" | null {
  if (mevsimOf(d.gun) !== 3) return null;
  if (senlikMi(d.gun)) return oynandiMi(d, "kardan") ? null : "senlik";
  return d.takvim.kardan === d.gun ? null : "serbest";
}
/** Kardan adamın SONUCU (sahneden ÖNCE yazılır; canlanma sahnesi yalnız görüntüdür). */
export interface KardanSonucu { derece: Derece | null; altin: number; burun: boolean; atki: boolean; kartopuGeldi: boolean }
/**
 * Kardan adam bitti: şenlikte süs (sepette havuç → burun, yün → atkı; birer tane harcanır), derece ve madalya ödülü
 * (`senlikOyunBitir`); serbestte küçük ödül, süs harcanmaz. İkisinde de `kardanAdam` sayacı ve günün işareti; ilk
 * kardan adamsa Kartopu misafir olur. Oyun bunu sahneden önce çağırır ve kaydeder; çıkış, arka plan, "Geç" ya da
 * başlamayan sahne sonucu bozmaz.
 */
export function kardanAdamBitti(d: CiftlikDurum, mod: "senlik" | "serbest"): KardanSonucu {
  const kartopuYoktu = d.pitir.kartopu.durum === "yok";
  let burun = false, atki = false, derece: Derece | null = null, altin = 0;
  if (mod === "senlik") {
    burun = (d.sepet.havuc ?? 0) > 0; atki = (d.sepet.yun ?? 0) > 0;
    if (burun) { d.sepet.havuc -= 1; if (d.sepet.havuc <= 0) delete d.sepet.havuc; }
    if (atki) { d.sepet.yun -= 1; if (d.sepet.yun <= 0) delete d.sepet.yun; }
    derece = kardanDerece(Number(burun) + Number(atki));
    altin = senlikOyunBitir(d, "kardan", derece);
  } else {
    altin = KARDAN_SERBEST_ODUL;
    d.altin += altin;
  }
  d.sayac.kardanAdam = (d.sayac.kardanAdam ?? 0) + 1;
  d.takvim.kardan = d.gun;
  let kartopuGeldi = false;
  if (kartopuYoktu && pitirSarti(d, "kartopu")) { d.pitir.kartopu.durum = "misafir"; kartopuGeldi = true; }
  return { derece, altin, burun, atki, kartopuGeldi };
}
/** Şartı yeni sağlanan Pıtırcıkları misafir yapar, gelenleri döndürür. */
export function pitirGelisKontrol(d: CiftlikDurum): PitirId[] {
  const gelen: PitirId[] = [];
  for (const id of PITIR_IDLERI) {
    if (d.pitir[id].durum === "yok" && pitirSarti(d, id)) {
      d.pitir[id].durum = "misafir";
      gelen.push(id);
    }
  }
  return gelen;
}
export const dostMu = (d: CiftlikDurum, id: PitirId) => d.pitir[id].durum === "dost";
export const dostlar = (d: CiftlikDurum): PitirId[] => PITIR_IDLERI.filter((p) => dostMu(d, p));
/** Yürünürlüğü değiştiren durum (oyun, sahne ve bekçi aynı işlevi çağırır): dost evleri, köprü, yapı yerleri, binalar, yürünmez yabani. */
export const dinamikEngel = (d: CiftlikDurum): DinamikEngel => ({
  evler: new Set(dostlar(d)), kopru: d.kopru, yapilar: kuruluYapilar(d), bina: binaEngeli(d.binalar, d.kareler),
  yabani: yabaniEngelMaskesi(d),
});

/** Bugün bu dosttan daha kalp alınabilir mi (günlük sınır + 10 kalp tavanı)? */
export function kalpAlabilirMi(d: CiftlikDurum, id: PitirId): boolean {
  const p = d.pitir[id];
  if (p.durum === "misafir") return true;
  if (p.durum !== "dost" || p.kalp >= KALP_AZAMI) return false;
  return p.kalpGun !== d.gun || (p.kalpBugun ?? 0) < KALP_GUNLUK;
}
/** Kaç Pıtırcık en az n kalpte. */
export const kalpliSayisi = (d: CiftlikDurum, n: number) => PITIR_IDLERI.filter((p) => d.pitir[p].durum === "dost" && d.pitir[p].kalp >= n).length;
/** 5. kalpten sonra yeteneği güçlü mü. */
export const pitirGuclu = (d: CiftlikDurum, id: PitirId) => dostMu(d, id) && d.pitir[id].kalp >= 5;
/** Sevdiği şeyler (6. kalpten sonra iki tane). */
export const sevdikleri = (d: CiftlikDurum, id: PitirId): UrunId[] =>
  d.pitir[id].kalp >= 6 ? [PITIRLER[id].sevdigi, PITIRLER[id].sevdigi2] : [PITIRLER[id].sevdigi];

/**
 * Bir kalp ver; üçüncü kalpte DOST olur → "dost". Dostken 10 kalbe kadar
 * (günde en çok KALP_GUNLUK) "kalp" döner; sınırdaysa null.
 */
export function kalpVer(d: CiftlikDurum, id: PitirId): "kalp" | "dost" | null {
  const p = d.pitir[id];
  if (p.durum === "dost") {
    if (!kalpAlabilirMi(d, id)) return null;
    if (p.kalpGun !== d.gun) { p.kalpGun = d.gun; p.kalpBugun = 0; }
    p.kalpBugun = (p.kalpBugun ?? 0) + 1;
    p.kalp += 1;
    if (p.kalp === 5) say(d, "kalp5");
    if (p.kalp === 8) say(d, "kalp8");
    if (p.kalp === KALP_AZAMI) say(d, "kalp10");
    if (p.kalp === KALP_AZAMI) { d.altin += EN_IYI_DOST_ODUL; yildizMeyvesiVer(d, "enIyiDost"); }
    return "kalp";
  }
  if (p.durum !== "misafir") return null;
  p.kalp = Math.min(DOST_KALP, p.kalp + 1);
  if (p.kalp >= DOST_KALP) {
    p.durum = "dost";
    say(d, "dost");
    say(d, `dost:${id}`);
    kesfet(d, `dost:${id}`);
    xpEkle(d, 25);
    return "dost";
  }
  return "kalp";
}
/**
 * Elde olan, Pıtırcığın sevdiği ilk şey; yoksa Atölye'nin kristal kolyesi
 * (her Pıtırcık sever). Hiçbiri yoksa null.
 */
export function verilecekHediye(d: CiftlikDurum, id: PitirId): UrunId | "kolye" | null {
  return sevdikleri(d, id).find((u) => eldekiAdet(d, u) > 0) ?? ((d.esya.kolye ?? 0) > 0 ? "kolye" : null);
}
export const hediyeIkonu = (h: UrunId | "kolye") => (h === "kolye" ? "💍" : URUNLER[h].ikon);
/** Günde bir kez sevdiği şeyle beslenebilir — misafirken de dostken de. */
export function besleyebilirMi(d: CiftlikDurum, id: PitirId): boolean {
  const p = d.pitir[id];
  if (p.durum === "yok" || p.sonBesleme === d.gun || !kalpAlabilirMi(d, id)) return false;
  return verilecekHediye(d, id) !== null;
}
export function besle(d: CiftlikDurum, id: PitirId): "kalp" | "dost" | null {
  if (!besleyebilirMi(d, id)) return null;
  const h = verilecekHediye(d, id)!;
  if (h === "kolye") d.esya.kolye = (d.esya.kolye ?? 1) - 1;
  else harca(d, h, 1);
  d.pitir[id].sonBesleme = d.gun;
  say(d, "pitirHediye");
  return kalpVer(d, id);
}
/**
 * Dost sohbetinde doğru cevap: altın (7. kalpten sonra iki katı) ve günde bir
 * kalp. Kalp verildiyse true döner.
 */
export function dostSohbetOdulu(d: CiftlikDurum, id: PitirId): { altin: number; kalp: boolean } {
  const p = d.pitir[id];
  const altin = DOST_ODUL * (p.kalp >= 7 ? 2 : 1);
  d.altin += altin;
  xpEkle(d, 2);
  let kalp = false;
  if (p.soruGun !== d.gun && kalpVer(d, id) === "kalp") { p.soruGun = d.gun; kalp = true; }
  return { altin, kalp };
}

// ---- sipariş panosu ------------------------------------------------------
export function siparisUret(d: CiftlikDurum, rng: () => number): Siparis[] {
  const sev = seviyeOf(d.xp);
  const mev = mevsimOf(d.gun);
  const aday: UrunId[] = EKIN_SIRASI.filter((e) => EKINLER[e].seviye <= sev && (EKINLER[e].mevsim === undefined || EKINLER[e].mevsim === mev));
  if (d.hayvanlar.some((h) => h.tur === "tavuk")) aday.push("yumurta");
  if (d.hayvanlar.some((h) => h.tur === "inek")) aday.push("sut");
  if (d.hayvanlar.some((h) => h.tur === "koyun")) aday.push("yun");
  if (sev >= 5) aday.push(...YEMEK_SIRASI.filter((y) => YEMEKLER[y].seviye <= Math.min(sev, 8) && tarifBiliniyorMu(d, y)));
  const out: Siparis[] = [];
  const kullanilan = new Set<UrunId>();
  const sayi = sev >= 8 ? 3 : 2;
  for (let i = 0; i < sayi && kullanilan.size < aday.length; i++) {
    let u = aday[Math.floor(rng() * aday.length)];
    for (let k = 0; k < 8 && kullanilan.has(u); k++) u = aday[Math.floor(rng() * aday.length)];
    if (kullanilan.has(u)) continue;
    kullanilan.add(u);
    const pahali = URUNLER[u].fiyat >= 90;
    const adet = pahali ? 1 : 2 + Math.floor(rng() * 3);
    out.push({ id: ++d.siparisNo, urun: u, adet, odul: Math.round(URUNLER[u].fiyat * adet * 1.5), xp: 8 });
  }
  // Pano v2: siparişlerden birini bir dost Pıtırcık verir (teslimde bir kalp — Paket A'ya bağ).
  const dst = dostlar(d);
  if (dst.length && out.length) out[0].pitir = dst[Math.floor(rng() * dst.length)];
  return out;
}
/** Haftalık büyük sipariş (⭐6+, her mevsimin ilk günü): bir yemekten 2 tane, 5 gün süre, 3 kat ödül. */
export function buyukSiparisUret(d: CiftlikDurum, rng: () => number): Siparis | null {
  const sev = seviyeOf(d.xp);
  if (sev < 6 || mevsimGunu(d.gun) !== 1) return null;
  // Çocuğun daha önce pişirdiği (yani malzemesini bilip bulabildiği) bir yemek;
  // hiç yoksa açık olanlardan. Bilinmeyen tarif istemek 5 günü boşa harcatırdı.
  const acik = YEMEK_SIRASI.filter((y) => YEMEKLER[y].seviye <= sev - 1 && tarifBiliniyorMu(d, y));
  const bilinen = acik.filter((y) => d.defter[`yemek:${y}`] !== undefined);
  const aday = bilinen.length ? bilinen : acik;
  if (!aday.length) return null;
  const y = aday[Math.floor(rng() * aday.length)];
  return { id: ++d.siparisNo, urun: y, adet: 2, odul: Math.round(YEMEKLER[y].fiyat * 2 * 3), xp: 20, buyuk: true, sonGun: d.gun + 5 };
}

/** Mevsimin imza ürünü (şenlikte önce bu istenir). */
export const SENLIK_IMZA: Record<Mevsim, UrunId[]> = {
  0: ["cilek", "salatalik", "havuc"],
  1: ["karpuz", "ananas", "misir"],
  2: ["balkabagi", "mantar", "patates"],
  3: ["corba", "lahana", "sarimsak"],
};
/**
 * Şenlik siparişi, 3 kat ödül. ⚠️ BUGÜN TESLİM EDİLEBİLİR OLMAK ZORUNDA: şenlik
 * tek gün sürüyor ve ekin günlerce büyüyor — "3 balkabağı getir" diyen şenlik
 * çocuğa ulaşılmaz bir hedef gösterirdi (benzetimde ilk dört şenlik kaçtı).
 * Sıra: mevsimin imza ürünü (elde ya da tarlada olgunsa) → sepette en çok olan
 * → tarlada olgun olan → elma (şenlik sabahı bütün ağaçlar meyve dolu).
 */
export function senlikSiparisi(d: CiftlikDurum): Siparis {
  const mev = mevsimOf(d.gun);
  const olgun: Partial<Record<UrunId, number>> = {};
  for (const k of Object.values(d.kareler)) if (k.ekin && olgunMu(k.ekin)) olgun[k.ekin.tur] = (olgun[k.ekin.tur] ?? 0) + 1;
  const var_ = (u: UrunId) => eldekiAdet(d, u) + (olgun[u] ?? 0);
  let u: UrunId = SENLIK_IMZA[mev].find((x) => var_(x) >= 1) ?? "elma";
  if (u === "elma") {
    const sepette = (Object.keys(d.sepet).map((a) => anahtarCoz(a).urun) as UrunId[])
      .concat(Object.keys(olgun) as UrunId[])
      .filter((x) => x !== "saman")
      .sort((a, b) => var_(b) - var_(a))[0];
    if (sepette && var_(sepette) >= 2) u = sepette;
  }
  const adet = u === "elma" ? 3 : Math.max(1, Math.min(URUNLER[u].fiyat >= 90 ? 1 : 3, var_(u)));
  return { id: ++d.siparisNo, urun: u, adet, odul: Math.round(Math.max(URUNLER[u].fiyat, 12) * adet * 3), xp: 30, senlik: true };
}

/** Elde olan (normal + altın) adet. */
export const eldekiAdet = (d: CiftlikDurum, u: UrunId) => (d.sepet[u] ?? 0) + (d.sepet[altinAnahtar(u)] ?? 0);
/** Önce normal ürün harcanır, yetmezse altın. */
function harca(d: CiftlikDurum, u: UrunId, n: number) {
  const normal = Math.min(n, d.sepet[u] ?? 0);
  if (normal) sepeteEkle(d, u, -normal);
  if (n - normal > 0) sepeteEkle(d, altinAnahtar(u), -(n - normal));
}

export { harca as urunHarca };

/** Karşılanabilen siparişleri teslim eder (önce normal ürün harcanır). */
export function siparisTeslim(d: CiftlikDurum): Siparis[] {
  const teslim: Siparis[] = [];
  for (const s of [...d.siparisler]) {
    if (eldekiAdet(d, s.urun) < s.adet) continue;
    harca(d, s.urun, s.adet);
    kazan(d, s.odul);
    xpEkle(d, s.xp);
    say(d, "siparis");
    if (s.senlik) senlikKatil(d);
    if (s.pitir) { say(d, "pitirSiparis"); if (d.pitir[s.pitir].durum === "dost") kalpVer(d, s.pitir); }
    if (s.buyuk) say(d, "buyukSiparis");
    d.siparisler = d.siparisler.filter((x) => x.id !== s.id);
    teslim.push(s);
  }
  return teslim;
}

// ---- gün içi -----------------------------------------------------------------
/** Gece 22:00'yi dışarıda görmek (Ayçık'ın şartı). Gün başına bir kez sayılır. */
export function geceKontrol(d: CiftlikDurum): boolean {
  if (d.geceGoruldu || d.saat < (22 - 6) / 18) return false;
  d.geceGoruldu = true;
  say(d, "gece");
  return true;
}

// ---- gün sonu ------------------------------------------------------------
export interface GunOzeti {
  gun: number;
  kazanc: number;
  buyuyen: number;
  olgunlasan: number;
  parlayan: number;
  yarinHava: "gunes" | "yagmur" | "kar";
  damlaSuladi: number;
  pofuTopladi: number;
  fiskiyeSuladi: number;
  kartopuTohum: Partial<Record<EkinId, number>>;
  aycikParlatti: boolean;
  yeniMevsim: Mevsim | null;
  senlik: boolean;
  meyveHazir: number;
  balHazir: number;
  gelenler: PitirId[];
  /** Sabah gösterisi için: hangi kareleri kim suladı, kim neyi topladı. */
  damlaKareleri: string[];
  fiskiyeKareleri: string[];
  /** [fıskiyenin karesi, suladığı kareler] — gösteride her fıskiye kendi çevresini ıslatır. */
  fiskiyeler: Array<[string, string[]]>;
  pofuHayvanlar: number[];
  aycikKare: string | null;
  /** Ambardan saman yiyen hayvan sayısı (bugün 2 ürün verecekler). */
  yemlenen: number;
  /** Civciv yuvasından yeni bir tavuk çıktı mı. */
  /** Civciv yuvası bu gece: yeni tavuk mu çıktı, kümes dolu olduğu için komşuya mı gitti. */
  civciv: null | "yeni" | "komsu";
  /** 4. kalpten sonra dostların sabah bıraktığı hediyeler. */
  pitirHediye: Array<{ id: PitirId; ikon: string; adet: number }>;
  /** ⛰️ Dün yaylaya çıkan ve bu sabah zaten tok olan koyunların getirdiği yün (`yaylaSabahYunu`; yoksa alan yok). */
  yaylaYun?: number;
  /** Kristal Kalbi bulunduysa her sabah bıraktığı kristal. */
  kalbiKristal: MadenId | null;
  /** Yaylada otlayan ya da kurttan korunan, bugün 2 ürün verecek hayvan sayısı. */
  suruTok: number;
  /** Köy Feneri (Maden Odası açılışı): sabah gelen altın. */
  fenerAltin: number;
  /** ☀️ Gün öğleden önce bitti (Macera/Kahraman): ekinler büyümedi, hayvanlar yeni ürün vermedi. */
  kisaGun: boolean;
  /** 🔨 Bu sabah biten bina yapımları (`binaYapimBitir`; sabah gösterisi kutlar). */
  binaBitti: BitenYapim[];
  /** 👷 Bu sabah Marangoz'un bitirdiği çok büyük engel işleri (`devEngelGunBitti`; sabah gösterisi kutlar). */
  devEngelBitti: BitenDevEngel[];
}

/**
 * Gece: sulanmış ekinler bir gün büyür, toprak kurur, yeni gün başlar.
 * ⚠️ SIRA ÖNEMLİ: büyüme DÜNÜN ıslaklığına bakar; kuruma ondan SONRA;
 * yağış, fıskiye ve Damla YENİ günün ıslaklığını belirler.
 */
/*
 * ☀️ GÜN IŞIĞI (`docs/ciftlik-ana-plan.md` §4.1). Kullanıcı: *"yapacak bir şey yok, sürekli uyuyorum."* Bot
 * ölçümü: hiçbir şey yapmadan uyuyan oyuncu 1. saatte dengeli oyuncunun 5 KATI altın kazanıyordu, çünkü
 * ekin her gece büyüyor ve gün 1,3 dakikada atlanabiliyordu. Uyku YASAK DEĞİL, ama öğleden (12:00) önce
 * biten gün "kısa gün"dür: ekinler güneş görmediği için büyümez, hayvanlar yeni ürün vermez.
 *  · Yalnız 🗺️ Macera ve ⚔️ Kahraman'da. 🌼 Sakin'de (3-7 yaş) kural YOK: küçük çocuk cezalandırılmaz.
 *  · İlk iki gün kural yok (oyunu öğrenirken ilk hasat kaçmasın).
 *  · Saat dolduğu için kendiliğinden biten gün asla kısa değildir.
 *  · Yatak penceresi önceden söyler; gece özeti de yazar.
 */
/** Günün bu oranından (0 = 06:00 · 1 = 24:00) önce yatılırsa gün "kısa"dır: 1/3 = 12:00. */
export const GUN_ISIGI = 1 / 3;
export const GUN_ISIGI_MUAF_GUN = 2;
export const kisaGunMu = (d: CiftlikDurum, saat = d.saat) => d.oyunModu !== "sakin" && d.gun > GUN_ISIGI_MUAF_GUN && saat < GUN_ISIGI;
export function gunuBitir(d: CiftlikDurum, rng: () => number = Math.random, kisaGun = false): GunOzeti {
  const oncekiMevsim = mevsimOf(d.gun);
  const ozet: GunOzeti = {
    gun: d.gun, kazanc: d.bugunKazanc, buyuyen: 0, olgunlasan: 0, parlayan: 0,
    yarinHava: "gunes", damlaSuladi: 0, pofuTopladi: 0, fiskiyeSuladi: 0, kartopuTohum: {},
    aycikParlatti: false, yeniMevsim: null, senlik: false, meyveHazir: 0, balHazir: 0, gelenler: [],
    damlaKareleri: [], fiskiyeKareleri: [], fiskiyeler: [], pofuHayvanlar: [], aycikKare: null,
    yemlenen: 0, civciv: null, pitirHediye: [], kalbiKristal: null, suruTok: 0, fenerAltin: 0, kisaGun, binaBitti: [], devEngelBitti: [],
  };
  const filiz = dostMu(d, "filiz");
  const filizSans = pitirGuclu(d, "filiz") ? FILIZ_SANS_GUCLU : FILIZ_SANS;
  const parlamaSansi = PARILTI_SANS + (dostMu(d, "piril") ? PIRIL_EK * (pitirGuclu(d, "piril") ? 1.5 : 1) : 0);
  for (const k of Object.values(d.kareler)) {
    const e = k.ekin;
    if (e && k.islak && !olgunMu(e) && !kisaGun) {
      const b = EKINLER[e.tur].buyume;
      e.gun += 1;
      if (filiz && e.gun < b && rng() < filizSans) e.gun += 1;
      e.gun = Math.min(b, e.gun);
      ozet.buyuyen++;
      if (olgunMu(e)) {
        ozet.olgunlasan++;
        if (rng() < parlamaSansi) { e.parilti = true; ozet.parlayan++; }
      }
    }
    k.islak = false;
  }
  // Meyve ağaçları (sulama istemez) ve kovanlar.
  for (const a of Object.values(d.bahce)) {
    a.gun += 1;
    if (a.gun >= AGAC_BUYUME && (a.gun - AGAC_BUYUME) % AGAC_MEYVE_ARALIK === 0 && !a.hazir) { a.hazir = true; ozet.meyveHazir++; }
  }
  const vizviz = dostMu(d, "vizviz");
  for (const k of Object.values(d.kovanlar)) {
    k.gun += 1;
    if (!k.hazir && (vizviz || k.gun >= KOVAN_ARALIK)) { k.hazir = true; ozet.balHazir++; }
  }
  say(d, "uyku");
  magaraGece(d);
  d.gun += 1;
  // 👷 Çok büyük engel işleri: tek usta; dün bina yapımı sürdüyse engel işleri bekledi (bitişleri kayar). Bina yapımları
  // bitmeden ÖNCE (dün yapımda olan bina hâlâ kayıtta görünsün).
  ozet.devEngelBitti = devEngelGunBitti(d);
  // 🔨 Bugünün sabahı biten bina yapımları (hayvan sınırı, civciv ve sabah ürünü yeni kademeyi görsün).
  ozet.binaBitti = binaYapimBitir(d);
  d.saat = 0;
  d.bugunKazanc = 0;
  d.geceGoruldu = false;
  d.senlikYapildi = false;
  const mev = mevsimOf(d.gun);
  if (mev !== oncekiMevsim) { ozet.yeniMevsim = mev; say(d, "mevsim"); }
  // 🦉 Baykuş dün yarının havasını söylediyse (`yarinHavasi`) o olur; rastgele sayı yine çekilir (sıra kaymasın).
  const havaZar = rng(), tahmin = d.havaTahmin;
  d.havaTahmin = undefined;
  d.hava = tahmin && tahmin.gun === d.gun ? tahmin.hava : d.gun >= 3 && havaZar < YAGIS_SANS ? (mev === 3 ? "kar" : "yagmur") : "gunes";
  ozet.yarinHava = d.hava;
  const kareler = Object.entries(d.kareler);
  if (d.hava !== "gunes") {
    for (const [, k] of kareler) if (k.surulu) k.islak = true;
  } else {
    // Fıskiyeler 8 komşusunu sular.
    for (const [ad, k] of kareler) {
      if (!k.fiskiye) continue;
      const [x, z] = ad.split(",").map(Number);
      const bunlar: string[] = [];
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const nAd = kareAnahtari(x + dx, z + dz);
        const n = d.kareler[nAd];
        if (n && n.surulu && !n.islak && !n.fiskiye) { n.islak = true; ozet.fiskiyeSuladi++; bunlar.push(nAd); }
      }
      if (bunlar.length) { ozet.fiskiyeler.push([ad, bunlar]); ozet.fiskiyeKareleri.push(...bunlar); }
    }
    if (dostMu(d, "damla")) {
      // Önce büyümekte olan ekinler (sulanması işe yarayanlar).
      for (const [ad, k] of kareler) {
        if (ozet.damlaSuladi >= (pitirGuclu(d, "damla") ? DAMLA_SULAR_GUCLU : DAMLA_SULAR)) break;
        if (k.ekin && !olgunMu(k.ekin) && !k.islak) { k.islak = true; ozet.damlaSuladi++; ozet.damlaKareleri.push(ad); }
      }
    }
  }
  if (dostMu(d, "aycik")) {
    for (let n = pitirGuclu(d, "aycik") && d.gun % 2 === 0 ? 2 : 1; n > 0; n--) {
      const aday = kareler.filter(([, k]) => k.ekin && !olgunMu(k.ekin));
      if (!aday.length) break;
      const [ad, k] = aday[Math.floor(rng() * aday.length)];
      k.ekin!.gun = EKINLER[k.ekin!.tur].buyume;
      k.ekin!.parilti = true;
      ozet.aycikParlatti = true;
      ozet.aycikKare ??= ad;
    }
  }
  if (dostMu(d, "kartopu")) {
    const sev = seviyeOf(d.xp);
    const aday = EKIN_SIRASI.filter((e) => EKINLER[e].seviye <= sev);
    for (let i = pitirGuclu(d, "kartopu") ? 3 : 2; i > 0; i--) {
      const e = aday[Math.floor(rng() * aday.length)];
      d.tohum[e] = (d.tohum[e] ?? 0) + 1;
      ozet.kartopuTohum[e] = (ozet.kartopuTohum[e] ?? 0) + 1;
    }
  }
  // Civciv yuvası: üç günde bir, kümeste yer varsa bir tavuk daha.
  const tavuk = d.hayvanlar.filter((h) => h.tur === "tavuk").length;
  if (yapiVarMi(d, "kulucka") && d.gun % KULUCKA_ARALIK === 0 && tavuk > 0) {
    if (tavuk < hayvanAzami(d, "tavuk")) {
      d.hayvanlar.push({ id: d.hayvanlar.reduce((m, a) => Math.max(m, a.id), 0) + 1, tur: "tavuk", urunHazir: false });
      ozet.civciv = "yeni";
    } else {
      d.altin += CIVCIV_TESEKKUR;
      ozet.civciv = "komsu";
    }
    say(d, "civciv");
  }
  // ⛲ Meydan Çeşmesi onarıldıysa her sabah bir kelime yıldızı (akan çeşmenin hediyesi; ELİF BA: dilek dili yok).
  if (d.onarim.includes("cesme")) d.kaynak.yildiz += CESME_SABAH_YILDIZ;
  // 🌾 Yel Değirmeni onarıldıysa yem hiç bitmez: bütün hayvanlar tok (saman harcanmaz).
  const degirmen = d.onarim.includes("degirmen");
  for (const h of d.hayvanlar) { h.urunHazir = kisaGun ? !!h.urunHazir : true; h.tok = degirmen; }
  // Ambardaki samanla doyan hayvan bugün iki ürün verir (saman yoksa yine bir — ceza yok).
  if (yapiVarMi(d, "ambar")) {
    for (const h of d.hayvanlar) if (!h.tok && d.saman >= 1) { d.saman -= 1; h.tok = true; ozet.yemlenen++; }
  }
  // Yaylada otlayan / kurttan korunan sürü bu sabah iki ürün verir.
  { const y = yaylaSabahYunu(d, d.gun - 1); if (y > 0) ozet.yaylaYun = y; }
  ozet.suruTok = cobanSabah(d, d.gun - 1);
  if (dostMu(d, "pofu")) {
    const guclu = pitirGuclu(d, "pofu");
    // ⚠️ YÜNÜ POFU ALMAZ: koyunu kırkmak çocuğun işi (ritim oyunu, Paket C) — Pofu
    // her şeyi toplasaydı kırkma/ritim hiç oynanmazdı (benzetimde "ritim" görevi takıldı).
    for (const h of d.hayvanlar) {
      if (h.tur === "koyun") continue;
      const u = hayvanTopla(d, h.id);
      if (!u) continue;
      ozet.pofuTopladi++; ozet.pofuHayvanlar.push(h.id);
      if (guclu && rng() < POFU_EK_SANS) { sepeteEkle(d, u, 1); ozet.pofuTopladi++; }
    }
  }
  if (d.magara.kalbi) {
    const r = (["mavi", "pembe", "sari", "beyaz"] as KristalRenk[])[Math.floor(rng() * 4)];
    madenEkle(d, r);
    ozet.kalbiKristal = r;
  }
  // Dostların sabah hediyeleri (4. kalpten sonra iki günde bir, 9. kalpten sonra her gün).
  for (const id of PITIR_IDLERI) {
    const p = d.pitir[id];
    if (p.durum !== "dost" || p.kalp < 4 || (p.kalp < 9 && d.gun % 3 !== 0)) continue;
    const h = PITIRLER[id].hediye;
    if (h.tur === "urun") { sepeteEkle(d, h.urun, h.adet); ozet.pitirHediye.push({ id, ikon: URUNLER[h.urun].ikon, adet: h.adet }); }
    else if (h.tur === "altin") { d.altin += h.adet; ozet.pitirHediye.push({ id, ikon: "🪙", adet: h.adet }); }
    else {
      const sev = seviyeOf(d.xp), mv = mevsimOf(d.gun);
      const aday = EKIN_SIRASI.filter((e) => EKINLER[e].seviye <= sev && (EKINLER[e].mevsim === undefined || EKINLER[e].mevsim === mv));
      const e = aday[Math.floor(rng() * aday.length)] ?? "havuc";
      d.tohum[e] = (d.tohum[e] ?? 0) + h.adet;
      ozet.pitirHediye.push({ id, ikon: EKINLER[e].ikon, adet: h.adet });
    }
  }
  d.kovaSu = d.kovaKapasite;          // gece kova dolar (çocuğa angarya yükü yok)
  if (acilisVarMi(d.koySepet, "fener")) { d.altin += FENER_SABAH_ALTIN; ozet.fenerAltin = FENER_SABAH_ALTIN; }
  // Süresi dolmamış büyük sipariş panoda kalır; mevsim başında yenisi gelir.
  const buyuk = d.siparisler.find((x) => x.buyuk && (x.sonGun ?? 0) >= d.gun);
  d.siparisler = siparisUret(d, rng);
  const yeniBuyuk = buyuk ?? buyukSiparisUret(d, rng);
  if (yeniBuyuk) d.siparisler.push(yeniBuyuk);
  if (senlikMi(d.gun)) {
    d.agacMeyve = {};                     // şenlik sabahı bütün ağaçlar meyve dolu
    d.siparisler.unshift(senlikSiparisi(d));
    ozet.senlik = true;
  }
  ozet.gelenler = pitirGelisKontrol(d);
  // 🍃 Boş kalan bölge karelerinde ot çıkar (`_ciftlikArazi.ts`). Kendi tohumuyla: ortak rastgeleden TEK sayı alır.
  // 🏗️ Binanın altında ot görünmez: oraya çıkan ot hemen silinir (rastgele dizi aynı kalsın diye `otGece` aynen çağrılır).
  for (const a of otGece(d, tohumluRastgele(Math.floor(rng() * 2 ** 31)))) { const [x, z] = a.split(",").map(Number); if (binaAltiVeyaOnuMu(d, x, z)) delete d.ot[a]; }
  // Günün işleri SABAH kurulur: gece Damla/Pofu'nun yaptıkları sayılmasın, hedefler
  // sabahki tarlaya göre olsun.
  d.gunluk = gunlukKur(d);
  // ⚡ Uyku enerjiyi DOLDURUR (Stardew: gece yarısından önce yatan tam dolar). Geç yatmanın,
  // bayılmanın cezası YOK — 3-11 yaş. Yemek gücü gece biter.
  d.enerji.deger = enerjiAzamiD(d);
  d.enerji.guc = null;
  return ozet;
}

// ---- görevler (öğretici zincir + uzun hedefler) ----------------------------
export type GorevIsareti =
  | "tarla" | "ev" | "sandik" | "dukkan" | "pano" | "pitir" | "agil" | "parilti"
  | "elma" | "ocak" | "bahce" | "kovan" | "iskele" | "senlik" | "yapi" | "kesif" | "magara" | "yayla" | "kurt" | "yok";
export interface GorevTanimi {
  ikon: string; metin: string; metinEn: string; hedef: number; sayac: SayacId; odul: number; isaret: GorevIsareti;
  /**
   * Kalıcı kimlik. Verilmezse `sayaç@hedef`. ⚠️ Hedefi başka bir sabitten HESAPLANAN
   * görevlere (defter yarısı/tamamı, son seviye, bütün tarifler) elle verilir: yeni
   * tarif/defter satırı eklenince hedef değişir, kimlik değişmemeli.
   */
  id?: string;
  /** Bölüm başlığı (görev listesinde gruplanır). */
  bolum: number;
}
export const BOLUMLER = ["Yeni Çiftçi", "Mevsimler", "Doğu Adası", "Hayvan Dostları", "Mutfak Ustası", "Çiftlik Efsanesi"];
/** `BOLUMLER`'in İngilizcesi (aynı sıra; bekçi uzunluk eşitliğini sınar). */
export const BOLUMLER_EN = ["New Farmer", "Seasons", "East Island", "Animal Friends", "Kitchen Master", "Farm Legend"];
/**
 * ⚠️ SAYAÇLAR MUTLAK (oyun başından beri), görev sırası onları artan eşikle
 * izler. Pokopia'nın "yavaş başlangıç" eleştirisine karşı ilk yedi adım tam
 * döngüyü ilk birkaç dakikada öğretir; son bölüm ~10. saati hedefler.
 */
export const GOREVLER: GorevTanimi[] = [
  // 1) Yeni Çiftçi
  { bolum: 0, ikon: "⛏️", metin: "4 kare toprağı çapala", metinEn: "Hoe 4 squares of soil", hedef: 4, sayac: "capa", odul: 10, isaret: "tarla" },
  { bolum: 0, ikon: "🌱", metin: "4 havuç tohumu ek", metinEn: "Plant 4 carrot seeds", hedef: 4, sayac: "ekim", odul: 10, isaret: "tarla" },
  { bolum: 0, ikon: "💧", metin: "Ektiklerini sula", metinEn: "Water the seeds you planted", hedef: 4, sayac: "sulama", odul: 10, isaret: "tarla" },
  { bolum: 0, ikon: "🛏️", metin: "Evine git ve uyu", metinEn: "Go home and sleep", hedef: 1, sayac: "uyku", odul: 15, isaret: "ev" },
  { bolum: 0, ikon: "💧", metin: "Sabah olunca yine sula", metinEn: "In the morning, water again", hedef: 8, sayac: "sulama", odul: 10, isaret: "tarla" },
  { bolum: 0, ikon: "🛏️", metin: "Bir gece daha uyu", metinEn: "Sleep one more night", hedef: 2, sayac: "uyku", odul: 10, isaret: "ev" },
  { bolum: 0, ikon: "🧺", metin: "Olgun havuçları topla", metinEn: "Pick the ripe carrots", hedef: 4, sayac: "hasat", odul: 20, isaret: "tarla" },
  { bolum: 0, ikon: "📦", metin: "Ürünleri sandıkta sat", metinEn: "Sell your crops in the chest", hedef: 1, sayac: "satis", odul: 20, isaret: "sandik" },
  { bolum: 0, ikon: "🛒", metin: "Dükkândan tohum al", metinEn: "Buy seeds at the shop", hedef: 1, sayac: "tohumAlim", odul: 15, isaret: "dukkan" },
  { bolum: 0, ikon: "✨", metin: "Parıltılı bir ürün topla", metinEn: "Pick a sparkly crop", hedef: 1, sayac: "parilti", odul: 25, isaret: "parilti" },
  { bolum: 0, ikon: "🐾", metin: "Bir Pıtırcıkla dost ol", metinEn: "Make friends with a Pıtırcık", hedef: 1, sayac: "dost", odul: 40, isaret: "pitir" },
  { bolum: 0, ikon: "📋", metin: "Panodan 2 sipariş teslim et", metinEn: "Deliver 2 orders from the board", hedef: 2, sayac: "siparis", odul: 40, isaret: "pano" },
  { bolum: 0, ikon: "🐔", metin: "Kümes kur, bir tavuk al", metinEn: "Build a coop and buy a chicken", hedef: 1, sayac: "tavuk", odul: 30, isaret: "dukkan" },
  { bolum: 0, ikon: "🥚", metin: "3 hayvan ürünü topla", metinEn: "Collect 3 things from your animals", hedef: 3, sayac: "hayvanUrun", odul: 30, isaret: "agil" },
  { bolum: 0, ikon: "🍎", metin: "Elma ağacını salla", metinEn: "Shake the apple tree", hedef: 2, sayac: "elma", odul: 20, isaret: "elma" },
  { bolum: 0, ikon: "🔍", metin: "Adada 3 keşif topla", metinEn: "Collect 3 finds on the island", hedef: 3, sayac: "kesif", odul: 20, isaret: "kesif" },
  { bolum: 0, ikon: "✖️", metin: "Bir hazine kaz", metinEn: "Dig up a treasure", hedef: 1, sayac: "kazi", odul: 25, isaret: "kesif" },
  { bolum: 0, ikon: "📋", metin: "Günün 3 işini bitir", metinEn: "Finish the 3 tasks of the day", hedef: 1, sayac: "gunluk", odul: 40, isaret: "yok" },
  { bolum: 0, ikon: "🌾", metin: "3 buğday yetiştir", metinEn: "Grow 3 wheat", hedef: 3, sayac: "hasat:bugday", odul: 30, isaret: "tarla" },
  { bolum: 0, ikon: "🍳", metin: "Ocakta ilk yemeğini pişir", metinEn: "Cook your first meal on the stove", hedef: 1, sayac: "yemek", odul: 40, isaret: "ocak" },
  // 🌾 Serbest tarla (Kasım 2026): eskiden "Tarlanın çevresini temizle, tarlayı büyüt" (sayaç `tarlaGenis`). Kimlik
  // AYNI kaldı (`id`): eski kimliği bitmiş kayıt bunu da bitmiş sayar, ödül ikinci kez verilmez.
  { bolum: 0, ikon: "🌿", metin: "12 yabani şey temizle", metinEn: "Clean up 12 wild things", hedef: 12, sayac: "arazi", odul: 50, isaret: "tarla", id: "tarlaGenis@1" },
  // 2) Mevsimler
  { bolum: 1, ikon: "🌷", metin: "Bir şenliğe katıl (av ya da sipariş)", metinEn: "Join a festival (a hunt or an order)", hedef: 1, sayac: "senlik", odul: 60, isaret: "senlik" },
  { bolum: 1, ikon: "☀️", metin: "Yeni bir mevsime ulaş", metinEn: "Reach a new season", hedef: 1, sayac: "mevsim", odul: 30, isaret: "ev" },
  { bolum: 1, ikon: "🏅", metin: "Şenlikte bir tezgâh oyunu oyna", metinEn: "Play a stall game at the festival", hedef: 1, sayac: "senlikOyun", odul: 40, isaret: "senlik" },
  { bolum: 1, ikon: "🍇", metin: "Bir mevsim tohumu ek", metinEn: "Plant a season seed", hedef: 1, sayac: "mevsimEkim", odul: 30, isaret: "dukkan" },
  { bolum: 1, ikon: "🐄", metin: "Bir inek al", metinEn: "Buy a cow", hedef: 1, sayac: "inek", odul: 40, isaret: "dukkan" },
  { bolum: 1, ikon: "⛏️", metin: "Tepedeki mağaranın kayalarını temizle", metinEn: "Clear the rocks at the cave on the hill", hedef: 1, sayac: "magaraAc", odul: 30, isaret: "magara" },
  { bolum: 1, ikon: "💎", metin: "Kristal Mağarası'nda 3. kata in", metinEn: "Go down to floor 3 in the Crystal Cave", hedef: 3, sayac: "magaraKat", odul: 40, isaret: "magara" },
  { bolum: 1, ikon: "🧀", metin: "Peynir yap", metinEn: "Make cheese", hedef: 1, sayac: "yemek:peynir", odul: 50, isaret: "ocak" },
  { bolum: 1, ikon: "🍉", metin: "Bir karpuz yetiştir", metinEn: "Grow a watermelon", hedef: 1, sayac: "hasat:karpuz", odul: 100, isaret: "tarla" },
  { bolum: 1, ikon: "🔍", metin: "30 keşif topla", metinEn: "Collect 30 finds", hedef: 30, sayac: "kesif", odul: 80, isaret: "kesif" },
  // 3) Doğu Adası
  // 🌉 "Doğu Adası köprüsünü onar" (kopru@1) kalktı (24 Kasım 2026): köprü baştan sağlam. Sıra kimlikle ilerlediği için
  // eski kayıtta o görev etkinse bir sonrakine geçilir; ödülü verilmez.
  { bolum: 2, ikon: "🎣", metin: "İlk su canlını yakala", metinEn: "Catch your first water animal", hedef: 1, sayac: "balik", odul: 30, isaret: "iskele" },
  { bolum: 2, ikon: "⛲", metin: "Mağarada 5. kata in (kristal çeşme)", metinEn: "Go down to floor 5 in the cave (crystal fountain)", hedef: 5, sayac: "magaraKat", odul: 50, isaret: "magara" },
  { bolum: 2, ikon: "⛏️", metin: "Atölyede bakır kazma yap", metinEn: "Make a copper pickaxe at the workshop", hedef: 1, sayac: "kazma", odul: 40, isaret: "dukkan" },
  { bolum: 2, ikon: "🎣", metin: "Dükkândan daha iyi bir olta al", metinEn: "Buy a better fishing rod at the shop", hedef: 1, sayac: "olta", odul: 40, isaret: "dukkan" },
  { bolum: 2, ikon: "🌳", metin: "Bir meyve fidanı dik", metinEn: "Plant a fruit sapling", hedef: 1, sayac: "fidan", odul: 40, isaret: "bahce" },
  { bolum: 2, ikon: "🐠", metin: "5 farklı su canlısı tanı", metinEn: "Meet 5 different water animals", hedef: 5, sayac: "canliTur", odul: 80, isaret: "iskele" },
  { bolum: 2, ikon: "🐝", metin: "Bir arı kovanı kur", metinEn: "Build a beehive", hedef: 1, sayac: "kovan", odul: 40, isaret: "kovan" },
  { bolum: 2, ikon: "🍯", metin: "Bal topla", metinEn: "Collect honey", hedef: 1, sayac: "bal", odul: 40, isaret: "kovan" },
  { bolum: 2, ikon: "⛲", metin: "Tarlaya bir fıskiye kur", metinEn: "Put a sprinkler on the field", hedef: 1, sayac: "fiskiye", odul: 40, isaret: "tarla" },
  { bolum: 2, ikon: "🍊", metin: "İlk meyveni topla", metinEn: "Pick your first fruit", hedef: 1, sayac: "meyve", odul: 50, isaret: "bahce" },
  // 4) Hayvan Dostları
  { bolum: 3, ikon: "🐶", metin: "Bir evcil dost sahiplen", metinEn: "Adopt a pet", hedef: 1, sayac: "evcil", odul: 40, isaret: "ev" },
  { bolum: 3, ikon: "🎁", metin: "Evindeki hediye kutusunu aç", metinEn: "Open the gift box in your house", hedef: 1, sayac: "hediye", odul: 20, isaret: "ev" },
  { bolum: 3, ikon: "🪴", metin: "Evine bir süs al", metinEn: "Buy a decoration for your house", hedef: 1, sayac: "dekor", odul: 40, isaret: "dukkan" },
  { bolum: 3, ikon: "🐑", metin: "Bir koyun al", metinEn: "Buy a sheep", hedef: 1, sayac: "koyun", odul: 40, isaret: "dukkan" },
  { bolum: 3, ikon: "✨", metin: "Mağarada bir Parıltı Böceği yakala", metinEn: "Catch a Sparkle Bug in the cave", hedef: 1, sayac: "bocek", odul: 40, isaret: "magara" },
  { bolum: 3, ikon: "💎", metin: "Mağarada 10. kata in", metinEn: "Go down to floor 10 in the cave", hedef: 10, sayac: "magaraKat", odul: 80, isaret: "magara" },
  { bolum: 3, ikon: "🔨", metin: "Ağılın yanındaki yapı yerine bir yapı kur", metinEn: "Build something on the building spot next to the animal pen", hedef: 1, sayac: "yapi", odul: 50, isaret: "yapi" },
  { bolum: 3, ikon: "🌾", metin: "Saman ambarına 5 buğday koy", metinEn: "Put 5 wheat in the hay barn", hedef: 5, sayac: "samanKoy", odul: 60, isaret: "yapi" },
  { bolum: 3, ikon: "🏠", metin: "Kümesi, ahırı ya da ağılı büyüt", metinEn: "Make the coop, the barn or the sheep pen bigger", hedef: 1, sayac: "buyut", odul: 60, isaret: "dukkan" },
  { bolum: 3, ikon: "🧶", metin: "5 yün topla", metinEn: "Collect 5 wool", hedef: 5, sayac: "hasat:yun", odul: 60, isaret: "agil" },
  { bolum: 3, ikon: "⛰️", metin: "Koyunlarını yaylaya çıkar", metinEn: "Take your sheep up to the meadow", hedef: 1, sayac: "yayla", odul: 50, isaret: "yayla" },
  { bolum: 3, ikon: "🥛", metin: "Ritmi tutturup 3 kez fazladan süt/yün al", metinEn: "Keep the rhythm and get extra milk or wool 3 times", hedef: 3, sayac: "ritim", odul: 40, isaret: "agil" },
  { bolum: 3, ikon: "🚪", metin: "Yayla kapısında doğru kartı bul", metinEn: "Find the right card at the meadow gate", hedef: 1, sayac: "yaylaSoru", odul: 40, isaret: "yayla" },
  { bolum: 3, ikon: "🐎", metin: "Bir at al", metinEn: "Buy a horse", hedef: 1, sayac: "at", odul: 60, isaret: "dukkan" },
  { bolum: 3, ikon: "🏇", metin: "Atına bin, adayı dolaş", metinEn: "Ride your horse around the island", hedef: 1, sayac: "binis", odul: 40, isaret: "yok" },
  { bolum: 3, ikon: "🐾", metin: "4 Pıtırcıkla dost ol", metinEn: "Make friends with 4 Pıtırcık", hedef: 4, sayac: "dost", odul: 120, isaret: "pitir" },
  { bolum: 3, ikon: "💝", metin: "Bir dostuna sevdiği şeyi hediye et", metinEn: "Give a friend a gift it loves", hedef: 3, sayac: "pitirHediye", odul: 15, isaret: "pitir" },
  { bolum: 3, ikon: "💞", metin: "Bir Pıtırcıkla 5 kalbe ulaş", metinEn: "Reach 5 hearts with a Pıtırcık", hedef: 1, sayac: "kalp5", odul: 30, isaret: "pitir" },
  // 5) Mutfak Ustası
  { bolum: 4, ikon: "🍲", metin: "Sebze çorbası pişir", metinEn: "Cook vegetable soup", hedef: 1, sayac: "yemek:corba", odul: 60, isaret: "ocak" },
  { bolum: 4, ikon: "🍰", metin: "Çilekli pasta pişir", metinEn: "Bake a strawberry cake", hedef: 1, sayac: "yemek:pasta", odul: 80, isaret: "ocak" },
  { bolum: 4, ikon: "🍳", metin: "6 farklı yemek pişir", metinEn: "Cook 6 different meals", hedef: 6, sayac: "yemekTur", odul: 150, isaret: "ocak" },
  { bolum: 4, ikon: "✨", metin: "Malzemeleri sırayla atıp parıltılı yemek pişir", metinEn: "Put the food in the pot in order and cook a sparkly meal", hedef: 1, sayac: "ritmikPisir", odul: 50, isaret: "ocak" },
  { bolum: 4, ikon: "💌", metin: "Bir Pıtırcığın siparişini teslim et", metinEn: "Deliver an order from a Pıtırcık", hedef: 1, sayac: "pitirSiparis", odul: 40, isaret: "pano" },
  { bolum: 4, ikon: "🍎", metin: "Ağacı salla, 5 elmayı havada yakala", metinEn: "Shake the tree and catch 5 apples in the air", hedef: 5, sayac: "elmaYakala", odul: 40, isaret: "elma" },
  { bolum: 4, ikon: "🐦", metin: "Tarladan 3 kargayı kov", metinEn: "Chase 3 crows away from the field", hedef: 3, sayac: "karga", odul: 40, isaret: "tarla" },
  { bolum: 4, ikon: "📋", metin: "15 sipariş teslim et", metinEn: "Deliver 15 orders", hedef: 15, sayac: "siparis", odul: 150, isaret: "pano" },
  { bolum: 4, ikon: "🎃", metin: "Bir balkabağı yetiştir", metinEn: "Grow a pumpkin", hedef: 1, sayac: "hasat:balkabagi", odul: 120, isaret: "tarla" },
  { bolum: 4, ikon: "🔍", metin: "Bir şenlik avını bitir (8 saklı şeyi bul)", metinEn: "Finish a festival hunt (find 8 hidden things)", hedef: 1, sayac: "senlikAv", odul: 100, isaret: "senlik" },
  { bolum: 4, ikon: "🎪", metin: "3 şenliğe katıl", metinEn: "Join 3 festivals", hedef: 3, sayac: "senlik", odul: 150, isaret: "senlik" },
  { bolum: 4, ikon: "🎡", metin: "Bir şenlikte üç tezgâhın hepsini oyna", metinEn: "Play all three stalls at a festival", hedef: 1, sayac: "senlikHepsi", odul: 80, isaret: "senlik" },
  { bolum: 4, ikon: "⚪", metin: "Mağarada ilk gümüşü bul", metinEn: "Find your first silver in the cave", hedef: 1, sayac: "maden:gumus", odul: 60, isaret: "magara" },
  { bolum: 4, ikon: "💎", metin: "Mağarada 20. kata in", metinEn: "Go down to floor 20 in the cave", hedef: 20, sayac: "magaraKat", odul: 120, isaret: "magara" },
  { bolum: 4, ikon: "🐺", metin: "Kurt gecesinde sürünü koru", metinEn: "Keep your flock safe on wolf night", hedef: 1, sayac: "kurtGece", odul: 60, isaret: "kurt" },
  { bolum: 4, ikon: "⛰️", metin: "Koyunlarını 5 kez yaylaya çıkar", metinEn: "Take your sheep up to the meadow 5 times", hedef: 5, sayac: "yayla", odul: 80, isaret: "yayla" },
  { bolum: 4, ikon: "🎶", metin: "Bir Pıtırcıkla 8 kalbe ulaş", metinEn: "Reach 8 hearts with a Pıtırcık", hedef: 1, sayac: "kalp8", odul: 50, isaret: "pitir" },
  // 6) Çiftlik Efsanesi
  { bolum: 5, ikon: "❄️", metin: "İlk kışa ulaş", metinEn: "Reach your first winter", hedef: 3, sayac: "mevsim", odul: 80, isaret: "ev" },
  { bolum: 5, ikon: "🌽", metin: "Mısır labirentinden çık (sonbahar şenliği)", metinEn: "Get out of the corn maze (autumn festival)", hedef: 1, sayac: "senlik:labirent", odul: 120, isaret: "senlik" },
  { bolum: 5, ikon: "⛄", metin: "Kar şenliğinde kardan adam yap", metinEn: "Make a snowman at the snow festival", hedef: 1, sayac: "senlik:kardan", odul: 120, isaret: "senlik" },
  { bolum: 5, ikon: "🌕", metin: "Gece 22'den sonra dışarıda kal", metinEn: "Stay outside after 22:00 at night", hedef: 1, sayac: "gece", odul: 40, isaret: "yok" },
  { bolum: 5, ikon: "🦈", metin: "Bir köpekbalığı gör", metinEn: "See a shark", hedef: 1, sayac: "canli:kopekbaligi", odul: 150, isaret: "iskele" },
  { bolum: 5, ikon: "🍕", metin: "Pizza pişir", metinEn: "Bake a pizza", hedef: 1, sayac: "yemek:pizza", odul: 150, isaret: "ocak" },
  { bolum: 5, ikon: "📦", metin: "Haftanın büyük siparişini teslim et", metinEn: "Deliver the big order of the week", hedef: 1, sayac: "buyukSiparis", odul: 150, isaret: "pano" },
  { bolum: 5, ikon: "🍳", metin: "12 farklı yemek pişir", metinEn: "Cook 12 different meals", hedef: 12, sayac: "yemekTur", odul: 200, isaret: "ocak" },
  { bolum: 5, ikon: "📖", metin: "Defterin yarısını doldur", metinEn: "Fill half of your notebook", hedef: Math.ceil(DEFTER_TOPLAM / 2), sayac: "defter", odul: 200, isaret: "yok", id: "defterYari" },
  { bolum: 5, ikon: "⭐", metin: "12. seviyeye ulaş", metinEn: "Reach level 12", hedef: 12, sayac: "seviye", odul: 200, isaret: "yok" },
  { bolum: 5, ikon: "🐾", metin: "8 Pıtırcığın hepsiyle dost ol", metinEn: "Make friends with all 8 Pıtırcık", hedef: 8, sayac: "dost", odul: 300, isaret: "pitir" },
  { bolum: 5, ikon: "💞", metin: "4 Pıtırcıkla 5 kalbe ulaş", metinEn: "Reach 5 hearts with 4 Pıtırcık", hedef: 4, sayac: "kalp5", odul: 60, isaret: "pitir" },
  { bolum: 5, ikon: "💖", metin: "Mağaranın dibindeki Kristal Kalbi'ni bul (50. kat)", metinEn: "Find the Crystal Heart at the bottom of the cave (floor 50)", hedef: 1, sayac: "kristalKalbi", odul: 200, isaret: "magara" },
  { bolum: 5, ikon: "🏆", metin: "Bir Pıtırcıkla en iyi dost ol (10 kalp)", metinEn: "Become best friends with a Pıtırcık (10 hearts)", hedef: 1, sayac: "kalp10", odul: 80, isaret: "pitir" },
  { bolum: 5, ikon: "🍌", metin: "Bir muz ağacı dik", metinEn: "Plant a banana tree", hedef: 1, sayac: "fidan:muz", odul: 120, isaret: "bahce" },
  { bolum: 5, ikon: "🍞", metin: "Kurda 4 gece yem bırak", metinEn: "Leave food for the wolf for 4 nights", hedef: 4, sayac: "kurtYem", odul: 100, isaret: "kurt" },
  { bolum: 5, ikon: "🐺", metin: "Kurdu ehlileştir — Boz sürünün bekçisi olsun", metinEn: "Make friends with the wolf so Boz can guard your flock", hedef: 1, sayac: "boz", odul: 200, isaret: "kurt" },
  { bolum: 5, ikon: "🐣", metin: "Civciv yuvasından bir civciv çıksın", metinEn: "Hatch a chick in the chick nest", hedef: 1, sayac: "civciv", odul: 120, isaret: "yapi" },
  { bolum: 5, ikon: "💰", metin: "Toplam 10.000 altın kazan", metinEn: "Earn 10,000 gold in total", hedef: 10000, sayac: "kazanc", odul: 300, isaret: "yok" },
  { bolum: 5, ikon: "🐋", metin: "Bir balina gör", metinEn: "See a whale", hedef: 1, sayac: "canli:balina", odul: 300, isaret: "iskele" },
  { bolum: 5, ikon: "🏡", metin: "Evini 6 süsle doldur", metinEn: "Fill your house with 6 decorations", hedef: 6, sayac: "dekor", odul: 300, isaret: "dukkan" },
  { bolum: 5, ikon: "🍲", metin: "Bütün tarifleri pişir", metinEn: "Cook every recipe", hedef: YEMEK_SIRASI.length, sayac: "yemekTur", odul: 300, isaret: "ocak", id: "tumTarifler" },
  { bolum: 5, ikon: "📖", metin: "Defterin tamamını doldur", metinEn: "Fill your whole notebook", hedef: DEFTER_TOPLAM, sayac: "defter", odul: 500, isaret: "yok", id: "defterTam" },
  { bolum: 5, ikon: "⭐", metin: "20. seviyeye ulaş", metinEn: "Reach level 20", hedef: AZAMI_SEVIYE, sayac: "seviye", odul: 500, isaret: "yok", id: "seviyeSon" },
];

/**
 * 🗑️ BİLEREK KALDIRILAN görevlerin kimlikleri. Kimlikler dondurulmuştur (eski kayıtlar `gorevBitti`te tutar); kaldırılan
 * görev buraya yazılır. Kayıtta kalan kimliği zararsızdır: sayımlar yalnız `GOREVLER`e bakar, sıra kimlikle ilerler (etkin
 * görev kaldırıldıysa sıradakine geçilir, ödülü verilmez).
 *  · "kopru@1" — "Doğu Adası köprüsünü onar" (24 Kasım 2026: köprü baştan sağlam, kullanıcı kararı).
 */
export const KALDIRILAN_GOREVLER: ReadonlySet<string> = new Set(["kopru@1"]);
/** Görevin kalıcı kimliği (bkz. GorevTanimi.id). */
export const gorevKimligi = (g: GorevTanimi) => g.id ?? `${g.sayac}@${g.hedef}`;
/**
 * Kasım 2026'dan önceki 69 görevlik listenin SIRASI (kimlikleriyle). O sürümün
 * kaydı yalnız indis tutuyordu (`gorev` = sıradaki görevin indisi); yeni listede
 * araya 32 görev girdiği için o indis artık başka göreve denk geliyor. Kayıt
 * açılırken ilk `gorev` tanesi bu listeden "bitti" sayılır (bkz. kayitCoz).
 */
export const ESKI_GOREV_SIRASI_69 = [
  "capa@4", "ekim@4", "sulama@4", "uyku@1", "sulama@8", "uyku@2", "hasat@4", "satis@1", "tohumAlim@1", "parilti@1",
  "dost@1", "siparis@2", "tavuk@1", "hayvanUrun@3", "elma@2", "kesif@3", "kazi@1", "gunluk@1", "hasat:bugday@3", "yemek@1",
  "tarlaGenis@1", "senlik@1", "mevsim@1", "mevsimEkim@1", "inek@1", "yemek:peynir@1", "hasat:karpuz@1", "kesif@30", "kopru@1", "balik@1",
  "olta@1", "fidan@1", "canliTur@5", "kovan@1", "bal@1", "fiskiye@1", "meyve@1", "evcil@1", "hediye@1", "dekor@1",
  "koyun@1", "yapi@1", "samanKoy@5", "buyut@1", "hasat:yun@5", "at@1", "binis@1", "dost@4", "yemek:corba@1", "yemek:pasta@1",
  "yemekTur@6", "siparis@15", "hasat:balkabagi@1", "senlikAv@1", "senlik@3", "mevsim@3", "gece@1", "canli:kopekbaligi@1", "yemek:pizza@1", "defterYari",
  "seviye@12", "dost@8", "fidan:muz@1", "civciv@1", "kazanc@10000", "canli:balina@1", "dekor@6", "defterTam", "seviyeSon",
];

/**
 * 🔓 KİLİT KURALI "8'den 6" (89. tur, 18 Aralık 2026; ana plan §6.1'in küçük adımı). Eskiden görevler TEK SIRAYDI: biri
 * bitmeden sonraki ne gösteriliyor ne ödeniyordu; madeni sevmeyen ya da şenliği bekleyen çocuk orada takılıyordu. Şimdi:
 *  · İlk `GOREV_OGRETICI` görev öğreticidir, eskisi gibi SIRAYLA gider (çapala → ek → sula → uyu → topla → sat → tohum al).
 *  · Sonrası `GOREV_GRUP`'luk gruplardır. Grup açıkken içindeki her görev SIRASIZ biter ve ödülünü verir.
 *  · Grubun `GOREV_ESIK`'i bitince sonraki grup açılır; kalanlar açık kalır, sonradan bitince yine öder.
 *  · Mevsim ya da şenlik bekleten görev (`gorevBekletirMi`) zorunlu altıya girmez: eşik = min(6, bekletmeyen görev sayısı).
 * Görevler, kimlikleri, ödülleri ve sayaçları AYNI. Eski kayıt (baştan n görev bitmiş) bu kuralda da olduğu yerde durur.
 * ⚠️ İNDİS DEĞİL KİMLİK: ilerleme `gorevBitti` kimlik listesindedir (liste ortasına görev eklenince indis kayıyordu).
 */
export const GOREV_OGRETICI = 9;
export const GOREV_GRUP = 8;
export const GOREV_ESIK = 6;
/** Çocuğun elinde olmayan bir günü bekleten görev: şenlik, mevsim dönümü ya da yalnız bir mevsimde yetişen ürün. */
export function gorevBekletirMi(g: GorevTanimi): boolean {
  if (/^(senlik|mevsim)/.test(g.sayac)) return true;
  const urun = g.sayac.startsWith("hasat:") ? g.sayac.slice(6) : "";
  return !!urun && (EKINLER as Record<string, { mevsim?: number }>)[urun]?.mevsim !== undefined;
}
/** Bir görev grubu: `GOREVLER[bas..son)`; `esik` tanesi bitince sonraki grup açılır. */
export interface GorevGrubu { no: number; bas: number; son: number; esik: number }
let grupOnbellek: { n: number; gruplar: GorevGrubu[] } | null = null;
export function gorevGruplari(): GorevGrubu[] {
  if (grupOnbellek && grupOnbellek.n === GOREVLER.length) return grupOnbellek.gruplar;
  const gruplar: GorevGrubu[] = [];
  const ogretici = Math.min(GOREV_OGRETICI, GOREVLER.length);
  for (let i = 0; i < ogretici; i++) gruplar.push({ no: gruplar.length, bas: i, son: i + 1, esik: 1 });
  for (let bas = ogretici; bas < GOREVLER.length; bas += GOREV_GRUP) {
    const son = Math.min(GOREVLER.length, bas + GOREV_GRUP);
    const serbest = GOREVLER.slice(bas, son).filter((g) => !gorevBekletirMi(g)).length;
    gruplar.push({ no: gruplar.length, bas, son, esik: Math.min(GOREV_ESIK, serbest) });
  }
  grupOnbellek = { n: GOREVLER.length, gruplar };
  return gruplar;
}
const grupBiten = (g: GorevGrubu, bitti: ReadonlySet<string>) => {
  let n = 0;
  for (let i = g.bas; i < g.son; i++) if (bitti.has(gorevKimligi(GOREVLER[i]))) n++;
  return n;
};
/** Açılmış grup sayısı: ilk grup hep açık; bir grup eşiğini doldurunca sonraki açılır. */
export function acikGrupSayisi(d: CiftlikDurum, bitti: ReadonlySet<string> = new Set(d.gorevBitti)): number {
  const gs = gorevGruplari();
  if (!gs.length) return 0;
  let n = 1;
  while (n < gs.length && grupBiten(gs[n - 1], bitti) >= gs[n - 1].esik) n++;
  return n;
}
/** Şimdiki grup = açılmış SON grup (çocuğun üzerinde çalıştığı hedefler) ve içinde biten sayısı. */
export function simdikiGrup(d: CiftlikDurum): (GorevGrubu & { biten: number }) | null {
  const bitti = new Set(d.gorevBitti);
  const g = gorevGruplari()[acikGrupSayisi(d, bitti) - 1];
  return g ? { ...g, biten: grupBiten(g, bitti) } : null;
}
/** Açık (ödenebilir) ama bitmemiş görevlerin indisleri, liste sırasıyla. */
export function acikGorevler(d: CiftlikDurum): number[] {
  const bitti = new Set(d.gorevBitti);
  const g = gorevGruplari()[acikGrupSayisi(d, bitti) - 1];
  const acik: number[] = [];
  for (let i = 0; g && i < g.son; i++) if (!bitti.has(gorevKimligi(GOREVLER[i]))) acik.push(i);
  return acik;
}
/** Önceki gruplardan kalanlar: şimdiki gruptan ÖNCEKİ gruplarda bitmemiş (hâlâ açık, bitince öder) görevlerin indisleri. */
export function gerideKalanGorevler(d: CiftlikDurum): number[] {
  const g = simdikiGrup(d);
  return g ? acikGorevler(d).filter((i) => i < g.bas) : [];
}
/**
 * Gösterilen görev (üstteki kutu ve ok) = açık görevlerin bitmemiş İLKİ: hiç seçim yapmayan çocuk eskisi gibi sırayla
 * ilerler, geride görev bırakmaz. Çocuk 📌 ile bir hedef seçtiyse (`gorevTakip`) sıra ORADAN sürer: seçtiği biter,
 * kutu ondan sonrakine geçer; atladıkları (madeni sevmeyenin maden görevi) en sona kalır. Bekleten görev (şenlik, mevsim)
 * yapılacak başka iş varken gösterilmez: ok "yazı bekle" demesin. Hepsi bittiyse -1.
 */
export function aktifGorevIndisi(d: CiftlikDurum): number {
  const acik = acikGorevler(d);
  if (!acik.length) return -1;
  const bas = d.gorevTakip ? GOREVLER.findIndex((g) => gorevKimligi(g) === d.gorevTakip) : -1;
  const sirali = bas > 0 ? [...acik.filter((i) => i >= bas), ...acik.filter((i) => i < bas)] : acik;
  return sirali.find((i) => !gorevBekletirMi(GOREVLER[i])) ?? sirali[0];
}
export function aktifGorev(d: CiftlikDurum): (GorevTanimi & { ilerleme: number }) | null {
  const i = aktifGorevIndisi(d);
  const g = i >= 0 ? GOREVLER[i] : undefined;
  if (!g) return null;
  return { ...g, ilerleme: Math.min(g.hedef, sayacAl(d, g.sayac)) };
}
/** 📌 Çocuk görev penceresinde bir hedef seçti: kutu ve ok onu gösterir, sıra oradan sürer. Seçiliye yine dokunmak seçimi kaldırır. */
export function gorevTakipEt(d: CiftlikDurum, kimlik: string): boolean {
  if (d.gorevTakip === kimlik) { delete d.gorevTakip; return false; }
  if (!acikGorevler(d).some((i) => gorevKimligi(GOREVLER[i]) === kimlik)) return false;
  d.gorevTakip = kimlik;
  return true;
}
export const gorevBittiMi = (d: CiftlikDurum, g: GorevTanimi) => d.gorevBitti.includes(gorevKimligi(g));
/** Bitirilen görev sayısı (listede olmayan eski kimlikler sayılmaz). */
export function bitenGorevSayisi(d: CiftlikDurum): number {
  const bitti = new Set(d.gorevBitti);
  return GOREVLER.filter((g) => bitti.has(gorevKimligi(g))).length;
}

/**
 * Defter, sepetle eşitlenir: sepete giren her ürün defterde olmalı. Ürünlerin çoğu
 * `sepeteEkle` ile girer (o zaten yazar), ama alt modüller (yayla, ritim, kaçan
 * tavuk, elma yağmuru) döngüsel import olmasın diye sepete doğrudan yazar —
 * bu eşitleme onların da defterde HEMEN görünmesini sağlar. Yalnız defterde
 * satırı olan anahtarlar yazılır (sayaç şişmesin).
 */
function defterEsitle(d: CiftlikDurum) {
  for (const a of Object.keys(d.sepet)) {
    if (!((d.sepet[a] ?? 0) > 0)) continue;
    const { urun } = anahtarCoz(a);
    const k = yemekMi(urun) ? `yemek:${urun}` : `urun:${urun}`;
    if (d.defter[k] === undefined && DEFTER_ANAHTARLARI.has(k)) kesfet(d, k);
  }
}

/**
 * Biten görev(ler)i ödüllendirip ilerletir. Bitenleri döndürür. Açık grupların HEPSİNE bakar (sırasız, bkz. kilit kuralı);
 * bir grup eşiğini doldurunca açılan yeni grupta sayacı çoktan dolmuş görevler de aynı çağrıda ödenir.
 */
export function gorevKontrol(d: CiftlikDurum): GorevTanimi[] {
  defterEsitle(d);
  d.sayac.seviye = seviyeOf(d.xp);
  const biten: GorevTanimi[] = [];
  const bitti = new Set(d.gorevBitti);
  const gs = gorevGruplari();
  for (let degisti = gs.length > 0; degisti;) {
    degisti = false;
    const son = gs[acikGrupSayisi(d, bitti) - 1].son;
    for (let i = 0; i < son; i++) {
      const g = GOREVLER[i], k = gorevKimligi(g);
      if (bitti.has(k) || sayacAl(d, g.sayac) < g.hedef) continue;
      d.altin += g.odul;
      xpEkle(d, Math.round(g.odul / 2));
      d.gorevBitti.push(k);
      bitti.add(k);
      biten.push(g);
      degisti = true;
    }
  }
  d.gorev = bitenGorevSayisi(d);
  return biten;
}

/** Soru cevabı sayacı (istatistik). */
export const soruSay = (d: CiftlikDurum) => say(d, "soru");
export const binisSay = (d: CiftlikDurum) => say(d, "binis");

// ---- saat ----------------------------------------------------------------
/** Gün 06:00'da başlar, 24:00'te biter. */
export const saatOf = (saat01: number) => 6 + 18 * Math.min(1, Math.max(0, saat01));
export function saatYazisi(saat01: number): string {
  const s = saatOf(saat01);
  const h = Math.floor(s), m = Math.floor((s - h) * 6) * 10;
  return `${String(h % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// ---- kayıt ---------------------------------------------------------------
export const KAYIT_ANAHTARI = "endlessmum-ciftlik-v1";

/**
 * 💾 KAYIT SÜRÜMÜ VE GÖÇ ZİNCİRİ (`docs/ciftlik-ana-plan.md` §11.1).
 *
 * ⚠️ ESKİDEN `surum !== 1` olan HER kayıt SESSİZCE YENİ OYUNA dönüyordu: sürümü artıran ilk
 * değişiklik bütün çocukların çiftliğini silerdi. Üstelik site güncellenince mağaza sürümü geride
 * kalıyor (aynı hesapta iki ayrı kod sürümü); daha YENİ kodun yazdığı kaydı eski kod "bozuk" sanıp
 * üstüne yeni oyun yazardı. Kurallar:
 *  · Yapı KÖKTEN değişince `KAYIT_SURUM` BİR artırılır ve `GOCLER[eski]` adımı yazılır. Adım eski
 *    kaydı yeniye ÇEVİRİR, hiçbir şeyi silmez. Yalnız alan EKLEMEK sürüm artırmaz (`kayitTamamla`
 *    eksik alanı varsayılanla doldurur).
 *  · Göçten ÖNCE ham kayıt ayrı anahtarda yedeklenir (çağıran taraf yazar: `GOC_YEDEK_EK`).
 *  · DAHA YENİ sürüm (`ileri`): kayda DOKUNULMAZ, oyun açılmaz, "güncelle" ekranı gösterilir.
 *  · Ayrıştırılamayan kayıt (`bozuk`): yeni oyun açılır ama ham hâli yedeklenir (`BOZUK_YEDEK_EK`).
 *  · `bulutKayit.ts`teki çiftlik tanımının `duzey`i bu sayıyla AYNI olmak zorunda (bekçisi var).
 * Bekçi: `ciftlik.test.ts` → "💾 kayıt göçü zinciri" (gerçek eski kayıt fikstürleriyle).
 */
export const KAYIT_SURUM: number = 4;
export type HamKayit = Record<string, unknown>;
/**
 * `GOCLER[n]`: sürüm n kaydını n+1'e çevirir.
 *  · 1 → 2 (21 Kasım 2026, büyük maden `docs/ciftlik-buyuk-maden-plan.md`): maden katı 18×14'ten 40×32'ye
 *    büyüdü; kayıttaki hücre indisleri (`kirilan`, `bocek`, `soruBitti`) eski ızgaranın ve yeni katta BAŞKA
 *    hücreleri gösterirdi. Çevirmek anlamsız (kat yeniden kuruluyor) → YALNIZ madendeki yarım kat sıfırlanır:
 *    çocuk dışarıda başlar, o katın kırılanları boşalır. İlerleme (en derin kat, kazma, Kalp, sandıklar,
 *    çeşme günü, madenler) aynen kalır.
 *  · 2 → 3 (22 Kasım 2026, serbest tarla `docs/ciftlik-serbest-tarla-plan.md`): dikdörtgen tarla ve serbest yatak
 *    kalktı. Çocuk tarlasını KAYBETMEZ: eski `tarlaSeviye` dikdörtgeninin BÜTÜN kareleri temizlenmiş sayılır ve
 *    sürülü olur (ekin, ıslaklık, fıskiye olduğu gibi kalır); eski `arazi` (temizlenen halka kareleri) temiz kümesinde
 *    kalır; yatakların kareleri sürülü kareye çevrilir. Bölge dışındaki yatak (orası artık sürülemez) ve eldeki
 *    yatak: dükkân fiyatı (`EK_TARLA_FIYAT`) altın olarak iade edilir; bölge dışındaki ekin hasat edilebilir kalır.
 *    Bölgenin geri kalanı yeni oyundaki gibi yabanidir. `tarlaSeviye` okunur ama oynanışı etkilemez.
 *  · 3 → 4 (22 Kasım 2026, taşınabilir binalar `docs/ciftlik-binalar-plan.md`): haritadaki sabit kümes, ahır ve ağıl
 *    kalktı; binaları çocuk kurar (`_ciftlikBina.ts`). Kullanıcı: *"Ahırların kayıtlarını silebilirsin, oynayan yok."*
 *    Binalar ve `gelisim` sıfırlanır, hayvanlar ve at silinir (evsiz kalırlardı). İade YOK.
 */
export const GOCLER: Readonly<Record<number, (v: HamKayit) => HamKayit>> = {
  1: (v) => {
    const m = v.magara;
    if (!m || typeof m !== "object" || Array.isArray(m)) return v;
    const { kirilanKat: _eskiKat, ...kalan } = m as Record<string, unknown>;
    return { ...v, magara: { ...kalan, kat: null, kirilan: [], bocek: [], soruBitti: [] } };
  },
  2: (v) => {
    const { ekTarla: hamYatak, ...kalan } = v;
    const sev = v.tarlaSeviye === 3 ? 3 : v.tarlaSeviye === 2 ? 2 : 1;
    const nesne = (o: unknown): Record<string, unknown> => (o && typeof o === "object" && !Array.isArray(o) ? { ...(o as Record<string, unknown>) } : {});
    const kareler = nesne(v.kareler) as Record<string, Partial<Kare>>;
    const anahtarMi = (a: unknown): a is string => typeof a === "string" && /^\d+,\d+$/.test(a);
    const arazi = new Set(Array.isArray(v.arazi) ? v.arazi.filter(anahtarMi) : []);
    const sur = (a: string) => {
      const k = kareler[a];
      if (!k || typeof k !== "object") kareler[a] = { surulu: true, islak: false };
      else if (!k.surulu && !k.fiskiye) kareler[a] = { ...k, surulu: true, islak: !!k.islak };
    };
    const T = TARLA_ALANLARI[sev];
    for (let z = T.z0; z <= T.z1; z++) for (let x = T.x0; x <= T.x1; x++) { const a = kareAnahtari(x, z); arazi.add(a); sur(a); }
    let iade = 0, fiskiyeIade = 0;
    for (const a of new Set(Array.isArray(hamYatak) ? hamYatak.filter(anahtarMi) : [])) {
      const [x, z] = a.split(",").map(Number);
      if (serbestBolgedeMi(x, z)) { arazi.add(a); sur(a); continue; }
      iade += EK_TARLA_FIYAT;
      const k = kareler[a];
      // Bölge dışındaki fıskiyeye artık dokunulamaz (`kareEylemi` null): fıskiye ele geri döner, kare boşalır.
      if (k && typeof k === "object" && k.fiskiye && !k.ekin) { delete kareler[a]; fiskiyeIade++; }
      else if (k && typeof k === "object" && !k.ekin && !k.fiskiye) delete kareler[a];
    }
    const esya = nesne(v.esya);
    if (fiskiyeIade) esya.fiskiye = Math.max(0, Math.floor(Number(esya.fiskiye) || 0)) + fiskiyeIade;
    const eldeki = Math.max(0, Math.floor(Number(esya.yatak) || 0));
    if ("yatak" in esya) delete esya.yatak;
    iade += eldeki * EK_TARLA_FIYAT;
    // Altını olmayan (bozuk) kayıtta alan YAZILMAZ: varsayılan başlangıç altını gelsin (iade yine de eklenir: yalnız iade varsa).
    const altin = Number.isFinite(v.altin) ? (v.altin as number) + iade : iade > 0 ? yeniDurum().altin + iade : undefined;
    // 🌾 "arazi2"yi (eski 12×8 tarla) bitirmiş kayıt yeni "temizle40"ı da bitmiş sayar (zaten 72 kare temizlemişti).
    // ⚠️ YALNIZ göçte: yeni oyunda "arazi2" (60 kare tarla) 40 temizlemeden bitebilir; her açılışta eşlemek ödülü yutardı.
    const ham = Array.isArray(v.diyarBitti) ? v.diyarBitti.filter((x): x is string => typeof x === "string") : null;
    const diyar = ham ? { diyarBitti: [...new Set([...ham, ...ham.flatMap((x) => ESKI_DIYAR_ESI[x] ?? [])])] } : {};
    return { ...kalan, kareler, arazi: [...arazi], esya, ...(altin === undefined ? {} : { altin }), ...diyar };
  },
  3: (v) => ({ ...v, binalar: [], gelisim: { kumes: 0, ahir: 0 }, hayvanlar: [], at: false }),
};
/** 🌾 Serbest tarlayla gelen diyar görevi: eski kimliği bitmiş kayıt onu da bitmiş sayar (ödül ikinci kez verilmesin). */
export const ESKI_DIYAR_ESI: Readonly<Record<string, readonly string[]>> = { arazi2: ["temizle40"] };
/** Göçten önceki ham kaydın yedeği: `<kayıt anahtarı> + GOC_YEDEK_EK + <eski sürüm>`. */
export const GOC_YEDEK_EK = "-goc-yedek-s";
/** Ayrıştırılamayan kaydın ham yedeği. */
export const BOZUK_YEDEK_EK = "-bozuk-yedek";
export type KayitSonucu =
  | { tur: "yok"; durum: CiftlikDurum }
  | { tur: "tamam"; durum: CiftlikDurum }
  | { tur: "goc"; durum: CiftlikDurum; eskiSurum: number }
  | { tur: "ileri"; surum: number }
  | { tur: "bozuk"; durum: CiftlikDurum };

/** Kaydı okur; asla istisna atmaz. `gocler`/`hedef` yalnız bekçiler için değiştirilir. */
export function kayitOku(ham: string | null, gocler: Readonly<Record<number, (v: HamKayit) => HamKayit>> = GOCLER, hedef = KAYIT_SURUM): KayitSonucu {
  if (!ham) return { tur: "yok", durum: yeniDurum() };
  const bozuk = (): KayitSonucu => ({ tur: "bozuk", durum: yeniDurum() });
  let v: HamKayit;
  try {
    const p = JSON.parse(ham) as unknown;
    if (!p || typeof p !== "object" || Array.isArray(p)) return bozuk();
    v = p as HamKayit;
  } catch {
    return bozuk();
  }
  const s = v.surum;
  if (typeof s !== "number" || !Number.isInteger(s) || s < 1 || typeof v.gun !== "number") return bozuk();
  if (s > hedef) return { tur: "ileri", surum: s };
  try {
    for (let su = s; su < hedef; su++) {
      const adim = gocler[su];
      if (!adim) return bozuk();               // zincirde delik: kayda dokunma, yedeğe düşsün
      v = { ...adim(v), surum: su + 1 };       // adım sürümü yazmayı unutsa da zincir ilerler
    }
    const durum = kayitTamamla(v as Partial<CiftlikDurum>, hedef);
    return s < hedef ? { tur: "goc", durum, eskiSurum: s } : { tur: "tamam", durum };
  } catch {
    return bozuk();
  }
}

/**
 * Eski imza (bekçiler ve deneme menüsü): yalnız durumu döndürür. ⚠️ Oyunun AÇILIŞ yolu bunu
 * kullanmaz (`kayitOku`): burada "ileri" kayıt yeni oyun olarak görünür, o yüzden üstüne YAZILMAMALI.
 */
export function kayitCoz(ham: string | null): CiftlikDurum {
  const r = kayitOku(ham);
  return r.tur === "ileri" ? yeniDurum() : r.durum;
}

/** Güncel sürümdeki ham kaydı tam duruma tamamlar (eksik alan = varsayılan; alt modüllerin `*Coz`u). */
function kayitTamamla(v: Partial<CiftlikDurum>, hedef: number): CiftlikDurum {
  {
    const t = yeniDurum();
    const d: CiftlikDurum = { ...t, ...v } as CiftlikDurum;
    d.pitir = { ...t.pitir, ...(v.pitir ?? {}) };
    for (const id of PITIR_IDLERI) {
      const p = d.pitir[id];
      if (!p || !["yok", "misafir", "dost"].includes(p.durum)) { d.pitir[id] = { ...t.pitir[id] }; continue; }
      p.kalp = Math.max(0, Math.min(KALP_AZAMI, Number(p.kalp) || 0));
      if (p.durum === "dost" && p.kalp < DOST_KALP) p.kalp = DOST_KALP;
    }
    d.sayac = { ...(v.sayac ?? {}) };
    // 🍳 Ustalık sayacı olmayan ESKİ kayıt: sırayla pişirmiş çocuğun defterindeki tarifler usta sayılır.
    if ((d.sayac.ritmikPisir ?? 0) > 0 && !Object.keys(d.sayac).some((k) => k.startsWith("usta:"))) {
      for (const y of YEMEK_SIRASI) if ((v.defter ?? {})[`yemek:${y}`] !== undefined) d.sayac[`usta:${y}`] = 1;
    }
    // Görev ilerlemesi: kimlik listesi; yoksa (Kasım 2026 öncesi kayıt) eski 69'luk
    // sıranın ilk `gorev` tanesi bitmiş sayılır.
    if (Array.isArray(v.gorevBitti)) d.gorevBitti = v.gorevBitti.filter((x): x is string => typeof x === "string");
    else d.gorevBitti = ESKI_GOREV_SIRASI_69.slice(0, Math.max(0, Math.min(ESKI_GOREV_SIRASI_69.length, Math.floor(Number(v.gorev) || 0))));
    d.gorev = bitenGorevSayisi(d);
    // 🌉 Köprü baştan sağlam (24 Kasım 2026): onarmamış eski kayıtta da Doğu Adası açık.
    d.kopru = true;
    d.kareler = { ...(v.kareler ?? {}) };
    d.tohum = { ...(v.tohum ?? {}) };
    d.sepet = { ...(v.sepet ?? {}) };
    d.hayvanlar = Array.isArray(v.hayvanlar) ? v.hayvanlar : [];
    d.siparisler = Array.isArray(v.siparisler) ? v.siparisler : [];
    d.satinAlinan = { ...(v.satinAlinan ?? {}) };
    d.esya = { ...(v.esya ?? {}) };
    d.bahce = { ...(v.bahce ?? {}) };
    d.kovanlar = { ...(v.kovanlar ?? {}) };
    d.defter = { ...(v.defter ?? {}) };
    d.aletler = { ...t.aletler, ...(v.aletler ?? {}) };
    d.dekor = { ...(v.dekor ?? {}) };
    d.yapilar = { ...(v.yapilar ?? {}) };
    d.yapiKonum = {};
    for (const [i, k] of Object.entries(v.yapiKonum ?? {})) if (k && Number.isInteger(k.x) && Number.isInteger(k.z)) d.yapiKonum[i] = { x: k.x, z: k.z };
    // 🏗️ Binalar doğrulanır (geçersiz tür düşer, türü başına bir; yeri artık uymayan bina en yakın uygun yere taşınır);
    // `gelisim` onlardan türer. Evi olmayan hayvan ve at kalmaz (göç 3 → 4 zaten siler; bu, bozuk ya da elle yazılmış
    // kayıt içindir).
    // 🔨 `yapim` yoksa (eski kayıt) bina bitmiş sayılır; günü gelmiş yapım açılışta biter.
    d.binalar = binalarDogrula(v.binalar, d.kareler, Number.isFinite(d.gun) ? d.gun : undefined);
    binaYapimBitir(d);
    // 🪙 Bina içi eşyaları: yalnız `true` değerler kalır (bozuk ya da eski kayıtta alan yoksa boş).
    d.binaEsya = Object.fromEntries(Object.entries(v.binaEsya && typeof v.binaEsya === "object" ? v.binaEsya : {}).filter(([, x]) => x === true));
    gelisimEsitle(d);
    d.hayvanlar = d.hayvanlar.filter((h) => !!h && typeof h === "object" && h.tur in HAYVAN_BINASI && binaVarMi(d, HAYVAN_BINASI[h.tur]));
    if (d.at && !binaVarMi(d, "atAhiri")) d.at = false;
    d.gorulenSahne = Array.isArray(v.gorulenSahne) ? [...new Set(v.gorulenSahne.filter((x): x is string => typeof x === "string"))] : [];
    // 💞 Dostluk sahnesi göçü (sürüm artırmaz: yalnız alan ekler ve görülen sahne yazar; eski kod alanı görmezden
    // gelir). Göç anında eşiğe varmış dost Pıtırcığın o ve altındaki sahneleri görüldü; sonra varılanlar oynar.
    if (v.dostSahneGoc !== true) {
      for (const id of PITIR_IDLERI) {
        const p = d.pitir[id];
        if (p.durum !== "dost") continue;
        for (const e of DOST_SAHNE_ESIKLERI) { const k = dostSahneKimligi(id, e); if (p.kalp >= e && !d.gorulenSahne.includes(k)) d.gorulenSahne.push(k); }
      }
      d.dostSahneGoc = true;
    }
    {
      const g = (v.koyGezi && typeof v.koyGezi === "object" ? v.koyGezi : {}) as Partial<CiftlikDurum["koyGezi"]>;
      d.koyGezi = {
        sandik: Array.isArray(g.sandik) ? [...new Set(g.sandik.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < 16))] : [],
        zGun: typeof g.zGun === "number" && g.zGun > 0 ? Math.floor(g.zGun) : 0,
        ziyaret: Array.isArray(g.ziyaret) ? [...new Set(g.ziyaret.filter((k): k is string => typeof k === "string"))] : [],
      };
    }
    d.evKademe = v.evKademe === 3 ? 3 : v.evKademe === 2 ? 2 : 1;
    d.ocak = ocakCoz(v.ocak);
    d.insaat = v.insaat && typeof v.insaat === "object" && typeof v.insaat.id === "string" && Number.isFinite(v.insaat.bitis) ? { id: v.insaat.id, bitis: Math.floor(v.insaat.bitis) } : null;
    // Tarifler: alanı olmayan ESKİ kayıtta o seviyede açık olan tarifler açık kalır (kimse elindekini kaybetmez).
    d.tarifler = Array.isArray(v.tarifler) ? [...new Set(v.tarifler.filter((y): y is string => typeof y === "string" && y in YEMEKLER))]
      : YEMEK_SIRASI.filter((y) => YEMEKLER[y].seviye <= seviyeOf(Number(v.xp) || 0));
    d.bolumOdul = Array.isArray(v.bolumOdul) ? [...new Set(v.bolumOdul.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 12))] : [];
    d.arazi = Array.isArray(v.arazi) ? [...new Set(v.arazi.filter((x): x is string => typeof x === "string" && /^\d+,\d+$/.test(x)))] : [];
    {
      const gunler = (o: unknown): Record<string, number> => {
        const out: Record<string, number> = {};
        if (o && typeof o === "object" && !Array.isArray(o)) for (const [a, g] of Object.entries(o)) if (/^\d+,\d+$/.test(a) && Number.isFinite(g)) out[a] = Math.floor(g as number);
        return out;
      };
      d.ot = gunler(v.ot);
      d.temizGun = gunler(v.temizGun);
    }
    // 🪨 Çok büyük engeller: kayıttaki kararlar; eksik olanlara (eski kayıt) en sonda `devEngelKarar` karar verir.
    d.devEngel = devEngelCoz(v.devEngel);
    d.magara = magaraCoz(v.magara);
    d.maden = { ...(v.maden ?? {}) };
    d.coban = cobanCoz(v.coban);
    d.bahceOyun = bahceOyunCoz(v.bahceOyun);
    d.senlikOyun = senlikOyunCoz(v.senlikOyun);
    d.oyunModu = gecerliMod(v.oyunModu);
    d.koySepet = koySepetCoz(v.koySepet);
    d.orman = ormanCoz(v.orman);
    d.golge = golgeCoz(v.golge);
    d.etkinlik = etkinlikCoz(v.etkinlik);
    d.bulmaca = bulmacaCozKayit(v.bulmaca);
    d.mercan = mercanCoz(v.mercan);
    d.takvim = takvimCoz(v.takvim);
    d.muze = muzeCoz(v.muze, MUZE_HEPSI);
    d.diyarBitti = Array.isArray(v.diyarBitti) ? [...new Set(v.diyarBitti.filter((x): x is string => typeof x === "string" && DIYAR_GOREVLERI.some((g) => g.id === x)))] : [];
    d.kaynak = kaynakCoz(v.kaynak);
    d.onarim = Array.isArray(v.onarim) ? [...new Set(v.onarim.filter((x): x is string => typeof x === "string"))] : [];
    if (![1, 2, 3, 4].includes(d.aletler.balta)) d.aletler.balta = 1;
    // Enerji: eski kayıtta yok → dolu çubuk. Değer, yıldızlar okunduktan SONRA azamiye kırpılır.
    d.enerji = enerjiCoz(v.enerji, Number.POSITIVE_INFINITY);
    if (!v.enerji) d.enerji.deger = enerjiAzamiD(d);
    d.enerji.deger = Math.min(d.enerji.deger, enerjiAzamiD(d));
    if (typeof d.saman !== "number" || !(d.saman >= 0)) d.saman = 0;
    if (d.senlikAv && (typeof d.senlikAv.gun !== "number" || !Array.isArray(d.senlikAv.bulunan))) d.senlikAv = null;
    if (d.kesif && (typeof d.kesif.gun !== "number" || !Array.isArray(d.kesif.bulunan))) d.kesif = null;
    if (d.gunluk && (typeof d.gunluk.gun !== "number" || !Array.isArray(d.gunluk.isler))) d.gunluk = null;
    // Eski kayıt: "büyük kova" bayrakla tutuluyordu.
    if (d.satinAlinan.kova && d.aletler.kova < 2) d.aletler.kova = 2;
    if (!["gunes", "yagmur", "kar"].includes(d.hava)) d.hava = "gunes";
    if (d.havaTahmin && (typeof d.havaTahmin.gun !== "number" || !["gunes", "yagmur", "kar"].includes(d.havaTahmin.hava))) d.havaTahmin = undefined;
    if (![1, 2, 3].includes(d.tarlaSeviye)) d.tarlaSeviye = 1;
    d.saat = Math.min(0.98, Math.max(0, Number(d.saat) || 0));
    // 👷 Marangoz'un engel işleri (alan yoksa iş yok); günü gelmiş iş açılışta biter (ödül kaynak okunduktan sonra).
    d.devEngelIs = devEngelIsCoz(v.devEngelIs, d.devEngel, d.gun);
    devEngelAcilisBitir(d);
    // 🌿 Eski kayıt (24 Kasım 2026'dan önce bina yabaniyi yalnız örtüyordu): her binanın alanındaki (bina, şerit, bahçe
    // çiti, giriş; yapımı sürenler dahil) küçük yabani bir kez temizlenir; ödül yok. Yabani zaten örtülüydü: yürünürlük
    // değişmez. Sonraki açılışlarda temizlenecek şey kalmaz (yapılan iş yok).
    for (const b of d.binalar) binaYerTemizle(d, b.tur);
    // 🪨 Eski kayıt: çok büyük engel karelerinde tarla, bina, bahçe varsa ya da bir yolu keserse o kayıtta çıkmaz (kalıcı).
    devEngelKarar(d);
    d.surum = hedef;
    return d;
  }
}

// ---- Köy Sepetleri (Paket G; tablolar `_ciftlikSepet.ts`) -----------------------
/** Defterdeki "önek" kayıt sayısı (farklı su canlısı, orman hayvanı, yemek…). */
export const defterSayisi = (d: CiftlikDurum, onek: string) => Object.keys(d.defter).filter((k) => k.startsWith(onek)).length;
/** Bu parça şu an verilebilir mi (elde yeterli var / defter yeterli). */
export function sepetParcaHazirMi(d: CiftlikDurum, p: SepetParca): boolean {
  if (p.tur === "urun") return eldekiAdet(d, p.id as UrunId) >= p.adet;
  if (p.tur === "maden") return (d.maden[p.id] ?? 0) >= p.adet;
  return defterSayisi(d, p.onek) >= p.adet;
}
/** Parçanın ilerlemesi (ekranda çubuk için): [elde, gereken]. */
export function sepetParcaIlerleme(d: CiftlikDurum, p: SepetParca): [number, number] {
  const el = p.tur === "urun" ? eldekiAdet(d, p.id as UrunId) : p.tur === "maden" ? d.maden[p.id] ?? 0 : defterSayisi(d, p.onek);
  return [Math.min(el, p.adet), p.adet];
}
export interface SepetSonuc { sepetTamam: boolean; sepetOdul: number; oda: KoyOdasi | null; odaOdul: number; kahraman: boolean }
/**
 * Sepete bir parça koy: ürün/maden harcanır, defter parçası yalnız işaretlenir. Sepet dolunca
 * ödül; oda dolunca açılış + oda ödülü; dört oda dolunca Köy Kahramanı. Parça zaten konmuşsa,
 * sepet zaten tamamsa ya da elde yoksa hiçbir şey olmaz (null).
 */
export function sepetParcaKoy(d: CiftlikDurum, sepetId: string, i: number): SepetSonuc | null {
  const s = KOY_SEPETLERI.find((x) => x.id === sepetId);
  const k = d.koySepet;
  if (!s || i < 0 || i >= s.parcalar.length || sepetTamamMi(k, s)) return null;
  const konan = k.konan[s.id] ?? [];
  if (konan.includes(i)) return null;
  const p = s.parcalar[i];
  if (!sepetParcaHazirMi(d, p)) return null;
  if (p.tur === "urun") harca(d, p.id as UrunId, p.adet);
  else if (p.tur === "maden") d.maden[p.id] = (d.maden[p.id] ?? 0) - p.adet;
  k.konan[s.id] = [...konan, i];
  say(d, "sepetParca");
  const sonuc: SepetSonuc = { sepetTamam: false, sepetOdul: 0, oda: null, odaOdul: 0, kahraman: false };
  if (!sepetTamamMi(k, s)) return sonuc;
  sonuc.sepetTamam = true; sonuc.sepetOdul = s.odul;
  kazan(d, s.odul); xpEkle(d, 15); say(d, "koySepeti");
  const oda = KOY_ODALARI.find((o) => o.sepetler.includes(s))!;
  if (odaTamamMi(k, oda) && !k.odalar.includes(oda.id)) {
    k.odalar.push(oda.id);
    sonuc.oda = oda; sonuc.odaOdul = ODA_ODUL;
    kazan(d, ODA_ODUL); xpEkle(d, 40); say(d, "koyOdasi");
    if (oda.acilis === "kova" && d.aletler.kova < 3) { d.aletler.kova = 3; d.kovaKapasite = 60; d.kovaSu = 60; d.satinAlinan.kova3 = true; }
    if (oda.acilis !== "sera" && KAHRAMAN_ODALARI.every((o) => k.odalar.includes(o.id))) { sonuc.kahraman = true; kazan(d, KOY_KAHRAMANI_ODUL); yildizMeyvesiVer(d, "kahraman"); }
  }
  return sonuc;
}

// ---- Fısıltı Ormanı (Paket H) ---------------------------------------------------
/** Ürkek hayvanı gördün (yanına gelip durdun): adı söylenir, deftere yazılır. Günde bir kez. */
export function ormanHayvanGor(d: CiftlikDurum, id: OrmanHayvanId): { yeni: boolean; altin: number } | null {
  const od = ormanBugun(d.orman, d.gun);
  if (od.gorulen.includes(id)) return null;
  od.gorulen.push(id);
  const yeni = kesfet(d, `orman:${id}`);
  const altin = yeni ? ORMAN_ODUL.yeniHayvan : ORMAN_ODUL.hayvan;
  kazan(d, altin);
  xpEkle(d, 4);
  say(d, "ormanHayvan");
  return { yeni, altin };
}
/** Hayvan kaçtı (üstüne koşuldu). Kaçtığı kez sayısını döndürür; `KACIS_AZAMI`dan sonra kaçmaz. */
export function ormanKacti(d: CiftlikDurum, id: OrmanHayvanId): number {
  const od = ormanBugun(d.orman, d.gun);
  od.kacis[id] = Math.min(KACIS_AZAMI, (od.kacis[id] ?? 0) + 1);
  return od.kacis[id]!;
}
export const ormanKacabilirMi = (d: CiftlikDurum, id: OrmanHayvanId) => (ormanBugun(d.orman, d.gun).kacis[id] ?? 0) < KACIS_AZAMI;
/** Ormanda toplama (mantar sepete, çiçek/kozalak altın). */
export function ormanTopla(d: CiftlikDurum, o: Orman, i: number): { tur: OrmanToplamaTur; altin: number } | null {
  const od = ormanBugun(d.orman, d.gun);
  const t = o.toplama[i];
  if (!t || od.toplanan.includes(i)) return null;
  od.toplanan.push(i);
  say(d, "ormanTopla");
  if (t.tur === "mantar") { sepeteEkle(d, "mantar", 1); xpEkle(d, 2); return { tur: t.tur, altin: 0 }; }
  const altin = t.tur === "kozalak" ? ORMAN_ODUL.kozalak : ORMAN_ODUL.cicek;
  kazan(d, altin);
  xpEkle(d, t.tur === "kozalak" ? 8 : 2);
  return { tur: t.tur, altin };
}
/** Bilge Baykuş: günde bir soru. Yanlış cevap da küçük ödül alır (ceza yok). */
export function baykusOdul(d: CiftlikDurum, sonuc: "dogru" | "yanlis" | "sorusuz"): { altin: number; yeni: boolean } | null {
  const od = ormanBugun(d.orman, d.gun);
  if (od.baykus) return null;
  od.baykus = true;
  const yeni = kesfet(d, "orman:baykus");
  const altin = sonuc === "dogru" ? ORMAN_ODUL.baykusDogru : sonuc === "yanlis" ? ORMAN_ODUL.baykusYanlis : ORMAN_ODUL.baykusSorusuz;
  kazan(d, altin);
  xpEkle(d, sonuc === "dogru" ? 12 : 4);
  say(d, "baykus");
  return { altin, yeni };
}
export const baykusBugunMu = (d: CiftlikDurum) => ormanBugun(d.orman, d.gun).baykus;

// ---- Gölge Mağarası + Ateşböceği Korusu (Paket I) ---------------------------------
const tozEkle = (d: CiftlikDurum, n: number) => { d.maden.isik = (d.maden.isik ?? 0) + n; };
/** Gölgecik fenerle dost oldu: ✨ ışık tozu (Büyük Gölge'de fazlası + bir kerelik altın). */
export function golgeDostEt(d: CiftlikDurum, buyuk: boolean): { toz: number; altin: number } {
  const toz = buyuk ? TOZ_ODUL.buyuk : TOZ_ODUL.kucuk;
  tozEkle(d, toz);
  d.golge.dost++;
  say(d, "golgeDost");
  xpEkle(d, buyuk ? 30 : 4);
  let altin = 0;
  if (buyuk && !d.golge.buyuk) { d.golge.buyuk = true; altin = 150; kazan(d, altin); }
  return { toz, altin };
}
/** Soru kapısı (5. ve 10. kat): yanlış cevap da kapıyı açar (ceza yok), yalnız az toz. */
export function golgeSoruOdul(d: CiftlikDurum, dogru: boolean): number {
  const toz = dogru ? TOZ_ODUL.soruDogru : TOZ_ODUL.soruYanlis;
  tozEkle(d, toz);
  xpEkle(d, dogru ? 8 : 3);
  return toz;
}
/** Merdivenden indi: kat geçildi. Son kat: büyük ödül. */
export function golgeKatGecti(d: CiftlikDurum, kat: number): { sonKat: boolean; altin: number; toz: number } {
  d.golge.enDerin = Math.max(d.golge.enDerin, Math.min(GOLGE_KAT_SAYISI, kat));
  say(d, "golgeKat");
  xpEkle(d, 6);
  if (kat < GOLGE_KAT_SAYISI) return { sonKat: false, altin: 0, toz: 0 };
  tozEkle(d, TOZ_ODUL.sonKat);
  kazan(d, SON_KAT_ALTIN);
  say(d, "golgeSon");
  return { sonKat: true, altin: SON_KAT_ALTIN, toz: TOZ_ODUL.sonKat };
}
/** Ateşböceği Korusu: bir böceği kavanoza al (günde KORU_BOCEK tane). */
export function koruTopla(d: CiftlikDurum, i: number): number | null {
  const k = koruBugun(d.golge, d.gun);
  if (i < 0 || i >= KORU_BOCEK || k.toplanan.includes(i)) return null;
  k.toplanan.push(i);
  tozEkle(d, KORU_TOZ.bocek);
  xpEkle(d, 1);
  say(d, "atesbocegi");
  return KORU_TOZ.bocek;
}
/** Işık Pınarı: günde bir sesli soru (yanlışta da ödül). */
export function pinarOdul(d: CiftlikDurum, sonuc: "dogru" | "yanlis" | "sorusuz"): number | null {
  const k = koruBugun(d.golge, d.gun);
  if (k.pinar) return null;
  k.pinar = true;
  const toz = sonuc === "dogru" ? KORU_TOZ.pinarDogru : sonuc === "yanlis" ? KORU_TOZ.pinarYanlis : KORU_TOZ.pinarSorusuz;
  tozEkle(d, toz);
  xpEkle(d, sonuc === "dogru" ? 8 : 3);
  say(d, "pinar");
  return toz;
}
export const pinarBugunMu = (d: CiftlikDurum) => koruBugun(d.golge, d.gun).pinar;

// ---- Etkinlik günleri (Paket J) -------------------------------------------------
export const etkinlikGunuMu = (gun: number) => mevsimGunu(gun) === ETKINLIK_GUNU;
/** Bugün etkinlik günüyse: hangisi ve günün durumu (gün dönünce sıfırlanır). */
export function gununEtkinligi(d: CiftlikDurum): { e: Etkinlik; durum: EtkinlikDurum } | null {
  if (!etkinlikGunuMu(d.gun)) return null;
  if (d.etkinlik.gun !== d.gun) d.etkinlik = { gun: d.gun, bulunan: [], odul: false };
  return { e: ETKINLIKLER[mevsimOf(d.gun)], durum: d.etkinlik };
}
/** Bir parça bulundu (kurdele, şişe, fener, yıldız). Hepsi bulununca günün ödülü. */
export function etkinlikBul(d: CiftlikDurum, i: number): { bitti: boolean; altin: number } | null {
  const g = gununEtkinligi(d);
  if (!g || i < 0 || i >= ETKINLIK_SAYI || g.durum.bulunan.includes(i)) return null;
  g.durum.bulunan.push(i);
  kazan(d, ETKINLIK_ODUL.parca);
  xpEkle(d, 1);
  say(d, "etkinlikParca");
  if (g.durum.bulunan.length < ETKINLIK_SAYI || g.durum.odul) return { bitti: false, altin: ETKINLIK_ODUL.parca };
  g.durum.odul = true;
  kazan(d, ETKINLIK_ODUL.hepsi);
  xpEkle(d, 15);
  say(d, "etkinlik");
  return { bitti: true, altin: ETKINLIK_ODUL.parca + ETKINLIK_ODUL.hepsi };
}

// ---- Taş Bahçesi (Paket L) --------------------------------------------------------
/** Oda çözüldü (kapı açıldı). İlk çözüm ödül verir; on ikisi bitince kupa. Tekrar ödülsüz. */
export function bulmacaCozuldu(d: CiftlikDurum, no: number): { ilk: boolean; altin: number; kupa: boolean } {
  const b = d.bulmaca;
  if (no < 0 || no >= ODA_SAYISI || b.cozulen.includes(no)) return { ilk: false, altin: 0, kupa: false };
  b.cozulen.push(no);
  b.cozulen.sort((x, y) => x - y);
  // 🦉 Günün yeni oda sayısı (`BAHCE_GUNLUK`, `bahceBugunBittiMi`).
  if (b.gun !== d.gun) { b.gun = d.gun; b.bugun = 0; }
  b.bugun = (b.bugun ?? 0) + 1;
  let altin = BAHCE_ODA_ODUL(no);
  kazan(d, altin);
  xpEkle(d, 6 + no);
  say(d, "bulmaca");
  let kupa = false;
  if (b.cozulen.length === ODA_SAYISI && !b.kupa) { b.kupa = true; kupa = true; kazan(d, BAHCE_KUPA); altin += BAHCE_KUPA; yildizMeyvesiVer(d, "bulmaca"); }
  return { ilk: true, altin, kupa };
}
/**
 * 🦉 YARININ HAVASI (Taş Bahçesi'nde günün iki odası bitince baykuş söyler): yarın için kuralla (`gunuBitir` ile aynı)
 * bir kez belirlenir ve kayda yazılır; ertesi sabah gerçekten o olur. Aynı gün yine sorulursa aynısı döner.
 */
export function yarinHavasi(d: CiftlikDurum, rng: () => number = Math.random): "gunes" | "yagmur" | "kar" {
  const gun = d.gun + 1;
  if (d.havaTahmin?.gun === gun) return d.havaTahmin.hava;
  const hava = gun >= 3 && rng() < YAGIS_SANS ? (mevsimOf(gun) === 3 ? "kar" : "yagmur") : "gunes";
  d.havaTahmin = { gun, hava };
  return hava;
}
/** Soru kapısı: yanlışta da açılır; doğruysa ek altın. */
export function bulmacaSoruOdul(d: CiftlikDurum, dogru: boolean): number {
  if (!dogru) return 0;
  kazan(d, BAHCE_SORU);
  xpEkle(d, 5);
  return BAHCE_SORU;
}

// ---- Mercan Koyu (Paket K) --------------------------------------------------------
/** Çöp toplandı. Bir yerin üç çöpü bitince mercan KALICI iyileşir; dördü → koy ödülü. */
export function copTopla(d: CiftlikDurum, yer: number, k: number): { iyilesti: boolean; koy: boolean; altin: number } | null {
  const m = d.mercan, no = copNo(yer, k);
  if (yer < 0 || yer >= MERCAN_YERLERI.length || k < 0 || k > 2 || m.cop.includes(no)) return null;
  m.cop.push(no);
  let altin = MERCAN_ODUL.cop;
  kazan(d, altin);
  xpEkle(d, 1);
  say(d, "cop");
  let iyilesti = false, koy = false;
  if ([0, 1, 2].every((i) => m.cop.includes(copNo(yer, i))) && !m.iyi.includes(yer)) {
    m.iyi.push(yer);
    iyilesti = true;
    kazan(d, MERCAN_ODUL.iyilesen); altin += MERCAN_ODUL.iyilesen;
    xpEkle(d, 10);
    say(d, "mercan");
    if (m.iyi.length === MERCAN_YERLERI.length && !m.koy) { m.koy = true; koy = true; kazan(d, MERCAN_ODUL.koy); altin += MERCAN_ODUL.koy; yildizMeyvesiVer(d, "mercan"); }
  }
  return { iyilesti, koy, altin };
}
/** Resifte bir canlıyı tanıdın (yanına yüzdün): günde bir kez; ilk görüş deftere. */
export function resifTani(d: CiftlikDurum, id: ResifCanli): { yeni: boolean; altin: number } | null {
  const m = d.mercan;
  if (m.gun !== d.gun) { m.gun = d.gun; m.tanilan = []; }
  if (m.tanilan.includes(id)) return null;
  m.tanilan.push(id);
  const yeni = kesfet(d, `canli:${id}`);
  const altin = yeni ? MERCAN_ODUL.yeniCanli : MERCAN_ODUL.canli;
  kazan(d, altin);
  xpEkle(d, 2);
  say(d, "resif");
  return { yeni, altin };
}

// ---- Doğum günleri (Paket M) --------------------------------------------------------
/** Bugün kimin doğum günü (yoksa null). */
export function dogumGunuOlan(gun: number): PitirId | null {
  const m = mevsimOf(gun), g = mevsimGunu(gun);
  return PITIR_IDLERI.find((id) => DOGUM_GUNLERI[id].mevsim === m && DOGUM_GUNLERI[id].gun === g) ?? null;
}
export const dogumGunuMu = (gun: number, id: PitirId) => dogumGunuOlan(gun) === id;
/**
 * Doğum gününde sevdiği şeyi verdin (besle'den SONRA çağrılır): bir kalp DAHA (günlük sınırın
 * üstüne) + altın. Doğum günü başına bir kez.
 */
export function dogumGunuBonus(d: CiftlikDurum, id: PitirId): { kalp: boolean; altin: number } | null {
  const p = d.pitir[id];
  if (!dogumGunuMu(d.gun, id) || p.durum === "yok" || d.takvim.dg[id] === d.gun) return null;
  d.takvim.dg[id] = d.gun;
  let kalp = false;
  if (p.durum === "dost" && p.kalp < KALP_AZAMI) {
    p.kalp += 1;
    kalp = true;
    if (p.kalp === 5) say(d, "kalp5");
    if (p.kalp === 8) say(d, "kalp8");
    if (p.kalp === KALP_AZAMI) { say(d, "kalp10"); d.altin += EN_IYI_DOST_ODUL; yildizMeyvesiVer(d, "enIyiDost"); }
  } else if (p.durum === "misafir") kalp = kalpVer(d, id) !== null;
  kazan(d, DOGUM_GUNU_ALTIN);
  xpEkle(d, 10);
  say(d, "dogumGunu");
  return { kalp, altin: DOGUM_GUNU_ALTIN };
}

// ---- Gezgin Tüccar (Paket M) --------------------------------------------------------
export const tuccarGunuMu = (gun: number) => TUCCAR_GUNLERI.includes(mevsimGunu(gun)) && !senlikMi(gun);
export type TuccarVer =
  | { tur: "tohum"; ekin: EkinId; adet: number }
  | { tur: "maden"; id: MadenId; adet: number }
  | { tur: "kolye"; adet: number }
  | { tur: "surpriz" };
export interface TuccarTeklif { no: number; ikon: string; ad: string; adEn: string; fiyat: number; ver: TuccarVer }
/** Günün dört teklifi (gün tohumuyla — aynı gün hep aynı; mevsim DIŞI tohum asıl çekici). */
export function tuccarTeklifleri(d: CiftlikDurum): TuccarTeklif[] {
  const rng = tohumluRastgele(d.gun * 911 + 7);
  const sev = seviyeOf(d.xp), mev = mevsimOf(d.gun);
  const disi = EKIN_SIRASI.filter((e) => EKINLER[e].mevsim !== undefined && EKINLER[e].mevsim !== mev && EKINLER[e].seviye <= sev + 2);
  const havuz: Array<Omit<TuccarTeklif, "no">> = [];
  if (disi.length) {
    const e = disi[Math.floor(rng() * disi.length)];
    havuz.push({ ikon: EKINLER[e].ikon, ad: `${EKINLER[e].ad} tohumu ×3 (mevsimi değil!)`, adEn: `${tohumAdiEn(e)} ×3 (not in season!)`, fiyat: Math.ceil((EKINLER[e].tohumFiyat * 3 * 1.5) / 5) * 5, ver: { tur: "tohum", ekin: e, adet: 3 } });
  }
  const kristal = (Object.keys(KRISTALLER) as MadenId[])[Math.floor(rng() * Object.keys(KRISTALLER).length)];
  havuz.push({ ikon: madenIkon(kristal), ad: `${madenAd(kristal)} ×2`, adEn: `${madenAdEn(kristal)} ×2`, fiyat: 70, ver: { tur: "maden", id: kristal, adet: 2 } });
  havuz.push({ ikon: "✨", ad: "Işık tozu ×3", adEn: `${madenAdEn("isik")} ×3`, fiyat: 90, ver: { tur: "maden", id: "isik", adet: 3 } });
  havuz.push({ ikon: "💍", ad: "Kristal yüzük (her Pıtırcık sever)", adEn: "Crystal ring (every Pıtırcık loves it)", fiyat: 120, ver: { tur: "kolye", adet: 1 } });
  havuz.push({ ikon: "🎁", ad: "Sürpriz kutu (3 tohum)", adEn: "Surprise box (3 seeds)", fiyat: 60, ver: { tur: "surpriz" } });
  for (let i = havuz.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [havuz[i], havuz[j]] = [havuz[j], havuz[i]]; }
  return havuz.slice(0, TUCCAR_TEKLIF_SAYI).map((t, no) => ({ ...t, no }));
}
export const tuccardanAlindiMi = (d: CiftlikDurum, no: number) => d.takvim.tuccar.gun === d.gun && d.takvim.tuccar.alinan.includes(no);
/** Teklifi al (her teklif günde bir). Sürpriz kutunun içi döner. */
export function tuccardanAl(d: CiftlikDurum, no: number, rng: () => number = Math.random): { ikonlar: string[] } | null {
  if (!tuccarGunuMu(d.gun)) return null;
  const t = tuccarTeklifleri(d)[no];
  if (!t || tuccardanAlindiMi(d, no) || d.altin < t.fiyat) return null;
  if (d.takvim.tuccar.gun !== d.gun) d.takvim.tuccar = { gun: d.gun, alinan: [] };
  d.takvim.tuccar.alinan.push(no);
  d.altin -= t.fiyat;
  say(d, "tuccar");
  const v = t.ver;
  if (v.tur === "tohum") { d.tohum[v.ekin] = (d.tohum[v.ekin] ?? 0) + v.adet; return { ikonlar: [EKINLER[v.ekin].ikon] }; }
  if (v.tur === "maden") { d.maden[v.id] = (d.maden[v.id] ?? 0) + v.adet; return { ikonlar: [madenIkon(v.id)] }; }
  if (v.tur === "kolye") { d.esya.kolye = (d.esya.kolye ?? 0) + v.adet; return { ikonlar: ["💍"] }; }
  const ikonlar: string[] = [];
  for (let i = 0; i < 3; i++) { const e = uygunTohum(d, rng); d.tohum[e] = (d.tohum[e] ?? 0) + 1; ikonlar.push(EKINLER[e].ikon); }
  return { ikonlar };
}

// ---- Denizanası Gecesi + Balık Derbisi (Paket N) -------------------------------------
export const denizanasiGecesiMi = (gun: number) => mevsimOf(gun) === DENIZANASI_GUNU.mevsim && mevsimGunu(gun) === DENIZANASI_GUNU.gun;
export const denizanasiVakti = (d: CiftlikDurum) => denizanasiGecesiMi(d.gun) && d.saat >= DENIZANASI_SAAT;
/** İskelenin ucunda denizanası göçünü izledin: bir kez ödül + deftere denizanası. */
export function denizanasiIzle(d: CiftlikDurum): { altin: number; yeni: boolean } | null {
  if (!denizanasiVakti(d) || d.takvim.dz === d.gun) return null;
  d.takvim.dz = d.gun;
  const yeni = kesfet(d, "canli:denizanasi");
  kazan(d, DENIZANASI_ODUL);
  xpEkle(d, 10);
  say(d, "denizanasiGecesi");
  return { altin: DENIZANASI_ODUL, yeni };
}
export const derbiGunuMu = (gun: number) => (DERBI_MEVSIMLERI as readonly number[]).includes(mevsimOf(gun)) && mevsimGunu(gun) === DERBI_GUNU;
/** Derbi günü bir canlı tutuldu: etiketli mi; üç etiket → ödül (bir kez). */
export function derbiTutus(d: CiftlikDurum, rng: () => number = Math.random): { etiket: boolean; sayi: number; odul: number } | null {
  if (!derbiGunuMu(d.gun)) return null;
  if (d.takvim.derbi.gun !== d.gun) d.takvim.derbi = { gun: d.gun, etiket: 0, odul: false };
  const b = d.takvim.derbi;
  if (b.odul || rng() >= DERBI_ETIKET_OLASILIK) return { etiket: false, sayi: b.etiket, odul: 0 };
  b.etiket = Math.min(DERBI_HEDEF, b.etiket + 1);
  say(d, "derbiEtiket");
  if (b.etiket < DERBI_HEDEF) return { etiket: true, sayi: b.etiket, odul: 0 };
  b.odul = true;
  kazan(d, DERBI_ODUL);
  xpEkle(d, 12);
  return { etiket: true, sayi: b.etiket, odul: DERBI_ODUL };
}

// ---- ⚡ Enerji + yemek güçleri (dengeleme turu; kurallar `_ciftlikEnerji.ts`) -------------------
/** ⛲ Meydan Çeşmesi'nin her sabah verdiği yıldız. */
export const CESME_SABAH_YILDIZ = 1;
/** 🏮 Yol Feneri onarıldıysa azami enerji kalıcı +10 (`_ciftlikOnarim.ts`). */
export const FENER_ENERJI = 10;
/** 🏠 Ev büyüdükçe daha iyi dinlenilir: her kademe azami enerjiye bu kadar ekler; masa da o kat hızlı dinlendirir. */
export const EV_ENERJI = 15;
export const enerjiAzamiD = (d: CiftlikDurum) => enerjiAzami(seviyeOf(d.xp), d.enerji.yildiz.length) + (d.onarim.includes("fener") ? FENER_ENERJI : 0) + (d.evKademe - 1) * EV_ENERJI;
/** Etkin yemek gücü (süresi geçtiyse yok). */
export function aktifGuc(d: CiftlikDurum): GucTur | null {
  const g = d.enerji.guc;
  return g && d.gun + d.saat < g.bitis ? g.tur : null;
}
export const enerjiMaliyetiD = (d: CiftlikDurum, is: EnerjiIs) => isMaliyeti(is, d.oyunModu, seviyeOf(d.xp), aktifGuc(d) === "dinc");
/** Bu iş yapılabilir mi (Sakin'de hep; Macera/Kahraman'da yeterli enerji varsa). */
export const enerjiYeterMi = (d: CiftlikDurum, is: EnerjiIs) => !isDururMu(d.oyunModu) || d.enerji.deger + 1e-9 >= enerjiMaliyetiD(d, is);
/**
 * İşin enerjisini harca. Yetmiyorsa (Macera/Kahraman) false — iş yapılmaz, zarar yok.
 * `zorla`: iş zaten oldu (yakalanan balık) — çubuk 0'ın altına inmez, reddedilmez.
 */
export function enerjiHarca(d: CiftlikDurum, is: EnerjiIs, zorla = false): boolean {
  if (!zorla && !enerjiYeterMi(d, is)) return false;
  const m = enerjiMaliyetiD(d, is);
  d.enerji.deger = Math.max(0, d.enerji.deger - m);
  say(d, "enerji", m);
  return true;
}
export const yorgunMu = (d: CiftlikDurum) => d.enerji.deger <= 1e-6;
/** Yenebilir mi: yemekler, ekinler, meyveler, elma, süt, bal (çiğ yumurta ve yün değil). */
export function yenebilirMi(u: UrunId): boolean {
  if (u === "yumurta" || u === "yun" || u === "saman") return false;
  return u in URUNLER;
}
/**
 * Bir lokmanın enerjisi. Çiğ ürün fiyatından; pişmiş yemek tarifin seviyesinden AMA en az
 * malzemelerinin toplamının 1.25 katı — ⚠️ pişirmek HER ZAMAN kârlı olmalı (yoksa çocuk
 * malzemeyi çiğ yer, mutfak yine "işe yaramaz" olurdu; bekçisi var). Pizza gibi yemekten
 * yapılan yemeklerde zincir boyunca toplanır.
 */
export function yemekEnerjiDegeri(u: UrunId): number {
  if (!(u in YEMEKLER)) return cigEnerjisi(URUNLER[u].fiyat);
  const y = YEMEKLER[u as YemekId];
  const malzeme = Object.entries(y.malzeme).reduce((t, [m, n]) => t + (n ?? 0) * yemekEnerjiDegeri(m as UrunId), 0);
  return Math.max(yemekEnerjisi(y.seviye), Math.ceil(malzeme * 1.25));
}
export const yemekGucuOf = (u: UrunId): GucTur | null => (u in YEMEKLER ? YEMEK_GUCU[u as YemekId] : null);
/**
 * Sepetten bir şey ye. Enerji azamiyi geçmez ama pişmiş yemek GÜCÜNÜ yine verir (tam çubukla
 * yenen yemek boşa gitmesin). Yeni güç eskisinin yerine geçer (Stardew: tek yemek tamponu).
 */
export function ye(d: CiftlikDurum, anahtar: string): { enerji: number; guc: GucTur | null } | null {
  if ((d.sepet[anahtar] ?? 0) <= 0) return null;
  const u = anahtarCoz(anahtar).urun;
  if (!yenebilirMi(u)) return null;
  d.sepet[anahtar]--;
  if (d.sepet[anahtar] <= 0) delete d.sepet[anahtar];
  const once = d.enerji.deger;
  d.enerji.deger = Math.min(enerjiAzamiD(d), once + yemekEnerjiDegeri(u));
  const guc = yemekGucuOf(u);
  if (guc) d.enerji.guc = { tur: guc, bitis: d.gun + d.saat + GUC_SURE };
  say(d, "ye");
  if (guc) say(d, "yemekGucu");
  return { enerji: d.enerji.deger - once, guc };
}
/** Masada oturmak çubuğu yavaşça doldurur (saniye başına). */
export function oturDinlen(d: CiftlikDurum, sn: number): number {
  const once = d.enerji.deger;
  d.enerji.deger = Math.min(enerjiAzamiD(d), once + OTUR_DOLUM_SN * d.evKademe * Math.max(0, sn));
  return d.enerji.deger - once;
}
/** ⭐ Yıldız meyvesi: büyük bir işin ilk bitişi azami enerjiyi kalıcı büyütür (her kaynak bir kez). */
export function yildizMeyvesiVer(d: CiftlikDurum, kaynak: YildizKaynak): boolean {
  if (d.enerji.yildiz.includes(kaynak)) return false;
  d.enerji.yildiz.push(kaynak);
  d.enerji.deger = Math.min(enerjiAzamiD(d), d.enerji.deger + YILDIZ_MEYVESI);
  say(d, "yildizMeyvesi");
  return true;
}

// ---- 🏛️ Koleksiyon salonu (müze) — yerleşim `_ciftlikMuze.ts` -------------------------------
export const MUZE_SALONLARI: Record<MuzeSalonId, string[]> = {
  urun: [...EKIN_SIRASI, ...MEYVE_SIRASI, "elma", "yumurta", "sut", "yun", "bal"],
  tas: ["mavi", "pembe", "sari", "beyaz", "bakir", "gumus", "altin", "isik"],
  yemek: [...YEMEK_SIRASI],
};
export const MUZE_HEPSI: string[] = [...MUZE_SALONLARI.urun, ...MUZE_SALONLARI.tas, ...MUZE_SALONLARI.yemek];
export const MUZE_TOPLAM = MUZE_HEPSI.length;
export const muzeSalonOf = (id: string): MuzeSalonId => (MUZE_SALONLARI.tas.includes(id) ? "tas" : MUZE_SALONLARI.yemek.includes(id) ? "yemek" : "urun");
export const muzeIkon = (id: string) => (muzeSalonOf(id) === "tas" ? madenIkon(id as MadenId) : URUNLER[id as UrunId]?.ikon ?? "❓");
export const muzeAd = (id: string) => (muzeSalonOf(id) === "tas" ? madenAd(id as MadenId) : URUNLER[id as UrunId]?.ad ?? id);
/** 🌐 `muzeAd`'ın İngilizcesi. */
export const muzeAdEn = (id: string) => (muzeSalonOf(id) === "tas" ? madenAdEn(id as MadenId) : URUNLER[id as UrunId]?.adEn ?? id);
/** Sepetteki (herhangi bir nitelikte) bu ürünün anahtarı. */
function sepetAnahtariOf(d: CiftlikDurum, u: string): string | null {
  return Object.keys(d.sepet).find((a) => d.sepet[a] > 0 && anahtarCoz(a).urun === u) ?? null;
}
/** Şu an bağışlanabilecekler: elde olan ve henüz bağışlanmamış her şey (salon sırasıyla). */
export function muzeBagislanabilir(d: CiftlikDurum): string[] {
  return MUZE_HEPSI.filter((id) => !d.muze.bagis.includes(id)
    && (muzeSalonOf(id) === "tas" ? (d.maden[id as MadenId] ?? 0) > 0 : sepetAnahtariOf(d, id) !== null));
}
/**
 * Bağışla: bir tane alınır, vitrinde belirir. Geçilen kilometre taşlarının ödülleri verilir
 * (hepsi dolunca ⭐ yıldız meyvesi). Ödüllerin listesi döner (boşsa yalnız bağış).
 */
export function muzeBagisla(d: CiftlikDurum, id: string, rng: () => number = Math.random): { oduller: Array<MuzeOdul & { esik: number; tohumlar: EkinId[] }> } | null {
  if (!MUZE_HEPSI.includes(id) || d.muze.bagis.includes(id)) return null;
  if (muzeSalonOf(id) === "tas") {
    if ((d.maden[id as MadenId] ?? 0) <= 0) return null;
    d.maden[id as MadenId] = (d.maden[id as MadenId] ?? 0) - 1;
  } else {
    const a = sepetAnahtariOf(d, id);
    if (!a) return null;
    d.sepet[a]--;
    if (d.sepet[a] <= 0) delete d.sepet[a];
  }
  d.muze.bagis.push(id);
  xpEkle(d, 4);
  say(d, "muzeBagis");
  const oduller: Array<MuzeOdul & { esik: number; tohumlar: EkinId[] }> = [];
  const n = d.muze.bagis.length;
  const ver = (esik: number, o: MuzeOdul) => {
    d.muze.esik.push(esik);
    kazan(d, o.altin);
    const tohumlar: EkinId[] = [];
    for (let i = 0; i < o.tohum; i++) { const e = uygunTohum(d, rng); d.tohum[e] = (d.tohum[e] ?? 0) + 1; tohumlar.push(e); }
    for (const m of o.maden) madenEkle(d, m as MadenId);
    if (o.yildiz) yildizMeyvesiVer(d, "muze");
    oduller.push({ ...o, esik, tohumlar });
  };
  for (const e of MUZE_ESIKLERI) if (n >= e && !d.muze.esik.includes(e)) ver(e, MUZE_ESIK_ODUL[e]);
  if (n >= MUZE_TOPLAM && !d.muze.esik.includes(0)) ver(0, MUZE_TAMAM_ODUL);
  return { oduller };
}

// ---- ❄️ Kış hediyesi (Stardew'in Feast of the Winter Star'ı, AC'nin Toy Day'i) -------------
// Kış şenliğinde (kışın 7. günü) yılın "gizli dostu"na hediye verilir; o da dahil herkes
// kazançlı: +3 kalp, ardından başka bir Pıtırcık sana hediye kutusu getirir. ⚠️ TAHMİN YOK
// (AC'nin dersi): ne verileceği sorulmaz — hediye kutusu hazırdır, çocuk yalnız verir.
// Kim olduğu kışın İLK GÜNÜNDEN panoda yazar (Stardew: 7 gün önceden mektup).
export const KIS_HEDIYE_KALP = 3;
export const KIS_HEDIYE_ALTIN = 80;
export const kisHediyeGunuMu = (gun: number) => mevsimOf(gun) === 3 && mevsimGunu(gun) === MEVSIM_GUN;
/**
 * Bu yılın gizli dostu: çiftliğe gelmiş Pıtırcıklardan, yıla göre. ⚠️ Kışta İLK sorulduğunda
 * kayda yazılır ve kış boyunca DEĞİŞMEZ: Kartopu kışın gelir, liste büyüyünce seçim başka
 * Pıtırcığa kayıyordu — panonun söylediği dost, şenlik günü düğmeyi göstermiyordu (tarayıcıda
 * yaşandı). Kimse gelmemişse null.
 */
export function kisHediyeKime(d: CiftlikDurum): PitirId | null {
  const yil = yilOf(d.gun), k = d.takvim.kisKime;
  if (k && k.yil === yil && d.pitir[k.id].durum !== "yok") return k.id;
  const gelen = PITIR_IDLERI.filter((id) => d.pitir[id].durum !== "yok");
  if (!gelen.length) return null;
  const rng = tohumluRastgele(yil * 977 + 31);
  const id = gelen[Math.floor(rng() * gelen.length)];
  if (mevsimOf(d.gun) === 3) d.takvim.kisKime = { yil, id };
  return id;
}
export const kisHediyesiVerildiMi = (d: CiftlikDurum) => d.takvim.kis === yilOf(d.gun);
/** Hediyeni ver. Dönen: kaç kalp, kim sana ne getirdi. */
export function kisHediyesiVer(d: CiftlikDurum, id: PitirId, rng: () => number = Math.random): { kalp: number; kimden: PitirId; tohumlar: EkinId[]; kristal: MadenId; altin: number } | null {
  if (!kisHediyeGunuMu(d.gun) || kisHediyesiVerildiMi(d) || kisHediyeKime(d) !== id) return null;
  d.takvim.kis = yilOf(d.gun);
  const p = d.pitir[id];
  let kalp = 0;
  for (let i = 0; i < KIS_HEDIYE_KALP; i++) {
    if (p.durum === "misafir") { if (kalpVer(d, id)) kalp++; continue; }
    if (p.kalp >= KALP_AZAMI) break;
    p.kalp += 1; kalp++;                         // günlük sınırın ÜSTÜNE (şenlik hediyesi)
    if (p.kalp === 5) say(d, "kalp5");
    if (p.kalp === 8) say(d, "kalp8");
    if (p.kalp === KALP_AZAMI) { say(d, "kalp10"); d.altin += EN_IYI_DOST_ODUL; yildizMeyvesiVer(d, "enIyiDost"); }
  }
  const gelen = PITIR_IDLERI.filter((x) => d.pitir[x].durum !== "yok" && x !== id);
  const kimden = gelen.length ? gelen[Math.floor(rng() * gelen.length)] : id;
  const tohumlar: EkinId[] = [];
  for (let i = 0; i < 3; i++) { const e = uygunTohum(d, rng); d.tohum[e] = (d.tohum[e] ?? 0) + 1; tohumlar.push(e); }
  const kristal = (["mavi", "pembe", "sari", "beyaz"] as MadenId[])[Math.floor(rng() * 4)];
  madenEkle(d, kristal);
  kazan(d, KIS_HEDIYE_ALTIN);
  xpEkle(d, 15);
  say(d, "kisHediye");
  return { kalp, kimden, tohumlar, kristal, altin: KIS_HEDIYE_ALTIN };
}

// ---- 🗺️ Diyar görevleri (yeni bölgelerin görev zinciri; ana zinciri bekletmez) ----------------
// ⚠️ ANA ZİNCİRE KONMADI, BİLEREK: ana zincir sıralı ve "en az 42 gün" benzetimiyle ölçülüyor;
// yeni bölgeler (orman, Taş Bahçesi, Mercan Koyu, derin maden, müze, takvim olayları) Macera/
// Sakin moduna ve mevsime bağlı. Diyar görevleri SIRASIZDIR: hangisi önce biterse o ödüllenir.
export interface DiyarGorev { id: string; ikon: string; metin: string; metinEn: string; hedef: number; odul: number; ilerleme: (d: CiftlikDurum) => number }
const sy = (k: string) => (d: CiftlikDurum) => d.sayac[k] ?? 0;
export const DIYAR_GOREVLERI: DiyarGorev[] = [
  // ---- 🏘️ Köy, anıtlar ve yeni sistemler (Kasım 2026): listenin BAŞINDA, çocuk önce bunları görsün ----
  { id: "kutuk10", ikon: "🪓", metin: "Köyde 10 kütük kes", metinEn: "Chop 10 logs in the village", hedef: 10, odul: 40, ilerleme: sy("kutuk") },
  // 🌾 Serbest tarla (Kasım 2026): "arazi1" (eskiden tarla 8×6) ve "arazi2" (12×8) KİMLİKLERİ kaldı, hedefleri tarla
  // kare sayısı oldu (sürülü, ekili ya da fıskiyeli: `tarlaKareSayisi`); eski kayıtta o tarla göçle sürülü kalır.
  // "temizle40" yeni: "arazi2"yi bitirmiş kayıt onu da bitmiş sayar (`ESKI_DIYAR_ESI`; zaten 72 kare temizlemişti).
  { id: "arazi1", ikon: "🌱", metin: "Tarlan 24 kare olsun", metinEn: "Make your field 24 squares", hedef: 24, odul: 60, ilerleme: (d) => tarlaKareSayisi(d) },
  { id: "temizle40", ikon: "🌿", metin: "40 yabani şey temizle", metinEn: "Clean up 40 wild things", hedef: 40, odul: 80, ilerleme: sy("arazi") },
  { id: "arazi2", ikon: "🌾", metin: "Tarlan 60 kare olsun", metinEn: "Make your field 60 squares", hedef: 60, odul: 150, ilerleme: (d) => tarlaKareSayisi(d) },
  { id: "komsu3", ikon: "🏠", metin: "Köydeki üç komşunun kapısını çal", metinEn: "Knock on the doors of three neighbors in the village", hedef: 3, odul: 40, ilerleme: sy("komsu") },
  { id: "koySandik4", ikon: "🎁", metin: "Köydeki dört saklı sandığı bul", metinEn: "Find the four hidden chests in the village", hedef: 4, odul: 120, ilerleme: (d) => d.koyGezi.sandik.length },
  { id: "anit1", ikon: "⛲", metin: "İlk anıtı onar (Meydan Çeşmesi)", metinEn: "Fix the first monument (Square Fountain)", hedef: 1, odul: 80, ilerleme: (d) => d.onarim.length },
  { id: "anit3", ikon: "🗿", metin: "Üç anıtı onar", metinEn: "Fix three monuments", hedef: 3, odul: 250, ilerleme: (d) => d.onarim.length },
  { id: "anit6", ikon: "🗼", metin: "Altı anıtın hepsini onar", metinEn: "Fix all six monuments", hedef: 6, odul: 1000, ilerleme: (d) => d.onarim.length },
  { id: "yildiz50", ikon: "🌟", metin: "50 harf yıldızı kazan", metinEn: "Earn 50 letter stars", hedef: 50, odul: 100, ilerleme: sy("kaynak:yildiz") },
  { id: "yildiz200", ikon: "🌟", metin: "200 harf yıldızı kazan", metinEn: "Earn 200 letter stars", hedef: 200, odul: 400, ilerleme: sy("kaynak:yildiz") },
  { id: "arena1", ikon: "🕊️", metin: "Kalabalık katta hepsini güvercine çevir (7. kat)", metinEn: "Turn everyone into doves on a busy floor (floor 7)", hedef: 1, odul: 80, ilerleme: sy("arena") },
  { id: "arena5", ikon: "🕊️", metin: "Beş kalabalık katta hepsini güvercine çevir", metinEn: "Turn everyone into doves on five busy floors", hedef: 5, odul: 300, ilerleme: sy("arena") },
  { id: "ev2", ikon: "🏠", metin: "Evini büyüt", metinEn: "Make your house bigger", hedef: 2, odul: 150, ilerleme: (d) => d.evKademe },
  { id: "ev3", ikon: "🏡", metin: "Evini konağa çevir", metinEn: "Turn your house into a mansion", hedef: 3, odul: 500, ilerleme: (d) => d.evKademe },
  { id: "ormanHayvan", ikon: "🦊", metin: "Fısıltı Ormanı'nda 4 farklı hayvan gör", metinEn: "See 4 different animals in the Whisper Forest", hedef: 4, odul: 80, ilerleme: (d) => Object.keys(d.defter).filter((k) => k.startsWith("orman:")).length },
  { id: "baykus", ikon: "🦉", metin: "Bilge Baykuş'un sorusunu 3 kez cevapla", metinEn: "Answer the Wise Owl's question 3 times", hedef: 3, odul: 60, ilerleme: sy("baykus") },
  { id: "isik", ikon: "✨", metin: "Ormanın derininden 15 ışık tozu topla", metinEn: "Collect 15 light dust deep in the forest", hedef: 15, odul: 100, ilerleme: sy("maden:isik") },
  { id: "bahce4", ikon: "🪨", metin: "Taş Bahçesi'nde 4 oda çöz", metinEn: "Solve 4 rooms in the Stone Garden", hedef: 4, odul: 80, ilerleme: (d) => d.bulmaca.cozulen.length },
  { id: "bahce12", ikon: "🏆", metin: "Taş Bahçesi'nin 12 odasının hepsini çöz", metinEn: "Solve all 12 rooms in the Stone Garden", hedef: 12, odul: 250, ilerleme: (d) => d.bulmaca.cozulen.length },
  { id: "maske", ikon: "🤿", metin: "Dalış maskesi al", metinEn: "Buy a diving mask", hedef: 1, odul: 30, ilerleme: (d) => (d.esya.maske ? 1 : 0) },
  { id: "mercan2", ikon: "🪸", metin: "Mercan Koyu'nda 2 mercanı iyileştir", metinEn: "Heal 2 corals in Coral Cove", hedef: 2, odul: 80, ilerleme: (d) => d.mercan.iyi.length },
  { id: "mercanKoy", ikon: "🌈", metin: "Mercan Koyu'nu tertemiz yap", metinEn: "Make Coral Cove clean again", hedef: 4, odul: 200, ilerleme: (d) => d.mercan.iyi.length },
  { id: "resif", ikon: "🐠", metin: "Resifte 8 kez deniz canlısı tanı", metinEn: "Meet sea animals 8 times at the reef", hedef: 8, odul: 80, ilerleme: sy("resif") },
  { id: "asansor", ikon: "🛗", metin: "Maden asansörüne bin", metinEn: "Ride the mine elevator", hedef: 1, odul: 30, ilerleme: sy("asansor") },
  { id: "sandik2", ikon: "🎁", metin: "Madende 2 hazine sandığı aç", metinEn: "Open 2 treasure chests in the mine", hedef: 2, odul: 100, ilerleme: sy("madenSandik") },
  { id: "sandik4", ikon: "🎁", metin: "Madenin 4 hazine sandığının hepsini aç", metinEn: "Open all 4 treasure chests in the mine", hedef: 4, odul: 200, ilerleme: sy("madenSandik") },
  { id: "bolge3", ikon: "🟡", metin: "Altın Derinlik'e in (30. kat)", metinEn: "Go down to the Golden Depths (floor 30)", hedef: 30, odul: 150, ilerleme: (d) => d.magara.enDerin },
  { id: "kazma4", ikon: "⛏️", metin: "Altın kazmayı yap", metinEn: "Make the golden pickaxe", hedef: 1, odul: 150, ilerleme: (d) => (d.magara.kazma >= 4 ? 1 : 0) },
  { id: "yemekGucu", ikon: "💪", metin: "5 kez yemek gücüyle çalış", metinEn: "Work with food power 5 times", hedef: 5, odul: 60, ilerleme: sy("yemekGucu") },
  { id: "yildiz3", ikon: "⭐", metin: "3 yıldız meyvesi topla", metinEn: "Collect 3 star fruits", hedef: 3, odul: 200, ilerleme: (d) => d.enerji.yildiz.length },
  { id: "muze10", ikon: "🏛️", metin: "Koleksiyon salonuna 10 şey bağışla", metinEn: "Give 10 things to the museum", hedef: 10, odul: 80, ilerleme: (d) => d.muze.bagis.length },
  { id: "muze30", ikon: "🏛️", metin: "Koleksiyon salonuna 30 şey bağışla", metinEn: "Give 30 things to the museum", hedef: 30, odul: 200, ilerleme: (d) => d.muze.bagis.length },
  { id: "muzeTam", ikon: "🏛️", metin: "Koleksiyon salonunun bütün vitrinlerini doldur", metinEn: "Fill every display case in the museum", hedef: MUZE_TOPLAM, odul: 500, ilerleme: (d) => d.muze.bagis.length },
  { id: "etkinlik", ikon: "🪁", metin: "Bir etkinlik gününün bütün parçalarını bul", metinEn: "Find all the pieces on an event day", hedef: 1, odul: 60, ilerleme: sy("etkinlik") },
  { id: "dogumGunu", ikon: "🎂", metin: "2 Pıtırcığa doğum günü hediyesi ver", metinEn: "Give birthday gifts to 2 Pıtırcık", hedef: 2, odul: 80, ilerleme: sy("dogumGunu") },
  { id: "tuccar", ikon: "🛒", metin: "Gezgin Tüccar'dan 3 şey al", metinEn: "Buy 3 things from the Traveling Trader", hedef: 3, odul: 60, ilerleme: sy("tuccar") },
  { id: "denizanasi", ikon: "🪼", metin: "Denizanası Gecesi'ni izle", metinEn: "Watch Jellyfish Night", hedef: 1, odul: 60, ilerleme: sy("denizanasiGecesi") },
  { id: "derbi", ikon: "🏷️", metin: "Balık Derbisi'nde 3 etiket topla", metinEn: "Collect 3 tags at the Fishing Derby", hedef: 3, odul: 80, ilerleme: sy("derbiEtiket") },
  { id: "kisHediye", ikon: "❄️", metin: "Kış şenliğinde gizli dostuna hediye ver", metinEn: "Give a gift to your secret friend at the snow festival", hedef: 1, odul: 100, ilerleme: sy("kisHediye") },
  { id: "kahraman", ikon: "🧺", metin: "Köy Sepetleri'nin 4 odasını da doldur", metinEn: "Fill all 4 rooms of the Village Baskets", hedef: 4, odul: 200, ilerleme: (d) => d.koySepet.odalar.length },
];
export const diyarBittiMi = (d: CiftlikDurum, g: DiyarGorev) => d.diyarBitti.includes(g.id);
/** Yeni biten diyar görevleri (ödülleri verilir). */
export function diyarKontrol(d: CiftlikDurum): DiyarGorev[] {
  const biten: DiyarGorev[] = [];
  for (const g of DIYAR_GOREVLERI) {
    if (diyarBittiMi(d, g) || g.ilerleme(d) < g.hedef) continue;
    d.diyarBitti.push(g.id);
    kazan(d, g.odul);
    xpEkle(d, 10);
    say(d, "diyarGorev");
    biten.push(g);
  }
  return biten;
}
