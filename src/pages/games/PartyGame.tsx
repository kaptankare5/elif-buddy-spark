// 🎉 ELİFBÂ PARTİSİ — 3B engel parkuru (Fall Guys tarzı), botlarla yarış.
//
// OYUN: çocuk 5 botla birlikte 3B bir parkurda BİTİŞE varmaya çalışır.
// Yolda Fall Guys engelleri vardır: dönen ÇEKİÇLER, sallanan SARKAÇLAR,
// yerden geçen DÖNEN ÇUBUK (zıplayarak atlanır), yana kayan SİLİNDİRLER,
// yavaşlatan ÇAMUR havuzları. Sonda taç 👑 vardır.
//
// EĞİTİCİ KATMAN: parkurun arasına SORU KAPILARI serpilir (Fall Guys'ın
// "Door Dash" bölümünün öğretici hâli). Ses "Elif" der, önde üç kapı belirir,
// çocuk doğru harfin kapısından geçmelidir:
//   • doğru kapı  → 🚀 hız + sırayla 🕸️ ağ / ⭐ süper zıplama kozu
//   • yanlış kapı → 💦 çamur (yavaşlar; kimse elenmez, çocuk oyundan atılmaz)
//
// TEKRAR SİSTEMİ KORUNUR: kapı hedefi pickNextGameItem'dan, şıklar pickWrongs
// (karışan harfler) ile kurulur, cevap recordGameAnswer'a chosenId/shownIds
// ile yazılır, yanlışta telafi kuyruğa girer ve yarış bitince açılır.
//
// ŞİDDETSİZ: çekiç kimseyi "öldürmez" — değen karakter takla atıp geri kayar,
// canı gitmez, elenmez. Ağ atmak rakibi yalnızca yavaşlatır.
//
// NEDEN R3F DEĞİL DÜZ three.js: parkur her karede mutasyona uğrayan ~40 hareketli
// gövde (çekiç kolları, sarkaçlar, 6 yarışmacı, çarpışmalar). Bunları React
// ağacına bağlamak her kare için gereksiz reconcile demek olurdu; sahne bir kez
// kurulur, döngü imperative çalışır, React yalnız HUD'u çizer.
//
// ⚠️ EKSEN KURALI — YARIŞ -Z YÖNÜNDE KOŞULUR:
// Oyun MANTIĞINDA ilerleme `z` 0'dan TRACK_LEN'e ARTAR, ama sahneye
// yerleştirirken hep `wz(z) = -z` kullanılır. Sebep: kamerayı +Z'ye baktırmak
// (yani parkuru +Z'de kurmak) three.js'te görüntüyü AYNALAR — harfler ters
// okunur ve "sağ" tuşu ekranda sola gider. -Z yönü three.js'in varsayılan
// bakış yönü olduğu için hem harfler düz çıkar hem sağ/sol doğru olur.
// Yeni bir nesne eklerken konumu `wz(z)` ile ver; z'yi ham koyma.
import { currentGameTitle } from "./gameCopy";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as THREE from "three";
import { Volume2, Eye, Maximize2, Lock, X, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { gamePool, pickWrongs, shuffle, getGameLang } from "./_shared";
import {
  partiMetni, partiBolumNo, partiBolumuOyna, partiSiraHud, partiYildizAria, partiYildizToplam, partiKapiSayisi,
  partiGucKullanAria, partiBitisAlt, partiSonrakiBolum, partiSiraBasliklari, partiGucAdi, partiGucKazandi, partiAdi,
} from "./_partiMetin";
import { AKSIYON_TEMPOSU, createAdaptiveResolution, mobilKalite } from "./_perf";
import { pickNextGameItem, recordGameAnswer, getGameItemLevel } from "@/lib/gameProgress";
import { useRemedyOnGameOver } from "@/lib/remedial";
import { playItem, playFeedback, playSfx, preloadItems, tone, gurultuDongusu } from "@/lib/audio";
import { sfx } from "@/lib/juice";
import { useLockBodyScroll } from "@/hooks/useLockBodyScroll";
import { gardenTease } from "@/lib/sessionEnd";
import { letterTexture, nameTexture, wordTexture } from "./_letterTexture";
import { dokuSirasi, isitmaCizimi, parcaParcaDerle, yerTutucuDoku } from "./_sahneHazirlik";
import {
  getAskMode, okunurAd, pickNameWrongs, adZorlugu, yaziliSik, getFlashMs, FLASH_CUE_MS, type AskMode,
} from "@/lib/askMode";
import { isTestUnlockActive } from "@/lib/testUnlock";
import { zorlukAyari } from "@/lib/zorluk";
import { createSarsinti, clamp, hareketKatsayisi } from "@/lib/gameFeel";
import { setYildiz, useYildizlar, dereceYildizi } from "@/lib/bolumYildiz";
import { useSubscription } from "@/hooks/useSubscription";
import { bolumProMu, oynanabilirBolum } from "@/lib/oyunKilidi";
import { BuyugunuCagir } from "@/components/BuyugunuCagir";
import { PRO_ADI } from "@/lib/premium";
import { useBolumKutlama } from "./_bolumKutlama";
import { PARTI_TEMA, partiSusKur } from "./_partiTema";
import { YarisBitis } from "./_yarisBitis";
import {
  LEVELS, kapiZleri, PROMPT_LEAD, KAPI_CLEAR, KAPI_MIN, KAPI_MAX, TAMPON_R, TAMPON_ITIS, TRAMBOLIN_R, TRAMBOLIN_V,
} from "./_partiBolum";
import type { ContentItem } from "@/data/types";
import { EmojiView } from "@/components/EmojiView";

/** Mantıksal ilerleme (artan) → sahne koordinatı (-Z). Yukarıdaki eksen notu. */
const wz = (z: number) => -z;

// ---- parkur sabitleri (birim ≈ 1 metre) ----
const ROAD_HALF = 9;           // geniş yol — engeller büyüdü, kaçacak yer lazım
const BASE_SPEED = 11.5;       // birim/sn
const BOOST_SPEED = 17;
const MUD_SPEED = 4.6;
const HIT_SPEED = 3.2;         // çekiç yedikten sonraki toparlanma hızı
// ⚠️ HIZ HİSSİ GÖRÜNTÜDEN GELİR: roket (17 birim/sn) ile normal koşu (11.5)
// arasındaki fark sayıda %48 ama ekranda neredeyse görünmüyordu. Görüş
// açısını hızla genişletmek beyne "hızlandım" dedirtiyor (yarış oyunlarının
// klasik çözümü); çarpınca ters yönde kısa bir büzülme vuruşu taşıyor.
const FOV_TABAN = 64, FOV_BOOST = 9, FOV_DARBE = 8;
const STEER = 8.5;             // yana hız
const GRAVITY = 30;
// Zıplama artık gerçek bir kaçış aracı: normal zıplama da "süper" yükseklikte
// (tepe ≈ 4.3 birim → sarkaç topunun ve çekicin üstünden geçilebilir),
// ⭐ kozu ise ondan çok daha yükseğe (tepe ≈ 13 birim) fırlatır.
const JUMP_V = 16;
const JUMP_CLEAR = 1.5;        // dönen çubuk bu yükseklikten sonra değmez
const HAMMER_CLEAR = 4.4;      // çekiç kafasının üstü
const PEND_CLEAR = 4.2;        // sarkaç topunun üstü
const ROLLER_CLEAR = 2.4;      // silindirin üstü
const BOOST_TIME = 3.5;
const MUD_TIME = 1.8;
/** Yerdeki çamur izi kaç saniyede söner. */
const IZ_OMRU = 3.2;
/** Çamurdan ÇIKTIKTAN sonra kaç adım daha iz bırakılır (ayaktaki çamur). */
const IZ_ADIM = 5;
/** Ayağa/ize bulaşan çamurun rengi. */
const CAMUR_RENK = 0x4a2d18;
/** İlk (en koyu) ayak izinin opaklığı. */
const IZ_OPAK = 0.85;
/** `lerp` için hazır Color — her karede yeni nesne yaratmamak için modül düzeyinde. */
const CAMUR_TON = new THREE.Color(CAMUR_RENK);
const NET_TIME = 2.2;
const HIT_TIME = 1.0;          // takla süresi
/** Takladan sonra hiçbir engelin çarpmadığı süre (sn) — bkz. Racer.graceT. */
const GRACE_TIME = 1.2;
const RACERS = 6;
const DT_MAX = 0.05;

// Soru kapısının ÖNÜNDE ve ARKASINDA engelsiz "nefes alma" payı. Kapı hemen
// bir engelin ardından gelince çocuk hem çekiçten kaçmaya hem harfi seçmeye
// çalışıyor, ikisini de kaçırıyordu (kullanıcı şartı: "biraz dinlenelim").
// Kapı çevresindeki engelsiz "nefes" payı ASİMETRİKTİR: kapının ÖNÜ geniş
// (çocuk sesi dinleyip şeridini seçerken çekiçten kaçmak zorunda kalmasın),
// ARKASI dar (kapıyı geçti, cevabını verdi — oyun devam edebilir). Simetrik
// yapılınca kapılar arası neredeyse tamamen boşalıyordu.
const GATE_CLEAR_BEFORE = 48;
const GATE_CLEAR_AFTER = 12;

// Soru sesinin kapıdan KAÇ BİRİM ÖNCE çalacağı: `PROMPT_LEAD` (_partiBolum.ts).

// ================= bölümler =================
// Tablo, engel türleri ve kapı yerleşimi `_partiBolum.ts`'te (oyun ile bekçi
// AYNI hesabı kullanır — bkz. `partiBolum.test.ts`).
const LEVEL_COUNT = LEVELS.length;

// Bölüm ilerlemesi — cihazda saklanır. Ayarlar'daki test kilidi (kod 1234)
// uygulamada her şeyi açar; bölüm seçici de ona uyar.
const PROGRESS_KEY = "elifba-party-progress-v1";
/**
 * ⚠️ BU OYUN YALNIZ YAZILI MODLARI DESTEKLER. "Ses Şıkları" ve "Şekil Eşleme"
 * asılı glif + dinleme/iki-dokunuş akışı istiyor; 3B kapı panosunda ikisi de
 * kurulamıyor. Onlar seçiliyken oyun KLASİĞE düşer.
 * ⚠️ Doğrudan `getAskMode()` çağırma: `mode !== "klasik"` diye bakan kod
 * yolları yeni modları YAZILI sanıp panolara Latin ad basardı.
 */
function oyunAskModu(): AskMode {
  const m = getAskMode();
  return yaziliSik(m) ? m : "klasik";
}

function getUnlockedLevel(): number {
  if (isTestUnlockActive()) return LEVEL_COUNT;
  try {
    const n = parseInt(localStorage.getItem(PROGRESS_KEY) || "1", 10);
    return Math.min(LEVEL_COUNT, Math.max(1, isNaN(n) ? 1 : n));
  } catch { return 1; }
}
function unlockLevel(n: number) {
  try {
    if (n > getUnlockedLevel()) localStorage.setItem(PROGRESS_KEY, String(Math.min(LEVEL_COUNT, n)));
  } catch { /* ignore */ }
}

const BOT_NAMES = ["Zeynep", "Yusuf", "Ayşe", "Ömer", "Elif"];
const BOT_COLORS = [0xf59e0b, 0xef4444, 0x8b5cf6, 0x06b6d4, 0xec4899];
const PLAYER_COLOR = 0x22c55e;


/**
 * Karakter yüzü — tek bir şeffaf doku olarak gövdenin önüne yapıştırılır.
 * 3B primitiflerle (küre göz + küre bebek) yapılan yüz cansız duruyordu;
 * çizilmiş yüz hem çok daha sevimli hem de tek çizim çağrısı.
 */
const faceTexture = (() => {
  let cached: THREE.CanvasTexture | null = null;
  return () => {
    if (cached) return cached;
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const g = c.getContext("2d")!;
    // yanak allığı
    g.fillStyle = "rgba(255,120,160,0.42)";
    g.beginPath(); g.ellipse(52, 158, 26, 17, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(204, 158, 26, 17, 0, 0, Math.PI * 2); g.fill();
    // gözler (büyük, parlak — çocuk oyunlarının "sevimli" formülü)
    for (const ex of [88, 168]) {
      g.fillStyle = "#ffffff";
      g.beginPath(); g.ellipse(ex, 108, 30, 34, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#1f2937";
      g.beginPath(); g.ellipse(ex + 3, 114, 16, 19, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ffffff";
      g.beginPath(); g.arc(ex - 4, 104, 7, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(ex + 10, 122, 3.4, 0, Math.PI * 2); g.fill();
    }
    // gülümseme
    g.strokeStyle = "#1f2937";
    g.lineWidth = 8;
    g.lineCap = "round";
    g.beginPath();
    g.arc(128, 158, 30, 0.18 * Math.PI, 0.82 * Math.PI);
    g.stroke();
    const t = new THREE.CanvasTexture(c);
    cached = t;
    return t;
  };
})();


// ================= tipler =================
type Phase = "levels" | "race" | "finish";

// ---- özel güçler ----
// Çocuk aynı anda YALNIZCA BİR güç taşır (kullanıcı şartı) ve hangisini
// alacağı RASTGELEDİR — sürpriz, oyunu her turda farklı kılar. Kazanınca
// karakter parlar, kullanınca ışıklı aura açılır: çocuk gücü aldığını ve
// kullandığını yazıyı okumadan, sadece bakarak anlar.
type PowerKind = "rocket" | "jump" | "net" | "shield";
// Güç adı ve "kazandın" yazısı `partiGucAdi` / `partiGucKazandi` ile (`_partiMetin.ts`); burada yalnız simge ve renk.
const POWERS: Record<PowerKind, { emoji: string; hex: number }> = {
  rocket: { emoji: "🚀", hex: 0xff7a18 },
  jump:   { emoji: "⭐", hex: 0xfacc15 },
  net:    { emoji: "🕸️", hex: 0x38bdf8 },
  shield: { emoji: "🛡️", hex: 0x22d3ee },
};
const POWER_KINDS: PowerKind[] = ["rocket", "jump", "net", "shield"];
const randomPower = (): PowerKind => POWER_KINDS[Math.floor(Math.random() * POWER_KINDS.length)];

const ROCKET_TIME = 5.0;       // 🚀 doğru cevabın verdiği normal hızdan uzun
const SHIELD_TIME = 6.0;       // 🛡️ bu süre boyunca hiçbir engel çarpmaz
const SUPER_JUMP_MUL = 1.75;   // ⭐ normal zıplamanın kaç katı

/** Parkur engelleri — hepsi z ekseninde sıralı, çarpışması basit geometri */
type Obstacle =
  /** Dönen çekiç: direkte dönen kol, ucunda kafa. Kafaya değersen takla. */
  | { kind: "hammer"; z: number; x: number; t: number; sp: number; arm: number; head: THREE.Object3D }
  /** Sallanan sarkaç top: yandan yana savrulur. */
  | { kind: "pendulum"; z: number; x: number; t: number; sp: number; amp: number; head: THREE.Object3D }
  /** Yerden geçen dönen çubuk: ZIPLAyarak atlanır (alçak). */
  | { kind: "spinner"; z: number; t: number; sp: number; len: number; bar: THREE.Object3D }
  /** Yana kayan silindir: kaçmak için şerit değiştirilir. */
  | { kind: "roller"; z: number; t: number; sp: number; span: number; body: THREE.Object3D }
  /** Çamur havuzu: içindeyken yavaşlarsın (öldürmez). */
  | { kind: "mud"; z: number; x: number; w: number; d: number }
  /** İki yandan kapanıp açılan duvarlar; boşluğun yarı genişliği `aciklik(t)`. */
  | { kind: "kapi"; z: number; t: number; sp: number; sol: THREE.Object3D; sag: THREE.Object3D }
  /** Zıplatan mantar (sabit): değeni yana sektirir. `vurus` = şişme animasyonu. */
  | { kind: "tampon"; z: number; x: number; t: number; body: THREE.Object3D; vurus: number }
  /** Trambolin (yerde): basanı fırlatır. `esneme` = basılma animasyonu. */
  | { kind: "trambolin"; z: number; x: number; t: number; body: THREE.Object3D; esneme: number };

interface Gate {
  z: number;
  // Soru kapı SIRASI GELİNCE dağıtılır (armGate) — bölüm başında hepsine
  // birden dağıtılırsa SRS güncellenmediği için hepsi aynı harfi alıyor.
  target: ContentItem | null;
  options: ContentItem[];   // 3 şık, soldan sağa (dağıtılana kadar boş)
  done: boolean;
  said: number;             // 0 = ses hiç çalmadı, 1 = çaldı
  tries: number;            // soruyu sesli sorma denemesi (en fazla 2)
  botDone: Set<number>;
  panels: THREE.Mesh[];     // şık panoları (doğru/yanlış renklendirmesi için)
  /** "Tabela" modunda kapının ÜSTÜNDE asılı duran glif panosu. */
  topPanel: THREE.Mesh | null;
  /** Bu kapı hangi modda kuruldu (bölüm ortasında ayar değişse bile sabit). */
  mode: AskMode;
  group: THREE.Group;       // geçildikten sonra gizlenir (kamerayı kapatmasın)
}

interface Racer {
  id: number;
  name: string;
  isPlayer: boolean;
  z: number;              // parkur boyunca ilerleme
  x: number;              // -ROAD_HALF..ROAD_HALF
  y: number;              // zıplama yüksekliği (ayak seviyesi 0)
  vy: number;
  boostT: number;
  mudT: number;
  netT: number;
  hitT: number;           // takla süresi
  spEfektif: number;      // o karedeki gerçek hız (kamera görüş açısı için)
  /**
   * ⚠️ TAKLA SONRASI DOKUNULMAZLIK — kısır döngü kırıcı.
   *
   * Alçak dönen çubuk (spinner) sürekli döndüğü için çocuk bir kez
   * takıldığında ÇIKAMIYORDU: takla 1 sn sürüyor, o sırada ne yön
   * değiştirebiliyor ne ZIPLAYABİLİYOR (zıplama `hitT > 0` iken kapalı),
   * geri itilme (2.4 birim) ise çubuğun 8.5 birimlik erişiminden
   * çıkarmıyor. Takla biter bitmez çubuk geri geliyor ve çocuk üst üste
   * 4-5 kez yere düşüyordu (kullanıcı bildirdi: "çok sinir bozucu").
   * Artık takladan sonra `GRACE_TIME` kadar hiçbir engel çarpmaz —
   * bu süre içinde çocuk zıplayıp geçebilir.
   */
  graceT: number;
  shieldT: number;        // 🛡️ aktifken hiçbir engel çarpmaz
  /** Zıplatan mantarın verdiği YANAL hız (sönümlenir) ve tekrar sekme beklemesi. */
  itmeVx: number;
  itmeT: number;
  glowT: number;          // güç kazanma parlaması (kısa)
  dodge: number;          // 0..1 — botun ENGELDEN kaçma becerisi
  targetX: number;
  homeX: number;
  gateChoice: number | null;
  finished: number | null;
  hop: number;
  /** Ayakkabı/bacak malzemesi — çamur BURAYA bulaşır (gövde temiz kalır). */
  ayakMat: THREE.MeshLambertMaterial;
  ayakDeriMat: THREE.MeshLambertMaterial;
  /** Çamursuz hâlin renkleri — temizlenirken buraya geri dönülür. */
  ayakRenk: THREE.Color;
  ayakDeriRenk: THREE.Color;
  group: THREE.Group;
  body: THREE.Group;      // gövde + yüz + şapka (birlikte eğilir/takla atar)
  legs: [THREE.Object3D, THREE.Object3D];
  arms: [THREE.Object3D, THREE.Object3D];
  bodyMat: THREE.MeshLambertMaterial;   // parlama için emissive'i değişir
  aura: THREE.Mesh | null;              // güç aktifken açılan ışık küresi
}

const PartyGame = () => {
  const navigate = useNavigate();
  useLockBodyScroll();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [phase, setPhase] = useState<Phase>("levels");
  const [level, setLevel] = useState(1);              // oynanan bölüm (1..LEVEL_COUNT)
  const [unlocked, setUnlocked] = useState(() => getUnlockedLevel());

  // ⚠️ PRO BÖLÜM SINIRI (`oyunKilidi.ts`): kilidi oyunu başlatan TEK
  // fonksiyon uygular — karo, "sonraki", "tekrar" hiçbiri atlayamaz. Pencere
  // yalnız seçme/bitiş ekranında dokunuşla açılır, oyunun ORTASINDA asla.
  const { isPremium } = useSubscription();
  const premiumRef = useRef(isPremium);
  useEffect(() => { premiumRef.current = isPremium; }, [isPremium]);
  const [proBolum, setProBolum] = useState<number | null>(null);
  /**
   * ⚠️ OYUN DÖNGÜSÜ REF ÜZERİNDEN ÇAĞIRIR: `step` uzun ömürlü bir efektin
   * içinde yaşıyor, kutlamayı doğrudan yakalamak efekt bağımlılığı
   * gerektirirdi (ve bağımlılık eklemek sahneyi yeniden kurardı).
   */
  const { kutla, katman: kutlamaKatmani } = useBolumKutlama();
  const kutlaRef = useRef(kutla);
  kutlaRef.current = kutla;
  const yildizlar = useYildizlar();
  const [hud, setHud] = useState({ place: 1, pct: 0, correct: 0, wrong: 0 });
  const [power, setPower] = useState<PowerKind | null>(null);      // taşınan tek güç
  const [activePower, setActivePower] = useState<PowerKind | null>(null); // şu an etkin
  const [prompt, setPrompt] = useState<ContentItem | null>(null);
  // "Şimşek" modunda ekranda parlayıp sönen glif.
  const [glifFlash, setGlifFlash] = useState<ContentItem | null>(null);
  const [glifCue, setGlifCue] = useState(false);
  const flashMsRef = useRef(getFlashMs());
  /** Önce bakış işareti, sonra glif (bkz. askMode.FLASH_PRESETS notu). */
  const parlatRef = useRef<(it: ContentItem) => void>(() => {});
  const parlat = useCallback((it: ContentItem) => {
    setGlifCue(true);
    window.setTimeout(() => {
      setGlifCue(false);
      setGlifFlash(it);
      window.setTimeout(() => setGlifFlash((x) => (x?.id === it.id ? null : x)), flashMsRef.current);
    }, FLASH_CUE_MS);
  }, []);
  parlatRef.current = parlat;
  const askModeRef = useRef<AskMode>(oyunAskModu());
  const [flash, setFlash] = useState<{ k: number; text: string; good: boolean; kart?: ContentItem } | null>(null);
  const [result, setResult] = useState<{ place: number; correct: number; wrong: number } | null>(null);
  const teaseRef = useRef(gardenTease(getGameLang()));

  useRemedyOnGameOver(phase === "finish");

  // --- oyun durumu: render döngüsünde mutasyon; React state yalnız HUD ---
  const racersRef = useRef<Racer[]>([]);
  const gatesRef = useRef<Gate[]>([]);
  const obsRef = useRef<Obstacle[]>([]);
  const netsRef = useRef<{ mesh: THREE.Object3D; x: number; z: number; from: number }[]>([]);
  // dir: klavye (masaüstü). dragX: parmakla sürüklemenin hedeflediği x.
  const ctrlRef = useRef({
    dir: 0 as -1 | 0 | 1,
    dragX: null as number | null,
    jump: false,
    usePower: false,
    running: false,
  });
  /**
   * ⚠️ YARIŞIN ORTASINDA DURAKLATMA VE ÇIKIŞ YOKTU (kullanıcı istedi):
   * çocuk parkura girdikten sonra ne ara verebiliyor ne oyunlara dönebiliyordu
   * — tek çıkış bitişi beklemekti. Yarışı'nda çıkış düğmesi zaten aynı
   * gerekçeyle eklenmişti.
   * ⚠️ Duraklatma `ctrl.running` ile: döngü zaten `if (running) step(dt)`
   * diyor, çizim devam ediyor. Yani sahne DONUYOR ama görünür kalıyor —
   * çocuk nerede kaldığını görsün; kararan ekran "oyun bitti" gibi duruyor.
   */
  const [duraklat, setDuraklat] = useState(false);
  /**
   * ⚠️ BÖLÜM SEÇİLİNCE OYUN ANINDA BAŞLIYORDU (kullanıcı bildirdi: "ekran
   * gelmeden ses geliyor"). Sahne ilk kareyi çizmeden soru sesi çalıyor ve
   * çocuk daha nerede olduğunu görmeden koşmaya başlamış oluyordu.
   * Artık Yarışı'ndaki gibi 3-2-1 geri sayımı var: sahne görünür, karakter
   * ızgarada bekler, sayım bitince hem hareket hem SORU başlar.
   */
  const [geriSayim, setGeriSayim] = useState<number | null>(null);
  /** Sahne hazırlanırken (gölgelendirici derlemesi, sayımdan önce) duraklat düğmesi gizli. */
  const [hazirlik, setHazirlik] = useState(false);
  const powerRef = useRef<PowerKind | null>(null);
  const statsRef = useRef({ correct: 0, wrong: 0 });
  const flashK = useRef(0);
  const flashTimer = useRef<number | null>(null);
  useEffect(() => () => { if (flashTimer.current) window.clearTimeout(flashTimer.current); }, []);
  const promptIdRef = useRef<string | null>(null);
  const [raceKey, setRaceKey] = useState(0);   // her yarışta sahne baştan kurulsun

  // Üçüncü değer: yanlış kapıda DOĞRU cevabın yüzü (yeşile dönen pano dikey ekranda kadraj dışında kalabilir;
  // okuyamayan çocuk "hangisiydi"yi yazıdan öğrenemez). Yarış'la aynı kural: `oyun-3b.md`.
  const showFlash = (text: string, good: boolean, kart?: ContentItem) => {
    const k = (flashK.current += 1);
    // Araya giren başka bildirim ("2. TUR", "Kaydın!") doğru kartın yüzünü silmez: yüz yeni bildirime taşınır.
    setFlash((f) => ({ k, text, good, kart: kart ?? f?.kart }));
    // Yalnız EN SON bildirimin zamanlayıcısı tutulur: eskiler `k` tutmadığı için zaten bir şey yapmaz.
    // "Tekrar" ve sökülme onu iptal eder (çıplak zamanlayıcı yeni yarışın bildirimine dokunabiliyordu).
    if (flashTimer.current) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash((f) => (f && f.k === k ? null : f)), kart ? 1900 : 1200);
  };

  const start = useCallback((lv: number) => {
    if (bolumProMu("party", lv, premiumRef.current)) { setProBolum(lv); return; }
    if (flashTimer.current) window.clearTimeout(flashTimer.current);
    flashTimer.current = null;
    flashK.current += 1;
    setFlash(null);
    setLevel(lv);
    setRaceKey((k) => k + 1);
    setResult(null);
    setPrompt(null);
    promptIdRef.current = null;
    setHud({ place: 1, pct: 0, correct: 0, wrong: 0 });
    setPower(null);
    setActivePower(null);
    powerRef.current = null;
    setPhase("race");
    wrapRef.current?.requestFullscreen?.().catch(() => { /* izin yoksa sorun değil */ });
  }, []);

  // ================= sahne + oyun döngüsü =================
  useEffect(() => {
    if (phase !== "race") return;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    // Kenar yumuşatma yalnız düşük yoğunluklu ekranda (bkz. `mobilKalite`).
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: mobilKalite().antialias, powerPreference: "high-performance" });
    // Sabit oran yerine UYARLANIR çözünürlük (bkz. _perf.ts): cihaz
    // kasıyorsa piksel sayısı düşer, rahatsa geri yükselir. Capacitor
    // WebView'de en büyük kazanç burada.
    // AKSİYON türü (bkz. `_perf.ts` → "TÜRE GÖRE KARE HIZI"): hedef 60, 45 altı kasıyor.
    const adaptiveRes = createAdaptiveResolution(
      renderer,
      () => ({ w: wrap.clientWidth || window.innerWidth, h: wrap.clientHeight || window.innerHeight }),
      AKSIYON_TEMPOSU,
    );
    const def = LEVELS[Math.min(LEVELS.length, Math.max(1, level)) - 1];
    // Bölümün görsel dünyası (gök, ışık, yol, süs) — bkz. `_partiTema.ts`.
    const tema = PARTI_TEMA[def.tema];
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(tema.gok);
    // Sis uzakta başlasın: yakın başlayınca soru kapıları daha okunmadan
    // gökyüzüne karışıyordu, çocuk kartı seçemiyordu.
    scene.fog = new THREE.Fog(tema.gok, tema.sis[0], tema.sis[1]);

    // Dikey ekran → geniş dikey FOV: ileriyi de yolun genişliğini de görsün
    const camera = new THREE.PerspectiveCamera(FOV_TABAN, 1, 0.1, 400);
    // Travma tabanlı sarsıntı — genlik dünya biriminde, küçük tutuldu.
    // ⚠️ DÖNME BİLEŞENİ 0: ufuk eğilmesi (roll) en güçlü vestibüler
    // çakışma ekseni — araştırma, roll eklenince bulantının belirgin
    // arttığını söylüyor ve kullanıcı Koşusu'nda tam olarak bunu
    // bildirdi ("kameranın oynaması gözü yoruyor"). Çarpma sarsıntısının
    // GÖRÜLEN kısmı zaten kayma; dönme az katkı, çok maliyet.
    const sarsinti = createSarsinti(0.5, 0);
    scene.add(new THREE.HemisphereLight(tema.hemi[0], tema.hemi[1], tema.hemi[2]));
    const sun = new THREE.DirectionalLight(tema.gunes[0], tema.gunes[1]);
    sun.position.set(-14, 30, 12);
    scene.add(sun);

    const disposables: { dispose(): void }[] = [];
    const track = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(x: T): T => { disposables.push(x); return x; };

    const TRACK_LEN = def.len;
    const FINISH_Z = TRACK_LEN;

    // ---------- yol ----------
    // Fall Guys pastel şeritleri: her 20 birimde renk değişir → hız hissi.
    // ⚠️ TEK ÇİZİM ÇAĞRISI: her şerit eskiden AYRI Mesh + AYRI malzemeydi
    // (940 birimlik bölümde ~50 çağrı). Renk artık örnek rengi.
    const roadGeo = track(new THREE.BoxGeometry(ROAD_HALF * 2, 1, 20));
    const STRIPES = tema.seritler;
    {
      const n = Math.ceil((TRACK_LEN + 60) / 20);
      const yol = new THREE.InstancedMesh(roadGeo, track(new THREE.MeshLambertMaterial({ color: 0xffffff })), n);
      const m4 = new THREE.Matrix4();
      const renk = new THREE.Color();
      for (let i = 0; i < n; i++) {
        yol.setMatrixAt(i, m4.makeTranslation(0, -0.5, wz(-20 + i * 20 + 10)));
        yol.setColorAt(i, renk.setHex(STRIPES[i % STRIPES.length]));
      }
      yol.instanceMatrix.needsUpdate = true;
      if (yol.instanceColor) yol.instanceColor.needsUpdate = true;
      yol.frustumCulled = false;
      scene.add(yol);
      disposables.push({ dispose: () => yol.dispose() });
    }
    // yumuşak kenar duvarları (çocuk yoldan düşmez — Fall Guys'taki şişme bariyer)
    const wallGeo = track(new THREE.BoxGeometry(0.9, 1.6, TRACK_LEN + 80));
    const wallMat = track(new THREE.MeshLambertMaterial({ color: tema.duvar }));
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(wallGeo, wallMat);
      w.position.set(s * (ROAD_HALF + 0.45), 0.4, wz(TRACK_LEN / 2 - 10));
      scene.add(w);
    }

    // ---------- parti dekoru: bölümün dünyası (bkz. `_partiTema.ts`) ----------
    // Balon/fener/kardan adam/lolipop, arka planda tepeler, gece yıldızları,
    // kar ve konfeti. Hepsi çarpışmasız, yolun dışında — sadece atmosfer.
    const susGuncelle = partiSusKur({
      tema, scene, roadHalf: ROAD_HALF, uzunluk: TRACK_LEN, wz,
      birak: (x) => { disposables.push(x); return x; },
    });

    // ---------- engeller ----------
    const obstacles: Obstacle[] = [];
    const hammerHeadGeo = track(new THREE.BoxGeometry(4.8, 3.2, 2.4));
    const hammerArmGeo = track(new THREE.BoxGeometry(0.5, 0.5, 7.0));
    const ballGeo = track(new THREE.SphereGeometry(2.0, 20, 16));
    const barGeo = track(new THREE.BoxGeometry(17, 0.8, 0.8));
    const rollerGeo = track(new THREE.CylinderGeometry(1.1, 1.1, 8.5, 14));
    const postGeo = track(new THREE.CylinderGeometry(0.38, 0.38, 5.0, 10));
    const matHammer = track(new THREE.MeshLambertMaterial({ color: 0xf97316 }));
    const matBall = track(new THREE.MeshLambertMaterial({ color: 0x8b5cf6 }));
    const matBar = track(new THREE.MeshLambertMaterial({ color: 0x0ea5e9 }));
    const matRoll = track(new THREE.MeshLambertMaterial({ color: 0xfacc15 }));
    const matPost = track(new THREE.MeshLambertMaterial({ color: 0x94a3b8 }));
    const matMud = track(new THREE.MeshLambertMaterial({ color: 0x8b5e3c, transparent: true, opacity: 0.92 }));

    /**
     * ÇAMUR İZİ VE SIÇRAMA HAVUZU — "çamura bastığı belli olsun".
     *
     * ⚠️ İki ayrı şey: (1) ayak basınca havaya sıçrayan damlalar, (2) yerde
     * KALAN ayak izi. İkincisi asıl anlatan: çamurdan çıktıktan sonra birkaç
     * adım daha iz bırakınca "ayağıma çamur bulaştı" okunuyor — çamurun
     * içindeyken zaten yavaşlıyor, asıl bilgi ORADAN ÇIKTIKTAN SONRA gerekli.
     * ⚠️ HAVUZ: her adımda mesh yaratıp atmak WebView'de çöp toplayıcıyı
     * tetikliyor. Sabit sayıda nesne dönüşümlü kullanılır, `visible` ile
     * açılıp kapanır.
     * ⚠️ `depthWrite: false` + küçük y ötelemesi: iz zemine YAPIŞIK duracak
     * ama z-fighting yapmayacak.
     */
    const IZ_SAYISI = 14, SICRAMA_SAYISI = 18;
    const izGeo = track(new THREE.CircleGeometry(0.42, 10));
    const izMat = track(new THREE.MeshBasicMaterial({
      color: CAMUR_RENK, transparent: true, opacity: IZ_OPAK, depthWrite: false,
    }));
    /** `güç` = izin BAŞLANGIÇ koyuluğu; zamanla ondan sıfıra solar. */
    type Iz = { mesh: THREE.Mesh; t: number; güç: number };
    const izler: Iz[] = [];
    for (let i = 0; i < IZ_SAYISI; i++) {
      const m = new THREE.Mesh(izGeo, izMat.clone());
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      scene.add(m);
      izler.push({ mesh: m, t: 0, güç: 0 });
    }
    let izSira = 0;

    const sicramaGeo = track(new THREE.SphereGeometry(0.13, 6, 5));
    const sicramaMat = track(new THREE.MeshLambertMaterial({ color: 0x6b4423 }));
    type Sicrama = { mesh: THREE.Mesh; vx: number; vy: number; vz: number; t: number };
    const sicramalar: Sicrama[] = [];
    for (let i = 0; i < SICRAMA_SAYISI; i++) {
      const m = new THREE.Mesh(sicramaGeo, sicramaMat);
      m.visible = false;
      scene.add(m);
      sicramalar.push({ mesh: m, vx: 0, vy: 0, vz: 0, t: 0 });
    }
    let sicramaSira = 0;
    /**
     * Adım tespiti: `hop` koşu animasyonunun fazı; `sin(hop)` her π'de bir
     * işaret değiştiriyor, yani her π bir AYAK BASIŞI. Faz numarasının
     * değiştiği kareyi yakalayıp iz basıyoruz — böylece ses ve iz koşu
     * animasyonuyla senkron oluyor, sabit bir zamanlayıcıyla değil.
     */
    let sonAdim = 0;
    /** Çamurdan çıktıktan sonra kaç adım daha iz kalacak. */
    let camurluAdim = 0;

    /**
     * Bir ayak izi bas + birkaç damla sıçrat.
     * @param yogunluk 1 = ayak çamur dolu (ilk adım), 0 = çamur bitti.
     *
     * ⚠️ İZ ADIM ADIM AÇILIR (kullanıcı isteği): "ilk adım koyu iken adım
     * attıkça rengi açılsın, çamur azalıyormuş gibi". Koyuluk YOĞUNLUKLA
     * ölçekleniyor; damla sayısı da azalıyor — son adımda tek damla kalıyor,
     * çünkü ayakta sıçrayacak çamur kalmadı.
     */
    const camurAdimi = (x: number, z: number, yan: number, yogunluk: number) => {
      const iz = izler[izSira++ % IZ_SAYISI];
      iz.t = 0;
      iz.mesh.position.set(x + yan * 0.3, 0.045, wz(z));
      iz.mesh.scale.setScalar((0.62 + 0.38 * yogunluk) * (0.85 + Math.random() * 0.3));
      iz.güç = IZ_OPAK * yogunluk;
      (iz.mesh.material as THREE.MeshBasicMaterial).opacity = iz.güç;
      iz.mesh.visible = true;
      const damla = Math.max(1, Math.round(3 * yogunluk));
      for (let i = 0; i < damla; i++) {
        const sp = sicramalar[sicramaSira++ % SICRAMA_SAYISI];
        sp.t = 0;
        sp.mesh.position.set(x + yan * 0.3, 0.2, wz(z));
        sp.mesh.visible = true;
        const a = Math.random() * Math.PI * 2;
        sp.vx = Math.cos(a) * (1.2 + Math.random() * 1.6);
        sp.vz = Math.sin(a) * (1.2 + Math.random() * 1.6);
        sp.vy = 2.2 + Math.random() * 2.2;
      }
    };

    /** İz ve damlaları yaşlandır — her karede bir kez. */
    const camurGuncelle = (dt: number) => {
      for (const iz of izler) {
        if (!iz.mesh.visible) continue;
        iz.t += dt;
        if (iz.t >= IZ_OMRU) { iz.mesh.visible = false; continue; }
        /**
         * ⚠️ SOLMA GECİKMELİ (ilk %65 tam koyulukta durur).
         * Doğrusal solmada ZAMAN gradyanı, ADIM gradyanını bastırıyordu:
         * ilk iz hem EN KOYU hem EN ESKİ olduğu için en çok soluyor, sonuçta
         * bütün izler birbirine benziyordu. Oysa istenen "ilk adım koyu,
         * sonrakiler açık". İz önce olduğu gibi durur, sonra kaybolur —
         * böylece adım adım açılma ekranda okunur.
         */
        const y0 = iz.t / IZ_OMRU;
        const k = y0 < 0.65 ? 1 : 1 - (y0 - 0.65) / 0.35;
        (iz.mesh.material as THREE.MeshBasicMaterial).opacity = iz.güç * k;
      }
      for (const sp of sicramalar) {
        if (!sp.mesh.visible) continue;
        sp.t += dt;
        sp.vy -= 11 * dt;
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.z += sp.vz * dt;
        if (sp.mesh.position.y <= 0.06 || sp.t > 1.2) sp.mesh.visible = false;
      }
    };

    const addHammer = (z: number, x: number, sp: number, t0: number) => {
      // Direk SABİTTİR — pivotun çocuğu olursa çekiçle birlikte döner ve
      // ekranın ortasında dönen dev bir sütun gibi görünür.
      const post = new THREE.Mesh(postGeo, matPost);
      post.position.set(x, 2.3, wz(z));
      scene.add(post);
      const pivot = new THREE.Group();
      pivot.position.set(x, 2.6, wz(z));
      const arm = new THREE.Mesh(hammerArmGeo, matPost);
      arm.position.set(0, 0, 3.5);
      pivot.add(arm);
      const head = new THREE.Mesh(hammerHeadGeo, matHammer);
      head.position.set(0, 0, 6.9);
      pivot.add(head);
      // Düz turuncu kutu "duvar" gibi duruyordu; iki uçtaki koyu bant onu
      // ÇEKİÇ olarak okutuyor ve dönerken hangi yöne savurduğu belli oluyor.
      for (const s of [-1, 1]) {
        const band = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.55, 3.35, 2.55)),
          track(new THREE.MeshLambertMaterial({ color: 0xc2410c })),
        );
        band.position.set(s * 2.1, 0, 6.9);
        pivot.add(band);
      }
      scene.add(pivot);
      obstacles.push({ kind: "hammer", z, x, t: t0, sp, arm: 6.9, head: pivot });
    };
    const addPendulum = (z: number, x: number, sp: number, amp: number, t0: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 8.4, wz(z));
      const rope = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, 6.4, 8)), matPost);
      rope.position.y = -3.2;
      pivot.add(rope);
      const ball = new THREE.Mesh(ballGeo, matBall);
      ball.position.y = -6.4;
      pivot.add(ball);
      scene.add(pivot);
      obstacles.push({ kind: "pendulum", z, x, t: t0, sp, amp, head: pivot });
    };
    const addSpinner = (z: number, sp: number, t0: number) => {
      const g = new THREE.Group();
      g.position.set(0, 0.9, wz(z));
      const bar = new THREE.Mesh(barGeo, matBar);
      g.add(bar);
      const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.6, 0.6, 1.8, 12)), matPost);
      cap.position.y = -0.5;
      g.add(cap);
      scene.add(g);
      obstacles.push({ kind: "spinner", z, t: t0, sp, len: 8.5, bar: g });
    };
    const addRoller = (z: number, sp: number, span: number, t0: number) => {
      const m = new THREE.Mesh(rollerGeo, matRoll);
      m.rotation.z = Math.PI / 2;
      m.position.set(0, 1.1, wz(z));
      scene.add(m);
      obstacles.push({ kind: "roller", z, t: t0, sp, span, body: m });
    };
    const addMud = (z: number, x: number, w: number, d: number) => {
      const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.14, d)), matMud);
      m.position.set(x, 0.06, wz(z));
      scene.add(m);
      obstacles.push({ kind: "mud", z, x, w, d });
    };

    // ---- 11-15. bölümlerin engelleri ----
    /**
     * KAPANAN DUVARLAR: iki yumuşak duvar yandan ortaya kayar, geri açılır.
     * Kural öğretilebilir ve görünür: "duvarlar kapanıyor → ortada kal ya da
     * zıpla". Boşluk en darda bile (2 × KAPI_MIN = 3 birim) karakterin
     * gövdesinden (≈1.5) geniş — ortadaki çocuk HİÇBİR ZAMAN sıkışmaz.
     * Duvar birim kutu; genişliği `scale.x` ile (her karede yeni geometri yok).
     */
    const kapiGeo = track(new THREE.BoxGeometry(1, 2.2, 1.2));
    const kapiMat = track(new THREE.MeshLambertMaterial({ color: 0xf43f5e }));
    const kapiUstGeo = track(new THREE.BoxGeometry(1, 0.32, 1.36));
    const kapiUstMat = track(new THREE.MeshLambertMaterial({ color: 0xfde047 }));
    const aciklik = (o: { t: number; sp: number }) =>
      KAPI_MIN + (KAPI_MAX - KAPI_MIN) * (0.5 + 0.5 * Math.sin(o.t * o.sp));
    const kapiYerlestir = (o: { t: number; sp: number; sol: THREE.Object3D; sag: THREE.Object3D }) => {
      const g = aciklik(o);
      const w = ROAD_HALF - g;
      o.sol.scale.x = w; o.sol.position.x = -(g + w / 2);
      o.sag.scale.x = w; o.sag.position.x = g + w / 2;
    };
    const addKapi = (z: number, sp: number, t0: number) => {
      const yan = () => {
        const grp = new THREE.Group();
        const duvar = new THREE.Mesh(kapiGeo, kapiMat);
        duvar.position.y = 1.1;
        const ust = new THREE.Mesh(kapiUstGeo, kapiUstMat);
        ust.position.y = 2.3;
        grp.add(duvar, ust);
        grp.position.z = wz(z);
        scene.add(grp);
        return grp;
      };
      const o = { kind: "kapi" as const, z, t: t0, sp, sol: yan(), sag: yan() };
      kapiYerlestir(o);
      obstacles.push(o);
    };
    /**
     * ZIPLATAN MANTAR: sabit durur; değeni YANA sektirir (takla YOK — ceza
     * değil, "boing"). Şapka benekli; vurulunca şişip söner.
     */
    const benekCv = document.createElement("canvas");
    benekCv.width = benekCv.height = 64;
    {
      const g = benekCv.getContext("2d")!;
      g.fillStyle = "#ef4444"; g.fillRect(0, 0, 64, 64);
      g.fillStyle = "#ffffff";
      for (const [x, y, r] of [[12, 14, 6], [40, 10, 5], [28, 36, 7], [54, 40, 5], [10, 50, 5], [46, 58, 4]]) {
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
    }
    const benekTex = track(new THREE.CanvasTexture(benekCv));
    benekTex.colorSpace = THREE.SRGBColorSpace;
    const tamponSapGeo = track(new THREE.CylinderGeometry(0.55, 0.7, 1.4, 12));
    const tamponBasGeo = track(new THREE.SphereGeometry(TAMPON_R, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55));
    const tamponSapMat = track(new THREE.MeshLambertMaterial({ color: 0xfef3c7 }));
    const tamponBasMat = track(new THREE.MeshLambertMaterial({ map: benekTex }));
    const addTampon = (z: number, x: number) => {
      const grp = new THREE.Group();
      const sap = new THREE.Mesh(tamponSapGeo, tamponSapMat);
      sap.position.y = 0.7;
      const bas = new THREE.Mesh(tamponBasGeo, tamponBasMat);
      bas.position.y = 1.15;
      grp.add(sap, bas);
      grp.position.set(x, 0, wz(z));
      scene.add(grp);
      obstacles.push({ kind: "tampon", z, x, t: 0, body: grp, vurus: 0 });
    };
    /** TRAMBOLİN: engel değil ödül — basanı havaya fırlatır. */
    const tramCv = document.createElement("canvas");
    tramCv.width = tramCv.height = 128;
    {
      const g = tramCv.getContext("2d")!;
      g.fillStyle = "#0ea5e9"; g.fillRect(0, 0, 128, 128);
      g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 6;
      for (const r of [22, 42]) { g.beginPath(); g.arc(64, 64, r, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = "#fde047";
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 ? 7 : 16, a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const x = 64 + Math.cos(a) * rr, y = 64 + Math.sin(a) * rr;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath(); g.fill();
    }
    const tramTex = track(new THREE.CanvasTexture(tramCv));
    tramTex.colorSpace = THREE.SRGBColorSpace;
    const tramGeo = track(new THREE.CylinderGeometry(TRAMBOLIN_R, TRAMBOLIN_R, 0.3, 24));
    const tramMat = track(new THREE.MeshLambertMaterial({ map: tramTex }));
    const tramKenarGeo = track(new THREE.TorusGeometry(TRAMBOLIN_R, 0.2, 8, 28));
    const tramKenarMat = track(new THREE.MeshLambertMaterial({ color: 0xfacc15 }));
    const addTrambolin = (z: number, x: number) => {
      const grp = new THREE.Group();
      const yuz = new THREE.Mesh(tramGeo, tramMat);
      yuz.position.y = 0.2;
      const kenar = new THREE.Mesh(tramKenarGeo, tramKenarMat);
      kenar.rotation.x = Math.PI / 2;
      kenar.position.y = 0.36;
      grp.add(yuz, kenar);
      grp.position.set(x, 0, wz(z));
      scene.add(grp);
      obstacles.push({ kind: "trambolin", z, x, t: 0, body: yuz, esneme: 0 });
    };

    // ---------- soru kapıları ----------
    // Mod bölüm başında bir kez okunur; ortasında Ayarlar değişse bile
    // kapıların anlamı değişmesin.
    const askMode = oyunAskModu();
    askModeRef.current = askMode;
    const pool = gamePool();
    const gates: Gate[] = [];
    const panelGeo = track(new THREE.PlaneGeometry(5, 5));
    const doorFrameGeo = track(new THREE.BoxGeometry(0.6, 6.6, 0.6));
    const gateTopGeo = track(new THREE.BoxGeometry(ROAD_HALF * 2, 0.7, 0.7));
    const matFrame = track(new THREE.MeshLambertMaterial({ color: 0x0f766e }));
    // ⚠️ Panolar BAŞTAN dokulu (`yerTutucuDoku`): `map: null` ile kurulunca ön
    // derleme dokusuz programı derliyor, ilk kapı silahlanınca dokulu program
    // yarış BAŞINDA senkron derleniyordu (ölçüldü, `_sahneHazirlik.ts`).
    // Grup silahlanana kadar görünmez; doku `armGate`te değişir.
    const yerTutucu = track(yerTutucuDoku());
    // Kapı dokuları karede bir tane GPU'ya yüklenir; sıra boşalana kadar kapı gizli.
    const dokular = dokuSirasi(renderer, scene, () => renderer.render(scene, camera));
    // Kapının SORUSU burada seçilmez — bkz. armGate. Bölüm başında bütün
    // kapılara birden soru dağıtılırsa SRS durumu hiç değişmediği için
    // pickNextGameItem her seferinde AYNI harfi (müfredatın ilk görülmemiş
    // harfi = Elif) döndürüyordu; çocuk bütün bölüm boyunca tek harf görüyordu.
    const addGate = (z: number) => {
      if (pool.length < 3) return;
      const panels: THREE.Mesh[] = [];
      const g = new THREE.Group();
      g.position.z = wz(z);
      const top = new THREE.Mesh(gateTopGeo, matFrame);
      top.position.y = 6.6;
      g.add(top);
      for (let i = 0; i < 4; i++) {
        const post = new THREE.Mesh(doorFrameGeo, matFrame);
        post.position.set(-ROAD_HALF + (i / 3) * ROAD_HALF * 2, 3.3, 0);
        g.add(post);
      }
      for (let i = 0; i < 3; i++) {
        const px = -ROAD_HALF + (i + 0.5) * (ROAD_HALF * 2 / 3);
        const mat = track(new THREE.MeshBasicMaterial({
          map: yerTutucu, transparent: true, side: THREE.DoubleSide,
        }));
        const p = new THREE.Mesh(panelGeo, mat);
        p.position.set(px, 3.1, 0);
        g.add(p);
        panels.push(p);
      }
      // "Tabela" modunda glif kapının ÜSTÜNDE asılı durur; şıklar aşağıda
      // yazılı adlardır. Diğer modlarda hiç oluşturulmaz.
      let topPanel: THREE.Mesh | null = null;
      if (askMode === "ustte") {
        const tm = track(new THREE.MeshBasicMaterial({ map: yerTutucu, transparent: true, side: THREE.DoubleSide }));
        topPanel = new THREE.Mesh(track(new THREE.PlaneGeometry(4.4, 4.4)), tm);
        topPanel.position.set(0, 9.6, 0);
        g.add(topPanel);
      }
      g.visible = false;   // sorusu dağıtılana kadar boş pano gösterme
      scene.add(g);
      gates.push({
        z, target: null, options: [], tries: 0, done: false, said: 0,
        botDone: new Set(), panels, group: g, topPanel, mode: askMode,
      });
    };

    // Kapıya SIRASI GELİNCE soru dağıt. Bir önceki kapı cevaplanıp
    // recordGameAnswer çalıştıktan sonra çağrıldığı için SRS durumu güncel:
    // seviye/aciliyet/karışıklık ısısı hesaba katılır ve harf gerçekten değişir.
    // "Öğret" modu kapıları İKİŞERLİ kullanır: önce ÖĞRETME kapısı (üç şerit
    // de aynı harf, geçerken adını söyler), hemen ardından AYNI harfin klasik
    // SINAMA kapısı.
    const armGate = (g: Gate) => {
      const target = pickNextGameItem(pool) || pool[0];
      // ⚠️ PARTİ'DE ŞIK SAYISI HEP 3. Yarışı'nda şimşek modu 2 şıkka iniyor
      // (orta şerit çapraz taralı plakayla kapanıyor), ama burada şeritler
      // parkurun kendisi — kapatılan şerit engel gibi görünüp çocuğu
      // yanıltıyor. Burada şimşek de 3 yazılı şıkla sorulur.
      const yeniMod = yaziliSik(g.mode) && okunurAd(target) !== null;
      const wrongs = yeniMod
        ? pickNameWrongs(pool, target, 2, { zorluk: adZorlugu(getGameItemLevel(target)) })
        : pickWrongs(pool, target, 2);
      if (wrongs.length < 2) {
        // Yeni modda yeterli ad bulunamadı → klasiğe düş, kapı boşa gitmesin.
        const kw = pickWrongs(pool, target, 2);
        if (kw.length < 2) { g.done = true; return; }
        g.mode = "klasik";
        g.options = shuffle([target, ...kw]);
      } else {
        g.options = shuffle([target, ...wrongs]);
      }
      g.target = target;
      g.tries = 0;
      preloadItems([target]);   // soru çalana kadar dosya inmiş olsun
      // Pano dokuları BURADA çizilmez: sıraya girer, karede biri çizilip GPU'ya
      // yüklenir (`dokuSirasi`); kapı hepsi bitene kadar gizli kalır.
      const yazili = yaziliSik(g.mode);
      g.panels.forEach((p, i) => {
        const m = p.material as THREE.MeshBasicMaterial;
        const sik = g.options[i];
        m.color.set(0xffffff);
        dokular.ekle(p, () => (yazili
          ? track(wordTexture(okunurAd(sik) ?? "?"))
          : track(letterTexture(sik.emoji ?? "?"))));
      });
      if (g.topPanel) {
        dokular.ekle(g.topPanel, () => track(letterTexture(target.emoji ?? "?")));
        g.topPanel.visible = g.mode === "ustte";
      }
    };

    // ---------- parkur dizilimi (bölüm reçetesinden prosedürel) ----------
    // Ritim: uzun engel bölümü → soru kapısı → uzun engel bölümü …
    // Kapılar parkurun İKİ UCUNA YAYILIR (eşit parçalara bölmek yerine):
    // aralarında PROMPT_LEAD'den fazla mesafe kalması şart, yoksa bir kapıyı
    // geçer geçmez sonrakinin sesi çalıp çocuk hiç nefes alamıyor.
    const gateZs: number[] = kapiZleri(def);
    const nearGate = (z: number) =>
      gateZs.some((gz) => z <= gz ? gz - z < GATE_CLEAR_BEFORE : z - gz < GATE_CLEAR_AFTER);

    let ki = 0;
    for (let z = 34; z < TRACK_LEN - 24; z += def.gap) {
      if (nearGate(z)) continue;
      const kind = def.kinds[ki % def.kinds.length];
      ki++;
      // Yön/faz çeşitliliği: aynı engel hep aynı taraftan gelmesin
      const side = ki % 2 ? -1 : 1;
      const dir = ki % 3 ? 1 : -1;
      const t0 = (ki * 0.7) % 3;
      // ⚠️ ZORLUK BÖLÜMÜN ÜSTÜNE BİNER: 10 bölümün kendi hız merdiveni
      // (0.8 → 1.6) korunur, zorluk o merdiveni topluca kaydırır.
      const sp = def.speed * zorlukAyari().baslangic;
      if (kind === "hammer") addHammer(z, side * 4.0, dir * 1.9 * sp, t0);
      else if (kind === "pendulum") addPendulum(z, side * 4.0, dir * 1.9 * sp, 5.8, t0);
      else if (kind === "spinner") addSpinner(z, dir * 2.2 * sp, t0);
      else if (kind === "roller") addRoller(z, dir * 1.7 * sp, 7.2, t0);
      // Kapanma temposu hız çarpanıyla artar: 1.6'da ~1.9 sn'lik tam döngü.
      else if (kind === "kapi") addKapi(z, 2.1 * sp, t0);
      // İki mantar çapraz: ortada ve kenarda her zaman geçilecek yer kalır.
      else if (kind === "tampon") { addTampon(z - 3, side * 3.2); addTampon(z + 4, -side * 3.6); }
      else if (kind === "trambolin") addTrambolin(z, side * 3.4);
      else addMud(z, side * 3.4, 7, 7);
    }
    for (const gz of gateZs) addGate(gz);

    obsRef.current = obstacles;
    gatesRef.current = gates;

    // ---------- bitiş: taç + damalı çizgi ----------
    const finishG = new THREE.Group();
    finishG.position.z = wz(FINISH_Z);
    for (let i = 0; i < 13; i++) {
      const q = new THREE.Mesh(
        track(new THREE.BoxGeometry(ROAD_HALF * 2 / 13, 0.06, 1.4)),
        track(new THREE.MeshLambertMaterial({ color: i % 2 ? 0x111827 : 0xffffff })),
      );
      q.position.set(-ROAD_HALF + (i + 0.5) * (ROAD_HALF * 2 / 13), 0.05, 0);
      finishG.add(q);
    }
    const crownCv = document.createElement("canvas");
    crownCv.width = 256; crownCv.height = 256;
    const cg = crownCv.getContext("2d")!;
    cg.font = "200px serif"; cg.textAlign = "center"; cg.textBaseline = "middle";
    cg.fillText("👑", 128, 138);
    const crown = new THREE.Mesh(
      track(new THREE.PlaneGeometry(4, 4)),
      track(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(crownCv), transparent: true })),
    );
    crown.position.set(0, 4.4, 0.2);
    finishG.add(crown);
    scene.add(finishG);

    // ---------- yarışmacılar ----------
    // Fall Guys "fasulye" karakteri: kapsül gövde + çizilmiş sevimli yüz +
    // sallanan kollar/bacaklar + kostüm şapkası. Kollar ve bacaklar ayrı
    // düğümlerde tutulur ki koşarken zıt fazda sallansınlar.
    const bodyGeo = track(new THREE.CapsuleGeometry(0.75, 1.05, 6, 16));
    const limbGeo = track(new THREE.CapsuleGeometry(0.21, 0.42, 5, 10));
    const legGeo = track(new THREE.CapsuleGeometry(0.23, 0.3, 5, 10));
    const footGeo = track(new THREE.SphereGeometry(0.28, 10, 8));
    const faceGeo = track(new THREE.PlaneGeometry(1.15, 1.15));
    // Bere (yarım küre) — koni + torus "kavanoz kapağı" gibi duruyordu;
    // yarım küre bere hem daha sevimli hem gövdeden net ayrılıyor.
    const hatGeo = track(new THREE.SphereGeometry(0.66, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52));
    const hatBrimGeo = track(new THREE.TorusGeometry(0.63, 0.11, 8, 18));
    const shadowGeo = track(new THREE.CircleGeometry(0.8, 18));
    const shadowMat = track(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.2 }));
    const faceMat = track(new THREE.MeshBasicMaterial({ map: faceTexture(), transparent: true }));
    const skinMat = track(new THREE.MeshLambertMaterial({ color: 0xfde68a }));

    const makeRacer = (id: number, name: string, color: number, isPlayer: boolean, homeX: number): Racer => {
      const group = new THREE.Group();
      const mat = track(new THREE.MeshLambertMaterial({ color }));

      // gövde (yüz + şapka onunla birlikte eğilir)
      const body = new THREE.Group();
      body.position.y = 1.25;
      const torso = new THREE.Mesh(bodyGeo, mat);
      body.add(torso);
      // Koşu yönü -Z olduğu için yüz de -Z'ye bakar (kamera arkada, +Z'de).
      // Düzlem gövdenin DIŞINDA durmalı: kapsülün içine gömülünce arkadan
      // bakıldığında gözler/ağız gövdeden sızıyordu.
      const face = new THREE.Mesh(faceGeo, faceMat);
      face.position.set(0, 0.28, -0.79);
      face.rotation.y = Math.PI;
      body.add(face);
      // Alt yarı koyu = "şort": kamera hep ARKADAN baktığı için karakterin
      // sevimliliği yüzden değil siluetten okunmalı (kostüm + şapka + kuyruk).
      const shorts = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.76, 16, 10, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48)),
        track(new THREE.MeshLambertMaterial({ color: new THREE.Color(color).multiplyScalar(0.62) })),
      );
      shorts.position.y = -0.5;
      shorts.scale.set(1.02, 1.0, 1.02);
      body.add(shorts);
      // kuyruk ponponu (arkadan görünen tek "sevimli" detay)
      const tail = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.22, 10, 8)),
        track(new THREE.MeshLambertMaterial({ color: 0xfffbeb })),
      );
      tail.position.set(0, -0.35, 0.78);   // kuyruk ARKADA = +Z (koşu yönü -Z)
      body.add(tail);
      // Bere gövdenin tepesine oturur (kapsül üstü ≈ 1.28); kenar bandı ve
      // ponpon kontrast renkte ki arkadan bakınca "kostüm" olarak okunsun.
      const trimMat = track(new THREE.MeshLambertMaterial({ color: 0xfffbeb }));
      const hat = new THREE.Mesh(hatGeo, mat);
      hat.position.y = 1.12;
      body.add(hat);
      const brim = new THREE.Mesh(hatBrimGeo, trimMat);
      brim.rotation.x = Math.PI / 2;
      brim.position.y = 1.14;
      body.add(brim);
      const pom = new THREE.Mesh(track(new THREE.SphereGeometry(0.23, 10, 8)), trimMat);
      pom.position.y = 1.82;
      body.add(pom);
      group.add(body);

      // kollar
      const arms: THREE.Object3D[] = [];
      for (const s of [-1, 1]) {
        const a = new THREE.Group();
        a.position.set(s * 0.82, 1.5, 0);
        const limb = new THREE.Mesh(limbGeo, skinMat);
        limb.position.y = -0.38;
        limb.rotation.z = s * 0.18;
        a.add(limb);
        group.add(a);
        arms.push(a);
      }
      // bacaklar (ayakkabılı)
      /**
       * ⚠️ AYAKLARA AYRI MALZEME: ayakkabılar gövdeyle aynı `mat`'i
       * paylaşıyordu; çamuru boyamak için o malzemeyi karartmak gövdeyi ve
       * bereyi de karartırdı. Ayrı bir kopya (aynı renkle başlar) yalnız
       * ayakları çamura bulamayı mümkün kılıyor. Bacak derisi de aynı
       * malzemeyi alır — çamur ayakkabıdan bileğe çıkar.
       */
      const ayakMat = track(new THREE.MeshLambertMaterial({ color }));
      const ayakDeriMat = track(new THREE.MeshLambertMaterial({ color: skinMat.color.getHex() }));
      const legs: THREE.Object3D[] = [];
      for (const s of [-1, 1]) {
        const l = new THREE.Group();
        l.position.set(s * 0.3, 0.58, 0);
        const limb = new THREE.Mesh(legGeo, ayakDeriMat);
        limb.position.y = -0.22;
        l.add(limb);
        const foot = new THREE.Mesh(footGeo, ayakMat);
        foot.scale.set(1, 0.62, 1.35);
        foot.position.set(0, -0.48, -0.1);   // ayak ucu ileri = -Z
        l.add(foot);
        group.add(l);
        legs.push(l);
      }

      const sh = new THREE.Mesh(shadowGeo, shadowMat);
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.03;
      group.add(sh);
      // depthTest AÇIK: kapalıyken etiketler duvarların/karakterlerin önüne
      // basılıp ekranı kaplıyordu. Küçük ve yüksekte dursunlar.
      const tag = new THREE.Sprite(track(new THREE.SpriteMaterial({
        map: nameTexture(name, isPlayer ? "#065f46" : "#334155"),
        transparent: true,
      })));
      tag.scale.set(1.9, 0.47, 1);
      tag.position.y = isPlayer ? 4.3 : 3.5;
      group.add(tag);
      if (isPlayer) {
        // Kalabalıkta çocuk kendi karakterini anında bulsun: başının hemen
        // üstünde zıplayan yeşil ok. Ok ile kafa arasındaki boşluk küçük
        // olmalı, yoksa ok havada bağımsız bir nesne gibi duruyor; isim
        // tabelası da okun ÜSTÜNE alınır ki birbirini örtmesinler.
        const arrow = new THREE.Mesh(
          track(new THREE.ConeGeometry(0.42, 0.85, 4)),
          track(new THREE.MeshBasicMaterial({ color: 0x16a34a })),
        );
        arrow.rotation.x = Math.PI;
        arrow.position.y = 3.35;
        arrow.name = "marker";
        group.add(arrow);
      }
      // Işık aurası — güç kazanınca/aktifken açılır. Çocuk gücü aldığını
      // yazıyı okumadan, sadece karakterin parlamasından anlar.
      let aura: THREE.Mesh | null = null;
      if (isPlayer) {
        aura = new THREE.Mesh(
          track(new THREE.SphereGeometry(1.55, 18, 14)),
          track(new THREE.MeshBasicMaterial({
            color: 0xffffff, transparent: true, opacity: 0,
            blending: THREE.AdditiveBlending, depthWrite: false,
          })),
        );
        aura.position.y = 1.3;
        aura.visible = false;
        group.add(aura);
      }
      scene.add(group);
      return {
        id, name, isPlayer, z: 0, x: homeX, y: 0, vy: 0,
        boostT: 0, mudT: 0, netT: 0, hitT: 0, graceT: 0, shieldT: 0, glowT: 0, spEfektif: BASE_SPEED,
        itmeVx: 0, itmeT: 0,
        // Bot becerisi YALNIZ engelden kaçmadır (kapı seçimi rastgele —
        // kullanıcı şartı). Zorlukta botlar daha az takılır.
        dodge: isPlayer ? 1 : Math.min(1, (def.botSkill[0] + Math.random() * (def.botSkill[1] - def.botSkill[0])) * zorlukAyari().baslangic),
        targetX: homeX, homeX, gateChoice: null, finished: null,
        hop: Math.random() * 6, group, body,
        legs: legs as [THREE.Object3D, THREE.Object3D],
        arms: arms as [THREE.Object3D, THREE.Object3D],
        bodyMat: mat, aura,
        ayakMat, ayakDeriMat,
        ayakRenk: new THREE.Color(color),
        ayakDeriRenk: new THREE.Color(skinMat.color.getHex()),
      };
    };

    const racers: Racer[] = [makeRacer(0, partiMetni("sen"), PLAYER_COLOR, true, 0)];
    // Botlara ayrı seyir şeritleri: ORTA ŞERİT oyuncunun — bot oraya park
    // ederse çocuk kendi karakterini bulamıyor (üst üste biniyorlar).
    const BOT_LANES = [-7.4, -4.4, 4.4, 7.4, -2.6];
    for (let i = 0; i < RACERS - 1; i++) {
      racers.push(makeRacer(i + 1, BOT_NAMES[i], BOT_COLORS[i], false, BOT_LANES[i]));
      racers[i + 1].z = -1.6 - 1.1 * i;   // başlangıç ızgarası: oyuncunun hafif gerisinde
    }
    racersRef.current = racers;
    powerRef.current = null;
    statsRef.current = { correct: 0, wrong: 0 };
    netsRef.current = [];

    const netGeo = track(new THREE.SphereGeometry(0.45, 10, 8));
    const netMat = track(new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }));

    // ---------- yeniden boyutlandırma ----------
    const resize = () => {
      const w = wrap.clientWidth || window.innerWidth;
      const h = wrap.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize);

    // ---------- hyper-casual sürükleme kontrolü ----------
    // Parmağını basılı tutup sağa/sola KAYDIRIR, karakter parmağı takip eder.
    // Subway Surfers gibi "swipe = şerit atla" DEĞİL: hareket sürekli, çocuk
    // istediği noktaya milimetrik gidebilir. Kısa dokunuş (kaydırmadan) = ZIPLA.
    let dragId: number | null = null;
    let dragStartPx = 0;
    let dragStartX = 0;
    let dragMoved = false;
    let dragDownAt = 0;
    /** Ekran pikseli → yol birimi. Ekranın yarısını kaydırmak yolun yarısını geçirir. */
    const pxToUnits = () => (ROAD_HALF * 2.2) / Math.max(1, wrap.clientWidth);

    const onDown = (e: PointerEvent) => {
      if (dragId !== null) return;
      dragId = e.pointerId;
      dragStartPx = e.clientX;
      dragStartX = racersRef.current[0]?.x ?? 0;
      dragMoved = false;
      dragDownAt = performance.now();
      ctrlRef.current.dragX = dragStartX;
    };
    const onMove = (e: PointerEvent) => {
      if (dragId !== e.pointerId) return;
      const dpx = e.clientX - dragStartPx;
      if (Math.abs(dpx) > 8) dragMoved = true;
      ctrlRef.current.dragX = Math.max(-ROAD_HALF + 0.7, Math.min(ROAD_HALF - 0.7, dragStartX + dpx * pxToUnits()));
    };
    const onUp = (e: PointerEvent) => {
      if (dragId !== e.pointerId) return;
      dragId = null;
      ctrlRef.current.dragX = null;
      // kaydırmadan kısa dokunuş → zıpla (ayrı düğmeye basmaya gerek yok)
      if (!dragMoved && performance.now() - dragDownAt < 260) ctrlRef.current.jump = true;
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    // ---------- yardımcılar ----------
    const player = racers[0];
    // 🧪 YALNIZ GELİŞTİRMEDE: yarış başı ölçümü (`tools/perf/baslangic3b.cjs`)
    // sayım/yarış durumunu, doğan programları ve kapıların silahlanmasını okur.
    if (import.meta.env.DEV) {
      (window as unknown as { __parti?: unknown }).__parti = { renderer, ctrl: ctrlRef.current, gates, player };
    }
    const laneOf =(x: number) => Math.max(0, Math.min(2, Math.floor(((x + ROAD_HALF) / (ROAD_HALF * 2)) * 3)));
    const laneX = (i: number) => -ROAD_HALF + (i + 0.5) * (ROAD_HALF * 2 / 3);

    /** Çekiç/sarkaç/çubuk vurdu mu? Vurulan takla atar, geri kayar. */
    const knock = (r: Racer, push: number) => {
      // Takla sırasında VE hemen sonrasındaki dokunulmazlıkta çarpma yok
      // (yoksa dönen çubuk çocuğu döngüye sokuyor — bkz. Racer.graceT).
      if (r.hitT > 0 || r.graceT > 0) return;
      if (r.shieldT > 0) {           // 🛡️ kalkan: engel çarpmaz, sadece ışık
        if (r.isPlayer) { playSfx("coin"); r.glowT = Math.max(r.glowT, 0.3); }
        return;
      }
      r.hitT = HIT_TIME;
      r.graceT = HIT_TIME + GRACE_TIME;
      r.z = Math.max(0, r.z - push);
      r.vy = 5.5;
      r.y = Math.max(r.y, 0.1);
      r.boostT = 0;
      if (r.isPlayer) {
        playSfx("stomp");
        showFlash(partiMetni("takla"), false);
        // ⚠️ ÖNCE DUR, SONRA SARS (Vlambeer): takla zaten 1 sn sürüyor, bu
        // yüzden burada DONMA yok — sarsıntı + görüş açısı darbesi vuruşun
        // ağırlığını taşıyor. Travma karesiyle sönümlenir (gameFeel.ts).
        sarsinti.ekle(0.9);
      }
    };

    /**
     * Engelin şu anki tehlike merkezi — MANTIKSAL koordinatta (z artan).
     * Çekiç kolu sahnede lokal +Z'de duruyor ama sahne -Z'ye kurulu olduğu
     * için mantıksal z'de İŞARET TERSTİR (`- cos(a)`); `clear` ise engelin
     * üstünden zıplayarak geçmek için gereken yükseklik.
     */
    const hazardOf = (o: Obstacle): { x: number; z: number; r: number; clear: number } | null => {
      if (o.kind === "hammer") {
        const a = o.t * o.sp;
        return { x: o.x + Math.sin(a) * o.arm, z: o.z - Math.cos(a) * o.arm, r: 2.7, clear: HAMMER_CLEAR };
      }
      if (o.kind === "pendulum") {
        return { x: o.x + Math.sin(o.t * o.sp) * o.amp, z: o.z, r: 2.4, clear: PEND_CLEAR };
      }
      if (o.kind === "spinner") {
        return { x: 0, z: o.z, r: 0, clear: JUMP_CLEAR };   // çubuk yolu keser → zıpla
      }
      if (o.kind === "roller") {
        return { x: Math.sin(o.t * o.sp) * o.span, z: o.z, r: 2.3, clear: ROLLER_CLEAR };
      }
      // Mantar yalnız BOTLARIN kaçınması için (çarpışması aşağıda ayrı: takla değil sekme).
      if (o.kind === "tampon") return { x: o.x, z: o.z, r: TAMPON_R + 0.8, clear: 2.6 };
      return null;
    };

    const collide = (r: Racer, dt: number) => {
      let inMud = false;
      for (const o of obsRef.current) {
        // Kaba eleme: çekiç kolu 6.9 uzunlukta, kafa yarıçapı 2.7 → merkez
        // mesafesi 12'ye kadar hâlâ değebilir.
        if (Math.abs(o.z - r.z) > 12) continue;
        if (o.kind === "mud") {
          if (Math.abs(r.x - o.x) < o.w / 2 && Math.abs(r.z - o.z) < o.d / 2 && r.y < 0.5) inMud = true;
          continue;
        }
        if (o.kind === "trambolin") {
          // Yere İNERKEN (vy ≤ 0) basılırsa fırlatır; havadayken tetiklenmez.
          const dx = r.x - o.x, dz = r.z - o.z;
          if (r.y < 0.3 && r.vy <= 0 && r.hitT <= 0 && dx * dx + dz * dz < TRAMBOLIN_R * TRAMBOLIN_R) {
            r.vy = JUMP_V * TRAMBOLIN_V;
            r.y = Math.max(r.y, 0.05);
            o.esneme = 1;
            if (r.isPlayer) sfx("yay");
          }
          continue;
        }
        if (o.kind === "kapi") {
          // Duvar kalınlığı 1.2: yalnız o şeritteyken ve yerdeyken değer.
          if (Math.abs(r.z - o.z) > 0.95 || r.y >= KAPI_CLEAR) continue;
          if (Math.abs(r.x) > aciklik(o) - 0.55) knock(r, 2.4);
          continue;
        }
        if (o.kind === "tampon") {
          // ⚠️ TAKLA YOK: mantar CEZA değil sekme. Yanal hız verilir (bir
          // karede ışınlama değil — çocuk sekmeyi GÖRSÜN), tekrar tetiklenmesin
          // diye kısa bekleme. Kalkan varken hiçbir engel dokunmaz.
          if (r.y >= 2.6 || r.itmeT > 0 || r.shieldT > 0) continue;
          const dx = r.x - o.x, dz = r.z - o.z;
          const rr = TAMPON_R + 0.6;
          if (dx * dx + dz * dz < rr * rr) {
            r.itmeVx = (dx >= 0 ? 1 : -1) * TAMPON_ITIS;
            r.itmeT = 0.45;
            if (r.y < 0.3) r.vy = Math.max(r.vy, 6.5);
            o.vurus = 1;
            if (r.isPlayer) { sfx("yay"); sarsinti.ekle(0.35); }
          }
          continue;
        }
        const hz = hazardOf(o);
        if (!hz) continue;
        if (o.kind === "spinner") {
          // Alçak dönen çubuk. Nokta–doğru parçası mesafesi ile ölçülür:
          // yaklaşık "kutu" testi çubuk çapraz dururken yanlış yerde vuruyordu.
          // Zıplayan (y > JUMP_CLEAR) çocuk temiz geçer — basit, öğretilebilir kural.
          if (r.y >= JUMP_CLEAR) continue;
          // Çubuk lokal X'te uzanır, rotation.y = a. Sahne -Z'de kurulu
          // olduğu için mantıksal z bileşeni +sin(a) olur.
          const a = o.t * o.sp;
          const dxa = Math.cos(a), dza = Math.sin(a);
          const px = r.x, pz = r.z - o.z;
          const t = Math.max(-o.len, Math.min(o.len, px * dxa + pz * dza));
          const ex = px - t * dxa, ez = pz - t * dza;
          if (ex * ex + ez * ez < 1.15 * 1.15) knock(r, 2.4);
          continue;
        }
        // Zıplama artık gerçek bir kaçış: her engelin kendi "üstünden geç"
        // eşiği var (çekiç 4.4, sarkaç 4.2, silindir 2.4).
        if (r.y >= hz.clear) continue;
        const dx = r.x - hz.x, dz = r.z - hz.z;
        if (dx * dx + dz * dz < hz.r * hz.r) knock(r, o.kind === "hammer" ? 3.4 : 2.4);
      }
      if (inMud && r.mudT <= 0) r.mudT = 0.35;   // içindeyken sürekli tazelenir
      void dt;
    };

    // ---------- adım ----------
    const step = (dt: number) => {
      camurGuncelle(dt);   // yerdeki izler solar, damlalar düşer
      // engelleri döndür
      for (const o of obsRef.current) {
        if (o.kind === "mud") continue;
        o.t += dt;
        if (o.kind === "hammer") o.head.rotation.y = o.t * o.sp;
        else if (o.kind === "pendulum") o.head.rotation.z = Math.sin(o.t * o.sp) * 0.62;
        else if (o.kind === "spinner") o.bar.rotation.y = o.t * o.sp;
        else if (o.kind === "roller") o.body.position.x = Math.sin(o.t * o.sp) * o.span;
        else if (o.kind === "kapi") kapiYerlestir(o);
        else if (o.kind === "tampon") {
          // Vurulunca şişer (ezilme-uzama hacmi kabaca korur), sonra söner.
          o.vurus = Math.max(0, o.vurus - dt * 3.5);
          const v = o.vurus;
          o.body.scale.set(1 + 0.28 * v, 1 - 0.22 * v, 1 + 0.28 * v);
        } else if (o.kind === "trambolin") {
          o.esneme = Math.max(0, o.esneme - dt * 3);
          o.body.scale.y = 1 - 0.55 * Math.sin(o.esneme * Math.PI);
        }
      }

      // --- ÖZEL GÜÇ kullanımı (tek düğme, taşınan tek güç) ---
      if (ctrlRef.current.usePower) {
        ctrlRef.current.usePower = false;
        const k = powerRef.current;
        if (k && player.finished === null) {
          // ⭐ ancak yerdeyken kullanılabilir; boşa gitmesin diye güç durur
          if (k === "jump" && player.y > 0.02) {
            // yerde değil → gücü harcamadan geç
          } else {
            powerRef.current = null;
            setPower(null);
            if (k === "rocket") {
              player.boostT = ROCKET_TIME;
              playSfx("dove");
              showFlash(partiMetni("roketBildirim"), true);
            } else if (k === "jump") {
              player.vy = JUMP_V * SUPER_JUMP_MUL;
              player.mudT = 0;
              player.hitT = 0;
              playSfx("dove");
              showFlash(partiMetni("ziplamaBildirim"), true);
            } else if (k === "net") {
              const mesh = new THREE.Mesh(netGeo, netMat);
              mesh.position.set(player.x, 1.1, wz(player.z + 1));
              scene.add(mesh);
              netsRef.current.push({ mesh, x: player.x, z: player.z + 1, from: 0 });
              playSfx("coin");
              showFlash(partiMetni("agBildirim"), true);
            } else {
              player.shieldT = SHIELD_TIME;
              player.mudT = 0;
              player.hitT = 0;
              playSfx("dove");
              showFlash(partiMetni("kalkanBildirim"), true);
            }
          }
        }
      }

      // --- normal zıplama ---
      if (ctrlRef.current.jump) {
        ctrlRef.current.jump = false;
        if (player.y <= 0.02 && player.finished === null && player.hitT <= 0) {
          player.vy = JUMP_V;
          playSfx("coin");
        }
      }

      // --- ağlar ilerler ---
      for (let i = netsRef.current.length - 1; i >= 0; i--) {
        const n = netsRef.current[i];
        n.z += 26 * dt;
        n.mesh.position.z = wz(n.z);
        n.mesh.rotation.x += dt * 8;
        let hit = false;
        for (const r of racers) {
          if (r.id === n.from || r.finished !== null) continue;
          if (Math.abs(r.z - n.z) < 1.1 && Math.abs(r.x - n.x) < 1.6) { r.netT = NET_TIME; hit = true; break; }
        }
        if (hit || n.z > player.z + 45) {
          scene.remove(n.mesh);
          netsRef.current.splice(i, 1);
        }
      }

      // --- yarışmacılar ---
      for (const r of racers) {
        if (r.finished !== null) {
          r.group.position.set(r.x, r.y, wz(r.z));
          continue;
        }
        if (r.boostT > 0) r.boostT = Math.max(0, r.boostT - dt);
        if (r.mudT > 0) r.mudT = Math.max(0, r.mudT - dt);
        if (r.netT > 0) r.netT = Math.max(0, r.netT - dt);
        if (r.hitT > 0) r.hitT = Math.max(0, r.hitT - dt);
        if (r.graceT > 0) r.graceT = Math.max(0, r.graceT - dt);
        if (r.shieldT > 0) r.shieldT = Math.max(0, r.shieldT - dt);
        if (r.glowT > 0) r.glowT = Math.max(0, r.glowT - dt);

        // yatay yönelim
        if (r.isPlayer) {
          if (r.hitT <= 0) {
            // Hyper-casual kontrol: parmak ekranda sürüklendikçe karakter
            // ONU TAKİP EDER (şerit atlamalı "swipe" değil — çocuk istediği
            // yere milimetrik gidebilsin). dragX parmağın hedeflediği x'tir;
            // karaktere yumuşatarak yaklaşırız ki takılmalı görünmesin.
            const dx = ctrlRef.current.dragX;
            if (dx !== null) {
              const d = dx - r.x;
              r.x += Math.sign(d) * Math.min(Math.abs(d), STEER * 2.2 * dt);
            } else {
              r.x += ctrlRef.current.dir * STEER * dt;   // klavye (masaüstü)
            }
          }
        } else {
          // Bot: kapıda RASTGELE şerit seçer (kullanıcı şartı — botlar hep
          // doğruyu bulunca çocuk doğru cevap verse bile öne geçemiyordu;
          // artık doğru cevap gerçek bir avantaj). Engellerden kaçma becerisi
          // ayrı tutulur: yarış yine de çekişmeli olsun.
          const g = gatesRef.current.find((gg) => gg.z > r.z - 1 && !gg.botDone.has(r.id));
          if (g && g.z - r.z < 26) {
            if (r.gateChoice !== g.z) {
              r.gateChoice = g.z;
              r.targetX = laneX(Math.floor(Math.random() * 3));
            }
          } else {
            r.targetX = r.homeX;
            // Kapanan duvar yaklaşıyorsa ortaya geç (becerisine göre).
            let ortaya = false;
            for (const o of obsRef.current) {
              if (o.kind !== "kapi") continue;
              const ahead = o.z - r.z;
              if (ahead > 0 && ahead < 16 && Math.random() < r.dodge) { r.targetX = 0; ortaya = true; break; }
            }
            for (const o of obsRef.current) {
              if (ortaya) break;
              if (o.kind === "mud" || o.kind === "spinner") continue;
              const hz = hazardOf(o);
              if (!hz) continue;
              const ahead = hz.z - r.z;
              if (ahead > 0 && ahead < 14 && Math.abs(hz.x - r.x) < 3.0 && Math.random() < r.dodge) {
                r.targetX = hz.x > 0 ? hz.x - 4.2 : hz.x + 4.2;
                break;
              }
            }
          }
          if (r.hitT <= 0) {
            const d = r.targetX - r.x;
            r.x += Math.sign(d) * Math.min(Math.abs(d), STEER * 0.85 * dt);
          }
          // Bot da çubuğu zıplayarak geçer (becerisine göre)
          if (r.y <= 0.02) {
            for (const o of obsRef.current) {
              if (o.kind !== "spinner") continue;
              const ahead = o.z - r.z;
              if (ahead > 0 && ahead < 6.5 && Math.random() < r.dodge) { r.vy = JUMP_V; break; }
            }
          }
        }
        // Zıplatan mantarın verdiği yanal hız sönümlenerek uygulanır.
        if (r.itmeT > 0) r.itmeT = Math.max(0, r.itmeT - dt);
        if (r.itmeVx !== 0) {
          r.x += r.itmeVx * dt;
          r.itmeVx *= Math.exp(-5 * dt);
          if (Math.abs(r.itmeVx) < 0.2) r.itmeVx = 0;
        }
        r.x = Math.max(-ROAD_HALF + 0.7, Math.min(ROAD_HALF - 0.7, r.x));

        // dikey (zıplama)
        if (r.y > 0 || r.vy > 0) {
          r.vy -= GRAVITY * dt;
          r.y += r.vy * dt;
          if (r.y <= 0) { r.y = 0; r.vy = 0; }
        }

        // ileri hız
        let sp = BASE_SPEED;
        if (r.boostT > 0) sp = BOOST_SPEED;
        if (r.mudT > 0 || r.netT > 0) sp = MUD_SPEED;
        if (r.hitT > 0) sp = HIT_SPEED;
        r.spEfektif = sp;   // kamera görüş açısı buna bakar
        r.z += sp * dt;
        r.hop += dt * (r.boostT > 0 ? 17 : 11);

        collide(r, dt);

        /**
         * ⚠️ ÇAMUR YALNIZ OYUNCU İÇİN İZ/SES BIRAKIR: 5 bot da bırakırsa hem
         * ekran çamur içinde kalıyor hem havuz anında tükeniyor; üstelik
         * bilgi çocuğun KENDİ ayağıyla ilgili.
         * ⚠️ Zıplarken iz basılmaz (`y` yerde olmalı) — havada ayak yere
         * değmiyor.
         */
        if (r.isPlayer) {
          if (r.mudT > 0) camurluAdim = IZ_ADIM;
          /**
           * ⚠️ YOĞUNLUK = AYAKTA KALAN ÇAMUR (1 → 0). Çamurun İÇİNDEYKEN her
           * karede tazelendiği için 1'de kalır; çıkınca her adımda azalır.
           * Hem AYAĞIN rengi hem İZİN koyuluğu buna bağlı — "ilk adım koyu,
           * adım attıkça açılıyor" (kullanıcı isteği).
           */
          const yogunluk = camurluAdim / IZ_ADIM;
          // Ayak ve bacak çamura bulanır; gövde ve bere temiz kalır.
          r.ayakMat.color.copy(r.ayakRenk).lerp(CAMUR_TON, yogunluk);
          r.ayakDeriMat.color.copy(r.ayakDeriRenk).lerp(CAMUR_TON, yogunluk * 0.75);

          const adim = Math.floor(r.hop / Math.PI);
          if (adim !== sonAdim) {
            const yan = adim % 2 === 0 ? 1 : -1;      // sağ/sol ayak
            sonAdim = adim;
            if (camurluAdim > 0 && r.y < 0.25 && r.hitT <= 0) {
              // ⚠️ İz, ADIMDAN ÖNCEKİ yoğunlukla basılır: çamurdan çıkınca
              // ilk iz en koyu olsun, sayaç ondan SONRA düşsün.
              camurAdimi(r.x, r.z, yan, yogunluk);
              camurluAdim--;
              // Ses YALNIZ çamurun İÇİNDEYKEN: dışarıdaki izler ayakta kalan
              // çamurdur, orada şlop sesi çıkmaz — yalnız iz kalır.
              if (r.mudT > 0) sfx("camur");
            }
          }
        }

        // --- karakter animasyonu ---
        r.group.position.set(r.x, r.y, wz(r.z));
        const swing = Math.sin(r.hop);
        if (r.hitT > 0) {
          // takla: tüm gövde döner, kollar bacaklar savrulur
          const spin = (HIT_TIME - r.hitT) * 11;
          r.body.rotation.x = spin;
          r.body.rotation.z = 0;
          r.arms[0].rotation.x = -2.2; r.arms[1].rotation.x = -2.2;
          r.legs[0].rotation.x = 1.4; r.legs[1].rotation.x = 1.4;
          r.group.rotation.z = Math.sin(spin) * 0.25;
          /**
           * ⚠️ ÇARPMA ANI EZİLİR — bu türün bütün mizahı burada.
           * Fall Guys ekibinin kendi ifadesi: "karakterin paçavralığını
           * kaybedersen mizahı kaybedersin." Takla zaten dönüyordu ama
           * çarpışmanın İLK ANI (ezilme) yoktu, karakter sert bir cisim
           * gibi dönüyordu. İlk 0.16 sn geniş+basık, sonra yerine yaylanır;
           * hacim korunur (sx·sy≈1), yoksa şişip sönüyor gibi görünüyor.
           */
          const ezT = HIT_TIME - r.hitT;
          const ez = ezT < 0.16 ? 0.3 * (1 - ezT / 0.16) : 0;
          r.body.scale.set(1 + ez, 1 - ez, 1 + ez);
        } else if (r.y > 0.05) {
          // havada: kollar yukarı, bacaklar toplanmış (zıplama pozu)
          r.group.rotation.z = 0;
          r.body.rotation.set(0, 0, 0);
          r.body.scale.set(1, 1, 1);   // takladan çıkınca ezilme sıfırlanır
          r.arms[0].rotation.x = -2.4; r.arms[1].rotation.x = -2.4;
          r.legs[0].rotation.x = 0.7; r.legs[1].rotation.x = -0.4;
          r.body.position.y = 1.25;
        } else {
          // koşu: kollar ve bacaklar ZIT fazda sallanır, gövde hafif sekip eğilir
          r.group.rotation.z = 0;
          r.body.rotation.x = 0;
          r.body.scale.set(1, 1, 1);   // takladan çıkınca ezilme sıfırlanır
          r.body.rotation.z = swing * 0.08;
          r.body.position.y = 1.25 + Math.abs(swing) * 0.09;
          r.legs[0].rotation.x = swing * 0.85;
          r.legs[1].rotation.x = -swing * 0.85;
          r.arms[0].rotation.x = -swing * 0.75;
          r.arms[1].rotation.x = swing * 0.75;
        }

        if (r.z >= FINISH_Z) {
          const done = racers.filter((x) => x.finished !== null).length;
          r.finished = done + 1;
          if (r.isPlayer) {
            ctrlRef.current.running = false;
            // Bölümü bitirmek sonrakini açar (derece şartı yok — çocuk
            // sonuncu da olsa parkuru tamamladıysa devam edebilmeli).
            // ⚠️ "YENİ mi açıldı" AÇMADAN ÖNCE ölçülür: unlockLevel'dan sonra
            // sorulursa hep "zaten açıktı" çıkar ve kilit haberi hiç verilmez
            // (bölümü ikinci kez oynayanda da yanlışlıkla haber verilmez).
            const oncekiAcik = getUnlockedLevel();
            unlockLevel(level + 1);
            setUnlocked(getUnlockedLevel());
            // ⚠️ PA-1 DERECE KAYDI: bölümü bitirmek tek bit bilgiydi, sıyrılarak
            // bitirmekle birinci bitirmek aynıydı. Yıldız DERECEYE bakar:
            // 1. → 3⭐, 2-3. → 2⭐, gerisi 1⭐. Bölüm açılması yine dereceye
            // BAĞLI DEĞİL (kullanıcı şartı: sonuncu da olsa devam edebilmeli).
            setYildiz("party", level, dereceYildizi(r.finished));
            setResult({ place: r.finished, correct: statsRef.current.correct, wrong: statsRef.current.wrong });
            setPhase("finish");
            // ⚠️ BÖLÜM BİTİŞİ ARTIK "DOĞRU CEVAP" SESİ DEĞİL. Eskiden burada
            // yalnız playFeedback(true) vardı: bir bölümü bitirmek, bir
            // soruyu doğru bilmekle kulakta AYNI şeydi (kullanıcı istedi).
            kutlaRef.current({
              bolum: level,
              yeniAcilan: level < LEVEL_COUNT && level + 1 > oncekiAcik ? level + 1 : null,
              sonBolum: level >= LEVEL_COUNT,
            });
          }
        }
      }

      // --- soru kapıları ---
      // Aynı anda YALNIZCA SIRADAKİ kapı görünür: iki kapı üst üste görününce
      // çocuk hangisine cevap vereceğini şaşırıyor.
      const nextGate = gatesRef.current.find((g) => !g.done);
      // Sırası gelen kapıya soruyu ŞİMDİ dağıt: bir önceki cevap SRS'e
      // işlendikten sonra seçildiği için harf her kapıda gerçekten değişir.
      if (nextGate && !nextGate.target) armGate(nextGate);
      for (const g of gatesRef.current) {
        // Geçilen kapı kameranın ÖNÜNDE kalıyor (kamera oyuncunun 17 birim
        // gerisinde) ve ekranın altını tamamen kapatıyordu. Doğru/yanlış
        // rengini görecek kadar bekleyip gizle.
        if (g.done) {
          if (g.group.visible && player.z > g.z + 6) g.group.visible = false;
        } else {
          // Dokuları GPU'ya inene kadar gizli (karede bir doku, bkz. `dokuSirasi`).
          g.group.visible = g === nextGate && dokular.bos;
        }
        if (!g.done && g.target && player.finished === null && player.z >= g.z) {
          const target = g.target;
          g.done = true;
          const idx = laneOf(player.x);
          const chosen = g.options[idx];
          const correct = chosen.id === target.id;
          recordGameAnswer(target, correct, {
            gameId: "party", chosenId: chosen.id, shownIds: g.options.map((o) => o.id),
          });
          // geçilen kapıyı renklendir (görsel geri bildirim)
          g.panels.forEach((p, i) => {
            const m = p.material as THREE.MeshBasicMaterial;
            m.color.set(g.options[i].id === target.id ? 0x86efac : 0xfca5a5);
          });
          // YENİ MODLARDA doğru cevabın SESİ kapıdan geçerken çalar: soru
          // görseldi, geri bildirim işitsel — çocuk adı hem okur hem duyar.
          if (g.mode !== "klasik") window.setTimeout(() => playItem(target), 260);
          if (correct) {
            statsRef.current.correct += 1;
            player.boostT = BOOST_TIME;
            // Ödül: hız + RASTGELE bir özel güç (tek slot, üstüne yazar).
            // Hangisinin geleceği belli değil → her doğru cevap bir sürpriz.
            const k = randomPower();
            powerRef.current = k;
            setPower(k);
            player.glowT = 1.1;                  // karakter parlayarak "aldım" der
            showFlash(partiGucKazandi(k), true);
            playFeedback(true);
          } else {
            statsRef.current.wrong += 1;
            player.mudT = MUD_TIME;
            showFlash(partiMetni("camur"), false, target);
            playFeedback(false);
          }
        }
        for (const r of racers) {
          if (r.isPlayer || !g.target || g.botDone.has(r.id) || r.z < g.z) continue;
          g.botDone.add(r.id);
          const ok = g.options[laneOf(r.x)]?.id === g.target.id;
          if (ok) r.boostT = BOOST_TIME * 0.9; else r.mudT = MUD_TIME;
        }
      }

      // --- sıradaki kapının sesi ---
      // Ses çalma YAN ETKİDİR: setState güncelleyicisinin içine konulamaz
      // (StrictMode güncelleyiciyi iki kez çağırır → ses çift çalar).
      // Kapı başına TEK KEZ, PROMPT_LEAD kadar uzaktan çalar. Otomatik tekrar
      // YOK (kullanıcı şartı: aynı soruyu iki kez sormak rahatsız ediyor);
      // tekrar dinlemek isteyen çocuk "Hangi kapı? — dinle" bandına dokunur.
      const d = nextGate ? nextGate.z - player.z : Infinity;
      if (nextGate?.target && d > 0 && d < PROMPT_LEAD) {
        const gt = nextGate.target;
        if (nextGate.said === 0) {
          const g0 = nextGate;
          g0.said = 1;
          g0.tries += 1;
          setPrompt(gt);
          if (g0.mode === "flash") {
            // ⚠️ YENİ MODLARDA SORU SESLİ SORULMAZ: sesi çalmak harfin ADINI
            // söylemek = cevabı vermek olurdu. Soru GÖRSELdir.
            parlatRef.current(gt);
          } else if (g0.mode === "klasik") {
            // Kayıt gerçekten çalmadıysa soru sorulmuş sayılmaz (bkz. KartGame).
            playItem(gt, { onFail: () => { if (!g0.done && g0.tries < 2) g0.said = 0; } });
          }
          // "ustte" modunda hiçbir şey tetiklenmez — glif zaten kapıda asılı.
        }
        if (promptIdRef.current !== gt.id) {
          promptIdRef.current = gt.id;
          setPrompt(gt);
        }
      } else if (promptIdRef.current !== null) {
        promptIdRef.current = null;
        setPrompt(null);
      }

      // --- kamera: oyuncunun arkasından, yukarıdan, yumuşak takip ---
      // Yakın kamera parkuru görünmez yapıyordu (çekiç direği ekranı kapatıyordu);
      // geride + yüksekte durup ileriye bakınca çocuk engeli GELİRKEN görür.
      // Kamera oyuncunun ARKASINDA = mantıksal z'de geride = sahnede +Z tarafta.
      camera.position.x += (player.x * 0.5 - camera.position.x) * Math.min(1, dt * 5);
      camera.position.y += ((12.5 + player.y * 0.3) - camera.position.y) * Math.min(1, dt * 5);
      camera.position.z += (wz(player.z - 17.5) - camera.position.z) * Math.min(1, dt * 8);
      // Biraz aşağı bakış: yol kadrajı doldursun, ekranın yarısı boş gök olmasın
      camera.lookAt(player.x * 0.3, 0.6 + player.y * 0.25, wz(player.z + 13));
      // ⚠️ SARSINTI TAKİPTEN SONRA EKLENİR: takip `camera.position`'ı hedefe
      // çekiyor, sarsıntıyı ondan önce yazarsak bir sonraki karede yumuşatma
      // onu geri emiyor ve hiçbir şey görünmüyor.
      sarsinti.guncelle(dt);
      const sO = sarsinti.ofset();
      camera.position.x += sO.x;
      camera.position.y += sO.y;
      camera.rotation.z += sO.rot;
      // Hıza bağlı görüş açısı: roket açar, çamur/takla kapatır, çarpma büzer.
      const hizK = clamp((player.spEfektif - BASE_SPEED) / (BOOST_SPEED - BASE_SPEED), 0, 1);
      // FOV oynaması hareket azaltmada kısılır (baş dönmesi tetikleyicisi).
      const hK = hareketKatsayisi();
      const hedefFov = FOV_TABAN + (FOV_BOOST * hizK - sarsinti.travma * FOV_DARBE) * hK;
      if (Math.abs(camera.fov - hedefFov) > 0.01) {
        camera.fov += (hedefFov - camera.fov) * Math.min(1, dt * 6);
        camera.updateProjectionMatrix();
      }

      // taç döner, oyuncunun oku zıplar (süsler kare döngüsünde güncellenir)
      const tNow = performance.now() * 0.001;
      crown.rotation.y = Math.sin(tNow * 2) * 0.4;
      const marker = player.group.getObjectByName("marker");
      if (marker) {
        marker.position.y = 3.35 + Math.abs(Math.sin(tNow * 4)) * 0.32;
        marker.rotation.y = tNow * 1.6;
      }
      // ⚠️ GÖRÜNÜRLÜĞÜN TEK SAHİBİ BURASI. İki kural birleştirilir, yoksa
      // sonra çalışan biri ötekini eziyor:
      //  (1) Geride kalan yarışmacı kameranın önüne girip ekranı kapatıyordu
      //      → kameraya çok yakın olanı gizle (yarışta koşmaya devam eder).
      //  (2) Takla sonrası DOKUNULMAZLIK görünür olsun: karakter yanıp söner,
      //      çocuk "şimdi çarpmıyorum, kaç" bilgisini alsın. Görünmez bir
      //      kural çocuğa hiçbir şey anlatmaz.
      for (const r of racers) {
        const kameradaGorunur = wz(r.z) < camera.position.z - 5.5;
        const sondu = r.hitT <= 0 && r.graceT > 0 && Math.floor(r.graceT * 12) % 2 === 0;
        r.group.visible = kameradaGorunur && !sondu;
      }

      // --- GÜÇ IŞIĞI: karakter parlar, aura açılır ---
      // Üç durum, üç renk: kalkan (camgöbeği), roket/hız (turuncu),
      // güç kazanma flaşı (beyaz-altın). Sözle değil ışıkla anlatılır.
      const auraMat = player.aura?.material as THREE.MeshBasicMaterial | undefined;
      let glowHex = 0;
      let glowAmt = 0;
      // Işık karakterin KENDİ rengini yutmamalı (emissive fazla olunca yeşil
      // oyuncu tamamen sarıya dönüyordu) — parlasın ama kim olduğu belli kalsın.
      if (player.shieldT > 0) {
        glowHex = POWERS.shield.hex;
        glowAmt = 0.40 + Math.sin(tNow * 9) * 0.10;
      } else if (player.boostT > 0) {
        glowHex = POWERS.rocket.hex;
        glowAmt = 0.30 + Math.sin(tNow * 14) * 0.10;
      } else if (player.glowT > 0) {
        glowHex = 0xfff3b0;
        glowAmt = Math.min(1, player.glowT) * 0.5;
      }
      if (glowAmt > 0) {
        player.bodyMat.emissive.setHex(glowHex);
        player.bodyMat.emissiveIntensity = glowAmt;
        if (player.aura && auraMat) {
          player.aura.visible = true;
          auraMat.color.setHex(glowHex);
          auraMat.opacity = glowAmt * 0.42;
          const s = 1 + Math.sin(tNow * 7) * 0.07;
          player.aura.scale.setScalar(s);
        }
      } else {
        player.bodyMat.emissive.setHex(0x000000);
        if (player.aura) player.aura.visible = false;
      }
    };

    // ---------- döngü ----------
    let raf = 0;
    let last = performance.now();
    let hudT = 0;
    const ctrl = ctrlRef.current;
    ctrl.dir = 0; ctrl.dragX = null; ctrl.jump = false; ctrl.usePower = false;
    ctrl.running = false;
    /**
     * ⚠️ GERİ SAYIM BOYUNCA SAHNE `step()` ÇALIŞMADAN KURULMALI: yarışmacıların
     * yeri ve kamera yalnız `step()` içinde yazılıyordu — sayarken herkes sahnenin
     * merkezinde üst üste duruyor, çocuk BOŞ yola bakıyordu (Yarışı'nda aynı
     * tuzak `placeRacers()` ile çözülmüştü). Kamera yumuşatmasız, doğrudan
     * takip hedefine oturur.
     */
    /**
     * ⚠️ KOŞMANIN SESİ DE OLMALI: Koşusu ve Yarışı'yla aynı boşluk buradaydı
     * da — bütün sesler tek atımlıktı, hız KULAKTA hiç duyulmuyordu.
     * Burada sürekli katman RÜZGÂR: karakter koşarken hafif, roketle
     * (`spEfektif` tavana giderken) belirgin. Kısık tutulur, kapı soruları
     * bunun üstünde kalmalı.
     */
    const ruzgarSes = gurultuDongusu({ tip: "lowpass", bas: 300, tepe: 1400, q: 1.3, gain: 0.045 });

    const yerlestir = () => {
      for (const r of racers) {
        r.group.position.set(r.x, r.y, wz(r.z));
        r.group.visible = true;
      }
      camera.position.set(player.x * 0.5, 12.5, wz(player.z - 17.5));
      camera.lookAt(player.x * 0.3, 0.6, wz(player.z + 13));
    };
    yerlestir();
    /**
     * ⚠️ SAYIM `ctrl.running` İLE DEĞİL AYRI BİR BAYRAKLA İZLENİR: duraklatma
     * da `running`'i kapatıyor. Tek bayrakla, sayım sırasında duraklatınca
     * sayım devam edip oyunu KENDİLİĞİNDEN başlatıyordu.
     */
    let cd = 3.2;
    let basladi = false;
    let sonSayi = 4;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dtRaw = (now - last) / 1000;
      const dt = Math.min(DT_MAX, dtRaw);
      last = now;
      adaptiveRes.sample(dtRaw);
      if (!basladi) {
        cd -= dt;
        const sayi = Math.max(0, Math.ceil(cd - 0.2));
        if (sayi !== sonSayi) {
          sonSayi = sayi;
          setGeriSayim(sayi);
          // Sayı sesi: 3-2-1 kısa tık, "BAŞLA" parlak — hepsi tek atımlık.
          if (sayi > 0) tone(620, 0.09, "sine", 0, 0.13);
          else { tone(880, 0.1, "triangle", 0, 0.18); tone(1318, 0.16, "triangle", 0.08, 0.18); }
        }
        if (cd <= 0) {
          basladi = true;
          ctrl.running = true;
          setGeriSayim(null);
        }
      } else if (ctrlRef.current.running) step(dt);
      // Süsler (balon süzülmesi, kar, konfeti, yıldızlar) sayımda da yaşar.
      susGuncelle(dt, now * 0.001, camera);
      dokular.adim();
      renderer.render(scene, camera);
      hudT -= dt;
      if (hudT <= 0) {
        hudT = 0.16;
        // Rüzgâr: taban hızda kısık, roketle açılır. Duraklatmada/sayımda susar.
        ruzgarSes.ayarla(
          basladi && ctrlRef.current.running
            ? 0.25 + 0.75 * clamp((player.spEfektif - BASE_SPEED) / (BOOST_SPEED - BASE_SPEED), 0, 1)
            : 0,
        );
        const ahead = racers.filter((r) => !r.isPlayer && (r.finished !== null || r.z > player.z)).length;
        setHud({
          place: ahead + 1,
          pct: Math.min(100, Math.round((player.z / FINISH_Z) * 100)),
          correct: statsRef.current.correct,
          wrong: statsRef.current.wrong,
        });
        // Etkin gücü HUD'a bildir (düğme rengi + rozet buna göre yanar)
        setActivePower(player.shieldT > 0 ? "shield" : player.boostT > 0 ? "rocket" : null);
      }
    };
    /**
     * ⚠️ DÖNGÜ SAHNE HAZIRLANINCA BAŞLAR (Yarış'taki kalıp, `_sahneHazirlik.ts`).
     * Ölçüldü (Kasım 2026, `tools/perf/baslangic3b.cjs`): ilk `render` programları
     * senkron bağlıyordu (~0,5 sn donuk kare, sayaç "3"ün içinde) ve sürücü
     * boru hatlarını ilk çizimde kurduğu için sayaçtan sonraki kare de uzundu.
     * Programlar karelere bölünerek derlenir, sahne 1×1 makasla bir kez ısıtılır,
     * sayım iki kare sonra başlar: 3-2-1'in süresi değişmez. Derleme rAF ile
     * ilerler; sekme arka plandaysa durur → emniyet süresinden sonra yine başlar.
     */
    let hazir = false;
    let kapandi = false;
    const basla = () => {
      if (hazir || kapandi) return;
      hazir = true;
      window.clearTimeout(emniyet);
      setHazirlik(false);
      setGeriSayim(3);
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const emniyet = window.setTimeout(basla, 2500);
    setHazirlik(true);
    parcaParcaDerle(renderer, [{ kok: scene, kamera: camera, sahne: scene, hedef: null }], () => kapandi || hazir)
      .then(() => {
        if (kapandi || hazir) return;
        isitmaCizimi(renderer, scene, () => renderer.render(scene, camera));
        // Isıtmanın GPU işi sonraki karede biter; sayım ondan sonra.
        requestAnimationFrame(() => requestAnimationFrame(basla));
      }, basla);

    return () => {
      kapandi = true;
      window.clearTimeout(emniyet);
      cancelAnimationFrame(raf);
      ruzgarSes.dur();
      setGeriSayim(null);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      ctrl.running = false;
      // WebGL kaynakları elle bırakılır: yarış tekrar başlatıldığında
      // sahne sıfırdan kurulur, eskisi sızmamalı.
      for (const d of disposables) d.dispose();
      renderer.dispose();
      scene.clear();
      racersRef.current = [];
      gatesRef.current = [];
      obsRef.current = [];
      netsRef.current = [];
    };
    // raceKey her "Tekrar Yarış"ta artar → sahne baştan kurulur
  }, [phase, raceKey, level]);

  // ---------- klavye (masaüstü) ----------
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") ctrlRef.current.dir = -1;
      else if (e.code === "ArrowRight" || e.code === "KeyD") ctrlRef.current.dir = 1;
      else if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") { e.preventDefault(); ctrlRef.current.jump = true; }
      else if (e.code === "KeyX" || e.code === "KeyJ") ctrlRef.current.usePower = true;
    };
    const up = (e: KeyboardEvent) => {
      if ((e.code === "ArrowLeft" || e.code === "KeyA") && ctrlRef.current.dir === -1) ctrlRef.current.dir = 0;
      if ((e.code === "ArrowRight" || e.code === "KeyD") && ctrlRef.current.dir === 1) ctrlRef.current.dir = 0;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, []);

  const exit = () => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    navigate("/oyunlar");
  };

  /** Duraklat/devam — yalnız yarış sürerken anlamlı. */
  const duraklatDegistir = (dur: boolean) => {
    ctrlRef.current.running = !dur;
    // Sürükleme bırakılmış say: duraklatınca parmak kalktı sayılmazsa
    // devam edince karakter aniden kenara fırlıyor.
    if (dur) { ctrlRef.current.dragX = null; ctrlRef.current.dir = 0; }
    setDuraklat(dur);
  };

  const PLACE_TXT = partiSiraBasliklari();

  return (
    <div ref={wrapRef} className="fixed inset-0 flex flex-col overscroll-none bg-sky-200">
      {phase === "race" && (
        <>
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />

          {/* üst HUD */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-2">
            {/* Çıkış + duraklat: parkurun ortasında çocuk hem ara verebilsin
                hem oyunlara dönebilsin. */}
            <button
              onClick={exit}
              aria-label={partiMetni("oyunlaraDon")}
              className="pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/85 text-muted-foreground shadow-card backdrop-blur active:scale-90"
            >
              <X className="h-6 w-6" />
            </button>
            {/* Sayım sürerken (ve sayımdan önceki sahne hazırlığında) duraklatacak
                bir şey yok — düğme gizli. */}
            {geriSayim === null && (hazirlik ? null : (
              <button
                onClick={() => duraklatDegistir(true)}
                aria-label={partiMetni("duraklat")}
                className="pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/85 text-muted-foreground shadow-card backdrop-blur active:scale-90"
              >
                <Pause className="h-6 w-6" />
              </button>
            ))}
            <div className="rounded-2xl bg-white/85 px-3 py-1.5 text-center shadow-card backdrop-blur">
              <div className="text-[10px] font-bold text-muted-foreground">{partiSiraHud(level)}</div>
              <div className="text-xl font-extrabold text-primary">{hud.place}.</div>
            </div>
            <div className="flex-1 rounded-2xl bg-white/85 px-3 py-2 shadow-card backdrop-blur">
              <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-muted-foreground">
                <span>{partiMetni("yol")}</span><span>%{hud.pct}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-gradient-to-r from-success to-warning transition-all"
                     style={{ width: `${hud.pct}%` }} />
              </div>
            </div>
            <div className="rounded-2xl bg-white/85 px-2 py-1.5 text-center shadow-card backdrop-blur">
              <div className="text-[10px] font-bold text-muted-foreground">{partiMetni("guc")}</div>
              <div className="text-lg leading-tight">{power ? POWERS[power].emoji : "—"}</div>
            </div>
          </div>

          {/* GERİ SAYIM — sahne görünür, karakter ızgarada bekler. Soru sesi
              de ancak sayım bitince çalar (kapılar `step` içinde silahlanıyor,
              `step` de sayım boyunca hiç çalışmıyor).
              ⚠️ Sayı EKRANIN ORTASINDA DEĞİL, YOLUN ÜSTÜNDE: tam ortada
              karakterin ve "Sen" etiketinin üzerine biniyordu — çocuğun
              başlamadan önce görmesi gereken tek şey kendi karakteri. */}
          {geriSayim !== null && (
            <div className="pointer-events-none absolute inset-0 z-40 flex items-start justify-center pt-[26vh]">
              <div
                key={geriSayim}
                className="animate-pop text-[7rem] font-extrabold text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.55)]"
              >
                {geriSayim > 0 ? geriSayim : partiMetni("basla")}
              </div>
            </div>
          )}

          {/* DURAKLATMA PERDESİ — sahne DONAR ama görünür kalır (döngü
              çizmeye devam ediyor, yalnız `step` duruyor). Kararan ekran
              çocukta "oyun bitti" hissi veriyor; burada nerede kaldığını
              görüyor. */}
          {duraklat && (
            <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-black/45 backdrop-blur-sm">
              <div className="rounded-3xl bg-card px-8 py-6 text-center shadow-elegant border-4 border-primary/40">
                <div className="text-4xl mb-1">⏸</div>
                <div className="text-lg font-extrabold text-foreground mb-4">{partiMetni("araVerdin")}</div>
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => duraklatDegistir(false)}
                    className="flex items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3 font-extrabold text-primary-foreground shadow-card active:scale-95"
                  >
                    <Play className="h-5 w-5" /> {partiMetni("devamEt")}
                  </button>
                  <button
                    onClick={exit}
                    className="flex items-center justify-center gap-2 rounded-2xl border-2 border-border px-6 py-3 font-extrabold text-muted-foreground active:scale-95"
                  >
                    <X className="h-5 w-5" /> {partiMetni("oyunlaraDon")}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ⚠️ Yeni modlarda "dinle" bandı YOK: sesi çalmak adı söylemek =
              cevabı vermek. Şimşekte yerine glifi tekrar gösteren düğme var. */}
          {prompt && askModeRef.current === "klasik" && (
            <button
              onClick={() => playItem(prompt)}
              className="absolute inset-x-3 top-[74px] z-20 flex items-center justify-center gap-2 rounded-2xl border-2 border-primary/40 bg-white/90 px-3 py-2 font-extrabold text-primary shadow-card backdrop-blur active:scale-95"
            >
              <Volume2 className="h-5 w-5" />
              {partiMetni("dinle")}
            </button>
          )}
          {prompt && askModeRef.current === "flash" && (
            <button
              onClick={() => {
                parlat(prompt);
              }}
              className="absolute inset-x-3 top-[74px] z-20 flex items-center justify-center gap-2 rounded-2xl border-2 border-primary/40 bg-white/90 px-3 py-2 font-extrabold text-primary shadow-card active:scale-95"
            >
              <Eye className="h-5 w-5" />
              {partiMetni("kartiTekrar")}
            </button>
          )}

          {/* ŞİMŞEK — glif SAYDAM DEĞİL, altlık saydam (harf tanıma parlaklık
              karşıtlığına bağlı). Konum üst bölge: üste bindirilmiş sabit
              sembol dikkati tünelliyor, sürüş alanının üstü kapatılmıyor. */}
          {glifCue && (
            <div className="pointer-events-none absolute inset-x-0 top-1/2 z-30 flex -translate-y-1/2 justify-center">
              <div className="h-10 w-10 animate-ping rounded-full border-4 border-white/90" />
            </div>
          )}
          {glifFlash && (
            <div className="pointer-events-none absolute inset-x-0 top-1/2 z-30 flex -translate-y-1/2 justify-center">
              {/* ⚠️ leading 1.35 gliflerin nokta/kesresini yuvarlağın dışına
                  taşırıyordu; 1.7 şart. Boyut da ekrana göre sınırlı. */}
              <div className="rounded-[2rem] border-2 border-foreground/75 bg-white/75 px-7 py-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.28)]">
                <div
                  className="block font-arabic text-emerald-950"
                  style={{
                    fontSize: "min(6.5rem, 26vw)", lineHeight: 1.7,
                    textShadow: "0 0 10px rgba(255,255,255,0.95), 0 0 3px rgba(255,255,255,1)",
                  }}
                  dir="rtl"
                >
                  <EmojiView value={glifFlash.emoji} />
                </div>
              </div>
            </div>
          )}

          {flash && (
            <div key={flash.k}
                 className={cn(
                   "pointer-events-none absolute inset-x-0 top-1/3 z-30 animate-pop text-center text-2xl font-extrabold drop-shadow",
                   flash.good ? "text-success" : "text-destructive",
                 )}>
              {flash.text}
              {flash.kart?.emoji && (
                <div data-dogru-kart className="mx-auto mt-2 flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-success bg-white text-5xl text-foreground shadow-lg">
                  <EmojiView value={flash.kart.emoji} fit />
                </div>
              )}
            </div>
          )}

          {/* Kontroller yüzer: ekranın geri kalanı SÜRÜKLEME alanıdır.
              Alt bara sabit düğme koyulunca parmak oraya takılıyor ve
              hyper-casual "kaydır" hissi kayboluyordu. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-1 px-5 pb-3">
            <div className="flex flex-col items-center gap-1">
              <button
                onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); ctrlRef.current.jump = true; }}
                aria-label={partiMetni("ziplaAria")}
                className="pointer-events-auto flex h-20 w-20 touch-none select-none flex-col items-center justify-center rounded-full bg-success/90 text-success-foreground shadow-card backdrop-blur active:scale-90"
              >
                <span className="text-3xl leading-none">🦘</span>
                <span className="text-[10px] font-extrabold">{partiMetni("zipla")}</span>
              </button>
              {/* Zıplamanın ikinci yolu: ekranın herhangi bir yerine dokunmak */}
              <span className="rounded-full bg-white/85 px-2 py-0.5 text-center text-[10px] font-extrabold leading-tight text-success">
                {partiMetni("yaDaEkrana")}<br />{partiMetni("tikla")}
              </span>
            </div>

            <span className="mb-2 rounded-full bg-white/85 px-3 py-1 text-[11px] font-extrabold text-muted-foreground backdrop-blur">
              {partiMetni("parmakKaydir")}
            </span>

            {/* TEK özel güç düğmesi — oyunun ANA düğmesi: büyük, kalın çerçeveli,
                dolu olduğunda halkalarıyla birlikte yanıp söner. */}
            <div className="flex flex-col items-center gap-1">
              <button
                onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); ctrlRef.current.usePower = true; }}
                disabled={!power}
                aria-label={power ? partiGucKullanAria(partiGucAdi(power)) : partiMetni("gucYokAria")}
                className={cn(
                  "pointer-events-auto flex h-32 w-32 touch-none select-none flex-col items-center justify-center rounded-full border-[6px] shadow-elegant transition-bouncy active:scale-90",
                  power
                    ? "animate-pulse border-white bg-warning text-warning-foreground ring-[6px] ring-warning/45"
                    : "border-white/70 bg-white/70 text-muted-foreground opacity-75 backdrop-blur",
                )}
              >
                <span className="text-6xl leading-none drop-shadow">{power ? POWERS[power].emoji : "✨"}</span>
                <span className="mt-1 text-[11px] font-extrabold uppercase leading-none">
                  {power ? partiGucAdi(power) : partiMetni("gucYok")}
                </span>
              </button>
              <span className={cn(
                "rounded-full px-2 py-0.5 text-center text-[10px] font-extrabold leading-tight",
                power ? "bg-warning text-warning-foreground" : "bg-white/85 text-muted-foreground",
              )}>
                {power ? partiMetni("basKullan") : partiMetni("gucIpucu")}
              </span>
            </div>
          </div>

          {/* Güç ETKİNKEN ekran kenarı da parlar — çocuk gücünün çalıştığını görür */}
          {activePower && (
            <div
              className="pointer-events-none absolute inset-0 z-10 animate-pulse"
              // İnce bir çerçeve parıltısı yeter: geniş yayılınca (90px)
              // parkurun yarısını boyayıp oyunu görünmez hâle getiriyordu.
              style={{
                boxShadow: `inset 0 0 34px 5px ${activePower === "shield" ? "rgba(34,211,238,0.55)" : "rgba(255,122,24,0.5)"}`,
              }}
            />
          )}
        </>
      )}

      {/* ---- BÖLÜM SEÇME ---- */}
      <BuyugunuCagir
        acik={proBolum !== null}
        tur="bölüm"
        emoji="🎉"
        baslik={partiBolumNo(proBolum ?? 0)}
        hedef="/abonelik?oyun=party"
        onKapat={() => setProBolum(null)}
      />
      {phase === "levels" && (
        <div className="flex flex-1 flex-col overflow-y-auto p-4 pb-8 text-center">
          <div className="mt-2 text-5xl">🎉</div>
          <h1 className="mt-1 text-2xl font-extrabold text-primary">{currentGameTitle("party", "Elifbâ Partisi")}</h1>
          <p className="mx-auto mt-1 max-w-xs text-xs font-bold text-muted-foreground">
            {partiMetni("tanitimBas")}
            <b className="text-primary">{partiMetni("tanitimOrta")}</b>{partiMetni("tanitimSon")}
          </p>

          {/* ⚠️ BÖLÜM KAROSU DÜNYASININ RENGİNDE: on beş beyaz kart bir
              tablo gibi okunuyordu; çocuk hangi dünyada olduğunu (gündüz,
              gece, kar, şeker…) karodan görür ve ilerlediğini fark eder. */}
          <div className="mx-auto mt-3 grid w-full max-w-sm grid-cols-2 gap-2.5">
            {LEVELS.map((lv, i) => {
              const n = i + 1;
              const open = n <= unlocked;
              const pro = bolumProMu("party", n, isPremium);
              const yildiz = yildizlar[`party:${n}`] ?? 0;
              const tm = PARTI_TEMA[lv.tema];
              return (
                <button
                  key={n}
                  onClick={() => open && start(n)}
                  disabled={!open}
                  style={{ backgroundImage: tm.karo }}
                  className={cn(
                    "relative flex min-h-[118px] flex-col justify-between overflow-hidden rounded-3xl border-4 p-2.5 text-left shadow-card transition-bouncy",
                    open ? "active:scale-95" : "opacity-55 saturate-50",
                    pro ? "border-gold" : open ? "border-white/85" : "border-muted",
                  )}
                >
                  <span aria-hidden className="pointer-events-none absolute -bottom-1 -right-1 text-[3.1rem] leading-none drop-shadow-[0_4px_6px_rgba(0,0,0,0.25)]">
                    {tm.emoji}
                  </span>
                  <div className="relative flex items-start justify-between gap-1">
                    <span className="rounded-full bg-white/90 px-2 py-0.5 text-sm font-extrabold text-primary shadow-soft">{partiBolumNo(n)}</span>
                    {pro ? <span className="rounded-full bg-gradient-gold px-2 py-0.5 text-[10px] font-extrabold text-gold-foreground shadow-soft">👑 {PRO_ADI}</span>
                      : !open ? <span className="rounded-full bg-white/90 p-1 shadow-soft"><Lock className="h-4 w-4 text-muted-foreground" /></span>
                      : yildiz > 0 ? (
                        <span className="rounded-full bg-white/90 px-1.5 text-xs tracking-tighter shadow-soft" aria-label={partiYildizAria(yildiz)}>
                          {"⭐".repeat(yildiz)}<span className="opacity-25">{"⭐".repeat(3 - yildiz)}</span>
                        </span>
                      ) : null}
                  </div>
                  <div className="relative mr-9 rounded-2xl bg-white/85 px-2 py-1 shadow-soft">
                    <div className="text-xs font-extrabold leading-tight text-foreground">{partiAdi(lv.name)}</div>
                    <div className="text-[10px] font-bold text-muted-foreground">{partiKapiSayisi(lv.gates)}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* ⚠️ D-3 — "devamı gelecek" KAPALI BİR KAPIYDI. Bitiren çocuğa
              yapacak bir şey bırakmıyordu. Yerine mevcut içeriği yeniden
              oynatan somut bir hedef: 30 yıldızın kaçını topladın. */}
          <div className="mx-auto mt-3 w-full max-w-sm rounded-2xl border-2 border-dashed border-primary/30 bg-primary/5 px-4 py-3 text-center text-sm font-extrabold text-primary">
            {partiYildizToplam(LEVELS.reduce((t, _l, i) => t + (yildizlar[`party:${i + 1}`] ?? 0), 0), LEVELS.length * 3)}
            <div className="mt-0.5 text-[11px] font-bold text-muted-foreground">
              {partiMetni("birinciBitir")}
            </div>
          </div>

          <div className="mx-auto mt-3 grid w-full max-w-sm gap-1.5 text-left text-xs font-bold">
            <div className="rounded-xl border-2 border-primary/30 bg-primary/10 px-3 py-2">{partiMetni("ipucu1")}</div>
            <div className="rounded-xl border-2 border-info/30 bg-info/10 px-3 py-2">{partiMetni("ipucu2")}</div>
            <div className="rounded-xl border-2 border-destructive/30 bg-destructive/10 px-3 py-2">{partiMetni("ipucu3")}</div>
            <div className="rounded-xl border-2 border-success/30 bg-success/10 px-3 py-2">{partiMetni("ipucu4")}</div>
            <div className="rounded-xl border-2 border-warning/30 bg-warning/10 px-3 py-2">{partiMetni("ipucu5")}</div>
            <div className="rounded-xl border-2 border-info/30 bg-info/10 px-3 py-2">{partiMetni("ipucu6")}</div>
          </div>

          <button
            onClick={() => start(oynanabilirBolum("party", unlocked, isPremium))}
            className="mx-auto mt-4 inline-flex items-center gap-2 rounded-full bg-success px-8 py-4 text-lg font-extrabold text-success-foreground shadow-card active:scale-95"
          >
            <Maximize2 className="h-5 w-5" /> {partiBolumuOyna(oynanabilirBolum("party", unlocked, isPremium))}
          </button>
          <button onClick={exit} className="mt-3 text-sm font-bold text-muted-foreground underline">
            {partiMetni("oyunlaraDon")}
          </button>
        </div>
      )}

      {phase === "finish" && result && (
        <YarisBitis
          sira={result.place}
          baslik={PLACE_TXT[result.place] ?? partiMetni("bitti")}
          altBaslik={partiBitisAlt(level, partiAdi(LEVELS[level - 1]?.name ?? ""))}
          dogru={result.correct}
          yanlis={result.wrong}
          not={teaseRef.current}
          arkaPlan={PARTI_TEMA[LEVELS[level - 1]?.tema ?? "gunduz"].karo}
        >
            {level < LEVEL_COUNT ? (
              <button onClick={() => start(level + 1)}
                className="rounded-full bg-success px-6 py-3 font-extrabold text-success-foreground shadow-card active:scale-95">
                {partiSonrakiBolum(level + 1, bolumProMu("party", level + 1, isPremium))}
              </button>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 px-4 py-2 text-sm font-extrabold text-primary">
                {partiMetni("hepsiBitti")}
              </div>
            )}
            <button onClick={() => start(level)}
              className="rounded-full bg-primary px-5 py-3 font-extrabold text-primary-foreground shadow-card active:scale-95">
              {partiMetni("tekrar")}
            </button>
            <button onClick={() => { setPrompt(null); setPhase("levels"); }}
              className="rounded-full bg-muted px-5 py-3 font-extrabold text-muted-foreground shadow-card active:scale-95">
              {partiMetni("bolumler")}
            </button>
            <button onClick={exit}
              className="rounded-full bg-muted px-5 py-3 font-extrabold text-muted-foreground shadow-card active:scale-95">
              {partiMetni("cik")}
            </button>
        </YarisBitis>
      )}
      {kutlamaKatmani}
    </div>
  );
};

export default PartyGame;
