// "BÜYÜĞÜNE GÖSTER" — çocuk Pro konusuna dokununca açılan pencere.
//
// ⚠️ ÇOCUK FİYAT GÖRMEZ: kilitli konuya dokunan çocuk eskiden doğrudan satın
// alma ekranına düşüyordu — okuyamadığı fiyatlar, anlamadığı paketler, bir
// çıkmaz. Çocuk uygulamalarında satın alma fırsatı yalnız veli kapısının
// arkasındaki ayrı bir alanda olabilir (Apple App Review 1.3). Artık önce bu
// pencere: maskot + konu + kilit + tek cümle + BÜYÜK "Tamam".
// ⚠️ BÜYÜK DÜĞME ÇOCUĞUN ÇIKIŞIDIR. Pro'ya giden yol küçük, yazılı ve
// ardında veli kapısı var (Paywall kapıyı kendisi kuruyor).
// ⚠️ BASKI YOK: maskot üzülmez, "hemen iste" demez (Radesky ve ark. 2022,
// parasosyal baskı). Bilgi verir, o kadar.
import { useNavigate } from "react-router-dom";
import { ekranYazisi } from "@/pages/games/_shared";

const TUR_EN = { konu: "topic", oyun: "game", "bölüm": "level", pist: "track" } as const;
import { Buddy } from "./Buddy";
import { PRO_ADI } from "@/lib/premium";

/**
 * Tek pencere, dört yer: kilitli KONU (ders sayfası), kilitli kavram OYUNU
 * (Oyunlar sayfası), kilitli BÖLÜM ya da PİST (3B oyunların seçme ekranı).
 * `hedef` = veli yolunun gideceği Pro ekranı adresi (bağlamıyla).
 */
export function BuyugunuCagir({ acik, tur, emoji, baslik, hedef, onKapat }: {
  acik: boolean;
  tur: "konu" | "oyun" | "bölüm" | "pist";
  emoji: string;
  baslik: string;
  hedef: string;
  onKapat: () => void;
}) {
  const navigate = useNavigate();
  if (!acik) return null;
  return (
    <div
      className="fixed inset-0 z-[130] flex items-end justify-center bg-foreground/40 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onKapat}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ekranYazisi(`${baslik} — ${PRO_ADI} üyelikle açılır`, `${baslik} — opens with ${PRO_ADI}`)}
        className="w-full animate-bounce-in rounded-t-3xl border-2 border-gold/40 bg-card p-5 pb-8 text-center shadow-elegant sm:max-w-sm sm:rounded-3xl sm:pb-5"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
      >
        <div className="flex items-end justify-center gap-1">
          <Buddy pose="point" size={84} />
          <span className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gold/15 text-4xl">
            {emoji}
            <span className="absolute -bottom-2 -right-2 rounded-full bg-card text-2xl leading-none shadow-soft">🔒</span>
          </span>
        </div>
        <h2 className="mt-2 text-xl font-extrabold text-foreground">{baslik}</h2>
        <p className="mx-auto mb-5 mt-1 max-w-xs text-sm font-bold text-muted-foreground">
          {ekranYazisi(`Bu ${tur} ${PRO_ADI} üyelikle açılıyor. Bir büyüğüne göster! 👑`, `This ${TUR_EN[tur]} opens with ${PRO_ADI}. Show it to a grown-up! 👑`)}
        </p>
        <button
          onClick={onKapat}
          autoFocus
          className="w-full rounded-2xl bg-primary py-4 text-lg font-extrabold text-primary-foreground shadow-soft transition-bouncy active:scale-95"
        >
          👍 {ekranYazisi("Tamam", "OK")}
        </button>
        <button
          onClick={() => navigate(hedef)}
          className="mt-3 w-full py-2 text-xs font-extrabold text-muted-foreground underline underline-offset-4"
        >
          {ekranYazisi("Büyükler için: paketleri gör", "For grown-ups: see the plans")}
        </button>
      </div>
    </div>
  );
}
