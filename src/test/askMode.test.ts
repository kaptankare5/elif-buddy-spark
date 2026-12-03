// OYUNDA SORU YÖNTEMİ — yazılı ad şıkları (deneysel modlar).
//
// Asıl korunan davranış: çeldirici adlar hedefe BENZER olmalı. Şıklar
// "Be" ve "Peltek Se" gibi çok farklıysa çocuk kelimeyi OKUMADAN ilk harfe
// bakıp seçiyor — kısayol öğreniyor, harfi öğrenmiyor (kullanıcı tespiti).
import { describe, it, expect } from "vitest";
import {
  pickNameWrongs, okunurAd, adZorlugu, sikSayisi, yaziliSik, sameName,
  FLASH_SIK, USTTE_SIK,
} from "@/lib/askMode";
import { getAllTopics } from "@/data/subjects";

const harfler = getAllTopics()[0];
const havuz = harfler.items.filter((i) => i.emoji && i.translit);

describe("yazılı şık çeldiricileri", () => {
  it("harflerin okunur adı var (yeni mod bu topikte çalışabilir)", () => {
    expect(havuz.length).toBeGreaterThanOrEqual(20);
    for (const it of havuz) expect(okunurAd(it)).toBeTruthy();
  });

  it("çeldirici hedefin KENDİSİ olmaz ve AYNI ADI taşımaz", () => {
    for (const hedef of havuz) {
      const w = pickNameWrongs(havuz, hedef, 2);
      const ad = okunurAd(hedef)!;
      for (const x of w) {
        expect(x.id).not.toBe(hedef.id);
        expect(okunurAd(x)).not.toBe(ad);
      }
      // Şıklar kendi aralarında da aynı adı taşımamalı
      expect(new Set(w.map((x) => okunurAd(x))).size).toBe(w.length);
    }
  });

  it("istenen sayıda çeldirici üretir (2 ve 3 şık)", () => {
    for (const hedef of havuz.slice(0, 10)) {
      expect(pickNameWrongs(havuz, hedef, FLASH_SIK - 1)).toHaveLength(FLASH_SIK - 1);
      expect(pickNameWrongs(havuz, hedef, USTTE_SIK - 1)).toHaveLength(USTTE_SIK - 1);
    }
  });

  it("⚠️ yazılı çeldirici AYNI KONUDAN gelir (distractorKey)", () => {
    // Tarayıcıda görüldü (Tabela, Hızlı Quiz): 🐕 sorusunun şıkları
    // "Küçük · Köpek · Büyük" idi — köpek hem büyük hem küçük olabileceği
    // için sorunun savunulabilir İKİ cevabı vardı. Kural klasik şıklarla
    // aynı (`pickDistractors`): şıklar hedefin konusundan gelir.
    for (const hedef of havuz) {
      for (const w of pickNameWrongs(havuz, hedef, 2)) {
        expect(w.distractorKey, `${hedef.id} → ${w.id}`).toBe(hedef.distractorKey);
      }
    }
  });

  it("⚠️ ÇELDİRİCİ ADLARI AYNI KONUDAN RASTGELE SEÇİMDEN DAHA BENZER", () => {
    // Kısayol testi: seçilen çeldiricilerin ortalama düzenleme mesafesi,
    // AYNI KONUDAN rastgele seçilenlerinkinden küçük olmalı. Değilse çocuk
    // kelimeyi okumadan ilk harfe bakıp seçebilir. ⚠️ Kıyas konu İÇİNDE:
    // çeldirici artık konu dışından seçilemiyor, konu dışı rastgele bir
    // taban haksız bir kıyas olurdu (Elifbâ'da tek havuzda 443 ad vardı;
    // burada konular 5-12 kartlık). Ölçüldü: oran ~0.89.
    const mesafe = (a: string, b: string) => {
      const x = a.toLocaleLowerCase("tr"), y = b.toLocaleLowerCase("tr");
      const dp: number[][] = Array.from({ length: x.length + 1 }, (_, i) =>
        Array.from({ length: y.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
      for (let i = 1; i <= x.length; i++)
        for (let j = 1; j <= y.length; j++)
          dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1,
            dp[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
      return dp[x.length][y.length];
    };
    let secilen = 0, secilenN = 0, rast = 0, rastN = 0;
    for (const hedef of havuz) {
      const ad = okunurAd(hedef)!;
      for (let k = 0; k < 4; k++) {
        for (const w of pickNameWrongs(havuz, hedef, 2)) {
          secilen += mesafe(okunurAd(w)!, ad); secilenN++;
        }
      }
      for (const o of havuz) {
        if (o.id === hedef.id) continue;
        rast += mesafe(okunurAd(o)!, ad); rastN++;
      }
    }
    const secilenOrt = secilen / secilenN;
    const rastOrt = rast / rastN;
    expect(secilenOrt, `seçilen ${secilenOrt.toFixed(2)} vs aynı konudan rastgele ${rastOrt.toFixed(2)}`)
      .toBeLessThan(rastOrt * 0.95);
  });

  it("adı olmayan öğede çeldirici üretilmez (klasiğe düşülecek)", () => {
    const adsiz = { id: "x", label: "?", emoji: "؟" } as never;
    expect(pickNameWrongs(havuz, adsiz, 2)).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// KADEMELİ ZORLUK — kullanıcının "bear/giraffe → bear/beal" fikri.
//
// Harfi yeni gören çocuğa EN BENZER adı vermek onu boğar; zaten bileni UZAK
// adla sınamak hiçbir şey ölçmez. `zorluk` 0..1 sıralamadaki pencereyi kaydırır.
// ⚠️ Sahte ad UYDURULMAZ (kullanıcının "beal" örneği): 5-6 yaşındaki çocuğa
// olmayan bir harf adı göstermek yanlış ad öğretme riski taşır — gerçek harf
// adları arasında zaten yeterince benzer çift var.
describe("kademeli çeldirici zorluğu", () => {
  const mesafe = (a: string, b: string) => {
    const x = a.toLocaleLowerCase("tr"), y = b.toLocaleLowerCase("tr");
    const dp: number[][] = Array.from({ length: x.length + 1 }, (_, i) =>
      Array.from({ length: y.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
    for (let i = 1; i <= x.length; i++)
      for (let j = 1; j <= y.length; j++)
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    return dp[x.length][y.length];
  };
  const ortMesafe = (hedef: typeof havuz[number], z: number) => {
    const ad = okunurAd(hedef)!;
    let t = 0, n = 0;
    for (let k = 0; k < 40; k++) {
      for (const w of pickNameWrongs(havuz, hedef, 1, { zorluk: z })) {
        t += mesafe(okunurAd(w)!, ad); n++;
      }
    }
    return n ? t / n : 0;
  };

  it("⚠️ zorluk 1 (öğrenilmiş harf) çeldiriciyi zorluk 0'dan DAHA BENZER seçer", () => {
    // Havuzun tamamında ortalama: tek harfte rastlantı olabilir.
    let yakin = 0, uzak = 0;
    for (const h of havuz.slice(0, 28)) { yakin += ortMesafe(h, 1); uzak += ortMesafe(h, 0); }
    expect(yakin, `zorluk1=${yakin.toFixed(1)} zorluk0=${uzak.toFixed(1)}`).toBeLessThan(uzak);
  });

  it("adZorlugu seviyeyle MONOTON artar (L1 en kolay, L4+ en zor)", () => {
    const z = [1, 2, 3, 4, 5].map(adZorlugu);
    for (let i = 1; i < z.length; i++) expect(z[i]).toBeGreaterThanOrEqual(z[i - 1]);
    expect(z[0]).toBeLessThan(z[4]);
  });

  it("zorluk ne olursa olsun çeldirici hedefin adını TAŞIMAZ", () => {
    for (const h of havuz) {
      for (const z of [0, 0.15, 0.55, 1]) {
        for (const w of pickNameWrongs(havuz, h, 2, { zorluk: z })) {
          expect(okunurAd(w)).not.toBe(okunurAd(h));
          expect(w.id).not.toBe(h.id);
        }
      }
    }
  });
});

// ŞIK SAYISI — modun sözleşmesi. Oyunlar bunu `sikSayisi` üzerinden okur;
// klasik varsayılanları oyundan oyuna değişir (Quiz 4, Balon 5, Koşu 4).
describe("mod sözleşmesi", () => {
  it("sikSayisi klasikte oyunun kendi sayısını korur", () => {
    for (const k of [2, 3, 4, 5]) {
      expect(sikSayisi("klasik", k)).toBe(k);
    }
  });

  it("yazılı modlar sabit şık sayısı dayatır", () => {
    expect(sikSayisi("flash", 5)).toBe(FLASH_SIK);
    expect(sikSayisi("ustte", 5)).toBe(USTTE_SIK);
  });

  it("yaziliSik yalnız şimşek/tabela için doğru", () => {
    expect(yaziliSik("flash")).toBe(true);
    expect(yaziliSik("ustte")).toBe(true);
    expect(yaziliSik("klasik")).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// AYNI YAZILI AD — `sameSound`un yazılı moddaki karşılığı.
//
// ⚠️ Bu bir VERİ gerçeği, tercih değil: Türkçe okunuş Arapça harften daha
// kaba. ثَ (peltek se + üstün) ile سَ (sin + üstün) ikisi de "se" okunur;
// ذِ ile زِ ikisi de "zi". Şıklar YAZILI adken ikisi birden ekrana gelirse
// sorunun İKİ doğru cevabı olur ve doğru okuyan çocuk yanlış sayılır.
describe("aynı yazılı ad koruması", () => {
  it("⚠️ havuzda gerçekten ad çakışması VAR (koruma bu yüzden gerekli)", () => {
    const hepsi = getAllTopics().flatMap((t) => t.items).filter((i) => i.emoji && i.audio);
    const gore = new Map<string, string[]>();
    for (const it of hepsi) {
      const ad = okunurAd(it);
      if (ad) gore.set(ad, [...(gore.get(ad) ?? []), it.id]);
    }
    const cakisan = [...gore.values()].filter((ids) => ids.length > 1);
    expect(cakisan.length, "ad çakışması kalmadıysa koruma gereksizleşmiştir").toBeGreaterThan(0);
  });

  it("sameName aynı adı yakalar, farklı adı yakalamaz", () => {
    const hepsi = getAllTopics().flatMap((t) => t.items).filter((i) => i.emoji && i.audio);
    const gore = new Map<string, typeof hepsi>();
    for (const it of hepsi) {
      const ad = okunurAd(it);
      if (ad) gore.set(ad, [...(gore.get(ad) ?? []), it]);
    }
    const cift = [...gore.values()].find((g) => g.length > 1)!;
    expect(sameName(cift[0], cift[1])).toBe(true);
    expect(sameName(cift[0], cift[0])).toBe(true);
    const baska = hepsi.find((i) => okunurAd(i) !== okunurAd(cift[0]))!;
    expect(sameName(cift[0], baska)).toBe(false);
  });

  it("⚠️ pickNameWrongs aynı adı ASLA çeldirici yapmaz", () => {
    for (const hedef of havuz) {
      for (const w of pickNameWrongs(havuz, hedef, 3)) {
        expect(sameName(w, hedef), `${hedef.id} ↔ ${w.id}`).toBe(false);
      }
    }
  });
});


// ---------------------------------------------------------------------------
// HAFIZA — SES ↔ RESİM eşleştirmesi (süper öğrenme sürümü).
//
// ⚠️ Kullanıcı kuralı: seviye YALNIZ çocuk bir harfin SES kartını İLK DEFA
// açıp doğru resmi bulduğunda artar. O an gerçek bir geri getirme yaşanır:
// sesi duyar, o harfin hangi karede olduğunu HATIRLAMAK zorundadır (resmi
// daha önce açıp yerini öğrenmiştir). Tersi — önce resmi açıp sonra sesi
// bulmak — yalnızca konum hafızasıdır, harf bilgisi gerektirmez.
//
// Aşağıdaki test oyunun kendisini değil KURALIN kendisini kilitler; kural
// MemoryGame.flip içinde `ilkKartYeniSes` ile uygulanır.
describe("hafıza: ses↔resim sayım kuralı", () => {
  type K = { uid: string; ses: boolean };
  const sayilirMi = (ilk: K, eslesti: boolean, gorulen: Set<string>) => {
    const yeni = ilk.ses && !gorulen.has(ilk.uid);
    if (ilk.ses) gorulen.add(ilk.uid);
    return yeni && eslesti;
  };

  it("ilk kart SES ve ilk defa açılıyor + eşleşti → SAYILIR", () => {
    expect(sayilirMi({ uid: "s1", ses: true }, true, new Set())).toBe(true);
  });

  it("⚠️ TERSİ SAYILMAZ: ilk kart RESİM olursa eşleşse bile sayılmaz", () => {
    expect(sayilirMi({ uid: "r1", ses: false }, true, new Set())).toBe(false);
  });

  it("⚠️ İKİNCİ açılışta sayılmaz (kartın yeri artık biliniyor)", () => {
    const g = new Set<string>();
    expect(sayilirMi({ uid: "s1", ses: true }, true, g)).toBe(true);
    expect(sayilirMi({ uid: "s1", ses: true }, true, g)).toBe(false);
  });

  it("eşleşme tutmazsa sayılmaz — ama kart 'görüldü' sayılır", () => {
    const g = new Set<string>();
    expect(sayilirMi({ uid: "s2", ses: true }, false, g)).toBe(false);
    expect(g.has("s2")).toBe(true);
    expect(sayilirMi({ uid: "s2", ses: true }, true, g)).toBe(false);
  });
});
