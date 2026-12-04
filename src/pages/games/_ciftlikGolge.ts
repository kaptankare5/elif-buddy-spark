// 🔦 Kelime Çiftliği — GÖLGE MAĞARASI (Macera/Kahraman) ve ATEŞBÖCEĞİ KORUSU (Sakin).
// Saf kurallar; React/three yok.
//
// Paket I (`docs/ciftlik-arastirma-2.md` §5-6). Kullanıcı fikri: "3-7 yaş savaşsız; 7+ ve 11+
// zindanda canavarlar." Araştırmanın dersi: Rune Factory canavarı öldürmez, DOST eder; Fields of
// Mistria savaşı isteğe bağlı tutar; Stardew'in en çok eleştirilen yanı sığ, uyarısız savaş.
//
// KURALLAR (hepsinin bekçisi var):
// - Gölgecik ÖLDÜRÜLMEZ: fenerin ışığı onu "Işıltı"ya çevirir, dost olur, ✨ ışık tozu bırakır.
// - Her saldırıdan ÖNCE uyarı: gölgecik durur, titrer, hedeflediği yere kırmızı halka çizilir;
//   süre her modda `UYARI_TABAN`ın üstünde. Atılış KİLİTLENDİĞİ yere gider (sonradan sapmaz) —
//   yani uyarıyı gören çocuk kenara çekilerek her zaman kaçabilir (Macera boss'unun kuralı).
// - Hazırlanan gölgeciğe ışık tutmak atılışı İPTAL eder: savunma da beceridir, yalnız kaçmak değil.
// - CEZA YOK: kalpler biterse çocuk ormana, mağaranın ağzına "uyanır"; topladığı toz ve en derin
//   kat kalır, hemen yeniden girebilir.
// - Sakin modda (3-7) hiçbiri yok: aynı kapı Ateşböceği Korusu'na açılır (topla + sesli soru).
import { tohumluRastgele } from "./_ciftlikHarita";
import { ZINDAN, type ZindanAyari } from "./_ciftlikMod";

export const GOLGE = { x0: 700, z0: 200, gen: 12, der: 11 };
/** Giriş açıklığı (güney duvarında, yerel x aralığı) ve ilk durulan yer. */
export const GOLGE_GIRIS = { x0: 5, x1: 6, z: 10 };
export const GOLGE_KAT_SAYISI = 10;
/** Soru kapısı katları: merdiven ancak sesli soru sorulduktan sonra belirir (yanlışta da). */
export const soruKatiMi = (kat: number) => kat % 5 === 0;
/** Büyük Gölge yalnız Kahraman'da, son katta. */
export const buyukKatMi = (kat: number, mod: "macera" | "kahraman") => mod === "kahraman" && kat === GOLGE_KAT_SAYISI;

export const gix = (x: number, z: number) => z * GOLGE.gen + x;
export const golgeIcinde = (x: number, z: number) => x >= 0 && z >= 0 && x < GOLGE.gen && z < GOLGE.der;

export interface GolgeKat {
  kat: number;
  /** 1 = kaya sütunu (yürünmez). */
  duvar: Uint8Array;
  merdiven: { x: number; z: number };
  golgeler: Array<{ x: number; z: number; buyuk: boolean }>;
  soru: boolean;
}
export const golgeGecer = (k: GolgeKat, x: number, z: number) => golgeIcinde(x, z) && !k.duvar[gix(x, z)];

function bfs(k: GolgeKat, bx: number, bz: number): Int16Array {
  const { gen, der } = GOLGE;
  const u = new Int16Array(gen * der).fill(-1);
  if (!golgeGecer(k, bx, bz)) return u;
  const q = [gix(bx, bz)];
  u[q[0]] = 0;
  for (let h = 0; h < q.length; h++) {
    const c = q[h], x = c % gen, z = Math.floor(c / gen);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      if (!golgeGecer(k, nx, nz) || u[gix(nx, nz)] >= 0) continue;
      u[gix(nx, nz)] = u[c] + 1;
      q.push(gix(nx, nz));
    }
  }
  return u;
}
export const golgeUzaklik = (k: GolgeKat) => bfs(k, GOLGE_GIRIS.x0, GOLGE_GIRIS.z);

