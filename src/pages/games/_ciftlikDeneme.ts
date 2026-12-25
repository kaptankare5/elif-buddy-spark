// 🧪 Kelime Çiftliği — DENEME SENARYOLARI (saf kurallar; React/three yok).
//
// Kullanıcı isteği (Kasım 2026): "yapılan değişiklikleri deneyebileceğim bir şey yaz, gidip
// oyunu baştan sona oynamam zaman kaybı olur." Her senaryo oyunun DURUMUNU bir özelliğin
// tam eşiğine getirir (seviye, hayvan, gün, saat, hava, sepet…) ve karakterin nereye
// ışınlanıp hangi düğmeye basılacağını söyler; oyun kaydı yazar, sayfayı yeniler ve
// `adim`ı uygular. Yenileme BİLEREK: mevsim dokusu, hava, Pıtırcık evleri, keşifler,
// kaçan tavuklar, kargalar… hepsi açılışta kurulur; sahneyi yerinde "tazelemek" bunlardan
// birini kaçırırdı. Gerçek kayıt ilk senaryodan önce YEDEKLENİR (`DENEME_YEDEK_EK`).
//
// ⚠️ Menü veli kapısının arkasındadır ve oyun dışı hiçbir şeye (SRS, Pro, öteki oyunlar)
// dokunmaz. ⚠️ Her senaryonun vaadi `ciftlik.test.ts`te `kayitCoz(JSON.stringify(d))`
// üstünden sınanır: yeniden yüklenince okunan kayıtta koşul hâlâ tutmalı.
import { NOKTALAR, KOY_YOLU, KOY_TETIK_Z, GUNEY_YOLU, GUNEY_KAPISI, MEYVE_SLOTLARI, KOVAN_SLOTLARI, ILK_TARLA_YERI, ESKI_SON_Z, bolgeKareleri, ilkYurunurMu, serbestBolgedeMi, tohumluRastgele, type PitirId } from "./_ciftlikHarita";
import { KX, KZ } from "./_ciftlikKoyOlcek";
import { KOY_ANITLARI } from "./_ciftlikOnarim";
import { bekleyenDostSahneleri, dostSahneKimligi } from "./_ciftlikHikaye";
import { KOY, KOY_TEZGAHLARI, KOY_YOL_SATIRLARI, KOY_MADEN_ONU, KOY_MUZE_ONU, KOY_SANDIKLARI, komsuKapisi } from "./_ciftlikKoy";
import { KOY_KUTUKLERI } from "./_ciftlikKaynak";
import { IC_MEKANLAR, IC_SIRASI, icKapisi, type IcId } from "./_ciftlikIcMekan";
import { KISILER } from "./_ciftlikKisi";
import { eveYakinKareler, yabaniBoy, yabaniEngelMi, yabaniKaldir, yabaniSimdi, yabaniTur, yabaniVarMi, type YabaniTur } from "./_ciftlikArazi";
import { DEV_ENGELLER, DEV_ENGEL_TUR, aktifDevEngeller, devEngelBul } from "./_ciftlikDevEngel";
import {
  SEVIYE_XP, EKIN_SIRASI, YEMEKLER, PITIRLER, DOST_KALP, KALP_AZAMI, MEVSIMLER, seviyeOf, mevsimOf, mevsimGunu, senlikMi,
  GOREVLER, GOREV_OGRETICI, gorevKimligi, bitenGorevSayisi, siparisUret, buyukSiparisUret, gunlukKur, yeniDurum, capala, ek, sula, MEVSIM_GUN, kisHediyeKime, AGAC_BUYUME, HAYVANLAR, tarlaKareSayisi, tarlaSiniri,
  type CiftlikDurum, type HayvanTuru, type YemekId, type Mevsim,
} from "./_ciftlikMantik";
import { MAGARA_KAT, MAGARA_SEVIYE, KRISTALLER, CEVHERLER, katBicimi, katUret, type KatKalibi, type KazmaKademe } from "./_ciftlikMagara";
import { kopruSay } from "./_ciftlikMagaraCizim";
import { EV_ICI } from "./_ciftlikEv";
import {
  EV_ONU, HAYVAN_BINASI, YAPIM_GUNLERI, binaAl, binaBoyu, binaGirisOnu, binaHazirla, binaKapiNoktasi, binaKaresiMi, binaYeriBul, binaYerlestir, gelisimEsitle, yabaniEngelsiz,
  yerelNokta, yonOnu, yonAcisi, yonOku, type BinaTur, type BinaYeri, type BinaYon,
} from "./_ciftlikBina";
import { YAYLA_SEVIYE, SURU_AZAMI, KURT_SAAT, KURT_EHLI_YEM, kurtGecesiMi, kacanTavuklar } from "./_ciftlikCoban";
import { kargalar, KARGA_SAAT, elmaSoruluMu, bahceSoruluMu } from "./_ciftlikBahce";
import { SENLIK_OYUNLARI, TEZGAHLAR, KARDAN, KARDAN_GOSTERI, type SenlikOyunId } from "./_ciftlikSenlik";
import { ORMAN_KAPISI } from "./_ciftlikOrman";
import { ODA_SAYISI } from "./_ciftlikBulmaca";
import { MASKE_SEVIYE } from "./_ciftlikMercan";
import { DOGUM_GUNLERI, TUCCAR_YERI, TUCCAR_GUNLERI, DENIZANASI_GUNU, DENIZANASI_SAAT, DERBI_GUNU } from "./_ciftlikTakvim";
import { ETKINLIKLER, ETKINLIK_GUNU, ETKINLIK_SAAT, ETKINLIK_SAYI } from "./_ciftlikEtkinlik";
import type { OyunModu } from "./_ciftlikMod";

/** 🧭 `binaYon` denemesinde her binanın kapı yönü (vaat bekçisi de bunu okur). */
export const BINA_YON_DENEMESI: ReadonlyArray<readonly [BinaTur, BinaYon]> = [["kumes", 1], ["ahir", 3], ["agil", 2], ["atAhiri", 1]];
/** 🧭 Binanın kapısından `ileri` blok dışarıda, KAPIYA bakarak durulan yer (bina hangi yöne çevrilmiş olursa olsun). */
function kapiyaBakan(b: BinaYeri, ileri: number): { x: number; z: number; yon: number } {
  const p = binaKapiNoktasi(b, ileri);
  return { x: p.x, z: p.z, yon: yonAcisi(yonOku(b.yon)) + Math.PI };
}
/**
 * 🪚 Köyde Marangoz Atölyesi'nin tezgâhının önü, tezgâha bakarak (bina ve çok büyük engel işleri artık orada; 24 Kasım
 * 2026). `koy`: önce köye girilir.
 */
function marangozOnu(): { x: number; z: number; yon: number; koy: true } {
  const t = KOY_TEZGAHLARI.marangoz;
  return { x: KOY.x0 + t.x + t.gen / 2, z: KOY.z0 + t.z + 1.6, yon: Math.PI, koy: true };
}

export type DenemeId =
  | "zengin"
  | "pitir10" | "pitirDans"
  | "magara1" | "magara5" | "magara30" | "atolye"
  | "yayla" | "kurt" | "kurtOturur" | "tavuk" | "ritim"
  | "elma" | "elmaSoru" | "bahceHasat" | "devUrun" | "karga" | "mutfak" | "pano"
  | "kasik" | "cuval" | "labirent" | "kardan" | "kardanCanlan" | "kardanSerbest"
  | "sepet" | "modMacera"
  | "orman" | "golge" | "golgeSoru" | "golgeBuyuk" | "koru"
  | "etkinlik0" | "etkinlik1" | "etkinlik2" | "etkinlik3"
  | "bulmaca1" | "bulmaca12" | "mercan"
  | "dogumGunu" | "tuccar" | "denizanasi" | "derbi" | "asansor" | "muze" | "kisHediye" | "kilitKurali" | "enerji" | "madenPatlama" | "ziplaPilot"
  | "kuyu" | "koyKomsu" | "koyMuze" | "koySandik" | "magaraArena" | "magaraBicim" | "madenMagara" | "madenYilan" | "madenNehir" | "madenOdalar" | "madenKovuk" | "madenSu" | "madenLav" | "hasatSoru" | "kovanSoru" | "hayvanSoru" | "yeniOyun" | "dostSahne" | "yabani" | "yabani2" | "serbestTarla" | "serbestCayir" | "kumesOnar" | "binaKur" | "binaTasi" | "binaYon" | "binaCit" | "binaIci" | "binaEsyaSatici" | "binaYapim" | "koyKutuk" | "koyGiris" | "hamamKapali" | "tohumcu" | "evDisi" | "koyDogu" | "ciftlikAgac" | "koyAgac" | "koyYolu" | "guneyKapi" | "marangoz" | "madenci" | "usta" | "anitBitti" | "kuleBitti" | "anit" | "anitSon" | "kaplica"
  | "koyInsanlar" | "asciTicaret" | "manavTicaret" | "tohumsuzTarla" | "kutukBoy" | "devEngel" | "devEngelCiftci" | "devEngelIs" | `ic_${IcId}` | "onSalon" | "hayvanGolge";

/** Yeniden yüklemeden sonra oyunun yapacağı adım. */
export interface DenemeAdim {
  /** Işınlanacak yer (dünya) ve bakış yönü. */
  x: number; z: number; yon?: number;
  /** Işınlandıktan sonra önündeki şeye BİR kez "düğmeye bas" (mağaraya gir, yaylaya çık, ağacı salla…). */
  eylem?: boolean;
  /** Bu Pıtırcığın / bu türden ilk hayvanın yanına ışınlan (konum sahnede). */
  pitir?: PitirId; hayvan?: HayvanTuru;
  /** Şenlik tezgâhı: oyunu hemen başlat. */
  tezgah?: number;
  /** ⛄ Kardan adam başlayınca iki top kaideye konmuş, üçüncüsü çocuğun önünde, çocuk kaidenin yanında olsun. */
  kardanSon?: true;
  /** ⛄ Kışın serbest kardan adam: çocuk bu sıradaki topun yanına konsun (topların yeri taramayla, oyunda bilinir). */
  kardanTopa?: number;
  /** Açılınca bu pencere gösterilir. */
  pencere?: "sepet" | "mod" | "enerji" | "hayvan" | "binalar" | "marangozTasi" | "gorevler";
  /** Önce Dağ Köyü'ne gir (x/z o zaman köyün dünya koordinatı). */
  koy?: boolean;
  /** 🧺 Tarladaki hasat sorusu hemen ve tempoya takılmadan gelsin. */
  hasatSoru?: boolean;
  /** 🐔 Kümes/ahırdaki hayvan sorusu hemen ve tempoya takılmadan gelsin (bir kez). */
  hayvanSoru?: boolean;
  /** 🍯 Kovandaki bal sorusu hemen ve tempoya takılmadan gelsin. */
  kovanSoru?: boolean;
  /** Ormanın derinine doğrudan gir (moda göre Gölge Mağarası ya da Ateşböceği Korusu). */
  derin?: boolean;
  /** Taş Bahçesi'nin bu odasına doğrudan gir. */
  bulmaca?: number;
  /** Kristal Mağarası'nın bu katına doğrudan in (asansörün kendisiyle). */
  magaraKat?: number;
  /** Önce evin içine gir (x/z o zaman dünyadaki ev odası koordinatı). */
  ev?: boolean;
  /**
   * Bu denemedeki İLK düşerken sorusu soru temposuna takılmasın (yeni açılan oturumun ilk dakikası
   * sorusuzdur; veli denerken "soru gelmedi" sanmasın). Yalnız bir soru — sonrası yine tempoyla.
   */
  soruZorla?: boolean;
  /** Mağaraya girdikten sonra en yakın yıldızlı taşın önüne geç ve vur (madende soru). */
  madenSoru?: boolean;
  /** 🦘 PİLOT: mağara katına inince zıplama pilotunu başlat (taşçıklar). */
  pilot?: "zipla";
}
export interface DenemeSenaryo {
  id: DenemeId;
  /** Menüdeki bölüm başlığı. */
  bolum: string;
  ikon: string; ad: string;
  /** Çocuk/veli ekranda NE GÖRMELİ — menüde senaryonun altında yazar. */
  gor: string;
  /** Durumu senaryonun eşiğine getirir (yerinde değiştirir) ve adımı döner. */
  kur: (d: CiftlikDurum) => DenemeAdim;
}

/** Deneme öncesi gerçek kaydın yedeği: `<kayıt anahtarı> + DENEME_YEDEK_EK`. */
export const DENEME_YEDEK_EK = "-deneme-yedek";
/** Yeniden yüklemeden sonra uygulanacak adım (sessionStorage). */
export const DENEME_ADIM_ANAHTARI = "endlessmum-ciftlik-deneme-adim";
/** Veli kapısı geçildi (sessionStorage, ms); sayfa yenilendiği için bellekte tutulamaz. */
export const DENEME_VELI_ANAHTARI = "endlessmum-ciftlik-deneme-veli";
export const DENEME_VELI_MS = 10 * 60_000;
/** Uzun basış süresi (ms): gün rozetine basılı tutmak menüyü açar. */
export const DENEME_UZUN_BASIS_MS = 700;

// ---- yardımcılar -------------------------------------------------------------------
/** Seviye en az `n` olsun (XP yalnız yükselir). */
function enAzSeviye(d: CiftlikDurum, n: number) {
  if (seviyeOf(d.xp) < n) d.xp = SEVIYE_XP[n - 1];
}
/** `bas`tan ileri doğru koşulu sağlayan ilk gün (en çok 400 gün ötede). */
export function gunBul(bas: number, kosul: (gun: number) => boolean): number {
  for (let g = bas; g < bas + 400; g++) if (kosul(g)) return g;
  return bas;
}
/**
 * Günü değiştir: güne bağlı alanlar sabahki gibi kurulur. ⚠️ `gunuBitir` ÇAĞRILMAZ (ekinler
 * büyümesin, Pıtırcıklar iş yapmasın — senaryo yalnız takvimi ileri alır).
 */
function gunAyarla(d: CiftlikDurum, gun: number, saat = 0.08) {
  if (gun !== d.gun) {
    d.gun = gun;
    d.senlikYapildi = false; d.geceGoruldu = false; d.bugunKazanc = 0;
    d.kesif = null; d.senlikAv = null;
    d.gunluk = gunlukKur(d);
    if (senlikMi(gun)) d.agacMeyve = {};
  }
  d.saat = saat;
}
/**
 * 🗺️ Büyük maden: `kat`ta istenen kalıp çıkan ilk günü bul (kalıp kat + günden seçilir, `katBicimi`), madeni o
 * kata aç, kazmayı katın taşına yetecek kadar güçlendir. Işınlanılan yer çiftlik; oyun asansörle kata iner.
 */
export const MADEN_DENEME_KAT = { kalip: 8, su: 28, lav: 38 } as const;
function madenKatKur(d: CiftlikDurum, kat: number, kosul: (gun: number) => boolean): DenemeAdim {
  enAzSeviye(d, MAGARA_SEVIYE);
  gunAyarla(d, gunBul(d.gun, kosul));
  d.magara.acik = true; d.magara.enDerin = kat; d.magara.kat = null; d.magara.kirilan = []; d.magara.bocek = [];
  d.magara.soruBitti = []; d.magara.kirilanKat = kat;
  d.magara.kazma = Math.max(d.magara.kazma, kat >= 30 ? 4 : kat >= 20 ? 3 : 2) as KazmaKademe; d.enerji.deger = 999;
  return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, yon: 0, magaraKat: kat };
}
/** Katta kaç uçurum hücresi var (su ve lav temalı denemede uçurum görünsün). */
const ucurumSay = (kat: number, gun: number) => katUret(kat, gun).hucreler.reduce((n, c) => n + (c.tur === "ucurum" ? 1 : 0), 0);
/** 🌉 Köprülü kat: kalıbı "nehir" VE en az bir köprüsü var (yarım nehir köprüsüz çıkabilir; köprü tanımı çizimle aynı). */
const kopruluNehir = (kat: number, gun: number) => katBicimi(kat, gun) === "nehir" && kopruSay(katUret(kat, gun)) > 0;
const KALIP_DENEME: Array<[DenemeId, KatKalibi, string, string, string]> = [
  ["madenMagara", "magara", "🕳️", "Büyük mağara", "Tek büyük oyuk: kenarı girintili, ortasında çukur, duvardan zemine dil gibi giren kaya. Kuzey duvarlarında fener, zeminde açık renkli lekeler; güneydeki kaya alçak ve karanlık."],
  ["madenYilan", "yilan", "🐍", "Kıvrılan yol", "Girişten yukarı dönemeçli, geniş bir yol; sonunda merdiven. Kamera yolu izler, kayanın içine kaymaz."],
  ["madenNehir", "nehir", "🌉", "Köprülü kat", "Katı kesen, kendi ışığıyla parlayan yeşil zehirli bataklık bandı (kabarcıklar çıkıp patlar); karşıya tahta köprülerden (korkuluklu) geçilir. Bataklığa yürünmez. Taşçıklar sana gelir: yanına gelince çömelir, çarpınca atılır; ekran sarsılır, çocuk yanıp söner, kalp sallanıp eksilir."],
  ["madenOdalar", "odalar", "🚪", "Odalı kat", "Dar geçitlerle bağlı birkaç oda. Merdiven bulununca ekran dışındaysa ok ekranın kenarında onu gösterir."],
  ["madenKovuk", "kovuk", "🪨", "Küçük kovuk", "Küçük, sıcak bir kat: az taş. Kat ekrandan küçükse kamera onu ortalar."],
];
/** Hayvan ekler; evi (kümes, ahır, ağıl) yoksa evin önüne en yakın uygun yere kurulur, `n` hayvan sığacak kademeye çıkar. */
function hayvanEkle(d: CiftlikDurum, tur: HayvanTuru, n: number) {
  binaHazirla(d, HAYVAN_BINASI[tur], Math.min(3, Math.max(1, Math.ceil(n / HAYVANLAR[tur].azami))) as 1 | 2 | 3);
  while (d.hayvanlar.filter((h) => h.tur === tur).length < n) {
    d.hayvanlar.push({ id: d.hayvanlar.reduce((m, a) => Math.max(m, a.id), 0) + 1, tur, urunHazir: false });
  }
}
function dostYap(d: CiftlikDurum, id: PitirId, kalp: number) {
  d.pitir[id] = { durum: "dost", kalp, sonBesleme: 0, kalpGun: 0, kalpBugun: 0, soruGun: 0 };
}
function sepeteKoy(d: CiftlikDurum, u: string, n: number) { d.sepet[u] = (d.sepet[u] ?? 0) + n; }
/** Eve (ilk çapa yerine) en yakın `n` bölge karesi; yabanisi kaldırılır (serbest tarla: hazır dikdörtgen yok). */
function eveYakinTarla(d: CiftlikDurum, n: number): Array<{ x: number; z: number }> {
  // 🏗️ Binanın altı tarla olamaz: bina karelerini atlar.
  const out = eveYakinKareler().filter((k) => !binaKaresiMi(d, k.x, k.z)).slice(0, n).map((k) => ({ x: k.x, z: k.z }));
  for (const k of out) yabaniKaldir(d, k.x, k.z);
  return out;
}
/** Kareler kümesinin güneyinde, ortasında bir yer (kuzeye, kümeye bakar). */
function kumeninGuneyi(k: Array<{ x: number; z: number }>, pay = 1.5): DenemeAdim {
  const xs = k.map((c) => c.x), zs = k.map((c) => c.z);
  return { x: (Math.min(...xs) + Math.max(...xs) + 1) / 2, z: Math.max(...zs) + pay, yon: Math.PI };
}
/** Tarlaya `n` kare ekin (sürülü + ekili + sulu), eve en yakın bölge karelerine. Tohum senaryo tarafından verilir. */
function tarlayaEk(d: CiftlikDurum, n: number, tur = "havuc" as const): Array<{ x: number; z: number }> {
  d.tohum[tur] = (d.tohum[tur] ?? 0) + n;
  d.kovaSu = Math.max(d.kovaSu, n);
  const ekilen: Array<{ x: number; z: number }> = [];
  for (const { x, z } of eveYakinKareler()) {
    if (ekilen.length >= n) break;
    if (d.kareler[`${x},${z}`]?.ekin) continue;
    yabaniKaldir(d, x, z);
    capala(d, x, z);
    if (ek(d, x, z, tur)) { sula(d, x, z); ekilen.push({ x, z }); }
  }
  return ekilen;
}
/** Evin önüne en yakın, güneyinden yürünerek bakılabilen yabani kare (türü `turler`den; `cayir`: yalnız güney çayırı). */
function yabaniBul(d: CiftlikDurum, turler: YabaniTur[], cayir = false): { x: number; z: number } {
  const k = eveYakinKareler().find((c) => {
    const t = yabaniSimdi(d, c.x, c.z);
    return !!t && turler.includes(t) && (!cayir || c.z > ESKI_SON_Z + 4) && serbestBolgedeMi(c.x, c.z + 1) && !yabaniVarMi(d, c.x, c.z + 1);
  });
  return k ?? { x: ILK_TARLA_YERI.x + 1, z: ILK_TARLA_YERI.z + 1 };
}
/**
 * 📏 Boy köşesi (tur 61): güney çayırında, çevresinde (3 kare) en çok çeşit kütük/kaya boyu olan DEV kütük. Önüne
 * (güneyine) yürünebilmeli. Harita sabit: hep aynı kare.
 */
export function boyKosesi(): { x: number; z: number } {
  let en: { x: number; z: number } | null = null, enCesit = -1;
  for (const k of bolgeKareleri()) {
    if (yabaniTur(k.x, k.z) !== "kutuk" || yabaniBoy(k.x, k.z) !== 2 || !serbestBolgedeMi(k.x, k.z + 1) || yabaniTur(k.x, k.z + 1)) continue;
    const cesit = new Set<string>();
    for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
      const t = yabaniTur(k.x + dx, k.z + dz);
      if (t === "kutuk" || t === "kaya") cesit.add(`${t}${yabaniBoy(k.x + dx, k.z + dz)}`);
    }
    if (cesit.size > enCesit) { enCesit = cesit.size; en = { x: k.x, z: k.z }; }
  }
  return en ?? { x: ILK_TARLA_YERI.x + 1, z: ILK_TARLA_YERI.z + 1 };
}
/** Ekili kareler (kargalar bunların üstüne iner). */
export function ekiliKareler(d: CiftlikDurum): Array<{ x: number; z: number }> {
  return Object.entries(d.kareler).filter(([, k]) => k.ekin).map(([a]) => { const [x, z] = a.split(",").map(Number); return { x, z }; });
}
/** Bu mevsimin bir sonraki şenlik günü (bugün şenlikse bugün). */
export function sonrakiSenlik(bas: number, mevsim: Mevsim): number {
  return gunBul(bas, (g) => senlikMi(g) && mevsimOf(g) === mevsim);
}
/**
 * ⛄ Kardan adam denemesi Kartopu'yu "henüz yok" kurar (ilk kardan adam canlanıp Kartopu olur): durumu yok, kalbi
 * sıfır, kardan sayacı sıfır (yoksa ilk işte `pitirGelisKontrol` onu getirirdi). Gösteri her denemede yeniden
 * oynar (`gosteri`: false ise görülmüş sayılır, doğrudan çocuğun sırası).
 */
function kartopuYokKur(d: CiftlikDurum, gosteri: boolean) {
  d.pitir.kartopu = { ...d.pitir.kartopu, durum: "yok", kalp: 0 };
  delete d.sayac["senlik:kardan"]; delete d.sayac.kardanAdam;
  d.takvim.kardan = 0;
  d.gorulenSahne = d.gorulenSahne.filter((x) => x !== KARDAN_GOSTERI);
  if (!gosteri) d.gorulenSahne.push(KARDAN_GOSTERI);
}
const senlikOyunuSenaryosu = (id: SenlikOyunId, mevsim: Mevsim, ikon: string, ad: string, gor: string): DenemeSenaryo => ({
  id: id as DenemeId, bolum: "E · Şenlik oyunları", ikon, ad, gor,
  kur: (d) => {
    gunAyarla(d, sonrakiSenlik(d.gun, mevsim), 0.2);
    d.senlikOyun = { gun: 0, rozet: {} };
    // Yarışlarda dost Pıtırcıklar da koşar: en az iki dost olsun.
    if (!["damla", "filiz"].some((p) => d.pitir[p as PitirId].durum === "dost")) { dostYap(d, "damla", DOST_KALP); dostYap(d, "filiz", DOST_KALP); }
    if (id === "kardan") {
      sepeteKoy(d, "havuc", 1); sepeteKoy(d, "yun", 1);
      // ⛄ Gösteriyi dost Pıtırcık yapar (damla ya da filiz dost kuruldu); Kartopu henüz yok: kardan adam canlanır.
      kartopuYokKur(d, true);
    }
    const t = TEZGAHLAR[0];
    return { x: t.x + 0.5, z: t.z + 1.6, yon: Math.PI, tezgah: 0 };
  },
});

// ---- senaryolar -----------------------------------------------------------------------
/** Etkinlik günü (mevsimin 4. günü). Gece etkinliklerinde saat akşama alınır. */
function etkinlikSenaryosu(m: 0 | 1 | 2 | 3): DenemeSenaryo {
  const e = ETKINLIKLER[m];
  return {
    id: `etkinlik${m}` as DenemeId, bolum: "J · Etkinlik günleri", ikon: e.ikon, ad: `${e.ad} (${MEVSIMLER[m].ad})`,
    gor: `${e.ipucu}. HUD'da ${e.ikon} 0/${ETKINLIK_SAYI}; hepsi bulununca ödül${e.kelime ? " ve kelime" : ""}.`,
    kur: (d) => {
      gunAyarla(d, gunBul(d.gun, (g) => mevsimGunu(g) === ETKINLIK_GUNU && mevsimOf(g) === m), e.gece ? ETKINLIK_SAAT + 0.04 : 0.2);
      return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, yon: 0 };
    },
  };
}

/** Ormanın derini: iki oda açık, mod ayarlı, en derin kat verilmiş; doğrudan girer. */
function derinSenaryosu(id: DenemeId, ikon: string, ad: string, mod: OyunModu, enDerin: number, gor: string): DenemeSenaryo {
  return {
    id, bolum: "I · Ormanın derini", ikon, ad, gor,
    kur: (d) => {
      d.oyunModu = mod;
      d.koySepet = { konan: d.koySepet.konan, odalar: [...new Set([...d.koySepet.odalar, "tarla", "ahir"])] };
      d.golge.enDerin = enDerin;
      return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, yon: 0, derin: true };
    },
  };
}

