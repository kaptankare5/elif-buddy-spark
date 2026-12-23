// 3D "Tren Sörfü" — Subway Surfers tarzı eğitici sonsuz koşu.
// Tasarım: docs/tren-sorfu-tasarim.md
//
// Çekirdek döngü: ses + yazılı soru hedef harfi verir; oyuncu koşarken sabit
// trenler / karşıdan gelen trenler / bariyerler arasında zıplayıp kayarak
// ilerler ve ileride beliren 3 büyük harf panosundan doğrusunun içinden geçer.
// Doğru: puan + seri + bazen güç (jetpack / 2x / mıknatıs). Yanlış: kalp ve
// puan kaybı + doğru cevap gösterilir. Cevaplar SRS ilerlemesine işlenir.
import { kosuMetni as K } from "./_kosuMetin";
import { currentGameTitle } from "./gameCopy";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { AKSIYON_TEMPOSU, UyarlanirDpr, mobilKalite } from "./_perf";
import * as THREE from "three";
import { KART_TUVAL_AGIRLIK, KART_TUVAL_FONT, kartFontuHazir, kartFontunuYukle, ozelYuzCiz, ozelYuzCoz } from "@/lib/kartYuzu";
import { PageHeader } from "@/components/PageHeader";
import { useTamEkranYasami } from "@/hooks/useTamEkranYasami";
import { playItem, playFeedback, gurultuDongusu, type SurekliSes } from "@/lib/audio";
import { gamePool, getGameLang, pickWrongs, shuffle } from "./_shared";
import { useAskLayer } from "./_askUI";
import { acikSeritler, guvenliSeritler, hedefSeritSec, korunanKoridorda } from "./_kosuKoridor";
import { isitmaCizimi, parcaParcaDerle } from "./_sahneHazirlik";
import { okunurAd } from "@/lib/askMode";
import { useRemedyOnGameOver } from "@/lib/remedial";
import { recordLetterMastery } from "@/data/srs";
import { enqueueRetryItem, getGameItemLevel, pickNextGameItem, recordGameAnswer } from "@/lib/gameProgress";
import { useGameMode } from "@/lib/gameMode";
import { zorlukAyari, carpmaHakki } from "@/lib/zorluk";
import { EmojiView } from "@/components/EmojiView";
import { getAge } from "@/lib/age";
import { hareketKatsayisi, GUC_UYARI, nefesSaydamligi } from "@/lib/gameFeel";
import { sfx, titre } from "@/lib/juice";
import { gorevIlerlet, useGorevler, gorevMetni } from "@/lib/gorevler";
import type { ContentItem } from "@/data/types";
import { cn } from "@/lib/utils";
import { oyuncuGorunumu, MIM_RENK, KIZ_RENK } from "@/lib/karakter";
import { giyilenSecim, oyuncuGorunusu } from "@/lib/dolap";
import { Volume2, Heart, Pause, Play } from "lucide-react";
import { useOyunSonu } from "@/lib/oyunSonucu";
import { OyunSonuKarti } from "@/components/OyunSonuKarti";
import { AyarDugmesi } from "@/components/AyarDugmesi";
import { ayarDinle, ayarPaneliAcik } from "@/lib/ayarPaneli";
import { kosuHisiKur, kosuHizi, KOSU_KAMERA } from "./_kosuAyar";
import {
  GATE_Z, BASE_SPEED, MAX_SPEED, TRAIN_TOP,
} from "./_kosuSabit";

// ---- sabitler ----
// Panolar büyütülünce (özellikle boy) şeritler de genişlemeli — yoksa komşu
// panolar iç içe girer. WSCALE tüm enine (x) genişlikleri (tren/bariyer/ray)
// yeni şerit aralığına orantılı ölçekler.
const OLD_LANE_GAP = 2.3;
const LANE_GAP = 3.3;
const LANE_X = [-LANE_GAP, 0, LANE_GAP] as const;

/**
 * HIZ ÇİZGİLERİ — kamerayı OYNATMADAN hız hissi vermenin klasik yolu.
 * ⚠️ Yalnız KENARLARDA (sol %0-16, sağ %84-100): oyun alanının ortasında
 * trenler, harf panoları ve karakter var; oraya çizgi koymak soruyu
 * okunmaz yapar. Çizgiler DOM katmanında ve saf CSS — 3B sahneye tek bir
 * çizim çağrısı bile eklemiyor (WebView'de kare bütçesi dar).
 * Konumlar sabit bir tohumla üretilmiş; her render'da rastgelelik olsaydı
 * çizgiler yerinden zıplardı.
 */
const HIZ_CIZGILERI = [
  { x: 3, h: 26, d: 0.0, s: 0.55 }, { x: 8, h: 18, d: 0.28, s: 0.42 },
  { x: 13, h: 32, d: 0.14, s: 0.62 }, { x: 6, h: 22, d: 0.46, s: 0.5 },
  { x: 87, h: 30, d: 0.08, s: 0.58 }, { x: 92, h: 20, d: 0.36, s: 0.45 },
  { x: 97, h: 26, d: 0.2, s: 0.52 }, { x: 90, h: 16, d: 0.52, s: 0.4 },
] as const;
const WSCALE = LANE_GAP / OLD_LANE_GAP;
// (GATE_Z: `_kosuSabit.ts`.)
const OBST_Z = -78;        // engel sırasının doğduğu yerel z
const DESPAWN_Z = 16;
// (BASE_SPEED: `_kosuSabit.ts`.)
// (MAX_SPEED: `_kosuSabit.ts`.)
// Görüş açısı: durunca 64°, tam hızda 73°. 9°'lik aralık ölçülü — daha
// fazlası küçük ekranda harfleri kenara itip okunmaz yapıyor.
// (Sayılar `KOSU_KAMERA.FOV_TABAN` / `FOV_ARALIK`ta, `_kosuAyar.ts`; 🎚️ ayar paneli.)
// FOV ölçeğinin doyduğu hız — zorluk kademesi tavanı değiştirse de
// görüntü aynı yerde doysun (Kolay'da da hızlanma hissedilsin).
const SPEED_MAX_FOV = MAX_SPEED;

// Tavan hıza kaç DOĞRU cevapta ulaşılsın (skor değil — bkz. hız rampası).
// (SPEED_FULL: `_kosuSabit.ts`.)
const DT_MAX = 0.05;       // sekme arkaplandan dönünce ışınlanmayı önler
// (GRAVITY: `_kosuSabit.ts`.)
// (JUMP_V: `_kosuSabit.ts`.)
// (TRAIN_TOP: `_kosuSabit.ts`.)
const RAMP_LEN = 3.4;
const SLIDE_TIME = 0.8;
const GHOST_TIME = 1.4;    // tökezleme sonrası hayalet süresi
const JET_TIME = 4.5;
const X2_TIME = 12;
const MAG_TIME = 10;
/** Şeride çekilme hızı (1/sn): `s.x += (hedef − x) · min(1, dt · k)`, ~0,23 sn'de %90. */
// (SERIT_CEKIM: `_kosuSabit.ts`.)
/**
 * 🎚️ AYAR PANELİ (`_kosuAyar.ts`): oyun hızı, rampayı, şerit geçişini ve zıplamayı bu nesneden OKUR; panel
 * sürgüsü nesnenin alanına yazar. Varsayılanlar `_kosuSabit.ts`tedir. Kamera sayıları `KOSU_KAMERA`da.
 * (FOV ve hız çizgilerinin ölçeği `BASE_SPEED`/`SPEED_MAX_FOV` sabitlerinde kalır: hızı MUTLAK ölçer.)
 * ARGÜMANSIZ çağrılır: varsayılanlar yalnız `_kosuSabit.ts`ten gelir (oyunda yerel kopya sabit panele
 * sızamaz; bekçi `ayarOyunlar.test.ts` oyun modülünü yükleyip kayıtlı varsayılanları `_kosuSabit.ts` ile kıyaslar).
 */
const KH = kosuHisiKur();

/**
 * GÜÇ SÜRESİ GÖSTERGESİ.
 *
 * ⚠️ SAYIYLA DEĞİL BARLA: eskiden sağ üstte "🚀 4s" yazıyordu. Bu oyunun
 * kitlesi 5-8 yaş — rakam okumak ayrı bir iş, üstelik çocuk koşarken
 * ekranın köşesindeki iki karakteri okuyup saniyeye çeviremiyor. Azalan
 * bir çubuk okumayı hiç gerektirmez: doluluk = kalan süre.
 *
 * ⚠️ TEK BAR YETİYOR: `onGate` yeni gücü YALNIZ üçü de bitmişken veriyor
 * (`s.jetT <= 0 && s.x2T <= 0 && s.magT <= 0`), yani aynı anda en fazla bir
 * güç etkin. İkinci bir bar hiç dolmayacak bir yer kaplardı.
 */
const GUCLER = {
  jet: { ikon: "🚀", sure: JET_TIME, renk: "#38bdf8" },
  x2: { ikon: "⭐", sure: X2_TIME, renk: "#c084fc" },
  mag: { ikon: "🧲", sure: MAG_TIME, renk: "#fbbf24" },
} as const;

// Uyarı penceresi ve "nefes" eğrisi ORTAK katmanda (`gameFeel.ts`): aynı
// desen Partisi/Yarışı'nın süreli güçlerinde de kullanılabilsin, ve saf
// işlev olduğu için birim testi yazılabilsin.
const BOARD_W = 2.9;       // harf panosu genişliği (büyük ve okunur)
const BOARD_H = 3.6;       // pano yüksekliği — genişlikten belirgin daha büyük
const BOARD_GAP = 0.15;    // panonun alt kenarı ile zemin/tren üstü arası boşluk

// Tren/bariyer enine genişlikleri
const TRAIN_W = 1.9 * WSCALE, TRAIN_TOP_W = 1.95 * WSCALE, TRAIN_GLASS_W = 1.7 * WSCALE, TRAIN_SKIRT_W = 1.6 * WSCALE;
const ONC_FRONT_W = 1.8 * WSCALE, ONC_LIGHT_X = 0.55 * WSCALE;
const LOW_POLE_X = 0.85 * WSCALE, LOW_BAR_W = 1.8 * WSCALE;
const OH_POLE_X = 0.95 * WSCALE, OH_SIGN_W = 2.0 * WSCALE, OH_PANEL_W = 1.7 * WSCALE;
const RAIL_OFFSET = 0.55 * WSCALE;

interface Sim {
  running: boolean;
  /** Oyun akıyor mu (duraklatma ve bitiş); `running` = akis ve ayar paneli kapalı (🎚️, her karede). */
  akis: boolean;
  speed: number;
  D: number;          // toplam alınan yol — dünya grubu bu kadar kayar
  lane: number;
  x: number;
  y: number;
  vy: number;
  grounded: boolean;
  slideT: number;
  ghostT: number;     // hayalet (dokunulmaz) süresi
  slowT: number;      // tökezleme yavaşlaması
  jetT: number;
  x2T: number;
  magT: number;
  shake: number;
}

// Tek varlık tipi — kind alanına göre alanların bir kısmı kullanılır.
interface Ent {
  id: number;
  kind: "train" | "oncoming" | "low" | "overhead" | "coins" | "gate";
  localZ: number;             // dünya grubu içindeki sabit z (train/gate: ön yüz)
  lane?: number;
  len?: number;
  ramp?: boolean;
  color?: string;
  extraZ?: number;            // karşıdan gelen trenin ek yolu (mutasyonla artar)
  count?: number;
  y?: number;
  taken?: boolean[];
  hit?: boolean;
  target?: ContentItem;
  items?: ContentItem[];
  targetLane?: number;
  elevated?: boolean;
  crossed?: boolean;
  resolution?: null | { lane: number; correct: boolean };
}

