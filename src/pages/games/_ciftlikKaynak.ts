// 🪵 Kelime Çiftliği — KAYNAKLAR: odun, taş ve kelime yıldızı (saf kurallar; React/three yok).
//
// `docs/ciftlik-ana-plan.md` §5.1 ve §7.4. Kullanıcı: *"yapacak bir şey yok, sürekli uyuyorum."*
// Bot ölçümü aynı şeyi söylüyordu: altın uyuyarak birikiyor ve her şey altınla alınıyordu. Bu dosya
// ALTINLA ALINAMAYAN üç kaynağı tanımlar — üçü de yalnız GÜNDÜZ, oynayarak toplanır:
//   🪵 Odun   — Dağ Köyü'ndeki kütükler (her sabah yeniden çıkar; baltayla kesilir)
//   🪨 Taş    — madende kırılan her düz taş
//   🌟 Kelime yıldızı — bir kart o gün İLK KEZ doğru bilinince (aynı kart aynı gün bir daha vermez)
// Yapılar, büyütmeler ve onarım anıtları (`_ciftlikOnarim.ts`) bunları ister.
//
// ⚠️ ÖĞRENME MOTORU DEĞİŞMEZ: yıldız yalnız oyun içi para birimidir; SRS'e hiçbir şey yazmaz,
// yanlış cevap yıldız götürmez.
// ⚠️ Bu dosya `_ciftlikMantik`ten yalnız TİP alır (Mantık bu dosyayı çalışma anında kullanıyor).
import { KX, KZ } from "./_ciftlikKoyOlcek";
import type { Harita } from "./_ciftlikHarita";
import { madenIkon, madenAd, madenAdEn, MADEN_SIRASI, type MadenId } from "./_ciftlikMagara";
import type { CiftlikDurum } from "./_ciftlikMantik";

export type KaynakId = "odun" | "tas" | "yildiz";
export const KAYNAK_SIRASI: KaynakId[] = ["odun", "tas", "yildiz"];
/** ⚠️ Kelime yıldızı 🌟 ile yazılır: ⭐ arayüzde SEVİYE demek ("🔒 ⭐5"). */
export const KAYNAKLAR: Record<KaynakId, { ikon: string; ad: string; adEn: string }> = {
  odun: { ikon: "🪵", ad: "Odun", adEn: "Wood" },
  tas: { ikon: "🪨", ad: "Taş", adEn: "Stone" },
  yildiz: { ikon: "🌟", ad: "Harf yıldızı", adEn: "Letter star" },
};

export interface KaynakDurum {
  odun: number; tas: number; yildiz: number;
  /** Bugün yıldız veren kartlar (`yGun` o günün numarası; gün değişince liste boş sayılır). */
  yGun: number; yKart: string[];
  /** Bugün kesilen kütükler (`KOY_KUTUKLERI` indisleri; gün değişince hepsi yeniden çıkar). */
  kGun: number; kesilen: number[];
  /** Bugün yarım kalan kütüklere inen vuruşlar (indis → vuruş). */
  vurus: Record<string, number>;
  /** 🌳 Kesilen ağaçlar: `KOY_AGACLARI` indisi → yeniden büyüdüğü GÜN (o güne dek kütük + fidan). */
  agac: Record<string, number>;
  /** 🌳 Kesilen ÇİFTLİK ağaçları: harita ağaç indisi → yeniden büyüdüğü gün. */
  cAgac: Record<string, number>;
}
export const yeniKaynak = (): KaynakDurum => ({ odun: 0, tas: 0, yildiz: 0, yGun: 0, yKart: [], kGun: 0, kesilen: [], vurus: {}, agac: {}, cAgac: {} });
const sayi = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
/** Kayıt göçü: eski kayıtta kaynak yok → sıfırdan başlar (kurulu yapılar ve alınmış büyütmeler kalır). */
export function kaynakCoz(v: unknown): KaynakDurum {
  const k = yeniKaynak();
  if (!v || typeof v !== "object") return k;
  const o = v as Partial<KaynakDurum>;
  k.odun = sayi(o.odun); k.tas = sayi(o.tas); k.yildiz = sayi(o.yildiz);
  k.yGun = sayi(o.yGun); k.kGun = sayi(o.kGun);
  if (Array.isArray(o.yKart)) k.yKart = [...new Set(o.yKart.filter((x): x is string => typeof x === "string"))];
  if (Array.isArray(o.kesilen)) k.kesilen = [...new Set(o.kesilen.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < KOY_KUTUKLERI.length))];
  if (o.vurus && typeof o.vurus === "object") for (const [a, n] of Object.entries(o.vurus)) if (/^[ac]?\d+$/.test(a) && sayi(n) > 0) k.vurus[a] = sayi(n);
  if (o.cAgac && typeof o.cAgac === "object") for (const [a, n] of Object.entries(o.cAgac)) if (/^\d+$/.test(a) && Number(a) < 500 && sayi(n) > 0) k.cAgac[a] = sayi(n);
  if (o.agac && typeof o.agac === "object") for (const [a, n] of Object.entries(o.agac)) if (/^\d+$/.test(a) && Number(a) < KOY_AGACLARI.length && sayi(n) > 0) k.agac[a] = sayi(n);
  return k;
}

