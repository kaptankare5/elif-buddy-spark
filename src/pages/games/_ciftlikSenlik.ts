// 🎪 Kelime Çiftliği — ŞENLİK OYUNLARI (saf kurallar; React/three yok).
//
// Paket E (docs/ciftlik-icerik-plani.md §5): her mevsimin 7. günü meydanda üç
// tezgâh kurulur. Biri o mevsimin oyunu (kaşıkta yumurta · çuval yarışı · mısır
// labirenti · kardan adam), ikisi her şenlikte: ürün sergisi ve soru tezgâhı.
// Her oyun şenlik başına bir kez oynanır; HERKES madalya alır (🥇🥈🥉 — ceza yok),
// madalya yalnız ödülün büyüklüğünü belirler.
import { tohumluRastgele, yurunurMu, blokAl, BL, TARLA_ALANLARI, NOKTALAR, PITIR_IDLERI, type Harita } from "./_ciftlikHarita";
import type { CiftlikDurum, Mevsim } from "./_ciftlikMantik";

export type SenlikOyunId = "kasik" | "cuval" | "labirent" | "kardan" | "sergi" | "soru";
export type Derece = 1 | 2 | 3;
export const SENLIK_OYUNLARI: Record<Mevsim, [SenlikOyunId, SenlikOyunId, SenlikOyunId]> = {
  0: ["kasik", "sergi", "soru"],
  1: ["cuval", "sergi", "soru"],
  2: ["labirent", "sergi", "soru"],
  3: ["kardan", "sergi", "soru"],
};
export const OYUN_BILGI: Record<SenlikOyunId, { ad: string; adEn: string; ikon: string; ipucu: string; ipucuEn: string }> = {
  kasik: { ad: "Kaşıkta yumurta", adEn: "Egg and spoon race", ikon: "🥄", ipucu: "Bitişe yürü — hızlanırsan yumurta sallanır!", ipucuEn: "Walk to the finish — if you go fast, the egg shakes!" },
  cuval: { ad: "Çuval yarışı", adEn: "Sack race", ikon: "🦘", ipucu: "Düğmeye ritimle bas: zıpla, zıpla!", ipucuEn: "Press the button to the beat: jump, jump!" },
  labirent: { ad: "Mısır labirenti", adEn: "Corn maze", ikon: "🌽", ipucu: "Çıkışı bul, yoldaki kapılarda soruyu bil", ipucuEn: "Find the way out, answer the question at the gates on the road" },
  kardan: { ad: "Kardan adam", adEn: "Snowman", ikon: "⛄", ipucu: "Kar toplarını yuvarla, kaideye üst üste koy", ipucuEn: "Roll the snowballs and put them on top of each other on the base" },
  sergi: { ad: "Ürün sergisi", adEn: "Crop show", ikon: "🏅", ipucu: "Sepetindeki en güzel ürünü göster", ipucuEn: "Show the best crop in your basket" },
  soru: { ad: "Soru tezgâhı", adEn: "Question stall", ikon: "❓", ipucu: "Üç soru, her doğruya altın", ipucuEn: "Three questions, gold for every right answer" },
};
export const MADALYA: Record<Derece, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };
export const DERECE_ODUL: Record<Derece, number> = { 1: 60, 2: 40, 3: 25 };

/** Meydandaki tezgâhlar (oyunlar sırasıyla) — yolu kesmez, önünden yaklaşılır. */
export const TEZGAHLAR: Array<{ x: number; z: number }> = [{ x: 23, z: 11 }, { x: 32, z: 11 }, { x: 36, z: 12 }];
/** Yarış parkuru (kaşık + çuval): batıdan doğuya, bayrak direklerinin (z 12.85 · 14.15) arasında. */
export const PARKUR = { z: 13.5, bas: 21.5, bit: 35.2 };
/** Şenlik süsü: yol boyunca bayraklı direkler (x, z); bayrak direğin doğusuna 0,5 blok uzanır. Sahne bunları çizer. */
export const SENLIK_DIREKLERI: ReadonlyArray<{ x: number; z: number }> = Array.from({ length: 9 }, (_, i) => 9 + i * 3).flatMap((x) => [{ x, z: 12.85 }, { x, z: 14.15 }]);
/** Yerdeki yüksek bir şeyin kutusu (blok): x/z aralığı ve boyu. */
export interface YerKutusu { x0: number; x1: number; z0: number; z1: number; h: number }
/**
 * Şenlik meydanında yüksek duran şeyler (kamera güneyden bakar, yüksek şey KUZEYİNİ örter): bayraklı direkler, yarışın
 * başlangıç/bitiş kapıları, tezgâhlar (tente), kardan kaidesi. Kartopu'nun indiği yer bunların arkasında kalmasın
 * (`canlanmaInisi`). Ölçüler sahnenin çizdiğiyle aynı.
 */
