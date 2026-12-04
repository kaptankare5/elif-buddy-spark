// 🐔 Kelime Çiftliği — ÇİFTLİK BİNALARININ İÇİ (saf kurallar; React/three yok). Plan: `docs/ciftlik-bina-ici-plan.md`.
//
// Kullanıcı (23 Kasım 2026, sesli yazım): *"Bir de bu ahırlara falan bir yerlere girebilelim."* Seçilen yol (C):
// kümes, ahır ve at ahırının kapısından içeri girilir; akşam hayvanlar içeri girer, ürünleri içeride toplanır; odanın
// eşyası köydeki satıcılardan altınla alınır ve odaya kendiliğinden konur (cepte biriken altına harcama yeri; tur 2,
// karar A). Ağıl açık çittir, girilmez.
// Oda köy binalarının odasıyla AYNI düzendedir (`MUZE` kutusu, `muzeTur: "ic"`, kamera, çıkış; çizim `_ciftlikIcCizim.ts`)
// ama içinde kişi yoktur ve çıkışta çocuk köye değil, çiftlikte o binanın kapısının önüne döner (`binaOdaCikisi`).
// Oda yereli: x 0…gen (batı→doğu), z 0…der (kuzey duvarı → güneydeki kapı).
// ⚠️ Bu modül `_ciftlikMantik`'ten YALNIZ TİP alır (döngüsel import kuralı).
import { BINALAR, HAYVAN_BINASI, bahceliMi, binaBahceAlani, binaCitiCiziliMi, binaGirisOnu, binaKapiOnu, binaKurulumda, yonAcisi, yonOku, yonOnu, yonYani, type BinaTur, type BinaYeri, type Kare } from "./_ciftlikBina";
import { esyaBoyu, esyaGecilirMi, icGiris, icNoktaGecer, type EsyaTur, type IcEsya, type IcOda } from "./_ciftlikIcMekan";
import { xpEkle } from "./_ciftlikSeviye";
import type { CiftlikDurum, HayvanTuru } from "./_ciftlikMantik";

/** İçine girilen çiftlik binaları (ağıl çitli ve açık: girilmez). */
export type IcBinaTur = "kumes" | "ahir" | "atAhiri";
export type BinaIcId = "b_kumes" | "b_ahir" | "b_atAhiri";
/** ⚠️ Köy odalarının `IC_SIRASI`'ndan AYRI: köy kapı tabelaları, köy kapı tespiti ve köy senaryoları bunları almaz. */
export const BINA_IC_SIRASI: readonly BinaIcId[] = ["b_kumes", "b_ahir", "b_atAhiri"];
export const ODA_BINASI: Record<BinaIcId, IcBinaTur> = { b_kumes: "kumes", b_ahir: "ahir", b_atAhiri: "atAhiri" };
export const BINA_ODASI: Record<IcBinaTur, BinaIcId> = { kumes: "b_kumes", ahir: "b_ahir", atAhiri: "b_atAhiri" };
export const binaIcIdMi = (id: string | null | undefined): id is BinaIcId => !!id && (BINA_IC_SIRASI as readonly string[]).includes(id);
/** Binanın odası (ağılın yok). */
export const binaOdasi = (tur: BinaTur): BinaIcId | null => (tur === "agil" ? null : BINA_ODASI[tur]);

// ---- 🌕 gece hayvanlar içeride ---------------------------------------------------------------------------------
/** Akşam hayvanların içeri girdiği an (`d.saat`; 0 = 06:00, 1 = 24:00): 0,72 ≈ 18:58. Sabah gün dönünce (saat 0) dışarıda. */
export const GECE_ICERI = 0.72;
/** 🌕 TEK KARAR YERİ: bu saatte kümes, ahır ve at ahırının hayvanları içeride mi (sahne, oyun ve bekçi bunu çağırır). */
export const hayvanIceride = (saat01: number) => saat01 >= GECE_ICERI;
/** Bu türün hayvanı bu saatte içeri girer mi (binası girilen bir bina ve kurulu olmalı; koyun ağılda kalır). */
export function hayvanIcerGirer(d: Pick<CiftlikDurum, "saat" | "binalar">, tur: HayvanTuru): boolean {
  const b = HAYVAN_BINASI[tur];
  if (!hayvanIceride(d.saat) || binaOdasi(b) === null) return false;
  // Sahne bunu her karede her hayvan için sorar: kapanış (closure) yok, düz döngü.
  // 🔨 Kurulumu süren binaya girilmez (büyütülen bina eski kademesiyle çalışır: hayvanlar içeri girer).
  for (const o of d.binalar) if (o.tur === b) return !binaKurulumda(o);
  return false;
}
/** 🐎 At bu saatte at ahırının içinde mi: gece, at ahırı kurulu (kurulumu bitmiş) ve ata binilmemiş. Binilmişse (gece çağrıldıysa) dışarıdadır. */
export function atIceride(d: Pick<CiftlikDurum, "saat" | "binalar" | "at">, binis: boolean): boolean {
  return d.at && !binis && hayvanIceride(d.saat) && d.binalar.some((o) => o.tur === "atAhiri" && !binaKurulumda(o));
}
/**
 * Hayvan nerede: "dis" (çiftlikte, kapı önünde) ya da içinde olduğu oda. Oyuncu nerede: içinde olduğu çiftlik odası ya da
 * null (çiftlikte). İçerideki hayvan YALNIZ kendi odasında görünür ve hedeflenir; dışarıdaki yalnız çiftlikte.
 */
