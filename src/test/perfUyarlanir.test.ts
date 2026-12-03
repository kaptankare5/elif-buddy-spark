/**
 * UYARLANIR ÇÖZÜNÜRLÜK BEKÇİSİ.
 *
 * ⚠️ İKİ HATA ÖLÇÜLEREK BULUNDU, ikisi de aynı yöne bakıyordu: uyarlama tam
 * da EN ÇOK gereken (en yavaş) cihazda çalışmıyordu.
 *   1) Pencere KARE sayıyordu → 10 fps'lik cihaz ilk düzeltmeyi 15 sn sonra
 *      alıyordu (60 fps'lik cihaz 2.5 sn sonra).
 *   2) "Sekme arkaplanda" koruması dt > 0.2 sn'yi eliyordu → 5 fps altındaki
 *      HER kare atılıyor, uyarlama hiç devreye girmiyordu. Ölçüldü: Yarışı
 *      4-5 fps'te canvas 824×1760'ta ÇAKILI kalıyordu.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { AKSIYON_TEMPOSU, KILIT30_MS, createResSampler, createSakinTempo } from "@/pages/games/_perf";

/** `sn` saniye boyunca `fps` hızında kare besler, uygulanan oranları döndürür. */
function kosu(fps: number, sn: number, min = 1, max = 2): number[] {
  const oranlar: number[] = [];
  const s = createResSampler((r) => oranlar.push(r), min, max);
  const dt = 1 / fps;
  for (let t = 0; t < sn; t += dt) s.sample(dt);
  return oranlar;
}

describe("uyarlanır çözünürlük", () => {
  it("YAVAŞ cihazda çözünürlüğü düşürür", () => {
    const o = kosu(20, 10);          // 20 fps = 50 ms, SLOW_MS 22'nin çok üstü
    expect(o[o.length - 1]).toBeLessThan(o[0]);
  });

  it("ÇOK yavaş cihazda (4 fps) da düşürür — eski dt eşiği burada eliyordu", () => {
    const o = kosu(4, 12);
    expect(o[o.length - 1], "4 fps'te uyarlama hiç devreye girmiyor").toBeLessThan(o[0]);
    expect(o[o.length - 1]).toBe(1);  // tabana kadar iner
  });

  it("HIZLI cihazda tavanda kalır", () => {
    const o = kosu(120, 10);          // 8.3 ms — FAST_MS 13'ün altında
    expect(o[o.length - 1]).toBe(2);
  });

  it("ilk düzeltme cihaz hızından BAĞIMSIZ sürede gelir", () => {
    // ⚠️ 60 fps (16.7 ms) SINANMAZ: FAST_MS 13 ile SLOW_MS 22 arasındaki ÖLÜ
    // BANTTA, orada düzeltme yapılmaması doğru davranış (salınımı önler).
    // Sınanan şey: KASAN her cihazda düzeltme ~1.6 sn içinde gelmeli. Kare
    // sayan eski kuralda 10 fps'te 15 sn, 5 fps'te 30 sn sürüyordu.
    for (const fps of [20, 15, 10, 5, 4]) {
      const o = kosu(fps, 2.2);
      expect(o.length, `${fps} fps'te 2.2 sn içinde düzeltme gelmedi`).toBeGreaterThan(1);
    }
  });

  it("ölü bantta (60 fps) boş yere oynatmaz", () => {
    expect(kosu(60, 10).length).toBe(1);   // yalnız başlangıç değeri
  });

  it("taban ve tavan aşılmaz", () => {
    expect(Math.min(...kosu(3, 20, 1, 2))).toBeGreaterThanOrEqual(1);
    expect(Math.max(...kosu(200, 20, 1, 2))).toBeLessThanOrEqual(2);
  });
});

/**
 * ÖLÇEREK KİP (Kelime Çiftliği). Kullanıcı Honor 9X'te "görsel acayip kötü" dedi: eski kural
 * 45 kare/sn altında çözünürlüğü TABANA kadar indiriyordu — düşürmenin işe yarayıp
 * yaramadığına bakmadan. Benzetimde kare süresi O ANKİ ORANA bağlı bir işlevdir.
 */