export function senlikYuksekleri(): YerKutusu[] {
  const out: YerKutusu[] = [];
  for (const d of SENLIK_DIREKLERI) out.push({ x0: d.x - 0.06, x1: d.x + 0.5, z0: d.z - 0.06, z1: d.z + 0.06, h: 1.6 });
  for (const x of [PARKUR.bas, PARKUR.bit]) out.push({ x0: x - 0.06, x1: x + 0.06, z0: PARKUR.z - 0.75, z1: PARKUR.z + 0.75, h: 2.0 });
  for (const t of TEZGAHLAR) out.push({ x0: t.x - 0.2, x1: t.x + 1.2, z0: t.z - 0.2, z1: t.z + 1.2, h: 2.5 });
  out.push({ x0: KARDAN.kaide.x - 0.55, x1: KARDAN.kaide.x + 0.55, z0: KARDAN.kaide.z - 0.55, z1: KARDAN.kaide.z + 0.55, h: 0.25 });
  return out;
}
/** Kardan adam kaidesi (kış boyunca meydanda). Topların yeri taramayla seçilir: `kardanTopYerleri`. */
export const KARDAN = { kaide: { x: 21, z: 11 } };
/** Etkileşilen bir yerin dikdörtgeni (blok) ve adı (bekçi mesajı için). */
export interface EtkilesimAlani { x0: number; x1: number; z0: number; z1: number; ad: string }
/**
 * Kardan toplarının uzak durması gereken etkileşim yerleri: tarla bölgesinin EN BÜYÜK hâli (yabani arazi dahil), ev
 * kapısı, sandık, pano, ocak, dükkân ve önü, elma ağacı, şenlik tezgâhları ve önleri. 🏗️ Binalar (kümes, ahır, ağıl,
 * at ahırı) yalnız serbest bölgeye kurulur; topların serbest bölgeye uzaklığını bekçi ayrıca sınar.
 */
export function kardanEtkilesimAlanlari(): EtkilesimAlani[] {
  const T = TARLA_ALANLARI[3], N = NOKTALAR;
  return [
    { x0: T.x0, x1: T.x1 + 1, z0: T.z0, z1: T.z1 + 1, ad: "tarla" },
    ...([["kapı", N.kapi], ["sandık", N.sandik], ["pano", N.pano], ["ocak", N.ocak]] as const)
      .map(([ad, p]) => ({ x0: p.x, x1: p.x + 1, z0: p.z, z1: p.z + 1, ad })),
    { x0: N.dukkan.x0 - 0.4, x1: N.dukkan.x1 + 1.4, z0: N.dukkan.z, z1: N.dukkan.z + 1.8, ad: "dükkân" },
    ...N.elmaAgaclari.map((a) => ({ x0: a.x, x1: a.x + 2, z0: a.z, z1: a.z + 2, ad: "elma ağacı" })),
    ...TEZGAHLAR.map((t) => ({ x0: t.x - 0.2, x1: t.x + 1.2, z0: t.z - 0.2, z1: t.z + 1.8, ad: "tezgâh" })),
  ];
}
/** Noktanın dikdörtgene uzaklığı (içindeyse 0). */
export const alanaUzaklik = (x: number, z: number, r: { x0: number; x1: number; z0: number; z1: number }) =>
  Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));
/** Kardan topu öteki işlerden en az bu kadar uzakta durur (blok). */
export const KARDAN_TOP_PAYI = 2;
/** Top yerinin geçerliliği (oyun ve bekçi aynı kural): yürünür, etkileşim yerlerine ve yürünmez karelere (ağaç, yapı) ≥ pay, ana yol üstünde değil. */
export function kardanTopYeriUygunMu(h: Harita, x: number, z: number): boolean {
  const dyn = { evler: new Set(PITIR_IDLERI), kopru: true };
  if (!yurunurMu(h, dyn, Math.floor(x), Math.floor(z))) return false;
  if (kardanEtkilesimAlanlari().some((r) => alanaUzaklik(x, z, r) < KARDAN_TOP_PAYI)) return false;
  for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
    const tx = Math.floor(x) + dx, tz = Math.floor(z) + dz, m = alanaUzaklik(x, z, { x0: tx, x1: tx + 1, z0: tz, z1: tz + 1 });
    if (m < KARDAN_TOP_PAYI && !yurunurMu(h, dyn, tx, tz)) return false;
    if (m < 0.6 && blokAl(h, tx, 1, tz) === BL.YOL) return false;      // ana yolun üstünde ya da kenarında değil
  }
  return true;
}
const TOP_YERI_ONBELLEK = new WeakMap<Harita, Array<{ x: number; z: number }>>();
/**
 * Üç kar topunun başlangıç yeri (TARAMA; oyun ve bekçi bunu çağırır; harita başına önbellekli): uygun yerler
 * (`kardanTopYeriUygunMu`) arasından kaideden 2–5 blok, kaideye bakan kameranın görüşünde (yanlara 4,5 blok), birbirine
 * ≥ 2,2 blok; kaideye ~3 blok olan önce. (Bağımsız denetim: toplar yolun ortasındaydı, tarla ve ağacın düğmesini çalıyordu.)
 */
