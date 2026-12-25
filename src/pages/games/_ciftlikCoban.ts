// 🐑 Kelime Çiftliği — HAYVAN OYUNLARI (saf kurallar; React/three yok).
//
// Kullanıcı (Kasım 2026): *"kuzuları dağda bayırda yaylaya çıkarmak, kurtlardan
// korumak, mini oyunlar… ama basite kaçmasın."* Kural basit, DERİNLİK üç yerden:
// (1) her gün değişen yol, (2) gelişen araçlar (Çomar, kristal çan, Boz),
// (3) koyunların huyu. Ayrıntı: docs/ciftlik-icerik-plani.md §3.
//
// ⚠️ CEZA YOK: kurt koyuna ASLA zarar vermez (alan bile yok); yalnız sürüyü
// korkutur. Başaran çocuğun hayvanı ertesi sabah iki ürün verir; başaramayanınki
// her zamanki gibi bir. Kaybetmek değeri düşürmez, başarmak yükseltir.
import { tohumluRastgele } from "./_ciftlikHarita";
import { binaBoyu, yonOku, type BinaKaydi } from "./_ciftlikBina";
import type { CiftlikDurum, Hayvan } from "./_ciftlikMantik";

// ---- Yayla yolu ----------------------------------------------------------
/** Yayla yolu dünyanın uzağında ayrı bir alan (ev 200,200 · mağara 300,200). */
export const YAYLA = { x0: 400, z0: 200, gen: 12, uzun: 40 };
/** Başlangıç (güney ucu) ve yayla (kuzey ucu, z ≤ CAYIR_Z). */
export const YAYLA_BAS = { x: 6, z: 38 };
export const CAYIR_Z = 7;
export const YAYLA_SEVIYE = 4;

export type YolEngelTur = "dere" | "gecit" | "cicek" | "kaya";
export interface YolEngel { tur: YolEngelTur; z: number; /** Köprü / boşluk / çiçek tarlasının x'i. */ x: number }
export interface Yol {
  gun: number;
  engeller: YolEngel[];
  /** Soru kapısının satırı (çit) ve iki kapının x'leri. */
  kapiZ: number; kapilar: [number, number];
}
export const YOL_ENGELLERI: Record<YolEngelTur, { ad: string; adEn: string; ikon: string; ipucu: string; ipucuEn: string }> = {
  dere: { ad: "Dere", adEn: "Stream", ikon: "🌊", ipucu: "Koyunlar suya girmez — köprüyü bul", ipucuEn: "Sheep do not go into water — find the bridge" },
  gecit: { ad: "Dar geçit", adEn: "Narrow pass", ikon: "🪨", ipucu: "Tek sıra geçilir — yavaşça", ipucuEn: "Walk in one line — slowly" },
  cicek: { ad: "Çiçek tarlası", adEn: "Flower field", ikon: "🌼", ipucu: "Meraklı kuzular durur — Çomar yardım eder", ipucuEn: "Curious lambs stop — Çomar helps" },
  kaya: { ad: "Düşen kaya", adEn: "Fallen rock", ikon: "⛰️", ipucu: "Yol kapandı — kenardan dolaş", ipucuEn: "The road is closed — go around the side" },
};

/** Günün yolu: iki engel (aynı tür değil) + ortada soru kapısı. Deterministik. */
export function yolUret(gun: number): Yol {
  const rng = tohumluRastgele(gun * 2654435761 + 99);
  const turler: YolEngelTur[] = ["dere", "gecit", "cicek", "kaya"];
  const a = turler.splice(Math.floor(rng() * turler.length), 1)[0];
  const b = turler[Math.floor(rng() * turler.length)];
  const xSec = () => 2 + Math.floor(rng() * (YAYLA.gen - 5));      // 2..8 (iki genişlik sığar)
  return {
    gun,
    engeller: [{ tur: a, z: 29, x: xSec() }, { tur: b, z: 12, x: xSec() }],
    kapiZ: 21, kapilar: [3, 8],
  };
}

