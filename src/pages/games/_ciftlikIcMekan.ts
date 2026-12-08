// 🚪 Kelime Çiftliği — KÖYDEKİ BİNALARIN İÇİ (saf veri ve çarpışma; çizim `_ciftlikIcCizim.ts`).
//
// Kullanıcı (12 Kasım 2026): *"Girilemeyen ev nedir? Farklı kişilerin farklı evlerine girebilelim. Her bina
// girilebilir olsun, her ev kendine özgü olsun."* Köydeki evler birer DEKORDU: kapısına gelince tek tuşla
// "kapıyı çal" deniyor, içeri girilmiyordu. Artık on binanın onu da kapısından girilen ayrı bir oda;
// her odanın eşyası sahibinin işini ve huyunu anlatır (balıkçıda kayık ve ağ, öğretmende kara tahta ve
// kitaplık, çobanda süt güğümleri ve peynir rafı…). Sahibi içeridedir: komşuyla konuşulur, dükkânda
// tezgâhın önünden alışveriş edilir.
// Oda, müze ve hamamla AYNI kutuyu kullanır (`MUZE.x0/z0`): aynı anda yalnız biri kuruludur, kamera ve
// çıkış kodu ortaktır. Oda yereli: x 0…gen (batı→doğu), z 0…der (kuzey duvarı → güneydeki kapı).
import { KOMSULAR, KOY_EVLERI, KOY_MARANGOZ, type Dort, type KomsuId } from "./_ciftlikKoy";
import type { KisiId } from "./_ciftlikKisi";
import type { CiftlikDurum } from "./_ciftlikMantik";

export type IcId = "ev_marangoz" | "ev_nine" | "ev_balikci" | "ev_ogretmen" | "ev_coban" | "demirci" | "manav" | "asci" | "atolye" | "oduncu";
export const IC_SIRASI: IcId[] = ["ev_marangoz", "ev_nine", "ev_balikci", "ev_ogretmen", "ev_coban", "demirci", "manav", "asci", "atolye", "oduncu"];

export type EsyaTur =
  | "yatak" | "masa" | "sandalye" | "sedir" | "hali" | "post" | "somine" | "soba" | "raf" | "kitaplik" | "dolap" | "sandik"
  | "tezgah" | "kasa" | "cuval" | "fici" | "ors" | "kor" | "aletlik" | "firin" | "ocak" | "odun" | "isTezgahi" | "tahta"
  | "ag" | "kayik" | "oltalik" | "balikFici" | "karatahta" | "sira" | "kure" | "dokuma" | "yun" | "saksi" | "gugum" | "peynir" | "tablo"
  // 🐔 çiftlik binalarının içi (`_ciftlikBinaIci.ts`): sabit eşya …
  | "yuvaRafi" | "tunek" | "yemKabi" | "saman" | "bolme" | "yemlik" | "samanBalya" | "suTeknesi" | "atBolmesi"
  // … ve altınla alınanlar
  | "fener" | "yuvaOrtusu" | "ruzgarGulu" | "inekCani" | "samanYigini" | "ahirTabelasi" | "nalTablosu" | "eyerAskisi" | "yeleFircasi";
