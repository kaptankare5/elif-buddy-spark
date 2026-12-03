// KOŞU KORİDORU — "doğru cevabın şeridi geçilebilir olmak zorunda".
//
// ⚠️ KULLANICI BİLDİRDİ: "kelime koşusu oyununda tam soruya doğru şıkta
// giriyordum, koşuda tam o şıktan tren çıktı, birde zor modda oynuyordum;
// son canımın bu şekilde gitmesi sinir bozucu."
//
// Kelime Koşusu'nda cevap vermenin TEK yolu doğru şeride GİRMEKTİR. Yani oyun
// çocuğu bir şeride mecbur bırakıp oraya tren koyarsa DOĞRU CEVABI
// CEZALANDIRMIŞ olur: kaçış yolu şerit değiştirmek, şerit değiştirmek de
// yanlış cevap vermek demek. Zor kademede tek can varken bu, oyunu bitiren
// bir haksızlık — üstelik öğrenmenin tam tersini öğretiyor ("bildiğin şıkka
// gitme").
//
// Bunun tersi tasarım olarak İYİDİR: DOĞRU CEVAP = AÇIK YOL. Yanlış şeritte
// engel olması cezalandırma değil, doğru cevabın ödülüdür — üstelik çocuk o
// şeride mecbur değil, oraya kendi gidiyor ve engeli önceden görüyor.
//
// Bu modül o garantinin ölçülerini tek yerde toplar; hem kapı KURULURKEN
// (hedefi geçilebilir bir şeride koymak için) hem de sonradan engel
// SERPİLİRKEN (o şeridi korumak için) aynı sayılar kullanılır.
//
// ⚠️ EKSEN: dünya oyuncuya doğru akar, `wz = D + localZ` BÜYÜR. Yani z'si
// daha NEGATİF olan şeyle DAHA SONRA karşılaşılır ve bir gövde `[wz-len, wz]`
// aralığını kaplar (çarpışma kodu da tam olarak böyle ölçüyor). Buradan:
//     kapıdan ÖNCE  = kapıdan az negatif  → GATE_APPROACH
//     kapıdan SONRA = kapıdan çok negatif → kapiPayi()

/** `Ent`in bu modülün ihtiyaç duyduğu kadarı (test kurgu nesne verebilsin). */
export interface KoridorEngeli {
  kind: string;
  lane?: number;
  localZ: number;
  len?: number;
  extraZ?: number;
  ramp?: boolean;
}

/**
 * Kapıya VARMADAN önce şeridin boş olması gereken mesafe. Çocuk cevabını
 * vermek için o şeride girmek zorunda; girişi engel kapatıyorsa şık fiilen
 * seçilemez. Sabittir: şerit değiştirmenin KENDİSİ hızlıdır (x ekseni 10/sn
 * üstel çekme, ~0.1 sn), hızla ölçeklenmesi gerekmiyor.
 */
export const GATE_APPROACH = 18;

/**
 * ⚠️ PAY MESAFE DEĞİL, SÜREDİR. Kapıdan sonra "kaç birim" boş kalacağını
 * sabit yazmak yanlış olurdu: oyun 9.75 birim/sn (Kolay başlangıç) ile 32
 * birim/sn (Zor tavan) arasında koşuyor — üç kattan fazla fark. 26 birimlik
 * sabit bir pay yavaşta gereksiz geniş (kapılar seyreliyor), hızlıda ise
 * 0.8 saniye ediyor ve çocuk yetişemiyor. Bu yüzden pay HIZLA ölçeklenir.
 *
 * `TEPKI_SN` (1.0 sn): trenden kaçmak ŞERİT DEĞİŞTİRMEK demek — görmek,
 * karar vermek, parmağı kaydırmak. 5-8 yaşta bunun altı yetmiyor.
 * `TEPKI_SN_YUMUSAK` (0.6 sn): bariyerde şerit değiştirmek GEREKMİYOR,
 * yerinde zıplamak/kaymak yetiyor — yani cevap tehlikeye girmiyor, yalnız
 * tepki lazım.
 * `PAY_TABAN` (12 birim): çok yavaşken bile gözle görülür bir nefes payı.
 */
export const TEPKI_SN = 1.0;
export const TEPKI_SN_YUMUSAK = 0.6;
export const PAY_TABAN = 12;

/** Kapıdan sonra o şeritte engel olmayacak mesafe (hıza göre). */
export function kapiPayi(speed: number, tip: "sert" | "yumusak"): number {
  return Math.max(PAY_TABAN, speed * (tip === "sert" ? TEPKI_SN : TEPKI_SN_YUMUSAK));
}

/**
 * Bu engel şeridi TIKIYOR mu, tıkıyorsa ne kadar sert?
 *   "sert"    → şerit değiştirmeden geçilemez (tren, karşıdan gelen tren)
 *   "yumusak" → yerinde zıplayarak/kayarak geçilir (bariyer, üst tabela)
 *   null      → engel değil (altın, pano, RAMPALI tren)
 *
 * ⚠️ RAMPALI TREN TIKAMAZ: çarpışma kodu rampalı trene `insideSolid` değil
 * `support` yazıyor — çocuk üstüne koşarak çıkıyor. Onu engel saymak kapıları
 * boş yere seyrelttirirdi.
 */
export function seritTikanikligi(e: KoridorEngeli, lane: number): "sert" | "yumusak" | null {
  if (e.lane !== lane) return null;
  if (e.kind === "train") return e.ramp ? null : "sert";
  if (e.kind === "oncoming") return "sert";
  if (e.kind === "low" || e.kind === "overhead") return "yumusak";
  return null;
}

