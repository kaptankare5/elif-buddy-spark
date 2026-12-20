// Test yardımcısı: kutulardan kurulan şekillerde "titreyen yüz" (z-fighting) bulur. İki kutunun aynı yöne bakan yüzü aynı
// düzlemde üst üste binerse ekran kartı hangisini önde çizeceğini kare kare değiştirir; renkler titrer. Önü başka bir kutuyla
// kapalı (gömülü) bölge ve AYNI renkli iki yüz sayılmaz (aynı renk, yön ve ışık aynı pikseli verir).
// Döndürülmüş kutu (trambolin kenarı, kol) ve kutu olmayan üçgenler (silindir, disk) de taranır: yüzleri gerçek
// köşeleriyle (çokgen) karşılaştırılır, döndürülmüş kutu da kendi ekseninde örter.
import * as THREE from "three";

export type Yuz = {
  kutu: number; renk: string; eksen: number; yon: number; duzlem: number; u0: number; u1: number; v0: number; v1: number;
  /** Birim normal ve köşeler (dışbükey, sırayla); yalnız geometriden okunan yüzlerde. */
  n?: number[]; kose?: number[][];
  /** Eksene hizalı kutunun dikdörtgen yüzü: u/v sınırları kesindir. */
  dik?: boolean;
};
export type Kutu = { min: number[]; max: number[]; merkez?: number[]; eksenler?: number[][]; yari?: number[] };
export type Sekil = { yuzler: Yuz[]; kutular: Kutu[] };
const E = 1e-4;

const nokta = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const fark = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const capraz = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const birim = (a: number[]) => { const l = Math.hypot(a[0], a[1], a[2]); return l < 1e-12 ? null : a.map((c) => c / l); };
const eksenOf = (n: number[]) => n.findIndex((c) => Math.abs(Math.abs(c) - 1) < 1e-3);

/** Düzlemde iki dik yön (normal n). */
function taban(n: number[]): [number[], number[]] {
  const yardim = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  const t1 = birim(capraz(n, yardim))!;
  return [t1, capraz(n, t1)];
}

/** i'den başlayan 36 köşe bir kutu mu (6 düzlemsel yüz, karşılıklı ve dik üç eksen)? Kutuysa merkezi ve yüzleri. */
function kutuMu(P: THREE.BufferAttribute, N: THREE.BufferAttribute, i: number) {
  const p = (j: number) => [P.getX(j), P.getY(j), P.getZ(j)];
  const normaller: number[][] = [];
  for (let f = 0; f < 6; f++) {
    const i0 = i + f * 6;
    const n = birim([N.getX(i0), N.getY(i0), N.getZ(i0)]);
    if (!n) return null;
    const d = nokta(p(i0), n);
    for (let j = i0; j < i0 + 6; j++) {
      if (Math.abs(N.getX(j) - n[0]) + Math.abs(N.getY(j) - n[1]) + Math.abs(N.getZ(j) - n[2]) > 1e-3) return null;
      if (Math.abs(nokta(p(j), n) - d) > 1e-4) return null;
    }
    normaller.push(n);
  }
  const eksenler: number[][] = [];
  for (let f = 0; f < 6; f++) {
    const karsi = normaller.filter((m) => nokta(m, normaller[f]) < -1 + 1e-3).length;
    if (karsi !== 1) return null;
    if (!eksenler.some((e) => Math.abs(nokta(e, normaller[f])) > 1 - 1e-3)) eksenler.push(normaller[f]);
  }
  if (eksenler.length !== 3) return null;
  for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) if (Math.abs(nokta(eksenler[a], eksenler[b])) > 1e-3) return null;
  const merkez = [0, 0, 0];
  for (let j = i; j < i + 36; j++) for (let a = 0; a < 3; a++) merkez[a] += P.getComponent(j, a) / 36;
  const yari = eksenler.map((e) => { let m = 0; for (let j = i; j < i + 36; j++) m = Math.max(m, Math.abs(nokta(fark(p(j), merkez), e))); return m; });
  return { normaller, eksenler, merkez, yari };
}

