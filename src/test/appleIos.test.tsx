// 🍎 iOS (App Store) hazırlığı — DAVRANIŞ bekçisi (`src/lib/platformMagaza.ts`, `docs/apple-yayin.md`).
//  · `VITE_APPLE_GIRIS` boşken web ve Android'de hiçbir şey değişmez: hesap kartı, yedek kartı ve gizlilik metni eskisi.
//  · Ayar açıkken Apple düğmesi Google ile AYNI veli kapısından geçer ve Supabase'e `provider: "apple"` ile gider.
//  · iOS'ta "Google Play" ve "Android" anılmaz (Apple 2.3.10).
//  · iOS proje dosyaları: dönüş şeması koddakiyle aynı, kullanılmayan izin açıklaması yok, anahtar yok.
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

type P = "web" | "android" | "ios";
const durum = vi.hoisted(() => ({ platform: "web" as "web" | "android" | "ios" }));
vi.mock("@capacitor/core", async (asil) => {
  const a = await asil<typeof import("@capacitor/core")>();
  return { ...a, Capacitor: { ...a.Capacitor, getPlatform: () => durum.platform, isNativePlatform: () => durum.platform !== "web" } };
});
vi.mock("@capacitor/browser", () => ({ Browser: { open: vi.fn(async () => {}), close: vi.fn(async () => {}) } }));
const sb = vi.hoisted(() => ({
  giris: vi.fn(async (_o: { provider: string; options: { redirectTo: string } }) => ({ data: { url: "https://giris.example/oauth" }, error: null as null | { message: string } })),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { signInWithOAuth: sb.giris } } }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: null, session: null, loading: false, signOut: async () => true }) }));
vi.mock("@/components/RouteHead", () => ({ RouteHead: () => null }));
const bildirim = vi.hoisted(() => ({ hatalar: [] as string[] }));
vi.mock("sonner", () => ({
  toast: Object.assign(() => {}, { error: (m: string) => { bildirim.hatalar.push(String(m)); }, success: () => {} }),
}));

async function yukle(p: P, ayar?: string) {
  durum.platform = p;
  vi.unstubAllEnvs();
  vi.stubEnv("VITE_APPLE_GIRIS", ayar ?? "");
  vi.resetModules();
  const [{ AccountCard }, { YedekKarti }, { HesapSilmeKarti }, { default: PrivacyPolicy }, yedek] = await Promise.all([
    import("@/components/AccountCard"), import("@/components/YedekKarti"), import("@/components/HesapSilmeKarti"),
    import("@/pages/PrivacyPolicy"), import("@/lib/yedekKarti"),
  ]);
  return { AccountCard, YedekKarti, HesapSilmeKarti, PrivacyPolicy, yedek };
}
type M = Awaited<ReturnType<typeof yukle>>;
const ciz = (el: JSX.Element, yol = "/") => render(<MemoryRouter initialEntries={[yol]}>{el}</MemoryRouter>);
/** Yedek kartı üç oyun bitince çıkar. */
function yedekKarti(m: M) {
  for (let i = 0; i < m.yedek.GEREKEN_OYUN; i++) m.yedek.yedekKartiOyunBitti();
  return ciz(<m.YedekKarti />);
}
const apple = () => document.querySelector("[data-test=apple-giris]") as HTMLButtonElement | null;
const kapiSorusu = () => screen.queryByText(/^\d+ \+ \d+ = \?$/);
function kapiyiGec() {
  const [, a, b] = kapiSorusu()!.textContent!.match(/(\d+) \+ (\d+)/)!;
  fireEvent.change(screen.getByPlaceholderText("cevap"), { target: { value: String(Number(a) + Number(b)) } });
  fireEvent.click(screen.getByText("Doğrula"));
}

vi.setConfig({ testTimeout: 30_000 });
beforeAll(async () => { await yukle("web"); }, 120_000);
beforeEach(() => { localStorage.clear(); sb.giris.mockClear(); bildirim.hatalar = []; });
afterEach(() => { vi.unstubAllEnvs(); });

