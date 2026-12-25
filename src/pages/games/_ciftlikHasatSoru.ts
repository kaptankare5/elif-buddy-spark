// 🧺 Kelime Çiftliği — HASAT SORUSU (saf kurallar; React/three yok).
//
// `docs/ciftlik-ana-plan.md` §9.6. Kullanıcı: *"ürün topluyorken soru sorulsun… pencere açmadan,
// tarlada."* 8 Kasım'da parıltılı ekinin sorusu kaldırılmıştı: soru bir sınav penceresi olarak
// açılıyordu. Yeni biçim DÜNYANIN İÇİNDE (madendeki patlayan taş ve kelime dövüşüyle aynı dil):
//  1. Tarlada en az 3 olgun ekin varsa ve soru temposu izin veriyorsa 3 olgun ekinin üstünde birer
//     resimli kart belirir; kelime SESLE sorulur.
//  2. Doğru kartın altındaki bitkiyi toplayan 1 yerine 3 ürün alır (+ kelime yıldızı).
//  3. Yanlış bitkiyi toplayan normal 1 ürününü alır (CEZA YOK); doğru kart yeşil yanar, kelime yeniden söylenir.
//  4. Kartlı bitki ses bitmeden toplanamaz (kazara cevap koruması). Kartsız bitkiler her zaman
//     normal toplanır ve cevap sayılmaz.
//  5. Kartlar birbirinden en az 2 kare uzaktaki bitkilere konur: hangi bitkinin toplandığı belli olsun.
export const HASAT_SORU = {
  /** Kart sayısı (= şık sayısı) ve gereken en az olgun ekin. */
  kart: 3,
  /** Kartlı kareler arası en az uzaklık (Chebyshev). */
  aralik: 2,
  /** Çiftliğe gelince ilk soru en erken / iki soru arası en az (ms). */
  ilkMs: 5000, araMs: 50000,
  /** Doğru bilince fazladan gelen ürün (1 + 2 = 3). */
  bonus: 2,
  /** Kartlar açıldıktan sonra bu kadar ms cevapsız kalırsa soru kapanır (yazılmaz). */
  sureMs: 40000,
  /** Çocuk kartlara en çok bu kadar kare uzakken soru kurulur (kartları görsün). */
  gorus: 9,
  /**
   * Soru, çocuk HASADA BAŞLADIKTAN sonra gelir: son sorudan beri en az bu kadar ürün toplamış olmalı.
   * Kullanıcı: *"direkt soru gelmesin; bir iki tane toplasın, ondan sonra gelsin. Yoldan geçerken bir anda
   * soru sorulursa eğlenceli olmaz."*
   */
  onceHasat: 2,
  /** Kartlı ekin, çocuğa bu kadar yakınsa düğme ÖNCE ona gider (yakındaki kartsız ekine değil). */
  oncelik: 2.3,
} as const;

/** 🧤 Hasat eldiveni (Atölye, ⭐18) bonusu büyütür: 3 yerine 5 ürün. */
export const HASAT_BONUS_ELDIVEN = 4;
export const hasatBonusu = (eldiven: boolean) => (eldiven ? HASAT_BONUS_ELDIVEN : HASAT_SORU.bonus);

export interface Kare { x: number; z: number }
/**
 * 🎯 ŞIK ÖNCELİĞİ: soru açıkken düğme hangi kartlı ekine gider? Çocuğun önündeki (bakış yönüyle açısı dar)
 * ve erişimdeki kartlı ekinlerden en uygunu; yoksa −1 (düğme her zamanki hedefine gider).
 * Kullanıcı: *"bir şey hasat edecekse öncelik bu üçünden biri olsun; en yakınında başka bir ekin olsa bile."*
 */
export function oncelikliKart(kartlar: readonly Kare[], ox: number, oz: number, yon: number, erisim: number = HASAT_SORU.oncelik): number {
  return oncelikliNokta(kartlar.map((k) => ({ x: k.x + 0.5, z: k.z + 0.5 })), ox, oz, yon, erisim);
}
/**
 * `oncelikliKart`ın dünya noktalarıyla olanı (kare ortası değil, noktanın kendisi): hayvan sorusunda
 * kartlar hayvanların üstündedir (`_ciftlikHayvanSoru.ts`). Aynı kural: önündeki, yakın olan.
 */
export function oncelikliNokta(noktalar: readonly Kare[], ox: number, oz: number, yon: number, erisim: number): number {
  const fx = Math.sin(yon), fz = Math.cos(yon);
  let en = -1, enP = Infinity;
  noktalar.forEach((k, i) => {
    const dx = k.x - ox, dz = k.z - oz, m = Math.hypot(dx, dz);
    if (m > erisim) return;
    const on = m < 0.35 ? 1 : (dx * fx + dz * fz) / m;
    if (on < 0.2) return;                      // arkasındaki karta dönmez
    const p = m - on * 0.9;                    // önündeki, yakın olana tercih
    if (p < enP) { enP = p; en = i; }
  });
  return en;
}
const uzak = (a: Kare, b: Kare) => Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));
/**
 * Kart konacak kareler: çocuğa en yakın olgun ekinlerden, birbirine `aralik`tan yakın olmayan `n`
 * tane. Bulunamazsa null (soru sorulmaz — az şıkla bozuk soru sorma).
 */
