import { X, Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * TUR ÇUBUĞU — testin en üstünde: çıkış + turun ne kadarının bittiği.
 *
 * ⚠️ RAKAM YOK, ÇUBUK VAR: 5-8 yaşta "7/10" okumak ayrı bir iş; doluluk
 * okumadan anlaşılır (Koşusu'nun güç barıyla aynı gerekçe).
 * ⚠️ Sağdaki sayı DOĞRU sayısıdır ve YALNIZ İLERİ gider — kombo değil,
 * yanlışta sıfırlanmaz (CLAUDE.md: sayaçlar hatayla sıfırlanmaz).
 */
export function TurCubugu({ soru, toplam, dogru, onKapat }: {
  soru: number;
  toplam: number;
  dogru: number;
  onKapat: () => void;
}) {
  const oran = Math.min(1, soru / toplam);
  return (
    <div className="flex items-center gap-3 py-3">
      <button
        onClick={onKapat}
        aria-label="Testten çık"
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted active:bg-muted"
      >
        <X className="h-6 w-6" strokeWidth={3} />
      </button>
      <div
        className="relative h-4 flex-1 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={toplam}
        aria-valuenow={soru}
        aria-label="Ders ilerlemesi"
      >
        <div
          // `key`: her yeni soruda parlama yeniden tetiklensin (CSS animasyonu
          // aynı sınıfla tekrar çalmaz — gameFeel notu).
          key={soru}
          className={cn(
            "absolute inset-y-0 left-0 rounded-full bg-success transition-[width] duration-500 ease-out",
            soru > 0 && "animate-cubuk-parla",
          )}
          style={{ width: `${Math.max(oran * 100, soru > 0 ? 6 : 0)}%` }}
        >
          {/* Üstteki açık şerit: çubuğa hacim verir (gradyan değil, tek düz şerit) */}
          <span className="absolute left-2 right-2 top-[3px] h-[4px] rounded-full bg-white/35" />
        </div>
      </div>
      <div className="flex min-w-[3rem] shrink-0 items-center justify-end gap-1 text-success" aria-label={`${dogru} doğru`}>
        <Check className="h-5 w-5" strokeWidth={3.5} />
        <span className="text-lg font-extrabold tabular-nums">{dogru}</span>
      </div>
    </div>
  );
}
