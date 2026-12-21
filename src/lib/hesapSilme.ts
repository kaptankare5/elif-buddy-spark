// 🗑️ HESAPTAN SİLME — üç seçenek (21 Aralık 2026).
//
// Kullanıcı: *"hesabı silerken iki uygulama ilerlemesi birden silinmesin ya. İsteyene hangisini sileceği
// yazılsın."* → yalnız Elif Ba verisi · yalnız Endless Mum verisi · hesabın tamamı.
//
// Sunucu tarafı Endless Mum deposunda yazılıyor (`supabase/hesap-ve-silme.sql` →
// `public.uygulama_verisini_sil(_app)`, Edge Function `hesap-sil`) ve CANLIYA HENÜZ KURULMADI. Çağrı
// başarısızsa ekran dürüstçe hata söyler ve cihazdaki veriye DOKUNULMAZ (yarım silme yok).
//
// ⚠️ Elif Ba verisi silinince cihazdaki eşitlenen Elif Ba verisi de silinir: silinmezse bir sonraki
// eşitleme hepsini hesaba GERİ yazardı. Eşitleme silme boyunca durur (`bulutSilinirken`).
import { bulutDurumu, bulutIstemcisi, bulutKullanici, bulutSilinirken, sahibiYaz } from "@/lib/bulutIlerleme";
import { eslenenYereliTemizle } from "@/lib/yerelSahip";

export type SilinecekUygulama = "elifba" | "endlessmum";
/** `ok` false ise `hata` (sunucunun ham iletisi) ve `kurulmamis` (sunucuda işlev yok) dolu. */
export interface SilmeSonucu { ok: boolean; hata?: string; kurulmamis?: boolean }

/** Sunucuda işlev/fonksiyon hiç yok mu (henüz kurulmadı)? */
export function kurulmamisMi(mesaj: string): boolean {
  return /could not find the function|PGRST202|42883|does not exist|not found|404|FunctionsHttpError/i.test(mesaj);
}
const hataMetni = (e: unknown): string => {
  if (!e) return "bilinmeyen hata";
  if (e instanceof Error) return `${e.name === "Error" ? "" : e.name + ": "}${e.message}`;
  if (typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return String(e);
};
const basarisiz = (e: unknown): SilmeSonucu => { const hata = hataMetni(e); return { ok: false, hata, kurulmamis: kurulmamisMi(hata) }; };

/** Yalnız bir uygulamanın hesaptaki verisini sil. Hesap durur. */
export async function uygulamaVerisiniSil(app: SilinecekUygulama): Promise<SilmeSonucu> {
  if (!bulutDurumu().uid) return { ok: false, hata: "giriş yok", kurulmamis: false };
  const calistir = async (): Promise<SilmeSonucu> => {
    try {
      const sb = await bulutIstemcisi();
      const { error } = await sb.rpc("uygulama_verisini_sil", { _app: app });
      if (error) return basarisiz(error);
      if (app === "elifba") eslenenYereliTemizle();
      return { ok: true };
    } catch (e) { return basarisiz(e); }
  };
  // Endless Mum'un verisi silinirken Elif Ba'nın eşitlemesinin durmasına gerek yok.
  return app === "elifba" ? bulutSilinirken(calistir) : calistir();
}

/**
 * Hesabın tamamını sil (iki uygulamanın verisi + hesap). Başarılıysa cihazdaki eşitlenen Elif Ba
 * verisi de silinir ve oturum bu cihazda kapanır.
 */
export async function hesabiTamamenSil(): Promise<SilmeSonucu> {
  if (!bulutDurumu().uid) return { ok: false, hata: "giriş yok", kurulmamis: false };
  return bulutSilinirken(async () => {
    try {
      const sb = await bulutIstemcisi();
      if (!sb.functions) return { ok: false, hata: "Edge Function istemcisi yok", kurulmamis: true };
      const { error } = await sb.functions.invoke("hesap-sil", { method: "POST" });
      if (error) return basarisiz(error);
      eslenenYereliTemizle();
      sahibiYaz(null);
      bulutKullanici(null);
      // Hesap sunucuda yok: oturumu yalnız bu cihazda kapat (sunucuya çıkış isteği boşuna).
      try { await sb.auth?.signOut({ scope: "local" }); } catch { /* */ }
      return { ok: true };
    } catch (e) { return basarisiz(e); }
  });
}
