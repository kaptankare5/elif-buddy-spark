// 🪨 Kelime Çiftliği — TAŞ BAHÇESİ (bulmaca zindanı; saf kurallar, React/three yok).
//
// Paket L (`docs/ciftlik-arastirma-3.md`). Zelda'nın blok itme bulmacası + Sokoban: taşı it, çiçek
// tablalarının üstüne getir, kapı açılır. Bütün modlarda (savaş yok) — Fısıltı Ormanı'nın
// kuzeydoğusundaki taş kemerden girilir.
//
// Zelda'nın dersi (Wind Waker çözümlemeleri): mekanizmayı önce BASİT, kontrollü bir odada tanıt,
// sonra zorlaştır; yol göstermeden öğret. Bu yüzden odalar EL YAPIMI ve SIRALI — rastgele üretilen
// Sokoban çözümsüz ya da anlamsız çıkabilir. Her odanın çözülebildiğini ve zorluğun arttığını bekçi
// ÇÖZÜCÜYLE ölçer (`bulmacaCoz`).
// ⚠️ CEZA YOK: taş köşeye sıkışırsa ↺ odayı baştan kurar; çıkıp girmek de kurar.

export const BULMACA = { x0: 1000, z0: 200 };

/**
 * Oda çizimleri. `#` duvar · `.` zemin · `B` taş · `P` çiçek tablası · `*` tablada taş ·
 * `K` çıkış kapısı (KUZEY duvarında; bütün tablalar dolunca açılır) · `S` giriş (GÜNEY duvarında).
 * ⚠️ Kapının hemen önüne ve girişin hemen arkasına TABLA konmaz: yerine itilen taş çıkışı kapatırdı
 * (1. oda ilk çiziminde tam böyleydi — kapı açıldı ama çocuk geçemedi).
 */
export const ODA_CIZIMLERI: string[][] = [
  // 1 — tanıt: taşı bir kare yukarı it.
  ["###K###",
   "#.....#",
   "#..P..#",
   "#..B..#",
   "#.....#",
   "###S###"],
  // 2 — yana it (taşın arkasına geçmeyi öğret).
  ["####K####",
   "#.......#",
   "#.P...B.#",
   "#.......#",
   "####S####"],
  // 3 — iki taş, iki tabla: önce yana sonra yukarı.
  ["###K###",
   "#P...P#",
   "#.B.B.#",
   "#.....#",
   "#.....#",
   "###S###"],
  // 4 — dar koridor: taşı önce koridordan çıkar. (soru kapısı)
  ["####K####",
   "#P......#",
   "#.###.#.#",
   "#...B...#",
   "#.#.###.#",
   "#.......#",
   "####S####"],
  // 5 — köşeye itilen taş sıkışır: doğru sırayla it.
  ["#####K###",
   "#..P....#",
   "#.B..##.#",
   "#....B..#",
   "#.##...P#",
   "#.......#",
   "####S####"],
  // 6 — taş tablanın üstünde başlar: onu yerinde bırak, öteki ikisini getir (bozarsan ↺).
  ["##K######",
   "#...P...#",
   "#.#.#.#.#",
   "#..B*B..#",
   "#.#...#.#",
   "#...P...#",
   "######S##"],
  // 7 — duvarın çevresinden dolaştır.
  ["#####K#####",
   "#...#.....#",
   "#.B.#..P..#",
   "#.........#",
   "#.........#",
   "#####S#####"],
  // 8 — iki taşı iki yana indir. (soru kapısı)
  ["#######K#",
   "#.......#",
   "#..B.B..#",
   "#.#...#.#",
   "#P.....P#",
   "#.......#",
   "####S####"],
  // 9 — üç taş.
  ["#####K#####",
   "#P.......P#",
   "#..B...B..#",
   "#....#....#",
   "#....B....#",
   "#....P....#",
   "#.........#",
   "#####S#####"],
  // 10 — sıra önemli (dört taş).
  ["#####K#####",
   "#P.......P#",
   "#.#B...B#.#",
   "#.........#",
   "#.#B...B#.#",
   "#P.......P#",
   "#####S#####"],
  // 11 — iki odalı bahçe.
  ["#########K###",
   "#.....#....P#",
   "#.B...#.....#",
   "#.....B.....#",
   "#.....#..B..#",
   "#P....#....P#",
   "###S#########"],
  // 12 — final. (soru kapısı)
  ["#######K#######",
   "#P...........P#",
   "#.##.#####.##.#",
   "#...B.....B...#",
   "#.#....#....#.#",
   "#...B.....B...#",
   "#.##.#####.##.#",
   "#P...........P#",
   "#######S#######"],
];

export interface Oda {
  no: number;
  gen: number; der: number;
  duvar: Uint8Array;
  tablalar: Array<{ x: number; z: number }>;
  taslar: Array<{ x: number; z: number }>;
  bas: { x: number; z: number };
  kapi: { x: number; z: number };
  /** Çıkış kapısı sesli soru sorar mı (her 4. oda). */
  soru: boolean;
}
export const ODA_SAYISI = ODA_CIZIMLERI.length;
export const soruOdasiMi = (no: number) => no % 4 === 3;