/** Eşyanın taban boyu (en × derinlik, blok). `hali`/`post` kendi boyunu verir. */
export const ESYA_BOY: Record<EsyaTur, [number, number]> = {
  yatak: [1.2, 2], masa: [1.6, 1], sandalye: [0.6, 0.6], sedir: [2.4, 0.8], hali: [3, 2], post: [2.4, 1.8], somine: [1.6, 0.6], soba: [0.7, 0.7],
  raf: [2, 0.5], kitaplik: [1.6, 0.5], dolap: [1.2, 0.6], sandik: [1, 0.7], tezgah: [3, 0.8], kasa: [0.8, 0.8], cuval: [0.7, 0.7], fici: [0.8, 0.8],
  ors: [0.9, 0.6], kor: [1.8, 1.2], aletlik: [2, 0.3], firin: [1.6, 1.2], ocak: [1.2, 0.8], odun: [1.4, 0.7], isTezgahi: [2.2, 0.9], tahta: [1.6, 0.8],
  ag: [2, 0.3], kayik: [2.2, 0.9], oltalik: [1, 0.4], balikFici: [0.8, 0.8], karatahta: [2.2, 0.3], sira: [1, 0.7], kure: [0.5, 0.5], dokuma: [1.4, 1],
  yun: [0.7, 0.7], saksi: [0.5, 0.5], gugum: [0.6, 0.6], peynir: [1.6, 0.5], tablo: [1, 0.1],
  yuvaRafi: [2.2, 0.7], tunek: [1.7, 1], yemKabi: [0.7, 0.7], saman: [0.9, 0.9], bolme: [0.14, 1.4], yemlik: [5.9, 0.45], samanBalya: [1.3, 0.9],
  suTeknesi: [1.4, 0.55], atBolmesi: [2.3, 0.45],
  fener: [0.5, 0.5], yuvaOrtusu: [2, 0.3], ruzgarGulu: [1, 0.1], inekCani: [0.8, 0.1], samanYigini: [1.3, 1.2], ahirTabelasi: [1.2, 0.1],
  nalTablosu: [1, 0.1], eyerAskisi: [0.7, 0.7], yeleFircasi: [0.6, 0.6],
};
/** Üstünden yürünen (yere serili ya da duvarda asılı) eşyalar. */
const GECILIR: ReadonlySet<EsyaTur> = new Set<EsyaTur>(["hali", "post", "tablo", "ag", "aletlik", "karatahta", "yuvaOrtusu", "ruzgarGulu", "inekCani", "ahirTabelasi", "nalTablosu"]);
export interface IcEsya { tur: EsyaTur; x: number; z: number; gen?: number; der?: number; renk?: string }
export type IcIs = "komsu" | "demirci" | "manav" | "asci" | "marangoz" | "oduncu";
export type IcZemin = "tahta" | "koyuTahta" | "tas" | "karo" | "parke" | "saman" | "toprak";
/**
 * Bir odanın kabuğu ve eşyası (köy binaları ve çiftlik binaları ortak). Çiftlik binalarının odalarında (`_ciftlikBinaIci.ts`)
 * kişi YOKTUR: `kisi`/`kisiYeri` yazılmaz.
 */
export interface IcOda {
  /** `adEn`: İngilizce adı, ayrı yazılmış ("Marangoz Usta'nın evi" → "Master Carpenter's house"; ek üretilmez). */
  ad: string; adEn: string; ikon: string; kisi?: KisiId;
  gen: number; der: number; zemin: IcZemin; duvar: string; supurgelik: string;
  kisiYeri?: { x: number; z: number };
  esyalar: IcEsya[];
}
/** Köy binasının odası: sahibi içeridedir. */
export interface IcMekan extends IcOda {
  kisi: KisiId; is: IcIs; komsu?: KomsuId;
  /** Köydeki bina ve kapının önünde durulan nokta (köy yereli); `yan` true: kapı doğu duvarında. */
  bina: Dort; yan?: boolean;
  kisiYeri: { x: number; z: number };
  selam: string; selamEn: string;
}

