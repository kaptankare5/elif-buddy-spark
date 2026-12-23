// 🧕 Sonuç ve kutlama ekranlarının kahramanı: çocuk Elif'i seçtiyse Elif (dolaptaki kıyafetiyle), Mim seçtiyse maskot Mim.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { OyunSonuKarti } from "@/components/OyunSonuKarti";
import { dolapGiy, oyuncuGorunusu } from "@/lib/dolap";
import { oyuncuGorunumYaz } from "@/lib/karakter";
import { useBolumKutlama } from "@/pages/games/_bolumKutlama";
import { YarisBitis } from "@/pages/games/_yarisBitis";

const cizilen = vi.hoisted(() => [] as unknown[]);
vi.mock("@/pages/games/_dolapOnizleme", () => ({
  karakterResimleri: (t: unknown[]) => { cizilen.push(...t); return ["data:image/png;base64,elif"]; },
}));

function Kutlama() {
  const { kutla, katman } = useBolumKutlama();
  return <><button onClick={() => kutla({ bolum: 1, yeniAcilan: 2 })}>bitir</button>{katman}</>;
}
const EKRANLAR: Record<string, () => HTMLElement> = {
  "Parti ve Yarış sonucu": () => render(<YarisBitis sira={1} baslik="b" altBaslik="a" dogru={1} yanlis={0} arkaPlan="none">x</YarisBitis>).container,
  "oyun sonu kartı": () => render(<MemoryRouter><OyunSonuKarti skor={3} rapor={null} onTekrar={() => {}} /></MemoryRouter>).container,
  "bölüm tamam penceresi": () => {
    const { container, getByText } = render(<Kutlama />);
    act(() => getByText("bitir").click());
    return container;
  },
};
const elif = (c: HTMLElement) => c.querySelector('[data-test="kahraman-elif"]');
const mim = (c: HTMLElement) => c.querySelector('svg[viewBox="0 0 120 150"]');

describe("🧕 sonuç ekranlarının kahramanı", () => {
  beforeEach(() => { localStorage.clear(); cizilen.length = 0; });

  for (const [ad, ac] of Object.entries(EKRANLAR)) {
    it(`${ad}: Elif seçiliyken dolaptaki Elif çizilir, Mim hiç görünmez`, async () => {
      oyuncuGorunumYaz("kiz");
      dolapGiy({ kiyafet: "elif-etek-lila", basortu: "ortu-mint" }, "kiz");
      const c = ac();
      expect(mim(c)).toBeNull();
      await waitFor(() => expect(elif(c)).not.toBeNull());
      expect(cizilen).toEqual([oyuncuGorunusu("kiz")]);
      expect(mim(c)).toBeNull();
    });
    it(`${ad}: Mim seçiliyken maskot Mim`, () => {
      oyuncuGorunumYaz("mim");
      const c = ac();
      expect(mim(c)).not.toBeNull();
      expect(elif(c)).toBeNull();
      expect(cizilen).toEqual([]);
    });
  }
});
