// VELİ KAPISI — yetişkinin bir bakışta çözeceği, RAKAMLA yazılmış iki basamaklı toplama ("12 + 5 = ?").
// Endless Mum'daki kapının zorluğu (kullanıcı kararı orada 8 Aralık 2026: "ebeveyn sorularını yazıyla değil
// sayıyla yaz. aşırı da zor olmasın"; Elif Ba'ya 22 Aralık 2026'da alındı). Eskiden 4-9 + 4-9 soruyordu (toplam
// 8-18): 7 yaşındaki çocuk çözebiliyordu. Sonuç 13-21 arası, kafadan hemen bulunur.
// ⚠️ Yanlış cevapta SORU DEĞİŞİR, üç yanlışta kapı 10 sn bekletir (`lib/veliKapisi.ts`): sayı deneyerek geçilmesin.
// Endless Mum'daki "geçilen kapı kısa süre hatırlanır" kısmı alınmadı: o, Pro ödeme zinciri içindir; Elif Ba'da
// satın alma yok, hatırlama yalnız sonraki kapıyı çocuğa açık bırakırdı.
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ShieldCheck, X } from "lucide-react";
import { kapiBeklemesi, kapiGecildi, kapiYanlis, veliSorusu } from "@/lib/veliKapisi";

interface Props {
  open: boolean;
  onPass: () => void;
  onCancel: () => void;
  title?: string;
  /** Kapının NEYİ açtığını yetişkine anlatan kısa not (isteğe bağlı). */
  aciklama?: ReactNode;
}

/** Kapı yalnız açıkken çizilir: nasıl kapanırsa kapansın yazılan, hata ve soru bir sonraki açılışa kalmaz. */
export function ParentGate({ open, ...kapi }: Props) {
  return open ? <AcikKapi {...kapi} /> : null;
}

function AcikKapi({ onPass, onCancel, title = "Ebeveyn Doğrulaması", aciklama }: Omit<Props, "open">) {
  const [soru, setSoru] = useState(() => veliSorusu());
  const [v, setV] = useState("");
  const [yanlisSayisi, setYanlisSayisi] = useState(0);
  const [hata, setHata] = useState(false);
  const [bekleme, setBekleme] = useState(kapiBeklemesi);
  const pencere = useRef<HTMLDivElement>(null);
  const kutu = useRef<HTMLInputElement>(null);
  const kimlik = useId();
  const bekliyor = bekleme > 0;

  // Açılınca odak kutuya, kapanınca kapıyı açan düğmeye. ⚠️ Layout etkisi: kapanışta odak, ardından açılan
  // onay penceresi kendi odağını almadan ÖNCE geri verilir (yoksa odağı ondan çalardı).
  useLayoutEffect(() => {
    const onceki = document.activeElement;
    kutu.current?.focus();
    return () => { if (onceki instanceof HTMLElement) onceki.focus({ preventScroll: true }); };
  }, []);

  useEffect(() => {
    if (!bekliyor) return;
    const t = setInterval(() => setBekleme(kapiBeklemesi()), 250);
    return () => clearInterval(t);
  }, [bekliyor]);

  // Escape kapatır, Tab pencerede döner. Belgede ve yakalama aşamasında dinlenir: odak pencerenin dışına düşmüşse de
  // çalışsın, arkadaki oyunun Escape'i ayrıca tetiklenmesin.
  useEffect(() => {
    const tus = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); onCancel(); return; }
      if (e.key !== "Tab" || !pencere.current) return;
      const duraklar = [...pencere.current.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled), a[href]")];
      const ilk = duraklar[0];
      const son = duraklar[duraklar.length - 1];
      const odak = document.activeElement;
      const disarida = !pencere.current.contains(odak);
      if (e.shiftKey && (disarida || odak === ilk)) { e.preventDefault(); son?.focus(); }
      else if (!e.shiftKey && (disarida || odak === son)) { e.preventDefault(); ilk?.focus(); }
    };
    document.addEventListener("keydown", tus, true);
    return () => document.removeEventListener("keydown", tus, true);
  }, [onCancel]);

  const submit = () => {
    kutu.current?.focus();
    if (kapiBeklemesi() > 0 || v === "") return; // boş kutu yanlış sayılmaz
    if (parseInt(v, 10) === soru.cevap) {
      setV(""); setHata(false);
      kapiGecildi();
      onPass();
    } else {
      setV(""); setHata(true);
      setYanlisSayisi((n) => n + 1);
      setBekleme(kapiYanlis());
      setSoru(veliSorusu(soru.cevap));
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-background/80 backdrop-blur flex items-center justify-center p-4">
      <div
        ref={pencere}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${kimlik}-baslik`}
        aria-describedby={`${kimlik}-aciklama`}
        className="w-full max-w-sm rounded-3xl bg-card border-4 border-primary/30 shadow-elegant p-6"
      >
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="h-6 w-6 text-primary" aria-hidden="true" />
          <h2 id={`${kimlik}-baslik`} className="text-lg font-extrabold flex-1">{title}</h2>
          <button type="button" onClick={onCancel} aria-label="Kapat" className="p-1 rounded-full hover:bg-muted"><X className="h-5 w-5" /></button>
        </div>
        <div id={`${kimlik}-aciklama`}>
          {aciklama && <div className="mb-3 text-xs font-semibold leading-snug text-foreground">{aciklama}</div>}
          <p className="text-xs text-muted-foreground mb-4">
            Bu bölüm yetişkinler içindir. Sonucu yazın:
          </p>
        </div>
        {bekliyor ? (
          <div role="timer" className="text-center text-3xl font-extrabold mb-3 tabular-nums">{bekleme} sn</div>
        ) : (
          <div id={`${kimlik}-soru`} className="text-center text-3xl font-extrabold mb-3 tabular-nums" dir="ltr">{soru.metin} = ?</div>
        )}
        {/* Beklerken `disabled` değil `readOnly`: kapalı kutu odağı düşürürdü. */}
        <input
          ref={kutu}
          inputMode="numeric"
          autoComplete="off"
          value={v}
          readOnly={bekliyor}
          onChange={(e) => { setV(e.target.value.replace(/\D/g, "")); setHata(false); }}
          onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
          className="w-full rounded-xl border-2 border-border bg-background p-3 text-center text-xl font-bold read-only:opacity-50"
          placeholder="cevap"
          aria-label="Cevap"
          aria-describedby={bekliyor ? undefined : `${kimlik}-soru`}
          aria-invalid={hata}
        />
        {/* `key`: aynı yazı ikinci kez çıkınca da ekran okuyucu okusun. */}
        {bekliyor ? (
          <div key="bekle" role="alert" className="text-xs text-destructive mt-2 text-center font-bold">Çok yanlış oldu, biraz bekleyin.</div>
        ) : hata && (
          <div key={yanlisSayisi} role="alert" className="text-xs text-destructive mt-2 text-center font-bold">Olmadı — yeni soru geldi.</div>
        )}
        <button
          type="button"
          onClick={submit}
          disabled={bekliyor}
          className="mt-4 w-full rounded-2xl bg-primary text-primary-foreground py-3 font-extrabold disabled:opacity-50"
        >
          Doğrula
        </button>
      </div>
    </div>
  );
}
