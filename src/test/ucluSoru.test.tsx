/**
 * 🍬 ÜÇLÜ EŞLEŞTİR, kurdeleli soru (Endless Mum 5aebdefb'den taşındı, 25 Aralık 2026): kazara dokunuş cevap sayılmaz,
 * cevapsız soru kapanır, tahta dışı soruda tanıdık bir çeldirici vardır. Gerçek oyun ve gerçek havuz; yalnız ses taklittir.
 */
import { act, cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ContentItem } from "@/data/types";

const { zorla, cevap } = vi.hoisted(() => ({ zorla: { id: "" }, cevap: { sayi: 0 } }));
vi.mock("@/lib/audio", async (asil) => ({
  ...(await asil<typeof import("@/lib/audio")>()), playItem: async () => {}, playFeedback: async () => {}, preloadItems: () => {},
}));
vi.mock("@/lib/gameProgress", async (asil) => {
  const g = await asil<typeof import("@/lib/gameProgress")>();
  return {
    ...g, araSoruHedefi: (p: ContentItem[]) => p.find((x) => x.id === zorla.id) ?? g.araSoruHedefi(p),
    recordGameAnswer: (...a: Parameters<typeof g.recordGameAnswer>) => { cevap.sayi++; return g.recordGameAnswer(...a); },
  };
});
vi.mock("@/components/RouteHead", () => ({ RouteHead: () => null }));
vi.mock("@/hooks/useSubscription", () => ({ useSubscription: () => ({ isPremium: false, loading: false }) }));

import Match3Game from "@/pages/games/Match3Game";
import { SORU_ZAMAN_ASIMI_MS, soruPlaniKur } from "@/pages/games/_ucluSoru";
import type { UcluMotor } from "@/pages/games/_ucluMotor";
import type { Hamle } from "@/pages/games/_ucluMantik";
import { gamePool, pickCluster, pickWrongs, shuffle } from "@/pages/games/_shared";
import { setGameMode } from "@/lib/gameMode";
import { recordSrsAnswer } from "@/data/srs";
import { findTopicOfItem } from "@/data/subjects";
import { isItemSeen } from "@/lib/gameProgress";
import { setZorluk } from "@/lib/zorluk";

HTMLCanvasElement.prototype.getContext = (() => null) as unknown as HTMLCanvasElement["getContext"];
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;

interface M3 {
  motor(): UcluMotor; turlar(): ContentItem[]; dondur(v: boolean): void; ileri(sn: number): void; hamle(): Hamle | null;
  soruBaslat(): boolean; soru(): { hedef: string; secenekler: string[]; acik: boolean } | null;
}
const m3 = () => (window as unknown as { __m3: M3 }).__m3;
const gec = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const durana = () => { m3().ileri(0.5); for (let i = 0; i < 80 && !m3().motor().sakinMi(); i++) m3().ileri(0.5); };
const kur = async () => {
  render(<MemoryRouter><Match3Game /></MemoryRouter>);
  await gec(20);
  act(() => { m3().dondur(true); durana(); });
};
const oyna = async () => { act(() => { const h = m3().hamle(); if (h) m3().motor().takasDene(h.a, h.b); durana(); }); await gec(2000); };
const ac = async () => {
  // Az harfli çocukta soru tahtadaki üç harfin de oynanabilir olmasını bekler: olmadıysa hamle yapılıp yeniden denenir.
  for (let d = 0; d < 6 && !m3().soru(); d++) {
    if (d) await oyna();
    act(() => { m3().soruBaslat(); });
    for (let i = 0; i < 40 && !m3().soru()?.acik; i++) await gec(200);
  }
  expect(m3().soru()?.acik).toBe(true);
  return m3().soru()!;
};
/** `n` harf görülmüş olsun. Havuz büyüsün diye test anahtarıyla bütün konular açılır (öğrenme hızına bağlı kalmaz). */
const gorulmus = (n: number) => {
  if (!n) return;
  localStorage.setItem("elifba-test-panel-v1", "1"); localStorage.setItem("elifba-test-unlock-v1", "1");
  const secilen = gamePool().slice(0, n);
  expect(secilen).toHaveLength(n);
  for (const x of secilen) void recordSrsAnswer("quiz", findTopicOfItem(x.id)!.topicId, x.id, true, { optionCount: 3 });
  expect(secilen.every(isItemSeen)).toBe(true);
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance", "Date"] });
  localStorage.clear(); setGameMode("super"); setZorluk("kolay"); zorla.id = ""; cevap.sayi = 0;
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); });