export const DENEME_SENARYOLARI: DenemeSenaryo[] = [
  {
    id: "zengin", bolum: "Genel", ikon: "💰", ad: "Zengin çiftçi",
    gor: "+1000 🪙, ⭐10, her tohumdan 5, kova/çapa en üst — dükkân, yapılar ve atölye için.",
    kur: (d) => {
      d.altin += 1000; enAzSeviye(d, 10);
      for (const e of EKIN_SIRASI) d.tohum[e] = (d.tohum[e] ?? 0) + 5;
      d.aletler.kova = 3; d.aletler.capa = 2; d.kovaKapasite = 60; d.kovaSu = 60;
      return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, yon: 0 };
    },
  },
  {
    id: "pitir10", bolum: "A · Pıtırcık ilişkileri", ikon: "🏆", ad: "Damla 9 kalpte → en iyi dost",
    gor: "Damla'nın yanındasın, sepette 🍓 var. Ver → 10. kalp: 🏆 En iyi dost, +100 🪙; pencerede kalp yolu.",
    kur: (d) => {
      dostYap(d, "damla", KALP_AZAMI - 1);
      sepeteKoy(d, PITIRLER.damla.sevdigi, 3);
      return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, pitir: "damla" };
    },
  },
  {
    id: "pitirDans", bolum: "A · Pıtırcık ilişkileri", ikon: "🎉", ad: "Filiz 7 kalpte → neşe",
    gor: "Filiz'e 🥕 ver → 8. kalp: neşeyle zıplama + konfeti. (Bir kalp daha: 9'da her sabah hediye.)",
    kur: (d) => {
      dostYap(d, "filiz", 7);
      sepeteKoy(d, PITIRLER.filiz.sevdigi, 3);
      return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, pitir: "filiz" };
    },
  },
  ...([[1, "💎", "1. kat", "Taş 3 vuruş (Sakin'de 2), kristal 1 vuruş; %20 taşta sesli soru; merdiven açıkta."],
    [5, "⛲", "5. kat — çeşme", "Çeşmeye dokun: günde bir 2 kristal. Parıltı böceklerine değ: kristal bırakır. Asansör çeşmenin yanında."],
    [MAGARA_KAT, "💖", `${MAGARA_KAT}. kat — Kristal Kalbi`, "Kalbe dokun → kutlama; sonra her sabah bir kristal gelir. Asansör Kalbin yanında."]] as Array<[number, string, string, string]>)
    .map(([kat, ikon, ad, gor]): DenemeSenaryo => ({
      id: (kat === 1 ? "magara1" : kat === 5 ? "magara5" : "magara30"), bolum: "B · Kristal Mağarası", ikon, ad: `Mağara ${ad}`, gor,
      kur: (d) => {
        enAzSeviye(d, MAGARA_SEVIYE);
        d.magara.acik = true; d.magara.enDerin = kat; d.magara.kat = null; d.magara.kirilan = []; d.magara.bocek = [];
        // Maden artık köyde: sığ katta köydeki ağzın önünden doğrudan kata inilir (ön salon atlanır: çıkınca salona,
        // oradan köye dönülür); 5. kattan sonra asansörle inilir.
        if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
        if (kat < 5) return { x: KOY.x0 + KOY_MADEN_ONU.x, z: KOY.z0 + KOY_MADEN_ONU.z, yon: Math.PI, koy: true, magaraKat: kat };
        return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, yon: 0, magaraKat: kat };
      },
    })),
  {
    id: "ziplaPilot", bolum: "🧪 PİLOT (çocuklara görünmez)", ikon: "🦘", ad: "Pilot: taşçığın kafasına zıpla",
    gor: "5. kat. Büyük düğme ZIPLATIR, ekrana dokunmak (basılı tutmak) kazar. Taşçığın kafasına in: yassılır, yıldızlar döner → puf → kristal kelebek uçar (+1 kristal). Düşerken yakındaki taşçığa hafifçe çekilirsin (sarı halka). Yandan değersen yalnız geri sekersin. Hepsi bitince yeni dalga.",
    kur: (d) => {
      enAzSeviye(d, MAGARA_SEVIYE);
      d.magara.acik = true; d.magara.enDerin = Math.max(5, d.magara.enDerin); d.magara.kat = null; d.magara.kirilan = []; d.magara.bocek = [];
      const A = NOKTALAR.magara;
      return { x: A.x0 + 1, z: A.z + 1.1, yon: Math.PI, magaraKat: 5, pilot: "zipla" };
    },
  },
  {
    id: "madenPatlama", bolum: "B · Kristal Mağarası", ikon: "🧨", ad: "Madende soru: köstebek sorar → geniş kazı",
    gor: "Yıldızlı taşa vurulur: taştan köstebek çıkar, harf kartları başının üstünde HAVADA durur, harf sesle sorulur. Ses bitince doğru karta dokun → köstebek geniş bir alanı kazar. Yanlışta doğru kart yeşil yanar, köstebek biraz kazar.",
    kur: (d) => {
      enAzSeviye(d, MAGARA_SEVIYE);
      d.magara.acik = true; d.magara.enDerin = Math.max(1, Math.min(4, d.magara.enDerin)); d.magara.kat = null; d.magara.kirilan = []; d.magara.bocek = [];
      // Maden köyde: kuzeydeki ağzın önünde, yüzü ağza (kuzeye) dönük.
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      // Ön salon atlanır: köydeki ağzın önünden doğrudan kaldığın kata (asansörün kısayolu), sonra yıldızlı taşa vurulur.
      return { x: KOY.x0 + KOY_MADEN_ONU.x, z: KOY.z0 + KOY_MADEN_ONU.z, yon: Math.PI, koy: true, magaraKat: d.magara.enDerin, madenSoru: true };
    },
  },
  {
    id: "asansor", bolum: "B · Kristal Mağarası", ikon: "🛗", ad: "Maden asansörü (17. kata kadar inilmiş)",
    gor: "Maden ağzından ön salona girersin; asansöre dokun: düğme panelinde 1 · 5 · 10 · 15 açık (15 parlar), 20 ve ötesi gri, 50'de 💖. 17 (kaldığın kat) düğmesi yok. 5., 10., 15.… katta asansör çeşmenin yanında; inince asansörün önünde belirirsin; 🏡⬆️ salona çıkar.",
    kur: (d) => {
      enAzSeviye(d, MAGARA_SEVIYE);
      d.magara.acik = true; d.magara.enDerin = 17; d.magara.kat = null; d.magara.kirilan = []; d.magara.bocek = [];
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      return { x: KOY.x0 + KOY_MADEN_ONU.x, z: KOY.z0 + KOY_MADEN_ONU.z, yon: Math.PI, koy: true, eylem: true };
    },
  },
  {
    id: "onSalon", bolum: "B · Kristal Mağarası", ikon: "🛗", ad: "Maden ön salonu ve asansör",
    gor: "Maden ağzından gir: önce fenerli giriş mağarası. Girişin yanında tahta asansör (düğme paneli: 1 · 5 · 10 · 15, parlayan 15), karşıda kuyu ağzı (1. kata in), arkanda çıkış (köye). Asansöre bin: başın kabinin tavanına değmez. Madende yukarı çıkınca buraya dönersin.",
    kur: (d) => {
      enAzSeviye(d, MAGARA_SEVIYE);
      d.magara.acik = true; d.magara.enDerin = 17; d.magara.kat = null; d.magara.kirilan = []; d.magara.bocek = [];
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      return { x: KOY.x0 + KOY_MADEN_ONU.x, z: KOY.z0 + KOY_MADEN_ONU.z, yon: Math.PI, koy: true, eylem: true };
    },
  },
  {
    id: "hayvanGolge", bolum: "🆕 Yeni · hasat sorusu", ikon: "🐔", ad: "Yürüyen hayvanların gölgesi",
    gor: "Kümesin önünde 4 tavuk, ahırın önünde 2 inek ve 2 koyun geziniyor; çiğnenmiş toprakta ve çimende yürürken altlarındaki gölge sabit durur, yanıp sönmez.",
    kur: (d) => {
      hayvanEkle(d, "tavuk", 4); hayvanEkle(d, "inek", 2); hayvanEkle(d, "koyun", 2);
      for (const h of d.hayvanlar) h.urunHazir = false;
      d.saat = Math.max(d.saat, 0.1);
      const k = binaAl(d, "kumes");
      return k ? kapiyaBakan(k, 2.4) : { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, yon: 0 };
    },
  },
  {
    id: "muze", bolum: "Dengeleme turu · müze, kış, enerji", ikon: "🏛️", ad: "Koleksiyon salonu (8 bağış yapılmış, sepet dolu)",
    gor: "Evin sağ duvarındaki kapıdan salona girilir. Ortadaki masada 🏛️ Bağışla: vitrinde resim belirir; 10. bağışta hediye + konfeti.",
    kur: (d) => {
      enAzSeviye(d, 4);
      d.muze.bagis = ["havuc", "patates", "cilek", "sogan", "bugday", "mavi", "ekmek", "elma"].filter((x) => !d.muze.bagis.includes(x)).concat(d.muze.bagis).slice(0, Math.max(8, d.muze.bagis.length));
      for (const [u, n] of [["domates", 2], ["misir", 1], ["yumurta", 1], ["sut", 1], ["corba", 1], ["salata", 1]] as Array<[string, number]>) sepeteKoy(d, u, n);
      d.maden.pembe = (d.maden.pembe ?? 0) + 2; d.maden.bakir = (d.maden.bakir ?? 0) + 2;
      return { x: EV_ICI.x0 + 8.2, z: EV_ICI.z0 + 1.6, yon: Math.PI / 2, ev: true, eylem: true };
    },
  },
  {
    id: "enerji", bolum: "Dengeleme turu · müze, kış, enerji", ikon: "⚡", ad: "Enerji (Macera modu, çubuk bitmek üzere)",
    gor: "Enerji penceresi açılır: 😋 Ye → çubuk dolar, yemekse güç (🏃 ⛏️ 🎣 🍀 💪). Kapat, tarlada çapala: çubuk biterse 😴 — iş durur, zarar yok. Evde masaya otur: yavaşça dolar.",
    kur: (d) => {
      enAzSeviye(d, 4);
      d.oyunModu = "macera";
      d.enerji.deger = 1; d.enerji.guc = null;
      for (const [u, n] of [["corba", 1], ["krep", 1], ["limonata", 1], ["havuc", 3], ["elma", 2]] as Array<[string, number]>) sepeteKoy(d, u, n);
      return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, pencere: "enerji" };
    },
  },
  {
    id: "kilitKurali", bolum: "Dengeleme turu · müze, kış, enerji", ikon: "🔓", ad: "Görevler: 8 hedeften 6'sı (kilit kuralı)",
    gor: "Öğretici bitmiş, ilk 8 hedeften 3'ü tamam. Görevler penceresi açılır: yeşil kutu \"Bu 8 hedeften 6 tanesini bitir, yenileri açılsın\" der ve 3/6 gösterir; altında 8 hedefin hepsi sayacıyla durur (bitenler ✅). Bir hedefin 📌 düğmesine dokun: yeşil çerçeve ona geçer, pencereyi kapatınca üstteki görev kutusu ve ok o hedefi gösterir. Hangisini bitirirsen ödülünü hemen alırsın; 6'sı bitince \"Yeni hedefler açıldı!\" yazısı çıkar.",
    kur: (d) => {
      const bitti = new Set(d.gorevBitti);
      for (const g of GOREVLER.slice(0, GOREV_OGRETICI + 3)) bitti.add(gorevKimligi(g));
      d.gorevBitti = [...bitti];
      d.gorev = bitenGorevSayisi(d);
      delete d.gorevTakip;
      return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, pencere: "gorevler" };
    },
  },
  {
    id: "kisHediye", bolum: "Dengeleme turu · müze, kış, enerji", ikon: "❄️", ad: "Kış Şenliği: gizli dosta hediye",
    gor: "Pano 'gizli dostun' der. O Pıtırcığın penceresinde 🎁 Kış hediyeni ver → +3 kalp, ardından başka bir Pıtırcık sana hediye getirir.",
    kur: (d) => {
      gunAyarla(d, gunBul(d.gun, (g) => mevsimOf(g) === 3 && mevsimGunu(g) === MEVSIM_GUN), 0.3);
      d.takvim.kis = -1;
      for (const id of ["damla", "filiz"] as const) if (d.pitir[id].durum === "yok") d.pitir[id] = { ...d.pitir[id], durum: "dost", kalp: Math.max(DOST_KALP, d.pitir[id].kalp) };
      const kime = kisHediyeKime(d) ?? "damla";
      return { x: 0, z: 0, pitir: kime, eylem: true };
    },
  },
  {
    id: "atolye", bolum: "B · Kristal Mağarası", ikon: "⛏️", ad: "Atölye (kristal + cevher + ✨ dolu)",
    gor: "Dükkân açılır → ⛏️ Atölye sekmesi: kazma ve balta kademeleri (🌟 yıldız ister; üst kademeler ⭐13-19 arasında açılır), kolye, kristal fıskiye, çan, fenerler. Fazla cevher, kristal, odun ve taş burada satılır.",
    kur: (d) => {
      enAzSeviye(d, MAGARA_SEVIYE); d.altin = Math.max(d.altin + 500, 12000);
      for (const k of Object.keys(KRISTALLER)) d.maden[k as keyof typeof KRISTALLER] = 30;
      for (const c of Object.keys(CEVHERLER)) d.maden[c as keyof typeof CEVHERLER] = 12;
      d.kaynak.yildiz = Math.max(d.kaynak.yildiz, 60); d.kaynak.odun = Math.max(d.kaynak.odun, 30); d.kaynak.tas = Math.max(d.kaynak.tas, 30);
      return { x: NOKTALAR.dukkanci.x, z: NOKTALAR.dukkan.z + 1.1, yon: Math.PI, eylem: true };
    },
  },
  {
    id: "yayla", bolum: "C · Hayvan oyunları", ikon: "🐑", ad: "Yayla yolu (6 koyun)",
    gor: "Sürü izinden gelir; ortada soru kapısı; çayıra varınca 6/6 ✓ — girişte dursan da hepsi girmeli.",
    kur: (d) => {
      enAzSeviye(d, YAYLA_SEVIYE); hayvanEkle(d, "koyun", SURU_AZAMI);
      d.coban.yaylaGun = 0;
      // Ağılın kapısının dışında, kapıya bakarak (ağılı `hayvanEkle` kurar; çevrilmiş ağılda da kapının önü).
      const A = binaAl(d, "agil");
      return A ? { ...kapiyaBakan(A, 1.1), eylem: true } : { x: NOKTALAR.kapi.x + 0.5, z: NOKTALAR.kapi.z + 1.6, yon: Math.PI, eylem: true };
    },
  },
  ...([["kurt", "🐺", "Kurt gecesi", "19:30, ağılın kuzey-doğusunda gri kurt dolaşır. 🔦 3 kez kov ya da 🍞 bırak (sepette ekmek var).", 0],
    ["kurtOturur", "🐶", "Kurt ehlileşiyor → Boz", "Kurt 4 gece yem bulmuş, bu gece OTURUR: yanına git, sev → Boz sürünün bekçisi olur.", KURT_EHLI_YEM]] as Array<[DenemeId, string, string, string, number]>)
    .map(([id, ikon, ad, gor, yem]): DenemeSenaryo => ({
      id, bolum: "C · Hayvan oyunları", ikon, ad, gor,
      kur: (d) => {
        enAzSeviye(d, YAYLA_SEVIYE); hayvanEkle(d, "koyun", 2);
        const c = d.coban;
        c.yayla = Math.max(1, c.yayla); c.boz = false; c.kurtYem = yem; c.kurtRahatGun = 0; c.kurtKovma = 0; c.kurtKovmaGun = 0;
        if (!c.ilkYaylaGun || c.ilkYaylaGun > d.gun - 3) c.ilkYaylaGun = Math.max(1, d.gun - 3);
        d.hava = "gunes";
        gunAyarla(d, gunBul(d.gun, (g) => kurtGecesiMi({ ...d, gun: g })), KURT_SAAT + 0.02);
        d.hava = "gunes";
        sepeteKoy(d, "ekmek", 2);
        // Ağılın doğusunda, ağıla (batıya) bakarak: kurt yayın kuzey-doğusundan gelir (çevrilmiş ağılda yay ve bu yer onunla döner).
        const A = binaAl(d, "agil");
        if (!A) return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z };
        const p = yerelNokta(A, binaBoyu("agil", A.kademe).en + 2.5, 1);
        return { x: p.x, z: p.z, yon: yonAcisi(yonOku(A.yon)) - Math.PI / 2 };
      },
    })),
  {
    id: "tavuk", bolum: "C · Hayvan oyunları", ikon: "🐔", ad: "Kaçan tavuklar",
    gor: "4 tavuk köye dağılmış; yanlarından geçince kümese koşar; hepsi dönünce her biri 🥚.",
    kur: (d) => {
      hayvanEkle(d, "tavuk", 4);
      d.coban.tavukGun = 0; d.coban.tavukToplanan = [];
      gunAyarla(d, gunBul(Math.max(4, d.gun), (g) => kacanTavuklar({ ...d, gun: g }).length > 0));
      return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, yon: 0 };
    },
  },
  {
    id: "ritim", bolum: "C · Hayvan oyunları", ikon: "⏱️", ad: "Sağma ritmi",
    gor: "İneğin yanındasın, sütü hazır. Dokun → ibre; YEŞİLDEYKEN ikinci dokunuş → 2 süt.",
    kur: (d) => {
      hayvanEkle(d, "inek", 1);
      for (const h of d.hayvanlar) if (h.tur === "inek") h.urunHazir = true;
      d.saat = Math.max(d.saat, 0.1);
      return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, hayvan: "inek" };
    },
  },
  {
    id: "elma", bolum: "D · Tarla ve bahçe", ikon: "🍎", ad: "Elma ağacı hasadı",
    gor: "Normal boy elma ağacı, tacında ALTIN elma: Salla → ağaç DEV büyür, kamera geri çekilir, 3 elma gövdenin dibine düşüp sepete uçar. Sonra elmalar TEK TEK yaprak paraşütüyle ağacın ÖNÜNE süzülür (havada en çok 3, sıradakinin halkası parlak): halkaya koş, baştaki sepetle yakala (havada ×2, yerden +1). 🤢 Çürük elma ve 🪵 kuru dal KIRMIZI halkaya iner — onları tutma (bir şey kaybetmezsin, seri bozulur; dal Macera'da yarım saniye sersemletir). Sonda \"x/6 yakaladın\" (Kolay) + yağmur bitince altın elmanın tabla sorusu. Bitince ağaç küçülür.",
    kur: (d) => {
      d.agacMeyve = {};
      const a = NOKTALAR.elmaAgaclari[0];
      // Bugün altın elmanın sorusu olsun (gün yalnız İLERİ gider).
      while (!elmaSoruluMu(d.gun, a.x, a.z)) d.gun += 1;
      // Gövde 2×2: önüne (güneyine) dur, kuzeye bak.
      return { x: a.x + 1, z: a.z + 2.5, yon: Math.PI, eylem: true };
    },
  },
  {
    id: "elmaSoru", bolum: "D · Tarla ve bahçe", ikon: "🎯", ad: "Elma hasadı: düşerken soru",
    gor: "Altın elmasız gün: yağmurun ortasında bir elma DÜŞERKEN sorulur. Yere yakın iki harfli tabla çıkar, elma tam ORTALARINA süzülür; doğru harfin tablasına geç — elma oraya kayar ve sepetine düşer (×3). Yanlışsa doğru tabla yeşil yanar, elma oraya iner. Soru elması düşerken öteki elmalar bekler. (Normal oyunda bunu soru temposu ayarlar; bu denemede ilk soru hep gelir.)",
    kur: (d) => {
      d.agacMeyve = {};
      const a = NOKTALAR.elmaAgaclari[0];
      // Altın elmasız gün: soru yağmurun içindeki ADAY elmalardan gelir (gün yalnız İLERİ gider).
      while (elmaSoruluMu(d.gun, a.x, a.z)) d.gun += 1;
      return { x: a.x + 1, z: a.z + 2.5, yon: Math.PI, eylem: true, soruZorla: true };
    },
  },
  {
    id: "bahceHasat", bolum: "D · Tarla ve bahçe", ikon: "🍒", ad: "Meyve ağacı hasadı",
    gor: "Doğu Adası'nda olgun kiraz ağacı (altın meyve günü): Topla → ağaç dev büyür, 3 kiraz sepete uçar, sonra kirazlar ağacın önüne süzülür (sepetle yakala, kötüleri tutma), sonra tabla sorusu. Bitince ağaç eski boyuna döner.",
    kur: (d) => {
      while (!bahceSoruluMu(d.gun, 1)) d.gun += 1;
      d.bahce["1"] = { tur: "kiraz", gun: AGAC_BUYUME + 3, hazir: true };
      const sl = MEYVE_SLOTLARI[1];
      return { x: sl.x + 0.5, z: sl.z + 1.45, yon: Math.PI, eylem: true };
    },
  },
  {
    id: "devUrun", bolum: "D · Tarla ve bahçe", ikon: "🥕", ad: "Dev ürün (parıltılı ekin)",
    gor: "Tarlada olgun, PARILTILI bir havuç: Topla → havuç DEV büyür, toprağa sıkışır, düğme \"Çek!\" olur. Her basış bir çekiş (basılı tutmak da çeker); sonunda fırlar, iki havuç sepete. Uzaklaşırsan ya da beklersen kendisi fırlar (ödül yine iki). Soru SORMAZ.",
    kur: (d) => {
      const x = ILK_TARLA_YERI.x + 1, z = ILK_TARLA_YERI.z + 1;
      d.kareler[`${x},${z}`] = { surulu: true, islak: true, ekin: { tur: "havuc", gun: 99, parilti: true } };
      // Ürünün güneyinde, kuzeye (ürüne) bakar; düğmeye bir kez basılır (hasat → dev ürün).
      return { x: x + 0.5, z: z + 1.45, yon: Math.PI, eylem: true };
    },
  },
  {
    id: "karga", bolum: "D · Tarla ve bahçe", ikon: "🐦‍⬛", ad: "Kargalar tarlada",
    gor: "Saat 13:00, tarla ekili: 3 karga iner. Yanlarına koşunca uçar, her biri +4 🪙. Ekin yemezler.",
    kur: (d) => {
      const yeni = tarlayaEk(d, 8);
      d.bahceOyun = { kargaGun: 0, kargaKovulan: [] };
      const ekili = ekiliKareler(d);
      gunAyarla(d, gunBul(Math.max(3, d.gun), (g) => kargalar({ ...d, gun: g }, ekili).length > 0), (KARGA_SAAT[0] + KARGA_SAAT[1]) / 2);
      return kumeninGuneyi(yeni.length ? yeni : ekili);
    },
  },
  {
    id: "mutfak", bolum: "D · Tarla ve bahçe", ikon: "🍳", ad: "Mutfak: sıralı pişirme",
    gor: "Ocak açılır. 🍰 Pasta ilk kez: yalnız 'Pişir' var, malzemeleri SIRAYLA at → ✨ iki yemek ve ⚡ Hızlı açılır. 🍲 Çorba zaten usta: ⚡ Hızlı (tek dokunuş, bir tane) ve ✨ Elle yan yana.",
    kur: (d) => {
      delete d.sayac["usta:pasta"]; d.sayac["usta:corba"] = 1;
      for (const y of ["pasta", "corba", "kizartma"]) if (!d.tarifler.includes(y)) d.tarifler.push(y);
      enAzSeviye(d, YEMEKLER.pasta.seviye);
      for (const y of ["pasta", "corba", "kizartma"] as YemekId[]) for (const [m, n] of Object.entries(YEMEKLER[y].malzeme)) sepeteKoy(d, m, (n ?? 0) * 2);
      const O = NOKTALAR.ocak;
      return { x: O.x + 0.5, z: O.z + 1.1, yon: Math.PI, eylem: true };
    },
  },
  {
    id: "pano", bolum: "D · Tarla ve bahçe", ikon: "📋", ad: "Pano: büyük sipariş + dost siparişi",
    gor: "Mevsimin 1. günü, ⭐6: panoda 5 günlük BÜYÜK sipariş (2 yemek, 3 kat altın), bir dostun siparişi ve köy haberi.",
    kur: (d) => {
      enAzSeviye(d, 6);
      if (d.pitir.damla.durum !== "dost") dostYap(d, "damla", DOST_KALP);
      d.defter["yemek:corba"] = d.defter["yemek:corba"] ?? d.gun;
      gunAyarla(d, gunBul(d.gun, (g) => mevsimGunu(g) === 1));
      const rng = tohumluRastgele(d.gun * 977 + 31);
      d.siparisler = siparisUret(d, rng);
      const buyuk = buyukSiparisUret(d, rng);
      if (buyuk) d.siparisler.push(buyuk);
      for (const [m, n] of Object.entries(YEMEKLER.corba.malzeme)) sepeteKoy(d, m, (n ?? 0) * 2);
      const P = NOKTALAR.pano;
      return { x: P.x + 0.5, z: P.z + 1.1, yon: Math.PI, eylem: true };
    },
  },
  {
    id: "sepet", bolum: "G · Köy Sepetleri", ikon: "🧺", ad: "Köy Sepetleri (Tarla Odası hazır)",
    gor: "Pano → 🧺 sekmesi açılır. Sepetteki sebzelerle Tarla Odası'nın üç sepetini doldur → 🌲 Fısıltı Ormanı açılır.",
    kur: (d) => {
      for (const [u, n] of [["havuc", 3], ["patates", 3], ["sogan", 2], ["cilek", 2], ["domates", 2], ["biber", 2], ["bugday", 5], ["misir", 3]] as const) sepeteKoy(d, u, n);
      d.koySepet = { konan: {}, odalar: [] };
      const P = NOKTALAR.pano;
      return { x: P.x + 0.5, z: P.z + 1.1, yon: Math.PI, pencere: "sepet" };
    },
  },
  {
    id: "orman", bolum: "H · Fısıltı Ormanı", ikon: "🌲", ad: "Fısıltı Ormanı",
    gor: "Köprüden ormana girilir. Hayvanın yanına git ve DUR → adı söylenir. Üstüne koşarsan kaçar (en çok 2 kez). Baykuş günde bir soru sorar.",
    kur: (d) => {
      d.koySepet = { konan: d.koySepet.konan, odalar: [...new Set([...d.koySepet.odalar, "tarla"])] };
      return { x: ORMAN_KAPISI.x + 1.3, z: ORMAN_KAPISI.z + 0.5, yon: -Math.PI / 2, eylem: true };
    },
  },
  derinSenaryosu("golge", "🔦", "Gölge Mağarası (Macera, 1. kat)", "macera", 0,
    "Gölgecik titreyip kırmızı halka gösterince kenara çekil; 🔦 Işık ile dost et. Hepsi dost → merdiven."),
  derinSenaryosu("golgeSoru", "❓", "Gölge Mağarası 5. kat (ışık kapısı)", "macera", 4,
    "Gölgecikler dost olunca sesli soru sorulur; yanlışta da kapı açılır."),
  derinSenaryosu("golgeBuyuk", "🌟", "Büyük Gölge (Kahraman, 10. kat)", "kahraman", 9,
    "Kahraman modu: kısa uyarı, iri gölge. Dost olunca 150 🪙 ve mağaranın sonu."),
  derinSenaryosu("koru", "✨", "Ateşböceği Korusu (Sakin)", "sakin", 0,
    "Savaş yok: ateşböceklerinin yanından geç, kavanoza girsinler. Işık Pınarı günde bir soru sorar."),
  etkinlikSenaryosu(0), etkinlikSenaryosu(1), etkinlikSenaryosu(2), etkinlikSenaryosu(3),
  {
    id: "dogumGunu", bolum: "M · Doğum günü + tüccar", ikon: "🎂", ad: "Damla'nın doğum günü",
    gor: "Damla şapkalı. Penceresinden sevdiği şeyi (🍓) ver → bir kalp DAHA + konfeti + altın. Panoda 'Bugün … doğum günü'.",
    kur: (d) => {
      const dg = DOGUM_GUNLERI.damla;
      gunAyarla(d, gunBul(d.gun, (g) => mevsimOf(g) === dg.mevsim && mevsimGunu(g) === dg.gun), 0.25);
      if (d.pitir.damla.durum !== "dost") d.pitir.damla = { ...d.pitir.damla, durum: "dost", kalp: Math.max(DOST_KALP, d.pitir.damla.kalp) };
      d.pitir.damla.sonBesleme = 0;
      sepeteKoy(d, "cilek", 2);
      return { x: 0, z: 0, pitir: "damla", eylem: true };
    },
  },
  {
    id: "tuccar", bolum: "M · Doğum günü + tüccar", ikon: "🛒", ad: "Gezgin Tüccar",
    gor: "Meydanın güneybatısında tüccar arabası; dört nadir teklif (mevsim dışı tohum, ✨, kristal, kolye, sürpriz kutu). Her biri bir tane.",
    kur: (d) => {
      gunAyarla(d, gunBul(d.gun, (g) => TUCCAR_GUNLERI.includes(mevsimGunu(g)) && !senlikMi(g)), 0.25);
      d.altin += 400;
      return { x: TUCCAR_YERI.x, z: TUCCAR_YERI.z, yon: Math.PI, eylem: true };
    },
  },
  {
    id: "denizanasi", bolum: "N · Denizanası + derbi", ikon: "🪼", ad: "Denizanası Gecesi",
    gor: "Yazın 6. günü akşam: iskelenin doğusunda ışıklı denizanaları süzülür. İskelenin ucunda 🪼 İzle → ödül + 'jellyfish'.",
    kur: (d) => {
      gunAyarla(d, gunBul(d.gun, (g) => mevsimOf(g) === DENIZANASI_GUNU.mevsim && mevsimGunu(g) === DENIZANASI_GUNU.gun), DENIZANASI_SAAT + 0.03);
      return { x: 58.3, z: 20.9, yon: Math.PI / 2 };
    },
  },
  {
    id: "derbi", bolum: "N · Denizanası + derbi", ikon: "🎣", ad: "Balık Derbisi",
    gor: "İlkbahar/sonbaharın 5. günü: tutulan bazı canlılar 🏷️ etiketli; üç etiket → 80 🪙. İskelenin kenarında olta at.",
    kur: (d) => {
      gunAyarla(d, gunBul(d.gun, (g) => (mevsimOf(g) === 0 || mevsimOf(g) === 2) && mevsimGunu(g) === DERBI_GUNU), 0.25);
      return { x: 56.5, z: 21.6, yon: 0 };
    },
  },
  {
    id: "mercan", bolum: "K · Mercan Koyu", ikon: "🪸", ad: "Mercan Koyu (dalış)",
    gor: "İskelenin ucunda doğuya bakınca 🤿 Dal. Çöpleri topla → mercan renklenir, balıklar gelir. Canlının yanına yüz → adı söylenir, deftere yazılır.",
    kur: (d) => {
      enAzSeviye(d, MASKE_SEVIYE);
      d.esya.maske = 1;
      return { x: 58.3, z: 20.9, yon: Math.PI / 2, eylem: true };
    },
  },
  {
    id: "bulmaca1", bolum: "L · Taş Bahçesi", ikon: "🪨", ad: "Taş Bahçesi (1. oda)",
    gor: "Taşa doğru yürü → bir kare kayar. Bütün 🌸 tablalara taş koy → kapı açılır; kuzey kapıdan sonraki oda. ↺ odayı baştan kurar.",
    kur: (d) => {
      d.koySepet = { konan: d.koySepet.konan, odalar: [...new Set([...d.koySepet.odalar, "tarla"])] };
      d.bulmaca = { cozulen: [], kupa: false };
      return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, yon: 0, bulmaca: 0 };
    },
  },
  {
    id: "bulmaca12", bolum: "L · Taş Bahçesi", ikon: "🏆", ad: "Taş Bahçesi (son oda, 4 taş)",
    gor: "On iki odanın sonuncusu: dört taş, soru kapısı. Çözünce kupa (+150 🪙).",
    kur: (d) => {
      d.koySepet = { konan: d.koySepet.konan, odalar: [...new Set([...d.koySepet.odalar, "tarla"])] };
      d.bulmaca = { cozulen: Array.from({ length: ODA_SAYISI - 1 }, (_, i) => i), kupa: false };
      return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, yon: 0, bulmaca: ODA_SAYISI - 1 };
    },
  },
  {
    id: "modMacera", bolum: "F · Oyun modu", ikon: "🛡️", ad: "Oyun modu penceresi",
    gor: "Sakin / Macera / Kahraman seçimi açılır (gerçek oyunda veli kapısının arkasında).",
    kur: () => ({ x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, yon: 0, pencere: "mod" }),
  },
  senlikOyunuSenaryosu("kasik", 0, "🥄", "Kaşıkta yumurta (ilkbahar)", "Parkurda koş; hızlanmak/dönmek yumurtayı sallar (HUD'da çubuk), düşerse bir an durursun. Dostlar da koşar; herkes madalya alır."),
  senlikOyunuSenaryosu("cuval", 1, "🦘", "Çuval yarışı (yaz)", "Yürüme yok: düğmeye RİTİMLE bas, uzun zıpla. Dost Pıtırcıklar rakip."),
  senlikOyunuSenaryosu("labirent", 2, "🌽", "Mısır labirenti (sonbahar)", "15×15 labirent; çıkış yolunda iki SORU KAPISI (yanından dolaşılamaz); çıkmazlarda saklı kestane. Dokunduğun kareye yürür."),
  {
    id: "kardanCanlan", bolum: "E · Şenlik oyunları", ikon: "✨", ad: "Kardan adam canlanır (Kartopu olur)",
    gor: "Kardan adamın iki topu kaidede, üçüncüsü önünde; düğme ⬆️ Koy. Basınca kardan adam parıldar, sallanır, kar bulutu içinde Kartopu'ya dönüşür, kaideden zıplayıp iner ve 'Merhaba! Ben Kartopu!' der (Geç her an). Kaide boş kalır, madalya ve 'Kartopu çiftliğe geldi' bildirimi sonra; Kartopu misafirdir.",
    kur: (d) => {
      gunAyarla(d, sonrakiSenlik(d.gun, 3), 0.2);
      d.senlikOyun = { gun: 0, rozet: {} };
      if (!["damla", "filiz"].some((p) => d.pitir[p as PitirId].durum === "dost")) { dostYap(d, "damla", DOST_KALP); dostYap(d, "filiz", DOST_KALP); }
      sepeteKoy(d, "havuc", 1); sepeteKoy(d, "yun", 1);
      kartopuYokKur(d, false);
      const t = TEZGAHLAR[0];
      return { x: t.x + 0.5, z: t.z + 1.6, yon: Math.PI, tezgah: 0, kardanSon: true };
    },
  },
  {
    id: "kardanSerbest", bolum: "E · Şenlik oyunları", ikon: "☃️", ad: "Kışın serbest kardan adam (şenlik dışı)",
    gor: "Kışın şenlik olmayan bir günü: kaide ve üç kar topu meydanda, tezgâh yok. Topun yanındasın: ⛄ Yuvarla'ya bas, oyun başlar (gösteri bu denemede görülmüş). Üç top konunca küçük ödül (+10 🪙, madalya yok); Kartopu henüz yok: kardan adam canlanıp Kartopu olur ve indiği yerde seni bekler. Bugün ikinci kez yapılmaz; yarın yine.",
    kur: (d) => {
      gunAyarla(d, sonrakiSenlik(d.gun, 3) - 2, 0.25);
      if (!["damla", "filiz"].some((p) => d.pitir[p as PitirId].durum === "dost")) { dostYap(d, "damla", DOST_KALP); dostYap(d, "filiz", DOST_KALP); }
      kartopuYokKur(d, false);
      return { x: KARDAN.kaide.x + 1.5, z: KARDAN.kaide.z + 1, yon: Math.PI, kardanTopa: 0 };
    },
  },
  senlikOyunuSenaryosu("kardan", 3, "⛄", "Kardan adam (kış)", "Kartopu henüz yok; bir dost Pıtırcık (Damla ya da Filiz) önce bir topu kaideye yuvarlar (gösteri her denemede oynar; ▶ ya da Geç). Sonra sen: topun yanında düğme ⛄ Yuvarla, taşırken kaidenin yanında ⬆️ Koy (uzaktaysa gri: Kaideye götür). Ok ve yerdeki sarı halka sıradaki hedefi gösterir; sepette 🥕 ve 🧶 var → burun ve atkı. Üçüncü top konunca kardan adam canlanıp Kartopu olur."),
  // ---- 🆕 Son güncellemelerin denemeleri (`GUNCELLEMELER` bunlara bağlanır) ----
  {
    id: "tohumsuzTarla", bolum: "🆕 Yeni · hedef önizleme", ikon: "🎯", ad: "Tohumsuz, susuz tarla",
    gor: "Yeni oyun; tarla sınırı dolu (24 kare sürülü), önündeki üç karenin soldakine havuç ekili ama susuz; tohum ve su YOK. Boş sürülü karede ve çimende simge YOK (tur 64); ekili susuz kareye dön: durunca ≈0,3 sn sonra çizik 🪣 belirir, yürürken gizli. Boş kareye art arda bas: ilk basışta 'Tohumun bitti' yazısı, sonra yazı yok, tohum düğmesi sallanır ve tok sesi; üçüncü basışta ok dükkânı gösterir. Sürülmemiş çimene dön: düğmede 'Tarla dolu' ve 24/24 yazar, basınca sayı sallanır; simge yok (tur 65). Görev oku baştan dükkânı 🛒 simgesiyle gösterir; ok sen dükkâna varana dek kalır.",
    kur: (d) => {
      const mod = d.oyunModu;
      for (const k of Object.keys(d)) delete (d as unknown as Record<string, unknown>)[k];
      Object.assign(d, yeniDurum());
      d.oyunModu = mod;
      d.gorulenSahne = ["acilis"];
      const z = ILK_TARLA_YERI.z + 1, x0 = ILK_TARLA_YERI.x;
      d.tohum.havuc = (d.tohum.havuc ?? 0) + 1;
      d.kovaSu = 0;
      for (let i = 0; i < 3; i++) { yabaniKaldir(d, x0 + i, z); capala(d, x0 + i, z); }
      ek(d, x0, z, "havuc");
      // Tarla sınırına kadar sür: yoksa art arda basan çocuğun düğmesi yandaki çimeni çapalamaya kayar (zincir).
      for (const k of eveYakinKareler()) {
        if (tarlaKareSayisi(d) >= tarlaSiniri(d)) break;
        if (!d.kareler[`${k.x},${k.z}`]) { yabaniKaldir(d, k.x, k.z); capala(d, k.x, k.z); }
      }
      // Boş sürülü kareler ıslak (sıradaki iş ekmek → "tohum yok"); ekili kare kuru (sıradaki iş sulamak → "su yok").
      d.hava = "gunes";
      for (const [a, k] of Object.entries(d.kareler)) k.islak = a !== `${x0},${z}`;
      for (const t of Object.keys(d.tohum) as Array<keyof typeof d.tohum>) d.tohum[t] = 0;
      d.esya.fiskiye = 0;
      return { x: x0 + 1.5, z: z + 1.6, yon: Math.PI };
    },
  },
  {
    id: "binaKur", bolum: "🆕 Yeni · binalar", ikon: "🪚", ad: "Marangoz'dan bina kur",
    gor: "Hiç bina yok; köyde Marangoz Atölyesi'nin önündesin, penceresi '🔨 Çiftlik işleri' sekmesinde açık; bol altın, odun, taş var, seviye 7. Bir binada Kur → ekran ÇİFTLİĞE geçer, kuşbakışı: binanın gölgesi evin önünde (yeşil); sürükle, ↻ çevir, ✅ Kur. Kısa bir an iskele görünür, sonra köyde Marangoz'un önüne dönersin (Vazgeç de seni oraya döndürür). Bina iki gün sonra sabah biter (🔨 2); o günlerde Marangoz gündüz çiftlikte iskelenin başında, köyde tezgâhta '🔨 Çiftlikte' levhası ve çırak Ali.",
    kur: (d) => {
      d.hayvanlar = []; d.at = false; d.binalar = []; gelisimEsitle(d);
      d.altin = Math.max(d.altin, 4000); enAzSeviye(d, 7);
      d.kaynak.odun = Math.max(d.kaynak.odun, 200); d.kaynak.tas = Math.max(d.kaynak.tas, 100);
      return { ...marangozOnu(), pencere: "binalar" };
    },
  },
  {
    id: "binaTasi", bolum: "🆕 Yeni · binalar", ikon: "🚚", ad: "Binaları taşı (köyden)",
    gor: "Dört bina kurulu (kümes, ahır, ağıl, at ahırı); köyde Marangoz'un penceresi '🔨 Çiftlik işleri' sekmesinde açık: bir binada 🚚 Taşı → ekran çiftliğe geçer, kuşbakışı; gölgeyi sürükle, ✅ Buraya taşı (bedava). Sonra köye, Marangoz'un önüne dönersin.",
    kur: (d) => {
      for (const t of ["kumes", "ahir", "agil", "atAhiri"] as const) binaHazirla(d, t);
      d.altin = Math.max(d.altin, 1000); enAzSeviye(d, 7);
      return { ...marangozOnu(), pencere: "binalar" };
    },
  },
  {
    id: "binaYon", bolum: "🆕 Yeni · binalar", ikon: "↻", ad: "Binalar çevrilir",
    gor: "Dört bina dört ayrı yöne bakıyor: kümes doğuya, ahır batıya (uzun yanı dikine), ağıl kuzeye, at ahırı doğuya. Hayvanlar her binanın KAPISININ önünde gezinir. Kümesin kapısındasın, kapıya bakıyorsun: 🚪 Gir, sonra çık: kümesin önüne, dışarı bakarak dönersin. Kur ya da Taşı'da gölgenin yanındaki ↻ binayı çevirir.",
    kur: (d) => {
      d.hayvanlar = []; d.at = false; d.binalar = [];
      for (const [t, y] of BINA_YON_DENEMESI) {
        const k = yabaniEngelsiz(() => binaYeriBul(d, t, EV_ONU.x, EV_ONU.z, undefined, 1, y));
        if (k) binaYerlestir(d, t, k.x, k.z, 1, k.yon);
      }
      gelisimEsitle(d);
      hayvanEkle(d, "tavuk", 3); hayvanEkle(d, "inek", 2); hayvanEkle(d, "koyun", 2); d.at = true;
      d.altin = Math.max(d.altin, 1000); enAzSeviye(d, 7);
      d.saat = 0.35;      // gündüz: hayvanlar dışarıda, kapının önünde
      const k = binaAl(d, "kumes");
      return k ? kapiyaBakan(k, 1) : { x: EV_ONU.x, z: EV_ONU.z + 1.05, yon: Math.PI };
    },
  },
  {
    id: "binaCit", bolum: "🆕 Yeni · binalar", ikon: "🪵", ad: "Bina bahçesi çitli",
    gor: "Kümes güneye, ahır doğuya bakıyor; ikisinin de kapı önündeki toprak bahçe alçak tahta çitle çevrili. Çitin kapının karşısında iki karelik açık bir girişi var. Kümesin bahçesinin girişinin dışındasın, girişe bakıyorsun: yürü, girişten bahçeye gir, kapıya git, 🚪 Gir. Çitin içinden geçilmez. Tavuklar ve inekler bahçede gezinir, girişten dışarı çıkmaz.",
    kur: (d) => {
      d.hayvanlar = []; d.at = false; d.binalar = [];
      for (const [t, y] of [["kumes", 0], ["ahir", 1]] as const) {
        const k = yabaniEngelsiz(() => binaYeriBul(d, t, EV_ONU.x, EV_ONU.z, undefined, 1, y));
        if (k) binaYerlestir(d, t, k.x, k.z, 1, k.yon);
      }
      gelisimEsitle(d);
      hayvanEkle(d, "tavuk", 4); hayvanEkle(d, "inek", 3);
      d.altin = Math.max(d.altin, 1000); enAzSeviye(d, 7);
      d.saat = 0.35;      // gündüz: hayvanlar bahçede
      const k = binaAl(d, "kumes");
      if (!k) return { x: EV_ONU.x, z: EV_ONU.z + 1.05, yon: Math.PI };
      // Girişin bir kare dışında, girişe (kapıya) bakarak; o kare yürünmüyorsa (çalı, taş) girişin önü ya da iki kare dışı.
      const g = binaGirisOnu(k), f = yonOnu(yonOku(k.yon));
      const yurur = (x: number, z: number) => ilkYurunurMu(x, z) && !yabaniEngelMi(d, x, z);
      const p = [1, 0, 2, 3].map((i) => ({ x: g.x + f.x * i, z: g.z + f.z * i })).find((q) => yurur(q.x, q.z)) ?? g;
      return { x: p.x + 0.5, z: p.z + 0.5, yon: yonAcisi(yonOku(k.yon)) + Math.PI };
    },
  },
  {
    id: "binaIci", bolum: "🆕 Yeni · binalar", ikon: "🌕", ad: "Gece binaların içi (kümes, ahır, at ahırı)",
    gor: "Akşam saat 20: kümes, ahır ve at ahırı kurulu, tavukların ve ineklerin ürünü hazır, at var, bol altın. Hayvanlar içeride, dışarıda görünmez. Kümesin kapısındasın: 🚪 Gir → kümesin içi (yuva rafında yumurta). Tavuğa git, Topla. Yerdeki kesik çizgili çerçevenin önünde düğme eşyanın satıcısını söyler (⚒️ Demirci'den al gibi); basınca altın düşmez. Aşağıdaki kapıdan çık: kümesin önüne dönersin. Ahırda inekler, at ahırında at (basınca sevilir).",
    kur: (d) => {
      enAzSeviye(d, 7);
      hayvanEkle(d, "tavuk", 4); hayvanEkle(d, "inek", 3);
      binaHazirla(d, "atAhiri"); d.at = true;
      for (const h of d.hayvanlar) if (h.tur === "tavuk" || h.tur === "inek") h.urunHazir = true;
      // Tavuk kaçma günüyse (`kacanTavuklar`, ör. 5. gün) kaçak tavuk dışarıda kalır, kümes boş görünürdü: hepsi yakalanmış sayılır.
      d.coban.tavukGun = d.gun; d.coban.tavukToplanan = d.hayvanlar.filter((h) => h.tur === "tavuk").map((h) => h.id);
      d.altin = Math.max(d.altin, 5000);
      d.binaEsya = {};
      d.enerji.deger = Math.max(d.enerji.deger, 60);
      d.saat = 0.78;
      // Kümesin kapısının önünde, kapıya bakarak (kullanıcının çevirdiği kümeste de).
      const k = binaAl(d, "kumes");
      return k ? kapiyaBakan(k, 1) : { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, yon: Math.PI };
    },
  },
  {
    id: "binaEsyaSatici", bolum: "🆕 Yeni · binalar", ikon: "⚒️", ad: "Bina eşyası satıcıdan alınır",
    gor: "Köyde Demirci'nin önündesin, pencere açılır. Kümes ve ahır kurulu, bol altın. Altta '🐔 Bina eşyaları': fener, inek çanı, horoz rüzgârgülü… Al'a bas: altın düşer, eşya o binanın odasına kendiliğinden konur. At ahırı kurulu değilse onun satırları kilitli (önce at ahırı kur). Manav'da saksı ve saman yığını, Marangoz'da (Ev · Mobilya) örtü, tabela, eyer askısı, yele fırçası.",
    kur: (d) => {
      enAzSeviye(d, 7);
      // Kullanıcının kurduğu at ahırı silinmez (kayda dokunan deneme yıkmaz); yoksa kilitli satır görünür.
      for (const t of ["kumes", "ahir"] as const) if (!binaAl(d, t)) binaHazirla(d, t);
      d.altin = Math.max(d.altin, 5000);
      d.binaEsya = {};
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      return { x: KOY.x0 + KOY_TEZGAHLARI.demirci.x + 1.5, z: KOY.z0 + KOY_TEZGAHLARI.demirci.z + 1.6, yon: Math.PI, koy: true, eylem: true };
    },
  },
  {
    id: "binaYapim", bolum: "🆕 Yeni · binalar", ikon: "🔨", ad: "Binalar günlerle yapılır",
    gor: "Gündüz. Kümes yeni kuruluyor: yerinde iskele ve yarım duvar, üstünde 🔨 2; bahçe çiti TAM (yalnız iskelenin dibi boş). Marangoz Usta (kasket, deri önlük, alet kemeri) kapının önünde çekiçle vuruyor (yakındayken tak tak, arada testere); onunla konuşulmaz. Kümese girilmez, dükkânda tavuk 🔨 2 der. Ağıl büyüyor: koyunlar eski çitin içinde, iskele büyüyeceği yerin dışında (oraya bina ya da tarla konmaz). Yatağa git, iki kez uyu: ikinci sabah kümes biter (konfeti, kısa ses, 'Kümes kuruldu!'), ağıl büyür.",
    kur: (d) => {
      d.hayvanlar = []; d.at = false; d.binalar = [];
      enAzSeviye(d, 7);
      // Ağıl: büyüyeceği (2. kademe) alana sığan yere, 1. kademede ve koyunlarıyla; büyütmesi yeni başlamış.
      const ag = yabaniEngelsiz(() => binaYeriBul(d, "agil", EV_ONU.x, EV_ONU.z, undefined, 2));
      if (ag) binaYerlestir(d, "agil", ag.x, ag.z, 1, ag.yon);
      hayvanEkle(d, "koyun", 3);
      const agil = binaAl(d, "agil");
      if (agil) agil.yapim = { kademe: 2, bitisGun: d.gun + YAPIM_GUNLERI[2] };
      // Kümes: kurulumu bugün başlamış (2 gün).
      const ku = yabaniEngelsiz(() => binaYeriBul(d, "kumes", EV_ONU.x, EV_ONU.z));
      if (ku) binaYerlestir(d, "kumes", ku.x, ku.z, 1, ku.yon);
      const kumes = binaAl(d, "kumes");
      if (kumes) kumes.yapim = { kademe: 1, bitisGun: d.gun + YAPIM_GUNLERI[1] };
      gelisimEsitle(d);
      d.altin = Math.max(d.altin, 1000);
      d.saat = 0.3;      // gündüz: Marangoz iskelede
      // Kümesin kapısından iki buçuk blok dışarıda, kapıya bakarak (Marangoz kapının önünün köşesinde, sesi yakın).
      return kumes ? kapiyaBakan(kumes, 2.5) : { x: EV_ONU.x, z: EV_ONU.z + 1.05, yon: Math.PI };
    },
  },
  {
    id: "kuyu", bolum: "🆕 Yeni · maden", ikon: "🕳️", ad: "Dipsiz Kuyu (51. kat)",
    gor: "Kristal Kalbi bulunmuş, 51. kattasın: 🕳️ Dipsiz Kuyu. Taşlar 50. kattan sert, aşağı indikçe sertleşir; her 5 katta çeşme, her 10 katta sandık, 57. kat arena. Asansör kuyudaki durakları da gösterir.",
    kur: (d) => {
      enAzSeviye(d, 12);
      d.magara.acik = true; d.magara.kalbi = true; d.magara.enDerin = 51; d.magara.kat = null; d.magara.kirilan = []; d.magara.bocek = [];
      d.magara.kazma = 4; d.enerji.deger = 999;
      return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, yon: 0, magaraKat: 51 };
    },
  },
  {
    id: "koyKomsu", bolum: "🆕 Yeni · büyük köy", ikon: "🏠", ad: "Komşu evleri (batı mahallesi)",
    gor: "Marangoz Usta'nın kapısının önündesin: 'Gir' → evinin içine girersin; içeride yanına gidip 'Konuş 🎁' dersen günün hediyesini verir (+2 odun). Aşağıda Gülsüm Nine ve Balıkçı Deniz'in evleri var; her birine girilir.",
    kur: (d) => {
      d.koyGezi.zGun = 0; d.koyGezi.ziyaret = [];
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      const k = komsuKapisi("marangoz");
      return { x: KOY.x0 + k.x, z: KOY.z0 + k.z, yon: Math.PI, koy: true };
    },
  },
  {
    id: "koyMuze", bolum: "🆕 Yeni · büyük köy", ikon: "🏛️", ad: "Köy Müzesi (ayrı bina)",
    gor: "Köyün doğusundaki sütunlu taş binanın önündesin: 'Müzeye gir'. İçerisi koleksiyon salonu; çıkınca köye, kapının önüne dönersin. Güneyinde gölet var.",
    kur: (d) => {
      sepeteKoy(d, "havuc", 2); sepeteKoy(d, "bugday", 2);
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      return { x: KOY.x0 + KOY_MUZE_ONU.x, z: KOY.z0 + KOY_MUZE_ONU.z, yon: Math.PI, koy: true };
    },
  },
  {
    id: "koySandik", bolum: "🆕 Yeni · büyük köy", ikon: "🎁", ad: "Saklı sandık (göletin ötesi)",
    gor: "Köyün güneydoğu köşesinde, göletin ötesinde saklı bir sandık: 'Sandığı aç' → altın, taş ve 🌟. Köyde dört tane var (dört köşede); her biri bir kez açılır.",
    kur: (d) => {
      d.koyGezi.sandik = [];
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      const s = KOY_SANDIKLARI[3];
      return { x: KOY.x0 + s.x + 0.5, z: KOY.z0 + s.z - 0.5, yon: 0, koy: true };
    },
  },
  {
    id: "magaraArena", bolum: "🆕 Yeni · maden", ikon: "⚔️", ad: "Arena katı (7. kat) ve dönen kamera",
    gor: "7. kat: taş az, yaratık çok, ortada kristal halkası. Telefonu DİK tut: kamera 90° dönmüş, katın uzun kenarı ekranın uzun kenarında; yatay çevir: sahne yumuşakça döner. Joystick hep ekrana göre.",
    kur: (d) => {
      enAzSeviye(d, MAGARA_SEVIYE);
      d.magara.acik = true; d.magara.enDerin = 7; d.magara.kat = null; d.magara.kirilan = []; d.magara.bocek = [];
      d.enerji.deger = 999;
      return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, yon: 0, magaraKat: 7 };
    },
  },
  {
    id: "magaraBicim", bolum: "🆕 Yeni · maden", ikon: "🗺️", ad: "Kat biçimleri (8. kattan aşağı in)",
    gor: "8. kat. Aşağı indikçe katlar farklılaşır: büyük mağara, 🐍 kıvrılan yol, 🌉 köprülü kat, 🚪 odalı kat, 🪨 küçük kovuk. Kata inince adı yazar. Her kalıbı tek tek denemek için aşağıdaki 'Büyük maden' maddeleri.",
    kur: (d) => {
      enAzSeviye(d, MAGARA_SEVIYE);
      d.magara.acik = true; d.magara.enDerin = 8; d.magara.kat = null; d.magara.kirilan = []; d.magara.bocek = [];
      d.magara.kazma = Math.max(2, d.magara.kazma) as typeof d.magara.kazma; d.enerji.deger = 999;
      return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, yon: 0, magaraKat: 8 };
    },
  },
  ...KALIP_DENEME.map(([id, kalip, ikon, ad, gor]): DenemeSenaryo => ({
    id, bolum: "🆕 Yeni · büyük maden", ikon, ad: `Büyük maden: ${ad} (${MADEN_DENEME_KAT.kalip}. kat)`, gor,
    kur: (d) => madenKatKur(d, MADEN_DENEME_KAT.kalip, (g) => (kalip === "nehir" ? kopruluNehir(MADEN_DENEME_KAT.kalip, g) : katBicimi(MADEN_DENEME_KAT.kalip, g) === kalip)),
  })),
  {
    id: "madenSu", bolum: "🆕 Yeni · büyük maden", ikon: "🌊", ad: `Büyük maden: sulu uçurum (${MADEN_DENEME_KAT.su}. kat)`,
    gor: "21-35. katlarda uçurumun dibinde mavi su parlar. Köprülü kat: suya yürünmez, karşıya köprüden geçilir.",
    kur: (d) => madenKatKur(d, MADEN_DENEME_KAT.su, (g) => kopruluNehir(MADEN_DENEME_KAT.su, g)),
  },
  {
    id: "madenLav", bolum: "🆕 Yeni · büyük maden", ikon: "🌋", ad: `Büyük maden: lavlı uçurum (${MADEN_DENEME_KAT.lav}. kat)`,
    gor: "36. kattan derinde uçurumun dibinde turuncu lav yavaşça parlar; kenarındaki taş zemin sıcak renkte aydınlanır. Lava yürünmez (zararsız: düşme yok).",
    kur: (d) => madenKatKur(d, MADEN_DENEME_KAT.lav, (g) => katBicimi(MADEN_DENEME_KAT.lav, g) === "magara" && ucurumSay(MADEN_DENEME_KAT.lav, g) >= 8),
  },
  {
    id: "hasatSoru", bolum: "🆕 Yeni · hasat sorusu", ikon: "🧺", ad: "Tarlada hasat sorusu",
    gor: "Tarla olgun havuçla dolu. Bir saniye sonra üç ekinin üstünde harfli kart belirir, harf sesle sorulur. Doğru harfin altındaki ekini topla → 3 ürün ve 🌟. Yanlışta 1 ürün (ceza yok), doğru kart yeşil yanar. Kartsız ekinler normal toplanır.",
    kur: (d) => {
      // Serbest tarla: evin önündeki 24 kare olgun havuç (hasat sorusu `d.kareler`'deki olgunları tarar).
      const T = eveYakinTarla(d, 24);
      for (const { x, z } of T) d.kareler[`${x},${z}`] = { surulu: true, islak: true, ekin: { tur: "havuc", gun: 99, parilti: false } };
      return { ...kumeninGuneyi(T, 1.6), hasatSoru: true };
    },
  },
  {
    id: "kovanSoru", bolum: "🆕 Yeni · hasat sorusu", ikon: "🍯", ad: "Kovanda bal sorusu",
    gor: "Doğu Adası'nda dört kovan, dördünde de bal hazır. Bir saniye sonra iki kovanın üstünde harfli kart belirir, harf sesle sorulur. Doğru harfli kovandan bal al → fazladan 2 bal ve 🌟. Yanlışta normal bal (ceza yok), doğru kart yeşil yanar.",
    kur: (d) => {
      enAzSeviye(d, 6);
      d.kovanlar = Object.fromEntries(KOVAN_SLOTLARI.map((_s, i) => [String(i), { gun: 3, hazir: true }]));
      d.saat = Math.max(d.saat, 0.1);
      // Dört kovanın güneyi: hepsi ekranda, çocuk hiçbirinin dibinde değil.
      return { x: (KOVAN_SLOTLARI[0].x + KOVAN_SLOTLARI[1].x + 1) / 2, z: KOVAN_SLOTLARI[2].z + 2.4, yon: Math.PI, kovanSoru: true };
    },
  },
  {
    id: "hayvanSoru", bolum: "🆕 Yeni · hasat sorusu", ikon: "🐔", ad: "Kümeste hayvan sorusu",
    gor: "Kümeste yumurtası hazır 3 tavuk var. Bir saniye sonra tavukların başında harfli kart belirir, harf sesle sorulur; kartlı tavuklar yerinde durur. Doğru harfli tavuğun yumurtasını topla → fazladan yumurta ve 🌟. Yanlışta normal yumurta (ceza yok), doğru kart yeşil yanar.",
    kur: (d) => {
      hayvanEkle(d, "tavuk", 3);
      for (const h of d.hayvanlar) h.urunHazir = h.tur === "tavuk";
      d.saat = Math.max(d.saat, 0.1);
      // Kümes artık sabit yerde değil (Çiftçi'den kurulur): çocuk kümesin kapısının önünde, tavukların arasında başlar.
      const k = binaAl(d, "kumes");
      return k ? { ...kapiyaBakan(k, 2.1), hayvan: "tavuk", hayvanSoru: true }
        : { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, hayvan: "tavuk", hayvanSoru: true };
    },
  },
  {
    id: "yeniOyun", bolum: "🆕 Yeni · hikâye ve yeni oyun", ikon: "📖", ad: "Yepyeni oyun: açılış sahnesi",
    gor: "Bilge Baykuş gökten süzülüp yanına konar, 4 replikle vadiyi anlatır (tarladan söz ederken kamera tarlaya, geçitten söz ederken geçide kayar; ▶ sıradaki, Geç bitirir), sonunda uçup gider. Bir kez. Çayır yabani; kümes, ahır, ağıl yok: Çiftçi'den kurulur.",
    kur: (d) => {
      const mod = d.oyunModu;
      for (const k of Object.keys(d)) delete (d as unknown as Record<string, unknown>)[k];
      Object.assign(d, yeniDurum());
      d.oyunModu = mod;
      return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, yon: 0 };
    },
  },
  {
    id: "dostSahne", bolum: "🆕 Yeni · hikâye ve yeni oyun", ikon: "💞", ad: "Dostluk sahnesi: Filiz 7. kalpte sırrını anlatır",
    gor: "Filiz 7 kalpte, sahnesi henüz görülmedi; sen evin önündesin, Filiz uzakta. Açılınca Filiz yürüyerek önüne gelir, başında simge balonu, bantta sırrını anlatır (▶ sıradaki, Geç bitirir); sonra yol boyunca kendi yerine yürüyerek döner.",
    kur: (d) => {
      dostYap(d, "filiz", 7);
      // 3. kalp sahnesi görülmüş, 7. kalbinki bekliyor: açılınca kendiliğinden oynar (bekleyen sahne kayıttan türer).
      d.gorulenSahne = [...d.gorulenSahne.filter((s) => s !== "dost:filiz:7"), ...(d.gorulenSahne.includes("dost:filiz:3") ? [] : ["dost:filiz:3"])];
      return { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z, yon: 0 };
    },
  },
  {
    id: "yabani", bolum: "🆕 Yeni · yabani arazi", ikon: "🌿", ad: "Evin önündeki çalı ve taşı temizle",
    gor: "Evin önündesin; önünde çalı ya da taş var: düğme 'Temizle'. Çalı sepete saman, taş taş verir; ot hiçbir şey vermez ve enerji istemez. Temizlenen kare hemen çapalanır.",
    kur: (d) => {
      d.arazi = []; d.ot = {}; d.enerji.deger = 999;
      const k = yabaniBul(d, ["cali", "tas"]);
      return { x: k.x + 0.5, z: k.z + 1.6, yon: Math.PI };
    },
  },
  {
    id: "yabani2", bolum: "🆕 Yeni · yabani arazi", ikon: "🪵", ad: "Kütük ve iri kaya (güney çayırı)",
    gor: "Güney çayırındasın. Kütük bakır balta, iri kaya bakır kazma ister: ikisi de sende. Tahta aletle '🔒' yazardı. Eve uzaklaştıkça kütük ve kaya artar.",
    kur: (d) => {
      d.arazi = []; d.ot = {}; d.enerji.deger = 999;
      d.aletler.balta = 2; d.magara.acik = true; d.magara.kazma = Math.max(2, d.magara.kazma) as 2 | 3 | 4;
      const k = yabaniBul(d, ["kutuk", "kaya"], true);
      return { x: k.x + 0.5, z: k.z + 1.6, yon: Math.PI };
    },
  },
  {
    id: "serbestTarla", bolum: "🆕 Yeni · serbest tarla", ikon: "🌾", ad: "Serbest tarla: evin önü (yeni oyun)",
    gor: "Yepyeni oyun, hazır tarla YOK. Evin önündeki boş çimendesin: 'Çapala' ile istediğin kareyi sür, ek, sula. Çevrede ot, çalı ve taş öbekleri var; onları da temizleyip oraya tarla açabilirsin.",
    kur: (d) => {
      const mod = d.oyunModu;
      for (const k of Object.keys(d)) delete (d as unknown as Record<string, unknown>)[k];
      Object.assign(d, yeniDurum());
      d.oyunModu = mod;
      d.gorulenSahne = ["acilis"];
      return { x: ILK_TARLA_YERI.x + 1.5, z: ILK_TARLA_YERI.z + 3.5, yon: Math.PI };
    },
  },
  {
    id: "serbestCayir", bolum: "🆕 Yeni · serbest tarla", ikon: "🪓", ad: "Serbest tarla: güney çayırı (bakır aletler)",
    gor: "Güney çayırındasın; bakır balta ve bakır kazma sende. Önünde kütük ya da iri kaya: temizle, sonra o kareyi çapala. Çayırda gölcükten kova doldurulur.",
    kur: (d) => {
      d.enerji.deger = 999;
      d.aletler.balta = Math.max(2, d.aletler.balta) as 2 | 3 | 4;
      d.magara.acik = true; d.magara.kazma = Math.max(2, d.magara.kazma) as 2 | 3 | 4;
      d.tohum.havuc = Math.max(d.tohum.havuc ?? 0, 6);
      const k = yabaniBul(d, ["kutuk", "kaya"], true);
      return { x: k.x + 0.5, z: k.z + 1.6, yon: Math.PI };
    },
  },
  {
    id: "kutukBoy", bolum: "🆕 Yeni · yabani arazi", ikon: "🪵", ad: "Küçük, büyük ve dev kütük ve kaya",
    gor: "Güney çayırının uzak ucundasın; önünde DEV kütük (yosunlu, mantarlı). Altın balta sende: kesilir, 14 odun verir. Çevrede küçük ve büyük kütükler, kayalar da var; kazman bakır: büyük kaya çizik ⛏️🥈 gösterir ve 'Gümüş kazma lazım' der.",
    kur: (d) => {
      d.arazi = []; d.ot = {}; d.enerji.deger = 999;
      d.aletler.balta = 4; d.magara.acik = true; d.magara.kazma = 2;
      const k = boyKosesi();
      return { x: k.x + 0.5, z: k.z + 1.6, yon: Math.PI };
    },
  },
  {
    id: "devEngel", bolum: "🆕 Yeni · yabani arazi", ikon: "🪨", ad: "Çok büyük engeller (Marangoz kaldırır)",
    gor: "Güney çayırının dibindesin; önünde yere devrilmiş KOCA bir ağaç gövdesi. Altın baltayla vur: kırılmaz, 'Köyde Marangoz'a git' der; simgesi 🪚. Üçüncü vuruşta ok köy yolunu gösterir. İçinden geçilmez. Batıda kocaman kaya, doğuda dev ağaç kökü. Sende 1500 altın: köye git, Marangoz → '🔨 Çiftlik işleri': altta 'Çok büyük engeller'; az önce vurduğun en üstte, bedeli, iş günü ve vereceği odun/taş yazılı.",
    kur: (d) => {
      d.enerji.deger = 999;
      d.aletler.balta = 4; d.magara.acik = true; d.magara.kazma = 4;
      d.altin = Math.max(d.altin, 1500);
      // Kaydın kararı EZİLMEZ: duran ilk gövde (yoksa duran ilk engel). Hiçbiri durmuyorsa (hepsi kaldırılmış ya da bu
      // kayıtta hiç çıkmamış) yalnız güneydeki gövde bilerek geri konur (deneme yedeği "Gerçek oyun"da geri gelir).
      const aktif = aktifDevEngeller(d);
      let e = aktif.find((q) => q.tur === "govde") ?? aktif[0];
      if (!e) { e = devEngelBul("govde1")!; d.devEngel = { ...d.devEngel, govde1: "var" }; }
      return { x: e.x + Math.min(1, e.en - 1) + 0.5, z: e.z + e.boy + 0.6, yon: Math.PI };
    },
  },
  {
    id: "devEngelCiftci", bolum: "🆕 Yeni · yabani arazi", ikon: "🪚", ad: "Marangoz'dan çok büyük engel kaldırt",
    gor: "Köyde Marangoz'un penceresi '🔨 Çiftlik işleri' sekmesinde açık: altta 'Çok büyük engeller' (kocaman kaya 500 🪙 · 🔨 4 gün → 40 taş, devrilmiş koca ağaç 450 🪙 · 🔨 3 → 30 odun, dev ağaç kökü 350 🪙 · 🔨 3 → 25 odun). Sende 1200 altın: 'Kaldır'a bas: para düşer, 'Marangoz işe başlıyor' der; engel hemen kalkmaz, usta günlerce gündüz çiftlikte yanında çalışır.",
    kur: (d) => {
      // Kaydın kararı ezilmez; hiç duran engel yoksa yalnız ilk kaya bilerek geri konur (pencerede bir satır olsun).
      if (!aktifDevEngeller(d).length) d.devEngel = { ...d.devEngel, [DEV_ENGELLER[0].id]: "var" };
      d.altin = Math.max(d.altin, 1200);
      return { ...marangozOnu(), pencere: "binalar" };
    },
  },
  {
    id: "devEngelIs", bolum: "🆕 Yeni · yabani arazi", ikon: "🪚", ad: "Marangoz kocaman kayayı kırıyor",
    gor: "Gündüz. Batıdaki kocaman kayanın önündesin: Marangoz Usta (kasket, deri önlük, alet kemeri) kayanın önünde balyozla vuruyor; taş parçaları uçuşuyor, yakındayken 'güm' ve kaya kırılma sesi. İşin 3. günü: kaya çökmüş, çatlamış, tepe taşı kalkmış, ikiye yarılmış, dibinde kırık taş yığını; üstünde 🔨 2. O gün köyde yürümez: tezgâhında '🔨 Çiftlikte' levhası, pencereyi çırak Ali açar. Yatağa git, iki kez uyu: ikinci sabah kaya kalkar (konfeti, '+40 🪨'). İş sürerken kayanın içinden geçilmez.",
    kur: (d) => {
      // Kaydın kararı ezilmez: duran ilk kaya (yoksa ilk kaya bilerek geri konur). İş iki gün önce başlamış (4 günlük işin 3. günü).
      const e = aktifDevEngeller(d).find((q) => q.tur === "kaya") ?? devEngelBul("kaya1")!;
      // Usta bina yapımındaysa önce oraya gider: denemede süren yapımlar bitmiş sayılır.
      for (const b of d.binalar) delete b.yapim;
      d.devEngel = { ...d.devEngel, [e.id]: "isleniyor" };
      d.devEngelIs = { [e.id]: { bitisGun: d.gun + DEV_ENGEL_TUR.kaya.gun - 2 } };
      d.saat = 0.3;      // gündüz: usta kayanın yanında
      return { x: e.x + Math.min(1, e.en - 1) + 0.5, z: e.z + e.boy + 2.3, yon: Math.PI };
    },
  },
  {
    id: "kumesOnar", bolum: "🆕 Yeni · yabani arazi", ikon: "🔨", ad: "Bakımsız kümes ve ahır",
    gor: "Çiftlikte bina yok: dükkân → Hayvan'da tavuk, inek, koyun ve at 'Önce kümes/ahır/ağıl/at ahırı kur' der. Binalar köydeki Marangoz'dan kurulur (odun ve taş ister); sende 40 odun, 20 taş var.",
    kur: (d) => {
      d.hayvanlar = []; d.at = false; d.binalar = []; gelisimEsitle(d);
      d.altin = Math.max(d.altin, 600); enAzSeviye(d, 5);
      d.kaynak.odun = Math.max(d.kaynak.odun, 40); d.kaynak.tas = Math.max(d.kaynak.tas, 20);
      return { x: NOKTALAR.dukkan.x0 + 1.5, z: NOKTALAR.dukkan.z + 1.6, yon: Math.PI, pencere: "hayvan" };
    },
  },
  {
    id: "koyKutuk", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "🪓", ad: "Köyde kütük kes (odun)",
    gor: "Köydesin (geçit ilk günden açık), önünde bir kütük: 'Kütüğü kes' → +2 odun, kütük kök olur; ertesi sabah yeniden çıkar. Sağ üstte 🪵 🪨 🌟.",
    kur: (d) => {
      d.kaynak.kGun = 0; d.kaynak.kesilen = []; d.enerji.deger = 999;
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      const k = KOY_KUTUKLERI[4];
      return { x: KOY.x0 + k.x + 0.5, z: KOY.z0 + k.z + 1.25, yon: Math.PI, koy: true };
    },
  },
  {
    id: "koyGiris", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "🏘️", ad: "Köye ilk giriş sahnesi",
    gor: "Köprünün ötesinden yukarı çıkan köy yolunun ucundasın: köyün alttaki kapısından girersin. Demirci, Manav ve Aşçı birer birer önüne yürür, kendini tanıtır (dokun: sıradaki, Geç ⏭: bitir). Bitince tezgâhlarına döner. Kapıdan aşağı çıkarsan çiftliğe dönersin.",
    kur: (d) => {
      d.gorulenSahne = d.gorulenSahne.filter((s) => s !== "koy");
      // 🛤️ Köy yolunun kuzey ucunda, kenarın ötesinde (yüzü kuzeye): ilk karede köye girer.
      return { x: (KOY_YOLU.x0 + KOY_YOLU.x1 + 1) / 2, z: KOY_TETIK_Z - 0.2, yon: Math.PI };
    },
  },
  {
    id: "anit", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "⛲", ad: "İlk anıt: Meydan Çeşmesi",
    gor: "Anıt Yolu penceresi açık; çeşmenin bedeli hazır (500 🪙, 8 🌟, 10 🥕). 'Ustayı çağır' → iskele kurulur, usta 2 gün çekiç vurur.",
    kur: (d) => {
      d.onarim = []; d.altin = Math.max(d.altin, 700);
      d.kaynak.yildiz = Math.max(d.kaynak.yildiz, 10);
      sepeteKoy(d, "havuc", 12);
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      d.gorulenSahne = d.gorulenSahne.filter((s) => !s.startsWith("anit:"));
      return { x: KOY.x0 + KOY_ANITLARI.cesme.x + 1.6, z: KOY.z0 + KOY_ANITLARI.cesme.z + 0.5, yon: -Math.PI / 2, koy: true, eylem: true };
    },
  },
  {
    id: "anitSon", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "🗼", ad: "Son anıt: Işık Kulesi (bitiş)",
    gor: "Beş anıt onarılmış, Işık Kulesi'nin bedeli hazır. 'Ustayı çağır' → usta 7 gün çalışır; bitince kule ışıldar ve bitiş sahnesi oynar.",
    kur: (d) => {
      d.onarim = ["cesme", "kopru", "fener", "orman", "degirmen"];
      d.altin = Math.max(d.altin, 36000);
      d.kaynak.yildiz = Math.max(d.kaynak.yildiz, 95);
      d.maden.beyaz = Math.max(d.maden.beyaz ?? 0, 8); d.maden.isik = Math.max(d.maden.isik ?? 0, 20);
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      d.gorulenSahne = d.gorulenSahne.filter((s) => s !== "anit:isik");
      return { x: KOY.x0 + KOY_ANITLARI.isik.x - 0.6, z: KOY.z0 + KOY_ANITLARI.isik.z + 0.5, yon: Math.PI / 2, koy: true, eylem: true };
    },
  },
  {
    id: "koyInsanlar", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "🧑‍🤝‍🧑", ad: "Köyün insanları (herkes ayrı)",
    gor: "Demirci ile Marangoz tezgâhlarının arasındasın. Sağında Demirci Hasan (bıyıklı, deri önlüklü, elinde çekiç), solunda Çırak Ali (kabarık saçlı, çilli, elinde testere). Köyü dolaş: Aşçı Mehmet tombul ve aşçı şapkalı, Manav Zehra örgülü ve hasır şapkalı, Madenci Bekir kızıl sakallı ve baretli, Tohumcu Elif topuzlu; komşuların her biri de ayrı.",
    kur: (d) => {
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      return { x: KOY.x0 + (KOY_TEZGAHLARI.marangoz.x + KOY_TEZGAHLARI.demirci.x) / 2 + 1, z: KOY.z0 + KOY_TEZGAHLARI.demirci.z + 2.4, yon: Math.PI, koy: true };
    },
  },
  {
    id: "asciTicaret", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "🍲", ad: "Aşçı ile alışveriş (tek tek sat, yemek al)",
    gor: "Aşçı'nın tezgâhındasın, pencere açık. 'Ona sat': sepetindeki her yemek ayrı satır, '1 sat' ya da 'Hepsi'. 'Ondan al': bugünün üç yemeği, her birinden günde 3 tane.",
    kur: (d) => {
      d.altin = Math.max(d.altin, 600);
      d.sepet.ekmek = 3; d.sepet.corba = 2; d.sepet.kizartma = 1; d.sepet.havuc = 4;
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      return { x: KOY.x0 + KOY_TEZGAHLARI.asci.x + 1.5, z: KOY.z0 + KOY_TEZGAHLARI.asci.z + 1.6, yon: Math.PI, koy: true, eylem: true };
    },
  },
  {
    id: "manavTicaret", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "🥕", ad: "Manav ile alışveriş (tek tek sat, ürün al)",
    gor: "Manav'ın tezgâhındasın, pencere açık. Sepetindeki ürünler ayrı ayrı satılır; 'Ondan al' sekmesinde bugünün üç taze ürünü var (siparişin eksikse tamamla).",
    kur: (d) => {
      d.altin = Math.max(d.altin, 400);
      d.sepet.havuc = 5; d.sepet.patates = 3; d.sepet.yumurta = 2; d.sepet.ekmek = 1;
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      return { x: KOY.x0 + KOY_TEZGAHLARI.manav.x + 1.5, z: KOY.z0 + KOY_TEZGAHLARI.manav.z + 1.6, yon: Math.PI, koy: true, eylem: true };
    },
  },
  ...IC_SIRASI.map((ic): DenemeSenaryo => ({
    id: `ic_${ic}`, bolum: "🆕 Yeni · girilebilir evler", ikon: IC_MEKANLAR[ic].ikon, ad: `İçeri gir: ${IC_MEKANLAR[ic].ad}`,
    gor: `${IC_MEKANLAR[ic].ad} kapısından içeri girdin. ${KISILER[IC_MEKANLAR[ic].kisi].ad} içeride; yanına git ve düğmeye bas (${IC_MEKANLAR[ic].is === "komsu" || IC_MEKANLAR[ic].is === "oduncu" ? "konuşur, günün hediyesini verir" : "alışveriş penceresi açılır"}). Çıkış aşağıdaki kapıdan.`,
    kur: (d) => {
      d.altin = Math.max(d.altin, 400);
      d.koyGezi.zGun = 0; d.koyGezi.ziyaret = []; delete d.sayac.oduncuGun;
      d.sepet.havuc = Math.max(d.sepet.havuc ?? 0, 3); d.sepet.ekmek = Math.max(d.sepet.ekmek ?? 0, 2);
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      const k = icKapisi(ic);
      return { x: KOY.x0 + k.x, z: KOY.z0 + k.z, yon: IC_MEKANLAR[ic].yan ? -Math.PI / 2 : Math.PI, koy: true, eylem: true };
    },
  })),
  {
    id: "tohumcu", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "🌱", ad: "Köydeki Tohumcu ve açılan köy",
    gor: "Ana caddenin doğusunda, köyün girişine yakın Tohumcu tezgâhının önündesin. 'Tohumcu' → tohum ve fidan. Çevrene bak: evlerin arası açıldı, her ev ayrı (cumbalı taş ev, kütük kulübe, mavi balıkçı evi…), meydanda çınar, yollarda fenerler.",
    kur: (d) => {
      d.altin = Math.max(d.altin, 300);
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      return { x: KOY.x0 + KOY_TEZGAHLARI.tohumcu.x + 1.5, z: KOY.z0 + KOY_TEZGAHLARI.tohumcu.z + 1.6, yon: Math.PI, koy: true, eylem: true };
    },
  },
  {
    id: "evDisi", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "🏡", ad: "Konak: evin dışı da büyür",
    gor: "Evin konak kademesinde: kapının üstünde sundurma, pencere altında çiçeklik, çatı penceresi; çatının üstünde ikinci kat, kule çatısı, balkon ve bayrak.",
    kur: (d) => {
      d.evKademe = 3;
      return { x: 8.5, z: 14.2, yon: Math.PI };
    },
  },
  {
    id: "koyDogu", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "🌲", ad: "Doğu Korusu (köy büyüdü)",
    gor: "Köyün yeni doğu ucundasın: sık ağaçlar, kütükler (üçü büyük), bir oduncu kulübesi, koru çeşmesi ve en uçta saklı bir sandık. Yollar buraya kadar uzanır.",
    kur: (d) => {
      d.kaynak.agac = {};
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      return { x: KOY.x0 + KX(43) + 0.5, z: KOY.z0 + KOY_YOL_SATIRLARI[0][1] + 0.5, yon: Math.PI, koy: true };
    },
  },
  {
    id: "ciftlikAgac", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "🌳", ad: "Çiftlikte ağaç kesmek",
    gor: "Çiftlikte bir ağacın dibindesin. 'Ağacı kes' → vuruşlar; devrilince odun gelir, dibinde kütük kalır (4 gün sonra yeniden büyür). Fidan az, büyük ağaç çok odun verir. Elma ağacı kesilmez.",
    kur: (d) => {
      d.kaynak.cAgac = {}; d.kaynak.vurus = {};
      d.enerji.deger = Math.max(d.enerji.deger, 60);
      return { x: CIFTLIK_AGAC_DENEME.x, z: CIFTLIK_AGAC_DENEME.z, yon: Math.PI };
    },
  },
  {
    id: "koyAgac", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "🌳", ad: "Ağaç kesmek",
    gor: "Köyün güneyinde bir ağacın dibindesin. 'Ağacı kes' → tahta baltayla 8 vuruş; devrilince +5 odun, yerinde kütük ve fidan kalır (3 gün sonra büyür). Köyde 14 ağaç var.",
    kur: (d) => {
      d.kaynak.agac = {}; d.kaynak.vurus = {};
      d.enerji.deger = Math.max(d.enerji.deger, 60);
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      return { x: KOY.x0 + KX(24) + 0.5, z: KOY.z0 + KZ(18) + 1.5, yon: Math.PI, koy: true };
    },
  },
  {
    id: "koyYolu", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "🛤️", ad: "Köy yolu (köprünün ötesi)",
    gor: "Köprüyü geçtin, köy yolunun başındasın (yanında köy tabelası). Yukarı (kuzeye) yürü: iki yanı çimenli yolda fenerlerin yanından, köy kapısının (kemer) altından geçersin; kamera durur, kenarın ötesindeki yolda yürüyünce ekran kararır, köye girersin (köyün alt kenarından). Köyde aşağı yürüyüp kenarı geçince yine bu yolun ucuna dönersin.",
    kur: (d) => {
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      return { x: (KOY_YOLU.x0 + KOY_YOLU.x1 + 1) / 2, z: KOY_YOLU.z1 + 0.5, yon: Math.PI };
    },
  },
  {
    id: "guneyKapi", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "🚧", ad: "Güney yolu (kapalı kapı)",
    gor: "Tarlanın güneyinden haritanın alt kenarına inen eski yoldasın. Aşağı yürü: yolun sonunda iki yanı çalı çitli kapalı ahşap kapı var, geçilmez (ileride başka bir yere açılacak); kamera kenarda durur.",
    kur: () => ({ x: (GUNEY_YOLU.x0 + GUNEY_YOLU.x1 + 1) / 2, z: GUNEY_KAPISI.z - 3.5, yon: 0 }),
  },
  {
    id: "marangoz", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "🪚", ad: "Marangoz Atölyesi",
    gor: "Köyün batısında ahşap atölyenin önündesin. 'Marangoz' → üç sekme: Ev · Mobilya, Arazi, 🔨 Çiftlik işleri (kümes, ahır, ağıl, at ahırı kur, büyüt, taşı; çok büyük engeller). Altının ve odunun var: bir şey yaptır. Altta odun satılır.",
    kur: (d) => {
      d.altin = Math.max(d.altin, 3000); d.xp = Math.max(d.xp, SEVIYE_XP[6]);
      d.kaynak.odun = Math.max(d.kaynak.odun, 200); d.kaynak.tas = Math.max(d.kaynak.tas, 120);
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      return { x: KOY.x0 + KOY_TEZGAHLARI.marangoz.x + 1.5, z: KOY.z0 + KOY_TEZGAHLARI.marangoz.z + 1.6, yon: Math.PI, koy: true, eylem: true };
    },
  },
  {
    id: "madenci", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "⛏️", ad: "Madenci tezgâhı",
    gor: "Maden ağzının yanındaki tezgâhın önündesin. 'Madenci' → kazmalar, 🔥 eritme ocağı (10 bakırın var: '2 erit' → yarın sabah 2 külçe) ve 'Fazlasını sat'. Demirci'de kazma yok.",
    kur: (d) => {
      d.altin = Math.max(d.altin, 600); d.xp = Math.max(d.xp, SEVIYE_XP[6]);
      d.maden.bakir = Math.max(d.maden.bakir ?? 0, 10); d.kaynak.yildiz = Math.max(d.kaynak.yildiz, 8); d.kaynak.tas = Math.max(d.kaynak.tas, 40);
      d.kaynak.odun = Math.max(d.kaynak.odun, 10); d.ocak = null;
      d.magara.acik = true;
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      return { x: KOY.x0 + KOY_TEZGAHLARI.madenci.x + 1, z: KOY.z0 + KOY_TEZGAHLARI.madenci.z + 1.6, yon: Math.PI, koy: true, eylem: true };
    },
  },
  {
    id: "usta", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "🔨", ad: "Usta anıtı onarıyor",
    gor: "Meydan Çeşmesi'nin çevresinde iskele var; sarı baretli usta çekiçle vuruyor (tak tak). Anıt penceresi: 'Usta çalışıyor · 2 gün'. Yat, kalk: gün azalır.",
    kur: (d) => {
      d.onarim = []; d.insaat = { id: "cesme", bitis: d.gun + 2 }; d.sayac.anitKutla = 0;
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      return { x: KOY.x0 + KOY_ANITLARI.cesme.x + 2.4, z: KOY.z0 + KOY_ANITLARI.cesme.z + 1.4, yon: -Math.PI / 2, koy: true };
    },
  },
  {
    id: "anitBitti", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "✨", ad: "Usta bitirdi: anıt ışıldıyor",
    gor: "Köye girer girmez Meydan Çeşmesi'nden gökyüzüne ışık sütunu yükselir, konfeti patlar; Aşçı tezgâhından yürüyüp gelir, Bilge Baykuş gökten anıta konar, sırayla konuşurlar (dokun: sıradaki). Anıt artık daha uzun ve ışıklı.",
    kur: (d) => {
      d.onarim = ["cesme"]; d.insaat = null; d.sayac.anitKutla = 1;
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      d.gorulenSahne = d.gorulenSahne.filter((s) => s !== "anit:cesme");
      return { x: KOY.x0 + KOY_ANITLARI.cesme.x + 2.6, z: KOY.z0 + KOY_ANITLARI.cesme.z + 1.4, yon: -Math.PI / 2, koy: true };
    },
  },
  {
    id: "kuleBitti", bolum: "🆕 Yeni · köy, odun ve anıtlar", ikon: "🗼", ad: "Işık Kulesi bitti",
    gor: "Altı anıt da onarılmış. Işık Kulesi artık gerçek bir kule: tepesinden gökyüzüne kalın bir ışık çıkıyor; kutlama ve bitiş sahnesi oynar.",
    kur: (d) => {
      d.onarim = ["cesme", "kopru", "fener", "orman", "degirmen", "isik"]; d.insaat = null; d.sayac.anitKutla = 6;
      if (!d.gorulenSahne.includes("koy")) d.gorulenSahne.push("koy");
      d.gorulenSahne = d.gorulenSahne.filter((s) => s !== "anit:isik");
      return { x: KOY.x0 + KOY_ANITLARI.isik.x - 1.6, z: KOY.z0 + KOY_ANITLARI.isik.z + 0.4, yon: Math.PI / 2, koy: true };
    },
  },
];
// 📖 Deneme senaryosu açılış sahnesini tetiklemesin (yeni kayıtta denenirse sahne penceresi denenen
// şeyin önüne geçiyordu — hasat sorusu hiç gelmedi). Yalnız "yeniOyun" açılışı bilerek gösterir.
for (const sn of DENEME_SENARYOLARI) {
  if (sn.id === "yeniOyun") continue;
  const asil = sn.kur;
  sn.kur = (d) => {
    const adim = asil(d);
    d.magara.gunKatlar = undefined;   // maden denemesi hep taze katta başlar (aynı gün gezilen katlar hatırlanır)
    if (!d.gorulenSahne.includes("acilis")) d.gorulenSahne.push("acilis");
    // 💞 Kurulan kalp sayısının ALTINDAKİ dostluk sahneleri oynamasın (yoksa açılınca denenen şeyin önüne geçerdi).
    // "dostSahne" senaryosu kendi sahnesini bilerek bekletir.
    for (const b of bekleyenDostSahneleri(d)) if (!(sn.id === "dostSahne" && b.id === "filiz" && b.esik === 7)) d.gorulenSahne.push(dostSahneKimligi(b.id, b.esik));
    return adim;
  };
}
export const denemeSenaryosu = (id: DenemeId) => DENEME_SENARYOLARI.find((s) => s.id === id);

