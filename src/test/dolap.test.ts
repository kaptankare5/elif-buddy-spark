// Dolap: parçalar öğrendikçe açılır, herkes giyer (Elif Ba'da kıyafet bedava). Davranış sınanır (işlev çağrılır,
// sonuca bakılır). 🧕 Hassasiyet bekçileri: Elif hep başörtülü, etekli ya da tunikli (uzun / şalvarlı), saçı ve şapkası yok; yasak parça yok.
import { describe, it, expect, beforeEach } from "vitest";
import {
  DOLAP, DOLAP_TURLERI, ACILMA_ESIKLERI, acikParcalar, dolapEksikleri, dolapKaydiCoz, dolapGiy, dolapKaydiOku,
  gorunusTanimi, gecerliSecim, karakterParcalari, kayitSecimi, oyuncuGorunusu, parcaEsigi, secimiTemizle, sonEsik,
  varsayilanSecim, yeniParcaKarari, type DolapSecim, type DolapTur, type Karakter,
} from "@/lib/dolap";
import { toplamKartSayisi } from "@/lib/ogrenilenKart";
import { PARTI_BOTLAR, partiBotlariAyir, partiOyuncuTanimi, yakinBolgeler } from "@/pages/games/_partiKadro";

// Dolaba hiç girmemiş çocuğun görünüşü, elle sabitlenmiş: Mim dolaptan önceki gibi (98c5482); Elif uzun tunikle açılır
// (kullanıcı kararı, 23 Aralık 2026). `YESIL_ELIF` = Elif'in o güne kadarki varsayılanı.
const YESIL_ELIF = {
  ten: 0xfcd9b8, ust: 0xfdf6e8, alt: 0x1f7a58, ayakkabi: 0x5a3a24,
  basortu: 0xef7aa1, etek: true, yuz: { yanak: 0xffa3b5 },
};
const ACILIS: Record<Karakter, unknown> = {
  kiz: {
    ten: 0xfcd9b8, ust: 0xb39ae0, alt: 0x9a84c1, ayakkabi: 0x5a3a24,
    basortu: 0xef7aa1, tunik: true, uzunTunik: true, yuz: { yanak: 0xffa3b5 },
  },
  mim: {
    ten: 0xfcd9b8, ust: 0xfdf6e8, alt: 0x3f5b70, ayakkabi: 0x5a3a24, yelek: 0x1f7a58,
    sac: { renk: 0x5a4632, bicim: "kisa" },
    baslik: { tur: "takke", renk: 0x1f7a58, serit: 0xe8b73c },
  },
};

const HERKES: Karakter[] = ["kiz", "mim"];
const SON = ACILMA_ESIKLERI[ACILMA_ESIKLERI.length - 1];
const BUTUN_TURLER: DolapTur[] = ["kiyafet", "basortu", "sac", "sacRengi", "baslik", "sirt"];

/** Bir karakterin dolabından kurulabilecek BÜTÜN seçimler (tür tür çarpım). */
function butunSecimler(k: Karakter): DolapSecim[] {
  let secimler: DolapSecim[] = [{}];
  for (const tur of DOLAP_TURLERI[k]) {
    const ids = karakterParcalari(k).filter((p) => p.tur === tur).map((p) => p.id);
    secimler = secimler.flatMap((s) => ids.map((id) => ({ ...s, [tur]: id })));
  }
  return secimler;
}

