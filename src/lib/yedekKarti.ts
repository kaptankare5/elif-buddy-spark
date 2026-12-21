// ☁️ YEDEK KARTI — "İlerlemen kaybolmasın" (21 Aralık 2026).
//
// Kullanıcı kararı (önceki tur, onaylandı — plan-2026-12-21-kayit-ve-hesap.md): hesap ZORUNLU DEĞİL;
// birkaç oyun bitince oyun SONUNDA veliye küçük kart "İlerlemen kaybolmasın" [Sonra] [Google ile
// yedekle]; düğme veli kapısından geçer; "Sonra" → birkaç gün sonra yeniden, en çok 3 kez; Ayarlar'da
// "Yedekle" hep durur. OYUNUN ORTASINDA ASLA ÇIKMAZ.
//
// Nasıl "oyun sonunda": sayaç oyunların ortak bitiş kaydından (`oyunSonucu.ts` → olay) beslenir; kart
// yalnız bir oyun BİTTİKTEN sonra ve yalnız oyun DIŞI sayfada (ana sayfa, oyun listesi) çizilir. Oyun
// sayfasında, testte, kartlarda hiçbir zaman.
// Karar saf işlevdir (`kartGosterilsinMi`); bekçi `yedekKarti.test.ts`.

export const YEDEK_KARTI_ANAHTARI = "elifba-yedek-karti-v1";
/** Kaç oyun bitince ilk kez çıkar. */
export const GEREKEN_OYUN = 3;
/** "Sonra" denince kaç gün sonra yeniden çıkar. */
export const ERTELEME_GUN = 3;
/** En çok kaç kez gösterilir ("Sonra" sayısı). */
export const EN_COK_GOSTERIM = 3;
/**
 * Kart hiç dokunulmadan bu kadar AYRI GÜN görüldüyse bir sonraki gösterimde "Sonra" sayılır (denetim,
 * 21 Aralık 2026: dokunulmayan kart her açılışta sonsuza dek çıkıyordu). Aynı gün kaç açılış olsa bir sayılır.
 */
export const KENDILIGINDEN_SONRA_GUN = 3;
/** Kartın çıkabileceği sayfalar: oyunun dışı, çocuğun bir işin ortasında olmadığı yerler. */
export const KART_SAYFALARI: readonly string[] = ["/", "/oyunlar"];

export interface YedekKartiDurum {
  /** Hesapsızken biten oyun sayısı. */
  biten: number;
  /** Kaç kez "Sonra" dendi. */
  sonraSayisi: number;
  /** Son "Sonra" anı (ms). */
  sonErteleme: number | null;
  /** Son gösterimden (ya da ertelemeden) beri bir oyun bitti mi — kart oyun bitince çıkar, açılışta değil. */
  oyunBitti: boolean;
  /** Son "Sonra"dan beri kartın görüldüğü ayrı gün sayısı. */
  gosterimGun: number;
  /** Kartın en son görüldüğü gün (yerel takvim, `YYYY-M-D`). */
  sonGosterimGunu: string | null;
}
const BOS: YedekKartiDurum = { biten: 0, sonraSayisi: 0, sonErteleme: null, oyunBitti: false, gosterimGun: 0, sonGosterimGunu: null };

export function yedekKartiOku(): YedekKartiDurum {
  try {
    const v = JSON.parse(localStorage.getItem(YEDEK_KARTI_ANAHTARI) || "null") as Partial<YedekKartiDurum> | null;
    if (!v || typeof v !== "object") return { ...BOS };
    const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? x : 0);
    return {
      biten: n(v.biten), sonraSayisi: n(v.sonraSayisi),
      sonErteleme: typeof v.sonErteleme === "number" && Number.isFinite(v.sonErteleme) ? v.sonErteleme : null,
      oyunBitti: v.oyunBitti === true,
      gosterimGun: n(v.gosterimGun),
      sonGosterimGunu: typeof v.sonGosterimGunu === "string" ? v.sonGosterimGunu : null,
    };
  } catch { return { ...BOS }; }
}
function yaz(d: YedekKartiDurum) { try { localStorage.setItem(YEDEK_KARTI_ANAHTARI, JSON.stringify(d)); } catch { /* */ } }

/** Hesapsızken bir oyun bitti. */
export function yedekKartiOyunBitti(): YedekKartiDurum {
  const d = yedekKartiOku();
  const yeni = { ...d, biten: d.biten + 1, oyunBitti: true };
  yaz(yeni);
  return yeni;
}

/** Veli "Sonra" dedi. */
export function yedekKartiSonra(simdi = Date.now()): YedekKartiDurum {
  const d = yedekKartiOku();
  const yeni = { ...d, sonraSayisi: d.sonraSayisi + 1, sonErteleme: simdi, oyunBitti: false, gosterimGun: 0, sonGosterimGunu: null };
  yaz(yeni);
  return yeni;
}

const gunAdi = (ms: number) => { const t = new Date(ms); return `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`; };
/**
 * Kart ekranda göründü (dokunulmadan). Gün başına bir kez sayar; `KENDILIGINDEN_SONRA_GUN` ayrı gün
 * görüldükten sonraki ilk gösterimde "Sonra" sayılır ve kart kalkar. Değişmediyse aynı nesneyi döndürür.
 */
export function yedekKartiGosterildi(simdi = Date.now()): YedekKartiDurum {
  const d = yedekKartiOku();
  const gun = gunAdi(simdi);
  if (d.sonGosterimGunu === gun) return d;
  if (d.gosterimGun >= KENDILIGINDEN_SONRA_GUN) return yedekKartiSonra(simdi);
  const yeni = { ...d, gosterimGun: d.gosterimGun + 1, sonGosterimGunu: gun };
  yaz(yeni);
  return yeni;
}

export interface KartBaglami {
  girisli: boolean;
  /** Hoca Modu öğrencisi seçili mi (öğrenci verisi hesaba gitmez; kart cihaz sahibine). */
  ogrenci: boolean;
  /** Şu anki sayfa yolu. */
  yol: string;
  simdi: number;
}

/** Kart şimdi çizilsin mi? (saf) */
export function kartGosterilsinMi(d: YedekKartiDurum, b: KartBaglami): boolean {
  if (b.girisli || b.ogrenci) return false;
  if (!KART_SAYFALARI.includes(b.yol)) return false;
  if (!d.oyunBitti || d.biten < GEREKEN_OYUN) return false;
  if (d.sonraSayisi >= EN_COK_GOSTERIM) return false;
  if (d.sonErteleme !== null && b.simdi - d.sonErteleme < ERTELEME_GUN * 86_400_000) return false;
  return true;
}
