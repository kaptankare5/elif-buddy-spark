// ÜÇLÜ EŞLEŞTİR — SAF TAHTA KURALLARI (DOM, tuval, React YOK).
//
// Motor (`_ucluMotor.ts`) her karede bu fonksiyonlara tahtanın o anki "tür
// görüntüsünü" verir: hücrede DURAN (düşmeyen, kilitli olmayan) sıradan bir
// taş varsa türü, yoksa −1. Bu yüzden kurallar testte tek başına sınanabilir
// (`ucluEslestir.test.ts`) — tuval açmadan, zaman beklemeden.
//
// Tasarım belgesi: `docs/eslestirme-tasarim.md`. Özel taş kuralları türün
// ortak dili (dörtlü → çizgi temizleyen, L/T → alan patlatan, beşli → bir
// türü toptan temizleyen, 2×2 → uçup hedef vuran); adlar ve görünüşler bize ait.

export const SUTUN = 6;
/**
 * ⚠️ 6×8: dikey telefonda hücre ~58 px (360 px'lik telefonda ~49) — 3 yaşın
 * parmağına yeter (Apple HIG 44 pt). Daha geniş tahta yüzleri küçültür;
 * resim kelimenin KENDİSİ olduğu için okunur kalmak zorunda.
 */
export const SATIR = 8;

/**
 * Özel taşlar. Hepsi RENKSİZDİR (tür taşımaz): renkle eşleşmez, DOKUNUNCA
 * ya da bir taşla yer değiştirince çalışır. ⚠️ Neden renksiz: 3-5 yaşta
 * "dokun → patlasın" tek dokunuştur; renkli özel taşın patlaması için onu da
 * üçlemek gerekir ve küçük çocuk elindeki gücü hiç kullanamaz.
 *  · roketY — yatay çift yönlü ok şekeri: SATIRI temizler
 *  · roketD — dikey: SÜTUNU temizler
 *  · kutu   — hediye kutusu: çevresini (Manhattan ≤ 2) patlatır
 *  · kelebek — komşu 4 taşı alır, uçup uzaktaki bir taşı vurur
 *  · top    — gökkuşağı topu: bir türün bütün taşlarını alır
 */
export type OzelTur = "roketY" | "roketD" | "kutu" | "kelebek" | "top";

export type Hucre = readonly [number, number]; // [satır, sütun]

export type Sekil = "uc" | "dort" | "bes" | "lt" | "kare";

export interface Grup {
  tur: number;
  hucreler: Hucre[];
  sekil: Sekil;
  /** Doğacak özel taş (üçlüde null). */
  ozel: OzelTur | null;
  /** Özel taşın doğacağı hücre (üçlüde null). */
  yer: Hucre | null;
}

/** Tür görüntüsü: tur[satır][sütun] — −1 = eşleşmeye katılmaz. */
export type TurIzgara = number[][];

export function bosIzgara(deger = -1): TurIzgara {
  return Array.from({ length: SATIR }, () => Array.from({ length: SUTUN }, () => deger));
}

const anahtar = (r: number, c: number) => r * SUTUN + c;

/**
 * Tahtadaki bütün eşleşme gruplarını bulur ve her grubun doğuracağı özel
 * taşı söyler.
 *
 * Öncelik (türün ortak kuralı): beşli düz çizgi → top; yatay VE dikey üçlü
 * birlikte (L/T/+) → kutu; dörtlü çizgi → roket (çizgiye DİK); 2×2 kare →
 * kelebek; düz üçlü → özel yok.
 *
 * ⚠️ ROKET ÇİZGİYE DİK DOĞAR: yatay dörtlü dikey roket verir. Aynı yönde
 * doğsaydı az önce boşalan satırı temizlerdi — çocuk gücünü boşa harcardı.
 * Okları roketin üstünde çizildiği için yön ekranda okunur.
 *
 * @param tercih özel taşın doğacağı hücre için öncelik sırası (oyuncunun
 *   kaydırdığı taşın yeni yeri önce gelir — çocuk "benim yaptığım yerde
 *   doğdu" görsün). Gruba girmiyorsa kurala göre seçilir.
 */
