// 🗺️ Kelime Çiftliği — YOLCULUK: altı bölüm (saf kurallar; React/three yok).
//
// `docs/ciftlik-ana-plan.md` §6.1. Kullanıcı: *"uzun bir oyun olsun… ne yapacağımı bileyim."* Oyunun
// uzun yolu altı bölümdür; her bölüm bir anıtın onarılmasıyla biter. Bölümün hedefleri KAYITTAN
// türetilir (ayrı ilerleme tutulmaz): eski kayıtlar da hangi bölümde olduğunu doğru görür.
// Görevler penceresinin başında "Yolculuk" olarak gösterilir: çocuk her an sıradaki büyük hedefi görür.
// ⚠️ Bölümler KİLİT DEĞİLDİR: hiçbir şeyi kapatmaz, yalnız yol gösterir. Sıra anıtların sırasıdır.
import { dostlar, tarlaKareSayisi, xpEkle, type CiftlikDurum } from "./_ciftlikMantik";
import { ONARIMLAR, onarildiMi, type OnarimId } from "./_ciftlikOnarim";

/** `metinEn`/`adEn`: İngilizceleri (ayrı yazılmış; arayüz `dil`e göre seçer). */
export interface BolumHedefi { ikon: string; metin: string; metinEn: string; tamam: (d: CiftlikDurum) => boolean }
export interface Bolum { no: number; ikon: string; ad: string; adEn: string; anit: OnarimId; hedefler: BolumHedefi[] }
const sayac = (d: CiftlikDurum, k: string) => d.sayac[k] ?? 0;
const anitHedefi = (id: OnarimId): BolumHedefi => {
  const o = ONARIMLAR.find((x) => x.id === id)!;
  return { ikon: o.ikon, metin: `${o.ad} anıtını onar`, metinEn: `Fix the ${o.adEn} monument`, tamam: (d) => onarildiMi(d, id) };
};

export const BOLUMLER: Bolum[] = [
  { no: 1, ikon: "🌱", ad: "Uyanış", adEn: "Waking Up", anit: "cesme", hedefler: [
    { ikon: "🔨", metin: "Bir kümes kur", metinEn: "Build a chicken coop", tamam: (d) => d.gelisim.kumes >= 1 },
    // 🌾 Serbest tarla: eskiden "8×6 tarla" (`tarlaSeviye` 2). Eski kayıtta o tarla göçle sürülü kalır (48 kare).
    { ikon: "🌱", metin: "Tarlan 24 kare olsun", metinEn: "Make your field 24 squares", tamam: (d) => tarlaKareSayisi(d) >= 24 },
    { ikon: "🏠", metin: "Üç komşunun kapısını çal", metinEn: "Knock on the doors of three neighbors", tamam: (d) => sayac(d, "komsu") >= 3 },
    { ikon: "🌟", metin: "8 kelime yıldızı kazan", metinEn: "Earn 8 word stars", tamam: (d) => sayac(d, "kaynak:yildiz") >= 8 },
    anitHedefi("cesme"),
  ] },
  { no: 2, ikon: "⛏️", ad: "Dağın Kalbi", adEn: "Heart of the Mountain", anit: "kopru", hedefler: [
    { ikon: "⛏️", metin: "Köydeki madeni aç (⭐3)", metinEn: "Open the mine in the village (⭐3)", tamam: (d) => d.magara.acik },
    { ikon: "🪜", metin: "Madende 10. kata in", metinEn: "Go down to floor 10 in the mine", tamam: (d) => d.magara.enDerin >= 10 },
    { ikon: "⛏️", metin: "Bakır kazma yap", metinEn: "Make a copper pickaxe", tamam: (d) => d.magara.kazma >= 2 },
    { ikon: "🪓", metin: "Bakır balta yap", metinEn: "Make a copper axe", tamam: (d) => d.aletler.balta >= 2 },
    anitHedefi("kopru"),
  ] },
  { no: 3, ikon: "🏮", ad: "Işık Yolu", adEn: "Road of Light", anit: "fener", hedefler: [
    { ikon: "🌾", metin: "Tarlan 60 kare olsun", metinEn: "Make your field 60 squares", tamam: (d) => tarlaKareSayisi(d) >= 60 },
    { ikon: "🐄", metin: "Bir ahır kur", metinEn: "Build a barn", tamam: (d) => d.gelisim.ahir >= 1 },
    // 🌉 "Doğu Adası köprüsünü onar" kalktı (24 Kasım 2026): köprü baştan sağlam. Yerine Doğu Adası'nın ilk işi. Eski
    // oyuncuda bölüm geri "bitmedi" olmasın: bölümün ödülünü almış ya da köprüyü onarmış (kopru@1) kayıtta tamam sayılır.
    { ikon: "🌳", metin: "Bir meyve fidanı dik", metinEn: "Plant a fruit sapling", tamam: (d) => sayac(d, "fidan") >= 1 || d.bolumOdul.includes(3) || d.gorevBitti.includes("kopru@1") },
    { ikon: "🪜", metin: "Madende 20. kata in", metinEn: "Go down to floor 20 in the mine", tamam: (d) => d.magara.enDerin >= 20 },
    anitHedefi("fener"),
  ] },
  { no: 4, ikon: "🌲", ad: "Orman Kapısı", adEn: "Forest Gate", anit: "orman", hedefler: [
    { ikon: "⛏️", metin: "Gümüş kazma yap", metinEn: "Make a silver pickaxe", tamam: (d) => d.magara.kazma >= 3 },
    { ikon: "🎁", metin: "Köydeki dört saklı sandığı bul", metinEn: "Find the four hidden chests in the village", tamam: (d) => d.koyGezi.sandik.length >= 4 },
    { ikon: "🏠", metin: "Evini büyüt", metinEn: "Make your house bigger", tamam: (d) => d.evKademe >= 2 },
    { ikon: "🕊️", metin: "Kalabalık bir katta hepsini güvercine çevir", metinEn: "Turn everyone into doves on a busy floor", tamam: (d) => sayac(d, "arena") >= 1 },
    anitHedefi("orman"),
  ] },
  { no: 5, ikon: "🌾", ad: "Bereket", adEn: "Harvest Time", anit: "degirmen", hedefler: [
    { ikon: "🐔", metin: "Kümesi ve ahırı büyüt", metinEn: "Make the coop and the barn bigger", tamam: (d) => d.gelisim.kumes >= 2 && d.gelisim.ahir >= 2 },
    { ikon: "🪜", metin: "Madende 30. kata in", metinEn: "Go down to floor 30 in the mine", tamam: (d) => d.magara.enDerin >= 30 },
    { ikon: "⛏️", metin: "Altın kazma yap", metinEn: "Make a gold pickaxe", tamam: (d) => d.magara.kazma >= 4 },
    { ikon: "💞", metin: "Üç Pıtırcık'la dost ol", metinEn: "Make three Pıtırcık friends", tamam: (d) => dostlar(d).length >= 3 },
    anitHedefi("degirmen"),
  ] },
  { no: 6, ikon: "🗼", ad: "Işık Kulesi", adEn: "Light Tower", anit: "isik", hedefler: [
    { ikon: "💖", metin: "Madenin dibindeki Kristal Kalbi'ni bul", metinEn: "Find the Crystal Heart at the bottom of the mine", tamam: (d) => d.magara.kalbi },
    { ikon: "🏡", metin: "Evini konağa çevir", metinEn: "Make your house a mansion", tamam: (d) => d.evKademe >= 3 },
    { ikon: "🕊️", metin: "Beş kalabalık katta hepsini güvercine çevir", metinEn: "Turn everyone into doves on five busy floors", tamam: (d) => sayac(d, "arena") >= 5 },
    { ikon: "🕳️", metin: "Dipsiz Kuyu'da 60. kata in", metinEn: "Go down to floor 60 in the Deep Well", tamam: (d) => d.magara.enDerin >= 60 },
    anitHedefi("isik"),
  ] },
];

