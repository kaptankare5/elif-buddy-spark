// 🎨 Elifbâ Partisi yol kenarı: temaların renk ve içerik tarifi (saf veri).
//
// Kullanıcı, 13 Aralık 2026 (kalabalık sürümü görünce): "Bu sefer de iğrenç olmuş. Dop dolu bir sürü şey...
// Benim Survival Akademi oyun var. Onun fotoğraflarına bak." Hedef o fotoğraflardaki görünüm: yumuşak, parlak
// çimen tepeler, üstünde AZ sayıda iri ve biçimli ağaç, seyrek ot ve çiçek, sis içinde soluk uzak ağaçlar.
// Her tema bir diyardan esinlenir (yalnız biçim ve renk duygusu; doku ya da model alınmaz).
import type { PartiTemaAd } from "./_partiTema";

export type AgacAd =
  | "basamakli" | "ucKatli" | "elmali" | "kiraz" | "guz" | "katliCam" | "karliCam" | "hus" | "servi" | "semsiye" | "isikli";
export type UzakAgacAd = "yuvarlak" | "cam" | "duz";
export type Agirlikli<T> = ReadonlyArray<readonly [T, number]>;

export interface CevrePalet {
  /** Çimen (tepelerin yüzeyi) ve onunla karışan ikinci ton. */
  cim: number;
  cimKoyu: number;
  /** Tepelerin dalga boyu (1 = olağan; savan daha düz, kar daha tepelik). */
  tepe: number;
  /** Ot öbeği tonları ve kaç birimde bir öbek (küçük sayı = sık). */
  ot: number[];
  otAdim: number;
  govde: number;
  /** Taç tonları (aynı aileden iki üç ton; ağaç ikisini kullanır). */
  yaprak: number[];
  /** Ağaç türüne özel taç tonları (final: her tür kendi diyarının renginde). */
  tac?: Partial<Record<AgacAd, number[]>>;
  meyve: number;
  /** Işıklı ağacın parlayan blokları (gece). */
  isik: number;
  cicek: number[];
  cicekAdim: number;
  /** Çiçek başı kendi ışığıyla parlar (gece dünyaları). */
  cicekIsik: boolean;
  sap: number;
  kaya: number;
  /** Ağacın ve çatının üstüne kar biner; buz sütunları dikilir. */
  kar: boolean;
  ev: number;
  cati: number;
  kapi: number;
  pencere: number;
  pencereIsik: boolean;
  bulut: number;
  /** Ufuk rengi (temanın `gok`u): uzak ağaçlar ve tepeler buna doğru solar. */
  uzak: number;
  agac: Agirlikli<AgacAd>;
  uzakAgac: UzakAgacAd;
}

const GOVDE = 0x4a3220;
const KAYA = 0x9aa3ab;