export function eslesmeleriBul(tg: TurIzgara, tercih: readonly Hucre[] = []): Grup[] {
  const yatay = new Int8Array(SATIR * SUTUN);   // hücrenin içinde olduğu yatay koşunun boyu
  const dikey = new Int8Array(SATIR * SUTUN);
  const kare = new Uint8Array(SATIR * SUTUN);
  const isaret = new Uint8Array(SATIR * SUTUN);

  for (let r = 0; r < SATIR; r++) {
    let bas = 0;
    for (let c = 1; c <= SUTUN; c++) {
      const ayni = c < SUTUN && tg[r][c] >= 0 && tg[r][c] === tg[r][bas];
      if (ayni) continue;
      const boy = c - bas;
      if (boy >= 3 && tg[r][bas] >= 0) {
        for (let k = bas; k < c; k++) { yatay[anahtar(r, k)] = boy; isaret[anahtar(r, k)] = 1; }
      }
      bas = c;
    }
  }
  for (let c = 0; c < SUTUN; c++) {
    let bas = 0;
    for (let r = 1; r <= SATIR; r++) {
      const ayni = r < SATIR && tg[r][c] >= 0 && tg[r][c] === tg[bas][c];
      if (ayni) continue;
      const boy = r - bas;
      if (boy >= 3 && tg[bas][c] >= 0) {
        for (let k = bas; k < r; k++) { dikey[anahtar(k, c)] = boy; isaret[anahtar(k, c)] = 1; }
      }
      bas = r;
    }
  }
  for (let r = 0; r + 1 < SATIR; r++) {
    for (let c = 0; c + 1 < SUTUN; c++) {
      const t = tg[r][c];
      if (t < 0) continue;
      if (tg[r][c + 1] === t && tg[r + 1][c] === t && tg[r + 1][c + 1] === t) {
        for (const [rr, cc] of [[r, c], [r, c + 1], [r + 1, c], [r + 1, c + 1]] as const) {
          kare[anahtar(rr, cc)] = 1;
          isaret[anahtar(rr, cc)] = 1;
        }
      }
    }
  }

  // İşaretli, aynı türden komşu hücreler tek grup (birleşim-bul).
  const ebeveyn = new Int16Array(SATIR * SUTUN).map((_, i) => i);
  const kok = (i: number): number => {
    while (ebeveyn[i] !== i) { ebeveyn[i] = ebeveyn[ebeveyn[i]]; i = ebeveyn[i]; }
    return i;
  };
  const birlestir = (a: number, b: number) => { const x = kok(a), y = kok(b); if (x !== y) ebeveyn[y] = x; };
  for (let r = 0; r < SATIR; r++) {
    for (let c = 0; c < SUTUN; c++) {
      const i = anahtar(r, c);
      if (!isaret[i]) continue;
      if (c + 1 < SUTUN && isaret[i + 1] && tg[r][c + 1] === tg[r][c]) birlestir(i, i + 1);
      if (r + 1 < SATIR && isaret[i + SUTUN] && tg[r + 1][c] === tg[r][c]) birlestir(i, i + SUTUN);
    }
  }

  const kumeler = new Map<number, Hucre[]>();
  for (let r = 0; r < SATIR; r++) {
    for (let c = 0; c < SUTUN; c++) {
      const i = anahtar(r, c);
      if (!isaret[i]) continue;
      const k = kok(i);
      const l = kumeler.get(k);
      if (l) l.push([r, c]); else kumeler.set(k, [[r, c]]);
    }
  }

  const gruplar: Grup[] = [];
  for (const hucreler of kumeler.values()) {
    const [r0, c0] = hucreler[0];
    const tur = tg[r0][c0];
    let maksY = 0, maksD = 0, kareVar = false;
    for (const [r, c] of hucreler) {
      const i = anahtar(r, c);
      maksY = Math.max(maksY, yatay[i]);
      maksD = Math.max(maksD, dikey[i]);
      if (kare[i]) kareVar = true;
    }
    let sekil: Sekil;
    let ozel: OzelTur | null;
    if (maksY >= 5 || maksD >= 5) { sekil = "bes"; ozel = "top"; }
    else if (maksY >= 3 && maksD >= 3) { sekil = "lt"; ozel = "kutu"; }
    else if (maksY === 4) { sekil = "dort"; ozel = "roketD"; }
    else if (maksD === 4) { sekil = "dort"; ozel = "roketY"; }
    else if (kareVar) { sekil = "kare"; ozel = "kelebek"; }
    else { sekil = "uc"; ozel = null; }

    let yer: Hucre | null = null;
    if (ozel) {
      const tercihli = tercih.find(([tr, tc]) => hucreler.some(([r, c]) => r === tr && c === tc));
      if (tercihli) yer = [tercihli[0], tercihli[1]];
      else if (sekil === "lt") {
        yer = hucreler.find(([r, c]) => yatay[anahtar(r, c)] >= 3 && dikey[anahtar(r, c)] >= 3) ?? null;
      } else if (sekil === "kare") {
        // Karenin sol-alt hücresi: kelebek tahtanın alt yarısında doğsun,
        // yukarıdan düşen taşlar onu hemen örtmesin.
        let en: Hucre = hucreler[0];
        for (const h of hucreler) if (kare[anahtar(h[0], h[1])] && (h[0] > en[0] || (h[0] === en[0] && h[1] < en[1]))) en = h;
        yer = en;
      }
      if (!yer) yer = ortadaki(hucreler, maksY >= maksD ? "yatay" : "dikey");
    }
    gruplar.push({ tur, hucreler, sekil, ozel, yer });
  }
  gruplar.sort((a, b) => anahtar(a.hucreler[0][0], a.hucreler[0][1]) - anahtar(b.hucreler[0][0], b.hucreler[0][1]));
  return gruplar;
}