export function kardanTopYerleri(h: Harita): Array<{ x: number; z: number }> {
  const hazir = TOP_YERI_ONBELLEK.get(h);
  if (hazir) return hazir;
  const K = KARDAN.kaide, adaylar: Array<{ x: number; z: number; puan: number }> = [];
  for (let z = K.z - 4; z <= K.z + 2.01; z += 0.5) for (let x = K.x - 4.5; x <= K.x + 4.51; x += 0.5) {
    const m = Math.hypot(x - K.x, z - K.z);
    if (m < 2 || m > 5 || !kardanTopYeriUygunMu(h, x, z)) continue;
    adaylar.push({ x, z, puan: Math.abs(m - 3) + Math.abs(x - K.x) * 0.05 });
  }
  adaylar.sort((a, b) => a.puan - b.puan);
  const secilen: Array<{ x: number; z: number }> = [];
  for (const a of adaylar) if (secilen.length < 3 && secilen.every((s) => Math.hypot(s.x - a.x, s.z - a.z) >= 2.2)) secilen.push({ x: a.x, z: a.z });
  TOP_YERI_ONBELLEK.set(h, secilen);
  return secilen;
}

export interface SenlikOyunDurum { gun: number; rozet: Partial<Record<SenlikOyunId, Derece>> }
export const yeniSenlikOyun = (): SenlikOyunDurum => ({ gun: 0, rozet: {} });
export function senlikOyunCoz(v: unknown): SenlikOyunDurum {
  const t = yeniSenlikOyun();
  if (!v || typeof v !== "object") return t;
  const s = { ...t, ...(v as Partial<SenlikOyunDurum>) };
  if (!s.rozet || typeof s.rozet !== "object") s.rozet = {};
  return s;
}

const say = (d: CiftlikDurum, s: string, n = 1) => { d.sayac[s] = (d.sayac[s] ?? 0) + n; };
/** Bu şenlikte bu oyun oynandı mı (rozeti var mı). */
export const oynandiMi = (d: CiftlikDurum, id: SenlikOyunId) => d.senlikOyun.gun === d.gun && d.senlikOyun.rozet[id] !== undefined;

/** Oyun bitti: madalya + altın (şenlik başına bir kez). Altını döndürür (0: zaten oynanmıştı). */
export function senlikOyunBitir(d: CiftlikDurum, id: SenlikOyunId, derece: Derece): number {
  const s = d.senlikOyun;
  if (s.gun !== d.gun) { s.gun = d.gun; s.rozet = {}; }
  if (s.rozet[id] !== undefined) return 0;
  s.rozet[id] = derece;
  const altin = DERECE_ODUL[derece];
  d.altin += altin;
  say(d, "senlikOyun");
  say(d, `senlik:${id}`);
  if (derece === 1) say(d, "altinMadalya");
  if (Object.keys(s.rozet).length === 3) say(d, "senlikHepsi");
  return altin;
}

// ---- Kaşıkta yumurta -----------------------------------------------------
/** Yumurta sallantısı: hızla ve dönüşle artar, yavaşlayınca söner; 1'i aşınca düşer. */
export function kasikSallanti(onceki: number, hiz01: number, donus: number, dt: number): number {
  return Math.max(0, onceki + (hiz01 * hiz01 * 1.25 + Math.abs(donus) * 0.9 - 0.75) * dt);
}
export const kasikDerece = (dusme: number): Derece => (dusme === 0 ? 1 : dusme <= 2 ? 2 : 3);

// ---- Çuval yarışı --------------------------------------------------------
/** İki zıplama arasındaki iyi ritim penceresi (sn). Erken basış kısa zıplama. */
export const CUVAL_RITIM: [number, number] = [0.32, 0.8];
export const cuvalAdim = (araSn: number): number => (araSn >= CUVAL_RITIM[0] && araSn <= CUVAL_RITIM[1] ? 1.25 : araSn > CUVAL_RITIM[1] ? 0.9 : 0.35);
export const cuvalDerece = (sureSn: number): Derece => (sureSn <= 11 ? 1 : sureSn <= 18 ? 2 : 3);

