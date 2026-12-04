// 🖼️ KELİME ÇİFTLİĞİ — GÖRÜNTÜ KALİTESİ
//
// Kullanıcı (Kasım 2026, Honor 9X ekran görüntüsüyle): *"görsel acayip kötü, kenarlar…
// anti-aliasing mi çalışmıyor, yoksa düşük işlemcili olduğu için görselliği mi azaltıyor?
// S11 tablette iyiydi."* İkisi de doğruydu:
//  1) KENAR YUMUŞATMA (MSAA) telefonda KAPALIYDI — `mobilKalite()` onu yalnız masaüstünde
//     (dpr < 1.5) açıyor. Çiftlikte artık HER cihazda açık: telefon GPU'ları (Mali, Adreno)
//     görüntüyü küçük karolar hâlinde çip üstünde çizer, 4× MSAA çözümü o bellekte yapılır
//     (Arm: "4× MSAA, en az başarım etkisiyle"). Bloklu sahnede bütün kenar düz çizgi —
//     tırtık en çok burada görünüyor.
//  2) UYARLANIR ÇÖZÜNÜRLÜK 45 kare/sn altını "kasıyor" sayıp çözünürlüğü TABANA (1×) kadar
//     indiriyordu. Honor 9X'in ekranı 2.625× yoğun; 1× çizilen kare 2.6 kat büyütülünce hem
//     bulanık hem tırtıklı. Üstelik düşürmenin işe yarayıp yaramadığına bakılmıyordu:
//     darboğaz piksel değilse (JS, tarayıcı) görüntü bedavaya bozuluyordu. Bir çiftlik
//     oyunu için düzenli 30 kare/sn yeterli; "otomatik" 60'ı tutamayan telefonu düzenli
//     30'a kilitler ve kalan payı netliğe harcar (`_perf.ts` → `createSakinTempo`).
// Veli dilerse Görevler penceresinden elle seçer: Keskin (ekranın kendi yoğunluğu) ·
// Otomatik · Akıcı (60'a çalışır, gerekirse netliği feda eder — aksiyon türünün kuralı).

import { AKSIYON_TEMPOSU, createAdaptiveResolution, createSakinCozunurluk, type SakinTempo } from "./_perf";

export type GoruntuModu = "otomatik" | "keskin" | "akici";
export const GORUNTU_MODLARI: GoruntuModu[] = ["otomatik", "keskin", "akici"];
export const GORUNTU_BILGI: Record<GoruntuModu, { ad: string; adEn: string; ikon: string; aciklama: string; aciklamaEn: string }> = {
  otomatik: { ad: "Otomatik", adEn: "Auto", ikon: "🖼️", aciklama: "Net ve düzenli (60 ya da sabit 30)", aciklamaEn: "Clear and steady (60 or a fixed 30)" },
  keskin: { ad: "Keskin", adEn: "Sharp", ikon: "✨", aciklama: "Hep en net (zayıf telefonda 30)", aciklamaEn: "Always the clearest (30 on a weak phone)" },
  akici: { ad: "Akıcı", adEn: "Smooth", ikon: "💨", aciklama: "60'a çalışır (görüntü daha yumuşak)", aciklamaEn: "Tries for 60 (the picture is a little softer)" },
};

const ANAHTAR = "endlessmum-ciftlik-goruntu-v1";

export function goruntuModu(): GoruntuModu {
  try {
    const v = localStorage.getItem(ANAHTAR);
    if (v && (GORUNTU_MODLARI as string[]).includes(v)) return v as GoruntuModu;
  } catch { /* gizli pencere */ }
  return "otomatik";
}

const dinleyiciler = new Set<(m: GoruntuModu) => void>();
export function goruntuModuAyarla(m: GoruntuModu) {
  try { localStorage.setItem(ANAHTAR, m); } catch { /* yok say */ }
  for (const f of dinleyiciler) f(m);
}
export function goruntuDinle(f: (m: GoruntuModu) => void): () => void {
  dinleyiciler.add(f);
  return () => { dinleyiciler.delete(f); };
}

/**
 * Seçilen kipin kare hızı + çözünürlük denetçisi (Kasım 2026, kullanıcı: *"türüne göre
 * uygun FPS'i koy"*; gerekçe ve Google'ın ölçüleri `_perf.ts` → "TÜRE GÖRE KARE HIZI"):
 *  · Otomatik — SAKİN tür: 60'ı ekranın %70 netliğinde tutabiliyorsa 60; tutamıyorsa
 *    düzenli 30'a kilitlenir ve netliği ekranın kendi yoğunluğuna kadar çıkarır.
 *  · Keskin — netlik SABİT (ekranın yoğunluğu, en çok 3×); yalnız 60/30 seçilir.
 *  · Akıcı — AKSİYON tür: hep 60'a çalışır, gerekirse netlik 1×'e iner, 30'a kilitlenmez.
 */
export function goruntuKur(
  m: GoruntuModu, renderer: Parameters<typeof createAdaptiveResolution>[0],
  boyut: () => { w: number; h: number }, dpr: number,
): SakinTempo {
  const d = Math.max(1, dpr || 1);
  if (m === "akici") {
    const ar = createAdaptiveResolution(renderer, boyut, { min: 1, max: Math.min(1.5, d), ...AKSIYON_TEMPOSU });
    return { ...ar, kilit30: () => false };
  }
  if (m === "keskin") { const r = Math.min(d, 3); return createSakinCozunurluk(renderer, boyut, { min: r, max60: r, max30: r, dpr: d }); }
  return createSakinCozunurluk(renderer, boyut, { min: 1, max60: Math.min(2, d), max30: Math.min(3, d), dpr: d });
}

/** Oyun döngüsü saniyede bir yazar, Görevler penceresindeki düğme okur. */
export const goruntuCanli = { oran: 0, fps: 0, kilit30: false };
