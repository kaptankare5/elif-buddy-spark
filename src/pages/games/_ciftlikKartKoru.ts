/**
 * 🪧 HARF KARTINI KORUMA (26 Aralık 2026; saf hesap, React ve three yok). Kartlı soru açıkken harfin, noktasının ve harekesinin
 * üstüne hiçbir şey binmez: 🧺 simgesi seçili karttaki ب'nin noktasını örtüyordu. Sahnedeki işaretler (hedef simgesi, ok) soru
 * boyunca gizlidir ve kartlar en son çizilir (`_ciftlikSahne.ts` → `KART_SIRASI`); tuvalin ÜSTÜNDEKİ uçan yazı, ödül resmi ve
 * ritim çubuğu buradan yer alır. Boş yer yoksa çizilmez (sonucu soru bandı zaten söyler). Bekçi: `ciftlikKartKoru.test.tsx`.
 */
import type { EkranKutusu } from "./_ciftlikGorunurluk";

export interface Nokta { x: number; y: number }
export const KART_KORU = {
  /** Kartla arada kalan boşluk (px): kamera o sırada biraz kayabilir. */
  pay: 14,
  /** Uçan yazı (`.ciftlik-ucan`): bir harfin en çok eni, doğduğu noktanın üstünde ve altında kapladığı yer (px). */
  yaziHarfEn: 11, yaziUst: 78, yaziAlt: 26,
  /** Ödül resmi (`.ciftlik-odul`): yarı eni, doğarken yukarı sıçraması, kopyaların arası (px). */
  odulYari: 26, odulUst: 72, odulAra: 24,
  /** Ritim çubuğu (yazısıyla) noktanın üstünde: yarı eni ve boyu (px). */
  ritimYari: 84, ritimBoy: 50,
} as const;

export const kutularKesisir = (a: EkranKutusu, b: EkranKutusu) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

/** Kart resminde harfin kapladığı orta bölgenin yarısı (kart boyuna göre; `kartResmi` kenarda %16 bırakır, pay ile). */
const HARF_YARI = 0.38;
/**
 * Yan yana kartlarda bir kartın boyu en çok ne olabilir: `boy` istenen, `durgun` kartların olağan boyu, `aralar` öbür kartların
 * ekrandaki uzaklığı (blok). Kart komşusunun harf bölgesine girmez; kartlar çok yakınsa hepsi birlikte küçülür.
 */
export function kartBoySiniri(boy: number, durgun: number, aralar: readonly number[]): number {
  const komsu = (d: number) => Math.min(durgun * 1.05, d / (0.5 + HARF_YARI));
  return aralar.map((d) => Math.max(0.2, d * 0.97 - 0.1)).reduce((b, d) => Math.min(b, (d - HARF_YARI * komsu(d)) / 0.5), boy);   // pay: kartların sallanması ve perspektif
}

/** Uçan yazının yükselirken süpürdüğü kutu. */
export function yaziKutusu(p: Nokta, metin: string): EkranKutusu {
  const harf = [...metin].reduce((n, c) => n + (c.codePointAt(0)! > 0x2000 ? 2 : 1), 0), yari = Math.max(24, (harf * KART_KORU.yaziHarfEn * 1.15) / 2);   // resimli simge iki harf eni
  return { x0: p.x - yari, y0: p.y - KART_KORU.yaziUst, x1: p.x + yari, y1: p.y + KART_KORU.yaziAlt };
}
export const ritimKutusu = (p: Nokta): EkranKutusu => ({ x0: p.x - KART_KORU.ritimYari, y0: p.y - KART_KORU.ritimBoy, x1: p.x + KART_KORU.ritimYari, y1: p.y });
/** Ödül resimlerinin yolu: doğduğu yerde sıçrar, sonra hedefe düz uçar (kopyalar yan yana). */
export function odulKutulari(p: Nokta, hedef: Nokta, adet: number): EkranKutusu[] {
  const r = KART_KORU.odulYari, yan = r + ((adet - 1) / 2) * KART_KORU.odulAra;
  const out: EkranKutusu[] = [{ x0: p.x - yan, y0: p.y - KART_KORU.odulUst, x1: p.x + yan, y1: p.y + r }];
  for (let i = 1; i <= 24; i++) {
    const u = i / 24, x = p.x + (hedef.x - p.x) * u, y = p.y - r + (hedef.y - p.y + r) * u, e = r + (yan - r) * (1 - u);
    out.push({ x0: x - e, y0: y - r, x1: x + e, y1: y + r });
  }
  return out;
}

/** Ekrandaki uçan yazının ya da ödül resminin (stilindeki yerden) kapladığı kutular. */
export function ucanKutulari(e: HTMLElement): EkranKutusu[] {
  const n = (ad: string) => parseFloat(e.style.getPropertyValue(ad)) || 0, p = { x: n("left"), y: n("top") };
  return e.classList.contains("ciftlik-odul") ? odulKutulari(p, { x: p.x + n("--dx"), y: p.y + n("--dy") }, 1) : e.classList.contains("ciftlik-ucan") ? [yaziKutusu(p, e.textContent ?? "")] : [];
}
/** Yeri seçildikten sonra kamera kaydıysa ya da soru o havadayken açıldıysa: karta binen yazı ve ödül gizlenir (kare başına). */
export function kartaBineniGizle(kaplar: ReadonlyArray<HTMLElement | null>, kartlar: readonly EkranKutusu[]) {
  for (const kap of kaplar) for (const e of kap?.children ?? []) {
    if (e instanceof HTMLElement && e.style.visibility !== "hidden" && ucanKutulari(e).some((a) => kartlar.some((k) => kutularKesisir(a, k)))) e.style.visibility = "hidden";
  }
}

/**
 * `p`ye en yakın, kartlara değmeyen yer: `alan` bir noktada çizilecek şeyin kapladığı kutular. Kart yoksa ya da değmiyorsa `p`
 * aynen döner; hiçbir yer boş değilse null (çizilmez).
 */
export function kartsizYer(p: Nokta, alan: (q: Nokta) => EkranKutusu[], kartlar: readonly EkranKutusu[], en: number, boy: number): Nokta | null {
  const P = KART_KORU.pay, genis = kartlar.map((k) => ({ x0: k.x0 - P, y0: k.y0 - P, x1: k.x1 + P, y1: k.y1 + P }));
  const bos = (q: Nokta) => !alan(q).some((a) => genis.some((k) => kutularKesisir(a, k)));
  if (bos(p)) return p;
  const ilk = alan(p)[0], sol = p.x - ilk.x0, sag = ilk.x1 - p.x, ust = p.y - ilk.y0, alt = ilk.y1 - p.y;
  const xler = [p.x, ...genis.flatMap((k) => [k.x0 - sag - 1, k.x1 + sol + 1])], yler = [p.y, ...genis.flatMap((k) => [k.y1 + ust + 1, k.y0 - alt - 1])];
  let sec: Nokta | null = null, enD = Infinity;
  for (const x of xler) for (const y of yler) {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d >= enD || x - sol < 0 || x + sag > en || y - ust < 0 || y + alt > boy || !bos({ x, y })) continue;
    sec = { x, y }; enD = d;
  }
  return sec;
}