describe("uyarlanır çözünürlük — ölçerek kip", () => {
  const VS = 1000 / 60;
  /** Kare süresi (ms) orana bağlı; `sn` saniye koşar, uygulanan oranları döndürür. */
  function olcerekKosu(kareMs: (oran: number) => number, sn: number, ayar = { yavasMs: 34, olcerek: true }, min = 1, max = 2, bas = 1.5) {
    const oranlar: number[] = [];
    let oran = 0;
    const s = createResSampler((r) => { oran = r; oranlar.push(r); }, min, max, bas, ayar);
    for (let t = 0; t < sn;) { const dt = kareMs(oran) / 1000; s.sample(dt); t += dt; }
    return oranlar;
  }
  /** 60 Hz ekran: kare, GPU süresini aşan ilk vsync'e oturur. */
  const vsync = (ms: number) => Math.ceil(ms / VS - 1e-6) * VS;

  it("darboğaz piksel DEĞİLSE (sabit 40 ms) düşürmeyi geri alır — görüntü bedavaya bozulmaz", () => {
    const o = olcerekKosu(() => 40, 30);
    expect(o[o.length - 1], "işe yaramayan düşüş geri alınmadı").toBe(1.5);
    expect(Math.min(...o), "tek basamaktan fazla denendi").toBeGreaterThanOrEqual(1.25);
    // Taban ÖĞRENİLMELİ: yoksa her 1.6 sn'de bir 1.25'e inip çıkar (görüntü "nabız" atar).
    expect(o.filter((r) => r === 1.25).length, "işe yaramayan düşüş tekrar tekrar deneniyor").toBe(1);
  });

  it("eski kural aynı cihazda tabana iniyordu (kıyas — eski davranış korunuyor)", () => {
    const o = olcerekKosu(() => 40, 30, {} as never);
    expect(o[o.length - 1]).toBe(1);
  });

  it("darboğaz PİKSELSE düşürür ve kazancı tutar", () => {
    // GPU süresi piksel sayısıyla (oran²) büyür: 1.5'te 38 ms, 1.25'te 30 ms.
    const o = olcerekKosu((r) => 12 + 26 * (r / 1.5) ** 2, 20);
    expect(o[o.length - 1]).toBe(1.25);
  });

  it("60 Hz telefonda payı varsa YÜKSELİR (eski kural 16.7 ms'de hiç yükselmiyordu)", () => {
    const o = olcerekKosu((r) => vsync(6 * (r / 1.5) ** 2), 20);
    expect(o[o.length - 1]).toBe(2);
    const eski = olcerekKosu((r) => vsync(6 * (r / 1.5) ** 2), 20, {} as never);
    expect(eski[eski.length - 1]).toBe(1.5);
  });

  it("yükseltme kare düşürürse GERİ ALIR ve salınmaz", () => {
    // 1.75'te 13.6 ms (60 Hz'e sığar), 2.0'da 17.8 ms → 33.3 ms'ye düşer.
    const o = olcerekKosu((r) => vsync(10 * (r / 1.5) ** 2), 40);
    expect(o[o.length - 1]).toBe(1.75);
    expect(o.filter((r) => r === 2).length, "tavan öğrenilmedi, her pencerede yeniden deniyor").toBeLessThanOrEqual(1);
  });

  it("öğrenilen sınır zamanla unutulur (sahne hafifleyebilir) — ama yalnız ara sıra denenir", () => {
    const o = olcerekKosu((r) => vsync(10 * (r / 1.5) ** 2), 120);
    const deneme = o.filter((r) => r === 2).length;
    expect(deneme).toBeGreaterThanOrEqual(2);
    expect(deneme).toBeLessThanOrEqual(3);
  });
});

/**
 * 🎞️ TÜRE GÖRE KARE HIZI. Kullanıcı: "türüne göre uygun FPS'i koy". Google: Play 34 ms (30 kare)
 * ve 50 ms (20 kare) üstünü yavaş kare sayar; Android Frame Pacing: 16/33/49 ms arasında oynayan
 * kare takılma gibi görünür, 60'ı tutamayan oyun düzenli 30'a kilitlenmeli.
 * Benzetim: GPU süresi oran² ile büyür, kare ekranın tazelemesine (60/120 Hz) yuvarlanır;
 * 30 kilidinde oyun en erken `KILIT30_MS` sonra çizer.
 */
