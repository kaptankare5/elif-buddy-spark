import { useMemo } from "react";

/**
 * KONFETİ YAĞMURU — oyun sonu rekoru ve 3B oyunların bölüm bitişi için.
 *
 * ⚠️ EMOJİ DEĞİL KÂĞIT ŞERİT: `UnlockCelebration`daki 🎉⭐ emojileri iri ve
 * ağır duruyordu; gerçek konfetinin okunan özelliği KÜÇÜK, ÇOK RENKLİ ve
 * DÖNEREK düşen parçalar. Saf CSS (`animate-confetti`), JS döngüsü yok.
 * ⚠️ `pointer-events-none`: süsleme dokunuşu yutmamalı — altındaki "Tekrar"
 * düğmesi hemen basılabilir kalsın.
 * ⚠️ HAREKET AZALTMA: `prefers-reduced-motion` açıksa hiç çizilmez
 * (`motion-reduce:hidden`) — sarsıntı/FOV kuralıyla aynı gerekçe.
 */
const RENKLER = ["#ef4444", "#f59e0b", "#facc15", "#22c55e", "#3b82f6", "#a855f7", "#ec4899"];

export function Konfeti({ adet = 36, className }: { adet?: number; className?: string }) {
  // Deterministik dağılım: her açılışta aynı "rastgele" düzen, render'da
  // Math.random yok (React saf render kuralı).
  const parcalar = useMemo(() => Array.from({ length: adet }, (_, i) => {
    const h = (n: number) => { const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
    return {
      left: h(1) * 100,
      gecik: h(2) * 0.9,
      sure: 1.7 + h(3) * 1.3,
      w: 6 + h(4) * 6,
      yuvarlak: h(5) > 0.7,
      renk: RENKLER[i % RENKLER.length],
    };
  }), [adet]);
  return (
    <div aria-hidden className={`pointer-events-none fixed inset-0 z-[95] overflow-hidden motion-reduce:hidden ${className ?? ""}`}>
      {parcalar.map((p, i) => (
        <span
          key={i}
          className="absolute animate-confetti"
          style={{
            left: `${p.left}%`,
            top: "-4%",
            width: p.w,
            height: p.yuvarlak ? p.w : p.w * 1.8,
            borderRadius: p.yuvarlak ? "999px" : "2px",
            backgroundColor: p.renk,
            animationDelay: `${p.gecik}s`,
            animationDuration: `${p.sure}s`,
          }}
        />
      ))}
    </div>
  );
}