/** En uzun koşunun ortasındaki hücre (çift boyda alt/sol orta). */
function ortadaki(h: Hucre[], yon: "yatay" | "dikey"): Hucre {
  const s = [...h].sort((a, b) => yon === "yatay" ? (a[0] - b[0]) || (a[1] - b[1]) : (a[1] - b[1]) || (a[0] - b[0]));
  return s[Math.floor((s.length - 1) / 2)];
}

// ------------------------------------------------------------ etki alanları

export interface Vurus { r: number; c: number; /** merkeze uzaklık (hücre) — gecikme bundan */ d: number }

const tahtada = (r: number, c: number) => r >= 0 && r < SATIR && c >= 0 && c < SUTUN;

/** Satır (yatay roket) ya da sütun (dikey roket) — merkez hariç, yakından uzağa. */
export function cizgiHedefleri(r: number, c: number, yon: "yatay" | "dikey"): Vurus[] {
  const out: Vurus[] = [];
  if (yon === "yatay") for (let k = 0; k < SUTUN; k++) { if (k !== c) out.push({ r, c: k, d: Math.abs(k - c) }); }
  else for (let k = 0; k < SATIR; k++) { if (k !== r) out.push({ r: k, c, d: Math.abs(k - r) }); }
  return out.sort((a, b) => a.d - b.d);
}

/** Manhattan uzaklığı ≤ yarıçap olan hücreler (elmas) — merkez hariç. */
export function elmasHedefleri(r: number, c: number, yaricap: number): Vurus[] {
  const out: Vurus[] = [];
  for (let dr = -yaricap; dr <= yaricap; dr++) {
    for (let dc = -yaricap; dc <= yaricap; dc++) {
      const d = Math.abs(dr) + Math.abs(dc);
      if (d === 0 || d > yaricap) continue;
      if (tahtada(r + dr, c + dc)) out.push({ r: r + dr, c: c + dc, d });
    }
  }
  return out.sort((a, b) => a.d - b.d);
}

