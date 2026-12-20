// 🧕 Elifbâ Yarışı: kız adlı rakipler başörtülü, oyuncuyla aynı adlı rakip yok. Eskiden bütün botlar aynı kasklı
// figürdü, başın yanları ve ensesi SAÇ rengindeydi (Zeynep, Ayşe, Elif, Defne, Mira başı açık okunuyordu); dinî
// hassasiyet kuralı: "Kadın karakterler başörtülü ve tesettürlü" (`src/pages/games/CLAUDE.md`). Oyunun çağırdığı
// `kartKabugu` ve `botKadrosu` burada aynen çağrılır.
import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { kartKabugu, SAC, BOT_COLORS } from "@/pages/games/_kartModel";
import { BOTLAR, botKadrosu } from "@/pages/games/_kartBotlar";
import { geoSekli, titreyenler } from "@/test/_titreme";
import { oyunSecimi } from "@/lib/dolap";
import { OYUNCU_GORUNUMLERI, oyuncuGorunumYaz } from "@/lib/karakter";

const TEN = new THREE.Color(0xffdcbc);
const GOVDE = 0x22c55e;
const ayni = (C: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number, c: THREE.Color) =>
  Math.abs(C.getX(i) - c.r) + Math.abs(C.getY(i) - c.g) + Math.abs(C.getZ(i) - c.b) < 1e-4;

/** Kutu başına 36 köşe (dizinsiz): her kutunun sınırı ve köşe aralığı. */
function kutular(g: THREE.BufferGeometry) {
  const P = g.getAttribute("position"), out: Array<{ b: number; kutu: THREE.Box3 }> = [];
  for (let b = 0; b + 36 <= P.count; b += 36) {
    const k = new THREE.Box3();
    for (let i = b; i < b + 36; i++) k.expandByPoint(new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)));
    out.push({ b, kutu: k });
  }
  return out;
}

