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
// ⚠️ İstemci Endless Mum'daki `src/lib/hesapSilme.ts` ile AYNI sözleşmeyi konuşur: Edge Function
// `{ onay: "HESABI_SIL" }` gövdesi ister (yoksa 400, hiçbir şey silinmez), cevabında `ok` arar; "yalnız
// Endless Mum verisi" Survival dünyalarını da (Storage `dunya-kayitlari/<uid>/`) siler.
import { bulutDurumu, bulutIstemcisi, bulutKullanici, bulutSilinirken, sahibiYaz, yerelSahibi } from "@/lib/bulutIlerleme";
import { bekleyenKarar, eslenenYereliTemizle } from "@/lib/yerelSahip";
import { yerelOturumuKapat, type CikisAuth } from "@/lib/cikis";

export type SilinecekUygulama = "elifba" | "endlessmum";
/**
 * `ok` false ise `hata` (sunucunun ham iletisi) dolu ve neden ayrılır:
 *  · `kurulmamis` — sunucuda işlev YOK (RPC bulunamadı ya da Edge Function 404): hiçbir şey silinmedi.
 *  · `karar`      — bu cihazdaki ilerlemenin kime ait olduğu sorusu cevaplanmadı: istek gönderilmedi.
 *  · `yarim`      — Endless Mum ilerlemesi silindi ama Survival dünyaları silinemedi (yeniden denenebilir).
 *  · hiçbiri      — sunucu başka hata verdi ya da ulaşılamadı: ne kadarının silindiği bilinmez, cihazdaki
 *                   veriye dokunulmadı.
 * `yerelSilindi` (yalnız Elif Ba verisi ve hesabın tamamı silinince): bu cihazdaki ilerleme de silindi mi.
 * Silme sürerken oturum kapanıp yerel veri başka hesabın olduysa false (ona dokunulmaz).
 */
export interface SilmeSonucu { ok: boolean; hata?: string; kurulmamis?: boolean; karar?: boolean; yarim?: boolean; yerelSilindi?: boolean }

/** Edge Function'ın beklediği onay (kazara çağrıya karşı); Endless Mum `functions/hesap-sil` ile AYNI. */
export const HESAP_SIL_ONAY = "HESABI_SIL";

/**
 * Sunucuda işlev hiç yok mu (henüz kurulmadı)? YALNIZ "bulunamadı" anlamına gelen hatalar: RPC için
 * PostgREST'in "function bulunamadı" kodları, Edge Function için 404. 400/401/500 ve bağlantı hatası
 * kurulum eksiği DEĞİLDİR (eskiden her `FunctionsHttpError` "kurulmadı" sayılıyordu — denetim).
 */
