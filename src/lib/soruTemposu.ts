// 🧠 SORU TEMPOSU — "kişisel motivasyon" (Kasım 2026)
//
// Kullanıcı: *"Az/Dengeli/Çok yerine bir de Otomatik diye bir mod: çocuk uygulamaya ilk girdiğinde
// sorular az sorulur, arada bir nadiren; oynamaya devam ettikçe, oyun süresi uzadıkça sorunun
// sıklığı artar; o hafta ya da o gün oyun süresi azaldıysa… sen karar ver. Kişisel öğretimi geçtik,
// kişisel motivasyona geçebilir miyiz — tüm uygulama için."* Araştırma ve gerekçe:
// `docs/soru-sikligi-arastirma.md`.
//
// NEYİ YÖNETİR: yalnız oyunu KESEN (araya giren) sorular — çiftlikte parıltılı ürün, Pıtırcık
// sohbeti, maden taşı, balık, altın elma; Survival'da ağaç ve dinamit; Üçlü Eşleştir'in bonus
// sorusu; Hafıza'nın ara sınavı. Sorunun KENDİSİ oyun olan yerlere (Quiz, Balon, kapılı yarışlar,
// Test, Flashcard…) dokunmaz: orada soruyu azaltmak oyunu boşaltır (Habgood & Ainsworth 2011 —
// öğrenme eylemin kendisiyken kazanç büyük). Çocuğun kendi seçip gittiği kapılar (baykuş, şenlik
// tezgâhı, zindan kapıları) "kapı" kaynağıdır: hiç kısılmaz, yalnız sayılır.
//
// İZİN YOKSA OYUN SORUSUZ DEVAM EDER ve ödülü yine verir — kısılan şey soru, ödül değil.
//
// ⚠️ ÖĞRENME MOTORU DEĞİŞMEDİ: hangi kartın sorulacağını yine SRS seçer; bu modül yalnız "şimdi
// soru sorulsun mu" der. Bizim SRS seviyeyi yalnız AYRI GÜNDE ilerletiyor ve günün en iyi kanıtını
// sayıyor — aynı gün çok soru az şey katar; seyrekleştirmek bildiklerini unutturmaz, yalnız yeni
// kelimelerin gelişini yavaşlatır.
//
// OTOMATİK (varsayılan) üç şeye bakar:
//  1. OTURUM ISINMASI — oturumun ilk 1.5 etkin dakikası sorusuz; sonra seyrek (iki soru arası
//     ~3 dk), 12. etkin dakikaya doğru tam tempoya (~1 dk) çıkar. Önce oyun, sonra soru.
//  2. HAFTALIK EĞİLİM — geçen 7 günün etkin süresi önceki 7 güne göre düştüyse sorular seyrekleşir
//     (çocuk uygulamadan soğuyor: önce keyif), arttıysa biraz sıklaşır. Bugün hesaba katılmaz
//     (gün içinde dalgalanmasın).
//  3. ANLIK GERİ ÇEKİLME — hızlı yanlış (rastgele basma), son 5'in 3'ü yanlış ya da cevapsız kalan
//     soru = sıkılma/zorlanma işareti → aralık uzar; etkin oyunla kendiliğinden toparlanır.
// Ayrıca: ilk saatlik çocuk (tanışma) daha seyrek görür; günlük yumuşak tavandan sonra sorular
// seyrekleşir (yalnız SRS'in seçtiği kartlar — tavan bir duvar değil).
//
// Az / Dengeli / Çok: sabit tempo (ısınma ve eğilim yok); geri çekilme ve tavan onlarda da var.
//
// OYUNUN KENDİSİ OLAN SORULAR DA YÜKE SAYILIR (kullanıcı: *"bir oyunda çok fazla soru çözdü,
// artık biraz az soru çözmesi gerek; diğer oyunda bunu sağlayabilecek"*). Quiz, Balon, yarış
// kapıları, Test, Kartlar… kısılmaz ama cevapları günlük yüke YARIM sayılır (`OYUN_SORUSU_AGIRLIK`
// — çocuk onları kendisi seçti). Böylece 30 soruluk Test'ten çıkan çocuğa çiftlik daha seyrek sorar.
// ⚠️ Bekleme sayacını (sonSoru) BAŞLATMAZLAR: Hafıza kendi eşleşmelerini de cevap diye yazıyor;
// başlatsaydı kendi ara sınavını sonsuza dek erteletirdi.
//
// İSTEK PAYI (7 Kasım 2026, `docs/istek-payi-arastirma.md`). Kullanıcının hocası: *"ilk gün 5 saat
// koşarsan o işi yapmak istemezsin; iş bittiğinde yarın da istemelisin."* Otomatik'te günlük tavan
// artık sabit 25 değil, YAŞA GÖRE KÜÇÜK BAŞLAYAN bir DOZ (3-4 yaş 5 … 9-11 yaş 10) ve haftada bir
// ÖLÇÜLEN İSTEĞE göre büyür (+%15) / sabit kalır / küçülür (−%20). Ölçüt: kendiliğinden dönüş
// (velinin "ben verdim" dediği günler sayılmaz), dozun gerçekten dolduğu günler, doz dolduktan
// sonra kendi seçtiği sorular, veli soruları, sorudan hemen sonra çıkış örüntüsü.
// ⚠️ DOZ DOLUNCA SORU DURMAZ (kullanıcı itirazı: sert kesik "önce ders, sonra oyun" ayrımı ve
// "ders = sıkıcı kısım" etiketi öğretir — Birch 1984, Habgood & Ainsworth 2011): dozun %80'inden
// sonra aralıklar YUMUŞAKÇA açılır ve sorular BİLİNEN kartlara kayar (`kolayKartMi` →
// `gameProgress.araSoruHedefi`); doz dolunca seyrek sürer. "Bitti" anı yok.
// ⚠️ SORUDAN SONRA ÇIKIŞ TEK BAŞINA "SIKILDI" DEĞİLDİR (veli telefonu aldı, yemek, pil…): tek olay
// yalnız cevapsız sorunun hafif geri çekilmesini verir; sıkılma ancak ÖRÜNTÜ + çocuğun rastgele
// bir andaki çıkış oranıyla KIYAS tutunca sayılır (`sikilmaVar`).
//
// UYGULAMALAR ARASI (Kasım 2026, `src/lib/bulutIlerleme.ts`): aynı veli hesabıyla girilen öteki
// uygulamaların (Survival Academy…) ve cihazların tempo kayıtları buluttan gelir; kararlar
// `birlestir` ile hepsinin TOPLAMINDAN verilir — bugünkü soru sayısı, haftalık oyun süresi, açık
// oturum. Her uygulama YALNIZ KENDİ kaydını yazar (çakışma yok), okuyan toplar.

// ⚠️ TEMPO SIKLAŞTIRILDI (kullanıcı, 9 Aralık 2026: "elma topladım, hiç soru sormadı… soru sayısı çok az" ve
// "1. öncelik öğretme"): ilk sorusuz süre 1.5 → 0.5 dk, ısınma 0.3 → 0.6 (tam tempoya 12 → 6 dk), tanışma 0.7 → 0.85,
// en uzun bekleme 240 → 150 sn (yalnız Otomatik), günlük doz tabanı yaklaşık 2.5 katı (5-6 yaş 6 → 15). Kayıtlı doz `dozKur`
// içinde yeni tabana kelepçelenir — eski cihazlar da kendiliğinden yükselir. "Önce oyun" ilkesi duruyor, yalnız kısaldı.

import { getActiveStudentScope, getNamespaceStats } from "@/data/srs";
import { getAge } from "@/lib/age";

