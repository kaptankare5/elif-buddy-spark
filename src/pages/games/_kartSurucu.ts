// 🏎️ ELİFBÂ YARIŞI — OYUNCUNUN SÜRÜCÜSÜ: dolaptaki blok çocuk (Mim ya da başörtülü Elif).
//
// Kullanıcı, 20 Aralık 2026: *"arabayı kullanan bizim karakter olsun ya. Rastgele karakterler değil de. Mesela ana
// karakter şu anda kafası başka renk, şapka giyiyor, burada başka."* Renkleri taklit eden ayrı bir figür DEĞİL:
// Parti'nin ve dolabın kullandığı kurucu (`partiKarakterKur`) aynen çalıştırılır, oturtulur ve kartın geometrisine
// katılır. Dolaba eklenen her saç, başlık ve kıyafet burada da kendiliğinden görünür.
//
// ⚠️ ÇİZİM ÇAĞRISI ARTMAZ: karakterin parçaları (gövde, kollar, bacaklar, ayakkabılar) oturuş pozunda tek
// geometriye pişirilir ve kartın kabuğuyla birleşir; oyuncunun kartı yine TEK çizimdir ve güç ışığı (emissive)
// sürücüyü de yakar.
// ⚠️ YÖN: Parti karakterinin önü −Z, kartın önü +Z: karakter Y çevresinde yarım tur döndürülür.
//
// 🧕 ELİF BA (21 Aralık 2026, Endless Mum'dan taşındı): sürücünün görünüşü Parti'dekiyle AYNI işlevden gelir
// (`oyuncuKarakteri()`, `lib/dolap.ts`: Mim ya da başörtülü Elif + dolap; Pro ayrımı yok, dolap herkese açık).
// Endless Mum'daki maskot seçimi burada yok. Etekli Elif oturunca bileğe inen etek koltuğun içinden aşağı sarkardı ve
// bacaklar eteği delerdi: oturuşta etek KUCAĞI örter (bkz. `kucakEtegi`); bacak yine etek renginde, ayakkabı ucu görünür.
import * as THREE from "three";
import { partiKarakterKur, partiKarakterOrtak, KOL_EL_Y, type PartiKarakterTanim } from "./_partiKarakter";
import { BlokYigin } from "./_partiBlok";
import { kartKabugu, DIREKSIYON } from "./_kartModel";

/** Kalçanın kartın yerelindeki yeri (koltuk); eski figürün gövdesiyle aynı yer. */
export const KOLTUK = { y: 1.0, z: -0.3 } as const;
/** Kartın atlasında pahın ortası (#ececec): kabuğun düz yüzleriyle aynı ton. */
const ATLAS_UV: readonly [number, number] = [0.25, 0.5];

/**
 * 🧕 Oturan etekli çocuğun eteği: öne uzanan iki bacağı birlikte örten, kalçanın arkasından bileğe kadar inen tek blok
 * (karakterin yerelinde, bacaklar oturuş pozuna çevrildikten SONRA ölçülür). Ayakta duran bileğe inen etek oturunca
 * koltuğun içinden aşağı sarkıyor, öne uzanan bacaklar onu deliyordu; iki ayrı bacak da pantolon gibi okunur
 * (tesettür: "vücut hatları belli olmaz", `src/pages/games/CLAUDE.md`). Ayakkabılar eteğin ucundan görünür.
 */
function kucakEtegi(legs: readonly THREE.Object3D[], renk: number): THREE.BufferGeometry {
  const b = new THREE.Box3();
  for (const l of legs) b.union(new THREE.Box3().setFromObject(l.children[0]));   // yalnız bacak (ayakkabı değil)
  // Yanlar gövdenin (0.86) ve belin (0.87) yanından dışarıda: aynı düzlemde iki renk titrerdi.
  const x0 = b.min.x - 0.09, x1 = b.max.x + 0.09;
  const y0 = b.min.y - 0.02, y1 = b.max.y + 0.04;
  // Önü bileğin hemen gerisinde biter (ayakkabı görünsün); arkası gövdenin (0.31) ve belin arkasından geçer.
  const z0 = b.min.z + 0.04, z1 = 0.36;
  return new BlokYigin().kutu(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, renk).bitir();
}

/**
 * Oturan sürücünün geometrisi, KARTIN yerel uzayında (+Z ön): köşe renkli, dizinsiz; konum, normal, renk ve
 * (kartın atlası için sabit) uv taşır. Kurucunun bütün geçici geometri ve malzemeleri burada atılır.
 * `eller`: iki elin ortası (kartın yerelinde), bekçi direksiyonu tuttuklarını ölçer.
 */
