// 3B SAHNE SÜSLERİ — düşen parçacıklar (kar · yaprak · konfeti) ve yıldız alanı.
//
// Kelime Yarışı'nın pist temaları ile Kelime Partisi'nin bölüm temaları aynı
// süsleri kullanıyor; ikisi ayrı yazılsaydı biri düzeltilip öteki geride
// kalırdı (kar tanesi boyu bir kez böyle düzeltildi).
//
// ⚠️ PARÇACIKLAR DÜNYADA DURUR, kamerayla birlikte kaymaz: kameraya
// yapıştırılan kar, araç ne kadar hızlı giderse gitsin ekranda aynı yerde
// durur ve hız hissini SİLER. Kutunun dışına çıkan tane kameranın öbür
// yanına sarılır — sonsuz ama sabit bir kar bulutu.
// ⚠️ TEK ÇİZİM ÇAĞRISI (`THREE.Points`), konum dizisi yerinde güncellenir
// (her karede yeni dizi yok).
import * as THREE from "three";

export type ParcacikTuru = "kar" | "yaprak" | "konfeti";

/** Deterministik "rastgele" (aynı sahne her açılışta aynı). */
export const karma = (a: number, b: number) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

type Birak = <T extends { dispose(): void }>(x: T) => T;

const PALET: Record<ParcacikTuru, number[]> = {
  kar: [0xffffff],
  yaprak: [0xea580c, 0xdc2626, 0xf59e0b, 0xca8a04],
  konfeti: [0xef4444, 0xf59e0b, 0xfacc15, 0x22c55e, 0x3b82f6, 0xa855f7, 0xec4899],
};

/**
 * Kameranın çevresinde düşen parçacıklar. Dönen işlev her karede çağrılır.
 * @param olcek kutunun boyutu (Yarış'ta kamera yüksekte ve hızlı → büyük kutu)
 */
