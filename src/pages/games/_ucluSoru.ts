// ÜÇLÜ EŞLEŞTİR — KURDELELİ SORU (veli seçimi "B", 27 Kasım 2026): SAF kurallar.
//
// ⚠️ NEDEN (veli, Kasım 2026): ara soru tahtadaki türlerden soruluyordu; çocuk o kelimeleri her
// eşleşmede duyduğu için soru kısa süreli hafızayı ölçüyordu. Soru artık TAHTA DIŞI kelimelerden
// gelir ve yine TAHTADA, oyunun içinde sorulur (ortada kart penceresi reddedildi: "test olur, oyun
// olmaz"). Dört deneme seçeneğinden veli B'yi seçti; A/C/D ve seçenek şeridi kalktı:
//   • Tahtada hep N kurdeleli şeker; oyuncunun KENDİ eşleşmesiyle patlayan kurdele yükü artırır (≤3).
//   • Kurdeleler BÖLÜM TAKVİMİYLE olgunlaşır (`OLGUN_TAKVIM`, tempoya sorulmaz).
//   • Olgun kurdeleye dokunmak HER ZAMAN soru açar ("kapi"); dokunulmazsa `TETIK_HAMLE` sonra tempoya
//     sorulur ("araya"). Doğru: yüke göre joker. Yanlış: hiçbir şey kaybolmaz.
//
// Bu dosya React'siz ve tuvalsizdir: kurallar ayrı sınansın diye buradadır. Motor (`_ucluMotor.ts`)
// kurdele/yük/olgunluk durumunu taşır, kabuk (`Match3Game.tsx`) takvimi ve tempoyu birleştirir.
import type { ContentItem } from "@/data/types";
import type { Hucre, OzelTur, Rastgele } from "./_ucluMantik";

/** Motorun kipi: "kurdeleYuk" oyunun kendisi; "yok" kurdelesiz motor (eski benzetim testleri). */
export type MotorSoruKipi = "yok" | "kurdeleYuk";

/** Tahtada hep bulunan kurdeleli şeker sayısı (= şık sayısı): Kolay'da 3, öbürlerinde 4. */
export function kurdeleHedefi(zorluk: "kolay" | "orta" | "zor"): number { return zorluk === "kolay" ? 3 : 4; }

/**
 * BÖLÜM TAKVİMİ: kurdeleler bu hamleler TAMAMLANINCA (ilk durgun anda) olgunlaşır. K = uzunluk.
 * 25 hamlelik bölümde son fırsat + `TETIK_HAMLE` finalden önce biter (15 + 8 < 25).
 */
// Veli kararı (27 Kasım 2026): bölümde 3 fırsat. Aralar 9 hamle > kendiliğinden açılma süresi (TETIK_HAMLE 8): dokunmayan
// çocuğun açılmamış kurdelesi bir sonraki fırsatı yutmasın. 4 fırsat (6 hamle arayla) bu süreyle çakışıyordu.
export const OLGUN_TAKVIM: readonly number[] = [3, 12, 21];
/** Dokunulmayan olgun kurdele bu kadar hamle sonra ilk durgun anda tempoya sorulur ("araya"). */
export const TETIK_HAMLE = 8;
/** Şıklar açıldıktan sonra bu süre (sn) içindeki dokunuş cevap sayılmaz (taş sallanır). */
export const ACILIS_BEKLE_SN = 0.35;
export const YUK_TAVAN = 3;
/** Ölçüm: bu süreden kısa yanlış cevap "hızlı yanlış" (tahmin) sayılır. */
export const HIZLI_YANLIS_MS = 900;
/** Ölçüm: cevaptan sonra bu süre içinde oyundan çıkış "soru sonrası çıkış" sayılır. */
export const SONRA_CIKIS_MS = 15000;
/** Cevapsız soru bu süre (ms) sonra kapanır: tahta süresiz kilitli kalmasın (SRS'e yazılmaz, ödül yok, kurdele söner). */
export const SORU_ZAMAN_ASIMI_MS = 20000;
/**
 * Ölçümün uygulama adı (`huni_olaylari.app`). ⚠️ `^[a-z_]{2,30}$` (tablo kısıtı ve `huniOyun` süzgeci):
 * RAKAM YOK — "match3" sessizce atılıyordu, hiçbir olay yazılmıyordu.
 */
