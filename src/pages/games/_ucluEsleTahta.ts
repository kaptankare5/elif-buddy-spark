// =============================================================
// ÜÇLÜ EŞLE — KATMANLI TAHTA (saf modül: React yok, DOM yok)
//
// ⚠️ NEDEN: taşlar rastgele saçılıyordu ve HEPSİ dokunulabilirdi; üst üste
// binme anlamsızdı, rastgele basan çocuk bile bölümü geçiyordu (kullanıcı:
// "rastgele basarak bile bölümü geçebiliyoruz"). Artık taşlar katlıdır: üstü
// kapalı taşa dokunulamaz, açık taşlardan hangisini alacağını düşünmek gerekir.
//
// ⚠️ ÇÖZÜLEBİLİRLİK YAPI GEREĞİDİR, RASTGELE DENEME DEĞİL: önce konumlar kurulur,
// sonra her adımda AÇIK taşlardan biri "kaldırılarak" bir çözüm sırası çıkarılır.
// Türler bu sıraya pencere pencere (6'lık: 2 tür × 3, ileride 9'luk: 3 tür × 3)
// dağıtılır. Bu sırayla oynayan tepside en çok 4 (9'lukta 6) taş biriktirir;
// tepsi 7 olduğu için hep biter. Rastgele basan ise türleri karıştırıp tepsiyi doldurur.
//
// Konum yarım-taş ızgarasındadır: gx, gy birimi yarım taş; bir taş 2×2 yarım
// hücre kaplar. Kat k'nin ızgarası gx = k + 2i (i = 0..4-k): her kat yarım taş
// kayık ve bir sıra dar → kendiliğinden piramit. Alanın tamamı gx, gy ∈ 0..8
// (yatayda ve dikeyde 5 taş).
// =============================================================

export type Tas = {
  id: number;
  /** Türün tahtadaki sırası (0..tur-1) → hem içerik hem taş rengi. */
  tur: number;
  kat: number;
  gx: number;
  gy: number;
};

export type BolumAyari = {
  kat: number;
  tur: number;
  /** Taş sayısı (hep 3'ün katı). */
  adet: number;
  /** Çözüm sırasının pencere boyu: 6 (2 tür) ya da 9 (3 tür). */
  pencere: 6 | 9;
};

/** Izgaradaki en büyük konum (gx, gy 0..ALAN_UST). */
export const ALAN_UST = 8;
const EN_COK_KAT = 4;

let _uid = 0;

/** Bu taşın üstünde (daha yüksek katta) alanı örtüşen bir taş var mı? */
export function ustuKapali(tas: Tas, taslar: readonly Tas[]): boolean {
  for (const t of taslar) {
    if (t.kat > tas.kat && Math.abs(t.gx - tas.gx) < 2 && Math.abs(t.gy - tas.gy) < 2) return true;
  }
  return false;
}

/** Açık (üstü kapalı olmayan) taşlar. */
export function acikTaslar(taslar: readonly Tas[]): Tas[] {
  return taslar.filter((t) => !ustuKapali(t, taslar));
}

/**
 * Bölümün ayarı. `cesitTavani` oyunun zorluk tavanıdır (`cesitSayisi()`):
 * tür sayısı onu geçmez, en az 3'tür (tavan 3'ten küçükse tavan kadar).
 *
 * ⚠️ Rastgele basan HİÇBİR bölümü kolay geçmemeli (kullanıcı, 27 Kasım 2026: "rastgele basarak bölümü geçebiliyorsun").
 * Ölçüm (300 tahta, Kolay = tavan 6): rastgele basan 1-7. bölümde %5/%8/%2/%1/%1/%0/%1; tepside en çok biriken türü
 * seçen basit oyuncu %92/%88/%81/%75/%50/%51/%54. Eski tablo (1. bölüm 4 tür, Kolay tavan 4) rastgeleye %57 veriyordu.
 * Bekçi `ucluEsleTahta.test.ts`.
 *
 * | bölüm | kat | tür | taş | pencere |
 * | 1     | 2   | 6   | 24  | 6 |
 * | 2     | 3   | 6   | 27  | 6 |
 * | 3     | 3   | 7   | 30  | 6 |
 * | 4     | 3   | 7   | 33  | 6 |
 * | 5     | 4   | 7   | 36  | 9 |
 * | 6     | 4   | 8   | 39  | 9 |
 * | 7+    | 4   | 8   | 42  | 9 |
 * (tür, zorluk tavanını geçmez: taş paleti 7 renk)
 */
