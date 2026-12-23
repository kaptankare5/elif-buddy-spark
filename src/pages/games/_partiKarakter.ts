// ELİFBÂ PARTİSİ — BLOK KARAKTER KURUCUSU (veriyle tanımlı)
//
// ⚠️ NEDEN: eski yarışmacı tek renkli bir kapsüldü ("fasulye"); kamera hep
// ARKADAN baktığı için yüzü görünmüyor, altısı da yalnız renkle ayrışıyordu.
// Yol kenarı küp bloklardan bir dünya olunca karakter ona yabancı kaldı.
// Karakter artık küp başlı küçük bir blok insan/hayvan: gövde, iki kol, iki
// bacak; kim olduğu ARKADAN okunur (saç, başlık, kulak, sırt çantası, sırt
// numarası, pelerin, kuyruk).
//
// ⚠️ VERİYLE TANIMLI: bu modül KİMİN koştuğunu bilmez. Görünüş bir
// `PartiKarakterTanim` nesnesidir; kadro ayrı dosyadadır (`_partiKadro.ts`).
// Oyun başka bir uygulamaya taşınırken yalnız kadro değişir. Bu dosya
// three.js ve `_partiBlok.ts` dışında hiçbir şeyi içe aktarmaz.
//
// ⚠️ YÖN: karakter −Z'ye koşar (bkz. PartyGame eksen kuralı). Ön = −Z,
// sırt = +Z (kameranın gördüğü yüz).
//
// ⚠️ ÇİZİM ÇAĞRISI: gövde+baş+aksesuar TEK geometri (köşe renkli), iki kol
// aynı geometriyi paylaşır, bacak ve ayakkabı AYRI malzemededir (çamur yalnız
// onlara bulaşır). Karakter başına 8 çağrı + gölge (eski kapsül: 14 + gölge).
//
// 🧕 ELİF BA KIYAFET KURALI (kullanıcı, 8 ve 13 Aralık 2026; bkz. `src/pages/games/CLAUDE.md` "DİNÎ HASSASİYET"):
// · Kol HER ZAMAN bileğe kadar yendir (kolun yalnız eli tendir); bacak HER ZAMAN `alt` renktedir (ten bacak, şort,
//   kısa etek bu kurucuda çizilemez).
// · `basortu` verilen karakterde saç ÇİZİLMEZ (`sac` verilmiş olsa bile); örtü başın tepesini, ensesini, yanlarını
//   ve çene altını sarar, yüzü açık bırakır ve omza, sırta iner. Örtüyle çakışan bant/fiyonk/kulaklık da çizilmez.
// · `etek` verilen karakterde bol, A kesim etek bileğe iner; bacak etek renginde kalır ve koşarken az salınır
//   (`bacakSalinim`, ElifBa Koşusu'ndaki `ETEK_SALINIM` ile aynı fikir): ayak eteği delmez, ayakkabı ucu görünür.
// · `tunik` verilen karakterde (22 Aralık 2026, kullanıcı görünüşü beğendi) `ust` renginde uzun tunik dizin altına iner,
//   altından `alt` renginde BOL ŞALVAR bileğe kadar iner (ayakkabıya girer); örtü DOLAMADIR: bir ucu öne düşer.
//   `uzunTunik` ile tunik bileğe iner, şalvar yoktur (Elif'in açılış kıyafeti, 23 Aralık 2026).
//   Bekçi `ortunme.test.ts` (her duruşta, her yönden görünen ten yalnız yüz ve el).
import * as THREE from "three";
import { BlokYigin, blokMalzeme, ton } from "./_partiBlok";

export type SacBicim = "kisa" | "uzun" | "atkuyrugu" | "orgu" | "topuz" | "kabarik";