export const hayvanHedeflenir = (hayvanYeri: "dis" | BinaIcId, oyuncuOdasi: BinaIcId | null) =>
  hayvanYeri === "dis" ? oyuncuOdasi === null : hayvanYeri === oyuncuOdasi;

// ---- 🏠 odalar ------------------------------------------------------------------------------------------------
export interface BinaOdasi extends IcOda {
  tur: IcBinaTur;
  /** Hayvanların gezindiği küçük alan (oda yereli). */
  hayvanAlani: { x0: number; z0: number; x1: number; z1: number };
  /** At ahırında atın durduğu yer (bölmenin içi, güneye bakar). */
  atYeri?: { x: number; z: number };
}
const e = (tur: EsyaTur, x: number, z: number, renk?: string, gen?: number, der?: number): IcEsya => ({ tur, x, z, renk, gen, der });
/**
 * Odaların SABİT eşyası (plan, karar 3): kümes: kuzey duvarında yuva rafı (3 yuva), tünek, yem kabı, saman · ahır: inek
 * bölmeleri, yemlik, saman balyası, süt güğümleri · at ahırı: at bölmesi, saman, su teknesi. Kamera güneyden baktığı için
 * yüksek eşya kuzey duvarında; kapıdan kuzeye uzanan orta yol boş.
 */
export const BINA_ODALARI: Record<BinaIcId, BinaOdasi> = {
  b_kumes: {
    tur: "kumes", ad: "Kümes", adEn: "Chicken coop", ikon: "🐔",
    gen: 7, der: 5, zemin: "saman", duvar: "#c98b4f", supurgelik: "#7a4a26",
    hayvanAlani: { x0: 0.5, z0: 1.0, x1: 6.5, z1: 4.8 },
    esyalar: [e("yuvaRafi", 0.45, 0.05), e("tunek", 4.9, 0.1), e("yemKabi", 1.8, 2.1), e("saman", 5.6, 3.5)],
  },
  b_ahir: {
    tur: "ahir", ad: "Ahır", adEn: "Barn", ikon: "🐄",
    gen: 9, der: 6, zemin: "toprak", duvar: "#b5443a", supurgelik: "#6e2a22",
    hayvanAlani: { x0: 0.5, z0: 0.5, x1: 7.0, z1: 5.7 },
    esyalar: [e("yemlik", 0.5, 0.05), e("bolme", 2.45, 0.5), e("bolme", 4.45, 0.5), e("bolme", 6.4, 0.5), e("samanBalya", 7.2, 0.1),
      e("gugum", 7.0, 4.9), e("gugum", 7.8, 4.7)],
  },
  b_atAhiri: {
    tur: "atAhiri", ad: "At ahırı", adEn: "Horse barn", ikon: "🐎",
    gen: 7, der: 5, zemin: "saman", duvar: "#8a6a4a", supurgelik: "#4a3424",
    hayvanAlani: { x0: 0.5, z0: 0.6, x1: 2.8, z1: 2.4 }, atYeri: { x: 1.65, z: 1.45 },
    esyalar: [e("atBolmesi", 0.5, 0.05), e("bolme", 2.85, 0.05, undefined, 0.14, 2.3), e("suTeknesi", 3.4, 0.05), e("saman", 5.6, 0.1)],
  },
};

// ---- 🪙 altınla alınan eşya (plan, karar 6; tur 2 karar A: satıcıdan alınır) -----------------------------------
/**
 * 🧑‍🔧 Eşyayı satan köy satıcısı (eşyanın cinsine göre; kullanıcı, 23 Kasım 2026: *"Gidip de satıcılardan falan alalım.
 * … Gidip şundan satın al falan diye bir yazı çıksın."*). Odadaki düğme artık satın almaz, satıcıyı söyler.
 */
