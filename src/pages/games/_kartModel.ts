// 🏎️ ELİFBÂ YARIŞI — BLOK KART + SÜRÜCÜ (oyuncak figür).
//
// Görsel dil: Minecraft'ın kutu gövdesi + Zelda EoW'un oyuncak figürü.
//  · Her parça bir KUTU (eğri yok); tek bir 32×16 atlas: solda "oyuncak
//    tuğla" pahı (her yüzün kenarında açık/koyu piksel çerçeve), sağda yüz.
//  · Renkler VERTEX RENGİ: kart başına bir geometri, tek malzeme → yarışçı
//    başına TEK çizim çağrısı (eski kart ~25 ayrı Mesh'ti, 6 yarışçı ≈ 150
//    çağrı). Tekerlekler bütün yarışçılar için ortak InstancedMesh.
//  · Malzeme IŞIKLI ve PARLAK plastik (pürüzlülük 0.38 + oda ortam
//    yansıması + kenar ışığı): araştırma "plastik oyuncak hissi parlak
//    vurgudan ve kenar ışığından gelir" diyor. Dünya ışıksız (pişmiş);
//    kartların hareket eden parlaklığı onları dünyadan ayırır.
//  · Kafa gövdeye göre İRİ (figür boyunun ~%50'si): "küçük gövdede büyük
//    kafa sevimli okunur" (Minecraft oranları + EoW figürleri).
import * as THREE from "three";
import { BlokYigin } from "./_partiBlok";

const PX = 16;

/** Sol yarı: pahlı oyuncak yüzeyi; sağ yarı: sürücünün yüzü. */
export function karakterAtlasi(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = PX * 2; c.height = PX;
  const g = c.getContext("2d")!;
  // pah
  g.fillStyle = "#ececec"; g.fillRect(0, 0, PX, PX);
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, PX, 1); g.fillRect(0, 0, 1, PX);
  g.fillStyle = "#f6f6f6"; g.fillRect(1, 1, PX - 2, 1); g.fillRect(1, 1, 1, PX - 2);
  g.fillStyle = "#c4c4c4"; g.fillRect(0, PX - 1, PX, 1); g.fillRect(PX - 1, 0, 1, PX);
  g.fillStyle = "#d8d8d8"; g.fillRect(1, PX - 2, PX - 2, 1); g.fillRect(PX - 2, 1, 1, PX - 2);
  // yüz (16×16) — ten, iri parlak gözler, yanak, gülüş
  const ox = PX;
  const p = (x: number, y: number, r: string) => { g.fillStyle = r; g.fillRect(ox + x, y, 1, 1); };
  g.fillStyle = "#ffdcbc"; g.fillRect(ox, 0, PX, PX);
  g.fillStyle = "#f3c9a6"; g.fillRect(ox, PX - 1, PX, 1); g.fillRect(ox + PX - 1, 0, 1, PX);
  for (const gx of [3, 10]) {
    g.fillStyle = "#2b2440"; g.fillRect(ox + gx, 6, 3, 4);
    p(gx, 6, "#ffffff"); p(gx + 1, 6, "#ffffff"); p(gx + 2, 9, "#4b3f74");
  }
  g.fillStyle = "#ff9fb2"; g.fillRect(ox + 1, 10, 2, 2); g.fillRect(ox + 13, 10, 2, 2);
  for (const [x, y] of [[6, 11], [7, 12], [8, 12], [9, 11]]) p(x, y, "#b5465c");
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestMipmapLinearFilter;
  return t;
}

