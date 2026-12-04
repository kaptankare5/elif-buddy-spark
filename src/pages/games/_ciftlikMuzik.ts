// 🎵 Kelime Çiftliği — MÜZİK (dosyasız, WebAudio sentezi; kullanıcı isteği, Kasım 2026).
//
// Kullanıcı: *"Müzik ekle. Aynı zamanda genel müzik ekle."* Uygulamanın "müzik yok" kuralı
// Elifbâ sürümünden kalmaydı (dinî hassasiyet); bu müfredatta o gerekçe yok ve kullanıcı bu
// oyun için müzik İSTEDİ. Bu yüzden çiftlikte müzik VARSAYILAN AÇIK, çiftliğin kendi anahtarıyla
// (Görevler penceresinin altında 🎵). Öteki oyunların kuralı değişmedi.
//
// ARAŞTIRMA (`docs/ciftlik-juice-muzik.md`): Stardew'de her mevsimin kendi parçaları var,
// yağmurda müzik yerini yağmura bırakır, gece yalnız ambiyans, şenliğin ve madenin kendi
// parçası; parçalar arasında SESSİZLİK. ⚠️ Bizde TAM sessizlik YOK (kullanıcı: *"oyuna girince ses
// yok, sanki oyunda hiç ses yokmuş gibi — rahatlatıcı müzik ekle"*): ilk sürümde 16 barda bir
// 14-28 sn hiçbir şey çalmıyordu, yağmur ve gece temaları da neredeyse sessizdi. Artık bölüm
// arası bir "ARA"dır: yumuşak altlık sürer, arada tek bir çan, gündüz kuş, gece cırcır böceği
// (Stardew'in de sessizliği doğa sesiyle doludur). Mix kuralları: konuşma müziğin
// en az +15 dB üstünde; kayıt çalınca müzik ~10 dB iner VE melodi susar (kelimeyle çakışan
// melodi anlaşılırlığı en çok bozan şey); altlık 1.5 kHz'in altında; sözsüz.
//
// ⚠️ ÇOCUĞUN KULAĞI: pentatonik dizi (yanlış nota yok), yumuşak FM marimba / kalimba / çan,
// hızlı değil (gündüz 76-92 BPM, şenlik 116). Ses düzeyi efektlerin altında.
// ⚠️ "Ses Efektleri" kapalıysa müzik de çalmaz (`arkaPlanYolu` null döner).
import { arkaPlanYolu, konusmaSuruyor } from "@/lib/audio";

export type MuzikRuhu = "ilkbahar" | "yaz" | "sonbahar" | "kis" | "gece" | "yagmur" | "senlik" | "magara" | "orman" | "ev";
type Enstruman = "marimba" | "kalimba" | "zil";

export interface Tema {
  bpm: number;
  /** Tonik (Hz) — melodi bunun 2 oktav üstünde, altlık 1 oktav üstünde, bas kendisinde. */
  kok: number;
  /** Melodinin dizisi (yarım ton, tonik = 0). */
  dizi: number[];
  /** Bar başına akor (yarım ton, toniğe göre). */
  akorlar: number[][];
  enst: Enstruman;
  /** Sekizlik başına nota olasılığı. */
  yogunluk: number;
  bas: boolean;
  davul: boolean;
  /** Altlığın ve her şeyin tavan süzgeci (Hz) — "ev" boğuk, "mağara" karanlık. */
  tavan: number;
  /** Yankı (0: yok). */
  yanki: number;
  /** Çalınan bar sayısı, sonra ARA (sn; melodi dinlenir, altlık + doğa sesi sürer). 0 = ara yok. */
  bolum: number;
  bosluk: [number, number];
  /** Doğa sesi: gündüz kuş cıvıltısı, gece cırcır böceği. */
  doga: "kus" | "cirkir" | null;
}

const MAJ_PENTA = [0, 2, 4, 7, 9];
const MIN_PENTA = [0, 3, 5, 7, 10];
const I = [0, 4, 7], IV = [5, 9, 12], V = [7, 11, 14], vi = [9, 12, 16], ii = [2, 5, 9];