export type YolHucre = "cimen" | "su" | "kopru" | "kaya" | "cicek" | "cit" | "kapi" | "cayir";
/** Yolun hücre haritası (x 0..gen-1, z 0..uzun-1). Kenarlar çit. */
export function yolHucre(y: Yol, x: number, z: number, kapiAcik: boolean): YolHucre {
  if (x <= 0 || x >= YAYLA.gen - 1 || z < 0 || z >= YAYLA.uzun) return "cit";
  if (z <= CAYIR_Z) return "cayir";
  if (z === y.kapiZ) {
    const kapi = y.kapilar.some((k) => x === k || x === k + 1);
    return kapi ? (kapiAcik ? "kapi" : "cit") : "cit";
  }
  for (const e of y.engeller) {
    switch (e.tur) {
      case "dere": if (z === e.z || z === e.z + 1) return x === e.x || x === e.x + 1 ? "kopru" : "su"; break;
      case "gecit": if (z === e.z) return x === e.x || x === e.x + 1 ? "cimen" : "kaya"; break;
      case "kaya": if (z >= e.z && z <= e.z + 1 && x >= 3 && x <= 8) return "kaya"; break;
      case "cicek": if (z >= e.z - 1 && z <= e.z + 2 && x >= e.x - 1 && x <= e.x + 3) return "cicek"; break;
    }
  }
  return "cimen";
}
/** Çocuk ve koyunlar için yürünür mü (su, kaya, çit hayır). */
export const yolYurunur = (h: YolHucre) => h === "cimen" || h === "kopru" || h === "cicek" || h === "kapi" || h === "cayir";

/**
 * Koyun doğrudan çayıra mı yürür? Çayırdaysa ya da çocuk çayıra girmiş ve koyun son engelin
 * (z 11-14) KUZEYİNDEYSE: oradan çayıra kadar düz çimen. Engelin gerisindekiler izden yürür
 * ki köprüyü/geçidi kaçırmasın (bkz. `koyunHedefi`).
 */
export const koyunCayiraMi = (oyuncuLz: number, koyunLz: number) =>
  koyunLz <= CAYIR_Z + 0.6 || (oyuncuLz <= CAYIR_Z + 0.5 && koyunLz < 11);

/** Çocuğun izine bırakılan noktalar arası en az mesafe (blok) ve izde tutulan nokta sayısı. */
export const IZ_ADIM = 0.35;
export const IZ_AZAMI = 240;
/** Sürüde ardışık iki koyun arası iz noktası (~1.1 blok). */
export const IZ_ARALIK = 3;
/**
 * Çocuk çayırdayken sürünün izdeki SIRASI saniyede bu kadar nokta öne kayar (~2.2 blok/sn —
 * en yavaş koyunun yürüyüşünden yavaş).
 */
export const CAYIR_AKIS = 6;
/** i. koyunun çayırdaki otlama yeri (dünya). */
export const cayirYeri = (i: number) => ({ x: YAYLA.x0 + 2 + ((i * 1.7) % 8), z: YAYLA.z0 + 2 + ((i * 1.3) % 4) });

/** Koyunun izdeki yeri: ulaştığı iz noktasının MUTLAK sırası (`izBas` + dizideki sıra); -1 = bilinmiyor. */
export interface IzKoyun { x: number; z: number; izJ: number }

/**
 * İzden kopan koyunun (ışınlandı, Zıpır kaçtı — 2 bloktan uzak) yeniden bağlanacağı nokta:
 * `bas`tan ileriye, koyunun DÜZ YÜRÜYEREK varabildiği en yakın nokta. ⚠️ Yalnız en yakın
 * nokta seçilince derenin KARŞI kıyısındaki nokta seçiliyor, koyun suya dayanıp kalıyordu.
 */
function izBul(
  iz: ReadonlyArray<{ x: number; z: number }>, bas: number, k: { x: number; z: number },
  gecer?: (x: number, z: number) => boolean,
): number {
  const aday: Array<[number, number]> = [];
  for (let t = bas; t < iz.length; t++) aday.push([(iz[t].x - k.x) ** 2 + (iz[t].z - k.z) ** 2, t]);
  aday.sort((a, b) => a[0] - b[0]);
  const gorur = (p: { x: number; z: number }) => {
    if (!gecer) return true;
    const adim = Math.max(1, Math.ceil(Math.hypot(p.x - k.x, p.z - k.z) / 0.25));
    for (let q = 1; q <= adim; q++) if (!gecer(k.x + ((p.x - k.x) * q) / adim, k.z + ((p.z - k.z) * q) / adim)) return false;
    return true;
  };
  for (const [, t] of aday) if (gorur(iz[t])) return t;
  return aday.length ? aday[0][1] : 0;
}

