// 🌲 Kelime Çiftliği — FISILTI ORMANI (saf kurallar; React/three yok).
//
// Paket H (`docs/ciftlik-arastirma-2.md` §6): Köy Sepetleri'nin Tarla Odası bitince açılan yeni
// harita. Kullanıcının asıl şikâyeti "yapacak bir şey yok"tu; eleştirilerin ortak dersi de
// "büyük dünya ama yeni mekanik yok" (Slime Rancher 2). Bu yüzden orman YENİ BİR ŞEY yaptırır:
// GÖZLEM. Hayvanlar ürkek — yanına gelip DURAN çocuğa kendini gösterir, üstüne koşana kaçar.
//
// ⚠️ CEZA YOK: kaçan hayvan yalnız birkaç kare öteye zıplar ve en çok `KACIS_AZAMI` kez kaçar —
// sonra yerinde kalır; yani her çocuk her hayvanı sonunda görür (klavyeyle ya da dokunarak
// oynayan, "yavaş yürüyemeyen" çocuk dahil).
// ⚠️ Kelimeler yalnız KAYITLI olanlar (fox · rabbit · bear · bird · owl · mushroom · flower);
// geyik/sincap gibi kaydı olmayan hayvan sessiz kalacağı için eklenmedi (`docs/ses-uretimi.md`).
// ⚠️ GÖRÜNÜRLÜK: kamera güneyden bakar, ağaç tacı kuzeyini örter (çiftlik haritasındaki kural).
// Orman ağaçları bu yüzden KISA (3 blok) ve hayvan/toplama yerinin iki kare güneyinde ağaç olmaz.
import { tohumluRastgele } from "./_ciftlikHarita";

export const ORMAN = { x0: 600, z0: 200, gen: 16, uzun: 18 };
/** Adadaki giriş: batı kıyısında küçük ahşap köprü (kare). Önünde durup bakınca düğme çıkar. */
export const ORMAN_KAPISI = { x: 2, z: 13 };
/** Ormandaki ilk kare (güney, ortada). Güney kenarından çıkan adaya döner. */
export const ORMAN_GIRIS = { x: 7, z: 17 };
/** Güney kenarındaki çıkış açıklığı (yerel x aralığı). */
export const ORMAN_CIKIS = { x0: 5, x1: 10 };
/** Bilge Baykuş'un yaşlı ağacı (2×2 gövde) ve önündeki kare. */
export const BAYKUS_AGACI = { x: 7, z: 1 };
export const BAYKUS_ONU = { x: 8, z: 3.9 };
/** Ormanın derini: kuzeybatıda kayalık ağız (Gölge Mağarası / Ateşböceği Korusu). */
export const DERIN_AGZI = { x0: 1, x1: 2, z: 0 };
export const DERIN_ONU = { x: 2, z: 1.9 };
/** Taş Bahçesi'nin taş kemeri (kuzeydoğu, Paket L) ve önündeki kare. */
export const BAHCE_KEMERI = { x0: 13, x1: 14, z: 0 };
export const BAHCE_ONU = { x: 14, z: 1.9 };

export type OrmanHayvanId = "tilki" | "tavsan" | "ayi" | "kus";
export const ORMAN_HAYVAN_SIRASI: OrmanHayvanId[] = ["tilki", "tavsan", "ayi", "kus"];
export const ORMAN_HAYVANLARI: Record<OrmanHayvanId | "baykus", { ikon: string; ad: string; adEn: string }> = {
  tilki: { ikon: "🦊", ad: "Tilki", adEn: "Fox" },
  tavsan: { ikon: "🐰", ad: "Tavşan", adEn: "Rabbit" },
  ayi: { ikon: "🐻", ad: "Ayı", adEn: "Bear" },
  kus: { ikon: "🐦", ad: "Kuş", adEn: "Bird" },
  baykus: { ikon: "🦉", ad: "Bilge Baykuş", adEn: "Wise Owl" },
};
/** Bir günde ormanda kaç hayvan gezer (4 türden). Baykuş hep ağacında. */
export const GUNLUK_HAYVAN = 3;
/** Hayvan en çok kaç kez kaçar (sonra yerinde kalır — ceza yok). */
export const KACIS_AZAMI = 2;
/** Gözlem kuralı: bu yakınlıkta (blok) ve bu yavaşlıkta (`hizOran`) bu süre durmak "gördün" demek. */
export const GOZLEM = { yakin: 2.4, durgun: 0.15, sure: 0.7, kacYakin: 1.05, kacHiz: 0.5 };

