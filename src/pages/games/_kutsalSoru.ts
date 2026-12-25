// ALLAH LAFZI, ESMÂ VE KUR'AN KELİMESİ HANGİ OYUNDA SORULUR (tek yer).
//
// Kullanıcı (25 Aralık 2026): *"Yarışta niye bunları çıkardın? O kartların içinden geçiyoruz. Bir şey yok ki… Farm oyunu
// için ekstra bir şeyler varsa duruma göre kaldırabilirsin, kötüdür."*
//  · "gecilir": kartın içinden geçilir, kart seçilir, eşlenir ya da okunur → bütün öğeler sorulur.
//  · "vurulur": karta ya da kartı taşıyana vurulur, basılır; kart kırılır, patlar, yenir → yalnız harf ve hece sorulur.
// ⚠️ Yeni oyun grubunu ve nedenini buraya yazmadan geçemez (bekçi: `hassasiyetBekcisi.test.tsx`).
import type { ContentItem } from "@/data/types";
import { getTopicById } from "@/data/subjects";

export type KartGrubu = "gecilir" | "vurulur";
export const KART_GRUBU = {
  memory: { grup: "gecilir", neden: "Kart çevrilir ve eşlenir." },
  sorter: { grup: "gecilir", neden: "Kart seçilir, kutudan çıkar." },
  puzzle: { grup: "gecilir", neden: "Parçalar birleşir, harf okunur." },
  triple: { grup: "gecilir", neden: "Kart seçilir, tepside eşlenir." },
  quiz: { grup: "gecilir", neden: "Şık seçilir." },
  flappy: { grup: "gecilir", neden: "Kuş kartın içinden uçar." },
  party: { grup: "gecilir", neden: "Kapıdan geçilir." },
  kart: { grup: "gecilir", neden: "Kapıdan geçilir." },
  ralli: { grup: "gecilir", neden: "Levhanın altından geçilir (uzun kelime yalnız okunmadığı için elenir)." },
  raylar: { grup: "gecilir", neden: "Panonun altından geçilir." },
  subway: { grup: "gecilir", neden: "Kapalı oyun; harfin rayına geçilir." },
  platform: { grup: "gecilir", neden: "Kart havada durur, çocuk içinden geçer; kafa atılan kutu yok, seçilen kart parlayıp yükselir." },
  macera: { grup: "gecilir", neden: "Vurulan kutu boştur; harf açılan şıklarda dokunarak seçilir, kutunun üstünde kalmaz (hassas kip)." },
  survival: { grup: "gecilir", neden: "Kullanıcı 25 Aralık 2026'da sorun görmedi: kırılan odundur, madendeki soruyu köstebek sorar; oyun aynen kalır." },
  ciftlik: { grup: "vurulur", neden: "Kart ekinin, hayvanın ve taşçığın yanında durur; taş kırılan, taşçığa basılan dünyada kullanıcı kaldırılmasını istedi." },
  match3: { grup: "vurulur", neden: "Üçü dizilen kartlar patlar." },
  balloon: { grup: "vurulur", neden: "Kapalı oyun; harfli balon patlar." },
  runner: { grup: "vurulur", neden: "Kapalı oyun; harfli hedefe ateş edilir." },
  snake: { grup: "vurulur", neden: "Kapalı oyun; yılan harfi yer." },
} as const satisfies Record<string, { grup: KartGrubu; neden: string }>;
export type KartliOyun = keyof typeof KART_GRUBU;
/** Karta vurulan oyunlar: havuzları `vurulanHavuz`dan geçer. */
export type VurulanOyun = { [K in KartliOyun]: (typeof KART_GRUBU)[K]["grup"] extends "vurulur" ? K : never }[KartliOyun];

/**
 * Süzgeç izin listesidir: yalnız harf tablolarının düzenli öğeleri geçer (`l1-02`, `l5-02-fetha` …). Kur'an kelimelerinden
 * seçilmiş "Ekstralar" (`l5e-03` = رَبِّ) ve kelime konuları (7 Âsar, 9 Zamir ve Lafzatullah, 10 Elif-Lâm) geçmez; yarın
 * eklenecek konu da buraya yazılmadıkça geçmez. هُو hecesi "Hû" okunduğu için ayrıca çıkar.
 */
const HARF_VE_HECE = /^l(?:1|2|3|4|5|6|8)-\d\d(?:-|$)/;
const HARF_DISI = /[^\u0621-\u064a]/g;
export function harfYaDaHece(o: ContentItem): boolean {
  return HARF_VE_HECE.test(o.id) && (o.emoji ?? "").normalize("NFKD").replace(HARF_DISI, "") !== "هو";
}

/** Soru ve dört şık için gereken en az öğe. */
const EN_AZ = 4;
/**
 * Karta vurulan oyunun havuzu: yalnız harf ve hece. Süzülünce soru kurulamayacak kadar azalırsa 1. konunun harfleriyle
 * tamamlanır; baştan boş havuz boş kalır. `oyun` yalnız "vurulur" grubundan olabilir (tür denetimi).
 */
export function vurulanHavuz(_oyun: VurulanOyun, hepsi: ContentItem[]): ContentItem[] {
  const uygun = hepsi.filter(harfYaDaHece);
  if (uygun.length === hepsi.length || uygun.length >= EN_AZ) return uygun;
  const var_ = new Set(uygun.map((o) => o.id));
  return [...uygun, ...(getTopicById("harfler")?.items ?? []).filter((o) => !!o.emoji && !!o.audio && !var_.has(o.id))];
}
