// 🐔 Kelime Çiftliği — HAYVAN ÜRÜNÜNDE SORU (kurallar; React/three yok).
//
// Tarladaki hasat sorusunun (`_ciftlikHasatSoru.ts`, plan §9.6) aynısı kümeste ve ahırda:
//  1. Ürünü hazır en az 2 hayvan varken ve soru temposu izin verince hazır hayvanların BAŞININ
//     ÜSTÜNDE birer resimli kart belirir; kelime SESLE sorulur. Kart sayısı = şık sayısı.
//  2. Doğru kartlı hayvandan ürünü toplayan normal ürününe ek `hasatBonusu` kadar fazla alır (+ 🌟).
//  3. Yanlış kartlı hayvandan normal ürün (CEZA YOK); doğru kart yeşil yanar, kelime yeniden söylenir.
//  4. Kartlı hayvandan ürün ses bitmeden alınmaz; kartsız hayvanlar normal toplanır, cevap sayılmaz.
//  5. Kartlı hayvanlar soru açıkken YERİNDE durur (`gezinmeKilidi`), kart hayvanı izler.
//  6. Soru, çocuk o gün bir hayvan ürünü TOPLADIKTAN sonra gelir (yoldan geçerken yok); soru arası
//     tarla sorusuyla ORTAKTIR (oyun aynı zamanlayıcıyı kullanır).
// Oyun (`CiftlikGame.tsx`) ve bekçi (`ciftlikHayvanSoru.test.ts`) AYNI işlevleri çağırır.
import { HASAT_SORU, enYakinAyriklar, hasatBonusu, oncelikliNokta, type Kare } from "./_ciftlikHasatSoru";
import { cevapYaz, type CiftlikSorusu } from "./_ciftlikSoru";
import { sepeteEkle, type CiftlikDurum } from "./_ciftlikMantik";
export const HAYVAN_SORU = {
  /** En çok kart (= şık) — tarladakiyle aynı. */
  kart: HASAT_SORU.kart,
  /** Bundan az hazır hayvan varsa soru kurulmaz (iki şıksız soru olmaz). */
  enAz: 2,
  /** Soru açıkken kartsız gezginlerin kartlı hayvandan uzak durduğu çember (blok). */
  aralik: 1.25,
  /** Kartlı hayvanlar arası en az uzaklık (kuzey-güney ×`EKRAN_Z`): kartlar 1,4 kat büyüyünce (`CIFTLIK_KART_OLCEK`, 23 Kasım 2026)
   *  ekranda üst üste binmesin. Kartsızların uzak durduğu çember yine `aralik`. */
  kartAralik: 1.6,
  /** Çocuk hayvanlara en çok bu kadar uzakken soru kurulur (kartları görsün). */
  gorus: HASAT_SORU.gorus,
  /** Son sorudan beri en az bu kadar hayvan ürünü toplanmış olmalı (o işe başlamış olsun). */
  onceToplama: 1,
  /** Kartlar açıldıktan sonra bu kadar ms cevapsız kalırsa soru kapanır (yazılmaz). */
  sureMs: HASAT_SORU.sureMs,
  /** Kartlı hayvan bu kadar yakın ve öndeyse düğme ÖNCE ona gider (ürünlü hayvan seçimi 1.3 içindedir). */
  oncelik: 1.6,
} as const;

export interface HayvanKart { id: number; x: number; z: number }

/**
 * Kart konacak hayvanlar: ürünü HAZIR olan, `haric`te olmayan (kümesten kaçmış vb.), çocuğa en yakın,
 * birbirinden `aralik` kadar ayrık en çok `n` hayvan. `enAz`dan azsa null (soru sorulmaz).
 */
/** Ekranda kuzey-güney uzaklığının kısalma katı (eğik kamera; 23 Kasım 2026 ölçümü: iki tavuk kartı üst üste duruyordu). */
export const EKRAN_Z = 0.7;
export function hayvanSoruAdaylari(
  hayvanlar: ReadonlyArray<{ id: number; urunHazir: boolean }>,
  konum: (id: number) => Kare | null,
  ox: number, oz: number,
  haric: ReadonlySet<number> = new Set(),
  n: number = HAYVAN_SORU.kart,
): HayvanKart[] | null {
  const adaylar: HayvanKart[] = [];
  for (const h of hayvanlar) {
    if (!h.urunHazir || haric.has(h.id)) continue;
    const p = konum(h.id);
    if (p) adaylar.push({ id: h.id, x: p.x, z: p.z });
  }
  // Kamera eğik bakar: kuzey-güney ayrılığı ekranda kısalır (×EKRAN_Z), kartlar ekranda üst üste binmesin.
  const out = enYakinAyriklar(adaylar, (a) => a, ox, oz, n, (a, b) => Math.hypot(a.x - b.x, (a.z - b.z) * EKRAN_Z) >= HAYVAN_SORU.kartAralik, HAYVAN_SORU.gorus);
  return out.length >= HAYVAN_SORU.enAz ? out : null;
}