// ⚠️ RAHATLATICI (kullanıcı isteği): gündüz temaları 66-82 BPM — dinlenme müziğinin bandı
// (araştırma: yavaş 40-70, orta 85-110). Şenlik bilerek hızlı kalır.
export const TEMALAR: Record<MuzikRuhu, Tema> = {
  // İlkbahar: Fa majör, I–V–vi–IV, marimba — taze ama sakin.
  ilkbahar: { bpm: 78, kok: 174.61, dizi: MAJ_PENTA, akorlar: [I, V, vi, IV], enst: "marimba", yogunluk: 0.46, bas: true, davul: false, tavan: 1600, yanki: 0.12, bolum: 16, bosluk: [10, 16], doga: "kus" },
  // Yaz: Sol majör, I–vi–IV–V, kalimba — parlak, güneşli.
  yaz: { bpm: 82, kok: 196, dizi: MAJ_PENTA, akorlar: [I, vi, IV, V], enst: "kalimba", yogunluk: 0.5, bas: true, davul: false, tavan: 1800, yanki: 0.1, bolum: 16, bosluk: [10, 16], doga: "kus" },
  // Sonbahar: La minör pentatonik, Am–F–C–G, marimba — düşünceli.
  sonbahar: { bpm: 70, kok: 220, dizi: MIN_PENTA, akorlar: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], enst: "marimba", yogunluk: 0.42, bas: true, davul: false, tavan: 1400, yanki: 0.2, bolum: 16, bosluk: [10, 16], doga: "kus" },
  // Kış: Mi bemol majör, çan — kar gibi yumuşak.
  kis: { bpm: 66, kok: 155.56, dizi: MAJ_PENTA, akorlar: [I, IV, vi, V], enst: "zil", yogunluk: 0.36, bas: true, davul: false, tavan: 1300, yanki: 0.26, bolum: 16, bosluk: [10, 16], doga: null },
  // Gece: ninni — yavaş çan, yumuşak altlık, cırcır böceği. Ara yok.
  gece: { bpm: 60, kok: 174.61, dizi: MAJ_PENTA, akorlar: [I, vi, IV, ii], enst: "zil", yogunluk: 0.28, bas: false, davul: false, tavan: 1100, yanki: 0.3, bolum: 0, bosluk: [0, 0], doga: "cirkir" },
  // Yağmur: yağmur sesiyle birlikte yumuşak, seyrek kalimba (eskiden neredeyse sessizdi).
  yagmur: { bpm: 64, kok: 196, dizi: MAJ_PENTA, akorlar: [I, IV, vi, IV], enst: "kalimba", yogunluk: 0.26, bas: false, davul: false, tavan: 1100, yanki: 0.28, bolum: 0, bosluk: [0, 0], doga: null },
  // Şenlik: Sol majör, hızlı, bas + hafif tahta vuruş + çalkalama.
  senlik: { bpm: 112, kok: 196, dizi: MAJ_PENTA, akorlar: [I, IV, V, I], enst: "marimba", yogunluk: 0.62, bas: true, davul: true, tavan: 2000, yanki: 0, bolum: 24, bosluk: [6, 10], doga: null },
  // Mağara: Re minör pentatonik, karanlık, yankılı.
  magara: { bpm: 62, kok: 146.83, dizi: MIN_PENTA, akorlar: [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -2, 2]], enst: "zil", yogunluk: 0.28, bas: true, davul: false, tavan: 850, yanki: 0.38, bolum: 12, bosluk: [8, 14], doga: null },
  // Orman (Fısıltı Ormanı, koru, Taş Bahçesi, Mercan Koyu): gizemli, kalimba + yankı.
  orman: { bpm: 68, kok: 164.81, dizi: [0, 2, 3, 7, 9], akorlar: [[0, 3, 7], [5, 9, 12], [-2, 2, 5], [0, 3, 7]], enst: "kalimba", yogunluk: 0.34, bas: false, davul: false, tavan: 1200, yanki: 0.32, bolum: 12, bosluk: [8, 14], doga: "kus" },
  // Ev: o mevsimin teması kapalı kapı ardından (boğuk) — `tema()` kurar.
  ev: { bpm: 74, kok: 174.61, dizi: MAJ_PENTA, akorlar: [I, vi, IV, V], enst: "marimba", yogunluk: 0.4, bas: true, davul: false, tavan: 900, yanki: 0, bolum: 16, bosluk: [10, 16], doga: null },
};

