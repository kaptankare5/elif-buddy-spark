// 👪 PAYLAŞILAN CİHAZ — girişte cihazdaki Elif Ba verisi kimin? (21 Aralık 2026)
//
// Ortak sözleşme, "İstemci akışı 2" (plan-2026-12-21-kayit-ve-hesap.md):
//   Girişte yerel veri: sahibi yok (misafir) → hesaba eklenir. Sahibi BAŞKA hesap → veliye sorulur:
//   "Bu hesaba ekle" / "Ayrı tut" (ayrı tut: yereldeki eski hesabın verisi bulutta tam ise yerel
//   temizlenir, yeni hesabınki buluttan gelir; bulutta eksik varsa önce gönderilir, internet yoksa
//   beklenir; veri asla sessizce kaybolmaz).
//
// NASIL:
//  · Sahip + "bulutta tam" özeti `bulutIlerleme.ts` → `SAHIP_ANAHTARI`. Her başarılı eşitlemede özet
//    yenilenir; çıkıştan önce `cikisOncesiGonder()` bir kez daha eşitler.
//  · Başka hesap girince eşitleme BAŞLAMAZ (yoksa eski hesabın verisi yeni hesaba karışırdı); karar
//    bekler (`bekleyenKarar`), ekranı `HesapSahibiSorusu` çizer.
//  · "Ayrı tut" ancak özet TAMSA yereli temizler. Değilse yerel olduğu gibi kalır, veliye eski hesapla
//    girip göndermesi söylenir (yeni hesap eski hesabın bulutuna yazamaz — oturum yok).
//  · Temizlenen yalnız HESABA EŞİTLENEN veridir (kartlar, konu bayrakları, oyun kayıtları). Dolap, seri,
//    bahçe gibi buluta hiç gitmeyen cihaz verisi silinmez: silinseydi hiçbir yerde kalmazdı.
import {
  bulutKullanici, kendiSatiriniOku, sahibiYaz, yerelOzet, yerelSahibi, yerelVeriVar, YERLESIM_KEY,
} from "@/lib/bulutIlerleme";
import { YEREL_KAYIT_ANAHTARLARI } from "@/lib/bulutKayit";
import { sahipSorusunuAc } from "@/lib/sahipSorusu";

export type GirisKarari = { tur: "esitle" } | { tur: "sor"; tam: boolean };

/** Bu hesapla giriş yapılınca ne olacak? (saf karar; hiçbir şey yazmaz) */
export function girisKarari(uid: string): GirisKarari {
  const s = yerelSahibi();
  if (!s || s.uid === uid) return { tur: "esitle" };
  // Cihazda korunacak bir şey yoksa sormaya gerek yok.
  if (!yerelVeriVar()) return { tur: "esitle" };
  // Hesaba sığmayan kayıt yalnız bu cihazdadır: "tam" sayılmaz, "Ayrı tut" onu silmez.
  return { tur: "sor", tam: s.ozet !== null && s.ozet === yerelOzet() && !s.sigmayan?.length };
}

/** Yereldeki veriyi bu hesaba bağla ve eşitlemeyi başlat (misafir veri ya da veli "Bu hesaba ekle" dedi). */
export function hesabaBagla(uid: string) {
  // Cihazdaki verinin sahibi değişiyor: bu hesabın bu cihazdaki eski satırları (yerelde yok) bir kez okunsun.
  if (yerelSahibi()?.uid !== uid) kendiSatiriniOku();
  sahibiYaz({ uid, ozet: null });
  kararTemizle();
  bulutKullanici(uid);
}

/**
 * Hesaba eşitlenen yerel Elif Ba verisini (misafir/veli kapsamı) sil. Öğrenci profilleri (Hoca Modu)
 * buluta hiç gitmediği için dokunulmaz: öğrencinin kartları `-student-<id>`, oyun kayıtları
 * `-ogrenci-<id>` anahtarındadır (`ogrenciAnahtari.ts`), burada yalnız ANA anahtarlar silinir.
 */
export function eslenenYereliTemizle() {
  kendiSatiriniOku();
  const sil = (k: string) => { try { localStorage.removeItem(k); } catch { /* */ } };
  for (const ns of ["quiz", "games"]) { sil(`elifba-srs-${ns}-guest-v1`); sil(`elifba-srs-${ns}-v1`); }
  sil(YERLESIM_KEY);
  for (const k of YEREL_KAYIT_ANAHTARLARI) sil(k);
  for (const ad of [
    "elifba-srs-quiz-updated", "elifba-srs-games-updated", "elifba-progress-updated",
    "elifba-placement-updated", "elifba-oyun-sonuc-updated", "elifba-bolum-yildiz-updated",
  ]) { try { window.dispatchEvent(new Event(ad)); } catch { /* */ } }
}

/**
 * "Ayrı tut": eski hesabın verisi bulutta TAMSA yereli temizle, yeni hesabın verisi buluttan gelsin.
 * Tam değilse HİÇBİR ŞEY yapılmaz (`false`): veri sessizce kaybolmaz.
 */
export function ayriTut(uid: string): boolean {
  const k = girisKarari(uid);
  if (k.tur === "sor" && !k.tam) return false;
  if (k.tur === "sor") eslenenYereliTemizle();
  hesabaBagla(uid);
  return true;
}

// ---- Bekleyen karar (ekran bunu dinler) -------------------------------------------------------
export interface BekleyenKarar { uid: string; tam: boolean }
let _bekleyen: BekleyenKarar | null = null;
const dinleyiciler = new Set<() => void>();
export function bekleyenKarar(): BekleyenKarar | null { return _bekleyen; }
/** Yeni karar (yeni giriş): "Şimdilik sonra" ertelemesi sıfırlanır, soru yeniden çıkar. */
export function kararBekle(uid: string, tam: boolean) { _bekleyen = { uid, tam }; sahipSorusunuAc(); dinleyiciler.forEach((f) => f()); }
/**
 * Soru açıkken (ya da "Şimdilik sonra" sonrası) cihazda oynandıysa "Ayrı tut" artık yereli silemez:
 * `tam`ı şimdiki yerele göre tazele (üçüncü denetim; Endless Mum `sahipCatismasiniTazele` ile aynı).
 * Değiştiyse haber verir.
 */
export function kararTazele() {
  if (!_bekleyen) return;
  const k = girisKarari(_bekleyen.uid);
  const tam = k.tur === "sor" ? k.tam : true;
  if (tam !== _bekleyen.tam) { _bekleyen = { ..._bekleyen, tam }; dinleyiciler.forEach((f) => f()); }
}
export function kararTemizle() { if (_bekleyen) { _bekleyen = null; dinleyiciler.forEach((f) => f()); } }
export function kararDinle(f: () => void): () => void { dinleyiciler.add(f); return () => { dinleyiciler.delete(f); }; }

/**
 * Giriş/çıkış anında çağrılır (`useAuth`). Hesap değişmediyse ya da veri misafirse doğrudan eşitler;
 * başka hesabın verisi varsa eşitlemeyi BAŞLATMAZ, veliye sorulacak kararı kurar.
 */
export function oturumDegisti(uid: string | null) {
  if (!uid) { kararTemizle(); bulutKullanici(null); return; }
  const k = girisKarari(uid);
  if (k.tur === "esitle") hesabaBagla(uid);
  else { bulutKullanici(null); kararBekle(uid, k.tam); }
}