describe("🧕 kız adlı botlar başörtülü", () => {
  it("cinsiyet veridir: her kız botun örtü rengi var, erkeklerin yok; örtüler birbirinden, tenden ve saçlardan ayrı", () => {
    const kizlar = BOTLAR.filter((b) => b.kiz);
    expect(kizlar.map((b) => b.ad)).toEqual(["Zeynep", "Ayşe", "Elif", "Defne", "Mira"]);
    for (const b of BOTLAR) expect(b.ortu !== undefined, b.ad).toBe(b.kiz);
    const ortuler = kizlar.map((b) => b.ortu!);
    expect(new Set(ortuler).size).toBe(ortuler.length);
    for (const o of ortuler) {
      expect(new THREE.Color(o).getHexString()).not.toBe(TEN.getHexString());
      expect((SAC as readonly number[]).includes(o)).toBe(false);
    }
  });

  it("kız botta ten rengi yalnız ellerde, saç rengi hiç yok; yüz (gözler, yanak, ağız) açık", () => {
    BOTLAR.forEach((b, i) => {
      const no = i + 1;
      const g = kartKabugu(GOVDE, no, { ortu: b.ortu }).geo.toNonIndexed(), C = g.getAttribute("color");
      const sac = new THREE.Color(SAC[no % SAC.length]);
      let sacVar = false;
      for (let k = 0; k < C.count; k++) if (ayni(C, k, sac)) sacVar = true;
      expect(sacVar, `${b.ad}: saç rengi`).toBe(!b.kiz);
      if (!b.kiz) return;
      // Ten rengi taşıyan her kutu bir el (0.3'lük küp, göğsün önünde); yüz ten DEĞİL beyaz köşe + yüz dokusudur.
      const tenli = kutular(g).filter(({ b: s }) => { for (let k = s; k < s + 36; k++) if (ayni(C, k, TEN)) return true; return false; });
      expect(tenli.length, `${b.ad}: ten rengi ellerden başka yerde`).toBe(2);
      for (const { kutu } of tenli) {
        const boy = kutu.getSize(new THREE.Vector3()), m = kutu.getCenter(new THREE.Vector3());
        expect(boy.toArray().every((v) => Math.abs(v - 0.3) < 1e-4), `${b.ad}: ten kutusu el değil`).toBe(true);
        expect(Math.abs(Math.abs(m.x) - 0.42) < 1e-4 && Math.abs(m.y - 1.48) < 1e-4, `${b.ad}: ten kutusu el yerinde değil`).toBe(true);
      }
      // Yüzün önü örtüyle kapanmaz: gözlerin, yanakların ve ağzın hemen önündeki noktalar hiçbir kutunun içinde değil.
      const ic = kutular(g).map(({ kutu }) => kutu);
      for (const [x, y] of [[-0.3, 2.45], [0.3, 2.45], [-0.45, 2.2], [0.45, 2.2], [0, 2.1]]) {
        const p = new THREE.Vector3(x, y, 0.36);
        expect(ic.some((k) => k.containsPoint(p)), `${b.ad}: yüz (${x}, ${y}) örtünün altında`).toBe(false);
      }
      // Başın yanları ve boyun örtülü: başın kenarının ve çenenin altının hemen dışı örtü kutusunun içinde.
      for (const p of [[0.62, 2.2, 0], [-0.62, 2.2, -0.5], [0, 1.8, 0.2], [0, 1.8, -0.7], [0, 2.9, 0.4]]) {
        expect(ic.some((k) => k.containsPoint(new THREE.Vector3(...p))), `${b.ad}: ${p} açık`).toBe(true);
      }
    });
  });

  it("başörtüsü kartın ve figürün öbür yüzleriyle aynı düzlemde üst üste binmez (titreme)", () => {
    const hatalar: string[] = [];
    BOTLAR.forEach((b, i) => {
      const g = kartKabugu(GOVDE, i + 1, { ortu: b.ortu }).geo.toNonIndexed();
      for (const t of titreyenler(geoSekli(g))) hatalar.push(`${b.ad}: ${t}`);
      if (!b.kiz) return;
      // Örtü kutuları AYNI renkteki yüzlerle de çakışmaz: kartın atlası her yüze pah çerçevesini kendi boyunda gerer,
      // aynı düzlemde üst üste binen iki aynı renk yüz de çizgili titrer. Her kutuya ayrı "renk" verilip yeniden bakılır.
      const C = g.getAttribute("color"), ortu = new THREE.Color(b.ortu!);
      const ortuKutu = new Set(kutular(g).filter(({ b: s }) => { for (let k = s; k < s + 36; k++) if (ayni(C, k, ortu)) return true; return false; }).map(({ b: s }) => s / 36));
      expect(ortuKutu.size, `${b.ad}: baş + alın + iki yan + boyun`).toBe(5);
      const sekil = geoSekli(g);
      const ayri = { ...sekil, yuzler: sekil.yuzler.map((y) => ({ ...y, renk: String(y.kutu) })) };
      for (const t of titreyenler(ayri)) {
        const [, a, c] = /kutu (\d+)–(\d+)/.exec(t)!;
        if (ortuKutu.has(+a) || ortuKutu.has(+c)) hatalar.push(`${b.ad} (aynı renk dahil): ${t}`);
      }
    });
    expect(hatalar.slice(0, 12)).toEqual([]);
  });

  // Kartın malzemesi DOKULUDUR (pah atlası her yüzün kenarına kendi boyunda çerçeve gerer): aynı renkli iki yüz de aynı
  // düzlemde üst üste binerse çizgili titrer. Kaskın tepesi ile ensesi aynı genişlikteydi, yan yüzleri ±0.66'da aynı
  // düzlemde titriyordu (Elif Ba'da ölçüldü, 21 Aralık 2026). Botlar oyundaki gibi: sırayla kart rengi + örtü.
  it("her bot (oyundaki rengi ve örtüsüyle) titremez; dokulu tarama: aynı renk de sayılır (kask, başörtüsü)", () => {
    const hatalar: string[] = [];
    BOTLAR.forEach((b, i) => {
      for (const t of titreyenler(geoSekli(kartKabugu(BOT_COLORS[i], i + 1, { ortu: b.ortu }).geo, { doku: true }))) hatalar.push(`${b.ad}: ${t}`);
    });
    expect(hatalar.slice(0, 12)).toEqual([]);
    // Bekçi boş değil: üstleri aynı düzlemde, AYNI renkli iki dokulu kutu dokusuz taramada sayılmaz, dokuluda sayılır;
    // uv'si sabit (tek doku noktası, oyuncunun sürücüsü gibi) olanlar dokuluda da sayılmaz.
    const ikiKutu = (sabitUv: boolean) => {
      const g = [new THREE.BoxGeometry(1, 1, 1), new THREE.BoxGeometry(0.2, 0.6, 0.4).translate(0, 0.2, 0)].map((x) => x.toNonIndexed());
      const out = new THREE.BufferGeometry();
      for (const ad of ["position", "normal", "uv"] as const) {
        const l = [...g[0].getAttribute(ad).array, ...g[1].getAttribute(ad).array];
        out.setAttribute(ad, new THREE.Float32BufferAttribute(sabitUv && ad === "uv" ? l.map(() => 0.25) : l, ad === "uv" ? 2 : 3));
      }
      out.setAttribute("color", new THREE.Float32BufferAttribute(new Array(72 * 3).fill(0.5), 3));
      return out;
    };
    expect(titreyenler(geoSekli(ikiKutu(false)))).toEqual([]);
    expect(titreyenler(geoSekli(ikiKutu(false), { doku: true })).length).toBeGreaterThan(0);
    expect(titreyenler(geoSekli(ikiKutu(true), { doku: true }))).toEqual([]);
  });

  it("örtü çizim çağrısı eklemez: bot yine tek geometri, yalnız birkaç kutu fazla", () => {
    const erkek = kartKabugu(GOVDE, 1).geo, kiz = kartKabugu(GOVDE, 1, { ortu: 0x2f4a6d }).geo;
    expect(kiz.groups.length).toBe(0);
    expect(kiz.index!.count - erkek.index!.count).toBe(4 * 36);   // alın, iki yan, boyun
  });
});