export const OLCUM_APP = "uclu_eslestir";

/** Sıradaki olgunlaşmanın vakti geldi mi? `hamle`: tamamlanan hamle, `verilen`: bu bölümde verilmiş fırsat. */
export function olgunlasmaVakti(hamle: number, verilen: number, takvim: readonly number[] = OLGUN_TAKVIM): boolean {
  return verilen < takvim.length && hamle >= takvim[verilen];
}

export type AcilisKaynagi = "kapi" | "araya";
/**
 * Olgun kurdele hangi kaynakla açılır? Dokunuş → "kapi" (çocuğun kendi açtığı kapı: kısılmaz).
 * Dokunulmadan `TETIK_HAMLE` doldu ve bu hamlede henüz sorulmadı → "araya" (tempo karar verir;
 * hamle başına en çok bir kez). Aksi hâlde null (beklenir).
 */
export function acilisKarari(o: { dokunus: boolean; olgunHamle: number; hamle: number; sonArayaHamle: number | null }): AcilisKaynagi | null {
  if (o.dokunus) return "kapi";
  if (o.hamle - o.olgunHamle >= TETIK_HAMLE && o.sonArayaHamle !== o.hamle) return "araya";
  return null;
}

/** Ölçüm: yanlış ve hızlı mı (`HIZLI_YANLIS_MS`)? */
export function hizliYanlis(dogru: boolean, sureMs: number): boolean { return !dogru && sureMs < HIZLI_YANLIS_MS; }

export function yukEkle(yuk: number, n = 1): number { return Math.max(0, Math.min(YUK_TAVAN, yuk + n)); }

/** Doğru cevabın ödülü yüke göre: 0-1 roket (yatay/dikey), 2 kutu, 3 top. */
export function yukOdulu(yuk: number, rnd: Rastgele = Math.random): OzelTur {
  if (yuk >= 3) return "top";
  if (yuk === 2) return "kutu";
  return rnd() < 0.5 ? "roketY" : "roketD";
}

/**
 * KURDELE KORUMA: yeni doğan `yeniTasSayisi` taştan kaçı kurdele almalı? Hedef aşılmaz,
 * eksik yeni taşlarla kapanır (biri patlayınca düşen yenilerden biri kurdele alır).
 */
export function kurdeleEksigi(mevcut: number, hedef: number, yeniTasSayisi: number): number {
  return Math.max(0, Math.min(yeniTasSayisi, hedef - mevcut));
}

const uzaklik = (a: Hucre, b: Hucre) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

/**
 * Birbirinden UZAK `n` hücre (en uzak nokta taraması): her adımda seçilmişlere en yakın uzaklığı
 * en büyük olan aday alınır; eşitlik rastgele bozulur. `sabit` zaten seçilmiş sayılır (dönen
 * listede yoktur). Aday yetmezse bulunabilen kadarını döndürür.
 */
export function uzakHucreler(adaylar: readonly Hucre[], n: number, rnd: Rastgele = Math.random, sabit: readonly Hucre[] = []): Hucre[] {
  const kalan = adaylar.filter((h) => !sabit.some((s) => s[0] === h[0] && s[1] === h[1]));
  const secilen: Hucre[] = [];
  const hepsi: Hucre[] = [...sabit];
  while (secilen.length < n && kalan.length) {
    let enIyi: number[] = [], enUzak = -1;
    kalan.forEach((h, i) => {
      const d = hepsi.length ? Math.min(...hepsi.map((s) => uzaklik(s, h))) : 0;
      if (d > enUzak) { enUzak = d; enIyi = [i]; } else if (d === enUzak) enIyi.push(i);
    });
    const i = enIyi[Math.floor(rnd() * enIyi.length)] ?? 0;
    const [h] = kalan.splice(i, 1);
    secilen.push(h); hepsi.push(h);
  }
  return secilen;
}