export function bolumAyari(bolum: number, cesitTavani: number): BolumAyari {
  const TABLO: ReadonlyArray<readonly [number, number, number, 6 | 9]> = [
    [2, 6, 24, 6],
    [3, 6, 27, 6],
    [3, 7, 30, 6],
    [3, 7, 33, 6],
    [4, 7, 36, 9],
    [4, 8, 39, 9],
    [4, 8, 42, 9],
  ];
  const b = Math.max(1, Math.floor(Number.isFinite(bolum) ? bolum : 1));
  const [kat, turTaban, adet, pencere] = TABLO[Math.min(b, TABLO.length) - 1];
  const tavan = Math.max(1, Math.floor(cesitTavani));
  const tur = Math.max(Math.min(turTaban, tavan), Math.min(3, tavan));
  return { kat: Math.min(kat, EN_COK_KAT), tur: Math.min(tur, adet / 3), adet, pencere };
}

// ------------------------------------------------------------------
// Konumlar
// ------------------------------------------------------------------

type Konum = { kat: number; gx: number; gy: number };

/** Biçim şablonları: merkezden uzaklık ölçüsü. Küçük olan önce seçilir. */
const BICIMLER: ReadonlyArray<(dx: number, dy: number) => number> = [
  (dx, dy) => Math.hypot(dx, dy),                    // yuvarlak ada
  (dx, dy) => Math.abs(dx) + Math.abs(dy),           // elmas
  (dx, dy) => Math.max(Math.abs(dx), Math.abs(dy)),  // kare
  (dx, dy) => Math.hypot(dx * 0.7, dy * 1.25),       // yatık ada (geniş)
  (dx, dy) => Math.min(Math.abs(dx), Math.abs(dy)) * 1.6 + Math.max(Math.abs(dx), Math.abs(dy)) * 0.35, // artı
];

const KAT_PAYLARI: Record<number, readonly number[]> = {
  1: [1],
  2: [0.62, 0.38],
  3: [0.5, 0.32, 0.18],
  4: [0.45, 0.3, 0.17, 0.08],
};

function katIzgarasi(kat: number): Konum[] {
  const out: Konum[] = [];
  const n = 5 - kat;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) out.push({ kat, gx: kat + 2 * i, gy: kat + 2 * j });
  return out;
}

/** Alt kattan kaç taş bu konumun altında (destek). */
function destek(k: Konum, alt: readonly Konum[]): number {
  let n = 0;
  for (const a of alt) if (Math.abs(a.gx - k.gx) < 2 && Math.abs(a.gy - k.gy) < 2) n++;
  return n;
}

