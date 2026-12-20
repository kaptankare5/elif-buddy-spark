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
import { TRAMBOLIN_R } from "@/pages/games/_partiBolum";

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

/**
 * Silindirle karışık geometriden (tambur gövdesi, trambolin kenarı) yalnız KUTULARI ayırır: 36 köşelik pencere, altı
 * yüzü (6'şar köşe) sabit normalli ve normalleri üç dik, zıt çift oluşturuyorsa kutudur; değilse bir üçgen ilerlenir.
 * Düz gölgeli silindirin yan yüzleri ve kapakları bu şartı tutmaz.
 */
function kutulari(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), C = g.getAttribute("color");
  const n = (i: number) => new THREE.Vector3(N.getX(i), N.getY(i), N.getZ(i));
  const kutuMu = (b: number) => {
    const yuz: THREE.Vector3[] = [];
    for (let f = 0; f < 6; f++) {
      const n0 = n(b + f * 6);
      for (let i = 1; i < 6; i++) if (n(b + f * 6 + i).distanceTo(n0) > 1e-4) return false;
      yuz.push(n0);
    }
    const eslik = yuz.map((a) => yuz.filter((c) => c.dot(a) < -0.9999).length);
    if (eslik.some((e) => e !== 1)) return false;
    return yuz.every((a) => yuz.every((c) => Math.abs(a.dot(c)) < 1e-4 || Math.abs(Math.abs(a.dot(c)) - 1) < 1e-4));
  };
  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  for (let b = 0; b + 36 <= P.count;) {
    if (!kutuMu(b)) { b += 3; continue; }
    for (let i = b; i < b + 36; i++) {
      pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(C.getX(i), C.getY(i), C.getZ(i));
    }
    b += 36;
  }
  const k = new THREE.BufferGeometry();
  k.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  k.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  k.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return k;
}

describe("🚧 parti engelleri: titreyen yüz yok", () => {
  it("bütün temalarda, kutudan kurulan her engel parçası", () => {
    const hatalar: string[] = [];
    let taranan = 0;
    for (const [tema, t] of Object.entries(PARTI_TEMA)) {
      const E = partiEngelKur({ renk: t.engel, birak, roadHalf: 9 });
      const kurulanlar: Record<string, unknown> = {
        cekic: E.cekic(), sarkac: E.sarkac(), cubuk: E.cubuk(), camur: E.camur(7, 7),
        duvarSol: E.duvar(false), duvarSag: E.duvar(true), mantar: E.mantar(), kapiCerceve: E.kapiCerceve(),
        bitis: E.bitis(), ag: E.ag(), tambur: E.tambur(), trambolinKenar: E.trambolinKenar(TRAMBOLIN_R),
      };
      for (const [ad, k] of Object.entries(kurulanlar)) for (const m of aglar(k)) {
        const g = m.geometry as THREE.BufferGeometry;
        if (g.index || !g.getAttribute("color")) continue;   // düzlem, gölge, doku
        // Silindirle karışık parçada (tambur gövdesi, trambolin kenarı) yalnız kutular taranır.
        const kutu = g.getAttribute("position").count % 36 ? kutulari(g) : g;
        if (!kutu.getAttribute("position").count) continue;
        taranan++;
        for (const b of titreyenler(geoSekli(kutu), gorunurAg(m))) hatalar.push(`${tema} · ${ad} · ${b}`);
      }
    }
    expect(taranan).toBeGreaterThan(Object.keys(PARTI_TEMA).length * 8);
    expect([...new Set(hatalar)].slice(0, 20)).toEqual([]);
  });
});