export function odaKur(no: number): Oda {
  const c = ODA_CIZIMLERI[no];
  const der = c.length, gen = c[0].length;
  const o: Oda = { no, gen, der, duvar: new Uint8Array(gen * der), tablalar: [], taslar: [], bas: { x: 0, z: 0 }, kapi: { x: 0, z: 0 }, soru: soruOdasiMi(no) };
  for (let z = 0; z < der; z++) for (let x = 0; x < gen; x++) {
    const ch = c[z][x];
    if (ch === "#") o.duvar[z * gen + x] = 1;
    if (ch === "P" || ch === "*") o.tablalar.push({ x, z });
    if (ch === "B" || ch === "*") o.taslar.push({ x, z });
    if (ch === "S") o.bas = { x, z };
    if (ch === "K") o.kapi = { x, z };
  }
  return o;
}

/** Karakter/taş için zemin mi (duvar, kapı ve giriş hariç: kapı ayrıca açılır). */
export const zeminMi = (o: Oda, x: number, z: number) => x > 0 && z > 0 && x < o.gen - 1 && z < o.der - 1 && !o.duvar[z * o.gen + x];
export const tasVarMi = (taslar: ReadonlyArray<{ x: number; z: number }>, x: number, z: number) => taslar.some((t) => t.x === x && t.z === z);
export const tablalarDoluMu = (o: Oda, taslar: ReadonlyArray<{ x: number; z: number }>) => o.tablalar.every((p) => tasVarMi(taslar, p.x, p.z));

/** (x,z)'deki taş (dx,dz) yönüne itilebilir mi: önü zemin ve boş. */
export function itilebilirMi(o: Oda, taslar: ReadonlyArray<{ x: number; z: number }>, x: number, z: number, dx: number, dz: number): boolean {
  const nx = x + dx, nz = z + dz;
  return tasVarMi(taslar, x, z) && zeminMi(o, nx, nz) && !tasVarMi(taslar, nx, nz);
}
/** İt: yeni taş dizisi (değişmez veri — çözücü ve oyun aynı işlevi kullanır). */
export function it(taslar: ReadonlyArray<{ x: number; z: number }>, x: number, z: number, dx: number, dz: number) {
  return taslar.map((t) => (t.x === x && t.z === z ? { x: x + dx, z: z + dz } : t));
}

/**
 * Çözücü: en az kaç İTİŞ gerekir (karakter serbestçe yürür). Çözümsüzse null.
 * Durum = (karakterin taşlara dokunmadan gidebildiği bölgenin temsilcisi, taş konumları).
 * A* (sezgi: her taşın en yakın tablaya Manhattan uzaklığı — itiş başına en çok 1 azalır,
 * yani kabul edilebilir) + köşe kilidi budaması (tablada olmayan, iki yanı duvar taş kurtulamaz).
 */
export function bulmacaCoz(o: Oda, sinir = 400000): number | null {
  // ⚠️ Girişin içi duvarsa karakter odaya hiç giremez (bir oda tam böyle çizilmişti ve çözücü,
  // duvar karesinden başlayan bölgeyle onu "çözülebilir" sanmıştı).
  if (!zeminMi(o, o.bas.x, o.bas.z - 1) || tasVarMi(o.taslar, o.bas.x, o.bas.z - 1)) return null;
  const r = cozIc(o, o.taslar, o.bas.x, o.bas.z - 1, sinir);
  return r === "sinir" ? null : r;
}

/**
 * 🪨↺ SIKIŞTI MI (kullanıcı, 24 Kasım 2026: *"taşı kenara sabitledin diyelim, geri çekemiyorsun… çocuk bunu nasıl
 * anlayacak?"*). Şimdiki taşlar ve çocuğun yeriyle oda artık çözülemiyorsa true; oyun o an büyük düğmeyi "↺ Baştan"
 * yapar. Çözücü sınıra takılırsa (emin değil) false: yanlışlıkla "sıkıştı" demektense susmak iyidir.
 */
export function sikistiMi(o: Oda, taslar: ReadonlyArray<{ x: number; z: number }>, px: number, pz: number, sinir = 60000): boolean {
  if (tablalarDoluMu(o, taslar) || !zeminMi(o, px, pz)) return false;
  return cozIc(o, taslar, px, pz, sinir) === null;
}