/**
 * i. koyunun SIRASI (çocuğun izinde, sırayla geride — Çomar buna bakar) ve şu an yürüdüğü
 * HEDEF. ⚠️ Koyun sırasına DÜZ ÇİZGİDE gitmez, izi ADIM ADIM izler (`izJ` yalnız ileri
 * gider): geride kalan koyun sırasına düz giderken kayanın/geçidin köşesini kesip orada
 * takılıyordu — benzetimde 480 yolculuğun 24'ünde, Çomar da kurtaramadan. ⚠️ Çocuk çayıra
 * girince SIRA iz boyunca öne akar (`cayirT` × `CAYIR_AKIS`): eskiden çocuk durunca sıra
 * donuyordu ve 6 koyunla çayırın girişinde duran çocukta tarayıcıda "2/6 çayırda" deyip
 * takıldı. Engelin kuzeyine geçen koyun (`koyunCayiraMi`) çayırdaki yerine yürür.
 * `koyun.izJ`'yi günceller.
 */
export function koyunHedefi(
  iz: ReadonlyArray<{ x: number; z: number }>, izBas: number, i: number,
  koyun: IzKoyun, oyuncu: { x: number; z: number }, cayirT: number,
  gecer?: (x: number, z: number) => boolean,
): { hedef: { x: number; z: number }; sira: { x: number; z: number } } {
  const oyuncuLz = oyuncu.z - YAYLA.z0;
  if (koyunCayiraMi(oyuncuLz, koyun.z - YAYLA.z0)) { const c = cayirYeri(i); return { hedef: c, sira: c }; }
  const n = iz.length;
  let geri = (i + 1) * IZ_ARALIK;
  if (oyuncuLz <= CAYIR_Z + 0.5) geri = Math.max(0, geri - Math.floor(cayirT * CAYIR_AKIS));
  // İz kısa (yolun başı): çocuğun hemen arkasında dizilir.
  if (n <= geri) { const b = { x: oyuncu.x + ((i % 3) - 1) * 0.8, z: oyuncu.z + 1 + Math.floor(i / 3) * 0.8 }; return { hedef: b, sira: b }; }
  const sj = n - 1 - geri, sira = iz[sj];
  // İlerleme: ulaştığı noktadan ileriye bakılır.
  const d2 = (p: { x: number; z: number }) => (p.x - koyun.x) ** 2 + (p.z - koyun.z) ** 2;
  const j0 = koyun.izJ - izBas, gecerli = koyun.izJ >= 0 && j0 >= 0 && j0 < n;
  let en = Infinity, j = -1;
  if (gecerli) for (let t = j0; t < Math.min(n, j0 + 12); t++) { const m = d2(iz[t]); if (m < en) { en = m; j = t; } }
  if (j < 0 || en > 4) j = izBul(iz, gecerli ? j0 : 0, koyun, gecer);
  koyun.izJ = izBas + j;
  if (j >= sj) return { hedef: sira, sira };
  // Hedef: izde ilerideki, en az 0.6 blok ötedeki ilk nokta (köşede durmasın, köşeyi kesmesin).
  let t = j + 1;
  while (t < sj && d2(iz[t]) < 0.36) t++;
  return { hedef: iz[t], sira };
}

/**
 * Çomar hangi koyuna koşar: çayırda olmayan, SIRASINDAN en çok geride kalan koyun; TAKILMIŞ
 * koyun yakın olsa da önceliklidir (sırası 1 blok ötede ama arada kaya olabilir). Yoksa -1.
 */
