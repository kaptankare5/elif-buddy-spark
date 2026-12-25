/**
 * 🎯 ÖNCE İŞ — davranış bekçisi (kullanıcı, 15 Aralık 2026): *"Marketin yanında çalılar var. Çalıları keseyim diyorum,
 * market açılıyor. … Çiftliği sulamak istiyorum ama Pıtırcığa dokunuyorum. Ama ayrı düğme olsun da istemiyorum."*
 * Oyunun `hedefBul`'u sırayı `bakisHedefiSec`'e bırakır; bekçi AYNI işlevi çağırır ve sonucuna bakar (kaynak metni aranmaz).
 * Sıra: iş YAPAN hedef (ek, sula, topla, çalı/ot/taş kes) > kişi/kapı (canlı) > sabit yer (dükkân, tüccar, pano…) > gri bilgi
 * hâli (bekle, kova boş, tohum yok) > boş çimen işi (çapa). Gri hâl Tüccar'ı ve kapıyı kapatmaz (denetçi, 15 Aralık 2026).
 */
import { describe, it, expect } from "vitest";
import { bakisHedefiSec, gercekIsMi, sabitYerAlaninda, SABIT_YER_ALANLARI, type SabitYerTur } from "@/pages/games/_ciftlikHedefSec";
import * as M from "@/pages/games/_ciftlikMantik";
import * as HR from "@/pages/games/_ciftlikHarita";
import * as AZ from "@/pages/games/_ciftlikArazi";

type Sinif = "is" | "canli" | "yer" | "gri" | "capa";
const SIRA: Sinif[] = ["is", "canli", "yer", "gri", "capa"];

/** Verilen sınıflar bakışta var; her sınıf kendi adını döndürür; çağrılanlar kaydedilir. */
function sec(var_: ReadonlySet<Sinif>) {
  const cagrilan: Sinif[] = [];
  const k = (s: Sinif) => () => { cagrilan.push(s); return var_.has(s) ? s : null; };
  const h = bakisHedefiSec<Sinif>({ is: k("is"), canli: k("canli"), yer: k("yer"), gri: k("gri"), capa: k("capa") });
  return { h, cagrilan };
}
/** Bütün alt kümeler. */
const altKumeler = (): Sinif[][] => Array.from({ length: 1 << SIRA.length }, (_, m) => SIRA.filter((_, i) => m & (1 << i)));

