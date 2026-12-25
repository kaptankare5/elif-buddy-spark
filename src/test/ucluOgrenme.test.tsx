/**
 * 🍬 ÜÇLÜ EŞLEŞTİR ÖĞRENME KAYDINA BAĞLI (Endless Mum `sekerSuper.test.tsx`'in karşılığı, 25 Aralık 2026): Oyunlar listesinde
 * hep görünür, yalnız KURDELE SORUSUNUN cevabı ve TAM BİR KEZ yazılır. Oyun harfi söyleyip parlattığı için ilk karşılaşma
 * "zaten biliyormuş" sayılamaz. Gerçek liste, gerçek oyun, gerçek havuz ve gerçek SRS; yalnız ses taklittir.
 */
import { act, cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ContentItem } from "@/data/types";

const { duyulan } = vi.hoisted(() => ({ duyulan: new Set<string>() }));
vi.mock("@/lib/audio", async (asil) => ({
  ...(await asil<typeof import("@/lib/audio")>()), playItem: async (i: ContentItem) => { duyulan.add(i.id); }, playFeedback: async () => {}, preloadItems: () => {},
}));
vi.mock("@/components/RouteHead", () => ({ RouteHead: () => null }));
vi.mock("@/hooks/useSubscription", () => ({ useSubscription: () => ({ isPremium: false, loading: false }) }));

import Games from "@/pages/Games";
import Match3Game from "@/pages/games/Match3Game";
import { SORU_ZAMAN_ASIMI_MS, kanitSikSayisi, soruPlaniKur, tahtaKartlari, tanisilacaklar } from "@/pages/games/_ucluSoru";
import type { UcluMotor } from "@/pages/games/_ucluMotor";
import type { Hamle } from "@/pages/games/_ucluMantik";
import { gamePool, pickCluster } from "@/pages/games/_shared";
import { FREE_PLAY_MIN_SEEN, setGameMode } from "@/lib/gameMode";
import { __resetSelectorState, LEARNING_SET_K, getTopicSrs, recordSrsAnswer } from "@/data/srs";
import { findTopicOfItem, flattenItems } from "@/data/subjects";
import { clearRecentAsked, clearRetryQueue, isItemSeen } from "@/lib/gameProgress";
import { skillOf } from "@/lib/skills";
import { setZorluk } from "@/lib/zorluk";

HTMLCanvasElement.prototype.getContext = (() => null) as unknown as HTMLCanvasElement["getContext"];
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;

interface M3 {
  motor(): UcluMotor; turlar(): ContentItem[]; dondur(v: boolean): void; ileri(sn: number): void; hamle(): Hamle | null;
  soruBaslat(): boolean; soru(): { hedef: string; secenekler: string[]; acik: boolean } | null;
}
const m3 = () => (window as unknown as { __m3: M3 }).__m3;
const oge = (id: string) => flattenItems().find((x) => x.id === id)!;
const kayit = (id: string) => getTopicSrs("quiz", findTopicOfItem(id)!.topicId)[skillOf(oge(id))];
/** Bütün konulardaki kayıtlı cevap sayısı. */
const yazilan = () => {
  const konular = new Set(flattenItems().map((x) => findTopicOfItem(x.id)!.topicId));
  return [...konular].flatMap((k) => Object.values(getTopicSrs("quiz", k))).reduce((t, e) => t + (e.total ?? 0), 0);
};
const gec = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const durana = () => { m3().ileri(0.5); for (let i = 0; i < 80 && !m3().motor().sakinMi(); i++) m3().ileri(0.5); };
const kur = async () => {
  duyulan.clear();
  const e = render(<MemoryRouter><Match3Game /></MemoryRouter>);
  await gec(20);
  act(() => { m3().dondur(true); durana(); });
  return e;
};
const oyna = async () => { act(() => { const h = m3().hamle(); if (h) m3().motor().takasDene(h.a, h.b); durana(); }); await gec(2000); };
const ac = async () => {
  for (let d = 0; d < 6 && !m3().soru(); d++) {
    if (d) await oyna();
    act(() => { m3().soruBaslat(); });
    for (let i = 0; i < 40 && !m3().soru()?.acik; i++) await gec(200);
  }
  expect(m3().soru()?.acik).toBe(true);
  return m3().soru()!;
};
/** Soruyu açar, İKİ KEZ üst üste cevaplar (hızlı parmak), kapanmasını bekler. */
const sor = async (dogru: boolean) => {
  const q = await ac(), sec = q.secenekler.findIndex((x) => (x === q.hedef) === dogru), cevap = m3().motor().soru!.cevap;
  act(() => { cevap(sec); cevap(sec); });
  for (let i = 0; i < 40 && m3().soru(); i++) await gec(200);
  return q;
};
const gorulmus = (n: number, kez = 1): ContentItem[] => {
  localStorage.setItem("elifba-test-panel-v1", "1"); localStorage.setItem("elifba-test-unlock-v1", "1");
  const secilen = gamePool().slice(0, n);
  for (const x of secilen) for (let k = 0; k < kez; k++) void recordSrsAnswer("quiz", findTopicOfItem(x.id)!.topicId, x.id, true, { optionCount: 3 });
  expect(secilen.every(isItemSeen)).toBe(true);
  return secilen;
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance", "Date"] });
  localStorage.clear(); setGameMode("super"); setZorluk("kolay");
  __resetSelectorState(); clearRecentAsked(); clearRetryQueue();
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); });