// ---- Mısır labirenti -----------------------------------------------------
export const LABIRENT = { x0: 500, z0: 200, n: 15 };
export interface Labirent {
  /** true = mısır duvarı. n×n, kenarlar duvar. */
  duvar: boolean[];
  giris: { x: number; z: number }; cikis: { x: number; z: number };
  /** Çözüm yolunun üstündeki iki soru kapısı (hücre indisi). */
  kapilar: number[];
  /** Çıkmaz sokaklardaki saklı şeyler. */
  hazineler: number[];
}
export const lix = (x: number, z: number) => x + z * LABIRENT.n;
/** Günün labirenti (geri izlemeli derinlik öncelikli; aynı gün aynı labirent). */
export function labirentUret(gun: number): Labirent {
  const n = LABIRENT.n;
  const rng = tohumluRastgele(gun * 31337 + 7);
  const duvar = Array.from({ length: n * n }, () => true);
  const yigin: Array<[number, number]> = [[1, n - 2]];
  duvar[lix(1, n - 2)] = false;
  while (yigin.length) {
    const [x, z] = yigin[yigin.length - 1];
    const komsu = ([[2, 0], [-2, 0], [0, 2], [0, -2]] as Array<[number, number]>)
      .map(([dx, dz]) => [x + dx, z + dz, dx, dz] as const)
      .filter(([nx, nz]) => nx > 0 && nz > 0 && nx < n - 1 && nz < n - 1 && duvar[lix(nx, nz)]);
    if (!komsu.length) { yigin.pop(); continue; }
    const [nx, nz, dx, dz] = komsu[Math.floor(rng() * komsu.length)];
    duvar[lix(x + dx / 2, z + dz / 2)] = false;
    duvar[lix(nx, nz)] = false;
    yigin.push([nx, nz]);
  }
  const giris = { x: 1, z: n - 1 }, cikis = { x: n - 2, z: 0 };
  duvar[lix(giris.x, giris.z)] = false;
  duvar[lix(cikis.x, cikis.z)] = false;
  // Birkaç ek açıklık: tek yol olmasın (küçük çocuk için daha az çıkmaz).
  const acik = [...duvar];
  for (let k = 0; k < 6; k++) {
    const x = 1 + Math.floor(rng() * (n - 2)), z = 1 + Math.floor(rng() * (n - 2));
    if ((x + z) % 2 === 1 && x > 1 && z > 1 && x < n - 2 && z < n - 2) acik[lix(x, z)] = false;
  }
  // Açıklıklar iki darboğaz bırakmadıysa (soru kapısı dolanılırdı) tek yollu labirent kalır:
  // ağaç labirentte yolun her hücresi darboğazdır.
  let son = acik;
  let kapilar = kapiSec(son, giris, cikis);
  if (kapilar.length < 2) { son = duvar; kapilar = kapiSec(son, giris, cikis); }
  const yol = labirentYolu(son, giris, cikis) ?? [];
  // Çıkmazlar: tek açık komşusu olan hücreler (yolun dışında).
  const yolSet = new Set(yol);
  const cikmaz: number[] = [];
  for (let z = 1; z < n - 1; z++) for (let x = 1; x < n - 1; x++) {
    const i = lix(x, z);
    if (son[i] || yolSet.has(i)) continue;
    const acikKomsu = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dz]) => !son[lix(x + dx, z + dz)]).length;
    if (acikKomsu === 1) cikmaz.push(i);
  }
  const hazineler: number[] = [];
  for (let k = 0; k < 5 && cikmaz.length; k++) hazineler.push(cikmaz.splice(Math.floor(rng() * cikmaz.length), 1)[0]);
  // Az çıkmazlı günlerde (ek açıklıklar onları kapatabilir) yol dışındaki açık hücrelerden tamamla.
  const yedek: number[] = [];
  for (let i = 0; i < n * n; i++) if (!son[i] && !yolSet.has(i) && !hazineler.includes(i) && i % n > 0 && i % n < n - 1 && Math.floor(i / n) > 0 && Math.floor(i / n) < n - 1) yedek.push(i);
  while (hazineler.length < 4 && yedek.length) hazineler.push(yedek.splice(Math.floor(rng() * yedek.length), 1)[0]);
  return { duvar: son, giris, cikis, kapilar, hazineler };
}
/**
 * Soru kapıları: en kısa yolun DARBOĞAZ hücreleri (kapatılınca çıkışa yol kalmayan)
 * arasından yolun 1/3 ve 2/3'üne en yakın iki tanesi, aralarında en az 4 adım.
 * ⚠️ Rastgele bir yol hücresi değil: döngülü labirentte o hücre dolanılır ve çocuk
 * soruyu hiç cevaplamadan çıkar.
 */
