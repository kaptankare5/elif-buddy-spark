// 🌳 Harf Bahçem — 3B blok sahne (düz three.js; R3F değil).
//
// Kullanıcı (4 Aralık 2026): "Harf bahçemi Minecraft gibi 3B yapsan olmaz mı; çiçekler, ağaçlar 3B gözüksün,
// istersek içinde gezebilelim." Bahçe bir blok adacık: her usta harf bir küp çiçek, biten konu bir ağaç.
//
// ⚠️ SAHNE YALNIZ GÖSTERİR: neyin çiçek/ağaç olacağını `Bahce.tsx`teki `buildGarden` SRS'ten türetir; burası
// hiçbir yere yazmaz. Aynı öğe her açılışta aynı yerde çıkar (konum öğe kimliğinin karmasından gelir).
// ⚠️ BÜTÜN KÜPLER TEK InstancedMesh: 667 çiçek × ~7 küp tek tek Mesh olsaydı binlerce çizim çağrısı ederdi.
// ⚠️ KAMERA YATMAZ ve gezerken yönü SABİTTİR (Koşusu'ndaki "kamera oynaması gözü yoruyor" kuralı): çocuk
// yürür, kamera yalnız arkasından kayar. Bakış yönünü çocuk kendi çevirir (genel bakışta sürükleyerek).
import * as THREE from "three";
import { createAdaptiveResolution, mobilKalite } from "./games/_perf";
import { hareketKatsayisi } from "@/lib/gameFeel";

export interface Bahce3BCicek { x: number; d: number; hue: number; kind: "flower" | "bud"; seed: number }
export interface Bahce3BAgac { x: number; hue: number; seed: number }
export interface Bahce3BVeri { flowers: Bahce3BCicek[]; trees: Bahce3BAgac[]; mastered: number }
export type Bahce3BEvre = "morning" | "noon" | "evening" | "night";

/** Adacığın yarı kenarı (blok). Çit bunun hemen içinde durur. */
export const ADA = 13;
/** Çiçek ızgarası: hücre aralığı ve bir kenardaki hücre sayısı (900 hücre ≥ 667 öğe). */
export const HUCRE = 0.75, HUCRE_N = 30;
// Yürüme alanı ağaç halkasının İÇİNDE biter: çocuk ağacın içine girmez, kamera yaprağa gömülmez.
const YURUME = 5.2, SINIR = ADA - 4;

const GOK: Record<Bahce3BEvre, { gok: number; isik: number; ortam: number }> = {
  morning: { gok: 0xa9d9f5, isik: 1.05, ortam: 0.95 },
  noon: { gok: 0x7cc4f2, isik: 1.15, ortam: 1.0 },
  evening: { gok: 0xf2b27a, isik: 0.9, ortam: 0.85 },
  night: { gok: 0x26365e, isik: 0.45, ortam: 0.6 },
};

const kar = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

/** Çiçeğin hücresi: karmadan seçilir, doluysa sıradaki boş hücreye kayar (ortadaki 4×4 Mim'e ayrılır). */
export function cicekHucreleri(tohumlar: number[]): Array<{ x: number; z: number }> {
  const dolu = new Uint8Array(HUCRE_N * HUCRE_N);
  const orta = HUCRE_N / 2;
  for (let z = orta - 2; z < orta + 2; z++) for (let x = orta - 2; x < orta + 2; x++) dolu[z * HUCRE_N + x] = 1;
  return tohumlar.map((t) => {
    let i = Math.floor(kar(t * 913.7 + 1.3) * dolu.length) % dolu.length;
    for (let k = 0; k < dolu.length && dolu[i]; k++) i = (i + 7919) % dolu.length;
    dolu[i] = 1;
    const hx = i % HUCRE_N, hz = Math.floor(i / HUCRE_N);
    return { x: (hx - orta + 0.5) * HUCRE, z: (hz - orta + 0.5) * HUCRE };
  });
}

interface Kup { x: number; y: number; z: number; sx: number; sy: number; sz: number; renk: number; cicek?: number }

