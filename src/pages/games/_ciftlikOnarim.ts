// 🗿 Kelime Çiftliği — ONARIM ANITLARI (saf kurallar; React/three yok).
//
// `docs/ciftlik-ana-plan.md` §7.2. Oyunun UZUN hedefi: Dağ Köyü'nün yolunda altı solgun anıt durur.
// Her biri altın, iki-üç farklı yerden malzeme ve 🌟 kelime yıldızı ister; sırayla onarılır ve her
// biri KALICI bir şey açar. Altı anıt = 68 000 altın (bugünkü bütün dükkânın ≈ dört katı) + 238 yıldız
// (yıldız yalnız doğru bilinen kartlardan gelir: anıt bilgiyle onarılır, uykuyla değil).
//
// ⚠️ Sayılar BAŞLANGIÇ DEĞERİ; bot ölçümüyle ayarlanır. ⚠️ Anıt mevsimlik şey İSTEMEZ (hikâye
// mevsime takılmasın). ⚠️ Sakin kipte Gölge Mağarası yok: Işık Kulesi ışık tozu istemez.
import { KX, KZ } from "./_ciftlikKoyOlcek";
import { urunHarca, eldekiAdet, xpEkle, URUNLER, type CiftlikDurum, type UrunId } from "./_ciftlikMantik";
import { bedelYeterMi, bedelDus, type Bedel } from "./_ciftlikKaynak";

export type OnarimId = "cesme" | "kopru" | "fener" | "orman" | "degirmen" | "isik";
export interface Onarim {
  id: OnarimId; ikon: string; ad: string; renk: string;
  /** İngilizce adı (anlamca: "Meydan Çeşmesi" → "Square Fountain"). */
  adEn: string;
  altin: number; bedel: Bedel;
  /** Sepetten istenen ürün (normal ya da altın). */
  urun?: { id: UrunId; adet: number };
  /** Onarılınca kalıcı olarak ne olur (ekranda yazar). */
  odul: string;
  odulEn: string;
}
export const ONARIMLAR: Onarim[] = [
  { id: "cesme", ikon: "⛲", ad: "Meydan Çeşmesi", adEn: "Square Fountain", renk: "#4fc3f7", altin: 500, bedel: { yildiz: 8 }, urun: { id: "havuc", adet: 10 }, odul: "Çeşme akar: her sabah bir kelime yıldızı gelir", odulEn: "The fountain flows: a word star comes every morning" },
  { id: "kopru", ikon: "🌉", ad: "Taş Kemer", adEn: "Stone Arch", renk: "#ffb74d", altin: 1500, bedel: { tas: 40, bakir: 12, yildiz: 15 }, odul: "Madenci cevher ve kristale %25 fazla öder", odulEn: "The Miner pays 25% more for ore and crystals" },
  { id: "fener", ikon: "🏮", ad: "Yol Feneri", adEn: "Road Lamp", renk: "#fff176", altin: 4000, bedel: { odun: 80, mavi: 8, yildiz: 25 }, odul: "En çok enerjin kalıcı +10", odulEn: "Your top energy goes up by 10 forever" },
  { id: "orman", ikon: "🌲", ad: "Orman Kapısı", adEn: "Forest Gate", renk: "#81c784", altin: 9000, bedel: { odun: 120, gumus: 20, yildiz: 40 }, odul: "Her kütükten iki kat odun", odulEn: "Two times more wood from every log" },
  { id: "degirmen", ikon: "🌾", ad: "Yel Değirmeni", adEn: "Windmill", renk: "#f48fb1", altin: 18000, bedel: { tas: 80, altin: 24, yildiz: 60 }, urun: { id: "yun", adet: 12 }, odul: "Hayvanlar her sabah tok: hepsi iki ürün verir", odulEn: "Animals are full every morning: they all give two times more" },
  { id: "isik", ikon: "🗼", ad: "Işık Kulesi", adEn: "Light Tower", renk: "#ce93d8", altin: 35000, bedel: { isik: 20, beyaz: 8, yildiz: 90 }, odul: "Vadi Şenliği! Köydeki alıcılar %50 fazla öder; sera açılır: her mevsimin tohumu hep satılır", odulEn: "Valley Festival! Buyers in the village pay 50% more; the greenhouse opens: seeds of every season are always for sale" },
];
export const ONARIM_XP = 40;
/** Anıtların köydeki yerleri (yerel hücre; yürünmez). Orta yolun iki yanında üçer tane: "Anıt Yolu". */
const ANIT_SOL = KX(17) - 1, ANIT_SAG = KX(17) + 4, ANIT_Z = KZ(5) + 3;
export const KOY_ANITLARI: Record<OnarimId, { x: number; z: number }> = {
  // Anıt Yolu: ana yolun iki yanında, aralarında birer kare boşlukla (yol KX(17) … KX(17)+3).
  cesme: { x: ANIT_SOL, z: ANIT_Z }, kopru: { x: ANIT_SAG, z: ANIT_Z }, fener: { x: ANIT_SOL, z: ANIT_Z + 2 },
  orman: { x: ANIT_SAG, z: ANIT_Z + 2 }, degirmen: { x: ANIT_SOL, z: ANIT_Z + 4 }, isik: { x: ANIT_SAG, z: ANIT_Z + 4 },
};
export const anitHucresiMi = (x: number, z: number) => ONARIMLAR.some((o) => KOY_ANITLARI[o.id].x === x && KOY_ANITLARI[o.id].z === z);
/** (x, z) yerel noktası bir anıtın dibinde mi (yol tarafından yaklaşılır). */
export const anitYakinMi = (x: number, z: number) => ONARIMLAR.some((o) => Math.hypot(KOY_ANITLARI[o.id].x + 0.5 - x, KOY_ANITLARI[o.id].z + 0.5 - z) < 1.3);

