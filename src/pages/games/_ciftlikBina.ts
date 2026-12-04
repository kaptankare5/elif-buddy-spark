// 🏗️ Kelime Çiftliği — TAŞINABİLİR BİNALAR (saf kurallar; React/three yok).
//
// `docs/ciftlik-binalar-plan.md`. Kullanıcı (22 Kasım 2026): *"Çiftçiye bastığımızda ... çiftlikte böyle ahır kursun.
// Atları koyduğumuz yer koysun. Kuzuları koyduğumuz yer olsun. ... hazır gelmesin. Hem de istediğimiz yere
// koyabilelim. ... şu kadar para falan lazım desin."* · *"Ahır direk hiç olmayabilir, çiftlikteki her şeyin yerini
// değiştirebilelim ... Marangoz sonradan bir yere taşıyabilsin."*
// Dört bina (her türden en çok bir): kümes (tavuk), ahır (inek), koyun ağılı (koyun), at ahırı (at). Her biri altın +
// odun + taş (ve ileri kademede maden) ister; serbest bölgede (`serbestBolgedeMi`), tarla olmayan karelere kurulur,
// bedavaya taşınır. `d.gelisim` (görev, bölüm, dükkân zincirinin dayandığı alan) binalardan TÜRETİLİR (`gelisimEsitle`).
// ⚠️ Bu modül `_ciftlikMantik`'ten YALNIZ TİP alır: Mantik bunu çalışma zamanında içe aktarır (döngüsel import kuralı).
import { W, D, BL, ZEMIN_Y, ILK_TARLA_YERI, NOKTALAR, YAPI_YERLERI, citKonurMu, haritadaMi, ilkYurunurMu, kix, kulubeBloklari, serbestBolgedeMi, type BinaEngeli } from "./_ciftlikHarita";
import { TUCCAR_YERI } from "./_ciftlikTakvim";
import { bedelDus, bedelYeterMi, type Bedel } from "./_ciftlikKaynak";
import { aktifDevEngeller, devEngelKareleri, devEngelVarMi } from "./_ciftlikDevEngel";
import { seviyeOf, xpEkle } from "./_ciftlikSeviye";
// 🌿 Yabani (bina kendi yerini temizler): döngüsel import (Arazi de buradan alır) ama ikisi de yalnız İŞLEV İÇİNDE kullanır.
import { binaYeriniTemizle, yabaniSimdi } from "./_ciftlikArazi";
import type { CiftlikDurum, HayvanTuru, YapiId } from "./_ciftlikMantik";

export type BinaTur = "kumes" | "ahir" | "agil" | "atAhiri";
export const BINA_SIRASI: readonly BinaTur[] = ["kumes", "ahir", "agil", "atAhiri"];
/** `en`, `boy`: bu kademedeki alan (yazılmazsa binanınki). Yalnız ağıl büyür (`binaBoyu`). */
export interface BinaKademe { fiyat: number; seviye: number; bedel: Bedel; en?: number; boy?: number }
export interface BinaTanim {
  ad: string; adEn: string; ikon: string;
  /** 1. kademede kapladığı alan: `en` x yönünde, `boy` z yönünde (kare). Kademeye göre alan: `binaBoyu`. */
  en: number; boy: number;
  /** İçinde kim yaşar ("at": `d.at`). */
  hayvan: HayvanTuru | "at";
  /** Çitli mi (ağıl: hayvanlar çitin İÇİNDE gezinir). */
  citli: boolean;
  /** 1., 2., 3. kademenin bedeli (at ahırı tek kademe). */
  kademeler: readonly BinaKademe[];
}
/**
 * Kümes ve ahırın bedelleri eski dükkân ürünlerinden (kumes1/2/3, ahir1/2/3: altın, seviye ve `DUKKAN_MADEN`) aynen
 * alındı: görev benzetiminin süresi korunsun. Ağıl ve at ahırınınkiler TAHMİN (benzer, makul); denge botla ölçülür.
 * ⚠️ At ahırı TAŞ istemez: taşla da kurulunca dengeli bot 4 saatte ikinci anıtı (Taş Kemer, 40 taş) yetiştiremiyordu
 * (bekçi "dengeli oyuncu 4 saatte anıt onarır", tohum 2).
 */
export const BINALAR: Record<BinaTur, BinaTanim> = {
  kumes: {
    ad: "Kümes", adEn: "Chicken coop", ikon: "🐔", en: 3, boy: 3, hayvan: "tavuk", citli: false,
    kademeler: [
      { fiyat: 40, seviye: 2, bedel: { odun: 10 } },
      { fiyat: 400, seviye: 5, bedel: { bakir: 6, odun: 50, tas: 25 } },
      { fiyat: 1500, seviye: 14, bedel: { gumus: 8, odun: 80, tas: 50 } },
    ],
  },
  ahir: {
    ad: "Ahır", adEn: "Barn", ikon: "🐄", en: 4, boy: 3, hayvan: "inek", citli: false,
    kademeler: [
      { fiyat: 150, seviye: 4, bedel: { odun: 20, tas: 10 } },
      { fiyat: 600, seviye: 6, bedel: { gumus: 6, odun: 60, tas: 40 } },
      { fiyat: 2500, seviye: 16, bedel: { altin: 6, odun: 100, tas: 60 } },
    ],
  },
  agil: {
    ad: "Koyun ağılı", adEn: "Sheep pen", ikon: "🐑", en: 6, boy: 6, hayvan: "koyun", citli: true,
    // 🐑 Ağıl kademeyle BÜYÜR (6×6 → 7×7 → 8×8; içi 4×4 → 5×5 → 6×6): 3. kademede 9 koyun, hayvan sorusunda kartlar
    // arası 1,25 blokla 6 koyun sıkışmasın (4×4 içte 6 koyuna 4 kare kalıyordu). Kuzeybatı köşesi yerinde kalır.
    kademeler: [
      { fiyat: 200, seviye: 5, bedel: { odun: 30, tas: 10 } },
      { fiyat: 700, seviye: 7, bedel: { gumus: 6, odun: 60, tas: 30 }, en: 7, boy: 7 },
      { fiyat: 2500, seviye: 16, bedel: { altin: 6, odun: 100, tas: 50 }, en: 8, boy: 8 },
    ],
  },
  atAhiri: {
    ad: "At ahırı", adEn: "Horse barn", ikon: "🐎", en: 3, boy: 3, hayvan: "at", citli: false,
    kademeler: [{ fiyat: 300, seviye: 7, bedel: { odun: 40 } }],
  },
};
/** Hayvanın evi (`hayvanAzami`). */
export const HAYVAN_BINASI: Record<HayvanTuru, BinaTur> = { tavuk: "kumes", inek: "ahir", koyun: "agil" };

/**
 * 🧭 Kapının baktığı yön (kullanıcı, 23 Kasım 2026: *"binaları çevirebilelim. Sadece aşağı doğru değil, mesela sağa sola
 * doğru"*): 0 güney (+z; eski kayıtların hâli), 1 doğu (+x), 2 kuzey (−z), 3 batı (−x).
 */
export type BinaYon = 0 | 1 | 2 | 3;
export const BINA_YONLERI: readonly BinaYon[] = [0, 1, 2, 3];
/** Kayıttaki ya da çağırandan gelen yön: geçersizse 0 (güney). */
export const yonOku = (v: unknown): BinaYon => (v === 1 || v === 2 || v === 3 ? v : 0);
/** ↻ düğmesinin sıradaki yönü: ekranda saat yönü (kamera güneyden bakar: güney → batı → kuzey → doğu). */
export const sonrakiYon = (yon: BinaYon): BinaYon => ((yon + 3) % 4) as BinaYon;
/** Kapının DIŞARI baktığı birim yön (dünya x, z). */
export const yonOnu = (yon: BinaYon): { x: number; z: number } => [{ x: 0, z: 1 }, { x: 1, z: 0 }, { x: 0, z: -1 }, { x: -1, z: 0 }][yon];
/** Kapıya bakan kişinin sağı değil, binanın "yerel +x"i (güneye bakan binada doğu) dünya ekseninde. */
export const yonYani = (yon: BinaYon): { x: number; z: number } => [{ x: 1, z: 0 }, { x: 0, z: -1 }, { x: -1, z: 0 }, { x: 0, z: 1 }][yon];
/**
 * Sahnenin açısıyla kapının dışarı yönü (bakış (sin, cos); 0 güney). Aynı açı Y ekseni dönüşü olarak (`ModelDunyasi.koy`)
 * güneye bakan binanın modelini o yöne çevirir.
 */
export const yonAcisi = (yon: BinaYon): number => [0, Math.PI / 2, Math.PI, -Math.PI / 2][yon];

/**
 * 🔨 Süren yapım (kullanıcı, 23 Kasım 2026: *"Binalar bir anda yapılmasın mesela. 2 günde, 3 günde yapılsın."*):
 * `kademe` yapılan kademe, `bitisGun` bittiği günün sabahı (`d.gun` o güne varınca biter: `binaYapimBitir`).
 *  · Kurulum: `kademe` 1 ve kaydın `kademe`si de 1 (bina henüz ÇALIŞMAZ: hayvan alınmaz, oda girilmez, `gelisim` 0).
 *  · Büyütme: `kademe` = kaydın kademesi + 1 (bina ESKİ kademesiyle çalışır; büyüyen ağılın yeni alanı ayrılmıştır).
 */
export interface BinaYapim { kademe: 1 | 2 | 3; bitisGun: number }
/** Kayıttaki bina (`d.binalar`): x, z sol üst köşe (çevrilmiş alanın). `yon` yoksa 0 (güney); 0 yazılmaz. `yapim` yoksa bitmiş. */
export interface BinaKaydi { tur: BinaTur; x: number; z: number; kademe: 1 | 2 | 3; yon?: BinaYon; yapim?: BinaYapim }
export type Kare = { x: number; z: number };
/** Yeri ve (varsa) kademesi, yönü bilinen bina: kademe yazılmazsa 1, yön yazılmazsa 0 (güney) sayılır. */
export type BinaYeri = Pick<BinaKaydi, "tur" | "x" | "z"> & { kademe?: number; yon?: BinaYon; yapim?: BinaYapim };
/**
 * Kademedeki alan (ağıl büyür; öbürleri sabit). Kademe 1..kademe sayısına kırpılır. `yon` doğu ya da batıysa en ile boy
 * yer değiştirir (ahır 4×3 → 3×4): dönen DÜNYADAKİ alan. Yön yazılmazsa binanın kendi (güneye bakan) ölçüsü.
 */
export function binaBoyu(tur: BinaTur, kademe = 1, yon: BinaYon = 0): { en: number; boy: number } {
  const t = BINALAR[tur], k = t.kademeler[Math.max(1, Math.min(t.kademeler.length, Math.floor(kademe) || 1)) - 1];
  const en = k.en ?? t.en, boy = k.boy ?? t.boy;
  return yon & 1 ? { en: boy, boy: en } : { en, boy };
}
/**
 * 🧭 TEK çevirme yeri: binanın YEREL noktası (u, v) dünyada nerede. Yerel çerçeve güneye bakan binanınkidir: u batıdan
 * doğuya (0..en), v kuzeyden güneye (0..boy; v = boy kapının dış yüzü, v > boy kapının önü). Bina `yon`a göre
 * DÖNDÜRÜLÜR (aynalanmaz). Kapı, kapı önü şeridi, gezinme alanı, bloklar, at bekleme yeri, çıkış hepsi bundan geçer.
 */
export function yerelNokta(b: BinaYeri, u: number, v: number): { x: number; z: number } {
  const t = binaBoyu(b.tur, b.kademe);
  switch (yonOku(b.yon)) {
    case 1: return { x: b.x + v, z: b.z + t.en - u };
    case 2: return { x: b.x + t.en - u, z: b.z + t.boy - v };
    case 3: return { x: b.x + t.boy - v, z: b.z + u };
    default: return { x: b.x + u, z: b.z + v };
  }
}
/** Yerel (i, j) karesinin dünyadaki karesi. */
export function yerelKare(b: BinaYeri, i: number, j: number): Kare {
  const p = yerelNokta(b, i + 0.5, j + 0.5);
  return { x: Math.floor(p.x), z: Math.floor(p.z) };
}
/** Yerel dikdörtgenin [u0, u1] × [v0, v1] dünyadaki dikdörtgeni. */
export function yerelAlan(b: BinaYeri, u0: number, v0: number, u1: number, v1: number): Alan {
  const a = yerelNokta(b, u0, v0), c = yerelNokta(b, u1, v1);
  return { x0: Math.min(a.x, c.x), z0: Math.min(a.z, c.z), x1: Math.max(a.x, c.x), z1: Math.max(a.z, c.z) };
}

export const binaAl = (d: CiftlikDurum, tur: BinaTur): BinaKaydi | undefined => d.binalar.find((b) => b.tur === tur);
/** Kaydı var mı (yapımı sürse de: ikinci kez kurulmaz). Çalışıyor mu sorusu `binaHazirMi`. */
export const binaVarMi = (d: CiftlikDurum, tur: BinaTur) => !!binaAl(d, tur);