/** Satır + sütun (iki roket birleşince) — merkez hariç. */
export function artiHedefleri(r: number, c: number): Vurus[] {
  return [...cizgiHedefleri(r, c, "yatay"), ...cizgiHedefleri(r, c, "dikey")].sort((a, b) => a.d - b.d);
}

/** Üç satır + üç sütun (roket + kutu) — merkez hariç, tekrarsız. */
export function genisArtiHedefleri(r: number, c: number): Vurus[] {
  const gor = new Set<number>();
  const out: Vurus[] = [];
  const ekle = (rr: number, cc: number, d: number) => {
    if (!tahtada(rr, cc) || (rr === r && cc === c)) return;
    const k = anahtar(rr, cc);
    if (gor.has(k)) return;
    gor.add(k);
    out.push({ r: rr, c: cc, d });
  };
  for (let k = -1; k <= 1; k++) {
    for (let cc = 0; cc < SUTUN; cc++) ekle(r + k, cc, Math.abs(cc - c));
    for (let rr = 0; rr < SATIR; rr++) ekle(rr, c + k, Math.abs(rr - r));
  }
  return out.sort((a, b) => a.d - b.d);
}

/** Bütün tahta (iki gökkuşağı topu) — merkezden dalga. */
export function tumTahta(r: number, c: number): Vurus[] {
  const out: Vurus[] = [];
  for (let rr = 0; rr < SATIR; rr++) for (let cc = 0; cc < SUTUN; cc++) {
    if (rr === r && cc === c) continue;
    out.push({ r: rr, c: cc, d: Math.hypot(rr - r, cc - c) });
  }
  return out.sort((a, b) => a.d - b.d);
}

/** Tahtada en çok bulunan tür (eşitlikte küçük sıra). Hiç yoksa −1. */
export function enCokTur(tg: TurIzgara): number {
  const say = new Map<number, number>();
  for (const satir of tg) for (const t of satir) if (t >= 0) say.set(t, (say.get(t) ?? 0) + 1);
  let en = -1, enSay = 0;
  for (const [t, n] of [...say.entries()].sort((a, b) => a[0] - b[0])) if (n > enSay) { en = t; enSay = n; }
  return en;
}

// ------------------------------------------------------------ hamle arama

export interface Hamle {
  a: Hucre;
  b: Hucre;
  /** Ne kadar iyi: oluşan en büyük grup + özel taş payı. İpucu en iyisini gösterir. */
  puan: number;
}

/**
 * Aynı anda patlayan gruplardan TANITILACAK olanın sırası (kullanıcı, 3 Aralık 2026: "7 ile 4'ü yer değiştirdim, ikisi
 * birden parladı"; tek kelime, tek parlama). `ilkler` öncelik sırasıyla hücreler (takasta önce çocuğun ilk dokunduğu
 * taş, sonra öbürü): biri bir grubun içindeyse o grup; değilse EN BÜYÜK grup, eşitse EN ALTTAKİ (en büyük satır), o da
 * eşitse ilk bulunan. Grup yoksa -1.
 */
export function tanitGrubuSec(gruplar: ReadonlyArray<{ hucreler: readonly Hucre[] }>, ilkler: readonly Hucre[] = []): number {
  if (!gruplar.length) return -1;
  for (const ilk of ilkler) {
    const i = gruplar.findIndex((g) => g.hucreler.some(([r, c]) => r === ilk[0] && c === ilk[1]));
    if (i >= 0) return i;
  }
  let en = 0;
  const alt = (g: { hucreler: readonly Hucre[] }) => Math.max(...g.hucreler.map(([r]) => r));
  for (let i = 1; i < gruplar.length; i++) {
    const a = gruplar[i], b = gruplar[en];
    if (a.hucreler.length > b.hucreler.length || (a.hucreler.length === b.hucreler.length && alt(a) > alt(b))) en = i;
  }
  return en;
}