/**
 * TAHTA DIŞI HAVUZ: oyun havuzundan tahtadaki türler (kimlik ya da AYNI YÜZ) çıkarılır. Görülmüş
 * öğeler yetiyorsa onlar, yetmiyorsa tahta dışı hepsi; o da `enAz`ı karşılamıyorsa null.
 */
export function tahtaDisiHavuz(
  havuz: readonly ContentItem[], tahta: readonly ContentItem[], goruldu: (it: ContentItem) => boolean, enAz: number,
): ContentItem[] | null {
  const idler = new Set(tahta.map((t) => t.id));
  const yuzler = new Set(tahta.map((t) => t.emoji ?? ""));
  const disari = havuz.filter((it) => !idler.has(it.id) && !yuzler.has(it.emoji ?? ""));
  const gorulen = disari.filter(goruldu);
  if (gorulen.length >= enAz) return gorulen;
  if (disari.length >= enAz) return disari;
  return null;
}

export interface SoruPlani {
  hedef: ContentItem;
  /** Karışık sırada; `secenekler[i]` tahtadaki `i`. şık hücresine konur. */
  secenekler: ContentItem[];
  /** false: tahta dışı havuz yetmedi, tahtadaki türlerden soruldu (bugünkü davranışa düşüş). */
  tahtaDisi: boolean;
}

export interface SoruPlaniGirdisi {
  havuz: readonly ContentItem[];
  tahta: readonly ContentItem[];
  /** Daha önce görülmüş mü (`isItemSeen`): HEDEF yalnız görülmüş tahta dışı öğe olur. */
  goruldu: (it: ContentItem) => boolean;
  /** Motorun seçicisi (`araSoruHedefi`). */
  hedefSec: (pool: ContentItem[]) => ContentItem | undefined;
  /** İstenen şık sayısı (2-4). */
  sikSayisi: (hedef: ContentItem) => number;
  /** Çeldirici seçici (`pickWrongs`): konu / aynı ses kısıtı onundur, plan onu GEVŞETMEZ. */
  yanlisSec: (pool: ContentItem[], hedef: ContentItem, n: number) => ContentItem[];
  karistir: <T>(a: T[]) => T[];
  /** false: tahta dışı kurulamazsa null döner (kabuk eski yolla sorar). Varsayılan true. */
  tahtayaDus?: boolean;
}

/**
 * Hedef + KISITLI seçicinin verdiği çeldiriciler (yalnız `pool` içinden; aynı kimlik ya da aynı yüz
 * iki kez girmez). ⚠️ Eksik şık havuzdan rastgele DOLDURULMAZ: seçicinin konu / aynı ses kısıtı
 * sessizce düşerdi (çocuk başka konudan gelen şıkkı eler ya da aynı sesli şıkta "yanlış" yer).
 * Seçici az verirse şık AZ olur; hiç çeldirici yoksa null.
 */
function secenekleriKur(g: SoruPlaniGirdisi, hedef: ContentItem, pool: readonly ContentItem[], k: number): ContentItem[] | null {
  const secilen: ContentItem[] = [hedef];
  const uygun = (o: ContentItem) => pool.includes(o) && !secilen.some((s) => s.id === o.id || (s.emoji ?? "") === (o.emoji ?? ""));
  for (const o of g.yanlisSec(pool.filter((x) => x !== hedef), hedef, k - 1)) if (secilen.length < k && uygun(o)) secilen.push(o);
  return secilen.length >= 2 ? g.karistir(secilen) : null;
}

