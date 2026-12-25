import { currentGameTitle } from "./gameCopy";
import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { useOyunOturumu } from "@/lib/oyunOturumu";
import { ipucu } from "@/lib/klavye";
import { rampa, zorlukAyari, carpmaHakki } from "@/lib/zorluk";
import { getAge } from "@/lib/age";
import { PageHeader } from "@/components/PageHeader";
import { useTamEkranYasami } from "@/hooks/useTamEkranYasami";
import { playFeedback } from "@/lib/audio";
import { gamePool, oyunYazisi } from "./_shared";
import { vurulanHavuz } from "./_kutsalSoru";
import { useAskLayer } from "./_askUI";
import { useRemedyOnGameOver } from "@/lib/remedial";
import { enqueueRetryItem, pickNextGameItem, recordGameAnswer, showHintFor } from "@/lib/gameProgress";
import { useGameMode } from "@/lib/gameMode";
import type { ContentItem } from "@/data/types";
import { cn } from "@/lib/utils";
import { hareketKatsayisi, nefesSaydamligi, useSarsinti } from "@/lib/gameFeel";
import { Heart, Volume2, Eye } from "lucide-react";
import { sfx, titre } from "@/lib/juice";
import { useOyunSonu } from "@/lib/oyunSonucu";
import { OyunSonuKarti } from "@/components/OyunSonuKarti";
import { EmojiView } from "@/components/EmojiView";
import { useBolumKutlama } from "./_bolumKutlama";
import { uzayArkaPlanKur } from "./_uzayArkaPlan";
import { AltinYildiz, DostUzayli, SevimliMeteor, UzayGemisi } from "./_uzayCizim";
import { FLASH_CUE_MS } from "@/lib/askMode";
import {
  TICK_MS, METEOR_UYARI_MS, GEMI_UST, GEMI_R, METEOR_PX, MERMI_PX, CARPISMA_PAYI_PX,
  bosSeritSec, carpismaSonucu, celdiriciSeridiSec, hedefSeridiSec, meteorCarparMi, meteorDogusY,
  atesAdimi, atesIstegiEkle, dokunusAtesMi, DOKUNUS_KAYMA_PX,
  meteorDusus, secenekKimlikleri, soruAcikMi, vurusBandinda, yanlisSayilirMi,
  type YasakSutun,
} from "./_uzayKural";

/**
 * 🚀 Uzay Savaşı — "Ateşli keşif" (26 Kasım 2026, kullanıcının seçtiği yön A; İLK OYNANABİLİR SÜRÜM).
 *
 * · Gemi alanın alt kısmında parmakla SERBEST sürülür (göreli sürükleme; PC'de oklar/WASD).
 * · Ekrana KISA dokunuş (PC'de Boşluk) yumuşak bir enerji topu attırır; kendiliğinden ateş YOK (veli: sürekli
 *   ateş eden çocuk düşünmeden doğruyu vurur). Sürükleme yalnız gemiyi sürer. Hiçbir şey ölmez, patlamaz.
 * · Doğru karta İLK isabet = cevap: kart altın bir YILDIZA döner, gemi yıldızı toplar → puan.
 *   Yanlış karta isabet: kart yalnız sallanır ve soluklaşır (ceza sesi yok, can gitmez).
 * · Can yalnız ÇARPMAYLA gider (kart ya da meteor), birer birer, ardından kısa koruma.
 * · Ara sıra meteor yağmuru (kaçılır) ve güç kapsülleri (🛡️ kalkan, 🧲 mıknatıs, ✨ üçlü atış).
 * · Bölüm sonunda dost uzaylı gemisi gelir; ondan inen paketlerden sorulanı vurup yıldızı ona ulaştırınca
 *   bölüm biter, sonraki bölüm biraz hızlanır.
 *
 * Soru/SRS/tempo/kayıt hattı ESKİ oyundan aynen korunur (`nextRound`, `loseLifeAndRenew`, `recordGameAnswer`
 * meta'sı, `cevapJetonu`, `useOyunSonu`, telafi).
 */

// ------------------------------------------------------------------ ölçüler
/**
 * ⚠️ KUTU PİKSEL, ÇARPIŞMA PİKSELE ÇEVRİLEREK — konum yüzde tutulur (alan büyüyüp küçülünce oyun aynı kalır),
 * çarpışma ise ÖLÇÜLEN alanla (`alanOlcu` + ResizeObserver) piksele çevrilip yapılır. Eskiden yüzde ile piksel
 * sabit katsayıyla bağlanıyordu ve yazılı hapın iki yanında "görünen ama vurulmayan" şerit kalıyordu.
 */
const KART_PX = 72;                     // klasik kapsülün çapı
const YAZILI_EN_PX = 136;               // yazılı hap
const YAZILI_BOY_PX = 54;
const GEMI_PX = 64;                     // gemi genişliği (yükseklik ≈ 1.1×)
// GEMI_R, METEOR_PX, MERMI_PX, GEMI_UST: `_uzayKural.ts` (bekçi aynı geometriyi ölçer).
const YILDIZ_PX = 40;
const KAPSUL_PX = 50;
/** Parmak gemiye değerse gemi parmağın bu kadar ÜSTÜNE süzülür (görünsün). */
const PARMAK_PAYI_PX = 72;

// ------------------------------------------------------------------ hız ve sıklık
// ⚠️ TABAN hız — gerçek hız RAMPA (doğru sayısı) ve bölüm çarpanıyla bulunur.
const KART_DUSUS = 0.3;                 // %/tick
const PAKET_CARPAN = 0.7;               // paketler daha yavaş iner
const MERMI_HIZ = 2.4;                  // %/tick (yukarı)
const UCLU_YAN = 0.5;                   // üçlü atışta yan topların yatay hızı (%/tick)
const KLAVYE_HIZ = 1.6;                 // %/tick
const MAX_KART = 5;
const ROUND_SIZE = 4;

const KORUMA_MS = 1600;                 // çarpmadan sonra koruma (nefes alan saydamlık)

// Meteor yağmuru
const METEOR_ILK_MS = 18000;
const METEOR_ARA_MS: [number, number] = [22000, 32000];
const METEOR_SURE_MS = 5000;
const METEOR_DOGUM_MS = 900;            // yağmur sırasında iki meteor arası (hızla kısalır, tabanı 600)
const MAX_METEOR = 6;

// Güçler
type GucTuru = "kalkan" | "miknatis" | "uclu";
const GUC_TURLERI: GucTuru[] = ["kalkan", "miknatis", "uclu"];
const GUC_SURE_MS: Record<GucTuru, number> = { kalkan: 12000, miknatis: 10000, uclu: 8000 };
const GUC_EMOJI: Record<GucTuru, string> = { kalkan: "🛡️", miknatis: "🧲", uclu: "✨" };
const GUC_RENK: Record<GucTuru, string> = { kalkan: "#38bdf8", miknatis: "#f472b6", uclu: "#fde047" };
const KAPSUL_ILK_MS = 12000;
const KAPSUL_ARA_MS: [number, number] = [18000, 26000];

// Bölüm
const BOLUM_DOGRU = 8;                  // dost gemi bu kadar doğrudan sonra gelir
const BOSS_YILDIZ = 3;                  // bölümü bitirmek için ona ulaştırılan yıldız
const BOSS_Y = 15;
const BOSS_GIRIS_MS = 1600;
const BOSS_CIKIS_MS = 1200;
/** Dost geminin yarı genişliği (px): çizim `min(62%, 260px)` genişliğinde, en/boy 200/120. */
const bossYariEnPx = (w: number) => Math.min(w * 0.31, 130);
const bossYariBoyPx = (w: number) => bossYariEnPx(w) * 0.6;
/** Gövdenin (uçan daire) alt kenarı, merkezden aşağı (px) — SVG'de 104/120. */
const bossAltPx = (w: number) => bossYariBoyPx(w) * 2 * (104 / 120 - 0.5);

/** Bölüm sonunda meteorlar bir anda silinmez, bu sürede söner. */
const METEOR_SONME_MS = 600;

const MAX_MERMI = 40;
const MAX_YILDIZ = 8;

/** Kapsül renkleri — öğenin kimliğinden (aynı kart hep aynı renk; hedefle ilgisi yok, ipucu olmaz). */
const KAPSUL_RENK = ["#22d3ee", "#f472b6", "#a78bfa", "#a3e635", "#fbbf24", "#60a5fa", "#fb923c"];
function kapsulRengi(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return KAPSUL_RENK[Math.abs(h) % KAPSUL_RENK.length];
}

interface Kart {
  uid: number; x: number; y: number; serit: number; item: ContentItem; isTarget: boolean;
  paket: boolean; ghost: boolean; gorundu: number | null;
}
interface Mermi { aktif: boolean; x: number; y: number; vx: number; yan: boolean }
interface Yildiz { aktif: boolean; x: number; y: number; t: number; uc: "dus" | "gemi" | "boss"; bossIcin: boolean; hiz: number }
interface Meteor { aktif: boolean; x: number; y: number; vy: number; uyari: number; ton: number; sonme: number }
interface Kapsul { aktif: boolean; x: number; y: number; t: number; tur: GucTuru }
/** `son`: dost gemi ekrandan TAM çıktı, kutlama bekleniyor (çıkış yarıda kesilmez). */
type BossFaz = "yok" | "giris" | "hazir" | "cikis" | "son";
interface Dunya {
  saat: number;
  gemi: { x: number; y: number; hx: number; hy: number; egim: number };
  mermiler: Mermi[];
  yildizlar: Yildiz[];
  meteorlar: Meteor[];
  kapsul: Kapsul;
  guc: Record<GucTuru, number>;      // bitiş saati (0 = yok)
  koruma: number;
  sonAtes: number;
  /** Sırada bekleyen atış isteği (dokunuş / Boşluk); tick `atesAdimi` ile tüketir. */
  atesKuyrugu: number;
  sonKart: number;
  meteorSonraki: number;
  meteorBitis: number;
  meteorSonDogum: number;
  kapsulSonraki: number;
  boss: { faz: BossFaz; x: number; y: number; t: number; dolu: number; verilen: number };
  bolum: number;
  bolumDogru: number;
}

