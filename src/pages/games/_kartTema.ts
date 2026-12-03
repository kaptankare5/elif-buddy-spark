// KELİME YARIŞI — PİST TEMALARI (blok diorama dünyası + gök + parçacık)
//
// ⚠️ KASIM 2026: eski düşük çokgen dekor (koni ağaç, top çalı, emoji bulut)
// KALDIRILDI. Kullanıcı yarışı *"Minecraft piksel tarzı + Zelda: Echoes of
// Wisdom sanat tarzı"* ile yeniden yorumlamamızı istedi. Dünya artık
// `_kartDunya.ts`'te: piksel dokulu blok arazi, pişmiş ışık, oyuncak
// dioraması gibi dönüm noktaları. Bu dosya temanın OYUN DOSYASININ okuduğu
// ayarlarını (kerb rengi, seçim karosu) ve gökyüzü süsünü tutar.
// Araştırma + kararlar: `docs/yaris-tasarim.md`.
//
// ⚠️ OYUN MANTIĞINA DOKUNMAZ: çarpışma yok, kapı görüş koridoruna
// (`inGateSight`) yola yakın hiçbir şey konmaz.
import * as THREE from "three";
import type { PistOrnek, PistTema } from "./_kartPist";
import { dusenParcacik, yildizAlani } from "./_parcacik";
import { dunyaKur, type Dunya } from "./_kartDunya";

/** Temanın oyun dosyasının okuduğu ayarları. */
export interface TemaAyar {
  /** Kerb bloklarının iki rengi (sırayla dizilir). `null` = gökkuşağı. */
  kerb: [string, string] | null;
  /** Gökteki cisim: kare güneş, kare ay ya da gezegen. */
  gokCismi: "gunes" | "ay" | "gezegen" | null;
  /** Gece gökyüzü: yıldız alanı. */
  yildiz: boolean;
  /** Havada süzülen parçacık. */
  parcacik: "kar" | "yaprak" | null;
  /** Yol taşının üç tonu: taban · derz (koyu) · ışık. */
  yol: [string, string, string];
  /** Seçim ekranındaki karonun arka planı (CSS gradyanı). */
  karo: string;
}

/**
 * Renkler araştırmadaki EoW-esinli paletlerden (pastel ama doygun, en koyu
 * ton bile renkli — saf siyah yok). Yol taşı sıcak gri: blok dünyada
 * gerçekçi asfalt yabancı duruyordu, iri piksel döşeme "oyuncak yol" okunur.
 */
export const TEMA_AYAR: Record<PistTema, TemaAyar> = {
  bahce: { kerb: ["#ff6b6b", "#fff7ed"], gokCismi: "gunes", yildiz: false, parcacik: null,
    yol: ["#c9c3b6", "#a8a093", "#ddd8cd"], karo: "linear-gradient(135deg,#bbf7d0,#7dd3fc)" },
  // ⚠️ Çölde yol KUMLA aynı renkteydi (iki açık bej): araştırma "sürülebilir
  // alan, sahnenin hiçbir yerinde kullanılmayan bir renkte olmalı" diyor
  // (Hot Wheels'ın turuncu pisti). Kiremit-kırmızı taş.
  col: { kerb: ["#f97316", "#fff1d6"], gokCismi: "gunes", yildiz: false, parcacik: null,
    yol: ["#c98a6b", "#a86a4f", "#dca587"], karo: "linear-gradient(135deg,#fde68a,#fb923c)" },
  gece: { kerb: ["#818cf8", "#e0e7ff"], gokCismi: "ay", yildiz: true, parcacik: null,
    yol: ["#c3bfdc", "#a29dc2", "#d8d5ec"], karo: "linear-gradient(135deg,#312e81,#7c3aed)" },
  kar: { kerb: ["#3b82f6", "#f8fafc"], gokCismi: "gunes", yildiz: false, parcacik: "kar",
    yol: ["#b3bccb", "#919bab", "#cdd5e1"], karo: "linear-gradient(135deg,#e0f2fe,#93c5fd)" },
  sahil: { kerb: ["#fb923c", "#ffffff"], gokCismi: "gunes", yildiz: false, parcacik: null,
    yol: ["#a9b4c2", "#8994a5", "#c4ccd8"], karo: "linear-gradient(135deg,#fde68a,#38bdf8)" },
  seker: { kerb: ["#ec4899", "#fdf2f8"], gokCismi: "gunes", yildiz: false, parcacik: null,
    yol: ["#c9b4f7", "#a68ce8", "#ddd0fb"], karo: "linear-gradient(135deg,#fbcfe8,#c4b5fd)" },
  orman: { kerb: ["#dc2626", "#facc15"], gokCismi: "gunes", yildiz: false, parcacik: "yaprak",
    yol: ["#bfb3a3", "#9c8f7e", "#d6cbbb"], karo: "linear-gradient(135deg,#fed7aa,#ea580c)" },
  gokkusagi: { kerb: null, gokCismi: "gezegen", yildiz: true, parcacik: null,
    yol: ["#8b7ad9", "#6a58bd", "#a597ea"], karo: "linear-gradient(135deg,#4c1d95,#db2777,#f59e0b)" },
};

