// KELİME YARIŞI — PİSTLER VE PİST GEOMETRİSİ
//
// ⚠️ NEDEN AYRI MODÜL: pist tablosu ile eğri örnekleme/kapı yerleştirme
// hesabı oyunun sahne efektinin İÇİNDEYDİ. Yeni pist eklemek bir eğri
// tasarlamak demek ve eğrinin kurallara uyduğu (kapı viraj çıkışına
// düşmüyor, yol kendi üstüne binmiyor, tur süresi makul) ancak aynı hesabı
// ÇALIŞTIRARAK görülebilir. Oyun ve bekçi (`kartPist.test.ts`) artık aynı
// fonksiyonları kullanıyor — test kopya bir hesap değil, oyunun kendisini
// ölçüyor.
import * as THREE from "three";

/**
 * Pistin görsel dünyası: dekor (ağaç/kaktüs/çam/palmiye…), zemin rengi,
 * gökyüzü süsü. Oyun MANTIĞINI değiştirmez — yalnız sahne.
 */
export type PistTema = "bahce" | "col" | "gece" | "kar" | "sahil" | "seker" | "orman" | "gokkusagi";

// Kontrol noktaları XZ düzleminde; y ile hafif tepe/iniş verilebilir.
// Eğri KAPALI (son nokta ilkine bağlanır) — tur atmak için şart.
export interface TrackDef {
  name: string;
  tema: PistTema;
  /** Seçim ekranındaki karonun simgesi. */
  emoji: string;
  roadHalf: number;          // yol yarı genişliği
  gates: number;             // tur başına soru kapısı
  bananas: number;           // piste serpilen sabit muz sayısı
  pads: number;              // hız rampası sayısı
  /**
   * Zıplama rampası ve altın DİZİSİ sayısı (Kasım 2026). Araştırma: MKW'nin
   * kendi itirafı "düz yol nereye gidersen git aynı hissettiriyor"; çocuk
   * için her 5-10 sn'de bir olay olmalı. Rampa ve altın, muz ve hız
   * rampasıyla AYNI kuralla yerleşir: soru penceresine düşmez.
   */
  rampalar: number;
  paralar: number;
  botSkill: [number, number];
  sky: [number, number];     // gökyüzü gradyanı (üst, alt)
  grass: number;             // pist dışı zemin rengi
  road: number;
  pts: [number, number, number][];
}

// Pist noktaları geniş yazıldı (okunabilirlik), sahneye bu çarpanla küçülür.
// Ölçeksiz hâlde bir tur ~1100 birim = 40 sn sürüyordu; 2 turluk yarış çocuk
// için çok uzundu. Küçültmek aynı zamanda virajları sıkılaştırıp "kart"
// hissini artırıyor.
// 0.7 → 1.0: pist %43 uzadı. Yan fayda: viraj yarıçapları da büyüdüğü için
// eğrilik düştü, kapılar daha uzaktan görünüyor.
export const TRACK_SCALE = 1.0;

// Pist uzadı → aynı örnek sayısında segmentler uzar ve virajlar köşeli
// görünür. Örnek sayısı da orantılı artar; yol TEK mesh olduğu için
// maliyeti yalnız üçgen sayısı, çizim çağrısı değil.
// 1200 → 2400 (Kasım 2026, BÜYÜK PİSTLER): tur 1100-1500 birimden
// 2850-4750 birime çıktı; 1200 örnekte segment 4 birime uzuyordu.
export const SAMPLES = 2400;

/** Kapının ÖNÜNDE dekor konmayan görüş koridoru (birim). */
export const KAPI_GORUS = 100;
/**
 * Başlangıç çizgisinden sonra kapı konmayan pay (birim).
 *
 * ⚠️ 110 → 150: ilk kapının sorusu yarışın İLK KARESİNDE çalıyor (önceki
 * kapı yok, bekleme yok). 110 birimde duran araçtan kapıya ~4.8 sn
 * kalıyordu — Gökkuşağı Yolu'nun ilk kapısı tam oraya (s=112) düştü.
 * 150 birim ≈ 6 sn: kalkış (0 → 30 birim/sn, 2.1 sn) + dinle + şerit seç.
 * Eski üç pistin ilk kapısı zaten 167+ (değişmedi — arama kümesinden en iyi
 * OLMAYAN adaylar çıkarıldı, en iyi aynı kaldı).
 */
export const KAPI_BAS_BOS = 150;

// ── SORU SESİNİN ZAMANI ────────────────────────────────────────────────
// Sabitlerin TEK kaynağı burası: oyun, bekçi (`kartSoruSesi.test.ts`) ve
// ölçüm aracı (`tools/perf/pist.mts`) aynı sayıyı okur.