function kapiSec(duvar: boolean[], giris: { x: number; z: number }, cikis: { x: number; z: number }): number[] {
  const yol = labirentYolu(duvar, giris, cikis) ?? [];
  const sira = new Map(yol.map((c, i) => [c, i] as const));
  const darbogaz = yol.slice(2, -2).filter((i) => labirentYolu(duvar, giris, cikis, new Set([i])) === null);
  const yakin = (oran: number, haric: number[]) => {
    const hedef = Math.floor(yol.length * oran);
    return darbogaz.filter((i) => !haric.includes(i)).sort((a, b) => Math.abs(sira.get(a)! - hedef) - Math.abs(sira.get(b)! - hedef))[0];
  };
  const k1 = yakin(1 / 3, []);
  if (k1 === undefined) return [];
  const k2 = darbogaz.filter((i) => Math.abs(sira.get(i)! - sira.get(k1)!) >= 4).sort((a, b) => Math.abs(sira.get(a)! - Math.floor(yol.length * 2 / 3)) - Math.abs(sira.get(b)! - Math.floor(yol.length * 2 / 3)))[0];
  return k2 === undefined ? [k1] : [k1, k2].sort((a, b) => sira.get(a)! - sira.get(b)!);
}

/** Girişten çıkışa en kısa yol (hücre indisleri; BFS). */
export function labirentYolu(duvar: boolean[], a: { x: number; z: number }, b: { x: number; z: number }, kapali: ReadonlySet<number> = new Set()): number[] | null {
  const n = LABIRENT.n;
  const bas = lix(a.x, a.z), son = lix(b.x, b.z);
  const once = new Map<number, number>([[bas, -1]]);
  const q = [bas];
  while (q.length) {
    const i = q.shift()!;
    if (i === son) {
      const yol: number[] = [];
      for (let c = i; c !== -1; c = once.get(c)!) yol.push(c);
      return yol.reverse();
    }
    const x = i % n, z = Math.floor(i / n);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= n || nz >= n) continue;
      const j = lix(nx, nz);
      if (once.has(j) || duvar[j] || kapali.has(j)) continue;
      once.set(j, i); q.push(j);
    }
  }
  return null;
}
export const labirentDerece = (bulunan: number): Derece => (bulunan >= 3 ? 1 : bulunan >= 1 ? 2 : 3);

// ---- Kardan adam ----------------------------------------------------------
/** Kaç top kaideye kondu → derece (süs sayısı). Üç top = kardan adam. */
export const kardanDerece = (sus: number): Derece => (sus >= 2 ? 1 : sus === 1 ? 2 : 3);
/*
 * DÜĞMEYLE YAPILIR (21 Kasım 2026, kullanıcı onayı "B + C"): top eskiden 0,9 blok yaklaşınca KENDİLİĞİNDEN
 * yapışıyor, kaideye 1,35 blok yaklaşınca KENDİLİĞİNDEN konuyordu; ıskalayan çocuk ne olduğunu anlamıyordu.
 * Şimdi tek bağlamsal düğme: serbest topun yanında "⛄ Yuvarla" (basınca top yapışır), taşırken kaidenin yanında
 * "⬆️ Koy" (basınca konur); taşırken kaide uzaksa düğme gri ve nedenini söyler. Oyun ve bekçi AYNI işlevleri çağırır.
 */
/** Kar topunun başlangıç yarıçapı (blok; karda seçilsin diye eskisinden iri). */
export const KARDAN_TOP_R0 = 0.3;
/** Serbest topa bu kadar yakında (merkezler arası, blok) düğme "Yuvarla" olur. */
export const KARDAN_TOP_YAKIN = 1.0;
/** Taşırken kaideye bu kadar yakında düğme "Koy" olur. */
export const KARDAN_KAIDE_YAKIN = 1.35;
/** Kaideye bu kadar yakında duran (top taşımayan) çocuğa düğme "⛄ Topa git" der (yoksa düğme her zamanki işini yapar). */
export const KARDAN_ALAN = 7;
/** Yuvarlarken topun tavanı, kaidedeki sırasına göre (alttaki en büyük). */
export const KARDAN_TAVAN = [0.55, 0.42, 0.32] as const;
/** Kaideye konunca topun en az boyu (sırasına göre). */
export const KARDAN_TABAN = [0.45, 0.35, 0.27] as const;
/** Taşınan top çocuğun bu kadar önünde yuvarlanır (blok). */
export const KARDAN_ON = 0.75;
/** Kaidenin yüksekliği (blok; topların altı). */
export const KARDAN_KAIDE_Y = 0.25;
/** Gösterinin kayıttaki kimliği (`gorulenSahne`): bir dost Pıtırcık topu bir kez yuvarlayıp gösterir. */
export const KARDAN_GOSTERI = "senlik:kardanGosteri";

/**
 * `y`: yerdeki topun ek yüksekliği (blok; gösteride top kaidenin üstüne çıkar, gömülmez). `ev`: başlangıç yeri;
 * `donuyor`: bırakılan top oraya yuvarlanarak dönüyor (`kardanTopDonus`).
 */
