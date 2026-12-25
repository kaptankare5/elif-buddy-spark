/**
 * 🔁 Endless Mum'dan taşınan çiftlik düzeltmelerinin bekçileri (25 Aralık 2026; asılları orada `ciftlik.test.ts`).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { tohumluRastgele } from "@/pages/games/_ciftlikHarita";
import * as M from "@/pages/games/_ciftlikMantik";
import * as HR from "@/pages/games/_ciftlikHarita";
import * as CB from "@/pages/games/_ciftlikCoban";
import * as DN from "@/pages/games/_ciftlikDeneme";
import * as MZ from "@/pages/games/_ciftlikMuze";
import * as KY from "@/pages/games/_ciftlikKoy";
import * as KN from "@/pages/games/_ciftlikKaynak";
import * as OL from "@/pages/games/_ciftlikOlay";
import * as AY from "@/pages/games/_ciftlikAyar";
import * as HS from "@/pages/games/_ciftlikHasatSoru";

const { GOREVLER, gorevKontrol, kayitCoz, yeniDurum } = M;
const yeniDurumHam = M.yeniDurum;

describe("🍃 saman", () => {
  it("🍃 çalıdan gelen saman ambara konur: 1'e 1, yer kadar; ambar yoksa sepette kalır; buğday görevini ilerletmez", () => {
    const d = yeniDurumHam();
    M.sepeteEkle(d, "saman", 5);
    expect(M.caliSamaniKoy(d), "ambar yok").toBe(0);
    expect(M.eldekiAdet(d, "saman")).toBe(5);
    d.yapilar["0"] = "ambar";
    d.sayac.samanKoy = 5;                       // buğday görevi bitmiş: ambarın tamamı açık
    expect(M.caliSamaniKoy(d)).toBe(5);
    expect(d.saman).toBe(5);
    expect(M.eldekiAdet(d, "saman"), "sepetten düştü").toBe(0);
    expect(d.sepet.saman, "sıfır kalan anahtar silinir").toBeUndefined();
    expect(d.sayac.samanKoy, "buğday görevi ilerlemez").toBe(5);
    // Yer kadar: ambar dolmak üzereyken fazlası sepette kalır, tavan aşılmaz.
    d.saman = M.SAMAN_AZAMI - 2;
    M.sepeteEkle(d, "saman", 6);
    expect(M.caliSamaniKoy(d)).toBe(2);
    expect(d.saman).toBe(M.SAMAN_AZAMI);
    expect(M.eldekiAdet(d, "saman")).toBe(4);
    expect(M.caliSamaniKoy(d), "dolu ambar").toBe(0);
    // Buğdayla birlikte: buğday 3'er, çalı samanı 1'er; ikisi aynı ambara girer.
    d.saman = 0; d.sepet = {};
    M.sepeteEkle(d, "bugday", 2); M.sepeteEkle(d, "saman", 1);
    expect(M.samanKoy(d)).toBe(2);
    expect(M.caliSamaniKoy(d)).toBe(1);
    expect(d.saman).toBe(2 * M.SAMAN_BUGDAY + 1);
    // Buğday görevi bitmeden: görevin buğdaylarına yer AYRILIR, çalı samanı ambarı dolduramaz.
    const g = yeniDurumHam();
    g.yapilar["0"] = "ambar";
    M.sepeteEkle(g, "saman", 100);
    M.caliSamaniKoy(g);
    expect(g.saman).toBe(M.SAMAN_AZAMI - 5 * M.SAMAN_BUGDAY);
    M.sepeteEkle(g, "bugday", 5);
    expect(M.samanKoy(g), "görevin 5 buğdayı yine sığar").toBe(5);
    expect(g.sayac.samanKoy).toBe(5);
    // Yel Değirmeni onarıldıysa hayvanlar saman yemez: çalı samanı alınmaz, sepette kalır.
    const y = yeniDurumHam();
    y.yapilar["0"] = "ambar"; y.onarim.push("degirmen");
    M.sepeteEkle(y, "saman", 4);
    expect(M.caliSamaniYeri(y)).toBe(0);
    expect(M.caliSamaniKoy(y)).toBe(0);
    expect(M.eldekiAdet(y, "saman")).toBe(4);
  });
});

describe("🔓 kilit kuralı: 8'den 6 (89. tur)", () => {
    const kim = M.gorevKimligi;
    const O = M.GOREV_OGRETICI, G = M.GOREV_GRUP;
    /** Öğreticiyi bitirmiş çocuk: ilk 8'li grup (O..O+7) açık. */
    const ogreticiBitmis = () => { const d = yeniDurum(); d.gorevBitti = GOREVLER.slice(0, O).map(kim); d.gorev = O; return d; };
    const indis = (sayac: string) => GOREVLER.findIndex((g) => kim(g) === sayac);
    it("gruplar: öğretici tek tek, sonrası 8'li; eşik 6, bekleten görev (şenlik, mevsim, mevsimlik ürün) eşiğe girmez", () => {
      const gs = M.gorevGruplari();
      expect(gs.slice(0, O).every((g) => g.son - g.bas === 1 && g.esik === 1)).toBe(true);
      expect(gs[O]).toMatchObject({ bas: O, son: O + G, esik: M.GOREV_ESIK });
      expect(gs[gs.length - 1].son).toBe(GOREVLER.length);
      for (const g of gs.slice(O)) {
        const serbest = GOREVLER.slice(g.bas, g.son).filter((x) => !M.gorevBekletirMi(x)).length;
        expect(g.esik).toBe(Math.min(M.GOREV_ESIK, serbest));
      }
      expect(M.gorevBekletirMi(GOREVLER[indis("senlik@1")])).toBe(true);
      expect(M.gorevBekletirMi(GOREVLER[indis("mevsim@1")])).toBe(true);
      expect(M.gorevBekletirMi(GOREVLER[indis("hasat:balkabagi@1")])).toBe(true);
      expect(M.gorevBekletirMi(GOREVLER[indis("hasat:karpuz@1")])).toBe(false);   // karpuz her mevsim ekilir
      expect(M.gorevBekletirMi(GOREVLER[indis("tavuk@1")])).toBe(false);
    });
    it("öğretici sırayla gider: sırası gelmeyen adım ödenmez, gelince ödenir", () => {
      const d = yeniDurum();
      d.sayac.ekim = 4;
      expect(gorevKontrol(d)).toEqual([]);
      d.sayac.capa = 4;
      expect(gorevKontrol(d).map(kim)).toEqual(["capa@4", "ekim@4"]);
      expect(M.acikGorevler(d)).toEqual([2]);
    });
    it("öğreticiden sonra 8 hedef birden açık: sırasız biter ve ödülünü verir; sonraki grubun görevi beklemede", () => {
      const d = ogreticiBitmis();
      expect(M.acikGorevler(d)).toEqual(Array.from({ length: G }, (_, n) => O + n));
      const tavuk = GOREVLER[indis("tavuk@1")], altin = d.altin;
      d.sayac.tavuk = 1; d.sayac.gunluk = 1;                       // gunluk@1 sonraki grupta
      expect(gorevKontrol(d).map(kim)).toEqual(["tavuk@1"]);
      expect(d.altin).toBe(altin + tavuk.odul);
      expect(M.aktifGorevIndisi(d)).toBe(O);                       // gösterilen görev değişmedi
      expect(M.simdikiGrup(d)).toMatchObject({ bas: O, biten: 1, esik: 6 });
    });
    it("6'sı bitince sonraki grup açılır (sayacı dolmuş görevi aynı anda öder); kalan 2 açık kalır, sonradan yine öder", () => {
      const d = ogreticiBitmis();
      d.sayac.gunluk = 1;
      d.gorevBitti.push(...GOREVLER.slice(O + 2, O + 7).map(kim));   // 5 tanesi bitti
      expect(M.simdikiGrup(d)!.bas).toBe(O);
      const g8 = GOREVLER[O + 7];
      d.sayac[g8.sayac] = g8.hedef;
      expect(gorevKontrol(d).map(kim)).toEqual([kim(g8), "gunluk@1"]);
      expect(M.simdikiGrup(d)!.bas).toBe(O + G);
      expect(M.gerideKalanGorevler(d)).toEqual([O, O + 1]);
      const g1 = GOREVLER[O], altin = d.altin;
      d.sayac[g1.sayac] = g1.hedef;
      expect(gorevKontrol(d).map(kim)).toEqual([kim(g1)]);
      expect(d.altin).toBe(altin + g1.odul);
    });
    it("gösterilen görev: seçim yoksa bitmemiş ilk görev; 📌 ile seçilince sıra oradan sürer, atlanan sona kalır", () => {
      const d = ogreticiBitmis();
      expect(M.aktifGorevIndisi(d)).toBe(O);
      const sec = GOREVLER[O + 3];
      expect(M.gorevTakipEt(d, kim(sec))).toBe(true);
      expect(M.aktifGorevIndisi(d)).toBe(O + 3);
      d.sayac[sec.sayac] = sec.hedef; gorevKontrol(d);
      expect(M.aktifGorevIndisi(d)).toBe(O + 4);                   // seçilen bitti: sıradaki, başa dönmez
      d.gorevBitti.push(kim(GOREVLER[O + 2]), ...GOREVLER.slice(O + 4, O + G).map(kim));   // 6'sı bitti: O ve O+1 geride
      expect(M.aktifGorevIndisi(d)).toBeGreaterThanOrEqual(O + G); // yeni grup açıldı, sıra ileriden sürer
      expect(M.gorevTakipEt(d, d.gorevTakip!)).toBe(false);        // seçimi kaldır
      expect(d.gorevTakip).toBeUndefined();
      expect(M.aktifGorevIndisi(d)).toBe(O);                       // seçim yok: bitmemiş ilk görev
      expect(M.gorevTakipEt(d, kim(GOREVLER[GOREVLER.length - 1]))).toBe(false);   // kilitli görev seçilemez
      const k = kayitCoz(JSON.stringify({ ...d, gorevTakip: kim(GOREVLER[O + 1]) }));
      expect(k.gorevTakip).toBe(kim(GOREVLER[O + 1]));             // seçim kayıtta kalır
    });
    it("bekleten görev (şenlik, mevsim) yapılacak başka iş varken gösterilmez ve grubu kilitlemez", () => {
      const d = yeniDurum();
      const i = indis("senlik@1");
      d.gorevBitti = GOREVLER.slice(0, i).map(kim);
      const ai = M.aktifGorevIndisi(d);
      expect(ai).toBeGreaterThan(i);
      expect(M.gorevBekletirMi(GOREVLER[ai])).toBe(false);
      d.sayac.senlik = 1;                                          // şenlik günü geldi: ödülü yine verilir
      expect(gorevKontrol(d).map(kim)).toContain("senlik@1");
    });
    it("eski kayıt (baştan n görev bitmiş) aynı görevde durur; hepsi bitince usta", () => {
      for (const n of [0, 5, O, O + 3, 31, 60, GOREVLER.length - 1]) {
        const d = yeniDurum();
        d.gorevBitti = GOREVLER.slice(0, n).map(kim);
        const ilk = GOREVLER.findIndex((g, i) => i >= n && !M.gorevBekletirMi(g));
        expect(M.aktifGorevIndisi(d), `n=${n}`).toBe(ilk >= 0 ? ilk : n);
      }
      const d = yeniDurum(); d.gorevBitti = GOREVLER.map(kim);
      expect(M.aktifGorevIndisi(d)).toBe(-1);
      expect(M.simdikiGrup(d)!.son).toBe(GOREVLER.length);
    });
    it("oyun: görev penceresi şimdiki grubu ve 📌 düğmesini, üstteki kutu grup sayacını kullanır (kaynak kuralı)", () => {
      const k = readFileSync(join(process.cwd(), "src/pages/games/CiftlikGame.tsx"), "utf8");
      expect(k).toMatch(/data-gorev-grubu=\{grup\.no\}/);
      expect(k).toMatch(/onClick=\{\(\) => p\.onGorevTakip\(k\)\}/);
      expect(k).toMatch(/onGorevTakip=\{\(kimlik\) => \{ gorevTakipEt\(d, kimlik\); kaydet\(\); tazele\(\); \}\}/);
      expect(k).toMatch(/data-gorev-grup /);
      expect(k).toMatch(/acikGrupSayisi\(d\) > onceGrup\) bildir\("🔓"/);
    });
  });

