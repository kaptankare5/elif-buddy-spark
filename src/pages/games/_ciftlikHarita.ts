// 🌾 KELİME ÇİFTLİĞİ — ada haritası (saf veri, three.js YOK).
//
// Dünya bir blok hacmidir (Minecraft'ın görsel dili): blok (x, y, z) birim
// küptür, [x,x+1]×[y,y+1]×[z,z+1] aralığını kaplar. Yürünen kara yüzeyi
// Y = ZEMIN_Y (2) yüksekliğindedir: y=0 taş/toprak, y=1 çimen/kum. Deniz ve
// göl karelerinde y=0 kum (dip), y=1 SU (yüzey 1.85'te çizilir).
//
// ⚠️ EKSEN: x doğuya, z GÜNEYE (kameraya doğru) artar. Kamera güneyden kuzeye
// bakar; ekranda "yukarı" = −z. Tasarım ve harita aynı yönü kullanır.
//
// ⚠️ TARLA KARELERİNİN ÜST BLOĞU BURADA YOK: tarla bölgesi (en büyük hâli,
// `TARLA_ALANLARI[3]`) haritada çimen olarak durur; sürülmüş/ıslak/kilitli
// hâli oyun DURUMUNDAN gelir ve sahne o kareleri ayrı (dinamik) örgüde çizer.
// Aynı sebeple Pıtırcık evleri dost olunca eklenir (`evBloklari`).
//
// Harita TOHUMLU rastgeleyle üretilir: her açılışta aynı ada çıkar (çocuk
// adasını tanımalı) ve testler aynı kareleri bekleyebilir.

// ⚠️ 40 → 60: doğuda köprüyle bağlanan ikinci ada (meyve bahçesi, kovanlar,
// iskele, deniz feneri). Bütün indeksler W'den türüyor; elle 40 yazma.
export const W = 60;
// ⚠️ 34 → 64 (serbest tarla, Kasım 2026): yeni sıralar YALNIZ güneye eklendi (güney çayırı, `CAYIR`).
// z ≤ `ESKI_SON_Z` olan her kare (yükseklik, yürünürlük, ağaç, yapı) eskisiyle aynı. Elle 34 yazma.
export const D = 64;
export const H = 12;
export const ZEMIN_Y = 2;

/** Blok kimlikleri. ⚠️ Kayıtta saklanmaz — yalnız çizim/çarpışma için. */
export const BL = {
  HAVA: 0, CIMEN: 1, TOPRAK: 2, TAS: 3, KUM: 4, SU: 5, KUTUK: 6, YAPRAK: 7,
  ELMA_YAPRAK: 8, TAHTA: 9, CATI: 10, CAM: 11, KAPI: 12, YOL: 13, TARLA: 14,
  SURULU: 15, ISLAK: 16, CIT: 17, CIT_KAPI: 18, SANDIK: 19, TENTE_K: 20,
  TENTE_B: 21, TEZGAH: 22, SAMAN: 23, AHIR: 24, PANO: 25, CICEK_K: 26,
  CICEK_S: 27, OT: 28, KAYA: 29, CICEK_M: 30, KARPUZ: 31, EV_MAVI: 32,
  EV_YESIL: 33, EV_PEMBE: 34, EV_SARI: 35, KAPI_UST: 36, CATI_GRI: 37,
  OCAK: 38, FENER_B: 39, FENER_K: 40, FENER_LAMBA: 41, ISKELE: 42, KOVAN: 43,
  EV_TURUNCU: 44, EV_MOR: 45, EV_BEYAZ: 46, EV_LACIVERT: 47,
} as const;
export type Blok = typeof BL[keyof typeof BL];

/** Çapraz (X biçimli) çizilen bitkiler: içinden geçilir, ışığı kesmez. */
export function caprazMi(b: number): boolean {
  return b === BL.CICEK_K || b === BL.CICEK_S || b === BL.CICEK_M || b === BL.OT;
}
export function citMi(b: number): boolean { return b === BL.CIT || b === BL.CIT_KAPI; }
/** Delikli doku (yaprak, cam): küp ama arkası görünür → komşusunun yüzü çizilir. */
export function delikliMi(b: number): boolean { return b === BL.YAPRAK || b === BL.ELMA_YAPRAK || b === BL.CAM; }
/** Tam, opak küp — komşu yüzünü örter ve köşe gölgesi (AO) düşürür. */
export function opakMi(b: number): boolean {
  return b !== BL.HAVA && b !== BL.SU && !caprazMi(b) && !citMi(b) && !delikliMi(b);
}
/** Köşe gölgesi düşüren blok (yaprak da gölge düşürür, Minecraft'taki gibi). */
export function aoMi(b: number): boolean { return opakMi(b) || b === BL.YAPRAK || b === BL.ELMA_YAPRAK; }
/** Yürümeyi engeller mi? (Çapraz bitki ve çit kapısı engellemez.) */
export function katiMi(b: number): boolean {
  return b !== BL.HAVA && !caprazMi(b) && b !== BL.CIT_KAPI;
}

export interface Dikdortgen { x0: number; z0: number; x1: number; z1: number }  // dahil
export const dikIcinde = (r: Dikdortgen, x: number, z: number) =>
  x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;

/** Tarla bölgesi; seviye dükkândan büyütülür. ⚠️ Her seviye bir öncekini KAPSAR. */
export const TARLA_ALANLARI: Record<1 | 2 | 3, Dikdortgen> = {
  1: { x0: 17, z0: 16, x1: 22, z1: 19 },   // 6×4 = 24 kare
  2: { x0: 16, z0: 15, x1: 23, z1: 20 },   // 8×6 = 48
  3: { x0: 14, z0: 14, x1: 25, z1: 21 },   // 12×8 = 96
};

export type PitirId = "damla" | "filiz" | "pofu" | "piril" | "kipir" | "vizviz" | "kartopu" | "aycik";
export const PITIR_IDLERI: PitirId[] = ["damla", "filiz", "pofu", "piril", "kipir", "vizviz", "kartopu", "aycik"];

/** Pıtırcık evlerinin köşesi (2×2). Haritada boş bırakılır. Son dördü Doğu Adası'nda. */
export const EV_YERLERI: Record<PitirId, { x: number; z: number }> = {
  damla: { x: 33, z: 22 },
  filiz: { x: 17, z: 24 },
  pofu: { x: 7, z: 26 },
  piril: { x: 25, z: 25 },
  kipir: { x: 52, z: 23 },
  vizviz: { x: 47, z: 23 },
  kartopu: { x: 50, z: 16 },
  aycik: { x: 43, z: 16 },
};

/** Doğu Adası (köprü baştan sağlam, 24 Kasım 2026: ilk günden açık). */
export const DOGU = { cx: 48, cz: 17, rx: 7.2, rz: 11.5, x0: 38 };
/** Meyve fidanı yerleri (Doğu Adası bahçesi). */
export const MEYVE_SLOTLARI: Array<{ x: number; z: number }> = [
  { x: 43, z: 7 }, { x: 46, z: 7 }, { x: 49, z: 7 }, { x: 52, z: 7 },
  { x: 43, z: 10 }, { x: 46, z: 10 }, { x: 49, z: 10 }, { x: 52, z: 10 },
];
/** Arı kovanı yerleri (çiçekli çayır). */
export const KOVAN_SLOTLARI: Array<{ x: number; z: number }> = [
  { x: 43, z: 22 }, { x: 45, z: 22 }, { x: 43, z: 24 }, { x: 45, z: 24 },
];

/**
 * 🛤️ GÜNEY YOLU (eski köy yolu; kullanıcı, 12 Kasım 2026: *"çiftliğin altında bir yol olsun, yoldan aşağı inince köye
 * gidelim"*): tarlanın güneyinden başlar, kıyıyı geçip haritanın alt kenarına iner. 24 Kasım 2026'dan beri KÖYE GİTMEZ
 * (köy yolu artık köprünün ötesinden kuzeye çıkar: `KOY_YOLU`). Kullanıcı: *"ileride yeni harita ekleriz, orada başka bir
 * yere gider"* — şimdilik sonunda kapalı ahşap kapı (`GUNEY_KAPISI`, geçilmez).
 */
export const GUNEY_YOLU = { x0: 19, x1: 20, z0: 22 };
/** Güney yolunun sonundaki kapalı kapı (haritanın son sırası, yol dilinin dört karesi çit: geçilmez). */
export const GUNEY_KAPISI = { x0: GUNEY_YOLU.x0 - 1, x1: GUNEY_YOLU.x1 + 1, z: D - 1 };
/**
 * 🛤️ KÖY YOLU (kullanıcı, 24 Kasım 2026: köyün girişi köprüden HEMEN SONRAKİ yoldan yukarı çıksın; çocuk yukarı yürüyüp
 * köye girsin — köyde de güneyden girip caddeden yukarı yürüyor, yön tutarlı). Doğu Adası ana yolundan (z 13) köprünün
 * doğu ayağında ayrılır, meyve bahçesinin (x 43-52) BATISINDAN haritanın kuzey kenarına (z 0) çıkar. Kuzey ucuna varan
 * çocuk Dağ Köyü'ne girer (`koyYoluSonu`); köyden çıkan buraya döner.
 * 🌿 24 Kasım 2026 (kullanıcı: *"bildiğin denizden geçiyor gibi; toprak harita sonuna kadar gitsin"*): yol artık denizin
 * üstünde ince bir dil değil, KARADA gider (`KOY_CAYIRI`: iki yanı çimenli, kıyısı kumsal çayır şeridi). Köy kapısı (kemer)
 * yolun ortasında durur; çocuk yürümeyi sürdürür ve haritanın kuzey kenarını geçince (ekranın üst kenarından çıkınca:
 * kamera o tarafta kenarda durur) köye geçer.
 * ⚠️ Yalnız Doğu Adası tarafında (x ≥ `DOGU.x0`): ana adanın ağaç dizilimi, süsü ve serbest bölgesi değişmez.
 */
export const KOY_YOLU = { x0: 40, x1: 41, z0: 0, z1: 12 };
/**
 * 🌿 KÖY ÇAYIRI: köy yolunun iki yanındaki kara şeridi (z 0-11). Her sıranın batı ve doğu ucu (dahil); kıyı kumsalı
 * suya uzaklıktan kendiliğinden çıkar. Batı ucu hep x ≥ 38: ana adayla arasında su kalır (ana adanın suya uzaklığı, yani
 * kumsalı ve rastgele dizisi değişmez). z 11'de batı ucu 40: köprünün kuzeyi su (köprü kıyıya yapışmasın).
 */
export const KOY_CAYIRI: ReadonlyArray<readonly [number, number]> = [
  [38, 46], [38, 46], [38, 45], [38, 45], [38, 44], [38, 45], [38, 44], [38, 44], [38, 44], [38, 44], [38, 44], [40, 44],
];
export const koyCayiriMi = (x: number, z: number) => z >= 0 && z < KOY_CAYIRI.length && x >= KOY_CAYIRI[z][0] && x <= KOY_CAYIRI[z][1];
/** Köy kapısının (kemer) sırası: yolun ortasında; çocuk kemerden geçip yürümeyi sürdürür. */
export const KOY_KAPISI_Z = KOY_YOLU.z0 + 6.5;
/**
 * 📷 Çiftliğin kuzeyinde, köy yolunun yanında (Doğu Adası, x 36-48, z < 14) kamera durur: haritanın kuzey kenarı ekranın
 * üstten bu oranında (≈ %30) kalır (kullanıcı/denetçi, 24 Kasım 2026: ilk denemede kenar ekranın en üstündeydi, çocuk üst
 * düğmelerin arkasında kayboluyordu). Kenarın ötesi süsle çizili (sahne: `kenarOtesi`): yol ve çayır sürer.
 */
export const KUZEY_KENAR_ORAN = 0.3;
/**
 * Güney kenarında ekranın alt kenarı haritayı bu kadar (blok) geçince kamera durur. Ekranın altını düğmeler (joystick,
 * sepet, eylem) örter: pay küçük olunca güney yolunun kapısı düğmelerin arkasında kalıyordu (kapı klibi, 24 Kasım 2026).
 */
export const GUNEY_KAM_PAY = 3;
/**
 * Köy yolunun ucunda haritanın dışına (çizili devam yoluna) yürünebilen pay: yalnız yolun iki karesi. Tetiğin 1 blok ötesine
 * dek: gövde (0,27) tetiği en az 0,7 geçebilsin (düşük kare hızında ve atla görünmez duvara takılmasın).
 * Tetik (`KOY_TETIK_Z`): çocuk kenarı iki blok geçince (hâlâ üst düğmelerin ALTINDA görünür) kısa bir otomatik adım
 * (`KOY_GECIS_ADIM`, ≈0,3 sn) atar, ekran kararır, köye geçilir; köyde ekran açılır (sahne: `gecisBaslat`).
 */