export type OrmanToplamaTur = "mantar" | "cicek" | "kozalak";
export const ORMAN_TOPLAMA: Record<OrmanToplamaTur, { ikon: string; ad: string; adEn: string; sayi: number }> = {
  mantar: { ikon: "🍄", ad: "Mantar", adEn: "Mushroom", sayi: 4 },
  cicek: { ikon: "🌼", ad: "Orman çiçeği", adEn: "Forest flower", sayi: 3 },
  kozalak: { ikon: "✨", ad: "Altın kozalak", adEn: "Golden pine cone", sayi: 1 },
};
/** Ödüller (keşif dili; ilk çiftliği kısaltmasın diye küçük — bkz. "oyun UZADI" bekçisi). */
export const ORMAN_ODUL = { yeniHayvan: 15, hayvan: 5, cicek: 4, kozalak: 25, baykusDogru: 20, baykusYanlis: 5, baykusSorusuz: 10 };

/** 0 boş · 1 ağaç · 2 çalı · 3 yaşlı ağaç (baykuş) · 4 kaya (derin ağzı) · 5 taş kemer (Taş Bahçesi). */
export type OrmanHucre = 0 | 1 | 2 | 3 | 4 | 5;
export interface Orman {
  gun: number;
  hucre: Uint8Array;
  hayvanlar: Array<{ id: OrmanHayvanId; x: number; z: number }>;
  toplama: Array<{ tur: OrmanToplamaTur; x: number; z: number }>;
}
export const oix = (x: number, z: number) => z * ORMAN.gen + x;
export const ormandaMi = (x: number, z: number) => x >= 0 && z >= 0 && x < ORMAN.gen && z < ORMAN.uzun;
export const ormanGecer = (o: Orman, x: number, z: number) => ormandaMi(x, z) && o.hucre[oix(x, z)] === 0;
/** Kamera bu karenin üstünü görür mü: iki kare güneyinde ağaç (kısa olsa da) yok. */
export function ormanGorunur(o: Orman, x: number, z: number): boolean {
  for (let dz = 1; dz <= 2; dz++) {
    const zz = z + dz;
    if (ormandaMi(x, zz)) { const h = o.hucre[oix(x, zz)]; if (h === 1 || h === 3) return false; }
  }
  return true;
}

/** Girişten bütün yürünür karelere BFS uzaklığı (-1: ulaşılmaz). */
export function ormanUzaklik(o: Orman, bx = ORMAN_GIRIS.x, bz = ORMAN_GIRIS.z): Int16Array {
  const { gen, uzun } = ORMAN;
  const u = new Int16Array(gen * uzun).fill(-1);
  if (!ormanGecer(o, bx, bz)) return u;
  const q = [oix(bx, bz)];
  u[q[0]] = 0;
  for (let h = 0; h < q.length; h++) {
    const c = q[h], x = c % gen, z = Math.floor(c / gen);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      if (!ormanGecer(o, nx, nz)) continue;
      const n = oix(nx, nz);
      if (u[n] >= 0) continue;
      u[n] = u[c] + 1;
      q.push(n);
    }
  }
  return u;
}

/** Ağaçsız kalması gereken kareler: giriş yolu, baykuşun önü, derin ağzının önü. */
function ayrilmis(x: number, z: number): boolean {
  if (x >= ORMAN_CIKIS.x0 && x <= ORMAN_CIKIS.x1 && z >= ORMAN.uzun - 3) return true;
  if (x >= BAYKUS_AGACI.x - 2 && x <= BAYKUS_AGACI.x + 3 && z >= 3 && z <= 5) return true;   // baykuşun önü (iki kare güneyi de açık → görünür)
  if (x >= 0 && x <= 4 && z >= 1 && z <= 3) return true;                                      // derin ağzının önü
  if (x >= 11 && x <= 15 && z >= 1 && z <= 3) return true;                                    // taş kemerin önü
  return false;
}

