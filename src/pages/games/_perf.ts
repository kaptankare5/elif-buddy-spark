import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";

// UYARLANIR ÇÖZÜNÜRLÜK — 3B oyunların Capacitor/WebView'de kasmaması için.
//
// NEDEN GEREKLİ: en pahalı şey üçgen sayısı değil, DOLDURULAN PİKSEL sayısı.
// 2026 telefonlarında `devicePixelRatio` çoğunlukla 2.6-3.5. Sabit
// `setPixelRatio(min(2, dpr))` ile 412×880'lik bir ekran 824×1760 = 1.45 MP
// olarak çizilir; üstüne PCFSoft gölge + antialias binince orta seviye bir
// GPU'da kare süresi 16 ms'i aşar. Telefon ekranında pikseller zaten çok
// küçük olduğu için 1.25-1.5 oranıyla fark neredeyse görünmez, kazanç ise
// büyüktür: 2.0 → 1.5 = %44 daha az piksel.
//
// NASIL: kare sürelerinin ortalamasını izler; yavaşsa çözünürlüğü kademeli
// düşürür, rahatsa geri yükseltir. Cihaz sınıfını TAHMİN ETMEZ — ölçer.
// Böylece ucuz telefonda akıcı, amiral gemisinde net olur.

// Eşikler TEK YERDE: 22 ms ≈ 45 fps altı "kasıyor", 13 ms ≈ 77 fps üstü
// "bol pay var". Aradaki geniş bant salınımı (sürekli inip çıkma) önler.
const SLOW_MS = 22;
const FAST_MS = 13;
const STEP = 0.25;
// ⚠️ PENCERE SANİYE İLE ÖLÇÜLÜR, KARE İLE DEĞİL. Kare sayarken kural tersine
// dönüyordu: 60 fps'lik cihaz 2.5 sn'de düzeltme yapıyor, 10 fps'lik cihaz
// 15 sn bekliyordu — yani yardıma EN ÇOK ihtiyacı olan cihaz EN GEÇ yardım
// alıyordu. Çocuk o 15 saniye boyunca donmuş bir oyuna bakıyor.
const WINDOW_S = 1.0;       // bu kadar saniyelik ortalamaya bak
const SETTLE_S = 0.6;       // değişiklikten sonra bu kadar saniye ölçme
/** Örnekleyicinin BAŞLANGIÇ oranı — tavan değil (bkz. `createResSampler`). */
const BAS_ORAN = 1.5;

/**
 * CİHAZA GÖRE ÇİZİM KALİTESİ — bağlam kurulurken bir kez okunur.
 *
 * ⚠️ KENAR YUMUŞATMA (MSAA) TELEFONDA BEDAVA DEĞİL: her pikseli birden çok
 * örnekle çizmek demek, yani doldurulan piksel sayısı katlanır — Capacitor
 * WebView'de en pahalı iş zaten bu. Buna karşılık `devicePixelRatio` 2.6-3.5
 * olan bir telefonda bir CSS pikseli zaten 7-12 fiziksel piksele düşüyor;
 * gözün ayırt edemediği bir kenarı bir de MSAA ile yumuşatmak ödenen bedelin
 * karşılığını vermiyor. Bu yüzden MSAA yalnız DÜŞÜK yoğunluklu ekranlarda
 * (masaüstü, dpr < 1.5) açılır — orada gerçekten görünür.
 *
 * ⚠️ Bağlam kurulduktan SONRA değiştirilemez (WebGL bağlam parametresi),
 * o yüzden `new WebGLRenderer({...})` çağrısında verilmek zorunda.
 */
export function mobilKalite() {
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  return {
    antialias: dpr < 1.5,
    /** Yumuşak gölge (PCFSoft) çok örnekli; yoğun ekranda farkı görünmez. */
    yumusakGolge: dpr < 1.5,
  };
}

/**
 * Ölçen çekirdek — çizim motorundan BAĞIMSIZ.
 *
 * ⚠️ İKİ FARKLI MOTOR VAR: Partisi/Yarışı düz three.js (renderer.setPixelRatio),
 * Koşusu R3F (`setDpr` — R3F kendi boyutlandırmasını yapar, orada
 * setPixelRatio+setSize çağırmak çakışır). Eşikler ikisinde de aynı olsun diye
 * karar mantığı burada, uygulama çağırana bırakıldı.
 */
