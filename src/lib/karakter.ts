// 🧒 Çocuğun oyun karakteri: **Mim** (erkek) ya da başörtülü **Elif** (kız).
// Kullanıcı, 8 Aralık 2026: "ana karakteri o yeşil takkeli çocuk mu yapsak? Hatta bir de kadın karakter de
// seçebilelim… Kadınlar da başörtülü olsun" → "erkeğin adı Mim, kızın adı Elif olsun" → "koşu oyununa da ekle,
// uygulamaya ilk girdiğimizde bir karakter seçeriz".
//
// · Seçim uygulamaya İLK GİRİŞTE bir kez sorulur (`KarakterSecimPenceresi`, ana sayfa), Ayarlar'dan değişir.
//   Harf Çiftliği ve ElifBa Koşusu bu TEK seçimi okur.
// · YALNIZ GÖRÜNÜM: seviyeye, kayda, oyun kuralına dokunmaz. Öğrenciye özel anahtar (Hoca Modu).
// · Elif TESETTÜRLÜ: başörtüsü, uzun kol, bileğe inen bol etek — saç ve pantolon yok (bkz. CLAUDE.md "DİNÎ HASSASİYET").
// · Seçim penceresindeki resimler Harf Çiftliği modelinden üretilir: `node tools/karakterResim.mjs` (dev sunucusu açıkken).
import { useSyncExternalStore } from "react";
import { getActiveStudentScope } from "@/data/srs";

/** "kiz" kimliği kayıtta durur; ekrandaki adı "Elif". */
export type OyuncuGorunum = "mim" | "kiz";

export const OYUNCU_GORUNUMLERI: Record<OyuncuGorunum, { ad: string; adEn: string; resim: string }> = {
  mim: { ad: "Mim", adEn: "Mim", resim: "/karakter/mim.png" },
  kiz: { ad: "Elif", adEn: "Elif", resim: "/karakter/elif.png" },
};

/** Mim'in paleti (`components/Buddy.tsx` ve Bahçe ile aynı renkler). */
export const MIM_RENK = {
  ten: "#fcd9b8", sac: "#5a4632", gomlek: "#fdf6e8", yelek: "#1f7a58",
  takke: "#1f7a58", serit: "#e8b73c", pantolon: "#3f5b70",
} as const;

/** Elif'in paleti: Mim'in zümrüdüyle eş, örtüsü gül. */
export const KIZ_RENK = {
  ten: "#fcd9b8", basortu: "#ef7aa1", gomlek: "#fdf6e8", elbise: "#1f7a58",
} as const;

export const KARAKTER_OLAY = "elifba-karakter-degisti";

const KEY = () => {
  const s = getActiveStudentScope();
  return s ? `elifba-karakter-student-${s}-v1` : "elifba-karakter-v1";
};

/** Kayıtlı seçim; hiç seçilmediyse `null` (ana sayfa ilk girişte sorar, sorulana kadar Mim çizilir). */
export function oyuncuGorunumOku(): OyuncuGorunum | null {
  try {
    const v = localStorage.getItem(KEY());
    return v === "mim" || v === "kiz" ? v : null;
  } catch { return null; }
}

export function oyuncuGorunumYaz(g: OyuncuGorunum) {
  try { localStorage.setItem(KEY(), g); } catch { /* özel pencere */ }
  window.dispatchEvent(new Event(KARAKTER_OLAY));
}

/** Oyunlarda çizilecek görünüm (seçilmediyse Mim). */
export const oyuncuGorunumu = (): OyuncuGorunum => oyuncuGorunumOku() ?? "mim";

function abone(f: () => void) {
  window.addEventListener(KARAKTER_OLAY, f);
  window.addEventListener("storage", f);
  return () => { window.removeEventListener(KARAKTER_OLAY, f); window.removeEventListener("storage", f); };
}

/** Kayıtlı seçim (yoksa `null`); seçim değişince bileşeni yeniler. Öğrenci değişince çağıran yeniden okur. */
export function useKarakterSecimi(): OyuncuGorunum | null {
  return useSyncExternalStore(abone, oyuncuGorunumOku, () => null);
}