describe("🧒 oyuncuyla aynı adlı rakip yok", () => {
  it("Elif seçen çocuğun pistinde Elif adlı bot yok, yerine kız yedek ad; Mim seçende kadro aynen", () => {
    const elif = botKadrosu("Elif");
    expect(elif.map((b) => b.ad)).not.toContain("Elif");
    expect(new Set(elif.map((b) => b.ad)).size).toBe(BOTLAR.length);
    const i = BOTLAR.findIndex((b) => b.ad === "Elif");
    expect(elif[i]).toEqual({ ...BOTLAR[i], ad: "Hira" });
    expect(botKadrosu("Mim")).toEqual(BOTLAR);
    // Ad büyük/küçük harf ayrımsız; erkek adı erkek yedekle değişir.
    expect(botKadrosu("yusuf").find((b) => !BOTLAR.some((x) => x.ad === b.ad))).toEqual({ ad: "Yahya", kiz: false });
  });

  it("oyunun okuduğu seçim (`oyunSecimi`) Parti'deki karakterle aynı kayıttan", () => {
    localStorage.clear();
    try {
      for (const [c, ad] of [["kiz", "Elif"], ["mim", "Mim"]] as const) {
        oyuncuGorunumYaz(c);
        expect(OYUNCU_GORUNUMLERI[oyunSecimi()].ad).toBe(ad);
        expect(botKadrosu(OYUNCU_GORUNUMLERI[oyunSecimi()].ad, 9).map((b) => b.ad)).not.toContain(ad);
      }
    } finally {
      localStorage.clear();
    }
  });
});