/**
 * Soru kapısının sesi kapıdan kaç birim önce çalsın. Kart hızlı (27 b/sn):
 * 260 birim ≈ 9-10 sn. Çocuk dinleyip düşünüp şeridine yerleşebilsin.
 */
export const PROMPT_LEAD = 260;
/**
 * Bir kapı cevaplandıktan sonra SIRADAKİ sorunun çalması için beklenen en
 * az süre (sn). Pistler halka olduğu için kapı aralığı PROMPT_LEAD'e yakın
 * çıkabiliyor (Çöl Virajı 242 < 260, Yıldız Vadisi 280): sonraki sorunun
 * sesi, geçilen kapının "doğru/yanlış" melodisinin ÜSTÜNE binip duyulmuyordu
 * ("2. harfte ses gelmedi, sadece şıklar vardı").
 */
export const PROMPT_GAP = 1.6;
/**
 * Bekleme soruyu GECİKTİRİR, asla ATLATMAZ: kapıya bu kadar (birim)
 * kaldıysa beklenen ne olursa olsun sorulur.
 */
export const SORU_EMNIYET = 80;

/**
 * Sıradaki kapının sorusu ŞİMDİ sorulabilir mi?
 *
 * ⚠️ `efektSustu` ŞART (kullanıcı bildirdi: "Çöl Virajı, 2. soruda ses
 * gelmedi"). Tarayıcıda ölçülünce iki çakışma çıktı: turun ilk sorusu
 * "🏁 TUR" melodisiyle AYNI KAREDE (çizgiyi geçmek kapıları sıfırlıyor,
 * ilk kapı zaten PROMPT_LEAD içinde olduğu için soru hemen çalıyordu), ve
 * yarışın ilk sorusu "BAŞLA!" sesinin 0.75 sn'lik motor kalkışının İÇİNDE.
 * Karar tek atımlık efektlerin GERÇEK bitişine bakar (audio.ts
 * `efektlerSustu`); elle yazılmış bekleme süresi her yeni efektte eskirdi.
 */
export function soruZamaniMi(o: {
  /** Bu kapı için kaç kez soruldu (0 = henüz sorulmadı). */
  said: number;
  /** Şimdiki zaman ve son kapının geçildiği an (sn). */
  simdi: number; sonKapiT: number;
  /** Kapıya kalan mesafe (birim). */
  kalan: number;
  /** Tek atımlık efektler (ding, tur melodisi, BAŞLA!) sustu mu? */
  efektSustu: boolean;
}): boolean {
  if (o.said !== 0) return false;
  if (o.kalan < SORU_EMNIYET) return true;
  return o.simdi - o.sonKapiT >= PROMPT_GAP && o.efektSustu;
}

// ── HIZ RAMPASI ─────────────────────────────────────────────────────────
/** Rampanın verdiği turbo süresi (sn). */
export const RAMPA_TURBO = 1.4;

/**
 * Bir karede rampa: turbo sayacı ve SES kararı.
 *
 * ⚠️ RAMPA HİÇ SES ÇIKARMIYORDU (kullanıcı: "hızlandırırken bir hızlanma
 * sesi eklesin"). Oyun önce `turboT = max(turboT, 1.4)` yazıyor, SONRA
 * `turboT < 1.35` diye bakıyordu — yazdığı değeri sınadığı için koşul hiçbir
 * karede doğru olmuyordu. Ses artık rampaya GİRİŞ anında çalar (bir önceki
 * karede rampada değildi, bu karede rampada): üstünde durduğu her karede
 * değil, bir kez. Turbo zaten açıkken (doğru kapıdan) rampaya girmek de
 * sesi çalar — çocuk rampaya bastığını duymalı.
 */
export function rampaAdimi(o: { turboT: number; icinde: boolean; oncekiIcinde: boolean }): { turboT: number; ses: boolean } {
  return {
    turboT: o.icinde ? Math.max(o.turboT, RAMPA_TURBO) : o.turboT,
    ses: o.icinde && !o.oncekiIcinde,
  };
}

// ── MUZLAR SORU KELİMESİNİN ÜSTÜNE DÜŞMEZ ───────────────────────────────
/** Kapının ÖNÜNDE engelsiz pay geniş, arkasında dar (Partisi'yle aynı gerekçe). */
export const GATE_CLEAR_BEFORE = 120;
export const GATE_CLEAR_AFTER = 30;

/** `s` bir kapının engelsiz payında mı? (muz ve hız rampası konmaz) */
export function kapiYakininda(o: PistOrnek, gateSs: number[], s: number): boolean {
  return gateSs.some((gs) => {
    const d = o.wrapS(gs - s);
    return d < GATE_CLEAR_BEFORE || o.TRACK_LEN - d < GATE_CLEAR_AFTER;
  });
}

