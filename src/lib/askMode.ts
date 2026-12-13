// OYUNLARDA SORU SORMA YÖNTEMİ — deneysel modlar (kullanıcı fikri).
//
// Klasik yöntem TERS YÖNDE ölçüyor: sesi duy → şekli seç. Oysa hedef beceri
// üretimdir: harfi GÖR → adını söyle (Elifbâ kitabının ve Kur'an okumanın
// istediği yön). Yeni modlar soruyu bu yöne çeviriyor: GLİF gösterilir,
// şıklar harfin ADIDIR (yazılı).
//
// ⚠️ ESKİ MOD SİLİNMEDİ. Ayarlar'dan geçiş yapılır, beğenilmezse geri dönülür.
//
// ⚠️ OKUMA ŞARTI: yazılı şıklar çocuğun LATİN harflerini okuyabilmesini
// gerektirir. 5-6 yaşındaki bir çocuk Türkçe okuyamıyorsa bu modlar onun için
// çalışmaz — bu yüzden varsayılan hâlâ "klasik". Deneyip karar vermek için var.
import { useEffect, useState } from "react";
import type { ContentItem } from "@/data/types";
import { ozelYuzCoz } from "@/lib/kartYuzu";

export type AskMode =
  /** Ses çalar → glif şıklarından seç. (Eski/varsayılan) */
  | "klasik"
  /** Glif 1 sn yarı saydam parlar sönür → yazılı ad şıklarından seç. */
  | "flash"
  /** Glif kapının üstünde ASILI durur → yazılı ad şıklarından seç. */
  | "ustte"
  /**
   * Glif asılı durur → şıklar 🔊 DÜĞMESİ. Çocuk dinler, eşleşeni seçer.
   *
   * ⚠️ OKUMA GEREKTİRMEYEN tek "gör → cevapla" yöntemi. Şimşek ve Tabela
   * doğru yönde ölçüyor ama şıkları LATİN harfle yazıyor; 5-6 yaşındaki
   * çocuk okuyamadığı için o modlar ona kapalıydı. Burada hem yön doğru
   * (gör → sesini bul) hem okuma gerekmiyor.
   */
  | "sesli"
  /**
   * Harfin BAŞKA BİR YAZILIŞ HÂLİ asılı durur → glif şıklarından harfi seç.
   *
   * ⚠️ BUNU SES SORAMAZ. Bir harfin başta/ortada/sonda hâlleri AYNI mp3'ü
   * çalıyor (`sameSound` bu yüzden onları aynı soruya koymuyor), yani
   * 2. konudaki 84 şekil oyunlarda hiç ölçülemiyordu. Soru GÖRSEL olunca
   * ölçülebiliyor: "ـبـ hangi harfin ortadaki hâli?"
   */
  | "sekil";

// ⚠️ "ogret" (Öğret) MODU KALDIRILDI — kullanıcı kararı. Yeniden eklenecekse
// bilinmesi gereken tuzak: tanıtım cevabı sorudan hemen önce ekrana yazar,
// bu yüzden srs.ts'teki HIZLI GEÇİŞ (ilk doğru → doğrudan L3, "zaten
// biliyormuş") o cevapta KAPATILMALIDIR — yoksa kopyalanan cevap gerçek
// bilgi sayılıp sahte ustalık üretir. Aynı gerekçeyle ilk karşılaşmada
// ipucu halkası da yanmıyor (gameProgress.showHintFor).

const KEY = "elifba-ask-mode-v1";
export const ASK_MODE_EVENT = "elifba-ask-mode-updated";

export const ASK_MODES: Array<{ id: AskMode; ad: string; aciklama: string }> = [
  { id: "klasik", ad: "Klasik", aciklama: "Sesi duy → harfi seç (mevcut)" },
  { id: "flash", ad: "Şimşek", aciklama: "Harf 1 sn parlar → adını seç" },
  { id: "ustte", ad: "Tabela", aciklama: "Harf ekranda asılı → adını seç" },
  { id: "sesli", ad: "Ses Şıkları", aciklama: "Harfi gör → sesini bul (okuma gerekmez)" },
  { id: "sekil", ad: "Şekil Eşleme", aciklama: "Ortadaki hâlini gör → harfi seç" },
];

