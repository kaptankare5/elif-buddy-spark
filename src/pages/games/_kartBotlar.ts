// 🏎️ ELİFBÂ YARIŞI — RAKİP KADROSU: ad, kız mı, başörtüsü rengi (veri; ad aranmaz).
//
// 🧕 Kız adlı botlar başörtülüdür (`src/pages/games/CLAUDE.md`, dinî hassasiyet: "Kadın karakterler başörtülü ve
// tesettürlü"): eskiden bütün botlar aynı kasklı figürdü ve başın yanları, ensesi SAÇ rengindeydi; Zeynep, Ayşe, Elif,
// Defne ve Mira başı açık okunuyordu. Örtü geometrisi `_kartModel.ts` → `basortusu`. Örtü renkleri sade, kartın
// rengiyle uyumlu, birbirinden, tenden ve kaskın (kart rengi) tonundan ayrışır.
// 🧒 Oyuncuyla aynı adlı bot yok: Elif seçen çocuk pistte ikinci bir "Elif" görmez (Harf Çiftliği'nde Tohumcu'nun adı
// aynı sebeple Zeynep oldu). Çıkan botun yerine aynı cinsten YEDEK ad gelir; rengi ve örtüsü yerinde kalır.

export type BotTanim = { ad: string; kiz: boolean; ortu?: number };

/** Sıra = başlangıç ızgarası ve kart rengi sırası (`BOT_COLORS`, KartGame). */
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

/** Kadrodan çıkan botun yerine gelen adlar (cinsine göre, sırayla). */
const YEDEK: Record<"kiz" | "erkek", readonly string[]> = { kiz: ["Hira", "Sena"], erkek: ["Yahya", "Talha"] };

/**
 * Bu yarışın rakipleri: oyuncunun adını taşıyan bot (büyük/küçük harf ayrımsız) aynı cinsten kullanılmayan bir yedek
 * adla değişir. `oyuncuAdi`: `OYUNCU_GORUNUMLERI[seçim].ad` (Mim ya da Elif).
 */
export function botKadrosu(oyuncuAdi: string, sayi = BOTLAR.length): BotTanim[] {
  const kucuk = (s: string) => s.toLocaleLowerCase("tr");
  const kullanilan = new Set([kucuk(oyuncuAdi), ...BOTLAR.map((b) => kucuk(b.ad))]);
  return BOTLAR.slice(0, sayi).map((b) => {
    if (kucuk(b.ad) !== kucuk(oyuncuAdi)) return b;
    const ad = YEDEK[b.kiz ? "kiz" : "erkek"].find((y) => !kullanilan.has(kucuk(y)));
    if (!ad) throw new Error("yedek ad kalmadı");
    kullanilan.add(kucuk(ad));
    return { ...b, ad };
  });
}
