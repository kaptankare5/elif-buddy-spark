/**
 * 🚀 Uzay Savaşı çizimleri (SVG): gemi, sevimli meteor, dost uzaylı gemisi, yıldız, enerji topu.
 *
 * ⚠️ Hiçbiri yanıp sönmez: ışıklar sabittir, yalnız motor alevi yumuşak salınır (SMIL; reduced-motion'da
 * CSS `motion-reduce` SMIL'i durdurmaz, alev küçük ve yumuşak olduğu için kabul edildi).
 * ⚠️ Gradyan kimlikleri ÖRNEK BAŞINA TEKİLDİR (`useTekilOnek`): aynı çizim sayfada iki kez durabilir (gemi hem
 * "Hazır?" ekranında hem oyunda) ve aynı `id` iki kez geçince tarayıcı `url(#…)`'u ilk örneğe bağlar — biri
 * gizlenince öbürünün gradyanı kaybolur.
 */
import { memo, useId } from "react";

/** Bu örneğe özel kimlik öneki (`useId`'nin `:` işaretleri `url(#…)` içinde sorun çıkarmasın diye atılır). */
function useTekilOnek(ad: string): (parca: string) => string {
  const ham = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (parca) => `uz-${ad}-${ham}-${parca}`;
}

/** Oyuncunun gemisi — yuvarlak burunlu, kabinli, iki kanatlı; kabinde gülen pilot yüzü yok (sade, okunur). */
export const UzayGemisi = memo(() => {
  const k = useTekilOnek("gemi");
  return (
  <svg viewBox="0 0 100 110" className="h-full w-full" aria-hidden>
    <defs>
      <linearGradient id={k("govde")} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#bae6fd" />
        <stop offset="45%" stopColor="#f0f9ff" />
        <stop offset="100%" stopColor="#60a5fa" />
      </linearGradient>
      <linearGradient id={k("kanat")} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#f472b6" />
        <stop offset="100%" stopColor="#7c3aed" />
      </linearGradient>
      <radialGradient id={k("kabin")} cx="0.4" cy="0.35" r="0.7">
        <stop offset="0%" stopColor="#e0f2fe" />
        <stop offset="60%" stopColor="#38bdf8" />
        <stop offset="100%" stopColor="#1e3a8a" />
      </radialGradient>
      <linearGradient id={k("alev")} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fef9c3" />
        <stop offset="45%" stopColor="#fbbf24" />
        <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
      </linearGradient>
    </defs>
    {/* motor alevleri */}
    <path d="M40 86 Q44 106 48 86 Z" fill={`url(#${k("alev")})`}>
      <animate attributeName="d" dur="0.5s" repeatCount="indefinite"
        values="M40 86 Q44 106 48 86 Z; M40 86 Q44 100 48 86 Z; M40 86 Q44 106 48 86 Z" />
    </path>
    <path d="M52 86 Q56 106 60 86 Z" fill={`url(#${k("alev")})`}>
      <animate attributeName="d" dur="0.5s" begin="0.25s" repeatCount="indefinite"
        values="M52 86 Q56 106 60 86 Z; M52 86 Q56 100 60 86 Z; M52 86 Q56 106 60 86 Z" />
    </path>
    {/* kanatlar */}
    <path d="M30 52 Q8 66 6 84 Q18 82 32 74 Z" fill={`url(#${k("kanat")})`} stroke="#312e81" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M70 52 Q92 66 94 84 Q82 82 68 74 Z" fill={`url(#${k("kanat")})`} stroke="#312e81" strokeWidth="2.5" strokeLinejoin="round" />
    <circle cx="12" cy="80" r="3" fill="#fde047" stroke="#312e81" strokeWidth="1.5" />
    <circle cx="88" cy="80" r="3" fill="#fde047" stroke="#312e81" strokeWidth="1.5" />
    {/* gövde */}
    <path d="M50 6 Q74 30 72 70 Q70 86 50 88 Q30 86 28 70 Q26 30 50 6 Z"
      fill={`url(#${k("govde")})`} stroke="#1e3a8a" strokeWidth="2.5" strokeLinejoin="round" />
    {/* burun şeridi */}
    <path d="M50 6 Q58 14 62 24 Q50 20 38 24 Q42 14 50 6 Z" fill="#f472b6" stroke="#1e3a8a" strokeWidth="2" strokeLinejoin="round" />
    {/* kabin */}
    <ellipse cx="50" cy="44" rx="12" ry="15" fill={`url(#${k("kabin")})`} stroke="#1e3a8a" strokeWidth="2.5" />
    <ellipse cx="46" cy="38" rx="4" ry="5.5" fill="#ffffff" opacity="0.85" />
    {/* gövde perçinleri ve motor ağzı */}
    <circle cx="40" cy="66" r="2.2" fill="#1e3a8a" opacity="0.5" />
    <circle cx="60" cy="66" r="2.2" fill="#1e3a8a" opacity="0.5" />
    <rect x="38" y="80" width="24" height="8" rx="3" fill="#475569" stroke="#1e3a8a" strokeWidth="2" />
  </svg>
  );
});
UzayGemisi.displayName = "UzayGemisi";