/** Gökkuşağı renkleri — kerb blokları bu sırayla dizilir. */
export const GOKKUSAGI = ["#ff6b6b", "#ffa94d", "#ffd43b", "#69db7c", "#4dabf7", "#9775fa"];

/**
 * Gök cismi dokusu: Minecraft'ın KARE güneşi + EoW'un yumuşak hâlesi.
 * Hâle radyal gradyan (bloom yerine — araştırma: Minecraft Dungeons mobilde
 * bloom yerine radyal gradyan kullandı).
 */
function gokCismiDokusu(tur: "gunes" | "ay" | "gezegen"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const hale = g.createRadialGradient(64, 64, 10, 64, 64, 64);
  const renk = tur === "gunes" ? "255,236,170" : tur === "ay" ? "220,226,255" : "255,190,235";
  hale.addColorStop(0, `rgba(${renk},0.55)`);
  hale.addColorStop(1, `rgba(${renk},0)`);
  g.fillStyle = hale;
  g.fillRect(0, 0, 128, 128);
  g.imageSmoothingEnabled = false;
  if (tur === "gunes") {
    g.fillStyle = "#fff3b0"; g.fillRect(40, 40, 48, 48);
    g.fillStyle = "#fffbe6"; g.fillRect(48, 48, 32, 32);
  } else if (tur === "ay") {
    g.fillStyle = "#e8ecff"; g.fillRect(44, 44, 40, 40);
    g.fillStyle = "#c7cff5"; g.fillRect(52, 52, 8, 8); g.fillRect(68, 64, 10, 10); g.fillRect(56, 72, 6, 6);
  } else {
    g.fillStyle = "#ff9ad5"; g.fillRect(42, 42, 44, 44);
    g.fillStyle = "#ffd6ef"; g.fillRect(42, 52, 44, 6); g.fillRect(42, 68, 44, 4);
    g.fillStyle = "#ffe08a"; g.fillRect(28, 60, 72, 4);   // halka
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  return t;
}

export interface TemaBaglam {
  tema: PistTema;
  scene: THREE.Scene;
  keep: <T extends { dispose(): void }>(x: T) => T;
  ornek: PistOrnek;
  ROAD_HALF: number;
  gateSs: number[];
  inGateSight: (s: number) => boolean;
  dusuk: boolean;
  webgl2: boolean;
}

/**
 * Temanın dünyasını, gökyüzü süsünü ve parçacıklarını sahneye kurar.
 * Dönen `guncelle` her karede çağrılır: blok parçalarını kameranın
 * çevresinde kurar/bırakır, parçacıkları akıtır.
 */
export function temaKur(b: TemaBaglam): { guncelle: (dt: number, kamera: THREE.Camera) => void; dunya: Dunya } {
  const { tema, scene, keep } = b;
  const ayar = TEMA_AYAR[tema];
  const dunya = dunyaKur(b);

  /**
   * ⚠️ GÖK CİSİMLERİ KAMERAYI İZLER. Eskiden pistin merkezine sabitti; büyük
   * pistte (4750 birim) öbür uçtayken güneş kameranın uzak düzleminin (1400)
   * dışına düşüp KESİLİYORDU. Sonsuzdaki cisim kamerayla birlikte gider:
   * yön sabit, uzaklık sabit.
   */
  let gunes: THREE.Sprite | null = null;
  const GUNES_YON = new THREE.Vector3(-0.55, 0.42, -0.72).normalize().multiplyScalar(900);
  if (ayar.gokCismi) {
    gunes = new THREE.Sprite(keep(new THREE.SpriteMaterial({
      map: keep(gokCismiDokusu(ayar.gokCismi)), transparent: true, depthWrite: false, fog: false,
    })));
    gunes.scale.setScalar(ayar.gokCismi === "gezegen" ? 300 : 230);
    gunes.renderOrder = -1;
    gunes.frustumCulled = false;
    scene.add(gunes);
  }
  const yildiz = ayar.yildiz ? yildizAlani({ scene, birak: keep, merkez: new THREE.Vector3(), yaricap: 900 }) : null;

  const parcacik = ayar.parcacik ? dusenParcacik({ scene, birak: keep, tur: ayar.parcacik }) : () => {};
  return {
    dunya,
    guncelle: (dt, kamera) => {
      dunya.guncelle(dt, kamera);
      parcacik(dt, kamera);
      const kp = kamera.position;
      gunes?.position.set(kp.x + GUNES_YON.x, kp.y + GUNES_YON.y, kp.z + GUNES_YON.z);
      yildiz?.position.set(kp.x, 0, kp.z);
    },
  };
}