const GECERLI = new Set<string>(ASK_MODES.map((m) => m.id));

/** Şimşek modunda şık sayısı. */
export const FLASH_SIK = 2;
/** Tabela modunda şık sayısı (glif ekranda durduğu için okumaya vakit var). */
export const USTTE_SIK = 3;
/**
 * Ses Şıkları modunda şık sayısı.
 *
 * ⚠️ 3'ten fazla olamaz: her şıkkı DİNLEMEK gerekiyor, 4 şık ~6 saniye
 * dinleme demek — çocuk ilk şıkkı unutuyor (işitsel kısa süreli bellek).
 */
export const SESLI_SIK = 3;
/**
 * ŞİMŞEK SÜRESİ — ayarlanabilir (kullanıcı isteği: "çok kısa, anlık olsun").
 *
 * ⚠️ LİTERATÜR ÖZETİ — iki ayrı darboğaz var, karıştırılmamalı:
 *
 *  1) KODLAMA (harfi tanımak). Darboğaz DEĞİL. Sperling: 50 ms'lik bir
 *     gösterim 9-12 harfi erişilebilir kılıyor; ikonik bellek 250-500 ms
 *     tutuyor. Tek bir glif için yetişkinde ~50 ms yeter. Çocuk 2-3 kat
 *     yavaş (Kail) → ~150 ms. Yani 300 ms KODLAMA için fazlasıyla yeterli.
 *     (Bloch yasası: kritik sürenin altında süre × karşıtlık çarpımı
 *     belirleyici olur — bu yüzden plaka opak ve yüksek karşıtlıklı.)
 *
 *  2) DİKKAT/BAKIŞ. ASIL darboğaz. Bakışı başka yere çevirmek 8 yaşında
 *     ~411 ms sürüyor (yetişkin 270 ms), 6 yaşında daha uzun. Üstelik
 *     6 yaşındaki çocuk TEK ODAKLI dikkat kullanıyor (8 yaş ve yetişkin
 *     çok odaklı) — yani direksiyondayken başka bir yeri aynı anda
 *     izleyemiyor.
 *
 * SONUÇ: 300 ms yalnız glif ÇOCUĞUN ZATEN BAKTIĞI YERDE belirirse çalışır.
 * Kenarda belirirse çocuğun gözü daha oraya varmadan söner. Bu yüzden
 * plaka artık oyun görüntüsünün ORTASINDA ve öncesinde bakışı oraya çeken
 * kısa bir işaret (`FLASH_CUE_MS`) yanıyor.
 */
export const FLASH_PRESETS = [
  { ms: 300, ad: "Çok kısa", not: "0.3 sn — oyunu hiç kapatmaz" },
  { ms: 500, ad: "Kısa", not: "0.5 sn — çocuklar için önerilen" },
  { ms: 800, ad: "Orta", not: "0.8 sn — yeni başlayan" },
  { ms: 1300, ad: "Uzun", not: "1.3 sn — ilk deneme" },
] as const;

/** Glif belirmeden önce bakışı yerine çeken işaretin süresi (ms). */
export const FLASH_CUE_MS = 320;

const FLASH_KEY = "elifba-flash-ms-v1";

export function getFlashMs(): number {
  if (typeof window === "undefined") return 500;
  try {
    const v = Number(localStorage.getItem(FLASH_KEY));
    return FLASH_PRESETS.some((p) => p.ms === v) ? v : 500;
  } catch { return 500; }
}

export function setFlashMs(ms: number) {
  try { localStorage.setItem(FLASH_KEY, String(ms)); } catch { /* ignore */ }
  try { window.dispatchEvent(new Event(ASK_MODE_EVENT)); } catch { /* ignore */ }
}

