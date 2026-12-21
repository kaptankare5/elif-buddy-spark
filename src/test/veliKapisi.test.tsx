// 🛡️ Veli kapısı: iki basamaklı toplama (sonuç 13-21), yanlışta soru değişir, doğru cevap geçirir.
// Eskiden 4-9 + 4-9 soruyordu (toplam 8-18); küçük çocuk çözebiliyordu.
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ParentGate } from "@/components/ParentGate";

function soruyuOku() {
  const m = screen.getByText(/=\s*\?/).textContent!.match(/(\d+)\s*\+\s*(\d+)/);
  expect(m, "soru rakamla yazılı").not.toBeNull();
  return { a: +m![1], b: +m![2], metin: m![0] };
}

function cevapla(n: number | string) {
  fireEvent.change(screen.getByLabelText("Cevap"), { target: { value: String(n) } });
  fireEvent.click(screen.getByText("Doğrula"));
}

describe("veli kapısı", () => {
  it("soru iki basamaklı bir sayı + tek basamaklı sayıdır, sonuç 13-21 arasında", () => {
    for (let i = 0; i < 40; i++) {
      const { unmount } = render(<ParentGate open onPass={() => {}} onCancel={() => {}} />);
      const { a, b } = soruyuOku();
      expect(a).toBeGreaterThanOrEqual(10);
      expect(a + b).toBeGreaterThanOrEqual(13);
      expect(a + b).toBeLessThanOrEqual(21);
      unmount();
    }
  });

  it("yanlış cevap geçirmez ve yeni soru getirir; doğru cevap geçirir", () => {
    const rastgele = vi.spyOn(Math, "random");
    rastgele.mockReturnValueOnce(0).mockReturnValueOnce(0)       // ilk soru: 10 + 3
      .mockReturnValueOnce(0.99).mockReturnValueOnce(0.99);       // yanlıştan sonra: 14 + 7
    const onPass = vi.fn();
    render(<ParentGate open onPass={onPass} onCancel={() => {}} />);
    const ilk = soruyuOku();
    expect(ilk.a + ilk.b).toBe(13);
    cevapla(99);
    expect(onPass).not.toHaveBeenCalled();
    expect(screen.getByText(/yeni soru/)).toBeInTheDocument();
    const ikinci = soruyuOku();
    expect(ikinci.metin).not.toBe(ilk.metin);
    cevapla(ilk.a + ilk.b); // eski sorunun cevabı artık geçmez
    expect(onPass).not.toHaveBeenCalled();
    rastgele.mockRestore();
    const ucuncu = soruyuOku();
    cevapla(ucuncu.a + ucuncu.b);
    expect(onPass).toHaveBeenCalledTimes(1);
  });

  it("kutuya yalnız rakam yazılır", () => {
    render(<ParentGate open onPass={() => {}} onCancel={() => {}} />);
    const kutu = screen.getByLabelText("Cevap") as HTMLInputElement;
    fireEvent.change(kutu, { target: { value: "1a7" } });
    expect(kutu.value).toBe("17");
  });
});