// ---- bedel: maden + kaynak tek sözlükte ----------------------------------------------------
export type BedelId = MadenId | KaynakId;
export type Bedel = Partial<Record<BedelId, number>>;
export const BEDEL_SIRASI: BedelId[] = [...KAYNAK_SIRASI, ...MADEN_SIRASI];
const kaynakMi = (k: BedelId): k is KaynakId => k in KAYNAKLAR;
export const bedelIkon = (k: BedelId) => (kaynakMi(k) ? KAYNAKLAR[k].ikon : madenIkon(k));
export const bedelAd = (k: BedelId) => (kaynakMi(k) ? KAYNAKLAR[k].ad : madenAd(k));
/** `bedelAd`ın İngilizcesi. */
export const bedelAdEn = (k: BedelId) => (kaynakMi(k) ? KAYNAKLAR[k].adEn : madenAdEn(k));
export const bedelAdet = (d: CiftlikDurum, k: BedelId) => (kaynakMi(k) ? d.kaynak[k] : d.maden[k] ?? 0);
/** Ekranda hep aynı sırayla (önce odun, taş, yıldız; sonra madenler). */
export const bedelGirdileri = (b: Bedel | undefined): Array<[BedelId, number]> =>
  b ? BEDEL_SIRASI.filter((k) => (b[k] ?? 0) > 0).map((k) => [k, b[k]!]) : [];
export const bedelYeterMi = (d: CiftlikDurum, b: Bedel | undefined) => bedelGirdileri(b).every(([k, n]) => bedelAdet(d, k) >= n);
/** Bedeli düş (yeterli olduğu ÖNCEDEN denetlenmiş olmalı; eksiye inmez). */
export function bedelDus(d: CiftlikDurum, b: Bedel | undefined) {
  for (const [k, n] of bedelGirdileri(b)) {
    if (kaynakMi(k)) d.kaynak[k] = Math.max(0, d.kaynak[k] - n);
    else {
      d.maden[k] = Math.max(0, (d.maden[k] ?? 0) - n);
      if (!d.maden[k]) delete d.maden[k];
    }
  }
}
export function kaynakEkle(d: CiftlikDurum, k: KaynakId, n = 1) {
  d.kaynak[k] += Math.max(0, Math.floor(n));
  d.sayac[`kaynak:${k}`] = (d.sayac[`kaynak:${k}`] ?? 0) + Math.max(0, Math.floor(n));
}

