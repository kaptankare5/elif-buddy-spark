// 🧕 SONUÇ VE KUTLAMA EKRANLARININ KAHRAMANI: çocuk Elif'i seçtiyse KENDİ Elif'i (dolaptaki kıyafeti ve örtüsüyle), Mim'i
// seçtiyse maskot Mim (`Buddy`). Kullananlar: `OyunSonuKarti`, `_yarisBitis`, `_bolumKutlama`.
// ⚠️ three.js TEMBEL yüklenir: sonuç kartı 2B oyunlarda da var, onların paketine 3B kitaplık binmesin.
import { useEffect, useState } from "react";
import { Buddy, type BuddyPose } from "@/components/Buddy";
import { oyunSecimi, oyuncuKarakteri } from "@/lib/dolap";
import { OYUNCU_GORUNUMLERI } from "@/lib/karakter";
import { cn } from "@/lib/utils";

export function OyuncuKahraman({ pose, size, bob, className }: { pose: BuddyPose; size: number; bob?: boolean; className?: string }) {
  const elif = oyunSecimi() === "kiz";
  const kutla = pose === "celebrate" || pose === "dance";   // kollar havada
  const [resim, setResim] = useState("");
  useEffect(() => {
    if (!elif) return;
    let birakildi = false;
    void import("@/pages/games/_dolapOnizleme")
      .then((m) => m.karakterResimleri([oyuncuKarakteri()], { boy: 300, kutla })[0] ?? "")
      .catch(() => "")                                        // WebGL ya da paket yok: sabit resim
      .then((r) => { if (!birakildi) setResim(r || OYUNCU_GORUNUMLERI.kiz.resim); });
    return () => { birakildi = true; };
  }, [elif, kutla]);
  if (!elif) return <Buddy pose={pose} size={size} bob={bob} className={className} />;
  const boy = Math.round(size * 1.25);                        // Buddy'nin boyu kadar
  return (
    <div className={cn("flex justify-center", className)} style={{ width: boy, height: boy }}>
      {resim && <img src={resim} alt="" draggable={false} data-test="kahraman-elif" className="h-full w-full object-contain" />}
    </div>
  );
}