export type SoruSikligi = "otomatik" | "az" | "dengeli" | "cok";
export const SORU_SIKLIKLARI: SoruSikligi[] = ["otomatik", "az", "dengeli", "cok"];
export const SIKLIK_BILGI: Record<SoruSikligi, { ad: string; ikon: string; aciklama: string }> = {
  otomatik: { ad: "Otomatik", ikon: "✨", aciklama: "Önce oyun: başta seyrek, oynadıkça sıklaşır" },
  az: { ad: "Az", ikon: "🐢", aciklama: "~2 dk'da bir" },
  dengeli: { ad: "Dengeli", ikon: "⚖️", aciklama: "~1 dk'da bir" },
  cok: { ad: "Çok", ikon: "🔥", aciklama: "~40 sn'de bir" },
};
/**
 * `araya` = oyunu kesen soru (kısılır) · `kapi` = çocuğun kendi gidip açtığı soru (kısılmaz,
 * yalnız sayılır — arkasından hemen araya giren soru gelmesin diye bekleme sayacını da başlatır).
 */
export type SoruKaynagi = "araya" | "kapi";

/** Dengeli tempoda araya giren iki soru arası (sn); yoğunluk I ile bölünür. */
export const TABAN_BEKLEME_SN = 60;
export const BEKLEME_SINIR = { az: 20, cok: 240 } as const;
/** Otomatik kipin en uzun beklemesi (9 Aralık 2026: 240 → 150). Velinin elle seçtiği kiplerde `BEKLEME_SINIR.cok` (240) kalır. */
export const BEKLEME_OTOMATIK_COK = 150;
/** Bu kadar etkin olmayan süre (sn) oturumu bitirir — sonraki giriş yeniden ısınır. */
export const OTURUM_ARA_SN = 20 * 60;
/** Otomatik: oturumun ilk bu kadar etkin dakikası araya giren sorusuz (önce oyun). */
export const ILK_SORU_DK = 0.5;
/** Otomatik ısınma: başlangıç yoğunluğu ve tam tempoya varılan etkin dakika. */
export const ISINMA_BAS = 0.6;
export const ISINMA_DK = 6;
/** Tanışma: toplam etkin süresi bu kadar dakikanın altındaki çocuk daha seyrek görür. */
export const TANISMA_DK = 60;
/** Haftalık eğilim katsayısının sınırları ve "veri yeter" eşiği (önceki 7 günde en az bu kadar dk). */
export const EGILIM_SINIR = { alt: 0.6, ust: 1.25 } as const;
export const EGILIM_MIN_DK = 20;
/** Sabit kademelerin yoğunluğu (Dengeli = 1). */
export const KADEME_YOGUNLUK: Record<Exclude<SoruSikligi, "otomatik">, number> = { az: 0.5, dengeli: 1, cok: 1.6 };
/** Günlük yumuşak tavan (araya giren + kapı soruları); aşılınca yoğunluk bu katla çarpılır. */
export const GUNLUK_TAVAN: Record<SoruSikligi, number> = { otomatik: 25, az: 12, dengeli: 30, cok: 60 };
export const TAVAN_SONRASI = 0.35;
/** Geri çekilme: sinyal başına çarpan, alt sınır, etkin dakika başına toparlanma. */
export const GERI = { sinyal: 0.7, zamanAsimi: 0.75, alt: 0.4, toparlanma: 1.08 } as const;
/** Bu kadar hızlı verilen YANLIŞ cevap rastgele basma sayılır (ms; hızlı DOĞRU ustalıktır). */
export const HIZLI_YANLIS_MS = 900;
/** Oyunun kendisi olan soru (Quiz, Test…) günlük yüke bu kadar sayılır (araya giren soru = 1). */
export const OYUN_SORUSU_AGIRLIK = 0.5;
/**
 * Sorulan bir araya/kapı sorusunun cevabı bu süre içinde merkezî cevap kaydına (`oyunSorusuIsle`)
 * gelirse İKİNCİ kez sayılmaz — soru açılırken (`soruIsle`) zaten sayıldı.
 */
export const BEKLEYEN_SN = 180;

// ---- İstek payı sabitleri ----
export type YasBandi = "3-4" | "5-6" | "7-8" | "9-11" | "?";
/** Günlük soru dozu (bugünkü yük birimiyle): ilk gün ve aylar sonra varılan tavan. */
export const DOZ_TABLO: Record<YasBandi, { bas: number; tavan: number }> = {
  "3-4": { bas: 10, tavan: 30 }, "5-6": { bas: 15, tavan: 45 }, "7-8": { bas: 20, tavan: 60 },
  "9-11": { bas: 25, tavan: 75 }, "?": { bas: 15, tavan: 45 },
};
/** Haftalık karar çarpanları (iyi hafta +%15, kötü hafta −%20). */
export const DOZ_ADIM = { iyi: 1.15, kotu: 0.8 } as const;
export const DOZ_HAFTA_MS = 7 * 86400000;
/** Uygulamayı daha önce çok kullanmış çocuk (SRS cevap sayısı) baştan değil yolun ortasından başlar. */
export const DOZ_DENEYIM_CEVAP = 400;
/** Dozun bu oranından sonra yumuşak iniş: aralıklar açılır, sorular bilinen kartlara kayar. */
export const KOLAY_ESIK = 0.8;
/** Yumuşak inişin dozdaki (dolduğu andaki) yoğunluk çarpanı; sonrası `TAVAN_SONRASI`. */
export const INIS_ALT = 0.6;
/** Bilinen kart = SRS seviyesi en az bu. */
export const KOLAY_SEVIYE = 4;
/** Sorudan (ya da yanlış cevaptan) sonra bu kadar saniye içinde çıkış sayılır. */
export const CIKIS_PENCERE_SN = 15;
/** Sıkılma örüntüsü: son 7 günde en az bu kadar soru-sonrası çıkış, soruların en az bu oranı ve
 *  çocuğun rastgele bir 15 sn'de çıkma oranının en az bu katı. */
export const SIKILMA = { enAz: 2, oran: 0.2, kat: 3 } as const;
/** Veli soruları: en erken bu kadar gün arayla, haftada en çok bu kadar. */
export const VELI_ARA_GUN = 3;
export const VELI_HAFTA_EN_COK = 2;

/** Gün gün kayıt (son 21 gün) — haftalık doz kararının ve sıkılma örüntüsünün verisi. */
export interface GunKaydi {
  /** Günün en yüksek soru yükü ve o anki doz (doz doldu mu?). */
  yuk?: number; doz?: number;
  /** Doz dolduktan SONRA çocuğun kendi seçtiği (oyunun kendisi olan) sorular — istek fazlası. */
  fazla?: number;
  /** Açılan araya/kapı soruları. */
  soru?: number;
  /** Sorudan hemen sonra çıkış (açık soruyla ya da yanlış cevaptan sonra) ve yanlış alt kümesi. */
  cikis?: number; cikisYanlis?: number;
  /** Bütün çıkışlar (taban oran için). */
  tumCikis?: number;
}
export type VeliKim = "kendisi" | "ben" | "ikisi";
export type VeliIstek = "evet" | "orta" | "hayir";
export type VeliSiklik = "az" | "iyi" | "cok";
export type VeliSoruTuru = "kim" | "istek" | "siklik";
export interface VeliCevap { kim?: VeliKim; istek?: VeliIstek; siklik?: VeliSiklik; t: number }
export type DozKarar = "iyi" | "notr" | "kotu";