export function hasatSoruKareleri(olgun: readonly Kare[], ox: number, oz: number, n: number = HASAT_SORU.kart, aralik: number = HASAT_SORU.aralik, gorus: number = HASAT_SORU.gorus): Kare[] | null {
  const out = enYakinAyriklar(olgun, (k) => ({ x: k.x + 0.5, z: k.z + 0.5 }), ox, oz, n, (a, b) => uzak(a, b) >= aralik, gorus);
  return out.length === n ? out : null;
}
/**
 * Şık yeri seçmenin ortak kuralı (tarla ve hayvan sorusu): görüşteki adaylardan çocuğa en yakın
 * olanlar, birbirinden AYRIŞAN (`ayrik`) en çok `n` tane. Sıra kararlıdır (uzaklık, sonra z, sonra x).
 */
export function enYakinAyriklar<T>(adaylar: readonly T[], konum: (t: T) => Kare, ox: number, oz: number, n: number, ayrik: (a: T, b: T) => boolean, gorus: number): T[] {
  const sirali = adaylar
    .map((t) => { const p = konum(t); return { t, p, m: Math.hypot(p.x - ox, p.z - oz) }; })
    .filter((a) => a.m <= gorus)
    .sort((a, b) => a.m - b.m || a.p.z - b.p.z || a.p.x - b.p.x);
  const out: T[] = [];
  for (const a of sirali) {
    if (out.every((b) => ayrik(a.t, b))) out.push(a.t);
    if (out.length === n) break;
  }
  return out;
}

/**
 * 👆 UZAKTAKİ KARTA DOKUNUŞ (üçüncü canlı kontrol, 20 Aralık 2026): dokunuş yürütmez, önündekini toplar (kullanıcının kuralı).
 * Kartlı soru açıkken çocuk doğru resme dokununca oyun ÖNÜNDEKİ ekini topluyor, cevap yanlış sayılıyordu. Dokunulan kart
 * çocuğun önündeki değilse dokunuş hiçbir şey toplamaz (kart parlar, çocuk oraya joystick'le yürür). Kartın yeri çocuğun
 * önündeki noktaya (`on`) `ONUNDEKI_KART_PAYI`ndan yakınsa o kart önündedir: dokunuş olağan işi yapar.
 */
export const ONUNDEKI_KART_PAYI = 0.9;
export const onundekiKartMi = (kart: { x: number; z: number }, on: { x: number; z: number }) =>
  Math.hypot(kart.x - on.x, kart.z - on.z) < ONUNDEKI_KART_PAYI;
/**
 * Karta dokunuş TOPLAR MI? Düğmenin seçtiği kart (`secili`: başında 🧺 olan, halkası parlayan; `oncelikliKart`) dokununca da
 * toplanır: düğme `HASAT_SORU.oncelik` kadar uzağa erişir, dokunuş yalnız `onundekiKartMi`ye bakınca çocuk doğru kartın yanına
 * yürüyüp seçili karta dokunuyor, kart yalnız parlıyordu (22 Aralık 2026, gözle kontrol). Seçili BAŞKA kartsa dokunuş onu
 * toplamaz (yanlış sayılmasın); seçili kart yoksa eski kural geçerli.
 */
export const kartaDokunusToplar = (dokunulan: number, secili: number, onunde: boolean) =>
  secili >= 0 ? dokunulan === secili : onunde;
/** Kartlı sorunun şıkları nerede: tarladaki kareler, kümesteki hayvanlar, kovanlar ya da madendeki hücreler (kart sırasıyla). */
export interface KartliSoru { bitti: boolean; tarla?: readonly Kare[]; hayvan?: ReadonlyArray<{ id: number }>; kovan?: ReadonlyArray<{ id: number }>; yaratik?: readonly number[]; hucreler: readonly number[] }
/** 🎯 Düğmenin hedefi hangi kart (−1 = hiçbiri)? Kartın parlaması da karta dokunuş da bunu okur. */
export function seciliKart(hedef: { tur: string; x?: number; z?: number; id?: unknown; i?: number } | null, soru: KartliSoru | null): number {
  if (!soru || soru.bitti || !hedef) return -1;
  if (soru.tarla && hedef.tur === "kare") return soru.tarla.findIndex((c) => c.x === hedef.x && c.z === hedef.z);
  if (soru.hayvan && hedef.tur === "hayvan") return soru.hayvan.findIndex((c) => c.id === hedef.id);
  if (soru.kovan && hedef.tur === "kovan") return soru.kovan.findIndex((c) => c.id === hedef.i);
  return hedef.tur === "magara" && hedef.i !== undefined ? soru.hucreler.indexOf(hedef.i) : -1;
}
/** Dokunuşun baktığı soru: tarla, kümes, kovan ve levhalı taşçıklar (yıldızlı taşta dokunuş, çocuğun baktığı taşa vurur). */
export const kartaDokunulurMu = <S extends KartliSoru>(soru: S | null): soru is S => !!soru && !soru.bitti && !!(soru.tarla || soru.hayvan || soru.kovan || soru.yaratik);
/**
 * 👆 Kartlı soru açıkken ekrana dokunuş: "topla" (düğmenin işi yapılır), "parla" (uzak kart; hiçbir şey toplanmaz) ya da
 * null (dokunulan yerde kart yok). `on`: çocuğun önündeki nokta.
 */
export function kartDokunusu(kart: { n: number; x: number; z: number } | null, soru: KartliSoru, hedef: Parameters<typeof seciliKart>[0], on: Kare): "topla" | "parla" | null {
  if (!kart) return null;
  return kartaDokunusToplar(kart.n, seciliKart(hedef, soru), onundekiKartMi(kart, on)) ? "topla" : "parla";
}
