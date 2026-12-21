// ☁️ OYUN KAYITLARI HESAPTA — çiftlik, rekorlar, yıldızlar, açılan bölümler.
//
// Endless Mum'daki `src/lib/bulutKayit.ts`in Elif Ba kopyası (21 Aralık 2026). BİRLEŞTİRME KURALLARI
// BİREBİR AYNIDIR (kopyalandı, değiştirilmedi); değişen yalnız yerel ANAHTARLAR ve olay adları
// (`elifba-…`). Akış ve ağ `bulutIlerleme.ts`te; bu modül SAFTIR.
//
// ⚠️ ORTAK VERİTABANI, AYRI VERİ: satırlar `uygulama_durumu` tablosunda `app = 'elifba'` ile yazılır
// ve okunurken YALNIZ `app = 'elifba'` satırları alınır (`bulutIlerleme.ts`). Endless Mum'un çiftliği,
// rekoru, yıldızı buraya GELMEZ (kullanıcı, 21 Aralık 2026: "Elifba oyununda Endless Mom'daki
// elbiseler giyilmesin").
//
// ESKİ SÜRÜM KORUMALARI (Endless Mum'daki gerekçeyle aynı):
//  1. CİHAZ BAŞINA SATIR: herkes kendi satırını yazar, kimse kimseninkini silmez.
//  2. `duzey`: bir uygulama kendi düzeyinden BÜYÜK düzeyli kaydı ALMAZ.
//  3. Bu özelliği bilmeyen sürüm buluta ne yazar ne okur.
//
// ⚠️ BİRLEŞTİRME GERİYE GÖTÜRMEZ: rekorda iyi olan, yıldızda çok olan, bölümde ileri olan kalır;
// çiftlikte (tek parça kayıt) DAHA İLERİ olan kayıt bütün olarak alınır.
// 4. Buluttan gelen kayıt yereli ezmeden önce yerelin son hâli `-bulut-yedek` anahtarında saklanır.

export const ZARF_BICIM = 1;
export interface KayitZarfi { b: number; duzey: number; t: number; veri: unknown }

export interface KayitTanimi {
  /** `uygulama_durumu.tur` — `^[a-z_]{2,40}$`. */
  tur: string;
  /** Bu kodun okuyabildiği en yüksek kayıt biçimi düzeyi. */
  duzey: number;
  /** Yereldeki kayıt (yoksa null). */
  oku(): unknown | null;
  /** Birleşik kaydı yerele yaz. */
  yaz(veri: unknown): void;
  /** Yerel ile öteki cihazlardan gelenleri birleştir. Yerel DEĞİŞMEYECEKSE `yerel`in kendisini döndür. */
  birlestir(yerel: unknown | null, gelen: readonly unknown[]): unknown | null;
}

const nesne = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
const sayi = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const jsonOku = (k: string): unknown | null => {
  try { const h = localStorage.getItem(k); return h ? JSON.parse(h) as unknown : null; } catch { return null; }
};
const olay = (ad: string) => { try { window.dispatchEvent(new Event(ad)); } catch { /* SSR */ } };

// ---- 🌾 Harf Çiftliği -----------------------------------------------------------------------
// ⚠️ Elif Ba'nın çiftlik anahtarı Endless Mum'dan taşınırken ADI DEĞİŞMEDİ: `_ciftlikMantik.ts` →
// `KAYIT_ANAHTARI = "endlessmum-ciftlik-v1"`. Ayrı alan adında (elifmim.com) durduğu için Endless
// Mum'un kaydıyla cihazda karışmaz; bulutta da `app = 'elifba'` ayırır. Bekçi: `bulutEb.test.ts`.
export const CIFTLIK_ANAHTARI = "endlessmum-ciftlik-v1";
export const CIFTLIK_YEDEK_ANAHTARI = CIFTLIK_ANAHTARI + "-deneme-yedek";
/** `_ciftlikMantik.ts` → `KAYIT_SURUM` ile AYNI olmak zorunda (bekçisi var). */
export const CIFTLIK_DUZEY = 4;

/** Çiftlik kaydı ne kadar ileride: önce deneyim (yalnız artar), sonra gün. Geçersizse null. */
export function ciftlikIlerleme(v: unknown): [number, number] | null {
  const d = nesne(v);
  // Sürüm 1 (eski cihaz) ve sonrası kabul: eski kaydı oyun açılışta göç zinciriyle çevirir (`kayitOku`).
  const s = d ? sayi(d.surum) : null;
  if (!d || s === null || !Number.isInteger(s) || s < 1 || s > CIFTLIK_DUZEY) return null;
  const gun = sayi(d.gun), xp = sayi(d.xp);
  return gun === null || xp === null ? null : [xp, gun];
}
const ileride = (a: [number, number], b: [number, number]) => a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);

