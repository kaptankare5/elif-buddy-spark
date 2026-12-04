// 🧺 Kelime Çiftliği — KÖY SEPETLERİ (tablolar; kurallar `_ciftlikMantik.ts`'te `sepetParcaKoy`).
//
// Paket G (`docs/ciftlik-arastirma-2.md` §6): Stardew'in Topluluk Merkezi'nin ÖZGÜN karşılığı.
// Geliştiricinin kendi amacı: sepetler "grind" için değil, oyunun BÜTÜN yönlerini keşfettirmek
// için (dev update 19). Bu yüzden her oda bir etkinliğe bağlı (tarla, hayvan, su, maden) ve
// sepetler ESNEK: "şunlardan herhangi N tanesi". ⚠️ Süre baskısı YOK (Sandrock eleştirisi):
// sepet bekler, konan parça geri alınmaz ama kaybolmaz. ⚠️ Oda bitince BÜTÜN köye yarayan
// açılış (yeni bölge, araç) — Coral Island'ın "kasaba seviyesi çok yavaş" eleştirisine karşı
// her sepet de anında ödül verir.
import type { MadenId } from "./_ciftlikMagara";

/** Bir sepet parçası: sepetten ürün (harcanır), madenden kristal/cevher (harcanır) ya da defter
 *  (verilmez; "N farklı … gördün mü" — su canlısı, orman hayvanı, yemek). */
export type SepetParca =
  | { tur: "urun"; id: string; adet: number }
  | { tur: "maden"; id: MadenId; adet: number }
  | { tur: "defter"; onek: string; adet: number; ikon: string; ad: string; adEn: string };

export interface KoySepeti {
  id: string; ikon: string; ad: string; adEn: string;
  parcalar: SepetParca[];
  /** Kaç parça yeter (esneklik: parcalar.length'ten az olabilir). */
  gereken: number;
  odul: number;
}
export type OdaAcilis = "orman" | "derin" | "kova" | "fener" | "sera";
export interface KoyOdasi {
  id: string; ikon: string; ad: string; adEn: string; sepetler: KoySepeti[]; acilis: OdaAcilis;
  /** Ad öbeği ("🌲 Fısıltı Ormanı") — ekranda "Ödül: …" / "Açıldı: …" / "… açıldı!" diye kurulur. */
  acilisMetni: string;
  /** İngilizcesi ("🌲 Whisper Forest"); ekranda İngilizce kalıba konur. */
  acilisMetniEn: string;
}

