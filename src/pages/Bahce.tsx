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
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Minimize2, Move, RotateCw, Footprints, Eye, Check } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { getAllTopics } from "@/data/subjects";
import { getTopicSrs, useSrsTick } from "@/data/srs";
import { getStreak, STREAK_EVENT } from "@/lib/streak";
import { cn } from "@/lib/utils";
import { bahce3BKur, type Bahce3B } from "./_bahce3b";
import { ESYA_AD, ODULLER, acikEsyalar, duzenOku, duzenUygula, duzenYaz, siradakiOdul, type Duzen, type Esya } from "@/lib/bahceDuzen";

// ---- sabitler ----
const SEEN_KEY = "elifba-garden-seen-v1";

// konu → çiçek rengi (hue). Sıra elifbaTopics ile aynı.
const TOPIC_HUES = [340, 28, 200, 130, 275, 190, 95, 45, 305, 160];

interface Flower { x: number; d: number; hue: number; kind: "flower" | "bud"; seed: number }
interface TreeEnt { x: number; hue: number; seed: number; konu: number }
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
    if (done) trees.push({ x: (ti + 0.5) / topics.length, hue, seed: strHash(t.id), konu: ti });
    topicStats.push({ title: t.title, emoji: t.emoji, hue, mastered: tm, total: t.items.length, done });
  });
  // arkadan öne çiz (derinlik)
  flowers.sort((a, b) => a.d - b.d);
  return { flowers, trees, mastered, budding, topics: topicStats };
}

