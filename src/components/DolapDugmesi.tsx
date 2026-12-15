// DOLAP DÜĞMESİ — Oyunlar sayfasında ve Parti'nin başlangıç ekranında (oyun SIRASINDA değil).
// Yeni parça açıldıysa köşede küçük kırmızı nokta (`yeniParcaVar`; dolap açılınca söner). Elif Ba'da kıyafet
// bedavadır: nokta herkeste yanar; fiyat, taç, teklif yok.
// ⚠️ three.js İÇE AKTARMAZ: Oyunlar sayfasının paketine 3B kütüphane girmesin (önizleme dolap sayfasındadır).
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Shirt } from "lucide-react";
import { DOLAP_OLAY, yeniParcaVar } from "@/lib/dolap";
import { KARAKTER_OLAY, oyuncuGorunumu } from "@/lib/karakter";
import { useStudents } from "@/lib/students";
import { ekranYazisi } from "@/pages/games/_shared";
import { cn } from "@/lib/utils";

export function DolapDugmesi({ geri, className }: { geri: string; className?: string }) {
  const { active } = useStudents();
  const [yeni, setYeni] = useState(false);
  useEffect(() => {
    const h = () => setYeni(yeniParcaVar(oyuncuGorunumu()));
    h();
    window.addEventListener(DOLAP_OLAY, h);
    window.addEventListener(KARAKTER_OLAY, h);
    return () => {
      window.removeEventListener(DOLAP_OLAY, h);
      window.removeEventListener(KARAKTER_OLAY, h);
    };
  }, [active?.id]);
  return (
    <Link
      to={`/oyunlar/dolap?geri=${encodeURIComponent(geri)}`}
      className={cn("relative inline-flex h-12 items-center gap-2 rounded-full px-5 text-sm font-extrabold tus tus-beyaz", className)}
    >
      <Shirt className="h-5 w-5 text-primary" />
      {ekranYazisi("Dolap", "Wardrobe")}
      {yeni && (
        <span
          className="absolute -right-1 -top-1 h-4 w-4 rounded-full border-2 border-white bg-destructive"
          aria-label={ekranYazisi("Yeni", "New")}
        />
      )}
    </Link>
  );
}
