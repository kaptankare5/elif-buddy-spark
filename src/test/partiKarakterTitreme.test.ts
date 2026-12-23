// 🧍 Blok karakter: iki kutunun GÖRÜNEN yüzü aynı düzlemde üst üste binmez. Binerse ekran kartı hangisini önde
// çizeceğini kare kare değiştirir; renkler titrer. Kullanıcı, 20 Aralık 2026 (dolap): *"bacakla pantolon kısmının
// olduğu yer … Renkler böyle sinyal bozulmuş gibi"*: pantolon renkli bel şeridi, gövdenin içine aynı ön, arka ve yan
// yüzlerle gömülüydü. Kural bütün saç, başlık, sırt, boyun, kulak birleşimleri ve kadro üstünden sınanır.
// 🧕 Elif Ba (Endless Mum'dan taşındı, 21 Aralık 2026): Elif Ba'ya özgü parçalar da taranır: takke, başörtüsü, bileğe inen
// etek, yelek (Mim ve Elif'in dolabı ve kadro bunlarla giyinir). Elif Ba'da bel şeridi gövdeden bir tık geniş kurulmuştu
// (aynı titremenin eski düzeltmesi); bekçi o çözümü de kabul eder, ölçtüğü kural aynıdır.
import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { partiKarakterKur, partiKarakterOrtak, type PartiKarakterTanim, type SacBicim } from "@/pages/games/_partiKarakter";
import { BlokYigin } from "@/pages/games/_partiBlok";
import { PARTI_BOTLAR } from "@/pages/games/_partiKadro";
import { geoSekli, titreyenler } from "@/test/_titreme";

const birak = <T,>(x: T) => x;
const ortak = partiKarakterOrtak(birak);
const govdeTitremesi = (t: PartiKarakterTanim) =>
  titreyenler(geoSekli((partiKarakterKur(t, { ortak, birak }).body.children[0] as THREE.Mesh).geometry));
const yiginTitremesi = (Y: BlokYigin) => titreyenler(geoSekli(Y.bitir()));

// Her alan AYRI renktir: aynı renkli iki yüz titrese de görünmez ve sayılmaz; ayrı renk, gerçekte farklı olabilecek
// iki alanın çakışmasını gizlemesin diye.
const TEMEL: PartiKarakterTanim = { ten: 0xffd9b8, ust: 0x22c55e, alt: 0x166534, ayakkabi: 0xffffff };
const SAC = 0x6b3f22;
const SACLAR: Array<SacBicim | undefined> = [undefined, "kisa", "uzun", "atkuyrugu", "orgu", "topuz", "kabarik"];
const BASLIKLAR: Array<PartiKarakterTanim["baslik"]> = [
  undefined, { tur: "kasket", renk: 0x1d4ed8 }, { tur: "kasket", renk: 0x1d4ed8, ters: true }, { tur: "bere", renk: 0xdc2626 },
  { tur: "bant", renk: 0x0891b2 }, { tur: "fiyonk", renk: 0xec4899 }, { tur: "kulaklik", renk: 0x111827 },
  { tur: "takke", renk: 0x1f7a58, serit: 0xe8b73c }, { tur: "takke", renk: 0xf5f2ea },
];
const SIRTLAR: Array<PartiKarakterTanim["sirt"]> = [
  undefined, { tur: "canta", renk: 0x0ea5e9, cep: 0xfacc15 }, { tur: "pelerin", renk: 0xb91c1c },
  ...[0, 1, 4, 7, 8].map((sayi) => ({ tur: "numara" as const, sayi, renk: 0xf8fafc })),
];
const ORTU = 0xef7aa1;
const BASLAR: Array<SacBicim | "ortu" | undefined> = [undefined, "kisa", "kabarik", "ortu"];
const ELIFBA_SIRT = SIRTLAR.filter((s) => s?.tur !== "pelerin");
const BOYUNLAR: Array<PartiKarakterTanim["boyun"]> = [undefined, { tur: "fular", renk: 0x7c3aed }, { tur: "papyon", renk: 0xf43f5e }];

