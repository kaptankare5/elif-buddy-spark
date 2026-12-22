// 🔐 Uygulamada Google girişi (22 Aralık 2026, bağımsız denetim): gerçek auth-js + sahte sunucu + sahte eklentiler.
//  1 yabancı bağlantı oturumu değiştiremez, 2 eski açılış bağlantısı yeniden işlenmez, 3 tarayıcı kapanınca düğme açılır.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  anahtarliAdres, bekle, cihaz, donusAdresi, istekler, sahteApp, sahteBrowser, sayfaAc, sifirla, yabanciKod,
} from "./_sahteGiris";

vi.mock("@capacitor/core", async (asil) => {
  const m = await asil<typeof import("@capacitor/core")>();
  return {
    ...m,
    Capacitor: { ...m.Capacitor, isNativePlatform: () => cihaz.uygulamada, getPlatform: () => (cihaz.uygulamada ? "android" : "web") },
  };
});
vi.mock("@capacitor/app", () => ({ App: sahteApp }));
vi.mock("@capacitor/browser", () => ({ Browser: sahteBrowser }));

const DK = 60_000;
type Sayfa = Awaited<ReturnType<typeof sayfaAc>>;
let sayfa: Sayfa | undefined;
const ac = async () => { sayfa?.kapat(); sayfa = await sayfaAc(); await bekle(); return sayfa; };
/** Dönüş bağlantısı çalışan uygulamaya geldi. */
const donus = async (url: string) => { cihaz.olay("appUrlOpen", { url }); await bekle(); };
/** Beklenen sonuç gerçekleşene dek bekle (yüklü makinede sabit süre yetmez). */
const olana = (f: () => unknown) => vi.waitFor(f, { timeout: 15_000, interval: 20 });
const jetonIstegi = () => istekler.filter((i) => i.includes("/token")).length;

beforeEach(() => { sifirla(); vi.spyOn(console, "warn").mockImplementation(() => {}); });
afterEach(() => {
  sayfa?.kapat(); sayfa = undefined;
  cleanup();
  vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.unstubAllEnvs();
});

describe("1 · yalnız bizim başlattığımız giriş", { timeout: 60_000 }, () => {
  it("giriş PKCE ile açılır; dönüş bağlantısında oturum anahtarı yok, kod oturuma çevrilir", async () => {
    const s = await ac();
    await s.giris.startNativeGoogleSignIn();
    const sekme = new URL(cihaz.acilanSekmeler[0]);
    expect(sekme.searchParams.get("code_challenge_method")).toBe("s256");
    expect(sekme.searchParams.get("redirect_to")).toBe(s.giris.NATIVE_AUTH_REDIRECT);
    const url = donusAdresi("veli");
    expect(url).not.toContain("access_token");
    await donus(url);
    await olana(async () => expect(await s.kim()).toBe("veli"));
    await olana(() => expect(s.sonuclar).toEqual([{ ok: true }]));
  });

  it("giriş başlatılmamışken gelen anahtarlı bağlantı oturum AÇMAZ", async () => {
    const s = await ac();
    await donus(anahtarliAdres(s.giris.NATIVE_AUTH_REDIRECT, "saldirgan"));
    expect(await s.kim()).toBeNull();
    expect(s.sonuclar).toEqual([]);
  });

  it("açık oturum yabancı bağlantılarla değişmez ve kapanmaz (anahtar, kod, hata)", async () => {
    const s = await ac();
    await s.giris.startNativeGoogleSignIn();
    await donus(donusAdresi("veli"));
    await olana(async () => expect(await s.kim()).toBe("veli"));
    const once = jetonIstegi();
    await donus(anahtarliAdres(s.giris.NATIVE_AUTH_REDIRECT, "saldirgan"));
    await donus(`${s.giris.NATIVE_AUTH_REDIRECT}#access_token=bozuk&refresh_token=bozuk`);
    await donus(yabanciKod(s.giris.NATIVE_AUTH_REDIRECT, "saldirgan"));
    await donus(`${s.giris.NATIVE_AUTH_REDIRECT}?error=access_denied&error_description=x`);
    await olana(async () => expect(await s.kim()).toBe("veli"));
    expect(jetonIstegi(), "yabancı kod sunucuya bile gitmez").toBe(once);
    await olana(() => expect(s.sonuclar).toEqual([{ ok: true }]));
  });

  it("giriş beklerken gelen anahtarlı bağlantı yok sayılır, gerçek dönüş yine işlenir", async () => {
    const s = await ac();
    await s.giris.startNativeGoogleSignIn();
    await donus(anahtarliAdres(s.giris.NATIVE_AUTH_REDIRECT, "saldirgan"));
    expect(await s.kim()).toBeNull();
    await donus(donusAdresi("veli"));
    await olana(async () => expect(await s.kim()).toBe("veli"));
  });

  it("giriş beklerken gelen yabancı kod oturum açamaz (doğrulayıcı tutmaz), ileti Türkçe", async () => {
    const s = await ac();
    await s.giris.startNativeGoogleSignIn();
    await donus(yabanciKod(s.giris.NATIVE_AUTH_REDIRECT, "saldirgan"));
    expect(await s.kim()).toBeNull();
    await olana(() => expect(s.sonuclar).toEqual([{ ok: false, message: "Google girişi tamamlanamadı. Lütfen yeniden deneyin." }]));
  });

  it("süresi dolmuş girişin dönüşü kabul edilmez", async () => {
    const s = await ac();
    await s.giris.startNativeGoogleSignIn();
    const url = donusAdresi("veli");
    const simdi = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(simdi + 16 * DK);
    await donus(url);
    expect(await s.kim()).toBeNull();
    await olana(() => expect(s.sonuclar).toHaveLength(1));
    expect(s.sonuclar[0].ok).toBe(false);
  });

  it("web'in giriş akışı değişmedi: PKCE yok, dinleyici kurulmaz", async () => {
    cihaz.uygulamada = false;
    const s = await ac();
    const { data } = await s.supabase.auth.signInWithOAuth({
      provider: "google", options: { redirectTo: "https://ornek.test", skipBrowserRedirect: true },
    });
    expect(new URL(data.url!).searchParams.has("code_challenge")).toBe(false);
    expect([...cihaz.dinleyiciler.values()].every((k) => k.size === 0)).toBe(true);
  });
});