/** Sırasız köşeleri (aynılar atılır) normal çevresinde açıyla sıralar: dışbükey çokgen. */
function cokgen(noktalar: number[][], n: number[]): number[][] {
  const tek: number[][] = [];
  for (const q of noktalar) if (!tek.some((t) => Math.abs(t[0] - q[0]) + Math.abs(t[1] - q[1]) + Math.abs(t[2] - q[2]) < 1e-6)) tek.push(q);
  const c = [0, 1, 2].map((a) => tek.reduce((s, q) => s + q[a], 0) / tek.length);
  const [t1, t2] = taban(n);
  return tek.map((q) => ({ q, a: Math.atan2(nokta(fark(q, c), t2), nokta(fark(q, c), t1)) })).sort((x, y) => x.a - y.a).map((x) => x.q);
}

function yuzYap(kutu: number, renk: string, n: number[], kose: number[][], dik: boolean): Yuz {
  const eksen = eksenOf(n);
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, duzlem = nokta(kose[0], n);
  if (eksen >= 0) {
    const [ua, va] = [0, 1, 2].filter((a) => a !== eksen);
    for (const q of kose) { u0 = Math.min(u0, q[ua]); u1 = Math.max(u1, q[ua]); v0 = Math.min(v0, q[va]); v1 = Math.max(v1, q[va]); }
    duzlem = kose.reduce((s, q) => s + q[eksen], 0) / kose.length;
  }
  return { kutu, renk, eksen, yon: eksen >= 0 ? Math.sign(n[eksen]) : 0, duzlem, u0, u1, v0, v1, n, kose, dik };
}

/**
 * Geometriyi kutulara ve yüzlere ayırır. 36 köşelik kutu dizileri (BlokYigin, kutu yapıcıları) kutu olarak tanınır
 * (döndürülmüş olsa da); kalan üçgenler (silindir, disk) tek tek yüzdür ve hiçbir şeyi örtmez.
 * `doku: true`: malzeme DOKULU (ör. Yarış'ın pah atlası her yüzün kenarına kendi boyunda çerçeve gerer). O zaman aynı
 * köşe rengi aynı pikseli vermez: dokusu yüz boyunca değişen (uv'si sabit olmayan) yüz, AYNI renkli komşusuyla da
 * titrer. Uv'si sabit yüzler (tek doku noktası) rengi ve o noktayla karşılaştırılır.
 */
