/** 🪧 Harfe saygı (25 Aralık 2026): kelime dövüşünde harf levhada durur, üstüne zıplanmaz; altın elmada basılan tablada harf yok; ses ve piyano. */
import { act } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MAGARA } from "@/pages/games/_ciftlikMagara";
import {
  bas, bastiMi, degdiMi, DOVUS, dovusDurdur, dovusKartlilari, dovusKilidi, dovusTemas, dovusYaklasma, dovusYen, levhaUzak, levhalar, miknatisHedefi,
  TASCIK, tascikAdim, type Levhali, type Tascik,
} from "@/pages/games/_ciftlikZipla";
import { SORU_TABLA_R, TABLA_LEVHA, TABLA_YARICAP, tablaIcinde, tablaLevhalari } from "@/pages/games/_ciftlikBahce";
import { playItem, playSpeech } from "@/lib/audio";
import { flattenItems } from "@/data/subjects";
import { ciftligiAc, ciftligiKapat, ilerle, kanca } from "./_ciftlikMontaj";

vi.mock("three", async (asil) => (await import("./_ciftlikMontaj")).sahteUc(await asil()));
afterEach(ciftligiKapat);

const tascik = (id: number, x: number, z: number, o: Partial<Tascik> = {}): Tascik => ({ id, x, z, yon: 0, durum: "gez", t: 0, hx: x, hz: z, bekle: 0, tur: "tascik", can: 1, ...o });

