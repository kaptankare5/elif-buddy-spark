// 🏠 Kelime Çiftliği — EVİN İÇİ (saf kurallar: yerleşim, yürünebilirlik, etkileşim).
//
// Kullanıcı (31 Ekim 2026): *"Evin içi falan, onları da düzgünce ayarlasana —
// niye böyle iki boyutlu, çok kötü."* İlk sürüm evin içini bir DOM resmi olarak
// açıyordu (pencere). Artık ev, karakterin İÇİNDE YÜRÜDÜĞÜ 3B bir oda: dünyanın
// uzağında (adanın sisi dışında) duran ayrı bir küçük alan; kapıdan girince
// karakter oraya geçer, kamera odayı gösterir, kapıdan çıkınca adaya döner.
// Eşyalar bloklu 3B (yatak, kitaplık, mutfak tezgâhı, masa, hediye kutusu…);
// büyük düğme önündeki eşyaya göre çalışır — dışarıdakiyle AYNI dil.
//
// Koordinatlar ODAYA göre (köşe 0,0 = arka-sol, +z kapıya doğru). Dünyadaki yeri
// `EV_ICI.x0/z0` kadar kaydırılmış; sahne ikisini çevirir.
import type { DekorId } from "./_ciftlikMantik";

export const EV_ICI = {
  /** Dünyada odanın köşesi — adanın (60×34) ve sisin çok dışında. */
  x0: 200, z0: 200,
  gen: 9, der: 7, duvar: 2.6,
  /** Kapı aralığı (ön duvarda) ve giriş noktası. */
  kapiX0: 4, kapiX1: 5,
  giris: { x: 4.5, z: 6.1 },
};

export type EvEsyaId =
  | "yatak" | "hediye" | "takvim" | "kupa" | "kitap" | "mutfak" | "kapi"
  | "koltuk" | "saksi" | "akvaryum" | "piyano" | "masa" | "muze";

export interface EvEsya {
  id: EvEsyaId;
  /** Etkileşim (ve çarpışma) dikdörtgeni [x0, z0, x1, z1]. */
  alan: [number, number, number, number];
  /** Yürümeyi keser mi (duvardaki takvim/kupa rafı kesmez). */
  engel: boolean;
  /** Yalnız bu süs alınmışsa odada durur. */
  dekor?: DekorId;
  /** Düğmede görünen simge + ad (bilgi). */
  ikon: string; ad: string;
  adEn: string;
}

export const EV_ESYALARI: EvEsya[] = [
  { id: "yatak", alan: [0.25, 0.25, 1.75, 2.7], engel: true, ikon: "🛏️", ad: "Uyu", adEn: "Sleep" },
  { id: "kitap", alan: [2.05, 0.15, 3.25, 0.75], engel: true, ikon: "📖", ad: "Defter", adEn: "Notebook" },
  { id: "takvim", alan: [5.55, 0.0, 6.45, 0.55], engel: false, ikon: "📅", ad: "Takvim", adEn: "Calendar" },
  { id: "mutfak", alan: [6.8, 0.2, 8.75, 1.15], engel: true, ikon: "🍳", ad: "Mutfak", adEn: "Kitchen" },
  { id: "kupa", alan: [8.45, 4.15, 9.0, 5.25], engel: false, ikon: "🏆", ad: "Görevler", adEn: "Tasks" },
  { id: "masa", alan: [3.7, 2.9, 5.3, 4.1], engel: true, ikon: "🍽️", ad: "Masa", adEn: "Table" },
  { id: "hediye", alan: [5.95, 4.45, 6.55, 5.05], engel: true, ikon: "🎁", ad: "Hediye", adEn: "Gift" },
  { id: "kapi", alan: [4.0, 6.75, 5.0, 7.4], engel: false, ikon: "🚪", ad: "Çık", adEn: "Exit" },
  // 🏛️ Koleksiyon salonunun kapısı: sağ duvarda, mutfakla piyanonun arasında (duvarda — yolu kesmez).
  { id: "muze", alan: [8.78, 1.22, 9.0, 1.98], engel: false, ikon: "🏛️", ad: "Koleksiyon", adEn: "Collection" },
  { id: "piyano", alan: [8.1, 2.1, 8.8, 3.75], engel: true, dekor: "piyano", ikon: "🎹", ad: "Dokun", adEn: "Touch" },
  { id: "akvaryum", alan: [7.9, 5.65, 8.8, 6.65], engel: true, dekor: "akvaryum", ikon: "🐠", ad: "Bak", adEn: "Look" },
  { id: "koltuk", alan: [0.25, 3.6, 1.2, 5.3], engel: true, dekor: "koltuk", ikon: "🛋️", ad: "Otur", adEn: "Sit" },
  { id: "saksi", alan: [0.3, 6.05, 0.95, 6.7], engel: true, dekor: "saksi", ikon: "🪴", ad: "Sula", adEn: "Water" },
];

