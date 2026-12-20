// Test yardımcısı: kutulardan kurulan şekillerde "titreyen yüz" (z-fighting) bulur. İki kutunun aynı yöne bakan yüzü aynı
// düzlemde üst üste binerse ekran kartı hangisini önde çizeceğini kare kare değiştirir; renkler titrer. Önü başka bir kutuyla
// kapalı (gömülü) bölge ve AYNI renkli iki yüz sayılmaz (aynı renk, yön ve ışık aynı pikseli verir).
import * as THREE from "three";

export type Yuz = { kutu: number; renk: string; eksen: number; yon: number; duzlem: number; u0: number; u1: number; v0: number; v1: number };
export type Kutu = { min: number[]; max: number[] };
export type Sekil = { yuzler: Yuz[]; kutular: Kutu[] };
const E = 1e-4;

/** BlokYigin geometrisini kutulara ve eksene hizalı yüzlere ayırır (kutu başına 36, yüz başına 6 köşe). Döndürülmüş kutunun yüzleri atlanır. */
export function geoSekli(g: THREE.BufferGeometry): Sekil {
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), C = g.getAttribute("color");
  if (P.count % 36) throw new Error("kutudan başka parça var (36'ya bölünmüyor)");
  const yuzler: Yuz[] = [], kutular: Kutu[] = [];
  for (let k = 0; k * 36 < P.count; k++) {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = k * 36; i < k * 36 + 36; i++) for (let a = 0; a < 3; a++) {
      const v = P.getComponent(i, a);
      min[a] = Math.min(min[a], v); max[a] = Math.max(max[a], v);
    }
    kutular.push({ min, max });
    for (let f = 0; f < 6; f++) {
      const i0 = k * 36 + f * 6;
      const n = [N.getX(i0), N.getY(i0), N.getZ(i0)];
      const eksen = n.findIndex((c) => Math.abs(Math.abs(c) - 1) < 1e-3);
      if (eksen < 0) continue;                                   // döndürülmüş kutu (pelerin, çiftlik şapkası)
      const [ua, va] = [0, 1, 2].filter((a) => a !== eksen);
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, d = 0;
      for (let i = i0; i < i0 + 6; i++) {
        u0 = Math.min(u0, P.getComponent(i, ua)); u1 = Math.max(u1, P.getComponent(i, ua));
        v0 = Math.min(v0, P.getComponent(i, va)); v1 = Math.max(v1, P.getComponent(i, va));
        d += P.getComponent(i, eksen) / 6;
      }
      const renk = C ? [C.getX(i0), C.getY(i0), C.getZ(i0)].map((c) => c.toFixed(4)).join() : "-";
      yuzler.push({ kutu: k, renk, eksen, yon: Math.sign(n[eksen]), duzlem: d, u0, u1, v0, v1 });
    }
  }
  return { yuzler, kutular };
}

/** Eksene hizalı kutu listesinden şekil (yol kenarı kalıpları gibi saf veriler için). */
export function kutuSekli(l: ReadonlyArray<{ min: number[]; max: number[]; renk: number }>): Sekil {
  const yuzler: Yuz[] = [];
  l.forEach((b, k) => {
    for (let eksen = 0; eksen < 3; eksen++) for (const yon of [-1, 1]) {
      const [ua, va] = [0, 1, 2].filter((a) => a !== eksen);
      yuzler.push({
        kutu: k, renk: String(b.renk), eksen, yon, duzlem: yon > 0 ? b.max[eksen] : b.min[eksen],
        u0: b.min[ua], u1: b.max[ua], v0: b.min[va], v1: b.max[va],
      });
    }
  });
  return { yuzler, kutular: l.map((b) => ({ min: b.min, max: b.max })) };
}

/**
 * Görünen yüzlerde aynı düzlemde üst üste binen, RENGİ farklı çiftler. `gorunur` verilirse yalnız o yüzlere bakılır
 * (ör. yol kenarında arka ve dış yüz hiç çizilmez; yolun altında kalan alt yüz görünmez).
 */
export function titreyenler(s: Sekil, gorunur?: (eksen: number, yon: number, duzlem: number) => boolean): string[] {
  const { yuzler, kutular } = s;
  const icinde = (p: number[]) => kutular.some((b) => [0, 1, 2].every((a) => p[a] > b.min[a] + E && p[a] < b.max[a] - E));
  const l = gorunur ? yuzler.filter((y) => gorunur(y.eksen, y.yon, y.duzlem)) : yuzler;
  const bulgu: string[] = [];
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = l[i], b = l[j];
    if (a.kutu === b.kutu || a.renk === b.renk || a.eksen !== b.eksen || a.yon !== b.yon || Math.abs(a.duzlem - b.duzlem) > E) continue;
    const u0 = Math.max(a.u0, b.u0), u1 = Math.min(a.u1, b.u1), v0 = Math.max(a.v0, b.v0), v1 = Math.min(a.v1, b.v1);
    if (u1 - u0 < E || v1 - v0 < E) continue;
    // Ortak bölgenin içinden bir ızgara nokta, yüzün hemen dışında: biri bile açıktaysa titreme görünür.
    const [ua, va] = [0, 1, 2].filter((x) => x !== a.eksen);
    let acik = false;
    for (let iu = 0; iu < 5 && !acik; iu++) for (let iv = 0; iv < 5 && !acik; iv++) {
      const p = [0, 0, 0];
      p[a.eksen] = a.duzlem + a.yon * 2e-3;
      p[ua] = u0 + (u1 - u0) * (0.1 + 0.2 * iu); p[va] = v0 + (v1 - v0) * (0.1 + 0.2 * iv);
      acik = !icinde(p);
    }
    if (acik) bulgu.push(`kutu ${a.kutu}–${b.kutu} ${"xyz"[a.eksen]}${a.yon > 0 ? "+" : "−"} ${a.duzlem.toFixed(3)}`);
  }
  return bulgu;
}
