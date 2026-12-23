// DOLAP ÖNİZLEMESİ (Endless Mum'dan taşındı) — Parti'nin blok karakter kurucusuyla (`_partiKarakter.ts`) küçük three.js sahneleri.
//
// ⚠️ KOPYA YOK: karakter oyundaki kurucuyla kurulur; dolapta görünen, oyunda koşanın aynısıdır.
// ⚠️ BAĞLAM SAYISI: tarayıcı aynı anda ~16 WebGL bağlamına izin verir. Canlı önizleme TEK bağlamdır (sayfa
// kapanınca bırakılır); döşeme resimleri tek bir geçici bağlamda toptan çizilir ve bağlam hemen bırakılır.
// Işık Parti'nin gündüz bütçesindedir (`_partiTema.ts` → yarım küre + güneş ≈ π): renkler oyundakiyle aynı görünür.
import * as THREE from "three";
import { KARAKTER_BAS_UST, partiKarakterKur, partiKarakterOrtak, type PartiKarakterTanim } from "./_partiKarakter";

type Birak = <T extends { dispose(): void }>(x: T) => T;

/** @param uzaklik kameranın karaktere uzaklığı (döşemede daha yakın: küçük karede karakter büyük görünsün). */
function sahneKur(uzaklik = 8.4, alcak = false): { scene: THREE.Scene; camera: THREE.PerspectiveCamera } {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xa9c98f, 1.5));
  const gunes = new THREE.DirectionalLight(0xfff3d0, 2.1);
  // Kameranın sağ üst önünden: yüz ve sırt aydınlık kalır.
  gunes.position.set(4, 9, 10);
  scene.add(gunes);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  // ⚠️ Elif Ba'da takke var ve kıvırcık saçta başlık saçın ÜSTÜNE oturur (baş üstünden ~%22 yüksek): 0.55'te
  // döşemede takkenin tepesi kesiliyordu. Orta biraz yukarıda, döşeme kamerası biraz uzakta (`karakterResimleri`).
  const ortaY = KARAKTER_BAS_UST * 0.6;
  camera.position.set(0, ortaY + uzaklik * 0.1, uzaklik);
  camera.lookAt(0, ortaY, 0);
  // Alçak kamera: etek ucunun ALTI görünür (uzun tunik ↔ şalvar).
  if (alcak) { camera.position.set(0, 0.35, uzaklik * 0.95); camera.lookAt(0, KARAKTER_BAS_UST * 0.55, 0); }
  return { scene, camera };
}

/**
 * Karakter yönü: 0 = sırtı kameraya (oyundaki gibi), π = yüzü kameraya.
 * Döşemeler ve dökümler 3/4 ÖNDEN bakar (yüz + saçın yanı + çantanın kenarı birlikte okunur).
 */
export const UC_DORTTE_ON = Math.PI - 0.62;
/** 3/4 ARKADAN: saç biçimi (at kuyruğu, örgü, topuz) ve sırt eşyası ancak arkadan ayrışır; oyunda da kamera arkadadır. */
export const UC_DORTTE_ARKA = 0.7;