/**
 * Günün ormanı (gün tohumuyla — aynı gün aynı orman, ertesi gün yenisi).
 * ⚠️ Her ağaç tek tek eklenir ve bütün açık kareler girişten ulaşılır KALMIYORSA geri alınır;
 * yani ağaçlar asla bir köşeyi kapatmaz (bekçi 200 günde sınar).
 */
/**
 * 🌀 ORMAN LABİRENTİ YAŞLA ZORLAŞIR (kullanıcı, 24 Kasım 2026: *"biraz labirent gibi. Olsun, çıkmaya çalıştığı. Küçüğe
 * kolay, büyük yaştakine zor olacak şekilde"*): aday karelerin kaçı çalıya dönmeyi DENER. Küçükte orman açık (yol
 * kısa, her yer görünür), büyükte sık (kıvrılan dar koridorlar, baykuşa ve kozalağa uzun yol). Her çalı yine bütün açık
 * kareler girişten ulaşılır kalıyorsa konur: hiçbir yaşta kapalı köşe yok. Yaş bilinmiyorsa eski sıklık (0,36).
 */
export function ormanSikligi(yas: number | null | undefined): number {
  if (!yas) return 0.36;
  if (yas <= 4) return 0.2;
  if (yas <= 6) return 0.32;
  if (yas <= 8) return 0.48;
  return 0.62;
}
export function ormanUret(gun: number, yas?: number | null): Orman {
  const siklik = ormanSikligi(yas);
  const { gen, uzun } = ORMAN;
  const r = tohumluRastgele(gun * 7919 + 4243);
  const hucre = new Uint8Array(gen * uzun);
  for (let x = BAYKUS_AGACI.x; x <= BAYKUS_AGACI.x + 1; x++) for (let z = BAYKUS_AGACI.z; z <= BAYKUS_AGACI.z + 1; z++) hucre[oix(x, z)] = 3;
  for (let x = DERIN_AGZI.x0; x <= DERIN_AGZI.x1; x++) hucre[oix(x, DERIN_AGZI.z)] = 4;
  for (let x = BAHCE_KEMERI.x0; x <= BAHCE_KEMERI.x1; x++) hucre[oix(x, BAHCE_KEMERI.z)] = 5;
  const o: Orman = { gun, hucre, hayvanlar: [], toplama: [] };
  const acikSayisi = () => { let n = 0; for (const h of hucre) if (h === 0) n++; return n; };
  // Aday kareler karışık sırayla; yoğunluk yaşa göre (`ormanSikligi`).
  const adaylar: number[] = [];
  for (let z = 0; z < uzun; z++) for (let x = 0; x < gen; x++) if (hucre[oix(x, z)] === 0 && !ayrilmis(x, z)) adaylar.push(oix(x, z));
  for (let i = adaylar.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [adaylar[i], adaylar[j]] = [adaylar[j], adaylar[i]]; }
  let acik = acikSayisi();
  for (const c of adaylar) {
    if (r() > siklik) continue;
    hucre[c] = r() < 0.3 ? 2 : 1;
    const u = ormanUzaklik(o);
    let ulasan = 0;
    for (const v of u) if (v >= 0) ulasan++;
    if (ulasan !== acik - 1) hucre[c] = 0;
    else acik--;
  }
  // Yerleşim: girişten uzak, görünür, birbirinden ayrık kareler.
  const u = ormanUzaklik(o);
  const dolu = new Set<number>();
  const sec = (uygun: (x: number, z: number) => boolean, ayrik: number): { x: number; z: number } | null => {
    const liste: number[] = [];
    for (let z = 0; z < uzun; z++) for (let x = 0; x < gen; x++) {
      const c = oix(x, z);
      if (u[c] < 0 || dolu.has(c) || ayrilmis(x, z) || !ormanGorunur(o, x, z) || !uygun(x, z)) continue;
      let yakin = false;
      for (const d of dolu) if (Math.abs((d % gen) - x) + Math.abs(Math.floor(d / gen) - z) < ayrik) { yakin = true; break; }
      if (!yakin) liste.push(c);
    }
    if (!liste.length) return null;
    const c = liste[Math.floor(r() * liste.length)];
    dolu.add(c);
    return { x: c % gen, z: Math.floor(c / gen) };
  };
  const agacKomsu = (x: number, z: number) => [[1, 0], [-1, 0], [0, -1]].some(([dx, dz]) => ormandaMi(x + dx, z + dz) && hucre[oix(x + dx, z + dz)] !== 0);
  // Hayvanlar: 4 türden 3'ü, girişten en az 6 adım, bir ağaç/çalının yanında (saklanır).
  const turler = [...ORMAN_HAYVAN_SIRASI];
  for (let i = turler.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [turler[i], turler[j]] = [turler[j], turler[i]]; }
  for (const id of turler.slice(0, GUNLUK_HAYVAN)) {
    const p = sec((x, z) => u[oix(x, z)] >= 6 && agacKomsu(x, z), 4) ?? sec((x, z) => u[oix(x, z)] >= 4, 3) ?? sec(() => true, 1);
    if (p) o.hayvanlar.push({ id, ...p });
  }
  for (const tur of ["kozalak", "mantar", "cicek"] as OrmanToplamaTur[]) {
    for (let k = 0; k < ORMAN_TOPLAMA[tur].sayi; k++) {
      const p = tur === "kozalak" ? sec((x, z) => u[oix(x, z)] >= 10, 3) ?? sec(() => true, 2)
        : tur === "mantar" ? sec((x, z) => agacKomsu(x, z), 2) ?? sec(() => true, 1)
        : sec(() => true, 2) ?? sec(() => true, 1);
      if (p) o.toplama.push({ tur, ...p });
    }
  }
  return o;
}