/** Bu eşya odada mı (süsse alınmış mı)? */
export const esyaVarMi = (e: EvEsya, dekor: Record<string, boolean>) => !e.dekor || !!dekor[e.dekor];

/** Karakterin gövde yarıçapı (çarpışma). */
const R = 0.27;

/** Oda koordinatında (x, z) yürünür mü? Kapı aralığından dışarı çıkılabilir. */
export function evGecilir(x: number, z: number, dekor: Record<string, boolean>): boolean {
  const kapida = x >= EV_ICI.kapiX0 + 0.1 && x <= EV_ICI.kapiX1 - 0.1;
  if (x < 0.3 || x > EV_ICI.gen - 0.3 || z < 0.35) return false;
  if (z > EV_ICI.der - 0.3 && !(kapida && z < EV_ICI.der + 0.6)) return false;
  for (const e of EV_ESYALARI) {
    if (!e.engel || !esyaVarMi(e, dekor)) continue;
    const [x0, z0, x1, z1] = e.alan;
    if (x > x0 - 0.02 && x < x1 + 0.02 && z > z0 - 0.02 && z < z1 + 0.02) return false;
  }
  return true;
}
/** Gövdenin dört köşesi de yürünür mü (sahnenin çarpışma kuralıyla aynı). */
export const evGovdeGecer = (x: number, z: number, dekor: Record<string, boolean>) =>
  evGecilir(x - R, z - R, dekor) && evGecilir(x + R, z - R, dekor) && evGecilir(x - R, z + R, dekor) && evGecilir(x + R, z + R, dekor);

/** Kapıdan çıktı mı (eşiği geçti mi)? */
export const evdenCiktiMi = (x: number, z: number) => z > EV_ICI.der + 0.25 && x > EV_ICI.kapiX0 && x < EV_ICI.kapiX1;

/**
 * Karakter (x, z)'de `yon` yönüne bakarken önündeki eşya — dışarıdaki kuralın
 * aynısı: bakış noktası `ERISIM` kadar önde, eşya alanı biraz genişletilmiş.
 */
export function evEsyasiBul(x: number, z: number, yon: number, dekor: Record<string, boolean>, erisim = 0.75): EvEsya | null {
  const ux = x + Math.sin(yon) * erisim, uz = z + Math.cos(yon) * erisim;
  let en: EvEsya | null = null, enM = 1e9;
  for (const e of EV_ESYALARI) {
    if (!esyaVarMi(e, dekor)) continue;
    const [x0, z0, x1, z1] = e.alan;
    const dx = Math.max(x0 - ux, 0, ux - x1), dz = Math.max(z0 - uz, 0, uz - z1);
    const m = Math.hypot(dx, dz);
    if (m < 0.42 && m < enM) { en = e; enM = m; }
  }
  return en;
}

/** Eşyanın önünde durulacak nokta (dokunuşla oraya yürünür) — oda koordinatı. */
export function esyaOnu(e: EvEsya): { x: number; z: number } {
  const [x0, z0, x1, z1] = e.alan;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  // Duvara yaslı eşyanın odaya bakan yüzü: arka duvar → güney, sağ → batı, sol → doğu.
  if (e.id === "kapi") return { x: 4.5, z: 6.25 };
  if (z0 < 0.3) return { x: cx, z: z1 + 0.55 };
  if (x1 > EV_ICI.gen - 0.3) return { x: x0 - 0.55, z: cz };
  if (x0 < 0.35) return { x: x1 + 0.55, z: cz };
  return { x: cx, z: z1 + 0.55 };
}
