// 🧕 ÖRTÜNME BEKÇİSİ (22 Aralık 2026): başörtülü karakter (Elif'in dolabındaki her kıyafet, Parti'nin kız botları) hangi
// duruşta (duran, koşan, zıplayan, takla atan, oturan) hangi yönden görünürse görünsün, görünen ten YALNIZ yüz ve eldir.
// Oyunun çağırdığı kurucular çalıştırılır; ten renkli yüzlerden dışarı ışın atılır, önü kapanmayan nokta "görünür"dür.
// Son sınama bekçinin kendisini sınar: örtü, yen ya da paça bozulunca düşmeli.
import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { gorunusTanimi, karakterParcalari } from "@/lib/dolap";
import { partiKarakterKur, partiKarakterOrtak, KARAKTER_GOVDE_Y, type PartiKarakter, type PartiKarakterTanim } from "@/pages/games/_partiKarakter";
import { surucuGeometrisi } from "@/pages/games/_kartSurucu";
import { PARTI_BOTLAR } from "@/pages/games/_partiKadro";

const O = 1.2;                                   // kurucunun ölçeği (taslak birimi → oyun birimi)
const TEN = 0xff00ff;                            // hiçbir giyside olmayan renk: ten karışmasın
const birak = <T,>(x: T) => x;
const ortak = partiKarakterOrtak(birak);

type Ucgen = { a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3; n: THREE.Vector3; renk: number; parca: string };

/** Ağın üçgenleri, verilen köke göre. Köşe rengi yalnız malzemesi onu kullanıyorsa sayılır (ekranda görünen renk). */
function ucgenler(kok: THREE.Object3D, parcaOf: (o: THREE.Object3D) => string): Ucgen[] {
  kok.updateMatrixWorld(true);
  const out: Ucgen[] = [];
  kok.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.visible) return;
    const g = (o.geometry as THREE.BufferGeometry).index ? o.geometry.toNonIndexed() : o.geometry;
    const P = g.getAttribute("position"), mat = o.material as THREE.MeshLambertMaterial;
    const C = mat.vertexColors ? g.getAttribute("color") : undefined;
    const v = (i: number) => new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
    for (let i = 0; i < P.count; i += 3) {
      const [a, b, c] = [v(i), v(i + 1), v(i + 2)];
      const renk = (C ? new THREE.Color(C.getX(i), C.getY(i), C.getZ(i)) : mat.color).getHex();
      out.push({ a, b, c, n: b.clone().sub(a).cross(c.clone().sub(a)).normalize(), renk, parca: parcaOf(o) });
    }
  });
  return out;
}

/** 26 bakış yönü: önden, arkadan, yandan, alttan, üstten ve bütün köşegenler. */
const YONLER = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => new THREE.Vector3(x, y, z))))
  .filter((v) => v.lengthSq() > 0).map((v) => v.normalize());

/** Ten renkli yüzlerin DIŞARIDAN görünen noktaları. */
function gorunenTen(U: Ucgen[]): Array<{ p: THREE.Vector3; parca: string }> {
  const ray = new THREE.Ray(), x = new THREE.Vector3(), out: Array<{ p: THREE.Vector3; parca: string }> = [];
  for (const u of U) {
    if (u.renk !== TEN) continue;
    for (let i = 0; i < 6; i++) for (let j = 0; i + j < 6; j++) {
      const s = (i + 1 / 3) / 6, t = (j + 1 / 3) / 6;
      const p = u.a.clone().multiplyScalar(1 - s - t).addScaledVector(u.b, s).addScaledVector(u.c, t);
      const gorunur = YONLER.some((d) => {
        if (d.dot(u.n) < 0.05) return false;
        ray.set(p.clone().addScaledVector(u.n, 1e-4), d);
        return !U.some((w) => ray.intersectTriangle(w.a, w.b, w.c, false, x) !== null);
      });
      if (gorunur) out.push({ p, parca: u.parca });
    }
  }
  return out;
}