export const bolumBittiMi = (d: CiftlikDurum, b: Bolum) => b.hedefler.every((h) => h.tamam(d));
/** Şu anki bölüm: hedefi kalan ilk bölüm (hepsi bittiyse null = yolculuk tamam). */
export const aktifBolum = (d: CiftlikDurum): Bolum | null => BOLUMLER.find((b) => !bolumBittiMi(d, b)) ?? null;
/** Bölümün ilerlemesi: [biten hedef, toplam]. */
export const bolumIlerleme = (d: CiftlikDurum, b: Bolum): [number, number] => [b.hedefler.filter((h) => h.tamam(d)).length, b.hedefler.length];
/** Sıradaki tek hedef (HUD ve özet için). */
export function siradakiHedef(d: CiftlikDurum): BolumHedefi | null {
  const b = aktifBolum(d);
  return b ? b.hedefler.find((h) => !h.tamam(d)) ?? null : null;
}
export const bitenBolumSayisi = (d: CiftlikDurum) => BOLUMLER.filter((b) => bolumBittiMi(d, b)).length;

// ---- bölüm ödülü ------------------------------------------------------------------------------
/** Bölüm bitince bir kez: bölüm numarasıyla büyüyen altın ve yıldız + tecrübe. */
export const bolumOdulu = (b: Bolum) => ({ altin: 150 * b.no, yildiz: 3 * b.no, xp: 30 });
/** Yeni biten bölümlerin ödülünü verir (her bölüm bir kez) ve onları döndürür. */
export function bolumKontrol(d: CiftlikDurum): Bolum[] {
  const yeni: Bolum[] = [];
  for (const b of BOLUMLER) {
    if (d.bolumOdul.includes(b.no) || !bolumBittiMi(d, b)) continue;
    const o = bolumOdulu(b);
    d.bolumOdul.push(b.no);
    d.altin += o.altin;
    d.kaynak.yildiz += o.yildiz;
    xpEkle(d, o.xp);
    yeni.push(b);
  }
  return yeni;
}