export const KOY_YOLU_TASMA = 3;
export const KOY_TETIK_Z = KOY_YOLU.z0 - 2;
export const KOY_GECIS_ADIM = 0.9;
/**
 * Köyden dönen çocuğun yeri: yolun kuzey ucu, kenarın iki blok içi (tetikten 4 blok uzak: döngü olmaz), yüzü güneye.
 * Oraya kenarın ötesindeki çizili yoldan (`KOY_DONUS_BAS`, üst düğmelerin altında görünür) otomatik adımla yürür.
 */
export const KOY_DONUS = { x: (KOY_YOLU.x0 + KOY_YOLU.x1 + 1) / 2, z: KOY_YOLU.z0 + 2 };
export const KOY_DONUS_BAS = KOY_YOLU.z0 - 2.2;
/** Harita dışında (kuzey kenarın ötesi) yürünür mü: yalnız köy yolunun iki karesinin devamı, `KOY_YOLU_TASMA` kadar. */
export const koyYoluTasmasi = (x: number, z: number) => z < KOY_YOLU.z0 && z > KOY_YOLU.z0 - KOY_YOLU_TASMA && x >= KOY_YOLU.x0 && x < KOY_YOLU.x1 + 1;
/** Köy yolunun ucundaki iki sıra (çayırın eni boyunca): köye giriş tetiğine yakın; günün saklanan şeyleri oraya düşmez. */
export const koyTetiginde = (x: number, z: number) => x >= KOY_CAYIRI[0][0] && x <= KOY_CAYIRI[0][1] && z <= KOY_YOLU.z0 + 1;
const koyYoluMu = (x: number, z: number) => x >= KOY_YOLU.x0 && x <= KOY_YOLU.x1 && z >= KOY_YOLU.z0 && z <= KOY_YOLU.z1;
/**
 * 🥾 KÖY PATİKASI (kullanıcı, 23 Kasım 2026: *"köyle evin arasında bir yol daha olsun, köye gittiğimizi hissettirsin;
 * patika olabilir"*). Evin önündeki ana yoldan (z 13) dükkânın yanından güneye iner, eski tarlanın (x 14-25) DOĞUSUNDAN
 * dolaşıp güney yolunun başına (z 22) bağlanır: eski kayıtların tarlası ezilmez. YALNIZ GÖRÜNTÜ: harita bloğu, ağaç
 * dizilimi, serbest bölge ve yabani dağılımı değişmez (eski kayıtlar kaymasın); sürülü kare ve bina üstüne boyanmaz.
 * 24 Kasım 2026'dan beri güney yolu köye gitmez: patikanın başında boş "ileride" tabelası (`GUNEY_TABELASI`, 🚧), köy
 * tabelası, fenerler ve köy kapısı yeni köy yolunda (sahne: `koyYoluSusleri`).
 */
export const KOY_PATIKASI: ReadonlyArray<{ x: number; z: number }> = [
  ...Array.from({ length: 9 }, (_, i) => ({ x: 26, z: 14 + i })),
  ...Array.from({ length: 5 }, (_, i) => ({ x: 25 - i, z: 22 })),
];
/** Patikanın başındaki "ileride" tabelası (ana yolun güney kıyısı, patikanın doğusu): güney yolu şimdilik kapalı 🚧. */
export const GUNEY_TABELASI = { x: 27.25, z: 14.2 };
/** Köy yolunun başındaki köy tabelası: Doğu Adası ana yolunun kuzey kıyısı, köy yolunun doğusu (yüzü kameraya). */
export const KOY_TABELASI = { x: KOY_YOLU.x1 + 1.3, z: KOY_YOLU.z1 + 0.25 };

/**
 * 🌾 GÜNEY ÇAYIRI (serbest tarla, Kasım 2026): eski adanın güney kıyısına (z `ESKI_SON_Z`) yapışan, kenarı
 * girintili çıkıntılı düz çimen. Köy yolu ortasından düz iner; yolun sonu (köye çıkış) haritanın alt kenarında
 * kalır (`koyYoluSonu`, `D`'den türer). Biçim: süper-elips + gürültü (ana adanın kalıbı), kumsal ve su aynı.
 * ⚠️ Çayırın ağaçları ve süsü KENDİ rastgelesiyle dizilir: eski adanın rastgele dizisi kaymasın.
 */
export const ESKI_SON_Z = 30;
/** Büyümeden önceki derinlik (yalnız eski kumsalı aynen yeniden kurmak için; başka yerde kullanma). */
const ESKI_D = 34;
export const CAYIR = { x0: 1, x1: 37, z0: ESKI_SON_Z + 1, z1: 61, cx: 19.5, cz: 45.9, rx: 17.4, rz: 16 };
/** Çayırdaki iki küçük gölcük (göletle aynı kalıp: iki dairenin birleşimi; kova dolar, `suTuru` → "gol"). */
export const GOLCUKLER: Array<{ cx: number; cz: number; r: number; cx2: number; cz2: number; r2: number }> = [
  { cx: 10.2, cz: 42, r: 1.7, cx2: 11.6, cz2: 43.4, r2: 1.2 },
  { cx: 28.6, cz: 51, r: 1.7, cx2: 27.2, cz2: 52.4, r2: 1.2 },
];
/** Göletin ya da bir gölcüğün çevresinde mi (`pay`: dairelerin yarıçapına eklenen blok; 0 = suyun kendisi). */
function golYakinMi(x: number, z: number, pay: number): boolean {
  const g = NOKTALAR.gol;
  if (Math.hypot(x + 0.5 - g.cx, z + 0.5 - g.cz) < g.r + pay || Math.hypot(x + 0.5 - g.cx2, z + 0.5 - g.cz2) < g.r2 + pay) return true;
  for (const c of GOLCUKLER) if (Math.hypot(x + 0.5 - c.cx, z + 0.5 - c.cz) < c.r + pay || Math.hypot(x + 0.5 - c.cx2, z + 0.5 - c.cz2) < c.r2 + pay) return true;
  return false;
}
export const NOKTALAR = {
  /** Evin kapısı (uyku). Önündeki kareden yaklaşılır. */
  kapi: { x: 8, z: 11 },
  sandik: { x: 10, z: 12 },
  pano: { x: 13, z: 12 },
  /** Dükkân tezgâhı (x 28..30, z 10). */
  dukkan: { x0: 28, x1: 30, z: 10 },
  dukkanci: { x: 29.5, z: 9.4 },
  /** 🧑‍🌾 Çiftçi (binaları kurar, taşır): evin doğusunda, panonun ötesinde (pano önünü örtmesin); güneyinden yaklaşılır. */
  ciftci: { x: 16.5, z: 10.4 },
  agilKapisi: { x: 11, z: 19 },
  agil: { x0: 4, z0: 15, x1: 11, z1: 23 } as Dikdortgen,     // çit dahil
  kumes: { x0: 5, z0: 16, x1: 6, z1: 17 } as Dikdortgen,
  ahir: { x0: 8, z0: 16, x1: 10, z1: 17 } as Dikdortgen,
  /** Gölet: iki dairenin birleşimi (tek daire 5×5 "havuz" gibi duruyordu). */
  gol: { cx: 31, cz: 17, r: 2.4, cx2: 32.6, cz2: 19.2, r2: 1.7 },
  baslangic: { x: 8.5, z: 13.2 },
  /**
   * 🍎 KOCA ELMA AĞACI (kullanıcı: *"ağaç dev gibi, bayağı büyük olsun; sallanınca elmalar
   * altına düşsün"*). Eskiden üç küçük ağaçtı (x 15/19/23): taçları birbirine değip yukarıdan
   * TEK yeşil kütle gibi görünüyordu, elmalar kütlenin kenarına yapışıktı. Artık tek dev ağaç:
   * gövde 2×2 (x, z köşesi), taç AYRI 3B nesne (sallanır — bkz. `ELMA_TACI`).
   */
  elmaAgaclari: [{ x: 19, z: 7 }],
  /** Açık hava mutfağı (ocak), evin önünde. */
  ocak: { x: 6, z: 12 },
  /** Deniz feneri (2×2) — Doğu Adası'nın doğu kıyısı. */
  fener: { x: 53, z: 14 },
  /** Köprü satırları (z) — su kareleri `Harita.kopruKareleri`nde. */
  kopruZ: [12, 13],
  /** İskele: Doğu Adası'ndan denize uzanan tahta yol. */
  iskele: { x0: 55, x1: 58, z0: 20, z1: 21 },
  /** Kristal Mağarası'nın ağzı: kuzey tepesinin güneye (kameraya) bakan yamacı, 2 blok geniş. */
  magara: { x0: 11, x1: 12, z: 5 },
};

/**
 * YAPI YERLERİ (2×2): ağılın güneyindeki çiftlik avlusu. Boşken üstünde 🔨 tabela
 * durur; yapı kurulunca yürümeyi keser (`yurunurMu`). Ağaç/süs konmaz, önleri açık.
 */
export const YAPI_YERLERI: Array<{ x: number; z: number }> = [
  { x: 3, z: 24 }, { x: 10, z: 24 }, { x: 13, z: 25 },
];
export const yapiYeriMi = (x: number, z: number) => YAPI_YERLERI.findIndex((y) => x >= y.x && x <= y.x + 1 && z >= y.z && z <= y.z + 1);

export interface Harita {
  bloklar: Uint8Array;
  /** Kare başına üst yüzey yüksekliği (yürünen kara 2, su 1, yamaç 3-4). */
  yuzey: Int8Array;
  /** Çocuğun yürüyebildiği kareler (statik — evler `yurunurMu` ile eklenir). */
  yurunur: Uint8Array;
  golKareleri: Array<{ x: number; z: number }>;
  agaclar: Array<{ x: number; z: number; elma: boolean; kucuk?: boolean }>;
  /** 🌳 Her ağacın dünyaya koyduğu bloklar (`agaclar` ile aynı indis; ilki dip kütüğü). Elma ağacında yok. */
  agacBloklari: Array<Array<[number, number, number, number]> | undefined>;
  /** Köprünün geçtiği SU kareleri (onarılınca yürünür). */
  kopruKareleri: Array<{ x: number; z: number }>;
}

export const ix = (x: number, y: number, z: number) => x + z * W + y * W * D;
export const kix = (x: number, z: number) => x + z * W;
export const haritadaMi = (x: number, z: number) => x >= 0 && x < W && z >= 0 && z < D;

export function blokAl(h: Harita, x: number, y: number, z: number): number {
  if (x < 0 || x >= W || z < 0 || z >= D || y < 0 || y >= H) return BL.HAVA;
  return h.bloklar[ix(x, y, z)];
}

/** Ağaç dikilirken açılır: `koy` yazdığı her bloğu buraya da not eder (ağaç sonradan kesilebilsin). */
let agacKayit: Array<[number, number, number, number]> | null = null;
function koy(h: Harita, x: number, y: number, z: number, b: number) {
  if (x < 0 || x >= W || z < 0 || z >= D || y < 0 || y >= H) return;
  h.bloklar[ix(x, y, z)] = b;
  if (agacKayit) agacKayit.push([x, y, z, b]);
}
/**
 * 🌳 Kesilen çiftlik ağaçlarını dünyaya uygular: kesik ağacın blokları havaya döner, dibinde bir blokluk
 * KÜTÜK kalır (çarpışma değişmez: kare zaten yürünmezdi). Kesik olmayan ağacın blokları geri yazılır
 * (yeniden büyüme). Dikim sırasıyla işlenir; hepsi ayaktayken dünya ilk hâliyle AYNIDIR.
 */
export function ciftlikAgacUygula(h: Harita, kesik: ReadonlySet<number>) {
  h.agacBloklari.forEach((bloklar, i) => {
    if (!bloklar) return;
    const kes = kesik.has(i);
    bloklar.forEach(([x, y, z, b], k) => { h.bloklar[ix(x, y, z)] = kes && k > 0 ? BL.HAVA : b; });
  });
  // Ağacın değdiği karelerin yürünürlüğü yeniden hesaplanır (taç yukarıda: yalnız gövdenin karesi kapalı; kesik
  // ağacın dibindeki kütük de yürünmez).
  const slot = new Set([...MEYVE_SLOTLARI, ...KOVAN_SLOTLARI].map((s) => kix(s.x, s.z)));
  for (const bloklar of h.agacBloklari) for (const [x, , z] of bloklar ?? []) {
    const i = kix(x, z);
    h.yurunur[i] = h.yuzey[i] === ZEMIN_Y && !slot.has(i) && !katiMi(blokAl(h, x, ZEMIN_Y, z)) && !katiMi(blokAl(h, x, ZEMIN_Y + 1, z)) ? 1 : 0;
  }
}

