// 🌩️ KELİME MACERASI — BÖLÜM SONU: SOMURTKAN BULUT
//
// ⚠️ KULLANICI İSTEĞİ: "sonuna düzgün bir boss ekle, eğlenceli olsun — 20-30
// yıl önceki bosslar bile daha iyidir." Eski "Karanlık Bulut" şatonun önünde
// süzülen, 1.6 sn'de bir yavaş damla bırakan bir hedef tahtasıydı: arenada
// ışık SONSUZ veriliyordu, çocuk yerinde durup ✨'a basarak bitiriyordu. Desen
// yok, uyarı yok, faz yok, ritim yok.
//
// KLASİK BOSS'UN İSKELETİ (Mario 3 / Mega Man / Kirby / Yoshi's Island):
//  1. ODA: arena kapanır, kamera kilitlenir — "şimdi o ve sen".
//  2. DESEN + UYARI (telegraph): her saldırı önce KENDİNİ GÖSTERİR (yerde
//     gölge, yanıp sönen sütun, şişen yanak), sonra vurur. Çocuk desenleri
//     OKUMAYI öğrenir; ezber değil gözlem ödüllendirilir.
//  3. AÇIK AN: saldırı turu bitince bulut YORULUR — vurulabildiği tek an.
//  4. FAZ: can azaldıkça yeni saldırı türleri ve tempo gelir.
//  5. FİNAL: büyük, uzun bir kutlama.
//
// ⚠️ ŞİDDETSİZ (oyunun çizgisi): bulut ÖLMEZ, YENİLMEZ — ışık aldıkça
// grileşmesi açılır, sonunda GÜLÜMSER, gökkuşağı çıkar, yuttuğu harfleri
// geri yağdırır ve uçup gider. Saldırıları: kendini işaretli ALANA ÇARPMA,
// şimşek, gölge topları, "ezme"de yere çöküp toz dalgası.
// ⚠️ İlk sürümdeki SAĞANAK (bulutun altından damla yağması) kullanıcı
// isteğiyle ÇARPMA'ya döndü: "yağmur yağması yerine kendini o alana çarpsın,
// alana çarpma sesi gelsin". Uyarı dili aynı kaldı (yerde gölge + kilit).
//
// ⚠️ HASAR ÖĞRENMEYE BAĞLI: bulut yorulunca ağzından üç HARF KABARCIĞI çıkar
// ve soru SESLE sorulur. Doğru kabarcığa zıplayan çocuğun kabarcığı IŞIK
// TOPUNA dönüşüp buluta uçar — vuruş budur. Yanlış kabarcık CAN GÖTÜRMEZ
// (oyunun kuralı: öğrenme hatası oyunu bitirmez); bulut hapşırıp toparlanır,
// soru SRS kuyruğuyla yine gelir. Yani dövüşün BECERİ kısmı kaçmak, VURUŞ
// kısmı bilmek.
//
// Bu dosya SAF: React ve canvas yok. Oyun her karede `bulutAdim` çağırır,
// olayları (`BossOlay`) sese/ekrana çevirir. Böylece adalet (uyarı süreleri,
// kaçış mesafeleri, dövüşün bitebilirliği) benzetimle sınanabiliyor —
// `src/test/bulutBoss.test.ts`.

export const BULUT_CAN = 6;
export const BULUT_W = 132;
export const BULUT_H = 96;
/** Arena genişliği: 16:10 kutuda görünür dünya 576 — oda tek ekrana sığar. */
export const ARENA_W = 520;
/** Bulut yorgun kalınca soruya bu kadar süre tanınır; dolarsa uyanır. */
export const YORGUN_SN = 11;
/** Işık topunun kabarcıktan buluta uçuşu. */
export const TOP_UCUS_SN = 0.45;
/** Oyuncunun koşu hızı (PlatformGame `RUN_SPEED`) ve kutusu — adalet hesabı için. */
export const OYUNCU_HIZ = 200;
export const OYUNCU_W = 26;
export const OYUNCU_H = 36;

export type Faz = 1 | 2 | 3;
export type Saldiri = "carpma" | "simsek" | "top" | "ezme";
export type Durum =
  | "uyku" | "giris" | "saldiri" | "yorgun" | "vuruluyor" | "vuruldu" | "hapsu" | "toparlan" | "mutlu" | "gitti";
export type TehlikeTur = "simsek" | "top" | "dalga";

export interface Arena { sol: number; sag: number; zemin: number }

export interface Tehlike {
  id: number;
  tur: TehlikeTur;
  /** Çarpışma kutusu (sol üst köşe). */
  x: number; y: number; w: number; h: number;
  vx: number; vy: number;
  /** Yaş (sn). */
  t: number;
  /** Bu yaşa kadar ZARARSIZ — yalnız uyarı çizilir (şimşek sütunu). */
  uyari: number;
  /** Bu yaşta kendiliğinden biter. */
  omur: number;
}

