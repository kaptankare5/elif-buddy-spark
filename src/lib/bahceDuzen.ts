// 🕌 Harf Bahçem — ödül eşyaları ve bahçenin düzeni.
//
// Kullanıcı (8 Aralık 2026): "Ödüllerden biri de cami olsun. Çeşitlendir: bank, ağaç, kaldırım ya da taşlı yol.
// Yerlerini de değiştirebilsin. Ama hiç uğraşmak istemiyorsa da güzel olacak şekilde yerleşsin."
//
// ⚠️ İKİ KATMAN: (1) HANGİ eşyanın açıldığı SRS'ten TÜRETİLİR (ustalaşılan harf sayısı + biten konular) —
// ayrı bir "kazanılan ödül" kaydı YOK, desenkron olamaz. (2) Eşyanın YERİ: her eşyanın elle tasarlanmış bir
// varsayılan yeri var; çocuk taşırsa YALNIZ taşıdığı eşyanın yeri kaydedilir. Hiç dokunmayan çocuk tasarlanmış
// düzeni görür (cami arkada, yol Mim'den camiye, şadırvan avluda, banklar yol kenarında).
// ⚠️ Düzen bir SÜS kaydıdır: seviye, kilit, seri — hiçbir ölçüme dokunmaz. Anahtar öğrenciye özel.
import { getActiveStudentScope } from "@/data/srs";

export type EsyaTur =
  | "yol" | "meydan" | "bank" | "fener" | "meyve" | "sadirvan" | "cami" | "selvi" | "cardak" | "havuz" | "agac";

/** Eşya: konumu blok cinsinden (adacığın ortası 0,0), `don` 90° adım. */
export interface Esya { id: string; tur: EsyaTur; x: number; z: number; don: number; hue?: number; seed?: number }

/** Taban izi (blok): x yönünde `w`, z yönünde `d` (dönmemiş hâli). `duz` eşyanın üstünden yürünür. */
export const IZ: Record<EsyaTur, { w: number; d: number; duz?: boolean }> = {
  yol: { w: 1.6, d: 3, duz: true },
  meydan: { w: 10, d: 4.5, duz: true },
  bank: { w: 2, d: 0.9 },
  fener: { w: 0.6, d: 0.6 },
  meyve: { w: 1.6, d: 1.6 },
  sadirvan: { w: 2.6, d: 2.6 },
  cami: { w: 8, d: 7 },
  selvi: { w: 1, d: 1 },
  cardak: { w: 3, d: 3 },
  havuz: { w: 4, d: 3 },
  agac: { w: 1.6, d: 1.6 },
};

export const ESYA_AD: Record<EsyaTur, string> = {
  yol: "Taşlı yol", meydan: "Kaldırım", bank: "Bank", fener: "Fener", meyve: "Elma ağacı", sadirvan: "Şadırvan",
  cami: "Cami", selvi: "Selvi", cardak: "Çardak", havuz: "Havuz", agac: "Konu ağacı",
};

type Yer = Omit<Esya, "hue" | "seed">;
const y = (id: string, tur: EsyaTur, x: number, z: number, don = 0): Yer => ({ id, tur, x, z, don });

/**
 * Ödül merdiveni: `esik` ustalaşılan (L4) harf sayısı. Cami 28'de — 28 harfin hepsi kadar çiçek.
 * Varsayılan yerler elle tasarlandı: -z ön (kapı), +z arka (cami). Bkz. `bahceDuzen.test.ts` (çakışma yok).
 */
export const ODULLER: Array<{ esik: number; ad: string; esyalar: Yer[] }> = [
  { esik: 2, ad: "Taşlı yol", esyalar: [y("yol-1", "yol", 0, -3), y("yol-2", "yol", 0, -6), y("yol-3", "yol", 0, 3)] },
  { esik: 5, ad: "Bank", esyalar: [y("bank-1", "bank", -2.1, -5, 3)] },
  { esik: 8, ad: "Fenerler", esyalar: [y("fener-1", "fener", 1.6, -3.2), y("fener-2", "fener", -1.6, -9.5)] },
  { esik: 12, ad: "Elma ağacı", esyalar: [y("meyve-1", "meyve", -8, -8)] },
  { esik: 16, ad: "Yolun devamı", esyalar: [y("yol-4", "yol", 0, -9), y("yol-5", "yol", 0, -12), y("bank-2", "bank", 2.1, -10, 1)] },
  { esik: 22, ad: "Şadırvan", esyalar: [y("sadirvan", "sadirvan", 0, 5.2)] },
  { esik: 28, ad: "Cami", esyalar: [y("cami", "cami", 0, 11)] },
  { esik: 40, ad: "Selviler", esyalar: [y("selvi-1", "selvi", -6, 11.5), y("selvi-2", "selvi", 6, 11.5)] },
  { esik: 55, ad: "Kaldırım", esyalar: [y("meydan", "meydan", 0, 5.2)] },
  { esik: 75, ad: "Çardak", esyalar: [y("cardak", "cardak", 9, -9.5)] },
  { esik: 100, ad: "Havuz", esyalar: [y("havuz", "havuz", -9, 0.5)] },
  { esik: 130, ad: "Avlu fenerleri", esyalar: [y("fener-3", "fener", -5.6, 7.2), y("fener-4", "fener", 5.6, 7.2), y("bank-3", "bank", -3.6, 3.4, 3)] },
  { esik: 170, ad: "İkinci elma ağacı", esyalar: [y("meyve-2", "meyve", 8.5, -2.5)] },
];

/** Biten konu ağaçlarının varsayılan yerleri (konu sırasıyla): çitin iç çevresi, yoldan ve camiden uzak. */
export const AGAC_YERI: Array<[number, number]> = [
  [-12.5, -12.5], [12.5, -12.5], [-13, -4.5], [13, 3], [-12.5, 9], [12.5, 9.5], [-9.5, 13.2], [9.5, 13.2], [-5.5, -13], [5.5, -13],
];

