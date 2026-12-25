// 🌳 Harf Bahçem — 3B blok sahne (düz three.js; R3F değil).
//
// Kullanıcı (4 Aralık 2026): "Harf bahçemi Minecraft gibi 3B yapsan olmaz mı; çiçekler, ağaçlar 3B gözüksün,
// istersek içinde gezebilelim." Bahçe GÖKTE YÜZEN bir blok adacık: her usta harf bir küp çiçek; ödül eşyaları
// (cami, yol, bank, fener, şadırvan…) ve biten konu ağaçları `lib/bahceDuzen.ts`ten gelir.
// Görünüş (8 Aralık 2026, "arka plan güzel değil"): Survival Academy'nin Derin Diyar gökleri — camgöbeği tepe,
// ılık krem ufuk, uzakta mavi pus (hava perspektifi), katmanlı kaya, aşağıda bulut denizi.
//
// ⚠️ SAHNE YALNIZ GÖSTERİR: neyin çiçek olacağını `Bahce.tsx`teki `buildGarden` SRS'ten türetir; eşya
// taşınınca sahne yalnız HABER VERİR (`olay.degisti`), kaydı sayfa yazar. Bekçi: `bahce3b.test.ts`.
// ⚠️ Küpler InstancedMesh yığınlarıdır: 667 çiçek × ~7 küp tek tek Mesh olsaydı binlerce çizim çağrısı ederdi.
// ⚠️ GÖLGE HARİTASI KENDİLİĞİNDEN GÜNCELLENMEZ (`shadowMap.autoUpdate = false`): bahçe duruyor, her karede
// gölge çizmek telefonda boşa iş. Yalnız bir şey değişince (çiçek açar, eşya taşınır) yeniden çizilir; Mim ve
// kelebekler bu yüzden gölge DÜŞÜRMEZ, altlarında yuvarlak gölge lekesi var.
// ⚠️ KAMERA YATMAZ ve gezerken yönü SABİTTİR (Koşusu'ndaki "kamera oynaması gözü yoruyor" kuralı).
import * as THREE from "three";
import { createAdaptiveResolution, mobilKalite } from "./games/_perf";
import { hareketKatsayisi } from "@/lib/gameFeel";
import { ALAN, IZ, bosYerBul, izKutusu, yerUygun, type Esya, type Kutu } from "@/lib/bahceDuzen";

export interface Bahce3BCicek { x: number; d: number; hue: number; kind: "flower" | "bud"; seed: number }
export interface Bahce3BVeri { flowers: Bahce3BCicek[]; mastered: number }
export type Bahce3BEvre = "morning" | "noon" | "evening" | "night";

/** Adacığın yarı kenarı (blok). Çit bunun hemen içinde durur. */
export const ADA = 16;
/** Çiçek ızgarası: hücre aralığı ve bir kenardaki hücre sayısı (1444 hücre ≥ 667 öğe + eşyaların altı). */
export const HUCRE = 0.75, HUCRE_N = 38;
const YURUME = 5.2, SINIR = ALAN - 0.4;

// Gök: tepe, ufuk, ufkun altı, güneş parıltısı (Derin Diyar paleti gündüz; sabah/akşam/gece ondan türetildi).
const GOK: Record<Bahce3BEvre, { tepe: number; ufuk: number; alt: number; pus: number; parilti: number; pAmt: number; isik: number; isikRenk: number; ortam: number; gunes: [number, number, number] }> = {
  morning: { tepe: 0x4a9be6, ufuk: 0xffe6cc, alt: 0xcfe0f2, pus: 0xd8e6f4, parilti: 0xffd6a0, pAmt: 0.55, isik: 1.1, isikRenk: 0xfff0dc, ortam: 0.95, gunes: [-0.6, 0.45, -0.65] },
  noon: { tepe: 0x2f86de, ufuk: 0xdcefff, alt: 0x9cc2e6, pus: 0xb6d4f0, parilti: 0xfff0c8, pAmt: 0.3, isik: 1.2, isikRenk: 0xfff7e8, ortam: 1.0, gunes: [0.35, 0.8, -0.5] },
  evening: { tepe: 0x3f6ab8, ufuk: 0xffc89e, alt: 0xc9a6a8, pus: 0xd9c4c4, parilti: 0xff7a3c, pAmt: 0.85, isik: 0.95, isikRenk: 0xffc89a, ortam: 0.8, gunes: [0.7, 0.22, -0.68] },
  night: { tepe: 0x06112e, ufuk: 0x22336a, alt: 0x0e1a3c, pus: 0x1b2852, parilti: 0x9fb4ff, pAmt: 0.15, isik: 0.42, isikRenk: 0xb8c8ff, ortam: 0.55, gunes: [-0.4, 0.6, -0.7] },
};

const kar = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const strKar = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };

/**
 * Çiçeğin hücresi: karmadan seçilir, doluysa sıradaki boş hücreye kayar. Ortadaki 4×4 Mim'e ayrılır;
 * `ayrik` eşyaların taban izleridir (yolun, caminin üstünde çiçek bitmez).
 */
export function cicekHucreleri(tohumlar: number[], ayrik: Kutu[] = []): Array<{ x: number; z: number }> {
  const dolu = new Uint8Array(HUCRE_N * HUCRE_N);
  const orta = HUCRE_N / 2;
  for (let z = orta - 2; z < orta + 2; z++) for (let x = orta - 2; x < orta + 2; x++) dolu[z * HUCRE_N + x] = 1;
  const merkez = (h: number) => (h - orta + 0.5) * HUCRE;
  if (ayrik.length) for (let hz = 0; hz < HUCRE_N; hz++) for (let hx = 0; hx < HUCRE_N; hx++) {
    const x = merkez(hx), z = merkez(hz);
    if (ayrik.some((k) => x > k.x0 - 0.3 && x < k.x1 + 0.3 && z > k.z0 - 0.3 && z < k.z1 + 0.3)) dolu[hz * HUCRE_N + hx] = 1;
  }
  return tohumlar.map((t) => {
    let i = Math.floor(kar(t * 913.7 + 1.3) * dolu.length) % dolu.length;
    for (let k = 0; k < dolu.length && dolu[i]; k++) i = (i + 7919) % dolu.length;
    dolu[i] = 1;
    return { x: merkez(i % HUCRE_N), z: merkez(Math.floor(i / HUCRE_N)) };
  });
}

/** Küp: konum, boyut, renk; `ry` dönme (yaw), `parla` ışık almayan (gece yanan) yüzey. */
interface Kup { x: number; y: number; z: number; sx: number; sy: number; sz: number; renk: number; cicek?: number; ry?: number }
interface Model { kup: Kup[]; parla: Kup[] }

export interface Bahce3BOlay {
  /** Çocuk bir eşyayı taşıdı ya da döndürdü (kaydı sayfa yazar). */
  degisti(e: Esya): void;
  /** Düzenlemede seçili eşya değişti. */
  secildi(id: string | null): void;
}

