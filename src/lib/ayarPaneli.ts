// 🎚️ GELİŞTİRİCİ AYAR PANELİ — oyunun "his" sayıları sürgüyle (Kasım 2026).
//
// Kullanıcı (geliştirici, veli) tabletten oynarken hız, dönüş, zıplama, kamera ve süreleri kendisi
// ayarlasın; her ayar için yeni tur açılmasın. Sürgü O OTURUMDA anında etki eder; "Kaydet" öneriyi
// hesaba yazar (`ayarOneriBulut.ts`), Claude sonra okuyup koddaki asıl sayıyı değiştirir.
//
// Bu modül SAFTIR (React yok, ağ yok): ayar kaydı + çalışma anı değerleri + öneri birleştirme.
//
// ⚠️ OYUN DEĞERİ KENDİ NESNESİNDEN OKUR, panel O NESNENİN ALANINA yazar. Kurulumda bir kez kopyalanan
// sayı sürgüyü etkisiz bırakırdı; bu yüzden ayar bir (nesne, alan) çiftidir ve oyun her karede (ya da
// kullanırken) `nesne.alan` okur. Düz nesne alanı: her karede Map ya da JSON çözümleme yok.
// ⚠️ VARSAYILAN NESNEDEN ALINIR, ayrıca yazılmaz: kayıt anında nesnenin değeri neyse varsayılan odur
// (kopya sabit yok). Bekçi testleri geçersiz kılma olmadan koşar (oturum deposu testte boştur).
// ⚠️ Geçersiz kılmalar OTURUMLUKTUR (`sessionStorage`): sayfa yenilenince o sekmede sürer, uygulama
// kapanınca biter. Kalıcı olan yalnız "Kaydet"le yazılan ÖNERİDİR.
// ⚠️ İKİNCİ ANAHTAR (`gelistiriciAyarAcik`, cihazda localStorage, varsayılan KAPALI): düğme yalnız
// (yönetici ya da test araçları) VE bu anahtar açıkken görünür; geçersiz kılmalar da yalnız anahtar açıkken
// uygulanır. Yönetici hesabıyla açık aile tabletinde çocuk düğmeyi görmesin, KAPI klipleri temiz kalsın.
// Anahtar kapatılınca bütün geçersiz kılmalar sıfırlanır.

export interface AyarTanimi {
  /** Oyun içinde tekil (ör. "BASE_MAX", "SURUS.GAZ_K"). Öneri anahtarı `<oyun>.<anahtar>`. */
  anahtar: string;
  /** Türkçe ad (panelde görünen). */
  ad: string;
  /** Panel grubu: Sürüş, Kamera, Zıplama, Süreler… */
  grup: string;
  min: number;
  max: number;
  adim: number;
  birim?: string;
  /** Kısa not (ör. "dikey ekranda +3"). */
  not?: string;
}

export interface AyarBagi extends AyarTanimi {
  /** Oyunun OKUDUĞU nesne. */
  nesne: object;
  /** Nesnedeki alan; verilmezse `anahtar`ın son parçası ("SURUS.GAZ_K" → "GAZ_K"). */
  alan?: string;
}

export interface Ayar extends AyarTanimi {
  oyun: string;
  varsayilan: number;
  deger: number;
}

interface Kayit extends AyarTanimi {
  oyun: string;
  nesne: Record<string, unknown>;
  alan: string;
  varsayilan: number;
}

const kayitlar = new Map<string, Kayit>();          // "<oyun>.<anahtar>"
const oyunSirasi = new Map<string, string[]>();      // oyun → anahtar sırası
const uyariKaynaklari = new Map<string, () => string[]>();
const dinleyiciler = new Set<() => void>();
let surum = 0;

export const GECERSIZ_ANAHTARI = "elifba-ayar-gecersiz-v1";
/** Cihazdaki geliştirici anahtarı ("1" = açık). Admin kartı ve Ayarlar'daki test paneli açıp kapatır. */
export const GELISTIRICI_ANAHTARI = "elifba-gelistirici-ayar-v1";