const DURUSLAR: Record<string, (k: PartiKarakter) => void> = {
  duran: () => {},
  ...Object.fromEntries([-1, -0.5, 0.5, 1].map((s) => [`koşan ${s}`, (k: PartiKarakter) => {
    k.body.rotation.z = s * 0.08; k.body.position.y = KARAKTER_GOVDE_Y + Math.abs(s) * 0.09;
    k.legs[0].rotation.x = s * 0.85 * k.bacakSalinim; k.legs[1].rotation.x = -s * 0.85 * k.bacakSalinim;
    k.arms[0].rotation.x = -s * 0.75; k.arms[1].rotation.x = s * 0.75;
  }])),
  zıplayan: (k) => {
    for (const a of k.arms) a.rotation.x = -2.4;
    k.legs[0].rotation.x = 0.7 * k.bacakSalinim; k.legs[1].rotation.x = -0.4 * k.bacakSalinim;
  },
  ...Object.fromEntries([0.8, 2.4, 4].map((a) => [`takla ${a}`, (k: PartiKarakter) => {
    k.body.rotation.x = a; k.body.scale.set(1.3, 0.7, 1.3);
    for (const kol of k.arms) kol.rotation.x = -2.2;
    for (const l of k.legs) l.rotation.x = 1.4 * k.bacakSalinim;
  }])),
};

/**
 * Bir duruştaki ihlaller: yüzün ve elin dışında görünen ten; ayrıca bacak giysisinin rengi, paçanın ayakkabıya kadar
 * inmesi ve yenin omuzdan ele kadar sürmesi.
 */
function ihlaller(tanim: PartiKarakterTanim, durus: (k: PartiKarakter) => void, boz?: (k: PartiKarakter) => void): string[] {
  const t = { ...tanim, ten: TEN };
  const k = partiKarakterKur(t, { ortak, birak });
  k.golge.visible = false;
  boz?.(k);
  durus(k);
  const parcaOf = (o: THREE.Object3D) => (o.parent === k.body ? "govde" : k.arms.includes(o.parent!) ? `kol${k.arms.indexOf(o.parent!)}` : "bacak");
  const U = ucgenler(k.group, parcaOf);
  const out = new Set<string>();
  for (const { p, parca } of gorunenTen(U)) {
    if (parca === "govde") {
      // Yüz: başın ÖN düzleminde (−Z), örtünün çerçevesi içinde (alın, yanaklar, çene).
      const y = k.body.worldToLocal(p.clone());
      const h = (y.y + KARAKTER_GOVDE_Y) / O;
      if (!(Math.abs(y.z / O + 0.47) < 1e-3 && Math.abs(y.x / O) < 0.47 && h > 1.66 && h < 2.42)) out.add(`baş: örtünün dışında ten (${y.x.toFixed(2)}, ${h.toFixed(2)}, ${y.z.toFixed(2)})`);
    } else if (parca.startsWith("kol")) {
      const y = k.arms[Number(parca[3])].worldToLocal(p.clone());
      if (y.y > -0.459 * O) out.add(`kol: bileğin üstünde ten (${(y.y / O).toFixed(2)})`);
    } else out.add("bacak: ten görünüyor");
  }
  k.legs.forEach((l, i) => {
    const [bacak, ayak] = l.children as THREE.Mesh[];
    if ((bacak.material as THREE.MeshLambertMaterial).color.getHex() !== t.alt) out.add(`bacak ${i}: giysi renginde değil`);
    const B = new THREE.Box3().setFromBufferAttribute(bacak.geometry.getAttribute("position") as THREE.BufferAttribute);
    const A = new THREE.Box3().setFromBufferAttribute(ayak.geometry.getAttribute("position") as THREE.BufferAttribute);
    if (B.min.y > A.max.y) out.add(`bacak ${i}: paça ile ayakkabı arası açık`);
    if (B.max.y < 0) out.add(`bacak ${i}: kalçada açıklık`);
  });
  for (const a of k.arms) {
    let ust = -Infinity, alt = Infinity;
    const G = (a.children[0] as THREE.Mesh).geometry, P = G.getAttribute("position"), C = G.getAttribute("color");
    for (let i = 0; i < P.count; i++) if (new THREE.Color(C.getX(i), C.getY(i), C.getZ(i)).getHex() === (t.kol ?? t.ust)) { ust = Math.max(ust, P.getY(i)); alt = Math.min(alt, P.getY(i)); }
    if (!(ust >= 0 && alt <= -0.45 * O)) out.add("kol: yen omuzdan bileğe sürmüyor");
  }
  return [...out];
}

/** Elif'in dolabındaki her kıyafet (çantasız ve çantalı) + kız botlar. */
const KIZLAR: Array<[string, PartiKarakterTanim]> = [
  ...karakterParcalari("kiz").filter((p) => p.tur === "kiyafet").flatMap((p) => ["sirt-yok", "canta-sari"].map((sirt) =>
    [`${p.id} ${sirt}`, gorunusTanimi({ kiyafet: p.id, sirt }, "kiz")] as [string, PartiKarakterTanim])),
  ...PARTI_BOTLAR.filter((b) => b.tanim.basortu !== undefined).map((b) => [`bot ${b.ad}`, b.tanim] as [string, PartiKarakterTanim]),
];
const tunikli = gorunusTanimi({ kiyafet: "elif-tunik-lila" }, "kiz");

