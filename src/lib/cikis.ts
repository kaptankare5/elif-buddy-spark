// 🚪 ÇIKIŞ — yalnız bu cihazda, internet olmasa da. Endless Mum'daki `src/lib/cikis.ts`in kopyası
// (denetim 2, 21 Aralık 2026).
//
// ⚠️ Kapsam "local": supabase-js'in varsayılanı "global" hesabın BÜTÜN oturumlarını kapatır; hesap Endless
// Mum ile ortak olduğu için Elif Ba'dan çıkmak oradaki oturumu da düşürürdü.
// ⚠️ Çevrimdışı: auth-js önce sunucuya "çıkıyorum" der; ulaşamazsa hata DÖNDÜRÜR ve yerel oturumu SİLMEZ
// (yalnız 401/403/404'ü yok sayar). Eskiden hata okunmuyordu: veli "Çık"a basıyor, hiçbir şey olmuyordu
// ("Yine de çık" dahil). Hata gelirse oturum yalnız bu cihazda kapatılır; sunucudaki oturum kendi süresi
// dolunca düşer.

type Hata = { message?: string } | null | undefined;
export interface CikisAuth {
  signOut(o: { scope: "local" }): PromiseLike<{ error: Hata }>;
  /** auth-js'in iç işlevi: yerel oturumu siler ve SIGNED_OUT yayar. Yoksa (kütüphane değişti) çıkış düşer. */
  _removeSession?: () => Promise<void>;
}
const ileti = (e: unknown) =>
  e instanceof Error ? e.message : e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e);

/** Döner: oturum bu cihazda kapandı mı; `hata` sunucuya ulaşılamadıysa dolu (bilgi için). */
export async function yerelOturumuKapat(auth: CikisAuth): Promise<{ ok: boolean; hata?: string }> {
  let hata: string | undefined;
  try {
    const { error } = await auth.signOut({ scope: "local" });
    if (!error) return { ok: true };
    hata = ileti(error);
  } catch (e) { hata = ileti(e); }
  if (typeof auth._removeSession !== "function") return { ok: false, hata };
  try {
    await auth._removeSession();
    return { ok: true, hata };
  } catch (e) {
    return { ok: false, hata: ileti(e) };
  }
}
