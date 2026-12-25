import { useEffect, useState } from "react";

/**
 * Gömülü (iframe) oyunun açılış perdesi: Survival Academy ve Ray Koşusu kabukları kullanır.
 *
 * ⚠️ KIPIRTISIZ EKRAN "BOZULDU" SANILIYOR (kullanıcı, 17 Aralık 2026: "oyun bozuk mu değil mi anlayamıyorum"). Eski perde
 * duran bir resim ve tek satır yazıydı; yavaş bağlantıda paket inerken onlarca saniye hiçbir şey kıpırdamıyordu. Halka
 * döner (dönüş `transform` olduğu için işlemci meşgulken de sürer); uzun sürerse yazı "sürüyor" der (tek satır kalır).
 */

/** Çerçeve hiç yüklenmezse (yavaş bağlantıda paket hâlâ iniyor olabilir) hata ekranı bu sürede çıkar: son çare. */
export const GOMULU_ZAMAN_ASIMI_MS = 90_000;
/**
 * Çerçeve YÜKLENDİKTEN sonra (paketin kodu indi ve çalıştı, ya da inemedi) paket bu sürede "hazır" demezse hata ekranı
 * çıkar. Kodu inemeyen paket haber veremez (Ray Koşusu'nda haber veren satır içi betik yok); bu süre olmasa çocuk
 * "Yeniden dene"yi son çare süresinin sonunda görürdü. Paket geç de olsa "hazır" derse kabuk hatadan hazıra döner.
 */
export const GOMULU_YUK_SONRASI_MS = 20_000;
const UZUN_SURDU_MS = 10_000;

interface Props {
  durum: "loading" | "error";
  /** Oyunun resmi (🏕️, 🚂). */
  simge: string;
  /** Yüklenirken görünen tek satır (oyun diline göre çağıran seçer). */
  hazirlaniyor: string;
  en: boolean;
  /** Açılışın bitmiş payı (0..1): verilirse yüzde yazılır (haberini yollayan paket: Rüzgâr Rallisi). */
  oran?: number;
  tekrar: () => void;
}

export function GomuluPerde({ durum, simge, hazirlaniyor, en, oran, tekrar }: Props) {
  const [uzun, setUzun] = useState(false);
  useEffect(() => {
    if (durum !== "loading") return;
    const t = setTimeout(() => setUzun(true), UZUN_SURDU_MS);
    return () => { clearTimeout(t); setUzun(false); };
  }, [durum]);
  const hata = durum === "error";
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-950 p-6 text-center text-white" role={hata ? "alert" : "status"}>
      <span className="text-5xl" aria-hidden="true">{simge}</span>
      {!hata && (
        <span
          className="h-10 w-10 animate-spin rounded-full border-4 border-white/25 border-t-white motion-reduce:[animation-duration:2.4s]"
          aria-hidden="true"
          data-test="perde-halka"
        />
      )}
      <p className="font-bold">{hata
        ? (en ? "The game could not start. Please try again." : "Oyun başlatılamadı. Yeniden deneyebilirsin.")
        : uzun
          ? (en ? "Taking a little longer, still loading…" : "Biraz uzun sürdü, hâlâ yükleniyor…")
          : hazirlaniyor}</p>
      {!hata && oran !== undefined && (
        <p className="text-2xl font-extrabold tabular-nums" data-test="perde-yuzde">{en ? `${Math.round(oran * 100)}%` : `%${Math.round(oran * 100)}`}</p>
      )}
      {hata && (
        <button className="rounded-xl bg-emerald-600 px-5 py-3 font-bold" onClick={tekrar}>
          {en ? "Try again" : "Yeniden dene"}
        </button>
      )}
    </div>
  );
}