function yeniDunya(): Dunya {
  return {
    saat: 0,
    gemi: { x: 50, y: 84, hx: 50, hy: 84, egim: 0 },
    mermiler: Array.from({ length: MAX_MERMI }, () => ({ aktif: false, x: 0, y: 0, vx: 0, yan: false })),
    yildizlar: Array.from({ length: MAX_YILDIZ }, () => ({ aktif: false, x: 0, y: 0, t: 0, uc: "dus" as const, bossIcin: false, hiz: 0 })),
    meteorlar: Array.from({ length: MAX_METEOR }, () => ({ aktif: false, x: 0, y: 0, vy: 0, uyari: 0, ton: 0, sonme: 0 })),
    kapsul: { aktif: false, x: 0, y: 0, t: 0, tur: "kalkan" },
    guc: { kalkan: 0, miknatis: 0, uclu: 0 },
    koruma: 0,
    sonAtes: -99999,
    atesKuyrugu: 0,
    sonKart: -99999,
    meteorSonraki: METEOR_ILK_MS,
    meteorBitis: 0,
    meteorSonDogum: 0,
    kapsulSonraki: KAPSUL_ILK_MS,
    boss: { faz: "yok", x: 50, y: -30, t: 0, dolu: 0, verilen: 0 },
    bolum: 1,
    bolumDogru: 0,
  };
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
let UID = 1;
let POP_UID = 1;

interface Pop { id: number; x: number; y: number; text: string }

const RunnerGame = () => {
  // Tam ekran düğmesi başlıkta (kullanıcı, 21 Aralık 2026: her oyunda isteyen tam ekran oynasın). Çıkınca kapanır.
  useTamEkranYasami();
  const oturum = useOyunOturumu();
  // Kararlı geri çağrılar (useCallback bağımlılığı olarak `oturum` nesnesi her render'da yenidir).
  const { jeton: oturumJeton, gecerli: oturumGecerli } = oturum;
  const ask = useAskLayer({ flashBoy: "min(4.2rem, 17vw)", sesliDestek: false });
  const askRef = useRef(ask); askRef.current = ask;
  const kutlama = useBolumKutlama();
  const kutlamaAcik = !!kutlama.katman;
  const kutlamaAcikRef = useRef(false); kutlamaAcikRef.current = kutlamaAcik;
  // Oyun alanının GERÇEK piksel ölçüsü — çarpışma bundan türer.
  const alanRef = useRef<HTMLDivElement | null>(null);
  const alanOlcu = useRef({ w: 380, h: 520 });
  const tuvalRef = useRef<HTMLCanvasElement | null>(null);
  const [mode] = useGameMode();
  const isSuper = mode === "super";
  // Arka arkaya toplanan yıldız — juice sesi her seferinde tizleşir.
  const vurusSeri = useRef(0);
  const [kartlar, setKartlar] = useState<Kart[]>([]);
  const [target, setTarget] = useState<ContentItem | null>(null);
  const [roundItems, setRoundItems] = useState<ContentItem[]>([]);
  const [score, setScore] = useState(0);
  // ⚠️ SARSINTI OYUN ALANINA, SAYFAYA DEĞİL (gameFeel.ts).
  const { sinif: sarsSinif, sars } = useSarsinti();
  const [combo, setCombo] = useState(0);
  // ⚠️ RAMPA SKORA DEĞİL DOĞRU SAYISINA bağlanır.
  const [dogru, setDogru] = useState(0);
  const [bolum, setBolum] = useState(1);
  const [bolumDogru, setBolumDogru] = useState(0);
  const [bossDolu, setBossDolu] = useState(0);
  const zorluk = useRef(zorlukAyari());
  const [lives, setLives] = useState(() => carpmaHakki(getAge(), zorluk.current.can));
  const [gameOver, setGameOver] = useState(false);
  // `cikistaYaz`: oyun bitmeden çıkılırsa (geri tuşu) kazanılan puan yine yazılır (Uçan Kuş gibi).
  const rapor = useOyunSonu("runner", gameOver, score, { birim: "puan", cikistaYaz: true });
  // Oyun bitince (öldü) bekleyen telafi açılır — oyunun ortasında asla.
  useRemedyOnGameOver(gameOver);
  const [paused, setPaused] = useState(true);
  const [pops, setPops] = useState<Pop[]>([]);

  const targetRef = useRef<ContentItem | null>(null); targetRef.current = target;
  const roundItemsRef = useRef<ContentItem[]>([]); roundItemsRef.current = roundItems;
  const pausedRef = useRef(true); pausedRef.current = paused;
  const gameOverRef = useRef(false); gameOverRef.current = gameOver;
  const livesRef = useRef(lives); livesRef.current = lives;
  const dogruRef = useRef(0); dogruRef.current = dogru;
  const kartRef = useRef<Kart[]>([]);
  const dunya = useRef<Dunya>(yeniDunya());
  const roundLockRef = useRef(false); // aynı el içinde çift tetiklemeyi önler
  const bekleyenBolum = useRef<number | null>(null); // kutlama kapanınca açılacak bölümün oturum jetonu
  /**
   * Sorunun BAŞLADIĞI an (oyun saati). ⚠️ Bundan önce gelen isabet ne doğru ne yanlış yazılır: çocuk soruyu
   * duymadan (görmeden) cevap vermiş sayılmaz. Şimşekte glif bakış işaretinden sonra belirir.
   */
  const soruBasladiRef = useRef<number | null>(null);
  /** Soru sesi ya da cevabın kelime kaydı çalıyor mu? O sırada `topla` efekti ertelenir (kayıt asla kısılmaz). */
  const kelimeCaliyorRef = useRef(0); // sayaç: üst üste binen çalmalar birbirini erken kapatmasın
  const toplaBekliyorRef = useRef(false);

  /**
   * ⚠️ KONUM HER KAREDE REACT'E YAZILMAZ — DOM'A YAZILIR (`performans.md`). Kartlar React listesidir ama
   * yalnız doğup silinince yeniden çizilir; mermi, yıldız, meteor, kapsül ve dost gemi SABİT HAVUZDUR
   * (bir kez çizilir, karede yalnız `transform`/`display` değişir).
   */
  const kartEl = useRef(new Map<number, HTMLElement>());
  const mermiEl = useRef<(HTMLDivElement | null)[]>([]);
  const yildizEl = useRef<(HTMLDivElement | null)[]>([]);
  const meteorEl = useRef<(HTMLDivElement | null)[]>([]);
  const kapsulEl = useRef<HTMLDivElement | null>(null);
  const gemiEl = useRef<HTMLDivElement | null>(null);
  const gemiIcEl = useRef<HTMLDivElement | null>(null);
  const kalkanEl = useRef<HTMLDivElement | null>(null);
  const miknatisEl = useRef<HTMLDivElement | null>(null);
  const bossEl = useRef<HTMLDivElement | null>(null);
  const bossIcEl = useRef<HTMLDivElement | null>(null);
  const gucCipEl = useRef<Partial<Record<GucTuru, HTMLDivElement | null>>>({});
  const parlaEl = useRef<HTMLDivElement | null>(null);

  const tuslar = useRef({ sol: false, sag: false, yukari: false, asagi: false });
  const surukle = useRef<{ id: number; sx: number; sy: number; gx: number; gy: number; kaldir: { x: number; y: number } | null } | null>(null);
  /** Ekrandaki HER parmağın basışı (ilk parmak sürerken ikincinin kısa dokunuşu da ateş eder): an, yer, en çok kayma. */
  const dokunuslar = useRef(new Map<number, { t: number; x: number; y: number; kayma: number }>());

  const kartlariYay = () => setKartlar(kartRef.current.slice());

  /** Ertelenen `topla` efekti: kelime kaydı bitince bir kez çalar. */
  const toplaCal = useCallback(() => {
    if (kelimeCaliyorRef.current > 0) { toplaBekliyorRef.current = true; return; }
    toplaBekliyorRef.current = false;
    sfx("topla", { seri: vurusSeri.current++ });
  }, []);
  /** Kelime kaydı (soru sesi / cevap sesi) çalarken `topla` beklesin. */
  const kelimeCal = useCallback(async (cal: () => Promise<void>, j: number) => {
    kelimeCaliyorRef.current += 1;
    try { await cal(); } finally {
      // "Tekrar" sayacı sıfırladıysa eski çalma yeni oyuna dokunmaz.
      if (oturumGecerli(j)) {
        kelimeCaliyorRef.current = Math.max(0, kelimeCaliyorRef.current - 1);
        if (kelimeCaliyorRef.current === 0 && toplaBekliyorRef.current) toplaCal();
      }
    }
  }, [oturumGecerli, toplaCal]);

  const nextRound = useCallback(async (silent = false) => {
    const pool = vurulanHavuz("runner", gamePool());
    if (pool.length === 0) return;
    const j = oturumJeton();
    // Hedefi SRS ile seç
    const tgt = pickNextGameItem(pool) || pool[0];
    // El nesneleri: hedef + çeldiriciler (yazılı modlarda şık sayısı düşer).
    const ask = askRef.current;
    const items = ask.secenekler(pool, tgt, ROUND_SIZE);
    setTarget(tgt);
    setRoundItems(items);
    targetRef.current = tgt;
    roundItemsRef.current = items;
    // ⚠️ YENİ HEDEF EKRANDA ZATEN DURAN BİR KART OLAMAZ: hedef YENİ doğar (yolda olan bir top, soruyu duymadan
    // ekrandaki kopyaya değip "doğru" yazdırıyordu). Ekranda kalan kartlar bu sorunun çeldiricisidir; hedefle
    // aynı kart ve (yazılı modda) aynı adı taşıyan kartlar söner (`ayriAdlar`: aynı ad iki şıkta olamaz).
    const kalan = ask.ayriAdlar([tgt, ...kartRef.current.filter((k) => !k.ghost).map((k) => k.item)], 999);
    const sahipli = new Set<ContentItem>([tgt]);
    for (const k of kartRef.current) {
      k.isTarget = false;
      if (k.ghost) continue;
      const es = kalan.find((it) => it.id === k.item.id && !sahipli.has(it));
      if (es && k.item.id !== tgt.id) { sahipli.add(es); continue; }
      if (ask.yaziliMi(k.item) || k.item.id === tgt.id) k.ghost = true;
    }
    setKartlar(kartRef.current.slice());
    // ⚠️ Kilit soru BAŞLARKEN açılır (önce değil): şimşekte glif bakış işaretinden sonra belirir.
    soruBasladiRef.current = dunya.current.saat + (ask.soruModu(tgt) === "flash" ? FLASH_CUE_MS : 0);
    roundLockRef.current = false;
    if (!silent) {
      await kelimeCal(() => ask.sor(tgt), j);
    }
  }, [oturumJeton, kelimeCal]);

  const addPop = (x: number, y: number, text: string) => {
    const p: Pop = { id: POP_UID++, x, y, text };
    setPops((prev) => [...prev, p]);
    oturum.zamanla(() => setPops((prev) => prev.filter((q) => q.id !== p.id)), 800);
  };

  // ⚠️ CAN KURALI (kullanıcı kararı, `oyun-ortak.md`): can yalnız ÇARPMAYLA gider (`canGider`), birer birer.
  // Yanlış karta isabet can götürmez; ceza sesi de çalmaz (`loseLifeAndRenew(false)`): kart sallanıp soluklaşır,
  // yeni soruya geçilir. `yenile=false`: meteor ya da çeldirici çarpması soruyu değiştirmez (SRS'e de yazılmaz).
  const loseLifeAndRenew = useCallback((canGider = true, yenile = true) => {
    const d = dunya.current;
    if (canGider) {
      // Çarpma her zaman fizikseldir (soru değişirken de): ses, sarsıntı, koruma, bir can.
      sfx("carp"); sars(); playFeedback(false);
      titre("orta");
      setCombo(0);
      d.koruma = d.saat + KORUMA_MS;
      const nl = livesRef.current - 1;
      livesRef.current = nl;
      setLives(nl);
      if (nl <= 0) { setGameOver(true); roundLockRef.current = true; return; }
    }
    if (!yenile || roundLockRef.current) return;
    roundLockRef.current = true;
    if (!canGider) { sfx("geriDon"); setCombo(0); }
    // Süper modda yanlış cevaplanan hedefi tekrar sor
    if (isSuper && targetRef.current) enqueueRetryItem(targetRef.current);
    oturum.zamanla(() => { void nextRound(); }, 400);
  }, [nextRound, isSuper, sars, oturum]);

  const startGame = useCallback(() => {
    if (!pausedRef.current || gameOverRef.current) return;
    pausedRef.current = false;
    setPaused(false);
    void nextRound();
  }, [nextRound]);

  /** Dost gemi gitti, kutlama kapandı: sonraki bölüm (biraz daha hızlı). */
  const yeniBolum = useCallback(() => {
    const d = dunya.current;
    d.bolum += 1;
    d.bolumDogru = 0;
    d.boss = { faz: "yok", x: 50, y: -30, t: 0, dolu: 0, verilen: 0 };
    d.meteorSonraki = d.saat + METEOR_ILK_MS * 0.6;
    setBolum(d.bolum); setBolumDogru(0); setBossDolu(0);
    // Soru, çocuk yeniden oynamaya başlayınca duyulur (kutlamanın arkasında sorulmaz).
    void nextRound();
  }, [nextRound]);

  useEffect(() => {
    if (kutlamaAcik || bekleyenBolum.current == null) return;
    const j = bekleyenBolum.current;
    bekleyenBolum.current = null;
    if (oturum.gecerli(j)) yeniBolum();
    // `oturum` nesnesi her render'da yenidir; efekt yalnız kutlama kapanınca çalışmalı.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kutlamaAcik]);

  // ------------------------------------------------------------------ ateş isteği (dokunuş / Boşluk)
  /** Bir atış ister: tick sıradan tüketir (`atesAdimi`). Oyun akmıyorsa (duraklama, kutlama, son) istek yok. */
  const atesIste = useCallback(() => {
    if (pausedRef.current || gameOverRef.current || kutlamaAcikRef.current) return;
    const d = dunya.current;
    d.atesKuyrugu = atesIstegiEkle(d.atesKuyrugu);
  }, []);

  // ------------------------------------------------------------------ klavye
  useEffect(() => {
    const yon = (code: string): keyof typeof tuslar.current | null => {
      if (code === "ArrowLeft" || code === "KeyA") return "sol";
      if (code === "ArrowRight" || code === "KeyD") return "sag";
      if (code === "ArrowUp" || code === "KeyW") return "yukari";
      if (code === "ArrowDown" || code === "KeyS") return "asagi";
      return null;
    };
    const down = (e: KeyboardEvent) => {
      const y = yon(e.code);
      if (y) { e.preventDefault(); tuslar.current[y] = true; }
      if (e.code === "Space") e.preventDefault();
      if ((y || e.code === "Space" || e.code === "Enter") && pausedRef.current) { startGame(); return; }
      // Boşluk = bir atış (basılı tutmak yağmur yapmaz: tekrar eden basış sayılmaz). Oyunu başlatan basış ateş değil.
      if (e.code === "Space" && !e.repeat) atesIste();
    };
    const up = (e: KeyboardEvent) => { const y = yon(e.code); if (y) tuslar.current[y] = false; };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [startGame, atesIste]);

  // ------------------------------------------------------------------ alan ölçüsü + arka plan
  useEffect(() => {
    const el = alanRef.current;
    if (!el) return;
    // ⚠️ İÇ KUTU: konumlar kenarlığın İÇİNDEKİ kutuya göredir (`absolute` çocuklar oraya yerleşir).
    // `getBoundingClientRect` kenarlığı da sayıyordu: gemi ve dost gemi kenarlık kadar dışarı taşıp kırpılıyordu.
    const olc = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (w > 0 && h > 0) alanOlcu.current = { w, h };
    };
    olc();
    const ro = new ResizeObserver(olc);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const c = tuvalRef.current;
    if (!c) return;
    return uzayArkaPlanKur(c, {
      hiz: () => {
        if (gameOverRef.current) return 0.4;
        if (pausedRef.current || kutlamaAcikRef.current) return 0.6;
        const b = dunya.current.boss.faz;
        return hizCarpani() * (b === "hazir" ? 0.8 : 1.15);
      },
    });
  }, []);

  // ------------------------------------------------------------------ yardımcılar (px ↔ %)
  const hizCarpani = () => rampa(dogruRef.current) * Math.min(1.35, 1 + 0.07 * (dunya.current.bolum - 1));
  /** İki nokta arası PİKSEL uzaklık bileşenleri (konumlar yüzde). */
  const fark = (ax: number, ay: number, bx: number, by: number) => {
    const { w, h } = alanOlcu.current;
    return { dx: (ax - bx) * w / 100, dy: (ay - by) * h / 100 };
  };
  /** Kartın yarı ölçüsü PİKSEL (görselle birebir). ⚠️ ŞIK BAŞINA: kutu içeriğe göre çizilir. */
  const kartYari = (item: ContentItem) => {
    const yazili = askRef.current.yaziliMi(item);
    return yazili ? { en: YAZILI_EN_PX / 2, boy: YAZILI_BOY_PX / 2, yazili } : { en: KART_PX / 2, boy: KART_PX / 2, yazili };
  };
  const yuzdeX = (px: number) => px / alanOlcu.current.w * 100;
  const yuzdeY = (px: number) => px / alanOlcu.current.h * 100;
  const gemiSinir = () => ({
    xMin: yuzdeX(GEMI_PX / 2 + 2), xMax: 100 - yuzdeX(GEMI_PX / 2 + 2),
    yMin: GEMI_UST, yMax: 100 - yuzdeY(GEMI_PX * 0.55 + 4),
  });
  const sinirla = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

  /** Dost geminin bekleme yüksekliği (yüzde): gövde alanın üst kenarından taşmaz (salınım dahil). */
  const bossTabanY = () => Math.max(BOSS_Y, yuzdeY(bossYariBoyPx(alanOlcu.current.w) + 4) + 1.2);

  /** Bu sorunun şıkları (SRS'e giden `shownIds`): ekranda görünen, soluk olmayan TEKİL kartlar; tur şık sayısıyla sınırlı. */
  const sikKimlikleri = (tg: ContentItem, secilenId?: string) => secenekKimlikleri(
    kartRef.current.filter((x) => !x.ghost && x.gorundu != null).map((x) => x.item.id),
    tg.id, roundItemsRef.current.map((i) => i.id), roundItemsRef.current.length, secilenId,
  );

  /** Bölüm biter: dost gemi çıkar; kalan kartlar soluklaşır, meteorlar SÖNER (bir anda silinmez). */
  const bolumBitti = () => {
    const d = dunya.current;
    d.boss.faz = "cikis"; d.boss.t = 0;
    for (const k of kartRef.current) { k.ghost = true; k.isTarget = false; }
    kartlariYay();
    for (const mt of d.meteorlar) if (mt.aktif && mt.sonme <= 0) mt.sonme = METEOR_SONME_MS;
    d.meteorBitis = 0;
  };

  /** Bir yıldız dost gemiye ulaştı (yuva dolar). */
  const bossaTeslim = () => {
    const d = dunya.current;
    const boss = d.boss;
    boss.dolu += 1;
    setBossDolu(boss.dolu);
    sfx("hizlan");
    addPop(boss.x, boss.y + 8, "+5");
    const a = hareketKatsayisi();
    bossIcEl.current?.animate?.([
      { transform: "scale(1)" }, { transform: `scale(${1 + 0.08 * a}, ${1 - 0.06 * a})` }, { transform: "scale(1)" },
    ], { duration: 360, easing: "ease-out" });
    if (boss.dolu >= BOSS_YILDIZ && boss.faz === "hazir") bolumBitti();
  };

  /**
   * Yıldız doğar. ⚠️ PUAN DOĞDUĞU ANDA YAZILIR (havada kalan yıldız kaybolmaz); toplama yalnız görsel ve ses
   * ödülüdür. `hemenGemiye`: gemi kartı yakaladı, yıldız düşmeden gemiye uçar.
   */
  const yildizAt = (x: number, y: number, bossIcin: boolean, hemenGemiye = false) => {
    setScore((v) => v + (bossIcin ? 5 : 3));
    const s = dunya.current.yildizlar.find((q) => !q.aktif);
    if (!s) {
      // Havuz doluysa (çok nadir) dost gemi turu takılmasın: yıldız teslim edilmiş sayılır.
      if (bossIcin) bossaTeslim();
      return;
    }
    s.aktif = true; s.x = x; s.y = y; s.t = 0; s.bossIcin = bossIcin;
    s.uc = hemenGemiye ? "gemi" : "dus"; s.hiz = hemenGemiye ? 6 : 0;
  };

  const parilti = (x: number, y: number) => {
    const el = parlaEl.current;
    if (!el) return;
    const { w, h } = alanOlcu.current;
    el.style.transform = `translate3d(${x * w / 100}px, ${y * h / 100}px, 0) translate(-50%, -50%)`;
    const ic = el.firstElementChild as HTMLElement | null;
    // Azaltılmış harekette büyüme kısılır (sıfırlanmaz).
    const a = hareketKatsayisi();
    ic?.animate?.([
      { opacity: 0.95, transform: `scale(${(1 - 0.6 * a).toFixed(2)})` },
      { opacity: 0, transform: `scale(${(1 + 0.8 * a).toFixed(2)})` },
    ], { duration: 420, easing: "ease-out" });
  };

  /** Kart sallanır (yanlış karta isabet; ceza sesi yok). */
  const sallat = (k: Kart) => {
    const el = kartEl.current.get(k.uid);
    const ic = el?.firstElementChild as HTMLElement | null | undefined;
    const a = 12 * hareketKatsayisi();
    ic?.animate?.([
      { transform: "rotate(0deg)" }, { transform: `rotate(${-a}deg)` }, { transform: `rotate(${a}deg)` },
      { transform: `rotate(${-a / 2}deg)` }, { transform: "rotate(0deg)" },
    ], { duration: 420, easing: "ease-out" });
  };

  /**
   * ✅ DOĞRU CEVAP — topla vurmak da gemiyle yakalamak da aynı yoldan geçer. Kart altın yıldıza döner. Kartı
   * listeden çağıran çıkarır.
   */
  const dogruCevap = (k: Kart, yakalandi: boolean) => {
    const d = dunya.current;
    const boss = d.boss;
    const tg = targetRef.current;
    if (!tg) return;
    roundLockRef.current = true;
    // Ekrandaki kartlar bu sorunun ŞIKLARI: karışıklık ölçümü ve şık sayısı koruması buradan beslenir.
    recordGameAnswer(tg, true, { gameId: "runner", chosenId: tg.id, shownIds: sikKimlikleri(tg) });
    setDogru((v) => v + 1);
    setCombo((c) => c + 1);
    titre("basari");
    playFeedback(true);
    parilti(k.x, k.y);
    const bossTuru = boss.faz === "hazir";
    yildizAt(k.x, k.y, bossTuru, yakalandi);
    let sonPaket = false;
    if (bossTuru) {
      boss.verilen += 1;
      sonPaket = boss.verilen >= BOSS_YILDIZ;
    } else if (boss.faz === "yok") {
      d.bolumDogru += 1;
      setBolumDogru(d.bolumDogru);
      if (d.bolumDogru >= BOLUM_DOGRU) { boss.faz = "giris"; boss.t = 0; boss.x = 50; boss.y = -30; sfx("uyari"); }
    }
    // ⚠️ Yazılı modda kartın kaydı BİTMEDEN yeni soru gelmemeli. Son paketten sonra yeni soru,
    // bölüm kutlaması kapanınca sorulur (kutlamanın arkasında sorulan kelime duyulmuyordu).
    const cevapJetonu = oturum.jeton();
    void kelimeCal(() => askRef.current.cevapSesi(tg, true), cevapJetonu).then(() => {
      if (sonPaket) return;
      oturum.zamanla(() => { void nextRound(); }, 600, cevapJetonu);
    });
  };

  /**
   * Paketin doğduğu nokta: dost geminin gövdesinin ALTINDA, şeride en yakın ve öbür paketlerle üst üste binmeyen
   * yer (tarama). Yer yoksa `null` (biraz sonra yeniden denenir).
   */
  const paketDogusX = (serit: number, yari: { en: number; boy: number }, y: number, kenar: number): number | null => {
    const boss = dunya.current.boss;
    const govde = yuzdeX(bossYariEnPx(alanOlcu.current.w) * 0.75);
    const adaylar: number[] = [];
    for (let x = boss.x - govde; x <= boss.x + govde + 1e-6; x += 1) {
      if (x >= kenar && x <= 100 - kenar) adaylar.push(x);
    }
    adaylar.sort((a, b) => Math.abs(a - serit) - Math.abs(b - serit));
    const paketler = kartRef.current.filter((k) => k.paket);
    for (const x of adaylar) {
      const bos = paketler.every((p) => {
        const py = kartYari(p.item);
        const { dx, dy } = fark(x, y, p.x, p.y);
        return Math.abs(dx) >= yari.en + py.en + 4 || Math.abs(dy) >= yari.boy + py.boy + 4;
      });
      if (bos) return x;
    }
    return null;
  };

  // ------------------------------------------------------------------ kare adımı
  const step = () => {
    const d = dunya.current;
    d.saat += TICK_MS;
    const now = d.saat;
    const hiz = hizCarpani();
    const sinir = gemiSinir();
    const { w, h } = alanOlcu.current;
    const boss = d.boss;
    const soruAcik = soruAcikMi(now, soruBasladiRef.current);
    let listeDegisti = false;

    // --- gemi: klavye hedefi oynatır, gemi hedefe yumuşakça yetişir (ışınlanmaz).
    const t = tuslar.current;
    const kx = (t.sag ? 1 : 0) - (t.sol ? 1 : 0);
    const ky = (t.asagi ? 1 : 0) - (t.yukari ? 1 : 0);
    if (kx || ky) {
      d.gemi.hx += kx * KLAVYE_HIZ;
      d.gemi.hy += ky * KLAVYE_HIZ * (w / h);
    }
    d.gemi.hx = sinirla(d.gemi.hx, sinir.xMin, sinir.xMax);
    d.gemi.hy = sinirla(d.gemi.hy, sinir.yMin, sinir.yMax);
    const eskiX = d.gemi.x;
    d.gemi.x += (d.gemi.hx - d.gemi.x) * 0.5;
    d.gemi.y += (d.gemi.hy - d.gemi.y) * 0.5;
    d.gemi.egim += (sinirla((d.gemi.x - eskiX) * 9, -16, 16) - d.gemi.egim) * 0.3;
    const gx = d.gemi.x, gy = d.gemi.y;

    // --- ateş: YALNIZ dokunuşla / Boşlukla (sıradaki istek, `atesAdimi`). Kendiliğinden ateş YOK.
    // ⚠️ Dost gemi sahnedeyken ona doğru ateş edilmez: namlu yalnız bir paket geminin sütunundayken ateşler
    // (giriş, çıkış ve kutlama beklerken dokunuş top çıkarmaz; istek düşer).
    const atesSerbest = boss.faz === "yok" || (boss.faz === "hazir" && kartRef.current.some((k) =>
      k.paket && !k.ghost && vurusBandinda(fark(gx, 0, k.x, 0).dx, kartYari(k.item).en)));
    const ates = atesAdimi(d.atesKuyrugu, now, d.sonAtes, atesSerbest);
    d.atesKuyrugu = ates.kuyruk;
    if (ates.at) {
      d.sonAtes = now;
      const burun = gy - yuzdeY(GEMI_PX * 0.5);
      const at = (vx: number, yan: boolean) => {
        const m = d.mermiler.find((q) => !q.aktif);
        if (m) { m.aktif = true; m.x = gx; m.y = burun; m.vx = vx; m.yan = yan; }
      };
      at(0, false);
      if (d.guc.uclu > now) { at(-UCLU_YAN, true); at(UCLU_YAN, true); }
    }

    // --- kart doğumu
    const hedef = targetRef.current;
    const ri = roundItemsRef.current;
    const dogumAcik = boss.faz === "yok" || boss.faz === "hazir";
    if (hedef && ri.length > 0 && dogumAcik) {
      const canli = kartRef.current.filter((k) => !k.ghost);
      const hedefEkranda = canli.find((k) => k.isTarget);
      const paket = boss.faz === "hazir";
      const aralik = Math.max(900, Math.round((paket ? 3000 : 2500) / hiz));
      // ⚠️ SORULAN KART EKRANDA OLMAK ZORUNDA: hedef yoksa ilk fırsatta (yarım saniye arayla) gönderilir.
      const hedefGonder = !hedefEkranda && !roundLockRef.current && now - d.sonKart >= 500;
      // Çeldirici, hedef ekrandayken ya da sorular arasında (kilit) gelir: ekran boş kalmasın.
      const celdiriciGonder = (!!hedefEkranda || roundLockRef.current) && now - d.sonKart >= aralik &&
        canli.length < MAX_KART;
      if (hedefGonder || celdiriciGonder) {
        const item = hedefGonder ? hedef : (() => {
          // Yazılı modda ekrandaki bir kartla aynı adı taşıyan çeldirici gelmez (`ayriAdlar`).
          const temel = askRef.current.ayriAdlar(canli.map((k) => k.item), 999);
          const digerleri = ri.filter((p) => p.id !== hedef.id &&
            askRef.current.ayriAdlar([...temel, p], 999).length > temel.length);
          return digerleri.length > 0 ? digerleri[Math.floor(Math.random() * digerleri.length)] : null;
        })();
        if (item) {
          const yari = kartYari(item);
          const kenar = yuzdeX(yari.en + 4);
          let serit: number | null;
          if (hedefGonder) {
            // En boş şerit: ekrandaki kartlara VE düşen meteorlara en uzak.
            const meteorX = d.meteorlar.filter((q) => q.aktif && q.sonme <= 0).map((q) => q.x);
            serit = hedefSeridiSec([...canli.map((k) => k.serit), ...meteorX], kenar);
          } else {
            // ⚠️ HEDEFİN SÜTUNU BOŞ KALIR: gemi hedefi vurmak için onun sütununa girmek zorunda; oraya bir
            // çeldirici düşerse toplar önce çeldiriciye değer, çocuğun güvenli seçeneği kalmaz. Hedef
            // reddedilmez (en boş şerit), kısıt yalnız çeldiriciye serttir.
            const sutunYari = hedefEkranda ? yuzdeX(GEMI_PX / 2 + kartYari(hedefEkranda.item).en + yari.en * 0.2) : 0;
            const ustBant = canli.filter((k) => k.y < 30).map((k) => k.serit);
            serit = celdiriciSeridiSec(hedefEkranda?.serit ?? null, sutunYari, ustBant, yuzdeX(yari.en * 2 + 10), kenar);
          }
          // Paket dost geminin gövdesinin altından doğar; doğarken öbür paketlerle üst üste binmez.
          const y = paket ? boss.y + 6 : -yuzdeY(yari.boy + 2);
          const x = serit == null ? null : paket ? paketDogusX(serit, yari, y, kenar) : serit;
          if (serit != null && x != null) {
            kartRef.current.push({
              uid: UID++, x, y, serit, item, isTarget: item.id === hedef.id, paket, ghost: false,
              gorundu: null,
            });
            d.sonKart = now;
            listeDegisti = true;
          } else if (!hedefGonder) {
            d.sonKart = now - aralik / 2; // çeldirici zorunlu değil; biraz sonra yeniden dene
          }
        }
      }
    }

    // --- kartları indir + gemiye çarpma
    const kartlarSimdi = kartRef.current;
    const kalan: Kart[] = [];
    for (const k of kartlarSimdi) {
      const yari = kartYari(k.item);
      k.y += KART_DUSUS * hiz * (k.paket ? PAKET_CARPAN : 1);
      k.x += (k.serit - k.x) * (k.paket || k.ghost ? 0.08 : 1);
      if (k.gorundu == null && k.y - yuzdeY(yari.boy) >= 0) k.gorundu = now;
      if (!k.ghost && d.koruma <= now) {
        const { dx, dy } = fark(k.x, k.y, gx, gy);
        const carpti = yari.yazili
          ? Math.abs(dx) < GEMI_R + yari.en - CARPISMA_PAYI_PX && Math.abs(dy) < GEMI_R + yari.boy - CARPISMA_PAYI_PX
          : Math.hypot(dx, dy) < GEMI_R + yari.en - CARPISMA_PAYI_PX;
        if (carpti) {
          const sonuc = carpismaSonucu({
            hedef: k.isTarget, soruAcik: soruAcik && !!targetRef.current, kilit: roundLockRef.current, kalkan: d.guc.kalkan > now,
          });
          if (sonuc === "yakaladi") {
            // ✅ Gemi DOĞRU kartı yakaladı: doğru cevap; can gitmez, sarsıntı ve ceza tonu yok.
            dogruCevap(k, true);
            listeDegisti = true;
            continue;
          }
          if (sonuc === "zararsiz") {
            // Soru değişirken hedefe değmek: kart söner, kayıt yok, can gitmez.
            k.ghost = true; k.isTarget = false;
            listeDegisti = true;
          } else if (sonuc === "kalkan") {
            // 🛡️ Kalkan çarpmayı yutar: kart soluklaşıp kenara kayar, can gitmez, kayıt yok.
            d.guc.kalkan = 0;
            d.koruma = now + 700;
            sfx("tosla");
            k.ghost = true; k.isTarget = false;
            k.serit = sinirla(k.x + (dx >= 0 ? 12 : -12), 8, 92);
            listeDegisti = true;
          } else {
            // Çeldiriciye çarpma: bir can + koruma. Soru YENİLENMEZ, hedef tekrar kuyruğuna eklenmez, SRS'e yazılmaz.
            listeDegisti = true;
            loseLifeAndRenew(true, false);
            continue;
          }
        }
      }
      if (k.y - yuzdeY(yari.boy) > 100) { listeDegisti = true; continue; }
      kalan.push(k);
    }
    if (kalan.length !== kartlarSimdi.length) kartRef.current = kalan;

    // --- mermiler + isabet
    const bossGovdeEn = bossYariEnPx(w);
    const bossSinirY = boss.y + yuzdeY(bossAltPx(w) + MERMI_PX / 2 + 4);
    for (const m of d.mermiler) {
      if (!m.aktif) continue;
      m.y -= MERMI_HIZ;
      m.x += m.vx;
      if (m.y < -4 || m.x < -4 || m.x > 104) { m.aktif = false; continue; }
      // Dost gemiye ateş edilmez: toplar onun gövdesinin alt kenarına VARMADAN yumuşakça söner.
      if (boss.faz !== "yok" && m.y < bossSinirY && Math.abs(fark(m.x, 0, boss.x, 0).dx) < bossGovdeEn) {
        m.aktif = false; continue;
      }
      // ⚠️ Üçlü atışın YAN topları kartlara HİÇ değmez (yalnız görsel): cevabı yalnız orta top verir.
      if (m.yan) continue;
      // Hedefe öncelik — doğru kart yanlışların arkasında kalmasın.
      let vurulan: Kart | null = null;
      for (const k of kartRef.current) {
        if (k.ghost || k.gorundu == null) continue;
        const yari = kartYari(k.item);
        const { dx, dy } = fark(m.x, m.y, k.x, k.y);
        const degdi = yari.yazili
          ? Math.abs(dx) < yari.en + MERMI_PX / 2 && Math.abs(dy) < yari.boy + MERMI_PX / 2
          : Math.hypot(dx, dy) < yari.en + MERMI_PX / 2;
        if (degdi && (!vurulan || (k.isTarget && !vurulan.isTarget))) vurulan = k;
      }
      if (!vurulan) continue;
      m.aktif = false;
      const k = vurulan;
      if (k.isTarget) {
        // ✅ DOĞRU — cevap İLK isabettir (soru başladıysa ve kilit yoksa; yoksa top yalnız söner).
        if (targetRef.current && !roundLockRef.current && soruAcik) {
          dogruCevap(k, false);
          kartRef.current = kartRef.current.filter((x) => x !== k);
          listeDegisti = true;
        }
        continue;
      }
      // ❎ YANLIŞ KARTA İSABET — kart sallanır. Ceza sesi yok, can gitmez.
      sallat(k);
      const hedefKart = kartRef.current.find((x) => x.isTarget && !x.ghost);
      // ⚠️ Top çocuğun DOKUNUŞUYLA çıktı (bilerek atış): yanlış cevap sayılır (`yanlisSayilirMi`) — ancak soru
      // başlamışsa, kart ve hedef tepki payı kadar görünürse ve kilit yoksa. Değilse kart yalnız sallanır.
      if (targetRef.current && yanlisSayilirMi({
        saat: now, kartGorundu: k.gorundu, hedefGorundu: hedefKart?.gorundu ?? null,
        soruBasladi: soruBasladiRef.current, kilit: roundLockRef.current,
      })) {
        recordGameAnswer(targetRef.current, false, {
          gameId: "runner", chosenId: k.item.id, shownIds: sikKimlikleri(targetRef.current, k.item.id),
        });
        k.ghost = true;
        listeDegisti = true;
        loseLifeAndRenew(false);
      }
    }

    // --- yıldızlar: süzülür, gemiye çekilir (dost gemi turunda ona uçar). Puan doğuşta yazıldı.
    const miknatis = d.guc.miknatis > now;
    for (const s of d.yildizlar) {
      if (!s.aktif) continue;
      s.t += TICK_MS;
      if (s.uc === "dus") {
        s.y += 0.28;
        const { dx, dy } = fark(gx, gy, s.x, s.y);
        if (miknatis || Math.hypot(dx, dy) < 110 || s.y > 88 || s.t > 3200) s.uc = "gemi";
      }
      if (s.uc === "gemi" || s.uc === "boss") {
        const hx = s.uc === "gemi" ? gx : boss.x;
        const hy = s.uc === "gemi" ? gy : boss.y + 4;
        const { dx, dy } = fark(hx, hy, s.x, s.y);
        const uz = Math.hypot(dx, dy);
        s.hiz = Math.min(miknatis ? 22 : 16, s.hiz + (miknatis ? 1.6 : 0.9));
        if (uz < Math.max(26, s.hiz)) {
          if (s.uc === "gemi") {
            if (s.bossIcin && boss.faz !== "yok") { s.uc = "boss"; s.hiz = 4; s.x = gx; s.y = gy; continue; }
            s.aktif = false;
            // Toplama yalnız ödül: ses (kelime kaydı çalıyorsa ertelenir) ve "+3" izi.
            toplaCal();
            addPop(gx, gy - 8, "+3");
          } else {
            s.aktif = false;
            bossaTeslim();
          }
          continue;
        }
        s.x += (dx / uz) * s.hiz * 100 / w;
        s.y += (dy / uz) * s.hiz * 100 / h;
      }
    }

    // --- meteor yağmuru (dost gemi turunda yok)
    if (boss.faz === "yok") {
      if (d.meteorBitis === 0 && now >= d.meteorSonraki) {
        d.meteorBitis = now + METEOR_SURE_MS;
        d.meteorSonDogum = now - METEOR_DOGUM_MS;
        sfx("uyari");
      }
      if (d.meteorBitis > 0 && now < d.meteorBitis &&
        now - d.meteorSonDogum >= Math.max(600, METEOR_DOGUM_MS / Math.sqrt(hiz))) {
        const mt = d.meteorlar.find((q) => !q.aktif);
        if (mt) {
          // ⚠️ Meteor hedefin sütununa düşmez (soru sırasında hedefin yolu kapanmaz). Çeldiricilerin sütunu
          // SERBEST: kartlar meteorun üstünde çizilir, yüzü örtülmez (yasak olunca yağmur boş geçiyordu).
          // Tarama; yer yoksa bu meteor atlanır.
          const yasak: YasakSutun[] = [];
          for (const k of kartRef.current) {
            if (k.ghost || !k.isTarget) continue;
            const en = kartYari(k.item).en;
            yasak.push({ x: k.serit, yari: yuzdeX(GEMI_PX / 2 + en + METEOR_PX / 2) });
          }
          for (const q of d.meteorlar) if (q.aktif && q.y < 35) yasak.push({ x: q.x, yari: yuzdeX(METEOR_PX * 1.6) });
          const x = bosSeritSec(yasak, yuzdeX(METEOR_PX / 2 + 4));
          if (x != null) {
            mt.aktif = true; mt.x = x; mt.y = meteorDogusY(h); mt.sonme = 0;
            mt.vy = meteorDusus(hiz, h); mt.uyari = METEOR_UYARI_MS; mt.ton = Math.floor(Math.random() * 3);
          }
          d.meteorSonDogum = now;
        }
      }
      if (d.meteorBitis > 0 && now >= d.meteorBitis) {
        d.meteorBitis = 0;
        d.meteorSonraki = now + rnd(...METEOR_ARA_MS);
      }
    }
    for (const mt of d.meteorlar) {
      if (!mt.aktif) continue;
      // Bölüm sonu: meteor bir anda silinmez, süzülürken söner (çarpmaz).
      if (mt.sonme > 0) {
        mt.sonme -= TICK_MS;
        if (mt.uyari <= 0) mt.y += mt.vy;
        if (mt.sonme <= 0) mt.aktif = false;
        continue;
      }
      // ⚠️ ADALET SÜREYLE: önce üst kenarda iz belirir (METEOR_UYARI_MS), sonra kaya iner; düşüş hızı
      // kaya göründüğü andan gemiye değebileceği ana en az METEOR_TEPKI_MS sürecek biçimde tavanlıdır.
      if (mt.uyari > 0) { mt.uyari -= TICK_MS; continue; }
      mt.y += mt.vy;
      if (mt.y - yuzdeY(METEOR_PX / 2) > 100) { mt.aktif = false; continue; }
      if (d.koruma > now) continue;
      const { dx, dy } = fark(mt.x, mt.y, gx, gy);
      if (meteorCarparMi(dx, dy)) {
        mt.aktif = false;
        parilti(mt.x, mt.y);
        if (d.guc.kalkan > now) { d.guc.kalkan = 0; d.koruma = now + 700; sfx("tosla"); }
        else loseLifeAndRenew(true, false);
      }
    }

    // --- güç kapsülü
    const kp = d.kapsul;
    if (!kp.aktif && now >= d.kapsulSonraki && (boss.faz === "yok" || boss.faz === "hazir")) {
      kp.aktif = true; kp.t = 0;
      kp.tur = GUC_TURLERI[Math.floor(Math.random() * GUC_TURLERI.length)];
      // En boş şerit: kartlara VE düşen meteorlara en uzak.
      kp.x = hedefSeridiSec([
        ...kartRef.current.map((k) => k.serit),
        ...d.meteorlar.filter((q) => q.aktif).map((q) => q.x),
      ], yuzdeX(KAPSUL_PX / 2 + 6));
      kp.y = -yuzdeY(KAPSUL_PX / 2 + 2);
      const el = kapsulEl.current;
      if (el) for (const c of Array.from(el.querySelectorAll<HTMLElement>("[data-tur]"))) {
        c.style.display = c.dataset.tur === kp.tur ? "flex" : "none";
      }
    }
    if (kp.aktif) {
      kp.t += TICK_MS;
      kp.y += 0.26;
      const sx = kp.x + Math.sin(kp.t / 600) * 3;
      const { dx, dy } = fark(sx, kp.y, gx, gy);
      if (Math.hypot(dx, dy) < GEMI_R + KAPSUL_PX / 2) {
        kp.aktif = false;
        d.guc[kp.tur] = now + GUC_SURE_MS[kp.tur];
        sfx("guc");
        addPop(gx, gy - 10, GUC_EMOJI[kp.tur]);
        d.kapsulSonraki = now + rnd(...KAPSUL_ARA_MS);
      } else if (kp.y - yuzdeY(KAPSUL_PX / 2) > 100) {
        kp.aktif = false;
        d.kapsulSonraki = now + rnd(...KAPSUL_ARA_MS) * 0.6;
      }
    }

    // --- dost uzaylı gemisi
    if (boss.faz !== "yok" && boss.faz !== "son") {
      boss.t += TICK_MS;
      const tabanY = bossTabanY();
      if (boss.faz === "giris") {
        const u = Math.min(1, boss.t / BOSS_GIRIS_MS);
        boss.y = -30 + (tabanY + 30) * (1 - Math.pow(1 - u, 3));
        if (u >= 1) { boss.faz = "hazir"; boss.t = 0; }
      } else if (boss.faz === "hazir") {
        // Salınım, dost gemi ekrandan taşmayacak kadar.
        const yariEn = yuzdeX(bossGovdeEn);
        boss.x = 50 + Math.sin(boss.t / 1600) * Math.max(0, Math.min(20, 50 - yariEn - 1));
        boss.y = tabanY + Math.sin(boss.t / 700) * 1.2;
      } else if (boss.faz === "cikis") {
        const u = Math.min(1, boss.t / BOSS_CIKIS_MS);
        boss.y = tabanY - (tabanY + 35) * u * u;
        // ⚠️ Kutlama çıkış BİTİNCE açılır (eskiden yarıda açılıyor, dost gemi ekranın ortasında donup kayboluyordu).
        if (u >= 1) {
          boss.faz = "son";
          const j = oturum.jeton();
          oturum.zamanla(() => {
            bekleyenBolum.current = j;
            kutlama.kutla({ bolum: d.bolum });
          }, 250, j);
        }
      }
    }

    if (listeDegisti) kartlariYay();
  };

  // ------------------------------------------------------------------ çizim (yalnız DOM)
  const ciz = () => {
    const d = dunya.current;
    const { w, h } = alanOlcu.current;
    const now = d.saat;
    const tr = (x: number, y: number) => `translate3d(${(x * w / 100).toFixed(1)}px, ${(y * h / 100).toFixed(1)}px, 0) translate(-50%, -50%)`;
    const goster = (el: HTMLElement | null | undefined, acik: boolean) => {
      if (!el) return;
      const v = acik ? "" : "none";
      if (el.style.display !== v) el.style.display = v;
    };

    // gemi
    const g = gemiEl.current;
    if (g) {
      g.style.transform = tr(d.gemi.x, d.gemi.y);
      const korumaKalan = (d.koruma - now) / 1000;
      g.style.opacity = korumaKalan > 0 ? String(nefesSaydamligi(korumaKalan, KORUMA_MS / 1000)) : "1";
    }
    if (gemiIcEl.current) gemiIcEl.current.style.transform = `rotate(${d.gemi.egim.toFixed(1)}deg)`;
    const gucKalan = (tur: GucTuru) => (d.guc[tur] - now) / 1000;
    for (const [tur, el] of [["kalkan", kalkanEl.current], ["miknatis", miknatisEl.current]] as const) {
      const k = gucKalan(tur);
      goster(el, k > 0);
      if (el && k > 0) el.style.opacity = String(nefesSaydamligi(k));
    }
    for (const tur of GUC_TURLERI) {
      const el = gucCipEl.current[tur];
      const k = gucKalan(tur);
      goster(el, k > 0);
      if (el && k > 0) el.style.opacity = String(nefesSaydamligi(k));
    }

    // kartlar
    for (const k of kartRef.current) {
      const el = kartEl.current.get(k.uid);
      if (!el) continue;
      el.style.transform = tr(k.x, k.y);
      const op = k.ghost ? "0.35" : "1";
      if (el.style.opacity !== op) el.style.opacity = op;
    }
    // mermiler
    d.mermiler.forEach((m, i) => {
      const el = mermiEl.current[i];
      goster(el, m.aktif);
      if (el && m.aktif) el.style.transform = tr(m.x, m.y);
    });
    // yıldızlar
    d.yildizlar.forEach((s, i) => {
      const el = yildizEl.current[i];
      goster(el, s.aktif);
      if (el && s.aktif) el.style.transform = `${tr(s.x, s.y)} rotate(${(Math.sin(s.t / 260) * 14 * hareketKatsayisi()).toFixed(1)}deg)`;
    });
    // meteorlar
    d.meteorlar.forEach((mt, i) => {
      const el = meteorEl.current[i];
      goster(el, mt.aktif);
      if (!el || !mt.aktif) return;
      const iz = el.children[0] as HTMLElement | undefined;
      const kaya = el.children[1] as HTMLElement | undefined;
      // Bölüm sonunda söner (bir anda kaybolmaz).
      const op = mt.sonme > 0 ? (mt.sonme / METEOR_SONME_MS).toFixed(2) : "1";
      if (el.style.opacity !== op) el.style.opacity = op;
      if (mt.uyari > 0) {
        el.style.transform = tr(mt.x, yuzdeY(22));
        goster(iz, true); goster(kaya, false);
        // iz yumuşakça belirir (0 → 1), yanıp sönmez
        if (iz) iz.style.opacity = String(Math.min(1, 1 - mt.uyari / METEOR_UYARI_MS + 0.15));
      } else {
        el.style.transform = tr(mt.x, mt.y);
        goster(iz, false); goster(kaya, true);
      }
    });
    // kapsül
    const kp = d.kapsul;
    goster(kapsulEl.current, kp.aktif);
    if (kapsulEl.current && kp.aktif) kapsulEl.current.style.transform = tr(kp.x + Math.sin(kp.t / 600) * 3, kp.y);
    // dost gemi
    const bossGorunur = d.boss.faz !== "yok" && d.boss.faz !== "son";
    goster(bossEl.current, bossGorunur);
    if (bossEl.current && bossGorunur) bossEl.current.style.transform = tr(d.boss.x, d.boss.y);
  };

  const stepRef = useRef(step); stepRef.current = step;
  const cizRef = useRef(ciz); cizRef.current = ciz;

  // Ana döngü — requestAnimationFrame + sabit adım. Duraklama, kutlama ve oyun sonunda adım atılmaz,
  // çizim sürer (havuz "Tekrar"dan sonra da doğru gizlenir).
  useEffect(() => {
    let rafId = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      const dt = Math.min(200, now - last);
      last = now;
      const oynuyor = !pausedRef.current && !gameOverRef.current && !kutlamaAcikRef.current;
      if (oynuyor) {
        acc += dt;
        let guard = 0;
        while (acc >= TICK_MS && guard < 5) {
          stepRef.current();
          acc -= TICK_MS;
          guard++;
        }
        if (guard >= 5) acc = 0; // yavaş cihazda birikmiş adımlar çığ gibi büyümesin
      } else {
        acc = 0;
      }
      cizRef.current();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // ------------------------------------------------------------------ dokunma: göreli sürükleme
  const parmakIndi = (e: RPointerEvent<HTMLDivElement>) => {
    if (pausedRef.current || gameOverRef.current) return;
    const el = alanRef.current;
    if (!el) return;
    // Farede yalnız sol tuş: sağ tık ateş etmesin.
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    // Her parmağın basışı izlenir: kısa ve kaymadan kalkarsa ATEŞ (`dokunusAtesMi`), değilse sürüklemedir.
    dokunuslar.current.set(e.pointerId, { t: performance.now(), x: e.clientX, y: e.clientY, kayma: 0 });
    // ⚠️ İkinci parmak sürüklemeyi DEVRALMAZ: ilk parmağın kimliği izlenir (avuç ya da öbür el ekrana değince
    // gemi oraya sıçrıyordu). İkinci parmağın kısa dokunuşu yine ateş eder (yukarıda izlendi).
    if (surukle.current && surukle.current.id !== e.pointerId) return;
    try { el.setPointerCapture(e.pointerId); } catch { /* */ }
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left - el.clientLeft) / (el.clientWidth || r.width) * 100;
    const py = (e.clientY - r.top - el.clientTop) / (el.clientHeight || r.height) * 100;
    const d = dunya.current;
    // Yıldıza dokunmak onu gemiye çağırır.
    for (const s of d.yildizlar) {
      if (s.aktif && s.uc === "dus") {
        const { dx, dy } = fark(px, py, s.x, s.y);
        if (Math.hypot(dx, dy) < 44) s.uc = "gemi";
      }
    }
    // Parmak geminin üstüne değdiyse gemi parmağın biraz ÜSTÜNE süzülür (parmağın altında kaybolmasın) — ama
    // ancak SÜRÜKLEME başlayınca: gemiye kısa dokunuş ateştir, gemiyi yukarı zıplatmamalı (27 Kasım 2026).
    const { dx, dy } = fark(px, py, d.gemi.x, d.gemi.y);
    const kaldir = Math.hypot(dx, dy) < GEMI_PX * 0.9 ? { x: px, y: py - yuzdeY(PARMAK_PAYI_PX) } : null;
    surukle.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, gx: d.gemi.hx, gy: d.gemi.hy, kaldir };
  };
  const parmakKaydi = (e: RPointerEvent<HTMLDivElement>) => {
    const b = dokunuslar.current.get(e.pointerId);
    if (b) b.kayma = Math.max(b.kayma, Math.hypot(e.clientX - b.x, e.clientY - b.y));
    const s = surukle.current;
    if (!s || s.id !== e.pointerId) return;
    const d = dunya.current;
    if (s.kaldir) {
      // Kısa dokunuş eşiğini geçmeden gemi kıpırdamaz; geçince gemi parmağın üstüne alınır ve sürükleme oradan sürer.
      if (Math.hypot(e.clientX - s.sx, e.clientY - s.sy) < DOKUNUS_KAYMA_PX) return;
      s.gx = s.kaldir.x; s.gy = s.kaldir.y; s.kaldir = null;
    }
    d.gemi.hx = s.gx + yuzdeX(e.clientX - s.sx);
    d.gemi.hy = s.gy + yuzdeY(e.clientY - s.sy);
    // Sınıra dayanınca çapa da kayar: parmak geri dönünce gemi hemen tepki verir (ölü bölge kalmaz).
    const sinir = gemiSinir();
    const cx = sinirla(d.gemi.hx, sinir.xMin, sinir.xMax) - d.gemi.hx;
    const cy = sinirla(d.gemi.hy, sinir.yMin, sinir.yMax) - d.gemi.hy;
    if (cx) { s.gx += cx; d.gemi.hx += cx; }
    if (cy) { s.gy += cy; d.gemi.hy += cy; }
  };
  /** Parmak kalktı: kısa ve kaymadan kalktıysa bir atış (sürükleme ateş etmez). */
  const parmakKalkti = (e: RPointerEvent<HTMLDivElement>) => {
    const b = dokunuslar.current.get(e.pointerId);
    dokunuslar.current.delete(e.pointerId);
    if (b) {
      const kayma = Math.max(b.kayma, Math.hypot(e.clientX - b.x, e.clientY - b.y));
      if (dokunusAtesMi(performance.now() - b.t, kayma)) atesIste();
    }
    if (surukle.current?.id === e.pointerId) surukle.current = null;
  };
  /** Basış iptal edildi ya da yakalama kaybedildi: ATEŞ ETMEZ, yalnız izi siler. */
  const parmakKayboldu = (e: RPointerEvent<HTMLDivElement>) => {
    dokunuslar.current.delete(e.pointerId);
    if (surukle.current?.id === e.pointerId) surukle.current = null;
  };

  // ------------------------------------------------------------------ Tekrar: dünya baştan
  const reset = () => {
    oturum.yeniOturum();
    dunya.current = yeniDunya();
    kartRef.current = [];
    setKartlar([]); setTarget(null); setRoundItems([]);
    targetRef.current = null; roundItemsRef.current = [];
    zorluk.current = zorlukAyari();
    const can = carpmaHakki(getAge(), zorluk.current.can);
    setScore(0); setCombo(0); setDogru(0); setLives(can); livesRef.current = can;
    setBolum(1); setBolumDogru(0); setBossDolu(0);
    setGameOver(false); setPaused(true);
    pausedRef.current = true; gameOverRef.current = false;
    setPops([]); UID = 1; POP_UID = 1; vurusSeri.current = 0;
    tuslar.current = { sol: false, sag: false, yukari: false, asagi: false };
    surukle.current = null;
    dokunuslar.current.clear();
    bekleyenBolum.current = null;
    roundLockRef.current = false;
    soruBasladiRef.current = null;
    kelimeCaliyorRef.current = 0;
    toplaBekliyorRef.current = false;
  };

  // ------------------------------------------------------------------ test kancası (yalnız DEV)
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const w = window as unknown as { __uzay?: unknown };
    w.__uzay = {
      durum: () => {
        const d = dunya.current;
        return {
          saat: d.saat, bolum: d.bolum, bolumDogru: d.bolumDogru, boss: { ...d.boss },
          can: livesRef.current, duraklatildi: pausedRef.current, bitti: gameOverRef.current,
          gemi: { x: d.gemi.x, y: d.gemi.y }, alan: { ...alanOlcu.current },
          hedef: targetRef.current?.id ?? null,
          soruBasladi: soruBasladiRef.current, kilit: roundLockRef.current,
          kartlar: kartRef.current.map((k) => ({
            uid: k.uid, id: k.item.id, x: k.x, y: k.y, hedef: k.isTarget, soluk: k.ghost, paket: k.paket,
          })),
          atesKuyrugu: d.atesKuyrugu, sonAtes: d.sonAtes,
          mermi: d.mermiler.filter((m) => m.aktif).length,
          meteorlar: d.meteorlar.filter((m) => m.aktif).map((m) => ({ x: m.x, y: m.y, uyari: m.uyari > 0 })),
          yildizlar: d.yildizlar.filter((s) => s.aktif).map((s) => ({ x: s.x, y: s.y, uc: s.uc })),
          kapsul: d.kapsul.aktif ? { ...d.kapsul } : null,
          guc: Object.fromEntries(GUC_TURLERI.map((t) => [t, Math.max(0, d.guc[t] - d.saat)])),
          koruma: Math.max(0, d.koruma - d.saat),
        };
      },
      /** Geminin HEDEF konumunu verir (yüzde); gemi oraya yumuşakça gider. */
      gemiyeGit: (x: number, y: number) => { dunya.current.gemi.hx = x; dunya.current.gemi.hy = y; },
      /** Bir atış ister (kısa dokunuş / Boşluk ile aynı sıra). */
      ates: () => { const d = dunya.current; d.atesKuyrugu = atesIstegiEkle(d.atesKuyrugu); },
      /** Saati ileri sarar (meteor/kapsül/dost gemi zamanlamasını beklemeden denemek için). */
      zamanAtla: (ms: number) => {
        const d = dunya.current;
        d.meteorSonraki -= ms; d.kapsulSonraki -= ms;
      },
      bossCagir: () => {
        const d = dunya.current;
        d.bolumDogru = BOLUM_DOGRU; setBolumDogru(BOLUM_DOGRU);
        d.boss = { faz: "giris", x: 50, y: -30, t: 0, dolu: 0, verilen: 0 };
      },
    };
    return () => { delete w.__uzay; };
  }, []);

  const replayQuestion = () => { ask.tekrar(target); };
  // ⚠️ Alan yüksekliği soru soru DEĞİŞMEZ: tabela açık olabilecek modda (ayardaki mod) hep ona göre ayrılır.
  // `ask.mode` şu anki sorunun yöntemidir (adı okunmayan kartta klasiğe düşer); ona bakınca alan zıplıyordu.
  const tabelaModu = ask.soruModu(null) === "ustte";
  const canToplam = carpmaHakki(getAge(), zorluk.current.can);

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-950 to-background">
      <main className="container mx-auto max-w-xl px-4 pb-6">
        <PageHeader title={`🚀 ${currentGameTitle("runner", "Uzay Savaşı")}`} backTo="/oyunlar" centered onReset={reset} tamEkran />

        <div className="mb-2 grid grid-cols-4 gap-2 text-center">
          <div className="rounded-xl bg-card p-1.5 shadow-soft border-2 border-success/30">
            <div className="text-[10px] font-bold text-muted-foreground">{oyunYazisi("Puan", "Score")}</div>
            <div className="text-xl font-extrabold text-success">{score}</div>
          </div>
          <div className="rounded-xl bg-card p-1.5 shadow-soft border-2 border-warning/40">
            <div className="text-[10px] font-bold text-muted-foreground">{oyunYazisi("Seri", "Streak")}</div>
            <div className="text-xl font-extrabold text-warning">x{combo}</div>
          </div>
          <div className="rounded-xl bg-card p-1.5 shadow-soft border-2 border-destructive/30 flex flex-col items-center">
            <div className="text-[10px] font-bold text-muted-foreground">{oyunYazisi("Can", "Lives")}</div>
            <div className="flex gap-0.5 mt-0.5">
              {Array.from({ length: canToplam }).map((_, i) => (
                <Heart key={i} data-kalp={i < lives ? "dolu" : "bos"} className={cn("h-4 w-4", i < lives ? "fill-destructive text-destructive" : "text-muted")} />
              ))}
            </div>
          </div>
          <button
            onClick={replayQuestion}
            disabled={!target || ask.mode === "ustte"}
            className="rounded-xl bg-primary text-primary-foreground p-2 shadow-soft border-2 border-primary font-bold flex items-center justify-center disabled:opacity-40 active:scale-95"
            aria-label={ask.tekrarEtiketi}
          >
            {ask.mode === "flash" ? <Eye className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>

        {/* "Tabela" modunda soru bu kartla sorulur (ses çalmaz). */}
        {ask.tabela(target, { boy: "text-6xl" })}

        <div
          ref={alanRef}
          onPointerDown={parmakIndi}
          onPointerMove={parmakKaydi}
          onPointerUp={parmakKalkti}
          onPointerCancel={parmakKayboldu}
          onLostPointerCapture={parmakKayboldu}
          onContextMenu={(e) => e.preventDefault()}
          className={cn(
            "relative w-full overflow-hidden rounded-2xl shadow-card border-4 border-indigo-500/60 select-none touch-none",
            sarsSinif,
          )}
          style={{
            // ⚠️ 360×640 telefona sığar: başlık + gösterge + kenar payı düşülür; tabela modunda tabela da.
            height: `min(calc(100dvh - ${tabelaModu ? 290 : 190}px), 150vw, 780px)`,
            minHeight: 300, margin: "0 auto",
            background: "radial-gradient(ellipse at 50% 0%, hsl(252 62% 24%), hsl(240 70% 7%) 78%)",
            contain: "layout paint size",
          }}
        >
          {/* 🌌 Hareketli arka plan: tek tuval (paralaks yıldızlar, nebula, gezegen, kuyruklu yıldız). */}
          <canvas ref={tuvalRef} aria-hidden className="pointer-events-none absolute inset-0" />

          <style>{`
            @keyframes uz-sallan { 0%,100% { transform: rotate(-8deg); } 50% { transform: rotate(8deg); } }
            .uz-sallan { animation: uz-sallan 2.4s ease-in-out infinite; }
            @keyframes uz-don { to { transform: rotate(360deg); } }
            .uz-don { animation: uz-don 6s linear infinite; }
            @keyframes uz-suzul-az { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-1px); } }
            @media (prefers-reduced-motion: reduce) {
              .uz-sallan, .uz-don { animation-duration: 12s; }
              .uz-suzul { animation-name: uz-suzul-az; }
            }
          `}</style>

          {/* Bölüm göstergesi: dost gemiye kaç doğru kaldı (okuma gerektirmez: dolan yıldızlar). */}
          <div className="pointer-events-none absolute left-2 top-2 z-[60] flex items-center gap-1 rounded-full bg-black/35 px-2 py-1">
            <span className="text-[11px] font-extrabold text-white/90">{bolum}</span>
            {Array.from({ length: BOLUM_DOGRU }).map((_, i) => (
              <span key={i} className={cn("h-2.5 w-2.5 rounded-full border",
                i < bolumDogru ? "border-amber-200 bg-amber-300" : "border-white/40 bg-white/10")} />
            ))}
          </div>
          {/* Etkin güçler (biterken nefes alan saydamlık). */}
          <div className="pointer-events-none absolute right-2 top-2 z-[60] flex gap-1">
            {GUC_TURLERI.map((tur) => (
              <div key={tur} ref={(el) => { gucCipEl.current[tur] = el; }} style={{ display: "none", borderColor: GUC_RENK[tur] }}
                className="flex h-8 w-8 items-center justify-center rounded-full border-2 bg-black/40 text-lg">
                <EmojiView value={GUC_EMOJI[tur]} />
              </div>
            ))}
          </div>

          {/* Dost uzaylı gemisi */}
          <div ref={bossEl} className="pointer-events-none absolute left-0 top-0 z-[8]"
            style={{ display: "none", width: "min(62%, 260px)", aspectRatio: "200 / 120", willChange: "transform" }}>
            <div ref={bossIcEl} className="h-full w-full" style={{ filter: "drop-shadow(0 0 18px rgba(167,139,250,0.55))" }}>
              <DostUzayli dolu={bossDolu} toplam={BOSS_YILDIZ} />
            </div>
          </div>

          {/* Kartlar: resmin etrafında renkli, parıltılı uzay kapsülü */}
          {kartlar.map((k) => {
            const yazili = ask.yaziliMi(k.item);
            const renk = kapsulRengi(k.item.id);
            return (
              <div key={k.uid}
                ref={(el) => { if (el) kartEl.current.set(k.uid, el); else kartEl.current.delete(k.uid); }}
                className="pointer-events-none absolute left-0 top-0"
                style={{
                  width: `${yazili ? YAZILI_EN_PX : KART_PX}px`, height: `${yazili ? YAZILI_BOY_PX : KART_PX}px`,
                  zIndex: k.isTarget ? 20 : 10, willChange: "transform", transition: "opacity 0.35s ease-out",
                }}>
                {/* iç katman: sallanma animasyonu burada (dış katman ortalar) */}
                <div className="relative h-full w-full">
                  {k.paket && (
                    <svg viewBox="0 0 60 30" aria-hidden className="absolute left-1/2 -top-7 h-8 w-14 -translate-x-1/2">
                      <path d="M4 26 Q30 -8 56 26 Z" fill={renk} opacity="0.85" stroke="#ffffff" strokeWidth="2" />
                      <line x1="8" y1="26" x2="26" y2="30" stroke="#ffffff" strokeWidth="1.5" />
                      <line x1="52" y1="26" x2="34" y2="30" stroke="#ffffff" strokeWidth="1.5" />
                    </svg>
                  )}
                  <div className={cn("absolute -inset-2", yazili ? "rounded-3xl" : "rounded-full")}
                    style={{ background: `radial-gradient(closest-side, ${renk}99, ${renk}00)` }} />
                  <div className={cn("absolute inset-0 flex items-center justify-center border-4 leading-none",
                    yazili ? "rounded-2xl px-2" : "rounded-full")}
                    style={{
                      borderColor: renk,
                      background: `radial-gradient(circle at 35% 30%, #ffffff, #ffffff 55%, ${renk}55)`,
                      boxShadow: `0 0 14px ${renk}aa, inset 0 -4px 8px ${renk}44`,
                      // Klasik punto, ölçülen güvenli oranda (eski 56 px dairede 30 px → 72 px kapsülde 38 px).
                      fontSize: yazili ? "16px" : "38px",
                    }}>
                    <span className={cn(!yazili && "animate-float-az uz-suzul", yazili && "font-extrabold text-indigo-950")}>
                      {ask.sik(k.item)}
                    </span>
                  </div>
                  {/* İpucu (yeni kart): sabit amber halka — yanıp sönmez. */}
                  {k.isTarget && showHintFor(k.item) && (
                    <div className={cn("absolute -inset-1.5 border-4 border-amber-300", yazili ? "rounded-3xl" : "rounded-full")}
                      style={{ boxShadow: "0 0 12px rgba(252,211,77,0.8)" }} />
                  )}
                </div>
              </div>
            );
          })}

          {/* Meteorlar (havuz): önce üst kenarda yumuşak iz, sonra sevimli kaya. ⚠️ Kartların ALTINDA çizilir
              (kartın resmi hep okunur). */}
          {Array.from({ length: MAX_METEOR }).map((_, i) => (
            <div key={i} ref={(el) => { meteorEl.current[i] = el; }} className="pointer-events-none absolute left-0 top-0 z-[9]"
              style={{ display: "none", width: METEOR_PX, height: METEOR_PX, willChange: "transform" }}>
              <div className="absolute inset-0 rounded-full"
                style={{ background: "radial-gradient(closest-side, rgba(251,146,60,0.75), rgba(251,146,60,0))" }} />
              <div className="absolute inset-0 uz-sallan"><SevimliMeteor ton={i} /></div>
            </div>
          ))}

          {/* Enerji topları (havuz): parlak yıldız tozu topçukları */}
          {Array.from({ length: MAX_MERMI }).map((_, i) => (
            <div key={i} ref={(el) => { mermiEl.current[i] = el; }} className="pointer-events-none absolute left-0 top-0 z-[15] rounded-full"
              style={{
                display: "none", width: MERMI_PX, height: MERMI_PX, willChange: "transform",
                background: "radial-gradient(circle, #ffffff 0%, #fef9c3 35%, #f0abfc 70%, rgba(240,171,252,0) 100%)",
                boxShadow: "0 0 10px rgba(253,224,71,0.85), 0 6px 8px -2px rgba(240,171,252,0.6)",
              }} />
          ))}

          {/* Altın yıldızlar (havuz) — kartların ALTINDA (kartın resmini örtmez), dost geminin üstünde. */}
          {Array.from({ length: MAX_YILDIZ }).map((_, i) => (
            <div key={i} ref={(el) => { yildizEl.current[i] = el; }} className="pointer-events-none absolute left-0 top-0 z-[9]"
              style={{ display: "none", width: YILDIZ_PX, height: YILDIZ_PX, willChange: "transform",
                filter: "drop-shadow(0 0 10px rgba(253,224,71,0.9))" }}>
              <AltinYildiz />
            </div>
          ))}

          {/* Güç kapsülü */}
          <div ref={kapsulEl} className="pointer-events-none absolute left-0 top-0 z-[35]"
            style={{ display: "none", width: KAPSUL_PX, height: KAPSUL_PX, willChange: "transform" }}>
            {GUC_TURLERI.map((tur) => (
              <div key={tur} data-tur={tur} className="absolute inset-0 items-center justify-center rounded-full border-4 text-2xl"
                style={{
                  display: "none", borderColor: GUC_RENK[tur],
                  background: `radial-gradient(circle at 35% 30%, #ffffff, ${GUC_RENK[tur]}66 70%)`,
                  boxShadow: `0 0 16px ${GUC_RENK[tur]}`,
                }}>
                <EmojiView value={GUC_EMOJI[tur]} />
              </div>
            ))}
          </div>

          {/* Parıltı (doğru kart yıldıza dönerken) */}
          <div ref={parlaEl} className="pointer-events-none absolute left-0 top-0 z-[45]" style={{ width: 110, height: 110 }}>
            <div className="h-full w-full rounded-full opacity-0"
              style={{ background: "radial-gradient(closest-side, rgba(255,255,255,0.95), rgba(253,224,71,0.6) 45%, rgba(253,224,71,0) 100%)" }} />
          </div>

          {/* Gemi */}
          <div ref={gemiEl} className="pointer-events-none absolute left-0 top-0 z-[50]"
            style={{ width: GEMI_PX, height: GEMI_PX * 1.1, willChange: "transform, opacity",
              transform: "translate3d(-200px, -200px, 0)" }}>
            <div ref={miknatisEl} className="absolute -inset-5 rounded-full border-2 border-dashed uz-don"
              style={{ display: "none", borderColor: GUC_RENK.miknatis, boxShadow: `0 0 16px ${GUC_RENK.miknatis}88` }} />
            <div ref={kalkanEl} className="absolute -inset-3 rounded-full"
              style={{ display: "none", background: "radial-gradient(closest-side, rgba(56,189,248,0) 60%, rgba(56,189,248,0.45) 88%, rgba(186,230,253,0.85) 100%)" }} />
            {/* Namlu: SABİT yumuşak parıltı (her atışta yanıp sönmez). */}
            <div className="absolute left-1/2 -top-2 -ml-3 h-6 w-6 rounded-full opacity-60"
              style={{ background: "radial-gradient(circle, rgba(255,255,230,0.95) 0%, rgba(253,224,71,0.6) 45%, rgba(253,224,71,0) 72%)" }} />
            <div ref={gemiIcEl} className="h-full w-full" style={{ filter: "drop-shadow(0 4px 12px rgba(96,165,250,0.7))" }}>
              <UzayGemisi />
            </div>
          </div>

          {pops.map((p) => (
            <div key={p.id}
              className="absolute text-2xl font-extrabold pointer-events-none animate-bounce-in text-amber-200"
              style={{ left: `${p.x}%`, top: `${p.y}%`, transform: "translate(-50%, -100%)",
                textShadow: "0 2px 4px rgba(0,0,0,0.6)", zIndex: 100 }}>
              {p.text}
            </div>
          ))}

          {paused && !gameOver && (
            <div className="absolute inset-0 z-[110] flex flex-col items-center justify-center bg-indigo-950/55 backdrop-blur-[2px]">
              <div className="mb-3 h-24 w-24"><UzayGemisi /></div>
              <div className="text-2xl font-extrabold text-info mb-1">{oyunYazisi("Hazır?", "Ready?")}</div>
              <div className="text-xs font-bold text-indigo-100 mb-1 px-4 text-center">
                {ipucu(oyunYazisi("☝️ Sürükle: gemi uçar • Dokun: ateş", "☝️ Drag to fly • Tap to fire"),
                  oyunYazisi("← → ↑ ↓ / WASD ile sür • Boşluk: ateş", "Arrows / WASD to fly • Space to fire"))}
              </div>
              <button onClick={() => startGame()} className="rounded-full bg-primary text-primary-foreground px-10 py-4 text-lg font-extrabold shadow-elegant mt-3 active:scale-95">
                {oyunYazisi("▶ Başla", "▶ Start")}
              </button>
            </div>
          )}

        </div>
      </main>
      {/* ⚠️ Oyun sonu kartı alanın DIŞINDA: alan sarsılır (transform) ve `contain` taşır; `fixed` kart oraya
          hapsolup kırpılıyordu (Yılan'daki hata). */}
      {gameOver && (
        <OyunSonuKarti skor={score} rapor={rapor} onTekrar={reset} />
      )}
      {ask.katman}
      {kutlama.katman}
    </div>
  );
};

export default RunnerGame;