export function useFlashMs(): [number, (ms: number) => void] {
  const [m, setM] = useState<number>(() => getFlashMs());
  useEffect(() => {
    const h = () => setM(getFlashMs());
    window.addEventListener(ASK_MODE_EVENT, h);
    return () => window.removeEventListener(ASK_MODE_EVENT, h);
  }, []);
  return [m, (v: number) => { setFlashMs(v); setM(v); }];
}

/**
 * KÖR CEVAP AYIRICI — "göremedim" ile "bilmiyorum" aynı şey değil.
 *
 * ⚠️ Şimşek modunda glif çok kısa parlıyor. Çocuk o anda başka yere
 * bakıyorsa harfi HİÇ görmeden bir şıkka basabiliyor. Bu cevabı SRS'e
 * "bilmiyor" diye yazmak ölçtüğümüz şeyi bozar: harfi −2 seviye düşürür,
 * oysa olan şey bir DİKKAT kazasıdır, bilgi eksikliği değil.
 *
 * Kural muhafazakâr: yalnız ELDE POZİTİF KANIT varken cevap düşürülür —
 * glif henüz belirmemişken ya da belirmesinin üstünden `MIN_ALGI_MS`
 * geçmeden cevap geldiyse. Çocuk yetişkinden 2-3 kat yavaş; tek bir glifi
 * kodlaması ~150 ms sürüyor, üstüne motor tepki biniyor. Bu süreden önce
 * gelen bir dokunuş harfe BAKILARAK verilmiş olamaz.
 *
 * Glif hiç işaretlenmemişse (klasik/tabela modu, 3B kapı oyunları) kural
 * ASLA devreye girmez — bilgi yoksa cevap düşürülmez.
 */
const MIN_ALGI_MS = 150;

let _sonGlif: { id: string; cueAt: number; glifAt: number | null } | null = null;

/** Bakış işareti yandı — glif henüz YOK. */
export function markGlifBekleniyor(id: string) {
  _sonGlif = { id, cueAt: Date.now(), glifAt: null };
}

/** Glif ekrana geldi. */
export function markGlifGosterildi(id: string) {
  if (_sonGlif?.id === id) _sonGlif.glifAt = Date.now();
  else _sonGlif = { id, cueAt: Date.now(), glifAt: Date.now() };
}

/** Şimşek oturumu kapandı (oyundan çıkıldı) — kalıntı bilgi taşınmasın. */
export function clearGlifIzi() { _sonGlif = null; }

/** Bu cevap harfe BAKILMADAN mı verildi? */
export function korCevapMi(id: string): boolean {
  if (!_sonGlif || _sonGlif.id !== id) return false;   // kanıt yok → düşürme
  if (_sonGlif.glifAt === null) return true;           // glif daha belirmedi
  return Date.now() - _sonGlif.glifAt < MIN_ALGI_MS;
}

/** Şıklar YAZILI ad mı gösterecek (glif yerine)? */
export function yaziliSik(m: AskMode): boolean {
  return m === "flash" || m === "ustte";
}

/** Bu modda kaç şık olmalı? `klasikVarsayilan` oyunun kendi sayısıdır. */
export function sikSayisi(m: AskMode, klasikVarsayilan: number): number {
  if (m === "flash") return FLASH_SIK;
  if (m === "ustte") return USTTE_SIK;
  if (m === "sesli") return SESLI_SIK;
  return klasikVarsayilan;
}

/** Soru ekranda ASILI bir glif mi? (ses çalınmaz, glif durur) */
export function asiliGlif(m: AskMode): boolean {
  return m === "ustte" || m === "sesli" || m === "sekil";
}

/** Şıklar 🔊 düğmesi mi? (okuma gerektirmeyen mod) */
export function sesliSik(m: AskMode): boolean {
  return m === "sesli";
}

export function getAskMode(): AskMode {
  if (typeof window === "undefined") return "klasik";
  try {
    const v = localStorage.getItem(KEY);
    return v && GECERLI.has(v) ? (v as AskMode) : "klasik";
  } catch { return "klasik"; }
}