/** En uzun soru kaydı (sn). Ölçüm (`kartSoruSesi.cjs`): 0.55-0.9 sn. */
export const KELIME_SN = 1.0;
/** KartGame'in hız uçları: TURBO_MAX (doğru kapı) ve MUD_MAX (yanlış kapı). */
const HIZ_TAVAN = 46, HIZ_CAMUR = 9;
/** Muz sorunun hemen ÖNÜNDE de olmasın: kayan çocuk soruyu savrulurken duyar. */
const MUZ_ONCE_PAY = 15;
/** Kaydırılan muz pencerenin sınırına yapışmasın. */
const MUZ_KAYDIR_PAY = 10;

/**
 * Bir kapının sorusunun pistte ÇALABİLECEĞİ aralık — kapıdan ÖNCEKİ mesafe
 * olarak [yakin, uzak]. Sorunun başladığı yer hıza bağlı (`PROMPT_GAP`
 * saniye cinsinden: doğru kapıdan sonra turbo 46 b/sn, yanlıştan sonra
 * çamur 9 b/sn), iki uç birlikte alınır. Turun İLK kapısının sorusu
 * çizgiden önce sorulamaz (kapılar çizgide sıfırlanır) — aşağıda.
 */
export interface SoruPenceresi { kapi: number; yakin: number; uzak: number }
export function soruPencereleri(o: PistOrnek, gateSs: number[]): SoruPenceresi[] {
  const sirali = [...gateSs].sort((a, b) => a - b);
  return sirali.map((g, i) => {
    // Önceki kapıdan sonra (halka: turun ilk kapısı için önceki turun SON kapısı).
    const aralik = o.wrapS(g - sirali[(i - 1 + sirali.length) % sirali.length]);
    let basUzak = Math.min(PROMPT_LEAD, aralik - HIZ_CAMUR * PROMPT_GAP);
    let basYakin = Math.min(PROMPT_LEAD, aralik - HIZ_TAVAN * PROMPT_GAP);
    if (i === 0) {
      /**
       * Turun İLK kapısı: kapılar ancak TUR ÇİZGİSİNDE sıfırlanır, yani soru
       * çizgiden ÖNCE başlayamaz → en uzak başlangıç `min(PROMPT_LEAD, g)`
       * (1. turda önceki kapı yok, soru BAŞLA! biter bitmez sorulur).
       * En yakın başlangıç: 2. turda önceki turun son kapısının PROMPT_GAP'i
       * (yukarıdaki `aralik`) ve çizgideki "🏁 TUR" efekti (≤ 0.5 sn).
       * ⚠️ Büyük pistlerde (Kasım 2026) ilk kapı çizgiden çoğu zaman 260
       * birimden UZAK: soru çizgide değil kapıya 260 kala sorulur. Eski hesap
       * hep "çizgide" sanıyordu; tarayıcı ölçümü (bekçi) yakaladı.
       */
      basUzak = Math.min(PROMPT_LEAD, g);
      basYakin = Math.min(basYakin, g - HIZ_TAVAN * 0.5);
    }
    return { kapi: g, yakin: basYakin - HIZ_TAVAN * KELIME_SN, uzak: basUzak + MUZ_ONCE_PAY };
  });
}

/**
 * Sabit muzların yeri.
 *
 * ⚠️ ÖLÇÜLDÜ (`tools/perf/kartSoruSesi.cjs`): muzlar eşit aralıkla serpilip
 * yalnız kapının dibinden (`GATE_CLEAR_BEFORE`) uzak tutuluyordu — sorunun
 * SORULDUĞU yerden değil. Sonbahar Ormanı'nda 4. kapının sorusu kapıdan 260
 * birim önce başlıyor, muz 248 birim önceydi: doğru şeridi süren çocuk her
 * seferinde kelimenin 0.3. saniyesinde kayıyordu ("🍌 Kaydın!" + savrulma +
 * sarsıntı + kayma sesi, soruyla AYNI ANDA). Gökkuşağı Yolu'nda da aynısı.
 * Çözüm muzu SİLMEK değil KAYDIRMAK: önce kapıya doğru (kelime bittikten
 * sonraya), olmazsa pencerenin öncesine. Zorluk (muz sayısı) korunur;
 * hiçbir yere sığmayan muz atlanır.
 * Dönen `i` muzun sıra numarası — yanal konum ondan türetiliyor.
 */
export function muzYerleri(
  o: PistOrnek, gateSs: number[], adet: number, dolu: number[] = [],
): Array<{ s: number; i: number }> {
  return soruDisiYerler(o, gateSs, adet, 0.6, dolu);
}

/**
 * Hız rampalarının yeri — muzla AYNI kural. Rampa artık SES çıkarıyor
 * (`sfx("hizlan")`, ~0.5 sn): sorunun çaldığı yerde dursaydı hızlanma sesi
 * kelimenin üstüne binerdi (muzdaki kayma sesinin aynısı).
 */
