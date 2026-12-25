// Rüzgâr Rallisi (`/oyunlar/ralli`): kabuk, soru zinciri (soru seçimi, harf ile levha eşleşmesi, TEK kayıt), örtülü sürücü, paket.
// Soru köprüsü, havuz ve öğrenme kaydı GERÇEKTİR; ses, harf resminin çizimi ve oturum kaydı taklit edilir.
import { readFileSync, readdirSync } from "node:fs";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const t = vi.hoisted(() => ({
  kayit: vi.fn(),
  cal: vi.fn((_o: { id: string }) => Promise.resolve()),
  basla: vi.fn(async (_oyun: string, _konu?: string | null) => "oturum-1"),
  bitir: vi.fn(async (_id: string | null, _s: Record<string, unknown>) => {}),
}));
vi.mock("@/lib/analytics", async (asil) => ({ ...(await asil<typeof import("@/lib/analytics")>()), startGameSession: t.basla, endGameSession: t.bitir }));
vi.mock("@/lib/gameProgress", async (asil) => {
  const m = await asil<typeof import("@/lib/gameProgress")>();
  return { ...m, recordGameAnswer: (...a: Parameters<typeof m.recordGameAnswer>) => { t.kayit(...a); return m.recordGameAnswer(...a); } };
});
vi.mock("@/components/RouteHead", () => ({ RouteHead: () => null }));
vi.mock("@/lib/audio", async (asil) => ({
  ...(await asil<typeof import("@/lib/audio")>()),
  playItem: t.cal, playFeedback: vi.fn(() => Promise.resolve()), preloadItems: vi.fn(), primeAudio: vi.fn(),
}));
vi.mock("@/lib/kartYuzu", async (asil) => ({ ...(await asil<typeof import("@/lib/kartYuzu")>()), kartFontunuYukle: () => Promise.resolve() }));
vi.mock("@/lib/kartResmi", async (asil) => ({ ...(await asil<typeof import("@/lib/kartResmi")>()), kartResmi: () => "kart", levhaResmi: (yuz: string) => `resim:${yuz}` }));

import Games from "@/pages/Games";
import Ralli from "@/pages/Ralli";
import { GOMULU_YUK_SONRASI_MS, GOMULU_ZAMAN_ASIMI_MS } from "@/components/GomuluPerde";
import { flattenItems, getAllTopics } from "@/data/subjects";
import { OYUN_BILGISI } from "@/lib/aramaMetni";
import { DOLAP, gorunusTanimi, parcaListede } from "@/lib/dolap";
import { setGameMode } from "@/lib/gameMode";
import { oyuncuGorunumYaz } from "@/lib/karakter";
import { getOyunKaydi } from "@/lib/oyunSonucu";
import * as T from "@/lib/soruTemposu";
import { RALLI_AD, RALLI_OLCUM, ralliAdresi, ralliBitisSuresi, ralliHavuzu, ralliSurucusu, yarisaUygun } from "@/pages/games/_ralliSoru";
import { gamePool } from "@/pages/games/_shared";

const asilMatchMedia = window.matchMedia;
beforeEach(() => {
  localStorage.clear();
  for (const f of Object.values(t)) f.mockClear();
  setGameMode("super");
});
afterEach(() => { cleanup(); vi.useRealTimers(); window.matchMedia = asilMatchMedia; });

function ac() {
  const view = render(<MemoryRouter initialEntries={["/oyunlar/ralli"]}><Ralli /></MemoryRouter>);
  const cerceve = () => screen.getByTitle(RALLI_AD.tr) as HTMLIFrameElement;
  const giden: Array<Record<string, unknown>> = [];
  vi.spyOn(cerceve().contentWindow!, "postMessage").mockImplementation(((v: Record<string, unknown>) => { giden.push(v); }) as never);
  const gonder = (ad: string, ek: Record<string, unknown> = {}, origin = window.location.origin, source: unknown = cerceve().contentWindow) =>
    act(() => { window.dispatchEvent(new MessageEvent("message", { source: source as Window, origin, data: { type: `endlessmum:${ad}`, ...ek } })); });
  return { ...view, cerceve, giden, gonder };
}
type Soru = { no: number; hedefId: string; secenekler: Array<{ id: string; resim?: string }> };
async function iste(o: ReturnType<typeof ac>, istekNo: number): Promise<Soru> {
  o.gonder("ralli-soru-iste", { istekNo, enCok: 3, hazirla: true, kaynak: "kapi" });
  await waitFor(() => expect(o.giden.some((v) => v.istekNo === istekNo)).toBe(true));
  return o.giden.find((v) => v.istekNo === istekNo)!.soru as Soru;
}