/** Yuvarlak, sevimli kaya — kraterli, iri gözlü, gülen. Düşman değil, "yolda duran" bir şey. */
export const SevimliMeteor = memo(({ ton = 0 }: { ton?: number }) => {
  const renk = ["#a78b6d", "#94a3b8", "#c08457"][ton % 3];
  const koyu = ["#6b4f35", "#475569", "#7c4a26"][ton % 3];
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden>
      <circle cx="50" cy="52" r="42" fill={renk} stroke={koyu} strokeWidth="4" />
      <ellipse cx="38" cy="36" rx="16" ry="10" fill="#ffffff" opacity="0.18" />
      <circle cx="70" cy="30" r="7" fill={koyu} opacity="0.45" />
      <circle cx="28" cy="70" r="6" fill={koyu} opacity="0.4" />
      <circle cx="76" cy="70" r="4.5" fill={koyu} opacity="0.4" />
      {/* yüz */}
      <circle cx="40" cy="50" r="7" fill="#ffffff" /><circle cx="41.5" cy="51" r="3.8" fill="#1f2937" />
      <circle cx="60" cy="50" r="7" fill="#ffffff" /><circle cx="61.5" cy="51" r="3.8" fill="#1f2937" />
      <path d="M42 64 Q50 71 58 64" fill="none" stroke="#1f2937" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="33" cy="61" r="3.5" fill="#fb7185" opacity="0.55" />
      <circle cx="67" cy="61" r="3.5" fill="#fb7185" opacity="0.55" />
    </svg>
  );
});
SevimliMeteor.displayName = "SevimliMeteor";

/** Altın yıldız (toplanan ödül). */
export const AltinYildiz = memo(() => {
  const k = useTekilOnek("yildiz");
  return (
  <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden>
    <defs>
      <radialGradient id={k("yildiz")} cx="0.4" cy="0.35" r="0.7">
        <stop offset="0%" stopColor="#fffbeb" />
        <stop offset="55%" stopColor="#fde047" />
        <stop offset="100%" stopColor="#f59e0b" />
      </radialGradient>
    </defs>
    <path d="M50 6 L62 36 L94 38 L69 58 L78 90 L50 72 L22 90 L31 58 L6 38 L38 36 Z"
      fill={`url(#${k("yildiz")})`} stroke="#b45309" strokeWidth="4" strokeLinejoin="round" />
    <circle cx="42" cy="48" r="4" fill="#78350f" /><circle cx="58" cy="48" r="4" fill="#78350f" />
    <path d="M43 59 Q50 65 57 59" fill="none" stroke="#78350f" strokeWidth="3.5" strokeLinecap="round" />
  </svg>
  );
});
AltinYildiz.displayName = "AltinYildiz";