export type BinaEsyaSatici = "demirci" | "manav" | "marangoz";
export interface BinaEsyaSaticiTanim { ikon: string; ad: string; adEn: string; /** Odada basınca çıkan tek kısa satır. */ al: string; alEn: string }
export const BINA_ESYA_SATICILARI: Record<BinaEsyaSatici, BinaEsyaSaticiTanim> = {
  demirci: { ikon: "⚒️", ad: "Demirci", adEn: "Blacksmith", al: "⚒️ Demirci'den al", alEn: "⚒️ Buy at the Blacksmith" },
  manav: { ikon: "🥕", ad: "Manav", adEn: "Greengrocer", al: "🥕 Manav'dan al", alEn: "🥕 Buy at the Greengrocer" },
  marangoz: { ikon: "🪚", ad: "Marangoz", adEn: "Carpenter", al: "🪚 Marangoz'dan al", alEn: "🪚 Buy at the Carpenter" },
};
export interface BinaEsyaTanim {
  /** Binada tekil kimlik (kayıt anahtarı `binaEsyaAnahtari`). */
  id: string; tur: EsyaTur; ad: string; adEn: string; ikon: string; fiyat: number;
  /** Satan köy satıcısı (`BINA_ESYA_SATICILARI`). */
  satici: BinaEsyaSatici;
  /** Eşyanın yeri (oda yereli, sol üst) ve rengi. */
  x: number; z: number; gen?: number; der?: number; renk?: string;
  /** Yerdeki boş yerin kesik çizgili çerçevesi (yazılmazsa eşyanın tabanı): [x0, z0, x1, z1]. */
  cerceve?: [number, number, number, number];
  /** Önünde durulan nokta (oda yereli): düğme burada satıcıyı söyler (`binaEsyaOdadaBas`). */
  on: { x: number; z: number };
}
/** Önünde durma menzili (çocuğun durduğu yer `on` noktasına bu kadar yakınsa). */
export const BINA_ESYA_MENZIL = 0.7;
/** Fiyatlar ilk tahmindir (plan, karar 6; botla ölçülecek). Eşyalar şimdilik süs + 5 XP. */
export const BINA_ESYALARI: Record<IcBinaTur, BinaEsyaTanim[]> = {
  kumes: [
    { id: "fener", tur: "fener", ad: "Fener", adEn: "Lantern", ikon: "🏮", fiyat: 300, satici: "demirci", x: 0.45, z: 2.9, on: { x: 1.45, z: 3.15 } },
    { id: "saksi", tur: "saksi", ad: "Çiçekli saksı", adEn: "Flower pot", ikon: "🌷", fiyat: 200, satici: "manav", x: 6.05, z: 2.0, renk: "#e0559a", on: { x: 5.45, z: 2.25 } },
    { id: "ortu", tur: "yuvaOrtusu", ad: "Renkli yuva örtüsü", adEn: "Colourful nest cover", ikon: "🧶", fiyat: 600, satici: "marangoz", x: 0.45, z: 0.05, gen: 2.2, der: 0.7,
      cerceve: [0.55, 0.85, 2.55, 1.15], on: { x: 1.55, z: 1.45 } },
    { id: "ruzgarGulu", tur: "ruzgarGulu", ad: "Horoz rüzgârgülü", adEn: "Rooster weather vane", ikon: "🐓", fiyat: 1200, satici: "demirci", x: 3.1, z: 0.02,
      cerceve: [3.1, 0.1, 4.1, 0.6], on: { x: 3.6, z: 1.1 } },
  ],
  ahir: [
    { id: "fener", tur: "fener", ad: "Fener", adEn: "Lantern", ikon: "🏮", fiyat: 300, satici: "demirci", x: 0.45, z: 3.6, on: { x: 1.45, z: 3.85 } },
    { id: "can", tur: "inekCani", ad: "İnek çanı", adEn: "Cow bell", ikon: "🔔", fiyat: 500, satici: "demirci", x: 3.1, z: 0.02, cerceve: [3.0, 0.58, 4.0, 0.95], on: { x: 3.5, z: 1.4 } },
    { id: "samanYigini", tur: "samanYigini", ad: "Büyük saman yığını", adEn: "Big hay pile", ikon: "🌾", fiyat: 800, satici: "manav", x: 7.2, z: 2.2, on: { x: 6.5, z: 2.8 } },
    { id: "tabela", tur: "ahirTabelasi", ad: "Ahır tabelası", adEn: "Barn sign", ikon: "🪧", fiyat: 1200, satici: "marangoz", x: 4.9, z: 0.02, cerceve: [4.95, 0.58, 6.05, 0.95], on: { x: 5.5, z: 1.4 } },
  ],
  atAhiri: [
    { id: "fener", tur: "fener", ad: "Fener", adEn: "Lantern", ikon: "🏮", fiyat: 300, satici: "demirci", x: 6.05, z: 2.2, on: { x: 5.45, z: 2.45 } },
    { id: "nal", tur: "nalTablosu", ad: "Nal tablosu", adEn: "Horseshoe board", ikon: "🧲", fiyat: 500, satici: "demirci", x: 3.6, z: 0.02, cerceve: [3.5, 0.68, 4.6, 1.0], on: { x: 4.05, z: 1.55 } },
    { id: "eyer", tur: "eyerAskisi", ad: "Eyer askısı", adEn: "Saddle rack", ikon: "🏇", fiyat: 900, satici: "marangoz", x: 0.45, z: 3.3, on: { x: 1.75, z: 3.65 } },
    { id: "firca", tur: "yeleFircasi", ad: "Kurdeleli yele fırçası", adEn: "Mane brush with a ribbon", ikon: "🎀", fiyat: 1200, satici: "marangoz", x: 5.9, z: 3.6, on: { x: 5.3, z: 3.9 } },
  ],
};
/** Kayıt anahtarı (`d.binaEsya`): "kumes:fener" gibi. Bina taşınınca ya da büyüyünce eşya kalır (anahtar yere bağlı değil). */
export const binaEsyaAnahtari = (tur: IcBinaTur, id: string) => `${tur}:${id}`;
export const binaEsyaVarMi = (d: Pick<CiftlikDurum, "binaEsya">, tur: IcBinaTur, id: string) => d.binaEsya[binaEsyaAnahtari(tur, id)] === true;
export const binaEsyaTanimi = (tur: IcBinaTur, id: string) => BINA_ESYALARI[tur].find((t) => t.id === id) ?? null;
/** Eşyanın çizilecek hâli (oda yereli). */
export const binaEsyaIcEsya = (t: BinaEsyaTanim): IcEsya => ({ tur: t.tur, x: t.x, z: t.z, gen: t.gen, der: t.der, renk: t.renk });
/** Boş yerin çerçevesi [x0, z0, x1, z1]. */
export function binaEsyaCercevesi(t: BinaEsyaTanim): [number, number, number, number] {
  if (t.cerceve) return t.cerceve;
  const [w, h] = esyaBoyu(binaEsyaIcEsya(t));
  return [t.x, t.z, t.x + w, t.z + h];
}