describe("kart ve ad", () => {
  it("Oyunlar sayfasında kartı var ve doğrudan oyuna gider; ad arama metniyle aynı", () => {
    render(<MemoryRouter initialEntries={["/oyunlar"]}><Games /></MemoryRouter>);
    const kart = screen.getByText(RALLI_AD.tr).closest("a")!;
    expect(kart.getAttribute("href")).toMatch(/^\/oyunlar\/ralli/);
    expect(OYUN_BILGISI.ralli.title).toBe(RALLI_AD.tr);
  });
});

describe("kabuk", () => {
  it("hazır haberini yalnız kendi iframe'inden ve kökeninden kabul eder", () => {
    const { gonder } = ac();
    gonder("ralli-ready", {}, "https://unrelated.example");
    gonder("ralli-ready", {}, window.location.origin, null);
    gonder("raylar-ready");
    expect(screen.getByRole("status")).toHaveTextContent("Arabalar hazırlanıyor…");
    gonder("ralli-ready");
    expect(screen.queryByRole("status")).toBeNull();
  });
  it("perdede yüzde yürür, geri gitmez; bozuk oran yok sayılır", () => {
    const { gonder } = ac();
    const yuzde = () => document.querySelector("[data-test=perde-yuzde]")?.textContent;
    gonder("ralli-ilerleme", { oran: 0.42 });
    expect(yuzde()).toBe("%42");
    for (const oran of [0.2, 7, -1, "x", undefined]) gonder("ralli-ilerleme", { oran });
    expect(yuzde()).toBe("%42");
  });
  it("hata → yeniden dene yeni iframe açar ve yüzde sıfırdan başlar", () => {
    const { gonder, cerceve } = ac();
    const ilk = cerceve();
    gonder("ralli-ilerleme", { oran: 0.8 });
    gonder("ralli-error");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Yeniden dene" }));
    expect(cerceve()).not.toBe(ilk);
    expect(document.querySelector("[data-test=perde-yuzde]")?.textContent ?? "%0").toBe("%0");
  });
  it("paket yüklenip susarsa kısa sürede hata; kodu çalıştığını bildirdiyse (yavaş cihaz) son çare süresinde", () => {
    vi.useFakeTimers();
    const a = ac();
    fireEvent.load(a.cerceve());
    act(() => { vi.advanceTimersByTime(GOMULU_YUK_SONRASI_MS); });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    cleanup();
    const b = ac();
    b.gonder("ralli-yukleniyor");
    fireEvent.load(b.cerceve());
    act(() => { vi.advanceTimersByTime(GOMULU_ZAMAN_ASIMI_MS - 1); });
    expect(screen.queryByRole("alert")).toBeNull();
    act(() => { vi.advanceTimersByTime(1); });
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
  it("yatay telefonda çıkış düğmesi yarışta gizlenir, duraklatınca döner; hata olursa hep görünür", () => {
    window.matchMedia = ((q: string) => ({ matches: q.includes("landscape"), media: q, addEventListener() {}, removeEventListener() {} })) as never;
    const { gonder } = ac();
    const cikis = () => screen.queryByRole("link", { name: "Oyunlara dön" });
    expect(cikis()).not.toBeNull();
    gonder("ralli-ready"); gonder("ralli-yarista", { acik: true });
    expect(cikis()).toBeNull();
    gonder("ralli-yarista", { acik: false });
    expect(cikis()).not.toBeNull();
    gonder("ralli-yarista", { acik: true }); gonder("ralli-error");
    expect(cikis()).not.toBeNull();
  });
  it("çıkışta oyun bırakılır, oturum 'ralli' kimliğiyle kapanır", async () => {
    const { cerceve, gonder, unmount } = ac();
    const dispose = vi.fn();
    Object.assign(cerceve().contentWindow!, { endlessRalli: { ready: true, dispose } });
    gonder("ralli-ready");
    expect(t.basla.mock.calls.map((c) => c[0])).toEqual(["ralli"]);
    await act(async () => { await Promise.resolve(); });
    unmount();
    expect(dispose).toHaveBeenCalledOnce();
    expect(t.bitir).toHaveBeenCalledOnce();
  });
  it("girdisiz de etkin süre sayılır (dokunuşlar iframe'de kalır)", () => {
    vi.useFakeTimers();
    window.history.pushState({}, "", "/oyunlar/ralli");
    const sok = T.tempoIzleyiciKur();
    vi.advanceTimersByTime(3 * 60_000);
    sok();
    window.history.pushState({}, "", "/");
    expect((JSON.parse(localStorage.getItem("elifba-soru-temposu-v1") ?? "{}") as { toplamSn?: number }).toplamSn ?? 0).toBeGreaterThanOrEqual(170);
  });
});

describe("harf sorusu", () => {
  it("üç levha, üç ayrı harf; hepsi oyun havuzundan, kaydı olan; levhadaki resim o harfin kendisi", async () => {
    const o = ac(); o.gonder("ralli-ready");
    for (let n = 1; n <= 12; n++) {
      const soru = await iste(o, n);
      const havuz = new Map(gamePool().map((x) => [x.id, x]));   // öğrendikçe büyür
      expect(soru.secenekler).toHaveLength(3);
      expect(new Set(soru.secenekler.map((s) => s.id)).size).toBe(3);
      expect(new Set(soru.secenekler.map((s) => s.resim)).size, "aynı görünen iki levha").toBe(3);
      expect(soru.secenekler.map((s) => s.id)).toContain(soru.hedefId);
      for (const s of soru.secenekler) {
        const x = havuz.get(s.id);
        expect(x?.audio, `${s.id} havuzda ve kayıtlı`).toBeTruthy();
        expect(s.resim).toBe(`resim:${x!.emoji}`);
      }
      o.gonder("ralli-soru-ac", { no: soru.no });
      expect(t.cal.mock.lastCall?.[0].id, "çalan ses hedef harfin").toBe(soru.hedefId);
      o.gonder("ralli-cevap", { no: soru.no, secilenId: soru.hedefId });
    }
  });
  it("cevap BİR KEZ yazılır; yanlış levha seçilen harfle yazılır; yinelenen ve yabancı cevap yazılmaz", async () => {
    const o = ac(); o.gonder("ralli-ready");
    const bir = await iste(o, 1);
    o.gonder("ralli-cevap", { no: bir.no, secilenId: bir.hedefId });
    expect(t.kayit, "açılmamış soru").not.toHaveBeenCalled();
    o.gonder("ralli-soru-ac", { no: bir.no });
    o.gonder("ralli-cevap", { no: bir.no, secilenId: bir.hedefId }, "https://unrelated.example");
    expect(t.kayit).not.toHaveBeenCalled();
    for (let i = 0; i < 3; i++) o.gonder("ralli-cevap", { no: bir.no, secilenId: bir.hedefId });
    expect(t.kayit).toHaveBeenCalledTimes(1);
    expect(t.kayit).toHaveBeenLastCalledWith(expect.objectContaining({ id: bir.hedefId }), true, expect.objectContaining({ gameId: "ralli", chosenId: bir.hedefId, optionCount: 3 }));
    const iki = await iste(o, 2), yanlis = iki.secenekler.find((s) => s.id !== iki.hedefId)!.id;
    o.gonder("ralli-soru-ac", { no: iki.no });
    o.gonder("ralli-cevap", { no: iki.no, secilenId: yanlis });
    expect(t.kayit).toHaveBeenCalledTimes(2);
    expect(t.kayit).toHaveBeenLastCalledWith(expect.objectContaining({ id: iki.hedefId }), false, expect.objectContaining({ gameId: "ralli", chosenId: yanlis }));
  });
  it("cevapsız geçilen kapı hiçbir şey yazmaz", async () => {
    const o = ac(); o.gonder("ralli-ready");
    const s = await iste(o, 1);
    o.gonder("ralli-soru-ac", { no: s.no });
    o.gonder("ralli-soru-bitti", { no: s.no });
    o.gonder("ralli-cevap", { no: s.no, secilenId: s.hedefId });
    expect(t.kayit).not.toHaveBeenCalled();
  });
});

describe("dinî hassasiyet: yarışta yalnız harf ve hece", () => {
  // Bekçi süzgecin kuralını kullanmaz: Arapça yazıya kendisi bakar.
  const iskelet = (s: string) => s.normalize("NFKD").replace(/[^\u0621-\u064a]/g, "").replace(/\u0640/g, "");
  const kimlikler = (konu: string) => getAllTopics().find((k) => k.id === konu)!.items;
  const gecen = flattenItems().filter(yarisaUygun);

  it("lafzatullah, esmâ, Kur'an kelimesi hiçbir konudan geçmez", () => {
    for (const o of gecen) {
      const a = iskelet(o.emoji ?? "");
      expect(a.length, `${o.id} ${o.emoji}: harf ya da hece değil`).toBeLessThanOrEqual(2);
      expect(a, `${o.id} ${o.emoji}`).not.toMatch(/لله|اله|^رب$|رحم|^هو$/);
      expect(o.section, `${o.id}: Kur'an kelimelerinden seçilmiş ek kart`).not.toBe("Ekstralar");
    }
    for (const konu of ["asar-med-kasr", "zamir-lafzatullah", "elif-lam-ra"]) {
      expect(kimlikler(konu).length).toBeGreaterThan(0);
      expect(kimlikler(konu).filter(yarisaUygun).map((o) => o.id), konu).toEqual([]);
    }
  });
  it("süzgeç harfleri ve hece tablolarını kesmez; listede olmayan yeni öğe geçmez", () => {
    for (const konu of ["harfler", "yazilislar", "harekeler"]) expect(kimlikler(konu).every(yarisaUygun), konu).toBe(true);
    for (const konu of ["cezm", "sedde", "med", "tenvin"]) expect(kimlikler(konu).filter(yarisaUygun).length, konu).toBeGreaterThan(75);
    expect(yarisaUygun({ ...kimlikler("harfler")[0], id: "l11-01" })).toBe(false);
  });
  it("süzgeçten sonra üç öğe kalmazsa harflere döner; havuz baştan boşsa soru yok", () => {
    const harfler = kimlikler("harfler").map((o) => o.id);
    expect(ralliHavuzu(kimlikler("zamir-lafzatullah")).map((o) => o.id)).toEqual(harfler);
    expect(ralliHavuzu([...kimlikler("elif-lam-ra"), ...kimlikler("harfler").slice(0, 2)]).map((o) => o.id)).toEqual(harfler);
    expect(ralliHavuzu([])).toEqual([]);
  });
  it("bütün konular açıkken de soru ve şıklar yalnız süzgeçten geçenlerdir", async () => {
    localStorage.setItem("elifba-test-panel-v1", "1"); localStorage.setItem("elifba-test-unlock-v1", "1");   // geliştirme kilidi
    expect(gamePool().some((o) => !yarisaUygun(o)), "deneme anlamlı: havuzda kelime var").toBe(true);
    const o = ac(); o.gonder("ralli-ready");
    const hepsi = new Map(flattenItems().map((x) => [x.id, x]));
    for (let n = 1; n <= 25; n++) {
      const soru = await iste(o, n);
      for (const s of soru.secenekler) expect(yarisaUygun(hepsi.get(s.id)!), s.id).toBe(true);
      o.gonder("ralli-soru-bitti", { no: soru.no });
    }
  });
});

describe("rekor", () => {
  const olay = (d: unknown) => act(() => { window.dispatchEvent(new CustomEvent(RALLI_OLCUM, { detail: typeof d === "string" ? d : JSON.stringify(d) })); });
  it("biten yarışın en kısa süresi rekor olur; bırakılan ya da bozuk kayıt sayılmaz", () => {
    ac();
    for (const d of ["{", "null", { olay: "basladi" }, { olay: "bitti", neden: "birakti", sure: 12 }, { olay: "bitti", neden: "bitti", sure: "9" }]) olay(d);
    expect(getOyunKaydi("ralli")).toBeNull();
    for (const sure of [130, 121.6, 140]) olay({ olay: "bitti", neden: "bitti", sure });
    expect(getOyunKaydi("ralli")).toMatchObject({ enIyi: 122 });
    expect(ralliBitisSuresi(JSON.stringify({ olay: "bitti", neden: "bitti", sure: 0 }))).toBeNull();
  });
});

describe("sürücü", () => {
  const adresten = () => JSON.parse(new URL(ralliAdresi(false), "http://x").searchParams.get("surucu")!) as Record<string, string>;
  it("Elif başörtülü ve bol giysili gider, saçı hiç yazılmaz; Mim örtüsüz", () => {
    oyuncuGorunumYaz("kiz");
    const e = adresten();
    expect(e.ortu).toMatch(/^#[0-9a-f]{6}$/);
    expect(e.giysi).toMatch(/^(etek|uzunTunik|salvar)$/);
    expect(e).not.toHaveProperty("sac"); expect(e).not.toHaveProperty("bas");
    oyuncuGorunumYaz("mim");
    expect(adresten()).not.toHaveProperty("ortu");
  });
  it("dolaptaki HER parçayla Elif örtülü kalır", () => {
    const parcalar = DOLAP.filter((p) => parcaListede(p, "kiz"));
    expect(parcalar.length).toBeGreaterThan(5);
    for (const p of parcalar) {
      const s = ralliSurucusu(gorunusTanimi({ [p.tur]: p.id }, "kiz"));
      expect(s.ortu, p.id).toMatch(/^#[0-9a-f]{6}$/);
      expect(s.giysi, p.id).toBeTruthy();
      expect(s, p.id).not.toHaveProperty("sac");
    }
  });
});

describe("paket", () => {
  const YER = "public/games/ralli";
  it("tek sürüm durur, HASSAS derlemedir ve müzik dosyası yoktur", () => {
    const dosya = readdirSync(YER), oyun = dosya.filter((d) => d.startsWith("oyun-"));
    expect(oyun).toHaveLength(1);
    expect(readFileSync(`${YER}/index.html`, "utf8")).toContain(oyun[0]);
    expect(dosya.filter((d) => /\.(mp3|ogg|wav|m4a)$/.test(d))).toEqual([]);
    // Endless Mum'un paketi buraya kopyalanırsa bu ad kalmaz (`gomulu/menu.ts`, hassas dal).
    expect(readFileSync(`${YER}/${oyun[0]}`, "utf8")).toContain("Rekor arabası");
  });
});