export interface KardanTop { x: number; z: number; r: number; kaide: number | null; y?: number; ev?: { x: number; z: number }; donuyor?: boolean }
/** `mod`: şenlik günü madalyalı yarışma ya da öteki kış günlerinde serbest kardan adam (yoksa şenlik). */
export interface KardanOyun { toplar: KardanTop[]; tasinan: number | null; mod?: "senlik" | "serbest" }
/** Düğmenin kardan oyunundaki işi: yuvarla (topa yapış), koy (kaideye), ya da gri bilgi. */
export type KardanHedef = { tur: "yuvarla"; i: number } | { tur: "koy" } | { tur: "kaideyeGotur" } | { tur: "topaGit" };
export type KardanSonuc = { tur: "yapisti"; i: number } | { tur: "kondu"; i: number; sira: number; bitti: boolean };

/** Yeni kardan oyunu: toplar başlangıç yerlerinde (`kardanTopYerleri(harita)`). */
export const kardanYeni = (yerler: ReadonlyArray<{ x: number; z: number }>): KardanOyun => ({ toplar: yerler.map((p) => ({ x: p.x, z: p.z, r: KARDAN_TOP_R0, kaide: null, ev: { x: p.x, z: p.z } })), tasinan: null });
export const kardanKaidede = (o: KardanOyun) => o.toplar.filter((t) => t.kaide !== null).length;
/**
 * ⛄ Bu kardan adam canlanıp Kartopu olur mu: Kartopu henüz çiftliğe gelmemişse (kullanıcı kararı: Kartopu'yu çocuk
 * kendisi yapar). Sonraki kışlarda (Kartopu misafir ya da dost) kardan adam sıradan kardan adam olarak kaidede kalır.
 */
export const kartopuCanlanirMi = (d: Pick<CiftlikDurum, "pitir">) => d.pitir.kartopu.durum === "yok";
/** Kardan gösterisi bu kayıtta oynanmalı mı (bir kez; deneme senaryosu onu görülmemiş sayar). */
export const kardanGosteriGerekli = (d: Pick<CiftlikDurum, "gorulenSahne">) => !d.gorulenSahne.includes(KARDAN_GOSTERI);

/**
 * Düğmenin ETKİN kardan işi: serbest topa yakınken "yuvarla", taşırken kaideye yakınken "koy"; yoksa null.
 * Bu ikisi öteki hedeflerle yarışır (sorunun şıklarından sonra, öteki işlerden önce; `kardanDugmeSec`).
 */
export function kardanEtkinHedef(o: KardanOyun, px: number, pz: number): KardanHedef | null {
  const K = KARDAN.kaide;
  if (o.tasinan !== null) return Math.hypot(K.x - px, K.z - pz) < KARDAN_KAIDE_YAKIN ? { tur: "koy" } : null;
  let en = -1, em = KARDAN_TOP_YAKIN;
  o.toplar.forEach((t, i) => { const m = Math.hypot(t.x - px, t.z - pz); if (t.kaide === null && !t.donuyor && m < em) { en = i; em = m; } });
  return en >= 0 ? { tur: "yuvarla", i: en } : null;
}
/**
 * Düğmenin GRİ kardan bilgisi (nedenini söyler): taşırken "kaideye götür", kaide çevresinde top taşımayana "topa git".
 * EN SONA kalır: önünde başka hedef yoksa çıkar (ev kapısı, dükkân, tarla, hayvan, Pıtırcık hep çalışır).
 */
export function kardanGriHedef(o: KardanOyun, px: number, pz: number): KardanHedef | null {
  const K = KARDAN.kaide;
  if (o.tasinan !== null) return { tur: "kaideyeGotur" };
  return kardanKaidede(o) < o.toplar.length && Math.hypot(K.x - px, K.z - pz) < KARDAN_ALAN ? { tur: "topaGit" } : null;
}
/** Etkin iş, yoksa gri bilgi (yalnız kardan düşünüldüğünde; oyunda sıra `ciftlikDugmeSec` ile kurulur). */
export const kardanHedefi = (o: KardanOyun, px: number, pz: number): KardanHedef | null => kardanEtkinHedef(o, px, pz) ?? kardanGriHedef(o, px, pz);
/**
 * Çiftlikte büyük düğmenin önceliği (oyunun `hedefBul`'u, ayrı alanlardan sonra, BUNU çağırır; bekçi aynı işlevi sınar):
 *  1. açık sorunun şıkları (hasat, hayvan) · 2. kardanda "Koy" (top taşırken kaidenin yanında) · 3. dev ürün ("Çek!") ·
 *  4. şenlik tezgâhı (kardan sürerken YOK) · 5. kurt · 6. öteki GERÇEK işler (kapı, dükkân, tarla, ağaç, yabani,
 *  hayvan, Pıtırcık…; yalnız gerekirse hesaplanır) · 7. kardanda "Yuvarla" (önünde gerçek bir iş varsa ona yol verir) ·
 *  8. peşindeki evcil dost · 9. kardanın gri bilgisi.
 */
