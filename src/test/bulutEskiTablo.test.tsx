// 🚫 GİRİŞLİYKEN ENDLESS MUM'UN ESKİ TABLOLARINA HİÇ İSTEK GİTMEZ (21 Aralık 2026).
// Ortak sözleşme: letter_stats, record_letter_answer, game_sessions, screen_views, learning_milestones,
// paywall_events, profiles, subscriptions, user_roles Endless Mum'undur; Elif Ba bunlara girişliyken
// YAZMAZ ve OKUMAZ (yoksa Endless Mum'un verisini bozar ya da aboneliğini/kozmetiğini açar).
// Yöntem: Supabase istemcisinin yerine GİRİŞLİ bir taklit konur; uygulamanın hesap katmanı, Ayarlar
// sayfası, cevap kaydı ve oyun oturumu kancası çalıştırılır; giden HER istek sayılır.
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { SahteBulut, bitir } from "./_sahteBulut";

const kayit = vi.hoisted(() => ({ bulut: null as unknown as SahteBulut }));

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
      signOut: async () => ({ error: null }),
      signInWithOAuth: async () => ({ error: null }),
    },
  };
  return { supabase };
});

import { AuthProvider } from "@/hooks/useAuth";
import { useSubscription } from "@/hooks/useSubscription";
import { recordSrsAnswer, setActiveStudentScope } from "@/data/srs";
import { startGameSession, endGameSession } from "@/lib/analytics";
import { useGameSession } from "@/hooks/useGameSession";
import { __bulutSifirla, bulutKullanici, esitle } from "@/lib/bulutIlerleme";
import Settings from "@/pages/Settings";
import { YedekKarti } from "@/components/YedekKarti";
import { HesapSahibiSorusu } from "@/components/HesapSahibiSorusu";

const IZINLI_TABLO = new Set(["srs_entries", "uygulama_durumu"]);
const IZINLI_RPC = new Set(["srs_birlestir"]);

function Abone() {
  const s = useSubscription();
  useGameSession("balon");
  return <span data-testid="abone">{String(s.isPremium)}-{String(s.isAdmin)}-{String(s.hasSuperMode)}</span>;
}

beforeEach(() => {
  localStorage.clear();
  setActiveStudentScope(null);
  __bulutSifirla();
  kayit.bulut = new SahteBulut();
});

describe("🚫 Elif Ba girişliyken Endless Mum'un eski tablolarına dokunmaz", () => {
  it("giriş + Ayarlar + cevaplar + oyun oturumu: yalnız srs_entries / uygulama_durumu / srs_birlestir", async () => {
    render(
      <HelmetProvider>
      <MemoryRouter initialEntries={["/ayarlar"]}>
        <AuthProvider>
          <Settings />
          <Abone />
          <YedekKarti />
          <HesapSahibiSorusu />
        </AuthProvider>
      </MemoryRouter>
      </HelmetProvider>,
    );
    await act(async () => { await bitir(); });
    // Ayarlar'daki hesap kartı girişli hâli gösteriyor (oturum gerçekten açıldı).
    expect(await screen.findByText("veli@ornek.com")).toBeInTheDocument();
    await act(async () => {
      await recordSrsAnswer("quiz", "elif-be", "elif", true, { responseMs: 900 });
      await recordSrsAnswer("games", "elif-be", "be", false, { responseMs: 1200 });
      const id = await startGameSession("balon");
      await endGameSession(id, { startedAt: Date.now() - 1000, correct: 1 });
      await new Promise((r) => setTimeout(r, 1700)); // toplu gönderim beklemesi (SRS_BEKLE_MS)
      await esitle();
      await bitir();
    });
    expect(screen.getByTestId("abone").textContent, "Endless Mum'un aboneliği/yönetici rolü okunmaz; süper mod açık").toBe("false-false-true");

    const b = kayit.bulut;
    expect(b.istekler.length, "bulut yedeği gerçekten çalıştı").toBeGreaterThan(3);
    const tablolar = new Set(b.istekler.filter((i) => i.tur === "from").map((i) => i.ad));
    const rpcler = new Set(b.istekler.filter((i) => i.tur === "rpc").map((i) => i.ad));
    const fonksiyonlar = b.istekler.filter((i) => i.tur === "invoke").map((i) => i.ad);
    expect([...tablolar].filter((t) => !IZINLI_TABLO.has(t)), "izinsiz tablo").toEqual([]);
    expect([...rpcler].filter((f) => !IZINLI_RPC.has(f)), "izinsiz RPC").toEqual([]);
    expect(fonksiyonlar, "kendiliğinden Edge Function çağrılmaz").toEqual([]);
    // Cevaplar gerçekten yedeklendi — Elif Ba'nın ad alanıyla.
    expect(b.srs.map((r) => `${r.ns}/${r.item_id}`).sort()).toEqual(["eb-games/be", "eb-quiz/elif"]);
    bulutKullanici(null);
  }, 15_000);
});