export function rampaYerleri(o: PistOrnek, gateSs: number[], adet: number): Array<{ s: number; i: number }> {
  return soruDisiYerler(o, gateSs, adet, 0.22);
}

/**
 * Zıplama uçuşunun pistte kapladığı boy (birim): havada kalma
 * `2·ZIPLA_V/GRAVITY` = 2·13/30 = 0.87 sn, en hızlı (turbo 46 b/sn) ≈ 40
 * birim. İNİŞ de ses çıkarır (`hizlan` + kısa turbo), o yüzden yalnız
 * rampanın yeri değil İNİŞ YERİ de soru penceresinin dışında kalmalı.
 * Bekçi (`kartSoruSesi.test.ts`) sabitleri KartGame'den okuyup bu boyu sınar.
 */
export const ZIPLA_UCUS = 40;

/**
 * Zıplama rampası (kart havalanır, inişte kısa turbo) — muzla AYNI kural:
 * soru penceresine düşmez (zıplama ve iniş sesi kelimenin üstüne binmesin).
 */
export function ziplamaYerleri(o: PistOrnek, gateSs: number[], adet: number, dolu: number[] = []): Array<{ s: number; i: number }> {
  return soruDisiYerler(o, gateSs, adet, 0.47, dolu, ZIPLA_UCUS, false);
}

/**
 * Altın DİZİSİNİN başı. Altın toplama sesi (`topla`) tek atımlık bir efekt:
 * sorunun çaldığı yerde dizi olsaydı `efektlerSustu` soruyu geciktirir,
 * kelime ding'lerin üstüne binerdi. Dizi boyu `PARA_DIZI` birim.
 */
export const PARA_DIZI = 30;
export function paraYerleri(o: PistOrnek, gateSs: number[], adet: number, dolu: number[] = []): Array<{ s: number; i: number }> {
  // Dizinin TAMAMI (baştan sona) pencere dışında: boy yerleştirmenin içinde,
  // yani pencereye taşan dizi SİLİNMEZ, kaydırılır (ilk sürüm süzüp atıyordu).
  return soruDisiYerler(o, gateSs, adet, 0.78, dolu, PARA_DIZI, false);
}

/**
 * İki pist nesnesi (muz, rampa) arasındaki en az mesafe (birim).
 * ⚠️ İlk sürümde kaydırılan rampa ile kaydırılan muz pencerenin AYNI
 * kenarına itilip aynı noktaya düşüyordu (6 pistte mesafe 0) — rampanın
 * üstünde muz: turbo alan çocuk aynı karede kayıyordu. 25 birim ≈ turboda
 * 0.55 sn, kaymadan sonra toparlanmaya ve görmeye yeter.
 */
export const NESNE_ARALIK = 25;
const KAYDIR_ADIM = 20;

/**
 * `adet` nesneyi pist boyunca eşit serpiştirir (`faz` = ilk nesnenin tur
 * oranı), kapının dibindekileri atlar. Soru penceresine düşen ya da `dolu`
 * (daha önce yerleştirilmiş nesneler) yakınına düşen nesne SİLİNMEZ,
 * yakındaki uygun bir yere KAYDIRILIR: pencereye düştüyse önce pencerenin
 * kapı tarafına, olmazsa öbür tarafına; komşusuna fazla yakınsa kendi
 * çevresine. Hiçbir yere sığmayan nesne atlanır.
 */