/** Oyunlarda ayar düğmesi gösterilsin mi (cihaz anahtarı; varsayılan kapalı). */
export function gelistiriciAyarAcik(): boolean {
  try { return typeof localStorage !== "undefined" && localStorage.getItem(GELISTIRICI_ANAHTARI) === "1"; }
  catch { return false; }
}

const tamAnahtar = (oyun: string, anahtar: string) => `${oyun}.${anahtar}`;

function oturumOku(): Record<string, number> {
  // Anahtar kapalıyken oturumdaki eski değerler UYGULANMAZ (değerler varsayılanda kalır).
  if (!gelistiriciAyarAcik()) return {};
  try {
    const h = typeof sessionStorage !== "undefined" ? sessionStorage.getItem(GECERSIZ_ANAHTARI) : null;
    const v = h ? (JSON.parse(h) as unknown) : null;
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const out: Record<string, number> = {};
    for (const [k, n] of Object.entries(v as Record<string, unknown>)) {
      if (typeof n === "number" && Number.isFinite(n)) out[k] = n;
    }
    return out;
  } catch { return {}; }
}
function oturumYaz(v: Record<string, number>) {
  try {
    if (Object.keys(v).length) sessionStorage.setItem(GECERSIZ_ANAHTARI, JSON.stringify(v));
    else sessionStorage.removeItem(GECERSIZ_ANAHTARI);
  } catch { /* gizli sekme */ }
}

function duyur() {
  surum++;
  for (const f of [...dinleyiciler]) { try { f(); } catch { /* dinleyici hatası paneli bozmasın */ } }
}

/**
 * Geliştirici anahtarını aç/kapat. Kapatınca BÜTÜN geçersiz kılmalar sıfırlanır (oyun nesneleri varsayılana,
 * oturum deposu boşalır) ve panel kapalı sayılır.
 */
export function gelistiriciAyarAc(acik: boolean): void {
  try {
    if (acik) localStorage.setItem(GELISTIRICI_ANAHTARI, "1");
    else localStorage.removeItem(GELISTIRICI_ANAHTARI);
  } catch { /* gizli sekme */ }
  if (!acik) {
    for (const k of kayitlar.values()) k.nesne[k.alan] = k.varsayilan;
    try { sessionStorage.removeItem(GECERSIZ_ANAHTARI); } catch { /* */ }
    panelAcik = false;
  }
  duyur();
}

/** Paneli bir sonraki açılışta (sayfa yenilense de, aynı sekmede) kendiliğinden aç: Deneme menüsünün "🎚️ Ayar paneli"
 * maddesi oyunu yeniden yükler; YENİ yüklenen sayfadaki düğme isteği BİR KEZ tüketir.
 * ⚠️ İsteği yapan (yenilenmek üzere olan) sayfa da anahtar açılınca düğmeyi takar; o tüketirse yeni sayfada panel
 * açılmazdı. Bu yüzden istek SAYFA KİMLİĞİ taşır (saat değil: `Date.now()` ile `performance.timeOrigin` farklı saat
 * kaynaklarıdır, birkaç ms'lik payda yanılır). İsteğin süresi dolar (`AC_ISTEGI_SN`): tüketilmeyen istek saatler sonra
 * paneli beklenmedik anda açmasın. */
