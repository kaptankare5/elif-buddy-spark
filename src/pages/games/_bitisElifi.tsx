import { useEffect, useState, type ReactNode } from "react";
import { oyunSecimi, oyuncuKarakteri } from "@/lib/dolap";
import { OYUNCU_GORUNUMLERI } from "@/lib/karakter";
import { karakterResimleri } from "./_dolapOnizleme";

/**
 * Bitişte çocuk Elif'i seçtiyse maskot Mim yerine KENDİ Elif'i (dolaptaki kıyafetiyle; Parti ve Yarış); ilk üçte kolları havada.
 * Çizilemezse sabit resmi. Mim seçildiyse `undefined` (maskot çizilir). `sira`: yarış bitmediyse `undefined`.
 */
export function useBitisElifi(sira: number | undefined): ReactNode | undefined {
  const [resim, setResim] = useState<string | null>(null);
  useEffect(() => {
    if (sira === undefined || oyunSecimi() !== "kiz") { setResim(null); return; }
    let r = "";
    try { r = karakterResimleri([oyuncuKarakteri()], { boy: 300, kutla: sira <= 3 })[0] ?? ""; } catch { /* WebGL yok */ }
    setResim(r || OYUNCU_GORUNUMLERI.kiz.resim);
  }, [sira]);
  if (sira === undefined || oyunSecimi() !== "kiz") return undefined;
  return resim ? <img src={resim} alt="" draggable={false} data-test="bitis-elif" className="h-[120px] w-[120px]" /> : <div className="h-[120px] w-[120px]" />;
}