// ---- 🔨 yapım günleri ------------------------------------------------------------------------------------------
/** Kademenin yapım süresi (oyun günü): kurma (1. kademe) 2, 2. kademe 2, 3. kademe 3. */
export const YAPIM_GUNLERI: Readonly<Record<1 | 2 | 3, number>> = { 1: 2, 2: 2, 3: 3 };
/** Çiftçi'nin iskeledeki çekiç ve testere sesi bu uzaklıktan (blok) yakında duyulur. */
export const YAPIM_SES_MENZIL = 8;
/**
 * Marangoz'un iş seslerinin (çekiç, testere, balyoz, balta) uzaklığa göre gücü 0..1: 2 blok içinde tam, menzile doğru
 * 0,2'ye iner (yakın yüksek, uzak alçak), menzil dışında 0.
 */
export function yapimSesGucu(uzaklik: number): number {
  if (!(uzaklik < YAPIM_SES_MENZIL)) return 0;
  if (uzaklik <= 2) return 1;
  const k = (YAPIM_SES_MENZIL - uzaklik) / (YAPIM_SES_MENZIL - 2);
  return 0.2 + 0.8 * k ** 1.5;
}
/** Yapımı sürüyor mu (kurulum ya da büyütme). */
export const binaYapimda = (b: BinaYeri | undefined): boolean => !!b?.yapim;
/** İlk kurulumu sürüyor mu (bina henüz çalışmaz). */
export const binaKurulumda = (b: BinaYeri | undefined): boolean => !!b?.yapim && b.yapim.kademe === (b.kademe ?? 1);
/** Bina kurulu ve ÇALIŞIYOR mu (kurulumu bitmiş; büyütmesi sürebilir). */
export const binaHazirMi = (d: CiftlikDurum, tur: BinaTur) => { const b = binaAl(d, tur); return !!b && !binaKurulumda(b); };
/** Yapımın bitmesine kalan gün (yapım yoksa 0). Kur'a basılan gün 2 gösterir, ertesi sabah 1. */
export const binaYapimKalan = (d: Pick<CiftlikDurum, "gun">, b: BinaYeri | undefined): number => (b?.yapim ? Math.max(0, b.yapim.bitisGun - d.gun) : 0);
/**
 * Yer kurallarında sayılan kademe: büyüyen binanın YENİ alanı yapım boyunca ayrılmıştır (başka bina, tarla oraya konmaz);
 * yapım bitince bina oraya büyür.
 */
export const binaYerKademesi = (b: BinaYeri): number => Math.max(b.kademe ?? 1, b.yapim?.kademe ?? 0);
const yerBinasi = (b: BinaYeri): BinaYeri => (b.yapim ? { ...b, kademe: binaYerKademesi(b) } : b);

/** Ağılın kapısı (yayla çıkışı); ağıl yoksa ya da kurulumu sürüyorsa null (yayla yok). */
export function agilKapisi(d: CiftlikDurum): Kare | null {
  const b = binaAl(d, "agil");
  return b && !binaKurulumda(b) ? binaKapisi("agil", b.x, b.z, b.kademe, b.yon) : null;
}
/** Binanın ÇALIŞAN kademesi (yoksa ya da kurulumu sürüyorsa 0; büyütülürken eski kademe). `gelisim`, hayvan sınırı bunu sayar. */
export const binaKademe = (d: CiftlikDurum, tur: BinaTur): 0 | 1 | 2 | 3 => {
  const b = binaAl(d, tur);
  return !b || binaKurulumda(b) ? 0 : b.kademe;
};

// ---- 📐 yer ----------------------------------------------------------------------------------------------------
/** Kapladığı kareler (x, z sol üst; z, sonra x sırasıyla). `yon`: çevrilmiş alan (`binaBoyu`). */
export function binaKareleri(tur: BinaTur, x: number, z: number, kademe = 1, yon: BinaYon = 0): Kare[] {
  const t = binaBoyu(tur, kademe, yon), out: Kare[] = [];
  for (let dz = 0; dz < t.boy; dz++) for (let dx = 0; dx < t.en; dx++) out.push({ x: x + dx, z: z + dz });
  return out;
}
/**
 * Kapı: kapının baktığı kenarın ortası (güneye bakarken çift genişlikte ortanın batısı; çevrilince bu kare binayla döner).
 * Ağılda çitteki kapı. Kapı karesi binanın İÇİNDEDİR.
 */
export function binaKapisi(tur: BinaTur, x: number, z: number, kademe = 1, yon: BinaYon = 0): Kare {
  const t = binaBoyu(tur, kademe);
  return yerelKare({ tur, x, z, kademe, yon }, (t.en - 1) >> 1, t.boy - 1);
}
/**
 * Kapının önündeki şerit (hayvanlar burada gezinir, ağıl kapısından yaylaya çıkılır; başka bina giremez). Güneye bakan
 * binada (çevrilince kapıyla birlikte döner):
 *  · kümes, ahır: binanın iki yanına birer kare taşar, güneye `ON_SERIT` sıra (3. kademede 12 tavuk, 9 inek sığsın),
 *  · at ahırı: binanın genişliğinde, güneye 2 sıra (3×2),
 *  · ağıl: binanın genişliğinde, güneye 2 sıra (kapının önü açık kalsın).
 */
export const ON_SERIT = 4;
/** Ön şeridin YEREL dikdörtgeni (`yerelNokta` çerçevesi). */
function onYerel(tur: BinaTur, kademe = 1): { u0: number; v0: number; u1: number; v1: number } {
  const t = binaBoyu(tur, kademe);
  if (tur === "kumes" || tur === "ahir") return { u0: -1, v0: t.boy, u1: t.en + 1, v1: t.boy + ON_SERIT };
  return { u0: 0, v0: t.boy, u1: t.en, v1: t.boy + 2 };
}
/** Ön şeridin kareleri yarı açık dikdörtgen olarak: [x0, x1) × [z0, z1). */
export function binaOnAlani(tur: BinaTur, x: number, z: number, kademe = 1, yon: BinaYon = 0): { x0: number; z0: number; x1: number; z1: number } {
  const a = onYerel(tur, kademe);
  return yerelAlan({ tur, x, z, kademe, yon }, a.u0, a.v0, a.u1, a.v1);
}
export function binaOnSeridi(tur: BinaTur, x: number, z: number, kademe = 1, yon: BinaYon = 0): Kare[] {
  const a = binaOnAlani(tur, x, z, kademe, yon), out: Kare[] = [];
  for (let k = a.z0; k < a.z1; k++) for (let i = a.x0; i < a.x1; i++) out.push({ x: i, z: k });
  return out;
}

// ---- 🪵 bahçe çiti (kümes, ahır, at ahırı) ------------------------------------------------------------------------
/**
 * 🪵 Kapı önü BAHÇESİ (kullanıcı, 24 Kasım 2026: *"o topraklı alanı çitlerle çevir; yani ahırla beraber o topraklı alan da
 * binanın alanı. O toprağa ulaşabildiği sürece kapıya girebilir."*): kümes, ahır ve at ahırının kapı önü şeridi
 * (`binaOnSeridi`) bir sıra dışından alçak tahta çitle (`BL.CIT`) çevrilir; binaya bitişik yan çitsizdir (binanın duvarı
 * kapatır). Çitin binanın karşısındaki kenarında, kapının hizasında 2 karelik AÇIK giriş aralığı vardır (`binaCitGirisi`):
 * çocuk oradan bahçeye girip kapıya yürür; hayvanlar yalnız şeritte gezinir (`binaGezinmeKareleri`), aralıktan çıkmaz.
 * Ağılın kendi çiti var (hayvanlar çitin İÇİNDE); onun kapı önü (yayla çıkışı) çitsiz kalır.
 * Bahçe (şerit + çit + aralık) binanın alanı sayılır: başka bina, tarla, yabani oraya girmez (`binaYeriUygunMu`,
 * `binaOnKaresiMi`). Hepsi yerel çerçevede (`yerelNokta`): bina dönünce bahçe de döner.
 */
export const bahceliMi = (tur: BinaTur) => !BINALAR[tur].citli;
/** Bahçe kutusunun YEREL dikdörtgeni (şerit + bir sıra çit; binanın kendi kareleri bu kutudan çıkarılır). Ağılda şerit. */
function bahceYerel(tur: BinaTur, kademe = 1): { u0: number; v0: number; u1: number; v1: number } {
  const a = onYerel(tur, kademe);
  return bahceliMi(tur) ? { u0: a.u0 - 1, v0: a.v0 - 1, u1: a.u1 + 1, v1: a.v1 + 1 } : a;
}
/** Giriş aralığının yerel u'ları: kapının sütunu ve doğusu (güneye bakan binada; ahırda tam orta). */
function girisU(tur: BinaTur, kademe = 1): [number, number] {
  const u0 = (binaBoyu(tur, kademe).en - 1) >> 1;
  return [u0, u0 + 1];
}
/** Bahçenin yerel kareleri: çit ve giriş aralığı (z, sonra x sırası yerel). */
function bahceYerelKareleri(tur: BinaTur, kademe = 1): { cit: Array<[number, number]>; giris: Array<[number, number]> } {
  const cit: Array<[number, number]> = [], giris: Array<[number, number]> = [];
  if (!bahceliMi(tur)) return { cit, giris };
  const s = onYerel(tur, kademe), k = bahceYerel(tur, kademe), t = binaBoyu(tur, kademe), [g0, g1] = girisU(tur, kademe);
  for (let j = k.v0; j < k.v1; j++) for (let i = k.u0; i < k.u1; i++) {
    if (i >= s.u0 && i < s.u1 && j >= s.v0 && j < s.v1) continue;   // şerit
    if (i >= 0 && i < t.en && j >= 0 && j < t.boy) continue;           // binanın kendisi
    (j === k.v1 - 1 && (i === g0 || i === g1) ? giris : cit).push([i, j]);
  }
  return { cit, giris };
}
/** Bahçe çitinin kareleri (dünya; giriş aralığı hariç). Ağılda boş. Kayıttaki engele bakmaz (`binaCitiCizilen`). */
export function binaCitKareleri(b: BinaYeri): Kare[] {
  return bahceYerelKareleri(b.tur, b.kademe).cit.map(([i, j]) => yerelKare(b, i, j));
}
/** Çitin giriş aralığı (dünya; 2 kare, kapının karşısında). Ağılda boş. */
export function binaCitGirisi(b: BinaYeri): Kare[] {
  return bahceYerelKareleri(b.tur, b.kademe).giris.map(([i, j]) => yerelKare(b, i, j));
}
/**
 * Bahçeye dışarıdan girilen kare: giriş aralığının (kapı sütunundaki karesinin) bir kare dışı. Ağılda kapının dışı.
 * Yeni kurulan binada ilk haritada yürünür olmalı (`binaYeriUygunMu`); yabani yol açıcı (`yabaniMuafHaritasi`) buraya bakar.
 */
export function binaGirisOnu(b: BinaYeri): Kare {
  if (!bahceliMi(b.tur)) { const t = binaBoyu(b.tur, b.kademe); return yerelKare(b, (t.en - 1) >> 1, t.boy); }
  return yerelKare(b, girisU(b.tur, b.kademe)[0], bahceYerel(b.tur, b.kademe).v1);
}
/**
 * 👷 Kare bir binanın bahçesinin içinde (binanın kendi kareleri dahil) ya da bahçe çitinin üstünde mi. Marangoz engel
 * işinde buraya durmaz (`devEngelUstaYeri`'ne sahne verir).
 */
