import { currentGameTitle } from "./gameCopy";
import { useEffect, useRef, useState } from "react";
import { useOyunOturumu } from "@/lib/oyunOturumu";
import { useSecenekTuslari, usePcMi } from "@/lib/klavye";
import { rampa } from "@/lib/zorluk";
import { useOyunSonu } from "@/lib/oyunSonucu";
import { OyunSonuKarti } from "@/components/OyunSonuKarti";
import { sfx, titre } from "@/lib/juice";
import { PageHeader } from "@/components/PageHeader";
import { useTamEkranYasami } from "@/hooks/useTamEkranYasami";
import { playFeedback } from "@/lib/audio";
import { cn } from "@/lib/utils";
import { useSarsinti } from "@/lib/gameFeel";
import { Volume2, Eye } from "lucide-react";
import { gamePool, oyunYazisi } from "./_shared";
import { vurulanHavuz } from "./_kutsalSoru";
import { useAskLayer } from "./_askUI";
import { recordLetterMastery } from "@/data/srs";
import { pickNextGameItem, recordGameAnswer, showHintFor } from "@/lib/gameProgress";
import { useGameMode } from "@/lib/gameMode";
import type { ContentItem } from "@/data/types";

interface Balloon {
  uid: string;
  item: ContentItem;
  x: number; // 0-100 (yüzde)
  y: number; // 0-100 başlangıç y
  speed: number;
  popped: boolean;
}

/** B-1: bir dalgada kaç doğru balon. Küçük tutulur — dalga bir nefes anıdır. */
const DALGA_BOYU = 10;

const COLORS = ["bg-topic-pink", "bg-topic-blue", "bg-topic-orange", "bg-topic-purple", "bg-success", "bg-warning"];
/** Balon düğümü — COLORS ile AYNI sıra. ⚠️ Sınıf adı elle yazılır: Tailwind
 *  çalışma anında `replace` ile üretilen adı derlemez (renk hiç çıkmazdı). */
const DUGUM = ["border-b-topic-pink", "border-b-topic-blue", "border-b-topic-orange", "border-b-topic-purple", "border-b-success", "border-b-warning"];

