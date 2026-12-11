// Gömülü oyun soru köprüsü (ev sahibi tarafı, `_gomuluSoru.ts`; ilk kullanan Ray Koşusu `/oyunlar/raylar`): oyun soruyu
// bölgeye varmadan HAZIRLATIR (sayılmaz, çalınmaz), bölgede AÇAR (sayılır, kelime çalınır), cevabı oyunun kimliğiyle kaydeder;
// cevapsız kapanan soru hiçbir şey yazmaz. Mesaj adları Survival'ınkiyle aynı biçimde, ön ek oyunun adı.
// Elif Ba uyarlaması: şık tamamlama aynı sesi çalan öğeyi almaz, çeldirici kısıtını (distractorKey) düşürmez; yetmezse soru yok.
import type { ContentItem } from "@/data/types";

const { ogeler, havuz, playItem, playFeedback, recordGameAnswer, enqueueRetryItem, pickNextGameItem, tempo, yanlisSayi } = vi.hoisted(() => {
  const ogeler = ["a", "b", "c", "d"].map((id) => ({ id: `t-${id}`, label: id.toUpperCase(), emoji: id.toUpperCase(), audio: `/a/${id}.mp3`, lang: "ar" } as unknown as ContentItem));
  return {
    ogeler,
    havuz: { ogeler: null as ContentItem[] | null },
    tempo: { izin: true, soruldu: vi.fn(), cevap: vi.fn(), kaynaklar: [] as string[] },
    playItem: vi.fn((_item: ContentItem, _opts?: { onFail?: () => void }) => Promise.resolve()),
    playFeedback: vi.fn(() => Promise.resolve()),
    recordGameAnswer: vi.fn(),
    enqueueRetryItem: vi.fn(),
    pickNextGameItem: vi.fn((pool: ContentItem[]) => pool[0]),
    /** pickWrongs'un verdiği çeldirici sayısının üst sınırı (az verirse köprü tamamlar mı). */
    yanlisSayi: { n: 9 },
  };
});

vi.mock("@/lib/audio", () => ({ playItem, playFeedback, preloadItems: () => {} }));
vi.mock("@/lib/soruTemposu", () => ({
  soruIzni: (kaynak = "araya") => { tempo.kaynaklar.push(kaynak); return kaynak === "kapi" ? true : tempo.izin; }, soruSoruldu: tempo.soruldu, soruCevaplandi: tempo.cevap,
}));
vi.mock("@/lib/gameProgress", () => ({
  araSoruHedefi: (pool: ContentItem[]) => pickNextGameItem(pool),
  pickNextGameItem, recordGameAnswer, enqueueRetryItem, getGameItemLevel: () => 1,
}));
vi.mock("@/lib/gameMode", () => ({ getGameMode: () => "super" }));
vi.mock("@/lib/kartResmi", () => ({ kartResmi: (yuz: string) => `resim:${yuz}` }));
vi.mock("@/lib/kartYuzu", () => ({ kartFontunuYukle: () => Promise.resolve() }));
vi.mock("@/pages/games/_shared", () => ({
  gamePool: () => havuz.ogeler ?? ogeler,
  shuffle: <T,>(a: T[]) => [...a],
  pickWrongs: (pool: ContentItem[], hedef: ContentItem, n: number) => pool.filter((p) => p.id !== hedef.id).slice(0, Math.min(n, yanlisSayi.n)),
}));

vi.mock("@/pages/games/_ciftlikDil", () => ({ elifbaDili: () => "tr" }));

import { gomuluMesaj, gomuluSoruYoneticisi } from "@/pages/games/_gomuluSoru";

const M = gomuluMesaj("raylar");
type Soru = { no: number; hedefId: string; secenekler: { id: string; resim?: string; yazi?: string }[] } | null;

function kur(ek: Partial<Parameters<typeof gomuluSoruYoneticisi>[0]> = {}) {
  const giden: Record<string, unknown>[] = [];
  const y = gomuluSoruYoneticisi({ onek: "raylar", gameId: "raylar", gonder: (v) => giden.push(v), tamSik: true, ...ek });
  const hazirla = async (istekNo = 1, enCok = 3) => {
    y.mesaj({ type: M.iste, istekNo, enCok, hazirla: true });
    await vi.waitFor(() => expect(giden.some((g) => g.type === M.soru && g.istekNo === istekNo)).toBe(true));
    return giden.find((g) => g.type === M.soru && g.istekNo === istekNo)!.soru as Soru;
  };
  return { y, giden, hazirla };
}

