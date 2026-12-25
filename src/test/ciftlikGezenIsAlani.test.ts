/**
 * 🧍 GEZENLER İŞ ALANINA BASMAZ, 🌿 SABİT YERİN DİBİNDE ÇALI/OT YOK — davranış bekçisi.
 * Kullanıcı (15 Aralık 2026): *"Marketin yanında çalılar var. Çalıları keseyim diyorum, market açılıyor. … Çiftliği sulamak
 * istiyorum ama Pıtırcığa dokunuyorum. … Pıtırcıktır, çimenlerdir, böyle basacak yerlerde çıkmazlar veya oraya gitmezler."*
 * Bekçi oyunun çağırdığı işlevleri (`isAlaniMi`, `kisiDurusKaresi`, `duzYolIsAlanindanGecerMi`, `dostOlayi`, `yabaniSimdi`,
 * `otGece`) gerçek harita ve gerçek tarlası olan durumlarla çağırır; durumlar TARAMAYLA kurulur (tohumlu, rastgele deneme yok).
 */
import { describe, it, expect } from "vitest";
import * as M from "@/pages/games/_ciftlikMantik";
import * as HR from "@/pages/games/_ciftlikHarita";
import * as AZ from "@/pages/games/_ciftlikArazi";
import * as OL from "@/pages/games/_ciftlikOlay";
import * as DE from "@/pages/games/_ciftlikDevEngel";
import { kisiDurusKaresi, duzYolIsAlanindanGecerMi, sabitYerAlaninda, SABIT_YER_ALANLARI, type SabitYerTur } from "@/pages/games/_ciftlikHedefSec";

const h = HR.haritaKur();
const TOHUMLAR = [1, 2, 3, 5, 8, 13, 21, 34];

/** Gerçek tarlası olan durum: ilk tarla yerinin çevresi çapalanır (tarla sınırına dek), yarısı ekilir, bir kısmı sulanır. */
function tarlaliDurum(): M.CiftlikDurum {
  const d = M.yeniDurum();
  d.tohum.havuc = 99;
  const t = HR.ILK_TARLA_YERI;
  let i = 0;
  for (let dz = -2; dz <= 2; dz++) for (let dx = -3; dx <= 3; dx++) {
    const x = t.x + dx, z = t.z + dz;
    if (!M.capala(d, x, z)) continue;
    if (i % 2 === 0) M.ek(d, x, z, "havuc");
    if (i % 3 === 0) M.sula(d, x, z);
    i++;
  }
  return d;
}
/**
 * Durumlar: tarlalı başlangıç + her tohum için geceler (ot çıkar) ve tohuma göre seçilmiş birkaç yabaninin temizlenmesi
 * (ayrık kareler taramayla: bölge listesinde her `tohum`uncu yabani).
 */
function durumlar(): Array<{ ad: string; d: M.CiftlikDurum }> {
  const out = [{ ad: "tarlalı başlangıç", d: tarlaliDurum() }];
  for (const s of TOHUMLAR) {
    const d = tarlaliDurum();
    const rng = HR.tohumluRastgele(s);
    for (let g = 0; g < 20; g++) { d.gun++; AZ.otGece(d, rng); }
    const yabanili = HR.bolgeKareleri().filter((k) => AZ.yabaniVarMi(d, k.x, k.z));
    for (let j = 0; j < yabanili.length; j += 10 + s) AZ.yabaniKaldir(d, yabanili[j].x, yabanili[j].z);
    out.push({ ad: `tohum ${s}`, d });
  }
  return out;
}
const DURUMLAR = durumlar();

/** Oyunun Pıtırcık için kullandığı iş alanı (`CiftlikGame`/`_ciftlikSahne`: haritada ve `isAlaniMi`). */
const isAlaniF = (d: M.CiftlikDurum) => (x: number, z: number) => HR.haritadaMi(x, z) && AZ.isAlaniMi(d, x, z);
/** Durulabilir kare: yürünür ve iş alanı değil. */
const durabilirF = (d: M.CiftlikDurum) => {
  const dyn = M.dinamikEngel(d), is = isAlaniF(d);
  return (x: number, z: number) => HR.haritadaMi(x, z) && HR.yurunurMu(h, dyn, x, z) && !is(x, z);
};

