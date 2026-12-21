// 🏎️ ELİFBÂ YARIŞI — RAKİP KADROSU: ad, kız mı, kart rengi, başörtüsü rengi (veri; ad aranmaz).
//
// 🧕 Kız adlı botlar başörtülüdür (`src/pages/games/CLAUDE.md`, dinî hassasiyet: "Kadın karakterler başörtülü ve
// tesettürlü"): eskiden bütün botlar aynı kasklı figürdü ve başın yanları, ensesi SAÇ rengindeydi; Zeynep, Ayşe, Elif,
// Defne ve Mira başı açık okunuyordu. Örtü geometrisi `_kartModel.ts` → `basortusu`. Örtü renkleri sade, kartın
// rengiyle uyumlu, birbirinden, tenden ve kaskın (kart rengi) tonundan ayrışır.
// 🧒 Oyuncuyla aynı adlı bot yok: Elif seçen çocuk pistte ikinci bir "Elif" görmez (Harf Çiftliği'nde Tohumcu'nun adı
// aynı sebeple Zeynep oldu). Çıkan botun yerine aynı cinsten YEDEK gelir; yedeğin KENDİ kart ve örtü rengi vardır
// (Elif'in pembe kartını ve gül kurusu örtüsünü devralsaydı oyuncu Elif'in pembe örtüsüne yakın dururdu).
// Oyun kadroyu `yarisKadrosu` ile alır (oyuncunun seçimini kendisi okur); bekçi `kartBot.test.ts`.
import { BOT_COLORS } from "./_kartModel";
import { oyunSecimi } from "@/lib/dolap";
import { OYUNCU_GORUNUMLERI } from "@/lib/karakter";

export type BotTanim = { ad: string; kiz: boolean; ortu?: number };
/** Kadrodaki bot: tanım + kart rengi. */
export type KadroBot = BotTanim & { renk: number };

/** Sıra = başlangıç ızgarası ve kart rengi sırası (`BOT_COLORS`, `_kartModel.ts`). */
export const BOTLAR: readonly BotTanim[] = [
  { ad: "Zeynep", kiz: true, ortu: 0x2f4a6d },   // amber kart · lacivert örtü
  { ad: "Yusuf", kiz: false },
  { ad: "Ayşe", kiz: true, ortu: 0x9aa3b0 },     // mor kart · soğuk gri örtü
  { ad: "Ömer", kiz: false },
  { ad: "Elif", kiz: true, ortu: 0x8c3b55 },     // pembe kart · gül kurusu örtü
  { ad: "Can", kiz: false },
  { ad: "Defne", kiz: true, ortu: 0x4f6b3a },    // turuncu kart · zeytin yeşili örtü
  { ad: "Kerem", kiz: false },
  { ad: "Mira", kiz: true, ortu: 0x3e8f86 },     // mor kart · su yeşili örtü
];

/**
 * Kadrodan çıkan botun yerine gelenler (cinsine göre, sırayla). Kart ve örtü renkleri ızgaradaki kartlardan, oyuncunun
 * yeşil kartından, Elif'in dolabındaki örtülerden ve birbirinden belirgin ayrı (bekçi `kartBot.test.ts`).
 */
export const YEDEK: Record<"kiz" | "erkek", readonly KadroBot[]> = {
  kiz: [
    { ad: "Hira", kiz: true, renk: 0x2b2b2b, ortu: 0x8a5a2b },   // kömür grisi kart · kahve örtü
    { ad: "Sena", kiz: true, renk: 0xe5e7eb, ortu: 0x8b3a8b },   // açık gri kart · mürdüm örtü
  ],
  erkek: [
    { ad: "Yahya", kiz: false, renk: 0x84cc16 },                  // fıstık yeşili kart
    { ad: "Talha", kiz: false, renk: 0xf1f5f9 },                  // beyaz kart
  ],
};

/**
 * Bu yarışın rakipleri: oyuncunun adını taşıyan bot (büyük/küçük harf ayrımsız) aynı cinsten kullanılmayan bir yedekle
 * değişir. `oyuncuAdi`: `OYUNCU_GORUNUMLERI[seçim].ad` (Mim ya da Elif). Yedek kalmazsa ÇÖKMEZ: çıkan botun adına
 * sıra eki gelir ("Elif 2"), rengi ve örtüsü yerinde kalır (adlar yine benzersiz, oyuncunun adı yine yok).
 */
export function botKadrosu(oyuncuAdi: string, sayi = BOTLAR.length, yedek: typeof YEDEK = YEDEK): KadroBot[] {
  const kucuk = (s: string) => s.toLocaleLowerCase("tr");
  const kullanilan = new Set([kucuk(oyuncuAdi), ...BOTLAR.map((b) => kucuk(b.ad))]);
  return BOTLAR.slice(0, sayi).map((b, i) => {
    const kendi: KadroBot = { ...b, renk: BOT_COLORS[i % BOT_COLORS.length] };
    if (kucuk(b.ad) !== kucuk(oyuncuAdi)) return kendi;
    const y = yedek[b.kiz ? "kiz" : "erkek"].find((x) => !kullanilan.has(kucuk(x.ad)));
    if (y) {
      kullanilan.add(kucuk(y.ad));
      return { ...y };
    }
    let n = 2;
    while (kullanilan.has(kucuk(`${b.ad} ${n}`))) n++;
    const ad = `${b.ad} ${n}`;
    kullanilan.add(kucuk(ad));
    return { ...kendi, ad };
  });
}

/** Oyunun kadrosu: oyuncunun seçtiği karakterin adı (Mim / Elif) bot adı olmaz. KartGame bunu çağırır. */
export function yarisKadrosu(sayi = BOTLAR.length): KadroBot[] {
  return botKadrosu(OYUNCU_GORUNUMLERI[oyunSecimi()].ad, sayi);
}
