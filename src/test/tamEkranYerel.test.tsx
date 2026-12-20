import { act, fireEvent, render, screen } from "@testing-library/react";
import { TamEkranDugmesi } from "@/components/TamEkranDugmesi";
import { tamEkranGosterilir } from "@/lib/tamEkran";
import { useTamEkranYasami } from "@/hooks/useTamEkranYasami";

// Uygulama içi (Capacitor): Android'de Fullscreen API çalışmıyor, çubukları yerel `TamEkran` eklentisi
// gizliyor. iOS uygulamasında o eklenti yok ve WebView zaten tam ekran → düğme çizilmez (boşa basılan düğme olmasın).

const durum = vi.hoisted(() => ({ platform: "android", ac: vi.fn(async () => {}), kapat: vi.fn(async () => {}) }));
vi.mock("@capacitor/core", () => ({
  Capacitor: { isNativePlatform: () => true, getPlatform: () => durum.platform },
  registerPlugin: () => ({ ac: durum.ac, kapat: durum.kapat }),
}));
vi.mock("@/pages/games/_shared", () => ({ getGameLang: () => "tr" }));

function Oyun() { useTamEkranYasami(); return <TamEkranDugmesi className="x" />; }

beforeEach(() => { durum.ac.mockClear(); durum.kapat.mockClear(); });

describe("uygulamada tam ekran", () => {
  it("Android: oyun açılınca çubuklar gizlenir, düğme geri getirir, çıkınca kapanır", async () => {
    durum.platform = "android";
    const { unmount } = render(<Oyun />);
    await act(async () => {});
    expect(durum.ac).toHaveBeenCalledOnce();
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Tam ekrandan çık" })); });
    expect(durum.kapat).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Tam ekran" })).toBeInTheDocument();
    unmount();
    await act(async () => {});
    expect(durum.kapat).toHaveBeenCalledTimes(2);
  });

  it("iOS uygulaması: düğme yok, eklenti hiç çağrılmaz", async () => {
    durum.platform = "ios";
    expect(tamEkranGosterilir()).toBe(false);
    const { container } = render(<Oyun />);
    await act(async () => {});
    expect(container.querySelector("[data-test=tam-ekran]")).toBeNull();
    expect(durum.ac).not.toHaveBeenCalled();
  });
});
