// KELİME PARTİSİ — BÖLÜM TEMALARI (gökyüzü, ışık, yol, yol kenarı süsleri)
//
// ⚠️ NEDEN: on bölümün onu da AYNI görünüyordu (pastel gök, balon, yeşil
// tepe); bölümü değiştiren tek şey engel dizilişiydi. Çocuk 7. bölümle
// 2. bölümü ekrana bakarak ayıramıyordu — ilerlediğini GÖRMÜYORDU. Bölümler
// üçerli dünyalara ayrıldı (gündüz → gün batımı → gece → altın kupa → kar →
// şeker → final); her dünya kendi ışığını ve süsünü kurar.
//
// ⚠️ ÇİZİM ÇAĞRISI: eskiden yol kenarındaki HER balon ve ipi ayrı Mesh'ti —
// 800 birimlik bölümde ~200 çizim çağrısı yalnız balonlardı. Süsler artık
// InstancedMesh (tema başına 2-5 çağrı); balonların süzülmesi örnek
// matrisleri güncellenerek yapılır (yüz örnek × compose, ihmal edilebilir).
//
// ⚠️ OYUN MANTIĞINA DOKUNMAZ: süsler yolun DIŞINDA (duvarların ötesinde) ve
// yüksekte durur — yola yakın süsü çocuk engel sanıp boşuna kaçıyordu
// (balonlar bu yüzden zaten yoldan uzaktaydı).
import * as THREE from "three";
import { dusenParcacik, karma, yildizAlani, type ParcacikTuru } from "./_parcacik";

export type PartiTemaAd = "gunduz" | "gunbatimi" | "gece" | "altin" | "kar" | "seker" | "final";

export interface PartiTema {
  ad: string;
  emoji: string;
  /** Seçim ekranındaki karonun arka planı (CSS). */
  karo: string;
  gok: number;
  sis: [number, number];
  /** Yarım küre ışığı: gök rengi, yer rengi, şiddet. */
  hemi: [number, number, number];
  /** Güneş: renk, şiddet. */
  gunes: [number, number];
  /** Yol şeritleri — her 20 birimde renk değişir (hız hissi). */
  seritler: number[];
  duvar: number;
  tepe: number;
  sus: "balon" | "fener" | "kardan" | "lolipop";
  /** Süs renkleri (örnek başına seçilir). */
  susRenk: number[];
  /** Gece dünyalarında süs kendi ışığıyla parlar (MeshBasic). */
  susIsik: boolean;
  parcacik: ParcacikTuru | null;
  yildiz: boolean;
}

