// ☁️ BULUT YEDEĞİ — Elif Ba (21 Aralık 2026).
//
// Endless Mum'daki `src/lib/bulutIlerleme.ts`in Elif Ba kopyası. Protokol Endless Mum deposunda
// `docs/ortak-ilerleme.md`; Elif Ba'nın farkları `docs/claude/hesap-ve-yedek.md`.
// Kullanıcı (21 Aralık 2026): *"Bir hesap 2 oyunda da kullanılabilsin."* · *"Elifba oyununda Endless
// Mom'daki elbiseler giyilmesin."* → HESAP ORTAK, VERİ AYRI.
//
// ORTAK SÖZLEŞME (plan-2026-12-21-kayit-ve-hesap.md; adlar değişmez):
//  · Öğrenme kartları `srs_entries` tablosuna `ns = 'eb-quiz' | 'eb-games'` ile yazılır (yerelde
//    `quiz`/`games`; eşleme burada). Okurken YALNIZ bu iki ns istenir — Endless Mum'un `quiz`/`games`
//    satırları hiç inmez (aynı konu kimliği olsa bile karışmaz).
//  · Tempo, yerleşim ve oyun kayıtları `uygulama_durumu` tablosuna `app = 'elifba'` ile yazılır;
//    okurken YALNIZ `app = 'elifba'` satırları istenir (sunucu süzgeci + istemci süzgeci).
//  · Endless Mum'un eski tabloları (letter_stats, profiles, subscriptions…) bu uygulamadan HİÇ
//    okunmaz ve yazılmaz (bekçi `bulutEskiTablo.test.tsx`: Ayarlar, yedek kartı ve hesap sorusu
//    girişliyken çizilir, sahte istemciye giden bütün tablo/RPC adları sayılır).
//
// İLKELER (Endless Mum'la aynı):
//  · LOCAL-FIRST: cevap önce cihaza yazılır; bulut YEDEKTİR. Hesapsız oynamak aynen serbest.
//    İnternet yoksa her şey cihazda sürer, bağlantı gelince değişenler gider.
//  · YALNIZ GİRİŞ YAPMIŞ VELİDE çalışır. HOCA MODU ÖĞRENCİSİ AKTİFKEN EŞİTLENMEZ.
//  · ÖĞRENME İLERLEMESİ: her kart tek satır; `total` büyük olan, eşitse `lastSeen` geç olan kazanır
//    (`kazanan` — Endless Mum'dakiyle ve SQL `srs_birlestir`le BİREBİR aynı; değiştirme).
//  · Her uygulama+cihaz yalnız KENDİ tempo kaydını yazar, okuyan toplar. ÇIKIŞ YEREL VERİYİ SİLMEZ.
//
// ELİF BA'YA ÖZGÜ EKLER (Endless Mum planındaki EM-1 maddelerinin istemci parçaları):
//  · Çekmede SAYFALAMA (Supabase sorgu başına en çok 1000 satır döndürür).
//  · 256 KB sınırını aşan kayıt kalıcı hata sayılır, aynı içerik yeniden denenmez.
//  · Konu sıfırlama buluttan geri gelmesin diye önce buluttaki satırlar silinir (`bulutKonuyuSil`).
//  · Paylaşılan cihaz: yerel verinin SAHİBİ (hangi hesabın verisi olduğu) ve "bulutta tam mı" özeti
//    burada tutulur; karar `yerelSahip.ts`te.
import { getActiveStudentScope, type LetterSrsEntry, type Namespace, type SrsState } from "@/data/srs";
import { tempoDigerleriniAyarla, tempoYerel } from "@/lib/soruTemposu";
import { KAYIT_TANIMLARI, kayitOyunuAcik, kayitOyunuAcikMi, kayitUygula, zarfla } from "@/lib/bulutKayit";

// ---- Supabase istemcisi (geç yüklenir; testler sahtesini verir) ------------------------------
type Hata = { message: string } | null;
export interface Sorgu<T> extends PromiseLike<{ data: T | null; error: Hata }> {
  eq(k: string, v: string): Sorgu<T>;
  gt(k: string, v: string): Sorgu<T>;
  in(k: string, v: readonly string[]): Sorgu<T>;
  order(k: string, o?: { ascending?: boolean }): Sorgu<T>;
  range(bas: number, son: number): Sorgu<T>;
}
export interface BulutIstemci {
  rpc(fn: string, args: Record<string, unknown>): PromiseLike<{ data?: unknown; error: Hata }>;
  from(t: string): {
    select(c: string): Sorgu<unknown[]>;
    upsert(v: Record<string, unknown>, o?: { onConflict?: string }): PromiseLike<{ error: Hata }>;
    delete(): Sorgu<unknown>;
  };
  functions?: { invoke(ad: string, o?: Record<string, unknown>): PromiseLike<{ data?: unknown; error: unknown }> };
  /** `_removeSession`: auth-js'in iç işlevi; internet yokken çıkış için (`lib/cikis.ts`). */
  auth?: { signOut(o?: { scope?: "local" | "global" | "others" }): PromiseLike<unknown>; _removeSession?: () => Promise<void> };
  /** Yalnız Survival dünyalarını silmek için (`hesapSilme.ts` → `survivalDunyalariniSil`). */
  storage?: {
    from(kova: string): {
      list(yol: string, o: { limit: number; offset: number }): PromiseLike<{ data: { name: string; id?: string | null }[] | null; error: Hata }>;
      remove(yollar: string[]): PromiseLike<{ data: unknown; error: Hata }>;
    };
  };
}
let _istemci: () => Promise<BulutIstemci> = () =>
  import("@/integrations/supabase/client").then((m) => m.supabase as unknown as BulutIstemci);
/** Testler için: sahte istemci ver. */
export function __bulutIstemci(f: () => Promise<BulutIstemci>) { _istemci = f; }
/** Hesap silme gibi bu modülün dışındaki hesap işleri AYNI istemciyi kullanır (testte sahtesi). */
export function bulutIstemcisi(): Promise<BulutIstemci> { return _istemci(); }