export function soruDisiYerler(
  o: PistOrnek, gateSs: number[], adet: number, faz: number, dolu: number[] = [],
  /** Nesnenin pistte kapladığı boy (zıplamanın uçuşu, altın dizisi): [s, s+boy] hepsi dışarıda. */
  boy = 0,
  /**
   * Eşit aralıklı yer kapının dibine düşerse nesne ATLANIR mı (muz ve hız
   * rampasının eski kuralı — sayıları bekçide bu kuralla sabit), yoksa
   * kaydırılır mı (zıplama, altın: büyük pistlerin "düzlükte sık olay"
   * yoğunluğu, atlanınca Şeker Diyarı'nda zıplamanın yarısı kayboluyordu).
   */
  kapiDibiAtla = true,
): Array<{ s: number; i: number }> {
  const pencere = soruPencereleri(o, gateSs);
  const noktaCakisan = (s: number) => pencere.find((p) => {
    const d = o.wrapS(p.kapi - s);
    return d >= p.yakin && d <= p.uzak;
  });
  // Pencereler ≥ 40 birim geniş (bekçi), boy ≤ 40: baş · orta · son yeter.
  const izler = (s: number) => (boy > 0 ? [s, s + boy / 2, s + boy] : [s]);
  const cakisan = (s: number) => {
    for (const x of izler(s)) { const p = noktaCakisan(o.wrapS(x)); if (p) return p; }
    return undefined;
  };
  const kapiDibinde = (s: number) => izler(s).some((x) => kapiYakininda(o, gateSs, o.wrapS(x)));
  const mesafe = (a: number, b: number) => Math.min(o.wrapS(a - b), o.wrapS(b - a));
  const out: Array<{ s: number; i: number }> = [];
  const uygun = (s: number) => !kapiDibinde(s) && !cakisan(s)
    && dolu.every((d) => mesafe(d, s) >= NESNE_ARALIK)
    && out.every((x) => mesafe(x.s, s) >= NESNE_ARALIK);
  for (let i = 0; i < adet; i++) {
    const s = o.wrapS(o.TRACK_LEN * ((i + faz) / adet));
    if (kapiDibiAtla && kapiYakininda(o, gateSs, s)) continue;
    if (uygun(s)) { out.push({ s, i }); continue; }
    const p = cakisan(s);
    const adaylar: number[] = [];
    for (let k = 0; k < 16; k++) {
      if (p) {
        adaylar.push(o.wrapS(p.kapi - (p.yakin - MUZ_KAYDIR_PAY) + k * KAYDIR_ADIM));
        adaylar.push(o.wrapS(p.kapi - (p.uzak + MUZ_KAYDIR_PAY) - boy - k * KAYDIR_ADIM));
      } else {
        adaylar.push(o.wrapS(s + (k + 1) * KAYDIR_ADIM));
        adaylar.push(o.wrapS(s - (k + 1) * KAYDIR_ADIM));
      }
    }
    const aday = adaylar.find(uygun);
    if (aday !== undefined) out.push({ s: aday, i });
  }
  return out;
}

/**
 * ⚠️ BÜYÜK PİSTLER (Kasım 2026, kullanıcı: *"yarışlar uzun sürsün ve yollar
 * Mario Kart World gibi büyük olsun"*). Eski pistler 1100-1500 birimlik
 * halkalardı (tur 35-50 sn, yol yarı genişliği 8-11). Şimdi:
 *  · TUR 2850 → 4750 birim (95 → 158 sn), yarış 2 tur = 3.2 → 5.3 dk.
 *    Pist uzadıkça TUR SAYISI DÜŞTÜ (3 → 2): aynı manzarayı üçüncü kez
 *    dönmek uzun pistte sıkıcı; çeşitlilik pistin kendisinden gelir.
 *  · YOL yarı genişliği 15 → 11.5 (eskisinin ~1.4 katı), 10 yarışmacı.
 *    ⚠️ Daha geniş DEĞİL, bilerek: araştırma (MKW geliştiricileri) yol
 *    genişliğini YARIŞÇI SAYISINA bağlıyor — 24 kişiyi seçmelerinin sebebi
 *    "dağılan yarışçılarla yollar ıssız ve yalnız görünüyordu". Bizim 10
 *    yarışçımızla MKW genişliği boş bir otoyol olurdu. "Büyük" hissi yol
 *    eninden değil dünyadan gelir: uzaktan görünen dev yapılar, bölge
 *    değişimi, düzlükte sık olay (altın, rampa).
 *  · Her pistin TANINIR bir silueti var (mini haritada görünür): oval,
 *    nal, böbrek, dağ yolu, sahil otoyolu, KALP, kıvrımlı orman, dört
 *    yapraklı yonca. Eskiden sekizi de benzer bir "kabarcık"tı.
 * Ölçüm: `npx tsx tools/perf/pist.mts` (kural bekçisi `kartPist.test.ts`).
 */