/** Tohumlu, tekrarlanabilir rastgele (mulberry32). */
export function tohumluRastgele(tohum: number): () => number {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Değer gürültüsü — ada kıyısını yumuşakça oynatmak için. */
function degerGurultusu(rng: () => number) {
  const n = 16, tab = Array.from({ length: n * n }, () => rng());
  const g = (i: number, j: number) => tab[((i % n) + n) % n + (((j % n) + n) % n) * n];
  return (x: number, z: number) => {
    const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
    const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
    const a = g(i, j) + (g(i + 1, j) - g(i, j)) * sx;
    const b = g(i, j + 1) + (g(i + 1, j + 1) - g(i, j + 1)) * sx;
    return a + (b - a) * sz;
  };
}

/** Doğu Adası'nın yapılı kısımları (bahçe, kovanlar, yollar, iskele, fener). */
function doguYapisiMi(x: number, z: number): boolean {
  if (x >= 41 && x <= 54 && z >= 5 && z <= 12) return true;                 // meyve bahçesi
  if (x >= 41 && x <= 47 && z >= 20 && z <= 28) return true;                // kovan çayırı + Vızvız
  const F = NOKTALAR.fener;
  if (x >= F.x - 1 && x <= F.x + 2 && z >= F.z - 1 && z <= F.z + 2) return true;
  return false;
}

/** Çocuğun iş yaptığı yerler: tarla, ev önü, dükkân, ağıl, göl, Pıtırcık evleri. */
function onemliMi(x: number, z: number): boolean {
  if (doguYapisiMi(x, z)) return true;
  const T = TARLA_ALANLARI[3];
  if (x >= T.x0 - 1 && x <= T.x1 + 1 && z >= T.z0 - 1 && z <= T.z1 + 1) return true;
  if (x >= 3 && x <= 12 && z >= 9 && z <= 14) return true;
  if (x >= 25 && x <= 33 && z >= 8 && z <= 14) return true;
  if (x >= 3 && x <= 13 && z >= 14 && z <= 24) return true;
  if (golYakinMi(x, z, 1.5)) return true;                           // gölet ve çayırın gölcükleri
  for (const e of Object.values(EV_YERLERI)) if (x >= e.x - 1 && x <= e.x + 2 && z >= e.z - 1 && z <= e.z + 4) return true;
  // ⚠️ ELMA AĞACININ ÖN YÜZÜ: elmalar tacın kameraya bakan yüzünde asılı
  // (bkz. _ciftlikUrun). Önüne dikilen ağaç (eskiden (18,11) ve iki fidan)
  // elmaları gizliyordu — çocuk ağacın meyve verdiğini göremiyordu.
  // Koca ağacın tacının altı ve önü (elmalar oraya düşer; ağaç dikilmez, yapı konmaz).
  for (const a of NOKTALAR.elmaAgaclari) if (x >= a.x - 4 && x <= a.x + 5 && z >= a.z - 3 && z <= a.z + 6) return true;
  for (const y of YAPI_YERLERI) if (x >= y.x - 1 && x <= y.x + 2 && z >= y.z - 1 && z <= y.z + 3) return true;
  return yolMu(x, z);
}

/**
 * ⚠️ AĞAÇ TEPESİ KUZEYİNİ ÖRTER: kamera güneyden ~55° aşağı bakıyor; 5-9 blok
 * yükseklikteki yaprak kümesi ekranda kendisinden 4-6 blok KUZEYDEKİ zemini
 * kapatıyor. İlk sürümde tarlanın güneyindeki ağaç tarlanın alt yarısını
 * gizliyordu (ekran görüntüsüyle görüldü). Önemli bir yerin güneyine ağaç konmaz.
 */
function onemliyiOrter(x: number, z: number, pencere = 7, yan = 2): boolean {
  for (let dz = 0; dz <= pencere; dz++) for (let dx = -yan; dx <= yan; dx++) if (onemliMi(x + dx, z - dz)) return true;
  return false;
}

/**
 * Küçük ağaç (fidan): tek kütük + alçak taç, ~3 blok — örttüğü alan 2-3 kare. ⚠️ Burada kurulan taç kafa hizasındadır
 * (ZEMIN_Y + 1); dikim bittikten sonra `fidanTaciniKaldir` onu bir blok yukarı alır. Dikim burada ESKİ biçimle kalır:
 * rastgele dizi (`rng() < 0.9` yalnız boş karede çekilir) ve çayırın "hepsi ulaşılır" denemesi aynı sonucu versin.
 */
function kucukAgacDik(h: Harita, x: number, z: number, taban: number, rng: () => number) {
  koy(h, x, taban, z, BL.KUTUK);
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    if (blokAl(h, x + dx, taban + 1, z + dz) === BL.HAVA) koy(h, x + dx, taban + 1, z + dz, BL.YAPRAK);
    if ((dx === 0 || dz === 0) && blokAl(h, x + dx, taban + 2, z + dz) === BL.HAVA && rng() < 0.9) koy(h, x + dx, taban + 2, z + dz, BL.YAPRAK);
  }
  h.agaclar.push({ x, z, elma: false, kucuk: true });
}

/**
 * 🌳 FİDANIN TACI BİR BLOK YUKARIDA (kullanıcı, 23 Kasım 2026: *"ağacın dibine yanaşamıyor; ağacı kesebiliyor ama uzaktan
 * kesiyor gibi"*). Kafa hizasındaki yapraklar (ZEMIN_Y + 1) çevresindeki sekiz kareyi yürünmez yapıyordu. Artık gövde iki
 * blok, taç onun üstünde (ZEMIN_Y + 2 ve + 3): yalnız gövdenin karesi yürümeyi keser, çocuk yaprakların altına girer.
 * Dikimden SONRA uygulanır (rastgele dizi ve ağaç listesi değişmez); ağacın kayıtlı blok listesi de yenilenir
 * (`ciftlikAgacUygula` kesip büyütürken bunu kullanır). Dolu kareye (komşu ağacın tacı) yazılmaz, listeye girmez.
 */
function fidanTaciniKaldir(h: Harita) {
  const yeni: Array<Array<[number, number, number, number]> | undefined> = [];
  h.agaclar.forEach((a, i) => {
    const b = h.agacBloklari[i];
    if (!a.kucuk || !b?.length) return;
    for (const [x, y, z] of b) h.bloklar[ix(x, y, z)] = BL.HAVA;
    const [tx, ty, tz] = b[0];
    yeni[i] = [[tx, ty, tz, BL.KUTUK], [tx, ty + 1, tz, BL.KUTUK], ...b.slice(1).map(([x, y, z, k]) => [x, y + 1, z, k] as [number, number, number, number])];
  });
  yeni.forEach((liste, i) => {
    if (!liste) return;
    const yazilan: Array<[number, number, number, number]> = [];
    for (const [x, y, z, k] of liste) {
      if (y >= H || blokAl(h, x, y, z) !== BL.HAVA) continue;
      h.bloklar[ix(x, y, z)] = k;
      yazilan.push([x, y, z, k]);
    }
    h.agacBloklari[i] = yazilan;
  });
}

/** Süs ve ağaç konmayacak yerler (yapılar, yollar, tarla, ağıl, göl, evler). */
function ayrilmisMi(x: number, z: number): boolean {
  for (const y of YAPI_YERLERI) if (x >= y.x - 1 && x <= y.x + 2 && z >= y.z - 1 && z <= y.z + 3) return true;
  const T = TARLA_ALANLARI[3];
  if (x >= T.x0 - 1 && x <= T.x1 + 1 && z >= T.z0 - 1 && z <= T.z1 + 1) return true;
  if (x >= 3 && x <= 12 && z >= 5 && z <= 14) return true;         // ev + önü
  if (x >= 25 && x <= 33 && z >= 6 && z <= 14) return true;        // dükkân + önü
  if (x >= 3 && x <= 13 && z >= 14 && z <= 24) return true;        // ağıl
  if (golYakinMi(x, z, 2.2)) return true;                           // gölet ve çayırın gölcükleri
  for (const e of Object.values(EV_YERLERI)) {
    if (x >= e.x - 1 && x <= e.x + 2 && z >= e.z - 1 && z <= e.z + 2) return true;
  }
  for (const a of NOKTALAR.elmaAgaclari) if (x >= a.x - 5 && x <= a.x + 6 && z >= a.z - 4 && z <= a.z + 5) return true;
  // ⚠️ KRİSTAL MAĞARASI'NIN AĞZI: önüne dikilen fidanın tacı (kafa hizasında yaprak) girişi
  // kesiyordu — koca elma ağacı gelince rastgele dizilim kaydı ve (13,6)'ya fidan düştü.
  const mg = NOKTALAR.magara;
  if (x >= mg.x0 - 2 && x <= mg.x1 + 2 && z >= mg.z && z <= mg.z + 3) return true;
  // Doğu Adası'na büyük ağaç konmaz (bahçe adası; görüşü örtmesin).
  if (x >= DOGU.x0) return true;
  // ⚠️ YOLUN VE KÖPRÜ AĞZININ ÜSTÜ AÇIK KALIR: yolun dibine dikilen küçük ağacın
  // tacı (kafa hizasında yaprak) yolu kesiyordu — köprünün batı ucundaki tek
  // fidan bütün Doğu Adası'nı ulaşılmaz yapmıştı (bekçi ölçerek yakaladı).
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (yolMu(x + dx, z + dz)) return true;
  if (x >= 32 && x <= DOGU.x0 + 1 && z >= NOKTALAR.kopruZ[0] - 2 && z <= NOKTALAR.kopruZ[NOKTALAR.kopruZ.length - 1] + 2) return true;
  return false;
}

/** Yol kareleri (çakıl). Ev kapısı → ana yol → dükkân / ağıl kapısı → köprü → Doğu Adası. */
function yolMu(x: number, z: number): boolean {
  if (x >= GUNEY_YOLU.x0 && x <= GUNEY_YOLU.x1 && z >= GUNEY_YOLU.z0) return true;      // güney yolu (kapalı kapıya iner)
  if (koyYoluMu(x, z)) return true;                                         // köy yolu (köprünün ötesinden kuzeye)
  if (z === 13 && x >= 8 && x <= 36) return true;
  if (z === 13 && x >= 40 && x <= 52) return true;                          // Doğu Adası ana yolu
  if (x === 48 && z >= 13 && z <= 21) return true;                          // iskeleye inen yol
  if (z === 20 && x >= 48 && x <= 54) return true;
  if (z === 21 && x >= 48 && x <= 54) return true;
  if (x === 8 && z >= 12 && z <= 13) return true;
  if (x === 29 && z >= 11 && z <= 13) return true;
  if (x === 12 && z >= 13 && z <= 19) return true;
  if (z === 19 && x === 12) return true;
  return false;
}

/**
 * 🌳 ELMA AĞACI — NORMALDE NORMAL BOY, HASATTA DEV (kullanıcı, Kasım 2026: *"ağaçlar o kadar büyük
 * gözükmesin; sadece ağacı toplarken öyle büyüsün, mini oyun bitince eski hâline dönsün — böylece
 * yapraktan dolayı karakteri görememezlik de olmaz"*). Dünyada yalnız 2 blokluk KÜTÜK durur
 * (çarpışma: yürümeyi ZEMIN_Y ve ZEMIN_Y+1 keser); üstündeki gövde ve taç sahnede hareketli bir
 * nesnedir — hasatta gövde `ELMA_GOVDE`ye yükselir, taç `ELMA_DEV_OLCEK` katına büyür.
 */
export const ELMA_KUTUK = 2;
/**
 * Dev (hasat) gövde boyu. v4 (8 Kasım 2026, kullanıcı: *"hâlâ yeterince büyük değil, bayağı büyük yap —
 * geniş alanda toplayalım, yapraklar çocuğu kapatmasın"*): 6 → 11. Taç YUKARIDA durur (altı ~9.4,
 * tepesi ~20.8 blok): kamera 55° eğik baktığı için ağacın önündeki şeritte duran çocuğu örtmez
 * (bekçi ışınla hesaplar).
 */
