// 🌳 "Harf Bahçem" — büyüyen bahçe meta-oyunu.
//
// DAVRANIŞ BİLİMİ (yatırım/sünk-maliyet kancasının ETİK sürümü): çocuk
// çalıştıkça KENDİNE ait kalıcı bir dünya büyür → yarın geri gelme motivasyonu
// (koleksiyon mekaniği). Zorlama/korku yok; sadece "benim bahçem gelişiyor"
// gururu. Bahçe TAMAMEN mevcut SRS verisinden TÜRETİLİR (ayrı kayıt yok,
// desenkron olamaz): her ustalaşılan (L4) öğe bir çiçek açar, tomurcuklanan
// (L3) öğe bir filiz olur, biten her konu bir ağaç diker. Kelebek/kuş/çeşme
// gibi canlılık toplam ustalıkla; güneş/gökkuşağı günlük seriyle artar.
//
// Sahne 3B blok adacık (bkz. `_bahce3b.ts`): gündüz/gece cihaz saatine göre, çocuk isterse içinde
// gezer. Karakter ana sayfadaki Mim'dir.
import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { getAllTopics } from "@/data/subjects";
import { getTopicSrs, useSrsTick } from "@/data/srs";
import { getStreak, STREAK_EVENT } from "@/lib/streak";
import { cn } from "@/lib/utils";
import { bahce3BKur, type Bahce3B } from "./_bahce3b";

// ---- sabitler ----
const SEEN_KEY = "elifba-garden-seen-v1";

// konu → çiçek rengi (hue). Sıra elifbaTopics ile aynı.
const TOPIC_HUES = [340, 28, 200, 130, 275, 190, 95, 45, 305, 160];

interface Flower { x: number; d: number; hue: number; kind: "flower" | "bud"; seed: number }
interface TreeEnt { x: number; hue: number; seed: number }
interface Garden {
  flowers: Flower[];
  trees: TreeEnt[];
  mastered: number;    // toplam L4
  budding: number;     // toplam L3
  topics: { title: string; emoji: string; hue: number; mastered: number; total: number; done: boolean }[];
}

function hash01(n: number) {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}
function strHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

// SRS'ten bahçeyi türet
function buildGarden(): Garden {
  const topics = getAllTopics().filter((t) => !t.noPractice && t.items.length > 0);
  const flowers: Flower[] = [];
  const trees: TreeEnt[] = [];
  const topicStats: Garden["topics"] = [];
  let mastered = 0, budding = 0;
  topics.forEach((t, ti) => {
    const hue = TOPIC_HUES[ti % TOPIC_HUES.length];
    const srs = getTopicSrs("quiz", t.id);
    let tm = 0;
    for (const it of t.items) {
      // Yalnız geliştirmede: `?bahce=dolu` dolu bir bahçeyi gösterir (görsel denetim; kayda dokunmaz).
      const deneme = import.meta.env.DEV && location.search.includes("bahce=dolu") ? (strHash(it.id + "d") < 0.55 || ti < 2 ? 4 : strHash(it.id + "e") < 0.4 ? 3 : 1) : 0;
      const lvl = deneme || (srs[it.id]?.level ?? 1);
      const seed = strHash(it.id);
      if (lvl >= 4) {
        flowers.push({ x: seed, d: hash01(seed * 991 + ti), hue, kind: "flower", seed });
        mastered++; tm++;
      } else if (lvl === 3) {
        flowers.push({ x: seed, d: hash01(seed * 991 + ti), hue, kind: "bud", seed });
        budding++;
      }
    }
    const done = tm === t.items.length && t.items.length > 0;
    if (done) trees.push({ x: (ti + 0.5) / topics.length, hue, seed: strHash(t.id) });
    topicStats.push({ title: t.title, emoji: t.emoji, hue, mastered: tm, total: t.items.length, done });
  });
  // arkadan öne çiz (derinlik)
  flowers.sort((a, b) => a.d - b.d);
  return { flowers, trees, mastered, budding, topics: topicStats };
}

type Phase = "morning" | "noon" | "evening" | "night";
function timePhase(): Phase {
  const h = new Date().getHours();
  if (h < 7) return "night";
  if (h < 11) return "morning";
  if (h < 17) return "noon";
  if (h < 20) return "evening";
  return "night";
}

