// ELİFBÂ PARTİSİ — YOL (karo yüzey, şerit çizgileri, blok kenar taşları) VE GÖK
//
// ⚠️ NEDEN: yol soluk pastel düz bantlardı ve ışık beyazı beyaz göstermeye
// yetmiyordu (kar dünyasında beyaz bant ekranda 192,195,198 ölçüldü). Yol
// kenarı blok dünya olunca yol onun yanında boş bir kâğıt şeridi gibi kaldı.
// Artık her dünyanın yolu DOYGUN kendi renginde, karo dokulu (blok döşeme),
// üstünde şerit çizgileri var; kenar duvarı iki renkli blok kenar taşı.
//
// ⚠️ HIZ HİSSİ KORUNUR: bantlar yine 20 birimde bir renk değiştirir; kenar
// taşları 5 birimde bir renk değiştirir (yanımızdan akan ritim).
//
// ⚠️ ÇİZİM ÇAĞRISI: yol 1 + çizgiler 1 + kenar taşları 1 (eskisi de 3'tü:
// yol + iki duvar). Karo deseni dokudur (örnek rengiyle çarpılır), ek üçgen yok.
//
// ⚠️ OYUNA DOKUNMAZ: yol genişliği, duvarın yeri ve boyu (0.9 × 1.6) aynıdır.
import * as THREE from "three";
import { karma } from "./_parcacik";

export interface PartiYolTema {
  /** Bant renkleri: her 20 birimde sıradaki. */
  bantlar: number[];
  /** Şerit ve kenar çizgisinin rengi (ışıksız: gece dünyasında parlar). */
  cizgi: number;
  /** Kenar taşlarının iki rengi (5 birimde bir dönüşümlü). */
  kenar: [number, number];
  /** Kenar taşlarının üstünde kar yığını blokları. */
  kar?: boolean;
  /** Kenar taşları kendi ışığıyla parlar (gece dünyaları). */
  isikli?: boolean;
  /** Karo deseninin belirginliği (0..1); kar yolunda düşük tutulur ki yol BEYAZ kalsın. */
  desen?: number;
}

type Birak = <T extends { dispose(): void }>(x: T) => T;