/** Menüdeki başlıklar sırayla (senaryoların ilk görüldüğü sıra). */
export function denemeBolumleri(): Array<{ bolum: string; senaryolar: DenemeSenaryo[] }> {
  const out: Array<{ bolum: string; senaryolar: DenemeSenaryo[] }> = [];
  for (const s of DENEME_SENARYOLARI) {
    let b = out.find((x) => x.bolum === s.bolum);
    if (!b) { b = { bolum: s.bolum, senaryolar: [] }; out.push(b); }
    b.senaryolar.push(s);
  }
  return out;
}

/** Kaydın özeti (yedek satırında: "12. gün · ⭐5 · 340 🪙"). */
export function kayitOzeti(d: Pick<CiftlikDurum, "gun" | "xp" | "altin">): string {
  return `${d.gun}. gün · ⭐${seviyeOf(d.xp)} · ${d.altin} 🪙`;
}

/** Veli kapısı yakınlarda (10 dk) geçildi mi — sayfa yenilense de (sessionStorage). */
export function denemeVeliTaze(simdi = Date.now()): boolean {
  try {
    const t = Number(sessionStorage.getItem(DENEME_VELI_ANAHTARI) ?? 0);
    return t > 0 && simdi - t >= 0 && simdi - t < DENEME_VELI_MS;
  } catch { return false; }
}
/*
 * 🧪 TEK DOKUNUŞLA DENEME (kullanıcı: *"önce kitaplığa, sonra deneme menüsüne, sonra seçeceğime basıyorum;
 * tek düğmeyle girebilsem… soru sormana gerek yok"*). Bir büyük bu cihazda veli kapısını BİR KEZ geçince
 * ekranın üstünde 🧪 düğmesi kalıcı olur ve bir daha soru sorulmaz. Yönetici hesabında düğme hep vardır.
 * Menüden "Kısayolu gizle" ile geri kapatılır (çocuğa verilen cihazda).
 */