export const ELMA_GOVDE = 11;
/** Normal taç: dünya bloğu boyunda (komşu ağaçlarla aynı doku ölçeği), kütüğün üstünde. */
export const ELMA_TACI_NORMAL = { rx: 2.05, ry: 1.45, rz: 2.05, ustY: 1.05 };
/** Hasatta taç bu kat büyür. v4: 2.3 → 3.9 (dev taç ≈ 8 blok yarıçap — 16 blok genişlik). */
export const ELMA_DEV_OLCEK = 3.9;
/** Dev tacın ölçüleri (elmaların düştüğü halka ve yer ayırma bunlara göre). */
export const ELMA_TACI = {
  rx: ELMA_TACI_NORMAL.rx * ELMA_DEV_OLCEK, ry: ELMA_TACI_NORMAL.ry * ELMA_DEV_OLCEK, rz: ELMA_TACI_NORMAL.rz * ELMA_DEV_OLCEK,
  merkezY: ELMA_GOVDE + ELMA_TACI_NORMAL.ustY * ELMA_DEV_OLCEK,
};
/** Ağacın merkezi (gövdenin ortası). */
export const elmaMerkez = (a: { x: number; z: number }) => ({ x: a.x + 1, z: a.z + 1 });
/**
 * (x, y, z) dünya noktası elma ağacının tacının içinde mi (görünürlük ışını için). NORMAL boydaki
 * taç: ağaç günün neredeyse hepsinde böyle durur, dev hâli yalnız hasadın birkaç saniyesi.
 */
export function elmaTaciIcindeMi(x: number, y: number, z: number): boolean {
  for (const a of NOKTALAR.elmaAgaclari) {
    const m = elmaMerkez(a), T = ELMA_TACI_NORMAL;
    const dx = (x - m.x) / T.rx, dy = (y - (ZEMIN_Y + ELMA_KUTUK + T.ustY)) / T.ry, dz = (z - m.z) / T.rz;
    if (dx * dx + dy * dy + dz * dz <= 1) return true;
  }
  return false;
}
/** Elma ağacı: dünyada yalnız KÜTÜK (çarpışma); gövdenin üstü ve taç sahnede ayrı nesne. */
function elmaAgaciDik(h: Harita, x: number, z: number) {
  for (let y = ZEMIN_Y; y < ZEMIN_Y + ELMA_KUTUK; y++) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) koy(h, x + dx, y, z + dz, BL.KUTUK);
  h.agaclar.push({ x, z, elma: true });
}

function agacDik(h: Harita, x: number, z: number, taban: number, elma: boolean, rng: () => number) {
  const boy = 3 + (rng() < 0.35 ? 1 : 0);
  for (let y = taban; y < taban + boy; y++) koy(h, x, y, z, BL.KUTUK);
  const ust = taban + boy;
  const yaprak = (yy: number, r: number, kose: boolean) => {
    for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      if (!kose && Math.abs(dx) === r && Math.abs(dz) === r) continue;
      if (dx === 0 && dz === 0 && yy < ust) continue;
      if (blokAl(h, x + dx, yy, z + dz) !== BL.HAVA) continue;
      const b = elma && rng() < 0.22 ? BL.ELMA_YAPRAK : BL.YAPRAK;
      koy(h, x + dx, yy, z + dz, b);
    }
  };
  yaprak(ust - 1, 2, false);
  yaprak(ust, 2, false);
  yaprak(ust + 1, 1, true);
  yaprak(ust + 2, 0, true);
  h.agaclar.push({ x, z, elma });
}

function kutu(h: Harita, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, b: number) {
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) koy(h, x, y, z, b);
}

/** Küçük kulübe (x0, z0 sol üst): duvar + kapı + çatı. Kümes, ahır (`binaBloklari`) ve Pıtırcık evleri bunu kullanır. */
export function kulubeBloklari(
  x0: number, z0: number, gen: number, der: number, duvar: number, cati: number,
): Array<[number, number, number, number]> {
  const out: Array<[number, number, number, number]> = [];
  const x1 = x0 + gen - 1, z1 = z0 + der - 1;
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    out.push([x, ZEMIN_Y, z, duvar]);
    out.push([x, ZEMIN_Y + 1, z, duvar]);
    out.push([x, ZEMIN_Y + 2, z, cati]);
  }
  // Kapı: güney yüzün ortasında, tek blok (içi yine dolu — yalnız doku).
  const kx = x0 + Math.floor((gen - 1) / 2);
  const i = out.findIndex(([x, y, z]) => x === kx && y === ZEMIN_Y && z === z1);
  if (i >= 0) out[i] = [kx, ZEMIN_Y, z1, BL.KAPI];
  if (gen * der >= 4) out.push([x0 + Math.floor(gen / 2), ZEMIN_Y + 3, z0 + Math.floor(der / 2), cati]);
  return out;
}

const EV_DUVARI: Record<PitirId, number> = {
  damla: BL.EV_MAVI, filiz: BL.EV_YESIL, pofu: BL.EV_PEMBE, piril: BL.EV_SARI,
  kipir: BL.EV_TURUNCU, vizviz: BL.EV_SARI, kartopu: BL.EV_BEYAZ, aycik: BL.EV_MOR,
};
const EV_CATISI: Partial<Record<PitirId, number>> = { kartopu: BL.EV_LACIVERT, vizviz: BL.CATI_GRI, aycik: BL.EV_LACIVERT };

/** Dost olan Pıtırcık'ın evi (2×2 kulübe). */
export function evBloklari(id: PitirId): Array<[number, number, number, number]> {
  const e = EV_YERLERI[id];
  return kulubeBloklari(e.x, e.z, 2, 2, EV_DUVARI[id], EV_CATISI[id] ?? BL.CATI);
}

/**
 * 🌾 Güney çayırının süsü (`haritaKur` 8b). Eski kıyının kumsalı çayıra döndüğü yerde çimen olur (yükseklik ve
 * yürünürlük aynı; ağaç ve süs dizildikten SONRA, eski dizilim kaymasın). Çayırın kenarında birkaç küçük ağaç öbeği
 * (ortası açık; köy yolunun ve gölcüklerin güneyine konmaz: `ayrilmisMi`, `onemliyiOrter`). Çimene çiçek/ot/çalı
 * konmaz (serbest tarla: yabani şeyler kurallardan gelir); kumsala eski kalıpla seyrek kaya.
 */
function cayirDonat(h: Harita, uzakYeni: Int16Array, uzakEski: Int16Array, rng: () => number) {
  const kumsalMi = (u: number, z: number) => u <= 1 || (z > 22 && u <= 2);
  // Eski kumsal → çimen (yalnız düz kara, üst blok kum).
  for (let z = 0; z <= ESKI_SON_Z; z++) for (let x = 0; x < W; x++) {
    const i = kix(x, z);
    if (h.yuzey[i] !== ZEMIN_Y || blokAl(h, x, 1, z) !== BL.KUM) continue;
    if (kumsalMi(uzakEski[i], z) && !kumsalMi(uzakYeni[i], z)) koy(h, x, 1, z, BL.CIMEN);
  }
  // Küçük ağaç öbekleri: çayırın kenarında, öbekler birbirinden uzak. Kumsala bir kare pay: alçak yaprak (3×3)
  // kumsal şeridini kesmesin (ilk denemede öbek kıyıdaki kumsalın bir parçasını kapatıp ulaşılmaz yaptı).
  const uygun = (x: number, z: number, uMin: number, uMax: number) => {
    if (z < CAYIR.z0 + 2 || z > D - 2 || x < 1 || x >= DOGU.x0) return false;
    const i = kix(x, z), u = uzakYeni[i];
    if (h.yuzey[i] !== ZEMIN_Y || blokAl(h, x, 1, z) !== BL.CIMEN || blokAl(h, x, ZEMIN_Y, z) !== BL.HAVA) return false;
    return u >= uMin && u <= uMax && !ayrilmisMi(x, z) && !onemliyiOrter(x, z, 3, 1);
  };
  // ⚠️ Kumsala kaya ve ağaç kıyıda bir cep kapatabilir (bir denemede kapattı): her birinden sonra çayırın bütün
  // yürünür karelerine köy yolundan hâlâ yürünüyor mu bakılır; kapatan geri alınır.
  const gecer = (x: number, z: number) => haritadaMi(x, z) && h.yuzey[kix(x, z)] === ZEMIN_Y
    && !katiMi(blokAl(h, x, ZEMIN_Y, z)) && !katiMi(blokAl(h, x, ZEMIN_Y + 1, z));
  const hepsiUlasir = () => {
    const gor = new Uint8Array(W * D), q = [kix(GUNEY_YOLU.x0, CAYIR.z0)];
    gor[q[0]] = 1;
    let n = 1;
    for (let k = 0; k < q.length; k++) {
      const x = q[k] % W, z = (q[k] / W) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz, j = kix(nx, nz);
        if (!gecer(nx, nz) || gor[j]) continue;
        gor[j] = 1; q.push(j);
        if (nz >= CAYIR.z0) n++;
      }
    }
    let toplam = 0;
    for (let z = CAYIR.z0; z < D; z++) for (let x = 0; x < W; x++) if (gecer(x, z)) toplam++;
    return n === toplam;
  };
  // Kumsala seyrek kaya (eski adanın kalıbı).
  for (let z = CAYIR.z0; z < D; z++) for (let x = 0; x < W; x++) {
    const y = h.yuzey[kix(x, z)];
    if (y !== ZEMIN_Y || ayrilmisMi(x, z) || blokAl(h, x, y, z) !== BL.HAVA || blokAl(h, x, y - 1, z) !== BL.KUM) continue;
    if (rng() < 0.02) { koy(h, x, y, z, BL.KAYA); if (!hepsiUlasir()) koy(h, x, y, z, BL.HAVA); }
  }
  const merkezler: Array<{ x: number; z: number }> = [];
  for (let z = CAYIR.z0; z < D; z++) for (let x = 0; x < W; x++) if (uygun(x, z, 4, 4)) merkezler.push({ x, z });
  for (let i = merkezler.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [merkezler[i], merkezler[j]] = [merkezler[j], merkezler[i]]; }
  const secilen: Array<{ x: number; z: number }> = [];
  for (const m of merkezler) {
    if (secilen.length >= CAYIR_OBEK || secilen.some((s) => Math.max(Math.abs(s.x - m.x), Math.abs(s.z - m.z)) < 9)) continue;
    secilen.push(m);
  }
  for (const m of secilen) {
    let n = 0;
    for (let dz = -2; dz <= 2 && n < 2; dz++) for (let dx = -2; dx <= 2 && n < 2; dx++) {
      const x = m.x + dx, z = m.z + dz;
      if (!uygun(x, z, 4, 6) || h.agaclar.some((a) => Math.abs(a.x - x) <= 1 && Math.abs(a.z - z) <= 1)) continue;
      if (n > 0 && rng() < 0.5) continue;
      const kayit: Array<[number, number, number, number]> = [];
      agacKayit = kayit; kucukAgacDik(h, x, z, ZEMIN_Y, rng); agacKayit = null;
      if (!hepsiUlasir()) {                       // geri al: yalnız bu ağacın koyduğu bloklar (hepsi havaya yazılmıştı)
        for (const [bx, by, bz] of kayit) h.bloklar[ix(bx, by, bz)] = BL.HAVA;
        h.agaclar.pop();
        continue;
      }
      h.agacBloklari[h.agaclar.length - 1] = kayit;
      n++;
    }
  }
}
/** Çayırdaki küçük ağaç öbeği sayısı (en çok). */
const CAYIR_OBEK = 6;

