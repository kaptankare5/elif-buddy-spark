// 👀 Kelime Çiftliği — KARAKTER HİÇ KAYBOLMAZ (ağaç, çatı, duvar arkasında).
//
// Kullanıcı (31 Ekim 2026, ekran görüntüleriyle): *"Karakter gözükmüyor, bir
// şeylerin altına arkasına geçince. Onu en güzel şekilde düzelt — başka oyunlar
// nasıl yapmış bak, Metacritic'i çok yüksek olanlar."* Kamera güneyden ~55°
// bakıyor; 5-9 blok yüksek ağaç taçları ve dükkânın tentesi kuzeylerindeki
// çocuğu tamamen örtüyordu.
//
// ARAŞTIRMA (`docs/ciftlik-tasarim.md` §4c): üç yerleşik çözüm var —
//  · Stardew Valley: oyuncu ağacın arkasına geçince AĞAÇ SOLAR.
//  · Baldur's Gate 3 / Divinity: Original Sin 2: kamera ile karakter ARASINDAKİ
//    geometride karakterin çevresinde YUMUŞAK BİR DELİK açılır; üstünde
//    yürünen zemin delinmez (yalnız arada kalan duvar/ağaç).
//  · Torchlight II / Hades: yine örtülen kısım soluk bir SİLUET olarak görünür.
// İkisini birlikte uyguluyoruz (biri ötekinin açığını kapatır):
//
// 1) PERDE — dünya malzemesinin (statik + dinamik blok örgüsü) gölgelendiricisinde
//    oyuncunun ekrandaki çevresinde, oyuncudan KAMERAYA DAHA YAKIN ve zeminden
//    yüksek parçalar DÜZENLİ NOKTA DESENİYLE (Bayer 4×4) atlanır. Gerçek
//    saydamlık değil "dither": sıralama sorunu yok, opak çizim yolunda kalır
//    (telefonda ucuz). Kenar yumuşak (iç %55 tam, dışa doğru solar), derinlikte
//    de yumuşak (karakterin hemen yanındaki yüz bir anda delinmez). Karakterin
//    üstü (çekirdek) tamamen açılır; ÇEVRESİNDE pikselin %20'si kalır: ağaç
//    kaybolmaz, "tül" olur — çocuk neyin arkasında olduğunu görür.
// 2) SİLUET — perdenin bıraktığı kısım (zemine yakın alçak duvar, çit, delik
//    dışı) için oyuncu, atı ve evcil dostu ikinci kez, YALNIZ önünde bir şey
//    varken (depthFunc GreaterDepth) açık sarı ve yarı saydam çizilir.
//    ⚠️ KENDİ ÜSTÜNE ÇİZİLMEZ: karakter görünür piksellerine şablon (stencil)
//    1 yazar, siluet yalnız şablonu 1 OLMAYAN yere çizilir ve oraya da 1 yazar.
//    Şablonsuz sürümde kolun/bacağın arkada kalan kısmı gövdenin üstüne sarı
//    lekeler halinde biniyor, üst üste binen parçalar ikinci kez boyanıyordu.
import * as THREE from "three";