// ---- Ayarlar ---------------------------------------------------------------------------------
const NS: Namespace[] = ["quiz", "games"];
/** Bu uygulamanın kimliği (satırların `app` sütunu). SABİT — ortak veritabanında 'endlessmum'a düşmemeli. */
export const APP = "elifba";
export function bulutUygulamaAdi(): string { return APP; }
/** Bulutta Elif Ba'nın ad alanları. Endless Mum `quiz`/`games` kullanır; ikisi ASLA karışmaz. */
export const BULUT_NS = ["eb-quiz", "eb-games"] as const;
export type BulutNs = typeof BULUT_NS[number];
export const bulutNs = (ns: Namespace): BulutNs => (ns === "quiz" ? "eb-quiz" : "eb-games");
const yerelNs = (b: string): Namespace | null => (b === "eb-quiz" ? "quiz" : b === "eb-games" ? "games" : null);
/** Kartlar değişince itmeden önce bekleme (toplu gönderim). */
export const SRS_BEKLE_MS = 1500;
/** RPC başına en çok satır. */
export const PARCA = 250;
/** Çekmede sayfa boyu: Supabase (PostgREST) sorgu başına en çok 1000 satır döndürür. */
export const SAYFA = 1000;
/** Tempo kaydı görünürken en çok bu sıklıkla itilir (değiştiyse); arka plana düşerken hemen. */
export const TEMPO_IT_MS = 120_000;
/** Uygulamaya dönünce en erken bu kadar arayla buluttan çekilir. */
export const CEK_ARA_MS = 30_000;
/** Görünürken periyodik çekme. */
export const PERIYOT_MS = 5 * 60_000;
export const BULUT_OLAY = "elifba-bulut-durum";

const SRS_TABLO = "srs_entries";
const SRS_RPC = "srs_birlestir";
const DURUM_TABLO = "uygulama_durumu";

// ---- Durum (Ayarlar → Hesap kartı gösterir) --------------------------------------------------
export interface BulutDurum {
  uid: string | null;
  sonEsitleme: number | null;
  bekleyen: number;
  hata: string | null;
  mesgul: boolean;
  /** Buluttan bu cihaza en son gelen kart sayısı. */
  sonGelen: number;
  /** Tempo kararına katılan öteki cihaz sayısı. */
  digerKaynak: number;
  /** Tempo/yerleşim/oyun kaydı satırı hatası AYRI tutulur (kartlar yine eşitlenebilir). */
  tempoHata: string | null;
  /** Hesaba sığmayan (256 KB'tan büyük) oyun kaydı türleri: yalnız cihazda kalır. */
  buyukKayit: string[];
}
const durum: BulutDurum = { uid: null, sonEsitleme: null, bekleyen: 0, hata: null, mesgul: false, sonGelen: 0, digerKaynak: 0, tempoHata: null, buyukKayit: [] };
export function bulutDurumu(): Readonly<BulutDurum> { return durum; }
/** Durum değişince haber ver (Hesap kartı). Sökme işlevi döner. */
export function bulutDinle(f: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(BULUT_OLAY, f);
  return () => window.removeEventListener(BULUT_OLAY, f);
}
function yay() { try { window.dispatchEvent(new Event(BULUT_OLAY)); } catch { /* SSR */ } }

function tabloYok(mesaj: string | null | undefined): boolean {
  return !!mesaj && /could not find the table|relation .* does not exist|PGRST205|42P01/i.test(mesaj);
}
/** 256 KB sınırı (`uygulama_durumu_boyut` denetimi): kendiliğinden DÜZELMEZ, yeniden denemek boşuna. */
export function boyutHatasi(mesaj: string | null | undefined): boolean {
  return !!mesaj && /uygulama_durumu_boyut|value too long|payload too large|413/i.test(mesaj);
}
/**
 * Hesap kartı için: tempo/yerleşim satırı neden yazılamadı?
 *  "kurulum" — sunucuda tablo/sütun/izin eksik (kendiliğinden düzelmez).
 *  "gecici"  — bağlantı vb. (sonraki denemede düzelir).
 */
export function tempoHataTuru(mesaj: string | null | undefined): "kurulum" | "gecici" | null {
  if (!mesaj) return null;
  if (tabloYok(mesaj)) return "kurulum";
  return /schema cache|does not exist|permission denied|row-level security|PGRST20[0-9]|42501|42703/i.test(mesaj)
    ? "kurulum" : "gecici";
}

const ogrenciAktif = () => !!getActiveStudentScope();
/** Ana kapsamın (misafir/veli) anahtarı — srs.ts `KEY()`in öğrencisiz hâliyle AYNI. */
const KEY = (ns: Namespace) => `elifba-srs-${ns}-guest-v1`;

function oku(ns: Namespace): SrsState {
  try { return JSON.parse(localStorage.getItem(KEY(ns)) || "{}") as SrsState; } catch { return {}; }
}
function yaz(ns: Namespace, s: SrsState) {
  localStorage.setItem(KEY(ns), JSON.stringify(s));
  try { window.dispatchEvent(new Event(`elifba-srs-${ns}-updated`)); } catch { /* */ }
  try { window.dispatchEvent(new Event("elifba-progress-updated")); } catch { /* */ }
}

// ---- Cihaz numarası (tempo satırı için) ------------------------------------------------------
const CIHAZ = "elifba-bulut-cihaz-v1";
let _cihaz: string | null = null;
export function cihazKimligi(): string {
  if (_cihaz) return _cihaz;
  try { _cihaz = localStorage.getItem(CIHAZ); } catch { /* */ }
  if (!_cihaz) {
    const rnd = typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
      : Math.random().toString(36).slice(2, 18);
    _cihaz = rnd;
    try { localStorage.setItem(CIHAZ, rnd); } catch { /* */ }
  }
  return _cihaz;
}

// Bir eşitleme turunda (esitle) veri kaybettiren bir adım başarısız oldu mu? Tamlık özeti buna bakar.
let turHatasi = false;

// ---- 1) ÖĞRENME İLERLEMESİ -------------------------------------------------------------------

/**
 * Birleştirme kuralı — Endless Mum'daki `kazanan` ve SQL `srs_birlestir` ile BİREBİR aynı
 * (bekçi `bulutEb.test.ts` Endless Mum'un kopyasıyla karşılaştırır). DEĞİŞTİRME.
 */
export function kazanan(yerel: LetterSrsEntry | undefined, bulut: LetterSrsEntry | undefined): "yerel" | "bulut" | "ayni" {
  if (!bulut) return "yerel";
  if (!yerel) return "bulut";
  const ty = yerel.total ?? 0, tb = bulut.total ?? 0;
  if (tb > ty) return "bulut";
  if (tb < ty) return "yerel";
  const ly = yerel.lastSeen ?? 0, lb = bulut.lastSeen ?? 0;
  if (lb > ly) return "bulut";
  if (lb < ly) return "yerel";
  return JSON.stringify(yerel) === JSON.stringify(bulut) ? "ayni" : "yerel";
}

type Satir = { ns: Namespace; topic_id: string; item_id: string; entry: LetterSrsEntry; updated_at?: string };
type BulutSatir = { ns: BulutNs; topic_id: string; item_id: string; entry: LetterSrsEntry; updated_at?: string };