export const TRACKS: TrackDef[] = [
  {
    name: "Bahçe Turu", tema: "bahce", emoji: "🌼",
    roadHalf: 15, gates: 4, bananas: 10, pads: 5, rampalar: 2, paralar: 8,
    botSkill: [0.35, 0.6], sky: [0x8fd0ff, 0xdff4ff], grass: 0x86d97a, road: 0x9aa3ad,
    pts: [
      [0, 0, 0], [330, 0, -10], [580, 2, -90], [700, 4, -290], [620, 6, -500], [400, 4, -560],
      [270, 2, -440], [90, 0, -520], [-140, 0, -580], [-330, 2, -450], [-370, 4, -230], [-250, 2, -60],
    ],
  },
  {
    name: "Çöl Virajı", tema: "col", emoji: "🌵",
    roadHalf: 14.5, gates: 4, bananas: 12, pads: 6, rampalar: 2, paralar: 9,
    botSkill: [0.45, 0.7], sky: [0x8cc8ff, 0xffe6bf], grass: 0xe0b876, road: 0xb9a68c,
    // NAL: kanyonun içine kıvrılan iç viraj.
    pts: [
      [0, 0, 0], [315, 0, 0], [518, 4, -84], [581, 8, -280], [511, 12, -483], [329, 14, -574],
      [147, 10, -518], [77, 6, -378], [63, 4, -280], [-91, 4, -231], [-252, 8, -280], [-280, 12, -476],
      [-406, 10, -574], [-553, 6, -476], [-560, 4, -252], [-406, 2, -84], [-196, 0, -14],
    ],
  },
  {
    name: "Yıldız Vadisi", tema: "gece", emoji: "🌕",
    roadHalf: 14, gates: 5, bananas: 14, pads: 7, rampalar: 3, paralar: 10,
    botSkill: [0.55, 0.8], sky: [0x1d2156, 0x6a59c6], grass: 0x3f4a7a, road: 0x6b6f86,
    pts: [
      [0, 0, 0], [300, 6, -40], [560, 16, -160], [640, 26, -400], [520, 30, -620], [300, 22, -700],
      [160, 12, -560], [-40, 8, -620], [-180, 18, -820], [-440, 24, -800], [-560, 16, -560], [-470, 8, -320],
      [-560, 4, -140], [-300, 0, -20],
    ],
  },
  {
    name: "Karlı Tepeler", tema: "kar", emoji: "❄️",
    roadHalf: 13.5, gates: 5, bananas: 16, pads: 7, rampalar: 3, paralar: 10,
    botSkill: [0.57, 0.82], sky: [0x9fd3ff, 0xeef6ff], grass: 0xf4f8fc, road: 0x8f9bab,
    // DAĞ YOLU: zirveye (62 birim) kıvrılarak tırmanıp öbür yamaçtan iner.
    pts: [
      [0, 0, 0], [331, 4, 9], [592, 14, -87], [661, 26, -313], [487, 36, -452], [287, 42, -418],
      [191, 50, -592], [348, 58, -748], [218, 62, -905], [-52, 54, -870], [-261, 44, -748], [-418, 32, -557],
      [-400, 20, -348], [-522, 10, -174], [-313, 2, -17],
    ],
  },
  {
    name: "Sahil Yolu", tema: "sahil", emoji: "🏖️",
    roadHalf: 13, gates: 5, bananas: 18, pads: 8, rampalar: 3, paralar: 11,
    botSkill: [0.6, 0.84], sky: [0x6fc7ff, 0xe6f7ff], grass: 0xf1dca7, road: 0x9ca3af,
    // SAHİL OTOYOLU: güneyde denize paralel uzun düzlük.
    pts: [
      [0, 0, 0], [410, 0, 9], [746, 0, -18], [965, 2, -109], [1046, 6, -300], [946, 10, -473],
      [746, 8, -519], [582, 6, -646], [546, 4, -846], [346, 2, -937], [73, 0, -883], [-146, 2, -755],
      [-273, 6, -555], [-237, 4, -355], [-382, 2, -191], [-237, 0, -36],
    ],
  },
  {
    name: "Şeker Diyarı", tema: "seker", emoji: "🍭",
    roadHalf: 12.5, gates: 6, bananas: 20, pads: 8, rampalar: 4, paralar: 12,
    botSkill: [0.62, 0.86], sky: [0xf6a6d7, 0xfff0f8], grass: 0xfbcfe8, road: 0xa78bfa,
    // KALP: tepedeki çentik yuvarlatıldı (saf kalp eğrisinde viraj yarıçapı 5'ti).
    pts: [
      [0, 0, 0], [-74, 2, -235], [0, 6, -455], [183, 10, -590], [385, 14, -599], [533, 18, -532],
      [625, 20, -493], [717, 18, -532], [866, 14, -599], [1068, 10, -590], [1252, 8, -455], [1326, 8, -235],
      [1252, 10, 0], [1068, 14, 211], [866, 18, 392], [717, 14, 527], [625, 10, 578], [533, 6, 527],
      [385, 3, 392], [183, 1, 211],
    ],
  },
  {
    name: "Sonbahar Ormanı", tema: "orman", emoji: "🍂",
    roadHalf: 12, gates: 6, bananas: 22, pads: 9, rampalar: 4, paralar: 13,
    botSkill: [0.64, 0.88], sky: [0x8ec5ff, 0xffe9cc], grass: 0xd9a55b, road: 0x8b8f98,
    pts: [
      [0, 0, 0], [313, 4, -37], [515, 10, -184], [423, 16, -386], [589, 12, -552], [791, 8, -662],
      [754, 10, -883], [515, 14, -938], [368, 18, -791], [166, 12, -865], [-55, 8, -994], [-294, 12, -920],
      [-386, 18, -718], [-607, 14, -644], [-699, 8, -442], [-515, 6, -304], [-589, 4, -129], [-304, 0, -18],
    ],
  },
  {
    name: "Gökkuşağı Yolu", tema: "gokkusagi", emoji: "🌈",
    roadHalf: 11.5, gates: 6, bananas: 24, pads: 10, rampalar: 5, paralar: 14,
    botSkill: [0.66, 0.9], sky: [0x1b1640, 0x6b5ba8], grass: 0x312e81, road: 0x4c1d95,
    // DÖRT YAPRAKLI YONCA, gökyüzünde: yükseklik 2 → 60 birim.
    pts: [
      [0, 28, 0], [-139, 40, -31], [-171, 52, -171], [-236, 56, -396], [-405, 48, -511], [-574, 40, -396],
      [-639, 46, -171], [-670, 56, -31], [-810, 60, 0], [-1035, 52, 65], [-1150, 40, 234], [-1035, 30, 403],
      [-810, 36, 468], [-670, 46, 499], [-639, 52, 639], [-574, 44, 864], [-405, 32, 979], [-236, 22, 864],
      [-171, 14, 639], [-139, 8, 499], [0, 4, 468], [225, 2, 403], [340, 4, 234], [225, 14, 65],
    ],
  },
];