export const KOY_ODALARI: KoyOdasi[] = [
  {
    id: "tarla", ikon: "🌾", ad: "Tarla Odası", adEn: "Field Room", acilis: "orman", acilisMetni: "🌲 Fısıltı Ormanı", acilisMetniEn: "🌲 Whisper Forest",
    sepetler: [
      { id: "kok", ikon: "🥕", ad: "Kök Sepeti", adEn: "Root Basket", gereken: 3, odul: 60, parcalar: [
        { tur: "urun", id: "havuc", adet: 3 }, { tur: "urun", id: "patates", adet: 3 }, { tur: "urun", id: "sogan", adet: 2 }, { tur: "urun", id: "sarimsak", adet: 2 }] },
      { id: "renk", ikon: "🍓", ad: "Renk Sepeti", adEn: "Color Basket", gereken: 3, odul: 80, parcalar: [
        { tur: "urun", id: "cilek", adet: 2 }, { tur: "urun", id: "domates", adet: 2 }, { tur: "urun", id: "biber", adet: 2 }, { tur: "urun", id: "karpuz", adet: 1 }, { tur: "urun", id: "brokoli", adet: 2 }] },
      { id: "tahil", ikon: "🌾", ad: "Tahıl Sepeti", adEn: "Grain Basket", gereken: 2, odul: 70, parcalar: [
        { tur: "urun", id: "bugday", adet: 5 }, { tur: "urun", id: "misir", adet: 3 }, { tur: "urun", id: "pirinc", adet: 3 }] },
    ],
  },
  {
    id: "ahir", ikon: "🐄", ad: "Ahır Odası", adEn: "Barn Room", acilis: "derin", acilisMetni: "🔦 Ormanın derini (Gölge Mağarası ya da Ateşböceği Korusu)", acilisMetniEn: "🔦 Deep forest (Shadow Cave or Firefly Grove)",
    sepetler: [
      { id: "kahvalti", ikon: "🥚", ad: "Kahvaltı Sepeti", adEn: "Breakfast Basket", gereken: 3, odul: 70, parcalar: [
        { tur: "urun", id: "yumurta", adet: 3 }, { tur: "urun", id: "sut", adet: 2 }, { tur: "urun", id: "bal", adet: 1 }, { tur: "urun", id: "ekmek", adet: 1 }] },
      { id: "yun", ikon: "🧶", ad: "Yün Sepeti", adEn: "Wool Basket", gereken: 1, odul: 60, parcalar: [{ tur: "urun", id: "yun", adet: 3 }] },
      { id: "sofra", ikon: "🧀", ad: "Sofra Sepeti", adEn: "Dinner Basket", gereken: 2, odul: 100, parcalar: [
        { tur: "urun", id: "peynir", adet: 1 }, { tur: "urun", id: "pasta", adet: 1 }, { tur: "urun", id: "krep", adet: 1 }, { tur: "urun", id: "corba", adet: 1 }] },
    ],
  },
  {
    id: "su", ikon: "🐟", ad: "Su Odası", adEn: "Water Room", acilis: "kova", acilisMetni: "🪣 Sihirli kova (3 kareyi birden sular)", acilisMetniEn: "🪣 Magic bucket (waters 3 squares at once)",
    sepetler: [
      { id: "ilkav", ikon: "🎣", ad: "İlk Av Sepeti", adEn: "First Catch Basket", gereken: 1, odul: 60, parcalar: [{ tur: "defter", onek: "canli:", adet: 3, ikon: "🐟", ad: "3 farklı su canlısı tanı", adEn: "Meet 3 different water animals" }] },
      { id: "deniz", ikon: "🌊", ad: "Deniz Dostları", adEn: "Sea Friends", gereken: 1, odul: 120, parcalar: [{ tur: "defter", onek: "canli:", adet: 8, ikon: "🐬", ad: "8 farklı su canlısı tanı", adEn: "Meet 8 different water animals" }] },
      { id: "asci", ikon: "🍳", ad: "Aşçı Sepeti", adEn: "Cook's Basket", gereken: 1, odul: 90, parcalar: [{ tur: "defter", onek: "yemek:", adet: 5, ikon: "🍲", ad: "5 farklı yemek pişir", adEn: "Cook 5 different meals" }] },
    ],
  },
  {
    id: "maden", ikon: "💎", ad: "Maden Odası", adEn: "Mine Room", acilis: "fener", acilisMetni: "🏮 Köy Feneri (her sabah altın)", acilisMetniEn: "🏮 Village Lamp (gold every morning)",
    sepetler: [
      { id: "kristal", ikon: "🔷", ad: "Kristal Sepeti", adEn: "Crystal Basket", gereken: 3, odul: 90, parcalar: [
        { tur: "maden", id: "mavi", adet: 3 }, { tur: "maden", id: "pembe", adet: 3 }, { tur: "maden", id: "sari", adet: 3 }, { tur: "maden", id: "beyaz", adet: 2 }] },
      { id: "cevher", ikon: "🟠", ad: "Cevher Sepeti", adEn: "Ore Basket", gereken: 2, odul: 100, parcalar: [
        { tur: "maden", id: "bakir", adet: 5 }, { tur: "maden", id: "gumus", adet: 3 }, { tur: "maden", id: "altin", adet: 2 }] },
      { id: "orman", ikon: "🦉", ad: "Orman Sepeti", adEn: "Forest Basket", gereken: 1, odul: 120, parcalar: [{ tur: "defter", onek: "orman:", adet: 4, ikon: "🦊", ad: "Ormanda 4 farklı hayvan gör", adEn: "See 4 different animals in the forest" }] },
    ],
  },
  // 🌈 MEVSİM ODASI (`docs/ciftlik-ana-plan.md` §7.3): dört sepet, mevsim başına bir tane. Her sepet o
  // mevsime ÖZEL iki ekinin ikisini de ister (mevsim 7 gün sürer; kaçırılan mevsim bir yıl sonra geri
  // gelir, tüccar da mevsim dışı ürün satar — kilit yok). Dördü tamamlanınca SERA açılır: her mevsimin
  // tohumu dükkânda hep satılır. ⚠️ Bu oda "Köy Kahramanı" şartına GİRMEZ (bir yıl sürer).
  {
    id: "mevsim", ikon: "🌈", ad: "Mevsim Odası", adEn: "Season Room", acilis: "sera", acilisMetni: "🌱 Sera (her mevsimin tohumu hep satılır)", acilisMetniEn: "🌱 Greenhouse (seeds of every season are always for sale)",
    sepetler: [
      { id: "ilkbahar", ikon: "🌸", ad: "İlkbahar Sepeti", adEn: "Spring Basket", gereken: 2, odul: 120, parcalar: [{ tur: "urun", id: "salatalik", adet: 3 }, { tur: "urun", id: "pirinc", adet: 3 }] },
      { id: "yaz", ikon: "☀️", ad: "Yaz Sepeti", adEn: "Summer Basket", gereken: 2, odul: 160, parcalar: [{ tur: "urun", id: "uzum", adet: 3 }, { tur: "urun", id: "ananas", adet: 2 }] },
      { id: "sonbahar", ikon: "🍂", ad: "Sonbahar Sepeti", adEn: "Autumn Basket", gereken: 2, odul: 200, parcalar: [{ tur: "urun", id: "mantar", adet: 3 }, { tur: "urun", id: "balkabagi", adet: 2 }] },
      { id: "kis", ikon: "❄️", ad: "Kış Sepeti", adEn: "Winter Basket", gereken: 2, odul: 160, parcalar: [{ tur: "urun", id: "sarimsak", adet: 3 }, { tur: "urun", id: "lahana", adet: 2 }] },
    ],
  },
];
/** "Köy Kahramanı" için sayılan odalar: Mevsim Odası hariç (o bir oyun yılı sürer). */
export const KAHRAMAN_ODALARI = KOY_ODALARI.filter((o) => o.acilis !== "sera");
export const KOY_SEPETLERI: KoySepeti[] = KOY_ODALARI.flatMap((o) => o.sepetler);
/** Oda tamamlanınca altın da gelir (sepet ödüllerinin üstüne). */
export const ODA_ODUL = 150;
/** Bütün odalar bitince "Köy Kahramanı". */
export const KOY_KAHRAMANI_ODUL = 300;
/** Köy Feneri: her sabah gelen altın; yeri dükkânın batı duvarının dibi (meydana bakar, dükkân
 *  tezgâhının önünü ve şenlik parkurunu kesmez — ilk yer tam tezgâhın önündeydi). */