/** Bulut satırı makul mu VE Elif Ba'nın mı? (Endless Mum'un `quiz`/`games` satırı geçersizdir.) */
export function satirGecerli(r: unknown): r is BulutSatir {
  if (!r || typeof r !== "object") return false;
  const x = r as Partial<BulutSatir>;
  if (x.ns !== "eb-quiz" && x.ns !== "eb-games") return false;
  if (typeof x.topic_id !== "string" || typeof x.item_id !== "string" || !x.topic_id || !x.item_id) return false;
  const e = x.entry as Partial<LetterSrsEntry> | undefined;
  if (!e || typeof e !== "object") return false;
  return typeof e.level === "number" && e.level >= 1 && e.level <= 5
    && typeof e.total === "number" && Number.isFinite(e.total)
    && typeof e.lastSeen === "number" && Number.isFinite(e.lastSeen);
}

const goruntu = new Map<string, string>();
const anahtar = (ns: Namespace, t: string, i: string) => `${ns}\u0000${t}\u0000${i}`;
/** Artımlı çekme imleci: görülen en geç `updated_at` (SUNUCU saati). */
let imlec: string | null = null;

function degisenler(): Satir[] {
  const out: Satir[] = [];
  for (const ns of NS) {
    const s = oku(ns);
    for (const t of Object.keys(s)) for (const i of Object.keys(s[t] ?? {})) {
      const e = s[t][i];
      if (goruntu.get(anahtar(ns, t, i)) === JSON.stringify(e)) continue;
      out.push({ ns, topic_id: t, item_id: i, entry: e });
    }
  }
  return out;
}
function goruntuyeAl(satirlar: readonly Satir[]) {
  for (const r of satirlar) goruntu.set(anahtar(r.ns, r.topic_id, r.item_id), JSON.stringify(r.entry));
}

/**
 * Süren silme SAYISI (tek işaret değil): iki silme üst üste binerse kısa olanın bitişi uzun olanın
 * penceresini açmasın (denetim 2, 21 Aralık 2026).
 */
let silmeSayisi = 0;
const siliniyor = () => silmeSayisi > 0;
/** Bir silme sürüyor mu? Sürerken çıkış kapalıdır (`AccountCard`; Endless Mum `47d04afe`). */
export function silmeSuruyor(): boolean { return siliniyor(); }
/**
 * Silme NESLİ: her silme başında ve sonunda artar. Çekme, ağ beklemesinden SONRA nesle yeniden bakar;
 * değiştiyse gelen veriyi yazmaz (silmeden önce okunmuş eski kartlar silinen yerele geri yazılmasın —
 * denetim, 21 Aralık 2026).
 */
let nesil = 0;

// ---- Yoldaki YAZMALAR ve silme (denetim 2, 1. madde; Endless Mum `ae8585ea` ile aynı çözüm) ----------
// Ekran "silindi" dediyse silmeden önce yola çıkmış hiçbir yazma veriyi geri getiremez. Kural:
//  1) Her yazma (kart RPC'si, durum satırı) `yazmaGonder`den geçer: silme sürerken ya da işin başladığı
//     nesil eskidiyse HİÇ gönderilmez. Gönderilen istek kendi doğal süresiyle sürer (yavaş ağda büyük kayıt
//     da yedeklenebilsin); saat yalnız bir silme onu beklemeye başlayınca işler (Endless Mum `47d04afe`).
//  2) Silme, yoldaki yazmaların HEPSİ sonuçlanana kadar bekler; beklemeye başladığı andan `YAZMA_SURE_MS`
//     sonra hâlâ yolda olanları keser (abortSignal + "belirsiz" sonuç), yani silme SONLU sürede ilerler.
//     Sunucuya varan yazma silmeden ÖNCE varmış olur, silme onu da siler. (Çekmeleri beklemek gerekmez:
//     nesil korur.)
//  3) Silme beklerken sonucu BELİRSİZ biten yazma olduysa (hata ya da kesilme: istek sunucuya varmış ve
//     geç işlenmiş olabilir) silme `TEKRAR_SIL_MS` sonra BİR KEZ DAHA koşar. Süre, Supabase'in sorgu
//     sınırından (statement_timeout, 8 sn) uzundur. Hesabın tamamı silinince gerekmez (hesap yok).
//  4) "Kendi satırını oku" işareti silme bitmeden (sayaç sıfıra inmeden) kurulmaz.
/** Yazma isteği: supabase-js'te `.abortSignal()` taşır (süre sınırı için); test sahtelerinde olmayabilir. */
export type Kesilebilir<T> = PromiseLike<T> & { abortSignal?(s: AbortSignal): PromiseLike<T> };
/** Silmenin yoldaki yazmayı bekleme sınırı: aşan istek kesilir, sonucu belirsiz sayılır. */
export const YAZMA_SURE_MS = 20_000;
/** Belirsiz yazma olduysa doğrulama silmesinden önceki bekleme (statement_timeout 8 sn'den uzun). */
export const TEKRAR_SIL_MS = 10_000;
let yazmaSureMs = YAZMA_SURE_MS, tekrarSilMs = TEKRAR_SIL_MS;
/** Testler için: silmenin bekleme sınırını ve doğrulama silmesinin beklemesini kısalt. */
export function __silmeBeklemesi(ms: number) { yazmaSureMs = ms; tekrarSilMs = ms; }
/** Yoldaki yazmalar ve her birini kesen işlev (silme beklerken süre dolunca çağrılır). */
const yoldakiYazmalar = new Map<Promise<unknown>, () => void>();
/** Silme sürerken sonucu belirsiz biten yazma sayısı (artınca doğrulama silmesi yapılır). */
let belirsizYazma = 0;
/**
 * Bir yazma isteğini gönder (1. madde). `n0`: işin başladığı nesil. Gönderilmediyse null döner (hata
 * değildir: silme sürüyor). İsteği kuran `yap` bekletilmeden çağrılır; silme onu hemen görür.
 */
async function yazmaGonder<T extends { error: Hata }>(n0: number, yap: () => Kesilebilir<T>): Promise<T | null> {
  if (siliniyor() || nesil !== n0) return null;
  const kes = typeof AbortController !== "undefined" ? new AbortController() : null;
  // Silmenin bekleme sınırı dolunca istek kesilir (abortSignal) ve cevap beklemeden "belirsiz" sonuçlanır:
  // kesme desteklenmese ya da ağ katmanı cevap vermese de bekleyen silme sonlu sürede ilerler.
  let kesildi: () => void = () => {};
  const kesme = new Promise<T>((coz) => {
    kesildi = () => { kes?.abort(); coz({ error: { message: "silme beklerken yazma kesildi" } } as T); };
  });
  const b = yap();
  const p = Promise.race([Promise.resolve(kes && typeof b.abortSignal === "function" ? b.abortSignal(kes.signal) : b), kesme]);
  yoldakiYazmalar.set(p, kesildi);
  try {
    const r = await p;
    if (r.error && siliniyor()) belirsizYazma++;
    return r;
  } catch (e) {
    if (siliniyor()) belirsizYazma++;
    throw e;
  } finally { yoldakiYazmalar.delete(p); }
}
/** Silme penceresinde kurulan "kendi satırını oku" işareti pencere kapanınca kurulur (4. madde). */
let kendiOkuErtelendi = false;
let srsZaman: ReturnType<typeof setTimeout> | undefined;

