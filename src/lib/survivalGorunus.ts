// 🧱 SURVIVAL'A GÖRÜNÜŞ ("Doğada Elifbâ") — Elif Ba'nın KENDİ dolabında giyilen kıyafetin rengi Survival'ın karakterine
// geçer (21 Aralık 2026). Survival ayrı depodaki hazır pakettir (`public/games/survival-academy/`, aynı kökenli iframe);
// sözleşme: bu uygulama küçük bir JSON'u localStorage'a yazar, Survival açılışta ve `storage` olayıyla okur. Biçimin tek
// tanımı Survival deposunda: `blok-dunyasi/docs/bulut-ilerleme.md` → "Ev sahibinin görünüşü".
//
// 🧕 HASSASİYET: Survival'ın karakter kurucusu başörtüsü çizemez. Bu yüzden Elif Ba YALNIZ kıyafet rengini yazar (üst →
// tişört ve kol, alt → pantolon); saç, saç rengi, başlık ve sırt HİÇ yazılmaz. Survival da "elifba" kaydından yalnız bu iki
// rengi alır ve kendi kayıtlı görünüşünü (uzun saç, kanat, pelerin olabilir) bu kipte hiç kullanmaz. Endless Mum'un
// dolabı bu dosyaya hiç girmez (kullanıcının kesin kuralı: Elif Ba'da Endless Mum'un elbiseleri giyilmez).
// İkinci kilit: kabuk oyunu `index.html?ev=elifba` ile açar; Survival bu işaretle "elifba" olmayan kaydı (aynı kökende
// kalmış bir Endless Mum kaydı, ör. geliştirmede ikisi de localhost:8080) hiç okumaz, varsayılan karakterle açılır.
import type { PartiKarakterTanim } from "@/pages/games/_partiKarakter";
import { oyuncuKarakteri } from "@/lib/dolap";

/** Survival'ın okuduğu anahtar (Endless Mum da aynı adı kendi kökeninde yazar). Değişirse Survival'da da değişir. */
export const SURVIVAL_GORUNUS_ANAHTARI = "survival-ev-gorunus-v1";

export interface SurvivalGorunusKaydi {
  v: 1;
  ev: "elifba";
  /** Tişört ve kol. */
  ust: string;
  /** Pantolon (Elif'te eteğin rengi). */
  alt: string;
}

const renk = (n: number) => "#" + (Math.max(0, Math.min(0xffffff, Math.floor(n))) >>> 0).toString(16).padStart(6, "0");

/** Saf: oyunda görünen tanımdan Survival kaydı — yalnız iki kıyafet rengi. */
export function survivalGorunusKaydi(t: PartiKarakterTanim): SurvivalGorunusKaydi {
  return { v: 1, ev: "elifba", ust: renk(t.ust), alt: renk(t.alt) };
}

/** Bu çocuğun Elif Ba dolabındaki kıyafetini Survival için yazar. Yazılamazsa sessiz geçer (Survival varsayılanla açılır). */
export function survivalGorunusunuYaz(): void {
  try {
    const metin = JSON.stringify(survivalGorunusKaydi(oyuncuKarakteri()));
    if (localStorage.getItem(SURVIVAL_GORUNUS_ANAHTARI) !== metin) localStorage.setItem(SURVIVAL_GORUNUS_ANAHTARI, metin);
  } catch { /* depolama kapalı */ }
}