const Bahce = () => {
  useSrsTick("quiz");
  const boxRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gardenRef = useRef<Garden>(buildGarden());
  const [garden, setGarden] = useState<Garden>(gardenRef.current);
  const [streak, setStreak] = useState(() => getStreak());
  const [newBloom, setNewBloom] = useState(0);
  const newBloomRef = useRef(0);
  const [haber, setHaber] = useState(true);

  // SRS/streak değişince bahçeyi tazele
  useEffect(() => {
    const refresh = () => {
      const g = buildGarden();
      gardenRef.current = g;
      setGarden(g);
      setStreak(getStreak());
    };
    window.addEventListener("elifba-srs-quiz-updated", refresh);
    window.addEventListener("elifba-progress-updated", refresh);
    window.addEventListener(STREAK_EVENT, refresh);
    return () => {
      window.removeEventListener("elifba-srs-quiz-updated", refresh);
      window.removeEventListener("elifba-progress-updated", refresh);
      window.removeEventListener(STREAK_EVENT, refresh);
    };
  }, []);

  // "son ziyaretten beri yeni açan çiçek" kutlaması
  useEffect(() => {
    let prev = 0;
    try { prev = parseInt(localStorage.getItem(SEEN_KEY) || "0", 10) || 0; } catch { /* ignore */ }
    const now = gardenRef.current.mastered;
    if (now > prev) { newBloomRef.current = now - prev; setNewBloom(now - prev); }
    try { localStorage.setItem(SEEN_KEY, String(now)); } catch { /* ignore */ }
    // Haber bir bildirimdir; bahçenin üstünde kalıcı durmaz.
    const t = window.setTimeout(() => setHaber(false), 5000);
    return () => window.clearTimeout(t);
  }, []);

  const phase = timePhase();

  // 3B sahne (bkz. `_bahce3b.ts`): sahne yalnız GÖSTERİR; bahçe yine SRS'ten türetilir.
  const sahneRef = useRef<Bahce3B | null>(null);
  const [gez, setGez] = useState(false);
  const [sahneYok, setSahneYok] = useState(false);
  useEffect(() => {
    const box = boxRef.current, canvas = canvasRef.current;
    if (!box || !canvas) return;
    let sahne: Bahce3B;
    try { sahne = bahce3BKur(canvas, box, phase); } catch { setSahneYok(true); return; }
    sahneRef.current = sahne;
    sahne.veri(gardenRef.current, newBloomRef.current);
    return () => { sahneRef.current = null; sahne.kapat(); };
  }, [phase]);
  useEffect(() => { sahneRef.current?.veri(garden, newBloom); }, [garden, newBloom]);
  useEffect(() => { sahneRef.current?.gez(gez); }, [gez]);

  // Sürükleme: gezerken parmağın başladığı yer yön çubuğunun ortasıdır; genel bakışta kamerayı çevirir.
  const basRef = useRef<{ x: number; y: number } | null>(null);
  const [cubuk, setCubuk] = useState<{ x: number; y: number } | null>(null);
  const basildi = (e: React.PointerEvent) => {
    basRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (gez) { const r = e.currentTarget.getBoundingClientRect(); setCubuk({ x: e.clientX - r.left, y: e.clientY - r.top }); }
  };
  const suruklendi = (e: React.PointerEvent) => {
    const b = basRef.current; if (!b) return;
    sahneRef.current?.surukle(e.clientX - b.x, e.clientY - b.y);
  };
  const birakildi = () => { basRef.current = null; setCubuk(null); sahneRef.current?.surukle(0, 0, true); };

  // Klavye (PC): WASD ve ok tuşları — yalnız gezerken.
  useEffect(() => {
    if (!gez) return;
    const basili = new Set<string>();
    const yaz = () => {
      const h = (a: string, b: string) => (basili.has(a) || basili.has(b) ? 1 : 0);
      sahneRef.current?.tus(h("KeyD", "ArrowRight") - h("KeyA", "ArrowLeft"), h("KeyW", "ArrowUp") - h("KeyS", "ArrowDown"));
    };
    const asagi = (e: KeyboardEvent) => { if (/^(Key[WASD]|Arrow)/.test(e.code)) { e.preventDefault(); basili.add(e.code); yaz(); } };
    const yukari = (e: KeyboardEvent) => { basili.delete(e.code); yaz(); };
    window.addEventListener("keydown", asagi); window.addEventListener("keyup", yukari);
    return () => { window.removeEventListener("keydown", asagi); window.removeEventListener("keyup", yukari); sahneRef.current?.tus(0, 0); };
  }, [gez]);

  const totalItems = garden.topics.reduce((a, t) => a + t.total, 0);
  const pct = totalItems ? Math.round((garden.mastered / totalItems) * 100) : 0;

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto max-w-xl px-4 pb-16">
        <PageHeader title="Harf Bahçem" backTo="/" centered />

        {/* özet şerit */}
        <div className="mb-2 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-card p-2 shadow-soft border-2 border-success/30">
            <div className="text-[10px] font-bold text-muted-foreground">🌸 Açan Çiçek</div>
            <div className="text-xl font-extrabold text-success">{garden.mastered}</div>
          </div>
          <div className="rounded-xl bg-card p-2 shadow-soft border-2 border-topic-doga/40">
            <div className="text-[10px] font-bold text-muted-foreground">🌳 Ağaç</div>
            <div className="text-xl font-extrabold text-topic-doga">{garden.trees.length}</div>
          </div>
          <div className="rounded-xl bg-card p-2 shadow-soft border-2 border-warning/30">
            <div className="text-[10px] font-bold text-muted-foreground">🔥 Seri</div>
            <div className="text-xl font-extrabold text-warning">{streak.count}</div>
          </div>
        </div>

        <div
          ref={boxRef}
          className="relative w-full overflow-hidden rounded-2xl shadow-card border-4 border-success/40 bg-sky-200 select-none"
          style={{ aspectRatio: "1 / 1", maxHeight: "62vh", margin: "0 auto", contain: "layout paint size", touchAction: "none" }}
          onPointerDown={basildi}
          onPointerMove={suruklendi}
          onPointerUp={birakildi}
          onPointerCancel={birakildi}
        >
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

          {sahneYok && (
            <div className="absolute inset-0 z-10 flex items-center justify-center px-6 text-center text-sm font-bold text-muted-foreground">
              Bu cihaz 3B bahçeyi çizemiyor.
            </div>
          )}

          {/* Yön çubuğu: parmağın bastığı yerde belirir (gezerken). */}
          {cubuk && (
            <div className="pointer-events-none absolute z-10 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white/70 bg-white/20" style={{ left: cubuk.x, top: cubuk.y }} />
          )}

          {newBloom > 0 && haber && (
            <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center"><div className="rounded-2xl bg-success px-4 py-2 font-extrabold text-white animate-bounce-in whitespace-nowrap">
              🌸 {newBloom} yeni çiçek açtı!
            </div></div>
          )}

          {garden.mastered + garden.budding === 0 && !gez && (
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 rounded-2xl bg-card/95 px-4 py-2 text-center">
              <div className="text-sm font-extrabold text-success">Bahçen seni bekliyor</div>
              <div className="text-xs font-bold text-muted-foreground leading-relaxed">
                Bir harfi ustalaşınca ilk çiçeğin açacak.
              </div>
            </div>
          )}
        </div>

        {/* Gezme: çocuk isterse bahçenin içinde yürür; istemezse bahçe kendi kendine döner. */}
        <div className="mt-3 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setGez((g) => !g)}
            aria-pressed={gez}
            className={cn("tus rounded-2xl px-6 py-3 text-base font-extrabold", gez ? "tus-beyaz text-foreground" : "tus-zumrut")}
          >
            {gez ? "Yukarıdan bak" : "Bahçede gez"}
          </button>
          <span className="text-[11px] font-bold text-muted-foreground">
            {gez ? "Parmağını sürükle, Mim yürüsün" : "Sürükle, bahçeyi çevir"}
          </span>
        </div>

        {/* genel ilerleme */}
        <div className="mt-2 flex items-center gap-2">
          <span className="text-[11px] font-extrabold text-muted-foreground whitespace-nowrap">Bahçe %{pct} doldu</span>
          <div className="flex-1 h-3 rounded-full bg-muted overflow-hidden border border-border">
            <div className="h-full rounded-full bg-success transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-sm">🌷</span>
        </div>

        {/* konu tarhları (renk lejantı + ilerleme) */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          {garden.topics.map((t) => (
            <div key={t.title} className={cn("flex items-center gap-2 rounded-xl bg-card p-2 shadow-soft border-2", t.done ? "border-success/50" : "border-border/40")}>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full" style={{ background: `hsl(${t.hue} 78% 62%)` }}>
                <span className="text-xs">{t.done ? "🌳" : "🌸"}</span>
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[11px] font-extrabold text-foreground truncate">{t.emoji} {t.title.replace(/^\d+\.\s*/, "")}</div>
                <div className="text-[10px] font-bold text-muted-foreground">{t.mastered}/{t.total} çiçek</div>
              </div>
              {t.done && <span className="text-[10px] font-extrabold text-success">✓</span>}
            </div>
          ))}
        </div>

        <p className="mt-3 text-center text-[11px] font-bold text-muted-foreground leading-relaxed">
          Her ustalaştığın harf bir çiçek açar 🌸 · Biten konu bir ağaç olur 🌳 · Her gün gel, bahçeni büyüt!
        </p>
      </main>
    </div>
  );
};

export default Bahce;