/**
 * İsteğe bağlı ayar — verilmezse eski davranış (Partisi/Yarışı/Koşusu) BİREBİR korunur.
 */
export interface ResAyar {
  /** Ortalama kare süresi (ms) bunun üstündeyse "kasıyor" sayılır. Varsayılan 22. */
  yavasMs?: number;
  /** Bunun altındaysa "bol pay var" sayılır (vsync'e takılmayan 90/120 Hz ekranlar). Varsayılan 13. */
  hizliMs?: number;
  /**
   * ÖLÇEREK KARAR VER (Kelime Çiftliği). Varsayılan kural iki yerde yanılıyor:
   *  1) Kare süresi yalnız GPU'dan uzamaz — JS, tarayıcı, sürücü de uzatır. Darboğaz
   *     piksel değilse çözünürlüğü düşürmek HİÇBİR ŞEY kazandırmaz, yalnız görüntüyü
   *     bozar. Ölçerek kipte düşüş bir DENEMEdir: sonraki pencerede kare süresi en az
   *     %10 kısalmadıysa eski orana dönülür ve o taban bir süre (UNUT_S) hatırlanır.
   *  2) 60 Hz ekranda `requestAnimationFrame` 16.7 ms'nin altına inemez, yani
   *     `hizliMs` 13 eşiği HİÇBİR ZAMAN tutmaz — güçlü bir 60 Hz telefon bile
   *     başlangıç oranında (1.5) kalır. Ölçerek kipte kareler ekranın tazeleme
   *     aralığına oturmuşsa (hiç kare düşmüyorsa) bir basamak YUKARI denenir;
   *     kare düşmeye başlarsa geri alınır ve o tavan hatırlanır.
   */
  olcerek?: boolean;
  /**
   * Ölçerek kipte yükseltme kare süresini bu kattan fazla uzatırsa geri alınır
   * (varsayılan 1.2). Aksiyon oyunlarında 1.1: 60 Hz'de karelerin ~%10'u düşünce.
   */
  kayipPayi?: number;
}

/** Düşürmenin "işe yaradı" sayılması için kare süresindeki en az kısalma oranı. */
const MIN_KAZANC = 0.1;
/** Yükseltme kare süresini bundan fazla uzatırsa geri alınır. */
const AZAMI_KAYIP = 1.2;
/** Öğrenilen taban/tavan bu kadar saniye sonra unutulur (sahne ağırlaşıp hafifleyebilir). */
const UNUT_S = 45;
/** Pencerenin en kısa karesine göre "kare düşmüyor" payı. */
const VSYNC_PAY = 1.12;

