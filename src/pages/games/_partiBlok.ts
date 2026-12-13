// ELİFBÂ PARTİSİ — BLOK YIĞINI (kutuları tek geometride birleştirir)
//
// ⚠️ NEDEN: karakter ve engeller "oyuncak blok" üslubunda, onlarca küçük
// kutudan kurulur. Her kutu ayrı Mesh olsaydı bir karakter 30+ çizim çağrısı
// ederdi (eski kapsül karakter 15 çağrıydı). Kutular TEK geometriye yazılır,
// renk köşe rengidir (`vertexColors`): bir gövde = bir çağrı, doku yok.
//
// Üç.js dışında hiçbir şeye bağlı değildir; oyun başka uygulamaya taşınırken
// `_partiKarakter.ts` ile birlikte olduğu gibi gider.
import * as THREE from "three";

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _v = new THREE.Vector3();
const _c = new THREE.Color();

/** Birim kutunun (1×1×1) indekssiz köşeleri: bir kez üretilir. */
let birimKutu: { pos: Float32Array; nor: Float32Array } | null = null;
function birim() {
  if (!birimKutu) {
    const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
    birimKutu = {
      pos: g.getAttribute("position").array as Float32Array,
      nor: g.getAttribute("normal").array as Float32Array,
    };
    g.dispose();
  }
  return birimKutu;
}

export class BlokYigin {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];

  /** Kutu: boyut (w,h,d), MERKEZ (x,y,z), renk; isteğe bağlı dönüş (radyan, XYZ). */
  kutu(w: number, h: number, d: number, x: number, y: number, z: number, renk: number, rx = 0, ry = 0, rz = 0): this {
    const b = birim();
    _q.setFromEuler(_e.set(rx, ry, rz));
    _m.compose(_p.set(x, y, z), _q, _s.set(w, h, d));
    _c.setHex(renk);
    for (let i = 0; i < b.pos.length; i += 3) {
      _v.set(b.pos[i], b.pos[i + 1], b.pos[i + 2]).applyMatrix4(_m);
      this.pos.push(_v.x, _v.y, _v.z);
      // Eksenlere hizalı yüz normali ölçekten etkilenmez; yalnız döner.
      _v.set(b.nor[i], b.nor[i + 1], b.nor[i + 2]).applyQuaternion(_q);
      this.nor.push(_v.x, _v.y, _v.z);
      this.col.push(_c.r, _c.g, _c.b);
    }
    return this;
  }

  /**
   * Hazır bir geometriyi (silindir, küre…) dönüşümle ekler. `renk` işlev ise
   * üçgen sırasına göre renk verir (şeritli tambur gibi). Geometri atılır.
   */
  geo(g: THREE.BufferGeometry, m: THREE.Matrix4, renk: number | ((ucgen: number) => number)): this {
    const ni = g.index ? g.toNonIndexed() : g;
    const P = ni.getAttribute("position");
    const bas = this.pos.length;
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(m);
      this.pos.push(_v.x, _v.y, _v.z);
      _c.setHex(typeof renk === "number" ? renk : renk(Math.floor(i / 3)));
      this.col.push(_c.r, _c.g, _c.b);
    }
    // DÜZ gölge: normal üçgenin kendisinden (yumuşak silindir blok dünyada yabancı durur).
    for (let i = bas; i < this.pos.length; i += 9) {
      const p = this.pos;
      _p.set(p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]);
      _s.set(p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]);
      _v.crossVectors(_p, _s).normalize();
      for (let k = 0; k < 3; k++) this.nor.push(_v.x, _v.y, _v.z);
    }
    if (ni !== g) ni.dispose();
    g.dispose();
    return this;
  }

  get ucgen(): number { return this.pos.length / 9; }

  bitir(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return g;
  }
}

/** Köşe renkli, düz gölgeli blok malzemesi (bütün yığınlar bunu paylaşabilir). */
export const blokMalzeme = (): THREE.MeshLambertMaterial =>
  new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });

/** Rengi koyulaştırır / açar (k < 1 koyu, k > 1 açık; sRGB üstünde). */
export function ton(renk: number, k: number): number {
  const r = Math.min(255, Math.round(((renk >> 16) & 255) * k));
  const g = Math.min(255, Math.round(((renk >> 8) & 255) * k));
  const b = Math.min(255, Math.round((renk & 255) * k));
  return (r << 16) | (g << 8) | b;
}