export const DENEME_KISAYOL_ANAHTARI = "endlessmum-ciftlik-deneme-kisayol";
export function denemeKisayolAcik(): boolean {
  try { return localStorage.getItem(DENEME_KISAYOL_ANAHTARI) === "1"; } catch { return false; }
}
export function denemeKisayolYaz(acik: boolean) {
  try { if (acik) localStorage.setItem(DENEME_KISAYOL_ANAHTARI, "1"); else localStorage.removeItem(DENEME_KISAYOL_ANAHTARI); } catch { /* özel pencere */ }
}
export function denemeVeliGecti(simdi = Date.now()) {
  try { sessionStorage.setItem(DENEME_VELI_ANAHTARI, String(simdi)); } catch { /* özel pencere */ }
}

/** Yeniden yükleme sonrası bekleyen adımı okur ve SİLER (bir kez uygulanır). */
export function bekleyenDenemeAdimi(): { id: DenemeId; adim: DenemeAdim } | null {
  try {
    const ham = sessionStorage.getItem(DENEME_ADIM_ANAHTARI);
    sessionStorage.removeItem(DENEME_ADIM_ANAHTARI);
    if (!ham) return null;
    const v = JSON.parse(ham) as { id?: unknown; adim?: unknown };
    if (!denemeSenaryosu(v.id as DenemeId) || !v.adim || typeof v.adim !== "object") return null;
    const a = v.adim as DenemeAdim;
    if (typeof a.x !== "number" || typeof a.z !== "number") return null;
    return { id: v.id as DenemeId, adim: a };
  } catch { return null; }
}
export function denemeAdimiYaz(id: DenemeId, adim: DenemeAdim) {
  try { sessionStorage.setItem(DENEME_ADIM_ANAHTARI, JSON.stringify({ id, adim })); } catch { /* özel pencere */ }
}