describe("sakin tür (Kelime Çiftliği) — 60 ya da düzenli 30", () => {
  interface Sonuc { oran: number; kilit: boolean; oranlar: number[]; kipler: boolean[]; sonKareler: number[] }
  function sakin(gpu: (oran: number, t: number) => number, sn: number, o = { min: 1, max60: 2, max30: 2.625, dpr: 2.625 }, hz = 60): Sonuc {
    let oran = 0;
    const oranlar: number[] = [];
    const t = createSakinTempo((r) => { oran = r; oranlar.push(r); }, o);
    const v = 1000 / hz;
    const kipler: boolean[] = [];
    const kareler: number[] = [];
    for (let zaman = 0; zaman < sn;) {
      let ms = Math.max(v, Math.ceil(gpu(oran, zaman) / v - 1e-6) * v);
      if (t.kilit30()) ms = Math.max(ms, Math.ceil(KILIT30_MS / v - 1e-6) * v);
      t.sample(ms / 1000);
      zaman += ms / 1000;
      kareler.push(ms);
      if (kipler[kipler.length - 1] !== t.kilit30()) kipler.push(t.kilit30());
    }
    return { oran, kilit: t.kilit30(), oranlar, kipler, sonKareler: kareler.slice(-60) };
  }
  const gpuKare = (taban: number) => (r: number) => taban * (r / 1.5) ** 2;

  it("güçlü 60 Hz telefon: 60'ta kalır ve netlik tavana çıkar", () => {
    const s = sakin(gpuKare(5), 30);
    expect(s.kilit).toBe(false);
    expect(s.oran).toBe(2);
  });

  it("güçlü 120 Hz tablet: 60'ın üstünde kalır, 30'a kilitlenmez", () => {
    const s = sakin(gpuKare(3.5), 30, { min: 1, max60: 2, max30: 2, dpr: 2 }, 120);
    expect(s.kilit).toBe(false);
    expect(s.oran).toBe(2);
  });

  it("Honor 9X benzeri (1.5'te 22 ms): DÜZENLİ 30'a kilitlenir, netliği 30'un taşıdığı yere çıkarır", () => {
    const s = sakin(gpuKare(22), 60);
    expect(s.kilit).toBe(true);
    expect(s.oran, "1.75'te 29.9 ms sığar, 2.0'da 39 ms sığmaz").toBe(1.75);
    // Kilitliyken kareler 33.3 ms'ye oturmuş: 16/33/49 oynaması yok.
    const duzensiz = s.sonKareler.filter((ms) => Math.abs(ms - 1000 / 30) > 0.5).length;
    expect(duzensiz, "kilitliyken kare 33.3 ms dışına çıktı").toBe(0);
    // Tavan öğrenildi: 2.0 en çok bir kez denendi (90 sn hatırlanır).
    expect(s.oranlar.filter((r) => r === 2).length).toBeLessThanOrEqual(1);
  });

  it("tutmayan netlik denemesi seyrekleşir: 10 dakikada en çok 4 kez (her biri ~1.6 sn takılma)", () => {
    const s = sakin(gpuKare(22), 600);
    expect(s.oranlar.filter((r) => r === 2).length).toBeLessThanOrEqual(4);
    expect(s.oran).toBe(1.75);
  });

  it("30 kilidindeyken tek uzun kare netliği DÜŞÜRMEZ (karar yavaş kare oranıyla)", () => {
    let oran = 0, zaman = 0;
    const iz: Array<[number, number]> = [];
    const t = createSakinTempo((r) => { oran = r; iz.push([zaman, r]); }, { min: 1, max60: 2, max30: 2.625, dpr: 2.625 });
    let atildi = false;
    while (zaman < 50) {
      let ms = Math.max(1000 / 60, Math.ceil((22 * (oran / 1.5) ** 2) / (1000 / 60) - 1e-6) * (1000 / 60));
      if (t.kilit30()) ms = Math.max(ms, 1000 / 30);
      if (!atildi && zaman > 30) { atildi = true; ms = 300; }
      t.sample(ms / 1000);
      zaman += ms / 1000;
    }
    expect(t.kilit30()).toBe(true);
    expect(iz.filter(([z]) => z > 30).map(([, r]) => r), "tek takılmada netlik düştü").toEqual([]);
  });

  it("yalnız DÜŞÜK netlikte 60 tutan telefon: bulanık 60 yerine net + düzenli 30 seçilir", () => {
    // 1.5'te 14 ms (60 tutar), 1.75'te 19 ms (60 düşer). Ekran 2.625× — %70 netlik 1.75 ister.
    const s = sakin(gpuKare(14), 60);
    expect(s.kilit).toBe(true);
    expect(s.oran).toBeGreaterThanOrEqual(2);
  });

  it("darboğazı işlemci olan telefon (her oranda 45 ms): netliği boşuna düşürmez", () => {
    const s = sakin(() => 45, 40);
    expect(s.kilit).toBe(true);
    expect(s.oran).toBe(1.5);
    expect(s.oranlar.filter((r) => r === 1.25).length, "işe yaramayan düşüş tekrar tekrar deneniyor").toBeLessThanOrEqual(1);
  });

  it("açılıştaki takılma (ilk 2.5 sn 50 ms) güçlü telefonu 30'a kilitlemez", () => {
    const s = sakin((r, t) => (t < 2.5 ? 50 : gpuKare(5)(r)), 30);
    expect(s.kilit).toBe(false);
  });

  it("tek uzun kare (eve girerken 300 ms + üç 60 ms) güçlü telefonu 30'a kilitlemez", () => {
    // Karar YAVAŞ KARE ORANIYLA: ortalamayla olsaydı bu pencere 28 ms'ye çıkıp "kötü" sayılırdı.
    let atildi = 0;
    const s = sakin((r, t) => {
      if (t > 12 && atildi < 4) return atildi++ === 0 ? 300 : 60;
      return gpuKare(5)(r);
    }, 30);
    expect(s.kipler, "tek takılma 30 kilidine soktu").toEqual([false]);
  });

  it("art arda iki AYRI uzun kare (iki pencerede birer tane) de kilitlemez — karar yavaş kare ORANIYLA", () => {
    // Ortalamayla karar verilseydi iki pencere de ~23 ms çıkar, güçlü telefon 30'a kilitlenirdi.
    const atis = [12, 12.5];   // pencere sınırları ~12.3 ve ~13.3: iki uzun kare ART ARDA iki pencerede
    const s = sakin((r, t) => {
      if (atis.length && t > atis[0]) { atis.shift(); return 300; }
      return gpuKare(5)(r);
    }, 30, { min: 1, max60: 1.5, max30: 2, dpr: 2 });
    expect(s.kipler, "iki ayrı takılma 30 kilidine soktu").toEqual([false]);
  });

  it("16/33 ms arasında gidip gelen telefon (~45 kare/sn) düzenli 30'a kilitlenir (Google: Frame Pacing)", () => {
    let k = 0;
    const s = sakin(() => (++k % 2 === 0 ? 20 : 10), 20, { min: 1, max60: 1.5, max30: 2, dpr: 2 });
    expect(s.kilit, "takılan 45 kare/sn'de kaldı").toBe(true);
  });

  it("yarım saniyelik ağır an tek pencereyi bozar ama kilitlemez — art arda iki kötü pencere gerekir", () => {
    // Netlik makul tabanda (1.5 = %75): "önce netliği indir" yolu yok, karar doğrudan kipe düşer.
    const o = { min: 1, max60: 1.5, max30: 2, dpr: 2 };
    const s = sakin((r, t) => (t > 12.3 && t < 12.75 ? 40 : gpuKare(5)(r)), 30, o);
    expect(s.kipler, "tek kötü pencere 30 kilidine soktu").toEqual([false]);
    const surekli = sakin((r, t) => (t > 12 ? 40 : gpuKare(5)(r)), 30, o);
    expect(surekli.kilit, "sürekli ağırlıkta 30'a geçmeli").toBe(true);
  });

  it("yanlış kilitten kurtulur: sahne hafifleyince 60'ı yeniden dener ve kalır", () => {
    const s = sakin((r, t) => (t < 20 ? 30 : gpuKare(5)(r)), 200);
    expect(s.kipler[1], "önce 30'a kilitlenmeliydi").toBe(true);
    expect(s.kilit, "60'ı yeniden denemedi").toBe(false);
  });

  it("60'ı tutamayan telefonda yeniden deneme seyrekleşir (90 → 180 → 360 sn)", () => {
    const s = sakin(gpuKare(22), 600);
    const yoklama = s.kipler.filter((k) => k === false).length - 1;   // ilk 60 hariç
    expect(yoklama).toBeGreaterThanOrEqual(1);
    expect(yoklama).toBeLessThanOrEqual(3);
    expect(s.kilit).toBe(true);
  });

  it("keskin (netlik sabit): yalnız 60/30 seçilir, oran hiç oynamaz", () => {
    const s = sakin(gpuKare(22), 60, { min: 2.625, max60: 2.625, max30: 2.625, dpr: 2.625 });
    expect(new Set(s.oranlar)).toEqual(new Set([2.625]));
    expect(s.kilit).toBe(true);
  });
});

