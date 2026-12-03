/**
 * YARIŞ BAŞLANGIÇ SESİ — davranış testi (metin eşleştirmesi DEĞİL).
 *
 * ⚠️ Bu paketteki öteki juice testleri kaynak dosyada dizgi arıyor; ses için
 * bu yetmez, çünkü mesele "çağrı var mı" değil ÇIKAN SESİN KENDİSİ: 3-2-1
 * tiklerinin AYNI perdede olması, "BAŞLA"nın daha TİZ olması. Bu yüzden
 * sahte bir AudioContext kurulup gerçekten hangi osilatörlerin hangi
 * frekansta açıldığı ölçülüyor.
 *
 * Desen motor sporlarının (ve atletizmin) evrensel işareti: aynı perdede N
 * kısa tik, sonra daha tiz ve daha uzun bir "başla". Sayımda perdenin
 * DEĞİŞMEMESİ kasıtlı — yükselen bir sayım son notayı sıradanlaştırır.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

type OscKayit = { tip: string; frekanslar: number[]; hedefler: number[] };
/** Süzgecin KURULUM frekansı ile sonradan SÜRÜLEN hedefleri ayrı tutulur. */
type FiltreKayit = { tip: string; kurulum: number[]; hedef: number[] };
let OSC: OscKayit[] = [];
let FILTRE: FiltreKayit[] = [];
let GURULTU = 0;
/** `osc.detune`a bağlanan düğüm sayısı — titrek ateşlemenin bekçisi. */
let DETUNE_BAGLI = 0;

function bosParam() {
  return { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {},
           linearRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} };
}

class SahteCtx {
  currentTime = 0;
  sampleRate = 44100;
  state = "running";
  destination = {};
  resume() { return Promise.resolve(); }
  createOscillator() {
    const k: OscKayit = { tip: "sine", frekanslar: [], hedefler: [] };
    OSC.push(k);
    return {
      get type() { return k.tip; },
      set type(v: string) { k.tip = v; },
      detune: { __ad: "detune", value: 0, ...bosParam() },
      frequency: {
        setValueAtTime: (v: number) => k.frekanslar.push(v),
        exponentialRampToValueAtTime: (v: number) => k.frekanslar.push(v),
        setTargetAtTime: (v: number) => k.hedefler.push(v),
      },
      connect: (t: unknown) => t,
      setPeriodicWave() { k.tip = "custom"; },
      start() {}, stop() {},
    };
  }
  createGain() {
    return {
      gain: bosParam(),
      connect: (t: unknown) => {
        if ((t as { __ad?: string })?.__ad === "detune") DETUNE_BAGLI++;
        return t;
      },
    };
  }
  createBiquadFilter() {
    const k: FiltreKayit = { tip: "", kurulum: [], hedef: [] };
    FILTRE.push(k);
    return {
      get type() { return k.tip; },
      set type(v: string) { k.tip = v; },
      Q: { value: 0 },
      frequency: {
        value: 0,
        setValueAtTime: (v: number) => k.kurulum.push(v),
        exponentialRampToValueAtTime: (v: number) => k.hedef.push(v),
        linearRampToValueAtTime: (v: number) => k.hedef.push(v),
        setTargetAtTime: (v: number) => k.hedef.push(v),
        cancelScheduledValues() {},
      },
      connect: (t: unknown) => t,
    };
  }
  createBufferSource() {
    GURULTU++;
    return { buffer: null, loop: false, connect: (t: unknown) => t, start() {}, stop() {} };
  }
  createPeriodicWave() { return {}; }
  createBuffer(_ch: number, n: number) {
    return { sampleRate: 44100, getChannelData: () => new Float32Array(n) };
  }
}

// ⚠️ AudioContext MODÜL YÜKLENMEDEN ÖNCE kurulmalı: audio.ts bağlamı bir kez
// yaratıp saklıyor, sonradan kurulan sahte hiç kullanılmaz.
(globalThis as unknown as { AudioContext: unknown }).AudioContext = SahteCtx;
(globalThis as unknown as { window: { AudioContext: unknown } }).window ??= { AudioContext: SahteCtx };
(globalThis as unknown as { window: { AudioContext: unknown } }).window.AudioContext = SahteCtx;

