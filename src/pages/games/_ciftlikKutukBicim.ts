// 🪵 Kelime Çiftliği — serbest tarladaki YABANİ KÜTÜĞÜN ve İRİ KAYANIN biçimi (saf; three ve React yok).
//
// Kullanıcı (23 Kasım 2026): *"yerdeki kütükler, yerdeki küçük tahtalar çok güzel değil. Bir dala benzemiyor, ağaca
// benzemiyor. Neye benzediği belli değil."* Eskisi bir küp + yere yatık ince bir levhaydı. İki okunur biçim var:
//  0 · DEVRİK GÖVDE: yere yatmış kalın gövde; lifler boyunca koyu kabuk, iki ucunda açık renk yıllık halkalar,
//      üstünde kırık bir dal ucu, yanında kısa bir dal kütüğü, sırtında yosun.
//  1 · KESİK KÜTÜK: kısa, dik kütük; tepesinde halkalar, dibinde üç kök çıkıntısı, kenarından çıkan küçük bir filiz,
//      yerde iki balta yongası.
// Kullanıcı (24 Kasım 2026, tur 61): *"İkisi de olsun. Daha büyüklerini de ekle; onlar için daha iyi alet gereksin."*
// → Ayar paneli seçeneği kalktı: her kütüğün biçimi KENDİ KARESİNDEN türer (`kutukBicimi`, sabit karma; yarısı devrik
// gövde, yarısı kesik kütük; oyun her açılışta aynı). Köy kütükleri de aynı kuralla.
// BOY (`_ciftlikArazi.ts` `yabaniBoy`): 0 küçük · 1 büyük (≈1,5 kat) · 2 dev (≈2 kat, yosun ve mantarlı). Kare içinde
// kalır: yükseklik boyla artar, en ve derinlik kare kenarına dek genişler (komşu kareye taşmaz).
// Sahne her kutuyu aynı toplu örgüye (opak tampon) ekler: çizim çağrısı artmaz, yalnız birkaç kutu.

export const KUTUK_BICIMLERI = ["devrik gövde", "kesik kütük"] as const;
/** Yabani kütük ve kayanın boyu: 0 küçük · 1 büyük · 2 dev. */
export type YabaniBoy = 0 | 1 | 2;
export const BOY_ADLARI = ["küçük", "büyük", "dev"] as const;