export interface PartiKarakterTanim {
  /** Baş ve ellerin rengi (ten ya da kürk). */
  ten: number;
  /** Üst giysi (gövde). */
  ust: number;
  /** Kol rengi; verilmezse `ust`. (Hayvanda kürk rengi verilir.) */
  kol?: number;
  /** Alt giysi (bacak). */
  alt: number;
  ayakkabi: number;
  kemer?: number;
  sac?: { renk: number; bicim: SacBicim; /** toka / örgü ucu */ toka?: number };
  baslik?:
    | { tur: "kasket"; renk: number; /** siperi arkaya dönük */ ters?: boolean }
    | { tur: "bere"; renk: number; kat?: number }
    | { tur: "bant"; renk: number }
    | { tur: "fiyonk"; renk: number }
    | { tur: "kulaklik"; renk: number }
    /** Takke: başın tepesine oturan yuvarlakça başlık, altında şerit. */
    | { tur: "takke"; renk: number; serit?: number };
  /** Başörtüsü rengi. Verilirse saç çizilmez; bkz. dosya başındaki kıyafet kuralı. */
  basortu?: number;
  /** Bileğe inen bol A kesim etek (`alt` renginde). */
  etek?: boolean;
  /** Dizin altına inen uzun tunik (`ust`) + bileğe kadar bol şalvar (`alt`); başörtüsü dolama biçiminde çizilir. */
  tunik?: boolean;
  /** `tunik` ile birlikte: tunik bileğe iner, şalvar çizilmez; `alt` (bacak) etek ucunun koyu tonunda verilir. */
  uzunTunik?: boolean;
  /** Gövdeyi saran yelek; önü açık, altındaki `ust` görünür. */
  yelek?: number;
  /** Hayvan kulağı (başın üstünde iki blok). */
  kulak?: { renk: number; ic: number; uc?: number };
  /** Başın üstünde ve ensede koyu çizgiler (tekir). */
  cizgi?: number;
  yuz?: { goz?: number; yanak?: number; /** hayvan burnu */ burun?: number; /** ağız çevresi (açık kürk) */ agizCevresi?: number };
  boyun?: { tur: "fular" | "papyon"; renk: number };
  sirt?:
    | { tur: "canta"; renk: number; cep?: number }
    | { tur: "numara"; sayi: number; renk?: number }
    | { tur: "pelerin"; renk: number };
  kuyruk?: { renk: number; uc?: number };
}

/**
 * Bütün ölçüler aşağıda "taslak birimi"yle yazılıdır ve kurulurken bununla çarpılır.
 * 1.2: gövde eski kapsülün ekrandaki yerini doldurur (dar blok gövde uzaktan küçük kalıyordu).
 */
const OLCEK = 1.2;
/** Gövde düğümünün (takla ekseni) ayak tabanından yüksekliği. Animasyon bu sayıyı kullanır. */
export const KARAKTER_GOVDE_Y = 1.25 * OLCEK;
/** Aksesuarsız baş üstünün yüksekliği (işaret ve etiket bunun üstüne konur). */
export const KARAKTER_BAS_UST = 2.53 * OLCEK;
/** Baş üstü (aksesuarsız) ve omuz/kalça eklem yükseklikleri (taslak birimi). */
const BAS_ALT = 1.59, BAS_UST = 2.53, BAS_Y = (BAS_ALT + BAS_UST) / 2, BAS_YARI = 0.52, BAS_DER = 0.47;
const OMUZ_Y = 1.5, KALCA_Y = 0.76;
/** Elin ortası, kolun kendi ekseninde (omuzdan aşağı); kolu bir hedefe uzatan (ör. kartta direksiyon) bunu kullanır. */
export const KOL_EL_Y = -0.57 * OLCEK;

/** 3×5 piksellik rakamlar (sırt numarası); satırlar üstten alta. */
const RAKAM: Record<number, string[]> = {
  0: ["111", "101", "101", "101", "111"], 1: ["010", "110", "010", "010", "111"],
  2: ["111", "001", "111", "100", "111"], 3: ["111", "001", "111", "001", "111"],
  4: ["101", "101", "111", "001", "001"], 5: ["111", "100", "111", "001", "111"],
  6: ["111", "100", "111", "101", "111"], 7: ["111", "001", "010", "010", "010"],
  8: ["111", "101", "111", "101", "111"], 9: ["111", "101", "111", "001", "111"],
};

type Birak = <T extends { dispose(): void }>(x: T) => T;