export function binaBahcesindeMi(binalar: ReadonlyArray<BinaYeri>, x: number, z: number): boolean {
  return binalar.some((b) => {
    const a = binaBahceAlani(b.tur, b.x, b.z, binaYerKademesi(b), b.yon ?? 0);
    return (x >= a.x0 && x < a.x1 && z >= a.z0 && z < a.z1) || binaCitKareleri(b).some((k) => k.x === x && k.z === z);
  });
}
/** Bahçenin dünya dikdörtgeni [x0, x1) × [z0, z1) (binanın kendi kareleri de içinde; ağılda şerit). */
export function binaBahceAlani(tur: BinaTur, x: number, z: number, kademe = 1, yon: BinaYon = 0): Alan {
  const a = bahceYerel(tur, kademe);
  return yerelAlan({ tur, x, z, kademe, yon }, a.u0, a.v0, a.u1, a.v1);
}
/** Karede bahçenin hangi parçası var (binanın altı null). */
function bahceParcasi(b: BinaYeri, x: number, z: number): "serit" | "cit" | "giris" | null {
  const k = { x, z };
  if (icinde(b, k)) return null;
  const s = binaOnAlani(b.tur, b.x, b.z, b.kademe, b.yon);
  if (x >= s.x0 && x < s.x1 && z >= s.z0 && z < s.z1) return "serit";
  const a = binaBahceAlani(b.tur, b.x, b.z, b.kademe, b.yon);
  if (!(x >= a.x0 && x < a.x1 && z >= a.z0 && z < a.z1)) return null;
  return binaCitGirisi(b).some((g) => g.x === x && g.z === z) ? "giris" : "cit";
}
const tarlaMi = (kareler: CiftlikDurum["kareler"], x: number, z: number) => { const c = kareler[`${x},${z}`]; return !!(c && (c.surulu || c.ekin || c.fiskiye)); };
/** Çit bu kareye konabilir mi (haritanın kendisine göre): `citKonurMu` (yol, önemli yerler değil), tüccar ve ev yerleri dışında. */
const citYeriMi = (x: number, z: number) => citKonurMu(x, z) && !tuccarAlanindaMi(x, z) && !evYasakKaresiMi(x, z);
/**
 * 🪵 Çitin GERÇEKTEN çizilen ve yürünmez olan kareleri. Yeni kurulan binada hepsi (`binaYeriUygunMu` yeri böyle seçer).
 * ESKİ KAYIT (çitten önce kurulmuş bina): çitin düştüğü tarla, yol/bölge dışı, su/kaya, başka binanın altı, şeridi ya da
 * giriş aralığı karesine çit KONMAZ (aralık kalır; yürünürlük bozulmaz). Giriş aralığının önü yürünmüyorsa ya da başka
 * binanın üstündeyse çit HİÇ çizilmez (bahçe eskisi gibi açık şerit): hiçbir şey kilitlenmez.
 */
export function binaCitiCizilen(b: BinaYeri, binalar: ReadonlyArray<BinaYeri>, kareler: CiftlikDurum["kareler"] = {}): Kare[] {
  const cit = binaCitKareleri(b);
  if (!cit.length) return cit;
  const obur = binalar.filter((o) => o.tur !== b.tur).map(yerBinasi);
  const baskasi = (k: Kare) => obur.some((o) => icinde(o, k) || ((p) => p === "serit" || p === "giris")(bahceParcasi(o, k.x, k.z)));
  const g = binaGirisOnu(b);
  if (!ilkYurunurMu(g.x, g.z) || obur.some((o) => icinde(o, g) || bahceParcasi(o, g.x, g.z) === "cit")) return [];
  return cit.filter((k) => citYeriMi(k.x, k.z) && !tarlaMi(kareler, k.x, k.z) && !baskasi(k));
}
/**
 * İlk haritada (ağaçlar ayakta; yabani sayılmaz, onu `yabaniMuafHaritasi` açar) başlangıçtan 4 komşulukla varılan kareler;
 * `kapali` kareler geçilmez. Bahçe girişine dışarıdan varılıyor mu sorusu (çit ağaçla, suyla bir cep kapatmasın).
 */
function ilkUlasilan(kapali: ReadonlySet<number>): Uint8Array {
  const ulas = new Uint8Array(W * D), bas = kix(Math.floor(NOKTALAR.baslangic.x), Math.floor(NOKTALAR.baslangic.z)), q = [bas];
  ulas[bas] = 1;
  for (let k = 0; k < q.length; k++) {
    const x = q[k] % W, z = (q[k] / W) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      if (!ilkYurunurMu(nx, nz)) continue;
      const j = kix(nx, nz);
      if (ulas[j] || kapali.has(j)) continue;
      ulas[j] = 1; q.push(j);
    }
  }
  return ulas;
}
/** Binaların yürünmez kareleri (tam hâlleriyle: yapım sürse de çit tam sayılır; `cit` verilmezse bahçe çitinin hepsi). */
function kapaliKume(binalar: ReadonlyArray<BinaYeri>, cit?: (b: BinaYeri) => ReadonlyArray<Kare>): Set<number> {
  const s = new Set<number>();
  for (const b of binalar) {
    const tam = { ...b, yapim: undefined };
    for (const k of binaKapaliKareleri(tam, cit ? cit(b) : binaCitKareleri(tam))) if (haritadaMi(k.x, k.z)) s.add(kix(k.x, k.z));
  }
  return s;
}
/** Binaya varılacak kare: bahçelide kapının önü (bahçenin içi: oraya aralıktan girilir), ağılda kapının dışı. */
function varisKaresi(b: BinaYeri): Kare {
  if (!bahceliMi(b.tur)) return binaGirisOnu(b);
  const k = binaKapiNoktasi(b, 1);
  return { x: Math.floor(k.x), z: Math.floor(k.z) };
}
/** Çit karelerinden tarla olanlar (eski kayıtta oraya çit konmaz): önbellek anahtarı (`binaCitleri`, `yabaniMuafHaritasi`). */
export function binaCitTarlaImzasi(binalar: ReadonlyArray<BinaYeri>, kareler: CiftlikDurum["kareler"] = {}): string {
  const out: string[] = [];
  for (const b of binalar) for (const k of binaCitKareleri(b)) if (tarlaMi(kareler, k.x, k.z)) out.push(`${k.x},${k.z}`);
  return out.join(";");
}
let CIT_ONB: { anahtar: string; citler: Map<BinaTur, Kare[]> } | null = null;
/**
 * 🪵 Her binanın GERÇEKTEN çizilen çit kareleri (tür → kareler; boş: çit yok). Önce kare kare `binaCitiCizilen`; sonra
 * VARILABİLİRLİK (denetçi, 24 Kasım 2026: eski kayıtta giriş kareleri ağaç/su olabilir, çit halkayı kapatırdı): bir binanın
 * kapısının önüne (bahçelide bahçenin içi, ağılda kapının dışı) çitsiz haritada varılıyor ama çitlerle varılmıyorsa
 *  · önce o binanın kendi çiti kalkar,
 *  · yine varılmıyorsa (ağıl ya da öbür bahçe kesiyor) yolu kesen SUÇLU çit bulunup kalkar; bulunamazsa hiçbir çit çizilmez.
 * Yeni kurulan binada hep tam çit (`binaYeriUygunMu` yeri böyle seçer). Sonuç önbellekli (binalar + çit karelerindeki tarla).
 */
export function binaCitleri(binalar: ReadonlyArray<BinaYeri>, kareler: CiftlikDurum["kareler"] = {}): Map<BinaTur, Kare[]> {
  const anahtar = binalar.map((b) => `${b.tur}:${b.x},${b.z},${b.yon ?? 0},${b.kademe ?? 1},${b.yapim ? b.yapim.kademe : 0}`).join(";") + "|" + binaCitTarlaImzasi(binalar, kareler);
  if (CIT_ONB?.anahtar === anahtar) return CIT_ONB.citler;
  const citler = new Map<BinaTur, Kare[]>(binalar.map((b) => [b.tur, binaCitiCizilen(b, binalar, kareler)]));
  if ([...citler.values()].some((c) => c.length)) {
    const ulasHesap = () => ilkUlasilan(kapaliKume(binalar, (b) => citler.get(b.tur) ?? []));
    const citsiz = ilkUlasilan(kapaliKume(binalar, () => []));
    const varilir = (u: Uint8Array, b: BinaYeri) => { const k = varisKaresi(b); return haritadaMi(k.x, k.z) && !!u[kix(k.x, k.z)]; };
    for (let tur = 0; tur < binalar.length + 2; tur++) {
      const u0 = ulasHesap();
      const kotu = binalar.filter((b) => !varilir(u0, b) && varilir(citsiz, b));
      if (!kotu.length) break;
      let degisti = false;
      for (const b of kotu) if (citler.get(b.tur)?.length) { citler.set(b.tur, []); degisti = true; }
      if (degisti) continue;
      // Kendi çiti yok (ağıl) ya da kalkmış: yolu kesen öbür çiti ara.
      for (const c of binalar) {
        const yedek = citler.get(c.tur) ?? [];
        if (!yedek.length) continue;
        citler.set(c.tur, []);
        const u = ulasHesap();
        if (kotu.every((b) => varilir(u, b))) { degisti = true; break; }
        citler.set(c.tur, yedek);
      }
      if (!degisti) { for (const b of binalar) citler.set(b.tur, []); break; }
    }
  }
  CIT_ONB = { anahtar, citler };
  return citler;
}
/** Binanın çiti çiziliyor mu (eski kayıtta kalkmış olabilir: `binaCitleri`). */
export const binaCitiCiziliMi = (d: Pick<CiftlikDurum, "binalar" | "kareler">, tur: BinaTur) => !!binaCitleri(d.binalar, d.kareler).get(tur)?.length;

const icinde = (b: BinaYeri, k: Kare) => { const t = binaBoyu(b.tur, b.kademe, b.yon); return k.x >= b.x && k.x < b.x + t.en && k.z >= b.z && k.z < b.z + t.boy; };
/** Bu kare bir binanın altında mı (tarla, fıskiye ve ot oraya konmaz). Büyüyen binanın ayrılmış yeni alanı da sayılır. */
export const binaKaresiMi = (d: CiftlikDurum, x: number, z: number) => d.binalar.some((b) => icinde(yerBinasi(b), { x, z })) || yapiKaresiMi(d, x, z);
/**
 * 🐾 Bu kare kurulu bir binanın KAPI ÖNÜ BAHÇESİNDE mi (şerit, çiti ve giriş aralığı; hayvanların gezindiği yer; kullanıcı,
 * 23 Kasım 2026: *"oraya ekin ekilemeyeceğini gösteren bir şey yap"*). Orası yeni sürülmez, fıskiye konmaz, yabani çıkmaz;
 * sahne şeride çiğnenmiş toprak çizer. Ağılda yalnız kapı önü şeridi.
 */
export const binaOnKaresiMi = (d: CiftlikDurum, x: number, z: number) => d.binalar.some((b) => {
  const a = binaBahceAlani(b.tur, b.x, b.z, binaYerKademesi(b), b.yon);
  if (!(x >= a.x0 && x < a.x1 && z >= a.z0 && z < a.z1) || icinde(yerBinasi(b), { x, z })) return false;
  // Çiti çizilmeyen (eski kayıt) binada eski kural: yalnız şerit.
  const s = binaOnAlani(b.tur, b.x, b.z, binaYerKademesi(b), b.yon);
  return (x >= s.x0 && x < s.x1 && z >= s.z0 && z < s.z1) || binaCitiCiziliMi(d, b.tur);
});
/**
 * 🪚 KÜÇÜK YAPILAR (kuyu, ambar, civciv yuvası; kullanıcı, 24 Kasım 2026: *"carpenter yapsın, normal bina gibi; istediğimiz
 * yere koyabilelim; topraklı alanı kaldır"*). Her biri 2×2; `d.yapilar` indis → yapı, `d.yapiKonum` indis → sol üst köşe.
 * Konumu yazılmayan indis eski sabit yerindedir (`YAPI_YERLERI`: eski kayıtlar, botlar). Boş yer artık çizilmez.
 */
export const YAPI_BOY = 2;
export const yapiKonumu = (d: Pick<CiftlikDurum, "yapiKonum">, i: number): Kare => d.yapiKonum?.[String(i)] ?? YAPI_YERLERI[i] ?? YAPI_YERLERI[0];
/** Kurulu yapılar (indis, tür, sol üst köşe). */
export function kuruluYapilar(d: Pick<CiftlikDurum, "yapilar" | "yapiKonum">): Array<{ i: number; id: YapiId; x: number; z: number }> {
  return Object.entries(d.yapilar ?? {}).map(([i, id]) => ({ i: Number(i), id, ...yapiKonumu(d, Number(i)) }));
}
export const yapiKareleri = (x: number, z: number): Kare[] => [{ x, z }, { x: x + 1, z }, { x, z: z + 1 }, { x: x + 1, z: z + 1 }];
/** Yapının önü (güneyi, 2 kare): çocuk oradan kullanır. */
export const yapiOnKareleri = (x: number, z: number): Kare[] => [{ x, z: z + YAPI_BOY }, { x: x + 1, z: z + YAPI_BOY }];
/** Kare kurulu bir yapının altında mı. */
export const yapiKaresiMi = (d: Pick<CiftlikDurum, "yapilar" | "yapiKonum">, x: number, z: number) =>
  !!d.yapilar && kuruluYapilar(d).some((y) => x >= y.x && x < y.x + YAPI_BOY && z >= y.z && z < y.z + YAPI_BOY);
/** Boş yapı indisi (en çok `YAPI_YERLERI` kadar yapı); yoksa -1. */
export const bosYapiIndisi = (d: Pick<CiftlikDurum, "yapilar">) => YAPI_YERLERI.findIndex((_y, i) => !d.yapilar?.[String(i)]);
/** Eski sabit yapı yerlerinin kutusu (orası serbest bölge değil ama yapıya açık). */
const eskiYapiAlaniMi = (x: number, z: number) => YAPI_YERLERI.some((y) => x >= y.x - 1 && x <= y.x + 2 && z >= y.z - 1 && z <= y.z + 3);
/** Kurulu yapıların kareleri (`kix`). */
function yapiKapali(d: CiftlikDurum): Set<number> {
  const s = new Set<number>();
  for (const y of kuruluYapilar(d)) for (const k of yapiKareleri(y.x, y.z)) if (haritadaMi(k.x, k.z)) s.add(kix(k.x, k.z));
  return s;
}
/**
 * Yapı buraya kurulabilir mi (null = uygun; x, z sol üst köşe). 2×2 alan serbest bölgede (ya da eski yapı yerinde), ilk
 * haritada yürünür, tüccarın ve evin önünde değil; önü (2 kare) yürünür. Tarla yok ("tarla"); binanın alanına, bahçesine
 * ve öbür yapılara en az 1 kare uzak, çok büyük engelsiz ("bina"); önüne varılır ve önceden varılan hiçbir kareyi kapatmaz
 * ("bolge"/"bina"); alanda ve önünde yabani yok ("yabani").
 */