const e = (tur: EsyaTur, x: number, z: number, renk?: string, gen?: number, der?: number): IcEsya => ({ tur, x, z, renk, gen, der });
export const IC_MEKANLAR: Record<IcId, IcMekan> = {
  ev_marangoz: {
    ad: "Marangoz Usta'nın evi", adEn: "Master Carpenter's house", ikon: "🪚", kisi: "k_marangoz", is: "komsu", komsu: "marangoz", bina: KOMSULAR.marangoz.ev,
    gen: 9, der: 7, zemin: "tahta", duvar: "#a9743f", supurgelik: "#6b4526", kisiYeri: { x: 4.5, z: 2.1 },
    selam: "Buyur çiftçi! Her şeyi kendi elimle yaptım: masayı da, yatağı da.", selamEn: "Come in, farmer! I made everything with my own hands: the table and the bed too.",
    esyalar: [e("somine", 3.7, 0.1), e("yatak", 0.5, 0.7, "#b23b34"), e("isTezgahi", 6.2, 0.7), e("aletlik", 6.3, 0.05), e("tahta", 6.9, 4.9), e("sandik", 0.6, 3.3),
      e("hali", 3, 2.9, "#b5462f", 3, 1.9), e("masa", 0.9, 4.7), e("sandalye", 2.7, 4.9), e("tablo", 1.6, 0.02, "#4f9d5a")],
  },
  ev_nine: {
    ad: "Gülsüm Nine'nin evi", adEn: "Granny Gülsüm's house", ikon: "🧕", kisi: "k_nine", is: "komsu", komsu: "nine", bina: KOMSULAR.nine.ev,
    gen: 9, der: 7, zemin: "parke", duvar: "#f3d0da", supurgelik: "#c97a98", kisiYeri: { x: 2.7, z: 2.4 },
    selam: "Gel yavrum, gel. Tezgâhımda sana atkı dokuyorum.", selamEn: "Come in, my dear, come in. I am making a scarf for you on my loom.",
    esyalar: [e("dokuma", 0.6, 0.7), e("yun", 2.2, 0.8, "#e0559a"), e("yun", 0.6, 2.0, "#8e5bb5"), e("soba", 4.1, 0.6), e("sedir", 5.6, 0.6, "#8e5bb5"), e("yatak", 7.3, 2.6, "#e9a4c2"),
      e("saksi", 3.3, 0.6, "#e5392f"), e("saksi", 0.6, 5.9, "#f5d33b"), e("saksi", 8, 5.9, "#e0559a"), e("hali", 3.4, 3, "#d85a8a", 3, 2), e("masa", 0.9, 4.2), e("sandalye", 2.7, 4.4), e("tablo", 4.6, 0.02, "#f2b84b")],
  },
  ev_balikci: {
    ad: "Balıkçı Deniz'in evi", adEn: "Fisher Deniz's house", ikon: "🎣", kisi: "k_balikci", is: "komsu", komsu: "balikci", bina: KOMSULAR.balikci.ev,
    gen: 9, der: 7, zemin: "koyuTahta", duvar: "#bfe0ee", supurgelik: "#1f6fb5", kisiYeri: { x: 5.3, z: 2.5 },
    selam: "Hoş geldin! Kayığı içeri aldım, boyasını yeniliyorum.", selamEn: "Welcome! I brought my boat inside, I am painting it again.",
    esyalar: [e("kayik", 0.6, 0.8, "#1f6fb5"), e("oltalik", 3.2, 0.5), e("ag", 5.4, 0.05), e("balikFici", 7.7, 0.7), e("fici", 6.7, 0.7), e("yatak", 7.3, 3.3, "#1f6fb5"),
      e("hali", 3.2, 3.2, "#3d8fc9", 2.8, 1.8), e("masa", 0.9, 4.5), e("sandalye", 2.7, 4.7), e("sandik", 0.6, 2.4), e("tablo", 4.4, 0.02, "#3d8fc9")],
  },
  ev_ogretmen: {
    ad: "Öğretmen Ayla'nın evi", adEn: "Teacher Ayla's house", ikon: "📚", kisi: "k_ogretmen", is: "komsu", komsu: "ogretmen", bina: KOMSULAR.ogretmen.ev,
    gen: 9, der: 7, zemin: "parke", duvar: "#f7efd8", supurgelik: "#2f4f8f", kisiYeri: { x: 4.5, z: 1.5 },
    selam: "Hoş geldin! Burası hem evim hem küçük dersliğim.", selamEn: "Welcome! This is my home and my small classroom too.",
    esyalar: [e("karatahta", 3.4, 0.05), e("kitaplik", 0.5, 0.5), e("kitaplik", 6.9, 0.5), e("sira", 1.3, 3.0), e("sira", 1.3, 4.5), e("sira", 3.1, 4.5), e("kure", 6.3, 2.6),
      e("masa", 6.0, 3.6), e("sandalye", 6.5, 4.8), e("hali", 3, 2.3, "#2f4f8f", 3, 1.5), e("saksi", 8, 5.9, "#4f9d5a")],
  },
  ev_coban: {
    ad: "Çoban Kerem'in evi", adEn: "Shepherd Kerem's house", ikon: "🐑", kisi: "k_coban", is: "komsu", komsu: "coban", bina: KOMSULAR.coban.ev,
    gen: 9, der: 7, zemin: "tas", duvar: "#b9b3a6", supurgelik: "#7d776b", kisiYeri: { x: 5.2, z: 2.6 },
    selam: "Selam! Peynirler rafta dinleniyor, kokusu güzel değil mi?", selamEn: "Hi! The cheese is resting on the shelf. It smells good, right?",
    esyalar: [e("somine", 0.6, 0.1), e("peynir", 3.2, 0.5), e("gugum", 7.7, 0.7), e("gugum", 6.9, 0.7), e("gugum", 7.7, 1.5), e("yatak", 0.5, 3.4, "#d9c79a"),
      e("post", 3.1, 3.2, "#f3efe4", 2.4, 1.8), e("yun", 7.7, 5.6, "#f3efe4"), e("masa", 5.9, 4.6), e("sandalye", 5.2, 4.8), e("tablo", 5.4, 0.02, "#7cb342")],
  },
  demirci: {
    ad: "Demirhane", adEn: "Forge", ikon: "⚒️", kisi: "demirci", is: "demirci", bina: KOY_EVLERI[0],
    gen: 11, der: 7, zemin: "tas", duvar: "#5d5a57", supurgelik: "#3a3836", kisiYeri: { x: 8.2, z: 2.2 },
    selam: "Ocak sıcak! Alet mi lazım? Tezgâha gel.", selamEn: "The fire is hot! Do you need a tool? Come to the counter.",
    esyalar: [e("kor", 0.6, 0.5), e("ors", 3.1, 1.7), e("fici", 4.6, 0.6, "#3d8fc9"), e("aletlik", 5.6, 0.05), e("tezgah", 6.4, 3.0, "#5a4634", 3.6), e("raf", 8.4, 0.5, "#b8c0c8"),
      e("cuval", 0.6, 5.6, "#2b2b2b"), e("kasa", 1.5, 5.6, "#9aa3a8"), e("kasa", 9.6, 5.6, "#c2772f")],
  },
  manav: {
    ad: "Manav Dükkânı", adEn: "Greengrocer's Shop", ikon: "🥕", kisi: "manav", is: "manav", bina: KOY_EVLERI[1],
    gen: 11, der: 7, zemin: "karo", duvar: "#fff3c4", supurgelik: "#3f9a4a", kisiYeri: { x: 5.5, z: 1.6 },
    selam: "Hoş geldin! Kasalar taptaze. Getirdiğini de iyi fiyata alırım.", selamEn: "Welcome! The boxes are full of fresh food. I pay a good price for what you bring.",
    esyalar: [e("tezgah", 3.2, 2.4, "#8a5a2c", 4.6), e("kasa", 0.6, 0.6, "#f28c28"), e("kasa", 1.5, 0.6, "#e5392f"), e("kasa", 0.6, 1.6, "#3fb24a"), e("kasa", 9.6, 0.6, "#f5d33b"),
      e("kasa", 8.7, 0.6, "#b56fc4"), e("kasa", 9.6, 1.6, "#e8344e"), e("cuval", 0.6, 4.6, "#c99a5b"), e("cuval", 0.6, 5.5, "#e8c35a"), e("raf", 4.4, 0.5, "#8fdc6a"), e("saksi", 9.8, 5.8, "#f28c28")],
  },
  asci: {
    ad: "Lokanta", adEn: "Restaurant", ikon: "🍲", kisi: "asci", is: "asci", bina: KOY_EVLERI[2],
    gen: 11, der: 7, zemin: "karo", duvar: "#f6e3d0", supurgelik: "#c0392b", kisiYeri: { x: 5.9, z: 1.5 },
    selam: "Buyur! Çorba ocakta. Sen de pişirdiğini getir, tadına bakayım.", selamEn: "Come in! The soup is on the stove. Bring your cooking too, let me taste it.",
    esyalar: [e("firin", 0.6, 0.5), e("ocak", 2.6, 0.5), e("tezgah", 4.4, 2.3, "#a0522d", 3), e("raf", 7.6, 0.5, "#e0503f"), e("fici", 9.7, 0.7),
      e("masa", 0.9, 4.3), e("sandalye", 0.3, 5.4), e("sandalye", 2.6, 4.5), e("masa", 8.4, 4.3), e("sandalye", 7.7, 4.5), e("sandalye", 10.0, 5.4), e("tablo", 5.6, 0.02, "#e0503f")],
  },
  atolye: {
    ad: "Marangoz Atölyesi", adEn: "Carpenter's Workshop", ikon: "🪚", kisi: "marangoz", is: "marangoz", bina: KOY_MARANGOZ, yan: true,
    gen: 11, der: 7, zemin: "tahta", duvar: "#c99862", supurgelik: "#7a5230", kisiYeri: { x: 7.9, z: 2.3 },
    selam: "Usta dışarıda, işlere ben bakıyorum! Kümes mi, ahır mı, ne lazım?", selamEn: "The master is outside, I look after the work! A coop, a barn, what do you need?",
    esyalar: [e("isTezgahi", 0.7, 0.7), e("isTezgahi", 3.4, 0.7), e("aletlik", 0.8, 0.05), e("tahta", 8.6, 0.7), e("tahta", 8.6, 1.7), e("odun", 0.6, 5.5),
      e("tezgah", 6.3, 3.1, "#8a5a2c", 3.2), e("sandalye", 2.4, 4.4), e("fici", 9.7, 5.6)],
  },
  oduncu: {
    ad: "Oduncu Kulübesi", adEn: "Woodcutter's Hut", ikon: "🪓", kisi: "oduncu", is: "oduncu", bina: KOY_EVLERI[4],
    gen: 9, der: 7, zemin: "koyuTahta", duvar: "#8a5a36", supurgelik: "#4a2f22", kisiYeri: { x: 4.2, z: 2.5 },
    selam: "Hoş geldin korunun kulübesine! Sobanın başına geç, ısın.", selamEn: "Welcome to the hut in the woods! Sit by the stove and get warm.",
    esyalar: [e("odun", 0.6, 0.6), e("odun", 2.1, 0.6), e("odun", 0.6, 1.5), e("soba", 4.2, 0.6), e("aletlik", 5.4, 0.05), e("yatak", 7.3, 0.7, "#2e7d32"),
      e("hali", 3, 3.2, "#b3312b", 2.6, 1.7), e("masa", 5.8, 4.5), e("sandalye", 5.1, 4.7), e("fici", 0.6, 5.6), e("sandik", 7.6, 5.6)],
  },
};