// ---- 🆕 SON GÜNCELLEMELER ---------------------------------------------------------------
/*
 * Kullanıcı (Kasım 2026): *"Survival Academy'de yapılan güncellemeleri deneme alanıyla
 * ölçebiliyorsun, son güncellemeleri gösteriyor; ona benzer mantıkta bu oyun için yap."*
 * Deneme menüsünün BAŞINDA en yeni tur, altında öncekiler; her madde tek dokunuşla o değişikliğin
 * eşiğine kurar. ⚠️ HER DEĞİŞİKLİK TURUNDA listenin BAŞINA yeni tur eklenir (gerekirse yeni
 * `DenemeId` + senaryo). Bekçi (`ciftlik.test.ts` → "🆕 son güncellemeler") her maddenin gerçek bir
 * senaryoya bağlı olduğunu ve en yeni turun başta durduğunu sınar. Menüde en yeni
 * `GUNCELLEME_GORUNEN` tur açık gösterilir.
 */
/** `ayarPaneli`: dokununca cihazdaki ayar düğmesi anahtarı da açılır ve oyun açılınca 🎚️ paneli kendiliğinden açılır. */
export interface GuncellemeMaddesi { deneme: DenemeId; ad: string; ne: string; ayarPaneli?: true }
export interface Guncelleme { tur: number; tarih: string; baslik: string; maddeler: GuncellemeMaddesi[] }
export const GUNCELLEME_GORUNEN = 3;
/** Güneydeki fidanın (22, 27) hemen güneyi, yaprakların altı (taç yukarıda: gövdenin dibine yürünür, oradan kesilir). */
const CIFTLIK_AGAC_DENEME = { x: 22.5, z: 28.45 };
export const GUNCELLEMELER: Guncelleme[] = [
  {
    tur: 81, tarih: "25 Aralık 2026", baslik: "Soru açıkken harfler açıkta",
    maddeler: [
      { deneme: "elmaSoru", ad: "🎯 Elma sorusunda yazı kenarda", ne: "Elma düşerken sorulan sorunun yazısı harf kartlarını ve çocuğu örtmez." },
      { deneme: "hasatSoru", ad: "📬 Haberler soruyu bekler", ne: "Harf kartları açıkken haber yazısı çıkmaz; soru kapanınca sırayla gelir, hiçbiri kaybolmaz." },
    ],
  },
  {
    tur: 80, tarih: "25 Aralık 2026", baslik: "Dokunma, soru ve maden düzeltmeleri",
    maddeler: [
      { deneme: "hasatSoru", ad: "👆 Harf kartına dokun", ne: "Uzaktaki karta dokununca kart parlar, önündeki ekin toplanmaz. Seçili karta dokunmak toplar. Soru yazısı kartları örtmez." },
      { deneme: "kovanSoru", ad: "🍯 Kovanda da soru var", ne: "Balı hazır iki kovanın üstünde harfli kart belirir. Doğru kovandan bal alan fazladan 2 bal alır; yanlışta normal bal." },
      { deneme: "kilitKurali", ad: "🎯 Görevde takılma yok", ne: "Açık 8 hedef istediğin sırayla biter; 6'sı bitince yenileri açılır. 📌 ile hedef seçilir." },
      { deneme: "madenPatlama", ad: "🐾 Soru kaybolmuyor", ne: "Köstebek sorusu açıkken merdivene basınca önce doğru köstebek gösterilir, sonra inilir." },
      { deneme: "asansor", ad: "🛗 Dönülen kat bıraktığın gibi", ne: "Başka kata gidip dönünce kırılan taşlar aynı gün yeniden dolmaz." },
      { deneme: "yabani", ad: "🌿 Çalıya dokun", ne: "Çalıya ya da tarlaya dokununca önce iş yapılır; dükkân ya da Pıtırcık araya girmez. Çalı samanı ambara da konur." },
    ],
  },
  {
    tur: 79, tarih: "24 Kasım 2026", baslik: "Yatay ekran ikiye bölündü",
    maddeler: [
      { deneme: "binaKur", ad: "🌿 Bina yalnız boş yere", ne: "Bina artık çalı, taş, kütük ya da kayanın üstüne kurulmaz, taşınmaz, büyümez (gölge kırmızı, 🌿). Kurulunca hiçbir şey kendiliğinden temizlenmez: odunu ve taşı çocuk kendi kırar." },
      { deneme: "tohumsuzTarla", ad: "🧭 Ok bir kez, sonra simge", ne: "Tohum yok, kova boş, enerji yok, Marangoz işi… çözüm oku bu cihazda yalnız ilk seferde çıkar. Sonra ok yerine sağ sütunun altında çözümün simgesi (🛒 💧 🛏️ 🪚) sallanır; dokununca ok bir kez daha gösterilir." },
      { deneme: "marangoz", ad: "🚫 Toptan temizletme yok", ne: "Marangoz'daki parayla yabani temizletme satırı kalktı." },
      { deneme: "marangoz", ad: "🪚 Kuyu, ambar, yuva istediğin yere", ne: "Çiftlikteki 🔨 toprak yapı yerleri kalktı. Kuyu, saman ambarı ve civciv yuvasını köydeki Marangoz kurar: Çiftlik işleri sekmesinde Küçük yapılar, Kur. Kuşbakışı açılır, çocuk 2×2 gölgeyi istediği boş yere sürükler, Tamam der; yapı hemen kurulur. Tarla, bina, yabani ya da yolu kapatan yer kırmızıdır. Eski kayıtlardaki yapılar yerinde kalır." },
      { deneme: "orman", ad: "🌿 Çalı ormanı", ne: "Fısıltı Ormanı'ndaki yüksek ağaçlar alçak çalı oldu: yeşil yapraklı çalı ve yosunlu taş çalı (kesilmez). Çocuk her yerden görünür. Yalnız kuzey kenarında ve baykuşun yaşlı ağacında ağaç kaldı." },
      { deneme: "orman", ad: "🌀 Orman labirenti yaşa göre", ne: "Fısıltı Ormanı çalı labirenti olarak kaldı ama sıklığı yaşa göre: 3-4 yaşta açık (baykuşa ~17 adım), 9 yaş ve üstünde sık ve kıvrılan (~25 adım). Her yaşta bütün açık yerlere varılır. Kuzey kenarındaki ağaç taçlarının yürürken titremesi de giderildi (taçlar iç içe aynı düzlemdeydi)." },
      { deneme: "onSalon", ad: "🛗 Asansör taşa girmez, çarpılır", ne: "Ön salondaki asansör bir sıra içeri alındı: artık güney duvarının taşına girmiyor, önünde boş zemin var, önden girilir. Asansörün direklerine, yan ve arka korkuluklarına, vincine ve koluna çarpılır (eskiden içlerinden geçiliyordu); kabinin içi ve önü açık. Madendeki asansör de öyle." },
      { deneme: "magara5", ad: "🛗 Asansörde sıkışma yok", ne: "Asansörle inen çocuk artık asansörün çaprazında belirir (eskiden direğin içinde doğuyor, hiçbir yöne yürüyemiyordu). Çarpma, kameraya dönen modelle birlikte döner: görünen direğe çarpılır, boşluktan geçilir. Kabinin ön köşe direklerine de çarpılır; ağzı huni gibi: önünde içeri (ya da içinden dışarı) iten çocuk kendiliğinden ortaya kayar, tam hizalamadan girip çıkar. Parçaya değen çocuk her zaman çıkıp gidebilir." },
      { deneme: "bulmaca1", ad: "🦉 Taş Bahçesi günde 2 oda", ne: "Taş Bahçesi artık bir oturuşta bitmiyor: günde 2 yeni oda. İkincisinin kapısından geçince bahçeden çıkılır, baykuş yarının havasını söyler (🌧️ yağmursa sulamaya gerek yok) ve o hava gerçekten olur. O gün kapı ⏳ Yarın der. Boş çiçek tablaları hafifçe parlar, oda (en genişi de) bütünüyle ekrana sığar, üst sıra düğmelerin altında kalmaz." },
      { deneme: "bulmaca1", ad: "🪨↺ Taş sıkışınca Baştan", ne: "Taş Bahçesi'nde taş artık çözülemeyecek bir yere itilirse oyun bunu anlar: büyük düğme ↺ Baştan olur (sesli), küçük ↺ sallanır, kısa bir yazı çıkar. Basınca oda baştan kurulur. Ceza yok." },
      { deneme: "magara5", ad: "🛗 Kabinin içine girilir", ne: "Asansörün kabinine artık yürüyerek girilir (eskiden önünde duvar gibi duruyordu). Kabinin içindeyken ya da önündeyken büyük düğme Zıpla değil Asansör olur: basınca kat seçme penceresi açılır. Taşçıklar kabine girmez." },
      { deneme: "magara5", ad: "🟫💎 Topraklı kristalli küp", ne: "Madendeki elmas biçimli kristaller gitti: kristal bloğu artık toprak renkli bir küp, üstünden ve yanlarından parlak renkli küçük kristal küpler taşıyor. Kırınca yine kristal verir. Çeşmedeki kristal de küp." },
      { deneme: "magara5", ad: "↔️ Yatayda sol yürür, sağ kazar", ne: "Telefon yan tutulunca ekranın sol yarısı yalnız yürütür, sağ yarısı iş yapar: dokununca önündekini kırar, basılı tutunca kazmaya devam eder. İki el birbirini bozmaz: sağda basılı tutarken sol parmakla yürünür. Dikeyde hiçbir şey değişmedi." },
      { deneme: "magaraArena", ad: "📱 Dar telefonda üst ve alt", ne: "Madende vurulacak şeyin yuvarlak simgesi sağ sütunun en altına indi (çıkıp kaybolurken kova ve enerji çubuklarını kaydırmıyor). 360 px genişlikte (Honor 9X) Zıpla düğmesi artık sağdan taşmıyor (joystick halkası küçüldü), kalpler görev kartının altına dizildi (üstüne binmiyor), tam ekran düğmesinin bozuk görünen işareti çizim simgeyle değişti." },
    ],
  },
  {
    tur: 78, tarih: "24 Kasım 2026", baslik: "Binalar köydeki Marangoz'dan",
    maddeler: [
      { deneme: "binaKur", ad: "🪚 Çiftlik işleri Marangoz'da", ne: "Çiftlikte evin doğusundaki usta gitti. Kümes, ahır, ağıl, at ahırı kurmak, büyütmek, taşımak, çevirmek ve çok büyük kaya, ağaç, kök kaldırtmak artık köydeki Marangoz Atölyesi'nde: penceredeki yeni '🔨 Çiftlik işleri' sekmesi. Ustası köyde gezen Marangoz Usta; tezgâhta çırağı Ali satar." },
      { deneme: "binaTasi", ad: "🦅 Köyden kuşbakışı", ne: "Marangoz'da Kur ya da Taşı'ya basınca ekran çiftliğe geçer, kuşbakışı: gölgeyi sürükle, iki parmakla yakınlaştır, ↻ çevir, ✅. Çocuk köyde kalır (çiftlikte görünmez); Tamam'dan kısa bir an sonra ya da Vazgeç'le köyde Marangoz'un önüne döner." },
      { deneme: "devEngelIs", ad: "🔨 İş günü Marangoz çiftlikte", ne: "Bina yapılırken ya da çok büyük engel kaldırılırken Marangoz Usta gündüz çiftlikte işin başında çalışır (kasket, deri önlük, alet kemeri; çekiç, balyoz, balta). O gün köyde yürümez: tezgâhta '🔨 Çiftlikte' levhası, pencereyi çırak açar, sipariş verilir. İş yoksa çiftlikte kimse yok." },
      { deneme: "devEngel", ad: "🧭 Ok köy yolunu gösterir", ne: "Çok büyük engele vurunca 'Köyde Marangoz'a git 🪚' der; görev ve çözüm okları çiftlikteyken köy yolunu, köydeyken Marangoz'un tezgâhını gösterir." },
      { deneme: "binaYapim", ad: "🪵 Yapımda çit tam", ne: "Bina yapılırken bahçe çiti artık bir dolu bir boş değil, TAM çizilir (bahçe küçük görünmez); yalnız iskelenin dibindeki kareler boş." },
    ],
  },
  {
    tur: 77, tarih: "24 Kasım 2026", baslik: "Balon başın üstünde, bina yerini temizler",
    maddeler: [
      { deneme: "yeniOyun", ad: "💬 '!' balonu başa girmez", ne: "Misafir Pıtırcıkların başındaki ünlem balonu zıplarken, süzülürken ve yürürken hep başlarının üstünde kalır; Pofu (bulut) zıplayınca balon da onunla yukarı kalkar, içine girmez. Hayvanların kalbi ve ürünü, konuşma balonu da aynı kuralla." },
      { deneme: "binaKur", ad: "🌿 Gölgede temizlenecekler soluk", ne: "Bina gölgesini çalılı, taşlı ya da küçük kütüklü bir yere götür: o yabaniler beyaz bir sisin altında soluk görünür, gölge yine yeşil. Kur'a basınca hepsi gider (odun, taş vermez); çit ve topraklı bahçe tam boy çizilir. Taşıyınca da öyle; eski yer temiz kalır." },
      { deneme: "binaYapim", ad: "🔨 Yapım sürerken de temiz", ne: "Bina daha iskeledeyken (🔨 2) bahçesinin ve çitinin altındaki çalı, taş, küçük kütük çoktan temizlenmiştir. Büyük ve dev kütük ya da kaya (gümüş, altın alet isteyenler) temizlenmez, yalnız örtülür: bina taşınınca yerinde görünür. Eski kayıtta kurulu binaların altındaki küçük yabani açılışta bir kez temizlenir." },
    ],
  },
  {
    tur: 76, tarih: "24 Kasım 2026", baslik: "Asansör 5 katta bir, çeşmenin yanında",
    maddeler: [
      { deneme: "asansor", ad: "5️⃣ Duraklar 1 · 5 · 10 · 15…", ne: "Asansör artık 5 katta bir durur. Yalnız vardığın 5'in katı açılır: 17'de bıraktıysan en çok 15'ten başlarsın. 50'nin düğmesinde 💖 var." },
      { deneme: "magara5", ad: "⛲ Asansör çeşmede", ne: "Madenin içinde asansör 5, 10, 15… katlarda, çeşmenin hemen yanında. Asansörle inince önünde belirirsin; ekrana dokununca düğme paneli açılır." },
      { deneme: "magara30", ad: "💖 50. katta da asansör", ne: "Kristal Kalbi'nin katında da asansör var, Kalbin yanında." },
      { deneme: "onSalon", ad: "🧒 Kabin yüksek, kol ayrı", ne: "Asansörün kabini çocuktan uzun: başı tavana, kancaya, iplere değmez. Kırmızı kol makaradan uzakta, kendi taş tabanında." },
    ],
  },
  {
    tur: 75, tarih: "24 Kasım 2026", baslik: "Fazladan basış boşa gider, ok kızmaz",
    maddeler: [
      { deneme: "yabani", ad: "🪨 Taş kırılınca fazla basış", ne: "Taşı, kütüğü ya da otu tak tak kırdıktan hemen sonra (yarım saniye kadar) bir kez fazla basarsan hiçbir şey olmaz: önündeki çimen sürülmez, 'tarla dolu' yazmaz, ok çıkmaz. Ağaç kesince, meyve, bal ya da hayvan ürünü toplayınca da aynı." },
      { deneme: "tohumsuzTarla", ad: "💧 Sulayınca fazla basış", ne: "Tohumsuz tarlada bir kareyi sulayıp hemen bir kez daha basınca 'tohum yok' çıkmaz, dükkân oku gelmez. Bir saniye sonra yeniden basarsan uyarı bugünkü gibi gelir." },
      { deneme: "serbestTarla", ad: "🌱 Sür, sula, ek akışı aynı", ne: "Çapalayıp hemen sulamak, sonra ekmek; düğmeyi basılı tutup sıra sıra çapalamak, sulamak ya da toplamak eskisi gibi çalışır. Taşa, ağaca, meyveye basılı tutunca iş bitince düğme kendiliğinden tarlaya geçmez: parmağını kaldırıp yeniden bas." },
      { deneme: "serbestTarla", ad: "🛒 Ok yalnız gerçekten takılınca", ne: "Dükkân oku (tarla dolu, tohum yok) artık hızlı tak tak basışlarla değil, aralıklı üç ayrı basışla aynı engele takılınca çıkar. 'Tarla dolu' oku için son işten bu yana iki saniye geçmiş olmalı." },
    ],
  },
  {
    tur: 74, tarih: "24 Kasım 2026", baslik: "Olta köprüye düşmez",
    maddeler: [
      { deneme: "orman", ad: "🌉 Köprüye bakınca köprünün işi", ne: "Evin batısındaki orman köprüsünün başında köprüye bakınca düğme 🎣 değil 'Orman' der. Köprünün altındaki su balık suyu sayılmaz; şamandıra artık tahtanın üstüne düşmez." },
      { deneme: "orman", ad: "🎣 Köprünün yanından balık", ne: "Köprünün kuzeyinde ya da güneyinde kıyıdan suya bakınca balık tutulur; şamandıra açık suya düşer, köprüye değil. Doğu Adası köprüsünde de aynı." },
      { deneme: "mercan", ad: "🤿 İskele bugünkü gibi", ne: "Doğu Adası iskelesinin yanlarından balık tutulur, ucundan denize bakınca dalış düğmesi çıkar; değişmedi." },
    ],
  },
  {
    tur: 73, tarih: "24 Kasım 2026", baslik: "İnşaatçı geldi: kocaman kaya günlerce kırılır",
    maddeler: [
      { deneme: "devEngelCiftci", ad: "👷 Çiftçi'nin yerinde İnşaatçı", ne: "Evin doğusundaki adam artık İnşaatçı Osman: sarı baret, parlak şeritli turuncu iş yeleği, belinde alet kemeri, elinde çekiç. Binaları o kurar, büyütür, taşır; çok büyük kaya, ağaç ve kökü de o kaldırır. Düğmeler ve yazılar 'İnşaatçı' der." },
      { deneme: "devEngelCiftci", ad: "🔨 Kaldır = iş başlar", ne: "'Kaldır'a basınca para düşer, kısa bir onay sesi ve 'Usta işe başlıyor · N gün' çıkar; engel hemen kalkmaz. Kocaman kaya 4 gün, devrilmiş koca ağaç 3 gün, dev ağaç kökü 3 gün sürer. Pencerede işi süren engelin yanında 🔨 ve kalan gün." },
      { deneme: "devEngelIs", ad: "🪨 Usta orada çalışır", ne: "Gündüz İnşaatçı engelin önünde durur: kayaya balyozla vurur (taş parçaları uçar, yakındayken 'güm' ve kaya kırılma sesi), ağaca ve köke baltayla (talaş, arada testere sesi). Engel her gün biraz ufalır: kaya çöker, çatlar, sonra tepe taşı kalkar, ikiye yarılır; ağaç uçtan dilim dilim kesilir, kök alçalır. Üstünde 🔨 ve kalan gün. İş bitene kadar içinden geçilmez." },
      { deneme: "devEngelIs", ad: "🎉 Bitince sabah kutlama", ne: "Son günün sabahı engel kalkmış olur: kamera oraya gider, konfeti ve kısa kutlama, '+40 🪨' ya da '+30 🪵'. Anında 'tıt tıt' yok; asıl kutlama iş bitince." },
      { deneme: "devEngelCiftci", ad: "⏳ Tek usta, işler sırayla", ne: "Usta bir kerede tek iş yapar. Bina yapımı önce gelir: kümes yapılırken kaya işi bekler. İki engel verirsen önce verdiğini bitirir. Bekleyen işin satırında ⏳ ve tek satır: 'Usta şu an 🐔 Kümes işinde, sonra gelir'." },
    ],
  },
  {
    tur: 72, tarih: "24 Kasım 2026", baslik: "Binayı kuşbakışı yerleştir",
    maddeler: [
      { deneme: "binaKur", ad: "🦅 Kuşbakışı", ne: "Çiftçi'de Kur ya da Taşı'ya basınca kamera yukarı çıkar, çiftliğin geniş bir kısmı görünür. Çocuk yürümez, gölge onu izlemez; gölge çocuğun yakınındaki ilk uygun yerde başlar." },
      { deneme: "binaKur", ad: "👆 Parmakla taşı", ne: "Gölgeye dokunup sürükle: kare kare kayar. Boş bir yere dokunursan gölge oraya gelir. Boş yerde sürüklersen harita kayar; iki parmakla yakınlaşır, uzaklaşır (bilgisayarda fare tekerleği)." },
      { deneme: "binaTasi", ad: "✔ Tamam", ne: "Altta büyük ✖ Vazgeç, ↻ Çevir ve ✔ Tamam. Tamam yalnız gölge yeşilken basılır. Kırmızıysa gölgenin üstünde nedeni çıkar: 🌱 tarla, 🏠 bina, 🛤️ yol, 💧 su, 🌳 ağaç, 🪨 büyük engel. Tamam'dan ya da Vazgeç'ten sonra kamera çocuğa döner." },
    ],
  },
  {
    tur: 71, tarih: "24 Kasım 2026", baslik: "Gölge titremez, asansörde ayak batmaz, duraklar 3'ün katı",
    maddeler: [
      { deneme: "hayvanGolge", ad: "🐔 Gölge yanıp sönmez", ne: "Tavuk, inek, koyun, at, Pıtırcık, köylüler ve çocuk yürürken altındaki gölge artık yanıp sönmez: gölge yerden, kümesin önündeki çiğnenmiş topraktan ve tarladan biraz yukarıda durur. Hayvan zıplayınca gölgesi yerde kalır." },
      { deneme: "onSalon", ad: "🦶 Asansörde ayak batmaz", ne: "Asansöre binen çocuğun ayakları artık platformun tahtasına gömülmez; tahtanın biraz üstünde durur, inişte de." },
      { deneme: "asansor", ad: "3️⃣ Duraklar 3'ün katı", ne: "Asansör durakları 1, 3, 6, 9, 12, 15, 18… Yalnız vardığın 3'ün katı kat açılır: 17'de bıraktıysan 15'ten başlarsın, 18'e varınca 18 açılır. 'Kaldığın kat' düğmesi kalktı; kuyu ağzı hep 1. kata iner. Madenin içinde asansör 3, 6, 9… katlarda; çeşmeli dinlenme katları yine 5, 10, 15…" },
    ],
  },
  {
    tur: 70, tarih: "24 Kasım 2026", baslik: "Madenin ön salonu ve tahta asansör",
    maddeler: [
      { deneme: "onSalon", ad: "🛗 Önce ön salon", ne: "Köydeki maden ağzından girince artık doğrudan madene inilmez: önce fenerli, ahşap destekli küçük bir giriş mağarası. İçinde tahta asansör, kuyu ağzı ve Madenci'nin ilan panosu var. Arkadaki çıkış köye döner." },
      { deneme: "onSalon", ad: "⬇️ Kuyu ağzı 1. kata", ne: "Karşıdaki kuyu ağzından 1. kata inilir (5. kata varmadan önce kaldığın kata). Kaldığın kat asansörde parlar." },
      { deneme: "onSalon", ad: "🔘 Tahta asansör, düğme paneli", ne: "Asansör artık hep A2 tahta asansör, kat seçme ekranı B1 pirinç düğmeler. Kata dokununca platform kuyuya iner. Örnek seçme satırları ve sağdaki şerit kalktı." },
      { deneme: "asansor", ad: "⬆️ Yukarı çıkınca salon", ne: "Madende giriş merdiveninden çıkınca ya da asansörde 🏡⬆️'ye basınca ön salona dönersin; 5, 10, 15. katlardaki asansör de aynı tahta asansör." },
    ],
  },
  {
    tur: 69, tarih: "24 Kasım 2026", baslik: "Çok büyük kaya, ağaç ve kök: Çiftçi kaldırır",
    maddeler: [
      { deneme: "devEngel", ad: "🪨 Çok büyük engeller", ne: "Güney çayırının kenarlarında ve uzak köşelerinde dokuz kocaman şey var: üç kocaman kaya (2×2 ya da 3×2 kare), üç devrilmiş koca ağaç gövdesi (4 kare uzunluğunda, ucunda kök tabağı) ve üç dev ağaç kökü (kökleri yere yayılır). İçlerinden geçilmez." },
      { deneme: "devEngel", ad: "🧑‍🌾 Aletle kırılmaz", ne: "Altın balta ya da kazmayla vursan da kırılmaz: kısa yazı 'Çok büyük! Çiftçi'ye git' çıkar, simgesi 🧑‍🌾. Üst üste vurunca yazı yinelenmez; üçüncüde ok Çiftçi'yi gösterir. Büyük ve dev kütük/kaya eskisi gibi baltayla, kazmayla kırılır." },
      { deneme: "devEngelCiftci", ad: "💰 Çiftçi parayla kaldırır", ne: "Çiftçi'nin penceresinde 'Çok büyük engeller' listesi: kocaman kaya 500 altın → 40 taş, devrilmiş koca ağaç 450 → 30 odun, dev ağaç kökü 350 → 25 odun. Anında kalkar; az önce vurduğun en üstte." },
      { deneme: "kutukBoy", ad: "📏 Temizleme ekibi boya göre", ne: "Marangoz'un ekibi kütük ve kayayı artık boyuna göre ücretlendirir: küçük 60, büyük 120, dev 200 altın (ot, çalı, taş 25)." },
      { deneme: "yeniOyun", ad: "🧱 Eski oyunlar", ne: "Eski oyunda o karelerde tarla, bina ya da bahçe varsa, ya da engel bir yolu kapatacaksa o engel hiç çıkmaz; karar bir kez verilir, değişmez. Ot, çalı, taş, kütük ve kayaların yeri değişmedi." },
    ],
  },
  {
    tur: 68, tarih: "24 Kasım 2026", baslik: "İngilizce düğme yazısını dinle 🔊",
    maddeler: [
      { deneme: "tohumsuzTarla", ad: "🔊 Büyük düğmenin köşesinde", ne: "İngilizce kipte büyük düğmenin sol üst köşesinde küçük 🔊 var. Basınca düğmedeki yazı ('No seeds', 'Field full', 'Clear', 'Jump'…) sesli okunur. Kendiliğinden okunmaz; düğmenin işini de yapmaz. Türkçe kipte yok." },
      { deneme: "tohumsuzTarla", ad: "🌱 Tohum baloncuğunda da", ne: "Tohum yokken tohum düğmesine basınca açılan 'No seeds — 🛒' yazısının yanında da 🔊 var. Sayılar okunmaz, yalnız kelimeler." },
    ],
  },
  {
    tur: 67,tarih: "24 Kasım 2026", baslik: "Binanın önündeki toprak çitli bahçe",
    maddeler: [
      { deneme: "binaCit", ad: "🪵 Toprak bahçenin çiti", ne: "Kümesin, ahırın ve at ahırının kapısının önündeki toprak alanın etrafında alçak tahta çit var (binaya değen yanı çitsiz). O toprak alan da binanın yeri sayılır." },
      { deneme: "binaCit", ad: "🚪 Çitte açık giriş", ne: "Çitin binanın karşısındaki kenarında, kapının hizasında iki karelik açık giriş var: oradan bahçeye girip kapıya yürürsün. Çitin içinden geçilmez." },
      { deneme: "binaCit", ad: "🐔 Hayvanlar bahçede kalır", ne: "Tavuklar, inekler ve at yalnız toprak bahçede gezinir; girişten dışarı çıkmaz." },
      { deneme: "binaTasi", ad: "🚚 Gölgede çit de var", ne: "Kur ya da Taşı derken gölge binayla birlikte çiti de gösterir; ↻ ile çevirince çit de döner. Çitin ya da girişin önü yola, tarlaya, göletin kıyısına ya da başka binaya düşerse gölge kırmızı olur." },
      { deneme: "binaTasi", ad: "🧱 Eski kurulmuş binalar", ne: "Çitten önce kurulmuş bir binanın çiti tarlaya ya da başka binaya düşerse o karelere çit konmaz; girişine yol yoksa o binanın çiti hiç çizilmez. Hiçbir yer kapanmaz." },
    ],
  },
  {
    tur: 66, tarih: "24 Kasım 2026", baslik: "Çalı ve taşın içinden geçilmez",
    maddeler: [
      { deneme: "yabani", ad: "🚧 Çalı, taş, kütük, kaya engel", ne: "Çiftlikte çalının, taşın, kütüğün ve iri kayanın (büyük ve dev olanlar da) içinden artık geçilmez: çocuk önünde durur. Yerdeki otun içinden yine geçilir." },
      { deneme: "yabani", ad: "🪓 Önünde durup vur", ne: "Engelin önünde durunca düğme 'Temizle' der; vura vura temizlenince kare yeniden yürünür." },
      { deneme: "yabani", ad: "🐔 Herkes aynı kuralla", ne: "Hayvanlar, Pıtırcıklar, Çiftçi ve at da çalı ve taşın içinden geçmez; keşif ve hazine yerleri onların üstüne düşmez." },
      { deneme: "yeniOyun", ad: "🛟 Sıkışma yok", ne: "Ev, dükkân, gölet, köprü, köy yolu ve Pıtırcık evlerinin yolu açık. Binayı çalı ve taşların arasına kurarsan, kapısına giden yolu kapatan birkaç çalı ya da taşın içinden geçilir (yerinde durur, temizlenebilir). Eski oyunda çalıların arasında kaldıysan dışarı çıkan yol da öyle açılır. Işınlanınca (uyku, köy, maden, deneme) bir engelin üstüne düşersen en yakın boş kareye geçersin; Pıtırcıklar da." },
    ],
  },
  {
    tur: 65, tarih: "24 Kasım 2026", baslik: "Ok varana dek kalır, tarla sayısı geri geldi",
    maddeler: [
      { deneme: "tohumsuzTarla", ad: "🧭 Ok kaybolmaz, yanında simge", ne: "Tohum yokken üçüncü basışta çıkan ok artık birkaç saniyede kaybolmaz: sen dükkâna varana ya da tohum gelene dek kalır. Okun üstünde neyi gösterdiği yazar: 🛒 dükkân, 💧 gölet, 🛏️ ev. Dükkân ekranın dışındaysa ok kenarda durur." },
      { deneme: "tohumsuzTarla", ad: "🎯 Görev oku çözümü gösterir", ne: "Görev '4 havuç tohumu ek' ama tohum yoksa sarı ok artık çocuğun başında durmaz; baştan dükkânı 🛒 simgesiyle gösterir. Sulama görevinde kova boşsa göleti 💧 gösterir. Tek ok, zıplamaz, yerinde hafifçe süzülür." },
      { deneme: "tohumsuzTarla", ad: "🔢 Tarla sayısı hep görünür", ne: "Sürülmemiş çimene dön: düğmede 'Tarla dolu' ve altında 24/24 yazar (eski kayıtta sınır aşılmışsa gerçek sayı, ör. 50/24). Basınca o sayı sallanır; küçük yaşta ve Sakin kipte daha büyük." },
      { deneme: "onSalon", ad: "⏬ İnişte oyun durur", ne: "Kat seçince asansör inerken çocuk yürümez, eylem düğmesi çalışmaz; kata bir kez inilir." },
      { deneme: "asansor", ad: "🪜 Asansör merdivenin yanında", ne: "Madenin içinde (5, 10, 15… katlar ve en dip) asansör artık giriş merdiveninin hemen yanında; asansörle inince tam yanında belirirsin. Gerçek oyunda da böyle." },
    ],
  },
  {
    tur: 64, tarih: "24 Kasım 2026", baslik: "Hedef simgesi yalnız bir şeyin önünde",
    maddeler: [
      { deneme: "serbestTarla", ad: "🌾 Çimende simge yok", ne: "Boş çimende, boş toprakta ve tarla doluyken önünde yuvarlak simge de çerçeve de çıkmaz. Tarlada yalnız iş varken çıkar: susamış ekin, tohum varken boş toprak, olgun ekin." },
      { deneme: "yabani", ad: "🪨 Şeylerin önünde simge", ne: "Taş, ot, çalı, kütük, ağaç, su, hayvan, Pıtırcık, kapı, sandık, dükkân gibi bir şeyin önünde durunca simge çıkar." },
      { deneme: "yabani", ad: "🚶 Yürürken gizli", ne: "Yürürken simge ve çerçeve görünmez; durunca yaklaşık 0,3 saniye sonra yumuşakça belirir. Madende değişiklik yok." },
      { deneme: "tohumsuzTarla", ad: "🔒 Tarla dolu: sayı yok", ne: "Tarla doluyken düğme yalnız 'Tarla dolu' der. Eski oyunda tarlası sınırdan büyük olanın düğmesinde artık '50/24' gibi sayı çıkmaz; fazla kareler ekinleriyle kalır." },
    ],
  },
  {
    tur: 63, tarih: "24 Kasım 2026", baslik: "Köy yolu karada, kenardan köye",
    maddeler: [
      { deneme: "koyYolu", ad: "🌿 Yol karada", ne: "Köy yolu artık denizin üstünde ince bir dil değil: iki yanı çimenli bir çayır şeridinde, kıyısı kumsal. Yol boyunca çiçek, ot, çalı ve fenerler; yol haritanın üst kenarına kadar toprak." },
      { deneme: "koyYolu", ad: "🚪 Kemer yolun ortasında", ne: "Köy kapısı (kemer) yolun ortasında durur; çocuk altından geçip yürümeyi sürdürür." },
      { deneme: "koyYolu", ad: "📷 Kamera kenarda durur", ne: "Yolun ucuna yaklaşınca kamera durur (haritanın kenarı ekranın üst üçte birinde). Çocuk kenarın ötesindeki yolda iki adım yürür, ekran kısaca kararır, köye geçilir. Kenarın ötesinde çimen, yol ve ağaçlar görünür. Bahçede kamera eskisi gibi." },
      { deneme: "koyGiris", ad: "🏘️ Köye alttan giriş", ne: "Köyde ekran açılırken çocuk güney kenarının ötesindeki yoldan (alttaki düğmelerin üstünde) köyün içine yürür. Köyden çıkarken kamera durur; çocuk kenarın ötesindeki yolda yürüyünce ekran kararır, çiftlikte yolun ucunda kenarın ötesinden içeri yürür." },
      { deneme: "guneyKapi", ad: "🚧 Güney kapısı çitli", ne: "Güney yolunun sonundaki kapının iki yanı artık deniz değil: çalı çiti ve çimen; kapının ötesinde yol ve kara sürer." },
    ],
  },
  {
    tur: 62, tarih: "24 Kasım 2026", baslik: "Köy yolu köprünün ötesinde",
    maddeler: [
      { deneme: "koyYolu", ad: "🌉 Köprü baştan sağlam", ne: "Doğu Adası köprüsü artık kırık değil; ilk günden geçilir. Köprü onarma işi ve görevi kalktı; fidan, kovan ve dalış maskesi kendi seviyesinde açılır. Eski oyunda da köprü sağlam." },
      { deneme: "koyYolu", ad: "🛤️ Köye yukarı çıkan yol", ne: "Köprüyü geçince hemen sağdan yukarı (kuzeye) bir yol çıkar: meyve bahçesinin batısından denize uzanır. Başında köy tabelası, boyunca fenerler, ucunda köy kapısı. Ucuna yürüyen çocuk köye girer." },
      { deneme: "koyGiris", ad: "🏘️ Köyden dönüş yeni yola", ne: "Köyden çıkan çocuk yeni yolun ucunda belirir, yüzü aşağıya (çiftliğe) dönük. Baykuş açılışta 'Köprüden sonraki yol köye çıkar' der, kamera o yola kayar; köydeki işlerin oku çiftlikte bu yolu gösterir." },
      { deneme: "guneyKapi", ad: "🚧 Güney yolu şimdilik kapalı", ne: "Tarlanın güneyindeki eski yol ve patika duruyor ama köye gitmiyor: patikanın başında çizgili boş tabela, yolun sonunda kapalı ahşap kapı. İleride yeni bir yere açılacak." },
    ],
  },
  {
    tur: 61, tarih: "24 Kasım 2026", baslik: "Büyük ve dev kütükler, kayalar",
    maddeler: [
      { deneme: "kutukBoy", ad: "🪵 İki kütük biçimi bir arada", ne: "Yerdeki kütüklerin yarısı devrilmiş gövde, yarısı kesik kütük; hangisinin nerede olduğu hep aynı. Köydeki kütükler de öyle. Ayar panelindeki 'Yerdeki kütük biçimi' kalktı." },
      { deneme: "kutukBoy", ad: "📏 Büyük ve dev kütük", ne: "Güney çayırının uzak yerlerinde bazı kütükler büyük (gümüş balta), en uzaktakilerin bazıları dev (altın balta, yosunlu ve mantarlı). Odun: küçük 4, büyük 8, dev 14; büyüdükçe daha çok vuruş ister. Eve yakınlar hep küçük." },
      { deneme: "kutukBoy", ad: "⛰️ Büyük ve dev kaya", ne: "İri kayalar da öyle: büyük olan gümüş kazma, dev olan altın kazma ister. Taş: 5 / 10 / 16." },
      { deneme: "kutukBoy", ad: "🥈 Hangi alet lazım, belli", ne: "Aletin yetmiyorsa hedef simgesi çizik balta ya da kazma, köşesinde 🥈 ya da 🥇; düğme ve uyarı 'Gümüş balta lazım' gibi kısa söyler." },
    ],
  },
  {
    tur: 60, tarih: "24 Kasım 2026", baslik: "Hedef önceden belli, uyarı bir kez",
    maddeler: [
      { deneme: "tohumsuzTarla", ad: "🎯 Önündeki hedefte simge", ne: "Çiftlikte ve köyde önündeki şeyin (tarla karesi, ağaç, ot, hayvan, kapı, tezgâh…) karesinde ince çerçeve, üstünde küçük iş simgesi var. Yapılamıyorsa çerçeve kesik, simge eksik olanı gösterir (çizik 🌱 tohum, çizik 🪣 su, 🔒). Yürürken soluk, durunca net." },
      { deneme: "tohumsuzTarla", ad: "🔁 Aynı uyarı üst üste çıkmaz", ne: "Aynı sebep ilk kez kısa yazıyla söylenir; birkaç saniye içinde yine basılırsa yazı çıkmaz, eksik olan (tohum düğmesi, su çubuğu, enerji) sallanır ve yumuşak bir tok sesi gelir. 7 yaş altında ve Sakin kipte sallanma daha büyük, parlar." },
      { deneme: "tohumsuzTarla", ad: "🧭 Üçüncüde çözüm oku", ne: "Aynı eksiğe art arda üçüncü kez takılınca ok birkaç saniye çözümü gösterir: tohum yoksa ya da tarla doluysa dükkân, su yoksa gölet, enerji yoksa ev." },
    ],
  },
  {
    tur: 59, tarih: "23 Kasım 2026", baslik: "Madende zıplama düğmesi ayrıldı",
    maddeler: [
      { deneme: "ziplaPilot", ad: "🦘 Büyük düğme zıplar, ekran kazar", ne: "Madende sağ alttaki büyük düğme hep zıplatır; kazmak için ekrana dokunulur ya da basılı tutulur. Kazma ↔ zıpla anahtarı kalktı, canavarlı katta da bir şey değişmez. Vurulacak şeyin ikonu sağ üstte küçük bir yuvarlakta. PC'de Boşluk zıplar, E / tık vurur." },
    ],
  },
  {
    tur: 58, tarih: "23 Kasım 2026", baslik: "Köye giden yol: geçit kalktı, patika geldi",
    maddeler: [
      { deneme: "koyGiris", ad: "🛤️ Köy yolu köyün kapısına iner", ne: "Köy yolundan aşağı inen çocuk köye yine alttaki kapıdan girer ve caddeden yukarı yürür; maden ağzı köyün üstünde, caddenin ucunda. Köyden çıkınca hep köy yolunun sonuna dönülür. Köyün kenarlarının ötesi de çizili: yukarıda dağ, aşağıda yol ve çimen sürer." },
      { deneme: "koyYolu", ad: "🥾 Evden köye patika", ne: "Evin önündeki yoldan dükkânın yanından güneye bir toprak patika iner, eski tarlanın doğusundan dolaşıp köy yoluna bağlanır. Başında ev resimli köy tabelası, boyunca fenerler, köy yolunun sonunda kırmızı damlı köy kapısı var." },
      { deneme: "yeniOyun", ad: "🚫 Dağdaki geçit kalktı", ne: "Evin yanındaki tepede 'Köye git' kapısı yok. Baykuş açılışta 'Güneydeki yol köye iner' der, kamera köy yoluna kayar; köydeki işlerin oku çiftlikte köy yolunu gösterir." },
    ],
  },
  {
    tur: 57, tarih: "23 Kasım 2026", baslik: "Binalar günlerle yapılır",
    maddeler: [
      { deneme: "binaYapim", ad: "🔨 İskele ve Çiftçi'nin çekici", ne: "Kur'a ya da Büyüt'e basınca bina bir anda çıkmaz: yerinde iskele ve yarım duvar, üstünde 🔨 ve kalan gün. Kurmak 2 gün, 2. kademe 2 gün, 3. kademe 3 gün; o günün sabahı biter (konfeti, kısa ses). Çiftçi gündüz iskelenin önünde çekiç vurur, yakındayken tak tak ve testere sesi gelir; onunla orada da konuşulur." },
      { deneme: "binaYapim", ad: "🐑 Yapılırken neler olur", ne: "Kurulan binaya girilmez, hayvanı dükkânda 🔨 der, taşınmaz. Büyüyen bina eski hâliyle çalışır (hayvanlar içinde, odaya girilir); büyüyen ağılın yeni yeri baştan ayrılır, oraya bina ya da tarla konmaz. Eski kayıttaki binalar bitmiş sayılır." },
      { deneme: "binaKur", ad: "🧑‍🌾 Çiftçi'den kur, iki gün bekle", ne: "Çiftçi'nin penceresinde yapımı süren binanın satırında Büyüt ve Taşı yerine 🔨 ve kalan gün durur." },
    ],
  },
  {
    tur: 56, tarih: "23 Kasım 2026", baslik: "Binalar çevrilir",
    maddeler: [
      { deneme: "binaTasi", ad: "↻ Binayı çevir", ne: "Kur'da ya da Taşı'da gölgenin yanındaki ↻ düğmesi binayı 90° çevirir: kapı güneye, batıya, kuzeye ya da doğuya bakar. Uzun ahır yan dönünce dikine uzanır. Yeşil/kırmızı kuralı çevrilmiş alana ve kapının önüne göre. Çevirmek bedava." },
      { deneme: "binaYon", ad: "🧭 Her şey kapıyı izler", ne: "Kümes doğuya, ahır batıya, ağıl kuzeye, at ahırı doğuya bakıyor. Hayvanların gezdiği toprak yol, kapı önü, odadan çıkış (dışarı bakarak), atın bekleme yeri, at ahırının açık yüzü, ağılın çit kapısı ve yaylaya çıkış kapının yönünde. Odaların içi aynı." },
    ],
  },
  {
    tur: 55, tarih: "23 Kasım 2026", baslik: "Ağacın dibine yürünür, yerdeki kütük yeni",
    maddeler: [
      { deneme: "ciftlikAgac", ad: "🌳 Ağacın dibinde kesersin", ne: "Fidanların yaprakları bir blok yukarıda: çocuk yaprakların altına girer, yalnız gövdenin karesi geçilmez. Ağacı gövdenin yanında durup ona bakınca kesersin (eskiden iki kare öteden kesiyordu)." },
      { deneme: "yabani2", ad: "🪵 Yerdeki kütük", ne: "Çayırdaki kütük artık devrilmiş bir ağaç gövdesi: kabuklu, uçlarında halkalar, üstünde dal ucu ve yosun; ya da kesik kütük (kökleri, filizi, yongaları). (Tur 61'den beri ikisi karışık; ayar seçeneği kalktı.)" },
    ],
  },
  {
    tur: 54, tarih: "23 Kasım 2026", baslik: "Odanın eşyası satıcıdan alınır",
    maddeler: [
      { deneme: "binaEsyaSatici", ad: "⚒️ Eşyayı satıcıdan al", ne: "Kümesin, ahırın ve at ahırının eşyaları artık köydeki satıcılarda: Demirci'de fener, inek çanı, nal tablosu, horoz rüzgârgülü; Manav'da çiçekli saksı, büyük saman yığını; Marangoz'da (Ev · Mobilya) yuva örtüsü, ahır tabelası, eyer askısı, yele fırçası. Pencerenin altında '🐔 Bina eşyaları'. Fiyat aynı; alınca eşya odasına kendiliğinden konur. Bina kurulu değilse satır kilitli." },
      { deneme: "binaIci", ad: "🚪 Odada düğme satıcıyı söyler", ne: "Odadaki kesik çizgili boş yerin önünde düğme artık satın almaz, altın düşmez: kimden alınacağını söyler (⚒️ Demirci'den al gibi)." },
    ],
  },
  {
    tur: 53, tarih: "23 Kasım 2026", baslik: "Kümese, ahıra, at ahırına girilir",
    maddeler: [
      { deneme: "binaIci", ad: "🚪 Binaların içi", ne: "Kümesin, ahırın ve at ahırının kapısının önünde kapıya bakınca düğme 'Gir' olur; içeride yuva rafı, tünek, inek bölmeleri, yemlik, at bölmesi, su teknesi var. Aşağıdaki kapıdan çıkınca binanın önüne dönersin." },
      { deneme: "binaIci", ad: "🌕 Akşam hayvanlar içeri girer", ne: "Saat 19 olunca tavuklar ve inekler kapıya yürüyüp içeri girer, at da (binilmemişse) at ahırına. Dışarıda görünmezler; içeride aynı düğmeyle toplanır ve sevilir. Kümeste hazır yumurta yuva rafında da görünür. Sabah yine dışarıdalar." },
      { deneme: "binaIci", ad: "🐄 İçeride hayvanlar ayrı durur", ne: "Odadaki tavuklar ve inekler birbirinin içine girmez: her biri boş bir yere gider, gezinirken de ötekilerden uzak durur." },
      { deneme: "binaIci", ad: "🪙 Odaya eşya al", ne: "Her odada yerde soluk, kesik çizgili boş yerler var. Önünde durunca düğme fiyatı gösterir (🪙 300 gibi); basınca eşya gelir ve kayıtta kalır. Fener alınan oda gece sıcak ışıkla aydınlanır." },
    ],
  },
  {
    tur: 52, tarih: "23 Kasım 2026", baslik: "Hayvanların yeri belli",
    maddeler: [
      { deneme: "binaKur", ad: "🐑 Ağıl büyüdükçe genişler", ne: "Koyun ağılı her büyütmede bir kare genişler (6, 7, 8 kare): koyunlar sıkışmaz. Yanında yer yoksa Çiftçi önce taşımanı söyler." },
      { deneme: "binaKur", ad: "🐾 Kapının önü toprak yol", ne: "Kümes, ahır, at ahırı ve ağılın kapısının önü sarımsı, samanlı toprak görünür (ana yoldan ayrı renk): orası hayvanların gezdiği yer. Oraya çapa vurulmaz, fıskiye konmaz, ot çıkmaz. Önünde tarla olan yere bina kurulmaz (gölge kırmızı olur)." },
      { deneme: "binaKur", ad: "🐔 Kümesin önü genişledi", ne: "Kümes ve ahırın önündeki gezinme yeri 3 sıradan 4 sıraya çıktı: soru açıkken tavuklar üst üste sıkışmaz." },
    ],
  },
  {
    tur: 51, tarih: "22 Kasım 2026", baslik: "Binaları Çiftçi kurar, istediğin yere taşırsın",
    maddeler: [
      { deneme: "binaKur", ad: "🧑‍🌾 Binalar hazır gelmez", ne: "Çiftlikte hazır kümes ve ahır yok. Evin doğusunda Çiftçi Osman duruyor: penceresinde kümes, ahır, koyun ağılı ve at ahırı; her birinin altın, odun ve taş bedeli yazar, eksik olan kırmızı görünür. Kurulunca Büyüt ve Taşı çıkar." },
      { deneme: "binaKur", ad: "👣 Yerini sen seçersin", ne: "Kur'a basınca binanın gölgesi karakterin önüne gelir: yeşilse oraya kurulur, kırmızıysa olmaz. Yürüyerek ya da ekrana dokunarak gezdirilir, ✅ Kur ile kurulur (bedel o an düşer), ✖ İptal ile vazgeçilir." },
      { deneme: "binaTasi", ad: "🚚 Binalar taşınır", ne: "Kurulu bina bedavaya taşınır: Çiftçi'nin penceresinde ya da köydeki Marangoz'un 'Binaları taşı' sekmesinde Taşı (köydeyken basılırsa çiftliğe, evin önüne geçersin). Hayvanlar yeni yerin önüne gider. Binanın altındaki ot, taş, kütük silinmez: bina taşınınca yerinde durur. Tüccarın arabasının yerine bina kurulmaz." },
      { deneme: "binaKur", ad: "🐑 Koyun ağılı ve at ahırı yeni", ne: "Koyunlar artık ahırda değil, 6×6 çitli ağılda yaşar (ağıl yoksa yayla da yok); at kendi at ahırının önünde bekler. Kümes ve ahırın önündeki gezinme yeri genişledi: 3. kademede 12 tavuk, 9 inek sığar." },
    ],
  },
  {
    tur: 50, tarih: "22 Kasım 2026", baslik: "Tarla sınırı, çimen tohumu, yavaş temizlik",
    maddeler: [
      { deneme: "serbestTarla", ad: "🔒 Tarla çapa kadar büyür", ne: "Tarla en çok tahta çapayla 24, altın çapayla 60, kristal çapayla 120 kare olur. Düğme 'Çapala 18/24' gibi sayıyı gösterir; dolunca 'Tarla dolu' der. Basılı tutunca çapa artık saniyede bir kare sürer." },
      { deneme: "serbestTarla", ad: "🌿 Çimen tohumu", ne: "Tohum tepsisinde bedava, sınırsız 🌿 var: seçip boş toprağa basınca kare çimene döner, tarlada bir yer açılır. Ekili kareye işlemez." },
      { deneme: "yabani", ad: "🪓 Temizlemek vuruş ister", ne: "Ot tek vuruş; çalı 3, taş 4, kütük 6, iri kaya 8 vuruşta gider (iyi balta ve kazmayla daha az). Kalan vuruş uçan sayıyla görünür; enerji yalnız ilk vuruşta harcanır." },
    ],
  },
  {
    tur: 49, tarih: "22 Kasım 2026", baslik: "Denge: ekinler yavaş, ucuz; maden cevheri sağlam",
    maddeler: [
      { deneme: "serbestTarla", ad: "🌱 Ekinler iki kat yavaş büyür", ne: "Her ekinin büyüme süresi ikiye katlandı: havuç 4 gün, patates 6, karpuz ve balkabağı 12. Çilek, domates gibi yeniden verenler de iki kat geç verir. Meyve ağacı 24 gecede büyür." },
      { deneme: "tohumcu", ad: "🪙 Tohumlar ve ürünler daha ucuz", ne: "Tohum fiyatları ve ürünlerin satış fiyatları yüzde 40 düştü (havuç tohumu 3, havuç 8 altın). 4 saatlik oyunda çiftlikten gelen altın aşağı yukarı yarıdan aza indi." },
      { deneme: "madenMagara", ad: "⛏️ Cevher taşları daha sağlam", ne: "Cevherli taş artık düz taşın iki buçuk katı sağlam: tahta kazmayla ilk katlarda taş 3, bakır 8 vuruş (Sakin kipte 2 ve 5). Basılı tutunca bakır 2 saniyede kırılır; iyi kazma vuruşu azaltır." },
      { deneme: "yeniOyun", ad: "🌾 Ambar ve değirmen", ne: "Yel Değirmeni onarılınca hayvanlar samanı yemediği için ambar dolu kalıyor, 'Ambara 5 buğday koy' görevi takılıyordu. Artık ambar doluyken konan buğdayı değirmen öğütür, görev ilerler." },
    ],
  },
  {
    tur: 48, tarih: "22 Kasım 2026", baslik: "Serbest tarla: başta tarla yok, istediğin yeri çapala",
    maddeler: [
      { deneme: "serbestTarla", ad: "🌾 Hazır tarla yok", ne: "Yeni oyunda dikdörtgen tarla yok. Evin önündeki ve güney çayırındaki çimenin her karesi, üstünde bir şey yoksa çapalanır: tarlayı sen istediğin yerde, istediğin biçimde açarsın. Evin hemen önünde 3×3 boş çimen hazır." },
      { deneme: "yabani", ad: "🌿 Yabani öbekler", ne: "Çimenin kabaca 10 karesinden 4'ünde ot, çalı ya da taş öbekleri var (arası boş). Evin yakınında yalnız ot, çalı ve taş; ot aletsiz ve enerjisiz yolunur, hiçbir şey vermez. Çalı sepete saman (🍃), taş taş verir." },
      { deneme: "serbestCayir", ad: "🪓 Güney çayırında kütük ve kaya", ne: "Kütük bakır balta, iri kaya bakır kazma ister; yalnız güney çayırında durur ve evden uzaklaştıkça artar." },
      { deneme: "serbestTarla", ad: "🍃 Ot yeniden çıkar", ne: "Boş bırakılan çimende (sürülmemiş, ekinsiz) 10 günden sonra arada bir ot çıkar; aynı anda çimenin onda birinden fazlası otlu olmaz. Taş, çalı, kütük ve kaya bir kez temizlenince biter. Sürülen toprak çimene dönmez." },
      { deneme: "marangoz", ad: "🪚 Marangoz en yakın 12 kareyi temizler", ne: "Köydeki Marangoz'un Gelişim bölümünde 'Yabani şeyleri temizlet': ekip evinin önüne en yakın 12 yabani kareyi temizler (ot, çalı, taş 25; kütük, kaya 60 altın). Alet ve enerji istemez." },
      { deneme: "hasatSoru", ad: "🧺 Hasat sorusu her yerde", ne: "Olgun ekinler nerede olursa olsun (tarla artık bir dikdörtgen değil) hasat sorusunun kartları onların üstüne iner." },
      { deneme: "serbestTarla", ad: "💾 Eski kayıt tarlasını kaybetmez", ne: "Eski kayıttaki tarla (6×4, 8×6 ya da 12×8) olduğu gibi sürülü kalır, ekinler yerinde. Tarla yatakları sürülü kareye döndü; elde kalan ya da çimen dışındaki yatağın parası geri verildi. Görevler: 'tarlayı büyüt' yerine '12 yabani şey temizle', 'Tarlan 24 kare olsun', '40 yabani şey temizle', 'Tarlan 60 kare olsun' (eskisini bitiren yenisini de bitmiş sayar)." },
    ],
  },
  {
    tur: 47, tarih: "22 Kasım 2026", baslik: "Maden: zehirli bataklık ve görünür taşçık çarpması",
    maddeler: [
      { deneme: "madenNehir", ad: "☠️ Uçurum artık zehirli bataklık", ne: "1-20. katlarda uçurumun dibi kapkara değil: zeminden biraz aşağıda, kendi ışığıyla parlayan yeşil bir bataklık. Yavaşça nabız atar, yüzeyinde kabarcıklar belirip patlar; kenarındaki zemine yeşil ışık vurur. Su mavi, lav kızıl kaldı. Kural aynı: içine yürünmez, zarar vermez, karşıya köprüden geçilir." },
      { deneme: "madenNehir", ad: "💥 Taşçık çarpınca belli oluyor", ne: "Taşçık yanına gelince çömelip geri yaslanır ve yüzü \"hıh!\" olur (kaçabilirsin). Çarparsa sana doğru atılır; çarpma yerinde kıvılcım çıkar, ekran kısa ve güçlü sarsılır, tok bir \"bom\" duyulur. Çocuk bir an parlar, sonra yeniden çarpılamadığı süre boyunca yanıp söner. Kalpler sallanır, giden kalp küçülerek söner; ekran kenarı bir kez yumuşakça kızarır." },
      { deneme: "magaraArena", ad: "⚔️ Arenada da aynı çarpma", ne: "7. kattaki arena aynı çarpma yolunu kullanır: atılma, sarsıntı, yanıp sönme ve kalp sallanması orada da var. Gölge Mağarası'nın kalpleri ayrı bir yol, bu turda değişmedi." },
    ],
  },
  {
    tur: 46, tarih: "21 Kasım 2026", baslik: "Büyük maden: geniş, doğal biçimli katlar",
    maddeler: [
      { deneme: "madenMagara", ad: "🕳️ Katlar büyüdü, gezecek yer çok", ne: "Maden katları eskisinin beş katı büyük ve her biri başka biçimde: büyük mağara, kıvrılan yol, köprülü kat, odalı kat, küçük kovuk. Taşlar her adımda değil, öbek öbek; arası açık zemin. Güneydeki kaya alçak ve karanlıktır (çocuğu, taşı örtmez), kuzeydeki duvarların yüzü görünür; duvarlarda fener, zeminde açık renkli lekeler var." },
      { deneme: "madenNehir", ad: "🌉 Uçurum ve köprü", ne: "Bazı katları koyu bir uçurum keser: içine yürünmez, yaratıklar da giremez. Karşıya korkuluklu tahta köprüden geçilir." },
      { deneme: "madenSu", ad: "🌊 Su ve 🌋 lav", ne: "Uçurumun dibi derinliğe göre değişir: üst katlarda karanlık boşluk, 21-35. katlarda mavi su, 36. kattan sonra hafifçe parlayan turuncu lav (yalnız görüntü; düşme yok)." },
      { deneme: "madenOdalar", ad: "🧭 Merdiven oku", ne: "Bulunan merdiven ekranın dışındaysa sarı ok ekranın kenarında durur ve merdivene döner." },
      { deneme: "madenKovuk", ad: "📷 Kamera katın içinde kalır", ne: "Kamera kayanın içine kaymaz: küçük katta kat ortalanır, büyük katta çocuğu izler. Taşçıklar girişten uzakta ve dağınık çıkar." },
      { deneme: "madenYilan", ad: "⚡ Kırınca takılma yok", ne: "Taş kırılınca, patlamada ve yıldız sönünce kat baştan kurulmaz; yalnız değişen taş kaybolur." },
      { deneme: "madenLav", ad: "🌋 Lavlı kat", ne: "38. katta lavlı bir mağara: lavın kenarındaki zemin turuncu ışıkla aydınlanır." },
    ],
  },
  {
    tur: 45, tarih: "21 Kasım 2026", baslik: "Kardan adam: ne yapacağın görünür",
    maddeler: [
      { deneme: "kardan", ad: "⛄ Dost gösterir, sonra sen yaparsın", ne: "Kış şenliğinde kardan adam tezgâhına basınca (bu maddede kendiliğinden) dost Pıtırcıklarından biri (burada Damla ya da Filiz) yürüyüp bir kar topunu kaideye yuvarlar; kamera onu izler, top yolda büyür ve kaidenin ÜSTÜNE çıkar, vardığı an sayaç 1/3 olur. Yana çekilip 'Bak, böyle yuvarlanır! Hadi, sen de yap!' der (▶ ya da Geç); sonra kaideden geçmeden yerine yürür. Hiç dostun yoksa gösteri olmaz; gösteri yalnız ilk seferde oynar. Sonra sen: zıplayan ok ile yerdeki sarı halka sıradaki topu gösterir; topun yanında ⛄ Yuvarla, taşırken kaidenin yanında ⬆️ Koy. Hiçbir şey kendiliğinden yapışmaz ya da konmaz. Önünde başka iş yoksa düğme gri 'Kaideye götür' ya da 'Topa git' der; gri düğmeye basmak hiçbir şey yapmaz (topu düşürmez). Kapı, dükkân, tarla, hayvan ve Pıtırcık hep çalışır; top taşırken başka iş yaparsan ya da alandan çıkarsan top olduğu yerde kalır. Taşırken ⛄ tabelası gizlenir. Kartopu bu denemede henüz yok: üçüncü top konunca kardan adam canlanıp Kartopu olur." },
      { deneme: "kardanCanlan", ad: "✨ Kardan adam canlanır, Kartopu olur", ne: "Kartopu artık kışın kendiliğinden gelmez: ilk kardan adamını çocuk yapar. Bu maddede iki top kaidede, üçüncüsü önünde; ⬆️ Koy'a bas. Sonuç ÖNCE yazılır ve kaydedilir (madalya, ödül, süs, Kartopu'nun gelişi): sahne yarıda kesilse de bir şey kaybolmaz. Kardan adam parıldar, sallanır, kar bulutu içinde Kartopu'ya dönüşür, kaideden zıplayıp önü açık bir yere iner ve 'Merhaba! Ben Kartopu!' der (Geç her an). Kaide boş kalır; madalya ve 'Kartopu çiftliğe geldi' bildirimi sonra gelir. Kartopu o gün indiği yerde seni BEKLER (meydana gitmez); onunla konuşunca ya da gün bitince her zamanki misafir düzenine geçer. Gece de seçilir (hafif kendi ışığı), balon yüzünü örtmez. Sonraki kardan adamlar kaidede kalır. Eski kayıtta Kartopu zaten varsa hiçbir şey değişmez." },
      { deneme: "kardanSerbest", ad: "☃️ Kışın her gün kardan adam (şenlik dışı)", ne: "Kardan adam köşesi (kaide + üç top) artık BÜTÜN KIŞ meydanda; yalnız şenlik günü tezgâhtan madalyalı yarışma. Öteki kış günlerinde topa yaklaşıp ⛄ Yuvarla'ya basmak yeter: günde bir kez, küçük ödül (+10 🪙, madalya ve süs yok). Bu bir 'kip' değildir: kardan oku ve '0/3' sayacı yalnız top taşınırken çıkar, görev oku ve ara sahneler normal sürer; kaideye konan toplar o gün kalır. Toplar yolun ve öteki işlerin (tarla, ağaç, dükkân, kapı, tezgâh, ağıl) en az 2 blok uzağında; önünde gerçek bir iş varsa düğme ona gider. Top taşırken başka iş yapar ya da uzaklaşırsan top kendi yerine yuvarlanarak döner. İlk kardan adamsa (şenliği kaçırsan da) canlanıp Kartopu olur. Kış dışında köşe yok." },
    ],
  },
  {
    tur: 44, tarih: "20 Kasım 2026", baslik: "Kelime kartının ✕ düğmesi",
    maddeler: [
      { deneme: "koyGiris", ad: "✕ Kelime kartı tek dokunuşla kapanır", ne: "Görevler penceresinde bir kelimeye (ör. fix) dokun, sonra ✕: kart kapanır. Önceden iki sorun vardı: ✕'e basınca parmak altta kalan kelimeye de değiyor, onun kartı açılıyordu; 'Hâlâ anlamadım'dan sonra gelen ikinci resim ✕'in üstüne biniyor, dokunuşu yutuyordu. ✕ artık en üstte ve biraz daha büyük." },
    ],
  },
  {
    tur: 43, tarih: "20 Kasım 2026", baslik: "Ayar paneli tek dokunuşla",
    maddeler: [
      { deneme: "elma", ayarPaneli: true, ad: "🎚️ Ayar panelini aç", ne: "Bu maddeye dokununca (büyükler kapısından geçip) ayar düğmesi bu cihazda açılır, oyun elma ağacının önüne kurulur ve sürgü paneli KENDİLİĞİNDEN açılır (önceden anahtar kapalı kaldığı için düğme hiç çıkmıyordu). Panel açıkken oyun durur; kapatıp ağacı sallayınca yeni yürüme hızını elma yağmurunda denersin. Çiftlikte araba yok: sürgüler yürüme hızı, kamera ve joystick. Araba hızı ve dönüş Kelime Yarışı'ndaki 🎚️ düğmesinde (anahtar bir kez açılınca bütün oyunlarda çıkar). Düğmeyi kapatmak: Admin sayfası → Ayar önerileri kartındaki anahtar." },
    ],
  },
  {
    tur: 42, tarih: "20 Kasım 2026", baslik: "Ayar paneli (yalnız yönetici)",
    maddeler: [
      { deneme: "elma", ayarPaneli: true, ad: "🎚️ Ayar paneli (yalnız yönetici)", ne: "Yönetici hesabında ya da test araçları açıkken, bir de bu cihazda “Oyunlarda ayar düğmesini göster” anahtarı açıksa (Admin sayfası ya da Ayarlar'daki test paneli; varsayılan kapalı) sol kenarda 🎚️ düğmesi çıkar (çocuk ve oyuncu görmez). Basınca alttan çekmece açılır ve oyun durur (pencere gibi: zaman durur, çocuk yürümez, joystick ve tuşlar sıfırlanır; ekrana dokunmak tarla işi yapmaz, ara sahne ve balık mini oyunu da bekler). Sürgüler: yürüme hızı, kamera uzaklığı, eğimi, takip yumuşaklığı ve görüş açısı, joystick yarıçapı (halka da büyüyüp küçülür) ve sürükleme eşiği (kısa dokunuşun sınırı da aynı). Sürgü o oturumda hemen etki eder; 💾 Kaydet öneriyi hesaba yazar (yalnız yönetici; test araçlarıyla açınca yalnız bu cihaza). Yürüme 3,7'nin altına çekilirse ya da kamera eğimi değişirse panel bozulan kuralı yazar. Bu senaryoda elma yağmurunda yürüme hızını deneyebilirsin." },
    ],
  },
  {
    tur: 41, tarih: "20 Kasım 2026", baslik: "Hilal kalktı; roll ve count resimli",
    maddeler: [
      { deneme: "denizanasi", ad: "🌕 Hilal yok", ne: "Uygulamanın her yerindeki hilal simgesi kalktı: Ayçık'ın simgesi ve 'Uyu' düğmesi dolunay (🌕), çiftliğin gece göstergesi yıldızlı gök (🌌; dolunay güneşe çok benziyordu), ana sayfadaki 'İyi akşamlar' ve başka oyunlardaki gece temaları dolunay. 'night' kartının resmi de hilalli gece şehri yerine 🌌. Tespih simgesiyle çizilen kristal kolye artık 'Kristal yüzük' 💍 (mavi kristalle de karışmıyor). Ayarlar'daki 'Az' soru sıklığı 🐢. Yeni bekçi bütün kaynak dosyalarında dinî simge arar. Bu senaryoda birkaç saniye bekle: gece olunca gün rozetinde 🌌 görünür." },
      { deneme: "kardan", ad: "🧒 roll ve count", ne: "Kardan adam oyununun yazısında 'Roll' kelimesine dokun: eklemli çocuk kar topunu iterek yuvarlıyor (top büyüyor, üstündeki lekeler dönüyor). 'count' (Ayçık'ın misafirken söylediği sözde) gökteki üç soluk yıldızı sırayla işaret edip parlatarak sayıyor. 'hold' çiftlikte 'kova 100 su alır' ve 'basılı tut' anlamında geçtiği için yalnız çeviri kaldı." },
      { deneme: "koyKomsu", ad: "↔️ Dönüşte çizgi yok", ne: "Kelime kartındaki eklemli çocuk dönerken artık ince bir çizgiye inmiyor; en ince anında da yüzü ve gövdesi görünüyor." },
    ],
  },
  {
    tur: 40, tarih: "20 Kasım 2026", baslik: "Pıtırcık konuşuyor; kelime kartında daha çok ses",
    maddeler: [
      { deneme: "pitirDans", ad: "💬 Pıtırcık konuşuyor", ne: "Filiz'in yanına git ve Konuş: günün ilk konuşmasında Pıtırcık konuşma bandında kendi simgesi ve adıyla tek cümle söylüyor, başında 💬 balonu çıkıyor (dostsa yeteneğinden ve çiftlikten, misafirse kendini tanıtıyor; söz her gün değişiyor). ✓ ile kapanınca pencere ve soru eskisi gibi açılıyor. Aynı gün yeniden konuşunca söz yok, pencere doğrudan açılıyor (oyun yeniden açılınca söz bir kez daha çıkabilir); bant açıkken Pıtırcıklar ve hayvanlar yerinde duruyor." },
      { deneme: "koyKomsu", ad: "🔊 Kelime kartında ses", ne: "İngilizce kipte çiftlik yazısında dokunulan kelimenin kartında, müfredatta olmayan kelime de KAYDI VARSA 🔊 çalar (aynı Liam sesi). Kayıtlar ElevenLabs ile üretildikçe 🔊 çoğalır; kaydı olmayan kartta düğme çıkmaz. Okunuşu belirsiz kelimeler (close, sow) ve ses taklitleri (bzzz, brr) kayıtsız kalır. Bir komşunun sözündeki kelimeye dokunup dene." },
      { deneme: "koyKomsu", ad: "🧒 Kelime kartında 26 yeni fiil", ne: "Eklemli çocuk artık şunları da yapıyor: sow, pick/collect, buy, sell, wake up, find, build, repair/fix, cook, talk, chop, cut, ride, rest, look, wait, clean, fill, knock, shake, stop, listen, smell, taste, cry, call. 'cut' çiftlikteki anlamıyla baltayla odun keser; build, clean ve smell'de 'Hâlâ anlamadım'ın ilk basışı çiftlikteki eski resmi (çekiç-ev, süpürge, çorba kokusu) gösterir." },
    ],
  },
  {
    tur: 39, tarih: "20 Kasım 2026", baslik: "Açılış ve dostluk sahneleri çiftlikte oynuyor; baykuş baykuşa benziyor",
    maddeler: [
      { deneme: "yeniOyun", ad: "🦉 Açılış çiftlikte", ne: "Yeni oyunda pencere açılmıyor: Bilge Baykuş gökten süzülüp çocuğun yanına konuyor, vadiyi bantta anlatıyor. Tarladan söz ederken kamera tarlaya, geçitten söz ederken dağdaki geçide kayıyor; sonunda baykuş uçup gidiyor. Yalnız ▶ ilerletir, Geç her an bitirir; sahne sürerken çocuk yürümez, hayvanlar ve Pıtırcıklar yerinde durur." },
      { deneme: "dostSahne", ad: "💞 Pıtırcık yanına gelip konuşuyor", ne: "Pıtırcık 3, 7 ya da 10. kalbe gelince pencere açılmıyor: Pıtırcık yürüyerek (uçanlar süzülerek) çocuğun yanına geliyor, başında simge balonu, bantta kendi simgesi ve adıyla konuşuyor, sonra yol boyunca yürüyerek kendi yerine dönüyor (çite takılıp ışınlanmıyor, çocuğun içinden geçmiyor). Ödüller eskisi gibi; sahne bir pencere, soru, şenlik oyunu ya da olta sürerken başlamaz, bekler." },
      { deneme: "anitBitti", ad: "🦉 Baykuş uzaktan baykuş", ne: "Bilge Baykuş yeniden çizildi: iri baş, iki yana açılan kulak tüyleri, sarı halkalı büyük yuvarlak gözler, V kaş, küçük sivri gaga, benekli açık göğüs, çizgili kanatlar. Anıt sahnesinde, açılışta ve ormanda aynı baykuş." },
      { deneme: "koyKomsu", ad: "⌨️ Bant klavyeyle de geçiyor", ne: "Konuşma bandı açıkken (ara sahnede de bir kişinin tek sözünde de) Enter ve Boşluk, ▶/✓ düğmesiyle aynı işi yapıyor; düğmeye odak gerekmiyor, yeni çıkan söz yine bir an beklemeden geçmiyor." },
      { deneme: "koyKomsu", ad: "💬 Konuşanın başında balon", ne: "Komşu, bina sahibi, oduncu, Müzeci ya da ormandaki Bilge Baykuş tek bir söz söylerken, yakında ve görünürse başında simge balonu çıkıyor (hediye veriyorsa 🎁, yoksa 💬)." },
      { deneme: "koyMuze", ad: "🧑‍🏫 Müzeci de bantta", ne: "Müzeye girince Müzeci Bilge'nin karşılaması artık üstteki bildirim değil: öteki bina sahipleri gibi konuşma bandında, adı ve sözüyle." },
    ],
  },
  {
    tur: 38, tarih: "20 Kasım 2026", baslik: "Komşuların sözü konuşma bandında",
    maddeler: [
      { deneme: "koyKomsu", ad: "💬 Komşu kapıda konuşuyor", ne: "Marangoz Usta'nın evine girince karşılaması artık üstte kaybolan bir yazı değil: ara sahnedeki konuşma bandında simgesi, adı ve sözü çıkıyor; kelimeye dokununca resim kartı açılıyor. Yalnız sağdaki yuvarlak ✓ düğmesi kapatıyor, boş yere dokunmak kapatmıyor; bant açıkken çocuk yürümüyor." },
      { deneme: "ic_ev_marangoz", ad: "🎁 Hediye de bantta", ne: "İçeride Marangoz Usta'nın yanına gidip konuşunca günün sözü bantta çıkıyor; günün ilk ziyaretinde hediyesi (🪵 2 odun) sözün altında görünüyor. Oduncu ve öteki komşular da aynı bantta konuşuyor." },
      { deneme: "orman", ad: "🦉 Bilge Baykuş da bantta", ne: "Ormanda yaşlı ağaçtaki Bilge Baykuş'un yanına git ve düğmeye bas: sorusunu cevaplayınca ('Aferin, bildin!' ya da 'Yarın yine gel') sözü bantta çıkıyor, kazandığın altın sözün altındaki 🎁 rozetinde; altın yine HUD'a uçuyor. Soru sorulmayan günde tanışma sözü ('Hu hu! Ormana hoş geldin') aynı bantta." },
    ],
  },
  {
    tur: 37, tarih: "20 Kasım 2026", baslik: "Ara sahnede yalnız ▶ düğmesi ilerletir",
    maddeler: [
      { deneme: "anitBitti", ad: "▶ Yalnız düğme geçirir", ne: "Konuşma bandının boş yerine ya da ekrana dokunmak artık sonraki cümleye geçirmiyor; yalnız sağdaki yuvarlak ▶ düğmesi geçiriyor (kelimeye basarken yanlışlıkla boşluğa basılabiliyordu). Kelimeye dokununca resim kartı yine açılır; 'Geç' her an bitirir." },
    ],
  },
  {
    tur: 36, tarih: "20 Kasım 2026", baslik: "Kelime kartları: düğmeler, doğru resimler, hareketli fiiller",
    maddeler: [
      { deneme: "koyGiris", ad: "🇹🇷 Büyük TR ve gerçek düğme", ne: "İngilizce kipte cümlenin sonundaki TR artık büyük, dolu mavi bir düğme. Kelime kartındaki '🤔 Hâlâ anlamadım' dolu sarı, basınca içeri inen bir düğme; yanında TR rozeti var." },
      { deneme: "koyGiris", ad: "🏀 Fiiller hareket ediyor", ne: "Fiillerin kartında küçük hareketli sahne: kalem masadan çocuğa gelir, satışta havuç gider para gelir, top seker. 'play basketball', 'bring' ve 'walk'ta kodla çizilmiş tam boy çocuk topu sektirir, kalemi getirir, yürür." },
      { deneme: "koyGiris", ad: "🖼️ Doğru resimler", ne: "Bütün sözlük tarandı: dua eden eller (getirmek), tespih (kolye), hilal (gece) gibi dinî çağrışımlı resimler kalktı; masa için sandalye, çapa için kazma gibi yanlış resimler düzeldi; sayılar (one … ten) elmalarla gösteriliyor. Resmi anlamı göstermeyen kelimede kart doğrudan Türkçesini gösterir." },
    ],
  },
  {
    tur: 35, tarih: "20 Kasım 2026", baslik: "Anıt onarılınca köylüler gelip konuşuyor",
    maddeler: [
      { deneme: "anitBitti", ad: "🎬 Anıt sahnesi köyde oynuyor", ne: "Usta anıtı bitirince pencere açılmıyor: anıt ışıldarken o sahnede konuşan köylüler tezgâhından yürüyüp anıtın önüne geliyor, Bilge Baykuş gökten süzülüp anıta konuyor. Başlarında simge balonu, alttaki bantta sözleri; dokun: sıradaki, Geç: bitir. Sonunda köylüler tezgâhına yürüyor, baykuş uçup gidiyor." },
      { deneme: "kuleBitti", ad: "🗼 Bitiş sahnesi de köyde", ne: "Işık Kulesi bitince bitiş konuşması (Baykuş, Manav, Demirci) kulenin önünde oynuyor." },
      { deneme: "anitBitti", ad: "⛲ Çeşmenin sözü düzeldi", ne: "Aşçı artık 'kaplıca doldu' demiyor: çeşmenin her sabah bir harf yıldızı getirdiğini söylüyor (köye ilk girişte Demirci de öyle anlatıyor)." },
    ],
  },
  {
    tur: 34, tarih: "17 Kasım 2026", baslik: "Çiftlik İngilizce kipte İngilizce — öğreten metinle",
    maddeler: [
      { deneme: "yeniOyun", ad: "🇬🇧 Çiftlik İngilizce", ne: "İngilizce kipte bütün çiftlik (düğmeler, görevler, sözler, pencereler, tabelalar) İngilizce. Veli ve deneme menüsü Türkçe kalır." },
      { deneme: "yeniOyun", ad: "👆 Kelimeye dokun: resim", ne: "Hikâye, ara sahne, Görevler penceresi ve açıklamalardaki altı noktalı kelimeye dokununca büyük, hareketli bir resim çıkar (kaydı olan kelimede 🔊). Anlamazsa '🤔 Hâlâ anlamadım' Türkçesini gösterir; cümlenin yanındaki TR bütün cümleyi çevirir. Soru açıkken kapalıdır." },
      { deneme: "koyGiris", ad: "🎬 Karşılama da İngilizce", ne: "Köye ilk girişteki konuşmalar İngilizce; kelimelere dokunulur, kart açıkken konuşma ilerlemez." },
    ],
  },
  {
    tur: 33, tarih: "17 Kasım 2026", baslik: "Kümeste de soru: doğru resimli tavuğun yumurtası",
    maddeler: [
      { deneme: "hayvanSoru", ad: "🐔 Hayvanların üstünde kart", ne: "Tarladaki hasat sorusunun aynısı hayvanlarda: ürünü hazır hayvanların başında harfli kart, harf sesle sorulur. Doğru kartlı hayvanın ürününü toplayan fazladan ürün ve yıldız alır; yanlışta normal ürün, doğru kart yeşil yanar. Kartlı hayvanlar soru boyunca yerinde durur, öteki hayvanlar onlara yaklaşmaz." },
    ],
  },
  {
    tur: 32, tarih: "17 Kasım 2026", baslik: "Köye ilk girişte satıcılar yürüyüp karşılıyor",
    maddeler: [
      { deneme: "koyGiris", ad: "🎬 Yürüyen karşılama", ne: "Köye ilk kez girince Demirci, Manav ve Aşçı kapının yakınında bekliyor; birer birer yürüyüp önüne geliyor, başlarında simge balonu, alttaki bantta sözleri. Kamera konuşana kayıyor, anıtı anlatırken anıta. Ekrana dokun: sıradaki; Geç: bitir. Sonunda herkes tezgâhına yürüyor." },
      { deneme: "anitBitti", ad: "📷 Anıt onarılınca kamera anıta kayıyor", ne: "Onarılan anıt ışıldarken kamera birkaç saniye anıtı gösteriyor, sonra sahne açılıyor (çocuk o arada uzaklaşamıyor)." },
    ],
  },
  {
    tur: 31, tarih: "17 Kasım 2026", baslik: "Köyde tente, kişiler ve tabelalar düzgün",
    maddeler: [
      { deneme: "asciTicaret", ad: "⛺ Tente boşuna solmuyor", ne: "Tezgâhın önünde duran çocukta tente nokta nokta soluyordu; artık yalnız çocuk gerçekten tentenin arkasındayken üstü açılıyor." },
      { deneme: "asciTicaret", ad: "🧍 Kişilerin içine yürünmüyor", ne: "Çocuk Aşçı'nın ve öteki satıcıların, yürüyen komşuların içinden geçebiliyordu; artık önlerinde duruyor." },
      { deneme: "koyInsanlar", ad: "🪧 Tabelalar düğmelerin altında kalmıyor", ne: "Görev kutusunun ya da sol üst düğmelerin altına düşen bina tabelası yumuşakça gizleniyor, uzaklaşınca geri geliyor." },
    ],
  },
  {
    tur: 30, tarih: "15 Kasım 2026", baslik: "Görev yazısı telefonda tam okunuyor",
    maddeler: [
      { deneme: "yeniOyun", ad: "📋 Görev yazısı kesilmiyor", ne: "Sol üstteki görev kutusunda yazı dar ekranda '4 kare to…' diye kesiliyordu; artık satıra sarıyor ve yolculuğun sıradaki hedefi de tam yazıyor." },
    ],
  },
  {
    tur: 29, tarih: "12 Kasım 2026", baslik: "Herkes ayrı bir insan, girilebilir evler, gerçek alışveriş",
    maddeler: [
      { deneme: "koyInsanlar", ad: "🧑‍🤝‍🧑 Satıcılar ve komşular ayrı ayrı insanlar", ne: "Köydeki 14 kişinin her birinin kendi teni, saçı (kısa, kel, kabarık; kadınlar başörtülü), yüzü (bıyık, sakal, gözlük, çil), giysisi (önlük, yelek, etek, fular), başlığı, boyu ve eni var; elinde işinin aleti durur (çekiç, kazma, testere, kepçe, sepet, fidan, olta, kitap, değnek)." },
      { deneme: "ic_ev_nine", ad: "🚪 Her binaya girilir", ne: "Beş komşu evi, Demirhane, Manav Dükkânı, Lokanta, Marangoz Atölyesi ve Oduncu Kulübesi'nin kapısından içeri girilir (Müze zaten giriliyordu). Her odanın eşyası sahibini anlatır: Nine'de dokuma tezgâhı ve yün, Balıkçı'da kayık ve ağ, Öğretmen'de kara tahta ve sıralar, Çoban'da peynir rafı ve süt güğümleri, Demirhane'de kor ocağı ve örs." },
      { deneme: "ic_asci", ad: "🍲 Dükkânın içinde alışveriş", ne: "Lokanta, Manav Dükkânı, Demirhane ve Atölye'de sahibi tezgâhın arkasında durur; tezgâhın önüne gelince 'Alışveriş' düğmesi çıkar." },
      { deneme: "asciTicaret", ad: "🛒 Aşçı ve Manav ile gerçek alışveriş", ne: "Tek tuşla 'hepsini sat' yerine pencere açılır. 'Ona sat': sepetteki her kalem ayrı satır, tanesinin fiyatı yazar, '1 sat' ya da 'Hepsi'. 'Ondan al': Aşçı'da bugünün üç yemeği, Manav'da üç taze ürün; her birinden günde 3 tane, fiyatı satış fiyatının 2,2 katı." },
      { deneme: "ic_oduncu", ad: "🪓 Oduncu Rıza", ne: "Doğu Korusu'ndaki kulübenin sahibi artık içeride: her gün ilk ziyarette 3 odun verir ve koruyla ilgili bir ipucu söyler." },
    ],
  },
  {
    tur: 28, tarih: "12 Kasım 2026", baslik: "Ferah köy, her ev ayrı, Tohumcu",
    maddeler: [
      { deneme: "koyGiris", ad: "🏘️ Köyün arası açıldı", ne: "Köy 50×20'den 70×30'a büyüdü; evlerin, tezgâhların ve anıtların arası genişledi. Yapıların kendi boyu aynı, aradaki yürüyüş alanı büyüdü." },
      { deneme: "koyKomsu", ad: "🏡 Her ev ayrı", ne: "Anadolu köy evlerinden: taş zemin katlı, üst katı sokağa taşan cumbalı beyaz ev (Öğretmen), kütük kulübe ve odunluk (Marangoz), mavi balıkçı evi, kayık ve ağ sırığı (Balıkçı), pembe sıvalı çiçeklikli ev (Nine), saman yığınlı taş ev (Çoban), bacası tüten demirci ocağı." },
      { deneme: "tohumcu", ad: "🌱 Tohumcu köyde", ne: "Ana caddenin doğusunda Tohumcu tezgâhı var: tohum ve fidan (çiftlikteki dükkânla aynı fiyat). Yanında kendi satıcısı durur, seslenir." },
      { deneme: "koyGiris", ad: "🌳 Meydan çınarı ve fenerler", ne: "Meydanda dibinde sedir olan ulu bir çınar, yolların kenarında sokak fenerleri var." },
    ],
  },
  {
    tur: 27, tarih: "12 Kasım 2026", baslik: "Canlı köy, okunur tabelalar, akıllı hasat sorusu",
    maddeler: [
      { deneme: "madenci", ad: "🪵 Pencereler oyun gibi", ne: "Bütün pencereler ahşap çerçeveli tabela oldu: çivili tahta başlık, parşömen zemin, envanter yuvası gibi satırlar, basılan kalın düğmeler. Cevher, kristal ve külçeler artık çizilmiş simge (damarlı kaya, yüzeyli kristal, dökme külçe); renkli daire emojileri kalktı." },
      { deneme: "yabani2", ad: "🧭 Tarla neden büyümüyor, artık söylüyor", ne: "Tarlanın dışındaki kareye basınca kalan engeller sayıyla yazar: kaç çalı, taş, kütük, kaya kaldı ve hangisi bakır balta ya da kazma istiyor. Halka boşaldıysa tarla o an büyür. Aynı pankart üst üste üç kez çıkmaz." },
      { deneme: "yabani2", ad: "🥕 Yabani bölgedeki ekin sahipsiz kalmaz", ne: "Tarlanın dışında kalan bölge sürülmez ve ekilmez; ama orada zaten büyüyen ekin sulanır ve hasat edilir." },
      { deneme: "koyGiris", ad: "🧑‍🍳 Her tezgâhta bir usta", ne: "Demirci örse vurur (çın), Madenci kazma döver (tak), Marangoz testere çeker; kıvılcım ve talaş saçılır. Manav ve Aşçı yaklaşınca sana döner, arada seslenir. Sesler yalnız yakındayken duyulur." },
      { deneme: "madenci", ad: "🪧 Neresi ne, uzaktan belli", ne: "Her tezgâhın, müzenin, madenin ve komşu evlerinin üstünde simgeli tabela var. Tabela bir çatının arkasında kalsa da görünür (Madenci artık gizlenmiyor)." },
      { deneme: "koyMuze", ad: "🧑‍🏫 Müzeci Bilge", ne: "Müzede bağış masasının yanında durur, girince seni karşılar." },
      { deneme: "muze", ad: "🚪 Evdeki müze kapısı sonradan açılır", ne: "Evdeki 'Koleksiyon' kapısı artık bir kestirme: müzeye 8 bağış yapınca Müzeci açar. Ondan önce müzeye köyden girilir." },
      { deneme: "hasatSoru", ad: "🎯 Hasat sorusunda şık önceliği ve ışık", ne: "Soru açıkken 'Topla' düğmesi önce kartlı ekinlere gider (yanındaki kartsız ekine değil). Seçilecek şık önceden görünür: kartı büyür, yerdeki halkası parlar. Soru artık yoldan geçerken gelmez: önce 2 ürün toplamış olman gerekir." },
      { deneme: "marangoz", ad: "🌿 Araziyi parayla temizlet", ne: "Marangoz → Arazi sekmesi: 'Tarlanın çevresini temizlet'. Sıradaki halkanın kalanını parayla temizler (kare başı 25, ikinci halkada 60 altın), tarla hemen büyür; balta, kazma ve enerji istemez." },
      { deneme: "koyGiris", ad: "🧪 Deneme menüsü tek dokunuş", ne: "Veli sorusunu bu cihazda bir kez geçince ekranın üstünde 🧪 düğmesi kalır, bir daha soru sorulmaz (yönetici hesabında hep var). Deneme sürerken yanında '↩️ Gerçek oyun' düğmesi durur: tek dokunuşla kaldığın yere dönersin." },
    ],
  },
  {
    tur: 26, tarih: "12 Kasım 2026", baslik: "Eritme ocağı",
    maddeler: [
      { deneme: "madenci", ad: "🔥 Cevherden külçe", ne: "Madenci'de eritme ocağı var: 5 cevher + 2 odun → 1 külçe. Bugün koyarsın, ertesi sabah alırsın (bir seferde en çok 6). Külçe, harcanan 5 cevherden %60 daha pahalıya satılır." },
    ],
  },
  {
    tur: 25, tarih: "12 Kasım 2026", baslik: "Köy büyüdü",
    maddeler: [
      { deneme: "evDisi", ad: "🏡 Evin dışı kademeyle değişir", ne: "Rahat ev: kapıya sundurma, pencereye çiçeklik, çatıya pencere gelir. Konak: çatının üstüne ikinci kat, kule çatısı, balkon ve bayrak eklenir. Marangoz evi büyütür büyütmez görünür." },
      { deneme: "koyDogu", ad: "🌲 Doğu Korusu", ne: "Köy doğuya doğru üçte bir büyüdü. Yeni bölgede 12 kesilebilir ağaç, 8 kütük (üçü büyük), oduncu kulübesi, koru çeşmesi ve beşinci saklı sandık var." },
    ],
  },
  {
    tur: 24, tarih: "12 Kasım 2026", baslik: "Tarlayı istediğin yere kur",
    maddeler: [
      { deneme: "ciftlikAgac", ad: "🌳 Çiftlikteki ağaçlar da kesilir", ne: "Haritanın kendi ağaçları (elma ağacı hariç) baltayla kesilir: fidan 4 vuruşta 2 odun, büyük ağaç 8 vuruşta 5 odun (iyi balta daha hızlı ve bereketli). Dibinde kütük kalır, 4 gün sonra yeniden büyür." },
      { deneme: "serbestTarla", ad: "🧹 Yatakları geri topla", ne: "Yanlış yere konan yatak ziyan olmaz: Dükkân → Gelişim → 'Boş tarla yataklarını topla' ekili olmayan bütün yatakları eline geri verir." },
      { deneme: "serbestTarla", ad: "🟫 Serbest tarla yatağı", ne: "Dükkânın Gelişim bölümünden tek karelik tarla yatağı alınır (⭐3, 40 altın, en çok 30). Elindeyken çiftlikte boş bir çimene bakınca 'Tarla koy' çıkar. Konan kare gerçek tarladır: çapalanır, ekilir, sulanır. Ana tarla yabani arazi temizlendikçe büyümeye devam eder." },
    ],
  },
  {
    tur: 23, tarih: "12 Kasım 2026", baslik: "Görkemli müze ve ağaç kesmek",
    maddeler: [
      { deneme: "koyAgac", ad: "🌳 Ağaçlar kesilir", ne: "Köyün çevresinde 14 kesilebilir ağaç var. Kütükten çok vuruş ister (tahta balta 8, altın balta 3) ama çok daha fazla odun verir (5 … 12). Kesilince yerinde fidan kalır, 3 gün sonra yeniden büyür." },
      { deneme: "koyMuze", ad: "🏛️ Müze salonu baştan yapıldı", ne: "Salon büyüdü: damarlı mermer zemin, girişten bağış masasına kırmızı halı ve kadife kordonlar, mermer sütunlar, uzun pencerelerden süzülen ışık, altın çerçeveli büyük pano, camlı vitrin masaları, köşelerde kaideli dev kristal ve altın kupa, oturma bankları." },
      { deneme: "koyMuze", ad: "🏛️ Müzenin cephesi", ne: "Köydeki binaya geniş basamak, alınlık ve sütun aralarına kırmızı flamalar eklendi." },
    ],
  },
  {
    tur: 22, tarih: "12 Kasım 2026", baslik: "Her işin ayrı ustası ve köy yolu",
    maddeler: [
      { deneme: "koyYolu", ad: "🛤️ Köye inen yol", ne: "Tarlanın güneyinden denize doğru inen bir yol var. Sonuna kadar yürüyünce köye varırsın (düğme yok). Köyden çıkınca bu yolun başına dönersin. Dağdaki geçit kestirme olarak duruyor." },
      { deneme: "marangoz", ad: "🪚 Marangoz Atölyesi", ne: "Köyün batısında kendi binası var. Kümes ve ahır onarımı/büyütmesi, ev kademeleri, mobilya, Doğu Adası köprüsü artık onda. Odunu da o alır." },
      { deneme: "madenci", ad: "⛏️ Madenci", ne: "Maden ağzının yanında. Kazmaları o yapar; cevher, kristal ve taşı o satın alır." },
      { deneme: "koyGiris", ad: "⚒️ Demirci ve 🛒 dükkân", ne: "Demirci'de balta, çapa, kova ve öteki aletler kaldı. Çiftlikteki dükkân yalnız tohum, fidan, hayvan ve basit alet satar; altında kimin ne yaptığı yazar." },
    ],
  },
  {
    tur: 21, tarih: "12 Kasım 2026", baslik: "Usta ve ışıldayan anıtlar",
    maddeler: [
      { deneme: "usta", ad: "🔨 Anıtı usta onarır", ne: "Anıt artık bir dokunuşta onarılmıyor: bedeli verince usta gelir, iskele kurar ve günlerce çekiç vurur (çeşme 2 gün … Işık Kulesi 7 gün). Aynı anda tek anıt." },
      { deneme: "anitBitti", ad: "✨ Biten anıt ışıldar", ne: "Usta bitirince köye geldiğinde anıttan gökyüzüne ışık sütunu yükselir, konfeti patlar. Onarılan anıt daha uzun ve hep ışıklı kalır." },
      { deneme: "kuleBitti", ad: "🗼 Işık Kulesi gerçek bir kule", ne: "Son anıt bitince taş kule yükselir, tepesinden kalın bir ışık çıkar." },
      { deneme: "anit", ad: "⛲ Çeşmenin yeni ödülü", ne: "Meydan Çeşmesi onarılınca her sabah bir harf yıldızı gelir (eskiden kaplıcaya su getiriyordu)." },
    ],
  },
  {
    tur: 20, tarih: "12 Kasım 2026", baslik: "Tarifler şartla açılır",
    maddeler: [
      { deneme: "mutfak", ad: "📜 Tarifler yavaş yavaş açılır", ne: "Tarifler artık seviyeyle değil şartla açılır: malzemesinden şu kadar topla (6 buğday → ekmek, 15 havuç → çorba), bir yemeği şu kadar pişir (3 peynir → pizza), madende şu kata in (10. kat → dondurma). Mutfakta kilitli tarifin yanında şartı ve ilerlemesi yazar. Tarif sayfası (sandık, arena) şartı beklemeden sıradaki tarifi açar." },
    ],
  },
  {
    tur: 19, tarih: "12 Kasım 2026", baslik: "Arena patronu: Dev Taşçık",
    maddeler: [
      { deneme: "magaraArena", ad: "⚔️ Dev Taşçık", ne: "Her arena katında bir patron var: iri ve yavaş, üç basış ister ve her basışta çatlayıp küçülür. Kelime sorusunu doğru bilirsen tek hamlede kelebeğe dönüşür." },
    ],
  },
  {
    tur: 18, tarih: "12 Kasım 2026", baslik: "Kristal çapa ve kristal kova",
    maddeler: [
      { deneme: "atolye", ad: "⛏️ Kristal çapa", ne: "Demirci'de ⭐14: bir vuruşta 5 kareyi çapalar (altın çapa 3 kare). Altın cevheri, beyaz kristal ve 25 yıldız ister." },
      { deneme: "atolye", ad: "🪣 Kristal kova", ne: "Demirci'de ⭐16: bir dökmede 5 kareyi sular ve 100 su alır (büyük kova 3 kare, 60 su)." },
    ],
  },
  {
    tur: 17, tarih: "12 Kasım 2026", baslik: "Köyde yürüyen komşular",
    maddeler: [
      { deneme: "koyKomsu", ad: "🚶 Komşular köyde dolaşır", ne: "Beş komşu evinden çıkıp yol boyunca köyde bir yere gider (Demirci, pano, gölet, müze, Anıt Yolu), biraz durur ve döner. Onlarla kapılarında da yolda da konuşulur." },
    ],
  },
  {
    tur: 16, tarih: "12 Kasım 2026", baslik: "Mevsim Odası ve sera",
    maddeler: [
      { deneme: "sepet", ad: "🌈 Mevsim sepetleri", ne: "Panodaki Köy Sepetleri'ne beşinci oda geldi: İlkbahar, Yaz, Sonbahar ve Kış sepetleri. Her biri o mevsime özel iki ekini ister. Dördü tamamlanınca sera açılır: her mevsimin tohumu hep satılır. Kaçan mevsim bir yıl sonra geri gelir." },
    ],
  },
  {
    tur: 15, tarih: "12 Kasım 2026", baslik: "Dipsiz Kuyu: 50. katın altı",
    maddeler: [
      { deneme: "kuyu", ad: "🕳️ Dipsiz Kuyu", ne: "Kristal Kalbi'ne dokununca 50. katın kuzeyindeki merdiven açılır ve maden 200. kata kadar devam eder. Taşlar her 10 katta %20 daha sert; çeşme, sandık ve arena katları sürer. Yolculuğun son bölümü 60. katı ister." },
    ],
  },
  {
    tur: 14, tarih: "12 Kasım 2026", baslik: "Sıradaki hedef, sera, iki komşu daha, köy panosu",
    maddeler: [
      { deneme: "zengin", ad: "🗺️ Sıradaki hedef ekranda", ne: "Sol üstteki görev kutusunun altında yolculuğun sıradaki hedefi mor yazıyla durur." },
      { deneme: "anitSon", ad: "🌱 Sera", ne: "Altıncı anıt (Işık Kulesi) onarılınca sera açılır: her mevsimin tohumu dükkânda hep satılır." },
      { deneme: "koyKomsu", ad: "🏠 İki komşu daha", ne: "Batı mahallesine Öğretmen Ayla (günde 1 yıldız) ve Çoban Kerem (günde 1 yumurta) taşındı. Artık beş komşu var." },
      { deneme: "koyGiris", ad: "📋 Köy panosu", ne: "Meydanın güneybatısında bir istek panosu var: siparişler köyde de görülür ve teslim edilir." },
    ],
  },
  {
    tur: 13, tarih: "12 Kasım 2026", baslik: "Tarif sayfaları",
    maddeler: [
      { deneme: "koySandik", ad: "📜 Tarifler bulunur", ne: "Maden sandıkları, köydeki saklı sandıklar, arena ödülü ve bölüm ödülü birer tarif sayfası verir: o yemek seviyesi gelmeden mutfakta açılır. Tarifler seviyeyle de açılmaya devam eder; kimse sayfa bulamadı diye takılmaz." },
      { deneme: "mutfak", ad: "🍳 Mutfakta görünür", ne: "Kilitli tarifin altında seviyeyle ya da tarif sayfasıyla açılacağı yazar; sayfadan açılan tarifin yanında 📜 işareti durur." },
    ],
  },
  {
    tur: 12, tarih: "12 Kasım 2026", baslik: "Yolculuk: altı bölüm",
    maddeler: [
      { deneme: "zengin", ad: "🗺️ Yolculuk", ne: "Görevler penceresinin (sol üstteki görev kutusu) başında Yolculuk var: oyunun uzun yolu altı bölüm, her biri beş hedef ve bir anıtla biter. Hedefler kayıttan türetilir; hiçbir şeyi kilitlemez, yalnız sıradaki büyük hedefi gösterir." },
    ],
  },
  {
    tur: 11, tarih: "12 Kasım 2026", baslik: "Ev kademeleri ve arena ödülü",
    maddeler: [
      { deneme: "zengin", ad: "🏠 Ev büyür", ne: "Dükkân → Ev: rahat ev (1 500 altın, 150 odun, 60 taş) ve konak (⭐13; 6 000 altın, 400 odun, 200 taş, 10 altın cevheri). Her kademe en çok enerjiye +15 ekler ve masada dinlenmeyi hızlandırır. Geç oyunda biriken odunun büyük yutağı." },
      { deneme: "zengin", ad: "🗺️ Yeni görevler", ne: "Görevler penceresindeki Diyar görevlerinin başına 14 yeni görev geldi: kütük kes, tarlayı büyüt, komşuları gez, saklı sandıkları bul, anıtları onar, yıldız kazan, arena temizle, evini büyüt." },
      { deneme: "pitir10", ad: "💞 Dostluk sahneleri", ne: "Her Pıtırcık 3, 7 ve 10. kalpte kısa bir sahneyle konuşur: dost olduğunuzda, sırrını anlattığında ve en iyi dost olduğunuzda. 24 sahne, her biri bir kez." },
      { deneme: "modMacera", ad: "☀️ Gün ışığı (Macera ve Kahraman)", ne: "Öğleden (12:00) önce uyursan ekinler büyümez, hayvanlar ürün vermez; yatak penceresi önceden uyarır ve öğleye kaç dakika kaldığını söyler. Sakin kipte ve ilk iki gün kural yok. Amaç: uyuyarak gün atlamak en kârlı yol olmasın." },
      { deneme: "magaraArena", ad: "⚔️ Arena ödülü", ne: "Arena katındaki bütün yaratıkları dönüştürünce bir kez 3 kristal ve 2 yıldız gelir (kat başına günde bir)." },
    ],
  },
  {
    tur: 10, tarih: "12 Kasım 2026", baslik: "Büyük köy: komşu evleri, müze binası, saklı sandıklar",
    maddeler: [
      { deneme: "koyGiris", ad: "🛤️ Geçit artık köy yolu", ne: "Çiftlikteki geçit maden ağzı gibi kapkara değil: ucunda gökyüzü görünen bir tünel ve yanında tabela. Düğmesi 'Köye git'." },
      { deneme: "koyKomsu", ad: "🏠 Komşu evleri", ne: "Köy iki katından fazla büyüdü. Batıda üç komşunun evi var: kapısını çal, konuş; her biri günde bir küçük hediye verir (odun, tohum, altın)." },
      { deneme: "koyMuze", ad: "🏛️ Müze ayrı bir bina", ne: "Koleksiyon salonuna artık köyün doğusundaki müze binasından girilir; çıkınca köye dönülür. Yanında gölet var." },
      { deneme: "koySandik", ad: "🎁 Saklı sandıklar", ne: "Köyün dört köşesinde birer saklı sandık var: altın, odun ya da taş ve yıldız verir. Kuzeydoğudaki koruda dört kütük daha var." },
    ],
  },
  {
    tur: 9, tarih: "12 Kasım 2026", baslik: "Maden: dönen kamera, kat biçimleri, arena katları",
    maddeler: [
      { deneme: "magaraArena", ad: "📷 Telefon dönünce kamera döner", ne: "Madende telefonu dik tutunca kamera 90° döner: katın uzun kenarı ekranın uzun kenarına gelir. Dünya aynı kalır, geçiş yumuşaktır, joystick hep ekrana göredir." },
      { deneme: "magaraArena", ad: "⚔️ Arena katları", ne: "Her 10 katta bir (7, 17, 27…): taş az, yaratık iki fazla, ortada kristal halkası. Kelime dövüşünün katı." },
      { deneme: "magaraBicim", ad: "🗺️ Kat biçimleri", ne: "Katlar artık hep aynı oda değil: koridorlu, kaya adalı ve cevher damarlı katlar. İlk üç kat sade kalır." },
    ],
  },
  {
    tur: 8, tarih: "12 Kasım 2026", baslik: "Alet merdiveni ve seviye 13-20 açılımları",
    maddeler: [
      { deneme: "atolye", ad: "🌟 Aletler yıldız ister", ne: "Kazma ve balta kademeleri altın ve cevherin yanında harf yıldızı ister (bakır kazma 5, gümüş 10, altın 20). Alet bilgiyle büyür." },
      { deneme: "atolye", ad: "🪜 Yeni kademeler", ne: "Gümüş balta (⭐13, kütükten 4 odun), altın balta (⭐15, 6 odun), kristal kazma (⭐17, on iki kat güç), hasat eldiveni (⭐18), yıldız madalyonu (⭐19)." },
      { deneme: "kumesOnar", ad: "🐔 Kümes ve ahırın üçüncü katı", ne: "⭐14 olunca kümes 12 tavuğa, ⭐16 olunca ahır 9 inek ve 9 koyuna çıkar (dükkân, Hayvan sekmesi). Seviye atlayınca neyin açıldığı yazar." },
    ],
  },
  {
    tur: 7, tarih: "12 Kasım 2026", baslik: "Tarlada hasat sorusu ve hızlı pişirme",
    maddeler: [
      { deneme: "hasatSoru", ad: "🧺 Hasat sorusu", ne: "Tarlada 3 olgun ekinin üstünde harfli kart belirir, harf sesle sorulur (pencere açılmaz). Doğru harfin altındaki ekini toplayan 3 ürün ve yıldız alır; yanlışta ceza yok." },
      { deneme: "mutfak", ad: "⚡ Hızlı pişirme", ne: "Bir tarif ilk kez elle (malzemeler sırayla) pişirilir. Bir kez sırayı tutturunca o tarifte tek dokunuşluk ⚡ Hızlı açılır; ✨ Elle yine iki tane verir." },
    ],
  },
  {
    tur: 6, tarih: "12 Kasım 2026", baslik: "Hikâye sahneleri ve son güncellemeler listesi",
    maddeler: [
      { deneme: "yeniOyun", ad: "📖 Açılış sahnesi", ne: "Yeni oyunda Bilge Baykuş vadinin hikâyesini 4 replikle anlatır. Bir kez gösterilir, kapatılabilir." },
      { deneme: "koyGiris", ad: "🏘️ Köye ilk giriş", ne: "Köye ilk girişte Demirci, Manav ve Aşçı kendini tanıtır ve ilk anıtı söyler." },
      { deneme: "anit", ad: "⛲ Anıt onarım sahnesi", ne: "Her anıt onarılınca kısa bir sahne oynar ve sıradaki anıtı adıyla söyler." },
      { deneme: "anitSon", ad: "🗼 Bitiş", ne: "Altıncı anıt (Işık Kulesi) onarılınca bitiş sahnesi: Vadi Şenliği." },
    ],
  },
  {
    tur: 5, tarih: "12 Kasım 2026", baslik: "Yabani arazi, bakımsız kümes ve ahır, ilk günden köy",
    maddeler: [
      { deneme: "yabani", ad: "🌿 Tarla temizlenerek büyür", ne: "Tarla dükkândan büyümez. Çevresindeki çalı ve taşlar temizlenince 6×4'ten 8×6'ya çıkar; çalı saman, taş taş verir." },
      { deneme: "yabani2", ad: "🪵 Kütük ve iri kaya", ne: "İkinci halkada kütük bakır balta, iri kaya bakır kazma ister: tarla 12×8 olmak için madene bağlı." },
      { deneme: "kumesOnar", ad: "🔨 Bakımsız kümes ve ahır", ne: "Yeni oyunda kümes ve ahırın kapısı çivili; odunla onarılınca hayvan alınır. Eski kayıtlarda kurulu kalır." },
      { deneme: "koyGiris", ad: "🏘️ Köy ilk günden açık", ne: "Dağdaki geçit baştan köye çıkar. Köydeki maden de baştan açık (kayaları kırınca girilir)." },
      { deneme: "atolye", ad: "🪙 Odun ve taş satışı", ne: "Fazla odun (tanesi 3) ve taş (tanesi 1) Demirci'nin Atölye sekmesinde satılır." },
    ],
  },
  {
    tur: 4, tarih: "12 Kasım 2026", baslik: "Odun, taş, harf yıldızı ve Anıt Yolu",
    maddeler: [
      { deneme: "koyKutuk", ad: "🪓 Kütük kesmek", ne: "Köyde 10 kütük var; her biri günde bir kez kesilir, 2 odun verir (bakır baltayla 3) ve enerji ister." },
      { deneme: "magara1", ad: "🪨 Madenden taş", ne: "Madende kırılan her düz taş 1 taş verir (sağ üstte 🪨 sayacı artar)." },
      { deneme: "elmaSoru", ad: "🌟 Harf yıldızı", ne: "Bir kart o gün ilk kez doğru bilinince +1 🌟. Aynı kart aynı gün ikinci kez vermez; yanlış cevap yıldız götürmez." },
      { deneme: "anit", ad: "🗿 Anıt Yolu", ne: "Altı anıt sırayla onarılır; altın, malzeme ve yıldız ister. Her biri kalıcı bir şey açar." },
    ],
  },
  {
    tur: 3, tarih: "12 Kasım 2026", baslik: "Dağ Köyü ve uzayan gün",
    maddeler: [
      { deneme: "koyGiris", ad: "🥕 Manav ve Aşçı", ne: "Köydeki alıcılar kendi malına sandıktan %25 fazla öder: Manav ürüne, Aşçı pişmiş yemeğe." },
      { deneme: "koyKutuk", ad: "🏘️ Köyün kendisi", ne: "Maden artık evin dibinde değil, köyün kuzeyinde. Demirci tezgâhı Atölye'yi açar." },
      { deneme: "modMacera", ad: "🕐 Gün uzadı", ne: "Bir gün Sakin kipte 10, Macera ve Kahraman'da 14 dakika (köye gidip gelmek güne sığsın)." },
    ],
  },
  {
    tur: 2, tarih: "11 Kasım 2026", baslik: "Zor maden, kelime dövüşü, madene bağlı dükkân",
    maddeler: [
      { deneme: "magara5", ad: "⛏️ Maden zorlaştı", ne: "Taşlar derinde çok daha sağlam (vuruş = taş canı ÷ kazma gücü); sorusuz taş patlamaz; kalpler kattan kata taşınır." },
      { deneme: "magara30", ad: "⚔️ Kelime dövüşü", ne: "Yakındaki 2-3 yaratık durur, yanlarındaki levhada harf belirir, soru sesle sorulur: doğru harfe yürü ya da yakınken dokun. Harfe zıplanmaz. Yanlışta hasar yok." },
      { deneme: "atolye", ad: "🔗 Dükkân madene bağlı", ne: "Kova, çapa ve oltalar altının yanında cevher ister; fazla cevher ve kristal satılır." },
      { deneme: "enerji", ad: "🪑 Masa yavaş dinlendirir", ne: "Evdeki masa enerjiyi saniyede 2 yerine 0,5 doldurur; hızlısı kaplıca." },
    ],
  },
];