// ---- 🌟 kelime yıldızı ---------------------------------------------------------------------
/** Doğru bilinen kart bugün ilk kez mi? Öyleyse 1 🌟 verir ve true döner. */
export function yildizKazan(d: CiftlikDurum, kartId: string): boolean {
  const k = d.kaynak;
  if (k.yGun !== d.gun) { k.yGun = d.gun; k.yKart = []; }
  if (!kartId || k.yKart.includes(kartId)) return false;
  k.yKart.push(kartId);
  // 🏅 Yıldız madalyonu (Atölye, ⭐19): her yeni karttan iki yıldız.
  kaynakEkle(d, "yildiz", d.esya["atolye:madalyon"] ? 2 : 1);
  return true;
}
/** Bugün yıldız veren kart sayısı. */
export const bugunYildiz = (d: CiftlikDurum) => (d.kaynak.yGun === d.gun ? d.kaynak.yKart.length : 0);

// ---- 🪨 taş --------------------------------------------------------------------------------
/** Madende kırılan her DÜZ taş bu kadar taş verir (cevher ve kristal kendi madenini verir). */
export const TAS_KIRMA = 1;

// ---- 🪵 kütükler (Dağ Köyü) ----------------------------------------------------------------
/** Kütüklerin köydeki yerleri (yerel hücre; `_ciftlikKoy` ev, tezgâh ve yollarıyla çakışmaz — bekçisi var). */
export const KOY_KUTUKLERI: Array<{ x: number; z: number; buyuk?: boolean }> = [
  // Meydanın çevresi
  { x: KX(14), z: KZ(2) }, { x: KX(15), z: KZ(3) }, { x: KX(21), z: KZ(2) }, { x: KX(22), z: KZ(1) }, { x: KX(14), z: KZ(9) },
  { x: KX(27), z: KZ(9) }, { x: KX(16), z: KZ(14) }, { x: KX(22), z: KZ(14) }, { x: KX(27), z: KZ(13) }, { x: KX(9), z: KZ(13) },
  // Kuzeydoğudaki koru (köyü dolaşan bulur)
  { x: KX(31), z: KZ(2) }, { x: KX(33), z: KZ(3) }, { x: KX(34), z: KZ(1) }, { x: KX(35), z: KZ(4) },
  // Köyün kenarları (küçük)
  { x: KX(20), z: KZ(17) }, { x: KX(24), z: KZ(15) }, { x: KX(28), z: KZ(18) }, { x: KX(12), z: KZ(15) }, { x: KX(36), z: KZ(12) }, { x: KX(28), z: KZ(2) },
  // 🌳 BÜYÜK kütükler: bakır balta ister, çok vuruş alır, üç kat odun verir
  { x: KX(10), z: KZ(17), buyuk: true }, { x: KX(14), z: KZ(17), buyuk: true }, { x: KX(22), z: KZ(17), buyuk: true },
  { x: KX(26), z: KZ(17), buyuk: true }, { x: KX(36), z: KZ(8), buyuk: true }, { x: KX(1), z: KZ(6), buyuk: true },
  // 🌲 Doğu Korusu (köyün büyüyen doğu ucu)
  { x: KX(43), z: KZ(2) }, { x: KX(46), z: KZ(3) }, { x: KX(40), z: KZ(9) }, { x: KX(42), z: KZ(13) }, { x: KX(48), z: KZ(10) },
  { x: KX(44), z: KZ(3), buyuk: true }, { x: KX(41), z: KZ(17), buyuk: true }, { x: KX(46), z: KZ(17), buyuk: true },
];
/** Bir kütükten çıkan odun: tahta balta · bakır balta. Orman Kapısı onarılınca iki katı. */
export const ODUN_KUTUK = 2;
export const ODUN_BALTA2 = 3;
/** Kütüğe bu kadar yakından (hücre) vurulur. */
export const KUTUK_ERISIM = 1.15;
/*
 * 🪓 KÜTÜK TEK VURUŞTA KIRILMAZ (kullanıcı: *"küçükleri bayağı zorlaştır, tek seferde kırılmasın, bayağı
 * uğraştırsın; büyük kütükler için daha gelişmiş balta lazım olsun"*). Vuruş sayısı baltanın kademesine
 * göre azalır; büyük kütük tahta baltayla HİÇ kesilmez. Enerji kütük başına bir kez (ilk vuruşta) harcanır.
 *   balta      tahta  bakır  gümüş  altın
 *   küçük        6      4      3      2
 *   büyük        —     10      7      4
 */