it("ayar: boş ya da tanınmayan = kapalı, 'ios' yalnız iOS'ta, 'hepsi' her yerde", async () => {
  const { appleGirisAcik } = await import("@/lib/platformMagaza");
  for (const platform of ["web", "android", "ios"] as const) {
    expect(appleGirisAcik({ ayar: "", platform })).toBe(false);
    expect(appleGirisAcik({ ayar: "evet", platform })).toBe(false);
    expect(appleGirisAcik({ ayar: "hepsi", platform })).toBe(true);
    expect(appleGirisAcik({ ayar: "ios", platform })).toBe(platform === "ios");
  }
});

describe("Apple kapalıyken ekranlar eskisi gibi", () => {
  // Ayar "ios" iken de web ve Android'de hiçbir şey değişmez.
  for (const [p, ayar] of [["web", ""], ["android", ""], ["ios", ""], ["web", "ios"], ["android", "ios"]] as const) {
    it(`${p}, ayar "${ayar}": metinler harfi harfine aynı, Google kapıdan sonra başlar`, async () => {
      const m = await yukle(p, ayar);
      const kart = ciz(<m.AccountCard />, "/ayarlar");
      expect(apple()).toBeNull();
      expect(document.querySelector("[data-test=yedekle-google]")!.textContent).toBe(" Google ile yedekle");
      expect(screen.getByText("İlerleme yalnız bu cihazda. Google ile yedeklersen telefon değişse de kaybolmaz.")).toBeInTheDocument();
      fireEvent.click(screen.getByText("Google ile yedekle"));
      expect(screen.getByText("Google ile giriş yapılacak; ilerleme hesabına yedeklenir.")).toBeInTheDocument();
      expect(sb.giris).not.toHaveBeenCalled();
      kapiyiGec();
      await waitFor(() => expect(sb.giris).toHaveBeenCalledOnce());
      expect(sb.giris.mock.calls[0][0].provider).toBe("google");
      kart.unmount();

      yedekKarti(m);
      expect(apple()).toBeNull();
      expect(document.querySelector("[data-test=yedek-karti]")!.textContent).toBe(
        "İlerlemen kaybolmasınVeli: Google hesabınla yedeklersen telefon değişse de kaldığı yerden sürer.SonraGoogle ile yedekle");
    });
  }

  for (const p of ["web", "android", "ios"] as const) {
    it(`${p}: gizlilik metni Apple'ı anmaz, Google cümleleri aynı`, async () => {
      const m = await yukle(p);
      ciz(<m.PrivacyPolicy />);
      const metin = document.body.textContent!;
      expect(metin).not.toMatch(/Apple/);
      for (const c of [
        "ElifMim (Elif Ba) — Son güncelleme: 21 Aralık 2026",
        "Veli isterse Google hesabıyla giriş yaparak ilerlemeyi yedekler.",
        "Hesap yalnız Google ile ve bir veli doğrulamasından sonra açılır. Hesap Endless Mum ile ortaktır: aynı Google hesabıyla iki uygulamaya da girilebilir.",
        "Google'ın giriş sırasında paylaştığı bilgiler: e-posta adresi, ad ve profil resmi bağlantısı.Harf ve hece",
        "Google ile giriş Google tarafından yapılır. Yazı tipleri Google Fonts'tan yüklenir",
      ]) expect(metin).toContain(c);
    });
  }
});