export const AC_ISTEGI_ANAHTARI = "elifba-ayar-ac-istegi-v1";
export const AC_ISTEGI_SN = 60;
const SAYFA_KIMLIGI = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
export function ayarPaneliAcmaIste(oyun: string, sayfa = SAYFA_KIMLIGI, simdi = Date.now()): void {
  try { sessionStorage.setItem(AC_ISTEGI_ANAHTARI, JSON.stringify({ oyun, sayfa, t: simdi })); } catch { /* gizli sekme */ }
}
/** Bu oyun için BAŞKA bir sayfanın yaptığı, süresi dolmamış açma isteği varsa tüketir ve `true` döner. */
export function ayarPaneliAcmaIstegiAl(oyun: string, simdi = Date.now()): boolean {
  try {
    const h = sessionStorage.getItem(AC_ISTEGI_ANAHTARI);
    const v = h ? (JSON.parse(h) as { oyun?: unknown; sayfa?: unknown; t?: unknown }) : null;
    if (!v) return false;
    if (typeof v.t !== "number" || simdi - v.t > AC_ISTEGI_SN * 1000 || simdi < v.t - 5000) {
      sessionStorage.removeItem(AC_ISTEGI_ANAHTARI);   // bozuk ya da süresi dolmuş
      return false;
    }
    if (v.oyun !== oyun || v.sayfa === SAYFA_KIMLIGI) return false;
    sessionStorage.removeItem(AC_ISTEGI_ANAHTARI);
    return true;
  } catch { return false; }
}

/**
 * BÜTÜN oyunların geçersiz kılmalarını sıfırla (nesneler varsayılana, oturum deposu boşalır); anahtara dokunmaz.
 * Yetkisi olmayan (yönetici değil, test araçları kapalı) kullanıcıda anahtar açık kalmış olsa da oturumdaki
 * değer uygulanmasın diye `AyarDugmesi` çağırır. Değişen bir şey yoksa duyurmaz (döngü olmasın).
 */
export function gecersizKilmalariSifirla(): void {
  let degisti = false;
  for (const k of kayitlar.values()) {
    if (k.nesne[k.alan] !== k.varsayilan) { k.nesne[k.alan] = k.varsayilan; degisti = true; }
  }
  try {
    if (typeof sessionStorage !== "undefined" && sessionStorage.getItem(GECERSIZ_ANAHTARI) !== null) {
      sessionStorage.removeItem(GECERSIZ_ANAHTARI);
      degisti = true;
    }
  } catch { /* gizli sekme */ }
  panelAcik = false;
  if (degisti) duyur();
}

/** Sınırlara kırp ve adıma oturt (kayan nokta tozu temizlenir). */
export function kirp(t: Pick<AyarTanimi, "min" | "max" | "adim">, v: number): number {
  if (!Number.isFinite(v)) return t.min;
  const s = Math.min(t.max, Math.max(t.min, v));
  if (!(t.adim > 0)) return s;
  const adimli = t.min + Math.round((s - t.min) / t.adim) * t.adim;
  const ondalik = Math.max(0, Math.min(8, Math.ceil(-Math.log10(t.adim)) + 1));
  return Math.min(t.max, Math.max(t.min, Number(adimli.toFixed(ondalik))));
}

/**
 * Oyunun ayar listesini kaydet. Varsayılan, nesnenin O ANKİ değeridir. Oturumda geçersiz kılma
 * varsa hemen nesneye yazılır (sayfa yenilense de o sekmede sürer).
 * Aynı oyun yeniden kaydedilirse (sıcak yenileme): nesne AYNIYSA eski varsayılan korunur (nesne şu an
 * geçersiz kılınmış olabilir); nesne YENİYSE (modül yeniden yüklendi) varsayılan yeni nesneden alınır.
 */
export function ayarlariKaydet(
  oyun: string,
  liste: readonly AyarBagi[],
  secenek?: { uyarilar?: () => string[] },
): void {
  const gecersiz = oturumOku();
  const sira: string[] = [];
  for (const b of liste) {
    const alan = b.alan ?? b.anahtar.split(".").pop()!;
    const nesne = b.nesne as Record<string, unknown>;
    const ham = nesne[alan];
    if (typeof ham !== "number" || !Number.isFinite(ham)) {
      throw new Error(`ayar ${oyun}.${b.anahtar}: nesnede sayı alanı yok (${alan})`);
    }
    const k = tamAnahtar(oyun, b.anahtar);
    const eski = kayitlar.get(k);
    const varsayilan = eski && eski.nesne === nesne ? eski.varsayilan : ham;
    const { nesne: _n, alan: _a, ...tanim } = b;
    void _n; void _a;
    kayitlar.set(k, { ...tanim, oyun, nesne, alan, varsayilan });
    sira.push(b.anahtar);
    if (k in gecersiz) nesne[alan] = kirp(b, gecersiz[k]);
    else if (eski && eski.nesne === nesne) nesne[alan] = varsayilan;
  }
  oyunSirasi.set(oyun, sira);
  if (secenek?.uyarilar) uyariKaynaklari.set(oyun, secenek.uyarilar);
  duyur();
}

