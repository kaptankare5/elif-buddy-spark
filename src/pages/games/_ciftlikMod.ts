// 🛡️ Kelime Çiftliği — OYUN MODU (saf kurallar; React/three yok).
//
// Kullanıcı fikri (Kasım 2026): "3-7 yaş savaş mekaniği olmayan bir oyun; 7 yaş üstü, 11 yaş
// üstü zindanda canavarlar olur." Araştırma (`docs/ciftlik-arastirma-2.md`): Fields of Mistria
// savaşı derin ama İSTEĞE BAĞLI tutuyor; Rune Factory canavarı öldürmek yerine dost ediyor.
// ⚠️ Modu VELİ seçer (veli kapısı), çocuk değil — 4 yaşındaki çocuk "Kahraman"ı seçip korkmasın.
// ⚠️ Varsayılan SAKİN: mevcut kayıtlar için hiçbir şey değişmez.
// ⚠️ Hiçbir modda ceza yok: zindanda kalpler biterse çocuk girişte uyanır, kazandığı kalır.

export type OyunModu = "sakin" | "macera" | "kahraman";
export const OYUN_MODLARI: OyunModu[] = ["sakin", "macera", "kahraman"];

export const MOD_BILGI: Record<OyunModu, { ikon: string; ad: string; yas: string; metin: string }> = {
  sakin: { ikon: "🌼", ad: "Sakin", yas: "3-7 yaş", metin: "Yaratık yok. Ormanın derininde Ateşböceği Korusu." },
  macera: { ikon: "🗺️", ad: "Macera", yas: "7+ yaş", metin: "Gölge Mağarası açılır: gölgecikler fenerle dost olur." },
  kahraman: { ikon: "🌟", ad: "Kahraman", yas: "11+ yaş", metin: "Daha çok, daha hızlı gölgecik; 10. katta Büyük Gölge." },
};

export const gecerliMod = (v: unknown): OyunModu => (OYUN_MODLARI.includes(v as OyunModu) ? (v as OyunModu) : "sakin");
/**
 * YENİ oyunun kipi çocuğun YAŞINDAN gelir (`docs/ciftlik-ana-plan.md` §3). Eskiden herkes Sakin
 * başlıyordu ve işi durduran kip veli kapısının arkasındaydı: 7 yaş üstü de (ve oyunu deneyen yetişkin
 * de) bütçesiz oyunu oynuyordu. Yaş bilinmiyorsa Sakin. ⚠️ Yalnız YENİ oyunda; var olan kaydın kipi
 * değişmez, veli kapısından her zaman değiştirilir.
 */
/**
 * ⏳ GÜNÜN GERÇEK SÜRESİ (sn) artık zorluk ayarından değil KİPTEN gelir (`docs/ciftlik-ana-plan.md`
 * §4.6). Eskiden `sureIcin(300)`: Kolay 450 · Orta 300 · Zor 225 sn. Köy geldi: çiftlik → köy → maden
 * yolu günün bir parçası; 7,5 dakikalık gün kısa kalır (Stardew 14 dk, Fields of Mistria 12,5 dk).
 */
export const GUN_SURESI_SN: Record<OyunModu, number> = { sakin: 600, macera: 840, kahraman: 840 };
export const gunSuresiSn = (mod: OyunModu) => GUN_SURESI_SN[mod];
export const MACERA_YASI = 7;
export const varsayilanMod = (yas: number | null): OyunModu => (yas !== null && yas >= MACERA_YASI ? "macera" : "sakin");
/** Zindan (gölgecikler) bu modda var mı. */
export const zindanVarMi = (m: OyunModu) => m !== "sakin";

/**
 * Gölge Mağarası ayarı (moda göre). ⚠️ `uyari` her modda en az `UYARI_TABAN`: saldırıdan önce
 * gölgecik titrer ve kırmızı halka gösterir; çocuk görüp kaçabilmeli (Macera boss'unun kuralı).
 */
export const UYARI_TABAN = 0.5;
export interface ZindanAyari {
  /** Katta kaç gölgecik (kata göre artar). */
  golgeSayisi: (kat: number) => number;
  /** Atılış öncesi uyarı (sn). */
  uyari: number;
  /** Atılış hızı (blok/sn) ve iki saldırı arası (sn). */
  atilisHiz: number; bekleme: number;
  /** Bir gölgeciği dost etmek için gereken fener isabeti. */
  isabet: number;
  /** Kalp sayısı. */
  kalp: number;
  /** Kat sayısı (son katta Büyük Gölge yalnız Kahraman'da). */
  katSayisi: number;
}
export const ZINDAN: Record<Exclude<OyunModu, "sakin">, ZindanAyari> = {
  macera: { golgeSayisi: (k) => Math.min(5, 2 + Math.floor(k / 3)), uyari: 0.8, atilisHiz: 5.5, bekleme: 2.6, isabet: 2, kalp: 5, katSayisi: 10 },
  kahraman: { golgeSayisi: (k) => Math.min(7, 3 + Math.floor(k / 2)), uyari: 0.55, atilisHiz: 7.5, bekleme: 1.9, isabet: 3, kalp: 4, katSayisi: 10 },
};
