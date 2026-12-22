// 🔙 Android geri tuşu (`CapacitorBackHandler`): ana sayfada çıkar, oyunda ve pencere açıkken geçmişte bir adım geri
// gider, geçmiş yoksa ana sayfaya götürür.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { BrowserRouter, Route, Routes, useNavigate } from "react-router-dom";
import { cihaz, sahteApp } from "./_sahteGiris";

vi.mock("@capacitor/core", async (asil) => {
  const m = await asil<typeof import("@capacitor/core")>();
  return { ...m, Capacitor: { ...m.Capacitor, isNativePlatform: () => cihaz.uygulamada } };
});
vi.mock("@capacitor/app", () => ({ App: sahteApp }));
import { CapacitorBackHandler } from "@/components/CapacitorBackHandler";

let git: (y: string) => void;
function Kopru() { const n = useNavigate(); git = (y) => n(y); return null; }
const kur = async (yol: string) => {
  window.history.replaceState(null, "", yol);
  // Köprü eski kodda da "uygulamadayız" desin (o sürüm `window.Capacitor`a bakıyordu).
  (window as unknown as { Capacitor?: unknown }).Capacitor = { isNativePlatform: () => cihaz.uygulamada };
  render(
    <BrowserRouter>
      <CapacitorBackHandler /><Kopru />
      <Routes>
        <Route path="/" element={<p>ana sayfa</p>} />
        <Route path="/oyunlar" element={<p>oyun listesi</p>} />
        <Route path="/oyunlar/:id" element={<div><p>oyun</p><div role="dialog">pencere</div></div>} />
      </Routes>
    </BrowserRouter>,
  );
  await act(() => new Promise((r) => setTimeout(r, 50)));
};
const dinleyen = () => cihaz.dinleyiciler.get("backButton")?.size ?? 0;
const geri = (canGoBack: boolean) => act(async () => { cihaz.olay("backButton", { canGoBack }); });

beforeEach(() => { cihaz.uygulamada = true; cihaz.cikildi = 0; cihaz.dinleyiciler.clear(); });
afterEach(() => { cleanup(); delete (window as unknown as { Capacitor?: unknown }).Capacitor; window.history.replaceState(null, "", "/"); });

describe("geri tuşu", () => {
  it("ana sayfada uygulamadan çıkar", async () => {
    await kur("/");
    expect(dinleyen()).toBe(1);
    await geri(false);
    expect(cihaz.cikildi).toBe(1);
  });

  it("oyunda (pencere açıkken de) bir önceki sayfaya döner; sayfa gezmek ikinci dinleyici bırakmaz", async () => {
    await kur("/");
    await act(async () => { git("/oyunlar"); });
    await act(async () => { git("/oyunlar/balon"); });
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(dinleyen()).toBe(1);
    await geri(true);
    await waitFor(() => expect(screen.getByText("oyun listesi")).toBeTruthy());
    expect(cihaz.cikildi).toBe(0);
  });

  it("geri gidilecek geçmiş yoksa ana sayfaya götürür, çıkmaz", async () => {
    await kur("/oyunlar/balon");
    await geri(false);
    await waitFor(() => expect(screen.getByText("ana sayfa")).toBeTruthy());
    expect(cihaz.cikildi).toBe(0);
  });

  it("web'de dinleyici kurulmaz; sökülünce kalmaz", async () => {
    cihaz.uygulamada = false;
    await kur("/");
    expect(dinleyen()).toBe(0);
    cleanup();
    cihaz.uygulamada = true;
    await kur("/");
    cleanup();
    expect(dinleyen()).toBe(0);
  });
});
