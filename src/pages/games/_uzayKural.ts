/**
 * Uzay Savaşı'nın ADALET kuralları — saf işlevler (oyun ve bekçi AYNI işlevi çağırır).
 *
 * ⚠️ Kısıt varken rastgele denemeyle yer seçilmez, TARANIR (`oyun-ortak.md`): şerit adayları sabit adımlı bir
 * listedir; geçerli olanlar süzülür, sonra aralarından seçilir. Kısıt YEDEK yolda da geçerlidir.
 */

/** Tick süresi (ms) — oyunun sabit adımı. */
export const TICK_MS = 32;

// ------------------------------------------------------------------ geometri (oyun ve bekçi ortak)
/** Gemi alanın alt ~%45'inde serbest: geminin MERKEZİ bu yüzdenin üstüne çıkamaz. */
export const GEMI_UST = 55;
/** Geminin çarpışma yarıçapı (px; görselden küçük: cömert). */
export const GEMI_R = 24;
/** Meteorun çizim boyu (px). */
export const METEOR_PX = 48;
/** Enerji topunun çizim boyu (px). */
export const MERMI_PX = 12;
/** Çarpışma cömertliği (px): iki şeyin kenarı bu kadar iç içe geçmeden çarpma sayılmaz. */
export const CARPISMA_PAYI_PX = 8;

/**
 * Tepki payı (SÜRE): yanlış karta isabet ancak hem o kart hem hedef en az bu kadar süredir TAM görünürken
 * cevap sayılır. Ekrana yeni giren bir çeldiriciye, çocuk onu görmeden attığı topun değmesi çocuğun seçimi
 * değildir ("göremedim" ile "bilmiyorum" aynı şey değil).
 */
export const YANLIS_TEPKI_MS = 700;

// ------------------------------------------------------------------ ateş: DOKUNUNCA (kendiliğinden değil)
/**
 * Gemi kendiliğinden ateş ETMEZ (veli: "çocuk sürekli ateş ederse doğru şeyi vuracak"). Ateş = ekrana KISA
 * dokunuş: parmak bu süreden kısa basılı kalır ve bu kadardan az kayarsa. Sürükleme gemiyi sürer, ateş etmez.
 */
// ⚠️ Küçük çocuğun dokunuşu yavaş ve kaygındır (denetçi, 27 Kasım 2026): sınır dar olursa atış yutulur ve çocuk
// ateş edemez. Sürükleme KAYMAYLA ayrılır; süre yalnız "parmağını bırakıp unuttu" basışını ayıklar.
export const DOKUNUS_MS = 600;
/** Kısa dokunuşta parmağın en çok kayabileceği yol (px; bu kadar ya da fazlası sürüklemedir). */
export const DOKUNUS_KAYMA_PX = 20;
/** İki atış arası en kısa süre: hızlı dokunuşlar kaybolmaz (sıraya girer) ama sınırsız yağmur da olmaz. */
export const ATES_ARA_MS = 150;
/** Sırada bekleyebilecek en çok atış isteği (fazlası düşer). */
export const ATES_KUYRUK_MAX = 2;

/** Parmak kalktı: bu basış ATEŞ mi (kısa ve kaymadan), yoksa sürükleme mi? */
export function dokunusAtesMi(sureMs: number, kaymaPx: number): boolean {
  return sureMs >= 0 && sureMs < DOKUNUS_MS && kaymaPx < DOKUNUS_KAYMA_PX;
}

/** Yeni bir atış isteğini sıraya ekler (tavanlı). */
export function atesIstegiEkle(kuyruk: number): number {
  return Math.min(ATES_KUYRUK_MAX, kuyruk + 1);
}

/**
 * Bu tick bir top çıkar mı? Sırada istek olmalı ve son atıştan `ATES_ARA_MS` geçmiş olmalı. `serbest` değilse
 * (dost gemi sahnede, namlu paket geminin sütununda değil) istek DÜŞER: gemi sonradan oraya girince
 * kendiliğinden ateşlemesin. Dönüş: atılacak mı, sıranın yeni hâli.
 */
export function atesAdimi(kuyruk: number, saat: number, sonAtes: number, serbest: boolean): { at: boolean; kuyruk: number } {
  if (kuyruk <= 0) return { at: false, kuyruk: 0 };
  if (saat - sonAtes < ATES_ARA_MS) return { at: false, kuyruk };
  if (!serbest) return { at: false, kuyruk: 0 };
  return { at: true, kuyruk: kuyruk - 1 };
}

/**
 * Meteorun en az uyarı süresi: kaya ekranda GÖRÜNDÜĞÜ andan gemiye DEĞEBİLECEĞİ ilk ana kadar geçen süre bunun
 * altına inmez — zorluk ve bölüm hızlandırsa da (taban).
 */
