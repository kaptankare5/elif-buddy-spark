// 🐾 KÖSTEBEK SORUSU — madende yıldızlı taşın sorusu (ekran katmanı).
//
// Kullanıcı (4 Aralık 2026): *"Elif Ba harfleri aşağıda ya. Ayak altı Elif Ba harfi olmaz… Havada sorsun mesela,
// bir köstebek gelsin, B falan diye sorsun. Eğer doğru cevaplarsan toprağa kazsın baya."*
// Eski biçim (Endless Mum'dan): kartlar taşların ÜSTÜNE uçuyor, çocuk doğru resmin taşını KAZMAYLA KIRIYORDU.
// İngilizce resimli kelimede sorun yoktu; Kur'an harfinin altındaki taşa kazmayla vurmak ise olmaz.
// Yeni biçim: yıldızlı taştan madenci köstebek çıkar, harf kartları onun BAŞININ ÜSTÜNDE havada durur, çocuk karta
// DOKUNUR. Doğruysa köstebek geniş bir alanı kazar (`KOSTEBEK_KAZI`) — kazıyı kolaylaştıran yardımcı odur.
//
// ⚠️ Katman dünyadaki taşa BAĞLI: her karede taşın ekran konumu ölçülür (`ekranKonumu`), kamera dönünce de
// köstebek taşın üstünde kalır. Konum React state'iyle DEĞİL doğrudan stil ile yazılır (60 Hz render etmemek için).
// ⚠️ Cevap kuralı öteki sorularla aynı: şıklar ses bitmeden AÇILMAZ, yalnız açıldıktan SONRA başlayan dokunuş
// sayılır (`tazeDokunusMu`), cevap `click`te işlenir (kaydırırken kazara cevap olmasın — mobilHis kuralı).
import { useEffect, useRef } from "react";
import type { ContentItem } from "@/data/types";
import { EmojiView } from "@/components/EmojiView";
import { useSecenekTuslari } from "@/lib/klavye";
import { cn } from "@/lib/utils";
import { tazeDokunusMu } from "./_ciftlikSoru";

export interface KostebekSoruProps {
  /** Taşın dünya konumu → ekran konumu (CSS piksel, tuvale göre). Null: henüz yok. */
  konum: () => { x: number; y: number; gorunur: boolean } | null;
  /** Tuvalin ekrandaki dikdörtgeni (katman `fixed` konumlanır). */
  tuval: () => DOMRect | null;
  secenekler: ContentItem[];
  acik: boolean;
  acikAt: () => number | null;
  bitti: boolean;
  dogruI: number;
  secilen: number | null;
  onSec: (n: number) => void;
  /** 🔊 Soruyu tekrar dinlet (kartların yanında — madenin üst şeridi köstebekte gösterilmez). */
  onDinle: () => void;
  dinleEtiket: string;
}

/** Kartların kenardan en az bu kadar içeride durması (px). */
const KENAR = 12;