describe("Oyunlar listesi", () => {
  it.each(["super", "normal"] as const)("%s kipte Üçlü Eşleştir görünür", (kip) => {
    setGameMode(kip);
    const e = render(<MemoryRouter initialEntries={["/oyunlar"]}><Games /></MemoryRouter>);
    expect(e.container.querySelector('a[href^="/oyunlar/match3"]')).not.toBeNull();
  });
});

describe("cevap öğrenme kaydına yazılır", () => {
  it.each(["kolay", "zor"] as const)("yeni çocuk (%s): eşleşme yazmaz; soru tahtada duyulmuş harften; doğru cevap bir kez, yarım kanıt, L3 değil", async (z) => {
    setZorluk(z);
    await kur();
    for (let i = 0; i < 3; i++) await oyna();
    expect(yazilan(), "eşleştirme hamlesi yazdı").toBe(0);
    const once = new Set(duyulan), q = await sor(true);
    expect(once.has(q.hedef), "hiç söylenmemiş harf soruldu").toBe(true);
    expect(m3().turlar().some((t) => t.id === q.hedef)).toBe(true);
    expect(yazilan()).toBe(1);
    expect(kayit(q.hedef)).toMatchObject({ level: 2, seen: 1, total: 1, correct: 1 });
    expect(kayit(q.hedef).mastery, "iki şıklı sorunun kanıtı kadar").toBeCloseTo(0.25);
  });
  it("yanlış cevap da bir kez yazılır, seviye 1'in altına inmez, oyun sürer", async () => {
    await kur();
    for (let i = 0; i < 3; i++) await oyna();
    const q = await sor(false);
    expect(yazilan()).toBe(1);
    expect(kayit(q.hedef)).toMatchObject({ level: 1, total: 1, correct: 0 });
    const kalan = m3().motor().kalanHamle;
    await oyna();
    expect(m3().motor().kalanHamle).toBe(kalan - 1);
  });
  it("görmüş çocukta soru tahta dışı ve görülmüş harften; yanlış iki seviye düşürür (L3 → L1)", async () => {
    const harfler = gorulmus(12, 2);
    await kur();
    await oyna();
    const once = yazilan(), q = await sor(false);
    expect(harfler.some((h) => h.id === q.hedef)).toBe(true);
    expect(m3().turlar().some((t) => q.secenekler.includes(t.id))).toBe(false);
    expect(yazilan()).toBe(once + 1);
    expect(kayit(q.hedef).level).toBe(1);
  });
  it.each([0, 12])("süre dolunca ve soru açıkken oyundan çıkınca yazılmaz (%i harf)", async (n) => {
    if (n) gorulmus(n);
    const e = await kur();
    for (let i = 0; i < 2; i++) await oyna();
    const once = yazilan();
    await ac();
    await gec(SORU_ZAMAN_ASIMI_MS + 500);
    expect(m3().soru()).toBeNull();
    expect(yazilan(), "süre dolunca yazıldı").toBe(once);
    act(durana);
    await ac();
    e.unmount();
    await gec(SORU_ZAMAN_ASIMI_MS + 500);
    expect(yazilan(), "çıkınca yazıldı").toBe(once);
  });
  it("Serbest Oyun kipinde cevap yazılmaz", async () => {
    gorulmus(12);
    setGameMode("normal");
    await kur();
    await oyna();
    const once = yazilan();
    await sor(true); act(durana); await sor(false);
    expect(yazilan()).toBe(once);
  });
});

