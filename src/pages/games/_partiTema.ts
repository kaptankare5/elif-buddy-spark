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
import { partiCevreKur } from "./_partiCevre";
import { dusenParcacik, karma, yildizAlani, type ParcacikTuru } from "./_parcacik";
import type { PartiEngelRenk } from "./_partiEngel";
import type { PartiYolTema } from "./_partiYol";

export type PartiTemaAd = "gunduz" | "gunbatimi" | "gece" | "altin" | "kar" | "seker" | "final";

export interface PartiTema {
  ad: string;
  emoji: string;
  /** Seçim ekranındaki karonun arka planı (CSS). */
  karo: string;
  /** UFUK rengi; sis de bu renktedir (uzak bloklar ufka karışır). */
  gok: number;
  /** Göğün tepe rengi (ufka doğru `gok`a geçer; düz tek renk gök sönük duruyordu). */
  gokTepe: number;
  sis: [number, number];
  /** Yarım küre ışığı: gök rengi, yer rengi, şiddet. */
  hemi: [number, number, number];
  /** Güneş: renk, şiddet. */
  gunes: [number, number];
  /** Güneşin durduğu yön (sahne uzayı; +Z kameranın baktığı yüzleri aydınlatır). */
  gunesYon: [number, number, number];
  /** Yol yüzeyi, çizgiler, kenar taşları (bkz. `_partiYol.ts`). */
  yol: PartiYolTema;
  /** Takla attıran engellerin renkleri (bkz. `_partiEngel.ts`): yoldan AYRIŞMALI. */
  engel: PartiEngelRenk;
  sus: "balon" | "fener" | "kardan" | "lolipop";
  /** Süs renkleri (örnek başına seçilir). */
  susRenk: number[];
  /** Gece dünyalarında süs kendi ışığıyla parlar (MeshBasic). */
  susIsik: boolean;
  parcacik: ParcacikTuru | null;
  yildiz: boolean;
}

// ⚠️ IŞIK BÜTÇESİ (sönüklüğün asıl sebebi buydu): three.js r155+ ışığı fiziksel
// birimle hesaplar, Lambert yüzey gelen ışığı π'ye BÖLER. Eski değerlerle
// (yarım küre 1.15 + güneş 0.85) yukarı bakan BEYAZ yüzey 0.6'da kalıyordu:
// ekranda beyaz bant 192,195,198 ölçüldü, her renk %40 kararıp griye
// kayıyordu. Kural: yukarı bakan yüzeyde `hemi şiddeti + güneş × yönün y payı`
// ≈ π (3.1) olmalı; yan yüzler güneşe göre 0.35-0.65 arasında kalır (biçim
// gölgeden okunur). π'yi AŞMA: ton eşleme yok, fazlası beyaza yanar.
const KIRMIZI_ENGEL: PartiEngelRenk = { ana: 0xe6283c, bant: 0xffffff, koyu: 0x1f2748 };
// Güneş kameranın ARKA-SOL üstündedir: kamera hep +Z yüzlerini (karakterin sırtı, engelin bize
// bakan yüzü) görür; o yüzler üstten biraz koyu (≈0.78), sağa bakan yüzler 0.6, sola bakanlar 0.4.
const GUNDUZ_YON: [number, number, number] = [-6.5, 16, 12];