function cozIc(o: Oda, taslar0: ReadonlyArray<{ x: number; z: number }>, px0: number, pz0: number, sinir: number): number | null | "sinir" {
  const duvar = (x: number, z: number) => !zeminMi(o, x, z);
  const tabla = new Set(o.tablalar.map((p) => p.z * o.gen + p.x));
  const kose = (x: number, z: number) => !tabla.has(z * o.gen + x) && (duvar(x - 1, z) || duvar(x + 1, z)) && (duvar(x, z - 1) || duvar(x, z + 1));
  const sezgi = (t: ReadonlyArray<{ x: number; z: number }>) => t.reduce((a, s) => a + Math.min(...o.tablalar.map((p) => Math.abs(p.x - s.x) + Math.abs(p.z - s.z))), 0);
  const bolge = (px: number, pz: number, t: ReadonlyArray<{ x: number; z: number }>) => {
    const gor = new Set<number>([pz * o.gen + px]);
    const q = [[px, pz]];
    for (let i = 0; i < q.length; i++) {
      const [x, z] = q[i];
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz, k = nz * o.gen + nx;
        if (gor.has(k) || !zeminMi(o, nx, nz) || tasVarMi(t, nx, nz)) continue;
        gor.add(k); q.push([nx, nz]);
      }
    }
    return gor;
  };
  type D = { b: Set<number>; t: ReadonlyArray<{ x: number; z: number }>; n: number };
  const anahtar = (b: Set<number>, t: ReadonlyArray<{ x: number; z: number }>) => `${Math.min(...b)}|${t.map((s) => s.z * o.gen + s.x).sort((a, c) => a - c).join(",")}`;
  const kova: D[][] = [];
  const ekle = (d: D) => { const f = d.n + sezgi(d.t); (kova[f] ??= []).push(d); };
  const gorulen = new Set<string>();
  const ilkB = bolge(px0, pz0, taslar0);
  gorulen.add(anahtar(ilkB, taslar0));
  ekle({ b: ilkB, t: taslar0, n: 0 });
  let islenen = 0;
  for (let f = 0; f < kova.length; f++) {
    const k = kova[f];
    while (k && k.length) {
      const s = k.pop()!;
      if (tablalarDoluMu(o, s.t)) return s.n;
      if (++islenen > sinir) return "sinir";
      for (const t of s.t) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        // İtmek için karakter taşın ARKASINDA olmalı.
        if (!s.b.has((t.z - dz) * o.gen + (t.x - dx)) || !itilebilirMi(o, s.t, t.x, t.z, dx, dz)) continue;
        if (kose(t.x + dx, t.z + dz)) continue;
        const yt = it(s.t, t.x, t.z, dx, dz);
        const yb = bolge(t.x, t.z, yt);
        const a = anahtar(yb, yt);
        if (gorulen.has(a)) continue;
        gorulen.add(a);
        ekle({ b: yb, t: yt, n: s.n + 1 });
      }
    }
  }
  return null;
}

// ---- kayıt -------------------------------------------------------------------------
/**
 * `gun`, `bugun`: o gün İLK KEZ çözülen oda sayısı (günde `BAHCE_GUNLUK` oda; kullanıcı, 25 Kasım 2026: *"sonsuza kadar
 * gitmesin, 1-2 bölüm geçince bir etkinlik olsun"*). Yazılmazsa 0.
 */
export interface BulmacaDurum { cozulen: number[]; kupa: boolean; gun?: number; bugun?: number }
export const yeniBulmaca = (): BulmacaDurum => ({ cozulen: [], kupa: false });
/** Günde en çok kaç YENİ oda (sonra baykuş gelir, kalanı ertesi gün). Çözülmüş odaları yeniden oynamak sınırsız. */
export const BAHCE_GUNLUK = 2;
/** Bugünün yeni oda payı doldu mu (bütün odalar çözüldüyse sınır yok: hepsi tekrar oyunu). */
export const bahceBugunBittiMi = (b: BulmacaDurum, gun: number) =>
  b.cozulen.length < ODA_SAYISI && b.gun === gun && (b.bugun ?? 0) >= BAHCE_GUNLUK;
export function bulmacaCozKayit(v: unknown): BulmacaDurum {
  const t = yeniBulmaca();
  if (!v || typeof v !== "object") return t;
  const o = v as Partial<BulmacaDurum>;
  if (Array.isArray(o.cozulen)) t.cozulen = [...new Set(o.cozulen.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < ODA_SAYISI))].sort((a, b) => a - b);
  t.kupa = o.kupa === true;
  if (typeof o.gun === "number" && o.gun >= 0 && typeof o.bugun === "number" && o.bugun > 0) { t.gun = Math.floor(o.gun); t.bugun = Math.floor(o.bugun); }
  return t;
}
/** Girilecek oda: ilk çözülmemiş; hepsi çözüldüyse baştan (yeniden oynanır, ödül yok). */
export const girisOdasi = (b: BulmacaDurum) => { for (let i = 0; i < ODA_SAYISI; i++) if (!b.cozulen.includes(i)) return i; return 0; };
export const BAHCE_ODA_ODUL = (no: number) => 15 + 5 * Math.floor(no / 2);
export const BAHCE_KUPA = 150;
export const BAHCE_SORU = 15;