/** Oyun durumundan ruh: bölge > şenlik > hava > gece > mevsim. İçeride mevsimin boğuk hâli. */
export function ruhSec(o: {
  mevsim: 0 | 1 | 2 | 3; saat: number; hava: "gunes" | "yagmur" | "kar"; senlik: boolean;
  icerde: boolean; magara: boolean; orman: boolean;
}): MuzikRuhu {
  if (o.magara) return "magara";
  if (o.orman) return "orman";
  if (o.icerde) return "ev";
  if (o.senlik && o.saat < 21) return "senlik";
  if (o.hava === "yagmur") return "yagmur";
  if (o.saat >= 19.5 || o.saat < 6) return "gece";
  return (["ilkbahar", "yaz", "sonbahar", "kis"] as const)[o.mevsim];
}

/** Tohumlu rastgele (aynı tema her açılışta aynı başlamasın diye zamandan tohumlanır). */
function rastgele(tohum: number) {
  let t = tohum >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * İki barlık motif (16 sekizlik): her eleman ya null (es) ya dizi DERECESİ (0..9; 5+ üst oktav).
 * Rastgele yürüyüş (±1-2 derece): sıçrayan melodi çocuğa "rastgele nota" gibi gelir, adım adım
 * giden melodi şarkı gibi. Güçlü vuruşlarda (1 ve 3) nota olasılığı yüksek.
 */
export function motifUret(t: Tema, rng: () => number): Array<number | null> {
  const out: Array<number | null> = [];
  let d = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < 16; i++) {
    const guclu = i % 4 === 0 ? 1.35 : i % 2 === 0 ? 1 : 0.55;
    if (rng() > t.yogunluk * guclu) { out.push(null); continue; }
    const adim = rng() < 0.62 ? (rng() < 0.5 ? -1 : 1) : (rng() < 0.5 ? -2 : 2);
    d = Math.max(0, Math.min(9, d + adim));
    out.push(d);
  }
  // İki barın sonu tonikte ya da beşlide dinlenir (cümle biter).
  out[14] = rng() < 0.5 ? 5 : 3;
  out[15] = null;
  return out;
}
/** Dizi derecesi → yarım ton. */
export const dereceYarimTon = (t: Tema, d: number) => t.dizi[d % t.dizi.length] + 12 * Math.floor(d / t.dizi.length);

// ⚠️ ELİF BA: anahtar ayrı ve VARSAYILAN KAPALI (CLAUDE.md "TEK MELODİK KATMAN" kuralı — kullanıcı kararı,
// dinî hassasiyet). Düğme durur; veli Görevler penceresindeki 🎵 ile bilerek açabilir.
const ANAHTAR = "elifba-ciftlik-muzik-v1";
/**
 * Lead/altlık/bas düzeyleri (Normal kademe) — efektlerin (0.05-0.1) ALTINDA, konuşmanın çok
 * altında; kayıt çalınca ortak yolda ~10 dB daha iner. İlk sürüm (lead 0.034) telefonda fazla
 * kısıktı ("oyunda hiç ses yokmuş gibi").
 */
const SEVIYE = { lead: 0.042, pad: 0.015, bas: 0.032, davul: 0.018, kus: 0.014, cirkir: 0.008, jingle: 0.05 };
/**
 * Müzik sesi kademeleri (Görevler penceresindeki 🎵 düğmesi sırayla döner). Anahtardaki değer
 * çarpandır: "0" kapalı, eski kayıttaki "1" Normal'e düşer.
 */
export const MUZIK_KADEMELERI = [
  { deger: 0, ikon: "🔇", ad: "Kapalı", adEn: "Off" },
  { deger: 0.6, ikon: "🔈", ad: "Kısık", adEn: "Low" },
  { deger: 1, ikon: "🔉", ad: "Normal", adEn: "Normal" },
  { deger: 1.6, ikon: "🔊", ad: "Yüksek", adEn: "Loud" },
] as const;

