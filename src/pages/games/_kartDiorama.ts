// 🔍 KELİME YARIŞI — DİORAMA EFEKTİ (odak bandı + renk + vinyet, TEK geçiş).
//
// Zelda: Echoes of Wisdom / Link's Awakening'in "oyuncak dioraması" hissi
// büyük ölçüde EKRANIN ÜST ve ALT kenarının bulanıklaşmasından gelir
// (tilt-shift). Araştırma (`docs/yaris-tasarim.md`):
//  · Held vd. 2010: bulanıklık beyne MUTLAK ölçek söyler — dikey bir
//    bulanıklık eğimi sahneyi "küçük" gösterir. Takip kamerasında yol ekranın
//    yukarısına doğru uzaklaştığı için dikey bant derinlikle kabaca örtüşür.
//  · Netlik bandı kartın ve SIRADAKİ KAPININ olduğu yerde: kapı panoları ve
//    harfler ASLA bulanıklaşmamalı (çocuk okuyacak).
//  · Mobilde her tam ekran geçiş pahalı: three.js'in hazır tilt-shift'i iki
//    ayrı 9 dokunuşlu geçiş. Burada TEK geçiş: sahne mipmap'li bir hedefe
//    çizilir, bulanıklık hazır mip düzeyinden okunur (önceden küçültülmüş
//    kopya = ucuz bulanıklık). Renk doygunluğu ve vinyet aynı geçişte.
//  · Bulanıklık yarıçapı EKRAN YÜKSEKLİĞİNİN ORANI (piksel değil): Switch 2
//    sürümünde DOF yüksek çözünürlükte "sığlaştı" çünkü pikselle tanımlıydı.
// ⚠️ Zayıf cihazda kapanır (çağıran karar verir: `etkin`), WebGL1'de hiç
// kurulmaz (`textureLod` gerekir).
import * as THREE from "three";
import { parcaParcaDerle } from "./_sahneHazirlik";

export interface Diorama {
  etkin: boolean;
  /** Sahneyi çizer (etkinse hedefe + birleştirme, değilse doğrudan). */
  ciz: (sahne: THREE.Scene, kamera: THREE.Camera) => void;
  /**
   * Sahnenin gölgelendiricilerini İLK KAREDEN ÖNCE, sayfayı dondurmadan
   * derletir; söz, programlar çizime hazır olunca çözülür (`parcaParcaDerle`,
   * `_sahneHazirlik.ts`; ölçüm ve gerekçe orada).
   * ⚠️ Program anahtarı çizim hedefine bağlı (hedefe çizerken çıkış doğrusal,
   * ekrana çizerken sRGB): derleme `ciz` ile AYNI hedef seçiliyken yapılır,
   * yoksa yanlış program derlenir ve ilk kare yine bekler.
   */
  derle: (sahne: THREE.Scene, kamera: THREE.Camera) => Promise<void>;
  /**
   * Efekti KAPATIR (zayıf cihaz kararı) ama önce ekrana çizimin programlarını
   * karelere bölerek derler; o sırada efekt açık kalır. Söz, `etkin`
   * false olunca çözülür; tekrar çağrı aynı sözü döndürür.
   * ⚠️ Doğrudan `etkin = false` YAPMA: ekrana çizim başka program anahtarı
   * (sRGB çıkış) ister. Ölçüldü (Kasım 2026, `baslangic3b.cjs YAZILIM=1`): yarış
   * ortasında 18 program tek karede senkron derleniyordu (285-490 ms donma).
   * Isıtma çizimi (tam ekran ya da 1×1 makas) burada DENENDİ ve kapanıştan
   * ~0,4-0,6 sn sonraki ikinci uzun kareyi BÜYÜTTÜ (300-380 → 470-730 ms): yok.
   */
  kapat: (sahne: THREE.Scene, kamera: THREE.Camera) => Promise<void>;
  dispose: () => void;
}

/**
 * Netlik bandı (ekran yüksekliği oranı, alttan). Araştırmanın başlangıç
 * değeri merkez 0.40-0.45 idi; ekran taramasında (Kasım 2026, dikey telefon)
 * kart alttan ~%30'da, kapı panoları yaklaşırken ~%69-72'de duruyor — bant
 * ikisini de NET tutacak şekilde ortalandı: [0.29, 0.71] tam net, üstü ve
 * altı yumuşakça bulanır (altta yarı güçte).
 */
export const ODAK = { merkez: 0.5, yari: 0.21, yumusak: 0.2, altGuc: 0.5, yaricap: 0.018 };