/** Oyunun ayarları, kayıt sırasıyla. */
export function ayarlar(oyun: string): Ayar[] {
  const out: Ayar[] = [];
  for (const a of oyunSirasi.get(oyun) ?? []) {
    const k = kayitlar.get(tamAnahtar(oyun, a));
    if (!k) continue;
    const { nesne, alan, ...tanim } = k;
    out.push({ ...tanim, deger: nesne[alan] as number });
  }
  return out;
}

/** Kayıtlı oyunlar. */
export function ayarOyunlari(): string[] { return [...oyunSirasi.keys()]; }

export function ayarDegeri(oyun: string, anahtar: string): number | null {
  const k = kayitlar.get(tamAnahtar(oyun, anahtar));
  return k ? (k.nesne[k.alan] as number) : null;
}

/** Sürgü: değeri kırpıp oyunun nesnesine yazar ve oturuma saklar. Döner: yazılan değer. */
export function ayarDegistir(oyun: string, anahtar: string, deger: number): number | null {
  const k = kayitlar.get(tamAnahtar(oyun, anahtar));
  if (!k) return null;
  const v = kirp(k, deger);
  k.nesne[k.alan] = v;
  const g = oturumOku();
  if (v === k.varsayilan) delete g[tamAnahtar(oyun, anahtar)];
  else g[tamAnahtar(oyun, anahtar)] = v;
  oturumYaz(g);
  duyur();
  return v;
}

/** Varsayılana dön: anahtar verilirse yalnız o, verilmezse oyunun bütün ayarları. */
export function ayarSifirla(oyun: string, anahtar?: string): void {
  const g = oturumOku();
  const liste = anahtar ? [anahtar] : (oyunSirasi.get(oyun) ?? []);
  for (const a of liste) {
    const k = kayitlar.get(tamAnahtar(oyun, a));
    if (!k) continue;
    k.nesne[k.alan] = k.varsayilan;
    delete g[tamAnahtar(oyun, a)];
  }
  oturumYaz(g);
  duyur();
}

/** Şu anki değerlerle oyunun kural uyarıları (ör. "mini turbo turbodan hızlı"). */
export function ayarUyarilari(oyun: string): string[] {
  try { return uyariKaynaklari.get(oyun)?.() ?? []; } catch { return []; }
}

/**
 * Panel açık mı? Açıkken oyun DURUR (sürgüyü kaydırmak arabayı sürmesin, araba kendi kendine kapıdan
 * geçip cevap yazmasın); oyun döngüsü ve tur sayacı (`useOyunSuresi`) bunu okur. Paneli açan düğme
 * (`AyarDugmesi`) yazar ve sökülürken geri kapatır.
 */
let panelAcik = false;
export function ayarPaneliAcik(): boolean { return panelAcik; }
export function ayarPaneliniAc(acik: boolean): void { panelAcik = acik; }

/**
 * Oyunun girdi dinleyicisini sarar: panel AÇIKKEN olay oyuna gitmez (tuvale dokunuş, tuş). Panel kökü yalnız
 * kendi içindeki parmak olaylarını durdurur; panelin dışında kalan tuvale dokunmak ya da odaktaki sürgüde
 * ok tuşuna basmak (pencere dinleyicisi) yoksa direksiyon/pedal/güç sayılırdı. Bırakma (`pointerup`, `keyup`)
 * sarılmaz: panel açılmadan basılmış parmak/tuş takılı kalmasın.
 */
