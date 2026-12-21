import { currentGameTitle } from "./gameCopy";
import { useEffect, useMemo, useRef, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useTamEkranYasami } from "@/hooks/useTamEkranYasami";
import { playItem, playFeedback } from "@/lib/audio";
import { gamePool, oyunYazisi, shuffle } from "./_shared";
import { useAge } from "@/lib/age";
import { getZorluk, type Zorluk } from "@/lib/zorluk";
import type { ContentItem } from "@/data/types";
import { cn } from "@/lib/utils";
import { Volume2 } from "lucide-react";
import { sfx, titre } from "@/lib/juice";
import { useOyunSonu } from "@/lib/oyunSonucu";
import { EmojiView } from "@/components/EmojiView";
import { emojiSvgYolu } from "@/lib/emojiSvg";

/**
 * Tahtanın kenarı: genişliğe ve YÜKSEKLİĞE sığar (360×640'ta başlık, üst
 * şerit ve ipucu satırı ≈14rem tutar). ⚠️ Parça kırpması bu değere bağlı.
 */
const TAHTA = "min(100vw - 2rem, 24rem, 100dvh - 14rem)";

/**
 * Arka plan sahnesi: pastel gökyüzü + ahşap masa, masada dağınık birkaç
 * yapboz parçası. Hareketsizdir (yanıp sönme yok; azaltılmış hareket
 * tercihinde de aynı), dokunmayı engellemez.
 */
const PARCA_YOLU =
  "M10 10h22a9 9 0 1 1 16 0h22v22a9 9 0 1 0 0 16v22H48a9 9 0 1 0-16 0H10V48a9 9 0 1 1 0-16z";
const MasaSahnesi = () => (
  <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
    <div className="absolute inset-0 bg-gradient-to-b from-[#dff1ff] via-[#fdf3e3] to-[#fdf3e3]" />
    <svg className="absolute left-0 top-[18%] h-[22%] w-full" viewBox="0 0 400 100" preserveAspectRatio="none">
      <path d="M0 70 Q60 20 130 55 T260 50 T400 40 V100 H0z" fill="#cdebc4" />
      <path d="M0 85 Q90 45 190 78 T400 70 V100 H0z" fill="#b6e0aa" />
    </svg>
    <div
      className="absolute inset-x-0 bottom-0 top-[38%]"
      style={{
        background:
          "repeating-linear-gradient(176deg, rgba(120,72,32,0.07) 0 3px, transparent 3px 38px), linear-gradient(180deg, #e9bf8d 0%, #d9a46f 55%, #c98f5a 100%)",
        boxShadow: "inset 0 10px 18px -10px rgba(90,50,20,0.45)",
      }}
    />
    <svg className="absolute bottom-[4%] left-[3%] h-20 w-20 rotate-[-14deg] opacity-80" viewBox="0 0 80 80">
      <path d={PARCA_YOLU} fill="#f9a8d4" stroke="#fff" strokeWidth="3" />
    </svg>
    <svg className="absolute bottom-[9%] right-[5%] h-16 w-16 rotate-[18deg] opacity-80" viewBox="0 0 80 80">
      <path d={PARCA_YOLU} fill="#93c5fd" stroke="#fff" strokeWidth="3" />
    </svg>
    <svg className="absolute bottom-[1%] right-[30%] h-12 w-12 rotate-[40deg] opacity-70" viewBox="0 0 80 80">
      <path d={PARCA_YOLU} fill="#fde68a" stroke="#fff" strokeWidth="3" />
    </svg>
  </div>
);

/**
 * Yapboz — yaşa göre:
 *   3-4 yaş → 2x2  (4 parça)
 *   5-6 yaş → 3x3  (9 parça)
 * Tap-to-swap. Bittiğinde nesnenin adı seslendirilir.
 */
/**
 * Parça sayısı YAŞA göre, zorluk onu bir basamak kaydırır.
 *
 * ⚠️ YAŞ TABAN, ZORLUK KAYDIRMA: yaşı silip yalnız zorluğa bakmak 4 yaşındaki
 * çocuğu Zor'da 16 parçaya atıyordu. Zorluk en fazla ±1 basamak oynatır ve
 * 2×2'nin altına inilmez (tek parça yapboz değildir).
 */
function gridForAge(age: number | null, z: Zorluk = getZorluk()): number {
  const taban = !age || age <= 4 ? 2 : 3;   // 4 parça / 9 parça
  const kaydir = z === "kolay" ? -1 : z === "zor" ? 1 : 0;
  return Math.max(2, Math.min(4, taban + kaydir));
}

