// 🪵 Kelime Çiftliği: bütün pencerelerin ortak kabuğu (ahşap tabela). `CiftlikGame.tsx`ten ayrıldı (22 Aralık 2026).
import type { ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { M3 } from "./_ciftlikMetin3";
import { getGameLang } from "./_shared";

/**
 * `altKayar`: alt bölüm bir iş düğmesi değil AYAR yığını (Görevler penceresi). 📱 Yatay telefonda (kısa ekran) sabit
 * durursa listeye yer kalmıyordu: 844×390'da Görevler penceresinde tek görev bile görünmüyordu (gözle denetim, 22 Aralık
 * 2026). Kısa ekranda alt bölüm listeyle birlikte kayar, uzun ekranda yerinde durur.
 */
export function PencereKabugu({ baslik, children, alt, altKayar, kapat }: { baslik: ReactNode; children: ReactNode; alt?: ReactNode; altKayar?: boolean; kapat?: () => void }) {
  return (
    <div className="absolute inset-0 z-20 flex items-end justify-center bg-black/35 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:items-center">
      {/*
        🪵 OYUN PENCERESİ (kullanıcı: *"UI aşırı berbat, internet sitesi gibi; oyuna özel yap"*). Beyaz kenarlı
        yuvarlak kart bir web formuna benziyordu. Artık ahşap çerçeveli bir tabela: üstte çivili tahta başlık,
        içi parşömen; satırlar envanter yuvası, düğmeler basılan kalın tuş. Bütün pencereler bu kabuğu kullanır.
      */}
      <div className="ciftlik-kart flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden [@media(max-height:460px)]:max-h-[calc(100dvh-1.75rem)] rounded-[1.7rem] border-[5px] border-[#5b3716] bg-[#8a5a2e] p-[5px] shadow-[0_8px_0_#3a220d,0_18px_28px_rgba(0,0,0,0.5)]">
        <div className="relative flex items-center justify-between gap-2 rounded-t-[1.05rem] border-b-4 border-[#4a2c10] bg-gradient-to-b from-[#b9773b] to-[#8a5326] px-4 py-2.5">
          {/* çiviler */}
          <span className="pointer-events-none absolute left-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#3a220d]/70" />
          <span className="pointer-events-none absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#3a220d]/70" />
          <h2 className="text-lg font-extrabold text-[#fff3d0] [text-shadow:0_2px_0_rgba(58,34,13,0.75)] [&_span]:!text-[#ffe08a]">{baslik}</h2>
          {kapat && (
            <button onClick={kapat} aria-label={getGameLang() === "en" ? M3.kapat.en : M3.kapat.tr} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-b-4 border-[#8f241b] bg-[#e2513f] text-white shadow-[0_2px_0_rgba(0,0,0,0.25)] active:translate-y-0.5 active:border-b-2"><X className="h-5 w-5" strokeWidth={3.5} /></button>
          )}
        </div>
        <div data-pencere-govde="" className={cn("flex min-h-0 flex-1 flex-col", altKayar && "[@media(max-height:460px)]:block [@media(max-height:460px)]:overflow-y-auto")}>
          <div className={cn("min-h-0 flex-1 overflow-y-auto bg-[#fbeecb] px-3.5 py-3", altKayar && "[@media(max-height:460px)]:overflow-visible", "[background-image:radial-gradient(rgba(140,100,50,0.09)_1px,transparent_1.4px)] [background-size:9px_9px]")}>{children}</div>
          {alt && <div className="rounded-b-[1.05rem] border-t-4 border-[#d9b877] bg-[#f3dfb0] px-3.5 py-3">{alt}</div>}
          {!alt && <div className="h-2 rounded-b-[1.05rem] bg-[#fbeecb]" />}
        </div>
      </div>
    </div>
  );
}