type Phase = "morning" | "noon" | "evening" | "night";
function timePhase(): Phase {
  // Yalnız geliştirmede: `?evre=noon` gibi günün saatini zorlar (görsel denetim).
  const zorla = import.meta.env.DEV ? new URLSearchParams(location.search).get("evre") : null;
  if (zorla === "morning" || zorla === "noon" || zorla === "evening" || zorla === "night") return zorla;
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

  // Ödül eşyaları: HANGİSİ açık SRS'ten, YERİ çocuğun düzeninden (taşımadıysa elle tasarlanmış varsayılan).
  const [duzen, setDuzen] = useState<Duzen>(() => duzenOku());
  const esyalar = useMemo(
    () => duzenUygula(acikEsyalar({ mastered: garden.mastered, trees: garden.trees }), duzen),
    [garden.mastered, garden.trees, duzen],
  );
  const esyalarRef = useRef<Esya[]>(esyalar);
  esyalarRef.current = esyalar;
  const esyaDegisti = useCallback((e: Esya) => {
    setDuzen((d) => { const y = { ...d, [e.id]: { x: e.x, z: e.z, don: e.don } }; duzenYaz(y); return y; });
  }, []);

  // 3B sahne (bkz. `_bahce3b.ts`): sahne yalnız GÖSTERİR; bahçe yine SRS'ten türetilir.
  const sahneRef = useRef<Bahce3B | null>(null);
  const [kip, setKip] = useState<"bak" | "gez" | "duzen">("bak");
  const [secili, setSecili] = useState<string | null>(null);
  const [sahneYok, setSahneYok] = useState(false);
  useEffect(() => {
    const box = boxRef.current, canvas = canvasRef.current;
    if (!box || !canvas) return;
    let sahne: Bahce3B;
    try { sahne = bahce3BKur(canvas, box, phase, { degisti: esyaDegisti, secildi: setSecili }); } catch { setSahneYok(true); return; }
    sahneRef.current = sahne;
    sahne.esyalar(esyalarRef.current);
    sahne.veri(gardenRef.current, newBloomRef.current);
    return () => { sahneRef.current = null; sahne.kapat(); };
  }, [phase, esyaDegisti]);
  // Sıra önemli: önce eşyalar (çiçekler onların altından çekilir), sonra çiçekler (açılma gösterisi).
  useEffect(() => { sahneRef.current?.esyalar(esyalar); }, [esyalar]);
  useEffect(() => { sahneRef.current?.veri(garden, newBloom); }, [garden, newBloom]);
  useEffect(() => {
    sahneRef.current?.gez(kip === "gez");
    sahneRef.current?.duzenle(kip === "duzen");
    if (kip !== "duzen") setSecili(null);
  }, [kip]);

  // Sürükleme: gezerken yön çubuğu; düzenlemede eşyaya basıldıysa eşyayı taşır; öteki hâllerde kamerayı çevirir.
  const basRef = useRef<{ x: number; y: number; esya: boolean } | null>(null);
  const [cubuk, setCubuk] = useState<{ x: number; y: number } | null>(null);
  const ekranNoktasi = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { nx: ((e.clientX - r.left) / r.width) * 2 - 1, ny: -(((e.clientY - r.top) / r.height) * 2 - 1) };
  };
  const basildi = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const { nx, ny } = ekranNoktasi(e);
    const esya = kip === "duzen" && !!sahneRef.current?.tut(nx, ny);
    basRef.current = { x: e.clientX, y: e.clientY, esya };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (kip === "gez") { const r = e.currentTarget.getBoundingClientRect(); setCubuk({ x: e.clientX - r.left, y: e.clientY - r.top }); }
  };
  const suruklendi = (e: React.PointerEvent) => {
    const b = basRef.current; if (!b) return;
    if (b.esya) { const { nx, ny } = ekranNoktasi(e); sahneRef.current?.tasi(nx, ny); }
    else sahneRef.current?.surukle(e.clientX - b.x, e.clientY - b.y);
  };
  const birakildi = () => {
    const b = basRef.current; basRef.current = null; setCubuk(null);
    if (b?.esya) sahneRef.current?.birak(); else sahneRef.current?.surukle(0, 0, true);
  };

  // Klavye (PC): gezerken WASD/ok tuşları; düzenlemede R seçili eşyayı döndürür.
  useEffect(() => {
    if (kip === "bak") return;
    const basili = new Set<string>();
    const yaz = () => {
      const h = (a: string, b: string) => (basili.has(a) || basili.has(b) ? 1 : 0);
      sahneRef.current?.tus(h("KeyD", "ArrowRight") - h("KeyA", "ArrowLeft"), h("KeyW", "ArrowUp") - h("KeyS", "ArrowDown"));
    };
    const asagi = (e: KeyboardEvent) => {
      if (kip === "duzen") { if (e.code === "KeyR") sahneRef.current?.dondur(); return; }
      if (/^(Key[WASD]|Arrow)/.test(e.code)) { e.preventDefault(); basili.add(e.code); yaz(); }
    };
    const yukari = (e: KeyboardEvent) => { basili.delete(e.code); yaz(); };
    window.addEventListener("keydown", asagi); window.addEventListener("keyup", yukari);
    return () => { window.removeEventListener("keydown", asagi); window.removeEventListener("keyup", yukari); sahneRef.current?.tus(0, 0); };
  }, [kip]);

  // Tam ekran: bahçe kutusu ekranı kaplar. Tarayıcının kendi tam ekranı da istenir (adres çubuğu gizlensin);
  // iPhone gibi bunu desteklemeyen yerde yalnız kutu büyür. Esc ya da tarayıcının çıkışı ikisini birden kapatır.
  const [tam, setTam] = useState(false);
  const tamAc = () => {
    setTam(true);
    const k = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
    try { const p = k.requestFullscreen?.(); if (p) p.catch(() => {}); else k.webkitRequestFullscreen?.(); } catch { /* desteklenmiyor */ }
  };
  const tamKapat = () => {
    setTam(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
  useEffect(() => {
    if (!tam) return;
    const fs = () => { if (!document.fullscreenElement) setTam(false); };
    const esc = (e: KeyboardEvent) => { if (e.code === "Escape") tamKapat(); };
    document.addEventListener("fullscreenchange", fs); window.addEventListener("keydown", esc);
    const eski = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("fullscreenchange", fs); window.removeEventListener("keydown", esc); document.body.style.overflow = eski; };
  }, [tam]);

  // Baştaki düzene dönüş iki dokunuşludur (yanlışlıkla bütün emeği silmesin).
  const [sifirSor, setSifirSor] = useState(false);
  useEffect(() => { if (!sifirSor) return; const t = window.setTimeout(() => setSifirSor(false), 3000); return () => window.clearTimeout(t); }, [sifirSor]);
  const sifirla = () => {
    if (!sifirSor) { setSifirSor(true); return; }
    setSifirSor(false); duzenYaz({}); setDuzen({});
  };

  const totalItems = garden.topics.reduce((a, t) => a + t.total, 0);
  const pct = totalItems ? Math.round((garden.mastered / totalItems) * 100) : 0;
  const sirada = siradakiOdul(garden.mastered);
  const onceki = [...ODULLER].reverse().find((o) => o.esik <= garden.mastered)?.esik ?? 0;
  const seciliEsya = secili ? esyalar.find((e) => e.id === secili) : undefined;
  const tasindi = Object.keys(duzen).length > 0;
  const ipucu = kip === "gez" ? "Parmağını sürükle, Mim yürüsün"
    : kip === "duzen" ? (seciliEsya ? `${ESYA_AD[seciliEsya.tur]}: sürükle, taşı` : "Bir eşyayı tut ve sürükle")
    : "Sürükle, bahçeyi çevir";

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
          className={cn(
            "select-none overflow-hidden bg-sky-200",
            tam ? "fixed inset-0 z-50" : "relative w-full rounded-2xl shadow-card border-4 border-success/40",
          )}
          style={tam
            ? { touchAction: "none" }
            : { aspectRatio: "1 / 1", maxHeight: "62vh", margin: "0 auto", contain: "layout paint size", touchAction: "none" }}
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

          {/* Üst sağ: tam ekran */}
          <div className="absolute right-2 top-2 z-20">
            <button
              type="button"
              onClick={tam ? tamKapat : tamAc}
              aria-label={tam ? "Tam ekrandan çık" : "Tam ekran"}
              className="tus tus-beyaz flex h-11 w-11 items-center justify-center rounded-xl text-foreground"
            >
              {tam ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
            </button>
          </div>

          {garden.mastered + garden.budding === 0 && kip === "bak" && (
            <div className="pointer-events-none absolute inset-x-3 bottom-20 z-10 rounded-2xl bg-card/95 px-4 py-2 text-center">
              <div className="text-sm font-extrabold text-success">Bahçen seni bekliyor</div>
              <div className="text-xs font-bold text-muted-foreground leading-relaxed">
                Bir harfi ustalaşınca ilk çiçeğin açacak.
              </div>
            </div>
          )}

          {/* Alt araç çubuğu: kipler; düzenlemede seçili eşyayı döndürme */}
          <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-1.5 px-2 pb-2">
            <span className="rounded-full bg-black/35 px-3 py-0.5 text-[11px] font-bold text-white">{ipucu}</span>
            <div className="flex items-center justify-center gap-2">
              {kip === "duzen" ? (
                <>
                  <button type="button" onClick={() => sahneRef.current?.dondur()} disabled={!seciliEsya}
                    className="tus tus-beyaz flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-extrabold text-foreground disabled:opacity-50">
                    <RotateCw className="h-4 w-4" /> Döndür
                  </button>
                  {tasindi && (
                    <button type="button" onClick={sifirla}
                      className={cn("tus rounded-xl px-3 py-2 text-sm font-extrabold", sifirSor ? "tus-gul text-white" : "tus-beyaz text-foreground")}>
                      {sifirSor ? "Emin misin?" : "İlk düzen"}
                    </button>
                  )}
                  <button type="button" onClick={() => setKip("bak")}
                    className="tus tus-zumrut flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-extrabold">
                    <Check className="h-4 w-4" /> Bitti
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => setKip(kip === "gez" ? "bak" : "gez")} aria-pressed={kip === "gez"}
                    className={cn("tus flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-extrabold", kip === "gez" ? "tus-beyaz text-foreground" : "tus-zumrut")}>
                    {kip === "gez" ? <><Eye className="h-4 w-4" /> Yukarıdan bak</> : <><Footprints className="h-4 w-4" /> Bahçede gez</>}
                  </button>
                  {esyalar.length > 0 && (
                    <button type="button" onClick={() => setKip("duzen")}
                      className="tus tus-beyaz flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-extrabold text-foreground">
                      <Move className="h-4 w-4" /> Düzenle
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Sıradaki ödül: kaç çiçek kaldı */}
        <div className="mt-3 rounded-2xl border-2 border-border/50 bg-card p-3">
          {sirada ? (
            <>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-extrabold text-foreground">Sıradaki ödül: {sirada.ad}</span>
                <span className="text-xs font-bold text-muted-foreground whitespace-nowrap">{sirada.kalan} çiçek daha</span>
              </div>
              <div className="mt-2 h-3 overflow-hidden rounded-full border border-border bg-muted">
                <div className="h-full rounded-full bg-warning transition-all duration-500" style={{ width: `${Math.round(((garden.mastered - onceki) / (sirada.esik - onceki)) * 100)}%` }} />
              </div>
            </>
          ) : (
            <div className="text-sm font-extrabold text-success">Bütün ödülleri kazandın!</div>
          )}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {ODULLER.map((o) => {
              const acik = garden.mastered >= o.esik;
              return (
                <span key={o.ad} className={cn("rounded-full border px-2 py-0.5 text-[10px] font-bold",
                  acik ? "border-success/50 bg-success/10 text-success" : "border-border/60 text-muted-foreground")}>
                  {acik ? "✓ " : `${o.esik} · `}{o.ad}
                </span>
              );
            })}
          </div>
        </div>

        {/* genel ilerleme */}
        <div className="mt-3 flex items-center gap-2">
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
          Her ustalaştığın harf bir çiçek açar · Çiçekler çoğaldıkça bahçene yol, bank, şadırvan ve cami gelir · Biten konu bir ağaç olur
        </p>
      </main>
    </div>
  );
};

export default Bahce;