let UID = 1;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
function nearestLane(x: number): number {
  let best = 0, bd = Infinity;
  for (let i = 0; i < LANE_X.length; i++) {
    const d = Math.abs(LANE_X[i] - x);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

// ---- Arapça harf panosu dokusu: beyaz tabela + çok büyük koyu harf ----
// Harf, gerçek piksel sınırları ölçülerek panoya SIĞDIRILIR ve ortalanır.
// Böylece derin çanaklı harfler (ج ح خ ع غ…) kesilmez, ufak harfler de
// panoyu olabildiğince doldurur (uzaktan okunurluk).
let MAX_ANISO = 4; // Canvas onCreated'da gerçek donanım değeriyle güncellenir
// ⚠️ Arayüzdeki kart yazı tipiyle AYNI (bkz. `KART_TUVAL_FONT` notu):
// Arapça harfler yığındaki "Amiri Quran" ile, Latin yazılar Fredoka ile çizilir.
const FONT_STACK = KART_TUVAL_FONT;
const texCache = new Map<string, THREE.CanvasTexture>();
function boardTexture(text: string, yazili = false): THREE.CanvasTexture {
  // ⚠️ Yazılı ve glif sürümleri AYRI önbelleklenir: aynı metin iki farklı
  // fontla çizilebiliyor.
  const key = (yazili ? "w:" : "g:") + text;
  const hit = texCache.get(key);
  if (hit) return hit;
  // Kanvas oranı pano oranıyla (BOARD_W:BOARD_H) eşleşir — aksi halde harf
  // dikeyde gerilip bozulurdu.
  const cW = 512;
  const cH = Math.round(cW * (BOARD_H / BOARD_W));
  const c = document.createElement("canvas");
  c.width = cW; c.height = cH;
  // ⚠️ CPU'da çizilen tuval (`willReadFrequently`). Ölçüldü (Kasım 2026,
  // `tools/perf/baslangic3b.cjs OYUN=subway YAZILIM=1 DENEY=tuvalcpu`): GPU'da
  // rasterlanan tuvalde ~300 px'lik kart yazısı, doku ilk yüklenirken GPU sürecini
  // bekletiyordu — yeni kapının geldiği kare 230-345 ms; CPU tuvalinde bu kare kalktı.
  const g = c.getContext("2d", { willReadFrequently: true })!;
  // beyaz yuvarlak köşeli pano
  g.clearRect(0, 0, cW, cH);
  const r = 56;
  g.beginPath();
  g.moveTo(r, 6);
  g.arcTo(cW - 6, 6, cW - 6, cH - 6, r);
  g.arcTo(cW - 6, cH - 6, 6, cH - 6, r);
  g.arcTo(6, cH - 6, 6, 6, r);
  g.arcTo(6, 6, cW - 6, 6, r);
  g.closePath();
  g.fillStyle = "#ffffff";
  g.fill();
  g.lineWidth = 18;
  g.strokeStyle = "#0f766e";
  g.stroke();
  // ⚠️ ÖZEL YÜZ (11-20 sayıları, dikdörtgen, altıgen) metin değil çizim
  // talimatı — fillText'e verilince panoda "num:17:#ec4899" yazıyordu.
  const ozel = yazili ? null : ozelYuzCoz(text);
  if (ozel) {
    ozelYuzCiz(g, ozel, cW / 2, cH / 2, Math.min(cW, cH) - 52 * 2);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = Math.min(16, MAX_ANISO);
    texCache.set(key, t);
    return t;
  }
  // 1) ölçüm turu
  const base = 300;
  const fontOf = (px: number) =>
    yazili ? `bold ${px}px system-ui, sans-serif` : `${KART_TUVAL_AGIRLIK} ${px}px ${FONT_STACK}`;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.font = fontOf(base);
  const m = g.measureText(text);
  const asc = m.actualBoundingBoxAscent || base * 0.75;
  const desc = m.actualBoundingBoxDescent || base * 0.25;
  const w = Math.max((m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || 0), m.width, 1);
  // 2) kullanılabilir alana ölçekle (genişlik ve yükseklik payı ayrı ayrı;
  // harf sadece genişlik sınırıyla büyür, ekstra boy fazladan üst/alt boşluk verir)
  const pad = 52;
  const availW = cW - pad * 2;
  const availH = cH - pad * 2;
  const scale = Math.min(availH / (asc + desc), availW / w, 1.55);
  const size = Math.floor(base * scale);
  g.font = fontOf(size);
  const m2 = g.measureText(text);
  const asc2 = m2.actualBoundingBoxAscent || size * 0.75;
  const desc2 = m2.actualBoundingBoxDescent || size * 0.25;
  // 3) dikeyde tüm kanvasa göre ortala
  const y = (cH - (asc2 + desc2)) / 2 + asc2;
  g.fillStyle = "#065f46";
  g.fillText(text, cW / 2, y);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = Math.min(16, MAX_ANISO);
  // Font yüklenmeden çizildiyse önbelleğe alma — yedek fontla kalıcı olurdu.
  if (yazili || kartFontuHazir()) texCache.set(key, t);
  return t;
}

// ================= sahne dekoru =================

function Rails() {
  return (
    <group>
      {LANE_X.map((x) => (
        <group key={x}>
          <mesh position={[x - RAIL_OFFSET, 0.08, -30]}>
            <boxGeometry args={[0.1, 0.09, 130]} />
            <meshLambertMaterial color="#8b95a3" />
          </mesh>
          <mesh position={[x + RAIL_OFFSET, 0.08, -30]}>
            <boxGeometry args={[0.1, 0.09, 130]} />
            <meshLambertMaterial color="#8b95a3" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const SLEEPER_LEN = (LANE_GAP + RAIL_OFFSET) * 2 + 3; // tüm şeritleri + kenar payını kapla

function Sleepers({ sim }: { sim: React.MutableRefObject<Sim> }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const zs = useMemo(() => Array.from({ length: 22 }, (_, i) => -80 + i * 4), []);
  useFrame((_, dRaw) => {
    const s = sim.current;
    const d = Math.min(dRaw, DT_MAX) * (s.running ? 1 : 0);
    for (const m of refs.current) {
      if (!m) continue;
      m.position.z += s.speed * d;
      if (m.position.z > 10) m.position.z -= 88;
    }
  });
  return (
    <>
      {zs.map((z, i) => (
        <mesh key={i} ref={(el) => { refs.current[i] = el; }} position={[0, 0.03, z]}>
          <boxGeometry args={[SLEEPER_LEN, 0.08, 0.5]} />
          <meshLambertMaterial color="#b98b5e" />
        </mesh>
      ))}
    </>
  );
}

const BUILDING_COLORS = ["#f9a8d4", "#93c5fd", "#fcd34d", "#86efac", "#c4b5fd", "#fdba74"];

/**
 * Bina cephesi: beyaz zemin üstünde sıra sıra pencere (bir kısmı ışıklı).
 * Doku BEYAZ çizilir, malzeme rengiyle ÇARPILIR — tek doku, her renk bina.
 * ⚠️ Binalar düz renkli kutulardı (ekran taramasında "kutu şehir"); pencere
 * "burası bir sokak" dedirtir ve kayan cephe hız hissini güçlendirir.
 */
let _pencereDoku: THREE.CanvasTexture | null = null;
function pencereDokusu(): THREE.CanvasTexture {
  if (_pencereDoku) return _pencereDoku;
  const c = document.createElement("canvas");
  c.width = 64; c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
    const isikli = (x + y * 3) % 3 === 0;
    g.fillStyle = isikli ? "#fde68a" : "#94a3b8";
    g.fillRect(8 + x * 30, 8 + y * 30, 18, 20);
    g.fillStyle = "rgba(255,255,255,0.55)";
    g.fillRect(8 + x * 30, 8 + y * 30, 18, 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  _pencereDoku = t;
  return t;
}
const CATI_RENK = ["#ef4444", "#f97316", "#0ea5e9", "#8b5cf6", "#64748b"];

function Scenery({ sim }: { sim: React.MutableRefObject<Sim> }) {
  const pencere = useMemo(() => pencereDokusu(), []);
  const defs = useMemo(() => {
    const arr: { x: number; z: number; w: number; h: number; c: string; tree: boolean; cati: string; yaprak: string }[] = [];
    for (let i = 0; i < 9; i++) {
      for (const side of [-1, 1]) {
        arr.push({
          x: side * (7.5 + Math.random() * 3),
          z: -85 + i * 11 + Math.random() * 5,
          w: 2.2 + Math.random() * 1.8,
          h: 2 + Math.random() * 4.5,
          c: BUILDING_COLORS[Math.floor(Math.random() * BUILDING_COLORS.length)],
          tree: Math.random() < 0.35,
          cati: CATI_RENK[Math.floor(Math.random() * CATI_RENK.length)],
          yaprak: Math.random() < 0.5 ? "#4cae5b" : "#3f9d4f",
        });
      }
    }
    return arr;
  }, []);
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame((_, dRaw) => {
    const s = sim.current;
    const d = Math.min(dRaw, DT_MAX) * (s.running ? 1 : 0);
    for (const g of refs.current) {
      if (!g) continue;
      g.position.z += s.speed * d;
      if (g.position.z > 14) g.position.z -= 100;
    }
  });
  return (
    <>
      {defs.map((b, i) => (
        <group key={i} ref={(el) => { refs.current[i] = el; }} position={[b.x, 0, b.z]}>
          {b.tree ? (
            <>
              <mesh position={[0, 0.7, 0]}>
                <cylinderGeometry args={[0.16, 0.22, 1.4, 8]} />
                <meshLambertMaterial color="#92613a" />
              </mesh>
              <mesh position={[0, 1.9, 0]}>
                <sphereGeometry args={[0.95, 12, 10]} />
                <meshLambertMaterial color={b.yaprak} />
              </mesh>
              <mesh position={[0.35, 2.45, 0.1]}>
                <sphereGeometry args={[0.6, 10, 8]} />
                <meshLambertMaterial color="#6cc56f" />
              </mesh>
            </>
          ) : (
            <>
              <mesh position={[0, b.h / 2, 0]}>
                <boxGeometry args={[b.w, b.h, b.w]} />
                <meshLambertMaterial color={b.c} map={pencere} />
              </mesh>
              <mesh position={[0, b.h + 0.12, 0]}>
                <boxGeometry args={[b.w + 0.3, 0.24, b.w + 0.3]} />
                <meshLambertMaterial color={b.cati} />
              </mesh>
            </>
          )}
        </group>
      ))}
    </>
  );
}

function Clouds({ sim }: { sim: React.MutableRefObject<Sim> }) {
  const defs = useMemo(
    () => Array.from({ length: 5 }, (_, i) => ({
      x: (Math.random() - 0.5) * 30,
      y: 8 + Math.random() * 4,
      z: -86 + i * 14,
      s: 1 + Math.random() * 1.4,
    })),
    [],
  );
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame((_, dRaw) => {
    const s = sim.current;
    const d = Math.min(dRaw, DT_MAX) * (s.running ? 1 : 0);
    for (const g of refs.current) {
      if (!g) continue;
      g.position.z += s.speed * 0.25 * d;
      // kameraya yaklaşmadan sar — yakın plana dev bulut girmesin
      if (g.position.z > -14) g.position.z -= 90;
    }
  });
  return (
    <>
      {defs.map((c, i) => (
        <group key={i} ref={(el) => { refs.current[i] = el; }} position={[c.x, c.y, c.z]} scale={c.s}>
          <mesh><sphereGeometry args={[1, 10, 8]} /><meshBasicMaterial color="#ffffff" /></mesh>
          <mesh position={[0.9, -0.1, 0]}><sphereGeometry args={[0.7, 10, 8]} /><meshBasicMaterial color="#ffffff" /></mesh>
          <mesh position={[-0.9, -0.15, 0]}><sphereGeometry args={[0.65, 10, 8]} /><meshBasicMaterial color="#ffffff" /></mesh>
        </group>
      ))}
    </>
  );
}

const GROUND_HALF = LANE_GAP + BOARD_W / 2 + 2.9; // panoların dışına yeterli omuz payı
function Ground() {
  const side = GROUND_HALF * 2;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, -30]}>
        <planeGeometry args={[GROUND_HALF * 2, 150]} />
        <meshLambertMaterial color="#e3dccb" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[-(GROUND_HALF + side / 2), -0.03, -30]}>
        <planeGeometry args={[side, 150]} />
        <meshLambertMaterial color="#b7e3a6" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[GROUND_HALF + side / 2, -0.03, -30]}>
        <planeGeometry args={[side, 150]} />
        <meshLambertMaterial color="#b7e3a6" />
      </mesh>
      {/* Kaldırım bordürü: yol ile çimi ayıran açık şerit. ⚠️ Zemin KAYMAZ
          (yalnız traversler kayar); bu yüzden zemine yalnız hareket YÖNÜNE
          PARALEL süs konur — enine desen sabit durup "kayıyor" hissini bozar. */}
      {[-1, 1].map((s) => (
        <mesh key={s} rotation-x={-Math.PI / 2} position={[s * (GROUND_HALF + 0.35), 0.0, -30]}>
          <planeGeometry args={[0.7, 150]} />
          <meshLambertMaterial color="#f1f5f9" />
        </mesh>
      ))}
    </group>
  );
}

// ================= oyuncu =================

/** Elif'in bacak salınımı (eteğin içinde kalsın diye). */
const ETEK_SALINIM = 0.45;

function Player({ sim }: { sim: React.MutableRefObject<Sim> }) {
  const g = useRef<THREE.Group>(null!);
  const body = useRef<THREE.Group>(null!);
  const legL = useRef<THREE.Group>(null!);
  const legR = useRef<THREE.Group>(null!);
  const armL = useRef<THREE.Group>(null!);
  const armR = useRef<THREE.Group>(null!);
  const jet = useRef<THREE.Group>(null!);
  const flameL = useRef<THREE.Mesh>(null!);
  const flameR = useRef<THREE.Mesh>(null!);
  const shadow = useRef<THREE.Mesh>(null!);
  const saydam = useRef(1);
  /**
   * 🧒 Karakter (lib/karakter.ts): Mim ya da başörtülü Elif — oyuna girerken bir kez okunur.
   * ⚠️ ELİF'TE BACAK ETEĞİN İÇİNDE KALIR: etek aşağı doğru genişleyen çan; bacak salınımı küçültülür
   * (`ETEK_SALINIM`) ki ayak eteği delip çıkmasın — dışarıdan yalnız ayakkabı uçları sırayla görünür.
   * Zıplarken etek HAVALANMAZ (gövdeye bağlı, bacaklara değil).
   */
  const kiz = useMemo(() => oyuncuGorunumu() === "kiz", []);
  /**
   * 🧕 Dolapta Elif'in üç hâlinden biri (ya da turkuaz tunik) giyiliyse o çizilir: `tunik` (şalvarlı ya da `uzun`: bileğe iner,
   * şalvar yok; örtü dolama) ya da `etek` (lila üst + uzun etek). Öbür elbiselerde görünüş sabittir.
   */
  const { tunik, etek } = useMemo(() => {
    const t = kiz ? oyuncuGorunusu("kiz") : null;
    const css = (n: number) => `#${n.toString(16).padStart(6, "0")}`;
    const r = t && { ust: css(t.ust), alt: css(t.alt), ortu: css(t.basortu!), uzun: !!t.uzunTunik };
    return { tunik: t?.tunik ? r : null, etek: t && giyilenSecim("kiz").kiyafet === "elif-etek-lila" ? r : null };
  }, [kiz]);
  const giysi = tunik ?? etek;
  const ortuRengi = giysi?.ortu ?? KIZ_RENK.basortu;
  const kolRengi = giysi?.ust ?? MIM_RENK.gomlek;
  const salvar = !!tunik && !tunik.uzun;
  const salinim = kiz ? ETEK_SALINIM : 1;

  /**
   * ⚠️ `transparent` BİR KEZ, mount'ta açılır — çalışma anında değiştirmek
   * three.js'te malzemenin shader'ını yeniden derletir; tam da gücün bittiği
   * anda, yani ekranda en çok şey olurken kare düşürür. Opaklık 1'de kalan
   * saydam bir malzeme opak gibi görünür (derinlik yazımı açık), maliyeti
   * yalnız saydam geçişte çizilmesidir — karakter tek parça olduğu için
   * sıralama sorunu çıkarmaz.
   */
  useEffect(() => {
    g.current?.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (m && !Array.isArray(m)) { m.transparent = true; m.needsUpdate = true; }
    });
  }, []);

  useFrame((st, dRaw) => {
    const s = sim.current;
    const d = Math.min(dRaw, DT_MAX);
    s.x += (LANE_X[s.lane] - s.x) * Math.min(1, d * KH.SERIT_CEKIM);
    const t = st.clock.elapsedTime;
    const running = s.running && s.grounded && s.jetT <= 0 && s.slideT <= 0;
    const bob = running ? Math.abs(Math.sin(t * 9)) * 0.09 : 0;
    g.current.position.set(s.x, s.y + bob, 0);
    /**
     * ⚠️ ŞERİT DEĞİŞİMİNİN AĞIRLIĞI ARTIK KARAKTERDE (kamera sabitlendi,
     * yukarıdaki kamera notuna bak). Üç kanal birlikte çalışıyor:
     *  · YATIŞ (roll): koşucu viraja yatar gibi eğilir — eskisinin ~2.5 katı.
     *    Kamera yatmıyor, KARAKTER yatıyor: ufuk düz kaldığı için göz
     *    yorulmuyor ama hareket okunuyor.
     *  · DÖNÜŞ (yaw): gövde gittiği yöne hafifçe döner; sırf yatmak
     *    "devriliyor" gibi duruyordu, dönüşle birlikte "kayıyor" oluyor.
     *  · ESNEME: yanal hız arttıkça gövde hareket yönünde hafifçe uzar
     *    (hacim korunur) — klasik hareket lekesi (motion smear) hilesi,
     *    hızın kendisini görünür kılar.
     * `kalan` = hedef şeride kalan mesafe; sıfıra yaklaşınca üçü de söner.
     */
    const kalan = LANE_X[s.lane] - s.x;
    const yanal = Math.max(-1, Math.min(1, kalan / LANE_GAP));
    g.current.rotation.z = yanal * -0.22;
    g.current.rotation.y = yanal * 0.30;
    const esne = Math.abs(yanal) * 0.16;
    g.current.scale.set(1 + esne, 1 - esne * 0.5, 1);
    g.current.rotation.x = s.jetT > 0 ? -0.25 : !s.grounded ? -0.12 : 0;
    // kayma: squash
    const squash = s.slideT > 0 ? 0.52 : 1;
    body.current.scale.y += (squash - body.current.scale.y) * Math.min(1, d * 14);
    // hayalet: yanıp sönme (SERT — "hasar aldım")
    g.current.visible = s.ghostT > 0 ? Math.floor(t * 12) % 2 === 0 : true;
    /**
     * ⚠️ GÜÇ BİTMEK ÜZERE: karakter nefes alır gibi yarı saydamlaşır.
     * Hayaletin sert yanıp sönmesinden AYRI bir işaret — biri hasarı, öteki
     * bitmek üzere olan gücü anlatır; ikisi aynı görünürse çocuk hangisi
     * olduğunu bilemez. Uyarı karakterin üstünde çünkü koşarken göz YOLDA:
     * köşedeki barı izlemek engel kaçırmak demek.
     */
    const hedefSaydam = nefesSaydamligi(s.jetT);
    if (Math.abs(hedefSaydam - saydam.current) > 0.004) {
      saydam.current = hedefSaydam;
      g.current.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | undefined;
        if (m && !Array.isArray(m)) m.opacity = hedefSaydam;
      });
    }
    // koşu animasyonu
    const swing = !s.grounded ? 0.55 : Math.sin(t * 12) * 0.8 * (running ? 1 : 0.1);
    legL.current.rotation.x = (!s.grounded ? -0.5 : swing) * salinim;
    legR.current.rotation.x = (!s.grounded ? 0.5 : -swing) * salinim;
    armL.current.rotation.x = -swing * 0.8;
    armR.current.rotation.x = swing * 0.8;
    jet.current.visible = s.jetT > 0;
    if (s.jetT > 0) {
      const f = 0.8 + Math.abs(Math.sin(t * 30)) * 0.5;
      flameL.current.scale.set(1, f, 1);
      flameR.current.scale.set(1, f * 0.9, 1);
    }
    shadow.current.position.x = s.x;
    const sh = Math.max(0.25, 1 - s.y / 4.5);
    shadow.current.scale.setScalar(sh);
    (shadow.current.material as THREE.MeshBasicMaterial).opacity = 0.22 * sh;
  });

  return (
    <>
      <group ref={g}>
        <group ref={body}>
          {/* Gövde: Mim'de sırtı zümrüt yelek, Elif'te krem üst (etek ve örtü aşağıda) */}
          <mesh position={[0, 1.0, 0]}>
            <capsuleGeometry args={[0.3, 0.5, 4, 12]} />
            <meshLambertMaterial color={kiz ? giysi?.ust ?? KIZ_RENK.gomlek : MIM_RENK.yelek} />
          </mesh>
          <mesh position={[0, 1.72, 0]}>
            <sphereGeometry args={[0.26, 14, 12]} />
            <meshLambertMaterial color={MIM_RENK.ten} />
          </mesh>
          {kiz ? (
            <>
              {/* 🧕 Başörtüsü: başı saran küre, yalnız yüz açık (önde, −Z) + omuzlara inen örtü */}
              <mesh position={[0, 1.74, 0.01]}>
                <sphereGeometry args={[0.29, 16, 12, Math.PI * 1.5 + 0.8, Math.PI * 2 - 1.6]} />
                <meshLambertMaterial color={ortuRengi} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[0, 1.42, 0]}>
                <cylinderGeometry args={[0.22, 0.43, 0.42, 16, 1, true]} />
                <meshLambertMaterial color={ortuRengi} side={THREE.DoubleSide} />
              </mesh>
              {tunik && (
                /* Dolama örtünün öne düşen ucu */
                <mesh position={[-0.13, 1.15, -0.33]} rotation-x={-0.08}>
                  <boxGeometry args={[0.18, 0.46, 0.1]} />
                  <meshLambertMaterial color={tunik.ortu} />
                </mesh>
              )}
              {tunik && salvar ? (
                /* Dizin altına inen tunik (altından bol şalvar görünür) */
                <mesh position={[0, 0.62, 0]}>
                  <cylinderGeometry args={[0.31, 0.46, 0.52, 18, 1, true]} />
                  <meshLambertMaterial color={tunik.ust} side={THREE.DoubleSide} />
                </mesh>
              ) : (
                /* Bol, bileğe inen çan etek (uzun tunikte tuniğin renginde) — bacaklar içinde kalır */
                <mesh position={[0, 0.49, 0]}>
                  <cylinderGeometry args={[0.31, 0.5, 0.74, 18, 1, true]} />
                  <meshLambertMaterial color={tunik?.ust ?? etek?.alt ?? KIZ_RENK.elbise} side={THREE.DoubleSide} />
                </mesh>
              )}
            </>
          ) : (
            <>
              {/* Mim: kahve saç (başın arka yarısı) + altın şeritli yeşil takke */}
              <mesh position={[0, 1.73, 0.01]}>
                <sphereGeometry args={[0.268, 14, 10, 0, Math.PI]} />
                <meshLambertMaterial color={MIM_RENK.sac} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[0, 1.93, 0]}>
                <cylinderGeometry args={[0.235, 0.25, 0.16, 18]} />
                <meshLambertMaterial color={MIM_RENK.takke} />
              </mesh>
              <mesh position={[0, 1.86, 0]}>
                <cylinderGeometry args={[0.258, 0.258, 0.05, 18]} />
                <meshLambertMaterial color={MIM_RENK.serit} />
              </mesh>
            </>
          )}
          {/* Sırt çantası (kameraya dönük) */}
          <mesh position={[0, 1.15, 0.28]}>
            <boxGeometry args={[0.4, 0.5, 0.22]} />
            <meshLambertMaterial color={MIM_RENK.serit} />
          </mesh>
          <group ref={armL} position={[-0.42, 1.32, 0]}>
            <mesh position={[0, -0.22, 0]}>
              <boxGeometry args={[0.15, 0.44, 0.15]} />
              <meshLambertMaterial color={kolRengi} />
            </mesh>
            <mesh position={[0, -0.48, 0]}>
              <boxGeometry args={[0.13, 0.09, 0.13]} />
              <meshLambertMaterial color={MIM_RENK.ten} />
            </mesh>
          </group>
          <group ref={armR} position={[0.42, 1.32, 0]}>
            <mesh position={[0, -0.22, 0]}>
              <boxGeometry args={[0.15, 0.44, 0.15]} />
              <meshLambertMaterial color={kolRengi} />
            </mesh>
            <mesh position={[0, -0.48, 0]}>
              <boxGeometry args={[0.13, 0.09, 0.13]} />
              <meshLambertMaterial color={MIM_RENK.ten} />
            </mesh>
          </group>
          {[legL, legR].map((ref, i) => (
            <group key={i} ref={ref} position={[i === 0 ? -0.15 : 0.15, 0.62, 0]}>
              <mesh position={[0, -0.26, 0]}>
                <boxGeometry args={salvar ? [0.27, 0.5, 0.28] : [kiz ? 0.14 : 0.17, 0.5, kiz ? 0.15 : 0.2]} />
                <meshLambertMaterial color={kiz ? giysi?.alt ?? KIZ_RENK.elbise : MIM_RENK.pantolon} />
              </mesh>
              <mesh position={[0, -0.54, -0.03]}>
                <boxGeometry args={[0.18, 0.08, 0.26]} />
                <meshLambertMaterial color="#5a3a24" />
              </mesh>
            </group>
          ))}
        </group>
        <group ref={jet} visible={false}>
          <mesh position={[-0.14, 1.1, 0.42]}>
            <cylinderGeometry args={[0.11, 0.11, 0.55, 10]} />
            <meshLambertMaterial color="#94a3b8" />
          </mesh>
          <mesh position={[0.14, 1.1, 0.42]}>
            <cylinderGeometry args={[0.11, 0.11, 0.55, 10]} />
            <meshLambertMaterial color="#94a3b8" />
          </mesh>
          <mesh ref={flameL} position={[-0.14, 0.68, 0.42]} rotation-x={Math.PI}>
            <coneGeometry args={[0.1, 0.4, 8]} />
            <meshBasicMaterial color="#fb923c" />
          </mesh>
          <mesh ref={flameR} position={[0.14, 0.68, 0.42]} rotation-x={Math.PI}>
            <coneGeometry args={[0.1, 0.4, 8]} />
            <meshBasicMaterial color="#fbbf24" />
          </mesh>
        </group>
      </group>
      <mesh ref={shadow} rotation-x={-Math.PI / 2} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.55, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.22} />
      </mesh>
    </>
  );
}