describe("kazara dokunuş ve cevapsız soru", () => {
  // Yeni çocukta soru tahtadaki harflerle, görmüş çocukta tahta dışı harflerle kurulur: iki yol da aynı korumayı taşır.
  it.each([0, 12])("şıklar açılır açılmaz gelen dokunuş cevap sayılmaz, 0,35 sn sonraki sayılır (%i kart)", async (kart) => {
    gorulmus(kart);
    await kur();
    for (let i = 0; i < 2; i++) await oyna();
    await ac();
    const m = m3().motor(), [r, c] = m.soru!.hucreler[0];
    vi.spyOn(m as unknown as { hucreAl(x: number, y: number): [number, number] }, "hucreAl").mockReturnValue([r, c]);
    act(() => { m3().ileri(0.1); m.bas(0, 0); });
    expect(cevap.sayi, "ses biterken basılmış parmak cevap sayıldı").toBe(0);
    act(() => { m3().ileri(0.4); m.bas(0, 0); });
    expect(cevap.sayi).toBe(1);
  });
  it.each([0, 12])("cevapsız soru 20 sn sonra kapanır; ilerlemeye yazılmaz, tahta oynanır (%i kart)", async (kart) => {
    gorulmus(kart);
    await kur();
    for (let i = 0; i < 2; i++) await oyna();
    await ac();
    await gec(SORU_ZAMAN_ASIMI_MS - 1500);
    expect(m3().soru(), "erken kapandı").not.toBeNull();
    await gec(2000);
    expect(m3().soru(), "soru tahtayı süresiz kilitledi").toBeNull();
    expect(cevap.sayi).toBe(0);
    const kalan = m3().motor().kalanHamle;
    await oyna();
    expect(m3().motor().kalanHamle).toBe(kalan - 1);
  });
  it("az harfli çocukta kurdeleye dokunuş boşa gitmez: o an yalnız bir harfin hamlesi olsa da soru açılır", async () => {
    await kur();
    const m = m3().motor();
    vi.spyOn(m, "oynanabilir").mockReturnValue([0]);
    act(() => { m3().soruBaslat(); });
    expect(m3().soru(), "dokunuş yutuldu").not.toBeNull();
    expect(new Set(m3().soru()!.secenekler).size).toBe(3);
  });
  it("aynı harf hemen yeniden sorulursa eski sorunun sayacı yeni soruyu erken kapatmaz", async () => {
    gorulmus(12);
    await kur();
    const tahta = new Set(m3().turlar().map((t) => t.id));
    zorla.id = gamePool().find((x) => isItemSeen(x) && !tahta.has(x.id))!.id;
    const ilk = await ac();
    act(() => { m3().motor().soru!.cevap(ilk.secenekler.indexOf(ilk.hedef)); });
    for (let i = 0; i < 40 && m3().soru(); i++) await gec(200);
    act(durana);
    const basla = Date.now(), iki = await ac();
    expect(iki.hedef).toBe(ilk.hedef);
    await gec(SORU_ZAMAN_ASIMI_MS - (Date.now() - basla) - 500);
    expect(m3().soru(), "eski sayaç yeni soruyu kapattı").not.toBeNull();
    await gec(4000);
    expect(m3().soru()).toBeNull();
  });
});

describe("tahta dışı sorunun şıkları", () => {
  const konulu = (konu: number, i: number) => ({ id: `${konu}-${i}`, label: `${konu}-${i}`, emoji: `${konu}-${i}`, audio: `${konu}-${i}.mp3`, distractorKey: `konu${konu}` }) as unknown as ContentItem;
  const yanlisSec = (p: ContentItem[], h: ContentItem, n: number) => pickWrongs(p, h, n, { distinctEmoji: true });
  it("en az bir TANIDIK çeldirici vardır; yalnız biri tanıdık olan kart sorulmaz", () => {
    const tum = [1, 2].flatMap((k) => [1, 2, 3, 4, 5].map((i) => konulu(k, i))), t = [konulu(3, 1), konulu(3, 2), konulu(3, 3)];
    const plan = (gorulen: string[]) => soruPlaniKur({
      havuz: [...tum, ...t], tahta: t, goruldu: (x) => gorulen.includes(x.id), hedefSec: (p) => shuffle([...p])[0], sikSayisi: () => 3,
      yanlisSec, karistir: shuffle, tahtayaDus: false,
    });
    for (let i = 0; i < 60; i++) {
      expect(plan(["1-1", "2-1"]), "tek tanıdık hep doğru cevap olurdu").toBeNull();
      const p = plan(["1-1", "1-2", "2-1"])!;
      expect(["1-1", "1-2"]).toContain(p.hedef.id);
      expect(p.secenekler).toHaveLength(3);
      expect(p.secenekler.map((x) => x.id)).toEqual(expect.arrayContaining(["1-1", "1-2"]));
    }
  });
  it("gerçek harf havuzunda iki şıklı soru çok seyrektir (eskiden rastgele görülmüş harflerde %10 dolayındaydı)", () => {
    gorulmus(20);
    const havuz = gamePool(), sayim: Record<number, number> = {}; let toplam = 0;
    for (const g of [20, 60, 150]) for (const [n, sik] of [[3, 3], [4, 4], [6, 4]]) for (let d = 0; d < 60; d++) {
      const gorulen = new Set(shuffle([...havuz]).slice(0, g).map((x) => x.id));
      const p = soruPlaniKur({ havuz, tahta: pickCluster(havuz, n), goruldu: (x) => gorulen.has(x.id), hedefSec: (q) => shuffle([...q])[0], sikSayisi: () => sik, yanlisSec, karistir: shuffle, tahtayaDus: false });
      if (p) { toplam++; sayim[p.secenekler.length] = (sayim[p.secenekler.length] ?? 0) + 1; }
    }
    expect(toplam).toBeGreaterThan(500);
    expect((sayim[2] ?? 0) / toplam, `şık dağılımı ${JSON.stringify(sayim)}`).toBeLessThan(0.03);
  });
});