/**
 * Katı günün + katın tohumuyla kur. Sütunlar tek tek eklenir, bütün açık kareler girişten
 * ulaşılır kalmıyorsa geri alınır (bekçi her mod × kat × 60 günde sınar).
 */
export function golgeKatUret(kat: number, gun: number, mod: "macera" | "kahraman"): GolgeKat {
  const { gen, der } = GOLGE;
  const ayar = ZINDAN[mod];
  const r = tohumluRastgele(gun * 131 + kat * 977 + (mod === "kahraman" ? 7 : 0));
  const k: GolgeKat = { kat, duvar: new Uint8Array(gen * der), merdiven: { x: 0, z: 0 }, golgeler: [], soru: soruKatiMi(kat) };
  k.merdiven = { x: 2 + Math.floor(r() * (gen - 4)), z: 1 };
  const ayri = (x: number, z: number) => (z >= der - 3 && x >= GOLGE_GIRIS.x0 - 1 && x <= GOLGE_GIRIS.x1 + 1) || (Math.abs(x - k.merdiven.x) <= 1 && z <= 2);
  const adaylar: number[] = [];
  for (let z = 0; z < der; z++) for (let x = 0; x < gen; x++) if (!ayri(x, z)) adaylar.push(gix(x, z));
  for (let i = adaylar.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [adaylar[i], adaylar[j]] = [adaylar[j], adaylar[i]]; }
  let acik = gen * der;
  let konan = 0;
  const hedefSutun = 9 + Math.floor(r() * 6);
  for (const c of adaylar) {
    if (konan >= hedefSutun) break;
    k.duvar[c] = 1;
    let n = 0;
    for (const v of golgeUzaklik(k)) if (v >= 0) n++;
    if (n !== acik - 1) k.duvar[c] = 0;
    else { acik--; konan++; }
  }
  const u = golgeUzaklik(k);
  const buyuk = buyukKatMi(kat, mod);
  const n = buyuk ? 2 : ayar.golgeSayisi(kat);
  const dolu: Array<{ x: number; z: number }> = [];
  const yerSec = (enAz: number) => {
    const liste: Array<{ x: number; z: number }> = [];
    for (let z = 0; z < der; z++) for (let x = 0; x < gen; x++) {
      const v = u[gix(x, z)];
      if (v < enAz || dolu.some((p) => Math.abs(p.x - x) + Math.abs(p.z - z) < 3)) continue;
      liste.push({ x, z });
    }
    return liste.length ? liste[Math.floor(r() * liste.length)] : null;
  };
  if (buyuk) {
    const p = yerSec(7) ?? yerSec(4);
    if (p) { dolu.push(p); k.golgeler.push({ ...p, buyuk: true }); }
  }
  for (let i = 0; i < n; i++) {
    const p = yerSec(5) ?? yerSec(3) ?? yerSec(1);
    if (!p) break;
    dolu.push(p);
    k.golgeler.push({ ...p, buyuk: false });
  }
  return k;
}

// ---- Gölgecik davranışı ------------------------------------------------------------
export type GolgeHal = "gez" | "hazir" | "atil" | "dinlen" | "dost";
export interface Golgecik {
  x: number; z: number; hal: GolgeHal; t: number;
  /** Kilitli hedef (uyarı halkası buraya çizilir) ve atılış yönü. */
  hx: number; hz: number; dx: number; dz: number; yol: number;
  isabet: number; buyuk: boolean; vurdu: boolean;
}
export const yeniGolgecik = (x: number, z: number, buyuk: boolean): Golgecik =>
  ({ x, z, hal: "gez", t: 0.6 + (x * 7 + z * 3) % 10 / 10, hx: x, hz: z, dx: 0, dz: 1, yol: 0, isabet: 0, buyuk, vurdu: false });

/** Gölgecik bu yakınlıkta çocuğu fark eder, bu yakınlıkta hazırlanır. */
export const GOLGE_GORUS = 5.2;
export const HAZIR_YAKIN = 2.6;
/** Atılış ne kadar uzağa gider (blok) ve çocuğa hangi yakınlıkta "değer". */
export const ATILIS_MESAFE = 3.0;
export const DEGME = { kucuk: 0.55, buyuk: 0.85 };
/** Yavaş yaklaşma hızı (blok/sn). */
export const GEZ_HIZ = 1.0;