// ================= dünya varlıkları =================

const TRAIN_COLORS = ["#ef6a6a", "#5aa9f8", "#f8b34c", "#7dd3a8", "#c4a3f5"];

// Park treni — üstü koşulabilir; rampalıysa önden çıkılır.
function TrainEnt({ e }: { e: Ent }) {
  const len = e.len!;
  const color = e.color!;
  return (
    <group position={[LANE_X[e.lane!], 0, e.localZ]}>
      {/* gövde: ön yüz z=0, arkaya doğru uzanır */}
      <mesh position={[0, 0.9, -len / 2]}>
        <boxGeometry args={[TRAIN_W, 1.5, len]} />
        <meshLambertMaterial color={color} />
      </mesh>
      {/* üst koşu yüzeyi */}
      <mesh position={[0, TRAIN_TOP - 0.04, -len / 2]}>
        <boxGeometry args={[TRAIN_TOP_W, 0.1, len]} />
        <meshLambertMaterial color="#475569" />
      </mesh>
      {/* ön cam / yüz */}
      <mesh position={[0, 1.1, 0.02]}>
        <boxGeometry args={[TRAIN_GLASS_W, 0.7, 0.06]} />
        <meshLambertMaterial color="#dbeafe" />
      </mesh>
      {/* alt etek */}
      <mesh position={[0, 0.18, -len / 2]}>
        <boxGeometry args={[TRAIN_SKIRT_W, 0.36, len - 0.4]} />
        <meshLambertMaterial color="#334155" />
      </mesh>
      {/* rampa: öne eğimli sarı şeritli plaka */}
      {e.ramp && (
        <mesh position={[0, TRAIN_TOP / 2 - 0.05, RAMP_LEN / 2]} rotation-x={Math.atan2(TRAIN_TOP, RAMP_LEN)}>
          <boxGeometry args={[TRAIN_W, 0.12, Math.sqrt(RAMP_LEN * RAMP_LEN + TRAIN_TOP * TRAIN_TOP)]} />
          <meshLambertMaterial color="#fbbf24" />
        </mesh>
      )}
    </group>
  );
}

// Karşıdan gelen tren — farlı, hızlı, tehlikeli.
function OncomingEnt({ e, sim }: { e: Ent; sim: React.MutableRefObject<Sim> }) {
  const g = useRef<THREE.Group>(null!);
  const len = e.len!;
  useFrame((st, dRaw) => {
    const s = sim.current;
    const d = Math.min(dRaw, DT_MAX) * (s.running ? 1 : 0);
    e.extraZ = (e.extraZ ?? 0) + 9 * d;
    g.current.position.z = e.localZ + e.extraZ!;
    // far yanıp söner
    void st;
  });
  return (
    <group ref={g} position={[LANE_X[e.lane!], 0, e.localZ]}>
      <mesh position={[0, 0.9, -len / 2]}>
        <boxGeometry args={[TRAIN_W, 1.5, len]} />
        <meshLambertMaterial color="#64748b" />
      </mesh>
      <mesh position={[0, TRAIN_TOP - 0.04, -len / 2]}>
        <boxGeometry args={[TRAIN_TOP_W, 0.1, len]} />
        <meshLambertMaterial color="#1f2937" />
      </mesh>
      {/* parlak ön yüz + farlar */}
      <mesh position={[0, 1.05, 0.02]}>
        <boxGeometry args={[ONC_FRONT_W, 0.9, 0.08]} />
        <meshLambertMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[-ONC_LIGHT_X, 0.55, 0.08]}>
        <sphereGeometry args={[0.14, 10, 8]} />
        <meshBasicMaterial color="#fffbeb" />
      </mesh>
      <mesh position={[ONC_LIGHT_X, 0.55, 0.08]}>
        <sphereGeometry args={[0.14, 10, 8]} />
        <meshBasicMaterial color="#fffbeb" />
      </mesh>
    </group>
  );
}