export function yapiYeriUygunMu(d: CiftlikDurum, x: number, z: number): BinaYerNedeni | null {
  if (!Number.isInteger(x) || !Number.isInteger(z)) return "bolge";
  const kare = yapiKareleri(x, z), on = yapiOnKareleri(x, z), hepsi = [...kare, ...on];
  if (!hepsi.every((k) => haritadaMi(k.x, k.z))) return "bolge";
  if (!kare.every((k) => (serbestBolgedeMi(k.x, k.z) || eskiYapiAlaniMi(k.x, k.z)) && ilkYurunurMu(k.x, k.z) && !tuccarAlanindaMi(k.x, k.z) && !evYasakKaresiMi(k.x, k.z))) return "bolge";
  if (!on.every((k) => ilkYurunurMu(k.x, k.z) && !evYasakKaresiMi(k.x, k.z))) return "bolge";
  if (hepsi.some((k) => tarlaMi(d.kareler, k.x, k.z))) return "tarla";
  const binaAlan = new Set<number>();
  for (const b of d.binalar) for (const k of binaYerAlani(b)) binaAlan.add(kix(k.x, k.z));
  for (let zz = z - 1; zz <= z + YAPI_BOY; zz++) for (let xx = x - 1; xx <= x + YAPI_BOY; xx++) if (binaAlan.has(kix(xx, zz))) return "bina";
  if (on.some((k) => binaAlan.has(kix(k.x, k.z)))) return "bina";
  for (const y of kuruluYapilar(d)) {
    if (x < y.x + YAPI_BOY + 1 && y.x < x + YAPI_BOY + 1 && z < y.z + YAPI_BOY + 1 && y.z < z + YAPI_BOY + 1) return "bina";
    if (yapiOnKareleri(y.x, y.z).some((k) => k.x >= x && k.x < x + YAPI_BOY && k.z >= z && k.z < z + YAPI_BOY)) return "bina";
  }
  if (hepsi.some((k) => devEngelVarMi(d, k.x, k.z))) return "bina";
  // Cep: önceden varılan kareler yapıdan sonra da varılır; yapının önüne varılır.
  const kapali = kapaliKume(d.binalar.map(yerBinasi));
  for (const i of yapiKapali(d)) kapali.add(i);
  for (const e of aktifDevEngeller(d)) for (const k of devEngelKareleri(e)) if (haritadaMi(k.x, k.z)) kapali.add(kix(k.x, k.z));
  const u0 = ilkUlasilan(kapali), yeni = new Set(kapali), benim = new Set(kare.map((k) => kix(k.x, k.z)));
  for (const i of benim) yeni.add(i);
  const u1 = ilkUlasilan(yeni);
  if (!on.some((k) => u1[kix(k.x, k.z)])) return "bolge";
  for (let i = 0; i < u0.length; i++) if (u0[i] && !u1[i] && !benim.has(i)) return "bina";
  if (yabaniEngelAcik && hepsi.some((k) => yabaniSimdi(d, k.x, k.z) !== null)) return "yabani";
  return null;
}
/** Noktaya en yakın uygun yapı yeri (ortasının uzaklığı); yoksa null. */
export function yapiYeriBul(d: CiftlikDurum, yakinX: number, yakinZ: number): Kare | null {
  const aday: Array<Kare & { u: number }> = [];
  for (let z = 0; z + YAPI_BOY < D; z++) for (let x = 0; x + YAPI_BOY <= W; x++) aday.push({ x, z, u: (x + 1 - yakinX) ** 2 + (z + 1 - yakinZ) ** 2 });
  aday.sort((a, b) => a.u - b.u || a.z - b.z || a.x - b.x);
  for (const k of aday) if (!yapiYeriUygunMu(d, k.x, k.z)) return { x: k.x, z: k.z };
  return null;
}
/** Binanın altı ya da kapı önü (yabani örtülür, gece ot yazılmaz). */
export const binaAltiVeyaOnuMu = (d: CiftlikDurum, x: number, z: number) => binaKaresiMi(d, x, z) || binaOnKaresiMi(d, x, z);
/** Karenin üstündeki bina. */
export const karedekiBina = (d: CiftlikDurum, x: number, z: number) => d.binalar.find((b) => icinde(b, { x, z }));

/** "yabani": alanda (bina, kapı önü, bahçe çiti, giriş) çalı, taş, kütük ya da kaya var — önce çocuk temizler. */
export type BinaYerNedeni = "bolge" | "tarla" | "bina" | "yabani";
/**
 * 🌿 YABANİ ENGELDİR (kullanıcı, 24 Kasım 2026: *"çalılar inşaat yaparak gidiyor ama odun ve taş kazandırmıyor; ben öyle bir
 * şey istemiyorum, onları kendimiz kıralım; boşluk olursa oraya yapılabilsin"*). Oyuncunun kurduğu, taşıdığı, büyüttüğü bina
 * yabaninin üstüne konmaz. Deneme senaryoları, botlar ve eski kayıt doğrulaması (`binaHazirla`, `binalarDogrula`) bu kuralı
 * `yabaniEngelsiz` ile atlar (bedelsiz yerleştirme alanı temizler, kayıttaki bina yerinden kaymaz).
 */
let yabaniEngelAcik = true;
/** Bekçiler için: yabaniyle ilgisi olmayan bina testleri kuralı kapatır (dosya başına; `beforeEach`). */
export function yabaniEngelAyarla(acik: boolean) { yabaniEngelAcik = acik; }
export function yabaniEngelsiz<T>(f: () => T): T {
  const once = yabaniEngelAcik;
  yabaniEngelAcik = false;
  try { return f(); } finally { yabaniEngelAcik = once; }
}
/** Yer kurallarında sayılacak kademe: yazılmadıysa kurulu binanınki (taşırken, gölgede), bina yoksa 1 (yeni kurulum). */
const yerKademesi = (d: CiftlikDurum, tur: BinaTur, kademe?: number) => kademe ?? binaAl(d, tur)?.kademe ?? 1;
/** Yer kurallarında sayılacak yön: yazılmadıysa kurulu binanınki, bina yoksa 0 (güney). */
const yerYonu = (d: CiftlikDurum, tur: BinaTur, yon?: BinaYon): BinaYon => yonOku(yon ?? binaAl(d, tur)?.yon);
/**
 * 🛒 Gezgin Tüccar'ın arabası (`TUCCAR_YERI` 23.5, 15.5; araba x≈22.5-24.6, z≈13.5-14.7) ve önündeki düğme yeri: kareler
 * x 21..25, z 13..16 (uçlar dahil). Yalnız BİNA için yasak; tarla kuralı değişmez (bölge orayı kapsar: eski kayıtlar).
 */
export const TUCCAR_ALANI = { x0: Math.floor(TUCCAR_YERI.x) - 2, x1: Math.floor(TUCCAR_YERI.x) + 2, z0: Math.floor(TUCCAR_YERI.z) - 2, z1: Math.floor(TUCCAR_YERI.z) + 1 };
export const tuccarAlanindaMi = (x: number, z: number) => x >= TUCCAR_ALANI.x0 && x <= TUCCAR_ALANI.x1 && z >= TUCCAR_ALANI.z0 && z <= TUCCAR_ALANI.z1;
/**
 * 🏠 Evin önündeki sabit yerler: kapı ve önü, sabahın doğma yeri, sandık, pano, ocak, Çiftçi'nin durduğu kare. Hiçbir
 * binanın alanı ya da kapı önü şeridi buralara giremez (denetçi, 23 Kasım 2026: kuzeye bakan kümes evin güneyinde şeridini
 * evin kapısına seriyordu). Yalnız YENİ kurma/taşımada bakılır (`seritTarla`); eski kayıt yerinden oynamaz.
 */
export const EV_YASAK_KARELERI: ReadonlyArray<Kare> = [
  NOKTALAR.kapi, { x: NOKTALAR.kapi.x, z: NOKTALAR.kapi.z + 1 },
  { x: Math.floor(NOKTALAR.baslangic.x), z: Math.floor(NOKTALAR.baslangic.z) },
  NOKTALAR.sandik, NOKTALAR.pano, NOKTALAR.ocak,
  { x: Math.floor(NOKTALAR.ciftci.x), z: Math.floor(NOKTALAR.ciftci.z) },
];
export const evYasakKaresiMi = (x: number, z: number) => EV_YASAK_KARELERI.some((k) => k.x === x && k.z === z);
/** İki bina arasında bırakılacak en az boşluk (kare). */
export const BINA_BOSLUK = 1;
/**
 * Bu yere kurulabilir mi (null = uygun). `tasinan`: taşınan bina kendisiyle çakışmaz.
 *  · "bolge": her kare serbest bölgede olmalı (yollar, evin ve dükkânın önü, Doğu Adası, ağaçlar dışarıda kalır); kapının
 *    dışındaki kare yürünür olmalı (gölcük, ağaç ya da kaya kapıyı kapatmasın: `ciftlikBinaYer.test.ts`).
 *    Gezgin Tüccar'ın arabası ve önü (`TUCCAR_ALANI`) de dışarıda: tüccar günü araba binanın içinde kalıyordu.
 *  · "tarla": karelerde `d.kareler` girdisi (sürülü, ekili, fıskiye) olmamalı. Yabani (ot, çalı, taş, küçük kütük/kaya)
 *    ENGEL DEĞİL: bina kurulmaya başlayınca (taşınınca, büyümeye başlayınca) alanındakini TEMİZLER (`binaYerTemizle`).
 *    BÜYÜK ve DEV kütük/kaya da engel değil ama temizlenmez, yalnız ÖRTÜLÜR (bina taşınınca yerinde görünür).
 *  · "bina": başka binayla arada en az `BINA_BOSLUK` kare olmalı; hiçbir binanın kapı önü şeridi başka binaya değmemeli.
 *    Yeni yerde (`seritTarla`) şeridin her karesi ilk haritada yürünür olmalı; bina ve şerit `EV_YASAK_KARELERI`ne girmez.
 *  · 🪵 Bahçe (kümes, ahır, at ahırı; yalnız yeni yerde): çit `citKonurMu` karelerinde (yol, ev önü, gölet kıyısı değil)
 *    ve tarlasız ("tarla"), giriş aralığı ve önü yürünür, aralığın önüne başlangıçtan varılır ("bolge"); iki binanın
 *    bahçeleri ve binaları birbirine girmez, aralığın önü başka binanın altında ya da çitinde olmaz, yeni bina öbür
 *    bahçelerin girişine giden yolu kesmez ("bina").
 * `kademe`: alanı hangi kademeye göre (`binaBoyu`); yazılmazsa kurulu binanınki, bina yoksa 1 (`yerKademesi`).
 * `yon`: kapının yönü (alan, kapı ve ön şerit onunla döner); yazılmazsa kurulu binanınki, bina yoksa güney (`yerYonu`).
 */