/** Karo dokusu: 2×2 karo (damalı hafif ton farkı), derz ve kabartma kenarı. Gri tonlu; renkle çarpılır. */
function karoDokusu(guc: number): THREE.CanvasTexture {
  const S = 128, K = S / 2;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const gri = (v: number) => { const n = Math.round(255 * (1 - (1 - v) * guc)); return `rgb(${n},${n},${n})`; };
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const x = i * K, y = j * K;
    g.fillStyle = gri((i + j) % 2 ? 0.88 : 0.97);
    g.fillRect(x, y, K, K);
    g.fillStyle = gri(1);                        // üst-sol kabartma ışığı
    g.fillRect(x + 3, y + 3, K - 6, 3); g.fillRect(x + 3, y + 3, 3, K - 6);
    g.fillStyle = gri(0.8);                      // alt-sağ kabartma gölgesi
    g.fillRect(x + 3, y + K - 6, K - 6, 3); g.fillRect(x + K - 6, y + 3, 3, K - 6);
    g.strokeStyle = gri(0.68);                   // derz
    g.lineWidth = 2;
    g.strokeRect(x + 0.5, y + 0.5, K - 1, K - 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Gök: tepeden ufka dikey geçiş. Ufuk rengi sis rengiyle AYNI olmalı (uzak bloklar göğe karışsın). */
export function partiGokDokusu(tepe: number, ufuk: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 4; c.height = 256;
  const g = c.getContext("2d")!;
  const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;
  // Kamera hep aynı eğimle baktığı için ufuk ekranın üstten ~%20'sinde durur.
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, hex(tepe));
  gr.addColorStop(0.24, hex(ufuk));
  gr.addColorStop(1, hex(ufuk));
  g.fillStyle = gr;
  g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Yol yüzeyi bir renkten ötekine bu kadar birimde geçer (hız hissi bu aralıktan gelir). */
export const PARTI_BANT_BOYU = 20;
/** Parkur boyunca (başlangıcın gerisi ve bitişin ötesi dahil) kaç bant gerekir. */
export const partiBantSayisi = (uzunluk: number) => Math.ceil((uzunluk + 60) / PARTI_BANT_BOYU);

/** Yol yüzeyinin malzemesi: beyaz + karo dokusu; bandın rengi örnek renginden gelir. */
export function partiYolMalzemesi(yol: PartiYolTema, birak: Birak, anizotropi = 1): THREE.MeshLambertMaterial {
  const doku = birak(karoDokusu(yol.desen ?? 1));
  doku.repeat.set(3, 3);                                          // bant başına 6×6 karo
  doku.anisotropy = Math.max(1, Math.min(4, anizotropi));         // eğik bakışta bulanmasın
  return birak(new THREE.MeshLambertMaterial({ color: 0xffffff, map: doku }));
}

export function partiYolKur(o: {
  yol: PartiYolTema;
  /** Yol yüzeyi: oyunun kurduğu toplu çizim (`partiBantSayisi` örnek); burada yerleştirilir ve boyanır. */
  yuzey: THREE.InstancedMesh;
  scene: THREE.Scene;
  birak: Birak;
  roadHalf: number;
  uzunluk: number;
  /** Mantıksal z → sahne z (yarış −Z yönünde koşulur). */
  wz: (z: number) => number;
}): void {
  const { yol, scene, birak, roadHalf: R, uzunluk, wz } = o;
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  const C = new THREE.Color();
  const im = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false;
    scene.add(m);
    birak({ dispose: () => m.dispose() });
    return m;
  };
  const kutu = birak(new THREE.BoxGeometry(1, 1, 1));

  // ---- yüzey: bantlar, karo dokulu ----
  {
    const yuzey = o.yuzey, B = PARTI_BANT_BOYU;
    yuzey.frustumCulled = false;
    scene.add(yuzey);
    birak({ dispose: () => yuzey.dispose() });
    for (let i = 0; i < yuzey.count; i++) {
      yuzey.setMatrixAt(i, M.makeTranslation(0, -0.5, wz(-B + i * B + B / 2)));
      yuzey.setColorAt(i, C.setHex(yol.bantlar[i % yol.bantlar.length]));
    }
    yuzey.instanceMatrix.needsUpdate = true;
    if (yuzey.instanceColor) yuzey.instanceColor.needsUpdate = true;
  }

  // ---- çizgiler: iki kenar çizgisi + üç şeridi ayıran kesikli çizgiler ----
  // Şeritler soru kapısının üç kapısıyla aynı hizadadır (yol üçe bölünür).
  {
    const z0 = -20, z1 = uzunluk + 40;
    const kesik = Math.ceil((z1 - z0) / 10);
    const cizgi = im(kutu, birak(new THREE.MeshBasicMaterial({
      color: yol.cizgi, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    })), 2 + kesik * 2);
    let k = 0;
    for (const s of [-1, 1]) {
      M.compose(P.set(s * (R - 0.42), 0.012, wz((z0 + z1) / 2)), Q.identity(), S.set(0.34, 0.024, z1 - z0));
      cizgi.setMatrixAt(k++, M);
      for (let i = 0; i < kesik; i++) {
        M.compose(P.set(s * (R / 3), 0.012, wz(z0 + i * 10 + 2.5)), Q.identity(), S.set(0.26, 0.024, 5));
        cizgi.setMatrixAt(k++, M);
      }
    }
    cizgi.instanceMatrix.needsUpdate = true;
  }

  // ---- kenar taşları: 5 birimlik iki renkli bloklar (+ kar dünyasında üstünde kar yığını) ----
  {
    const z0 = -50, z1 = uzunluk + 30, ADIM = 5;
    const adet = Math.ceil((z1 - z0) / ADIM);
    const mat = birak(yol.isikli
      ? new THREE.MeshBasicMaterial({ color: 0xffffff })
      : new THREE.MeshLambertMaterial({ color: 0xffffff }));
    const kenar = im(kutu, mat, adet * 2 * (yol.kar ? 2 : 1));
    let k = 0;
    for (let i = 0; i < adet; i++) {
      for (const s of [-1, 1]) {
        const z = z0 + i * ADIM + ADIM / 2;
        M.compose(P.set(s * (R + 0.45), 0.4, wz(z)), Q.identity(), S.set(0.9, 1.6, ADIM));
        kenar.setMatrixAt(k, M);
        kenar.setColorAt(k++, C.setHex(yol.kenar[i % 2]));
        if (yol.kar) {
          // Kar yığını: taşın üstünde, boyu ve yüksekliği taştan taşa değişir.
          const id = i * 2 + (s > 0 ? 1 : 0);
          const h = 0.28 + karma(id, 81) * 0.42, uz = 2.6 + karma(id, 82) * 2.2, en = 1.0 + karma(id, 83) * 0.35;
          M.compose(P.set(s * (R + 0.45 + (en - 0.9) / 2), 1.2 + h / 2, wz(z + (karma(id, 84) - 0.5) * (ADIM - uz))), Q.identity(), S.set(en, h, uz));
          kenar.setMatrixAt(k, M);
          kenar.setColorAt(k++, C.setHex(0xffffff));
        }
      }
    }
    kenar.instanceMatrix.needsUpdate = true;
    if (kenar.instanceColor) kenar.instanceColor.needsUpdate = true;
  }
}