describe("dolap", () => {
  beforeEach(() => localStorage.clear());

  it("hiç harf öğrenmemiş çocuğun dolabı az ama boş değil; her sekmede en az bir parça açık", () => {
    for (const k of HERKES) {
      const acik = acikParcalar(0, k);
      expect(acik.length).toBeLessThan(karakterParcalari(k).length / 2);
      for (const tur of DOLAP_TURLERI[k]) {
        expect(karakterParcalari(k).some((p) => p.tur === tur && acik.includes(p.id)), `${k}/${tur}`).toBe(true);
      }
    }
  });

  it("öğrendikçe parça yalnız artar, hiçbiri geri kilitlenmez; sonunda hepsi açılır", () => {
    for (const k of HERKES) {
      let once = new Set(acikParcalar(0, k));
      for (let n = 1; n <= SON; n++) {
        const simdi = new Set(acikParcalar(n, k));
        for (const id of once) expect(simdi.has(id), `${k} ${n} ${id}`).toBe(true);
        expect(simdi.size - once.size).toBeLessThanOrEqual(1); // yavaş yavaş: adım başına en çok bir parça
        once = simdi;
      }
      expect(once.size).toBe(karakterParcalari(k).length);
    }
    expect(dolapEksikleri()).toEqual({ acilmayan: [], bilinmeyen: [], ikinci: [] });
  });

  it("son parça içeriğin makul bir bölümünde açılır (en çok yarısı): hiçbir parça ulaşılmaz kalmaz", () => {
    const toplam = toplamKartSayisi();
    expect(toplam).toBeGreaterThan(0);
    for (const k of HERKES) {
      expect(Number.isFinite(sonEsik(k)), k).toBe(true);
      expect(sonEsik(k), k).toBeLessThanOrEqual(toplam / 2);
    }
  });

  it("dolaba hiç girmemiş çocuk açılış görünüşüyle koşar (Mim bugünkü gibi, Elif uzun tunikle)", () => {
    for (const k of HERKES) {
      expect(gorunusTanimi({}, k)).toEqual(ACILIS[k]);
      expect(gorunusTanimi(varsayilanSecim(k), k)).toEqual(ACILIS[k]);
      expect(partiOyuncuTanimi(k)).toEqual(ACILIS[k]);
      expect(oyuncuGorunusu(k)).toEqual(ACILIS[k]);
    }
  });

  it("giyilen açık parça oyundaki görünüşe geçer; kıyafet herkese bedava (Pro yok)", () => {
    // Açık parça (baştan açık lacivert elbise) — öğrenme olmadan da giyilir.
    dolapGiy({ kiyafet: "elif-lacivert" }, "kiz");
    expect(oyuncuGorunusu("kiz").alt).toBe(DOLAP.find((p) => p.id === "elif-lacivert")!.kiyafet!.alt);
    // Kilitli parça yazılamaz, görünmez.
    dolapGiy({ kiyafet: "elif-gri" }, "kiz");
    expect(oyuncuGorunusu("kiz")).toEqual(ACILIS.kiz);
  });

  it("Elif'in ve Mim'in kaydı ayrı: karakter değişip dönünce Elif'in elbisesi kalır", () => {
    dolapGiy({ kiyafet: "elif-lacivert" }, "kiz");
    dolapGiy({ kiyafet: "mim-gok" }, "mim");
    expect(dolapKaydiOku().secim).toEqual({ kiz: { kiyafet: "elif-lacivert" }, mim: { kiyafet: "mim-gok" } });
    expect(oyuncuGorunusu("kiz").ust).toBe(0x2c3e7a);
    // Mim'in parçası Elif'e (ve tersi) giydirilemez.
    expect(gecerliSecim({ kiyafet: "mim-gok", sac: "sac-kisa" }, SON, "kiz")).toEqual({});
    expect(gecerliSecim({ basortu: "ortu-gul", kiyafet: "elif-yesil" }, SON, "mim")).toEqual({});
  });

  it("bozuk kayıt ve yanlış türdeki parça varsayılana düşer", () => {
    const bos = { secim: { kiz: {}, mim: {} }, enCok: 0, gorulen: { kiz: 0, mim: 0 } };
    for (const ham of [null, "", "{", "[]", "5", '{"secim":7,"enCok":-3,"gorulen":"x"}', '{"secim":{"kiz":3}}']) {
      expect(dolapKaydiCoz(ham)).toEqual(bos);
    }
    expect(secimiTemizle({ sac: "elif-mor", kiyafet: "yok-boyle-bir-sey", baslik: "kasket" })).toEqual({ baslik: "kasket" });
    expect(gorunusTanimi({ sac: "elif-mor" }, "mim")).toEqual(ACILIS.mim);
  });

  it("yeni parça işareti: dolap açılınca söner, yeni parça açılınca yeniden yanar", () => {
    for (const k of HERKES) {
      const gorulen = acikParcalar(0, k).length;
      expect(yeniParcaKarari({ secim: { kiz: {}, mim: {} }, enCok: 0, gorulen: { kiz: 0, mim: 0 } }, 0, k)).toBe(true);
      expect(yeniParcaKarari({ secim: { kiz: {}, mim: {} }, enCok: 0, gorulen: { kiz: gorulen, mim: gorulen } }, 0, k)).toBe(false);
      expect(yeniParcaKarari({ secim: { kiz: {}, mim: {} }, enCok: 0, gorulen: { kiz: gorulen, mim: gorulen } }, ACILMA_ESIKLERI[0], k)).toBe(true);
    }
  });

  it("kilitli parça ne yazılmış olursa olsun görünmez, açılınca görünür; kayda yalnız farklı ve açık parça yazılır", () => {
    const p = DOLAP.find((x) => x.id === "sac-kabarik")!;
    const esik = parcaEsigi(p, "mim");
    expect(esik).toBeGreaterThan(0);
    expect(gecerliSecim({ sac: p.id }, esik - 1, "mim").sac).toBeUndefined();
    expect(gecerliSecim({ sac: p.id }, esik, "mim").sac).toBe(p.id);
    expect(kayitSecimi(varsayilanSecim("mim"), SON, "mim")).toEqual({});
    expect(kayitSecimi({ ...varsayilanSecim("mim"), baslik: "kasket" }, SON, "mim")).toEqual({ baslik: "kasket" });
    expect(kayitSecimi({ baslik: "kasket" }, 0, "mim")).toEqual({});
  });

  it("kıyafetlerin hepsi kapalı: üst ve alt giysi rengi, ten rengi değil", () => {
    const tenler = HERKES.map((k) => gorunusTanimi({}, k).ten);
    for (const p of DOLAP.filter((x) => x.tur === "kiyafet")) {
      expect(tenler, p.id).not.toContain(p.kiyafet!.ust);
      expect(tenler, p.id).not.toContain(p.kiyafet!.alt);
    }
  });
});