export function binaYeriUygunMu(d: CiftlikDurum, tur: BinaTur, x: number, z: number, tasinan?: BinaTur, seritTarla = true, kademe?: number, yon?: BinaYon): BinaYerNedeni | null {
  if (!Number.isInteger(x) || !Number.isInteger(z)) return "bolge";
  const kd = yerKademesi(d, tur, kademe), yn = yerYonu(d, tur, yon), ben: BinaYeri = { tur, x, z, kademe: kd, yon: yn };
  const kareler = binaKareleri(tur, x, z, kd, yn);
  if (!kareler.every((k) => serbestBolgedeMi(k.x, k.z) && !tuccarAlanindaMi(k.x, k.z))) return "bolge";
  const kapi = binaKapisi(tur, x, z, kd, yn), f = yonOnu(yn);
  if (!ilkYurunurMu(kapi.x + f.x, kapi.z + f.z)) return "bolge";
  if (kareler.some((k) => d.kareler[`${k.x},${k.z}`])) return "tarla";
  const onum = binaOnSeridi(tur, x, z, kd, yn);
  if (!onum.every((k) => haritadaMi(k.x, k.z))) return "bina";
  // 🐾 Kapı önü (hayvan yeri) tarla olamaz: orada sürülü/ekili kare varsa kurulmaz. Eski kayıt doğrulanırken bakılmaz
  // (`binalarDogrula`: kurulu bina yerinden oynamasın; oradaki ekin hasat edilir, yeniden sürülmez).
  if (seritTarla && onum.some((k) => { const c = d.kareler[`${k.x},${k.z}`]; return c && (c.surulu || c.ekin || c.fiskiye); })) return "tarla";
  // 🌳 Yeni yerde şerit haritanın sabit engeline (çalı, kaya, kütük, su) basmaz, evin önündeki yerlere (`EV_YASAK_KARELERI`)
  // ne bina ne şerit girer (denetçi, 23 Kasım 2026). Eski kayıt doğrulanırken bakılmaz: kurulu bina kaymasın.
  if (seritTarla && (onum.some((k) => !ilkYurunurMu(k.x, k.z) || evYasakKaresiMi(k.x, k.z)) || kareler.some((k) => evYasakKaresiMi(k.x, k.z)))) return "bina";
  // 🪵 Bahçe çiti (yeni yerde): çit serbest bölgede, yürünür ilk haritada, tarlasız; giriş aralığı şerit gibi; aralığın
  // önü yürünür. Eski kayıt doğrulanırken bakılmaz: çit oraya çizilmez (`binaCitiCizilen`), bina kaymaz.
  const cit = seritTarla ? binaCitKareleri(ben) : [], giris = seritTarla ? binaCitGirisi(ben) : [];
  const girisOnu = bahceliMi(tur) ? binaGirisOnu(ben) : null;
  // Öbür binaların ÇİZİLEN çitleri (eski kayıtta kalkmış çit dolu sayılmaz: büyüyen ağıl ona takılmasın).
  const cizilen = seritTarla ? binaCitleri(d.binalar, d.kareler) : null;
  const t = binaBoyu(tur, kd, yn);
  for (const b of d.binalar) {
    if (b.tur === tasinan || b.tur === tur) continue;
    // 🔨 Büyüyen binanın yeni alanı ve yeni kapı önü yapım boyunca ayrılmıştır.
    const o = yerBinasi(b), u = binaBoyu(o.tur, o.kademe, o.yon);
    const arali = x < o.x + u.en + BINA_BOSLUK && o.x < x + t.en + BINA_BOSLUK && z < o.z + u.boy + BINA_BOSLUK && o.z < z + t.boy + BINA_BOSLUK;
    if (arali) return "bina";
    if (onum.some((k) => icinde(o, k))) return "bina";
    if (binaOnSeridi(o.tur, o.x, o.z, o.kademe, o.yon).some((k) => icinde(ben, k))) return "bina";
    if (!seritTarla) continue;
    // 🪵 İki bahçe (şerit + çit + aralık) birbirine ve öbür binaya girmez; giriş aralığının önü başka binanın alanında olmaz.
    const benim = binaBahceAlani(tur, x, z, kd, yn), onun = binaBahceAlani(o.tur, o.x, o.z, o.kademe, o.yon);
    const oCit = cizilen?.get(o.tur) ?? [], oCizili = oCit.length > 0;
    const oParca = (xx: number, zz: number) => {
      const p = bahceParcasi(o, xx, zz);
      if (p === "cit") return oCit.some((q) => q.x === xx && q.z === zz) ? p : null;
      return p === "giris" && !oCizili ? null : p;
    };
    const alandaMi = (a: Alan, k: Kare) => k.x >= a.x0 && k.x < a.x1 && k.z >= a.z0 && k.z < a.z1;
    // Kutular binanın kendi alanıyla birleşir (ağılın bahçesi yalnız şerit: çit ağılın gövdesine düşerse de yakalansın).
    const birles = (a: Alan, bx: number, bz: number, bt: { en: number; boy: number }): Alan => ({ x0: Math.min(a.x0, bx), z0: Math.min(a.z0, bz), x1: Math.max(a.x1, bx + bt.en), z1: Math.max(a.z1, bz + bt.boy) });
    const bk = birles(benim, x, z, t), ok = birles(onun, o.x, o.z, u);
    const kesisir = bk.x0 < ok.x1 && ok.x0 < bk.x1 && bk.z0 < ok.z1 && ok.z0 < bk.z1;
    if (kesisir) {
      // Kutular kesişiyor: kare kare bak (binaların kendi kareleri kutunun içinde ama bahçe değil).
      for (let zz = Math.max(bk.z0, ok.z0); zz < Math.min(bk.z1, ok.z1); zz++) for (let xx = Math.max(bk.x0, ok.x0); xx < Math.min(bk.x1, ok.x1); xx++) {
        const k = { x: xx, z: zz };
        if ((icinde(ben, k) || bahceParcasi(ben, xx, zz)) && (icinde(o, k) || oParca(xx, zz))) return "bina";
      }
    }
    if (girisOnu && (icinde(o, girisOnu) || (alandaMi(onun, girisOnu) && oParca(girisOnu.x, girisOnu.z) === "cit"))) return "bina";
    if (bahceliMi(o.tur) && oCizili) {
      const og = binaGirisOnu(o);
      if (icinde(ben, og) || (alandaMi(benim, og) && bahceParcasi(ben, og.x, og.z) === "cit")) return "bina";
    }
  }
  if (seritTarla) {
    if ([...cit, ...giris].some((k) => tarlaMi(d.kareler, k.x, k.z))) return "tarla";
    // 🪨 Yeni yerde bina, şerit, çit, giriş ve girişin önü çok büyük engele (`_ciftlikDevEngel.ts`) basmaz: onu Çiftçi kaldırır.
    if ([...kareler, ...onum, ...cit, ...giris, ...(girisOnu ? [girisOnu] : [])].some((k) => devEngelVarMi(d, k.x, k.z))) return "bina";
    if (!cit.every((k) => citYeriMi(k.x, k.z))) return "bolge";
    if (!giris.every((k) => ilkYurunurMu(k.x, k.z) && !evYasakKaresiMi(k.x, k.z))) return "bolge";
    if (girisOnu && !ilkYurunurMu(girisOnu.x, girisOnu.z)) return "bolge";
    // 🪵 Ulaşılabilirlik: giriş aralığının önüne başlangıçtan yürünür (çit ağaçla, suyla, başka binayla bir cep kapatmasın);
    // yeni bina öbür bahçelerin girişini de kesmez (önceden varılıyorsa yine varılır).
    // Ağıl da sayılır (denetçi, 24 Kasım 2026): yeni bahçe ağılın kapısının dışını kesmesin; ağıl kurulurken kendi kapısının
    // dışına varılmalı.
    const obur = d.binalar.filter((b) => b.tur !== tasinan && b.tur !== tur).map(yerBinasi);
    const ocit = (b: BinaYeri) => (b.tur === tur ? binaCitKareleri(ben) : cizilen?.get(b.tur) ?? []);
    // 🪨 Çok büyük engeller (`_ciftlikDevEngel.ts`) varış hesabında kapalı sayılır; yalnız yeni yerin (bahçesiyle) 3 kare
    // yakınındaki engel varsa bakılır (uzaktaki engel bu binayla cep kapatamaz; tarama ucuz kalsın).
    const ba = binaBahceAlani(tur, x, z, kd, yn), bx0 = Math.min(ba.x0, x) - 3, bz0 = Math.min(ba.z0, z) - 3, bx1 = Math.max(ba.x1, x + t.en) + 3, bz1 = Math.max(ba.z1, z + t.boy) + 3;
    const yakinDev = aktifDevEngeller(d).filter((e) => e.x < bx1 && bx0 < e.x + e.en && e.z < bz1 && bz0 < e.z + e.boy);
    const dev = new Set(yakinDev.flatMap((e) => devEngelKareleri(e).map((k) => kix(k.x, k.z))));
    const yapiK = yapiKapali(d);
    const ile = (s: Set<number>) => { for (const i of dev) s.add(i); for (const i of yapiK) s.add(i); return s; };
    if (bahceliMi(tur) || obur.some((o) => bahceliMi(o.tur))) {
      const ulas = ilkUlasilan(ile(kapaliKume([...obur, ben], ocit)));
      const benimVaris = binaGirisOnu(ben);
      if (!ulas[kix(benimVaris.x, benimVaris.z)]) return "bolge";
      const kesilen = obur.map(varisKaresi).filter((g) => haritadaMi(g.x, g.z) && !ulas[kix(g.x, g.z)]);
      if (kesilen.length) {
        const once = ilkUlasilan(ile(kapaliKume(obur, ocit)));
        if (kesilen.some((g) => once[kix(g.x, g.z)])) return "bina";
      }
    }
    // 🪨 Yeni bina ya da çiti çok büyük bir engelle birlikte CEP kapatmasın (denetçi, 24 Kasım 2026): engelsiz varılan
    // (engelin kendisi dışında) her kare engelle de varılmalı. Yoksa muafiyet engelin içinden geçemez, cep kalırdı.
    if (dev.size) {
      const kapali = kapaliKume([...obur, ben], ocit);
      const u0 = ilkUlasilan(kapali), uE = ilkUlasilan(ile(new Set(kapali)));
      for (let i = 0; i < u0.length; i++) if (u0[i] && !uE[i] && !dev.has(i)) return "bina";
    }
    // 🪚 Küçük yapılar (kuyu, ambar, yuva): bina, şerit, çit, giriş ve girişin önü onlara ve 1 kare çevrelerine değmez.
    const yk = kuruluYapilar(d);
    if (yk.length && [...kareler, ...onum, ...cit, ...giris, ...(girisOnu ? [girisOnu] : [])].some((k) => yk.some((y) => k.x >= y.x - 1 && k.x <= y.x + YAPI_BOY && k.z >= y.z - 1 && k.z <= y.z + YAPI_BOY))) return "bina";
    // 🌿 En son: alanda yabani varsa (her boy) kurulmaz — öteki nedenler önce söylenir.
    if (yabaniEngelAcik && [...kareler, ...onum, ...cit, ...giris].some((k) => yabaniSimdi(d, k.x, k.z) !== null)) return "yabani";
  }
  return null;
}

/**
 * Verilen noktaya (dünya koordinatı) en yakın uygun yer: binanın ortasının noktaya uzaklığı, eşitlikte z, sonra x
 * (sabit sıra). Oyunun ilk gölgesi, botlar ve deneme senaryoları kullanır. İlk çapa yerine (`ILK_TARLA_YERI`, 3×3) ve
 * çevresindeki bir kareye kurmaz (orası ilk günün tarla dersi); çocuk elle oraya da kurabilir. Yer yoksa null.
 * `kademe`: `binaYeriUygunMu`daki gibi (yazılmazsa kurulu binanınki, yoksa 1).
 * 🧭 Yön: önce `yon` (yazılmazsa kurulu binanınki, bina yoksa GÜNEY: bugünkü davranış) bütün haritada denenir; hiç yer
 * yoksa sırayla öbür yönler. Dönen yerin `yon`u kurulacak yöndür.
 */
export function binaYeriBul(d: CiftlikDurum, tur: BinaTur, yakinX: number, yakinZ: number, tasinan?: BinaTur, kademe?: number, yon?: BinaYon): (Kare & { yon: BinaYon }) | null {
  const kd = yerKademesi(d, tur, kademe), once = yerYonu(d, tur, yon);
  for (const yn of [once, ...BINA_YONLERI.filter((y) => y !== once)]) {
    const k = yondeYerBul(d, tur, yakinX, yakinZ, tasinan, kd, yn);
    if (k) return { ...k, yon: yn };
  }
  return null;
}
function yondeYerBul(d: CiftlikDurum, tur: BinaTur, yakinX: number, yakinZ: number, tasinan: BinaTur | undefined, kd: number, yn: BinaYon): Kare | null {
  const t = binaBoyu(tur, kd, yn);
  const I = ILK_TARLA_YERI;
  const ilkYer = (x: number, z: number) => x < I.x + 4 && I.x - 1 < x + t.en && z < I.z + 4 && I.z - 1 < z + t.boy;
  let en: Kare | null = null, enU = Infinity;
  for (let z = 0; z + t.boy <= D; z++) for (let x = 0; x + t.en <= W; x++) {
    const u = (x + t.en / 2 - yakinX) ** 2 + (z + t.boy / 2 - yakinZ) ** 2;
    if (u >= enU || ilkYer(x, z)) continue;      // tarama z, sonra x sırasıyla: eşitlikte ilk bulunan kalır
    if (binaYeriUygunMu(d, tur, x, z, tasinan, true, kd, yn)) continue;
    en = { x, z }; enU = u;
  }
  return en;
}

// ---- 👣 yerleştirme kipi (Çiftçi'den "Kur", Çiftçi ya da Marangoz'dan "Taşı") ------------------------------------
/**
 * Karakterin ÖNÜNDEKİ yer: bina, karakterin baktığı yöndeki ilk kareden başlar, o yöne uzanır ve karakterin hizasında
 * ortalanır. `bakis` sahnenin açısıdır: bakılan nokta (px + sin(bakis), pz + cos(bakis)); 0 güney (+z). Bakış dört
 * ana yöne yuvarlanır. `kademe`, `yon`: binanın alanı (`binaBoyu`; kapının yönünü çocuk ↻ ile seçer, yürümek çevirmez).
 */