// Alçak bariyer — üstünden zıplanır.
function LowBarrierEnt({ e }: { e: Ent }) {
  return (
    <group position={[LANE_X[e.lane!], 0, e.localZ]}>
      <mesh position={[-LOW_POLE_X, 0.42, 0]}>
        <boxGeometry args={[0.12, 0.85, 0.12]} />
        <meshLambertMaterial color="#6b7280" />
      </mesh>
      <mesh position={[LOW_POLE_X, 0.42, 0]}>
        <boxGeometry args={[0.12, 0.85, 0.12]} />
        <meshLambertMaterial color="#6b7280" />
      </mesh>
      <mesh position={[0, 0.62, 0]}>
        <boxGeometry args={[LOW_BAR_W, 0.34, 0.14]} />
        <meshLambertMaterial color="#ef4444" />
      </mesh>
      <mesh position={[0, 0.28, 0]}>
        <boxGeometry args={[LOW_BAR_W, 0.26, 0.14]} />
        <meshLambertMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

// Üst tabela — altından kayılır.
function OverheadEnt({ e }: { e: Ent }) {
  return (
    <group position={[LANE_X[e.lane!], 0, e.localZ]}>
      <mesh position={[-OH_POLE_X, 1.3, 0]}>
        <boxGeometry args={[0.14, 2.6, 0.14]} />
        <meshLambertMaterial color="#6b7280" />
      </mesh>
      <mesh position={[OH_POLE_X, 1.3, 0]}>
        <boxGeometry args={[0.14, 2.6, 0.14]} />
        <meshLambertMaterial color="#6b7280" />
      </mesh>
      <mesh position={[0, 1.85, 0]}>
        <boxGeometry args={[OH_SIGN_W, 1.4, 0.14]} />
        <meshLambertMaterial color="#f59e0b" />
      </mesh>
      <mesh position={[0, 1.85, 0.08]}>
        <boxGeometry args={[OH_PANEL_W, 1.1, 0.02]} />
        <meshLambertMaterial color="#fff7ed" />
      </mesh>
      {/* aşağı ok — "altından kay" ipucu */}
      <mesh position={[0, 1.85, 0.11]} rotation-z={Math.PI}>
        <coneGeometry args={[0.35, 0.7, 3]} />
        <meshBasicMaterial color="#f97316" />
      </mesh>
    </group>
  );
}

// Altın dizisi.
function CoinsEnt({ e }: { e: Ent }) {
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((st) => {
    const t = st.clock.elapsedTime;
    for (let i = 0; i < e.count!; i++) {
      const m = meshes.current[i];
      if (!m) continue;
      m.visible = !e.taken![i];
      m.rotation.y = t * 4;
    }
  });
  return (
    <group position={[LANE_X[e.lane!], e.y!, e.localZ]}>
      {Array.from({ length: e.count! }).map((_, i) => (
        <mesh key={i} ref={(el) => { meshes.current[i] = el; }} position={[0, 0, i * 1.7]} scale={[1, 1, 0.35]}>
          <sphereGeometry args={[0.34, 14, 10]} />
          <meshLambertMaterial color="#fbbf24" emissive="#b45309" emissiveIntensity={0.4} />
        </mesh>
      ))}
    </group>
  );
}

// Harf panosu dalgası — 3 şeritte büyük tabelalar.
function GateEnt({ e, hintLane, fontTick, yazili }: { e: Ent; hintLane: number; fontTick: number; yazili: boolean }) {
  // Panonun alt kenarı zemine/tren üstüne yakın durur — bir kapı gibi
  // içinden geçilir. Yükseklik oyuncu boyunu rahatça aşar.
  const boardY = (e.elevated ? TRAIN_TOP : 0) + BOARD_GAP + BOARD_H / 2;
  return (
    <group position={[0, 0, e.localZ]}>
      {e.items!.map((it, lane) => (
        <GateBoard
          key={lane}
          item={it}
          lane={lane}
          y={boardY}
          elevated={!!e.elevated}
          showHint={hintLane === lane && !e.resolution}
          resolution={e.resolution ?? null}
          fontTick={fontTick}
          yazili={yazili}
        />
      ))}
    </group>
  );
}

function GateBoard({ item, lane, y, elevated, showHint, resolution, fontTick, yazili }: {
  item: ContentItem;
  lane: number;
  y: number;
  elevated: boolean;
  showHint: boolean;
  resolution: null | { lane: number; correct: boolean };
  fontTick: number;
  yazili: boolean;
}) {
  // Yazılı modda panoda harfin ADI yazar; glif üstteki tabelada asılı durur.
  const tex = useMemo(
    () => (yazili ? boardTexture(okunurAd(item) ?? "?", true) : boardTexture(item.emoji || "?")),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [item.emoji, item.translit, yazili, fontTick],
  );
  const glow = useRef<THREE.Mesh>(null!);
  const board = useRef<THREE.Mesh>(null!);
  const anim = useRef(0);
  const resolvedHere = !!resolution && resolution.lane === lane;

  useFrame((st, d) => {
    if (glow.current) {
      const p = 1 + Math.sin(st.clock.elapsedTime * 5) * 0.06;
      glow.current.scale.setScalar(p);
    }
    if (resolvedHere && board.current) {
      anim.current = Math.min(1, anim.current + d * 2.5);
      const k = anim.current;
      board.current.position.y = y + k * 1.2;
      board.current.scale.setScalar(1 + k * 0.35);
      (board.current.material as THREE.MeshBasicMaterial).opacity = 1 - k;
    }
  });

  const postX = BOARD_W / 2 - 0.5;
  const postH = Math.max(0.2, y - BOARD_H / 2 - (elevated ? TRAIN_TOP : 0));
  const postBaseY = elevated ? TRAIN_TOP : 0;
  return (
    <group position={[LANE_X[lane], 0, 0]}>
      {/* direkler */}
      <mesh position={[-postX, postBaseY + postH / 2, -0.06]}>
        <cylinderGeometry args={[0.06, 0.06, postH, 8]} />
        <meshLambertMaterial color="#64748b" />
      </mesh>
      <mesh position={[postX, postBaseY + postH / 2, -0.06]}>
        <cylinderGeometry args={[0.06, 0.06, postH, 8]} />
        <meshLambertMaterial color="#64748b" />
      </mesh>
      {/* ipucu parlaması */}
      {showHint && (
        <mesh ref={glow} position={[0, y, -0.04]}>
          <planeGeometry args={[BOARD_W + 0.45, BOARD_H + 0.45]} />
          <meshBasicMaterial color="#facc15" transparent opacity={0.85} fog={false} />
        </mesh>
      )}
      {/* çözüm arka planı: doğru yeşil / yanlış kırmızı */}
      {resolvedHere && (
        <mesh position={[0, y, -0.03]}>
          <planeGeometry args={[BOARD_W + 0.35, BOARD_H + 0.35]} />
          <meshBasicMaterial color={resolution!.correct ? "#22c55e" : "#ef4444"} fog={false} />
        </mesh>
      )}
      {/* pano — sisten muaf: uzaktan da net okunur */}
      <mesh ref={board} position={[0, y, 0]}>
        <planeGeometry args={[BOARD_W, BOARD_H]} />
        <meshBasicMaterial map={tex} transparent depthWrite={false} fog={false} />
      </mesh>
    </group>
  );
}

/**
 * KAPI PROGRAMLARININ KALICI ÖRNEĞİ — kameranın ARKASINDA, hiç çizilmeyen bir pano
 * (ipucu parlaması ve çözüm zemini dahil). Ölçüldü (Kasım 2026, `tools/perf/baslangic3b.cjs
 * OYUN=subway PROG=1`): her kapı kendi malzemelerini kurup sökülürken siliyordu; son kapı
 * gidince program da SİLİNİYOR, sıradaki kapı (yeni soru) onu yarış ortasında senkron yeniden
 * derliyordu (~90 ms masaüstünde, yazılım GPU'sunda çok daha uzun). Bu örnek programları
 * canlı tutar; menüdeyken (Başla'dan önce) karelere bölünerek derlenir ve ısıtılır.
 * (İlk kapıdaki ~300 ms'lik yazılım-GPU karesi programdan değil kart tuvalinden: `boardTexture`.)
 * Oynanışa hiçbir etkisi yok: çarpışmasız, simülasyona bağlı değil.
 */
const ORNEK_KART = { id: "__kosu-ornek", emoji: "?" } as unknown as ContentItem;
function KapiOrnegi() {
  const kok = useRef<THREE.Group>(null!);
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let bitti = false;
    parcaParcaDerle(gl, [{ kok: kok.current, kamera: camera, sahne: scene, hedef: null }], () => bitti)
      .then(() => { if (!bitti) isitmaCizimi(gl, scene, () => gl.render(scene, camera)); });
    return () => { bitti = true; };
  }, [gl, scene, camera]);
  return (
    // Kamera z=8.6'da −Z'ye bakar: +40 tamamen arkasında kalır (kadraj elemesi çizmez).
    <group ref={kok} position={[0, 0, 40]}>
      <GateBoard item={ORNEK_KART} lane={1} y={BOARD_GAP + BOARD_H / 2} elevated={false} showHint
        resolution={{ lane: 1, correct: true }} fontTick={0} yazili={false} />
    </group>
  );
}

// ================= simülasyon (tek döngü) =================

interface DirectorProps {
  sim: React.MutableRefObject<Sim>;
  entsRef: React.MutableRefObject<Ent[]>;
  worldRef: React.MutableRefObject<THREE.Group | null>;
  gateActive: React.MutableRefObject<boolean>;
  /** Doğru cevabın konabileceği şeritler — bkz. `_kosuKoridor.ts`. */
  onSpawnGate: (guvenli: number[]) => void;
  onSpawnRow: (localZ: number) => void;
  onAirCoins: () => void;
  onGateCross: (id: number) => void;
  onStumble: () => void;
  onCoin: () => void;
  onDespawn: (ids: number[]) => void;
  onTimersEnd: () => void;
}

