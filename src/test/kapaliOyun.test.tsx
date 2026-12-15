import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import Games from "@/pages/Games";
import Game from "@/pages/Game";
import { KAPALI_OYUNLAR, kapaliOyunYerine, oyunKapali } from "@/lib/kapaliOyun";

// ElifBa Koşusu (subway) kapalı, yerine Ray Koşusu (13 Aralık 2026). Geri açılınca bu dosyadaki subway beklentileri güncellenir.
vi.mock("@/components/RouteHead", () => ({ RouteHead: () => null }));

function Yer() {
  return <div data-testid="yer">{useLocation().pathname}</div>;
}

describe("kapalı oyun: ElifBa Koşusu", () => {
  it("bayrak tek yerde: subway kapalı, eski adres Ray Koşusu'na gider", () => {
    expect(KAPALI_OYUNLAR.has("subway")).toBe(true);
    expect(oyunKapali("subway")).toBe(true);
    expect(oyunKapali("raylar")).toBe(false);
    expect(kapaliOyunYerine("subway")).toBe("/oyunlar/raylar");
    expect(kapaliOyunYerine("terazi")).toBe("/oyunlar");
  });

  it("Oyunlar listesinde ElifBa Koşusu yok, Ray Koşusu Zor oyunların başında", () => {
    render(<MemoryRouter><Games /></MemoryRouter>);
    expect(screen.queryByText("ElifBa Koşusu")).not.toBeInTheDocument();
    const linkler = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(linkler).not.toContain("/oyunlar/subway");
    // Dolap düğmesi oyun değil (listenin üstünde durur).
    const oyunlar = linkler.filter((h) => h?.startsWith("/oyunlar/") && !h.startsWith("/oyunlar/dolap"));
    expect(oyunlar[0]).toBe("/oyunlar/raylar");
    expect(screen.getByText("Ray Koşusu")).toBeInTheDocument();
  });

  it("/oyunlar/subway adresi /oyunlar/raylar'a yönlenir", () => {
    render(
      <MemoryRouter initialEntries={["/oyunlar/subway"]}>
        <Routes>
          <Route path="/oyunlar/raylar" element={<Yer />} />
          <Route path="/oyunlar/:gameId" element={<Game />} />
          <Route path="*" element={<Yer />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByTestId("yer")).toHaveTextContent("/oyunlar/raylar");
  });
});

// Dinî hassasiyet (13 Aralık 2026): harfe zarar verilen üç oyun kapalı. Oyun düzeltilip açılınca id buradan çıkarılır.
describe("kapalı oyun: harfe zarar verilen üç oyun", () => {
  const UC = [["balloon", "Balon Patlatma"], ["runner", "Uzay Savaşı"], ["snake", "Yılan Oyunu"]] as const;

  it("listede görünmezler", () => {
    render(<MemoryRouter><Games /></MemoryRouter>);
    const linkler = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    for (const [id, ad] of UC) {
      expect(oyunKapali(id)).toBe(true);
      expect(screen.queryByText(ad)).not.toBeInTheDocument();
      expect(linkler).not.toContain(`/oyunlar/${id}`);
    }
  });

  it.each(UC)("/oyunlar/%s adresi listeye döner", (id) => {
    render(
      <MemoryRouter initialEntries={[`/oyunlar/${id}`]}>
        <Routes>
          <Route path="/oyunlar/:gameId" element={<Game />} />
          <Route path="*" element={<Yer />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByTestId("yer")).toHaveTextContent("/oyunlar");
  });
});