export interface TempoDurum {
  s: 1;
  /** Yerel gün (YYYY-AA-GG) → etkin saniye (son 21 gün). */
  gun: Record<string, number>;
  toplamSn: number;
  oturumSn: number;
  sonAktif: number;
  bugun: string;
  bugunSoru: number;
  sonSoru: number;
  geri: number;
  /** Son cevaplar (1 doğru, 0 yanlış), en çok 5. */
  son: number[];
  /** Bugün cevaplanan "oyunun kendisi olan" soru sayısı (Quiz, Test, yarış kapısı…). */
  bugunOyun: number;
  /** Açılıp cevabı henüz merkezî kayda gelmemiş araya/kapı sorusunun anı (0 = yok). */
  bekleyen: number;
  /** İstek payı: günlük doz (0 = henüz kurulmadı) ve son haftalık değerlendirme anı. */
  doz: number;
  dozT: number;
  /** Son kararlar (en çok 12) — Veli Paneli eğriyi gösterir. */
  dozGecmis: Array<{ t: number; doz: number; karar: DozKarar }>;
  gunluk: Record<string, GunKaydi>;
  veli: Record<string, VeliCevap>;
  veliSoruT: number;
  veliErteleT: number;
  /** Ekranda cevabı beklenen soru (0 = yok) ve son cevap — çıkış sinyali için (yalnız yerel). */
  acikSoru: number;
  sonCevapT: number;
  sonCevapDogru: boolean;
}

export function yeniDurum(): TempoDurum {
  return {
    s: 1, gun: {}, toplamSn: 0, oturumSn: 0, sonAktif: 0, bugun: "", bugunSoru: 0, sonSoru: 0, geri: 1, son: [], bugunOyun: 0, bekleyen: 0,
    doz: 0, dozT: 0, dozGecmis: [], gunluk: {}, veli: {}, veliSoruT: 0, veliErteleT: 0, acikSoru: 0, sonCevapT: 0, sonCevapDogru: false,
  };
}