/** Canlı önizleme: yavaşça döner; `goster` karakteri değiştirir. Dönen nesneyi `birak()` ile kapat. */
export function canliOnizleme(canvas: HTMLCanvasElement): { goster(t: PartiKarakterTanim): void; birak(): void } {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const { scene, camera } = sahneKur();
  const ortakAtilacak: { dispose(): void }[] = [];
  const ortak = partiKarakterOrtak(<T extends { dispose(): void }>(x: T) => { ortakAtilacak.push(x); return x; });
  let karakter: { group: THREE.Group; at: { dispose(): void }[] } | null = null;
  let aci = UC_DORTTE_ON;
  let son = performance.now();
  let raf = 0;
  const hareket = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0.3 : 1;

  const boyutla = () => {
    const w = canvas.clientWidth || 300, h = canvas.clientHeight || 300;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  boyutla();
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(boyutla) : null;
  ro?.observe(canvas);

  const kare = (an: number) => {
    const dt = Math.min(0.05, (an - son) / 1000);
    son = an;
    aci += dt * 0.6 * hareket;
    if (karakter) karakter.group.rotation.y = aci;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(kare);
  };
  raf = requestAnimationFrame(kare);

  return {
    goster(t) {
      if (karakter) {
        scene.remove(karakter.group);
        karakter.at.forEach((x) => x.dispose());
      }
      const at: { dispose(): void }[] = [];
      const birak: Birak = (x) => { at.push(x); return x; };
      const k = partiKarakterKur(t, { ortak, birak });
      k.golge.visible = false;                     // zeminsiz sahnede gölge düz gri bir kare gibi duruyordu
      k.group.rotation.y = aci;
      scene.add(k.group);
      karakter = { group: k.group, at };
    },
    birak() {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      karakter?.at.forEach((x) => x.dispose());
      ortakAtilacak.forEach((x) => x.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

/** Döşeme resimlerini çizen TEK geçici bağlam (dolap sayfası açıkken yeniden kullanılır; sekme değişimi yeni bağlam açmaz). */
let cizici: { renderer: THREE.WebGLRenderer; canvas: HTMLCanvasElement; boy: number } | null = null;

function ciziciAl(boy: number): { renderer: THREE.WebGLRenderer; canvas: HTMLCanvasElement } {
  if (cizici && cizici.boy === boy) return cizici;
  resimCiziciniBirak();
  const canvas = document.createElement("canvas");
  canvas.width = boy; canvas.height = boy;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(boy, boy, false);
  cizici = { renderer, canvas, boy };
  return cizici;
}

/** Döşeme çizicisinin bağlamını bırakır (dolap sayfası kapanınca; `tut` verilmeyen çağrı kendisi bırakır). */
export function resimCiziciniBirak(): void {
  if (!cizici) return;
  cizici.renderer.dispose();
  cizici.renderer.forceContextLoss();
  cizici = null;
}

/**
 * Bir dizi karakterin durağan resmi (PNG adresleri). WebGL yoksa boş dizi (döşeme renk örneği + adla kalır).
 * @param aci karakter yönü (bkz. `UC_DORTTE_ON`)
 * @param kutla kollar havada (sonuç ekranı; Parti'nin zıplama duruşundaki kol açısı)
 * @param alcak alçak kamera (Elif'in kıyafet döşemeleri: giysinin boyu ayrışsın)
 * @param tut bağlamı açık tut (art arda çizen sayfa; sonunda `resimCiziciniBirak`). Verilmezse çizim bitince bırakılır.
 */
export function karakterResimleri(
  tanimlar: readonly PartiKarakterTanim[],
  o: { boy?: number; aci?: number; tut?: boolean; kutla?: boolean; alcak?: boolean } = {},
): string[] {
  if (tanimlar.length === 0) return [];
  let c: { renderer: THREE.WebGLRenderer; canvas: HTMLCanvasElement };
  try { c = ciziciAl(o.boy ?? 160); } catch { resimCiziciniBirak(); return []; }
  const { scene, camera } = sahneKur(7.4, o.alcak);
  const at: { dispose(): void }[] = [];
  const birak: Birak = (x) => { at.push(x); return x; };
  const sonuc: string[] = [];
  try {
    const ortak = partiKarakterOrtak(birak);
    for (const t of tanimlar) {
      const k = partiKarakterKur(t, { ortak, birak });
      k.group.rotation.y = o.aci ?? UC_DORTTE_ON;
      if (o.kutla) for (const kol of k.arms) kol.rotation.x = -2.4;
      k.golge.visible = false;
      scene.add(k.group);
      c.renderer.render(scene, camera);
      sonuc.push(c.canvas.toDataURL("image/png"));
      scene.remove(k.group);
    }
  } catch {
    return [];
  } finally {
    at.forEach((x) => x.dispose());
    if (!o.tut) resimCiziciniBirak();
  }
  return sonuc;
}