const BalloonGame = () => {
  // Tam ekran düğmesi başlıkta (kullanıcı, 21 Aralık 2026: her oyunda isteyen tam ekran oynasın). Çıkınca kapanır.
  useTamEkranYasami();
  const oturum = useOyunOturumu();
  const ask = useAskLayer();
  const [mode] = useGameMode();
  const isSuper = mode === "super";
  const [target, setTarget] = useState<ContentItem | null>(null);
  const [balloons, setBalloons] = useState<Balloon[]>([]);
  const [score, setScore] = useState(0);
  // ⚠️ SARSINTI OYUN ALANINA, SAYFAYA DEĞİL (gameFeel.ts): skor ve kalpler
  // okunur kalsın; çocukta bütün sayfayı sarsmak mide bulandırıyor.
  const { sinif: sarsSinif, sars } = useSarsinti();
  const [misses, setMisses] = useState(0);
  // ⚠️ B-1 DALGA YAPISI: oyun hiç bitmiyordu — hedef yok, kayıp yok, kapanış
  // yok. Çocuk oyunu BİTİRMİYOR, terk ediyor; terk edilen oyuna dönülmez.
  // 10 balonluk dalgalar hem hedef verir hem "bir dalga daha / burada
  // bırakabilirim" anını doğal olarak yaratır.
  const [dalga, setDalga] = useState(1);
  const [dalgaSkor, setDalgaSkor] = useState(0);
  const [dalgaBitti, setDalgaBitti] = useState(false);
  const [oyunBittiMi, setOyunBittiMi] = useState(false);
  /**
   * ⚠️ BİTEN DALGA SAYISI `dalga`, `dalga - 1` DEĞİL. Oyunu bitirmenin tek
   * yolu dalga sonu penceresindeki "Bitir"; o an `dalga` az önce BİTİRİLEN
   * dalganın numarası (sayaç ancak "sonraki dalga"da artıyor). `dalga - 1`
   * yazıldığı için 1. dalgayı bitirip duran çocuk oyun sonunda "0 dalga"
   * görüyordu ve rekor defterine 0 yazılıyordu (tarayıcıda oynandı).
   */
  const bitenDalga = dalgaBitti ? dalga : dalga - 1;
  const rapor = useOyunSonu("balloon", oyunBittiMi, bitenDalga, { birim: "dalga" });
  // ⚠️ DOĞRU İŞARETİ BALONUN YERİNDE: eskiden bütün oyun alanı sarı parlıyordu; çocuk
  // hangi balonun doğru olduğunu değil "ekran parladı"yı görüyordu (kullanıcı, 26 Kasım 2026).
  // İşaret patlayan balonun o anki konumunda belirir, hafifçe yükselip söner.
  const [isaret, setIsaret] = useState<{ k: string; x: number; y: number } | null>(null);
  /** Doğru cevap sayısı — rampa buna bakar (skor değil). */
  const dogruRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);
  /**
   * ⚠️ KONUM HER KAREDE REACT'E YAZILMAZ — DOM'A YAZILIR.
   *
   * Eskiden döngü `setBalloons(bs => bs.map(b => ({ ...b, y: ... })))` diyordu:
   * saniyede 60 kez yeni bir dizi + her balon için yeni bir nesne + bütün
   * balonların React'te yeniden çizilmesi. Ölçüldü (`tools/perf/cop.mjs`,
   * CPU 4× yavaşlatılmış): **23 KB/kare**, yani saniyede 1.4 MB çöp. Çöp
   * toplayıcı bu yükü birkaç saniyede bir TEK KAREDE topluyor ve oyun
   * takılıyor — ortalama fps 60 görünse bile.
   *
   * Artık balon nesneleri YERİNDE değiştiriliyor ve konum doğrudan DOM'a
   * yazılıyor; React yalnız YAPI değişince (yeni dalga, patlayan balon)
   * çalışıyor. `balonRef` ile `balloons` AYNI nesneleri gösterir.
   */
  const balonRef = useRef<Balloon[]>([]);
  const elRef = useRef(new Map<string, HTMLElement>());
  const turBittiRef = useRef(false);

  const newRound = () => {
    const pool = vurulanHavuz("balloon", gamePool());
    const tgt = pickNextGameItem(pool) || pool[0];
    setTarget(tgt);
    // Klasikte 5 balon; şimşek/tabela modunda şık sayısı azalır (yazı okumak
    // glif taramaktan yavaştır, balonlar da yukarı kaçıyor).
    const all = ask.secenekler(pool, tgt, 5);
    // Yatay yerleşim şık SAYISINA göre — 2 balonu sola yığmasın.
    const aralik = 100 / (all.length + 1);
    const yeni: Balloon[] = all.map((it, i) => ({
      uid: `${it.id}-${Date.now()}-${i}`,
      item: it,
      x: aralik * (i + 1) + (Math.random() * 6 - 3),
      y: 100 + i * 15,
      // ⚠️ Hız RAMPAYA bağlı. Eskiden 0.18-0.30 arası rastgeleydi ve skordan
      // tamamen bağımsızdı: balonlar 50 doğru sonra da aynı tempoda çıkıyordu.
      speed: (0.18 + Math.random() * 0.12) * rampa(dogruRef.current),
      popped: false,
    }));
    balonRef.current = yeni;
    elRef.current.clear();
    turBittiRef.current = false;
    setBalloons(yeni);
    void ask.sor(tgt);
  };

  // ⚠️ Döngü `newRound`u DOĞRUDAN çağıramaz: rAF etkisi bir kez kuruluyor ve
  // mount anındaki kopyayı yakalıyor; o kopya eski `ask` katmanını (soru
  // yöntemi) taşır. Ref her render'da tazelenir.
  const newRoundRef = useRef(newRound);
  newRoundRef.current = newRound;

  // Animasyon
  useEffect(() => {
    const tick = (ts: number) => {
      if (!lastTickRef.current) lastTickRef.current = ts;
      const dt = Math.min(50, ts - lastTickRef.current);
      lastTickRef.current = ts;
      const bs = balonRef.current;
      let hepsiGecti = bs.length > 0;
      for (const b of bs) {
        if (!b.popped) {
          b.y -= b.speed * dt * 0.06;           // YENİ NESNE YOK, yerinde
          const el = elRef.current.get(b.uid);
          if (el) el.style.bottom = `${b.y}%`;  // React'i uyandırmadan çiz
        }
        if (!b.popped && b.y >= -20) hepsiGecti = false;
      }
      // ⚠️ TUR BİTİŞİ ARTIK DÖNGÜDE ÖLÇÜLÜR: eskiden `useEffect([balloons])`
      // ile ölçülüyordu, yani her karede state güncellenmesine BAĞLIYDI.
      // Konum artık state'e yazılmadığı için o efekt hiç tetiklenmezdi.
      if (hepsiGecti && !turBittiRef.current) {
        turBittiRef.current = true;
        oturum.zamanla(() => newRoundRef.current(), 400);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { newRound(); }, []);

  useEffect(() => {
    const h = () => { setScore(0); setMisses(0); dogruRef.current = 0; newRound(); };
    window.addEventListener("games-lang-change", h);
    return () => window.removeEventListener("games-lang-change", h);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // PC: 1-5 tuşlarıyla balon patlatılabilsin (patlamış balon atlanır).
  const pc = usePcMi();
  useSecenekTuslari(balloons.length, (i) => { const b = balloons[i]; if (b && !b.popped) void pop(b); });
  const pop = async (b: Balloon) => {
    const oturumJetonu = oturum.jeton();
    // ⚠️ SES ŞIKLARI: ilk dokunuş yalnız DİNLETİR, ikincisi seçer. Şık
    // görünmez (hoparlör) olduğu için dinlemeden seçmek kör atış olurdu.
    // Öteki modlarda `onayla` hep true döner.
    if (!ask.onayla(b.item)) return;
    if (b.popped || !target) return;
    // Yerinde işaretle (döngü aynı nesneleri okuyor), sonra TEK yeniden çizim.
    b.popped = true;
    setBalloons((bs) => bs.slice());
    const correct = b.item.id === target.id;
    recordLetterMastery(target.id, correct);
    // Karışıklık ölçümü: hangi balonu patlattı + ekranda hangileri vardı
    recordGameAnswer(target, correct, {
      chosenId: b.item.id, shownIds: balloons.map((x) => x.item.id),
    });
    if (correct) {
      setScore((s) => s + 1);
      dogruRef.current += 1;
      const yeniDalgaSkor = dalgaSkor + 1;
      setDalgaSkor(yeniDalgaSkor);
      const k = b.uid;
      setIsaret({ k, x: b.x, y: b.y });
      oturum.zamanla(() => setIsaret((s0) => (s0?.k === k ? null : s0)), 950);
      sfx("patlat");
      titre("basari");
      await playFeedback(true);
      if (!oturum.gecerli(oturumJetonu)) return;
      // ⚠️ Yeni tur, harfin kaydı BİTİNCE başlar (klasikte söz hemen çözülür,
      // eski 350 ms akış korunur).
      await ask.cevapSesi(target, true);
      if (!oturum.gecerli(oturumJetonu)) return;
      if (yeniDalgaSkor >= DALGA_BOYU) {
        // Dalga bitti: kısa kutlama, sonra "devam / bırak" kararı çocuğun.
        sfx("seri"); titre("basari");
        setDalgaBitti(true);
        balonRef.current = [];
        elRef.current.clear();
        setBalloons([]);
        return;
      }
      oturum.zamanla(newRound, 350);
    } else {
      setMisses((m) => m + 1);
      sfx("carp");
      titre("hata");
      sars();
      await playFeedback(false);
    }
  };

  const reset = () => {
    oturum.yeniOturum();
    setIsaret(null);
    setScore(0); setMisses(0); setDalga(1); setDalgaSkor(0);
    setDalgaBitti(false); setOyunBittiMi(false); dogruRef.current = 0; newRound();
  };

  /** Sonraki dalga — biraz daha hızlı (rampa zaten doğru sayısına bağlı). */
  const sonrakiDalga = () => {
    setDalga((d) => d + 1);
    setDalgaSkor(0);
    setDalgaBitti(false);
    newRound();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-info/20 to-background">
      <main className="container mx-auto max-w-xl px-4 pb-16">
        <PageHeader title={`🎈 ${currentGameTitle("balloon", "Balon Patlatma")}`} backTo="/oyunlar" centered onReset={reset} tamEkran />

        {dalgaBitti && !oyunBittiMi && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-background/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-xs rounded-3xl border-4 border-success/50 bg-card p-6 text-center shadow-elegant animate-bounce-in">
              <div className="text-5xl mb-1">🎉</div>
              <div className="text-lg font-extrabold text-foreground">{oyunYazisi(`${dalga}. dalga bitti!`, `Wave ${dalga} done!`)}</div>
              {/* ⚠️ "kaçtı" DEĞİL "yanlış": `misses` yanlış balona dokunuşu
                  sayar (göstergedeki "Yanlış" ile aynı sayı); kaçan balon
                  hiç sayılmıyor. */}
              <div className="mt-1 text-sm font-bold text-muted-foreground">
                {oyunYazisi(`Toplam ${score} balon · ${misses} yanlış`, `Total ${score} ${score === 1 ? "balloon" : "balloons"} · ${misses} ${misses === 1 ? "miss" : "misses"}`)}
              </div>
              <button
                onClick={sonrakiDalga}
                className="mt-5 w-full rounded-2xl bg-primary px-4 py-4 text-lg font-extrabold text-primary-foreground shadow-card transition-bouncy active:scale-95"
              >
                ▶️ {oyunYazisi(`${dalga + 1}. dalga`, `Wave ${dalga + 1}`)}
              </button>
              <button
                onClick={() => setOyunBittiMi(true)}
                className="mt-2 w-full rounded-2xl border-2 border-border bg-muted/40 px-4 py-2.5 text-sm font-extrabold text-muted-foreground transition-bouncy active:scale-95"
              >
                {oyunYazisi("Bitir", "Finish")}
              </button>
            </div>
          </div>
        )}

        {oyunBittiMi && (
          <OyunSonuKarti
            baslik={oyunYazisi("Balon bitti", "Balloons done")} skor={bitenDalga} birim={oyunYazisi("dalga", bitenDalga === 1 ? "wave" : "waves")} rapor={rapor}
            onTekrar={reset} ek={<>{oyunYazisi(`${score} balon patlattın`, `You popped ${score} ${score === 1 ? "balloon" : "balloons"}`)}</>}
          />
        )}

        <div className="mb-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-card p-2 shadow-soft border-2 border-success/30">
            <div className="text-[10px] font-bold text-muted-foreground">{oyunYazisi(`${dalga}. dalga`, `Wave ${dalga}`)}</div>
            <div className="text-xl font-extrabold text-success tabular-nums">{dalgaSkor}/{DALGA_BOYU}</div>
          </div>
          <div className="rounded-xl bg-card p-2 shadow-soft border-2 border-destructive/30">
            <div className="text-[10px] font-bold text-muted-foreground">{oyunYazisi("Yanlış", "Misses")}</div>
            <div className="text-xl font-extrabold text-destructive">{misses}</div>
          </div>
          <button
            onClick={() => ask.tekrar(target)}
            disabled={ask.mode === "ustte"}
            className="rounded-xl bg-primary text-primary-foreground p-2 shadow-soft border-2 border-primary font-bold flex items-center justify-center gap-1 disabled:opacity-40"
          >
            {ask.mode === "flash" ? <Eye className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            {ask.mode === "flash" ? oyunYazisi("Göster", "Look") : oyunYazisi("Dinle", "Listen")}
          </button>
        </div>

        <div className="bg-card rounded-2xl p-3 mb-3 shadow-card border-2 border-primary/20 text-center">
          <p className="text-xs font-bold text-muted-foreground">
            {ask.yazili ? oyunYazisi("Gördüğün harfin adını patlat:", "Pop the card with this name:") : oyunYazisi("Sesi dinle, doğru balonu patlat:", "Listen, pop the right balloon:")}
          </p>
          {!ask.tekrarVar ? (
            // Glifin ASILI durduğu modlar (Tabela / Ses Şıkları):
            // ortak tabela çizilir, ses düğmesi YOK — çalmak cevabı vermek olur.
            // Mod adı yerine `tekrarVar` okunur ki yeni mod eklendiğinde
            // burası unutulmasın.
            ask.tabela(target, { className: "mb-0 mt-1", boy: "text-5xl" })
          ) : (
            <button onClick={() => ask.tekrar(target)} className="text-5xl mt-1" aria-label={oyunYazisi("Tekrar", "Again")}>
              {ask.mode === "flash" ? "👁️" : "🔊"}
            </button>
          )}
        </div>

        <div className={cn(
          "relative rounded-3xl shadow-card border-4 border-info/30 overflow-hidden",
          sarsSinif,
        )} style={{ height: "60vh", background: "linear-gradient(to bottom, #7dd3fc 0%, #bae6fd 55%, #e0f2fe 100%)" }}>
          <style>{`
            @keyframes balon-patla {
              0%   { width: 10px; height: 10px; opacity: 0.9; }
              100% { width: 96px; height: 96px; opacity: 0; }
            }
            .balon-patla { animation: balon-patla 0.34s ease-out both; }
            /* Patlayınca balonun renginde parçalar saçılır (yön --dx/--dy). */
            @keyframes balon-parca {
              0%   { transform: translate(-50%, -50%) scale(1); opacity: 1; }
              100% { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(0.4) rotate(160deg); opacity: 0; }
            }
            .balon-parca { animation: balon-parca 0.5s ease-out both; }
            /* Balon hafifçe sallanır — ip rüzgârda. Konum her karede JS'le
               yazılıyor; salınım İÇ öğede, çakışmaz. */
            @keyframes balon-salla {
              0%, 100% { transform: rotate(-4deg); }
              50% { transform: rotate(4deg); }
            }
            /* Doğru işareti: büyüyerek belirir, hafifçe yükselir, yavaşça söner (yanıp sönme yok). */
            @keyframes dogru-isaret {
              0%   { transform: translateY(0) scale(0.3); opacity: 0; }
              20%  { transform: translateY(-4px) scale(1.15); opacity: 1; }
              35%  { transform: translateY(-8px) scale(1); opacity: 1; }
              100% { transform: translateY(-36px) scale(1); opacity: 0; }
            }
            .dogru-isaret { animation: dogru-isaret 0.95s ease-out both; }
            /* Azaltılmış harekette yer değiştirmez, yalnız belirip söner (kısılır, sıfırlanmaz). */
            @keyframes dogru-isaret-sol {
              0%   { opacity: 0; }
              20%  { opacity: 1; }
              100% { opacity: 0; }
            }
            @media (prefers-reduced-motion: reduce) { .dogru-isaret { animation-name: dogru-isaret-sol; } }
            .balon-salla { animation: balon-salla 2.6s ease-in-out infinite; transform-origin: 50% 100%; }
          `}</style>
          {/* ⚠️ GÖKYÜZÜ SAHNESİ: oyun alanı düz açık mavi bir kutuydu; balonlar
              boşlukta asılı duruyordu. Güneş, süzülen bulutlar ve tepeler
              "gökyüzüne balon uçuyor" sahnesini kurar. Hepsi CSS, kareye JS
              yükü yok; `pointer-events-none` — dokunuş balonlara gitsin. */}
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute right-6 top-5 h-14 w-14 rounded-full bg-yellow-200 shadow-[0_0_40px_18px_rgba(253,224,71,0.45)]" />
            {[{ t: "12%", s: 1, d: "0s", dur: "46s" }, { t: "30%", s: 0.7, d: "-18s", dur: "60s" }, { t: "48%", s: 0.85, d: "-32s", dur: "52s" }].map((b, k) => (
              <div key={k} className="absolute left-full animate-cloud" style={{ top: b.t, animationDelay: b.d, animationDuration: b.dur }}>
                <div className="relative h-8 w-24 rounded-full bg-white/90" style={{ transform: `scale(${b.s})` }}>
                  <div className="absolute -top-4 left-4 h-10 w-10 rounded-full bg-white/90" />
                  <div className="absolute -top-6 left-10 h-12 w-12 rounded-full bg-white/90" />
                </div>
              </div>
            ))}
            <div className="absolute -bottom-10 -left-10 h-28 w-[70%] rounded-[50%] bg-green-300/90" />
            <div className="absolute -bottom-12 -right-12 h-32 w-[75%] rounded-[50%] bg-green-400/80" />
          </div>
          {/* Doğru işareti: patlayan balonun yerinde yeşil ✓ (ekranı kaplamaz). */}
          {isaret && (
            <div key={isaret.k} aria-hidden
                 className="pointer-events-none absolute z-10 -translate-x-1/2"
                 style={{ left: `${isaret.x}%`, bottom: `calc(${isaret.y}% + 1.5rem)` }}>
              <div className="dogru-isaret flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-success text-3xl font-black text-white shadow-card">✓</div>
            </div>
          )}
          {balloons.map((b, i) => {
            const isCorrect = !!target && b.item.id === target.id;
            // İpucu halkası: L1 + daha önce görülmüş harf (showHintFor).
            const hint = isCorrect && !b.popped && showHintFor(b.item);
            return (
              <button
                key={b.uid}
                ref={(el) => {
                  if (el) elRef.current.set(b.uid, el);
                  else elRef.current.delete(b.uid);
                }}
                onClick={() => pop(b)}
                disabled={b.popped}
                className={cn(
                  // ⚠️ BALON "PATLAMIYORDU", SÖNÜYORDU: oyunun adı Balon
                  // Patlatma ama tıklanan balon sadece `opacity-0`'a
                  // gidiyordu — türün TEK haz anı geri bildirimsizdi.
                  // Artık önce ŞİŞİP sonra kayboluyor (patlama okunuyor) ve
                  // arkasında kısa bir parça halkası kalıyor.
                  // ⚠️ GEÇİŞ `all` OLAMAZ: konum her karede yazılıyor, `bottom`
                  // geçişe girerse tarayıcı saniyede 60 kez 200 ms'lik bir
                  // animasyon başlatır (hem pahalı hem balon geride kalır).
                  // Patlama efekti (opaklık + ölçek) geçişte kalmaya devam eder.
                  "absolute -translate-x-1/2 transition-[opacity,transform] duration-200 ease-out",
                  b.popped && "opacity-0 scale-150 pointer-events-none",
                )}
                style={{ left: `${b.x}%`, bottom: `${b.y}%` }}
              >
                {pc && !b.popped && (
                  <span className="absolute left-1 top-1 rounded bg-white/85 px-1 text-[10px] font-extrabold text-foreground/70">{i + 1}</span>
                )}
                <div className={cn(!b.popped && "balon-salla")} style={{ animationDelay: `${-(i % 7) * 0.37}s` }}>
                  <div className={cn(
                    // ⚠️ BASILMA TEPKİSİ: `:active` parmak DEĞDİĞİ an tetiklenir
                    // (JS yok, gecikme yok). Cevap yine parmak kalkınca
                    // sayılır ama çocuk basar basmaz balonun sıkıştığını görür.
                    "relative flex items-center justify-center shadow-card transition-transform active:scale-90",
                    // Yazılı modda balon yerine GENİŞ TABELA: "Be (başta)" gibi bir ad
                    // 64 piksellik baloncuğa sığmıyor, taşıp okunmaz oluyordu.
                    ask.yaziliMi(b.item) ? "w-28 h-16 rounded-2xl px-1" : "w-16 h-20 rounded-[50%]",
                    COLORS[i % COLORS.length],
                    hint && "ring-4 ring-warning ring-offset-2 ring-offset-transparent animate-pulse",
                  )}>
                    {/* Parlama: balon bir disk değil şişkin bir cisim gibi okunsun. */}
                    {!ask.yaziliMi(b.item) && (
                      <span aria-hidden className="pointer-events-none absolute left-[18%] top-[12%] h-[30%] w-[22%] rotate-[-25deg] rounded-[50%] bg-white/55" />
                    )}
                    <span className={cn("relative", ask.yaziliMi(b.item) ? "text-base text-white" : "text-3xl")}>
                      {ask.sik(b.item)}
                    </span>
                  </div>
                  {/* düğüm + dalgalı ip */}
                  {!ask.yaziliMi(b.item) && (
                    <span aria-hidden className={cn("mx-auto -mt-0.5 block h-0 w-0 border-x-[5px] border-b-[7px] border-x-transparent opacity-90",
                      DUGUM[i % DUGUM.length])} />
                  )}
                  <svg aria-hidden width="12" height="22" viewBox="0 0 12 22" className="mx-auto block">
                    <path d="M6 0 C 1 5, 11 10, 6 15 S 3 20, 6 22" fill="none" stroke="rgba(51,65,85,0.45)" strokeWidth="1.3" />
                  </svg>
                </div>
                {/* patlama: halka + balonun renginde saçılan parçalar */}
                {b.popped && (
                  <>
                    <span
                      key={`pt-${b.uid}`}
                      className="balon-patla pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white/80"
                    />
                    {[[-34, -30], [30, -34], [40, 8], [-40, 10], [-8, 38], [16, 34]].map(([dx, dy], k) => (
                      <span
                        key={`pc-${b.uid}-${k}`}
                        className={cn("balon-parca pointer-events-none absolute left-1/2 top-[40%] h-2.5 w-2 rounded-sm", COLORS[i % COLORS.length])}
                        style={{ ["--dx" as string]: `${dx}px`, ["--dy" as string]: `${dy}px` }}
                      />
                    ))}
                  </>
                )}
              </button>
            );
          })}
        </div>
      </main>
      {ask.katman}
    </div>
  );
};

export default BalloonGame;
