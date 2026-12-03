import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Navigate, Link } from "react-router-dom";
import { getTopic, getTopicById, findItem, subjectOfTopic } from "@/data/subjects";
import { PageHeader } from "@/components/PageHeader";
import { RouteHead } from "@/components/RouteHead";
import { playItem, playFeedback } from "@/lib/audio";
import { Volume2, Check, X, Eye, SkipForward } from "lucide-react";
import {
  pickNextLetterFromTopic,
  recordSrsAnswer,
  getTopicSrs,
  getFlowBand,
  useSrsTick,
  type Level,
} from "@/data/srs";
import { isTopicUnlocked, getUnlockedItemsOf } from "@/lib/unlock";
import { blameTarget, pickItemForSkill, skillIdsOf, skillOf } from "@/lib/skills";
import { pickReviewItem } from "@/lib/review";
import { isTopicSkipped, recordBackCheck } from "@/lib/placement";
import { pickContrastId, recordDiscrimination, recordMiss } from "@/lib/confusion";
import { considerRemedy, showRemedy } from "@/lib/remedial";
import { cn } from "@/lib/utils";
import { useSettings } from "@/lib/settings";
import { LevelBadge } from "@/components/LevelBadge";
import { AuditCard } from "@/components/AuditCard";
import { pickAuditQuestion, type AuditQuestion } from "@/lib/auditQuestion";
import { auditDue, noteQuestion, recordAudit } from "@/lib/audit";
import type { ContentItem, SubjectId } from "@/data/types";
import { EmojiView } from "@/components/EmojiView";
import { SayfaYukleniyor } from "@/components/SayfaYukleniyor";
import { useSubscription } from "@/hooks/useSubscription";
import { isTopicFree } from "@/lib/premium";
import { oyunSorusuCevaplandi } from "@/lib/soruTemposu";

const NS = "quiz" as const;