/** Odanın güney duvarındaki kapının sol kenarı (kapı bir blok geniş). */
export const icGiris = (m: Pick<IcOda, "gen">) => Math.floor((m.gen - 1) / 2);
/** Köyde kapının önünde durulan nokta (köy yereli) ve dışarı çıkınca bakılan yön. */
export function icKapisi(id: IcId): { x: number; z: number; yon: number } {
  const m = IC_MEKANLAR[id], b = m.bina;
  return m.yan ? { x: b.x1 + 1.7, z: (b.z0 + b.z1 + 1) / 2, yon: Math.PI / 2 } : { x: (b.x0 + b.x1 + 1) / 2, z: b.z1 + 1.6, yon: 0 };
}
/** (x, z) köy yereli hangi binanın kapısının önünde (yoksa null). */
export function icKapisinda(x: number, z: number): IcId | null {
  for (const id of IC_SIRASI) {
    const m = IC_MEKANLAR[id], b = m.bina;
    if (m.yan ? x > b.x1 + 0.9 && x < b.x1 + 2.6 && z > b.z0 - 0.3 && z < b.z1 + 1.3 : x > b.x0 - 0.2 && x < b.x1 + 1.2 && z > b.z1 + 0.8 && z < b.z1 + 2.5) return id;
  }
  return null;
}
export const esyaBoyu = (s: IcEsya): [number, number] => [s.gen ?? ESYA_BOY[s.tur][0], s.der ?? ESYA_BOY[s.tur][1]];
export const esyaGecilirMi = (s: IcEsya) => GECILIR.has(s.tur);
/** Oda içinde yürünür mü (duvar, eşya ve varsa ev sahibi engeldir; güneydeki eşikten çıkılır). */
export function icNoktaGecer(m: IcOda, x: number, z: number): boolean {
  const g = icGiris(m);
  if (z >= m.der - 0.02) return x > g && x < g + 1 && z < m.der + 0.8;
  if (x < 0.4 || x > m.gen - 0.4 || z < 0.45) return false;
  for (const s of m.esyalar) {
    if (esyaGecilirMi(s)) continue;
    const [w, h] = esyaBoyu(s);
    if (x > s.x - 0.02 && x < s.x + w + 0.02 && z > s.z - 0.02 && z < s.z + h + 0.02) return false;
  }
  return !m.kisiYeri || Math.hypot(x - m.kisiYeri.x, z - m.kisiYeri.z) >= 0.42;
}
/** Ev sahibiyle konuşma/alışveriş menzili (tezgâhın öbür yanından da yetişir). */
export const IC_KONUSMA = 2.5;
export const icKisiYakinMi = (m: IcMekan, x: number, z: number) => Math.hypot(x - m.kisiYeri.x, z - m.kisiYeri.z) < IC_KONUSMA;

/** 🪓 Oduncu Rıza her gün ilk ziyarette sobalık odun verir. Verdiyse adedi, vermediyse 0. */
export const ODUNCU_HEDIYE = 3;
export function oduncuZiyaret(d: CiftlikDurum): number {
  if (d.sayac.oduncuGun === d.gun) return 0;
  d.sayac.oduncuGun = d.gun;
  d.kaynak.odun += ODUNCU_HEDIYE;
  return ODUNCU_HEDIYE;
}
export const ODUNCU_SOZLERI = [
  "Koruda kestiğin ağaç üç günde yeniden büyür; acele etme, sırayla kes.",
  "Büyük kütükler bakır balta ister. Demirci Hasan yapar.",
  "Kışın en iyi dost dolu bir odunluktur. Al, bunlar senin olsun.",
];
/** `ODUNCU_SOZLERI`nin İngilizcesi (aynı sırada). */
export const ODUNCU_SOZLERI_EN: string[] = [
  "A tree you cut in the woods grows back in three days; do not hurry, cut them one by one.",
  "Big logs need a copper axe. Blacksmith Hasan makes it.",
  "In winter, a full woodpile is the best friend. Here, these are for you.",
];
