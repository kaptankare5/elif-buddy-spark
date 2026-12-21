// 🛡️ Veli kapısı: iki basamaklı toplama (sonuç 13-21, hepsi eşit olasılıkla), yanlışta soru değişir, üç yanlışta
// kısa bekleme, kapanınca iz kalmaz, klavye ve ekran okuyucuyla kullanılır.
import { useState } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { ParentGate } from "@/components/ParentGate";
import { BEKLEME_SN, YANLIS_SINIRI, __kapiSifirla, veliSorusu } from "@/lib/veliKapisi";

const kutu = () => screen.getByLabelText<HTMLInputElement>("Cevap");
const dogrula = () => screen.getByRole("button", { name: "Doğrula" });
function cevapOku() {
  const m = screen.getByText(/=\s*\?/).textContent!.match(/(\d+)\s*\+\s*(\d+)/)!;
  return +m[1] + +m[2];
}
function cevapla(n: number) {
  fireEvent.change(kutu(), { target: { value: String(n) } });
  fireEvent.click(dogrula());
}
const gecir = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

/** Kapıyı açan düğmesiyle birlikte, uygulamadaki gibi. */
function Sayfa({ onPass = () => {} }: { onPass?: () => void }) {
  const [acik, setAcik] = useState(false);
  return (
    <>
      <button onClick={() => setAcik(true)}>aç</button>
      <ParentGate open={acik} title="Veli misin?" onPass={() => { setAcik(false); onPass(); }} onCancel={() => setAcik(false)} />
    </>
  );
}
const ac = () => { screen.getByText("aç").focus(); fireEvent.click(screen.getByText("aç")); };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date", "performance"] });
  __kapiSifirla();
});
afterEach(() => { vi.useRealTimers(); });

describe("veli kapısının sorusu", () => {
  it("10-14 + 3-7 sorar; 13-21 arasındaki her sonuç eşit olasılıkla gelir", () => {
    const N = 90;
    const say = new Map<number, number>();
    for (let i = 0; i < N; i++) for (let j = 0; j < 10; j++) {
      const sira = [(i + 0.5) / N, (j + 0.5) / 10];
      const s = veliSorusu(undefined, () => sira.shift()!);
      expect(s.a).toBeGreaterThanOrEqual(10); expect(s.a).toBeLessThanOrEqual(14);
      expect(s.b).toBeGreaterThanOrEqual(3); expect(s.b).toBeLessThanOrEqual(7);
      expect(s.a + s.b).toBe(s.cevap);
      say.set(s.cevap, (say.get(s.cevap) ?? 0) + 1);
    }
    expect([...say.keys()].sort((x, y) => x - y)).toEqual([13, 14, 15, 16, 17, 18, 19, 20, 21]);
    expect(new Set(say.values())).toEqual(new Set([(N * 10) / 9]));
  });

  it("yanlıştan sonra gelen sorunun sonucu öncekinden farklıdır", () => {
    for (let c = 13; c <= 21; c++) for (let i = 0; i < 80; i++) {
      expect(veliSorusu(c, () => i / 80).cevap).not.toBe(c);
    }
  });
});