export function setAskMode(m: AskMode) {
  try { localStorage.setItem(KEY, m); } catch { /* ignore */ }
  try { window.dispatchEvent(new Event(ASK_MODE_EVENT)); } catch { /* ignore */ }
}

export function useAskMode(): [AskMode, (m: AskMode) => void] {
  const [m, setM] = useState<AskMode>(() => getAskMode());
  useEffect(() => {
    const h = () => setM(getAskMode());
    window.addEventListener(ASK_MODE_EVENT, h);
    window.addEventListener("storage", h);
    return () => {
      window.removeEventListener(ASK_MODE_EVENT, h);
      window.removeEventListener("storage", h);
    };
  }, []);
  return [m, (v: AskMode) => { setAskMode(v); setM(v); }];
}

/** Şıkta yazacak ad. Yoksa null → o öğe yeni modda sorulamaz. */
export function okunurAd(it: ContentItem): string | null {
  const s = (it.translit || "").trim();
  return s.length > 0 ? s : null;
}

/**
 * AYNI YAZILI ADI TAŞIYAN İKİ ÖĞE BİR ARADA GÖSTERİLEMEZ.
 *
 * ⚠️ `sameSound`un yazılı moddaki karşılığı. Havuzda 443 addan 113'ü
 * ÇAKIŞIYOR: ثَ ile سَ ikisi de "se", ذِ ile زِ ikisi de "zi" okunur.
 * Şıklar yazılı adken ikisi birden ekrana gelirse sorunun İKİ doğru cevabı
 * olur; çocuk doğru okuyup yanlış olana dokunur ve yanlış sayılır.
 * `pickNameWrongs` bunu zaten eliyor, ama tahtayı kendi kuran oyunlar
 * (Uçan Kuş, Kutu Boşalt) bu kontrolü ayrıca yapmalı.
 */
export function sameName(a: ContentItem, b: ContentItem): boolean {
  const x = okunurAd(a), y = okunurAd(b);
  return !!x && !!y && x.toLocaleLowerCase("tr") === y.toLocaleLowerCase("tr");
}