describe("levhalı taşçık: kurallar", () => {
  it("levha varken basılmaz, çarpmaz, mıknatıs çekmez, yürümez; levhasızda hepsi eskisi gibi", () => {
    const t = tascik(1, 5.5, 5.5), l = tascik(1, 5.5, 5.5, { levha: true });
    expect(bastiMi(t, 5.5, 5.5, 0.8, -1)).toBe(true);
    expect(bastiMi(l, 5.5, 5.5, 0.8, -1)).toBe(false);
    expect(degdiMi(t, 5.6, 5.5, 0)).toBe(true);
    expect(degdiMi(l, 5.6, 5.5, 0)).toBe(false);
    expect(miknatisHedefi([l], 5.6, 5.5, 0.5, 1)).toBeNull();
    l.hx = 6.5;
    tascikAdim(l, 0.5, () => true, () => 0, { x: 1, z: 1 });
    expect(l.x).toBe(5.5);
  });
  it("doğru cevap yassıltmaz: sevinir, aynı sürede dönüşür", () => {
    const t = tascik(1, 5, 5, { can: 3, levha: true });
    dovusYen(t);
    expect(t.durum).toBe("sevin");
    const iz: string[] = [];
    for (let s = 0; s < 4; s += 0.05) { tascikAdim(t, 0.05, () => true); if (iz[iz.length - 1] !== t.durum) iz.push(t.durum); }
    expect(iz).toEqual(["sevin", "puf", "kelebek", "gitti"]);
    const b = tascik(2, 5, 5); bas(b);
    expect(b.durum, "basılan (harfsiz) taşçık yine sersemler").toBe("sersem");
    const o = tascik(3, 5, 5); dovusDurdur(o);
    expect(o.bekle).toBe(DOVUS.sersemSn);
  });
  it("levha taşçığın yanında; çocuk hangi yönden gelirse gelsin (yürürken, havada) harfe değmez, varınca cevap sayılır", () => {
    for (const sag of [{ x: 1, z: 0 }, { x: 0, z: -1 }]) for (let a = 0; a < 24; a++) {
      const aci = (a / 24) * Math.PI * 2, bx = 5.5 + Math.cos(aci) * 4, bz = 5.5 + Math.sin(aci) * 4;
      const l = levhalar([{ x: 5.5, z: 5.5 }], sag, bx, bz, () => true)[0];
      expect(Math.hypot(l.dx, l.dz)).toBeCloseTo(DOVUS.levhaYan);
      let p = { x: bx, z: bz }, en = Infinity, vardi = false;
      for (let k = 0; k < 200; k++) {
        const u = Math.hypot(l.x + l.dx - p.x, l.z + l.dz - p.z) || 1;
        const yeni = { x: p.x + ((l.x + l.dx - p.x) / u) * 0.06, z: p.z + ((l.z + l.dz - p.z) / u) * 0.06 };
        p = dovusYaklasma([l], p, yeni, 0.03, () => false);
        en = Math.min(en, levhaUzak(l, p.x, p.z));
        vardi ||= dovusTemas([l], p.x, p.z) === 0;
      }
      expect(en).toBeGreaterThanOrEqual(DOVUS.engel - 0.01);
      expect(vardi).toBe(true);
    }
  });
  it("soru kurulurken dibinde duran çocuk ışınlanmaz, yavaşça dışarı çıkar; kayaya itilmez; kilit uzaklaşınca kalkar", () => {
    const l: Levhali = { x: 5.5, z: 5.5, dx: 0.66, dz: 0 };
    let p = { x: 5.5, z: 5.8 };
    for (let k = 0; k < 60; k++) { const y = dovusYaklasma([l], p, p, 0.03, () => false); expect(Math.hypot(y.x - p.x, y.z - p.z)).toBeLessThan(0.12); p = y; }
    expect(levhaUzak(l, p.x, p.z)).toBeGreaterThanOrEqual(DOVUS.engel - 0.01);
    expect(dovusYaklasma([l], { x: 5.5, z: 5.8 }, { x: 5.5, z: 5.7 }, 0.03, () => true)).toEqual({ x: 5.5, z: 5.8 });
    expect([...dovusKilidi(new Set([0]), [l], p.x, p.z)]).toEqual([0]);
    expect([...dovusKilidi(new Set([0]), [l], 5.5, 5.5 + DOVUS.kilitBirak + 0.1)]).toEqual([]);
  });
  it("yan yana duranlara üst üste binen kart verilmez; öbür yan kayaysa levha geçer", () => {
    const l = [tascik(0, 5, 5), tascik(1, 5.6, 5), tascik(2, 8, 5), tascik(3, 5, 8)];
    const s = dovusKartlilari(l, 5, 6, 3, 6);
    expect(s).toEqual([0, 3, 2]);
    expect(dovusKartlilari([tascik(0, 5, 5), tascik(1, 5.4, 5)], 5, 6, 3, 6)).toHaveLength(1);
    expect(levhalar([{ x: 5.5, z: 5.5 }], { x: 1, z: 0 }, 0, 0, (x) => x <= 5)[0].dx).toBeLessThan(0);
    // Bitişik iki taşçık (yan yana ya da arka arkaya): levhalar birbirinden ve öbür taşçıktan ayrı.
    for (const b of [{ x: 6.5, z: 5.5 }, { x: 4.5, z: 5.5 }, { x: 5.5, z: 6.5 }]) {
      const [p, q] = levhalar([{ x: 5.5, z: 5.5 }, b], { x: 1, z: 0 }, 5.5, 9, () => true);
      expect(Math.hypot(p.x + p.dx - q.x - q.dx, p.z + p.dz - q.z - q.dz)).toBeGreaterThan(1.15);
      expect(Math.hypot(p.x + p.dx - q.x, p.z + p.dz - q.z)).toBeGreaterThan(1);
    }
  });
  it("aralık şartı soruyu seyrekleştirmez: arenada taşçıklar toplansa da kart verilecek an sık gelir", () => {
    let i = 7; const rng = () => { i = (i * 16807) % 2147483647; return i / 2147483647; };
    const gecer = (x: number, z: number) => x > 0 && z > 0 && x < 17 && z < 13;
    const liste = [0, 1, 2, 3, 4].map((k) => tascik(k, 3.5 + k * 2, 4.5 + (k % 3) * 3));
    let bekleme = 0, enUzun = 0;
    for (let t = 0; t < 180; t += 0.05) {
      for (const c of liste) tascikAdim(c, 0.05, gecer, rng, { x: 9, z: 7 });
      bekleme = dovusKartlilari(liste, 9, 7, DOVUS.azamiKart, DOVUS.gorus).length >= DOVUS.enAz ? 0 : bekleme + 0.05;
      enUzun = Math.max(enUzun, bekleme);
    }
    expect(enUzun).toBeLessThan(8);
  });
});