export type Jingle = "seviye" | "gorev" | "sandik" | "elma" | "kalp" | "sabah";

class CiftlikMuzik {
  private ctx: AudioContext | null = null;
  private ana: GainNode | null = null;
  private suzgec: BiquadFilterNode | null = null;
  private yankiGir: GainNode | null = null;
  private gec: DelayNode | null = null;
  private zaman: ReturnType<typeof setInterval> | null = null;
  private ruh: MuzikRuhu = "ilkbahar";
  private hedefRuh: MuzikRuhu = "ilkbahar";
  private evMevsim: MuzikRuhu = "ilkbahar";
  private sonraki = 0;
  private adim = 0;
  private bar = 0;
  private motif: Array<number | null> = [];
  private motifB: Array<number | null> = [];
  private rng = rastgele(Date.now());
  /** ARA (bölüm arası dinlenme) bitişi: melodi susar, altlık + doğa sesi sürer. */
  private araBitis = 0;
  private gecis = 0;
  private sonDirilme = 0;
  /** Jingle çalarken melodi susar. */
  private jingleBitis = 0;

  /** Müzik sesi çarpanı (0 = kapalı). Elif Ba'da varsayılan KAPALI (0). */
  duzey(): number {
    try {
      const v = Number(localStorage.getItem(ANAHTAR) ?? "0");
      return Number.isFinite(v) && v >= 0 && v <= 2 ? v : 0;
    } catch { return 0; }
  }
  acikMi(): boolean { return this.duzey() > 0; }
  ac(v: boolean) { this.duzeyAyarla(v ? 1 : 0); }
  /** Kademeyi yaz; açıksa çalan müziğin sesi yumuşakça değişir, kapalıysa durur. */
  duzeyAyarla(v: number) {
    try { localStorage.setItem(ANAHTAR, String(v)); } catch { /* */ }
    if (v <= 0) { this.dur(); return; }
    if (!this.zaman) { this.baslat(); return; }
    if (this.ctx && this.ana && this.gecis === 0) this.ana.gain.setTargetAtTime(v, this.ctx.currentTime, 0.2);
  }
  /** Sıradaki kademe (döngü): Kapalı → Kısık → Normal → Yüksek → Kapalı. */
  sonrakiKademe(): number {
    const v = this.duzey();
    const i = MUZIK_KADEMELERI.findIndex((k) => Math.abs(k.deger - v) < 0.01);
    return MUZIK_KADEMELERI[(i + 1) % MUZIK_KADEMELERI.length].deger;
  }

  /** Oyuna girince (dokunuşla açılan sayfada) çağrılır. Kapalıysa ya da ses yoksa hiçbir şey yapmaz. */
  baslat() {
    if (this.zaman || !this.acikMi()) return;
    const y = arkaPlanYolu();
    if (!y) return;
    const { ctx, yol } = y;
    this.ctx = ctx;
    this.ana = ctx.createGain();
    this.ana.gain.setValueAtTime(0.0001, ctx.currentTime);
    // Girişte hemen duyulsun (eskiden 1.2 sn'lik zaman sabitiyle ~4 sn'de açılıyordu).
    this.ana.gain.setTargetAtTime(this.duzey(), ctx.currentTime + 0.15, 0.5);
    this.suzgec = ctx.createBiquadFilter();
    this.suzgec.type = "lowpass";
    this.suzgec.Q.value = 0.5;
    this.ana.connect(this.suzgec).connect(yol);
    // Yankı: gecikme + geri besleme → yola (kuru sesle birlikte).
    const gec = ctx.createDelay(1);
    gec.delayTime.value = 0.34;
    const geri = ctx.createGain();
    geri.gain.value = 0.32;
    this.yankiGir = ctx.createGain();
    this.yankiGir.gain.value = 0;
    this.suzgec.connect(this.yankiGir).connect(gec);
    gec.connect(geri).connect(gec);
    gec.connect(yol);
    this.gec = gec;
    this.temaKur(this.hedefRuh);
    this.sonraki = ctx.currentTime + 0.2;
    this.zaman = setInterval(() => this.planla(), 25);
  }

