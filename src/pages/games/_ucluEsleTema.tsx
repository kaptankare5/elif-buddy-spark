// =============================================================
// ÜÇLÜ EŞLE — TEMALI ARKA PLAN (Çayır · Deniz · Gece bahçesi)
//
// ⚠️ NEDEN: arka plan düz bir degradeydi (kullanıcı: "çok sade/sıkıcı"). Her
// tema sayfa zeminini VE tahtanın çerçevesini birlikte değiştirir.
// ⚠️ Hepsi CSS + satır içi SVG (resim dosyası yok). Hareket YAVAŞ ve yumuşak;
// yanıp sönen ya da titreyen hiçbir şey yok (saydamlık sabit). Hareket
// azaltma açıksa bütün hareket durur.
// ⚠️ Taşların okunurluğu için tahtanın İÇ yüzeyi her temada açık tondur;
// taş paleti (`_tas.ts`) değişmez.
// =============================================================

import { TEMALAR, type TemaKimligi } from "./_ucluEsleTemaAyar";

const CSS = `
.ue-zemin { position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; }
@keyframes ue-bulut { from { transform: translateX(-30vw); } to { transform: translateX(130vw); } }
@keyframes ue-kabarcik { from { transform: translateY(0); } to { transform: translateY(-115vh); } }
@keyframes ue-yosun { from { transform: rotate(-3deg); } to { transform: rotate(3deg); } }
@keyframes ue-bocek {
  0% { transform: translate(0, 0); }
  25% { transform: translate(28px, -18px); }
  50% { transform: translate(8px, -40px); }
  75% { transform: translate(-22px, -16px); }
  100% { transform: translate(0, 0); }
}
.ue-bulut { position: absolute; left: 0; animation: ue-bulut linear infinite; }
.ue-kabarcik { position: absolute; bottom: -24px; border-radius: 9999px; background: rgba(255,255,255,0.35);
  border: 1.5px solid rgba(255,255,255,0.55); animation: ue-kabarcik linear infinite; }
.ue-yosun { transform-origin: 50% 100%; animation: ue-yosun 7s ease-in-out infinite alternate; }
.ue-bocek { position: absolute; width: 9px; height: 9px; border-radius: 9999px; background: #fde68a;
  box-shadow: 0 0 10px 4px rgba(253,230,138,0.45); opacity: 0.85; animation: ue-bocek ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .ue-bulut, .ue-kabarcik, .ue-yosun, .ue-bocek { animation: none !important; }
}
`;

function Cayir() {
  return (
    <div className="ue-zemin" style={{ background: "linear-gradient(180deg, #7dd3fc 0%, #bae6fd 45%, #e0f7ff 70%, #d9f99d 100%)" }}>
      {[{ top: "8%", s: 1, sure: 95, gec: -20 }, { top: "18%", s: 0.7, sure: 120, gec: -70 }, { top: "30%", s: 0.85, sure: 140, gec: -110 }].map((b, i) => (
        <div key={i} className="ue-bulut" style={{ top: b.top, animationDuration: `${b.sure}s`, animationDelay: `${b.gec}s` }}>
          <svg width={160 * b.s} height={70 * b.s} viewBox="0 0 160 70" aria-hidden>
            <g fill="#ffffff" opacity="0.92">
              <ellipse cx="50" cy="45" rx="40" ry="22" />
              <ellipse cx="85" cy="32" rx="34" ry="28" />
              <ellipse cx="118" cy="46" rx="34" ry="20" />
            </g>
          </svg>
        </div>
      ))}
      <svg className="absolute bottom-0 left-0 w-full" height="45%" viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden>
        <path d="M0 110 Q 70 40 150 100 T 300 90 T 400 80 V200 H0 Z" fill="#86efac" />
        <path d="M0 140 Q 90 80 190 135 T 400 120 V200 H0 Z" fill="#4ade80" />
        <path d="M0 170 Q 120 130 240 165 T 400 160 V200 H0 Z" fill="#22c55e" />
      </svg>
      <svg className="absolute bottom-0 left-0 w-full" height="40" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden>
        <path
          d={Array.from({ length: 40 }, (_, i) => `M${i * 10} 40 L${i * 10 + 4} ${i % 3 === 0 ? 6 : 16} L${i * 10 + 8} 40`).join(" ")}
          fill="#15803d"
        />
      </svg>
    </div>
  );
}

