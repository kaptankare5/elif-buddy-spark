// 🔍 Hesap ekranı — bağımsız denetimin bulduğu iki açık (21 Aralık 2026):
//  3 · "Hesaptan silme" seçenekleri veli kapısından geçmeden onaya gidiyordu (gizlilik metni kapı diyor).
//  5 · Çıkış, Supabase'in varsayılanıyla BÜTÜN oturumları kapatıyordu: hesap Endless Mum ile ortak
//      olduğu için Elif Ba'dan çıkmak Endless Mum'daki oturumu da düşürürdü. Yalnız bu cihaz kapanmalı.
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { SahteBulut, bitir } from "./_sahteBulut";

const kayit = vi.hoisted(() => ({
  bulut: null as unknown as SahteBulut,
  cikislar: [] as string[],
  /** Doluysa `signOut` bu hatayı döndürür (auth-js internet yokken böyle yapar ve yerel oturumu SİLMEZ). */
  cikisHatasi: null as null | { name: string; message: string },
  /** auth-js'in iç `_removeSession`i çağrıldı mı / patlasın mı. */
  yerelSilindi: 0,
  yerelSilmeHatasi: false,
  hatalar: [] as string[],
}));

vi.mock("sonner", () => ({
  toast: Object.assign(() => {}, {
    error: (m: string) => { kayit.hatalar.push(m); },
    success: () => {},
    message: () => {},
  }),
}));

vi.mock("@/integrations/supabase/client", () => {
  const oturum = { user: { id: "aaaaaaaa-0000-0000-0000-000000000001", email: "veli@ornek.com", user_metadata: {} }, access_token: "x" };
  const vekil = () => kayit.bulut.istemci();
  const supabase = {
    from: (t: string) => vekil().from(t),
    rpc: (fn: string, a: Record<string, unknown>) => vekil().rpc(fn, a),
    functions: { invoke: (ad: string, o?: Record<string, unknown>) => vekil().functions!.invoke(ad, o) },
    auth: {
      getSession: async () => ({ data: { session: oturum }, error: null }),
      onAuthStateChange: (f: (e: string, s: unknown) => void) => { setTimeout(() => f("INITIAL_SESSION", oturum), 0); return { data: { subscription: { unsubscribe() {} } } }; },
      signOut: async (o?: { scope?: string }) => { kayit.cikislar.push(o?.scope ?? "global"); return { error: kayit.cikisHatasi }; },
      _removeSession: async () => { if (kayit.yerelSilmeHatasi) throw new Error("depo yazılamadı"); kayit.yerelSilindi++; },
      signInWithOAuth: async () => ({ error: null }),
    },
  };
  return { supabase };
});

import { AuthProvider } from "@/hooks/useAuth";
import { setActiveStudentScope } from "@/data/srs";
import { __bulutSifirla, bulutKullanici, bulutSilinirken } from "@/lib/bulutIlerleme";
import Settings from "@/pages/Settings";
import { HesapSahibiSorusu } from "@/components/HesapSahibiSorusu";
import { sahibiYaz, yerelOzet } from "@/lib/bulutIlerleme";

beforeEach(() => {
  localStorage.clear();
  setActiveStudentScope(null);
  __bulutSifirla();
  kayit.bulut = new SahteBulut();
  kayit.cikislar = [];
  kayit.cikisHatasi = null;
  kayit.yerelSilindi = 0;
  kayit.yerelSilmeHatasi = false;
  kayit.hatalar = [];
});

async function ayarlar(soru = false) {
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={["/ayarlar"]}>
        <AuthProvider>
          <Settings />
          {soru && <HesapSahibiSorusu />}
        </AuthProvider>
      </MemoryRouter>
    </HelmetProvider>,
  );
  await act(async () => { await bitir(); });
  expect(await screen.findByText("veli@ornek.com")).toBeInTheDocument();
}

