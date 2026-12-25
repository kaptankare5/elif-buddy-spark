import { hareketKatsayisi } from "@/lib/gameFeel";

// Üçlü Eşle: dokunulan taş tepsideki yerine UÇAR (türün imza hareketi, `docs/game-feel.md`).
//
// ⚠️ Yalnız GÖRÜNÜŞ: oyun durumu (tepsi, tahta, eşleşme) dokunuş anında değişir; uçuş onu beklemez.
// Hızlı dokunan çocuğun hamlesi gecikmez, eşleşme ve kayıt mantığı aynı kalır. Uçuş, taşın
// kopyasını sabit konumda çizip DOM'da canlandırır (konum her karede React'e yazılmaz).

/** Uçuş süresi (ms). Kısa: dokunuşla tepsi arasındaki bağı göstermeye yeter, oyunu yavaşlatmaz. */
export const UCUS_MS = 240;

export type Kutu = { left: number; top: number; width: number; height: number };

/** Kaynaktan hedefe giden kopyanın dönüşüm adımları (sol üst köşe sabit; ortada hafif yükselip büyür). */
export function ucusAdimlari(kaynak: Kutu, hedef: Kutu, hareket = 1): string[] {
  const dx = hedef.left - kaynak.left;
  const dy = hedef.top - kaynak.top;
  const s = kaynak.width > 0 ? hedef.width / kaynak.width : 1;
  // Az hareket isteyen cihazda (`hareket` < 1) yay ve büyüme kısılır; düz çizgiye yaklaşır.
  const ortaS = (1 + s) / 2 * (1 + 0.08 * hareket);
  const yukari = Math.min(40, Math.abs(dy) * 0.15) * hareket;
  return [
    "translate(0px, 0px) scale(1)",
    `translate(${dx / 2}px, ${dy / 2 - yukari}px) scale(${ortaS})`,
    `translate(${dx}px, ${dy}px) scale(${s})`,
  ];
}

/**
 * `yuz` (tahtadaki taşın yüzü) kopyalanıp `hedef` tepsi gözüne uçurulur.
 * `eslesme`: taş üçlüyü tamamlıyor; konunca kaybolur (öbür ikisi tepsiden dokunuş anında kalktı).
 * Hızlı dokunuşta tepsi sıkışırsa kopya bir an eski göze gidebilir; en çok bir uçuş süresi sürer, kalıcı değildir.
 * Eşleşme yoksa hedef göz uçuş bitene dek görünmez, konunca küçük bir "tık" yapar.
 */
export function tasUcur(yuz: HTMLElement | null, hedef: HTMLElement | null, eslesme: boolean): void {
  if (!yuz || !hedef || typeof yuz.animate !== "function") return;
  const k = yuz.getBoundingClientRect();
  const h = hedef.getBoundingClientRect();
  if (k.width === 0 || h.width === 0) return;

  const kopya = yuz.cloneNode(true) as HTMLElement;
  // Sallanma ve ipucu nabzı iç katmanda durur; kopyada yeniden başlayıp uçuşu titretmesin.
  for (const el of [kopya, ...kopya.querySelectorAll<HTMLElement>("*")]) el.classList.remove("animate-pulse", "ue-salla");
  kopya.setAttribute("aria-hidden", "true");
  Object.assign(kopya.style, {
    position: "fixed", left: `${k.left}px`, top: `${k.top}px`, width: `${k.width}px`, height: `${k.height}px`,
    margin: "0", zIndex: "90", pointerEvents: "none", transformOrigin: "0 0", filter: "none",
  });
  document.body.appendChild(kopya);

  // ⚠️ prefers-reduced-motion: hareket KISILIR, sıfırlanmaz (`oyun-ortak.md`).
  const hareket = hareketKatsayisi();
  const adim = ucusAdimlari(k, h, hareket);
  const kare: Keyframe[] = [
    { transform: adim[0], opacity: 1 },
    { transform: adim[1], opacity: 1, offset: 0.45 },
    { transform: adim[2], opacity: 1 },
  ];
  if (eslesme) kare.push({ transform: `${adim[2]} scale(1.25)`, opacity: 0 });

  const anim = kopya.animate(kare, {
    duration: (eslesme ? UCUS_MS + 140 : UCUS_MS) * (hareket < 1 ? 0.6 : 1),
    easing: "cubic-bezier(.25,.8,.3,1)",
    fill: "forwards",
  });
  // Göz ancak uçuş KURULDUKTAN sonra gizlenir: kurulamazsa göz gizli kalmasın.
  if (!eslesme) hedef.style.visibility = "hidden";
  const bitir = () => {
    kopya.remove();
    if (!eslesme) {
      hedef.style.visibility = "";
      hedef.animate?.([{ transform: "scale(1.15)" }, { transform: "scale(1)" }], { duration: 140, easing: "ease-out" });
    }
  };
  anim.onfinish = bitir;
  anim.oncancel = bitir;
}