export function comarSec(
  koyunlar: ReadonlyArray<{ x: number; z: number; takildi: number }>, siralar: ReadonlyArray<{ x: number; z: number }>,
): number {
  let uzak = -1, uzakM = 3.2;
  koyunlar.forEach((k, i) => {
    if (k.z - YAYLA.z0 <= CAYIR_Z + 0.6) return;
    const m = Math.hypot(k.x - siralar[i].x, k.z - siralar[i].z) + (k.takildi > 0.8 ? 4 : 0);
    if (m > uzakM) { uzak = i; uzakM = m; }
  });
  return uzak;
}

/** Koyun (ve çocuğun izi) bu dünya noktasından geçebilir mi: yol hücresi ya da başlangıç düzlüğü. */
export function yaylaGecer(y: Yol, kapiAcik: boolean, x: number, z: number): boolean {
  const lx = x - YAYLA.x0, lz = z - YAYLA.z0;
  if (lz >= YAYLA.uzun) return lx > 1 && lx < YAYLA.gen - 1 && lz < YAYLA.uzun + 1.5;
  return yolYurunur(yolHucre(y, Math.floor(lx), Math.floor(lz), kapiAcik));
}

/**
 * Koyunu hedefine bir adım yürüt (çarpışmalı; çapraz kapalıysa eksen boyunca kayar).
 * Döner: yürüdü mü. İlerleyemezse `takildi` artar (Çomar onu sırasına getirir).
 */
export function koyunYuru(
  k: { x: number; z: number; takildi: number }, t: { x: number; z: number },
  hiz: number, dt: number, durEsik: number, gecer: (x: number, z: number) => boolean,
): boolean {
  const dx = t.x - k.x, dz = t.z - k.z, m = Math.hypot(dx, dz);
  if (m <= durEsik) { k.takildi = Math.max(0, k.takildi - dt); return false; }
  const a = Math.min(m, dt * hiz * Math.min(1, m / 1.2 + 0.35));
  const nx = k.x + (dx / m) * a, nz = k.z + (dz / m) * a;
  const x0 = k.x, z0 = k.z;
  if (gecer(nx, nz)) { k.x = nx; k.z = nz; }
  else if (gecer(nx, k.z)) k.x = nx;
  else if (gecer(k.x, nz)) k.z = nz;
  // ⚠️ Takılma İLERLEMEYLE ölçülür: duvara dayanıp eksen boyunca KILPAYI kayan koyun
  // "yürüdü" sayılıyordu, sayaç hiç artmıyordu ve Çomar onu asla kurtarmıyordu.
  const yol = Math.hypot(k.x - x0, k.z - z0);
  k.takildi = yol < a * 0.25 ? k.takildi + dt : Math.max(0, k.takildi - dt);
  return yol > 1e-6;
}

/** Koyunların huyu (kimlikten — her koyun hep aynı huyda). */
export type Huy = "geride" | "zipir" | "merakli" | "sakin";
export const HUYLAR: Record<Huy, { ad: string; adEn: string; ikon: string; metin: string; metinEn: string }> = {
  geride: { ad: "Pamuk", adEn: "Fluffy", ikon: "🐢", metin: "Hep geride kalır", metinEn: "Always stays behind" },
  zipir: { ad: "Zıpır", adEn: "Bouncy", ikon: "🤸", metin: "Arada bir yana kaçar", metinEn: "Sometimes runs to the side" },
  merakli: { ad: "Meraklı", adEn: "Curious", ikon: "🌼", metin: "Çiçek görünce durur", metinEn: "Stops when it sees a flower" },
  sakin: { ad: "Sakin", adEn: "Calm", ikon: "😌", metin: "Hep peşinden gelir", metinEn: "Always follows you" },
};
export const huyOf = (id: number): Huy => (["sakin", "geride", "zipir", "merakli"] as Huy[])[(id * 7 + 3) % 4];