describe("🔍 hesap ekranı", () => {
  it("3 · üç silme seçeneğinin hepsi önce veli kapısını açar, onay penceresini değil", async () => {
    await ayarlar();
    const secenekler: [string, string][] = [
      ["Yalnız Elif Ba verisini sil", "Elif Ba verisi silinsin mi?"],
      ["Yalnız Endless Mum verisini sil", "Endless Mum verisi silinsin mi?"],
      ["Hesabı tamamen sil", "Hesap tamamen silinsin mi?"],
    ];
    for (const [dugme, onay] of secenekler) {
      fireEvent.click(screen.getByText(dugme));
      expect(screen.getByText("Veli misin?"), dugme).toBeInTheDocument();
      expect(screen.queryByText(onay), `${dugme}: kapıdan geçmeden onay yok`).toBeNull();
      fireEvent.click(screen.getByText("Veli misin?").parentElement!.querySelector("button")!);
      expect(screen.queryByText("Veli misin?")).toBeNull();
    }
    expect(kayit.bulut.istekler.filter((i) => i.tur === "invoke" || i.ad === "uygulama_verisini_sil")).toEqual([]);
    bulutKullanici(null);
  }, 15_000);

  it("5 · çıkış yalnız bu cihazın oturumunu kapatır (Endless Mum'daki oturum düşmez)", async () => {
    await ayarlar();
    fireEvent.click(screen.getByText("Çıkış"));
    await act(async () => { fireEvent.click(await screen.findByText("Evet, çıkış yap")); await bitir(); });
    expect(kayit.cikislar).toEqual(["local"]);
    bulutKullanici(null);
  }, 15_000);

  // ---- İkinci denetim (44048181) ----
  it("1 · internet yokken çıkış: sunucuya ulaşılamasa da oturum bu cihazda kapanır", async () => {
    await ayarlar();
    kayit.bulut.hata = "Failed to fetch"; // çıkış öncesi gönderme de düşer → "Yine de çık"
    kayit.cikisHatasi = { name: "AuthRetryableFetchError", message: "Failed to fetch" };
    fireEvent.click(screen.getByText("Çıkış"));
    await act(async () => { fireEvent.click(await screen.findByText("Evet, çıkış yap")); await bitir(); });
    await act(async () => { fireEvent.click(await screen.findByText("Yine de çık")); await bitir(); });
    expect(kayit.cikislar).toEqual(["local"]);
    expect(kayit.yerelSilindi, "yerel oturum silindi").toBe(1);
    expect(kayit.hatalar).toEqual([]);
    bulutKullanici(null);
  }, 15_000);

  it("1 · yerel oturum da silinemezse 'Çıkış yapılamadı' der", async () => {
    await ayarlar();
    kayit.cikisHatasi = { name: "AuthRetryableFetchError", message: "Failed to fetch" };
    kayit.yerelSilmeHatasi = true;
    fireEvent.click(screen.getByText("Çıkış"));
    await act(async () => { fireEvent.click(await screen.findByText("Evet, çıkış yap")); await bitir(); });
    expect(kayit.hatalar.some((m) => m.startsWith("Çıkış yapılamadı"))).toBe(true);
    bulutKullanici(null);
  }, 15_000);

  it("2 · hesap sorusu ekranı kilitlemez: 'Şimdilik sonra' kapatır, Ayarlar'dan yeniden açılır; 'Bu hesaptan çık' veli kapısından geçer", async () => {
    // Cihazdaki ilerleme başka bir hesabın ve son hâli o hesaba gitmemiş (tam değil).
    localStorage.setItem("elifba-srs-quiz-guest-v1", JSON.stringify({ "elif-be": { elif: { level: 3, correct: 3, total: 3, seen: 3, lastSeen: 5, totalMs: 0 } } }));
    sahibiYaz({ uid: "bbbbbbbb-0000-0000-0000-000000000002", ozet: null });
    await ayarlar(true);
    expect(screen.getByText("Bu cihazdaki ilerleme kimin?")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Şimdilik sonra"));
    expect(screen.queryByText("Bu cihazdaki ilerleme kimin?")).toBeNull();
    expect(kayit.bulut.istekler, "karar yokken eşitleme yok").toEqual([]);
    fireEvent.click(screen.getByText("Şimdi seç"));
    expect(screen.getByText("Bu cihazdaki ilerleme kimin?")).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Bu hesaptan çık/));
    expect(screen.getByText("Veli misin?")).toBeInTheDocument();
    expect(kayit.cikislar, "kapıdan geçmeden çıkış yok").toEqual([]);
    bulutKullanici(null);
  }, 15_000);

  // ---- Üçüncü denetim ----
  it("soru açıkken cihazda oynandıysa 'Ayrı tut' artık sunulmaz, uyarı nedenini doğru söyler", async () => {
    const kart = (total: number) => ({ level: 3, correct: total, total, seen: total, lastSeen: 5, totalMs: 0 });
    localStorage.setItem("elifba-srs-quiz-guest-v1", JSON.stringify({ "elif-be": { elif: kart(3) } }));
    // Önceki hesabın verisi bulutta TAM (özet yerelle aynı).
    sahibiYaz({ uid: "bbbbbbbb-0000-0000-0000-000000000002", ozet: yerelOzet() });
    await ayarlar(true);
    expect(screen.getByText("Ayrı tut")).toBeInTheDocument();
    // Soru "Şimdilik sonra" ile kapalıyken çocuk oynadı: yerel artık önceki hesabın bulutundan ileride.
    fireEvent.click(screen.getByText("Şimdilik sonra"));
    localStorage.setItem("elifba-srs-quiz-guest-v1", JSON.stringify({ "elif-be": { elif: kart(4) } }));
    fireEvent.click(screen.getByText("Şimdi seç"));
    await act(async () => { await bitir(); });
    expect(screen.queryByText("Ayrı tut"), "ayrı tutulursa yeni oynanan silinirdi").toBeNull();
    expect(screen.getByText(/bu soru açıkken oynananlar/)).toBeInTheDocument();
    bulutKullanici(null);
  }, 15_000);

  // Endless Mum `47d04afe` ile aynı: silme sürerken çıkış kapalı (oturum kapanırsa silinen veri geri gidebilirdi).
  it("silme sürerken çıkış kapalı ve 'Siliniyor…' yazar; silme bitince açılır", async () => {
    await ayarlar();
    let ac: () => void = () => {};
    let sil!: Promise<number>;
    act(() => { sil = bulutSilinirken(async () => { await new Promise<void>((r) => { ac = r; }); return 1; }); });
    await act(async () => { await bitir(); });
    expect(screen.getByText("Çıkış").closest("button")!.disabled).toBe(true);
    expect(screen.getByText("Siliniyor… Bitince çıkış yapabilirsin.")).toBeInTheDocument();
    await act(async () => { ac(); await sil; await bitir(); });
    expect(screen.getByText("Çıkış").closest("button")!.disabled).toBe(false);
    expect(screen.queryByText(/Siliniyor…/)).toBeNull();
    bulutKullanici(null);
  }, 15_000);

  it("çıkış onayı açıkken silme başladıysa 'Evet, çıkış yap' bir şey yapmaz", async () => {
    await ayarlar();
    fireEvent.click(screen.getByText("Çıkış"));
    const evet = await screen.findByText("Evet, çıkış yap");
    let ac: () => void = () => {};
    let sil!: Promise<number>;
    act(() => { sil = bulutSilinirken(async () => { await new Promise<void>((r) => { ac = r; }); return 1; }); });
    await act(async () => { fireEvent.click(evet); await bitir(); });
    expect(kayit.cikislar, "silme sürerken çıkış yok").toEqual([]);
    expect(screen.queryByText("Yine de çık"), "'gönderilemedi' sorusu da açılmaz (oradan da çıkılırdı)").toBeNull();
    await act(async () => { ac(); await sil; await bitir(); });
    bulutKullanici(null);
  }, 15_000);

  it("'gönderilemedi' sorusu silmeden önce açıldıysa 'Yine de çık' da silme sürerken bir şey yapmaz", async () => {
    await ayarlar();
    kayit.bulut.hata = "Failed to fetch";
    fireEvent.click(screen.getByText("Çıkış"));
    await act(async () => { fireEvent.click(await screen.findByText("Evet, çıkış yap")); await bitir(); });
    const yine = await screen.findByText("Yine de çık");
    let ac: () => void = () => {};
    let sil!: Promise<number>;
    act(() => { sil = bulutSilinirken(async () => { await new Promise<void>((r) => { ac = r; }); return 1; }); });
    await act(async () => { fireEvent.click(yine); await bitir(); });
    expect(kayit.cikislar, "silme sürerken çıkış yok").toEqual([]);
    await act(async () => { ac(); await sil; await bitir(); });
    bulutKullanici(null);
  }, 15_000);
});