export interface Bulut {
  x: number; y: number;              // sol üst köşe
  can: number;
  durum: Durum;
  durumT: number;
  t: number;
  kuyruk: Saldiri[];
  saldiri: Saldiri | null;
  evre: number;
  evreT: number;
  /** Saldırının kaç kez tekrarlanacağı (çarpma sayısı, şimşek dalgası…). */
  tekrar: number;
  /** Yerdeki uyarı gölgesi (çarpma/ezme) ve koyuluğu 0..1. */
  golgeX: number | null;
  golgeK: number;
  /** Kilitlenme titremesi 0..1 (çizim). */
  titreme: number;
  /** Yanak şişmesi 0..1 (top uyarısı, çizim). */
  yanak: number;
  vurT: number;
  hapsuT: number;
  /** Yere çarpınca ezilme 0..1 (çizim: pofuduk yayvanlaşma). */
  ezik: number;
  topKalan: number;
  topSaat: number;
  simsekCakti: boolean;
  soruCikti: boolean;
  /** Kabarcıklar çıkalı kaç sn oldu (yorgunken). */
  kabarcikT: number;
  /** Soru sesi kabarcıklar çıktıktan kaç sn sonra BİTTİ (null = henüz bitmedi). */
  sesBittiT: number | null;
  /**
   * Soru sesinin ÇALIŞ numarası: her yeni soru ve her "🔊 dinle" tekrarı
   * artırır. Yalnız EN SON çalışın "bitti" haberi sayılır — geç gelen eski
   * haber (önceki sorunun ya da kesilen çalışın) kabarcıkları açamaz.
   */
  sesNo: number;
  /** Doğru cevabın ışık topu (kabarcıktan buluta uçar). */
  isikTopu: { sx: number; sy: number; t: number } | null;
}

export type BossOlay =
  | { tur: "uyandi" }
  | { tur: "saldiri"; saldiri: Saldiri }
  /** Uyarı ANI: bulut kilitlendi (çarpma/ezme) ya da yanak şişiyor (top). */
  | { tur: "kilit"; saldiri: Saldiri }
  | { tur: "simsek-uyari" }
  | { tur: "simsek-cakti" }
  /** Çarpma: bulut işaretli alana DALMAYA başladı. */
  | { tur: "dalis" }
  /** Çarpma: bulut alana ÇARPTI (dalga yok; ezme'den farkı bu). */
  | { tur: "carpti"; x: number }
  | { tur: "tukur" }
  | { tur: "yere-carpti"; x: number }
  | { tur: "yorgun" }
  | { tur: "yorgun-bitti" }
  | { tur: "vuruldu"; can: number }
  | { tur: "faz"; faz: Faz }
  | { tur: "mutlu" }
  | { tur: "gitti" };

export interface BossBaglam {
  arena: Arena;
  /** Oyuncunun yatay merkezi (dünya). */
  oyuncuMerkez: number;
  dt: number;
  /** Zorluk çarpanı (`zorlukAyari().baslangic`: Kolay 0.75 · Orta 1 · Zor 1.25). */
  hiz: number;
  tehlikeler: Tehlike[];
  yeniId: () => number;
  olay: (o: BossOlay) => void;
  rnd: () => number;
}

/** Süreler (sn) — UYARI süreleri zorlukla KISALIR ama TABANIN altına inmez. */
export const SURE = {
  giris: 2.4,
  carpmaTakip: 0.75,
  carpmaKilit: 0.65,      // UYARI: gölge koyulaşır, bulut titrer
  carpmaYerde: 0.4,       // çarptıktan sonra ezik oturur (pofuduk "puf")
  carpmaKalkis: 0.55,
  ara: 0.45,
  simsekYuksel: 0.6,
  simsekUyari: 1.05,      // UYARI: sütunlar yanıp söner
  simsekCakma: 0.35,
  topHazirlik: 0.8,
  topSisir: 0.65,         // UYARI: yanaklar şişer
  topAralik: 0.6,
  topBekle: 1.3,
  ezmeTakip: 0.85,
  ezmeKilit: 0.55,        // UYARI: gölge büyür, bulut titrer
  yorgunYerles: 0.75,
  vuruldu: 0.95,
  hapsu: 0.85,
  toparlan: 0.9,
  mutlu: 3.4,
} as const;

