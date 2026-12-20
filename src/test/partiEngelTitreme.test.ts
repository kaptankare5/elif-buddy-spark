// 🚧 Parti engelleri: iki kutunun GÖRÜNEN yüzü aynı düzlemde üst üste binmez (renkler titrer). Denetçi, 20 Aralık 2026:
// sarkaç çatısının direği kirişin içine giriyor, dış yanı ve önü kirişinkiyle aynı düzlemde titriyordu; ağ küpünün
// köşeleri, kapanan duvarın uç şeridi ve çamurdaki parıltılar da öyleydi. Oyunun kurduğu engeller (`partiEngelKur`)
// bütün temaların renkleriyle aynen kurulur; kutudan yapılmış her parça taranır.
import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { partiEngelKur } from "@/pages/games/_partiEngel";
import { PARTI_TEMA } from "@/pages/games/_partiTema";
import { ALT_GORUNUR } from "@/pages/games/_partiCevre";
import { geoSekli, titreyenler } from "@/test/_titreme";

const birak = <T,>(x: T) => x;
/** Bir dönüş değerinin içindeki bütün ağlar (Object3D ya da Object3D taşıyan nesne). */
function aglar(x: unknown, out: THREE.Mesh[] = []): THREE.Mesh[] {
  if (x instanceof THREE.Object3D) x.traverse((o) => { if (o instanceof THREE.Mesh) out.push(o); });
  else if (x && typeof x === "object") for (const v of Object.values(x)) aglar(v, out);
  return out;
}
/** Kamera yukarıdan bakar: dünyada `ALT_GORUNUR`dan alçakta aşağı bakan yüz görünmez (yol kenarıyla aynı sınır). */
const gorunurAg = (m: THREE.Mesh) => {
  m.updateWorldMatrix(true, false);
  const y0 = new THREE.Vector3().setFromMatrixPosition(m.matrixWorld).y;
  return (eksen: number, yon: number, duzlem: number) => !(eksen === 1 && yon < 0 && y0 + duzlem <= ALT_GORUNUR);
};

describe("🚧 parti engelleri: titreyen yüz yok", () => {
  it("bütün temalarda, kutudan kurulan her engel parçası", () => {
    const hatalar: string[] = [];
    let taranan = 0;
    for (const [tema, t] of Object.entries(PARTI_TEMA)) {
      const E = partiEngelKur({ renk: t.engel, birak, roadHalf: 9 });
      const kurulanlar: Record<string, unknown> = {
        cekic: E.cekic(), sarkac: E.sarkac(), cubuk: E.cubuk(), camur: E.camur(7, 7),
        duvarSol: E.duvar(false), duvarSag: E.duvar(true), mantar: E.mantar(), kapiCerceve: E.kapiCerceve(),
        bitis: E.bitis(), ag: E.ag(),
      };
      for (const [ad, k] of Object.entries(kurulanlar)) for (const m of aglar(k)) {
        const g = m.geometry as THREE.BufferGeometry;
        if (g.index || !g.getAttribute("color") || g.getAttribute("position").count % 36) continue;   // silindir, düzlem, gölge
        taranan++;
        for (const b of titreyenler(geoSekli(g), gorunurAg(m))) hatalar.push(`${tema} · ${ad} · ${b}`);
      }
    }
    expect(taranan).toBeGreaterThan(Object.keys(PARTI_TEMA).length * 8);
    expect([...new Set(hatalar)].slice(0, 20)).toEqual([]);
  });
});