describe("🧕 örtünme: her duruşta, her yönden", () => {
  it("görünen ten yalnız yüz ve el (duran, koşan, zıplayan, takla atan)", () => {
    expect(KIZLAR.filter(([, t]) => t.tunik).length, "tunikli takımlar taranmıyor").toBe(4);
    const hatalar = KIZLAR.flatMap(([ad, t]) => Object.entries(DURUSLAR).flatMap(([d, f]) => ihlaller(t, f).map((x) => `${ad} · ${d}: ${x}`)));
    expect(hatalar.slice(0, 12)).toEqual([]);
  }, 120_000);

  it("oturan (Yarış): kabuksuz sürücüde görünen ten yalnız yüzün önü", () => {
    // Eller direksiyonun geometrisinde: burada yüzden başka görünen ten hiç olmamalı.
    for (const [ad, t] of KIZLAR) {
      const { geo } = surucuGeometrisi({ ...t, ten: TEN });
      const U = ucgenler(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })), () => "surucu");
      const ten = U.filter((u) => u.renk === TEN);
      const on = Math.max(...ten.flatMap((u) => [u.a.z, u.b.z, u.c.z]));
      const g = gorunenTen(U);
      expect(g.length, `${ad}: yüz görünmüyor`).toBeGreaterThan(0);
      expect(g.filter(({ p }) => Math.abs(p.z - on) > 1e-3).map(({ p }) => p.toArray()), ad).toEqual([]);
      geo.dispose();
    }
  }, 60_000);

  it("tunik diz altına iner, şalvar tuniğin ucundan ayakkabıya kadar kesintisiz; koşarken de arası açılmaz", () => {
    for (const durus of [DURUSLAR.duran, DURUSLAR["koşan 1"], DURUSLAR["koşan -1"], DURUSLAR.zıplayan]) {
      const k = partiKarakterKur(tunikli, { ortak, birak });
      durus(k);
      k.group.updateMatrixWorld(true);
      const etekUcu = new THREE.Box3().setFromObject(k.body, true).min.y;
      expect(etekUcu / O).toBeLessThan(0.46);      // diz: bacağın ortası (0.2-0.76)
      expect(etekUcu / O).toBeGreaterThan(0.25);   // şalvar görünür
      for (const l of k.legs) expect(new THREE.Box3().setFromObject(l.children[0], true).max.y).toBeGreaterThan(etekUcu + 0.2);
    }
  });

  it("bekçi boş değil: örtü, yen ya da paça bozulunca düşer", () => {
    /** Verilen renkteki üçgenleri geometriden çıkarır. */
    const renksiz = (m: THREE.Mesh, renk: number) => {
      const G = m.geometry, C = G.getAttribute("color"), P = G.getAttribute("position"), pos: number[] = [], col: number[] = [];
      for (let i = 0; i < P.count; i += 3) {
        if (new THREE.Color(C.getX(i), C.getY(i), C.getZ(i)).getHex() === renk) continue;
        for (let j = i; j < i + 3; j++) { pos.push(P.getX(j), P.getY(j), P.getZ(j)); col.push(C.getX(j), C.getY(j), C.getZ(j)); }
      }
      m.geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)).setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    };
    const d = DURUSLAR.duran;
    expect(ihlaller(tunikli, d)).toEqual([]);
    expect(ihlaller({ ...tunikli, basortu: undefined }, d).join()).toContain("baş");
    expect(ihlaller(tunikli, d, (k) => renksiz(k.body.children[0] as THREE.Mesh, tunikli.basortu!)).join()).toContain("baş");
    expect(ihlaller({ ...tunikli, kol: TEN }, d).join()).toContain("kol: bileğin üstünde ten");
    expect(ihlaller(tunikli, d, (k) => k.ayakDeriMat.color.setHex(TEN)).join()).toContain("bacak: ten görünüyor");
    expect(ihlaller(tunikli, d, (k) => {
      const b = k.legs[0].children[0] as THREE.Mesh;
      b.geometry = b.geometry.clone().scale(1, 0.6, 1);          // kısa paça
    }).join()).toContain("paça ile ayakkabı arası açık");
  });
});