export const METEOR_TEPKI_MS = 1300;
/** Meteor düşmeden önce üst kenarda yumuşak bir iz belirir (süre). */
export const METEOR_UYARI_MS = 800;

/** Şerit adayları (yüzde, sabit adım) — tarama listesi. */
export function seritAdaylari(kenar: number, adim = 2): number[] {
  const out: number[] = [];
  for (let x = kenar; x <= 100 - kenar + 1e-6; x += adim) out.push(x);
  return out;
}

/**
 * HEDEFİN şeridi: hedef HER HÂLÜKÂRDA gönderilir (sorulan kart ekranda olmak zorunda), o yüzden reddedilmez;
 * ekrandakilere (kartlar VE düşen meteorlar) en uzak aday seçilir. Eşitlik varsa adaylardan biri rastgele.
 */
export function hedefSeridiSec(digerX: number[], kenar: number, rnd: () => number = Math.random): number {
  const adaylar = seritAdaylari(kenar);
  if (digerX.length === 0) return adaylar[Math.floor(rnd() * adaylar.length)];
  let enIyi = -1;
  let enIyiler: number[] = [];
  for (const c of adaylar) {
    const d = digerX.reduce((m, x) => Math.min(m, Math.abs(x - c)), Infinity);
    if (d > enIyi + 1e-6) { enIyi = d; enIyiler = [c]; }
    else if (Math.abs(d - enIyi) <= 1e-6) enIyiler.push(c);
  }
  return enIyiler[Math.floor(rnd() * enIyiler.length)];
}

/**
 * ÇELDİRİCİNİN şeridi: hedefin SÜTUNUNA (geminin hedefi vurmak için girmesi gereken bant) giremez; üst banttaki
 * kartlarla da üst üste binemez. Geçerli aday yoksa `null` — çeldirici zorunlu değil, o tur atlanır.
 */
export function celdiriciSeridiSec(
  hedefX: number | null,
  sutunYari: number,
  ustBantX: number[],
  minAra: number,
  kenar: number,
  rnd: () => number = Math.random,
): number | null {
  const gecerli = seritAdaylari(kenar).filter((c) =>
    (hedefX == null || Math.abs(c - hedefX) >= sutunYari) &&
    ustBantX.every((x) => Math.abs(x - c) >= minAra));
  if (gecerli.length === 0) return null;
  return gecerli[Math.floor(rnd() * gecerli.length)];
}

/** Yasak bir sütun: merkezi `x`, yarı genişliği `yari` (ikisi de yüzde). */
export interface YasakSutun { x: number; yari: number }

/**
 * Bütün yasak sütunların DIŞINDA kalan bir şerit (tarama). METEOR bununla doğar: hedefin sütunu (geniş: gemi
 * oraya girmek zorunda), çeldiricilerin sütunları (meteor kartın yüzünü örtmesin) ve üst banttaki meteorlar.
 * Geçerli aday yoksa `null` — meteor zorunlu değil.
 */
export function bosSeritSec(yasaklar: YasakSutun[], kenar: number, rnd: () => number = Math.random): number | null {
  const gecerli = seritAdaylari(kenar).filter((c) => yasaklar.every((y) => Math.abs(c - y.x) >= y.yari));
  if (gecerli.length === 0) return null;
  return gecerli[Math.floor(rnd() * gecerli.length)];
}

// ------------------------------------------------------------------ meteor (adalet süreyle)
/** Gemi ile meteorun merkezleri bu kadar yaklaşınca (px) çarpışırlar. */
export const meteorCarpmaYaricapi = () => GEMI_R + METEOR_PX / 2 - CARPISMA_PAYI_PX;
/** Meteor çarpıyor mu (merkezler arası px fark). Oyun bu işlevle sınar. */
export const meteorCarparMi = (dxPx: number, dyPx: number) => Math.hypot(dxPx, dyPx) < meteorCarpmaYaricapi();
/** Meteorun doğduğu yükseklik (yüzde): kaya üst kenarın HEMEN üstünde, görünmez. */
export const meteorDogusY = (alanBoyPx: number) => -(METEOR_PX / 2 + 2) / alanBoyPx * 100;
/** Kaya ekranda görünüyor mu (alt kenarı alanın içine girdi mi). */
export const meteorGorunurMu = (y: number, alanBoyPx: number) => y + (METEOR_PX / 2) / alanBoyPx * 100 > 0;