export interface PistOrnek {
  /** Eşit aralıklı örnekler (SAMPLES + 1; son örnek ilkine denk). */
  pts: THREE.Vector3[];
  tangents: THREE.Vector3[];
  normals: THREE.Vector3[];
  /** Eğrilik: yanal ivme limitini (viraj hızı) belirler. */
  curvature: number[];
  TRACK_LEN: number;
  SEG: number;
  wrapS: (s: number) => number;
  idxOf: (s: number) => number;
}

/** Pist eğrisini kurar ve eşit aralıklı örnekler (s → indeks) çıkarır. */
export function pistOrnekle(def: TrackDef): PistOrnek {
  const curve = new THREE.CatmullRomCurve3(
    def.pts.map(([x, y, z]) => new THREE.Vector3(x * TRACK_SCALE, y * TRACK_SCALE, z * TRACK_SCALE)),
    true, "catmullrom", 0.5,
  );
  // getSpacedPoints EŞİT ARALIKLI örnek verir → s (mesafe) doğrudan indekse
  // çevrilebilir. getPoint (parametrik) kullanılsaydı virajlarda örnekler
  // sıkışıp araç hızı dalgalanırdı.
  const pts = curve.getSpacedPoints(SAMPLES);
  const TRACK_LEN = curve.getLength();
  const SEG = TRACK_LEN / SAMPLES;

  const tangents: THREE.Vector3[] = [];
  const normals: THREE.Vector3[] = [];
  const UP = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < SAMPLES; i++) {
    const a = pts[i], b = pts[(i + 1) % SAMPLES];
    const t = new THREE.Vector3().subVectors(b, a).normalize();
    tangents.push(t);
    normals.push(new THREE.Vector3().crossVectors(UP, t).normalize());
  }
  const curvature: number[] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const t0 = tangents[i], t1 = tangents[(i + 8) % SAMPLES];
    curvature.push(t0.angleTo(t1) / (SEG * 8));
  }
  const wrapS = (s: number) => ((s % TRACK_LEN) + TRACK_LEN) % TRACK_LEN;
  const idxOf = (s: number) => Math.floor(wrapS(s) / SEG) % SAMPLES;
  return { pts, tangents, normals, curvature, TRACK_LEN, SEG, wrapS, idxOf };
}

/** Kapıya YAKLAŞIRKEN yolun ne kadar büküldüğü = görüş mesafesi ölçüsü. */
export function yaklasimEgriligi(o: PistOrnek, s: number): number {
  let t = 0, n = 0;
  for (let d = 0; d < 70; d += o.SEG) { t += o.curvature[o.idxOf(s - d)]; n++; }
  return t / n;
}

/**
 * Soru kapılarının YERİ (eğriliğe göre).
 *
 * ⚠️ Kapılar pist boyunca EŞİT bölünürse VİRAJ ÇIKIŞINA denk gelebiliyor:
 * çocuk virajı alıyor, şıkları ancak ~1 sn kala görüyor — cevap verecek
 * vakit kalmıyor. Ölçüm (Yıldız Vadisi 2. kapı, eşit bölmeyle s=420):
 * yaklaşımın son 70 biriminde κ=0.019, pistin en sert virajının %45'i.
 * Bu yüzden kapılar eşit noktadan en fazla ±%15 kayarak, YAKLAŞIMI EN DÜZ
 * olan yerlere BİRLİKTE yerleştirilir. Kısıt: kapı aralığı eşit aralığın
 * %78'inin altına inemez (soru sesi için nefes payı korunsun, bkz.
 * PROMPT_GAP). Ortak arama şart — kapılar tek tek en düze kaçınca
 * aralıklar bozuluyordu (bir ölçümde 100 birime kadar düşmüştü).
 */
