// 🧱 SURVIVAL'A GÖRÜNÜŞ ("Doğada Elifbâ") — Elif Ba'nın KENDİ dolabında giyilen kıyafetin rengi Survival'ın karakterine
// geçer (21 Aralık 2026). Survival ayrı depodaki hazır pakettir (`public/games/survival-academy/`, aynı kökenli iframe);
// sözleşme: bu uygulama küçük bir JSON'u localStorage'a yazar, Survival açılışta ve `storage` olayıyla okur. Biçimin tek
// tanımı Survival deposunda: `blok-dunyasi/docs/bulut-ilerleme.md` → "Ev sahibinin görünüşü".
//
// 🧕 HASSASİYET: çocuğun karakteri Elif ise kayda `karakter` yazılır; `karakter`i tanıyan Survival sürümü onu başörtülü, uzun kollu ve
// etekli çizer (22 Aralık 2026; örtünün rengi dolapta giyilen örtüdür). Mim'de `karakter` YAZILMAZ: yalnız kıyafet rengi geçer (üst →
// tişört ve kol, alt → pantolon). Saç, saç rengi, başlık ve sırt HİÇ yazılmaz. ⚠️ BU DEPODAKİ PAKET
// (`public/games/survival-academy`, 23 Aralık 2026) `karakter`i henüz TANIMAZ: Elif seçiliyken de iki renkli, kısa saçlı kâşifi çizer (yeni paket gelince düzelir). Survival "elifba" kaydından yalnız bunları alır ve kendi kayıtlı görünüşünü (uzun saç, kanat, pelerin olabilir) bu kipte hiç kullanmaz. Endless Mum'un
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
  /** Pantolon (Elif'te eteğin ya da şalvarın rengi; uzun tunikte etek ucunun koyu tonu). */
  alt: string;
  /**
   * Yalnız Elif'te: başörtüsünün rengi, örtünün biçimi ("omuz" = etekli, "dolama" = tunikli) ve giysinin hâli (23 Aralık 2026):
   * "uzunTunik" (bileğe iner, pantolon yok), "salvar" (tunik + bol şalvar), "etek" (üst + uzun etek). Alanı tanıyan ama
   * `giysi`yi bilmeyen Survival sürümü `bicim`e göre çizer; bu depodaki bugünkü paket `karakter`in tamamını görmezden gelir.
   */
  karakter?: { kim: "elif"; ortu: string; bicim: "omuz" | "dolama"; giysi: "uzunTunik" | "salvar" | "etek" };
}

const renk = (n: number) => "#" + (Math.max(0, Math.min(0xffffff, Math.floor(n))) >>> 0).toString(16).padStart(6, "0");

/** Saf: oyunda görünen tanımdan Survival kaydı — iki kıyafet rengi, Elif'te (örtüsü olan tek karakter) bir de `karakter`. */
export function survivalGorunusKaydi(t: PartiKarakterTanim): SurvivalGorunusKaydi {
  const k: SurvivalGorunusKaydi = { v: 1, ev: "elifba", ust: renk(t.ust), alt: renk(t.alt) };
  if (t.basortu !== undefined) {
    k.karakter = { kim: "elif", ortu: renk(t.basortu), bicim: t.tunik ? "dolama" : "omuz", giysi: !t.tunik ? "etek" : t.uzunTunik ? "uzunTunik" : "salvar" };
  }
  return k;
}

/** Bu çocuğun Elif Ba dolabındaki kıyafetini Survival için yazar. Yazılamazsa sessiz geçer (Survival varsayılanla açılır). */
export function survivalGorunusunuYaz(): void {
  try {
    const metin = JSON.stringify(survivalGorunusKaydi(oyuncuKarakteri()));
    if (localStorage.getItem(SURVIVAL_GORUNUS_ANAHTARI) !== metin) localStorage.setItem(SURVIVAL_GORUNUS_ANAHTARI, metin);
  } catch { /* depolama kapalı */ }
}