describe("Apple açıkken (iOS)", () => {
  for (const yer of ["hesap kartı", "yedek kartı"] as const) {
    it(`${yer}: Apple düğmesi veli kapısından geçer, vazgeçilirse giriş başlamaz`, async () => {
      const m = await yukle("ios", "ios");
      if (yer === "hesap kartı") ciz(<m.AccountCard />, "/ayarlar"); else yedekKarti(m);
      expect(screen.getByText("Google ile yedekle"), "Google da durur").toBeInTheDocument();
      expect(document.body.textContent).toMatch(/Hesabınla yedeklersen/);
      fireEvent.click(apple()!);
      expect(kapiSorusu(), "önce kapı").not.toBeNull();
      expect(screen.getByText(/^Apple ile giriş yapılacak/)).toBeInTheDocument();
      fireEvent.click(screen.getByText("Veli misin?").parentElement!.querySelector("button")!);
      expect(kapiSorusu()).toBeNull();
      expect(sb.giris).not.toHaveBeenCalled();

      fireEvent.click(apple()!);
      kapiyiGec();
      await waitFor(() => expect(sb.giris).toHaveBeenCalledOnce());
      expect(sb.giris.mock.calls[0][0]).toMatchObject({ provider: "apple", options: { redirectTo: "com.elifmim.app://auth/callback" } });
      expect(apple()!.disabled, "giriş sürerken ikinci kez basılmaz").toBe(true);

      // Dönüş metinsiz hata verirse ekran Apple'ı anar; düğme yeniden açılır.
      const { NATIVE_AUTH_EVENT } = await import("@/lib/nativeAuth");
      act(() => { window.dispatchEvent(new CustomEvent(NATIVE_AUTH_EVENT, { detail: { ok: false, saglayici: "apple" } })); });
      expect(bildirim.hatalar).toEqual(["Apple girişi tamamlanamadı. Lütfen yeniden deneyin."]);
      expect(apple()!.disabled).toBe(false);
    });
  }

  it("Google düğmesi yine Google'a gider; açılamazsa hata doğru sağlayıcıyı anar", async () => {
    const m = await yukle("ios", "ios");
    ciz(<m.AccountCard />, "/ayarlar");
    fireEvent.click(screen.getByText("Google ile yedekle"));
    kapiyiGec();
    await waitFor(() => expect(sb.giris).toHaveBeenCalledOnce());
    expect(sb.giris.mock.calls[0][0].provider).toBe("google");
    const { NATIVE_AUTH_EVENT } = await import("@/lib/nativeAuth");
    act(() => { window.dispatchEvent(new CustomEvent(NATIVE_AUTH_EVENT, { detail: { ok: true } })); });
    sb.giris.mockResolvedValueOnce({ data: { url: "" }, error: new Error("sağlayıcı kapalı") });
    fireEvent.click(apple()!);
    kapiyiGec();
    await waitFor(() => expect(bildirim.hatalar).toEqual(["Apple ile giriş açılamadı: Giriş sayfası açılamadı. Lütfen yeniden deneyin."]));
  });

  it("gizlilik metni Apple girişini ve saklanan anahtarı söyler", async () => {
    const m = await yukle("ios", "ios");
    ciz(<m.PrivacyPolicy />);
    const metin = document.body.textContent!;
    expect(metin).toContain("Hesap yalnız Google ya da Apple ile ve bir veli doğrulamasından sonra açılır.");
    expect(metin).toContain("aynı Google ya da Apple hesabıyla iki uygulamaya da girilebilir");
    expect(metin).toMatch(/Apple'ın verdiği giriş anahtarı hesap silinene kadar saklanır/);
    expect(metin).toContain("Apple ile giriş Apple tarafından yapılır.");
  });
});

describe("iOS'ta başka mağaza ve platform anılmaz (Apple 2.3.10)", () => {
  /** Silme kartının üç seçeneğini son onaya kadar açar, görünen bütün metni toplar. */
  async function silmeMetni(p: P) {
    const m = await yukle(p, "ios");
    let metin = "";
    for (const dugme of ["Yalnız Elif Ba verisini sil", "Yalnız Endless Mum verisini sil", "Hesabı tamamen sil"]) {
      const r = ciz(<m.HesapSilmeKarti />);
      fireEvent.click(screen.getByText(dugme));
      kapiyiGec();
      metin += document.body.textContent;
      fireEvent.click(screen.getByText("Devam et"));
      metin += document.body.textContent;
      r.unmount();
    }
    const g = ciz(<m.PrivacyPolicy />);
    metin += document.body.textContent;
    g.unmount();
    return metin;
  }
  it("iOS: silme onayları ve gizlilik metninde yok", async () => {
    const metin = await silmeMetni("ios");
    expect(metin).toContain("Endless Mum aboneliği varsa alındığı mağazadan ayrıca iptal edilmelidir.");
    expect(metin).not.toMatch(/Google Play|Android/);
  });
  for (const p of ["android", "web"] as const) {
    it(`${p}: silme metni eskisiyle aynı`, async () => {
      expect(await silmeMetni(p)).toContain("Bu işlem geri alınamaz. Endless Mum aboneliği varsa Google Play'den ayrıca iptal edilmelidir.");
    });
  }

  it("kaynakta 'Google Play' / 'Android' yazan ekran metni yalnız platforma göre ayrılan yerde", () => {
    const dosyalar = (d: string): string[] => readdirSync(d).flatMap((n) => {
      const y = join(d, n);
      return statSync(y).isDirectory() ? (n === "test" ? [] : dosyalar(y)) : /\.tsx?$/.test(n) ? [y] : [];
    });
    const bulunan = dosyalar("src").flatMap((y) => readFileSync(y, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "").split(/\r?\n/).map((l) => l.replace(/(^|\s)\/\/.*$/, ""))
      .filter((l) => /Google Play|Play Store|Android/.test(l)).map((l) => `${y.replace(/\\/g, "/")}: ${l.trim()}`));
    expect(bulunan).toEqual([
      `src/components/HesapSilmeKarti.tsx: : "Bu işlem geri alınamaz. Endless Mum aboneliği varsa Google Play'den ayrıca iptal edilmelidir.";`,
    ]);
  });
});

describe("iOS proje dosyaları", () => {
  const oku = (y: string) => readFileSync(y, "utf8");
  const plist = oku("ios/App/App/Info.plist");

  it("kimlik ve dönüş şeması koddakiyle aynı", async () => {
    const { NATIVE_AUTH_REDIRECT } = await import("@/lib/nativeAuth");
    const sema = plist.match(/<key>CFBundleURLSchemes<\/key>\s*<array>\s*<string>([^<]+)<\/string>/)![1];
    expect(NATIVE_AUTH_REDIRECT.startsWith(`${sema}://`)).toBe(true);
    const kimlikler = [...oku("ios/App/App.xcodeproj/project.pbxproj").matchAll(/PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/g)].map((x) => x[1]);
    expect(new Set(kimlikler)).toEqual(new Set(["com.elifmim.app"]));
    expect(plist).toMatch(/<key>CFBundleDisplayName<\/key>\s*<string>Elif Ba<\/string>/);
    expect(oku("codemagic.yaml")).toMatch(/BUNDLE_ID: com\.elifmim\.app\b/);
  });

  it("izin açıklaması yok (uygulama hiçbir izin istemiyor)", () => {
    expect(plist.match(/NS\w+UsageDescription/g)).toBeNull();
  });

  it("gizlilik bildirimi projeye ekli; izleme ve ödeme yok", () => {
    const b = oku("ios/App/App/PrivacyInfo.xcprivacy");
    expect(oku("ios/App/App.xcodeproj/project.pbxproj")).toContain("PrivacyInfo.xcprivacy in Resources */,");
    expect(b).toMatch(/<key>NSPrivacyTracking<\/key>\s*<false\/>/);
    expect(b).not.toMatch(/Purchase|Audio|PurposeAnalytics|Advertising/);
  });

  it("codemagic.yaml'da anahtar değeri yok, ödeme anahtarı adı da yok", () => {
    const y = oku("codemagic.yaml");
    expect(y).not.toMatch(/BEGIN [A-Z ]*PRIVATE KEY|eyJ[\w-]{10}|appl_\w|REVENUECAT/i);
    for (const ad of ["api_key", "key_id", "issuer_id"]) expect(y).toMatch(new RegExp(`${ad}: \\$APP_STORE_CONNECT_`));
  });
});