/** Uyarıların tabanı — en hızlı ayarda bile bunun altına inilmez. */
// ⚠️ ÇARPMA TABANI SAĞANAKTAN YÜKSEK (0.42 → 0.5): damla yalnız bulutun
// ORTASINDAN yağıyordu, çarpmada ise BÜTÜN gövde iner — kaçış mesafesi
// büyüdü, dalış da damladan hızlı. Taban kaçış payını ≥ 0.2 sn tutuyor
// (bekçi hesaplar). Çarpma faz 1'in saldırısı: çocuk desenleri onda öğreniyor.
export const TABAN = { carpmaKilit: 0.5, simsekUyari: 0.72, topSisir: 0.45, ezmeKilit: 0.42 } as const;

export const HIZLAR = { takip: 170, dalis: 620, top: 185, dalga: 220, dusus: 680 } as const;
/** Bulutun "yüksekte" durduğu üst kenar: zeminden bu kadar yukarıda. */
export const UST_PAY = 250;

export const SIMSEK_W = 44;
/** Ezme dalgası yola çıkmadan önce yerinde kabarır (uyarı). */
export const DALGA_UYARI = 0.35;
/** İki şimşek sütunu merkezi arasındaki en az mesafe — arada güvenli şerit kalsın. */
export const SIMSEK_ARALIK = 130;

export function fazIcin(can: number): Faz {
  return can > 4 ? 1 : can > 2 ? 2 : 3;
}

/** Faz ilerledikçe tempo artar (hıza çarpan). */
export function fazCarpani(f: Faz): number {
  return f === 1 ? 1 : f === 2 ? 1.12 : 1.25;
}

/**
 * Bir turun saldırı sırası.
 *  · Faz 1 ÖĞRETİR: yalnız çarpma + tek tük top (şimşek ve ezme yok).
 *  · Faz 2 şimşeği ekler, sıra karışık.
 *  · Faz 3 hepsi; EZME HEP SONDA — yere çöküp yorgun düşer, açık an oradan başlar.
 */
export function kuyrukIcin(f: Faz, rnd: () => number): Saldiri[] {
  if (f === 1) return ["carpma", "top"];
  if (f === 2) {
    const k: Saldiri[] = ["simsek", "top", "carpma"];
    for (let i = k.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [k[i], k[j]] = [k[j], k[i]];
    }
    return k;
  }
  return rnd() < 0.5 ? ["carpma", "simsek", "ezme"] : ["simsek", "carpma", "ezme"];
}

export function tekrarIcin(s: Saldiri, f: Faz): number {
  if (s === "carpma") return 2;
  if (s === "simsek") return 2;
  if (s === "top") return f === 1 ? 2 : f === 2 ? 3 : 4;   // top SAYISI
  return 1;
}

export function simsekAdedi(f: Faz): number {
  return f === 3 ? 3 : 2;
}

/**
 * Şimşek sütunlarının merkezleri. İlk sütun OYUNCUNUN ÜSTÜNE düşer (yerinde
 * durmak cevap değil), ötekiler aralarında en az `SIMSEK_ARALIK` kalacak
 * şekilde serpilir — her zaman kaçılacak güvenli şerit vardır.
 */
export function simsekSutunlari(a: Arena, oyuncuMerkez: number, adet: number, rnd: () => number): number[] {
  const lo = a.sol + 30, hi = a.sag - 30;
  const ilk = Math.max(lo, Math.min(hi, oyuncuMerkez));
  // ⚠️ RASTGELE DENEME DEĞİL, GEÇERLİ KOMBİNASYONLARDAN SEÇİM: ilk sürüm
  // rastgele nokta deneyip aralık kuralına uyanı alıyordu; ilk sütun kenara
  // yakınken kalan dar alanda üçüncü sütuna yer bulamıyor ve 3 yerine 2
  // sütun veriyordu (bekçi 400 tohumda yakaladı). Oysa ÖLÇÜLDÜ: çocuk
  // arenanın neresinde olursa olsun 3 sütun HER ZAMAN sığıyor.
  const noktalar: number[] = [];
  for (let x = lo; x <= hi; x += 10) noktalar.push(x);
  const uygun = (x: number, list: number[]) => list.every((c) => Math.abs(c - x) >= SIMSEK_ARALIK);
  const setler: number[][] = [];
  const kur = (secili: number[], bas: number) => {
    if (secili.length === adet) { setler.push(secili); return; }
    for (let i = bas; i < noktalar.length; i++) {
      if (uygun(noktalar[i], secili)) kur([...secili, noktalar[i]], i + 1);
    }
  };
  kur([ilk], 0);
  if (!setler.length) return [ilk];
  return setler[Math.floor(rnd() * setler.length) % setler.length];
}