export function kurulmamisMi(mesaj: string, durumKodu?: number | null): boolean {
  if (durumKodu === 404) return true;
  if (typeof durumKodu === "number") return false;
  return /could not find the function|PGRST202|42883|function .* does not exist/i.test(mesaj);
}
const hataMetni = (e: unknown): string => {
  if (!e) return "bilinmeyen hata";
  if (e instanceof Error) return `${e.name === "Error" ? "" : e.name + ": "}${e.message}`;
  if (typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return String(e);
};
/** supabase-js `FunctionsHttpError` cevabı `context`te taşır (Response); durum kodu oradan. */
const durumKodu = (e: unknown): number | null => {
  const c = e && typeof e === "object" ? (e as { context?: { status?: unknown } }).context : undefined;
  return c && typeof c.status === "number" ? c.status : null;
};
const basarisiz = (e: unknown): SilmeSonucu => {
  const kod = durumKodu(e);
  const hata = kod ? `${hataMetni(e)} (${kod})` : hataMetni(e);
  return { ok: false, hata, kurulmamis: kurulmamisMi(hata, kod) };
};
/** Oturum var ama cihazdaki verinin sahibi sorusu bekliyor mu? (O zaman eşitleme kapalı, `uid` yok.) */
const girisYok = (): SilmeSonucu =>
  bekleyenKarar() ? { ok: false, hata: "hesap sorusu cevaplanmadı", karar: true } : { ok: false, hata: "giriş yok" };
/**
 * Sunucu sildikten sonra cihazdaki veri silinen hesabın mı? Oturum silme sürerken kapanmış olabilir
 * (Endless Mum `47d04afe`): yerel veri silinen hesabınsa yine temizlenir (yoksa aynı hesapla yeniden
 * girişte silinen veri hesaba geri giderdi). Başka hesabınsa dokunulmaz.
 */
const yerelSilinenHesabin = (uid: string): boolean => bulutDurumu().uid === uid || yerelSahibi()?.uid === uid;

/** Yalnız bir uygulamanın hesaptaki verisini sil. Hesap durur. */
export async function uygulamaVerisiniSil(app: SilinecekUygulama): Promise<SilmeSonucu> {
  const uid = bulutDurumu().uid;
  if (!uid) return girisYok();
  const sunucudanSil = async () => {
    const sb = await bulutIstemcisi();
    const { error } = await sb.rpc("uygulama_verisini_sil", { _app: app });
    if (error) throw error;
  };
  const calistir = async (): Promise<SilmeSonucu> => {
    try {
      try { await sunucudanSil(); } catch (e) { return basarisiz(e); }
      if (app === "elifba") {
        if (!yerelSilinenHesabin(uid)) return { ok: true, yerelSilindi: false };
        eslenenYereliTemizle();
        return { ok: true, yerelSilindi: true };
      }
      // Survival dünyaları SQL'in ulaşamadığı depodadır: hesaptaki ilerleme silindikten SONRA silinir
      // (Endless Mum'daki sıra). Düşerse söylenir; yeniden denemek zararsız.
      const d = await survivalDunyalariniSil(uid);
      return d.ok ? { ok: true } : { ok: false, hata: d.hata, yarim: true };
    } catch (e) { return basarisiz(e); }
  };
  // Endless Mum'un verisi silinirken Elif Ba'nın eşitlemesinin durmasına gerek yok. Elif Ba'nınkinde
  // silme beklerken sonucu belirsiz biten yazma olduysa sunucu silmesi bir kez daha koşar (`bulutSilinirken`).
  return app === "elifba" ? bulutSilinirken(calistir, { dogrula: sunucudanSil, basariliMi: (r) => r.ok }) : calistir();
}

/**
 * Hesabın tamamını sil (iki uygulamanın verisi + Survival dünyaları + hesap; sunucuda Edge Function).
 * Başarılıysa cihazdaki eşitlenen Elif Ba verisi de silinir (silinen hesabınsa) ve oturum bu cihazda kapanır.
 */
export async function hesabiTamamenSil(): Promise<SilmeSonucu> {
  const uid = bulutDurumu().uid;
  if (!uid) return girisYok();
  // Doğrulama silmesi yok: hesap silindiyse geç varan yazma da (yabancı anahtar) tutunamaz.
  return bulutSilinirken(async () => {
    try {
      const sb = await bulutIstemcisi();
      if (!sb.functions) return { ok: false, hata: "Edge Function istemcisi yok" };
      const { data, error } = await sb.functions.invoke("hesap-sil", { body: { onay: HESAP_SIL_ONAY } });
      if (error) return basarisiz(error);
      const d = data as { ok?: boolean; hata?: string } | null;
      if (!d?.ok) return { ok: false, hata: d?.hata ?? "sunucu onay vermedi" };
      // Sahip kaydı da yalnız silinen hesabınsa unutulur: başka hesabınsa o hesabın kalır.
      const kendi = yerelSilinenHesabin(uid);
      if (kendi) { eslenenYereliTemizle(); sahibiYaz(null); }
      bulutKullanici(null);
      // Hesap sunucuda yok: oturumu yalnız bu cihazda kapat; internet gitse de kapanır (`lib/cikis.ts`).
      if (sb.auth) await yerelOturumuKapat(sb.auth as unknown as CikisAuth);
      return { ok: true, yerelSilindi: kendi };
    } catch (e) { return basarisiz(e); }
  });
}

/** Survival'ın bulut dünyalarının kovası (Survival `blok-dunyasi/src/bulut/dunya.ts` ile AYNI). */
export const DUNYA_KOVASI = "dunya-kayitlari";
const DEPO_SAYFA = 1000;

/**
 * Survival dünyalarını sil (`dunya-kayitlari/<uid>/` altındaki her nesne). Endless Mum'daki işlevin
 * kopyası. İstemci kendi klasörünü silebilir (Storage politikası "dunya: kendi klasoru sil",
 * `foldername[1] = auth.uid()`). İzin yoksa Storage hata VERMEZ, boş liste döner: silinen sayılır.
 */
export async function survivalDunyalariniSil(uid: string): Promise<{ ok: boolean; silinen: number; hata?: string }> {
  let silinen = 0;
  try {
    const sb = await bulutIstemcisi();
    if (!sb.storage) throw new Error("depo istemcisi yok");
    const kova = sb.storage.from(DUNYA_KOVASI);
    const yollar: string[] = [];
    const gez = async (yol: string, derinlik: number) => {
      for (let bas = 0; ; bas += DEPO_SAYFA) {
        const { data, error } = await kova.list(yol, { limit: DEPO_SAYFA, offset: bas });
        if (error) throw new Error(error.message);
        const liste = data ?? [];
        for (const o of liste) {
          const tam = `${yol}/${o.name}`;
          // Klasör satırının kimliği yoktur (Storage listesi iç içe değildir).
          if ((o.id === null || o.id === undefined) && derinlik < 8) await gez(tam, derinlik + 1);
          else if (o.id) yollar.push(tam);
        }
        if (liste.length < DEPO_SAYFA) break;
      }
    };
    await gez(uid, 0);
    for (let i = 0; i < yollar.length; i += 100) {
      const parca = yollar.slice(i, i + 100);
      const { data, error } = await kova.remove(parca);
      if (error) throw new Error(error.message);
      silinen += Array.isArray(data) ? data.length : parca.length;
    }
    if (silinen < yollar.length) return { ok: false, silinen, hata: `izin yok: ${yollar.length - silinen} dünya dosyası silinemedi` };
    return { ok: true, silinen };
  } catch (e) {
    return { ok: false, silinen, hata: e instanceof Error ? e.message : String(e) };
  }
}