describe("⛰️ yayla: sabah ödülü Değirmen'den sonra boşa gitmez (yerlerin amacı, ana plan §9.3)", () => {
  const surulu = (koyun: number) => {
    const d = yeniDurumHam();
    d.hayvanlar = Array.from({ length: koyun }, (_, i) => ({ id: 100 + i, tur: "koyun" as const, urunHazir: false, tok: false }));
    return d;
  };
  it("dün yaylaya çıkan ve zaten tok olan koyun başına bir yün; tok olmayan eskisi gibi tok olur", () => {
    const d = surulu(3);
    d.gun = 12; d.coban.yaylaGun = 11;
    d.hayvanlar[0].tok = true; d.hayvanlar[1].tok = true;
    const yun = d.sepet.yun ?? 0;
    expect(CB.yaylaSabahYunu(d, 11)).toBe(2);
    expect(d.sepet.yun ?? 0).toBe(yun + 2);
    expect(CB.cobanSabah(d, 11), "tok olmayan üçüncü koyun yayla sayesinde tok olur").toBe(1);
    expect(d.hayvanlar.every((h) => h.tok)).toBe(true);
    // Dün yaylaya çıkılmadıysa yün yok.
    const e = surulu(3);
    e.gun = 12; e.coban.yaylaGun = 9; for (const h of e.hayvanlar) h.tok = true;
    expect(CB.yaylaSabahYunu(e, 11)).toBe(0);
    // Sürü sınırı: en çok `SURU_AZAMI` koyun yolculuğa çıkar.
    const b = surulu(CB.SURU_AZAMI + 3);
    b.gun = 5; b.coban.yaylaGun = 4; for (const h of b.hayvanlar) h.tok = true;
    expect(CB.yaylaSabahYunu(b, 4)).toBe(CB.SURU_AZAMI);
  });
  it("gün sonu: Değirmen onarılmışsa yayla ertesi sabah koyun başına bir yün getirir, özet yazar; yayla yoksa yazmaz", () => {
    const d = surulu(2);
    d.onarim = ["cesme", "kopru", "fener", "orman", "degirmen"];
    d.gun = 20; d.coban.yaylaGun = 20;
    const koyunSayisi = d.hayvanlar.filter((h) => h.tur === "koyun").length;
    const yun = d.sepet.yun ?? 0;
    const o = M.gunuBitir(d, tohumluRastgele(5));
    const kalan = d.hayvanlar.filter((h) => h.tur === "koyun").length;
    if (kalan > 0) { expect(o.yaylaYun).toBe(Math.min(kalan, CB.SURU_AZAMI)); expect(d.sepet.yun ?? 0).toBe(yun + o.yaylaYun!); }
    expect(kalan).toBeLessThanOrEqual(koyunSayisi);
    // Ertesi gün yaylaya çıkılmadı: yün yok.
    expect(M.gunuBitir(d, tohumluRastgele(6)).yaylaYun).toBeUndefined();
    const oyun = readFileSync(join(process.cwd(), "src/pages/games/CiftlikGame.tsx"), "utf8");
    expect(oyun).toContain("{!!o.yaylaYun && <p data-sabah-yayla");
  });
});

