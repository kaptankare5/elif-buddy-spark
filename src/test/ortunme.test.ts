// 🧕 ÖRTÜNME BEKÇİSİ (22 Aralık 2026): başörtülü karakter (Elif'in dolabındaki her kıyafet, Parti'nin kız botları) hangi
// duruşta (duran, koşan, zıplayan, takla atan, oturan) hangi yönden görünürse görünsün, görünen ten YALNIZ yüz ve eldir.
// Oyunun çağırdığı kurucular çalıştırılır; ten renkli yüzlerden dışarı ışın atılır, önü kapanmayan nokta "görünür"dür.
// Harf Çiftliği'nin ve ElifBa Koşusu'nun kendi modelleri ve Küp Macerası'nın (hazır paket) duruşları da taranır.
// TEK İSTİSNA: "bacak eteğin içinde" ölçüsü Parti'nin taklasında aranmaz (gövde bir saniyeliğine döner, bacak dönmez; ten yine ölçülür).
// Son sınama bekçinin kendisini sınar: örtü, yen ya da paça bozulunca düşmeli.
import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Children, isValidElement, type ReactNode } from "react";
import { gorunusTanimi, karakterParcalari } from "@/lib/dolap";
import { ciftlikElifi, kucakAyarla } from "@/pages/games/_ciftlikSahne";
import { partiKarakterKur, partiKarakterOrtak, KARAKTER_GOVDE_Y, type PartiKarakter, type PartiKarakterTanim } from "@/pages/games/_partiKarakter";
import { surucuGeometrisi } from "@/pages/games/_kartSurucu";
import { ETEK_SALINIM, kosuGovdesi } from "@/pages/games/_kosuKarakter";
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
function gorunenTen(U: Ucgen[], yonler = YONLER, bol = 6): Array<{ p: THREE.Vector3; parca: string }> {
  const ray = new THREE.Ray(), x = new THREE.Vector3(), out: Array<{ p: THREE.Vector3; parca: string }> = [];
  for (const u of U) {
    if (u.renk !== TEN) continue;
    for (let i = 0; i < bol; i++) for (let j = 0; i + j < bol; j++) {
      const s = (i + 1 / 3) / bol, t = (j + 1 / 3) / bol;
      const p = u.a.clone().multiplyScalar(1 - s - t).addScaledVector(u.b, s).addScaledVector(u.c, t);
      const gorunur = yonler.some((d) => {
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

/** Küp Macerası'nın duruşları (macera-yeni `src/blok/stilB.ts` → `POZ`): [solKol, sağKol, solBacak, sağBacak, kolZ, bacakZ, gövdeX]. */
const MACERA_POZ: Record<string, readonly number[]> = {
  "koşu ileri": [-1.05, 1.05, 1, -1, 0.08, 0.04, -0.09], "koşu geri": [1.05, -1.05, -1, 1, 0.08, 0.04, -0.09],
  fren: [-0.6, -0.9, 0.75, -0.25, 0.08, 0.04, 0.22], yüksel: [-0.8, 2.4, 1, -0.4, 0.2, 0.04, -0.08],
  tepe: [0.9, 1.7, 0.8, 0.2, 0.5, 0.04, 0], düş: [1.5, 1, 0.35, -0.25, 0.6, 0.12, 0.06],
  kayma: [0.1, -0.1, 0.25, -0.2, 1.25, 0.2, 0.2], tırman: [3.12, 2.28, -0.3, 0.3, 0.4, 0.04, 0],
};
const maceraDurusu = (h: readonly number[]) => (k: PartiKarakter) => {
  const bc = k.bacakSalinim * 0.5;               // `uygKarakter.elifba.ts` → `bacakCarpan`
  k.arms[0].rotation.set(h[0], 0, h[4]); k.arms[1].rotation.set(h[1], 0, -h[4]);
  k.legs[0].rotation.set(h[2] * bc, 0, h[5]); k.legs[1].rotation.set(h[3] * bc, 0, -h[5]);
  k.body.rotation.x = h[6];
};

/** Çiftlik modelinde ihlaller: görünen ten yalnız yüz dokusu (ön yüz, ten sayılmaz) ve bileğin altındaki el. */
function ciftlikIhlalleri(tanim: PartiKarakterTanim, bacak: number, boz?: (m: ReturnType<typeof ciftlikElifi>) => void): string[] {
  const yuz = new THREE.MeshLambertMaterial({ color: 0x123456 });
  const m = ciftlikElifi(tanim, yuz);
  boz?.(m);
  m.bacaklar[0].rotation.x = bacak; m.bacaklar[1].rotation.x = bacak < -1 ? bacak : -bacak;   // < −1: oturuyor / atta
  kucakAyarla(m, bacak < -1);
  m.kolSol!.rotation.x = -bacak * 0.85; m.kolSag!.rotation.x = bacak * 0.85;
  m.govde.updateMatrixWorld(true);
  const tenRengi = new THREE.Color("#fcd9b8").getHex();
  const U: Ucgen[] = [];
  m.govde.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    for (let q: THREE.Object3D | null = o; q; q = q.parent) if (!q.visible) return;           // eldeki aletler gizli
    const kol = o.parent === m.kolSol || o.parent === m.kolSag;
    const g = (o.geometry as THREE.BufferGeometry).toNonIndexed(), P = g.getAttribute("position");
    const mats = (Array.isArray(o.material) ? o.material : Array(6).fill(o.material)) as THREE.MeshLambertMaterial[];
    for (let i = 0; i < P.count; i += 3) {
      const [a, b, c] = [i, i + 1, i + 2].map((j) => new THREE.Vector3().fromBufferAttribute(P, j).applyMatrix4(o.matrixWorld));
      const renk = mats[Math.floor(i / 6)].color.getHex();
      const el = kol && o.position.y < -0.33;
      U.push({ a, b, c, n: b.clone().sub(a).cross(c.clone().sub(a)).normalize(), renk: renk === tenRengi ? TEN : renk, parca: el ? "el" : "beden" });
    }
  });
  const out = new Set(gorunenTen(U).filter((x) => x.parca !== "el").map(({ p }) => `ten görünüyor (${p.toArray().map((v) => v.toFixed(2))})`));
  // Yen omuzdan başlar ve elin üstüne kadar iner (kısalırsa aradan hava görünür: ten taraması bunu göremez).
  for (const k of [m.kolSol!, m.kolSag!]) {
    const [yen, el] = (k.children.slice(0, 2) as THREE.Mesh[]).map((x) => { const y = (x.geometry as THREE.BoxGeometry).parameters.height / 2; return [x.position.y - y, x.position.y + y]; });
    if (yen[1] < 0 || yen[0] > el[1]) out.add("yen omuzdan ele sürmüyor");
  }
  for (const b of m.bacaklar) {
    const kutular = (b.children as THREE.Mesh[]).map((x) => ({ k: new THREE.Box3().setFromObject(x), r: (x.material as THREE.MeshLambertMaterial).color.getHex() }));
    const ayak = b.children[b.children.length - 1] as THREE.Mesh;
    const yari = (x: THREE.Mesh) => (x.geometry as THREE.BoxGeometry).parameters.height / 2;
    const paca = Math.min(...(b.children.slice(0, -1) as THREE.Mesh[]).map((x) => x.position.y - yari(x)));
    if (paca > ayak.position.y + yari(ayak)) out.add("paça ile ayakkabı arası açık");
    if (kutular.slice(0, -1).some((x) => x.r !== tanim.alt)) out.add("bacak giysi renginde değil");
  }
  return [...out];
}

/** Çiftlikte koşarken/yürürken eteğin (şalvarlıda tuniğin) ucundan YUKARIDA görünen bacak noktaları. */
function ciftlikBacakTasmasi(tanim: PartiKarakterTanim, adim: number, boz?: (m: ReturnType<typeof ciftlikElifi>) => void): number {
  const m = ciftlikElifi(tanim, new THREE.MeshLambertMaterial({ color: 0x123456 }));
  boz?.(m);
  m.bacaklar.forEach((b, i) => { b.rotation.x = (i ? -1 : 1) * adim * m.bacakSalinim!; });
  m.kucak!.removeFromParent();                       // ayakta gizli parçalar ışını kesmesin
  for (const a of Object.values(m.aletler!)) a!.removeFromParent();
  const bacak = new THREE.MeshLambertMaterial({ color: TEN });
  for (const b of m.bacaklar) for (const x of b.children.slice(0, -1) as THREE.Mesh[]) x.material = bacak;
  m.govde.traverse((o) => { if (o instanceof THREE.Mesh && Array.isArray(o.material)) o.material = o.material[0]; }); // yüz dokulu baş
  const U = ucgenler(m.govde, () => "");
  // Etek ucu: uzun giyside 0.07, şalvarlı tunikte 0.22 (blok).
  const uc = tanim.tunik && !tanim.uzunTunik ? 0.23 : 0.08;
  return gorunenTen(U).filter(({ p }) => p.y > uc).length;
}

/** Koşu'nun çizdiği JSX'i (kancasız düz işlev) three.js nesnelerine çevirir: ölçülen, oyunun çizdiği parçalardır. */
function kosuModeli(t: PartiKarakterTanim): THREE.Group {
  const kok = new THREE.Group();
  const kur = (dugum: ReactNode, ust: THREE.Object3D) => Children.forEach(dugum, (e) => {
    if (!isValidElement<Record<string, unknown> & { children?: ReactNode }>(e)) return;
    const { children, args, position, name, color, side } = e.props as { children?: ReactNode; args?: number[]; position?: [number, number, number]; name?: string; color?: string; side?: THREE.Side };
    if (typeof e.type !== "string") return kur(children, ust);                       // parça (<>)
    if (e.type.endsWith("Geometry")) {
      const ad = (e.type[0].toUpperCase() + e.type.slice(1)) as "BoxGeometry";
      (ust as THREE.Mesh).geometry = new THREE[ad](...(args as [])); return;
    }
    if (e.type.endsWith("Material")) { (ust as THREE.Mesh).material = new THREE.MeshLambertMaterial({ color, side }); return; }
    const o = e.type === "mesh" ? new THREE.Mesh() : new THREE.Group();
    if (position) o.position.set(...position);
    o.rotation.x = (e.props["rotation-x"] as number) ?? 0;
    o.name = name ?? "";
    ust.add(o);
    kur(children, o);
  });
  kur(kosuGovdesi(t), kok);
  return kok;
}

/** Koşu duruşları: bacak ve kol açısı (`SubwayGame.tsx` → koşu animasyonu; kayarken gövde yalnız basılır). */
const KOSU_DURUS: Record<string, [number, number]> = { duran: [0, 0], "koşan +": [0.8, 0.64], "koşan -": [-0.8, -0.64], zıplayan: [-0.5, 0.44] };

/** Koşu'da ihlaller: ten yalnız yüz açıklığında ve elde; bacak eteğin içinde; yen ele, paça ayakkabıya iner; omuz ve boyun örtülü. */
function kosuIhlalleri(t: PartiKarakterTanim, [bacak, kol]: [number, number], boz?: (k: THREE.Group) => void): string[] {
  const k = kosuModeli(t), out = new Set<string>();
  boz?.(k);
  const [k0, k1, b0, b1] = ["kol0", "kol1", "bacak0", "bacak1"].map((ad) => k.getObjectByName(ad)!);
  b0.rotation.x = bacak * ETEK_SALINIM; b1.rotation.x = -bacak * ETEK_SALINIM;
  k0.rotation.x = -kol; k1.rotation.x = kol;
  const tenRengi = new THREE.Color("#fcd9b8").getHex();
  const U = ucgenler(k, (o) => (o.parent === k0 || o.parent === k1 ? (o === o.parent!.children[1] ? "el" : "yen") : o.parent === b0 || o.parent === b1 ? (o === o.parent!.children[0] ? "bacak" : "ayakkabı") : "gövde"));
  const boya = (f: (u: Ucgen) => boolean) => U.map((u) => ({ ...u, renk: f(u) ? TEN : 0 }));
  for (const { p } of gorunenTen(boya((u) => u.renk === tenRengi && u.parca !== "el"), YONLER, 2)) {
    // Yüz: örtü küresinin önündeki açıklık (−Z çevresinde ±0.8 rad; yandan bakınca kenarın az içi), alından çeneye.
    if (!(Math.abs(Math.atan2(p.x, -p.z)) < 1.1 && p.y > 1.45 && p.y < 1.92)) out.add("yüzün dışında ten");
  }
  // Bacak: yandan ve üstten bakınca eteğin ucundan yukarıda görünmez (alttan içi görünür, rengi giysinin).
  const uc = t.tunik && !t.uzunTunik ? 0.37 : 0.13;
  if (gorunenTen(boya((u) => u.parca === "bacak"), YONLER.filter((d) => d.y >= 0)).some(({ p }) => p.y > uc)) out.add("bacak eteğin dışında");
  // Boyun ve omuz: çevreden bakınca ilk görünen örtüdür.
  const ray = new THREE.Ray(), x = new THREE.Vector3(), ortu = t.basortu!;
  for (const y of [1.3, 1.45, 1.55]) for (let i = 0; i < 16; i++) {
    const a = ((i + 0.3) / 16) * Math.PI * 2, d = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    ray.set(d.clone().multiplyScalar(3).setY(y), d.clone().negate());
    let en = Infinity, renk = -1, parca = "";
    for (const u of U) if (ray.intersectTriangle(u.a, u.b, u.c, false, x)) { const m = x.distanceTo(ray.origin); if (m < en) { en = m; renk = u.renk; parca = u.parca; } }
    const canta = parca === "gövde" && y < 1.41 && d.z > 0.5;
    const cene = renk === tenRengi && y > 1.5 && d.z < -0.7;
    if (renk !== ortu && parca !== "yen" && !canta && !cene) out.add("boyun ya da omuz örtüsüz");
  }
  const boyu = (m: THREE.Object3D) => { const h = ((m as THREE.Mesh).geometry as THREE.BoxGeometry).parameters.height / 2; return [m.position.y - h, m.position.y + h]; };
  for (const a of [k0, k1]) { const [yen, el] = a.children.map(boyu); if (yen[1] < 0 || yen[0] > el[1]) out.add("yen omuzdan ele sürmüyor"); }
  for (const b of [b0, b1]) { const [paca, ayak] = b.children.map(boyu); if (paca[0] > ayak[1]) out.add("paça ile ayakkabı arası açık"); }
  return [...out];
}

describe("🧕 örtünme: her duruşta, her yönden", () => {
  it("görünen ten yalnız yüz ve el (duran, koşan, zıplayan, takla atan)", () => {
    expect(KIZLAR.filter(([, t]) => t.tunik).length, "tunikli takımlar taranmıyor").toBe(6);
    const hatalar = KIZLAR.flatMap(([ad, t]) => Object.entries(DURUSLAR).flatMap(([d, f]) => ihlaller(t, f).map((x) => `${ad} · ${d}: ${x}`)));
    expect(hatalar.slice(0, 12)).toEqual([]);
  }, 240_000);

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
  }, 120_000);

  it("Küp Macerası'nın duruşları: görünen ten yalnız yüz ve el; paketteki dolap Elif'in bütün kıyafetlerini tanır", () => {
    // Biçim üçtür (uzun tunik, şalvarlı tunik, etek), çantalı ve çantasız; renk örtünmeyi değiştirmez.
    const hatalar = KIZLAR.filter(([ad]) => /^elif-(uzun-tunik|tunik-lila|etek-lila) /.test(ad)).flatMap(([ad, t]) =>
      Object.entries(MACERA_POZ).flatMap(([d, h]) => ihlaller(t, maceraDurusu(h)).map((x) => `${ad} · ${d}: ${x}`)));
    expect(hatalar.slice(0, 12)).toEqual([]);
    // Paket ayrı depoda dolabın KOPYASIYLA derlenir: yeni kıyafet orada yoksa Elif varsayılan elbiseye döner.
    const dir = join(__dirname, "../../public/games/macera/assets");
    const paket = readdirSync(dir).filter((f) => f.endsWith(".js")).map((f) => readFileSync(join(dir, f), "utf8")).join("\n");
    for (const p of karakterParcalari("kiz").filter((x) => x.tur === "kiyafet" || x.tur === "basortu")) expect(paket.includes(p.id), `${p.id} pakette yok`).toBe(true);
    expect(paket).toMatch(/\.tunik&&!\w+\.uzunTunik\?\w+\.salvarGeo:/);
  }, 240_000);

  it("Harf Çiftliği: dolaptaki her kıyafette (yürürken, koşarken, otururken, atta) görünen ten yalnız yüz ve el; örtü ve kıyafet renkleri dolaptan", () => {
    const hatalar: string[] = [];
    for (const [ad, t] of KIZLAR.filter(([x]) => x.endsWith("sirt-yok"))) for (const b of [0, 0.4, -0.4, 0.8, -0.8, -1.2, -1.45]) {
      hatalar.push(...ciftlikIhlalleri(t, b).map((x) => `${ad} · bacak ${b}: ${x}`));
    }
    expect(hatalar.slice(0, 12)).toEqual([]);
    const m = ciftlikElifi({ ...tunikli, basortu: 0x9ad4bb }, new THREE.MeshLambertMaterial());
    const renkler = new Set<number>();
    m.govde.traverse((o) => { if (o instanceof THREE.Mesh && !Array.isArray(o.material)) renkler.add((o.material as THREE.MeshLambertMaterial).color.getHex()); });
    for (const r of [tunikli.ust, tunikli.alt, 0x9ad4bb]) expect(renkler.has(r), r.toString(16)).toBe(true);
    // Koşunun en geniş adımında (0.8 rad × çarpan) şalvarın önü tuniğin ucundan içeride kalır.
    const aci = 0.8 * m.bacakSalinim!;
    expect(0.2 * Math.tan(aci) + 0.12 / Math.cos(aci)).toBeLessThan(0.22);
    // Otururken (masada, atta) kucak eteği iki bacağın arasını kapatır; ayaktayken gizli.
    for (const id of ["elif-uzun-tunik", "elif-tunik-lila", "elif-etek-lila"]) {
      const e = ciftlikElifi(gorunusTanimi({ kiyafet: id }, "kiz"), new THREE.MeshLambertMaterial());
      expect(e.kucak!.visible, id).toBe(false);
      for (const aci of [-1.2, -1.45]) {
        for (const b of e.bacaklar) b.rotation.x = aci;
        kucakAyarla(e, true);
        expect(e.kucak!.visible).toBe(true);
        const k = new THREE.Box3().setFromObject(e.kucak!), B = new THREE.Box3();
        for (const b of e.bacaklar) B.union(new THREE.Box3().setFromObject(b.children[0]));
        expect(k.min.x < B.min.x && k.max.x > B.max.x && k.max.y >= B.max.y, `${id} ${aci}`).toBe(true);
      }
    }
    // Koşarken bacak eteğin içinde: her kıyafette, en geniş adıma kadar.
    for (const [ad, t] of KIZLAR.filter(([x]) => x.startsWith("elif-") && x.endsWith("sirt-yok"))) for (const adim of [0, 0.4, 0.8, -0.8]) {
      expect(ciftlikBacakTasmasi(t, adim), `${ad} · adım ${adim}`).toBe(0);
    }
    // Bozunca düşer: yarım etek, kısa yen.
    const uzun = gorunusTanimi({ kiyafet: "elif-uzun-tunik" }, "kiz"), etekli = gorunusTanimi({ kiyafet: "elif-etek-lila" }, "kiz");
    const yarimEtek = (x: ReturnType<typeof ciftlikElifi>) => {
      for (const c of x.govde.children) if (c instanceof THREE.Mesh && c.position.y < 0.3) { c.scale.y = 0.5; c.position.y += (c.geometry as THREE.BoxGeometry).parameters.height / 4; }
    };
    for (const t of [uzun, etekli]) for (const adim of [0, 0.8]) expect(ciftlikBacakTasmasi(t, adim, yarimEtek), `yarım etek · ${adim}`).toBeGreaterThan(0);
    expect(ciftlikIhlalleri(uzun, 0, (x) => { x.kolSol!.children[0].scale.y = 0.2 / 0.36; (x.kolSol!.children[0] as THREE.Mesh).geometry = new THREE.BoxGeometry(0.13, 0.2, 0.15); }).join()).toContain("yen omuzdan ele sürmüyor");
    // Bozunca düşer: örtüsüz baş, kısa paça.
    expect(ciftlikIhlalleri(tunikli, 0, (x) => { for (const c of x.kafa!.children.slice(1)) c.visible = false; }).join()).toContain("ten görünüyor");
    expect(ciftlikIhlalleri(tunikli, 0, (x) => { const b = x.bacaklar[0]; b.remove(b.children[1]); }).join()).toContain("paça ile ayakkabı arası açık");
  }, 120_000);

  it("ElifBa Koşusu: dolaptaki her kıyafette çizilen gövde örtülü (duran, koşan, zıplayan); renkler dolaptan", () => {
    const kiyafetler = KIZLAR.filter(([ad]) => ad.startsWith("elif-") && ad.endsWith("sirt-yok"));
    expect(kiyafetler.length).toBeGreaterThan(8);
    for (const [ad, t0] of kiyafetler) {
      const t = { ...t0, basortu: 0x9ad4bb };
      for (const [d, h] of Object.entries(KOSU_DURUS)) expect(kosuIhlalleri(t, h), `${ad} · ${d}`).toEqual([]);
      const renkler = new Set<number>();
      kosuModeli(t).traverse((o) => { if (o instanceof THREE.Mesh) renkler.add((o.material as THREE.MeshLambertMaterial).color.getHex()); });
      for (const r of [t.ust, t.alt, t.basortu]) expect(renkler.has(r), `${ad} ${r.toString(16)}`).toBe(true);
    }
    // Bozunca düşer.
    const t = gorunusTanimi({ kiyafet: "elif-uzun-tunik" }, "kiz"), d = KOSU_DURUS["koşan +"];
    const silindir = (k: THREE.Group, boy: number, yeni: number) => {
      const m = k.children.find((o) => o instanceof THREE.Mesh && o.geometry instanceof THREE.CylinderGeometry && o.geometry.parameters.height === boy) as THREE.Mesh;
      const p = (m.geometry as THREE.CylinderGeometry).parameters;
      m.geometry = new THREE.CylinderGeometry(p.radiusTop, p.radiusBottom, yeni, p.radialSegments, 1, true);
    };
    expect(kosuIhlalleri(t, d, (k) => silindir(k, 0.42, 0.05)).join()).toContain("boyun ya da omuz örtüsüz");
    expect(kosuIhlalleri(t, d, (k) => silindir(k, 0.74, 0.37)).join()).toContain("bacak eteğin dışında");
    expect(kosuIhlalleri(t, d, (k) => { k.children.splice(k.children.findIndex((o) => ((o as THREE.Mesh).geometry as THREE.SphereGeometry)?.parameters?.radius === 0.29), 1); }).join()).toContain("yüzün dışında ten");
    expect(kosuIhlalleri(t, d, (k) => { (k.getObjectByName("kol0")!.children[0] as THREE.Mesh).geometry = new THREE.BoxGeometry(0.15, 0.2, 0.15); }).join()).toContain("yen omuzdan");
  }, 240_000);

  it("uzun tunik ve uzun etek: koşarken, zıplarken bacak eteğin içinde (takla HARİÇ: gövde dönerken bacak dönmez, orada yalnız ten ölçülür); otururken kucaktan bileğe tek parça örtülü", () => {
    for (const id of ["elif-uzun-tunik", "elif-etek-lila"]) {
      const t = gorunusTanimi({ kiyafet: id }, "kiz");
      const duruslar = { ...Object.fromEntries(Object.entries(DURUSLAR).filter(([d]) => !d.startsWith("takla"))), ...Object.fromEntries(Object.entries(MACERA_POZ).map(([d, h]) => [d, maceraDurusu(h)])) };
      for (const [d, f] of Object.entries(duruslar)) {
        const k = partiKarakterKur(t, { ortak, birak });
        k.golge.visible = false;
        k.ayakDeriMat.color.setHex(TEN);            // bacak ayrı renk: görünen her noktası bulunur
        f(k);
        const U = ucgenler(k.group, (o) => (o.parent === k.body ? "govde" : "uzuv"));
        // Eteğin ucu (gövdenin yerelinde 0.16): bacak yalnız bunun altından görünebilir.
        const ust = gorunenTen(U).map(({ p }) => (k.body.worldToLocal(p.clone()).y + KARAKTER_GOVDE_Y) / O).filter((y) => y > 0.17);
        expect(ust, `${id} · ${d}`).toEqual([]);
      }
      // Oturan: bacak renginden görünen her nokta bileğin son payında (kucak eteğinin ucu ile ayakkabı arası).
      const { geo } = surucuGeometrisi({ ...t, alt: TEN, ust: 0x00ff00 });
      const U = ucgenler(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })), () => "surucu");
      if (t.tunik) {
        const z = U.filter((u) => u.renk === TEN).flatMap((u) => [u.a.z, u.b.z, u.c.z]);
        for (const { p } of gorunenTen(U)) expect(p.z, id).toBeGreaterThan(Math.max(...z) - 0.05);
      }
      geo.dispose();
    }
  }, 240_000);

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