  dur() {
    if (this.zaman) clearInterval(this.zaman);
    this.zaman = null;
    const ctx = this.ctx, ana = this.ana;
    if (ctx && ana) {
      try {
        ana.gain.cancelScheduledValues(ctx.currentTime);
        ana.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15);
        const gec = this.gec;
        // Yankının geri besleme döngüsü de sökülür (yoksa sessiz döngü grafikte kalır).
        setTimeout(() => { try { ana.disconnect(); gec?.disconnect(); } catch { /* */ } }, 900);
      } catch { /* */ }
    }
    this.ana = null; this.suzgec = null; this.yankiGir = null; this.gec = null; this.ctx = null;
  }

  /**
   * Ruh değişince bar sonunda yumuşak geçiş (sönme → yeni tema → açılma). `hemen`: geçişsiz
   * (oyuna girerken, sabah uyanınca). ⚠️ Müzik daha hiç nota çalmadıysa da HEMEN kurulur: ilk
   * sürümde girişteki varsayılan tema ilk HUD tikinde değişiyor ve oyun bir barlık SÖNMEYLE
   * başlıyordu — tam da "oyuna girince ses yok" anı.
   */
  ruhAyarla(r: MuzikRuhu, evMevsim?: MuzikRuhu, hemen = false) {
    if (evMevsim) this.evMevsim = evMevsim;
    this.hedefRuh = r;
    // ⚠️ Aynı ruh her HUD tikinde yeniden gelir — o zaman HİÇBİR şey yapılmaz (yoksa açılıştaki
    // "henüz çalmadı" dalı müziği her tikte baştan başlatırdı).
    if (r === this.ruh) return;
    if (hemen || (this.bar === 0 && this.adim < 4)) {
      this.gecis = 0;
      this.temaKur(r);
      if (this.ctx && this.ana) this.ana.gain.setTargetAtTime(this.duzey(), this.ctx.currentTime, 0.4);
    }
  }
  /** Sabah uyanınca: mevsimin teması HEMEN + gün doğumu müziği. */
  sabah(r: MuzikRuhu, evMevsim?: MuzikRuhu): boolean {
    this.ruhAyarla(r, evMevsim, true);
    this.araBitis = 0;
    return this.jingle("sabah");
  }

  private tema(): Tema {
    const t = TEMALAR[this.ruh];
    if (this.ruh !== "ev") return t;
    // İçeride: mevsimin teması, boğuk ve biraz yavaş.
    const m = TEMALAR[this.evMevsim === "ev" ? "ilkbahar" : this.evMevsim];
    return { ...m, tavan: TEMALAR.ev.tavan, bpm: m.bpm - 6, yogunluk: m.yogunluk * 0.85, doga: null, yanki: 0, davul: false };
  }

  private temaKur(r: MuzikRuhu) {
    this.ruh = r;
    const t = this.tema();
    this.motif = motifUret(t, this.rng);
    this.motifB = motifUret(t, this.rng);
    this.adim = 0; this.bar = 0;
    const ctx = this.ctx;
    if (ctx && this.suzgec && this.yankiGir) {
      this.suzgec.frequency.setTargetAtTime(t.tavan, ctx.currentTime, 0.3);
      this.yankiGir.gain.setTargetAtTime(t.yanki, ctx.currentTime, 0.3);
    }
  }

  private planla() {
    const ctx = this.ctx;
    if (!ctx || !this.ana) return;
    if (typeof document !== "undefined" && document.hidden) return;
    // ⚠️ ASKIDAKİ BAĞLAM: telefon kilitlenip açılınca / uygulama arka plandan dönünce bağlam
    // "suspended"/"interrupted" kalabiliyor; sayfa daha önce dokunuş aldığı için `resume()`
    // dokunuşsuz da çoğu zaman çalışır (en çok 1.5 sn'de bir dene).
    if (ctx.state !== "running") {
      const simdi = Date.now();
      if (simdi - this.sonDirilme > 1500) { this.sonDirilme = simdi; ctx.resume().catch(() => {}); }
      return;
    }
    // ⚠️ GERİDE KALAN SAAT: arka planda bağlam çalışmaya devam ettiyse (masaüstü) `sonraki`
    // dakikalarca geride kalır ve döngü yüzlerce notayı AYNI ANDA çalardı — yeniden hizala.
    if (this.sonraki < ctx.currentTime - 0.25) this.sonraki = ctx.currentTime + 0.05;
    const ileri = 0.12;
    while (this.sonraki < ctx.currentTime + ileri) {
      this.sekizlik(this.sonraki);
      const t = this.tema();
      this.sonraki += 60 / t.bpm / 2;
    }
  }

  /** Bir sekizlik: bar başında akor/geçiş, her adımda melodi (+bas/davul). */
  private sekizlik(t0: number) {
    const ana = this.ana!;
    const t = this.tema();
    const barBasi = this.adim % 8 === 0;
    if (barBasi) {
      // Geçiş: hedef ruh farklıysa söndür, sonraki barda yenisini kur.
      if (this.hedefRuh !== this.ruh && this.gecis === 0) {
        ana.gain.setTargetAtTime(0.0001, t0, 0.25);
        this.gecis = 1;
      } else if (this.gecis === 1) {
        this.temaKur(this.hedefRuh);
        ana.gain.setTargetAtTime(this.duzey(), t0, 0.6);
        this.gecis = 0;
        this.araBitis = 0;
      }
    }
    const ara = t0 < this.araBitis;
    if (barBasi && this.gecis === 0) {
      const akor = t.akorlar[this.bar % t.akorlar.length];
      const barSn = (60 / t.bpm) * 4;
      // ARA'da da altlık sürer (biraz daha kısık) — oyun hiç TAM sessiz kalmaz.
      for (const yt of akor) this.altlik(t0, t.kok * 2 * Math.pow(2, yt / 12), barSn, ara ? 0.7 : 1);
      this.bar++;
      // Bölüm bitti: ARA (melodi dinlenir).
      if (!ara && t.bolum > 0 && this.bar % t.bolum === 0) {
        const [a, b] = t.bosluk;
        this.araBitis = t0 + barSn + a + this.rng() * (b - a);
        // Sonraki bölüm yeni motifle başlar.
        this.motif = motifUret(t, this.rng);
        this.motifB = motifUret(t, this.rng);
      }
    }
    // Doğa sesi: gündüz kuş, gece cırcır böceği (ARA'da daha sık).
    if (t.doga && this.gecis === 0) {
      const p = t.doga === "kus" ? (ara ? 0.07 : 0.025) : (ara ? 0.1 : 0.06);
      if (this.rng() < p) { if (t.doga === "kus") this.kus(t0); else this.cirkir(t0); }
    }
    if (ara) {
      // Arada tek tük çan: müzik "durmadı, nefes alıyor".
      if (this.rng() < 0.05 && !konusmaSuruyor()) this.lead(t0, t.kok * 4 * Math.pow(2, dereceYarimTon(t, Math.floor(this.rng() * 8)) / 12), "zil", SEVIYE.lead * 0.55);
      this.adim++;
      return;
    }
    if (this.gecis === 1) { this.adim++; return; }
    const i = this.adim % 16;
    // A A B A: dört iki-barlık cümlenin üçüncüsü farklı.
    const cumle = Math.floor(this.adim / 16) % 4;
    const d = (cumle === 2 ? this.motifB : this.motif)[i];
    // Kayıt çalarken ya da jingle sürerken melodi SUSAR (altlık ve bas devam eder, kısık).
    const sus = konusmaSuruyor() || t0 < this.jingleBitis;
    if (d !== null && d !== undefined && !sus) {
      const f = t.kok * 4 * Math.pow(2, dereceYarimTon(t, d) / 12);
      this.lead(t0, f, t.enst, SEVIYE.lead);
    }
    if (t.bas && i % 4 === 0) {
      const akor = t.akorlar[(this.bar - 1 + t.akorlar.length) % t.akorlar.length];
      this.basNota(t0, t.kok * Math.pow(2, (akor[0] + (i % 8 === 4 ? 7 : 0)) / 12));
    }
    if (t.davul) {
      if (i % 4 === 2) this.tahta(t0);
      if (i % 2 === 1) this.calkala(t0);
    }
    this.adim++;
  }

  // ---- enstrümanlar -------------------------------------------------------------
  /** FM nota: marimba (1:4, kısa), kalimba (1:5.4, tıngır), çan (1:3.5, uzun). */
  private lead(t0: number, f: number, enst: Enstruman, gain: number) {
    const ctx = this.ctx!, ana = this.ana!;
    const [oran, indeks, modSure, sure] = enst === "marimba" ? [4, 2.4, 0.07, 0.75] : enst === "kalimba" ? [5.4, 1.6, 0.05, 0.6] : [3.5, 3, 0.35, 1.7];
    // Perde ±10 sent oynar: her vuruş aynı olmasın (canlı çalgı hissi).
    const ff = f * Math.pow(2, (this.rng() - 0.5) * 0.017);
    const car = ctx.createOscillator(), mod = ctx.createOscillator();
    const mg = ctx.createGain(), g = ctx.createGain();
    car.type = "sine"; mod.type = "sine";
    car.frequency.setValueAtTime(ff, t0);
    mod.frequency.setValueAtTime(ff * oran, t0);
    mg.gain.setValueAtTime(ff * indeks, t0);
    mg.gain.exponentialRampToValueAtTime(ff * 0.02 + 0.01, t0 + modSure);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + sure);
    mod.connect(mg).connect(car.frequency);
    car.connect(g).connect(ana);
    car.start(t0); mod.start(t0);
    car.stop(t0 + sure + 0.05); mod.stop(t0 + sure + 0.05);
  }
  /** Altlık: iki hafif detone üçgen, yavaş açılır — akorun yumuşak yatağı. */
  private altlik(t0: number, f: number, sure: number, kat = 1) {
    const ctx = this.ctx!, ana = this.ana!;
    for (const det of [-5, 5]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(f, t0);
      o.detune.value = det;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(SEVIYE.pad * kat, t0 + Math.min(0.9, sure * 0.3));
      g.gain.setTargetAtTime(0.0001, t0 + sure * 0.85, sure * 0.12);
      o.connect(g).connect(ana);
      o.start(t0); o.stop(t0 + sure * 1.25);
    }
  }
  private basNota(t0: number, f: number) {
    const ctx = this.ctx!, ana = this.ana!;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "triangle";
    // Telefon hoparlörü 150 Hz altını basmaz: bas bir oktav yukarıda da duyulsun diye ikinci ses.
    o.frequency.setValueAtTime(f < 110 ? f * 2 : f, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(SEVIYE.bas, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
    o.connect(g).connect(ana);
    o.start(t0); o.stop(t0 + 0.46);
  }
  private tahta(t0: number) {
    const ctx = this.ctx!, ana = this.ana!;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(820, t0);
    o.frequency.exponentialRampToValueAtTime(560, t0 + 0.04);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(SEVIYE.davul, t0 + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
    o.connect(g).connect(ana);
    o.start(t0); o.stop(t0 + 0.08);
  }
  private gurultuTampon?: AudioBuffer;
  private calkala(t0: number) {
    const ctx = this.ctx!, ana = this.ana!;
    if (!this.gurultuTampon) {
      const n = Math.floor(ctx.sampleRate * 0.2);
      this.gurultuTampon = ctx.createBuffer(1, n, ctx.sampleRate);
      const v = this.gurultuTampon.getChannelData(0);
      for (let i = 0; i < n; i++) v[i] = Math.random() * 2 - 1;
    }
    const k = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    k.buffer = this.gurultuTampon;
    f.type = "highpass"; f.frequency.value = 6000;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(SEVIYE.davul * 0.6, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
    k.connect(f).connect(g).connect(ana);
    k.start(t0); k.stop(t0 + 0.07);
  }
  /** Sessizlikte kuş: iki hızlı yukarı süpürme (gündüz, dışarıda). */
  private kus(t0: number) {
    const ctx = this.ctx!, ana = this.ana!;
    const taban = 2600 + this.rng() * 900;
    for (let i = 0; i < 2; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      const t = t0 + i * 0.13;
      o.type = "sine";
      o.frequency.setValueAtTime(taban, t);
      o.frequency.exponentialRampToValueAtTime(taban * 1.35, t + 0.07);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(SEVIYE.kus, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      o.connect(g).connect(ana);
      o.start(t); o.stop(t + 0.11);
    }
  }

  /** Gece cırcır böceği: 4.3 kHz civarında üç-dört hızlı vuruş (titreşen kanat). */
  private cirkir(t0: number) {
    const ctx = this.ctx!, ana = this.ana!;
    const f = 4100 + this.rng() * 500, n = 3 + Math.floor(this.rng() * 2);
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      const t = t0 + i * 0.055;
      o.type = "sine";
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(SEVIYE.cirkir, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
      o.connect(g).connect(ana);
      o.start(t); o.stop(t + 0.05);
    }
  }

  /**
   * Olay müziği (kısa "stinger"): o anki temanın tonunda. Müzik kapalıysa false döner — oyun
   * o zaman kendi efektini çalar. Çalarken melodi susar (üst üste iki melodi olmaz).
   */
  jingle(tur: Jingle): boolean {
    if (!this.ctx || !this.ana || !this.zaman) return false;
    // ⚠️ KONUŞMANIN ÜSTÜNE BAŞLAMAZ: seviye çoğu zaman doğru cevabın hemen ardından gelir ve
    // kelime o sırada çalıyor olabilir — kelime bitince (en geç 3 sn) çalar.
    if (konusmaSuruyor()) {
      const bas = Date.now();
      const bekle = () => {
        if (!this.zaman) return;
        if (konusmaSuruyor() && Date.now() - bas < 3000) setTimeout(bekle, 150);
        else this.jingleCal(tur);
      };
      setTimeout(bekle, 150);
      return true;
    }
    this.jingleCal(tur);
    return true;
  }
  private jingleCal(tur: Jingle) {
    const ctx = this.ctx;
    if (!ctx || !this.ana) return;
    const t = this.tema();
    const kok = t.kok * 4;
    const n = (yt: number) => kok * Math.pow(2, yt / 12);
    const t0 = ctx.currentTime + 0.03;
    const DIZI: Record<Jingle, Array<[number, number]>> = {
      // [yarım ton, başlangıç sn]
      seviye: [[0, 0], [4, 0.09], [7, 0.18], [12, 0.27], [16, 0.36], [19, 0.45], [24, 0.6]],
      gorev: [[7, 0], [9, 0.12], [12, 0.24], [16, 0.42]],
      sandik: [[12, 0], [16, 0.07], [19, 0.14], [24, 0.21], [19, 0.3], [24, 0.38]],
      elma: [[19, 0], [16, 0.1], [12, 0.2], [7, 0.3], [12, 0.48]],
      kalp: [[4, 0], [7, 0.14], [12, 0.28]],
      // Gün doğumu: yavaş yükselen beşli + tepede tutulan nota.
      sabah: [[0, 0], [4, 0.22], [7, 0.44], [11, 0.66], [12, 0.9], [16, 1.2]],
    };
    let son = 0;
    for (const [yt, dt] of DIZI[tur]) { this.lead(t0 + dt, n(yt), tur === "elma" ? "kalimba" : "zil", SEVIYE.jingle); son = Math.max(son, dt); }
    // Bitişte akor (seviye/görev): altlık değil parlak çan üçlüsü.
    if (tur === "seviye" || tur === "gorev") for (const yt of [0, 4, 7]) this.lead(t0 + son + 0.14, n(yt + 12), "zil", SEVIYE.jingle * 0.5);
    this.jingleBitis = t0 + son + 1.1;
  }
  /** Test/ölçüm. */
  durum() { return { calisiyor: !!this.zaman, ruh: this.ruh, hedef: this.hedefRuh }; }
}

export const ciftlikMuzik = new CiftlikMuzik();