/** Eski ağılın iki saman bloğunun yeri: `haritaKur` rastgele dizi için yazar, sonra siler. */
const ESKI_SAMANLAR = [{ x: 5, z: 22 }, { x: 10, z: 22 }] as const;
export function haritaKur(tohum = 20261031): Harita {
  const rng = tohumluRastgele(tohum);
  const gur = degerGurultusu(rng);
  const h: Harita = {
    bloklar: new Uint8Array(W * H * D),
    yuzey: new Int8Array(W * D),
    yurunur: new Uint8Array(W * D),
    golKareleri: [],
    agaclar: [],
    agacBloklari: [],
    kopruKareleri: [],
  };

  // 1) Ada biçimi: süper-elips + gürültü.
  const kara = new Uint8Array(W * D);
  const cx = 19.5, cz = 16.8, rx = 17.6, rz = 14.6;
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const f = Math.pow(Math.abs((x + 0.5 - cx) / rx), 4) + Math.pow(Math.abs((z + 0.5 - cz) / rz), 4);
    const D2 = DOGU;
    const f2 = Math.pow(Math.abs((x + 0.5 - D2.cx) / D2.rx), 4) + Math.pow(Math.abs((z + 0.5 - D2.cz) / D2.rz), 4);
    const n = (gur(x * 0.21, z * 0.21) - 0.5) * 0.35;
    kara[kix(x, z)] = f <= 1 + n || f2 <= 1 + n * 0.6 ? 1 : 0;
  }
  // 🌾 Güney çayırı: eski kıyının (z ESKI_SON_Z) güneyine yapışan ikinci süper-elips, kenarı gürültüyle girintili.
  // `gur` rastgele ÇEKMEZ (tablo baştan kurulu): eski adanın dizisi kaymaz. Eski satırlara dokunulmaz.
  const C = CAYIR;
  for (let z = C.z0; z < D; z++) for (let x = 0; x < W; x++) {
    if (x < C.x0 || x > C.x1 || z > C.z1) continue;
    // Yarıçap gürültüyle ±%10 oynar (iki kat: geniş koylar + küçük girintiler).
    const f = Math.pow(Math.pow(Math.abs((x + 0.5 - C.cx) / C.rx), 5) + Math.pow(Math.abs((z + 0.5 - C.cz) / C.rz), 5), 1 / 5);
    const n = (gur(x * 0.3 + 3.7, z * 0.3 + 1.9) - 0.5) * 0.24 + (gur(x * 0.8 + 9.1, z * 0.8 + 4.3) - 0.5) * 0.1;
    // İlk sıralar yalnız eski kıyının altında kara: eski denizde kapalı su cebi kalmasın.
    if (z <= C.z0 + 1 && !kara[kix(x, ESKI_SON_Z)]) continue;
    if (f <= 1 + n) kara[kix(x, z)] = 1;
  }
  // Eski adanın kıyısı (kumsalı) eski haritadaki gibi kalsın diye: çayırsız kara (eski z ≥ 31 yalnız köy yolu dili).
  const eskiKara = kara.slice();
  for (let z = C.z0; z < D; z++) for (let x = 0; x < W; x++) eskiKara[kix(x, z)] = 0;
  // 🛤️ Köy yolu denizi bir dil gibi geçer: yolun iki yanında birer kare kıyı.
  for (let z = GUNEY_YOLU.z0; z < D; z++) for (let x = GUNEY_YOLU.x0 - 1; x <= GUNEY_YOLU.x1 + 1; x++) {
    kara[kix(x, z)] = 1;
    if (z < ESKI_D) eskiKara[kix(x, z)] = 1;
  }
  // 🛤️ Köy yolu (Doğu Adası'nın kuzeyi) karada gider: iki yanı çayır (`KOY_CAYIRI`). Eski satırlarda eski kıyı da
  // (`eskiKara`) aynı. Ana adayla arasında su kalır: ana adanın suya uzaklığı (kumsalı) değişmez.
  for (let z = 0; z < KOY_CAYIRI.length; z++) for (let x = KOY_CAYIRI[z][0]; x <= KOY_CAYIRI[z][1]; x++) {
    kara[kix(x, z)] = eskiKara[kix(x, z)] = 1;
  }
  for (let z = KOY_YOLU.z0; z <= KOY_YOLU.z1; z++) for (let x = KOY_YOLU.x0; x <= KOY_YOLU.x1; x++) {
    kara[kix(x, z)] = eskiKara[kix(x, z)] = 1;
  }
  // Köprü ayakları iki kıyıda da kara olsun (gürültü kıyıyı geri çekebilir).
  for (const z of NOKTALAR.kopruZ) {
    for (let x = 33; x <= 36; x++) kara[kix(x, z)] = eskiKara[kix(x, z)] = 1;
    for (let x = 40; x <= 43; x++) kara[kix(x, z)] = eskiKara[kix(x, z)] = 1;
    for (let x = 37; x <= 39; x++) kara[kix(x, z)] = eskiKara[kix(x, z)] = 0;
  }
  // Çayırın içinde kapalı su cebi kalmasın (gürültü delik açabilir): denizden ulaşılmayan su karaya döner.
  {
    const acik = new Uint8Array(W * D), q: number[] = [];
    for (let i = 0; i < W * D; i++) {
      const x = i % W, z = (i / W) | 0;
      if (!kara[i] && (x === 0 || z === 0 || x === W - 1 || z === D - 1)) { acik[i] = 1; q.push(i); }
    }
    for (let k = 0; k < q.length; k++) {
      const x = q[k] % W, z = (q[k] / W) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz, j = kix(nx, nz);
        if (!haritadaMi(nx, nz) || kara[j] || acik[j]) continue;
        acik[j] = 1; q.push(j);
      }
    }
    for (let z = C.z0; z < D; z++) for (let x = 0; x < W; x++) if (!kara[kix(x, z)] && !acik[kix(x, z)]) kara[kix(x, z)] = 1;
    // Tersi: çayırın kıyısında kopuk kalan tek tük kara (adacık) suya döner — oraya yürünemez.
    const bagli = new Uint8Array(W * D), k0 = kix(GUNEY_YOLU.x0, C.z0 + 2), q2 = [k0];
    bagli[k0] = 1;
    for (let k = 0; k < q2.length; k++) {
      const x = q2[k] % W, z = (q2[k] / W) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz, j = kix(nx, nz);
        if (!haritadaMi(nx, nz) || !kara[j] || bagli[j]) continue;
        bagli[j] = 1; q2.push(j);
      }
    }
    for (let z = C.z0; z < D; z++) for (let x = 0; x < W; x++) if (kara[kix(x, z)] && !bagli[kix(x, z)]) kara[kix(x, z)] = 0;
  }
  // Suya uzaklık (4-komşu BFS) — kumsal şeridi bundan. Eski satırlar eski kıyıya göre (kumsalları aynı kalsın).
  const suyaUzaklik = (m: Uint8Array) => {
    const u = new Int16Array(W * D).fill(999);
    const kuyruk: number[] = [];
    for (let i = 0; i < W * D; i++) if (!m[i]) { u[i] = 0; kuyruk.push(i); }
    for (let q = 0; q < kuyruk.length; q++) {
      const i = kuyruk[q], x = i % W, z = (i / W) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (!haritadaMi(nx, nz)) continue;
        const j = kix(nx, nz);
        if (u[j] > u[i] + 1) { u[j] = u[i] + 1; kuyruk.push(j); }
      }
    }
    return u;
  };
  const uzakYeni = suyaUzaklik(kara), uzakEski = suyaUzaklik(eskiKara);
  const uzak = (i: number) => ((i / W) | 0) <= ESKI_SON_Z ? uzakEski[i] : uzakYeni[i];

  // 2) Sütunlar.
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const i = kix(x, z);
    const golde = golYakinMi(x, z, 0);
    if (!kara[i] || golde) {
      koy(h, x, 0, z, BL.KUM);
      koy(h, x, 1, z, BL.SU);
      h.yuzey[i] = 1;
      if (golde) h.golKareleri.push({ x, z });
      if (!golde && NOKTALAR.kopruZ.includes(z) && x >= 33 && x <= 43) h.kopruKareleri.push({ x, z });
      continue;
    }
    const u = uzak(i);
    const kumsal = u <= 1 || (z > 22 && u <= 2);
    // Kuzey yamacı: arka plan + derinlik (Pokopia'nın katmanlı tepeleri gibi).
    let yuk = ZEMIN_Y;
    // Köy yolu yamaca tırmanmaz (düz kalır; `gur` rastgele çekmez, dizi kaymaz).
    if (z <= 5 && u > 1 && !koyYoluMu(x, z) && !koyCayiriMi(x, z)) yuk = 3;
    if (z <= 3 && u > 2 && !koyYoluMu(x, z) && !koyCayiriMi(x, z) && gur(x * 0.4, 7.3) > 0.42) yuk = 4;
    for (let y = 0; y < yuk; y++) {
      const ust = y === yuk - 1;
      koy(h, x, y, z, ust ? (kumsal ? BL.KUM : BL.CIMEN) : (y === 0 ? BL.TAS : (kumsal ? BL.KUM : BL.TOPRAK)));
    }
    h.yuzey[i] = yuk;
  }

  // 3) Yollar.
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    if (yolMu(x, z) && h.yuzey[kix(x, z)] === ZEMIN_Y) koy(h, x, 1, z, BL.YOL);
  }

  // 4) Çiftlik evi: 6×5 taban, tahta duvar, köşe kütükleri, cam, kapı, üçgen çatı.
  const ex0 = 5, ex1 = 10, ez0 = 7, ez1 = 11;
  for (let x = ex0; x <= ex1; x++) for (let z = ez0; z <= ez1; z++) {
    const kenar = x === ex0 || x === ex1 || z === ez0 || z === ez1;
    if (!kenar) continue;
    const kose = (x === ex0 || x === ex1) && (z === ez0 || z === ez1);
    for (let y = ZEMIN_Y; y <= ZEMIN_Y + 2; y++) koy(h, x, y, z, kose ? BL.KUTUK : BL.TAHTA);
  }
  koy(h, 6, ZEMIN_Y + 1, ez1, BL.CAM);
  koy(h, 10, ZEMIN_Y + 1, 9, BL.CAM);
  koy(h, 5, ZEMIN_Y + 1, 9, BL.CAM);
  koy(h, NOKTALAR.kapi.x, ZEMIN_Y, ez1, BL.KAPI);
  koy(h, NOKTALAR.kapi.x, ZEMIN_Y + 1, ez1, BL.KAPI_UST);
  // Çatı: x boyunca uzanan beşik çatı, kenarlarda bir blok saçak.
  const catiSira: Array<[number, number, number]> = [[ZEMIN_Y + 3, ez0 - 1, ez1 + 1], [ZEMIN_Y + 4, ez0, ez1], [ZEMIN_Y + 5, ez0 + 1, ez1 - 1], [ZEMIN_Y + 6, ez0 + 2, ez1 - 2]];
  for (const [y, z0, z1] of catiSira) kutu(h, ex0 - 1, y, z0, ex1 + 1, y, z1, BL.CATI);
  kutu(h, 6, ZEMIN_Y + 5, 8, 6, ZEMIN_Y + 7, 8, BL.KAYA);              // baca
  koy(h, NOKTALAR.sandik.x, ZEMIN_Y, NOKTALAR.sandik.z, BL.SANDIK);
  koy(h, NOKTALAR.pano.x, ZEMIN_Y, NOKTALAR.pano.z, BL.KUTUK);
  koy(h, NOKTALAR.pano.x, ZEMIN_Y + 1, NOKTALAR.pano.z, BL.PANO);
  // Evin yanında saman ve çiçek saksısı süsü.
  koy(h, 4, ZEMIN_Y, 12, BL.SAMAN);

  // 5) Dükkân: dört direk, arka duvar, tezgâh, çizgili tente.
  const dx0 = 27, dx1 = 31, dz0 = 8, dz1 = 10;
  for (const [x, z] of [[dx0, dz0], [dx1, dz0], [dx0, dz1], [dx1, dz1]]) kutu(h, x, ZEMIN_Y, z, x, ZEMIN_Y + 2, z, BL.KUTUK);
  kutu(h, dx0 + 1, ZEMIN_Y, dz0, dx1 - 1, ZEMIN_Y + 1, dz0, BL.TAHTA);
  kutu(h, NOKTALAR.dukkan.x0, ZEMIN_Y, dz1, NOKTALAR.dukkan.x1, ZEMIN_Y, dz1, BL.TEZGAH);
  for (let x = dx0 - 1; x <= dx1 + 1; x++) for (let z = dz0 - 1; z <= dz1 + 1; z++) {
    koy(h, x, ZEMIN_Y + 3, z, (x & 1) ? BL.TENTE_B : BL.TENTE_K);
  }
  kutu(h, dx0, ZEMIN_Y, dz0 + 1, dx0, ZEMIN_Y, dz0 + 1, BL.SAMAN);
  kutu(h, dx1, ZEMIN_Y, dz0 + 1, dx1, ZEMIN_Y, dz0 + 1, BL.SANDIK);

  // 5b) Ocak (açık hava mutfağı) evin önünde.
  koy(h, NOKTALAR.ocak.x, ZEMIN_Y, NOKTALAR.ocak.z, BL.OCAK);

  // 5c) Doğu Adası: deniz feneri, iskele, meyve/kovan yerleri.
  const F = NOKTALAR.fener;
  for (let y = ZEMIN_Y; y <= ZEMIN_Y + 5; y++) kutu(h, F.x, y, F.z, F.x + 1, y, F.z + 1, (y - ZEMIN_Y) % 2 ? BL.FENER_K : BL.FENER_B);
  kutu(h, F.x, ZEMIN_Y + 6, F.z, F.x + 1, ZEMIN_Y + 6, F.z + 1, BL.FENER_LAMBA);
  kutu(h, F.x, ZEMIN_Y + 7, F.z, F.x + 1, ZEMIN_Y + 7, F.z + 1, BL.FENER_K);
  const I = NOKTALAR.iskele;
  for (let x = I.x0; x <= I.x1; x++) for (let z = I.z0; z <= I.z1; z++) {
    if (h.yuzey[kix(x, z)] !== 1) continue;
    koy(h, x, 1, z, BL.ISKELE);
    h.yuzey[kix(x, z)] = ZEMIN_Y;
  }
  for (const s of [...MEYVE_SLOTLARI, ...KOVAN_SLOTLARI]) koy(h, s.x, 1, s.z, BL.TARLA);

  // 6) Eski ağılın yeri. 🏗️ Kümes, ahır ve ağıl çiti artık haritada YOK: çocuk kurar, istediği yere taşır
  // (`_ciftlikBina.ts`, sahne üste çizer). ⚠️ İki saman bloğu (8b'den sonra silinir: `ESKI_SAMANLAR`) ve aşağıdaki
  // ağıl içi ot döngüsü KALIR: rastgele dizi kaymasın (eski kayıtlarda kesik ağaçlar SIRA NUMARASIYLA tutulur; samanın
  // karesi boş olsaydı 7-8. adımlar orada fazladan rastgele sayı çekerdi). Eski ağıl kutusu `onemliMi`/`ayrilmisMi`de de
  // kalır (ağaç yerleri değişmesin); serbest bölgeye katıldı (`serbestDisiMi`).
  const A = NOKTALAR.agil;
  for (const s of ESKI_SAMANLAR) koy(h, s.x, ZEMIN_Y, s.z, BL.SAMAN);

  // 7) Ağaçlar: elma bahçesi sabit; kalanlar boş çimende seyrek, yamaçta sık.
  // ⚠️ 7 ve 8 yalnız ESKİ ADADA (z ≤ ESKI_SON_Z) gezer: rastgele dizisi büyümeden önceki gibi çekilir, eski adanın
  // ağaçları (sırası da: kesik ağaçlar kayıtta SIRA NUMARASIYLA durur) ve süsü değişmez. Çayırınki 8b'de.
  const ESKI = ESKI_SON_Z + 1;
  for (const a of NOKTALAR.elmaAgaclari) elmaAgaciDik(h, a.x, a.z);
  for (let z = 1; z < ESKI; z++) for (let x = 1; x < W - 1; x++) {
    const i = kix(x, z);
    const y = h.yuzey[i];
    if (y < ZEMIN_Y || blokAl(h, x, y - 1, z) !== BL.CIMEN || ayrilmisMi(x, z)) continue;
    if (blokAl(h, x, y, z) !== BL.HAVA || onemliyiOrter(x, z)) continue;
    const yakin = h.agaclar.some((a) => Math.abs(a.x - x) <= 2 && Math.abs(a.z - z) <= 2);
    if (yakin) continue;
    const oran = y > ZEMIN_Y ? 0.4 : 0.14;
    if (rng() < oran) { agacKayit = []; agacDik(h, x, z, y, false, rng); h.agacBloklari[h.agaclar.length - 1] = agacKayit; agacKayit = null; }
  }
  // Küçük ağaçlar: büyük ağacın konamadığı güney yarısına (örtme penceresi 3 kare).
  for (let z = 1; z < ESKI; z++) for (let x = 1; x < W - 1; x++) {
    const y = h.yuzey[kix(x, z)];
    if (y !== ZEMIN_Y || blokAl(h, x, y - 1, z) !== BL.CIMEN || ayrilmisMi(x, z)) continue;
    if (blokAl(h, x, y, z) !== BL.HAVA || onemliyiOrter(x, z, 3, 1)) continue;
    if (h.agaclar.some((a) => Math.abs(a.x - x) <= 2 && Math.abs(a.z - z) <= 2)) continue;
    if (rng() < 0.7) { agacKayit = []; kucukAgacDik(h, x, z, y, rng); h.agacBloklari[h.agaclar.length - 1] = agacKayit; agacKayit = null; }
  }

  // 8) Çiçek, uzun ot, kaya.
  for (let z = 0; z < ESKI; z++) for (let x = 0; x < W; x++) {
    const y = h.yuzey[kix(x, z)];
    if (y < ZEMIN_Y || ayrilmisMi(x, z) || blokAl(h, x, y, z) !== BL.HAVA) continue;
    const alt = blokAl(h, x, y - 1, z);
    const r = rng();
    if (alt === BL.CIMEN) {
      if (r < 0.06) koy(h, x, y, z, BL.OT);
      else if (r < 0.085) koy(h, x, y, z, BL.CICEK_S);
      else if (r < 0.105) koy(h, x, y, z, BL.CICEK_K);
      else if (r < 0.12) koy(h, x, y, z, BL.CICEK_M);
      else if (r < 0.127) koy(h, x, y, z, BL.KAYA);
      // Çalı: alçak yaprak öbeği — ağacın konamadığı yerde (görüşü örtmez) yeşillik.
      else if (r < 0.16) koy(h, x, y, z, BL.YAPRAK);
    } else if (alt === BL.KUM && r < 0.02) koy(h, x, y, z, BL.KAYA);
  }
  // Eski ağılın içine biraz ot (rastgele dizi için; serbest bölgede olduğundan sahne çizmez).
  for (let x = A.x0 + 1; x < A.x1; x++) for (let z = A.z0 + 3; z < A.z1; z++) {
    if (blokAl(h, x, ZEMIN_Y, z) === BL.HAVA && rng() < 0.12) koy(h, x, ZEMIN_Y, z, BL.OT);
  }

  // Doğu çayırı: bol çiçek (arılar için) — ayrılmış alan olduğundan yukarıda atlandı.
  for (let z = 19; z <= 28; z++) for (let x = 40; x <= 48; x++) {
    const y = h.yuzey[kix(x, z)];
    if (y !== ZEMIN_Y || blokAl(h, x, y - 1, z) !== BL.CIMEN || blokAl(h, x, y, z) !== BL.HAVA) continue;
    if (KOVAN_SLOTLARI.some((s) => Math.abs(s.x - x) <= 0 && Math.abs(s.z - z) <= 0) || yolMu(x, z)) continue;
    const ev = EV_YERLERI.vizviz;
    if (x >= ev.x - 1 && x <= ev.x + 2 && z >= ev.z - 1 && z <= ev.z + 4) continue;
    const r = rng();
    if (r < 0.14) koy(h, x, y, z, BL.CICEK_S);
    else if (r < 0.26) koy(h, x, y, z, BL.CICEK_K);
    else if (r < 0.34) koy(h, x, y, z, BL.CICEK_M);
  }

  // 8b) 🌾 Güney çayırı (kendi rastgelesiyle).
  cayirDonat(h, uzakYeni, uzakEski, tohumluRastgele((tohum ^ 0x5a17c) >>> 0));
  // 🏗️ Eski ağılın iki samanı tarlanın ortasında yalnız duruyordu: rastgele dizi çekildikten SONRA silinir.
  for (const s of ESKI_SAMANLAR) koy(h, s.x, ZEMIN_Y, s.z, BL.HAVA);
  // 🌳 Fidanların tacı bir blok yukarı (bütün dizilim bittikten SONRA; altı yürünür olur).
  fidanTaciniKaldir(h);
  // 🚧 Güney yolunun sonundaki kapalı kapı: dilin dört karesi çit (dizilim bittikten SONRA; rastgele dizi kaymaz).
  for (let x = GUNEY_KAPISI.x0; x <= GUNEY_KAPISI.x1; x++) if (h.yuzey[kix(x, GUNEY_KAPISI.z)] === ZEMIN_Y) koy(h, x, ZEMIN_Y, GUNEY_KAPISI.z, BL.CIT);
  // 🌿 Köy çayırının süsü (dizilim bittikten SONRA, rastgele ÇEKMEZ: karenin kendi sayısı). Çiçek ve ot her yerde (içinden
  // geçilir); çalı yalnız yoldan en az iki kare uzakta ve bahçenin kuzeyinde (yolu ve fidan yuvalarını kesmez); kumsalda kaya.
  for (let z = 0; z < KOY_CAYIRI.length; z++) for (let x = KOY_CAYIRI[z][0]; x <= KOY_CAYIRI[z][1]; x++) {
    if (z >= 6 && x >= 42) continue;   // meyve bahçesinin batı kıyısı: eskisi gibi boş
    if (koyYoluMu(x, z) || h.yuzey[kix(x, z)] !== ZEMIN_Y || blokAl(h, x, ZEMIN_Y, z) !== BL.HAVA) continue;
    const f = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453, r = f - Math.floor(f);
    const alt = blokAl(h, x, 1, z), yoldan = x < KOY_YOLU.x0 ? KOY_YOLU.x0 - x : x - KOY_YOLU.x1;
    if (alt === BL.KUM) { if (r < 0.12) koy(h, x, ZEMIN_Y, z, BL.KAYA); continue; }
    if (alt !== BL.CIMEN) continue;
    if (yoldan >= 2 && z <= 4 && r < 0.2) koy(h, x, ZEMIN_Y, z, BL.YAPRAK);
    else if (r < 0.3) koy(h, x, ZEMIN_Y, z, BL.CICEK_S);
    else if (r < 0.38) koy(h, x, ZEMIN_Y, z, BL.CICEK_K);
    else if (r < 0.43) koy(h, x, ZEMIN_Y, z, BL.CICEK_M);
    else if (r < 0.55) koy(h, x, ZEMIN_Y, z, BL.OT);
  }

  // 9) Yürünebilirlik.
  const slot = new Set([...MEYVE_SLOTLARI, ...KOVAN_SLOTLARI].map((s) => kix(s.x, s.z)));
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const i = kix(x, z);
    const yur = h.yuzey[i] === ZEMIN_Y && !slot.has(i)
      && !katiMi(blokAl(h, x, ZEMIN_Y, z)) && !katiMi(blokAl(h, x, ZEMIN_Y + 1, z));
    h.yurunur[i] = yur ? 1 : 0;
  }
  return h;
}