/** Adacık sınırı (blok): eşya taban izi bunun içinde kalır. Ortadaki kare Mim'in doğduğu yer, boş kalır. */
export const ALAN = 14.6, ORTA = 1.5;

export interface BahceDurum { mastered: number; trees: Array<{ hue: number; seed: number; konu: number }> }

/** Açılmış eşyalar, varsayılan yerlerinde (kayıtlı düzen uygulanmadan). */
export function acikEsyalar(d: BahceDurum): Esya[] {
  const out: Esya[] = [];
  for (const o of ODULLER) if (d.mastered >= o.esik) for (const e of o.esyalar) out.push({ ...e });
  for (const t of d.trees) {
    const [x, z] = AGAC_YERI[t.konu % AGAC_YERI.length];
    out.push({ id: `agac-${t.konu}`, tur: "agac", x, z, don: 0, hue: t.hue, seed: t.seed });
  }
  return out;
}

/** Sıradaki ödül (yoksa null) ve ona kalan çiçek sayısı. */
export function siradakiOdul(mastered: number): { ad: string; kalan: number; esik: number } | null {
  const o = ODULLER.find((o) => o.esik > mastered);
  return o ? { ad: o.ad, kalan: o.esik - mastered, esik: o.esik } : null;
}

// ---- Taban izi ve çakışma (sahne ile test aynı kuralı kullanır) ----
export interface Kutu { x0: number; x1: number; z0: number; z1: number }
export function izKutusu(e: Pick<Esya, "tur" | "x" | "z" | "don">): Kutu {
  const iz = IZ[e.tur], yan = e.don % 2 === 1;
  const w = (yan ? iz.d : iz.w) / 2, d = (yan ? iz.w : iz.d) / 2;
  return { x0: e.x - w, x1: e.x + w, z0: e.z - d, z1: e.z + d };
}
const kesisir = (a: Kutu, b: Kutu, pay = 0) => a.x0 < b.x1 + pay && b.x0 < a.x1 + pay && a.z0 < b.z1 + pay && b.z0 < a.z1 + pay;

/**
 * Eşya bu yerde durabilir mi: adacığın içinde, Mim'in ortasının dışında ve başka bir KATI eşyayla çakışmadan.
 * Düz eşyalar (yol, kaldırım) her şeyin altına girebilir — bank kaldırımın üstünde durur.
 */
export function yerUygun(e: Esya, digerleri: Esya[]): boolean {
  const k = izKutusu(e);
  if (k.x0 < -ALAN || k.x1 > ALAN || k.z0 < -ALAN || k.z1 > ALAN) return false;
  if (IZ[e.tur].duz) return true;
  if (kesisir(k, { x0: -ORTA, x1: ORTA, z0: -ORTA, z1: ORTA })) return false;
  return digerleri.every((o) => o.id === e.id || IZ[o.tur].duz || !kesisir(k, izKutusu(o), 0.15));
}

// ---- Kayıt: yalnız çocuğun TAŞIDIĞI eşyalar ----
export type Duzen = Record<string, { x: number; z: number; don: number }>;
const KEY = () => {
  const s = getActiveStudentScope();
  return s ? `elifba-bahce-duzen-student-${s}-v1` : "elifba-bahce-duzen-v1";
};
export function duzenOku(): Duzen {
  try { const v = JSON.parse(localStorage.getItem(KEY()) || "{}"); return v && typeof v === "object" ? v : {}; } catch { return {}; }
}
export function duzenYaz(d: Duzen) {
  try {
    if (Object.keys(d).length) localStorage.setItem(KEY(), JSON.stringify(d));
    else localStorage.removeItem(KEY());
  } catch { /* depolama dolu/kapalı: düzen bu oturumda kalır */ }
}

/**
 * Kayıtlı yerleri uygular. Kayıtlı yer artık uygun değilse (yeni açılan bir eşya oraya düştüyse) eşya kendi
 * varsayılan yerine döner; o da doluysa taşınmış eşya varsayılanında kalır — iki eşya asla iç içe görünmez.
 */
export function duzenUygula(esyalar: Esya[], duzen: Duzen): Esya[] {
  const out = esyalar.map((e) => ({ ...e }));
  const tasinan = out.filter((e) => duzen[e.id]);
  for (const e of tasinan) Object.assign(e, duzen[e.id]);
  for (const e of tasinan) {
    if (yerUygun(e, out)) continue;
    const ilk = esyalar.find((o) => o.id === e.id)!;
    Object.assign(e, { x: ilk.x, z: ilk.z, don: ilk.don });
  }
  // Varsayılanında durup taşınmış bir eşyayla çakışan (çocuk onun yerine bir şey koymuş): boş bir yer ara.
  for (const e of out) {
    if (duzen[e.id] || yerUygun(e, out)) continue;
    const bos = bosYerBul(e, out);
    if (bos) { e.x = bos.x; e.z = bos.z; }
  }
  return out;
}

/** Eşyanın sığdığı en yakın boş yer (yarım blok ızgarada, içten dışa sarmal arama). */
export function bosYerBul(e: Esya, digerleri: Esya[]): { x: number; z: number } | null {
  for (let r = 0.5; r <= ALAN * 2; r += 0.5) {
    for (let a = 0; a < 16; a++) {
      const x = Math.round((e.x + Math.cos((a / 16) * Math.PI * 2) * r) * 2) / 2;
      const z = Math.round((e.z + Math.sin((a / 16) * Math.PI * 2) * r) * 2) / 2;
      if (yerUygun({ ...e, x, z }, digerleri)) return { x, z };
    }
  }
  return null;
}