/**
 * Tek takasla eşleşme oluşturan en iyi hamle. `ozelMi` verilirse özel taş
 * içeren takaslar da hamledir (özel taş takasla çalışır).
 *
 * ⚠️ İPUCU ÖZEL TAŞ DOĞURAN HAMLEYİ ÖNE ALIR: çocuk ipucundan yalnız "bir
 * hamle" değil, türün asıl hazzını — dörtlüyü, L'yi — da öğrensin.
 */
export function hamleBul(tg: TurIzgara, ozelMi?: (r: number, c: number) => boolean): Hamle | null {
  let en: Hamle | null = null;
  const dene = (r1: number, c1: number, r2: number, c2: number) => {
    const o1 = ozelMi?.(r1, c1) ?? false, o2 = ozelMi?.(r2, c2) ?? false;
    let puan = 0;
    if (o1 || o2) puan = o1 && o2 ? 9 : 4;
    else {
      const a = tg[r1][c1], b = tg[r2][c2];
      if (a < 0 || b < 0 || a === b) return;
      tg[r1][c1] = b; tg[r2][c2] = a;
      for (const g of eslesmeleriBul(tg)) {
        const ilgili = g.hucreler.some(([r, c]) => (r === r1 && c === c1) || (r === r2 && c === c2));
        if (!ilgili) continue;
        puan = Math.max(puan, g.hucreler.length + (g.ozel ? 3 : 0));
      }
      tg[r1][c1] = a; tg[r2][c2] = b;
    }
    if (puan > 0 && (!en || puan > en.puan)) en = { a: [r1, c1], b: [r2, c2], puan };
  };
  for (let r = 0; r < SATIR; r++) {
    for (let c = 0; c < SUTUN; c++) {
      if (c + 1 < SUTUN) dene(r, c, r, c + 1);
      if (r + 1 < SATIR) dene(r, c, r + 1, c);
    }
  }
  return en;
}

/** Tek takasla 3'lenebilen türler (sınav şıkları buradan — soru tahtayla ilgili kalsın). */
export function oynanabilirTurler(tg: TurIzgara): number[] {
  const set = new Set<number>();
  const dene = (r1: number, c1: number, r2: number, c2: number) => {
    const a = tg[r1][c1], b = tg[r2][c2];
    if (a < 0 || b < 0 || a === b) return;
    tg[r1][c1] = b; tg[r2][c2] = a;
    for (const g of eslesmeleriBul(tg)) set.add(g.tur);
    tg[r1][c1] = a; tg[r2][c2] = b;
  };
  for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) {
    if (c + 1 < SUTUN) dene(r, c, r, c + 1);
    if (r + 1 < SATIR) dene(r, c, r + 1, c);
  }
  return [...set].sort((a, b) => a - b);
}

// ------------------------------------------------------------ tahta kurma

export type Rastgele = () => number;

/** Tohumlu rastgele (testler ve tekrarlanabilir ölçümler için). */
export function tohumlu(tohum: number): Rastgele {
  let s = tohum >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bu hücreye `t` konursa hemen eşleşme oluşur mu? (sol/üst komşulara bakar) */
function hemenEslesir(tg: TurIzgara, r: number, c: number, t: number): boolean {
  if (c >= 2 && tg[r][c - 1] === t && tg[r][c - 2] === t) return true;
  if (r >= 2 && tg[r - 1][c] === t && tg[r - 2][c] === t) return true;
  if (r >= 1 && c >= 1 && tg[r - 1][c] === t && tg[r][c - 1] === t && tg[r - 1][c - 1] === t) return true;
  return false;
}

/**
 * `t` türü (r, c)'ye konursa HER YÖNDEN eşleşme (üçlü ya da 2×2 kare) kurar mı?
 * Dolgu taşı için: komşuların hepsi (alt, üst, iki yan) dolu olabilir.
 */
export function dolguEslesirMi(tg: TurIzgara, r: number, c: number, t: number): boolean {
  const ayni = (rr: number, cc: number) => rr >= 0 && rr < SATIR && cc >= 0 && cc < SUTUN && tg[rr][cc] === t;
  let y = 1;
  for (let k = c - 1; ayni(r, k); k--) y++;
  for (let k = c + 1; ayni(r, k); k++) y++;
  if (y >= 3) return true;
  let d = 1;
  for (let k = r - 1; ayni(k, c); k--) d++;
  for (let k = r + 1; ayni(k, c); k++) d++;
  if (d >= 3) return true;
  for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const) {
    if (ayni(r + dr, c) && ayni(r, c + dc) && ayni(r + dr, c + dc)) return true;
  }
  return false;
}