export function KostebekSoru({ konum, tuval, secenekler, acik, acikAt, bitti, dogruI, secilen, onSec, onDinle, dinleEtiket }: KostebekSoruProps) {
  const kokRef = useRef<HTMLDivElement>(null);
  const tazeRef = useRef<number | null>(null);
  const dogru = bitti && secilen === dogruI;

  useEffect(() => {
    let id = 0;
    const ciz = () => {
      id = requestAnimationFrame(ciz);
      const el = kokRef.current, p = konum(), r = tuval();
      if (!el || !p || !r) return;
      const w = el.offsetWidth, h = el.offsetHeight;
      // Köstebeğin ayağı taşın üstünde; bütün katman ekranın içinde kalsın.
      let x = r.left + p.x - w / 2, y = r.top + p.y - h;
      x = Math.max(r.left + KENAR, Math.min(r.right - KENAR - w, x));
      y = Math.max(r.top + 96, Math.min(r.bottom - KENAR - h, y));
      el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      el.style.visibility = p.gorunur ? "visible" : "hidden";
    };
    ciz();
    return () => cancelAnimationFrame(id);
  }, [konum, tuval]);

  const sec = (n: number) => {
    if (!acik || bitti) return;
    onSec(n);
  };
  useSecenekTuslari(secenekler.length, sec, acik && !bitti);

  return (
    <div ref={kokRef} className="pointer-events-none fixed left-0 top-0 z-30 flex flex-col items-center" style={{ visibility: "hidden" }} data-test="kostebek-soru">
      <style>{KOSTEBEK_CSS}</style>
      {/* Harf kartları: köstebeğin başının üstünde, HAVADA. */}
      <div className="pointer-events-auto mb-1 flex items-center gap-2">
      {!bitti && (
        <button type="button" onClick={onDinle} aria-label={dinleEtiket}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-[3px] border-sky-200 bg-white text-2xl shadow-[0_4px_0_0_rgba(80,52,30,0.55)] active:translate-y-[3px] active:shadow-[0_1px_0_0_rgba(80,52,30,0.55)]">
          🔊
        </button>
      )}
      <div dir="rtl" className="flex gap-2 kostebek-kartlar">
        {secenekler.map((o, n) => {
          const buDogru = bitti && n === dogruI;
          const buYanlis = bitti && n === secilen && n !== dogruI;
          return (
            <button
              key={o.id}
              type="button"
              aria-label={`${n + 1}`}
              onPointerDown={(e) => { tazeRef.current = acik && !bitti && tazeDokunusMu(e.timeStamp, acikAt()) ? n : null; }}
              onClick={(e) => {
                // Klavye (Enter/Boşluk) dokunuş taşımaz: detail 0 → doğrudan cevap.
                if (e.detail === 0 || tazeRef.current === n) sec(n);
                tazeRef.current = null;
              }}
              className={cn(
                "grid h-[4.5rem] w-[4.5rem] place-items-center rounded-2xl border-[3px] bg-white text-[2.6rem] text-slate-900 transition-[opacity,transform] duration-200",
                "shadow-[0_4px_0_0_rgba(80,52,30,0.55)] active:translate-y-[3px] active:shadow-[0_1px_0_0_rgba(80,52,30,0.55)]",
                !acik && !bitti && "opacity-60",
                !bitti && "border-amber-200",
                buDogru && "border-emerald-500 bg-emerald-100 scale-110",
                buYanlis && "border-slate-300 bg-slate-100 opacity-60",
                bitti && !buDogru && !buYanlis && "border-amber-100 opacity-40",
              )}
            >
              <EmojiView value={o.emoji} fit className="leading-[1.6]" />
            </button>
          );
        })}
      </div>
      </div>
      {/* Köstebek: taştan çıkar; doğruda sevinip dalar (kazmaya gider). */}
      <svg viewBox="0 0 120 96" className={cn("-mb-2 h-[5.5rem] w-[7rem] drop-shadow-[0_0_6px_rgba(255,236,179,0.9)]", dogru ? "kostebek-dal" : bitti ? "kostebek-in" : "kostebek-cik")} aria-hidden>
        {/* Toprak yığını */}
        <ellipse cx="60" cy="86" rx="46" ry="10" fill="#6d4c41" stroke="#3e2723" strokeWidth="2" />
        <ellipse cx="60" cy="82" rx="38" ry="8" fill="#8d6e63" />
        <g className="kostebek-govde">
          {/* Gövde ve kafa */}
          <ellipse cx="60" cy="58" rx="30" ry="27" fill="#a1745e" stroke="#3e2723" strokeWidth="3" />
          <ellipse cx="60" cy="66" rx="18" ry="14" fill="#d7b9a5" />
          {/* Pembe pençeler */}
          <ellipse cx="38" cy="74" rx="9" ry="6" fill="#f8bbd0" />
          <ellipse cx="82" cy="74" rx="9" ry="6" fill="#f8bbd0" />
          {/* Burun */}
          <ellipse cx="60" cy="58" rx="7" ry="5.5" fill="#f06292" />
          <ellipse cx="58" cy="56.5" rx="2" ry="1.4" fill="#fff" opacity="0.7" />
          {/* Gözler (mutlu kemer) */}
          <path d="M44 47 q4 -5 8 0" stroke="#2d1b14" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M68 47 q4 -5 8 0" stroke="#2d1b14" strokeWidth="3" fill="none" strokeLinecap="round" />
          {/* Yanaklar */}
          <circle cx="42" cy="56" r="4" fill="#f48fb1" opacity="0.55" />
          <circle cx="78" cy="56" r="4" fill="#f48fb1" opacity="0.55" />
          {/* Madenci baretı + lamba */}
          <path d="M31 38 q29 -30 58 0 z" fill="#ffca28" />
          <rect x="28" y="36" width="64" height="6" rx="3" fill="#ffb300" />
          <circle cx="60" cy="24" r="6" fill="#fff59d" stroke="#ffb300" strokeWidth="2" />
        </g>
      </svg>
    </div>
  );
}

const KOSTEBEK_CSS = `
@keyframes kostebek-cik { 0% { transform: translateY(40px) scaleY(0.6); opacity: 0 } 60% { transform: translateY(-6px) scaleY(1.06); opacity: 1 } 100% { transform: translateY(0) scaleY(1) } }
@keyframes kostebek-salla { 0%,100% { transform: rotate(-3deg) } 50% { transform: rotate(3deg) } }
@keyframes kostebek-dal { 0% { transform: translateY(0) } 25% { transform: translateY(-14px) } 45% { transform: translateY(0) } 100% { transform: translateY(70px); opacity: 0 } }
@keyframes kostebek-in { 0%,40% { transform: translateY(0) } 100% { transform: translateY(60px); opacity: 0.2 } }
@keyframes kostebek-kart-gel { 0% { transform: translateY(18px) scale(0.6); opacity: 0 } 100% { transform: none; opacity: 1 } }
.kostebek-cik { animation: kostebek-cik 0.45s ease-out both; transform-origin: 50% 100% }
.kostebek-cik .kostebek-govde { animation: kostebek-salla 1.6s ease-in-out 0.45s infinite; transform-origin: 60px 85px }
.kostebek-dal { animation: kostebek-dal 1.1s ease-in 0.15s both }
.kostebek-in { animation: kostebek-in 2.2s ease-in both }
.kostebek-kartlar > * { animation: kostebek-kart-gel 0.35s ease-out backwards }
.kostebek-kartlar > *:nth-child(2) { animation-delay: 0.08s }
.kostebek-kartlar > *:nth-child(3) { animation-delay: 0.16s }
.kostebek-kartlar > *:nth-child(4) { animation-delay: 0.24s }
@media (prefers-reduced-motion: reduce) {
  .kostebek-cik, .kostebek-cik .kostebek-govde, .kostebek-dal, .kostebek-in, .kostebek-kartlar > * { animation-duration: 0.01s; animation-iteration-count: 1 }
}
`;