/** Perdenin kuralları — TS ikizi (`perdeAgirligi`) ve GLSL aynı sayılardan kurulur. */
export const PERDE = {
  /** Zeminden bu kadar YÜKSEK parçalar delinebilir (yürünen zemin, ekin, çimen hiç). */
  tabanPay: 0.9,
  /** Taban kenarı yumuşatması (blok). */
  tabanGecis: 0.6,
  /** Oyuncudan en az bu kadar ÖNDE (kameraya yakın) olan delinir (blok). */
  onPay: 0.05,
  /** Önde olma yumuşatması (blok) — yanındaki yüz bir anda delinmesin.
   *  ⚠️ 1.2'de ata binen çocuğun başı ağaç tacının İÇİNE giriyor, hemen önündeki
   *  yapraklar yarım delindiği için karakter sık bir nokta deseninin ardında kalıyordu. */
  derinlikGecis: 0.6,
  /**
   * Delik yarıçapı (dünya birimi, oyuncunun derinliğinde). Delik bir DAİRE değil, karakterin gövdesi
   * boyunca uzanan bir KAPSÜLDÜR (`kapsulAlt..kapsulUst`, göğüs merkezine göre). ⚠️ 17 Kasım 2026: eski
   * 1.45'lik daire karakterin başının 1 blok üstüne taşıyordu; Aşçı'nın tentesinin ÖNÜNDE duran çocuk
   * için tentenin ön kenarı nokta nokta soluyordu (çatı karakteri örtmediği hâlde). Kural: çatı yalnız
   * karakteri gerçekten örtüyorsa solar — delik gövdenin ekrandaki izinden ancak biraz taşar.
   */
  yaricap: 0.8,
  /** Ata binerken (karakter + at daha büyük). */
  binisYaricap: 1.2,
  /** Perdenin merkezi: karakterin göğsü (ayaktan yükseklik; ata binince daha yukarıda). */
  gogusY: 0.9,
  binisGogusY: 1.25,
  /** Kapsülün ekseni: göğüs merkezinin bu kadar altından bu kadar üstüne (dünya birimi, dikey). */
  kapsulAlt: 0.6,
  kapsulUst: 0.35,
  binisKapsulAlt: 0.85,
  binisKapsulUst: 0.75,
  /**
   * KÜRE (Baldur's Gate 3'ün "oyuncu çevresinde küre maskesi"): karakterin İÇİNE
   * girdiği yapraklar (ata binince baş ağaç tacında) derinlikte "önde" değil,
   * aynı hizada — ekran dairesi tek başına onları delmiyordu. Karakterin
   * merkezine bu kadar yakın (dünya birimi) parçalar da delinir; yalnız
   * karakterden GERİDE kalmayanlar (arkadaki duvarda gereksiz delik açılmasın).
   */
  kureIc: 1.0,
  kureDis: 1.7,
  /** Küre etkisi karakterden bu kadar geride kalan parçada söner (blok). */
  kureArka: 0.5,
  /** Yarıçapın bu oranına kadar tam etki, sonra kenara doğru solar. */
  icOran: 0.55,
  /** En çok bu oranda piksel atlanır (kalan "tül" — ağaç kaybolmasın). */
  azami: 0.8,
  /**
   * ÇEKİRDEK: yarıçapın bu oranının içi TAMAMEN açılır (tül yok). Karakterin
   * kendisi buraya düşer; tül yalnız çevresinde kalır. Çekirdeksiz sürümde ata
   * binen çocuk %20'lik yaprak noktalarının ardında "kafeste" gibi görünüyordu.
   */
  cekirdekIc: 0.3,
  cekirdekDis: 0.5,
};

export interface PerdeUniform {
  uPerdeMerkez: { value: THREE.Vector2 };
  /** Kapsül ekseninin ekrandaki iki ucu (çizim tamponu pikseli): ayak tarafı · baş tarafı. */
  uPerdeAlt: { value: THREE.Vector2 };
  uPerdeUst: { value: THREE.Vector2 };
  uPerdeDunya: { value: THREE.Vector3 };
  uPerdeYaricap: { value: number };
  uPerdeDerinlik: { value: number };
  uPerdeTaban: { value: number };
}