export interface Bahce3B {
  veri(v: Bahce3BVeri, yeniAcan: number): void;
  gez(acik: boolean): void;
  /** Sürükleme (dokunuşun başladığı yerden piksel farkı): gezerken yön çubuğu, genel bakışta kamerayı çevirir. */
  /** `tus`: klavye yönü; x sağ (+1), z ileri (+1). */
  surukle(dx: number, dy: number, bitti?: boolean): void;
  tus(x: number, z: number): void;
  kapat(): void;
}

export function bahce3BKur(canvas: HTMLCanvasElement, kutu: HTMLElement, evre: Bahce3BEvre): Bahce3B {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: mobilKalite().antialias, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const boyut = () => ({ w: kutu.clientWidth || 300, h: kutu.clientHeight || 300 });
  const uyarla = createAdaptiveResolution(renderer, boyut, { olcerek: true });
  const g = GOK[evre];
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(g.gok);
  const kamera = new THREE.PerspectiveCamera(46, 1, 0.5, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6b8f5a, g.ortam));
  const gunes = new THREE.DirectionalLight(evre === "evening" ? 0xffd2a0 : 0xffffff, g.isik);
  gunes.position.set(8, 16, 6);
  scene.add(gunes);

  const kutuGeo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const atilacak: Array<{ dispose(): void }> = [kutuGeo, mat];
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), c0 = new THREE.Color();
  const yigin = (kupler: Kup[]) => {
    const im = new THREE.InstancedMesh(kutuGeo, mat, Math.max(1, kupler.length));
    im.count = kupler.length;
    kupler.forEach((k, i) => {
      im.setMatrixAt(i, m4.compose(v1.set(k.x, k.y, k.z), q0, v2.set(k.sx, k.sy, k.sz)));
      im.setColorAt(i, c0.setHex(k.renk));
    });
    im.frustumCulled = false;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    return im;
  };
  const hsl = (h: number, s: number, l: number) => c0.setHSL(h / 360, s, l).getHex();

  // ---- Sabit dünya: adacık, çit, taşlar, bulutlar ----
  const zemin: Kup[] = [];
  zemin.push({ x: 0, y: -1.6, z: 0, sx: ADA * 2, sy: 2.4, sz: ADA * 2, renk: 0x8a5a3a });
  zemin.push({ x: 0, y: -3.3, z: 0, sx: ADA * 2 - 3, sy: 1.2, sz: ADA * 2 - 3, renk: 0x6f4a31 });
  for (let z = -ADA; z < ADA; z++) for (let x = -ADA; x < ADA; x++) {
    const acik = (x + z) & 1, oyna = kar(x * 31 + z * 17) * 0.05;
    zemin.push({ x: x + 0.5, y: -0.2, z: z + 0.5, sx: 1, sy: 0.4, sz: 1, renk: hsl(118, 0.46, (acik ? 0.5 : 0.46) + oyna) });
  }
  for (let i = -ADA; i <= ADA; i += 2) for (const [a, b] of [[i, -ADA + 0.3], [i, ADA - 0.3], [-ADA + 0.3, i], [ADA - 0.3, i]]) {
    zemin.push({ x: a, y: 0.55, z: b, sx: 0.28, sy: 1.1, sz: 0.28, renk: 0xb98a5a });
  }
  for (const y of [0.45, 0.85]) {
    zemin.push({ x: 0, y, z: -ADA + 0.3, sx: ADA * 2 - 0.6, sy: 0.14, sz: 0.12, renk: 0xcfa474 }, { x: 0, y, z: ADA - 0.3, sx: ADA * 2 - 0.6, sy: 0.14, sz: 0.12, renk: 0xcfa474 });
    zemin.push({ x: -ADA + 0.3, y, z: 0, sx: 0.12, sy: 0.14, sz: ADA * 2 - 0.6, renk: 0xcfa474 }, { x: ADA - 0.3, y, z: 0, sx: 0.12, sy: 0.14, sz: ADA * 2 - 0.6, renk: 0xcfa474 });
  }
  for (let i = 0; i < 7; i++) {
    const a = kar(i * 3.1) * Math.PI * 2, r = ADA - 2.4 - kar(i * 5.7) * 1.2, s = 0.5 + kar(i * 9.3) * 0.5;
    zemin.push({ x: Math.cos(a) * r, y: s * 0.3, z: Math.sin(a) * r, sx: s, sy: s * 0.6, sz: s * 0.8, renk: 0x9aa3a8 });
  }
  scene.add(yigin(zemin));

  const bulutlar: THREE.Object3D[] = [];
  for (let i = 0; i < 5; i++) {
    const k: Kup[] = [];
    const n = 3 + Math.floor(kar(i * 4.4) * 3);
    for (let j = 0; j < n; j++) k.push({ x: j * 1.5 - n * 0.75, y: kar(i * 7 + j) * 0.5, z: kar(i * 3 + j * 2) * 1.2, sx: 2.2, sy: 1 + kar(i + j * 5) * 0.6, sz: 2, renk: evre === "night" ? 0x8b97b5 : 0xffffff });
    const b = yigin(k);
    b.position.set(-30 + i * 14, 15 + kar(i * 2.2) * 5, -22 - kar(i * 8.1) * 12);
    scene.add(b); bulutlar.push(b);
  }
  const gunesKup = new THREE.Mesh(kutuGeo, new THREE.MeshBasicMaterial({ color: evre === "night" ? 0xfdf3c7 : 0xffe066 }));
  atilacak.push(gunesKup.material as THREE.Material);
  gunesKup.scale.setScalar(4.5); gunesKup.position.set(22, 24, -34);
  scene.add(gunesKup);

  // ---- Mim (ana sayfadaki çocuk; aynı palet: zümrüt yelek, altın şeritli takke) ----
  const mim = new THREE.Group();
  const parca = (renk: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, ana: THREE.Object3D = mim) => {
    const mm = new THREE.MeshLambertMaterial({ color: renk }); atilacak.push(mm);
    const o = new THREE.Mesh(kutuGeo, mm); o.scale.set(sx, sy, sz); o.position.set(x, y, z); ana.add(o); return o;
  };
  const uzuv = (x: number, y: number) => { const p = new THREE.Group(); p.position.set(x, y, 0); mim.add(p); return p; };
  const bacakL = uzuv(-0.2, 0.75), bacakR = uzuv(0.2, 0.75), kolL = uzuv(-0.52, 1.5), kolR = uzuv(0.52, 1.5);
  for (const b of [bacakL, bacakR]) { parca(0x3f5b70, 0.32, 0.75, 0.34, 0, -0.375, 0, b); }
  for (const k of [kolL, kolR]) { parca(0xfdf6e8, 0.24, 0.5, 0.28, 0, -0.25, 0, k); parca(0xfcd9b8, 0.22, 0.2, 0.26, 0, -0.6, 0, k); }
  parca(0x1f7a58, 0.78, 0.82, 0.46, 0, 1.16, 0);
  parca(0xfdf6e8, 0.2, 0.6, 0.48, 0, 1.22, 0);
  parca(0xfcd9b8, 0.78, 0.72, 0.72, 0, 1.94, 0);
  parca(0x5a4632, 0.82, 0.2, 0.76, 0, 2.2, -0.02);
  parca(0x1f7a58, 0.66, 0.26, 0.66, 0, 2.42, 0);
  parca(0xe8b73c, 0.68, 0.08, 0.68, 0, 2.33, 0);
  parca(0x2d1b14, 0.1, 0.14, 0.04, -0.17, 1.98, 0.37); parca(0x2d1b14, 0.1, 0.14, 0.04, 0.17, 1.98, 0.37);
  parca(0xa4552f, 0.2, 0.05, 0.04, 0, 1.76, 0.37);
  const golgeMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }); atilacak.push(golgeMat);
  const golgeGeo = new THREE.CircleGeometry(0.6, 20); atilacak.push(golgeGeo);
  const golge = new THREE.Mesh(golgeGeo, golgeMat); golge.rotation.x = -Math.PI / 2; golge.position.y = 0.02;
  mim.scale.setScalar(1.2);
  scene.add(mim, golge);

  // ---- Değişen içerik: çiçekler, filizler, ağaçlar, kelebekler ----
  let bitki: THREE.InstancedMesh | null = null, bitkiKup: Kup[] = [];
  let acan = new Map<number, number>(); // çiçek sırası → açılmaya başlama anı
  let kelebek: Array<{ o: THREE.Group; kanat: THREE.Object3D[]; i: number }> = [];
  const kelebekMat: THREE.Material[] = [];
  const veri = (v: Bahce3BVeri, yeniAcan: number) => {
    if (bitki) { scene.remove(bitki); bitki.dispose(); }
    for (const k of kelebek) scene.remove(k.o);
    kelebekMat.splice(0).forEach((m) => m.dispose());
    const kup: Kup[] = [];
    const yer = cicekHucreleri(v.flowers.map((f) => f.seed));
    acan = new Map();
    const ilkYeni = v.flowers.filter((f) => f.kind === "flower").length - yeniAcan;
    let cicekNo = 0;
    v.flowers.forEach((f, n) => {
      const { x, z } = yer[n];
      const boy = 0.8 + kar(f.seed * 71) * 0.7;
      const yaprak = hsl(128, 0.5, 0.36);
      kup.push({ x, y: boy / 2, z, sx: 0.14, sy: boy, sz: 0.14, renk: yaprak, cicek: n });
      kup.push({ x: x + 0.17, y: boy * 0.4, z, sx: 0.32, sy: 0.1, sz: 0.18, renk: yaprak, cicek: n });
      if (f.kind === "bud") { kup.push({ x, y: boy + 0.12, z, sx: 0.26, sy: 0.32, sz: 0.26, renk: hsl(f.hue, 0.55, 0.72), cicek: n }); return; }
      const p = 0.3, ac = hsl(f.hue, 0.8, 0.62), koyu = hsl(f.hue, 0.78, 0.52);
      if (kar(f.seed * 13) < 0.3) { // lale: üst üste iki küp
        kup.push({ x, y: boy + 0.18, z, sx: 0.44, sy: 0.38, sz: 0.44, renk: koyu, cicek: n }, { x, y: boy + 0.5, z, sx: 0.32, sy: 0.3, sz: 0.32, renk: ac, cicek: n });
      } else { // papatya: ortada göbek, dört yanda taç yaprağı
        kup.push({ x, y: boy + 0.15, z, sx: p, sy: p, sz: p, renk: 0xffd84a, cicek: n });
        for (const [dx, dz] of [[p, 0], [-p, 0], [0, p], [0, -p]]) kup.push({ x: x + dx, y: boy + 0.15, z: z + dz, sx: p, sy: p * 0.8, sz: p, renk: (dx + dz > 0) ? ac : koyu, cicek: n });
      }
      if (yeniAcan > 0 && cicekNo >= ilkYeni) acan.set(n, zaman + 0.6 + (cicekNo - ilkYeni) * Math.min(0.25, 3 / yeniAcan)); // hepsi en geç ~3 sn'de açmış olur
      cicekNo++;
    });
    // Ağaçlar: biten konular, çitin iç çevresinde; yaprakların arasında konu renginde çiçek.
    v.trees.forEach((t, i) => {
      const a = (i / Math.max(6, v.trees.length)) * Math.PI * 2 + 0.5, r = ADA - 2.2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r, boy = 2.6 + kar(t.seed * 9) * 0.8;
      kup.push({ x, y: boy / 2, z, sx: 0.6, sy: boy, sz: 0.6, renk: 0x7a5236 });
      for (let dy = 0; dy < 3; dy++) {
        const w = dy === 2 ? 1 : 2;
        for (let dx = -w; dx <= w; dx++) for (let dz = -w; dz <= w; dz++) {
          if (dy < 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2 && kar(t.seed * 3 + dx * 5 + dz * 11 + dy) < 0.6) continue;
          const cicekli = kar(t.seed * 17 + dx * 3.3 + dz * 7.7 + dy * 1.9) < 0.22;
          kup.push({ x: x + dx * 0.8, y: boy + dy * 0.8 + 0.2, z: z + dz * 0.8, sx: 0.8, sy: 0.8, sz: 0.8, renk: cicekli ? hsl(t.hue, 0.8, 0.68) : hsl(126, 0.48, 0.34 + kar(dx + dz * 3 + dy * 7 + t.seed) * 0.08) });
        }
      }
    });
    // İlerlemeden bağımsız dekor: çim öbekleri (boş bahçe de canlı dursun).
    for (let i = 0; i < 70; i++) {
      const x = (kar(i * 5.3) - 0.5) * (ADA * 2 - 3), z = (kar(i * 9.1) - 0.5) * (ADA * 2 - 3);
      if (Math.abs(x) < 1.6 && Math.abs(z) < 1.6) continue;
      kup.push({ x, y: 0.12, z, sx: 0.08, sy: 0.24 + kar(i) * 0.2, sz: 0.08, renk: hsl(122, 0.5, 0.4) });
    }
    bitkiKup = kup;
    bitki = yigin(kup);
    scene.add(bitki);
    // Kelebekler ustalıkla artar (en çok 8).
    kelebek = [];
    const nK = Math.min(8, Math.floor(v.mastered / 6));
    for (let i = 0; i < nK; i++) {
      const o = new THREE.Group();
      const km = new THREE.MeshLambertMaterial({ color: hsl([340, 28, 200, 275, 45][i % 5], 0.85, 0.65) }); kelebekMat.push(km);
      const kanat = [-1, 1].map((s) => { const p = new THREE.Group(); const w = new THREE.Mesh(kutuGeo, km); w.scale.set(0.3, 0.04, 0.3); w.position.x = s * 0.17; p.add(w); o.add(p); return p; });
      scene.add(o); kelebek.push({ o, kanat, i });
    }
  };

  // ---- Kamera ve gezme ----
  let gezAcik = false, aci = 0.6, zaman = 0, yuruT = 0, sonDx = 0;
  const yon = { x: 0, z: 0 }, tusYon = { x: 0, z: 0 };
  const kon = new THREE.Vector3(0, 0, 0); let bak = 0.6 + Math.PI; // başta kameraya dönük
  const kamKon = new THREE.Vector3(), kamBak = new THREE.Vector3();
  const hK = hareketKatsayisi();
  let ilk = true, raf = 0, son = performance.now();
  const kare = (simdi: number) => {
    raf = requestAnimationFrame(kare);
    const dtHam = (simdi - son) / 1000; son = simdi;
    if (document.hidden) return;
    const dt = Math.min(dtHam, 0.05);
    zaman += Math.min(dtHam, 0.25); uyarla.sample(dtHam); // yavaş cihazda da çiçekler gerçek sürede açsın
    const { w, h } = boyut();
    if (kamera.aspect !== w / h) { kamera.aspect = w / h; kamera.updateProjectionMatrix(); }

    // Gezme: yön kameraya göre (ekranda yukarı = ileri).
    const gx = yon.x + tusYon.x, gz = yon.z + tusYon.z, gl = Math.hypot(gx, gz);
    const yuruyor = gezAcik && gl > 0.12;
    if (yuruyor) {
      const k = Math.min(1, gl) / gl, s = Math.sin(aci), c = Math.cos(aci);
      const dx = (-gx * c + gz * s) * k, dz = (gx * s + gz * c) * k; // gx: ekranda sağ, gz: ileri
      kon.x = Math.max(-SINIR, Math.min(SINIR, kon.x + dx * YURUME * dt));
      kon.z = Math.max(-SINIR, Math.min(SINIR, kon.z + dz * YURUME * dt));
      const hedef = Math.atan2(dx, dz);
      let fark = hedef - bak; while (fark > Math.PI) fark -= Math.PI * 2; while (fark < -Math.PI) fark += Math.PI * 2;
      bak += fark * Math.min(1, dt * 12);
      yuruT += dt * 9;
    } else yuruT = 0;
    const sal = yuruyor ? Math.sin(yuruT) * 0.75 : 0;
    bacakL.rotation.x = sal; bacakR.rotation.x = -sal; kolL.rotation.x = -sal * 0.8; kolR.rotation.x = yuruyor ? sal * 0.8 : -2.4 + Math.sin(zaman * 5) * 0.25;
    mim.position.set(kon.x, yuruyor ? Math.abs(Math.sin(yuruT)) * 0.08 : Math.sin(zaman * 2) * 0.02, kon.z);
    mim.rotation.y = bak;
    golge.position.x = kon.x; golge.position.z = kon.z;

    // Genel bakışta kamera adacığın çevresinde ağır ağır döner; gezerken çocuğun arkasında sabit yönle durur.
    if (!gezAcik) aci += dt * 0.07 * hK;
    const s = Math.sin(aci), c = Math.cos(aci);
    // Gezerken kamera yüksekten bakar: ağaçlar çocuğu örtmesin.
    if (gezAcik) { v1.set(kon.x - s * 9, 9.5, kon.z - c * 9); v2.set(kon.x, 1.6, kon.z); }
    else { const dik = kamera.aspect < 1 ? 1.25 : 1; v1.set(-s * 30 * dik, 19 * dik, -c * 30 * dik); v2.set(0, 0.6, 0); }
    const y = ilk ? 1 : Math.min(1, dt * 5); ilk = false;
    kamKon.lerp(v1, y); kamBak.lerp(v2, y);
    kamera.position.copy(kamKon); kamera.lookAt(kamBak);

    for (const b of bulutlar) { b.position.x += dt * 0.5 * hK; if (b.position.x > 42) b.position.x = -42; }
    for (const k of kelebek) {
      const t = zaman * 0.5 + k.i * 2.1;
      k.o.position.set(Math.sin(t) * (5 + k.i), 1.5 + Math.sin(t * 2.3) * 0.5 + (k.i % 3) * 0.3, Math.cos(t * 0.8 + k.i) * (5 + k.i));
      k.o.rotation.y = t;
      const kn = Math.sin(zaman * 14 + k.i) * 0.9; k.kanat[0].rotation.z = kn; k.kanat[1].rotation.z = -kn;
    }
    // Yeni açan çiçekler yerden büyüyerek açılır.
    if (acan.size && bitki) {
      let bitti = true;
      bitkiKup.forEach((k, i) => {
        if (k.cicek === undefined) return;
        const t0 = acan.get(k.cicek); if (t0 === undefined) return;
        const o = Math.max(0, Math.min(1, (zaman - t0) * 1.4)); if (o < 1) bitti = false;
        const e = o * (2 - o);
        bitki!.setMatrixAt(i, m4.compose(v1.set(k.x, k.y * e, k.z), q0, v2.set(k.sx * e, k.sy * e, k.sz * e).addScalar(0.0001)));
      });
      bitki.instanceMatrix.needsUpdate = true;
      if (bitti) acan = new Map();
    }
    renderer.render(scene, kamera);
  };
  raf = requestAnimationFrame(kare);

  return {
    veri,
    gez(acik) { gezAcik = acik; yon.x = yon.z = 0; },
    surukle(dx, dy, bitti) {
      sonDx = bitti ? 0 : sonDx;
      if (gezAcik) { if (bitti) { yon.x = yon.z = 0; } else { yon.x = Math.max(-1, Math.min(1, dx / 46)); yon.z = Math.max(-1, Math.min(1, -dy / 46)); } }
      else if (bitti) sonDx = 0; else { aci -= (dx - sonDx) * 0.008; sonDx = dx; }
    },
    tus(x, z) { tusYon.x = x; tusYon.z = z; },
    kapat() {
      cancelAnimationFrame(raf);
      if (bitki) bitki.dispose();
      kelebekMat.forEach((m) => m.dispose());
      atilacak.forEach((a) => a.dispose());
      renderer.dispose();
    },
  };
}
