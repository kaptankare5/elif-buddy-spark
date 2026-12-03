/**
 * Hafıza Kartları görünümü: gökyüzü sahnesi, kart arka yüzü ve animasyon CSS'i.
 * Yalnız görünüş; oyun mantığı MemoryGame.tsx'tedir. Hareketin hepsi transform/opacity.
 */

export const HAFIZA_CSS = `
.hf-btn{container-type:inline-size}
.hf-gol{perspective:600px}
.hf-ic{transform-style:preserve-3d;-webkit-transform-style:preserve-3d;transition:transform .42s cubic-bezier(.34,1.45,.64,1)}
.hf-ic.hf-acik{transform:rotateY(180deg)}
.hf-ic.hf-doner{will-change:transform}
.hf-yuz{backface-visibility:hidden;-webkit-backface-visibility:hidden}
.hf-on{transform:rotateY(180deg)}
.hf-emoji{font-size:62cqw;line-height:1}
.hf-ses{font-size:44cqw;line-height:1}
.hf-tus{transition:transform .12s ease-out,box-shadow .12s ease-out}
.hf-btn:active:not(:disabled) .hf-tus{transform:translateY(4px)}
.hf-btn:active:not(:disabled) .hf-gol{box-shadow:0 0 0 rgba(0,0,0,0)}
.hf-oturma{animation:hf-otur .5s .38s cubic-bezier(.34,1.56,.64,1) both}
.hf-sallan{animation:hf-sallan .45s .4s ease-in-out both}
@keyframes hf-otur{0%{transform:scale(1)}45%{transform:scale(1.12)}100%{transform:scale(1)}}
@keyframes hf-sallan{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}40%{transform:translateX(5px)}60%{transform:translateX(-4px)}80%{transform:translateX(3px)}}
@keyframes hf-otur-az{0%,100%{transform:scale(1)}45%{transform:scale(1.03)}}
@keyframes hf-sallan-az{0%,100%{transform:translateX(0)}30%{transform:translateX(-1.5px)}70%{transform:translateX(1.5px)}}
@keyframes hf-bulut{from{transform:translateX(-30vw)}to{transform:translateX(130vw)}}
.hf-bulut{position:absolute;left:0;animation:hf-bulut linear infinite;opacity:.9}
/* Azaltılmış hareket: kısılır, sıfırlanmaz. Dönüş yerine kısa yüz değişimi (opaklık),
   oturma ve sallanma küçük genlikle. */
@media (prefers-reduced-motion:reduce){
  .hf-ic,.hf-ic.hf-acik{transition:none;transform:none}
  .hf-on{transform:none;opacity:0}
  .hf-yuz{transition:opacity .15s ease-out}
  .hf-ic.hf-acik .hf-on{opacity:1}
  .hf-ic.hf-acik .hf-yuz:not(.hf-on){opacity:0}
  .hf-tus{transition:none}
  .hf-oturma{animation-name:hf-otur-az}
  .hf-sallan{animation-name:hf-sallan-az}
  .hf-bulut{animation:none;transform:translateX(20vw)}
}
`;

function Bulut({ top, boy, sure, gecikme }: { top: string; boy: number; sure: number; gecikme: number }) {
  return (
    <svg
      aria-hidden
      className="hf-bulut"
      style={{ top, width: boy, animationDuration: `${sure}s`, animationDelay: `${gecikme}s` }}
      viewBox="0 0 120 60"
    >
      <g fill="#fff">
        <ellipse cx="60" cy="42" rx="50" ry="14" />
        <circle cx="38" cy="32" r="16" />
        <circle cx="62" cy="24" r="20" />
        <circle cx="86" cy="34" r="14" />
      </g>
    </svg>
  );
}

/** Sayfanın arkasındaki sahne: degrade gökyüzü, süzülen bulutlar, tepe silueti. */
export function HafizaSahne() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ background: "linear-gradient(180deg,#bfe6ff 0%,#e3f4ff 45%,#fde8f3 100%)" }}
    >
      <Bulut top="8%" boy={110} sure={90} gecikme={-20} />
      <Bulut top="24%" boy={80} sure={120} gecikme={-70} />
      <Bulut top="46%" boy={130} sure={150} gecikme={-110} />
      <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 400 120" preserveAspectRatio="none" style={{ height: "18%" }}>
        <path d="M0 60 Q70 10 150 50 T300 40 T400 55 V120 H0Z" fill="#a7e3a0" />
        <path d="M0 85 Q90 45 190 80 T400 70 V120 H0Z" fill="#7fd17f" />
        <path d="M0 105 Q100 85 200 100 T400 95 V120 H0Z" fill="#5fbf6a" />
        <g fill="#fff" opacity=".85">
          <circle cx="60" cy="95" r="3" />
          <circle cx="170" cy="105" r="3" />
          <circle cx="290" cy="98" r="3" />
        </g>
      </svg>
    </div>
  );
}

const yildizYolu = "M0-9 2.6-3 9-2.4 4.2 1.8 5.6 8 0 4.7-5.6 8-4.2 1.8-9-2.4-2.6-3Z";
const kalpYolu = "M0 5C-9-2-5-8 0-3 5-8 9-2 0 5Z";

/** Kart arka yüzü: desenli mor zemin, ortada gülen yıldız. */
export function KartArka() {
  return (
    <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="hfArkaZemin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8b5cf6" />
          <stop offset="0.55" stopColor="#c04ee0" />
          <stop offset="1" stopColor="#f472b6" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill="url(#hfArkaZemin)" />
      <g fill="#fff" opacity=".35">
        <path d={yildizYolu} transform="translate(16 18) scale(.8)" />
        <path d={yildizYolu} transform="translate(84 80) scale(.8)" />
        <path d={kalpYolu} transform="translate(84 18) scale(.9)" />
        <path d={kalpYolu} transform="translate(16 82) scale(.9)" />
        <circle cx="50" cy="9" r="2.5" />
        <circle cx="50" cy="92" r="2.5" />
        <circle cx="8" cy="50" r="2.5" />
        <circle cx="92" cy="50" r="2.5" />
      </g>
      <g transform="translate(50 52) scale(3.1)">
        <path d={yildizYolu} fill="#fde047" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
        <circle cx="-2" cy="-0.5" r=".9" fill="#5b21b6" />
        <circle cx="2" cy="-0.5" r=".9" fill="#5b21b6" />
        <path d="M-2 2Q0 4 2 2" fill="none" stroke="#5b21b6" strokeWidth=".7" strokeLinecap="round" />
        <circle cx="-3.4" cy="1.4" r=".8" fill="#f9a8d4" />
        <circle cx="3.4" cy="1.4" r=".8" fill="#f9a8d4" />
      </g>
    </svg>
  );
}