/** Değişen kartları buluta it (toplu, kurallı). Döner: gönderilen satır sayısı. */
export async function bulutaIt(): Promise<number> {
  if (!durum.uid || ogrenciAktif() || siliniyor()) return 0;
  const n0 = nesil;
  const satirlar = degisenler();
  durum.bekleyen = satirlar.length;
  if (!satirlar.length) { yay(); return 0; }
  durum.mesgul = true; yay();
  try {
    const sb = await _istemci();
    for (let i = 0; i < satirlar.length; i += PARCA) {
      const parca = satirlar.slice(i, i + PARCA);
      const r = await yazmaGonder(n0, () => sb.rpc(SRS_RPC, { _rows: parca.map((x) => ({ ns: bulutNs(x.ns), topic_id: x.topic_id, item_id: x.item_id, entry: x.entry, app: APP })) }));
      if (!r) return 0; // silme başladı: gönderilmedi
      if (r.error) throw new Error(r.error.message);
      goruntuyeAl(parca);
    }
    durum.bekleyen = 0; durum.hata = null; durum.sonEsitleme = Date.now();
    return satirlar.length;
  } catch (e) {
    durum.hata = e instanceof Error ? e.message : String(e);
    turHatasi = true;
    return 0;
  } finally { durum.mesgul = false; yay(); }
}

function srsItmeyiPlanla() {
  if (!durum.uid || siliniyor()) return;
  clearTimeout(srsZaman);
  srsZaman = setTimeout(() => { void bulutaIt(); }, SRS_BEKLE_MS);
}

/** Elif Ba'nın kart satırlarını SAYFA SAYFA çek (yalnız `eb-*` ns). Sıra birincil anahtara göre. */
async function kartlariCek(sb: BulutIstemci, uid: string): Promise<unknown[]> {
  const hepsi: unknown[] = [];
  for (let bas = 0; ; bas += SAYFA) {
    let q = sb.from(SRS_TABLO).select("ns, topic_id, item_id, entry, updated_at").eq("user_id", uid).in("ns", BULUT_NS);
    if (imlec) q = q.gt("updated_at", imlec);
    const { data, error } = await q.order("ns").order("topic_id").order("item_id").range(bas, bas + SAYFA - 1);
    if (error) throw new Error(error.message);
    const sayfa = data ?? [];
    hepsi.push(...sayfa);
    if (sayfa.length < SAYFA) break;
  }
  return hepsi;
}

/**
 * Buluttaki kartları çek, kuralla yerele birleştir, yerelde ileri olanları it. İlk çekme tam,
 * sonrakiler artımlı.
 */
export async function buluttanBirlestir(): Promise<{ yerelYazilan: number; itilen: number } | null> {
  if (!durum.uid || ogrenciAktif() || siliniyor()) return null;
  const uid = durum.uid, n0 = nesil;
  durum.mesgul = true; yay();
  try {
    const sb = await _istemci();
    const data = await kartlariCek(sb, uid);
    // Bu arada çıkış/hesap değişti, öğrenci seçildi ya da bir silme başladı/bitti: gelen veri ESKİ.
    if (durum.uid !== uid || ogrenciAktif() || siliniyor() || nesil !== n0) return null;
    const gelen: Satir[] = data.filter(satirGecerli).map((r) => ({ ...r, ns: yerelNs(r.ns) as Namespace }));
    let yerelYazilan = 0;
    for (const ns of NS) {
      const s = oku(ns);
      const alinan: Satir[] = [];
      let degisti = false;
      for (const r of gelen.filter((x) => x.ns === ns)) {
        const k = kazanan(s[r.topic_id]?.[r.item_id], r.entry);
        if (k === "bulut") {
          (s[r.topic_id] ??= {})[r.item_id] = r.entry;
          yerelYazilan++;
          degisti = true;
          alinan.push(r);
        } else if (k === "ayni") alinan.push(r);
      }
      goruntuyeAl(alinan);
      if (degisti) yaz(ns, s);
    }
    for (const r of gelen) if (r.updated_at && (!imlec || r.updated_at > imlec)) imlec = r.updated_at;
    durum.sonGelen = yerelYazilan;
    durum.hata = null;
    const itilen = await bulutaIt();
    durum.sonEsitleme = Date.now();
    return { yerelYazilan, itilen };
  } catch (e) {
    durum.hata = e instanceof Error ? e.message : String(e);
    turHatasi = true;
    return null;
  } finally { durum.mesgul = false; yay(); }
}

// ---- 2) SORU TEMPOSU -------------------------------------------------------------------------
let sonItilenTempo = "";

/** Bu uygulama+cihazın HAM tempo kaydını yaz (değişmediyse gönderme). */
export async function tempoBulutaIt(): Promise<boolean> {
  if (!durum.uid || siliniyor()) return false;
  const n0 = nesil;
  const t = tempoYerel();
  if (!t) return false;
  const veri = JSON.stringify(t);
  if (veri === sonItilenTempo) return true;
  try {
    const sb = await _istemci();
    const r = await yazmaGonder(n0, () => sb.from(DURUM_TABLO).upsert({
      user_id: durum.uid, app: APP, cihaz: cihazKimligi(), tur: "tempo", veri: t, updated_at: new Date().toISOString(),
    }, { onConflict: "user_id,app,cihaz,tur" }));
    if (!r) return false;
    if (r.error) throw new Error(r.error.message);
    sonItilenTempo = veri;
    durum.tempoHata = null;
    return true;
  } catch (e) {
    durum.tempoHata = e instanceof Error ? e.message : String(e);
    yay();
    return false;
  }
}

/**
 * Elif Ba'nın ÖTEKİ cihazlarının tempo kayıtlarını çek (kendi satırımız hariç).
 * ⚠️ Endless Mum'dan farkı: yalnız `app = 'elifba'` — sözleşme gereği Elif Ba başka uygulamanın
 * satırını okumaz (Endless Mum'da İngilizce çözülen soru Elif Ba'nın harf temposunu kısmasın).
 */
export async function tempoBuluttanCek(): Promise<number | null> {
  if (!durum.uid) return null;
  const uid = durum.uid;
  try {
    const sb = await _istemci();
    const { data, error } = await sb.from(DURUM_TABLO).select("app, cihaz, veri").eq("user_id", uid).eq("app", APP).eq("tur", "tempo");
    if (error) throw new Error(error.message);
    if (durum.uid !== uid) return null;
    const ben = cihazKimligi();
    const digerleri = ((data ?? []) as { app?: string; cihaz?: string; veri?: unknown }[])
      .filter((r) => r.app === APP && r.cihaz !== ben)
      .map((r) => r.veri);
    tempoDigerleriniAyarla(digerleri);
    durum.digerKaynak = digerleri.length;
    durum.tempoHata = null;
    yay();
    return digerleri.length;
  } catch (e) {
    durum.tempoHata = e instanceof Error ? e.message : String(e);
    yay();
    return null;
  }
}

