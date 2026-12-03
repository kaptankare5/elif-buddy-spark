import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { sfx } from "@/lib/juice";
import type { SonucRaporu } from "@/lib/oyunSonucu";
import { Buddy } from "@/components/Buddy";
import { Konfeti } from "@/components/Konfeti";
import { oyunYazisi } from "@/pages/games/_shared";

/**
 * Skor SAYARAK yükselir (0 → skor, ~0.8 sn, yavaşlayarak). Aynı sayı bir
 * anda basılınca kart bir tabela gibi duruyor; sayan sayı "topladığın bu"
 * der (oyunların klasik sonuç ekranı ritmi). Hareket azaltmada doğrudan.
 */
function useSayac(hedef: number, ms = 800): number {
  const [deger, setDeger] = useState(() => {
    try {
      return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? hedef : 0;
    } catch { return hedef; }
  });
  useEffect(() => {
    if (deger === hedef) return;
    const t0 = performance.now();
    const bas = deger;
    let raf = 0;
    const tik = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      setDeger(Math.round(bas + (hedef - bas) * e));
      if (k < 1) raf = requestAnimationFrame(tik);
    };
    raf = requestAnimationFrame(tik);
    return () => cancelAnimationFrame(raf);
    // Yalnız hedef değişince yeniden say (deger her karede değişiyor).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hedef, ms]);
  return deger;
}

/**
 * OTURUM SONU KARTI — her oyunun aynı biçimde kapanması için.
 *
 * ⚠️ TEKRAR DÜĞMESİ BİRİNCİ VE BÜYÜK. Sonsuz koşu türünde tekrar oynama oranı
 * doğrudan yeniden başlamanın sürtünmesine bağlı — "onuncu ölümde cazip"
 * olmasının yarısı, yeniden başlamanın bedava olmasıdır.
 *
 * ⚠️ "REKORA 3 KALDI" CÜMLESİ KASITLI: oturumu ÇÖZÜLMEMİŞ bir hedefle bitirmek
 * geri dönüşü besliyor; bitişe yaklaşırken çaba artıyor (hedef gradyanı).
 *
 * ⚠️ İLK OYUNDA REKOR YAZISI YOK — kıyaslanacak bir şey yokken "rekor kırdın"
 * demek sonraki gerçek rekoru değersizleştirir (bkz. oyunSonucu.ts).
 */
export function OyunSonuKarti({
  baslik,
  skor,
  birim,
  rapor,
  onTekrar,
  onCik,
  ek,
}: {
  baslik?: string;
  skor: number;
  birim?: string;
  rapor: SonucRaporu | null;
  onTekrar: () => void;
  /** Verilmezse oyun listesine döner. */
  onCik?: () => void;
  /** Oyuna özel ek satır (ör. "12 harf bildin"). */
  ek?: React.ReactNode;
}) {
  const navigate = useNavigate();
  baslik ??= oyunYazisi("Oyun bitti", "Game over");
  birim ??= oyunYazisi("puan", "points");
  const cik = onCik ?? (() => navigate("/oyunlar"));
  const caldi = useRef(false);
  useEffect(() => {
    if (caldi.current) return;
    caldi.current = true;
    sfx(rapor?.rekor ? "seri" : "bitis");
  }, [rapor?.rekor]);

  const gosterilen = useSayac(skor);
  /**
   * ⚠️ REKORA KALAN ÇUBUKLA DA GÖSTERİLİR: "3 kaldı!" bir sayı, 5-8 yaşta
   * rakamı mesafeye çevirmek ayrı bir iş. Dolmaya yakın çubuk aynı bilgiyi
   * okumadan verir (hedef gradyanı — Koşusu'nun güç barıyla aynı gerekçe).
   * Yalnız "yüksek iyi" oyunlarda (`kalan` zaten yalnız orada hesaplanıyor).
   */
  const hedef = rapor?.kalan != null && rapor.oncekiEnIyi != null ? rapor.oncekiEnIyi + 1 : null;
  const doluluk = hedef ? Math.max(0.04, Math.min(1, skor / hedef)) : 0;
  // Maskot: rekorda kutlar, puansız oyunda cesaret verir — asla üzülmez.
  const poz = rapor?.rekor ? "celebrate" : skor > 0 ? "wave" : "encourage";

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-background/70 backdrop-blur-sm p-4">
      {rapor?.rekor && <Konfeti />}
      <div className="relative w-full max-w-xs rounded-3xl border-4 border-primary/40 bg-card px-6 pb-6 pt-14 text-center shadow-elegant animate-bounce-in">
        {/* Maskot kartın üst kenarına oturur — bitiş ekranı bir tabela değil
            bir an olsun; çocuk kendi arkadaşından sonucunu duyar. */}
        <div className="pointer-events-none absolute -top-14 left-1/2 -translate-x-1/2">
          <Buddy pose={poz} size={96} />
        </div>
        {rapor?.rekor && (
          <div className="mb-2 inline-block rounded-full bg-warning/20 px-3 py-1 text-xs font-extrabold text-warning animate-pop">
            🏆 {oyunYazisi("YENİ REKOR", "NEW RECORD")}
          </div>
        )}
        <div className="text-sm font-bold text-muted-foreground">{baslik}</div>

        <div className={cn(
          "mt-1 text-6xl font-extrabold leading-none tabular-nums",
          rapor?.rekor ? "text-warning" : "text-foreground",
        )}>
          {gosterilen}
        </div>
        <div className="text-xs font-bold text-muted-foreground">{birim}</div>

        {ek && <div className="mt-2 text-sm font-bold text-foreground">{ek}</div>}

        {rapor?.oncekiEnIyi !== null && rapor?.oncekiEnIyi !== undefined && (
          <div className="mt-3 text-sm font-bold text-muted-foreground">
            {rapor.rekor
              ? <>{oyunYazisi("eskisi", "was")} <b className="text-foreground">{rapor.oncekiEnIyi}</b></>
              : <>{oyunYazisi("rekorun", "your best")} <b className="text-foreground">{rapor.oncekiEnIyi}</b></>}
          </div>
        )}

        {rapor?.kalan != null && (
          <div className="mt-2">
            <div className="h-3 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-warning transition-[width] duration-700 ease-out"
                style={{ width: `${Math.round(doluluk * 100)}%` }}
              />
            </div>
            <div className="mt-1 text-sm font-extrabold text-primary">
              🏆 {oyunYazisi(`${rapor.kalan} kaldı!`, `${rapor.kalan} to go!`)}
            </div>
          </div>
        )}

        <button
          onClick={onTekrar}
          className={cn(
            "mt-5 w-full rounded-2xl bg-primary px-4 py-4 text-lg font-extrabold text-primary-foreground",
            "shadow-card transition-bouncy active:scale-95",
          )}
        >
          🔄 {oyunYazisi("Tekrar", "Play again")}
        </button>
        <button
          onClick={cik}
          className="mt-2 w-full rounded-2xl border-2 border-border bg-muted/40 px-4 py-2.5 text-sm font-extrabold text-muted-foreground transition-bouncy active:scale-95"
        >
          {oyunYazisi("Oyunlara dön", "Back to games")}
        </button>
      </div>
    </div>
  );
}
