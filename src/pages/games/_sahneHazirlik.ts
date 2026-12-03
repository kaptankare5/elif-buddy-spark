// 🧊 3B KAPILI OYUNLAR (Kelime Yarışı, Kelime Partisi) — SAHNEYİ YARIŞTAN ÖNCE HAZIRLAMA.
//
// Ölçüldü (Kasım 2026, `tools/perf/baslangic3b.cjs`): yarış başındaki ve ilk kapıdaki takılmaların
// üç kaynağı var, üçü de GPU sürecinde ve hiçbiri betik süresi değil (LoAF "blocking 0"):
//  1. Gölgelendirici programı ilk `render`de senkron derlenip bağlanıyordu (~0,5 sn donuk kare).
//  2. Program hazır olsa da sürücü ÇİZİM ANINDA kendi boru hattını kuruyor (ANGLE: D3D11 ve Vulkan,
//     Android'de de ANGLE yaygınlaşıyor): sayaç göründükten sonraki ikinci kare 70 ms (GPU),
//     yazılım GPU'sunda 330-390 ms.
//  3. Kapı silahlanınca üç-dört 512² kart dokusu AYNI karede GPU'ya yükleniyordu (+ mipmap).
// Çözüm: (1) programlar karelere bölünerek derlenir, (2) sayımdan önce sahne bir kez 1×1 piksellik
// makasla "ısıtma" çizilir, (3) kapı dokuları karede bir tane yüklenir, hepsi inene kadar kapı gizli.
import * as THREE from "three";

/** Derlenecek bir sahne: hangi hedef seçiliyken (program anahtarı çıkış hedefine bağlı). */
export interface DerlemeIsi {
  kok: THREE.Object3D;
  kamera: THREE.Camera;
  /** Işıkları veren sahne (yalnız `kok` sahnenin bir parçasıysa). */
  sahne?: THREE.Scene;
  hedef: THREE.WebGLRenderTarget | null;
  /** `true`: kök tek seferde derlenir (tek malzemeli birleştirme sahnesi gibi). */
  butun?: boolean;
}

/**
 * Programları İLK KAREDEN ÖNCE, sayfayı dondurmadan derletir; söz, programlar ve
 * uniform tabloları hazır olunca çözülür. `compileAsync` KULLANILMAZ: hazır mı diye
 * hemen senkron sorar ve bütün programları tek seferde yollar (GPU süreci o sırada ekran
 * karesi üretemez).
 * ⚠️ Program anahtarı çizim hedefine bağlı (hedefe çizerken çıkış doğrusal, ekrana
 * çizerken sRGB): her iş, oyunun o sahneyi çizdiği hedef seçiliyken derlenir.
 */
export function parcaParcaDerle(renderer: THREE.WebGLRenderer, isler: DerlemeIsi[], kapandi: () => boolean): Promise<void> {
  return new Promise<void>((bitti) => {
    // Malzemesi olan her nesne; aynı malzeme + aynı nesne türü bir kez.
    const liste: Array<{ nesne: THREE.Object3D; is: DerlemeIsi }> = [];
    for (const is of isler) {
      if (is.butun) { liste.push({ nesne: is.kok, is }); continue; }
      const gorulen = new Set<string>();
      is.kok.traverse((o) => {
        const m = (o as THREE.Mesh).material;
        if (!m) return;
        const anahtar = (Array.isArray(m) ? m.map((x) => x.uuid).join() : m.uuid) + o.type;
        if (gorulen.has(anahtar)) return;
        gorulen.add(anahtar);
        liste.push({ nesne: o, is });
      });
    }
    const programSayisi = () => renderer.info.programs?.length ?? 0;
    let i = 0;
    /**
     * ⚠️ KAREDE EN ÇOK BİR YENİ PROGRAM. Gölgelendirici derlemesi GPU sürecinde koşar ve
     * o süreç ekran karesini de üretir. Ölçüldü: hepsi birden yollanınca (tek `compile`)
     * ilk sorgu (`isReady`/`getUniforms`) 90-125 ms sayfayı bekletiyordu; karede bir
     * programla bekleme yok. `compile(nesne, kamera, sahne)` yalnız o nesnenin malzemesini
     * sahnenin ışıklarıyla derler; yeni program doğmadıysa (paylaşılan malzeme) aynı
     * adımda sıradakine geçilir.
     */
    const adim = () => {
      if (kapandi()) { bitti(); return; }
      const onceki = renderer.getRenderTarget();
      const n0 = programSayisi();
      const t0 = performance.now();
      while (i < liste.length && programSayisi() === n0 && performance.now() - t0 < 6) {
        const { nesne, is } = liste[i];
        renderer.setRenderTarget(is.hedef);
        if (is.butun) renderer.compile(nesne, is.kamera);
        else renderer.compile(nesne, is.kamera, is.sahne);
        i++;
      }
      renderer.setRenderTarget(onceki);
      renderer.getContext().flush();
      if (i < liste.length) { requestAnimationFrame(adim); return; }
      // Programlar hazır; uniform/öznitelik tabloları da İLK ÇİZİMDEN ÖNCE ve parça parça
      // okunur (three.js bunu ilk kullanımda, `onFirstUse`, bütün programlar için tek
      // karede yapıyordu: her okuma GPU sürecine senkron gidiş-dönüş).
      requestAnimationFrame(() => oku(0));
    };
    const oku = (j: number) => {
      const programlar = (renderer.info.programs ?? []) as unknown as Array<{ getUniforms(): unknown; getAttributes(): unknown }>;
      const t0 = performance.now();
      while (!kapandi() && j < programlar.length && performance.now() - t0 < 6) {
        programlar[j].getUniforms();
        programlar[j].getAttributes();
        j++;
      }
      if (kapandi() || j >= programlar.length) bitti();
      else requestAnimationFrame(() => oku(j));
    };
    requestAnimationFrame(adim);
  });
}