const { sfx } = await import("@/lib/juice");
const { motorDongusu } = await import("@/lib/audio");

/** En yüksek perdeli osilatörün başlangıç frekansı. */
const enTiz = () => Math.max(...OSC.map((o) => o.frekanslar[0] ?? 0));

describe("yarış başlangıç sesi", () => {
  beforeEach(() => { OSC = []; FILTRE = []; GURULTU = 0; });

  it("sayım tiki gerçekten ses üretiyor", () => {
    sfx("sayim", { titresim: false });
    expect(OSC.length, "hiç osilatör açılmadı — ses kod yolunda kayboluyor").toBeGreaterThan(0);
  });

  /**
   * ⚠️ ÜÇ TİK BİRBİRİNİN AYNI OLMALI. "Başla"nın farklı olduğu ancak
   * öncekiler tekdüze olunca anlaşılır.
   */
  it("3-2-1 tikleri AYNI perdede", () => {
    sfx("sayim", { titresim: false });
    const bir = OSC.map((o) => o.frekanslar.join(","));
    OSC = [];
    sfx("sayim", { titresim: false });
    const iki = OSC.map((o) => o.frekanslar.join(","));
    expect(iki, "tikler arasında perde değişiyor — sayım yükseliyor").toEqual(bir);
  });

  it("BAŞLA sesi sayım tikinden BELİRGİN tiz", () => {
    sfx("sayim", { titresim: false });
    const tik = enTiz();
    OSC = [];
    sfx("start", { titresim: false });
    const bas = enTiz();
    expect(bas, "başlangıç sesi tikten tiz değil — ikisi ayırt edilemez").toBeGreaterThan(tik * 1.5);
  });

  /**
   * Sesi "geri sayım" değil "YARIŞ geri sayımı" yapan şey motor: perdesi
   * KAYAN testere dalgası. Sabit perdeli bir ton düdük olur.
   */
  it("hem tikte hem başlangıçta motor sesi var (perdesi kayan testere)", () => {
    for (const k of ["sayim", "start"] as const) {
      OSC = [];
      sfx(k, { titresim: false });
      const testere = OSC.filter((o) => o.tip === "sawtooth");
      expect(testere.length, `${k}: motor sesi yok`).toBeGreaterThan(0);
      const kayan = testere.filter((o) => o.frekanslar.length > 1 && o.frekanslar[0] !== o.frekanslar[1]);
      expect(kayan.length, `${k}: motorun perdesi kaymıyor — düdük gibi duyulur`).toBeGreaterThan(0);
    }
  });

  it("başlangıçta gaz AÇILIYOR (perde yükseliyor), tikte yalnız blip", () => {
    sfx("start", { titresim: false });
    const m = OSC.find((o) => o.tip === "sawtooth")!;
    expect(m.frekanslar[m.frekanslar.length - 1]).toBeGreaterThan(m.frekanslar[0] * 3);
  });

  /** Lastik cıyaklaması periyodik değildir — süzülmüş gürültü olmalı. */
  it("başlangıçta lastik cıyaklaması (gürültü) var", () => {
    sfx("start", { titresim: false });
    expect(GURULTU, "gürültü kaynağı açılmadı").toBeGreaterThan(0);
    OSC = []; GURULTU = 0;
    sfx("sayim", { titresim: false });
    expect(GURULTU, "sayım tikinde de cıyaklama var — başlangıç ayırt edilemez").toBe(0);
  });
});