describe("🧕 Elif'in üç hâli (23 Aralık 2026)", () => {
  const UC_HAL = ["elif-uzun-tunik", "elif-tunik-lila", "elif-etek-lila"];

  it("dolabın ilk üç kıyafeti, hepsi baştan açık, adları ve biçimleri ayrı; açılış uzun tunik", () => {
    const parcalar = karakterParcalari("kiz").filter((p) => p.tur === "kiyafet").slice(0, 3);
    expect(parcalar.map((p) => p.id)).toEqual(UC_HAL);
    expect(varsayilanSecim("kiz").kiyafet).toBe(UC_HAL[0]);
    expect(new Set(parcalar.map((p) => p.ad.tr)).size).toBe(3);
    for (const p of parcalar) expect(parcaEsigi(p, "kiz"), p.id).toBe(0);
    const bicim = UC_HAL.map((id) => { dolapGiy({ kiyafet: id }, "kiz"); const t = oyuncuGorunusu("kiz"); return [!!t.tunik, !!t.uzunTunik, !!t.etek]; });
    expect(bicim).toEqual([[true, true, false], [true, false, false], [false, false, true]]);
  });

  it("eski kayıt: tunik, elbise ve dokunulmamış yeşil elbise olduğu gibi kalır; Elif'in dolabını hiç açmamış çocuk uzun tunikle açılır", () => {
    const yaz = (kiz: DolapSecim, gorulenKiz: number) =>
      localStorage.setItem("elifba-dolap-v1-ben", JSON.stringify({ secim: { kiz, mim: { baslik: "kasket" } }, enCok: 12, gorulen: { kiz: gorulenKiz, mim: 14 } }));
    for (const id of ["elif-tunik-lila", "elif-tunik-turkuaz", "elif-mor"]) {
      yaz({ kiyafet: id }, 11);
      expect(dolapKaydiOku().secim.kiz.kiyafet).toBe(id);
      expect(oyuncuGorunusu("kiz").ust).toBe(DOLAP.find((p) => p.id === id)!.kiyafet!.ust);
    }
    // Eski kayda varsayılan (yeşil) yazılmazdı: dolabı açmış ya da örtü seçmiş çocuğun yeşil elbisesi kalır.
    yaz({}, 11);
    expect(oyuncuGorunusu("kiz")).toEqual(YESIL_ELIF);
    yaz({ basortu: "ortu-mint" }, 0);
    expect(oyuncuGorunusu("kiz")).toEqual({ ...YESIL_ELIF, basortu: 0x9ad4bb });
    // Mim'in kaydını yazmak Elif'in yeşilini, sonra seçtiği uzun tunik de bir sonraki açılışı bozmaz.
    yaz({}, 11);
    dolapGiy({ baslik: "takke-beyaz" }, "mim");
    expect(oyuncuGorunusu("kiz")).toEqual(YESIL_ELIF);
    dolapGiy({ kiyafet: "elif-uzun-tunik" }, "kiz");
    expect(oyuncuGorunusu("kiz")).toEqual(ACILIS.kiz);
    dolapGiy({ kiyafet: "elif-yesil" }, "kiz");
    expect(oyuncuGorunusu("kiz")).toEqual(YESIL_ELIF);
    // Yalnız Mim'in dolabı açılmış: Elif açılış kıyafetiyle.
    yaz({}, 0);
    expect(oyuncuGorunusu("kiz")).toEqual(ACILIS.kiz);
    // Kazanılmış parça: eski kayıtta açık olan her parça yine açık.
    for (const n of [0, 12, SON]) for (const id of ["elif-yesil", "elif-lacivert", "elif-tunik-lila", "elif-tunik-turkuaz", ...(n >= 12 ? ["elif-mor", "elif-gok"] : [])]) expect(acikParcalar(n, "kiz"), `${n} ${id}`).toContain(id);
  });
});

