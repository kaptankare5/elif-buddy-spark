import { currentGameTitle } from "./gameCopy";
import { useEffect, useMemo, useRef, useState } from "react";
import { useOyunOturumu } from "@/lib/oyunOturumu";
import { EmojiView } from "@/components/EmojiView";
import { tasStili } from "./_tas";
import { PageHeader } from "@/components/PageHeader";
import { useTamEkranYasami } from "@/hooks/useTamEkranYasami";
import { cn } from "@/lib/utils";
import { useSarsinti } from "@/lib/gameFeel";
import { gamePool, getGameLang, pickCluster } from "./_shared";
import { tahtaBoyu } from "@/lib/zorluk";
import { siparisAc, siparisIsle, type Siparis } from "@/lib/siparis";
import { SiparisSeridi } from "@/components/SiparisSeridi";
import { playItem, playFeedback } from "@/lib/audio";
import type { ContentItem, Lang } from "@/data/types";
import { sfx, titre } from "@/lib/juice";
import { useOyunSonu } from "@/lib/oyunSonucu";
import { useSubscription } from "@/hooks/useSubscription";
import { ALAN_UST, bolumAyari, tahtaKur, ustuKapali, type Tas } from "./_ucluEsleTahta";
import { UcluEsleZemin, TemaSeridi } from "./_ucluEsleTema";
import { tasUcur } from "./_ucluEsleUcus";
import {
  VARSAYILAN_TEMA, seciliTemaOku, seciliTemaYaz, secenekSeridiAcik, tahtaCercevesi, type TemaKimligi,
} from "./_ucluEsleTemaAyar";

// =============================================================
// Triple Match — İçerik havuzundan (Türkçe/İngilizce) gelen kelimeler
// 3 aynı öğe tepside bir araya gelirse patlar ve sesi çalınır.
// Tahta KATLIDIR (`_ucluEsleTahta.ts`): üstü kapalı taşa dokunulmaz; bölüm
// bölüm büyür. Arka plan temalıdır (`_ucluEsleTema.tsx`).
// =============================================================

const TRAY_SIZE = 7;
const DISTINCT_KINDS = 8;

/**
 * Zorluğa göre çeşit tavanı: Kolay 6, Orta 7, Zor 7 (taş paleti 7 renk). Kolay 4'tü: rastgele basan bölüm
 * geçiyordu (kullanıcı, 27 Kasım 2026; ölçüm `_ucluEsleTahta.ts` → `bolumAyari`).
 * ⚠️ TRAY_SIZE (7) SABİT kalır — tepsi küçülürse oyun "kaybedildi" eşiği
 * değişir ve zorluk oyunu bitirir; zorluk aramayı zorlaştırmalı, cezalandırmayı değil.
 */
function cesitSayisi(): number { return tahtaBoyu(DISTINCT_KINDS, 3, 7); }

type BoxItem = Tas & {
  item: ContentItem;
  /** Türün tahtadaki sırası → taş rengi (bkz. _tas.ts). Kurulurken yazılır:
   *  taşlar eksildikçe renk KAYMASIN diye sonradan hesaplanmaz. */
  renk: number;
};

/**
 * Bölümün tahtası (`_ucluEsleTahta.ts`): katlı, yapı gereği çözülebilir.
 * Tür sayısı `bolumAyari(bolum, cesitSayisi())`'ndan çıkar (zorluk tavanı).
 */
function buildBoard(lang: Lang, bolum: number): BoxItem[] {
  const pool = gamePool(lang);
  if (pool.length === 0) return [];
  const ayar = bolumAyari(bolum, Math.min(cesitSayisi(), pool.length));
  const kinds = pickCluster(pool, Math.min(ayar.tur, pool.length));
  if (kinds.length === 0) return [];
  return tahtaKur(bolum, kinds.length).map((t) => ({ ...t, item: kinds[t.tur], renk: t.tur }));
}

const BOLUM_ANAHTARI = "tripleBolum";
/** Bölüm numarası bu tarayıcı OTURUMUNDA tutulur (sayfadan çıkıp dönünce sürer). */
function bolumOku(): number {
  try { const n = Number(sessionStorage.getItem(BOLUM_ANAHTARI)); return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1; } catch { return 1; }
}
function bolumYaz(n: number) {
  try { sessionStorage.setItem(BOLUM_ANAHTARI, String(n)); } catch { /* gizli kip */ }
}