export function ciftlikDugmeSec<T>(k: {
  soru: T | null; kardanKoy: T | null; cek: T | null; tezgah: T | null; kurt: T | null;
  kardanSuruyor: boolean; kalan: () => T | null; kardanYuvarla: T | null; evcil: () => T | null; kardanGri: T | null;
}): T | null {
  return k.soru ?? k.kardanKoy ?? k.cek ?? (k.kardanSuruyor ? null : k.tezgah) ?? k.kurt ?? k.kalan() ?? k.kardanYuvarla ?? k.evcil() ?? k.kardanGri;
}

/** Düğmeye basıldı: yuvarla → top yapışır; koy → top kaideye konur. Gri hedefte (ya da tutarsızsa) hiçbir şey olmaz. */
export function kardanEylem(o: KardanOyun, h: KardanHedef | null): KardanSonuc | null {
  if (!h) return null;
  if (h.tur === "yuvarla") {
    const t = o.toplar[h.i];
    if (o.tasinan !== null || !t || t.kaide !== null) return null;
    o.tasinan = h.i;
    return { tur: "yapisti", i: h.i };
  }
  if (h.tur === "koy") {
    if (o.tasinan === null) return null;
    return kardanKoy(o, o.tasinan);
  }
  return null;
}
/**
 * Taşınan topu bırak: çocuğun önüne düşmez, KENDİ başlangıç yerine yuvarlanarak döner (`kardanTopDonus`), boyunu korur
 * (bağımsız denetim: tarlada iş yapılınca top tarlaya düşüyordu). Bıraktıysa true.
 */
export function kardanBirak(o: KardanOyun): boolean {
  if (o.tasinan === null) return false;
  const t = o.toplar[o.tasinan];
  o.tasinan = null;
  if (t?.ev) t.donuyor = true;
  return true;
}
/**
 * Kardan "kipi" (kardan oku, sayaç, halka ve gri bilgi; tezgâh düğmesi susar): şenlik yarışması sürerken her zaman;
 * kışın serbest toplarda YALNIZ top taşınırken. Serbest günde topu bırakan çocuk normal çiftliğe döner.
 */
export const kardanKipi = (o: KardanOyun | null) => !!o && (o.mod !== "serbest" || o.tasinan !== null);
/** Bırakılan top bu hızla evine yuvarlanır (blok/sn). */
export const KARDAN_DONUS_HIZ = 3;
/** Bırakılan topları evlerine doğru `dt` saniye yuvarla (oyun döngüsü çağırır); varınca dönüş biter. */
export function kardanTopDonus(o: KardanOyun, dt: number): void {
  for (const t of o.toplar) {
    if (!t.donuyor || !t.ev) continue;
    const dx = t.ev.x - t.x, dz = t.ev.z - t.z, m = Math.hypot(dx, dz), adim = KARDAN_DONUS_HIZ * Math.max(0, dt);
    if (m <= adim + 1e-9) { t.x = t.ev.x; t.z = t.ev.z; t.donuyor = false; }
    else { t.x += (dx / m) * adim; t.z += (dz / m) * adim; }
  }
}
/**
 * Oyun döngüsünün kardan karesi: taşınan top çocuğun `KARDAN_ON` önünde yuvarlanır ve büyür. Çocuk çiftlikte
 * değilse (köy, ev, yayla, maden…) ya da kardan alanının dışına çıktıysa top çiftlikteki son yerinde BIRAKILIR
 * (başka alana geçmez). Yapışmak ve kaideye koymak burada OLMAZ: yalnız düğmeyle (`kardanEylem`).
 */
export function kardanKare(o: KardanOyun, oyuncu: { x: number; z: number; yon: number }, ciftlikte: boolean): void {
  if (o.tasinan === null) return;
  const K = KARDAN.kaide;
  if (!ciftlikte || Math.hypot(oyuncu.x - K.x, oyuncu.z - K.z) > KARDAN_ALAN + 1) { kardanBirak(o); return; }
  kardanYuvarla(o, oyuncu.x + Math.sin(oyuncu.yon) * KARDAN_ON, oyuncu.z + Math.cos(oyuncu.yon) * KARDAN_ON);
}
/**
 * Kartopu'nun gösterisinin sonu: top kaideye varınca (ya da "Geç"te, doğal bitişte) gösterilen top kaideye konur.
 * Zaten konduysa hiçbir şey yapmaz (null). Oyun HUD'u bundan sonra 1/3 gösterir.
 */