export const FENER_SABAH_ALTIN = 25;
export const KOY_FENERI = { x: 26.4, z: 9.4 };

export interface KoySepetDurum {
  /** Sepet kimliği → konmuş parça sıraları. */
  konan: Record<string, number[]>;
  /** Tamamlanan odalar (açılışları verildi). */
  odalar: string[];
}
export const yeniKoySepet = (): KoySepetDurum => ({ konan: {}, odalar: [] });
export function koySepetCoz(v: unknown): KoySepetDurum {
  const t = yeniKoySepet();
  if (!v || typeof v !== "object") return t;
  const o = v as Partial<KoySepetDurum>;
  if (o.konan && typeof o.konan === "object") {
    for (const s of KOY_SEPETLERI) {
      const k = (o.konan as Record<string, unknown>)[s.id];
      if (Array.isArray(k)) t.konan[s.id] = [...new Set(k.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < s.parcalar.length))];
    }
  }
  if (Array.isArray(o.odalar)) t.odalar = o.odalar.filter((x): x is string => KOY_ODALARI.some((r) => r.id === x));
  return t;
}
export const sepetTamamMi = (k: KoySepetDurum, s: KoySepeti) => (k.konan[s.id]?.length ?? 0) >= s.gereken;
export const odaTamamMi = (k: KoySepetDurum, o: KoyOdasi) => o.sepetler.every((s) => sepetTamamMi(k, s));
export const acilisVarMi = (k: KoySepetDurum, a: OdaAcilis) => KOY_ODALARI.some((o) => o.acilis === a && k.odalar.includes(o.id));