function Director({ sim, entsRef, worldRef, gateActive, onSpawnGate, onSpawnRow, onAirCoins, onGateCross, onStumble, onCoin, onDespawn, onTimersEnd }: DirectorProps) {
  const gateCool = useRef(1.0);
  const nextObsD = useRef(26);
  const jetCoin = useRef(0.4);
  /**
   * ⚠️ HIZ HİSSİ GÖRÜNTÜDEN GELİR, SAYIDAN DEĞİL. Oyun 13 → 40 birime
   * hızlanıyor ama kamera hep aynı açıyla bakıyordu; çocuk hızlandığını
   * ancak nesneler yanından geçerken anlıyordu. Yarış oyunlarının klasik
   * çözümü: hız arttıkça GÖRÜŞ AÇISINI (FOV) genişlet — ekranın kenarları
   * savrulur, beyin "hızlanıyorum" der. Çarpınca ters yönde kısa bir darbe
   * (içeri büzülme) vuruşun ağırlığını taşır.
   */
  const fovRef = useRef(KOSU_KAMERA.FOV_TABAN);
  const cleanupT = useRef(0.5);
  // ⚠️ PerspectiveCamera olarak daraltılıyor: R3F'in `camera` tipi ortografik
  // de olabiliyor, `fov` orada yok. Sahne perspektif kamerayla kuruluyor.
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;

  useFrame((st, dRaw) => {
    const s = sim.current;
    // 🎚️ Ayar paneli açıkken (yalnız yönetici / test araçları) dünya DURUR; kamera aşağıda yine yazılır
    // (kamera sürgüsü duran sahnede görünsün).
    s.running = s.akis && !ayarPaneliAcik();
    const d = Math.min(dRaw, DT_MAX);

    // kamera — şeritler genişlediği için biraz geride ve yukarıda durur
    // ⚠️ SARSINTI TRAVMANIN KARESİYLE (Eiserloh): doğrusal sönümde küçük
    // olaylar gözü tırmalıyor, kare alınca hafif olay görünmez, sert olay
    // patlıyor — ikisi tek sayıyla ayarlanıyor.
    const tr = s.shake > 0 ? Math.min(1, s.shake / 0.5) : 0;
    const trK = tr * tr * hareketKatsayisi();   // hareket azaltmada kısılır
    const shakeX = trK * 0.34 * Math.sin(st.clock.elapsedTime * 47);
    const shakeY = trK * 0.22 * Math.sin(st.clock.elapsedTime * 61 + 1.3);
    /**
     * ⚠️ **KAMERA ŞERİDİ TAKİP ETMEZ VE ASLA YATMAZ** (kullanıcı tespiti:
     * "sağa sola giderken kameranın oynaması gözü çok yoruyor").
     *
     * Bir dönem kamera oyuncunun x'ini %22 takip ediyor ve şerit değişiminde
     * hafifçe yatıyordu (`rotation.z`). İkisi de yanlıştı:
     *  · Göz, sahnedeki SABİT bir referansa tutunarak hareketi çözüyor.
     *    Kamera sürekli sağa-sola kayınca o referans kayboluyor ve gözün her
     *    şerit değişiminde yeniden odaklanması gerekiyor — yorgunluk buradan.
     *  · UFUK EĞİLMESİ (roll) en güçlü vestibüler çakışma eksenidir:
     *    araştırma, sensör çakışmasının simüle edilen hareketin
     *    KARMAŞIKLIĞIYLA arttığını, roll'ün eklenmesinin bulantıyı belirgin
     *    biçimde artırdığını söylüyor. Ufuk düz kalmalı.
     *
     * Şerit değişiminin ağırlığı artık KARAKTERİN kendi yatışı, esnemesi ve
     * "vuuş" sesiyle veriliyor (aşağıda, Player); hız hissi de görüş açısı +
     * hız çizgileriyle. Kamera yalnız ÇARPMADA sarsılıyor — o an gerçek bir
     * olay olduğu için beklenen bir hareket, kullanıcı da onu beğendi.
     */
    // Sayılar `KOSU_KAMERA`dan (🎚️; varsayılanlar eski satır içi 4.7 / 8.6 / 1.5 / -10).
    camera.position.set(shakeX, KOSU_KAMERA.Y + s.y * 0.3 + shakeY, KOSU_KAMERA.Z);
    camera.lookAt(0, KOSU_KAMERA.BAKIS_Y + s.y * 0.25, KOSU_KAMERA.BAKIS_Z);
    camera.rotation.z = 0;   // ufuk DÜZ — yatış yok
    // Hıza bağlı görüş açısı + çarpma darbesi.
    // ⚠️ DARBE AYRI BİR SAYAÇ DEĞİL, `s.shake`ten TÜRETİLİR: sarsıntı üç ayrı
    // yerden (tren, engel, yanlış kapı) tetikleniyor ve ikisi Scene'in
    // DIŞINDA. Tek kaynağa bağlamak hem senkron tutuyor hem "sarsılan her
    // olayda darbe de var" garantisi veriyor.
    const hizK = clamp01((s.speed - BASE_SPEED) / (SPEED_MAX_FOV - BASE_SPEED));
    // ⚠️ FOV oynaması baş dönmesinin bilinen tetikleyicisi (Xbox erişilebilirlik
    // kılavuzu FOV ayarını doğrudan sayıyor) — hareket azaltmada kısılır.
    const hK = hareketKatsayisi();
    const hedefFov = KOSU_KAMERA.FOV_TABAN + (KOSU_KAMERA.FOV_ARALIK * hizK - tr * 7) * hK;
    fovRef.current += (hedefFov - fovRef.current) * Math.min(1, d * 6);
    if (Math.abs(camera.fov - fovRef.current) > 0.01) {
      camera.fov = fovRef.current;
      camera.updateProjectionMatrix();
    }
    if (!s.running) return;

    // zamanlayıcılar
    if (s.shake > 0) s.shake = Math.max(0, s.shake - d);
    if (s.slideT > 0) s.slideT = Math.max(0, s.slideT - d);
    if (s.ghostT > 0) s.ghostT = Math.max(0, s.ghostT - d);
    if (s.slowT > 0) s.slowT = Math.max(0, s.slowT - d);
    if (s.x2T > 0) { s.x2T = Math.max(0, s.x2T - d); if (s.x2T === 0) onTimersEnd(); }
    if (s.magT > 0) { s.magT = Math.max(0, s.magT - d); if (s.magT === 0) onTimersEnd(); }
    if (s.jetT > 0) {
      s.jetT = Math.max(0, s.jetT - d);
      jetCoin.current -= d;
      if (jetCoin.current <= 0 && s.jetT > 1.8) { onAirCoins(); jetCoin.current = 0.9; }
      if (s.jetT === 0) { gateCool.current = Math.max(gateCool.current, 0.9); onTimersEnd(); }
    }

    // ilerleme (tökezlemede yavaşla)
    const slowK = s.slowT > 0 ? 0.5 + 0.5 * (1 - s.slowT / 1.2) : 1;
    s.D += s.speed * slowK * d;
    if (worldRef.current) worldRef.current.position.z = s.D;

    const ents = entsRef.current;
    const lane = nearestLane(s.x);

    // --- destek yüksekliği (tren üstü) + tren çarpışması ---
    let support = 0;
    let insideSolid = false;
    for (const e of ents) {
      if (e.kind !== "train" && e.kind !== "oncoming") continue;
      if (e.lane !== lane) continue;
      const wzF = s.D + e.localZ + (e.extraZ ?? 0);
      if (e.kind === "train" && e.ramp) {
        // rampa öne uzanır: [wzF, wzF+RAMP_LEN] eğim, [wzF-len, wzF] gövde
        if (wzF + RAMP_LEN < -0.9 || wzF - e.len! > 0.9) continue;
        support = Math.max(support, TRAIN_TOP * clamp01((wzF + RAMP_LEN) / RAMP_LEN));
        continue;
      }
      if (wzF < -0.9 || wzF - e.len! > 0.9) continue; // oyuncuyla çakışmıyor
      if (s.y >= TRAIN_TOP - 0.45) {
        // her iki tren tipinin de üstünde koşulabilir (hareketli tren altından akar)
        support = Math.max(support, TRAIN_TOP);
      } else {
        insideSolid = true;
      }
    }
    if (insideSolid && s.jetT <= 0) {
      if (s.ghostT <= 0) { onStumble(); s.ghostT = GHOST_TIME; s.slowT = 1.2; s.shake = 0.5; }
      else if (s.ghostT < 0.1) s.ghostT = 0.15; // hâlâ içindeyse hayaleti uzat
    }

    // --- dikey fizik ---
    if (s.jetT > 0) {
      s.y += (3.1 - s.y) * Math.min(1, d * 3.5);
      s.vy = 0;
      s.grounded = false;
    } else {
      const wasGrounded = s.grounded;
      if (wasGrounded && support > s.y && support - s.y < 0.6) {
        s.y = support; // rampada yürüyerek tırman
      }
      s.vy -= KH.YERCEKIMI * d;
      s.y += s.vy * d;
      if (s.y <= support) { s.y = support; s.vy = 0; s.grounded = true; }
      else s.grounded = false;
    }

    // --- bariyerler ---
    for (const e of ents) {
      if (e.kind !== "low" && e.kind !== "overhead") continue;
      if (e.lane !== lane || e.hit) continue;
      const wz = s.D + e.localZ;
      if (wz < -0.75 || wz > 0.75) continue;
      e.hit = true;
      if (s.jetT > 0 || s.ghostT > 0) continue;
      const fail = e.kind === "low" ? s.y < 0.75 : s.slideT <= 0 && s.y < 2.55;
      if (fail) { onStumble(); s.ghostT = GHOST_TIME; s.slowT = 1.2; s.shake = 0.5; }
    }

    // --- pano dalgası geçişi ---
    for (const e of ents) {
      if (e.kind !== "gate" || e.crossed) continue;
      const wz = s.D + e.localZ;
      if (wz >= -0.6) { e.crossed = true; onGateCross(e.id); }
    }

    // --- altınlar ---
    for (const e of ents) {
      if (e.kind !== "coins") continue;
      for (let i = 0; i < e.count!; i++) {
        if (e.taken![i]) continue;
        const wz = s.D + e.localZ + i * 1.7;
        const magnetHit = s.magT > 0 && Math.abs(wz) < 4;
        const normalHit = e.lane === lane && Math.abs(wz) < 0.9 && Math.abs(s.y + 0.9 - e.y!) < 1.3;
        if (magnetHit || normalHit) { e.taken![i] = true; onCoin(); }
      }
    }

    // --- pano dalgası zamanlaması ---
    if (!gateActive.current && s.jetT <= 0) {
      gateCool.current -= d;
      if (gateCool.current <= 0) {
        // (1) panonun ÖNÜ açık mı? (yerel -74..-52 bandı boş olmalı) — üç şık
        // da okunabilir ve girilebilir olsun.
        let blocked = false;
        for (const e of ents) {
          if (e.kind === "gate" || e.kind === "coins") continue;
          const wz = s.D + e.localZ + (e.extraZ ?? 0);
          const back = wz - (e.len ?? 0);
          if (back < -52 && wz > -74) { blocked = true; break; }
        }
        // (2) ⚠️ PANONUN ARKASI da hesaba katılır: doğru cevabı verebilmek
        // için çocuk o şeride GİRMEK zorunda, kapının hemen ardındaki tren de
        // o yüzden kaçınılmaz olur (kullanıcı bildirdi: "tam o şıktan tren
        // çıktı"). Yönetmen hangi şeritlerin sonuna kadar temiz olduğunu
        // ölçer; hiçbiri değilse kapı beklesin, panonun arkası boşalsın.
        const guvenli = blocked ? [] : guvenliSeritler(ents, s.D, GATE_Z, s.speed);
        if (guvenli.length) {
          gateActive.current = true;
          gateCool.current = 1.6;
          onSpawnGate(guvenli);
        } else {
          gateCool.current = 0.35;
        }
      }
    }

    // --- engel sıraları ---
    if (s.D >= nextObsD.current) {
      // pano yakınında engel yok (yerel −100..−60 bandında pano varsa bekle)
      let nearGate = false;
      for (const e of ents) {
        if (e.kind !== "gate") continue;
        const wz = s.D + e.localZ;
        if (wz > -100 && wz < -58) { nearGate = true; break; }
      }
      if (!nearGate) {
        onSpawnRow(OBST_Z - s.D);
        const gap = Math.max(13, 19 - s.D * 0.004);
        nextObsD.current = s.D + gap + Math.random() * 6;
      } else {
        nextObsD.current = s.D + 4;
      }
    }

    // --- temizlik ---
    cleanupT.current -= d;
    if (cleanupT.current <= 0) {
      cleanupT.current = 0.5;
      const dead: number[] = [];
      for (const e of ents) {
        const wz = s.D + e.localZ + (e.extraZ ?? 0);
        const tail = e.kind === "coins" ? -(e.count! * 1.7) : (e.len ?? 0);
        if (wz - tail > DESPAWN_Z) dead.push(e.id);
      }
      if (dead.length) onDespawn(dead);
    }
  });
  return null;
}

// ================= oyun sayfası =================