export const KUTUK_VURUS = { kucuk: [6, 4, 3, 2], buyuk: [0, 10, 7, 4] } as const;
/** Büyük kütük küçüğün bu kadar katı odun verir. */
export const BUYUK_KUTUK_KAT = 3;
export const kutukVurusu = (d: CiftlikDurum, i: number) => (KOY_KUTUKLERI[i]?.buyuk ? KUTUK_VURUS.buyuk : KUTUK_VURUS.kucuk)[Math.min(4, Math.max(1, d.aletler.balta)) - 1];
export const kesilenKutukler = (d: CiftlikDurum): number[] => (d.kaynak.kGun === d.gun ? d.kaynak.kesilen : []);
export const kutukKesildiMi = (d: CiftlikDurum, i: number) => kesilenKutukler(d).includes(i);
/** Balta kademesine göre bir kütükten çıkan odun: tahta · bakır · gümüş · altın. */
export const ODUN_BALTA = [ODUN_KUTUK, ODUN_BALTA2, 4, 6] as const;
export const kutukOdunu = (d: CiftlikDurum, i = -1) => (KOY_KUTUKLERI[i]?.buyuk ? BUYUK_KUTUK_KAT : 1) * ODUN_BALTA[Math.min(ODUN_BALTA.length, Math.max(1, d.aletler.balta)) - 1] * (d.onarim.includes("orman") ? 2 : 1);
/** (x, z) yerel noktasına en yakın, erişimdeki KESİLMEMİŞ kütük (yoksa −1). */
export function yakinKutuk(d: CiftlikDurum, x: number, z: number): number {
  let en = -1, enU = KUTUK_ERISIM;
  KOY_KUTUKLERI.forEach((k, i) => {
    if (kutukKesildiMi(d, i)) return;
    const u = Math.hypot(k.x + 0.5 - x, k.z + 0.5 - z);
    if (u < enU) { enU = u; en = i; }
  });
  return en;
}
/** Neden vurulamaz: yok/kesilmiş ya da büyük kütük için bakır balta gerek (null = vurulur). */
export function kutukEngel(d: CiftlikDurum, i: number): null | "yok" | "balta" {
  if (!KOY_KUTUKLERI[i] || kutukKesildiMi(d, i)) return "yok";
  return kutukVurusu(d, i) <= 0 ? "balta" : null;
}
const gunuAc = (d: CiftlikDurum) => { const k = d.kaynak; if (k.kGun !== d.gun) { k.kGun = d.gun; k.kesilen = []; k.vurus = {}; } };
/** Bu kütüğe bugün inen vuruş sayısı. */
export const kutukInenVurus = (d: CiftlikDurum, i: number) => (d.kaynak.kGun === d.gun ? d.kaynak.vurus[String(i)] ?? 0 : 0);
/** Kütüğe BİR vuruş: bittiyse odunu verir. `ilk`: bu kütüğe bugünkü ilk vuruş (oyun enerjiyi o zaman harcar). */
export function kutukVur(d: CiftlikDurum, i: number): { bitti: boolean; odun: number; kalan: number; ilk: boolean } | null {
  if (kutukEngel(d, i)) return null;
  gunuAc(d);
  const once = d.kaynak.vurus[String(i)] ?? 0, gerek = kutukVurusu(d, i);
  if (once + 1 < gerek) { d.kaynak.vurus[String(i)] = once + 1; return { bitti: false, odun: 0, kalan: gerek - once - 1, ilk: once === 0 }; }
  delete d.kaynak.vurus[String(i)];
  return { bitti: true, odun: kutukKes(d, i), kalan: 0, ilk: once === 0 };
}
/** Kütüğü TAMAMEN kes (benzetimler ve son vuruş): odun verir. Kesilmişse ya da balta yetmiyorsa 0. */
export function kutukKes(d: CiftlikDurum, i: number): number {
  if (kutukEngel(d, i)) return 0;
  gunuAc(d);
  const k = d.kaynak;
  k.kesilen.push(i);
  const n = kutukOdunu(d, i);
  kaynakEkle(d, "odun", n);
  d.sayac.kutuk = (d.sayac.kutuk ?? 0) + 1;
  return n;
}

