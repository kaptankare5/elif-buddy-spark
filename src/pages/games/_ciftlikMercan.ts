// 🪸 Kelime Çiftliği — MERCAN KOYU (dalış haritası; saf kurallar, React/three yok).
//
// Paket K (`docs/ciftlik-arastirma-3.md`). Coral Island'ın en ayırt edici yanı: dalış ve resif
// temizliği — çöp toplanınca mercan iyileşir ve bu ilerleme GÖRÜNÜR (solgun → renkli). Çevre
// teması çocuğa uygun ve öğretici. Doğu Adası'ndaki iskelenin ucundan dalınır (dükkânda 🤿 maske).
//
// KURALLAR:
// - Oksijen/süre baskısı YOK; güneye yüzen iskeleye çıkar.
// - Mercan iyileşmesi KALICIDIR (kayıtta); günlük olan yalnız deniz canlılarının dizilişi.
// - Canlının yanına yüzmek onu "tanır": adı söylenir, deftere `canli:` yazılır (balık tutmadan da).
//   Yalnız kayıtlı kelimeler; 🐢 Türkçede söylenmez (kaydı "yavaş" kavramına bağlı) — oyun tarafı.
import { tohumluRastgele } from "./_ciftlikHarita";

export const MERCAN = { x0: 1100, z0: 200, gen: 16, uzun: 14 };
/** Güney kenarındaki çıkış (iskeleye tırmanılan merdiven). */
export const MERCAN_CIKIS = { x0: 7, x1: 8 };
/** İskelenin ucu (adada): burada doğuya bakınca "🤿 Dal". */
export const DALIS_YERI = { x0: 57.6, z0: 19.9, z1: 22.1 };
export const MASKE_FIYAT = 250;
export const MASKE_SEVIYE = 5;

/** Dört mercan yeri (2×2, yürünmez) ve her birinin çevresindeki üç çöp (yerel kare). */
export const MERCAN_YERLERI: Array<{ x: number; z: number; renk: number; coplar: Array<{ x: number; z: number }> }> = [
  { x: 2, z: 2, renk: 0xff6f91, coplar: [{ x: 5, z: 2 }, { x: 1, z: 5 }, { x: 4, z: 5 }] },
  { x: 12, z: 2, renk: 0xffa94d, coplar: [{ x: 10, z: 3 }, { x: 14, z: 5 }, { x: 11, z: 6 }] },
  { x: 2, z: 8, renk: 0xb197fc, coplar: [{ x: 5, z: 8 }, { x: 1, z: 11 }, { x: 4, z: 11 }] },
  { x: 12, z: 8, renk: 0x66d9e8, coplar: [{ x: 10, z: 9 }, { x: 14, z: 11 }, { x: 11, z: 12 }] },
];
export const COP_TOPLAM = MERCAN_YERLERI.length * 3;
export const copNo = (yer: number, k: number) => yer * 3 + k;
/** Kare bir mercan yerinin üstünde mi (2×2 yürünmez). */
export const mercanKaresiMi = (x: number, z: number) => MERCAN_YERLERI.some((m) => x >= m.x && x <= m.x + 1 && z >= m.z && z <= m.z + 1);
export const mercanGecer = (x: number, z: number) => x >= 0 && z >= 0 && x < MERCAN.gen && z < MERCAN.uzun && !mercanKaresiMi(x, z);

/** Resifte görülebilen canlılar (`CANLILAR` kimlikleri — defter ortak). */
export const RESIF_CANLILARI = ["balik", "yengec", "ahtapot", "denizanasi", "kaplumbaga", "yunus"] as const;
export type ResifCanli = typeof RESIF_CANLILARI[number];
export const GUNLUK_RESIF = 4;
/** Günün canlıları: her biri bir merkez etrafında yavaşça yüzer (merkez açık suda). */
export function resifCanlilari(gun: number): Array<{ id: ResifCanli; x: number; z: number; r: number; faz: number }> {
  const rng = tohumluRastgele(gun * 6271 + 99);
  const turler = [...RESIF_CANLILARI];
  for (let i = turler.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [turler[i], turler[j]] = [turler[j], turler[i]]; }
  const merkezler = [{ x: 8, z: 3 }, { x: 8, z: 7.5 }, { x: 4.5, z: 6.5 }, { x: 11.5, z: 6.5 }, { x: 8, z: 11 }];
  for (let i = merkezler.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [merkezler[i], merkezler[j]] = [merkezler[j], merkezler[i]]; }
  return turler.slice(0, GUNLUK_RESIF).map((id, i) => ({ id, x: merkezler[i].x, z: merkezler[i].z, r: 0.9 + rng() * 0.8, faz: rng() * 6.28 }));
}
/** Canlının t anındaki yeri (yerel): merkezin çevresinde elips. */
export function resifKonum(c: { x: number; z: number; r: number; faz: number }, t: number) {
  const a = t * 0.35 + c.faz;
  return { x: c.x + Math.cos(a) * c.r * 1.4, z: c.z + Math.sin(a) * c.r, yon: Math.atan2(-Math.sin(a) * c.r * 1.4, Math.cos(a) * c.r) };
}
export const TANIMA_YAKIN = 1.6;
export const MERCAN_ODUL = { cop: 2, iyilesen: 40, koy: 150, yeniCanli: 20, canli: 4 };

// ---- kayıt -------------------------------------------------------------------------
export interface MercanDurum {
  /** Toplanan çöpler (`copNo`). */
  cop: number[];
  /** İyileşen mercan yerleri. */
  iyi: number[];
  /** Dördü iyileşti mi (koy ödülü bir kez). */
  koy: boolean;
  /** Bugün tanınan canlılar. */
  gun: number; tanilan: string[];
}
export const yeniMercan = (): MercanDurum => ({ cop: [], iyi: [], koy: false, gun: 0, tanilan: [] });
export function mercanCoz(v: unknown): MercanDurum {
  const t = yeniMercan();
  if (!v || typeof v !== "object") return t;
  const o = v as Partial<MercanDurum>;
  if (Array.isArray(o.cop)) t.cop = [...new Set(o.cop.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < COP_TOPLAM))];
  if (Array.isArray(o.iyi)) t.iyi = [...new Set(o.iyi.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < MERCAN_YERLERI.length))];
  t.koy = o.koy === true;
  t.gun = Math.max(0, Math.floor(Number(o.gun) || 0));
  if (Array.isArray(o.tanilan)) t.tanilan = [...new Set(o.tanilan.filter((x): x is string => (RESIF_CANLILARI as readonly string[]).includes(x as string)))];
  return t;
}
