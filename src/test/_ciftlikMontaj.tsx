/**
 * 🌾 Kelime Çiftliği'ni jsdom'da GERÇEKTEN kurar (yalnız çizici ve tuval bağlamı sahtedir): oyunun kendi sahnesi, kamerası,
 * soru akışı ve dokunma katmanı çalışır. Kaynak metnine bakan testin yakalayamadığı bağlantı hatalarını (22 Aralık 2026: `secili`
 * hep −1 kalsa ya da kart hiç parlamasa testler geçiyordu) davranışla yakalar. Kullanan dosya `three`yi `sahteUc` ile değiştirir.
 */
import { act, cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import type { CiftlikSahne } from "@/pages/games/_ciftlikSahne";
import type { DenemeAdim, DenemeId } from "@/pages/games/_ciftlikDeneme";
import type { CiftlikDurum } from "@/pages/games/_ciftlikMantik";

/** Her şeye boş cevap veren çizim bağlamı. */
const bosBaglam = () => {
  const g: Record<string, unknown> = {
    measureText: () => ({ width: 10 }),
    getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    createLinearGradient: () => ({ addColorStop: () => {} }), createRadialGradient: () => ({ addColorStop: () => {} }),
  };
  return new Proxy(g, { get: (o, k: string) => (k in o ? o[k] : () => undefined), set: (o, k: string, v) => { o[k] = v; return true; } });
};
/** `vi.mock("three", …)` içinden: gerçek three, sahte çizici. */
export const sahteUc = (uc: typeof import("three")) => ({
  ...uc,
  WebGLRenderer: class {
    domElement: HTMLCanvasElement; shadowMap = {}; info = { render: {}, memory: {} }; capabilities = { getMaxAnisotropy: () => 1, isWebGL2: true };
    constructor(a: { canvas: HTMLCanvasElement }) { this.domElement = a.canvas; return new Proxy(this, { get: (o, k) => (k in o ? (o as never)[k] : () => undefined) }); }
    getPixelRatio() { return 1; }
    getSize(v: { set: (x: number, y: number) => unknown }) { return v.set(innerWidth, innerHeight); }
    getDrawingBufferSize(v: { set: (x: number, y: number) => unknown }) { return v.set(innerWidth, innerHeight); }
    render(_s: unknown, k: { updateMatrixWorld: () => void }) { k.updateMatrixWorld(); }
  },
});

interface Kanca {
  oyuncu: () => { x: number; z: number };
  sahne: () => CiftlikSahne;
  git: (x: number, z: number, yon?: number) => void;
  hasatSoru: () => { kareler: Array<{ x: number; z: number }>; dogru: number; acik: boolean; bitti: boolean } | null;
  durum: () => { sepet: Record<string, number> };
}
export const kanca = () => (window as unknown as { __ciftlik: Kanca }).__ciftlik;
const BANT = { en: 356, boy: 64 };
const ekran = { en: 844, boy: 390 };
const kutu = (x: number, y: number, w: number, h: number) => ({ x, y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h, toJSON: () => ({}) }) as DOMRect;
const ilerle = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
/** Oyunu `en`×`boy` ekranda, verilen deneme senaryosundan açar (saat sahte: `ilerle` yürütür). `duzelt`: senaryonun kurduğu kaydı ve adımı açılmadan değiştirir. */
export async function ciftligiAc(id: DenemeId, en: number, boy: number, duzelt?: (d: CiftlikDurum, adim: DenemeAdim) => void) {
  Object.assign(ekran, { en, boy });
  Object.assign(window, { innerWidth: en, innerHeight: boy });
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "requestAnimationFrame", "cancelAnimationFrame", "performance", "Date"] });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((() => bosBaglam()) as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:,");
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "load").mockReturnValue(undefined);
  // jsdom yerleşim yapmaz: oyunun kökü ve tuvali ekranı kaplar, ötekiler 0×0.
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => ekran.en });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => ekran.boy });
  // jsdom'da öğe canlandırması yok (ödül uçuşunun HUD zıplaması kullanır).
  Object.defineProperty(HTMLElement.prototype, "animate", { configurable: true, value: () => ({ cancel: () => {} }) });
  vi.spyOn(HTMLCanvasElement.prototype, "getBoundingClientRect").mockImplementation(() => kutu(0, 0, ekran.en, ekran.boy));
  // Soru bandı: 356×64; asıl yeri altta, `data-yer="karsi"` iken üstte (tarayıcıda ölçülen yatay telefon düzeni).
  vi.spyOn(HTMLDivElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains("ciftlik-kok")) return kutu(0, 0, ekran.en, ekran.boy);
    return this.hasAttribute("data-soru-bandi") ? kutu(0, this.dataset.yer === "karsi" ? 44 : ekran.boy - 60 - BANT.boy, ekran.en, BANT.boy) : kutu(0, 0, 0, 0);
  });
  const icBant = (el: HTMLElement) => !!el.parentElement?.hasAttribute("data-soru-bandi");
  for (const [k, v] of [["offsetWidth", () => BANT.en], ["offsetHeight", () => BANT.boy], ["offsetLeft", () => (ekran.en - BANT.en) / 2]] as const) {
    Object.defineProperty(HTMLDivElement.prototype, k, { configurable: true, get(this: HTMLElement) { return icBant(this) ? v() : 0; } });
  }
  localStorage.clear(); sessionStorage.clear();
  const { denemeSenaryosu, denemeAdimiYaz } = await import("@/pages/games/_ciftlikDeneme");
  const { yeniDurum } = await import("@/pages/games/_ciftlikMantik");
  const d = yeniDurum(), sn = denemeSenaryosu(id);
  if (!sn) throw new Error(`senaryo yok: ${id}`);
  const adim = sn.kur(d);
  duzelt?.(d, adim);
  denemeAdimiYaz(id, adim);
  const { KAYIT_ANAHTARI } = await import("@/pages/games/_ciftlikMantik");
  localStorage.setItem(KAYIT_ANAHTARI, JSON.stringify(d));
  localStorage.setItem("elifba-karakter-v1", "mim");   // karakter penceresi oyunu bekletmesin
  const Oyun = (await import("@/pages/games/CiftlikGame")).default;
  render(<MemoryRouter><Oyun /></MemoryRouter>);
}
/** `ciftligiAc` + kartlı soru cevaplanabilir olana dek saati ilerletir. */
export async function ciftlikSorusuAc(id: DenemeId, en: number, boy: number) {
  await ciftligiAc(id, en, boy);
  for (let i = 0; i < 120 && !kanca()?.hasatSoru()?.acik; i++) await ilerle(250);
  if (!kanca()?.hasatSoru()?.acik) throw new Error("soru açılmadı");
  await ilerle(800);
}
export function ciftligiKapat() {
  cleanup();
  vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals();
  for (const k of ["clientWidth", "clientHeight", "animate"]) Reflect.deleteProperty(HTMLElement.prototype, k);
  for (const k of ["offsetWidth", "offsetHeight", "offsetLeft"]) Reflect.deleteProperty(HTMLDivElement.prototype, k);
}
/** Çocuğu n. kartlı ekine göre bir yere koyar ve kamera yerleşene dek bekler. */
export async function kartaGoreDur(n: number, dx: number, dz: number, yon: number) {
  const k = kanca().hasatSoru()!.kareler[n];
  kanca().git(k.x + 0.5 + dx, k.z + 0.5 + dz, yon);
  await ilerle(1600);
}
/** n. kartın ekrandaki ortası. */
export const kartinYeri = (n: number) => { const k = kanca().sahne().soruKartiKutulari()[n]; return { x: (k.x0 + k.x1) / 2, y: (k.y0 + k.y1) / 2 }; };
/** Tuvale parmak: değer, verilen adımlarla kayar, kalkar. */
export async function parmak(x: number, y: number, kayma: ReadonlyArray<{ x: number; y: number }> = []) {
  const tuval = document.querySelector("canvas")!;
  const olay = (tip: string, px: number, py: number) => act(() => { tuval.dispatchEvent(Object.assign(new MouseEvent(tip, { bubbles: true, cancelable: true, clientX: px, clientY: py }), { pointerId: 7, pointerType: "touch" })); });
  olay("pointerdown", x, y);
  let son = { x, y };
  for (const k of kayma) { son = { x: x + k.x, y: y + k.y }; olay("pointermove", son.x, son.y); await ilerle(50); }
  await ilerle(60);
  olay("pointerup", son.x, son.y);
  await ilerle(50);
}
export { ilerle };