const SubwayGame = () => {
  // Tam ekran düğmesi başlıkta (kullanıcı, 21 Aralık 2026: her oyunda isteyen tam ekran oynasın). Çıkınca kapanır.
  useTamEkranYasami();
  const [mode] = useGameMode();
  const isSuper = mode === "super";

  const sim = useRef<Sim>({
    running: false, akis: false, speed: KH.BASE_SPEED, D: 0, lane: 1, x: 0, y: 0, vy: 0,
    grounded: true, slideT: 0, ghostT: 0, slowT: 0, jetT: 0, x2T: 0, magT: 0, shake: 0,
  });
  const worldRef = useRef<THREE.Group | null>(null);
  const gateActive = useRef(false);
  /**
   * DOĞRU CEVABIN ŞERİDİ — engel serpilirken korunan şerit. İki hâli var:
   *   `localZ: null` → kapı HENÜZ DOĞMADI, şerit ÖNDEN REZERVE edildi.
   *   `localZ: sayı` → kapı doğdu, koruma artık onun koridoruyla sınırlı.
   *
   * ⚠️ REZERVE ŞART. Yalnız kapı doğarken denetim yapsaydık, üç şeridi birden
   * dolduran dizilişlerde kapı sürekli beklerdi: ölçüldü (kosuKapi.mts, Zor)
   * kapı/dk 4.7 → 2.8, yani çocuk dakikada ÜÇTE BİR daha az soru görüyordu —
   * adaletin bedelini öğrenme ödemiş olurdu. Şerit önceden ayrılınca kapı
   * beklemiyor; engeller öteki şeritlere KAYDIĞI için (atlanmıyor) oyun da
   * kolaylaşmıyor (7.1 engel/100 birim aynı) ve kapı/dk 5.3'e çıkıyor.
   *
   * ⚠️ Rezerve YALNIZ TRENDEN korur; bariyerler korunan şeride de girer.
   * Hepsini kapatsaydık o şerit boş bir otoban olur, çocuk soruyu dinlemeden
   * "açık şeride gir" diye oynardı (bkz. `acikSeritler`).
   *
   * ⚠️ `entsRef` render sonrası güncellendiği için (bir kare gecikme) kapıyı
   * listeden aramak yetmez: kapının doğduğu karede serpilen engel korumasız
   * kalırdı. Bu ref `spawnGate` içinde EŞ ZAMANLI yazılır.
   */
  const kapiKoruma = useRef<{ lane: number; localZ: number | null } | null>(
    { lane: Math.floor(Math.random() * 3), localZ: null },
  );
  /** Sıradaki kapı için rastgele bir şerit ayır (kapı kapanır kapanmaz). */
  const rezerveEt = useCallback(() => {
    kapiKoruma.current = { lane: Math.floor(Math.random() * 3), localZ: null };
  }, []);
  // ⚠️ Şimşek plakası oyun alanının ÜSTÜNE değil, BAŞLIK şeridine konur —
  // kullanıcı şartı: "yolu kapatmasın, görsün". Kapı panolarında yazılı ad,
  // glif ise yol ŞERİDİNİN ÜSTÜNDEKİ tabelada durur.
  const ask = useAskLayer({ flashBoy: "min(3.8rem, 15vw)", sesliDestek: false });
  const askRef = useRef(ask); askRef.current = ask;
  const entsRef = useRef<Ent[]>([]);
  const laneEnd = useRef<[number, number, number]>([99, 99, 99]); // şerit başına son trenin arka ucu (yerel z)
  const streakRef = useRef(0);

  const [ents, setEnts] = useState<Ent[]>([]);
  const [score, setScore] = useState(0);
  // Hız artışı SKORA değil DOĞRU SAYISINA bağlı — skor seri bonusu ve 2X ile
  // şişiyor, aynı beceriye sahip iki çocuk farklı hızlara çıkıyordu.
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const zorluk = useRef(zorlukAyari());
  const [lives, setLives] = useState(() => carpmaHakki(getAge(), zorluk.current.can));
  const [paused, setPaused] = useState(true);
  const [started, setStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const rapor = useOyunSonu("subway", gameOver, score, { birim: "puan" });
  const gorevler = useGorevler();
  // ⚠️ MESAFE OYUN BİTİNCE İŞLENİR, her karede değil: `gorevIlerlet`
  // localStorage'a yazıyor; saniyede 60 kez yazmak telefonu kilitler.
  const mesafeYazildi = useRef(false);
  useEffect(() => {
    if (!gameOver) { mesafeYazildi.current = false; return; }
    if (mesafeYazildi.current) return;
    mesafeYazildi.current = true;
    const m = Math.round(sim.current.D);
    if (m > 0 && gorevIlerlet("mesafe", m).length > 0) sfx("seri");
  }, [gameOver]);
  // Oyun bitince (öldü) bekleyen telafi açılır — oyunun ortasında asla.
  useRemedyOnGameOver(gameOver);
  const [question, setQuestion] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ text: string; tone: "good" | "bad" | "power"; kart?: ContentItem } | null>(null);
  const [pu, setPu] = useState<{ jet: number; x2: number; mag: number }>({ jet: 0, x2: 0, mag: 0 });
  /** Hız çizgisi katmanı — şeffaflığı doğrudan DOM'a yazılır (bkz. aralık). */
  const hizRef = useRef<HTMLDivElement>(null);
  const [fontTick, setFontTick] = useState(0);
  const [flash, setFlash] = useState(false); // normal modda doğru cevapta ışık
  const bannerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { entsRef.current = ents; }, [ents]);
  useEffect(() => { streakRef.current = streak; }, [streak]);
  useEffect(() => {
    sim.current.akis = !paused && !gameOver;
    sim.current.running = sim.current.akis && !ayarPaneliAcik();
  }, [paused, gameOver]);
  // HIZ RAMPASI — kullanıcı şartı: "doğru yaptıkça hemen çok hızlanmasın".
  // Eskiden `BASE + score * 0.05` idi: doğru cevap 10-20 puan (2X ile 40)
  // getirdiği için çocuk 6-11 doğruda tavan hıza çıkıyordu, oyun bir anda
  // kontrol edilemez hâle geliyordu. Artık ölçüt DOĞRU SAYISI ve rampa
  // SPEED_FULL doğruya yayılıyor; ilk cevaplarda artış çok yumuşak
  // (hızlanma hissi t² ile geliyor), tavan ancak uzun bir seansta görülüyor.
  //
  // ⚠️ ZORLUK BANDI RAMPANIN ÜSTÜNE BİNER, onun YERİNE geçmez: buradaki t²
  // eğrisi kullanıcı şartıydı ("hemen çok hızlanmasın"), zorluk yalnız bandın
  // iki ucunu (başlangıç ve tavan) ve tavana varış mesafesini kaydırır.
  // Formül `kosuHizi`te (`_kosuAyar.ts`; değişmedi). 🎚️ Hız sürgüsü kımıldayınca da yeniden hesaplanır.
  const dogruRef = useRef(0);
  const hizUygula = useCallback(() => {
    sim.current.speed = kosuHizi(KH, zorluk.current, dogruRef.current);
  }, []);
  useEffect(() => { dogruRef.current = correctCount; hizUygula(); }, [correctCount, hizUygula]);
  useEffect(() => ayarDinle(hizUygula), [hizUygula]);

  // Kart fontu geç yüklendiyse pano dokularını tazele
  useEffect(() => {
    let alive = true;
    try {
      kartFontunuYukle().then(() => {
        if (alive) { texCache.clear(); setFontTick((t) => t + 1); }
      });
    } catch { /* ignore */ }
    return () => { alive = false; };
  }, []);

  // Güç göstergesi — düşük frekans HUD güncellemesi
  useEffect(() => {
    /**
     * ⚠️ HIZIN SESİ DE OLMALI. Koşu türünün ses kimliği sürekli RÜZGÂR
     * katmanıdır; bizde bütün sesler "olay oldu → çıt" biçimindeydi, yani
     * hızlanmak KULAKTA hiç duyulmuyordu. Kenar hız çizgileriyle AYNI
     * sayıdan besleniyor — göz ve kulak aynı şeyi söylüyor.
     * ⚠️ TEMBEL KURULUR: sayfa açılır açılmaz gürültü kaynağı çalıştırmak
     * hem gereksiz hem de kullanıcı hareketi öncesi bağlamı uyandırıyor.
     */
    let ruzgar: SurekliSes | null = null;
    const id = setInterval(() => {
      const s = sim.current;
      setPu((prev) => {
        if (prev.jet === s.jetT && prev.x2 === s.x2T && prev.mag === s.magT) return prev;
        return { jet: s.jetT, x2: s.x2T, mag: s.magT };
      });
      /**
       * ⚠️ HIZ ÇİZGİLERİ REACT DURUMU DEĞİL: şeffaflık doğrudan DOM'a
       * yazılıyor. Hız her karede değişiyor; state'e bağlamak saniyede
       * 60 render demek olurdu. 200 ms çözünürlük yeterli — hız zaten
       * yavaş değişen bir büyüklük (rampa doğru cevaba bağlı).
       */
      const k = Math.max(0, Math.min(1, (s.speed - BASE_SPEED) / (SPEED_MAX_FOV - BASE_SPEED)));
      const el = hizRef.current;
      if (el) el.style.opacity = String(s.running ? k * 0.5 * hareketKatsayisi() : 0);
      if (s.running && !ruzgar) {
        ruzgar = gurultuDongusu({ tip: "lowpass", bas: 320, tepe: 1500, q: 1.3, gain: 0.05 });
      }
      // ⚠️ TABAN SEVİYE VAR (0.2): koşucu taban hızda da hareket hâlinde,
      // sıfırdan başlayan rüzgâr oyunun ilk yarısını sessiz bırakıyordu.
      ruzgar?.ayarla(s.running ? 0.2 + 0.8 * k : 0);
    }, 200);
    return () => { clearInterval(id); ruzgar?.dur(); };
  }, []);

  // `kart`: yanlış kapıda doğru cevabın YÜZÜ. Bu oyunda yazılı şık yoktur; "Doğrusu: Dog" yazısı okuyamayan çocuğa
  // bir şey söylemiyordu (kapı klibi, 14 Kasım 2026). Kural `oyun-3b.md`.
  const showBanner = useCallback((text: string, tone: "good" | "bad" | "power", ms = 1600, kart?: ContentItem) => {
    if (bannerTimer.current) clearTimeout(bannerTimer.current);
    setBanner({ text, tone, kart });
    bannerTimer.current = setTimeout(() => setBanner(null), ms);
  }, []);

  // --- spawn yardımcıları ---

  const addEnts = useCallback((items: Ent[]) => {
    setEnts((prev) => [...prev, ...items]);
  }, []);

  const spawnGate = useCallback((guvenli: number[]) => {
    const pool = gamePool();
    if (pool.length < 3) { gateActive.current = false; rezerveEt(); return; }
    // "Öğret" modu: kapılar İKİŞERLİ — önce ÖĞRETME kapısı (üç panoda da aynı
    // harf, geçerken adını söyler), hemen ardından AYNI harfin sınama kapısı.
    const target = pickNextGameItem(pool) || pool[0];
    const a = askRef.current;
    // Yazılı modda çeldirici ADA göre seçilir ve aynı adı taşıyan elenir
    // (ثَ ile سَ ikisi de "se" — ikisi birden panoda olursa iki doğru cevap).
    // ⚠️ Karar HEDEFE göre (`yaziliSoru`): yazılı modda adı olmayan kart
    // (sayı, harf) klasik soruya düşer — önceki sorunun modu burada okunmaz.
    const wrongs = a.yaziliSoru(target)
      ? a.ayriAdlar(a.celdiriciler(pool, target, 2), 2)
      : pickWrongs(pool, target, 2, { distinctEmoji: true });
    if (wrongs.length < 2) { gateActive.current = false; rezerveEt(); return; }
    const items = shuffle([target, ...wrongs]);
    const s = sim.current;
    // ⚠️ DOĞRU CEVAP RASTGELE ŞERİDE DEĞİL, GÜVENLİ ŞERİDE DURUR. Yönetmen
    // kapıdan sonrası da temiz olan şeritleri ölçüp veriyor; hedef onlardan
    // birine TAŞINIR (yanlışla yer değiştirir), sıra yine karışık kalır.
    // Doğru cevap = açık yol; engel yalnız yanlış şeritlerde olabilir ve
    // çocuk oraya mecbur değil, kendi gidiyor.
    const secim = guvenli.length ? guvenli : [0, 1, 2];
    const acik = acikSeritler(entsRef.current, s.D, GATE_Z, s.speed);
    const targetLane = hedefSeritSec(secim, acik, kapiKoruma.current?.lane ?? null);
    const suanki = items.findIndex((i) => i.id === target.id);
    [items[suanki], items[targetLane]] = [items[targetLane], items[suanki]];
    const localZ = GATE_Z - s.D;
    const noOncoming = !entsRef.current.some((e) => e.kind === "oncoming");
    const lanesOk = [0, 1, 2].every((l) => localZ + 13 <= laneEnd.current[l] - 10);
    const elevated = score >= 30 && noOncoming && lanesOk && Math.random() < 0.25;
    const batch: Ent[] = [];
    if (elevated) {
      // 3 şeritte rampalı trenler — pano tren üstü hizasında
      for (let l = 0; l < 3; l++) {
        const tz = localZ + 13;
        batch.push({ id: UID++, kind: "train", lane: l, localZ: tz, len: 17, ramp: true, color: TRAIN_COLORS[l % TRAIN_COLORS.length] });
        laneEnd.current[l] = Math.min(laneEnd.current[l], tz - 17);
      }
      // orta şeride tren üstü altınları
      batch.push({ id: UID++, kind: "coins", lane: 1, localZ: localZ + 4, count: 4, y: TRAIN_TOP + 0.7, taken: [false, false, false, false] });
    } else {
      // pano arkasına yer altını — trenle çakışmayan bir şeride
      const freeLanes = [0, 1, 2].filter((l) => localZ - 18 <= laneEnd.current[l] - 11);
      if (freeLanes.length) {
        const l = freeLanes[Math.floor(Math.random() * freeLanes.length)];
        batch.push({ id: UID++, kind: "coins", lane: l, localZ: localZ - 18, count: 4, y: 0.7, taken: [false, false, false, false] });
      }
    }
    batch.push({ id: UID++, kind: "gate", localZ, target, items, targetLane, elevated, crossed: false, resolution: null });
    kapiKoruma.current = { lane: targetLane, localZ };   // koruma artık koridorla sınırlı
    addEnts(batch);
    setQuestion(target.translit || target.label);
    void askRef.current.sor(target);
  }, [score, addEnts, rezerveEt]);

  const spawnRow = useCallback((localZ: number) => {
    const batch: Ent[] = [];
    const usedLanes = new Set<number>();
    // Şerit müsait mi: önceki trenin arkasından en az `gap` birim geride
    const laneClear = (l: number, gap = 4) => localZ <= laneEnd.current[l] - gap;
    const oncomingLanes = new Set(
      entsRef.current.filter((e) => e.kind === "oncoming").map((e) => e.lane!),
    );
    // ⚠️ AÇIK KAPININ DOĞRU ŞERİDİ KORUNUR. Kapı kurulurken o şerit sonuna
    // kadar temizdi; sonradan oraya engel serpersek aynı haksızlık geri gelir
    // (çocuk doğru cevaba girip trene çarpar), yalnız sırası değişmiş olur.
    const koruma = kapiKoruma.current;
    const rowWz = sim.current.D + localZ;
    const korunuyor = (l: number, len: number, tip: "sert" | "yumusak") => {
      if (!koruma || l !== koruma.lane) return false;
      // rezerve (kapı doğmadı): yalnız TRENDEN koru — bariyer girebilir
      if (koruma.localZ === null) return tip === "sert";
      return korunanKoridorda(sim.current.D + koruma.localZ, rowWz, len, tip, sim.current.speed);
    };
    // ⚠️ KORUNAN ŞERİT ATLANMAZ, ELENİR. `continue` deseydik o sırada bir
    // engel eksik doğardı ve oyun kendiliğinden kolaylaşırdı; şeridi listeden
    // çıkarınca engel yine doğar, yalnız başka şeride kayar. Ölçüm bunu
    // doğruluyor: engel yoğunluğu 7.1/100 birim, düzeltmeden önceki 7.3 ile
    // aynı (`tools/perf/kosuKapi.mts`). Uzunluk olarak en uzun treni (12)
    // veriyoruz — koridor denetimi kötümser tarafta kalsın.
    const serbestSeritler = [0, 1, 2].filter((l) => !korunuyor(l, 12, "sert"));
    const lanes = shuffle(serbestSeritler.length ? serbestSeritler : [0, 1, 2]);
    const kind = Math.random();

    if (kind < 0.34) {
      // 1-2 park treni (bazısı rampalı, üstünde altın).
      // Aynı şeritte iki tren arası en az 14 birim — dar boşluk tuzağı olmasın.
      const n = Math.random() < 0.45 ? 2 : 1;
      for (let i = 0; i < n && i < 2; i++) {
        const l = lanes[i];
        const len = 8 + Math.floor(Math.random() * 5);
        if (!laneClear(l, 14) || oncomingLanes.has(l)) continue;
        const ramp = Math.random() < 0.35;
        batch.push({ id: UID++, kind: "train", lane: l, localZ, len, ramp, color: TRAIN_COLORS[Math.floor(Math.random() * TRAIN_COLORS.length)] });
        laneEnd.current[l] = Math.min(laneEnd.current[l], localZ - len);
        usedLanes.add(l);
        if (ramp) {
          const c = Math.min(4, Math.floor((len - 3) / 1.7));
          batch.push({ id: UID++, kind: "coins", lane: l, localZ: localZ - len + 2, count: c, y: TRAIN_TOP + 0.7, taken: Array.from({ length: c }, () => false) });
        }
      }
    } else if (kind < 0.48 && oncomingLanes.size === 0 && koruma?.localZ == null && score >= 10) {
      // Karşıdan gelen tren (aynı anda en fazla 1). İleri doğru tüm sahayı
      // kat edeceği için şeridinde HİÇ park treni olmamalı — yoksa içinden
      // geçip üstteki oyuncuya haksız çarpar.
      // ⚠️ EKRANDA KAPI VARKEN HİÇ DOĞMAZ: dünyadan 9 birim/sn hızlı gittiği
      // için hangi şeritte doğarsa doğsun kapının koridorunu süpürür; "şu an
      // başka şeritte" demek bir işe yaramaz (bkz. `karsiTrenSupuruyor`).
      // Kapı henüz doğmadıysa serbest — o zaman da kapı, karşı tren geçene
      // kadar bekler, ikisi sırayla gelir.
      const l = lanes.find((cand) =>
        laneClear(cand, 5) &&
        !entsRef.current.some((e) => e.kind === "train" && e.lane === cand),
      );
      if (l !== undefined) {
        batch.push({ id: UID++, kind: "oncoming", lane: l, localZ: localZ - 14, len: 9, extraZ: 0 });
        usedLanes.add(l);
      }
    } else if (kind < 0.74) {
      // alçak bariyer (zıpla) — 1-2 şerit. Bariyer şerit değiştirmeyi
      // GEREKTİRMEDİĞİ için korunan şeride de girebilir; yalnız doğmuş
      // kapının koridoru (kısa yumuşak pay) dışarıda tutulur.
      const n = Math.random() < 0.4 ? 2 : 1;
      const bar = shuffle([0, 1, 2]).filter((l) => !korunuyor(l, 0, "yumusak"));
      for (let i = 0; i < n && i < bar.length; i++) {
        const l = bar[i];
        if (!laneClear(l)) continue;
        batch.push({ id: UID++, kind: "low", lane: l, localZ });
        usedLanes.add(l);
      }
    } else {
      // üst tabela (kay) — 1-2 şerit (bariyerle aynı gerekçe)
      const n = Math.random() < 0.4 ? 2 : 1;
      const bar = shuffle([0, 1, 2]).filter((l) => !korunuyor(l, 0, "yumusak"));
      for (let i = 0; i < n && i < bar.length; i++) {
        const l = bar[i];
        if (!laneClear(l)) continue;
        batch.push({ id: UID++, kind: "overhead", lane: l, localZ });
        usedLanes.add(l);
      }
    }
    // boş bir şeride altın dizisi (dizi +z yönüne uzanır — önceki trene taşmasın)
    if (Math.random() < 0.55) {
      const free = [0, 1, 2].filter((l) => !usedLanes.has(l) && !oncomingLanes.has(l) && laneClear(l, 11));
      if (free.length) {
        const l = free[Math.floor(Math.random() * free.length)];
        batch.push({ id: UID++, kind: "coins", lane: l, localZ, count: 5, y: 0.7, taken: Array.from({ length: 5 }, () => false) });
      }
    }
    if (batch.length) addEnts(batch);
  }, [score, addEnts]);

  const spawnAirCoins = useCallback(() => {
    const s = sim.current;
    addEnts([{ id: UID++, kind: "coins", lane: Math.floor(Math.random() * 3), localZ: -34 - s.D, count: 4, y: 3.1, taken: [false, false, false, false] }]);
  }, [addEnts]);

  // --- olaylar ---

  const gateCross = useCallback((gateId: number) => {
    const gate = entsRef.current.find((e) => e.id === gateId);
    if (!gate || gate.resolution) return;
    const s = sim.current;
    if (s.jetT > 0) { gateActive.current = false; rezerveEt(); return; } // uçarken pas
    const lane = nearestLane(s.x);
    const correct = lane === gate.targetLane;
    recordLetterMastery(gate.target!.id, correct);
    recordGameAnswer(gate.target!, correct, {
      chosenId: gate.items?.[lane]?.id,
      shownIds: gate.items?.map((i) => i.id),
    });
    setEnts((prev) => prev.map((e) => (e.id === gateId ? { ...e, resolution: { lane, correct } } : e)));
    gateActive.current = false;
    rezerveEt();   // sıradaki kapının şeridini hemen ayır (bkz. kapiKoruma)

    if (correct) {
      playFeedback(true);
      void askRef.current.cevapSesi(gate.target!, true);
      if (!isSuper) { setFlash(true); setTimeout(() => setFlash(false), 450); } // normal modda ışık
      if (gorevIlerlet("dogru", 1).length > 0) { sfx("seri"); titre("basari"); }
      setStreak((st) => {
        const n = st + 1;
        // Her 5 doğruda ayrı bir "seri" sesi — ilerleme duyulur olsun.
        if (n % 5 === 0) { sfx("seri"); titre("basari"); }
        return n;
      });
      setCorrectCount((c) => c + 1);
      setScore((sc) => sc + (10 + Math.min(streakRef.current, 5) * 2) * (s.x2T > 0 ? 2 : 1));
      if (s.jetT <= 0 && s.x2T <= 0 && s.magT <= 0) {
        const r = Math.random();
        if (r < 0.15) { s.jetT = JET_TIME; sfx("guc"); titre("basari"); showBanner(K("jetpack"), "power", 1800); }
        else if (r < 0.28) { s.x2T = X2_TIME; sfx("guc"); titre("basari"); showBanner(K("puan2x"), "power"); }
        else if (r < 0.42) { s.magT = MAG_TIME; sfx("guc"); titre("basari"); showBanner(K("miknatis"), "power"); }
      }
    } else {
      playFeedback(false);
      titre("hata");
      setStreak(0);
      // Puan GERİ GİTMEZ (yanlış cevap ceza getirmez): eskiden burada 5 puan siliniyordu.
      s.shake = 0.5;   // sarsıntı + görüş açısı darbesi (Scene türetiyor)
      // Yanlış cevaplanan harf, moddan bağımsız olarak tekrar sorulsun.
      enqueueRetryItem(gate.target!);
      showBanner("", "bad", 1900, gate.target!);
      // ⚠️ Yanlış cevap CAN GÖTÜRMEZ (kullanıcı kararı): bilgi hatası cezalandırılmaz, karakter yalnız yavaşlar.
      // Can yalnız engele çarpınca gider (`stumble`, `carpmaHakki`).
      s.slowT = 1.2;
    }
  }, [showBanner, isSuper, rezerveEt]);

  const stumble = useCallback(() => {
    sfx("carp");
    playFeedback(false);
    coinSeri.current = 0;      // çarpınca para serisi de sıfırlanır
    setStreak(0);
    setLives((l) => {
      const nl = l - 1;
      if (nl <= 0) setGameOver(true);
      return nl;
    });
  }, []);

  // ⚠️ PARA TOPLARKEN SES ÇIKMIYORDU (kullanıcı tespiti). Üstelik seri
  // arttıkça TİZLEŞİR: aynı "çıt"ı 40 kez duymak tekdüze, yükselen perde
  // "biriktiriyorum" hissi verir. Sayaç 1.2 sn dokunulmazsa sıfırlanır —
  // ayrı ayrı toplanan paralar tek bir seri sayılmasın.
  const coinSeri = useRef(0);
  const coinSonZaman = useRef(0);
  const onCoin = useCallback(() => {
    const t = performance.now();
    coinSeri.current = t - coinSonZaman.current < 1200 ? coinSeri.current + 1 : 0;
    coinSonZaman.current = t;
    sfx("topla", { seri: coinSeri.current });
    if (gorevIlerlet("altin", 1).length > 0) { sfx("seri"); titre("basari"); }
    setScore((sc) => sc + 2 * (sim.current.x2T > 0 ? 2 : 1));
  }, []);

  const despawn = useCallback((ids: number[]) => {
    const set = new Set(ids);
    setEnts((prev) => prev.filter((e) => !set.has(e.id)));
  }, []);

  const onTimersEnd = useCallback(() => {
    const s = sim.current;
    setPu({ jet: s.jetT, x2: s.x2T, mag: s.magT });
  }, []);

  // --- kontroller ---

  /**
   * ⚠️ HAREKETLERİN SESİ YOKTU: şerit değiştirmek, zıplamak ve kaymak —
   * oyunun ÜÇ temel eylemi — hiçbir geri bildirim vermiyordu. Kamera artık
   * yana oynamadığı için bu boşluk daha da görünür oldu; hareketin ağırlığı
   * kısmen KULAKTAN gelmeli. Üçü de tek atımlık, kısa ton (müzik değil).
   * ⚠️ Şerit değişimi TİTREŞMEZ (`titresim: false`): saniyede birkaç kez
   * yapılan bir hareket; her seferinde titremek rahatsız edici ve pil yakıcı
   * (juice.ts'teki "sık yapılan hareket titremez" kuralı).
   */
  const move = useCallback((dir: -1 | 1) => {
    const s = sim.current;
    if (!s.running) return;
    const yeni = Math.max(0, Math.min(2, s.lane + dir));
    if (yeni !== s.lane) sfx("kaydir", { titresim: false });
    s.lane = yeni;
  }, []);
  const jump = useCallback(() => {
    const s = sim.current;
    if (!s.running || s.jetT > 0) return;
    if (s.grounded) { s.vy = KH.JUMP_V; s.grounded = false; s.slideT = 0; sfx("zipla"); }
  }, []);
  const slide = useCallback(() => {
    const s = sim.current;
    if (!s.running || s.jetT > 0) return;
    if (s.grounded) { s.slideT = SLIDE_TIME; sfx("kaydir", { titresim: false }); }
  }, []);
  const replay = useCallback(() => {
    const gate = entsRef.current.find((e) => e.kind === "gate" && !e.resolution);
    askRef.current.tekrar(gate?.target ?? null);
  }, []);
  const start = useCallback(() => {
    if (gameOver) return;
    setStarted(true);
    setPaused(false);
  }, [gameOver]);

  const reset = useCallback(() => {
    zorluk.current = zorlukAyari();
    setEnts([]); setScore(0); setStreak(0); setLives(carpmaHakki(getAge(), zorluk.current.can)); setCorrectCount(0);
    setGameOver(false); setPaused(true); setStarted(false);
    setQuestion(null); setBanner(null); setPu({ jet: 0, x2: 0, mag: 0 });
    gateActive.current = false;
    rezerveEt();
    laneEnd.current = [99, 99, 99];
    sim.current = {
      running: false, akis: false, speed: KH.BASE_SPEED, D: 0, lane: 1, x: 0, y: 0, vy: 0,
      grounded: true, slideT: 0, ghostT: 0, slowT: 0, jetT: 0, x2T: 0, magT: 0, shake: 0,
    };
    if (worldRef.current) worldRef.current.position.z = 0;
  }, [rezerveEt]);

  // klavye
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      // 🎚️ Ayar paneli açıkken tuş oyuna gitmez (odaktaki sürgüde ok tuşu şerit değiştirmesin).
      if (ayarPaneliAcik()) return;
      if (e.code === "ArrowLeft" || e.code === "KeyA") { e.preventDefault(); move(-1); }
      else if (e.code === "ArrowRight" || e.code === "KeyD") { e.preventDefault(); move(1); }
      else if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") {
        e.preventDefault();
        if (paused && !gameOver) start(); else jump();
      }
      else if (e.code === "ArrowDown" || e.code === "KeyS") { e.preventDefault(); slide(); }
      else if (e.code === "KeyR") { e.preventDefault(); replay(); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [move, jump, slide, replay, start, paused, gameOver]);

  // dokunma: 4 yönlü kaydırma + kenar dokunuşu
  const ptr = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    // 🎚️ Panel açıkken dokunuş oyuna gitmez (başlatma, şerit, soru tekrarı yok).
    if (ayarPaneliAcik()) { ptr.current = null; return; }
    ptr.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const p = ptr.current;
    ptr.current = null;
    if (ayarPaneliAcik()) return;
    if (paused && !gameOver) { start(); return; }
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.abs(dx) > 26 || Math.abs(dy) > 26) {
      if (Math.abs(dx) >= Math.abs(dy)) move(dx > 0 ? 1 : -1);
      else if (dy < 0) jump();
      else slide();
      return;
    }
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const rel = (e.clientX - rect.left) / rect.width;
    if (rel < 0.34) move(-1);
    else if (rel > 0.66) move(1);
    else replay();
  };

  // ipucu: normal modda her zaman, süper modda yalnız seviye 1
  const hintLaneOf = (e: Ent) => {
    const lvl = getGameItemLevel(e.target!);
    return !isSuper || lvl === 1 ? e.targetLane! : -1;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-100 to-background">
      <main className="container mx-auto max-w-xl px-4 pb-16">
        <PageHeader title={`🏃 ${currentGameTitle("subway", "ElifBa Koşusu")}`} backTo="/oyunlar" centered onReset={reset} tamEkran />
        {/* 🎚️ Ayar paneli düğmesi — yalnız yönetici / test araçları; oyun alanının DIŞINDA (alanın parmak
            olayları kaydırma ve kenar dokunuşu sayılır, düğmeye basmak şerit değiştirmesin). */}
        <AyarDugmesi oyun="subway" konum="left-2 top-[92%]" />

        <div className="mb-2 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-card p-2 shadow-soft border-2 border-success/30">
            <div className="text-[10px] font-bold text-muted-foreground">{K("puan")}</div>
            <div className="text-xl font-extrabold text-success">{score}</div>
          </div>
          <div className="rounded-xl bg-card p-2 shadow-soft border-2 border-destructive/30 flex flex-col items-center">
            <div className="text-[10px] font-bold text-muted-foreground">{K("can")}</div>
            <div className="flex gap-0.5 mt-0.5">
              {/* Kalp sayısı HAKTAN gelir (yaşa göre 1 ya da 3-4); eskiden hep 3 çiziliyordu. */}
              {Array.from({ length: carpmaHakki(getAge(), zorluk.current.can) }).map((_, i) => (
                <Heart key={i} className={cn("h-4 w-4", i < lives ? "fill-destructive text-destructive" : "text-muted")} />
              ))}
            </div>
          </div>
          <div className="rounded-xl bg-card p-2 shadow-soft border-2 border-warning/30">
            <div className="text-[10px] font-bold text-muted-foreground">{K("seri")}</div>
            <div className="text-xl font-extrabold text-warning">🔥{streak}</div>
          </div>
        </div>

        {/* SORU — yazılı + sesli.
            ⚠️ YAZILI MODDA `question` CEVABIN TA KENDİSİ ("Fe") ve panolarda
            da aynı ad yazıyor; gizlenir. Tabela modunda yerine GLİF asılır —
            YOLUN ÜSTÜNDE, oyun alanının DIŞINDA (kullanıcı şartı: "yolu
            kapatmasın, görsün"). */}
        <div className="mb-2 flex flex-col items-center justify-center">
          {ask.mode === "ustte" ? (
            ask.tabela(
              entsRef.current.find((e) => e.kind === "gate" && !e.resolution)?.target ?? null,
              { className: "mb-0", boy: "text-5xl" },
            )
          ) : (
            <button
              onClick={replay}
              className="flex items-center gap-3 rounded-2xl bg-card border-2 border-primary/40 px-5 py-2 shadow-card active:scale-95"
            >
              <span className="text-xs font-bold text-muted-foreground">
                {ask.yazili ? K("kartinAdiniSec") : K("sesiDinleGec")}
              </span>
              {/* ⚠️ HARFİN ADI YAZILMAZ. `question` = harfin Türkçe okunuşu
                  ("Fe"); okuyabilen çocuk için sorunun CEVABI. Klasik modda
                  soru zaten SESLE soruluyor, yazı yalnız cevabı sızdırıyordu
                  (kullanıcı kararı). Düğme "dinle" işlevini koruyor. */}
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Volume2 className="h-4 w-4" />
              </span>
            </button>
          )}
        </div>

        <div
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          className="relative w-full overflow-hidden rounded-2xl shadow-card border-4 border-info/40 select-none touch-none"
          style={{ aspectRatio: "4 / 5", maxHeight: "62vh", margin: "0 auto", contain: "layout paint size" }}
        >
          <Canvas
            dpr={[1, 1.75]}
            gl={{ antialias: mobilKalite().antialias, powerPreference: "high-performance" }}
            camera={{ fov: KOSU_KAMERA.FOV_TABAN, near: 0.1, far: 115, position: [0, KOSU_KAMERA.Y, KOSU_KAMERA.Z] }}
            onCreated={({ gl }) => {
              MAX_ANISO = gl.capabilities.getMaxAnisotropy();
              // 🧪 YALNIZ GELİŞTİRMEDE: takılma ölçümü (`tools/perf/baslangic3b.cjs`, OYUN=subway).
              if (import.meta.env.DEV) {
                (window as unknown as { __kosu?: unknown }).__kosu = {
                  renderer: gl,
                  get ctrl() { return sim.current; },
                  get gates() { return entsRef.current.filter((e) => e.kind === "gate"); },
                };
              }
            }}
          >
            <UyarlanirDpr min={1} max={1.75} ayar={AKSIYON_TEMPOSU} />
            <color attach="background" args={["#bfe4f7"]} />
            <fog attach="fog" args={["#bfe4f7", 40, 95]} />
            <ambientLight intensity={0.85} />
            <directionalLight position={[4, 9, 4]} intensity={0.9} />
            <Ground />
            <Rails />
            <Sleepers sim={sim} />
            <Scenery sim={sim} />
            <Clouds sim={sim} />
            <Player sim={sim} />
            <KapiOrnegi />
            <group ref={worldRef}>
              {ents.map((e) => {
                switch (e.kind) {
                  case "train": return <TrainEnt key={e.id} e={e} />;
                  case "oncoming": return <OncomingEnt key={e.id} e={e} sim={sim} />;
                  case "low": return <LowBarrierEnt key={e.id} e={e} />;
                  case "overhead": return <OverheadEnt key={e.id} e={e} />;
                  case "coins": return <CoinsEnt key={e.id} e={e} />;
                  case "gate": return <GateEnt key={e.id} e={e} hintLane={hintLaneOf(e)} fontTick={fontTick} yazili={ask.yaziliSoru(e.target)} />;
                  default: return null;
                }
              })}
            </group>
            <Director
              sim={sim}
              entsRef={entsRef}
              worldRef={worldRef}
              gateActive={gateActive}
              onSpawnGate={spawnGate}
              onSpawnRow={spawnRow}
              onAirCoins={spawnAirCoins}
              onGateCross={gateCross}
              onStumble={stumble}
              onCoin={onCoin}
              onDespawn={despawn}
              onTimersEnd={onTimersEnd}
            />
          </Canvas>

          {/* ⚠️ HIZ ÇİZGİLERİ — kamera sabit olduğu için hız hissi buradan
              geliyor. Şeffaflık HIZLA ölçekleniyor (aşağıdaki aralıkta
              güncelleniyor); hareket azaltma isteğinde tamamen sönüyor. */}
          <div ref={hizRef} className="pointer-events-none absolute inset-0 z-10 overflow-hidden" style={{ opacity: 0 }}>
            {HIZ_CIZGILERI.map((c, i) => (
              <span
                key={i}
                className="hiz-cizgi"
                style={{
                  left: `${c.x}%`, height: `${c.h}%`,
                  animationDelay: `${c.d}s`, animationDuration: `${c.s}s`,
                }}
              />
            ))}
          </div>
          <style>{`
            @keyframes hiz-ak {
              0%   { transform: translateY(-140%); opacity: 0; }
              15%  { opacity: 1; }
              85%  { opacity: 1; }
              100% { transform: translateY(360%); opacity: 0; }
            }
            .hiz-cizgi {
              position: absolute; top: 0; width: 3px; border-radius: 9999px;
              background: linear-gradient(180deg, rgba(255,255,255,0), rgba(255,255,255,0.9), rgba(255,255,255,0));
              animation-name: hiz-ak; animation-timing-function: linear;
              animation-iteration-count: infinite; will-change: transform;
            }
            /* Güç bitmek üzere: bar KARAKTERLE AYNI tempoda nefes alır
               (GUC_UYARI / NEFES_SAYISI = 1.6 / 4 = 0.4 sn bir çevrim).
               İki kanal aynı ritimde olunca çocuk ikisini tek olay olarak
               okuyor; farklı tempolar iki ayrı uyarı gibi duruyordu. */
            @keyframes guc-nefes { 0%,100% { opacity: 1 } 50% { opacity: .4 } }
            .guc-nefes { animation: guc-nefes .4s linear infinite; }
          `}</style>

          {/* normal modda doğru cevap ışığı */}
          {flash && (
            <div className="pointer-events-none absolute inset-0 z-10 animate-fade-in"
                 style={{ background: "radial-gradient(circle at 50% 55%, hsl(var(--success)/0.5), transparent 62%)" }} />
          )}

          {/* GÜÇ SÜRESİ BARI — yukarıdaki `GUCLER` notuna bak: rakam değil,
              AZALAN ÇUBUK. Sol altta duruyor: sağ üst skor/kalp, üst orta
              soru bandı, orta ise yolun kendisi; sol alt köşe boş ve gözün
              yola dönerken geçtiği yer.
              ⚠️ GENİŞLİK GEÇİŞLE YUMUŞATILIR: HUD 200 ms'de bir güncelleniyor
              (kasıtlı — her karede React render etmemek için, bkz. hız
              çizgileri notu). Geçiş olmadan çubuk saniyede 5 kez ZIPLAYARAK
              kısalır; 220 ms'lik doğrusal geçiş aradaki kareleri tarayıcıya
              doldurtuyor ve akıp gidiyormuş gibi görünüyor. */}
          {(() => {
            const etkin = pu.jet > 0 ? "jet" : pu.x2 > 0 ? "x2" : pu.mag > 0 ? "mag" : null;
            if (!etkin) return null;
            const kalan = etkin === "jet" ? pu.jet : etkin === "x2" ? pu.x2 : pu.mag;
            const bilgi = GUCLER[etkin];
            const oran = Math.max(0, Math.min(1, kalan / bilgi.sure));
            return (
              <div
                className={cn(
                  "pointer-events-none absolute bottom-2 left-2 z-20 flex items-center gap-1.5",
                  "rounded-full bg-black/35 px-2 py-1 backdrop-blur-sm",
                  // Son saniyelerde bar da karakterle AYNI tempoda nefes alır.
                  kalan <= GUC_UYARI && "guc-nefes",
                )}
              >
                <span className="text-sm leading-none">{bilgi.ikon}</span>
                <div className="h-2.5 w-20 overflow-hidden rounded-full bg-white/25">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${oran * 100}%`, background: bilgi.renk, transition: "width 220ms linear" }}
                  />
                </div>
              </div>
            );
          })()}

          {/* duraklat */}
          {!paused && !gameOver && (
            <button
              onClick={() => setPaused(true)}
              aria-label={K("duraklat")}
              className="absolute top-2 left-2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-background/80 text-foreground shadow-soft"
            >
              <Pause className="h-4 w-4" />
            </button>
          )}

          {/* olay bildirimi */}
          {banner && (
            <div
              className={cn(
                "pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-20 rounded-2xl px-4 py-2 font-extrabold text-white shadow-card animate-bounce-in whitespace-nowrap",
                banner.tone === "good" && "bg-success",
                banner.tone === "bad" && "bg-destructive",
                banner.tone === "power" && "bg-gradient-to-r from-indigo-500 to-fuchsia-500",
              )}
            >
              {banner.kart?.emoji ? (
                <span data-dogru-kart className="flex items-center gap-2">
                  <span aria-hidden>✅</span>
                  <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-white text-3xl text-foreground">
                    <EmojiView value={banner.kart.emoji} fit />
                  </span>
                </span>
              ) : banner.text}
            </div>
          )}

          {/* Başlangıç perdesi — görev şeridi ve talimat TEK pencerede.
              ⚠️ İKİSİ AYRI KATMANDAYDI VE ÜST ÜSTE BİNİYORDU: görev şeridi
              `z-20`, başlangıç perdesi `z-30` + `bg-background/85` idi; perde
              şeridin ÜSTÜNE %85 opak beyaz bir sis çekiyor ve "BUGÜNÜN
              GÖREVLERİ" okunmaz hâle geliyordu (kullanıcı bildirdi, ekran
              görüntüsüyle doğrulandı — `tools/perf/ekran.mjs`).
              ⚠️ Şerit MUTLAK konumla perdenin içine de konmamalı: oyun alanı
              4/5 en-boy oranında ve telefonda ~515px; şerit ~120px, ortalanan
              talimat ~250px — mutlak konumda dar ekranda çakışıyorlar. Bu
              yüzden şerit AKIŞTA en üstte, talimat KALAN yerde ortalanıyor. */}
          {paused && !started && !gameOver && (
            <div className="absolute inset-0 z-30 flex flex-col bg-background/85 p-3">
              {/* S-1 GÖREV ŞERİDİ — sonsuz koşuya yön verir. Arka planı OPAK
                  (`bg-card`): perdenin saydamlığı üstüne binmesin. */}
              {gorevler.length > 0 && (
                <div className="shrink-0 rounded-2xl border-2 border-warning/60 bg-card p-2.5 shadow-card">
                  <div className="mb-1 text-[11px] font-extrabold text-warning">{K("gorevler")}</div>
                  <div className="flex flex-col gap-1">
                    {gorevler.map((g) => (
                      <div key={g.tur} className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span className={cn(g.bitti ? "text-success line-through" : "text-foreground")}>{gorevMetni(g, getGameLang())}</span>
                        <span className={cn("tabular-nums", g.bitti ? "text-success" : "text-muted-foreground")}>
                          {g.bitti ? "✓" : `${g.ilerleme}/${g.hedef}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
                <div className="text-5xl mb-2">🚄</div>
                <div className="text-xl font-extrabold text-info mb-1">{K("hazirMisin")}</div>
                <div className="text-sm font-bold text-muted-foreground text-center px-3 leading-relaxed">
                  {K("talimat1")}<br />
                  {K("talimat2")}<br />
                  {K("talimat3")}<br />
                  <span className="text-info">{K("baslamakIcin")}</span>
                </div>
              </div>
            </div>
          )}

          {/* duraklatıldı — sahne görünür kalır */}
          {paused && started && !gameOver && (
            <div className="absolute inset-0 z-30 flex items-center justify-center">
              <div className="rounded-2xl bg-background/90 px-6 py-4 text-center shadow-card border-2 border-border">
                <div className="text-lg font-extrabold text-foreground mb-1">{K("duraklatildi")}</div>
                <div className="text-xs font-bold text-muted-foreground">{K("devamIcinDokun")}</div>
              </div>
            </div>
          )}

          {/* oyun bitti */}
          {gameOver && (
            <OyunSonuKarti skor={score} birim={K("puanBirimi")} rapor={rapor} onTekrar={reset} ek={<>{K(correctCount === 1 ? "kartBildinBir" : "kartBildin", { n: correctCount })}</>} />
          )}
        </div>

        <p className="mt-2 text-center text-[11px] font-bold text-muted-foreground">
          {K("altTalimat")}
        </p>

        {/* ⚠️ EKRANDAKİ YÖN TUŞLARI KALDIRILDI (kullanıcı şartı). Bütün
            hareketler oyun alanının KENDİSİNDEN yapılıyor — kaydırma
            (sağa/sola şerit, yukarı zıpla, aşağı kay) ve kısa dokunuş
            (sol/sağ üçte bir şerit, orta soruyu tekrar dinlet), masaüstünde
            de ok tuşları/WASD. Yani hiçbir işlem tuşlara BAĞLI DEĞİLDİ;
            kaldırınca oyun alanına daha çok yer kalıyor. */}

        {paused && !gameOver && (
          <div className="mt-2 flex justify-center">
            <button
              onClick={start}
              className="inline-flex items-center gap-2 rounded-full bg-success text-success-foreground px-6 py-2.5 font-extrabold shadow-soft active:scale-95"
            >
              <Play className="h-5 w-5" /> {started ? K("devamEt") : K("basla")}
            </button>
          </div>
        )}
      </main>
      {ask.katman}
    </div>
  );
};

export default SubwayGame;