describe("yarış geri sayımı (Yarışı)", () => {
  const kart = readFileSync(join(process.cwd(), "src/pages/games/KartGame.tsx"), "utf8");

  it("sayım sesi SAYI DEĞİŞİNCE çalıyor, her karede değil", () => {
    expect(/let sonSayi = /.test(kart), "sayı takibi yok").toBe(true);
    expect(/if \(shown !== sonSayi\)/.test(kart),
      "ses `shown` hesabının yanında — saniyede 60 bip demek").toBe(true);
    expect(/sfx\(shown > 0 \? "sayim" : "start"\)/.test(kart),
      "tik ve başlangıç sesi ayrılmamış").toBe(true);
  });

  /**
   * ⚠️ ÖLÇÜLDÜ (`tools/perf/sesZaman.mjs`, ~10 fps): sayaç fizik dt'siyle
   * beslendiğinde tikler 1.0 sn yerine 2.0 sn arayla çalıyor, "3-2-1"
   * 3.2 sn yerine 5.8 sn sürüyordu — çünkü `DT_MAX` (0.05) 20 fps'in
   * altındaki her kareyi kırpıyor. Sayaç kelepçesiz süreyi kullanmalı.
   */
  it("sayaç kelepçesiz gerçek süreyi kullanıyor", () => {
    expect(/cd -= Math\.min\(0\.5, dtRaw\)/.test(kart),
      "sayaç DT_MAX ile kelepçeli — yavaş cihazda geri sayım uzuyor").toBe(true);
  });
});

/**
 * KUTLAMA ve KİLİT — "bölüm bitti" ile "yeni bölüm açıldı" AYRI duyulmalı.
 *
 * ⚠️ İkisi arka arkaya çalıyor (bölümü bitir → sonraki bölüm açıldı). Aynı
 * aileden olsalardı çocuk tek bir uzun ses duyar, "bir şey açıldı" bilgisi
 * kaybolurdu. Bu yüzden kutlama MELODİK (yükselen notalar + kıvılcım),
 * kilit MEKANİK (mandal tıkırtısı + parıltı, hiç nota yok).
 *
 * ⚠️ ALKIŞ YOK: gerçek alkış kayıt ister (bu uygulamada hazır ses dosyası
 * yok), sentetiği telefonda parazite benziyor ve alkış bir KALABALIK sesi —
 * "kendi rekorun, kıyas yok" ilkesiyle çelişir.
 */
describe("kutlama ve kilit sesleri", () => {
  beforeEach(() => { OSC = []; GURULTU = 0; });

  it("kutlama gerçekten ses üretiyor", () => {
    sfx("kutlama", { titresim: false });
    expect(OSC.length, "hiç osilatör açılmadı — ses kod yolunda kayboluyor").toBeGreaterThan(0);
  });

  it("kutlama BİTİŞ'ten daha büyük bir olay (daha çok katman)", () => {
    sfx("bitis", { titresim: false });
    const bitisN = OSC.length;
    OSC = [];
    sfx("kutlama", { titresim: false });
    expect(OSC.length, "kutlama bitiş kadar — bölümü bitirmek tek soruyla aynı duyuluyor")
      .toBeGreaterThan(bitisN);
  });

  it("kutlamanın perdesi YÜKSELİYOR (başarı yönü)", () => {
    sfx("kutlama", { titresim: false });
    // Gövde notaları: üçgen dalga. İlk ile son arasında yükseliş olmalı.
    const govde = OSC.filter((o) => o.tip === "triangle").map((o) => o.frekanslar[0]);
    expect(govde.length).toBeGreaterThan(2);
    expect(govde[govde.length - 1], "son nota ilkinden tiz değil").toBeGreaterThan(govde[0]);
  });

  it("kutlamada KIVILCIM var (kısa tiz çıtlar) ve alçak gövde vuruşu", () => {
    sfx("kutlama", { titresim: false });
    const frekanslar = OSC.map((o) => o.frekanslar[0] ?? 0);
    expect(Math.max(...frekanslar), "kıvılcım yok — konfetinin sesi eksik").toBeGreaterThan(1500);
    expect(Math.min(...frekanslar), "alçak vuruş yok — telefon hoparlöründe cılız kalır")
      .toBeLessThan(200);
  });

  /**
   * ⚠️ KİLİT HİÇ NOTA TAŞIMAMALI. Melodik olsaydı kutlamanın devamı gibi
   * duyulur, ayrı bir "açıldı" bilgisi vermezdi.
   */
  it("kilit MEKANİK: gürültü katmanları var, tiz nota yok", () => {
    sfx("kilit", { titresim: false });
    expect(GURULTU, "kilit sesinde gürültü (mandal/parıltı) yok").toBeGreaterThan(1);
    const tiz = OSC.filter((o) => (o.frekanslar[0] ?? 0) > 400);
    expect(tiz.length, "kilit melodik nota taşıyor — kutlamayla karışır").toBe(0);
  });

  it("kilit ile kutlama birbirine benzemiyor", () => {
    sfx("kutlama", { titresim: false });
    const k = { osc: OSC.length, gur: GURULTU };
    OSC = []; GURULTU = 0;
    sfx("kilit", { titresim: false });
    const l = { osc: OSC.length, gur: GURULTU };
    // Kutlama nota ağırlıklı, kilit gürültü ağırlıklı.
    expect(k.osc, "kutlama nota ağırlıklı değil").toBeGreaterThan(k.gur);
    expect(l.gur, "kilit gürültü ağırlıklı değil").toBeGreaterThan(l.osc);
  });
});

