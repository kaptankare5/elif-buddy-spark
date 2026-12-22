// 🏪 Mağaza öncesi taramada (21-22 Aralık 2026) düzeltilen üç yer geri gelmesin:
//  · konu videosu bitince YouTube'un rastgele önerileri çocuğa çıkıyordu,
//  · kilitli konunun kart adresi olmayan bir sayfaya (404) gidiyordu,
//  · test ve araştırma araçlarının düğmeleri mağaza paketinde de görünüyordu.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";

vi.mock("@/components/RouteHead", () => ({ RouteHead: () => null }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    },
  },
}));

import { AuthProvider } from "@/hooks/useAuth";
import { setActiveStudentScope } from "@/data/srs";
import { SUBJECTS } from "@/data/subjects";
import { isTopicUnlocked } from "@/lib/unlock";
import Flashcard from "@/pages/Flashcard";
import Settings from "@/pages/Settings";
import Topic from "@/pages/Topic";

const KONULAR = SUBJECTS.flatMap((s) => s.topics.map((t) => ({ ders: s.id, konu: t })));

function Yer() {
  return <div data-testid="yer">{useLocation().pathname}</div>;
}
const ac = (yol: string) => render(
  <MemoryRouter initialEntries={[yol]}>
    <Routes>
      <Route path="/konu/:subjectId/:topicId" element={<Topic />} />
      <Route path="/konu/:subjectId/:topicId/flashcard" element={<Flashcard />} />
      <Route path="*" element={<Yer />} />
    </Routes>
  </MemoryRouter>,
);

beforeEach(() => { localStorage.clear(); setActiveStudentScope(null); });
afterEach(() => { vi.unstubAllEnvs(); });

describe("konu videosu", () => {
  const videolu = KONULAR.filter(({ konu }) => konu.video);

  it("videolu konu var (aşağıdaki sınama boş geçmesin)", () => {
    expect(videolu.length).toBeGreaterThan(0);
  });

  it.each(videolu.map((k) => [k.konu.title, k] as const))("%s: çerezsiz oynatıcı, öneriler yalnız aynı kanaldan", (_ad, { ders, konu }) => {
    localStorage.setItem("elifba-test-panel-v1", "1");
    localStorage.setItem("elifba-test-unlock-v1", "1"); // videolu konular taze cihazda kilitli
    ac(`/konu/${ders}/${konu.id}`);
    const adres = new URL(screen.getByTitle<HTMLIFrameElement>(`${konu.title} videosu`).src);
    expect(adres.host).toBe("www.youtube-nocookie.com");
    expect(adres.pathname).toBe(`/embed/${new URL(konu.video!).searchParams.get("v")}`);
    expect(adres.searchParams.get("rel")).toBe("0");
  });
});

describe("kilitli konunun kart adresi", () => {
  it("taze cihazda her kilitli konu ana sayfaya döner; açık konu yerinde kalır", () => {
    const kilitli = KONULAR.filter(({ konu }) => !isTopicUnlocked(konu.id));
    expect(kilitli.length).toBeGreaterThan(0);
    for (const { ders, konu } of kilitli) {
      const { unmount } = ac(`/konu/${ders}/${konu.id}/flashcard`);
      expect(screen.getByTestId("yer"), konu.id).toHaveTextContent(/^\/$/);
      unmount();
    }
    ac("/konu/elifba/harfler/flashcard");
    expect(screen.queryByTestId("yer")).toBeNull();
  });
});

describe("Ayarlar'da test ve araştırma araçları", () => {
  async function ayarlar(paket: { DEV: boolean; MODE: string }) {
    vi.stubEnv("DEV", paket.DEV);
    vi.stubEnv("MODE", paket.MODE);
    render(<MemoryRouter initialEntries={["/ayarlar"]}><AuthProvider><Settings /></AuthProvider></MemoryRouter>);
    await act(async () => { await Promise.resolve(); });
    const adresler = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    return {
      veli: adresler.includes("/veli"),
      araclar: [adresler.includes("/olcum"), adresler.includes("/deney"), screen.queryByText("Test Paneli") !== null],
    };
  }

  it("mağaza paketinde hiçbiri görünmez, eski cihazda test anahtarları açık kalmış olsa da", async () => {
    localStorage.setItem("elifba-test-panel-v1", "1");
    localStorage.setItem("elifba-test-unlock-v1", "1");
    expect(await ayarlar({ DEV: false, MODE: "production" })).toEqual({ veli: true, araclar: [false, false, false] });
  });

  it.each([["geliştirmede", { DEV: true, MODE: "development" }], ["test paketinde", { DEV: false, MODE: "internal" }]] as const)(
    "%s üçü de görünür", async (_ad, paket) => {
      expect(await ayarlar(paket)).toEqual({ veli: true, araclar: [true, true, true] });
    });
});