export interface CobanDurum {
  /** Yaylaya en son çıkılan gün ve kaç kez çıkıldı. */
  yaylaGun: number; yayla: number;
  /** İlk yayla günü (kurt geceleri bundan 3 gün sonra başlar). */
  ilkYaylaGun: number;
  /** Kurt gecesi: kovma sayısı, kovulduğu/beslendiği gün, toplam yem. */
  kurtKovma: number; kurtKovmaGun: number; kurtRahatGun: number;
  kurtYem: number; kurtYemGun: number;
  boz: boolean;
  /** Kaçan tavuklar: hangi gün, yakalananlar (hayvan kimliği). */
  tavukGun: number; tavukToplanan: number[];
}
export const yeniCoban = (): CobanDurum => ({
  yaylaGun: 0, yayla: 0, ilkYaylaGun: 0, kurtKovma: 0, kurtKovmaGun: 0, kurtRahatGun: 0, kurtYem: 0, kurtYemGun: 0, boz: false,
  tavukGun: 0, tavukToplanan: [],
});
export function cobanCoz(v: unknown): CobanDurum {
  const t = yeniCoban();
  if (!v || typeof v !== "object") return t;
  const c = { ...t, ...(v as Partial<CobanDurum>) };
  if (!Array.isArray(c.tavukToplanan)) c.tavukToplanan = [];
  c.boz = !!c.boz;
  return c;
}

const say = (d: CiftlikDurum, s: string, n = 1) => { d.sayac[s] = (d.sayac[s] ?? 0) + n; };
const koyunlar = (d: CiftlikDurum): Hayvan[] => d.hayvanlar.filter((h) => h.tur === "koyun");

/** Yayla açık mı (seviye + en az bir koyun) ve bugün çıkılabilir mi. */
export const yaylaAcikMi = (d: CiftlikDurum, seviye: number) => seviye >= YAYLA_SEVIYE && koyunlar(d).length > 0;
export const yaylaBugunMu = (d: CiftlikDurum) => d.coban.yaylaGun === d.gun;
/** Sürüde en çok kaç koyun yolculuğa çıkar (ekran kalabalık olmasın). */
export const SURU_AZAMI = 6;
export const suruOf = (d: CiftlikDurum) => koyunlar(d).slice(0, SURU_AZAMI);

/**
 * Bütün sürü çayıra vardı: bugün yaylada. Doğru kapı seçildiyse (soru) her koyun
 * hemen bir yün daha verir. Yarın sabah yaylada otlayan koyunlar 2 yün verir.
 */
export function yaylaTamam(d: CiftlikDurum, dogruKapi: boolean): { bonusYun: number } {
  if (yaylaBugunMu(d)) return { bonusYun: 0 };
  d.coban.yaylaGun = d.gun;
  d.coban.yayla += 1;
  if (!d.coban.ilkYaylaGun) d.coban.ilkYaylaGun = d.gun;
  say(d, "yayla");
  let bonusYun = 0;
  if (dogruKapi) {
    say(d, "yaylaSoru");
    bonusYun = suruOf(d).length;
    d.sepet.yun = (d.sepet.yun ?? 0) + bonusYun;
    say(d, "hasat:yun", bonusYun);
  }
  return { bonusYun };
}

// ---- Kurt gecesi ----------------------------------------------------------
export const KURT_SAAT = 0.72;        // ≈ 19:00
export const KURT_KOVMA = 3;
export const KURT_EHLI_YEM = 4;
/** Kurt yemi: et DEĞİL — çocuğun ocakta pişirdiği bir yemek (önce ekmek, çorba). */
export const KURT_YEMLERI = ["ekmek", "corba", "peynir", "salata", "pizza", "turta", "krep", "pasta"] as const;

/** Bu gece kurt gelir mi (yayla açıldıktan 3 gün sonra, açık havada, %40). */
export function kurtGecesiMi(d: CiftlikDurum): boolean {
  const c = d.coban;
  if (c.boz || c.yayla < 1 || d.hava !== "gunes") return false;
  if (d.gun < c.ilkYaylaGun + 3) return false;
  return tohumluRastgele(d.gun * 7349 + 5)() < 0.4;
}
/** Kurt şu an ortada mı (gece, kovulmamış/beslenmemiş). */
export function kurtOrtadaMi(d: CiftlikDurum): boolean {
  return d.saat >= KURT_SAAT && kurtGecesiMi(d) && d.coban.kurtRahatGun !== d.gun;
}
/**
 * Kurdun devriyesi: ağıl BİNASININ (`d.binalar`, `_ciftlikBina.ts`) KUZEY ve DOĞU yanında bir yay (çitin dışında).
 * ⚠️ Tam halka olamaz: güney yarısı kapının önünden (sürünün yolu) geçerdi; eskiden yapı yerlerinin içinden geçip
 * ambarın duvarından yürüyordu. Açı [-1.9, 0.6] rad arasında gidip gelir. Ağıl her yere kurulabildiği için `gecer`
 * verilirse yürünmez noktada yay biraz içeri ya da dışarı esner (çitin dışında kalarak); bekçi ağılın çevresini sınar.
 * 🧭 Ağıl çevrilmişse (`yon`) yay da onunla döner: kapının önünden hiç geçmez (güneye bakan ağılda kuzey-doğu yay).
 */