describe("🧕 tunik + şalvar takımları (22 Aralık 2026)", () => {
  const tunikler = karakterParcalari("kiz").filter((p) => p.kiyafet?.tunik && !p.kiyafet.uzunTunik);

  it("iki takım, iki ayrı renk düzeni; hiç harf öğrenmemiş çocuğa da açık, giyilince görünür", () => {
    expect(tunikler.map((p) => p.id)).toEqual(["elif-tunik-lila", "elif-tunik-turkuaz"]);
    expect(new Set(tunikler.flatMap((p) => [p.kiyafet!.ust, p.kiyafet!.alt])).size).toBe(4);
    for (const p of tunikler) {
      expect(parcaEsigi(p, "kiz"), p.id).toBe(0);
      dolapGiy({ kiyafet: p.id, basortu: "ortu-mint" }, "kiz");
      const t = oyuncuGorunusu("kiz");
      expect(t).toMatchObject({ tunik: true, ust: p.kiyafet!.ust, alt: p.kiyafet!.alt, basortu: 0x9ad4bb });
      expect(t.etek).toBeUndefined();
      expect(gecerliSecim({ kiyafet: p.id }, SON, "mim")).toEqual({}); // Mim'e geçmez
    }
  });

  it("eski kayıt (tuniklerden önce yazılmış) aynen okunur ve aynı görünür; öbür parçaların eşikleri değişmedi", () => {
    const eski = { secim: { kiz: { kiyafet: "elif-mor", basortu: "ortu-lila", sirt: "canta-sari" }, mim: { baslik: "kasket" } }, enCok: 12, gorulen: { kiz: 11, mim: 14 } };
    localStorage.setItem("elifba-dolap-v1-ben", JSON.stringify(eski));
    expect(dolapKaydiOku()).toEqual(eski);
    expect(oyuncuGorunusu("kiz")).toEqual({
      ten: 0xfcd9b8, ust: 0xd770b0, alt: 0xb03a86, ayakkabi: 0x5a3a24, basortu: 0xb39ddb, etek: true, yuz: { yanak: 0xffa3b5 },
      sirt: { tur: "canta", renk: 0xfbbf24 },
    });
    // Tunik giyilir: çanta, örtü ve Mim'in seçimi kalır; eski elbiseye dönülür.
    dolapGiy({ ...eski.secim.kiz, kiyafet: "elif-tunik-lila" }, "kiz");
    expect(dolapKaydiOku().secim).toEqual({ kiz: { ...eski.secim.kiz, kiyafet: "elif-tunik-lila" }, mim: { baslik: "kasket" } });
    dolapGiy(eski.secim.kiz, "kiz");
    expect(dolapKaydiOku().secim).toEqual(eski.secim);
    const esikler = Object.fromEntries(karakterParcalari("kiz").filter((p) => p.tur === "kiyafet" && !p.kiyafet!.tunik).map((p) => [p.id, parcaEsigi(p, "kiz")]));
    expect(esikler).toEqual({ "elif-etek-lila": 0, "elif-yesil": 0, "elif-lacivert": 0, "elif-mor": 1, "elif-gok": 6, "elif-bordo": 16, "elif-kahve": 30, "elif-gri": 50 });
  });
});