describe("🔧 canlı kontrol düzeltmeleri (95. tur, 19 Aralık 2026)", () => {
  const oyun = readFileSync(join(process.cwd(), "src/pages/games/CiftlikGame.tsx"), "utf8");
  const sahne = readFileSync(join(process.cwd(), "src/pages/games/_ciftlikSahne.ts"), "utf8");
  const EGIM = AY.CIFTLIK_KAMERA.EGIM, YV = (AY.CIFTLIK_KAMERA.FOV * Math.PI) / 360;

  it("ara sahne gerçek süreyle ilerler: yavaş çizen ekranda (saniyede 2 kare) dost yine sınırın içinde konuşur", () => {
    expect(OL.olayKareSuresi(0.016, 0.016)).toBe(0.016);
    expect(OL.olayKareSuresi(0.1, 0.5), "yavaş kare: gerçek süre").toBe(0.5);
    expect(OL.olayKareSuresi(0.1, OL.OLAY_KARE_AZAMI)).toBe(OL.OLAY_KARE_AZAMI);
    expect(OL.olayKareSuresi(0.1, 30), "sekme arkadaydı: sahne atlamaz").toBe(0.1);
    expect(OL.olayKareSuresi(0.1)).toBe(0.1);
    // Evin önündeki çocuğa uzaktaki dost yürür (senaryodaki gibi); oyunun karesi en çok 0,1 sn sayılır.
    const h = HR.haritaKur(), dyn: HR.DinamikEngel = { evler: new Set<HR.PitirId>(["pofu"]), kopru: false };
    const iz = OL.ciftlikIzgarasi((x, z) => HR.yurunurMu(h, dyn, x, z));
    const cocuk = { x: HR.NOKTALAR.baslangic.x, z: HR.NOKTALAR.baslangic.z };
    const olay = OL.dostOlayi("pofu", 7, { pitir: { x: 8.5, z: 29.5 }, cocuk, izgara: iz });
    const sure = (kareSn: number, gercek: boolean) => {
      const o = OL.olayBaslat(olay); let t = 0;
      while (!o.replik && !o.bitti && t < 200) { OL.olayIlerle(o, gercek ? OL.olayKareSuresi(Math.min(0.1, kareSn), kareSn) : Math.min(0.1, kareSn)); t += kareSn; }
      return t;
    };
    expect(sure(1 / 60, true)).toBeLessThanOrEqual(OL.OLAY_DOKUNUSSUZ_AZAMI + 0.1);
    expect(sure(0.5, false), "eski davranış: saniyede 2 karede sahne 5 kat ağır").toBeGreaterThan(20);
    expect(sure(0.5, true), "saniyede 2 kare").toBeLessThanOrEqual(OL.OLAY_DOKUNUSSUZ_AZAMI + 0.5);
    expect(sure(0.25, true), "saniyede 4 kare").toBeLessThanOrEqual(OL.OLAY_DOKUNUSSUZ_AZAMI + 0.25);
    expect(oyun).toContain("gs.kare(dt, dtHam);");
    expect(oyun).toContain("olayIlerle(o, olayKareSuresi(dt, ham));");
  });

  it("soru bandı yatay ekranda altta: resimli kartların üstüne binmez", () => {
    expect(oyun).toMatch(/data-soru-bandi="" className="[^"]*top-\[12\.5rem\][^"]*\[@media\(orientation:landscape\)_and_\(min-height:461px\)\]:bottom-\[7\.5rem\][^"]*\[@media\(orientation:landscape\)_and_\(max-height:460px\)\]:bottom-\[3\.75rem\][^"]*landscape:top-auto/);
  });


  it("odaya sabit kamera: yatay ekranda müzenin güney kapısı ve giren çocuk ekranın içinde", () => {
    for (const g of [2, 4.6, 7, 12]) expect(AY.guneyUzanimi(AY.guneyeYetenUzaklik(g, EGIM, YV), EGIM, YV)).toBeCloseTo(g, 6);
    // Müze: hedef odanın ortasının 0,6 kuzeyi; çocuk güney kapısından girer (z ≈ der − 0,5).
    const cocukGuney = MZ.MUZE.der - 0.5 - (MZ.MUZE.der / 2 - 0.6);
    expect(AY.guneyUzanimi(13, EGIM, YV), "eski yatay uzaklıkta (13) çocuk ekranın altındaydı").toBeLessThan(cocukGuney);
    const uzak = AY.guneyeYetenUzaklik(MZ.MUZE.der / 2 + 0.6 + AY.ODA_GUNEY_PAYI, EGIM, YV);
    expect(AY.guneyUzanimi(uzak, EGIM, YV)).toBeGreaterThan(cocukGuney + 0.8);
    expect(uzak, "müze yine yakın: sınırın (32) çok altında").toBeLessThan(22);
    // Yatay 16:9 ekranda salonun eni de sığar.
    expect(uzak * Math.tan(YV) * (16 / 9)).toBeGreaterThan(MZ.MUZE.gen / 2);
    // Ev içi (7 blok derin) eski uzaklıkta zaten sığıyordu: değişmez.
    expect(AY.guneyeYetenUzaklik(7 / 2 - 0.6 + AY.ODA_GUNEY_PAYI, EGIM, YV)).toBeLessThan(13);
    expect(sahne).toContain("Math.max(oda ? 13 : 17, uzakGuney, (pilot ? 7 : oda ? odaGen : 11)");
    expect(sahne).toMatch(/const sabitGuney = this\.icerde \? EV_ICI\.der \/ 2 - 0\.6 : icOda \? icOda\.der \/ 2 - 0\.5 : this\.muzede \? MUZE\.der \/ 2 \+ 0\.6/);
  });

  it("sokak feneri tezgâhçının önünde durmaz; çıkışın önü boş; sayı aynı", () => {
    const F = KY.koySokakFenerleri();
    expect(F.length).toBe(12);
    expect(F.map((f) => f.x).sort((a, b) => a - b), "üç direk (Demirci, Aşçı, Manav) batıya kaydı").toEqual([5, 5, 12, 12, 30, 32, 41, 41, 50, 50, 59, 59]);
    expect(new Set(F.map((f) => `${f.x},${f.z}`)).size).toBe(F.length);
    for (const f of F) {
      expect(f.x >= KY.KOY_CIKIS.x0 - 1 && f.x <= KY.KOY_CIKIS.x1 + 1, `çıkışın önünde (${f.x})`).toBe(false);
      expect(KY.KOY_YOL_SATIRLARI.some(([z]) => z === f.z)).toBe(true);
      for (const id of KY.KOY_TEZGAH_SIRASI) {
        const t = KY.tezgahciYeri(id), dz = f.z - 0.15 - t.z;
        expect(Math.abs(f.x + 0.5 - t.x) < KY.KOY_FENER_ACIKLIK && dz > 0 && dz < 2.5, `fener (${f.x}, ${f.z}) ${id} tezgâhçısının önünde`).toBe(false);
      }
    }
    expect(sahne).toContain("for (const { x: fx, z: r0 } of koySokakFenerleri()) {");
  });

  it("müze kapısının önünde ağaç yok (kamera güneyden bakar: taç girişi örterdi); ağaç sayısı ve sırası aynı", () => {
    expect(KN.KOY_AGACLARI.length).toBe(26);
    expect(KN.KOY_AGACLARI[4]).toEqual({ x: 39, z: 15 });
    const kapi = KY.KOY_MUZE_ONU.x, cephe = KY.KOY_MUZE.z1 + 1;
    for (const a of KN.KOY_AGACLARI) {
      const onunde = Math.abs(a.x + 0.5 - kapi) < 2.6 && a.z + 0.5 > cephe && a.z + 0.5 < cephe + 3.4;
      expect(onunde, `ağaç (${a.x}, ${a.z}) müze kapısının önünde`).toBe(false);
    }
  });
});

describe("💬 konuşma bandı odaya sabit kamerada çocuğu örtmez (96. tur, ikinci canlı kontrol)", () => {
  const sahne = readFileSync(join(process.cwd(), "src/pages/games/_ciftlikSahne.ts"), "utf8");
  const oyun = readFileSync(join(process.cwd(), "src/pages/games/CiftlikGame.tsx"), "utf8");
  const EGIM = AY.CIFTLIK_KAMERA.EGIM, YV = (AY.CIFTLIK_KAMERA.FOV * Math.PI) / 360;
  it("yatay ekranda müze girişi: bant yokken hedef aynı; bant açıkken kapıdaki çocuğun ayağı bandın üstünde", () => {
    const uzak = AY.guneyeYetenUzaklik(MZ.MUZE.der / 2 + 0.6 + AY.ODA_GUNEY_PAYI, EGIM, YV);
    const hz0 = MZ.MUZE.der / 2 - 0.6, cocuk = MZ.MUZE.der - 0.5;
    // Bandın üst kenarındaki yer çizgisi (z): çocuğun ayağı bundan kuzeyde (küçük z) olmalı.
    const bantCizgisi = (hz: number, perde: number) => hz - AY.yerOfsetiHesapla(uzak, 1 - perde, EGIM, YV);
    expect(AY.bantliHedefZ(hz0, cocuk, 0, uzak, EGIM, YV)).toBe(hz0);
    for (const perde of [0.15, 0.2, 0.25, 0.3]) {
      expect(cocuk, `eski: ayak bandın altındaydı (perde ${perde})`).toBeGreaterThan(bantCizgisi(hz0, perde));
      const hz = AY.bantliHedefZ(hz0, cocuk, perde, uzak, EGIM, YV);
      expect(hz).toBeGreaterThan(hz0);
      expect(cocuk, `perde ${perde}: ayak bandın üstünde`).toBeLessThan(bantCizgisi(hz, perde) - 0.3);
    }
    // Çocuk odanın ortasındaysa kamera kaymaz.
    expect(AY.bantliHedefZ(hz0, hz0, 0.2, uzak, EGIM, YV)).toBe(hz0);
    // Sahnenin eski `yerOfset`i ile aynı sayı.
    expect(AY.yerOfsetiHesapla(20, 0.68, EGIM, YV)).toBeCloseTo(((egim: number, yv: number, uzak: number, oran: number) => { const yuk = Math.sin(egim) * uzak + 0.8, yat = Math.cos(egim) * uzak; return yuk / Math.tan(Math.max(0.2, egim - Math.atan((1 - 2 * oran) * Math.tan(yv)))) - yat; })(EGIM, YV, 20, 0.68), 9);
  });
  it("oyun bandın payını ölçer, sahne yalnız odaya sabit kamerada kullanır (kaynak kuralı)", () => {
    expect(oyun).toContain("<div ref={olayBantAltRef} className=\"absolute inset-x-0 bottom-0");
    expect(oyun).toMatch(/s\.altPerde = a\.height > 0 \? Math\.min\(0\.6, Math\.max\(0, \(a\.bottom - b\.top\) \/ a\.height\)\) : 0;/);
    expect(sahne).toContain("if (sabitGuney !== null) hz = bantliHedefZ(hz, this.oyuncuZ, this.altPerde, uzak, CIFTLIK_KAMERA.EGIM, (this.camera.fov * Math.PI) / 360);");
  });
});

describe("👆 kartlı soruda uzaktaki karta dokunuş (96. tur, üçüncü canlı kontrol)", () => {
  const oyun = readFileSync(join(process.cwd(), "src/pages/games/CiftlikGame.tsx"), "utf8");
  it("önündeki kart: dokunuş olağan işi yapar; uzaktaki kart: hiçbir şey toplamaz", () => {
    const on = { x: 10.5, z: 10.5 };
    expect(HS.onundekiKartMi({ x: 10.5, z: 10.5 }, on)).toBe(true);
    expect(HS.onundekiKartMi({ x: 11.2, z: 10.6 }, on)).toBe(true);
    expect(HS.onundekiKartMi({ x: 12.5, z: 10.5 }, on), "iki kare ötedeki kart").toBe(false);
    expect(HS.onundekiKartMi({ x: 10.5, z: 13.5 }, on)).toBe(false);
    expect(HS.ONUNDEKI_KART_PAYI).toBeLessThan(1);
  });
  it("düğmenin seçtiği kart dokununca da toplanır; seçili başka kartsa dokunulan onu toplamaz", () => {
    // Çocuk tarlada (17,3 · 16,5), batıya bakıyor; doğru kart (16,17) düğmenin erişiminde ama "önündeki" noktaya 0,9'dan uzak.
    const kartlar = [{ x: 14, z: 18 }, { x: 16, z: 17 }], px = 17.34, pz = 16.5, yon = -Math.PI / 2;
    const on = { x: px + Math.sin(yon) * 0.75, z: pz + Math.cos(yon) * 0.75 };
    const secili = HS.oncelikliKart(kartlar, px, pz, yon);
    expect(secili).toBe(1);
    const dokun = (n: number) => HS.kartaDokunusToplar(n, secili, HS.onundekiKartMi({ x: kartlar[n].x + 0.5, z: kartlar[n].z + 0.5 }, on));
    expect(dokun(1), "seçili karta dokunuş toplar").toBe(true);
    expect(dokun(0), "seçili olmayan karta dokunuş toplamaz").toBe(false);
    expect(HS.kartaDokunusToplar(0, 1, true), "önündeki kart bile seçili değilse seçileni toplatmaz").toBe(false);
    expect(HS.kartaDokunusToplar(0, -1, true)).toBe(true);
    expect(HS.kartaDokunusToplar(0, -1, false)).toBe(false);
  });
  // Dokunuş yolunun kendisi (uzak kart parlar, seçili kart toplanır) oyun kurularak sınanır: `ciftlikKartDokunus.test.tsx`.
});

describe("🧪 deneme girişleri", () => {
  it("son güncellemenin her maddesi var olan bir senaryoya bağlı", () => {
    for (const m of DN.GUNCELLEMELER[0].maddeler) expect(DN.denemeSenaryosu(m.deneme), m.ad).toBeTruthy();
  });
});
