// MASKOT PALETLERİ — "Mimi" (kız kedi) ve "Pamuk" (erkek kedi).
//
// ⚠️ BİLEŞEN DOSYASINDA DURAMAZ: `Buddy.tsx` bir bileşen dosyası ve sabit
// dışa aktarınca eslint `react-refresh/only-export-components` uyarıyor —
// haklı, çünkü Vite o dosyayı değiştirince Fast Refresh yerine TAM YENİLEME
// yapıyor. Ayrıca paleti üç yer okuyor: SVG maskot, Bahçe'nin kanvas
// karşılığı ve Ayarlar'daki seçim kartları.
/**
 * İKİ MASKOT — "Mimi" (kız) ve "Pamuk" (erkek).
 *
 * ⚠️ KULLANICI TESPİTİ: "kedi iyi de cinsiyeti kadın gibi; bir de erkek kedi
 * olsun, seçebilsin". Ayrım YALNIZ renkten gelmiyor — 3-8 yaşta renk kodu
 * tek başına zayıf ve klişe: Mimi'nin fiyonku, Pamuk'un papyonu var, kürk
 * deseni de ayrı (tekir ↔ beyaz-gri smokin). Silüetten okunuyor.
 *
 * ⚠️ ESKİ ZÜMRÜT YELEK CANSIZDI (kullanıcı: "kedi yeşil elbise falan çok
 * cansız, onları değiştir, çocukların ilgisini çeksin"). Yeni giysiler
 * DOYGUN ve KONTRASTLI: mor-turkuaz (Mimi) ve turkuaz-turuncu (Pamuk).
 * Marka rengi (zümrüt) uygulamanın kendi arayüzünde zaten her yerde;
 * maskotun ondan ayrışması onu ÖNE ÇIKARIYOR.
 */
import { getSettings } from "@/lib/settings";

export interface MaskotPalet {
  ad: string;
  kurk: string; kurkKoyu: string; karin: string;
  giysi: string; giysiKoyu: string; suslu: string;
  burun: string;
}

export const MASKOTLAR: Record<"kiz" | "erkek" | "yok", MaskotPalet> = {
  // Kız: turuncu tekir + mor tulum, turkuaz kuşak, pembe fiyonk.
  kiz: {
    ad: "Mimi",
    kurk: "#f7a83f", kurkKoyu: "#dd8420", karin: "#fff2dc",
    giysi: "#8b5cf6", giysiKoyu: "#6d34d6", suslu: "#22d3ee",
    burun: "#f0788f",
  },
  // Erkek: gri-beyaz smokin kedi + turkuaz tulum, turuncu papyon.
  erkek: {
    ad: "Pamuk",
    kurk: "#94a9c0", kurkKoyu: "#6f88a4", karin: "#f8fbff",
    giysi: "#0ea5e9", giysiKoyu: "#0369a1", suslu: "#fb923c",
    burun: "#f19a9a",
  },
  // Seçilmemiş: nötr ama yine canlı (varsayılan bir cinsiyet İMA ETMEZ).
  // ⚠️ YEŞİL DEĞİL (kullanıcı: "şu yeşilden vazgeç, kedinin elbisesi"):
  // zümrüt uygulamanın ARAYÜZ rengi, maskot onun üstünde eriyip gidiyordu.
  yok: {
    ad: "Kedi",
    kurk: "#f3b45f", kurkKoyu: "#d8913c", karin: "#fdf0d8",
    giysi: "#7c3aed", giysiKoyu: "#5b21b6", suslu: "#fbbf24",
    burun: "#e8907f",
  },
};


/**
 * Seçili maskot — React DIŞINDAN okumak için (3B sahne kurulumu).
 *
 * ⚠️ `getSettings()` yerine doğrudan anahtarı okumak DEĞİL, `getSettings()`
 * kullanılır: varsayılan birleştirme ve bozuk JSON koruması orada.
 */
export function maskotSecimi(): "kiz" | "erkek" | "yok" {
  try { return getSettings().maskot; } catch { return "yok"; }
}