describe("tahtanın harfleri ve tanışma (saf)", () => {
  const h = (id: string) => ({ id, emoji: id, speech: id, lang: "tr" }) as unknown as ContentItem;
  const havuz = Array.from({ length: 20 }, (_, i) => h(`k${i}`));
  const uyusur = (a: ContentItem, b: ContentItem) => a.id !== b.id;
  it("az harf görmüş çocuk: tanıdıklar + en az bir yeni; iki görülmüş harf dışarıda; tahta hep tam", () => {
    for (const n of [3, 4, 5]) for (let g = 0; g < FREE_PLAY_MIN_SEEN; g++) for (let i = 0; i < 20; i++) {
      const t = tahtaKartlari({ havuz, n, sik: 3, goruldu: (x) => havuz.indexOf(x) < g, kume: pickCluster, uyusur });
      expect(new Set(t.map((x) => x.id)).size).toBe(n);
      expect(t.filter((x) => havuz.indexOf(x) < g).length, `n=${n} görülen=${g}`).toBe(Math.max(0, Math.min(n - 1, g - 2)));
    }
  });
  it("yeterince görmüş çocukta tahta eskisi gibi bütün açık harflerden kurulur", () => {
    const kume = vi.fn(pickCluster);
    expect(tahtaKartlari({ havuz, n: 4, sik: 4, goruldu: (x) => havuz.indexOf(x) < 10, kume, uyusur })).toHaveLength(4);
    expect(kume.mock.calls).toEqual([[havuz, 4]]);
  });
  it("dar havuzda (ilk bölüm) da tahta dolar", () => {
    for (let g = 0; g <= 4; g++) expect(tahtaKartlari({ havuz: havuz.slice(0, 4), n: 3, sik: 3, goruldu: (x) => havuz.indexOf(x) < g, kume: pickCluster, uyusur })).toHaveLength(3);
  });
  it("yeni harf: önce söylenmiş olan; öğrenme seti doluysa ya da yeterince görüldüyse hiç", () => {
    const g = (gorulen: number, seviye: number, duyulmus: string[]) => tanisilacaklar({
      havuz, tahta: [havuz[0], havuz[15], havuz[16]], duyulan: new Set(duyulmus), goruldu: (x) => havuz.indexOf(x) < gorulen, seviye: () => seviye,
    }).map((x) => x.id);
    expect(g(1, 2, ["k16"])).toEqual(["k16"]);
    expect(g(1, 2, [])).toEqual(["k15", "k16"]);
    expect(g(LEARNING_SET_K, 2, ["k16"])).toEqual([]);
    expect(g(LEARNING_SET_K, 3, ["k16"])).toEqual(["k16"]);
    expect(g(FREE_PLAY_MIN_SEEN, 3, ["k16"])).toEqual([]);
  });
  it("seçici yeni harfi seçerse soru tahtadaki türlerle, görülmüşü seçerse tahta dışından kurulur", () => {
    const t = [havuz[0], havuz[15], havuz[16]];
    const plan = (hedefSec: (p: ContentItem[]) => ContentItem | undefined) => soruPlaniKur({
      havuz, tahta: t, goruldu: (x) => havuz.indexOf(x) < 6, hedefSec, tanisilacak: [havuz[16]], sikSayisi: () => 3,
      yanlisSec: (p, x, n) => p.filter((y) => y !== x).slice(0, n), karistir: (a) => a, tahtayaDus: false,
    })!;
    const yeni = plan((p) => p.find((x) => x.id === "k16")), eski = plan((p) => p[0]);
    expect([yeni.tahtaDisi, yeni.hedef.id, eski.tahtaDisi]).toEqual([false, "k16", true]);
    for (const o of yeni.secenekler) expect(t).toContain(o);
    for (const o of eski.secenekler) expect(t).not.toContain(o);
  });
  it("kanıt: tahta dışında gerçek şık sayısı, tahtada en çok iki", () => {
    expect([2, 3, 4].map((n) => kanitSikSayisi(n, true))).toEqual([2, 3, 4]);
    expect([2, 3, 4].map((n) => kanitSikSayisi(n, false))).toEqual([2, 2, 2]);
  });
});