/**
 * ISITMA ÇİZİMİ: sahnenin HER nesnesini (gizliler ve kadraj dışındakiler dahil) bir kez,
 * ekranın tek pikseline makaslanmış olarak çizer; sürücü boru hatlarını sayımdan ÖNCE
 * kurar. Görünürlük ve `frustumCulled` hemen geri yüklenir; ekranda bir şey görünmez
 * (ısıtmadan önce de tuval boştu). `ciz` oyunun KENDİ çizim yoludur (aynı hedefler, aynı
 * durum), yoksa başka boru hattı ısınır.
 * ⚠️ Makas yalnız EKRANA çizimde etkilidir: hedefe çizen geçiş (Yarış'ın dioraması) tam
 * boyutta çizer; o da tek kare, sayımdan önce.
 */
export function isitmaCizimi(renderer: THREE.WebGLRenderer, sahne: THREE.Scene, ciz: () => void): void {
  makasliCiz(renderer, sahne, null, ciz);
}

/**
 * `yalniz` verilirse yalnız o nesne (ve çocukları) çizilir; IŞIKLAR hep açık kalır —
 * ışık sayısı program anahtarındadır, gizlenirse başka program derlenirdi.
 */
function makasliCiz(renderer: THREE.WebGLRenderer, sahne: THREE.Scene, yalniz: THREE.Object3D | null, ciz: () => void): void {
  const makasAcikti = renderer.getScissorTest();
  const makas = renderer.getScissor(new THREE.Vector4());
  renderer.setScissorTest(true);
  renderer.setScissor(0, 0, 1, 1);
  try {
    hepsiAcik(sahne, yalniz, ciz);
  } finally {
    renderer.setScissor(makas);
    renderer.setScissorTest(makasAcikti);
  }
}

/** Görünürlüğü ve kadraj elemesini geçici açar (`yalniz` + ışıklar ya da hepsi), çizer, geri yükler. */
function hepsiAcik(sahne: THREE.Scene, yalniz: THREE.Object3D | null, ciz: () => void): void {
  let tut: Set<THREE.Object3D> | null = null;
  if (yalniz) {
    const t = new Set<THREE.Object3D>();
    const atalar = (o: THREE.Object3D | null) => { for (let a = o; a; a = a.parent) t.add(a); };
    yalniz.traverse((o) => t.add(o));
    atalar(yalniz);
    sahne.traverse((o) => { if ((o as THREE.Light).isLight) atalar(o); });
    tut = t;
  }
  const eski: Array<[THREE.Object3D, boolean, boolean]> = [];
  sahne.traverse((o) => {
    eski.push([o, o.visible, o.frustumCulled]);
    o.visible = !tut || tut.has(o);
    o.frustumCulled = false;
  });
  try {
    ciz();
  } finally {
    for (const [o, v, f] of eski) { o.visible = v; o.frustumCulled = f; }
  }
}

/**
 * KAPI DOKULARI KAREDE BİR TANE. Kapı silahlanınca her pano, dokusunu ÜRETEN işlevle
 * sıraya girer; her karede bir doku üretilir (tuvale yazı: `measureText`/`fillText`),
 * panoya takılır, GPU'ya yüklenir ve pano TEK BAŞINA 1×1 makasla bir kez çizilir. Oyun
 * sıra boşalana kadar kapıyı gizli tutar (`bos`).
 * Ölçüldü (Kasım 2026, `tools/perf/baslangic3b.cjs`): silahlanma karesinde üç-dört 512²
 * doku aynı anda çiziliyor, yükleniyor ve ilk kez çiziliyordu (masaüstünde bile ~70-100
 * ms'lik kare, yazılım GPU'sunda 150-300 ms). Yüklemek (`initTexture`) tek başına
 * yetmiyor: sürücü (ANGLE) dokunun bekleyen işinin bir kısmını ilk ÇİZİMDE yapıyor.
 */
export function dokuSirasi(renderer: THREE.WebGLRenderer, sahne: THREE.Scene, ciz: () => void) {
  const bekleyen: Array<{ nesne: THREE.Mesh; uret: () => THREE.Texture }> = [];
  return {
    ekle(nesne: THREE.Mesh, uret: () => THREE.Texture) { bekleyen.push({ nesne, uret }); },
    /** Kare başına, oyunun asıl çiziminden ÖNCE çağrılır. */
    adim() {
      const b = bekleyen.shift();
      if (!b) return;
      const m = b.nesne.material as THREE.MeshBasicMaterial;
      const doku = b.uret();
      if (m.map !== doku) { m.map = doku; m.needsUpdate = true; }
      renderer.initTexture(doku);
      makasliCiz(renderer, sahne, b.nesne, ciz);
    },
    get bos() { return bekleyen.length === 0; },
  };
}

/**
 * Kapı panosunun BAŞTAKİ dokusu (1×1 beyaz). `map: null` ile kurulan malzeme dokusuz
 * programı derletir; ilk kapı silahlanınca dokulu program yarış BAŞINDA senkron
 * derleniyordu. Grup silahlanana kadar görünmez.
 */
export function yerTutucuDoku(): THREE.DataTexture {
  const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
