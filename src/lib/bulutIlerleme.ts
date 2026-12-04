// ☁️ ORTAK İLERLEME — Elif Ba'da KAPALI (Harf Çiftliği için Endless Mum'dan alınan tek giriş).
//
// Endless Mum'da bu modül öğrenme ilerlemesini (`srs_entries`), soru temposunu ve oyun kayıtlarını
// (`uygulama_durumu`, tur = "kayit_…") ortak Supabase'e eşitliyor. Elif Ba'da bu altyapı yok
// (giriş yapan veliye bağlı eşitleme, `bulutKayit.ts`, tablo kurulumu) ve `huni.ts` de kapalı.
// Taşınan oyun yalnız `bulutKayitOyunu`nu çağırıyor; burada HİÇBİR ŞEY BULUTA YAZILMAZ — kayıt
// yalnız cihazda (localStorage) durur. Açılırsa uygulama adı `UYGULAMA` ("elifba") olmak zorunda;
// 'endlessmum' varsayılanına düşmemeli (ortak veritabanı).
import { UYGULAMA } from "@/lib/analytics";

/** Satırların `app` sütunu olurdu — Elif Ba'da sabit. */
export function bulutUygulamaAdi(): string { return UYGULAMA; }

/** Oyun açık/kapalı bildirimi (Endless Mum'da açık oyunun kaydı buluttan ezilmesin diye). Burada etkisiz. */
export function bulutKayitOyunu(_tur: string, _acik: boolean): void { /* bulut kapalı */ }