export function surucuGeometrisi(t: PartiKarakterTanim): { geo: THREE.BufferGeometry; eller: THREE.Vector3[] } {
  const atilacak: Array<{ dispose(): void }> = [];
  const birak = <T extends { dispose(): void }>(x: T): T => { atilacak.push(x); return x; };
  // Etekli çocuk ayakta duran eteksiz kurulur; oturuşa göre eteği aşağıda `kucakEtegi` ekler.
  const k = partiKarakterKur(t.etek ? { ...t, etek: false } : t, { ortak: partiKarakterOrtak(birak), birak });
  // Oturuş: bacaklar öne uzanır (karakterin önü −Z).
  for (const l of k.legs) l.rotation.x = Math.PI / 2;
  k.group.remove(k.golge);
  if (t.etek) {
    k.group.updateMatrixWorld(true);
    k.group.add(new THREE.Mesh(birak(kucakEtegi(k.legs, t.alt)), k.bodyMat));
  }
  const kalcaY = k.legs[0].position.y;
  const kartaGec = new THREE.Matrix4().makeTranslation(0, KOLTUK.y - kalcaY, KOLTUK.z)
    .multiply(new THREE.Matrix4().makeRotationY(Math.PI));
  // Kollar direksiyonun iki yanına (saat 9 ve 3) uzanır: kol, omuzdan simidin kenarına doğru çevrilir.
  const karaktere = kartaGec.clone().invert();
  const asagi = new THREE.Vector3(0, -1, 0);
  for (const a of k.arms) {
    const yan = a.position.x > 0 ? -1 : 1;   // karakter yarım tur döner: karakterin +x'i kartın −x'i
    const tutus = new THREE.Vector3(yan * DIREKSIYON.r, DIREKSIYON.y, DIREKSIYON.z).applyMatrix4(karaktere);
    a.quaternion.setFromUnitVectors(asagi, tutus.sub(a.position).normalize());
  }
  k.group.updateMatrixWorld(true);
  const eller = k.arms.map((a) => new THREE.Vector3(0, KOL_EL_Y, 0).applyMatrix4(a.matrixWorld).applyMatrix4(kartaGec));

  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  const m = new THREE.Matrix4();
  k.group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const kaynak = o.geometry as THREE.BufferGeometry;
    const g = kaynak.index ? kaynak.toNonIndexed() : kaynak.clone();
    g.applyMatrix4(m.multiplyMatrices(kartaGec, o.matrixWorld));
    const P = g.getAttribute("position"), N = g.getAttribute("normal"), C = g.getAttribute("color");
    // Köşe rengi yoksa (bacak, ayakkabı) malzemenin rengi; ikisi de doğrusal renk uzayında.
    const renk = (o.material as THREE.MeshLambertMaterial).color;
    for (let i = 0; i < P.count; i++) {
      pos.push(P.getX(i), P.getY(i), P.getZ(i));
      nor.push(N.getX(i), N.getY(i), N.getZ(i));
      if (C) col.push(C.getX(i), C.getY(i), C.getZ(i));
      else col.push(renk.r, renk.g, renk.b);
    }
    g.dispose();
  });
  for (const x of atilacak) x.dispose();

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  const uv = new Float32Array((pos.length / 3) * 2);
  for (let i = 0; i < uv.length; i += 2) { uv[i] = ATLAS_UV[0]; uv[i + 1] = ATLAS_UV[1]; }
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return { geo, eller };
}

/** OYUNCUNUN kartı: sürücüsüz kabuk + dolaptaki çocuk, tek geometri (oyun ve bekçi bunu çağırır). */
export function oyuncuKabugu(renk: number, no: number, t: PartiKarakterTanim): { geo: THREE.BufferGeometry; direksiyon: THREE.Vector3 } {
  const kabuk = kartKabugu(renk, no, { surucu: false });
  return { geo: kabugaKat(kabuk.geo, surucuGeometrisi(t).geo), direksiyon: kabuk.direksiyon };
}

/** Kabuk (dizinli) + sürücü (dizinsiz) → tek dizinsiz geometri; ikisi de atılır. */
export function kabugaKat(kabuk: THREE.BufferGeometry, surucu: THREE.BufferGeometry): THREE.BufferGeometry {
  const a = kabuk.index ? kabuk.toNonIndexed() : kabuk;
  const parcalar = [a, surucu];
  const geo = new THREE.BufferGeometry();
  for (const ad of ["position", "normal", "uv", "color"] as const) {
    const diziler = parcalar.map((g) => g.getAttribute(ad).array as Float32Array);
    const l = new Float32Array(diziler.reduce((t, d) => t + d.length, 0));
    let i = 0;
    for (const d of diziler) { l.set(d, i); i += d.length; }
    geo.setAttribute(ad, new THREE.BufferAttribute(l, a.getAttribute(ad).itemSize));
  }
  geo.computeBoundingSphere();
  if (a !== kabuk) a.dispose();
  kabuk.dispose();
  surucu.dispose();
  return geo;
}
