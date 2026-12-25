import { Link } from "react-router-dom";
import { PageHeader } from "@/components/PageHeader";
import { DolapDugmesi } from "@/components/DolapDugmesi";
import { RouteHead } from "@/components/RouteHead";
import { oyunlarMetni } from "@/lib/aramaMetni";
import { useGameMode, SUPER_MODE_GAMES } from "@/lib/gameMode";
import { useOyunKayitlari, neZaman } from "@/lib/oyunSonucu";
import { oyunKapali } from "@/lib/kapaliOyun";

type Diff = "kolay" | "zor";
interface GameDef { id: string; title: string; emoji: string; color: string; desc: string; diff: Diff }

// Zorluk sınıfı: refleks/hız/eşzamanlı karar isteyen oyunlar "zor",
// sakin/tempolu olanlar "kolay". Küçük çocuk kolaydan başlayabilsin.
const GAMES: GameDef[] = [
  // — Kolay —
  { id: "memory", title: "Hafıza Kartları", emoji: "🧠", color: "tus-gul", desc: "Eşleşenleri bul", diff: "kolay" },
  { id: "balloon", title: "Balon Patlatma", emoji: "🎈", color: "tus-gok", desc: "Doğru balonu patlat", diff: "kolay" },
  { id: "sorter", title: "Kutu Boşalt", emoji: "📦", color: "tus-zumrut", desc: "Sorulan harfi seç, kutuyu boşalt", diff: "kolay" },
  { id: "puzzle", title: "Yapboz", emoji: "🧩", color: "tus-altin", desc: "Parçaları birleştir, sesi duy", diff: "kolay" },
  { id: "triple", title: "Üçlü Eşle", emoji: "🔗", color: "tus-gok", desc: "3'lü eşle, sesi duy", diff: "kolay" },
  { id: "quiz", title: "Hızlı Quiz", emoji: "⚡", color: "tus-zumrut", desc: "60 saniyede skor", diff: "kolay" },
  // Harf Çiftliği: blok dünyada sakin çiftlik; ✨ parıltılı ürün ve 🐾 Pıtırcık soruları SRS'e yazılır.
  { id: "ciftlik", title: "Harf Çiftliği", emoji: "🌾", color: "tus-zumrut", desc: "Ek, sula, topla; Pıtırcıklarla dost ol", diff: "kolay" },
  // Survival Academy'nin SAKİN sürümü (dövüşsüz hazır paket). Rota /oyunlar/survival (App.tsx, ayrı sayfa).
  { id: "survival", title: "Doğada Elifbâ", emoji: "🏕️", color: "tus-altin", desc: "Blok dünyayı keşfet, ev yap, harfi bul", diff: "kolay" },
  // — Zor —
  // ElifBa Koşusu KAPALI (kapaliOyun.ts, 13 Aralık 2026); listede yerini hemen altındaki Ray Koşusu alır.
  { id: "subway", title: "ElifBa Koşusu", emoji: "🏃", color: "tus-gok", desc: "3D koşu! Doğru harfin rayına geç", diff: "zor" },
  // Ray Koşusu: ayrı depoda (kosu-oyunu) derlenen birinci şahıs koşu, hazır paket public/games/sword-rails. Rota /oyunlar/raylar (App.tsx,
  // ayrı sayfa SwordRails.tsx; paket ?hassas=1 ile açılır: harf panosu patlamaz, efekt melodisiz).
  { id: "raylar", title: "Ray Koşusu", emoji: "🚂", color: "tus-zumrut", desc: "Vagonların üstünde koş, doğru harfin panosuna geç", diff: "zor" },
  { id: "platform", title: "Elif Ba Macerası", emoji: "🕌", color: "tus-gul", desc: "10 bölüm! Zıpla, koş, harf topla", diff: "zor" },
  // Küp Macerası: ayrı depoda derlenen 2B platform oyunu, hazır paket public/games/macera. Rota /oyunlar/macera (App.tsx, ayrı sayfa
  // Macera.tsx; paket ?hassas=1 ile açılır). Eski Elif Ba Macerası (platform) yerinde kalır.
  { id: "macera", title: "Küp Macerası", emoji: "🏔️", color: "tus-gok", desc: "12 bölüm! Zıpla, koş, kutuları aç, harfi seç", diff: "zor" },
  { id: "party", title: "Elifbâ Partisi", emoji: "🎉", color: "tus-altin", desc: "3B engel parkuru: çekiçten kaç, doğru kapıdan geç", diff: "zor" },
  { id: "kart", title: "Elifbâ Yarışı", emoji: "🏎️", color: "tus-gul", desc: "Minik kartla pistte tur at, doğru kapıdan geç", diff: "zor" },
  // Rüzgâr Rallisi: ayrı depoda derlenen 3B araba yarışı, hazır paket public/games/ralli (hassas derleme). Rota /oyunlar/ralli (App.tsx, ayrı
  // sayfa Ralli.tsx). Eski Elifbâ Yarışı (kart) yerinde kalır; ikisi aynı
  // listede durduğu için açıklamalar ayrışır: orada minik kart ve pist turu, burada araba ve ada/şehir yolu.
  { id: "ralli", title: "Rüzgâr Rallisi", emoji: "🏁", color: "tus-zumrut", desc: "Arabayla ada ve şehir yollarında, harfin altından geç", diff: "zor" },
  { id: "flappy", title: "Uçan Kuş", emoji: "🐤", color: "tus-gok", desc: "Doğru harfi yut, sorulara cevap ver", diff: "zor" },
  { id: "snake", title: "Yılan Oyunu", emoji: "🐍", color: "tus-zumrut", desc: "Harfleri ye, sınavı geç", diff: "zor" },
  { id: "runner", title: "Uzay Savaşı", emoji: "🚀", color: "tus-gok", desc: "Doğru hedefi vur, yanlışı vurma", diff: "zor" },
  { id: "match3", title: "Üçlü Eşleştir", emoji: "🍬", color: "tus-altin", desc: "3'lü dizip patlat", diff: "zor" },
];

