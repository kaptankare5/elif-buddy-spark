import { GOMULU_YUK_SONRASI_MS, GOMULU_ZAMAN_ASIMI_MS } from "@/components/GomuluPerde";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SwordRails from "@/pages/SwordRails";
import * as T from "@/lib/soruTemposu";

vi.mock("@/components/RouteHead", () => ({ RouteHead: () => null }));
vi.mock("@/pages/games/_shared", () => ({ gamePool: () => [], shuffle: <T,>(a: T[]) => a, pickWrongs: () => [] }));
vi.mock("@/pages/games/_ciftlikDil", () => ({ elifbaDili: () => "tr" }));
const oturum = vi.hoisted(() => ({
  baslat: vi.fn(async (_oyun: string, _konu?: string | null) => "oturum-1" as string | null),
  bitir: vi.fn(async (_id: string | null, _s: { startedAt: number }) => {}),
}));
vi.mock("@/lib/analytics", () => ({ startGameSession: oturum.baslat, endGameSession: oturum.bitir }));

function openGame() {
  const view = render(<MemoryRouter><SwordRails /></MemoryRouter>);
  const iframe = screen.getByTitle("Ray Koşusu") as HTMLIFrameElement;
  return { ...view, iframe };
}
function notify(iframe: HTMLIFrameElement, type: string, origin = window.location.origin, source: unknown = iframe.contentWindow) {
  fireEvent(window, new MessageEvent("message", { source: source as Window, origin, data: { type } }));
}