function Deniz() {
  const kabarciklar = [
    { left: "6%", s: 10, sure: 18, gec: -2 }, { left: "14%", s: 16, sure: 24, gec: -12 },
    { left: "27%", s: 8, sure: 16, gec: -7 }, { left: "41%", s: 12, sure: 22, gec: -17 },
    { left: "58%", s: 9, sure: 19, gec: -4 }, { left: "70%", s: 14, sure: 26, gec: -20 },
    { left: "83%", s: 10, sure: 20, gec: -9 }, { left: "93%", s: 7, sure: 17, gec: -14 },
  ];
  const yosun = (ters: boolean) => (
    <svg className={`absolute bottom-[38px] ${ters ? "right-0" : "left-0"} ue-yosun`} width="90" height="260" viewBox="0 0 90 260"
      style={ters ? { animationDelay: "-3s" } : undefined} aria-hidden>
      {/* Sağdaki yosun SVG içinde aynalanır: öğenin transform'u sallanma animasyonuna ait. */}
      <g fill="none" strokeLinecap="round" transform={ters ? "translate(90 0) scale(-1 1)" : undefined}>
        <path d="M20 260 C 0 200, 40 170, 18 110 S 30 40, 22 0" stroke="#0f766e" strokeWidth="12" />
        <path d="M50 260 C 70 210, 30 180, 52 130 S 40 70, 56 40" stroke="#115e59" strokeWidth="10" />
        <path d="M75 260 C 85 230, 62 210, 76 170" stroke="#134e4a" strokeWidth="8" />
      </g>
    </svg>
  );
  return (
    <div className="ue-zemin" style={{ background: "linear-gradient(180deg, #5eead4 0%, #22b8cf 30%, #0e7490 65%, #1e3a8a 100%)" }}>
      {kabarciklar.map((k, i) => (
        <div key={i} className="ue-kabarcik" style={{ left: k.left, width: k.s, height: k.s, animationDuration: `${k.sure}s`, animationDelay: `${k.gec}s` }} />
      ))}
      {yosun(false)}
      {yosun(true)}
      <svg className="absolute bottom-0 left-0 w-full" height="60" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden>
        <path d="M0 22 Q 60 8 130 20 T 270 18 T 400 14 V60 H0 Z" fill="#f3d9a4" />
        <path d="M0 40 Q 90 30 200 40 T 400 36 V60 H0 Z" fill="#e7c587" />
      </svg>
    </div>
  );
}

function Gece() {
  // Yıldızlar SABİT (yanıp sönme YOK); konumlar sabit liste, her çizimde aynı.
  const yildizlar = [
    [5, 6], [13, 18], [22, 9], [31, 26], [38, 4], [47, 15], [55, 30], [63, 8], [71, 22], [79, 5],
    [87, 17], [94, 28], [9, 35], [26, 42], [44, 38], [68, 40], [90, 44], [17, 52], [59, 50], [82, 56],
  ];
  const bocekler = [
    { left: "12%", top: "62%", sure: 26, gec: -3 }, { left: "30%", top: "75%", sure: 32, gec: -11 },
    { left: "52%", top: "66%", sure: 29, gec: -19 }, { left: "72%", top: "78%", sure: 35, gec: -7 },
    { left: "88%", top: "64%", sure: 30, gec: -15 },
  ];
  return (
    <div className="ue-zemin" style={{ background: "linear-gradient(180deg, #1e1b4b 0%, #312e81 50%, #4c1d95 100%)" }}>
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        {yildizlar.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 4 === 0 ? 0.45 : 0.28} fill="#fef9c3" opacity={i % 3 === 0 ? 0.95 : 0.7} />
        ))}
      </svg>
      <div className="absolute rounded-full" style={{
        right: "8%", top: "6%", width: 92, height: 92,
        background: "radial-gradient(circle at 38% 35%, #fffbeb, #fef3c7 55%, #fde68a)",
        boxShadow: "0 0 40px 18px rgba(254,243,199,0.25)",
      }} />
      {bocekler.map((b, i) => (
        <div key={i} className="ue-bocek" style={{ left: b.left, top: b.top, animationDuration: `${b.sure}s`, animationDelay: `${b.gec}s` }} />
      ))}
      <svg className="absolute bottom-0 left-0 w-full" height="22%" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden>
        <path d="M0 60 Q 30 30 60 55 Q 90 25 125 52 Q 160 30 190 58 Q 230 28 265 54 Q 300 32 335 56 Q 370 30 400 50 V100 H0 Z" fill="#1e1638" />
        <g fill="#2a1f4d">
          <circle cx="40" cy="70" r="16" /><circle cx="150" cy="74" r="20" /><circle cx="280" cy="72" r="18" /><circle cx="370" cy="76" r="14" />
        </g>
      </svg>
    </div>
  );
}

/** Sayfanın arkasındaki sabit tema katmanı (dokunmayı geçirir). */
export function UcluEsleZemin({ tema }: { tema: TemaKimligi }) {
  return (
    <>
      <style>{CSS}</style>
      {tema === "cayir" ? <Cayir /> : tema === "deniz" ? <Deniz /> : <Gece />}
    </>
  );
}

/** Yatay A/B/C seçenek şeridi, ipucu satırının yerinde (dokununca tema o an değişir; tahtayı örtmez). */
export function TemaSeridi({ tema, isEn, onSec }: { tema: TemaKimligi; isEn: boolean; onSec: (t: TemaKimligi) => void }) {
  return (
    <div className="mx-auto mb-2 flex w-fit gap-2">
      {TEMALAR.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-label={isEn ? `Theme ${t.etiket}: ${t.en}` : `Tema ${t.etiket}: ${t.tr}`}
          aria-pressed={tema === t.id}
          onPointerDown={() => onSec(t.id)}
          className={
            "h-8 w-8 rounded-full border-[3px] text-sm font-extrabold shadow-card active:scale-90 " +
            (tema === t.id ? "bg-primary text-primary-foreground border-white" : "bg-card/90 text-foreground border-primary/40")
          }
        >
          {t.etiket}
        </button>
      ))}
    </div>
  );
}