export function binaOnYeri(tur: BinaTur, px: number, pz: number, bakis: number, kademe = 1, yon: BinaYon = 0): Kare {
  const t = binaBoyu(tur, kademe, yon), sx = Math.sin(bakis), sz = Math.cos(bakis);
  if (Math.abs(sz) >= Math.abs(sx)) {
    const fz = Math.floor(pz + Math.sign(sz) * 0.9);
    return { x: Math.floor(px) - ((t.en - 1) >> 1), z: sz > 0 ? fz : fz - t.boy + 1 };
  }
  const fx = Math.floor(px + Math.sign(sx) * 0.9);
  return { x: sx > 0 ? fx : fx - t.en + 1, z: Math.floor(pz) - ((t.boy - 1) >> 1) };
}
/** Dokunulan kareyi ortasına alan yer (çocuk gölgeyi ekrana dokunarak da taşır). */
export function binaDokunusYeri(tur: BinaTur, kx: number, kz: number, kademe = 1, yon: BinaYon = 0): Kare {
  const t = binaBoyu(tur, kademe, yon);
  return { x: kx - ((t.en - 1) >> 1), z: kz - ((t.boy - 1) >> 1) };
}
/** İlk gölge en çok bu kadar uzağa (blok) atlar; daha uzaktaki uygun yer yerine karakterin önü gösterilir (kırmızı). */
// ⚠️ 10'du: tüccar arabasının alanı yasaklanınca Çiftçi'nin önünden en yakın ağıl yeri 12 blok uzağa (evin batısı) düştü.
export const YERLESTIRME_ILK_UZAK = 13;
/**
 * Yerleştirme kipinin durumu: hangi bina, kurulacak mı taşınacak mı, gölgenin yeri, son "ön" yerinin imzası, alanın
 * kademesi (kurarken 1; taşırken binanın şimdiki kademesi: büyümüş ağıl büyük gölgeyle taşınır), kapının yönü (kurarken
 * güney, taşırken binanın şimdiki yönü; ↻ çevirir: `yerlestirmeCevir`).
 */
export interface BinaYerlestirme { tur: BinaTur; tasi: boolean; x: number; z: number; on: string; kademe: number; yon: BinaYon; /** 🪚 Küçük yapı kuruluyor (tur yer tutucu). */ yapi?: YapiId }
const onImza = (k: Kare) => `${k.x},${k.z}`;
/**
 * Kipi açar: gölge karakterin önüne en yakın UYGUN yere konur (`binaYeriBul`; `YERLESTIRME_ILK_UZAK`ten uzaksa önün
 * kendisi). Karakter yürüyüp önü değişince gölge önüne gelir (`yerlestirmeIzle`). `bakis`: karakterin sahne açısı.
 */
export function yerlestirmeBaslat(d: CiftlikDurum, tur: BinaTur, tasi: boolean, px: number, pz: number, bakis: number): BinaYerlestirme {
  const b = tasi ? binaAl(d, tur) : undefined;
  const kademe = b?.kademe ?? 1, yon = yonOku(b?.yon);
  const t = binaBoyu(tur, kademe, yon), on = binaOnYeri(tur, px, pz, bakis, kademe, yon);
  const cx = on.x + t.en / 2, cz = on.z + t.boy / 2;
  const y = binaYeriBul(d, tur, cx, cz, tasi ? tur : undefined, kademe, yon);
  const yb = y ? binaBoyu(tur, kademe, y.yon) : t;
  const yer = y && Math.hypot(y.x + yb.en / 2 - cx, y.z + yb.boy / 2 - cz) <= YERLESTIRME_ILK_UZAK ? y : { ...on, yon };
  return { tur, tasi, x: yer.x, z: yer.z, on: onImza(on), kademe, yon: yer.yon };
}
/** Karakterin önü değiştiyse gölge önüne kayar (true: yer değişti). Durup dönmeyen çocuğun gölgesi yerinde kalır. */
export function yerlestirmeIzle(y: BinaYerlestirme, px: number, pz: number, bakis: number): boolean {
  const on = binaOnYeri(y.tur, px, pz, bakis, y.kademe, y.yon), im = onImza(on);
  if (im === y.on) return false;
  y.on = im;
  if (y.x === on.x && y.z === on.z) return false;
  y.x = on.x; y.z = on.z;
  return true;
}
/** Gölge dokunulan kareye gider (önün imzası değişmez: çocuk yürüyene dek orada kalır). */
export function yerlestirmeDokun(y: BinaYerlestirme, kx: number, kz: number) {
  if (y.yapi) { y.x = kx; y.z = kz; return; }
  const k = binaDokunusYeri(y.tur, kx, kz, y.kademe, y.yon);
  y.x = k.x; y.z = k.z;
}
/**
 * Doğu/batıya bakan dikdörtgen binanın sol üst köşesinin kayması: çevirince alan aşağı yukarı yerinde döner ve dört ↻
 * sonra gölge tam başladığı yere gelir (kare binada kayma yok).
 */
function cevirKaymasi(tur: BinaTur, kademe: number, yon: BinaYon): Kare {
  if (!(yon & 1)) return { x: 0, z: 0 };
  const t = binaBoyu(tur, kademe), k = t.en - t.boy;
  return { x: Math.floor(k / 2), z: -Math.ceil(k / 2) };
}
/** ↻: gölgeyi yerinde 90° çevirir (ekranda saat yönü; `sonrakiYon`). Dikdörtgen binada en ile boy yer değiştirir. */
export function yerlestirmeCevir(y: BinaYerlestirme) {
  if (y.yapi) return;
  const yeni = sonrakiYon(y.yon), a = cevirKaymasi(y.tur, y.kademe, y.yon), b = cevirKaymasi(y.tur, y.kademe, yeni);
  y.x += b.x - a.x; y.z += b.z - a.z; y.yon = yeni;
}
/** Gölgenin yeri uygun mu (null: yeşil). Taşınan bina kendisiyle çakışmaz. */
export const yerlestirmeEngeli = (d: CiftlikDurum, y: BinaYerlestirme) => y.yapi ? yapiYeriUygunMu(d, y.x, y.z) : binaYeriUygunMu(d, y.tur, y.x, y.z, y.tasi ? y.tur : undefined, true, y.kademe, y.yon);
/**
 * "✅ Kur" / "✅ Buraya taşı": yeri ve (kurarken) bedeli O AN yeniden denetler. Döner: "tamam", "yer" (gölge kırmızı)
 * ya da bedel engeli (kurarken para/malzeme o arada harcandıysa).
 */
export function yerlestirmeBitir(d: CiftlikDurum, y: BinaYerlestirme): "tamam" | "yer" | Exclude<BinaEngel, null> {
  if (yerlestirmeEngeli(d, y)) return "yer";
  if (y.tasi) return binaTasi(d, y.tur, y.x, y.z, y.yon) ? "tamam" : "yok";
  const e = binaKurulurMu(d, y.tur);
  if (e) return e;
  return binaKur(d, y.tur, y.x, y.z, y.yon) ? "tamam" : "yer";
}

// ---- 💰 kur, büyüt, taşı --------------------------------------------------------------------------------------
/**
 * "yer": büyüyecek alan dolu (büyüyen ağılın yeni kareleri ya da kapı önü başka binaya, tarlaya, bölge dışına değiyor).
 * "yapim": yapımı sürüyor (bitmeden büyütülmez, taşınmaz).
 */
export type BinaEngel = null | "sahip" | "yok" | "tam" | "seviye" | "para" | "maden" | "yer" | "yapim";
const kademeEngeli = (d: CiftlikDurum, k: BinaKademe): BinaEngel =>
  seviyeOf(d.xp) < k.seviye ? "seviye" : d.altin < k.fiyat ? "para" : !bedelYeterMi(d, k.bedel) ? "maden" : null;
/** Kurulabilir mi (yer hariç): zaten var mı, seviye, altın, odun/taş/maden. */
export function binaKurulurMu(d: CiftlikDurum, tur: BinaTur): BinaEngel {
  if (binaVarMi(d, tur)) return "sahip";
  return kademeEngeli(d, BINALAR[tur].kademeler[0]);
}
/** Sonraki kademenin bedeli (en üstteyse ya da bina yoksa null). */
export function sonrakiKademe(d: CiftlikDurum, tur: BinaTur): BinaKademe | null {
  const b = binaAl(d, tur);
  return b ? BINALAR[tur].kademeler[b.kademe] ?? null : null;
}
/**
 * Büyütülebilir mi: "yok" (önce kur), "tam" (en üst kademe), seviye, altın, malzeme; bunlar tamamsa "yer": alanı büyüyen
 * binanın (ağıl) yeni alanı ve kapı önü, binanın kendisi sayılmadan, kurma kurallarına (`binaYeriUygunMu`) uymuyor.
 */
export function binaBuyutulurMu(d: CiftlikDurum, tur: BinaTur): BinaEngel {
  const b = binaAl(d, tur);
  if (!b) return "yok";
  if (b.yapim) return "yapim";
  const k = sonrakiKademe(d, tur);
  if (!k) return "tam";
  const e = kademeEngeli(d, k);
  if (e) return e;
  const simdi = binaBoyu(tur, b.kademe), sonra = binaBoyu(tur, b.kademe + 1);
  if ((simdi.en !== sonra.en || simdi.boy !== sonra.boy) && binaYeriUygunMu(d, tur, b.x, b.z, tur, true, b.kademe + 1)) return "yer";
  return null;
}
const say = (d: CiftlikDurum, s: string) => { d.sayac[s] = (d.sayac[s] ?? 0) + 1; };
/** Kayda yön yazar: güney (0) YAZILMAZ (eski kayıtla aynı biçim; yoksa 0 sayılır). */
function yonYaz(b: BinaKaydi, yon: BinaYon) {
  if (yon) b.yon = yon; else delete b.yon;
}
/**
 * 🌿 Binanın ALANI (yer kademesiyle: büyüyen binanın ayrılmış yeni alanı da): kendi kareleri, kapı önü şeridi, bahçe çiti
 * ve giriş aralığı. Kurulurken bu alandaki küçük yabani temizlenir (`binaYerTemizle`).
 */
export function binaYerAlani(b: BinaYeri): Kare[] {
  const y = yerBinasi(b), yn = yonOku(y.yon);
  return [...binaKareleri(y.tur, y.x, y.z, y.kademe, yn), ...binaOnSeridi(y.tur, y.x, y.z, y.kademe, yn), ...binaCitKareleri(y), ...binaCitGirisi(y)];
}
/**
 * 🌿 Binanın alanındaki küçük yabaniyi temizler (ödülsüz, sayaçsız; büyük/dev kütük-kaya kalır: `_ciftlikArazi.ts`).
 * Kur, taşı, büyütme başı, bedelsiz yerleştirme ve kayıt açılışı çağırır. Temizlenen kare sayısı.
 */
export function binaYerTemizle(d: CiftlikDurum, tur: BinaTur): number {
  const b = binaAl(d, tur);
  return b ? binaYeriniTemizle(d, binaYerAlani(b)) : 0;
}
/** Bedelsiz yerleştirir (göç, deneme senaryosu, bekçi): `gelisim`i eşitler. Sayaç ve XP yok. Alanın küçük yabanisi temizlenir. */
export function binaYerlestir(d: CiftlikDurum, tur: BinaTur, x: number, z: number, kademe: 1 | 2 | 3 = 1, yon: BinaYon = 0) {
  const b: BinaKaydi = { tur, x, z, kademe: Math.min(kademe, BINALAR[tur].kademeler.length) as 1 | 2 | 3 };
  yonYaz(b, yonOku(yon));
  d.binalar = [...d.binalar.filter((o) => o.tur !== tur), b];
  binaYerTemizle(d, tur);
  gelisimEsitle(d);
}
/** Evin kapısının önü: botlar ve deneme senaryoları binayı buraya en yakın uygun yere kurar (`binaYeriBul`). */
export const EV_ONU = { x: NOKTALAR.kapi.x + 0.5, z: NOKTALAR.kapi.z + 1.5 };
/**
 * Deneme ve bekçi için: bina yoksa evin önüne en yakın uygun yere bedelsiz yerleştirir, varsa kademesini en az `kademe`
 * yapar. Yer bulunamazsa false. 🔨 ANINDA kurar: yapım beklenmez; süren yapım da bitmiş sayılır (sayaç, XP yok).
 */