// ---- uyarı süreleri (test de BUNLARI kullanır) ----
export function uyariSuresi(s: Saldiri, hiz: number, f: Faz): number {
  const k = hiz * fazCarpani(f);
  switch (s) {
    case "carpma": return Math.max(TABAN.carpmaKilit, SURE.carpmaKilit / k);
    case "simsek": return Math.max(TABAN.simsekUyari, SURE.simsekUyari / k);
    case "top": return Math.max(TABAN.topSisir, SURE.topSisir / k);
    case "ezme": return Math.max(TABAN.ezmeKilit, SURE.ezmeKilit / k);
  }
}

export function ustY(a: Arena): number { return a.zemin - UST_PAY; }
export function dinlenmeX(a: Arena): number { return a.sag - BULUT_W - 8; }
export function dinlenmeY(a: Arena): number { return a.zemin - BULUT_H + 10; }
function merkezX(a: Arena): number { return (a.sol + a.sag) / 2 - BULUT_W / 2; }

export function yeniBulut(a: Arena): Bulut {
  return {
    x: dinlenmeX(a), y: dinlenmeY(a), can: BULUT_CAN, durum: "uyku", durumT: 0, t: 0,
    kuyruk: [], saldiri: null, evre: 0, evreT: 0, tekrar: 0,
    golgeX: null, golgeK: 0, titreme: 0, yanak: 0, vurT: 0, hapsuT: 0,
    ezik: 0, topKalan: 0, topSaat: 0, simsekCakti: false, soruCikti: false,
    kabarcikT: 0, sesBittiT: null, sesNo: 0,
    isikTopu: null,
  };
}

const yaklas = (cur: number, hedef: number, adim: number) =>
  cur < hedef ? Math.min(hedef, cur + adim) : Math.max(hedef, cur - adim);
const yumusat = (cur: number, hedef: number, k: number, dt: number) =>
  cur + (hedef - cur) * (1 - Math.exp(-k * dt));
const kelepce = (a: Arena, x: number) => Math.max(a.sol + 6, Math.min(a.sag - BULUT_W - 6, x));

function durumaGec(b: Bulut, d: Durum) {
  b.durum = d;
  b.durumT = 0;
  b.titreme = 0;
  b.yanak = 0;
  if (d !== "saldiri") { b.golgeX = null; b.golgeK = 0; b.saldiri = null; }
}

/** Oyuncu arenaya girince çağrılır. */
export function bulutUyandir(b: Bulut, olay: (o: BossOlay) => void) {
  if (b.durum !== "uyku") return;
  durumaGec(b, "giris");
  olay({ tur: "uyandi" });
}

/** Savaş sürüyor mu (kapılar kapalı, kamera kilitli)? */
export function savasta(b: Bulut | null): boolean {
  return !!b && b.durum !== "uyku" && b.durum !== "mutlu" && b.durum !== "gitti";
}

/** Gövdesine değmek can götürür mü? Yalnız SALDIRI sırasında. */
export function bulutZararli(b: Bulut): boolean {
  return b.durum === "saldiri";
}

/** Bir şimşek sütunu, top ya da toz dalgası şu an zarar verir mi? */
export function tehlikeZararli(t: Tehlike): boolean {
  return t.t >= t.uyari && t.t < t.omur;
}

// ── KABARCIKLAR: ÇIKINCA HEMEN CEVAP SAYILMAZ ───────────────────────────
// ⚠️ KULLANICI BİLDİRDİ: "soru bir anda çıkıyor, o yüzden daha şıkları
// görmeden değdiğimiz için yanlışlıkla hemen cevap veriyoruz." ÖLÇÜLDÜ
// (`tools/perf/bossKabarcik.cjs`: kaçan-zıplayan otomatik pilot, kabarcığa
// bilerek HİÇ gitmiyor; tek tarayıcı, 4 tohum × 150 sn): 33 sorunun
// 17'sinde cevap SORU SESİ BİTMEDEN kaydedildi, 8'i kabarcıkların BELİRDİĞİ
// an (≤ 0.1 sn). Kural konunca 29 sorunun hiçbiri; en erken 1.63 sn. Sebep:
// kabarcıklar bulut yorulduğu karede tam yerlerinde beliriyor ve aynı karede
// cevaba açılıyordu — oysa çocuk o an saldırılardan kaçmak için zıplıyor,
// kabarcıklar da tam zıplama yüksekliğinde.
// KURAL (üçü birlikte):
//  1. ÇIKIŞ: kabarcıklar bulutun AĞZINDAN çıkıp yerlerine süzülür
//     (`KABARCIK_CIKIS`); bu sürede dokunmak hiçbir şey yapmaz.
//  2. DİNLE + BAK: soru sesi BİTİP kabarcıklar YERİNE OTURDUKTAN sonra
//     `KABARCIK_BAKIS` kadar daha beklenir — şıkları görmeye vakit. Ses hiç
//     bitmezse (kapalı, çalamadı) en geç `KABARCIK_AZAMI`da açılır.
//     ⚠️ Pay İKİSİNDEN GEÇ OLANDAN sayılır: kelimeler kısa (0.55-0.87 sn,
//     ölçüldü) ve yalnız sesten sayılınca 0.57 sn'lik bir kelimede
//     kabarcıklar 1.17 sn'de açıldı — son kabarcık yerine ancak 1.0 sn'de
//     oturuyor, yani çocuk şıkları YERİNDE ~0.15 sn görmüş oluyordu.
//     Uçarken küçülüp büyüyen bir kart "görülmüş" sayılmaz.
//  3. GİRİŞ: açıldığı anda çocuk bir kabarcığın İÇİNDEYSE o dokunuş sayılmaz;
//     çıkıp yeniden girmesi gerekir (`kabarcikDokunusu`). Yani cevap her
//     zaman AÇIK kabarcığa doğru yapılmış bir hareket.
// ⚠️ "🔊 DİNLE" TEKRARI da bir çalıştır (`bulutSoruSesiBasladi`): çalan sesi
// KESER ve kesinti de sesin sözünü çözer (audio.ts → `stopCurrent`). Çalış
// numarası olmasa kesilen ilk çalış "bitti" sayılır, kabarcıklar tekrar
// SÜRERKEN açılırdı.
export const KABARCIK_CIKIS = 1.0;
export const KABARCIK_BAKIS = 0.6;
export const KABARCIK_AZAMI = 3.5;