// Haritanın her karesini tarayan testler tek başına bir iki saniye sürer; bütün testler birlikte koşarken (işlemci
// paylaşılır) varsayılan 5 sn sınırını aşıp yalancı kırmızı veriyordu (17 Aralık 2026, iki tam koşuda da).
const AGIR_TARAMA_MS = 30_000;
describe("🧍 iş alanı tanımı", () => {
  it("tarla karesi (sürülü, ekili, sulu), yabani, çok büyük engel, meyve ve kovan yuvası iş alanıdır; düz çimen değildir", () => {
    for (const { ad, d } of DURUMLAR) {
      let tarla = 0, yabani = 0, cimen = 0;
      for (let z = 0; z < HR.D; z++) for (let x = 0; x < HR.W; x++) {
        const k = d.kareler[`${x},${z}`];
        const bekle = !!(k && (k.surulu || k.ekin || k.fiskiye)) || AZ.yabaniSimdi(d, x, z) !== null || DE.devEngelVarMi(d, x, z)
          || HR.MEYVE_SLOTLARI.some((s) => s.x === x && s.z === z) || HR.KOVAN_SLOTLARI.some((s) => s.x === x && s.z === z);
        expect(AZ.isAlaniMi(d, x, z), `${ad} ${x},${z}`).toBe(bekle);
        if (k?.surulu) tarla++; else if (AZ.yabaniSimdi(d, x, z)) yabani++; else if (!bekle) cimen++;
      }
      expect(tarla, `${ad}: tarlası var`).toBeGreaterThan(3);
      expect(yabani, `${ad}: yabanisi var`).toBeGreaterThan(10);
      expect(cimen).toBeGreaterThan(100);
    }
  });
});

