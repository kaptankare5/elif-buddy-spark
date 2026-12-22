import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Navigate, Link, useNavigate } from "react-router-dom";
import { getSubject, getTopic } from "@/data/subjects";
import { PageHeader } from "@/components/PageHeader";
import { EmojiView } from "@/components/EmojiView";
import { RouteHead } from "@/components/RouteHead";
import { konuMetni } from "@/lib/aramaMetni";
import { playItem, playFeedback, preloadItems } from "@/lib/audio";
import { Volume2, Layers, Zap, Lock, Gamepad2, ExternalLink } from "lucide-react";
import { ParentGate } from "@/components/ParentGate";
import type { ContentItem, SubjectId } from "@/data/types";
import {
  pickNextLetter,
  recordSrsAnswer,
  getTopicSrs,
  resetTopicSrs,
  useSrsTick,
  getActiveStudentScope,
  type Level,
} from "@/data/srs";
import { cn } from "@/lib/utils";
import { isTopicUnlocked, isTopicCompleted, getUnlockedSections, getSectionOrder, getUnlockedItemsOf, nextTopicOf } from "@/lib/unlock";
import { blameTarget, pickItemForSkill, skillIdsOf, skillOf } from "@/lib/skills";
import { isTopicSkipped, recordBackCheck, markTopicVisited } from "@/lib/placement";
import { recordProbe } from "@/lib/forwardProbe";
import { UnlockCelebration } from "@/components/UnlockCelebration";
import { SkipTest } from "@/components/SkipTest";
import { LevelBadge } from "@/components/LevelBadge";
import { AuditCard } from "@/components/AuditCard";
import { pickAuditQuestion, type AuditQuestion } from "@/lib/auditQuestion";
import { auditDue, noteQuestion, recordAudit } from "@/lib/audit";
import { BuddyWithBubble } from "@/components/Buddy";
import { pickDistractors, recordConfusionPick, recordDiscrimination } from "@/lib/confusion";
import { hotPairInSection } from "@/lib/unlock";
import { considerRemedy, showRemedy } from "@/lib/remedial";
import { pickQuestionSource } from "@/lib/questionSource";
import { Rocket, Brain } from "lucide-react";
import { STABLE_GROUP, TAIL_RULES, HAREKE_MNEMONICS } from "@/data/writingMnemonics";
import { TurCubugu } from "@/components/TurCubugu";
import { ConfirmDestructive } from "@/components/ConfirmDestructive";
import { toast } from "sonner";
import { bulutDurumu, bulutKonuyuSil } from "@/lib/bulutIlerleme";
import { DersTamam } from "@/components/DersTamam";
import { SeriEkrani } from "@/components/SeriEkrani";
import { TUR_SORU, yeniTur, turIsle, turBitti, type TurDurum } from "@/lib/tur";
import { seriEkraniBekliyor, seriEkraniGosterildi } from "@/lib/streak";

// Mim'in test tepkileri — kısa, sıcak, çeşitli (soruya göre deterministik seçilir)
const PRAISE = ["Maşallah, bildin! 🌟", "Harikasın!", "Aferin sana! 👏", "Süpersin, devam!", "İşte bu! ⭐"];
const COMFORT = ["Olsun, bir daha deneyelim!", "Çok yaklaştın, tekrar dinle!", "Sorun değil, birlikte öğreniyoruz!", "Bir daha dinleyelim mi? 🎧"];
const phraseIdx = (id: string, len: number) => {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h) % len;
};

type Mode = "browse" | "test";

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

function buildQuestion(items: ContentItem[], targetId: string, optionCount = 4) {
  const target = items.find((it) => it.id === targetId) || items[0];
  // Çeldiriciler rastgele değil, hedefin KARIŞANLARINDAN (ayrım eğitimi).
  // Şık sayısı konuya bağlı: Harekeler'de 3 (بَ بِ بُ), diğerlerinde 4.
  const wrongs = pickDistractors(items, target, Math.max(1, optionCount - 1));
  return { target, options: shuffle([target, ...wrongs]) };
}