function konumlariKur(ayar: BolumAyari, bolum: number, rnd: () => number): Konum[] {
  const olc = BICIMLER[(bolum - 1 + Math.floor(rnd() * 2)) % BICIMLER.length];
  const merkez = ALAN_UST / 2;
  const puan = (k: Konum) => olc(k.gx - merkez, k.gy - merkez) + rnd() * 0.9;

  const paylar = KAT_PAYLARI[ayar.kat] ?? KAT_PAYLARI[2];
  const kotalar = paylar.map((p, k) => Math.min(katIzgarasi(k).length, Math.round(ayar.adet * p)));
  // Yuvarlama artığı tabana.
  kotalar[0] += ayar.adet - kotalar.reduce((a, b) => a + b, 0);
  kotalar[0] = Math.min(kotalar[0], katIzgarasi(0).length);

  const katlar: Konum[][] = [];
  for (let k = 0; k < paylar.length; k++) {
    const aday = katIzgarasi(k).filter((c) => k === 0 || destek(c, katlar[k - 1]) >= 2);
    aday.sort((a, b) => puan(a) - puan(b));
    katlar.push(aday.slice(0, kotalar[k]));
  }

  // Eksik kaldıysa (destek yetmedi) alttan yukarı boş yerlerle tamamla.
  let toplam = katlar.reduce((a, l) => a + l.length, 0);
  for (let k = 0; k < katlar.length && toplam < ayar.adet; k++) {
    const dolu = new Set(katlar[k].map((c) => `${c.gx},${c.gy}`));
    const bos = katIzgarasi(k)
      .filter((c) => !dolu.has(`${c.gx},${c.gy}`) && (k === 0 || destek(c, katlar[k - 1]) >= 1))
      .sort((a, b) => puan(a) - puan(b));
    for (const c of bos) {
      if (toplam >= ayar.adet) break;
      katlar[k].push(c);
      toplam++;
    }
  }
  return katlar.flat();
}

// ------------------------------------------------------------------
// Çözüm sırası ve tür dağıtımı
// ------------------------------------------------------------------

function karistir<T>(a: T[], rnd: () => number): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Her adımda AÇIK taşlardan rastgele birini kaldırarak çözüm sırası (indisler). */
function cozumSirasi(konumlar: readonly Konum[], rnd: () => number): number[] {
  const kalan = konumlar.map((k, i) => ({ ...k, id: i, tur: 0 }));
  const sira: number[] = [];
  while (kalan.length > 0) {
    const acik = kalan.filter((t) => !ustuKapali(t, kalan));
    const sec = acik[Math.floor(rnd() * acik.length)];
    sira.push(sec.id);
    kalan.splice(kalan.indexOf(sec), 1);
  }
  return sira;
}

/** Üçlülerin tür listesi: her tür en az bir üçlü; tur döngüsü karıştırılır, ardışık aynı tür olmaz. */
function uclulerinTurleri(ucluSayisi: number, tur: number, rnd: () => number): number[] {
  const out: number[] = [];
  while (out.length < ucluSayisi) {
    const dongu = karistir(Array.from({ length: tur }, (_, i) => i), rnd);
    if (out.length > 0 && dongu[0] === out[out.length - 1] && dongu.length > 1) {
      [dongu[0], dongu[1]] = [dongu[1], dongu[0]];
    }
    out.push(...dongu);
  }
  return out.slice(0, ucluSayisi);
}

export type TahtaAyrintisi = {
  taslar: Tas[];
  /** Tahtanın kurulduğu çözüm sırası (taş kimlikleri, ilk kaldırılan başta). */
  cozum: number[];
  ayar: BolumAyari;
};

/** Tahtayı çözüm sırasıyla birlikte kurar (test ve ipucu için). */
export function tahtaKurAyrintili(bolum: number, turSayisi: number, rnd: () => number = Math.random): TahtaAyrintisi {
  const b = Math.max(1, Math.floor(bolum) || 1);
  const ayar = bolumAyari(b, turSayisi);
  const konumlar = konumlariKur(ayar, b, rnd);
  // Taş sayısı 3'ün katı (konum eksik kaldıysa aşağı yuvarla).
  const adet = konumlar.length - (konumlar.length % 3);
  const kullan = konumlar.slice(0, adet);
  const sira = cozumSirasi(kullan, rnd);

  const pencereUclu = ayar.pencere / 3;
  const ucluTur = uclulerinTurleri(adet / 3, Math.min(ayar.tur, Math.max(1, adet / 3)), rnd);
  const turu: number[] = new Array(adet).fill(0);
  for (let p = 0; p * pencereUclu < ucluTur.length; p++) {
    const turler = ucluTur.slice(p * pencereUclu, (p + 1) * pencereUclu);
    const etiket = karistir(turler.flatMap((t) => [t, t, t]), rnd);
    const bas = p * ayar.pencere;
    etiket.forEach((t, i) => { turu[sira[bas + i]] = t; });
  }

  const ilkId = _uid + 1;
  _uid += adet;
  const taslar: Tas[] = kullan.map((k, i) => ({ id: ilkId + i, tur: turu[i], kat: k.kat, gx: k.gx, gy: k.gy }));
  return { taslar, cozum: sira.map((i) => ilkId + i), ayar: { ...ayar, adet } };
}