function* tanimlar(): Generator<[string, PartiKarakterTanim]> {
  // Baş çevresi: saç × başlık × başörtüsü × kulak × tekir çizgisi × yüz.
  for (const sac of SACLAR) for (const baslik of BASLIKLAR) for (const ortu of [false, true]) for (const kulak of [false, true]) for (const cizgi of [false, true]) for (const yuz of [false, true]) {
    yield [`saç ${sac} · başlık ${baslik?.tur}${baslik && "ters" in baslik && baslik.ters ? " ters" : ""}${baslik?.tur === "takke" && !baslik.serit ? " şeritsiz" : ""} · örtü ${ortu} · kulak ${kulak} · çizgi ${cizgi} · yüz ${yuz}`, {
      ...TEMEL,
      ...(ortu ? { basortu: ORTU } : {}),
      ...(sac ? { sac: { renk: SAC, bicim: sac } } : {}),
      ...(baslik ? { baslik } : {}),
      ...(kulak ? { kulak: { renk: 0xf59e0b, ic: 0xf9a8d4, uc: 0xfef3c7 } } : {}),
      ...(cizgi ? { cizgi: 0x7c2d12 } : {}),
      ...(yuz ? { yuz: { yanak: 0xfda4af, burun: 0x9a3412, agizCevresi: 0xfff7ed } } : { yuz: {} }),
    }];
  }
  // Gövde çevresi: sırt × boyun × kemer × kuyruk × (sırta inen) saç.
  for (const sirt of SIRTLAR) for (const boyun of BOYUNLAR) for (const kemer of [false, true]) for (const kuyruk of [false, true]) for (const sac of SACLAR) {
    yield [`sırt ${sirt?.tur}${sirt?.tur === "numara" ? sirt.sayi : ""} · boyun ${boyun?.tur} · kemer ${kemer} · kuyruk ${kuyruk} · saç ${sac}`, {
      ...TEMEL,
      ...(sirt ? { sirt } : {}),
      ...(boyun ? { boyun } : {}),
      ...(kemer ? { kemer: 0xfacc15 } : {}),
      ...(kuyruk ? { kuyruk: { renk: 0xa16207, uc: 0xe5e7eb } } : {}),
      ...(sac ? { sac: { renk: SAC, bicim: sac } } : {}),
    }];
  }
  // 🧕 Elif Ba gövdesi: (saç ya da başörtüsü) × yelek × (etek, şalvarlı tunik, uzun tunik) × sırt × kemer. Sırtta yalnız Elif Ba'da olanlar (çanta,
  // kadronun numarası); pelerin ve boyun parçası (fular, papyon) Elif Ba'da hiç yok (dolap kuralı, `lib/dolap.ts`).
  for (const bas of BASLAR) for (const yelek of [false, true]) for (const alt of ["", "etek", "tunik", "uzunTunik"] as const) for (const sirt of ELIFBA_SIRT) for (const kemer of [false, true]) {
    yield [`baş ${bas} · yelek ${yelek} · ${alt || "eteksiz"} · sırt ${sirt?.tur}${sirt?.tur === "numara" ? sirt.sayi : ""} · kemer ${kemer}`, {
      ...TEMEL,
      ...(bas === "ortu" ? { basortu: ORTU } : bas ? { sac: { renk: SAC, bicim: bas } } : {}),
      ...(yelek ? { yelek: 0x7a5230 } : {}),
      ...(alt ? { [alt]: true, ...(alt === "uzunTunik" && { tunik: true }) } : {}),
      ...(sirt ? { sirt } : {}),
      ...(kemer ? { kemer: 0xfacc15 } : {}),
    }];
  }
  for (const b of PARTI_BOTLAR) yield [`bot ${b.ad}`, b.tanim];
}

describe("🧍 blok karakter: titreyen yüz yok", () => {
  it("hiçbir birleşimde iki kutunun görünen yüzü aynı düzlemde üst üste binmez", () => {
    const hatalar: string[] = [];
    for (const [ad, t] of tanimlar()) {
      const b = govdeTitremesi(t);
      if (b.length) hatalar.push(`${ad}: ${b.slice(0, 3).join(", ")}`);
    }
    expect(hatalar.slice(0, 12), `${hatalar.length} birleşimde titreme`).toEqual([]);
  }, 60_000); // bütün birleşimler taranır: yük altında vitest'in 5 sn'lik sınırını aşıyor

  it("bekçi boş değil: gövdeye aynı yüzlerle gömülen şeridi yakalar, gömülü olanı ve aynı rengi saymaz", () => {
    expect(yiginTitremesi(new BlokYigin().kutu(0.86, 0.84, 0.52, 0, 1.16, 0, 1).kutu(0.86, 0.1, 0.52, 0, 0.79, 0, 2)).length).toBeGreaterThan(0);
    expect(yiginTitremesi(new BlokYigin().kutu(0.86, 0.74, 0.52, 0, 1.21, 0, 1).kutu(0.86, 0.1, 0.52, 0, 0.79, 0, 2))).toEqual([]);
    // İkisinin ortak yüzü üçüncü bir kutunun İÇİNDE kalıyorsa görünmez: sayılmaz.
    expect(yiginTitremesi(new BlokYigin().kutu(1, 1, 1, 0, 0, 0, 1).kutu(0.2, 0.2, 0.2, 0, 0, 0.1, 2).kutu(0.2, 0.2, 0.4, 0, 0, 0, 3))).toEqual([]);
    // Aynı renkte iki kutu aynı pikseli verir: sayılmaz.
    expect(yiginTitremesi(new BlokYigin().kutu(0.86, 0.84, 0.52, 0, 1.16, 0, 1).kutu(0.86, 0.1, 0.52, 0, 0.79, 0, 1))).toEqual([]);
  });
});
