/**
 * 🔊 Düğme etiketini okuyan küçük dokunma alanı (İngilizce kip; `_ciftlikDugmeSes.ts`). Kelime kartındaki 🔊 gibi
 * `playItem` ile çalar (kayıt manifestte). Otomatik değil: çocuk kendisi basar.
 *
 * ⚠️ Büyük düğmenin İÇİNDE DEĞİL, yanında (kardeş) durur ve basışı YUTAR: eylem düğmesi `onPointerDown` ile iş
 * yapıyor; 🔊'ye basmak o işi tetiklememeli, tuvale de geçip yürütmemeli.
 */
import type { PointerEvent as RPointerEvent, MouseEvent as RMouseEvent } from "react";
import { playItem } from "@/lib/audio";
import { cn } from "@/lib/utils";
import { dugmeSesMetni } from "./_ciftlikDugmeSes";

export function DugmeSesDugmesi({ etiket, className, ad }: { etiket: string; className?: string; ad?: string }) {
  const metin = dugmeSesMetni(etiket);
  if (!metin) return null;
  const yut = (e: RPointerEvent | RMouseEvent) => { e.preventDefault(); e.stopPropagation(); };
  return (
    <button
      type="button"
      data-dugme-ses={ad ?? ""}
      aria-label={`Listen: ${metin}`}
      onPointerDown={(e) => { yut(e); void playItem({ id: `dugme:${metin}`, label: metin, speech: metin, lang: "en" }); }}
      onPointerUp={yut}
      onClick={yut}
      className={cn(
        "pointer-events-auto flex h-10 w-10 touch-none items-center justify-center rounded-full border-[3px] border-white bg-sky-100 text-lg shadow-card active:scale-90",
        className,
      )}
    >🔊</button>
  );
}