/** Kurulu çiftlik binalarının engeli (`binaEngeli`, `_ciftlikBina.ts`): yürünmez kareler (`kix`) ve bloklar ("x,y,z"). */
export interface BinaEngeli { kapali: ReadonlySet<number>; bloklar: ReadonlyMap<string, number> }
/** Yürünebilirliği değiştiren DURUM: dost evleri ve binalar yolu keser, onarılmış köprü açar. */
export interface DinamikEngel {
  evler: ReadonlySet<PitirId>; kopru: boolean;
  /** 🪚 Kurulu yapıların yeri (2×2 sol üst köşe; `kuruluYapilar`). */
  yapilar?: ReadonlyArray<{ x: number; z: number }>;
  /** 🏗️ Kurulu binalar (kümes, ahır, at ahırı bütünüyle; ağılın çiti; kapısı açık). */
  bina?: BinaEngeli;
  /**
   * 🌿 Yürümeyi kesen yabani kareler (W×D, 1 = engel; `yabaniEngelMaskesi`, `_ciftlikArazi.ts`): çalı, taş, kütük, kaya.
   * Ot alçak, geçilir. Temizlenince kare yeniden yürünür (maske durumdan yeniden kurulur).
   */
  yabani?: Uint8Array;
}

export const kopruKaresiMi = (h: Harita, x: number, z: number) => h.kopruKareleri.some((k) => k.x === x && k.z === z);