const ONE_CIKAN = ["raylar", "survival", "ciftlik", "kart"];

const Games = () => {
  const [mode] = useGameMode();
  const kayitlar = useOyunKayitlari();
  // Kapalı oyunlar (kapaliOyun.ts) listede görünmez; ElifBa Koşusu kapalı, yerinde Ray Koşusu.
  const acik = GAMES.filter((g) => !oyunKapali(g.id));
  const visible = mode === "super" ? acik.filter((g) => SUPER_MODE_GAMES.has(g.id)) : acik;
  // En üstte, başlıksız: kullanıcının öne aldığı dört oyun, bu sırayla (13 Aralık 2026). Gerisi zorluğuna göre alttadır.
  const one = ONE_CIKAN.map((id) => visible.find((g) => g.id === id)).filter((g): g is GameDef => !!g);
  const kalan = visible.filter((g) => !ONE_CIKAN.includes(g.id));
  const kolay = kalan.filter((g) => g.diff === "kolay");
  const zor = kalan.filter((g) => g.diff === "zor");

  // ⚠️ Ö-4 — LİSTE KONUŞSUN. Kartlarda yalnız ad ve açıklama vardı; çocuk 15
  // oyunun hangisini oynadığını, hangisinde ne yaptığını göremiyordu. Rekor ve
  // "YENİ" rozeti özerkliği besler: neyi seçtiğini bilerek seçer.
  const Card = ({ g }: { g: GameDef }) => {
    const k = kayitlar[g.id];
    return (
      <Link
        key={g.id}
        to={`/oyunlar/${g.id}`}
        className={`tus ${g.color} relative flex flex-col items-center justify-center gap-1.5 rounded-3xl p-5 min-h-[150px]`}
      >
        {!k && (
          <span className="absolute right-2 top-2 rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-foreground">
            YENİ
          </span>
        )}
        <div className="text-5xl sm:text-6xl">{g.emoji}</div>
        <h2 className="text-lg sm:text-xl font-extrabold text-center leading-tight">{g.title}</h2>
        <p className="text-xs sm:text-sm font-semibold opacity-90 text-center leading-tight">{g.desc}</p>
        {k && (
          <div className="mt-1 flex flex-col items-center gap-0.5">
            <span className="rounded-full bg-black/15 px-2 py-0.5 text-[11px] font-extrabold tabular-nums">
              🏆 {k.enIyi} {k.birim}
            </span>
            <span className="text-[10px] font-bold opacity-75">{neZaman(k.son)}</span>
          </div>
        )}
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <RouteHead
        title={oyunlarMetni().baslik}
        description={oyunlarMetni().aciklama}
        path="/oyunlar"
      />
      <main className="container mx-auto max-w-3xl px-4 pb-20">
        <PageHeader title="Oyunlar" backTo="/" centered />

        <p className="text-center text-muted-foreground font-semibold mb-5 text-sm sm:text-base">
          {mode === "super" ? "Her doğru cevap harfin seviyesine sayılır" : "Hangi oyunu oynamak istersin?"}
        </p>

        {/* Dolap: Parti karakterinin kıyafeti (`src/lib/dolap.ts`); oyun sırasında değil, burada. */}
        <div className="mb-4 flex justify-center">
          <DolapDugmesi geri="/oyunlar" />
        </div>

        {one.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            {one.map((g) => <Card key={g.id} g={g} />)}
          </div>
        )}

        {zor.length > 0 && (
          <>
            <h3 className="mb-3 flex items-baseline gap-2 font-extrabold text-foreground">
              Zor oyunlar
              <span className="text-xs font-bold text-muted-foreground">hızlı, refleks ister</span>
            </h3>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
              {zor.map((g) => <Card key={g.id} g={g} />)}
            </div>
          </>
        )}

        {kolay.length > 0 && (
          <>
            <h3 className="mb-3 flex items-baseline gap-2 font-extrabold text-foreground">
              Kolay oyunlar
              <span className="text-xs font-bold text-muted-foreground">sakin, acele yok</span>
            </h3>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              {kolay.map((g) => <Card key={g.id} g={g} />)}
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default Games;