export const onarildiMi = (d: CiftlikDurum, id: OnarimId) => d.onarim.includes(id);
export const onarilanSayisi = (d: CiftlikDurum) => ONARIMLAR.filter((o) => onarildiMi(d, o.id)).length;
/** Sıradaki anıt (hepsi bittiyse null). */
export const siradakiOnarim = (d: CiftlikDurum): Onarim | null => ONARIMLAR.find((o) => !onarildiMi(d, o.id)) ?? null;
/** Bu kayıt için gerçek bedel (Sakin kipte ışık tozu istenmez). */
export function onarimBedeli(d: CiftlikDurum, o: Onarim): Bedel {
  if (d.oyunModu !== "sakin" || !o.bedel.isik) return o.bedel;
  const b = { ...o.bedel };
  delete b.isik;
  return b;
}
export function onarimEngel(d: CiftlikDurum, o: Onarim): null | "bitti" | "sira" | "eksik" | "insaat" {
  if (onarildiMi(d, o.id)) return "bitti";
  if (d.insaat) return "insaat";
  if (siradakiOnarim(d)?.id !== o.id) return "sira";
  if (d.altin < o.altin || !bedelYeterMi(d, onarimBedeli(d, o))) return "eksik";
  if (o.urun && eldekiAdet(d, o.urun.id) < o.urun.adet) return "eksik";
  return null;
}
/** Anıtı onar: bedeli düşer, kalıcı ödülü açar. */
export function onar(d: CiftlikDurum, id: OnarimId): boolean {
  const o = ONARIMLAR.find((x) => x.id === id);
  if (!o || onarimEngel(d, o)) return false;
  d.altin -= o.altin;
  bedelDus(d, onarimBedeli(d, o));
  if (o.urun) urunHarca(d, o.urun.id, o.urun.adet);
  d.onarim.push(id);
  d.sayac.onarim = (d.sayac.onarim ?? 0) + 1;
  xpEkle(d, ONARIM_XP);
  return true;
}
export const onarimUrunAdi = (o: Onarim) => (o.urun ? `${URUNLER[o.urun.id].ikon} ${URUNLER[o.urun.id].ad}` : "");

// ---- 🔨 onarım SÜRER: usta günlerce çalışır -------------------------------------------------
/*
 * Kullanıcı (12 Kasım 2026): *"Işık Kulesi tamir edildi ama tamir edildiyse bunu göster… okumak
 * istemeyen oyuncu olabilir. Ya da direkt tamir olmasın: bir tamirci gelsin, 5-10 gün tak tak diye
 * vursun."* Anıt artık bir dokunuşta onarılmaz: bedel ödenince USTA işe başlar, anıtın çevresine iskele
 * kurulur ve usta her gün çekiçle vurur. Süre anıtla büyür (2 … 7 gün). Bitince anıt görünür biçimde
 * değişir (ışık sütunu) ve çocuk köye geldiğinde kutlama oynar. Aynı anda tek anıt onarılır.
 */
export const ONARIM_GUNLERI: Record<OnarimId, number> = { cesme: 2, kopru: 3, fener: 4, orman: 5, degirmen: 6, isik: 7 };
export const suruyenOnarim = (d: CiftlikDurum): Onarim | null => (d.insaat ? ONARIMLAR.find((o) => o.id === d.insaat!.id) ?? null : null);
/** Ustanın işi bitmesine kalan gün (inşaat yoksa 0). */
export const insaatKalanGun = (d: CiftlikDurum) => (d.insaat ? Math.max(0, d.insaat.bitis - d.gun) : 0);
/** Bedeli öde ve ustayı işe başlat. */
export function onarimBaslat(d: CiftlikDurum, id: OnarimId): boolean {
  const o = ONARIMLAR.find((x) => x.id === id);
  if (!o || onarimEngel(d, o)) return false;
  d.altin -= o.altin;
  bedelDus(d, onarimBedeli(d, o));
  if (o.urun) urunHarca(d, o.urun.id, o.urun.adet);
  d.insaat = { id, bitis: d.gun + ONARIM_GUNLERI[id] };
  d.sayac.onarimBasla = (d.sayac.onarimBasla ?? 0) + 1;
  return true;
}
/** Sabah (ve oyun açılırken): ustanın işi bittiyse anıt onarılır. Biten anıtı döndürür. */
export function insaatKontrol(d: CiftlikDurum): Onarim | null {
  const o = suruyenOnarim(d);
  if (!d.insaat) return null;
  if (!o) { d.insaat = null; return null; }
  if (d.gun < d.insaat.bitis) return null;
  d.insaat = null;
  if (!d.onarim.includes(o.id)) d.onarim.push(o.id);
  d.sayac.onarim = (d.sayac.onarim ?? 0) + 1;
  d.sayac.anitKutla = ONARIMLAR.indexOf(o) + 1;          // köye gelince kutlama oynar
  xpEkle(d, ONARIM_XP);
  return o;
}
/** Ustanın durduğu yer (yerel): anıtın YOL tarafı. */
export const ustaYeri = (id: OnarimId) => { const a = KOY_ANITLARI[id]; return { x: a.x === ANIT_SOL ? a.x + 1.45 : a.x - 0.45, z: a.z + 0.5 }; };