/** Dost Pıtırcık evleri, kurulu binalar ve yürünmez yabani (çalı, taş, kütük, kaya) yürümeyi engeller; köprü onarılınca üstünden geçilir. */
export function yurunurMu(h: Harita, dyn: DinamikEngel, x: number, z: number): boolean {
  if (!haritadaMi(x, z)) return false;
  if (!h.yurunur[kix(x, z)]) return dyn.kopru && kopruKaresiMi(h, x, z);
  if (dyn.bina?.kapali.has(kix(x, z))) return false;
  if (dyn.yabani?.[kix(x, z)]) return false;
  if (dyn.yapilar?.length) for (const y of dyn.yapilar) if (x >= y.x && x <= y.x + 1 && z >= y.z && z <= y.z + 1) return false;
  for (const id of dyn.evler) {
    const e = EV_YERLERI[id];
    if (x >= e.x && x <= e.x + 1 && z >= e.z && z <= e.z + 1) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// 🌾 Serbest tarla bölgesi
// ---------------------------------------------------------------------------
/**
 * Serbest tarlanın ilk çapa yeri (3×3, sol üst köşe): evin kapısının güneydoğusu, ana yolun hemen güneyi, eski ağılın
 * doğusu (kapıdan kuş uçuşu ~5,8 blok; panoya değmez). Bütün kareleri `serbestBolgeMi`.
 */
export const ILK_TARLA_YERI = { x: 13, z: 14 };

/**
 * Ana adada serbest tarlaya AÇILMAYAN yerler (iş yerleri ve önleri, yollar). Gölet ve gölcükler ayrıca (+1 kare),
 * ağaçlar ayrıca (`serbestMaske`).
 */
function serbestDisiMi(x: number, z: number): boolean {
  if (x >= DOGU.x0) return true;                                    // Doğu Adası (bahçe adası)
  if (z <= 7) return true;                                          // kuzey yamacı ve mağara ağzı
  if (z >= 12 && z <= 13) return true;                              // ana yol
  if (x >= 3 && x <= 13 && z >= 6 && z <= 13) return true;          // ev + önü (kapı, sandık, pano, ocak)
  if (x >= 25 && x <= 34 && z >= 6 && z <= 11) return true;         // dükkân + önü
  // Pano ve çevresi: panoya yandan bakan çocuğun düğmesi "Temizle"/"Çapala" olmasın (denetçi, 22 Kasım 2026).
  if (Math.abs(x - NOKTALAR.pano.x) <= 1 && Math.abs(z - NOKTALAR.pano.z) <= 1) return true;
  // ⚠️ Gezgin Tüccar'ın arabası (TUCCAR_YERI 23.5, 15.5) eski 12×8 tarlanın içinde durur: bölgeden ÇIKARILMAZ (eski
  // kayıtların o kareleri sürülü). Tezgâhın dibinde yabani ve ot görünmez (`yerDibiMi`); bakışın sırası `bakisHedefiSec`'te
  // (iş yapan hedef > kişi > sabit yer > gri bilgi hâli > yeni çapa): ekili karenin "Bekle"si Tüccar'ı kapatmaz.
  for (const a of NOKTALAR.elmaAgaclari) if (x >= a.x - 4 && x <= a.x + 5 && z >= a.z - 1 && z <= a.z + 4) return true;  // elma ağacının çevresi
  // 🏗️ Eski ağılın kutusu (`ESKI_AGIL_KUTUSU`) artık bölgede: binalar oraya da kurulur (`docs/ciftlik-binalar-plan.md`).
  for (const y of YAPI_YERLERI) if (x >= y.x - 1 && x <= y.x + 2 && z >= y.z - 1 && z <= y.z + 3) return true;
  for (const e of Object.values(EV_YERLERI)) if (x >= e.x - 1 && x <= e.x + 2 && z >= e.z - 1 && z <= e.z + 4) return true;
  return yolMu(x, z);                                               // köy yolu ve öteki yollar
}

/**
 * 🏗️ Eski sabit ağılın kutusu (çit + bir kare halka; içinde eski kümes ve ahır vardı). 22 Kasım 2026'dan beri serbest
 * bölgede, ama YABANİSİZ başlar (`_ciftlikArazi`: eski ağılın çiğnenmiş yeri; yabani dağılımı öteki karelerde eskisi gibi
 * kalsın, botların dengesi kaymasın).
 */
export const ESKI_AGIL_KUTUSU: Dikdortgen = { x0: NOKTALAR.agil.x0 - 1, x1: NOKTALAR.agil.x1 + 1, z0: NOKTALAR.agil.z0 - 1, z1: NOKTALAR.agil.z1 + 1 };
const SERBEST_ONBELLEK = new WeakMap<Harita, { maske: Uint8Array; kareler: Array<{ x: number; z: number }> }>();
/**
 * Bölgenin maskesi (harita başına bir kez). Yalnız HARİTANIN İLK hâline bakar: ağaç kesilse de, ev kurulsa da aynı
 * kalır (ağacın kütüğü ve alçak yaprağının değdiği kare hiç girmez). Ölçüt: yürünür düz ÇİMEN, `serbestDisiMi`
 * değil, göl suyuna 8 komşulukta değil, başlangıçtan yürünerek ulaşılır.
 */
function serbestMaske(h: Harita) {
  const hazir = SERBEST_ONBELLEK.get(h);
  if (hazir) return hazir;
  const agac = new Uint8Array(W * D);
  for (const a of h.agaclar) agac[kix(a.x, a.z)] = 1;
  for (const b of h.agacBloklari) for (const [x, y, z] of b ?? []) if (y <= ZEMIN_Y + 1) agac[kix(x, z)] = 1;
  // ⚠️ Fidanın tacı eskiden kafa hizasındaydı ve 3×3 kareyi bölgeden çıkarıyordu; taç yukarı alındı
  // (`fidanTaciniKaldir`) ama bölge AYNI kalır (yabani dağılımı, botların dengesi, eski kayıtların kareleri kaymasın).
  h.agaclar.forEach((a) => {
    if (a.kucuk) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (haritadaMi(a.x + dx, a.z + dz)) agac[kix(a.x + dx, a.z + dz)] = 1;
  });
  const gol = new Uint8Array(W * D);
  for (const g of h.golKareleri) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (haritadaMi(g.x + dx, g.z + dz)) gol[kix(g.x + dx, g.z + dz)] = 1;
  // Ulaşılırlık: haritanın ilk yürünürlüğüyle (ağaçlar ayakta), başlangıçtan.
  const ulas = new Uint8Array(W * D), q = [kix(Math.floor(NOKTALAR.baslangic.x), Math.floor(NOKTALAR.baslangic.z))];
  ulas[q[0]] = 1;
  for (let k = 0; k < q.length; k++) {
    const x = q[k] % W, z = (q[k] / W) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz, j = kix(nx, nz);
      if (!haritadaMi(nx, nz) || ulas[j] || !h.yurunur[j] || agac[j]) continue;
      ulas[j] = 1; q.push(j);
    }
  }
  const maske = new Uint8Array(W * D), kareler: Array<{ x: number; z: number }> = [];
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const i = kix(x, z);
    if (!ulas[i] || agac[i] || gol[i] || h.yuzey[i] !== ZEMIN_Y || blokAl(h, x, ZEMIN_Y - 1, z) !== BL.CIMEN) continue;
    if (serbestDisiMi(x, z)) continue;
    maske[i] = 1;
    kareler.push({ x, z });
  }
  const sonuc = { maske, kareler };
  SERBEST_ONBELLEK.set(h, sonuc);
  return sonuc;
}
/**
 * 🌾 Çocuğun serbestçe tarla açabileceği kare mi (saf; harita başına önbellekli): ana adada iş yerleri, önleri ve
 * yollar dışındaki yürünür çimen + güney çayırının çimeni (gölcük kıyısındaki 1 kare ve köy yolu hariç). Doğu Adası
 * ve ağaç kareleri girmez. Bugünkü tarla dikdörtgeni (`TARLA_ALANLARI[3]`) tümüyle içindedir.
 */
export function serbestBolgeMi(h: Harita, x: number, z: number): boolean {
  return haritadaMi(x, z) && serbestMaske(h).maske[kix(x, z)] === 1;
}
/** Bölgenin bütün kareleri (z, sonra x sırasıyla; önbellekli, aynı dizi döner: DEĞİŞTİRME). */
export const serbestBolgeKareleri = (h: Harita): ReadonlyArray<{ x: number; z: number }> => serbestMaske(h).kareler;
/**
 * Saf kuralların (harita almayan `_ciftlikMantik`/`_ciftlikArazi`) bölge haritası: oyunla aynı tohumla kurulan,
 * HİÇ DEĞİŞTİRİLMEYEN bir kopya (oyunun haritası ağaç kesilince değişir; maske ilk hâle bakmalı). Oyun, sahne, bot
 * ve bekçi bölgeyi bu ikisinden sorar: tek doğruluk kaynağı.
 */
let BOLGE_HARITASI: Harita | null = null;
const bolgeHaritasi = () => (BOLGE_HARITASI ??= haritaKur());
/** Haritanın İLK hâli (ağaçlar ayakta, ev ve bina yok; HİÇ DEĞİŞTİRİLMEZ): saf kuralların ulaşılabilirlik hesapları için. */
export const ilkHarita = (): Harita => bolgeHaritasi();
export const serbestBolgedeMi = (x: number, z: number) => serbestBolgeMi(bolgeHaritasi(), x, z);
export const bolgeKareleri = (): ReadonlyArray<{ x: number; z: number }> => serbestBolgeKareleri(bolgeHaritasi());
/** Haritanın İLK hâlinde (ağaçlar ayakta, ev ve bina yok) yürünür mü: saf kuralların (`binaYeriUygunMu`) sorusu. */
export const ilkYurunurMu = (x: number, z: number) => haritadaMi(x, z) && bolgeHaritasi().yurunur[kix(x, z)] === 1;
/**
 * 🪵 Bina bahçesinin alçak çiti bu kareye konabilir mi: ilk haritada yürünür; yol, evin/dükkânın önü, Pıtırcık evleri,
 * elma ağaçları, kuzey yamacı, Doğu Adası DIŞINDA (`serbestDisiMi`) ve gölet kıyısında değil (suya 8 komşulukta değil:
 * kıyı önemli yer, kovayla su alınır). Bölgeden geniştir: ağaca yakın çimen de olur (bölge kuralıyla kümes/ahır yeri
 * sekizde bire iniyordu).
 */
let GOL_YAKINI: Uint8Array | null = null;
function golYakiniMaske(): Uint8Array {
  const m = new Uint8Array(W * D);
  for (const g of bolgeHaritasi().golKareleri) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (haritadaMi(g.x + dx, g.z + dz)) m[kix(g.x + dx, g.z + dz)] = 1;
  return m;
}
export const citKonurMu = (x: number, z: number) => ilkYurunurMu(x, z) && !serbestDisiMi(x, z) && !(GOL_YAKINI ??= golYakiniMaske())[kix(x, z)];
/** İlk çapa yerinin (3×3) içinde mi. */
export const ilkTarlaYeriMi = (x: number, z: number) => x >= ILK_TARLA_YERI.x && x <= ILK_TARLA_YERI.x + 2 && z >= ILK_TARLA_YERI.z && z <= ILK_TARLA_YERI.z + 2;

/** Göl suyuna komşu mu (kova doldurma)? */
export function golKenariMi(h: Harita, x: number, z: number): boolean {
  return h.golKareleri.some((g) => Math.abs(g.x - x) + Math.abs(g.z - z) === 1);
}

/** Su karesi mi, hangisi? (balık tutma) — köprü kareleri sayılmaz. */
export function suTuru(h: Harita, x: number, z: number): "gol" | "deniz" | null {
  if (!haritadaMi(x, z) || h.yuzey[kix(x, z)] !== 1 || blokAl(h, x, 1, z) !== BL.SU) return null;
  if (h.golKareleri.some((g) => g.x === x && g.z === z)) return "gol";
  if (kopruKaresiMi(h, x, z)) return null;
  return "deniz";
}

/**
 * (x, z) noktasına GERÇEKTEN en yakın (kare ortasına kuş uçuşu) yürünür kare, `r` kare içinde. `ana` verilirse yalnız o
 * bölgedeki (ör. başlangıçtan ulaşılan) kareler: kopuk bir cebe konulmaz. Bulunamazsa null. Sahne (`yakinYurunur`:
 * yabaninin üstündeki çocuk, Pıtırcığın doğduğu yer) ve bekçiler kullanır.
 */
export function yakinYurunurKare(gecer: (x: number, z: number) => boolean, x: number, z: number, r = 8, ana?: Uint8Array): { x: number; z: number } | null {
  const fx = Math.floor(x), fz = Math.floor(z);
  let en: { x: number; z: number } | null = null, enU = Infinity;
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const kx = fx + dx, kz = fz + dz;
    if (!haritadaMi(kx, kz) || (ana && !ana[kix(kx, kz)]) || !gecer(kx, kz)) continue;
    const u = (kx + 0.5 - x) ** 2 + (kz + 0.5 - z) ** 2;
    if (u < enU) { enU = u; en = { x: kx, z: kz }; }
  }
  return en;
}

/**
 * 4-komşu BFS ile yol (kare merkezleri). Hedef yürünemezse en yakın komşusuna.
 * ⚠️ Izgara W×D (60×64) — her dokunuşta baştan aramak ucuz (3840 kare).
 */