export function geoSekli(g: THREE.BufferGeometry, o: { doku?: boolean } = {}): Sekil {
  const ni = g.index ? g.toNonIndexed() : g;
  const P = ni.getAttribute("position") as THREE.BufferAttribute, N = ni.getAttribute("normal") as THREE.BufferAttribute;
  const C = ni.getAttribute("color");
  if (P.count % 3) throw new Error("üçgen olmayan geometri");
  const UV = o.doku ? ni.getAttribute("uv") : undefined;
  let dokulu = 0;
  /** Yüzün renk anahtarı (j0'dan n köşe): dokuluysa uv'si de anahtara girer; uv'si değişen yüzün anahtarı tektir. */
  const renkOf = (j: number, n = 1) => {
    const r = C ? [C.getX(j), C.getY(j), C.getZ(j)].map((c) => c.toFixed(4)).join() : "-";
    if (!UV) return r;
    for (let i = j + 1; i < j + n; i++) if (Math.abs(UV.getX(i) - UV.getX(j)) + Math.abs(UV.getY(i) - UV.getY(j)) > 1e-6) return `${r}|doku#${dokulu++}`;
    return `${r}|uv${UV.getX(j).toFixed(4)},${UV.getY(j).toFixed(4)}`;
  };
  const p = (j: number) => [P.getX(j), P.getY(j), P.getZ(j)];
  const yuzler: Yuz[] = [], kutular: Kutu[] = [];
  let k = 0;
  for (let i = 0; i < P.count;) {
    const b = N && i + 36 <= P.count ? kutuMu(P, N, i) : null;
    if (b) {
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (let j = i; j < i + 36; j++) for (let a = 0; a < 3; a++) { min[a] = Math.min(min[a], P.getComponent(j, a)); max[a] = Math.max(max[a], P.getComponent(j, a)); }
      kutular.push({ min, max, merkez: b.merkez, eksenler: b.eksenler, yari: b.yari });
      const hizali = b.eksenler.every((e) => eksenOf(e) >= 0);
      for (let f = 0; f < 6; f++) {
        const i0 = i + f * 6;
        yuzler.push(yuzYap(k, renkOf(i0, 6), b.normaller[f], cokgen([0, 1, 2, 3, 4, 5].map((j) => p(i0 + j)), b.normaller[f]), hizali));
      }
      k++; i += 36;
    } else {
      const n = birim(capraz(fark(p(i + 1), p(i)), fark(p(i + 2), p(i))));
      if (n) yuzler.push(yuzYap(k, renkOf(i, 3), n, [p(i), p(i + 1), p(i + 2)], false));
      k++; i += 3;
    }
  }
  if (ni !== g) ni.dispose();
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

/** İki dışbükey çokgenin (2B, saat yönünün tersi) kesişimi: Sutherland–Hodgman. */
function kirp(a: number[][], b: number[][]): number[][] {
  let out = a;
  for (let i = 0; i < b.length && out.length; i++) {
    const p = b[i], q = b[(i + 1) % b.length];
    const ic = (r: number[]) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    const giris = out;
    out = [];
    for (let j = 0; j < giris.length; j++) {
      const s = giris[j], e = giris[(j + 1) % giris.length], ds = ic(s), de = ic(e);
      if (ds >= 0) out.push(s);
      if ((ds >= 0) !== (de >= 0)) { const t = ds / (ds - de); out.push([s[0] + (e[0] - s[0]) * t, s[1] + (e[1] - s[1]) * t]); }
    }
  }
  return out;
}
const alan = (c: number[][]) => c.reduce((s, p, i) => { const q = c[(i + 1) % c.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const cevre = (c: number[][]) => c.reduce((s, p, i) => { const q = c[(i + 1) % c.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);

/**
 * Görünen yüzlerde aynı düzlemde üst üste binen, RENGİ farklı çiftler. `gorunur` verilirse yalnız o yüzlere bakılır
 * (ör. yol kenarında arka ve dış yüz hiç çizilmez; yolun altında kalan alt yüz görünmez).
 */
export function titreyenler(s: Sekil, gorunur?: (eksen: number, yon: number, duzlem: number) => boolean): string[] {
  const { yuzler, kutular } = s;
  const icinde = (p: number[]) => kutular.some((b) => (b.eksenler
    ? b.eksenler.every((e, a) => Math.abs(nokta(fark(p, b.merkez!), e)) < b.yari![a] - E)
    : [0, 1, 2].every((a) => p[a] > b.min[a] + E && p[a] < b.max[a] - E)));
  const l = gorunur ? yuzler.filter((y) => gorunur(y.eksen, y.yon, y.duzlem)) : yuzler;
  const bulgu: string[] = [];
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = l[i], b = l[j];
    if (a.kutu === b.kutu || a.renk === b.renk) continue;
    if ((!a.kose || a.dik) && (!b.kose || b.dik)) {
      // Eksene hizalı iki dikdörtgen.
      if (a.eksen !== b.eksen || a.yon !== b.yon || Math.abs(a.duzlem - b.duzlem) > E) continue;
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
      continue;
    }
    // Genel yol: döndürülmüş kutu ya da üçgen. Aynı yöne bakan, aynı düzlemdeki iki çokgenin kesişimi.
    if (!a.n || !b.n || !a.kose || !b.kose || nokta(a.n, b.n) < 1 - 1e-6) continue;
    const d = nokta(a.kose[0], a.n);
    if (Math.abs(nokta(b.kose[0], a.n) - d) > E) continue;
    const [t1, t2] = taban(a.n);
    const iki = (k: number[][]) => { const c = k.map((q) => [nokta(q, t1), nokta(q, t2)]); return alan(c) < 0 ? c.reverse() : c; };
    const ortak = kirp(iki(a.kose), iki(b.kose));
    if (ortak.length < 3) continue;
    const A = alan(ortak);
    if (A < 1e-5 || (2 * A) / cevre(ortak) < E) continue;
    const c = [0, 1].map((x) => ortak.reduce((s, q) => s + q[x], 0) / ortak.length);
    const ornek = [c, ...ortak.flatMap((q) => [0.3, 0.6, 0.9].map((t) => [c[0] + (q[0] - c[0]) * t, c[1] + (q[1] - c[1]) * t]))];
    const acik = ornek.some(([x, y]) => !icinde([0, 1, 2].map((ax) => t1[ax] * x + t2[ax] * y + a.n![ax] * (d + 2e-3))));
    if (acik) {
      const yer = a.eksen >= 0 ? `${"xyz"[a.eksen]}${a.yon > 0 ? "+" : "−"} ${a.duzlem.toFixed(3)}` : `n(${a.n.map((v) => v.toFixed(2))}) ${d.toFixed(3)}`;
      bulgu.push(`kutu ${a.kutu}–${b.kutu} ${yer}`);
    }
  }
  return bulgu;
}