/**
 * Eşleşmesiz ama EN AZ BİR HAMLESİ olan başlangıç tahtası.
 *
 * ⚠️ 2×2 KARE DE EŞLEŞMEDİR (kelebek doğurur): başlangıçta kare kalırsa
 * oyun daha çocuk dokunmadan kendi kendine patlar. 3 türlü tahtada üç kısıt
 * (sol, üst, kare) üç türü birden yasaklayabildiği için hücre hücre geri
 * izleme (backtracking) şart — rastgele denemeyle sonsuza kadar dönebilir.
 *
 * @param sec doğma ağırlığı (sipariş edilen tür daha sık gelir)
 */
export function baslangicTahtasi(turSayisi: number, sec: () => number, rnd: Rastgele = Math.random): TurIzgara {
  for (let deneme = 0; deneme < 60; deneme++) {
    const tg = bosIzgara();
    if (!doldur(tg, 0, turSayisi, sec, rnd)) continue;
    if (hamleBul(tg)) return tg;
  }
  // Pratikte buraya düşülmez (ölçüldü: 3-5 türde ilk denemede bulunuyor);
  // yine de oyun kilitlenmesin diye kısıtsız bir tahta.
  const tg = bosIzgara();
  for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) tg[r][c] = (r + c * 2) % Math.max(2, turSayisi);
  return tg;
}

function doldur(tg: TurIzgara, i: number, n: number, sec: () => number, rnd: Rastgele): boolean {
  if (i >= SATIR * SUTUN) return true;
  const r = Math.floor(i / SUTUN), c = i % SUTUN;
  // Önce ağırlıklı seçimi dene, sonra kalan türleri karışık sırayla.
  const ilk = sec();
  const sira = [ilk, ...karisik(n, rnd).filter((t) => t !== ilk)];
  for (const t of sira) {
    if (hemenEslesir(tg, r, c, t)) continue;
    tg[r][c] = t;
    if (doldur(tg, i + 1, n, sec, rnd)) return true;
  }
  tg[r][c] = -1;
  return false;
}

function karisik(n: number, rnd: Rastgele): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/**
 * KARIŞTIRMA — hamle kalmadığında. Sıradan taşların YERİNİ değiştirir (tür
 * çokluğu aynı kalır; özel taşlar yerinde durur) ki eşleşme olmasın ve en az
 * bir hamle olsun. Dönen dizi: her sıradan taşın eski hücresinden yeni
 * hücresine — motor taşları bu yollarda uçurur.
 *
 * ⚠️ KARIŞTIRMA BİR KURTARMADIR, CEZA DEĞİL: hamle sayısı düşmez.
 */
export function karistir(tg: TurIzgara, rnd: Rastgele = Math.random): Array<{ from: Hucre; to: Hucre }> | null {
  const hucreler: Hucre[] = [];
  for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) if (tg[r][c] >= 0) hucreler.push([r, c]);
  if (hucreler.length < 3) return null;
  for (let deneme = 0; deneme < 200; deneme++) {
    const sira = hucreler.map((_, i) => i);
    for (let i = sira.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [sira[i], sira[j]] = [sira[j], sira[i]]; }
    const yeni = tg.map((s) => s.slice());
    hucreler.forEach(([r, c], i) => { const [fr, fc] = hucreler[sira[i]]; yeni[r][c] = tg[fr][fc]; });
    if (eslesmeleriBul(yeni).length > 0) continue;
    if (!hamleBul(yeni)) continue;
    return hucreler.map((to, i) => ({ from: hucreler[sira[i]], to }));
  }
  return null;
}