/**
 * "once": bina kurulu değil (satıcının satırı kilitli: "önce kümes kur"). "yapim": bina ilk kez kuruluyor (satır kilitli,
 * 🔨 kalan gün; denetçi, 23 Kasım 2026: iskeledeki binanın eşyası alınabiliyordu). Büyüyen bina kilitlenmez.
 */
export type BinaEsyaSonuc = "tamam" | "para" | "sahip" | "once" | "yapim" | "yok";
/** Eşya alınabilir mi (null: alınır). Eski kayıtta alınmış eşya "sahip" kalır (bina kaydı ne olursa olsun). */
export function binaEsyaEngeli(d: Pick<CiftlikDurum, "altin" | "binaEsya" | "binalar">, tur: IcBinaTur, id: string): Exclude<BinaEsyaSonuc, "tamam"> | null {
  const t = binaEsyaTanimi(tur, id);
  if (!t) return "yok";
  if (binaEsyaVarMi(d, tur, id)) return "sahip";
  const b = d.binalar.find((o) => o.tur === tur);
  if (!b) return "once";
  if (binaKurulumda(b)) return "yapim";
  return d.altin < t.fiyat ? "para" : null;
}
/**
 * 🪙 Eşyayı al: altın düşer, kayda yazılır (odaya kendiliğinden konur), `say("binaEsya")`, +5 XP. Alınamazsa hiçbir şey
 * değişmez. Oyunda YALNIZ satıcının penceresinden çağrılır (`saticidanBinaEsyaAl`); odadaki düğme satın almaz.
 */
export function binaEsyaAl(d: CiftlikDurum, tur: IcBinaTur, id: string): BinaEsyaSonuc {
  const engel = binaEsyaEngeli(d, tur, id);
  if (engel) return engel;
  const t = binaEsyaTanimi(tur, id)!;
  d.altin -= t.fiyat;
  d.binaEsya[binaEsyaAnahtari(tur, id)] = true;
  d.sayac.binaEsya = (d.sayac.binaEsya ?? 0) + 1;
  xpEkle(d, 5);
  return "tamam";
}
/** 🧑‍🔧 Satıcının penceresinden al: eşya bu satıcının değilse "yok" (başka satıcı satamaz). */
export function saticidanBinaEsyaAl(d: CiftlikDurum, satici: BinaEsyaSatici, tur: IcBinaTur, id: string): BinaEsyaSonuc {
  return binaEsyaTanimi(tur, id)?.satici === satici ? binaEsyaAl(d, tur, id) : "yok";
}
/** 🧑‍🔧 Satıcının penceresindeki "bina eşyaları" satırları (kümes → ahır → at ahırı, listedeki sırayla) ve her birinin engeli. */
export function saticiBinaEsyalari(
  d: Pick<CiftlikDurum, "altin" | "binaEsya" | "binalar">, satici: BinaEsyaSatici,
): Array<{ bina: IcBinaTur; t: BinaEsyaTanim; engel: Exclude<BinaEsyaSonuc, "tamam"> | null }> {
  return BINA_IC_SIRASI.map((o) => ODA_BINASI[o]).flatMap((bina) =>
    BINA_ESYALARI[bina].filter((t) => t.satici === satici).map((t) => ({ bina, t, engel: binaEsyaEngeli(d, bina, t.id) })));
}
/**
 * 🚪 Odada boş eşya yerinin önünde düğmeye basınca: HİÇBİR şey alınmaz, altın düşmez; tek kısa satırla eşyanın satıcısı
 * söylenir ("⚒️ Demirci'den al"). Durumu almaz (değiştiremesin diye). Eşya yoksa null.
 */