// YouTube izleme linkini gömülü oynatıcı linkine çevirir.
// ⚠️ Çocuk uygulaması: `rel=0` video bitince yalnız AYNI kanalın videolarını önerir (yoksa YouTube'un
// rastgele önerileri çıkıyordu); `youtube-nocookie` oynatılana dek çerez yazmaz (mağaza aile kuralları).
function ytEmbedUrl(url: string): string | null {
  const m = url.match(/[?&]v=([\w-]+)/) || url.match(/youtu\.be\/([\w-]+)/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0` : null;
}

const NS = "quiz" as const;

const Topic = () => {
  const { subjectId, topicId } = useParams<{ subjectId: string; topicId: string }>();
  const subject = getSubject(subjectId as SubjectId);
  const topic = getTopic(subjectId as SubjectId, topicId || "");
  const [mode, setMode] = useState<Mode>("browse");
  const tick = useSrsTick(NS);

  const [q, setQ] = useState<{ target: ContentItem; options: ContentItem[] } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [celebrate, setCelebrate] = useState<{
    title: string;
    subtitle?: string;
    sound?: "kutlama" | "kilit";
    kilitSesi?: boolean;
    action?: { label: string; onClick: () => void };
  } | null>(null);
  const navigate = useNavigate();
  const [showSkip, setShowSkip] = useState(false);
  const [sifirlaAcik, setSifirlaAcik] = useState(false);
  const [videoKapisi, setVideoKapisi] = useState(false);
  const questionStartRef = useRef<number>(0);
  // Yanlış cevaplanan harf bir sonraki soruda tekrar sorulsun (anlık düzeltici
  // tekrar). AMA en fazla BİR kez: tekrar da yanlışsa harf bırakılır, yoksa
  // çocuk bilmediği harfte kilitlenip her soruyu yanlış yapıyordu.
  const retryIdRef = useRef<string | null>(null);
  const retryUsedRef = useRef(false);
  // Şu anki soru bir ARA-KONTROL ise, hangi (eski, atlanmış) konudan geldiği.
  // null = normal konu sorusu.
  const backCheckRef = useRef<string | null>(null);
  // Şu anki soru bir İLERİ YOKLAMA ise (kilitli sıradaki konudan) o konunun
  // id'si. Yoklama cevabı SRS'e YAZILMAZ — yalnız yoklama sayacına işlenir.
  const probeRef = useRef<string | null>(null);
  // DENETİM KARTI (lib/audit.ts): 20 soruda bir, normal testin AYNASI —
  // şekli gör, sesi seç. SRS'e yazılmaz, yalnız güven katsayısını günceller.
  const [denetim, setDenetim] = useState<AuditQuestion | null>(null);
  // DERS TURU (lib/tur.ts): test TUR_SORU soruluk turlara bölünür. Tur
  // bitince "Ders tamam", günün ilk turundan sonra seri ekranı.
  // ⚠️ Ref + state birlikte: cevap işlenirken bir sonraki adımın kararı
  // (tur bitti mi?) aynı tıkta verilmeli, state güncellemesini bekleyemez.
  const turRef = useRef<TurDurum>(yeniTur());
  const [tur, setTur] = useState<TurDurum>(turRef.current);
  const [turSonu, setTurSonu] = useState<TurDurum | null>(null);
  const [seriGoster, setSeriGoster] = useState(false);
  const turuBaslat = () => {
    const t = yeniTur();
    turRef.current = t;
    setTur(t);
    setTurSonu(null);
  };
  /** Cevabı tura işler; `gecikme` sonra sıradaki soruya (ya da tur sonuna) geçer. */
  const turIlerle = (dogru: boolean, gecikme: number) => {
    const t = turIsle(turRef.current, dogru);
    turRef.current = t;
    setTur(t);
    setTimeout(() => {
      if (turBitti(t)) setTurSonu(t);
      setQ(null);
      setPicked(null);
    }, gecikme);
  };

  const items = topic?.items || [];
  const itemIds = useMemo(() => items.map((i) => i.id), [items]);
  // Test/pratik yalnızca AÇIK bölüm öğelerini sorar (aşamalı müfredat)
  const unlockedItemIds = useMemo(
    () => (topic ? getUnlockedItemsOf(topic).map((i) => i.id) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [topic, tick],
  );

  useEffect(() => {
    setQ(null);
    setPicked(null);
  }, [topicId, mode]);

  /**
   * ⚠️ ZİYARET KAYDI — alıştırmasız konuların TEK tamamlanma ölçütü budur
   * (bkz. `isTopicCompleted`). Kullanıcı şartı: "en azından bir kere konuya
   * girsin." Kayıt bütün konularda tutulur (ileride başka yerde de lazım
   * olabilir), ama kapıyı yalnız `noPractice` konularda açıyor.
   */
  useEffect(() => {
    if (topic && isTopicUnlocked(topic.id)) markTopicVisited(topic.id);
  }, [topic]);

  useEffect(() => {
    if (mode !== "test" || !topic || unlockedItemIds.length === 0 || q || denetim || turSonu || seriGoster) return;
    if (topic.noPractice) return;

    // DENETİM SIRASI MI? Aday yoksa sessizce normal soruya düşer.
    if (auditDue()) {
      const dq = pickAuditQuestion(
        items.filter((it) => unlockedItemIds.includes(it.id)), NS, topic.id,
      );
      if (dq) { setDenetim(dq); return; }
    }

    // Soru kaynağı tek yerden seçilir (retry / bakım / frontier) — öncelik
    // kuralları ve "zorlanınca kurtarma" mantığı lib/questionSource.ts'te.
    const src = pickQuestionSource({
      retryId: retryIdRef.current,
      retryUsed: retryUsedRef.current,
      unlockedIds: unlockedItemIds,
      currentTopicId: topic.id,
      ns: NS,
    });

    const ask = (pool: ContentItem[], targetId: string, reviewTopic: string | null) => {
      backCheckRef.current = reviewTopic;
      probeRef.current = null;
      setQ(buildQuestion(pool, targetId, topic.optionCount));
      setPicked(null);
      questionStartRef.current = Date.now();
    };
    // ⚠️ SES ŞARTI (oyun havuzuyla aynı kural): test sorusu SESLE sorulur
    // ("Hangisi?" hedefin kaydını çalar). Kaydı olmayan öğe soru olursa
    // çocuk sessiz bir soru görür, ne sorulduğunu bilemez. Şedde/Tenvin/Cezm
    // "Ekstralar"ının kaydı henüz yok — kayıtlar eklenince bu süzgeç
    // kendiliğinden onları geri alır, kodda değişiklik gerekmez.
    // (Flashcard süzülmez: orada soru GÖRSEL, çocuk kartı görüp beyan eder.)
    const sesli = (it: ContentItem) => !!it.audio;
    const ownPool = () => {
      const acik = items.filter((it) => unlockedItemIds.includes(it.id));
      const s = acik.filter(sesli);
      return s.length >= 2 ? s : acik;   // hiç sesli yoksa kilitlenmesin
    };

    if (src.kind === "retry") {
      retryIdRef.current = null;
      retryUsedRef.current = true;   // bu harf tekrar hakkını kullandı
      ask(ownPool(), src.itemId, null);
      return;
    }

    if (src.kind === "probe") {
      // Kilitli konudan gizli ölçüm sorusu. Çeldiriciler de O konudan gelir
      // ki soru normal bir sorudan ayırt edilemesin (stealth assessment).
      const pt = getTopic("elifba", src.topicId);
      const pAll = pt ? getUnlockedItemsOf(pt) : [];
      const pPool = pAll.filter(sesli);
      if (pPool.length >= 2) {
        probeRef.current = src.topicId;
        backCheckRef.current = null;
        setQ(buildQuestion(pPool, src.itemId, pt?.optionCount));
        setPicked(null);
        questionStartRef.current = Date.now();
        return;
      }
    }

    if (src.kind === "review") {
      const rt = getTopic("elifba", src.topicId);
      // Çeldiriciler de YALNIZ açık bölümlerden gelmeli — çocuk henüz
      // açmadığı bir harfi şıkta görmesin.
      const rAll = rt ? getUnlockedItemsOf(rt) : [];
      const rSesli = rAll.filter(sesli);
      const rPool = rSesli.length >= 2 ? rSesli : rAll;
      if (rPool.length >= 2) {
        ask(rPool, src.itemId, src.topicId);
        return;
      }
    }

    // Normal konu içi SRS seçimi.
    // ⚠️ Seçici BECERİ seçer (seviyeler orada), sonra o beceriyi taşıyan
    // öğelerden biri soru olur. "3. Harekeler"de 84 öğe 3 beceriyi ölçüyor;
    // öğe üzerinden seçseydik aynı hareke 28 ayrı "yeni harf" gibi görünür,
    // konu 168 doğru cevap isterdi.
    const pool = ownPool();
    const skillId = pickNextLetter(NS, topic.id, skillIdsOf(pool));
    const target = pickItemForSkill(pool, skillId);
    if (target) ask(pool, target.id, null);
  }, [mode, topic, unlockedItemIds, q, items, denetim, turSonu, seriGoster]);

  useEffect(() => {
    if (mode === "test" && q?.target) playItem(q.target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q?.target?.id, mode]);

  // Öğe seslerini önden yükle → ilk tıkta bile anında çalar (gecikmesiz).
  useEffect(() => { preloadItems(items); }, [items]);

  // Yeni bölüm açıldı mı? Açılan bölüm sayısı önceki kayda göre arttıysa kutla.
  useEffect(() => {
    if (!topic) return;
    const order = getSectionOrder(topic);
    if (order.length === 0) return;
    const unlocked = getUnlockedSections(topic);
    const count = order.filter((s) => unlocked.has(s)).length;
    // Öğrenci profiline göre ayrı takip — profil geçişinde yanlış kutlama çıkmasın
    const scope = getActiveStudentScope() ?? "guest";
    const key = `elifba-secseen-${scope}-${topic.id}`;
    let prev = -1;
    try { prev = Number(localStorage.getItem(key) ?? "-1"); } catch { /* ignore */ }
    if (prev < 0) { try { localStorage.setItem(key, String(count)); } catch { /* ignore */ } return; }
    if (count > prev) {
      /**
       * ⚠️ "SON BÖLÜM AÇILDI" ≠ "KONU BİTTİ". Burada başlık "🏆 Konu
       * tamamlandı!" yazıyordu, YANLIŞTI: `getUnlockedSections` bir bölümü
       * ÖNCEKİ bölüm ustalaşınca açıyor, yani son bölüm açıldığında onun
       * öğeleri daha L1'de. Çocuk konuyu bitirmeden "tamamlandı" tebriği
       * alıyor, sonra gerçek bitişte İKİNCİ bir tebrik geliyordu.
       * Gerçek bitişin kutlaması aşağıdaki ayrı efektte (isTopicCompleted).
       */
      const sonBolum = count >= order.length;
      setCelebrate({
        title: sonBolum ? "🔓 Son bölüm açıldı!" : "🔓 Yeni bölüm açıldı!",
        subtitle: `${count}. Bölüm hazır — hadi devam!`,
        // Bu bir KİLİT haberi, bitiş kutlaması değil: mekanik ses çalar.
        sound: "kilit",
      });
      try { localStorage.setItem(key, String(count)); } catch { /* ignore */ }
    }
  }, [topic, tick]);

  /**
   * KONU GERÇEKTEN BİTTİ Mİ? → sonraki konuya geçme TEKLİFİ.
   *
   * Kullanıcı isteği: "tüm konu biterse sonraki konuya geçmek ister misin
   * diye sorsun".
   *
   * ⚠️ ÖLÇÜT `isTopicCompleted`, açılan bölüm sayısı DEĞİL (yukarıdaki nota
   * bak) — bölüm açılması "sıradaki bölüme geçebilirsin" demek, konunun
   * bitmesi ise bütün becerilerin L3+ olması VE bölüm içi karışıklığın
   * sönmesi demek.
   * ⚠️ TEKLİF KENDİLİĞİNDEN KAPANMAZ (UnlockCelebration `action`): 2
   * saniyede kaybolan bir soru sorulmamış sayılır. "Şimdi değil" ile
   * reddedilir ve bir daha sorulmaz (ısrar yok — atlama teklifindeki
   * kuralın aynısı).
   */
  // Bu sayfa açıkken konunun BİTMEMİŞ hâlini gördük mü? (bkz. aşağıdaki not)
  const bitmemisGoruldu = useRef<string | null>(null);
  useEffect(() => {
    if (!topic) return;
    if (!isTopicCompleted(topic)) { bitmemisGoruldu.current = topic.id; return; }
    /**
     * ⚠️ TEKLİF YALNIZ GÖZ ÖNÜNDE BİTİNCE ÇIKAR. Yalnız `isTopicCompleted`e
     * baksaydık, çoktan bitmiş bir konuyu tekrar açan çocuk (pekiştirme için
     * geri dönmek serbest) "Konu tamamlandı! Sonraki konuya geç?" teklifi
     * alırdı — bitirdiği bir şey için ikinci kez tebrik, üstelik zaten
     * geçtiği bir konuya yönlendirme. Bölüm kutlamasındaki "prev < 0 ise
     * sessizce kaydet" mantığının aynısı: geçişi görmediysek kutlama yok.
     */
    if (bitmemisGoruldu.current !== topic.id) return;
    const sonraki = nextTopicOf(topic.id);
    if (!sonraki) return;
    const scope = getActiveStudentScope() ?? "guest";
    const key = `elifba-topicdone-${scope}-${topic.id}`;
    try { if (localStorage.getItem(key)) return; } catch { /* ignore */ }
    try { localStorage.setItem(key, "1"); } catch { /* ignore */ }
    setCelebrate({
      title: "🏆 Konu tamamlandı!",
      subtitle: `Sıradaki: ${sonraki.title}`,
      action: {
        label: "▶ Sonraki konuya geç",
        onClick: () => {
          setCelebrate(null);
          navigate(`/konu/${subjectId}/${sonraki.id}`);
        },
      },
    });
  }, [topic, tick, navigate, subjectId]);

  if (!subject || !topic) return <Navigate to="/" replace />;
  if (!isTopicUnlocked(topic.id)) return <Navigate to="/" replace />;
  /**
   * ⚠️ İÇERİĞİ AYRI SAYFADA OLAN KONU (bkz. `ContentTopic.page`): konu
   * sayfası öğe ızgarası çizer, oysa Yazılış Hafıza Yöntemi animasyonlu bir
   * derstir. `replace` ŞART — yoksa geri tuşu bu rotaya dönüp yeniden
   * yönlendiriyor ve çocuk dersten çıkamıyor.
   */
  if (topic.page) return <Navigate to={topic.page} replace />;

  const srs = getTopicSrs(NS, topic.id);
  const levelCount: Record<Level, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const id of itemIds) {
    const lvl = (srs[id]?.level || 1) as Level;
    levelCount[lvl] += 1;
  }
  void tick;

  const cols = topic.gridCols ?? 4;
  const colClass = cols === 2 ? "grid-cols-2" : cols === 3 ? "grid-cols-3" : "grid-cols-4";
  const baseItems = items.filter((it) => !it.section);
  // Bölümler ilk görülme sırasına göre (Harfler'de "1. Bölüm…", diğer konularda "Ekstralar")
  const sectionOrder = getSectionOrder(topic);
  const unlockedSecs = getUnlockedSections(topic);
  // Bir bölümde kaç öğe ustalaşıldı (L3+) — yıldız ilerlemesi
  const sectionMastery = (sec: string) => {
    const its = items.filter((it) => it.section === sec);
    // Yıldız ilerlemesi de BECERİ sayar — Harekeler'de 12 öğelik bir bölüm
    // aslında 3 beceri ölçüyor, öğe saysaydık "3/12" gibi yanıltıcı olurdu.
    const sks = skillIdsOf(its);
    const done = sks.filter((sk) => ((srs[sk]?.level ?? 1) as Level) >= 3).length;
    return { done, total: sks.length };
  };
  const videoEmbed = topic.video ? ytEmbedUrl(topic.video) : null;

  const renderTile = (it: ContentItem) => (
    <button
      key={it.id}
      onClick={() => playItem(it)}
      aria-label={it.translit || it.label || "harf"}
      className="tus tus-beyaz relative aspect-square rounded-2xl flex flex-col overflow-hidden"
    >
      <LevelBadge itemId={skillOf(it)} topicId={topic.id} className="absolute right-1 top-1" />
      {/*
        ⚠️ `EmojiView` ŞART, düz `<span>` DEĞİL. Kullanıcı tespiti: "esre
        (alt çizgi) ze harfinde gözükmüyordu". Sebep: `leading` satır
        KUTUSUNU büyütür ama MÜREKKEBİ ortalamaz — ز ر س ش ص gibi taban
        çizgisinin altına inen harflerde esre daha da aşağı düşüyor ve
        altındaki opak etiket bandı (`relative z-10`) onun üstünü boyuyordu.
        `EmojiView` mürekkebi ölçüp `translateY` ile ortalıyor (glifOlcu.ts).
      */}
      <span className="flex-1 min-h-0 flex w-full items-center justify-center px-1">
        <EmojiView value={it.emoji} className={cn(
          "text-emerald-800",
          cols === 4 ? "text-3xl sm:text-4xl" : cols === 3 ? "text-[2.5rem] sm:text-5xl" : "text-6xl",
        )} />
      </span>
      {it.translit && (
        <span className={cn(
          "relative z-10 w-full shrink-0 truncate border-t-2 border-border bg-muted/60 px-1 py-1 text-center font-extrabold text-foreground/80",
          cols === 4 ? "text-[10px]" : "text-[11px]",
        )} dir="ltr">
          {it.translit}
        </span>
      )}
    </button>
  );

  // === BROWSE (harflere tıkla → sesini çal) ===
  if (mode === "browse") {
    return (
      <div className="min-h-screen bg-background">
        <RouteHead
          title={konuMetni(topic).baslik}
          description={konuMetni(topic).aciklama}
          path={`/konu/${subjectId}/${topicId}`}
        />
        <main className="container mx-auto max-w-2xl px-4 pb-24">
          <PageHeader title={topic.title} backTo="/" centered />

          <div className="mb-4 rounded-2xl bg-card border-2 border-primary/20 p-4 text-center shadow-card">
            <div className="text-6xl font-arabic leading-[1.4] mb-1 text-emerald-700">{topic.emoji}</div>
            <p className="text-sm text-muted-foreground">{topic.description}</p>
            {items.length > 0 && (
              <p className="text-xs text-muted-foreground mt-1">🔊 Bir harfe/kelimeye dokun</p>
            )}
          </div>

          {/* Hafıza yöntemi ÖNİZLEMESİ — konudan hiç çıkmadan da görünür olsun
              diye (kullanıcı isteği: "konuya girip çıkarsa da hafıza yöntemi
              görünsün"). Gerçek glifler burada, tam anlatım /yazilis-hafiza'da. */}
          {topic.id === "yazilislar" && <YazilisHafizaPreview />}
          {topic.id === "harekeler" && <HarekeHafizaPreview />}

          {/* Alıştırma yap — sayfanın üstünde, hemen erişilebilir */}
          {!topic.noPractice && (
            <div className="mb-4">
              <h3 className="mb-3 text-center text-sm font-extrabold uppercase tracking-wider text-muted-foreground">Alıştırma yap</h3>
              <div className="grid grid-cols-3 gap-3">
                <PracticeCard to="#" onClick={() => { turuBaslat(); setMode("test"); }} icon={<Zap className="h-7 w-7" strokeWidth={2.5} />} label="Test" renk="tus-zumrut" />
                <PracticeCard to={`/konu/elifba/${topic.id}/flashcard`} icon={<Layers className="h-7 w-7" strokeWidth={2.5} />} label="Flashcard" renk="tus-altin" />
                <PracticeCard to="/oyunlar" icon={<Gamepad2 className="h-7 w-7" strokeWidth={2.5} />} label="Oyunlar" renk="tus-gok" />
              </div>
            </div>
          )}

          {/* Hızlı-geçiş: konuyu zaten bilen çocuk atlayabilir (4/4 sınav) */}
          {!topic.noPractice && !isTopicSkipped(topic.id) && !isTopicCompleted(topic) && (
            <button
              onClick={() => setShowSkip(true)}
              className="tus tus-beyaz tus-ince mb-5 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-extrabold uppercase tracking-wide text-primary"
            >
              <Rocket className="h-4 w-4" /> Bunu zaten biliyorum · Atla
            </button>
          )}
          {isTopicSkipped(topic.id) && (
            <div className="mb-4 flex items-center justify-center gap-1.5 rounded-2xl bg-success/10 border border-success/30 px-4 py-2 text-xs font-bold text-success">
              🚀 Bu konuyu atladın — arada seni yoklayacağız
            </div>
          )}

          {/* Konu videosu (Diyanet karekod videosu) */}
          {videoEmbed && (
            <div className="mb-4 overflow-hidden rounded-2xl border-2 border-primary/20 shadow-card bg-black">
              <div className="aspect-video">
                <iframe
                  src={videoEmbed}
                  title={`${topic.title} videosu`}
                  className="h-full w-full"
                  // ⚠️ `allow-popups` YOK: oynatıcının içindeki "YouTube'da izle" / başlık / logo bağlantıları yeni pencere
                  // açamaz (içeriden kapı koyamayız). YouTube'a çıkış yalnız aşağıdaki, veli kapılı düğmeyle olur.
                  sandbox="allow-scripts allow-same-origin allow-presentation"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <button
                type="button"
                onClick={() => setVideoKapisi(true)}
                className="flex w-full items-center justify-center gap-2 bg-card py-2 text-sm font-bold text-foreground"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" /> YouTube'da izle
              </button>
            </div>
          )}
          <ParentGate
            open={videoKapisi}
            onPass={() => {
              setVideoKapisi(false);
              if (topic.video) window.open(topic.video, "_blank", "noopener,noreferrer");
            }}
            onCancel={() => setVideoKapisi(false)}
            title="Veli misin?"
            aciklama="Video YouTube'da açılacak."
          />

          {/* Arapça sağdan sola okunur — grid sağdan başlar */}
          {baseItems.length > 0 && (
            <div dir="rtl" className={cn("grid gap-2 mb-6", colClass)}>
              {baseItems.map(renderTile)}
            </div>
          )}

          {sectionOrder.map((sec, secIdx) => {
            const open = unlockedSecs.has(sec);
            const { done, total } = sectionMastery(sec);
            const isExtra = sec === "Ekstralar";
            // Bu bölüm kilitliyse kapıyı tutan sebep bir önceki bölümdedir:
            // ya seviyeler eksik ya da orada hâlâ karıştırılan bir ikili var.
            const prevSec = secIdx > 0 ? sectionOrder[secIdx - 1] : null;
            const blockingPair = !open && prevSec
              ? hotPairInSection(items.filter((it) => it.section === prevSec))
              : null;
            return (
              <div key={sec}>
                <h3 className="mb-2 flex items-center justify-center gap-2 text-center font-extrabold text-foreground">
                  {!open && <Lock className="h-4 w-4 text-muted-foreground" />}
                  <span className={cn(!open && "text-muted-foreground")}>
                    {isExtra ? "✨ Ekstralar" : sec}
                  </span>
                  {/* Bölüm ilerleme rozeti: kaç öğe ustalaşıldı.
                      ⚠️ Alıştırmasız konuda GÖSTERİLMEZ: orada hiçbir şey
                      sorulmadığı için sayaç sonsuza kadar "☆ 0/9" kalır —
                      çocuğa yapabileceği bir şey varmış gibi görünür. */}
                  {open && !isExtra && !topic.noPractice && total > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-warning/15 border border-warning/40 px-2 py-0.5 text-[11px] text-warning">
                      {done >= total ? "⭐" : "☆"} {done}/{total}
                    </span>
                  )}
                </h3>
                {isExtra && open && (
                  <p className="mb-2 text-center text-[11px] font-bold text-muted-foreground">
                    Kitaptaki alıştırmalardan
                  </p>
                )}
                {open ? (
                  <div dir="rtl" className={cn("grid gap-2 mb-6", colClass)}>
                    {items.filter((it) => it.section === sec).map(renderTile)}
                  </div>
                ) : (
                  <div className="mb-6 rounded-2xl border-2 border-dashed border-border bg-muted/40 p-5 text-center">
                    <Lock className="mx-auto mb-1 h-6 w-6 text-muted-foreground" />
                    <p className="text-xs font-bold text-muted-foreground">
                      {blockingPair
                        ? "Önceki bölümde iki harf hâlâ karışıyor"
                        : "Alıştırma yaparak öğrenince açılır"}
                    </p>
                    {/* Kapıyı tutan sebep gizli kalmasın: hangi ikili karışıyor? */}
                    {blockingPair && (
                      <p className="mt-1.5 text-[11px] font-extrabold text-warning" dir="rtl">
                        <span className="font-arabic text-lg leading-[1.5]">{blockingPair[0].emoji}</span>
                        <span className="mx-1" dir="ltr">↔</span>
                        <span className="font-arabic text-lg leading-[1.5]">{blockingPair[1].emoji}</span>
                      </p>
                    )}
                    {blockingPair && (
                      <p className="mt-0.5 text-[10px] font-bold text-muted-foreground">
                        Bu ikiliyi üst üste doğru ayırınca açılır
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Alıştırmasız konu: çocuk görür/dinler ve geçer. Test/Flashcard
              yok, kilit için de öğe sayılmaz (isTopicCompleted → true). */}
          {topic.noPractice && (
            <div className="rounded-2xl border-2 border-success/30 bg-success/10 p-4 text-center">
              <div className="text-2xl" aria-hidden>👀</div>
              <p className="mt-1 text-sm font-extrabold text-success">Bu konuda alıştırma yok</p>
              <p className="mt-1 text-xs font-bold leading-snug text-muted-foreground">
                {topic.video
                  ? "Videoyu izle ya da harflere dokunup 1-2 dakika dinle, sonra sonraki konuya geç."
                  : "Harflere dokunup 1-2 dakika dinle, sonra sonraki konuya geç."}
                <br />
                Bu şekilleri <b>ezberlemene gerek yok</b> — sonraki konuda harekeyle
                birlikte alıştırmasını yapacaksın.
              </p>
            </div>
          )}
          {!topic.noPractice && (
            <button
              onClick={() => setSifirlaAcik(true)}
              className="mx-auto mt-8 block text-xs font-bold text-muted-foreground underline underline-offset-4"
            >
              Bu konunun ilerlemesini sıfırla
            </button>
          )}
        </main>
        <ConfirmDestructive
          open={sifirlaAcik}
          onOpenChange={setSifirlaAcik}
          title={`${topic.title} sıfırlansın mı?`}
          description="Bu konudaki bütün harflerin seviyesi baştan başlar."
          confirmLabel="Sıfırla"
          finalTitle="Emin misin?"
          finalDescription={bulutDurumu().uid
            ? "Sıfırlanan seviyeler geri getirilemez. Bu hesapla açık başka bir cihaz varsa oradaki ilerleme yeniden gelebilir."
            : "Sıfırlanan seviyeler geri getirilemez."}
          onConfirm={async () => {
            // Girişliyken önce hesaptaki kopya silinir: yoksa sıfırlanan konu bir sonraki eşitlemede
            // buluttan GERİ GELİRDİ. Silinemezse (internet yok) yerel de sıfırlanmaz. Yerel, hesaptaki
            // silmeyle AYNI pencerede sıfırlanır (arada süren eşitleme geri yazmasın).
            const r = await bulutKonuyuSil(NS, topic.id, () => resetTopicSrs(NS, topic.id));
            if (!r.ok) { toast.error("Hesaba ulaşılamadı: konu sıfırlanmadı. İnternet gelince yeniden deneyin."); return; }
            setSifirlaAcik(false);
          }}
        />
        {showSkip && (
          <SkipTest
            topic={topic}
            onClose={() => setShowSkip(false)}
            onPass={() => {
              setShowSkip(false);
              // Bölüm-kutlama efekti "konu tamamlandı" sanmasın diye görülen
              // bölüm sayacını dolu işaretle (çift kutlama olmaz).
              const scope = getActiveStudentScope() ?? "guest";
              try {
                localStorage.setItem(`elifba-secseen-${scope}-${topic.id}`, String(getSectionOrder(topic).length));
              } catch { /* ignore */ }
              setCelebrate({
                title: "🚀 Konu atlandı!",
                subtitle: "Bir sonraki konu açıldı — istersen geri gelip pekiştirebilirsin.",
              });
            }}
          />
        )}
        {celebrate && (
          <UnlockCelebration
            title={celebrate.title}
            subtitle={celebrate.subtitle}
            sound={celebrate.sound}
            kilitSesi={celebrate.kilitSesi}
            action={celebrate.action}
            onDone={() => setCelebrate(null)}
          />
        )}
      </div>
    );
  }

  // === TEST MODU ===
  const choose = async (opt: ContentItem) => {
    if (!q || picked) return;
    setPicked(opt.id);
    const correct = opt.id === q.target.id;
    const responseMs = questionStartRef.current ? Date.now() - questionStartRef.current : undefined;
    // KARIŞIKLIK ÖLÇÜMÜ: testte hangi şıkkı seçtiğini biliyoruz — en net sinyal.
    // Yanlış seçim o çiftin ısısını yükseltir; partner ORTADAYKEN doğru cevap
    // gerçek bir ayrımdır ve üst üste 3 olunca ısıyı düşürür.
    // Karışıklık da BECERİ anahtarıyla ölçülür — öğe id'siyle değil; beceri
    // bir harf hâliyse (`l2-13-med` gibi) confusables/telafi katmanı onu
    // tanır ve doğru hafıza dersini açabilir.
    if (correct) recordDiscrimination(skillOf(q.target), q.options.map((o) => skillOf(o)));
    else recordConfusionPick(skillOf(q.target), skillOf(opt));
    // İLERİ YOKLAMA: cevap yalnız yoklama sayacına işlenir, SRS'e DEĞİL.
    // Kilitli konunun harfini çocuk hiç görmemiş olabilir; −2 seviye yazmak
    // hiç öğrenmediği bir harfi cezalandırmak olurdu.
    const probeTopic = probeRef.current;
    if (probeTopic) {
      recordProbe(probeTopic, correct);
      probeRef.current = null;
      retryIdRef.current = null;
      retryUsedRef.current = false;
      await playFeedback(correct);
      turIlerle(correct, 900);
      return;
    }

    const bcTopic = backCheckRef.current;
    if (bcTopic) {
      // Bakım/ara-kontrol: cevabı O konuya işle (dürüst seviye). Atlanmış konuysa
      // ayrıca konu-düzeyi yoklama durumunu güncelle (deneme/zayıflık). Yabancı
      // harf hemen tekrar sorulmaz.
      await recordSrsAnswer(NS, bcTopic, skillOf(q.target), correct, { responseMs, optionCount: q.options.length });
      if (isTopicSkipped(bcTopic)) recordBackCheck(bcTopic, correct);
      retryIdRef.current = null;
      retryUsedRef.current = false;
    } else {
      // ⚠️ YANLIŞ cevap kimin hanesine yazılacak? Bir soru başka bir beceriyi
      // (ön koşulu) bildiğini varsayıyorsa ve o ön koşul L4 değilse, hata
      // ölçülen beceriye DEĞİL ön koşula yazılır — yoksa yanlış teşhis koyup
      // asıl bilinen şeyi boşuna cezalandırırdık (kullanıcı kararı, eşik L4).
      // Şu an `prereqSkill` kullanan konu yok; kural genel.
      const hedef = correct
        ? { topicId: topic.id, skillId: skillOf(q.target), prereqBlamed: false }
        : blameTarget(q.target, topic.id);
      await recordSrsAnswer(NS, hedef.topicId, hedef.skillId, correct, { responseMs, optionCount: q.options.length });
      // Yanlışsa aynı harf bir sonraki soruda tekrar sorulsun — ama yalnız
      // BİR kez. Tekrar da yanlışsa harf bırakılır; SRS zaten onu yakında
      // geri getirir, bu arada çocuk kolay/eski sorularla toparlanır.
      if (correct) {
        retryIdRef.current = null;
        retryUsedRef.current = false;
      } else if (!retryUsedRef.current) {
        retryIdRef.current = q.target.id;
      } else {
        retryIdRef.current = null;
        retryUsedRef.current = false;   // sonraki YENİ harf için hak yenilenir
      }
    }
    noteQuestion();   // denetim sayacı (20 soruda bir kontrol sorusu)
    await playFeedback(correct);
    // TELAFİ: başta/ortada/sonda hâlinde ısrarlı hata → hafıza yöntemi açılır.
    // Politika remedial.ts'te (her yanlışta değil; soğuma + seans tavanı).
    if (!correct) {
      const r = considerRemedy(q.target.id, opt.id);
      if (r) setTimeout(() => showRemedy(r), 1200);
    }
    turIlerle(correct, correct ? 900 : 2000);
  };

  return (
    <div className="min-h-screen bg-background">
      <RouteHead
        title={konuMetni(topic).baslik}
        description={konuMetni(topic).aciklama}
        path={`/konu/${subjectId}/${topicId}`}
      />
      <main className="container mx-auto max-w-xl px-4 pb-24">
        {/*
          Duolingo düzeni: en üstte yalnız çıkış + tur çubuğu. Eski başlık
          (geri + "sıfırla") ve "← Konuya dön" bağlantısı ÜÇ ayrı çıkış yolu
          demekti; sıfırlama da bir testin ortasında durmamalı (yanlışlıkla
          basılınca bütün konunun seviyesi gidiyor — ve hiç onay sormuyordu).
          Sıfırlama konu sayfasının en altına, iki adımlı onayla taşındı.
        */}
        <TurCubugu
          soru={tur.soru}
          toplam={TUR_SORU}
          dogru={tur.dogru}
          onKapat={() => { setMode("browse"); setQ(null); setPicked(null); }}
        />

        <div className="mb-5 grid grid-cols-5 gap-1.5">
          {[1, 2, 3, 4, 5].map((l) => (
            <div key={l} className={cn(
              "rounded-xl p-1.5 text-center border-2",
              l === 1 && "bg-info/10 border-info/40",
              l === 2 && "bg-warning/10 border-warning/40",
              l === 3 && "bg-secondary/40 border-secondary",
              l === 4 && "bg-success/10 border-success/40",
              l === 5 && "bg-gold/10 border-gold/50",
            )}>
              {/* 5 yıldız 5 sütuna sığmalı: dar telefonda 10px emoji taşıyor */}
              <div className="text-[8px] leading-none tracking-tighter">{"⭐".repeat(l)}</div>
              <div className="text-xs font-extrabold text-foreground mt-0.5">{levelCount[l as Level]}</div>
            </div>
          ))}
        </div>

        {denetim && (
          <div className="mb-4">
            <AuditCard
              question={denetim}
              onDone={(dogru) => {
                recordAudit(dogru);
                const t = turIsle(turRef.current, dogru);
                turRef.current = t;
                setTur(t);
                if (turBitti(t)) setTurSonu(t);
                setDenetim(null);
              }}
            />
          </div>
        )}
        {!denetim && q && (
          <>
            <div className="relative mb-6 flex flex-col items-center pt-2 text-center animate-fade-in" key={q.target.id}>
              <p className="mb-4 text-xl font-extrabold text-foreground">Duyduğun harf hangisi?</p>
              <LevelBadge itemId={skillOf(q.target)} topicId={topic.id} className="absolute right-2 top-2" />
              <button
                onClick={() => playItem(q.target)}
                className="tus tus-gok tus-kalin grid h-24 w-24 place-items-center rounded-3xl"
                aria-label="Tekrar dinle"
              >
                <Volume2 className="h-11 w-11" strokeWidth={2.5} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {q.options.map((opt) => {
                const isCorrect = !!picked && opt.id === q.target.id;
                const isWrong = picked === opt.id && opt.id !== q.target.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => choose(opt)}
                    className={cn(
                      "tus relative aspect-square rounded-3xl flex flex-col items-center justify-center gap-1 p-3",
                      !isCorrect && !isWrong && "tus-beyaz",
                      // Seçilmeyen şıklar cevaptan sonra geri çekilir: göz doğruya gider.
                      picked && !isCorrect && !isWrong && "opacity-50",
                      isCorrect && "tus-dogru animate-pop",
                      isWrong && "tus-yanlis animate-shake",
                    )}
                  >
                    {/* KÜÇÜK kutlama: doğru şıktan yayılan tek halka (konfeti değil). */}
                    {isCorrect && picked === opt.id && (
                      <span aria-hidden className="pointer-events-none absolute -inset-1 rounded-[1.75rem] border-4 border-success animate-halka" />
                    )}
                    <LevelBadge itemId={skillOf(opt)} topicId={topic.id} className="absolute right-1.5 top-1.5" />
                    {/* Aynı gerekçe: soru şıklarında da mürekkep ORTALANIR,
                        yoksa esre kutunun alt kenarına yapışıyor. */}
                    <EmojiView value={opt.emoji} className={cn(
                      "text-5xl",
                      (isCorrect || isWrong) ? "text-white" : "text-emerald-800",
                    )} />
                    {isCorrect && (
                      <span className="text-sm font-extrabold text-white animate-fade-in">
                        {opt.translit || opt.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Mim'in tepkisi — doğruda kutlar, yanlışta şefkatle teşvik eder.
                Sabit yükseklik: cevap gelince ekran zıplamaz. */}
            <div className="mt-3 flex h-24 items-center justify-center">
              {picked && (
                picked === q.target.id ? (
                  <BuddyWithBubble pose="celebrate" size={72} buddyClassName="animate-buddy-hop" say={PRAISE[phraseIdx(q.target.id, PRAISE.length)]} />
                ) : (
                  <BuddyWithBubble pose="think" size={72} say={COMFORT[phraseIdx(q.target.id, COMFORT.length)]} />
                )
              )}
            </div>
          </>
        )}
      </main>
      {turSonu && !seriGoster && (
        <DersTamam
          tur={turSonu}
          onDevam={() => {
            if (seriEkraniBekliyor()) { seriEkraniGosterildi(); setSeriGoster(true); return; }
            turuBaslat();
          }}
          onKonuyaDon={() => { turuBaslat(); setMode("browse"); }}
        />
      )}
      {seriGoster && (
        <SeriEkrani onDevam={() => { setSeriGoster(false); turuBaslat(); }} />
      )}
      {celebrate && (
        <UnlockCelebration
            title={celebrate.title}
            subtitle={celebrate.subtitle}
            sound={celebrate.sound}
            kilitSesi={celebrate.kilitSesi}
            action={celebrate.action}
            onDone={() => setCelebrate(null)}
          />
      )}
    </div>
  );
};

/**
 * ⚠️ GRADYAN YOK (eskiden `from-info to-primary` gibi iki renkli gradyanlar):
 * üç ayrı gradyan yan yana "hazır şablon" görüntüsü veriyordu. Artık düz
 * renkli dokunsal tuş (`.tus`, index.css) — renk tuşun kimliği.
 */
function PracticeCard({ to, onClick, icon, label, renk }: { to: string; onClick?: () => void; icon: React.ReactNode; label: string; renk: string }) {
  const cls = `tus ${renk} flex flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-4`;
  if (onClick) return <button onClick={onClick} className={cls}>{icon}<span className="text-sm font-extrabold">{label}</span></button>;
  return <Link to={to} className={cls}>{icon}<span className="text-sm font-extrabold">{label}</span></Link>;
}

// Hafıza yöntemi ÖNİZLEMELERİ — konu sayfasından hiç çıkmadan gerçek içerik
// görünsün diye (yalnız ayrı sayfaya link değil). Diyanet/veli konuya girip
// çıksa bile yöntemin var olduğunu, çalıştığını görür.
function YazilisHafizaPreview() {
  const cim = TAIL_RULES[0];
  return (
    <div className="mb-4 overflow-hidden rounded-2xl border-2 border-warning/40 bg-card shadow-card">
      <div className="flex items-center gap-2 bg-warning px-4 py-2.5 text-[hsl(35_70%_16%)]">
        <Brain className="h-5 w-5 shrink-0" />
        <span className="text-sm font-extrabold">Hafıza Yöntemi — ezberleme, kuralı öğren</span>
      </div>
      <div className="grid grid-cols-4 gap-2 p-3">
        {/* 1) Değişmeyen harf örneği */}
        <div className="flex flex-col items-center gap-1 rounded-xl bg-success/10 p-2 text-center">
          <span className="font-arabic text-2xl leading-[1.6] text-emerald-900" dir="rtl">{STABLE_GROUP.letters[1].iso}</span>
          <span className="text-[9px] font-extrabold leading-tight text-success">6 harf hep aynı</span>
        </div>
        {/* 2) Kuyruk silme örneği */}
        <div className="flex flex-col items-center gap-1 rounded-xl bg-primary/10 p-2 text-center">
          <span className="flex items-center gap-1 font-arabic text-xl leading-[1.6] text-emerald-900" dir="rtl">
            {cim.iso}<span className="text-[10px]" aria-hidden>✂️</span>{cim.init}
          </span>
          <span className="text-[9px] font-extrabold leading-tight text-primary">kuyruk sil</span>
        </div>
        {/* 3) Nokta yöntemi örneği */}
        <div className="flex flex-col items-center gap-1 rounded-xl bg-warning/10 p-2 text-center">
          <span className="font-arabic text-xl leading-[1.6] text-emerald-900" dir="rtl">ب ت ث</span>
          <span className="text-[9px] font-extrabold leading-tight text-warning">nokta = fark</span>
        </div>
        {/* 4) Çizgi yöntemi — Elif ile Lem. Noktası olmayan tek karışan ikili;
            konuya girişte görünsün ki çocuk "bunların noktası yok, nasıl
            ayıracağım?" sorusunun cevabının burada olduğunu bilsin.
            Ayrım harfin KENDİSİNDE değil KOMŞUSUNDA. "اب" içinde Elif soluna
            bağlanmaz (arada boşluk), "لب" içinde Lem bağlanır (yapışık) —
            aynı dikey çizgi, farklı komşu. Ekstra birleştirici koyma, font
            şekillendirmesi zaten doğrusunu üretir. */}
        <div className="flex flex-col items-center gap-1 rounded-xl bg-info/10 p-2 text-center">
          <span className="font-arabic text-xl leading-[1.6] text-emerald-900" dir="rtl">اب · لب</span>
          <span className="text-[9px] font-extrabold leading-tight text-info">soluna bak</span>
        </div>
      </div>
      <Link
        to="/yazilis-hafiza"
        className="flex items-center justify-center gap-1.5 border-t border-border/60 bg-muted/40 py-2 text-xs font-extrabold text-primary"
      >
        Animasyonlu tam anlatımı gör →
      </Link>
    </div>
  );
}

function HarekeHafizaPreview() {
  return (
    <div className="mb-4 overflow-hidden rounded-2xl border-2 border-info/40 bg-card shadow-card">
      <div className="flex items-center gap-2 bg-info px-4 py-2.5 text-white">
        <Brain className="h-5 w-5 shrink-0" />
        <span className="text-sm font-extrabold">Hafıza Yöntemi — adı ipucu veriyor</span>
      </div>
      <div className="grid grid-cols-3 gap-2 p-3">
        {HAREKE_MNEMONICS.map((m) => (
          <div key={m.id} className="flex flex-col items-center gap-1 rounded-xl bg-info/10 p-2 text-center">
            <span className="font-arabic text-2xl leading-none text-primary">{m.onLetter}</span>
            <span className="text-[10px] font-extrabold leading-tight text-foreground">{m.name}</span>
            <span className="text-[9px] font-bold leading-tight text-info">{m.position}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Topic;