export function dusenParcacik(o: {
  scene: THREE.Scene;
  birak: Birak;
  tur: ParcacikTuru;
  adet?: number;
  olcek?: number;
}): (dt: number, kamera: THREE.Camera) => void {
  const { scene, birak, tur } = o;
  const n = o.adet ?? (tur === "kar" ? 360 : 140);
  const k = o.olcek ?? 1;
  const YX = 46 * k, YY = 26 * k, YZ = 46 * k;   // kutunun yarı boyutları
  /** Kameraya bundan yakın tane gösterilmez (kare uzaklık). */
  const YAKIN2 = (5 * k) * (5 * k);
  const konum = new Float32Array(n * 3);
  const hiz = new Float32Array(n);
  const faz = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    konum[i * 3] = (karma(i, 4) * 2 - 1) * YX;
    konum[i * 3 + 1] = karma(i, 5) * YY * 2;
    konum[i * 3 + 2] = (karma(i, 6) * 2 - 1) * YZ;
    hiz[i] = (tur === "kar" ? 3 : 2) + karma(i, 7) * (tur === "kar" ? 3 : 2);
    faz[i] = karma(i, 8) * Math.PI * 2;
  }
  const g = birak(new THREE.BufferGeometry());
  const attr = new THREE.BufferAttribute(konum, 3);
  attr.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute("position", attr);
  const renkli = tur !== "kar";
  if (renkli) {
    const renkler = new Float32Array(n * 3);
    const pal = PALET[tur];
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      c.setHex(pal[Math.floor(karma(i, 9) * pal.length) % pal.length]);
      renkler[i * 3] = c.r; renkler[i * 3 + 1] = c.g; renkler[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(renkler, 3));
  }
  // Nokta dokusu: kar yumuşak yuvarlak, yaprak elips, konfeti köşeli şerit.
  const cv = document.createElement("canvas");
  cv.width = 32; cv.height = 32;
  const cg = cv.getContext("2d")!;
  cg.fillStyle = "#ffffff";
  if (tur === "kar") {
    const gr = cg.createRadialGradient(16, 16, 2, 16, 16, 15);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    cg.fillStyle = gr;
    cg.fillRect(0, 0, 32, 32);
  } else if (tur === "yaprak") {
    cg.beginPath();
    cg.ellipse(16, 16, 13, 7, Math.PI / 4, 0, Math.PI * 2);
    cg.fill();
  } else {
    cg.fillRect(9, 4, 14, 24);
  }
  const doku = birak(new THREE.CanvasTexture(cv));
  const noktalar = new THREE.Points(g, birak(new THREE.PointsMaterial({
    // ⚠️ Boy küçük: `sizeAttenuation` yüzünden kameranın dibinden geçen
    // tane ekranda iri, bulanık bir leke oluyordu (kar 0.9'da görüldü).
    size: (tur === "kar" ? 0.5 : tur === "yaprak" ? 0.8 : 0.55) * Math.sqrt(k),
    map: doku, transparent: true, depthWrite: false, opacity: tur === "kar" ? 0.9 : 1,
    vertexColors: renkli, color: 0xffffff, sizeAttenuation: true,
  })));
  noktalar.frustumCulled = false;
  scene.add(noktalar);

  let t = 0;
  const cp = new THREE.Vector3();
  const salinim = tur === "kar" ? 0.6 : tur === "yaprak" ? 1.4 : 1.8;
  return (dt, kamera) => {
    t += dt;
    kamera.getWorldPosition(cp);
    for (let i = 0; i < n; i++) {
      const j = i * 3;
      konum[j + 1] -= hiz[i] * dt;
      konum[j] += Math.sin(t * 1.3 + faz[i]) * salinim * dt;
      const dx = konum[j] - cp.x, dz = konum[j + 2] - cp.z;
      if (dx > YX) konum[j] -= 2 * YX; else if (dx < -YX) konum[j] += 2 * YX;
      if (dz > YZ) konum[j + 2] -= 2 * YZ; else if (dz < -YZ) konum[j + 2] += 2 * YZ;
      const dy = konum[j + 1] - cp.y;
      if (dy < -8 * k) konum[j + 1] += YY * 2; else if (dy > YY * 2) konum[j + 1] -= YY * 2;
      // ⚠️ KAMERANIN DİBİNE GİREN TANE yukarı taşınır: `sizeAttenuation`
      // yüzünden 1-2 birimdeki bir konfeti ekranda iri bir kutu, kar tanesi
      // bulanık bir leke oluyordu (Final bölümünde görüldü).
      const ex = konum[j] - cp.x, ey = konum[j + 1] - cp.y, ez = konum[j + 2] - cp.z;
      if (ex * ex + ey * ey + ez * ez < YAKIN2) konum[j + 1] += YY;
    }
    attr.needsUpdate = true;
  };
}

/**
 * Gece gökyüzü: üst yarım kürede sabit yıldızlar. Sise girmez, ekran
 * boyutunda (uzaklığa göre küçülmez) çizilir.
 */
export function yildizAlani(o: {
  scene: THREE.Scene;
  birak: Birak;
  merkez: THREE.Vector3;
  yaricap: number;
  adet?: number;
}): THREE.Points {
  const n = o.adet ?? 520;
  const konum = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = karma(i, 1), v = karma(i, 2);
    const teta = u * Math.PI * 2;
    const fi = Math.acos(1 - v * 0.92);   // tepeden ~ufkun biraz üstüne
    konum[i * 3] = o.merkez.x + Math.sin(fi) * Math.cos(teta) * o.yaricap;
    konum[i * 3 + 1] = Math.cos(fi) * o.yaricap * 0.9 + o.yaricap * 0.04;
    konum[i * 3 + 2] = o.merkez.z + Math.sin(fi) * Math.sin(teta) * o.yaricap;
  }
  const g = o.birak(new THREE.BufferGeometry());
  g.setAttribute("position", new THREE.BufferAttribute(konum, 3));
  const p = new THREE.Points(g, o.birak(new THREE.PointsMaterial({
    color: 0xffffff, size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0.9, fog: false, depthWrite: false,
  })));
  p.frustumCulled = false;
  o.scene.add(p);
  return p;
}
