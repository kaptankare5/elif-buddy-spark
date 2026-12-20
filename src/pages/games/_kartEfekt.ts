// ✨ KELİME YARIŞI — PARÇACIK HAVUZU (drift kıvılcımı, lastik dumanı, egzoz
// alevi, iniş tozu, çarpışma yıldızı, çim kırıntısı).
//
// ⚠️ TEK ÇİZİM ÇAĞRISI: eski kıvılcımlar 18 ayrı `Sprite`tı ve three.js her
// sprite'ı AYRI çiziyor — 18 çağrı yalnız kıvılcım için (bütçe 44-121).
// Burada bütün parçacıklar TEK `InstancedMesh`: kare levha, kameraya döner
// (her örneğe kameranın dönüşü yazılır), renk örnek rengidir. İki havuz var:
// toplamalı (parlayan: kıvılcım, alev) ve normal (duman, toz, çim).
// ⚠️ Ölen parçacık SIFIR ÖLÇEKLE gizlenir; havuz dolarsa en eski ezilir
// (yeni olay her zaman görünsün — kademe patlaması kaybolmasın).
import * as THREE from "three";
import { bukumEkle } from "./_kartBukum";

export interface ParcacikYay {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  /** Ömür (sn). */
  omur: number;
  /** Başlangıç ve bitiş boyu (birim). */
  bas: number; son: number;
  /** Yerçekimi (birim/sn², aşağı pozitif). */
  g?: number;
  /** Hava direnci (1/sn). */
  surtunme?: number;
  renk: number;
}

export interface ParcacikHavuzu {
  mesh: THREE.InstancedMesh;
  yay(p: ParcacikYay): void;
  guncelle(dt: number, kamera: THREE.Camera): void;
  /** Canlı parçacık sayısı (ölçüm). */
  canli(): number;
  dispose(): void;
}

export function parcacikHavuzu(o: {
  adet: number; doku: THREE.Texture; toplamali: boolean; opaklik?: number;
}): ParcacikHavuzu {
  const geo = new THREE.PlaneGeometry(1, 1);
  const mat = bukumEkle(new THREE.MeshBasicMaterial({
    map: o.doku, transparent: true, depthWrite: false,
    opacity: o.opaklik ?? 1,
    blending: o.toplamali ? THREE.AdditiveBlending : THREE.NormalBlending,
  }));
  const mesh = new THREE.InstancedMesh(geo, mat, o.adet);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const sifir = new THREE.Matrix4().makeScale(0, 0, 0);
  const renk = new THREE.Color();
  for (let i = 0; i < o.adet; i++) {
    mesh.setMatrixAt(i, sifir);
    mesh.setColorAt(i, renk.setHex(0xffffff));
  }
  const N = o.adet;
  const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N);
  const vx = new Float32Array(N), vy = new Float32Array(N), vz = new Float32Array(N);
  const life = new Float32Array(N), omur = new Float32Array(N);
  const bas = new Float32Array(N), son = new Float32Array(N);
  const g = new Float32Array(N), sur = new Float32Array(N);
  let sira = 0;
  let canliSayi = 0;
  const m = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const olcek = new THREE.Vector3();

  return {
    mesh,
    yay(p) {
      // Boş yer ara; yoksa sıradakini (en eski) ez.
      let i = -1;
      for (let k = 0; k < N; k++) {
        const j = (sira + k) % N;
        if (life[j] <= 0) { i = j; break; }
      }
      if (i < 0) i = sira;
      sira = (i + 1) % N;
      px[i] = p.x; py[i] = p.y; pz[i] = p.z;
      vx[i] = p.vx; vy[i] = p.vy; vz[i] = p.vz;
      life[i] = omur[i] = Math.max(0.01, p.omur);
      bas[i] = p.bas; son[i] = p.son;
      g[i] = p.g ?? 0; sur[i] = p.surtunme ?? 0;
      mesh.setColorAt(i, renk.setHex(p.renk));
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    guncelle(dt, kamera) {
      let n = 0;
      let degisti = false;
      for (let i = 0; i < N; i++) {
        if (life[i] <= 0) continue;
        life[i] -= dt;
        degisti = true;
        if (life[i] <= 0) { mesh.setMatrixAt(i, sifir); continue; }
        n++;
        const k = Math.exp(-sur[i] * dt);
        vx[i] *= k; vz[i] *= k; vy[i] = vy[i] * k - g[i] * dt;
        px[i] += vx[i] * dt; py[i] += vy[i] * dt; pz[i] += vz[i] * dt;
        const t = life[i] / omur[i];          // 1 → 0
        const b = son[i] + (bas[i] - son[i]) * t;
        m.compose(pos.set(px[i], py[i], pz[i]), kamera.quaternion, olcek.set(b, b, b));
        mesh.setMatrixAt(i, m);
      }
      canliSayi = n;
      if (degisti) mesh.instanceMatrix.needsUpdate = true;
    },
    canli: () => canliSayi,
    dispose() { geo.dispose(); mat.dispose(); mesh.dispose(); },
  };
}