export function perdeUniformlari(zeminY: number): PerdeUniform {
  return {
    uPerdeMerkez: { value: new THREE.Vector2() },
    uPerdeAlt: { value: new THREE.Vector2() },
    uPerdeUst: { value: new THREE.Vector2() },
    uPerdeDunya: { value: new THREE.Vector3(0, -999, 0) },
    uPerdeYaricap: { value: 0 },
    uPerdeDerinlik: { value: 0 },
    uPerdeTaban: { value: zeminY + PERDE.tabanPay },
  };
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Bir dünya parçasının (pikselinin) ATLANMA olasılığı 0..1 — gölgelendiricinin
 * TS ikizi (bekçi bunu sınar). `px`: ekrandaki konumu (çizim tamponu pikseli),
 * `y`: dünya yüksekliği, `z`: kameraya uzaklığı (görüş derinliği).
 */
/** (px, py) noktasının [a, b] doğru parçasına uzaklığı (kapsülün ekseni; a = b ise düz uzaklık). */
export function parcaUzakligi(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy;
  const t = l2 > 1e-9 ? Math.min(1, Math.max(0, ((px - ax) * vx + (py - ay) * vy) / l2)) : 0;
  return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
}

export function perdeAgirligi(
  parca: { px: number; py: number; y: number; z: number; dunya?: [number, number, number] },
  u: { merkezX: number; merkezY: number; yaricap: number; derinlik: number; taban: number; dunya?: [number, number, number]; kapsul?: [number, number, number, number] },
): number {
  if (u.yaricap <= 0 || parca.y <= u.taban) return 0;
  let onde = smooth(PERDE.onPay, PERDE.onPay + PERDE.derinlikGecis, u.derinlik - parca.z);
  if (parca.dunya && u.dunya) {
    const m = Math.hypot(parca.dunya[0] - u.dunya[0], parca.dunya[1] - u.dunya[1], parca.dunya[2] - u.dunya[2]);
    const kure = (1 - smooth(PERDE.kureIc, PERDE.kureDis, m)) * (1 - smooth(0, PERDE.kureArka, parca.z - u.derinlik));
    onde = Math.max(onde, kure);
  }
  const k = u.kapsul ?? [u.merkezX, u.merkezY, u.merkezX, u.merkezY];
  const d = parcaUzakligi(parca.px, parca.py, k[0], k[1], k[2], k[3]);
  const daire = 1 - smooth(u.yaricap * PERDE.icOran, u.yaricap, d);
  const yuk = smooth(u.taban, u.taban + PERDE.tabanGecis, parca.y);
  const cekirdek = 1 - smooth(u.yaricap * PERDE.cekirdekIc, u.yaricap * PERDE.cekirdekDis, d);
  return onde * yuk * Math.max(daire * PERDE.azami, cekirdek);
}

const f = (n: number) => n.toFixed(4);

/** Dünya malzemesine perdeyi takar (aynı uniform nesneleri paylaşılır). */
export function perdeTak(mat: THREE.Material, u: PerdeUniform) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vPerdeZ;\nvarying vec3 vPerdeDunya;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvPerdeZ = -mvPosition.z;\nvPerdeDunya = (modelMatrix * vec4(transformed, 1.0)).xyz;",
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform vec2 uPerdeMerkez; uniform vec2 uPerdeAlt; uniform vec2 uPerdeUst; uniform vec3 uPerdeDunya; uniform float uPerdeYaricap; uniform float uPerdeDerinlik; uniform float uPerdeTaban;
varying float vPerdeZ; varying vec3 vPerdeDunya;
float perdeBayer2(vec2 a) { a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); }
float perdeBayer4(vec2 a) { return perdeBayer2(0.5 * a) * 0.25 + perdeBayer2(a); }
float perdeKapsul(vec2 p) { vec2 v = uPerdeUst - uPerdeAlt; float l2 = dot(v, v);
  float t = l2 > 1e-6 ? clamp(dot(p - uPerdeAlt, v) / l2, 0.0, 1.0) : 0.0; return distance(p, uPerdeAlt + v * t); }`,
      )
      .replace(
        "void main() {",
        `void main() {
  if (uPerdeYaricap > 0.0 && vPerdeDunya.y > uPerdeTaban) {
    float onde = smoothstep(${f(PERDE.onPay)}, ${f(PERDE.onPay + PERDE.derinlikGecis)}, uPerdeDerinlik - vPerdeZ);
    float kure = (1.0 - smoothstep(${f(PERDE.kureIc)}, ${f(PERDE.kureDis)}, distance(vPerdeDunya, uPerdeDunya)))
      * (1.0 - smoothstep(0.0, ${f(PERDE.kureArka)}, vPerdeZ - uPerdeDerinlik));
    onde = max(onde, kure);
    float pd = perdeKapsul(gl_FragCoord.xy);
    float daire = 1.0 - smoothstep(uPerdeYaricap * ${f(PERDE.icOran)}, uPerdeYaricap, pd);
    float yuk = smoothstep(uPerdeTaban, uPerdeTaban + ${f(PERDE.tabanGecis)}, vPerdeDunya.y);
    float cekirdek = 1.0 - smoothstep(uPerdeYaricap * ${f(PERDE.cekirdekIc)}, uPerdeYaricap * ${f(PERDE.cekirdekDis)}, pd);
    if (perdeBayer4(gl_FragCoord.xy) < onde * yuk * max(daire * ${f(PERDE.azami)}, cekirdek)) discard;
  }`,
      );
  };
  mat.customProgramCacheKey = () => "ciftlik-perde";
  mat.needsUpdate = true;
}

const _v = new THREE.Vector3();
const _boyut = new THREE.Vector2();

/** Her karede: oyuncunun ekrandaki yeri, derinliği ve delik yarıçapı (çizim tamponu pikseli). */
export function perdeGuncelle(
  u: PerdeUniform, kamera: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer,
  merkez: THREE.Vector3, binis: boolean, acik: boolean,
) {
  if (!acik) { u.uPerdeYaricap.value = 0; return; }
  u.uPerdeDunya.value.copy(merkez);
  kamera.updateMatrixWorld();
  renderer.getDrawingBufferSize(_boyut);
  _v.copy(merkez).applyMatrix4(kamera.matrixWorldInverse);
  const derinlik = -_v.z;
  if (derinlik <= 0.1) { u.uPerdeYaricap.value = 0; return; }
  const ekrana = (hedef: THREE.Vector2, dy: number) => {
    _v.copy(merkez); _v.y += dy; _v.project(kamera);
    hedef.set((_v.x * 0.5 + 0.5) * _boyut.x, (_v.y * 0.5 + 0.5) * _boyut.y);
  };
  ekrana(u.uPerdeMerkez.value, 0);
  ekrana(u.uPerdeAlt.value, -(binis ? PERDE.binisKapsulAlt : PERDE.kapsulAlt));
  ekrana(u.uPerdeUst.value, binis ? PERDE.binisKapsulUst : PERDE.kapsulUst);
  u.uPerdeDerinlik.value = derinlik;
  // Bu derinlikte 1 dünya birimi kaç piksel?
  const pikselBirim = _boyut.y / (2 * derinlik * Math.tan((kamera.fov * Math.PI) / 360));
  u.uPerdeYaricap.value = (binis ? PERDE.binisYaricap : PERDE.yaricap) * pikselBirim;
}

/**
 * Bir DÜNYA noktasının bu karedeki atlanma olasılığı (gölgelendiricinin yaptığını CPU'da tekrarlar):
 * `perdeGuncelle`'nin yazdığı uniform'lar + aynı kamera. Bekçi, gerçek bir çatının köşelerini buna verir.
 */
export function perdeAgirligiDunya(
  nokta: THREE.Vector3, u: PerdeUniform, kamera: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer,
): number {
  kamera.updateMatrixWorld();
  renderer.getDrawingBufferSize(_boyut);
  _v.copy(nokta).applyMatrix4(kamera.matrixWorldInverse);
  const z = -_v.z;
  _v.copy(nokta).project(kamera);
  const m = u.uPerdeMerkez.value, a = u.uPerdeAlt.value, b = u.uPerdeUst.value, w = u.uPerdeDunya.value;
  return perdeAgirligi(
    { px: (_v.x * 0.5 + 0.5) * _boyut.x, py: (_v.y * 0.5 + 0.5) * _boyut.y, y: nokta.y, z, dunya: [nokta.x, nokta.y, nokta.z] },
    { merkezX: m.x, merkezY: m.y, yaricap: u.uPerdeYaricap.value, derinlik: u.uPerdeDerinlik.value, taban: u.uPerdeTaban.value, dunya: [w.x, w.y, w.z], kapsul: [a.x, a.y, b.x, b.y] },
  );
}

/*
 * 🪧 TABELA HUD'IN ALANINA GİRMEZ (17 Kasım 2026, kapı klibi: "Lokanta" ve "Demirci" tabelaları üstteki
 * görev kartının ve göstergelerin ALTINA giriyordu; kart yarı saydam olduğu için iki yazı üst üste
 * okunuyordu). Kural: bir yapının tabelası HUD kutularından birine değerse solar ve gizlenir; HUD'dan
 * çıkınca geri gelir. Kutu biçimi CSS pikseli, tuvalin sol üstüne göre.
 */
export interface EkranKutusu { x0: number; y0: number; x1: number; y1: number }
/** Tabelanın HUD'a değmesine bu kadar piksel kala solmaya başlar. */
export const TABELA_HUD_PAY = 10;
/** Tabelanın görünürlüğü 0..1: HUD kutularından birine değiyorsa 0, `TABELA_HUD_PAY` dışında 1. */
export function tabelaHudGorunurlugu(tabela: EkranKutusu, hud: readonly EkranKutusu[]): number {
  let en = Infinity;
  for (const h of hud) {
    const dx = Math.max(h.x0 - tabela.x1, tabela.x0 - h.x1, 0);
    const dy = Math.max(h.y0 - tabela.y1, tabela.y0 - h.y1, 0);
    en = Math.min(en, Math.hypot(dx, dy));
  }
  return en >= TABELA_HUD_PAY ? 1 : smooth(0, TABELA_HUD_PAY, en);
}

/** Siluet rengi: açık sarı (yeşil yaprakta da kırmızı tentede de seçilir). */
export const SILUET_RENK = 0xfff1a8;
export const SILUET_OPAKLIK = 0.6;
let _siluetMat: THREE.MeshBasicMaterial | null = null;
function siluetMalzemesi(): THREE.MeshBasicMaterial {
  if (_siluetMat) return _siluetMat;
  _siluetMat = new THREE.MeshBasicMaterial({
    color: SILUET_RENK, transparent: true, opacity: SILUET_OPAKLIK,
    depthWrite: false, depthFunc: THREE.GreaterDepth,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc,
    stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.ReplaceStencilOp,
  });
  return _siluetMat;
}

/**
 * Karakterin gövdesine siluet ekler: her parçanın malzemesi şablona 1 yazan bir
 * KOPYA olur (paylaşılan renk malzemeleri bozulmasın) ve aynı geometriyle bir
 * siluet çocuğu takılır (animasyonu kendiliğinden izler). Gölge düzlemine
 * dokunulmaz (gövdenin değil grubun çocuğu).
 */
export function siluetEkle(govde: THREE.Object3D) {
  const parcalar: THREE.Mesh[] = [];
  // Bir kez: siluet parçasının kendisi ve zaten işlenmiş parça atlanır.
  govde.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.userData.siluet && !o.userData.siluetli) parcalar.push(o as THREE.Mesh); });
  const sablonlu = (m: THREE.Material) => {
    const k = m.clone();
    k.stencilWrite = true; k.stencilRef = 1;
    k.stencilFunc = THREE.AlwaysStencilFunc; k.stencilZPass = THREE.ReplaceStencilOp;
    return k;
  };
  for (const p of parcalar) {
    p.material = Array.isArray(p.material) ? p.material.map(sablonlu) : sablonlu(p.material);
    const s = new THREE.Mesh(p.geometry, siluetMalzemesi());
    s.userData.siluet = true;
    // Saydam geçişin EN SONUNDA: yapraklar/su/parçacıklar derinliğini yazdıktan sonra.
    s.renderOrder = 50;
    s.raycast = () => {};
    p.add(s);
    p.userData.siluetli = true;
  }
}

/** Siluetleri aç/kapat (geliştirmede önce/sonra kıyası için). */
export function siluetGoster(govde: THREE.Object3D, acik: boolean) {
  govde.traverse((o) => { if (o.userData.siluet) o.visible = acik; });
}