beforeEach(() => {
  tempo.izin = true;
  tempo.kaynaklar = [];
  yanlisSayi.n = 9;
  havuz.ogeler = null;
  vi.clearAllMocks();
});

describe("gömülü oyun soru köprüsü", () => {
  it("mesaj adları Survival'ın biçiminde, ön ek oyunun adı", () => {
    expect(M.iste).toBe("endlessmum:raylar-soru-iste");
    expect(M.soru).toBe("endlessmum:raylar-soru");
    expect(M.cevap).toBe("endlessmum:raylar-cevap");
    expect(M.bitti).toBe("endlessmum:raylar-soru-bitti");
    expect(M.hazir).toBe("endlessmum:raylar-ready");
  });

  it("hazırlık: tam üç şık, resimli; soruldu SAYILMAZ, kelime ÇALINMAZ; açılınca sayılır ve çalınır", async () => {
    const { y, giden, hazirla } = kur();
    const s = await hazirla(1, 3);
    expect(s).not.toBeNull();
    expect(s!.secenekler).toHaveLength(3);
    expect(s!.secenekler.map((o) => o.id)).toContain(s!.hedefId);
    expect(s!.secenekler.every((o) => o.resim?.startsWith("resim:"))).toBe(true);
    expect(tempo.soruldu).not.toHaveBeenCalled();
    expect(playItem).not.toHaveBeenCalled();
    y.mesaj({ type: M.ac, no: s!.no, kaynak: "deneme" });
    expect(tempo.soruldu).toHaveBeenCalledOnce();
    expect(playItem).toHaveBeenCalledWith(ogeler[0], expect.anything());
    await vi.waitFor(() => expect(giden.some((g) => g.type === M.sesBitti && g.no === s!.no)).toBe(true));
  });

  it("açılmamış hazır soru varken yeni istek AYNI soruyu verir (motor yeniden seçmez)", async () => {
    const { hazirla } = kur();
    const a = await hazirla(1);
    const b = await hazirla(2);
    expect(b!.no).toBe(a!.no);
    expect(pickNextGameItem).toHaveBeenCalledOnce();
  });

  it("cevap oyunun kimliğiyle kaydedilir; yanlış kart tekrar kuyruğuna girer; doğru/yanlış sesi çalar", async () => {
    const { y, hazirla } = kur();
    const s = await hazirla(1);
    y.mesaj({ type: M.ac, no: s!.no, kaynak: "deneme" });
    const yanlis = s!.secenekler.find((o) => o.id !== s!.hedefId)!.id;
    y.mesaj({ type: M.cevap, no: s!.no, secilenId: yanlis });
    expect(recordGameAnswer).toHaveBeenCalledWith(ogeler[0], false, expect.objectContaining({ gameId: "raylar", chosenId: yanlis, optionCount: 3 }));
    expect(enqueueRetryItem).toHaveBeenCalledWith(ogeler[0]);
    expect(tempo.cevap).toHaveBeenCalledWith(false);
    expect(playFeedback).toHaveBeenCalledWith(false);
    // ikinci cevap (aynı no) yazılmaz
    y.mesaj({ type: M.cevap, no: s!.no, secilenId: s!.hedefId });
    expect(recordGameAnswer).toHaveBeenCalledOnce();
    // son cevaplanan kelime yeniden söylenir (kayıt yok)
    playItem.mockClear();
    y.mesaj({ type: M.sonTekrar });
    expect(playItem).toHaveBeenCalledWith(ogeler[0]);
    expect(recordGameAnswer).toHaveBeenCalledOnce();
  });

  it("cevapsız kapanan (hazır ya da açık) soru hiçbir şey yazmaz; açılmamış soruya cevap yazılmaz", async () => {
    const { y, hazirla } = kur();
    const s = await hazirla(1);
    y.mesaj({ type: M.cevap, no: s!.no, secilenId: s!.hedefId }); // açılmadı
    y.mesaj({ type: M.bitti, no: s!.no });
    const t = await hazirla(2);
    expect(t!.no).not.toBe(s!.no);
    y.mesaj({ type: M.ac, no: t!.no, kaynak: "deneme" });
    y.mesaj({ type: M.bitti, no: t!.no });
    y.mesaj({ type: M.cevap, no: t!.no, secilenId: t!.hedefId });
    expect(recordGameAnswer).not.toHaveBeenCalled();
    expect(tempo.cevap).not.toHaveBeenCalled();
  });

  it("motor az çeldirici verirse havuzdan tamamlanır (tam üç şık)", async () => {
    yanlisSayi.n = 1;
    const { hazirla } = kur();
    const s = await hazirla(1, 3);
    expect(s!.secenekler).toHaveLength(3);
    expect(new Set(s!.secenekler.map((o) => o.id)).size).toBe(3);
  });

  it("Elif Ba: tamamlama hedefle AYNI SESİ çalan öğeyi almaz (iki doğru cevap olurdu)", async () => {
    yanlisSayi.n = 1;
    const ayniSes = { id: "t-a2", label: "A2", emoji: "Aَ", audio: "/a/a.mp3", lang: "ar" } as unknown as ContentItem;
    havuz.ogeler = [ogeler[0], ogeler[1], ayniSes, ogeler[2]];
    for (let i = 1; i <= 6; i++) {
      const s = await kur().hazirla(1, 3);
      expect(s!.secenekler.map((o) => o.id)).not.toContain("t-a2");
      expect(s!.secenekler).toHaveLength(3);
    }
  });

  it("Elif Ba: çeldirici kısıtı tamamlamada düşmez; kısıtlı aday yetmezse soru yok", async () => {
    yanlisSayi.n = 1;
    const k = (id: string, key?: string) => ({ id, label: id, emoji: id, audio: `/a/${id}.mp3`, lang: "ar", distractorKey: key } as unknown as ContentItem);
    // hedef "be" harekeleri: kısıtlı aday iki (bi, bu) → tam üç şık, başka harf girmez
    havuz.ogeler = [k("be", "b"), k("bi", "b"), k("se"), k("bu", "b"), k("te")];
    const bir = kur();
    const s = await bir.hazirla(1, 3);
    expect(s!.secenekler.map((o) => o.id).sort()).toEqual(["be", "bi", "bu"]);
    // kısıtlı aday tek (bi): başka harfle tamamlanmaz, soru yok
    havuz.ogeler = [k("be", "b"), k("bi", "b"), k("se"), k("te")];
    const iki = kur();
    expect(await iki.hazirla(1, 3)).toBeNull();
  });

  it("Elif Ba: glifi aynı iki çeldirici aynı soruya girmez (aynı pano iki kez görünmez)", async () => {
    const k = (id: string, emoji: string) => ({ id, label: id, emoji, audio: `/a/${id}.mp3`, lang: "ar" } as unknown as ContentItem);
    havuz.ogeler = [k("dal", "د"), k("zel", "ذ"), k("zel-bas", "ذ"), k("ra", "ر")];
    const s = await kur().hazirla(1, 3);
    expect(s!.secenekler.map((o) => o.id).sort()).toEqual(["dal", "ra", "zel"]);
  });

  it("izin: 'araya' motorun temposuna sorulur, öbürleri beklemesiz", () => {
    const { y, giden } = kur();
    tempo.izin = false;
    y.mesaj({ type: M.izinIste, kaynak: "araya" });
    expect(giden.at(-1)).toEqual({ type: M.izin, kaynak: "araya", izin: false });
    tempo.izin = true;
    y.mesaj({ type: M.izinIste, kaynak: "araya" });
    expect(giden.at(-1)).toEqual({ type: M.izin, kaynak: "araya", izin: true });
  });

  it("şık görseli ev sahibinden: yazı/glif şıkkı (Elif Ba için)", async () => {
    const { hazirla } = kur({ gorsel: (o) => ({ yazi: o.label }) });
    const s = await hazirla(1);
    expect(s!.secenekler.every((o) => typeof o.yazi === "string" && !o.resim)).toBe(true);
  });

  it("kapandıktan sonra mesajlar işlenmez", async () => {
    const { y, giden } = kur();
    y.kapat();
    y.mesaj({ type: M.iste, istekNo: 1, enCok: 3, hazirla: true });
    await Promise.resolve();
    expect(giden).toHaveLength(0);
  });
});