/**
 * Soruyu kur: izin yoksa (tempo) ya da soru kurulamazsa null — oyun sorusuz sürer, ürün normal.
 * Yeni kartta şık az gelebilir: kart sayısı şık sayısına iner; hedef her zaman şıklardadır.
 */
export function hayvanSoruKur(
  adaylar: readonly HayvanKart[] | null,
  izin: boolean,
  kur: (enCok: number) => CiftlikSorusu | null,
): { s: CiftlikSorusu; hayvan: HayvanKart[] } | null {
  if (!izin || !adaylar || adaylar.length < HAYVAN_SORU.enAz) return null;
  const q = kur(adaylar.length);
  if (!q) return null;
  let secenekler = q.secenekler;
  if (secenekler.length > adaylar.length) secenekler = [q.hedef, ...secenekler.filter((o) => o.id !== q.hedef.id)].slice(0, adaylar.length);
  if (secenekler.length < HAYVAN_SORU.enAz) return null;
  return { s: { hedef: q.hedef, secenekler }, hayvan: adaylar.slice(0, secenekler.length) };
}

/** Açık soru durumunun bu kurallara gereken kısmı (oyunun `MadenSoru`su bunu taşır). */
export interface HayvanSoruHali { hayvan?: readonly HayvanKart[]; acik: boolean; bitti: boolean; s: CiftlikSorusu }

export type ToplamaKarari = { tur: "normal" } | { tur: "dinle" } | { tur: "cevap"; n: number };
/** Hayvana "topla" denince: kartsızsa normal; kartlı ve ses bitmediyse BEKLE; kartlı ve açıksa cevap. */
export function hayvanToplamaKarari(q: HayvanSoruHali | null, id: number): ToplamaKarari {
  if (!q?.hayvan || q.bitti) return { tur: "normal" };
  const n = q.hayvan.findIndex((h) => h.id === id);
  if (n < 0) return { tur: "normal" };
  return q.acik ? { tur: "cevap", n } : { tur: "dinle" };
}

/**
 * Kartlı hayvanın ürünü toplandı (normal ürün `hayvanTopla` ile ZATEN sepette): cevap SRS'e yazılır
 * (`cevapYaz` → `recordGameAnswer`, yanlışta `enqueueRetryItem`); doğruysa fazladan `hasatBonusu`
 * kadar ürün sepete girer. Yanlışta hiçbir şey eksilmez.
 */
export function hayvanCevabi(d: CiftlikDurum, q: HayvanSoruHali, n: number, urun: string): { dogru: boolean; bonus: number } {
  const dogru = cevapYaz(q.s, q.s.secenekler[n].id);
  const bonus = dogru ? hasatBonusu(!!d.esya["atolye:eldiven"]) : 0;
  if (bonus > 0) sepeteEkle(d, urun, bonus);
  // 🌟 Kelime yıldızını oyun, öteki sorularla aynı yoldan verir (`yildizVer` → `yildizKazan`).
  return { dogru, bonus };
}

/** Soru cevapsız kapanmalı mı? Süre doldu ya da doğru hayvanın ürünü artık yok (yardımcı topladı, gün döndü). */
export function hayvanSoruBitmeli(q: HayvanSoruHali, hayvanlar: ReadonlyArray<{ id: number; urunHazir: boolean }>, gecen: number): boolean {
  if (!q.hayvan) return false;
  const dk = q.hayvan[q.s.secenekler.findIndex((o) => o.id === q.s.hedef.id)];
  const dh = dk ? hayvanlar.find((h) => h.id === dk.id) : undefined;
  return gecen > HAYVAN_SORU.sureMs || !dh || !dh.urunHazir;
}

/** Soru açıkken (cevaplanmamışken) düğme hangi kartlı hayvana gider? −1 = hiçbiri. */
export function oncelikliHayvan(q: HayvanSoruHali | null, ox: number, oz: number, yon: number): number {
  if (!q?.hayvan || q.bitti) return -1;
  return oncelikliNokta(q.hayvan, ox, oz, yon, HAYVAN_SORU.oncelik);
}

// ---- Gezinme (sahnedeki her gezgin AYNI adımı atar) --------------------------------------
export interface GezginHal { x: number; z: number; hx: number; hz: number; bekle: number; hiz: number; yon: number; takildi?: number }

/** Kartlı hayvan soru boyunca yerinde durur: hedefi kendi yeri, yeni hedef seçmez. Her karede çağrılır. */
export function gezinmeKilidi(g: GezginHal) {
  g.hx = g.x; g.hz = g.z;
  g.bekle = Math.max(g.bekle, 0.5);
}