/** Uyarı süresi (büyük gölge daha uzun uyarır — iri ve ağır). */
export const uyariSuresi = (a: ZindanAyari, buyuk: boolean) => a.uyari * (buyuk ? 1.4 : 1);
/** Kaç ışık isabeti dost eder. */
export const gerekenIsabet = (a: ZindanAyari, buyuk: boolean) => a.isabet * (buyuk ? 3 : 1);

/**
 * Bir kare ilerlet. `gecer` dünya değil YEREL kare sorar. Dönen `vurus` true ise bu karede
 * çocuğa değdi (atılış başına en çok bir kez).
 */
export function golgeAdim(g: Golgecik, oyuncu: { x: number; z: number }, a: ZindanAyari, dt: number, gecer: (x: number, z: number) => boolean): { vurus: boolean } {
  if (g.hal === "dost") return { vurus: false };
  const ox = oyuncu.x - g.x, oz = oyuncu.z - g.z, m = Math.hypot(ox, oz);
  const yuru = (vx: number, vz: number, hiz: number) => {
    const nx = g.x + vx * hiz * dt, nz = g.z + vz * hiz * dt;
    let gitti = 0;
    if (gecer(Math.floor(nx), Math.floor(g.z))) { gitti += Math.abs(nx - g.x); g.x = nx; }
    if (gecer(Math.floor(g.x), Math.floor(nz))) { gitti += Math.abs(nz - g.z); g.z = nz; }
    return gitti;
  };
  switch (g.hal) {
    case "gez": {
      g.t -= dt;
      if (m < GOLGE_GORUS && g.t <= 0) {
        if (m <= HAZIR_YAKIN) {
          // Hazırlan: hedefi ŞİMDİ kilitle — uyarı halkası buraya çizilir, atılış buraya gider.
          g.hal = "hazir"; g.t = 0; g.hx = oyuncu.x; g.hz = oyuncu.z;
          const l = Math.max(0.001, m);
          g.dx = ox / l; g.dz = oz / l;
        } else yuru(ox / m, oz / m, GEZ_HIZ);
      }
      return { vurus: false };
    }
    case "hazir":
      g.t += dt;
      if (g.t >= uyariSuresi(a, g.buyuk)) { g.hal = "atil"; g.t = 0; g.yol = 0; g.vurdu = false; }
      return { vurus: false };
    case "atil": {
      const gitti = yuru(g.dx, g.dz, a.atilisHiz);
      g.yol += a.atilisHiz * dt;
      let vurus = false;
      if (!g.vurdu && Math.hypot(oyuncu.x - g.x, oyuncu.z - g.z) < (g.buyuk ? DEGME.buyuk : DEGME.kucuk)) { g.vurdu = true; vurus = true; }
      if (g.yol >= ATILIS_MESAFE || gitti < 1e-4) { g.hal = "dinlen"; g.t = 0; }
      return { vurus };
    }
    case "dinlen":
      g.t += dt;
      if (g.t >= a.bekleme) { g.hal = "gez"; g.t = 0; }
      return { vurus: false };
  }
  return { vurus: false };
}

