// Yükleme göstergeleri: beklerken ekran kıpırtısız ve çıkışsız kalmasın.
// Kullanıcı, 17 Aralık 2026: "açılması bazen çok uzun sürüyor, oyun bozuk mu değil mi anlayamıyorum."
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Suspense } from "react";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GomuluPerde, GOMULU_ZAMAN_ASIMI_MS } from "@/components/GomuluPerde";
import { HataSiniri } from "@/components/HataSiniri";
import { SayfaYukleniyor } from "@/components/SayfaYukleniyor";
import { lazyYukle, yenilemeSirasi } from "@/lib/lazyYukle";

beforeEach(() => { sessionStorage.clear(); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe("sayfa yükleniyor ekranı", () => {
  it("uzun sürünce 'sürüyor' der", () => {
    vi.useFakeTimers();
    vi.advanceTimersByTime(60_000); // testin yüklenmesi yavaş makinede 8 sn'yi aşınca ilk bekleme "uzun" başlıyordu
    render(<SayfaYukleniyor />);
    expect(screen.getByRole("status")).toHaveTextContent("Yükleniyor…");
    act(() => { vi.advanceTimersByTime(8000); });
    expect(screen.getByRole("status")).toHaveTextContent("hâlâ yükleniyor");
  });

  it("art arda gelen yükleme ekranları tek bekleme sayılır: yazı geri dönmez, sayaç baştan başlamaz", () => {
    vi.useFakeTimers();
    vi.advanceTimersByTime(60_000); // önceki beklemelerden uzak, yeni bir bekleme
    const rota = render(<SayfaYukleniyor />);
    act(() => { vi.advanceTimersByTime(5000); });
    // Rota ekranı kalkmadan oyunun ekranı çizilir (iç içe Suspense), sonra rota ekranı kalkar.
    const oyun = render(<SayfaYukleniyor />);
    rota.unmount();
    expect(oyun.getByRole("status")).toHaveTextContent("Yükleniyor…");
    act(() => { vi.advanceTimersByTime(3000); });
    expect(oyun.getByRole("status")).toHaveTextContent("hâlâ yükleniyor");
    // Hemen ardından gelen üçüncü ekran "uzun sürdü" ile açılır.
    oyun.unmount();
    act(() => { vi.advanceTimersByTime(200); });
    expect(render(<SayfaYukleniyor />).getByRole("status")).toHaveTextContent("hâlâ yükleniyor");
  });

  it("araya zaman girince yeni bekleme baştan sayılır", () => {
    vi.useFakeTimers();
    vi.advanceTimersByTime(60_000);
    const ilk = render(<SayfaYukleniyor />);
    act(() => { vi.advanceTimersByTime(9000); });
    ilk.unmount();
    act(() => { vi.advanceTimersByTime(30_000); });
    expect(render(<SayfaYukleniyor />).getByRole("status")).toHaveTextContent("Yükleniyor…");
  });
});

// index.html'deki perde uygulama kodu inmeden önce çalışır; burada sayfanın kendi satır içi betiği koşturulur.
describe("açılış perdesi (index.html)", () => {
  const html = readFileSync(join(process.cwd(), "index.html"), "utf8");
  const kok = html.match(/<div id="root">[\s\S]*?<\/div><\/div>/)?.[0] ?? "";
  const betik = html.match(/<div id="root">[\s\S]*?<script>([\s\S]*?)<\/script>/)?.[1] ?? "";
  const kur = () => { document.body.innerHTML = kok; new Function(betik)(); };
  const yazi = () => document.getElementById("acilis")?.textContent ?? "";
  const betikHatasi = (tur: string) => {
    const b = document.createElement("script"); b.type = tur; document.head.appendChild(b);
    b.dispatchEvent(new Event("error")); b.remove();
  };
  afterEach(() => { vi.clearAllTimers(); document.body.innerHTML = ""; });

  it("sayfada perde ve betiği var", () => {
    expect(kok).toContain('id="acilis"');
    expect(betik).toContain("addEventListener");
  });

  it("uygulamanın kodu inemezse 'Açılamadı' ve 'Yeniden dene' çıkar, halka gizlenir", () => {
    vi.useFakeTimers();
    kur();
    expect(yazi()).toBe("Yükleniyor…");
    betikHatasi("module");
    expect(yazi()).toContain("Açılamadı");
    expect(document.querySelectorAll("#acilis button")).toHaveLength(1);
    expect(document.querySelector("#acilis button")?.textContent).toBe("Yeniden dene");
    expect((document.querySelector(".acilis-halka") as HTMLElement).style.display).toBe("none");
    betikHatasi("module"); // ikinci hata ikinci düğme eklemez
    expect(document.querySelectorAll("#acilis button")).toHaveLength(1);
  });

  it("uygulama çalışırken çökerse (pencereye düşen hata) de 'Açılamadı' çıkar", () => {
    vi.useFakeTimers();
    kur();
    window.dispatchEvent(new Event("error"));
    expect(yazi()).toContain("Açılamadı");
  });

  it("başka bir betiğin ya da resmin hatası alarm vermez", () => {
    vi.useFakeTimers();
    kur();
    betikHatasi("text/javascript");
    const r = document.createElement("img"); document.body.appendChild(r); r.dispatchEvent(new Event("error"));
    expect(yazi()).toBe("Yükleniyor…");
  });

  it("uzun sürünce yazı değişir; uygulama perdeyi devraldıktan sonra betik hiçbir şeye dokunmaz", () => {
    vi.useFakeTimers();
    kur();
    vi.advanceTimersByTime(8000);
    expect(yazi()).toContain("hâlâ yükleniyor");
    document.getElementById("root")!.innerHTML = "<main>uygulama</main>"; // React ilk çizimde içini siler
    betikHatasi("module");
    window.dispatchEvent(new Event("error"));
    vi.advanceTimersByTime(20_000);
    expect(document.getElementById("root")!.innerHTML).toBe("<main>uygulama</main>");
  });
});

describe("gömülü oyun perdesi", () => {
  it("yüklenirken halka döner; uzun sürünce yazı 'sürüyor' der (tek satır kalır)", () => {
    vi.useFakeTimers();
    const { container } = render(<GomuluPerde durum="loading" simge="🏕️" hazirlaniyor="Dünyan hazırlanıyor…" en={false} tekrar={() => {}} />);
    expect(container.querySelector('[data-test="perde-halka"]')).not.toBeNull();
    expect(screen.getByRole("status")).not.toHaveTextContent("hâlâ yükleniyor");
    act(() => { vi.advanceTimersByTime(10_000); });
    expect(screen.getByRole("status")).toHaveTextContent("hâlâ yükleniyor");
    expect(screen.getByRole("status").querySelectorAll("p")).toHaveLength(1);
  });

  it("hata olunca halka durur, 'Yeniden dene' çıkar; yeniden yüklemede uzun süre notu sıfırdan sayılır", () => {
    vi.useFakeTimers();
    const tekrar = vi.fn();
    const ortak = { simge: "🚂", hazirlaniyor: "Tren hazırlanıyor…", en: false, tekrar };
    const { container, rerender } = render(<GomuluPerde durum="loading" {...ortak} />);
    act(() => { vi.advanceTimersByTime(10_000); });
    rerender(<GomuluPerde durum="error" {...ortak} />);
    expect(container.querySelector('[data-test="perde-halka"]')).toBeNull();
    screen.getByRole("button", { name: "Yeniden dene" }).click();
    expect(tekrar).toHaveBeenCalledOnce();
    rerender(<GomuluPerde durum="loading" {...ortak} />);
    expect(screen.getByRole("status")).not.toHaveTextContent("hâlâ yükleniyor");
  });

  it("zaman aşımı yavaş bağlantıyı hata saymayacak kadar uzun", () => {
    expect(GOMULU_ZAMAN_ASIMI_MS).toBeGreaterThanOrEqual(60_000);
  });
});

describe("paket inemezse", () => {
  it("bir dakika içinde yalnız bir kez yenileme sırası verir", () => {
    const t0 = 1_000_000;
    expect(yenilemeSirasi(t0)).toBe(true);
    expect(yenilemeSirasi(t0 + 5_000)).toBe(false);
    expect(yenilemeSirasi(t0 + 61_000)).toBe(true);
  });

  it("ilkinde sayfayı yeniler; yenilemeden sonra yine inemezse döngüye girmez, hata ekranı çıkar", async () => {
    const yenile = vi.fn();
    vi.spyOn(window, "location", "get").mockReturnValue({ ...window.location, reload: yenile } as Location);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const inemez = () => Promise.reject(new Error("Failed to fetch dynamically imported module"));

    const Ilk = lazyYukle(inemez);
    const ilk = render(<HataSiniri><Suspense fallback={<SayfaYukleniyor />}><Ilk /></Suspense></HataSiniri>);
    await act(async () => { await Promise.resolve(); });
    expect(yenile).toHaveBeenCalledOnce();
    expect(screen.queryByRole("alert")).toBeNull(); // yenileme sürerken yükleme ekranı durur
    ilk.unmount();

    // Sayfa yenilendi (aynı sekme: işaret duruyor), paket yine inemedi.
    const Ikinci = lazyYukle(inemez);
    render(<HataSiniri><Suspense fallback={<SayfaYukleniyor />}><Ikinci /></Suspense></HataSiniri>);
    expect(await screen.findByRole("alert")).toHaveTextContent("Bir şey ters gitti");
    expect(yenile).toHaveBeenCalledOnce();
  });
});