/**
 * Kabarcıklar cevaba hazır mı (yerine oturdu, soru duyuldu, bakış payı geçti)?
 * Çıkış şartı ayrıca sınanmaz: iki dal da onu kapsıyor (`AZAMI ≥ CIKIS +
 * BAKIS` bekçili) — ayrı bir satır ölü koddu (silindiğinde hiçbir test
 * düşmüyordu; bozma denemesi gösterdi).
 */
export function kabarcikHazir(kabarcikT: number, sesBittiT: number | null): boolean {
  if (sesBittiT === null) return kabarcikT >= KABARCIK_AZAMI;
  return kabarcikT >= Math.max(KABARCIK_CIKIS, sesBittiT) + KABARCIK_BAKIS;
}

/** Soru cevaplanabilir mi (kabarcıklar çıktı VE hazır)? */
export function soruAcik(b: Bulut): boolean {
  return b.durum === "yorgun" && b.soruCikti && kabarcikHazir(b.kabarcikT, b.sesBittiT);
}

/**
 * Oyun: soru sesi ÇALMAYA başladı — ilk soru ya da "🔊 dinle" tekrarı.
 * Dönen numarayla `bulutSoruSesiBitti` çağrılır; null = izlenmez: kabarcıklar
 * zaten açıksa çocuk soruyu bir kez sonuna kadar duymuştur, yeniden dinlemek
 * onları KAPATMAZ.
 */
export function bulutSoruSesiBasladi(b: Bulut): number | null {
  if (b.durum !== "yorgun" || !b.soruCikti || soruAcik(b)) return null;
  b.sesNo += 1;
  b.sesBittiT = null;
  return b.sesNo;
}

/** Oyun: `sesNo` numaralı çalış bitti (ya da kesildi). Yalnız EN SON çalış sayılır. */
export function bulutSoruSesiBitti(b: Bulut, sesNo: number) {
  if (b.durum !== "yorgun" || !b.soruCikti || b.sesNo !== sesNo || b.sesBittiT !== null) return;
  b.sesBittiT = b.kabarcikT;
}

/** Bu karedeki temas CEVAP mı: kabarcık hazır ve çocuk ona bu karede GİRDİ. */
export function kabarcikDokunusu(o: { hazir: boolean; icinde: boolean; oncekiIcinde: boolean }): boolean {
  return o.hazir && o.icinde && !o.oncekiIcinde;
}

/** Doğru kabarcık: ışık topu kabarcıktan buluta uçmaya başlar. */
export function bulutDogru(b: Bulut, sx: number, sy: number) {
  if (b.durum !== "yorgun") return;
  durumaGec(b, "vuruluyor");
  b.isikTopu = { sx, sy, t: 0 };
}

/** Yanlış kabarcık: bulut hapşırır ve toparlanır — CAN GİTMEZ. */
export function bulutYanlis(b: Bulut) {
  if (b.durum !== "yorgun") return;
  durumaGec(b, "hapsu");
  b.hapsuT = SURE.hapsu;
}

function yeniTur(b: Bulut, c: BossBaglam) {
  b.kuyruk = kuyrukIcin(fazIcin(b.can), c.rnd);
  sonrakiSaldiri(b, c);
}