export interface Bahce3B {
  veri(v: Bahce3BVeri, yeniAcan: number): void;
  esyalar(liste: Esya[]): void;
  gez(acik: boolean): void;
  duzenle(acik: boolean): void;
  /** Sürükleme (dokunuşun başladığı yerden piksel farkı): gezerken yön çubuğu, öteki kiplerde kamerayı çevirir. */
  surukle(dx: number, dy: number, bitti?: boolean): void;
  /** Klavye yönü; x sağ (+1), z ileri (+1). */
  tus(x: number, z: number): void;
  /** Düzenlemede: ekran noktasındaki (−1..1) eşyayı yakalar. Eşya yoksa seçimi bırakır ve false döner. */
  tut(nx: number, ny: number): boolean;
  tasi(nx: number, ny: number): void;
  birak(): void;
  dondur(): void;
  kapat(): void;
}

// ---------------------------------------------------------------------------------------------------------
// Eşya modelleri (yerel koordinat: taban izinin ortası 0,0; ÖNÜ −z yönüne bakar)
// ---------------------------------------------------------------------------------------------------------
const TAS = [0xb3ada2, 0xc4bdb0, 0xa29c91, 0xbab3a5];
const KURSUN = 0x8d99a6, KURSUN_KOYU = 0x76828f, KREM = 0xf2ead8, KREM_KOYU = 0xe2d7c0, ALTIN = 0xe8b73c, AHSAP = 0xa86a3c;