const iki = (n: number) => String(n).padStart(2, "0");
/** YEREL gün anahtarı (çocuğun günü; SRS'in UTC günü değil — bu bir motivasyon ölçüsü). */
export function gunAnahtari(ms: number): string {
  const t = new Date(ms);
  return `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`;
}
const gunOnce = (ms: number, n: number) => gunAnahtari(ms - n * 86400000);
const kelepce = (a: number, b: number, x: number) => Math.max(a, Math.min(b, x));
const yumusak = (a: number, b: number, x: number) => { const t = kelepce(0, 1, (x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Etkin süre ekle (izleyici her birkaç saniyede bir çağırır). Uzun aradan sonra yeni oturum. */
export function aktifEkle(d: TempoDurum, sn: number, now: number): void {
  if (now - d.sonAktif > OTURUM_ARA_SN * 1000) d.oturumSn = 0;
  d.oturumSn += sn;
  d.toplamSn += sn;
  const g = gunAnahtari(now);
  d.gun[g] = (d.gun[g] ?? 0) + sn;
  d.sonAktif = now;
  // Etkin oyun geri çekilmeyi yavaşça toparlar (sinyal tekrarlanmazsa ~10 dk'da tam tempo).
  d.geri = Math.min(1, d.geri * Math.pow(GERI.toparlanma, sn / 60));
  // 21 günden eski günleri at (kayıt büyümesin).
  const sinir = gunOnce(now, 21);
  for (const k of Object.keys(d.gun)) if (k < sinir) delete d.gun[k];
  for (const k of Object.keys(d.gunluk ?? {})) if (k < sinir) delete d.gunluk[k];
  for (const k of Object.keys(d.veli ?? {})) if (k < sinir) delete d.veli[k];
}

/** Bu oturumun etkin dakikası (uzun ara verilmişse 0). */
export function oturumDk(d: TempoDurum, now: number): number {
  return now - d.sonAktif > OTURUM_ARA_SN * 1000 ? 0 : d.oturumSn / 60;
}

/**
 * Haftalık eğilim: son 7 TAMAMLANMIŞ günün etkin süresi ÷ önceki 7 gün. Karekökle yumuşatılır,
 * [0.6, 1.25] arası. Önceki haftada yeterli veri yoksa 1 (yeni çocuğa yargı yok).
 */
export function egilim(d: TempoDurum, now: number): number {
  let son = 0, once = 0;
  for (let i = 1; i <= 7; i++) son += d.gun[gunOnce(now, i)] ?? 0;
  for (let i = 8; i <= 14; i++) once += d.gun[gunOnce(now, i)] ?? 0;
  if (once < EGILIM_MIN_DK * 60) return 1;
  return kelepce(EGILIM_SINIR.alt, EGILIM_SINIR.ust, Math.sqrt(son / once));
}

export function bugunSoruSayisi(d: TempoDurum, now: number): number {
  return d.bugun === gunAnahtari(now) ? d.bugunSoru : 0;
}
export function bugunOyunSayisi(d: TempoDurum, now: number): number {
  return d.bugun === gunAnahtari(now) ? (d.bugunOyun ?? 0) : 0;
}
/** Günün soru yükü: araya/kapı soruları tam, oyunun kendisi olan sorular yarım. */
export function bugunYuk(d: TempoDurum, now: number): number {
  return bugunSoruSayisi(d, now) + OYUN_SORUSU_AGIRLIK * bugunOyunSayisi(d, now);
}

/**
 * Günlük tavan. Otomatik'te İSTEK PAYI DOZU (yaşa göre küçük başlar, haftalık istekle büyür);
 * sabit kademelerde (Az/Dengeli/Çok) velinin seçtiği sabit tavan.
 */
export function gunlukTavan(d: TempoDurum, mod: SoruSikligi, _now: number): number {
  if (mod !== "otomatik") return GUNLUK_TAVAN[mod];
  return d.doz > 0 ? d.doz : DOZ_TABLO["?"].bas;
}

/** Bugün dozun %80'ine varıldı mı? (Otomatik) → sorular bilinen kartlardan gelsin. */
export function kolayKartMi(d: TempoDurum, mod: SoruSikligi, now: number): boolean {
  return mod === "otomatik" && bugunYuk(d, now) >= KOLAY_ESIK * gunlukTavan(d, mod, now);
}

/** Soru yoğunluğu I (Dengeli = 1). Bekleme = 60 / I sn. */
export function yogunluk(d: TempoDurum, mod: SoruSikligi, now: number): number {
  let I: number;
  if (mod === "otomatik") {
    const isinma = ISINMA_BAS + (1 - ISINMA_BAS) * yumusak(ILK_SORU_DK, ISINMA_DK, oturumDk(d, now));
    const tanisma = 0.85 + 0.15 * yumusak(0, TANISMA_DK, d.toplamSn / 60);
    I = isinma * tanisma * egilim(d, now);
  } else I = KADEME_YOGUNLUK[mod];
  I *= d.geri;
  const tavan = gunlukTavan(d, mod, now), yuk = bugunYuk(d, now);
  if (yuk >= tavan) I *= TAVAN_SONRASI;
  else if (mod === "otomatik" && yuk >= KOLAY_ESIK * tavan) {
    // Yumuşak iniş: dozun %80'inden dozun kendisine kadar 1 → INIS_ALT. Uçurum yok.
    I *= 1 - (1 - INIS_ALT) * (yuk - KOLAY_ESIK * tavan) / ((1 - KOLAY_ESIK) * tavan);
  }
  if (sikilmaVar(d, now)) I *= GERI.sinyal;
  return kelepce(0.15, 1.6, I);
}

export function beklemeSn(I: number, mod: SoruSikligi = "otomatik"): number {
  return kelepce(BEKLEME_SINIR.az, mod === "otomatik" ? BEKLEME_OTOMATIK_COK : BEKLEME_SINIR.cok, TABAN_BEKLEME_SN / I);
}

/**
 * Şimdi soru sorulabilir mi? `sans` (< 1) zaten şansa bağlı tetikleyiciler içindir (balık %22):
 * şans yoğunlukla ölçeklenir (en çok 0.9). Durumu DEĞİŞTİRMEZ — soru gerçekten açılınca
 * `soruIsle` çağrılır (soru kurulamazsa sayılmasın).
 */
export function izinVar(d: TempoDurum, mod: SoruSikligi, now: number, kaynak: SoruKaynagi, sans = 1, rnd: () => number = Math.random): boolean {
  if (kaynak === "kapi") return true;
  if (mod === "otomatik" && oturumDk(d, now) < ILK_SORU_DK) return false;
  const I = yogunluk(d, mod, now);
  if (d.sonSoru > 0 && now - d.sonSoru < beklemeSn(I, mod) * 1000) return false;
  if (sans < 1) return rnd() < Math.min(0.9, sans * I);
  return true;
}

function gunuTazele(d: TempoDurum, now: number): void {
  const g = gunAnahtari(now);
  if (d.bugun !== g) { d.bugun = g; d.bugunSoru = 0; d.bugunOyun = 0; }
}

function gk(d: TempoDurum, now: number): GunKaydi {
  d.gunluk ??= {};
  return (d.gunluk[gunAnahtari(now)] ??= {});
}
/** Günün en yüksek yükünü ve o anki dozu kayda geçir (doz o gün doldu mu?). */
function yukYaz(d: TempoDurum, now: number): void {
  const k = gk(d, now);
  k.yuk = Math.max(k.yuk ?? 0, bugunYuk(d, now));
  k.doz = gunlukTavan(d, "otomatik", now);
}

/** Soru açıldı: bekleme sayacı başlar, günlük sayı artar. */
export function soruIsle(d: TempoDurum, now: number): void {
  gunuTazele(d, now);
  d.bugunSoru += 1;
  d.sonSoru = now;
  d.bekleyen = now;
  d.acikSoru = now;
  const k = gk(d, now);
  k.soru = (k.soru ?? 0) + 1;
  yukYaz(d, now);
}

/**
 * Merkezî cevap kaydı (her oyunun her cevabı buradan geçer): az önce `soruIsle` ile sayılmış bir
 * araya/kapı sorusunun cevabıysa onu tüketir; değilse "oyunun kendisi olan" soru olarak sayar.
 * Bekleme sayacını BAŞLATMAZ (bkz. dosya başı — Hafıza).
 */
export function oyunSorusuIsle(d: TempoDurum, now: number): void {
  if (d.bekleyen > 0 && now - d.bekleyen < BEKLEYEN_SN * 1000) { d.bekleyen = 0; return; }
  d.bekleyen = 0;
  gunuTazele(d, now);
  // İstek fazlası: doz zaten dolmuşken çocuk kendi seçtiği soruyu çözüyor.
  if (bugunYuk(d, now) >= gunlukTavan(d, "otomatik", now)) { const k = gk(d, now); k.fazla = (k.fazla ?? 0) + 1; }
  d.bugunOyun = (d.bugunOyun ?? 0) + 1;
  yukYaz(d, now);
}

/**
 * Cevap geldi. Sıkılma/zorlanma işaretleri geri çekilmeyi artırır: hızlı YANLIŞ (rastgele basma —
 * bizde yanlış −2 seviye, sıkılan çocuğun basması ölçümü de bozar) ve son 5'in 3'ü yanlış.
 * Üst üste 3 doğru hafifçe toparlar.
 */
export function cevapIsle(d: TempoDurum, o: { dogru: boolean; sureMs?: number; now?: number }): void {
  d.acikSoru = 0;
  if (o.now !== undefined) { d.sonCevapT = o.now; d.sonCevapDogru = o.dogru; }
  d.son = [...d.son, o.dogru ? 1 : 0].slice(-5);
  if (!o.dogru && o.sureMs !== undefined && o.sureMs < HIZLI_YANLIS_MS) d.geri = Math.max(GERI.alt, d.geri * GERI.sinyal);
  if (d.son.length >= 3 && d.son.filter((x) => x === 0).length >= 3) {
    d.geri = Math.max(GERI.alt, d.geri * GERI.sinyal);
    d.son = [];
  }
  const s3 = d.son.slice(-3);
  if (s3.length === 3 && s3.every((x) => x === 1)) d.geri = Math.min(1, d.geri * 1.1);
}

/** Soru cevapsız kaldı (çocuk ilgilenmedi): geri çekil. */
export function zamanAsimiIsle(d: TempoDurum): void {
  d.geri = Math.max(GERI.alt, d.geri * GERI.zamanAsimi);
  d.bekleyen = 0;
  d.acikSoru = 0;
}

// ---- İstek payı: yaş, doz, haftalık karar ----------------------------------------------------

export function yasBandi(yas: number | null | undefined): YasBandi {
  if (!yas) return "?";
  if (yas <= 4) return "3-4";
  if (yas <= 6) return "5-6";
  if (yas <= 8) return "7-8";
  return "9-11";
}

/** İlk doz: yaşın başlangıcı; daha önce çok cevap vermiş çocukta yolun en çok yarısına kadar ileri. */
export function dozBaslangic(yas: number | null | undefined, cevapSayisi = 0): number {
  const { bas, tavan } = DOZ_TABLO[yasBandi(yas)];
  const ilerleme = Math.min(0.5, Math.max(0, cevapSayisi) / DOZ_DENEYIM_CEVAP);
  return Math.round((bas + (tavan - bas) * ilerleme) * 10) / 10;
}

/** Dozu kur (ilk kez) ve yaş değiştiyse bandına kelepçele. */
export function dozKur(d: TempoDurum, yas: number | null | undefined, cevapSayisi: number, now: number): void {
  const { bas, tavan } = DOZ_TABLO[yasBandi(yas)];
  if (!(d.doz > 0)) { d.doz = dozBaslangic(yas, cevapSayisi); d.dozT = now; return; }
  d.doz = kelepce(bas, tavan, d.doz);
}

export interface HaftaOzeti {
  /** Etkin gün (en az 1 dk) ve bunlardan velinin "ben verdim" DEMEDİKLERİ (kendiliğinden dönüş). */
  aktifGun: number; kendiGun: number;
  /** Dozun dolduğu gün sayısı ve doz dolduktan sonra kendi seçtiği sorular. */
  dozDolanGun: number; fazla: number;
  /** Veli bu hafta "isteyerek oynamadı" dedi mi? */
  veliHayir: boolean;
}

/** `kacinci` 0 = son 7 TAMAMLANMIŞ gün (bugün hariç), 1 = ondan önceki 7 gün. */
export function haftaOzeti(d: TempoDurum, now: number, kacinci: 0 | 1): HaftaOzeti {
  const o: HaftaOzeti = { aktifGun: 0, kendiGun: 0, dozDolanGun: 0, fazla: 0, veliHayir: false };
  for (let i = 1 + kacinci * 7; i <= 7 + kacinci * 7; i++) {
    const g = gunOnce(now, i);
    const v = d.veli?.[g], k = d.gunluk?.[g];
    if ((d.gun[g] ?? 0) >= 60) {
      o.aktifGun++;
      if (v?.kim !== "ben") o.kendiGun++;
    }
    if (k && (k.doz ?? 0) > 0 && (k.yuk ?? 0) >= (k.doz ?? 0)) o.dozDolanGun++;
    o.fazla += k?.fazla ?? 0;
    if (v?.istek === "hayir") o.veliHayir = true;
  }
  return o;
}

/**
 * Hocanın kuralının ölçülebilir hâli. KÖTÜ: kendiliğinden dönüş belirgin düştü ya da sorudan sonra
 * çıkış örüntüsü var. İYİ: dönüş korunmuş (en az 2 gün), doz gerçekten dolmuş ya da çocuk dozdan
 * sonra kendi seçerek soru çözmüş (doz bağlayıcı değilse büyütmek anlamsız), veli 😕 dememiş.
 */
export function dozKarari(son: HaftaOzeti, once: HaftaOzeti, sikilma: boolean): DozKarar {
  if (sikilma) return "kotu";
  if (once.kendiGun >= 3 && son.kendiGun <= once.kendiGun - 2) return "kotu";
  const donus = son.kendiGun >= Math.max(2, Math.min(once.kendiGun, 6) - 1);
  const bagliyor = son.dozDolanGun >= 2 || son.fazla >= 3;
  if (donus && bagliyor && !son.veliHayir) return "iyi";
  return "notr";
}

/** Haftada bir karar ver ve dozu güncelle; zamanı gelmediyse null. */
export function dozDegerlendir(d: TempoDurum, yas: number | null | undefined, now: number): DozKarar | null {
  if (!(d.doz > 0) || now - d.dozT < DOZ_HAFTA_MS) return null;
  const karar = dozKarari(haftaOzeti(d, now, 0), haftaOzeti(d, now, 1), sikilmaVar(d, now));
  const { bas, tavan } = DOZ_TABLO[yasBandi(yas)];
  const kat = karar === "iyi" ? DOZ_ADIM.iyi : karar === "kotu" ? DOZ_ADIM.kotu : 1;
  d.doz = kelepce(bas, tavan, Math.round(d.doz * kat * 10) / 10);
  d.dozT = now;
  d.dozGecmis = [...(d.dozGecmis ?? []), { t: now, doz: d.doz, karar }].slice(-12);
  return karar;
}

// ---- Sorudan sonra çıkış (sıkılma işareti) ---------------------------------------------------

export type CikisTuru = "acik" | "yanlis" | null;
/**
 * Uygulama kapandı / gizlendi / oyundan çıkıldı. Her çıkış taban oranı için sayılır; yalnız
 * (a) ekranda cevap bekleyen soru varken ya da (b) YANLIŞ cevaptan sonraki 15 sn içinde olanı
 * "soru-sonrası çıkış" sayılır. Doğru cevaptan sonraki çıkış bilgi taşımaz (oyun zaten bitiyordu).
 * Açık soruyla çıkış = cevapsız soru → bugünkü hafif geri çekilme (zamanAsimiIsle).
 */
export function cikisIsle(d: TempoDurum, now: number): CikisTuru {
  const k = gk(d, now);
  k.tumCikis = (k.tumCikis ?? 0) + 1;
  const W = CIKIS_PENCERE_SN * 1000;
  let tur: CikisTuru = null;
  if (d.acikSoru > 0 && now - d.acikSoru < 10 * 60000) {
    tur = "acik";
    zamanAsimiIsle(d);
  } else if (d.sonCevapT > 0 && !d.sonCevapDogru && now - d.sonCevapT < W) {
    tur = "yanlis";
    k.cikisYanlis = (k.cikisYanlis ?? 0) + 1;
  }
  if (tur) k.cikis = (k.cikis ?? 0) + 1;
  d.acikSoru = 0;
  d.sonCevapT = 0;
  return tur;
}

/**
 * Sıkılma örüntüsü (son 7 gün, bugün dahil): soru-sonrası çıkış en az 2, soruların en az %20'si ve
 * çocuğun RASTGELE bir 15 sn içinde çıkma oranının en az 3 katı. Tek olay asla yetmez.
 */
export function sikilmaVar(d: TempoDurum, now: number): boolean {
  let soru = 0, cikis = 0, tum = 0, sn = 0;
  for (let i = 0; i < 7; i++) {
    const g = gunOnce(now, i), k = d.gunluk?.[g];
    soru += k?.soru ?? 0; cikis += k?.cikis ?? 0; tum += k?.tumCikis ?? 0; sn += d.gun[g] ?? 0;
  }
  if (cikis < SIKILMA.enAz || soru <= 0) return false;
  const oran = cikis / soru;
  const taban = tum / Math.max(1, sn / CIKIS_PENCERE_SN);
  return oran >= SIKILMA.oran && oran >= SIKILMA.kat * taban;
}

// ---- Veli soruları ---------------------------------------------------------------------------

/**
 * Bugün veliye hangi soru sorulsun (null = sorma)? Yalnız çocuk bugün en az 3 dk oynadıysa, ilk
 * 20 dakikalık tanışmadan sonra, en erken 3 günde bir ve haftada en çok 2 kez; ertelendiyse 3 gün
 * sessiz. Sıkılma örüntüsü varsa önce "Sorular sizce?"; yoksa en uzun süredir cevaplanmayan.
 */
export function veliSorusuSirasi(d: TempoDurum, now: number): VeliSoruTuru | null {
  const g = gunAnahtari(now);
  if (d.toplamSn < 20 * 60 || (d.gun[g] ?? 0) < 180) return null;
  const gunMs = 86400000;
  if (now - (d.veliSoruT ?? 0) < VELI_ARA_GUN * gunMs || now - (d.veliErteleT ?? 0) < VELI_ARA_GUN * gunMs) return null;
  let hafta = 0;
  for (let i = 0; i < 7; i++) if (d.veli?.[gunOnce(now, i)]) hafta++;
  if (hafta >= VELI_HAFTA_EN_COK) return null;
  const sonCevap = (tur: VeliSoruTuru) => {
    let t = 0;
    for (const v of Object.values(d.veli ?? {})) if (v[tur] !== undefined) t = Math.max(t, v.t);
    return t;
  };
  if (sikilmaVar(d, now) && now - sonCevap("siklik") > 7 * gunMs) return "siklik";
  const sira: VeliSoruTuru[] = ["kim", "istek", "siklik"];
  return sira.reduce((a, b) => (sonCevap(b) < sonCevap(a) ? b : a));
}

/** Veli cevapladı. "Sorular sizce?" dozu HEMEN bir adım ayarlar (veli en doğru ölçüt). */
export function veliCevapIsle(
  d: TempoDurum, now: number, yas: number | null | undefined,
  c: { kim?: VeliKim; istek?: VeliIstek; siklik?: VeliSiklik },
): void {
  const g = gunAnahtari(now);
  d.veli ??= {};
  d.veli[g] = { ...(d.veli[g] ?? {}), ...c, t: now };
  d.veliSoruT = now;
  if (c.siklik && c.siklik !== "iyi" && d.doz > 0) {
    const { bas, tavan } = DOZ_TABLO[yasBandi(yas)];
    const kat = c.siklik === "cok" ? DOZ_ADIM.kotu : DOZ_ADIM.iyi;
    d.doz = kelepce(bas, tavan, Math.round(d.doz * kat * 10) / 10);
  }
}

/**
 * UYGULAMALAR ARASI BİRLEŞTİRME (saf). Yerel kayıt + öteki uygulamaların/cihazların kayıtları →
 * kararların verildiği TEK görünüm. Kurallar (hepsi toplanabilir, çakışmaz):
 *  · gün gün etkin süre ve toplam süre TOPLANIR (haftalık eğilim ve tanışma çocuğun bütün oyununa bakar);
 *  · bugünkü soru sayıları TOPLANIR (Survival'da 10 + çiftlikte 20 = bugün 30);
 *  · son soru = en geç olanı (bekleme sayacı uygulama değiştirince sıfırlanmaz);
 *  · açık oturum = son 20 dk içinde etkin olan kayıtların oturumlarının TOPLAMI (uygulama değiştiren
 *    çocuk yeniden "ilk dakika"ya düşmez); geri çekilme = onların EN KÜÇÜĞÜ (zorlanan çocuk öbür
 *    oyunda da dinlensin).
 * ⚠️ Her uygulama buluta KENDİ ham kaydını yazar, birleşiği DEĞİL — yoksa toplamlar ikiye katlanır.
 */
export function birlestir(y: TempoDurum, digerleri: readonly TempoDurum[], now: number): TempoDurum {
  if (!digerleri.length) return y;
  const sinir = now - OTURUM_ARA_SN * 1000;
  const b: TempoDurum = { ...yeniDurum(), son: [...y.son], bekleyen: y.bekleyen, bugun: gunAnahtari(now) };
  let oturum = 0, geri = 1, aktif = false;
  for (const d of [y, ...digerleri]) {
    for (const [k, v] of Object.entries(d.gun ?? {})) b.gun[k] = (b.gun[k] ?? 0) + v;
    b.toplamSn += d.toplamSn || 0;
    b.bugunSoru += bugunSoruSayisi(d, now);
    b.bugunOyun += bugunOyunSayisi(d, now);
    b.sonSoru = Math.max(b.sonSoru, d.sonSoru || 0);
    b.sonAktif = Math.max(b.sonAktif, d.sonAktif || 0);
    if ((d.sonAktif || 0) > sinir) { oturum += d.oturumSn || 0; geri = Math.min(geri, d.geri ?? 1); aktif = true; }
  }
  b.oturumSn = aktif ? oturum : 0;
  b.geri = aktif ? geri : y.geri;
  // İstek payı: doz en son değerlendirilen kayıttan; gün kayıtları toplanır; veli cevapları gün gün
  // en yenisi; ekrandaki soru durumu yalnız yerelin.
  let dozKaynak = y;
  for (const d of digerleri) if ((d.dozT ?? 0) > (dozKaynak.dozT ?? 0) && d.doz > 0) dozKaynak = d;
  b.doz = dozKaynak.doz; b.dozT = dozKaynak.dozT; b.dozGecmis = [...(dozKaynak.dozGecmis ?? [])];
  b.acikSoru = y.acikSoru; b.sonCevapT = y.sonCevapT; b.sonCevapDogru = y.sonCevapDogru;
  for (const d of [y, ...digerleri]) {
    for (const [g, k] of Object.entries(d.gunluk ?? {})) {
      const t = (b.gunluk[g] ??= {});
      for (const a of ["yuk", "fazla", "soru", "cikis", "cikisYanlis", "tumCikis"] as const) {
        if (k[a] !== undefined) t[a] = (t[a] ?? 0) + (k[a] ?? 0);
      }
      if (k.doz !== undefined) t.doz = Math.max(t.doz ?? 0, k.doz);
    }
    for (const [g, v] of Object.entries(d.veli ?? {})) {
      const o = b.veli[g];
      b.veli[g] = !o ? { ...v } : o.t >= v.t ? { ...v, ...o } : { ...o, ...v };
    }
    b.veliSoruT = Math.max(b.veliSoruT, d.veliSoruT ?? 0);
    b.veliErteleT = Math.max(b.veliErteleT, d.veliErteleT ?? 0);
  }
  return b;
}

/** Buluttan gelen kaydı doğrula (bozuk/yabancı veri kararları bozmasın). */
export function tempoDogrula(v: unknown): TempoDurum | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Partial<TempoDurum>;
  if (o.s !== 1) return null;
  const sayi = (x: unknown, alt = 0) => (typeof x === "number" && Number.isFinite(x) ? Math.max(alt, x) : alt);
  const gun: Record<string, number> = {};
  if (o.gun && typeof o.gun === "object") {
    for (const [k, x] of Object.entries(o.gun)) if (/^\d{4}-\d{2}-\d{2}$/.test(k)) gun[k] = sayi(x);
  }
  return {
    s: 1, gun, toplamSn: sayi(o.toplamSn), oturumSn: sayi(o.oturumSn), sonAktif: sayi(o.sonAktif),
    bugun: typeof o.bugun === "string" ? o.bugun : "", bugunSoru: sayi(o.bugunSoru), sonSoru: sayi(o.sonSoru),
    geri: kelepce(GERI.alt, 1, typeof o.geri === "number" && Number.isFinite(o.geri) ? o.geri : 1),
    son: [], bugunOyun: sayi(o.bugunOyun), bekleyen: 0,
    doz: sayi(o.doz), dozT: sayi(o.dozT),
    dozGecmis: Array.isArray(o.dozGecmis)
      ? o.dozGecmis.filter((x) => x && typeof x === "object" && ["iyi", "notr", "kotu"].includes(x.karar))
          .map((x) => ({ t: sayi(x.t), doz: sayi(x.doz), karar: x.karar })).slice(-12)
      : [],
    gunluk: gunlukDogrula(o.gunluk), veli: veliDogrula(o.veli),
    veliSoruT: sayi(o.veliSoruT), veliErteleT: sayi(o.veliErteleT),
    acikSoru: 0, sonCevapT: 0, sonCevapDogru: false,
  };
}
const GUN_RE = /^\d{4}-\d{2}-\d{2}$/;
function gunlukDogrula(v: unknown): Record<string, GunKaydi> {
  const out: Record<string, GunKaydi> = {};
  if (!v || typeof v !== "object") return out;
  for (const [g, k] of Object.entries(v as Record<string, unknown>)) {
    if (!GUN_RE.test(g) || !k || typeof k !== "object") continue;
    const t: GunKaydi = {};
    for (const a of ["yuk", "doz", "fazla", "soru", "cikis", "cikisYanlis", "tumCikis"] as const) {
      const x = (k as Record<string, unknown>)[a];
      if (typeof x === "number" && Number.isFinite(x) && x >= 0) t[a] = x;
    }
    out[g] = t;
  }
  return out;
}
function veliDogrula(v: unknown): Record<string, VeliCevap> {
  const out: Record<string, VeliCevap> = {};
  if (!v || typeof v !== "object") return out;
  for (const [g, c] of Object.entries(v as Record<string, unknown>)) {
    if (!GUN_RE.test(g) || !c || typeof c !== "object") continue;
    const x = c as Record<string, unknown>;
    const r: VeliCevap = { t: typeof x.t === "number" && Number.isFinite(x.t) ? x.t : 0 };
    if (x.kim === "kendisi" || x.kim === "ben" || x.kim === "ikisi") r.kim = x.kim;
    if (x.istek === "evet" || x.istek === "orta" || x.istek === "hayir") r.istek = x.istek;
    if (x.siklik === "az" || x.siklik === "iyi" || x.siklik === "cok") r.siklik = x.siklik;
    out[g] = r;
  }
  return out;
}

export type TempoEvre = "isinma" | "tam" | "geri" | "inis" | "tavan" | "sabit";
export interface TempoOzet {
  mod: SoruSikligi; yogunluk: number; beklemeSn: number; evre: TempoEvre;
  oturumDk: number; egilim: number; bugunSoru: number; bugunOyun: number; tavan: number; ilkDakika: boolean;
  /** Kararlara katılan öteki uygulama/cihaz kaydı sayısı (0 = yalnız bu uygulama). */
  digerKaynak: number;
  /** İstek payı: bugünkü yük ve doz; sorular bilinen kartlardan mı; sıkılma örüntüsü; son karar. */
  yuk: number; kolay: boolean; sikilma: boolean;
  sonKarar: DozKarar | null;
}
/** Veliye gösterilen durum (Ayarlar) ve testler için. */
export function ozet(d: TempoDurum, mod: SoruSikligi, now: number, digerKaynak = 0): TempoOzet {
  const I = yogunluk(d, mod, now), dk = oturumDk(d, now), tavan = gunlukTavan(d, mod, now);
  const yuk = bugunYuk(d, now), kolay = kolayKartMi(d, mod, now), sikilma = sikilmaVar(d, now);
  const evre: TempoEvre = yuk >= tavan ? "tavan" : d.geri < 0.9 || sikilma ? "geri" : mod !== "otomatik" ? "sabit"
    : kolay ? "inis" : dk < ISINMA_DK ? "isinma" : "tam";
  return {
    mod, yogunluk: I, beklemeSn: beklemeSn(I, mod), evre, oturumDk: dk, egilim: egilim(d, now),
    bugunSoru: bugunSoruSayisi(d, now), bugunOyun: bugunOyunSayisi(d, now), tavan,
    ilkDakika: mod === "otomatik" && dk < ILK_SORU_DK, digerKaynak,
    yuk, kolay, sikilma, sonKarar: d.dozGecmis?.at(-1)?.karar ?? null,
  };
}

/** "3 dakikada bir" / "40 saniyede bir" — veliye okunur aralık. */
export function aralikMetni(sn: number): string {
  if (sn >= 90) return `yaklaşık ${Math.round(sn / 60)} dakikada bir`;
  return `yaklaşık ${Math.round(sn / 10) * 10} saniyede bir`;
}

/** O anki durumun tek cümlelik açıklaması. */
export function durumMetni(o: TempoOzet): string {
  if (o.ilkDakika) return "Şu an: oyunun ilk dakikası — önce oyun, soru yok.";
  if (o.evre === "tavan") {
    return o.mod === "otomatik"
      ? `Bugünkü doz doldu (${Math.round(o.tavan)} soru) — sorular durmaz, seyrek ve bildiği kelimelerden gelir (${aralikMetni(o.beklemeSn)}).`
      : `Bugün çok soru çözüldü (${o.bugunSoru + o.bugunOyun}) — artık seyrek (${aralikMetni(o.beklemeSn)}).`;
  }
  if (o.evre === "geri") {
    return o.sikilma
      ? `Şu an: son günlerde sorudan hemen sonra oyundan çıktı — sorular seyrekleştirildi (${aralikMetni(o.beklemeSn)}).`
      : `Şu an: çocuk zorlandı ya da hızlı bastı, biraz ara verildi — ${aralikMetni(o.beklemeSn)}.`;
  }
  if (o.evre === "inis") return `Şu an: bugünkü doza yaklaştı (${Math.round(o.yuk)}/${Math.round(o.tavan)}) — sorular seyrekleşiyor, bildiği kelimelerden geliyor.`;
  if (o.evre === "isinma") return `Şu an: ısınıyor (${Math.round(o.oturumDk)}. dakika) — ${aralikMetni(o.beklemeSn)}, oynadıkça sıklaşacak.`;
  if (o.evre === "tam") return `Şu an: tam tempo — ${aralikMetni(o.beklemeSn)}.`;
  return `Sabit tempo — ${aralikMetni(o.beklemeSn)}.`;
}

// ---- Durumlu katman (localStorage; Hoca Modu'nda öğrenciye özel) -----------------------------

const AYAR = "elifba-soru-sikligi-v1";
const DURUM = "elifba-soru-temposu-v1";
const anahtar = () => { const o = getActiveStudentScope(); return o ? `${DURUM}-ogrenci-${o}` : DURUM; };

export function siklikAyari(): SoruSikligi {
  try {
    const v = localStorage.getItem(AYAR);
    if (v && (SORU_SIKLIKLARI as string[]).includes(v)) return v as SoruSikligi;
  } catch { /* gizli pencere */ }
  return "otomatik";
}
const dinleyiciler = new Set<() => void>();
export function siklikAyarla(m: SoruSikligi): void {
  try { localStorage.setItem(AYAR, m); } catch { /* yok say */ }
  for (const f of dinleyiciler) f();
}
export function tempoDinle(f: () => void): () => void { dinleyiciler.add(f); return () => { dinleyiciler.delete(f); }; }

function oku(): TempoDurum {
  try {
    const v = JSON.parse(localStorage.getItem(anahtar()) ?? "null") as Partial<TempoDurum> | null;
    if (v && v.s === 1) return { ...yeniDurum(), ...v, gun: { ...(v.gun ?? {}) }, son: Array.isArray(v.son) ? v.son.slice(-5) : [] };
  } catch { /* bozuk kayıt: baştan */ }
  return yeniDurum();
}
function yaz(d: TempoDurum): void {
  try { localStorage.setItem(anahtar(), JSON.stringify(d)); } catch { /* yer yok: yok say */ }
}

// Öteki uygulamaların/cihazların son bilinen tempo kayıtları (bulut katmanı `tempoDigerleriniAyarla`
// ile yazar). İnternetsizken de son bilinenle karar verilsin diye cihazda saklanır.
const DIGER = "elifba-tempo-diger-v1";
let _diger: TempoDurum[] | null = null;
/** Hoca Modu öğrencisi aktifken öteki uygulamalar KATILMAZ (öğrenci verisi cihazda yaşar). */
function digerleri(): TempoDurum[] {
  if (getActiveStudentScope()) return [];
  if (_diger) return _diger;
  try {
    const v = JSON.parse(localStorage.getItem(DIGER) ?? "[]") as unknown;
    _diger = Array.isArray(v) ? v.map(tempoDogrula).filter((x): x is TempoDurum => !!x) : [];
  } catch { _diger = []; }
  return _diger;
}
/** Bulut katmanı: öteki kaynakların kayıtları geldi (boş liste = çıkış yapıldı). */
export function tempoDigerleriniAyarla(liste: readonly unknown[]): void {
  _diger = liste.map(tempoDogrula).filter((x): x is TempoDurum => !!x);
  try {
    if (_diger.length) localStorage.setItem(DIGER, JSON.stringify(_diger));
    else localStorage.removeItem(DIGER);
  } catch { /* yer yok */ }
  for (const f of dinleyiciler) f();
}
/** Bulut katmanı: buluta yazılacak HAM yerel kayıt (birleşik değil!). Öğrenci aktifken null. */
export function tempoYerel(): TempoDurum | null { return getActiveStudentScope() ? null : oku(); }
const gorunum = (now: number) => birlestir(oku(), digerleri(), now);

/** Oyunlar araya giren soruyu KURMADAN ÖNCE sorar. `false` → soru yok, oyun sorusuz devam eder. */
export function soruIzni(kaynak: SoruKaynagi = "araya", sans = 1): boolean {
  const now = Date.now();
  return izinVar(gorunum(now), siklikAyari(), now, kaynak, sans);
}
/**
 * İstek payı: bugünkü doza yaklaşıldı mı? Evetse araya giren soru BİLİNEN kartlardan kurulur
 * (`gameProgress.araSoruHedefi`) — gün zor bir soruyla değil "biliyorum!" anıyla biter.
 */
export function tempoKolayKart(): boolean {
  const now = Date.now();
  return kolayKartMi(gorunum(now), siklikAyari(), now);
}
/** Soru gerçekten açıldı (kurulabildi). */
export function soruSoruldu(): void { const d = oku(); soruIsle(d, Date.now()); yaz(d); }
/** Cevap verildi (`sureMs`: şıklar açıldıktan cevaba; bilinmiyorsa verme). */
export function soruCevaplandi(dogru: boolean, sureMs?: number): void { const d = oku(); cevapIsle(d, { dogru, sureMs, now: Date.now() }); yaz(d); }
/** Uygulama kapandı / oyundan çıkıldı (izleyici çağırır; testler de). */
export function cikisKaydet(now = Date.now()): CikisTuru { const d = oku(); const t = cikisIsle(d, now); yaz(d); return t; }

/** SRS'teki toplam cevap — daha önce çok oynamış çocuğun dozu baştan başlamasın. */
function cevapSayisi(): number { try { return getNamespaceStats("quiz").total; } catch { return 0; } }
/**
 * Doz bakımı (izleyici her tıkta çağırır): ilk kez kur, yaş bandına kelepçele, haftası dolduysa
 * öteki uygulamalarla BİRLEŞİK verilerle karar ver ve sonucu yerel kayda yaz.
 */
export function dozBakimi(now = Date.now()): DozKarar | null {
  const d = oku();
  const yas = getAge();
  dozKur(d, yas, cevapSayisi(), now);
  const b = birlestir(d, digerleri(), now);
  let karar: DozKarar | null = null;
  if (b !== d) {
    // Öteki uygulama daha yeni karar verdiyse onu benimse; sonra birleşik veriyle değerlendir.
    if ((b.dozT ?? 0) > d.dozT) { d.doz = b.doz; d.dozT = b.dozT; d.dozGecmis = b.dozGecmis; }
    karar = dozDegerlendir(b, yas, now);
    if (karar) { d.doz = b.doz; d.dozT = b.dozT; d.dozGecmis = b.dozGecmis; }
  } else karar = dozDegerlendir(d, yas, now);
  yaz(d);
  return karar;
}

/** Veliye bugün sorulacak soru (ana sayfa kartı) — yoksa null. */
export function veliSorusu(): VeliSoruTuru | null {
  if (siklikAyari() !== "otomatik") return null;
  const now = Date.now();
  return veliSorusuSirasi(gorunum(now), now);
}
/** Bugünkü veli cevapları (Veli Paneli). */
export function veliBugun(): VeliCevap | null { const now = Date.now(); return gorunum(now).veli?.[gunAnahtari(now)] ?? null; }
export function veliCevapla(c: { kim?: VeliKim; istek?: VeliIstek; siklik?: VeliSiklik }): void {
  const d = oku(); veliCevapIsle(d, Date.now(), getAge(), c); yaz(d);
  for (const f of dinleyiciler) f();
}
/** "Şimdi değil" — 3 gün sorulmaz. */
export function veliErtele(): void {
  const d = oku(); d.veliErteleT = Date.now(); yaz(d);
  for (const f of dinleyiciler) f();
}
/** Soru cevapsız kaldı. */
export function soruZamanAsimi(): void { const d = oku(); zamanAsimiIsle(d); yaz(d); }
/** Merkezî cevap kaydından (gameProgress, Test, Kartlar): her cevap günlük yüke girer. */
export function oyunSorusuCevaplandi(): void { const d = oku(); oyunSorusuIsle(d, Date.now()); yaz(d); }
export function tempoOzeti(): TempoOzet {
  const now = Date.now();
  return ozet(gorunum(now), siklikAyari(), now, digerleri().length);
}
/** Veli Paneli: son haftalık kararlar (doz eğrisi). */
export function dozGecmisi(): Array<{ t: number; doz: number; karar: DozKarar }> { return [...(gorunum(Date.now()).dozGecmis ?? [])]; }

/**
 * Çocuğun sayfası mı (etkin süre buradan sayılır)? Veli sayfaları (Ayarlar, Veli Paneli, İlerleme,
 * Pro, giriş, gizlilik, yönetim, ölçüm) çocuğun oyun süresi değildir.
 */
export function cocukSayfasiMi(yol: string): boolean {
  return !/^\/(ayarlar|veli|abonelik|admin|giris|gizlilik|privacy-policy|hesap-silme|sifre-sifirla|ilerleme|olcum|deney)(\/|$)/.test(yol);
}
/** Survival, Ray Koşusu, Küp Macerası ve Rüzgâr Rallisi iframe'de oynanır: içindeki dokunuşlar üst pencereye ulaşmaz, görünür sayfa etkin sayılır. */
const GIRDISIZ_ETKIN = /^\/oyunlar\/(survival|raylar|macera|ralli)(\/|$)/;
export const IZLEME_SN = 5;
/** Son girdiden bu kadar sonra çocuk "oynamıyor" sayılır (sn). */
export const BOSTA_SN = 60;

/**
 * Uygulama genelinde etkin süreyi sayar (App bir kez kurar). Çocuk sayfasında, sekme görünürken
 * ve son 60 sn içinde dokunuş/tuş varken her 5 sn'de 5 sn eklenir. Sökme işlevi döner.
 */
export function tempoIzleyiciKur(): () => void {
  if (typeof window === "undefined") return () => {};
  let sonGirdi = Date.now();
  const girdi = () => { sonGirdi = Date.now(); };
  const olaylar = ["pointerdown", "pointermove", "keydown", "touchstart", "wheel"] as const;
  for (const o of olaylar) window.addEventListener(o, girdi, { passive: true, capture: true });
  try { dozBakimi(); } catch { /* kayıt yok: sorun değil */ }
  let tik = 0;
  const t = window.setInterval(() => {
    if (document.visibilityState !== "visible") return;
    const yol = window.location.pathname;
    if (!cocukSayfasiMi(yol)) return;
    const simdi = Date.now();
    if (simdi - sonGirdi > BOSTA_SN * 1000 && !GIRDISIZ_ETKIN.test(yol)) return;
    const d = oku();
    aktifEkle(d, IZLEME_SN, simdi);
    yaz(d);
    if (++tik % 12 === 0) { try { dozBakimi(simdi); } catch { /* */ } }
  }, IZLEME_SN * 1000);
  // ÇIKIŞ: uygulama gizlendi/kapandı ya da oyundan çıkıldı. Yalnız çocuk oynarken (son 60 sn'de girdi
  // ya da ekranda soru varken) sayılır; aynı çıkış iki olaydan (hidden + pagehide) gelirse bir kez.
  let sonCikis = 0;
  const cikis = () => {
    const simdi = Date.now();
    if (simdi - sonCikis < 2000) return;
    const yol = window.location.pathname;
    if (!cocukSayfasiMi(yol)) return;
    const d = oku();
    if (simdi - sonGirdi > BOSTA_SN * 1000 && !(d.acikSoru > 0)) return;
    sonCikis = simdi;
    cikisKaydet(simdi);
  };
  const gorunurluk = () => { if (document.visibilityState === "hidden") cikis(); };
  document.addEventListener("visibilitychange", gorunurluk);
  window.addEventListener("pagehide", cikis);
  // Oyundan uygulamanın başka bir sayfasına geçmek de çıkıştır (rota saniyede bir yoklanır).
  let sonYol = window.location.pathname;
  const yolTakip = window.setInterval(() => {
    const yol = window.location.pathname;
    if (yol === sonYol) return;
    const onceki = sonYol;
    sonYol = yol;
    if (!/^\/(oyunlar|konu)\//.test(onceki)) return;
    const simdi = Date.now();
    if (simdi - sonCikis < 2000) return;
    sonCikis = simdi;
    const d = oku();
    if (simdi - sonGirdi > BOSTA_SN * 1000 && !(d.acikSoru > 0)) return;
    cikisKaydet(simdi);
  }, 1000);
  if (import.meta.env.DEV) {
    (window as unknown as Record<string, unknown>).__soruTemposu = {
      durum: () => oku(), ozet: tempoOzeti,
      /** Deneme: etkin dakika ekle (ısınmayı beklemeden). */
      dakika: (dk: number) => { const d = oku(); aktifEkle(d, dk * 60, Date.now()); yaz(d); return tempoOzeti(); },
      sifirla: () => { try { localStorage.removeItem(anahtar()); } catch { /* */ } },
    };
  }
  return () => {
    window.clearInterval(t);
    window.clearInterval(yolTakip);
    document.removeEventListener("visibilitychange", gorunurluk);
    window.removeEventListener("pagehide", cikis);
    for (const o of olaylar) window.removeEventListener(o, girdi, { capture: true });
  };
}