export function binaEsyaOdadaBas(tur: IcBinaTur, id: string): { satici: BinaEsyaSatici; ikon: string; metin: string; metinEn: string } | null {
  const t = binaEsyaTanimi(tur, id);
  if (!t) return null;
  const s = BINA_ESYA_SATICILARI[t.satici];
  return { satici: t.satici, ikon: s.ikon, metin: s.al, metinEn: s.alEn };
}
/** Boş yerin (çerçevenin) ortası, oda yereli: çocuğun o yere bakıp bakmadığı buna göre ölçülür. */
export function binaEsyaOrtasi(t: BinaEsyaTanim): { x: number; z: number } {
  const [x0, z0, x1, z1] = binaEsyaCercevesi(t);
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2 };
}
/**
 * Yere bakıyor sayılma eşiği: bakış yönüyle yere giden yönün iç çarpımı (kapıdaki `binaKapisinda` gibi: cos ≥ 0,25,
 * yani yaklaşık 75° içinde). Yanından geçerken ya da yanındaki hayvana dönmüşken düğme altın harcatmasın.
 */
export const BINA_ESYA_BAKIS = 0.25;
/**
 * Çocuk (oda yereli `lx/lz`, bakış `yon`) ALINMAMIŞ bir eşya yerinin önünde ve ona BAKIYOR mu: durduğu yer `on`
 * noktasına `BINA_ESYA_MENZIL` kadar yakın ve yüzü yerin ortasına dönük. En yakını; yoksa null.
 */
export function binaEsyaOnunde(d: Pick<CiftlikDurum, "binaEsya">, tur: IcBinaTur, lx: number, lz: number, yon: number): BinaEsyaTanim | null {
  const fx = Math.sin(yon), fz = Math.cos(yon);
  let en: BinaEsyaTanim | null = null, enM = Infinity;
  for (const t of BINA_ESYALARI[tur]) {
    if (binaEsyaVarMi(d, tur, t.id)) continue;
    const m = Math.hypot(lx - t.on.x, lz - t.on.z);
    if (m > BINA_ESYA_MENZIL || m >= enM) continue;
    const o = binaEsyaOrtasi(t), dx = o.x - lx, dz = o.z - lz, u = Math.hypot(dx, dz);
    if (u > 0.35 && (dx * fx + dz * fz) / u < BINA_ESYA_BAKIS) continue;
    enM = m; en = t;
  }
  return en;
}
/** Odanın o anki hâli: sabit eşya + ALINMIŞ eşyalar (çizim ve çarpışma aynı listeyi kullanır). */
export function binaOdasiAl(id: BinaIcId, binaEsya: Readonly<Record<string, boolean>>): BinaOdasi {
  const o = BINA_ODALARI[id], tur = o.tur;
  const alinan = BINA_ESYALARI[tur].filter((t) => binaEsya[binaEsyaAnahtari(tur, t.id)] === true).map(binaEsyaIcEsya);
  return { ...o, esyalar: [...o.esyalar, ...alinan] };
}
/** Alınmamış eşyaların boş yer çerçeveleri (çizim). */
export const bosEsyaYerleri = (tur: IcBinaTur, binaEsya: Readonly<Record<string, boolean>>) =>
  BINA_ESYALARI[tur].filter((t) => binaEsya[binaEsyaAnahtari(tur, t.id)] !== true).map(binaEsyaCercevesi);
/** Fener alınmış mı (gece odada sıcak ışık yanar). */
export const odadaFenerVar = (tur: IcBinaTur, binaEsya: Readonly<Record<string, boolean>>) => binaEsya[binaEsyaAnahtari(tur, "fener")] === true;

// ---- 🐾 odada hayvanlar -----------------------------------------------------------------------------------------
/**
 * Hayvanların odada gezindiği kareler (oda yereli, tam sayı; kare (i, j) = [i, i+1] × [j, j+1]): merkezi `hayvanAlani`
 * içinde ve eşyaya değmeyen (geçilen eşya sayılmaz). Sahne ve bekçi aynı işlevi çağırır.
 */
export function odaHayvanKareleri(oda: BinaOdasi): Kare[] {
  const a = oda.hayvanAlani, out: Kare[] = [];
  const bos: IcOda = { ...oda, esyalar: oda.esyalar.filter((s) => !esyaGecilirMi(s)) };
  // 🚪 Girişin karesi ve önündeki kare hayvana kapalı: kapıdan giren çocuk ineğin, tavuğun içinde belirmesin.
  const gx = Math.floor(odaGirisi(oda).x), gz = Math.floor(odaGirisi(oda).z);
  for (let z = Math.floor(a.z0); z < Math.ceil(a.z1); z++) for (let x = Math.floor(a.x0); x < Math.ceil(a.x1); x++) {
    if (x === gx && (z === gz || z === gz - 1)) continue;
    const cx = x + 0.5, cz = z + 0.5;
    if (cx > a.x0 && cx < a.x1 && cz > a.z0 && cz < a.z1 && icNoktaGecer(bos, cx, cz)) out.push({ x, z });
  }
  return out;
}

