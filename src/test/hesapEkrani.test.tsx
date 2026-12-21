// 🔍 Hesap ekranı — bağımsız denetimin bulduğu iki açık (21 Aralık 2026):
//  3 · "Hesaptan silme" seçenekleri veli kapısından geçmeden onaya gidiyordu (gizlilik metni kapı diyor).
//  5 · Çıkış, Supabase'in varsayılanıyla BÜTÜN oturumları kapatıyordu: hesap Endless Mum ile ortak
//      olduğu için Elif Ba'dan çıkmak Endless Mum'daki oturumu da düşürürdü. Yalnız bu cihaz kapanmalı.
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { SahteBulut, bitir } from "./_sahteBulut";

const kayit = vi.hoisted(() => ({ bulut: null as unknown as SahteBulut, cikislar: [] as string[] }));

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
      signOut: async (o?: { scope?: string }) => { kayit.cikislar.push(o?.scope ?? "global"); return { error: null }; },
      signInWithOAuth: async () => ({ error: null }),
    },
  };
  return { supabase };
});

import { AuthProvider } from "@/hooks/useAuth";
import { setActiveStudentScope } from "@/data/srs";
import { __bulutSifirla, bulutKullanici } from "@/lib/bulutIlerleme";
import Settings from "@/pages/Settings";

beforeEach(() => {
  localStorage.clear();
  setActiveStudentScope(null);
  __bulutSifirla();
  kayit.bulut = new SahteBulut();
  kayit.cikislar = [];
});

async function ayarlar() {
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={["/ayarlar"]}>
        <AuthProvider>
          <Settings />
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
});
