// 🔍 Hesaptan silme ekranı: cihazdaki ilerleme silinmediyse ekran yalnız olanı söyler (Endless Mum
// `47d04afe` ile aynı). Silme sürerken oturum kapanıp yerel veri başka hesabın olunca yerele dokunulmaz;
// ekran "hesaptan ve bu cihazdan silindi" DEMEMELİ.
// Veli kapısı ve iki adımlı onay (3 sn geri sayım) burada sınanmaz: ikisi de `hesapEkrani.test.tsx`te.
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import { SahteBulut, bitir, e } from "./_sahteBulut";

const kayit = vi.hoisted(() => ({ basarilar: [] as string[], hatalar: [] as string[] }));

vi.mock("sonner", () => ({
  toast: Object.assign(() => {}, {
    error: (m: string) => { kayit.hatalar.push(m); },
    success: (m: string) => { kayit.basarilar.push(m); },
    message: () => {},
  }),
}));
vi.mock("@/components/ParentGate", () => ({
  ParentGate: ({ open, onPass }: { open: boolean; onPass: () => void }) =>
    open ? <button type="button" onClick={onPass}>kapıdan geç</button> : null,
}));
vi.mock("@/components/ConfirmDestructive", () => ({
  ConfirmDestructive: ({ open, onConfirm }: { open: boolean; onConfirm: () => Promise<void> | void }) =>
    open ? <button type="button" onClick={() => { void onConfirm(); }}>onayla</button> : null,
}));

import * as B from "@/lib/bulutIlerleme";
import * as K from "@/lib/bulutKayit";
import { oturumDegisti, kararTemizle } from "@/lib/yerelSahip";
import { setActiveStudentScope } from "@/data/srs";
import { HesapSilmeKarti } from "@/components/HesapSilmeKarti";

const A = "aaaaaaaa-0000-0000-0000-000000000001";
const Bk = "bbbbbbbb-0000-0000-0000-000000000002";
const QUIZ = "elifba-srs-quiz-guest-v1";
let bulut: SahteBulut;

beforeEach(() => {
  localStorage.clear();
  setActiveStudentScope(null);
  B.__bulutSifirla();
  K.__kayitSifirla();
  kararTemizle();
  bulut = new SahteBulut();
  bulut.rpcVar.add("uygulama_verisini_sil");
  bulut.fonksiyonVar.add("hesap-sil");
  kayit.basarilar = [];
  kayit.hatalar = [];
});

/** Sunucu silerken oturum kapanır ve cihazdaki ilerlemenin sahibi artık başka hesaptır. */
function silerkenOturumBaskasina() {
  B.__bulutIstemci(async () => {
    const c = bulut.istemci();
    const rpc = c.rpc.bind(c);
    c.rpc = (async (fn: string, a: Record<string, unknown>) => {
      if (fn === "uygulama_verisini_sil") { B.sahibiYaz({ uid: Bk, ozet: null }); B.bulutKullanici(null); }
      return rpc(fn, a);
    }) as B.BulutIstemci["rpc"];
    const invoke = c.functions!.invoke.bind(c.functions);
    c.functions = {
      invoke: (async (ad: string, o?: Record<string, unknown>) => {
        if (ad === "hesap-sil") { B.sahibiYaz({ uid: Bk, ozet: null }); B.bulutKullanici(null); }
        return invoke(ad, o);
      }) as typeof invoke,
    };
    return c;
  });
}

async function sec(dugme: string) {
  fireEvent.click(screen.getByText(dugme));
  fireEvent.click(screen.getByText("kapıdan geç"));
  await act(async () => { fireEvent.click(screen.getByText("onayla")); await bitir(); await bitir(); });
}

describe("🗑️ silme ekranı: cihazdaki ilerleme silinmediyse neden uydurmaz", () => {
  for (const [dugme, beklenen] of [
    ["Yalnız Elif Ba verisini sil", "Elif Ba verisi hesaptan silindi. Bu cihazdaki ilerleme silinmedi."],
    ["Hesabı tamamen sil", "Hesap silindi. Bu cihazdaki ilerleme silinmedi."],
  ] as const) {
    it(`${dugme}: silme sürerken oturum başka hesaba geçti → "${beklenen}"`, async () => {
      localStorage.setItem(QUIZ, JSON.stringify({ "elif-be": { elif: e(3, 50) } }));
      B.__bulutIstemci(async () => bulut.istemci());
      oturumDegisti(A); await bitir();
      silerkenOturumBaskasina();
      render(<HesapSilmeKarti />);
      await sec(dugme);
      expect(kayit.hatalar).toEqual([]);
      expect(kayit.basarilar).toEqual([beklenen]);
      expect(JSON.parse(localStorage.getItem(QUIZ) || "{}")["elif-be"]?.elif, "yerel yerinde").toBeTruthy();
    });
  }

  it("olağan durumda 'hesaptan ve bu cihazdan silindi' der", async () => {
    localStorage.setItem(QUIZ, JSON.stringify({ "elif-be": { elif: e(3, 50) } }));
    B.__bulutIstemci(async () => bulut.istemci());
    oturumDegisti(A); await bitir();
    render(<HesapSilmeKarti />);
    await sec("Yalnız Elif Ba verisini sil");
    expect(kayit.basarilar).toEqual(["Elif Ba verisi hesaptan ve bu cihazdan silindi."]);
    expect(localStorage.getItem(QUIZ)).toBeNull();
    B.bulutKullanici(null);
  });
});