export function kurtDevriyeYeri(faz: number, agil: Pick<BinaKaydi, "x" | "z" | "yon"> & { kademe?: number }, gecer?: (x: number, z: number) => boolean): { x: number; z: number } {
  const t = binaBoyu("agil", agil.kademe, agil.yon);
  const cx = agil.x + t.en / 2, cz = agil.z + t.boy / 2;
  const rx = t.en / 2 + 2.2, rz = t.boy / 2 + 2.2;
  const aci = -0.65 + 1.25 * Math.sin(faz * 0.35) - yonOku(agil.yon) * Math.PI / 2;
  const yer = (ek: number) => ({ x: cx + Math.cos(aci) * (rx + ek), z: cz + Math.sin(aci) * (rz + ek) });
  if (gecer) for (const ek of [0, -0.7, 0.8, -1.2, 1.6, 2.4]) { const p = yer(ek); if (gecer(Math.floor(p.x), Math.floor(p.z))) return p; }
  return yer(0);
}

/** Ehlileşmeye hazır mı (4 gece yem bulmuş): bu gece oturur, dokununca dost olur. */
export const kurtOturur = (d: CiftlikDurum) => d.coban.kurtYem >= KURT_EHLI_YEM && !d.coban.boz;

export function kurtKov(d: CiftlikDurum): "kacti" | "gitti" | null {
  if (!kurtOrtadaMi(d) || kurtOturur(d)) return null;
  const c = d.coban;
  if (c.kurtKovmaGun !== d.gun) { c.kurtKovmaGun = d.gun; c.kurtKovma = 0; }
  c.kurtKovma += 1;
  say(d, "kurtKov");
  if (c.kurtKovma >= KURT_KOVMA) { c.kurtRahatGun = d.gun; say(d, "kurtGece"); return "gitti"; }
  return "kacti";
}
export function kurtYemVerebilirMi(d: CiftlikDurum): boolean {
  return kurtOrtadaMi(d) && !kurtOturur(d) && d.coban.kurtYemGun !== d.gun && KURT_YEMLERI.some((y) => (d.sepet[y] ?? 0) > 0);
}
/** Yem bırak: kurt yer ve o gece sürüyü rahat bırakır; 4 gecede ehlileşir. */
export function kurtYemVer(d: CiftlikDurum): boolean {
  if (!kurtYemVerebilirMi(d)) return false;
  const y = KURT_YEMLERI.find((k) => (d.sepet[k] ?? 0) > 0)!;
  d.sepet[y] -= 1;
  if (d.sepet[y] <= 0) delete d.sepet[y];
  const c = d.coban;
  c.kurtYem += 1; c.kurtYemGun = d.gun; c.kurtRahatGun = d.gun;
  say(d, "kurtYem");
  say(d, "kurtGece");
  return true;
}
/** Oturan kurdu sev: Boz sürünün bekçisi olur, kurt geceleri biter. */
export function kurtSev(d: CiftlikDurum): boolean {
  if (!kurtOturur(d) || !kurtGecesiMi(d) || d.saat < KURT_SAAT) return false;
  d.coban.boz = true;
  say(d, "boz");
  return true;
}