function modelKur(e: Esya, gece: boolean, hsl: (h: number, s: number, l: number) => number): Model {
  const kup: Kup[] = [], parla: Kup[] = [];
  const k = (x: number, y: number, z: number, sx: number, sy: number, sz: number, renk: number, ry?: number) => kup.push({ x, y: y + sy / 2, z, sx, sy, sz, renk, ry });
  const p = (x: number, y: number, z: number, sx: number, sy: number, sz: number, renk: number) => parla.push({ x, y: y + sy / 2, z, sx, sy, sz, renk });
  const pencere = gece ? 0xffd27a : 0x2f4f86;
  const pen = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => (gece ? p : k)(x, y, z, sx, sy, sz, pencere);
  const t = strKar(e.id);
  switch (e.tur) {
    case "yol": { // düzensiz taş döşeme, aralarında çimen görünür
      for (let r = 0; r < 5; r++) {
        const z = -1.2 + r * 0.6, kay = r % 2 ? 0.27 : 0;
        for (let c = 0; c < 3; c++) {
          const x = -0.55 + c * 0.55 + kay;
          if (Math.abs(x) > 0.75) continue;
          const n = kar(t * 50 + r * 7 + c * 3);
          k(x, 0, z + (n - 0.5) * 0.08, 0.48 - n * 0.06, 0.07 + n * 0.02, 0.5 - n * 0.05, TAS[Math.floor(n * 4) % 4]);
        }
      }
      break;
    }
    case "meydan": { // açık renk kare kaldırım, kenarı koyu
      for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) {
        const n = kar(t * 31 + i * 5 + j * 11);
        k(-4.5 + i, 0, -1.5 + j, 0.94, 0.06 + n * 0.01, 0.94, (i + j) % 2 ? 0xe4dac6 : 0xd5c9b2);
      }
      for (const z of [-2.15, 2.15]) k(0, 0, z, 10, 0.1, 0.2, 0xb9ad96);
      break;
    }
    case "bank": {
      k(0, 0.45, 0.02, 2, 0.1, 0.56, AHSAP);
      k(0, 0.6, 0.3, 2, 0.12, 0.08, AHSAP); k(0, 0.82, 0.3, 2, 0.12, 0.08, AHSAP);
      for (const x of [-0.85, 0.85]) { k(x, 0, 0, 0.12, 0.45, 0.5, 0x3d3f42); k(x, 0.45, 0.3, 0.12, 0.55, 0.1, 0x3d3f42); k(x, 0.62, 0, 0.12, 0.08, 0.5, 0x3d3f42); }
      break;
    }
    case "fener": {
      k(0, 0, 0, 0.36, 0.22, 0.36, 0x2e3b33);
      k(0, 0.22, 0, 0.13, 2.05, 0.13, 0x2e3b33);
      k(0, 2.25, 0, 0.5, 0.08, 0.5, 0x2e3b33);
      p(0, 2.33, 0, 0.36, 0.42, 0.36, gece ? 0xffd27a : 0xfff3cf);
      k(0, 2.75, 0, 0.52, 0.1, 0.52, 0x2e3b33); k(0, 2.85, 0, 0.18, 0.16, 0.18, 0x2e3b33);
      break;
    }
    case "meyve": {
      k(0, 0, 0, 0.42, 1.7, 0.42, 0x7a5236);
      for (let dy = 0; dy < 3; dy++) {
        const w = dy === 2 ? 0 : 1;
        for (let dx = -w; dx <= w; dx++) for (let dz = -w; dz <= w; dz++) {
          const n = kar(t * 17 + dx * 3.3 + dz * 7.7 + dy * 1.9);
          k(dx * 0.72, 1.5 + dy * 0.72, dz * 0.72, 0.74, 0.74, 0.74, hsl(112, 0.5, 0.36 + n * 0.08));
        }
      }
      for (let i = 0; i < 9; i++) {
        const a = kar(t * 9 + i) * Math.PI * 2, h = 1.6 + kar(t * 5 + i * 3) * 1.4;
        k(Math.cos(a) * 1.12, h, Math.sin(a) * 1.12, 0.24, 0.24, 0.24, i % 4 ? 0xe23b3b : 0xf2c14e);
      }
      break;
    }
    case "selvi": {
      k(0, 0, 0, 0.28, 0.6, 0.28, 0x6b4a32);
      const kat: Array<[number, number]> = [[0.95, 1.3], [0.85, 1.2], [0.7, 1.1], [0.52, 0.9], [0.3, 0.7]];
      let y = 0.4;
      kat.forEach(([w, h], i) => { k(0, y, 0, w, h, w, hsl(138, 0.42, 0.24 + i * 0.025)); y += h * 0.85; });
      break;
    }
    case "sadirvan": {
      k(0, 0, 0, 2.5, 0.12, 2.5, 0xc9bfac);
      k(0, 0.12, 0, 2.1, 0.42, 2.1, TAS[1]); k(0, 0.12, 0, 2.1, 0.42, 2.1, TAS[1], Math.PI / 4);
      k(0, 0.5, 0, 1.8, 0.05, 1.8, 0x4fa8e0); k(0, 0.5, 0, 1.8, 0.05, 1.8, 0x4fa8e0, Math.PI / 4);
      k(0, 0.5, 0, 0.5, 0.9, 0.5, KREM); k(0, 1.4, 0, 0.8, 0.16, 0.8, KREM_KOYU);
      for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) k(x, 0.5, z, 0.16, 1.75, 0.16, KREM_KOYU);
      k(0, 2.25, 0, 2.5, 0.16, 2.5, KURSUN_KOYU);
      k(0, 2.41, 0, 1.7, 0.36, 1.7, KURSUN); k(0, 2.77, 0, 1.1, 0.3, 1.1, KURSUN); k(0, 3.07, 0, 0.5, 0.22, 0.5, KURSUN);
      k(0, 3.29, 0, 0.08, 0.4, 0.08, ALTIN);
      break;
    }
    case "cami": {
      // Avlu tabanı ve ana kütle (harim)
      k(0, 0, 0, 8, 0.3, 7, 0xd8d0c0);
      k(0, 0.3, 0.9, 6, 3.3, 4.6, KREM);
      for (let i = -2; i <= 2; i++) k(i * 1.2, 3.6, 0.9, 0.2, 0.25, 4.6, KREM_KOYU); // saçak dişleri
      k(0, 3.6, 0.9, 6.3, 0.15, 4.9, KREM_KOYU);
      // Kubbe: kasnak + basamaklı kurşun kubbe + alem
      k(0, 3.75, 0.9, 4, 0.7, 4, KREM);
      for (const x of [-2.1, 2.1]) for (const z of [-1.2, 3]) k(x, 3.75, z, 0.55, 1.0, 0.55, KREM_KOYU); // ağırlık kuleleri
      k(0, 4.45, 0.9, 3.7, 0.55, 3.7, KURSUN); k(0, 5.0, 0.9, 3.0, 0.5, 3.0, KURSUN);
      k(0, 5.5, 0.9, 2.1, 0.45, 2.1, KURSUN); k(0, 5.95, 0.9, 1.1, 0.35, 1.1, KURSUN_KOYU);
      k(0, 6.3, 0.9, 0.12, 0.7, 0.12, ALTIN); k(0, 6.9, 0.9, 0.3, 0.12, 0.12, ALTIN);
      // Son cemaat yeri: revak, sütunlar, üç küçük kubbe
      k(0, 2.4, -2.35, 6.2, 0.3, 1.9, KREM_KOYU);
      for (const x of [-2.8, -0.95, 0.95, 2.8]) { k(x, 0.3, -3.05, 0.3, 2.1, 0.3, KREM); k(x, 2.1, -3.05, 0.45, 0.3, 0.45, KREM_KOYU); }
      for (const x of [-1.9, 0, 1.9]) { k(x, 2.7, -2.35, 1.2, 0.3, 1.2, KURSUN); k(x, 3.0, -2.35, 0.6, 0.25, 0.6, KURSUN_KOYU); }
      // Kapı ve pencereler (gece içeriden ışık yanar)
      k(0, 0.3, -1.43, 1.0, 1.8, 0.08, 0x6b3e26); k(0, 2.1, -1.43, 0.6, 0.25, 0.08, 0x6b3e26);
      for (const x of [-2.1, 2.1]) { pen(x, 1.0, -1.43, 0.55, 0.9, 0.06); }
      for (const s of [-1, 1]) for (const z of [-0.4, 0.9, 2.2]) { pen(s * 3.02, 1.0, z, 0.06, 0.9, 0.5); pen(s * 3.02, 2.4, z, 0.06, 0.6, 0.4); }
      for (const x of [-1.6, 0, 1.6]) pen(x, 1.2, 3.22, 0.5, 1.0, 0.06);
      for (const a of [0, 1, 2, 3]) { const an = a * Math.PI / 2 + Math.PI / 4; pen(Math.cos(an) * 1.98, 3.95, 0.9 + Math.sin(an) * 1.98, 0.34, 0.34, 0.34); }
      // Minare: kaide, gövde, şerefe, külah, alem
      const mx = 3.5, mz = -2.9;
      k(mx, 0.3, mz, 1.0, 1.4, 1.0, KREM_KOYU);
      k(mx, 1.7, mz, 0.72, 5.0, 0.72, KREM); k(mx, 1.7, mz, 0.72, 5.0, 0.72, KREM, Math.PI / 4);
      k(mx, 6.7, mz, 1.15, 0.18, 1.15, KREM_KOYU); k(mx, 6.88, mz, 1.15, 0.28, 1.15, 0xd0c4aa); k(mx, 6.88, mz, 0.95, 0.3, 0.95, KREM);
      k(mx, 7.15, mz, 0.58, 1.5, 0.58, KREM); k(mx, 7.15, mz, 0.58, 1.5, 0.58, KREM, Math.PI / 4);
      k(mx, 8.65, mz, 0.62, 0.5, 0.62, KURSUN); k(mx, 9.15, mz, 0.42, 0.55, 0.42, KURSUN); k(mx, 9.7, mz, 0.22, 0.6, 0.22, KURSUN_KOYU);
      k(mx, 10.3, mz, 0.07, 0.55, 0.07, ALTIN);
      if (gece) p(mx, 6.95, mz, 0.85, 0.2, 0.85, 0xffe3a0); // şerefe kandili
      break;
    }
    case "cardak": {
      k(0, 0, 0, 3, 0.1, 3, 0xcdbfa4);
      for (const [x, z] of [[1.3, 1.3], [-1.3, 1.3], [1.3, -1.3], [-1.3, -1.3]]) {
        k(x, 0.1, z, 0.2, 2.3, 0.2, AHSAP);
        for (let i = 0; i < 4; i++) k(x + (kar(t + x * 3 + i) - 0.5) * 0.25, 0.4 + i * 0.5, z + (kar(t + z * 5 + i) - 0.5) * 0.25, 0.26, 0.3, 0.26, i % 2 ? 0xe86aa0 : 0x3f8a3f);
      }
      k(0, 2.4, 0, 3.3, 0.18, 3.3, 0x8a5634);
      k(0, 2.58, 0, 2.7, 0.3, 2.7, 0xb5563a); k(0, 2.88, 0, 1.9, 0.3, 1.9, 0xc0603f); k(0, 3.18, 0, 1.1, 0.28, 1.1, 0xb5563a); k(0, 3.46, 0, 0.35, 0.25, 0.35, 0xb5563a);
      k(0, 0.1, 0, 0.9, 0.08, 0.9, AHSAP); k(0, 0.18, 0, 0.12, 0.5, 0.12, AHSAP); k(0, 0.68, 0, 1.0, 0.08, 1.0, AHSAP);
      break;
    }
    case "havuz": {
      k(0, 0, 0, 3.6, 0.15, 2.6, 0x3a86c4);
      k(0, 0.15, 0, 3.6, 0.06, 2.6, 0x58b4ea);
      for (let i = 0; i < 9; i++) { const x = -1.8 + i * 0.45; k(x, 0, -1.5, 0.45, 0.38, 0.4, TAS[i % 4]); k(x, 0, 1.5, 0.45, 0.38, 0.4, TAS[(i + 2) % 4]); }
      for (let i = 0; i < 7; i++) { const z = -1.5 + i * 0.5; k(-2, 0, z, 0.4, 0.38, 0.5, TAS[(i + 1) % 4]); k(2, 0, z, 0.4, 0.38, 0.5, TAS[(i + 3) % 4]); }
      for (let i = 0; i < 4; i++) {
        const x = (kar(t * 3 + i) - 0.5) * 2.6, z = (kar(t * 7 + i * 2) - 0.5) * 1.6;
        k(x, 0.21, z, 0.45, 0.03, 0.45, 0x4f9a46);
        if (i % 2 === 0) k(x + 0.05, 0.24, z, 0.16, 0.12, 0.16, 0xf29ac0);
      }
      break;
    }
    case "agac": { // biten konu: yuvarlak taç, yaprakların arasında konu renginde çiçek
      const seed = e.seed ?? t, hue = e.hue ?? 120, boy = 2.6 + kar(seed * 9) * 0.8;
      k(0, 0, 0, 0.6, boy, 0.6, 0x7a5236);
      for (let dy = 0; dy < 3; dy++) {
        const w = dy === 2 ? 1 : 2;
        for (let dx = -w; dx <= w; dx++) for (let dz = -w; dz <= w; dz++) {
          if (dy < 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2 && kar(seed * 3 + dx * 5 + dz * 11 + dy) < 0.6) continue;
          const cicekli = kar(seed * 17 + dx * 3.3 + dz * 7.7 + dy * 1.9) < 0.22;
          k(dx * 0.8, boy + dy * 0.8 - 0.2, dz * 0.8, 0.8, 0.8, 0.8, cicekli ? hsl(hue, 0.8, 0.68) : hsl(126, 0.48, 0.34 + kar(dx + dz * 3 + dy * 7 + seed) * 0.08));
        }
      }
      break;
    }
  }
  return { kup, parla };
}

