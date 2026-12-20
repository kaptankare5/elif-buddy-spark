// 🚧 Parti engelleri: iki kutunun GÖRÜNEN yüzü aynı düzlemde üst üste binmez (renkler titrer). Denetçi, 20 Aralık 2026:
// sarkaç çatısının direği kirişin içine giriyor, dış yanı ve önü kirişinkiyle aynı düzlemde titriyordu; ağ küpünün
// köşeleri, kapanan duvarın uç şeridi ve çamurdaki parıltılar da öyleydi. 21 Aralık 2026: tamburun rayındaki bantlar koyu
// tabanla aynı ön ve arka yüzdeydi, trambolin kenarının komşu kutuları iç köşede aynı üst düzlemdeydi; elle yazılan engel
// listesinde ikisi de yoktu. Tambur gövdesinin yan yüzü kapağın kenarıyla aynı düzlemdeydi (silindir: eski bekçi
// silindiri hiç taramıyordu).
// Oyunun kurucusu (`partiEngelKur`) bütün temaların renkleriyle aynen kurulur ve DIŞA VERDİĞİ HER YAPICI çağrılır:
// yeni engel eklenince bekçi onu kendiliğinden tarar (argüman isteyen yapıcı ARGUMANLAR'a yazılmadıkça test kırılır).
// Döndürülmüş kutular ve silindirler de taranır (`_titreme.ts`).
import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { partiEngelKur } from "@/pages/games/_partiEngel";
import { PARTI_TEMA } from "@/pages/games/_partiTema";
import { ALT_GORUNUR } from "@/pages/games/_partiCevre";
import { TRAMBOLIN_R } from "@/pages/games/_partiBolum";
import { BlokYigin } from "@/pages/games/_partiBlok";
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

type Kurucu = ReturnType<typeof partiEngelKur>;
/** Argüman isteyen yapıcıların argümanları; her satır ayrı kurulur. Oyun (`PartyGame.tsx`) çamuru yalnız 7×7, trambolini
 * `TRAMBOLIN_R` ile kurar; çamurun 5×9'u en/boyu farklı bir birikintiyi de sınamak için eklendi. */
const ARGUMANLAR: Partial<Record<keyof Kurucu, unknown[][]>> = {
  camur: [[7, 7], [5, 9]],
  duvar: [[false], [true]],
  trambolinKenar: [[TRAMBOLIN_R]],
};

/** Kurucunun dışa verdiği her yapıcı, oyundaki argümanlarıyla: [ad, kurulan]. */
function hepsiniKur(E: Kurucu): Array<[string, unknown]> {
  const out: Array<[string, unknown]> = [];
  for (const [ad, f] of Object.entries(E)) {
    if (typeof f !== "function") continue;
    const argl = ARGUMANLAR[ad as keyof Kurucu] ?? (f.length === 0 ? [[]] : undefined);
    expect(argl, `${ad}: argüman istiyor, ARGUMANLAR'a oyundaki çağrısını yaz`).toBeDefined();
    for (const a of argl!) out.push([`${ad}(${a.join(",")})`, (f as (...x: unknown[]) => unknown)(...a)]);
  }
  return out;
}

const taraBul = (m: THREE.Mesh) => {
  const g = m.geometry as THREE.BufferGeometry;
  return g.getAttribute("color") ? titreyenler(geoSekli(g), gorunurAg(m)) : null;   // renksiz: gölge düzlemi
};

describe("🚧 parti engelleri: titreyen yüz yok", () => {
  it("bütün temalarda, kurucunun dışa verdiği her yapıcının her parçası", () => {
    const hatalar: string[] = [];
    const kurulan = new Set<string>();
    let taranan = 0;
    for (const [tema, t] of Object.entries(PARTI_TEMA)) {
      const E = partiEngelKur({ renk: t.engel, birak, roadHalf: 9 });
      for (const [ad, k] of hepsiniKur(E)) for (const m of aglar(k)) {
        const b = taraBul(m);
        if (!b) continue;
        taranan++; kurulan.add(ad.split("(")[0]);
        for (const x of b) hatalar.push(`${tema} · ${ad} · ${x}`);
      }
    }
    // Tambur ve trambolin (eski elle yazılan listede yoktu) gerçekten tarandı.
    for (const ad of ["tambur", "trambolinKenar", "cekic", "sarkac", "camur", "duvar", "ag"]) expect(kurulan.has(ad), ad).toBe(true);
    expect(taranan).toBeGreaterThan(Object.keys(PARTI_TEMA).length * 10);
    expect([...new Set(hatalar)].slice(0, 20)).toEqual([]);
  });

  it("bekçi boş değil: döndürülmüş kutuların üst yüzü ve silindir kapağı da yakalanır", () => {
    const tara = (Y: BlokYigin) => titreyenler(geoSekli(Y.bitir()));
    // Y çevresinde dönmüş iki kutu, köşeleri üst üste, üstleri aynı düzlemde, renkleri farklı.
    expect(tara(new BlokYigin().kutu(1, 0.5, 0.5, 0, 0, 0, 1, 0, 0.3).kutu(1, 0.5, 0.5, 0.8, 0, 0.2, 2, 0, -0.3)).length).toBeGreaterThan(0);
    // Silindirin üst kapağı, üstüne oturan kutunun üstüyle aynı düzlemde.
    expect(tara(new BlokYigin().geo(new THREE.CylinderGeometry(1, 1, 0.2, 8), new THREE.Matrix4(), 1).kutu(0.5, 0.2, 0.5, 0, 0, 0, 2)).length).toBeGreaterThan(0);
    // Aralarında boşluk olan döndürülmüş kutular sayılmaz.
    expect(tara(new BlokYigin().kutu(1, 0.5, 0.5, 0, 0, 0, 1, 0, 0.3).kutu(1, 0.5, 0.5, 3, 0, 0, 2, 0, -0.3))).toEqual([]);
  });
});