// ---- Kaçan tavuklar -------------------------------------------------------
export const TAVUK_KACIS_SANS = 0.25;
/** Bu sabah kümesten tavuk kaçtı mı (en az 2 tavuk, %25). Kaçanların kimlikleri. */
export function kacanTavuklar(d: CiftlikDurum): number[] {
  const tavuklar = d.hayvanlar.filter((h) => h.tur === "tavuk");
  if (tavuklar.length < 2 || d.gun < 4) return [];
  const rng = tohumluRastgele(d.gun * 6151 + 11);
  if (rng() >= TAVUK_KACIS_SANS) return [];
  return tavuklar.slice(0, Math.min(6, tavuklar.length)).map((h) => h.id);
}
export const tavukKacakMi = (d: CiftlikDurum, id: number) => kacanTavuklar(d).includes(id) && !(d.coban.tavukGun === d.gun && d.coban.tavukToplanan.includes(id));
/** Kaçan tavuğa yetiş: kümese koşar. Hepsi dönünce her biri bir yumurta verir. */
export function tavukYakala(d: CiftlikDurum, id: number): { hepsi: boolean; yumurta: number } | null {
  if (!tavukKacakMi(d, id)) return null;
  const c = d.coban;
  if (c.tavukGun !== d.gun) { c.tavukGun = d.gun; c.tavukToplanan = []; }
  c.tavukToplanan.push(id);
  const hepsi = kacanTavuklar(d).every((t) => c.tavukToplanan.includes(t));
  let yumurta = 0;
  if (hepsi) {
    yumurta = kacanTavuklar(d).length;
    d.sepet.yumurta = (d.sepet.yumurta ?? 0) + yumurta;
    say(d, "hasat:yumurta", yumurta);
    say(d, "tavukTopla");
  }
  return { hepsi, yumurta };
}

// ---- Sağma / kırkma ritmi --------------------------------------------------
/** İbre 0..1 arasında gidip gelir; yeşil bölge ortada, Kolay'da geniş. */
export const RITIM_PERIYOT = 1.3;
export function ritimYesil(zorluk: "kolay" | "orta" | "zor"): [number, number] {
  const g = zorluk === "kolay" ? 0.34 : zorluk === "orta" ? 0.26 : 0.2;
  return [0.5 - g / 2, 0.5 + g / 2];
}
export function ibre(t: number): number {
  const f = (t / RITIM_PERIYOT) % 1;
  return f < 0.5 ? f * 2 : 2 - f * 2;
}
/** Ritim tuttu: hayvan bir ürün fazla verir. */
export function ritimBonus(d: CiftlikDurum, h: Hayvan, urun: "sut" | "yun"): void {
  void h;
  d.sepet[urun] = (d.sepet[urun] ?? 0) + 1;
  say(d, `hasat:${urun}`);
  say(d, "ritim");
}

/**
 * ⛰️ Yayladan dönen koyun ertesi sabah ZATEN tok ise (Yel Değirmeni onarıldı ya da ambarda saman var) yolculuğun
 * sabah ödülü boşa gidiyordu: "tok" iki kez olunmaz. Artık öyle koyun başına bir yün gelir; yolculuk her zaman bir şey
 * kazandırır (ana plan §9.3 "Yayla"). `cobanSabah`tan ÖNCE çağrılır (o, tok olmayanları tok yapar).
 */
export function yaylaSabahYunu(d: CiftlikDurum, dunku: number): number {
  if (d.coban.yaylaGun !== dunku) return 0;
  const n = suruOf(d).filter((h) => h.tok).length;
  if (n > 0) { d.sepet.yun = (d.sepet.yun ?? 0) + n; say(d, "hasat:yun", n); }
  return n;
}
/** Gece: yaylada otlayan koyunlar ve kurdun rahat bıraktığı sürü ertesi sabah tok (2 ürün). */
export function cobanSabah(d: CiftlikDurum, dunku: number): number {
  const c = d.coban;
  let n = 0;
  for (const h of d.hayvanlar) {
    if (h.tur === "tavuk") continue;
    const yaylada = h.tur === "koyun" && c.yaylaGun === dunku && suruOf(d).some((s) => s.id === h.id);
    const korundu = c.kurtRahatGun === dunku || (c.boz && c.yayla > 0 && dunku % 3 === 0);
    if ((yaylada || korundu) && !h.tok) { h.tok = true; n++; }
  }
  return n;
}
