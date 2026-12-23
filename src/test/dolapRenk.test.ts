// Dolap renk bekçisi (ana oturum yazdı; denetçi bulgusu): tene yakın üst, kolu ve gövdeyi çıplak gibi okutur;
// tene ya da saça yakın örtü arkadan açık baş gibi okunur. Görünüş ÜRETİLİR, renklerine bakılır.
import { describe, it, expect } from "vitest";
import { karakterParcalari, gorunusTanimi, varsayilanSecim, type Karakter } from "@/lib/dolap";
import { renkUzakligi } from "@/pages/games/_partiKadro";

const HERKES: Karakter[] = ["kiz", "mim"];
const UZAK = 90;

/** Aynı biçimli iki kıyafetin üstü ya da altı en az bu kadar ayrı olmalı (CIE Lab uzaklığı; göz 2-3'ü zor seçer). */
const KIYAFET_AYRI = 18;
function lab(n: number): [number, number, number] {
  const [r, g, b] = [16, 8, 0].map((k) => ((n >> k) & 255) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const labUzakligi = (a: number, b: number) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

describe("dolap renkleri", () => {
  it("aynı biçimli iki kıyafet birbirine karışmaz (üst, alt ya da yelek belirgin ayrı)", () => {
    for (const k of HERKES) {
      const g = karakterParcalari(k).filter((p) => p.tur === "kiyafet").map((p) => {
        const t = gorunusTanimi({ kiyafet: p.id }, k);
        return { id: p.id, bicim: [!!t.etek, !!t.tunik, !!t.uzunTunik, t.yelek !== undefined].join(), renk: [t.ust, t.alt, t.yelek ?? 0] };
      });
      g.forEach((a, i) => g.slice(i + 1).filter((b) => b.bicim === a.bicim).forEach((b) =>
        expect(Math.max(...a.renk.map((r, j) => labUzakligi(r, b.renk[j]))), `${a.id} ↔ ${b.id}`).toBeGreaterThanOrEqual(KIYAFET_AYRI)));
    }
    expect(Math.max(labUzakligi(0xb39ae0, 0xb8a3e0), labUzakligi(0x6a48b0, 0x7c5cbf))).toBeLessThan(KIYAFET_AYRI); // eski Mor ↔ Uzun etek: ölçü yakalar
  });

  // Tek istisna: Elif'in dolaptan önceki krem gömlekli yeşil elbisesi (`dolap.ts` → RENK KURALI).
  it("varsayılan dışındaki her kıyafetin üstü ve altı ten renginden belirgin uzak", () => {
    for (const k of HERKES) {
      const kiyafetler = karakterParcalari(k).filter((p) => p.tur === "kiyafet" && p.id !== varsayilanSecim(k).kiyafet && p.id !== "elif-yesil");
      expect(kiyafetler.length).toBeGreaterThan(0);
      for (const p of kiyafetler) {
        const t = gorunusTanimi({ kiyafet: p.id }, k);
        expect(renkUzakligi(t.ust, t.ten), `${k} ${p.id} üst`).toBeGreaterThanOrEqual(UZAK);
        expect(renkUzakligi(t.alt, t.ten), `${k} ${p.id} alt`).toBeGreaterThanOrEqual(UZAK);
      }
    }
  });

  it("Elif'in her örtüsü ten renginden ve Mim'in bütün saç renklerinden belirgin uzak", () => {
    const saclar = karakterParcalari("mim").filter((p) => p.tur === "sacRengi")
      .map((p) => gorunusTanimi({ sacRengi: p.id }, "mim").sac!.renk);
    expect(saclar.length).toBeGreaterThan(0);
    const ortuler = karakterParcalari("kiz").filter((p) => p.tur === "basortu");
    expect(ortuler.length).toBeGreaterThan(1);
    for (const p of ortuler) {
      const t = gorunusTanimi({ basortu: p.id }, "kiz");
      expect(t.basortu, p.id).toBeTypeOf("number");
      expect(renkUzakligi(t.basortu!, t.ten), `${p.id} ten`).toBeGreaterThanOrEqual(UZAK);
      for (const s of saclar) expect(renkUzakligi(t.basortu!, s), `${p.id} saç`).toBeGreaterThanOrEqual(UZAK);
    }
  });

  it("Elif hangi parçayı seçerse seçsin başörtülü ve etekli (ya da tunikli), saçsız ve şapkasız", () => {
    for (const p of karakterParcalari("kiz")) {
      const t = gorunusTanimi({ [p.tur]: p.id }, "kiz");
      expect(t.basortu, p.id).toBeTypeOf("number");
      expect(p.kiyafet && !p.kiyafet.tunik ? t.etek : t.tunik, p.id).toBe(true);
      expect(t.sac, p.id).toBeUndefined();
      expect(t.baslik, p.id).toBeUndefined();
    }
    // Mim'in parçası kayda zorla yazılsa da Elif'e geçmez.
    const zorla = gorunusTanimi({ sac: "sac-kisa", sacRengi: "renk-kahve", baslik: "takke-yesil" }, "kiz");
    expect(zorla.sac).toBeUndefined();
    expect(zorla.baslik).toBeUndefined();
  });
});
