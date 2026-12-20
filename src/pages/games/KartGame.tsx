// 🏎️ KELİME YARIŞI — blok diorama dünyasında 3B kart yarışı, botlarla.
//
// OYUN: çocuk 9 botla birlikte BÜYÜK, virajlı bir pistte 2 tur atar. Pist
// boyunca SORU KAPILARI vardır: ses kelimeyi söyler, önde üç kapı belirir,
// doğru kartın kapısından geçmek 🍄 turbo (2-3 sn hız) + RASTGELE bir özel
// güç verir. Yanlış kapı çamura sokar (yavaşlar; kimse elenmez).
//
// ⚠️ KASIM 2026 YENİDEN YORUM (kullanıcı: *"Minecraft piksel tarzı + Zelda:
// Echoes of Wisdom sanat tarzı; yarışlar uzun, yollar Mario Kart World gibi
// büyük"*). Araştırma + kararlar: `docs/yaris-tasarim.md`. Görsel katman
// tamamen yenilendi (blok dünya `_kartDunya.ts`, kart `_kartModel.ts`,
// diorama efekti `_kartDiorama.ts`, dünya bükülmesi `_kartBukum.ts`);
// OYUN MANTIĞI (kapı, soru zamanlaması, SRS, güçler, tekerlek) AYNEN durur.
//
// TEKRAR SİSTEMİ KORUNUR: kapı hedefi pickNextGameItem'dan, şıklar pickWrongs
// (karışan kartlar) ile kurulur, cevap recordGameAnswer'a chosenId/shownIds
// ile yazılır, yanlışta telafi kuyruğa girer, yarış bitince açılır.
//
// ŞİDDETSİZ: kimse vurulmaz/elenmez. Muz kabuğu yalnız KAYDIRIR (yavaşlatır),
// yıldız yalnız korur. Uygulamanın şiddetsiz çizgisiyle uyumlu.
//
// ---- MİMARİ: PİST BİR EĞRİDİR ----
// Oyun mantığı iki sayı ile çalışır:
//   s = pist boyunca kat edilen mesafe (0..TRACK_LEN, tur başında sıfırlanır)
//   u = pistin ortasından yanal sapma (-roadHalf..+roadHalf)
// Dünya konumu her karede eğriden hesaplanır: pos(s) + normal(s) * u.
// Böylece çarpışma, bot yapay zekâsı ve kapı seçimi düz bir koridordaymış
// gibi basit kalır; virajı yalnızca çizim ve kamera görür.
// Eğri örneklenip LOOKUP tablosuna alınır (curve.getPointAt her karede
// çağrılırsa 10 araç × 60 kare = pahalı).
import { currentGameTitle } from "./gameCopy";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as THREE from "three";
import { Volume2, Maximize2, Lock, X, Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import { gamePool, pickWrongs, shuffle, getGameLang } from "./_shared";
import {
  kartMetni, kartPistNo, kartPistteYaris, kartTurBildirimi, kartEnIyiTur, kartEnIyiSure, kartDogruBildirimi,
  kartSiraAria, kartYildizAria, kartYildizToplam, kartKapiTur, kartTanitimBas, kartGucKullanAria, kartBitisAlt,
  kartSonrakiPist, kartSiraBasliklari, kartGucAdi, kartAdi,
} from "./_kartMetin";
import { AKSIYON_TEMPOSU, createAdaptiveResolution, mobilKalite } from "./_perf";
import { pickNextGameItem, recordGameAnswer, getGameItemLevel } from "@/lib/gameProgress";
import { useRemedyOnGameOver } from "@/lib/remedial";
import { playItem, playFeedback, playSfx, preloadItems, kartSedanMotorKaydi, gurultuDongusu, efektlerSustu, konusmaSuruyor } from "@/lib/audio";
import { useLockBodyScroll } from "@/hooks/useLockBodyScroll";
import { TamEkranDugmesi } from "@/components/TamEkranDugmesi";
import { useTamEkranYasami } from "@/hooks/useTamEkranYasami";
import { gardenTease } from "@/lib/sessionEnd";
import { isTestUnlockActive } from "@/lib/testUnlock";
import { zorlukAyari } from "@/lib/zorluk";
import { clamp, createSarsinti, hareketKatsayisi } from "@/lib/gameFeel";
import { sfx } from "@/lib/juice";
import { oyunBitti, useOyunKayitlari } from "@/lib/oyunSonucu";
import { setYildiz, useYildizlar, dereceYildizi } from "@/lib/bolumYildiz";
import { useSubscription } from "@/hooks/useSubscription";
import { bolumProMu, oynanabilirBolum } from "@/lib/oyunKilidi";
import { BuyugunuCagir } from "@/components/BuyugunuCagir";
import { PRO_ADI } from "@/lib/premium";
import { useBolumKutlama } from "./_bolumKutlama";
import { letterTexture, nameTexture, hubTexture, wordTexture, blockedTexture } from "./_letterTexture";
import { getAskMode, okunurAd, pickNameWrongs, getFlashMs, FLASH_CUE_MS, FLASH_SIK, USTTE_SIK, yaziliSik, type AskMode } from "@/lib/askMode";
import { kartGateMode } from "@/lib/kartGateMode";
import {
  TRACKS, pistOrnekle, kapiYerleri, kapiGorusunde, muzYerleri, rampaYerleri, rampaAdimi,
  ziplamaYerleri, paraYerleri, PARA_DIZI, PROMPT_LEAD, soruZamaniMi,
} from "./_kartPist";
import {
  SURUS, hizAdimi, yonHedefi, yonAdimi, yanalHiz, kaymaKademesi, icCizgi, sarjArtisi,
  isaretliEgrilik, kaymaBaslar, kaymaBiter,
} from "./_kartSurus";
import { parcacikHavuzu, KADEME_RENK } from "./_kartEfekt";
import { TEMA_AYAR, GOKKUSAGI, temaKur } from "./_kartTema";
import { BLOK } from "./_kartDunya";
import {
  yolDokusu, seritDokusu, kerbBlokDokusu, muzDokusu, kivilcimDokusu, rampaDokusu, paraDokusu, golgeLekesi,
  oyuncuHalkasiDokusu,
  katmanTuvali, pikselle,
} from "./_kartDoku";
import { karakterAtlasi, kartKabugu, plastik, tekerGeometrileri, direksiyonGeo } from "./_kartModel";
import { bukumEkle } from "./_kartBukum";
import { dioramaKur } from "./_kartDiorama";
import { dokuSirasi, isitmaCizimi } from "./_sahneHazirlik";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { YarisBitis } from "./_yarisBitis";
import type { ContentItem } from "@/data/types";
import { EmojiView } from "@/components/EmojiView";
import { AyarDugmesi } from "@/components/AyarDugmesi";
import { kartHisiKur, KART_KAMERA, KART_KAMERA_DIKEY_EK } from "./_kartAyar";
import { ayarPaneliAcik, panelKapaliysa } from "@/lib/ayarPaneli";

// ---- yarış sabitleri ----
// Yarış süresi: kullanıcı şartı önce "birkaç dakika araba kullansınlar",
// Kasım 2026'da "yarışlar UZUN sürsün". Pistler 2850-4750 birim (tur 95-158
// sn) ve 2 TUR → yarış 3.2-5.3 dk. Araştırma (çocuk ekran süresi): 3-5 yaş
// için 2.5-4, 6-8 yaş için 4-7 dk; pistler kolaydan zora o bandı izler.
// ⚠️ 3 tur DEĞİL: uzun pistte aynı manzarayı üçüncü kez dönmek sıkıcı.
const LAPS = 2;
/**
 * 10 yarışçı (eskiden 6). MKW geliştiricileri 24'ü seçti çünkü "dağılan
 * yarışçılarla yollar ıssız ve yalnız görünüyordu"; geniş yolumuz da az
 * araçla boş kalıyordu. Kart başına TEK çizim çağrısı (blok model) ve ortak
 * tekerlek örneklemesi sayesinde 10 kart eski 6'dan daha ucuz.
 */
const RACERS = 10;
const DT_MAX = 0.05;


// ⚠️ HIZLANMA / DİREKSİYON / DRIFT `_kartSurus.ts`'te (oyun ile bekçi aynı
// işlevleri çağırır). Eski sabit ivme (14) ve sabit yanal hız (15 b/sn)
// "araba değil kayan kutu" hissinin kaynağıydı — gerekçe orada.
// (BASE_MAX: `_kartSabit.ts`.)
// (TURBO_MAX: `_kartSabit.ts`.)
// (OFFROAD_MAX: `_kartSabit.ts`.)
const MUD_MAX = 9;             // yanlış kapı / muz
// (TURBO_TIME: `_kartSabit.ts`.)
const STAR_TIME = 5.0;
// (MUD_TIME: `_kartSabit.ts`.)
// (SPIN_TIME: `_kartSabit.ts`.)
// 🪶 tüy: yüksek zıplama. 11 iken tepe ancak 2 birimdi, çocuk hiçbir şeyin
// değiştiğini fark etmiyordu ("tüy bir işe yaramıyor"). 18 ile tepe ≈5.4
// birim, havada ~1.2 sn kalınır: muzların ve çimin üstünden uçulur, inişte
// kısa turbo verilir — artık kullanıldığı belli olan bir güç.
// (HOP_V: `_kartSabit.ts`.)
const HOP_BOOST = 1.4;         // inişte verilen kısa hız
// (GRAVITY: `_kartSabit.ts`.)
// 🟧 ZIPLAMA RAMPASI (yeni): tüyden alçak (tepe ≈2.8 birim), inişte kısa turbo.
// Araştırma: düzlük "nereye gidersen git aynı" hissettirir; 3-5 yaş için
// beceri girdisi değil OTOMATİK olay (rampaya girmek yeter).
// (ZIPLA_V: `_kartSabit.ts`.)
const ZIPLA_TURBO = 0.9;
// 🪙 ALTIN (yeni): her altın üst hızı %1.2 artırır, en çok 10 altın (+%12).
// Kaybedilmez (uygulama ilkesi: kazanılanı kaybetme korkusu tekrar oynamayı
// engeller) — muz da altın götürmez. Yalnız OYUNCU toplar.
const PARA_HIZ = 0.012;
const PARA_TAVAN = 10;

// ---------------- TEKERLEK GÖRSELİ ----------------
// ⚠️ ÖLÇÜLDÜ (`tools/perf/teker.mjs`): eski kurulumda ön tekerlek tam
// savrulmada aksını yataydan **35.5°** kaldırıyor ve yerden **0.373 birim**
// (kendi yarıçapının %60'ı) yükseliyordu — kullanıcı bunu "sanki ön tekerler
// havadaymış gibi" diye bildirdi. İki ayrı kusur aynı görüntüyü veriyordu:
//  (1) GÖVDE EĞİMİ tekerleği de yatırıyordu. Gerçek araçta gövde süspansiyon
//      üzerinde yatar, tekerlek YERDE KALIR — bu yüzden eğim artık `shell`
//      düğümüne uygulanır, tekerlekler `body`nin doğrudan çocuğudur.
//  (2) Yuvarlanma (X) ile direksiyon (Y) AYNI Euler'deydi. three.js "XYZ"
//      sırasında matris Rx·Ry olur: direksiyon ekseni, sürekli büyüyen
//      yuvarlanma açısıyla birlikte devriliyordu (Unity forumlarındaki
//      klasik "ön teker gimbal" sorunu). Artık AYRI düğümler: göbek (hub)
//      yalnız direksiyonu, çocuğu olan tekerlek yalnız yuvarlanmayı döndürür.
// [yanal, ileri, ölçek] — İLK İKİSİ ÖN (direksiyona çevrilenler); ön = +Z,
// yerel +X = SOL (lookAt yerel +Z'yi ileri çevirdiği için).
const WHEEL_SPEC = [
  [-1.25, 1.25, 1], [1.25, 1.25, 1], [-1.3, -1.35, 1.14], [1.3, -1.35, 1.14],
] as const;
const WHEEL_R = 0.62;          // CylinderGeometry yarıçapı (ölçekle çarpılır)
const WHEELBASE = 2.6;         // ön-arka aks arası (1.25 + 1.35)
const TRACK_W = 2.5;           // ön tekerlekler arası (1.25 × 2)
// Direksiyon kilidi ≈30°: gerçek binek araçta 30-40°, kartlarda ~25°.
// (MAX_LOCK: `_kartSabit.ts`.)
// Girdi payı: araç sağa DÖNERKEN tekerlek görünür biçimde sağa dönsün
// (dönme hızından okunur, en çok bu kadar). Kavis payı ise fiziksel:
// bisiklet modeli δ = atan(L·κ).
// (STEER_INPUT: `_kartSabit.ts`.)
/**
 * 🎚️ AYAR PANELİ (`_kartAyar.ts`): oyun yukarıdaki sabitleri bu nesneden OKUR, panel sürgüsü nesnenin
 * alanına yazar. Varsayılanlar `_kartSabit.ts`tedir (oyun, panel, bekçiler oradan okur); panel kapalıyken ve
 * geçersiz kılma yokken değerler aynıdır.
 * ARGÜMANSIZ çağrılır: varsayılanlar yalnız `_kartSabit.ts`ten gelir (oyunda yerel kopya sabit panele
 * sızamaz; bekçi `ayarOyunlar.test.ts` oyun modülünü yükleyip kayıtlı varsayılanları `_kartSabit.ts` ile kıyaslar).
 */
const HIS = kartHisiKur();
/** İniş / çarpma ezilmesinin süresi (sn). */
const EZIL_SURE = 0.22;
/** Yarışçı çarpışması: ileri ve yanal temas mesafesi (kart ~4 × 2.6 birim). */
const CARP_S = 3.4;
const CARP_U = 2.6;
/** Sıradaki kapıya bu kadar (birim) kala oyuncu itilmez — şeridi korunur. */
const CARP_KAPI_PAYI = 90;
/**
 * Hız çizgileri: açı (0° = sağa, 90° = aşağı), gecikme, süre. Yalnız iki
 * YAN ve AŞAĞI EĞİK (8°…52° ve 128°…172°): tam aşağısı kartın, yukarısı
 * kapının alanı. ⚠️ İlk sürüm yatay da çiziyordu (−24°…31°): beyaz çizgi
 * açık gökyüzünün üstünde görünmüyordu (ekran taraması) — zemin koyu.
 * Sabit tablo — her render'da rastgele olsaydı çizgiler yerinden zıplardı.
 */
const HIZ_CIZGILERI = [
  { a: 8, d: 0.0, s: 0.42 }, { a: 19, d: 0.21, s: 0.36 }, { a: 30, d: 0.09, s: 0.48 },
  { a: 41, d: 0.3, s: 0.4 }, { a: 52, d: 0.15, s: 0.45 },
  { a: 128, d: 0.05, s: 0.44 }, { a: 139, d: 0.26, s: 0.38 }, { a: 150, d: 0.12, s: 0.47 },
  { a: 161, d: 0.33, s: 0.41 }, { a: 172, d: 0.18, s: 0.36 },
] as const;
/** Turbo / yıldız alevi (mini turbo kendi kademe rengini kullanır). */
const ALEV_TURBO = [0xffd166, 0xff7a18, 0xff4d2e] as const;
/** Pist dışında tekerden kalkan kırıntı — zeminin rengi (çim, kum, kar, şeker…). */
const KIRINTI: Record<string, readonly [number, number]> = {
  bahce: [0x6aa84f, 0x9a7b52], col: [0xe8c27a, 0xc99a5b], gece: [0x5b6b9a, 0x8a7fc0],
  kar: [0xffffff, 0xdbe7f5], sahil: [0xf2d9a0, 0xd9b77a], seker: [0xf9a8d4, 0xc4b5fd],
  orman: [0xc2783a, 0x7a9a3a], gokkusagi: [0xc4b5fd, 0xfbcfe8],
};
/** Drift başındaki görsel sıçrama: kalkış hızı ve yerçekimi (tepe ≈ 0.3 birim). */
const HOP_GOR_V = 5;
const HOP_GOR_G = 42;
const STEER_LOOK = 4;          // kavis ölçümünde ileri bakış (birim)
// Göbek deseninin dönme simetrisi. Tekerleğin görsel açısal hızı
// π/(HUB_SPOKES·dt) ile sınırlanır: üstüne çıkınca zamansal örtüşme başlar
// ve tekerlek GERİYE dönüyormuş gibi görünür (wagon-wheel etkisi).
const HUB_SPOKES = 3;

// Soru sesinin zamanı (PROMPT_LEAD · PROMPT_GAP · efekt bekleme) tek
// kaynaktan: `_kartPist.ts` → `soruZamaniMi`.

const BOT_NAMES = ["Zeynep", "Yusuf", "Ayşe", "Ömer", "Elif", "Can", "Defne", "Kerem", "Mira"];
const BOT_COLORS = [0xf59e0b, 0xef4444, 0x8b5cf6, 0x06b6d4, 0xec4899, 0x3b82f6, 0xf97316, 0x14b8a6, 0xa855f7];
const PLAYER_COLOR = 0x22c55e;

// ---- özel güçler ----
// Aynı anda TEK güç taşınır ve hangisinin geleceği RASTGELEDİR (Partisi'yle
// aynı kural — sürpriz, her tur farklı). Işıkla anlatılır.
type PowerKind = "turbo" | "star" | "banana" | "feather";
// Güç adı ekranda `kartGucAdi(k)` ile (`_kartMetin.ts`) yazılır; burada yalnız simge ve renk.
const POWERS: Record<PowerKind, { emoji: string; hex: number }> = {
  turbo:   { emoji: "🍄", hex: 0xff7a18 },
  star:    { emoji: "⭐", hex: 0xfacc15 },
  banana:  { emoji: "🍌", hex: 0xfde047 },
  feather: { emoji: "🪶", hex: 0x38bdf8 },
};
const POWER_KINDS: PowerKind[] = ["turbo", "star", "banana", "feather"];
const randomPower = (): PowerKind => POWER_KINDS[Math.floor(Math.random() * POWER_KINDS.length)];

// ================= pistler =================
// Tablo ve geometri `_kartPist.ts`'te (oyun ile bekçi AYNI hesabı kullanır).
const TRACK_COUNT = TRACKS.length;

const PROGRESS_KEY = "elifba-kart-progress-v1";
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

function getUnlockedTrack(): number {
  if (isTestUnlockActive()) return TRACK_COUNT;
  try {
    const n = parseInt(localStorage.getItem(PROGRESS_KEY) || "1", 10);
    return Math.min(TRACK_COUNT, Math.max(1, isNaN(n) ? 1 : n));
  } catch { return 1; }
}
function unlockTrack(n: number) {
  try {
    if (n > getUnlockedTrack()) localStorage.setItem(PROGRESS_KEY, String(Math.min(TRACK_COUNT, n)));
  } catch { /* ignore */ }
}

// ================= tipler =================
type Phase = "tracks" | "race" | "finish";

interface Gate {
  s: number;
  // Soru kapı SIRASI GELİNCE dağıtılır (armGate) — yarış başında hepsine
  // birden dağıtılırsa SRS güncellenmediği için hepsi aynı harfi alıyor.
  target: ContentItem | null;
  options: ContentItem[];
  tries: number;            // soruyu sesli sorma denemesi (en fazla 2)
  done: boolean;
  said: number;
  botDone: Set<number>;
  panels: THREE.Mesh[];
  /** "Tabela" modunda kapının üstünde asılı duran GLİF panosu. */
  topPanel: THREE.Mesh | null;
  /** Hangi şıkkın hangi ŞERİTTE durduğu. 3 şıkta [0,1,2]; 2 şıkta [0,2]. */
  optionLanes: number[];
  group: THREE.Group;
  /** Bu kapı hangi modda kuruldu — yarış ortasında mod değişse bile sabit. */
  mode: AskMode;
  /** Bu turdaki sonuç (ilerleme şeridi ✓/✗ için); tur başında sıfırlanır. */
  dogru: boolean | null;
}

interface Banana {
  s: number;
  u: number;
  mesh: THREE.Object3D;
  alive: boolean;
}

interface Racer {
  id: number;
  name: string;
  isPlayer: boolean;
  s: number;              // pist boyunca mesafe (tur içinde)
  u: number;              // yanal sapma
  y: number;              // zıplama yüksekliği
  vy: number;
  v: number;              // ileri hız
  lap: number;
  turboT: number;
  /** Bir önceki karede hız rampasının üstünde miydi (ses GİRİŞTE çalar). */
  rampada: boolean;
  /** Zıplama rampasından havalandı mı (inişte kısa turbo). */
  ziplama: boolean;
  starT: number;
  mudT: number;
  spinT: number;          // savrulma (muz)
  glowT: number;
  drift: number;          // -1..1 yumuşatılmış yanal hız (gövde eğimi)
  // ── sürüş modeli (`_kartSurus.ts`) ──
  /** Yön açısı ψ, pistin teğetine göre (rad; + = sağa, u'nun pozitif yanı). */
  yon: number;
  /** Son karedeki dönme hızı dψ/dt (tekerlek açısı ondan okunur). */
  yonHizi: number;
  /** Drift: 0 yok, +1 sağa / −1 sola dönen virajda. */
  kayma: number;
  kaymaT: number;
  /** Son drift bittikten sonra yenisi başlamadan önce kalan bekleme (sn). */
  kaymaBekle: number;
  sarj: number;
  kademe: number;
  /** Drift görünüşü: gövdenin virajın içine dönüş açısı (yumuşatılmış, rad). */
  kaymaGor: number;
  /** Mini turbo: kalan süre ve kademesi (alev rengi). */
  mtT: number;
  mtKademe: number;
  /** Görsel sıçrama (drift başı "hop"u) — mantıktaki `y`den AYRI. */
  hopY: number;
  hopV: number;
  /** İniş/çarpma ezilmesi (sn, geri sayar). */
  ezilT: number;
  /** Gövdenin öne/arkaya yatışı (rad, yumuşatılmış) — gaz/fren hissi. */
  yunuslama: number;
  vOnce: number;
  /** Çarpışmadan kalan yanal itiş (birim/sn, söner). */
  itU: number;
  skill: number;          // bot: ideal çizgide kalma
  targetU: number;
  homeU: number;
  gateChoice: number | null;
  finished: number | null;
  steer: number;          // ön tekerlek açısı (rad, yumuşatılmış; + = sola)
  group: THREE.Group;
  body: THREE.Group;
  shell: THREE.Group;     // gövde kabuğu — EĞİM burada, tekerlekler yatmaz
  hubs: THREE.Object3D[]; // teker göbeği: YALNIZ direksiyon (Y)
  wheels: THREE.Object3D[]; // göbeğin çocuğu: YALNIZ yuvarlanma (X)
  steerWheel: THREE.Object3D | null;  // sürücünün elindeki direksiyon
  bodyMat: THREE.MeshStandardMaterial;
  aura: THREE.Mesh | null;
}

const KartGame = () => {
  const navigate = useNavigate();
  useLockBodyScroll();
  // ⛶ Uygulamada çubuklar kendiliğinden gizlenir, oyundan çıkınca tam ekran kapanır (tarayıcıda yarış
  // başında zaten isteniyor; çocuk çıkarsa HUD'daki düğmeyle geri döner).
  useTamEkranYasami();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [phase, setPhase] = useState<Phase>("tracks");
  const [track, setTrack] = useState(1);
  const [unlocked, setUnlocked] = useState(() => getUnlockedTrack());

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
  // ⚠️ REKORLAR KANCAYLA OKUNUR, render sırasında `getOyunKaydi()` ile DEĞİL:
  // öyleyken pist listesi her render'da 3 pist × 2 kez localStorage okuyup
  // JSON ayrıştırıyordu (ve yeni rekor kartlara yansımıyordu — kanca olay
  // dinliyor, düz okuma dinlemiyor).
  const kayitlar = useOyunKayitlari();
  // Tur zamanlaması — ref, çünkü her karede okunuyor ve render tetiklememeli.
  const turBasiRef = useRef(0);
  const enIyiTurRef = useRef<number | null>(null);
  const [hud, setHud] = useState({
    place: 1, lap: 1, pct: 0, kmh: 0, correct: 0, wrong: 0,
    /** Bu turun ilerlemesi (0..1) — ilerleme şeridi. */
    tur: 0,
    /** Botların bu turdaki yeri (0..1; öndeki 1'e, geride kalan 0'a yaslanır). */
    botlar: [] as number[],
    /** Kapı sonuçları (bu tur): null = henüz geçilmedi. */
    kapilar: [] as (boolean | null)[],
    para: 0,
  });
  /** Şeridin sabit kısmı: kapıların ve bölgelerin tur içindeki yeri. */
  const [serit, setSerit] = useState<{ kapilar: number[]; bolgeler: Array<{ ad: string; simge: string; bas: number }> } | null>(null);
  /** 🪙 Toplanan altın (yarış boyu; kaybedilmez). */
  const paraRef = useRef(0);
  /** Hız çizgisi katmanı — opaklık doğrudan DOM'a yazılır (her karede render yok). */
  const hizRef = useRef<HTMLDivElement>(null);
  const [power, setPower] = useState<PowerKind | null>(null);
  const [activePower, setActivePower] = useState<PowerKind | null>(null);
  const [prompt, setPrompt] = useState<ContentItem | null>(null);
  // "Şimşek" modu: glif ekranın ortasında parlar, seçilen süre sonra söner.
  // (Ad `flash` DEĞİL — o zaten oyunun bildirim şeridinde kullanılıyor.)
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
  // Her kapının modu değişebilir: sayı ve İngilizce harfler sesli sorulur.
  const [promptMode, setPromptMode] = useState<AskMode>("klasik");
  const [flash, setFlash] = useState<{ k: number; text: string; good: boolean; kart?: ContentItem } | null>(null);
  const [result, setResult] = useState<{ place: number; correct: number; wrong: number } | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  /**
   * ARAYÜZ ISITMASI. Tarayıcı bir çizim türünü (renk geçişi, gölge, iç gölge, yuvarlak köşeli resim…) İLK
   * kullandığında ekran kartına program derletir; o sırada ekrana hiçbir kare gitmez. Ölçüldü (Aralık 2026,
   * tarayıcı izi): ilerleme çubuğunun renk geçişi yarış başladıktan yarım saniye sonra ilk kez boyanınca
   * 120 ms, ilk doğru cevabın yazısı ve güç düğmesi belirince 50-140 ms donuk kare. Çözüm 3B sahnedekiyle
   * aynı (`isitmaCizimi`): yarışta belirecek her arayüz öğesi sayımdan ÖNCE, sahne derlenirken bir kez
   * boyanır. O sırada üstünü zemin renginde bir perde örter (`data-arayuz-isinma`, kural `index.css`te), çocuk bir şey görmez.
   */
  const [isinma, setIsinma] = useState(false);
  const teaseRef = useRef(gardenTease(getGameLang()));

  useRemedyOnGameOver(phase === "finish");

  const racersRef = useRef<Racer[]>([]);
  const gatesRef = useRef<Gate[]>([]);
  const bananasRef = useRef<Banana[]>([]);
  const ctrlRef = useRef({
    dir: 0 as -1 | 0 | 1,
    dragU: null as number | null,
    usePower: false,
    running: false,
  });
  const powerRef = useRef<PowerKind | null>(null);
  const statsRef = useRef({ correct: 0, wrong: 0 });
  const flashK = useRef(0);
  const flashTimer = useRef<number | null>(null);
  useEffect(() => () => { if (flashTimer.current) window.clearTimeout(flashTimer.current); }, []);
  const promptIdRef = useRef<string | null>(null);
  const [raceKey, setRaceKey] = useState(0);

  // Üçüncü değer: yanlış kapıda DOĞRU cevabın yüzü. Dikey ekranda yeşile dönen pano çoğu kez kadrajın dışında kalır
  // ve araç onu çoktan geçmiştir; okuyamayan çocuk "hangisiydi"yi ancak böyle görür (yazı tek başına yetmez).
  const showFlash = useCallback((text: string, good: boolean, kart?: ContentItem) => {
    const k = (flashK.current += 1);
    // Araya giren başka bildirim ("2. TUR", "Kaydın!") doğru kartın yüzünü silmez: yüz yeni bildirime taşınır.
    setFlash((f) => ({ k, text, good, kart: kart ?? f?.kart }));
    // Yalnız EN SON bildirimin zamanlayıcısı tutulur: eskiler `k` tutmadığı için zaten bir şey yapmaz.
    // "Tekrar" ve sökülme onu iptal eder (çıplak zamanlayıcı yeni yarışın bildirimine dokunabiliyordu).
    if (flashTimer.current) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash((f) => (f && f.k === k ? null : f)), kart ? 1900 : 1200);
  }, []);

  const start = useCallback((t: number) => {
    if (bolumProMu("kart", t, premiumRef.current)) { setProBolum(t); return; }
    if (flashTimer.current) window.clearTimeout(flashTimer.current);
    flashTimer.current = null;
    flashK.current += 1;
    setFlash(null);
    setTrack(t);
    setRaceKey((k) => k + 1);
    setResult(null);
    setPrompt(null);
    setPromptMode("klasik");
    promptIdRef.current = null;
    powerRef.current = null;
    setPower(null);
    setActivePower(null);
    setHud({ place: 1, lap: 1, pct: 0, kmh: 0, correct: 0, wrong: 0, tur: 0, botlar: [], kapilar: [], para: 0 });
    paraRef.current = 0;
    turBasiRef.current = performance.now();
    enIyiTurRef.current = null;
    setPhase("race");
    // Düğmeyle zaten tam ekrandaysa ÜSTÜNE ikinci kat açılmasın (çıkış iki dokunuş isterdi).
    if (!document.fullscreenElement) wrapRef.current?.requestFullscreen?.().catch(() => { /* izin yoksa sorun değil */ });
  }, []);

  // ================= sahne + oyun döngüsü =================
  useEffect(() => {
    if (phase !== "race") return;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const def = TRACKS[Math.min(TRACKS.length, Math.max(1, track)) - 1];
    const ROAD_HALF = def.roadHalf;

    // ⚠️ KENAR YUMUŞATMA VE GÖLGE KALİTESİ CİHAZA GÖRE (bkz. `mobilKalite`):
    // yoğun telefon ekranında MSAA'nın farkı görünmez ama doldurulan piksel
    // sayısını katlar — Capacitor WebView'de en pahalı iş odur.
    const kalite = mobilKalite();
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: kalite.antialias, powerPreference: "high-performance" });
    // Sabit oran yerine UYARLANIR çözünürlük (bkz. _perf.ts): cihaz
    // kasıyorsa piksel sayısı düşer, rahatsa geri yükselir. Capacitor
    // WebView'de en büyük kazanç burada.
    // AKSİYON türü (bkz. `_perf.ts` → "TÜRE GÖRE KARE HIZI"): hedef 60, 45 altı kasıyor.
    const adaptiveRes = createAdaptiveResolution(
      renderer,
      () => ({ w: wrap.clientWidth || window.innerWidth, h: wrap.clientHeight || window.innerHeight }),
      AKSIYON_TEMPOSU,
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    // ⚠️ TON EŞLEME YOK (Kasım 2026): dünya ışıksız, rengini doğrudan
    // pikselden alıyor. ACES pastel oyuncak paletini kaydırıyordu (araştırma:
    // "maviler mora, turuncular sarıya kayar"); renkler artık çizildiği gibi.
    renderer.toneMapping = THREE.NoToneMapping;
    // ⚠️ GÖLGE HARİTASI YOK: mobilde en pahalı iş. Dünyanın ışığı vertex
    // rengine pişmiş (köşe gölgesi + ağaç altı), kartın altında yumuşak
    // gölge LEKESİ var (EoW figür gölgesi) — araştırmanın mobil tarifi.
    renderer.shadowMap.enabled = false;
    const webgl2 = renderer.capabilities.isWebGL2;
    /** Zayıf cihaz: daha dar dünya, daha az dekor, kısa görüş. */
    const dusuk = !webgl2 || (navigator.hardwareConcurrency ?? 8) <= 4;
    // Diorama efekti (odak bandı + renk + vinyet, tek geçiş). Yavaş cihazda
    // kendiliğinden kapanır (aşağıda, kare döngüsü).
    const diorama = dioramaKur(renderer, { msaa: kalite.antialias });
    const GORUS = dusuk ? 430 : 600;

    const scene = new THREE.Scene();
    const skyTop = new THREE.Color(def.sky[0]);
    const skyBot = new THREE.Color(def.sky[1]);
    scene.background = skyBot.clone();
    // Sis rengi = UFUK rengi: parçaların akış kenarı ve uzak arazi gökyüzüne
    // erir (Minecraft'ın sisi de yalnız bunun için var).
    const sis = new THREE.Fog(def.sky[1], GORUS * 0.42, GORUS);
    scene.fog = sis;
    /**
     * ⚠️ SİS RENGİNİN YORUMU ÇİZİM YOLUNA BAĞLI. three.js sisi renk uzayı
     * dönüşümünden SONRA karıştırıyor: ekrana doğrudan çizerken sRGB
     * kodlanmış piksele DOĞRUSAL renk karışır ve ufuk gökyüzünden koyu
     * kalırdı. Diorama hedefine çizerken her şey doğrusal. Gök kubbesi iki
     * yolda da doğru; sis rengi yola göre ayarlanır.
     */
    const sisRengi = () => {
      if (diorama.etkin) sis.color.setHex(def.sky[1]);
      else sis.color.setHex(def.sky[1], THREE.LinearSRGBColorSpace);
    };
    sisRengi();

    const camera = new THREE.PerspectiveCamera(55, 1, 0.8, 1500);
    // Travma tabanlı sarsıntı (gameFeel.ts): muza basınca ve turbo alınca
    // kamera "canlı" olsun. ⚠️ Genlik dünya biriminde ve KÜÇÜK — kart
    // yarışında büyük sarsıntı virajı okunmaz yapıyor.
    // ⚠️ DÖNME BİLEŞENİ 0: ufuk eğilmesi (roll) en güçlü vestibüler
    // çakışma ekseni — araştırma, roll eklenince bulantının belirgin
    // arttığını söylüyor ve kullanıcı Koşusu'nda tam olarak bunu
    // bildirdi ("kameranın oynaması gözü yoruyor"). Çarpma sarsıntısının
    // GÖRÜLEN kısmı zaten kayma; dönme az katkı, çok maliyet.
    const sarsinti = createSarsinti(0.55, 0);

    const disposables: { dispose(): void }[] = [];
    const keep = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(x: T): T => {
      disposables.push(x);
      return x;
    };

    // ---------- ışık: YALNIZ kartlar ve oyuncak nesneler için ----------
    // Dünya ışıksız (pişmiş). Kartlar parlak plastik: yarım küre dolgu +
    // sıcak ana ışık SOL ÜSTTEN (dokulardaki ışıkla aynı yön) + oda
    // ortamından yumuşak yansıma — araştırma: "plastik hissi geniş, yumuşak
    // vurgudan gelir; ortam haritası olmadan Standard malzeme donuk kalır".
    scene.add(new THREE.HemisphereLight(skyTop.getHex(), def.grass, 1.5));
    const sun = new THREE.DirectionalLight(0xfff1d6, 2.3);
    sun.position.set(-60, 120, 80);
    scene.add(sun);
    {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const ortam = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = ortam;
      disposables.push(ortam);
      pmrem.dispose();
    }

    // ---------- gökyüzü kubbesi (gradyan) ----------
    // ⚠️ KUBBE KAMERAYI İZLER (bkz. kare döngüsü): pist 4750 birime çıktı,
    // merkezde sabit 900'lük kubbenin DIŞINA çıkılıyordu.
    const skyGeo = keep(new THREE.SphereGeometry(1200, 24, 16));
    const skyMat = keep(new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { top: { value: skyTop }, bottom: { value: skyBot } },
      vertexShader: `varying float vY; void main(){ vY = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 top; uniform vec3 bottom; varying float vY;
        void main(){ gl_FragColor = vec4(mix(bottom, top, clamp(vY*1.6+0.04,0.0,1.0)), 1.0);
        #include <colorspace_fragment>
        }`,
    }));
    const gok = new THREE.Mesh(skyGeo, skyMat);
    gok.frustumCulled = false;
    gok.renderOrder = -2;
    scene.add(gok);

    // ---------- pist eğrisi + lookup (bkz. `_kartPist.ts`) ----------
    // Eğri örneklenip LOOKUP tablosuna alınır; kapılar eğriliğe göre yerleşir.
    const ornek = pistOrnekle(def);
    const { pts, normals, curvature, TRACK_LEN, SEG, wrapS, idxOf } = ornek;
    const SAMPLES = pts.length - 1;
    /** İşaretli eğrilik (+ = sağa dönüş): drift virajın YÖNÜNÜ buradan okur. */
    const donus = isaretliEgrilik(ornek);
    const kirinti = KIRINTI[def.tema] ?? KIRINTI.bahce;
    // Kapılar viraj çıkışına düşmesin diye YAKLAŞIMI EN DÜZ yerlere
    // birlikte yerleştirilir (gerekçe ve ölçüm `kapiYerleri`nde).
    const gateSs: number[] = kapiYerleri(ornek, def.gates);
    /** Kapıya YAKLAŞIM koridoru — dekor buraya konmaz (görüşü kapatmasın). */
    const inGateSight = (s: number) => kapiGorusunde(ornek, gateSs, s);

    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();
    /**
     * Mantıksal (s,u) → dünya konumu.
     *
     * ⚠️ u'nun İŞARETİ: `normals` = UP × teğet, ama ileri bakan bir sürücünün
     * SAĞI = teğet × UP = −normal'dir. u'yu doğrudan normal'e eklemek
     * "u pozitif = SOL" anlamına geliyordu; sonuç: parmağı sağa kaydırınca
     * araç sola gidiyor, kapı şıkları ters sırada diziliyordu. Bu yüzden
     * u burada NEGATİF işaretle uygulanır — böylece u pozitif = sağ.
     * (Yol/kerb/çim şeritleri simetrik üretildiği için etkilenmez.)
     */
    const worldAt = (s: number, u: number, out: THREE.Vector3) => {
      const w = wrapS(s);
      const f = w / SEG;
      const i = Math.floor(f) % SAMPLES;
      const j = (i + 1) % SAMPLES;
      const k = f - Math.floor(f);
      out.copy(pts[i]).lerp(pts[j], k);
      tmpA.copy(normals[i]).lerp(normals[j], k).normalize();
      out.addScaledVector(tmpA, -u);
      return out;
    };

    // ---------- yol geometrisi ----------
    // Eğri boyunca şerit: her örnekte sol/sağ kenar → iki üçgen.
    /**
     * @param uOlcek doku yanal ölçeği (u = yanal konum / uOlcek). Yol ve kerb
     *   BLOK ölçeğinde: 16 piksel = 2 birim — dünyanın her yüzeyiyle AYNI
     *   piksel yoğunluğu (araştırma: "karışık doku yoğunluğu stili bozar").
     * @param vOlcek doku boyuna ölçeği (v = s / vOlcek).
     */
    const buildRibbon = (halfIn: number, halfOut: number, y: number, uOlcek = BLOK, vOlcek = BLOK) => {
      // ⚠️ Kenarlar her zaman KÜÇÜKTEN BÜYÜĞE sıralanır. Aksi hâlde (örneğin
      // sol taraf için −11 → −12.6 verilince) üçgen sarımı ters dönüyor,
      // yüzey normali aşağı bakıyor ve şerit görünmez oluyordu: kenar çizgisi
      // ile kerb yalnız bir tarafta çıkıyordu.
      const lo = Math.min(halfIn, halfOut);
      const hi = Math.max(halfIn, halfOut);
      const pos: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      for (let i = 0; i <= SAMPLES; i++) {
        const m = i % SAMPLES;
        const p = pts[m], n = normals[m];
        pos.push(p.x + n.x * lo, p.y + y, p.z + n.z * lo);
        pos.push(p.x + n.x * hi, p.y + y, p.z + n.z * hi);
        const v = (i * SEG) / vOlcek;
        uv.push(lo / uOlcek, v, hi / uOlcek, v);
      }
      for (let i = 0; i < SAMPLES; i++) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        idx.push(a, c, b, b, c, d);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return keep(g);
    };
    /**
     * Yol boyunca DİKEY şerit (kerb yanağı, yolun kalınlığı): yanal `u`da,
     * yoldan y0..y1. `boyunaV`: doku boyuna v'de döşenir (renkleri yol boyunca
     * sıralanan kerb için); değilse yatay u'da (taş duvar).
     */
    const buildDuvar = (u: number, y0: number, y1: number, vOlcek = BLOK, boyunaV = false) => {
      const pos: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      for (let i = 0; i <= SAMPLES; i++) {
        const m = i % SAMPLES;
        const p = pts[m], n = normals[m];
        const x = p.x + n.x * u, z = p.z + n.z * u;
        pos.push(x, p.y + y0, z, x, p.y + y1, z);
        const t = (i * SEG) / vOlcek;
        if (boyunaV) uv.push(0, t, 1, t);
        else uv.push(t, y0 / BLOK, t, y1 / BLOK);
      }
      for (let i = 0; i < SAMPLES; i++) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        idx.push(a, c, b, b, c, d);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      return keep(g);
    };

    const ayar = TEMA_AYAR[def.tema];
    // Yol: iri piksel TAŞ DÖŞEME (gerçekçi asfalt blok dünyada yabancıydı).
    // Rengi çevrenin hiçbir yerinde kullanılmayan bir ton (çölde kum gibi
    // bej değil kiremit) — araştırma: sürülebilir alan bir bakışta okunmalı.
    // Malzemeler IŞIKSIZ: dünyayla aynı pişmiş görünüm, ışık hesabı yok.
    const road = new THREE.Mesh(
      buildRibbon(-ROAD_HALF, ROAD_HALF, 0.02),
      keep(bukumEkle(new THREE.MeshBasicMaterial({ map: keep(yolDokusu(...ayar.yol)) }))),
    );
    scene.add(road);
    // Orta şerit: kesikli beyaz (yol boyunca 8 birimde bir).
    scene.add(new THREE.Mesh(
      buildRibbon(-0.35, 0.35, 0.04, 0.7, 8),
      keep(bukumEkle(new THREE.MeshBasicMaterial({ map: keep(seritDokusu()), alphaTest: 0.5 }))),
    ));
    // Yol kenar ÇİZGİSİ — asfaltın iki yanında düz beyaz şerit. Yol ile
    // dışını (kerb/çim/toprak) ayıran net bir kenar olmadan pistin sınırı
    // hız yaparken okunmuyordu; gerçek yollarda da bu çizgi vardır.
    const edgeMat = keep(bukumEkle(new THREE.MeshBasicMaterial({ color: 0xfdfdfd })));
    for (const s of [-1, 1]) {
      scene.add(new THREE.Mesh(buildRibbon(s * (ROAD_HALF - 0.75), s * (ROAD_HALF - 0.15), 0.045), edgeMat));
    }
    // Kerb: YÜKSELTİLMİŞ oyuncak bordür blokları — her 2 birimde bir renk
    // (Minecraft bloğu boyunda). Virajı okumayı kolaylaştırır; renkleri TEMADAN.
    const KERB_H = 0.4, KERB_W = 1.6;
    const kerbRenk = ayar.kerb ?? GOKKUSAGI;
    const kerbMat = keep(bukumEkle(new THREE.MeshBasicMaterial({ map: keep(kerbBlokDokusu(...kerbRenk)), side: THREE.DoubleSide })));
    for (const s of [-1, 1]) {
      scene.add(new THREE.Mesh(buildRibbon(s * ROAD_HALF, s * (ROAD_HALF + KERB_W), KERB_H, KERB_W, BLOK * kerbRenk.length), kerbMat));
      scene.add(new THREE.Mesh(buildDuvar(s * ROAD_HALF, 0.02, KERB_H, BLOK * kerbRenk.length, true), kerbMat));
    }
    // Yolun KALINLIĞI: kerbin dışından aşağı inen taş etek. Arazi yol
    // hizasında olduğu için çoğu pistte görünmez; gökkuşağında (yol havada)
    // yolu kalın bir oyuncak döşeme yapar — orada gökkuşağı bantlı.
    {
      const etek = keep(pikselle(new THREE.CanvasTexture(katmanTuvali(def.tema === "gokkusagi" ? "gokkusagi" : "kaleTas", 1))));
      const etekMat = keep(bukumEkle(new THREE.MeshBasicMaterial({ map: etek, side: THREE.DoubleSide })));
      for (const s of [-1, 1]) scene.add(new THREE.Mesh(buildDuvar(s * (ROAD_HALF + KERB_W), -4, KERB_H), etekMat));
    }

    // ---------- dünya: blok diorama (bkz. _kartDunya.ts / _kartTema.ts) ----------
    // Her pist kendi biyomunu ve ÜÇ BÖLGESİNİ kurar: arazi parçaları
    // kameranın çevresinde akar (`tema.guncelle`), uzak yapılar ve kemerler
    // sabittir. Eski çim şevi ve düz zemin düzlemi artık yok — yolun
    // çevresi blok arazi.
    const tema = temaKur({
      tema: def.tema, scene,
      keep: (x) => { disposables.push(x); return x; },
      ornek, ROAD_HALF, gateSs, inGateSight, dusuk, webgl2,
    });

    // Yol düzlemine yatık bir nesneyi yerleştirmenin GÜVENLİ yolu: bir grup
    // kur, grubu lookAt ile teğete çevir, düzlemi grubun İÇİNDE yatır.
    // rotation.x ve rotation.z'yi aynı nesnede birlikte vermek Euler sırası
    // yüzünden beklenmeyen eğrilik üretiyor.
    // Grubun +Z'si ileri (Object3D.lookAt +Z'yi hedefe çevirir). Düzlem
    // rotation.x = −90° ile yere yatar; bu dönüş düzlemin +Y'sini grubun
    // −Z'sine (GERİYE) taşır, bu yüzden dokunun "yukarısı" geriyi gösterirdi.
    // rotation.z = 180° düzlemi kendi içinde çevirip dokuyu ileri döndürür
    // (yüzey normali yine yukarı kaldığı için görünürlük bozulmaz).
    const flatOnTrack = (s: number, u: number, mesh: THREE.Object3D, lift = 0.1) => {
      const g = new THREE.Group();
      g.position.copy(worldAt(s, u, new THREE.Vector3()));
      g.position.y += lift;
      const ahead = worldAt(s + 10, u, new THREE.Vector3());
      g.lookAt(ahead.x, g.position.y, ahead.z);
      mesh.rotation.set(-Math.PI / 2, 0, Math.PI);
      g.add(mesh);
      scene.add(g);
      return g;
    };

    // ---------- başlangıç/bitiş çizgisi (piksel dama) ----------
    // Bayrak emojisi kaldırıldı: çizginin üstünde artık geri sayım lambalı
    // blok KEMER var (`_kartDunya.ts`, MKW'nin başlangıç kapısı gibi).
    {
      const tx = keep(pikselle(new THREE.CanvasTexture(katmanTuvali("damali", 1))));
      tx.repeat.set((ROAD_HALF * 2) / 4, 1);
      flatOnTrack(0, 0, new THREE.Mesh(
        keep(new THREE.PlaneGeometry(ROAD_HALF * 2, 4)),
        keep(bukumEkle(new THREE.MeshBasicMaterial({ map: tx }))),
      ), 0.06);
    }

    // ---------- soru kapıları ----------
    // ⚠️ Mod YARIŞ BAŞINDA bir kez okunur. Ortada değişirse kurulmuş kapıların
    // geometrisi (üst tabela var/yok) uymaz — bir sonraki yarışta geçerli olur.
    const askMode = oyunAskModu();
    const pool = gamePool();
    const gates: Gate[] = [];
    // gateSs yukarıda, eğrilik profiline göre hesaplandı (viraj çıkışı yok).
    // Pano şeridin %78'i (geniş yolda 6-7.8 birim — eskisinden büyük, uzaktan
    // okunur). Kapı çerçevesi ALTIN blok: oyun nesnesi, çevrenin hiçbir yerinde
    // kullanılmayan "ayrılmış" renk (araştırma, Sesame: etkileşimli şey
    // bir bakışta ayrışmalı) ve dünyayla AYNI piksel yoğunluğu.
    const PANO = (ROAD_HALF * 2 / 3) * 0.78;
    const PANO_Y = 1.3 + PANO / 2;
    const KIRIS_Y = PANO_Y + PANO / 2 + 1.4;
    const panelGeo = keep(new THREE.PlaneGeometry(PANO, PANO));
    const laneU = (i: number) => -ROAD_HALF + (i + 0.5) * (ROAD_HALF * 2 / 3);
    const laneOf = (u: number) => Math.max(0, Math.min(2, Math.floor(((u + ROAD_HALF) / (ROAD_HALF * 2)) * 3)));

    // Kapının SORUSU burada seçilmez — bkz. armGate. Yarış başında bütün
    // kapılara birden soru dağıtılırsa SRS durumu hiç değişmediği için
    // pickNextGameItem her seferinde AYNI harfi (müfredatın ilk görülmemiş
    // harfi = Elif) döndürüyordu; çocuk bütün yarış boyunca tek harf görüyordu.
    for (const gs of gateSs) {
      if (pool.length < 3) break;
      const g = new THREE.Group();
      const c = worldAt(gs, 0, new THREE.Vector3());
      g.position.copy(c);
      // lookAt GERİYE (aracın geldiği yön): Object3D.lookAt yerel +Z'yi
      // hedefe çevirdiğinden, böylece panonun ön yüzü (+Z normali) çocuğa
      // bakar — ileriye baktırılınca harfler AYNALANIYOR ve şeritler ters
      // sıralanıyordu. Bu dönüşle yerel +X = −normal = sürücünün sağı,
      // yani pano yanal konumu doğrudan laneU(i).
      const behind = worldAt(gs - 10, 0, new THREE.Vector3());
      g.lookAt(behind.x, c.y, behind.z);
      const panels: THREE.Mesh[] = [];
      // çerçeve: üst kiriş + dört direk (şeritleri ayırır), tek blok ağı
      g.add(tema.dunya.kutuMesh([
        { x: 0, y: KIRIS_Y, z: 0, w: ROAD_HALF * 2 + 2.4, h: 1.6, d: 1.6, yan: "altin" },
        ...[0, 1, 2, 3].map((i) => ({ x: -ROAD_HALF + (i / 3) * ROAD_HALF * 2, y: -0.5, z: 0, w: 1.2, h: KIRIS_Y + 0.5, d: 1.2, yan: "altin" as const })),
      ]));
      for (let i = 0; i < 3; i++) {
        // `transparent` BAŞTAN açık: geçilen kapı saydamlaşır (aşağıda) ve
        // çalışırken açmak gölgelendiriciyi yeniden derletir (kare düşer).
        // ⚠️ `map` de BAŞTAN dolu (aynı sebep): `map: null` ile kurulunca ön
        // derleme dokusuz programı derliyor, ilk kapı silahlanınca dokulu
        // program yarış BAŞINDA senkron derleniyordu (ölçüldü: ~120 ms kare).
        // Grup silahlanana kadar görünmez; doku `armGate`te değişir.
        const mat = keep(bukumEkle(new THREE.MeshBasicMaterial({ map: keep(blockedTexture()), side: THREE.DoubleSide, transparent: true })));
        const p = new THREE.Mesh(panelGeo, mat);
        // Grup lookAt(ileri) ile döndüğü için yerel +X = −normal = sürücünün
        // SAĞI; u da artık sağ yönünde ölçüldüğünden yerel x doğrudan laneU(i).
        p.position.set(laneU(i), PANO_Y, 0);
        g.add(p);
        panels.push(p);
      }
      // "Tabela" modunda glif kapının ÜSTÜNDE asılı durur (kiriş üstü) —
      // şıklar aşağıda yazılı adlardır. Diğer modlarda hiç oluşturulmaz.
      let topPanel: THREE.Mesh | null = null;
      if (askMode === "ustte") {
        const tm = keep(bukumEkle(new THREE.MeshBasicMaterial({ map: keep(blockedTexture()), side: THREE.DoubleSide, transparent: true })));
        topPanel = new THREE.Mesh(keep(new THREE.PlaneGeometry(PANO * 1.1, PANO * 1.1)), tm);
        topPanel.position.set(0, KIRIS_Y + 1.8 + PANO * 0.55, 0);
        g.add(topPanel);
      }
      g.visible = false;   // sorusu dağıtılana kadar boş pano gösterme
      scene.add(g);
      gates.push({
        s: gs, target: null, options: [], tries: 0, done: false, said: 0,
        botDone: new Set(), panels, topPanel, group: g,
        mode: askMode, optionLanes: [0, 1, 2], dogru: null,
      });
    }
    gatesRef.current = gates;
    setSerit({ kapilar: gates.map((g) => g.s / TRACK_LEN), bolgeler: tema.dunya.bolgeler });
    // Son kapının cevaplandığı an (sn) — sıradaki sorunun sesi bunun üstüne
    // binmesin diye PROMPT_GAP kadar beklenir.
    let lastGateT = -99;

    // Kapıya SIRASI GELİNCE soru dağıt. Bir önceki kapı cevaplanıp
    // recordGameAnswer çalıştıktan sonra çağrıldığı için SRS durumu güncel:
    // seviye/aciliyet/karışıklık ısısı hesaba katılır ve harf gerçekten değişir.
    // "Öğret" modu kapıları İKİŞERLİ kullanır: önce ÖĞRETME kapısı (tek büyük
    // harf, geçerken adını söyler), hemen ardından AYNI harfin SINAMA kapısı.
    // Böylece oyun harfi önce tanıtır, sonra yoklar — kullanıcının teşhisi
    // ("oyun düzgün öğretmiyor") tam olarak buydu.
    // Kapı dokuları karede bir tane GPU'ya yüklenir; sıra boşalana kadar kapı
    // gizli (ölçüldü: üç dokunun aynı karede yüklenmesi ilk kapıda uzun kare
    // veriyordu, bkz. `_sahneHazirlik.ts`).
    const dokular = dokuSirasi(renderer, scene, () => diorama.ciz(scene, camera));
    const armGate = (g: Gate) => {
      const target = pickNextGameItem(pool) || pool[0];
      // Sayılar ve İngilizce harfler dinle → doğru kapıyı seç akışını kullanır.
      // Modu her kapı kurulumunda yeniden seç: önceki turdaki hedefin modu
      // aynı Gate nesnesinde kalıp başka bir konuyu sessizleştirmesin.
      g.mode = kartGateMode(askMode, target);
      // YENİ MODLAR: şıklar harfin YAZILI ADI, soru glifin kendisi.
      // Adı olmayan öğede (translit boş) ya da yeterli benzer ad bulunamazsa
      // o kapı sessizce KLASİĞE düşer — oyun kilitlenmesin.
      const yeniMod = g.mode !== "klasik" && okunurAd(target) !== null;
      const sikSayisi = g.mode === "flash" ? FLASH_SIK : USTTE_SIK;
      const wrongs = yeniMod
        ? pickNameWrongs(pool, target, sikSayisi - 1)
        : pickWrongs(pool, target, 2);
      const yeterli = yeniMod ? wrongs.length >= sikSayisi - 1 : wrongs.length >= 2;
      if (!yeterli) {
        if (!yeniMod) { g.done = true; return; }
        // yeni modda çeldirici bulunamadı → klasiğe düş
        const kw = pickWrongs(pool, target, 2);
        if (kw.length < 2) { g.done = true; return; }
        g.mode = "klasik";
        g.options = shuffle([target, ...kw]);
      } else {
        g.options = shuffle([target, ...wrongs]);
      }
      g.target = target;
      g.tries = 0;
      // 2 şıkta ORTA şerit boş kalır: şıklar dışa (0 ve 2) yerleşir, çocuk
      // sağa mı sola mı gittiğine karar verir. 3 şıkta her şerit dolu.
      g.optionLanes = g.options.length === 2 ? [0, 2] : [0, 1, 2];
      // Kaydı ŞİMDİDEN yükle: soru PROMPT_GAP kadar sonra çalacak, o arada
      // dosya inmiş olsun. Yavaş bağlantıda ilk kez duyulan bir harfin mp3'ü
      // yüklenirken çocuk kapıyı geçebiliyordu.
      preloadItems([target]);
      // Kullanılmayan şerit BOŞ BIRAKILMAZ: 2 şıklı modda orta pano boş
      // kalınca oyun bozuk görünüyordu (kullanıcı bildirdi). Oraya "burası
      // cevap değil" diyen çapraz taralı kapalı plaka konur.
      g.panels.forEach((p) => {
        const m = p.material as THREE.MeshBasicMaterial;
        m.map = keep(blockedTexture());
        m.color.set(0xffffff);
        m.opacity = 1;
        m.needsUpdate = true;
        p.visible = true;
      });
      g.options.forEach((opt, k) => {
        const p = g.panels[g.optionLanes[k]];
        const m = p.material as THREE.MeshBasicMaterial;
        // Doku BURADA çizilmez: sıraya girer, karede biri çizilip GPU'ya
        // yüklenir (`dokuSirasi`); kapı hepsi bitene kadar gizli kalır.
        const klasik = g.mode === "klasik";
        m.color.set(0xffffff);
        p.visible = true;
        dokular.ekle(p, () => (klasik
          ? keep(letterTexture(opt.emoji ?? "?"))
          : keep(wordTexture(okunurAd(opt) ?? "?"))));
      });
      if (g.topPanel) {
        const tm = g.topPanel.material as THREE.MeshBasicMaterial;
        tm.opacity = 1;
        dokular.ekle(g.topPanel, () => keep(letterTexture(target.emoji ?? "?")));
        g.topPanel.visible = g.mode === "ustte";
      }
    };

    // ---------- hız rampaları ----------
    // Hız rampası: üstünde İLERİ bakan oklar. Düz mavi bir dikdörtgen
    // hızlandırdığını anlatmıyordu; akan ok deseni "buraya bas, fırla" der.
    const padCv = document.createElement("canvas");
    padCv.width = 64; padCv.height = 64;
    {
      const g = padCv.getContext("2d")!;
      g.fillStyle = "#0284c7";
      g.fillRect(0, 0, 64, 64);
      g.strokeStyle = "#ffffff";
      g.lineWidth = 13;
      g.lineCap = "round";
      g.lineJoin = "round";
      // Doku "yukarısı" (+v) ileri yöne bakar → oklar ileriyi gösterir.
      // İki İRİ ok: uzaktan ve eğik açıdan bakınca sık/ince oklar düz çizgiye
      // dönüşüp "ok" olarak okunmuyordu.
      for (const cy of [17, 47]) {
        g.beginPath();
        g.moveTo(9, cy + 13);
        g.lineTo(32, cy - 12);
        g.lineTo(55, cy + 13);
        g.stroke();
      }
    }
    const padTex = keep(new THREE.CanvasTexture(padCv));
    padTex.wrapS = padTex.wrapT = THREE.RepeatWrapping;
    padTex.repeat.set(1, 1);
    padTex.colorSpace = THREE.SRGBColorSpace;
    padTex.magFilter = THREE.NearestFilter;
    const padMat = keep(bukumEkle(new THREE.MeshBasicMaterial({
      map: padTex, transparent: true, opacity: 0.95,
    })));
    // Rampanın ÜSTÜNDE havada duran ok işareti. Yerdeki desen yalnız üstüne
    // gelindiğinde okunuyor (yatık düzleme çok eğik açıdan bakılıyor); sprite
    // her zaman kameraya döndüğü için uzaktan da "burada hızlanacaksın" der.
    // ⚠️ İŞARET EMOJİ DEĞİL: "⏫" emojisi dolu SARI bir kareydi ve rampanın
    // üstünde yolun ortasında dev bir levha gibi durup kapıyı örtüyordu
    // (ekran taramasında sekiz pistin altısında kapının önündeydi). Çizilmiş,
    // yarı saydam camgöbeği levha + beyaz çift ok aynı şeyi söylüyor ve
    // arkasındaki yolu gösteriyor.
    const padSignCv = document.createElement("canvas");
    padSignCv.width = padSignCv.height = 128;
    {
      const g = padSignCv.getContext("2d")!;
      g.fillStyle = "rgba(14,165,233,0.72)";
      g.beginPath();
      g.moveTo(28, 8); g.arcTo(120, 8, 120, 120, 22); g.arcTo(120, 120, 8, 120, 22);
      g.arcTo(8, 120, 8, 8, 22); g.arcTo(8, 8, 120, 8, 22); g.closePath();
      g.fill();
      g.lineWidth = 6; g.strokeStyle = "rgba(255,255,255,0.9)"; g.stroke();
      g.strokeStyle = "#ffffff"; g.lineWidth = 15; g.lineCap = "round"; g.lineJoin = "round";
      for (const cy of [50, 86]) {
        g.beginPath(); g.moveTo(34, cy + 12); g.lineTo(64, cy - 16); g.lineTo(94, cy + 12); g.stroke();
      }
    }
    const padSignTex = keep(new THREE.CanvasTexture(padSignCv));
    padSignTex.colorSpace = THREE.SRGBColorSpace;
    const padSignMat = keep(bukumEkle(new THREE.SpriteMaterial({
      map: padSignTex, transparent: true, depthWrite: false,
    })));
    const padSigns: THREE.Sprite[] = [];
    const pads: { s: number; u: number }[] = [];
    // Yerler `rampaYerleri`nden: kapının dibinde ve sorunun çaldığı yerde
    // rampa yok (rampa artık hızlanma sesi çalıyor — soru üstüne binmesin).
    for (const { s, i } of rampaYerleri(ornek, gateSs, def.pads)) {
      const u = (i % 2 ? 1 : -1) * ROAD_HALF * 0.45;
      flatOnTrack(s, u, new THREE.Mesh(keep(new THREE.PlaneGeometry(ROAD_HALF * 0.75, 13)), padMat), 0.14);
      const sign = new THREE.Sprite(padSignMat);
      const sp = worldAt(s, u, new THREE.Vector3());
      sign.position.set(sp.x, sp.y + 3.4, sp.z);
      sign.scale.setScalar(3.2);
      scene.add(sign);
      padSigns.push(sign);
      pads.push({ s, u });
    }

    // ---------- zıplama rampaları (yeni) ----------
    // Turuncu-beyaz oyuncak kama: üstünden geçen kart havalanır, inişte kısa
    // turbo. Soru penceresine düşmez (zıplama sesi kelimenin üstüne binmesin).
    const ziplar: { s: number; u: number }[] = [];
    const RAMPA_EN = ROAD_HALF * 0.55, RAMPA_BOY = 7, RAMPA_H = 1.3;
    {
      // kama: arkası yolda, önü RAMPA_H yüksekte (yerel +Z ileri)
      const w = RAMPA_EN / 2, L = RAMPA_BOY / 2, H = RAMPA_H;
      const pos = [
        -w, 0, -L, w, 0, -L, w, H, L, -w, H, L,      // eğik üst
        -w, 0, L, w, 0, L, w, H, L, -w, H, L,        // ön dikey yüz
        -w, 0, -L, -w, 0, L, -w, H, L,               // sol yan
        w, 0, -L, w, H, L, w, 0, L,                  // sağ yan
      ];
      const uv = [
        0, 0, RAMPA_EN / 2, 0, RAMPA_EN / 2, RAMPA_BOY / 2, 0, RAMPA_BOY / 2,
        0, 0, RAMPA_EN / 2, 0, RAMPA_EN / 2, 0.65, 0, 0.65,
        0, 0, RAMPA_BOY / 2, 0, RAMPA_BOY / 2, 0.65,
        0, 0, RAMPA_BOY / 2, 0.65, RAMPA_BOY / 2, 0,
      ];
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 8, 9, 10, 11, 12, 13]);
      const rampaGeo = keep(g);
      const rampaMat = keep(bukumEkle(new THREE.MeshBasicMaterial({ map: keep(rampaDokusu()), side: THREE.DoubleSide })));
      for (const { s, i } of ziplamaYerleri(ornek, gateSs, def.rampalar, pads.map((p) => p.s))) {
        const u = (i % 2 ? -1 : 1) * ROAD_HALF * 0.4;
        const grp = new THREE.Group();
        grp.position.copy(worldAt(s, u, new THREE.Vector3()));
        const ileri = worldAt(s + 10, u, new THREE.Vector3());
        grp.lookAt(ileri.x, grp.position.y, ileri.z);
        grp.add(new THREE.Mesh(rampaGeo, rampaMat));
        scene.add(grp);
        ziplar.push({ s, u });
      }
    }

    // ---------- muzlar ----------
    // Piksel muz (emoji değil): dünyanın piksel yoğunluğunda.
    const bananaMat = keep(bukumEkle(new THREE.SpriteMaterial({
      map: keep(muzDokusu()), transparent: true, depthWrite: false,
    })));
    const bananas: Banana[] = [];
    const addBanana = (s: number, u: number) => {
      const sp = new THREE.Sprite(bananaMat);
      const p = worldAt(s, u, new THREE.Vector3());
      sp.position.set(p.x, p.y + 1.1, p.z);
      sp.scale.setScalar(2.6);
      scene.add(sp);
      bananas.push({ s: wrapS(s), u, mesh: sp, alive: true });
    };
    // Yerler `muzYerleri`nden: kapının dibinde değil, SORUNUN ÇALDIĞI yerde
    // de muz yok (çocuk kelimenin ortasında kayıyordu — bkz. _kartPist.ts).
    for (const { s, i } of muzYerleri(ornek, gateSs, def.bananas, pads.map((p) => p.s).concat(ziplar.map((z) => z.s)))) {
      addBanana(s, ((i * 37) % 100 / 100 - 0.5) * ROAD_HALF * 1.5);
    }
    bananasRef.current = bananas;

    // ---------- altınlar (yeni) ----------
    // MKW'nin altın dizileri: uzun düzlükte "yapacak bir şey" (araştırma:
    // çocuk için 6-8 sn'den uzun olaysız aralık olmamalı). Beş altınlık dizi,
    // bazıları hafif S çizer; toplama sesi soru penceresine düşmez.
    const paralar: { s: number; u: number; alive: boolean }[] = [];
    {
      const dolu = pads.map((p) => p.s).concat(ziplar.map((z) => z.s), bananas.map((b) => b.s));
      for (const { s, i } of paraYerleri(ornek, gateSs, def.paralar, dolu)) {
        const u0 = (((i * 53) % 3) - 1) * ROAD_HALF * 0.45;
        const egri = i % 2 ? ROAD_HALF * 0.22 : 0;
        for (let k = 0; k < 5; k++) {
          paralar.push({ s: wrapS(s + k * (PARA_DIZI / 4)), u: u0 + Math.sin((k / 4) * Math.PI) * egri, alive: true });
        }
      }
    }
    const paraIM = new THREE.InstancedMesh(
      keep(new THREE.PlaneGeometry(1.9, 1.9)),
      keep(bukumEkle(new THREE.MeshBasicMaterial({ map: keep(paraDokusu()), alphaTest: 0.5, side: THREE.DoubleSide }))),
      Math.max(1, paralar.length),
    );
    paraIM.frustumCulled = false;
    scene.add(paraIM);
    disposables.push({ dispose: () => paraIM.dispose() });

    // ---------- kartlar: BLOK OYUNCAK (bkz. _kartModel.ts) ----------
    // Kart + sürücü TEK geometri (renkler vertex renginde) → yarışçı başına
    // TEK çizim çağrısı; eski kart ~25 ayrı Mesh'ti (6 yarışçı ≈ 150 çağrı).
    // Malzeme parlak PLASTİK (kenar ışığı + oda yansıması): araştırma —
    // "oyuncak hissi parlak, yumuşak vurgudan gelir". Sürücünün kafası iri
    // (figürün ~yarısı): "küçük gövdede büyük kafa sevimli okunur".
    const atlas = keep(karakterAtlasi());
    const botMat = keep(bukumEkle(plastik({ map: atlas, vertexColors: true, envMapIntensity: 0.7 })));
    const tekerGeo = tekerGeometrileri();
    keep(tekerGeo.lastik); keep(tekerGeo.jant);
    const tyreMat = keep(bukumEkle(new THREE.MeshStandardMaterial({ color: 0x3a3440, roughness: 0.75 })));
    // ⚠️ JANT DOKUSU: lastik de göbek de dönme eksenine göre simetrik —
    // desen olmadan yuvarlanma ekranda hiç görünmüyordu (kod döndürüyor,
    // göz hiçbir şey görmüyor). Sekizgen teker + desenli jant.
    const rimMat = keep(bukumEkle(new THREE.MeshStandardMaterial({
      // ⚠️ METALNESS DÜŞÜK: jant yandan baktığı için güneşi değil, yalnız
      // gökyüzü (hemisphere) ışığını alıyor; metalness diffuse'u kısıyordu.
      color: 0xffffff, map: hubTexture(HUB_SPOKES), roughness: 0.45, metalness: 0.05,
    })));
    /**
     * ⚠️ GÖRÜNEN TEKERLEKLER ORTAK ÖRNEK (InstancedMesh): 10 yarışçı × 4
     * teker × (lastik + jant) = 80 çizim çağrısı yerine 2. Göbek/tekerlek
     * DÜĞÜMLERİ aynen duruyor (direksiyon Y'de, yuvarlanma X'te — aşağıdaki
     * kurallar); her karede onların dünya matrisi örneğe kopyalanır.
     */
    const lastikIM = new THREE.InstancedMesh(tekerGeo.lastik, tyreMat, RACERS * 4);
    const jantIM = new THREE.InstancedMesh(tekerGeo.jant, rimMat, RACERS * 4);
    // EoW figür gölgesi: yarışçının altında yumuşak leke (gölge haritası yok).
    const golgeGeo = keep(new THREE.PlaneGeometry(4.2, 5.4));
    golgeGeo.rotateX(-Math.PI / 2);
    const golgeIM = new THREE.InstancedMesh(golgeGeo, keep(bukumEkle(new THREE.MeshBasicMaterial({
      map: keep(golgeLekesi()), transparent: true, depthWrite: false,
    }))), RACERS);
    golgeIM.renderOrder = 1;
    for (const im of [lastikIM, jantIM, golgeIM]) {
      im.frustumCulled = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(im);
      disposables.push({ dispose: () => im.dispose() });
    }
    /** Tekerleğin örnek matrisine eklenen yerel dönüş (yatık silindir) + arka teker ölçeği. */
    const tekerYerel = WHEEL_SPEC.map(([, , ws]) =>
      new THREE.Matrix4().makeRotationZ(Math.PI / 2).multiply(new THREE.Matrix4().makeScale(ws, 1, ws)));
    const auraGeo = keep(new THREE.SphereGeometry(2.6, 12, 8));

    const makeRacer = (id: number, name: string, color: number, isPlayer: boolean, homeU: number): Racer => {
      const group = new THREE.Group();
      const body = new THREE.Group();
      // ⚠️ KABUK AYRI DÜĞÜM: gövde eğimi (drift) YALNIZ buna uygulanır.
      // Tekerlekler `body`nin doğrudan çocuğu kalır ki araç yatarken onlar
      // yerde kalsın — gerçek araçta da gövde süspansiyon üzerinde yatar,
      // lastik yere basmaya devam eder.
      const shell = new THREE.Group();
      body.add(shell);
      // Oyuncunun KENDİ malzemesi var: güç ışığı (emissive) yalnız onu yakar.
      const bodyMat = isPlayer
        ? keep(bukumEkle(plastik({ map: atlas, vertexColors: true, envMapIntensity: 0.8, kenar: 0.34 })))
        : botMat;
      // ⚠️ MODELİN ÖNÜ +Z'DİR. `Object3D.lookAt` kamera OLMAYAN nesnelerde
      // yerel **+Z** eksenini hedefe çevirir (kameralarda −Z). Model −Z'ye
      // bakacak şekilde kurulduğunda araç bütün yarışı geri geri gidiyordu.
      const kabuk = kartKabugu(color, id);
      keep(kabuk.geo);
      shell.add(new THREE.Mesh(kabuk.geo, bodyMat));
      // Direksiyon simidi yalnız OYUNCUDA ayrı düğüm (kamera onu görür, döner).
      let wheelRing: THREE.Object3D | null = null;
      if (isPlayer) {
        wheelRing = new THREE.Mesh(keep(direksiyonGeo()), keep(bukumEkle(new THREE.MeshStandardMaterial({ color: 0x4b4660, roughness: 0.5 }))));
        wheelRing.position.copy(kabuk.direksiyon);
        wheelRing.rotation.x = -0.5;
        shell.add(wheelRing);
      }
      // ⚠️ İKİ KATLI TEKERLEK: göbek (hub) YALNIZ direksiyonu (Y), çocuğu olan
      // tekerlek YALNIZ yuvarlanmayı (X) döndürür. Tek düğümde toplanınca
      // three.js "XYZ" Euler sırası matrisi Rx·Ry yapıyor, yani direksiyon
      // ekseni sürekli büyüyen yuvarlanma açısıyla devriliyordu.
      // İlk iki eleman ÖN tekerlek (direksiyona çevrilenler) — ön = +Z.
      const hubs: THREE.Object3D[] = [];
      const wheels: THREE.Object3D[] = [];
      for (const [wx, wz, ws] of WHEEL_SPEC) {
        const hub = new THREE.Group();
        hub.position.set(wx, WHEEL_R * ws, wz);
        const w = new THREE.Group();
        hub.add(w);
        body.add(hub);          // ⚠️ kabuğun DEĞİL gövdenin çocuğu
        hubs.push(hub);
        wheels.push(w);
      }

      group.add(body);

      // İsim tabelası YALNIZ BOTLARDA. ⚠️ Oyuncunun "Sen" tabelası ve üstündeki
      // ok YÜKSEK kamerada (diorama) ÖNDEKİ arabanın üstüne izdüşüyordu —
      // ekran taramasında başlangıç ızgarasında ve kapı önünde ok BAŞKA
      // arabayı gösteriyordu. Oyuncu yerdeki halkayla işaretlenir (`oyuncuHalka`).
      if (!isPlayer) {
        const tag = new THREE.Sprite(keep(bukumEkle(new THREE.SpriteMaterial({
          map: nameTexture(name, "#334155"), transparent: true,   // önbellekli doku: keep() ETME
        }))));
        tag.scale.set(3.2, 0.8, 1);
        tag.position.y = 4.7;
        tag.name = "tag";
        group.add(tag);
      }

      let aura: THREE.Mesh | null = null;
      if (isPlayer) {
        // güç aurası
        aura = new THREE.Mesh(auraGeo, keep(bukumEkle(new THREE.MeshBasicMaterial({
          color: 0xffffff, transparent: true, opacity: 0,
          blending: THREE.AdditiveBlending, depthWrite: false,
        }))));
        aura.position.y = 1.5;
        aura.visible = false;
        group.add(aura);
      }

      scene.add(group);
      return {
        id, name, isPlayer, s: 0, u: homeU, y: 0, vy: 0, v: 0, lap: 1,
        turboT: 0, rampada: false, ziplama: false, starT: 0, mudT: 0, spinT: 0, glowT: 0, drift: 0, steer: 0,
        yon: 0, yonHizi: 0, kayma: 0, kaymaT: 0, kaymaBekle: 0, sarj: 0, kademe: 0, kaymaGor: 0, mtT: 0, mtKademe: 0,
        hopY: 0, hopV: 0, ezilT: 0, yunuslama: 0, vOnce: 0, itU: 0,
        // ⚠️ Bot becerisi = İDEAL ÇİZGİDE KALMA (viraj alma), kapı seçimi
        // değil. Zorlukta botlar virajı daha iyi alır, yarış sıkışır.
        skill: isPlayer ? 1 : Math.min(1, (def.botSkill[0] + Math.random() * (def.botSkill[1] - def.botSkill[0])) * zorlukAyari().baslangic),
        targetU: homeU, homeU, gateChoice: null, finished: null,
        group, body, shell, hubs, wheels, steerWheel: wheelRing, bodyMat, aura,
      };
    };

    const racers: Racer[] = [makeRacer(0, kartMetni("sen"), PLAYER_COLOR, true, 0)];
    // Başlangıç ızgarası: oyuncu ORTADA, botlar ÖNÜNDE üç sıra (MKW'de de
    // çocuk grubun içinden başlar; doğru cevabın turbosuyla öne geçer).
    // ⚠️ Botları oyuncunun ARKASINA dizmek kamerayı doldurup oyuncuyu
    // tamamen kapatıyordu — kamera kimsenin arkasında değil.
    const IZGARA: Array<[number, number]> = [
      [5, -0.32], [5, 0.32], [5, -0.68], [5, 0.68], [11, 0], [11, -0.5], [11, 0.5], [17, -0.25], [17, 0.25],
    ];
    for (let i = 0; i < RACERS - 1; i++) {
      const [ds, uk] = IZGARA[i];
      const r = makeRacer(i + 1, BOT_NAMES[i], BOT_COLORS[i], false, uk * ROAD_HALF);
      r.s = wrapS(ds);
      racers.push(r);
    }
    racersRef.current = racers;
    statsRef.current = { correct: 0, wrong: 0 };

    // OYUNCU HALKASI: yolda, kartın çevresinde (gölge gibi zemine yapışık —
    // zıplarken yerde kalır). Önündeki ok gidiş yönünü gösterir.
    const halkaGeo = keep(new THREE.PlaneGeometry(9, 9));
    halkaGeo.rotateX(-Math.PI / 2);
    const oyuncuHalka = new THREE.Mesh(halkaGeo, keep(bukumEkle(new THREE.MeshBasicMaterial({
      map: keep(oyuncuHalkasiDokusu()), transparent: true, depthWrite: false, opacity: 0.92,
    }))));
    oyuncuHalka.renderOrder = 2;
    scene.add(oyuncuHalka);

    // Parçacıklar: KARE (Minecraft'ın parçacıkları gibi), iki havuz, İKİ çizim
    // çağrısı (`_kartEfekt.ts`). ⚠️ Kıvılcım KÜÇÜK ve PARLAK: fırlar, düşer,
    // küçülür. İlk sürüm 1.6 → 3.7 birime BÜYÜYEN soluk kareydi; yüksek
    // kamerada yolda duran büyük sarımsı bir leke gibi görünüyordu.
    const kivilcimDoku = keep(kivilcimDokusu());
    // ⚠️ KIVILCIM TOPLAMALI (additive) DEĞİL: açık renkli yolun üstünde
    // toplamalı mor/turuncu BEYAZA patlıyordu — ekran taramasında mor kademe
    // sarımsı-beyaz noktalar gibiydi, renk (asıl bilgi) okunmuyordu.
    const parlak = parcacikHavuzu({ adet: 260, doku: kivilcimDoku, toplamali: false });
    const duman = parcacikHavuzu({ adet: 160, doku: kivilcimDoku, toplamali: false, opaklik: 0.72 });
    for (const h of [parlak, duman]) {
      scene.add(h.mesh);
      disposables.push(h);
    }

    // ---------- boyutlandırma ----------
    const resize = () => {
      const w = wrap.clientWidth || window.innerWidth;
      const h = wrap.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize);

    // ---------- kontrol: sürükleme ----------
    // Partisi ile aynı hyper-casual kural: parmağı basılı tutup kaydır,
    // araç parmağı takip eder. "Şerit atla" swipe DEĞİL.
    let dragId: number | null = null;
    let dragPx = 0;
    let dragU0 = 0;
    let dragMoved = false;
    let dragAt = 0;
    const pxToU = () => (ROAD_HALF * 2.4) / Math.max(1, wrap.clientWidth);
    // 🎚️ Ayar paneli açıkken tuvale dokunuş oyuna gitmez (`panelKapaliysa`): sürgünün yanındaki sahneye
    // dokunmak direksiyon ya da güç sayılmasın. Bırakma sarılmaz (önceden basılmış parmak takılı kalmasın),
    // ama panel açıkken kalkan parmak güç kullanmaz.
    const onDown = panelKapaliysa((e: PointerEvent) => {
      if (dragId !== null) return;
      dragId = e.pointerId;
      dragPx = e.clientX;
      dragU0 = racersRef.current[0]?.u ?? 0;
      dragMoved = false;
      dragAt = performance.now();
      ctrlRef.current.dragU = dragU0;
    });
    const onMove = panelKapaliysa((e: PointerEvent) => {
      if (dragId !== e.pointerId) return;
      if (Math.abs(e.clientX - dragPx) > 8) dragMoved = true;
      const d = (e.clientX - dragPx) * pxToU();
      ctrlRef.current.dragU = Math.max(-ROAD_HALF - 4, Math.min(ROAD_HALF + 4, dragU0 + d));
    });
    const onUp = (e: PointerEvent) => {
      if (dragId !== e.pointerId) return;
      dragId = null;
      ctrlRef.current.dragU = null;
      // Kaydırmadan kısa DOKUNUŞ = özel gücü kullan. Çocuğun parmağı zaten
      // ekranın ortasında (direksiyon orada); köşedeki düğmeye uzanmak yerine
      // olduğu yere dokunabilsin.
      if (!dragMoved && performance.now() - dragAt < 260 && !ayarPaneliAcik()) ctrlRef.current.usePower = true;
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    // ---------- yardımcılar ----------
    const player = racers[0];
    const totalOf = (r: Racer) => (r.lap - 1) * TRACK_LEN + r.s;
    // 🧪 YALNIZ GELİŞTİRMEDE: tarayıcı ölçümü (`tools/perf/kartSoruSesi.cjs`)
    // her kapıda soru sesinin gerçekten çalıp çalmadığını kapı geçişleriyle
    // eşleştirebilsin. Üretimde `import.meta.env.DEV` false → düşer.
    if (import.meta.env.DEV) {
      (window as unknown as { __kart?: unknown }).__kart = {
        gates, player, racers, ctrl: ctrlRef.current, trackLen: TRACK_LEN, camera,
        // ölçüm: kurulu parça, çizim çağrısı, diorama durumu
        dunya: tema.dunya, renderer, diorama, paralar, ziplar,
      };
    }

    const spinOut = (r: Racer) => {
      if (r.spinT > 0 || r.starT > 0) return;
      r.spinT = HIS.SPIN_TIME;
      r.v *= 0.35;
      r.turboT = 0;
      if (r.isPlayer) {
        playSfx("stomp");
        showFlash(kartMetni("kaydin"), false);
        sarsinti.ekle(0.8);   // savrulma GÖRÜLSÜN, yalnız yazıyla anlatılmasın
      }
    };

    /** Viraj hız limiti: eğrilik arttıkça düşer (yanal ivme sınırı). */
    const cornerLimit = (s: number) => {
      const c = curvature[idxOf(s)];
      // a = v²·κ  →  v = √(a/κ). a ≈ 12 birim/sn² tutarsa viraj "tutar".
      return c < 1e-4 ? 999 : Math.sqrt(12 / c);
    };

    const wpos = new THREE.Vector3();
    const tmpM = new THREE.Matrix4();
    const tmpV = new THREE.Vector3();
    const tmpS = new THREE.Vector3();
    const tmpQ = new THREE.Quaternion();
    const YUKARI = new THREE.Vector3(0, 1, 0);
    /** Altın serisi: art arda toplanan altının sesi tizleşir (Mario'nun para kuralı). */
    let paraSeri = 0, sonParaT = -9;
    const wnext = new THREE.Vector3();
    // kavis ölçümü için iki ek örnek (tekerlek açısı — bisiklet modeli)
    const wcA = new THREE.Vector3();
    const wcB = new THREE.Vector3();
    const camPos = new THREE.Vector3();
    const camLook = new THREE.Vector3();
    /** Kameranın izlediği (gecikmeli) yön açısı ve itiş payı (0..1). */
    let camYon = 0;
    let camItis = 0;

    /**
     * Araçları (s,u)'dan dünyaya yerleştirir ve tekerlek/eğim animasyonunu
     * uygular. AYRI bir fonksiyon çünkü GERİ SAYIM sırasında da çağrılmalı:
     * yalnız step() içinde kalınca yarış başlamadan önce bütün araçlar
     * sahnenin merkezinde üst üste duruyordu.
     */
    const placeRacers = (dt = 0) => {
      // Görsel açısal hız tavanı: bir karede göbek deseninin yarım
      // simetri adımından fazla dönerse tekerlek geriye dönüyormuş gibi
      // görünür (zamansal örtüşme). dt'ye bağlı, yani 30 fps'lik cihazda
      // kendiliğinden daha sıkı.
      const spinCap = dt > 0 ? Math.PI / (HUB_SPOKES * dt) : 0;
      for (const r of racers) {
        worldAt(r.s, r.u, wpos);
        r.group.position.set(wpos.x, wpos.y + r.y, wpos.z);
        // ⚠️ BURUN GİDİŞ YÖNÜNE (ψ) + DRIFT AÇISINA bakar. Eski sürüm yalnız
        // yanal hızı 4 birim ileriye ekliyordu: araç pistin teğetine bakıp
        // YANA kayıyordu — "araba değil kayan kutu" hissinin görüntüsü.
        const yonGor = clamp(r.yon + r.kaymaGor, -1.15, 1.15);
        worldAt(r.s + 4, r.u + 4 * Math.tan(yonGor), wnext);
        r.group.lookAt(wnext.x, wnext.y + r.y, wnext.z);
        // EĞİM KABUKTA (tekerlek yerde kalsın), savrulma GÖVDEDE (araç
        // bütünüyle döner). Yatış: yanal ivmenin ve driftin DIŞINA (yerel +X
        // = SOL; +z dönüşü sağa yatırır). Yunuslama: gazda burun kalkar,
        // frende/çamurda iner (+x dönüşü burnu İNDİRİR).
        r.shell.rotation.z = -r.drift * 0.16 - r.kaymaGor * 0.22;
        r.shell.rotation.x = r.yunuslama;
        r.body.rotation.y = r.spinT > 0 ? (HIS.SPIN_TIME - r.spinT) * 14 : 0;
        // Drift başının "hop"u ve iniş/çarpma ezilmesi — hacim korunur
        // (x·y·z ≈ 1), yoksa araç büyüyüp küçülüyormuş gibi görünür.
        r.body.position.y = r.hopY;
        const ez = r.ezilT > 0 ? Math.sin((r.ezilT / EZIL_SURE) * Math.PI) * 0.14 : 0;
        r.body.scale.set(1 + ez * 0.5, 1 - ez, 1 + ez * 0.5);

        /**
         * ⚠️ ÖN TEKERLEK AÇISI İKİ KAYNAĞIN TOPLAMI:
         *  (a) SÜRÜŞ GİRDİSİ (`drift`, yumuşatılmış yanal hız) — çocuk sağa
         *      basınca tekerlek görünür biçimde sağa döner. Arcade payı.
         *  (b) PİSTİN KAVİSİ — bisiklet modeli: δ = atan(L·κ). Bu olmadan
         *      uzun virajda tekerlek DÜMDÜZ kalıyor, oysa araç dönüyor;
         *      çocuk "tekerlekler çalışmıyor" diye görüyor. κ, pist boyunca
         *      iki kirişin arasındaki açıdan ölçülür (dt gerektirmez, geri
         *      sayımda da doğru çalışır).
         * Yerel +X = SOL olduğu için sağa dönüş NEGATİF açıdır.
         */
        worldAt(r.s + STEER_LOOK, r.u, wcA);
        worldAt(r.s + STEER_LOOK * 2, r.u, wcB);
        let h0x = wcA.x - wpos.x, h0z = wcA.z - wpos.z;
        let h1x = wcB.x - wcA.x, h1z = wcB.z - wcA.z;
        const n0 = Math.hypot(h0x, h0z) || 1, n1 = Math.hypot(h1x, h1z) || 1;
        h0x /= n0; h0z /= n0; h1x /= n1; h1z /= n1;
        const kavis = Math.atan2(h0z * h1x - h0x * h1z, h0x * h1x + h0z * h1z);
        // (a) DÖNÜŞ: yön değişirken teker o yana döner (dönme hızından).
        // (b) DRIFTTE KARŞI DİREKSİYON: gövde virajın içine dönük, teker GİDİŞ
        //     yönünü gösterir — Mario Kart drift'inin imza görüntüsü.
        const hedef = clamp(
          -clamp(r.yonHizi * 0.2, -HIS.STEER_INPUT, HIS.STEER_INPUT) + r.kaymaGor * 0.85
            + Math.atan(WHEELBASE * kavis / STEER_LOOK),
          -HIS.MAX_LOCK, HIS.MAX_LOCK,
        );
        // dt yoksa (geri sayım) doğrudan otur; yarışta yumuşat.
        r.steer += (hedef - r.steer) * (dt > 0 ? Math.min(1, dt * 12) : 1);

        /**
         * ⚠️ ACKERMANN: iç tekerlek daha KÜÇÜK yarıçaplı yayı çizdiği için
         * dıştakinden DAHA ÇOK döner (cot δ_dış = cot δ_iç + iz/dingil).
         * Kartın izi 2.5, dingil mesafesi 2.6 — oran ~0.96, yani fark
         * gözle görülür (17° ortalamada iç 20°, dış 15°).
         */
        const d = Math.abs(r.steer);
        let ic = d, dis = d;
        if (d > 0.02) {
          const R = WHEELBASE / Math.tan(d);
          ic = Math.atan(WHEELBASE / Math.max(0.4, R - TRACK_W / 2));
          dis = Math.atan(WHEELBASE / (R + TRACK_W / 2));
        }
        const sgn = Math.sign(r.steer);
        // hubs[0] yerel −X'te = SAĞ teker. Sağa dönerken (sgn<0) iç odur.
        r.hubs[0].rotation.y = sgn * (sgn < 0 ? ic : dis);
        r.hubs[1].rotation.y = sgn * (sgn < 0 ? dis : ic);
        // Sürücünün elindeki direksiyon da döner (kart direksiyonu ~1:1'e
        // yakındır; 2.2 çarpanı okunur ama abartısız).
        if (r.steerWheel) r.steerWheel.rotation.z = -r.steer * 2.2;

        // Yuvarlanma: ω = v / yarıçap (arka tekerlek daha büyük → daha yavaş
        // döner). `+` yön ileri: +X aksı etrafında pozitif dönüş tepedeki
        // noktayı +Z'ye, yani ileri taşır.
        if (dt > 0) {
          for (let i = 0; i < r.wheels.length; i++) {
            const yaricap = WHEEL_R * WHEEL_SPEC[i][2];
            r.wheels[i].rotation.x += Math.min(r.v / yaricap, spinCap) * dt;
          }
        }
      }
      // Görünen tekerlekler ve gölge lekeleri ortak örneklerde: düğümlerin
      // dünya matrisi kopyalanır. Kameranın dibinde gizlenen yarışçının
      // tekerleği/gölgesi de gizlenir (sıfır ölçek).
      for (let k = 0; k < racers.length; k++) {
        const r = racers[k];
        r.group.updateMatrixWorld(true);
        const gorunur = r.group.visible;
        for (let i = 0; i < 4; i++) {
          if (gorunur) tmpM.multiplyMatrices(r.wheels[i].matrixWorld, tekerYerel[i]);
          else tmpM.makeScale(0, 0, 0);
          lastikIM.setMatrixAt(k * 4 + i, tmpM);
          jantIM.setMatrixAt(k * 4 + i, tmpM);
        }
        worldAt(r.s, r.u, tmpV);
        tmpV.y += 0.07;
        tmpM.compose(tmpV, r.group.quaternion, tmpS.setScalar(gorunur ? Math.max(0.35, 1 - r.y * 0.09) : 0));
        golgeIM.setMatrixAt(k, tmpM);
      }
      lastikIM.instanceMatrix.needsUpdate = true;
      jantIM.instanceMatrix.needsUpdate = true;
      golgeIM.instanceMatrix.needsUpdate = true;
      worldAt(player.s, player.u, tmpV);
      oyuncuHalka.position.set(tmpV.x, tmpV.y + 0.09, tmpV.z);
      oyuncuHalka.quaternion.copy(player.group.quaternion);
    };
    worldAt(-24, 0, camPos);
    camera.position.set(camPos.x, camPos.y + 12, camPos.z);

    // ---------- sürüş geri bildirimi: ses kapısı + parçacıklar ----------
    /**
     * ⚠️ SORU SESİNİN ÜSTÜNE YENİ SÜRÜŞ SESİ ÇALMAZ. Drift kademesinin
     * "tıng"ı, mini turbonun "fıss"ı, çarpışmanın "tok"u SIK olur (her viraj)
     * ve yeri seçilemez — altın/rampa gibi soru penceresinin DIŞINA
     * dizilemezler. Kural: soru sorulmayı BEKLERKEN (efekt soruyu
     * geciktirirdi, `efektlerSustu`) ve kayıt ÇALARKEN (üstüne binerdi —
     * `kartSoruSesi.cjs`'in ölçtüğü şey) bu sesler susar; görüntüsü
     * (kıvılcım, alev) sürer. `soruBekliyor` her karenin sonunda yazılır.
     */
    let soruBekliyor = false;
    const surusSesi = () => !soruBekliyor && !konusmaSuruyor();
    /** Sıradaki (cevaplanmamış) kapıya kalan mesafe — bir önceki kareden. */
    let kapiyaKalan = Infinity;
    /** Oyuncunun son çarpışma sesi (sn) — temas birkaç kare sürer, ses bir kez. */
    let sonToslaT = -9;

    const yerel = new THREE.Vector3();
    /** Yarışçının yerel noktasını dünyaya çevirir (+Z ön, +X SOL). */
    const yereldenDunya = (r: Racer, x: number, y: number, z: number, out: THREE.Vector3) =>
      out.copy(yerel.set(x, y, z)).applyMatrix4(r.group.matrixWorld);
    const ARKA_TEKER: ReadonlyArray<readonly [number, number, number]> = [[1.3, 0.15, -1.45], [-1.3, 0.15, -1.45]];
    const EGZOZ: ReadonlyArray<readonly [number, number, number]> = [[0.35, 0.95, -2.2], [-0.35, 0.95, -2.2]];
    const rastgele = (a: number) => (Math.random() - 0.5) * 2 * a;
    /**
     * Sol/sağ sırası çağrılar ARASINDA sürer. ⚠️ Eskiden `n % 2` idi: karede çoğu
     * zaman TEK parçacık yayıldığı için (oran·dt ≈ 1) n hep 0 kalıyor, alev hep
     * aynı egzozdan, kıvılcım ve duman hep aynı tekerden çıkıyordu (kullanıcı
     * gördü: "tek egzozdan geliyor").
     */
    let yanSira = 0;
    const yan = () => (yanSira = (yanSira + 1) % 2);
    /** Geri yön (dünyada) — parçacıklar arabanın arkasına savrulsun. */
    const geri = new THREE.Vector3();
    const geriYon = (r: Racer) => geri.set(0, 0, -1).applyQuaternion(r.group.quaternion);
    const renkSec = (dizi: readonly number[]) => dizi[Math.floor(Math.random() * dizi.length)];

    const kivilcimYay = (r: Racer, kademe: 1 | 2 | 3, adet: number, hiz = 1) => {
      const gy = geriYon(r);
      for (let n = 0; n < adet; n++) {
        const [x, y, z] = ARKA_TEKER[yan()];
        yereldenDunya(r, x, y, z, wpos);
        parlak.yay({
          x: wpos.x, y: wpos.y, z: wpos.z,
          vx: gy.x * 3 * hiz + rastgele(3.2), vy: 2.5 + Math.random() * 3.5 * hiz, vz: gy.z * 3 * hiz + rastgele(3.2),
          omur: 0.24 + Math.random() * 0.16, bas: 0.66, son: 0.1, g: 26, renk: renkSec(KADEME_RENK[kademe]),
        });
      }
    };
    const alevYay = (r: Racer, renkler: readonly number[], adet: number) => {
      const gy = geriYon(r);
      for (let n = 0; n < adet; n++) {
        const [x, y, z] = EGZOZ[yan()];
        yereldenDunya(r, x, y, z, wpos);
        parlak.yay({
          x: wpos.x, y: wpos.y, z: wpos.z,
          vx: gy.x * 9 + rastgele(1.2), vy: 0.6 + Math.random(), vz: gy.z * 9 + rastgele(1.2),
          omur: 0.11 + Math.random() * 0.07, bas: 1.15, son: 0.25, surtunme: 4, renk: renkSec(renkler),
        });
      }
    };
    const dumanYay = (r: Racer, adet: number, renk = 0xf1ede6, boy = 1.5) => {
      const gy = geriYon(r);
      for (let n = 0; n < adet; n++) {
        const [x, y, z] = ARKA_TEKER[yan()];
        yereldenDunya(r, x, y, z, wpos);
        duman.yay({
          x: wpos.x, y: wpos.y + 0.2, z: wpos.z,
          vx: gy.x * 2 + rastgele(1), vy: 1 + Math.random() * 1.2, vz: gy.z * 2 + rastgele(1),
          omur: 0.35 + Math.random() * 0.2, bas: 0.45, son: boy, surtunme: 2.5, renk,
        });
      }
    };
    /** İniş tozu: tekerlerin çevresinde halka. */
    const inisTozu = (r: Racer) => {
      if (r.group.position.distanceToSquared(camera.position) > 90 * 90) return;
      worldAt(r.s, r.u, wpos);
      for (let n = 0; n < 10; n++) {
        const a = (n / 10) * Math.PI * 2;
        duman.yay({
          x: wpos.x + Math.cos(a) * 1.6, y: wpos.y + 0.25, z: wpos.z + Math.sin(a) * 1.6,
          vx: Math.cos(a) * 5, vy: 1.2 + Math.random(), vz: Math.sin(a) * 5,
          omur: 0.4 + Math.random() * 0.15, bas: 0.6, son: 1.4, surtunme: 4, renk: 0xe9e1d3,
        });
      }
    };
    /** Kademe atladı: kıvılcım patlaması + (oyuncuda) tiz "tıng". */
    const kademeAtladi = (r: Racer) => {
      const k = r.kademe as 1 | 2 | 3;
      if (r.group.position.distanceToSquared(camera.position) < 90 * 90) kivilcimYay(r, k, 12, 1.6);
      if (r.isPlayer && surusSesi()) sfx("kademe", { seri: k });
    };
    /** Drift bitti: kademe kadar MİNİ TURBO — anında "tekme" + alev + ses. */
    const miniTurbo = (r: Racer, kademe: number) => {
      const mt = SURUS.MT[kademe - 1];
      r.mtT = Math.max(r.mtT, mt.sure);
      r.mtKademe = kademe;
      // MK'nin itişi bir TEKMEDİR: hız anında biraz sıçrar, kalanı ivmeyle gelir.
      r.v = Math.max(r.v, Math.min(HIS.BASE_MAX * mt.kat, r.v + 3 + 2 * kademe));
      if (r.group.position.distanceToSquared(camera.position) < 90 * 90) {
        alevYay(r, KADEME_RENK[kademe as 1 | 2 | 3], 10);
      }
      if (r.isPlayer) {
        sarsinti.ekle(0.14 + 0.06 * kademe);
        if (surusSesi()) sfx("miniTurbo", { seri: kademe });
      }
    };

    // ---------- adım ----------
    /**
     * Kamera takibi — her karede `step` sonunda; 🎚️ ayar paneli açıkken (oyun durur) yalnız bu koşar,
     * kamera sürgüsünün etkisi duran sahnede görünsün. Gövde eskiden `step`in sonundaydı, aynıdır.
     */
    const kameraTakip = (dt: number) => {
      // --- kamera: YÜKSEK takip (diorama) ---
      // Araştırma (EoW + minyatür algısı, Held vd. 2010): "dev bir çocuğun
      // oyuncağa yukarıdan bakması" hissi alçak tampon kamerasıyla kaybolur.
      // Kamera kart boyunun ~3-4 katı yüksekte, ~5 katı geride, ~16-18° aşağı
      // bakar: kart ekranın alttan ~%25-30'unda, ufuk ~%76'sında (araştırma:
      // kart %25-35, ufuk %75-85). ⚠️ İlk sürüm ~13-14° bakıyor ve daha
      // uzaktaydı; telefonda (dikey) ekranın %35-40'ı boş gökyüzüydü, kart
      // ortaya yakındı (ekran taraması, Kasım 2026).
      // Dikey ekranda yatay görüş dar: biraz daha geri ve yukarı.
      // Yanal takip GÜÇLÜ olmalı: zayıf takiple (u*0.55) çime çıkan oyuncu
      // çerçevenin dışında kalıyor ve çocuk kendi aracını göremiyordu.
      // ⚠️ KAMERA ARACIN YÖNÜNÜ GECİKMELİ İZLER (Kasım 2026 sürüş turu): araç
      // dönünce kamera bir an geride kalır, dönüş ekranda GÖRÜNÜR — Mario
      // Kart'ın takip kamerası. Eski kamera pistin teğetine kilitliydi; araç
      // hiç dönmüyormuş gibi görünüyordu. Drift AÇISINI izlemez: driftte
      // gövdenin yana dönüşü (asıl görüntü) görünsün. ⚠️ Ölçülü: Koşusu'nda
      // kameranın yanal oynaması "gözü yoruyor" diye kaldırıldı — burada
      // salınım yön açısının yalnız %45'i, gecikmesi ~0.3 sn, ufuk ASLA yatmaz.
      // Sayılar `KART_KAMERA`dan (🎚️ ayar paneli; varsayılanlar eski satır içi sayılar: 15/18, 11/13.5,
      // takip 6, bakış 18, yön 3.2 — dikeyde `KART_KAMERA_DIKEY_EK` eklenir).
      const dar = camera.aspect < 0.9;
      camYon += (player.yon - camYon) * Math.min(1, dt * KART_KAMERA.YON);
      camItis += ((player.mtT > 0 || player.turboT > 0 || player.starT > 0 ? 1 : 0) - camItis) * Math.min(1, dt * 3);
      // İtişte kamera biraz GERİ çekilir: araç ondan kaçıyormuş gibi (hız hissi).
      const back = KART_KAMERA.GERI + (dar ? KART_KAMERA_DIKEY_EK.GERI : 0) + player.v * 0.08 + camItis * 2.2 * hareketKatsayisi();
      const salin = Math.sin(camYon * 0.45);
      worldAt(player.s - back, player.u * 0.75 - salin * back, camPos);
      camPos.y += KART_KAMERA.YUKSEK + (dar ? KART_KAMERA_DIKEY_EK.YUKSEK : 0) + player.y * 0.4;
      camera.position.lerp(camPos, Math.min(1, dt * KART_KAMERA.TAKIP));
      worldAt(player.s + KART_KAMERA.BAKIS, player.u * 0.55 + salin * 6, camLook);
      camLook.y += 1.2;
      camera.lookAt(camLook);

      // Bot yalnızca KAMERANIN İÇİNE girdiğinde gizlenir. Önceden "oyuncunun
      // gerisindeki herkes" gizleniyordu (1..back+5 bandı) — geçtiğin rakip
      // daha yanı başındayken yok oluyordu. Ölçüt artık kameraya olan gerçek
      // mesafe: rakip geride kalmaya devam eder, yalnız kameranın burnuna
      // girdiğinde (görüntüyü kapatacakken) kaybolur.
      for (const r of racers) {
        if (r.isPlayer) continue;
        r.group.visible = r.group.position.distanceTo(camera.position) > 5;
      }
      // ⚠️ SARSINTI TAKİPTEN SONRA: `camera.position.lerp` hedefe çekiyor,
      // sarsıntıyı ondan önce yazarsak bir sonraki karede yumuşatma onu geri
      // emiyor ve ekranda hiçbir şey görünmüyor.
      sarsinti.guncelle(dt);
      const sO = sarsinti.ofset();
      camera.position.x += sO.x;
      camera.position.y += sO.y;
      camera.rotation.z += sO.rot;

      // hız hissi: FOV turboyla açılır, çarpma anında kısa süre BÜZÜLÜR
      // FOV oynaması hareket azaltmada kısılır (baş dönmesi tetikleyicisi).
      const hK = hareketKatsayisi();
      // Dar ekranda geniş taban açı (yol kenarları kadraja girsin); oynama
      // payı ≤ ~9° (fazlası küçük ekranda panoları kenara iter).
      const fovTaban = KART_KAMERA.FOV + (camera.aspect < 0.9 ? KART_KAMERA_DIKEY_EK.FOV : 0);
      // Mini turbo da açar (kademesi kadar) — turbodan az: en büyük itiş
      // doğru kapının ödülü kalmalı.
      const wantFov = fovTaban + ((player.turboT > 0 || player.starT > 0 ? KART_KAMERA.FOV_TURBO : player.mtT > 0 ? 2.5 + player.mtKademe : 0)
        + player.v * 0.08 - sarsinti.travma * 7) * hK;
      camera.fov += (wantFov - camera.fov) * Math.min(1, dt * 4);
      camera.updateProjectionMatrix();
    };

    const step = (dt: number, tNow: number) => {
      for (const r of racers) {
        if (r.finished !== null) continue;

        if (r.turboT > 0) r.turboT = Math.max(0, r.turboT - dt);
        if (r.starT > 0) r.starT = Math.max(0, r.starT - dt);
        if (r.mudT > 0) r.mudT = Math.max(0, r.mudT - dt);
        if (r.spinT > 0) r.spinT = Math.max(0, r.spinT - dt);
        if (r.glowT > 0) r.glowT = Math.max(0, r.glowT - dt);

        // --- yanal yönelim: HEDEF ŞERİT → YÖN → YANAL HIZ (`_kartSurus.ts`) ---
        // Parmak hâlâ HEDEF ŞERİDİ verir (3-5 yaş için doğru kontrol), ama
        // araç oraya SÜRÜLÜR: önce döner, sonra gider, varınca düzelir.
        // ⚠️ Eskiden sabit 22.5 b/sn ile YANA kayıyordu (burun hep teğette).
        // Parmak kalkınca araç şeridini korur — MKW'nin "yoldan düşmezsin"
        // yardımının (Smart Steering) ruhu: bırakmak kontrolü kaybetmek değil.
        const prevU = r.u;
        const vEtkin = Math.max(r.v, SURUS.YANAL_V_EN_AZ);
        let yonHedef = 0;
        if (r.isPlayer) {
          if (r.spinT <= 0) {
            const du = ctrlRef.current.dragU;
            yonHedef = du !== null
              ? yonHedefi(r.u, du, vEtkin)
              : ctrlRef.current.dir * SURUS.PSI_MAX * SURUS.KLAVYE_PSI;
          }
        } else {
          // Bot: kapıda RASTGELE şerit (kullanıcı şartı — çocuk doğru cevapla
          // öne geçebilsin). Kapı dışında ideal çizgiye ve muzdan kaçmaya bakar.
          const g = gates.find((gg) => !gg.botDone.has(r.id) && wrapS(gg.s - r.s) < PROMPT_LEAD);
          if (g) {
            if (r.gateChoice !== g.s) {
              r.gateChoice = g.s;
              // Botlar da yalnız DOLU şeritleri seçer (2 şıkta orta boş).
              const secenekler = g.optionLanes.length ? g.optionLanes : [0, 1, 2];
              r.targetU = laneU(secenekler[Math.floor(Math.random() * secenekler.length)]);
            }
          } else {
            // Becerikli bot ortaya yakın gider; driftteyken virajın İÇİNE
            // yaklaşır (beceriyle) — oyuncunun öğrendiği çizginin aynısı.
            r.targetU = r.homeU * (1 - r.skill * 0.7) + r.kayma * ROAD_HALF * 0.35 * r.skill;
            // OYUNCUNUN ÖNÜNE/ÜSTÜNE SÜRMEZ: arkadan yetişen ya da yanında
            // giden bot oyuncunun şeridinden çekilir. ⚠️ Ölçüldü (Sonbahar):
            // kaçınma yokken botlar ortaya/içe yığılıp oyuncuya 75 sn'de 19
            // kez çarptı — her biri bir "tok" ve sarsıntı.
            let dsO = player.s - r.s;
            if (dsO > TRACK_LEN / 2) dsO -= TRACK_LEN; else if (dsO < -TRACK_LEN / 2) dsO += TRACK_LEN;
            if (dsO > -3 && dsO < 14 && Math.abs(player.u - r.targetU) < 3.4) {
              r.targetU = player.u + (r.u >= player.u ? 4 : -4);
            }
            for (const b of bananas) {
              if (!b.alive) continue;
              const ahead = wrapS(b.s - r.s);
              if (ahead < 26 && Math.abs(b.u - r.u) < 2.4 && Math.random() < r.skill) {
                r.targetU = b.u > 0 ? b.u - 4 : b.u + 4;
                break;
              }
            }
          }
          // Botlar biraz "tembel" sürer (daha uzun takip mesafesi): oyuncu
          // kadar keskin dönmezler, kalabalık sakin akar.
          if (r.spinT <= 0) yonHedef = yonHedefi(r.u, r.targetU, vEtkin, 1.3);
        }
        const yonOnce = r.yon;
        r.yon = yonAdimi(r.yon, yonHedef, dt);
        r.yonHizi = dt > 0 ? (r.yon - yonOnce) / dt : 0;
        r.u += (yanalHiz(r.v, r.yon) + r.itU) * dt;
        r.itU *= Math.exp(-7 * dt);
        // Pist dışına ÇIKILABİLİR (çim yavaşlatır) ama kaybolacak kadar değil;
        // sınıra dayanan araç burnunu da düzeltir (duvara sürtünür gibi).
        const sinirU = ROAD_HALF + 4;
        if (Math.abs(r.u) > sinirU) {
          r.u = Math.sign(r.u) * sinirU;
          if (r.yon * r.u > 0) r.yon *= 0.5;
          r.itU = 0;
        }
        // Çimdeyken yavaşça asfalta doğru itilir. Mario Kart'taki "geri
        // döndürme"nin çocuk dostu hâli: küçük çocuk pistin dışında takılıp
        // kalmasın, ceza (yavaşlık) yeter, kilitlenmek gerekmez.
        if (Math.abs(r.u) > ROAD_HALF) {
          r.u -= Math.sign(r.u) * 3.2 * dt;
        }
        // yanal hız → gövde yatışı (yumuşatılmış)
        const lateral = (r.u - prevU) / Math.max(dt, 1e-4);
        r.drift += (clamp(lateral / 16, -1, 1) - r.drift) * Math.min(1, dt * 8);

        // --- zıplama (tüy / zıplama rampası) ---
        if (r.y > 0 || r.vy > 0) {
          r.vy -= HIS.GRAVITY * dt;
          r.y += r.vy * dt;
          if (r.y <= 0) {
            r.y = 0; r.vy = 0;
            // İniş AĞIRLIK taşır: gövde ezilir, tekerlerden toz kalkar.
            r.ezilT = EZIL_SURE;
            inisTozu(r);
            // Rampadan inişte kısa turbo — "hızlandın" sesiyle (rampa ve 🍄 ile aynı).
            if (r.ziplama) {
              r.ziplama = false;
              r.turboT = Math.max(r.turboT, ZIPLA_TURBO);
              if (r.isPlayer) { sfx("hizlan"); sarsinti.ekle(0.25); }
            }
          }
        }

        // --- DRIFT (kayma) + MİNİ TURBO (`_kartSurus.ts`) ---
        // Mario Kart'ın imzası: virajda drift → kıvılcım MAVİ / TURUNCU / MOR →
        // viraj bitince itiş. 3-8 yaş için KENDİLİĞİNDEN başlar (MK8D ve
        // Tour'un auto-drift'i); beceri payı Mario Kart'taki gibi "virajın
        // İÇİNE yönel" — içeride duran ya da içe dönen kart 1.8 kat hızlı
        // şarj olur. Eskiden viraj yalnız CEZAYDI (hız sınırı arabayı
        // kendiliğinden yavaşlatıyordu); artık ödül.
        const offroad = Math.abs(r.u) > ROAD_HALF + 0.4 && r.y < 0.4;
        const kOn = donus[idxOf(r.s + Math.max(8, r.v * SURUS.KAYMA_BAKIS_SN))];
        const kBur = donus[idxOf(r.s)];
        const kaymaUygun = r.y < 0.15 && r.v > SURUS.KAYMA_HIZ && r.spinT <= 0 && r.mudT <= 0 && !offroad;
        if (r.kaymaBekle > 0) r.kaymaBekle = Math.max(0, r.kaymaBekle - dt);
        if (r.kayma === 0) {
          const yonu = kaymaBaslar({ uygun: kaymaUygun, kOn, yon: r.yon, bekle: r.kaymaBekle });
          if (yonu !== 0) {
            r.kayma = yonu; r.kaymaT = 0; r.sarj = 0; r.kademe = 0;
            r.hopV = HOP_GOR_V;      // Mario Kart drift'i bir "hop"la başlar
            if (r.isPlayer && surusSesi()) sfx("kaymaHop");
          }
        } else {
          r.kaymaT += dt;
          if (kaymaBiter({ uygun: kaymaUygun, kayma: r.kayma, sure: r.kaymaT, kBur, kOn, yon: r.yon, sarj: r.sarj })) {
            // Bırakış: kazanılan kademe kadar itiş. ⚠️ Şart BOZULDUYSA (çim,
            // çamur, muz) itiş YOK — Mario Kart'ta da çime çıkan drift boşa gider.
            if (kaymaUygun && r.kademe > 0) miniTurbo(r, r.kademe);
            r.kayma = 0; r.sarj = 0; r.kademe = 0;
            r.kaymaBekle = SURUS.KAYMA_BEKLE;
          } else {
            const ic = r.isPlayer ? icCizgi(r.u, r.yon, r.kayma, ROAD_HALF) : r.skill * 0.55;
            r.sarj += sarjArtisi(ic, dt);
            const yeni = kaymaKademesi(r.sarj);
            if (yeni > r.kademe) { r.kademe = yeni; kademeAtladi(r); }
          }
        }
        // Drift görünüşü: gövde virajın İÇİNE döner (girişte çabuk, çıkışta yumuşak).
        const kaymaHedef = r.kayma === 0 ? 0 : r.kayma * (SURUS.KAYMA_ACI + SURUS.KAYMA_ACI_IC
          * (r.isPlayer ? icCizgi(r.u, r.yon, r.kayma, ROAD_HALF) : r.skill * 0.5));
        r.kaymaGor += (kaymaHedef - r.kaymaGor) * Math.min(1, dt * (r.kayma === 0 ? 6 : 9));
        // Görsel sıçrama (mantıktaki `y`ye dokunmaz: rampa/muz kuralları aynen).
        if (r.hopV !== 0 || r.hopY > 0) {
          r.hopV -= HOP_GOR_G * dt;
          r.hopY += r.hopV * dt;
          if (r.hopY <= 0) { r.hopY = 0; r.hopV = 0; r.ezilT = EZIL_SURE * 0.6; }
        }
        if (r.ezilT > 0) r.ezilT = Math.max(0, r.ezilT - dt);
        if (r.mtT > 0) r.mtT = Math.max(0, r.mtT - dt);

        // --- hız ---
        // 🪙 Altın üst hızı az az artırır (yalnız oyuncu toplar).
        let limit = r.isPlayer ? HIS.BASE_MAX * (1 + PARA_HIZ * Math.min(PARA_TAVAN, paraRef.current)) : HIS.BASE_MAX;
        if (r.turboT > 0 || r.starT > 0) limit = HIS.TURBO_MAX;
        else if (r.mtT > 0) limit = Math.max(limit, HIS.BASE_MAX * SURUS.MT[r.mtKademe - 1].kat);
        if (offroad) limit = Math.min(limit, HIS.OFFROAD_MAX);
        if (r.mudT > 0) limit = Math.min(limit, MUD_MAX);
        if (r.spinT > 0) limit = Math.min(limit, 6);
        // Viraj limiti yalnız yerdeyken ve itiş yokken uygulanır (turbo
        // "viraj tutar" hissi verir; çocuk cezalandırılmasın). Drift virajı
        // HIZ KAYBETMEDEN alır (MKW kılavuzu: "tighten your turn without
        // losing speed") — payı daha geniş.
        if (r.y < 0.3 && r.turboT <= 0 && r.starT <= 0 && r.mtT <= 0) {
          const pay = r.isPlayer
            ? (r.kayma !== 0 ? SURUS.VIRAJ_PAY_KAYMA : SURUS.VIRAJ_PAY)
            : (1 + r.skill * 0.3) * (r.kayma !== 0 ? 1.12 : 1);
          limit = Math.min(limit, cornerLimit(r.s) * pay);
        }
        r.vOnce = r.v;
        r.v = hizAdimi(r.v, limit, dt);
        // Yunuslama: ivmenin tersine — gazda burun kalkar, frende/çamurda iner.
        const ivme = dt > 0 ? (r.v - r.vOnce) / dt : 0;
        r.yunuslama += (clamp(-ivme * 0.0022, -0.07, 0.06) - r.yunuslama) * Math.min(1, dt * 6);

        const prevS = r.s;
        // İleri ilerleme yönün kosinüsüyle: yana dönük araç ileri daha az gider.
        r.s = wrapS(r.s + r.v * Math.cos(r.yon) * dt);

        // --- tur sayacı ---
        // Çizgiyi geçmek: s sarmalandıysa (büyükten küçüğe düştüyse) tur bitti
        if (prevS > r.s + TRACK_LEN * 0.5) {
          // ⚠️ YA-1 EN İYİ TUR: botlar kapıyı RASTGELE seçiyor (kullanıcı
          // kararı), dolayısıyla yarış sonucu büyük ölçüde şansa bağlı. Saat
          // ise adildir ve hep oradadır — yarış türünün doğal rekoru turdur.
          if (r.isPlayer) {
            const simdi = performance.now();
            const sure = (simdi - turBasiRef.current) / 1000;
            turBasiRef.current = simdi;
            if (r.lap >= 1 && sure > 5) {
              if (enIyiTurRef.current === null || sure < enIyiTurRef.current) {
                enIyiTurRef.current = sure;
                showFlash(kartEnIyiTur(sure.toFixed(1)), true);
              }
            }
          }
          r.lap += 1;
          if (r.lap > LAPS) {
            const done = racers.filter((x) => x.finished !== null).length;
            r.finished = done + 1;
            if (r.isPlayer) {
              ctrlRef.current.running = false;
              // ⚠️ "YENİ mi açıldı" AÇMADAN ÖNCE ölçülür; sonra sorulursa hep
              // "zaten açıktı" çıkar ve kilit haberi hiç verilmez.
              const oncekiAcik = getUnlockedTrack();
              unlockTrack(track + 1);
              setUnlocked(getUnlockedTrack());
              // Derece yıldızı + en iyi tur rekoru.
              setYildiz("kart", track, dereceYildizi(r.finished));
              if (enIyiTurRef.current !== null) {
                oyunBitti(`kart-tur-${track}`, +enIyiTurRef.current.toFixed(1), { yon: "dusuk", birim: "sn" });
              }
              setResult({ place: r.finished, correct: statsRef.current.correct, wrong: statsRef.current.wrong });
              setPhase("finish");
              // Bölüm bitişi artık "doğru cevap" sesi değil (bkz. _bolumKutlama).
              kutlaRef.current({
                bolum: track,
                ad: "Pist",
                yeniAcilan: track < TRACK_COUNT && track + 1 > oncekiAcik ? track + 1 : null,
                sonBolum: track >= TRACK_COUNT,
              });
            }
            continue;
          }
          // Yeni tura girince kapılar tekrar sorulur — ama AYNI harfler değil:
          // hedef sıfırlanır, armGate ikinci turda güncel SRS'e göre yeniden
          // seçer (birinci turun cevapları seviyeleri çoktan değiştirdi).
          if (r.isPlayer) {
            for (const g of gates) {
              g.done = false;
              g.said = 0;
              g.target = null;
              g.tries = 0;
              g.options = [];
              g.group.visible = false;
              g.dogru = null;
            }
            // Altınlar her turda yeniden dizilir.
            for (const c of paralar) c.alive = true;
            playSfx("dove");
            showFlash(kartTurBildirimi(r.lap), true);
          } else {
            for (const g of gates) g.botDone.delete(r.id);
          }
        }

        // --- hız rampası ---
        // Sarmalı-güvenli mesafe: pist kapalı olduğu için s farkı iki yönden
        // ölçülür ve küçüğü alınır (yoksa çizgi civarında çarpışma kaçırılır).
        const rampada = pads.some((p) => {
          const dd = Math.min(wrapS(r.s - p.s), wrapS(p.s - r.s));
          return dd < 4.5 && Math.abs(r.u - p.u) < ROAD_HALF * 0.42;
        });
        const rampa = rampaAdimi({ turboT: r.turboT, icinde: rampada, oncekiIcinde: r.rampada });
        r.turboT = rampa.turboT;
        r.rampada = rampada;
        if (r.isPlayer && rampa.ses) sfx("hizlan");

        // --- zıplama rampası: üstüne giren havalanır (yalnız yerdeyken) ---
        if (r.y < 0.2 && !r.ziplama) {
          for (const z of ziplar) {
            if (wrapS(r.s - (z.s - RAMPA_BOY / 2)) < RAMPA_BOY && Math.abs(r.u - z.u) < RAMPA_EN / 2 + 0.6) {
              r.vy = HIS.ZIPLA_V;
              r.y = 0.05;
              r.ziplama = true;
              if (r.isPlayer) { sfx("yay"); sarsinti.ekle(0.2); }
              break;
            }
          }
        }

        // --- muz ---
        for (const b of bananas) {
          if (!b.alive) continue;
          const dd = Math.min(wrapS(r.s - b.s), wrapS(b.s - r.s));
          if (dd < 2.6 && Math.abs(r.u - b.u) < 1.7 && r.y < 1.2) {
            if (r.starT > 0) continue;      // ⭐ korur
            b.alive = false;
            b.mesh.visible = false;
            spinOut(r);
          }
        }
      }

      // --- ÇARPIŞMA (yarışçılar arası, yumuşak) ---
      // Mario Kart'ta kalabalık FİZİKSELDİR: yan yana gelen kartlar birbirini
      // iter, tok bir ses çıkar. Eskiden araçlar birbirinin İÇİNDEN geçiyordu —
      // dünya hayalet gibiydi. Şiddetsiz: kimse savrulmaz, yalnız yana sekilir.
      // ⚠️ KAPIYA YAKINKEN OYUNCU İTİLMEZ: çocuk doğru şeride girmiş, son
      // anda bir bot onu yanlış şeride iterse cevabı YANLIŞ sayılır (SRS'te
      // −2 seviye). O pencerede yalnız bot seker — oyuncu "ağır"dır.
      const oyuncuKorunur = kapiyaKalan < CARP_KAPI_PAYI;
      for (let i = 0; i < racers.length; i++) {
        const a = racers[i];
        if (a.finished !== null) continue;
        for (let j = i + 1; j < racers.length; j++) {
          const b = racers[j];
          if (b.finished !== null) continue;
          let ds = b.s - a.s;
          if (ds > TRACK_LEN / 2) ds -= TRACK_LEN; else if (ds < -TRACK_LEN / 2) ds += TRACK_LEN;
          if (Math.abs(ds) > CARP_S) continue;
          const du = b.u - a.u;
          if (Math.abs(du) > CARP_U || Math.abs(a.y - b.y) > 1.2) continue;
          const yan = du >= 0 ? 1 : -1;            // b, a'nın sağında mı
          const derin = CARP_U - Math.abs(du);
          const aAgir = a.starT > 0 || (a.isPlayer && oyuncuKorunur);
          const bAgir = b.starT > 0 || (b.isPlayer && oyuncuKorunur);
          const itis = 4 + derin * 3;
          // İç içe kalmasınlar: örtüşme hemen ayrılır (ağır olan yerinde kalır).
          const payA = aAgir ? 0 : bAgir ? 1 : 0.5;
          const payB = bAgir ? 0 : aAgir ? 1 : 0.5;
          a.u -= yan * derin * payA;
          b.u += yan * derin * payB;
          if (!aAgir) a.itU = -yan * Math.max(Math.abs(a.itU), itis * (bAgir ? 1.6 : 1));
          if (!bAgir) b.itU = yan * Math.max(Math.abs(b.itU), itis * (aAgir ? 1.6 : 1));
          // Arkadaki biraz yavaşlar (öndekine tosladı).
          const arka = ds > 0 ? a : b;
          if (!(arka.starT > 0)) arka.v *= 0.985;
          // Ses + sarsıntı yalnız GERÇEK toslamada: hafif sürtünme sessiz kalır.
          // ⚠️ Ölçüldü (dokuma pilotu, Sonbahar): her temas çalınca 75 sn'de
          // 19 "tok" + sarsıntı — kalabalıkta sürekli bir gürültüydü.
          if ((a.isPlayer || b.isPlayer) && derin > 0.6 && tNow - sonToslaT > 0.8) {
            sonToslaT = tNow;
            player.ezilT = EZIL_SURE * 0.8;
            sarsinti.ekle(0.12);
            if (surusSesi()) sfx("tosla");
            // temas noktasında küçük beyaz yıldızlar
            worldAt(a.s + ds / 2, (a.u + b.u) / 2, wpos);
            for (let n = 0; n < 6; n++) {
              parlak.yay({
                x: wpos.x, y: wpos.y + 1.1, z: wpos.z,
                vx: rastgele(5), vy: 3 + Math.random() * 3, vz: rastgele(5),
                omur: 0.3, bas: 0.5, son: 0.1, g: 14, renk: n % 2 ? 0xffffff : 0xfff3b0,
              });
            }
          }
        }
      }

      // --- altınlar (yalnız oyuncu) ---
      for (const c of paralar) {
        if (!c.alive) continue;
        const dd = Math.min(wrapS(player.s - c.s), wrapS(c.s - player.s));
        if (dd < 2.3 && Math.abs(player.u - c.u) < 2.5 && player.y < 2.8) {
          c.alive = false;
          paraRef.current += 1;
          paraSeri = tNow - sonParaT < 0.9 ? paraSeri + 1 : 1;
          sonParaT = tNow;
          sfx("topla", { seri: paraSeri });
        }
      }

      // --- ÖZEL GÜÇ kullanımı ---
      if (ctrlRef.current.usePower) {
        ctrlRef.current.usePower = false;
        const k = powerRef.current;
        if (k && player.finished === null) {
          if (k === "feather" && player.y > 0.02) {
            // havada — boşa gitmesin
          } else {
            powerRef.current = null;
            setPower(null);
            if (k === "turbo") {
              player.turboT = HIS.TURBO_TIME;
              player.v = Math.max(player.v, HIS.BASE_MAX);
              sarsinti.ekle(0.3);   // turbo "tekmesi" — hızlanma hissedilsin
              sfx("hizlan");        // rampayla aynı ses: ikisi de "hızlandın"
              showFlash(kartMetni("turbo"), true);
            } else if (k === "star") {
              player.starT = STAR_TIME;
              player.mudT = 0;
              player.spinT = 0;
              playSfx("dove");
              showFlash(kartMetni("yildiz"), true);
            } else if (k === "banana") {
              addBanana(wrapS(player.s - 8), player.u);
              playSfx("coin");
              showFlash(kartMetni("muzBirakti"), true);
            } else {
              player.vy = HIS.HOP_V;
              player.turboT = Math.max(player.turboT, HOP_BOOST);
              player.mudT = 0;
              playSfx("dove");
              showFlash(kartMetni("tuy"), true);
            }
          }
        }
      }

      // --- soru kapıları ---
      // SIRA ÖNEMLİ: önce geçilen kapının cevabı kaydedilir, SONRA sıradaki
      // kapı seçilip sorusu dağıtılır. Tersi olursa (kapı burada halka
      // şeklinde olduğu için) oyuncu bir kapıyı geçtiği KAREDE, o kapı henüz
      // `done` işaretlenmeden sıradaki kapı "en yakın" sayılıp siliniyordu →
      // soru, önceki cevap SRS'e işlenmeden seçildiği için aynı harf çıkıyordu.
      for (const g of gates) {
        // oyuncu kapıyı geçti mi? (bu karede üzerinden atladıysak da yakalanır)
        if (!g.done && g.target && player.finished === null && wrapS(player.s - g.s) < 8) {
          const target = g.target;
          g.done = true;
          lastGateT = tNow;      // sıradaki soru bu anın üstüne binmesin
          // 2 şıkta orta şerit yok: sola mı sağa mı gittiğine bakılır.
          const idx = g.options.length === 2
            ? (player.u < 0 ? 0 : 1)
            : g.optionLanes.indexOf(laneOf(player.u));
          const chosen = g.options[Math.max(0, idx)];
          const correct = chosen.id === target.id;
          g.dogru = correct;
          recordGameAnswer(target, correct, {
            gameId: "kart", chosenId: chosen.id, shownIds: g.options.map((o) => o.id),
          });
          g.options.forEach((opt, k) => {
            (g.panels[g.optionLanes[k]].material as THREE.MeshBasicMaterial).color.set(
              opt.id === target.id ? 0x86efac : 0xfca5a5,
            );
          });
          // YENİ MODLARDA doğru cevabın SESİ kapıdan geçerken çalar: soru
          // görseldi, geri bildirim işitsel — çocuk adı hem okur hem duyar.
          if (g.mode !== "klasik") setTimeout(() => playItem(target), 260);
          if (correct) {
            statsRef.current.correct += 1;
            // "doğru kapıya giderse 2-3 saniye hız kazanabilir" + rastgele güç
            player.turboT = HIS.TURBO_TIME;
            player.v = Math.max(player.v, HIS.BASE_MAX);
            sarsinti.ekle(0.3);   // doğru kapı da tekme atsın
            const k = randomPower();
            powerRef.current = k;
            setPower(k);
            player.glowT = 1.1;
            showFlash(kartDogruBildirimi(POWERS[k].emoji), true);
            playFeedback(true);
          } else {
            statsRef.current.wrong += 1;
            player.mudT = HIS.MUD_TIME;
            showFlash(kartMetni("camur"), false, target);
            playFeedback(false);
          }
        }
        for (const r of racers) {
          if (r.isPlayer || !g.target || g.botDone.has(r.id)) continue;
          if (wrapS(r.s - g.s) < 8) {
            g.botDone.add(r.id);
            const ok = g.options[laneOf(r.u)]?.id === g.target.id;
            if (ok) r.turboT = HIS.TURBO_TIME * 0.9; else r.mudT = HIS.MUD_TIME;
          }
        }
      }

      // Cevaplar işlendi; şimdi sıradaki kapıyı seç ve sorusunu dağıt.
      let nextGate: Gate | null = null;
      let nextD = Infinity;
      for (const g of gates) {
        if (g.done) continue;
        const d = wrapS(g.s - player.s);
        if (d < nextD) { nextD = d; nextGate = g; }
      }
      if (nextGate && !nextGate.target) armGate(nextGate);
      // Sürüş sesleri bunlara bakar (bkz. `surusSesi`): soru penceresi açılmadan
      // ~2 sn önce susarlar ki soru efekt yüzünden gecikmesin.
      kapiyaKalan = nextD;
      soruBekliyor = !!nextGate && nextD < PROMPT_LEAD + 60 && nextGate.said === 0;
      for (const g of gates) {
        if (g.done) {
          const gecti = wrapS(player.s - g.s);
          if (g.group.visible && gecti > 22 && gecti < TRACK_LEN * 0.5) {
            g.group.visible = false;
          } else if (g.group.visible && gecti < TRACK_LEN * 0.5) {
            // ⚠️ Kamera oyuncunun ~20 birim gerisinde ve yüksekte: kapıyı
            // geçtikten sonraki ~0.3 sn pano kameranın önünde kalıp KARTI
            // örtüyordu (ekran taraması — "Doğru!" anında araba yok). Pano
            // saydamlaşır; yeşil/kırmızı geri bildirim yine görünür.
            const op = Math.max(0.22, 1 - Math.max(0, gecti - 1.5) / 5);
            for (const p of g.panels) (p.material as THREE.MeshBasicMaterial).opacity = op;
            if (g.topPanel) (g.topPanel.material as THREE.MeshBasicMaterial).opacity = op;
          }
        } else {
          g.group.visible = g === nextGate && !!g.target && dokular.bos;
        }
      }

      // --- kapı sesi: kapı başına TEK KEZ, erkenden ---
      // Otomatik tekrar YOK (kullanıcı şartı: "soru cevaplamadan 2 defa
      // soruyor" — biri uzakta biri kapıya yakınken). Tekrar dinlemek isteyen
      // çocuk üstteki "Hangi kapı? — dinle" bandına dokunur.
      // ⚠️ Soru hiçbir sesin ÜSTÜNE çalmaz (`soruZamaniMi`): geçilen kapının
      // doğru/yanlış melodisi (PROMPT_GAP), tur çizgisindeki "🏁 TUR"
      // melodisi ve yarış başındaki "BAŞLA!" bitmeden beklenir. Motor ise
      // soru çalarken kendiliğinden kısılır (audio.ts, ortak yol).
      if (nextGate?.target && nextD < PROMPT_LEAD) {
        const gt = nextGate.target;
        // Emniyet (`SORU_EMNIYET`): bekleme soruyu GECİKTİRİR, asla atlatmaz —
        // kapı yaklaştıysa beklenen bitmemiş olsa da sorulur.
        if (soruZamaniMi({
          said: nextGate.said, simdi: tNow, sonKapiT: lastGateT,
          kalan: nextD, efektSustu: efektlerSustu(),
        })) {
          const g0 = nextGate;
          g0.said = 1;
          g0.tries += 1;
          setPrompt(gt);
          setPromptMode(g0.mode);
          if (g0.mode === "flash") {
            // ⚠️ YENİ MODLARDA SORU SESLİ SORULMAZ. Sesi çalmak harfin ADINI
            // söylemek demektir — yani doğru cevabı vermek. Soru GÖRSELdir:
            // glif yarı saydam parlar, söner; çocuk adını okuyup kapıya gider.
            parlatRef.current(gt);
          } else if (g0.mode === "klasik") {
            // Kayıt GERÇEKTEN çalmadıysa (play() reddedildi / dosya hatası →
            // robotik TTS) soru sorulmuş sayılmaz: said sıfırlanır, bir sonraki
            // karede yeniden denenir. Bu "iki kez sormak" DEĞİL (kullanıcı onu
            // istemedi), "bir kez gerçekten sorabilmek" güvencesidir — en fazla
            // 2 deneme, kapı geçildiyse hiç denenmez.
            playItem(gt, {
              onFail: () => { if (!g0.done && g0.tries < 2) g0.said = 0; },
            });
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

      placeRacers(dt);

      // altınlar döner ve hafifçe süzülür
      for (let k = 0; k < paralar.length; k++) {
        const c = paralar[k];
        if (c.alive) {
          worldAt(c.s, c.u, tmpV);
          tmpV.y += 1.5 + Math.sin(tNow * 3 + k) * 0.15;
          tmpQ.setFromAxisAngle(YUKARI, tNow * 2.6 + k * 0.7);
          tmpM.compose(tmpV, tmpQ, tmpS.set(1, 1, 1));
        } else tmpM.makeScale(0, 0, 0);
        paraIM.setMatrixAt(k, tmpM);
      }
      paraIM.instanceMatrix.needsUpdate = true;

      // --- sürüş parçacıkları (yalnız kameraya yakın yarışçılar) ---
      //  · drift, kademe yokken: lastik DUMANI · kademe varken: o rengin KIVILCIMI
      //  · itiş (mini turbo / turbo / yıldız): egzozdan ALEV
      //  · çim: tekerden toprak/çim KIRINTISI
      // Kare başı yayılan adet `oran·dt + rastgele` — kare hızından bağımsız.
      const adetFor = (oran: number) => Math.floor(oran * dt + Math.random());
      for (const r of racers) {
        if (r.finished !== null || !r.group.visible) continue;
        if (r.group.position.distanceToSquared(camera.position) > 90 * 90) continue;
        const oyuncu = r.isPlayer;
        if (r.kayma !== 0 && r.y < 0.2 && r.hopY < 0.05) {
          if (r.kademe === 0) dumanYay(r, adetFor(oyuncu ? 26 : 10));
          else kivilcimYay(r, r.kademe as 1 | 2 | 3, adetFor(oyuncu ? 90 : 30));
        }
        if (r.mtT > 0) alevYay(r, KADEME_RENK[(r.mtKademe || 1) as 1 | 2 | 3], adetFor(oyuncu ? 70 : 24));
        else if (r.turboT > 0 || r.starT > 0) alevYay(r, ALEV_TURBO, adetFor(oyuncu ? 70 : 24));
        if (Math.abs(r.u) > ROAD_HALF + 0.4 && r.y < 0.3 && r.v > 8) {
          dumanYay(r, adetFor(oyuncu ? 22 : 8), kirinti[Math.random() < 0.5 ? 0 : 1], 0.5);
        }
      }
      parlak.guncelle(dt, camera);
      duman.guncelle(dt, camera);

      // --- güç ışığı ---
      const auraMat = player.aura?.material as THREE.MeshBasicMaterial | undefined;
      let glowHex = 0, glowAmt = 0;
      if (player.starT > 0) {
        glowHex = POWERS.star.hex;
        glowAmt = 0.42 + Math.sin(tNow * 12) * 0.12;
      } else if (player.turboT > 0) {
        glowHex = POWERS.turbo.hex;
        glowAmt = 0.32 + Math.sin(tNow * 15) * 0.1;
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
          auraMat.opacity = glowAmt * 0.4;
          player.aura.scale.setScalar(1 + Math.sin(tNow * 7) * 0.07);
        }
      } else {
        player.bodyMat.emissive.setHex(0x000000);
        if (player.aura) player.aura.visible = false;
      }
      // Yer halkası hafifçe "nefes alır" (canlı, ama göz yormaz).
      oyuncuHalka.scale.setScalar(1 + Math.sin(tNow * 3.2) * 0.04);
      // Kapıya yaklaşırken isim tabelaları tam ortadaki panonun ÖNÜNE gelip
      // harfi örtüyordu — o anda gizlenirler.
      // ⚠️ YENİ MODLARDA BÜTÜN yarışmacı etiketleri, ÇOK DAHA ERKEN gizlenir:
      // pano artık glif değil YAZI, ve yazı okumak glif tanımaktan uzun sürer.
      // 40 birimde gizlemek geç kalıyordu — "Zeynep/Yusuf" tabelaları sağdaki
      // şıkkın üstüne biniyor ve çocuk kelimeyi okuyamıyordu (ekran görüntüsünde
      // yakalandı).
      const glifSik = askMode === "klasik";
      const okumaMesafesi = glifSik ? 40 : 150;
      const atGate = nextGate !== null && nextD < okumaMesafesi;
      if (!glifSik) {
        for (const r of racers) {
          const tg = r.group.getObjectByName("tag");
          if (tg) tg.visible = !atGate;
        }
      }
      // rampadaki oklar ileri doğru akar + havadaki ok zıplar → "hızlandırıyor"
      padTex.offset.y = (padTex.offset.y - dt * 1.6) % 1;
      const bob = Math.abs(Math.sin(tNow * 3)) * 0.7;
      for (const sg of padSigns) sg.scale.setScalar(3.2 + bob * 0.5);

      kameraTakip(dt);

    };

    // ---------- geri sayım + döngü ----------
    let raf = 0;
    let last = performance.now();
    let hudT = 0;
    let cd = 3.2;
    /**
     * ⚠️ SES SAYI DEĞİŞİNCE ÇALAR, HER KAREDE DEĞİL: `shown` her karede
     * yeniden hesaplanıyor, tik sesini oraya koymak saniyede 60 bip demek.
     */
    let sonSayi = 4;
    /** Çözünürlük tabandayken hâlâ yavaş geçen süre (diorama kapatma kararı). */
    let yavasSure = 0;
    const ctrl = ctrlRef.current;
    ctrl.dir = 0; ctrl.dragU = null; ctrl.usePower = false;
    ctrl.running = false;

    /**
     * ⚠️ YARIŞIN SES KİMLİĞİ SÜREKLİ KATMANDADIR. Uygulamadaki bütün sesler
     * "olay oldu → çıt" biçimindeydi; oysa yarış türünün sesi motor, lastik
     * ve zemindir — olay değil, DURUM. Üçü de kısık tutulur: soru sesi ve
     * harf kayıtları bunların üstünde kalmalı.
     *  · MOTOR — devri hıza bağlı, rölantide kısık. Çocuk gaza bastığını
     *    ekrana bakmadan da duyar. Sesin kendisi `motorDongusu` içinde
     *    (ateşleme darbeleri + sabit egzoz formantları).
     *  · LASTİK — yalnız gerçekten savrulurken (küçük direksiyon düzeltmesi
     *    cıyaklamaz; eşik olmadan araç düz giderken bile ötüyordu).
     *  · ÇİM — pist dışında alçak, boğuk uğultu. Mario Kart'ın "çime çıktın"
     *    cezası zaten hız; ses onu SEBEBİYLE birlikte anlatıyor.
     *
     * ⚠️ İKİ GÜRÜLTÜ KATMANI DA KISILDI (kullanıcı: "ses çok kötü ve
     * GÜRÜLTÜLÜ"). Ölçüldü (gerçek grafik render edilip tayfı alındı):
     *  · Lastik 1800-3200 Hz'de **Q 9** ile ötüyordu — bu bir cıyaklama
     *    değil ISLIK. Virajda karışımın tayf merkezi 899 Hz'den 2515 Hz'e
     *    fırlıyordu, yani araç her viraja girdiğinde ses tizleşip
     *    "parazitleniyordu". Kart lastiği gerçekte de daha ALÇAK ve daha
     *    GENİŞ bantlı sürtünür: 900-1700 Hz, Q 4.
     *  · Eşik 0.35 → **0.55**: 0.35 sıradan viraj alma, yani ses neredeyse
     *    sürekli açıktı. 0.55 zaten drift KIVILCIMLARININ eşiği (aşağı
     *    bak) — artık kulak ve göz aynı anı işaret ediyor.
     *  · Çim tiz ucu 900 → 520 Hz: pistin dışı TISLAMA değil GÜRÜLTÜLÜ BİR
     *    ZEMİN; tiz uçlu gürültü hoparlörde beyaz parazit gibi duyuluyordu.
     */
    // ⚠️ GERÇEK KAYIT, SENTEZ DEĞİL (kullanıcı sentezi iki kez reddetti:
    // "ses çok kötü ve gürültülü", sonra "aşırı berbat"). CC0 kart motoru
    // döngüleri — köken `public/audio/motor/LICENSE.md`. Kayıt inemezse
    // `kartMotorKaydi` kendi içinde sentez motoruna düşer, ses kesilmez.
    const motorSes = kartSedanMotorKaydi({ gain: 0.055, minRate: 0.98, maxRate: 1.48 });
    const lastikSes = gurultuDongusu({ tip: "bandpass", bas: 900, tepe: 1700, q: 4, gain: 0.03 });
    const cimSes = gurultuDongusu({ tip: "lowpass", bas: 200, tepe: 520, q: 1.1, gain: 0.05 });
    /**
     * Sürekli katmanları oyunun durumundan besler.
     * ⚠️ HER KAREDE DEĞİL, HUD TEMPOSUNDA (7 Hz) çağrılır: parametreler
     * `setTargetAtTime` ile sürülüyor ve zaman sabiti 0.08 sn — 60 Hz'de
     * güncellemek her karede beş otomasyon olayı yazmak demek, oysa kulak
     * farkı duymuyor. Yumuşatmayı zaten WebAudio yapıyor.
     */
    const sesGuncelle = (calisiyor: boolean) => {
      if (!calisiyor) { motorSes.ayarla(0); lastikSes.ayarla(0); cimSes.ayarla(0); return; }
      const hiz = clamp(player.v / HIS.TURBO_MAX, 0, 1);
      motorSes.ayarla(hiz);
      // Lastik YALNIZ DRIFTTE cıyaklar (normal şerit değiştirme sessiz) ve
      // kademe arttıkça açılır — kulak, kıvılcımın renginin büyüdüğünü duyar.
      // Sürekli katman olduğu için kayıt çalarken kendiliğinden kısılır.
      lastikSes.ayarla(player.kayma !== 0 && player.y < 0.2 ? (0.55 + 0.15 * player.kademe) * hiz : 0);
      cimSes.ayarla(Math.abs(player.u) > ROAD_HALF ? clamp(player.v / HIS.BASE_MAX, 0, 1) : 0);
    };

    let sesAcik = false;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dtRaw = (now - last) / 1000;
      const dt = Math.min(DT_MAX, dtRaw);
      last = now;
      adaptiveRes.sample(dtRaw);   // GERÇEK kare süresi (kelepçesiz) ölçülür
      // Diorama efekti ZAYIF CİHAZDA kendiliğinden kapanır: uyarlanır
      // çözünürlük tabana inmiş (ya da düşürmenin işe yaramadığı ölçülmüş —
      // `tabanda`) ve kare hâlâ ~30 fps'in altındaysa (3 sn).
      // Araştırma: "düşük kademede son işlem yok, sis + gök gradyanı yeter".
      if (diorama.etkin && dtRaw < 1) {
        if (adaptiveRes.tabanda() && dtRaw > 0.034) yavasSure += dtRaw;
        else yavasSure = Math.max(0, yavasSure - dtRaw * 0.5);
        // Kapanış: ekran programları önce karelere bölünerek derlenip ısıtılır,
        // o arada efekt açık kalır (yarış ortasında senkron derleme donması;
        // bkz. `Diorama.kapat`).
        if (yavasSure > 3) void diorama.kapat(scene, camera).then(sisRengi);
      }
      const tNow = now * 0.001;

      // Panel açıkken motor TAM susar (sesGuncelle(false) rölantide bırakırdı); kapanınca geri gelir.
      motorSes.sessiz?.(ayarPaneliAcik());
      if (ayarPaneliAcik()) {
        // 🎚️ Ayar paneli açık (yalnız yönetici / test araçları): oyun DURUR — sürgüyü kaydırmak arabayı
        // sürmesin, araba kendi kendine kapıdan geçip cevap yazmasın. Kamera sürgüsü duran sahnede
        // görünsün diye yalnız kamera izler; sayım da bekler.
        if (ctrl.running) kameraTakip(dt);
        sesAcik = false;
      } else if (!ctrl.running && cd > 0) {
        /**
         * ⚠️ SAYAÇ KELEPÇESİZ SÜREYİ KULLANIR. Fizik dt'si `DT_MAX` (0.05)
         * ile kelepçeli — arka plandan dönüşte araçlar duvarın içinden
         * geçmesin diye. Ama sayacı onunla beslemek, 20 fps'in ALTINDAKİ
         * cihazda geri sayımı YAVAŞLATIYOR: ölçüldü (`tools/perf/sesZaman.mjs`,
         * ~10 fps) — tikler 1.0 sn yerine 2.0 sn arayla çaldı, "3-2-1"
         * 3.2 sn yerine 5.8 sn sürdü. Sayaç gerçek süreyi kullanır; arka
         * plandan dönüşte tek karede bitmesin diye 0.5 sn tavanı var.
         */
        cd -= Math.min(0.5, dtRaw);
        const shown = Math.ceil(cd - 0.2);
        setCountdown(shown > 0 ? shown : 0);
        // Başlangıç kemerinin lambaları: 3-2-1 kırmızı yanar, BAŞLA'da yeşil.
        tema.dunya.lambalar(shown > 0 ? shown : 0);
        if (shown !== sonSayi) {
          sonSayi = shown;
          /**
           * ⚠️ "BAŞLA!" SESİ YAZIYLA AYNI ANDA, yarışın fiilen başladığı
           * anda DEĞİL: `shown` 0'a düştüğünde yazı beliriyor, araçlar ise
           * 0.2 sn sonra (cd ≤ 0) kalkıyor. Sesi kalkışa bağlamak, yazı
           * KAYBOLURKEN öttürmek olurdu. Bu sıra gerçeğe de uyuyor —
           * önce işaret duyulur, sonra araçlar fırlar; motor sesi 0.75 sn
           * sürdüğü için kalkışın üstünü de örtüyor.
           */
          sfx(shown > 0 ? "sayim" : "start");
        }
        if (cd <= 0) {
          ctrl.running = true;
          setCountdown(null);
        }
        placeRacers();
        // Geri sayımda kamera geride ve yukarıda: ızgarayı, başlangıç
        // kemerinin LAMBALARINI ve pistin ilk virajını göstersin (çocuk
        // nereye gideceğini önceden görsün).
        worldAt(player.s - 24, 0, camPos);
        camPos.y += 12.5;
        camera.position.lerp(camPos, Math.min(1, dt * 5));
        worldAt(player.s + 34, 0, camLook);
        camLook.y += 3;
        camera.lookAt(camLook);
        // Geri sayımda motor RÖLANTİDE çalışır (araçlar ızgarada bekliyor).
        sesAcik = true;
      } else if (ctrl.running) {
        step(dt, tNow);
        sesAcik = true;
      } else {
        // Duraklatma / yarış bitti: sürekli katmanlar susar.
        sesAcik = false;
      }

      // Tema parçacıkları (kar, yaprak) ve deniz — geri sayımda da akar.
      tema.guncelle(dt, camera);
      // 🧪 YALNIZ GELİŞTİRMEDE: ölçüm aracı çizimi atlatıp oyunu GERÇEK HIZDA
      // koşturabilsin (GPU'suz sandbox'ta çizim kareyi 5-10 fps'e düşürüyor,
      // DT_MAX kelepçesi yüzünden yarış ağır çekimde akıyor ve soru
      // zamanlamaları telefondakini temsil etmiyordu).
      gok.position.copy(camera.position);
      dokular.adim();
      if (!(import.meta.env.DEV && (window as unknown as { __kartCizimsiz?: boolean }).__kartCizimsiz)) {
        diorama.ciz(scene, camera);
      }

      hudT -= dt;
      if (hudT <= 0) {
        hudT = 0.14;
        sesGuncelle(sesAcik);
        // Hız çizgileri yalnız İTİŞTE (taban hızın üstünde) — sıradan sürüşte
        // görünseydi "hızlıyım" anlamını yitirirdi (Gaz Ver'deki eşik kuralı).
        if (hizRef.current) {
          const k = clamp((player.v - HIS.BASE_MAX * 1.07) / (HIS.TURBO_MAX - HIS.BASE_MAX * 1.07), 0, 1) * hareketKatsayisi();
          hizRef.current.style.opacity = k.toFixed(2);
        }
        const mine = totalOf(player);
        const ahead = racers.filter((r) => !r.isPlayer && (r.finished !== null || totalOf(r) > mine)).length;
        const turBas = (Math.min(LAPS, player.lap) - 1) * TRACK_LEN;
        const turOrani = (r: Racer) => (r.finished !== null ? 1 : Math.min(1, Math.max(0, (totalOf(r) - turBas) / TRACK_LEN)));
        setHud({
          place: ahead + 1,
          lap: Math.min(LAPS, player.lap),
          pct: Math.min(100, Math.round((mine / (TRACK_LEN * LAPS)) * 100)),
          kmh: Math.round(player.v * 4.2),
          correct: statsRef.current.correct,
          wrong: statsRef.current.wrong,
          tur: turOrani(player),
          botlar: racers.filter((r) => !r.isPlayer).map(turOrani),
          kapilar: gates.map((g) => g.dogru),
          para: paraRef.current,
        });
        setActivePower(player.starT > 0 ? "star" : player.turboT > 0 ? "turbo" : null);
      }
    };
    /**
     * ⚠️ DÖNGÜ GÖLGELENDİRİCİLER DERLENİNCE BAŞLAR. Ölçüldü (Kasım 2026,
     * `tools/perf/kartBaslangic.cjs`): ilk `render` program bağlamayı
     * (`getUniforms` → `onFirstUse`) senkron bekliyordu, yarış başında
     * ~0.5 sn'lik donuk kare vardı ve sayaç (`Math.min(0.5, dtRaw)`) "3"ün
     * yarım saniyesini yutuyordu. `diorama.derle` programları karelere
     * bölerek önceden derletir, sayfa bu sırada donmaz. Sayım ve `last` döngüyle
     * birlikte başlar: 3-2-1'in süresi değişmez. Derleme rAF ile ilerler;
     * sekme arka plandaysa durur → emniyet süresinden sonra döngü yine başlar.
     */
    let basladi = false;
    let bitti = false;
    const isinmayiBitir = () => {
      setIsinma(false);
      setFlash(null); setPower(null); setActivePower(null); setPrompt(null); setGlifFlash(null); setGlifCue(false);
      setHud((h) => ({ ...h, tur: 0, botlar: [], kapilar: [] }));
    };
    const basla = () => {
      if (basladi || bitti) return;
      basladi = true;
      window.clearTimeout(emniyet);
      isinmayiBitir();
      setCountdown(3);
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const emniyet = window.setTimeout(basla, 2500);
    // Arayüz ısıtması (bkz. `isinma`): yarışta belirecek öğeler örnek değerlerle şimdi boyanır, `basla` siler.
    if (pool[0]) {
      setIsinma(true);
      setFlash({ k: -1, text: kartMetni("turbo"), good: true, kart: pool[0] });
      setPower("turbo"); setActivePower("turbo"); setPrompt(pool[0]); setGlifFlash(pool[0]); setGlifCue(true);
      // İlerleme şeridi: dolu çubuk (renk geçişi), rakip noktaları, doğru ve yanlış kapı işaretleri.
      setHud((h) => ({ ...h, tur: 0.3, botlar: [0.2, 0.25], kapilar: [true, false] }));
    }
    // Programlardan sonra sahne 1×1 makasla bir kez ISITILIR (sürücü boru
    // hatlarını ilk çizimde kuruyordu: sayaçtan sonraki ikinci kare uzundu, bkz.
    // `isitmaCizimi`); sayım ısıtmanın GPU işi bittikten iki kare sonra başlar.
    diorama.derle(scene, camera).then(() => {
      if (basladi || bitti) return;
      gok.position.copy(camera.position);
      isitmaCizimi(renderer, scene, () => diorama.ciz(scene, camera));
      requestAnimationFrame(() => requestAnimationFrame(basla));
    }, basla);

    return () => {
      bitti = true;
      window.clearTimeout(emniyet);
      if (!basladi) isinmayiBitir();
      cancelAnimationFrame(raf);
      motorSes.dur(); lastikSes.dur(); cimSes.dur();
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      ctrl.running = false;
      setCountdown(null);
      for (const d of disposables) d.dispose();
      diorama.dispose();
      renderer.dispose();
      scene.clear();
      racersRef.current = [];
      gatesRef.current = [];
      bananasRef.current = [];
    };
  }, [phase, raceKey, track, showFlash]);

  // ---------- klavye (masaüstü) ----------
  useEffect(() => {
    // 🎚️ Panel açıkken tuş oyuna gitmez (odaktaki sürgüde ok tuşu direksiyon sayılmasın).
    const down = panelKapaliysa((e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") ctrlRef.current.dir = -1;
      else if (e.code === "ArrowRight" || e.code === "KeyD") ctrlRef.current.dir = 1;
      else if (e.code === "Space" || e.code === "KeyX" || e.code === "KeyJ") {
        e.preventDefault();
        ctrlRef.current.usePower = true;
      }
    });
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

  const dil = getGameLang();   // oyun sırasında dil değişmez; her çizimde okunur
  const PLACE_TXT = useMemo(() => kartSiraBasliklari(dil), [dil]);

  return (
    <div ref={wrapRef} data-arayuz-isinma={isinma ? "" : undefined} className="fixed inset-0 flex flex-col overscroll-none bg-sky-300">
      {phase === "race" && (
        <>
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />

          {/* ⚠️ HIZ ÇİZGİLERİ — itişte (mini turbo / turbo) ufuktaki kaçış
              noktasından DIŞA akan çizgiler. Yalnız iki YANDA: ortada kapı
              panoları ve kart var. Saf CSS/DOM, 3B sahneye çizim eklemez. */}
          <div ref={hizRef} aria-hidden className="pointer-events-none absolute inset-0 z-10 overflow-hidden transition-opacity duration-200" style={{ opacity: 0 }}>
            {HIZ_CIZGILERI.map((c, i) => (
              <span
                key={i}
                className="kart-hiz"
                style={{ ["--a" as string]: `${c.a}deg`, animationDelay: `${c.d}s`, animationDuration: `${c.s}s` }}
              />
            ))}
          </div>
          <style>{`
            @keyframes harf-hiz-ak {
              0%   { transform: rotate(var(--a)) translateX(24vmax) scaleX(0.4); opacity: 0; }
              20%  { opacity: 1; }
              100% { transform: rotate(var(--a)) translateX(68vmax) scaleX(1.2); opacity: 0; }
            }
            .harf-hiz {
              position: absolute; left: 50%; top: 32%; width: 13vmax; height: 3px; margin-top: -1.5px;
              transform-origin: 0 50%; border-radius: 9999px;
              background: linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.9));
              box-shadow: 0 0 3px rgba(40,30,60,0.25);
              animation-name: harf-hiz-ak; animation-timing-function: linear; animation-iteration-count: infinite;
            }
            @media (prefers-reduced-motion: reduce) { .harf-hiz { display: none; } }
          `}</style>

          {/* 🎚️ Ayar paneli düğmesi — yalnız yönetici / test araçları; oyuncu ve çocuk görmez. */}
          <AyarDugmesi oyun="kart" />

          {/* üst HUD: çıkış · İLERLEME ŞERİDİ · BÜYÜK SIRA */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start gap-2 p-2" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))", paddingLeft: "max(0.5rem, env(safe-area-inset-left))", paddingRight: "max(0.5rem, env(safe-area-inset-right))" }}>
            {/* Yarıştan çıkış: önceden yalnız bitiş ekranında vardı, çocuk
                yarışın ortasında oyunlara dönemiyordu. */}
            <button
              onClick={exit}
              aria-label={kartMetni("oyunlaraDon")}
              className="pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/85 text-muted-foreground shadow-card backdrop-blur active:scale-90"
            >
              <X className="h-6 w-6" />
            </button>
            {/* ⛶ Tam ekran: yatay telefonda tarayıcı çubukları pistin üçte birini yiyor. */}
            <TamEkranDugmesi
              ikonSinifi="h-6 w-6"
              className="pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/85 text-muted-foreground shadow-card backdrop-blur active:scale-90"
            />
            {/* İLERLEME ŞERİDİ (araştırma: 3-5 yaş harita okuyamaz; yol
                biçiminde bir şerit, bölge RESİMLERİ, kapılar ✓/✗ ve yarışçı
                noktaları — sayı/yazı gerekmez). Tur boyunca dolar. */}
            <div className="relative h-11 min-w-0 flex-1 rounded-2xl bg-white/80 shadow-card">
              <div className="absolute inset-x-4 top-[26px] h-2 rounded-full bg-slate-200" />
              <div
                key={isinma ? "isinma" : "yaris"}   // ısıtmadaki örnek doluluktan 0'a GEÇİŞ görünmesin: öğe yeniden kurulur
                className="absolute left-4 top-[26px] h-2 rounded-full bg-gradient-to-r from-success to-warning transition-[width] duration-150"
                style={{ width: `calc((100% - 2rem) * ${hud.tur})` }}
              />
              {serit?.bolgeler.map((b) => (
                <span key={b.ad} aria-label={kartAdi(b.ad)}
                  className="absolute top-0.5 -translate-x-1/2 text-[13px] leading-none"
                  style={{ left: `calc(1rem + (100% - 2rem) * ${b.bas + 0.04})` }}>{b.simge}</span>
              ))}
              {serit?.kapilar.map((f, i) => {
                const d = hud.kapilar[i];
                return (
                  <span key={i}
                    className={cn(
                      "absolute top-[21px] flex h-[18px] w-[18px] -translate-x-1/2 items-center justify-center rounded-full border-2 text-[9px] font-black",
                      d === true ? "border-white bg-success text-white" : d === false ? "border-white bg-destructive text-white" : "border-amber-400 bg-amber-200 text-amber-700",
                    )}
                    style={{ left: `calc(1rem + (100% - 2rem) * ${f})` }}
                  >{d === true ? "✓" : d === false ? "✗" : "?"}</span>
                );
              })}
              {hud.botlar.map((f, i) => (
                <span key={i} className="absolute top-[27px] h-1.5 w-1.5 -translate-x-1/2 rounded-full ring-1 ring-white"
                  style={{ left: `calc(1rem + (100% - 2rem) * ${f})`, background: `#${BOT_COLORS[i].toString(16).padStart(6, "0")}` }} />
              ))}
              <span className="absolute top-[18px] flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full border-2 border-white bg-success text-[13px] shadow"
                style={{ left: `calc(1rem + (100% - 2rem) * ${hud.tur})` }}>🏎️</span>
              <span className="absolute right-1.5 top-0.5 text-[10px] font-extrabold text-muted-foreground">🏁 {hud.lap}/{LAPS}</span>
            </div>
            {/* BÜYÜK SIRA — MKW'nin köşedeki iri numarası. Sağ altta güç
                düğmesi olduğu için sağ üstte. Renk dereceyi söyler (altın ·
                gümüş · bronz) — sayıyı okumayan çocuk da rengi okur. */}
            <div className="flex shrink-0 flex-col items-center leading-none" aria-label={kartSiraAria(hud.place)}>
              <span
                className={cn(
                  "bg-gradient-to-b bg-clip-text font-black italic text-transparent drop-shadow-[0_2px_2px_rgba(0,0,0,0.35)] [-webkit-text-stroke:1.5px_white]",
                  hud.place === 1 ? "from-yellow-200 to-amber-500" : hud.place === 2 ? "from-slate-100 to-slate-400"
                    : hud.place === 3 ? "from-orange-200 to-orange-600" : "from-sky-200 to-sky-600",
                )}
                style={{ fontSize: "2.7rem" }}
              >{hud.place}.</span>
              <span className="mt-0.5 rounded-full bg-black/25 px-1.5 text-[10px] font-extrabold text-white">/{RACERS}</span>
            </div>
          </div>

          {/* ⚠️ "dinle" bandı YALNIZ klasik modda. Yeni modlarda sesi çalmak
              harfin ADINI söylemek = cevabı vermek olurdu. Onun yerine
              "şimşek" modunda glifi tekrar gösteren bir düğme var. */}
          {prompt && promptMode === "klasik" && (
            <button
              onClick={() => playItem(prompt)}
              className="absolute inset-x-3 top-[70px] z-20 mx-auto flex max-w-sm items-center justify-center gap-2 rounded-2xl border-2 border-primary/40 bg-white/90 px-3 py-2 font-extrabold text-primary shadow-card backdrop-blur active:scale-95"
            >
              <Volume2 className="h-5 w-5" />
              {kartMetni("dinle")}
            </button>
          )}
          {prompt && promptMode === "flash" && (
            <button
              onClick={() => {
                parlat(prompt);
              }}
              className="absolute inset-x-3 top-[70px] z-20 mx-auto flex max-w-sm items-center justify-center gap-2 rounded-2xl border-2 border-primary/40 bg-white/90 px-3 py-2 font-extrabold text-primary shadow-card backdrop-blur active:scale-95"
            >
              <Eye className="h-5 w-5" />
              {kartMetni("kartiTekrar")}
            </button>
          )}

          {/* ŞİMŞEK — görme araştırmasına göre ayarlandı:
              ⚠️ GLİFİN KENDİSİ SAYDAM DEĞİL. İlk sürümde harf %55 opaklıktaydı;
              harf tanımayı belirleyen şey PARLAKLIK KARŞITLIĞIdır (Legge:
              renk karşıtlığı eklemek okuma hızını artırmıyor, ama karşıtlığı
              düşürmek doğrudan düşürüyor). Saydam harf = düşük karşıtlık =
              zor okunan harf.
              Bunun yerine ALTLIK saydam: harfin arkasına yarı saydam bir plaka
              konuyor (video üstü altyazı çözümünün aynısı). Oyun plakanın
              çevresinde görünmeye devam eder — kullanıcının istediği "yarışı
              da görsün" şartı korunur, ama harf tam karşıtlıkta kalır.
              ⚠️ KONUM: yolun tam ortası DEĞİL, üst bölge (gökyüzü şeridi).
              Üst üste bindirilmiş sabit sembolojinin dikkati TÜNELLEDİĞİ
              ölçülmüş (HUD araştırması: pilotlar beklenmedik olayı 2.5 sn geç
              fark ediyor). Sürüş bilgisinin üstünü kapatmıyoruz.
              ⚠️ SÜRE sorun değil: Sperling'de 50 ms'lik gösterim 9-12 harfi
              erişilebilir kılıyor; tek glif için 1.1 sn zaten cömert. */}
          {glifCue && (
            <div className="pointer-events-none absolute inset-x-0 top-1/2 z-30 flex -translate-y-1/2 justify-center">
              <div className="h-10 w-10 animate-ping rounded-full border-4 border-white/90" />
            </div>
          )}
          {glifFlash && (
            <div className="pointer-events-none absolute inset-x-0 top-1/2 z-30 flex -translate-y-1/2 justify-center">
              {/* ⚠️ backdrop-blur YOK: WebGL canvas'ın üstünde backdrop-filter hem
                  yazılım rasterleştiricide hem mobil WebView'de katmanı hiç
                  boyamayabiliyor (burada tam bunu yaşadık — düğüm DOM'da,
                  ölçüsü doğru, ama ekranda yok). Düz yarı saydam zemin
                  aynı işi görüyor ve her yerde çalışıyor. */}
              {/* ⚠️ leading 1.35 gliflerin noktasını/kesresini yuvarlağın
                  DIŞINA taşırıyordu (kullanıcı gördü); Arapça glif taban
                  çizgisinin altına da üstüne de taşar → 1.7 şart.
                  Siyah ince çerçeve: şıkların etrafındaki gibi. */}
              <div className="rounded-[2rem] border-2 border-foreground/75 bg-white/75 px-7 py-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.28)]">
                <div
                  className="block font-arabic text-emerald-950"
                  style={{
                    fontSize: "min(6.5rem, 26vw)", lineHeight: 1.7,
                    // Beyaz hâle: harf hem gökyüzünde hem asfaltta okunsun diye
                    // (dinamik arka planda karşıtlık polaritesi değişiyor).
                    textShadow: "0 0 10px rgba(255,255,255,0.95), 0 0 3px rgba(255,255,255,1)",
                  }}
                  dir="rtl"
                >
                  <EmojiView value={glifFlash.emoji} />
                </div>
              </div>
            </div>
          )}

          {countdown !== null && (
            <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
              <div key={countdown} className="animate-pop text-[7rem] font-extrabold text-white [text-shadow:0_4px_16px_rgba(0,0,0,0.5)]">
                {countdown > 0 ? countdown : kartMetni("basla")}
              </div>
            </div>
          )}

          {/* ⚠️ GÖLGE `text-shadow`, `drop-shadow` FİLTRESİ DEĞİL. Büyüyerek beliren (animate-pop) öğede filtre,
              tarayıcıya ilk kullanımda ekran kartı programı derletiyor: ilk doğru cevapta 50-140 ms donuk kare
              (Aralık 2026, tarayıcı iziyle ölçüldü; filtre ya da animasyon kalkınca takılma da kalkıyor). Yazıda
              iki gölge aynı görünür; kartın kendi kutu gölgesi var. Geri sayım rakamı da aynı nedenle böyle. */}
          {flash && (
            <div key={flash.k}
                 className={cn(
                   "pointer-events-none absolute inset-x-0 top-1/3 z-30 animate-pop text-center text-2xl font-extrabold [text-shadow:0_1px_2px_rgba(0,0,0,0.16)]",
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

          {activePower && (
            <div
              className="pointer-events-none absolute inset-0 z-10 animate-pulse"
              style={{
                boxShadow: `inset 0 0 34px 5px ${activePower === "star" ? "rgba(250,204,21,0.6)" : "rgba(255,122,24,0.5)"}`,
              }}
            />
          )}

          {/* Kontroller yüzer — ekranın geri kalanı sürükleme alanı */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-1 px-5 pb-3">
            <div className="mb-2 flex flex-col items-start gap-1.5">
              {/* 🪙 altın: 10'da dolar (üst hız tavanı) — çubuk, sayı okumayana da dolduğunu söyler */}
              <div className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-extrabold shadow-card",
                hud.para >= 10 ? "bg-amber-300 text-amber-900 ring-2 ring-white" : "bg-white/85 text-amber-700",
              )}>
                <span aria-hidden>🪙</span>{hud.para}
                <span className="h-1.5 w-12 overflow-hidden rounded-full bg-amber-100">
                  <span className="block h-full rounded-full bg-amber-500" style={{ width: `${Math.min(10, hud.para) * 10}%` }} />
                </span>
              </div>
              <span className="rounded-full bg-white/85 px-3 py-1 text-[11px] font-extrabold text-muted-foreground backdrop-blur">
                {kartMetni("parmakKaydir")}
              </span>
            </div>

            <div className="flex flex-col items-center gap-1">
              <button
                onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); if (!ayarPaneliAcik()) ctrlRef.current.usePower = true; }}
                disabled={!power}
                aria-label={power ? kartGucKullanAria(kartGucAdi(power)) : kartMetni("gucYokAria")}
                className={cn(
                  "pointer-events-auto flex h-32 w-32 touch-none select-none flex-col items-center justify-center rounded-full border-[6px] shadow-elegant transition-bouncy active:scale-90",
                  power
                    ? "animate-pulse border-white bg-warning text-warning-foreground ring-[6px] ring-warning/45"
                    : "border-white/70 bg-white/70 text-muted-foreground opacity-75 backdrop-blur",
                )}
              >
                <span className="text-6xl leading-none drop-shadow">{power ? POWERS[power].emoji : "✨"}</span>
                <span className="mt-1 text-[11px] font-extrabold uppercase leading-none">
                  {power ? kartGucAdi(power) : kartMetni("gucYok")}
                </span>
              </button>
              <span className={cn(
                "rounded-full px-2 py-0.5 text-center text-[10px] font-extrabold leading-tight",
                power ? "bg-warning text-warning-foreground" : "bg-white/85 text-muted-foreground",
              )}>
                {power ? kartMetni("basDokun") : kartMetni("gucIpucu")}
              </span>
            </div>
          </div>
        </>
      )}

      {/* ---- PİST SEÇME ---- */}
      <BuyugunuCagir
        acik={proBolum !== null}
        tur="pist"
        emoji="🏎️"
        baslik={kartPistNo(proBolum ?? 0)}
        hedef="/abonelik?oyun=kart"
        onKapat={() => setProBolum(null)}
      />
      {phase === "tracks" && (
        <div className="flex flex-1 flex-col overflow-y-auto p-4 pb-8 text-center">
          <div className="mt-2 text-5xl">🏎️</div>
          <h1 className="mt-1 text-2xl font-extrabold text-primary">{currentGameTitle("kart", "Elifbâ Yarışı")}</h1>
          <p className="mx-auto mt-1 max-w-xs text-xs font-bold text-muted-foreground">
            {kartTanitimBas(RACERS - 1, LAPS)}
            <b className="text-primary">{kartMetni("tanitimOrta")}</b>{kartMetni("tanitimSon")}
          </p>

          {/* ⚠️ PİST KAROSU TEMANIN KENDİSİ: sekiz pist aynı beyaz kartla
              dizilince liste uzun bir tablo gibi okunuyordu; çocuk pisti adından
              değil RENGİNDEN ve simgesinden seçiyor (kar, kum, şeker…). */}
          <div className="mx-auto mt-3 grid w-full max-w-sm grid-cols-2 gap-2.5">
            {TRACKS.map((t, i) => {
              const n = i + 1;
              const open = n <= unlocked;
              const pro = bolumProMu("kart", n, isPremium);
              const yildiz = yildizlar[`kart:${n}`] ?? 0;
              return (
                <button
                  key={n}
                  onClick={() => open && start(n)}
                  disabled={!open}
                  style={{ backgroundImage: TEMA_AYAR[t.tema].karo }}
                  className={cn(
                    "relative flex min-h-[132px] flex-col justify-between overflow-hidden rounded-3xl border-4 p-2.5 text-left shadow-card transition-bouncy",
                    open ? "active:scale-95" : "opacity-55 saturate-50",
                    pro ? "border-gold" : open ? "border-white/85" : "border-muted",
                  )}
                >
                  <span aria-hidden className="pointer-events-none absolute -bottom-1 -right-1 text-[3.6rem] leading-none drop-shadow-[0_4px_6px_rgba(0,0,0,0.25)]">
                    {t.emoji}
                  </span>
                  <div className="relative flex items-start justify-between gap-1">
                    <span className="rounded-full bg-white/90 px-2 py-0.5 text-sm font-extrabold text-primary shadow-soft">{kartPistNo(n)}</span>
                    {pro ? <span className="rounded-full bg-gradient-gold px-2 py-0.5 text-[10px] font-extrabold text-gold-foreground shadow-soft">👑 {PRO_ADI}</span>
                      : !open ? <span className="rounded-full bg-white/90 p-1 shadow-soft"><Lock className="h-4 w-4 text-muted-foreground" /></span>
                      : yildiz > 0 ? (
                        <span className="rounded-full bg-white/90 px-1.5 text-xs tracking-tighter shadow-soft" aria-label={kartYildizAria(yildiz)}>
                          {"⭐".repeat(yildiz)}<span className="opacity-25">{"⭐".repeat(3 - yildiz)}</span>
                        </span>
                      ) : null}
                  </div>
                  <div className="relative mr-10 rounded-2xl bg-white/85 px-2 py-1 shadow-soft">
                    <div className="text-xs font-extrabold leading-tight text-foreground">{kartAdi(t.name)}</div>
                    <div className="text-[10px] font-bold text-muted-foreground">{kartKapiTur(t.gates, LAPS)}</div>
                    {/* YA-1: en iyi tur — botların rastgeleliğinden etkilenmeyen adil rekor */}
                    {open && kayitlar[`kart-tur-${n}`] && (
                      <div className="text-[10px] font-extrabold text-warning tabular-nums">
                        {kartEnIyiSure(kayitlar[`kart-tur-${n}`].enIyi)}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* ⚠️ "Devamı gelecek" KAPALI BİR KAPIYDI (Parti'deki D-3 notuyla aynı):
              bitiren çocuğa yapacak bir şey bırakmıyordu. Yerine somut hedef:
              bütün pistlerin yıldızı. */}
          <div className="mx-auto mt-3 w-full max-w-sm rounded-2xl border-2 border-dashed border-primary/30 bg-primary/5 px-4 py-3 text-sm font-extrabold text-primary">
            {kartYildizToplam(TRACKS.reduce((top, _t, i) => top + (yildizlar[`harf:${i + 1}`] ?? 0), 0), TRACKS.length * 3)}
            <div className="mt-0.5 text-[11px] font-bold text-muted-foreground">
              {kartMetni("birinciBitir")}
            </div>
          </div>

          <div className="mx-auto mt-3 grid w-full max-w-sm gap-1.5 text-left text-xs font-bold">
            <div className="rounded-xl border-2 border-primary/30 bg-primary/10 px-3 py-2">{kartMetni("ipucu1")}</div>
            <div className="rounded-xl border-2 border-success/30 bg-success/10 px-3 py-2">{kartMetni("ipucu2")}</div>
            <div className="rounded-xl border-2 border-destructive/30 bg-destructive/10 px-3 py-2">{kartMetni("ipucu3")}</div>
            <div className="rounded-xl border-2 border-warning/30 bg-warning/10 px-3 py-2">{kartMetni("ipucu4")}</div>
            <div className="rounded-xl border-2 border-amber-400/40 bg-amber-100/60 px-3 py-2">{kartMetni("ipucu5")}</div>
          </div>

          <button
            onClick={() => start(oynanabilirBolum("kart", unlocked, isPremium))}
            className="mx-auto mt-4 inline-flex items-center gap-2 rounded-full bg-success px-8 py-4 text-lg font-extrabold text-success-foreground shadow-card active:scale-95"
          >
            <Maximize2 className="h-5 w-5" /> {kartPistteYaris(oynanabilirBolum("kart", unlocked, isPremium))}
          </button>
          <button onClick={exit} className="mt-3 text-sm font-bold text-muted-foreground underline">
            {kartMetni("oyunlaraDon")}
          </button>
        </div>
      )}

      {/* ---- BİTİŞ ---- */}
      {phase === "finish" && result && (
        <YarisBitis
          sira={result.place}
          baslik={PLACE_TXT[result.place] ?? kartMetni("bitti")}
          altBaslik={kartBitisAlt(track, kartAdi(TRACKS[track - 1]?.name ?? ""))}
          dogru={result.correct}
          yanlis={result.wrong}
          not={teaseRef.current}
          arkaPlan={TEMA_AYAR[TRACKS[track - 1]?.tema ?? "bahce"].karo}
        >
            {track < TRACK_COUNT ? (
              <button onClick={() => start(track + 1)}
                className="rounded-full bg-success px-6 py-3 font-extrabold text-success-foreground shadow-card active:scale-95">
                {kartSonrakiPist(track + 1, bolumProMu("kart", track + 1, isPremium))}
              </button>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 px-4 py-2 text-sm font-extrabold text-primary">
                {kartMetni("hepsiBitti")}
              </div>
            )}
            <button onClick={() => start(track)}
              className="rounded-full bg-primary px-5 py-3 font-extrabold text-primary-foreground shadow-card active:scale-95">
              {kartMetni("tekrar")}
            </button>
            <button onClick={() => { setPrompt(null); setPhase("tracks"); }}
              className="rounded-full bg-muted px-5 py-3 font-extrabold text-muted-foreground shadow-card active:scale-95">
              {kartMetni("pistler")}
            </button>
            <button onClick={exit}
              className="rounded-full bg-muted px-5 py-3 font-extrabold text-muted-foreground shadow-card active:scale-95">
              {kartMetni("cik")}
            </button>
        </YarisBitis>
      )}

      {kutlamaKatmani}
    </div>
  );
};

export default KartGame;