export function dioramaKur(renderer: THREE.WebGLRenderer, o: { msaa: boolean }): Diorama {
  const boyut = new THREE.Vector2();
  renderer.getDrawingBufferSize(boyut);
  const hedef = new THREE.WebGLRenderTarget(Math.max(1, boyut.x), Math.max(1, boyut.y), {
    samples: o.msaa ? 4 : 0,
    type: THREE.UnsignedByteType,
    colorSpace: THREE.SRGBColorSpace,      // 8 bitte koyu tonlar bantlaşmasın
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
  });
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: hedef.texture },
      coz: { value: new THREE.Vector2(boyut.x, boyut.y) },
      merkez: { value: ODAK.merkez }, yari: { value: ODAK.yari }, yumus: { value: ODAK.yumusak },
      altGuc: { value: ODAK.altGuc }, maksLod: { value: 3 },
      doygunluk: { value: 1.1 }, vinyet: { value: 0.28 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform vec2 coz;
      uniform float merkez, yari, yumus, altGuc, maksLod, doygunluk, vinyet;
      varying vec2 vUv;
      void main() {
        float d = vUv.y - merkez;
        float t = smoothstep(yari, yari + yumus, abs(d));
        if (d < 0.0) t *= altGuc;
        vec3 c = texture(tDiffuse, vUv).rgb;
        float lod = t * maksLod;
        if (lod > 0.05) {
          // Seçilen mip düzeyi + dört köşegen dokunuş: kutu süzgecinin köşeli izi yumuşar.
          vec2 px = exp2(lod) / coz * 0.7;
          vec3 b = textureLod(tDiffuse, vUv, lod).rgb * 0.4;
          b += textureLod(tDiffuse, vUv + vec2( px.x,  px.y), lod).rgb * 0.15;
          b += textureLod(tDiffuse, vUv + vec2(-px.x,  px.y), lod).rgb * 0.15;
          b += textureLod(tDiffuse, vUv + vec2( px.x, -px.y), lod).rgb * 0.15;
          b += textureLod(tDiffuse, vUv + vec2(-px.x, -px.y), lod).rgb * 0.15;
          c = mix(c, b, smoothstep(0.0, 0.5, t));
        }
        // oyuncak doygunluğu (yakın plan) + yumuşak vinyet
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, doygunluk);
        vec2 q = vUv - 0.5;
        c *= 1.0 - vinyet * dot(q, q) * 2.2;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
    depthTest: false,
    depthWrite: false,
  });
  // Tam ekran TEK üçgen (iki üçgenli dörtgenin köşegen dikişi yok).
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const ucgen = new THREE.Mesh(geo, mat);
  ucgen.frustumCulled = false;
  const birlesim = new THREE.Scene();
  birlesim.add(ucgen);
  const kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  /** `dispose` sonrası parça parça okuma durur (silinmiş programa dokunmaz). */
  let kapandi = false;
  let kapanis: Promise<void> | null = null;
  const d: Diorama = {
    etkin: renderer.capabilities.isWebGL2,
    ciz: (sahne, kamera) => {
      if (!d.etkin) { renderer.setRenderTarget(null); renderer.render(sahne, kamera); return; }
      renderer.getDrawingBufferSize(boyut);
      if (hedef.width !== boyut.x || hedef.height !== boyut.y) hedef.setSize(boyut.x, boyut.y);
      (mat.uniforms.coz.value as THREE.Vector2).set(boyut.x, boyut.y);
      // yarıçap ekran yüksekliğinin oranı → mip düzeyi
      mat.uniforms.maksLod.value = Math.max(0.5, Math.log2(Math.max(2, boyut.y * ODAK.yaricap)));
      renderer.setRenderTarget(hedef);
      renderer.render(sahne, kamera);
      renderer.setRenderTarget(null);
      renderer.render(birlesim, kam);
    },
    // Bkz. `_sahneHazirlik.ts`: birleştirme sahnesi ekrana, oyun sahnesi hedefe çizilir.
    derle: (sahne, kamera) => parcaParcaDerle(renderer, [
      ...(d.etkin ? [{ kok: birlesim, kamera: kam, hedef: null, butun: true }] : []),
      { kok: sahne, kamera, sahne, hedef: d.etkin ? hedef : null },
    ], () => kapandi),
    kapat: (sahne, kamera) => {
      if (!d.etkin) return Promise.resolve();
      if (kapanis) return kapanis;
      kapanis = parcaParcaDerle(renderer, [{ kok: sahne, kamera, sahne, hedef: null }], () => kapandi)
        .then(() => { if (!kapandi) d.etkin = false; });
      return kapanis;
    },
    dispose: () => { kapandi = true; hedef.dispose(); mat.dispose(); geo.dispose(); },
  };
  return d;
}
