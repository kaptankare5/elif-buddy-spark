import { GOMULU_YUK_SONRASI_MS, GOMULU_ZAMAN_ASIMI_MS } from "@/components/GomuluPerde";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Macera from "@/pages/Macera";
import * as T from "@/lib/soruTemposu";
import { readFileSync } from "node:fs";
import { MACERA_ONEK, MACERA_OYUN_KIMLIGI } from "@/pages/games/_gomuluMacera";
import { SUPER_MODE_GAMES } from "@/lib/gameMode";

vi.mock("@/components/RouteHead", () => ({ RouteHead: () => null }));
vi.mock("@/pages/games/_shared", () => ({ gamePool: () => [], shuffle: <T,>(a: T[]) => a, pickWrongs: () => [] }));
vi.mock("@/pages/games/_ciftlikDil", () => ({ elifbaDili: () => "tr" }));
const oturum = vi.hoisted(() => ({
  baslat: vi.fn(async (_oyun: string, _konu?: string | null) => "oturum-1" as string | null),
  bitir: vi.fn(async (_id: string | null, _s: { startedAt: number }) => {}),
}));
vi.mock("@/lib/analytics", () => ({ startGameSession: oturum.baslat, endGameSession: oturum.bitir }));

function openGame() {
  const view = render(<MemoryRouter><Macera /></MemoryRouter>);
  const iframe = screen.getByTitle("Küp Macerası") as HTMLIFrameElement;
  return { ...view, iframe };
}
function notify(iframe: HTMLIFrameElement, type: string, origin = window.location.origin, source: unknown = iframe.contentWindow) {
  fireEvent(window, new MessageEvent("message", { source: source as Window, origin, data: { type } }));
}

describe("Küp Macerası kabuğu", () => {
  it("yerel paketi dille açar, hazır haberini yalnız kendi iframe'inden ve kökeninden kabul eder", () => {
    const { iframe } = openGame();
    expect(iframe.getAttribute("src")).toBe("/games/macera/index.html?gomulu=1&hassas=1&dil=tr");
    expect(screen.getByRole("link", { name: "← Oyunlar" })).toHaveAttribute("href", "/oyunlar");
    notify(iframe, "endlessmum:macera-ready", "https://unrelated.example");
    expect(screen.getByRole("status")).toBeInTheDocument();
    notify(iframe, "endlessmum:macera-ready", window.location.origin, null);
    expect(screen.getByRole("status")).toBeInTheDocument();
    // Survival'ın hazır mesajı bu oyunu açmaz
    notify(iframe, "endlessmum:survival-ready");
    expect(screen.getByRole("status")).toBeInTheDocument();
    notify(iframe, "endlessmum:macera-ready");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("sayfadan çıkınca oyunun dispose'u çağrılır", () => {
    const { iframe, unmount } = openGame();
    const dispose = vi.fn();
    Object.assign(iframe.contentWindow!, { endlessMacera: { ready: true, dispose } });
    notify(iframe, "endlessmum:macera-ready");
    unmount();
    expect(dispose).toHaveBeenCalledOnce();
  });

  it("oyun oturumu \"macera\" kimliğiyle açılır, sayfadan çıkınca süresiyle kapanır (öbür oyunların Game.tsx kaydı gibi)", async () => {
    oturum.baslat.mockClear(); oturum.bitir.mockClear();
    const { unmount } = openGame();
    expect(oturum.baslat).toHaveBeenCalledWith("macera", undefined);
    await act(async () => { await Promise.resolve(); });
    unmount();
    expect(oturum.bitir).toHaveBeenCalledOnce();
    expect(oturum.bitir.mock.calls[0][0]).toBe("oturum-1");
    expect(oturum.bitir.mock.calls[0][1]).toMatchObject({ startedAt: expect.any(Number) });
  });

  it("açılış hatasında yeni iframe ile yeniden dener", () => {
    const { iframe } = openGame();
    notify(iframe, "endlessmum:macera-error");
    expect(screen.getByRole("alert")).toHaveTextContent("Oyun başlatılamadı");
    fireEvent.click(screen.getByRole("button", { name: "Yeniden dene" }));
    expect(screen.getByTitle("Küp Macerası")).not.toBe(iframe);
    expect(screen.getByRole("status")).toHaveTextContent("Macera hazırlanıyor");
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
    notify(iframe, "endlessmum:macera-ready");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    unmount();
    vi.useRealTimers();
  });

  it("çerçeve yüklendikten sonra paket hazır dediyse süre dolunca hata çıkmaz", () => {
    vi.useFakeTimers();
    const { iframe, unmount } = openGame();
    fireEvent.load(iframe);
    notify(iframe, "endlessmum:macera-ready");
    act(() => { vi.advanceTimersByTime(GOMULU_ZAMAN_ASIMI_MS); });
    expect(screen.queryByRole("alert")).toBeNull();
    unmount();
    vi.useRealTimers();
  });

  it("dinî hassasiyet: paket hep ?hassas=1 ile açılır (harf panosu patlamaz, efekt melodisiz, kalkanda artı süs yok)", () => {
    const { iframe } = openGame();
    expect(new URL(iframe.src, "http://x").searchParams.get("hassas")).toBe("1");
  });

  it("görünen adda silah yok", () => {
    openGame();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Küp Macerası");
    expect(document.body.textContent ?? "").not.toMatch(/sword|kılıç|silah/i);
  });
});

describe("Küp Macerası: etkin süre", () => {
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
  it("/oyunlar/macera girdisiz de sayılır; düz oyunlar sayfası 60 sn'de durur", () => {
    const macera = girdisizSure("/oyunlar/macera");
    const duz = girdisizSure("/oyunlar");
    expect(macera).toBeGreaterThanOrEqual(170);
    expect(duz).toBeLessThanOrEqual(T.BOSTA_SN + T.IZLEME_SN);
    expect(girdisizSure("/oyunlar/maceralar"), "benzer ad tanınmaz").toBeLessThanOrEqual(T.BOSTA_SN + T.IZLEME_SN);
  });
});

describe("Küp Macerası: kayıtlar", () => {
  it("ön ek ve oyun kimliği \"macera\"; süper modda görünür", () => {
    expect(MACERA_ONEK).toBe("macera");
    expect(MACERA_OYUN_KIMLIGI).toBe("macera");
    expect(SUPER_MODE_GAMES.has("macera")).toBe(true);
  });

  it("rota :gameId'den önce ve lazy; eski Elif Ba Macerası (platform) listede yerinde", () => {
    const app = readFileSync("src/App.tsx", "utf8");
    expect(app).toMatch(/const Macera = lazyYukle\(\(\) => import\("\.\/pages\/Macera\.tsx"\)\)/);
    expect(app.indexOf('path="/oyunlar/macera"')).toBeGreaterThan(-1);
    expect(app.indexOf('path="/oyunlar/macera"')).toBeLessThan(app.indexOf('path="/oyunlar/:gameId"'));
    const liste = readFileSync("src/pages/Games.tsx", "utf8");
    expect(liste).toMatch(/id: "platform"[^\n]*\n(?:\s*\/\/[^\n]*\n)*\s*\{ id: "macera", title: "Küp Macerası"/);
  });
});
