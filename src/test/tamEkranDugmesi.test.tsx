import { act, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { MemoryRouter } from "react-router-dom";
import { TamEkranDugmesi } from "@/components/TamEkranDugmesi";
import { tamEkranGosterilir } from "@/lib/tamEkran";
import { PageHeader } from "@/components/PageHeader";

// Kullanıcı (20 Aralık 2026): "bazı oyunlar tam ekran olmadan düzgün olmuyor, gerekli oyunlara tam ekran
// simgesi ekle; iOS'ta kontrol eden telefonum yok". Kurallar: (1) Fullscreen API olan tarayıcıda düğme belgenin
// kökünü tam ekran yapar; (2) iPhone Safari'de (API yok) düğme yine görünür ve "Ana Ekrana Ekle" yolunu anlatır;
// (3) ana ekrandan açılmış sitede düğme yok (zaten adres çubuğu yok); (4) gereken oyunlarda düğme var.

vi.mock("@/pages/games/_shared", () => ({ getGameLang: () => "tr" }));

const ilkUA = navigator.userAgent;
const ilkMatchMedia = window.matchMedia;
const ilkIstek = HTMLElement.prototype.requestFullscreen;
function ua(deger: string) { Object.defineProperty(navigator, "userAgent", { configurable: true, get: () => deger }); }
function anaEkran(evet: boolean) {
  window.matchMedia = ((q: string) => ({
    matches: evet && q.includes("standalone"), media: q, onchange: null,
    addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";
const SINIF = "h-11 w-11";

afterEach(() => {
  ua(ilkUA);
  window.matchMedia = ilkMatchMedia;
  HTMLElement.prototype.requestFullscreen = ilkIstek;
  Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => null });
});

describe("TamEkranDugmesi", () => {
  it("Fullscreen API olan tarayıcıda belgenin kökünü tam ekran yapar, simge 'çık'a döner", async () => {
    ua(ANDROID); anaEkran(false);
    const istek = vi.fn(async function (this: HTMLElement) {
      Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => this });
    });
    HTMLElement.prototype.requestFullscreen = istek;
    render(<TamEkranDugmesi className={SINIF} />);
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Tam ekran" })); });
    expect(istek).toHaveBeenCalledOnce();
    expect(istek.mock.contexts[0]).toBe(document.documentElement);
    expect(screen.getByRole("button", { name: "Tam ekrandan çık" })).toBeInTheDocument();
  });

  it("iPhone Safari'de (öğe tam ekranı yok) düğme görünür, basınca 'Ana Ekrana Ekle' yolunu anlatır", async () => {
    ua(IPHONE); anaEkran(false);
    // iPhone Safari'de öğelerde requestFullscreen yok
    (HTMLElement.prototype as unknown as { requestFullscreen?: unknown }).requestFullscreen = undefined;
    expect(tamEkranGosterilir()).toBe(true);
    render(<TamEkranDugmesi className={SINIF} />);
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Tam ekran" })); });
    const ipucu = screen.getByRole("dialog", { name: "iPhone'da tam ekran" });
    expect(ipucu.textContent).toContain("Ana Ekrana Ekle");
    fireEvent.click(screen.getByRole("button", { name: "Tamam" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("ana ekrandan açılmış sitede (adres çubuğu yok) düğme çizilmez", () => {
    ua(IPHONE); anaEkran(true);
    const { container } = render(<TamEkranDugmesi className={SINIF} />);
    expect(container.querySelector("[data-test=tam-ekran]")).toBeNull();
  });

  it("API'siz, iPhone olmayan tarayıcıda işe yaramayan düğme çizilmez", () => {
    ua(ANDROID); anaEkran(false);
    (HTMLElement.prototype as unknown as { requestFullscreen?: unknown }).requestFullscreen = undefined;
    expect(tamEkranGosterilir()).toBe(false);
  });

  it("PageHeader yalnız istenince düğme koyar", () => {
    ua(ANDROID); anaEkran(false);
    HTMLElement.prototype.requestFullscreen = vi.fn(async () => {});
    const { rerender } = render(<MemoryRouter><PageHeader title="Oyun" /></MemoryRouter>);
    expect(screen.queryByRole("button", { name: "Tam ekran" })).toBeNull();
    rerender(<MemoryRouter><PageHeader title="Oyun" tamEkran /></MemoryRouter>);
    expect(screen.getByRole("button", { name: "Tam ekran" })).toBeInTheDocument();
  });
});

describe("tam ekran isteyen oyunlarda düğme var", () => {
  // Oyunlar three.js/tuval çizdiği için jsdom'da açılmıyor; bekçi kaynağa bakar.
  const oku = (p: string) => readFileSync(p, "utf8");
  it.each([
    ["Macera", "src/pages/games/PlatformGame.tsx", /<PageHeader[^>]*\btamEkran\b/],
    ["Parti", "src/pages/games/PartyGame.tsx", /<TamEkranDugmesi/],
    ["Yarış", "src/pages/games/KartGame.tsx", /<TamEkranDugmesi/],
  ])("%s", (_ad, dosya, desen) => {
    const k = oku(dosya);
    expect(k).toMatch(desen);
    expect(k).toMatch(/useTamEkranYasami\(\)/);
  });
});