describe("aksiyon türü (Yarış, Koşu, Parti, kavram oyunları)", () => {
  function aksiyon(kareMs: (oran: number) => number, sn: number) {
    let oran = 0;
    const oranlar: number[] = [];
    const s = createResSampler((r) => { oran = r; oranlar.push(r); }, 1, 2, 1.5, AKSIYON_TEMPOSU);
    for (let t = 0; t < sn;) { const ms = kareMs(oran); s.sample(ms / 1000); t += ms / 1000; }
    return { oran, oranlar, tabanda: s.tabanda() };
  }
  const vsync = (ms: number) => Math.max(1000 / 60, Math.ceil(ms / (1000 / 60) - 1e-6) * (1000 / 60));

  it("hedef 60, sınır 45: 45 kare/sn altında netliği düşürür", () => {
    expect(AKSIYON_TEMPOSU.yavasMs).toBeLessThanOrEqual(1000 / 45);
    const s = aksiyon((r) => 10 + 18 * (r / 1.5) ** 2, 20);   // 1.5'te 28 ms
    expect(s.oran).toBeLessThan(1.5);
  });

  it("tırmanma karelerin ~%12'sini düşürürse geri alır (aksiyonda akıcılık önce)", () => {
    // 1.75'e kadar her kare 16.7 ms; 2.0'da her 8 kareden biri tazelemeyi kaçırır (33.3 ms):
    // ortalama 18.75 ms — 1.1 payı geri alır, eski 1.2 payı (20 ms) bu takılmayı kabul ederdi.
    let k = 0;
    const s = aksiyon((r) => (r >= 2 && ++k % 8 === 0 ? 1000 / 30 : vsync(12 * (Math.min(r, 1.75) / 1.5) ** 2)), 30);
    expect(s.oran).toBe(1.75);
  });

  it("düşürmek işe yaramıyorsa `tabanda` der (Yarış'ın dioraması buna bakıp kapanır)", () => {
    const s = aksiyon(() => 40, 10);
    expect(s.oran).toBe(1.5);
    expect(s.tabanda).toBe(true);
  });
});

describe("türe göre kare hızı — oyunlar doğru profili kullanır", () => {
  const oku = (f: string) => readFileSync(join(process.cwd(), "src/pages/games", f), "utf8");
  it("aksiyon oyunlarının hepsi AKSIYON_TEMPOSU ile uyarlanır", () => {
    for (const f of ["PartyGame.tsx", "KartGame.tsx"]) {
      expect(oku(f), f).toMatch(/createAdaptiveResolution\([\s\S]{0,200}?AKSIYON_TEMPOSU,?\s*\)/);
    }
    expect(oku("SubwayGame.tsx")).toMatch(/<UyarlanirDpr[^>]*ayar=\{AKSIYON_TEMPOSU\}/);
  });
  it("Yarış'ın dioraması 'düşürmek yardım etmiyor' sinyaline bakar (ölçerek kipte 1×'e inilmeyebilir)", () => {
    expect(oku("KartGame.tsx")).toMatch(/adaptiveRes\.tabanda\(\) && dtRaw > 0\.034/);
  });
});