// ---------------------------------------------------------------------------------------------------------

export function bahce3BKur(canvas: HTMLCanvasElement, kutu: HTMLElement, evre: Bahce3BEvre, olay?: Bahce3BOlay): Bahce3B {
  const kalite = mobilKalite();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: kalite.antialias, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = kalite.yumusakGolge ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const golgeTazele = () => { renderer.shadowMap.needsUpdate = true; };
  const boyut = () => ({ w: kutu.clientWidth || 300, h: kutu.clientHeight || 300 });
  const uyarla = createAdaptiveResolution(renderer, boyut, { olcerek: true });
  const g = GOK[evre], gece = evre === "night";
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(g.ufuk);
  scene.fog = new THREE.Fog(new THREE.Color(g.pus).lerp(new THREE.Color(g.ufuk), 0.3), 62, 175);
  const kamera = new THREE.PerspectiveCamera(46, 1, 0.5, 600);

  const atilacak: Array<{ dispose(): void }> = [];
  const sakla = <T extends { dispose(): void }>(o: T) => { atilacak.push(o); return o; };

  // ---- Gök kubbesi (Derin Diyar'ın gök gölgelendiricisi: ufuktan tepeye eğri, güneşin çevresinde hâle) ----
  const gunesYon = new THREE.Vector3(...g.gunes).normalize();
  const kubbe = new THREE.Mesh(
    sakla(new THREE.SphereGeometry(400, 32, 16)),
    sakla(new THREE.ShaderMaterial({
      uniforms: {
        top: { value: new THREE.Color(g.tepe) }, horizon: { value: new THREE.Color(g.ufuk) }, below: { value: new THREE.Color(g.alt) },
        glow: { value: new THREE.Color(g.parilti) }, glowAmt: { value: g.pAmt }, sunDir: { value: gunesYon }, halo: { value: gece ? 0.35 : 1 },
      },
      vertexShader: "varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `
        uniform vec3 top, horizon, below, glow, sunDir; uniform float glowAmt, halo; varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 c = mix(horizon, top, pow(clamp(h, 0.0, 1.0), 0.5));
          c = mix(c, below, smoothstep(0.0, -0.25, h));
          float s = max(dot(d, sunDir), 0.0);
          float band = exp(-abs(h - 0.02) * 6.0);
          c += glow * glowAmt * (pow(s, 5.0) * 0.75 + band * pow(s, 1.6) * 0.55 + band * 0.12);
          c += vec3(1.0, 0.95, 0.85) * halo * pow(s, 48.0) * 0.5;
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    })),
  );
  kubbe.renderOrder = -10; kubbe.frustumCulled = false;
  scene.add(kubbe);

  // Güneş/ay: yumuşak kenarlı ışık diski.
  const diskDoku = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d")!;
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    if (gece) { gr.addColorStop(0, "rgba(255,250,230,1)"); gr.addColorStop(0.32, "rgba(250,244,220,1)"); gr.addColorStop(0.38, "rgba(200,210,255,0.35)"); gr.addColorStop(1, "rgba(160,180,255,0)"); }
    else { gr.addColorStop(0, "rgba(255,255,245,1)"); gr.addColorStop(0.28, "rgba(255,246,210,1)"); gr.addColorStop(0.42, "rgba(255,226,160,0.45)"); gr.addColorStop(1, "rgba(255,220,150,0)"); }
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return sakla(t);
  })();
  const disk = new THREE.Sprite(sakla(new THREE.SpriteMaterial({ map: diskDoku, depthWrite: false, fog: false, transparent: true })));
  disk.scale.setScalar(gece ? 34 : 46); disk.position.copy(gunesYon).multiplyScalar(320); disk.renderOrder = -9;
  scene.add(disk);
  if (gece) { // yıldızlar
    const n = 500, poz = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = kar(i * 1.7) * Math.PI * 2, yk = 0.08 + kar(i * 3.9) * 0.92, r = Math.sqrt(1 - yk * yk);
      poz.set([Math.cos(a) * r * 360, yk * 360, Math.sin(a) * r * 360], i * 3);
    }
    const gg = sakla(new THREE.BufferGeometry()); gg.setAttribute("position", new THREE.BufferAttribute(poz, 3));
    const yildiz = new THREE.Points(gg, sakla(new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 })));
    yildiz.renderOrder = -9; scene.add(yildiz);
  }

  // ---- Işık: gök/yer yarımküresi + sıcak tonlu güneş (gölgeli) ----
  scene.add(new THREE.HemisphereLight(new THREE.Color(g.tepe).lerp(new THREE.Color(0xffffff), 0.55), 0x6f8f58, g.ortam));
  const gunes = new THREE.DirectionalLight(g.isikRenk, g.isik);
  gunes.position.copy(gunesYon).multiplyScalar(40);
  if (gunes.position.y < 18) gunes.position.y = 18; // alçak güneşte gölgeler adacığın dışına uzamasın
  gunes.castShadow = true;
  const sc = gunes.shadow.camera;
  sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 110;
  gunes.shadow.mapSize.set(kalite.yumusakGolge ? 2048 : 1024, kalite.yumusakGolge ? 2048 : 1024);
  gunes.shadow.bias = -0.0008; gunes.shadow.normalBias = 0.04;
  scene.add(gunes);

  const kutuGeo = sakla(new THREE.BoxGeometry(1, 1, 1));
  const mat = sakla(new THREE.MeshLambertMaterial({ color: 0xffffff }));
  const parlaMat = sakla(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), yukari = new THREE.Vector3(0, 1, 0);
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), c0 = new THREE.Color();
  const matris = (k: Kup, e = 1) => m4.compose(v1.set(k.x, k.y * e, k.z), k.ry ? q1.setFromAxisAngle(yukari, k.ry) : q0, v2.set(k.sx * e, k.sy * e, k.sz * e).addScalar(e < 1 ? 0.0001 : 0));
  const yigin = (kupler: Kup[], m: THREE.Material = mat, golgeli = true) => {
    const im = new THREE.InstancedMesh(kutuGeo, m, Math.max(1, kupler.length));
    im.count = kupler.length;
    kupler.forEach((k, i) => { im.setMatrixAt(i, matris(k)); im.setColorAt(i, c0.setHex(k.renk)); });
    im.frustumCulled = false;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = golgeli; im.receiveShadow = true;
    im.computeBoundingSphere();
    return im;
  };
  const hsl = (h: number, s: number, l: number) => c0.setHSL(h / 360, s, l).getHex();

  // ---- Sabit dünya: yüzen adacık (çimen, toprak kuşağı, katmanlı kaya), çit ----
  const zemin: Kup[] = [], kaya: Kup[] = [];
  for (let z = -ADA; z < ADA; z++) for (let x = -ADA; x < ADA; x++) {
    // Çimen rengi kaba lekelerle dalgalanır (dama tahtası değil): uzaktan çayır gibi okunur.
    const leke = kar(Math.floor(x / 3) * 13 + Math.floor(z / 3) * 7) * 0.5 + kar(x * 31 + z * 17) * 0.5;
    zemin.push({ x: x + 0.5, y: -0.2, z: z + 0.5, sx: 1, sy: 0.4, sz: 1, renk: hsl(102 + leke * 16, 0.5, 0.47 + leke * 0.07) });
  }
  zemin.push({ x: 0, y: -0.95, z: 0, sx: ADA * 2, sy: 1.1, sz: ADA * 2, renk: 0x8a5a3a });
  // Kenardan sarkan çimen saçakları
  for (let i = 0; i < 64; i++) {
    const kenar = i % 4, u = (kar(i * 7.3) - 0.5) * (ADA * 2 - 1), uz = 0.3 + kar(i * 2.1) * 0.9;
    const x = kenar === 0 ? -ADA - 0.05 : kenar === 1 ? ADA + 0.05 : u, z = kenar === 2 ? -ADA - 0.05 : kenar === 3 ? ADA + 0.05 : u;
    zemin.push({ x, y: -uz / 2 - 0.05, z, sx: kenar < 2 ? 0.12 : 0.5, sy: uz, sz: kenar < 2 ? 0.5 : 0.12, renk: hsl(110, 0.48, 0.42) });
  }
  // Katmanlı kaya: ters basamaklı koni, her sütun derinliğine göre renk kuşaklarına bölünür (BotW platoları).
  const KUSAK = [0xb59d86, 0xa08a75, 0xc0aa90, 0x8f7c6c, 0xa69078];
  for (let z = -ADA; z < ADA; z += 2) for (let x = -ADA; x < ADA; x += 2) {
    const cx = x + 1, cz = z + 1, r = Math.max(Math.abs(cx), Math.abs(cz)) / ADA, yuvarlak = Math.hypot(cx, cz) / (ADA * 1.2);
    const derin = 2 + Math.pow(Math.max(0, 1 - Math.max(r * 0.55, yuvarlak)), 1.2) * 16 + kar(cx * 3 + cz * 7) * 2.5;
    for (let y0 = 1.5, b = 0; y0 < derin; b++) {
      const h = Math.min(1.6 + kar(b * 5 + cx) * 0.6, derin - y0);
      kaya.push({ x: cx, y: -y0 - h / 2, z: cz, sx: 2, sy: h, sz: 2, renk: KUSAK[(b + Math.floor(kar(cx + cz) * 2)) % KUSAK.length] });
      y0 += h;
    }
  }
  // Çit
  for (let i = -ADA + 1; i <= ADA - 1; i += 2) for (const [a, b] of [[i, -ADA + 0.3], [i, ADA - 0.3], [-ADA + 0.3, i], [ADA - 0.3, i]]) {
    zemin.push({ x: a, y: 0.55, z: b, sx: 0.28, sy: 1.1, sz: 0.28, renk: 0xb98a5a });
  }
  for (const yy of [0.45, 0.85]) {
    zemin.push({ x: 0, y: yy, z: -ADA + 0.3, sx: ADA * 2 - 0.6, sy: 0.14, sz: 0.12, renk: 0xcfa474 }, { x: 0, y: yy, z: ADA - 0.3, sx: ADA * 2 - 0.6, sy: 0.14, sz: 0.12, renk: 0xcfa474 });
    zemin.push({ x: -ADA + 0.3, y: yy, z: 0, sx: 0.12, sy: 0.14, sz: ADA * 2 - 0.6, renk: 0xcfa474 }, { x: ADA - 0.3, y: yy, z: 0, sx: 0.12, sy: 0.14, sz: ADA * 2 - 0.6, renk: 0xcfa474 });
  }
  scene.add(yigin(zemin), yigin(kaya, mat, false));

  // ---- Uzak manzara: küçük yüzen adacıklar (hava perspektifiyle pusa karışır) ve aşağıda bulut denizi ----
  const uzak: Array<{ o: THREE.Object3D; y: number; f: number }> = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4, r = 58 + kar(i * 3.3) * 34, boy = 3 + Math.floor(kar(i * 5.1) * 3);
    const k: Kup[] = [];
    for (let z = -boy; z < boy; z++) for (let x = -boy; x < boy; x++) {
      if (Math.hypot(x + 0.5, z + 0.5) > boy) continue;
      k.push({ x: x + 0.5, y: -0.2, z: z + 0.5, sx: 1, sy: 0.4, sz: 1, renk: hsl(104, 0.5, 0.48 + kar(x * 3 + z + i) * 0.06) });
      const d = 1 + (1 - Math.hypot(x, z) / boy) * boy * 1.4;
      k.push({ x: x + 0.5, y: -0.4 - d / 2, z: z + 0.5, sx: 1, sy: d, sz: 1, renk: KUSAK[(x + z + 10) % KUSAK.length] });
    }
    k.push({ x: 0, y: 1.2, z: 0, sx: 0.5, sy: 2.4, sz: 0.5, renk: 0x7a5236 }, { x: 0, y: 3, z: 0, sx: 2.2, sy: 1.8, sz: 2.2, renk: hsl(120, 0.45, 0.36) }, { x: 0, y: 4.2, z: 0, sx: 1.2, sy: 0.8, sz: 1.2, renk: hsl(120, 0.45, 0.4) });
    const o = yigin(k, mat, false); o.receiveShadow = false;
    const yy = -6 + kar(i * 8.8) * 22;
    o.position.set(Math.cos(a) * r, yy, Math.sin(a) * r); o.rotation.y = kar(i) * 3;
    scene.add(o); uzak.push({ o, y: yy, f: kar(i * 4.4) * 6 });
  }
  const bulutRenk = gece ? 0x7c88a8 : evre === "evening" ? 0xffe2cf : 0xffffff;
  // Bulutlar gölgede gri levhaya dönmesin: kendi ışığı var (yan yüzü de açık kalır), pus yine uzağı yutar.
  const bulutMat = sakla(new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: new THREE.Color(bulutRenk).multiplyScalar(gece ? 0.25 : 0.55) }));
  const bulutDeniz: Kup[] = [];
  for (let i = 0; i < 90; i++) {
    const a = kar(i * 2.7) * Math.PI * 2, r = 20 + kar(i * 6.1) * 120;
    bulutDeniz.push({ x: Math.cos(a) * r, y: -30 - kar(i * 1.3) * 5, z: Math.sin(a) * r, sx: 10 + kar(i * 3) * 14, sy: 2 + kar(i * 9) * 2.5, sz: 8 + kar(i * 5) * 12, renk: bulutRenk });
  }
  const deniz = yigin(bulutDeniz, bulutMat, false); deniz.receiveShadow = false;
  scene.add(deniz);
  const bulutlar: THREE.Object3D[] = [];
  for (let i = 0; i < 6; i++) {
    const k: Kup[] = [];
    const n = 3 + Math.floor(kar(i * 4.4) * 3);
    for (let j = 0; j < n; j++) k.push({ x: j * 1.6 - n * 0.8, y: kar(i * 7 + j) * 0.6, z: kar(i * 3 + j * 2) * 1.4, sx: 2.6, sy: 1.1 + kar(i + j * 5) * 0.7, sz: 2.3, renk: bulutRenk });
    const b = yigin(k, bulutMat, false); b.receiveShadow = false;
    b.position.set(-50 + i * 19, 16 + kar(i * 2.2) * 8, -30 - kar(i * 8.1) * 20 + (i % 2) * 55);
    scene.add(b); bulutlar.push(b);
  }

  // ---- Mim (ana sayfadaki çocuk; aynı palet: zümrüt yelek, altın şeritli takke) ----
  const mim = new THREE.Group();
  const parca = (renk: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, ana: THREE.Object3D = mim) => {
    const mm = sakla(new THREE.MeshLambertMaterial({ color: renk }));
    const o = new THREE.Mesh(kutuGeo, mm); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.receiveShadow = true; ana.add(o); return o;
  };
  const uzuv = (x: number, y: number) => { const p = new THREE.Group(); p.position.set(x, y, 0); mim.add(p); return p; };
  const bacakL = uzuv(-0.2, 0.75), bacakR = uzuv(0.2, 0.75), kolL = uzuv(-0.52, 1.5), kolR = uzuv(0.52, 1.5);
  for (const b of [bacakL, bacakR]) { parca(0x3f5b70, 0.32, 0.75, 0.34, 0, -0.375, 0, b); }
  for (const k of [kolL, kolR]) { parca(0xfdf6e8, 0.24, 0.5, 0.28, 0, -0.25, 0, k); parca(0xfcd9b8, 0.22, 0.2, 0.26, 0, -0.6, 0, k); }
  parca(0x1f7a58, 0.78, 0.82, 0.46, 0, 1.16, 0);
  parca(0xfdf6e8, 0.2, 0.6, 0.48, 0, 1.22, 0);
  parca(0xfcd9b8, 0.78, 0.72, 0.72, 0, 1.94, 0);
  // saç yüzün önünden ve üstünden bir tel taşar: aynı hizada olunca ikisi birbirine girip titriyordu (kullanıcı, 25 Aralık 2026)
  parca(0x5a4632, 0.82, 0.22, 0.8, 0, 2.21, -0.005);
  parca(0x1f7a58, 0.66, 0.26, 0.66, 0, 2.42, 0);
  parca(0xe8b73c, 0.68, 0.1, 0.68, 0, 2.32, 0);
  parca(0x2d1b14, 0.1, 0.14, 0.04, -0.17, 1.98, 0.37); parca(0x2d1b14, 0.1, 0.14, 0.04, 0.17, 1.98, 0.37);
  parca(0xa4552f, 0.2, 0.05, 0.04, 0, 1.76, 0.37);
  const golgeMat = sakla(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }));
  const golgeGeo = sakla(new THREE.CircleGeometry(0.6, 20));
  const golge = new THREE.Mesh(golgeGeo, golgeMat); golge.rotation.x = -Math.PI / 2; golge.position.y = 0.03;
  mim.scale.setScalar(1.2);
  scene.add(mim, golge);

  // ---- Ödül eşyaları: her biri kendi grubunda (taşınabilsin diye) ----
  interface EsyaNesne { e: Esya; o: THREE.Group; ic: THREE.InstancedMesh[] }
  let esyaNesne: EsyaNesne[] = [];
  let esyaListe: Esya[] = [];
  const seciliMat = sakla(new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.55, depthWrite: false }));
  const secili = new THREE.Mesh(sakla(new THREE.PlaneGeometry(1, 1)), seciliMat);
  secili.rotation.x = -Math.PI / 2; secili.position.y = 0.1; secili.visible = false; secili.renderOrder = 2;
  scene.add(secili);
  const yerlestir = (n: EsyaNesne, kalk = 0) => {
    n.o.position.set(n.e.x, kalk, n.e.z);
    n.o.rotation.y = n.e.don * Math.PI / 2;
  };
  const esyaKur = (liste: Esya[]) => {
    for (const n of esyaNesne) { scene.remove(n.o); n.ic.forEach((m) => m.dispose()); }
    esyaListe = liste.map((e) => ({ ...e }));
    esyaNesne = esyaListe.map((e) => {
      const md = modelKur(e, gece, hsl), o = new THREE.Group(), ic: THREE.InstancedMesh[] = [];
      if (md.kup.length) ic.push(yigin(md.kup, mat, !IZ[e.tur].duz));
      if (md.parla.length) ic.push(yigin(md.parla, parlaMat, false));
      ic.forEach((m) => { m.userData.esya = e.id; o.add(m); });
      o.userData.esya = e.id;
      const n = { e, o, ic };
      yerlestir(n); scene.add(o);
      return n;
    });
    golgeTazele();
  };

  // ---- Değişen içerik: çiçekler, filizler, kelebekler ----
  let bitki: THREE.InstancedMesh | null = null, bitkiKup: Kup[] = [];
  let acan = new Map<number, number>(); // çiçek sırası → açılmaya başlama anı
  let kelebek: Array<{ o: THREE.Group; kanat: THREE.Object3D[]; i: number }> = [];
  const kelebekMat: THREE.Material[] = [];
  let sonVeri: Bahce3BVeri = { flowers: [], mastered: 0 };
  const cicekKur = (v: Bahce3BVeri, yeniAcan: number) => {
    sonVeri = v;
    if (bitki) { scene.remove(bitki); bitki.dispose(); }
    const kup: Kup[] = [];
    const yer = cicekHucreleri(v.flowers.map((f) => f.seed), esyaListe.map(izKutusu));
    acan = new Map();
    const ilkYeni = v.flowers.filter((f) => f.kind === "flower").length - yeniAcan;
    let cicekNo = 0;
    v.flowers.forEach((f, n) => {
      const { x, z } = yer[n];
      const boy = 0.8 + kar(f.seed * 71) * 0.7;
      const yaprak = hsl(128, 0.5, 0.36);
      kup.push({ x, y: boy / 2, z, sx: 0.14, sy: boy, sz: 0.14, renk: yaprak, cicek: n });
      kup.push({ x: x + 0.17, y: boy * 0.4, z, sx: 0.32, sy: 0.1, sz: 0.18, renk: yaprak, cicek: n });
      if (f.kind === "bud") { kup.push({ x, y: boy + 0.12, z, sx: 0.26, sy: 0.32, sz: 0.26, renk: hsl(f.hue, 0.55, 0.72), cicek: n }); return; }
      const p = 0.3, ac = hsl(f.hue, 0.8, 0.62), koyu = hsl(f.hue, 0.78, 0.52);
      if (kar(f.seed * 13) < 0.3) { // lale: üst üste iki küp
        kup.push({ x, y: boy + 0.18, z, sx: 0.44, sy: 0.38, sz: 0.44, renk: koyu, cicek: n }, { x, y: boy + 0.5, z, sx: 0.32, sy: 0.3, sz: 0.32, renk: ac, cicek: n });
      } else { // papatya: ortada göbek, dört yanda taç yaprağı
        kup.push({ x, y: boy + 0.15, z, sx: p, sy: p, sz: p, renk: 0xffd84a, cicek: n });
        for (const [dx, dz] of [[p, 0], [-p, 0], [0, p], [0, -p]]) kup.push({ x: x + dx, y: boy + 0.15, z: z + dz, sx: p, sy: p * 0.8, sz: p, renk: (dx + dz > 0) ? ac : koyu, cicek: n });
      }
      if (yeniAcan > 0 && cicekNo >= ilkYeni) acan.set(n, zaman + 0.6 + (cicekNo - ilkYeni) * Math.min(0.25, 3 / yeniAcan)); // hepsi en geç ~3 sn'de açmış olur
      cicekNo++;
    });
    // İlerlemeden bağımsız dekor: çim öbekleri ve taşlar (boş bahçe de canlı dursun), eşyaların altına düşmez.
    const izler = esyaListe.map(izKutusu);
    const bos = (x: number, z: number) => !(Math.abs(x) < 1.8 && Math.abs(z) < 1.8) && !izler.some((k) => x > k.x0 - 0.2 && x < k.x1 + 0.2 && z > k.z0 - 0.2 && z < k.z1 + 0.2);
    for (let i = 0; i < 130; i++) {
      const x = (kar(i * 5.3) - 0.5) * (ADA * 2 - 2), z = (kar(i * 9.1) - 0.5) * (ADA * 2 - 2);
      if (!bos(x, z)) continue;
      const h = 0.22 + kar(i) * 0.22;
      kup.push({ x, y: h / 2, z, sx: 0.08, sy: h, sz: 0.08, renk: hsl(116, 0.5, 0.38) }, { x: x + 0.1, y: h * 0.35, z: z + 0.05, sx: 0.07, sy: h * 0.7, sz: 0.07, renk: hsl(110, 0.5, 0.44) });
    }
    for (let i = 0; i < 10; i++) {
      const a = kar(i * 3.1) * Math.PI * 2, r = 4 + kar(i * 5.7) * 9, s = 0.45 + kar(i * 9.3) * 0.45;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (bos(x, z)) kup.push({ x, y: s * 0.25, z, sx: s, sy: s * 0.5, sz: s * 0.8, renk: TAS[i % 4], ry: a });
    }
    bitkiKup = kup;
    bitki = yigin(kup);
    scene.add(bitki);
    golgeTazele();
  };
  const veri = (v: Bahce3BVeri, yeniAcan: number) => {
    cicekKur(v, yeniAcan);
    for (const k of kelebek) scene.remove(k.o);
    kelebekMat.splice(0).forEach((m) => m.dispose());
    kelebek = [];
    const nK = Math.min(8, Math.floor(v.mastered / 6));
    for (let i = 0; i < nK; i++) {
      const o = new THREE.Group();
      const km = new THREE.MeshLambertMaterial({ color: hsl([340, 28, 200, 275, 45][i % 5], 0.85, 0.65) }); kelebekMat.push(km);
      const kanat = [-1, 1].map((s) => { const p = new THREE.Group(); const w = new THREE.Mesh(kutuGeo, km); w.scale.set(0.3, 0.04, 0.3); w.position.x = s * 0.17; p.add(w); o.add(p); return p; });
      scene.add(o); kelebek.push({ o, kanat, i });
    }
  };

  // ---- Kamera, gezme, düzenleme ----
  let gezAcik = false, duzenAcik = false, aci = 0.6, zaman = 0, yuruT = 0, sonDx = 0;
  const yon = { x: 0, z: 0 }, tusYon = { x: 0, z: 0 };
  const kon = new THREE.Vector3(0, 0, 0); let bak = 0.6 + Math.PI; // başta kameraya dönük
  const kamKon = new THREE.Vector3(), kamBak = new THREE.Vector3();
  const hK = hareketKatsayisi();
  const katiMi = (x: number, z: number) => esyaListe.some((e) => {
    if (IZ[e.tur].duz) return false;
    const k = izKutusu(e);
    return x > k.x0 - 0.35 && x < k.x1 + 0.35 && z > k.z0 - 0.35 && z < k.z1 + 0.35;
  });

  // Düzenleme: tutulan eşya zemine izdüşen parmağı izler; yer uygun değilse son uygun yerde bekler.
  const isin = new THREE.Raycaster(), zeminDuz = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), nokta = new THREE.Vector2(), vZ = new THREE.Vector3();
  let sec: EsyaNesne | null = null, tutulan = false, kayma = { x: 0, z: 0 }, ilkYer = { x: 0, z: 0, don: 0 };
  const zeminNoktasi = (nx: number, ny: number) => {
    nokta.set(nx, ny); isin.setFromCamera(nokta, kamera);
    return isin.ray.intersectPlane(zeminDuz, vZ) ? vZ : null;
  };
  const secimiGoster = () => {
    if (!sec || !duzenAcik) { secili.visible = false; return; }
    const k = izKutusu(sec.e);
    secili.visible = true;
    secili.position.set((k.x0 + k.x1) / 2, 0.1, (k.z0 + k.z1) / 2);
    secili.scale.set(k.x1 - k.x0 + 0.3, k.z1 - k.z0 + 0.3, 1);
  };
  const secimDegis = (n: EsyaNesne | null) => {
    if (sec === n) return;
    sec = n; secimiGoster(); olay?.secildi(n ? n.e.id : null);
  };

  let ilk = true, raf = 0, son = performance.now();
  const kare = (simdi: number) => {
    raf = requestAnimationFrame(kare);
    const dtHam = (simdi - son) / 1000; son = simdi;
    if (document.hidden) return;
    const dt = Math.min(dtHam, 0.05);
    zaman += Math.min(dtHam, 0.25); uyarla.sample(dtHam); // yavaş cihazda da çiçekler gerçek sürede açsın
    const { w, h } = boyut();
    if (kamera.aspect !== w / h) { kamera.aspect = w / h; kamera.updateProjectionMatrix(); }

    // Gezme: yön kameraya göre (ekranda yukarı = ileri); katı eşyanın içine girilmez, kenarından kayar.
    const gx = yon.x + tusYon.x, gz = yon.z + tusYon.z, gl = Math.hypot(gx, gz);
    const yuruyor = gezAcik && gl > 0.12;
    if (yuruyor) {
      const k = Math.min(1, gl) / gl, s = Math.sin(aci), c = Math.cos(aci);
      const dx = (-gx * c + gz * s) * k, dz = (gx * s + gz * c) * k; // gx: ekranda sağ, gz: ileri
      const nx = Math.max(-SINIR, Math.min(SINIR, kon.x + dx * YURUME * dt));
      if (!katiMi(nx, kon.z)) kon.x = nx;
      const nz = Math.max(-SINIR, Math.min(SINIR, kon.z + dz * YURUME * dt));
      if (!katiMi(kon.x, nz)) kon.z = nz;
      const hedef = Math.atan2(dx, dz);
      let fark = hedef - bak; while (fark > Math.PI) fark -= Math.PI * 2; while (fark < -Math.PI) fark += Math.PI * 2;
      bak += fark * Math.min(1, dt * 12);
      yuruT += dt * 9;
    } else yuruT = 0;
    const sal = yuruyor ? Math.sin(yuruT) * 0.75 : 0;
    bacakL.rotation.x = sal; bacakR.rotation.x = -sal; kolL.rotation.x = -sal * 0.8; kolR.rotation.x = yuruyor ? sal * 0.8 : -2.4 + Math.sin(zaman * 5) * 0.25;
    mim.position.set(kon.x, yuruyor ? Math.abs(Math.sin(yuruT)) * 0.08 : Math.sin(zaman * 2) * 0.02, kon.z);
    mim.rotation.y = bak;
    golge.position.x = kon.x; golge.position.z = kon.z;

    // Genel bakışta kamera adacığın çevresinde ağır ağır döner; düzenlemede durur ve tepeden bakar.
    if (!gezAcik && !duzenAcik) aci += dt * 0.06 * hK;
    const s = Math.sin(aci), c = Math.cos(aci);
    const dik = kamera.aspect < 1 ? Math.pow(1 / kamera.aspect, 0.6) : 1; // dikey ekranda adacık yana sığsın
    if (gezAcik) { v1.set(kon.x - s * 9, 9.5, kon.z - c * 9); v2.set(kon.x, 1.6, kon.z); }
    else if (duzenAcik) { v1.set(-s * 25 * dik, 30 * dik, -c * 25 * dik); v2.set(0, 0, 0); }
    else { v1.set(-s * 37 * dik, 23 * dik, -c * 37 * dik); v2.set(0, 1.2, 0); }
    const y = ilk ? 1 : Math.min(1, dt * 5); ilk = false;
    kamKon.lerp(v1, y); kamBak.lerp(v2, y);
    kamera.position.copy(kamKon); kamera.lookAt(kamBak);
    kubbe.position.copy(kamera.position); disk.position.copy(gunesYon).multiplyScalar(320).add(kamera.position);

    for (const b of bulutlar) { b.position.x += dt * 0.6 * hK; if (b.position.x > 70) b.position.x = -70; }
    deniz.rotation.y += dt * 0.004 * hK;
    for (const u of uzak) u.o.position.y = u.y + Math.sin(zaman * 0.3 + u.f) * 0.6 * hK;
    for (const k of kelebek) {
      const t = zaman * 0.5 + k.i * 2.1;
      k.o.position.set(Math.sin(t) * (5 + k.i), 1.5 + Math.sin(t * 2.3) * 0.5 + (k.i % 3) * 0.3, Math.cos(t * 0.8 + k.i) * (5 + k.i));
      k.o.rotation.y = t;
      const kn = Math.sin(zaman * 14 + k.i) * 0.9; k.kanat[0].rotation.z = kn; k.kanat[1].rotation.z = -kn;
    }
    if (sec && duzenAcik) seciliMat.opacity = 0.5 + Math.sin(zaman * 5) * 0.15;
    // Yeni açan çiçekler yerden büyüyerek açılır.
    if (acan.size && bitki) {
      let bitti = true;
      bitkiKup.forEach((k, i) => {
        if (k.cicek === undefined) return;
        const t0 = acan.get(k.cicek); if (t0 === undefined) return;
        const o = Math.max(0, Math.min(1, (zaman - t0) * 1.4)); if (o < 1) bitti = false;
        bitki!.setMatrixAt(i, matris(k, o * (2 - o)));
      });
      bitki.instanceMatrix.needsUpdate = true;
      golgeTazele();
      if (bitti) acan = new Map();
    }
    renderer.render(scene, kamera);
  };
  raf = requestAnimationFrame(kare);

  return {
    veri,
    esyalar(liste) {
      const secId = sec?.e.id ?? null;
      esyaKur(liste);
      const acilan = acan; // eşya taşınınca çiçekler yer değiştirir ama açılma gösterisi yarıda kesilmez
      cicekKur(sonVeri, 0);
      acan = acilan;
      sec = esyaNesne.find((n) => n.e.id === secId) ?? null;
      secimiGoster();
    },
    gez(acik) { gezAcik = acik; yon.x = yon.z = 0; if (acik) { duzenAcik = false; secimDegis(null); } },
    duzenle(acik) { duzenAcik = acik; if (acik) gezAcik = false; else { tutulan = false; secimDegis(null); } secimiGoster(); },
    surukle(dx, dy, bitti) {
      if (gezAcik) { if (bitti) { yon.x = yon.z = 0; } else { yon.x = Math.max(-1, Math.min(1, dx / 46)); yon.z = Math.max(-1, Math.min(1, -dy / 46)); } return; }
      if (bitti) sonDx = 0; else { aci -= (dx - sonDx) * 0.008; sonDx = dx; }
    },
    tus(x, z) { tusYon.x = x; tusYon.z = z; },
    tut(nx, ny) {
      if (!duzenAcik) return false;
      nokta.set(nx, ny); isin.setFromCamera(nokta, kamera);
      const vurus = isin.intersectObjects(esyaNesne.map((n) => n.o), true);
      // Düz eşyalar (yol, kaldırım) üstündeki katı eşyayı gölgelemesin: katı olan önce gelir.
      const id = (vurus.find((v) => !IZ[esyaNesne.find((n) => n.e.id === v.object.userData.esya)!.e.tur].duz) ?? vurus[0])?.object.userData.esya as string | undefined;
      const n = id ? esyaNesne.find((x) => x.e.id === id) ?? null : null;
      secimDegis(n);
      if (!n) return false;
      const p = zeminNoktasi(nx, ny);
      kayma = p ? { x: n.e.x - p.x, z: n.e.z - p.z } : { x: 0, z: 0 };
      ilkYer = { x: n.e.x, z: n.e.z, don: n.e.don };
      tutulan = true;
      yerlestir(n, 0.35);
      return true;
    },
    tasi(nx, ny) {
      if (!tutulan || !sec) return;
      const p = zeminNoktasi(nx, ny); if (!p) return;
      const aday = { ...sec.e, x: Math.round((p.x + kayma.x) * 2) / 2, z: Math.round((p.z + kayma.z) * 2) / 2 };
      if ((aday.x !== sec.e.x || aday.z !== sec.e.z) && yerUygun(aday, esyaListe)) {
        sec.e.x = aday.x; sec.e.z = aday.z;
        yerlestir(sec, 0.35); secimiGoster(); golgeTazele();
      }
    },
    birak() {
      if (!tutulan || !sec) return;
      tutulan = false;
      yerlestir(sec);
      golgeTazele();
      if (sec.e.x !== ilkYer.x || sec.e.z !== ilkYer.z || sec.e.don !== ilkYer.don) olay?.degisti({ ...sec.e });
    },
    dondur() {
      if (!sec) return;
      const aday = { ...sec.e, don: (sec.e.don + 1) % 4 };
      if (!yerUygun(aday, esyaListe)) { const b = bosYerBul(aday, esyaListe); if (!b) return; aday.x = b.x; aday.z = b.z; }
      Object.assign(sec.e, aday);
      yerlestir(sec); secimiGoster(); golgeTazele();
      olay?.degisti({ ...sec.e });
    },
    kapat() {
      cancelAnimationFrame(raf);
      if (bitki) bitki.dispose();
      for (const n of esyaNesne) n.ic.forEach((m) => m.dispose());
      kelebekMat.forEach((m) => m.dispose());
      atilacak.forEach((a) => a.dispose());
      renderer.dispose();
    },
  };
}