describe("🧕 dolap hassasiyet bekçileri", () => {
  it("Elif'in HİÇBİR seçimiyle üretilen görünüşte saç ve başlık yok; başörtüsü ve (etek ya da uzun tunik) var", () => {
    const secimler = butunSecimler("kiz");
    // Elif'in seçimine Mim'in saçı ve şapkası zorla yazılsa da alınmaz.
    const zorla: DolapSecim = { sac: "sac-kabarik", sacRengi: "renk-sari", baslik: "kasket" };
    for (const s of [...secimler, ...secimler.map((x) => ({ ...x, ...zorla }))]) {
      const t = gorunusTanimi(s, "kiz");
      expect(t.sac, JSON.stringify(s)).toBeUndefined();
      expect(t.baslik, JSON.stringify(s)).toBeUndefined();
      expect(t.basortu, JSON.stringify(s)).toBeDefined();
      expect(!!t.etek !== !!t.tunik, JSON.stringify(s)).toBe(true); // tam biri
    }
  });

  it("Elif'e saç, saç rengi ya da şapka türünden parça listelenmez (sekmesi de yok)", () => {
    for (const tur of ["sac", "sacRengi", "baslik"] as const) {
      expect(DOLAP_TURLERI.kiz).not.toContain(tur);
      expect(karakterParcalari("kiz").filter((p) => p.tur === tur)).toEqual([]);
    }
  });

  it("Mim'de etek ve başörtüsü yok; saç biçimi yalnız kısa (uzun, topuz, örgü, at kuyruğu yok)", () => {
    for (const s of butunSecimler("mim")) {
      const t = gorunusTanimi(s, "mim");
      expect(t.etek).toBeFalsy();
      expect(t.tunik).toBeFalsy();
      expect(t.basortu).toBeUndefined();
      expect(["kisa", "kabarik"]).toContain(t.sac?.bicim);
    }
  });

  it("katalogda yasak parça yok: kulaklık, pelerin, forma numarası, bant/fiyonk", () => {
    for (const p of DOLAP) {
      expect(["kulaklik", "bant", "fiyonk"], p.id).not.toContain(p.baslik?.tur);
      expect(["pelerin", "numara"], p.id).not.toContain(p.sirt?.tur);
      expect(p.sac === undefined || ["kisa", "kabarik"].includes(p.sac), p.id).toBe(true);
    }
    // Ad metninde de yasak çağrışım yok.
    const adlar = DOLAP.flatMap((p) => [p.ad.tr, p.ad.en]).join(" ").toLowerCase();
    for (const yasak of ["kulaklık", "headphone", "pelerin", "cape", "forma", "jersey", "makyaj", "ruj"]) expect(adlar).not.toContain(yasak);
  });

  it("her parça BİR türdür ve türü listedekidir", () => {
    for (const p of DOLAP) expect(BUTUN_TURLER).toContain(p.tur);
  });
});

describe("Parti: oyuncu botlardan ayrışır", () => {
  it("varsayılanda (dolaba girmemiş Mim ve Elif) kadro BİREBİR aynı kalır", () => {
    for (const k of HERKES) expect(partiBotlariAyir(gorunusTanimi({}, k), PARTI_BOTLAR)).toEqual([...PARTI_BOTLAR]);
  });

  it("hangi kıyafeti, örtüyü, başlığı giyerse giysin hiçbir bot oyuncuya iki bölgeden benzemez; adlar ve kız botların örtüsü kalır", () => {
    for (const k of HERKES) {
      for (const s of butunSecimler(k)) {
        const oyuncu = gorunusTanimi(s, k);
        const botlar = partiBotlariAyir(oyuncu, PARTI_BOTLAR);
        expect(botlar.map((b) => b.ad)).toEqual(PARTI_BOTLAR.map((b) => b.ad));
        botlar.forEach((b, i) => {
          expect(yakinBolgeler(oyuncu, b.tanim).length, `${k} ${JSON.stringify(s)} ${b.ad}`).toBeLessThan(2);
          // Rakip kızlar başörtülü/etekli kalır, saç kazanmaz.
          expect(b.tanim.basortu !== undefined).toBe(PARTI_BOTLAR[i].tanim.basortu !== undefined);
          expect(b.tanim.etek).toBe(PARTI_BOTLAR[i].tanim.etek);
          expect(b.tanim.sac).toEqual(PARTI_BOTLAR[i].tanim.sac);
        });
      }
    }
  });
});