// ---- 3) ATLANAN / GİRİLEN KONULAR (yerleştirme — `placement.ts`) ------------------------------
/** placement.ts `KEY()`in öğrencisiz hâliyle AYNI. */
export const YERLESIM_KEY = "elifba-placement-guest-v1";
export type YerlesimBayrak = { skipped?: true; skippedAt?: number; confirmed?: true; ziyaret?: number };
export type YerlesimOzet = Record<string, YerlesimBayrak>;
type PlacementKaydi = Record<string, { skipped?: boolean; skippedAt?: number; confirmed?: boolean; ziyaret?: number; bc?: boolean[] }>;

function yerlesimOku(): PlacementKaydi {
  try {
    const v = JSON.parse(localStorage.getItem(YERLESIM_KEY) || "{}") as unknown;
    return v && typeof v === "object" && !Array.isArray(v) ? (v as PlacementKaydi) : {};
  } catch { return {}; }
}

const KONU_ID = /^[A-Za-z0-9_-]{1,80}$/;
/** Bayrak özeti: buluta yazılacak veriyi üretir ve gelen veriyi doğrular. */
export function yerlesimOzeti(v: unknown): YerlesimOzet {
  const o: YerlesimOzet = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return o;
  let n = 0;
  for (const [t, p] of Object.entries(v as Record<string, unknown>)) {
    if (++n > 1000) break;
    if (!KONU_ID.test(t) || !p || typeof p !== "object") continue;
    const x = p as Record<string, unknown>;
    const b: YerlesimBayrak = {};
    if (x.skipped === true) {
      b.skipped = true;
      if (typeof x.skippedAt === "number" && Number.isFinite(x.skippedAt)) b.skippedAt = x.skippedAt;
      if (x.confirmed === true) b.confirmed = true;
    }
    if (typeof x.ziyaret === "number" && Number.isFinite(x.ziyaret) && x.ziyaret > 0) b.ziyaret = x.ziyaret;
    if (Object.keys(b).length) o[t] = b;
  }
  return o;
}

/** Birleştirme (saf). Bayraklar yalnız EKLENİR; yerelin ara-kontrol geçmişi (`bc`) KORUNUR. */
export function yerlesimBirlestir(yerel: PlacementKaydi, gelen: readonly YerlesimOzet[]): { durum: PlacementKaydi; degisen: number } {
  const d: PlacementKaydi = { ...yerel };
  let degisen = 0;
  for (const o of gelen) for (const [t, b] of Object.entries(o)) {
    const y = { ...(d[t] ?? { bc: [] }) };
    let oldu = false;
    if (b.skipped && !y.skipped) {
      y.skipped = true; y.skippedAt = b.skippedAt ?? Date.now(); y.confirmed = !!b.confirmed; y.bc ??= []; oldu = true;
    } else if (b.skipped && b.confirmed && !y.confirmed) { y.confirmed = true; oldu = true; }
    if (b.ziyaret && !y.ziyaret) { y.ziyaret = b.ziyaret; oldu = true; }
    if (oldu) { d[t] = y; degisen++; }
  }
  return { durum: d, degisen };
}

let sonItilenYerlesim = "";
/** Bu uygulama+cihazın konu bayraklarını yaz (değişmediyse ya da boşsa gönderme). */
export async function yerlesimBulutaIt(): Promise<boolean> {
  if (!durum.uid || ogrenciAktif() || siliniyor()) return false;
  // Bu cihazın buluttaki kendi satırı henüz okunmadı (yerel temizlendi/hesap değişti): yereldeki GERİ
  // hâl o satırın üstüne yazılmasın. Önce `yerlesimBuluttanCek`.
  if (kendiSatirBekliyor("yerlesim")) { turHatasi = true; return false; }
  const n0 = nesil;
  const veri = yerlesimOzeti(yerlesimOku());
  if (!Object.keys(veri).length) return true;
  const j = JSON.stringify(veri);
  if (j === sonItilenYerlesim) return true;
  try {
    const sb = await _istemci();
    const r = await yazmaGonder(n0, () => sb.from(DURUM_TABLO).upsert({
      user_id: durum.uid, app: APP, cihaz: cihazKimligi(), tur: "yerlesim", veri, updated_at: new Date().toISOString(),
    }, { onConflict: "user_id,app,cihaz,tur" }));
    if (!r) return false;
    if (r.error) throw new Error(r.error.message);
    sonItilenYerlesim = j;
    return true;
  } catch (e) {
    durum.tempoHata = e instanceof Error ? e.message : String(e);
    turHatasi = true;
    yay();
    return false;
  }
}

/** Elif Ba'nın öteki cihazlarının konu bayraklarını çek ve yerele EKLE. Döner: değişen konu sayısı. */
export async function yerlesimBuluttanCek(): Promise<number | null> {
  if (!durum.uid || ogrenciAktif() || siliniyor()) return null;
  const uid = durum.uid, n0 = nesil;
  const kendi = kendiSatirBekliyor("yerlesim");
  try {
    const sb = await _istemci();
    const { data, error } = await sb.from(DURUM_TABLO).select("app, cihaz, veri").eq("user_id", uid).eq("app", APP).eq("tur", "yerlesim");
    if (error) throw new Error(error.message);
    if (durum.uid !== uid || ogrenciAktif() || siliniyor() || nesil !== n0) return null;
    const ben = cihazKimligi();
    // Kendi satırımız normalde yerelin kopyasıdır, okunmaz; yerel temizlendiyse (bekliyorsa) o da okunur.
    const gelen = ((data ?? []) as { app?: string; cihaz?: string; veri?: unknown }[])
      .filter((r) => r.app === APP && (kendi || r.cihaz !== ben))
      .map((r) => yerlesimOzeti(r.veri));
    const { durum: yeni, degisen } = yerlesimBirlestir(yerlesimOku(), gelen);
    if (degisen > 0) {
      localStorage.setItem(YERLESIM_KEY, JSON.stringify(yeni));
      for (const ad of ["elifba-placement-updated", "elifba-srs-quiz-updated", "elifba-progress-updated"]) {
        try { window.dispatchEvent(new Event(ad)); } catch { /* */ }
      }
    }
    if (kendi) kendiSatirOkundu("yerlesim");
    return degisen;
  } catch (e) {
    durum.tempoHata = e instanceof Error ? e.message : String(e);
    turHatasi = true;
    yay();
    return null;
  }
}
let yerlesimZaman: ReturnType<typeof setTimeout> | undefined;
function yerlesimItmeyiPlanla() {
  if (!durum.uid || siliniyor()) return;
  clearTimeout(yerlesimZaman);
  yerlesimZaman = setTimeout(() => { void yerlesimBulutaIt(); }, SRS_BEKLE_MS);
}