/** Oyun AÇIKKEN yerele yazılmaz: oyun kaydı bellekte tutuyor, bir sonraki kayıtta üstüne yazardı. */
const acikOyunlar = new Set<string>();
export function kayitOyunuAcik(tur: string, acik: boolean) { if (acik) acikOyunlar.add(tur); else acikOyunlar.delete(tur); }
export const kayitOyunuAcikMi = (tur: string) => acikOyunlar.has(tur);

const ciftlik: KayitTanimi = {
  tur: "kayit_ciftlik",
  duzey: CIFTLIK_DUZEY,
  // Deneme senaryosu açıkken yereldeki kayıt SENARYODUR: hesaba GERÇEK kayıt (yedek) gider.
  oku: () => jsonOku(CIFTLIK_YEDEK_ANAHTARI) ?? jsonOku(CIFTLIK_ANAHTARI),
  yaz: (veri) => {
    const k = jsonOku(CIFTLIK_YEDEK_ANAHTARI) !== null ? CIFTLIK_YEDEK_ANAHTARI : CIFTLIK_ANAHTARI;
    const yeni = JSON.stringify(veri);
    try {
      const eski = localStorage.getItem(k);
      if (eski !== null && eski !== yeni) localStorage.setItem(k + "-bulut-yedek", eski);
    } catch { /* kota dolu olabilir: yedek yazılamazsa oyun durmasın */ }
    localStorage.setItem(k, yeni);
  },
  birlestir: (yerel, gelen) => {
    if (acikOyunlar.has("kayit_ciftlik")) return yerel;
    let en = yerel, enI = ciftlikIlerleme(yerel);
    for (const g of gelen) {
      const i = ciftlikIlerleme(g);
      if (i && (!enI || ileride(i, enI))) { en = g; enI = i; }
    }
    return en;
  },
};

// ---- 🏆 Rekorlar (`oyunSonucu.ts`) ----------------------------------------------------------
export const REKOR_ANAHTARI = "elifba-oyun-sonuc-v1";
type Rekor = { enIyi: number; yon: "yuksek" | "dusuk"; oynama: number; son: number; birim: string };
const rekorMu = (v: unknown): v is Rekor => {
  const r = nesne(v);
  return !!r && sayi(r.enIyi) !== null && (r.yon === "yuksek" || r.yon === "dusuk") && typeof r.birim === "string";
};
/** Oyun oyun: aynı ölçekteyse İYİ olan skor kalır; ölçek farklıysa (rekorun birimi değişmiş) yerel kalır. */
export function rekorBirlestir(yerel: unknown | null, gelen: readonly unknown[]): unknown | null {
  const y = nesne(yerel) ?? {};
  const out: Record<string, unknown> = { ...y };
  let degisti = false;
  for (const g of gelen) {
    const go = nesne(g);
    if (!go) continue;
    for (const [id, gr] of Object.entries(go)) {
      if (!rekorMu(gr)) continue;
      const yr = out[id];
      if (!rekorMu(yr)) { out[id] = gr; degisti = true; continue; }
      if (yr.yon !== gr.yon || yr.birim !== gr.birim) continue;
      const iyi = yr.yon === "yuksek" ? Math.max(yr.enIyi, gr.enIyi) : Math.min(yr.enIyi, gr.enIyi);
      const oynama = Math.max(yr.oynama || 0, gr.oynama || 0), son = Math.max(yr.son || 0, gr.son || 0);
      if (iyi !== yr.enIyi || oynama !== (yr.oynama || 0) || son !== (yr.son || 0)) {
        out[id] = { ...yr, enIyi: iyi, oynama, son }; degisti = true;
      }
    }
  }
  return degisti ? out : yerel;
}
const rekor: KayitTanimi = {
  tur: "kayit_rekor", duzey: 1,
  oku: () => jsonOku(REKOR_ANAHTARI),
  yaz: (v) => { localStorage.setItem(REKOR_ANAHTARI, JSON.stringify(v)); olay("elifba-oyun-sonuc-updated"); },
  birlestir: rekorBirlestir,
};