/** Taş boyu tahtanın yüzdesi olarak: yatayda 5 taş (10 yarım hücre) = %90, kenarda %5 pay. */
const TAS_YUZDE = 18;
const YARIM_YUZDE = TAS_YUZDE / 2;

/** Tahtanın kurulduğu andaki kapladığı alan (yarım hücre): taşlar eksildikçe tahta kaymasın. */
type Alan = { x0: number; x1: number; y0: number; y1: number };
function alanOlc(b: readonly BoxItem[]): Alan {
  if (b.length === 0) return { x0: 0, x1: ALAN_UST, y0: 0, y1: ALAN_UST };
  return {
    x0: Math.min(...b.map((t) => t.gx)), x1: Math.max(...b.map((t) => t.gx)),
    y0: Math.min(...b.map((t) => t.gy)), y1: Math.max(...b.map((t) => t.gy)),
  };
}

const TripleMatchGame = () => {
  // Tam ekran düğmesi başlıkta (kullanıcı, 21 Aralık 2026: her oyunda isteyen tam ekran oynasın). Çıkınca kapanır.
  useTamEkranYasami();
  const oturum = useOyunOturumu();
  const [lang, setLang] = useState<Lang>(() => getGameLang());
  const [bolum, setBolum] = useState<number>(() => bolumOku());
  const [box, setBox] = useState<BoxItem[]>(() => buildBoard(getGameLang(), bolumOku()));
  const [alan, setAlan] = useState<Alan>(() => alanOlc(box));
  const [tray, setTray] = useState<(BoxItem | null)[]>(() => Array(TRAY_SIZE).fill(null));
  const [floatText, setFloatText] = useState<string | null>(null);
  const [status, setStatus] = useState<"playing" | "won" | "lost">("playing");
  // ⚠️ SARSINTI OYUN ALANINA, SAYFAYA DEĞİL (gameFeel.ts): skor ve kalpler
  // okunur kalsın; çocukta bütün sayfayı sarsmak mide bulandırıyor.
  const { sinif: sarsSinif, sars } = useSarsinti();
  const [matches, setMatches] = useState(0);
  const [hintId, setHintId] = useState<number | null>(null);
  /** Kapalı taşa dokunulunca hafif sallanır (ceza sesi yok); sayaç `key`i değiştirip animasyonu yeniden tetikler. */
  const [sallanan, setSallanan] = useState<{ id: number; n: number } | null>(null);
  // T-1 SİPARİŞ: eşleşme şekle bakıyordu, harf bilmek gerekmiyordu. Sipariş
  // bonus (kapı DEĞİL) — her eşleşme yine sayılır, sipariş ek ödül verir.
  const [siparis, setSiparis] = useState<Siparis | null>(null);
  const [siparisParla, setSiparisParla] = useState(false);
  const [seciliTema, setSeciliTema] = useState<TemaKimligi | null>(() => seciliTemaOku());
  const tema: TemaKimligi = seciliTema ?? VARSAYILAN_TEMA;
  // A/B/C şeridi: yönetici hesabında hep, başkasında yalnız `?secenek=1` (çocuk görmez).
  const { isAdmin } = useSubscription();
  const seritAdres = useMemo(() => secenekSeridiAcik(), []);
  const seritAcik = isAdmin || seritAdres;
  const lastTapRef = useRef<number>(Date.now());
  /** Uçuş için: tahtadaki taşın yüzü (kimliğe göre) ve tepsi gözleri. */
  const tasYuzRef = useRef(new Map<number, HTMLElement>());
  const gozRef = useRef<(HTMLDivElement | null)[]>([]);
  /**
   * Rekor = bu turda kaç ÜÇLÜ tamamlandı. Kaybederek biten oyun da sayılır
   * (kaç eşleşmeye kadar dayandı). Aynı çağrı GÜNLÜK SERİYİ de besler — bu
   * oyun kayıt katmanına hiç bağlanmamıştı, oturumdan oturuma hiçbir iz
   * bırakmıyordu.
   */
  const rapor = useOyunSonu("triple", status !== "playing", matches, { birim: "eşleşme" });

  // Tahtadaki farklı türler — siparişin aday havuzu.
  const tahtaTurleri = useMemo(() => {
    const m = new Map<string, ContentItem>();
    box.forEach((b) => m.set(b.item.id, b.item));
    return [...m.values()];
  }, [box]);

  /** Açık (üstü kapalı olmayan) taşların kimlikleri: yalnız bunlara dokunulur. */
  const acik = useMemo(() => new Set(box.filter((b) => !ustuKapali(b, box)).map((b) => b.id)), [box]);

  // İlk sipariş tahta kurulunca açılır; tahta boşalırsa kapanır.
  useEffect(() => {
    setSiparis((s0) => {
      if (tahtaTurleri.length === 0) return null;
      if (s0 && tahtaTurleri.some((t) => t.id === s0.hedef.id)) return s0;
      return siparisAc(tahtaTurleri, s0?.hedef.id);
    });
  }, [tahtaTurleri]);

  /** Kurulum ve sıfırlama AYNI yol: verilen bölümün tahtası baştan kurulur. */
  const kur = (l: Lang, b: number) => {
    const yeni = buildBoard(l, b);
    setBox(yeni);
    setAlan(alanOlc(yeni));
    setTray(Array(TRAY_SIZE).fill(null));
    setStatus("playing");
    setMatches(0);
    setFloatText(null);
    setHintId(null);
    setSallanan(null);
    lastTapRef.current = Date.now();
  };
  const kurRef = useRef(kur); kurRef.current = kur;
  const bolumRef = useRef(bolum); bolumRef.current = bolum;

  useEffect(() => {
    const onChange = () => {
      const l = getGameLang();
      setLang(l);
      kurRef.current(l, bolumRef.current);
    };
    window.addEventListener("games-lang-change", onChange);
    return () => window.removeEventListener("games-lang-change", onChange);
  }, []);

  // İdle hint — 5sn dokunma yoksa eşleştirilebilir AÇIK bir taşı vurgula
  useEffect(() => {
    if (status !== "playing") { setHintId(null); return; }
    const id = setInterval(() => {
      if (Date.now() - lastTapRef.current < 5000) return;
      const acikTaslar = box.filter((b) => acik.has(b.id));
      if (acikTaslar.length === 0) return;
      const trayCounts: Record<string, number> = {};
      tray.forEach((s) => { if (s) trayCounts[s.item.id] = (trayCounts[s.item.id] || 0) + 1; });
      // Önce tepside en çok biriken türün açık taşı; yoksa en çok açık taşı olan tür.
      let sec: BoxItem | undefined;
      const tepsiSirasi = Object.keys(trayCounts).sort((a, b) => trayCounts[b] - trayCounts[a]);
      for (const k of tepsiSirasi) { sec = acikTaslar.find((b) => b.item.id === k); if (sec) break; }
      if (!sec) {
        const say: Record<string, number> = {};
        acikTaslar.forEach((b) => { say[b.item.id] = (say[b.item.id] || 0) + 1; });
        const enCok = Object.keys(say).sort((a, b) => say[b] - say[a])[0];
        sec = acikTaslar.find((b) => b.item.id === enCok);
      }
      if (sec) setHintId(sec.id);
    }, 800);
    return () => clearInterval(id);
  }, [box, tray, status, acik]);

  const reset = () => {
    oturum.yeniOturum();
    kur(lang, bolum);
  };

  const sonrakiBolum = () => {
    oturum.yeniOturum();
    const b = bolum + 1;
    setBolum(b);
    bolumYaz(b);
    kur(lang, b);
  };

  const temaSec = (t: TemaKimligi) => {
    setSeciliTema(t);
    seciliTemaYaz(t);
  };

  const tap = (entry: BoxItem) => {
    if (status !== "playing") return;
    // Kapalı taş: HİÇBİR ŞEY olmaz (ses yok, ceza yok); yalnız hafif sallanır.
    if (!acik.has(entry.id)) {
      setSallanan((s0) => ({ id: entry.id, n: (s0?.n ?? 0) + 1 }));
      return;
    }
    sfx("kaydir");   // dokunuşun karşılığı — en sık yapılan hareket
    lastTapRef.current = Date.now();
    setHintId(null);
    const slotIdx = tray.findIndex((s) => s === null);
    if (slotIdx === -1) return;

    const newTray = [...tray];
    newTray[slotIdx] = entry;
    const newBox = box.filter((b) => b.id !== entry.id);

    const counts: Record<string, BoxItem[]> = {};
    newTray.forEach((s) => { if (s) (counts[s.item.id] = counts[s.item.id] || []).push(s); });
    const matchedKey = Object.keys(counts).find((k) => counts[k].length >= 3);

    // Taş tepsideki yerine uçar (yalnız görünüş; durum hemen değişir). Eşleşmede konunca söner.
    tasUcur(tasYuzRef.current.get(entry.id) ?? null, gozRef.current[slotIdx] ?? null, !!matchedKey);

    if (matchedKey) {
      const matchedItem = counts[matchedKey][0].item;
      let removed = 0;
      const cleared = newTray.map((s) => {
        if (s && s.item.id === matchedKey && removed < 3) { removed++; return null; }
        return s;
      });
      const compact: (BoxItem | null)[] = cleared.filter((s) => s !== null) as BoxItem[];
      while (compact.length < TRAY_SIZE) compact.push(null);

      setTray(compact);
      setBox(newBox);
      setMatches((m) => m + 1);
      {
        const so = siparisIsle(siparis, matchedKey, tahtaTurleri);
        if (so.isabet) { setSiparisParla(true); oturum.zamanla(() => setSiparisParla(false), 700); }
        if (so.tamam) sfx("seri");
        setSiparis(so.siparis);
      }
      setFloatText(matchedItem.label);
      playItem(matchedItem);
      oturum.zamanla(() => setFloatText(null), 1400);

      if (newBox.length === 0 && compact.every((s) => s === null)) {
        oturum.zamanla(() => { setStatus("won"); sfx("bitis"); titre("basari"); playFeedback(true); }, 600);
      }
      return;
    }

    setTray(newTray);
    setBox(newBox);

    if (newTray.every((s) => s !== null)) {
      oturum.zamanla(() => { setStatus("lost"); sfx("carp"); titre("hata"); sars(); playFeedback(false); }, 300);
    }
  };

  const isEn = lang === "en";
  const dolu = tray.filter(Boolean).length;
  // Tahta, kurulduğu andaki alanına göre ortalanır (yüzde).
  const solPay = (100 - (alan.x1 - alan.x0 + 2) * YARIM_YUZDE) / 2;
  const ustPay = (100 - (alan.y1 - alan.y0 + 2) * YARIM_YUZDE) / 2;

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <UcluEsleZemin tema={tema} />
      <main className="relative z-10 container mx-auto max-w-xl px-4 pb-8">
        <PageHeader title={`🔗 ${currentGameTitle("triple", "Üçlü Eşle")}`} backTo="/oyunlar" centered onReset={reset} tamEkran />

        <div className="mb-3 grid grid-cols-4 gap-2 text-center">
          <div className="rounded-xl bg-card p-2 shadow-soft border-2 border-topic-blue/40">
            <div className="text-[10px] font-bold text-muted-foreground">{isEn ? "Level" : "Bölüm"}</div>
            <div className="text-xl font-extrabold text-topic-blue tabular-nums">{bolum}</div>
          </div>
          <div className="rounded-xl bg-card p-2 shadow-soft border-2 border-primary/30">
            <div className="text-[10px] font-bold text-muted-foreground">{isEn ? "Matches" : "Eşleşme"}</div>
            <div className="text-xl font-extrabold text-primary">{matches}</div>
          </div>
          <div className="rounded-xl bg-card p-2 shadow-soft border-2 border-warning/30">
            <div className="text-[10px] font-bold text-muted-foreground">{isEn ? "Left" : "Kalan"}</div>
            <div className="text-xl font-extrabold text-warning">{box.length}</div>
          </div>
          {/* ⚠️ T-2 — TEPSİ BASKISI OKUNMUYORSA GERİLİM YARATMAZ. Türün ana
              mekaniği bu: tepsi dolarsa kaybedersin. 5/7'den sonra kutu
              kırmızıya döner ve nabız gibi atar. */}
          <div className={cn(
            "rounded-xl bg-card p-2 shadow-soft border-2",
            dolu >= TRAY_SIZE - 2 ? "border-destructive/70 animate-pulse" : "border-success/30",
          )}>
            <div className="text-[10px] font-bold text-muted-foreground">{isEn ? "Tray" : "Tepsi"}</div>
            <div className={cn("text-xl font-extrabold tabular-nums",
              dolu >= TRAY_SIZE - 2 ? "text-destructive" : "text-success")}>
              {dolu}/{TRAY_SIZE}
            </div>
          </div>
        </div>

        <SiparisSeridi siparis={siparis} parla={siparisParla} />

        {/* Seçenek şeridi açıksa ipucu satırının YERİNE durur: tahtanın üstüne binen şerit kenardaki taşa dokunuşu çalıyordu. */}
        {seritAcik ? (
          <TemaSeridi tema={tema} isEn={isEn} onSec={temaSec} />
        ) : (
          <p className="mx-auto mb-2 w-fit rounded-full bg-card/85 px-3 py-1 text-center text-sm font-bold text-muted-foreground shadow-soft">
            {isEn ? "Tap the bright items — collect 3 of a kind!" : "Parlak taşlara dokun — 3 aynısını topla!"}
          </p>
        )}

        <style>{`
          @keyframes ue-salla { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-3px); } 75% { transform: translateX(3px); } }
          .ue-salla { animation: ue-salla .28s ease-in-out 1; }
          @keyframes ue-salla-az { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-1px); } 75% { transform: translateX(1px); } }
          @media (prefers-reduced-motion: reduce) { .ue-salla { animation-name: ue-salla-az; } }
        `}</style>

        <div
          className={cn("relative w-full aspect-square rounded-3xl overflow-hidden", sarsSinif)}
          style={tahtaCercevesi(tema)}
        >
          {box.map((b) => {
            const kapali = !acik.has(b.id);
            const taban = tasStili(b.renk);
            const sallaniyor = sallanan?.id === b.id;
            return (
              <button
                key={b.id}
                // ⚠️ DOKUNMA TEPKİSİ `pointerdown`'DA: `click` parmağın
                // KALKMASINI bekliyor — yani geri bildirim çocuğun parmağını
                // kaldırmasına kadar gecikiyor. Bu dokunuşun BİR CEVAP
                // OLMADIĞI oyunlarda (kart çevirme, taş seçme, parça takası)
                // basma anında tepki vermek doğru; yanlışlıkla dokunmanın
                // SRS bedeli yok. (Cevap sayılan yerler `click`te kaldı.)
                onPointerDown={() => tap(b)}
                aria-disabled={kapali || undefined}
                className={cn("absolute p-0", !kapali && "active:scale-90 transition-transform")}
                style={{
                  // ⚠️ Konum DIŞ katmanda (left/top), animasyon İÇ katmanda:
                  // `animate-bounce-in` transform'u yazar, aynı öğedeki konumu ezerdi.
                  left: `${solPay + (b.gx - alan.x0) * YARIM_YUZDE}%`,
                  // Üst kat birkaç piksel yukarıda: katlar üst üste duruyormuş gibi okunur.
                  top: `calc(${ustPay + (b.gy - alan.y0) * YARIM_YUZDE}% - ${b.kat * 4}px)`,
                  width: `${TAS_YUZDE}%`,
                  height: `${TAS_YUZDE}%`,
                  zIndex: hintId === b.id ? 60 : 10 + b.kat,
                }}
              >
                {/* ⚠️ Belirme (bounce-in) ile sallanma AYRI katmanda: sallanma `key` değiştirerek
                    yeniden tetiklenir; aynı katmanda olsalardı başka taş sallanınca öncekinin
                    key'i değişip belirme animasyonu yeniden oynuyordu. */}
                <div
                  className="h-full w-full animate-bounce-in"
                  ref={(el) => { if (el) tasYuzRef.current.set(b.id, el); else tasYuzRef.current.delete(b.id); }}
                >
                <div
                  key={sallaniyor ? `s${sallanan.n}` : "d"}
                  className={cn(
                    "flex h-full w-full items-center justify-center rounded-2xl border-4 text-4xl sm:text-5xl font-extrabold",
                    sallaniyor && "ue-salla",
                    hintId === b.id && "animate-pulse",
                  )}
                  style={{
                    ...taban,
                    // İpucu halkası da gölgeye yazılır: Tailwind `ring-*` de box-shadow'dur ve bu satır onu eziyordu.
                    boxShadow: `${hintId === b.id ? "0 0 0 4px hsl(var(--warning)), " : ""}${taban.boxShadow}, 0 ${2 + b.kat * 2}px ${4 + b.kat * 3}px rgba(0,0,0,${0.18 + b.kat * 0.05})`,
                    // Kapalı taş koyulaşır; açılınca yumuşakça aydınlanır.
                    filter: kapali ? "brightness(.55) saturate(.6)" : "none",
                    transition: "filter .35s ease",
                  }}
                >
                  <EmojiView value={b.item.emoji} fit />
                </div>
                </div>
              </button>
            );
          })}
          {floatText && (
            <div className="absolute inset-0 z-[70] flex items-center justify-center pointer-events-none">
              <div className="bg-success text-success-foreground text-3xl font-extrabold px-6 py-3 rounded-2xl shadow-elegant animate-pop">
                {floatText} ✨
              </div>
            </div>
          )}

          {status !== "playing" && (
            <div className="absolute inset-0 z-[80] flex flex-col items-center justify-center bg-background/90 backdrop-blur gap-4">
              <div className="text-6xl">{status === "won" ? "🎉" : "💔"}</div>
              <div className="text-3xl font-extrabold text-foreground">
                {status === "won" ? (isEn ? "You Win!" : "Kazandın!") : (isEn ? "Game Over" : "Oyun Bitti")}
              </div>
              <div className="-mt-2 text-sm font-bold text-muted-foreground">
                {isEn ? `Level ${bolum} · ${matches} matches` : `Bölüm ${bolum} · ${matches} eşleşme`}
                {rapor?.rekor && <span className="ml-1 text-warning">· 🏆 {isEn ? "record!" : "rekor!"}</span>}
                {!rapor?.rekor && rapor?.oncekiEnIyi != null && (
                  <span className="ml-1">· {isEn ? "your record" : "rekorun"} {rapor.oncekiEnIyi}</span>
                )}
              </div>
              {status === "won" ? (
                <>
                  <button
                    onClick={sonrakiBolum}
                    className="min-h-14 px-8 py-3 rounded-full bg-primary text-primary-foreground text-lg font-extrabold shadow-soft active:scale-95"
                  >
                    {isEn ? "Next level" : "Sonraki bölüm"} ▶
                  </button>
                  <button
                    onClick={reset}
                    className="min-h-12 px-6 py-2 rounded-full bg-card text-foreground border-2 border-primary/40 font-extrabold shadow-soft active:scale-95"
                  >
                    {isEn ? "Replay" : "Tekrar"}
                  </button>
                </>
              ) : (
                <button
                  onClick={reset}
                  className="min-h-14 px-6 py-3 rounded-full bg-primary text-primary-foreground font-extrabold shadow-soft active:scale-95"
                >
                  {isEn ? "Play Again" : "Tekrar Oyna"}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="mt-4 rounded-2xl bg-card border-4 border-primary/40 p-2 shadow-card">
          <div className="grid grid-cols-7 gap-1.5">
            {tray.map((slot, i) => (
              <div
                key={i}
                ref={(el) => { gozRef.current[i] = el; }}
                className={cn(
                  "aspect-square rounded-xl border-2 flex items-center justify-center text-2xl",
                  slot ? "animate-pop" : "bg-muted/40 border-dashed border-muted-foreground/30"
                )}
                style={slot ? tasStili(slot.renk) : undefined}
              >
                {slot && <EmojiView value={slot.item.emoji} fit />}
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default TripleMatchGame;