/** Orman kaçış yeri: oyuncudan en az 4 blok uzak, ulaşılır, görünür, başka hayvanın üstünde olmayan kare. */
export function kacisYeri(o: Orman, hx: number, hz: number, oyuncuX: number, oyuncuZ: number, digerleri: Array<{ x: number; z: number }>, r: () => number): { x: number; z: number } | null {
  const u = ormanUzaklik(o);
  const liste: Array<{ x: number; z: number }> = [];
  for (let z = 0; z < ORMAN.uzun; z++) for (let x = 0; x < ORMAN.gen; x++) {
    if (u[oix(x, z)] < 0 || ayrilmis(x, z) || !ormanGorunur(o, x, z)) continue;
    const m = Math.hypot(x + 0.5 - oyuncuX, z + 0.5 - oyuncuZ), mh = Math.hypot(x - hx, z - hz);
    if (m < 4 || mh < 2.5 || mh > 7) continue;
    if (digerleri.some((d) => Math.abs(d.x - x) + Math.abs(d.z - z) < 2)) continue;
    liste.push({ x, z });
  }
  return liste.length ? liste[Math.floor(r() * liste.length)] : null;
}

// ---- günlük durum (kayıtta) -----------------------------------------------------
export interface OrmanDurum {
  gun: number;
  gorulen: OrmanHayvanId[];
  toplanan: number[];
  baykus: boolean;
  kacis: Partial<Record<OrmanHayvanId, number>>;
}
export const yeniOrman = (): OrmanDurum => ({ gun: 0, gorulen: [], toplanan: [], baykus: false, kacis: {} });
export function ormanCoz(v: unknown): OrmanDurum {
  const t = yeniOrman();
  if (!v || typeof v !== "object") return t;
  const o = v as Partial<OrmanDurum>;
  if (typeof o.gun === "number" && o.gun >= 0) t.gun = Math.floor(o.gun);
  if (Array.isArray(o.gorulen)) t.gorulen = [...new Set(o.gorulen.filter((x): x is OrmanHayvanId => ORMAN_HAYVAN_SIRASI.includes(x as OrmanHayvanId)))];
  if (Array.isArray(o.toplanan)) t.toplanan = [...new Set(o.toplanan.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < 16))];
  t.baykus = o.baykus === true;
  if (o.kacis && typeof o.kacis === "object") for (const id of ORMAN_HAYVAN_SIRASI) {
    const n = (o.kacis as Record<string, unknown>)[id];
    if (typeof n === "number" && n > 0) t.kacis[id] = Math.min(KACIS_AZAMI, Math.floor(n));
  }
  return t;
}
/** Gün değiştiyse sıfırla (ormana her gün yeniden bakılır). */
export function ormanBugun(od: OrmanDurum, gun: number): OrmanDurum {
  if (od.gun !== gun) { od.gun = gun; od.gorulen = []; od.toplanan = []; od.baykus = false; od.kacis = {}; }
  return od;
}
