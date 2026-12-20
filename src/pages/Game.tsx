import { Suspense, useEffect } from "react";
import { lazyYukle } from "@/lib/lazyYukle";
import { useParams, Navigate } from "react-router-dom";
import { useLockBodyScroll } from "@/hooks/useLockBodyScroll";
import { useGameSession } from "@/hooks/useGameSession";
import { releaseRemedy } from "@/lib/remedial";
import { RouteHead } from "@/components/RouteHead";
import { oyunMetni } from "@/lib/aramaMetni";
import { SayfaYukleniyor } from "@/components/SayfaYukleniyor";
import { oyunKapali, kapaliOyunYerine } from "@/lib/kapaliOyun";
const QuizGame = lazyYukle(() => import("./games/QuizGame"));
const MemoryGame = lazyYukle(() => import("./games/MemoryGame"));
const BalloonGame = lazyYukle(() => import("./games/BalloonGame"));
const SorterGame = lazyYukle(() => import("./games/SorterGame"));
const Match3Game = lazyYukle(() => import("./games/Match3Game"));
const TripleMatchGame = lazyYukle(() => import("./games/TripleMatchGame"));
const SnakeGame = lazyYukle(() => import("./games/SnakeGame"));
const FlappyGame = lazyYukle(() => import("./games/FlappyGame"));
const PuzzleGame = lazyYukle(() => import("./games/PuzzleGame"));
const RunnerGame = lazyYukle(() => import("./games/RunnerGame"));
const SubwayGame = lazyYukle(() => import("./games/SubwayGame"));
const PlatformGame = lazyYukle(() => import("./games/PlatformGame"));
const PartyGame = lazyYukle(() => import("./games/PartyGame"));
const KartGame = lazyYukle(() => import("./games/KartGame"));
const CiftlikGame = lazyYukle(() => import("./games/CiftlikGame"));

const GAMES = ["memory", "balloon", "sorter", "match3", "triple", "quiz", "snake", "flappy", "puzzle", "runner", "subway", "platform", "party", "kart", "ciftlik"] as const;

// Oyun adları ve tanımları `lib/aramaMetni.ts`te: önceden çizilen sayfa da aynı metni kullanır.

const Game = () => {
  useLockBodyScroll();
  const { gameId } = useParams<{ gameId: string }>();
  if (!GAMES.includes(gameId as typeof GAMES[number])) return <Navigate to="/oyunlar" replace />;
  // Kapalı oyun (kapaliOyun.ts): eski adres yerine geçen oyuna ya da listeye döner (ElifBa Koşusu → /oyunlar/raylar).
  if (oyunKapali(gameId)) return <Navigate to={kapaliOyunYerine(gameId!)} replace />;
  // Oyun süresi/oturum kaydı (anonim, sadece onay verilmişse)
  return <TrackedGame gameId={gameId!} />;
};

const TrackedGame = ({ gameId }: { gameId: string }) => {
  useGameSession(gameId);

  // Bitiş durumu OLMAYAN oyunlarda (balon, hafıza, kutu, üçlü…) telafi anı
  // = çocuğun oyundan çıktığı andır. Oyun içinde asla açılmaz.
  useEffect(() => () => { releaseRemedy(); }, []);
  // NOT: Normal modda "📝 Test sorusu sayıldı" bildirimi KALDIRILDI —
  // arada bir sayılan cevap mekaniğiyle birlikte (bkz. lib/gameProgress.ts).

  const meta = oyunMetni(gameId);
  const head = (
    <RouteHead
      title={meta.baslik}
      description={meta.aciklama}
      path={`/oyunlar/${gameId}`}
    />
  );

  const inner = (() => {
    switch (gameId) {
      case "memory": return <MemoryGame />;
      case "balloon": return <BalloonGame />;
      case "sorter": return <SorterGame />;
      case "match3": return <Match3Game />;
      case "triple": return <TripleMatchGame />;
      case "quiz": return <QuizGame />;
      case "snake": return <SnakeGame />;
      case "flappy": return <FlappyGame />;
      case "puzzle": return <PuzzleGame />;
      case "runner": return <RunnerGame />;
      case "subway": return <SubwayGame />;
      case "platform": return <PlatformGame />;
      case "party": return <PartyGame />;
      case "kart": return <KartGame />;
      case "ciftlik": return <CiftlikGame />;
      default: return <Navigate to="/oyunlar" replace />;
    }
  })();

  return <>{head}<Suspense fallback={<SayfaYukleniyor />}>{inner}</Suspense></>;
};

export default Game;