export const PARTI_TEMA: Record<PartiTemaAd, PartiTema> = {
  gunduz: {
    ad: "Balon Bahçesi", emoji: "🎈", karo: "linear-gradient(135deg,#bae6fd,#fbcfe8)",
    gok: 0x9ad9ff, sis: [110, 260], hemi: [0xffffff, 0xbfe3ff, 1.15], gunes: [0xffffff, 0.85],
    seritler: [0xffd6ec, 0xd9f7ff, 0xfff2c9, 0xd8ffe6], duvar: 0xff8fc4, tepe: 0xbbf7d0,
    sus: "balon", susRenk: [0xf472b6, 0xfbbf24, 0x60a5fa, 0xa78bfa, 0x4ade80], susIsik: false,
    parcacik: null, yildiz: false,
  },
  gunbatimi: {
    ad: "Gün Batımı", emoji: "🌅", karo: "linear-gradient(135deg,#fed7aa,#f9a8d4)",
    gok: 0xffb899, sis: [100, 250], hemi: [0xffe8d0, 0xf9a8d4, 1.1], gunes: [0xffc58a, 1.0],
    seritler: [0xffe0c2, 0xffd1dc, 0xfff1b8, 0xffe6f0], duvar: 0xfb923c, tepe: 0xfda4af,
    sus: "fener", susRenk: [0xf97316, 0xef4444, 0xfacc15, 0xfb7185], susIsik: true,
    parcacik: null, yildiz: false,
  },
  gece: {
    ad: "Gece Işıkları", emoji: "🌕", karo: "linear-gradient(135deg,#312e81,#6d28d9)",
    gok: 0x1e1b4b, sis: [90, 240], hemi: [0xc7d2fe, 0x312e81, 1.05], gunes: [0xc7d2fe, 0.6],
    seritler: [0x6366f1, 0x7c3aed, 0x4f46e5, 0x9333ea], duvar: 0x22d3ee, tepe: 0x312e81,
    sus: "balon", susRenk: [0xf472b6, 0x22d3ee, 0xa3e635, 0xfacc15], susIsik: true,
    parcacik: null, yildiz: true,
  },
  altin: {
    ad: "Altın Kupa", emoji: "🏆", karo: "linear-gradient(135deg,#fde68a,#c084fc)",
    gok: 0xffe7a3, sis: [110, 260], hemi: [0xfff7d6, 0xfcd34d, 1.1], gunes: [0xfff1c2, 0.95],
    seritler: [0xfef3c7, 0xfde68a, 0xfff7ed, 0xfcd34d], duvar: 0xa855f7, tepe: 0xfcd34d,
    sus: "balon", susRenk: [0xfacc15, 0xa855f7, 0xf59e0b, 0xffffff], susIsik: false,
    parcacik: "konfeti", yildiz: false,
  },
  kar: {
    ad: "Kar Festivali", emoji: "❄️", karo: "linear-gradient(135deg,#e0f2fe,#93c5fd)",
    gok: 0xcfe8ff, sis: [100, 250], hemi: [0xffffff, 0xdbeafe, 1.2], gunes: [0xffffff, 0.8],
    seritler: [0xffffff, 0xdbeafe, 0xe0f2fe, 0xf1f5f9], duvar: 0x60a5fa, tepe: 0xf8fafc,
    sus: "kardan", susRenk: [0x14532d, 0x166534], susIsik: false,
    parcacik: "kar", yildiz: false,
  },
  seker: {
    ad: "Şeker Fabrikası", emoji: "🍭", karo: "linear-gradient(135deg,#fbcfe8,#a7f3d0)",
    gok: 0xfbcfe8, sis: [110, 260], hemi: [0xfff1f7, 0xfbcfe8, 1.15], gunes: [0xffffff, 0.85],
    seritler: [0xfbcfe8, 0xbbf7d0, 0xfef9c3, 0xddd6fe], duvar: 0xf472b6, tepe: 0xf9a8d4,
    sus: "lolipop", susRenk: [0xf472b6, 0x60a5fa, 0xfacc15, 0x4ade80, 0xc084fc], susIsik: false,
    parcacik: null, yildiz: false,
  },
  final: {
    ad: "Büyük Final", emoji: "👑", karo: "linear-gradient(135deg,#4c1d95,#db2777,#f59e0b)",
    gok: 0x2e1065, sis: [100, 250], hemi: [0xe9d5ff, 0x4c1d95, 1.05], gunes: [0xf5d0fe, 0.7],
    seritler: [0xfca5a5, 0xfdba74, 0xfde68a, 0x86efac, 0x93c5fd, 0xc4b5fd], duvar: 0xfacc15, tepe: 0x4c1d95,
    sus: "balon", susRenk: [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x3b82f6, 0xa855f7], susIsik: true,
    parcacik: "konfeti", yildiz: true,
  },
};

type Birak = <T extends { dispose(): void }>(x: T) => T;

/**
 * Yol kenarı süslerini, tepeleri, yıldızları ve parçacıkları kurar.
 * Dönen işlev her karede çağrılır (balon süzülmesi + parçacıklar).
 */
