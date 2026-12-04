// 💎 Kelime Çiftliği — ÇİZİLMİŞ maden simgeleri (cevher, kristal, külçe).
//
// Kullanıcı (12 Kasım 2026, Madenci penceresinin ekran görüntüsüyle): *"UI aşırı berbat, internet sitesi
// gibi; oyuna özel yap. Madenler 2D düzgün cevher gibi gözüksün, altın vs."* Cevherler emojiyle
// gösteriliyordu: bakır 🟠, gümüş ⚪, altın 🟡 — üç düz renkli daire; hangisinin ne olduğu ancak yazıdan
// anlaşılıyordu ve her cihazda başka çiziliyordu. Buradaki simgeler SVG: cevher = içinde maden damarı
// parlayan kaya parçası, kristal = yüzeyli (fasetli) taş kümesi, külçe = dökme kalıp çubuğu.
import type { MadenId } from "./_ciftlikMagara";

interface Ton { koyu: string; orta: string; acik: string }
const CEVHER: Record<"bakir" | "gumus" | "altin", Ton> = {
  bakir: { koyu: "#9c4a1c", orta: "#e07b39", acik: "#ffc08a" },
  gumus: { koyu: "#7c8a96", orta: "#cfd8df", acik: "#ffffff" },
  altin: { koyu: "#b9770e", orta: "#f5b921", acik: "#fff0a3" },
};
const KRISTAL: Record<"mavi" | "pembe" | "sari" | "beyaz", Ton> = {
  mavi: { koyu: "#1c5fc4", orta: "#4d9bff", acik: "#cfe6ff" },
  pembe: { koyu: "#c2287a", orta: "#ff6fb5", acik: "#ffd3ea" },
  sari: { koyu: "#d07a00", orta: "#ffb81f", acik: "#fff0b8" },
  beyaz: { koyu: "#7fb8d6", orta: "#dff4ff", acik: "#ffffff" },
};

/** Cevher: gri kaya parçası, üstünde maden damarları ve bir parıltı. */
function Cevher({ t }: { t: Ton }) {
  return (
    <>
      <path d="M8 30 L5 20 L11 10 L22 5 L33 9 L38 20 L35 31 L22 36 Z" fill="#8b8f98" stroke="#4d515a" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M11 10 L22 5 L33 9 L27 15 L15 15 Z" fill="#a9adb6" />
      <path d="M8 30 L22 36 L35 31 L30 25 L14 25 Z" fill="#6e727b" />
      {/* maden damarları */}
      <path d="M12 21 L17 16 L22 19 L18 25 Z" fill={t.orta} stroke={t.koyu} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M24 13 L30 14 L31 20 L25 20 Z" fill={t.orta} stroke={t.koyu} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M21 27 L27 25 L29 30 L23 32 Z" fill={t.orta} stroke={t.koyu} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M14 20 L17 17.5 L18.5 19 Z" fill={t.acik} />
      <path d="M25.5 14.5 L28.5 15 L27 17 Z" fill={t.acik} />
      <path d="M33 5 L34 8 L37 9 L34 10 L33 13 L32 10 L29 9 L32 8 Z" fill="#ffffff" />
    </>
  );
}
/** Kristal: büyük yüzeyli taş + yanında iki küçük sürgün. */
function Kristal({ t }: { t: Ton }) {
  return (
    <>
      <path d="M7 34 L10 22 L14 19 L17 23 L16 34 Z" fill={t.orta} stroke={t.koyu} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M10 22 L14 19 L13.4 34 L7 34 Z" fill={t.acik} opacity="0.7" />
      <path d="M26 34 L27 24 L31 20 L35 25 L34 34 Z" fill={t.orta} stroke={t.koyu} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M31 20 L35 25 L34 34 L31 34 Z" fill={t.koyu} opacity="0.45" />
      <path d="M13 35 L15 13 L21 4 L27 13 L28 35 Z" fill={t.orta} stroke={t.koyu} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M15 13 L21 4 L21 35 L13 35 Z" fill={t.acik} opacity="0.75" />
      <path d="M21 4 L27 13 L21 15 L15 13 Z" fill="#ffffff" opacity="0.85" />
      <path d="M21 15 L27 13 L28 35 L21 35 Z" fill={t.koyu} opacity="0.35" />
      <path d="M33 6 L34 9 L37 10 L34 11 L33 14 L32 11 L29 10 L32 9 Z" fill="#ffffff" />
    </>
  );
}
/** Işık tozu: dört köşeli parıltı. */
function Isik() {
  return (
    <>
      <path d="M20 3 L23.5 16.5 L37 20 L23.5 23.5 L20 37 L16.5 23.5 L3 20 L16.5 16.5 Z" fill="#ffe36b" stroke="#d99a00" strokeWidth="2" strokeLinejoin="round" />
      <path d="M20 10 L22 18 L30 20 L22 22 L20 30 L18 22 L10 20 L18 18 Z" fill="#fffbe0" />
    </>
  );
}

/** Maden simgesi (cevher, kristal ya da ışık tozu). `boy` piksel; metnin içinde de kullanılır. */
export function MadenResmi({ m, boy = 42 }: { m: MadenId; boy?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={boy} height={boy} className="inline-block shrink-0 align-middle" aria-hidden="true">
      {m in CEVHER ? <Cevher t={CEVHER[m as keyof typeof CEVHER]} /> : m in KRISTAL ? <Kristal t={KRISTAL[m as keyof typeof KRISTAL]} /> : <Isik />}
    </svg>
  );
}
/** Külçe: yandan görünen dökme çubuk (üst yüz açık, ön yüz orta, yan yüz koyu) ve parıltı. */
export function KulceResmi({ m, boy = 42 }: { m: "bakir" | "gumus" | "altin"; boy?: number }) {
  const t = CEVHER[m];
  return (
    <svg viewBox="0 0 40 40" width={boy} height={boy} className="inline-block shrink-0 align-middle" aria-hidden="true">
      <path d="M4 30 L9 17 L27 17 L32 30 Z" fill={t.orta} stroke={t.koyu} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M9 17 L13 11 L31 11 L27 17 Z" fill={t.acik} stroke={t.koyu} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M27 17 L31 11 L36 24 L32 30 Z" fill={t.koyu} stroke={t.koyu} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M12 20 L24 20 L25.5 23 L11 23 Z" fill={t.acik} opacity="0.7" />
      <path d="M34 4 L35 7 L38 8 L35 9 L34 12 L33 9 L30 8 L33 7 Z" fill="#ffffff" />
    </svg>
  );
}