function sonrakiSaldiri(b: Bulut, c: BossBaglam) {
  const s = b.kuyruk.shift();
  if (!s) {
    durumaGec(b, "yorgun");
    b.soruCikti = false;
    return;
  }
  durumaGec(b, "saldiri");
  b.saldiri = s;
  b.evre = 0;
  b.evreT = 0;
  b.tekrar = tekrarIcin(s, fazIcin(b.can));
  b.simsekCakti = false;
  c.olay({ tur: "saldiri", saldiri: s });
}

function evreGec(b: Bulut, e: number) {
  b.evre = e;
  b.evreT = 0;
}

/** Tehlikeleri ilerletir; biteni çıkarır. `bitti` görsel efekt için (sıçrama). */
export function tehlikeAdim(list: Tehlike[], dt: number, a: Arena, bitti?: (t: Tehlike) => void) {
  for (let i = list.length - 1; i >= 0; i--) {
    const t = list[i];
    t.t += dt;
    let sil = t.t >= t.omur;
    switch (t.tur) {
      case "top":
        t.vy += 1600 * dt;
        t.y += t.vy * dt;
        if (t.y + t.h >= a.zemin) { t.y = a.zemin - t.h; t.vy = 0; }
        t.x += t.vx * dt;
        if (t.x + t.w < a.sol - 4 || t.x > a.sag + 4) sil = true;
        break;
      case "dalga":
        // Uyarı süresince yerinde kabarır (toz), sonra yola çıkar.
        if (t.t >= t.uyari) t.x += t.vx * dt;
        if (t.x + t.w < a.sol - 4 || t.x > a.sag + 4) sil = true;
        break;
      case "simsek":
        break;
    }
    if (sil) {
      list.splice(i, 1);
      bitti?.(t);
    }
  }
}

/** Bir kare. Oyun `bulutAdim` + `tehlikeAdim`i her karede çağırır. */
export function bulutAdim(b: Bulut, c: BossBaglam) {
  const { arena: a, dt } = c;
  const f = fazIcin(b.can);
  const k = c.hiz * fazCarpani(f);
  b.t += dt;
  b.durumT += dt;
  if (b.vurT > 0) b.vurT = Math.max(0, b.vurT - dt);
  if (b.hapsuT > 0) b.hapsuT = Math.max(0, b.hapsuT - dt);
  if (b.ezik > 0) b.ezik = Math.max(0, b.ezik - dt / SURE.carpmaYerde);

  switch (b.durum) {
    case "uyku":
      b.x = dinlenmeX(a);
      b.y = dinlenmeY(a);
      break;

    case "giris":
      // uyanır, esner, yükselir; arenanın ortasına süzülür
      if (b.durumT > 0.8) {
        b.x = yumusat(b.x, merkezX(a), 2.4, dt);
        b.y = yumusat(b.y, ustY(a), 2.4, dt);
      }
      if (b.durumT >= SURE.giris) yeniTur(b, c);
      break;

    case "saldiri":
      b.evreT += dt;
      saldiriAdim(b, c, k, f);
      break;

    case "yorgun":
      // dinlenme köşesine çöker (kabarcıklara yer açar)
      b.x = yaklas(b.x, dinlenmeX(a), 260 * dt);
      b.y = yaklas(b.y, dinlenmeY(a), 300 * dt);
      if (b.soruCikti) b.kabarcikT += dt;
      if (!b.soruCikti && b.durumT >= SURE.yorgunYerles) {
        b.soruCikti = true;
        b.kabarcikT = 0;
        b.sesBittiT = null;
        b.sesNo += 1;
        c.olay({ tur: "yorgun" });
      }
      if (b.durumT >= SURE.yorgunYerles + YORGUN_SN) {
        c.olay({ tur: "yorgun-bitti" });
        durumaGec(b, "toparlan");
      }
      break;

    case "vuruluyor": {
      const it = b.isikTopu;
      if (!it) { durumaGec(b, "toparlan"); break; }
      it.t += dt;
      if (it.t >= TOP_UCUS_SN) {
        b.isikTopu = null;
        const onceki = fazIcin(b.can);
        b.can -= 1;
        b.vurT = 0.6;
        c.olay({ tur: "vuruldu", can: b.can });
        if (b.can <= 0) {
          durumaGec(b, "mutlu");
          c.olay({ tur: "mutlu" });
        } else {
          durumaGec(b, "vuruldu");
          const yeni = fazIcin(b.can);
          if (yeni !== onceki) c.olay({ tur: "faz", faz: yeni });
        }
      }
      break;
    }

    case "vuruldu":
      if (b.durumT >= SURE.vuruldu) durumaGec(b, "toparlan");
      break;

    case "hapsu":
      if (b.durumT >= SURE.hapsu) durumaGec(b, "toparlan");
      break;

    case "toparlan":
      b.x = yumusat(b.x, merkezX(a), 3, dt);
      b.y = yumusat(b.y, ustY(a), 3, dt);
      if (b.durumT >= SURE.toparlan) yeniTur(b, c);
      break;

    case "mutlu":
      // gülümser, yükselir, uçup gider
      b.y -= (b.durumT < 1.2 ? 20 : 70) * dt;
      if (b.durumT >= SURE.mutlu) {
        durumaGec(b, "gitti");
        c.olay({ tur: "gitti" });
      }
      break;

    case "gitti":
      break;
  }
  b.x = b.durum === "gitti" ? b.x : kelepce(a, b.x);
}