export function binaHazirla(d: CiftlikDurum, tur: BinaTur, kademe: 1 | 2 | 3 = 1): boolean {
  return yabaniEngelsiz(() => binaHazirlaIc(d, tur, kademe));
}
function binaHazirlaIc(d: CiftlikDurum, tur: BinaTur, kademe: 1 | 2 | 3): boolean {
  const b = binaAl(d, tur);
  if (b) {
    const k = Math.max(b.kademe, b.yapim?.kademe ?? 0, Math.min(kademe, BINALAR[tur].kademeler.length)) as 1 | 2 | 3;
    delete b.yapim;
    // Büyüyen ağıl yerine sığmıyorsa en yakın uygun yere taşınır (bedelsiz; önce kendi yönünde; yer yoksa kademe değişmez).
    if (k !== b.kademe && binaYeriUygunMu(d, tur, b.x, b.z, tur, true, k)) {
      const t = binaBoyu(tur, b.kademe, b.yon), y = binaYeriBul(d, tur, b.x + t.en / 2, b.z + t.boy / 2, tur, k);
      if (!y) return false;
      b.x = y.x; b.z = y.z; yonYaz(b, y.yon);
    }
    b.kademe = k; binaYerTemizle(d, tur); gelisimEsitle(d); return true;
  }
  const y = binaYeriBul(d, tur, EV_ONU.x, EV_ONU.z, undefined, kademe);
  if (!y) return false;
  binaYerlestir(d, tur, y.x, y.z, kademe, y.yon);
  return true;
}
/**
 * 🏗️ Kurmaya BAŞLAR (bedeli şimdi düşer): iskele kurulur, bina `YAPIM_GUNLERI[1]` gün sonra sabah biter
 * (`binaYapimBitir`). Sayaçlar ("onarAgil": eski "kümesi/ahırı onar" görevinin sayacı, görev kimlikleri DONMUŞTUR;
 * `bina:<tür>`) ve +10 XP BİTİNCE gelir: görevler bitmiş binayı sayar. Burada "binaBasla" sayılır. `yon`: kapının yönü.
 */
export function binaKur(d: CiftlikDurum, tur: BinaTur, x: number, z: number, yon: BinaYon = 0): boolean {
  const yn = yonOku(yon);
  if (binaKurulurMu(d, tur) || binaYeriUygunMu(d, tur, x, z, undefined, true, undefined, yn)) return false;
  const k = BINALAR[tur].kademeler[0];
  d.altin -= k.fiyat;
  bedelDus(d, k.bedel);
  const b: BinaKaydi = { tur, x, z, kademe: 1 };
  yonYaz(b, yn);
  b.yapim = { kademe: 1, bitisGun: d.gun + YAPIM_GUNLERI[1] };
  d.binalar = [...d.binalar, b];
  // 🌿 Alan temizlenmez: yabanili yere zaten kurulmaz (`binaYeriUygunMu` → "yabani").
  gelisimEsitle(d);
  say(d, "binaBasla");
  return true;
}
/**
 * ⬆️ Bir kademe büyütmeye BAŞLAR (bedel şimdi): bina yapım boyunca ESKİ kademesiyle çalışır, `YAPIM_GUNLERI[yeni]` gün sonra
 * sabah büyür. Görev sayacı "buyut" ve +15 XP bitince (`binaYapimBitir`).
 */
export function binaBuyut(d: CiftlikDurum, tur: BinaTur): boolean {
  if (binaBuyutulurMu(d, tur)) return false;
  const b = binaAl(d, tur)!, k = sonrakiKademe(d, tur)!;
  d.altin -= k.fiyat;
  bedelDus(d, k.bedel);
  const yeni = (b.kademe + 1) as 1 | 2 | 3;
  b.yapim = { kademe: yeni, bitisGun: d.gun + YAPIM_GUNLERI[yeni] };
  say(d, "binaBasla");
  return true;
}
/** Sabah biten yapım: hangi bina, kurulum mu büyütme mi, şimdiki kademesi. */
export interface BitenYapim { tur: BinaTur; kurulum: boolean; kademe: 1 | 2 | 3 }
/**
 * 🌅 Gün dönümünde (`gunuBitir`, yeni `d.gun` yazıldıktan sonra) ve kayıt açılırken: `bitisGun`'üne varan yapımlar biter.
 * Kurulum: "onarAgil", `bina:<tür>`, +10 XP. Büyütme: kademe artar (ağıl ayrılmış alanına büyür), "buyut", +15 XP.
 * `gelisim` eşitlenir. Bitenleri döndürür (sabah gösterisi kutlar).
 */
export function binaYapimBitir(d: CiftlikDurum): BitenYapim[] {
  const out: BitenYapim[] = [];
  for (const b of d.binalar) {
    if (!b.yapim || d.gun < b.yapim.bitisGun) continue;
    const kurulum = binaKurulumda(b);
    b.kademe = Math.min(BINALAR[b.tur].kademeler.length, Math.max(b.kademe, b.yapim.kademe)) as 1 | 2 | 3;
    delete b.yapim;
    if (kurulum) { say(d, "onarAgil"); say(d, `bina:${b.tur}`); xpEkle(d, 10); } else { say(d, "buyut"); xpEkle(d, 15); }
    out.push({ tur: b.tur, kurulum, kademe: b.kademe });
  }
  if (out.length) gelisimEsitle(d);
  return out;
}
/**
 * 🚚 Taşır (bedava; yer kuralları aynı, kendisiyle çakışmaz). `yon`: yeni kapı yönü (yazılmazsa şimdiki; çevirmek de bedava).
 * Yapımı süren bina taşınmaz.
 */
export function binaTasi(d: CiftlikDurum, tur: BinaTur, x: number, z: number, yon?: BinaYon): boolean {
  const b = binaAl(d, tur);
  const yn = yonOku(yon ?? b?.yon);
  if (!b || b.yapim || binaYeriUygunMu(d, tur, x, z, tur, true, undefined, yn)) return false;
  b.x = x; b.z = z; yonYaz(b, yn);
  gelisimEsitle(d);
  say(d, "binaTasi");
  return true;
}

// ---- 🔗 türetilen alanlar ---------------------------------------------------------------------------------------
/** `d.gelisim` binalardan yazılır: kümesin ve ahırın kademesi (yoksa 0). Kur/büyüt/taşı ve kayıt okuma sonrası. */
export function gelisimEsitle(d: CiftlikDurum) {
  d.gelisim = { kumes: binaKademe(d, "kumes"), ahir: binaKademe(d, "ahir") };
}
/**
 * Kayıttaki ham listeyi doğrular: geçersiz tür ya da sayı ve ikinci kopya düşer. Yeri artık uygun olmayan bina
 * (bölge dışı, başka binayla çakışan; ya da bina sonradan büyüdü: ağıl 4×4'ten 6×6'ya çıktı) DÜŞMEZ, eski yerine en
 * yakın uygun yere taşınır (çocuğun binası ve hayvanları kaybolmaz); yer hiç yoksa düşer. `kareler`: kayıttaki tarla.
 * 🐑 Ağıl kademeyle büyüdü (23 Kasım 2026): 6×6 iken kaydedilmiş 2-3. kademe ağıl büyük alanıyla denetlenir; sığmazsa
 * aynı yolla taşınır. Büyük alana hiç yer yoksa ama eski (1. kademe) alanı yerinde uyuyorsa yerinde KALIR (kaybolmaz;
 * o çok seyrek durumda büyük alan komşusuna değebilir). Altına düşen ekin, öbür binalarda olduğu gibi "tarla" sayılır.
 */
/**
 * 🔨 Kayıttaki yapım: geçerliyse (kurulum: kademe 1 ve kaydın kademesi 1; büyütme: kaydın kademesi + 1, en üstü aşmaz;
 * `bitisGun` sayı) döner, değilse null (bitmiş sayılır). `gun` verilirse bitiş en geç `gun + YAPIM_GUNLERI[kademe]`.
 */
function yapimOku(v: unknown, t: BinaTur, k: 1 | 2 | 3, gun?: number): BinaYapim | null {
  if (!v || typeof v !== "object") return null;
  const { kademe, bitisGun } = v as Record<string, unknown>;
  if (typeof bitisGun !== "number" || !Number.isFinite(bitisGun)) return null;
  const yk = Math.floor(Number(kademe));
  if (!((yk === 1 && k === 1) || (yk === k + 1 && yk <= BINALAR[t].kademeler.length))) return null;
  const y = yk as 1 | 2 | 3;
  const bitis = Math.floor(bitisGun);
  return { kademe: y, bitisGun: gun === undefined ? bitis : Math.min(bitis, gun + YAPIM_GUNLERI[y]) };
}
/** `gun`: kayıttaki gün (yapımın bitişi en geç o gün + süre; bozuk uzak gün kırpılır). */
export function binalarDogrula(ham: unknown, kareler: CiftlikDurum["kareler"] = {}, gun?: number): BinaKaydi[] {
  // 🌿 Kayıttaki bina yabani yüzünden kaymaz (yabani kuralı yalnız oyuncunun yeni yerleştirmesinde).
  return yabaniEngelsiz(() => binalarDogrulaIc(ham, kareler, gun));
}
function binalarDogrulaIc(ham: unknown, kareler: CiftlikDurum["kareler"], gun?: number): BinaKaydi[] {
  if (!Array.isArray(ham)) return [];
  const out: BinaKaydi[] = [];
  const kopya = { binalar: out, kareler } as unknown as CiftlikDurum;
  // 1) Geçerli kayıtlar (her türün kayıttaki İLKİ; ikinci kopya ve bozuklar düşer). `yk`: yer kurallarında sayılan kademe
  // (büyüyen binanın ayrılmış yeni alanı).
  const adaylar: Array<{ t: BinaTur; x: number; z: number; k: 1 | 2 | 3; y: BinaYon; i: number; yp: BinaYapim | null; yk: 1 | 2 | 3 }> = [];
  ham.forEach((h, i) => {
    if (!h || typeof h !== "object") return;
    const { tur, x, z, kademe, yon, yapim } = h as Record<string, unknown>;
    if (typeof tur !== "string" || !(BINA_SIRASI as readonly string[]).includes(tur)) return;
    const t = tur as BinaTur;
    if (adaylar.some((a) => a.t === t) || typeof x !== "number" || typeof z !== "number" || !Number.isFinite(x) || !Number.isFinite(z)) return;
    // 🧭 `yon` yoksa (çevirmeden önceki kayıt) ya da bozuksa güney. 🔨 `yapim` yoksa (eski kayıt) ya da bozuksa bitmiş.
    const k = Math.max(1, Math.min(BINALAR[t].kademeler.length, Math.floor(Number(kademe) || 1))) as 1 | 2 | 3;
    const yp = yapimOku(yapim, t, k, gun);
    adaylar.push({ t, x, z, k, y: yonOku(yon), i, yp, yk: Math.max(k, yp?.kademe ?? 0) as 1 | 2 | 3 });
  });
  const kaydi = (a: (typeof adaylar)[number], x: number, z: number, y: BinaYon): BinaKaydi => {
    const b: BinaKaydi = { tur: a.t, x, z, kademe: a.k };
    yonYaz(b, y);
    if (a.yp) b.yapim = { ...a.yp };
    return b;
  };
  // ⚠️ 2) ÖNCE yerinde uyanlar, SONRA taşınacaklar (denetçi, 23 Kasım 2026): kayıtta ağıl genelde at ahırından önce
  // gelir; sırayla denetlenince büyüyen ağıl yerinde kalır, çocuğun dokunmadığı komşu bina (ve atı) kayardı.
  const sira = new Map<BinaKaydi, number>(), tasinacak: typeof adaylar = [];
  for (const a of adaylar) {
    if (binaYeriUygunMu(kopya, a.t, a.x, a.z, undefined, false, a.yk, a.y)) { tasinacak.push(a); continue; }
    const kayit = kaydi(a, a.x, a.z, a.y);
    sira.set(kayit, a.i); out.push(kayit);
  }
  for (const a of tasinacak) {
    const boy = binaBoyu(a.t, a.yk, a.y);
    let yer: (Kare & { yon: BinaYon }) | null = binaYeriBul(kopya, a.t, a.x + boy.en / 2, a.z + boy.boy / 2, undefined, a.yk, a.y);
    if (!yer && a.yk > 1 && !binaYeriUygunMu(kopya, a.t, a.x, a.z, undefined, false, 1, a.y)) yer = { x: a.x, z: a.z, yon: a.y };
    // 🪵 Yer hiç yoksa bina DÜŞMEZ (denetçi, 24 Kasım 2026): eski yerinde kalır (çiti çizilmez: `binaCitleri`); hayvanları
    // ve atı kaybolmaz.
    if (!yer) yer = { x: a.x, z: a.z, yon: a.y };
    const kayit = kaydi(a, yer.x, yer.z, yer.yon);
    sira.set(kayit, a.i); out.push(kayit);
  }
  // Çıktı yine kayıttaki sırada.
  return out.sort((a, b) => sira.get(a)! - sira.get(b)!);
}

/** Dünya koordinatında dikdörtgen (kare (i, j) = [i, i+1] × [j, j+1]). */
export interface Alan { x0: number; z0: number; x1: number; z1: number }
/**
 * 🐾 Binanın hayvanlarının gezindiği alan (sahne kullanır):
 *  · kümes, ahır, at ahırı: kapının önündeki şerit (`binaOnAlani`; binadan 0,2 blok aralı),
 *  · ağıl: çitin İÇİ (çit kenar çizgisinde durur; çitten yarım kare içeride: 6×6 ağılda içi 4×4, 8×8'de 6×6 kare).
 * Ön şerit başka binaya değmez, kurulurken tarla olamaz (`binaYeriUygunMu`); kurulunca yabani örtülür (`binaOnKaresiMi`).
 */