export function createResSampler(
  uygula: (oran: number) => void, min: number, max: number, bas = max, ayar: ResAyar = {},
) {
  const yavasMs = ayar.yavasMs ?? SLOW_MS, hizliMs = ayar.hizliMs ?? FAST_MS, olcerek = !!ayar.olcerek;
  const kayipPayi = ayar.kayipPayi ?? AZAMI_KAYIP;
  let ratio = max, acc = 0, n = 0, bekle = SETTLE_S, enKisa = Infinity;
  // Ölçerek kip: süren deneme + öğrenilmiş sınırlar.
  let deneme: { eski: number; once: number; yon: 1 | -1 } | null = null;
  let sure = 0, taban = min, tabanT = -Infinity, tavan = max, tavanT = -Infinity;
  const set = (r: number) => { ratio = r; uygula(r); bekle = SETTLE_S; acc = 0; n = 0; enKisa = Infinity; };
  const olcerekKarar = (avg: number) => {
    if (deneme) {
      const d = deneme; deneme = null;
      if (d.yon < 0 && avg > d.once * (1 - MIN_KAZANC)) { taban = d.eski; tabanT = sure; set(d.eski); return; }
      if (d.yon > 0 && avg > Math.max(d.once * kayipPayi, d.once + 1)) { tavan = d.eski; tavanT = sure; set(d.eski); return; }
    }
    const alt = sure - tabanT < UNUT_S ? taban : min;
    const ust = sure - tavanT < UNUT_S ? tavan : max;
    const akici = avg < hizliMs || avg <= enKisa * VSYNC_PAY;
    if (avg > yavasMs && ratio > alt) { deneme = { eski: ratio, once: avg, yon: -1 }; set(Math.max(alt, ratio - STEP)); }
    else if (avg <= yavasMs && akici && ratio < ust) { deneme = { eski: ratio, once: avg, yon: 1 }; set(Math.min(ust, ratio + STEP)); }
  };
  // ⚠️ TAVANDAN DEĞİL, TEMKİNLİ BAŞLA. Ölçüm en az bir saniye sürüyor; tavandan
  // başlayınca telefon oyunun İLK saniyesini 2× piksel yoğunluğunda çiziyor —
  // yani çocuğun oyuna girdiği an, en kötü kare süresinin yaşandığı an oluyor.
  // Aşağıdan başlamak bedava: cihaz güçlüyse örnekleyici ~1.6 sn'de tavana
  // çıkarıyor, zayıfsa zaten oraya hiç çıkmayacaktı.
  set(Math.min(Math.max(min, bas), max));
  return {
    current: () => ratio,
    /** Çözünürlüğü düşürmek artık yardım etmez: en alttayız ya da düşüşün işe yaramadığı öğrenildi. */
    tabanda: () => ratio <= (olcerek && sure - tabanT < UNUT_S ? taban : min) + 1e-6,
    sample: (dt: number) => {
      // ⚠️ SEKME KORUMASI GERÇEKTEN YAVAŞ KAREYİ ELEMEMELİ. Eşik 0.2 sn iken
      // 5 fps'in altındaki her kare (dt ≥ 0.2) "arkaplan" sanılıp atılıyordu:
      // uyarlanır çözünürlük tam da EN ÇOK gereken cihazda hiç devreye
      // girmiyordu. Ölçüldü — Partisi 9-15 fps'te uyarlanıyor (824×1760 →
      // 412×880), Yarışı 4-5 fps'te 824×1760'ta ÇAKILI kalıyordu.
      // Arkaplana atılan sekme saniyelerce duraklar; 1 sn gerçek bir oyun
      // karesi olamaz, ayrım orada.
      if (dt <= 0 || dt > 1.0) return;
      // Sekme gizliyken rAF ya hiç dönmez ya seyrek döner — o kareler cihazın
      // gücü hakkında bilgi taşımaz. Eşiği gevşettiğimiz için bu ayrı emniyet
      // şart: tek bir 0.5 sn'lik uyanma karesi 1 sn'lik pencereyi tek başına
      // bozup çözünürlüğü boş yere düşürüyordu.
      if (typeof document !== "undefined" && document.hidden) return;
      sure += dt;
      if (bekle > 0) { bekle -= dt; return; }
      acc += dt; n += 1;
      if (dt > 0.004) enKisa = Math.min(enKisa, dt * 1000);
      if (acc < WINDOW_S) return;
      const avg = (acc / n) * 1000; acc = 0; n = 0;
      if (olcerek) { olcerekKarar(avg); enKisa = Infinity; return; }
      if (avg > yavasMs && ratio > min) set(Math.max(min, ratio - STEP));
      else if (avg < hizliMs && ratio < max) set(Math.min(max, ratio + STEP));
    },
  };
}

export interface AdaptiveRes {
  /** Her karede çağır (saniye cinsinden dt). */
  sample: (dt: number) => void;
  /** Şu anki oran (hata ayıklama/HUD için). */
  current: () => number;
  /** Çözünürlüğü düşürmek artık yardım etmez (Yarış'ın dioraması buna bakıp kapanır). */
  tabanda: () => boolean;
}

type Cizici = { setPixelRatio: (r: number) => void; setSize: (w: number, h: number, s: boolean) => void };

export function createAdaptiveResolution(
  renderer: Cizici,
  getSize: () => { w: number; h: number },
  opts?: { min?: number; max?: number } & ResAyar,
): AdaptiveRes {
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  const MIN = opts?.min ?? 1;
  const MAX = Math.min(opts?.max ?? 2, Math.max(MIN, dpr));
  return createResSampler((r) => {
    try {
      renderer.setPixelRatio(r);
      const { w, h } = getSize();
      renderer.setSize(w, h, false);
    } catch { /* ölçüm oyunu bozmasın */ }
  }, MIN, MAX, Math.min(BAS_ORAN, MAX), opts);
}