export function kapiYerleri(o: PistOrnek, gates: number): number[] {
  const { TRACK_LEN, SEG, wrapS } = o;
  const g = gates;
  const even = TRACK_LEN / g;
  const minGap = even * 0.78;
  // Pencere ±%15 ama komşu kapının ideal noktasına taşmasın (6 kapılı
  // büyük pistte ±%15 iki komşu pencereyi üst üste bindiriyordu).
  const win = Math.min(TRACK_LEN * 0.15, even * 0.4);
  const step = SEG * 8;
  // Adaylar AÇIK (sarmalanmamış) konumla tutulur: p = ideal + d. Böylece
  // kapıların SIRASI korunur ve aralık doğrudan p farkıdır.
  const cands: Array<Array<{ p: number; k: number }>> = [];
  for (let i = 0; i < g; i++) {
    const ideal = TRACK_LEN * ((i + 0.5) / g);
    const c: Array<{ p: number; k: number }> = [];
    for (let d = -win; d <= win; d += step) {
      const p = ideal + d;
      // Başlangıç çizgisinin ilk KAPI_BAS_BOS birimi boş kalsın: geri sayım
      // biter bitmez kapı gelirse çocuk daha araca alışmadan cevap veriyor.
      if (wrapS(p) < KAPI_BAS_BOS) continue;
      c.push({ p, k: yaklasimEgriligi(o, wrapS(p)) });
    }
    if (c.length === 0) c.push({ p: ideal, k: yaklasimEgriligi(o, wrapS(ideal)) });
    cands.push(c);
  }
  /**
   * ⚠️ TAM ARAMA YERİNE DİNAMİK PROGRAMLAMA (Kasım 2026): eski kod bütün
   * aday KOMBİNASYONLARINI geziyordu (aday^kapı). 2-4 kapılı küçük
   * pistlerde ~45⁴ = 4 milyon; büyük pistte 6 kapı × 45 aday = 8·10⁹ —
   * tarayıcı donardı. Kapılar SIRALI bir zincir: her kapı yalnız bir
   * öncekine (aralık ≥ minGap) bağlı; halka, İLK kapı sabitlenip SON
   * kapının ilkine uzaklığı denetlenerek kapanır. Sonuç tam aramayla
   * AYNI en iyi çözüm, maliyeti aday × kapı × aday.
   * ⚠️ Aralık kontrolü yine SIRALI konumda: p'ler ideal sırayla artar,
   * sarmalama yalnız en sonda yapılır (eski hatanın — pencere 0'ın altına
   * inince kapıların yer değiştirmesi — tekrarlanmaması için).
   */
  let best: { tot: number; ss: number[] } | null = null;
  for (const a of cands[0]) {
    let cost = [a.k];
    let pos = [a.p];
    const iz: number[][] = [];
    for (let i = 1; i < g; i++) {
      const c = cands[i];
      const yeniCost = new Array<number>(c.length).fill(Infinity);
      const yeniIz = new Array<number>(c.length).fill(-1);
      for (let j = 0; j < c.length; j++) {
        for (let q = 0; q < cost.length; q++) {
          if (!Number.isFinite(cost[q]) || c[j].p - pos[q] < minGap) continue;
          const t = cost[q] + c[j].k;
          if (t < yeniCost[j]) { yeniCost[j] = t; yeniIz[j] = q; }
        }
      }
      iz.push(yeniIz);
      cost = yeniCost;
      pos = c.map((x) => x.p);
    }
    for (let j = 0; j < cost.length; j++) {
      if (!Number.isFinite(cost[j])) continue;
      // Halka: son kapıdan çizgiyi geçip ilk kapıya kadarki aralık.
      if (g > 1 && a.p + TRACK_LEN - pos[j] < minGap) continue;
      if (best && cost[j] >= best.tot) continue;
      const ss: number[] = new Array(g);
      let q = j;
      for (let i = g - 1; i >= 1; i--) { ss[i] = cands[i][q].p; q = iz[i - 1][q]; }
      ss[0] = a.p;
      best = { tot: cost[j], ss };
    }
  }
  const secilen = (best as { tot: number; ss: number[] } | null)?.ss
    ?? cands.map((_, i) => TRACK_LEN * ((i + 0.5) / g));
  return secilen.map((s) => Math.round(wrapS(s))).sort((x, y) => x - y);
}

/** Kapıya YAKLAŞIM koridoru — dekor buraya konmaz (görüşü kapatmasın). */
export function kapiGorusunde(o: PistOrnek, gateSs: number[], s: number): boolean {
  return gateSs.some((gs) => { const d = o.wrapS(gs - s); return d >= 0 && d < KAPI_GORUS; });
}