/**
 * 🐄 Odada hayvanın gideceği / konacağı kare: öteki hayvanlardan (konumları ve hedefleri) uzak bir kare (aralarından
 * `rnd` seçer). Hayvanlar üst üste binmesin (23 Kasım 2026 kapı klibi: ahırda üç inek iç içe duruyordu). Kareler
 * `odaHayvanKareleri` biçiminde (oda yereli ya da dünya, öteki noktalarla aynı düzlemde); dönen nokta karenin ortası.
 */
export const ODA_HAYVAN_ARALIK = 1.5;
export function odaBosKareSec(kareler: ReadonlyArray<readonly [number, number]>, oteki: ReadonlyArray<{ x: number; z: number }>, rnd: () => number = Math.random): [number, number] | null {
  if (!kareler.length) return null;
  // Ötekilerden en az ODA_HAYVAN_ARALIK uzak kareler arasından RASTGELE (hep en uzak köşe seçilirse hayvanlar köşeden
  // köşeye koşar); hiçbiri o kadar uzak değilse en uzak kare.
  const uygun: Array<[number, number]> = [];
  let enIyi: [number, number] | null = null, enIyiM = -1;
  for (const k of kareler) {
    const cx = k[0] + 0.5, cz = k[1] + 0.5;
    let m = Infinity;
    for (const o of oteki) m = Math.min(m, Math.hypot(o.x - cx, o.z - cz));
    if (m >= ODA_HAYVAN_ARALIK) uygun.push([cx, cz]);
    if (m > enIyiM) { enIyiM = m; enIyi = [cx, cz]; }
  }
  return uygun.length ? uygun[Math.min(uygun.length - 1, Math.floor(rnd() * uygun.length))] : enIyi;
}

// ---- 🚪 kapı ve çıkış -------------------------------------------------------------------------------------------
/** Kapının önünde durma kutusu (binaKapiOnu çevresi; köy kapısındaki kutu gibi). */
export const BINA_KAPI_KUTU = { yanX: 0.8, onZ: 0.75, arkaZ: 0.7 };
/**
 * 🚪 Çocuk (dünya x, z; bakış `yon`) hangi binanın kapısının önünde ve kapıya bakıyor (kapı hangi yöne bakıyorsa onun
 * tersine; güneye bakan binada kuzeye): o binanın odası, yoksa null. Ağıl girilmez (oradan yaylaya çıkılır). Kutu kapının
 * yönüyle döner: `yanX` kapı boyunca, `onZ`/`arkaZ` kapıdan dışarı/içeri.
 */
export function binaKapisinda(binalar: ReadonlyArray<BinaYeri>, x: number, z: number, yon: number): BinaIcId | null {
  const bx = Math.sin(yon), bz = Math.cos(yon);
  for (const b of binalar) {
    const oda = binaOdasi(b.tur);
    // 🔨 Kurulumu süren binaya girilmez (iskele, yarım duvar).
    if (!oda || BINALAR[b.tur].citli || binaKurulumda(b)) continue;
    const by = yonOku(b.yon), f = yonOnu(by), r = yonYani(by);
    if (bx * f.x + bz * f.z > -0.25) continue;
    const p = binaKapiOnu(b), dx = x - p.x, dz = z - p.z;
    const yan = dx * r.x + dz * r.z, ileri = dx * f.x + dz * f.z;
    if (Math.abs(yan) < BINA_KAPI_KUTU.yanX && ileri > -BINA_KAPI_KUTU.arkaZ && ileri < BINA_KAPI_KUTU.onZ) return oda;
  }
  return null;
}
/** Odaya girince çocuğun durduğu yer (oda yereli; kapının hemen içi, kuzeye bakar). Oda içi binanın yönüyle değişmez. */
export const odaGirisi = (oda: Pick<IcOda, "gen" | "der">) => ({ x: icGiris(oda) + 0.5, z: oda.der - 0.6, yon: Math.PI });
/** Odadan çıkınca çiftlikte döndüğü yer: o binanın kapısının önü, kapıdan DIŞARI (çiftliğe) bakar. Bina yoksa null. */
export function binaOdaCikisi(binalar: ReadonlyArray<BinaYeri>, id: BinaIcId): { x: number; z: number; yon: number } | null {
  const b = binalar.find((o) => o.tur === ODA_BINASI[id]);
  if (!b) return null;
  const p = binaKapiOnu(b);
  return { x: p.x, z: p.z, yon: yonAcisi(yonOku(b.yon)) };
}
/**
 * 🐎 At ahırının önünde atın beklediği yer (dünya): kapının önü DEĞİL (çocuk odadan oraya çıkar, kapıya oradan gelir; at
 * orada dururken çocuk atın içinde beliriyordu), kapı boyunca bir kare yanı (güneye bakan ahırda doğu, sonra batı); ikisi
 * de yürünmezse iki kare, en sonda kapının bir kare daha önü. `gecer(x, z)`: kare (tam sayı) yürünür mü. Hiçbiri yoksa
 * kapının önü.
 */