// ---- 🌳 ağaç kesmek -------------------------------------------------------------------------
/*
 * Kullanıcı (12 Kasım 2026): *"ağaçları da kesebilelim, sadece kütük olmasın."* Köyün kenarlarında
 * KESİLEBİLEN ağaçlar var. Kütükten farkı: çok daha fazla odun verir, daha çok vuruş ister ve ertesi gün
 * geri gelmez; yerinde kütük ve fidan kalır, `AGAC_BUYUME_GUN` gün sonra yeniden büyür. Her balta keser
 * (iyi balta daha az vuruşla, daha çok odunla). Enerji ağaç başına bir kez, ilk vuruşta harcanır.
 */
// ⚠️ 5. ağaç (sıra 4) müzenin KAPISININ önündeydi (43, 15): kamera güneyden baktığı için tacı girişin yarısını örtüyordu
// (canlı kontrol, 19 Aralık 2026); müzenin batısına alındı (39, 15). Sıra aynı: kayıttaki kesik ağaç numaraları değişmez.
export const KOY_AGACLARI: Array<{ x: number; z: number }> = [
  { x: KX(30), z: KZ(1) }, { x: KX(32), z: KZ(3) }, { x: KX(36), z: KZ(2) }, { x: KX(29), z: KZ(4) }, { x: KX(28), z: KZ(10) }, { x: KX(37), z: KZ(9) }, { x: KX(33), z: KZ(13) },
  { x: KX(36), z: KZ(16) }, { x: KX(24), z: KZ(18) }, { x: KX(9), z: KZ(16) }, { x: KX(12), z: KZ(18) }, { x: KX(1), z: KZ(13) }, { x: KX(0), z: KZ(7) }, { x: KX(14), z: KZ(15) },
  // 🌲 Doğu Korusu: sık ağaçlık
  { x: KX(40), z: KZ(2) }, { x: KX(42), z: KZ(3) }, { x: KX(45), z: KZ(1) }, { x: KX(47), z: KZ(3) }, { x: KX(41), z: KZ(8) }, { x: KX(46), z: KZ(9) },
  { x: KX(48), z: KZ(8) }, { x: KX(40), z: KZ(14) }, { x: KX(42), z: KZ(16) }, { x: KX(48), z: KZ(14) }, { x: KX(47), z: KZ(17) }, { x: KX(43), z: KZ(18) },
];
/** Balta kademesine göre: gereken vuruş ve çıkan odun (tahta · bakır · gümüş · altın). */
export const AGAC_VURUS = [8, 6, 4, 3] as const;
export const AGAC_ODUN = [5, 7, 9, 12] as const;
export const AGAC_BUYUME_GUN = 3;
const baltaSirasi = (d: CiftlikDurum) => Math.min(4, Math.max(1, d.aletler.balta)) - 1;
export const agacKesikMi = (d: CiftlikDurum, i: number) => (d.kaynak.agac[String(i)] ?? 0) > d.gun;
export const kesikAgaclar = (d: CiftlikDurum): number[] => KOY_AGACLARI.map((_, i) => i).filter((i) => agacKesikMi(d, i));
export const agacOdunu = (d: CiftlikDurum) => AGAC_ODUN[baltaSirasi(d)] * (d.onarim.includes("orman") ? 2 : 1);
export const agacVurusu = (d: CiftlikDurum) => AGAC_VURUS[baltaSirasi(d)];
export const agacInenVurus = (d: CiftlikDurum, i: number) => (d.kaynak.kGun === d.gun ? d.kaynak.vurus[`a${i}`] ?? 0 : 0);
/** (x, z) yerel noktasına en yakın, erişimdeki AYAKTA ağaç (yoksa −1). */
export function yakinAgac(d: CiftlikDurum, x: number, z: number): number {
  let en = -1, enU = KUTUK_ERISIM;
  KOY_AGACLARI.forEach((k, i) => {
    if (agacKesikMi(d, i)) return;
    const u = Math.hypot(k.x + 0.5 - x, k.z + 0.5 - z);
    if (u < enU) { enU = u; en = i; }
  });
  return en;
}
/** Ağacı TAMAMEN kes (benzetimler ve son vuruş): odun verir, ağaç `AGAC_BUYUME_GUN` gün sonra büyür. */
export function agacKes(d: CiftlikDurum, i: number): number {
  if (!KOY_AGACLARI[i] || agacKesikMi(d, i)) return 0;
  d.kaynak.agac[String(i)] = d.gun + AGAC_BUYUME_GUN;
  delete d.kaynak.vurus[`a${i}`];
  const n = agacOdunu(d);
  kaynakEkle(d, "odun", n);
  d.sayac.agacKes = (d.sayac.agacKes ?? 0) + 1;
  return n;
}
/** Ağaca BİR vuruş. `ilk`: bu ağaca bugünkü ilk vuruş (oyun enerjiyi o zaman harcar). */
export function agacVur(d: CiftlikDurum, i: number): { bitti: boolean; odun: number; kalan: number; ilk: boolean } | null {
  if (!KOY_AGACLARI[i] || agacKesikMi(d, i)) return null;
  gunuAc(d);
  const once = d.kaynak.vurus[`a${i}`] ?? 0, gerek = agacVurusu(d);
  if (once + 1 < gerek) { d.kaynak.vurus[`a${i}`] = once + 1; return { bitti: false, odun: 0, kalan: gerek - once - 1, ilk: once === 0 }; }
  return { bitti: true, odun: agacKes(d, i), kalan: 0, ilk: once === 0 };
}