describe("🧍 Pıtırcık iş alanında durmaz", () => {
  it("kisiDurusKaresi her merkez için (haritanın her karesi, iki ara nokta) iş alanı DÖNDÜRMEZ; durulabilir merkez kendisidir", { timeout: AGIR_TARAMA_MS }, () => {
    let isMerkez = 0, kacti = 0;
    for (const { ad, d } of DURUMLAR) {
      const dur = durabilirF(d), is = isAlaniF(d);
      for (let z = 0; z < HR.D; z++) for (let x = 0; x < HR.W; x++) for (const o of [0.3, 0.7]) {
        const cx = x + o, cz = z + (1 - o);
        const p = kisiDurusKaresi(cx, cz, dur);
        if (is(x, z)) isMerkez++;
        if (!p) continue;
        const px = Math.floor(p.x), pz = Math.floor(p.z);
        expect(is(px, pz), `${ad}: merkez (${cx}, ${cz}) → iş alanı ${px},${pz}`).toBe(false);
        expect(dur(px, pz), `${ad}: merkez (${cx}, ${cz}) → durulamaz ${px},${pz}`).toBe(true);
        expect(Math.max(Math.abs(px - x), Math.abs(pz - z)), "6 kareden uzağa bakmaz").toBeLessThanOrEqual(6);
        if (dur(x, z)) expect(p, "merkez durulabilirse yerinde kalır").toEqual({ x: cx, z: cz });
        else kacti++;
      }
    }
    // Tarama boş değil: iş alanındaki merkezlerden dışarı çıkarılanlar sınandı.
    expect(isMerkez).toBeGreaterThan(500);
    expect(kacti).toBeGreaterThan(500);
  });

  it("Pıtırcıkların gezinme merkezleri (sevdiği yerler) iş alanındaysa en yakın durulabilir kareye çıkar", () => {
    for (const { ad, d } of DURUMLAR) {
      const dur = durabilirF(d), is = isAlaniF(d);
      for (const id of HR.PITIR_IDLERI) {
        const m = HR.PITIR_SEVDIGI_YER[id];
        if (!m || !HR.haritadaMi(Math.floor(m.x), Math.floor(m.z))) continue;
        const p = kisiDurusKaresi(m.x, m.z, dur);
        if (p) expect(is(Math.floor(p.x), Math.floor(p.z)), `${ad} ${id}`).toBe(false);
      }
    }
  });

  it("düz yol iş alanından geçiyorsa yakalanır; iş alanına hiç değmeyen yol temizdir (taramayla, her yön)", { timeout: AGIR_TARAMA_MS }, () => {
    const { d } = DURUMLAR[1];
    const is = isAlaniF(d), dur = durabilirF(d);
    const t = HR.ILK_TARLA_YERI;
    let gecen = 0, temiz = 0;
    // Tarlanın çevresindeki durulabilir karelerden her yöne 1..6 kare uzaklığa giden yollar.
    for (let z0 = t.z - 6; z0 <= t.z + 6; z0++) for (let x0 = t.x - 7; x0 <= t.x + 7; x0++) {
      if (!dur(x0, z0)) continue;
      for (let dz = -6; dz <= 6; dz += 2) for (let dx = -6; dx <= 6; dx += 3) {
        const ax = x0 + 0.5, az = z0 + 0.5, bx = x0 + dx + 0.5, bz = z0 + dz + 0.5;
        // Gerçek: yolun üstünde (sık örnek) başlangıç dışında iş karesinde ≥ 0,3 blok geçiriyor mu / hiç değiyor mu.
        const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.01));
        const icinde = new Map<string, number>();
        for (let i = 1; i <= n; i++) {
          const x = Math.floor(ax + ((bx - ax) * i) / n), z = Math.floor(az + ((bz - az) * i) / n);
          if ((x !== x0 || z !== z0) && is(x, z)) icinde.set(`${x},${z}`, (icinde.get(`${x},${z}`) ?? 0) + L / n);
        }
        const r = duzYolIsAlanindanGecerMi(ax, az, bx, bz, is);
        if ([...icinde.values()].some((m) => m >= 0.3)) { gecen++; expect(r, `(${ax},${az})→(${bx},${bz}) tarlanın içinden`).toBe(true); }
        if (icinde.size === 0) { temiz++; expect(r, `(${ax},${az})→(${bx},${bz}) temiz yol`).toBe(false); }
      }
    }
    expect(gecen).toBeGreaterThan(50);
    expect(temiz).toBeGreaterThan(50);
  });

  it("başlangıç karesi iş alanındaysa (çocuk altını sürdü) dışarı çıkan yol engellenmez", () => {
    const { d } = DURUMLAR[0];
    const is = isAlaniF(d), dur = durabilirF(d);
    let n = 0;
    for (const k of HR.bolgeKareleri()) {
      if (!d.kareler[`${k.x},${k.z}`]?.surulu) continue;
      const p = kisiDurusKaresi(k.x + 0.5, k.z + 0.5, dur);
      if (!p) continue;
      // Komşu iş karesinden geçmeyen bir çıkış varsa (kenardaki kare) geçer sayılmaz.
      if (Math.max(Math.abs(Math.floor(p.x) - k.x), Math.abs(Math.floor(p.z) - k.z)) === 1) {
        expect(duzYolIsAlanindanGecerMi(k.x + 0.5, k.z + 0.5, p.x, p.z, is), `${k.x},${k.z} → (${p.x}, ${p.z})`).toBe(false);
        n++;
      }
    }
    expect(n).toBeGreaterThan(0);
  });

  it("dostluk sahnesinin durağı iş alanına yalnız başka durak yoksa düşer (tarlanın ve yabaninin çevresindeki her çocuk yeri); isAlani verilmezse düşerdi", { timeout: AGIR_TARAMA_MS }, () => {
    let durak = 0, isteDurakIsAlanisiz = 0;
    for (const { ad, d } of DURUMLAR.slice(0, 4)) {
      const dyn = M.dinamikEngel(d), is = isAlaniF(d), dur = durabilirF(d);
      const iz = OL.ciftlikIzgarasi((x, z) => HR.yurunurMu(h, dyn, x, z));
      const t = HR.ILK_TARLA_YERI;
      const pitir = kisiDurusKaresi(t.x + 6.5, t.z + 0.5, dur)!;
      expect(pitir).not.toBeNull();
      for (let z = t.z - 4; z <= t.z + 4; z++) for (let x = t.x - 5; x <= t.x + 5; x++) {
        if (!HR.yurunurMu(h, dyn, x, z)) continue;
        const cocuk = { x: x + 0.5, z: z + 0.5 };
        const son = (o: OL.Olay) => {
          const y = o.adimlar.find((a): a is Extract<OL.OlayAdim, { tur: "yuru" }> => a.tur === "yuru");
          const p = y ? y.yol[y.yol.length - 1] : [o.bekleme[o.kisiler[0]]!.x, o.bekleme[o.kisiler[0]]!.z];
          return { x: Math.floor(p[0]), z: Math.floor(p[1]) };
        };
        const o = OL.dostOlayi("filiz", 3, { pitir, cocuk, izgara: iz, isAlani: is });
        const s = son(o);
        durak++;
        // Durak iş alanına YALNIZ başka durak yoksa düşer (yoksa Pıtırcık uzakta, yerinde konuşurdu): iş alanı dışındaki her
        // aday ya çocuğun dibinde ya da yolsuz.
        if (is(s.x, s.z)) {
          for (const [dx, dz] of OL.DOST_DURAK_ADAYLARI) {
            const a = { x: cocuk.x + dx, z: cocuk.z + dz };
            if (is(Math.floor(a.x), Math.floor(a.z)) || Math.hypot(dx, dz) < OL.OLAY_COCUK_PAYI) continue;
            expect(OL.izgaraYolBul(iz, pitir, a, cocuk), `${ad}: çocuk (${cocuk.x}, ${cocuk.z}) → durak ${s.x},${s.z} iş alanında, ${a.x},${a.z} varken`).toBeNull();
          }
        }
        const o2 = OL.dostOlayi("filiz", 3, { pitir, cocuk, izgara: iz });
        const s2 = son(o2);
        if (is(s2.x, s2.z)) isteDurakIsAlanisiz++;
      }
    }
    expect(durak).toBeGreaterThan(100);
    // Bekçi boş değil: iş alanı süzgeci olmasa duraklar tarlaya/çalıya düşerdi.
    expect(isteDurakIsAlanisiz).toBeGreaterThan(0);
  });
});