// ---- ⭐ Bölüm yıldızları (`bolumYildiz.ts`) + açılan bölümler (Macera · Parti · Yarış) -------
/** Sayı sözlüğü: her anahtarda BÜYÜK olan kalır (yıldız geriye gitmez, açılan bölüm kapanmaz). */
export function enBuyukBirlestir(yerel: unknown | null, gelen: readonly unknown[], tavan = Infinity): unknown | null {
  const y = nesne(yerel) ?? {};
  const out: Record<string, unknown> = { ...y };
  let degisti = false;
  for (const g of gelen) {
    const go = nesne(g);
    if (!go) continue;
    for (const [k, v] of Object.entries(go)) {
      const n = sayi(v);
      if (n === null || n < 0 || n > tavan) continue;
      if (n > (sayi(out[k]) ?? -Infinity)) { out[k] = n; degisti = true; }
    }
  }
  return degisti ? out : yerel;
}
export const YILDIZ_ANAHTARI = "elifba-bolum-yildiz-v1";
const yildiz: KayitTanimi = {
  tur: "kayit_yildiz", duzey: 1,
  oku: () => jsonOku(YILDIZ_ANAHTARI),
  yaz: (v) => { localStorage.setItem(YILDIZ_ANAHTARI, JSON.stringify(v)); olay("elifba-bolum-yildiz-updated"); },
  birlestir: (y, g) => enBuyukBirlestir(y, g, 3),
};

/** Açılan bölüm numaraları: oyunların kendi anahtarları (düz sayı dizgisi). */
export const BOLUM_ANAHTARLARI: Record<string, string> = {
  platform: "elifba-platform-progress-v1",
  party: "elifba-party-progress-v1",
  kart: "elifba-kart-progress-v1",
};
const bolum: KayitTanimi = {
  tur: "kayit_bolum", duzey: 1,
  oku: () => {
    const out: Record<string, number> = {};
    for (const [oyun, k] of Object.entries(BOLUM_ANAHTARLARI)) {
      try { const n = parseInt(localStorage.getItem(k) || "", 10); if (Number.isFinite(n) && n > 1) out[oyun] = n; } catch { /* */ }
    }
    return Object.keys(out).length ? out : null;
  },
  yaz: (v) => {
    const o = nesne(v) ?? {};
    for (const [oyun, k] of Object.entries(BOLUM_ANAHTARLARI)) {
      const n = sayi(o[oyun]);
      if (n !== null && n >= 1) localStorage.setItem(k, String(Math.floor(n)));
    }
  },
  birlestir: (y, g) => enBuyukBirlestir(y, g, 99),
};

export const KAYIT_TANIMLARI: readonly KayitTanimi[] = [ciftlik, rekor, yildiz, bolum];

/**
 * Hesaba eşitlenen oyun kayıtlarının YEREL anahtarları (Elif Ba'ya özgü ek). Paylaşılan cihazda "Ayrı tut"
 * ve "Elif Ba verisini sil" bunları temizler (`yerelSahip.ts`). Çiftliğin bulut yedeği de: başka hesabın
 * kaydı bir sonraki çocuğa kalmasın.
 */
export const YEREL_KAYIT_ANAHTARLARI: readonly string[] = [
  CIFTLIK_ANAHTARI, CIFTLIK_YEDEK_ANAHTARI, CIFTLIK_ANAHTARI + "-bulut-yedek", CIFTLIK_YEDEK_ANAHTARI + "-bulut-yedek",
  REKOR_ANAHTARI, YILDIZ_ANAHTARI, ...Object.values(BOLUM_ANAHTARLARI),
];

// ---- Zarf ve akış -----------------------------------------------------------------------------
export function zarfla(t: KayitTanimi, veri: unknown, simdi = Date.now()): KayitZarfi {
  return { b: ZARF_BICIM, duzey: t.duzey, t: simdi, veri };
}
/** Gelen satır bu kodun alabileceği bir kayıt mı? Değilse null (yeni sürümün kaydı, bozuk satır). */
export function zarfAc(t: KayitTanimi, v: unknown): unknown | null {
  const z = nesne(v);
  if (!z || z.b !== ZARF_BICIM) return null;
  const d = sayi(z.duzey);
  if (d === null || d > t.duzey) return null;
  return z.veri ?? null;
}

/**
 * Bir tanım için: öteki cihazlardan gelen zarfları yerelle birleştir. Yerel değiştiyse yazar.
 * Döner: yerel değişti mi.
 */
export function kayitUygula(t: KayitTanimi, zarflar: readonly unknown[]): boolean {
  const gelen = zarflar.map((z) => zarfAc(t, z)).filter((v) => v !== null);
  if (!gelen.length) return false;
  const yerel = t.oku();
  const yeni = t.birlestir(yerel, gelen);
  if (yeni === yerel || yeni === null) return false;
  if (JSON.stringify(yeni) === JSON.stringify(yerel)) return false;
  try { t.yaz(yeni); } catch { return false; }
  return true;
}

/** Testler için. */
export function __kayitSifirla() { acikOyunlar.clear(); }
