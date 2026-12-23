// Dolap renk bekçisi (ana oturum yazdı; denetçi bulgusu): tene yakın üst, kolu ve gövdeyi çıplak gibi okutur;
// tene ya da saça yakın örtü arkadan açık baş gibi okunur. Görünüş ÜRETİLİR, renklerine bakılır.
import { describe, it, expect } from "vitest";
import { karakterParcalari, gorunusTanimi, varsayilanSecim, type Karakter } from "@/lib/dolap";
import { renkUzakligi } from "@/pages/games/_partiKadro";

const HERKES: Karakter[] = ["kiz", "mim"];
const UZAK = 90;

describe("dolap renkleri", () => {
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