/**
 * Dost uzaylı gemisi (bölüm sonu) — gülümseyen yeşil uzaylı, kubbeli uçan daire. DÜŞMAN DEĞİL: ona ateş
 * edilmez, ona YILDIZ götürülür. `dolu` = teslim edilen yıldız sayısı (gövdedeki yuvalar dolar).
 */
export const DostUzayli = memo(({ dolu, toplam }: { dolu: number; toplam: number }) => {
  const k = useTekilOnek("dost");
  return (
  <svg viewBox="0 0 200 120" className="h-full w-full" aria-hidden>
    <defs>
      <radialGradient id={k("kubbe")} cx="0.4" cy="0.3" r="0.8">
        <stop offset="0%" stopColor="#ecfeff" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#67e8f9" stopOpacity="0.55" />
      </radialGradient>
      <linearGradient id={k("daire")} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#e9d5ff" />
        <stop offset="55%" stopColor="#a78bfa" />
        <stop offset="100%" stopColor="#6d28d9" />
      </linearGradient>
      <radialGradient id={k("isin")} cx="0.5" cy="0" r="1">
        <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#fef9c3" stopOpacity="0" />
      </radialGradient>
    </defs>
    {/* aşağı inen yumuşak ışık */}
    <path d="M78 92 L58 120 L142 120 L122 92 Z" fill={`url(#${k("isin")})`} />
    {/* kubbe ve uzaylı */}
    <ellipse cx="100" cy="52" rx="44" ry="40" fill={`url(#${k("kubbe")})`} stroke="#0e7490" strokeWidth="3" />
    <ellipse cx="100" cy="56" rx="24" ry="22" fill="#86efac" stroke="#15803d" strokeWidth="3" />
    <line x1="88" y1="36" x2="82" y2="22" stroke="#15803d" strokeWidth="3" strokeLinecap="round" />
    <line x1="112" y1="36" x2="118" y2="22" stroke="#15803d" strokeWidth="3" strokeLinecap="round" />
    <circle cx="82" cy="20" r="5" fill="#fde047" stroke="#15803d" strokeWidth="2" />
    <circle cx="118" cy="20" r="5" fill="#fde047" stroke="#15803d" strokeWidth="2" />
    <ellipse cx="91" cy="52" rx="6" ry="7.5" fill="#ffffff" /><circle cx="92" cy="54" r="3.6" fill="#1f2937" />
    <ellipse cx="109" cy="52" rx="6" ry="7.5" fill="#ffffff" /><circle cx="110" cy="54" r="3.6" fill="#1f2937" />
    <path d="M90 64 Q100 74 110 64" fill="none" stroke="#14532d" strokeWidth="3.5" strokeLinecap="round" />
    <circle cx="84" cy="64" r="3.5" fill="#fb7185" opacity="0.6" />
    <circle cx="116" cy="64" r="3.5" fill="#fb7185" opacity="0.6" />
    <ellipse cx="84" cy="34" rx="10" ry="6" fill="#ffffff" opacity="0.45" />
    {/* uçan daire gövdesi */}
    <ellipse cx="100" cy="82" rx="96" ry="22" fill={`url(#${k("daire")})`} stroke="#4c1d95" strokeWidth="3" />
    <ellipse cx="100" cy="76" rx="70" ry="8" fill="#ffffff" opacity="0.25" />
    {/* yıldız yuvaları: teslim edildikçe dolar (sabit ışık, yanıp sönmez) */}
    {Array.from({ length: toplam }).map((_, i) => {
      const cx = 100 + (i - (toplam - 1) / 2) * 34;
      const tam = i < dolu;
      return (
        <g key={i} transform={`translate(${cx} 86)`}>
          <circle r="10" fill={tam ? "#fde047" : "#312e81"} stroke={tam ? "#f59e0b" : "#a78bfa"} strokeWidth="3" />
          {tam && <path d="M0 -6 L2 -2 L6 -2 L3 1 L4 6 L0 3 L-4 6 L-3 1 L-6 -2 L-2 -2 Z" fill="#fffbeb" />}
        </g>
      );
    })}
  </svg>
  );
});
DostUzayli.displayName = "DostUzayli";