/** Işıklı kutu geometrisi yapıcısı (düz normaller, atlas UV, vertex rengi). */
class KutuYapici {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; renk: number[] = []; idx: number[] = [];
  n = 0;
  private yuz(
    a: THREE.Vector3Tuple, b: THREE.Vector3Tuple, c: THREE.Vector3Tuple, d: THREE.Vector3Tuple,
    nrm: THREE.Vector3Tuple, u0: number, u1: number, renk: THREE.Color,
  ) {
    this.pos.push(...a, ...b, ...c, ...d);
    for (let i = 0; i < 4; i++) { this.nor.push(...nrm); this.renk.push(renk.r, renk.g, renk.b); }
    this.uv.push(u0, 0, u0, 1, u1, 1, u1, 0);
    const n = this.n;
    this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    this.n += 4;
  }
  /**
   * Merkez (x,y,z) ve boyut (w,h,d) ile kutu. `on`: +Z yüzü YÜZ dokusuna
   * gider (sürücünün kafası). Model +Z'ye bakar (lookAt kuralı).
   */
  kutu(x: number, y: number, z: number, w: number, h: number, d: number, renk: THREE.Color, o: { on?: boolean; altYok?: boolean; matris?: THREE.Matrix4 } = {}) {
    const bas = this.pos.length;
    this.kutuEksende(x, y, z, w, h, d, renk, o);
    if (!o.matris) return;
    // Döndürülmüş kutu (direksiyon mili): köşeler matrisle, normaller döndürmesiyle taşınır.
    const v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(o.matris);
    for (let i = bas; i < this.pos.length; i += 3) {
      v.fromArray(this.pos, i).applyMatrix4(o.matris).toArray(this.pos, i);
      v.fromArray(this.nor, i).applyMatrix3(nm).normalize().toArray(this.nor, i);
    }
  }
  private kutuEksende(x: number, y: number, z: number, w: number, h: number, d: number, renk: THREE.Color, o: { on?: boolean; altYok?: boolean }) {
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2, z0 = z - d / 2, z1 = z + d / 2;
    const P0 = 0, P1 = 0.5, F0 = 0.5, F1 = 1;
    const beyaz = new THREE.Color(1, 1, 1);
    // Her yüz: a=alt, b=üst (aynı u), c=üst, d=alt; dışarıdan bakınca saat
    // yönünün TERSİ (ön yüz). Sarım yanlış olursa yüz görünmez olur.
    this.yuz([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], P0, P1, renk);
    this.yuz([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], P0, P1, renk);
    this.yuz([x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], [-1, 0, 0], P0, P1, renk);
    // +Z: bakan için sağ = +X → yüz dokusu aynalanmasın diye u ters verilir.
    if (o.on) this.yuz([x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1], [0, 0, 1], F1, F0, beyaz);
    else this.yuz([x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1], [0, 0, 1], P1, P0, renk);
    this.yuz([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [0, 0, -1], P0, P1, renk);
    if (!o.altYok) this.yuz([x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y0, z0], [0, -1, 0], P0, P1, renk);
  }
  geometri(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.renk, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

/** Kartların gövde renkleri: oyuncu ve botlar (oyun ve bekçi buradan okur). */
export const PLAYER_COLOR = 0x22c55e;
export const BOT_COLORS = [0xf59e0b, 0xef4444, 0x8b5cf6, 0x06b6d4, 0xec4899, 0x3b82f6, 0xf97316, 0x14b8a6, 0xa855f7] as const;

/** Erkek botların saç renkleri (bot numarasına göre). Başörtülü botta hiçbiri görünmez (bekçi `kartBot.test.ts`). */
export const SAC = [0x7a4a2e, 0xf2c14e, 0x3b2f4f, 0xc0562f, 0x5a3825, 0xe8a87c, 0x2b2b38, 0x9a5b2e] as const;

/**
 * 🧕 Kız botun başörtüsü (kask altından): baş kutusu örtü renginde (saç hiç çizilmez), yüzün iki yanında ve alnında
 * yüz düzleminin 0.1 önüne çıkan çerçeve (yüzü açık bırakır: gözler, yanaklar, ağız), boynu ve çene altını saran,
 * omza inen yaka. Kask, kulaklık ve ponpon üstte kalır. Ölçüler başın (±0.6, y 1.85–3.05, z −0.85–0.35) ve kaskın
 * (±0.66, alt 2.58, ön 0.32) dışında ya da içinde kalacak, hiçbir yüzle aynı düzleme düşmeyecek biçimde seçildi
 * (titreme bekçisi `kartBot.test.ts`). ⚠️ AYNI RENKTE de olsa iki örtü yüzü aynı düzleme düşmez: atlasın pah çerçevesi
 * her yüze kendi boyunda gerilir, üst üste binen iki aynı renk yüz çizgili titrer (ilk denemede yan parça ile boyun
 * parçasının dış yüzü ±0.64'te böyle titredi; bant, yan ve boyun parçasının önü bu yüzden 0.40 / 0.45 / 0.47).
 * ⚠️ ÖRTÜ KASKIN ALTINDA: alın bandı eskiden kaskın önünden 14 cm taşıyor, kaskın tepesine kadar çıkıyordu; önden örtü
 * kaskın ÜSTÜNE giyilmiş okunuyordu (denetçi, 21 Aralık 2026). Bant artık ince ve alçak (y 2.68–3.00, ön 0.40), üstünü
 * kız botta kaskın ön siperi (`kartKabugu`, ön 0.48) örter: önden bakınca kask → bant → yüz sırası.
 */
function basortusu(Y: KutuYapici, ortu: THREE.Color) {
  Y.kutu(0, 2.84, 0.35, 1.27, 0.32, 0.1, ortu);                 // alın bandı (kaskın siperinin altında, gözlerin üstünde)
  for (const sx of [-1, 1]) Y.kutu(sx * 0.61, 2.44, -0.205, 0.06, 1.32, 1.31, ortu);   // yüzün yanları, kulak, ense yanı
  Y.kutu(0, 1.805, -0.215, 1.3, 0.29, 1.37, ortu);              // boyun ve çene altı, omza iner
}

/**
 * Kart + sürücünün KABUK geometrisi (tekerlek ve direksiyon hariç; direksiyon `direksiyonDugumu`).
 * Ön = +Z (bkz. KartGame: `Object3D.lookAt` yerel +Z'yi hedefe çevirir).
 * `ortu`: kız botun başörtüsü rengi (yoksa saçlı erkek bot).
 * Sürücüsüz kabuk (oyuncunun kartı) direksiyon MİLİNİ taşır: mil dönmez, direksiyon ayrı düğümde döner.
 */
export function kartKabugu(renkHex: number, no: number, o: { surucu?: boolean; ortu?: number } = {}): { geo: THREE.BufferGeometry } {
  const Y = new KutuYapici();
  const govde = new THREE.Color(renkHex);
  const acik = govde.clone().lerp(new THREE.Color(1, 1, 1), 0.42);
  const koyu = new THREE.Color(0x4b4660);
  const metal = new THREE.Color(0xb9bccb);
  const ten = new THREE.Color(0xffdcbc);
  const sac = new THREE.Color(SAC[no % SAC.length]);
  // ── kart ──
  Y.kutu(0, 0.62, -0.05, 2.0, 0.45, 3.4, govde);                 // taban
  Y.kutu(0, 0.72, 1.85, 1.5, 0.55, 1.0, govde);                  // burun
  Y.kutu(0, 0.5, 2.38, 2.1, 0.3, 0.32, koyu);                    // tampon
  for (const sx of [-1, 1]) Y.kutu(sx * 1.08, 0.78, 0.0, 0.5, 0.55, 1.5, acik);   // yan dubalar
  Y.kutu(0, 1.0, -1.5, 1.3, 0.6, 0.7, metal);                    // motor
  for (const sx of [-0.35, 0.35]) Y.kutu(sx, 0.95, -1.95, 0.22, 0.22, 0.4, koyu);  // egzoz
  // Koltuk sırtı: oyuncunun kartında ALÇAK, dolaptaki çocuğun sırtındakiler (çanta, pelerin, numara) arkadan
  // görünsün; yüksek sırt çantanın ancak üst şeridini gösteriyordu (denetçi, 20 Aralık 2026).
  if (o.surucu === false) Y.kutu(0, 1.07, -0.88, 1.2, 0.5, 0.3, koyu);
  else Y.kutu(0, 1.32, -0.88, 1.2, 1.0, 0.3, koyu);
  Y.kutu(0, 1.78, -1.86, 2.4, 0.2, 0.7, govde);                  // kanat
  for (const sx of [-0.8, 0.8]) Y.kutu(sx, 1.42, -1.86, 0.15, 0.6, 0.15, koyu);
  // ── sürücü (iri kafalı figür) — yalnız BOTLARDA: oyuncunun sürücüsü dolaptaki çocuktur (`_kartSurucu.ts`) ──
  if (o.surucu !== false) {
    Y.kutu(0, 1.42, -0.3, 0.95, 0.85, 0.7, acik);                  // gövde (tulum)
    for (const sx of [-1, 1]) {
      Y.kutu(sx * 0.55, 1.58, 0.05, 0.28, 0.28, 0.75, acik);       // kol
      Y.kutu(sx * 0.42, 1.48, 0.5, 0.3, 0.3, 0.3, ten);            // el
    }
    const ortu = o.ortu === undefined ? null : new THREE.Color(o.ortu);
    Y.kutu(0, 2.45, -0.25, 1.2, 1.2, 1.2, ortu ?? sac, { on: true });   // kafa (ön yüz = yüz)
    if (ortu) basortusu(Y, ortu);
    Y.kutu(0, 2.86, -0.3, 1.32, 0.56, 1.24, govde);                 // kask (tepe)
    // Ense tepeden 2 cm DAR: aynı genişlikte yan yüzleri tepeninkiyle aynı düzlemdeydi; renk aynı olsa da atlasın pahı
    // her yüze kendi boyunda gerildiği için çizgili titriyordu (bekçi `kartBot.test.ts`, dokulu tarama).
    Y.kutu(0, 2.62, -0.92, 1.3, 0.5, 0.2, govde);                   // kask (ense)
    // Kız botta kaskın ön siperi alın bandının önüne iner: örtü kaskın ALTINDA okunur (`basortusu`).
    if (ortu) Y.kutu(0, 3.04, 0.35, 1.31, 0.16, 0.26, govde);       // kask (ön siper)
    Y.kutu(0, 3.24, -0.3, 0.36, 0.3, 0.36, new THREE.Color(0xfff7ed));  // ponpon
    for (const sx of [-1, 1]) Y.kutu(sx * 0.66, 2.42, -0.25, 0.14, 0.42, 0.42, new THREE.Color(0xfff7ed));  // kulaklık
  } else {
    // Direksiyon mili: direksiyonun ortasından öne ve aşağı inip burnun içinde biter (koyu, kare kesitli). Direksiyonla
    // dönmez: dönseydi kare kesitin köşesi dönüşte ayakkabılara ve bacaklara giriyordu.
    const m = new THREE.Matrix4().makeTranslation(0, DIREKSIYON.y, DIREKSIYON.z)
      .multiply(new THREE.Matrix4().makeRotationX(DIREKSIYON.milEgim))
      .multiply(new THREE.Matrix4().makeTranslation(0, 0, DIREKSIYON.mil / 2));
    Y.kutu(0, 0, 0, 0.08, 0.08, DIREKSIYON.mil, koyu, { matris: m });
  }
  return { geo: Y.geometri() };
}

/**
 * Direksiyon (yalnız oyuncunun kartında çizilir): sürücünün göğsünün hemen önünde, yüzü ONA dönük; üstü öne, altı karna
 * doğru yatık, mili öne ve aşağı inip kartın burnuna girer. Kullanıcı, 21 Aralık 2026: *"Bu bisiklet değil ki. Direksiyon
 * senin önünde olur, sana doğru eğimli olur."* ve (Elif'in ekran görüntüsünde) *"Direksiyon sanki full sağa veya sola
 * çevirmişsin de o şekilde tutuyorsun gibi … yarış arabalarının direksiyon dikdörtgene benzer bir şeydir."*: küçük yuvarlak
 * simit çapraz açıdan "sonuna kadar kırılmış" okunuyordu. Biçim kart direksiyonu: YATAY uzun dikdörtgen çerçeve
 * (`en` × `boy`), iki yanda dikey TUTAMAÇ, eller tutamaçların ortasında, üst çubukta sarı "düz" işareti.
 * `egim`: dik duruştan sürücüye doğru yatış (radyan). Mil kart kabuğundadır (`kartKabugu`), direksiyonla dönmez:
 * `milEgim` yataydan aşağı açısı, `mil` boyu; ucu burnun İÇİNDE biter.
 * `donus`: görünen en büyük dönüş (radyan, ~17°); eller direksiyonla döner, kollar dönmez. `elGeri`: el tutamaçtan biraz
 * sürücüye doğru durur ki kolun ucu ele değsin (kolun boyu karakterden gelir; kol elin ortasına çevrilir).
 * 🧕 Elif Ba (Endless Mum'un z 0.3 / eğim 0.35 / dönüş 0.35 değerleri burada çarpışıyordu): dönüşte yukarı kalkan el
 * Elif'in başörtüsünün çene altına (y ≥ 1.88, önü z 0.37) 7 cm giriyordu; direksiyon öne alınınca da aşağı inen el
 * ayakkabıların üstüne (y ≤ 1.42) ve çanta askısına değiyordu. Yer, eğim, dönüş ve `elGeri` her giyim × 11 dönüş
 * açısında kesin örtüşme (SAT) taramasıyla seçildi: daha dik eğim kalkan eli çenenin ÖNÜNDEN geçirir; dar pencere,
 * üst sınırı kolun boyu (kol ele uzanmalı, dönüşte dıştaki el yenden 5 cm'den fazla kopmamalı). Bekçi `kartSurucu.test.ts`.
 * Mil: 0.45 rad, 1.75 boy, ucu burnun ortasında; Mim'in ayakkabılarından ~6 cm uzak.
 */
export const DIREKSIYON = {
  y: 1.62, z: 0.345, egim: 0.6, milEgim: 0.45, mil: 1.75,
  en: 0.8, boy: 0.4, cubuk: 0.07, derin: 0.07, tutamac: 0.11, el: 0.24, elGeri: 0.04, donus: 0.3,
} as const;

/**
 * Direksiyon düğümü: kartın yerelinde yerine konmuş ve yatırılmış (oyun ve bekçi bunu çağırır). `ten` verilirse eller
 * (ten renginde yumruk kutuları) tutamaçlarda direksiyonla birlikte çizilir: tek geometri, köşe rengi. Oyun kartın
 * malzemesini verir (atlasın düz noktası, `ATLAS_DUZ_UV`): güç ışığı eli de yakar, ten yüzle aynı tonda.
 * Çevirmek için `direksiyonCevir`.
 */
export function direksiyonDugumu(mat: THREE.Material, ten?: number): THREE.Mesh {
  const m = new THREE.Mesh(direksiyonGeo(ten), mat);
  m.position.set(0, DIREKSIYON.y, DIREKSIYON.z);
  m.rotation.x = DIREKSIYON.egim;   // yerel +Z (direksiyonun ekseni) öne ve aşağı bakar: yüzü sürücüye
  return m;
}

/**
 * Direksiyonu ön tekerin açısına göre kendi düzleminde çevirir (kart direksiyonu ~1:1'e yakın; `donus`la sınırlı).
 * steer > 0 = sola: direksiyonun üstü sürücünün soluna (+X) gider.
 */
export function direksiyonCevir(m: THREE.Object3D, steer: number): void {
  m.rotation.z = Math.max(-DIREKSIYON.donus, Math.min(DIREKSIYON.donus, -steer * 2.2));
}
/**
 * Plastik oyuncak malzemesi + KENAR IŞIĞI (Fresnel). Araştırma tarifi:
 * `opaque_fragment`'tan hemen önce eklenir (r160'ta doğrulandı).
 */
export function plastik(o: THREE.MeshStandardMaterialParameters & { kenar?: number }): THREE.MeshStandardMaterial {
  const { kenar = 0.28, ...p } = o;
  const m = new THREE.MeshStandardMaterial({ roughness: 0.38, metalness: 0, ...p });
  m.onBeforeCompile = (s) => {
    s.uniforms.kenarRenk = { value: new THREE.Color(0xfff2d0) };
    s.uniforms.kenarGuc = { value: kenar };
    s.fragmentShader = "uniform vec3 kenarRenk; uniform float kenarGuc;\n" + s.fragmentShader.replace(
      "#include <opaque_fragment>",
      "outgoingLight += kenarRenk * kenarGuc * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);\n#include <opaque_fragment>",
    );
  };
  return m;
}

/** Sekizgen teker (blok dünyada yuvarlak silindir yabancı durur). */
export function tekerGeometrileri(): { lastik: THREE.BufferGeometry; jant: THREE.BufferGeometry } {
  return {
    lastik: new THREE.CylinderGeometry(0.62, 0.62, 0.55, 8, 1),
    jant: new THREE.CylinderGeometry(0.34, 0.34, 0.58, 8, 1),
  };
}

/** Kart atlasında pahın ortası (#ececec): düz renkli parçalar (sürücü, direksiyon) bütün köşelerinde bunu taşır. */
export const ATLAS_DUZ_UV: readonly [number, number] = [0.25, 0.5];

/**
 * Kart direksiyonu (ekseni yerel Z, uzun kenarı yerel X) + isteğe bağlı eller; hepsi kutu, tek geometri, uv'si atlasın
 * düz noktası. Çubuk uçları tutamaçların, orta kol göbeğin İÇİNDE biter (aynı düzlemde iki yüz titrer). Mil kabukta.
 */
export function direksiyonGeo(ten?: number): THREE.BufferGeometry {
  const { en, boy, cubuk, derin, tutamac, el, elGeri } = DIREKSIYON;
  const KOYU = 0x4b4660, TUTAMAC = 0x2b2b38, GOBEK = 0x3a3550, ISARET = 0xffd23f;
  const Y = new BlokYigin();
  for (const s of [-1, 1]) {
    Y.kutu(en, cubuk, derin, 0, s * (boy / 2 - cubuk / 2), 0, KOYU);              // üst ve alt çubuk
    Y.kutu(tutamac, boy + 0.02, tutamac, s * en / 2, 0, 0, TUTAMAC);             // yan tutamaç
    if (ten !== undefined) Y.kutu(el, el, el, s * en / 2, 0, -elGeri, ten);        // el, tutamacın ortasını kavrar
  }
  Y.kutu(en, 0.05, 0.05, 0, 0, 0, KOYU);                                          // orta kol (tutamaçtan tutamaca)
  Y.kutu(0.16, 0.12, 0.1, 0, 0, 0, GOBEK);                                        // göbek (mil arkasından girer)
  Y.kutu(0.06, cubuk + 0.02, derin + 0.02, 0, boy / 2 - cubuk / 2, 0, ISARET);    // "düz" işareti
  const g = Y.bitir();
  const n = g.getAttribute("position").count, uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { uv[i * 2] = ATLAS_DUZ_UV[0]; uv[i * 2 + 1] = ATLAS_DUZ_UV[1]; }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}