export function panelKapaliysa<A extends unknown[]>(f: (...a: A) => void): (...a: A) => void {
  return (...a: A) => { if (!panelAcik) f(...a); };
}

/** Her değişiklikte artar. Oyun her karede ucuzca karşılaştırıp türeyen değerleri yeniden hesaplar. */
export function ayarSurumu(): number { return surum; }

export function ayarDinle(f: () => void): () => void {
  dinleyiciler.add(f);
  return () => { dinleyiciler.delete(f); };
}

// ---- Öneriler (Kaydet) -----------------------------------------------------------------------
export interface Oneri {
  ad: string;
  deger: number;
  varsayilan: number;
  oyun: string;
  zaman: number;
}
export interface OneriVeri { oneriler: Record<string, Oneri> }

const oneriMi = (v: unknown): v is Oneri => {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return typeof o.ad === "string" && typeof o.oyun === "string"
    && typeof o.deger === "number" && Number.isFinite(o.deger)
    && typeof o.varsayilan === "number" && Number.isFinite(o.varsayilan)
    && typeof o.zaman === "number";
};

/** Satırdan okunan veriyi doğrula (bozuk alanlar atılır). */
export function oneriVerisi(v: unknown): OneriVeri {
  const out: OneriVeri = { oneriler: {} };
  const o = v && typeof v === "object" ? (v as Record<string, unknown>).oneriler : null;
  if (!o || typeof o !== "object" || Array.isArray(o)) return out;
  for (const [k, n] of Object.entries(o as Record<string, unknown>)) if (oneriMi(n)) out.oneriler[k] = n;
  return out;
}

/**
 * Önerileri birleştir: aynı anahtar ikinci kez gelince GEÇ olan (zaman) kalır; başka anahtarlar
 * (başka oyunlar) korunur. Eşit zamanda sonraki kaynak kazanır.
 */
export function oneriBirlestir(...kaynaklar: ReadonlyArray<OneriVeri | Record<string, Oneri> | null | undefined>): OneriVeri {
  const out: OneriVeri = { oneriler: {} };
  for (const kay of kaynaklar) {
    if (!kay) continue;
    const harita = "oneriler" in kay && typeof (kay as OneriVeri).oneriler === "object"
      ? (kay as OneriVeri).oneriler : (kay as Record<string, Oneri>);
    for (const [k, o] of Object.entries(harita)) {
      if (!oneriMi(o)) continue;
      const var_ = out.oneriler[k];
      if (!var_ || o.zaman >= var_.zaman) out.oneriler[k] = o;
    }
  }
  return out;
}

/** Ayarın şu anki değerinden öneri kur. */
export function oneriKur(oyun: string, anahtar: string, simdi = Date.now()): { anahtar: string; oneri: Oneri } | null {
  const k = kayitlar.get(tamAnahtar(oyun, anahtar));
  if (!k) return null;
  return {
    anahtar: tamAnahtar(oyun, anahtar),
    oneri: { ad: k.ad, deger: k.nesne[k.alan] as number, varsayilan: k.varsayilan, oyun, zaman: simdi },
  };
}

/** Claude'un okuyacağı düz satır: `oyun.anahtar = deger (varsayılan x)`. */
export function oneriSatiri(anahtar: string, o: Oneri): string {
  return `${anahtar} = ${o.deger} (varsayılan ${o.varsayilan})`;
}

/** Testler için: kayıtları ve dinleyicileri sıfırla (oyun nesnelerini varsayılana döndürür). */
export function __ayarSifirla() {
  for (const k of kayitlar.values()) k.nesne[k.alan] = k.varsayilan;
  kayitlar.clear(); oyunSirasi.clear(); uyariKaynaklari.clear(); dinleyiciler.clear();
  try { sessionStorage.removeItem(GECERSIZ_ANAHTARI); } catch { /* */ }
  try { localStorage.removeItem(GELISTIRICI_ANAHTARI); } catch { /* */ }
  surum = 0;
  panelAcik = false;
}