/** Kareye bağlı sabit karma (0..1): aynı kare ve tuz → hep aynı sayı (kayıtta tutulmaz, oyun açılışında değişmez). */
export function kareKarmasi(x: number, z: number, tuz = 0): number {
  let h = (Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(z | 0, 0x165667b1) ^ Math.imul(tuz | 0, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
/** Bu karedeki kütüğün biçimi: 0 devrik gövde · 1 kesik kütük (karmadan; kabaca yarı yarıya). */
export const kutukBicimi = (x: number, z: number): 0 | 1 => (kareKarmasi(x, z, 0x6b75) < 0.5 ? 0 : 1);

/** Yüz yönleri sahnedeki sırayla: 0 +X · 1 −X · 2 üst · 3 alt · 4 +Z (kameraya bakan) · 5 −Z. */
export interface KutukKutusu {
  /** Kare içinde yerel köşeler (0..1); y zeminden yukarı. */
  x0: number; y0: number; z0: number; x1: number; y1: number; z1: number;
  /** Yüz başına doku adı (`_ciftlikDoku` atlası). */
  doku: (yon: number) => string;
  /** Bu yüze doku TAM oturur (halka yüzü küçük de olsa ortalı görünsün); yoksa dokunun orantılı parçası. */
  tam?: (yon: number) => boolean;
}

const sabit = (ad: string) => () => ad;
const uclar = (yan: string, uc: string, eksen: "x" | "z" | "y") => (yon: number) =>
  (eksen === "x" ? yon <= 1 : eksen === "y" ? yon === 2 || yon === 3 : yon >= 4) ? uc : yan;
const ucMu = (eksen: "x" | "z" | "y") => (yon: number) => (eksen === "x" ? yon <= 1 : eksen === "y" ? yon === 2 : yon >= 4);

/** Boya göre ölçek: en/derinlik kare ortasından (kenara dek kırpılır), yükseklik zeminden. */
const BOY_EN = [1, 1.25, 1.45] as const;
const BOY_YUKSEK = [1, 1.5, 2] as const;
/** Kare kenarına bu kadar pay bırakılır (komşu karenin çimeniyle üst üste binmesin). */
const KENAR = 0.02;

function boyla(k: KutukKutusu, boy: YabaniBoy): KutukKutusu {
  if (!boy) return k;
  const e = BOY_EN[boy], y = BOY_YUKSEK[boy];
  // Kare ortasından büyüt, kenarda kırp; kırpılıp incelen parça (kenardaki yonga) eski eniyle kenara yaslanır.
  const yat = (a0: number, a1: number): [number, number] => {
    const b0 = Math.min(1 - KENAR, Math.max(KENAR, 0.5 + (a0 - 0.5) * e)), b1 = Math.min(1 - KENAR, Math.max(KENAR, 0.5 + (a1 - 0.5) * e));
    const w = a1 - a0;
    if (b1 - b0 >= w) return [b0, b1];
    return b1 >= 1 - KENAR ? [b1 - w, b1] : [b0, b0 + w];
  };
  const kal = k.y1 - k.y0;
  // İnce katman (yosun, yonga) kalınlaşmaz; yalnız yerinden kalkar.
  const y0 = k.y0 * y, y1 = kal < 0.06 ? y0 + kal : k.y1 * y;
  const [x0, x1] = yat(k.x0, k.x1), [z0, z1] = yat(k.z0, k.z1);
  return { ...k, x0, x1, z0, z1, y0, y1 };
}
function aynala(k: KutukKutusu): KutukKutusu {
  const { doku, tam } = k;
  return { ...k, x0: 1 - k.x1, x1: 1 - k.x0, doku: (y) => doku(y <= 1 ? 1 - y : y), tam: tam && ((y) => tam(y <= 1 ? 1 - y : y)) };
}
/** Kırmızı benekli küçük mantar: sap + şapka (2 kutu). (x, z) sapın köşesi, `y` dibi, `r` şapka payı. */
function mantar(out: KutukKutusu[], x: number, y: number, z: number, s = 1) {
  out.push({ x0: x, y0: y, z0: z, x1: x + 0.05 * s, y1: y + 0.09 * s, z1: z + 0.05 * s, doku: sabit("mantar_sap") });
  out.push({ x0: x - 0.045 * s, y0: y + 0.09 * s, z0: z - 0.045 * s, x1: x + 0.095 * s, y1: y + 0.14 * s, z1: z + 0.095 * s, doku: (yon) => (yon === 3 ? "mantar_sap" : "mantar_sapka") });
}

/**
 * Bir yabani kütüğün kutuları. `ayna`: biçim x'te aynalanır (her kare aynı görünmesin; kareye bağlı, sabit).
 * Küçük kütük ≤ 0,8 blok (çalı ve kaya gibi alçak); büyük ≈1,5, dev ≈2 kat yüksek ve kareyi doldurur.
 */
export function yerKutuguKutulari(bicim: number, ayna = false, boy: YabaniBoy = 0): KutukKutusu[] {
  const out: KutukKutusu[] = [];
  const ekle = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, doku: KutukKutusu["doku"], tam?: KutukKutusu["tam"]) => {
    out.push(boyla({ x0, y0, z0, x1, y1, z1, doku, tam }, boy));
  };
  if (bicim === 1) {
    // Kesik kütük: dik gövde, tepesi halka.
    ekle(0.24, 0, 0.24, 0.76, 0.5, 0.76, uclar("kutuk_yan", "kutuk_halka", "y"), ucMu("y"));
    // Kök çıkıntıları (batı, doğu, güney).
    ekle(0.1, 0, 0.4, 0.24, 0.16, 0.6, sabit("kutuk_yan"));
    ekle(0.76, 0, 0.32, 0.9, 0.13, 0.5, sabit("kutuk_yan"));
    ekle(0.42, 0, 0.76, 0.6, 0.14, 0.9, sabit("kutuk_yan"));
    // Kenarından filiz: ince sap + iki yaprak.
    ekle(0.64, 0.5, 0.32, 0.68, 0.7, 0.36, sabit("kutuk_yan"));
    ekle(0.56, 0.62, 0.3, 0.66, 0.68, 0.4, sabit("filiz"));
    ekle(0.66, 0.68, 0.28, 0.78, 0.74, 0.38, sabit("filiz"));
    // Yerde iki balta yongası (açık renk taze tahta).
    ekle(0.08, 0, 0.8, 0.24, 0.04, 0.9, sabit("tahta"));
    ekle(0.72, 0, 0.84, 0.82, 0.035, 0.96, sabit("tahta"));
    if (boy === 2) {
      // 🍄 Dev kesik kütük: tepesinde yosun yaması, dibinde iki mantar (batı yongasının yanında).
      out.push({ x0: 0.2, y0: 1, z0: 0.2, x1: 0.48, y1: 1.03, z1: 0.5, doku: sabit("yosun") });
      mantar(out, 0.06, 0, 0.88);
      mantar(out, 0.2, 0, 0.92, 0.7);
    }
  } else {
    // Devrik gövde: x boyunca yatık, iki ucu halka.
    ekle(0.06, 0, 0.34, 0.94, 0.44, 0.78, uclar("kabuk_yatik", "kutuk_halka", "x"), ucMu("x"));
    // Sırtında kırık dal ucu (dik, tepesi küçük halka).
    ekle(0.6, 0.44, 0.47, 0.72, 0.72, 0.59, uclar("kutuk_yan", "kutuk_halka", "y"), ucMu("y"));
    // Kameraya bakan yanda kısa dal kütüğü (ucu halka).
    ekle(0.24, 0.12, 0.78, 0.36, 0.26, 0.94, uclar("kabuk_yatik", "kutuk_halka", "z"), ucMu("z"));
    // Yosun: sırtta bir yama, dibinde ince bir şerit.
    ekle(0.12, 0.44, 0.38, 0.46, 0.475, 0.72, sabit("yosun"));
    ekle(0.6, 0, 0.775, 0.92, 0.1, 0.8, sabit("yosun"));
    if (boy === 2) {
      // 🍄 Dev gövde: kameraya bakan yanında yosun örtüsü, sırtında iki mantar.
      out.push({ x0: 0.46, y0: 0.18, z0: 0.9, x1: 0.84, y1: 0.62, z1: 0.93, doku: sabit("yosun") });
      mantar(out, 0.24, 0.88, 0.5);
      mantar(out, 0.38, 0.88, 0.64, 0.75);
    }
  }
  return ayna ? out.map(aynala) : out;
}

/**
 * İri kayanın kutuları (boya göre). Küçük: eskisi gibi iri gövde + tepe taşı. Büyük: daha yüksek, yanında yumru.
 * Dev: üç basamaklı kaya, tepesinde ve önünde yosun, dibinde çakıl. Yükseklik sahnede karenin `olcek`iyle çarpılır.
 */
export function yerKayasiKutulari(boy: YabaniBoy = 0, ayna = false): KutukKutusu[] {
  const out: KutukKutusu[] = [];
  const k = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, doku: string) => out.push({ x0, y0, z0, x1, y1, z1, doku: sabit(doku) });
  if (boy === 0) {
    k(0.08, 0, 0.1, 0.92, 0.75, 0.9, "kaya");
    k(0.3, 0.7, 0.3, 0.7, 1.0, 0.7, "kaya");
  } else if (boy === 1) {
    k(0.05, 0, 0.06, 0.95, 1.1, 0.94, "kaya");
    k(0.22, 1.05, 0.24, 0.74, 1.5, 0.72, "kaya");
    k(0.62, 0, 0.7, 0.98, 0.5, 0.98, "tas");
  } else {
    k(0.03, 0, 0.04, 0.97, 1.4, 0.96, "kaya");
    k(0.14, 1.35, 0.16, 0.84, 1.85, 0.82, "kaya");
    k(0.34, 1.8, 0.32, 0.66, 2.05, 0.62, "kaya");
    k(0.16, 1.85, 0.2, 0.52, 1.88, 0.58, "yosun");
    k(0.5, 0.1, 0.96, 0.9, 0.55, 0.985, "yosun");
    k(0.04, 0, 0.9, 0.22, 0.14, 0.99, "tas");
  }
  return ayna ? out.map(aynala) : out;
}