export function atBekleYeri(b: BinaYeri, gecer: (x: number, z: number) => boolean): { x: number; z: number } {
  const p = binaKapiOnu(b), by = yonOku(b.yon), f = yonOnu(by), r = yonYani(by);
  for (const [yan, ileri] of [[1, 0], [-1, 0], [2, 0], [-2, 0], [0, 1]] as const) {
    const x = p.x + yan * r.x + ileri * f.x, z = p.z + yan * r.z + ileri * f.z;
    if (gecer(Math.floor(x), Math.floor(z))) return { x, z };
  }
  return p;
}
/** Odadan güney eşiğinden çıkıldı mı (oda yereli z). */
export const odadanCiktiMi = (oda: Pick<IcOda, "der">, lz: number) => lz > oda.der + 0.3;

// ---- 🎯 odada düğmenin işi ----------------------------------------------------------------------------------------
/** Odadaki varlık (sahnenin `varliklar()` biçimi). */
export interface OdaVarligi { tur: string; id: string; x: number; z: number }
export type OdaHedefi = { tur: "hayvan"; id: number } | { tur: "at" } | { tur: "binaEsya"; bina: IcBinaTur; id: string };
/** Odada hedef menzilleri (bakılan noktadan): ürünü hazır hayvan, sevilecek hayvan, at. */
export const ODA_MENZIL = { urun: 1.3, hayvan: 1.0, at: 1.3 };
/** Odadaki çocuk: dünya konumu (`x/z`), oda yereli konumu (`lx/lz`) ve bakış yönü. */
export interface OdaCocugu { x: number; z: number; lx: number; lz: number; yon: number }
/**
 * 🎯 Çiftlik binasının odasında düğmenin işi (TEK karar yeri; oyun ve bekçi bunu çağırır): ürünü hazır hayvan HEP önce.
 * Sonra çocuğun yanında durup BAKTIĞI alınmamış eşya yeri (`binaEsyaOnunde`) ile sevilecek hayvan / at (odada ata
 * binilmez, sevilir) arasından çocuğa YAKIN olan: yanındaki tavuğa dönmüş çocuk yanlışlıkla altın harcamasın.
 * `bakX/bakZ`: bakılan nokta (dünya; hayvan menzilleri ondan ölçülür). Hiçbiri yoksa null.
 */
export function odaHedefiSec(
  d: Pick<CiftlikDurum, "binaEsya" | "hayvanlar">, tur: IcBinaTur, varliklar: ReadonlyArray<OdaVarligi>,
  bakX: number, bakZ: number, c: OdaCocugu,
): OdaHedefi | null {
  let urunlu: { h: OdaHedefi; m: number } | null = null, enIyi: { h: OdaHedefi; m: number; u: number } | null = null;
  for (const v of varliklar) {
    if (v.tur !== "hayvan" && v.tur !== "at") continue;
    const m = Math.hypot(v.x - bakX, v.z - bakZ);
    const h: OdaHedefi = v.tur === "at" ? { tur: "at" } : { tur: "hayvan", id: Number(v.id) };
    if (v.tur === "hayvan" && m < ODA_MENZIL.urun && d.hayvanlar.some((a) => String(a.id) === v.id && a.urunHazir) && (!urunlu || m < urunlu.m)) urunlu = { h, m };
    if (m < (v.tur === "at" ? ODA_MENZIL.at : ODA_MENZIL.hayvan) && (!enIyi || m < enIyi.m)) enIyi = { h, m, u: Math.hypot(v.x - c.x, v.z - c.z) };
  }
  if (urunlu) return urunlu.h;
  const yer = binaEsyaOnunde(d, tur, c.lx, c.lz, c.yon);
  if (yer) {
    const o = binaEsyaOrtasi(yer);
    if (!enIyi || Math.hypot(o.x - c.lx, o.z - c.lz) <= enIyi.u) return { tur: "binaEsya", bina: tur, id: yer.id };
  }
  return enIyi?.h ?? null;
}

