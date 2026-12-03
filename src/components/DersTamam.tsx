import { useEffect } from "react";
import { Check, Timer } from "lucide-react";
import { Buddy } from "@/components/Buddy";
import { sfx } from "@/lib/juice";
import { sureYazisi, type TurDurum } from "@/lib/tur";

/**
 * DERS TAMAM — tur bitişi (ORTA kademe kutlama).
 *
 * Kutlama ölçeği (araştırma: docs/arastirma-duolingo-tasarim-2026-12-03.md):
 * KÜÇÜK = her doğru cevap (halka + Mim zıplar), ORTA = tur bitti (burası:
 * Mim dans eder, üç notalık "seri" sesi, konfeti YOK), BÜYÜK = konu bitti /
 * seri dönüm noktası (konfeti + kutlama çanı). Her turda konfeti yağarsa
 * konu bitişinin konfetisi bir şey ifade etmez.
 *
 * ⚠️ YARGI YOK: "8 doğru" yazar, "%80" ya da "2 yanlış" yazmaz. Başlık her
 * turda aynı sıcaklıkta — 3 doğruyla biten tur da bir derstir. Yanlışlar
 * zaten SRS'e yazıldı; burada onları hatırlatmak yalnız utandırır.
 */
export function DersTamam({ tur, onDevam, onKonuyaDon }: {
  tur: TurDurum;
  onDevam: () => void;
  onKonuyaDon: () => void;
}) {
  useEffect(() => { sfx("seri"); }, []);
  const sure = sureYazisi(Date.now() - tur.basla);

  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-background animate-fade-in" role="dialog" aria-label="Ders tamam">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6">
        <Buddy pose="dance" size={150} bob={false} className="animate-buddy-dance" />
        <h2 className="mt-4 text-center text-3xl font-extrabold tracking-tight text-primary">Ders tamam!</h2>
        <p className="mt-1 text-center text-base font-bold text-muted-foreground">Bir ders daha bitirdin.</p>

        <div className="mt-8 grid w-full grid-cols-2 gap-3">
          <Kutu baslik="Doğru" renk="altin" ikon={<Check className="h-5 w-5" strokeWidth={3.5} />} deger={String(tur.dogru)} />
          <Kutu baslik="Süre" renk="gok" ikon={<Timer className="h-5 w-5" strokeWidth={3} />} deger={sure} />
        </div>
      </div>

      <div className="mx-auto w-full max-w-md px-6 pb-8 pt-2">
        <button onClick={onDevam} className="tus tus-zumrut tus-kalin h-14 w-full rounded-2xl text-lg font-extrabold uppercase tracking-wide">
          Devam
        </button>
        <button onClick={onKonuyaDon} className="mt-3 h-11 w-full rounded-2xl text-sm font-extrabold uppercase tracking-wide text-muted-foreground">
          Konuya dön
        </button>
      </div>
    </div>
  );
}

function Kutu({ baslik, renk, ikon, deger }: { baslik: string; renk: "altin" | "gok"; ikon: React.ReactNode; deger: string }) {
  // Duolingo'nun istatistik kutusu: renkli başlık şeridi + içinde değer.
  // Renk ANLAM taşır: altın = başarı, gök = zaman.
  const serit = renk === "altin" ? "bg-[hsl(43_96%_56%)] text-[hsl(35_70%_16%)]" : "bg-[hsl(199_78%_46%)] text-white";
  const yazi = renk === "altin" ? "text-[hsl(36_88%_38%)]" : "text-[hsl(201_80%_32%)]";
  return (
    <div className={`overflow-hidden rounded-2xl ${serit} animate-scale-in`}>
      <div className="px-2 py-1.5 text-center text-xs font-extrabold uppercase tracking-wider">{baslik}</div>
      <div className={`m-[3px] mt-0 flex items-center justify-center gap-1.5 rounded-[13px] bg-card py-3 ${yazi}`}>
        {ikon}
        <span className="text-2xl font-extrabold tabular-nums">{deger}</span>
      </div>
    </div>
  );
}