/** Bir gövdenin `[wz-len, wz]` aralığı, kapı koridoruyla kesişiyor mu? */
function koridorKesisiyor(kapiWz: number, wz: number, len: number, pay: number): boolean {
  return wz - len < kapiWz + GATE_APPROACH && wz > kapiWz - pay;
}

/**
 * `kapiWz` konumundaki bir kapı için `lane` şeridi baştan sona temiz mi?
 * (Karşıdan gelen tren buraya DAHİL DEĞİL — o statik değil, bkz.
 * `karsiTrenSupuruyor`.)
 */
export function seritGuvenli(
  ents: KoridorEngeli[], D: number, kapiWz: number, lane: number, speed: number,
): boolean {
  for (const e of ents) {
    const tip = seritTikanikligi(e, lane);
    if (!tip) continue;
    const wz = D + e.localZ + (e.extraZ ?? 0);
    if (koridorKesisiyor(kapiWz, wz, e.len ?? 0, kapiPayi(speed, tip))) return false;
  }
  return true;
}

/**
 * ⚠️ KARŞIDAN GELEN TREN KORİDORU SÜPÜRÜR — "şu an nerede" diye bakmak
 * yetmez. Dünyaya göre saniyede 9 birim daha hızlı ilerlediği için kapıyı
 * MUTLAKA yakalar: kapı 70 birim ötede kurulurken 92 birim ötedeki karşı
 * tren, çocuk kapıya varana kadar tam kapının üstüne gelir (tavan hızda
 * ~2.9 sn × 9 = 26 birim fark kapatır). Ölçüm de bunu söylüyordu: haksız
 * çarpmaların bir kısmı buradan geliyordu.
 *
 * Bu yüzden şeride bakılmaz: koridorun ÖNÜNDE bir karşı tren varsa kapı hiç
 * kurulmaz (0.35 sn sonra yeniden denenir, tren geçip gider).
 */
export function karsiTrenSupuruyor(ents: KoridorEngeli[], D: number, kapiWz: number): boolean {
  return ents.some(
    (e) => e.kind === "oncoming" && D + e.localZ + (e.extraZ ?? 0) < kapiWz + GATE_APPROACH,
  );
}

/**
 * Kapı `kapiWz` konumuna kurulacak olsa, hangi şeritlere DOĞRU CEVAP
 * konabilir? Boş dizi = şimdi kurma, biraz bekle.
 */
export function guvenliSeritler(
  ents: KoridorEngeli[], D: number, kapiWz: number, speed: number,
): number[] {
  if (karsiTrenSupuruyor(ents, D, kapiWz)) return [];
  return [0, 1, 2].filter((l) => seritGuvenli(ents, D, kapiWz, l, speed));
}

/**
 * Sonradan doğan bir engel, açık kapının KORUNAN şeridine düşüyor mu?
 * (Kapı kurulurken şerit temizdi; sonradan oraya engel serpilirse aynı
 * haksızlık geri gelir — bu yüzden serpme anında da ölçülür.)
 */
export function korunanKoridorda(
  kapiWz: number,
  wz: number,
  len: number,
  tip: "sert" | "yumusak",
  speed: number,
): boolean {
  return koridorKesisiyor(kapiWz, wz, len, kapiPayi(speed, tip));
}

/**
 * ⚠️ AÇIK ŞERİT CEVABI ELE VERMESİN. Kapıdan önceki son saniyelerde yalnız
 * TEK bir şerit engelsizse ve doğru cevap hep oraya konursa, çocuk soruyu
 * dinlemeden "açık şeride gir" diye oynar — oyun ölçtüğünü ölçmez olur
 * (`tools/perf/kosuKapi.mts` bunu `ipucu` sütununda sayıyor: önlem alınmadan
 * Zor kademede 96 kapının 26'sı böyleydi, sonra 3).
 *
 * `SECIM_SN` şeridin gerçekten seçildiği pencere: 1.5 sn öncesindeki engeller
 * çoktan geçilmiş ve unutulmuş olur, ipucu sayılmaz.
 */
export const SECIM_SN = 1.5;

/** Kapıya giden son `SECIM_SN` saniyede hangi şeritler engelsiz? */
export function acikSeritler(
  ents: KoridorEngeli[], D: number, kapiWz: number, speed: number,
): boolean[] {
  const pencere = kapiWz + SECIM_SN * speed;
  return [0, 1, 2].map((l) => !ents.some((e) => {
    if (!seritTikanikligi(e, l)) return false;
    const wz = D + e.localZ + (e.extraZ ?? 0);
    return wz > kapiWz && wz < pencere;
  }));
}

/**
 * Doğru cevap hangi şeride konsun? Sıra: (1) GÜVENLİ olacak (kapıdan sonrası
 * temiz — asıl kural), (2) mümkünse cevabı ele vermeyecek, (3) mümkünse
 * önceden rezerve edilmiş şerit (kapı doğmadan önce trenlerden korunan şerit).
 */
export function hedefSeritSec(
  guvenli: number[], acik: boolean[], rezerve: number | null,
  rastgele: () => number = Math.random,
): number {
  const tekAcik = acik.filter(Boolean).length === 1;
  const aday = tekAcik ? guvenli.filter((l) => !acik[l]) : guvenli;
  const havuz = aday.length ? aday : guvenli;
  if (rezerve !== null && havuz.includes(rezerve)) return rezerve;
  return havuz[Math.floor(rastgele() * havuz.length)];
}