// ---- 🚪 çiftlikte kapının önünde düğmenin işi ---------------------------------------------------------------------
export type KapiHedefi = { tur: "hayvan"; id: number } | { tur: "at" } | { tur: "binaKapi"; id: BinaIcId };
/** Çiftlikte kapıdan önce gelen canlıların menzili (bakılan noktadan; oyunun çiftlik hedef döngüsüyle aynı: 1,3). */
export const KAPI_ONCESI_MENZIL = { urun: 1.3, at: 1.3 };
/**
 * 🚪 Çocuk (dünya `px/pz`, bakış `yon`) bir binanın kapısının önünde kapıya bakıyorsa düğmenin işi (TEK karar yeri; oyun
 * ve bekçi bunu çağırır): ürünü hazır hayvan ve (binilmemiş, `varliklar`da görünen) at KAPIDAN ÖNCE gelir; yoksa "Gir".
 * Kapıda değilse null (düğme her zamanki sırasına bakar). `bakX/bakZ`: bakılan nokta.
 */
export function binaKapiHedefi(
  d: Pick<CiftlikDurum, "binalar" | "hayvanlar">, varliklar: ReadonlyArray<OdaVarligi>,
  px: number, pz: number, yon: number, bakX: number, bakZ: number,
): KapiHedefi | null {
  const kapi = binaKapisinda(d.binalar, px, pz, yon);
  if (!kapi) return null;
  let urunlu: { id: number; m: number } | null = null, at: number | null = null;
  for (const v of varliklar) {
    const m = Math.hypot(v.x - bakX, v.z - bakZ);
    if (v.tur === "at" && m < KAPI_ONCESI_MENZIL.at && (at === null || m < at)) at = m;
    if (v.tur === "hayvan" && m < KAPI_ONCESI_MENZIL.urun && (!urunlu || m < urunlu.m) && d.hayvanlar.some((a) => String(a.id) === v.id && a.urunHazir)) urunlu = { id: Number(v.id), m };
  }
  if (urunlu) return { tur: "hayvan", id: urunlu.id };
  if (at !== null) return { tur: "at" };
  return { tur: "binaKapi", id: kapi };
}

// ---- 🧭 görev oku: ürünü hazır hayvan -------------------------------------------------------------------------------
/** Hayvanın sahnedeki yeri: konumu ve içinde olduğu oda (dışarıdaysa null). Sahnede yoksa null. */
export type HayvanYeri = { x: number; z: number; oda: BinaIcId | null } | null;
/**
 * 🧭 "Ürünü hazır hayvanı topla" görevinin oku nereyi gösterir. `oyuncu`: "ciftlik" (çiftlik adasında), içinde olduğu
 * çiftlik odası ya da null (köy, müze, köy odası, başka bir bölge). Dışarıdaki hayvan yalnız çiftlikten gösterilir. İçerideki
 * (gece) hayvan: çiftlikteyken o binanın KAPISI (odadaki gizli yer değil), o odadayken hayvanın kendisi, başka yerde ok yok.
 * Listedeki ilk gösterilebilen hayvan; hiçbiri yoksa null.
 */
export function urunluHayvanOku(
  hayvanlar: ReadonlyArray<{ id: number; urunHazir: boolean }>, yeri: (id: number) => HayvanYeri,
  binalar: ReadonlyArray<BinaYeri>, oyuncu: "ciftlik" | BinaIcId | null,
  cocuk?: { x: number; z: number; kareler: CiftlikDurum["kareler"] },
): { x: number; z: number } | null {
  // 🪵 Çitli bahçeli binada çocuk bahçenin DIŞINDAYSA ok girişi gösterir (çitin üstünden hedef gösterilmez).
  const bahceDisi = (b: BinaYeri, p: { x: number; z: number }) => {
    if (!cocuk || !bahceliMi(b.tur) || !binaCitiCiziliMi({ binalar: binalar as CiftlikDurum["binalar"], kareler: cocuk.kareler }, b.tur)) return p;
    const a = binaBahceAlani(b.tur, b.x, b.z, b.kademe, b.yon);
    if (cocuk.x >= a.x0 && cocuk.x < a.x1 && cocuk.z >= a.z0 && cocuk.z < a.z1) return p;
    const g = binaGirisOnu(b);
    return { x: g.x + 0.5, z: g.z + 0.5 };
  };
  const bahcesinde = (p: { x: number; z: number }) => binalar.find((b) => {
    if (!bahceliMi(b.tur)) return false;
    const a = binaBahceAlani(b.tur, b.x, b.z, b.kademe, b.yon);
    return p.x >= a.x0 && p.x < a.x1 && p.z >= a.z0 && p.z < a.z1;
  });
  for (const h of hayvanlar) {
    if (!h.urunHazir) continue;
    const y = yeri(h.id);
    if (!y) continue;
    const oda = y.oda;
    if (oda === null) {
      if (oyuncu !== "ciftlik") continue;
      const b = bahcesinde(y);
      return b ? bahceDisi(b, { x: y.x, z: y.z }) : { x: y.x, z: y.z };
    }
    if (oyuncu === oda) return { x: y.x, z: y.z };
    if (oyuncu === "ciftlik") {
      const b = binalar.find((o) => o.tur === ODA_BINASI[oda]);
      if (b) return bahceDisi(b, binaKapiOnu(b));
    }
  }
  return null;
}