const PuzzleGame = () => {
  // Tam ekran düğmesi başlıkta (kullanıcı, 21 Aralık 2026: her oyunda isteyen tam ekran oynasın). Çıkınca kapanır.
  useTamEkranYasami();
  const [age] = useAge();
  const N = gridForAge(age);

  // Yapboz için uygun olmayan tek-renk / düz şekil görsellerini ayıkla.
  // Tek ton emojiler (turuncu/mavi/sarı kareler vs.) yapbozda hep aynı parça gibi görünüyor.
  const BLOCKED_EMOJIS = new Set([
    "⬛","⬜","🟥","🟧","🟨","🟩","🟦","🟪","🟫",
    "⭕","🔴","🟠","🟡","🟢","🔵","🟣","⚫","⚪","🟤",
    "🔺","🔻","🔶","🔷","🔸","🔹","▪️","▫️","◼️","◻️","◾","◽","▬","⬡",
  ]);
  const pool = useMemo(
    () => gamePool().filter((p) => p.emoji && [...p.emoji].length <= 2 && !BLOCKED_EMOJIS.has(p.emoji)),
    [],
  );
  const [item, setItem] = useState<ContentItem | null>(null);
  const [tiles, setTiles] = useState<number[]>([]);
  const [first, setFirst] = useState<number | null>(null);
  const [solved, setSolved] = useState(false);
  const [oturan, setOturan] = useState<number[]>([]);
  const [score, setScore] = useState(0);

  /**
   * Rekor = bu oturumda kaç yapboz tamamlandı. Oyunun bitişi yok, her yapboz
   * bir "tur"; skor kümülatif olduğu için her çözümde kayıt tazelenir ve en
   * iyisi kalır. ⚠️ Aynı çağrı GÜNLÜK SERİYİ de besliyor — Yapboz kayıt
   * katmanına hiç bağlı değildi, oynayan çocuğun serisi ilerlemiyordu.
   */
  const rapor = useOyunSonu("puzzle", solved, score, { birim: "yapboz" });

  const sizeRef = useRef<HTMLDivElement>(null);

  const startNew = () => {
    if (pool.length === 0) return;
    const it = pool[Math.floor(Math.random() * pool.length)];
    setItem(it);
    const total = N * N;
    let arr = Array.from({ length: total }, (_, i) => i);
    do { arr = shuffle(arr); } while (arr.every((v, i) => v === i));
    setTiles(arr);
    setFirst(null);
    setSolved(false);
  };

  useEffect(() => { startNew(); /* eslint-disable-line react-hooks/exhaustive-deps */ }, [N]);

  const tap = (i: number) => {
    if (solved) return;
    // Seçme ve takas AYRI sesler: çocuk hangi aşamada olduğunu duyarak da
    // anlasın (parça seçildi mi, yer değişti mi).
    if (first === null) { sfx("kaydir"); setFirst(i); return; }
    if (first === i) { sfx("kaydir"); setFirst(null); return; }
    const next = [...tiles];
    [next[first], next[i]] = [next[i], next[first]];
    sfx("patlat");
    setTiles(next);
    setFirst(null);

    // ⚠️ DOĞRU YERE OTURAN PARÇA GÖRÜNSÜN: yapbozun tek geri bildirimi
    // "bitti" idi; aradaki her doğru hamle sessizdi. Artık yeni yerine oturan
    // parça bir kez "pop" yapıyor — ilerleme hamle hamle okunuyor.
    const yeniDogru: number[] = [];
    for (const idx of [first, i]) if (next[idx] === idx && tiles[idx] !== idx) yeniDogru.push(idx);
    if (yeniDogru.length) {
      setOturan(yeniDogru);
      setTimeout(() => setOturan([]), 340);
    }

    if (next.every((v, idx) => v === idx)) {
      setSolved(true);
      setScore((s) => s + 1);
      if (item) {
        // Doğru cevap sesi → sonra harfin gerçek okunuşu
        sfx("bitis");
        playFeedback(true);
        setTimeout(() => { void playItem(item); }, 300);
      }
    }
  };

  const sayItem = () => { if (item) void playItem(item); };

  // ⚠️ Resim emoji YAZI TİPİYLE çizilince bulanıktı (telefonun emoji fontu
  // ≈136 px bit eşlem, burada 6-7 kat büyüyor). SVG'si olan emoji keskin
  // `<img>` ile çizilir; olmayan (çoklu emoji kartları vb.) eski metin yoluna düşer.
  const resimYolu = emojiSvgYolu(item?.emoji);

  return (
    <div className="relative isolate flex min-h-[100dvh] flex-col">
      <MasaSahnesi />
      <main className="container mx-auto flex max-w-xl flex-1 flex-col px-4 pb-6">
        <PageHeader title={`🧩 ${currentGameTitle("puzzle", "Yapboz")}`} backTo="/oyunlar" centered onReset={startNew} tamEkran />

        <div className="flex flex-1 flex-col justify-center pb-[6vh]">
        <div className="mb-3 flex items-center justify-between text-sm font-bold">
          <span>⭐ {score}</span>
          <button
            onClick={sayItem}
            disabled={!item}
            className="rounded-full bg-primary text-primary-foreground px-3 py-1.5 shadow-soft border-2 border-primary font-bold flex items-center gap-1 disabled:opacity-40"
            aria-label={oyunYazisi("Nesnenin adını dinle", "Listen to the name of the picture")}
          >
            <Volume2 className="h-4 w-4" /> {oyunYazisi("Dinle", "Listen")}
          </button>
          <span className="text-muted-foreground">{N}×{N} • {age ? oyunYazisi(`${age} yaş`, `${age} years old`) : ""}</span>
        </div>

        <div
          ref={sizeRef}
          className="relative mx-auto aspect-square rounded-3xl bg-card border-4 border-warning/40 shadow-card p-2 overflow-hidden"
          style={{ width: TAHTA, ["--tile" as string]: `calc((${TAHTA} - 1rem) / ${N})` }}
        >
          <div
            className="grid gap-1 h-full w-full"
            style={{ gridTemplateColumns: `repeat(${N}, 1fr)` }}
          >
            {tiles.map((val, idx) => {
              const row = Math.floor(val / N);
              const col = val % N;
              const correct = val === idx;
              return (
                <button
                  key={idx}
                  // ⚠️ DOKUNMA TEPKİSİ `pointerdown`'DA: `click` parmağın
                  // KALKMASINI bekliyor — yani geri bildirim çocuğun parmağını
                  // kaldırmasına kadar gecikiyor. Bu dokunuşun BİR CEVAP
                  // OLMADIĞI oyunlarda (kart çevirme, taş seçme, parça takası)
                  // basma anında tepki vermek doğru; yanlışlıkla dokunmanın
                  // SRS bedeli yok. (Cevap sayılan yerler `click`te kaldı.)
                  onPointerDown={() => tap(idx)}
                  className={cn(
                    "relative overflow-hidden rounded-lg border-2 transition-bouncy active:scale-95",
                    first === idx
                      ? "border-primary scale-95 ring-4 ring-primary/40"
                      : solved && correct
                      ? "border-success"
                      : "border-border/40",
                    "bg-gradient-to-br from-card to-muted/50",
                    oturan.includes(idx) && "animate-juice-pop border-success ring-4 ring-success/50",
                  )}
                  aria-label={oyunYazisi(`Parça ${idx + 1}`, `Piece ${idx + 1}`)}
                >
                  {resimYolu ? (
                    <img
                      src={resimYolu}
                      alt=""
                      aria-hidden
                      draggable={false}
                      decoding="async"
                      className="pointer-events-none absolute max-w-none select-none object-contain"
                      style={{
                        width: `${N * 100}%`,
                        height: `${N * 100}%`,
                        top: `-${row * 100}%`,
                        left: `-${col * 100}%`,
                      }}
                    />
                  ) : item?.emoji ? (
                    <span
                      aria-hidden
                      className="absolute inset-0 leading-none select-none flex items-center justify-center"
                      style={{
                        width: `${N * 100}%`,
                        height: `${N * 100}%`,
                        top: `-${row * 100}%`,
                        left: `-${col * 100}%`,
                        fontSize: `calc(var(--tile) * ${N * 0.95})`,
                      }}
                    >
                      {item.emoji}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {solved && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-success/85 backdrop-blur-sm animate-bounce-in">
              {resimYolu ? (
                <img src={resimYolu} alt="" aria-hidden draggable={false} decoding="async" className="mb-2 h-28 w-28 select-none" />
              ) : (
                <div className="text-7xl mb-2"><EmojiView value={item?.emoji} /></div>
              )}
              <div className="text-2xl font-extrabold text-white mb-1">{item?.label}</div>
              <div className="text-3xl font-extrabold text-white text-shadow-soft mb-1">
                🎉 {oyunYazisi("Aferin!", "Well done!")}
              </div>
              <div className="mb-4 text-sm font-bold text-white/90">
                {oyunYazisi(`${score} yapboz`, `${score} ${score === 1 ? "puzzle" : "puzzles"}`)}
                {rapor?.rekor && <span className="ml-1">· 🏆 {oyunYazisi("rekor!", "record!")}</span>}
                {!rapor?.rekor && rapor?.oncekiEnIyi != null && (
                  <span className="ml-1">· {oyunYazisi("rekorun", "your record")} {rapor.oncekiEnIyi}</span>
                )}
              </div>
              <button
                onClick={startNew}
                className="rounded-full bg-white text-success px-6 py-3 font-extrabold shadow-soft active:scale-95"
              >
                {oyunYazisi("Yeni Yapboz", "New puzzle")}
              </button>
            </div>
          )}
        </div>

        <p className="mt-4 text-center text-sm font-bold text-[#6b4423]">
          {oyunYazisi("İki parçaya dokun → yerleri değişir", "Tap two pieces → they swap places")}
        </p>
        </div>
      </main>
    </div>
  );
};

export default PuzzleGame;