/** Bütün karakterlerin paylaştığı geometri ve malzemeler (bir sahnede bir kez kurulur). */
export interface PartiKarakterOrtak {
  blokMat: THREE.MeshLambertMaterial;
  bacakGeo: THREE.BufferGeometry;
  /** Bileğe inen eteğin (ya da uzun tuniğin) içindeki bacak: ince, en geniş adımda ve frende bile eteği delmez. */
  etekBacakGeo: THREE.BufferGeometry;
  /** Şalvarlı tuniğin bacağı: aşağı doğru bollaşan, bilekte toplanan şalvar. */
  salvarGeo: THREE.BufferGeometry;
  ayakGeo: THREE.BufferGeometry;
  golgeGeo: THREE.BufferGeometry;
  golgeMat: THREE.MeshBasicMaterial;
}
/** Şalvar bacağı (eklem = yerel sıfır). Rengi malzemeden gelir (çamur bulaşsın): köşe rengi taşımaz. */
function salvarGeo(): THREE.BufferGeometry {
  const O = OLCEK;
  const g = new BlokYigin()
    .kutu(0.36 * O, 0.36 * O, 0.38 * O, 0, -0.18 * O, 0, 0)
    .kutu(0.41 * O, 0.22 * O, 0.46 * O, 0, -0.4 * O, 0, 0)      // bol paça
    .kutu(0.37 * O, 0.09 * O, 0.4 * O, 0, -0.525 * O, 0, 0)     // bilek: altı ayakkabının (üstü −0.54) içinde
    .bitir();
  g.deleteAttribute("color");
  return g;
}
export function partiKarakterOrtak(birak: Birak): PartiKarakterOrtak {
  return {
    blokMat: birak(blokMalzeme()),
    // Bacak eklemden AŞAĞI sarkar (eklem = yerel sıfır).
    bacakGeo: birak(new THREE.BoxGeometry(0.34, 0.56, 0.38).translate(0, -0.28, 0).scale(OLCEK, OLCEK, OLCEK)),
    etekBacakGeo: birak(new THREE.BoxGeometry(0.34, 0.56, 0.24).translate(0, -0.28, 0).scale(OLCEK, OLCEK, OLCEK)),
    salvarGeo: birak(salvarGeo()),
    // Ayakkabı: burnu ileri (−Z) taşar.
    ayakGeo: birak(new THREE.BoxGeometry(0.4, 0.22, 0.56).translate(0, -0.65, -0.07).scale(OLCEK, OLCEK, OLCEK)),
    golgeGeo: birak(new THREE.PlaneGeometry(1.5 * OLCEK, 1.3 * OLCEK).rotateX(-Math.PI / 2)),
    golgeMat: birak(new THREE.MeshBasicMaterial({ color: 0x0b1030, transparent: true, opacity: 0.3, depthWrite: false })),
  };
}

export interface PartiKarakter {
  group: THREE.Group;
  /** Gövde + baş + aksesuar: birlikte eğilir ve takla atar. */
  body: THREE.Group;
  legs: [THREE.Object3D, THREE.Object3D];
  arms: [THREE.Object3D, THREE.Object3D];
  /** Gövdenin malzemesi (güç parlaması `emissive` ile buraya yazılır). */
  bodyMat: THREE.MeshLambertMaterial;
  /** Ayakkabı ve bacak malzemeleri: çamur YALNIZ bunlara bulaşır. */
  ayakMat: THREE.MeshLambertMaterial;
  ayakDeriMat: THREE.MeshLambertMaterial;
  /** Yerdeki temas gölgesi (zıplarken yerde kalır, bkz. `karakterGolgesi`). */
  golge: THREE.Mesh;
  /** Bacak salınımının çarpanı (yalnız görüntü): etekli karakterde küçük, ayak eteği delmesin. */
  bacakSalinim: number;
}

/** Etekli (ve tunikli) karakterde bacak salınımı (ElifBa Koşusu'ndaki `ETEK_SALINIM` ile aynı değer). */
export const ETEK_BACAK_SALINIM = 0.45;
/** Görünüşten bacak salınım çarpanı (saf işlev; oyun ve test aynısını kullanır). */
export const bacakSalinimi = (t: PartiKarakterTanim): number => (t.etek || t.tunik ? ETEK_BACAK_SALINIM : 1);

/**
 * Gövde geometrisi: karakter uzayında kurulur, sonra gövde düğümüne göre kaydırılır.
 * @param oturan ayakta duran etek/tunik eteği çizilmez (oturan, kucağa göre kendisi ekler: `_kartSurucu.ts`).
 */