describe("2 · eski açılış bağlantısı", { timeout: 60_000 }, () => {
  /** Tarayıcı açıkken Android uygulamayı kapattı; dönüş uygulamayı baştan açtı. */
  const soguktanGir = async () => {
    const ilk = await ac();
    await ilk.giris.startNativeGoogleSignIn();
    cihaz.acilisUrl = donusAdresi("veli");
    const s = await ac();
    await olana(() => expect(s.sonuclar).toEqual([{ ok: true }]));
    return s;
  };

  it("uygulama baştan açılsa da giriş tamamlanır", async () => {
    const s = await soguktanGir();
    await olana(async () => expect(await s.kim()).toBe("veli"));
  });

  it("çıkıştan sonra sayfa yenilenince aynı bağlantı yeniden işlenmez", async () => {
    const s = await soguktanGir();
    await s.supabase.auth.signOut({ scope: "local" });
    const once = jetonIstegi();
    const yeni = await ac();
    expect(await yeni.kim(), "çıkılmış hesap geri gelmemeli").toBeNull();
    expect(yeni.sonuclar, "eski bağlantı hata iletisi de çıkarmaz").toEqual([]);
    expect(jetonIstegi()).toBe(once);
  });

  it("yeni giriş beklerken yenilenen sayfa eski bağlantıyı yeni girişin dönüşü sanmaz", async () => {
    const s = await soguktanGir();
    await s.supabase.auth.signOut({ scope: "local" });
    await s.giris.startNativeGoogleSignIn();
    const yeni = await ac(); // açılış bağlantısı hâlâ eskisi
    expect(yeni.sonuclar).toEqual([]);
    await donus(donusAdresi("ikinci"));
    await olana(async () => expect(await yeni.kim()).toBe("ikinci"));
  });

  it("aynı dönüş hem olayla hem açılış bağlantısıyla gelirse bir kez işlenir", async () => {
    const ilk = await ac();
    await ilk.giris.startNativeGoogleSignIn();
    const url = donusAdresi("veli");
    cihaz.acilisUrl = url;
    const s = await ac();
    await donus(url);
    await olana(async () => expect(await s.kim()).toBe("veli"));
    await olana(() => expect(s.sonuclar).toEqual([{ ok: true }]));
  });
});

