// 🧒 Karakter seçimi: Mim ya da başörtülü Elif (`lib/karakter.ts`). Okuma bilmeyen çocuk RESİMDEN seçer; ad yalnız
// altta yazar. İki yerde kullanılır: ana sayfada ilk girişte açılan pencere ve Ayarlar'daki satır.
import { cn } from "@/lib/utils";
import { OYUNCU_GORUNUMLERI, oyuncuGorunumYaz, type OyuncuGorunum } from "@/lib/karakter";
import { playFeedback } from "@/lib/audio";

const SIRA: OyuncuGorunum[] = ["mim", "kiz"];

export function KarakterKartlari({ secili, onSec, kucuk }: {
  secili: OyuncuGorunum | null; onSec: (g: OyuncuGorunum) => void; kucuk?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {SIRA.map((g) => (
        <button
          key={g}
          type="button"
          data-karakter={g}
          aria-pressed={secili === g}
          onClick={() => onSec(g)}
          className={cn(
            "tus flex flex-col items-center rounded-3xl p-2",
            "tus-beyaz", secili === g && "outline outline-4 outline-offset-2 outline-emerald-600",
          )}
        >
          <img
            src={OYUNCU_GORUNUMLERI[g].resim}
            alt=""
            draggable={false}
            className={cn("object-contain", kucuk ? "h-20 w-20" : "h-36 w-36")}
          />
          <span className={cn("font-extrabold", kucuk ? "text-sm" : "text-xl")}>{OYUNCU_GORUNUMLERI[g].ad}</span>
        </button>
      ))}
    </div>
  );
}

/** İlk girişte (kayıtlı seçim yokken) ana sayfada açılır. Kapatma düğmesi yok: tek dokunuşla seçilir. */
export function KarakterSecimPenceresi({ onSecildi }: { onSecildi?: (g: OyuncuGorunum) => void }) {
  const sec = (g: OyuncuGorunum) => {
    oyuncuGorunumYaz(g);
    playFeedback(true);
    onSecildi?.(g);
  };
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="karakter-secim-baslik"
      data-karakter-secim=""
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4"
    >
      <div className="w-full max-w-sm rounded-3xl border-2 border-border bg-card p-5 text-center">
        <h2 id="karakter-secim-baslik" className="text-2xl font-extrabold text-foreground">Karakterini seç</h2>
        <p className="mb-4 mt-1 text-sm font-semibold text-muted-foreground">Oyunlarda bu karakterle oynayacaksın</p>
        <KarakterKartlari secili={null} onSec={sec} />
        <p className="mt-3 text-[11px] font-semibold text-muted-foreground">Sonra Ayarlar'dan değiştirebilirsin</p>
      </div>
    </div>
  );
}