// ---- 3b) OYUN KAYITLARI (çiftlik, rekorlar, yıldızlar, açılan bölümler) -----------------------
const sonItilenKayit = new Map<string, string>();
const kayitImlec = new Map<string, string>();
/** Hesaba sığmadığı kesin olan içerik (tür → JSON): aynı içerik yeniden denenmez. */
const buyukIcerik = new Map<string, string>();
export async function kayitlariBulutaIt(): Promise<number> {
  if (!durum.uid || ogrenciAktif() || siliniyor()) return 0;
  const n0 = nesil;
  let n = 0;
  for (const t of KAYIT_TANIMLARI) {
    // Kendi satırı okunmadan (yerel temizlendi) GERİ yerel kendi satırının üstüne yazılmaz.
    if (kendiSatirBekliyor(t.tur)) { turHatasi = true; continue; }
    const veri = t.oku();
    if (veri === null) continue;
    const j = JSON.stringify(veri);
    if (sonItilenKayit.get(t.tur) === j) continue;
    // Hesaba sığmadığı kesin içerik: yeniden denenmez ve "bekliyor" SAYILMAZ (yoksa her çıkış "ulaşılamadı"
    // derdi). Yalnız bu cihazda olduğunu sahip kaydındaki `sigmayan` taşır; "Ayrı tut" ona göre durur.
    if (buyukIcerik.get(t.tur) === j) continue;
    try {
      const sb = await _istemci();
      const r = await yazmaGonder(n0, () => sb.from(DURUM_TABLO).upsert({
        user_id: durum.uid, app: APP, cihaz: cihazKimligi(), tur: t.tur, veri: zarfla(t, veri), updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,app,cihaz,tur" }));
      if (!r) return n; // silme başladı: kalanlar gönderilmez
      if (r.error) throw new Error(r.error.message);
      sonItilenKayit.set(t.tur, j);
      if (durum.buyukKayit.includes(t.tur)) durum.buyukKayit = durum.buyukKayit.filter((x) => x !== t.tur);
      n++;
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e);
      if (!boyutHatasi(m)) turHatasi = true;
      if (boyutHatasi(m)) {
        // KALICI: 256 KB'ı aşan kayıt bir sonraki denemede de aşar. Kayıt cihazda kalır, kart bunu söyler.
        buyukIcerik.set(t.tur, j);
        if (!durum.buyukKayit.includes(t.tur)) durum.buyukKayit = [...durum.buyukKayit, t.tur];
      } else durum.tempoHata = m;
      yay();
    }
  }
  return n;
}
/** Elif Ba'nın öteki cihazlarının oyun kayıtlarını çek, yerelle birleştir. */
export async function kayitlariBuluttanCek(): Promise<number | null> {
  if (!durum.uid || ogrenciAktif() || siliniyor()) return null;
  const uid = durum.uid, ben = cihazKimligi(), n0 = nesil;
  let degisen = 0;
  for (const t of KAYIT_TANIMLARI) {
    if (kayitOyunuAcikMi(t.tur)) continue;
    const kendi = kendiSatirBekliyor(t.tur);
    try {
      const sb = await _istemci();
      let q = sb.from(DURUM_TABLO).select("app, cihaz, veri, updated_at").eq("user_id", uid).eq("app", APP).eq("tur", t.tur);
      const im = kayitImlec.get(t.tur);
      // Kendi satırı okunacaksa imleç süzgeci YOK: kendi satırımız imlecin çoktan gerisinde olabilir.
      if (im && !kendi) q = q.gt("updated_at", im);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      if (durum.uid !== uid || siliniyor() || nesil !== n0) return null;
      if (ogrenciAktif() || kayitOyunuAcikMi(t.tur)) continue;
      const satirlar = (data ?? []) as { app?: string; cihaz?: string; veri?: unknown; updated_at?: string }[];
      // Kayıt UYGULAMAYA özeldir: yalnız Elif Ba'nın ÖTEKİ cihazları (sunucu süzgecine ek, istemcide de).
      // Kendi satırı yalnız yerel temizlendikten sonraki ilk çekmede (bekliyorsa) okunur.
      const gelen = satirlar.filter((r) => r.app === APP && (kendi || r.cihaz !== ben)).map((r) => r.veri);
      if (kayitUygula(t, gelen)) degisen++;
      if (kendi) kendiSatirOkundu(t.tur);
      for (const r of satirlar) if (r.updated_at && r.updated_at > (kayitImlec.get(t.tur) ?? "")) kayitImlec.set(t.tur, r.updated_at);
    } catch (e) {
      durum.tempoHata = e instanceof Error ? e.message : String(e);
      turHatasi = true;
      yay();
    }
  }
  return degisen;
}
/** Oyun açıldı/kapandı (çiftlik gibi kaydı bellekte tutan oyunlar). */
export function bulutKayitOyunu(tur: string, acik: boolean) {
  kayitOyunuAcik(tur, acik);
  if (acik || !durum.uid) return;
  kayitImlec.delete(tur);
  void kayitlariBuluttanCek().then(() => kayitlariBulutaIt());
}

// ---- 3b2) BU CİHAZIN KENDİ SATIRI (yerel temizlendikten sonra) --------------------------------
// Tempo dışındaki durum satırları cihaz başınadır ve çekmede kendi satırımız OKUNMAZ (yerelin kopyası).
// Ama yerel temizlenince ("Ayrı tut", Elif Ba verisini silme, cihazdaki verinin sahibi değişti) o
// satır bu hesabın bu cihazdaki TEK kopyası olabilir: A'nın çiftliği yalnız bu tabletteyse, B "Ayrı
// tut" deyip A geri gelince çiftlik inmiyor, sonra boş yerel onun üstüne yazıyordu (denetim, 21 Aralık
// 2026). Bu yüzden: temizlikten sonra her tür için kendi satırı da BİR KEZ okunur ve okunana dek o tür
// buluta YAZILMAZ. Bekleyen türler cihazda durur (uygulama arada kapanırsa da unutulmaz).
export const KENDI_SATIR_ANAHTARI = "elifba-bulut-kendi-satir-v1";
const kendiTurleri = () => ["yerlesim", ...KAYIT_TANIMLARI.map((t) => t.tur)];
function kendiBekleyenler(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KENDI_SATIR_ANAHTARI) || "[]") as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch { return []; }
}
function kendiBekleyenYaz(l: string[]) {
  try {
    if (l.length) localStorage.setItem(KENDI_SATIR_ANAHTARI, JSON.stringify(l));
    else localStorage.removeItem(KENDI_SATIR_ANAHTARI);
  } catch { /* */ }
}
const kendiSatirBekliyor = (tur: string) => kendiBekleyenler().includes(tur);
function kendiSatirOkundu(tur: string) { kendiBekleyenYaz(kendiBekleyenler().filter((x) => x !== tur)); }
/** Yerel temizlendi ya da sahibi değişti: bir sonraki çekmede bu cihazın kendi satırları da okunsun. */
export function kendiSatiriniOku() {
  // Silme sürerken kurulmaz (yoldaki yazma bitmeden okunan satır silinecek olabilir): pencere kapanınca.
  if (siliniyor()) { kendiOkuErtelendi = true; return; }
  kendiBekleyenYaz(kendiTurleri());
}