function govdeGeo(t: PartiKarakterTanim, oturan = false): THREE.BufferGeometry {
  const Y = new BlokYigin();
  const O = OLCEK;
  const K = (w: number, h: number, d: number, x: number, y: number, z: number, renk: number, rx = 0, ry = 0, rz = 0) =>
    Y.kutu(w * O, h * O, d * O, x * O, y * O - KARAKTER_GOVDE_Y, z * O, renk, rx, ry, rz);

  // ---- gövde ----
  // ⚠️ Gövde belin ÜSTÜNDE başlar: bel eskiden gövdenin içine aynı yüzlerle gömülüydü; iki renk aynı düzlemde
  // yarışıp titriyordu (kullanıcı, 20 Aralık 2026, dolap: "Renkler böyle sinyal bozulmuş gibi"; bekçi `partiKarakterTitreme.test.ts`).
  // Elif Ba'da beli bir tık genişletmek yanları kurtarmıştı ama ALT yüzler yine aynı düzlemdeydi (takla atınca görünür).
  K(0.86, 0.74, 0.52, 0, 1.21, 0, t.ust);
  // bel: alt giysinin üst kenarı. Gövdeden bir tık geniş: aynı ölçüde yüzleri çakışıp titriyordu (z-fighting).
  K(0.87, 0.1, 0.53, 0, 0.79, 0, t.tunik ? t.ust : t.alt);
  if (t.kemer !== undefined) K(0.92, 0.14, 0.58, 0, 0.9, 0, t.kemer);
  if (t.yelek !== undefined) {
    K(0.9, 0.74, 0.56, 0, 1.2, 0, t.yelek);
    K(0.18, 0.7, 0.04, 0, 1.2, -0.29, t.ust);                    // önü açık: gömlek görünür (ön = −Z)
  }
  if (t.etek && !oturan) {
    // Bol A kesim, üç kat genişleyerek bileğe iner (vücut hattı belli olmaz). Ayakkabının üstü 0.22'dedir.
    K(0.92, 0.32, 0.62, 0, 0.66, 0, t.alt);
    K(1.04, 0.26, 0.74, 0, 0.39, 0, t.alt);
    K(1.14, 0.12, 0.84, 0, 0.22, 0, t.alt);
  }
  if (t.tunik && t.uzunTunik && !oturan) {
    // Bileğe inen uzun tunik: etekle aynı üç kat, pantolon ve şalvar hiç görünmez; bacak aynı renkte, eteğin içinde kalır.
    K(0.92, 0.32, 0.62, 0, 0.66, 0, t.ust);
    K(1.04, 0.26, 0.74, 0, 0.39, 0, t.ust);
    K(1.14, 0.12, 0.84, 0, 0.22, 0, ton(t.ust, 0.86));             // etek ucu (koyu kenar)
  } else if (t.tunik && !oturan) {
    // Uzun tunik: dizin altına kadar genişler. Şalvarın bol paçası (0.2-0.4) eteğin altından görünür.
    K(0.93, 0.28, 0.62, 0, 0.7, 0, t.ust);
    K(1.0, 0.14, 0.72, 0, 0.53, 0, t.ust);
    K(1.08, 0.08, 0.8, 0, 0.44, 0, ton(t.ust, 0.86));             // etek ucu (koyu kenar)
  }

  // ---- baş ----
  K(BAS_YARI * 2, BAS_UST - BAS_ALT, BAS_DER * 2, 0, BAS_Y, 0, t.ten);
  const on = -BAS_DER - 0.015, goz = t.yuz?.goz ?? 0x2a2233;
  for (const s of [-1, 1]) {
    K(0.16, 0.22, 0.04, s * 0.24, 2.1, on, goz);
    K(0.06, 0.07, 0.05, s * 0.24 - 0.03, 2.16, on - 0.005, 0xffffff);
    if (t.yuz?.yanak !== undefined) K(0.14, 0.08, 0.04, s * 0.38, 1.92, on, t.yuz.yanak);
  }
  if (t.yuz?.agizCevresi !== undefined) K(0.46, 0.26, 0.08, 0, 1.84, on, t.yuz.agizCevresi);
  if (t.yuz?.burun !== undefined) K(0.12, 0.08, 0.06, 0, 1.95, on - 0.04, t.yuz.burun);
  K(0.2, 0.05, 0.05, 0, 1.8, on - (t.yuz?.agizCevresi !== undefined ? 0.04 : 0), goz);

  // ---- saç (başörtülü karakterde HİÇ çizilmez) ----
  if (t.sac && t.basortu === undefined) {
    const S = t.sac.renk, toka = t.sac.toka ?? ton(S, 0.7);
    if (t.sac.bicim === "kabarik") {
      // Ense ve yanlar kulak hizasında biter (Elif Ba dolabı, Mim: saç enseye/yakaya inmez). Bu biçimi bot giymez.
      K(1.3, 0.46, 1.22, 0, 2.62, 0.02, S);
      K(1.3, 0.4, 0.3, 0, 2.3, 0.5, S);
      K(0.16, 0.4, 0.7, -0.6, 2.3, 0.1, S); K(0.16, 0.4, 0.7, 0.6, 2.3, 0.1, S);
    } else {
      K(1.1, 0.14, 1.0, 0, 2.58, 0, S);                           // tepe
      K(0.7, 0.04, 0.5, -0.08, 2.66, -0.1, ton(S, 1.45));             // saç parıltısı (biçim okunur)
      K(1.1, 0.62, 0.14, 0, 2.28, BAS_DER + 0.04, S);             // ense üstü
      K(1.1, 0.14, 0.1, 0, 2.47, on + 0.01, S);                   // kâkül
      K(0.08, 0.4, 0.5, -0.55, 2.3, 0.2, S); K(0.08, 0.4, 0.5, 0.55, 2.3, 0.2, S);
      if (t.sac.bicim === "uzun") {
        K(1.12, 0.62, 0.16, 0, 1.72, BAS_DER + 0.05, S);
        K(0.1, 0.7, 0.4, -0.56, 1.95, 0.24, S); K(0.1, 0.7, 0.4, 0.56, 1.95, 0.24, S);
      } else if (t.sac.bicim === "atkuyrugu") {
        K(0.3, 0.3, 0.3, 0, 2.36, 0.68, S);
        K(0.34, 0.12, 0.34, 0, 2.36, 0.56, toka);
        K(0.26, 0.6, 0.24, 0, 1.98, 0.8, S);
      } else if (t.sac.bicim === "orgu") {
        for (const s of [-1, 1]) {
          K(0.22, 0.66, 0.22, s * 0.4, 1.72, 0.5, S);
          K(0.26, 0.1, 0.26, s * 0.4, 1.42, 0.5, toka);
          K(0.18, 0.14, 0.18, s * 0.4, 1.3, 0.5, S);
        }
      } else if (t.sac.bicim === "topuz") {
        // Kasket ya da bere varken topuz ŞAPKANIN İÇİNDEN çıkıyordu (dolap): o zaman ensede, alçak topuz.
        if (t.baslik?.tur === "kasket" || t.baslik?.tur === "bere") {
          K(0.42, 0.36, 0.34, 0, 2.36, 0.66, S);
          K(0.46, 0.08, 0.1, 0, 2.36, 0.5, toka);
        } else {
          K(0.46, 0.38, 0.46, 0, 2.8, 0.2, S);
          K(0.5, 0.08, 0.5, 0, 2.66, 0.2, toka);
        }
      }
    }
  }
  if (t.cizgi !== undefined) {
    // Tekir çizgileri: tepede ve ensede üç koyu şerit.
    for (const x of [-0.27, 0, 0.27]) {
      const boy = x === 0 ? 0.36 : 0.2;                            // ortadaki uzun: tarak dişi gibi durmasın
      K(0.14, 0.03, 0.5, x, BAS_UST + 0.01, 0.2, t.cizgi);
      K(0.14, boy, 0.03, x, BAS_UST - boy / 2, BAS_DER + 0.016, t.cizgi); // başın arkasının DIŞINDA: üstü başın üstüyle titremesin
    }
  }
  if (t.kulak) {
    for (const s of [-1, 1]) {
      K(0.3, 0.28, 0.24, s * 0.34, BAS_UST + 0.12, 0.02, t.kulak.renk); // üstü kasketin, yanı şapka kenarının düzleminde değil
      K(0.18, 0.16, 0.2, s * 0.34, BAS_UST + 0.34, 0.02, t.kulak.uc ?? t.kulak.renk);
      K(0.16, 0.2, 0.04, s * 0.34, BAS_UST + 0.14, -0.11, t.kulak.ic);
    }
  }

  // ---- başörtüsü: tepe, ense, yanlar, yüz çerçevesi, çene altı; omza ve sırta iner ----
  if (t.basortu !== undefined) {
    // Yüz çerçevesi (koyu ton: yan, alın, çene altı) yanlardan 0.015 İÇERİDE biter: tepe ve boyunla aynı yan düzlemde
    // iki ton titriyordu (bekçi `partiKarakterTitreme.test.ts`, 21 Aralık 2026).
    const B = t.basortu, B2 = ton(B, 0.86), onO = on - 0.03, cy = BAS_YARI + 0.035;
    K(1.14, 0.14, 1.06, 0, BAS_UST + 0.05, 0.01, B);              // tepe
    K(1.14, 1.08, 0.12, 0, 2.06, BAS_DER + 0.06, B);              // ense (kameranın gördüğü yüz)
    for (const s of [-1, 1]) {
      K(0.1, 1.08, 1.02, s * (BAS_YARI + 0.05), 2.06, 0.02, B);   // yanlar
      K(0.1, 0.692, 0.08, s * (cy - 0.05), 2.035, onO, B2);        // yüzün yan çerçevesi: alınla çene arası (üst üste binince önden silik çizgi)
    }
    K(cy * 2, 0.16, 0.08, 0, 2.46, onO, B2);                     // alın (saç çizgisini örter)
    K(cy * 2, 0.14, 0.08, 0, 1.62, onO, B2);                     // çene altı
    K(1.14, 0.12, 1.06, 0, 1.55, 0.02, B);                       // boyun
    K(1.02, 0.14, 0.66, 0, 1.52, 0, B);                          // omuzlar
    K(0.98, 0.52, 0.08, 0, 1.3, 0.31, B);                        // sırta inen örtü
    if (t.tunik) {
      // DOLAMA: örtü boynu sarar, bir ucu öne (karakterin soluna), kısa ucu sırta düşer. Ucun önü çanta askısından dışarıda.
      K(0.8, 0.2, 0.07, 0, 1.45, -0.285, B);                     // göğse oturan kıvrım
      // Oturanda (Yarış) uç ortaya yakın ve biraz dar: direksiyonu tutan el dönerken içine girmesin.
      const ux = oturan ? -0.08 : -0.2, ue = oturan ? 0.18 : 0.28;
      K(ue, 0.52, 0.12, ux, 1.22, -0.29, B);                     // öne düşen uç
      K(ue + 0.02, 0.07, 0.14, ux, 0.95, -0.29, B2);             // ucun kenarı
      K(0.28, 0.26, 0.1, 0.2, 0.95, 0.29, B);                    // sırttaki kısa uç
    } else {
      K(0.62, 0.3, 0.06, 0, 1.42, -0.29, B);                     // göğüs
    }
  }

  // ---- başlık (başörtülü karakterde çizilmez: örtünün üstüne bant, fiyonk binmez) ----
  // ⚠️ KABARIK SAÇ başın dışına taşar (genişlik 1.3, tepe ~2.85): başlık onun ÜSTÜNE oturur, yoksa saçın içinde
  // kaybolur (dolapta kasket yalnız ince bir çizgi görünüyordu). Öbür saçlarda ölçüler eskisi gibi.
  const b = t.basortu === undefined ? t.baslik : undefined;
  const kab = t.sac?.bicim === "kabarik";
  const yk = kab ? 0.22 : 0, gk = kab ? 1.2 : 1;
  if (b?.tur === "takke") {
    // Şerit saçtan (1.1 × 1.0) geniş: aynı ölçüde yüzler çakışıp titrer.
    K(1.04 * gk, 0.2, 0.98 * gk, 0, 2.76 + yk, 0, b.renk);
    K(1.14 * gk, 0.08, 1.06 * gk, 0, 2.64 + yk, 0, b.serit ?? ton(b.renk, 0.75));
  } else if (b?.tur === "kasket") {
    K(1.14 * gk, 0.3, 1.04 * gk, 0, 2.66 + yk, 0, b.renk);
    K(0.2, 0.08, 0.2, 0, 2.84 + yk, 0, ton(b.renk, 0.75));
    K(0.84, 0.08, 0.44, 0, 2.56 + yk, (b.ters ? 0.7 : -0.7) * gk, ton(b.renk, 0.8));
  } else if (b?.tur === "bere") {
    K(1.14 * gk, 0.32, 1.04 * gk, 0, 2.72 + yk, 0, b.renk);
    K(1.2 * gk, 0.14, 1.1 * gk, 0, 2.54 + yk, 0, b.kat ?? 0xfffbeb);
    K(0.3, 0.26, 0.3, 0, 3.0 + yk, 0, b.kat ?? 0xfffbeb);
  } else if (b?.tur === "bant") {
    K(kab ? 1.42 : 1.14, 0.14, kab ? 1.34 : 1.04, 0, 2.42 + (kab ? 0.08 : 0), kab ? 0.03 : 0, b.renk);
    K(0.3, 0.22, 0.12, 0.2, 2.42 + (kab ? 0.08 : 0), BAS_DER + 0.12 + (kab ? 0.2 : 0), b.renk);
  } else if (b?.tur === "fiyonk") {
    for (const s of [-1, 1]) K(0.34, 0.3, 0.2, s * 0.24, BAS_UST + 0.2 + yk, 0.26 + (kab ? 0.1 : 0), b.renk);
    K(0.16, 0.2, 0.24, 0, BAS_UST + 0.18 + yk, 0.26 + (kab ? 0.1 : 0), ton(b.renk, 0.78));
  } else if (b?.tur === "kulaklik") {
    K(1.2 * gk, 0.1, 0.22, 0, BAS_UST + 0.11 + yk, 0.05, ton(b.renk, 0.6)); // üstü saç parıltısıyla aynı düzlemde değil
    for (const s of [-1, 1]) K(0.18, 0.46, 0.46, s * 0.6 * gk, 2.12, 0.05, b.renk);
  }

  // ---- boyun ----
  if (t.boyun?.tur === "fular") {
    K(0.94, 0.14, 0.6, 0, 1.58, 0, t.boyun.renk);
    if (t.sirt?.tur !== "canta") {                                // çanta sırtı kapatır; ucun üstü çantanınkiyle titrerdi
      K(0.56, 0.18, 0.06, 0, 1.44, 0.29, t.boyun.renk);
      K(0.3, 0.14, 0.06, 0, 1.28, 0.29, t.boyun.renk);
    }
  } else if (t.boyun?.tur === "papyon") {
    for (const s of [-1, 1]) K(0.2, 0.18, 0.08, s * 0.15, 1.5, -0.3, t.boyun.renk);
    K(0.1, 0.1, 0.1, 0, 1.5, -0.31, ton(t.boyun.renk, 0.75));
  }

  // ---- sırt ----
  const s = t.sirt;
  if (s?.tur === "canta") {
    K(0.64, 0.66, 0.3, 0, 1.2, 0.41, s.renk);
    K(0.42, 0.26, 0.08, 0, 1.06, 0.58, s.cep ?? ton(s.renk, 1.3));
    K(0.24, 0.08, 0.1, 0, 1.56, 0.4, ton(s.renk, 0.7));
    for (const x of [-0.26, 0.26]) K(0.12, 0.6, 0.04, x, 1.24, -0.285, ton(s.renk, 0.8)); // önü fuların önüyle aynı düzlemde değil
  } else if (s?.tur === "numara") {
    const satirlar = RAKAM[((s.sayi % 10) + 10) % 10], renk = s.renk ?? 0xffffff, px = 0.13;
    satirlar.forEach((satir, r) => {
      for (let c = 0; c < 3; c++) {
        if (satir[c] === "1") K(px, px, 0.04, (c - 1) * px, 1.2 + (2 - r) * px, 0.28, renk); // kemerin arka yüzünden dışarıda
      }
    });
  } else if (s?.tur === "pelerin") {
    K(0.9, 1.0, 0.07, 0, 1.08, 0.38, s.renk, 0.16);
    if (t.boyun?.tur !== "fular") K(0.94, 0.14, 0.6, 0, 1.58, 0, s.renk); // fularla aynı kutu: ikisi birden titrerdi
  }

  // ---- kuyruk ----
  if (t.kuyruk) {
    // Yana kıvrılır: sırtın ortasını (giysi rengi, kemer) kapatmaz.
    K(0.18, 0.18, 0.4, 0.2, 0.9, 0.44, t.kuyruk.renk);
    K(0.4, 0.18, 0.18, 0.44, 0.9, 0.58, t.kuyruk.renk);
    K(0.18, 0.46, 0.18, 0.62, 1.14, 0.58, t.kuyruk.renk);
    K(0.22, 0.24, 0.22, 0.62, 1.46, 0.58, t.kuyruk.uc ?? t.kuyruk.renk);
  }
  return Y.bitir();
}