describe("3 · tarayıcı kapanınca", { timeout: 60_000 }, () => {
  const PAY = 1_700;
  const basla = async () => { const s = await ac(); await s.giris.startNativeGoogleSignIn(); return s; };

  it("dönüş yoksa 'vazgeçildi' yayılır", async () => {
    const s = await basla();
    cihaz.olay("browserFinished");
    await bekle(PAY);
    await olana(() => expect(s.sonuclar).toEqual([{ ok: false, vazgecildi: true }]));
  });

  it("browserFinished gelmese de uygulama öne gelince yayılır (bazı Android sürümleri), yalnız bir kez", async () => {
    const s = await basla();
    cihaz.olay("resume");
    cihaz.olay("browserFinished");
    await bekle(PAY);
    cihaz.olay("resume");
    await bekle(PAY);
    await olana(() => expect(s.sonuclar).toEqual([{ ok: false, vazgecildi: true }]));
  });

  it.each([["önce kapanma", true], ["önce dönüş", false]])("dönüşle yarış (%s): yalnız başarı yayılır", async (_ad, onceKapanma) => {
    const s = await basla();
    const url = donusAdresi("veli");
    if (onceKapanma) { cihaz.olay("browserFinished"); await bekle(300); cihaz.olay("appUrlOpen", { url }); }
    else { cihaz.olay("appUrlOpen", { url }); cihaz.olay("browserFinished"); cihaz.olay("resume"); }
    await bekle(PAY);
    await olana(() => expect(s.sonuclar).toEqual([{ ok: true }]));
    await olana(async () => expect(await s.kim()).toBe("veli"));
  });

  it("küçültülen sekmede bitirilen giriş 'vazgeçildi'den sonra da kabul edilir", async () => {
    const s = await basla();
    cihaz.olay("browserFinished");
    await bekle(PAY);
    await donus(donusAdresi("veli"));
    await olana(async () => expect(await s.kim()).toBe("veli"));
  });

  it("girişle ilgisiz bir sekmenin kapanması hiçbir şey yaymaz", async () => {
    const s = await ac();
    cihaz.olay("browserFinished");
    await bekle(PAY);
    expect(s.sonuclar).toEqual([]);
  });
});

// Modüller her sınamada baştan yüklenir; yük altında varsayılan 5 sn yetmeyebilir.
describe("3 · ekrandaki düğme ve ileti (gerçek AuthProvider, kart ve bildirim)", { timeout: 60_000 }, () => {
  async function ekran() {
    vi.resetModules();
    const { MemoryRouter } = await import("react-router-dom");
    const { AuthProvider } = await import("@/hooks/useAuth");
    const { AccountCard } = await import("@/components/AccountCard");
    const { YedekKarti } = await import("@/components/YedekKarti");
    const { Toaster } = await import("sonner");
    render(<MemoryRouter initialEntries={["/ayarlar"]}><Toaster /><AuthProvider><AccountCard /><YedekKarti /></AuthProvider></MemoryRouter>);
    await act(() => bekle(100));
    fireEvent.click(dugme());
    const m = screen.getByText(/^\d+ \+ \d+ = \?$/).textContent!.match(/(\d+) \+ (\d+)/)!;
    fireEvent.change(document.querySelector("input[inputmode=numeric]")!, { target: { value: String(Number(m[1]) + Number(m[2])) } });
    fireEvent.click(screen.getByText("Doğrula"));
    await act(() => bekle(100));
    expect(cihaz.acilanSekmeler).toHaveLength(1);
    expect(dugme().disabled, "giriş sürerken kilitli").toBe(true);
  }
  const dugme = () => document.querySelector<HTMLButtonElement>("[data-test=yedekle-google]")!;
  const bildirimler = () => [...document.querySelectorAll("[data-sonner-toast]")].map((e) => e.textContent);

  it("veli tarayıcıyı kapatınca düğme açılır, hata iletisi çıkmaz", async () => {
    await ekran();
    await act(async () => { cihaz.olay("browserFinished"); await bekle(1_700); });
    expect(dugme().disabled).toBe(false);
    expect(bildirimler()).toEqual([]);
  });

  it("giriş hatası Türkçe ve bir kez görünür (iki kart da dinlerken)", async () => {
    await ekran();
    const hedef = new URL(cihaz.acilanSekmeler[0]).searchParams.get("redirect_to");
    await act(async () => {
      cihaz.olay("appUrlOpen", { url: `${hedef}?error=server_error&error_description=Unable+to+exchange+external+code` });
      await bekle(300);
    });
    expect(dugme().disabled).toBe(false);
    expect(bildirimler()).toEqual(["Google girişi tamamlanamadı. Lütfen yeniden deneyin."]);
  });
});