describe("🎯 dokunuşun hedefi: önce iş", () => {
  it("her birleşimde kazanan, var olanlar içinde sıradaki ilk sınıftır (iş > kişi > yer > gri > çapa); hiçbiri yoksa null", () => {
    for (const ks of altKumeler()) {
      const { h } = sec(new Set(ks));
      const bekle = SIRA.find((s) => ks.includes(s)) ?? null;
      expect(h, `bakışta: [${ks.join(", ")}]`).toBe(bekle);
    }
  });

  it("ikili karşılaştırmalar: iş kişiyi, iş tezgâhı, kişi tezgâhı; kişi ve tezgâh gri hâli; her biri boş çimen işini yener", () => {
    const ikili: Array<[Sinif, Sinif]> = [
      ["is", "canli"], ["is", "yer"], ["is", "capa"], ["canli", "yer"], ["canli", "capa"], ["yer", "capa"],
      ["canli", "gri"], ["yer", "gri"], ["gri", "capa"],
    ];
    for (const [ust, alt] of ikili) expect(sec(new Set([ust, alt])).h, `${ust} ile ${alt}`).toBe(ust);
  });

  it("kullanıcının iki durumu: çalı + market → çalı; tarla + Pıtırcık → tarla", () => {
    expect(sec(new Set<Sinif>(["is", "yer"])).h).toBe("is");     // çalıyı kesmek isterken dükkân açılmaz
    expect(sec(new Set<Sinif>(["is", "canli"])).h).toBe("is");   // sulamak isterken Pıtırcık açılmaz
  });

  it("ayrı düğme yok: kişi TEK başınayken (önünde iş yok) yine seçilir; tezgâh tek başınayken de", () => {
    expect(sec(new Set<Sinif>(["canli"])).h).toBe("canli");
    expect(sec(new Set<Sinif>(["canli", "yer", "capa"])).h).toBe("canli");
    expect(sec(new Set<Sinif>(["yer"])).h).toBe("yer");
    expect(sec(new Set<Sinif>(["yer", "capa"])).h).toBe("yer");
    expect(sec(new Set<Sinif>(["capa"])).h).toBe("capa");
    expect(sec(new Set<Sinif>()).h).toBeNull();
  });

  it("kazanan bulununca sonraki sınıflar hesaplanmaz (pahalı yakın kare taraması boşuna koşmaz)", () => {
    for (const ks of altKumeler()) {
      const { h, cagrilan } = sec(new Set(ks));
      const n = h === null ? SIRA.length : SIRA.indexOf(h) + 1;
      expect(cagrilan, `[${ks.join(", ")}]`).toEqual(SIRA.slice(0, n));
    }
  });

  it("gerçek iş = iş YAPAN tarla hâli (ek, sula, hasat, fıskiye, çimen); gri bilgi hâli ve boş çimeni çapalamak iş sayılmaz", () => {
    const tum: M.KareEylemi[] = ["capala", "ek", "sula", "hasat", "bekle", "tohumYok", "kovaBos", "fiskiye", "fiskiyeVar", "tarlaDolu", "cimen"];
    const isYapan = new Set<M.KareEylemi>(["ek", "sula", "hasat", "fiskiye", "cimen"]);
    for (const e of tum) expect(gercekIsMi(e), e).toBe(isYapan.has(e));
    expect(gercekIsMi(null)).toBe(false);
  });

  it("gerçek durumda: sürülmüş/ekili tarla karesi gerçek iştir, boş çimen değildir; tarlanın kenarındaki Pıtırcık işi bölmez", () => {
    const d = M.yeniDurum();
    const t = HR.ILK_TARLA_YERI;
    // Boş çimen: iş değil (Pıtırcık/kapı/tezgâh önce gelir).
    expect(M.kareEylemi(d, t.x, t.z, null)).toBe("capala");
    expect(gercekIsMi(M.kareEylemi(d, t.x, t.z, null))).toBe(false);
    // Çapalanınca, ekilince: her hâli iş.
    expect(M.capala(d, t.x, t.z)).toBe(true);
    expect(gercekIsMi(M.kareEylemi(d, t.x, t.z, "havuc"))).toBe(true);    // ek
    expect(M.ek(d, t.x, t.z, "havuc")).toBe(true);
    expect(gercekIsMi(M.kareEylemi(d, t.x, t.z, null))).toBe(true);       // sula
    // Oyunun sırası: işin sınıfı gerçek işse, Pıtırcık ve tezgâh hesaba bile girmeden iş seçilir.
    const e = M.kareEylemi(d, t.x, t.z, null);
    let pitirSoruldu = false;
    const h = bakisHedefiSec<string>({
      is: () => (gercekIsMi(e) ? `kare:${e}` : null),
      canli: () => { pitirSoruldu = true; return "pitir"; },
      yer: () => "tuccar",
      gri: () => null,
      capa: () => null,
    });
    expect(h).toBe("kare:sula");
    expect(pitirSoruldu).toBe(false);
  });

  it("sabit yerin dokunma alanındaki her bakış noktasının karesinde çalı/ot yok (bakış hem çalıya hem tezgâha düşmez)", () => {
    const d = M.yeniDurum();
    let nokta = 0;
    for (const tur of Object.keys(SABIT_YER_ALANLARI) as SabitYerTur[]) {
      const a = SABIT_YER_ALANLARI[tur];
      const [x0, x1, z0, z1] = "daire" in a
        ? [a.daire.x - a.daire.r, a.daire.x + a.daire.r, a.daire.z - a.daire.r, a.daire.z + a.daire.r]
        : [a.dik.x0, a.dik.x1, a.dik.z0, a.dik.z1];
      for (let x = x0; x <= x1; x += 0.05) for (let z = z0; z <= z1; z += 0.05) {
        if (!sabitYerAlaninda(tur, x, z)) continue;
        nokta++;
        const kx = Math.floor(x), kz = Math.floor(z);
        expect(AZ.yabaniSimdi(d, kx, kz), `${tur} alanı (${x.toFixed(2)}, ${z.toFixed(2)}) → kare ${kx},${kz}`).toBeNull();
      }
    }
    expect(nokta).toBeGreaterThan(1000);
  });
});