export const CEVRE_PALET: Record<PartiTemaAd, CevrePalet> = {
  // Işıltı Çayırı / Meyve Bahçesi
  gunduz: {
    cim: 0xa8d832, cimKoyu: 0x92c92c, tepe: 1,
    ot: [0x7fb42a, 0x8fc436, 0x6fa326], otAdim: 4,
    govde: GOVDE, yaprak: [0x4a9c32, 0x58ab3c, 0x418e2e], meyve: 0xe5342b, isik: 0xffffff,
    cicek: [0xffffff, 0xff6fa0, 0xffd23f], cicekAdim: 15, cicekIsik: false, sap: 0x4f9a2e,
    kaya: KAYA, kar: false,
    ev: 0xf3e6c8, cati: 0xc8452f, kapi: 0x6b4423, pencere: 0x6fb7e8, pencereIsik: false,
    bulut: 0xffffff, uzak: 0xc4e8ff,
    agac: [["basamakli", 4], ["ucKatli", 3], ["elmali", 2], ["hus", 1], ["servi", 1]],
    uzakAgac: "yuvarlak",
  },
  // Güz Korusu
  gunbatimi: {
    cim: 0xcdbf3c, cimKoyu: 0xb9a934, tepe: 1,
    ot: [0xa89a2c, 0xc2a62e, 0x9a8a26], otAdim: 4.5,
    govde: 0x3f2a1c, yaprak: [0xf08a1c, 0xf2b41f, 0xdc4a1f, 0xe86a1a], meyve: 0xc8263c, isik: 0xffffff,
    cicek: [0xdc2f2f, 0xfff1c9], cicekAdim: 18, cicekIsik: false, sap: 0x7a8a2a,
    kaya: 0xa59a92, kar: false,
    ev: 0xf0d9b0, cati: 0x8a3a24, kapi: 0x5a3a1e, pencere: 0xffd98a, pencereIsik: false,
    bulut: 0xffe2cf, uzak: 0xffb26b,
    agac: [["guz", 5], ["basamakli", 2], ["ucKatli", 1], ["hus", 1]],
    uzakAgac: "yuvarlak",
  },
  // Işık Ormanı
  gece: {
    cim: 0x23685f, cimKoyu: 0x1c574f, tepe: 1,
    ot: [0x2f8a78, 0x277a6a], otAdim: 5,
    govde: 0x2a2140, yaprak: [0x1f86b0, 0x27a6c4, 0x1a6c9a], meyve: 0x7df9ff, isik: 0x8ffcff,
    cicek: [0x8ffcff, 0xf5a8ff], cicekAdim: 13, cicekIsik: true, sap: 0x2f8a78,
    kaya: 0x5a6288, kar: false,
    ev: 0x4b4a9a, cati: 0x2c2a66, kapi: 0x1f1d4d, pencere: 0xffe27a, pencereIsik: true,
    bulut: 0x5a58b8, uzak: 0x2c2a7a,
    agac: [["isikli", 5], ["ucKatli", 2], ["servi", 1]],
    uzakAgac: "yuvarlak",
  },
  // Savan
  altin: {
    cim: 0xe6c54a, cimKoyu: 0xd4b03c, tepe: 0.6,
    ot: [0xcaa22c, 0xf0d466, 0xb8922a], otAdim: 2.8,
    govde: GOVDE, yaprak: [0x5f7d2a, 0x6c8b30, 0x526e25], meyve: 0xe5342b, isik: 0xffffff,
    cicek: [0xff8a3c, 0xffffff], cicekAdim: 24, cicekIsik: false, sap: 0x8a8a2a,
    kaya: 0xb3a58c, kar: false,
    ev: 0xf6e7c2, cati: 0xb8862b, kapi: 0x6b4423, pencere: 0x8fc9e8, pencereIsik: false,
    bulut: 0xffffff, uzak: 0xffe9a8,
    agac: [["semsiye", 6], ["basamakli", 1]],
    uzakAgac: "duz",
  },
  // Buz Ovası
  kar: {
    cim: 0xf3f7fd, cimKoyu: 0xe2ebf7, tepe: 1.25,
    ot: [0xb9d9f2, 0xd3e8fa], otAdim: 9,
    govde: 0x4a3526, yaprak: [0x2f6b3c, 0x2a5f36, 0x377a44], meyve: 0xe5342b, isik: 0xffffff,
    cicek: [0x6fbcf5, 0xc4a6ff], cicekAdim: 26, cicekIsik: false, sap: 0x5f8a6a,
    kaya: 0xa9b6c6, kar: true,
    ev: 0xb5713f, cati: 0x2f5fa8, kapi: 0x5a3a1e, pencere: 0xffe9a8, pencereIsik: false,
    bulut: 0xffffff, uzak: 0xdff0ff,
    agac: [["karliCam", 5], ["katliCam", 2]],
    uzakAgac: "cam",
  },
  // Kiraz Bahçesi
  seker: {
    cim: 0xb4de52, cimKoyu: 0x9fce46, tepe: 1,
    ot: [0x88bc34, 0x9ccc40], otAdim: 4.5,
    govde: 0x4a2f24, yaprak: [0xff8fc0, 0xffa9d0, 0xf272ae, 0xffbfdc], meyve: 0xe5342b, isik: 0xffffff,
    cicek: [0xff6fa0, 0xffffff], cicekAdim: 12, cicekIsik: false, sap: 0x5fa83a,
    kaya: 0xb8a9b4, kar: false,
    ev: 0xfff1dc, cati: 0xe86a9c, kapi: 0x7a4a2e, pencere: 0x8fd0f0, pencereIsik: false,
    bulut: 0xffffff, uzak: 0xffe1f0,
    agac: [["kiraz", 6], ["ucKatli", 1], ["basamakli", 1]],
    uzakAgac: "yuvarlak",
  },
  // Şenlik: öteki diyarların sade karışımı (her tür kendi renginde)
  final: {
    cim: 0x4fa85a, cimKoyu: 0x429650, tepe: 1,
    ot: [0x62b85e, 0x3f8f4a], otAdim: 5,
    govde: 0x3a2638, yaprak: [0x3f9a4a, 0x4aa856],
    tac: {
      kiraz: [0xff8fc0, 0xf272ae, 0xffa9d0], guz: [0xf08a1c, 0xf2b41f, 0xe86a1a],
      isikli: [0x27a6c4, 0x1f86b0], elmali: [0x3f9a4a, 0x4aa856],
    },
    meyve: 0xffd23f, isik: 0xfff3a8,
    cicek: [0xffd23f, 0xff6fa0, 0x7df9ff], cicekAdim: 13, cicekIsik: true, sap: 0x62b85e,
    kaya: 0x7a6aa8, kar: false,
    ev: 0x8a6ad8, cati: 0x5a3aa8, kapi: 0x2f1d5a, pencere: 0xffe27a, pencereIsik: true,
    bulut: 0x8a66d6, uzak: 0x5a1f9e,
    agac: [["kiraz", 2], ["guz", 2], ["isikli", 2], ["elmali", 1], ["ucKatli", 1]],
    uzakAgac: "yuvarlak",
  },
};
