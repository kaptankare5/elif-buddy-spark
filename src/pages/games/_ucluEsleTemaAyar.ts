// ÜÇLÜ EŞLE — tema kimlikleri, seçim kaydı ve tahta çerçevesi (bileşenler `_ucluEsleTema.tsx`'te;
// ayrı dosya: hızlı yenileme bileşen dosyasında yalnız bileşen ister).
import type { CSSProperties } from "react";

export type TemaKimligi = "cayir" | "deniz" | "gece";

export const TEMALAR: ReadonlyArray<{ id: TemaKimligi; etiket: string; tr: string; en: string }> = [
  { id: "cayir", etiket: "A", tr: "Çayır", en: "Meadow" },
  { id: "deniz", etiket: "B", tr: "Deniz", en: "Sea" },
  { id: "gece", etiket: "C", tr: "Gece bahçesi", en: "Night garden" },
];

const TEMA_ANAHTARI = "tripleTema";

/** Varsayılan tema B (Deniz): kullanıcı üçünden en çok onu sevdi (27 Kasım 2026). Önce bölüme göre dönüyordu. */
export const VARSAYILAN_TEMA: TemaKimligi = "deniz";

/**
 * Elle seçilmiş tema (seçenek şeridinden); yoksa null.
 * ⚠️ sessionStorage: seçim yalnız bu oturumda geçerli; oturum bitince bölüme göre
 * dönen tema geri gelir (kalıcı kayıt dönüşü sonsuza dek kapatıyordu).
 */
export function seciliTemaOku(): TemaKimligi | null {
  try {
    const v = sessionStorage.getItem(TEMA_ANAHTARI);
    return TEMALAR.some((t) => t.id === v) ? (v as TemaKimligi) : null;
  } catch { return null; }
}

export function seciliTemaYaz(t: TemaKimligi): void {
  try { sessionStorage.setItem(TEMA_ANAHTARI, t); } catch { /* gizli kip */ }
}

/**
 * Seçenek şeridi yönetici hesabında hep (TripleMatchGame, `isAdmin`), başkasında yalnız `?secenek=1` adresinde görünür (geliştirmede de: her zaman açık
 * şerit tahtanın sağını örtüyordu; canlıda çocuk hiç görmez).
 */
export function secenekSeridiAcik(): boolean {
  try { return new URLSearchParams(window.location.search).get("secenek") === "1"; } catch { return false; }
}

/** Tahtanın çerçevesi + iç yüzeyi (sınıf değil stil: üç tema aynı öğede değişir). */
export function tahtaCercevesi(t: TemaKimligi): CSSProperties {
  switch (t) {
    case "cayir":
      return {
        border: "10px solid #8b5a2b",
        background:
          "repeating-linear-gradient(90deg, rgba(139,90,43,0.06) 0 2px, transparent 2px 22px), linear-gradient(180deg, #fbf1dc, #f1dfbb)",
        boxShadow: "inset 0 0 0 3px #c08a52, inset 0 6px 14px rgba(92,51,23,0.28), 0 10px 22px rgba(60,40,20,0.35)",
      };
    case "deniz":
      return {
        border: "10px solid #e8cfa6",
        background: "radial-gradient(circle at 50% 30%, #fffaf0, #f6e7c8 70%, #ecd5a8)",
        boxShadow: "inset 0 0 0 3px #f8e7cf, inset 0 6px 14px rgba(120,86,40,0.22), 0 10px 24px rgba(10,40,80,0.45)",
      };
    case "gece":
      return {
        border: "10px solid #5b21b6",
        background: "radial-gradient(circle at 50% 30%, #f5f3ff, #e9e3fb 70%, #ddd3f7)",
        boxShadow: "inset 0 0 0 3px #fbbf24, inset 0 6px 14px rgba(60,20,110,0.28), 0 10px 26px rgba(0,0,0,0.5)",
      };
  }
}