export const FENER = {
  normal: { menzil: 2.8, aci: 0.62, bekleme: 0.45 },
  guclu: { menzil: 3.6, aci: 0.85, bekleme: 0.32 },
};
/** Fener bu gölgeciğe vurur mu (çocuğun baktığı yöne koni). */
export function fenerVurur(g: Golgecik, oyuncu: { x: number; z: number; yon: number }, f: { menzil: number; aci: number }): boolean {
  if (g.hal === "dost") return false;
  const ox = g.x - oyuncu.x, oz = g.z - oyuncu.z, m = Math.hypot(ox, oz);
  if (m > f.menzil + (g.buyuk ? 0.4 : 0)) return false;
  if (m < 0.7) return true;
  const fx = Math.sin(oyuncu.yon), fz = Math.cos(oyuncu.yon);
  return Math.acos(Math.max(-1, Math.min(1, (ox * fx + oz * fz) / m))) <= f.aci;
}
/** Işık değdi: hazırlanan gölgeciğin atılışı İPTAL olur; yeterince ışık dost eder. */
export function isikVer(g: Golgecik, a: ZindanAyari): "dost" | "isabet" {
  g.isabet++;
  if (g.isabet >= gerekenIsabet(a, g.buyuk)) { g.hal = "dost"; g.t = 0; return "dost"; }
  if (g.hal === "hazir" || g.hal === "atil") { g.hal = "dinlen"; g.t = 0; }
  return "isabet";
}
/** Vurulunca bu süre dokunulmaz (kalp art arda gitmesin). */
export const KALP_KORUMA = 1.4;
/** Dost olan gölgecik ödülü (✨ ışık tozu). */
export const TOZ_ODUL = { kucuk: 1, buyuk: 6, soruDogru: 3, soruYanlis: 1, sonKat: 5 };
export const SON_KAT_ALTIN = 120;

// ---- Ateşböceği Korusu (Sakin) -----------------------------------------------------
export const KORU = { x0: 800, z0: 200, gen: 14, der: 12 };
export const KORU_GIRIS = { x0: 6, x1: 7, z: 11 };
export const KORU_PINAR = { x: 7, z: 1.5 };
export const KORU_BOCEK = 12;
/** Günde en çok kaç toz (koru yalnız Sakin'e açık; ödülü Gölge Mağarası'nı geçmesin). */
export const KORU_TOZ = { bocek: 1, pinarDogru: 3, pinarYanlis: 1, pinarSorusuz: 2 };
export interface Koru { gun: number; bocekler: Array<{ x: number; z: number; faz: number }> }
export function koruUret(gun: number): Koru {
  const r = tohumluRastgele(gun * 4801 + 17);
  const b: Koru["bocekler"] = [];
  let deneme = 0;
  while (b.length < KORU_BOCEK && deneme++ < 400) {
    const x = 1 + r() * (KORU.gen - 2), z = 3 + r() * (KORU.der - 5);
    if (b.some((p) => Math.hypot(p.x - x, p.z - z) < 1.8)) continue;
    b.push({ x, z, faz: r() * 6.28 });
  }
  return { gun, bocekler: b };
}

// ---- kayıt -------------------------------------------------------------------------
export interface GolgeDurum {
  /** En derin GEÇİLEN kat (0: hiç). */
  enDerin: number;
  /** Toplam dost edilen gölgecik. */
  dost: number;
  /** Büyük Gölge dost oldu mu (Kahraman). */
  buyuk: boolean;
  /** Korunun günlük durumu. */
  koru: { gun: number; toplanan: number[]; pinar: boolean };
}
export const yeniGolge = (): GolgeDurum => ({ enDerin: 0, dost: 0, buyuk: false, koru: { gun: 0, toplanan: [], pinar: false } });
export function golgeCoz(v: unknown): GolgeDurum {
  const t = yeniGolge();
  if (!v || typeof v !== "object") return t;
  const o = v as Partial<GolgeDurum>;
  t.enDerin = Math.max(0, Math.min(GOLGE_KAT_SAYISI, Math.floor(Number(o.enDerin) || 0)));
  t.dost = Math.max(0, Math.floor(Number(o.dost) || 0));
  t.buyuk = o.buyuk === true;
  const k = o.koru as GolgeDurum["koru"] | undefined;
  if (k && typeof k === "object") {
    t.koru.gun = Math.max(0, Math.floor(Number(k.gun) || 0));
    if (Array.isArray(k.toplanan)) t.koru.toplanan = [...new Set(k.toplanan.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < KORU_BOCEK))];
    t.koru.pinar = k.pinar === true;
  }
  return t;
}
/** Hangi kattan girilir: en derin geçilenin bir altı; son kat da geçildiyse baştan (tekrar oynanır). */
export const girisKati = (g: GolgeDurum) => (g.enDerin >= GOLGE_KAT_SAYISI ? 1 : g.enDerin + 1);
export function koruBugun(g: GolgeDurum, gun: number) {
  if (g.koru.gun !== gun) g.koru = { gun, toplanan: [], pinar: false };
  return g.koru;
}