/** Levenshtein — ad benzerliği için. */
function mesafe(a: string, b: string): number {
  const x = a.toLocaleLowerCase("tr"), y = b.toLocaleLowerCase("tr");
  const dp = Array.from({ length: x.length + 1 }, (_, i) =>
    Array.from({ length: y.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= x.length; i++) {
    for (let j = 1; j <= y.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[x.length][y.length];
}

/**
 * YAZILI ŞIK ÇELDİRİCİLERİ — adı hedefe EN BENZEYEN öğelerden seçilir.
 *
 * ⚠️ Kullanıcının yakaladığı açık: şıklar "Be" ve "Zanahoria" gibi çok farklıysa
 * çocuk kelimeyi OKUMADAN, ilk harfe bakıp seçer — kısayol öğrenir, harfi
 * öğrenmez. Çözüm, adı hedefe benzeyen çeldirici koymak: "Sin" ↔ "Şin",
 * "Sad" ↔ "Dad", "Ta" ↔ "Te", "Za" ↔ "Ze", "Kef" ↔ "Gaf". O zaman çocuk
 * kelimenin TAMAMINI okumak zorunda kalır.
 *
 * ⚠️ UYDURMA AD KULLANILMAZ. Kullanıcının örneğinde ("bear" için sahte "beal")
 * mantık aynı, ama harf adlarında sahte bir ad göstermek çocuğa YANLIŞ AD
 * öğretme riski taşır. Gerçek harf adları arasında zaten yeterince benzer
 * çiftler var — uydurmaya gerek yok.
 *
 * ⚠️ KADEMELİ ZORLUK (`zorluk` 0..1) — kullanıcının "bear/giraffe → bear/beal"
 * fikri. Harfi yeni gören çocuğa en benzer adı vermek onu boğar; zaten
 * bileni UZAK adla sınamak da hiçbir şey ölçmez. `zorluk` sıralamada hangi
 * pencereden seçileceğini belirler: 0 = en UZAK adlar (yeni harf),
 * 1 = en YAKIN adlar (öğrenilmiş harf). Böylece aynı harf tekrar geldikçe
 * ayrım kendiliğinden incelir.
 */
export function pickNameWrongs(
  pool: ContentItem[],
  target: ContentItem,
  n: number,
  opts?: { zorluk?: number },
): ContentItem[] {
  const hedefAd = okunurAd(target);
  if (!hedefAd) return [];
  // ⚠️ ŞIKLAR AYNI KONUDAN GELİR (`distractorKey`, bkz. subjects.ts) — yazılı
  // şıkta da. Bu süzgeç yoktu: 🐕 sorusunun şıkları "Küçük · Köpek · Büyük"
  // çıkıyordu (ölçüldü, Tabela). Köpek hem büyük hem küçük olabileceği için
  // sorunun savunulabilir İKİ cevabı vardı; 🐭 (küçük) sorusunda da şıklar
  // hayvan adıydı, çocuk hiçbiri "fare" olmadığı için eleyerek buluyordu.
  // Kural `pickDistractors` ile aynı: aday azsa ŞIK AZ olur, konu dışına
  // yalnız hiç aday yoksa taşılır.
  const ayniKonu = target.distractorKey
    ? pool.filter((i) => i.distractorKey === target.distractorKey && i.id !== target.id && !!okunurAd(i))
    : [];
  const kaynak = target.distractorKey && ayniKonu.length > 0 ? ayniKonu : pool;
  const adaylar = kaynak
    .filter((i) => i.id !== target.id)
    .map((i) => ({ it: i, ad: okunurAd(i) }))
    .filter((x): x is { it: ContentItem; ad: string } => !!x.ad && x.ad !== hedefAd);
  // Aynı adı taşıyan başka öğe olmasın (Fe'nin başta/ortada hâlleri gibi) —
  // yoksa sorunun iki doğru cevabı olur.
  const gorulen = new Set<string>([hedefAd]);
  const benzersiz = adaylar.filter((x) => {
    if (gorulen.has(x.ad)) return false;
    gorulen.add(x.ad);
    return true;
  });
  // ⚠️ Mesafe aday başına BİR KEZ hesaplanır. Önce karşılaştırıcının içindeydi: 28 adlık havuzda ~130 karşılaştırma × 2
  // mesafe × 2 `toLocaleLowerCase("tr")` (ICU, ~3 µs) → çağrı başına 2.2 ms; "kademeli çeldirici" testi (2240 çağrı) 7 sn
  // sürüp 5 sn sınırına düşüyordu. Sıralama kararlı, sonuç aynı.
  const uzaklik = new Map(benzersiz.map((x) => [x, mesafe(x.ad, hedefAd)]));
  benzersiz.sort((a, b) => uzaklik.get(a)! - uzaklik.get(b)!);
  // Pencere: zorluk 1 → başa (en benzer), 0 → sona (en farklı) kayar.
  const z = Math.min(1, Math.max(0, opts?.zorluk ?? 1));
  const pencere = Math.max(n, 6);
  const enGeri = Math.max(0, benzersiz.length - pencere);
  const bas = Math.round((1 - z) * enGeri);
  // Pencere içinden rastgele n tane — hep aynı çift çıkmasın.
  const havuz = benzersiz.slice(bas, bas + pencere);
  for (let i = havuz.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [havuz[i], havuz[j]] = [havuz[j], havuz[i]];
  }
  return havuz.slice(0, n).map((x) => x.it);
}

/**
 * SRS seviyesinden çeldirici zorluğu. Yeni harfte uzak ad (çocuk önce
 * "hangisi olabilir"i öğrensin), öğrenilmiş harfte en yakın ad (artık
 * gerçekten ayırt etsin).
 */
export function adZorlugu(level: number): number {
  if (level <= 2) return 0.15;
  if (level === 3) return 0.55;
  return 1;
}
