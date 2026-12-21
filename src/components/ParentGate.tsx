// VELİ KAPISI — yetişkinin bir bakışta çözeceği, RAKAMLA yazılmış iki basamaklı toplama ("12 + 5 = ?").
// Endless Mum'daki kapının aynısı (kullanıcı kararı orada 8 Aralık 2026: "ebeveyn sorularını yazıyla değil
// sayıyla yaz. aşırı da zor olmasın"; Elif Ba'ya 22 Aralık 2026'da alındı). Eskiden 4-9 + 4-9 soruyordu (toplam
// 8-18): 7 yaşındaki çocuk çözebiliyordu. Sonuç 13-21 arası, kafadan hemen bulunur.
// ⚠️ Yanlış cevapta SORU DEĞİŞİR — aynı soruda rastgele sayı denemek sonunda tutar.
// Endless Mum'daki "geçilen kapı kısa süre hatırlanır" kısmı alınmadı: o, Pro ödeme zinciri içindir; Elif Ba'da
// satın alma yok, hatırlama yalnız sonraki kapıyı çocuğa açık bırakırdı.
import { useMemo, useState, type ReactNode } from "react";
import { ShieldCheck, X } from "lucide-react";

/** Rakamla verilen kolay toplama: sonuç 13-21 arasında. */
function veliSorusu(rastgele: () => number = Math.random) {
  const a = 10 + Math.floor(rastgele() * 5);
  const b = 3 + Math.floor(rastgele() * 5);
  return { a, b, metin: `${a} + ${b}`, cevap: a + b };
}

interface Props {
  open: boolean;
  onPass: () => void;
  onCancel: () => void;
  title?: string;
  /** Kapının NEYİ açtığını yetişkine anlatan kısa not (isteğe bağlı). */
  aciklama?: ReactNode;
}

export function ParentGate({ open, onPass, onCancel, title = "Ebeveyn Doğrulaması", aciklama }: Props) {
  const [deneme, setDeneme] = useState(0);
  // `open` ve `deneme` bilerek bağımlılık: her açılışta ve her yanlışta yeni soru.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const soru = useMemo(() => veliSorusu(), [open, deneme]);
  const [v, setV] = useState("");
  const [err, setErr] = useState(false);

  if (!open) return null;
  const submit = () => {
    if (parseInt(v, 10) === soru.cevap) { setV(""); setErr(false); onPass(); }
    else { setV(""); setErr(true); setDeneme((d) => d + 1); }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-background/80 backdrop-blur flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-card border-4 border-primary/30 shadow-elegant p-6">
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="h-6 w-6 text-primary" />
          <h2 className="text-lg font-extrabold flex-1">{title}</h2>
          <button onClick={onCancel} aria-label="Kapat" className="p-1 rounded-full hover:bg-muted"><X className="h-5 w-5" /></button>
        </div>
        {aciklama && <div className="mb-3 text-xs font-semibold leading-snug text-foreground">{aciklama}</div>}
        <p className="text-xs text-muted-foreground mb-4">
          Bu bölüm yetişkinler içindir. Sonucu yazın:
        </p>
        <div className="text-center text-3xl font-extrabold mb-3 tabular-nums" dir="ltr">{soru.metin} = ?</div>
        <input
          inputMode="numeric"
          autoFocus
          value={v}
          onChange={(e) => { setV(e.target.value.replace(/\D/g, "")); setErr(false); }}
          onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
          className="w-full rounded-xl border-2 border-border bg-background p-3 text-center text-xl font-bold"
          placeholder="cevap"
          aria-label="Cevap"
        />
        {err && <div className="text-xs text-destructive mt-2 text-center font-bold">Olmadı — yeni soru geldi.</div>}
        <button
          onClick={submit}
          className="mt-4 w-full rounded-2xl bg-primary text-primary-foreground py-3 font-extrabold"
        >
          Doğrula
        </button>
      </div>
    </div>
  );
}