export function partiSusKur(o: {
  tema: PartiTema;
  scene: THREE.Scene;
  birak: Birak;
  roadHalf: number;
  uzunluk: number;
  /** Mantıksal z → sahne z (yarış −Z yönünde koşulur, bkz. PartyGame). */
  wz: (z: number) => number;
}): (dt: number, t: number, kamera: THREE.Camera) => void {
  const { tema, scene, birak, roadHalf, uzunluk, wz } = o;
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const E = new THREE.Euler();
  const S = new THREE.Vector3();
  const P = new THREE.Vector3();
  const C = new THREE.Color();
  const im = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false;
    scene.add(m);
    birak({ dispose: () => m.dispose() });
    return m;
  };
  const renkSec = (i: number, j = 0) => tema.susRenk[Math.floor(karma(i, 11 + j) * tema.susRenk.length) % tema.susRenk.length];

  // ---- yol kenarı süs yuvaları: her 16 birimde iki yan ----
  const SUS_X = roadHalf + 5.5;
  const yuvalar: Array<{ x: number; z: number; i: number }> = [];
  for (let z = 10, i = 0; z < uzunluk + 20; z += 16, i++) {
    for (const s of [-1, 1]) yuvalar.push({ x: s * SUS_X, z, i: i * 2 + (s > 0 ? 1 : 0) });
  }

  let susGuncelle: (t: number) => void = () => {};

  if (tema.sus === "balon" || tema.sus === "fener") {
    // Balon/fener: gövde (süzülür) + ip (sabit). Fener = parlayan, üstü kapaklı.
    const fener = tema.sus === "fener";
    const govdeGeo = birak(new THREE.SphereGeometry(0.9, 12, 10));
    const govdeMat = birak(tema.susIsik
      ? new THREE.MeshBasicMaterial({ color: 0xffffff })
      : new THREE.MeshLambertMaterial({ color: 0xffffff }));
    const govde = im(govdeGeo, govdeMat, yuvalar.length);
    const ipGeo = birak(new THREE.CylinderGeometry(0.04, 0.04, 1, 5));
    const ip = im(ipGeo, birak(new THREE.MeshLambertMaterial({ color: fener ? 0x57534e : 0x94a3b8 })), yuvalar.length);
    const kapak = fener
      ? im(birak(new THREE.CylinderGeometry(0.45, 0.55, 0.35, 8)), birak(new THREE.MeshLambertMaterial({ color: 0x44403c })), yuvalar.length)
      : null;
    const tabanlar: number[] = [];
    yuvalar.forEach((y, k) => {
      const taban = 6.5 + (y.i % 3) * 1.1;
      tabanlar.push(taban);
      govde.setColorAt(k, C.setHex(renkSec(y.i)));
      M.compose(P.set(y.x, taban / 2, wz(y.z)), Q.identity(), S.set(1, taban, 1));
      ip.setMatrixAt(k, M);
    });
    if (govde.instanceColor) govde.instanceColor.needsUpdate = true;
    ip.instanceMatrix.needsUpdate = true;
    const olcY = fener ? 1.05 : 1.25;
    susGuncelle = (t) => {
      yuvalar.forEach((y, k) => {
        const yy = tabanlar[k] + Math.sin(t * 1.3 + y.z * 0.7) * 0.35;
        M.compose(P.set(y.x, yy, wz(y.z)), Q.identity(), S.set(1, olcY, 1));
        govde.setMatrixAt(k, M);
        if (kapak) {
          M.compose(P.set(y.x, yy + 1.05, wz(y.z)), Q.identity(), S.set(1, 1, 1));
          kapak.setMatrixAt(k, M);
        }
      });
      govde.instanceMatrix.needsUpdate = true;
      if (kapak) kapak.instanceMatrix.needsUpdate = true;
    };
    susGuncelle(0);
  } else if (tema.sus === "kardan") {
    // Kardan adam (yola bakar) ve karlı çam dönüşümlü.
    const kar = birak(new THREE.MeshLambertMaterial({ color: 0xffffff }));
    const kure = birak(new THREE.SphereGeometry(1, 12, 9));
    const adamlar = yuvalar.filter((_, k) => k % 3 === 0);
    const camlar = yuvalar.filter((_, k) => k % 3 !== 0);
    const govde = im(kure, kar, adamlar.length * 3);
    const burun = im(birak(new THREE.ConeGeometry(0.14, 0.7, 6)), birak(new THREE.MeshLambertMaterial({ color: 0xf97316 })), adamlar.length);
    const sapka = im(birak(new THREE.CylinderGeometry(0.5, 0.5, 0.8, 10)), birak(new THREE.MeshLambertMaterial({ color: 0x1f2937 })), adamlar.length);
    adamlar.forEach((y, k) => {
      // Yola dönük: sol yandaki (+x'e bakar), sağdaki (−x'e bakar).
      const yon = y.x < 0 ? Math.PI / 2 : -Math.PI / 2;
      [[1.35, 1.35], [3.35, 0.95], [4.8, 0.68]].forEach(([h, r], j) => {
        M.compose(P.set(y.x, h, wz(y.z)), Q.identity(), S.setScalar(r));
        govde.setMatrixAt(k * 3 + j, M);
      });
      M.compose(P.set(y.x + Math.sin(yon) * 0.75, 4.8, wz(y.z) + Math.cos(yon) * 0.75),
        Q.setFromEuler(E.set(Math.PI / 2, yon, 0, "YXZ")), S.setScalar(1));
      burun.setMatrixAt(k, M);
      M.compose(P.set(y.x, 5.65, wz(y.z)), Q.identity(), S.setScalar(1));
      sapka.setMatrixAt(k, M);
    });
    const koni = im(birak(new THREE.ConeGeometry(2.2, 5.5, 9)), birak(new THREE.MeshLambertMaterial({ color: 0xffffff })), camlar.length);
    const tepe = im(birak(new THREE.ConeGeometry(1.0, 1.4, 9)), kar, camlar.length);
    const govdeA = im(birak(new THREE.CylinderGeometry(0.35, 0.45, 1.6, 7)), birak(new THREE.MeshLambertMaterial({ color: 0x8b5a2b })), camlar.length);
    camlar.forEach((y, k) => {
      const s = 0.85 + karma(y.i, 3) * 0.4;
      M.compose(P.set(y.x, 0.8 * s, wz(y.z)), Q.identity(), S.setScalar(s));
      govdeA.setMatrixAt(k, M);
      M.compose(P.set(y.x, (1.6 + 2.75) * s, wz(y.z)), Q.identity(), S.setScalar(s));
      koni.setMatrixAt(k, M);
      koni.setColorAt(k, C.setHex(renkSec(y.i)));
      M.compose(P.set(y.x, (1.6 + 5.0) * s, wz(y.z)), Q.identity(), S.setScalar(s));
      tepe.setMatrixAt(k, M);
    });
    if (koni.instanceColor) koni.instanceColor.needsUpdate = true;
  } else {
    // Lolipop (yola bakan disk) ve jelibon dönüşümlü.
    const lolipoplar = yuvalar.filter((_, k) => k % 2 === 0);
    const jelibonlar = yuvalar.filter((_, k) => k % 2 === 1);
    const sap = im(birak(new THREE.CylinderGeometry(0.12, 0.12, 1, 6)), birak(new THREE.MeshLambertMaterial({ color: 0xffffff })), lolipoplar.length);
    const cv = document.createElement("canvas");
    cv.width = cv.height = 128;
    const g = cv.getContext("2d")!;
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = "rgba(0,0,0,0.28)"; g.lineWidth = 9;
    g.beginPath();
    for (let a = 0; a < Math.PI * 7; a += 0.08) {
      const r = 3 + a * 2.7;
      const x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r;
      if (a === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
    const spiral = birak(new THREE.CanvasTexture(cv));
    spiral.colorSpace = THREE.SRGBColorSpace;
    const disk = im(birak(new THREE.CylinderGeometry(1.8, 1.8, 0.35, 20)), birak(new THREE.MeshLambertMaterial({ color: 0xffffff, map: spiral })), lolipoplar.length);
    lolipoplar.forEach((y, k) => {
      const h = 5.5 + (y.i % 3) * 0.8;
      M.compose(P.set(y.x, h / 2, wz(y.z)), Q.identity(), S.set(1, h, 1));
      sap.setMatrixAt(k, M);
      // ⚠️ Disk KAMERAYA dönük (ekseni Z): kamera yol boyunca −Z'ye bakıyor.
      // Ekseni yola (X) çevrilince disk yandan görünüp ince bir yaprağa
      // dönüşüyordu (ekran görüntüsünde görüldü).
      M.compose(P.set(y.x, h + 1.4, wz(y.z)), Q.setFromEuler(E.set(Math.PI / 2, 0, 0)), S.setScalar(1));
      disk.setMatrixAt(k, M);
      disk.setColorAt(k, C.setHex(renkSec(y.i)));
    });
    if (disk.instanceColor) disk.instanceColor.needsUpdate = true;
    const jel = im(birak(new THREE.SphereGeometry(1.6, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2)),
      birak(new THREE.MeshLambertMaterial({ color: 0xffffff })), jelibonlar.length);
    const jelRenk = [0xef4444, 0xf59e0b, 0x22c55e, 0x3b82f6, 0xa855f7, 0xec4899];
    jelibonlar.forEach((y, k) => {
      M.compose(P.set(y.x, 0, wz(y.z)), Q.identity(), S.set(1, 1.2, 1));
      jel.setMatrixAt(k, M);
      jel.setColorAt(k, C.setHex(jelRenk[Math.floor(karma(y.i, 5) * jelRenk.length) % jelRenk.length]));
    });
    if (jel.instanceColor) jel.instanceColor.needsUpdate = true;
  }

  // ---- arka planda tepeler (derinlik hissi) — tek çizim çağrısı ----
  const tepeSay = Math.ceil(uzunluk / 34) + 2;
  const tepeler = im(birak(new THREE.SphereGeometry(16, 14, 10)), birak(new THREE.MeshLambertMaterial({ color: tema.tepe })), tepeSay);
  for (let i = 0; i < tepeSay; i++) {
    M.compose(P.set((i % 2 ? -1 : 1) * (24 + (i % 3) * 9), -7, wz(30 + i * 34)), Q.identity(), S.set(1, 0.55 + (i % 3) * 0.15, 1));
    tepeler.setMatrixAt(i, M);
  }

  // ⚠️ YILDIZLAR KAMERAYA OTURUR: kameranın uzak düzlemi 400 birim, bölüm ise
  // 940'a kadar uzuyor — bölümün ortasına kurulan gök başta ve sonda
  // kırpılırdı. Sonsuz uzaktaki gök gibi kamerayla birlikte taşınır (ekran
  // boyutunda çizildiği için kaydığı fark edilmez).
  const yildizlar = tema.yildiz
    ? yildizAlani({ scene, birak, merkez: new THREE.Vector3(0, 0, 0), yaricap: 300, adet: 380 })
    : null;
  const kp = new THREE.Vector3();
  const parcacik = tema.parcacik
    ? dusenParcacik({ scene, birak, tur: tema.parcacik, adet: tema.parcacik === "kar" ? 260 : 120, olcek: 0.55 })
    : null;

  return (dt, t, kamera) => {
    susGuncelle(t);
    parcacik?.(dt, kamera);
    if (yildizlar) {
      kamera.getWorldPosition(kp);
      yildizlar.position.set(kp.x, 0, kp.z);
    }
  };
}