describe("veli kapısı", () => {
  it("yanlış cevap geçirmez, yeni soru getirir; doğru cevap geçirir", () => {
    const onPass = vi.fn();
    render(<Sayfa onPass={onPass} />);
    ac();
    const ilk = cevapOku();
    cevapla(99);
    expect(onPass).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("yeni soru");
    expect(cevapOku()).not.toBe(ilk);
    cevapla(cevapOku());
    expect(onPass).toHaveBeenCalledTimes(1);
  });

  it("kutuya yalnız rakam yazılır; boş kutu yanlış sayılmaz", () => {
    render(<Sayfa />);
    ac();
    fireEvent.change(kutu(), { target: { value: "1a7" } });
    expect(kutu().value).toBe("17");
    fireEvent.change(kutu(), { target: { value: "" } });
    for (let i = 0; i < YANLIS_SINIRI; i++) fireEvent.click(dogrula());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("timer")).toBeNull();
  });

  it("üç yanlışta sayaçlı bekleme: süre dolmadan hiçbir cevap denenemez, kapatıp açmak beklemeyi atlatmaz", () => {
    const onPass = vi.fn();
    render(<Sayfa onPass={onPass} />);
    ac();
    cevapla(99); cevapla(99);
    expect(screen.queryByRole("timer")).toBeNull();
    cevapla(99);
    expect(screen.getByRole("timer")).toHaveTextContent(`${BEKLEME_SN} sn`);
    expect(dogrula()).toBeDisabled();
    gecir(4000);
    expect(screen.getByRole("timer")).toHaveTextContent(`${BEKLEME_SN - 4} sn`);

    fireEvent.click(screen.getByLabelText("Kapat"));
    ac();
    expect(screen.getByRole("timer")).toHaveTextContent(`${BEKLEME_SN - 4} sn`);
    for (let n = 13; n <= 21; n++) { // Enter da beklemeyi delmez
      fireEvent.change(kutu(), { target: { value: String(n) } });
      fireEvent.keyDown(kutu(), { key: "Enter" });
    }
    expect(onPass).not.toHaveBeenCalled();

    gecir((BEKLEME_SN - 4) * 1000);
    expect(screen.queryByRole("timer")).toBeNull();
    cevapla(cevapOku());
    expect(onPass).toHaveBeenCalledTimes(1);
  });

  it("kapatıp açmak yanlış sayısını da sıfırlamaz", () => {
    render(<Sayfa />);
    for (let i = 0; i < YANLIS_SINIRI; i++) {
      ac();
      cevapla(99);
      if (i < YANLIS_SINIRI - 1) fireEvent.click(screen.getByLabelText("Kapat"));
    }
    expect(screen.getByRole("timer")).toBeInTheDocument();
  });

  it("Kapat yazılanı ve hatayı temizler", () => {
    render(<Sayfa />);
    ac();
    cevapla(99);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Kapat"));
    ac();
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.change(kutu(), { target: { value: "12" } });
    fireEvent.click(screen.getByLabelText("Kapat"));
    ac();
    expect(kutu().value).toBe("");
  });
});

describe("veli kapısı: klavye ve ekran okuyucu", () => {
  it("adı başlığı olan, arkayı kapatan bir pencere olarak duyurulur", () => {
    render(<Sayfa />);
    ac();
    expect(screen.getByRole("dialog", { name: "Veli misin?" })).toHaveAttribute("aria-modal", "true");
  });

  it("odak açılınca ve yanlıştan sonra kutuda, beklerken de pencerede; kapanınca açan düğmede", () => {
    render(<Sayfa />);
    ac();
    expect(kutu()).toHaveFocus();
    for (let i = 0; i < YANLIS_SINIRI; i++) {
      dogrula().focus();
      cevapla(99);
      expect(kutu()).toHaveFocus();
    }
    fireEvent.click(screen.getByLabelText("Kapat"));
    expect(screen.getByText("aç")).toHaveFocus();
  });

  it("Tab pencerenin içinde döner, odak dışarı düşmüşse geri alır", () => {
    render(<Sayfa />);
    ac();
    const kapat = screen.getByLabelText("Kapat");
    dogrula().focus();
    fireEvent.keyDown(dogrula(), { key: "Tab" });
    expect(kapat).toHaveFocus();
    fireEvent.keyDown(kapat, { key: "Tab", shiftKey: true });
    expect(dogrula()).toHaveFocus();
    screen.getByText("aç").focus();
    fireEvent.keyDown(document.body, { key: "Tab" });
    expect(kapat).toHaveFocus();
  });

  it("Escape kapıyı geçirmeden kapatır ve arkadaki sayfaya ulaşmaz", () => {
    const onPass = vi.fn();
    const arkadaki = vi.fn();
    window.addEventListener("keydown", arkadaki);
    render(<Sayfa onPass={onPass} />);
    ac();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(onPass).not.toHaveBeenCalled();
    expect(arkadaki).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: "Escape" }); // kapı kapalıyken tuş yutulmaz
    expect(arkadaki).toHaveBeenCalledTimes(1);
    window.removeEventListener("keydown", arkadaki);
  });
});