describe("Ray Koşusu kabuğu", () => {
  it("yerel paketi dille açar, hazır haberini yalnız kendi iframe'inden ve kökeninden kabul eder", () => {
    const { iframe } = openGame();
    expect(iframe.getAttribute("src")).toBe("/games/sword-rails/index.html?dil=tr&hassas=1");
    expect(screen.getByRole("link", { name: "← Oyunlar" })).toHaveAttribute("href", "/oyunlar");
    notify(iframe, "endlessmum:raylar-ready", "https://unrelated.example");
    expect(screen.getByRole("status")).toBeInTheDocument();
    notify(iframe, "endlessmum:raylar-ready", window.location.origin, null);
    expect(screen.getByRole("status")).toBeInTheDocument();
    // Survival'ın hazır mesajı bu oyunu açmaz
    notify(iframe, "endlessmum:survival-ready");
    expect(screen.getByRole("status")).toBeInTheDocument();
    notify(iframe, "endlessmum:raylar-ready");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("sayfadan çıkınca oyunun dispose'u çağrılır", () => {
    const { iframe, unmount } = openGame();
    const dispose = vi.fn();
    Object.assign(iframe.contentWindow!, { endlessRaylar: { ready: true, dispose } });
    notify(iframe, "endlessmum:raylar-ready");
    unmount();
    expect(dispose).toHaveBeenCalledOnce();
  });

  it("oyun oturumu \"raylar\" kimliğiyle açılır, sayfadan çıkınca süresiyle kapanır (öbür oyunların Game.tsx kaydı gibi)", async () => {
    oturum.baslat.mockClear(); oturum.bitir.mockClear();
    const { unmount } = openGame();
    expect(oturum.baslat).toHaveBeenCalledWith("raylar", undefined);
    await act(async () => { await Promise.resolve(); });
    unmount();
    expect(oturum.bitir).toHaveBeenCalledOnce();
    expect(oturum.bitir.mock.calls[0][0]).toBe("oturum-1");
    expect(oturum.bitir.mock.calls[0][1]).toMatchObject({ startedAt: expect.any(Number) });
  });

  it("açılış hatasında yeni iframe ile yeniden dener", () => {
    const { iframe } = openGame();
    notify(iframe, "endlessmum:raylar-error");
    expect(screen.getByRole("alert")).toHaveTextContent("Oyun başlatılamadı");
    fireEvent.click(screen.getByRole("button", { name: "Yeniden dene" }));
    expect(screen.getByTitle("Ray Koşusu")).not.toBe(iframe);
    expect(screen.getByRole("status")).toHaveTextContent("Tren hazırlanıyor");
  });

  it("çerçeve hiç yüklenmezse son çare süresi dolunca yeniden denenebilir hata; dolmadan çıkmaz", () => {
    vi.useFakeTimers();
    const { unmount } = openGame();
    act(() => { vi.advanceTimersByTime(GOMULU_ZAMAN_ASIMI_MS - 1); });
    expect(screen.queryByRole("alert")).toBeNull();
    act(() => { vi.advanceTimersByTime(1); });
    expect(screen.getByRole("alert")).toHaveTextContent("Oyun başlatılamadı");
    unmount();
    vi.useRealTimers();
  });

  it("çerçeve yüklendi ama paket hazır demedi (kodu inemedi): kısa sürede hata; geç de olsa hazır derse oyun açılır", () => {
    vi.useFakeTimers();
    const { iframe, unmount } = openGame();
    fireEvent.load(iframe);
    act(() => { vi.advanceTimersByTime(GOMULU_YUK_SONRASI_MS - 1); });
    expect(screen.queryByRole("alert")).toBeNull();
    act(() => { vi.advanceTimersByTime(1); });
    expect(screen.getByRole("alert")).toHaveTextContent("Oyun başlatılamadı");
    notify(iframe, "endlessmum:raylar-ready");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    unmount();
    vi.useRealTimers();
  });

  it("çerçeve yüklendikten sonra paket hazır dediyse süre dolunca hata çıkmaz", () => {
    vi.useFakeTimers();
    const { iframe, unmount } = openGame();
    fireEvent.load(iframe);
    notify(iframe, "endlessmum:raylar-ready");
    act(() => { vi.advanceTimersByTime(GOMULU_ZAMAN_ASIMI_MS); });
    expect(screen.queryByRole("alert")).toBeNull();
    unmount();
    vi.useRealTimers();
  });

  it("dinî hassasiyet: paket hep ?hassas=1 ile açılır (harf panosu patlamaz, efekt melodisiz, kalkanda artı süs yok)", () => {
    const { iframe } = openGame();
    expect(new URL(iframe.src, "http://x").searchParams.get("hassas")).toBe("1");
  });

  it("görünen adda silah yok (\"Sword\" çalışma adıydı)", () => {
    openGame();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ray Koşusu");
    expect(document.body.textContent ?? "").not.toMatch(/sword|kılıç/i);
  });
});

describe("Ray Koşusu: etkin süre", () => {
  // Oyun iframe'de: dokunuşlar üst pencereye ulaşmaz. Görünür oyun sayfası girdisiz de etkin sayılmalı (Survival gibi);
  // sıradan bir sayfada girdisiz 60 sn'den sonra süre durur.
  function girdisizSure(yol: string) {
    localStorage.clear();
    vi.useFakeTimers();
    window.history.pushState({}, "", yol);
    const sok = T.tempoIzleyiciKur();
    vi.advanceTimersByTime(3 * 60_000);
    sok();
    vi.useRealTimers();
    window.history.pushState({}, "", "/");
    return (JSON.parse(localStorage.getItem("elifba-soru-temposu-v1") ?? "{}") as { toplamSn?: number }).toplamSn ?? 0;
  }
  it("/oyunlar/raylar girdisiz de sayılır; düz oyunlar sayfası 60 sn'de durur", () => {
    const raylar = girdisizSure("/oyunlar/raylar");
    const duz = girdisizSure("/oyunlar");
    expect(raylar).toBeGreaterThanOrEqual(170);
    expect(duz).toBeLessThanOrEqual(T.BOSTA_SN + T.IZLEME_SN);
    expect(girdisizSure("/oyunlar/raylarx"), "benzer ad tanınmaz").toBeLessThanOrEqual(T.BOSTA_SN + T.IZLEME_SN);
  });
});