export const PARTI_TEMA: Record<PartiTemaAd, PartiTema> = {
  gunduz: {
    ad: "Balon Bahçesi", emoji: "🎈", karo: "linear-gradient(135deg,#bae6fd,#fbcfe8)",
    gok: 0xc4e8ff, gokTepe: 0x2f8fff, sis: [150, 360],
    hemi: [0xffffff, 0xa9c98f, 1.5], gunes: [0xfff3d0, 2.1], gunesYon: GUNDUZ_YON,
    yol: { bantlar: [0xffd23f, 0xffa630, 0xffd23f, 0xff8552], cizgi: 0xffffff, kenar: [0xff4f8b, 0xffffff] },
    engel: KIRMIZI_ENGEL,
    sus: "balon", susRenk: [0xf472b6, 0xfbbf24, 0x60a5fa, 0xa78bfa, 0x4ade80], susIsik: false,
    parcacik: null, yildiz: false,
  },
  gunbatimi: {
    ad: "Gün Batımı", emoji: "🌅", karo: "linear-gradient(135deg,#fed7aa,#f9a8d4)",
    gok: 0xffb26b, gokTepe: 0x6a3fa8, sis: [150, 360],
    hemi: [0xffe6cc, 0xb9608a, 1.7], gunes: [0xffb870, 2.0], gunesYon: [-10, 9, 9],
    yol: { bantlar: [0xff6a3d, 0xe8384f, 0xff8a3d, 0xd92b56], cizgi: 0xfff0c2, kenar: [0x5b2a9d, 0xffd166] },
    engel: { ana: 0x2a1f6b, bant: 0xffd60a, koyu: 0x120c33 },
    sus: "fener", susRenk: [0xf97316, 0xef4444, 0xfacc15, 0xfb7185], susIsik: true,
    parcacik: null, yildiz: false,
  },
  gece: {
    ad: "Gece Işıkları", emoji: "🌕", karo: "linear-gradient(135deg,#312e81,#6d28d9)",
    gok: 0x2c2a7a, gokTepe: 0x0a0826, sis: [140, 340],
    hemi: [0xf2f4ff, 0x4a3fc0, 1.55], gunes: [0xeef0ff, 1.9], gunesYon: GUNDUZ_YON,
    yol: { bantlar: [0x2b2670, 0x221d5a], cizgi: 0x5ff4ff, kenar: [0x22e0f0, 0xff4fd8], isikli: true },
    engel: { ana: 0xff3d8f, bant: 0xffe14d, koyu: 0x7a74ff },
    sus: "balon", susRenk: [0xf472b6, 0x22d3ee, 0xa3e635, 0xfacc15], susIsik: true,
    parcacik: null, yildiz: true,
  },
  altin: {
    ad: "Altın Kupa", emoji: "🏆", karo: "linear-gradient(135deg,#fde68a,#c084fc)",
    gok: 0xffe9a8, gokTepe: 0xffb72b, sis: [150, 360],
    hemi: [0xfff6d8, 0xe0a83a, 1.5], gunes: [0xfff0c0, 2.1], gunesYon: GUNDUZ_YON,
    // Yol KOYU mor: altın zeminden ve karakterlerden parlaklıkla ayrışır.
    yol: { bantlar: [0x4f22b0, 0x41199a], cizgi: 0xffd23f, kenar: [0xffc928, 0xffffff] },
    engel: KIRMIZI_ENGEL,
    sus: "balon", susRenk: [0xfacc15, 0xa855f7, 0xf59e0b, 0xffffff], susIsik: false,
    parcacik: "konfeti", yildiz: false,
  },
  kar: {
    ad: "Kar Festivali", emoji: "❄️", karo: "linear-gradient(135deg,#e0f2fe,#93c5fd)",
    gok: 0xdff0ff, gokTepe: 0x5fa8f5, sis: [150, 360],
    hemi: [0xffffff, 0xbcd3ee, 1.5], gunes: [0xffffff, 2.1], gunesYon: GUNDUZ_YON,
    // Yol BEYAZ (kar), aralarda açık buz mavisi bant; kenar taşı mavi, üstü kar yığını.
    yol: { bantlar: [0xffffff, 0xe4f2ff, 0xffffff, 0xcde6fb], cizgi: 0x7fc4ff, kenar: [0x2f7fe6, 0x7cc0ff], kar: true, desen: 0.45 },
    engel: { ana: 0xe6283c, bant: 0xffd60a, koyu: 0x1f2748 },
    sus: "kardan", susRenk: [0x14532d, 0x166534], susIsik: false,
    parcacik: "kar", yildiz: false,
  },
  seker: {
    ad: "Şeker Fabrikası", emoji: "🍭", karo: "linear-gradient(135deg,#fbcfe8,#a7f3d0)",
    gok: 0xffe1f0, gokTepe: 0xff8fc8, sis: [150, 360],
    hemi: [0xfff5fa, 0xf0a8cc, 1.5], gunes: [0xffffff, 2.1], gunesYon: GUNDUZ_YON,
    yol: { bantlar: [0x6fe3c1, 0xffe566, 0x7ec8ff, 0xfff1d0], cizgi: 0xffffff, kenar: [0xff4f9e, 0xffffff] },
    engel: { ana: 0xe6283c, bant: 0xffffff, koyu: 0x5b2d1a },
    sus: "lolipop", susRenk: [0xf472b6, 0x60a5fa, 0xfacc15, 0x4ade80, 0xc084fc], susIsik: false,
    parcacik: null, yildiz: false,
  },
  final: {
    ad: "Büyük Final", emoji: "👑", karo: "linear-gradient(135deg,#4c1d95,#db2777,#f59e0b)",
    gok: 0x5a1f9e, gokTepe: 0x14052e, sis: [140, 340],
    hemi: [0xfbf4ff, 0x5a2fb0, 1.55], gunes: [0xffffff, 1.9], gunesYon: GUNDUZ_YON,
    yol: { bantlar: [0xff4d4d, 0xff9f1c, 0xffe14d, 0x3ddc84, 0x4d9bff, 0xb267ff], cizgi: 0xffffff, kenar: [0xffd23f, 0xffffff], isikli: true },
    engel: { ana: 0xffffff, bant: 0x151826, koyu: 0x151826 },
    sus: "balon", susRenk: [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x3b82f6, 0xa855f7], susIsik: true,
    parcacik: "konfeti", yildiz: true,
  },
};

type Birak = <T extends { dispose(): void }>(x: T) => T;

/** Yol kenarındaki süs dizisi açık mı (bkz. `partiSusKur`). */
const YOL_SUSU: boolean = false;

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
  /** Temanın adı (çevre paleti için). */
  temaAd?: PartiTemaAd;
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

  // Yol kenarı süs dizisi (balon, fener, kardan adam, lolipop) KAPALI: kullanıcı, 13 Aralık 2026: "Bu ne böyle dop
  // dolu?" Kenar artık sakin bir çayırdır (`_partiCevre.ts`); renkli süs dizisi o görünümü bozuyordu.
  if (!YOL_SUSU) {
    // süs yok
  } else if (tema.sus === "balon" || tema.sus === "fener") {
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

  // ---- yol kenarı çevresi: çimen tepeler, iri ağaçlar, seyrek ot ve çiçek (bkz. `_partiCevre.ts`) ----
  partiCevreKur({ tema, temaAd: o.temaAd, scene, birak, roadHalf, uzunluk, wz });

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