export function kardanGosteriSonu(o: KardanOyun, top: number): KardanSonuc | null {
  return o.toplar[top]?.kaide === null ? kardanKoy(o, top) : null;
}
/** Kaidenin kapladığı alanın yarı genişliği (blok; sahne kaideyi bu boyla çizer). */
export const KARDAN_KAIDE_YARI = 0.55;
/** Nokta kaidenin üstünde mi (Kartopu'nun yolları buradan geçmez). */
export const kardanKaidedeMi = (x: number, z: number) => Math.abs(x - KARDAN.kaide.x) < KARDAN_KAIDE_YARI && Math.abs(z - KARDAN.kaide.z) < KARDAN_KAIDE_YARI;
/** Izgara karesi (tam sayı) kaidenin altında kalıyor mu (yol bulmada kapalı sayılır). */
export const kardanKaideKaresiMi = (x: number, z: number) =>
  x + 1 > KARDAN.kaide.x - KARDAN_KAIDE_YARI && x < KARDAN.kaide.x + KARDAN_KAIDE_YARI && z + 1 > KARDAN.kaide.z - KARDAN_KAIDE_YARI && z < KARDAN.kaide.z + KARDAN_KAIDE_YARI;
/**
 * Yerde yuvarlanan topun ek yüksekliği (blok): kaideye yaklaşan top kaidenin kenarından ÜSTÜNE çıkar (Kartopu'nun
 * gösterisinde gömülmesin, konunca zıplamasın). Kaidenin ortasında `KARDAN_KAIDE_Y`, kaideye değmeyen yerde 0.
 */
export function kardanTopYuksekligi(x: number, z: number, r: number): number {
  const m = Math.hypot(x - KARDAN.kaide.x, z - KARDAN.kaide.z), pay = KARDAN_KAIDE_YARI + r;
  return KARDAN_KAIDE_Y * Math.max(0, Math.min(1, ((pay - m) / pay) * 1.6));
}
/** `i`. topu kaideye koy (sıradaki yere; en az `KARDAN_TABAN` boyunda). Gösterinin sonu da bunu çağırır. */
export function kardanKoy(o: KardanOyun, i: number): KardanSonuc | null {
  const t = o.toplar[i];
  if (!t || t.kaide !== null) return null;
  const sira = kardanKaidede(o);
  t.kaide = sira;
  t.r = Math.max(t.r, KARDAN_TABAN[sira] ?? KARDAN_TABAN[KARDAN_TABAN.length - 1]);
  t.x = KARDAN.kaide.x; t.z = KARDAN.kaide.z;
  if (o.tasinan === i) o.tasinan = null;
  return { tur: "kondu", i, sira, bitti: sira + 1 >= o.toplar.length };
}
/** Taşınan topu (nx, nz)'ye yuvarla: yol boyunca büyür, tavanı kaidedeki sırasına göre. */
export function kardanYuvarla(o: KardanOyun, nx: number, nz: number): void {
  if (o.tasinan === null) return;
  const t = o.toplar[o.tasinan];
  const yol = Math.hypot(nx - t.x, nz - t.z);
  t.r = Math.min(KARDAN_TAVAN[kardanKaidede(o)] ?? KARDAN_TAVAN[KARDAN_TAVAN.length - 1], t.r + yol * 0.035);
  t.x = nx; t.z = nz;
}
/** Kaidedeki `sira`. topun altında kalan toplam yükseklik (kaidenin üstünden, blok). Sahne ve ok aynı hesabı kullanır. */
export function kardanAltlar(toplar: readonly KardanTop[], sira: number): number {
  return toplar.filter((t) => t.kaide !== null && t.kaide < sira).reduce((a, t) => a + t.r * 1.7, 0);
}
/**
 * Sıradaki hedef (ok ve yerdeki halka): taşırken KAİDE, taşımıyorken çocuğa en yakın serbest top. Hepsi kaidedeyse null.
 * `y`: okun yerden yüksekliği (hedefin tepesinin biraz üstü); `r`: yerdeki halkanın yarıçapı.
 */
export function kardanSiradaki(o: KardanOyun, px: number, pz: number): { x: number; z: number; y: number; r: number } | null {
  if (o.tasinan !== null) {
    const K = KARDAN.kaide;
    return { x: K.x, z: K.z, y: KARDAN_KAIDE_Y + kardanAltlar(o.toplar, 3) + 1.15, r: 0.85 };
  }
  let en: KardanTop | null = null;
  for (const t of o.toplar) if (t.kaide === null && (!en || Math.hypot(t.x - px, t.z - pz) < Math.hypot(en.x - px, en.z - pz))) en = t;
  return en ? { x: en.x, z: en.z, y: en.r * 2 + 0.95, r: en.r + 0.3 } : null;
}

// ---- Ürün sergisi ---------------------------------------------------------
/** Sepetteki en değerli ürün ve derecesi (jüri hep beğenir; hiçbir şey alınmaz). */
export function sergiSec(d: CiftlikDurum, fiyat: (anahtar: string) => number): { anahtar: string; derece: Derece } | null {
  const liste = Object.keys(d.sepet).filter((a) => (d.sepet[a] ?? 0) > 0);
  if (!liste.length) return null;
  const en = liste.sort((a, b) => fiyat(b) - fiyat(a))[0];
  const f = fiyat(en);
  return { anahtar: en, derece: f >= 100 ? 1 : f >= 40 ? 2 : 3 };
}