/**
 * R3F sürümü — `<Canvas>` İÇİNE konur: `<UyarlanirDpr min={1} max={1.75} />`
 *
 * ⚠️ R3F'te `dpr={[1, 1.75]}` yazmak TEK BAŞINA uyarlanır YAPMAZ: R3F o
 * aralığın ÜST ucunu kullanır ve biri `setDpr` çağırana kadar orada kalır.
 * Koşusu'nda tam olarak bu vardı — Partisi/Yarışı'nda uyarlanır çözünürlük
 * çalışırken Koşusu her cihazda 1.75 ile çiziyordu.
 * ⚠️ `setPixelRatio`/`setSize` ÇAĞIRMA: R3F kendi boyutlandırmasını yapıyor,
 * ikisi çakışıyor. Doğrusu `setDpr`.
 */
export function UyarlanirDpr({ min = 1, max = 2, ayar }: { min?: number; max?: number; ayar?: ResAyar }) {
  const setDpr = useThree((s) => s.setDpr);
  const ref = useRef<{ sample: (dt: number) => void } | null>(null);
  if (!ref.current) {
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const ust = Math.min(max, Math.max(min, dpr));
    ref.current = createResSampler((r) => setDpr(r), min, ust, Math.min(BAS_ORAN, ust), ayar);
  }
  useFrame((_, dt) => ref.current?.sample(dt));
  return null;
}

// ---------------------------------------------------------------------------
// 🎞️ TÜRE GÖRE KARE HIZI (Kasım 2026; kullanıcı: "türüne göre uygun FPS'i koy")
//
// Google'ın iki ölçüsü:
//  · Play Console (Android vitals, yalnız oyunlar) bir kare öncekinden 34 ms
//    (30 kare/sn) ya da 50 ms (20 kare/sn) sonra gelirse onu "yavaş" sayar; karelerin
//    dörtte birinden fazlası yavaşsa oturum "yavaş oturum"dur. Play, 20 kare/sn'yi
//    tutamayan oyunlardan kullanıcıyı uzaklaştıracağını yazıyor.
//  · Android Frame Pacing (Swappy): ekranın tazelemesine oturmayan döngüde kare bazen
//    16, bazen 33, bazen 49 ms ekranda kalır — göz bunu TAKILMA diye görür. 60'ı
//    tutamayan oyun DÜZENLİ 33.3 ms'ye (30 kare/sn) kilitlenince daha akıcı görünür.
// İki tür:
//  · AKSİYON (Yarış, Koşu, Parti, kavram oyunları): hedef 60, 45'in altı "kasıyor".
//    Tepki oyununda önce NETLİK feda edilir, kare hızı değil. 30'a kilitlenmez.
//  · SAKİN (Kelime Çiftliği): 60'ı makul netlikte (oran ≥ ekranın %70'i) tutabiliyorsa
//    60. Tutamıyorsa DÜZENLİ 30'a kilitlenir ve kalan payı netliğe harcar: yavaş
//    tempolu oyunda 30 rahat oynanır, netlik bütün oyun boyunca görülür; pil ve
//    ısınma da azalır. Ara sıra 60'ı yeniden dener (yanlış kilide karşı).
// ---------------------------------------------------------------------------

/** Hızlı tepki oyunları: 45 kare/sn altı kasıyor; düşüş ölçülür; tırmanma ~%10 kare düşürürse geri alınır. */
export const AKSIYON_TEMPOSU: ResAyar = { yavasMs: SLOW_MS, olcerek: true, kayipPayi: 1.1 };

/** 30 kilidinde iki işlenen kare arasındaki en kısa süre (rAF zaman damgası oynaması için 4 ms pay). */
export const KILIT30_MS = 1000 / 30 - 4;
/**
 * KARAR ORTALAMAYLA DEĞİL, YAVAŞ KARE ORANIYLA (Google'ın Play ölçüsünün aynısı: "yavaş kare"
 * sayılır, oturumun dörtte biri yavaşsa oturum yavaştır). Ortalama tek bir uzun kareye (eve
 * girerken gölgelendirici derlenmesi, havai fişek) yeniliyordu: 300 ms'lik TEK kare 1 sn'lik
 * pencerenin ortalamasını 23 ms'ye çıkarıp güçlü telefonu "60'ı tutamıyor" sayabiliyordu.
 * 60 kipinde 25 ms'yi (40 kare/sn), 30 kilidinde 41.7 ms'yi aşan kare yavaştır; penceredeki
 * yavaş kare oranı `YAVAS_ORAN`ı aşmadıkça kip tutuyor sayılır (%15 ≈ ortalama 51 kare/sn).
 */