/**
 * Meteorun düşüş hızı (%/tick). Hız çarpanıyla artar ama TAVANLANIR: kaya GÖRÜNDÜĞÜ andan (merkezi üst kenarın
 * yarı boy üstünde) gemiye DEĞEBİLECEĞİ ilk ana (gemi en üstte, `GEMI_UST`; merkezler arası çarpışma yarıçapı)
 * kadar en az `METEOR_TEPKI_MS` geçer. Tick ayrıklığı için bir adım pay bırakılır (görünme ve değme anları
 * tick'e yuvarlanır).
 */
export function meteorDusus(hizCarpani: number, alanBoyPx: number, taban = 0.7): number {
  const yolPx = GEMI_UST / 100 * alanBoyPx - meteorCarpmaYaricapi() + METEOR_PX / 2;
  const yol = Math.max(1, yolPx) / alanBoyPx * 100;
  const tavan = yol / (Math.ceil(METEOR_TEPKI_MS / TICK_MS) + 1);
  return Math.min(tavan, taban * Math.min(1.6, Math.max(0.5, hizCarpani)));
}

// ------------------------------------------------------------------ cevap kuralları
/** Soru başladı mı? Soru sesinin başladığı andan ÖNCE gelen isabet ne doğru ne yanlış yazılır. */
export function soruAcikMi(saat: number, soruBasladi: number | null): boolean {
  return soruBasladi != null && saat >= soruBasladi;
}

/** Gemi (orta topun çıktığı x) kartın vuruş bandında mı — orta top bu sütundan çıkarsa karta değer (px). */
export function vurusBandinda(dxPx: number, kartYariEnPx: number): boolean {
  return Math.abs(dxPx) < kartYariEnPx + MERMI_PX / 2;
}

export interface YanlisIsabet {
  saat: number;
  /** Vurulan kartın TAM göründüğü an (`null` = henüz görünmedi). */
  kartGorundu: number | null;
  /** Hedefin TAM göründüğü an (`null` = ekranda değil / görünmedi). */
  hedefGorundu: number | null;
  /** Sorunun başladığı an (soru sesi / tabela / şimşek glifi). */
  soruBasladi: number | null;
  /** Soru değişiyor (kilit): bu sırada gelen vuruş yazılmaz (aynı hedefe iki "yanlış" yazılmasın). */
  kilit: boolean;
}

/**
 * Yanlış isabet CEVAP sayılır mı? Atış çocuğun DOKUNUŞUYLA çıktığı için bilerek yapılmıştır; nişan süresi
 * aranmaz. Şartlar: kilit yok; soru başlamış; kart ve hedef tepki payı kadar TAM görünür.
 */
export function yanlisSayilirMi(g: YanlisIsabet): boolean {
  if (g.kilit) return false;
  if (!soruAcikMi(g.saat, g.soruBasladi)) return false;
  if (g.kartGorundu == null || g.hedefGorundu == null) return false;
  return g.saat - g.kartGorundu >= YANLIS_TEPKI_MS && g.saat - g.hedefGorundu >= YANLIS_TEPKI_MS;
}

/** Geminin bir karta çarpmasının sonucu. */
export type CarpismaSonucu = "yakaladi" | "zararsiz" | "kalkan" | "can";

/**
 * Gemi karta çarptı: ne olur? DOĞRU kart "yakalandı" demektir (doğru cevap, can gitmez, ceza yok). Soru
 * açık değilken (başlamadı ya da kilitli) hedefe değmek zararsızdır. Çeldiriciye çarpma kalkanı yer, kalkan
 * yoksa bir can götürür (soru yenilenmez, SRS'e yazılmaz).
 */
export function carpismaSonucu(o: { hedef: boolean; soruAcik: boolean; kilit: boolean; kalkan: boolean }): CarpismaSonucu {
  if (o.hedef) return o.soruAcik && !o.kilit ? "yakaladi" : "zararsiz";
  return o.kalkan ? "kalkan" : "can";
}

/**
 * Bu sorunun ŞIKLARI (SRS'e giden `shownIds`): ekranda GÖRÜNEN, soluk olmayan kartların TEKİL kimlikleri;
 * hedef hep içinde ve başta, seçilen (vurulan) kart hemen ardından; o turun gerçek şık sayısını (`sikSayisi`)
 * geçmez. Sonra turun kendi şıkları, en son önceki turdan kalan kartlar sayılır.
 */
export function secenekKimlikleri(
  ekrandaIds: string[], hedefId: string, turIds: string[], sikSayisi: number, secilenId?: string,
): string[] {
  const tekil = new Set(ekrandaIds);
  const out = [hedefId];
  if (secilenId && secilenId !== hedefId) out.push(secilenId);
  for (const id of turIds) if (id !== hedefId && tekil.has(id) && !out.includes(id)) out.push(id);
  for (const id of ekrandaIds) if (!out.includes(id)) out.push(id);
  return out.slice(0, Math.max(1, sikSayisi));
}