/** Drift kademesinin kıvılcım renkleri (Mario Kart: mavi → turuncu → mor/gökkuşağı). */
// ⚠️ DOYGUN tonlar: açık (gri/bej) yolun üstünde soluk tonlar beyaza karışıyor.
export const KADEME_RENK: Record<1 | 2 | 3, readonly number[]> = {
  1: [0x2f9bff, 0x6cc4ff, 0x1d5cff],
  2: [0xff8a00, 0xffb020, 0xff5a00],
  // MKW'de "Ultra" kıvılcım GÖKKUŞAĞI — mor ağırlıklı, araya pembe/camgöbeği.
  3: [0xa83dff, 0xff3fd2, 0x6c2bff, 0x2fd8ff],
};

/** Parçacığın çıktığı yerel noktalar (+Z ön, +X SOL); `_kartModel.ts`'teki arka teker ve egzoz borularının ucu. */
export const ARKA_TEKER: ReadonlyArray<readonly [number, number, number]> = [[1.3, 0.15, -1.45], [-1.3, 0.15, -1.45]];
export const EGZOZ: ReadonlyArray<readonly [number, number, number]> = [[0.35, 0.95, -2.2], [-0.35, 0.95, -2.2]];

/** Parçacık yayan yarışçı: kimliği ve dünyaya yerleşmiş grubu. */
export interface ParcacikYayan { id: number; group: THREE.Object3D }

/**
 * Sürüş parçacıkları: drift kıvılcımı ve lastik dumanı arka tekerlerden, itiş alevi iki egzozdan.
 * ⚠️ İKİ KAYNAK SIRAYLA KULLANILIR ve sıra YARIŞÇI BAŞINA, çağrılar arasında sürer. Kare başına çoğu zaman tek tane
 * yayılıyor; sıra her çağrıda sıfırdan başlayınca (`n % 2`) alev hep aynı borudan, duman hep aynı tekerden çıkıyordu
 * (kullanıcı, 20 Aralık 2026: *"O sadece bir tane egzozdan çıkıyor, diğer egzozdan çıkmıyor"*). Bekçi `kartParcacik.test.ts`.
 */
export function surusParcaciklari(o: { parlak: Pick<ParcacikHavuzu, "yay">; duman: Pick<ParcacikHavuzu, "yay"> }) {
  const sira = new Map<number, number>();
  /** Yarışçının o yayıcıdaki sıradaki noktası (0 kıvılcım, 1 duman, 2 alev: her yayıcının sırası AYRI, aynı karede ikisi yayınca da ikisi de iki kaynağı kullanır). */
  const sonraki = (r: ParcacikYayan, tur: 0 | 1 | 2, l: ReadonlyArray<readonly [number, number, number]>) => {
    const k = r.id * 3 + tur, n = sira.get(k) ?? 0;
    sira.set(k, n + 1);
    return l[n % l.length];
  };
  const yerel = new THREE.Vector3(), p = new THREE.Vector3(), geri = new THREE.Vector3();
  const noktada = (r: ParcacikYayan, [x, y, z]: readonly [number, number, number]) =>
    p.copy(yerel.set(x, y, z)).applyMatrix4(r.group.matrixWorld);
  /** Geri yön (dünyada): parçacıklar arabanın arkasına savrulsun. */
  const geriYon = (r: ParcacikYayan) => geri.set(0, 0, -1).applyQuaternion(r.group.quaternion);
  const rastgele = (a: number) => (Math.random() - 0.5) * 2 * a;
  const renkSec = (dizi: readonly number[]) => dizi[Math.floor(Math.random() * dizi.length)];
  return {
    kivilcim(r: ParcacikYayan, kademe: 1 | 2 | 3, adet: number, hiz = 1) {
      const gy = geriYon(r);
      for (let n = 0; n < adet; n++) {
        const w = noktada(r, sonraki(r, 0, ARKA_TEKER));
        o.parlak.yay({
          x: w.x, y: w.y, z: w.z,
          vx: gy.x * 3 * hiz + rastgele(3.2), vy: 2.5 + Math.random() * 3.5 * hiz, vz: gy.z * 3 * hiz + rastgele(3.2),
          omur: 0.24 + Math.random() * 0.16, bas: 0.66, son: 0.1, g: 26, renk: renkSec(KADEME_RENK[kademe]),
        });
      }
    },
    alev(r: ParcacikYayan, renkler: readonly number[], adet: number) {
      const gy = geriYon(r);
      for (let n = 0; n < adet; n++) {
        const w = noktada(r, sonraki(r, 2, EGZOZ));
        o.parlak.yay({
          x: w.x, y: w.y, z: w.z,
          vx: gy.x * 9 + rastgele(1.2), vy: 0.6 + Math.random(), vz: gy.z * 9 + rastgele(1.2),
          omur: 0.11 + Math.random() * 0.07, bas: 1.15, son: 0.25, surtunme: 4, renk: renkSec(renkler),
        });
      }
    },
    duman(r: ParcacikYayan, adet: number, renk = 0xf1ede6, boy = 1.5) {
      const gy = geriYon(r);
      for (let n = 0; n < adet; n++) {
        const w = noktada(r, sonraki(r, 1, ARKA_TEKER));
        o.duman.yay({
          x: w.x, y: w.y + 0.2, z: w.z,
          vx: gy.x * 2 + rastgele(1), vy: 1 + Math.random() * 1.2, vz: gy.z * 2 + rastgele(1),
          omur: 0.35 + Math.random() * 0.2, bas: 0.45, son: boy, surtunme: 2.5, renk,
        });
      }
    },
  };
}