describe("altın elma: basılan tablanın üstünde harf yok", () => {
  it("2 ve 3 tablada, bütün dönüşlerde levha her tablanın dışında ve levhalar ayrı", () => {
    for (const n of [2, 3] as const) for (let j = 0; j < 24; j++) {
      const temel = n === 2 ? [0, Math.PI] : [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6], don = (j * Math.PI) / 12;
      const yer = temel.map((a) => ({ x: Math.cos(a + don) * SORU_TABLA_R[n], z: Math.sin(a + don) * SORU_TABLA_R[n] })).sort((a, b) => a.x - b.x);
      const lv = tablaLevhalari(yer).map((l, i) => ({ x: yer[i].x + l.dx, z: yer[i].z + l.dz }));
      for (const l of lv) {
        for (const k of [-0.5, 0, 0.5]) expect(tablaIcinde(yer, l.x + k * TABLA_LEVHA.boy, l.z), `${n} tabla, dönüş ${j}`).toBe(-1);
        for (const q of yer) expect(Math.hypot(q.x - l.x, q.z - l.z)).toBeGreaterThan(TABLA_YARICAP + 0.3);
      }
      for (let a = 0; a < lv.length; a++) for (let b = a + 1; b < lv.length; b++) expect(Math.hypot(lv[a].x - lv[b].x, lv[a].z - lv[b].z)).toBeGreaterThan(1.1);
    }
  });
});

describe("cihazın kendi sesi hiç çalmaz", () => {
  it("kaydı olmayan ve çalınamayan yazı sessizce biter", async () => {
    const speak = vi.fn(), cancel = vi.fn();
    vi.stubGlobal("speechSynthesis", { speak, cancel, getVoices: () => [] });
    vi.stubGlobal("SpeechSynthesisUtterance", class {});
    const cal = vi.spyOn(HTMLMediaElement.prototype, "play").mockRejectedValue(new Error("dosya yok"));
    const olmadi = vi.fn();
    await playSpeech("kaydı hiç olmayan yazı", "tr");
    await playItem(flattenItems().find((o) => o.audio)!, { onFail: olmadi });
    expect(olmadi).toHaveBeenCalledTimes(1);
    expect(speak).not.toHaveBeenCalled();
    cal.mockRestore(); vi.unstubAllGlobals();
  });
});

type Oyun = {
  git: (x: number, z: number, yon: number) => void; dovusZorla: () => void;
  magara: () => { kat: { kat: number } };
  pilot: () => { basilan: number; liste: Array<{ id: number; x: number; z: number; durum: string }> } | null;
  maden: () => { acik: boolean; bitti: boolean; dogru: boolean | null; dogruI: number; yaratik: number[] | null; levha: { yer: Levhali[]; kilit: number[] } | null } | null;
};
const oyun = () => kanca() as unknown as Oyun;
describe("kelime dövüşü oyunda", () => {
  it("levhalı taşçığın üstüne konan çocuk onu ezmez; doğru harfe varan cevap verir, taşçık sevinip dönüşür", async () => {
    await ciftligiAc("magaraArena", 844, 390, () => {});
    for (let i = 0; i < 60 && oyun()?.magara?.().kat?.kat !== 7; i++) await ilerle(200);
    for (let i = 0; i < 80 && !oyun().maden(); i++) { act(() => oyun().dovusZorla()); await ilerle(250); }
    const q = oyun().maden()!;
    expect(q.levha!.yer.length).toBe(q.yaratik!.length);
    for (const l of q.levha!.yer) expect(Math.hypot(l.dx, l.dz)).toBeGreaterThan(TASCIK.carpmaYaricap);
    const ilk = q.levha!.yer.map((l) => ({ x: l.x, z: l.z }));
    for (let i = 0; i < 80 && !oyun().maden()?.acik; i++) await ilerle(100);
    q.yaratik!.forEach((id, n) => { const t = oyun().pilot()!.liste.find((x) => x.id === id)!; expect({ x: t.x, z: t.z }, "soru boyunca yerinde").toEqual(ilk[n]); });
    // Uzaklaş (kilit kalksın), sonra doğru taşçığın dibine.
    const l = q.levha!.yer[q.dogruI], basilan = oyun().pilot()!.basilan;
    act(() => oyun().git(MAGARA.x0 + l.x, MAGARA.z0 + l.z + 1.2, 0));
    for (let i = 0; i < 40 && !oyun().maden()?.bitti; i++) await ilerle(50);
    const son = oyun().maden()!;
    expect(son).toMatchObject({ bitti: true, dogru: true });
    expect(oyun().pilot()!.basilan).toBe(basilan + 1);
    expect(oyun().pilot()!.liste.find((x) => x.id === q.yaratik![q.dogruI])!.durum).toBe("sevin");
    await ilerle(1600);
    expect(oyun().maden()).toBeNull();
    expect(["puf", "kelebek"]).toContain(oyun().pilot()!.liste.find((x) => x.id === q.yaratik![q.dogruI])!.durum);
  }, 90_000);
});