/** Saklı plan hâlâ tahta dışı mı (hiçbir şık tahtadaki tür ya da aynı yüz değil)? */
export function planTahtaDisi(plan: SoruPlani, tahta: readonly ContentItem[]): boolean {
  if (!plan.tahtaDisi) return false;
  const idler = new Set(tahta.map((t) => t.id)), yuzler = new Set(tahta.map((t) => t.emoji ?? ""));
  return plan.secenekler.every((o) => !idler.has(o.id) && !yuzler.has(o.emoji ?? ""));
}

/** Kartın konusu: çeldiriciler aynı konudan seçilir (`distractorKey`). */
const konuOf = (it: ContentItem): string => it.distractorKey ?? "";

/**
 * TAHTA DIŞI sorunun şıkları. Çeldiriciler hedefin KONUSUNDAN; önce GÖRÜLMÜŞ olanlar, yetmezse görülmemişler. ⚠️ En az bir
 * görülmüş çeldirici şart: hepsi hiç görülmemişse çocuk harfi bilmeden "tanıdığını" seçerek bulur. Yoksa null.
 */
function disariSecenekler(g: SoruPlaniGirdisi, hedef: ContentItem, disari: readonly ContentItem[], k: number): ContentItem[] | null {
  const obur = disari.filter((x) => x.id !== hedef.id), konudan = obur.filter((x) => konuOf(x) === konuOf(hedef));
  const taban = konudan.length ? konudan : obur, tanidik = taban.filter(g.goruldu), yeni = taban.filter((x) => !g.goruldu(x));
  const secilen: ContentItem[] = [hedef];
  for (const pool of [tanidik, yeni]) {
    if (!pool.length || secilen.length >= k) continue;
    for (const c of g.yanlisSec(pool, hedef, k - secilen.length)) {
      if (secilen.length < k && pool.includes(c) && !secilen.some((s) => s.id === c.id || (s.emoji ?? "") === (c.emoji ?? ""))) secilen.push(c);
    }
    if (secilen.length < 2) return null;
  }
  return secilen.length >= 2 ? g.karistir(secilen) : null;
}

const sikSiniri = (n: number) => Math.min(Math.max(2, n), 4);

/**
 * Bir sorunun planı. HEDEF görülmüş bir TAHTA DIŞI öğedir; çeldiriciler `disariSecenekler`den. Kurulamazsa (tanıdık
 * çeldiricisi olan görülmüş kart yok) `tahtayaDus` açıksa tahtadaki türlerden sorulur (`tahtaDisi:false`), kapalıysa null.
 */
export function soruPlaniKur(g: SoruPlaniGirdisi): SoruPlani | null {
  const disari = tahtaDisiHavuz(g.havuz, g.tahta, () => false, 1) ?? [];
  // Yalnız yanında tanıdık bir çeldirici bulunabilen görülmüş kartlar sorulabilir.
  const gorulen = disari.filter((x) => {
    if (!g.goruldu(x)) return false;
    const obur = disari.filter((y) => y !== x), konudan = obur.filter((y) => konuOf(y) === konuOf(x));
    return (konudan.length ? konudan : obur).some(g.goruldu);
  });
  if (gorulen.length) {
    const hedef = g.hedefSec(gorulen) ?? gorulen[0];
    const s = disariSecenekler(g, hedef, disari, sikSiniri(g.sikSayisi(hedef)));
    if (s) return { hedef, secenekler: s, tahtaDisi: true };
  }
  if (g.tahtayaDus === false || g.tahta.length < 2) return null;
  const tahta = [...g.tahta];
  const hedef = g.hedefSec(tahta) ?? tahta[0];
  const s = secenekleriKur(g, hedef, tahta, Math.min(sikSiniri(g.sikSayisi(hedef)), tahta.length));
  return s ? { hedef, secenekler: s, tahtaDisi: false } : null;
}