const YAVAS60_KARE_MS = 25;
const YAVAS30_KARE_MS = (1000 / 30) * 1.25;
const YAVAS_ORAN = 0.15;
/** Açılışta gölgelendirici derleme/doku yükleme takılmaları sayılmaz. */
const ISINMA_S = 3;
/** 60 → 30 için art arda kaç kötü pencere (tek takılma — ev kapısı, havai fişek — kilitlemesin). */
const KOTU_PENCERE = 2;
/** 30'dayken 60'ı yeniden deneme aralığı; her başarısız denemede ikiye katlanır. */
const YOKLA_ILK_S = 90;
/** 60 kipinde istenen en az netlik (oran / ekran yoğunluğu). */
const NETLIK_60 = 0.7;
/**
 * Sakin türde öğrenilen sınırın ilk hatırlanma süresi; aynı sınır yine tutmazsa ikiye katlanır.
 * ⚠️ Aksiyondaki 45 sn burada fazla sık: tutmayan her deneme ~1.6 sn'lik takılma demek ve
 * çiftlikte sahne ağırlığı pek değişmiyor — Honor benzeri benzetimde her 45 sn'de bir takılıyordu.
 */
const SAKIN_HATIRLA_S = 90;

export interface SakinTempo extends AdaptiveRes {
  /** true → oyun döngüsü 30 kare/sn'ye kilitlenmeli (`KILIT30_MS`'den önce gelen kareyi çizmeden geç). */
  kilit30: () => boolean;
}

/**
 * Sakin oyun denetçisi — çizim motorundan bağımsız (`uygula` oranı uygular).
 * ⚠️ `sample`a YALNIZ İŞLENEN kareler verilir: 30 kilidinde atlanan rAF sayılmaz.
 */
