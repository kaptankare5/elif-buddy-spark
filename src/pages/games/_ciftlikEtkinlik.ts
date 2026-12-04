// 🪁 Kelime Çiftliği — ETKİNLİK GÜNLERİ (tablolar; kurallar `_ciftlikMantik.ts`'te).
//
// Paket J (`docs/ciftlik-arastirma-2.md` §6): Animal Crossing'in KÜÇÜK, tek günlük etkinlikleri
// gibi. Her mevsimin 4. günü (şenlik 7. günde — çakışmaz, hafta ortasına bir "olay" düşer).
// Araştırmanın dersi: günler tekdüze kalınca çocuk "uyumaktan başka yapacak bir şey yok" der
// (kullanıcının kendi şikâyeti); takvimdeki küçük olaylar "yarın ne olacak?" merakını kurar.
//
// ⚠️ Kaçırmak CEZASIZ: etkinlik o gün sürer, bulunamayan parça için hiçbir şey kaybedilmez.
// ⚠️ Gece etkinlikleri (fener, yıldız) akşam saatinden önce yalnız GÖRÜNÜR (fenerler sönük
// bekler, yıldızlar henüz düşmemiştir) — çocuk neyin geleceğini görür.
// ⚠️ Kelime yalnız kayıtlıysa söylenir (🪁 kite · 🦀 crab · ⭐ yıldız): kayıtsız metin sessiz kalır.
// 🐢 bilerek söylenmez — Türkçe kaydı "yavaş" kavram kelimesine bağlı.

export type EtkinlikId = "ucurtma" | "sahil" | "fener" | "yildiz";
export const ETKINLIK_GUNU = 4;
export const ETKINLIK_SAYI = 8;
/** Gece etkinlikleri bu saatten sonra başlar (≈ 17:00; `saatOf`: 6 + 18 × saat). */
export const ETKINLIK_SAAT = 0.62;
export const ETKINLIK_ODUL = { parca: 3, hepsi: 60 };

export interface Etkinlik {
  id: EtkinlikId; ikon: string; ad: string; adEn: string;
  /** Kısa yönerge (resimli, okuma bilmeyen çocuğa okunan büyüğün söyleyeceği). */
  ipucu: string; ipucuEn: string;
  parca: { ikon: string; ad: string; adEn: string };
  gece: boolean;
  /** Hepsi bulununca söylenen kelimenin resmi (kayıtlı değilse sessiz). */
  kelime: string;
  bitis: string; bitisEn: string;
}
export const ETKINLIKLER: Record<0 | 1 | 2 | 3, Etkinlik> = {
  0: {
    id: "ucurtma", ikon: "🪁", ad: "Uçurtma Günü", adEn: "Kite Day",
    ipucu: "Rüzgâr uçurtmaları uçuruyor! Kopan 8 kurdeleyi bul", ipucuEn: "The wind is flying the kites! Find the 8 ribbons that fell off", parca: { ikon: "🎀", ad: "kurdele", adEn: "ribbon" },
    gece: false, kelime: "🪁", bitis: "Bütün kurdeleler bulundu! Uçurtmalar seni selamlıyor", bitisEn: "You found all the ribbons! The kites say hello to you",
  },
  1: {
    id: "sahil", ikon: "🦀", ad: "Sahil Temizliği", adEn: "Beach Clean-up",
    ipucu: "Kıyıya vuran 8 şişeyi topla, yengeçler geri gelsin", ipucuEn: "Pick up the 8 bottles on the shore, so the crabs come back", parca: { ikon: "🧴", ad: "şişe", adEn: "bottle" },
    gece: false, kelime: "🦀", bitis: "Kıyı tertemiz! Yengeçler geri geldi", bitisEn: "The shore is clean! The crabs are back",
  },
  2: {
    id: "fener", ikon: "🏮", ad: "Fener Gecesi", adEn: "Lamp Night",
    ipucu: "Akşam olunca köydeki 8 feneri yak", ipucuEn: "In the evening, light the 8 lamps in the village", parca: { ikon: "🏮", ad: "fener", adEn: "lamp" },
    gece: true, kelime: "", bitis: "Bütün fenerler yandı! Köy ışıl ışıl", bitisEn: "All the lamps are on! The village is bright",
  },
  3: {
    id: "yildiz", ikon: "⭐", ad: "Yıldız Gecesi", adEn: "Star Night",
    ipucu: "Gece gökten 8 yıldız düşecek — bul onları", ipucuEn: "At night 8 stars will fall from the sky — find them", parca: { ikon: "⭐", ad: "yıldız", adEn: "star" },
    gece: true, kelime: "⭐", bitis: "Bütün kayan yıldızları buldun!", bitisEn: "You found all the falling stars!",
  },
};
export const etkinlikBasladiMi = (e: Etkinlik, saat01: number) => !e.gece || saat01 >= ETKINLIK_SAAT;

export interface EtkinlikDurum { gun: number; bulunan: number[]; odul: boolean }
export const yeniEtkinlik = (): EtkinlikDurum => ({ gun: 0, bulunan: [], odul: false });
export function etkinlikCoz(v: unknown): EtkinlikDurum {
  const t = yeniEtkinlik();
  if (!v || typeof v !== "object") return t;
  const o = v as Partial<EtkinlikDurum>;
  t.gun = Math.max(0, Math.floor(Number(o.gun) || 0));
  if (Array.isArray(o.bulunan)) t.bulunan = [...new Set(o.bulunan.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < ETKINLIK_SAYI))];
  t.odul = o.odul === true;
  return t;
}