describe("🌿 sabit yerin (Tüccar, dükkân, sandık, pano…) dibinde çalı ve ot yok", () => {
  /** Yerin dokunma alanına (sık örnekle) değen kareler — yerDibiMi'den bağımsız hesap. */
  const dibKareleri = (tur: SabitYerTur): Array<{ x: number; z: number }> => {
    const a = SABIT_YER_ALANLARI[tur];
    const [x0, x1, z0, z1] = "daire" in a
      ? [a.daire.x - a.daire.r, a.daire.x + a.daire.r, a.daire.z - a.daire.r, a.daire.z + a.daire.r]
      : [a.dik.x0, a.dik.x1, a.dik.z0, a.dik.z1];
    const s = new Map<string, { x: number; z: number }>();
    for (let x = x0; x <= x1; x += 0.02) for (let z = z0; z <= z1; z += 0.02) {
      if (sabitYerAlaninda(tur, x, z)) s.set(`${Math.floor(x)},${Math.floor(z)}`, { x: Math.floor(x), z: Math.floor(z) });
    }
    return [...s.values()];
  };
  const TURLER = Object.keys(SABIT_YER_ALANLARI) as SabitYerTur[];
  const DIB = TURLER.flatMap((tur) => dibKareleri(tur).map((k) => ({ ...k, tur })));

  it("tüccarın dibinde dağılım çalı/ot koyuyor (bekçi boş değil) ama görünür yabani yok; öbür yerlerde de", () => {
    const tuccarHam = dibKareleri("tuccar").filter((k) => AZ.yabaniTur(k.x, k.z) !== null);
    expect(tuccarHam.length, "tüccarın dibinde dağılımdan gelen yabani").toBeGreaterThan(0);
    for (const { ad, d } of DURUMLAR) {
      for (const k of DIB) expect(AZ.yabaniSimdi(d, k.x, k.z), `${ad}: ${k.tur} dibi ${k.x},${k.z}`).toBeNull();
    }
  });

  it("eski kayıtta orada çıkmış ot da görünmez ve iş alanı sayılmaz (Pıtırcık durabilir, bakış tezgâha gider)", () => {
    const d = M.yeniDurum();
    for (const k of DIB) d.ot[`${k.x},${k.z}`] = 1;
    for (const k of DIB) {
      expect(AZ.yabaniSimdi(d, k.x, k.z), `${k.tur} ${k.x},${k.z}`).toBeNull();
      expect(AZ.yabaniVarMi(d, k.x, k.z)).toBe(false);
    }
  });

  it("geceler boyunca yeni ot hiçbir sabit yerin dibine yazılmaz (bütün aday kareler sırayla dolar)", () => {
    const d = M.yeniDurum();
    const dib = new Set(DIB.map((k) => `${k.x},${k.z}`));
    const cikan = new Set<string>();
    for (let g = 0; g < 40; g++) {
      d.gun++;
      for (const a of AZ.otGece(d, () => 0)) {
        cikan.add(a);
        expect(dib.has(a), `gün ${d.gun}: ${a} yerin dibinde`).toBe(false);
        delete d.ot[a];
        d.temizGun[a] = d.gun;   // yeni temizlendi: 10 gün aday olmaz, sıra öbür karelere geçer
      }
    }
    expect(cikan.size).toBeGreaterThan(300);
  });
});