export function createSakinTempo(
  uygula: (oran: number) => void,
  o: { min: number; max60: number; max30: number; dpr: number; bas?: number },
): SakinTempo {
  const izgara = (r: number) => Math.round((r - 1) / STEP) * STEP + 1;
  const taban60 = Math.min(o.max60, Math.max(o.min, izgara(NETLIK_60 * o.dpr)));
  let kip: 60 | 30 = 60;
  let ratio = Number.NaN, acc = 0, n = 0, y60 = 0, y30 = 0, enKisa = Infinity, bekle = ISINMA_S, sure = 0, kotu = 0;
  let deneme: { eski: number; once: number; yon: 1 | -1 } | null = null;
  let tavan60 = o.max60, tavan60T = -Infinity, tavan30 = o.max30, tavan30T = -Infinity, taban = o.min, tabanT = -Infinity;
  // Öğrenilen sınırların hatırlanma süreleri (aynı sınır yeniden tutmazsa ikiye katlanır).
  const hatira = { t60: SAKIN_HATIRLA_S, t30: SAKIN_HATIRLA_S, alt: SAKIN_HATIRLA_S };
  const ogren = (k: keyof typeof hatira, ayni: boolean) => { if (ayni) hatira[k] *= 2; };
  let yoklaAra = YOKLA_ILK_S, sonrakiYokla = Infinity;
  let yoklama: { oran: number; iyi: number } | null = null;
  const degistir = (r: number, yeniKip: 60 | 30 = kip) => {
    if (yeniKip === 30 && kip === 60) sonrakiYokla = sure + yoklaAra;
    kip = yeniKip;
    if (r !== ratio) { ratio = r; uygula(r); }
    bekle = Math.max(bekle, SETTLE_S);
  };
  const pencere = (avg: number, kisa: number, yavas60: number, yavas30: number) => {
    if (kip === 60) {
      const iyi = yavas60 <= YAVAS_ORAN;
      const kilitli = avg < FAST_MS || avg <= kisa * VSYNC_PAY;
      if (yoklama) {
        if (!iyi) { const geri = yoklama.oran; yoklama = null; yoklaAra *= 2; degistir(geri, 30); }
        else if (++yoklama.iyi >= 2) { yoklama = null; yoklaAra = YOKLA_ILK_S; }
        return;
      }
      if (deneme) {
        const d = deneme; deneme = null;
        if (d.yon > 0 && !iyi) {
          // Makul netliğe çıkarken 60 düştü → netliği koru, düzenli 30'a geç.
          if (d.eski < taban60) { degistir(ratio, 30); return; }
          ogren("t60", tavan60T > -Infinity && tavan60 === d.eski);
          tavan60 = d.eski; tavan60T = sure; degistir(d.eski); return;
        }
      }
      if (!iyi) {
        // Sahne ağırlaştı: makul netliğin üstündeysek önce netliği indir, 60'ta kal.
        if (ratio > taban60) { kotu = 0; degistir(Math.max(taban60, ratio - STEP)); return; }
        if (++kotu >= KOTU_PENCERE) { kotu = 0; degistir(ratio, 30); }
        return;
      }
      kotu = 0;
      const ust = sure - tavan60T < hatira.t60 ? tavan60 : o.max60;
      if (kilitli && ratio < ust) { deneme = { eski: ratio, once: avg, yon: 1 }; degistir(Math.min(ust, ratio + STEP)); }
      return;
    }
    // 30 kilidi: kareler 33.3'e oturuyorsa netliği artır, oturmuyorsa (ölçerek) düşür.
    const duzenli = yavas30 <= YAVAS_ORAN;
    if (deneme) {
      const d = deneme; deneme = null;
      if (d.yon > 0 && !duzenli) {
        ogren("t30", tavan30T > -Infinity && tavan30 === d.eski);
        tavan30 = d.eski; tavan30T = sure; degistir(d.eski); return;
      }
      if (d.yon < 0 && avg > d.once * (1 - MIN_KAZANC)) {
        ogren("alt", tabanT > -Infinity && taban === d.eski);
        taban = d.eski; tabanT = sure; degistir(d.eski); return;
      }
    }
    if (duzenli && sure >= sonrakiYokla) {
      // 60'ı yeniden dene (makul netlikte); tutmazsa eski netliğe ve 30'a dönülür.
      yoklama = { oran: ratio, iyi: 0 };
      degistir(Math.min(ratio, taban60), 60);
      return;
    }
    const ust = sure - tavan30T < hatira.t30 ? tavan30 : o.max30;
    const alt = sure - tabanT < hatira.alt ? taban : o.min;
    if (duzenli && ratio < ust) { deneme = { eski: ratio, once: avg, yon: 1 }; degistir(Math.min(ust, ratio + STEP)); }
    else if (!duzenli && ratio > alt) { deneme = { eski: ratio, once: avg, yon: -1 }; degistir(Math.max(alt, ratio - STEP)); }
  };
  degistir(Math.min(Math.max(o.min, o.bas ?? BAS_ORAN), o.max60));
  return {
    current: () => ratio,
    kilit30: () => kip === 30,
    tabanda: () => ratio <= o.min + 1e-6,
    sample: (dt: number) => {
      if (dt <= 0 || dt > 1.0) return;
      if (typeof document !== "undefined" && document.hidden) return;
      sure += dt;
      if (bekle > 0) { bekle -= dt; acc = 0; n = 0; y60 = 0; y30 = 0; enKisa = Infinity; return; }
      const ms = dt * 1000;
      acc += dt; n += 1;
      if (ms > YAVAS60_KARE_MS) y60 += 1;
      if (ms > YAVAS30_KARE_MS) y30 += 1;
      if (ms > 4) enKisa = Math.min(enKisa, ms);
      if (acc < WINDOW_S) return;
      const avg = (acc / n) * 1000, kisa = enKisa, o60 = y60 / n, o30 = y30 / n;
      acc = 0; n = 0; y60 = 0; y30 = 0; enKisa = Infinity;
      pencere(avg, kisa, o60, o30);
    },
  };
}

/** `createSakinTempo` + three.js çizicisine uygulama (oran ekranın yoğunluğuyla sınırlı). */
export function createSakinCozunurluk(
  renderer: Cizici,
  getSize: () => { w: number; h: number },
  o: { min: number; max60: number; max30: number; dpr?: number },
): SakinTempo {
  const dpr = o.dpr ?? (typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
  const sinir = (r: number) => Math.max(1, Math.min(r, Math.max(o.min, dpr)));
  return createSakinTempo((r) => {
    try {
      renderer.setPixelRatio(r);
      const { w, h } = getSize();
      renderer.setSize(w, h, false);
    } catch { /* ölçüm oyunu bozmasın */ }
  }, { min: sinir(o.min), max60: sinir(o.max60), max30: sinir(o.max30), dpr });
}