function saldiriAdim(b: Bulut, c: BossBaglam, k: number, f: Faz) {
  const { arena: a, dt } = c;
  const merkez = b.x + BULUT_W / 2;
  switch (b.saldiri) {
    case "carpma": {
      // ⚠️ YAĞMUR DEĞİL ÇARPMA (kullanıcı isteği). Uyarı dili sağanakla aynı
      // kaldı — çocuk desenleri zaten öğrenmişti: gölge çocuğu izler, bulut
      // KİLİTLENİP titrer (uyarı), sonra gövdesiyle o alana DALAR.
      const takip = SURE.carpmaTakip / k;
      const kilit = uyariSuresi("carpma", c.hiz, f);
      if (b.evre === 0) {
        // oyuncuyu İZLER, gölgesi yerde belirir
        b.x = kelepce(a, yaklas(b.x, c.oyuncuMerkez - BULUT_W / 2, HIZLAR.takip * k * dt));
        b.y = yumusat(b.y, ustY(a), 4, dt);
        b.golgeX = b.x + BULUT_W / 2;
        b.golgeK = 0.35 * Math.min(1, b.evreT / takip);
        if (b.evreT >= takip) { evreGec(b, 1); c.olay({ tur: "kilit", saldiri: "carpma" }); }
      } else if (b.evre === 1) {
        // KİLİT — artık kıpırdamaz; gölge koyulaşır, bulut titrer (UYARI)
        b.titreme = 1;
        b.golgeK = 0.35 + 0.65 * Math.min(1, b.evreT / kilit);
        if (b.evreT >= kilit) { evreGec(b, 2); b.titreme = 0; c.olay({ tur: "dalis" }); }
      } else if (b.evre === 2) {
        // DALIŞ — yalnız aşağı; kilitlendiği yerden sapmaz
        b.golgeK = 1;
        b.y += HIZLAR.dalis * k * dt;
        if (b.y + BULUT_H >= a.zemin + 10) {
          b.y = a.zemin - BULUT_H + 10;
          b.ezik = 1;
          c.olay({ tur: "carpti", x: b.x + BULUT_W / 2 });
          evreGec(b, 3);
        }
      } else if (b.evre === 3) {
        // yerde ezik oturur (pofuduk "puf"), sonra kalkar
        b.golgeK = Math.max(0, 1 - b.evreT / SURE.carpmaYerde);
        if (b.evreT >= SURE.carpmaYerde) { evreGec(b, 4); b.golgeX = null; b.golgeK = 0; }
      } else if (b.evre === 4) {
        b.y = yumusat(b.y, ustY(a), 5, dt);
        if (b.evreT >= SURE.carpmaKalkis) evreGec(b, 5);
      } else if (b.evreT >= SURE.ara) {
        b.tekrar -= 1;
        if (b.tekrar > 0) evreGec(b, 0);
        else sonrakiSaldiri(b, c);
      }
      break;
    }

    case "simsek": {
      const uyari = uyariSuresi("simsek", c.hiz, f);
      if (b.evre === 0) {
        b.x = yumusat(b.x, merkezX(a), 5, dt);
        b.y = yumusat(b.y, ustY(a) - 10, 5, dt);
        if (b.evreT >= SURE.simsekYuksel) {
          evreGec(b, 1);
          b.simsekCakti = false;
          for (const cx of simsekSutunlari(a, c.oyuncuMerkez, simsekAdedi(f), c.rnd)) {
            c.tehlikeler.push({
              id: c.yeniId(), tur: "simsek",
              x: cx - SIMSEK_W / 2, y: 0, w: SIMSEK_W, h: a.zemin,
              vx: 0, vy: 0, t: 0, uyari, omur: uyari + SURE.simsekCakma,
            });
          }
          c.olay({ tur: "simsek-uyari" });
        }
      } else if (b.evre === 1) {
        b.titreme = b.evreT < uyari ? 0.5 : 0;
        if (!b.simsekCakti && b.evreT >= uyari) { b.simsekCakti = true; c.olay({ tur: "simsek-cakti" }); }
        if (b.evreT >= uyari + SURE.simsekCakma) evreGec(b, 2);
      } else if (b.evreT >= SURE.ara) {
        b.tekrar -= 1;
        if (b.tekrar > 0) evreGec(b, 0);
        else sonrakiSaldiri(b, c);
      }
      break;
    }

    case "top": {
      if (b.evre === 0) {
        // oyuncudan UZAK kenara geçer: toplar arenayı boydan boya kat etsin
        const hedefX = c.oyuncuMerkez < (a.sol + a.sag) / 2 ? a.sag - BULUT_W - 8 : a.sol + 8;
        b.x = kelepce(a, yaklas(b.x, hedefX, 320 * dt));
        b.y = yumusat(b.y, a.zemin - BULUT_H - 70, 4, dt);
        if (b.evreT >= SURE.topHazirlik) { evreGec(b, 1); c.olay({ tur: "kilit", saldiri: "top" }); }
      } else if (b.evre === 1) {
        const sisir = uyariSuresi("top", c.hiz, f);
        b.yanak = Math.min(1, b.evreT / sisir);
        if (b.evreT >= sisir) { evreGec(b, 2); b.topKalan = b.tekrar; b.topSaat = 0; }
      } else if (b.evre === 2) {
        b.yanak = 1;
        b.topSaat -= dt;
        if (b.topSaat <= 0 && b.topKalan > 0) {
          b.topSaat = SURE.topAralik / k;
          b.topKalan -= 1;
          const yon = c.oyuncuMerkez < merkez ? -1 : 1;
          c.tehlikeler.push({
            id: c.yeniId(), tur: "top",
            x: merkez - 13, y: b.y + BULUT_H - 22, w: 26, h: 26,
            vx: yon * HIZLAR.top * k, vy: -120, t: 0, uyari: 0, omur: 9,
          });
          c.olay({ tur: "tukur" });
        }
        if (b.topKalan <= 0) evreGec(b, 3);
      } else {
        b.yanak = Math.max(0, 1 - b.evreT * 3);
        if (b.evreT >= SURE.topBekle) sonrakiSaldiri(b, c);
      }
      break;
    }

    case "ezme": {
      const takip = SURE.ezmeTakip / k;
      const kilit = uyariSuresi("ezme", c.hiz, f);
      if (b.evre === 0) {
        b.x = kelepce(a, yaklas(b.x, c.oyuncuMerkez - BULUT_W / 2, HIZLAR.takip * 1.2 * k * dt));
        b.y = yumusat(b.y, ustY(a), 4, dt);
        b.golgeX = b.x + BULUT_W / 2;
        b.golgeK = 0.3 * Math.min(1, b.evreT / takip);
        if (b.evreT >= takip) { evreGec(b, 1); c.olay({ tur: "kilit", saldiri: "ezme" }); }
      } else if (b.evre === 1) {
        b.titreme = 1;
        b.golgeK = 0.3 + 0.7 * Math.min(1, b.evreT / kilit);
        if (b.evreT >= kilit) { evreGec(b, 2); b.titreme = 0; }
      } else if (b.evre === 2) {
        b.y += HIZLAR.dusus * k * dt;
        if (b.y + BULUT_H >= a.zemin + 10) {
          b.y = a.zemin - BULUT_H + 10;
          c.olay({ tur: "yere-carpti", x: b.x + BULUT_W / 2 });
          // ⚠️ DALGA GÖVDENİN KENARINDAN, UYARIYLA çıkar: ilk sürümde gövdenin
          // hemen dışında ve anında zararlıydı — gölgeden kaçıp bulutun
          // yanında duran çocuk, çarpma karesinde dalganın İÇİNDE doğuyordu
          // (kaçışı olmayan vuruş). Artık `DALGA_UYARI` boyunca yerinde toz
          // olarak kabarır, sonra yuvarlanır; çocuk üstünden atlar.
          for (const yon of [-1, 1]) {
            c.tehlikeler.push({
              id: c.yeniId(), tur: "dalga",
              x: yon < 0 ? b.x : b.x + BULUT_W - 30, y: a.zemin - 16, w: 30, h: 16,
              vx: yon * HIZLAR.dalga * k, vy: 0, t: 0, uyari: DALGA_UYARI, omur: DALGA_UYARI + 5,
            });
          }
          // Yere çöktü → doğrudan YORGUN (açık an buradan başlar)
          durumaGec(b, "yorgun");
          b.soruCikti = false;
        }
      }
      break;
    }
  }
}