/** Kol geometrisi: omuz ekleminden AŞAĞI sarkar; yen + el. */
function kolGeo(t: PartiKarakterTanim): THREE.BufferGeometry {
  const O = OLCEK;
  return new BlokYigin()
    .kutu(0.26 * O, 0.52 * O, 0.3 * O, 0, -0.2 * O, 0, t.kol ?? t.ust)
    .kutu(0.24 * O, 0.22 * O, 0.28 * O, 0, KOL_EL_Y, 0, t.ten)
    .bitir();
}

/**
 * Bir karakter kurar ve döndürür (sahneye EKLEMEZ).
 * @param kendiMalzemesi gövdeye ayrı malzeme (güç parlaması yalnız o karakterde görünsün).
 */
export function partiKarakterKur(t: PartiKarakterTanim, o: {
  ortak: PartiKarakterOrtak;
  birak: Birak;
  kendiMalzemesi?: boolean;
  /** Oturacak karakter: ayakta duran etek ve tunik eteği çizilmez. */
  oturan?: boolean;
}): PartiKarakter {
  const { ortak, birak } = o;
  const group = new THREE.Group();
  const bodyMat = o.kendiMalzemesi ? birak(blokMalzeme()) : ortak.blokMat;

  const body = new THREE.Group();
  body.position.y = KARAKTER_GOVDE_Y;
  body.add(new THREE.Mesh(birak(govdeGeo(t, o.oturan)), bodyMat));
  group.add(body);

  const kol = birak(kolGeo(t));
  const arms: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group();
    a.position.set(s * 0.57 * OLCEK, OMUZ_Y * OLCEK, 0);
    a.add(new THREE.Mesh(kol, bodyMat));
    group.add(a);
    arms.push(a);
  }

  // ⚠️ AYAKLARA AYRI MALZEME: çamur yalnız ayakkabıya ve paçaya bulaşır;
  // gövdenin köşe renkli malzemesi karartılırsa bütün karakter kararırdı.
  // ⚠️ `polygonOffset`: bacağın kameraya dik yan yüzü, önündeki eteğin/tuniğin içinden silik dikey çizgi olarak sızıyordu
  // (kullanıcının resminde göründü, 23 Aralık 2026); eğimi kadar geri itilir.
  const geride = { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 1 };
  const ayakMat = birak(new THREE.MeshLambertMaterial({ color: t.ayakkabi, ...geride }));
  const ayakDeriMat = birak(new THREE.MeshLambertMaterial({ color: t.alt, ...geride }));
  const uzunEtek = t.etek || t.uzunTunik;           // oturanda kucak eteği bacağa göre ölçülür: dolgun bacak kalır
  const bacakGeo = t.tunik && !t.uzunTunik ? ortak.salvarGeo : uzunEtek && !o.oturan ? ortak.etekBacakGeo : ortak.bacakGeo;
  const legs: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const l = new THREE.Group();
    l.position.set(s * 0.21 * OLCEK, KALCA_Y * OLCEK, 0);
    l.add(new THREE.Mesh(bacakGeo, ayakDeriMat), new THREE.Mesh(ortak.ayakGeo, ayakMat));
    group.add(l);
    legs.push(l);
  }

  const golge = new THREE.Mesh(ortak.golgeGeo, ortak.golgeMat);
  golge.position.y = 0.03;
  golge.renderOrder = 1;
  group.add(golge);

  return {
    group, body,
    legs: legs as [THREE.Object3D, THREE.Object3D],
    arms: arms as [THREE.Object3D, THREE.Object3D],
    bodyMat, ayakMat, ayakDeriMat, golge,
    bacakSalinim: bacakSalinimi(t),
  };
}

/**
 * Temas gölgesi YERDE kalır: karakter grubu zıplayınca gölge onunla havalanıyordu,
 * yükseklik okunmuyordu. Yükseldikçe küçülür. Her karede çağrılır (nesne yaratmaz).
 */
export function karakterGolgesi(golge: THREE.Object3D, yukseklik: number): void {
  golge.position.y = 0.03 - yukseklik;
  const k = 1 / (1 + yukseklik * 0.16);
  golge.scale.set(k, 1, k);
}