// ---- 🌳 çiftlikteki ağaçlar -----------------------------------------------------------------
/*
 * Köydeki ağaçların aynısı ÇİFTLİKTE: haritanın kendi ağaçları (elma ağacı hariç) kesilir. Büyük ağaç
 * köydeki kadar vuruş ister ve odun verir; fidan (küçük ağaç) az vuruş, az odun. Kesilen ağacın dibinde
 * kütük kalır, `CIFTLIK_AGAC_GUN` gün sonra yeniden büyür. Ağaçların yeri haritadan gelir (`h.agaclar`).
 */
export const CIFTLIK_AGAC_GUN = 4;
/**
 * Erişim köydeki ağaç ve kütükle aynı (`KUTUK_ERISIM`): çocuk gövdenin yanındaki karede durup ona BAKINCA keser.
 * Eskiden 1.7'ydi (fidanın kafa hizasındaki tacı dibine yaklaşmayı kesiyordu; çocuk iki kare öteden kesiyordu).
 * 23 Kasım 2026'dan beri taç yukarıda (`fidanTaciniKaldir`), yalnız gövdenin karesi yürünmez.
 */
export const CIFTLIK_AGAC_ERISIM = KUTUK_ERISIM;
// 🪓 Kullanıcı (24 Kasım 2026): "ağacı 2 vuruşta kesiyor, çiftlikteki kesmeleri 2-3 katına çıkar". Yalnız ÇİFTLİK ağaçları; köy ağaçları `AGAC_VURUS`la kalır.
export const KUCUK_AGAC_VURUS = [10, 8, 6, 5] as const;
/** Çiftlikteki büyük ağaç (köydekinin yaklaşık 2,5 katı). */
export const CIFTLIK_BUYUK_AGAC_VURUS = [20, 16, 12, 9] as const;
export const KUCUK_AGAC_ODUN = [2, 3, 4, 5] as const;
export const ciftlikAgacKesilirMi = (h: Harita, i: number) => !!h.agacBloklari[i] && !!h.agaclar[i] && !h.agaclar[i].elma;
export const ciftlikAgacKesikMi = (d: CiftlikDurum, i: number) => (d.kaynak.cAgac[String(i)] ?? 0) > d.gun;
export const kesikCiftlikAgaclari = (d: CiftlikDurum): number[] => Object.keys(d.kaynak.cAgac).map(Number).filter((i) => ciftlikAgacKesikMi(d, i)).sort((a, b) => a - b);
export const ciftlikAgacVurusu = (d: CiftlikDurum, h: Harita, i: number) => (h.agaclar[i]?.kucuk ? KUCUK_AGAC_VURUS : CIFTLIK_BUYUK_AGAC_VURUS)[baltaSirasi(d)];
export const ciftlikAgacOdunu = (d: CiftlikDurum, h: Harita, i: number) => (h.agaclar[i]?.kucuk ? KUCUK_AGAC_ODUN : AGAC_ODUN)[baltaSirasi(d)] * (d.onarim.includes("orman") ? 2 : 1);
export const ciftlikAgacInenVurus = (d: CiftlikDurum, i: number) => (d.kaynak.kGun === d.gun ? d.kaynak.vurus[`c${i}`] ?? 0 : 0);
/** (x, z) noktasına en yakın, erişimdeki ayakta ve kesilebilir çiftlik ağacı (yoksa −1). */
export function yakinCiftlikAgaci(d: CiftlikDurum, h: Harita, x: number, z: number): number {
  let en = -1, enU = CIFTLIK_AGAC_ERISIM;
  h.agaclar.forEach((a, i) => {
    if (!ciftlikAgacKesilirMi(h, i) || ciftlikAgacKesikMi(d, i)) return;
    const u = Math.hypot(a.x + 0.5 - x, a.z + 0.5 - z);
    if (u < enU) { enU = u; en = i; }
  });
  return en;
}
export function ciftlikAgacKes(d: CiftlikDurum, h: Harita, i: number): number {
  if (!ciftlikAgacKesilirMi(h, i) || ciftlikAgacKesikMi(d, i)) return 0;
  d.kaynak.cAgac[String(i)] = d.gun + CIFTLIK_AGAC_GUN;
  delete d.kaynak.vurus[`c${i}`];
  const n = ciftlikAgacOdunu(d, h, i);
  kaynakEkle(d, "odun", n);
  d.sayac.agacKes = (d.sayac.agacKes ?? 0) + 1;
  return n;
}
export function ciftlikAgacVur(d: CiftlikDurum, h: Harita, i: number): { bitti: boolean; odun: number; kalan: number; ilk: boolean } | null {
  if (!ciftlikAgacKesilirMi(h, i) || ciftlikAgacKesikMi(d, i)) return null;
  gunuAc(d);
  const once = d.kaynak.vurus[`c${i}`] ?? 0, gerek = ciftlikAgacVurusu(d, h, i);
  if (once + 1 < gerek) { d.kaynak.vurus[`c${i}`] = once + 1; return { bitti: false, odun: 0, kalan: gerek - once - 1, ilk: once === 0 }; }
  return { bitti: true, odun: ciftlikAgacKes(d, h, i), kalan: 0, ilk: once === 0 };
}

// ---- satış (Demirci) -----------------------------------------------------------------------
/** Fazla odun ve taş Demirci'ye satılır (geç oyunda birikenin yutağı). Yıldız satılmaz. */
export const KAYNAK_FIYAT: Record<KaynakId, number> = { odun: 2, tas: 1, yildiz: 0 };
export function kaynakSat(d: CiftlikDurum, k: KaynakId, adet: number): number {
  const n = Math.max(0, Math.min(Math.floor(adet), d.kaynak[k]));
  const altin = n * KAYNAK_FIYAT[k];
  if (!n || !altin) return 0;
  d.kaynak[k] -= n;
  d.altin += altin;
  d.bugunKazanc += altin;
  d.sayac.kazanc = (d.sayac.kazanc ?? 0) + altin;
  return altin;
}