/** Bölümün tahtası. Doğru sırayla oynayan her zaman bitirir (bkz. dosya başı). */
export function tahtaKur(bolum: number, turSayisi: number, rnd: () => number = Math.random): Tas[] {
  return tahtaKurAyrintili(bolum, turSayisi, rnd).taslar;
}

/**
 * Verilen sıra (taş kimlikleri) oyunun kuralıyla oynanınca tahta biter mi?
 * Her adımda taş açık olmalı; üçlü tamamlanınca tepsiden düşer; tepsi
 * `tepsi` kadar dolarsa (üçlü tamamlanmadan) kayıptır.
 */
export function siraGecerliMi(taslar: readonly Tas[], sira: readonly number[], tepsi = 7): boolean {
  const kalan = [...taslar];
  const elde = new Map<number, number>();
  let dolu = 0;
  for (const id of sira) {
    const t = kalan.find((x) => x.id === id);
    if (!t || ustuKapali(t, kalan)) return false;
    kalan.splice(kalan.indexOf(t), 1);
    const n = (elde.get(t.tur) ?? 0) + 1;
    dolu++;
    if (n >= 3) { elde.set(t.tur, n - 3); dolu -= 3; }
    else {
      elde.set(t.tur, n);
      if (dolu >= tepsi) return false;
    }
  }
  return kalan.length === 0 && dolu === 0;
}

/**
 * Arama ile çözülebilirlik (küçük tahtalar ve test için). Düğüm sınırı
 * aşılırsa `null` döner (bilinmiyor).
 */
export function cozulebilirMi(taslar: readonly Tas[], tepsi = 7, dugumSiniri = 200_000): boolean | null {
  const gorulen = new Set<string>();
  let dugum = 0;
  const ara = (kalan: Tas[], elde: Map<number, number>, dolu: number): boolean | null => {
    if (kalan.length === 0) return dolu === 0;
    if (++dugum > dugumSiniri) return null;
    const anahtar = kalan.map((t) => t.id).sort((a, b) => a - b).join(",") + "|" +
      [...elde.entries()].filter(([, n]) => n > 0).sort((a, b) => a[0] - b[0]).map(([k, n]) => `${k}:${n}`).join(",");
    if (gorulen.has(anahtar)) return false;
    gorulen.add(anahtar);
    const acik = acikTaslar(kalan).sort((a, b) => (elde.get(b.tur) ?? 0) - (elde.get(a.tur) ?? 0));
    let bilinmiyor = false;
    for (const t of acik) {
      const n = (elde.get(t.tur) ?? 0) + 1;
      let yeniDolu = dolu + 1;
      const yeni = new Map(elde);
      if (n >= 3) { yeni.set(t.tur, n - 3); yeniDolu -= 3; }
      else {
        if (yeniDolu >= tepsi) continue;
        yeni.set(t.tur, n);
      }
      const s = ara(kalan.filter((x) => x !== t), yeni, yeniDolu);
      if (s === true) return true;
      if (s === null) bilinmiyor = true;
    }
    return bilinmiyor ? null : false;
  };
  return ara([...taslar], new Map(), 0);
}