export function binaGezinmeAlani(b: BinaYeri): Alan {
  const t = binaBoyu(b.tur, b.kademe, b.yon);
  if (BINALAR[b.tur].citli) return { x0: b.x + 0.5, z0: b.z + 0.5, x1: b.x + t.en - 0.5, z1: b.z + t.boy - 0.5 };
  const a = onYerel(b.tur, b.kademe);
  return yerelAlan(b, a.u0, a.v0 + 0.2, a.u1, a.v1);
}

/** Karenin merkezi alanın İÇİNDE mi (kenarda duran merkez sayılmaz). */
const merkezIcinde = (a: Alan, x: number, z: number) => x + 0.5 > a.x0 && x + 0.5 < a.x1 && z + 0.5 > a.z0 && z + 0.5 < a.z1;
/**
 * 🐾 Gezinme alanının kareleri (z, sonra x sırasıyla): merkezi alanın içinde ve `gecer` (yürünür) olanlar. Hayvanlar
 * bu karelerde doğar ve gezinir (sahne ve bekçi aynı işlevi çağırır). Boşsa çağıran `binaKapiOnu`na düşer.
 */
export function binaGezinmeKareleri(b: BinaYeri, gecer: (x: number, z: number) => boolean): Kare[] {
  const a = binaGezinmeAlani(b), out: Kare[] = [];
  for (let z = Math.floor(a.z0); z < Math.ceil(a.z1); z++) for (let x = Math.floor(a.x0); x < Math.ceil(a.x1); x++) {
    if (haritadaMi(x, z) && merkezIcinde(a, x, z) && gecer(x, z)) out.push({ x, z });
  }
  return out;
}
/**
 * Kapı karesinin ortasından kapının baktığı yöne `ileri` blok (eksi: içeri). Yayla dönüşü, sıkışan çocuk, deneme
 * senaryoları buradan konur.
 */
export function binaKapiNoktasi(b: BinaYeri, ileri: number): { x: number; z: number } {
  const t = binaBoyu(b.tur, b.kademe);
  return yerelNokta(b, ((t.en - 1) >> 1) + 0.5, t.boy - 0.5 + ileri);
}
/** Kapının önündeki nokta (dünya koordinatı): kümes/ahır/at ahırında kapının bir kare dışı, ağılda kapının bir kare içi. */
export function binaKapiOnu(b: BinaYeri): { x: number; z: number } {
  return binaKapiNoktasi(b, BINALAR[b.tur].citli ? -1 : 1);
}
/** Binanın alanı + kapının baktığı yandaki ilk sıra (kareler [x0, x1) × [z0, z1)): ara sahnede kimse buraya durmaz. */
export function binaVeKapiSirasi(b: BinaYeri): Alan {
  const t = binaBoyu(b.tur, b.kademe);
  return yerelAlan(b, 0, 0, t.en, t.boy + 1);
}

// ---- 🧱 bloklar ve engel ----------------------------------------------------------------------------------------
/** Dünya bloğu: x, y, z, blok türü (`BL`). */
export type BinaBlok = [number, number, number, number];
/**
 * Binanın dünyaya koyduğu bloklar (sahne Pıtırcık evleri gibi ÜSTE çizer; harita değişmez). Kapı `yon`un kenarında
 * (yoksa güneyde); aşağıdaki "güney/arka" güneye bakan binanındır, çevrilince bina bütünüyle döner.
 *  · Kümes: tahta duvar + kırmızı çatı · Ahır: ahır dokusu + gri arduvaz (kırmızı duvara kırmızı çatı tek kütle
 *    görünüyordu) · At ahırı: tahta + gri çatı (kümesten ayrışsın), güney yüzü AÇIK (arka sıra ve yanlar duvar, ön sıra çatının altında boş; ortada
 *    saman) · Ağıl: çit halkası + güneyde çit kapısı.
 */
export function binaBloklari(b: BinaYeri, cit: ReadonlyArray<Kare> = binaCitKareleri(b)): BinaBlok[] {
  // 🪵 Bahçe çiti (`cit`: çizilecek kareler; yazılmazsa hepsi, gölge böyle çizer; dünyada `binaCitiCizilen`).
  const tam = [...binaTamBloklari(b), ...kurulumCiti(b, cit).map((k): BinaBlok => [k.x, ZEMIN_Y, k.z, BL.CIT])];
  if (!binaKurulumda(b)) return tam;
  // 🔨 Kurulum sürerken YARIM DUVAR (iskele sahnede çizilir): yalnız zemin sırası, çatı yok; ağılın KENDİ çitinde (binanın
  // kendisi) bir dolu bir boş (kapısı henüz takılmadı). 🪵 BAHÇE çiti TAM (kullanıcı, 24 Kasım 2026: yarım çiti çocuk "bahçe
  // küçük kalmış" sanıyordu); yalnız iskelenin ve ustanın durduğu, binaya değen kareler boş (`kurulumCiti`). Büyütülen bina
  // eski kademesiyle tam durur.
  const bahceCiti = new Set(kurulumCiti(b, cit).map((k) => `${k.x},${k.z}`));
  return tam.filter(([x, y, z, bl]) => y === ZEMIN_Y && bl !== BL.SAMAN && bl !== BL.CIT_KAPI && (bl !== BL.CIT || bahceCiti.has(`${x},${z}`) || (x + z) % 2 === 0));
}
function binaTamBloklari(b: BinaYeri): BinaBlok[] {
  const yon = yonOku(b.yon), T = { ...BINALAR[b.tur], ...binaBoyu(b.tur, b.kademe, yon) };
  const kapi = binaKapisi(b.tur, b.x, b.z, b.kademe, yon);
  if (b.tur === "kumes" || b.tur === "ahir") {
    const duvar = b.tur === "kumes" ? BL.TAHTA : BL.AHIR;
    const out = kulubeBloklari(b.x, b.z, T.en, T.boy, duvar, b.tur === "kumes" ? BL.CATI : BL.CATI_GRI);
    // Kulübe kapıyı güneye koyar; çevrilmiş binada kapı bloğu kapının karesine taşınır.
    if (yon) for (let i = 0; i < out.length; i++) {
      const [x, y, z, bl] = out[i];
      if (y !== ZEMIN_Y) continue;
      if (bl === BL.KAPI) out[i] = [x, y, z, duvar];
      if (x === kapi.x && z === kapi.z) out[i] = [x, y, z, BL.KAPI];
    }
    return out;
  }
  const out: BinaBlok[] = [];
  if (T.citli) {
    for (let dz = 0; dz < T.boy; dz++) for (let dx = 0; dx < T.en; dx++) {
      if (dx > 0 && dx < T.en - 1 && dz > 0 && dz < T.boy - 1) continue;
      const x = b.x + dx, z = b.z + dz;
      out.push([x, ZEMIN_Y, z, x === kapi.x && z === kapi.z ? BL.CIT_KAPI : BL.CIT]);
    }
    return out;
  }
  // At ahırı (yerel çerçevede): arka sıra tam duvar, yanlar ortaya dek duvar, ön sıra açık; çatı hepsinin üstünde.
  const t = binaBoyu(b.tur, b.kademe);
  for (let dz = 0; dz < t.boy; dz++) for (let dx = 0; dx < t.en; dx++) {
    const { x, z } = yerelKare(b, dx, dz);
    const duvar = dz === 0 || ((dx === 0 || dx === t.en - 1) && dz < t.boy - 1);
    if (duvar) { out.push([x, ZEMIN_Y, z, BL.TAHTA]); out.push([x, ZEMIN_Y + 1, z, BL.TAHTA]); }
    out.push([x, ZEMIN_Y + 2, z, BL.CATI_GRI]);
  }
  const saman = yerelKare(b, (t.en - 1) >> 1, 1), tepe = yerelKare(b, t.en >> 1, t.boy >> 1);
  out.push([saman.x, ZEMIN_Y, saman.z, BL.SAMAN]);
  out.push([tepe.x, ZEMIN_Y + 3, tepe.z, BL.CATI_GRI]);
  return out;
}
/**
 * Yürünmez kareleri (`kix`): kümes, ahır ve at ahırının bütün kareleri; ağılda çit (kapı karesi AÇIK, içi yürünür).
 */
/**
 * 🔨 Kurulum sürerken binaya değen (8 komşu) çit kareleri dikilmez: iskele ve Marangoz'un yeri orada (denetçi, 24 Kasım
 * 2026: at ahırında iskele kalası çit hattına düşüyordu). Geri kalan bahçe çiti TAM dikili. Bitince tam çit.
 */
function kurulumCiti(b: BinaYeri, cit: ReadonlyArray<Kare>): ReadonlyArray<Kare> {
  if (!binaKurulumda(b)) return cit;
  const t = binaBoyu(b.tur, b.kademe, b.yon);
  return cit.filter((k) => !(k.x >= b.x - 1 && k.x <= b.x + t.en && k.z >= b.z - 1 && k.z <= b.z + t.boy));
}
export function binaKapaliKareleri(b: BinaYeri, cit: ReadonlyArray<Kare> = binaCitKareleri(b)): Kare[] {
  const yon = yonOku(b.yon), t = binaBoyu(b.tur, b.kademe, yon), kapi = binaKapisi(b.tur, b.x, b.z, b.kademe, yon);
  const kurulum = binaKurulumda(b);
  // 🪵 Bahçe çiti de yürünmez (giriş aralığı açık); kurulum sürerken de TAM (yalnız iskelenin, binaya değen kareler boş).
  const citKapali = kurulumCiti(b, cit);
  return [...binaKareleri(b.tur, b.x, b.z, b.kademe, yon).filter((k) => {
    if (!BINALAR[b.tur].citli) return true;
    const kenar = k.x === b.x || k.x === b.x + t.en - 1 || k.z === b.z || k.z === b.z + t.boy - 1;
    // 🔨 Kurulumu süren ağılda yalnız dikilmiş direkler kapalı (yarım çit: `binaBloklari`).
    return kenar && !(k.x === kapi.x && k.z === kapi.z) && (!kurulum || (k.x + k.z) % 2 === 0);
  }), ...citKapali];
}
/**
 * 🧑‍🌾 Yapım sürerken Çiftçi'nin gündüz durduğu yer (dünya) ve baktığı nokta: iskelenin DIŞINDA, kapının önünün bir köşesinde
 * (büyüyen binada yeni alanın dışında; kapının önünü, hayvanların yolunu kapatmaz). Sıra: kapının önünde sol köşe, sağ
 * köşe, binanın iki yanı; ilk yürünür nokta (`gecer`: dünya karesi). Hiçbiri yürünmezse kapının bir buçuk kare önü.
 */
export function binaUstaYeri(b: BinaYeri, gecer: (x: number, z: number) => boolean): { x: number; z: number; bakX: number; bakZ: number } {
  const yb = yerBinasi(b), t = binaBoyu(yb.tur, yb.kademe);
  const orta = yerelNokta(yb, t.en / 2, t.boy / 2);
  const aday: Array<[number, number]> = [[-0.7, t.boy + 0.6], [t.en + 0.7, t.boy + 0.6], [-0.7, t.boy / 2], [t.en + 0.7, t.boy / 2]];
  // 🪵 Bahçe çitinin hattına durmaz (kurulumda o kareler boş, ama bitince çit olur).
  const cit = new Set(binaCitKareleri(yb).map((k) => `${k.x},${k.z}`));
  for (const [u, v] of aday) {
    const p = yerelNokta(yb, u, v);
    if (cit.has(`${Math.floor(p.x)},${Math.floor(p.z)}`)) continue;
    if (haritadaMi(Math.floor(p.x), Math.floor(p.z)) && gecer(Math.floor(p.x), Math.floor(p.z))) return { ...p, bakX: orta.x, bakZ: orta.z };
  }
  const p = binaKapiNoktasi(yb, 1.5);
  return { ...p, bakX: orta.x, bakZ: orta.z };
}
/**
 * Harita yürünürlüğüne (`DinamikEngel.bina`) verilecek engel: kapalı kareler + bloklar ("x,y,z" → blok; kamera ışını).
 * `kareler`: durumun tarlası (eski kayıtta tarlaya düşen çit çizilmez: `binaCitiCizilen`).
 */
export function binaEngeli(binalar: ReadonlyArray<BinaYeri>, kareler: CiftlikDurum["kareler"] = {}): BinaEngeli {
  const kapali = new Set<number>(), bloklar = new Map<string, number>();
  const citler = binaCitleri(binalar, kareler);
  for (const b of binalar) {
    const cit = citler.get(b.tur) ?? [];
    for (const k of binaKapaliKareleri(b, cit)) if (haritadaMi(k.x, k.z)) kapali.add(kix(k.x, k.z));
    for (const [x, y, z, bl] of binaBloklari(b, cit)) bloklar.set(`${x},${y},${z}`, bl);
  }
  return { kapali, bloklar };
}