const Flashcard = () => {
  const { subjectId, topicId } = useParams<{ subjectId: string; topicId: string }>();
  const topic = getTopic((subjectId as SubjectId) || "elifba", topicId || "");
  const tick = useSrsTick(NS);
  const { isPremium, loading: aboneYukleniyor } = useSubscription();

  // Flashcard da test gibi YALNIZ açık (kilitli olmayan) harfleri sorar.
  const items = useMemo(
    () => (topic ? getUnlockedItemsOf(topic) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [topic, tick],
  );
  const itemIds = useMemo(() => items.map((i) => i.id), [items]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [drag, setDrag] = useState(0);
  const [done, setDone] = useState(0);
  const startRef = useRef<number>(0);
  const dragStartRef = useRef<number | null>(null);
  const lastDragRef = useRef(0);
  const [busy, setBusy] = useState(false);
  // Şu anki kart bir BAKIM/ara-kontrol (eski açık konu) ise o konunun id'si.
  const reviewTopicRef = useRef<string | null>(null);
  // KARIŞIKLIK KARŞITLIĞI: bir önceki kart ve o çiftle kaç kart üst üste geldi.
  // Çocuk Elif'i Lem'le karıştırıyorsa kartlar arka arkaya gelmeli — karşıtlık
  // ancak yan yana çalışır (Kornell & Bjork). Zincir 3 kartla sınırlı ki
  // çocuk aynı ikilide sıkışıp kalmasın.
  const prevIdRef = useRef<string | null>(null);
  const chainRef = useRef(0);
  // DENETİM KARTI (lib/audit.ts): 20 kartta bir, "Biliyorum" beyanının
  // gerçekten tuttuğunu ölçen kontrol sorusu. Doluyken normal kart gizlenir.
  const [denetim, setDenetim] = useState<AuditQuestion | null>(null);
  // Sade çalışma: motivasyon ögeleri kapalı, deste sırayla dönülür.
  const [ayarlar] = useSettings();
  const sade = ayarlar.flashcardSade;
  const sadeIdx = useRef(0);

  const pickNext = () => {
    if (itemIds.length === 0) return;
    /**
     * SADE ÇALIŞMA (Ayarlar → "Flashcard'da sade çalışma").
     *
     * ⚠️ SEÇİCİ TAMAMEN DEVRE DIŞI: normalde sıradaki kartı SRS belirler
     * (kurtarma, karışan partner, serpiştirilmiş bakım, denetim). Bunların
     * hepsi öğrenmeyi hızlandırır ama çocuğa "neyin ne zaman geleceği belli
     * değil" hissi verir. Sade modda deste BAŞTAN SONA, sırayla ve eksiksiz
     * dönülür — "bu konuyu bir baştan geçelim" çalışması budur.
     * ⚠️ Cevap YİNE SRS'e yazılır: kaldırılan şey motivasyon ögesi, kayıt değil.
     */
    if (sade) {
      chainRef.current = 0;
      reviewTopicRef.current = null;
      const id = itemIds[sadeIdx.current % itemIds.length];
      sadeIdx.current = (sadeIdx.current + 1) % itemIds.length;
      setCurrentId(id);
      setFlipped(false);
      setDrag(0);
      startRef.current = Date.now();
      return;
    }
    // 0a) DENETİM SIRASI MI? 20 kartta bir, "Biliyorum" beyanının gerçekten
    //     tuttuğunu ölçen kontrol sorusu gelir. Aday yoksa (henüz L3+ harf
    //     yok) sessizce normal karta düşer — sayaç bir sonrakinde dener.
    if (auditDue()) {
      const q = pickAuditQuestion(items, NS, topic!.id);
      if (q) { setDenetim(q); return; }
    }
    // 0) ZORLANIYORSA ÖNCE KURTARMA. Karşıtlık zinciri de bakım kanalını aç
    //    bırakabiliyordu: çocuk üst üste yanlış yaparken kartlar hep bu
    //    konunun (hepsi L1) zor harfleri arasında dönüyordu. Kolay olan eski
    //    konunun bilinen harfleridir; zorlanma bandında ona öncelik verilir.
    if (getFlowBand() === "struggling") {
      const rescue = pickReviewItem(topic!.id, NS);
      if (rescue) {
        chainRef.current = 0;
        reviewTopicRef.current = rescue.topicId;
        setCurrentId(rescue.itemId);
        setFlipped(false);
        setDrag(0);
        startRef.current = Date.now();
        return;
      }
    }
    // 1) Karışan partner: az önceki kartla ısınmış bir çift varsa onu göster.
    const contrast = pickContrastId(prevIdRef.current, itemIds, chainRef.current);
    if (contrast) {
      chainRef.current += 1;
      reviewTopicRef.current = null;
      setCurrentId(contrast);
      setFlipped(false);
      setDrag(0);
      startRef.current = Date.now();
      return;
    }
    chainRef.current = 0;
    // 2) Serpiştirilmiş bakım: ~%22 eski açık konudan (zayıf/atlanmışsa daha çok).
    const rev = pickReviewItem(topic!.id, NS);
    if (rev) {
      reviewTopicRef.current = rev.topicId;
      setCurrentId(rev.itemId);
    } else {
      reviewTopicRef.current = null;
      // Seçici BECERİ seçer, sonra o beceriyi taşıyan bir kart gösterilir.
      const srs = getTopicSrs(NS, topic!.id);
      const sk = pickNextLetterFromTopic(srs, skillIdsOf(items));
      setCurrentId((pickItemForSkill(items, sk) ?? items[0]).id);
    }
    setFlipped(false);
    setDrag(0);
    startRef.current = Date.now();
  };

  useEffect(() => {
    if (!topic) return;
    pickNext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicId]);

  // Bakım kartı başka konudan gelebilir → tüm içerikte ara.
  const current: ContentItem | undefined =
    items.find((i) => i.id === currentId) || (currentId ? findItem(currentId) : undefined);

  // Kartı çevir; cevap görünürken sesi otomatik çal (bir dokunuş azalır)
  const flip = () => {
    if (busy) return;
    if (!flipped && current) playItem(current);
    setFlipped(!flipped);
  };

  const answer = async (correct: boolean) => {
    if (!current || busy) return;
    setBusy(true);
    const responseMs = Date.now() - startRef.current;
    const recTopic = reviewTopicRef.current ?? topic!.id;
    // 🧠 Soru temposu: kart da günün soru yüküne girer (kısılmaz, yalnız sayılır).
    oyunSorusuCevaplandi();
    // selfReport → "üretim kanıtı" (tam puan). Şık yok, yani ŞANSLA tutturma
    // yok; ama DOĞRULAMA da yok — çocuk cevabı gördükten sonra beyan ediyor.
    // Bu yüzden puan, 20 kartta bir gelen denetim kartının ölçtüğü GÜVEN
    // katsayısıyla ölçekleniyor (srs.ts + lib/audit.ts). Kestirme yok:
    // ilk doğru L3, ikincisi L4, ustalık (L5) ayrı günler ister.
    const hedef = correct
      ? { topicId: recTopic, skillId: skillOf(current) }
      : blameTarget(current, recTopic);
    await recordSrsAnswer(NS, hedef.topicId, hedef.skillId, correct, { responseMs, selfReport: true, evidence: "production" });
    // Karışıklık ölçümü: flashcard'da şık yok, karşıtlık ARDIŞIKTIR — bir
    // önceki kart partnerse doğru cevap gerçek bir ayrımdır. Yanlışta hangi
    // harfle karıştırdığı bilinemez → a-priori partnerlere hafif ısı.
    if (prevIdRef.current && prevIdRef.current !== current.id) {
      if (correct) recordDiscrimination(current.id, [prevIdRef.current]);
    }
    if (!correct) recordMiss(current.id);
    // TELAFİ: ısrarlı hatada harfin hafıza yöntemi açılır (her yanlışta değil).
    if (!correct) {
      const r = considerRemedy(current.id, prevIdRef.current ?? undefined);
      if (r) setTimeout(() => showRemedy(r), 900);
    }
    prevIdRef.current = current.id;
    if (reviewTopicRef.current && isTopicSkipped(reviewTopicRef.current)) {
      recordBackCheck(reviewTopicRef.current, correct);
    }
    noteQuestion();   // denetim sayacı
    await playFeedback(correct);
    setDone((d) => d + 1);
    setDrag(correct ? 600 : -600);
    setTimeout(() => {
      pickNext();
      setBusy(false);
    }, 350);
  };

  // Klavye kısayolları
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (denetim) return;   // denetim kartında kart kısayolları kapalı
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(); }
      // ⚠️ YALNIZ ÇEVRİLMİŞ KARTTA: dokunmatikte düğmeler ve kaydırma ancak
      // cevap görününce var. Klavye bu kurala uymuyordu — kart çevrilmeden
      // → tuşu "Biliyorum" (üretim kanıtı, tam puan) yazıyordu (tarayıcıda
      // ölçüldü).
      else if (e.key === "ArrowRight") { if (flipped) answer(true); }
      else if (e.key === "ArrowLeft") { if (flipped) answer(false); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id, busy, flipped, denetim]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (!flipped) return;
    dragStartRef.current = e.clientX;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (dragStartRef.current === null) return;
    setDrag(e.clientX - dragStartRef.current);
  };
  const onPointerUp = () => {
    if (dragStartRef.current === null) return;
    const d = drag;
    dragStartRef.current = null;
    lastDragRef.current = Math.abs(d);
    if (Math.abs(d) > 100) answer(d > 0);
    else setDrag(0);
  };

  // Kaydırma sonrası gelen click kartı yanlışlıkla çevirmesin
  const onCardClick = () => {
    if (lastDragRef.current > 15) { lastDragRef.current = 0; return; }
    flip();
  };

  /**
   * ⚠️ KAPILAR HESAPLAMALARDAN ÖNCE. `topic!.id` aşağıda okunuyordu ve
   * geçersiz bir adreste (`/konu/yok/yok/flashcard`, eski yer imi) sayfa
   * `undefined.id` ile ÇÖKÜYORDU — tarayıcıda bembeyaz ekran kaldı.
   */
  const ders = topic ? subjectOfTopic(topic.id) : undefined;
  if (!topic || !ders) return <Navigate to="/" replace />;
  if (!isTopicUnlocked(topic.id)) return <Navigate to={`/ders/${ders.id}`} replace />;
  /**
   * ⚠️ PRO KAPISI BURADA DA — konu sayfasıyla aynı kural. Konu sayfası kilitli
   * konuyu "büyüğüne göster"e çeviriyordu ama Flashcard adresi kilidi
   * deliyordu: ücretsiz kullanıcı Pro konunun kartlarını adresle açabiliyordu
   * (tarayıcıda ölçüldü). Abonelik okunurken GERİ ÇEVİRMEZ: o sırada
   * `isPremium` false görünür, Pro velinin çocuğu yenilemede atılırdı.
   */
  if (!isTopicFree(ders.id, topic.id)) {
    if (aboneYukleniyor && !isPremium) return <SayfaYukleniyor />;
    if (!isPremium) return <Navigate to={`/ders/${ders.id}?kilitli=${topic.id}`} replace />;
  }
  if (topic.noPractice) return <Navigate to={`/konu/${subjectId}/${topic.id}`} replace />;

  const curTopicId = reviewTopicRef.current ?? topic.id;
  const level = current ? (getTopicSrs(NS, curTopicId)[skillOf(current)]?.level || 1) as Level : 1;
  const dragOpacity = Math.min(Math.abs(drag) / 120, 1);

  if (!topic) return <Navigate to="/" replace />;
  if (!isTopicUnlocked(topic.id)) return <Navigate to="/" replace />;
  if (topic.noPractice) return <Navigate to={`/konu/elifba/${topic.id}`} replace />;

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/50 to-background">
      <RouteHead
        title={`${topic.title} Flashcard — Elifbâ | ElifMim`}
        description={`${topic.title} için flashcard alıştırması: aralıklı tekrar ile harfleri kalıcı öğren.`}
        path={`/konu/${subjectId}/${topicId}/flashcard`}
      />
      <main className="container mx-auto max-w-lg px-4 pb-24">
        <PageHeader
          title={`${topic.title} • Flashcard`}
          backTo={`/konu/elifba/${topic.id}`}
          centered
        />

        {/* ⚠️ SADE MODDA MOTİVASYON ÖGESİ YOK: seviye rozeti (yıldızlar) ve
            oturum sayacı gizlenir — geriye yalnız kart ve cevap kalır. */}
        {!sade && (
        <div className="mb-3 flex items-center justify-center gap-2 text-xs font-bold">
          <span className={cn(
            "rounded-full px-2.5 py-0.5 border",
            level === 1 && "bg-info/10 border-info/40 text-info",
            level === 2 && "bg-warning/10 border-warning/40 text-warning",
            level === 3 && "bg-secondary border-secondary text-secondary-foreground",
            level === 4 && "bg-success/10 border-success/40 text-success",
            level === 5 && "bg-gold/15 border-gold/50 text-gold-foreground",
          )}>
            Seviye {level} {"⭐".repeat(level)}
          </span>
          <span className="rounded-full px-2.5 py-0.5 border border-border bg-card text-muted-foreground">
            Bu oturum: {done} kart
          </span>
        </div>
        )}

        {/* ⚠️ DENETİM KARTI DA EKRANI DOLDURUR. Normal kartın kabı sabit
            yüksekliktedir (`h-[min(420px,58svh)]`); denetim kartı o kabın
            yerine geçince altında koca bir boşluk kalıyordu (kullanıcı ekran
            görüntüsüyle bildirdi) — kart ekranın tepesine yapışık, altı
            bomboş. Aynı yükseklikte bir kapta DİKEY ORTALANIR. */}
        {denetim && (
          <div className="flex min-h-[min(420px,58svh)] items-center">
          <AuditCard
            question={denetim}
            onDone={(dogru) => {
              recordAudit(dogru);
              setDenetim(null);
              pickNext();
            }}
          />
          </div>
        )}

        {!denetim && current && (
          <>
            <div
              className="perspective-1000 relative h-[min(420px,58svh)] mb-4 select-none"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              style={{
                transform: `translateX(${drag}px) rotate(${drag * 0.05}deg)`,
                transition: dragStartRef.current === null ? "transform 0.35s ease" : "none",
              }}
            >
              <div
                role="button"
                tabIndex={0}
                onClick={onCardClick}
                onKeyDown={(e) => { if (e.key === "Enter") flip(); }}
                className={cn(
                  "relative w-full h-full transform-3d transition-transform duration-500 cursor-pointer",
                  flipped && "rotate-y-180",
                )}
                aria-label="Harfi çevir"
              >
                {/* Ön yüz */}
                <div className="absolute inset-0 backface-hidden rounded-3xl bg-card border-4 border-primary/25 shadow-elegant flex flex-col overflow-hidden">
                  {!sade && <LevelBadge itemId={current.id} topicId={curTopicId} className="absolute right-2 top-2" />}
                  <div className="flex-1 min-h-0 flex items-center justify-center px-4">
                    <span className="font-arabic text-emerald-800 leading-[1.6] text-[clamp(5rem,24vw,8rem)]">
                      {current.emoji}
                    </span>
                  </div>
                  <div className="shrink-0 pb-5 text-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-4 py-2 text-xs font-extrabold text-muted-foreground">
                      👆 Karta dokun — cevabı gör
                    </span>
                  </div>
                </div>
                {/* Arka yüz */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-gradient-to-br from-emerald-100 to-teal-50 border-4 border-emerald-300 shadow-elegant flex flex-col overflow-hidden">
                  <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-2 px-4">
                    <span className="font-arabic text-emerald-800 leading-[1.6] text-6xl">{current.emoji}</span>
                    <span className="text-4xl font-extrabold text-emerald-950">{current.translit || current.label}</span>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={(e) => { e.stopPropagation(); playItem(current); }}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); playItem(current); } }}
                      className="mt-2 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-3 text-white font-extrabold shadow-soft hover:scale-105 transition-bouncy cursor-pointer"
                    >
                      <Volume2 className="h-5 w-5" /> Tekrar Dinle
                    </div>
                  </div>
                  <div className="shrink-0 pb-4 text-center text-[11px] font-bold text-emerald-700/70">
                    ← sola kaydır: Bilmiyorum • sağa kaydır: Biliyorum →
                  </div>
                </div>
              </div>

              {/* Kaydırma geri bildirimi */}
              {flipped && drag > 12 && (
                <div
                  className="pointer-events-none absolute top-4 right-4 z-20 rotate-6 rounded-2xl bg-success px-4 py-2 text-success-foreground font-extrabold shadow-card"
                  style={{ opacity: dragOpacity }}
                >
                  ✓ Biliyorum
                </div>
              )}
              {flipped && drag < -12 && (
                <div
                  className="pointer-events-none absolute top-4 left-4 z-20 -rotate-6 rounded-2xl bg-destructive px-4 py-2 text-destructive-foreground font-extrabold shadow-card"
                  style={{ opacity: dragOpacity }}
                >
                  ✗ Bilmiyorum
                </div>
              )}
            </div>

            {/* Sabit yükseklikte aksiyon alanı — kart çevrilince ekran zıplamaz */}
            <div className="h-20">
              {!flipped ? (
                <button
                  onClick={flip}
                  className="flex h-full w-full items-center justify-center gap-2 rounded-2xl bg-primary text-lg font-extrabold text-primary-foreground shadow-card transition-bouncy hover:-translate-y-0.5 active:scale-95"
                >
                  <Eye className="h-6 w-6" /> Cevabı Gör
                </button>
              ) : (
                <div className="grid h-full grid-cols-2 gap-3 animate-fade-in">
                  <button
                    onClick={() => answer(false)}
                    disabled={busy}
                    className="flex items-center justify-center gap-2 rounded-2xl bg-destructive text-lg font-extrabold text-destructive-foreground shadow-card transition-bouncy hover:-translate-y-1 disabled:opacity-50"
                  >
                    <X className="h-7 w-7" /> Bilmiyorum
                  </button>
                  <button
                    onClick={() => answer(true)}
                    disabled={busy}
                    className="flex items-center justify-center gap-2 rounded-2xl bg-success text-lg font-extrabold text-success-foreground shadow-card transition-bouncy hover:-translate-y-1 disabled:opacity-50"
                  >
                    <Check className="h-7 w-7" /> Biliyorum
                  </button>
                </div>
              )}
            </div>

            <div className="mt-3 flex justify-center">
              <button
                onClick={pickNext}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-full bg-card border-2 border-border px-4 py-2 text-xs font-extrabold text-muted-foreground shadow-soft disabled:opacity-50"
              >
                <SkipForward className="h-3.5 w-3.5" /> Pas geç
              </button>
            </div>
          </>
        )}

        <div className="mt-6 text-center">
          <Link to={`/konu/elifba/${topic.id}`} className="text-xs font-bold text-primary underline">
            ← Konuya dön
          </Link>
        </div>
      </main>
    </div>
  );
};

export default Flashcard;
