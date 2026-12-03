import { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { sfx } from "@/lib/juice";
import { Konfeti } from "@/components/Konfeti";
import { getStreak, haftaGunleri, seriOnceki, SERI_DONUM } from "@/lib/streak";

/**
 * SERİ EKRANI — günün ilk turu bitince, GÜNDE BİR KEZ.
 *
 * Duolingo'nun seri ekranı (2026): alev yanar, sayı bir artar, altında
 * haftanın günleri işaretlenir, tek büyük düğme.
 * ⚠️ BİZDEKİ FARKLAR (çocuk kuralları):
 * · SUÇLULUK YOK: kaçırılan gün kırmızı çarpıyla gösterilmez, yalnız boş
 *   kalır. "Serini kaybedeceksin" türü cümle yok. Seri zaten 1 gün affediyor
 *   (streak.ts) ve sıfırlanınca yeni seri 1'den sessizce başlar.
 * · BÜYÜK kutlama (konfeti + çan) yalnız DÖNÜM NOKTALARINDA (3, 7, 14, 30…).
 *   Her gün konfeti, konfetiyi değersizleştirir.
 */
export function SeriEkrani({ onDevam }: { onDevam: () => void }) {
  const { count } = getStreak();
  const onceki = useMemo(() => seriOnceki(), []);
  const hafta = useMemo(() => haftaGunleri(), []);
  const donum = SERI_DONUM.includes(count);
  // Sayaç önce DÜNKÜ sayıyı gösterir, kısa bir an sonra bugünküne çıkar —
  // artışı GÖRMEK ödülün kendisi.
  const [gosterilen, setGosterilen] = useState(onceki > 0 && onceki < count ? onceki : count);
  const [artti, setArtti] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setGosterilen(count);
      setArtti(true);
      if (donum) sfx("kutlama");
      else sfx("ovgu", { seri: 2 });
    }, 650);
    return () => clearTimeout(t);
  }, [count, donum]);

  const baslik = count <= 1 ? "Serin başladı!" : `${count} gün seri!`;
  const alt = donum
    ? `${count} gündür her gün buradasın. Maşallah!`
    : count <= 1
      ? "Her gün biraz çalışınca alev büyür."
      : "Bugünü de ekledin. Alev büyüyor.";

  return (
    <div className="fixed inset-0 z-[85] flex flex-col bg-background animate-fade-in" role="dialog" aria-label="Günlük seri">
      {artti && donum && <Konfeti adet={44} />}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6">
        <div className="relative">
          <Alev boy={artti ? 150 : 128} />
          <span
            key={gosterilen}
            className={cn(
              "absolute inset-x-0 bottom-[14%] text-center text-5xl font-extrabold tabular-nums text-[hsl(24_90%_30%)]",
              artti && "animate-sayi-cik",
            )}
          >
            {gosterilen}
          </span>
        </div>

        <h2 className="mt-4 text-center text-3xl font-extrabold tracking-tight text-[hsl(24_92%_45%)]">{baslik}</h2>
        <p className="mt-1 max-w-xs text-center text-base font-bold text-muted-foreground">{alt}</p>

        <div className="yuzey mt-8 w-full rounded-2xl px-3 py-4">
          <div className="grid grid-cols-7 gap-1">
            {hafta.map((g, i) => (
              <div key={g.ad} className="flex flex-col items-center gap-1.5">
                <span className={cn("text-[11px] font-extrabold", g.bugun ? "text-[hsl(24_92%_45%)]" : "text-muted-foreground")}>{g.ad}</span>
                <span
                  className={cn(
                    "grid h-8 w-8 place-items-center rounded-full",
                    g.aktif && "bg-[hsl(28_95%_54%)] text-white",
                    !g.aktif && g.bugun && "border-2 border-[hsl(28_95%_54%)]",
                    !g.aktif && !g.bugun && !g.gelecek && "bg-muted",
                    g.gelecek && "border-2 border-dashed border-border",
                    g.aktif && g.bugun && artti && "animate-tik-gel",
                  )}
                  style={g.aktif && g.bugun ? undefined : { animationDelay: `${i * 40}ms` }}
                >
                  {g.aktif && (!g.bugun || artti) && <Check className="h-4 w-4" strokeWidth={4} />}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md px-6 pb-8 pt-2">
        <button onClick={onDevam} className="tus tus-altin tus-kalin h-14 w-full rounded-2xl text-lg font-extrabold uppercase tracking-wide">
          Devam
        </button>
      </div>
    </div>
  );
}

/**
 * Alev — üç katman, her biri farklı tempoda titrer (`alev-dis/orta/ic`).
 * Emoji (🔥) DEĞİL: emoji her cihazda farklı çizilir ve içine sayı yazılamaz.
 */
function Alev({ boy }: { boy: number }) {
  return (
    <svg viewBox="0 0 120 124" width={boy} height={(boy * 124) / 120} aria-hidden className="transition-all duration-500 ease-out">
      <ellipse cx="60" cy="118" rx="30" ry="4" fill="hsl(28 60% 50% / 0.18)" />
      <path className="alev-dis" fill="hsl(22 92% 54%)"
        d="M60 6 C70 28 94 42 94 76 C94 101 79 117 60 117 C41 117 26 101 26 78 C26 61 35 50 44 42 C44 55 50 62 57 62 C52 43 54 23 60 6 Z" />
      <path className="alev-orta" fill="hsl(38 96% 56%)"
        d="M60 40 C67 56 84 66 84 88 C84 104 73 114 60 114 C47 114 36 104 36 90 C36 79 43 72 48 68 C49 77 54 82 59 82 C56 70 55 55 60 40 Z" />
      <path className="alev-ic" fill="hsl(48 100% 86%)"
        d="M60 70 C65 80 74 86 74 98 C74 107 68 112 60 112 C52 112 46 107 46 99 C46 91 53 85 60 70 Z" />
    </svg>
  );
}