export function yolBul(
  gecilir: (x: number, z: number) => boolean,
  bx: number, bz: number, hx: number, hz: number,
): Array<{ x: number; z: number }> | null {
  const hedefler = new Set<number>();
  if (gecilir(hx, hz)) hedefler.add(kix(hx, hz));
  else {
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      if (gecilir(hx + dx, hz + dz)) hedefler.add(kix(hx + dx, hz + dz));
    }
  }
  if (!hedefler.size || !gecilir(bx, bz)) return null;
  const once = new Int32Array(W * D).fill(-1);
  const bas = kix(bx, bz);
  once[bas] = bas;
  const q = [bas];
  for (let k = 0; k < q.length; k++) {
    const i = q[k];
    if (hedefler.has(i)) {
      const yol: Array<{ x: number; z: number }> = [];
      for (let c = i; c !== bas; c = once[c]) yol.push({ x: c % W, z: (c / W) | 0 });
      return yol.reverse();
    }
    const x = i % W, z = (i / W) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      if (!haritadaMi(nx, nz) || !gecilir(nx, nz)) continue;
      const j = kix(nx, nz);
      if (once[j] !== -1) continue;
      once[j] = i;
      q.push(j);
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Şenlik: meydan ve saklama yerleri
// ---------------------------------------------------------------------------
/** Kameranın aşağı bakış açısı (rad) — sahne ve görünürlük hesapları aynı sayıyı kullanır. */
export const KAMERA_EGIM = 0.96;
/** Şenlik meydanı: dost Pıtırcıklar burada dans eder (dükkânın önü, yolun üstü). */
export const SENLIK_MEYDANI = { x: 27.5, z: 13 };
/** Şenlik günü dost Pıtırcığın meydandaki yeri: direğin çevresinde halka (sahne ve bekçi aynı işlevi kullanır). */
export function senlikHalkaYeri(id: PitirId): { x: number; z: number } {
  const a = (PITIR_IDLERI.indexOf(id) / PITIR_IDLERI.length) * Math.PI * 2;
  return { x: SENLIK_MEYDANI.x + Math.cos(a) * 1.7, z: SENLIK_MEYDANI.z + 0.2 + Math.sin(a) * 1.25 };
}
/** Misafir Pıtırcığın gezindiği yer: ilk dördü tarlanın kuzeyinde, yenileri kendi ortamında (sahne ve bekçi aynı işlev). */
export function misafirYeri(id: PitirId): { x: number; z: number } {
  const ozel: Partial<Record<PitirId, [number, number]>> = {
    // Kartopu eskiden (13.5, 15.5)'teydi: serbest tarlanın ilk çapa yerinin (`ILK_TARLA_YERI`, 3×3) tam ortası; orada
    // dururken ilk tarlayı açmak isteyen çocuğun düğmesi "Konuş" oluyordu (denetçi, 22 Kasım 2026).
    kipir: [27.5, 18.5], vizviz: [44.5, 20.5], kartopu: [18.5, 16.5], aycik: [26.8, 16.5],
  };
  const o = ozel[id];
  if (o) return { x: o[0], z: o[1] };
  const T = TARLA_ALANLARI[1];
  return { x: (T.x0 + T.x1) / 2 + 0.5 + (PITIR_IDLERI.indexOf(id) - 1.5) * 2.5, z: T.z0 - 1.6 };
}

/**
 * DOST PITIRCIKLARIN GÜNLÜK ROTASI (kullanıcı: "yapacak bir şey yok"): dostlar
 * bütün gün evinin önünde durunca onları bulmak iş değildi. Artık sabah
 * evinde, öğlen sevdiği yerde, akşamüstü meydanda, gece yine evinde —
 * çocuk hediyesini götürmek için onu ARAR. Yağmur/karda herkes evinde.
 * Saat 0..1 (06:00..24:00). Dönen nokta kare merkezi; bekçi her noktanın
 * yürünebilir olduğunu sınar.
 */
export const PITIR_SEVDIGI_YER: Record<PitirId, { x: number; z: number }> = {
  damla: { x: 28.5, z: 20.5 },     // göletin batı kıyısı
  filiz: { x: 20.5, z: 22.5 },     // tarlanın güneyi
  pofu: { x: 12.5, z: 20.5 },      // ağıl kapısının dışı
  piril: { x: 24.5, z: 12.5 },     // yolun üstü, dükkânın önü
  kipir: { x: 54.5, z: 21.5 },     // iskelenin başı
  vizviz: { x: 44.5, z: 26.5 },    // kovanların güneyi, çiçekli çayır
  kartopu: { x: 48.5, z: 12.5 },   // Doğu Adası'nın kuzeyi
  aycik: { x: 52.5, z: 17.5 },     // deniz fenerinin güneyi
};
export function pitirRotaYeri(id: PitirId, saat: number, hava: "gunes" | "yagmur" | "kar"): { x: number; z: number; yer: "ev" | "sevdigi" | "meydan" } {
  const e = EV_YERLERI[id];
  const ev = { x: e.x + 1, z: e.z + 3, yer: "ev" as const };
  if (hava !== "gunes") return ev;
  // Ayçık gece kuşu: öğlen uyur, akşam fenere gider.
  if (id === "aycik") return saat >= 0.6 ? { ...PITIR_SEVDIGI_YER.aycik, yer: "sevdigi" } : ev;
  if (saat < 0.22 || saat >= 0.86) return ev;
  if (saat < 0.62) return { ...PITIR_SEVDIGI_YER[id], yer: "sevdigi" };
  // Akşamüstü yalnız ana adadakiler meydana gelir (Doğu Adası'ndakiler sevdiği yerde kalır).
  if (e.x >= DOGU.x0) return { ...PITIR_SEVDIGI_YER[id], yer: "sevdigi" };
  const a = (PITIR_IDLERI.indexOf(id) / PITIR_IDLERI.length) * Math.PI * 2;
  return { x: SENLIK_MEYDANI.x + Math.cos(a) * 2.2, z: SENLIK_MEYDANI.z + 1 + Math.sin(a) * 0.9, yer: "meydan" };
}
/** Günün keşifleri şenlik avıyla aynı kurallardan, ama başka tohumla (son yer = ✖ hazine). */
export const KESIF_TUZ = 3;
export const kesifYerleri = (h: Harita, dyn: DinamikEngel, gun: number, n: number) => senlikSaklamaYerleri(h, dyn, gun, n + 1, KESIF_TUZ);

/**
 * Şenlik avında saklı şeylerin yerleri — GÜNÜN TOHUMUYLA (aynı gün aynı yerler).
 * ⚠️ ÜÇ ŞART, üçü de ölçülür (bekçi `ciftlik.test.ts`):
 *  1. Başlangıçtan YÜRÜNEREK ulaşılır (köprü kırıksa Doğu Adası'na saklanmaz).
 *  2. KAMERADAN GÖRÜNÜR: karenin üstünden kameraya giden ışın hiçbir bloğa
 *     (ağaç tacı, çatı) çarpmaz — çocuk aradığını görebilmeli.
 *  3. Tarlada değil (ekinlerin arasında kaybolmasın), birbirinden en az 4 kare uzak.
 */
/** `uygun`: ek süzgeç (ör. etkinlik günü sahil şişeleri yalnız deniz kıyısında). */
export function senlikSaklamaYerleri(h: Harita, dyn: DinamikEngel, gun: number, n = 8, tuz = 0, uygun?: (x: number, z: number) => boolean): Array<{ x: number; z: number }> {
  const ev = new Set<string>();
  for (const id of dyn.evler) for (const [x, y, z] of evBloklari(id)) ev.add(`${x},${y},${z}`);
  const dolu = (x: number, y: number, z: number) => {
    if (ev.has(`${x},${y},${z}`)) return true;
    const bb = dyn.bina?.bloklar.get(`${x},${y},${z}`);
    if (bb !== undefined) return !caprazMi(bb);
    const b = blokAl(h, x, y, z);
    // Koca elma ağacının tacı dünyada blok DEĞİL (sahnede sallanan nesne) — ışın yine ona çarpar.
    if (b === BL.HAVA && elmaTaciIcindeMi(x + 0.5, y + 0.5, z + 0.5)) return true;
    return b !== BL.HAVA && b !== BL.SU && !caprazMi(b);
  };
  const dy = Math.sin(KAMERA_EGIM), dz = Math.cos(KAMERA_EGIM);
  const gorunur = (x: number, z: number) => {
    for (let t = 0.35; t < 10; t += 0.25) {
      const px = x + 0.5, py = ZEMIN_Y + 0.45 + dy * t, pz = z + 0.5 + dz * t;
      if (dolu(Math.floor(px), Math.floor(py), Math.floor(pz))) return false;
    }
    return true;
  };
  const gecilir = (x: number, z: number) => yurunurMu(h, dyn, x, z);
  const bx = Math.floor(NOKTALAR.baslangic.x), bz = Math.floor(NOKTALAR.baslangic.z);
  const ulas = new Uint8Array(W * D);
  const q = [kix(bx, bz)];
  ulas[q[0]] = 1;
  for (let k = 0; k < q.length; k++) {
    const x = q[k] % W, z = (q[k] / W) | 0;
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + ax, nz = z + az;
      if (!haritadaMi(nx, nz) || !gecilir(nx, nz) || ulas[kix(nx, nz)]) continue;
      ulas[kix(nx, nz)] = 1;
      q.push(kix(nx, nz));
    }
  }
  const aday: Array<{ x: number; z: number }> = [];
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    // 🌾 Serbest tarla bölgesine saklanmaz: orada ekin, sürülü toprak ya da yabani olabilir; düğme kazmak yerine
    // "Temizle"/"Çapala" derdi (denetçi, 22 Kasım 2026: hazine 60 günün 21'inde bölgeye düşüyordu).
    if (!ulas[kix(x, z)] || dikIcinde(TARLA_ALANLARI[3], x, z) || serbestBolgedeMi(x, z) || kopruKaresiMi(h, x, z) || yapiYeriMi(x, z) >= 0) continue;
    if (Math.max(Math.abs(x - bx), Math.abs(z - bz)) < 3) continue;
    // 🛤️ Köy yolunun ucu (z ≤ z0 + 1, kıyısıyla): oraya yürüyen çocuk köye girer; keşif/hazine/şenlik oraya saklanmaz.
    if (koyTetiginde(x, z)) continue;
    if (uygun && !uygun(x, z)) continue;
    if (gorunur(x, z)) aday.push({ x, z });
  }
  const rng = tohumluRastgele(0x5e1 + gun * 7919 + tuz * 104729);
  for (let i = aday.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [aday[i], aday[j]] = [aday[j], aday[i]]; }
  const sec: Array<{ x: number; z: number }> = [];
  for (const a of aday) {
    if (sec.some((s) => Math.max(Math.abs(s.x - a.x), Math.abs(s.z - a.z)) < 4)) continue;
    sec.push(a);
    if (sec.length >= n) break;
  }
  return sec;
}

/**
 * ETKİNLİK GÜNÜ PARÇALARI (Paket J): şenlik avının kuralıyla (ulaşılır, kameradan görünür,
 * tarlada/yapı yerinde değil). Sahil temizliğinde DENİZ KIYISI tercih edilir; kıyıda yeterli
 * yer çıkmazsa öteki yerlerle tamamlanır — sayı HİÇBİR GÜN eksik kalmamalı (ödül ona bağlı).
 * `haric`: günün keşiflerinin kareleri ("x,z") — iki şey aynı kareye düşmesin.
 */
export function etkinlikYerleri(h: Harita, dyn: DinamikEngel, gun: number, n: number, sahil: boolean, haric: ReadonlySet<string>): Array<{ x: number; z: number }> {
  const bos = (x: number, z: number) => !haric.has(`${x},${z}`);
  const kiyi = (x: number, z: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => suTuru(h, x + a, z + b) === "deniz");
  const sec = sahil ? senlikSaklamaYerleri(h, dyn, gun, n, 23, (x, z) => bos(x, z) && kiyi(x, z)) : [];
  if (sec.length >= n) return sec.slice(0, n);
  for (const p of senlikSaklamaYerleri(h, dyn, gun, n * 2, 29, bos)) {
    if (sec.some((s) => Math.max(Math.abs(s.x - p.x), Math.abs(s.z - p.z)) < 3)) continue;
    sec.push(p);
    if (sec.length >= n) break;
  }
  return sec;
}

/**
 * Pıtırcığın gezinme merkezi (sahne ve bekçi aynı işlevi çağırır): şenlik günü DOST halkada; dost günlük rotasında
 * (Doğu Adası köprüsüzse evinde); MİSAFİR kendi misafir yerinde. `dost`: durumu "dost" mu.
 */
export function pitirGezinmeMerkezi(
  id: PitirId, dost: boolean,
  o: { senlik: boolean; icerde: boolean; d?: { saat: number; hava: "gunes" | "yagmur" | "kar"; kopru: boolean } },
): { x: number; z: number } {
  if (dost && o.senlik) return senlikHalkaYeri(id);
  if (dost && o.d && !o.icerde) {
    const r = pitirRotaYeri(id, o.d.saat, o.d.hava);
    if (o.d.kopru || r.x < DOGU.x0 || EV_YERLERI[id].x >= DOGU.x0) return { x: r.x, z: r.z };
  }
  if (dost) { const e = EV_YERLERI[id]; return { x: e.x + 1, z: e.z + 3 }; }
  return misafirYeri(id);
}
/**
 * Ara sahneden sonra Pıtırcığın YÜRÜYEREK döneceği yer: kendi durumuna göre gezinme merkezi (misafir kendi yerine,
 * dost halkasına/rotasına). ⚠️ Eskiden herkes dost sayılıyordu: misafir Pıtırcık şenlikte dost halkasına yürüyordu.
 */
export const pitirDonusMerkezi = (id: PitirId, d: { pitir: Record<PitirId, { durum: string }>; saat: number; hava: "gunes" | "yagmur" | "kar"; kopru: boolean }, o: { senlik: boolean; icerde: boolean }) =>
  pitirGezinmeMerkezi(id, d.pitir[id].durum === "dost", { ...o, d });