/** Nokta, kartlı hayvanların `HAYVAN_SORU.aralik` çevresinin içinde mi? İçindeyse en yakın merkez. */
function yasakMerkez(x: number, z: number, yasak: readonly Kare[]): Kare | null {
  let en: Kare | null = null, enM: number = HAYVAN_SORU.aralik;
  for (const k of yasak) { const m = Math.hypot(x - k.x, z - k.z); if (m < enM) { enM = m; en = k; } }
  return en;
}
const yasakta = (x: number, z: number, yasak: readonly Kare[]) => yasakMerkez(x, z, yasak) !== null;

/**
 * Bir gezginin bir karelik yürüyüşü (sahnenin `gezdir`i bunu çağırır). Döner: yürüdü mü (1/0).
 * `yeniHedef` beklemesi biten gezgine yeni hedef verir; `puf` düz yol yoksa ışınlanma parıltısı.
 * `yasak`: soru açıkken KARTLI hayvanların yeri — kartsız gezgin bunların `HAYVAN_SORU.aralik`
 * çevresine girmez (iki tavuk tek kartın altında kalmasın); zaten içerideyse dışarı yürür.
 */
export function gezginAdim(
  g: GezginHal, dt: number,
  uygun: (x: number, z: number) => boolean,
  yeniHedef: () => readonly [number, number] | null,
  puf: (x: number, z: number) => void,
  yasak: readonly Kare[] = [],
): number {
  // 🐔 Kartlı hayvanın çevresindeyse: önce dışarı (sıkışma yok — yol yoksa çevrenin dışına "puf").
  const ic = yasak.length ? yasakMerkez(g.x, g.z, yasak) : null;
  if (ic) {
    const a0 = Math.atan2(g.x - ic.x, g.z - ic.z) || 0, adim = Math.max(g.hiz, 1) * dt;
    for (const da of [0, 0.6, -0.6, 1.2, -1.2]) {
      const nx = g.x + Math.sin(a0 + da) * adim, nz = g.z + Math.cos(a0 + da) * adim;
      if (Math.hypot(nx - ic.x, nz - ic.z) > Math.hypot(g.x - ic.x, g.z - ic.z) && uygun(Math.floor(nx), Math.floor(nz))) {
        g.x = nx; g.z = nz; g.hx = nx; g.hz = nz; g.bekle = 0.2;
        g.yon = a0 + da;
        return 1;
      }
    }
    // Hiçbir yöne açılamıyor (çit dibi): çevrenin hemen dışındaki ilk yürünür noktaya geç.
    for (let i = 0; i < 24; i++) {
      const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 12), r = HAYVAN_SORU.aralik + 0.15;
      const px = ic.x + Math.sin(a) * r, pz = ic.z + Math.cos(a) * r;
      if (uygun(Math.floor(px), Math.floor(pz)) && !yasakta(px, pz, yasak)) {
        puf(g.x, g.z); g.x = g.hx = px; g.z = g.hz = pz; puf(px, pz); g.bekle = 0.3;
        return 0;
      }
    }
    return 0;
  }
  const dx = g.hx - g.x, dz = g.hz - g.z, m = Math.hypot(dx, dz);
  let hizOran = 0;
  if (m > 0.08 && g.bekle <= 0) {
    const adim = Math.min(m, g.hiz * dt);
    const nx = g.x + (dx / m) * adim, nz = g.z + (dz / m) * adim;
    if (yasak.length && yasakta(nx, nz, yasak)) { g.bekle = 0.3; g.hx = g.x; g.hz = g.z; }   // kartlının çevresi engel
    else if (uygun(Math.floor(nx), Math.floor(nz))) { g.x = nx; g.z = nz; hizOran = 1; g.takildi = 0; }
    else if ((g.takildi = (g.takildi ?? 0) + 1) > 5 && !yasakta(g.hx, g.hz, yasak)) {
      // Düz çizgide yol yok (çit/gölet arkası): küçük bir "puf" ile hedefe geç.
      puf(g.x, g.z);
      g.x = g.hx; g.z = g.hz; g.takildi = 0;
      puf(g.x, g.z);
    } else { g.bekle = 0.3; g.hx = g.x; g.hz = g.z; }
    let fark = Math.atan2(dx, dz) - g.yon;
    fark = Math.atan2(Math.sin(fark), Math.cos(fark));
    g.yon += fark * Math.min(1, dt * 8);
  } else {
    g.bekle -= dt;
    if (g.bekle <= 0 && m <= 0.08) {
      const k = yeniHedef();
      if (k && !yasakta(k[0], k[1], yasak)) { g.hx = k[0]; g.hz = k[1]; }
      g.bekle = 0.6 + Math.random() * 2.4;
    }
  }
  return hizOran;
}