/**
 * GO-KART MOTORU — sürekli katman.
 *
 * ⚠️ KULLANICI ŞARTI: "Yarış oyununda ses çok kötü ve gürültülü, araba
 * GO KART sesi istiyorum." Eski motor iki detone TESTERE + perdeyi TAKİP
 * eden bir alçak geçirendi; ölçüldü (gerçek grafik `OfflineAudioContext`
 * ile render edilip tayfı alındı, araç: `tools/perf/sesTayf.mjs`):
 *   · ateşleme periyoduna katlanmış darbe oranı tam gazda **0.369** —
 *     yani tam da çocuğun hızlandığı anda motor DÜZ BİR DRONA dönüşüyordu.
 *     Yeni kurulumda her devirde **0.94+**.
 *   · tepe çarpanı (crest) 2.74-3.15 → **4.15-4.98**.
 * Buradaki testler o kararın YAPISINI kilitler; sayısal ölçüm araçta.
 */
describe("go-kart motoru (sürekli katman)", () => {
  beforeEach(() => { OSC = []; FILTRE = []; GURULTU = 0; DETUNE_BAGLI = 0; });

  /**
   * Motorun kulaktaki imzası perde değil ATEŞLEME DARBESİDİR. Darbe, özel
   * bir `PeriodicWave` ile üretiliyor; düz bir testere/sine dronu değil.
   */
  it("ateşleme darbesi özel dalgayla üretiliyor (dron değil)", () => {
    const m = motorDongusu({ bas: 66, tepe: 250 });
    expect(OSC.length, "motor osilatör açmadı").toBeGreaterThan(0);
    expect(OSC.some((o) => o.tip === "custom"),
      "motor sesi hazır dalga biçimlerinden biri — darbe treni yok, dron var").toBe(true);
    m.dur();
  });

  /** Hırıltı (rasp) ateşlemeyle kapılanan gürültüdür — gürültü kaynağı şart. */
  it("ateşlemeyle kapılanan hırıltı katmanı var", () => {
    const m = motorDongusu({ bas: 66, tepe: 250 });
    expect(GURULTU, "hırıltı için gürültü kaynağı açılmadı").toBeGreaterThan(0);
    m.dur();
  });

  /**
   * ⚠️ ASIL KURAL: EGZOZ FORMANTLARI DEVİRLE KAYMAZ. Egzoz borusunun boyu
   * devirle değişmez; kayan formant tını değişmeden yalnız TRANSPOZE olan
   * bir ses verir ve kulak bunu "sentezleyici süpürmesi" diye duyar. Eski
   * sürümün asıl kusuru buydu.
   */
  it("gaz açılınca devir yükseliyor ama egzoz formantları YERİNDE kalıyor", () => {
    const m = motorDongusu({ bas: 66, tepe: 250 });
    OSC.forEach((o) => { o.hedefler.length = 0; });
    FILTRE.forEach((f) => { f.hedef.length = 0; });
    m.ayarla(1);

    const devir = OSC.flatMap((o) => o.hedefler);
    expect(devir.some((v) => v > 200),
      "gaz açıldı ama hiçbir osilatörün devri yükselmedi").toBe(true);

    const bantlar = FILTRE.filter((f) => f.tip === "bandpass");
    expect(bantlar.length, "egzoz formantı yok").toBeGreaterThan(0);
    for (const b of bantlar) {
      expect(b.hedef.length,
        `egzoz formantı (${b.kurulum[0]} Hz) devirle kayıyor — tını sabit kalır, ` +
        "ses motor değil süpürme gibi duyulur").toBe(0);
    }
    m.dur();
  });

  /**
   * ⚠️ **MOTOR GÜRÜLTÜ İÇERMEK ZORUNDA.** Kullanıcı bu sesi *"aşırı berbat"*
   * diye bildirdi ve sebep ölçüldü (`tools/perf/sesTayf.mjs`): `harm%`
   * **0.999**, yani enerjinin tamamı ateşleme frekansının tam katlarında.
   * Bu bir motor değil, matematiksel olarak kusursuz bir TON YIĞINI — yani
   * elektronik vızıltı. (Kıyas: şikâyet EDİLMEYEN otomobil motoru 0.31-0.88.)
   *
   * Var olan `rasp` katmanı kurtarmıyordu, çünkü kapısı AYNI osilatörden
   * sürülüyor: gürültü de kusursuz periyodik olup harmoniklerin üstüne
   * katlanıyor. Bu yüzden bekçi "gürültü kaynağı var mı" diye DEĞİL, kaç
   * AYRI kaynak var diye sorar — ateşlemeden bağımsız bir katman şart.
   */
  it("ateşlemeden BAĞIMSIZ sürekli yanma gürültüsü var", () => {
    const m = motorDongusu({ bas: 66, tepe: 250 });
    expect(GURULTU,
      "motorda yalnız ateşlemeyle kapılanan hırıltı var; sürekli yanma/emiş " +
      "katmanı yok. Kapılanan gürültü periyodiktir, harm% 1'e yapışır ve ses " +
      "motor değil vızıltı gibi duyulur").toBeGreaterThanOrEqual(3);
    m.dur();
  });

  /**
   * ⚠️ Gerçek yanma metronom değildir; `OscillatorNode` kusursuzdur. Perde
   * çevrimden çevrime oynamazsa harmonikler tam katlarda kalır ve ses
   * "elektronik" damgasını yer. `detune`a bağlanan düğüm bunun bekçisi.
   */
  it("ateşleme periyodu çevrimden çevrime oynuyor (titrek)", () => {
    const m = motorDongusu({ bas: 66, tepe: 250 });
    expect(DETUNE_BAGLI,
      "osilatörün detune'una hiçbir şey bağlı değil — ateşleme metronom gibi " +
      "kusursuz, ses motor değil sentez gibi duyulur").toBeGreaterThan(0);
    m.dur();
  });

  /**
   * ⚠️ Hırıltı kapısının TABANI sıfır olamaz: tam kapanan kapı hırıltıyı da
   * kusursuz periyodik yapar, yani gürültü olmaktan çıkarır. Eskiden
   * `raspKapi.gain.setValueAtTime(0, t0)` yazıyordu; bekçi o sıfıra takılır.
   */
  it("hırıltı kapısı tam kapanmıyor", () => {
    const kaynak = readFileSync(join(process.cwd(), "src/lib/audio.ts"), "utf8");
    const govde = kaynak.slice(kaynak.indexOf("export function motorDongusu"),
      kaynak.indexOf("export function arabaMotorDongusu"));
    const m = /raspKapi\.gain\.setValueAtTime\(([^,]+),/.exec(govde);
    expect(m, "raspKapi'nin kurulum değeri bulunamadı").not.toBeNull();
    const taban = m![1].trim();
    expect(taban, "hırıltı kapısının tabanı 0 — kapı tam kapanınca gürültü " +
      "periyodikleşiyor ve harm% 1'e yapışıyor").not.toBe("0");

    const sabit = /const KART_YANMA = ([\d.]+), KART_TITREK = ([\d.]+), KART_RASP_TABAN = ([\d.]+);/
      .exec(kaynak);
    expect(sabit, "KART_* sabitleri bulunamadı").not.toBeNull();
    expect(Number(sabit![1]), "sürekli yanma katmanı kısılmış").toBeGreaterThan(0.1);
    expect(Number(sabit![2]), "titrek ateşleme kısılmış").toBeGreaterThan(10);
    expect(Number(sabit![3]), "hırıltı kapısının tabanı sıfırlanmış").toBeGreaterThan(0);
  });
});

/**
 * KART MOTORU ARTIK GERÇEK KAYIT — kullanıcı sentezi İKİ KEZ reddetti
 * ("ses çok kötü ve gürültülü", sonra "aşırı berbat") ve hazır kayıt istedi.
 * Kayıtlar CC0 (köken: `public/audio/motor/LICENSE.md`).
 *
 * ⚠️ Bu bloğun asıl koruduğu şey TINI DEĞİL DUYULABİLİRLİK: kayıtlar bas
 * ağırlıklı (tayf merkezi 324-546 Hz) ve küçük telefon hoparlörü ~700 Hz'in
 * altını basmıyor. Ham hâlde bağlandığında telefonda **-78.2 dB** ölçüldü —
 * sentezin 40 dB altı, yani kullanıcının Honor 9x'te bildirdiği "ses gitmiş"
 * hatasının birebir tekrarı. Harmonik üreteç çıkarılırsa oyun sessizleşir,
 * ama hiçbir tsc/eslint hatası vermez; bekçi bunun içindir.
 */
describe("kart motoru: gerçek kayıt (Yarışı)", () => {
  const audioSrc = readFileSync(join(process.cwd(), "src/lib/audio.ts"), "utf8");
  const govde = audioSrc.slice(
    audioSrc.indexOf("export function kartMotorKaydi"),
    audioSrc.indexOf("/**\n * OTOMOBİL MOTORU"));

  it("altı CC0 kayıt ve lisans dosyası depoda duruyor", () => {
    for (let i = 0; i < 6; i++) {
      const yol = join(process.cwd(), `public/audio/motor/step_${i}.wav`);
      expect(existsSync(yol), `motor kaydı eksik: step_${i}.wav`).toBe(true);
    }
    const lis = readFileSync(join(process.cwd(), "public/audio/motor/LICENSE.md"), "utf8");
    expect(/CC0/.test(lis), "motor kayıtlarının lisans/köken belgesi CC0 demiyor").toBe(true);
  });

  it("Yarışı sentez motorunu değil KAYDI kullanıyor", () => {
    const kart = readFileSync(join(process.cwd(), "src/pages/games/KartGame.tsx"), "utf8");
    expect(/kartSedanMotorKaydi\s*\(/.test(kart),
      "Yarışı kayıt motorunu çağırmıyor").toBe(true);
    expect(/\bmotorDongusu\s*\(/.test(kart),
      "Yarışı sentez motoruna geri dönmüş — kullanıcı o sesi iki kez reddetti").toBe(false);
  });

  it("harmonik üreteç var (kayıt telefonda bu olmadan duyulmuyor)", () => {
    expect(/createWaveShaper\s*\(/.test(govde),
      "harmonik üreteç yok: kayıtların enerjisi telefon hoparlörünün " +
      "basamadığı bas bölgede kalır ve oyun sessiz duyulur (ölçüm: -78.2 dB)").toBe(true);
    expect(/highpass/.test(govde),
      "telefonun basamadığı dip kesilmiyor").toBe(true);
  });

  it("üreteç gazla TERS sürülüyor (rölanti-tam gaz uçurumunu kapatır)", () => {
    const m = /uretecG\.gain\.setTargetAtTime\(\s*KART_URETEC\s*\*\s*\(([^)]+)\)/.exec(govde);
    expect(m, "üretecin gaza bağlı sürüşü bulunamadı").not.toBeNull();
    // ifade "2.2 - 1.6 * k" biçiminde: k katsayısı NEGATİF olmalı.
    const ifade = m![1];
    const kAt = /-\s*([\d.]+)\s*\*\s*k/.exec(ifade);
    expect(kAt,
      "üreteç gazla ARTIYOR. Ham kayıtta rölanti ile tam gaz arasında " +
      "telefonda 24 dB fark vardı; üreteç rölantide güçlü olmalı").not.toBeNull();
    expect(Number(kAt![1])).toBeGreaterThan(0.5);
  });

  it("kayıt inmezse sentez motoruna düşüyor (oyun sessiz kalmaz)", () => {
    const yakala = govde.slice(govde.indexOf(".catch("));
    expect(/motorDongusu\s*\(/.test(yakala),
      "kayıt yüklenemediğinde yedek sentez yok — ağ hatasında motor tamamen susar").toBe(true);
  });
});