// ---- 3c) YEREL VERİNİN SAHİBİ (paylaşılan cihaz — `yerelSahip.ts`) ---------------------------
// Cihazdaki misafir/veli kapsamındaki Elif Ba verisinin hangi hesaba ait olduğu ve o hesabın
// bulutunda TAM olup olmadığı. "Tam" = son başarılı eşitlemeden beri yerelde hiçbir şey değişmedi.
// Hesap kimliği yalnız bu cihazda durur; hiçbir yere gönderilmez.
export const SAHIP_ANAHTARI = "elifba-yerel-sahip-v1";
/**
 * `ozet`: her şey hesaba gittiğinde yerelin parmak izi. `sigmayan`: o anda hesaba SIĞMAYAN (256 KB) oyun
 * kaydı türleri — yalnız bu cihazdadır, bu yüzden "Ayrı tut" yereli SİLMEZ (Endless Mum'la aynı).
 */
export interface YerelSahip { uid: string; ozet: string | null; sigmayan?: string[] }
export function yerelSahibi(): YerelSahip | null {
  try {
    const v = JSON.parse(localStorage.getItem(SAHIP_ANAHTARI) || "null") as Partial<YerelSahip> | null;
    if (!v || typeof v.uid !== "string" || !v.uid) return null;
    const sigmayan = Array.isArray(v.sigmayan) ? v.sigmayan.filter((x): x is string => typeof x === "string") : [];
    return { uid: v.uid, ozet: typeof v.ozet === "string" ? v.ozet : null, ...(sigmayan.length ? { sigmayan } : {}) };
  } catch { return null; }
}
export function sahibiYaz(s: YerelSahip | null) {
  try {
    if (s) localStorage.setItem(SAHIP_ANAHTARI, JSON.stringify(s));
    else localStorage.removeItem(SAHIP_ANAHTARI);
  } catch { /* */ }
}
/** Hesaba eşitlenen yerel verinin parmak izi (kartlar + konu bayrakları + oyun kayıtları). */
export function yerelOzet(): string {
  const parcalar = [
    JSON.stringify(oku("quiz")), JSON.stringify(oku("games")),
    JSON.stringify(yerlesimOzeti(yerlesimOku())),
    ...KAYIT_TANIMLARI.map((t) => JSON.stringify(t.oku())),
  ].join("\u0001");
  // FNV-1a 32 bit + uzunluk: güvenlik değil, "değişti mi" sorusu.
  let h = 0x811c9dc5;
  for (let i = 0; i < parcalar.length; i++) { h ^= parcalar.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return `${(h >>> 0).toString(16)}-${parcalar.length}`;
}
/** Misafir/veli kapsamında eşitlenecek herhangi bir Elif Ba verisi var mı? */
export function yerelVeriVar(): boolean {
  for (const ns of NS) for (const t of Object.values(oku(ns))) if (t && Object.keys(t).length) return true;
  if (Object.keys(yerlesimOzeti(yerlesimOku())).length) return true;
  return KAYIT_TANIMLARI.some((t) => t.oku() !== null);
}

// ---- 4) Akış: giriş, görünürlük, periyot ------------------------------------------------------
let sonCekme = 0;
/**
 * Her şeyi eşitle (giriş anında, uygulamaya dönüşte, periyodik). Döner: hiçbir veri adımı
 * başarısız olmadı mı (tempo hariç). Başarılıysa yerel verinin "bulutta tam" özeti yazılır.
 */
export async function esitle(): Promise<boolean> {
  if (!durum.uid) return false;
  const uid = durum.uid;
  sonCekme = Date.now();
  turHatasi = false;
  await buluttanBirlestir();
  await tempoBuluttanCek();
  await yerlesimBuluttanCek();
  await tempoBulutaIt();
  await yerlesimBulutaIt();
  await kayitlariBuluttanCek();
  await kayitlariBulutaIt();
  const tamam = !turHatasi && durum.uid === uid && !ogrenciAktif() && !siliniyor() && durum.bekleyen === 0;
  if (tamam && yerelSahibi()?.uid === uid) {
    const sigmayan = [...durum.buyukKayit];
    sahibiYaz({ uid, ozet: yerelOzet(), ...(sigmayan.length ? { sigmayan } : {}) });
  }
  return tamam;
}

let dinliyor = false;
let periyot: ReturnType<typeof setInterval> | undefined;
let tempoPeriyot: ReturnType<typeof setInterval> | undefined;
function gorunurluk() {
  if (!durum.uid) return;
  if (document.hidden) {
    clearTimeout(srsZaman);
    void bulutaIt();
    void tempoBulutaIt();
    clearTimeout(yerlesimZaman);
    void yerlesimBulutaIt();
    void kayitlariBulutaIt();
  } else if (Date.now() - sonCekme > CEK_ARA_MS) {
    void esitle();
  }
}
function ogrenciDegisti() {
  if (durum.uid && !ogrenciAktif()) void esitle();
}
/** İnternet geri gelince bekleyeni gönder (local-first: çevrimdışı birikenler kaybolmaz). */
function cevrimici() { if (durum.uid) void esitle(); }
function dinle() {
  if (dinliyor || typeof window === "undefined") return;
  dinliyor = true;
  for (const ns of NS) window.addEventListener(`elifba-srs-${ns}-updated`, srsItmeyiPlanla);
  document.addEventListener("visibilitychange", gorunurluk);
  window.addEventListener("pagehide", () => { if (durum.uid) { void bulutaIt(); void tempoBulutaIt(); void yerlesimBulutaIt(); void kayitlariBulutaIt(); } });
  window.addEventListener("online", cevrimici);
  window.addEventListener("elifba-placement-updated", yerlesimItmeyiPlanla);
  window.addEventListener("elifba-student-changed", ogrenciDegisti);
  periyot = setInterval(() => { if (durum.uid && !document.hidden) void esitle(); }, PERIYOT_MS);
  tempoPeriyot = setInterval(() => { if (durum.uid && !document.hidden) void tempoBulutaIt(); }, TEMPO_IT_MS);
}

function onbellegiSifirla() {
  goruntu.clear();
  imlec = null;
  sonItilenTempo = "";
  sonItilenYerlesim = "";
  sonItilenKayit.clear();
  kayitImlec.clear();
  buyukIcerik.clear();
  durum.buyukKayit = [];
}

/**
 * Kullanıcı değişti (giriş/çıkış). null = çıkış: itme durur, yerel veri KALIR.
 * ⚠️ Doğrudan `useAuth` çağırmaz: önce `yerelSahip.ts` cihazdaki verinin sahibine bakar.
 */
export function bulutKullanici(uid: string | null) {
  if (uid === durum.uid) return;
  durum.uid = uid;
  onbellegiSifirla();
  clearTimeout(srsZaman);
  clearTimeout(yerlesimZaman);
  if (uid) { dinle(); void esitle(); }
  else {
    durum.bekleyen = 0; durum.sonEsitleme = null; durum.hata = null; durum.sonGelen = 0; durum.digerKaynak = 0;
    durum.tempoHata = null;
    tempoDigerleriniAyarla([]);
  }
  yay();
}

/**
 * Silme penceresi. Yukarıdaki "Yoldaki YAZMALAR" kuralı: eşitleme durur, nesil başta ve sonda artar,
 * yoldaki yazmaların HEPSİ sonuçlanınca `is` (sunucu silmesi) koşar; beklerken sonucu belirsiz biten yazma
 * olduysa `dogrula` (aynı sunucu silmesi) `TEKRAR_SIL_MS` sonra bir kez daha koşar (yalnız `is` başarılıysa:
 * `basariliMi`). İş bitince anlık görüntüler sıfırlanır (silinen kart "zaten gönderildi" sanılmasın).
 * Silmeler üst üste binebilir (sayaç).
 */
export async function bulutSilinirken<T>(
  is: () => Promise<T>,
  o?: { dogrula?: () => Promise<unknown>; basariliMi?: (r: T) => boolean },
): Promise<T> {
  silmeSayisi++;
  nesil++;
  clearTimeout(srsZaman);
  clearTimeout(yerlesimZaman);
  const belirsizOnce = belirsizYazma;
  yay(); // "Siliniyor…" görünsün, çıkış kapansın
  try {
    // Bekleme başladığı andan süre sınırı sonra hâlâ yoldaki yazmalar kesilir: bu döngü sonlu.
    const sinir = setTimeout(() => { for (const k of [...yoldakiYazmalar.values()]) k(); }, yazmaSureMs);
    try {
      while (yoldakiYazmalar.size) await Promise.allSettled([...yoldakiYazmalar.keys()]);
    } finally { clearTimeout(sinir); }
    const r = await is();
    if (o?.dogrula && belirsizYazma !== belirsizOnce && (o.basariliMi?.(r) ?? true)) {
      await new Promise((t) => setTimeout(t, tekrarSilMs));
      await o.dogrula().catch(() => undefined);
    }
    return r;
  } finally {
    nesil++;
    silmeSayisi = Math.max(0, silmeSayisi - 1);
    if (!siliniyor()) {
      onbellegiSifirla();
      if (kendiOkuErtelendi) { kendiOkuErtelendi = false; kendiSatiriniOku(); }
    }
    yay();
  }
}

/**
 * Hesaptaki Elif Ba öğrenme ilerlemesini sil (Ayarlar → "Cihazdaki ilerlememi sil" girişliyken).
 * ⚠️ YALNIZ Elif Ba'nın satırları: `eb-*` kartlar ve `app = 'elifba'` konu bayrakları. Endless Mum'un
 * kartlarına dokunulmaz. ÖNCE bulut silinir; başarısızsa çağıran yereli de SİLMEZ.
 */
export async function bulutIlerlemeyiSil(yereliTemizle?: () => void): Promise<{ ok: boolean; bulut: boolean; hata?: string }> {
  if (!durum.uid) { yereliTemizle?.(); return { ok: true, bulut: false }; }
  const uid = durum.uid;
  const sunucudanSil = async () => {
    const sb = await _istemci();
    const y = await sb.from(DURUM_TABLO).delete().eq("user_id", uid).eq("app", APP).eq("tur", "yerlesim");
    if (y.error && !tabloYok(y.error.message)) throw new Error(y.error.message);
    const { error } = await sb.from(SRS_TABLO).delete().eq("user_id", uid).in("ns", BULUT_NS);
    if (error) throw new Error(error.message);
  };
  return bulutSilinirken(async () => {
    try {
      await sunucudanSil();
      // Yerel AYNI silme penceresinde temizlenir: arada bir itme silinen yereli geri göndermesin.
      yereliTemizle?.();
      return { ok: true, bulut: true };
    } catch (e) {
      const hata = e instanceof Error ? e.message : String(e);
      durum.hata = hata;
      return { ok: false, bulut: true, hata };
    }
  }, { dogrula: sunucudanSil, basariliMi: (r) => r.ok });
}

/**
 * Bir konunun kartlarını hesaptan sil (konu sayfasındaki "sıfırla", girişliyken). Silinmezse
 * sıfırlanan konu bir sonraki eşitlemede buluttan GERİ GELİRDİ (bulutta `total` daha büyük).
 * Girişsizken ya da öğrenci aktifken bulutta bir şey yoktur: `{ ok: true }`.
 */
export async function bulutKonuyuSil(ns: Namespace, topicId: string, yereliSifirla?: () => void): Promise<{ ok: boolean; hata?: string }> {
  if (!durum.uid || ogrenciAktif()) { yereliSifirla?.(); return { ok: true }; }
  const uid = durum.uid;
  const sunucudanSil = async () => {
    const sb = await _istemci();
    const { error } = await sb.from(SRS_TABLO).delete().eq("user_id", uid).eq("ns", bulutNs(ns)).eq("topic_id", topicId);
    if (error) throw new Error(error.message);
  };
  return bulutSilinirken(async () => {
    try {
      await sunucudanSil();
      yereliSifirla?.();
      return { ok: true };
    } catch (e) {
      return { ok: false, hata: e instanceof Error ? e.message : String(e) };
    }
  }, { dogrula: sunucudanSil, basariliMi: (r) => r.ok });
}

/** Testler için: modül durumunu sıfırla. */
export function __bulutSifirla() {
  durum.uid = null; durum.sonEsitleme = null; durum.bekleyen = 0; durum.hata = null; durum.mesgul = false;
  durum.sonGelen = 0; durum.digerKaynak = 0; durum.tempoHata = null;
  onbellegiSifirla(); sonCekme = 0; silmeSayisi = 0; turHatasi = false; nesil = 0; yoldakiYazmalar.clear();
  belirsizYazma = 0; kendiOkuErtelendi = false; yazmaSureMs = YAZMA_SURE_MS; tekrarSilMs = TEKRAR_SIL_MS;
  clearTimeout(srsZaman);
  clearTimeout(yerlesimZaman);
  if (periyot) clearInterval(periyot);
  if (tempoPeriyot) clearInterval(tempoPeriyot);
  periyot = tempoPeriyot = undefined;
  _cihaz = null;
}
