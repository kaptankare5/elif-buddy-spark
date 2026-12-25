// 🌾 KELİME ÇİFTLİĞİ — 3B sahne (düz three.js; React YOK).
//
// NEDEN R3F DEĞİL: Parti/Yarış'taki gerekçe — sahne bir kez kurulur, döngü
// imperative çalışır, React yalnız HUD'u çizer.
//
// GÖRSEL DİL: blok dünya + 16×16 piksel doku + KÖŞE GÖLGESİ (AO, köşeye komşu
// üç bloktan). AO, gölge haritası olmadan blokları zemine "oturtur" — gölge
// haritası zayıf telefonda en pahalı şeydir; karakterler yumuşak leke gölge
// taşır.
//
// ⚠️ IŞIK (three r160, fiziksel ışık): Lambert'te (ortam + güneş·cosθ)/π
// parlaklık verir. Öğlen üst yüz ≈ 1 olsun diye ortam 2.0 + güneş 1.45
// (güneş güneyden — kamera da güneyden baktığı için görünen yüzler aydınlık).
//
// ⚠️ ÖRGÜ İKİYE AYRILIR: STATİK (ada, ev, dükkân, ağaçlar — bir kez) ve
// DİNAMİK (tarla kareleri, ekinler, Pıtırcık evleri — her değişiklikte).
// Tarla bölgesi düz olduğu için yan yüz üretmez; dinamik örgü yalnız üst
// yüzleri ve ekinleri çizer, birkaç milisaniyede yeniden kurulur.
import { KOY, KOY_CIKIS, KOY_KENAR_ORAN, KOY_VARIS_Z, KOY_VARIS_BAS, KOY_CIKIS_Z, KOY_MADEN, KOY_MADEN_ONU, KOY_EVLERI, KOY_TEZGAHLARI, KOY_TEZGAH_SIRASI, KAPLICA, KOY_YOL_SATIRLARI, KOMSULAR, KOMSU_SIRASI, KOY_MUZE, KOY_MUZE_ONU, KOY_GOLET, KOY_SANDIKLARI, KOY_PANO, KOY_HAMAM_ONU, KOY_MARANGOZ, KOY_CINAR, KOMSU_EV_BICIMI, SUS_EV_BICIMI, type EvBicimi, TEZGAHCILAR, tezgahciYeri, tezgahIsYeri, type KoyTezgah, komsuKonumu, koyGecer, koydeMi, koyKisiyeDeger, tezgahTentesi, koySokakFenerleri } from "./_ciftlikKoy";
import { KOY_KUTUKLERI, KOY_AGACLARI } from "./_ciftlikKaynak";
import { yabaniSimdi, yabaniBoy, yabaniEngelMaskesi, ulasilan, isAlaniMi } from "./_ciftlikArazi";
import { kisiDurusKaresi, duzYolIsAlanindanGecerMi } from "./_ciftlikHedefSec";
import { DEV_ENGEL_TUR, aktifDevEngeller, devEngelBul, devEngelCalisiliyorMu, devEngelIlerleme, devEngelIslenirMi, devEngelKalan, devEngelKutulari, devEngelOrtasi, devEngelSimgeYuksek, devEngelUstaYeri, ustaninIsi, marangozCiftlikteMi, type DevEngelAlet } from "./_ciftlikDevEngel";
import { ONARIMLAR, KOY_ANITLARI, ustaYeri, type OnarimId } from "./_ciftlikOnarim";
import { KISILER, type Kisi, type KisiId } from "./_ciftlikKisi";
import { oyuncuGorunumu, MIM_RENK, type OyuncuGorunum } from "@/lib/karakter";
import { gorunusTanimi, oyuncuGorunusu } from "@/lib/dolap";
import { bacakSalinimi, type PartiKarakterTanim } from "./_partiKarakter";
import { ton } from "./_partiBlok";
import { ANIT_KAIDE_Y, KisiSurucu, OLAY_KOKEN, type OlayAlan } from "./_ciftlikOlay";
import { IC_MEKANLAR, IC_SIRASI, icGiris, icKapisi, icNoktaGecer, type IcId, type IcOda } from "./_ciftlikIcMekan";
import { icMekanCiz } from "./_ciftlikIcCizim";
import {
  BINA_ODALARI, ODA_BINASI, atBekleYeri, atIceride, binaIcIdMi, binaOdasi, binaOdasiAl, binaOdaCikisi, bosEsyaYerleri, hayvanHedeflenir, hayvanIceride,
  hayvanIcerGirer, odaBosKareSec, odadanCiktiMi, odaGirisi, odaHayvanKareleri, odadaFenerVar, type BinaIcId, type BinaOdasi, type HayvanYeri, type IcBinaTur,
} from "./_ciftlikBinaIci";
import { HAMAM, HAMAM_HAVUZ, HAMAM_BASAMAK, HAMAM_KABINLER, HAMAM_DUSLAR, HAMAM_BATMA, hamamNoktaGecer, hamamHavuzdaMi, type HamamAdim } from "./_ciftlikHamam";
import * as THREE from "three";
import { TEMAS_GOLGE_Y, SERIT_Y, TARLA_Y, temasGolgeY, temasGolgeMalzemesi, basUstuY, BALON_UST, BAS_ISARET_PAY } from "./_ciftlikTemasGolgesi";
import { CIFTLIK_KAMERA, guneyeYetenUzaklik, ODA_GUNEY_PAYI, yerOfsetiHesapla, bantliHedefZ } from "./_ciftlikAyar";
import { KUS, type KusKamera } from "./_ciftlikYerlesKipi";
import { kareKarmasi, kutukBicimi, yerKutuguKutulari, yerKayasiKutulari } from "./_ciftlikKutukBicim";
import { hareketKatsayisi, createSarsinti, easeOutBack } from "@/lib/gameFeel";
import { CEK_DURUS } from "./_ciftlikCek";
import { hedefNetAdim, hedefYururMu, type HedefDurum } from "./_ciftlikUyari";
import { gezginAdim, gezinmeKilidi } from "./_ciftlikHayvanSoru";
import {
  HAYVAN_BINASI, BINA_SIRASI, binaAl, binaBloklari, binaBoyu, binaEngeli, binaGezinmeKareleri, binaKapisi, binaKapiNoktasi, binaKapiOnu, binaKaresiMi,
  binaKareleri, binaBahcesindeMi, binaCitGirisi, binaCitKareleri, binaCitiCiziliMi, binaGirisOnu, binaKurulumda, binaOnSeridi, binaUstaYeri, binaYapimKalan, binaYerAlani, binaYerKademesi, yerelAlan, yerelNokta, yonAcisi, yonOku, kuruluYapilar, yapiKareleri, yapiOnKareleri,
  type BinaKaydi, type BinaTur, type BinaYon,
} from "./_ciftlikBina";
import { kartBoySiniri } from "./_ciftlikKartKoru";
import { PERDE, perdeUniformlari, perdeTak, perdeGuncelle, siluetEkle, siluetGoster, tabelaHudGorunurlugu, type PerdeUniform, type EkranKutusu } from "./_ciftlikGorunurluk";
import {
  BL, D, H, W, ZEMIN_Y, blokAl, caprazMi, citMi, delikliMi, aoMi, opakMi, evBloklari,
  NOKTALAR, KOY_YOLU, KOY_CAYIRI, KOY_KAPISI_Z, KUZEY_KENAR_ORAN, GUNEY_KAM_PAY, KOY_TETIK_Z, KOY_GECIS_ADIM, KOY_DONUS, KOY_DONUS_BAS, KOY_YOLU_TASMA, koyYoluTasmasi, GUNEY_YOLU, GUNEY_KAPISI, GUNEY_TABELASI, KOY_PATIKASI, KOY_TABELASI, ciftlikAgacUygula, bolgeKareleri, serbestBolgedeMi, EV_YERLERI, haritadaMi, kix, yurunurMu, yakinYurunurKare,
  MEYVE_SLOTLARI, KOVAN_SLOTLARI, SENLIK_MEYDANI, pitirGezinmeMerkezi, pitirDonusMerkezi, DOGU, pitirRotaYeri,
  ELMA_GOVDE, ELMA_KUTUK, ELMA_TACI_NORMAL, ELMA_DEV_OLCEK, elmaMerkez,
  type Harita, type PitirId, type DinamikEngel, PITIR_IDLERI,
} from "./_ciftlikHarita";
import {
  ekinEvresi, olgunMu, kareAl, dostlar, mevsimOf, senlikMi, bahceDurumu, bahceBuyume, agacMeyveVarMi,
  HAYVANLAR, kareAnahtari,
  type CiftlikDurum, type HayvanTuru, type Mevsim, type EvcilTuru, type EkinId,
  HAMAM_ACIK,
} from "./_ciftlikMantik";
import {
  ModelDunyasi, ekinSablonu, meyveSablonu, digerSablon, esyaSablon, sablonGeo, bitkiMalzemesiKur, meyveMalzemesi,
  type RuzgarUniform, type DigerSablon, type MeyveSablonu,
} from "./_ciftlikModel";
import { EV_ICI, EV_ESYALARI, esyaVarMi, evGovdeGecer, evEsyasiBul, type EvEsya } from "./_ciftlikEv";
import { elifbaDili as getGameLang } from "./_ciftlikDil";
import { adi } from "./_ciftlikDil";
import { TABELA_EN, TAKVIM_MEVSIM } from "./_ciftlikMetin3";
import { MUZE, MUZE_GIRIS, MUZE_MASA, MUZE_SALON_BILGI, MUZE_SALON_SIRASI, MUZE_SUTUNLAR, MUZE_KAIDELER, MUZE_BANKLAR, MUZECI, muzeNoktaGecer, type MuzeSalonId } from "./_ciftlikMuze";
import { MAGARA, hix, hxz, hucreYurunur, magaraOnHucre, type Kat, type Hucre } from "./_ciftlikMagara";
import { asansorYeri, ON_SALON_KAT } from "./_ciftlikMagara";
import { asansorDonusu, asansorEngelMi, asansorYereli, IC_OLCEK } from "./_ciftlikAsansor";
import { MagaraCizim } from "./_ciftlikMagaraCizim";
import { TASCIK, TASCIK_OLCEK, KALP, tascikOlcegi, type TascikTuru } from "./_ciftlikZipla";
import { acilisVarMi, KOY_FENERI } from "./_ciftlikSepet";
import { YAYLA, YAYLA_BAS, CAYIR_Z, yolHucre, yolYurunur, huyOf, kurtDevriyeYeri, koyunHedefi, koyunYuru, comarSec, yaylaGecer, IZ_ADIM, IZ_AZAMI, IZ_ARALIK, type Yol, type Huy } from "./_ciftlikCoban";
import { elmaSoruluMu, TABLA_YARICAP, TABLA_LEVHA, tablaLevhalari, tablaKamerasi, kotuMu, YAGMUR_AYAR, SERIT, SORU_SUZ_KAT, SORU_SUZ_Y_MIN, soruHedefi, tablaIcinde, ELMA_SUZ_Y, ELMA_POP_SN, POP_SN, BAHCE_DEV_OLCEK, bahceSuzY, kargaYeni, kargaAdim, kargaUcur, kargaYerdeMi, KARGA, type KargaBeyin, type DusenElma } from "./_ciftlikBahce";
import { TEZGAHLAR, PARKUR, SENLIK_DIREKLERI, KARDAN, KARDAN_KAIDE_Y, KARDAN_KAIDE_YARI, LABIRENT, kardanAltlar, lix, type Labirent } from "./_ciftlikSenlik";
import {
  GOLGE, GOLGE_GIRIS, KORU, KORU_GIRIS, KORU_PINAR, golgeGecer, gix, golgeAdim, fenerVurur, isikVer, yeniGolgecik, uyariSuresi,
  type GolgeKat, type Golgecik, type Koru,
} from "./_ciftlikGolge";
import type { ZindanAyari } from "./_ciftlikMod";
import type { EtkinlikId } from "./_ciftlikEtkinlik";
import {
  MERCAN, MERCAN_CIKIS, MERCAN_YERLERI, mercanGecer, resifKonum, type MercanDurum, type ResifCanli,
} from "./_ciftlikMercan";
import { TUCCAR_YERI } from "./_ciftlikTakvim";
import { BULMACA, zeminMi as odaZeminMi, tasVarMi, itilebilirMi, it as tasIt, tablalarDoluMu, type Oda } from "./_ciftlikBulmaca";
import {
  ORMAN, ORMAN_CIKIS, ORMAN_KAPISI, BAYKUS_AGACI, DERIN_AGZI, DERIN_ONU, BAHCE_KEMERI, GOZLEM, KACIS_AZAMI as GOZLEM_KACIS_AZAMI, ormanGecer, ormandaMi, oix, kacisYeri,
  type Orman, type OrmanHayvanId,
} from "./_ciftlikOrman";
import {
  atlasKur, suDokusu, yuzDokusu, kisiYuzDokusu, inekDokusu, yildizDokusu, kalpDokusu, balonDokusu,
  okDokusu, isikDokusu, golgeDokusu, samandiraDokusu, type Atlas, type YuzTuru,
} from "./_ciftlikDoku";

/** Soru kartlarının (maden, tarla) zeminden süzüldüğü yükseklik. */
const MADEN_KART_Y = 1.75;
/** Yerine konmuş soru kartının boyu (blok; `ol` ile çarpılır). Kamera odanın tamamını gösteriyor: kart taştan büyük. */
const SORU_KART_BOY = 1.15;
/** 🪧 Soru kartları sahnede EN SON çizilir (simge, ok ve tabelalar 20-22): harfin ve noktasının üstüne hiçbir şey binmez. */
const KART_SIRASI = 30;
/** Ses bitene dek kart SÖNÜK ama saydam değil: arkasındaki parıltı ve taş harfin içinden görünüp nokta sanılmasın. */
const KART_KAPALI = 0xc8c8c8;
/** 🎯 Elma sorusunun tablasındaki kart: direkteki yeri (tablanın ortasına göre) ve boyu. */
const TABLA_KART = { y: 1.9, boy: TABLA_LEVHA.boy, dogruBoy: 1.65 } as const;
/** 👆 Dokunulan uzak soru kartının parlama süresi (sn; `soruKartiParla`). */
const KART_PARLA_SN = 0.9;
/** 🪚 Marangoz çiftlikte değilken (iş yok ya da gece) yeri: haritanın çok dışı (çarpışma, ses uzaklığı onu bulmaz). */
const CIFTCI_YOK = -1000;
/** 🔍 Çiftlikte (açık arazi, uzak kamera) soru kartı madendekinden bu kat büyük: kullanıcı (23 Kasım 2026) "Doctor" sorusunda
 *  resimleri çok küçük buldu. Hayvan, tarla ve altın elma soruları. */
export const CIFTLIK_KART_OLCEK = 1.4;
/** Alet sallanışının süresi (sn): çapa/kazma canlandırması. Madende basılı tutunca kazma bu tempoyla vurur (`CiftlikGame`). */
export const EYLEM_SURE_SN = 0.42;
/**
 * 💥 TAŞÇIK ÇARPMASI — yalnız GÖRÜNTÜ (kullanıcı: *"canavar saldırırsa… sanki öpüyor gibi; saldırıyor mu belli
 * değil. Karakter yanıp sönsün, ekran sallansın"*). İsabet kuralı (`degdiMi`), kalp ve dokunulmazlık süresi
 * (`KALP.dokunulmazSn`) `_ciftlikZipla.ts`'te; burası onlara dokunmaz. Çizgi film darbesi: kan, yara yok.
 */
export const CARPMA = {
  /** Ekran sarsıntısı (travma 0..1). Taş kırılışı 0.5, büyük patlama 1.35 (kırpılır 1'e). */
  sars: 0.85,
  /** Vuruş anında çocuğun parlaması (sn) ve rengi (emissive, doğrusal). Beyaza yakın pembe: kırmızı "yara" değil. */
  parlamaSn: 0.12, parlama: [1, 0.62, 0.62] as [number, number, number],
  /** Dokunulmazlık boyunca yanıp sönme: saniyede kaç kez soluklaşır; soluk hâlin emissive'i. */
  yanipHz: 3, soluk: [0.5, 0.5, 0.56] as [number, number, number],
  /** Çarpma noktasındaki kıvılcım ve toz parçacığı sayısı. */
  kivilcim: 14, toz: 8,
  /** Taşçığın hamlesi: atılma (sn), geri çekilme (sn), ileri kayma (model birimi), hamledeki uzama. */
  atilSn: 0.09, cekilSn: 0.22, atilBoy: 0.3, uzama: 0.35,
  /** Hamle bittikten sonra "hıh" yüzünün kaldığı süre (sn). */
  yuzSn: 0.25,
  /** "Geliyorum" gerilmesi: çarpma yarıçapının bu kadar dışından başlar (birim); en çok çömelme, geri yaslanma (rad). */
  gerilPay: 0.7, gerilCokme: 0.16, gerilYaslan: 0.22,
} as const;

/** 🏮 Fener alınmış çiftlik binası odasının gece ışığı (sıcak). */
const FENER_ISIGI = new THREE.Color("#ffc785");
/** Atın beklediği yer at ahırı YOKSA (evin doğusu; eski kayıt). Ahır varsa kapısının yanı (`atBekleYeri`). */
export const AT_YERI = { x: 11.7, z: 9.6 };

// ---------------------------------------------------------------------------
// Geometri tamponu
// ---------------------------------------------------------------------------
class Tampon {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = []; idx: number[] = [];
  yuz(k: number[][], n: number[], uv: [number, number, number, number], ao: number[]) {
    const b = this.pos.length / 3;
    const uvs = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
    for (let i = 0; i < 4; i++) {
      this.pos.push(k[i][0], k[i][1], k[i][2]);
      this.nor.push(n[0], n[1], n[2]);
      this.uv.push(uvs[i][0], uvs[i][1]);
      this.col.push(ao[i], ao[i], ao[i]);
    }
    // AO anizotropisini önlemek için köşegeni parlak çift üzerinden çevir.
    if (ao[0] + ao[2] < ao[1] + ao[3]) this.idx.push(b + 1, b + 2, b + 3, b + 1, b + 3, b);
    else this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  geometri(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

// Yüz yönleri: +X −X +Y −Y +Z −Z. a = sağ, b = yukarı (dışarıdan bakınca).
const YONLER: Array<{ n: [number, number, number]; a: [number, number, number]; b: [number, number, number]; golge: number }> = [
  { n: [1, 0, 0], a: [0, 0, -1], b: [0, 1, 0], golge: 0.84 },
  { n: [-1, 0, 0], a: [0, 0, 1], b: [0, 1, 0], golge: 0.84 },
  { n: [0, 1, 0], a: [1, 0, 0], b: [0, 0, -1], golge: 1 },
  { n: [0, -1, 0], a: [1, 0, 0], b: [0, 0, 1], golge: 0.62 },
  { n: [0, 0, 1], a: [1, 0, 0], b: [0, 1, 0], golge: 0.92 },
  { n: [0, 0, -1], a: [-1, 0, 0], b: [0, 1, 0], golge: 0.8 },
];
const AO_SEVIYE = [0.52, 0.7, 0.86, 1];

/** 🌑 Köy geçişinde kararma ve açılma süresi (sn). */
const GECIS_SN = 0.3;

function yuzDokuAdi(b: number, yon: number, mevsim: Mevsim = 1): string {
  const ust = yon === 2, alt = yon === 3, on = yon === 4;
  // Yaz = temel dokular; öteki mevsimler `_m<n>` varyantları.
  const ms = mevsim === 1 ? "" : `_m${mevsim}`;
  switch (b) {
    case BL.CIMEN: return ust ? `cimen_ust${ms}` : alt ? "toprak" : `cimen_yan${ms}`;
    case BL.TOPRAK: return "toprak";
    case BL.TAS: return "tas";
    case BL.KUM: return "kum";
    case BL.KUTUK: return ust || alt ? "kutuk_ust" : "kutuk_yan";
    case BL.YAPRAK: return `yaprak${ms}`;
    // ⚠️ Elma ağacının yaprağı DÜZ yaprak: pikselli kırmızı noktalar 2B "resim elma"
    // idi; elmalar artık tacın üstünde 3B (olgunsa kırmızı, değilse küçük yeşil).
    case BL.ELMA_YAPRAK: return `yaprak${ms}`;
    case BL.TAHTA: return "tahta";
    case BL.CATI: return "cati";
    case BL.CATI_GRI: return "cati_gri";
    case BL.CAM: return "cam";
    case BL.KAPI: return ust || alt ? "tahta" : "kapi_alt";
    case BL.KAPI_UST: return ust || alt ? "tahta" : "kapi_ust";
    case BL.YOL: return ust ? "yol" : "toprak";
    case BL.TARLA: return ust ? "tarla" : "toprak";
    case BL.SURULU: return ust ? "surulu" : "toprak";
    case BL.ISLAK: return ust ? "islak" : "toprak";
    case BL.SANDIK: return ust ? "sandik_ust" : on ? "sandik_on" : "sandik_yan";
    case BL.TENTE_K: return "tente_k";
    case BL.TENTE_B: return "tente_b";
    case BL.TEZGAH: return "tezgah";
    case BL.SAMAN: return ust || alt ? "saman_ust" : "saman_yan";
    case BL.AHIR: return "ahir";
    case BL.PANO: return on || yon === 5 ? "pano" : "tahta";
    case BL.KAYA: return "kaya";
    case BL.KARPUZ: return ust || alt ? "karpuz_ust" : "karpuz_yan";
    case BL.EV_MAVI: return "ev_mavi";
    case BL.EV_YESIL: return "ev_yesil";
    case BL.EV_PEMBE: return "ev_pembe";
    case BL.EV_SARI: return "ev_sari";
    case BL.EV_TURUNCU: return "ev_turuncu";
    case BL.EV_MOR: return "ev_mor";
    case BL.EV_BEYAZ: return "ev_beyaz";
    case BL.EV_LACIVERT: return "ev_lacivert";
    case BL.OCAK: return ust ? "ocak_ust" : on ? "ocak_on" : "ocak_yan";
    case BL.FENER_B: return "fener_b";
    case BL.FENER_K: return "fener_k";
    case BL.FENER_LAMBA: return "fener_lamba";
    case BL.ISKELE: return ust ? "iskele" : "kutuk_yan";
    case BL.KOVAN: return ust || alt ? "kovan_ust" : "kovan_yan";
    default: return "tas";
  }
}

type Getir = (x: number, y: number, z: number) => number;

/** Tam küp: görünen yüzler + köşe gölgesi. */
function kupEkle(t: Tampon, atlas: Atlas, al: Getir, x: number, y: number, z: number, b: number, atla?: (yon: number) => boolean, mevsim: Mevsim = 1) {
  const delikli = delikliMi(b);
  for (let yon = 0; yon < 6; yon++) {
    if (atla?.(yon)) continue;
    const Y = YONLER[yon];
    const nb = al(x + Y.n[0], y + Y.n[1], z + Y.n[2]);
    if (opakMi(nb)) continue;
    if (delikli && nb === b) continue;
    const cx = x + 0.5 + Y.n[0] * 0.5, cy = y + 0.5 + Y.n[1] * 0.5, cz = z + 0.5 + Y.n[2] * 0.5;
    const kose: number[][] = [], ao: number[] = [];
    // Köşeler: sol-alt, sağ-alt, sağ-üst, sol-üst.
    for (const [sa, sb] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      kose.push([
        cx + (sa * Y.a[0] + sb * Y.b[0]) * 0.5,
        cy + (sa * Y.a[1] + sb * Y.b[1]) * 0.5,
        cz + (sa * Y.a[2] + sb * Y.b[2]) * 0.5,
      ]);
      const ox = x + Y.n[0], oy = y + Y.n[1], oz = z + Y.n[2];
      const s1 = aoMi(al(ox + sa * Y.a[0], oy + sa * Y.a[1], oz + sa * Y.a[2])) ? 1 : 0;
      const s2 = aoMi(al(ox + sb * Y.b[0], oy + sb * Y.b[1], oz + sb * Y.b[2])) ? 1 : 0;
      const c = aoMi(al(ox + sa * Y.a[0] + sb * Y.b[0], oy + sa * Y.a[1] + sb * Y.b[1], oz + sa * Y.a[2] + sb * Y.b[2])) ? 1 : 0;
      const seviye = s1 && s2 ? 0 : 3 - (s1 + s2 + c);
      ao.push(AO_SEVIYE[seviye] * Y.golge);
    }
    t.yuz(kose, Y.n, atlas.uv(yuzDokuAdi(b, yon, mevsim)), ao);
  }
}

/**
 * Serbest kutu (çit, karpuz): dokunun orantılı parçasıyla, gölgesiz. `tam`: o yüze doku BÜTÜNÜYLE oturur (küçük
 * kütüğün halka yüzü ortalı görünsün).
 */
function kutuEkle(t: Tampon, atlas: Atlas, doku: string | ((yon: number) => string), x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tam?: (yon: number) => boolean) {
  const boy = [x1 - x0, y1 - y0, z1 - z0];
  for (let yon = 0; yon < 6; yon++) {
    const Y = YONLER[yon];
    const cx = (x0 + x1) / 2 + Y.n[0] * boy[0] / 2, cy = (y0 + y1) / 2 + Y.n[1] * boy[1] / 2, cz = (z0 + z1) / 2 + Y.n[2] * boy[2] / 2;
    const ea = Math.abs(Y.a[0]) * boy[0] + Math.abs(Y.a[1]) * boy[1] + Math.abs(Y.a[2]) * boy[2];
    const eb = Math.abs(Y.b[0]) * boy[0] + Math.abs(Y.b[1]) * boy[1] + Math.abs(Y.b[2]) * boy[2];
    const kose: number[][] = [];
    for (const [sa, sb] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      kose.push([
        cx + (sa * Y.a[0] * ea + sb * Y.b[0] * eb) / 2,
        cy + (sa * Y.a[1] * ea + sb * Y.b[1] * eb) / 2,
        cz + (sa * Y.a[2] * ea + sb * Y.b[2] * eb) / 2,
      ]);
    }
    const pa = Math.max(1, Math.round(ea * 16)), pb = Math.max(1, Math.round(eb * 16));
    const ad = typeof doku === "string" ? doku : doku(yon);
    t.yuz(kose, Y.n, tam?.(yon) ? atlas.uv(ad) : atlas.uvParca(ad, 0, 16 - Math.min(16, pb), Math.min(16, pa), 16), [Y.golge, Y.golge, Y.golge, Y.golge]);
  }
}

/** X biçimli bitki (Minecraft çiçeği). Normal YUKARI: bitki her açıdan eşit aydınlanır. */
function caprazEkle(t: Tampon, atlas: Atlas, doku: string, x: number, y: number, z: number, boy = 1, gen = 0.9) {
  const uv = atlas.uv(doku);
  const p = (1 - gen) / 2, n = [0, 1, 0];
  const ust = y + boy;
  // ⚠️ İKİ YÜZ AYRI ÜÇGENLER: `DoubleSide` arka yüzün normalini ÇEVİRİR (aşağı
  // bakar) ve bitkinin yarısı karanlık çıkar. Her çapraz iki yönde ayrı çizilir.
  const a: number[][] = [[x + p, y, z + p], [x + 1 - p, y, z + 1 - p], [x + 1 - p, ust, z + 1 - p], [x + p, ust, z + p]];
  const b: number[][] = [[x + p, y, z + 1 - p], [x + 1 - p, y, z + p], [x + 1 - p, ust, z + p], [x + p, ust, z + 1 - p]];
  for (const q of [a, b]) {
    t.yuz(q, n, uv, [1, 1, 1, 1]);
    t.yuz([q[1], q[0], q[3], q[2]], n, [uv[2], uv[1], uv[0], uv[3]], [1, 1, 1, 1]);
  }
}

function citEkle(t: Tampon, atlas: Atlas, al: Getir, x: number, y: number, z: number, b: number) {
  const doku = b === BL.CIT_KAPI ? "cit_beyaz" : "cit";
  if (b === BL.CIT_KAPI) {
    // Açık kapı: iki yanında direk, üstünde kemer.
    const yatay = citMi(al(x, y, z - 1)) || citMi(al(x, y, z + 1));
    if (yatay) {
      kutuEkle(t, atlas, doku, x + 0.38, y, z - 0.04, x + 0.62, y + 1.5, z + 0.2);
      kutuEkle(t, atlas, doku, x + 0.38, y, z + 0.8, x + 0.62, y + 1.5, z + 1.04);
      kutuEkle(t, atlas, doku, x + 0.38, y + 1.35, z, x + 0.62, y + 1.55, z + 1);
    } else {
      kutuEkle(t, atlas, doku, x - 0.04, y, z + 0.38, x + 0.2, y + 1.5, z + 0.62);
      kutuEkle(t, atlas, doku, x + 0.8, y, z + 0.38, x + 1.04, y + 1.5, z + 0.62);
      kutuEkle(t, atlas, doku, x, y + 1.35, z + 0.38, x + 1, y + 1.55, z + 0.62);
    }
    return;
  }
  kutuEkle(t, atlas, doku, x + 0.38, y, z + 0.38, x + 0.62, y + 1, z + 0.62);
  const bag = (nb: number) => citMi(nb) || opakMi(nb);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (!bag(al(x + dx, y, z + dz))) continue;
    const xa = dx > 0 ? x + 0.5 : dx < 0 ? x : x + 0.44, xb = dx > 0 ? x + 1 : dx < 0 ? x + 0.5 : x + 0.56;
    const za = dz > 0 ? z + 0.5 : dz < 0 ? z : z + 0.44, zb = dz > 0 ? z + 1 : dz < 0 ? z + 0.5 : z + 0.56;
    kutuEkle(t, atlas, doku, xa, y + 0.38, za, xb, y + 0.52, zb);
    kutuEkle(t, atlas, doku, xa, y + 0.72, za, xb, y + 0.86, zb);
  }
}

function caprazDoku(b: number): string {
  return b === BL.CICEK_K ? "cicek_k" : b === BL.CICEK_S ? "cicek_s" : b === BL.CICEK_M ? "cicek_m" : "ot";
}

// ---------------------------------------------------------------------------
// Karakterler (kutu chibi)
// ---------------------------------------------------------------------------
const _matOnbellek = new Map<string, THREE.MeshLambertMaterial>();
function renkMat(hex: string): THREE.MeshLambertMaterial {
  let m = _matOnbellek.get(hex);
  if (!m) { m = new THREE.MeshLambertMaterial({ color: hex }); _matOnbellek.set(hex, m); }
  return m;
}
/** Eteğin içindeki bacak ve ayakkabı: kameraya dik yan yüzü eteğin içinden silik çizgi olarak sızmasın (`_partiKarakter.ts` → `polygonOffset`). */
function bacakMat(hex: string): THREE.MeshLambertMaterial {
  const ad = `${hex}|bacak`;
  let m = _matOnbellek.get(ad);
  if (!m) { m = new THREE.MeshLambertMaterial({ color: hex, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 1 }); _matOnbellek.set(ad, m); }
  return m;
}
function pikselDoku(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const _kutuGeo = new Map<string, THREE.BoxGeometry>();
function kutuGeo(w: number, h: number, d: number): THREE.BoxGeometry {
  const k = `${w}|${h}|${d}`;
  let g = _kutuGeo.get(k);
  if (!g) { g = new THREE.BoxGeometry(w, h, d); _kutuGeo.set(k, g); }
  return g;
}
// ---- 🧶 KARAKTER DOKUSU: dünya ile AYNI piksel yoğunluğu --------------------------------
// Kullanıcı (Kasım 2026): *"hayvanları, insanı yeniden modelle — ama AI slop olmasın."* Ekran
// taramasında görülen asıl kusur ÜSLUP TUTARSIZLIĞIYDI: dünya 16 piksel/blok dokulu, hayvanlar ise
// DÜZ renkli karton kutular (koyun arkadan bej bir koli). Kural (`docs/ciftlik-karakter-uslubu.md`):
// karakterin her yüzü dünyayla aynı yoğunlukta (16 piksel = 1 blok) üç tonlu bir tane taşır. Kutunun
// UV'si BOYUTUYLA ölçeklenir — büyük gövdede de küçük kulakta da piksel AYNI boyda görünür (her
// yüze 0..1 UV vermek, pikseli parçadan parçaya büyütüp küçültürdü: "karışık çözünürlük").
let _tahil: THREE.CanvasTexture | null = null;
function tahilDokusu(): THREE.CanvasTexture {
  if (_tahil) return _tahil;
  const c = document.createElement("canvas");
  c.width = c.height = 16;
  const g = c.getContext("2d")!;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    const f = h - Math.floor(h);
    const v = f < 0.62 ? 255 : f < 0.88 ? 240 : 224;     // açık çoğunlukta: renk kirlenmesin
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(x, y, 1, 1);
  }
  _tahil = pikselDoku(c);
  _tahil.wrapS = _tahil.wrapT = THREE.RepeatWrapping;
  return _tahil;
}
/** UV'si boyutla ölçekli kutu (1 UV = 1 blok). `yuzKoru`: +z yüzü yüz dokusu taşıyor, 0..1 kalır. */
function dokuKutuGeo(w: number, h: number, d: number, yuzKoru: boolean): THREE.BoxGeometry {
  const k = `${w}|${h}|${d}|t${yuzKoru ? 1 : 0}`;
  let g = _kutuGeo.get(k);
  if (g) return g;
  g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const olcu = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    if (f === 4 && yuzKoru) continue;
    for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * olcu[f][0], uv.getY(i) * olcu[f][1]); }
  }
  _kutuGeo.set(k, g);
  return g;
}
const _dokuluMat = new Map<THREE.Material, THREE.Material>();
function dokuluMat(m: THREE.Material): THREE.Material {
  const l = m as THREE.MeshLambertMaterial;
  // Kendi dokusu olan (yüz, inek lekesi), ışıldayan ya da saydam malzemeye dokunulmaz.
  if (!l.isMeshLambertMaterial || l.map || l.transparent || l.emissiveIntensity * (l.emissive.r + l.emissive.g + l.emissive.b) > 0) return m;
  let y = _dokuluMat.get(m);
  if (!y) { const k = l.clone(); k.map = tahilDokusu(); y = k; _dokuluMat.set(m, y); }
  return y;
}
/** Karakterin bütün düz renkli kutularına taneyi giydir (modeli kuran kod `renkMat` yazmaya devam eder). */
function dokula(kok: THREE.Object3D) {
  kok.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.geometry.type !== "BoxGeometry") return;
    const p = (m.geometry as THREE.BoxGeometry).parameters;
    const dizi = Array.isArray(m.material);
    const mats = (dizi ? m.material : [m.material]) as THREE.Material[];
    if (!dizi && (mats[0] as THREE.MeshLambertMaterial).map) return;
    const yuzVar = dizi && !!(mats[4] as THREE.MeshLambertMaterial | undefined)?.map;
    m.geometry = dokuKutuGeo(p.width, p.height, p.depth, yuzVar);
    const yeni = mats.map(dokuluMat);
    m.material = dizi ? yeni : yeni[0];
  });
}
/** Köşe renkli, dünya taneli tek malzeme (birleştirilmiş karakter parçaları; `parcaBirlestir`). */
let _koseRenkMat: THREE.MeshLambertMaterial | null = null;
function koseRenkMat(): THREE.MeshLambertMaterial {
  return (_koseRenkMat ??= new THREE.MeshLambertMaterial({ vertexColors: true, map: tahilDokusu() }));
}
/**
 * Bir parçanın (kök ve alt nesneleri; `haric`teki alt parçalar hariç) bütün düz renkli kutularını TEK örgüde
 * birleştirir: renk köşe rengine, tane aynı yoğunlukta UV'ye (`dokuKutuGeo`) geçer; görünüş aynı, çizim çağrısı
 * parça başına bire iner (Bilge Baykuş ~36 kutuydu, görünürken +32 çağrı; bağımsız denetim, 20 Kas 2026).
 * Hareket eden alt parçalar (baş, kanat, bacak) ayrı kalır ki oynasın.
 */
function parcaBirlestir(kok: THREE.Object3D, haric: ReadonlySet<THREE.Object3D> = new Set()) {
  kok.updateMatrixWorld(true);
  const ters = new THREE.Matrix4().copy(kok.matrixWorld).invert();
  const meshler: THREE.Mesh[] = [];
  const gez = (o: THREE.Object3D) => {
    for (const c of o.children) {
      if (haric.has(c)) continue;
      const m = c as THREE.Mesh;
      if (m.isMesh && m.geometry.type === "BoxGeometry" && !Array.isArray(m.material) && !(m.material as THREE.MeshLambertMaterial).map) meshler.push(m);
      gez(c);
    }
  };
  gez(kok);
  if (meshler.length < 2) return;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  const M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const m of meshler) {
    const p = (m.geometry as THREE.BoxGeometry).parameters;
    const g = dokuKutuGeo(p.width, p.height, p.depth, false);
    M.multiplyMatrices(ters, m.matrixWorld); N.getNormalMatrix(M);
    const c = (m.material as THREE.MeshLambertMaterial).color, b = pos.length / 3;
    const P = g.attributes.position, Nr = g.attributes.normal, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(M); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(Nr, i).applyMatrix3(N).normalize(); nor.push(v.x, v.y, v.z);
      uv.push(U.getX(i), U.getY(i)); col.push(c.r, c.g, c.b);
    }
    const I = g.index!;
    for (let i = 0; i < I.count; i++) idx.push(b + I.getX(i));
  }
  for (const m of meshler) m.parent?.remove(m);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  kok.add(new THREE.Mesh(geo, koseRenkMat()));
}
/** Önbellekteki paylaşılan kutu geometrisi mi (atılmamalı). */
function _kutuGeoMu(g: THREE.BufferGeometry): boolean { for (const v of _kutuGeo.values()) if (v === g) return true; return false; }
function kutu(w: number, h: number, d: number, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(kutuGeo(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}
/** Kartopu'nun kar gövdesi (hafif kendi ışığı; paylaşılır). */
let KARTOPU_MAT: THREE.MeshLambertMaterial | undefined;
/** Ön yüzü (+z) yüz dokusu olan kutu. */
function yuzluKutu(w: number, h: number, d: number, ten: string, yuz: THREE.Material, x = 0, y = 0, z = 0) {
  const t = renkMat(ten);
  return kutu(w, h, d, [t, t, t, t, yuz, t], x, y, z);
}

/** 🏮 Bahçe fenerleri (Atölye): evin, ağılın ve yolların kenarı — yürünen karelerin ORTASI değil. */
const BAHCE_FENER_YERLERI: Array<[number, number]> = [[4.4, 11.5], [11.4, 11.4], [12.3, 15.2], [20.5, 10.3], [35.3, 15.6], [16, 24.4]];

/**
 * 💬 Modelin dinlenirkenki en yüksek noktası (gövdenin kendi biriminde; en az `boy`). Sallanan kulak, anten, kanat
 * için %6 pay (dönünce biraz yükselebilir).
 */
function modelTepesi(govde: THREE.Object3D, boy: number): number {
  const k = new THREE.Box3().setFromObject(govde);
  return Math.max(boy, Number.isFinite(k.max.y) ? k.max.y * 1.06 : boy);
}

export type KarakterTuru = "oyuncu" | "dukkanci" | PitirId | HayvanTuru | "at" | EvcilTuru | OrmanHayvanId | "baykus";
export interface Karakter {
  tur: KarakterTuru;
  grup: THREE.Group;
  govde: THREE.Group;
  kafa?: THREE.Object3D;
  kolSol?: THREE.Object3D; kolSag?: THREE.Object3D;
  bacaklar: THREE.Object3D[];
  ekstra: THREE.Object3D[];
  aletler?: Record<"capa" | "kova" | "kese" | "sepet", THREE.Object3D>;
  golge: THREE.Mesh;
  boy: number;
  /** 💬 Modelin dinlenirkenki en yüksek noktası (yerel; en az `boy`): baş üstü işaretleri bunun üstünde (`basUstuY`). */
  tepe?: number;
  /** Animasyon saati (yürüyüş evresi). */
  evre: number;
  /** Sallanan kuyruk (inek, koyun, at) ve çırpan kanatlar (tavuk). */
  kuyruk?: THREE.Object3D;
  kanatlar?: THREE.Object3D[];
  // ---- yürüyüş durumu (`karakterAnim` yazar) ----
  /** Bacak boyu (blok, yerel): adım uzunluğu bundan türer. */
  bacakBoy?: number;
  /** Bacak salınımının çarpanı (yalnız görüntü, yoksa 1): Elif'te küçük, bacak eteğin ya da tuniğin önünü delmesin. */
  bacakSalinim?: number;
  /** 🧕 Elif otururken (masada, atta) iki bacağı birlikte örten kucak eteği; ayaktayken gizli (`kucakAyarla`). */
  kucak?: THREE.Object3D;
  /** Dört ayaklı: bacak sırası ön-sol, ön-sağ, arka-sol, arka-sağ → ÇAPRAZ çiftler birlikte (tırıs). */
  dortAyak?: boolean;
  sonX?: number; sonZ?: number;
  /** Yumuşatılmış gerçek hız (blok/sn, yerel) ve salınım genliği (radyan). */
  vy?: number; sal?: number;
  /** Boşta saati (nefes, baş çevirme, otlama) — yürüyüş evresinden bağımsız. */
  bos?: number;
  kafaX0?: number; kafaZ0?: number;
}

/** Yürüyüş ayarları: genlik (radyan) hızla büyür; `kosuKat`·bacak boyu hızında koşu genliğine varılır. */
export const YURUYUS = { genlikMin: 0.32, genlikMaks: 0.8, kosuKat: 5, kayma: 1.3, tempoKat: 1.7, tempoTavan: 4.2 } as const;
/**
 * Bu karede bacağın ilerleyeceği evre (radyan; 2π = iki adım). Adım boyu = 2·L·sin(A)·`kayma`
 * (`kayma`: göze batmayan küçük esneme payı); tempo `tempoKat/√L` tur/sn ile sınırlı.
 */
export function yurumeTuru(L: number, A: number, yol: number, dt: number): number {
  if (yol <= 0 || dt <= 0) return 0;
  const adim = 2 * L * Math.sin(A) * YURUYUS.kayma;
  const tavan = Math.min(YURUYUS.tempoTavan, YURUYUS.tempoKat / Math.sqrt(L)) * 2 * Math.PI * dt;
  return Math.min(tavan, (yol / adim) * Math.PI);
}

/** Sahnedeki karga: model parçaları + saf beyin (`_ciftlikBahce` → `kargaAdim`). */
interface KargaCizim { g: THREE.Group; govde: THREE.Group; kafa: THREE.Group; kanatlar: [THREE.Group, THREE.Group]; golge: THREE.Mesh; b: KargaBeyin }

function pivot(x: number, y: number, z: number, ...cocuk: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  for (const c of cocuk) g.add(c);
  return g;
}
/**
 * 🕊️ BEYAZ GÜVERCİN (ELİF BA kuralı — CLAUDE.md "Elif Ba Macerası": canavar öldürülmez, ışığa/Nur'a değen canavar
 * güvercine dönüşüp uçar). Taşçığın kristal kelebeğinin ve gölgeciğin "Işıltı"sının yerine bu çizilir.
 * Başı +Z'de; kanatlar yanlarda menteşeli (`rotation.z` ile çırpar).
 */
function guvercinModeli(): { g: THREE.Group; kanatlar: THREE.Group[] } {
  const g = new THREE.Group();
  const beyaz = renkMat("#fbfbf7"), kanatUcu = renkMat("#dfe3e8"), gaga = renkMat("#f0a24a"), goz = renkMat("#2b2b33");
  g.add(kutu(0.2, 0.17, 0.34, beyaz, 0, 0, 0));
  g.add(kutu(0.14, 0.14, 0.14, beyaz, 0, 0.09, 0.2));
  g.add(kutu(0.05, 0.04, 0.07, gaga, 0, 0.07, 0.3));
  for (const sx of [-1, 1]) g.add(kutu(0.02, 0.03, 0.03, goz, 0.07 * sx, 0.12, 0.24));
  g.add(kutu(0.16, 0.03, 0.14, kanatUcu, 0, 0.02, -0.22));
  const kanatlar = [-1, 1].map((sx) => {
    const k = pivot(0.09 * sx, 0.05, 0, kutu(0.3, 0.025, 0.22, beyaz, 0.15 * sx, 0, 0), kutu(0.12, 0.026, 0.16, kanatUcu, 0.27 * sx, 0, -0.02));
    g.add(k);
    return k;
  });
  return { g, kanatlar };
}

/**
 * 🧕 Başörtüsü: kafa kutusu 0.56×0.52×0.5 (taban kafa pivotunda) için. Başı, enseyi, yanakların yanını ve çene
 * altını örter; yüzün çevresinde ince çerçeve kalır; örtü omuzlara ve göğse iner (gövdeye eklenir).
 * Köylü kadınlar da oyuncu kız da bunu kullanır (Elif Ba kuralı: kadın karakterler başörtülü).
 * `dolama`: tunikli Elif'te örtünün bir ucu öne (karakterin soluna), kısa ucu sırta düşer.
 */
function basortuEkle(kafa: THREE.Object3D, govde: THREE.Object3D, renk: string, dolama = false) {
  const O = renkMat(renk);
  kafa.add(
    kutu(0.62, 0.08, 0.58, O, 0, 0.56, 0),
    kutu(0.62, 0.66, 0.06, O, 0, 0.25, -0.28),
    kutu(0.05, 0.62, 0.58, O, -0.305, 0.25, 0), kutu(0.05, 0.62, 0.58, O, 0.305, 0.25, 0),
    kutu(0.62, 0.06, 0.05, O, 0, 0.535, 0.265),
    kutu(0.05, 0.5, 0.05, O, -0.29, 0.26, 0.265), kutu(0.05, 0.5, 0.05, O, 0.29, 0.26, 0.265),
    kutu(0.62, 0.1, 0.58, O, 0, -0.03, 0),
  );
  govde.add(kutu(0.52, 0.1, 0.33, O, 0, 0.84, 0));
  if (dolama) govde.add(kutu(0.4, 0.09, 0.04, O, 0, 0.77, 0.145), kutu(0.15, 0.3, 0.05, O, 0.11, 0.66, 0.155), kutu(0.15, 0.2, 0.04, O, -0.11, 0.71, -0.15));
  else govde.add(kutu(0.3, 0.2, 0.03, O, 0, 0.73, 0.16));
}

/** 🧕 Tesettürlü etek: bol, A kesim, bileğe iner (pantolon yok; vücut hattı belli olmaz). */
function uzunEtekEkle(govde: THREE.Object3D, renk: string) {
  govde.add(kutu(0.5, 0.28, 0.38, renkMat(renk), 0, 0.48, 0), kutu(0.6, 0.31, 0.42, renkMat(renk), 0, 0.225, 0));
}

/** 🧕 Şalvarlı tunik: bol, diz altına iner; altından bol şalvar bileğe kadar görünür (yalnız oyuncu Elif, dolaptaki takım). */
function tunikEkle(govde: THREE.Object3D, renk: string, kenar: string) {
  govde.add(kutu(0.5, 0.27, 0.38, renkMat(renk), 0, 0.49, 0), kutu(0.55, 0.12, 0.42, renkMat(renk), 0, 0.31, 0), kutu(0.57, 0.04, 0.44, renkMat(kenar), 0, 0.24, 0));
}

/**
 * 🧑 Köy insanı (`_ciftlikKisi.ts`): beden `insanKur` ile aynı iskelet (yürüyüş ve kol animasyonu ortak),
 * ama saç biçimi, başlık, önlük/yelek/etek/fular ve eldeki ALET kişiye göre kurulur.
 */
function kisiKur(k: Kisi, yuz: THREE.Material): Omit<Karakter, "grup" | "golge" | "tur" | "evre"> {
  const govde = new THREE.Group();
  // 🧕 Tesettür (başörtülü kadın): el, ayak ve yüz dışında hiçbir yer açık değil, vücut hattı belli olmaz —
  // kollar bileğe kadar, BOL ve bileğe inen A kesim etek (pantolon yok), bacak etekle aynı renkte ve ince
  // (yürürken sallanan bacak eteğin kıvrımı gibi görünür, ten görünmez). Kullanıcı, 8 Aralık 2026.
  const tesettur = !!k.basortu;
  const bacaklar = [-0.1, 0.1].map((x) => pivot(x, 0.42, 0,
    kutu(tesettur ? 0.15 : 0.17, 0.42, tesettur ? 0.17 : 0.2, renkMat(tesettur ? k.alt : k.etek ? k.ten : k.alt), 0, -0.21, 0),
    kutu(0.19, 0.09, 0.25, renkMat("#4a3020"), 0, -0.38, 0.02)));
  const kollar = [-0.29, 0.29].map((x) => pivot(x, 0.82, 0,
    kutu(0.13, 0.36, 0.15, renkMat(k.gomlek), 0, -0.16, 0),
    kutu(0.13, 0.1, 0.15, renkMat(k.ten), 0, -0.38, 0)));
  govde.add(...bacaklar, ...kollar);
  govde.add(kutu(0.44, 0.44, 0.27, renkMat(k.gomlek), 0, 0.64, 0));
  if (tesettur) uzunEtekEkle(govde, k.alt);
  else if (k.etek) govde.add(kutu(0.52, 0.34, 0.36, renkMat(k.alt), 0, 0.33, 0), kutu(0.56, 0.06, 0.4, renkMat(k.alt), 0, 0.18, 0));
  if (k.yelek) govde.add(kutu(0.46, 0.4, 0.29, renkMat(k.yelek), 0, 0.66, -0.005), kutu(0.14, 0.36, 0.03, renkMat(k.gomlek), 0, 0.66, 0.145));
  if (k.onluk) govde.add(kutu(0.34, 0.5, 0.03, renkMat(k.onluk), 0, 0.5, tesettur ? 0.225 : 0.15), kutu(0.05, 0.14, 0.03, renkMat(k.onluk), -0.12, 0.8, 0.15), kutu(0.05, 0.14, 0.03, renkMat(k.onluk), 0.12, 0.8, 0.15));
  if (k.fular && !k.basortu) govde.add(kutu(0.34, 0.08, 0.31, renkMat(k.fular), 0, 0.85, 0), kutu(0.1, 0.14, 0.03, renkMat(k.fular), 0.06, 0.76, 0.15));
  // 👷 İş yeleğinin parlak şeritleri (göğüste ve belde, önde açık kalan gömlek şeridinin iki yanında).
  if (k.yelek && k.yelekSerit) {
    const S = renkMat(k.yelekSerit);
    for (const y of [0.56, 0.74]) govde.add(kutu(0.16, 0.045, 0.02, S, -0.15, y, 0.152), kutu(0.16, 0.045, 0.02, S, 0.15, y, 0.152), kutu(0.47, 0.045, 0.28, S, 0, y, -0.012));
  }
  // 👷 Alet kemeri: belde kemer ve tokası, önde iki cep, sağ yanda asılı küçük çekiç, solda metre.
  if (k.kemer) {
    const K = renkMat(k.kemer);
    govde.add(kutu(0.48, 0.08, 0.31, K, 0, 0.44, 0), kutu(0.08, 0.07, 0.02, renkMat("#f2c94c"), 0, 0.44, 0.165));
    govde.add(kutu(0.12, 0.13, 0.07, K, -0.15, 0.37, 0.17), kutu(0.12, 0.13, 0.07, K, 0.15, 0.37, 0.17));
    govde.add(kutu(0.035, 0.2, 0.035, renkMat("#8a5a2c"), 0.25, 0.33, 0.06), kutu(0.05, 0.05, 0.12, renkMat("#5f6a72"), 0.25, 0.44, 0.06));
    govde.add(kutu(0.06, 0.1, 0.1, renkMat("#f9a825"), -0.26, 0.38, 0.04));
  }
  const kafa = pivot(0, 0.86, 0, yuzluKutu(0.56, 0.52, 0.5, k.ten, yuz, 0, 0.26, 0));
  const S = renkMat(k.sac), B = renkMat(k.baslikRenk);
  // 🧕 Başörtüsü (`Kisi.basortu`): başı, ensesi, yanakların yanı ve çene altı örtülür, örtü omuzlara ve göğse iner;
  // yüzün çevresinde ince bir çerçeve kalır. Saç HİÇ çizilmez (yüz dokusunda da yok, `kisiYuzDokusu`).
  if (k.basortu) basortuEkle(kafa, govde, k.basortu);
  // saç (başörtülüde yok)
  if (k.basortu) { /* saç örtünün altında: çizilmez */ } else if (k.sacBicim === "kel") kafa.add(kutu(0.58, 0.2, 0.2, S, 0, 0.2, -0.17));
  else {
    kafa.add(kutu(0.58, 0.36, 0.12, S, 0, 0.33, -0.21), kutu(0.58, 0.07, 0.52, S, 0, 0.545, 0));
    if (k.sacBicim === "uzun") kafa.add(kutu(0.6, 0.62, 0.12, S, 0, 0.12, -0.23), kutu(0.07, 0.5, 0.3, S, -0.3, 0.2, -0.06), kutu(0.07, 0.5, 0.3, S, 0.3, 0.2, -0.06));
    if (k.sacBicim === "topuz") kafa.add(kutu(0.26, 0.22, 0.22, S, 0, 0.64, -0.16));
    if (k.sacBicim === "orgu") kafa.add(kutu(0.14, 0.2, 0.14, S, 0, 0.08, -0.3), kutu(0.12, 0.2, 0.12, S, 0, -0.12, -0.31), kutu(0.1, 0.16, 0.1, S, 0, -0.3, -0.3), kutu(0.13, 0.05, 0.13, renkMat("#e23b4f"), 0, -0.2, -0.3));
    if (k.sacBicim === "kabarik") kafa.add(kutu(0.66, 0.2, 0.6, S, 0, 0.6, -0.01), kutu(0.5, 0.1, 0.44, S, 0, 0.74, -0.02));
  }
  if (k.sakal) kafa.add(kutu(0.42, 0.16, 0.1, S, 0, -0.05, 0.2));
  // başlık (başörtülüde örtünün ÜSTÜNE oturur: hepsi biraz yukarı)
  const kafaBas = new THREE.Group();
  if (k.basortu) kafaBas.position.y = 0.05;
  kafa.add(kafaBas);
  switch (k.baslik) {
    case "kasket": kafaBas.add(kutu(0.62, 0.12, 0.56, B, 0, 0.6, -0.01), kutu(0.5, 0.04, 0.22, B, 0, 0.55, 0.35)); break;
    case "asci": kafaBas.add(kutu(0.5, 0.16, 0.46, B, 0, 0.62, 0), kutu(0.66, 0.3, 0.6, B, 0, 0.84, 0), kutu(0.4, 0.1, 0.4, B, 0, 1.02, 0)); break;
    case "yazma": kafaBas.add(kutu(0.64, 0.2, 0.58, B, 0, 0.53, -0.02), kutu(0.62, 0.56, 0.12, B, 0, 0.22, -0.24), kutu(0.07, 0.4, 0.4, B, -0.31, 0.28, -0.04), kutu(0.07, 0.4, 0.4, B, 0.31, 0.28, -0.04), kutu(0.16, 0.1, 0.06, B, 0, -0.03, 0.26)); break;
    case "hasir": kafaBas.add(kutu(1.0, 0.05, 0.96, B, 0, 0.56, 0), kutu(0.52, 0.2, 0.5, B, 0, 0.67, 0), kutu(0.54, 0.06, 0.52, renkMat("#8a5a2c"), 0, 0.62, 0)); break;
    case "baret": kafaBas.add(kutu(0.64, 0.2, 0.58, B, 0, 0.62, 0), kutu(0.68, 0.05, 0.3, B, 0, 0.54, 0.3), kutu(0.14, 0.12, 0.08, renkMat("#fff59d"), 0, 0.64, 0.32)); break;
    case "bere": kafaBas.add(kutu(0.62, 0.22, 0.56, B, 0, 0.62, 0), kutu(0.64, 0.07, 0.58, renkMat("#f4f1e8"), 0, 0.53, 0), kutu(0.16, 0.14, 0.16, renkMat("#f4f1e8"), 0, 0.8, 0)); break;
    case "bant": kafaBas.add(kutu(0.6, 0.08, 0.54, B, 0, 0.46, 0)); break;
    case "kova": kafaBas.add(kutu(0.56, 0.2, 0.52, B, 0, 0.64, 0), kutu(0.84, 0.06, 0.8, B, 0, 0.53, 0)); break;
    default: break;
  }
  govde.add(kafa);
  // 🛠️ Elindeki alet (sağ el): mesleğini uzaktan söyler.
  if (k.alet) {
    const AH = renkMat("#8a5a2c"), DM = renkMat("#b8c0c8");
    const a = pivot(0, -0.42, 0.06);
    switch (k.alet) {
      case "cekic": a.add(kutu(0.05, 0.05, 0.42, AH, 0, 0, 0.18), kutu(0.14, 0.22, 0.14, renkMat("#5f6a72"), 0, 0, 0.42)); break;   // baş vuruş yönünde (y) uzun: yüzüyle vurur, yanıyla değil
      case "kazma": a.add(kutu(0.05, 0.05, 0.56, AH, 0, 0, 0.24), kutu(0.07, 0.46, 0.08, DM, 0, 0, 0.54), kutu(0.08, 0.08, 0.1, DM, 0, -0.22, 0.5), kutu(0.08, 0.08, 0.1, DM, 0, 0.22, 0.5)); break;   // baş vuruş yönünde (y) uzun: ucuyla vurur
      case "testere": a.add(kutu(0.06, 0.12, 0.14, AH, 0, 0, 0.04), kutu(0.02, 0.14, 0.5, DM, 0, -0.02, 0.36)); break;
      case "kepce": a.add(kutu(0.04, 0.04, 0.44, DM, 0, 0, 0.2), kutu(0.14, 0.08, 0.14, DM, 0, -0.03, 0.46)); break;
      case "degnek": a.add(kutu(0.05, 1.1, 0.05, AH, 0, 0.42, 0.06), kutu(0.05, 0.05, 0.16, AH, 0, 0.96, 0.12)); break;
      case "olta": a.add(kutu(0.035, 1.3, 0.035, renkMat("#c9a15a"), 0, 0.5, 0.1), kutu(0.012, 0.5, 0.012, renkMat("#ffffff"), 0, 0.92, 0.2), kutu(0.07, 0.07, 0.07, renkMat("#e53935"), 0, 0.66, 0.2)); break;
      case "kitap": a.add(kutu(0.22, 0.28, 0.07, renkMat("#c2362f"), 0, 0.02, 0.08), kutu(0.2, 0.26, 0.05, renkMat("#fff8e1"), 0.012, 0.02, 0.08)); break;
      case "sepet": a.add(kutu(0.3, 0.18, 0.24, renkMat("#c48a4a"), 0, -0.06, 0.08), kutu(0.1, 0.1, 0.1, renkMat("#e5392f"), -0.07, 0.07, 0.06), kutu(0.1, 0.1, 0.1, renkMat("#f28c28"), 0.06, 0.07, 0.1), kutu(0.08, 0.1, 0.08, renkMat("#3fb24a"), 0, 0.09, 0.02)); break;
      case "balta": a.add(kutu(0.05, 0.05, 0.6, AH, 0, 0, 0.26), kutu(0.05, 0.22, 0.2, DM, 0, -0.06, 0.52)); break;
      case "dirgen": a.add(kutu(0.05, 1.25, 0.05, AH, 0, 0.5, 0.08), kutu(0.3, 0.05, 0.05, DM, 0, 1.12, 0.08), ...[-0.12, 0, 0.12].map((x) => kutu(0.035, 0.26, 0.035, DM, x, 1.27, 0.08))); break;
      case "fidan": a.add(kutu(0.16, 0.14, 0.16, renkMat("#b5653a"), 0, -0.04, 0.08), kutu(0.03, 0.2, 0.03, renkMat("#4c8a3a"), 0, 0.12, 0.08), kutu(0.14, 0.04, 0.08, renkMat("#6fc15a"), 0.05, 0.2, 0.08), kutu(0.1, 0.04, 0.08, renkMat("#6fc15a"), -0.05, 0.25, 0.08)); break;
    }
    kollar[1].add(a);
  }
  return { govde, kafa, kolSol: kollar[0], kolSag: kollar[1], bacaklar, ekstra: [], aletler: undefined, boy: 1.6 };
}

/**
 * 🧒 Oyuncu ve eski dükkâncı. Oyuncunun iki görünümü var (`lib/karakter.ts`, kullanıcı 8 Aralık 2026):
 *  · **mim**: ana sayfadaki Mim — krem gömlek, zümrüt yelek, lacivert pantolon, altın şeritli yeşil takke.
 *  · **kiz**: başörtülü Elif — kıyafeti ve örtü rengi DOLAPTAN (`giysi`, Parti ile aynı `oyuncuGorunusu`): uzun kollu, bileğe inen
 *    bol etekli elbise, bileğe inen uzun tunik ya da tunik + bol şalvar (saç yok). Dolaba girmemiş çocukta lila uzun tunik, gül örtü.
 * İskelet (bacak/kol pivotları, kafa, alet yuvaları) ikisinde de AYNI: yürüyüş, eylem ve aletler değişmez.
 */
function insanKur(tur: "oyuncu" | "dukkanci", yuz: THREE.Material, gorunum: OyuncuGorunum = "mim", giysi: PartiKarakterTanim = gorunusTanimi({}, "kiz")): Omit<Karakter, "grup" | "golge" | "tur" | "evre"> {
  const govde = new THREE.Group();
  const oy = tur === "oyuncu", kiz = oy && gorunum === "kiz";
  const css = (n: number) => `#${n.toString(16).padStart(6, "0")}`;
  const tunik = kiz && !!giysi.tunik, salvar = tunik && !giysi.uzunTunik;
  const alt = oy ? (kiz ? css(giysi.alt) : MIM_RENK.pantolon) : "#6b5a48";
  const gomlek = oy ? (kiz ? css(giysi.ust) : MIM_RENK.gomlek) : "#5aa86a";
  const ten = oy ? MIM_RENK.ten : "#f7cfa8";
  const bMat = kiz ? bacakMat : renkMat;
  const bacaklar = [-0.1, 0.1].map((x) => pivot(x, 0.42, 0,
    ...(salvar // bol şalvar, bilekte toplanır (altı ayakkabının içinde)
      ? [kutu(0.19, 0.3, 0.24, bMat(alt), 0, -0.15, 0), kutu(0.16, 0.1, 0.18, bMat(alt), 0, -0.32, 0.01)]
      : [kutu(kiz ? 0.15 : 0.17, 0.42, kiz ? 0.17 : 0.2, bMat(alt), 0, -0.21, 0)]),
    kutu(0.19, 0.09, 0.25, bMat("#5a3a24"), 0, -0.38, 0.02)));
  const kollar = [-0.29, 0.29].map((x) => pivot(x, 0.82, 0,
    kutu(0.13, 0.36, 0.15, renkMat(gomlek), 0, -0.16, 0),
    kutu(0.13, 0.1, 0.15, renkMat(ten), 0, -0.38, 0)));
  govde.add(...bacaklar, ...kollar);
  govde.add(kutu(0.44, 0.44, 0.27, renkMat(gomlek), 0, 0.64, 0));
  const kafa = pivot(0, 0.86, 0, yuzluKutu(0.56, 0.52, 0.5, ten, yuz, 0, 0.26, 0));
  let kucak: THREE.Object3D | undefined;
  if (kiz) {
    // Oturunca iki bacak ayrı ayrı okunmasın: etek (şalvarlı tunikte dize kadar) kucağı tek parça örter.
    const boy = salvar ? 0.24 : 0.33;
    kucak = pivot(0, 0.42, 0, kutu(0.46, boy, 0.27, renkMat(tunik ? gomlek : alt), 0, -boy / 2, 0));
    kucak.visible = false;
    govde.add(kucak);
    if (salvar) tunikEkle(govde, gomlek, css(ton(giysi.ust, 0.86)));
    else if (tunik) { // bileğe inen uzun tunik: etekle aynı kesim, koyu etek ucu
      uzunEtekEkle(govde, gomlek);
      govde.add(kutu(0.62, 0.06, 0.44, renkMat(css(ton(giysi.ust, 0.86))), 0, 0.095, 0));
    }
    else uzunEtekEkle(govde, alt);
    basortuEkle(kafa, govde, css(giysi.basortu!), tunik);
  } else if (oy) {
    // Mim: zümrüt yelek (önü açık, krem gömlek görünür), kahve saç, altın şeritli yeşil takke.
    govde.add(kutu(0.46, 0.4, 0.29, renkMat(MIM_RENK.yelek), 0, 0.66, -0.005), kutu(0.12, 0.36, 0.03, renkMat(MIM_RENK.gomlek), 0, 0.66, 0.145));
    kafa.add(kutu(0.58, 0.36, 0.12, renkMat(MIM_RENK.sac), 0, 0.33, -0.21), kutu(0.58, 0.05, 0.52, renkMat(MIM_RENK.sac), 0, 0.535, 0));
    kafa.add(kutu(0.5, 0.16, 0.48, renkMat(MIM_RENK.takke), 0, 0.64, 0), kutu(0.52, 0.05, 0.5, renkMat(MIM_RENK.serit), 0, 0.575, 0));
  } else {
    govde.add(kutu(0.32, 0.26, 0.03, renkMat("#f4f1e8"), 0, 0.58, 0.14));
    kafa.add(kutu(0.58, 0.36, 0.12, renkMat("#c7c7c7"), 0, 0.33, -0.21));
    kafa.add(kutu(0.6, 0.14, 0.54, renkMat("#e9dcc0"), 0, 0.56, 0));
    kafa.add(kutu(0.62, 0.04, 0.3, renkMat("#e9dcc0"), 0, 0.5, 0.36));
  }
  govde.add(kafa);
  let aletler: Karakter["aletler"];
  if (tur === "oyuncu") {
    const el = kollar[1];
    const capa = pivot(0, -0.42, 0.06, kutu(0.05, 0.05, 0.7, renkMat("#9a6b3d"), 0, 0, 0.3), kutu(0.2, 0.06, 0.1, renkMat("#b8c0c8"), 0, -0.04, 0.66));
    const kova = pivot(0, -0.5, 0.08, kutu(0.24, 0.2, 0.2, renkMat("#4aa3df"), 0, 0, 0), kutu(0.05, 0.05, 0.22, renkMat("#3586c0"), 0, 0.04, 0.18));
    const kese = pivot(0, -0.48, 0.06, kutu(0.18, 0.18, 0.14, renkMat("#c9965a"), 0, 0, 0), kutu(0.1, 0.05, 0.1, renkMat("#8a5a2c"), 0, 0.11, 0));
    const sepet = pivot(0, -0.5, 0.08, kutu(0.28, 0.16, 0.22, renkMat("#c48a4a"), 0, 0, 0), kutu(0.2, 0.04, 0.14, renkMat("#f28c28"), 0, 0.09, 0));
    for (const a of [capa, kova, kese, sepet]) { a.visible = false; el.add(a); }
    aletler = { capa, kova, kese, sepet };
  }
  return { govde, kafa, kolSol: kollar[0], kolSag: kollar[1], bacaklar, ekstra: [], aletler, boy: 1.6, kucak, bacakSalinim: kiz ? bacakSalinimi(giysi) : 1 };
}

/** Kucak eteği yalnız otururken görünür ve bacaklarla aynı açıdadır. */
export function kucakAyarla(k: Pick<Karakter, "kucak" | "bacaklar">, oturan: boolean) {
  if (!k.kucak) return;
  k.kucak.visible = oturan;
  k.kucak.rotation.x = k.bacaklar[0].rotation.x;
}

/** Elif'in çiftlikteki modeli (bekçi `ortunme.test.ts` aynı kurucuyu çağırır). */
export const ciftlikElifi = (giysi: PartiKarakterTanim, yuz: THREE.Material) => insanKur("oyuncu", yuz, "kiz", giysi);

/**
 * 🧒 Karakter seçme penceresi için oyuncunun önden resmi (PNG veri adresi). Geçici bir çizici kurulur ve hemen
 * bırakılır (`forceContextLoss`): pencere açıkken oyunun kendi WebGL bağlamına ek yük kalmasın.
 */
export function oyuncuOnizlemeResmi(g: OyuncuGorunum, boyut = 220): string {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  try {
    r.setSize(boyut, boyut);
    r.outputColorSpace = THREE.SRGBColorSpace;
    const sc = new THREE.Scene();
    sc.add(new THREE.AmbientLight(0xffffff, 1.6));
    const dl = new THREE.DirectionalLight(0xffffff, 1.4); dl.position.set(1.5, 3, 4); sc.add(dl);
    const doku = pikselDoku(yuzDokusu(g === "kiz" ? "oyuncuKiz" : "oyuncu"));
    const yuz = new THREE.MeshLambertMaterial({ map: doku });
    const p = insanKur("oyuncu", yuz, g);
    p.govde.rotation.y = -0.35;
    sc.add(p.govde);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    cam.position.set(0, 1.0, 3.6); cam.lookAt(0, 0.78, 0);
    r.render(sc, cam);
    const url = r.domElement.toDataURL("image/png");
    yuz.dispose(); doku.dispose();
    return url;
  } catch {
    return "";
  } finally {
    r.dispose(); r.forceContextLoss();
  }
}

function pitirKur(tur: PitirId, yuz: THREE.Material): Omit<Karakter, "grup" | "golge" | "tur" | "evre"> {
  const govde = new THREE.Group();
  const ekstra: THREE.Object3D[] = [];
  const bacaklar: THREE.Object3D[] = [];
  if (tur === "damla") {
    govde.add(yuzluKutu(0.62, 0.5, 0.6, "#5ec8ff", yuz, 0, 0.25, 0));
    govde.add(kutu(0.36, 0.18, 0.36, renkMat("#5ec8ff"), 0, 0.59, -0.02));
    govde.add(kutu(0.16, 0.16, 0.16, renkMat("#7fd6ff"), 0, 0.75, -0.02));
    govde.add(kutu(0.1, 0.1, 0.02, renkMat("#e6f8ff"), -0.18, 0.4, 0.31));
  } else if (tur === "filiz") {
    govde.add(yuzluKutu(0.54, 0.48, 0.5, "#8fdc6a", yuz, 0, 0.3, 0));
    for (const s of [-1, 1]) {
      const kulak = pivot(0.15 * s, 0.54, -0.04, kutu(0.13, 0.4, 0.05, renkMat("#4caf50"), 0, 0.2, 0));
      kulak.rotation.z = -0.28 * s;
      govde.add(kulak); ekstra.push(kulak);
      bacaklar.push(pivot(0.15 * s, 0.06, 0.05, kutu(0.15, 0.1, 0.2, renkMat("#6cbf48"), 0, 0, 0)));
    }
    govde.add(...bacaklar);
    govde.add(kutu(0.14, 0.14, 0.12, renkMat("#ffffff"), 0, 0.22, -0.3));
  } else if (tur === "pofu") {
    govde.add(yuzluKutu(0.7, 0.42, 0.52, "#fff6fb", yuz, 0, 0.62, 0));
    govde.add(kutu(0.36, 0.34, 0.4, renkMat("#fde9f4"), -0.38, 0.6, -0.02), kutu(0.36, 0.34, 0.4, renkMat("#fde9f4"), 0.38, 0.6, -0.02));
    govde.add(kutu(0.42, 0.24, 0.4, renkMat("#ffffff"), 0.05, 0.92, -0.04));
  } else if (tur === "kipir") {
    // Balık-Pıtırcık: turuncu gövde, sallanan kuyruk yüzgeci, sırt yüzgeci.
    govde.add(yuzluKutu(0.58, 0.46, 0.52, "#ff9a5c", yuz, 0, 0.3, 0));
    const kuyruk = pivot(0, 0.32, -0.26, kutu(0.05, 0.34, 0.26, renkMat("#ff7a3a"), 0, 0, -0.12));
    govde.add(kuyruk); ekstra.push(kuyruk);
    govde.add(kutu(0.05, 0.16, 0.26, renkMat("#ffb27a"), 0, 0.6, -0.02));
    for (const sx of [-1, 1]) govde.add(kutu(0.14, 0.04, 0.14, renkMat("#ffb27a"), 0.33 * sx, 0.22, 0.05));
  } else if (tur === "vizviz") {
    // Arı-Pıtırcık: çizgili tombul gövde, çırpan kanatlar.
    govde.add(yuzluKutu(0.52, 0.46, 0.5, "#ffd54a", yuz, 0, 0.5, 0));
    for (const zz of [-0.08, -0.2]) govde.add(kutu(0.53, 0.47, 0.05, renkMat("#3b2f1e"), 0, 0.5, zz));
    for (const sx of [-1, 1]) {
      const kanat = pivot(0.1 * sx, 0.74, -0.04, kutu(0.36, 0.03, 0.24, renkMat("#eaf6ff"), 0.18 * sx, 0, 0));
      govde.add(kanat); ekstra.push(kanat);
      govde.add(kutu(0.03, 0.14, 0.03, renkMat("#3b2f1e"), 0.1 * sx, 0.8, 0.2));
    }
  } else if (tur === "kartopu") {
    // Kardan Pıtırcık: iki kar topu, havuç burun, kırmızı atkı, dal kollar. Kar gövdenin hafif kendi ışığı var
    // (kardan adamın toplarındaki gibi): gece karanlıkta soluk kalıyordu.
    const kar = (KARTOPU_MAT ??= new THREE.MeshLambertMaterial({ color: "#f4f8ff", emissive: "#46566b" }));
    govde.add(kutu(0.62, 0.5, 0.58, kar, 0, 0.25, 0));
    govde.add(kutu(0.46, 0.42, 0.44, [kar, kar, kar, kar, yuz, kar], 0, 0.71, 0));
    govde.add(kutu(0.08, 0.08, 0.2, renkMat("#ff8a2a"), 0, 0.68, 0.3));
    govde.add(kutu(0.5, 0.1, 0.48, renkMat("#e53935"), 0, 0.52, 0));
    for (const sx of [-1, 1]) {
      const kol = pivot(0.3 * sx, 0.36, 0, kutu(0.32, 0.04, 0.04, renkMat("#7a5233"), 0.16 * sx, 0, 0));
      kol.rotation.z = 0.5 * sx;
      govde.add(kol); ekstra.push(kol);
    }
  } else if (tur === "aycik") {
    // Ay güvesi: mor gövde, ışıldayan büyük kanatlar.
    govde.add(yuzluKutu(0.4, 0.38, 0.42, "#b9a6ff", yuz, 0, 0.55, 0));
    for (const sx of [-1, 1]) {
      const kanat = pivot(0.18 * sx, 0.62, -0.06, kutu(0.5, 0.03, 0.38, new THREE.MeshLambertMaterial({ color: "#e2d8ff", emissive: "#6a4cff", emissiveIntensity: 0.35 }), 0.25 * sx, 0, 0));
      govde.add(kanat); ekstra.push(kanat);
      govde.add(kutu(0.03, 0.18, 0.03, renkMat("#5a46a8"), 0.08 * sx, 0.82, 0.16));
    }
  } else {
    govde.add(kutu(0.52, 0.32, 0.6, renkMat("#ffcf3f"), 0, 0.26, -0.05));
    govde.add(kutu(0.04, 0.33, 0.61, renkMat("#c58f12"), 0, 0.27, -0.05));
    govde.add(yuzluKutu(0.36, 0.3, 0.24, "#ffcf3f", yuz, 0, 0.3, 0.34));
    for (const s of [-1, 1]) {
      const anten = pivot(0.1 * s, 0.45, 0.38, kutu(0.03, 0.22, 0.03, renkMat("#5a4126"), 0, 0.1, 0), kutu(0.08, 0.08, 0.08, renkMat("#fff1a0"), 0, 0.23, 0));
      anten.rotation.z = -0.3 * s;
      govde.add(anten); ekstra.push(anten);
      for (const z of [-0.2, 0.05]) {
        const b = pivot(0.27 * s, 0.1, z, kutu(0.12, 0.05, 0.05, renkMat("#5a4126"), 0.04 * s, 0, 0));
        govde.add(b); bacaklar.push(b);
      }
    }
  }
  return { govde, bacaklar, ekstra, boy: tur === "pofu" || tur === "vizviz" || tur === "aycik" ? 1.15 : tur === "kartopu" ? 1.0 : 0.9 };
}

/** At (binilir) ve evcil dostlar (kedi / köpek). */
function dostKur(tur: "at" | EvcilTuru, yuz: THREE.Material): Omit<Karakter, "grup" | "golge" | "tur" | "evre"> {
  const govde = new THREE.Group();
  const bacaklar: THREE.Object3D[] = [];
  const ekstra: THREE.Object3D[] = [];
  if (tur === "at") {
    const k = "#a06c3c", koyu = "#5a3a22";
    govde.add(kutu(0.5, 0.5, 1.1, renkMat(k), 0, 0.95, 0));
    const kafa = pivot(0, 1.15, 0.52, kutu(0.26, 0.5, 0.3, renkMat(k), 0, 0.2, 0.05), yuzluKutu(0.3, 0.3, 0.42, k, yuz, 0, 0.42, 0.22));
    kafa.add(kutu(0.08, 0.5, 0.36, renkMat(koyu), 0, 0.35, -0.08));
    for (const sx of [-1, 1]) kafa.add(kutu(0.06, 0.12, 0.06, renkMat(koyu), 0.1 * sx, 0.62, 0.12));
    kafa.rotation.x = 0.25;
    govde.add(kafa);
    // Kuyruk: kökten sallanan iki kademe (üstte dar, altta kabarık).
    const kuyruk = pivot(0, 1.12, -0.56, kutu(0.09, 0.3, 0.09, renkMat(koyu), 0, -0.13, -0.03), kutu(0.13, 0.32, 0.12, renkMat(koyu), 0, -0.42, -0.04));
    kuyruk.rotation.x = 0.22;
    govde.add(kuyruk);
    kafa.add(kutu(0.1, 0.12, 0.14, renkMat(koyu), 0, 0.62, 0.02));            // kâkül
    govde.add(kutu(0.54, 0.03, 0.56, renkMat("#f4e3b0"), 0, 1.205, 0));       // eyer örtüsü
    govde.add(kutu(0.52, 0.06, 0.4, renkMat("#c43c3c"), 0, 1.24, 0));         // eyer
    govde.add(kutu(0.2, 0.08, 0.08, renkMat("#8f2a2a"), 0, 1.3, -0.18));      // eyer arkalığı
    for (const [x, z] of [[-0.16, 0.38], [0.16, 0.38], [-0.16, -0.38], [0.16, -0.38]]) {
      const b = pivot(x, 0.72, z, kutu(0.13, 0.62, 0.13, renkMat(k), 0, -0.31, 0), kutu(0.14, 0.1, 0.14, renkMat("#3a2a1e"), 0, -0.66, 0));
      bacaklar.push(b); govde.add(b);
    }
    return { govde, kafa, bacaklar, ekstra, boy: 1.7, kuyruk };
  }
  const k = tur === "kedi" ? "#f5a35c" : "#c8925a";
  const boy = tur === "kedi" ? 0.9 : 1;
  govde.add(kutu(0.3 * boy, 0.28 * boy, 0.52 * boy, renkMat(k), 0, 0.3 * boy, 0));
  const kafa = pivot(0, 0.42 * boy, 0.28 * boy, yuzluKutu(0.34 * boy, 0.3 * boy, 0.3 * boy, k, yuz, 0, 0.14 * boy, 0.04));
  const koyuK = tur === "kedi" ? "#e88a3a" : "#7a5233", acikK = tur === "kedi" ? "#fff1e0" : "#f0dcc0";
  if (tur === "kedi") {
    // Sivri kulak (içi pembe) + sırtta iki koyu çizgi: köpekten ÜSTTEN ayrılır.
    for (const sx of [-1, 1]) kafa.add(kutu(0.09, 0.12, 0.06, renkMat(k), 0.11 * sx, 0.34, 0), kutu(0.05, 0.07, 0.02, renkMat("#ffb3c6"), 0.11 * sx, 0.33, 0.035));
    for (const zz of [0.06, -0.1]) govde.add(kutu(0.3 * boy + 0.01, 0.03, 0.06, renkMat(koyuK), 0, 0.44 * boy, zz * boy));
  } else {
    // Sarkık kulak: başın yanından aşağı düşer.
    for (const sx of [-1, 1]) kafa.add(kutu(0.06, 0.2, 0.14, renkMat(koyuK), 0.19 * sx, 0.1, 0));
    govde.add(kutu(0.2, 0.03, 0.2, renkMat(koyuK), 0.04, 0.45, -0.1));        // sırt lekesi
  }
  govde.add(kafa);
  govde.add(kutu(0.22 * boy, 0.06, 0.4 * boy, renkMat(acikK), 0, 0.17 * boy, 0.02));                     // karın
  govde.add(kutu(0.32 * boy, 0.06, 0.07, renkMat(tur === "kedi" ? "#4aa3df" : "#e53935"), 0, 0.4 * boy, 0.23 * boy)); // tasma
  const kuyruk = pivot(0, 0.38 * boy, -0.26 * boy, kutu(0.06, 0.06, 0.3, renkMat(tur === "kedi" ? "#e88a3a" : "#a8743e"), 0, 0.08, -0.13));
  kuyruk.rotation.x = tur === "kedi" ? -0.9 : -0.5;
  govde.add(kuyruk); ekstra.push(kuyruk);
  for (const [x, z] of [[-0.09, 0.16], [0.09, 0.16], [-0.09, -0.16], [0.09, -0.16]]) {
    const b = pivot(x * boy, 0.18 * boy, z * boy, kutu(0.08, 0.13 * boy, 0.08, renkMat(k), 0, -0.065 * boy, 0), kutu(0.09, 0.05 * boy, 0.1, renkMat(acikK), 0, -0.155 * boy, 0.01));
    bacaklar.push(b); govde.add(b);
  }
  return { govde, kafa, bacaklar, ekstra, boy: 0.7 };
}

/** Fısıltı Ormanı hayvanları (sevimli, bloklu — çiftliğin dili). */
function ormanHayvanKur(tur: OrmanHayvanId | "baykus", yuz: THREE.Material): Omit<Karakter, "grup" | "golge" | "tur" | "evre"> {
  const govde = new THREE.Group();
  const bacaklar: THREE.Object3D[] = [];
  const ekstra: THREE.Object3D[] = [];
  const bacak = (x: number, z: number, y: number, w: number, renk: string) => {
    const b = pivot(x, y, z, kutu(w, y, w, renkMat(renk), 0, -y / 2, 0));
    bacaklar.push(b); govde.add(b);
  };
  if (tur === "tilki") {
    const k = "#ee8434";
    govde.add(kutu(0.3, 0.27, 0.56, renkMat(k), 0, 0.3, 0));
    govde.add(kutu(0.22, 0.1, 0.4, renkMat("#fff3e6"), 0, 0.2, 0.02));
    const kafa = pivot(0, 0.42, 0.3, yuzluKutu(0.34, 0.3, 0.3, k, yuz, 0, 0.14, 0.04));
    for (const sx of [-1, 1]) { kafa.add(kutu(0.1, 0.14, 0.06, renkMat(k), 0.11 * sx, 0.34, 0)); kafa.add(kutu(0.1, 0.05, 0.065, renkMat("#4a2a18"), 0.11 * sx, 0.42, 0)); }
    govde.add(kafa);
    const kuyruk = pivot(0, 0.36, -0.28, kutu(0.16, 0.16, 0.36, renkMat(k), 0, 0.04, -0.16), kutu(0.17, 0.17, 0.1, renkMat("#fff3e6"), 0, 0.04, -0.37));
    kuyruk.rotation.x = -0.35;
    govde.add(kuyruk); ekstra.push(kuyruk);
    for (const [x, z] of [[-0.09, 0.17], [0.09, 0.17], [-0.09, -0.17], [0.09, -0.17]]) bacak(x, z, 0.18, 0.08, "#5a3020");
    return { govde, kafa, bacaklar, ekstra, boy: 0.75 };
  }
  if (tur === "tavsan") {
    const k = "#f1ebe4";
    govde.add(kutu(0.28, 0.26, 0.34, renkMat(k), 0, 0.22, 0));
    const kafa = pivot(0, 0.34, 0.16, yuzluKutu(0.28, 0.26, 0.26, k, yuz, 0, 0.12, 0.03));
    for (const sx of [-1, 1]) {
      const kulak = pivot(0.07 * sx, 0.24, 0, kutu(0.07, 0.32, 0.05, renkMat(k), 0, 0.16, 0), kutu(0.04, 0.24, 0.02, renkMat("#ffb3c6"), 0, 0.16, 0.03));
      kulak.rotation.z = -0.12 * sx;
      kafa.add(kulak); ekstra.push(kulak);
    }
    govde.add(kafa);
    govde.add(kutu(0.12, 0.12, 0.1, renkMat("#ffffff"), 0, 0.26, -0.2));
    for (const [x, z] of [[-0.08, 0.1], [0.08, 0.1], [-0.08, -0.1], [0.08, -0.1]]) bacak(x, z, 0.1, 0.08, k);
    return { govde, kafa, bacaklar, ekstra, boy: 0.75 };
  }
  if (tur === "ayi") {
    const k = "#9a6a3e";
    govde.add(kutu(0.58, 0.52, 0.78, renkMat(k), 0, 0.6, 0));
    const kafa = pivot(0, 0.82, 0.42, yuzluKutu(0.46, 0.42, 0.4, k, yuz, 0, 0.12, 0.08));
    for (const sx of [-1, 1]) kafa.add(kutu(0.12, 0.12, 0.08, renkMat("#7a5030"), 0.19 * sx, 0.38, 0.04));
    govde.add(kafa);
    for (const [x, z] of [[-0.18, 0.24], [0.18, 0.24], [-0.18, -0.24], [0.18, -0.24]]) bacak(x, z, 0.38, 0.16, "#7a5030");
    return { govde, kafa, bacaklar, ekstra, boy: 1.15 };
  }
  if (tur === "baykus") {
    // 🦉 Bilge Baykuş, UZAKTAN baykuş okunsun diye (20 Kas 2026; video modeli anıt sahnesindeki eski kutuyu "ayı/köstebek
    // benzeri" diye tarif etti): gövdeden iri baş, iki yana açılan KULAK TÜYLERİ, büyük yuvarlak gözler (açık yüz
    // diski + sarı halka + koyu göz bebeği + parıltı), gözlerin üstünde V kaş, küçük sivri gaga, göğüste açık renk
    // benekli tüy, iki yanda çizgili kanat. Yüz hafif yukarı bakar: kamera güneyden ~55° iner, gözler görünsün.
    const kahve = "#9a6b40", koyu = "#6a4528", krem = "#f4e4c2", disk = "#fbf1dc", sari = "#ffc83a", bebek = "#1f1828", gagaR = "#f0a43a";
    govde.add(kutu(0.42, 0.34, 0.34, renkMat(kahve), 0, 0.27, 0));                          // gövde
    // Göğüs: açık renk TEK parça, altında bir ton koyu kuşak (yüzeye serpilmiş benek yok: üslup kuralı).
    govde.add(kutu(0.3, 0.27, 0.025, renkMat(krem), 0, 0.26, 0.18));                         // göğüs
    govde.add(kutu(0.3, 0.06, 0.03, renkMat("#d9b98a"), 0, 0.14, 0.182));                    // göğüs kuşağı
    govde.add(kutu(0.2, 0.06, 0.14, renkMat(koyu), 0, 0.13, -0.2));                          // kuyruk
    const kafa = pivot(0, 0.44, 0.01);
    kafa.add(kutu(0.52, 0.36, 0.38, renkMat(kahve), 0, 0.18, 0));                             // iri baş
    kafa.add(kutu(0.46, 0.28, 0.03, renkMat(disk), 0, 0.17, 0.195));                         // yüz diski
    for (const sx of [-1, 1]) {
      kafa.add(kutu(0.19, 0.19, 0.035, renkMat(sari), 0.115 * sx, 0.19, 0.215));             // göz halkası
      kafa.add(kutu(0.105, 0.115, 0.03, renkMat(bebek), 0.115 * sx, 0.185, 0.24));           // göz bebeği
      kafa.add(kutu(0.035, 0.035, 0.02, renkMat("#ffffff"), 0.115 * sx - 0.025, 0.215, 0.258)); // parıltı
      const kas = kutu(0.17, 0.04, 0.035, renkMat(koyu), 0.105 * sx, 0.305, 0.205);           // V kaş (içe doğru iner)
      kas.rotation.z = 0.32 * sx;
      kafa.add(kas);
      // Kulak tüyü: başın üst köşesinden dışa açılan sivri tutam (üstten de görünür).
      const tuy = pivot(0.2 * sx, 0.33, -0.02, kutu(0.12, 0.22, 0.12, renkMat(koyu), 0, 0.1, 0), kutu(0.07, 0.1, 0.08, renkMat(koyu), 0.015 * sx, 0.25, 0));
      tuy.rotation.z = -0.5 * sx;
      kafa.add(tuy);
    }
    kafa.add(kutu(0.07, 0.08, 0.06, renkMat(gagaR), 0, 0.1, 0.225));                          // gaga
    kafa.add(kutu(0.035, 0.045, 0.045, renkMat(gagaR), 0, 0.045, 0.235));                      // gaganın sivri ucu
    kafa.rotation.x = -0.22;
    govde.add(kafa);
    for (const sx of [-1, 1]) {
      // Kanat: koyu, iki açık çizgili; omuzdan sarkar (çırpışta `ekstra` döner).
      const kanat = pivot(0.22 * sx, 0.42, 0, kutu(0.06, 0.3, 0.3, renkMat("#7a5232"), 0.02 * sx, -0.14, -0.01),
        kutu(0.066, 0.035, 0.26, renkMat("#cfa676"), 0.02 * sx, -0.08, -0.01), kutu(0.066, 0.035, 0.22, renkMat("#cfa676"), 0.02 * sx, -0.19, -0.02));
      govde.add(kanat); ekstra.push(kanat);
      bacak(0.09 * sx, 0.02, 0.1, 0.06, "#f5a623");
      govde.add(kutu(0.09, 0.03, 0.1, renkMat("#f5a623"), 0.09 * sx, 0.015, 0.06));          // pençe
    }
    // Parça başına TEK örgü (baş, iki kanat, gövde); bacaklar ayrı. Görünüş aynı, çizim çağrısı az.
    parcaBirlestir(kafa);
    for (const k of ekstra) parcaBirlestir(k);
    parcaBirlestir(govde, new Set<THREE.Object3D>([kafa, ...ekstra, ...bacaklar]));
    // `boy` kulak tüylerinin ucuna kadar: ifade balonu tüyleri örtmesin.
    return { govde, kafa, bacaklar, ekstra, boy: 1.0 };
  }
  // Kuş: gövde + kanatlar (ekstra) + ince bacaklar.
  const kus = tur === "kus";
  const k = kus ? "#5aaee8" : "#a8794c";
  const o = kus ? 1 : 1.7;
  govde.add(kutu(0.2 * o, 0.2 * o, 0.24 * o, renkMat(k), 0, 0.22 * o, 0));
  govde.add(kutu(0.14 * o, 0.12 * o, 0.04, renkMat(kus ? "#ffe08a" : "#e8cfa0"), 0, 0.2 * o, 0.12 * o));
  const kafa = pivot(0, 0.32 * o, 0.04 * o, yuzluKutu(0.2 * o, 0.18 * o, 0.18 * o, k, yuz, 0, 0.08 * o, 0.02));
  if (!kus) for (const sx of [-1, 1]) kafa.add(kutu(0.06, 0.08, 0.04, renkMat("#6e4a2c"), 0.12 * sx, 0.2 * o, 0));
  govde.add(kafa);
  for (const sx of [-1, 1]) {
    const kanat = pivot(0.11 * o * sx, 0.28 * o, 0, kutu(0.04, 0.14 * o, 0.2 * o, renkMat(kus ? "#3b8fd0" : "#8a5e38"), 0.02 * sx, -0.06 * o, 0));
    govde.add(kanat); ekstra.push(kanat);
  }
  govde.add(kutu(0.1 * o, 0.04, 0.1 * o, renkMat(k), 0, 0.17 * o, -0.15 * o));
  for (const sx of [-1, 1]) bacak(0.05 * sx * o, 0, 0.12 * o, 0.03, "#f5a623");
  return { govde, kafa, bacaklar, ekstra, boy: kus ? 0.45 : 0.75 };
}

function hayvanKur(tur: HayvanTuru, yuz: THREE.Material, inekMat: THREE.Material): Omit<Karakter, "grup" | "golge" | "tur" | "evre"> {
  // ⚠️ SİLUET KURALI (`docs/ciftlik-karakter-uslubu.md`): kamera YUKARIDAN-ARKADAN bakar; hayvanı
  // tanıtan şey sırtın ve başın ÜSTTEN görünen çizgisidir (kulak, boynuz, kuyruk, yün kabarıklığı).
  // Ayrıntı yalnız silueti DEĞİŞTİRİYORSA eklenir — yüzeye serpilmiş süs yok.
  const govde = new THREE.Group();
  const bacaklar: THREE.Object3D[] = [];
  if (tur === "tavuk") {
    const ak = "#fbfbf6", golgeAk = "#e9e7dc", turuncu = "#f5a623";
    govde.add(kutu(0.36, 0.3, 0.44, renkMat(ak), 0, 0.36, 0));
    govde.add(kutu(0.3, 0.1, 0.34, renkMat(golgeAk), 0, 0.2, 0));            // karın
    // Kuyruk: yukarı kalkık iki kademeli yelpaze — tavuğu üstten tanıtan çizgi.
    const kuyruk = pivot(0, 0.46, -0.2, kutu(0.22, 0.24, 0.08, renkMat(ak), 0, 0.1, -0.04), kutu(0.12, 0.14, 0.07, renkMat(golgeAk), 0, 0.26, -0.07));
    kuyruk.rotation.x = -0.5;
    govde.add(kuyruk);
    const kanatlar = [-1, 1].map((sx) => {
      const k = pivot(0.18 * sx, 0.48, 0.02, kutu(0.05, 0.2, 0.3, renkMat(golgeAk), 0.025 * sx, -0.1, -0.02));
      govde.add(k);
      return k;
    });
    const kafa = pivot(0, 0.5, 0.18, yuzluKutu(0.24, 0.26, 0.22, ak, yuz, 0, 0.14, 0));
    kafa.add(kutu(0.08, 0.06, 0.1, renkMat(turuncu), 0, 0.12, 0.15));         // gaga
    kafa.add(kutu(0.06, 0.08, 0.1, renkMat("#e53935"), 0, 0.3, 0.03), kutu(0.06, 0.05, 0.08, renkMat("#e53935"), 0, 0.29, -0.06)); // kademeli ibik
    kafa.add(kutu(0.05, 0.07, 0.04, renkMat("#e53935"), 0, 0.05, 0.13));      // sakal
    govde.add(kafa);
    for (const s of [-1, 1]) {
      const b = pivot(0.08 * s, 0.2, 0, kutu(0.05, 0.2, 0.05, renkMat(turuncu), 0, -0.1, 0), kutu(0.11, 0.03, 0.14, renkMat(turuncu), 0, -0.185, 0.03));
      bacaklar.push(b); govde.add(b);
    }
    return { govde, kafa, bacaklar, ekstra: [], boy: 0.8, kanatlar };
  }
  if (tur === "koyun") {
    const yun = "#f5f2ea", yunAcik = "#ffffff", yuzR = "#4a3d38", toynak = "#2e2522";
    // Yün TEK koli değil: orta kuşak daha geniş, üstte ve arkada kabarıklık → kenar çizgisi tırtıklı.
    govde.add(kutu(0.62, 0.54, 0.82, renkMat(yun), 0, 0.68, 0));
    govde.add(kutu(0.72, 0.3, 0.6, renkMat(yun), 0, 0.7, -0.02));             // yanlara taşan kuşak
    govde.add(kutu(0.5, 0.16, 0.58, renkMat(yunAcik), 0, 1.0, -0.02));        // sırt
    govde.add(kutu(0.3, 0.1, 0.3, renkMat(yunAcik), 0.04, 1.1, -0.08));       // tepe tutamı
    govde.add(kutu(0.5, 0.36, 0.1, renkMat(yunAcik), 0, 0.72, -0.44));        // sağrı
    govde.add(kutu(0.46, 0.3, 0.1, renkMat(yunAcik), 0, 0.6, 0.43));          // göğüs
    const kuyruk = pivot(0, 0.82, -0.48, kutu(0.14, 0.2, 0.12, renkMat(yun), 0, -0.08, -0.03));
    govde.add(kuyruk);
    const kafa = pivot(0, 0.78, 0.44, yuzluKutu(0.34, 0.34, 0.3, yuzR, yuz, 0, 0.06, 0.1));
    kafa.add(kutu(0.4, 0.14, 0.3, renkMat(yunAcik), 0, 0.25, 0.04));          // yün başlık
    kafa.add(kutu(0.2, 0.08, 0.16, renkMat(yunAcik), 0, 0.34, 0.02));
    for (const sx of [-1, 1]) {                                               // sarkık kulak
      const kulak = pivot(0.17 * sx, 0.14, 0.04, kutu(0.16, 0.07, 0.1, renkMat(yuzR), 0.08 * sx, 0, 0));
      kulak.rotation.z = -0.45 * sx;
      kafa.add(kulak);
    }
    govde.add(kafa);
    for (const [x, z] of [[-0.2, 0.28], [0.2, 0.28], [-0.2, -0.28], [0.2, -0.28]]) {
      const b = pivot(x, 0.42, z,
        kutu(0.17, 0.1, 0.17, renkMat(yun), 0, -0.05, 0),                     // yün paça
        kutu(0.12, 0.3, 0.12, renkMat(yuzR), 0, -0.22, 0),
        kutu(0.13, 0.07, 0.13, renkMat(toynak), 0, -0.385, 0));
      bacaklar.push(b); govde.add(b);
    }
    return { govde, kafa, bacaklar, ekstra: [], boy: 1.2, kuyruk };
  }
  const ak = "#fbfbf6", pembe = "#ffb3c1", kara = "#2b2b2b";
  govde.add(kutu(0.62, 0.5, 0.96, inekMat, 0, 0.75, 0));
  const kafa = pivot(0, 0.82, 0.5, yuzluKutu(0.42, 0.38, 0.34, ak, yuz, 0, 0.1, 0.12));
  kafa.add(kutu(0.32, 0.16, 0.06, renkMat(pembe), 0, 0.0, 0.31));             // burun
  for (const s of [-1, 1]) {
    const boynuz = pivot(0.15 * s, 0.29, 0.06, kutu(0.07, 0.14, 0.07, renkMat("#f3e3c1"), 0, 0.07, 0));
    boynuz.rotation.z = -0.35 * s;                                            // dışa açılan boynuz
    const kulak = pivot(0.2 * s, 0.2, 0.04, kutu(0.16, 0.08, 0.06, renkMat(kara), 0.08 * s, 0, 0), kutu(0.1, 0.04, 0.02, renkMat(pembe), 0.08 * s, 0, 0.035));
    kulak.rotation.z = -0.2 * s;
    kafa.add(boynuz, kulak);
  }
  govde.add(kafa);
  govde.add(kutu(0.2, 0.08, 0.2, renkMat(pembe), 0, 0.47, -0.1));             // meme
  // Kuyruk: ince sap + koyu püskül; kökten sallanır.
  const kuyruk = pivot(0, 0.96, -0.49, kutu(0.05, 0.4, 0.05, renkMat(ak), 0, -0.2, -0.02), kutu(0.1, 0.13, 0.1, renkMat(kara), 0, -0.44, -0.02));
  kuyruk.rotation.x = 0.18;
  govde.add(kuyruk);
  for (const [x, z] of [[-0.22, 0.33], [0.22, 0.33], [-0.22, -0.33], [0.22, -0.33]]) {
    const b = pivot(x, 0.5, z, kutu(0.16, 0.42, 0.16, renkMat(ak), 0, -0.21, 0), kutu(0.17, 0.08, 0.17, renkMat("#4a3a30"), 0, -0.46, 0));
    bacaklar.push(b); govde.add(b);
  }
  return { govde, kafa, bacaklar, ekstra: [], boy: 1.3, kuyruk };
}

// ---------------------------------------------------------------------------
// Gün ışığı paleti
// ---------------------------------------------------------------------------
interface Isik { gok: THREE.Color; ortam: THREE.Color; ortamG: number; gunes: THREE.Color; gunesG: number; gece: number }
const ANAHTAR: Array<[number, string, string, number, string, number]> = [
  // saat, gök, ortam rengi, ortam gücü, güneş rengi, güneş gücü
  [6, "#f7c2a2", "#ffd9c4", 1.55, "#ffb27a", 0.75],
  [8.5, "#9ad7ff", "#fff7ef", 2.0, "#fff1d6", 1.45],
  [16.5, "#9ad7ff", "#fff7ef", 2.0, "#fff1d6", 1.45],
  [19, "#ffab7a", "#ffcfae", 1.55, "#ff9a5a", 0.95],
  [20.5, "#5d5fa3", "#b9b6ff", 1.15, "#a08cff", 0.3],
  [22, "#1d2b5a", "#8ea2ff", 0.95, "#8090ff", 0.12],
  [24, "#16234d", "#8398ff", 0.9, "#8090ff", 0.1],
];
function isikHesapla(saat: number, yagmur: boolean, kis = false): Isik {
  let i = 0;
  while (i < ANAHTAR.length - 2 && saat > ANAHTAR[i + 1][0]) i++;
  const a = ANAHTAR[i], b = ANAHTAR[i + 1];
  const t = Math.min(1, Math.max(0, (saat - a[0]) / (b[0] - a[0])));
  const gok = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), t);
  const ortam = new THREE.Color(a[2]).lerp(new THREE.Color(b[2]), t);
  const gunes = new THREE.Color(a[4]).lerp(new THREE.Color(b[4]), t);
  let ortamG = a[3] + (b[3] - a[3]) * t, gunesG = a[5] + (b[5] - a[5]) * t;
  const gece = Math.min(1, Math.max(0, (saat - 19.2) / 1.6));
  if (kis && !yagmur) gok.lerp(new THREE.Color("#c9e2f5"), 0.35 * (1 - gece));
  if (yagmur) {
    gok.lerp(new THREE.Color(kis ? "#c8d4e0" : "#9fb1c2"), 0.65 * (1 - gece * 0.6));
    ortam.lerp(new THREE.Color("#dfe7ee"), 0.5);
    ortamG *= 0.92; gunesG *= 0.35;
  }
  return { gok, ortam, ortamG, gunes, gunesG, gece };
}

// ---------------------------------------------------------------------------
// Parçacıklar (voksel küpler)
// ---------------------------------------------------------------------------
export type ParcacikTuru = "toprak" | "su" | "yaprak" | "altin" | "parilti" | "tohum" | "konfeti" | "toz" | "tas" | "tuy" | "bulut";
const P_RENK: Record<ParcacikTuru, string[]> = {
  toprak: ["#8f5f39", "#a06d44", "#6f4627"],
  su: ["#6fd0ff", "#a8e6ff", "#3fb0ea"],
  yaprak: ["#5ec45e", "#46a64a", "#8fdc6a"],
  altin: ["#ffd84a", "#ffc21a", "#fff1a0"],
  parilti: ["#fff6c2", "#ffffff", "#ffe066"],
  tohum: ["#e9d39a", "#c9a46a"],
  konfeti: ["#ff5a6e", "#ffd84a", "#6aa8ff", "#8fdc6a", "#ff9ad5"],
  /** Adım tozu: açık, yumuşak, yere yakın. */
  toz: ["#e8dcc2", "#d9c9a6", "#f4ecd8"],
  /** Kırılan taşın parçaları: iri, ağır, gri. */
  tas: ["#8d8d96", "#a5a5ad", "#6f6f78"],
  /** Kalkan karganın tüyleri: koyu, hafif (konfeti gibi süzülür). */
  tuy: ["#2b2f3c", "#3a4052", "#1f2230"],
  /** Kar bulutu ("poof"): iri, beyaz, yavaş yayılır; kardan adamın Kartopu'ya dönüşünü örter. */
  bulut: ["#ffffff", "#eef6ff", "#dbe9f8"],
};
const P_AZAMI = 240;

interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; omur: number; azami: number; boy: number; agirlik: number; renk: THREE.Color }

// ---------------------------------------------------------------------------
// Sahne
// ---------------------------------------------------------------------------
export interface Varlik { tur: "pitir" | "hayvan" | "evcil" | "at"; id: string; x: number; z: number }

interface Gezgin {
  kar: Karakter; x: number; z: number; hx: number; hz: number; bekle: number; hiz: number; yon: number; ziplama: number;
  /** Üst üste kaç kez yol kesildi (çit, gölet) — çok olursa "puf" diye hedefe geçer. */
  takildi?: number;
  /** Sabah gösterisinde konumu dışarıdan sürülür (gezinmez). */
  kilit?: boolean;
  kilitHiz?: number;
  /** Gösteride zıplama yüksekliği (blok). */
  ekY?: number;
}

/** Karenin kendi küçük farkı (dönüş, boy) — tarlada ekinler kopya gibi durmasın. */
function kareFark(x: number, z: number): { aci: number; olcek: number } {
  const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  const f = h - Math.floor(h);
  return { aci: f * Math.PI * 2, olcek: EKIN_OLCEK * (0.92 + ((f * 7.3) % 1) * 0.16) };
}
/**
 * Model boyları (blok). ⚠️ Telefonda 1 blok ≈ 37 px: ilk sürümde gerçek oranlı
 * elma 9 px'lik bir nokta kalıyordu — ağaçtaki meyve ve hayvan ürünü bilerek iri.
 */
const EKIN_OLCEK = 1.3;
const BAHCE_MEYVE_OLCEK = 1.7;
const ESYA_OLCEK = { urun: 2.6, av: 2.2 };

/**
 * 🍎 ELMA AĞACI — taçta asılı elmaların yerleri: [açı, taç merkezine göre yükseklik — DEV taç
 * biriminde; normal tacta `ELMA_DEV_OLCEK`e bölünür]. Açı: dx = cos, dz = sin (+z GÜNEY = kameraya
 * doğru). Hepsi kameranın gördüğü doğu-güney-batı yayında; yer, tacın dış yüzü IŞINLA bulunur
 * (`kocaYaprakKur`). 0 = altın (soru) elması — yalnız o gün soru varsa (`elmaSoruluMu`), 1 = çürük
 * elma; ötekiler kırmızı. Elma DÜŞERKEN iniş yönüne en yakın yerdeki elma kopar — çocuk elmanın
 * nereden geldiğini görür.
 */
const KOCA_SLOTLAR: Array<[number, number]> = [
  [0.5 * Math.PI, -0.6], [0.82 * Math.PI, 0.25], [0.14 * Math.PI, -0.45], [0.34 * Math.PI, 0.55],
  [0.62 * Math.PI, -1.15], [0.44 * Math.PI, 1.05], [0.96 * Math.PI, -0.65], [0.24 * Math.PI, -1.2],
  [0.7 * Math.PI, 0.85], [1.1 * Math.PI, 0.05], [-0.08 * Math.PI, 0.3],
];
/** Olgun değilken görünen küçük yeşil elmaların yerleri. */
const KOCA_HAM = [2, 3, 4, 5, 6, 7];
/**
 * Taçtaki elmanın YEREL ölçeği: normal ağaçta dünya boyu da budur; hasatta taçla birlikte büyür
 * (× `ELMA_DEV_OLCEK` ≈ 2.6 — eski koca ağacın elması kadar). Düşen elma kopan elmanın boyunda.
 */
const KOCA_ELMA_OLCEK = 1.55;
/**
 * Kopmadan önceki titreme (sn) — "şimdi düşecek" (anticipation). İniş yerindeki gölge de bu kadar
 * önce belirir: v2'de 0.35 → 0.6 (kullanıcı: "çabucak düşmesin, karakter zevk alsın").
 */
const ELMA_TITRE = 0.6;
/** Yerdeki elma bu kadar bekler (son 1.5 sn yanıp söner), sonra KENDİSİ sepete uçar — kaybolmaz. */
const ELMA_YERDE_SN = 6;
/** Çürük elma yerde bu kadar durur, sonra toprağa karışır. */
const CURUK_YERDE_SN = 2.5;
/** Yerçekimi (blok/sn²). v2: 7.5 → 4.2 — dev taçtan iniş ~2 sn (eskiden ~1.4). */
const ELMA_G = 4.2;
/**
 * Sallamanın KENDİ elmaları (zaten sepette) daha hızlı düşer: sallayınca "pat pat pat" gövdenin dibine,
 * yağmur başlamadan biter (v5 — eskiden dev taçtan ~2.5 sn düşüp ilk yağmur meyvesiyle havadaydı).
 */
const ELMA_G_OTO = 9;
/** Havada yakalama: sepetin altında, gövdenin bu kadar yakınında (blok). v3: sepet → biraz geniş. */
const YAKALA_R = 1.05;
/** Kaçınılacak şey (çürük/dal) ancak TAM sepete düşerse sayılır — daha dar (affedici). */
const KOTU_YAKALA_R = 0.72;
/** 🧺 Sepetin yeri (başın üstü) ve yakalama penceresinin üst/alt sınırı (dünya y). */
const SEPET_Y = 1.95, SEPET_UST = ZEMIN_Y + 2.35, SEPET_ALT = ZEMIN_Y + 1.0;
/** v3 süzülme: kopan meyve `POP_SN`'de (`_ciftlikBahce`) ağacın önüne fırlar (sıçrayış `POP_ZIP`), sonra salınarak iner. */
const POP_ZIP = 0.7, SALINIM = 0.1;
/** İniş halkası: düşüş başında bu boyda, inişte bu boyda (daralan halka = "ne zaman"). */
const HALKA_BAS = 2.1, HALKA_SON = 0.95;
/** Yaprak paraşütünün boyu (koca ağacın elması ölçeğinde) ve kuru dalın ölçeği. */
const PARASUT_OLCEK = 2.6, DAL_OLCEK = 2.3;
/** Dev ağaç: büyüme / küçülme süresi (sn) ve son elma bittikten sonra bekleyiş. */
const BUYUME_SN = 1.3, KUCULME_SN = 1.1, DEV_BEKLE_SN = 1.4;
/**
 * v4: dev ağaçta meyve ağacın ölçeğiyle büyüseydi elma 1.5 blok çapında olurdu (sepet 0.8). Taçtaki
 * ve düşen meyvenin DÜNYA ölçeği bununla sınırlı (elma çapı ~1 blok).
 */
const MEYVE_DUNYA_AZAMI = 4.2;
/** 💪 Dev ürün (parıltılı ekin) olgun bitkinin bu katı; boyunun bu kesri toprağa gömülü başlar. */
const DEV_URUN_OLCEK = 3.0, DEV_URUN_GOMU = 0.22;
/** Hasatta kamera: şeride bu kadar kayar (0..1), bu kat geri çekilir, hedefi şeridin bu kadar kuzeyinde (taç sığsın). */
const HASAT_KAM = 0.8, HASAT_UZAK = 0.5, HASAT_KAM_GERI = 2.4;
type KocaSlot = "yok" | "kirmizi" | "ham" | "altin" | "curuk";
/**
 * 🌳 HASATTA BÜYÜYEN AĞAÇ (kullanıcı, Kasım 2026: *"ağaçlar o kadar büyük gözükmesin, sadece
 * toplarken büyüsün; mini oyun bitince eski hâline dönsün"*). Taç bir GRUPTUR: normalde dünya
 * boyunda durur; hasatta dönme noktası `hN → hD` yükselir (gövde uzar) ve taç `sD` katına büyür.
 * Koca elma ağacı kalıcıdır (dünyada yalnız kütüğü var); bahçe ağacı hasat süresince geçici bir
 * kopyadır — sabit çizimi gizlenir, iş bitince silinir.
 */
interface DevAgac {
  anahtar: string; tur: MeyveSablonu;
  cx: number; cz: number;
  /** Gövde sütununun tabanı (dünya y); dönme noktası normalde y0 + hN, devde y0 + hD. */
  y0: number; hN: number; hD: number;
  /** Devde taç ölçeği. */
  sD: number;
  /** Tacın orta yüksekliği ve yarıçapı (yerel) — yaprak parçacıkları için. */
  tepe: number; tacR: number;
  grup: THREE.Group;
  yaprak?: THREE.Mesh; kendi: THREE.Object3D[];
  govde?: THREE.Mesh; cekirdek?: THREE.Mesh;
  golge?: THREE.Mesh; golgeR: [number, number];
  slotlar: THREE.Vector3[]; tip: KocaSlot[]; titre: number[];
  /** Taçtaki meyvenin YEREL ölçeği. */
  mo: number;
  kirmizi?: THREE.InstancedMesh; ham?: THREE.InstancedMesh; altin?: THREE.Mesh; curuk?: THREE.Mesh;
  /** Salınım: açı (x ekseni → güneye/kuzeye, z ekseni → doğuya/batıya) ve açısal hız. */
  ax: number; az: number; vax: number; vaz: number;
  /** Taçtan henüz kopmamış (sırası gelmemiş) düşen meyve sayısı. */
  dusuyor: number;
  /** Büyüme 0..1 → hedef; büyüme bitince bir kez sallanır (`salla` > 0). */
  b: number; hedef: 0 | 1; salla: number;
  /** Hasat sürüyor; meyveler bitince `bitis` sayar, sonra küçülür. */
  hasat: boolean; bitis: number;
  /** Altın (soru) elması dalda parlıyor. */
  parla: boolean;
  /** v3: süzülmenin başladığı dünya yüksekliği (tacın önünün altı) ve iniş şeridinin ortası (merkeze göre z). */
  suzY: number; seritZ: number;
  /** Kopan meyvenin süzülme noktasına inişi (sn) — taç ne kadar yüksekse o kadar uzun. */
  popSn: number;
  /** Taçtaki meyvelerin en son hangi ağaç ölçeğinde yazıldığı (`MEYVE_DUNYA_AZAMI`). */
  cizOlcek?: number;
  /** Bahçe kopyası: küçülünce silinir. */
  bahceI?: number;
}
/** Bahçe ağacının meyve yerleri (yerel, ağacın dibine göre): kutu tacın görünen yüzlerinde; muz altta sarkar. */
function bahceSlotlari(muz: boolean, govde: number, r: number, hgt: number): THREE.Vector3[] {
  const orta = govde - 0.1 + hgt / 2;
  return [0.5, 0.22, 0.78, 0.36, 0.64, 0.08, 0.92, 1.12, -0.12].map((f, i) => {
    const a = f * Math.PI, c = Math.cos(a), sn = Math.sin(a);
    if (muz) { const rr = r * (0.3 + 0.2 * (i % 3)); return new THREE.Vector3(c * rr, govde - 0.1 - 0.2, sn * rr); }
    const k = (r + 0.06) / Math.max(Math.abs(c), Math.abs(sn));
    return new THREE.Vector3(c * k, orta + (((i * 0.37) % 1) - 0.5) * (hgt - 0.35), sn * k);
  });
}
/** Soru tablalarının renkleri (her şık ayrı renk — çocuk "sarıya koştum" diyebilsin). */
const TABLA_RENK = [0xffd35c, 0x6fc3ff, 0xff9bc6, 0x8fe07a];
const kHash = (x: number, y: number, z: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

export class CiftlikSahne {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(CIFTLIK_KAMERA.FOV, 1, 0.1, 220);
  private atlas: Atlas;
  private atlasTex: THREE.CanvasTexture;
  private opakMat: THREE.MeshLambertMaterial;
  private kesikMat: THREE.MeshLambertMaterial;
  private suMat: THREE.MeshLambertMaterial;
  private suTex: THREE.CanvasTexture;
  private dinamikOpak?: THREE.Mesh;
  private dinamikKesik?: THREE.Mesh;
  private ortamIsik = new THREE.AmbientLight(0xffffff, 2);
  private gunesIsik = new THREE.DirectionalLight(0xffffff, 1.4);
  private yuzMat = new Map<string, THREE.MeshLambertMaterial>();
  private golgeMat: THREE.MeshBasicMaterial;
  private parcaciklar: THREE.InstancedMesh;
  private pListe: P[] = [];
  private _m = new THREE.Matrix4();
  private _q = new THREE.Quaternion();
  private _s = new THREE.Vector3();
  private _v = new THREE.Vector3();
  private yagmur: THREE.InstancedMesh;
  private yagmurPos: Float32Array;
  private hedefCizgi: THREE.LineSegments;
  private hedefUst: THREE.Mesh;
  /** 🎯 Hedef çerçevesinin düz ve kesik (iş yapılamıyor) çizgisi (tur 60). */
  private hedefDuz!: THREE.LineBasicMaterial;
  private hedefKesikMat!: THREE.LineDashedMaterial;
  private ok: THREE.Sprite;
  private okHedef: THREE.Vector3 | null = null;
  private yildizlar: THREE.Sprite[] = [];
  private yildizMat: THREE.SpriteMaterial;
  private kalpler: Array<{ s: THREE.Sprite; t: number }> = [];
  private balonlar = new Map<string, THREE.Sprite>();
  private balonMat: THREE.SpriteMaterial;
  /** 💗 "Sev beni" işaretleri (hayvan kimliği → kalp); o gün sevilince kaybolur. */
  private sevMat!: THREE.SpriteMaterial;
  private sevIsaretleri = new Map<number, THREE.Sprite>();
  private fenerler: THREE.Sprite[] = [];
  private pirilIsik: THREE.Sprite;
  private engel: DinamikEngel = { evler: new Set<PitirId>(), kopru: false };
  private perde: PerdeUniform = perdeUniformlari(ZEMIN_Y);
  private _perdeMerkez = new THREE.Vector3();
  /** Karakter görünürlüğü (perde + siluet). Geliştirmede önce/sonra kıyası için kapatılabilir. */
  private gorunurluk = true;
  private mevsim: Mevsim = 0;
  private statikMeshler: THREE.Mesh[] = [];
  private kar: THREE.InstancedMesh;
  private karPos: Float32Array;
  private fenerIsik: THREE.Sprite;
  private samandira: THREE.Sprite;
  private oltaCizgi: THREE.Line;
  private oltaHedef: THREE.Vector3 | null = null;
  private oltaIsirdi = false;
  /** Ata binmiş mi (bileşen yazar). */
  binis = false;
  atKar?: Karakter;
  private atX = AT_YERI.x;
  private atZ = AT_YERI.z;
  evcilG?: Gezgin & { tur: EvcilTuru };
  private zaman = 0;
  private gokRengi = new THREE.Color(0x9ad7ff);

  oyuncu: Karakter;
  oyuncuX = NOKTALAR.baslangic.x;
  oyuncuZ = NOKTALAR.baslangic.z;
  /** Bakış yönü (rad, +z = 0). */
  yon = 0;
  /** Anlık hız oranı 0..1 (animasyon). */
  private hizOran = 0;
  private eylemT = 0;
  private eylemAlet: keyof NonNullable<Karakter["aletler"]> | null = null;
  /** Mutlu zıplama (ezilme-uzama dışarıdan verilir). */
  oyuncuY = 0;
  oyuncuOlcek = { sx: 1, sy: 1 };

  private dukkanci: Karakter;
  /**
   * 🪚 Marangoz Usta İŞ BAŞINDA (`KISILER.k_marangoz`, köydeki komşuyla aynı kişi; kodda adı eski "ciftci"): bina yapımı ya da
   * çok büyük engel işi sürerken GÜNDÜZ çiftlikte işin başında çalışır; iş yokken ve gece çiftlikte YOK (köyde). Konuşulmaz:
   * işler köydeki atölyesinin penceresinden verilir (kullanıcı, 24 Kasım 2026).
   */
  private ciftci: Karakter;
  /** 🪚 Marangoz Usta şu an çiftlikte mi (her karede `marangozCiftlikteMi`): köyde yürümez, tezgâhta "çiftlikte" levhası durur. */
  marangozCiftlikte = false;
  /** Marangoz'un aletleri (sağ elde; `ciftciKare` birini gösterir): çekiç (boşken ve iskelede), balyoz (kaya), balta (gövde, kök). */
  private ciftciAlet: Partial<Record<"cekic" | DevEngelAlet, THREE.Object3D>> = {};
  /** Marangoz'un şu anki işinin aleti (oyun sesi seçer: çekiç "tak", balyoz "güm", balta "tok"); iş yoksa ya da gece null. */
  ciftciIsTuru: "cekic" | DevEngelAlet | null = null;
  /**
   * 🔨 Yapım sürerken Çiftçi'nin gündüz durduğu yer (`binaUstaYeri`; `binalarEsitle` kurar): yapımı süren ilk bina
   * (`BINA_SIRASI`), yoksa null. Gece (`hayvanIceride`) evinin doğusundaki yerine döner.
   */
  private ciftciIs: { x: number; z: number; bakX: number; bakZ: number; alet: "cekic" | DevEngelAlet } | null = null;
  /** 👷 İşi süren çok büyük engellerin üstündeki "🔨 N" (çalışılıyor) ya da "⏳" (sırada) işareti (kimlik → sprite). */
  private devIsaretleri = new Map<string, { sp: THREE.Sprite; imza: string }>();
  /** Marangoz'un şu anki yeri (çarpışma, ses uzaklığı); çiftlikte değilken haritanın çok dışında (`CIFTCI_YOK`). */
  ciftciX: number = CIFTCI_YOK;
  ciftciZ: number = CIFTCI_YOK;
  /** Çiftçi'nin iskeledeki çekiç vuruş sayacı (oyun yakınken "tak", arada testere sesini bununla çalar). */
  ciftciVurus = 0;
  private ciftciFaz = 0;
  /** 👷 Engel işinde birkaç vuruştan sonra kısa soluklanma (saniye): vuruşlar müzikteki ritim gibi okunmasın, işçi gibi okunsun. */
  private ciftciDinlen = 0;
  /** 🔨 Yapımı süren binaların üstündeki "🔨 N" işareti (tür → sprite; imza kalan gün). */
  private yapimIsaretleri = new Map<BinaTur, { sp: THREE.Sprite; imza: string }>();
  pitirler = new Map<PitirId, Gezgin>();
  hayvanlar = new Map<number, Gezgin & { tur: HayvanTuru }>();
  private kamHedef = new THREE.Vector3();
  /**
   * 🏗️ Binaların gezinme kareleri (`binaGezinmeKareleri`; `dinamikYenile` kurar). ⚠️ Liste — rastgele deneme DEĞİL:
   * 40 rastgele denemede 1360 kareden 30'unu bulamayan inek evin kapısında doğuyordu (ekran görüntüsü).
   * `imza`: binanın yeri; değişince (taşındı) hayvanları yeni alana ışınlanır.
   */
  private binaAlanlari = new Map<BinaTur, { imza: string; kareler: Array<[number, number]>; set: Set<number> }>();
  /** Kurulu binalar (son `dinamikYenile`). */
  private binalar: BinaKaydi[] = [];
  private kamIlk = true;
  /**
   * 📷 Madende kameranın Y ekseni çevresindeki dönüşü (radyan). Kullanıcı: *"üç boyutlu gerçek
   * dünyada bir nesne gibi düşün… sadece döndürmüş gibi düşün, 90 derece."* Dünya AYNI kalır; telefon
   * DİK tutulunca kamera 90° döner, böylece katın UZUN kenarı (18 hücre) ekranın uzun kenarına gelir.
   * Yatayda 0. Geçiş yumuşaktır (telefonu çevirince sahne döner, kesilmez). Kontroller kameraya göredir.
   */
  private kamYaw = 0;
  /** Oyunun girdi eşlemesi için: joystick/klavye yönü bu açıyla dünyaya çevrilir. */
  get kameraYaw() { return this.kamYaw; }
  // ---- 3B bitki ve ürünler (bkz. _ciftlikModel) ----
  private bitkiMat: THREE.MeshLambertMaterial;
  private urunMat: THREE.MeshPhongMaterial;
  private esyaMat: THREE.MeshPhongMaterial;
  private ruzgar: RuzgarUniform = { uRuzgar: { value: 0 } };
  private bitkiMesh?: THREE.Mesh;
  private urunMesh?: THREE.Mesh;
  private temasMesh?: THREE.Mesh;
  /** Hareketli 3B eşyalar (hayvanın hazır ürünü, şenlik avı): tür başına bir InstancedMesh. */
  private esyalar = new Map<string, THREE.InstancedMesh>();
  /** Hasatta büyüyen ağaçlar: "elma" (koca ağaç, kalıcı) ve "bahce:<i>" (hasat süresince). */
  private devAgaclar = new Map<string, DevAgac>();
  /** Hasat gösterisindeki bahçe ağaçları: sabit çizimde ÇİZİLMEZ (yerinde büyüyen kopyası var). */
  private gizliBahce = new Set<number>();
  /** Son `dinamikYenile` durumu — gösteri biterken sahne kendini tazeler. */
  private sonDurum?: CiftlikDurum;
  // ---- 🧃 Oyun hissi (juice) — `docs/ciftlik-juice-muzik.md` ----
  /**
   * Kamera sarsıntısı (travma²; dünya birimi). Kullanılan en büyük travma 0.55 → 0.18 blok
   * (~7 px): taş kırılınca/hazine çıkınca hissedilir, ekranı okunmaz yapmaz.
   */
  private sarsinti = createSarsinti(0.6);
  /** Hasat edilen ürünün 3B "pop"u (yerden fırlar, büyüyüp küçülür). */
  private poplar: Array<{ m: THREE.Mesh; t: number; x: number; z: number; aci: number }> = [];
  private popGeo = new Map<string, THREE.BufferGeometry>();
  /**
   * 💪 DEV ÜRÜN (parıltılı ekin): karede dev büyüyen, toprağa yarı gömülü ürün. `cek` her çekişte
   * 1'e zıplar ve söner (esneme), `oran` çekilen kısım (yükselir), `cikis` > 0 fırlıyor demek.
   */
  private devUrun: { m: THREE.Mesh; golge: THREE.Mesh; x: number; z: number; t: number; oran: number; gor: number; cek: number; cikis: number; h: number } | null = null;
  private devUrunGeo = new Map<string, THREE.BufferGeometry>();
  /** Sulanan karenin koyulaşması: kuru toprak rengi bir örtü 0.3 sn'de söner. */
  private sulamaIzleri: Array<{ m: THREE.Mesh; t: number }> = [];
  private sulamaGeo?: THREE.PlaneGeometry;
  /** Madende vurulan taşın çatlağı (kırılana dek büyür). */
  private catlak?: THREE.Group;
  private catlakMat?: THREE.MeshBasicMaterial;
  private sonAdim = 0;
  private elmaAltinMat?: THREE.MeshPhongMaterial;
  private elmaCurukMat?: THREE.MeshPhongMaterial;
  /** 🍎 Meyvelerin 3B malzemesi (ortam kısık + kenar ışığı — `meyveMalzemesi`). */
  private meyveMat?: THREE.MeshPhongMaterial;
  /** Yağmurun paylaşılan parçaları: iniş halkası, yaprak paraşütü, kuru dal, sinek. */
  private halkaGeo?: THREE.RingGeometry;
  private halkaMat?: { iyi: THREE.MeshBasicMaterial; kotu: THREE.MeshBasicMaterial; iyiSoluk: THREE.MeshBasicMaterial; kotuSoluk: THREE.MeshBasicMaterial };
  private parasutGeo?: THREE.BufferGeometry;
  private dalGeo?: THREE.BufferGeometry;
  private sinekGeo?: THREE.BoxGeometry;
  private sinekMat?: THREE.MeshBasicMaterial;
  /** 🧺 Başın üstündeki sepet (yakalama sürerken) ve yakalayınca zıplaması. */
  private sepetBas?: THREE.Group;
  private sepetGor = 0;
  private sepetPunch = 0;
  // ---- sabah gösterisi (CiftlikGame sürer) ----
  /** Gösteri bitene dek "henüz sulanmamış" çizilen kareler. */
  kuruGoster = new Set<string>();
  /** Pofu gelene dek ürünü hâlâ üstünde görünen hayvanlar. */
  hazirGoster = new Set<number>();
  /** Kamera odağı (null: oyuncu). */
  kamOdak: { x: number; z: number } | null = null;
  /** 💬 Ekranın altını örten konuşma bandının payı (0-1; oyun ölçer, bant yokken 0): odaya sabit kamera çocuğu bandın üstünde tutar (`bantliHedefZ`). */
  altPerde = 0;
  /**
   * 🦅 Bina yerleştirme kipinin KUŞBAKIŞI (`_ciftlikYerlesKipi.ts`; null: normal kamera). Oyun bu nesneyi doğrudan
   * değiştirir (kaydır, cimdik); kamera yumuşakça izler. Kapatılınca (null) yine yumuşakça çocuğa döner (`kusK`).
   */
  kusBakis: KusKamera | null = null;
  /** Kuşbakışına geçişin ne kadarı tamam (0 normal · 1 kuşbakışı) ve son kuşbakışı (dönüşte ondan çocuğa kayar). */
  private kusK = 0;
  private kusSon: KusKamera = { x: 0, z: 0, uzak: 30 };
  get kusGecisi() { return this.kusK; }
  /** 🦅 Kuşbakışını ANINDA bırakır (köyden açılan yerleştirme kipi kapanıp çocuk köye dönünce kamera çiftlikten kaymasın). */
  kusBakisBirak() { this.kusBakis = null; this.kusK = 0; this.kamIlk = true; }
  /** Kamera bir sonraki karede yumuşatmasız hedefine oturur (alan değişince: köyden çiftliğe geçen yerleştirme kipi). */
  kameraSicra() { this.kamIlk = true; }
  /**
   * 🙈 Çocuğun modeli gizli mi (köyden açılan yerleştirme kipi: kamera çiftliği gösterir, çocuk köyde kalır; çiftlikte
   * görünmesin). Her karede uygulanır; kapanınca bir kez görünür yapılır.
   */
  oyuncuGizli = false;
  // ---- evin içi (bkz. _ciftlikEv) ----
  /** Karakter evin içinde mi (oda dünyanın uzağında ayrı bir alan). */
  icerde = false;
  private disKonum = { x: 0, z: 0 };
  private evGrup?: THREE.Group;
  private evDekor: Record<string, boolean> = {};
  private evPencereMat = new THREE.MeshBasicMaterial({ color: 0x9ad7ff });
  private evBaliklar: Array<{ m: THREE.Mesh; faz: number; hiz: number; y: number }> = [];
  private evIcGok = new THREE.Color(0x3b2a20);
  // ---- Kristal Mağarası (bkz. _ciftlikMagara) ----
  /** Karakter mağaranın bir katında mı (kat dünyanın uzağında ayrı bir oda). */
  magarada = false;
  private magaraGrup?: THREE.Group;
  private magaraKatV: Kat | null = null;
  private magaraIsik?: THREE.PointLight;
  private magaraGok = new THREE.Color(0x0e1020);
  private magaraKalbi?: THREE.Mesh;
  private magaraRunler: THREE.Sprite[] = [];
  private magaraCizim: MagaraCizim | null = null;
  /** Katın yürünür alanının sınır kutusu (kat koordinatı): kamera kaya denizine kaymasın. */
  private magaraSinir = { x0: 0, x1: MAGARA.gen, z0: 0, z1: MAGARA.der };
  /** Parıltı Böceği sprite malzemesi (bir kez kurulur, bütün böceklerce paylaşılır). */
  private bocekMat?: THREE.SpriteMaterial;
  /** Parıltı Böcekleri: indis, sprite, konum, hedef. */
  magaraBocekler: Array<{ i: number; s: THREE.Sprite; x: number; z: number; hx: number; hz: number; t: number }> = [];
  // ---- Yayla yolu, kurt, kaçan tavuklar (bkz. _ciftlikCoban) ----
  yaylada = false;
  private yaylaGrup?: THREE.Group;
  private yaylaYolV: Yol | null = null;
  private yaylaKapi = false;
  yaylaKoyunlar: Array<{ id: number; huy: Huy; kar: Karakter; x: number; z: number; yon: number; durT: number; kacT: number; kacX: number; takildi: number; cicekte: boolean; izJ: number }> = [];
  private comar?: { kar: Karakter; x: number; z: number; yon: number; hedef: number };
  /** Çocuğun izi (koyunlar yolu bu izden yürür — köprüden, geçitten). */
  private iz: Array<{ x: number; z: number }> = [];
  /** `iz[0]`ın mutlak sırası (iz baştan kısaldıkça artar; koyunların `izJ`si buna göre). */
  private izBas = 0;
  /** Çocuğun çayırda geçirdiği süre (sn): sürü izde bu kadar öne akar (`koyunHedefi`). */
  private cayirT = 0;
  private kurt?: {
    kar: Karakter; x: number; z: number; yon: number;
    /** Devriye evresi (sn) — yer `kurtDevriyeYeri(faz)`. */
    faz: number;
    /** Gizli kalacağı süre; kovulup giden kurt o gece bir daha gelmez (yeni gecede sıfırlanır). */
    saklan: number;
    /** Kaçış koşusu (görünür) ve hedefi. */
    kacT: number; kacX: number; kacZ: number;
    oturur: boolean;
  };
  /** Son HUD tikinde kurt "ortada/oturuyor" muydu — gece başlayınca kurt sıfırlanır. */
  private kurtGecesi = false;
  private boz?: Gezgin;
  /** Kaçan tavuklar: kimlik → bulunduğu yer (gezinme merkezi). */
  private kacak = new Map<number, { x: number; z: number }>();
  // ---- Elma yağmuru + kargalar (bkz. _ciftlikBahce) ----
  private elmalar: Array<{
    m: THREE.Mesh; golge: THREE.Mesh; e: DusenElma; slot: number; olcek: number; ag: DevAgac;
    /** `suz` = v3 yağmuru (kop → ağacın önüne fırla → paraşütle SABİT hızda süzül); `dus` = balistik (kendi meyveleri, altın). */
    faz: "bekle" | "dus" | "suz" | "sek" | "yerde";
    /** Süzülme: koptuğundan beri geçen süre, başlangıç noktası, süzülmenin başladığı yükseklik. */
    u: number; sx: number; sy: number; sz: number; suzY: number;
    /** İniş halkası (iyi: altın, kötü: kırmızı) ve süs (yaprak paraşütü / sinekler). */
    halka?: THREE.Mesh; ek?: THREE.Object3D;
    /**
     * 🎯 Soru elması (altın ya da aday): `aday` oyunla el sıkışmanın adımı — `soruldu` (izin
     * bekleniyor) · `tut` (izin var, hava boşalsın) · `hazir` (yerler bekleniyor) · `basladi` · `iptal`.
     * `soru` başladıysa: tablalar, orta nokta, varış (sepet hizası) ve sonuç (undefined: bekliyor,
     * null: cevapsız). `sonuc` olayla oyuna gider.
     */
    aday: "yok" | "soruldu" | "tut" | "hazir" | "basladi" | "iptal";
    soru?: { yerler: Array<{ x: number; z: number }>; cx: number; cz: number; varis: boolean; sonuc?: boolean | null; hedef?: { x: number; z: number } };
    sonuc: boolean | null;
    x: number; y: number; z: number; vx: number; vy: number; vz: number;
    /** İniş noktası (gölge burada durur — çocuk oraya koşar). */
    lx: number; lz: number; y0: number;
    t: number; yerde: number; ezik: number; donX: number; donZ: number;
  }> = [];
  /** Meyve geometrileri (tür + ham) ve "nereye düşecek" gölgesi (bir kez kurulur). */
  private meyveGeoOnb = new Map<string, THREE.BufferGeometry>();
  private elmaGolgeGeo?: THREE.PlaneGeometry;
  /**
   * Hasat olayları (oyun her karede boşaltır; `meyve` = tür, `anahtar` = ağaç):
   * `hava` = HAVADA yakalandı (+2) · `yerden` = yerden toplandı ya da kendi uçtu (+1) ·
   * `oto` = sallamanın kendi meyvesi indi (zaten sepette — sepete UÇAR) · `yere` = yere değdi (ses) ·
   * `curuk` = çürük yakalandı · `dal` = kuru dal yakalandı (ikisi de kaçınılacak şey; hiçbir şey almaz) ·
   * `soruAday` = soru elmasının sırası geldi (oyun tempoya sorar: `soruElmasiTut` / `soruElmasiIptal`) ·
   * `soruHazir` = hava boşaldı, (x, z) iniş yerinin ortası (oyun tablaları kurar: `soruElmasiBaslat`) ·
   * `soruVaris` = soru elması sepet hizasında; `tabla` = çocuğun durduğu tabla (oyun cevabı yazar) ·
   * `altin` = soru elması indi/yakalandı (`dogru`: soru sonucu, null = cevapsız) ·
   * `bitti` = gösteri bitti, ağaç küçülüyor.
   */
  elmaOlaylari: Array<{
    tur: "hava" | "yerden" | "oto" | "yere" | "curuk" | "dal" | "soruAday" | "soruHazir" | "soruVaris" | "altin" | "bitti";
    meyve: MeyveSablonu; anahtar: string; x: number; z: number; dogru?: boolean | null;
    /** Altın elma mı (soru olaylarında ve `altin`da). */
    altin?: boolean;
    /** `soruVaris`: elma sepet hizasına vardığında çocuğun durduğu tabla (-1: hiçbiri). */
    tabla?: number;
  }> = [];
  // ---- Soru tablaları (altın elma) ----
  private tablalar: Array<{
    g: THREE.Group; disk: THREE.Mesh; halka: THREE.Mesh; kart: THREE.Sprite; direk: THREE.Mesh;
    /** 🪧 Harf levhasının tablaya göre yeri. */
    levha: { dx: number; dz: number };
    x: number; z: number; t: number; durum: "kapali" | "acik" | "dogru" | "yanlis" | "soluk";
  }> = [];
  private tablaGeo?: { disk: THREE.BufferGeometry; halka: THREE.BufferGeometry; direk: THREE.BufferGeometry };
  private tablaAcikT = 0;
  private kargaGrup = new Map<number, KargaCizim>();
  /** Konan kargalar (oyun bir kez "gak" der — çocuk kargaların geldiğini duysun). */
  private kargaKonan: Array<{ x: number; z: number }> = [];
  // ---- Şenlik oyunları (bkz. _ciftlikSenlik) ----
  /** Şenlik gecesi havai fişek. */
  private fisekT = 0;
  private kardanToplar: THREE.Mesh[] = [];
  private kardanSus?: THREE.Group;
  labirentte = false;
  private labirentGrup?: THREE.Group;
  // ---- Fısıltı Ormanı (Paket H) ----
  ormanda = false;
  /** 🏘️ Dağ Köyü'nde mi; `koyGeri`: madene köyden girildi (çıkınca köye dönülür). */
  koyde = false;
  koyGeri = false;
  /** Köye güneydeki YOLDAN mı girildi (çıkınca yolun başına dönülür; değilse dağdaki geçide). */
  koyYoldan = false;
  private koyGrup: THREE.Group | null = null;
  private ormanGrup?: THREE.Group;
  private ormanV: Orman | null = null;
  private ormanDerin = false;
  private ormanHayvanlar: Array<{
    id: OrmanHayvanId; kar: Karakter; x: number; z: number; yon: number;
    durum: "bekle" | "bak" | "gorundu" | "kac"; t: number; sx: number; sz: number; hx: number; hz: number; kacis: number;
  }> = [];
  private baykusKar?: Karakter;
  private ormanOlay: Array<{ tur: "gor" | "kac"; id: OrmanHayvanId; x: number; z: number }> = [];
  // ---- Gölge Mağarası + Ateşböceği Korusu (Paket I) ----
  golgede = false;
  korude = false;
  /** Oyun her karede yazar: soru/pencere açıkken gölgecikler durur (adaletsiz olmasın). */
  golgeDur = false;
  /** Vurulduktan sonraki dokunulmazlık (karakter yanıp söner). */
  korumaT = 0;
  private golgeGrup?: THREE.Group;
  private golgeKatV: GolgeKat | null = null;
  private golgeAyar: ZindanAyari | null = null;
  private golgeMerdiven = false;
  private golgecikler: Array<{ g: Golgecik; grup: THREE.Group; mat: THREE.MeshLambertMaterial; gozMat: THREE.MeshBasicMaterial; halka: THREE.Mesh; isik: THREE.Sprite; uc: number; govde: THREE.Object3D[]; guvercin: THREE.Group; kanatlar: THREE.Group[] }> = [];
  private golgeOlay: Array<{ tur: "vur"; x: number; z: number }> = [];
  private fenerKoni?: THREE.Mesh;
  private fenerKoniT = 0;
  private parlakMat?: THREE.SpriteMaterial;
  private koruGrup?: THREE.Group;
  private koruV: Koru | null = null;
  private koruBocekler: Array<{ i: number; s: THREE.Sprite; c: THREE.Mesh }> = [];
  private bahceFenerGrup?: THREE.Group;
  // ---- Taş Bahçesi (Paket L) ----
  bulmacada = false;
  private bulmacaGrup?: THREE.Group;
  /** 🌸 Boş çiçek tablalarının ışıkları (üstüne taş gelince söner; `bulmacaKare`). */
  private bulmacaTablaIsik: Array<{ x: number; z: number; s: THREE.Sprite }> = [];
  private bulmacaOdaV: Oda | null = null;
  private bulmacaKapi = false;
  private bulmacaTas: Array<{ x: number; z: number; m: THREE.Mesh; ax: number; az: number; t: number }> = [];
  private bulmacaItT = 0;
  private bulmacaItYon = "";
  // ---- Takvim olayları (Paket M + N) ----
  private tuccarGrup?: THREE.Group;
  private tuccarKar?: Karakter;
  private sapkalar = new Map<PitirId, THREE.Object3D>();
  private denizanaGrup?: THREE.Group;
  private denizanalari: Array<{ o: THREE.Object3D; x: number; z: number; faz: number }> = [];
  // ---- Mercan Koyu (Paket K) ----
  mercanda = false;
  /** 🏛️ Koleksiyon salonunda mı. */
  muzede = false;
  private muzeGrup?: THREE.Group;
  private mercanGrup?: THREE.Group;
  private mercanCanli: Array<{ id: ResifCanli; c: { x: number; z: number; r: number; faz: number }; m: THREE.Group }> = [];
  private mercanSuru: Array<{ m: THREE.Mesh; yer: number; faz: number }> = [];
  private kabarcikT = 0;
  private suAltiGok = new THREE.Color(0x1d6aa0);
  // ---- Etkinlik günü (Paket J) ----
  private etkinlikGrup?: THREE.Group;
  private etkinlikNesne: Array<{ i: number; o: THREE.Object3D; y: number }> = [];
  private ucurtmalar: Array<{ o: THREE.Object3D; faz: number; x: number; z: number }> = [];
  private yengecler: Array<{ o: THREE.Object3D; x: number; z: number; faz: number }> = [];
  private kayanYildizT = 0;
  private etkinlikTur: EtkinlikId | null = null;
  private labirentV: Labirent | null = null;
  private labirentAcik = new Set<number>();
  /** Görünen yarış hızı (kaşıkta yumurta sallantısı için). */
  get yuruyusHizi() { return this.hizOran; }
  /** Atılan havai fişek sayısı (oyun her yenisinde "pat" sesi çalar). */
  fisekSay = 0;
  // ---- şenlik ----
  private senlik = false;
  private avYerleri: Array<{ x: number; z: number }> = [];
  private avBulunan = new Set<number>();
  // Günün keşifleri: yer + model, bulunanlar, ✖ hazine.
  private kesifler: Array<{ x: number; z: number; sablon: DigerSablon }> = [];
  private kesifBulunan = new Set<number>();
  private hazine: { x: number; z: number } | null = null;
  /** Keşiflerin üstünde ara ara parıltı (çocuk uzaktan fark etsin). */
  private kesifPirilti = 0;
  private avMevsim: Mevsim = 0;
  private konfetiT = 0;

  constructor(canvas: HTMLCanvasElement, private harita: Harita, antialias: boolean) {
    // ⚠️ stencil ŞART: karakter siluetinin kendi üstüne çizilmemesi şablonla sağlanır.
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias, powerPreference: "high-performance", stencil: true });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.atlas = atlasKur();
    this.atlasTex = pikselDoku(this.atlas.canvas);
    this.opakMat = new THREE.MeshLambertMaterial({ map: this.atlasTex, vertexColors: true });
    this.kesikMat = new THREE.MeshLambertMaterial({ map: this.atlasTex, vertexColors: true, alphaTest: 0.5 });
    // Karakter arkada kalınca önündeki ağaç/çatı/duvar delinir (bkz. _ciftlikGorunurluk).
    perdeTak(this.opakMat, this.perde);
    perdeTak(this.kesikMat, this.perde);
    this.suTex = pikselDoku(suDokusu());
    this.suTex.wrapS = this.suTex.wrapT = THREE.RepeatWrapping;
    this.suMat = new THREE.MeshLambertMaterial({ map: this.suTex, transparent: true, opacity: 0.8, depthWrite: false });

    this.scene.add(this.ortamIsik, this.gunesIsik, this.gunesIsik.target);
    this.scene.fog = new THREE.Fog(0x9ad7ff, 30, 70);
    this.scene.background = this.gokRengi;

    this.statikKur(0);
    this.okyanusKur();

    const golgeTex = new THREE.CanvasTexture(golgeDokusu());
    // 🌑 Temas gölgesi derinlikte bir tık öne çekilir ve yer yüzlerinin üstünde durur (`TEMAS_GOLGE_Y`): titremesin.
    this.golgeMat = temasGolgeMalzemesi(new THREE.MeshBasicMaterial({ map: golgeTex, transparent: true, depthWrite: false })) as THREE.MeshBasicMaterial;

    this.oyuncu = this.karakterOlustur("oyuncu");
    siluetEkle(this.oyuncu.govde);
    this.dukkanci = this.karakterOlustur("dukkanci");
    this.dukkanci.grup.position.set(NOKTALAR.dukkanci.x, ZEMIN_Y, NOKTALAR.dukkanci.z);
    this.ciftci = this.kisiOlustur("k_marangoz");
    this.ciftci.grup.position.set(CIFTCI_YOK, ZEMIN_Y, CIFTCI_YOK);
    this.ciftci.grup.visible = false;
    // 🪚 Marangoz'un aletleri: elindeki çekiç (`kisiOlustur`daki "cekic"), kaya için uzun saplı BALYOZ, ağaç ve kök için
    // BALTA (aynı elde; biri görünür).
    if (this.ciftci.kolSag) {
      const kol = this.ciftci.kolSag, AH = renkMat("#8a5a2c"), DM = renkMat("#b8c0c8");
      const cekic = kol.children[kol.children.length - 1];
      if (cekic) this.ciftciAlet.cekic = cekic;
      const balyoz = pivot(0, -0.42, 0.06, kutu(0.06, 0.06, 0.7, AH, 0, 0, 0.3), kutu(0.2, 0.3, 0.2, renkMat("#4f5860"), 0, 0, 0.68));   // baş vuruş yönünde (y) uzun
      const balta = pivot(0, -0.42, 0.06, kutu(0.05, 0.05, 0.62, AH, 0, 0, 0.27), kutu(0.05, 0.26, 0.22, DM, 0, -0.07, 0.54));
      for (const a of [balyoz, balta]) { a.visible = false; kol.add(a); }
      this.ciftciAlet.balyoz = balyoz; this.ciftciAlet.balta = balta;
    }

    // Bitki (mat yaprak) + ürün (parlak meyve) — ikisi de perde + rüzgâr taşır.
    this.bitkiMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.urunMat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 55, specular: 0x4a4a4a });
    this.esyaMat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x555555 });
    bitkiMalzemesiKur(this.bitkiMat, this.perde, this.ruzgar);
    bitkiMalzemesiKur(this.urunMat, this.perde, this.ruzgar);
    this.kocaMeyveKur();

    // Parçacıklar
    this.parcaciklar = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), P_AZAMI);
    this.parcaciklar.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.parcaciklar.frustumCulled = false;
    for (let i = 0; i < P_AZAMI; i++) {
      this.parcaciklar.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
      this.parcaciklar.setColorAt(i, new THREE.Color(1, 1, 1));
    }
    this.scene.add(this.parcaciklar);

    // Yağmur
    const YN = 260;
    this.yagmur = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.55, 0.035), new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.6 }), YN);
    this.yagmur.frustumCulled = false;
    this.yagmur.visible = false;
    this.yagmurPos = new Float32Array(YN * 3);
    for (let i = 0; i < YN; i++) {
      this.yagmurPos[i * 3] = (Math.random() - 0.5) * 30;
      this.yagmurPos[i * 3 + 1] = Math.random() * 14;
      this.yagmurPos[i * 3 + 2] = (Math.random() - 0.5) * 26;
    }
    this.scene.add(this.yagmur);

    // Hedef kare çerçevesi (Minecraft'ın seçim kutusu)
    this.hedefDuz = new THREE.LineBasicMaterial({ color: 0x1b1b1b, transparent: true, opacity: 0.8 });
    this.hedefKesikMat = new THREE.LineDashedMaterial({ color: 0xf2f2f2, transparent: true, opacity: 0.55, dashSize: 0.12, gapSize: 0.1 });
    this.hedefCizgi = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 1.02, 1.02)),
      this.hedefDuz,
    );
    this.hedefCizgi.computeLineDistances();
    this.hedefUst = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false }));
    this.hedefUst.rotation.x = -Math.PI / 2;
    this.hedefCizgi.visible = this.hedefUst.visible = false;
    this.scene.add(this.hedefCizgi, this.hedefUst);

    // Sprite'lar
    const spr = (c: HTMLCanvasElement, katki = false) => new THREE.SpriteMaterial({
      map: pikselDoku(c), transparent: true, depthWrite: false,
      blending: katki ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.ok = new THREE.Sprite(spr(okDokusu()));
    this.ok.scale.set(0.95, 0.95, 1);
    this.ok.visible = false;
    this.scene.add(this.ok);
    this.yildizMat = spr(yildizDokusu(), true);
    this.balonMat = spr(balonDokusu());
    const kalpMat = spr(kalpDokusu());
    this.sevMat = kalpMat.clone();
    for (let i = 0; i < 10; i++) {
      const s = new THREE.Sprite(kalpMat.clone());
      s.visible = false; s.scale.set(0.45, 0.45, 1);
      this.scene.add(s);
      this.kalpler.push({ s, t: 0 });
    }
    const isikTex = new THREE.CanvasTexture(isikDokusu());
    isikTex.colorSpace = THREE.SRGBColorSpace;
    const isikMat = new THREE.SpriteMaterial({ map: isikTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    for (const [x, y, z, s] of [[8.5, 4.2, 12.3, 2.6], [29.5, 4.7, 11.5, 3.2], [13.5, 4.0, 12.7, 1.8], [11.6, 3.8, 19.5, 2.2]]) {
      const f = new THREE.Sprite(isikMat.clone());
      f.position.set(x, y, z); f.scale.set(s, s, 1);
      this.scene.add(f); this.fenerler.push(f);
    }
    this.pirilIsik = new THREE.Sprite(isikMat.clone());
    this.pirilIsik.scale.set(2.6, 2.6, 1);
    this.pirilIsik.visible = false;
    this.scene.add(this.pirilIsik);
    // Deniz feneri ışığı (gece).
    this.fenerIsik = new THREE.Sprite(isikMat.clone());
    this.fenerIsik.scale.set(5, 5, 1);
    this.fenerIsik.position.set(NOKTALAR.fener.x + 1, ZEMIN_Y + 6.5, NOKTALAR.fener.z + 1);
    this.scene.add(this.fenerIsik);
    // Kar taneleri (kış): yağmurdan yavaş, küçük beyaz küpler.
    const KN = 220;
    this.kar = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0xffffff }), KN);
    this.kar.frustumCulled = false;
    this.kar.visible = false;
    this.karPos = new Float32Array(KN * 3);
    for (let i = 0; i < KN; i++) {
      this.karPos[i * 3] = (Math.random() - 0.5) * 30;
      this.karPos[i * 3 + 1] = Math.random() * 14;
      this.karPos[i * 3 + 2] = (Math.random() - 0.5) * 26;
    }
    this.scene.add(this.kar);
    // Olta: şamandıra + ip.
    this.samandira = new THREE.Sprite(spr(samandiraDokusu()));
    this.samandira.scale.set(0.42, 0.42, 1);
    this.samandira.visible = false;
    this.scene.add(this.samandira);
    this.oltaCizgi = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xffffff }));
    this.oltaCizgi.visible = false;
    this.oltaCizgi.frustumCulled = false;
    this.scene.add(this.oltaCizgi);
  }

  private yuz(tur: YuzTuru, ortu?: string): THREE.MeshLambertMaterial {
    const ad = ortu ? `${tur}|${ortu}` : tur;
    let m = this.yuzMat.get(ad);
    if (!m) { m = new THREE.MeshLambertMaterial({ map: pikselDoku(yuzDokusu(tur, ortu)) }); this.yuzMat.set(ad, m); }
    return m;
  }
  private inekMat?: THREE.MeshLambertMaterial;

  /** 🧑 Köy insanı (`_ciftlikKisi.ts` → `KISILER`): kendi yüzü, saçı, giysisi, boyu ve aletiyle. */
  private kisiYuzMat = new Map<KisiId, THREE.MeshLambertMaterial>();
  kisiOlustur(id: KisiId): Karakter {
    const k = KISILER[id];
    let yuz = this.kisiYuzMat.get(id);
    if (!yuz) { yuz = new THREE.MeshLambertMaterial({ map: pikselDoku(kisiYuzDokusu(k)) }); this.kisiYuzMat.set(id, yuz); }
    const p = kisiKur(k, yuz);
    dokula(p.govde);
    p.tepe = modelTepesi(p.govde, p.boy);
    p.bacakBoy = Math.max(0.1, p.bacaklar[0]?.position.y ?? 0.3);
    p.dortAyak = false;
    const grup = new THREE.Group();
    grup.add(p.govde);
    grup.scale.set(k.boy * k.en, k.boy, k.boy * k.en);
    const golge = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.golgeMat);
    golge.rotation.x = -Math.PI / 2;
    golge.scale.set(0.8, 0.8, 1);
    golge.position.y = temasGolgeY(0, grup.scale.y);
    grup.add(golge);
    this.scene.add(grup);
    return { ...p, tur: "dukkanci", grup, golge, evre: Math.random() * 10 };
  }

  /**
   * 🧒 Oyuncunun görünümü değişince (Mim ↔ başörtülü kız) karakter YERİNDE yeniden kurulur: konum, yön ve
   * görünürlük taşınır, siluet yeniden eklenir; çarpma parlamasının malzeme kopyaları eski modele aitti, atılır.
   */
  oyuncuGorunumYenile() {
    const eski = this.oyuncu;
    const yeni = this.karakterOlustur("oyuncu");
    siluetEkle(yeni.govde);
    yeni.grup.position.copy(eski.grup.position);
    yeni.grup.rotation.copy(eski.grup.rotation);
    yeni.grup.visible = eski.grup.visible;
    yeni.evre = eski.evre;
    this.scene.remove(eski.grup);
    this.oyuncu = yeni;
    this.oyuncuIsik = null;
  }

  private karakterOlustur(tur: KarakterTuru): Karakter {
    let p: Omit<Karakter, "grup" | "golge" | "tur" | "evre">;
    if (tur === "oyuncu") {
      if (oyuncuGorunumu() === "kiz") {
        const giysi = oyuncuGorunusu("kiz");
        p = ciftlikElifi(giysi, this.yuz("oyuncuKiz", `#${giysi.basortu!.toString(16).padStart(6, "0")}`));
      } else p = insanKur(tur, this.yuz("oyuncu"), "mim");
    }
    else if (tur === "dukkanci") p = insanKur(tur, this.yuz(tur));
    else if (tur === "tavuk" || tur === "inek") {
      this.inekMat ??= new THREE.MeshLambertMaterial({ map: pikselDoku(inekDokusu()) });
      p = hayvanKur(tur, this.yuz(tur), this.inekMat);
    } else if (tur === "koyun") p = hayvanKur(tur, this.yuz("koyun"), renkMat("#f5f2ea"));
    else if (tur === "at" || tur === "kedi" || tur === "kopek") p = dostKur(tur, this.yuz(tur));
    else if (tur === "tilki" || tur === "tavsan" || tur === "ayi" || tur === "kus" || tur === "baykus") p = ormanHayvanKur(tur, this.yuz(tur));
    else p = pitirKur(tur, this.yuz(tur));
    dokula(p.govde);
    p.tepe = modelTepesi(p.govde, p.boy);
    p.bacakBoy = Math.max(0.1, p.bacaklar[0]?.position.y ?? 0.3);
    p.dortAyak = p.bacaklar.length === 4 && tur !== "piril";
    const grup = new THREE.Group();
    grup.add(p.govde);
    // Pıtırcıklar uzaktan "mavi küp" gibi küçük kalıyordu — biraz iri (yüzü okunsun).
    if (PITIR_IDLERI.includes(tur as PitirId)) grup.scale.setScalar(1.35);
    const golge = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.golgeMat);
    golge.rotation.x = -Math.PI / 2;
    const gs = tur === "inek" || tur === "at" || tur === "koyun" ? 1.3 : tur === "oyuncu" || tur === "dukkanci" ? 0.8 : 0.75;
    golge.scale.set(gs, gs, 1);
    golge.position.y = temasGolgeY(0, grup.scale.y);
    grup.add(golge);
    this.scene.add(grup);
    return { ...p, tur, grup, golge, evre: Math.random() * 10 };
  }

  // ---- örgüler ------------------------------------------------------------
  /** Mevsim değişince statik örgü (çimen, yaprak) yeni dokularla yeniden kurulur. */
  mevsimAyarla(m: Mevsim) {
    if (m === this.mevsim) return;
    this.statikKur(m);
  }

  /** 🌳 Kesilen çiftlik ağaçları değişince dünya blokları ve statik örgü yeniden kurulur. */
  private kesikAgacImza = "";
  ciftlikAgacAyarla(kesik: readonly number[]) {
    const imza = kesik.join(",");
    if (imza === this.kesikAgacImza) return;
    this.kesikAgacImza = imza;
    ciftlikAgacUygula(this.harita, new Set(kesik));
    this.statikKur(this.mevsim);
  }
  private statikKur(mevsim: Mevsim) {
    this.mevsim = mevsim;
    for (const m of this.statikMeshler) { this.scene.remove(m); m.geometry.dispose(); }
    this.statikMeshler = [];
    const h = this.harita;
    const al: Getir = (x, y, z) => blokAl(h, x, y, z);
    const opak = new Tampon(), kesik = new Tampon(), su = new Tampon();
    for (let y = 0; y < H; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const b = al(x, y, z);
      if (b === BL.HAVA) continue;
      if (b === BL.SU) {
        if (al(x, y + 1, z) === BL.HAVA) {
          su.yuz([[x, y + 0.85, z + 1], [x + 1, y + 0.85, z + 1], [x + 1, y + 0.85, z], [x, y + 0.85, z]], [0, 1, 0], [x, -(z + 1), x + 1, -z], [1, 1, 1, 1]);
        }
        continue;
      }
      // 🌾 Serbest tarla bölgesindeki süs bitkisi çizilmez (o kare sürülünce topraktan çiçek çıkmasın; yalnız birkaç kare).
      if (caprazMi(b)) { if (!(y === ZEMIN_Y && serbestBolgedeMi(x, z))) caprazEkle(kesik, this.atlas, caprazDoku(b), x, y, z); continue; }
      if (citMi(b)) { citEkle(opak, this.atlas, al, x, y, z, b); continue; }
      kupEkle(delikliMi(b) ? kesik : opak, this.atlas, al, x, y, z, b, undefined, mevsim);
    }
    const suMesh = new THREE.Mesh(su.geometri(), this.suMat);
    suMesh.renderOrder = 2;
    this.statikMeshler = [new THREE.Mesh(opak.geometri(), this.opakMat), new THREE.Mesh(kesik.geometri(), this.kesikMat), suMesh];
    this.scene.add(...this.statikMeshler);
    this.kocaYaprakKur(mevsim);
  }

  // ---- 🌳 Hasatta büyüyen ağaçlar ---------------------------------------------------
  /**
   * Koca elma ağacının NORMAL boy tacı: dönen bir grup (yapraklar blok — dünyanın diliyle aynı doku
   * ve köşe gölgesi, elipsoidin içinde, kenarı tırtıklı), dünyadaki 2 blokluk kütüğün üstünde.
   * Hasatta grup yükselir ve büyür (`devAgacKare`). Mevsim değişince yalnız yaprak örgüsü yeniden
   * kurulur; elma yerleri bir kez bulunur.
   * ⚠️ Yaprak `kesikMat` kullanır: perde (karakter tacın altına girince delik) kendiliğinden çalışır.
   */
  private kocaYaprakKur(mevsim: Mevsim) {
    const a = NOKTALAR.elmaAgaclari[0];
    if (!a) return;
    const c = elmaMerkez(a), T = ELMA_TACI_NORMAL;
    const py = ZEMIN_Y + ELMA_KUTUK, cy = py + T.ustY;
    const h = this.harita;
    const k3 = (x: number, y: number, z: number) => `${x},${y},${z}`;
    const set = new Set<string>();
    for (let y = py; y <= Math.ceil(cy + T.ry); y++)
      for (let z = Math.floor(c.z - T.rz - 1); z <= Math.ceil(c.z + T.rz); z++)
        for (let x = Math.floor(c.x - T.rx - 1); x <= Math.ceil(c.x + T.rx); x++) {
          const dx = (x + 0.5 - c.x) / T.rx, dy = (y + 0.5 - cy) / T.ry, dz = (z + 0.5 - c.z) / T.rz;
          // Kenar tırtıklı (kusursuz elipsoit top gibi duruyordu): blok başına küçük pay.
          const pay = (kHash(x, y, z) - 0.5) * 0.32;
          if (dx * dx + dy * dy + dz * dz <= 1 + pay && blokAl(h, x, y, z) === BL.HAVA) set.add(k3(x, y, z));
        }
    const al: Getir = (x, y, z) => (set.has(k3(x, y, z)) ? BL.ELMA_YAPRAK : blokAl(h, x, y, z));
    const t = new Tampon();
    for (const k of set) {
      const [x, y, z] = k.split(",").map(Number);
      kupEkle(t, this.atlas, al, x, y, z, BL.ELMA_YAPRAK, undefined, mevsim);
    }
    const geo = t.geometri();
    geo.translate(-c.x, -py, -c.z);
    geo.computeBoundingSphere();
    let ag = this.devAgaclar.get("elma");
    if (!ag) {
      const grup = new THREE.Group();
      grup.position.set(c.x, py, c.z);
      this.scene.add(grup);
      // Elma yerleri: o yükseklikte merkezden dışarı ışın — son yaprağın hemen önü.
      const dolu = (x: number, y: number, z: number) => set.has(k3(Math.floor(x), Math.floor(y), Math.floor(z)));
      const R = 0.12 * KOCA_ELMA_OLCEK;
      const slotlar = KOCA_SLOTLAR.map(([aci, hy]) => {
        const y = cy + hy / ELMA_DEV_OLCEK, ux = Math.cos(aci), uz = Math.sin(aci);
        let son = 0;
        for (let r = 0; r < 4; r += 0.05) if (dolu(c.x + ux * r, y, c.z + uz * r)) son = r;
        const rr = son + 0.05 + R * 0.7;
        return new THREE.Vector3(ux * rr, y - R * 0.5 - py, uz * rr);
      });
      // Hasatta uzayan gövde: 2×2 kütük sütunu (yerel 0..3), yüksekliği ölçekle uzar. Normalde gizli.
      const H = ELMA_GOVDE - ELMA_KUTUK;
      const sut = (x: number, y: number, z: number) => x >= a.x && x <= a.x + 1 && z >= a.z && z <= a.z + 1 && y >= py && y < py + H;
      const tg = new Tampon();
      for (let y = py; y < py + H; y++) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        kupEkle(tg, this.atlas, (x, yy, z) => (sut(x, yy, z) ? BL.KUTUK : BL.HAVA), a.x + dx, y, a.z + dz, BL.KUTUK, undefined, mevsim);
      }
      const gg = tg.geometri();
      gg.translate(-c.x, -py, -c.z);
      const govde = new THREE.Mesh(gg, this.opakMat);
      govde.position.set(c.x, py, c.z);
      govde.visible = false;
      this.scene.add(govde);
      ag = {
        anahtar: "elma", tur: "elma", cx: c.x, cz: c.z, y0: py, hN: 0, hD: H, sD: ELMA_DEV_OLCEK,
        tepe: T.ustY, tacR: T.rx, grup, kendi: [], govde, golgeR: [T.rx * 2.3, T.rz * 2.1],
        slotlar, tip: slotlar.map(() => "yok"), titre: slotlar.map(() => 0), mo: KOCA_ELMA_OLCEK,
        ax: 0, az: 0, vax: 0, vaz: 0, dusuyor: 0, b: 0, hedef: 0, salla: 0, hasat: false, bitis: 0, parla: false,
        suzY: ZEMIN_Y + ELMA_SUZ_Y, seritZ: (SERIT.elma.z0 + SERIT.elma.z1) / 2, popSn: ELMA_POP_SN,
      };
      this.devAgaclar.set("elma", ag);
    }
    if (ag.yaprak) { ag.grup.remove(ag.yaprak); ag.yaprak.geometry.dispose(); }
    ag.yaprak = new THREE.Mesh(geo, this.kesikMat);
    ag.grup.add(ag.yaprak);
  }
  private meyveGeo(tur: MeyveSablonu, ham: boolean): THREE.BufferGeometry {
    const k = `${tur}:${ham ? 1 : 0}`;
    let g = this.meyveGeoOnb.get(k);
    // ⚠️ Önbellekten: `sablonGeo` her çağrıda YENİ geometri kurar, her hasatta biri sızıyordu.
    if (!g) { g = sablonGeo(meyveSablonu(tur, ham)); this.meyveGeoOnb.set(k, g); }
    return g;
  }
  /** Taçtaki meyvelerin örgüleri (kırmızı/ham örnekli, altın ve çürük ayrı) — malzemeler hazır olunca. */
  private devMeyveKur(ag: DevAgac) {
    const n = ag.slotlar.length;
    ag.kirmizi = new THREE.InstancedMesh(this.meyveGeo(ag.tur, false), this.meyveMatAl(), n);
    ag.ham = new THREE.InstancedMesh(this.meyveGeo(ag.tur, true), this.meyveMatAl(), n);
    for (const m of [ag.kirmizi, ag.ham]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ag.grup.add(m); }
    ag.altin = new THREE.Mesh(this.meyveGeo(ag.tur, false), this.elmaMat("altin"));
    ag.curuk = new THREE.Mesh(this.meyveGeo(ag.tur, false), this.elmaMat("curuk"));
    ag.grup.add(ag.altin, ag.curuk);
  }
  /** Koca ağacın meyveleri + gövdenin iç çekirdeği + tacın yere düşen gölgesi (bir kez). */
  private kocaMeyveKur() {
    const ag = this.devAgaclar.get("elma");
    if (!ag) return;
    this.devMeyveKur(ag);
    // ⚠️ GÖVDENİN İÇ ÇEKİRDEĞİ: karakter gövdenin dibinde durunca perde (BG3 küresi) gövdenin
    // üstünü deliyor ve delikten gövdenin İÇİ — yani altındaki boşluk, koyu mavi gökyüzü —
    // görünüyordu. İçeride perdesiz koyu tahta bir çekirdek: delikten tahta görünür. Boyu taçla uzar.
    const cg = new THREE.BoxGeometry(1.94, 1, 1.94);
    cg.translate(0, 0.5, 0);
    ag.cekirdek = new THREE.Mesh(cg, new THREE.MeshLambertMaterial({ color: 0x5a3d26 }));
    ag.cekirdek.position.set(ag.cx, ZEMIN_Y + 0.02, ag.cz);
    this.scene.add(ag.cekirdek);
    ag.golge = this.tacGolgesi(ag);
    this.devCiz(ag);
  }
  /** Tacın yumuşak gölgesi: ağacı zemine oturtur (gölge haritası yok). */
  private tacGolgesi(ag: DevAgac): THREE.Mesh {
    const gm = this.golgeMat.clone();
    gm.opacity = 0.42;
    const g = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), gm);
    g.position.set(ag.cx, ZEMIN_Y + TEMAS_GOLGE_Y - 0.005, ag.cz + 0.3);
    g.renderOrder = 1;
    this.scene.add(g);
    return g;
  }
  /**
   * Bahçe ağacının HASAT KOPYASI: sabit çizimdeki ağacın aynısı (kütük + kutu taç + meyveler),
   * dibinden dönen bir grup; hasatta `BAHCE_DEV_OLCEK` katına büyür. Sabit çizim gizlenir.
   */
  private bahceDevKur(i: number, d: CiftlikDurum, liste: DusenElma[]): DevAgac | undefined {
    const a = d.bahce[String(i)], sl = MEYVE_SLOTLARI[i];
    if (!a || !sl) return undefined;
    const muz = a.tur === "muz";
    const govde = muz ? 2.0 : 1.4, r = muz ? 0.9 : 0.75, hgt = muz ? 0.7 : 1.2;
    const opak = new Tampon(), kesik = new Tampon();
    kutuEkle(opak, this.atlas, "kutuk_yan", -0.1, 0, -0.1, 0.1, govde, 0.1);
    kutuEkle(kesik, this.atlas, `yaprak${this.mevsim}`, -r, govde - 0.1, -r, r, govde - 0.1 + hgt, r);
    const grup = new THREE.Group();
    const cx = sl.x + 0.5, cz = sl.z + 0.5;
    grup.position.set(cx, ZEMIN_Y, cz);
    const govdeM = new THREE.Mesh(opak.geometri(), this.opakMat), tac = new THREE.Mesh(kesik.geometri(), this.kesikMat);
    grup.add(govdeM, tac);
    this.scene.add(grup);
    const slotlar = bahceSlotlari(muz, govde, r, hgt);
    const ag: DevAgac = {
      anahtar: `bahce:${i}`, tur: a.tur, cx, cz, y0: ZEMIN_Y, hN: 0, hD: 0, sD: BAHCE_DEV_OLCEK,
      tepe: govde + hgt / 2, tacR: r, grup, kendi: [govdeM, tac], golgeR: [r * 2.6, r * 2.4],
      slotlar, tip: slotlar.map(() => "yok"), titre: slotlar.map(() => 0), mo: BAHCE_MEYVE_OLCEK,
      ax: 0, az: 0, vax: 0, vaz: 0, dusuyor: 0, b: 0, hedef: 0, salla: 0, hasat: false, bitis: 0, parla: false, bahceI: i,
      // Bahçe ağacının devi: tacın altı (gövde boyu × büyüme), şerit dar.
      suzY: ZEMIN_Y + bahceSuzY(govde), seritZ: (SERIT.bahce.z0 + SERIT.bahce.z1) / 2, popSn: POP_SN,
    };
    // Taçta, düşecek meyveler kadar: altın (0. yer, soru varsa), çürük (1.), kalanlar kırmızı.
    const soru = liste.some((e) => e.altin), curuk = liste.some((e) => e.curuk);
    let iyi = liste.filter((e) => !e.altin && !e.curuk).length;
    ag.tip = slotlar.map((_, k): KocaSlot => {
      if (k === 0 && soru) return "altin";
      if (k === 1 && curuk) return "curuk";
      if (iyi > 0) { iyi--; return "kirmizi"; }
      return "yok";
    });
    this.devMeyveKur(ag);
    ag.golge = this.tacGolgesi(ag);
    this.devAgaclar.set(ag.anahtar, ag);
    this.gizliBahce.add(i);
    this.dinamikYenile(d);
    this.devCiz(ag);
    return ag;
  }
  /** Bahçe kopyasını sil (malzemeler paylaşılır — yalnız kendi geometrileri atılır). */
  private devSil(ag: DevAgac) {
    this.scene.remove(ag.grup);
    for (const o of ag.kendi) if (o instanceof THREE.Mesh) o.geometry.dispose();
    ag.kirmizi?.dispose(); ag.ham?.dispose();
    if (ag.golge) { this.scene.remove(ag.golge); ag.golge.geometry.dispose(); (ag.golge.material as THREE.Material).dispose(); }
    this.devAgaclar.delete(ag.anahtar);
    if (ag.bahceI !== undefined) {
      this.gizliBahce.delete(ag.bahceI);
      if (this.sonDurum) this.dinamikYenile(this.sonDurum);
    }
  }
  private elmaMat(tur: "altin" | "curuk"): THREE.Material {
    // ⚠️ Köşe rengi KAPALI: kırmızı elmanın rengiyle çarpılınca altın TURUNCU, çürük simsiyah çıkıyordu.
    // İkisi de meyvenin 3B ışığıyla (`meyveMalzemesi`): ortam kısık, kenar ışığı — yassı disk değil top.
    if (tur === "altin") return (this.elmaAltinMat ??= meyveMalzemesi({ vertexColors: false, color: 0xffd23a, emissive: 0x6b4c00, shininess: 110, specular: 0xfff6c0 }));
    return (this.elmaCurukMat ??= meyveMalzemesi({ vertexColors: false, color: 0x6e5236, shininess: 8, specular: 0x111111 }));
  }
  /** Meyvelerin (taçtakiler ve düşenler) ortak 3B malzemesi. */
  private meyveMatAl(): THREE.MeshPhongMaterial { return (this.meyveMat ??= meyveMalzemesi()); }
  private _km = new THREE.Matrix4();
  private _kq = new THREE.Quaternion();
  private _ks = new THREE.Vector3();
  private _ke = new THREE.Euler();
  private readonly _sifir = new THREE.Matrix4().makeScale(0, 0, 0);
  /** Taçtaki meyveleri türüne göre yaz (titreyen büyüyüp küçülür, yana sallanır; soru elması nabız atar). */
  private devCiz(ag: DevAgac) {
    if (!ag.kirmizi || !ag.ham || !ag.altin || !ag.curuk) return;
    ag.altin.visible = false;
    ag.curuk.visible = false;
    ag.slotlar.forEach((p, i) => {
      const tip = ag.tip[i], tt = ag.titre[i];
      let pul = tt > 0 ? 1 + 0.16 * Math.sin(tt * 38) : 1;
      if (tip === "altin" && ag.parla) pul *= 1 + 0.13 * Math.sin(this.zaman * 6);
      this._ke.set(tt > 0 ? Math.sin(tt * 31) * 0.35 : 0, i * 1.7, (tt > 0 ? Math.cos(tt * 27) * 0.3 : 0) + 0.15 * Math.sin(i * 2.3));
      this._kq.setFromEuler(this._ke);
      this._ks.setScalar(Math.min(ag.mo, MEYVE_DUNYA_AZAMI / Math.max(1, ag.grup.scale.x)) * (tip === "altin" ? 1.15 : 1) * pul);
      this._km.compose(p, this._kq, this._ks);
      ag.kirmizi!.setMatrixAt(i, tip === "kirmizi" ? this._km : this._sifir);
      ag.ham!.setMatrixAt(i, tip === "ham" ? this._km : this._sifir);
      const tek = tip === "altin" ? ag.altin! : tip === "curuk" ? ag.curuk! : null;
      if (tek) { tek.visible = true; tek.position.copy(p); tek.quaternion.copy(this._kq); tek.scale.copy(this._ks); }
    });
    ag.kirmizi.instanceMatrix.needsUpdate = true;
    ag.ham.instanceMatrix.needsUpdate = true;
  }
  /**
   * Mantığın durumuna göre koca ağacın elmaları (hasat sürerken DEĞİL — elmalar sırayla kopuyor).
   * Olgunsa kırmızılar + çürük; o gün soru varsa öndeki elma ALTIN (çocuk sallamadan önce görür).
   */
  private kocaDurumYaz(d: CiftlikDurum) {
    const ag = this.devAgaclar.get("elma"), a = NOKTALAR.elmaAgaclari[0];
    if (!ag || !a || ag.dusuyor > 0 || ag.hasat) return;
    const olgun = agacMeyveVarMi(d, a.x, a.z), soru = olgun && elmaSoruluMu(d.gun, a.x, a.z);
    ag.tip = ag.slotlar.map((_, i) => (olgun ? (i === 0 ? (soru ? "altin" : "kirmizi") : i === 1 ? "curuk" : "kirmizi") : KOCA_HAM.includes(i) ? "ham" : "yok"));
    this.devCiz(ag);
  }
  /** Taç çocuktan UZAĞA savrulur, yay gibi geri gelir (~3 salınım, ~1.5 sn), yapraklar dökülür. */
  private devSalla(ag: DevAgac, guc: number) {
    let dx = ag.cx - this.oyuncuX, dz = ag.cz - this.oyuncuZ;
    const L = Math.hypot(dx, dz) || 1;
    dx /= L; dz /= L;
    // rotation.x > 0 tepeyi +z'ye, rotation.z < 0 tepeyi +x'e yatırır.
    const v = 1.3 * guc * Math.max(0.35, hareketKatsayisi());
    ag.vax += dz * v;
    ag.vaz -= dx * v;
    const s = ag.grup.scale.x, ty = ag.grup.position.y + ag.tepe * s, R = ag.tacR * s;
    const n = Math.round(4 * guc * Math.max(1, s));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = R * (0.4 + Math.random() * 0.8);
      this.parcacik("yaprak", ag.cx + Math.cos(a) * r, ty + (Math.random() - 0.3) * R * 0.6, ag.cz + Math.sin(a) * r, 5);
    }
  }
  /** Meyvesiz koca ağacı sallamak: büyümez, yalnız sallanır (daha az). */
  kocaSalla(guc = 1) {
    const ag = this.devAgaclar.get("elma");
    if (ag) this.devSalla(ag, guc);
  }
  /**
   * 🍎 HASAT BAŞLAR: ağaç büyür (~1 sn, sıçrayarak), büyüme bitince sallanır, meyveler `liste`nin
   * gecikmeleriyle sırayla kopar. Meyveler ve soru bitince ağaç kendi küçülür (`devAgacKare`).
   * `anahtar` = "elma" ya da "bahce:<i>".
   */
  hasatBasla(anahtar: string, liste: DusenElma[], d: CiftlikDurum) {
    this.sonDurum = d;
    let ag = this.devAgaclar.get(anahtar);
    if (!ag && anahtar.startsWith("bahce:")) ag = this.bahceDevKur(Number(anahtar.slice(6)), d, liste);
    if (!ag) return;
    ag.hedef = 1; ag.salla = 1; ag.hasat = true; ag.bitis = 0;
    this.elmaDusur(ag, liste);
  }
  /** Ağaçta (ya da yolda) bekleyen meyve var mı — gösteri sürüyor mu. */
  hasatSuruyorMu(anahtar?: string): boolean {
    for (const ag of this.devAgaclar.values()) if ((!anahtar || ag.anahtar === anahtar) && (ag.hasat || ag.b > 0)) return true;
    return false;
  }
  /** Ağacın merkezi (soru tablaları onun önüne dizilir). */
  agacMerkezi(anahtar: string): { x: number; z: number } | null {
    const ag = this.devAgaclar.get(anahtar);
    return ag ? { x: ag.cx, z: ag.cz } : null;
  }
  /** Büyüme/küçülme + yay-sönüm salınımı (ζ ≈ 0.14, ~1.6 Hz) + hafif rüzgâr + gösterinin sonu. */
  private devAgacKare(dt: number) {
    for (const ag of [...this.devAgaclar.values()]) {
      // Büyüme: sıçrayarak (easeOutBack) büyür, yumuşakça (smoothstep) küçülür.
      ag.b = ag.hedef === 1 ? Math.min(1, ag.b + dt / BUYUME_SN) : Math.max(0, ag.b - dt / KUCULME_SN);
      const e = ag.b <= 0 ? 0 : ag.hedef === 1 ? easeOutBack(ag.b) : ag.b * ag.b * (3 - 2 * ag.b);
      const sc = 1 + (ag.sD - 1) * e, py = ag.y0 + ag.hN + (ag.hD - ag.hN) * Math.max(0, e);
      ag.grup.scale.setScalar(sc);
      ag.grup.position.y = py;
      if (ag.govde) { const L = py - ag.y0; ag.govde.visible = L > 0.02; ag.govde.scale.y = Math.max(0.001, L / Math.max(0.001, ag.hD - ag.hN)); }
      if (ag.cekirdek) ag.cekirdek.scale.y = py - ZEMIN_Y - 0.04;
      if (ag.golge) {
        ag.golge.scale.set(ag.golgeR[0] * sc, 1, ag.golgeR[1] * sc);
        // Dev taç YÜKSEKTE: gölgesi geniş ama soluk (şerit karanlıkta kalmasın, halkalar seçilsin).
        (ag.golge.material as THREE.Material).opacity = 0.42 * (1 - 0.5 * Math.min(1, Math.max(0, (sc - 1) / Math.max(0.01, ag.sD - 1))));
      }
      // Taçtaki meyvenin dünya boyu sınırlı (`MEYVE_DUNYA_AZAMI`): ağaç büyürken/küçülürken yeniden yaz.
      if (Math.abs(sc - (ag.cizOlcek ?? 1)) > 0.01) { ag.cizOlcek = sc; this.devCiz(ag); }
      // Büyüme bitti: bir kez sallanır (yapraklar dökülür).
      if (ag.salla > 0 && ag.b >= 1) { this.devSalla(ag, ag.salla); ag.salla = 0; }
      // Gösterinin sonu: meyve kalmadı, soru bitti → bekle → küçül.
      if (ag.hasat && ag.b >= 1 && ag.salla === 0 && ag.dusuyor === 0 && !this.elmalar.some((m) => m.ag === ag)) {
        ag.bitis += dt;
        if (ag.bitis > DEV_BEKLE_SN) {
          ag.hasat = false; ag.hedef = 0; ag.parla = false;
          this.elmaOlaylari.push({ tur: "bitti", meyve: ag.tur, anahtar: ag.anahtar, x: ag.cx, z: ag.cz });
          if (ag.anahtar === "elma" && this.sonDurum) this.kocaDurumYaz(this.sonDurum);
        }
      }
      if (ag.bahceI !== undefined && !ag.hasat && ag.hedef === 0 && ag.b <= 0) { this.devSil(ag); continue; }
      // Salınım.
      const w = 10, c = 2 * 0.14 * w;
      let kalan = Math.min(dt, 0.1);
      while (kalan > 1e-6) {
        const h = Math.min(kalan, 1 / 120);
        kalan -= h;
        ag.vax += (-w * w * ag.ax - c * ag.vax) * h; ag.ax += ag.vax * h;
        ag.vaz += (-w * w * ag.az - c * ag.vaz) * h; ag.az += ag.vaz * h;
      }
      const z = this.zaman, rz = hareketKatsayisi();
      ag.grup.rotation.x = ag.ax + Math.sin(z * 1.3 + ag.cx) * 0.012 * rz;
      ag.grup.rotation.z = ag.az + Math.sin(z * 0.9 + 1 + ag.cz) * 0.01 * rz;
      if (ag.parla) {
        this.devCiz(ag);
        // Soru elması parıldar: ara ara kıvılcım.
        if (Math.random() < dt * 3 && ag.altin?.visible) {
          ag.grup.updateMatrixWorld();
          const p = ag.altin.getWorldPosition(this._v);
          this.parcacik("parilti", p.x, p.y, p.z, 2);
        }
      }
    }
  }

  private okyanusKur() {
    // Haritanın dışı: koyu, opak deniz (resif düşüşü gibi görünür).
    const R = 140;
    const g = new THREE.PlaneGeometry(R * 2, R * 2);
    const uv = g.getAttribute("uv") as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * R, uv.getY(i) * R);
    const tex = this.suTex.clone();
    tex.needsUpdate = true;
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex, color: 0x6aa6d6 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(W / 2, 1.83, D / 2);
    this.scene.add(m);
    this.okyanusTex = tex;
    this.okyanus = m;
  }
  private okyanusTex?: THREE.Texture;
  private okyanus?: THREE.Mesh;

  /** Tarla kareleri, ekinler, parıltılar, Pıtırcık evleri — durum değişince çağrılır. */
  dinamikYenile(d: CiftlikDurum) {
    this.sonDurum = d;
    const evler = new Set(dostlar(d));
    this.mevsimAyarla(mevsimOf(d.gun));
    const ms = this.mevsim;
    const evBlok = new Map<string, number>();
    for (const id of evler) for (const [x, y, z, b] of evBloklari(id)) evBlok.set(`${x},${y},${z}`, b);
    // 🏗️ Binalar (kümes, ahır, ağıl, at ahırı) Pıtırcık evleri gibi haritanın ÜSTÜNE çizilir; yürünmezlikleri engelde.
    const bina = binaEngeli(d.binalar, d.kareler);
    for (const [k, b] of bina.bloklar) evBlok.set(k, b);
    // 🚧 Çalı, taş, kütük, kaya yürünmez (`yabaniEngelMaskesi`): çocuk, hayvanlar, Pıtırcıklar, Çiftçi ve at aynı engelle.
    // Çocuk (ör. eski kayıtta) kopuk bir cepte duruyorsa onu ana bölgeye bağlayan en az yabanili yol da açılır.
    const cocuk = this.ciftlikte ? { x: this.oyuncuX, z: this.oyuncuZ } : undefined;
    this.engel = { evler, kopru: true, yapilar: kuruluYapilar(d), bina, yabani: yabaniEngelMaskesi(d, cocuk, this.harita) };
    this.anaBolge = ulasilan(this.engel, this.harita);
    this.yakinOnb.clear();
    this.binalarEsitle(d);
    this.yabanidenCikar();
    this.binaEsyaEsitle(d);
    const al: Getir = (x, y, z) => evBlok.get(`${x},${y},${z}`) ?? blokAl(this.harita, x, y, z);
    const opak = new Tampon(), kesik = new Tampon();
    const parlayan: Array<[number, number]> = [];
    const M3 = new ModelDunyasi();
    this.senlik = senlikMi(d.gun);
    // 🌾 SERBEST TARLA: tarla bir dikdörtgen değil. Sürülü (ekili, fıskiyeli) her kare haritanın çimeninin bir tık
    // ÜSTÜNE toprak yüzüyle çizilir (titreşmesin); ekin ve fıskiye onun üstünde. Bölgedeki yabani şeyler ayrıca.
    // ⚠️ Toplu çizim (instancing) sonraki adımda; burada bütün dinamik örgü bir kez kurulur (kare başına değil).
    const Y = YONLER[2];
    for (const [a, k] of Object.entries(d.kareler)) {
      const [x, z] = a.split(",").map(Number);
      if (!haritadaMi(x, z) || (!k.surulu && !k.ekin && !k.fiskiye)) continue;
      // Sabah gösterisinde Damla/fıskiye gelene dek kare kuru görünür.
      const islak = k.islak && !this.kuruGoster.has(a);
      const b = !k.surulu ? BL.TARLA : islak ? BL.ISLAK : BL.SURULU;
      const y1 = ZEMIN_Y + TARLA_Y;   // eski serbest yataktaki pay: çimenle titreşmesin
      opak.yuz([[x, y1, z + 1], [x + 1, y1, z + 1], [x + 1, y1, z], [x, y1, z]], Y.n, this.atlas.uv(yuzDokuAdi(b, 2, ms)), [1, 1, 1, 1]);
      if (k.fiskiye) {
        kutuEkle(opak, this.atlas, "fiskiye", x + 0.42, y1, z + 0.42, x + 0.58, y1 + 0.42, z + 0.58);
        kutuEkle(opak, this.atlas, "fiskiye", x + 0.3, y1 + 0.42, z + 0.3, x + 0.7, y1 + 0.5, z + 0.7);
        continue;
      }
      const e = k.ekin;
      if (!e) continue;
      // ⚠️ EKİN 3B MODELDİR (yaprak + meyve + temas gölgesi), düzlem resim değil:
      // emoji "sticker" ve Minecraft'ın çapraz düzlemi çimene yapışık kâğıt gibi
      // duruyordu (kullanıcı). Dört evre: fide · küçük · büyük (ham meyve) · olgun.
      const f = kareFark(x, z);
      M3.koy(ekinSablonu(e.tur, ekinEvresi(e)), x + 0.5, y1, z + 0.5, f.aci, f.olcek);
      if (e.parilti && olgunMu(e)) parlayan.push([x, z]);
    }
    // 🐾 Binaların kapı önü (hayvanların gezindiği yer) ÇİĞNENMİŞ TOPRAK: çocuk oraya ekin ekilmeyeceğini görsün
    // (kullanıcı, 23 Kasım 2026). Kendi rengi (`hayvan_yolu`: sarımsı, samanlı), ana yoldan ve tarladan ayrı; tarla karesi (eski kayıt) kendi yüzüyle kalır.
    // 🔨 Büyüyen binanın ayrılmış yeni şeridi de boyanır (`binaYerKademesi`: yer kuralları onu zaten ayırıyor).
    // 🪵 Çitin giriş aralığı da çiğnenmiş toprak (bahçenin ağzı).
    // Çiti çizilmeyen (eski kayıt) binada aralık boyanmaz.
    for (const b of d.binalar) for (const k of [...binaOnSeridi(b.tur, b.x, b.z, binaYerKademesi(b), b.yon), ...(binaCitiCiziliMi(d, b.tur) ? binaCitGirisi({ ...b, kademe: binaYerKademesi(b) }) : [])]) {
      const c = d.kareler[`${k.x},${k.z}`];
      if (!haritadaMi(k.x, k.z) || (c && (c.surulu || c.ekin || c.fiskiye))) continue;
      const y1 = ZEMIN_Y + SERIT_Y;
      opak.yuz([[k.x, y1, k.z + 1], [k.x + 1, y1, k.z + 1], [k.x + 1, y1, k.z], [k.x, y1, k.z]], Y.n, this.atlas.uv("hayvan_yolu"), [1, 1, 1, 1]);
    }
    // 🥾 Patika (`KOY_PATIKASI`): evin önündeki yoldan güney yoluna inen ezilmiş toprak. Yalnız görüntü; sürülü kare
    // ve bina üstüne boyanmaz (çocuk patikayı sürerse tarla kendi yüzüyle görünür). Tabelalar, fenerler, kapılar `koyYoluSusleri`.
    for (const k of KOY_PATIKASI) {
      const c = d.kareler[`${k.x},${k.z}`];
      if (c && (c.surulu || c.ekin || c.fiskiye)) continue;
      if (binaKaresiMi(d, k.x, k.z)) continue;
      const y1 = ZEMIN_Y + SERIT_Y;
      opak.yuz([[k.x, y1, k.z + 1], [k.x + 1, y1, k.z + 1], [k.x + 1, y1, k.z], [k.x, y1, k.z]], Y.n, this.atlas.uv("patika"), [1, 1, 1, 1]);
    }
    // Süs direği sürülü kareden, ekinden ya da binadan çıkmasın (denetçi, 23 Kasım 2026): o karedeki süs çizilmez.
    this.koyYoluSusleri(opak, (x, z) => { const c = d.kareler[`${Math.floor(x)},${Math.floor(z)}`]; return !!(c && (c.surulu || c.ekin || c.fiskiye)) || binaKaresiMi(d, Math.floor(x), Math.floor(z)); });
    this.kenarOtesi(opak, kesik, ms);
    // 🌿 Yabani arazi (`_ciftlikArazi.ts`): ot, çalı, taş, kütük, iri kaya. Ot alçak (içinden geçilir); öteki dördü yürünmez
    // (`yabaniEngelMaskesi`, `this.engel.yabani`); türler biçimle ayrışır:
    // ot yere yayılmış koyu yeşil öbek + kısa saplar · çalı yuvarlak yaprak küpü · taş iki gri yumru · kaya iri · kütük
    // `_ciftlikKutukBicim.ts`teki iki biçimden biri (devrik gövde ya da kesik kütük; karesinden türer, karışık).
    // 📏 Kütük ve kaya `yabaniBoy` ile küçük / büyük / dev çizilir (tur 61; kare içinde kalır).
    for (const { x, z } of bolgeKareleri()) {
      const yt = yabaniSimdi(d, x, z);
      if (!yt || binaKaresiMi(d, x, z)) continue;
      const y1 = ZEMIN_Y, ff = kareFark(x, z).olcek;
      if (yt === "ot") {
        // Sararmış uzun saplar: kare içinde üç öbek (biri ortada, ikisi çaprazda), çalıdan alçak ama çimenden belirgin.
        const o = kareFark(x, z).aci > Math.PI ? 0.18 : -0.18;
        caprazEkle(kesik, this.atlas, "yabani_ot", x, y1, z, 0.62 * ff, 0.8);
        caprazEkle(kesik, this.atlas, "yabani_ot", x + o, y1, z - 0.22, 0.48 * ff, 0.55);
        caprazEkle(kesik, this.atlas, "yabani_ot", x - o, y1, z + 0.22, 0.5 * ff, 0.55);
      } else if (yt === "cali") {
        kutuEkle(kesik, this.atlas, (yon: number) => yuzDokuAdi(BL.YAPRAK, yon, ms), x + 0.14, y1, z + 0.14, x + 0.86, y1 + 0.5 * ff, z + 0.86);
      } else if (yt === "tas") {
        kutuEkle(opak, this.atlas, "tas", x + 0.22, y1, z + 0.26, x + 0.72, y1 + 0.32 * ff, z + 0.74);
        kutuEkle(opak, this.atlas, "tas", x + 0.5, y1, z + 0.18, x + 0.84, y1 + 0.2, z + 0.5);
      } else if (yt === "kutuk") {
        for (const k of yerKutuguKutulari(kutukBicimi(x, z), kareFark(x, z).aci > Math.PI, yabaniBoy(x, z))) kutuEkle(opak, this.atlas, k.doku, x + k.x0, y1 + k.y0, z + k.z0, x + k.x1, y1 + k.y1, z + k.z1, k.tam);
      } else {
        for (const k of yerKayasiKutulari(yabaniBoy(x, z), kareFark(x, z).aci > Math.PI)) kutuEkle(opak, this.atlas, k.doku, x + k.x0, y1 + k.y0 * ff, z + k.z0, x + k.x1, y1 + k.y1 * ff, z + k.z1);
      }
    }
    // 🪨 Çok büyük engeller (`_ciftlikDevEngel.ts`: kocaman kaya, devrilmiş koca ağaç, dev ağaç kökü): birkaç kare kaplar,
    // yürünmez (`yabaniEngelMaskesi`), yalnız Marangoz kaldırır. Aynı toplu örgü; kutular engelin kendi karelerinin içinde.
    // 👷 İşi süren engel gün gün ufalır (`devEngelIlerleme`).
    for (const e of aktifDevEngeller(d)) for (const k of devEngelKutulari(e, devEngelIlerleme(d, e.id))) kutuEkle(opak, this.atlas, k.doku, e.x + k.x0, ZEMIN_Y + k.y0, e.z + k.z0, e.x + k.x1, ZEMIN_Y + k.y1, e.z + k.z1, k.tam);
    for (const [k, b] of evBlok) {
      const [x, y, z] = k.split(",").map(Number);
      if (citMi(b)) citEkle(opak, this.atlas, al, x, y, z, b);
      else kupEkle(opak, this.atlas, al, x, y, z, b, undefined, ms);
    }
    // Köprü: tahta güverte + korkuluk (baştan sağlam, 24 Kasım 2026: onarım kalktı).
    const kopruX = this.harita.kopruKareleri.map((k) => k.x);
    const kx0 = Math.min(...kopruX), kx1 = Math.max(...kopruX) + 1;
    for (const { x, z } of this.harita.kopruKareleri) kutuEkle(opak, this.atlas, "kopru", x, ZEMIN_Y - 0.16, z, x + 1, ZEMIN_Y, z + 1);
    const kz0 = Math.min(...NOKTALAR.kopruZ), kz1 = Math.max(...NOKTALAR.kopruZ) + 1;
    for (const zz of [kz0, kz1]) {
      for (const xx of [kx0, (kx0 + kx1) / 2, kx1]) kutuEkle(opak, this.atlas, "kutuk_yan", xx - 0.1, ZEMIN_Y - 1, zz - 0.1, xx + 0.1, ZEMIN_Y + 0.9, zz + 0.1);
      kutuEkle(opak, this.atlas, "kopru", kx0, ZEMIN_Y + 0.72, zz - 0.06, kx1, ZEMIN_Y + 0.84, zz + 0.06);
    }
    // Meyve bahçesi.
    MEYVE_SLOTLARI.forEach((sl, i) => {
      // Hasat gösterisindeki ağaç burada çizilmez: yerinde büyüyen kopyası var (`bahceDevKur`).
      if (this.gizliBahce.has(i)) return;
      const a = d.bahce[String(i)];
      const durum = bahceDurumu(d, i);
      const x = sl.x, z = sl.z, y1 = ZEMIN_Y;
      if (durum === "bos") { M3.koy(digerSablon("tumsek"), x + 0.5, y1, z + 0.5); M3.koy(ekinSablonu("havuc", 0), x + 0.5, y1 + 0.04, z + 0.5, 0.6, 1.3); return; }
      if (durum === "fidan") { M3.koy(digerSablon("fidan"), x + 0.5, y1, z + 0.5, kareFark(x, z).aci); return; }
      const muz = a?.tur === "muz";
      // ⚠️ GENÇ AĞAÇ HER GECE BİRAZ BÜYÜR (`bahceBuyume`, AGAC_BUYUME gece): çocuk bekler ama
      // beklediğini GÖRÜR — eskiden 2. geceden meyveye kadar aynı küçük ağaç duruyordu.
      const k = durum === "buyuyor" ? 0.2 + 0.8 * bahceBuyume(d, i) : 1, lerp = (a0: number, a1: number) => a0 + (a1 - a0) * k;
      const govde = lerp(0.6, muz ? 2.0 : 1.4);
      kutuEkle(opak, this.atlas, "kutuk_yan", x + 0.4, y1, z + 0.4, x + 0.6, y1 + govde, z + 0.6);
      const r = lerp(0.36, muz ? 0.9 : 0.75), hgt = lerp(0.6, muz ? 0.7 : 1.2);
      kutuEkle(kesik, this.atlas, `yaprak${ms}`, x + 0.5 - r, y1 + govde - 0.1, z + 0.5 - r, x + 0.5 + r, y1 + govde - 0.1 + hgt, z + 0.5 + r);
      if ((durum === "meyveli" || durum === "agac") && a) {
        // 3B meyveler tacın görünen yüzlerinde; olgun değilse küçük ve yeşil (ham) —
        // çocuk ağacın NE ağacı olduğunu ve meyvenin yolda olduğunu görür.
        const ham = durum === "agac";
        const orta = y1 + govde - 0.1 + hgt / 2, cx = x + 0.5, cz = z + 0.5;
        const yerler: Array<[number, number, number]> = muz
          ? [[-0.32, -hgt / 2 - 0.12, r * 0.55], [0.32, -hgt / 2 - 0.1, r * 0.4]]
          : [[-0.36, 0.24, r + 0.04], [0.38, 0.32, r + 0.04], [0.02, -0.3, r + 0.04], [r + 0.04, 0.1, 0.25], [-(r + 0.04), -0.12, 0.3], [0.2, hgt / 2 + 0.05, 0.3]];
        const sec = ham ? yerler.slice(0, muz ? 1 : 3) : yerler;
        for (const [ox, oy, oz] of sec) M3.koy(meyveSablonu(a.tur, ham), cx + ox, orta + oy, cz + oz, (ox + oz) * 3, BAHCE_MEYVE_OLCEK, 0.25);
      }
    });
    // Kovanlar.
    KOVAN_SLOTLARI.forEach((sl, i) => {
      const k = d.kovanlar[String(i)];
      const x = sl.x, z = sl.z, y1 = ZEMIN_Y;
      kutuEkle(opak, this.atlas, "kutuk_yan", x + 0.15, y1, z + 0.15, x + 0.85, y1 + 0.15, z + 0.85);
      if (!k) return;
      kutuEkle(opak, this.atlas, (yon) => (yon === 2 || yon === 3 ? "kovan_ust" : "kovan_yan"), x + 0.2, y1 + 0.15, z + 0.2, x + 0.8, y1 + 0.85, z + 0.8);
      kutuEkle(opak, this.atlas, "kovan_ust", x + 0.14, y1 + 0.85, z + 0.14, x + 0.86, y1 + 0.95, z + 0.86);
      // Bal hazırsa kovanın üstünde 3B bal kavanozu.
      if (k.hazir) { parlayan.push([x, z]); M3.koy(digerSablon("bal"), x + 0.5, y1 + 0.95, z + 0.5, 0.4, 1.7, 0); }
    });
    // Koca elma ağacı: taçta asılı 3B elmalar — olgunsa kırmızılar (+ altın + çürük), değilse
    // küçük yeşiller (ağaç "elma ağacı" olduğunu hep söyler). Taç sallandıkça onlar da sallanır.
    this.kocaDurumYaz(d);
    // ---- Çiftlik avlusu: yapı yerleri ve yapılar (bkz. _ciftlikMantik → YAPILAR) ----
    // 🪚 Yalnız KURULU yapılar, kendi yerlerinde (boş toprak yer artık yok: Marangoz kurar, çocuk yerini seçer).
    kuruluYapilar(d).forEach(({ id: yapi, x: px, z: pz }) => {
      const y1 = ZEMIN_Y;
      if (yapi === "kuyu") { M3.koy(esyaSablon("kuyu"), px + 1, y1, pz + 1, 0, 1.15, 0); return; }
      if (yapi === "kulucka") {
        M3.koy(esyaSablon("kulucka"), px + 1, y1, pz + 0.9, 0, 1.2, 0);
        M3.koy(esyaSablon("civciv"), px + 1.65, y1, pz + 1.75, 0.6, 1.3, 0);
        M3.koy(esyaSablon("civciv"), px + 0.35, y1, pz + 1.8, -0.8, 1.1, 0);
        return;
      }
      // Saman ambarı: kırmızı ahşap ambar (arka 1.4 blok) + önde saman balyaları (dolulukla).
      for (let bx = 0; bx < 2; bx++) for (let by = 0; by < 2; by++) kutuEkle(opak, this.atlas, "ahir", px + bx, y1 + by, pz, px + bx + 1, y1 + by + 1, pz + 1.4);
      kutuEkle(opak, this.atlas, "cati_gri", px - 0.12, y1 + 2, pz - 0.12, px + 2.12, y1 + 2.3, pz + 1.52);
      kutuEkle(opak, this.atlas, "cati_gri", px + 0.25, y1 + 2.3, pz + 0.15, px + 1.75, y1 + 2.6, pz + 1.25);
      kutuEkle(opak, this.atlas, "cati_gri", px + 0.6, y1 + 2.6, pz + 0.4, px + 1.4, y1 + 2.85, pz + 1.0);
      kutuEkle(opak, this.atlas, "kapi_alt", px + 0.55, y1, pz + 1.4, px + 1.45, y1 + 1.0, pz + 1.44);
      kutuEkle(opak, this.atlas, "saman_yan", px + 0.7, y1 + 1.25, pz + 1.4, px + 1.3, y1 + 1.8, pz + 1.44);
      const balya = Math.min(6, Math.ceil(d.saman / 10));
      for (let k = 0; k < balya; k++) {
        const sira = k % 3, kat = Math.floor(k / 3);
        M3.koy(digerSablon("saman"), px + 0.38 + sira * 0.62, y1 + kat * 0.32, pz + 1.72, 0, 1, 0);
      }
    });
    // Ambar varsa ağılda yemlik (sabah hayvanlar oradan yer): ağılın içinde, kapının KARŞISINDAKİ çitin dibinde (güneye bakan ağılda kuzey).
    const agilB = binaAl(d, "agil");
    if (agilB && !binaKurulumda(agilB) && Object.values(d.yapilar).includes("ambar")) {
      const p = yerelNokta(agilB, binaBoyu("agil", agilB.kademe).en / 2, 1.3);
      M3.koy(esyaSablon("yemlik"), p.x, ZEMIN_Y, p.z, yonAcisi(yonOku(agilB.yon)), 0.8, 0);
    }
    for (const b of d.binalar) this.binaEkleriCiz(b, opak, kesik, M3, ms);
    // 🏠 EVİN DIŞI KADEMEYLE DEĞİŞİR: içi büyüyen evin dışı aynı kalıyordu (çocuk parasının nereye gittiğini
    // dışarıdan göremiyordu). Rahat ev: sundurma, çiçeklik, çatı penceresi. Konak: ikinci kat, kule çatısı, bayrak.
    // ⚠️ Hepsi baş hizasının ÜSTÜNDE ya da duvara yapışık: yürümeyi değiştirmez (çarpışma haritada).
    if (d.evKademe >= 2) {
      const Y = ZEMIN_Y;
      kutuEkle(opak, this.atlas, "tente_k", 6.9, Y + 2.2, 12, 10.1, Y + 2.36, 12.95);
      for (const px of [7.0, 9.9]) kutuEkle(opak, this.atlas, "kutuk_yan", px, Y, 12.78, px + 0.12, Y + 2.2, 12.9);
      kutuEkle(opak, this.atlas, "tente_k", 6.05, Y + 0.72, 12, 6.95, Y + 0.92, 12.2);
      kutuEkle(kesik, this.atlas, yuzDokuAdi(BL.YAPRAK, 0, ms), 6.1, Y + 0.92, 12.02, 6.9, Y + 1.12, 12.18);
      kutuEkle(opak, this.atlas, "ev_sari", 6.1, Y + 4, 10.7, 7.3, Y + 5, 11.7);
      kutuEkle(opak, this.atlas, "cati", 5.95, Y + 5, 10.55, 7.45, Y + 5.22, 11.85);
    }
    if (d.evKademe >= 3) {
      const Y = ZEMIN_Y;
      kutuEkle(opak, this.atlas, "ev_sari", 7.4, Y + 5, 8.2, 10.4, Y + 7.6, 10.8);
      kutuEkle(opak, this.atlas, "cati", 7.1, Y + 7.6, 7.9, 10.7, Y + 8.0, 11.1);
      kutuEkle(opak, this.atlas, "cati", 7.7, Y + 8.0, 8.5, 10.1, Y + 8.4, 10.5);
      kutuEkle(opak, this.atlas, "cati", 8.4, Y + 8.4, 9.0, 9.4, Y + 8.75, 10.0);
      kutuEkle(opak, this.atlas, "kutuk_yan", 8.85, Y + 8.75, 9.45, 8.95, Y + 10.3, 9.55);
      kutuEkle(opak, this.atlas, "tente_k", 8.95, Y + 9.75, 9.48, 9.75, Y + 10.25, 9.52);
      // balkon korkuluğu (ikinci katın güney yüzü)
      kutuEkle(opak, this.atlas, "kutuk_yan", 7.4, Y + 5.55, 10.8, 10.4, Y + 5.65, 10.9);
      for (const bx of [7.4, 8.15, 8.9, 9.65, 10.3]) kutuEkle(opak, this.atlas, "kutuk_yan", bx, Y + 5, 10.8, bx + 0.1, Y + 5.6, 10.9);
    }
    // 🏮 Köy Feneri (Köy Sepetleri → Maden Odası): meydanın kuzeyinde, her sabah altın getirir.
    if (acilisVarMi(d.koySepet, "fener")) {
      const fx = KOY_FENERI.x, fz = KOY_FENERI.z;
      kutuEkle(opak, this.atlas, "tas", fx - 0.3, ZEMIN_Y, fz - 0.3, fx + 0.3, ZEMIN_Y + 0.3, fz + 0.3);
      kutuEkle(opak, this.atlas, "kutuk_yan", fx - 0.08, ZEMIN_Y + 0.3, fz - 0.08, fx + 0.08, ZEMIN_Y + 2.6, fz + 0.08);
      kutuEkle(opak, this.atlas, "ev_sari", fx - 0.25, ZEMIN_Y + 2.6, fz - 0.25, fx + 0.25, ZEMIN_Y + 3.05, fz + 0.25);
      kutuEkle(opak, this.atlas, "tente_k", fx - 0.32, ZEMIN_Y + 3.05, fz - 0.32, fx + 0.32, ZEMIN_Y + 3.18, fz + 0.32);
    }
    // 🤿 İskelenin ucunda dalış merdiveni (maske alınınca tabelası da çıkar).
    {
      const lx = 58.95;
      for (const zz of [20.45, 21.35]) kutuEkle(opak, this.atlas, "kutuk_yan", lx, ZEMIN_Y - 1.2, zz, lx + 0.1, ZEMIN_Y + 0.7, zz + 0.1);
      for (const yy of [-0.9, -0.5, -0.1, 0.3]) kutuEkle(opak, this.atlas, "kutuk_yan", lx, ZEMIN_Y + yy, 20.5, lx + 0.08, ZEMIN_Y + yy + 0.07, 21.4);
      if (d.esya.maske) M3.koy(esyaSablon("tabela"), 58.4, ZEMIN_Y, 20.2, -Math.PI / 2, 0.9, 0);
    }
    // 🌲 Fısıltı Ormanı köprüsü (batı kıyısı): tahta köprü denize uzanır, girişte kemer.
    // Tarla Odası bitmeden kemerin altında ip gerili (kapalı olduğu GÖRÜNÜR).
    {
      const kx = ORMAN_KAPISI.x, kz = ORMAN_KAPISI.z;
      kutuEkle(opak, this.atlas, "kopru", kx - 2.6, ZEMIN_Y - 0.12, kz + 0.1, kx + 0.3, ZEMIN_Y - 0.02, kz + 0.9);
      for (const zz of [kz - 0.05, kz + 0.9]) {
        kutuEkle(opak, this.atlas, "kutuk_yan", kx + 0.05, ZEMIN_Y - 1, zz, kx + 0.2, ZEMIN_Y + 2.3, zz + 0.15);
        for (const xx of [kx - 1.2, kx - 2.4]) kutuEkle(opak, this.atlas, "kutuk_yan", xx, ZEMIN_Y - 1, zz + 0.03, xx + 0.1, ZEMIN_Y + 0.5, zz + 0.12);
      }
      kutuEkle(kesik, this.atlas, (yon: number) => yuzDokuAdi(BL.YAPRAK, yon, ms), kx - 0.05, ZEMIN_Y + 2.2, kz - 0.2, kx + 0.3, ZEMIN_Y + 2.55, kz + 1.2);
      M3.koy(esyaSablon("tabela"), kx + 0.65, ZEMIN_Y, kz - 0.25, 0, 1.0, 0);
      if (!acilisVarMi(d.koySepet, "orman")) {
        kutuEkle(opak, this.atlas, "cit", kx + 0.1, ZEMIN_Y + 0.55, kz + 0.05, kx + 0.16, ZEMIN_Y + 0.65, kz + 0.95);
        kutuEkle(opak, this.atlas, "cit", kx + 0.1, ZEMIN_Y + 0.95, kz + 0.05, kx + 0.16, ZEMIN_Y + 1.05, kz + 0.95);
      }
    }
    // Şenlik süsü: yol boyunca direkler ve renkli bayraklar.
    if (senlikMi(d.gun)) {
      // Üç tezgâh: dört direk + çizgili tente + tezgâh tahtası (yolu kesmez — direkler köşede).
      TEZGAHLAR.forEach((t, i) => {
        const y0 = ZEMIN_Y;
        for (const [cx, cz] of [[t.x + 0.05, t.z + 0.05], [t.x + 0.95, t.z + 0.05], [t.x + 0.05, t.z + 0.95], [t.x + 0.95, t.z + 0.95]]) {
          kutuEkle(opak, this.atlas, "kutuk_yan", cx - 0.05, y0, cz - 0.05, cx + 0.05, y0 + 2.1, cz + 0.05);
        }
        kutuEkle(opak, this.atlas, "tezgah", t.x - 0.05, y0 + 0.75, t.z + 0.62, t.x + 1.05, y0 + 0.95, t.z + 1.0);
        kutuEkle(opak, this.atlas, i % 2 ? "tente_b" : "tente_k", t.x - 0.2, y0 + 2.1, t.z - 0.2, t.x + 1.2, y0 + 2.3, t.z + 1.2);
        kutuEkle(opak, this.atlas, i % 2 ? "tente_k" : "tente_b", t.x + 0.1, y0 + 2.3, t.z + 0.1, t.x + 0.9, y0 + 2.5, t.z + 0.9);
      });
      // Yarış bitiş çizgisi (kaşık + çuval) ve başlangıç çizgisi.
      for (const [x, renk] of [[PARKUR.bit, "cit_beyaz"], [PARKUR.bas, "ev_sari"]] as const) {
        kutuEkle(opak, this.atlas, "kutuk_yan", x - 0.06, ZEMIN_Y, PARKUR.z - 0.75, x + 0.06, ZEMIN_Y + 2.0, PARKUR.z - 0.63);
        kutuEkle(opak, this.atlas, "kutuk_yan", x - 0.06, ZEMIN_Y, PARKUR.z + 0.63, x + 0.06, ZEMIN_Y + 2.0, PARKUR.z + 0.75);
        kutuEkle(opak, this.atlas, renk, x - 0.05, ZEMIN_Y + 1.6, PARKUR.z - 0.7, x + 0.05, ZEMIN_Y + 1.95, PARKUR.z + 0.7);
        kutuEkle(opak, this.atlas, renk, x - 0.05, ZEMIN_Y + 0.005, PARKUR.z - 0.6, x + 0.05, ZEMIN_Y + 0.02, PARKUR.z + 0.6);
      }
      // Meydan direği: Pıtırcıklar çevresinde dans eder (renkli şeritler).
      const M = SENLIK_MEYDANI;
      kutuEkle(opak, this.atlas, "kutuk_yan", M.x - 0.12, ZEMIN_Y, M.z - 0.12, M.x + 0.12, ZEMIN_Y + 3.0, M.z + 0.12);
      kutuEkle(opak, this.atlas, "ev_sari", M.x - 0.34, ZEMIN_Y + 3.0, M.z - 0.34, M.x + 0.34, ZEMIN_Y + 3.45, M.z + 0.34);
      ["tente_k", "ev_mavi", "ev_yesil", "ev_mor", "ev_turuncu", "ev_sari"].forEach((renk, i) => {
        const a = (i / 6) * Math.PI * 2 + 0.4, ux = M.x + Math.cos(a) * 0.75, uz = M.z + Math.sin(a) * 0.75;
        kutuEkle(opak, this.atlas, renk, ux - 0.06, ZEMIN_Y + 1.3, uz - 0.06, ux + 0.06, ZEMIN_Y + 3.0, uz + 0.06);
      });
      const renkler = ["tente_k", "ev_sari", "ev_mavi", "ev_yesil", "ev_mor", "ev_turuncu"];
      // Bayraklı direkler (`SENLIK_DIREKLERI`: Kartopu'nun indiği yeri seçen tarama da bunları bilir).
      for (const { x, z: zz } of SENLIK_DIREKLERI) {
        const i = (x - 9) / 3;
        kutuEkle(opak, this.atlas, "kutuk_yan", x - 0.06, ZEMIN_Y, zz - 0.06, x + 0.06, ZEMIN_Y + 1.6, zz + 0.06);
        kutuEkle(opak, this.atlas, renkler[(i + (zz > 13 ? 3 : 0)) % renkler.length], x + 0.06, ZEMIN_Y + 1.2, zz - 0.03, x + 0.5, ZEMIN_Y + 1.55, zz + 0.03);
      }
    }
    // ⛄ Kardan adam kaidesi BÜTÜN KIŞ (şenlikte yarışma, öteki günlerde serbest kardan adam): koyu lacivert kürsü.
    if (mevsimOf(d.gun) === 3) kutuEkle(opak, this.atlas, "ev_lacivert", KARDAN.kaide.x - KARDAN_KAIDE_YARI, ZEMIN_Y, KARDAN.kaide.z - KARDAN_KAIDE_YARI, KARDAN.kaide.x + KARDAN_KAIDE_YARI, ZEMIN_Y + KARDAN_KAIDE_Y, KARDAN.kaide.z + KARDAN_KAIDE_YARI);
    for (const m of [this.dinamikOpak, this.dinamikKesik]) {
      if (!m) continue;
      this.scene.remove(m);
      m.geometry.dispose();
    }
    this.dinamikOpak = new THREE.Mesh(opak.geometri(), this.opakMat);
    this.dinamikKesik = new THREE.Mesh(kesik.geometri(), this.kesikMat);
    this.scene.add(this.dinamikOpak, this.dinamikKesik);
    // 3B bitkiler, meyveler ve altlarındaki temas gölgeleri (3 çizim çağrısı).
    for (const m of [this.bitkiMesh, this.urunMesh, this.temasMesh]) {
      if (!m) continue;
      this.scene.remove(m);
      m.geometry.dispose();
    }
    this.bitkiMesh = new THREE.Mesh(M3.bitkiGeo(), this.bitkiMat);
    this.urunMesh = new THREE.Mesh(M3.urunGeo(), this.urunMat);
    this.temasMesh = new THREE.Mesh(M3.golgeGeo(), this.golgeMat);
    this.temasMesh.renderOrder = 1;
    this.scene.add(this.bitkiMesh, this.urunMesh, this.temasMesh);

    // Parıltılı ekinlerin yıldızları (havuz).
    while (this.yildizlar.length < parlayan.length) {
      const s = new THREE.Sprite(this.yildizMat);
      s.scale.set(0.42, 0.42, 1);
      this.scene.add(s);
      this.yildizlar.push(s);
    }
    this.yildizlar.forEach((s, i) => {
      const p = parlayan[i];
      s.visible = !!p;
      if (p) s.position.set(p[0] + 0.5, ZEMIN_Y + 1.2, p[1] + 0.5);
      s.userData.faz = i * 1.7;
    });
    this.varliklariEsitle(d);
  }

  /** Pıtırcık ve hayvan karakterlerini durumla eşitler. */
  varliklariEsitle(d: CiftlikDurum) {
    for (const id of PITIR_IDLERI) {
      const p = d.pitir[id];
      let g = this.pitirler.get(id);
      // "yok"a dönen Pıtırcığın (deneme senaryosu) balonu da gizlenir: kare döngüsü gizli Pıtırcığı atlar, balon asılı kalıyordu.
      if (p.durum === "yok") { if (g) g.kar.grup.visible = false; const bl = this.balonlar.get(id); if (bl) bl.visible = false; continue; }
      if (!g) {
        const kar = this.karakterOlustur(id);
        const [x, z] = this.pitirMerkez(id, p.durum === "dost");
        g = { kar, x, z, hx: x, hz: z, bekle: 1, hiz: id === "pofu" ? 1.0 : 1.3, yon: 0, ziplama: 0 };
        this.pitirler.set(id, g);
      }
      g.kar.grup.visible = !this.pitirGizlenen.has(id);
      let balon = this.balonlar.get(id);
      if (p.durum === "misafir") {
        if (!balon) {
          balon = new THREE.Sprite(this.balonMat);
          balon.scale.set(0.6, 0.6, 1);
          this.scene.add(balon);
          this.balonlar.set(id, balon);
        }
        balon.visible = !this.pitirGizlenen.has(id);
      } else if (balon) balon.visible = false;
    }
    const varOlan = new Set(d.hayvanlar.map((h) => h.id));
    for (const [id, g] of this.hayvanlar) {
      if (!varOlan.has(id)) { this.scene.remove(g.kar.grup); this.hayvanlar.delete(id); this.hayvanIc.delete(id); const sv = this.sevIsaretleri.get(id); if (sv) { this.scene.remove(sv); this.sevIsaretleri.delete(id); } }
    }
    for (const h of d.hayvanlar) {
      if (this.hayvanlar.has(h.id)) continue;
      const kar = this.karakterOlustur(h.tur);
      const [x, z] = this.binaKaresi(HAYVAN_BINASI[h.tur]);
      this.hayvanlar.set(h.id, { kar, x, z, hx: x, hz: z, bekle: Math.random() * 2, hiz: h.tur === "tavuk" ? 1.0 : 0.7, yon: 0, ziplama: 0, tur: h.tur });
    }
    if (d.at && !this.atKar) {
      this.atKar = this.karakterOlustur("at");
      siluetEkle(this.atKar.govde);
      siluetGoster(this.atKar.govde, this.gorunurluk);
    }
    if (d.evcil && !this.evcilG) {
      const kar = this.karakterOlustur(d.evcil);
      siluetEkle(kar.govde);
      siluetGoster(kar.govde, this.gorunurluk);
      const x = this.oyuncuX + 1, z = this.oyuncuZ + 0.5;
      this.evcilG = { kar, x, z, hx: x, hz: z, bekle: 0, hiz: 4.2, yon: 0, ziplama: 1, tur: d.evcil };
      this.parcacik("konfeti", x, ZEMIN_Y + 0.6, z, 14);
    }
  }

  /** Perde + siluet aç/kapat (yalnız geliştirmede önce/sonra kıyası için). */
  gorunurlukAyarla(acik: boolean) {
    this.gorunurluk = acik;
    for (const k of [this.oyuncu, this.atKar, this.evcilG?.kar]) if (k) siluetGoster(k.govde, acik);
  }

  /** Atın şu anki yeri (binilmemişse bekleme yeri). */
  atKonumu(): { x: number; z: number } { return { x: this.atX, z: this.atZ }; }
  atBin(b: boolean) {
    if (!this.atKar) return;
    this.binis = b;
    if (!b) {
      // 🐎 İnince at, ahırının kapısının YANINA döner (`atBekleYeri`; kapının önü çocuğun yolu). Ahır yoksa (eski kayıt) indiği yerde bekler.
      const ah = this.binalar.find((o) => o.tur === "atAhiri");
      if (ah) {
        this.parcacik("parilti", this.oyuncuX, ZEMIN_Y + 0.6, this.oyuncuZ, 8);
        const p = atBekleYeri(ah, (x, z) => yurunurMu(this.harita, this.engel, x, z)); this.atX = p.x; this.atZ = p.z;
      } else {
        this.atX = this.oyuncuX + Math.sin(this.yon + Math.PI / 2) * 0.9;
        this.atZ = this.oyuncuZ + Math.cos(this.yon + Math.PI / 2) * 0.9;
        if (!this.gecilir(this.atX, this.atZ)) { this.atX = this.oyuncuX; this.atZ = this.oyuncuZ; }
      }
    }
    this.parcacik("konfeti", this.oyuncuX, ZEMIN_Y + 0.8, this.oyuncuZ, 10);
  }

  // ---- olta --------------------------------------------------------------
  oltaAt(x: number, z: number) {
    this.oltaHedef = new THREE.Vector3(x, ZEMIN_Y - 0.12, z);
    this.oltaIsirdi = false;
    this.samandira.visible = this.oltaCizgi.visible = true;
    this.parcacik("su", x, ZEMIN_Y - 0.1, z, 6);
  }
  oltaIsir() { this.oltaIsirdi = true; if (this.oltaHedef) this.parcacik("su", this.oltaHedef.x, ZEMIN_Y - 0.1, this.oltaHedef.z, 10); }
  oltaTopla() {
    if (this.oltaHedef) this.parcacik("su", this.oltaHedef.x, ZEMIN_Y - 0.1, this.oltaHedef.z, 12);
    this.oltaHedef = null;
    this.samandira.visible = this.oltaCizgi.visible = false;
  }

  /** Dost Pıtırcığın şu anki gezinme merkezi (ara sahneden sonra oraya YÜRÜYEREK döner). */
  /** Ara sahneden sonra dönüş yeri: Pıtırcığın KENDİ durumuna göre (misafir misafir yerine; `pitirDonusMerkezi`). */
  pitirDonusYeri(id: PitirId, d: CiftlikDurum): { x: number; z: number } { const m = pitirDonusMerkezi(id, d, { senlik: this.senlik, icerde: this.icerde }); return this.isDisi(this.yakinYurunur(m.x, m.z), d); }
  /** Gezinme merkezi (şenlikte dostlar meydandaki halkada; dost günlük rotasında; misafir kendi yerinde). */
  private pitirMerkez(id: PitirId, dost: boolean, d?: CiftlikDurum): [number, number] {
    // 🌿 Merkez yürünmez bir yabanide (ör. Damla'nın sevdiği yer bir taş) ya da kopuk bir cepteyse en yakın yürünür kare:
    // Pıtırcık orada doğup takılmaz.
    const m = pitirGezinmeMerkezi(id, dost, { senlik: this.senlik, icerde: this.icerde, d });
    const p = this.isDisi(this.yakinYurunur(m.x, m.z), d);
    return [p.x, p.z];
  }
  /** 🧍 İş alanı karesi (çiftlik adasında; `isAlaniMi`): Pıtırcık burada DURMAZ, beklemez; üstünden yürüyerek geçebilir. */
  private isAlani(d: CiftlikDurum, x: number, z: number): boolean { return haritadaMi(x, z) && isAlaniMi(d, x, z); }
  /** Pıtırcığın durabileceği kare: yürünür ve iş alanı değil (`kisiDurusKaresi` bununla tarar). */
  private pitirDurabilir(d: CiftlikDurum, x: number, z: number): boolean { return this.gecilir(x + 0.5, z + 0.5) && !this.isAlani(d, x, z); }
  /** `isDisi` taramasının önbelleği (merkez her karede sorulur; tarama yalnız merkez ya da sonucu bozulunca yenilenir). */
  private isDisiOnbellek = new Map<string, { x: number; z: number }>();
  /** Nokta bir iş alanındaysa en yakın durulabilir kare (bakımsız çiftlikte geniş tarar; hiç yoksa kendisi). */
  private isDisi(p: { x: number; z: number }, d?: CiftlikDurum): { x: number; z: number } {
    if (!d || !this.isAlani(d, Math.floor(p.x), Math.floor(p.z))) return p;
    const a = `${p.x.toFixed(2)},${p.z.toFixed(2)}`, o = this.isDisiOnbellek.get(a);
    if (o && this.pitirDurabilir(d, Math.floor(o.x), Math.floor(o.z))) return o;
    const k = kisiDurusKaresi(p.x, p.z, (x, z) => this.pitirDurabilir(d, x, z), 10) ?? p;
    if (this.isDisiOnbellek.size > 64) this.isDisiOnbellek.clear();
    this.isDisiOnbellek.set(a, k);
    return k;
  }
  /**
   * 🧍 Gezinen Pıtırcığın yeni hedefi (kullanıcı, 15 Aralık 2026: *"sulamak istiyorum ama Pıtırcığa dokunuyorum … oraya
   * gitmezler"*). Merkezin çevresindeki kareler TARANIR (rastgele deneme yok): hedef hep DURULABİLİR (iş alanı değil);
   * oraya giden düz yolu iş alanına değmeyenler önce, yoksa öbürleri (tarlanın üstünden yürüyerek geçer, puf yok).
   * Hiçbiri yoksa ve Pıtırcık bir iş alanındaysa en yakın durulabilir kareye çıkar; değilse yerinde kalır.
   */
  private pitirHedefi(g: Gezgin, d: CiftlikDurum, cx: number, cz: number, r: number): [number, number] | null {
    const isAlani = (x: number, z: number) => this.isAlani(d, x, z);
    const temiz: Array<[number, number]> = [], gecen: Array<[number, number]> = [];
    for (let z = Math.floor(cz - r); z <= Math.floor(cz + r); z++) for (let x = Math.floor(cx - r); x <= Math.floor(cx + r); x++) {
      if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) > r + 0.5 || !haritadaMi(x, z) || !this.pitirDurabilir(d, x, z)) continue;
      (duzYolIsAlanindanGecerMi(g.x, g.z, x + 0.5, z + 0.5, isAlani) ? gecen : temiz).push([x + 0.5, z + 0.5]);
    }
    const liste = temiz.length ? temiz : gecen;
    if (liste.length) return liste[Math.floor(Math.random() * liste.length)];
    if (!isAlani(Math.floor(g.x), Math.floor(g.z))) return null;
    const k = kisiDurusKaresi(g.x, g.z, (x, z) => this.pitirDurabilir(d, x, z), 10);
    return k ? [k.x, k.z] : null;
  }

  /**
   * 🏗️ Binaları durumla eşitler (`dinamikYenile` çağırır): gezinme karelerini kurar; taşınan binanın hayvanlarını yeni
   * alana ışınlar; at ahırı taşındıysa (binilmemiş) at kapının önüne gider; bina çocuğun üstüne kurulduysa çocuk dışarı.
   */
  private binalarEsitle(d: CiftlikDurum) {
    this.binalar = d.binalar.map((b) => ({ ...b }));
    const gecer = (x: number, z: number) => yurunurMu(this.harita, this.engel, x, z);
    for (const tur of BINA_SIRASI) {
      const b = binaAl(d, tur), eski = this.binaAlanlari.get(tur);
      if (!b) { this.binaAlanlari.delete(tur); this.binaKapiNok.delete(tur); continue; }
      // 🌕 Kapı önü bir kez hesaplanır (gece hayvanları her karede buna yürür; kare başına nesne ve kapanış yok).
      const kp = binaKapiOnu(b), kt: [number, number] = [kp.x, kp.z];
      this.binaKapiNok.set(tur, { x: kp.x, z: kp.z, hedef: () => kt });
      const imza = `${b.x},${b.z},${b.yon ?? 0}`;   // çevrilen bina da taşınmış sayılır (gezinme alanı döndü)
      const kareler = binaGezinmeKareleri(b, gecer).map((k) => [k.x, k.z] as [number, number]);
      this.binaAlanlari.set(tur, { imza, kareler, set: new Set(kareler.map(([x, z]) => kix(x, z))) });
      if (eski?.imza === imza) continue;
      if (tur === "atAhiri") { if (!this.binis) { const p = atBekleYeri(b, gecer); this.atX = p.x; this.atZ = p.z; } continue; }
      for (const [id, g] of this.hayvanlar) {
        if (this.kacak.has(id) || this.hayvanIc.has(id) || HAYVAN_BINASI[g.tur] !== tur) continue;
        const [x, z] = this.binaKaresi(tur);
        g.x = g.hx = x; g.z = g.hz = z;
      }
      if (tur === "agil" && this.boz) { const [x, z] = this.binaKaresi("agil"); this.boz.x = this.boz.hx = x; this.boz.z = this.boz.hz = z; }
    }
    this.yapimEsitle(d, gecer);
    // Çocuk yeni kurulan (ya da taşınan) binanın yürünmez karesinde kaldıysa kapının önüne alınır (çiftlikteyken).
    const ox = Math.floor(this.oyuncuX), oz = Math.floor(this.oyuncuZ);
    if (haritadaMi(ox, oz) && this.engel.bina?.kapali.has(kix(ox, oz))) {
      const b = d.binalar.find((o) => { const t = binaBoyu(o.tur, o.kademe, o.yon); return ox >= o.x && ox < o.x + t.en && oz >= o.z && oz < o.z + t.boy; });
      // 🪵 Bahçe çitinin üstünde kaldı: bahçenin DIŞINA, girişin önüne alınır (bahçenin içine değil).
      const cb = b ? undefined : d.binalar.find((o) => binaCitKareleri(o).some((k) => k.x === ox && k.z === oz));
      if (b || cb) {
        const g = cb ? binaGirisOnu(cb) : null;
        const k = g ? { x: g.x + 0.5, z: g.z + 0.5 } : binaKapiNoktasi(b!, 1.1);
        const p = this.yakinYurunur(k.x, k.z);
        this.oyuncuX = p.x; this.oyuncuZ = p.z;
        this.parcacik("parilti", p.x, ZEMIN_Y + 0.8, p.z, 10);
      }
    }
  }
  /** Yapımı süren binanın iskelesinin ve işaretinin yüksekliği (kurulumda yarım duvar; büyütmede binanın tepesi). */
  private iskeleBoyu(b: BinaKaydi): number {
    if (binaKurulumda(b)) return b.tur === "agil" ? 1.5 : 2.2;
    if (b.tur === "agil") return 1.8;
    if (b.tur === "atAhiri") return 3.4;
    return b.kademe >= 2 ? 4.9 : 3.4;
  }
  /**
   * 🔨 İskele: binanın (büyütmede AYRILMIŞ yeni alanının) dört yanında, alanın hemen DIŞINDA kütük direkler (köşeler ve iki
   * blokta bir) ve iki sıra tahta kalas. Anıtı onaran ustanın iskelesiyle aynı dokular (`kutuk_yan`, `tahta`). Yürümeyi
   * değiştirmez (ince, haritada engel yok).
   */
  private iskeleCiz(b: BinaKaydi, opak: Tampon) {
    const t = binaBoyu(b.tur, binaYerKademesi(b), b.yon), Y = ZEMIN_Y, h = this.iskeleBoyu(b), p = 0.14;
    const x0 = b.x - p, z0 = b.z - p, x1 = b.x + t.en + p, z1 = b.z + t.boy + p;
    // 🚪 Kapının yüzünde, kapı karesinin hizasına düşen direk dikilmez (denetçi, 23 Kasım 2026: direk kapının ortasında
    // duruyordu). Kapı, iskelenin çizildiği kademenin kapısıdır.
    const on = yonOku(b.yon), kapi = binaKapisi(b.tur, b.x, b.z, binaYerKademesi(b), on);
    const arada = (c: number, k: number) => c > k - 0.05 && c < k + 1.05;
    const kapida = (x: number, z: number) =>
      on === 0 ? z === z1 && arada(x, kapi.x) : on === 2 ? z === z0 && arada(x, kapi.x) : on === 1 ? x === x1 && arada(z, kapi.z) : x === x0 && arada(z, kapi.z);
    const direk = (x: number, z: number) => { if (!kapida(x, z)) kutuEkle(opak, this.atlas, "kutuk_yan", x - 0.05, Y, z - 0.05, x + 0.05, Y + h, z + 0.05); };
    for (let i = 0; i <= t.en; i += 2) { const x = Math.min(x1, x0 + i + (i === t.en ? 2 * p : 0)); direk(x, z0); direk(x, z1); }
    if (t.en % 2) { direk(x1, z0); direk(x1, z1); }
    for (let j = 2; j < t.boy; j += 2) { direk(x0, z0 + j); direk(x1, z0 + j); }
    // Kapının yüzünde alt kalas yok (çocuk büyüyen binanın kapısından kalasın içinden geçmesin); üst kalas başın üstünde.
    for (const y of [h * 0.45, h - 0.12]) {
      const alt = y < h - 0.2;
      if (!(alt && on === 2)) kutuEkle(opak, this.atlas, "tahta", x0 - 0.06, Y + y, z0 - 0.06, x1 + 0.06, Y + y + 0.07, z0 + 0.06);
      if (!(alt && on === 0)) kutuEkle(opak, this.atlas, "tahta", x0 - 0.06, Y + y, z1 - 0.06, x1 + 0.06, Y + y + 0.07, z1 + 0.06);
      if (!(alt && on === 3)) kutuEkle(opak, this.atlas, "tahta", x0 - 0.06, Y + y, z0 - 0.06, x0 + 0.06, Y + y + 0.07, z1 + 0.06);
      if (!(alt && on === 1)) kutuEkle(opak, this.atlas, "tahta", x1 - 0.06, Y + y, z0 - 0.06, x1 + 0.06, Y + y + 0.07, z1 + 0.06);
    }
  }
  /**
   * 🔨 Yapımları eşitler (`binalarEsitle` çağırır): Çiftçi'nin gündüz duracağı yer (yapımı süren ilk bina) ve her yapımın
   * üstündeki "🔨 N" işareti (ikon + kalan gün; yazı yok). Yapım bitince işaret kalkar.
   */
  private yapimEsitle(d: CiftlikDurum, gecer: (x: number, z: number) => boolean) {
    this.ciftciIs = null;
    for (const tur of BINA_SIRASI) {
      const b = binaAl(d, tur);
      const eski = this.yapimIsaretleri.get(tur);
      if (!b?.yapim) {
        if (eski) { this.scene.remove(eski.sp); this.yapimIsaretleri.delete(tur); }
        continue;
      }
      if (!this.ciftciIs) this.ciftciIs = { ...binaUstaYeri(b, gecer), alet: "cekic" };
      const kalan = Math.max(1, binaYapimKalan(d, b)), t = binaBoyu(tur, binaYerKademesi(b), b.yon);
      const imza = `${kalan}`;
      let isaret = eski;
      if (!isaret || isaret.imza !== imza) {
        if (isaret) this.scene.remove(isaret.sp);
        const sp = this.tabelaSprite("🔨", imza, "#f57c00");
        sp.scale.set(1.7, 0.68, 1);
        this.scene.add(sp);
        isaret = { sp, imza };
        this.yapimIsaretleri.set(tur, isaret);
      }
      isaret.sp.position.set(b.x + t.en / 2, ZEMIN_Y + this.iskeleBoyu(b) + 0.9, b.z + t.boy / 2);
    }
    // 👷 Çok büyük engel işleri (`_ciftlikDevEngel.ts`): bina yapımı yoksa usta sıradaki ilk engelin yanında çalışır.
    // İşi süren her engelin üstünde "🔨 N" (bugün çalışılıyor; kalan gün) ya da "⏳" (sırada).
    const u = ustaninIsi(d);
    if (!this.ciftciIs && u?.tur === "engel") {
      const e = devEngelBul(u.id);
      // Yürünür, ana bölgeye bağlı, bina bahçesinin içinde ya da çitinin üstünde olmayan kare.
      const ustaGecer = (x: number, z: number) => gecer(x, z) && !binaBahcesindeMi(d.binalar, x, z);
      if (e) this.ciftciIs = { ...devEngelUstaYeri(e, ustaGecer, this.anaBolge ?? undefined), alet: DEV_ENGEL_TUR[e.tur].alet };
    }
    for (const [id, eski] of [...this.devIsaretleri]) if (!devEngelIslenirMi(d, id)) { this.scene.remove(eski.sp); this.devIsaretleri.delete(id); }
    for (const e of aktifDevEngeller(d)) {
      if (!devEngelIslenirMi(d, e.id)) continue;
      const calisiyor = devEngelCalisiliyorMu(d, e.id), imza = calisiyor ? `${Math.max(1, devEngelKalan(d, e.id))}` : "⏳";
      let isaret = this.devIsaretleri.get(e.id);
      if (!isaret || isaret.imza !== imza) {
        if (isaret) this.scene.remove(isaret.sp);
        const sp = calisiyor ? this.tabelaSprite("🔨", imza, "#f57c00") : this.tabelaSprite("⏳", "", "#0277bd");
        sp.scale.set(calisiyor ? 1.7 : 1.1, 0.68, 1);
        this.scene.add(sp);
        isaret = { sp, imza };
        this.devIsaretleri.set(e.id, isaret);
      }
      const o = devEngelOrtasi(e);
      isaret.sp.position.set(o.x, ZEMIN_Y + devEngelSimgeYuksek(e) + 0.9, o.z);
    }
  }
  /**
   * 🧑‍🌾 Çiftçi'nin karesi: yapım sürüyorsa GÜNDÜZ iskelenin önünde çekiçle vurur (vuruşta toz, `ciftciVurus` artar: oyun
   * yakınken sesi çalar); gece ya da yapım yoksa evin doğusundaki yerinde çocuğa döner, ara ara dirgeniyle saman atar.
   * Yer değişirken toz bulutu (yürüyerek değil: gün başında ve akşam bir kez).
   */
  private ciftciKare(dt: number, d: CiftlikDurum) {
    const is = this.ciftciIs && !hayvanIceride(d.saat) ? this.ciftciIs : null;
    // 🪚 İş yokken (ve gece) Marangoz çiftlikte YOK: köyde, atölyesinin orada.
    const hx = is ? is.x : CIFTCI_YOK, hz = is ? is.z : CIFTCI_YOK;
    this.ciftci.grup.visible = !!is;
    if (hx !== this.ciftciX || hz !== this.ciftciZ) {
      const gorunur = this.ciftlikte;
      if (gorunur && this.ciftciX !== CIFTCI_YOK) this.parcacik("toz", this.ciftciX, ZEMIN_Y + 0.6, this.ciftciZ, 8);
      this.ciftciX = hx; this.ciftciZ = hz;
      this.ciftci.grup.position.set(hx, ZEMIN_Y, hz);
      if (gorunur && is) this.parcacik("toz", hx, ZEMIN_Y + 0.6, hz, 8);
    }
    for (const { sp } of this.yapimIsaretleri.values()) sp.visible = this.ciftlikte;
    for (const { sp } of this.devIsaretleri.values()) sp.visible = this.ciftlikte;
    // Boşken ve iskelede çekiç; kayada balyoz; ağaçta, kökte balta.
    const alet = is?.alet ?? "cekic";
    for (const [ad, o] of Object.entries(this.ciftciAlet)) o.visible = ad === alet;
    this.ciftciIsTuru = is ? is.alet : null;
    if (is) {
      this.ciftci.grup.rotation.y = Math.atan2(is.bakX - hx, is.bakZ - hz);
      // Engel işinde ağır alet daha yavaş iner (balyoz 0,95 sn, balta 0,75 sn; çekiç 0,62 sn) ve 4-6 vuruşta bir soluklanır.
      if (this.ciftciDinlen > 0) { this.ciftciDinlen -= dt; this.karakterAnim(this.ciftci, dt, 0, -1); return; }
      const once = this.ciftciFaz;
      this.ciftciFaz = (this.ciftciFaz + dt / (is.alet === "balyoz" ? 0.95 : is.alet === "balta" ? 0.75 : 0.62)) % 1;
      if (once < 0.55 && this.ciftciFaz >= 0.55) {
        this.ciftciVurus++;
        if (is.alet !== "cekic" && Math.random() < 0.2) this.ciftciDinlen = 0.9 + Math.random() * 0.8;
        // Vuruşta: iskelede toz; kayada uçuşan taş parçaları ve toz; ağaçta, kökte talaş (kahverengi) ve toz.
        const yak = is.alet === "cekic" ? 0.25 : 0.42;
        const ox = hx + (is.bakX - hx) * yak, oz = hz + (is.bakZ - hz) * yak, oy = ZEMIN_Y + (is.alet === "cekic" ? 0.95 : 0.55);
        this.parcacik("toz", ox, oy, oz, 3);
        if (this.ciftlikte && is.alet === "balyoz") this.parcacik("tas", ox, oy, oz, 3);
        if (this.ciftlikte && is.alet === "balta") this.parcacik("toprak", ox, oy, oz, 3);
      }
      this.karakterAnim(this.ciftci, dt, 0, this.ciftciFaz);
    }
  }
  /**
   * 🏗️ Binanın blok dışı ekleri (bloklar `binaBloklari`, `dinamikYenile` çizer): kademe büyüdükçe dışı değişir (çocuk
   * parasının nereye gittiğini dışarıdan görür). ⚠️ Hepsi binanın kendi karelerinin üstünde ya da duvarına yapışık:
   * yürümeyi değiştirmez. Kademe 2: ikinci kat (kümes: merdivenli; ahır: samanlık) · ağılda su yalağı. Kademe 3: küçük
   * ama görünür bir süs (kümes: rüzgârgülü + çiçeklik; ahır: çatı kulesi + rüzgârgülü; ağıl: köşelerde bayrak).
   * 🧭 Hepsi binanın YEREL çerçevesinde yazılır (güneye bakan bina; `yerelAlan`/`yerelNokta`): çevrilen binada kapının
   * üstündeki kapak, merdiven, çiçeklik, açık yüzün direkleri kapıyla birlikte döner.
   */
  private binaEkleriCiz(b: BinaKaydi, opak: Tampon, kesik: Tampon, M3: ModelDunyasi, ms: Mevsim) {
    // 🔨 Yapım sürerken iskele (anıt onarımındaki düzen: kütük direkler + tahta kalaslar); kurulumda kademe ekleri yok.
    if (b.yapim) this.iskeleCiz(b, opak);
    if (binaKurulumda(b)) return;
    const t = binaBoyu(b.tur, b.kademe), Y = ZEMIN_Y, x0 = 0, z0 = 0, x1 = t.en, z1 = t.boy, cx = (x0 + x1) / 2;
    const ya = yonAcisi(yonOku(b.yon));
    /** Yerel kutu (u batıdan doğuya, v kuzeyden kapıya) → dünyadaki kutu. */
    const kutu = (tm: Tampon, doku: string, u0: number, y0: number, v0: number, u1: number, y1: number, v1: number) => {
      const a = yerelAlan(b, u0, v0, u1, v1);
      kutuEkle(tm, this.atlas, doku, a.x0, y0, a.z0, a.x1, y1, a.z1);
    };
    const koy = (s: Parameters<ModelDunyasi["koy"]>[0], u: number, y: number, v: number, aci: number, olcek: number, sal: number) => {
      const p = yerelNokta(b, u, v);
      M3.koy(s, p.x, y, p.z, aci + ya, olcek, sal);
    };
    const ruzgarGulu = (y: number) => {
      kutu(opak, "kutuk_yan", cx - 0.05, y, (z0 + z1) / 2 - 0.05, cx + 0.05, y + 1.1, (z0 + z1) / 2 + 0.05);
      kutu(opak, "tente_k", cx - 0.45, y + 0.85, (z0 + z1) / 2 - 0.04, cx + 0.45, y + 0.95, (z0 + z1) / 2 + 0.04);
      kutu(opak, "ev_sari", cx + 0.3, y + 0.75, (z0 + z1) / 2 - 0.05, cx + 0.5, y + 1.05, (z0 + z1) / 2 + 0.05);
    };
    if (b.tur === "kumes") {
      if (b.kademe >= 2) {
        kutu(opak, "tahta", x0 - 0.05, Y + 3, z0 - 0.05, x1 + 0.05, Y + 4, z1 + 0.05);
        kutu(opak, "cati", x0 - 0.2, Y + 4, z0 - 0.2, x1 + 0.2, Y + 4.3, z1 + 0.2);
        kutu(opak, "cati", x0 + 0.5, Y + 4.3, z0 + 0.4, x1 - 0.5, Y + 4.6, z1 - 0.4);
        kutu(opak, "kapi_ust", cx - 0.4, Y + 3.1, z1 + 0.05, cx + 0.4, Y + 3.85, z1 + 0.09);
        const lx = x0 + 0.2;
        for (const ox of [0, 0.4]) kutu(opak, "kutuk_yan", lx + ox, Y, z1 + 0.05, lx + ox + 0.06, Y + 3.1, z1 + 0.13);
        for (let r = 0; r < 6; r++) kutu(opak, "kutuk_yan", lx, Y + 0.35 + r * 0.48, z1 + 0.06, lx + 0.46, Y + 0.41 + r * 0.48, z1 + 0.12);
      }
      if (b.kademe >= 3) {
        ruzgarGulu(Y + 4.6);
        kutu(opak, "tente_k", x1 - 1.05, Y + 1.2, z1, x1 - 0.15, Y + 1.38, z1 + 0.22);
        kutu(kesik, yuzDokuAdi(BL.YAPRAK, 0, ms), x1 - 1.0, Y + 1.38, z1 + 0.02, x1 - 0.2, Y + 1.6, z1 + 0.2);
      }
      return;
    }
    if (b.tur === "ahir") {
      if (b.kademe >= 2) {
        kutu(opak, "ahir", x0 - 0.05, Y + 3, z0 - 0.05, x1 + 0.05, Y + 4, z1 + 0.05);
        kutu(opak, "cati_gri", x0 - 0.2, Y + 4, z0 - 0.2, x1 + 0.2, Y + 4.3, z1 + 0.2);
        kutu(opak, "cati_gri", x0 + 0.5, Y + 4.3, z0 + 0.3, x1 - 0.5, Y + 4.6, z1 - 0.3);
        kutu(opak, "saman_yan", cx - 0.45, Y + 3.1, z1 + 0.05, cx + 0.45, Y + 3.85, z1 + 0.09);
        koy(digerSablon("saman"), cx, Y + 3.05, z1 + 0.25, 0, 0.9, 0);
      }
      if (b.kademe >= 3) {
        const yk = b.kademe >= 2 ? Y + 4.6 : Y + 3;
        kutu(opak, "ahir", cx - 0.4, yk, (z0 + z1) / 2 - 0.4, cx + 0.4, yk + 0.7, (z0 + z1) / 2 + 0.4);
        kutu(opak, "kapi_ust", cx - 0.22, yk + 0.15, (z0 + z1) / 2 + 0.4, cx + 0.22, yk + 0.55, (z0 + z1) / 2 + 0.43);
        kutu(opak, "cati_gri", cx - 0.55, yk + 0.7, (z0 + z1) / 2 - 0.55, cx + 0.55, yk + 0.9, (z0 + z1) / 2 + 0.55);
        ruzgarGulu(yk + 0.9);
      }
      return;
    }
    if (b.tur === "atAhiri") {
      // Açık ön yüzün köşe direkleri (çatıyı taşır) + içeride yemlik rafı.
      for (const px of [x0 + 0.04, x1 - 0.2]) kutu(opak, "kutuk_yan", px, Y, z1 - 0.2, px + 0.16, Y + 2, z1 - 0.04);
      kutu(opak, "kutuk_yan", x0 + 0.2, Y + 1.1, z0 + 1.02, x1 - 0.2, Y + 1.25, z0 + 1.22);
      return;
    }
    // Ağıl: köşede saman balyası; kademe 2 su yalağı (batı çitinin dibinde); kademe 3 köşelerde bayrak.
    koy(digerSablon("saman"), x1 - 1.35, Y, z0 + 1.3, 0.3, 0.85, 0);
    if (b.kademe >= 2) {
      kutu(opak, "kutuk_yan", x0 + 1.05, Y, z0 + 1.35, x0 + 1.45, Y + 0.32, z1 - 1.35);
      kutu(opak, "ev_mavi", x0 + 1.1, Y + 0.32, z0 + 1.4, x0 + 1.4, Y + 0.34, z1 - 1.4);
    }
    if (b.kademe >= 3) {
      const renk = ["tente_k", "ev_sari", "ev_mavi", "tente_k"];
      [[x0 + 0.5, z0 + 0.5], [x1 - 0.5, z0 + 0.5], [x0 + 0.5, z1 - 0.5], [x1 - 0.5, z1 - 0.5]].forEach(([px, pz], i) => {
        kutu(opak, "kutuk_yan", px - 0.05, Y + 1, pz - 0.05, px + 0.05, Y + 1.9, pz + 0.05);
        kutu(opak, renk[i], px + 0.05, Y + 1.55, pz - 0.03, px + 0.45, Y + 1.85, pz + 0.03);
      });
    }
  }
  /**
   * 🌿 Çocuk çiftlikte yürünmez bir yabaninin (çalı, taş, kütük, kaya) karesindeyse en yakın yürünür kareye alınır:
   * açılış, ışınlama (deneme, uyku, köy/maden dönüşü) ya da taşınan binanın eski yerinde görünen yabani. Sıkışma yok.
   */
  yabanidenCikar(): boolean {
    if (!this.ciftlikte || this.sekme) return false;
    const ox = Math.floor(this.oyuncuX), oz = Math.floor(this.oyuncuZ);
    if (!haritadaMi(ox, oz) || !this.engel.yabani?.[kix(ox, oz)]) return false;
    const p = this.yakinYurunur(this.oyuncuX, this.oyuncuZ);
    if (p.x === this.oyuncuX && p.z === this.oyuncuZ) return false;
    this.oyuncuX = p.x; this.oyuncuZ = p.z;
    this.parcacik("parilti", p.x, ZEMIN_Y + 0.8, p.z, 6);
    return true;
  }
  /** Noktaya en yakın yürünür karenin ortası (nokta yürünürse kendisi; halka halka tarar). */
  /** 🌿 Başlangıçtan yürünerek ulaşılan kareler (`dinamikYenile` kurar): ışınlanan çocuk ve Pıtırcık kopuk cebe konmaz. */
  private anaBolge: Uint8Array | null = null;
  private readonly yakinOnb = new Map<string, { x: number; z: number }>();
  private yakinYurunur(x: number, z: number): { x: number; z: number } {
    const ana = this.anaBolge, fx = Math.floor(x), fz = Math.floor(z);
    if (this.gecilir(x, z) && (!ana || !haritadaMi(fx, fz) || ana[kix(fx, fz)])) return { x, z };
    const a = `${x},${z}`, hazir = this.yakinOnb.get(a);
    if (hazir) return hazir;
    // Gerçekten en yakın, ana bölgeye bağlı kare (`yakinYurunurKare`); yoksa en yakın yürünür kare; o da yoksa yerinde.
    const gecer = (kx: number, kz: number) => yurunurMu(this.harita, this.engel, kx, kz);
    const k = yakinYurunurKare(gecer, x, z, 8, ana ?? undefined) ?? yakinYurunurKare(gecer, x, z, 8);
    const p = k ? { x: k.x + 0.5, z: k.z + 0.5 } : { x, z };
    if (this.yakinOnb.size > 64) this.yakinOnb.clear();
    this.yakinOnb.set(a, p);
    return p;
  }
  /** Türün binasının gezinme alanından rastgele bir kare (dünya; kare ortası). Bina ya da kare yoksa evin önü. */
  private binaKaresi(tur: BinaTur): [number, number] {
    const a = this.binaAlanlari.get(tur);
    const k = a?.kareler[Math.floor(Math.random() * a.kareler.length)];
    if (k) return [k[0] + 0.5, k[1] + 0.5];
    const b = this.binalar.find((o) => o.tur === tur);
    const p = b ? binaKapiOnu(b) : this.yakinYurunur(NOKTALAR.kapi.x + 2.5, NOKTALAR.kapi.z + 2.5);
    return [p.x, p.z];
  }
  /** Hayvanın evinin gezinme karesi mi (kare indisleri). Binası yoksa evin önündeki birkaç kare. */
  private binaUygun(tur: BinaTur): (x: number, z: number) => boolean {
    const a = this.binaAlanlari.get(tur);
    if (a?.kareler.length) return (x, z) => a.set.has(kix(x, z));
    const [cx, cz] = this.binaKaresi(tur);
    return (x, z) => Math.abs(x + 0.5 - cx) < 1.5 && Math.abs(z + 0.5 - cz) < 1.5 && yurunurMu(this.harita, this.engel, x, z);
  }
  /** Ağıl (kurt devriyesi, yayla kapısı); yoksa null. */
  agilBinasi(): BinaKaydi | null { return this.binalar.find((b) => b.tur === "agil") ?? null; }

  /** Merkez çevresinde uygun kare; bulamazsa null (çağıran yerinde kalır). */
  private rastgeleKare(uygun: (x: number, z: number) => boolean, cx: number, cz: number, r = 4): [number, number] | null {
    for (let i = 0; i < 40; i++) {
      const x = Math.floor(cx + (Math.random() * 2 - 1) * r);
      const z = Math.floor(cz + (Math.random() * 2 - 1) * r);
      if (haritadaMi(x, z) && uygun(x, z)) return [x + 0.5, z + 0.5];
    }
    return null;
  }

  // ---- hareket ------------------------------------------------------------
  /** Oyuncu için yürünebilir mi (dünya koordinatı). */
  gecilir = (x: number, z: number) => yurunurMu(this.harita, this.engel, Math.floor(x), Math.floor(z));

  /** Çocuğun gövdesi bu noktada bir engele değer mi (geri sekme hedefi için). */
  carpisirMi(x: number, z: number) { return this.carpisir(x, z, 0.27); }
  private carpisir(x: number, z: number, r: number): boolean {
    // Evin içinde odanın kuralı (duvar + eşyalar); dışarıda adanın.
    if (this.icerde) return !evGovdeGecer(x - EV_ICI.x0, z - EV_ICI.z0, this.evDekor);
    if (this.magarada) return !this.magaraGovdeGecer(x - MAGARA.x0, z - MAGARA.z0, r);
    if (this.yaylada) return !this.yaylaGovdeGecer(x - YAYLA.x0, z - YAYLA.z0, r);
    if (this.labirentte) return !this.labirentGovdeGecer(x - LABIRENT.x0, z - LABIRENT.z0, r);
    if (this.ormanda) return !this.ormanGovdeGecer(x - ORMAN.x0, z - ORMAN.z0, r);
    if (this.koyde) return !this.koyGovdeGecer(x - KOY.x0, z - KOY.z0, r);
    if (this.golgede) return !this.golgeGovdeGecer(x - GOLGE.x0, z - GOLGE.z0, r);
    if (this.korude) return !this.koruGovdeGecer(x - KORU.x0, z - KORU.z0, r);
    if (this.bulmacada) return !this.bulmacaGovdeGecer(x - BULMACA.x0, z - BULMACA.z0, r);
    if (this.mercanda) return !this.mercanGovdeGecer(x - MERCAN.x0, z - MERCAN.z0, r);
    if (this.muzede) {
      const lx = x - MUZE.x0, lz = z - MUZE.z0, ad = this.hamamAdim;
      const icM = this.odaNesnesi();
      const gc = icM ? (a: number, b: number) => icNoktaGecer(icM, a, b) : this.muzeTur === "hamam" ? (a: number, b: number) => hamamNoktaGecer(a, b, ad) : muzeNoktaGecer;
      return !(gc(lx - r, lz - r) && gc(lx + r, lz - r) && gc(lx - r, lz + r) && gc(lx + r, lz + r));
    }
    // 🧑‍🌾 Çiftçi'nin içine yürünmez (ızgarada engel değil: yollar ve bekçiler değişmesin; yalnız çocuğun gövdesi).
    if (Math.hypot(x - this.ciftciX, z - this.ciftciZ) < r + 0.3) return true;
    // 🛤️ Köy yolunun ucunda çocuk haritanın kuzey kenarını geçip ekranın üst kenarından çıkar (`koyYoluTasmasi`).
    const g = (a: number, b: number) => (b < 0 ? koyYoluTasmasi(a, b) : this.gecilir(a, b));
    return !g(x - r, z - r) || !g(x + r, z - r) || !g(x - r, z + r) || !g(x + r, z + r);
  }

  // ---- 🏗️ Yerleştirme gölgesi (Çiftçi'den "Kur", Çiftçi ya da Marangoz'dan "Taşı") -------------------------------
  private binaGolge: THREE.Group | null = null;
  private binaGolgeImza = "";
  private binaGolgeTitre = 0;
  private binaGolgeMerkez: { x: number; z: number } | null = null;
  private binaGolgeMat: Record<"yesil" | "kirmizi" | "serit" | "temiz", THREE.MeshBasicMaterial> | null = null;
  private binaGolgeGeo: { kutu: THREE.BoxGeometry; taban: THREE.PlaneGeometry } | null = null;
  /**
   * Binanın gölgesi: bloklarının yarı saydam kopyası + tabanı; uygunsa YEŞİL, değilse KIRMIZI; kapının önündeki şerit
   * (hayvanların gezineceği yer) soluk. null gizler. Aynı yer ve renk ikinci kez kurulmaz. `kademe`: alanın kademesi
   * (`binaBoyu`; büyümüş ağıl taşınırken büyük gölge). `yon`: kapının yönü (↻ ile döner; bloklar, taban ve şerit onunla).
   * 🌿 Alanın (bina, şerit, çit, giriş) TEMİZLENECEK yabanisi (ot, çalı, taş, küçük kütük/kaya) beyaz bir sisle örtülür:
   * çocuk "bunlar gidecek" diye görür. Büyük/dev kütük ve kaya işaretlenmez (bina onları yalnız örter).
   */
  binaGolgesi(g: { tur: BinaTur; x: number; z: number; uygun: boolean; kademe?: number; yon?: BinaYon; yapi?: boolean } | null) {
    if (!g) { if (this.binaGolge) this.binaGolge.visible = false; this.binaGolgeImza = ""; return; }
    const imza = `${g.tur},${g.x},${g.z},${g.uygun},${g.kademe ?? 1},${g.yon ?? 0},${g.yapi ? 1 : 0}`;
    if (imza === this.binaGolgeImza && this.binaGolge?.visible) return;
    this.binaGolgeImza = imza;
    const gb = g.yapi ? { en: 2, boy: 2 } : binaBoyu(g.tur, g.kademe, g.yon);
    this.binaGolgeMerkez = { x: g.x + gb.en / 2, z: g.z + gb.boy / 2 };
    if (!this.binaGolgeMat) {
      const m = (renk: number, opacity: number) => new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity, depthWrite: false });
      this.binaGolgeMat = { yesil: m(0x3ddc6a, 0.42), kirmizi: m(0xff4d4d, 0.42), serit: m(0xffffff, 0.22), temiz: m(0xffffff, 0.62) };
      this.binaGolgeGeo = { kutu: new THREE.BoxGeometry(0.98, 0.98, 0.98), taban: new THREE.PlaneGeometry(0.96, 0.96) };
    }
    if (!this.binaGolge) { this.binaGolge = new THREE.Group(); this.binaGolge.renderOrder = 5; this.scene.add(this.binaGolge); }
    const grup = this.binaGolge, M = this.binaGolgeMat, G = this.binaGolgeGeo!;
    grup.clear();
    const mat = g.uygun ? M.yesil : M.kirmizi;
    if (g.yapi) {
      // 🪚 Küçük yapının gölgesi: 2×2 alçak kutu, önünde 2 karelik şerit; yabani kareleri kırmızı kutu.
      for (const k of yapiKareleri(g.x, g.z)) { const m = new THREE.Mesh(G.kutu, mat); m.position.set(k.x + 0.5, ZEMIN_Y + 0.5, k.z + 0.5); m.renderOrder = 5; grup.add(m); }
      for (const k of yapiOnKareleri(g.x, g.z)) if (haritadaMi(k.x, k.z)) {
        const p = new THREE.Mesh(G.taban, M.serit); p.rotation.x = -Math.PI / 2; p.position.set(k.x + 0.5, ZEMIN_Y + 0.04, k.z + 0.5); p.renderOrder = 5; grup.add(p);
        const ds = this.sonDurum;
        if (ds && yabaniSimdi(ds, k.x, k.z)) { const s = new THREE.Mesh(G.kutu, M.kirmizi); s.scale.set(0.86, 0.75, 0.86); s.position.set(k.x + 0.5, ZEMIN_Y + 0.37, k.z + 0.5); s.renderOrder = 6; grup.add(s); }
      }
      grup.position.set(0, 0, 0);
      grup.visible = true;
      return;
    }
    for (const [x, y, z] of binaBloklari(g)) { const k = new THREE.Mesh(G.kutu, mat); k.position.set(x + 0.5, y + 0.5, z + 0.5); k.renderOrder = 5; grup.add(k); }
    const taban = (x: number, z: number, m: THREE.MeshBasicMaterial) => {
      const p = new THREE.Mesh(G.taban, m); p.rotation.x = -Math.PI / 2; p.position.set(x + 0.5, ZEMIN_Y + 0.04, z + 0.5); p.renderOrder = 5; grup.add(p);
    };
    for (const k of binaKareleri(g.tur, g.x, g.z, g.kademe, g.yon)) taban(k.x, k.z, mat);
    for (const k of binaOnSeridi(g.tur, g.x, g.z, g.kademe, g.yon)) if (haritadaMi(k.x, k.z)) taban(k.x, k.z, M.serit);
    const d = this.sonDurum;
    if (d) for (const k of binaYerAlani({ tur: g.tur, x: g.x, z: g.z, kademe: g.kademe ?? 1, yon: g.yon ?? 0 })) {
      if (!haritadaMi(k.x, k.z)) continue;
      if (!yabaniSimdi(d, k.x, k.z)) continue;
      // 🌿 Yabaninin üstünde alçak KIRMIZI kutu (24 Kasım 2026): bina buraya konmaz, önce çocuk temizler (eskiden beyaz sis "bu gidecek").
      const s = new THREE.Mesh(G.kutu, M.kirmizi);
      s.scale.set(0.86, 0.75, 0.86);
      s.position.set(k.x + 0.5, ZEMIN_Y + s.scale.y / 2 * 0.98, k.z + 0.5);
      s.renderOrder = 6;
      grup.add(s);
    }
    grup.position.set(0, 0, 0);
    grup.visible = true;
  }
  /** Kırmızıyken "Kur"a basıldı: gölge kısa titrer. */
  binaGolgesiTitret() { this.binaGolgeTitre = 0.45; }
  private binaGolgesiKare(dt: number) {
    const g = this.binaGolge;
    if (!g?.visible) return;
    if (this.binaGolgeTitre > 0) {
      this.binaGolgeTitre = Math.max(0, this.binaGolgeTitre - dt);
      g.position.x = Math.sin(this.zaman * 70) * 0.14 * (this.binaGolgeTitre / 0.45);
    } else g.position.x = 0;
    // Hafif nabız: gölge yaşadığı belli olsun (yanıp sönme değil, yumuşak).
    if (this.binaGolgeMat) { const o = 0.36 + Math.sin(this.zaman * 3) * 0.07; this.binaGolgeMat.yesil.opacity = o; this.binaGolgeMat.kirmizi.opacity = o; }
  }

  /** 🔒 Asansör inişi gibi kısa animasyonlarda girdi kapalı (yürüme yok; oyun eylemi de keser). */
  girdiKilit = false;
  /** Oyuncuyu hız vektörüyle ilerletir (eksen eksen kayarak). */
  oyuncuIlerlet(vx: number, vz: number, dt: number) {
    // ⚠️ DURGUNKEN (soru/pencere açık) dt = 0 geliyor; eski hesap `hizOran`ı
    // dt'yle yaklaştırdığı için son koşma hızında DONUP kalıyordu ve karakter
    // soru kartının arkasında yerinde yürümeye devam ediyordu (kullanıcı bildirdi).
    if (dt <= 0) { this.hizOran = 0; return; }
    // 🛗 Asansör inişi sürerken (tur 65, `_ciftlikAsansor.ts`) çocuk yürümez.
    if (this.girdiKilit) { this.hizOran = 0; return; }
    if (this.sekme) {
      const k = this.sekme;
      k.t += dt;
      const u = Math.min(1, k.t / k.sure), e = k.yuru ? u : 1 - Math.pow(1 - u, 2);   // içeri yürüyüş düz hızla
      this.oyuncuX = k.fx + (k.tx - k.fx) * e; this.oyuncuZ = k.fz + (k.tz - k.fz) * e;
      this.hizOran = k.yuru && u < 1 ? 0.75 : 0;
      if (u >= 1) { if (k.sonra) this.gecisHazir = k.sonra; this.sekme = null; }
      return;
    }
    if (this.oturuyor) { if (Math.hypot(vx, vz) < 0.05) { this.hizOran = 0; return; } this.oturuyor = false; }
    // 🌿 Işınlanıp yabaninin üstüne düşen çocuk (deneme, uyku, dönüş) ilk adımda en yakın yürünür kareye alınır.
    this.yabanidenCikar();
    const R = 0.27;
    // ⚠️ SIKIŞAN ÇOCUK HER YÖNE YÜRÜYEBİLİR (kullanıcı ekran görüntüsüyle: "takılı
    // kaldı, samanlık yapınca"). Yapı yerinin ÜSTÜNDE durup "Yap"a basan çocuğun
    // etrafına duvar çıkıyordu; çarpışma kuralı hiçbir adıma izin vermediği için
    // oyun kilitleniyordu. Zaten bir engelin içindeyse kural onu tutmaz, çıkarır.
    const sikisti = this.carpisir(this.oyuncuX, this.oyuncuZ, R);
    const nx = this.oyuncuX + vx * dt;
    if (sikisti || !this.carpisir(nx, this.oyuncuZ, R)) this.oyuncuX = nx;
    const nz = this.oyuncuZ + vz * dt;
    if (sikisti || !this.carpisir(this.oyuncuX, nz, R)) this.oyuncuZ = nz;
    if (this.magarada) this.asansorHunisi(vx, vz, dt, R);
    const hiz = Math.hypot(vx, vz);
    if (hiz > 0.05) {
      const hedef = Math.atan2(vx, vz);
      let fark = hedef - this.yon;
      fark = Math.atan2(Math.sin(fark), Math.cos(fark));
      this.yon += fark * Math.min(1, dt * 14);
    }
    this.hizOran += (Math.min(1, hiz / 3.6) - this.hizOran) * Math.min(1, dt * 10);
  }

  /** Oyuncu engele gömüldüyse (ör. üstünde durduğu yere yapı kuruldu) verilen noktaya taşır. */
  disariTasi(x: number, z: number) {
    if (!this.carpisir(this.oyuncuX, this.oyuncuZ, 0.27)) return false;
    this.oyuncuX = x; this.oyuncuZ = z;
    this.parcacik("parilti", x, ZEMIN_Y + 0.8, z, 10);
    return true;
  }

  yuzunuDondur(x: number, z: number) {
    this.yon = Math.atan2(x - this.oyuncuX, z - this.oyuncuZ);
  }

  // 💪 Çekiş duruşu (`cekYeri`): ışınlanmak yerine kısa bir KAYMA (0.16 sn — yürütmek çekmeyi
  // geciktirirdi; kayarken basışlar sayılır), sonra her basışta gövde geriye yatar.
  private cekPoz: null | { ux: number; uz: number; x0: number; z0: number; x1: number; z1: number; t: number; nabiz: number } = null;
  cekDurusu(ux: number, uz: number, hx: number, hz: number) {
    this.cekPoz = { ux, uz, x0: this.oyuncuX, z0: this.oyuncuZ, x1: hx, z1: hz, t: 0, nabiz: 0 };
  }
  /** Bir çekiş: gövde geriye yatar, ürün çocuğa eğilir. */
  cekNabiz() { if (this.cekPoz) this.cekPoz.nabiz = 1; }
  cekDurusuBitir() {
    if (!this.cekPoz) return;
    this.cekPoz = null;
    this.oyuncu.govde.rotation.x = 0;
  }
  private cekPozKare(dt: number) {
    const p = this.cekPoz;
    if (!p) return;
    if (p.t < CEK_DURUS.kaySn) {
      p.t = Math.min(CEK_DURUS.kaySn, p.t + dt);
      const a = p.t / CEK_DURUS.kaySn, e = 1 - (1 - a) * (1 - a);        // yavaşlayarak otur
      this.oyuncuX = p.x0 + (p.x1 - p.x0) * e; this.oyuncuZ = p.z0 + (p.z1 - p.z0) * e;
      this.yuzunuDondur(p.ux, p.uz);
    }
    p.nabiz = Math.max(0, p.nabiz - dt * 3.2);
  }
  /** Yürüme canlandırmasının ÜSTÜNE: iki kol ürüne uzanır, gövde her çekişte geriye yatar. */
  private cekPozUygula() {
    const p = this.cekPoz;
    if (!p) return;
    const k = this.oyuncu, vur = Math.sin(p.nabiz * Math.PI);
    const kol = -(1.2 + vur * 0.3);
    if (k.kolSol) k.kolSol.rotation.x = kol;
    if (k.kolSag) k.kolSag.rotation.x = kol;
    k.govde.rotation.x = -(0.1 + vur * 0.3) * (0.4 + 0.6 * hareketKatsayisi());
  }

  eylemOynat(alet: keyof NonNullable<Karakter["aletler"]> | null) {
    this.eylemT = EYLEM_SURE_SN;
    this.eylemAlet = alet;
  }

  // ---- efektler -----------------------------------------------------------
  parcacik(tur: ParcacikTuru, x: number, y: number, z: number, n = 8) {
    const renk = P_RENK[tur];
    for (let i = 0; i < n; i++) {
      if (this.pListe.length >= P_AZAMI) this.pListe.shift();
      const a = Math.random() * Math.PI * 2, h = tur === "su" ? 0.6 : tur === "konfeti" ? 3.2 : tur === "toz" ? 0.25 : tur === "tas" ? 2.4 : tur === "bulut" ? 0.5 : 1.8;
      // Toz yerde yayılır (yavaş, kısa ömür); taş parçası iri ve ağır, biraz daha uzun kalır; bulut yavaş kabarır.
      const yay = tur === "toz" ? 0.35 : tur === "bulut" ? 0.7 : 1;
      const p: P = {
        x: x + (Math.random() - 0.5) * 0.4, y: y + Math.random() * 0.2, z: z + (Math.random() - 0.5) * 0.4,
        vx: Math.cos(a) * (0.6 + Math.random()) * yay, vy: h + Math.random() * (tur === "toz" ? 0.3 : 1.6), vz: Math.sin(a) * (0.6 + Math.random()) * yay,
        omur: 0, azami: tur === "toz" ? 0.35 + Math.random() * 0.2 : tur === "tas" ? 0.8 + Math.random() * 0.5 : tur === "bulut" ? 0.9 + Math.random() * 0.5 : 0.55 + Math.random() * 0.45,
        boy: tur === "parilti" ? 0.07 : tur === "toz" ? 0.07 + Math.random() * 0.04 : tur === "tas" ? 0.12 + Math.random() * 0.08 : tur === "bulut" ? 0.4 + Math.random() * 0.3 : 0.09 + Math.random() * 0.05,
        agirlik: tur === "parilti" ? -0.15 : tur === "konfeti" || tur === "tuy" ? 0.45 : tur === "toz" ? 0.15 : tur === "tas" ? 1.6 : tur === "bulut" ? 0.05 : 1,
        renk: new THREE.Color(renk[Math.floor(Math.random() * renk.length)]),
      };
      this.pListe.push(p);
    }
  }

  kalpUcur(x: number, y: number, z: number) {
    const k = this.kalpler.find((q) => !q.s.visible) ?? this.kalpler[0];
    k.s.visible = true; k.t = 0;
    k.s.position.set(x + (Math.random() - 0.5) * 0.3, y, z);
    k.s.userData.y0 = y;
  }

  private hedefTaban = 0.12;
  /**
   * Hedef çerçevesi. `ustte`: kutu zeminin ÜSTÜNDEKİ bloğu sarar (madendeki kaya); yoksa zemin
   * bloğunu (tarla karesi). `renk`: karanlık madende siyah çizgi görünmez → beyaz; soru açıkken sarı.
   */
  hedefGoster(x: number | null, z?: number, ustte = false, renk = 0x1b1b1b, durum: HedefDurum = "hazir", en = 1, boy = 1) {
    const v = x !== null && z !== undefined;
    this.hedefCizgi.visible = this.hedefUst.visible = v;
    if (v) {
      const y = ustte ? 1 : 0;
      // 🪨 `en` × `boy`: çok kareli hedef (çok büyük engel) — çerçeve hepsini sarar.
      this.hedefCizgi.position.set(x + en / 2, ZEMIN_Y - 0.5 + y, z + boy / 2);
      this.hedefUst.position.set(x + en / 2, ZEMIN_Y + 0.015 + y, z + boy / 2);
      this.hedefCizgi.scale.set(en, 1, boy);
      this.hedefUst.scale.set(en, boy, 1);
      // 🎯 İş yapılamıyorsa (tohum/su yok, tarla dolu, kilit) çerçeve KESİK ve soluk; büyüyen ekinde soluk (tur 60).
      const kesik = durum === "eksik";
      if (this.hedefCizgi.material !== (kesik ? this.hedefKesikMat : this.hedefDuz)) this.hedefCizgi.material = kesik ? this.hedefKesikMat : this.hedefDuz;
      const m = this.hedefDuz;
      if (m.color.getHex() !== renk) m.color.setHex(renk);
      this.hedefCizgiTaban = kesik ? 0.6 : durum === "bekle" ? 0.4 : renk === 0x1b1b1b ? 0.8 : 1;
      m.opacity = this.hedefKesikMat.opacity = this.hedefCizgiTaban;
      this.hedefDurum = durum;
      // Çizgi 1 piksel: karanlık madende tek başına seçilmiyor (ekran görüntüsüyle görüldü) →
      // kayanın ÜST YÜZÜ de çerçevenin renginde, daha güçlü yanıp söner.
      (this.hedefUst.material as THREE.MeshBasicMaterial).color.setHex(ustte ? renk : 0xffffff);
      this.hedefTaban = ustte ? 0.42 : durum === "hazir" ? 0.12 : 0.06;
    }
  }
  private hedefCizgiTaban = 0.8;
  private hedefDurum: HedefDurum = "hazir";
  /**
   * 🚶 Çocuk yürürken çerçeve ve simge GİZLİ (tur 64; önce soluktu), durduktan ≈0,3 sn sonra yumuşakça belirir
   * (`hedefNetAdim`). Madende hep 1 (oradaki düzen değişmez).
   */
  private hedefNet = 1;
  private hedefDurma = 1;
  private hedefSonX = 0;
  private hedefSonZ = 0;
  /** 🎯 Hedefin üstündeki küçük iş simgesi (tek sprite; simge+durum başına bir doku). */
  private hedefSimgeSp: THREE.Sprite | null = null;
  private hedefSimgeMat = new Map<string, THREE.SpriteMaterial>();
  private hedefSimgeYer = new THREE.Vector3();
  private hedefSimgeAlfa = 1;
  /**
   * 🎯 HEDEF ÖNİZLEME SİMGESİ (tur 60; madendeki sağ üst rozetin dünyadaki karşılığı): çerçevenin üstünde küçük
   * yuvarlak içinde işin simgesi (çapa, su, tohum, balta, el…). `eksik`: gri, kesik kenarlı, simge soluk ve
   * (kilit dışında) çizik: NEYİN eksik olduğunu gösterir (boş tohum, boş kova). `bekle`: soluk. Yazı yok.
   */
  hedefSimge(h: { ikon: string; durum: HedefDurum; x: number; y: number; z: number } | null) {
    // 🪧 Kartlı soruda simge yok: seçili kartın tam üstüne düşüp harfin noktasını örtüyordu (seçimi kartın büyümesi ve halkası gösterir).
    if (!h || this.kartliSoruVar()) { if (this.hedefSimgeSp) this.hedefSimgeSp.visible = false; return; }
    const anahtar = `${h.durum}:${h.ikon}`;
    let mat = this.hedefSimgeMat.get(anahtar);
    if (!mat) {
      const c = document.createElement("canvas"); c.width = 96; c.height = 96;
      const g = c.getContext("2d");
      if (g) {
        const eksik = h.durum === "eksik";
        g.beginPath(); g.arc(48, 48, 40, 0, Math.PI * 2);
        g.fillStyle = eksik ? "rgba(70,70,78,0.72)" : "rgba(255,255,255,0.92)"; g.fill();
        g.lineWidth = 5; g.strokeStyle = eksik ? "rgba(255,255,255,0.9)" : "rgba(60,45,30,0.55)";
        if (eksik) g.setLineDash([10, 8]);
        g.stroke(); g.setLineDash([]);
        g.textAlign = "center"; g.textBaseline = "middle"; g.font = "50px sans-serif";
        g.globalAlpha = eksik ? 0.6 : 1;
        // 🥈 / 🥇 (tur 61): hangi kademe aletin gerektiği; aletin simgesi ortada, madalya sağ altta küçük ve net.
        const madalya = /🥈|🥇/u.exec(h.ikon)?.[0];
        g.fillText(madalya ? h.ikon.replace(madalya, "") : h.ikon, 48, 52);
        g.globalAlpha = 1;
        if (eksik && h.ikon !== "🔒") {
          g.strokeStyle = "rgba(255,120,110,0.95)"; g.lineWidth = 7; g.lineCap = "round";
          g.beginPath(); g.moveTo(24, 72); g.lineTo(72, 24); g.stroke();
        }
        if (madalya) { g.font = "34px sans-serif"; g.fillText(madalya, 72, 74); }
      }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      mat = new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, fog: false, transparent: true });
      this.hedefSimgeMat.set(anahtar, mat);
    }
    if (!this.hedefSimgeSp) {
      this.hedefSimgeSp = new THREE.Sprite(mat);
      this.hedefSimgeSp.renderOrder = 21;
      this.hedefSimgeSp.scale.set(0.5, 0.5, 1);
      this.hedefSimgeSp.position.set(h.x, h.y, h.z);
      this.scene.add(this.hedefSimgeSp);
    }
    const sp = this.hedefSimgeSp;
    // Başka bir hedefe ATLADIYSA (uzak) hemen oraya; yakındaysa karede yumuşakça kayar (`hedefKare`).
    if (!sp.visible || Math.hypot(sp.position.x - h.x, sp.position.z - h.z) > 2.5) sp.position.set(h.x, h.y, h.z);
    sp.material = mat;
    sp.visible = true;
    this.hedefSimgeYer.set(h.x, h.y, h.z);
    this.hedefSimgeAlfa = h.durum === "bekle" ? 0.65 : 1;
  }
  private hedefAlan = 0;
  /** Bulunulan alanın ucuz kimliği (bit maskesi): değişince hedef simgesi hemen gizlenir. */
  private alanAnahtari(): number {
    return (this.koyde ? 1 : 0) | (this.icerde ? 2 : 0) | (this.magarada ? 4 : 0) | (this.muzede ? 8 : 0) | (this.ormanda ? 16 : 0)
      | (this.yaylada ? 32 : 0) | (this.mercanda ? 64 : 0) | (this.golgede ? 128 : 0) | (this.korude ? 256 : 0) | (this.bulmacada ? 512 : 0) | (this.labirentte ? 1024 : 0);
  }
  /** Simge ve çerçeve: yürürken gizli, durunca belirir; simge hedefin yerine yumuşak kayar ve hafifçe süzülür. */
  private hedefKare(dt: number, t: number) {
    const hx = this.oyuncuX, hz = this.oyuncuZ;
    const yurur = hedefYururMu(Math.hypot(hx - this.hedefSonX, hz - this.hedefSonZ), dt);
    this.hedefSonX = hx; this.hedefSonZ = hz;
    const hn = hedefNetAdim(this.hedefNet, this.hedefDurma, yurur, dt);
    this.hedefNet = hn.net; this.hedefDurma = hn.durma;
    const net = this.magarada ? 1 : this.hedefNet;
    // Alan değişince (köy, ev, maden, iç mekân…) eski alanın simgesi AYNI karede gizlenir (HUD tikini beklemez).
    const alan = this.alanAnahtari();
    if (alan !== this.hedefAlan) { this.hedefAlan = alan; if (this.hedefSimgeSp) this.hedefSimgeSp.visible = false; }
    if (this.hedefSimgeSp && this.kartliSoruVar()) this.hedefSimgeSp.visible = false;   // soru iki HUD tikinin arasında açılmış olabilir
    if (this.hedefCizgi.visible) {
      const o = this.hedefCizgiTaban * net;
      this.hedefDuz.opacity = this.hedefKesikMat.opacity = o;
    }
    const sp = this.hedefSimgeSp;
    if (sp?.visible) {
      const k = Math.min(1, dt * 12);
      sp.position.x += (this.hedefSimgeYer.x - sp.position.x) * k;
      sp.position.z += (this.hedefSimgeYer.z - sp.position.z) * k;
      sp.position.y = this.hedefSimgeYer.y + (this.hedefDurum === "hazir" && net > 0.9 ? Math.sin(t * 3) * 0.04 : 0);
      sp.material.opacity = this.hedefSimgeAlfa * net;
      // Telefonda (390 px) bir blok ≈ 26 px: 0,75 blok ≈ 20 px, dokunma düğmesinden küçük ama seçilir.
      const b = 0.62 + 0.13 * net;
      sp.scale.set(b, b, 1);
    }
    return net;
  }

  /**
   * 🧭 KENAR OKU (`docs/ciftlik-ana-plan.md` §9.1: "ekran dışındaki önemli şey kenar okuyla gösterilir —
   * bulunmuş merdiven"). Büyük katta hedef ekran dışındaysa aynı zıplayan ok ekranın kenarına iner ve
   * hedefe döner. Hedef ekrandaysa `false` (ok her zamanki gibi hedefin üstünde).
   */
  /** Kenar okunun BİNMEYECEĞİ HUD kutuları (tuvale göre CSS pikseli): joystick halkası, eylem ve alet düğmeleri. */
  private okYasak: ReadonlyArray<{ x0: number; y0: number; x1: number; y1: number }> = [];
  /** Soru kartları açıkken kenar oku gizlenir (çocuğun gözü kartlarda kalsın). */
  private okKenarGizli = false;
  /** 🧭 Madenin dışında da kenar oku (tur 60: çözüm oku dükkânı ekran dışındayken de göstersin). Oyun her HUD tikinde verir. */
  okKenarDisarida = false;
  /** Oyun HUD tikinde verir: kenar okunun kaçınacağı kutular + soru açık mı. */
  okKenarAyarla(yasak: ReadonlyArray<{ x0: number; y0: number; x1: number; y1: number }>, gizli: boolean) {
    this.okYasak = yasak;
    this.okKenarGizli = gizli;
  }
  private okKenarda(t: number): boolean {
    const h = this.okHedef!;
    const v = this._v.set(h.x, h.y, h.z).project(this.camera);
    const arkada = v.z > 1;
    if (!arkada && Math.abs(v.x) < 0.9 && v.y > -0.9 && v.y < 0.82) return false;
    // Ekran merkezinden hedefe doğru; HUD'a (üstte görev/kalp, altta joystick ve düğmeler) binmesin diye
    // yatayda 0,78, yukarıda 0,58, aşağıda 0,5 içeride kesilir.
    let dx = v.x, dy = v.y;
    if (arkada) { dx = -dx; dy = -dy; }
    const hx = dx, hy = dy;   // hedefin yönü (`_v` aşağıda yeniden kullanılır)
    const a = this.camera.aspect;
    const k = Math.min(0.78 / Math.max(1e-4, Math.abs(dx)), (dy > 0 ? 0.58 : 0.5) / Math.max(1e-4, Math.abs(dy)));
    let nx = dx * k, ny = dy * k;
    // HUD kutusuna (joystick halkası, eylem düğmesi) düşerse kutunun dışına, ekranın içine doğru en kısa yoldan itilir.
    if (this.okYasak.length) {
      const el = this.renderer.domElement, W = el.clientWidth, H = el.clientHeight, PAY = 44;
      let px = (nx + 1) / 2 * W, py = (1 - ny) / 2 * H;
      for (let tur = 0; tur < 2; tur++) for (const b of this.okYasak) {
        const x0 = b.x0 - PAY, x1 = b.x1 + PAY, y0 = b.y0 - PAY, y1 = b.y1 + PAY;
        if (px <= x0 || px >= x1 || py <= y0 || py >= y1) continue;
        const solda = (b.x0 + b.x1) / 2 < W / 2, ustte = (b.y0 + b.y1) / 2 < H / 2;
        const yx = solda ? x1 : x0, yy = ustte ? y1 : y0;
        if (Math.abs(yy - py) <= Math.abs(yx - px)) py = yy; else px = yx;
      }
      nx = px / W * 2 - 1; ny = 1 - py / H * 2;
    }
    // Ekran noktasını oyuncunun bel hizasındaki yatay düzleme indir.
    const r = this._v.set(nx, ny, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    const y0 = ZEMIN_Y + 1.3;
    if (Math.abs(r.y) < 1e-4) return false;
    const u = (y0 - this.camera.position.y) / r.y;
    if (u <= 0) return false;
    this.ok.position.set(this.camera.position.x + r.x * u, y0, this.camera.position.z + r.z * u);
    // Ok dokusu AŞAĞI bakar: ekranda hedefe dönsün (sprite dönüşü saat yönünün tersine); zıplamak yerine nabız.
    // İtildiyse yön oktan hedefe yeniden ölçülür (arkadaki hedefte merkezden).
    const rx = arkada ? hx : hx - nx, ry = arkada ? hy : hy - ny;
    (this.ok.material as THREE.SpriteMaterial).rotation = Math.atan2(rx * a, -ry);
    const nab = 0.95 + Math.abs(Math.sin(t * 3.2)) * 0.12;
    this.ok.scale.set(nab, nab, 1);
    return true;
  }

  /**
   * Oku göster. `simge` (tur 65): okun yanında hedefin küçük simgesi (dükkân 🛒, gölet 💧, ev 🛏️); simgeli ok
   * ÇÖZÜM okudur: zıplamaz, yerinde hafifçe süzülür (kendi kendine yeniden belirip kaybolmaz). Kenar okunda da simge
   * okun ekran içine bakan yanında durur.
   */
  okGoster(x: number | null, y = 0, z = 0, simge: string | null = null) {
    this.okHedef = x === null ? null : new THREE.Vector3(x, y, z);
    this.ok.visible = !!this.okHedef && !this.kartliSoruVar();
    this.okSimge = this.okHedef ? simge : null;
    if (this.okSimge) {
      let mat = this.okSimgeMat.get(this.okSimge);
      if (!mat) {
        const c = document.createElement("canvas"); c.width = 96; c.height = 96;
        const g = c.getContext("2d");
        if (g) {
          g.beginPath(); g.arc(48, 48, 42, 0, Math.PI * 2);
          g.fillStyle = "rgba(255,255,255,0.95)"; g.fill();
          g.lineWidth = 6; g.strokeStyle = "rgba(255,196,40,0.98)"; g.stroke();
          g.textAlign = "center"; g.textBaseline = "middle"; g.font = "52px sans-serif";
          g.fillText(this.okSimge, 48, 53);
        }
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
        mat = new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, fog: false, transparent: true });
        this.okSimgeMat.set(this.okSimge, mat);
      }
      if (!this.okSimgeSp) {
        this.okSimgeSp = new THREE.Sprite(mat);
        this.okSimgeSp.renderOrder = 22;
        this.okSimgeSp.scale.set(1, 1, 1);
        this.scene.add(this.okSimgeSp);
      }
      this.okSimgeSp.material = mat;
    }
    if (this.okSimgeSp) this.okSimgeSp.visible = !!this.okSimge;
  }
  /** Okun yanındaki hedef simgesi (tur 65); null = yok. */
  private okSimge: string | null = null;
  private okSimgeSp: THREE.Sprite | null = null;
  private okSimgeMat = new Map<string, THREE.SpriteMaterial>();
  /** Test ve görsel denetim için: okun hedefi ve simgesi (kenarda mı). */
  okDurumu(): { hedef: [number, number, number]; simge: string | null; gorunur: boolean } | null {
    const h = this.okHedef;
    return h ? { hedef: [h.x, h.y, h.z], simge: this.okSimge, gorunur: this.ok.visible } : null;
  }

  /** Dünya noktasının ekran (CSS piksel) konumu. */
  ekranKonumu(x: number, y: number, z: number): { x: number; y: number; gorunur: boolean } {
    const v = this._v.set(x, y, z).project(this.camera);
    const el = this.renderer.domElement;
    return { x: (v.x + 1) / 2 * el.clientWidth, y: (1 - v.y) / 2 * el.clientHeight, gorunur: v.z < 1 };
  }

  /** Dokunulan zemin karesi. */
  dokunusKaresi(cx: number, cy: number): { x: number; z: number } | null {
    const el = this.renderer.domElement;
    const r = el.getBoundingClientRect();
    const nd = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(nd, this.camera);
    const t = (ZEMIN_Y - ray.ray.origin.y) / ray.ray.direction.y;
    if (!(t > 0)) return null;
    const p = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
    return { x: Math.floor(p.x), z: Math.floor(p.z) };
  }

  /** Dokunulan zemin noktası (kesirli — evin içinde doğrudan yürümek için). */
  dokunusNoktasi(cx: number, cy: number): { x: number; z: number } | null {
    const r = this.renderer.domElement.getBoundingClientRect();
    const nd = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(nd, this.camera);
    const t = (ZEMIN_Y - ray.ray.origin.y) / ray.ray.direction.y;
    if (!(t > 0)) return null;
    const p = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
    return { x: p.x, z: p.z };
  }

  /** Etkileşilebilen hareketli varlıkların konumları. */
  varliklar(): Varlik[] {
    const out: Varlik[] = [];
    for (const [id, g] of this.pitirler) if (g.kar.grup.visible) out.push({ tur: "pitir", id, x: g.x, z: g.z });
    // 🌕 İçerideki hayvan yalnız kendi odasında, dışarıdaki yalnız odanın dışında hedeflenir (`hayvanHedeflenir`).
    const oda = this.binaOdasindaMi();
    for (const [id, g] of this.hayvanlar) if (hayvanHedeflenir(this.hayvanIc.get(id) ?? "dis", oda)) out.push({ tur: "hayvan", id: String(id), x: g.x, z: g.z });
    if (this.evcilG) out.push({ tur: "evcil", id: this.evcilG.tur, x: this.evcilG.x, z: this.evcilG.z });
    // 🐎 Gece at ahırındaki at dışarıda gizli; odasında sevilir.
    if (this.atKar && !this.binis && this.atKar.grup.visible) out.push({ tur: "at", id: "at", x: this.atKar.grup.position.x, z: this.atKar.grup.position.z });
    return out;
  }

  /** Pıtırcık bir şeye sevinsin: zıplasın. */
  pitirSevin(id: PitirId) {
    const g = this.pitirler.get(id);
    if (g) { g.ziplama = 1; g.bekle = Math.max(g.bekle, 1.2); }
  }
  /** Dost olunca yeni evinin önüne "puf" diye taşınır (yürüyerek gölet arkasında takılmasın). */
  pitirMerkezeDon(d: CiftlikDurum, id: PitirId) {
    const g = this.pitirler.get(id);
    if (!g) return;
    const [x, z] = this.pitirMerkez(id, d.pitir[id].durum === "dost");
    this.parcacik("konfeti", g.x, ZEMIN_Y + 0.5, g.z, 14);
    g.x = g.hx = x; g.z = g.hz = z; g.bekle = 1.5;
  }

  // ---- hareketli 3B eşyalar ---------------------------------------------------
  private _esyaM = new THREE.Matrix4();
  private _esyaQ = new THREE.Quaternion();
  private _esyaE = new THREE.Euler();
  private _esyaListe = new Map<string, Array<[number, number, number, number, number]>>();
  /** Tür başına InstancedMesh; yetmezse büyütülür. */
  private esya(tur: DigerSablon, gerek: number): THREE.InstancedMesh {
    let m = this.esyalar.get(tur);
    if (m && m.instanceMatrix.count >= gerek) return m;
    const geo = m ? m.geometry : sablonGeo(digerSablon(tur));
    if (m) { this.scene.remove(m); m.dispose(); }
    m = new THREE.InstancedMesh(geo, this.esyaMat, Math.max(8, gerek * 2));
    m.frustumCulled = false;
    this.scene.add(m);
    this.esyalar.set(tur, m);
    return m;
  }
  /**
   * Her kare: hayvanın HAZIR ürünü başının üstünde (3B yumurta · süt şişesi · yün
   * yumağı) yavaşça döner; şenlik avının saklı şeyleri döner ve zıplar. Dönmek
   * 3B'yi ele verir (yassı resim dönünce kâğıt gibi incelir).
   */
  private esyalariCiz(d: CiftlikDurum) {
    const z = this.zaman;
    const L = this._esyaListe;
    for (const v of L.values()) v.length = 0;
    const koy = (tur: string, x: number, y: number, zz: number, donus: number, olcek = 1) => {
      let a = L.get(tur);
      if (!a) { a = []; L.set(tur, a); }
      a.push([x, y, zz, donus, olcek]);
    };
    for (const h of d.hayvanlar) {
      // 💗 Bugün sevilmemiş ve ürünü olmayan hayvanın üstünde küçük kalp atar (ürün varsa önce o toplanır).
      const gs = this.hayvanlar.get(h.id);
      const ister = !!gs && gs.kar.grup.visible && !h.urunHazir && !this.hazirGoster.has(h.id) && h.sevGun !== d.gun;
      let sv = this.sevIsaretleri.get(h.id);
      if (ister && gs) {
        if (!sv) { sv = new THREE.Sprite(this.sevMat); this.scene.add(sv); this.sevIsaretleri.set(h.id, sv); }
        const at = 1 + Math.max(0, Math.sin(z * 4 + h.id)) ** 6 * 0.25;      // kalp atışı
        sv.scale.set(0.34 * at, 0.34 * at, 1);
        sv.position.set(gs.x, basUstuY({ tabanY: gs.kar.grup.position.y, tepe: gs.kar.tepe ?? gs.kar.boy, olcek: gs.kar.grup.scale.y, govdeY: gs.kar.govde.position.y, govdeOlcek: gs.kar.govde.scale.y, ust: BAS_ISARET_PAY + 0.17 * at }), gs.z);
        sv.visible = true;
      } else if (sv) sv.visible = false;
      if (!h.urunHazir && !this.hazirGoster.has(h.id)) continue;
      const g = this.hayvanlar.get(h.id);
      if (!g || !g.kar.grup.visible) continue;
      const uy = basUstuY({ tabanY: g.kar.grup.position.y, tepe: g.kar.tepe ?? g.kar.boy, olcek: g.kar.grup.scale.y, govdeY: g.kar.govde.position.y, govdeOlcek: g.kar.govde.scale.y, ust: BAS_ISARET_PAY + 0.2, salinim: (1 + Math.sin(z * 3 + h.id)) * 0.06 });
      // Ambardan saman yiyen (tok) hayvanın üstünde İKİ ürün: çocuk "iki tane" verdiğini görür.
      if (h.tok) for (const ox of [-0.22, 0.22]) koy(HAYVANLAR[h.tur].urun, g.x + ox, uy, g.z + 0.15, z * 1.6 + h.id + ox, ESYA_OLCEK.urun * 0.85);
      else koy(HAYVANLAR[h.tur].urun, g.x, uy, g.z + 0.15, z * 1.6 + h.id, ESYA_OLCEK.urun);
    }
    this.avYerleri.forEach((a, i) => {
      if (this.avBulunan.has(i)) return;
      koy(`av${this.avMevsim}`, a.x + 0.5, ZEMIN_Y + 0.55 + Math.abs(Math.sin(z * 2 + i)) * 0.22, a.z + 0.5, z * 1.3 + i, ESYA_OLCEK.av);
    });
    this.kesifler.forEach((k, i) => {
      if (this.kesifBulunan.has(i)) return;
      // Hafif zıplar + döner: çimenin arasında "beni al" der.
      // ⚠️ İRİ: ilk denemede (1.7-2.2) çimenin arasında seçilmiyordu; çocuk uzaktan görmeli.
      const ol = k.sablon === "mantarK" || k.sablon === "kestane" ? 2.7 : k.sablon === "cicekK" ? 2.5 : ESYA_OLCEK.av * 1.3;
      const yer = k.sablon === "cicekK" || k.sablon === "mantarK" || k.sablon === "kestane";
      koy(k.sablon, k.x + 0.5, ZEMIN_Y + (yer ? 0.02 + Math.abs(Math.sin(z * 2.2 + i)) * 0.12 : 0.5 + Math.abs(Math.sin(z * 2 + i)) * 0.2), k.z + 0.5, yer ? Math.sin(z + i) * 0.4 : z * 1.3 + i, ol);
    });
    if (this.hazine) koy("kazi", this.hazine.x + 0.5, ZEMIN_Y + 0.01, this.hazine.z + 0.5, 0, 2.2 + Math.sin(z * 3) * 0.08);
    for (const [tur, m] of this.esyalar) if (!L.get(tur)?.length) m.count = 0;
    for (const [tur, a] of L) {
      if (!a.length) continue;
      const m = this.esya(tur as DigerSablon, a.length);
      a.forEach(([x, y, zz, donus, olcek], i) => {
        this._esyaQ.setFromEuler(this._esyaE.set(0.25, donus, 0));
        this._esyaM.compose(this._v.set(x, y, zz), this._esyaQ, this._s.set(olcek, olcek, olcek));
        m.setMatrixAt(i, this._esyaM);
      });
      m.count = a.length;
      m.instanceMatrix.needsUpdate = true;
    }
  }

  /** Şenlik sabahı dost Pıtırcıklar "puf" diye meydanda toplanır (yolda yürümesinler). */
  senlikToplan(d: CiftlikDurum) {
    if (!senlikMi(d.gun)) return;
    this.senlik = true;
    for (const [id, g] of this.pitirler) {
      if (d.pitir[id].durum !== "dost" || g.kilit) continue;
      const [x, z] = this.pitirMerkez(id, true);
      this.parcacik("konfeti", x, ZEMIN_Y + 0.6, z, 8);
      g.x = g.hx = x; g.z = g.hz = z; g.bekle = 0.8;
    }
  }

  /** Günün keşifleri (boş: yok) ve ✖ hazine (null: kazıldı ya da yok). */
  kesifAyarla(kesifler: Array<{ x: number; z: number; sablon: DigerSablon }>, bulunan: readonly number[], hazine: { x: number; z: number } | null) {
    this.kesifler = kesifler;
    this.kesifBulunan = new Set(bulunan);
    this.hazine = hazine;
  }

  /** Şenlik avının saklı şeyleri (null: av yok). */
  avAyarla(yerler: Array<{ x: number; z: number }> | null, bulunan: readonly number[] = [], mevsim: Mevsim = 0) {
    this.avYerleri = yerler ?? [];
    this.avBulunan = new Set(bulunan);
    this.avMevsim = mevsim;
  }

  // ---- sabah gösterisi -----------------------------------------------------
  /** Pıtırcığı gösteri için yerine koy (gezinmez). */
  pitirKonumla(id: PitirId, x: number, z: number, y = 0, hiz = 1) {
    const g = this.pitirler.get(id);
    if (!g) return;
    const dx = x - g.x, dz = z - g.z;
    if (Math.hypot(dx, dz) > 0.01) g.yon = Math.atan2(dx, dz);
    g.x = g.hx = x; g.z = g.hz = z;
    g.kilit = true; g.kilitHiz = hiz; g.ekY = y;
  }
  /** ⛄ Gizlenen Pıtırcıklar (canlanan Kartopu "poof"a dek görünmez; yeri sürülmeye devam eder). */
  private pitirGizlenen = new Set<PitirId>();
  /** Sahnedeki Pıtırcığı gizle/göster (yeri sürülmeye devam eder). */
  pitirGizle(id: PitirId, gizli: boolean, d: CiftlikDurum) { if (gizli) this.pitirGizlenen.add(id); else this.pitirGizlenen.delete(id); this.varliklariEsitle(d); }
  /** Pıtırcığın yerden ek yüksekliği (kaideden zıplayış). */
  pitirEkY(id: PitirId, y: number) { const g = this.pitirler.get(id); if (g) g.ekY = y; }
  /** Gösteri bitti: Pıtırcık yeniden kendi başına gezinir. */
  pitirSerbest(id: PitirId) {
    const g = this.pitirler.get(id);
    if (!g) return;
    g.kilit = false; g.kilitHiz = 0; g.ekY = 0; g.bekle = 1;
  }
  pitirKonumu(id: PitirId): { x: number; z: number } | null {
    const g = this.pitirler.get(id);
    return g && g.kar.grup.visible ? { x: g.x, z: g.z } : null;
  }
  /** Hayvanın yeri (çiftlikte). İçerideyse null: hayvan sorusu içeride kurulmaz. */
  hayvanKonumu(id: number): { x: number; z: number } | null {
    const g = this.hayvanlar.get(id);
    return g && !this.hayvanIc.has(id) ? { x: g.x, z: g.z } : null;
  }
  /** Hayvanın sahnedeki yeri ve içinde olduğu oda (dışarıdaysa null; görev oku, `urunluHayvanOku`). */
  hayvanYeri(id: number): HayvanYeri {
    const g = this.hayvanlar.get(id);
    return g ? { x: g.x, z: g.z, oda: this.hayvanIc.get(id) ?? null } : null;
  }
  hayvanSevin(id: number) { const g = this.hayvanlar.get(id); if (g) g.ziplama = 1; }

  // ---- evin içi ----------------------------------------------------------------
  /** Odayı (yeniden) kur: duvarlar + zemin bloklu, eşyalar 3B, süsler alındıysa. */
  evYenile(d: CiftlikDurum, kupa: number, hediyeVar: boolean) {
    if (this.evGrup) {
      this.scene.remove(this.evGrup);
      this.evGrup.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.geometry) return;
        m.geometry.dispose();
        const mat = m.material as THREE.Material & { map?: THREE.Texture };
        if (mat && mat !== this.opakMat && mat !== this.kesikMat && mat !== this.bitkiMat && mat !== this.urunMat && mat !== this.evPencereMat && mat !== this.golgeMat) {
          mat.map?.dispose(); mat.dispose();
        }
      });
    }
    this.evBaliklar = [];
    this.evDekor = { ...d.dekor };
    const G = new THREE.Group();
    G.position.set(EV_ICI.x0, ZEMIN_Y, EV_ICI.z0);
    const { gen, der } = EV_ICI;
    const opak = new Tampon();
    // Zemin: tahta döşeme (her blok ayrı — doku gerilmesin).
    for (let z = 0; z < der; z++) for (let x = 0; x < gen; x++) kutuEkle(opak, this.atlas, "kopru", x, -0.2, z, x + 1, 0, z + 1);
    for (let x = EV_ICI.kapiX0; x < EV_ICI.kapiX1; x++) kutuEkle(opak, this.atlas, "kopru", x, -0.2, der, x + 1, 0, der + 0.6);
    // Arka duvar: altı lambri (tahta), üstü sarı sıva; ortada pencere.
    const pencere = { x0: 3.5, x1: 5.5, y0: 1.05, y1: 2.0 };
    for (let x = 0; x < gen; x++) {
      kutuEkle(opak, this.atlas, "tahta", x, 0, -0.3, x + 1, 1, 0);
      for (const [a, b] of [[x, x + 1]] as const) {
        // Pencere boşluğunu atla.
        const parcalar: Array<[number, number]> = a >= pencere.x1 || b <= pencere.x0 ? [[a, b]] : [[a, Math.max(a, pencere.x0)], [Math.min(b, pencere.x1), b]];
        for (const [p0, p1] of parcalar) if (p1 - p0 > 0.01) kutuEkle(opak, this.atlas, "ev_sari", p0, 1, -0.3, p1, EV_ICI.duvar, 0);
        if (b > pencere.x0 && a < pencere.x1) {
          const p0 = Math.max(a, pencere.x0), p1 = Math.min(b, pencere.x1);
          kutuEkle(opak, this.atlas, "ev_sari", p0, 1, -0.3, p1, pencere.y0, 0);
          kutuEkle(opak, this.atlas, "ev_sari", p0, pencere.y1, -0.3, p1, EV_ICI.duvar, 0);
        }
      }
    }
    // Yan duvarlar.
    for (let z = 0; z < der; z++) for (const [x0, x1] of [[-0.3, 0], [gen, gen + 0.3]] as const) {
      kutuEkle(opak, this.atlas, "tahta", x0, 0, z, x1, 1, z + 1);
      kutuEkle(opak, this.atlas, "ev_sari", x0, 1, z, x1, EV_ICI.duvar, z + 1);
    }
    // 🏛️ Koleksiyon salonunun kapısı (sağ duvar, z 1.22-1.98): kasa + koyu aralık + altın tabela.
    kutuEkle(opak, this.atlas, "kutuk_yan", gen - 0.1, 0, 1.12, gen, 2.05, 1.22);
    kutuEkle(opak, this.atlas, "kutuk_yan", gen - 0.1, 0, 1.98, gen, 2.05, 2.08);
    kutuEkle(opak, this.atlas, "kutuk_yan", gen - 0.1, 1.95, 1.12, gen, 2.1, 2.08);
    {
      const ic = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.95), new THREE.MeshBasicMaterial({ color: 0x3e2723 }));
      ic.rotation.y = -Math.PI / 2; ic.position.set(gen - 0.02, 0.975, 1.6);
      G.add(ic);
      const tabela = new THREE.Sprite(this.yildizMat);
      tabela.scale.set(0.45, 0.45, 1); tabela.position.set(gen - 0.25, 2.3, 1.6);
      G.add(tabela);
    }
    // Ön duvar: kamera tarafı — yalnız alçak süpürgelik (oda bir bebek evi gibi açık),
    // ortada kapı aralığı; köşelerde kısa direkler.
    for (let x = 0; x < gen; x++) {
      if (x >= EV_ICI.kapiX0 && x < EV_ICI.kapiX1) continue;
      kutuEkle(opak, this.atlas, "tahta", x, 0, der, x + 1, 0.32, der + 0.3);
    }
    for (const x of [-0.3, EV_ICI.kapiX0 - 0.15, EV_ICI.kapiX1, gen]) kutuEkle(opak, this.atlas, "kutuk_yan", x, 0, der, x + 0.15 + (x === -0.3 || x === gen ? 0.15 : 0), 0.7, der + 0.3);
    // Pencere çerçevesi + gökyüzü (saatle renk değiştirir). Çıtalar yalnız dikey: artı (haç gibi) çizilmez.
    for (const [x0, y0, x1, y1] of [[pencere.x0 - 0.08, pencere.y0 - 0.08, pencere.x1 + 0.08, pencere.y0], [pencere.x0 - 0.08, pencere.y1, pencere.x1 + 0.08, pencere.y1 + 0.08], [pencere.x0 - 0.08, pencere.y0, pencere.x0, pencere.y1], [pencere.x1, pencere.y0, pencere.x1 + 0.08, pencere.y1], [4.13, pencere.y0, 4.19, pencere.y1], [4.81, pencere.y0, 4.87, pencere.y1]] as const) {
      kutuEkle(opak, this.atlas, "kutuk_yan", x0, y0, -0.32, x1, y1, 0.04);
    }
    const gok = new THREE.Mesh(new THREE.PlaneGeometry(pencere.x1 - pencere.x0, pencere.y1 - pencere.y0), this.evPencereMat);
    gok.position.set((pencere.x0 + pencere.x1) / 2, (pencere.y0 + pencere.y1) / 2, -0.28);
    G.add(gok);
    G.add(new THREE.Mesh(opak.geometri(), this.opakMat));

    // Eşyalar (3B modeller). Yerleşim `_ciftlikEv.ts`'teki alanlardan.
    const M = new ModelDunyasi();
    const ort = (e: EvEsya) => ({ x: (e.alan[0] + e.alan[2]) / 2, z: (e.alan[1] + e.alan[3]) / 2 });
    for (const e of EV_ESYALARI) {
      if (!esyaVarMi(e, d.dekor)) continue;
      const o = ort(e);
      switch (e.id) {
        case "yatak": M.koy(esyaSablon("yatak"), o.x, 0, o.z, 0, 1, 0); break;
        case "kitap": M.koy(esyaSablon("kitaplik"), o.x, 0, o.z - 0.02, 0, 1, 0); break;
        case "mutfak": M.koy(esyaSablon("mutfak"), o.x, 0, o.z, 0, 1, 0); break;
        case "masa": M.koy(esyaSablon("masa"), o.x, 0, o.z, 0, 1, 0); break;
        case "hediye": M.koy(esyaSablon(hediyeVar ? "hediye" : "hediyeAcik"), o.x, 0, o.z, 0.3, 1, 0); break;
        case "piyano": M.koy(esyaSablon("piyano"), o.x, 0, o.z, 0, 1, 0); break;
        case "koltuk": M.koy(esyaSablon("koltuk"), o.x, 0, o.z, 0, 1, 0); break;
        case "saksi": M.koy(esyaSablon("saksi"), o.x, 0, o.z, 0, 1, 0); break;
        case "akvaryum": {
          M.koy(esyaSablon("akvaryumSehpa"), o.x, 0, o.z, 0, 1, 0);
          const cam = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.62, 0.96), new THREE.MeshPhongMaterial({ color: 0x81d4fa, transparent: true, opacity: 0.32, shininess: 90, depthWrite: false }));
          cam.position.set(o.x, 0.87, o.z);
          cam.renderOrder = 3;
          G.add(cam);
          const renk: Record<string, number> = { balik: 0xff9800, kaplumbaga: 0x66bb6a, yengec: 0xe53935, ahtapot: 0xab47bc, denizanasi: 0xf48fb1, fok: 0x90a4ae, kopekbaligi: 0x78909c, yunus: 0x64b5f6, balina: 0x1e88e5 };
          const tutulan = Object.keys(renk).filter((c) => d.defter[`canli:${c}`] !== undefined).slice(0, 5);
          const geo = sablonGeo(esyaSablon("balik"));
          tutulan.forEach((c, i) => {
            const m = new THREE.Mesh(i === 0 ? geo : geo.clone(), new THREE.MeshPhongMaterial({ vertexColors: true, color: renk[c], shininess: 70 }));
            m.position.set(o.x, 0.75 + i * 0.09, o.z);
            G.add(m);
            this.evBaliklar.push({ m, faz: i * 1.3, hiz: 0.8 + i * 0.17, y: 0.72 + (i % 3) * 0.12 });
          });
          break;
        }
        case "takvim": case "kupa": case "kapi": break;
      }
    }
    // Süs ve dolgu: halı, lamba, evcil yatağı, oyuncak ayı (koltukta ya da yatakta), kupa rafı.
    M.koy(esyaSablon("hali"), 4.5, 0, 5.3, 0, 1, 0);
    M.koy(esyaSablon("lamba"), 1.92, 0, 0.45, 0, 1, 0);
    M.koy(esyaSablon("minder"), 2.6, 0, 5.75, 0, 1, 0);
    if (d.dekor.ayicik) M.koy(esyaSablon("ayicik"), d.dekor.koltuk ? 0.78 : 1.0, d.dekor.koltuk ? 0.42 : 0.52, d.dekor.koltuk ? 4.2 : 2.15, d.dekor.koltuk ? Math.PI / 2 : 0, 1.1, 0);
    M.koy(esyaSablon("raf"), 8.85, 1.35, 4.7, 0, 1, 0);
    for (let i = 0; i < Math.min(6, kupa); i++) M.koy(esyaSablon("kupa"), 8.82, 1.38, 4.25 + i * 0.18, -Math.PI / 2, 1, 0);
    G.add(new THREE.Mesh(M.bitkiGeo(), this.bitkiMat), new THREE.Mesh(M.urunGeo(), this.urunMat));
    // Duvardaki takvim ve tablo (kâğıt/tuval doğası gereği düz — yüzleri kanvasla çizilir).
    const yuzey = (ciz: (g: CanvasRenderingContext2D) => void, w: number, h: number, x: number, y: number) => {
      const c = document.createElement("canvas");
      c.width = 128; c.height = Math.round(128 * h / w);
      const g = c.getContext("2d");
      if (g) ciz(g);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t }));
      m.position.set(x, y, 0.025);
      G.add(m);
    };
    yuzey((g) => {
      g.fillStyle = "#fffdf7"; g.fillRect(0, 0, 128, 160);
      g.fillStyle = "#e53935"; g.fillRect(0, 0, 128, 40);
      g.fillStyle = "#fff"; g.font = "bold 26px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(TAKVIM_MEVSIM[getGameLang() === "en" ? "en" : "tr"][mevsimOf(d.gun)].slice(0, 7), 64, 21);
      g.fillStyle = "#333"; g.font = "bold 84px sans-serif";
      g.fillText(String(((d.gun - 1) % 7) + 1), 64, 102);
    }, 0.72, 0.9, 6.0, 1.5);
    if (d.dekor.tablo) {
      yuzey((g) => {
        const gr = g.createLinearGradient(0, 0, 0, 96);
        gr.addColorStop(0, "#81d4fa"); gr.addColorStop(1, "#e1f5fe");
        g.fillStyle = gr; g.fillRect(0, 0, 128, 96);
        g.fillStyle = "#ffd54f"; g.beginPath(); g.arc(98, 24, 12, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#66bb6a"; g.beginPath(); g.ellipse(30, 96, 60, 34, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#43a047"; g.beginPath(); g.ellipse(100, 98, 60, 28, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#e53935"; g.fillRect(52, 50, 26, 20); g.fillStyle = "#795548"; g.fillRect(48, 44, 34, 8);
        g.strokeStyle = "#8d6e63"; g.lineWidth = 8; g.strokeRect(0, 0, 128, 96);
      }, 1.1, 0.82, 1.0, 1.6);
    }
    G.visible = this.icerde;
    this.scene.add(G);
    this.evGrup = G;
  }

  /** Kapıdan gir: karakter odaya geçer, kamera odayı gösterir. */
  eveGir(d: CiftlikDurum, kupa: number, hediyeVar: boolean) {
    if (this.binis) this.atBin(false);
    this.disKonum = { x: this.oyuncuX, z: this.oyuncuZ };
    this.icerde = true;
    this.evYenile(d, kupa, hediyeVar);
    this.oyuncuX = EV_ICI.x0 + EV_ICI.giris.x;
    this.oyuncuZ = EV_ICI.z0 + EV_ICI.giris.z;
    this.yon = Math.PI;
    this.kamIlk = true;
    if (this.okyanus) this.okyanus.visible = false;
    if (this.evGrup) this.evGrup.visible = true;
  }
  /** Kapıdan çık: evin önüne. */
  /**
   * Masada oturuyor mu (kullanıcı: "yemek masasına oturulmuyor"). Taburenin üstüne geçer,
   * bacaklar kıvrılır; yürümeye başlayınca kalkar (`oyuncuIlerlet`).
   */
  oturuyor = false;
  otur(x: number, z: number, yon: number) {
    if (this.binis) return;
    this.oyuncuX = x; this.oyuncuZ = z; this.yon = yon; this.hizOran = 0; this.oturuyor = true;
  }
  evdenCik() {
    this.oturuyor = false;
    if (!this.icerde) return;
    this.icerde = false;
    this.oyuncuX = NOKTALAR.kapi.x + 0.5;
    this.oyuncuZ = NOKTALAR.kapi.z + 1.5;
    this.yon = 0;
    this.kamIlk = true;
    if (this.okyanus) this.okyanus.visible = true;
    if (this.evGrup) this.evGrup.visible = false;
  }
  /** Odada karakterin önündeki eşya. */
  evEsyasi(): EvEsya | null {
    if (!this.icerde) return null;
    return evEsyasiBul(this.oyuncuX - EV_ICI.x0, this.oyuncuZ - EV_ICI.z0, this.yon, this.evDekor);
  }
  /** Oda koordinatını dünyaya çevir (dokunuş, ödül uçuşu). */
  evDunya(x: number, z: number): { x: number; z: number } { return { x: EV_ICI.x0 + x, z: EV_ICI.z0 + z }; }

  // ---- Kristal Mağarası ---------------------------------------------------
  /** Hücre (kat koordinatı) yürünür mü; giriş eşiğinin dışı da (yukarı çıkış). */
  private magaraNoktaGecer(x: number, z: number): boolean {
    const k = this.magaraKatV;
    if (!k) return false;
    if (z >= MAGARA.der - 0.02) return x > MAGARA.giris.x + 0.08 && x < MAGARA.giris.x + 0.92 && z < MAGARA.der + 0.8;
    if (x < 0 || z < 0 || x >= MAGARA.gen) return false;
    const c = k.hucreler[hix(Math.floor(x), Math.floor(z))];
    // 🛗 Kabinin İÇİNE yürünür (kullanıcı, 24 Kasım 2026: *"kabin yüksek ama hâlâ içine giremiyor"*). Yalnız ÇOCUK:
    // taşçıklar `hucreYurunur` kullanır, asansöre girmez.
    return hucreYurunur(c) || c?.tur === "asansor";
  }
  /**
   * 🧱 Nokta asansörün direğine, korkuluğuna, vincine ya da koluna değer mi (kullanıcı, 24 Kasım 2026: *"kenarlarına
   * çarpamıyoruz"*); model hücreden taşar, bu parçalar komşu hücrelerin üstündedir. Madende model aynalı (vinç batıda).
   */
  private asansorParcasi(x: number, z: number): boolean {
    const k = this.magaraKatV, ay = k && asansorYeri(k.kat);
    if (!k || !ay) return false;
    // Model kameraya döner (`_ciftlikAsansor.ts` → `asansorDonusu`): çarpma kutuları da aynı açıyla döner.
    const gx = MAGARA.x0 + ay.x + 0.5, gz = MAGARA.z0 + ay.z + 0.5, c = this.camera.position;
    const y = asansorYereli(x - ay.x - 0.5, z - ay.z - 0.5, asansorDonusu(c.x, c.z, gx, gz), k.kat === ON_SALON_KAT ? 1 : -1);
    return asansorEngelMi(y.lx, y.lz);
  }
  private asansoraDeger(x: number, z: number, gr: number) {
    // Asansör için gövde biraz inceltilir (0,2): kabinin önüne biraz kayık gelen çocuk da içine girer. Daha ince olunca
    // (0,12) çocuk ön köşe direklerinin içine giriyordu (kullanıcı, 25 Kasım 2026, ekran resmi).
    const r = Math.min(gr, 0.2);
    return this.asansorParcasi(x - r, z - r) || this.asansorParcasi(x + r, z - r) || this.asansorParcasi(x - r, z + r) || this.asansorParcasi(x + r, z + r);
  }
  /**
   * 🛗 Kabinin ağzı huni gibi (kullanıcı, 25 Kasım 2026: köşe direğine takılıyordu): kabinin önünde durup içeri doğru
   * iten çocuk (ya da içinden dışarı iten), yürüdüğü kadar kabinin orta çizgisine kayar; joystick'i tam hizalamadan da
   * kabine girer ve çıkar.
   */
  private asansorHunisi(vx: number, vz: number, dt: number, R: number) {
    const k = this.magaraKatV, ay = k && asansorYeri(k.kat);
    if (!k || !ay) return;
    const gx = MAGARA.x0 + ay.x + 0.5, gz = MAGARA.z0 + ay.z + 0.5, c = this.camera.position;
    const don = asansorDonusu(c.x, c.z, gx, gz), sg = k.kat === ON_SALON_KAT ? 1 : -1;
    const p = asansorYereli(this.oyuncuX - gx, this.oyuncuZ - gz, don, sg), v = asansorYereli(vx, vz, don, sg);
    // İçeri iterken kabinin önünde, dışarı iterken kabinin içinde ve ağzında (çıkış da köşeye takılmasın).
    const iceri = v.lz < -0.1 && p.lz > 0.25 && p.lz < 1.5, disari = v.lz > 0.1 && p.lz > -0.6 && p.lz < 0.9;
    if (!(iceri || disari) || Math.abs(p.lx) <= 0.01 || Math.abs(p.lx) >= 0.8) return;
    const adim = -Math.sign(p.lx) * Math.min(Math.abs(p.lx), (Math.hypot(vx, vz) * dt) / IC_OLCEK);
    const w = adim * sg * IC_OLCEK, nx = this.oyuncuX + w * Math.cos(don), nz = this.oyuncuZ - w * Math.sin(don);
    if (!this.carpisir(nx, nz, R)) { this.oyuncuX = nx; this.oyuncuZ = nz; }
  }
  private magaraGovdeGecer(x: number, z: number, r: number) {
    if (!(this.magaraNoktaGecer(x - r, z - r) && this.magaraNoktaGecer(x + r, z - r) && this.magaraNoktaGecer(x - r, z + r) && this.magaraNoktaGecer(x + r, z + r))) return false;
    // ⚠️ SIKIŞMA YOK (kullanıcı, 25 Kasım 2026: *"joystick'in gittiği yöne gitmeye çalışıyorum, gitmiyor"*): çocuk zaten
    // asansörün bir parçasına değiyorsa (eski kayıt, varış yeri, kabin içinde dönüş) asansör onu tutmaz, çıkıp gidebilir.
    if (!this.asansoraDeger(x, z, r)) return true;
    return this.asansoraDeger(this.oyuncuX - MAGARA.x0, this.oyuncuZ - MAGARA.z0, r);
  }
  /** Giriş eşiğini geçti mi (yukarı, adaya çıkar). */
  magaradanCiktiMi() {
    return this.magarada && this.oyuncuZ - MAGARA.z0 > MAGARA.der + 0.35;
  }
  /** Karakterin önündeki hücre (kat koordinatı) — kırılacak taş, merdiven, çeşme. */
  magaraOnu(): { i: number; c: Hucre } | null {
    const k = this.magaraKatV;
    if (!this.magarada || !k) return null;
    // Kural `_ciftlikMagara.ts` → `magaraOnHucre`: baktığı yön, yoksa DİBİNDEKİ (değdiği) hücre.
    const i = magaraOnHucre(k.hucreler, this.oyuncuX - MAGARA.x0, this.oyuncuZ - MAGARA.z0, this.yon);
    return i === null ? null : { i, c: k.hucreler[i] };
  }
  /**
   * Görev oku için: görünen merdiven (yoksa çeşme/kalp) — dünya koordinatı. `kalpOnce`: 50. katta Kristal Kalbi
   * alınmadan merdiven kilitlidir (Dipsiz Kuyu); ok önce Kalbi göstersin (denetçi bulgusu, 21 Kasım 2026).
   */
  magaraHedefi(kalpOnce = false): { x: number; z: number } | null {
    const k = this.magaraKatV;
    if (!this.magarada || !k) return null;
    for (const tur of (kalpOnce ? ["kalbi", "merdiven", "cesme"] : ["merdiven", "kalbi", "cesme"]) as Array<"merdiven" | "kalbi" | "cesme">) {
      const i = k.hucreler.findIndex((c) => c.tur === tur);
      if (i >= 0) return this.magaraDunya(i);
    }
    return null;
  }
  /** Açılmış (görünen) merdiven — dünya koordinatı; yoksa null (kenar oku için). */
  magaraAcikMerdiven(): { x: number; z: number } | null {
    const k = this.magaraKatV;
    if (!this.magarada || !k) return null;
    const i = k.hucreler.findIndex((c) => c.tur === "merdiven");
    return i >= 0 ? this.magaraDunya(i) : null;
  }
  magaraDunya(i: number): { x: number; z: number } { const p = hxz(i); return { x: MAGARA.x0 + p.x + 0.5, z: MAGARA.z0 + p.z + 0.5 }; }
  /** Dokunulan hücre (kat koordinatı) — oraya yürü/kır. */
  magaraDokunus(cx: number, cy: number): number | null {
    const p = this.dokunusNoktasi(cx, cy);
    if (!p) return null;
    const x = Math.floor(p.x - MAGARA.x0), z = Math.floor(p.z - MAGARA.z0);
    if (x < 0 || z < 0 || x >= MAGARA.gen || z >= MAGARA.der) return null;
    return hix(x, z);
  }

  /**
   * Katı çiz. ⚡ Kat BİR KEZ kurulur (`_ciftlikMagaraCizim.ts`); aynı katın yeni hâli (kırılış, patlama
   * halkası, yıldızın sönmesi, merdiven) yalnız değişen örnekleri gizler/gösterir. Kat 40×32 (1280 hücre):
   * eskisi gibi her kırılışta baştan kurmak takılma yapardı. `zorla`: girişte hep baştan kur.
   */
  magaraKur(k: Kat, yakalanan: readonly number[], zorla = false) {
    this.magaraKatV = k;
    const cz = (this.magaraCizim ??= new MagaraCizim({ atlas: this.atlas, opak: this.opakMat, yildizDoku: this.yildizMat.map!, suDoku: this.suTex }));
    if (!zorla && this.magaraGrup && cz.guncelle(k)) {
      // Yakalanan böcekler (kat aynı): sprite'ı kalanlar sahnede kalır.
      for (const b of this.magaraBocekler) if (yakalanan.includes(b.i)) b.s.removeFromParent();
      this.magaraBocekler = this.magaraBocekler.filter((b) => !yakalanan.includes(b.i));
      return;
    }
    const eski = this.magaraGrup;
    if (eski) {
      this.scene.remove(eski);
      eski.traverse((o) => {
        // ⚠️ Sprite'lar ATLANIR: geometrileri three.js'in BÜTÜN sprite'larca paylaşılan
        // tek düzlemi (atılınca her kırılışta sahnedeki bütün sprite'lar yeniden yükleniyordu),
        // malzemeleri de paylaşılan rün/böcek malzemesi.
        if (o instanceof THREE.Sprite) return;
        // Örnekli çizimlerin örnek tamponları atılır; paylaşılan geometri ve malzemeler (çizimin kalıcıları) atılmaz.
        if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose();
        const m = o as THREE.Mesh;
        if (m.geometry && !m.userData.paylasik) m.geometry.dispose();
      });
    }
    const G = cz.kur(k);
    G.position.set(MAGARA.x0, ZEMIN_Y, MAGARA.z0);
    this.magaraSinir = cz.sinir;
    this.magaraRunler = [];
    this.magaraKalbi = cz.kalbi ?? undefined;
    // Parıltı Böcekleri (yakalanmamış olanlar).
    this.magaraBocekler = [];
    k.bocekler.forEach((bi, i) => {
      if (yakalanan.includes(i)) return;
      const p = hxz(bi);
      if (!this.bocekMat) { this.bocekMat = this.yildizMat.clone(); this.bocekMat.color.set(0xfff59d); }
      const sp = new THREE.Sprite(this.bocekMat);
      sp.scale.set(0.5, 0.5, 1);
      G.add(sp);
      this.magaraBocekler.push({ i, s: sp, x: p.x + 0.5, z: p.z + 0.5, hx: p.x + 0.5, hz: p.z + 0.5, t: 0 });
    });
    G.visible = this.magarada;
    this.scene.add(G);
    this.magaraGrup = G;
    if (!this.magaraIsik) {
      this.magaraIsik = new THREE.PointLight(0xffd59a, 22, 8.5, 1.6);
      this.scene.add(this.magaraIsik);
    }
    this.magaraIsik.visible = this.magarada;
  }
  /** Madenin çizim ölçümü (geliştirme): son kurma ve güncelleme süresi (ms), durağan örgünün üçgeni. */
  magaraOlcum() { return this.magaraCizim ? { ...this.magaraCizim.olcum } : null; }

  /**
   * Mağaraya gir (ya da alt kata in): karakter katın girişinde. `yer` (kat koordinatı, hücre merkezi): başka bir
   * yerde belir — madenden yukarı çıkan çocuk ön salonun kuyu ağzının önünde (`_ciftlikMagara.ts` → `onSalonKati`).
   */
  magarayaGir(k: Kat, yakalanan: readonly number[], asagidan = false, yer?: { x: number; z: number; yon: number }) {
    // 🏘️ Madene köyden girildiyse çıkınca köye dönülür (`magaradanCik`).
    if (this.koyde) { this.koyGeri = true; this.koyde = false; if (this.koyGrup) this.koyGrup.visible = false; }
    this.catlakGoster(null);
    this.madenSoruSil();
    this.sekme = null;
    if (this.binis) this.atBin(false);
    this.magarada = true;
    this.magaraKur(k, yakalanan, true);
    if (asagidan) {
      // Merdivenle inince yeni katın ortasına, girişin hemen üstüne düşer.
      this.oyuncuX = MAGARA.x0 + MAGARA.giris.x + 0.5;
      this.oyuncuZ = MAGARA.z0 + MAGARA.giris.z - 0.5;
    } else {
      this.oyuncuX = MAGARA.x0 + MAGARA.giris.x + 0.5;
      this.oyuncuZ = MAGARA.z0 + MAGARA.giris.z + 0.4;
    }
    this.yon = Math.PI;
    if (yer) { this.oyuncuX = MAGARA.x0 + yer.x + 0.5; this.oyuncuZ = MAGARA.z0 + yer.z + 0.5; this.yon = yer.yon; }
    // 🌑 Yeni kat karanlıktan açılır (merdiven, asansör, giriş): görüntü birden kesilmesin, "aşağı indim" okunsun.
    this.karartma = 1; this.karartmaHedef = 0;
    this.kamIlk = true;
    if (this.okyanus) this.okyanus.visible = false;
    if (this.magaraGrup) this.magaraGrup.visible = true;
    if (this.magaraIsik) this.magaraIsik.visible = true;
  }
  /** Mağaradan çık: köyden girildiyse köydeki ağzın önüne (`koyGeri`), değilse çiftlikte köy yolunun kuzey ucuna (geçit kaldırıldı). */
  magaradanCik() {
    if (!this.magarada) return;
    this.magarada = false;
    this.madenSoruSil();
    this.sekme = null;
    if (this.patlamaIsik) this.patlamaIsik.intensity = 0;
    this.oyuncuX = (KOY_YOLU.x0 + KOY_YOLU.x1 + 1) / 2;
    this.oyuncuZ = KOY_YOLU.z0 + 2.6;
    this.yon = 0;
    this.kamIlk = true;
    if (this.okyanus) this.okyanus.visible = true;
    if (this.magaraGrup) this.magaraGrup.visible = false;
    if (this.magaraIsik) this.magaraIsik.visible = false;
    if (this.koyGeri) { this.koyGeri = false; this.koyeGir("maden"); }
  }

  private magaraKare(dt: number) {
    // Karanlık oda + karakterin fener ışığı; kristaller kendi ışığıyla parlar. Işık dışındaki zemin ve taşlar
    // da RAHAT seçilir (kullanıcının örneği: karanlık ama okunur lila-mavi zemin): ortam ışığı lila, eskisinden
    // ~1,8 kat güçlü; kaya ve uçurum rengini çizim kıstı (`_ciftlikMagaraCizim.ts`), çocuğun çevresi yine en aydınlık.
    this.scene.background = this.magaraGok;
    (this.scene.fog as THREE.Fog).color.copy(this.magaraGok);
    this.ortamIsik.color.set(0xaaa2e0); this.ortamIsik.intensity = 1.6;
    this.gunesIsik.color.set(0xc4c6ff); this.gunesIsik.intensity = 0.5;
    this.gunesIsik.position.set(this.oyuncuX - 3, ZEMIN_Y + 12, this.oyuncuZ + 5);
    this.gunesIsik.target.position.set(this.oyuncuX, ZEMIN_Y, this.oyuncuZ);
    if (this.magaraIsik) this.magaraIsik.position.set(this.oyuncuX, ZEMIN_Y + 1.6, this.oyuncuZ + 0.3);
    this.patlamaKare(dt);
    if (this.magaraKalbi) { this.magaraKalbi.rotation.y += dt * 1.2; this.magaraKalbi.position.y = 1.1 + Math.sin(this.zaman * 2) * 0.08; }
    // Yıldızlı taşların yıldızı (tek örnekli çizim) kameraya döner; lav nabzı.
    this.magaraCizim?.kare(this.zaman, this.camera);
    for (const r of this.magaraRunler) {
      const f = (r.userData.faz as number) ?? 0;
      const o = 0.32 + Math.sin(this.zaman * 3 + f) * 0.1;
      r.scale.set(o, o, 1);
    }
    // Böcekler boş hücrelerde süzülür.
    const k = this.magaraKatV;
    for (const b of this.magaraBocekler) {
      b.t -= dt;
      const dx = b.hx - b.x, dz = b.hz - b.z, m = Math.hypot(dx, dz);
      if (m > 0.05) { const a = Math.min(m, dt * 1.1); b.x += (dx / m) * a; b.z += (dz / m) * a; }
      else if (b.t <= 0 && k) {
        b.t = 0.6 + Math.random() * 1.6;
        const nx = Math.floor(b.x) + Math.round(Math.random() * 2 - 1), nz = Math.floor(b.z) + Math.round(Math.random() * 2 - 1);
        if (nx > 0 && nz > 0 && nx < MAGARA.gen - 1 && nz < MAGARA.der - 1 && hucreYurunur(k.hucreler[hix(nx, nz)])) { b.hx = nx + 0.5; b.hz = nz + 0.5; }
      }
      b.s.position.set(b.x, 0.55 + Math.sin(this.zaman * 4 + b.i) * 0.12, b.z);
    }
  }
  /** Böceği sahneden kaldır (yakalandı) — parıltıyla yukarı uçar. */
  bocekUcur(i: number) {
    const b = this.magaraBocekler.find((x) => x.i === i);
    if (!b) return;
    this.parcacik("parilti", MAGARA.x0 + b.x, ZEMIN_Y + 0.6, MAGARA.z0 + b.z, 14);
    b.s.removeFromParent();
    this.magaraBocekler = this.magaraBocekler.filter((x) => x !== b);
  }
  /** Hücreyi kırarken toz + sarsıntısız küçük geri bildirim. */
  magaraVur(i: number, son: boolean) {
    const p = this.magaraDunya(i);
    // Vuruş: toz + küçük taş kırıntısı + hafif sarsıntı. Kırılış: iri taş parçaları saçılır,
    // parıltı, daha sert sarsıntı (gücü vuruşun SONUCU taşır, her vuruş değil).
    this.parcacik("toz", p.x, ZEMIN_Y + 0.5, p.z, 4);
    this.parcacik(son ? "tas" : "toprak", p.x, ZEMIN_Y + 0.6, p.z, son ? 10 : 4);
    if (son) { this.parcacik("parilti", p.x, ZEMIN_Y + 0.6, p.z, 8); this.catlakGoster(null); }
    this.sars(son ? 0.5 : 0.25);
  }

  // ---- 🧨 Madende soru: resimli kartlar taşların üstünde -----------------------------
  /**
   * Yıldızlı taşa vurunca soru MADENİN İÇİNDE sorulur (kullanıcı: *"doğru madeni kırarsa patlama
   * olsun; direkt test sorusu çıkması çok hoş değil"*): yıldız patlar, kartlar şık taşlarına UÇAR,
   * her taşın tepesinde parlayan halka. Ses bitene dek kartlar soluk (`madenSoruAc`); doğru taş
   * kırılınca `magaraPatlama`. Kartlar her şeyin önünde çizilir (taşın güneyindeki duvar örtmesin).
   */
  /** `ky`: kartın süzüldüğü yükseklik (zeminden; hayvan sorusunda hayvanın boyuna göre). */
  private madenKartlar: Array<{ i: number; x: number; z: number; sx: number; sz: number; ky: number; ol: number; kart: THREE.Sprite; halka: THREE.Mesh; t: number; durum: "kapali" | "acik" | "dogru" | "yanlis" | "soluk"; parla?: number;
    /** 🪧 Kart taşıyanın üstünde değil yanındaki direkli levhada (kelime dövüşü): halkaya göre yeri ve direği. */
    dx: number; dz: number; direk?: THREE.Mesh }> = [];
  private madenHalkaGeo: THREE.BufferGeometry | null = null;
  /** 🎯 Düğmenin şu an seçeceği şık (kart sırası; −1 = hiçbiri): o kart büyür, halkası parlar. */
  private madenSecili = -1;
  madenSoruSeciliAyarla(n: number) { this.madenSecili = n; }
  madenSoruKur(hucreler: number[], resimler: string[], yildiz: number) {
    this.madenSoruSil();
    const ys = this.magaraDunya(yildiz);
    this.madenHalkaGeo ??= new THREE.TorusGeometry(0.44, 0.055, 6, 28).rotateX(Math.PI / 2);
    const yukle = new THREE.TextureLoader();
    hucreler.forEach((i, n) => {
      const p = this.magaraDunya(i);
      const tex = yukle.load(resimler[n] ?? "");
      tex.colorSpace = THREE.SRGBColorSpace;
      const kart = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, color: KART_KAPALI, depthWrite: false, depthTest: false }));
      kart.renderOrder = KART_SIRASI;
      kart.scale.setScalar(0.001);
      kart.position.set(ys.x, ZEMIN_Y + 1, ys.z);
      const halka = new THREE.Mesh(this.madenHalkaGeo!, new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0, depthWrite: false }));
      halka.position.set(p.x, ZEMIN_Y + 0.95, p.z);
      this.scene.add(kart, halka);
      this.madenKartlar.push({ i, x: p.x, z: p.z, sx: ys.x, sz: ys.z, ky: MADEN_KART_Y, ol: 1, kart, halka, t: -n * 0.11, durum: "kapali", dx: 0, dz: 0 });
    });
    // Yıldız patlar: parıltı + altın kıvılcım (kartlar oradan fışkırır).
    this.parcacik("parilti", ys.x, ZEMIN_Y + 1, ys.z, 22);
    this.parcacik("altin", ys.x, ZEMIN_Y + 0.9, ys.z, 12);
    this.sars(0.45);
  }
  /**
   * Kartlar taşıyanların başında (hayvan, ekin, kovan); `levha` verilirse taşıyanın YANINDA, yere dikili direkli
   * levhada (⚔️ kelime dövüşü: harf yaratığın kafasında durmaz). Kartlar `bas` noktasından (çocuk) fışkırır.
   */
  madenSoruKurNokta(noktalar: ReadonlyArray<{ x: number; z: number; y?: number; levha?: { dx: number; dz: number } }>, resimler: string[], bas: { x: number; z: number }, ol = 1) {
    this.madenSoruSil();
    this.madenHalkaGeo ??= new THREE.TorusGeometry(0.44, 0.055, 6, 28).rotateX(Math.PI / 2);
    const yukle = new THREE.TextureLoader();
    noktalar.forEach((p, n) => {
      const ky = (p.y ?? MADEN_KART_Y) + (ol - 1) * 0.6;
      const tex = yukle.load(resimler[n] ?? "");
      tex.colorSpace = THREE.SRGBColorSpace;
      const kart = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, color: KART_KAPALI, depthWrite: false, depthTest: false }));
      kart.renderOrder = KART_SIRASI;
      kart.scale.setScalar(0.001);
      kart.position.set(bas.x, ZEMIN_Y + 1, bas.z);
      const halka = new THREE.Mesh(this.madenHalkaGeo!, new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0, depthWrite: false }));
      halka.position.set(p.x, ZEMIN_Y + 0.1, p.z);
      this.scene.add(kart, halka);
      let direk: THREE.Mesh | undefined;
      if (p.levha) {
        // Direk kartın altında biter, üstüne taşmaz (haç gibi okunmasın).
        direk = kutu(0.09, ky - SORU_KART_BOY * 0.42, 0.09, renkMat("#8a5a34"), p.x + p.levha.dx, ZEMIN_Y + (ky - SORU_KART_BOY * 0.42) / 2, p.z + p.levha.dz);
        this.scene.add(direk);
      }
      this.madenKartlar.push({ i: -1, x: p.x, z: p.z, sx: bas.x, sz: bas.z, ky, ol, kart, halka, t: -n * 0.11, durum: "kapali", dx: p.levha?.dx ?? 0, dz: p.levha?.dz ?? 0, direk });
    });
    this.parcacik("parilti", bas.x, ZEMIN_Y + 1.2, bas.z, 10);
  }
  /** 🐔 Hayvan sorusunda kartlı hayvanlar (kart sırasıyla): soru boyunca gezinmez, kart başlarının üstünde. */
  private soruHayvanlari: number[] = [];
  /**
   * 🐔 Hayvan sorusu: kartlar ürünü hazır hayvanların BAŞININ ÜSTÜNDE (boyuna göre), çocuktan fışkırır.
   * Kartlı hayvanlar soru bitene (kartlar silinene) dek yerinde durur.
   */
  hayvanSoruKur(idler: readonly number[], resimler: string[], bas: { x: number; z: number }) {
    const noktalar = idler.map((id) => {
      const g = this.hayvanlar.get(id);
      return { x: g?.x ?? bas.x, z: g?.z ?? bas.z, y: Math.max(MADEN_KART_Y, (g?.kar.boy ?? 1) + 0.8) };
    });
    this.madenSoruKurNokta(noktalar, resimler, bas, CIFTLIK_KART_OLCEK);
    this.soruHayvanlari = [...idler];
  }
  // ---- 🐾 KÖSTEBEK SORUSU (madende yıldızlı taş; kurallar `_ciftlikKostebek.ts`) ----------------------
  /** Yuvalardan başını çıkaran köstebekler (şık sırasıyla); kart her birinin başının üstünde. */
  private kostebekler: Array<{ grup: THREE.Group; govde: THREE.Group; x: number; z: number; t: number; gec: number; durum: "cik" | "bekle" | "sevin" | "dal" | "in"; hx: number; hz: number }> = [];
  private static kostebekLamba: THREE.MeshBasicMaterial | undefined;
  /** Blok köstebek: kahverengi gövde, açık karın, pembe burun ve pençeler, sarı madenci bareti ve feneri. Ön yüzü +z. */
  private kostebekModeli(): { grup: THREE.Group; govde: THREE.Group } {
    const grup = new THREE.Group(), govde = new THREE.Group();
    const toprak = renkMat("#5d4037"), toprak2 = renkMat("#7b5a4a");
    grup.add(kutu(0.92, 0.12, 0.92, toprak, 0, 0.06, 0), kutu(0.62, 0.08, 0.62, toprak2, 0, 0.15, 0));
    const kurk = renkMat("#8d6e63"), karin = renkMat("#d7b9a5"), pembe = renkMat("#f48fb1"), goz = renkMat("#1b120e"), baret = renkMat("#ffca28"), siper = renkMat("#ffb300");
    const lamba = (CiftlikSahne.kostebekLamba ??= new THREE.MeshBasicMaterial({ color: "#fff59d" }));
    govde.add(
      kutu(0.5, 0.52, 0.44, kurk, 0, 0.32, 0),
      kutu(0.3, 0.3, 0.02, karin, 0, 0.26, 0.225),
      kutu(0.13, 0.1, 0.09, renkMat("#ec407a"), 0, 0.38, 0.26),
      kutu(0.07, 0.07, 0.02, goz, -0.11, 0.48, 0.225), kutu(0.07, 0.07, 0.02, goz, 0.11, 0.48, 0.225),
      kutu(0.15, 0.08, 0.12, pembe, -0.2, 0.13, 0.22), kutu(0.15, 0.08, 0.12, pembe, 0.2, 0.13, 0.22),
      kutu(0.56, 0.12, 0.5, baret, 0, 0.62, 0), kutu(0.6, 0.04, 0.58, siper, 0, 0.56, 0.02),
      kutu(0.12, 0.1, 0.06, lamba, 0, 0.63, 0.27),
    );
    grup.add(govde);
    return { grup, govde };
  }
  /**
   * 🐾 Köstebek sorusu: `noktalar` (yuva ortaları) üstünde köstebekler sırayla başını çıkarır, harf kartları
   * `bas`tan (yıldızlı taş) fışkırıp köstebeklerin başının üstüne konar.
   */
  kostebekSoruKur(noktalar: ReadonlyArray<{ x: number; z: number }>, resimler: string[], bas: { x: number; z: number }) {
    this.madenSoruKurNokta(noktalar.map((p) => ({ x: p.x, z: p.z, y: 1.55 })), resimler, bas);
    noktalar.forEach((p, n) => {
      const { grup, govde } = this.kostebekModeli();
      grup.position.set(p.x, ZEMIN_Y, p.z);
      govde.position.y = -0.8;
      this.scene.add(grup);
      this.kostebekler.push({ grup, govde, x: p.x, z: p.z, t: 0, gec: n * 0.14, durum: "cik", hx: p.x, hz: p.z });
      this.parcacik("toz", p.x, ZEMIN_Y + 0.3, p.z, 8);
    });
    this.parcacik("parilti", bas.x, ZEMIN_Y + 1, bas.z, 22);
    this.parcacik("altin", bas.x, ZEMIN_Y + 0.9, bas.z, 12);
  }
  /**
   * n. köstebeğe iş ver: `sevin` yerinde zıplar · `dal` `hedef`e (yıldızlı taş) doğru toprağın içinden gider ·
   * `in` yuvasına geri iner.
   */
  kostebekDurum(n: number, durum: "sevin" | "dal" | "in", hedef?: { x: number; z: number }) {
    const k = this.kostebekler[n];
    if (!k || k.durum === durum) return;
    k.durum = durum; k.t = 0;
    if (hedef) { k.hx = hedef.x; k.hz = hedef.z; }
    if (durum !== "sevin") this.parcacik("toz", k.grup.position.x, ZEMIN_Y + 0.3, k.grup.position.z, 6);
  }
  private kostebekSil() {
    for (const k of this.kostebekler) this.scene.remove(k.grup);   // geometri ve malzemeler paylaşılır, atılmaz
    this.kostebekler = [];
  }
  private kostebekKare(dt: number) {
    if (!this.kostebekler.length) return;
    const rz = hareketKatsayisi();
    this.kostebekler.forEach((k, n) => {
      k.t += dt;
      const g = k.govde;
      if (k.durum === "cik" || k.durum === "bekle") {
        const u = Math.min(1, Math.max(0, (k.t - k.gec) / 0.42));
        if (u >= 1) k.durum = "bekle";
        g.position.y = -0.8 + 0.8 * (u <= 0 ? 0 : easeOutBack(u)) + (u >= 1 ? 0.03 * Math.sin(this.zaman * 3 + n * 1.9) * rz : 0);
        // Çocuğa döner: hangi köstebeğe gideceğini ararken hepsi ona bakıyor.
        const hedefY = Math.atan2(this.oyuncuX - k.x, this.oyuncuZ - k.z);
        let fark = hedefY - k.grup.rotation.y;
        fark = Math.atan2(Math.sin(fark), Math.cos(fark));
        k.grup.rotation.y += fark * Math.min(1, dt * 6);
        g.rotation.z = u >= 1 ? 0.06 * Math.sin(this.zaman * 2.2 + n) * rz : 0;
      } else if (k.durum === "sevin") {
        g.position.y = Math.abs(Math.sin(k.t * 9)) * 0.38;
        g.rotation.y += dt * 9;
      } else if (k.durum === "dal") {
        // Önce yuvaya dalar, sonra toprağın altından taşa doğru gider (üstünde toz izi).
        const u = Math.min(1, k.t / 0.6);
        g.position.y = -0.8 * Math.min(1, k.t / 0.25);
        g.rotation.y = 0;
        const x = k.x + (k.hx - k.x) * u, z = k.z + (k.hz - k.z) * u;
        k.grup.children[0].visible = k.grup.children[1].visible = u < 0.15;   // yuva toprağı yerinde kalmaz
        k.grup.position.set(x, ZEMIN_Y, z);
        if (u < 1 && Math.random() < dt * 30) this.parcacik("toz", x, ZEMIN_Y + 0.2, z, 2);
      } else {
        g.position.y = Math.max(-0.8, g.position.y - dt * 1.4);
      }
    });
  }
  /** Bekçi/ölçüm: soru yüzünden yerinde tutulan hayvanlar. */
  soruHayvanIdleri() { return [...this.soruHayvanlari]; }
  /** Buraya konacak kart ekranın neresinde görünür (0..1; sol üst köşeden). */
  kartEkranOrani(x: number, z: number): { x: number; y: number } {
    const v = new THREE.Vector3(x, ZEMIN_Y + MADEN_KART_Y, z).project(this.camera);
    return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 };
  }
  /** n. kartı (ve halkasını) dünyadaki yeni yere taşır — kart yürüyen yaratığı izler. */
  madenKartTasi(n: number, x: number, z: number) {
    const k = this.madenKartlar[n];
    if (!k) return;
    k.x = x; k.z = z;
    k.halka.position.x = x; k.halka.position.z = z;
    if (k.durum !== "kapali" && k.durum !== "acik") { k.kart.position.x = x + k.dx; k.kart.position.z = z + k.dz; }
    k.direk?.position.set(x + k.dx, k.direk.position.y, z + k.dz);
  }
  /**
   * 👆 Açık soru kartına (ya da altındaki halkaya) dokunuldu mu (ekran pikseli): kartın sırası ve dünyadaki yeri, değilse null.
   * Eşik kartın ekrandaki boyunun yarısı (en az 32 px); birden çoğu tutarsa en yakını.
   */
  soruKartiDokunus(cx: number, cy: number): { n: number; x: number; z: number } | null {
    const r = this.renderer.domElement.getBoundingClientRect();
    const ekran = (v: THREE.Vector3) => { const q = v.clone().project(this.camera); return { x: r.left + ((q.x + 1) / 2) * r.width, y: r.top + ((1 - q.y) / 2) * r.height, on: q.z < 1 }; };
    let en: { n: number; x: number; z: number } | null = null, enD = Infinity;
    this.madenKartlar.forEach((k, n) => {
      if (k.durum !== "acik") return;
      const ust = ekran(k.kart.position.clone().add(new THREE.Vector3(0, k.kart.scale.y / 2, 0)));
      for (const p of [k.kart.position, new THREE.Vector3(k.x, ZEMIN_Y + 0.3, k.z)]) {
        const e = ekran(p);
        if (!e.on) continue;
        const esik = Math.max(32, Math.abs(e.y - ust.y) * 1.1), d = Math.hypot(e.x - cx, e.y - cy);
        if (d < esik && d < enD) { enD = d; en = { n, x: k.x, z: k.z }; }
      }
    });
    return en;
  }
  /**
   * 📐 Soru kartlarının ekrandaki kutuları (tuvalin sol üstüne göre px; bandın yeri bunlara bakar, `_ciftlikBantYeri.ts`).
   * Kartın DURDUĞU yer, seçiliye yakın boy (× 1.2): uçuş, sallanma, nabız ve seçim sayılmaz (bant onlarla kıpırdamasın).
   */
  soruKartiKutulari(): EkranKutusu[] {
    return this.noktaKutulari([
      ...this.madenKartlar.map((k) => ({ x: k.x + k.dx, y: ZEMIN_Y + k.ky, z: k.z + k.dz, boy: SORU_KART_BOY * 1.2 * k.ol })),
      // 🎯 Elma sorusu: direkte asılı kart (doğru kart büyür: o boy) ve altındaki tabla (çocuk oraya dokunur, orada durur).
      ...this.tablalar.flatMap((t) => [
        { x: t.x + t.levha.dx, y: ZEMIN_Y + TABLA_KART.y, z: t.z + t.levha.dz, boy: TABLA_KART.dogruBoy },
        { x: t.x, y: ZEMIN_Y + 0.5, z: t.z, boy: TABLA_YARICAP * 2 },
      ]),
    ]);
  }
  /** Kartlı soru (tarla, kümes, kovan, köstebek, levhalı taşçık, elma) ekranda mı: kartlar silinene dek. */
  kartliSoruVar(): boolean { return this.madenKartlar.length > 0 || this.tablalar.length > 0; }
  /**
   * 🪧 Harf kartlarının kaplayabileceği EN GENİŞ kutular (seçili / doğru kartın boyu, yükselişi, sallanması dahil; tabla sayılmaz):
   * ekranın üstüne çizilenler (uçan yazı, ödül, ritim) buraya hiç girmez (`_ciftlikKartKoru.ts`).
   */
  harfKutulari(): EkranKutusu[] {
    return this.noktaKutulari([
      ...this.madenKartlar.flatMap((k) => (k.direk ? [0, 0.75] : [0]).map((yuk) => ({ x: k.x + k.dx, y: ZEMIN_Y + k.ky + yuk, z: k.z + k.dz, boy: SORU_KART_BOY * 1.45 * k.ol }))),
      ...this.tablalar.flatMap((t) => [0, 0.4].map((yuk) => ({ x: t.x + t.levha.dx, y: ZEMIN_Y + TABLA_KART.y + yuk, z: t.z + t.levha.dz, boy: TABLA_KART.dogruBoy + 0.1 }))),
    ]);
  }
  /** Bekçi/ölçüm: ekranda O AN çizilen kartlar ve onlardan sonra (üstlerine) çizilebilecek görünür işaretler. */
  kartUstuDenetimi(): { kartlar: EkranKutusu[]; ustundekiler: EkranKutusu[] } {
    const kartlar = [...this.madenKartlar, ...this.tablalar].map((k) => k.kart), kume = new Set<THREE.Object3D>(kartlar), ust: THREE.Sprite[] = [];
    this.scene.traverseVisible((o) => { if (o instanceof THREE.Sprite && !kume.has(o) && o.renderOrder >= Math.min(...kartlar.map((k) => k.renderOrder))) ust.push(o); });
    if (this.hedefSimgeSp?.visible) ust.push(this.hedefSimgeSp);
    if (this.ok.visible) ust.push(this.ok);
    const kutu = (sp: THREE.Sprite) => { const p = sp.getWorldPosition(new THREE.Vector3()), b = sp.getWorldScale(new THREE.Vector3()).y; return { x: p.x, y: p.y, z: p.z, boy: b }; };
    return { kartlar: this.noktaKutulari(kartlar.map(kutu)), ustundekiler: this.noktaKutulari(ust.map(kutu)) };
  }
  /** Kameraya dönük karelerin (orta, boy) ekran kutuları; kameranın arkasındakiler atlanır. */
  private noktaKutulari(kartlar: ReadonlyArray<{ x: number; y: number; z: number; boy: number }>): EkranKutusu[] {
    const el = this.renderer.domElement, tan = Math.tan((this.camera.fov * Math.PI) / 360), v = new THREE.Vector3();
    const out: EkranKutusu[] = [];
    for (const k of kartlar) {
      v.set(k.x, k.y, k.z).applyMatrix4(this.camera.matrixWorldInverse);
      const uzak = -v.z;
      if (uzak <= 0.1) continue;
      const px = el.clientHeight / (2 * uzak * tan), r = (k.boy * px) / 2;
      const x = el.clientWidth / 2 + v.x * px, y = el.clientHeight / 2 - v.y * px;
      out.push({ x0: x - r, y0: y - r, x1: x + r, y1: y + r });
    }
    return out;
  }
  /**
   * 👆 Dokunulan uzak kart parlar (çocuk oraya yürüsün): kart `KART_PARLA_SN` boyunca büyüyüp iner, halkası dolu ve geniş yanar.
   * Yalnız parıltı parçacığı yetmiyordu: 1-2 piksellik beyaz parçacık beyaz kartın üstünde görünmüyordu (22 Aralık 2026, gözle kontrol).
   */
  soruKartiParla(n: number) {
    const k = this.madenKartlar[n];
    if (!k) return;
    k.parla = KART_PARLA_SN;
    this.parcacik("altin", k.x, ZEMIN_Y + 0.4, k.z, 12);
  }
  /** Ses bitti: kartlar tam renk, halkalar nabız atar. */
  madenSoruAc() {
    for (const k of this.madenKartlar) if (k.durum === "kapali") {
      k.durum = "acik";
      (k.kart.material as THREE.SpriteMaterial).color.set(0xffffff);
      this.parcacik("parilti", k.x + k.dx, ZEMIN_Y + 1.3, k.z + k.dz, 5);
    }
  }
  /** Cevap: doğru kart yeşil yanar ve büyür; seçilen yanlışsa söner. `secilen` null = cevapsız. */
  madenSoruSonuc(secilen: number | null, dogru: number) {
    this.madenKartlar.forEach((k, n) => {
      k.durum = n === dogru ? "dogru" : n === secilen ? "yanlis" : "soluk";
      const hm = k.halka.material as THREE.MeshBasicMaterial;
      hm.color.set(n === dogru ? 0x4cd964 : n === secilen ? 0xff6b6b : 0xffffff);
      hm.opacity = n === dogru ? 1 : n === secilen ? 0.8 : 0.12;
      (k.kart.material as THREE.SpriteMaterial).opacity = n === dogru ? 1 : 0.3;
      (k.kart.material as THREE.SpriteMaterial).color.set(0xffffff);
      if (k.direk && n === dogru) this.parcacik("altin", k.x + k.dx, ZEMIN_Y + k.ky, k.z + k.dz, 16);
      k.t = 0;
    });
  }
  /** Kartlar söner (yukarı süzülüp kaybolur). */
  madenSoruSil() {
    for (const k of this.madenKartlar) {
      this.scene.remove(k.kart, k.halka);
      if (k.direk) { this.scene.remove(k.direk); k.direk.geometry.dispose(); }
      const km = k.kart.material as THREE.SpriteMaterial;
      km.map?.dispose(); km.dispose();
      (k.halka.material as THREE.Material).dispose();
    }
    this.madenKartlar = [];
    this.soruHayvanlari = [];
    this.kostebekSil();
  }
  /** Şık taşlarının hücreleri (oyun hangi taşa vurulduğunu buradan değil kendi kaydından bilir; bekçi/ölçüm için). */
  madenSoruHucreleri() { return this.madenKartlar.map((k) => ({ i: k.i, durum: k.durum })); }
  /** Kartın yerinde, seçiliyken ve doğruyken komşusunun harfine değmeyen en büyük boyu (`kartBoySiniri`; ekran yönünde uzaklıkla). */
  private kartSiniri(n: number, boy: number): number {
    const k = this.madenKartlar[n], c = Math.cos(this.kamYaw), s = Math.sin(this.kamYaw), eg = CIFTLIK_KAMERA.EGIM;
    const ara = this.madenKartlar.filter((o) => o !== k).map((o) => {
      const dx = o.x + o.dx - k.x - k.dx, dz = o.z + o.dz - k.z - k.dz;
      return Math.max(Math.abs(dx * c - dz * s), Math.abs((dx * s + dz * c) * Math.sin(eg) - (o.ky - k.ky) * Math.cos(eg)));
    });
    return kartBoySiniri(boy, SORU_KART_BOY * k.ol, ara);
  }
  private madenSoruKare(dt: number) {
    this.kostebekKare(dt);
    if (!this.madenKartlar.length) return;
    const rz = hareketKatsayisi();
    this.madenKartlar.forEach((k, n) => {
      k.t += dt;
      const sm = k.kart.material as THREE.SpriteMaterial;
      const hm = k.halka.material as THREE.MeshBasicMaterial;
      if (k.durum === "kapali" || k.durum === "acik") {
        // Uçuş: yıldızdan yay çizerek taşın tepesine (0.45 sn, büyüyerek).
        const u = Math.min(1, Math.max(0, k.t / 0.45));
        const e = u <= 0 ? 0 : 1 - Math.pow(1 - u, 3);
        const y = 1 + (k.ky - 1) * e + Math.sin(Math.PI * u) * 1.1;
        const sal = u >= 1 ? Math.sin(this.zaman * 2.4 + n * 1.7) * 0.05 * rz : 0;
        k.kart.position.set(k.sx + (k.x + k.dx - k.sx) * e, ZEMIN_Y + y + sal, k.sz + (k.z + k.dz - k.sz) * e);
        if (k.direk) k.direk.visible = u >= 1;
        // Kamera odanın tamamını gösteriyor: kart taştan büyük (1.15) — telefonda resim seçilsin.
        const boy = u <= 0 ? 0.001 : (0.3 + (SORU_KART_BOY - 0.3) * easeOutBack(u)) * k.ol;
        // 🎯 Seçilecek şık önceden GÖRÜNÜR: kartı belirgin büyür, yerdeki halkası dolu ve geniş yanar.
        const secili = k.durum === "acik" && n === this.madenSecili;
        k.kart.scale.setScalar(k.durum === "acik" ? boy * (secili ? 1.32 + 0.06 * Math.sin(this.zaman * 9) : 1 + 0.05 * Math.sin(this.zaman * 5 + n)) : boy);
        hm.opacity = u < 1 ? 0 : secili ? 1 : k.durum === "acik" ? 0.4 + 0.25 * (0.5 + 0.5 * Math.sin(this.zaman * 6 + n)) : 0.35;
        k.halka.scale.setScalar(secili ? 1.35 + 0.08 * Math.sin(this.zaman * 9) : 1);
        if (k.parla && k.parla > 0) {
          k.parla -= dt;
          const p = Math.sin(Math.PI * Math.min(1, Math.max(0, k.parla / KART_PARLA_SN)));   // 0 → 1 → 0
          k.kart.scale.multiplyScalar(1 + 0.4 * p * Math.max(0.5, rz));
          k.halka.scale.setScalar(Math.max(k.halka.scale.x, 1 + 0.6 * p));
          hm.opacity = 1;
        }
        if (u >= 1) k.kart.scale.setScalar(this.kartSiniri(n, k.kart.scale.y));   // 🪧 büyüyen kart komşusunun harfini (ب'nin noktasını) örtmesin
      } else if (k.durum === "dogru") {
        k.kart.scale.setScalar(this.kartSiniri(n, (1.3 + 0.18 * Math.max(0, 1 - k.t * 2) * Math.sin(k.t * 18)) * k.ol));
        // 🪧 Levhadaki doğru harf parlayıp YÜKSELİR.
        if (k.direk) k.kart.position.y = ZEMIN_Y + k.ky + 0.75 * (1 - Math.pow(1 - Math.min(1, k.t / 0.6), 3));
      } else if (k.direk) {
        sm.opacity = Math.max(0.15, sm.opacity - dt * 0.3);   // levhadaki harf yere doğru inmez, yalnız solar
      } else {
        // Yanlış / soluk: kart hafifçe aşağı süzülür.
        k.kart.position.y = Math.max(ZEMIN_Y + 1.3, k.kart.position.y - dt * 0.4);
        sm.opacity = Math.max(0.15, sm.opacity - dt * 0.3);
      }
    });
  }

  // ---- 💥 Patlama (madende doğru taş) ------------------------------------------------
  private patlamaIsik: THREE.PointLight | null = null;
  private patlamaDalga: THREE.Mesh | null = null;
  private patlamaT = -1;
  private patlamaR = 2.3;
  /** Zararsız büyük patlama: ışık çakar, yerde şok halkası yayılır, taş parçaları saçılır, kamera sarsılır. */
  magaraPatlama(i: number, buyuk: boolean) {
    const p = this.magaraDunya(i);
    if (!this.patlamaIsik) { this.patlamaIsik = new THREE.PointLight(0xffe2a0, 0, 9, 1.4); this.scene.add(this.patlamaIsik); }
    if (!this.patlamaDalga) {
      this.patlamaDalga = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      this.scene.add(this.patlamaDalga);
    }
    this.patlamaIsik.position.set(p.x, ZEMIN_Y + 1.2, p.z);
    this.patlamaDalga.position.set(p.x, ZEMIN_Y + 0.08, p.z);
    this.patlamaT = 0;
    this.patlamaR = buyuk ? 2.9 : 1.7;
    this.parcacik("tas", p.x, ZEMIN_Y + 0.6, p.z, buyuk ? 26 : 12);
    this.parcacik("toz", p.x, ZEMIN_Y + 0.3, p.z, buyuk ? 18 : 8);
    this.parcacik("parilti", p.x, ZEMIN_Y + 0.9, p.z, buyuk ? 30 : 12);
    if (buyuk) this.parcacik("altin", p.x, ZEMIN_Y + 0.9, p.z, 16);
    this.catlakGoster(null);
    this.sars(buyuk ? 1.35 : 0.7);
  }
  /** Patlamanın bir halkası kırıldı: o hücrelerden taş parçası + toz (sarsıntısız — sarsıntı merkezde). */
  patlamaHalka(hucreler: number[]) {
    for (const i of hucreler) {
      const p = this.magaraDunya(i);
      this.parcacik("tas", p.x, ZEMIN_Y + 0.6, p.z, 4);
      this.parcacik("toz", p.x, ZEMIN_Y + 0.3, p.z, 2);
      this.parcacik("parilti", p.x, ZEMIN_Y + 0.7, p.z, 2);
    }
  }
  /** Yanlış taş "fıss" der: gri duman, kıvılcım söner. */
  magaraFiss(i: number) {
    const p = this.magaraDunya(i);
    this.parcacik("toz", p.x, ZEMIN_Y + 0.9, p.z, 10);
    this.parcacik("tas", p.x, ZEMIN_Y + 0.6, p.z, 6);
  }
  private patlamaKare(dt: number) {
    if (this.patlamaT < 0 || !this.patlamaIsik || !this.patlamaDalga) return;
    this.patlamaT += dt;
    const t = this.patlamaT;
    this.patlamaIsik.intensity = Math.max(0, 60 * (1 - t / 0.4));
    const u = Math.min(1, t / 0.45);
    const r = 0.3 + (this.patlamaR - 0.3) * (1 - Math.pow(1 - u, 2));
    this.patlamaDalga.scale.setScalar(r);
    (this.patlamaDalga.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - u);
    if (t > 0.5) { this.patlamaT = -1; this.patlamaIsik.intensity = 0; (this.patlamaDalga.material as THREE.MeshBasicMaterial).opacity = 0; }
  }

  // ---- 🦘 Zıplama pilotu: Somurtkan Taşçık ---------------------------------------------
  /**
   * Kutu chibi (öbür hayvanlarla aynı dil): yuvarlak hatlı gri taş, sırtında yosun, iri gözlü "küs" yüz
   * (`tascik` dokusu), iki küçük ayak. Kafasına basılınca yassılır, yüzü sersem olur, başında yıldızlar
   * döner → "puf" → içinden KRİSTAL KELEBEK çıkıp uçar. Mantık `_ciftlikZipla.ts`; burası yalnız çizer.
   */
  private tascikCizim = new Map<number, { g: THREE.Group; govde: THREE.Group; yuz: THREE.Mesh; ayaklar: THREE.Mesh[]; yildizlar: THREE.Sprite[]; kelebek: THREE.Group; kanatlar: THREE.Group[]; golge: THREE.Mesh; halka: THREE.Mesh; sersemYuz: boolean; tas: string;
    /** 💥 Çarpma hamlesi: başladığı an (`zaman`; yoksa −1) ve çocuğa doğru birim yön (kat düzleminde). */
    hamleBas: number; hdx: number; hdz: number;
    /** Gövdenin asıl yüz malzemeleri ve "hıh!" yüzlü kopyası (ilk hamlede kurulur). */
    yuzAsil: THREE.Material | THREE.Material[]; yuzHamle: THREE.Material[] | null; hamleYuz: boolean }>();
  private tascikHalkaGeo: THREE.BufferGeometry | null = null;
  /** Zıplama pilotunda kamera yakın ve çocuğu izler. */
  pilotKamera = false;
  tascikKur(liste: ReadonlyArray<{ id: number; x: number; z: number; tur?: TascikTuru }>, renkler: string[]) {
    this.tascikSil();
    this.tascikHalkaGeo ??= new THREE.TorusGeometry(0.42, 0.05, 6, 28).rotateX(Math.PI / 2);
    for (const t of liste) {
      const g = new THREE.Group(), govde = new THREE.Group();
      govde.rotation.order = "YXZ";   // geri yaslanma (rotation.x) taşçığın BAKTIĞI yöne göre olsun
      // Tür paleti: aynı taş ailesi, üç ton — Taşçık gri + yosun, Çakıl mavimsi + kristal, Koca koyu + liken.
      const tr = t.tur ?? "tascik";
      const [tas, ust, sirt, cikinti] = tr === "cakil" ? ["#8fa3c4", "#a4b6d4", "#7fe3ff", "#c3d2ea"] : (tr === "koca" || tr === "dev") ? ["#7f786e", "#8f887e", "#d0a94a", "#a39c92"] : ["#9c9eac", "#a8aab8", "#6fbf5a", "#b8bac6"];
      const koyu = renkMat((tr === "koca" || tr === "dev") ? "#4d473f" : "#5d5f6b");
      const yuz = yuzluKutu(0.6, 0.48, 0.52, tas, this.yuz("tascik"), 0, 0.3, 0);
      govde.add(yuz);
      // Köşeleri yumuşatan ince katmanlar (taş "yuvarlak" görünsün) + sırt (yosun / kristal / liken) + çıkıntı.
      govde.add(kutu(0.5, 0.08, 0.44, renkMat(ust), 0, 0.58, 0));
      if (tr === "cakil") govde.add(kutu(0.14, 0.2, 0.14, renkMat(sirt), 0.02, 0.7, -0.04), kutu(0.09, 0.12, 0.09, renkMat(sirt), -0.14, 0.66, 0.04));   // sivri kristal
      else govde.add(kutu(0.32, 0.07, 0.26, renkMat(sirt), 0.07, 0.64, -0.06));
      govde.add(kutu(0.12, 0.1, 0.1, renkMat(cikinti), -0.2, 0.6, 0.08));
      if ((tr === "koca" || tr === "dev")) govde.add(kutu(0.2, 0.12, 0.2, renkMat(ust), 0.18, 0.62, 0.1), kutu(0.7, 0.14, 0.6, renkMat(tas), 0, 0.12, 0));       // omuzlu, geniş tabanlı
      const ayaklar = [-0.15, 0.15].map((x) => kutu(0.15, 0.1, 0.18, koyu, x, 0.05, 0.05));
      for (const a of ayaklar) govde.add(a);
      g.add(govde);
      const yildizlar = [0, 1, 2].map(() => { const sp = new THREE.Sprite(this.yildizMat); sp.scale.setScalar(0.24); sp.visible = false; g.add(sp); return sp; });
      // ⚠️ ELİF BA: kristal kelebek yerine BEYAZ GÜVERCİN (gizli; alan adı `kelebek` eski kodla uyumlu kaldı).
      // `renkler` artık yalnız bırakılan kristalin rengini taşır (CiftlikGame `PILOT_MADEN`).
      void renkler;
      const { g: kelebek, kanatlar } = guvercinModeli();
      kelebek.visible = false;
      g.add(kelebek);
      const golge = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.golgeMat);
      golge.rotation.x = -Math.PI / 2; golge.scale.set(0.75, 0.75, 1); golge.position.y = temasGolgeY(0, TASCIK_OLCEK);
      g.add(golge);
      const halka = new THREE.Mesh(this.tascikHalkaGeo!, new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0, depthWrite: false }));
      halka.position.y = 0.04;
      g.add(halka);
      g.position.set(MAGARA.x0 + t.x, ZEMIN_Y, MAGARA.z0 + t.z);
      g.scale.setScalar(TASCIK_OLCEK);
      this.scene.add(g);
      dokula(govde);
      this.tascikCizim.set(t.id, { g, govde, yuz, ayaklar, yildizlar, kelebek, kanatlar, golge, halka, sersemYuz: false, tas, hamleBas: -1, hdx: 0, hdz: 1, yuzAsil: yuz.material, yuzHamle: null, hamleYuz: false });
    }
  }
  tascikSil() {
    for (const c of this.tascikCizim.values()) {
      this.scene.remove(c.g);
      c.golge.geometry.dispose();
      (c.halka.material as THREE.Material).dispose();
    }
    this.tascikCizim.clear();
  }
  /** Her kare: konum, yürüyüş, yassılma, sersem yıldızlar, puf, kelebek. `hedef` = düşerken mıknatısın seçtiği. */
  tascikCiz(liste: ReadonlyArray<{ id: number; x: number; z: number; yon: number; durum: string; t: number; tur?: TascikTuru; can?: number; levha?: boolean }>, hedef: number | null) {
    const rz = hareketKatsayisi();
    for (const t of liste) {
      const c = this.tascikCizim.get(t.id);
      if (!c) continue;
      c.g.position.set(MAGARA.x0 + t.x, ZEMIN_Y, MAGARA.z0 + t.z);
      c.g.visible = t.durum !== "gitti";
      // Boy türden gelir; Koca Taşçık çatlayınca yumuşakça küçülür.
      const ho = TASCIK_OLCEK * tascikOlcegi(t);
      c.g.scale.setScalar(c.g.scale.x + (ho - c.g.scale.x) * 0.2);
      c.golge.position.y = temasGolgeY(0, c.g.scale.y);
      const hm = c.halka.material as THREE.MeshBasicMaterial;
      hm.opacity = hedef === t.id ? 0.6 + 0.35 * Math.sin(this.zaman * 14) : 0;
      if (t.durum === "gez") {
        // Çocuk yaklaşınca (2.6 birim) dönüp ona BAKAR — "küs" yüz görünsün (yürürken sırtı kameraya dönük kalıyordu).
        const px = this.oyuncuX - MAGARA.x0, pz = this.oyuncuZ - MAGARA.z0;
        const hedefYon = Math.hypot(px - t.x, pz - t.z) < 2.6 ? Math.atan2(px - t.x, pz - t.z) : t.yon;
        let fark = hedefYon - c.govde.rotation.y;
        fark = Math.atan2(Math.sin(fark), Math.cos(fark));
        c.govde.rotation.y += fark * 0.18;
        const adim = t.levha ? 0 : Math.sin(this.zaman * 9 + t.id);   // levhasını tutan yerinde durur
        c.govde.position.set(0, Math.abs(adim) * 0.04 * rz, 0);
        c.govde.scale.set(1, 1, 1);
        c.govde.rotation.x = 0;
        c.ayaklar[0].position.z = 0.05 + adim * 0.06; c.ayaklar[1].position.z = 0.05 - adim * 0.06;
        c.golge.visible = true;
        this.tascikHamleCiz(c, t, px, pz);
      } else if (t.durum === "sevin") {
        // 🎉 Kelimesi bilindi: yassılmadan yerinde zıplayıp döner, başında yıldızlar.
        const h = Math.abs(Math.sin(t.t * 9));
        c.govde.scale.set(1, 1, 1);
        c.govde.position.set(0, h * 0.26 * Math.max(0.4, rz), 0);
        c.govde.rotation.x = 0; c.govde.rotation.y += 0.09 * rz; c.hamleBas = -1; c.hamleYuz = false;
        c.yildizlar.forEach((y, i) => {
          y.visible = true;
          const a = this.zaman * 6 + (i * Math.PI * 2) / 3;
          y.position.set(Math.cos(a) * 0.42, 0.75 + h * 0.2, Math.sin(a) * 0.42);
        });
      } else if (t.durum === "sersem") {
        // Yassılma: 0.12 sn'de basılır, sonra yayla hafif titrer (hacim korunur: x·y·z ≈ 1).
        const u = Math.min(1, t.t / 0.12);
        const sy = 1 - 0.62 * u + Math.sin(t.t * 22) * 0.06 * Math.max(0, 1 - t.t * 1.5);
        const sx = 1 / Math.sqrt(Math.max(0.3, sy));
        c.govde.scale.set(sx, sy, sx);
        c.govde.position.y = 0;
        c.govde.rotation.x = 0; c.govde.position.x = 0; c.govde.position.z = 0; c.hamleBas = -1; c.hamleYuz = false;
        if (!c.sersemYuz) { const m = dokuluMat(renkMat(c.tas)); c.yuz.material = [m, m, m, m, this.yuz("tascikSersem"), m]; c.sersemYuz = true; }
        // Başında dönen üç yıldız.
        c.yildizlar.forEach((y, i) => {
          y.visible = true;
          const a = this.zaman * 6 + (i * Math.PI * 2) / 3;
          y.position.set(Math.cos(a) * 0.32, 0.45 + Math.sin(this.zaman * 4 + i) * 0.04, Math.sin(a) * 0.32);
        });
      } else if (t.durum === "puf") {
        const u = Math.min(1, t.t / 0.35);
        c.govde.scale.setScalar(Math.max(0.001, 1 - u));
        for (const y of c.yildizlar) y.visible = false;
        c.golge.scale.setScalar(0.75 * (1 - u * 0.6));
      } else if (t.durum === "kelebek") {
        c.govde.visible = false;
        c.golge.visible = false;
        c.kelebek.visible = true;
        // Sarmal çizerek yükselir, kanat çırpar; sonda küçülüp kaybolur.
        const u = t.t;
        c.kelebek.position.set(Math.sin(u * 3.2) * 0.5 * u, 0.45 + u * 1.7, Math.cos(u * 3.2) * 0.35 * u);
        c.kelebek.rotation.y = u * 3.2;
        const ac = Math.sin(this.zaman * 18) * 0.9;
        c.kanatlar[0].rotation.z = ac; c.kanatlar[1].rotation.z = -ac;
        c.kelebek.scale.setScalar(Math.min(1.3, 0.5 + u * 2) * Math.max(0.001, Math.min(1, (1.8 - u) / 0.35)));
      }
    }
  }
  /**
   * 💥 Gezen taşçığın çarpma görüntüsü (her kare, `tascikCiz`). Kural yok: yalnız uzaklığa ve `tascikCarpti`nın
   * başlattığı hamleye bakar. (1) Çocuk dokunulmaz DEĞİLKEN çarpma yarıçapına yaklaşınca taşçık çömelir ve geri
   * yaslanır ("geliyorum": çocuk kaçabilsin), yüzü "hıh!" olur. (2) Çarpınca çocuğa doğru kısa atılır (uzayarak),
   * sonra ezilerek geri çekilir.
   */
  private tascikHamleCiz(c: { govde: THREE.Group; yuz: THREE.Mesh; tas: string; hamleBas: number; hdx: number; hdz: number; yuzAsil: THREE.Material | THREE.Material[]; yuzHamle: THREE.Material[] | null; hamleYuz: boolean },
    t: { x: number; z: number; tur?: TascikTuru; can?: number }, px: number, pz: number) {
    const C = CARPMA;
    let kizgin = false;
    const e = c.hamleBas >= 0 ? this.zaman - c.hamleBas : -1;
    if (e >= 0 && e < C.atilSn + C.cekilSn) {
      // Atılma (ileri + uzama) → geri çekilme (ezilerek). Yerel +z taşçığın baktığı yön (çocuğa döner).
      let ileri: number;
      if (e < C.atilSn) {
        const k = e / C.atilSn;
        ileri = 1 - (1 - k) * (1 - k);
        const sz = 1 + C.uzama * ileri, yan = 1 / Math.sqrt(sz);
        c.govde.scale.set(yan, yan, sz);
      } else {
        const g = (e - C.atilSn) / C.cekilSn;
        ileri = 1 - g;
        const sy = 1 - 0.2 * Math.sin(Math.PI * g), yan = 1 / Math.sqrt(sy);
        c.govde.scale.set(yan, sy, yan);
      }
      c.govde.position.x = c.hdx * C.atilBoy * ileri;
      c.govde.position.z = c.hdz * C.atilBoy * ileri;
      kizgin = true;
    } else {
      if (e >= C.atilSn + C.cekilSn + C.yuzSn) c.hamleBas = -1;
      else if (e >= 0) kizgin = true;
      // Gerilme: yalnız çocuk dokunulmaz değilken (yanıp sönerken taşçık "dinlenir").
      if (!this.carpmaSuruyor) {
        const esik = TASCIK.carpmaYaricap * tascikOlcegi(t);
        const u = Math.hypot(px - t.x, pz - t.z);
        const y = Math.max(0, Math.min(1, (esik + C.gerilPay - u) / C.gerilPay));
        if (y > 0) {
          const sy = 1 - C.gerilCokme * y, yan = 1 / Math.sqrt(sy);
          c.govde.scale.set(yan, sy, yan);
          c.govde.rotation.x = -C.gerilYaslan * y * hareketKatsayisi();
          c.govde.position.x += Math.sin(this.zaman * 38) * 0.012 * y * hareketKatsayisi();
          if (y > 0.35) kizgin = true;
        }
      }
    }
    if (kizgin !== c.hamleYuz) {
      if (kizgin && !c.yuzHamle) {
        const asil = Array.isArray(c.yuzAsil) ? c.yuzAsil : [c.yuzAsil, c.yuzAsil, c.yuzAsil, c.yuzAsil, c.yuzAsil, c.yuzAsil];
        c.yuzHamle = asil.slice();
        c.yuzHamle[4] = this.yuz("tascikHamle");
      }
      c.yuz.material = kizgin ? c.yuzHamle! : c.yuzAsil;
      c.hamleYuz = kizgin;
    }
  }

  /**
   * 💥 Taşçık çocuğa çarptı (yalnız görüntü; kural `CiftlikGame` → `degdiMi`). `x, z` taşçığın kat içi yeri.
   * Taşçık çocuğa doğru atılır; çarpma noktasında kıvılcım + toz; ekran sarsılır; çocuk parlar, sonra
   * dokunulmazlık boyunca (`KALP.dokunulmazSn`) yanıp söner.
   */
  tascikCarpti(id: number, x: number, z: number) {
    const ox = this.oyuncuX - MAGARA.x0, oz = this.oyuncuZ - MAGARA.z0;
    const dx = ox - x, dz = oz - z, u = Math.hypot(dx, dz) || 1;
    const c = this.tascikCizim.get(id);
    if (c) { c.hamleBas = this.zaman; c.hdx = dx / u; c.hdz = dz / u; }
    const wx = MAGARA.x0 + (x + ox) / 2, wz = MAGARA.z0 + (z + oz) / 2;
    this.parcacik("parilti", wx, ZEMIN_Y + 0.55, wz, CARPMA.kivilcim);
    this.parcacik("toz", wx, ZEMIN_Y + 0.2, wz, CARPMA.toz);
    this.sars(CARPMA.sars);
    this.carpmaT = 0;
    this.carpmaBas = performance.now();
  }
  /** Çocuğun çarpmadan beri geçen süresi (sn); dokunulmazlık bitince −1 (yanıp sönme yok). */
  private carpmaT = -1;
  private carpmaBas = 0;
  private get carpmaSuruyor() { return this.carpmaT >= 0; }
  /** Çocuğun parlayabilen malzemeleri ve asıl emissive renkleri (ilk çarpmada toplanır; siluet parçaları hariç). */
  private oyuncuIsik: Array<{ m: THREE.MeshLambertMaterial; asil: THREE.Color }> | null = null;
  /** Her kare: çarpmanın parlaması ve yanıp sönmesi; süre bitince asıl renkler geri gelir. */
  private carpmaKare(dt: number) {
    if (this.carpmaT < 0) return;
    if (!this.oyuncuIsik) {
      const liste: Array<{ m: THREE.MeshLambertMaterial; asil: THREE.Color }> = [];
      const kopyalar = new Map<THREE.Material, THREE.MeshLambertMaterial>();
      this.oyuncu.govde.traverse((o) => {
        const me = o as THREE.Mesh;
        if (!me.isMesh || o.userData.siluet) return;
        // ⚠️ Malzemeler renge göre ORTAK önbellekten gelir (`renkMat`): asılını boyamak aynı renkli başka
        // karakterleri de (kedinin tasması, köylünün aleti) yanıp söndürüyordu. Çocuğa KENDİ kopyası takılır.
        const kopya = (m: THREE.Material): THREE.Material => {
          const l = m as THREE.MeshLambertMaterial;
          if (!l.emissive) return m;
          let k = kopyalar.get(m);
          if (!k) { k = l.clone(); kopyalar.set(m, k); liste.push({ m: k, asil: k.emissive.clone() }); }
          return k;
        };
        me.material = Array.isArray(me.material) ? me.material.map(kopya) : kopya(me.material);
      });
      this.oyuncuIsik = liste;
    }
    // Süre DUVAR SAATİYLE sayılır: dokunulmazlık kuralı da öyle (`performance.now() - pl.degdi`); sahne zamanı
    // yavaş karede geride kalıp çocuk yanıp sönerken çarpılabiliyordu.
    void dt;
    this.carpmaT = Math.max(0, (performance.now() - this.carpmaBas) / 1000);
    const t = this.carpmaT;
    const L = this.oyuncuIsik;
    if (t >= KALP.dokunulmazSn) {
      for (const k of L) k.m.emissive.copy(k.asil);
      this.carpmaT = -1;
      return;
    }
    if (t < CARPMA.parlamaSn) {
      const [r, g, b] = CARPMA.parlama;
      for (const k of L) k.m.emissive.setRGB(r, g, b);
      return;
    }
    // Hareketi azaltan cihazda yanıp sönmez, süre boyunca soluk kalır.
    const soluk = hareketKatsayisi() < 0.5 || Math.floor((t - CARPMA.parlamaSn) * CARPMA.yanipHz * 2) % 2 === 0;
    const [r, g, b] = CARPMA.soluk;
    for (const k of L) { if (soluk) k.m.emissive.setRGB(r, g, b); else k.m.emissive.copy(k.asil); }
  }

  /** Kafasına basıldı: toz halkası + yıldız kıvılcımı + küçük sarsıntı. */
  tascikBasildi(x: number, z: number) {
    const wx = MAGARA.x0 + x, wz = MAGARA.z0 + z;
    this.parcacik("toz", wx, ZEMIN_Y + 0.15, wz, 10);
    this.parcacik("parilti", wx, ZEMIN_Y + 0.6, wz, 8);
    this.sars(0.4);
  }
  /** "Puf": beyaz duman bulutu + parıltı (kabuk dağılır). */
  tascikPuf(x: number, z: number) {
    const wx = MAGARA.x0 + x, wz = MAGARA.z0 + z;
    this.parcacik("toz", wx, ZEMIN_Y + 0.35, wz, 16);
    this.parcacik("parilti", wx, ZEMIN_Y + 0.5, wz, 14);
    this.parcacik("tas", wx, ZEMIN_Y + 0.4, wz, 6);
  }

  // ---- ↩️ geri sekme ----------------------------------------------------------------
  private sekme: { fx: number; fz: number; tx: number; tz: number; t: number; sure: number; yuru?: true; sonra?: "koy" | "ada" } | null = null;
  /**
   * 🌑 GEÇİŞ KARARMASI (24 Kasım 2026, denetçi: ışınlanma hissi kalmasın). Köye giriş ve çıkışta çocuk kısa bir otomatik
   * adım atarken (`gecisBaslat`) ekran ≈0,3 sn kararır; öbür tarafta ≈0,3 sn açılır. `karartma` 0 (açık) … 1 (siyah);
   * kameranın önündeki siyah perde (`gecisPerdesi`). Geçiş yarım kalırsa (ışınlama, pencere) perde kendiliğinden açılır.
   */
  private karartma = 0;
  private karartmaHedef = 0;
  private gecisPerdesi: THREE.Mesh | null = null;
  /** Geçiş adımı bitti: oyun bir sonraki sorguda (`koyYoluSonu` / `koydenCiktiMi`) geçişi yapar. */
  private gecisHazir: "koy" | "ada" | null = null;
  /**
   * Çocuk yumuşakça bir adım geri seker (yüzü aynı yöne bakar). Madendeki soruda: yıldız patlayınca
   * çocuk şık taşından uzaklaşır — düğmeye art arda vuran parmak (kazara) cevap veremez, çocuk
   * seçtiği taşa YÜRÜMEK zorunda kalır (elma tablalarındaki "başta hiçbir tablanın içinde olma").
   */
  geriSek(tx: number, tz: number, sure = 0.3) {
    this.sekme = { fx: this.oyuncuX, fz: this.oyuncuZ, tx, tz, t: 0, sure };
  }
  get sekiyor() { return !!this.sekme; }
  /**
   * Süren geri sekmeyi keser. Çocuğu başka yere TAŞIYAN her şey önce bunu çağırır: yoksa sekme, konumu kendi
   * hedefine doğru ezmeyi sürdürür ve çocuk eski yerine geri döner (21 Kasım 2026, kapı klibi: madende bayılan
   * çocuk "girişte dinlendin" yazısına rağmen taşçıkların yanında kalıyordu).
   */
  sekmeBitir() { this.sekme = null; this.gecisHazir = null; }
  /** Köy geçişi (kararma adımı ya da içeri yürüyüş) sürüyor mu: eylem düğmesi o sırada iş yapmaz. */
  get gecisSuruyor() { return !!this.sekme?.yuru || !!this.gecisHazir; }
  /** Durgunlukta (pencere, soru, ara sahne) süren kararma adımı bırakılır: perde kendiliğinden açılır, çocuk yerinde durur. */
  gecisIptal() { if (this.sekme?.sonra) this.sekme = null; this.gecisHazir = null; }
  /** Süren sekmeyi HEDEFİNDE bitirir (ör. köye girişin içeri yürüyüşü sürerken ara sahne başlarsa: çocuk yerinde dursun). */
  sekmeTamamla() { const k = this.sekme; if (k) { this.oyuncuX = k.tx; this.oyuncuZ = k.tz; this.sekme = null; } }
  /**
   * 🚶 İçeri yürüyüş (24 Kasım 2026): çocuk ekranın kenarının ötesinden (fx, fz) bulunduğu yere kısa bir otomatik adımla
   * yürür (bacakları yürür, yüzü aynı yöne). Köye varışta güney kenarından, çiftliğe dönüşte kuzey kenarından girmiş gibi.
   * Sürerken köy tetikleri uyur (`koyYoluSonu`, `koydenCiktiMi`): başlangıç noktası tetiğin ötesinde olabilir.
   */
  private iceriYuru(fx: number, fz: number, sure: number) {
    this.sekme = { fx, fz, tx: this.oyuncuX, tz: this.oyuncuZ, t: 0, sure, yuru: true };
    this.oyuncuX = fx; this.oyuncuZ = fz;
    // Öbür taraftan kararmış gelindi: ekran yürüyüşle birlikte açılır.
    this.karartma = 1; this.karartmaHedef = 0;
  }
  /** 🌑 Geçiş adımı: çocuk `dz` kadar yürür (≈0,3 sn), ekran kararır; bitince `gecisHazir` (oyun geçişi yapar). */
  private gecisBaslat(dz: number, sonra: "koy" | "ada") {
    this.sekme = { fx: this.oyuncuX, fz: this.oyuncuZ, tx: this.oyuncuX, tz: this.oyuncuZ + dz, t: 0, sure: GECIS_SN, yuru: true, sonra };
    this.karartmaHedef = 1;
  }
  /** Perdeyi `karartmaHedef`e doğru sürer (kamera güncellemesinde, her karede). */
  private karartmaGuncelle(dt: number) {
    if (this.karartmaHedef > 0 && !this.sekme?.sonra && !this.gecisHazir) this.karartmaHedef = 0;   // yarım kalan geçiş
    const f = this.karartmaHedef - this.karartma;
    this.karartma += Math.sign(f) * Math.min(Math.abs(f), Math.max(0, dt) / GECIS_SN);
    if (!this.gecisPerdesi && this.karartma > 0) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }));
      m.position.set(0, 0, -0.15); m.renderOrder = 100000; m.frustumCulled = false;
      this.camera.add(m);
      if (!this.camera.parent) this.scene.add(this.camera);
      this.gecisPerdesi = m;
    }
    if (this.gecisPerdesi) {
      (this.gecisPerdesi.material as THREE.MeshBasicMaterial).opacity = this.karartma;
      this.gecisPerdesi.visible = this.karartma > 0.002;
    }
  }

  /**
   * 🏘️ KÖYE GİDİYORUM HİSSİ (kullanıcı, 23 Kasım 2026; 24 Kasım 2026'da yeni köy yoluna taşındı): köy yolunun başında
   * (Doğu Adası ana yolunun kuzeyi, köprünün hemen ötesi) köy tabelası (üstünde küçük bir ev: beyaz duvar, kırmızı dam),
   * yol boyunca fenerler, kuzey ucunda tahta köy kapısı. Güney yolu şimdilik kapalı: patikanın başında boş 🚧 tabelası,
   * yolun sonunda kapalı ahşap kapı (geçilmezliği haritada: `GUNEY_KAPISI` çit). Yalnız süs: ince direkler yürümeyi kesmez.
   */
  private koyYoluSusleri(opak: Tampon, dolu: (x: number, z: number) => boolean) {
    const y0 = ZEMIN_Y, A = this.atlas;
    /** Ev simgeli tahta levha: (cx, y) ortası, yüzü kameraya (güney). */
    const levha = (cx: number, y: number, z: number, en: number) => {
      kutuEkle(opak, A, "tezgah", cx - en / 2, y, z - 0.06, cx + en / 2, y + 0.42, z + 0.04);
      kutuEkle(opak, A, "ev_beyaz", cx - 0.12, y + 0.07, z + 0.04, cx + 0.12, y + 0.24, z + 0.08);
      kutuEkle(opak, A, "cati", cx - 0.17, y + 0.24, z + 0.04, cx + 0.17, y + 0.31, z + 0.09);
      kutuEkle(opak, A, "cati", cx - 0.1, y + 0.31, z + 0.04, cx + 0.1, y + 0.36, z + 0.09);
    };
    /** 🚧 Kırmızı-beyaz çizgili "kapalı" levhası: (cx, y) ortası, yüzü kameraya. */
    const kapali = (cx: number, y: number, z: number, en: number) => {
      const n = 5, w = en / n;
      for (let i = 0; i < n; i++) kutuEkle(opak, A, i % 2 ? "ev_beyaz" : "tente_k", cx - en / 2 + i * w, y, z - 0.05, cx - en / 2 + (i + 1) * w, y + 0.22, z + 0.05);
    };
    const fener = (x: number, z: number) => {
      if (dolu(x, z)) return;
      kutuEkle(opak, A, "kutuk_yan", x - 0.06, y0, z - 0.06, x + 0.06, y0 + 1.25, z + 0.06);
      kutuEkle(opak, A, "kutuk_yan", x - 0.06, y0 + 1.18, z - 0.06, x + 0.24, y0 + 1.27, z + 0.06);
      kutuEkle(opak, A, "fener_lamba", x + 0.1, y0 + 0.92, z - 0.08, x + 0.26, y0 + 1.16, z + 0.08);
    };
    // Köy tabelası: direk + iki levha (üstteki köyü gösterir, alttaki yukarıyı gösteren ok gibi sivri uçlu).
    // ⚠️ ELİF BA: direk levhanın üstüne taşmaz (taşınca levhalarla haça benziyordu); güney tabelası da öyle.
    const T = KOY_TABELASI;
    kutuEkle(opak, A, "kutuk_yan", T.x - 0.07, y0, T.z - 0.07, T.x + 0.07, y0 + 1.5, T.z + 0.07);
    levha(T.x, y0 + 1.22, T.z + 0.1, 0.8);
    kutuEkle(opak, A, "tezgah", T.x - 0.06, y0 + 1.06, T.z + 0.04, T.x + 0.06, y0 + 1.14, T.z + 0.12);
    kutuEkle(opak, A, "tezgah", T.x - 0.16, y0 + 0.94, T.z + 0.04, T.x + 0.16, y0 + 1.06, T.z + 0.12);
    kutuEkle(opak, A, "tezgah", T.x - 0.3, y0 + 0.66, T.z + 0.04, T.x + 0.3, y0 + 0.94, T.z + 0.12);
    // Köy yolu boyunca kıyıda karşılıklı fenerler.
    const ox0 = KOY_YOLU.x0 - 0.35, ox1 = KOY_YOLU.x1 + 1.35;
    for (const [x, z] of [[ox0, 10.5], [ox1, 8.5], [ox0, 4.5], [ox1, 2.5], [ox0, 0.5]] as const) fener(x, KOY_YOLU.z0 + z);
    // Köy kapısı: yolun ORTASINDA (`KOY_KAPISI_Z`) iki kalın direk, üstte kiriş ve küçük dam, ortada ev simgeli levha (yüzü
    // güneye: yukarı yürüyen çocuk onu görerek gelir). Çocuk kemerden geçer, yol kenara dek sürer (24 Kasım 2026).
    {
      const kz = KOY_KAPISI_Z, kx0 = KOY_YOLU.x0 - 0.3, kx1 = KOY_YOLU.x1 + 1.3;
      for (const x of [kx0, kx1]) {
        kutuEkle(opak, A, "kutuk_yan", x - 0.14, y0, kz - 0.14, x + 0.14, y0 + 2.5, kz + 0.14);
        kutuEkle(opak, A, "tas", x - 0.2, y0, kz - 0.2, x + 0.2, y0 + 0.3, kz + 0.2);
      }
      kutuEkle(opak, A, "kutuk_yan", kx0 - 0.3, y0 + 2.5, kz - 0.16, kx1 + 0.3, y0 + 2.75, kz + 0.16);
      kutuEkle(opak, A, "cati", kx0 - 0.45, y0 + 2.75, kz - 0.32, kx1 + 0.45, y0 + 2.9, kz + 0.32);
      kutuEkle(opak, A, "cati", kx0 - 0.1, y0 + 2.9, kz - 0.18, kx1 + 0.1, y0 + 3.02, kz + 0.18);
      levha((kx0 + kx1) / 2, y0 + 2.02, kz + 0.2, 1.0);
    }
    // 🚧 Güney: patikanın başında boş tabela (ileride başka yere gidecek; şimdilik çizgili "kapalı" levhası).
    const G = GUNEY_TABELASI;
    if (!dolu(G.x, G.z)) {
      kutuEkle(opak, A, "kutuk_yan", G.x - 0.07, y0, G.z - 0.07, G.x + 0.07, y0 + 1.3, G.z + 0.07);
      kutuEkle(opak, A, "tezgah", G.x - 0.4, y0 + 0.95, G.z + 0.04, G.x + 0.4, y0 + 1.37, G.z + 0.12);
      kapali(G.x, y0 + 1.05, G.z + 0.17, 0.66);
    }
    // 🚧 Güney yolunun sonunda kapalı ahşap kapı: haritadaki çit sırasının (`GUNEY_KAPISI`) üstünde iki kalın direk, yolun
    // önünde çakılı kalaslar ve çizgili "kapalı" levhası. Direk ve kalaslar karenin kuzey yarısında (çocuk önüne kadar gelir).
    {
      const kz = GUNEY_KAPISI.z + 0.45, kx0 = GUNEY_YOLU.x0 - 0.05, kx1 = GUNEY_YOLU.x1 + 1.05;
      for (const x of [kx0, kx1]) kutuEkle(opak, A, "kutuk_yan", x - 0.14, y0, kz - 0.14, x + 0.14, y0 + 1.7, kz + 0.14);
      for (const yy of [0.25, 0.7, 1.15]) kutuEkle(opak, A, "tahta", kx0, y0 + yy, kz - 0.08, kx1, y0 + yy + 0.3, kz + 0.04);
      kutuEkle(opak, A, "tahta", kx0 + 0.1, y0 + 0.3, kz + 0.04, kx1 - 0.1, y0 + 0.42, kz + 0.1);
      kapali((kx0 + kx1) / 2, y0 + 1.5, kz + 0.1, 1.2);
    }
  }

  /**
   * 🌄 KENARIN ÖTESİ (kullanıcı, 24 Kasım 2026: *"toprak harita sonuna kadar gitsin"*, *"güney yolu da sanki denize
   * çıkıyor"*). İki yol haritanın kenarına KARADA varır ve kenarın ötesinde kara sürer: çimenli toprak, kıyısı kum, yol
   * devam eder, uzaklaştıkça ağaç sırası ve hafif yamaç. YALNIZ GÖRÜNTÜ: harita bloğu, yürünürlük, ağaç ve yabani dağılımı
   * değişmez. Kuzeyde köy çayırının (`KOY_CAYIRI`) devamı (ana adanın tarafından bakan eski kamera da boşluk görmesin diye
   * derin). Güneyde kamera kenarda durur (ekranın alt kenarı yalnız `GUNEY_KAM_PAY` geçer): kapının çevresinde haritanın
   * son sıralarındaki deniz kareleri çalı çiti ve kumla örtülür (yürünmez oldukları görünsün), kumsal çimenle boyanır.
   */
  private kenarOtesi(opak: Tampon, kesik: Tampon, ms: Mevsim) {
    const A = this.atlas, h = this.harita, UY = YONLER[2];
    const cimen = (yon: number) => yuzDokuAdi(BL.CIMEN, yon, ms), yaprak = (yon: number) => yuzDokuAdi(BL.YAPRAK, yon, ms);
    const yolDoku = (yon: number) => (yon === 2 ? "yol" : "toprak");
    const sayi = (x: number, z: number) => { const f = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return f - Math.floor(f); };
    const agac = (x: number, z: number, y: number, r: number) => {
      const boy = 1.5 + r * 1.4;
      kutuEkle(opak, A, "kutuk_yan", x + 0.38, y, z + 0.38, x + 0.62, y + boy, z + 0.62);
      kutuEkle(kesik, A, yaprak, x - 0.25, y + boy - 0.4, z - 0.25, x + 1.25, y + boy + 1.1, z + 1.25);
      kutuEkle(kesik, A, yaprak, x + 0.1, y + boy + 1.1, z + 0.1, x + 0.9, y + boy + 1.7, z + 0.9);
    };
    /** Harita dışı bir sıra: x0..x1 kara (uçları kum), `yolX` ve sağındaki kare yol; `uzak` kenardan kaçıncı sıra. */
    const sira = (z: number, x0: number, x1: number, yolX: number, uzak: number) => {
      for (let x = x0; x <= x1; x++) {
        const r = sayi(x, z), yol = x === yolX || x === yolX + 1, kiyi = x === x0 || x === x1;
        const yoldan = Math.min(Math.abs(x - yolX), Math.abs(x - yolX - 1));
        const yuk = ZEMIN_Y + (yol || kiyi || yoldan < 3 ? 0 : Math.min(1.5, Math.max(0, (uzak - 5) * 0.25)));
        kutuEkle(opak, A, yol ? yolDoku : kiyi ? "kum" : cimen, x, 0, z, x + 1, yuk, z + 1);
        if (yol || kiyi) continue;
        if (yoldan >= 2 && uzak >= 3 && r < 0.36) agac(x, z, yuk, r);
        else if (r > 0.8) caprazEkle(kesik, A, r > 0.93 ? "cicek_k" : r > 0.87 ? "cicek_s" : "ot", x, yuk, z, 0.8);
      }
    };
    // ⬆️ Kuzey: köy yolu çayırının devamı (uzaklaştıkça birer kare genişler).
    const [kb, kd] = KOY_CAYIRI[0];
    for (let uzak = 1; uzak <= 14; uzak++) { const g = Math.floor(uzak / 2); sira(-uzak, kb - g, kd + g, KOY_YOLU.x0, uzak); }
    // ⬇️ Güney: kapının çevresi (haritanın son sıraları) ve kenarın ötesi; yolun ortasından açılan bir yelpaze.
    const orta = GUNEY_YOLU.x0 + 1, yari = (z: number) => 5 + (z - (D - 5)) * 0.9;
    for (let z = D - 5; z < D; z++) for (let x = Math.ceil(orta - yari(z)); x < orta + yari(z); x++) {
      if (!haritadaMi(x, z) || (x >= GUNEY_YOLU.x0 && x <= GUNEY_YOLU.x1)) continue;
      const kenar = x + 0.5 < orta - yari(z) + 1 || x + 0.5 > orta + yari(z) - 1;
      const i = kix(x, z);
      if (h.yuzey[i] === 1) {
        if (h.kopruKareleri.some((k) => k.x === x && k.z === z)) continue;
        // Deniz karesi: kıyıda kum, içeride çimen üstünde çalı çiti (yürünmez; görüntü).
        kutuEkle(opak, A, kenar ? "kum" : cimen, x, 0, z, x + 1, ZEMIN_Y, z + 1);
        if (!kenar) kutuEkle(kesik, A, yaprak, x + 0.05, ZEMIN_Y, z + 0.1, x + 0.95, ZEMIN_Y + 0.75 + sayi(x, z) * 0.3, z + 0.9);
      } else if (!kenar && h.yuzey[i] === ZEMIN_Y && blokAl(h, x, 1, z) === BL.KUM) {
        // Kumsal karesi (yürünür): çimenle boyanır, kara kesintisiz dursun.
        const y1 = ZEMIN_Y + 0.012;
        opak.yuz([[x, y1, z + 1], [x + 1, y1, z + 1], [x + 1, y1, z], [x, y1, z]], UY.n, A.uv(cimen(2)), [1, 1, 1, 1]);
      }
    }
    for (let uzak = 1; uzak <= 7; uzak++) {
      const z = D - 1 + uzak, y = yari(z);
      sira(z, Math.ceil(orta - y), Math.floor(orta + y), GUNEY_YOLU.x0, uzak);
    }
  }

  // ---- Yayla yolu ----------------------------------------------------------
  private yaylaNoktaGecer(x: number, z: number): boolean {
    const y = this.yaylaYolV;
    if (!y) return false;
    // Güney ucundan (başlangıç) çıkılabilir.
    if (z >= YAYLA.uzun - 0.02) return x > 1 && x < YAYLA.gen - 1 && z < YAYLA.uzun + 0.8;
    return yolYurunur(yolHucre(y, Math.floor(x), Math.floor(z), this.yaylaKapi));
  }
  private yaylaGovdeGecer(x: number, z: number, r: number) {
    return this.yaylaNoktaGecer(x - r, z - r) && this.yaylaNoktaGecer(x + r, z - r) && this.yaylaNoktaGecer(x - r, z + r) && this.yaylaNoktaGecer(x + r, z + r);
  }
  yayladanCiktiMi() { return this.yaylada && this.oyuncuZ - YAYLA.z0 > YAYLA.uzun + 0.35; }
  /** Çocuğun yoldaki yeri (yerel z) — kapı sorusu ve çayır için. */
  yaylaYerelZ() { return this.oyuncuZ - YAYLA.z0; }

  private yaylaKur(y: Yol, kapiAcik: boolean) {
    const eski = this.yaylaGrup;
    if (eski) {
      this.scene.remove(eski);
      eski.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | undefined;
        // ⚠️ Paylaşılan malzemeler (dünya, bitki, ÜRÜN, su) atılmaz — urunMat bir dönem
        // listede yoktu ve kapı her açılışında bütün çiftliğin ürün malzemesi atılıyordu.
        if (mat && mat !== this.opakMat && mat !== this.kesikMat && mat !== this.bitkiMat && mat !== this.urunMat && mat !== this.suMat) mat.dispose();
      });
    }
    this.yaylaYolV = y; this.yaylaKapi = kapiAcik;
    const G = new THREE.Group();
    G.position.set(YAYLA.x0, ZEMIN_Y, YAYLA.z0);
    const opak = new Tampon(), su = new Tampon();
    const M = new ModelDunyasi();
    const ms = this.mevsim;
    const cimen = (yon: number) => yuzDokuAdi(BL.CIMEN, yon, ms);
    const { gen, uzun } = YAYLA;
    for (let z = -4; z < uzun + 6; z++) for (let x = -6; x < gen + 6; x++) {
      const ic = x >= 0 && x < gen && z >= 0 && z < uzun;
      const h = ic ? yolHucre(y, x, z, kapiAcik) : "cimen";
      const f = Math.sin(x * 12.99 + z * 78.23) * 437.5, fr = f - Math.floor(f);
      if (h === "su") {
        kutuEkle(opak, this.atlas, "kum", x, -1, z, x + 1, -0.35, z + 1);
        kutuEkle(su, this.atlas, "su", x, -0.45, z, x + 1, -0.15, z + 1);
        continue;
      }
      kutuEkle(opak, this.atlas, cimen, x, -1, z, x + 1, 0, z + 1);
      if (!ic) {
        // Yolun iki yanı: tepeler (kaya + çimen) — yaylanın dağ yolu olduğu belli olsun.
        const uzaklik = Math.min(Math.abs(x + 0.5), Math.abs(x - gen + 0.5));
        if (uzaklik > 1.5 && fr < 0.55) kutuEkle(opak, this.atlas, cimen, x, 0, z, x + 1, 0.5 + Math.min(3, uzaklik * 0.6) * fr, z + 1);
        else if (fr > 0.82) M.koy(digerSablon("cicekK"), x + 0.5, 0, z + 0.5, fr * 6, 1.1, 0);
        continue;
      }
      switch (h) {
        case "cit":
          if (z === y.kapiZ) {
            kutuEkle(opak, this.atlas, "kutuk_yan", x + 0.42, 0, z + 0.42, x + 0.58, 0.9, z + 0.58);
            kutuEkle(opak, this.atlas, "cit", x, 0.35, z + 0.44, x + 1, 0.47, z + 0.56);
            kutuEkle(opak, this.atlas, "cit", x, 0.65, z + 0.44, x + 1, 0.77, z + 0.56);
          } else {
            kutuEkle(opak, this.atlas, "kutuk_yan", x + 0.42, 0, z + 0.42, x + 0.58, 0.9, z + 0.58);
            kutuEkle(opak, this.atlas, "cit", x + 0.44, 0.35, z, x + 0.56, 0.47, z + 1);
            kutuEkle(opak, this.atlas, "cit", x + 0.44, 0.65, z, x + 0.56, 0.77, z + 1);
          }
          break;
        case "kapi":
          // Açık kapı: iki direk + yere yatırılmış kanat (geçilir).
          kutuEkle(opak, this.atlas, "kutuk_yan", x + 0.42, 0, z + 0.42, x + 0.58, 1.1, z + 0.58);
          break;
        case "kopru": kutuEkle(opak, this.atlas, "kopru", x, 0, z, x + 1, 0.12, z + 1); break;
        case "kaya": kutuEkle(opak, this.atlas, "kaya", x + 0.05, 0, z + 0.05, x + 0.95, 0.7 + fr * 0.6, z + 0.95); break;
        case "cicek": M.koy(digerSablon("cicekK"), x + 0.5, 0, z + 0.5, fr * 6, 1.25, 0); break;
        case "cayir": if (fr > 0.7) M.koy(digerSablon("cicekK"), x + 0.5, 0, z + 0.5, fr * 6, 1.1, 0); break;
        default: if (fr > 0.93) M.koy(digerSablon("cicekK"), x + 0.5, 0, z + 0.5, fr * 6, 0.9, 0);
      }
    }
    // Kapı satırında "?" tabelası: soru burada sorulur.
    if (!kapiAcik) for (const k of y.kapilar) M.koy(esyaSablon("tabela"), k + 1, 0, y.kapiZ + 0.85, 0, 1.0, 0);
    // Çayırın başında karşılama: saman balyaları.
    for (const bx of [2.5, 9.5]) M.koy(digerSablon("saman"), bx, 0, CAYIR_Z + 0.4, 0, 1.2, 0);
    G.add(new THREE.Mesh(opak.geometri(), this.opakMat));
    G.add(new THREE.Mesh(su.geometri(), this.suMat));
    G.add(new THREE.Mesh(M.bitkiGeo(), this.bitkiMat), new THREE.Mesh(M.urunGeo(), this.urunMat));
    G.visible = this.yaylada;
    this.scene.add(G);
    this.yaylaGrup = G;
  }

  /** Yaylaya çık: sürü ve Çomar peşinden gelir. */
  yaylayaCik(y: Yol, koyunIdler: number[]) {
    if (this.binis) this.atBin(false);
    this.yaylada = true;
    this.yaylaKur(y, false);
    this.oyuncuX = YAYLA.x0 + YAYLA_BAS.x + 0.5;
    this.oyuncuZ = YAYLA.z0 + YAYLA_BAS.z;
    this.yon = Math.PI;
    this.kamIlk = true;
    this.iz = [];
    this.izBas = 0;
    this.cayirT = 0;
    for (const k of this.yaylaKoyunlar) this.scene.remove(k.kar.grup);
    this.yaylaKoyunlar = koyunIdler.map((id, i) => {
      const kar = this.karakterOlustur("koyun");
      const x = this.oyuncuX + ((i % 3) - 1) * 0.9, z = this.oyuncuZ + 1 + Math.floor(i / 3) * 0.9;
      return { id, huy: huyOf(id), kar, x, z, yon: Math.PI, durT: 0, kacT: 0, kacX: 0, takildi: 0, cicekte: false, izJ: -1 };
    });
    if (!this.comar) {
      const kar = this.karakterOlustur("kopek");
      this.comar = { kar, x: 0, z: 0, yon: 0, hedef: -1 };
    }
    this.comar.x = this.oyuncuX + 1.2; this.comar.z = this.oyuncuZ + 0.6; this.comar.hedef = -1;
    this.comar.kar.grup.visible = true;
    if (this.okyanus) this.okyanus.visible = false;
    if (this.yaylaGrup) this.yaylaGrup.visible = true;
  }
  /** Çiftliğe dön (ağıl kapısının önüne). */
  yayladanDon() {
    if (!this.yaylada) return;
    this.yaylada = false;
    for (const k of this.yaylaKoyunlar) this.scene.remove(k.kar.grup);
    this.yaylaKoyunlar = [];
    if (this.comar) this.comar.kar.grup.visible = false;
    // Ağılın kapısının dışına, kapıdan dışarı bakarak (güneye bakan ağılda güneye; ağıl yoksa evin önüne).
    const ag = this.agilBinasi(), k = ag ? binaKapiNoktasi(ag, 1.1) : null;
    const p = k ? this.yakinYurunur(k.x, k.z) : { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z };
    this.oyuncuX = p.x;
    this.oyuncuZ = p.z;
    this.yon = ag ? yonAcisi(yonOku(ag.yon)) : 0;
    this.kamIlk = true;
    if (this.okyanus) this.okyanus.visible = true;
    if (this.yaylaGrup) this.yaylaGrup.visible = false;
  }
  yaylaKapiAc() { if (this.yaylaYolV) { this.yaylaKur(this.yaylaYolV, true); this.parcacik("konfeti", YAYLA.x0 + 6, ZEMIN_Y + 1, YAYLA.z0 + this.yaylaYolV.kapiZ + 0.5, 24); } }
  /** Bütün sürü çayırda mı. */
  yaylaSuruVardi(): boolean {
    return this.yaylaKoyunlar.length > 0 && this.yaylaKoyunlar.every((k) => k.z - YAYLA.z0 <= CAYIR_Z + 0.6);
  }
  /** Kaç koyun çayırda (HUD). */
  yaylaCayirda(): number { return this.yaylaKoyunlar.filter((k) => k.z - YAYLA.z0 <= CAYIR_Z + 0.6).length; }
  /** Kristal çan: bütün sürü "puf" diye çocuğun arkasında toplanır. */
  yaylaCanCal() {
    this.yaylaKoyunlar.forEach((k, i) => {
      const t = this.izNoktasi(i);
      this.parcacik("parilti", k.x, ZEMIN_Y + 0.6, k.z, 6);
      k.x = t.x; k.z = t.z; k.durT = 0; k.kacT = 0; k.takildi = 0; k.izJ = -1;
    });
  }
  /** i. koyunun sıradaki yeri: çocuğun izinde, sırayla geride (çan bunu kullanır). */
  private izNoktasi(i: number): { x: number; z: number } {
    const n = this.iz.length;
    const geri = (i + 1) * IZ_ARALIK;
    if (n > geri) return this.iz[n - 1 - geri];
    return { x: this.oyuncuX + ((i % 3) - 1) * 0.8, z: this.oyuncuZ + 1 + Math.floor(i / 3) * 0.8 };
  }
  private koyunGecer = (x: number, z: number) => !!this.yaylaYolV && yaylaGecer(this.yaylaYolV, this.yaylaKapi, x, z);
  private yaylaKare(dt: number) {
    // İz: çocuk yürüdükçe nokta bırakır.
    const son = this.iz[this.iz.length - 1];
    if (!son || Math.hypot(son.x - this.oyuncuX, son.z - this.oyuncuZ) > IZ_ADIM) {
      this.iz.push({ x: this.oyuncuX, z: this.oyuncuZ });
      if (this.iz.length > IZ_AZAMI) { this.iz.shift(); this.izBas++; }
    }
    const oyuncu = { x: this.oyuncuX, z: this.oyuncuZ };
    this.cayirT = this.oyuncuZ - YAYLA.z0 <= CAYIR_Z + 0.5 ? this.cayirT + dt : 0;
    // Her koyunun hedefi (izde yürüdüğü nokta) ve sırası BİR kez hesaplanır.
    const hs = this.yaylaKoyunlar.map((k, i) => koyunHedefi(this.iz, this.izBas, i, k, oyuncu, this.cayirT, this.koyunGecer));
    const c = this.comar;
    // Çomar: sırasından en çok geride kalan (ya da takılmış) koyunu getirir; yoksa çocuğun yanında koşar.
    const uzak = comarSec(this.yaylaKoyunlar, hs.map((h) => h.sira));
    if (c) {
      const hedef = uzak >= 0 ? this.yaylaKoyunlar[uzak] : null;
      const tx = hedef ? hedef.x : this.oyuncuX + 1.0, tz = hedef ? hedef.z + 0.4 : this.oyuncuZ + 0.7;
      const dx = tx - c.x, dz = tz - c.z, m = Math.hypot(dx, dz);
      if (m > 0.3) { const a = Math.min(m, dt * (hedef ? 5.5 : 4.2)); c.x += (dx / m) * a; c.z += (dz / m) * a; c.yon = Math.atan2(dx, dz); }
      if (hedef && m < 0.9) {
        // Havlar: koyun toparlanır (huyundan döner), takıldıysa hedefine "puf".
        hedef.durT = 0; hedef.kacT = 0;
        if (hedef.takildi > 0.6) {
          const t = hs[uzak].sira;
          this.parcacik("parilti", hedef.x, ZEMIN_Y + 0.6, hedef.z, 8);
          hedef.x = t.x; hedef.z = t.z; hedef.takildi = 0; hedef.izJ = -1;
        }
        if (Math.random() < dt * 2) this.parcacik("konfeti", c.x, ZEMIN_Y + 0.8, c.z, 2);
      }
      c.kar.grup.position.set(c.x, ZEMIN_Y, c.z);
      c.kar.grup.rotation.y = c.yon;
      this.karakterAnim(c.kar, dt, m > 0.3 ? 1 : 0, -1);
    }
    // Koyunlar.
    this.yaylaKoyunlar.forEach((k, i) => {
      let t = hs[i].hedef;
      const lz = k.z - YAYLA.z0;
      const cayir = lz <= CAYIR_Z + 0.6;
      // Huylar.
      if (!cayir) {
        if (k.huy === "zipir" && k.kacT <= 0 && Math.random() < dt * 0.07) { k.kacT = 1.4; k.kacX = Math.random() < 0.5 ? -1 : 1; }
        const cicek = this.yaylaYolV ? yolHucre(this.yaylaYolV, Math.floor(k.x - YAYLA.x0), Math.floor(lz), this.yaylaKapi) === "cicek" : false;
        if (k.huy === "merakli" && cicek && !k.cicekte) { k.cicekte = true; k.durT = 3; }
        if (!cicek) k.cicekte = false;
      }
      if (k.kacT > 0) { k.kacT -= dt; t = { x: k.x + k.kacX * 3, z: k.z }; }
      const hiz = (k.huy === "geride" ? 2.5 : 3.4) * (k.kacT > 0 ? 1.3 : 1);
      const yon = Math.atan2(t.x - k.x, t.z - k.z);
      let yuruyor = false;
      if (k.durT > 0) k.durT -= dt;
      else yuruyor = koyunYuru(k, t, hiz, dt, cayir ? 0.2 : 0.45, this.koyunGecer);
      // Zıpır'ın kaçışı bilerek yapılır: çite dayanması "takıldı" sayılmaz (Çomar boşuna ışınlamasın).
      if (k.kacT > 0) k.takildi = 0;
      if (yuruyor) k.yon = yon;
      k.kar.grup.position.set(k.x, ZEMIN_Y, k.z);
      k.kar.grup.rotation.y = k.yon;
      this.karakterAnim(k.kar, dt, yuruyor ? 1 : 0, -1);
    });
  }

  // ---- Kurt gecesi + Boz ----------------------------------------------------
  /** Kurt modeli: köpeğin gri, iri kopyası (sevimli — korkunç değil). */
  private kurtModeli(): Karakter {
    const kar = this.karakterOlustur("kopek");
    const gri = new THREE.Color(0x8d939c);
    kar.govde.traverse((o) => {
      const m = o as THREE.Mesh;
      const mat = m.material as THREE.MeshLambertMaterial | undefined;
      if (!m.isMesh || !mat || mat.map) return;
      const yeni = mat.clone();
      yeni.color.lerp(gri, 0.78);
      m.material = yeni;
    });
    kar.grup.scale.setScalar(1.25);
    return kar;
  }
  /** Oyun her HUD tikinde söyler: kurt ortada mı, oturuyor mu; Boz var mı. */
  kurtAyarla(ortada: boolean, oturur: boolean, boz: boolean) {
    if (boz && !this.boz) {
      const kar = this.kurtModeli();
      const [x, z] = this.binaKaresi("agil");
      this.boz = { kar, x, z, hx: x, hz: z, bekle: 1, hiz: 1.1, yon: 0, ziplama: 1 };
    }
    // 🏗️ Kurt ağılın çevresinde dolaşır: ağıl yoksa (taşınırken, eski kayıt) gelmez.
    const gece = (ortada || oturur) && !boz && !!this.agilBinasi();
    if (gece) {
      if (!this.kurt) {
        const kar = this.kurtModeli();
        this.kurt = { kar, x: 0, z: 0, yon: 0, faz: 0, saklan: 0, kacT: 0, kacX: 0, kacZ: 0, oturur: false };
      }
      const k = this.kurt;
      // ⚠️ YENİ GECE = YENİ KURT: önceki gece kovulup "gitti" diye gizlenen kurt
      // (saklan 999) ertesi kurt gecesinde de görünmez kalıyordu (gerçek zamanla ~16 dk).
      if (!this.kurtGecesi) {
        k.saklan = 0; k.kacT = 0; k.faz = Math.random() * 18;
        const p = this.kurtYeri(k.faz);
        k.x = p.x; k.z = p.z;
      }
      k.oturur = oturur;
      k.kar.grup.visible = !this.icerde && !this.magarada && !this.yaylada && !this.labirentte && !this.ormanda && !this.koyde && !this.golgede && !this.korude && !this.bulmacada && !this.mercanda && !this.muzede && (k.saklan <= 0 || k.kacT > 0);
    } else if (this.kurt) this.kurt.kar.grup.visible = false;
    this.kurtGecesi = gece;
  }
  /** Kurdun devriye noktası (ağılın çevresi; ağıl yoksa kurt zaten gizli, yeri olduğu yer). */
  private kurtYeri(faz: number): { x: number; z: number } {
    const ag = this.agilBinasi();
    return ag ? kurtDevriyeYeri(faz, ag, (x, z) => yurunurMu(this.harita, this.engel, x, z)) : { x: this.kurt?.x ?? 0, z: this.kurt?.z ?? 0 };
  }
  /** Kurt kaçar: bir saniye koşup uzaklaşır (görünür), sonra saklanır; "gitti"yse o gece dönmez. */
  kurtKac(gitti: boolean) {
    const k = this.kurt;
    if (!k) return;
    const dx = k.x - this.oyuncuX, dz = k.z - this.oyuncuZ, m = Math.hypot(dx, dz) || 1;
    k.kacX = k.x + (dx / m) * 5; k.kacZ = k.z + (dz / m) * 5;
    k.kacT = 1.0;
    k.saklan = (gitti ? 999 : 8) + k.kacT;
    k.faz += 4 + Math.random() * 4;            // dönünce yayın başka bir yerinden gelir
    this.parcacik("parilti", k.x, ZEMIN_Y + 0.8, k.z, 12);
  }
  /** Kurdun yeri (kaçarken ya da gizliyken null: kaçan kurt bir daha kovulamaz). */
  kurtKonumu(): { x: number; z: number } | null {
    const k = this.kurt;
    return k && k.kar.grup.visible && k.kacT <= 0 ? { x: k.x, z: k.z } : null;
  }
  private kurtKare(dt: number) {
    const k = this.kurt;
    if (!k) return;
    // 🎬 Ara sahne / tek söz bandı: kurt yerinde durur (öteki hayvanlar gibi).
    if (this.sinemaDurgun) return;
    if (k.saklan > 0) {
      k.saklan -= dt;
      if (k.saklan <= 0) { const p = this.kurtYeri(k.faz); k.x = p.x; k.z = p.z; }
    }
    if (k.kacT > 0) {
      // Kaçış koşusu: hızlı, yönü kaçış noktasına; bitince gizlenir.
      k.kacT -= dt;
      const dx = k.kacX - k.x, dz = k.kacZ - k.z, m = Math.hypot(dx, dz);
      if (m > 0.05) { const a = Math.min(m, dt * 5); k.x += (dx / m) * a; k.z += (dz / m) * a; k.yon = Math.atan2(dx, dz); }
      if (k.kacT <= 0) k.kar.grup.visible = false;
      k.kar.grup.position.set(k.x, ZEMIN_Y, k.z);
      k.kar.grup.rotation.y = k.yon;
      this.karakterAnim(k.kar, dt, 1, -1);
      return;
    }
    if (!k.kar.grup.visible) return;
    let hiz = 0;
    if (!k.oturur) {
      k.faz += dt;
      const p = this.kurtYeri(k.faz);
      const dx = p.x - k.x, dz = p.z - k.z, m = Math.hypot(dx, dz);
      if (m > 0.05) { const a = Math.min(m, dt * 1.6); k.x += (dx / m) * a; k.z += (dz / m) * a; k.yon = Math.atan2(dx, dz); hiz = 0.6; }
    } else k.yon = Math.atan2(this.oyuncuX - k.x, this.oyuncuZ - k.z);
    k.kar.grup.position.set(k.x, ZEMIN_Y, k.z);
    k.kar.grup.rotation.y = k.yon;
    this.karakterAnim(k.kar, dt, hiz, -1);
  }

  // ---- 🧃 Oyun hissi ----------------------------------------------------------------
  /** Ekranı sars (0..1 travma; etkisi travma²). Hareket azaltmada kısılır (`createSarsinti`). */
  sars(miktar: number) { this.sarsinti.ekle(miktar); }
  /**
   * Hasat "pop"u: olgun bitki yerinden fırlar — büyür (1.3×), döner, küçülerek söner. Aynı anda
   * ürünün resmi sepete uçar (oyun). "Kopardım!" hissi çocuğun gözünün olduğu yerde verilir.
   */
  hasatPop(tur: EkinId, x: number, z: number) {
    let g = this.popGeo.get(tur);
    if (!g) {
      // Yalnız ÜRÜN parçaları fırlar (yeniden veren çalı yerinde kalır); ürünü yoksa bütün bitki.
      const sb = ekinSablonu(tur, 3);
      g = sablonGeo(sb.parlak.pos.length ? { ...sb, mat: { pos: [], nor: [], renk: [] } } : sb);
      this.popGeo.set(tur, g);
    }
    const m = new THREE.Mesh(g, this.esyaMat);
    m.position.set(x + 0.5, ZEMIN_Y, z + 0.5);
    this.scene.add(m);
    this.poplar.push({ m, t: 0, x: x + 0.5, z: z + 0.5, aci: Math.random() * Math.PI * 2 });
  }
  /**
   * 💪 Dev ürün kur: olgun bitkinin TAMAMI (yaprak + ürün) `DEV_URUN_OLCEK` katında, toprağa biraz
   * gömülü belirir — "püf" diye büyür. Çekişler onu yukarı esnetir (`devUrunCek`), sonunda fırlar.
   */
  devUrunKur(tur: EkinId, x: number, z: number) {
    this.devUrunSil();
    let g = this.devUrunGeo.get(tur);
    if (!g) { g = sablonGeo(ekinSablonu(tur, 3)); this.devUrunGeo.set(tur, g); }
    g.computeBoundingBox();
    const h = (g.boundingBox?.max.y ?? 0.6) * DEV_URUN_OLCEK;
    const m = new THREE.Mesh(g, this.esyaMat);
    m.position.set(x + 0.5, ZEMIN_Y - h * DEV_URUN_GOMU, z + 0.5);
    m.scale.setScalar(0.001);
    this.scene.add(m);
    this.elmaGolgeGeo ??= new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const golge = new THREE.Mesh(this.elmaGolgeGeo, this.golgeMat);
    golge.position.set(x + 0.5, ZEMIN_Y + TEMAS_GOLGE_Y, z + 0.5);
    golge.scale.setScalar(1.3);
    this.scene.add(golge);
    this.devUrun = { m, golge, x: x + 0.5, z: z + 0.5, t: 0, oran: 0, gor: 0, cek: 0, cikis: 0, h };
    this.parcacik("parilti", x + 0.5, ZEMIN_Y + 0.8, z + 0.5, 16);
    this.parcacik("toprak", x + 0.5, ZEMIN_Y + 0.1, z + 0.5, 10);
  }
  /** Bir çekiş: ürün yukarı esner, bir parça topraktan çıkar (`oran` 0..1). */
  devUrunCek(oran: number) {
    const u = this.devUrun;
    if (!u || u.cikis > 0) return;
    u.oran = oran; u.cek = 1;
  }
  /** Çıktı: topraktan fırlar, dönerek yükselir, küçülerek söner (ödül sepete uçarken). */
  devUrunCik() {
    const u = this.devUrun;
    if (!u || u.cikis > 0) return;
    u.cikis = 0.0001;
  }
  private devUrunSil() {
    const u = this.devUrun;
    if (!u) return;
    this.scene.remove(u.m); this.scene.remove(u.golge);
    this.devUrun = null;
  }
  private devUrunKare(dt: number) {
    const u = this.devUrun;
    if (!u) return;
    const k = hareketKatsayisi();
    u.t += dt;
    // Görünen çıkış oranı hedefe yaylanır (çekiş anlık değil, toprak direnir).
    u.gor += (u.oran - u.gor) * Math.min(1, dt * 10);
    u.cek = Math.max(0, u.cek - dt * 4);
    if (u.cikis > 0) {
      u.cikis += dt;
      const c = Math.min(1, u.cikis / 0.75);
      // Fırla: yukarı (geri taşan), dönerek, sonunda küçülüp söner.
      u.m.position.y = ZEMIN_Y + easeOutBack(Math.min(1, c * 1.7)) * 2.2 * (0.4 + 0.6 * k);
      u.m.rotation.y += dt * 9;
      u.m.scale.setScalar(Math.max(0.001, DEV_URUN_OLCEK * (c < 0.45 ? 1 + 0.25 * (c / 0.45) : 1.25 * (1 - (c - 0.45) / 0.55))));
      u.golge.scale.setScalar(Math.max(0.01, 1.3 * (1 - c)));
      if (c >= 1) this.devUrunSil();
      return;
    }
    // Belir: "püf" diye büyür (geri taşan). Çekişte boyu uzar, eni incelir (hacim korur), yana sallanır.
    const b = easeOutBack(Math.min(1, u.t / 0.45));
    const es = Math.sin(u.cek * Math.PI) * 0.22 * k;
    const sy = DEV_URUN_OLCEK * b * (1 + es), sx = DEV_URUN_OLCEK * b * (1 - es * 0.45);
    u.m.scale.set(sx, sy, sx);
    u.m.position.y = ZEMIN_Y - u.h * DEV_URUN_GOMU * (1 - u.gor) + u.cek * 0.08;
    u.m.rotation.z = Math.sin(u.t * 9) * 0.05 * (0.3 + u.cek) * k;
    u.m.rotation.y = Math.sin(u.t * 1.3) * 0.15;
    // Çekilirken ÇEKENE doğru eğilir (tepesi çocuğa yatar): çekiş yönü üründen de okunsun.
    const dx = this.oyuncuX - u.x, dz = this.oyuncuZ - u.z, du = Math.hypot(dx, dz) || 1;
    const eg = Math.sin(u.cek * Math.PI) * 0.26 * k;
    u.m.rotation.z -= (dx / du) * eg;
    u.m.rotation.x = (dz / du) * eg;
    // Parıltı: dev ürün — arada bir çevresinde parıldar.
    if (Math.floor(u.t * 3) !== Math.floor((u.t - dt) * 3)) this.parcacik("parilti", u.x + (Math.random() - 0.5) * 0.9, ZEMIN_Y + 0.4 + Math.random() * u.h * 0.8, u.z + (Math.random() - 0.5) * 0.9, 1);
  }
  /** Sulanan kare: kuru toprak örtüsü 0.3 sn'de söner — toprak gözün önünde koyulaşır. */
  sulamaIzi(x: number, z: number) {
    this.sulamaGeo ??= new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(this.sulamaGeo, new THREE.MeshBasicMaterial({ color: 0x9a7650, transparent: true, opacity: 0.8, depthWrite: false }));
    m.position.set(x + 0.5, ZEMIN_Y + 0.006, z + 0.5);
    m.renderOrder = 1;
    this.scene.add(m);
    this.sulamaIzleri.push({ m, t: 0 });
  }
  private hisKare(dt: number) {
    this.sarsinti.guncelle(dt);
    this.devUrunKare(dt);
    if (this.poplar.length) {
      const k = hareketKatsayisi();
      this.poplar = this.poplar.filter((p) => {
        p.t += dt;
        const T = 0.5, u = Math.min(1, p.t / T);
        // Çıkış: geri-taşan yükseliş (easeOutBack), tepede büyük, sonra küçülerek söner.
        const yuk = easeOutBack(Math.min(1, u * 1.6)) * 0.7;
        const olcek = u < 0.35 ? 1 + 0.3 * (u / 0.35) : 1.3 * (1 - (u - 0.35) / 0.65);
        p.m.position.set(p.x, ZEMIN_Y + yuk * (0.4 + 0.6 * k), p.z);
        p.m.rotation.y = p.aci + u * 4;
        p.m.scale.setScalar(Math.max(0.001, olcek));
        if (u >= 1) { this.scene.remove(p.m); return false; }
        return true;
      });
    }
    if (this.sulamaIzleri.length) {
      this.sulamaIzleri = this.sulamaIzleri.filter((iz) => {
        iz.t += dt;
        const mat = iz.m.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.8 * Math.max(0, 1 - iz.t / 0.3);
        if (iz.t >= 0.3) { this.scene.remove(iz.m); mat.dispose(); return false; }
        return true;
      });
    }
    // Adım tozu: her İKİNCİ adımda ayağın dibinde küçük toz (koşarken, yerde, binmeden).
    const adim = Math.floor((this.oyuncu.evre * 1.6) / Math.PI);
    if (adim !== this.sonAdim) {
      this.sonAdim = adim;
      if (adim % 2 === 0 && this.hizOran > 0.6 && !this.binis && this.oyuncuY < 0.02 && !this.icerde && !this.muzede && !this.mercanda) {
        this.parcacik("toz", this.oyuncuX - Math.sin(this.yon) * 0.25, ZEMIN_Y + 0.05, this.oyuncuZ - Math.cos(this.yon) * 0.25, 2);
      }
    }
  }
  /** Çatlak dokusu (bir kez çizilir): koyu, dallanan kırık çizgileri. */
  private catlakDokusu(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    g.strokeStyle = "rgba(20,18,26,0.95)";
    g.lineCap = "round";
    let t = 7;
    const r = () => { t = (t * 16807) % 2147483647; return t / 2147483647; };
    for (let k = 0; k < 5; k++) {
      let x = 32, y = 32;
      const a0 = (k / 5) * Math.PI * 2 + r() * 0.6;
      // ⚠️ KALIN çizgi: 3 px'lik çizgi küçük dokuda mip seviyelerinde kayboluyor, ekranda
      // "nokta nokta" görünüyordu (tarayıcıda görüldü).
      g.lineWidth = 6 - k * 0.6;
      g.beginPath(); g.moveTo(x, y);
      for (let i = 0; i < 4; i++) {
        const a = a0 + (r() - 0.5) * 0.9;
        x += Math.cos(a) * (6 + r() * 5); y += Math.sin(a) * (6 + r() * 5);
        g.lineTo(x, y);
      }
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    // ⚠️ sRGB: renk uzayı verilmezse koyu çizgi doğrusal sayılıp GRİYE açılıyor, açık taşın
    // üstünde seçilmiyordu (kırmızıya boyayınca çizildiği görüldü, siyahken görünmüyordu).
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  /**
   * Maden taşı vuruldu: `oran` (0..1) kadar çatlak (üst yüzde, kırılmaya yaklaştıkça büyür ve
   * koyulaşır — Stardew/Minecraft'ın kırılma aşaması). `null`: çatlağı kaldır.
   */
  catlakGoster(i: number | null, oran = 0) {
    if (i === null) { if (this.catlak) this.catlak.visible = false; return; }
    if (!this.catlak) {
      this.catlakMat = new THREE.MeshBasicMaterial({ map: this.catlakDokusu(), transparent: true, depthWrite: false, opacity: 0.8 });
      const g = new THREE.Group();
      const ust = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.86).rotateX(-Math.PI / 2), this.catlakMat);
      // Taşın üstü 0.78-0.90 arası (rastgele): çatlak en yüksek taşın da üstünde.
      ust.position.y = 0.93;
      const on = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.7), this.catlakMat);
      on.position.set(0, 0.42, 0.45);
      g.add(ust, on);
      this.scene.add(g);
      this.catlak = g;
    }
    const p = this.magaraDunya(i);
    this.catlak.visible = true;
    this.catlak.position.set(p.x, ZEMIN_Y, p.z);
    // ⚠️ GRUP DEĞİL PLAKALAR ölçeklenir: grup ölçeklenince plakaların KONUMU da küçülüp ikisi
    // taşın içine giriyordu (çatlak hiç görünmüyordu; tarayıcıda bulundu).
    for (const m of this.catlak.children) m.scale.setScalar(0.6 + 0.4 * oran);
    this.catlakMat!.opacity = 0.65 + 0.35 * oran;
  }

  // ---- Meyve yağmuru (hasat gösterisi) -------------------------------------------
  /**
   * Meyveler SIRAYLA tacın kendi yerinden kopar (önce titrer, iniş yerinde gölge belirir), küçük
   * bir sıçrayışla YAVAŞ düşer (`ELMA_G`) ve gövdenin dibindeki iniş noktasına varır; yere değince
   * seker, yuvarlanır. Gölge elma indikçe büyür (Mario kuralı: çocuk tepeye bakmadan gölgeye koşar).
   * `dx, dz` ağacın MERKEZİNE göre. Altın (soru) elması sırası gelince dalda PARLAR ve bekler:
   * oyun soruyu tablalarla sorar, cevapla `soruElmasiBirak` onu doğru tablaya düşürür.
   */
  private elmaDusur(ag: DevAgac, liste: DusenElma[]) {
    const geo = this.meyveGeo(ag.tur, false);
    this.elmaGolgeGeo ??= new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.halkaGeo ??= new THREE.RingGeometry(0.4, 0.5, 30).rotateX(-Math.PI / 2);
    this.halkaMat ??= {
      iyi: new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.85, depthWrite: false }),
      kotu: new THREE.MeshBasicMaterial({ color: 0xff5252, transparent: true, opacity: 0.85, depthWrite: false }),
      iyiSoluk: new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.28, depthWrite: false }),
      kotuSoluk: new THREE.MeshBasicMaterial({ color: 0xff5252, transparent: true, opacity: 0.28, depthWrite: false }),
    };
    this.parasutGeo ??= sablonGeo(digerSablon("parasut"));
    this.dalGeo ??= sablonGeo(digerSablon("kuruDal"));
    const bos = new Set<number>(ag.slotlar.map((_, i) => i).filter((i) => ag.tip[i] === "kirmizi"));
    for (const e of liste) {
      // Hangi meyve kopacak: altın/çürük kendi yerinden, ötekiler iniş yönüne en yakın açıdaki.
      // Kuru dalın taçta yeri yok — tacın önünden çıkar.
      let slot = -1;
      if (e.altin && ag.tip[0] === "altin") slot = 0;
      else if (e.curuk && ag.tip[1] === "curuk") slot = 1;
      else if (!e.altin && !e.curuk && !e.dal) {
        const aci = Math.atan2(e.dz, e.dx);
        let en = Infinity;
        for (const i of bos) {
          const p = ag.slotlar[i], f = Math.atan2(p.z, p.x) - aci;
          const fark = Math.abs(Math.atan2(Math.sin(f), Math.cos(f)));
          if (fark < en) { en = fark; slot = i; }
        }
        if (slot >= 0) bos.delete(slot);
      }
      if (slot >= 0) ag.dusuyor++;
      // v5: altın elma da SÜZÜLÜR (sorusu düşerken sorulur); yalnız sallamanın kendi elmaları balistik.
      const suz = !e.oto, kotu = kotuMu(e);
      const mat = e.dal ? this.esyaMat : e.altin ? this.elmaMat("altin") : e.curuk ? this.elmaMat("curuk") : this.meyveMatAl();
      const m = new THREE.Mesh(e.dal ? this.dalGeo : geo, mat);
      const olcek = e.dal ? DAL_OLCEK * Math.min(2, Math.max(1, ag.sD / 2)) : Math.min(ag.mo * ag.sD, MEYVE_DUNYA_AZAMI) * (e.altin ? 1.15 : 1);
      m.scale.setScalar(olcek);
      m.visible = false;
      this.scene.add(m);
      const golge = new THREE.Mesh(this.elmaGolgeGeo, this.golgeMat);
      golge.visible = false;
      this.scene.add(golge);
      // Süzülen her şeyin iniş yerinde HALKA (iyi altın, kötü kırmızı) — Infinity Nikki'nin "iniş
      // halkası": gölge "nereye", daralan halka "ne zaman" der. Meyvede yaprak paraşütü, çürükte sinekler.
      let halka: THREE.Mesh | undefined, ek: THREE.Object3D | undefined;
      if (suz) {
        halka = new THREE.Mesh(this.halkaGeo, kotu ? this.halkaMat.kotu : this.halkaMat.iyi);
        halka.visible = false;
        halka.renderOrder = 2;
        this.scene.add(halka);
        if (e.curuk) ek = this.sinekler();
        else if (!kotu) { ek = new THREE.Mesh(this.parasutGeo, this.esyaMat); ek.scale.setScalar(0.001); }
        if (ek) { ek.visible = false; this.scene.add(ek); }
      }
      const lx = ag.cx + e.dx, lz = ag.cz + e.dz, y = ag.y0 + ag.hD + ag.tepe * ag.sD;
      this.elmalar.push({
        m, golge, e, slot, olcek, ag, faz: "bekle", aday: "yok", sonuc: null,
        x: lx, y, z: lz, vx: 0, vy: 0, vz: 0, lx, lz, y0: y,
        u: 0, sx: lx, sy: y, sz: lz, suzY: ag.suzY, halka, ek,
        t: -e.gecikme, yerde: 0, ezik: 0, donX: 3 + Math.random() * 4, donZ: (Math.random() - 0.5) * 5,
      });
    }
  }
  /** Çürük meyvenin sinekleri: üç minik siyah nokta, meyvenin çevresinde döner ("pis — tutma"). */
  private sinekler(): THREE.Group {
    this.sinekGeo ??= new THREE.BoxGeometry(0.07, 0.07, 0.07);
    this.sinekMat ??= new THREE.MeshBasicMaterial({ color: 0x1b1b1b });
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) g.add(new THREE.Mesh(this.sinekGeo, this.sinekMat));
    return g;
  }
  // ---- 🎯 düşerken soru: oyunla el sıkışma (`_ciftlikBahce` → soruTablaYerleri / soruHedefi) ----
  private soruElmasi(anahtar: string, ...aday: Array<(typeof this.elmalar)[number]["aday"]>) {
    return this.elmalar.find((m) => m.ag.anahtar === anahtar && aday.includes(m.aday));
  }
  /** Tempo izin verdi: hava boşalınca `soruHazir` olayı gelir. */
  soruElmasiTut(anahtar: string) { const a = this.soruElmasi(anahtar, "soruldu"); if (a) a.aday = "tut"; }
  /** Soru yok (izin/yer/havuz): elma sıradan meyve gibi düşer (altın elma da). */
  soruElmasiIptal(anahtar: string) {
    const a = this.soruElmasi(anahtar, "soruldu", "tut", "hazir");
    if (!a) return;
    a.aday = "iptal";
    if (a.e.altin) { a.ag.parla = false; a.t = Math.min(a.t, -ELMA_TITRE * 0.75); }
  }
  /** Tablalar kuruldu: elma ŞİMDİ titreyip kopar ve tablaların ORTASINA (cx, cz) süzülür. */
  soruElmasiBaslat(anahtar: string, yerler: Array<{ x: number; z: number }>, cx: number, cz: number) {
    const a = this.soruElmasi(anahtar, "hazir");
    if (!a) return;
    a.aday = "basladi";
    a.soru = { yerler, cx, cz, varis: false };
    a.lx = cx; a.lz = cz;
    a.t = -ELMA_TITRE;
    a.suzY = Math.max(a.suzY, ZEMIN_Y + SORU_SUZ_Y_MIN);
    if (a.e.altin) a.ag.parla = false;
  }
  /**
   * Cevap geldi (sepet hizasında): doğruysa elma SEPETE girer; değilse (ya da cevapsızsa, null) doğru
   * tablaya (`dogruYer`) süzülüp iner — çocuk doğrusunu görür; yerden yine sepete uçar (+1).
   */
  soruElmasiSonuc(anahtar: string, sonuc: boolean | null, dogruYer: { x: number; z: number }) {
    const a = this.elmalar.find((m) => m.ag.anahtar === anahtar && m.soru && m.soru.sonuc === undefined);
    if (!a?.soru) return;
    a.soru.sonuc = sonuc; a.sonuc = sonuc;
    if (sonuc === true && a.faz === "suz") { this.elmaBitti(a, "altin"); return; }
    a.soru.hedef = dogruYer;
  }
  /** Ağacın aynı anda havada başka bir şeyi var mı (soru elması yalnız düşsün). */
  private havadaBaskaVar(ag: DevAgac, haric: (typeof this.elmalar)[number]): boolean {
    return this.elmalar.some((o) => o !== haric && o.ag === ag && (o.faz === "suz" || o.faz === "dus" || o.faz === "sek" ||
      (o.faz === "bekle" && o.t >= -ELMA_TITRE && o.e.gecikme < haric.e.gecikme)));
  }
  /** Bir meyveyi topla: olay + parıltı + sahneden kaldır. */
  private elmaBitti(a: (typeof this.elmalar)[number], tur: "hava" | "yerden" | "oto" | "curuk" | "dal" | "altin") {
    this.elmaOlaylari.push({ tur, meyve: a.ag.tur, anahtar: a.ag.anahtar, x: a.x, z: a.z, dogru: a.soru ? a.sonuc : undefined, altin: a.e.altin });
    if (tur !== "yerden" || a.yerde < ELMA_YERDE_SN) this.parcacik(kotuMu(a.e) ? "toprak" : a.e.altin || tur === "hava" ? "parilti" : "altin", a.x, a.y + 0.2, a.z, a.e.altin ? 16 : tur === "hava" ? 12 : 6);
    // Sepete girdi: sepet zıplar (kötü şey de "tok" diye sepete çarpar).
    if (tur === "hava" || tur === "curuk" || tur === "dal" || (tur === "altin" && a.faz !== "yerde")) this.sepetPunch = 1;
    this.elmaSil(a);
  }
  private elmaKare(dt: number) {
    if (!this.elmalar.length) return;
    const BAS = ZEMIN_Y + 1.75;
    const cizilecek = new Set<DevAgac>();
    const kalan: typeof this.elmalar = [];
    // 🎯 Soru elması el sıkışırken ya da HAVADAYKEN ağacın sıradaki şeyleri BEKLER (saatleri durur):
    // soru elması yalnız düşer, çocuk aynı anda iki şey kovalamaz. Bekleyişin sınırı o elmanın sırası.
    const dondur = new Map<DevAgac, number>();
    for (const a of this.elmalar) {
      const elSikisiyor = a.aday === "soruldu" || a.aday === "tut" || a.aday === "hazir";
      const soruHavada = !!a.soru && a.faz !== "yerde";
      if (elSikisiyor || soruHavada) dondur.set(a.ag, Math.min(dondur.get(a.ag) ?? Infinity, a.e.gecikme));
    }
    for (const a of this.elmalar) {
      const ag = a.ag, R = 0.12 * a.olcek, TABAN = ZEMIN_Y + R * 0.86;
      const sinir = dondur.get(ag);
      const donuk = a.faz === "bekle" && sinir !== undefined &&
        (a.e.gecikme > sinir || (a.e.gecikme === sinir && (a.aday === "soruldu" || a.aday === "tut" || a.aday === "hazir")));
      if (!donuk) a.t += dt;
      if (a.faz === "bekle") {
        // 🎯 Soru elması (altın ya da aday) sırası gelince oyuna SORAR: oyun tempoya bakar (`soruIzni`).
        // ⚠️ Altın elma yağmur BİTMEDEN sorulmaz: eskiden son yağmur meyvesiyle 0.2 sn arayla iniyordu.
        if ((a.e.altin || a.e.soruAday) && a.aday === "yok") {
          const vakit = a.t >= -ELMA_TITRE && (!a.e.altin || !this.yagmurSuruyor(ag));
          if (vakit) {
            a.aday = "soruldu";
            if (a.e.altin) ag.parla = true;
            this.elmaOlaylari.push({ tur: "soruAday", meyve: ag.tur, anahtar: ag.anahtar, x: a.lx, z: a.lz, altin: a.e.altin });
          }
          if (a.e.altin || vakit) { kalan.push(a); continue; }
        }
        if (a.aday === "soruldu" || a.aday === "hazir") { kalan.push(a); continue; }
        if (a.aday === "tut") {
          // İzin var: hava boşalınca oyuna iniş yerinin ORTASINI bildir. Altın elma çocuğun önüne iner
          // (yağmur bitti, çocuk nerede kaldıysa — şeridin içine çekilir).
          if (!this.havadaBaskaVar(ag, a)) {
            let cx = a.lx, cz = a.lz;
            if (a.e.altin) {
              const S = ag.anahtar === "elma" ? SERIT.elma : SERIT.bahce;
              cx = Math.max(ag.cx - S.yari, Math.min(ag.cx + S.yari, this.oyuncuX));
              cz = Math.max(ag.cz + S.z0, Math.min(ag.cz + S.z1, this.oyuncuZ));
            }
            a.aday = "hazir";
            this.elmaOlaylari.push({ tur: "soruHazir", meyve: ag.tur, anahtar: ag.anahtar, x: cx, z: cz, altin: a.e.altin });
          }
          kalan.push(a);
          continue;
        }
        if (a.t < -ELMA_TITRE) { kalan.push(a); continue; }
        // İniş yerinde soluk gölge (+ süzülecekse halka) belirir: "buraya düşecek".
        a.golge.visible = true;
        a.golge.position.set(a.lx, ZEMIN_Y + TEMAS_GOLGE_Y, a.lz);
        a.golge.scale.setScalar(0.3 * (a.olcek / 2.5));
        if (a.halka) {
          a.halka.visible = true;
          a.halka.position.set(a.lx, ZEMIN_Y + 0.035, a.lz);
          a.halka.scale.setScalar(HALKA_BAS * Math.min(1, (a.t + ELMA_TITRE) / ELMA_TITRE));
        }
        if (a.t < 0) {
          if (a.slot >= 0) { ag.titre[a.slot] = -a.t; cizilecek.add(ag); }
          kalan.push(a);
          continue;
        }
        // Kop: salınan tacın O ANKİ yerinden.
        if (a.slot >= 0) {
          ag.tip[a.slot] = "yok"; ag.titre[a.slot] = 0; cizilecek.add(ag);
          ag.grup.updateMatrixWorld();
          const p = ag.grup.localToWorld(this._v.copy(ag.slotlar[a.slot]));
          a.x = p.x; a.y = p.y; a.z = p.z;
          ag.dusuyor = Math.max(0, ag.dusuyor - 1);
          // Dal geri yaylanır (küçük salınım).
          ag.vax += (Math.random() - 0.5) * 0.25; ag.vaz += (Math.random() - 0.5) * 0.25;
        }
        else if (a.halka) {
          // Kuru dal tacın içinden, iniş yerinin biraz arkasından (kuzeyinden) çıkar.
          a.x = a.lx; a.y = a.suzY + 0.9; a.z = a.lz - 0.9;
        }
        a.y0 = a.y;
        if (a.halka) {
          // 🍃 v3 SÜZÜLME: kop → ağacın önüne fırla → paraşüt açılır → SABİT hızla in.
          a.faz = "suz"; a.u = 0; a.sx = a.x; a.sy = a.y; a.sz = a.z;
          a.m.visible = true;
          if (a.ek) a.ek.visible = true;
          this.parcacik("yaprak", a.x, a.y + 0.3, a.z, 2);
          kalan.push(a);
          continue;
        }
        // Balistik: küçük bir sıçrayışla kopar, iniş noktasına TAM varır.
        a.vy = 0.9;
        const G = a.e.oto ? ELMA_G_OTO : ELMA_G;
        const T = (a.vy + Math.sqrt(a.vy * a.vy + 2 * G * Math.max(0.3, a.y - TABAN))) / G;
        a.vx = (a.lx - a.x) / T; a.vz = (a.lz - a.z) / T;
        a.faz = "dus";
        a.m.visible = true;
        this.parcacik("yaprak", a.x, a.y + 0.3, a.z, 2);
      }
      const uzak = Math.hypot(a.x - this.oyuncuX, a.z - this.oyuncuZ);
      if (a.faz === "suz") {
        a.u += dt;
        const hiz = (a.e.hiz ?? YAGMUR_AYAR.orta.hiz) * (a.soru ? SORU_SUZ_KAT : 1);
        if (a.soru) {
          // 🎯 Hedef: cevap gelmeden ÇOCUĞUN tablası (açıkken), yoksa orta; cevaptan sonra doğru tabla.
          // İniş yeri yumuşakça kayar — tablalar yakın olduğu için elma "zaten oraya gidiyormuş" gibi.
          const q = a.soru;
          const h = q.hedef ?? soruHedefi(q.yerler, q.cx, q.cz, this.tablaAcikT > 0, this.oyuncuX, this.oyuncuZ);
          const k = Math.min(1, dt * (q.hedef ? 4 : 3));
          a.lx += (h.x - a.lx) * k; a.lz += (h.z - a.lz) * k;
        }
        const pop = ag.popSn;
        if (a.u < pop) {
          // Fırla: koptuğu yerden iniş yerinin üstüne (yavaşlayarak), küçük bir sıçrayışla.
          const k = 1 - (1 - a.u / pop) ** 3;
          a.x = a.sx + (a.lx - a.sx) * k; a.z = a.sz + (a.lz - a.sz) * k;
          a.y = a.sy + (a.suzY - a.sy) * k + POP_ZIP * Math.sin((Math.PI * a.u) / pop);
        } else {
          // Süzül: SABİT hız (çocuk ne zaman yetişeceğini kestirir), hafif salınım.
          const v = a.u - pop;
          a.y = a.suzY - hiz * v;
          a.x = a.lx + Math.sin(v * 2.3 + a.donX) * SALINIM;
          a.z = a.lz + Math.cos(v * 1.9 + a.donX) * SALINIM * 0.6;
        }
        if (a.e.dal) { a.m.rotation.z += dt * 2.4; a.m.rotation.x += dt * 0.8; }
        else { a.m.rotation.z = Math.sin(a.u * 2.3 + a.donX) * 0.22; a.m.rotation.y += dt * 0.9; }
        if (a.ek) {
          if (a.e.curuk) {
            // Sinekler meyvenin çevresinde vızıldar.
            a.ek.position.set(a.x, a.y + R * 0.4, a.z);
            a.ek.children.forEach((c, i) => {
              const w = a.u * (7 + i * 1.7) + i * 2.1;
              c.position.set(Math.cos(w) * R * 1.5, Math.sin(w * 1.3) * R * 0.7, Math.sin(w) * R * 1.5);
            });
          } else {
            // Yaprak paraşütü meyvenin üstünde döner; fırlarken açılır (0 → tam boy).
            const ac = Math.min(1, a.u / ag.popSn);
            a.ek.position.set(a.x, a.y + R * 1.25 + 0.05, a.z);
            a.ek.rotation.y += dt * (4 + 8 * ac);
            a.ek.rotation.z = a.m.rotation.z * 0.5;
            a.ek.scale.setScalar(Math.max(0.001, PARASUT_OLCEK * (a.olcek / 3.6) * easeOutBack(ac)));
          }
        }
        // 🧺 Sepetle yakala: başın üstündeki sepetin hizasına inen şey çocuğun üstündeyse.
        // Kötü şey yalnız TAM sepete düşerse sayılır (daha dar yarıçap — affedici).
        const kotu = kotuMu(a.e);
        if (a.soru) {
          // 🎯 Soru elması sepet hizasına VARDI: cevap çocuğun O AN durduğu tabladır (açık değilse yok).
          if (!a.soru.varis && a.u > ag.popSn && a.y < SEPET_UST) {
            a.soru.varis = true;
            const ti = this.tablaAcikT > 0 ? tablaIcinde(a.soru.yerler, this.oyuncuX, this.oyuncuZ) : -1;
            this.elmaOlaylari.push({ tur: "soruVaris", meyve: ag.tur, anahtar: ag.anahtar, x: a.x, z: a.z, altin: a.e.altin, tabla: ti });
          }
        } else if (a.y < SEPET_UST && a.y > SEPET_ALT && uzak < (kotu ? KOTU_YAKALA_R : YAKALA_R)) {
          this.elmaBitti(a, kotu ? (a.e.dal ? "dal" : "curuk") : "hava");
          continue;
        }
        if (a.y <= TABAN) {
          // Yere indi: küçük bir sekiş; paraşüt ve halka kalkar. Meyve yerde bekler (kaybolmaz).
          a.y = TABAN;
          this.elmaOlaylari.push({ tur: "yere", meyve: ag.tur, anahtar: ag.anahtar, x: a.x, z: a.z });
          a.faz = "sek"; a.vy = 1.1; a.vx = (Math.random() - 0.5) * 0.7; a.vz = (Math.random() - 0.5) * 0.5; a.ezik = 0.16;
          this.elmaEkSil(a);
          this.parcacik("toprak", a.x, ZEMIN_Y + 0.1, a.z, 4);
        }
      } else if (a.faz === "dus" || a.faz === "sek") {
        a.vy -= (a.e.oto ? ELMA_G_OTO : ELMA_G) * dt;
        a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt;
        a.m.rotation.x += dt * a.donX; a.m.rotation.z += dt * a.donZ;
        // Havada yakalama: başın hizasına inen meyve çocuğun üstündeyse. Kendi meyveleri (oto)
        // zaten sepette — onlar yakalanmaz, yalnız iner ve uçar.
        if (a.faz === "dus" && !a.e.oto && a.y < BAS && a.y > ZEMIN_Y + 0.45 && uzak < YAKALA_R) {
          this.elmaBitti(a, a.e.altin ? "altin" : a.e.curuk ? "curuk" : "hava");
          continue;
        }
        if (a.y <= TABAN) {
          a.y = TABAN;
          if (a.faz === "dus") this.elmaOlaylari.push({ tur: "yere", meyve: ag.tur, anahtar: ag.anahtar, x: a.x, z: a.z });
          if (a.vy < -1.6) {
            // Sek (×0.35) ve yatay hızın bir kısmıyla yuvarlan; ezilip toparlan.
            a.vy = -a.vy * 0.35; a.vx *= 0.45; a.vz *= 0.45;
            a.faz = "sek"; a.ezik = 0.16;
            this.parcacik("toprak", a.x, ZEMIN_Y + 0.1, a.z, 4);
          } else { a.faz = "yerde"; a.vy = 0; a.ezik = Math.max(a.ezik, 0.1); }
        }
      } else if (a.faz === "yerde") {
        a.yerde += dt;
        // Sürtünmeyle duran yuvarlanma (dönüş yuvarlanmayla tutarlı).
        const f = Math.exp(-dt * 5);
        a.x += a.vx * dt; a.z += a.vz * dt;
        a.m.rotation.z -= (a.vx * dt) / R; a.m.rotation.x += (a.vz * dt) / R;
        a.vx *= f; a.vz *= f;
        if (a.e.oto) {
          // Sallamanın kendi meyvesi zaten sepette: indikten az sonra sepete UÇAR.
          if (a.yerde > 0.35) { this.elmaBitti(a, "oto"); continue; }
        } else if (a.soru) {
          // Soru elması doğru tablaya indi: parıldar, az sonra sepete uçar (sonuç oyunda).
          if (a.yerde > 0.5) { this.elmaBitti(a, "altin"); continue; }
        } else if (kotuMu(a.e)) {
          if (a.yerde > CURUK_YERDE_SN) { this.parcacik("toprak", a.x, ZEMIN_Y + 0.2, a.z, 4); this.elmaSil(a); continue; }
        } else {
          // Mıknatıs (Stardew): yanına gelen çocuğa doğru kayar, değince toplanır (+1).
          if (uzak < 1.4) {
            const c = Math.min(1, dt * 9);
            a.x += (this.oyuncuX - a.x) * c; a.z += (this.oyuncuZ - a.z) * c;
            if (uzak < 0.5) { this.elmaBitti(a, "yerden"); continue; }
          }
          // ⚠️ KAYBOLMAZ: toplanmayan meyve bir süre sonra kendisi sepete uçar (ceza yok).
          if (a.yerde > ELMA_YERDE_SN) { this.elmaBitti(a, "yerden"); continue; }
          a.m.visible = a.yerde < ELMA_YERDE_SN - 1.5 || Math.floor(a.yerde * 8) % 2 === 0;
        }
      }
      // Ezilme-uzama (hacim korur), tabanı yerde kalır.
      if (a.ezik > 0) a.ezik = Math.max(0, a.ezik - dt);
      const ez = a.ezik > 0 ? Math.sin((a.ezik / 0.16) * Math.PI) * 0.28 * hareketKatsayisi() : 0;
      a.m.scale.set(a.olcek * (1 + ez * 0.5), a.olcek * (1 - ez), a.olcek * (1 + ez * 0.5));
      a.m.position.set(a.x, a.y - R * 0.86 * ez, a.z);
      // Gölge: havadayken iniş noktasında, meyve indikçe büyür; yerdeyken meyvenin altında.
      const ust = a.faz === "suz" ? Math.max(a.suzY, a.y) : a.y0;
      const h01 = a.faz === "yerde" ? 0 : Math.min(1, Math.max(0, (a.y - TABAN) / Math.max(0.5, ust - TABAN)));
      const havada = a.faz === "dus" || a.faz === "suz";
      a.golge.visible = a.m.visible;
      a.golge.position.set(havada ? a.lx : a.x, ZEMIN_Y + TEMAS_GOLGE_Y, havada ? a.lz : a.z);
      a.golge.scale.setScalar((0.3 + (1 - h01) * 0.4) * (a.olcek / 2.5));
      // Halka iniş anına doğru DARALIR (zamanlama ipucu) ve koyulaşır.
      if (a.halka && a.faz === "suz") {
        a.halka.position.set(a.lx, ZEMIN_Y + 0.035, a.lz);
        a.halka.scale.setScalar(HALKA_SON + (HALKA_BAS - HALKA_SON) * h01);
      }
      kalan.push(a);
    }
    this.elmalar = kalan;
    this.siradakiHalka();
    for (const ag of cizilecek) this.devCiz(ag);
  }
  /**
   * Ağaçta yağmur sürüyor mu: kopmayı bekleyen, süzülen ya da düşen yağmur şeyi var mı (sallamanın
   * kendi elmaları ve altın elma sayılmaz). Altın elmanın sorusu bunu bekler.
   */
  private yagmurSuruyor(ag: DevAgac): boolean {
    return this.elmalar.some((o) => o.ag === ag && !o.e.altin && !o.e.oto && (o.faz === "bekle" || o.faz === "suz" || o.faz === "dus"));
  }
  /**
   * 🎯 SIRADAKİ (v5, "tek tek yakala"): havadaki şeylerden yere EN ÖNCE inecek olanın halkası parlak,
   * ötekilerinki soluk — çocuk bir bakışta nereye koşacağını görür. Hepsi aynı hızla süzüldüğü için
   * en önce inecek olan en önce kopandır (`t` en büyük).
   */
  private siradakiHalka() {
    const M = this.halkaMat;
    if (!M) return;
    let sira: (typeof this.elmalar)[number] | null = null;
    for (const a of this.elmalar) if (a.halka && a.faz === "suz" && (!sira || a.t > sira.t)) sira = a;
    for (const a of this.elmalar) {
      if (!a.halka) continue;
      const kotu = kotuMu(a.e), parlak = a === sira;
      a.halka.material = parlak ? (kotu ? M.kotu : M.iyi) : (kotu ? M.kotuSoluk : M.iyiSoluk);
    }
  }
  private elmaSil(a: { m: THREE.Mesh; golge: THREE.Mesh; halka?: THREE.Mesh; ek?: THREE.Object3D }) {
    // Malzemeler ve geometriler paylaşılır (meyve · altın · çürük · halka · paraşüt · sinek) — atılmaz.
    this.scene.remove(a.m);
    this.scene.remove(a.golge);
    this.elmaEkSil(a);
  }
  /** Paraşüt/sinek ve iniş halkası (meyve yere inince ya da toplanınca). */
  private elmaEkSil(a: { halka?: THREE.Mesh; ek?: THREE.Object3D }) {
    if (a.halka) { this.scene.remove(a.halka); a.halka = undefined; }
    if (a.ek) { this.scene.remove(a.ek); a.ek = undefined; }
  }
  /**
   * 🧺 Başın üstündeki SEPET: yağmur sürerken belirir (çocuk "sepetle yakalıyorum"u görür), bir şey
   * girince zıplar. Sahneye ayrı bağlıdır (karakter grubu döner, sepet hep dik durur).
   */
  private sepetKare(dt: number) {
    const ister = !this.icerde && this.elmalar.some((a) => !!a.halka || a.faz === "suz");
    this.sepetGor += ((ister ? 1 : 0) - this.sepetGor) * Math.min(1, dt * 8);
    if (!this.sepetBas) {
      if (this.sepetGor < 0.01) return;
      const g = new THREE.Group();
      const hasir = new THREE.MeshLambertMaterial({ color: 0xc08a4a, side: THREE.DoubleSide });
      const koyu = new THREE.MeshLambertMaterial({ color: 0x8a5a2b });
      const gov = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.29, 0.3, 16, 1, true), hasir);
      const dip = new THREE.Mesh(new THREE.CircleGeometry(0.29, 16).rotateX(-Math.PI / 2), koyu);
      dip.position.y = -0.15;
      const agiz = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 6, 20).rotateX(Math.PI / 2), koyu);
      agiz.position.y = 0.15;
      const sap = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 5, 14, Math.PI), koyu);
      sap.position.y = 0.15;
      g.add(gov, dip, agiz, sap);
      this.scene.add(g);
      this.sepetBas = g;
    }
    const g = this.sepetBas;
    g.visible = this.sepetGor > 0.01;
    if (!g.visible) return;
    this.sepetPunch = Math.max(0, this.sepetPunch - dt * 5);
    const p = Math.sin(this.sepetPunch * Math.PI) * 0.22 * hareketKatsayisi();
    g.position.set(this.oyuncuX, ZEMIN_Y + this.oyuncuY + (this.binis ? SEPET_Y + 0.8 : SEPET_Y) - p * 0.25, this.oyuncuZ);
    g.scale.set(this.sepetGor * (1 + p * 0.5), this.sepetGor * (1 - p), this.sepetGor * (1 + p * 0.5));
  }
  /** Gösterimdeki meyvelerin yerleri (görev oku/test). */
  elmaYerleri() { return this.elmalar.filter((a) => a.t >= 0 && a.faz !== "bekle").map((a) => ({ x: a.x, z: a.z, y: a.y })); }

  // ---- Soru tablaları (altın elma) ---------------------------------------------------
  /**
   * 🎯 Altın elmanın sorusu YERDE sorulur: ağacın önünde şık sayısı kadar renkli TABLA, her birinin
   * YANINDA direkli levhada harf kartı (⚠️ ELİF BA: basılan tablanın üstünde harf olmaz, `tablaLevhalari`). Soru SESLE sorulur; çocuk doğru resmin tablasına KOŞAR
   * (kullanıcı: *"düşeceği yer önceden gösterilsin — 4 olan cevap doğru yerde olur"*). Ses bitene
   * dek kartlar soluk ve tablalar kapalı (`tablaAc`); cevap ancak TAZE GİRİŞTE sayılır (oyun).
   */
  tablaKur(yerler: Array<{ x: number; z: number }>, resimler: string[]) {
    this.tablaSil();
    this.tablaGeo ??= {
      disk: new THREE.CylinderGeometry(TABLA_YARICAP, TABLA_YARICAP + 0.06, 0.1, 28),
      halka: new THREE.TorusGeometry(TABLA_YARICAP + 0.04, 0.05, 6, 36).rotateX(Math.PI / 2),
      direk: new THREE.CylinderGeometry(0.035, 0.045, 1, 6).translate(0, 0.5, 0),
    };
    const G = this.tablaGeo;
    const yukle = new THREE.TextureLoader(), levhalar = tablaLevhalari(yerler);
    yerler.forEach((p, i) => {
      const g = new THREE.Group(), levha = levhalar[i];
      g.position.set(p.x, ZEMIN_Y, p.z);
      const disk = new THREE.Mesh(G.disk, new THREE.MeshLambertMaterial({ color: TABLA_RENK[i % TABLA_RENK.length] }));
      disk.position.y = 0.05;
      const halka = new THREE.Mesh(G.halka, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }));
      halka.position.y = 0.11;
      const direk = new THREE.Mesh(G.direk, new THREE.MeshLambertMaterial({ color: 0xf6ead2 }));
      direk.scale.y = TABLA_KART.y - TABLA_KART.boy * 0.42;   // kartın altında biter
      direk.position.set(levha.dx, 0, levha.dz);
      const tex = yukle.load(resimler[i] ?? "");
      tex.colorSpace = THREE.SRGBColorSpace;
      const kart = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, color: KART_KAPALI, depthWrite: false, depthTest: false }));
      kart.scale.setScalar(TABLA_KART.boy);   // 🔍 1.05 idi: çiftlikte resim küçük kalıyordu (23 Kasım 2026)
      kart.position.set(levha.dx, TABLA_KART.y, levha.dz);
      kart.renderOrder = KART_SIRASI;   // düşen elma ve çocuk harfin önünden geçmesin
      g.add(disk, halka, direk, kart);
      g.scale.setScalar(0.001);
      this.scene.add(g);
      this.tablalar.push({ g, disk, halka, kart, direk, levha, x: p.x, z: p.z, t: -i * 0.12, durum: "kapali" });
    });
    this.tablaAcikT = 0;
  }
  /** Ses bitti: tablalar açılır (kartlar tam renk, halkalar parlar). */
  tablaAc() {
    for (const t of this.tablalar) if (t.durum === "kapali") {
      t.durum = "acik";
      (t.kart.material as THREE.SpriteMaterial).color.set(0xffffff);
      this.parcacik("parilti", t.x, ZEMIN_Y + 0.4, t.z, 5);
    }
    this.tablaAcikT = 0.001;
  }
  /** Cevap: doğru tabla yeşil yanar ve kartı büyür; seçilen yanlışsa söner. `secilen` null = süre doldu. */
  tablaSonuc(secilen: number | null, dogru: number) {
    this.tablalar.forEach((t, i) => {
      t.durum = i === dogru ? "dogru" : i === secilen ? "yanlis" : "soluk";
      const hm = t.halka.material as THREE.MeshBasicMaterial;
      hm.color.set(i === dogru ? 0x4cd964 : i === secilen ? 0xff6b6b : 0xffffff);
      hm.opacity = i === dogru ? 1 : i === secilen ? 0.9 : 0.15;
      (t.kart.material as THREE.SpriteMaterial).opacity = i === dogru ? 1 : 0.35;
      (t.kart.material as THREE.SpriteMaterial).color.set(0xffffff);
      t.t = 0;
    });
    const d = this.tablalar[dogru];
    if (d) this.parcacik("parilti", d.x, ZEMIN_Y + 1.2, d.z, 14);
  }
  /** Tablalar yere çekilip kaybolur. */
  tablaSil() {
    for (const t of this.tablalar) {
      this.scene.remove(t.g);
      for (const m of [t.disk, t.halka, t.direk]) (m.material as THREE.Material).dispose();
      const km = t.kart.material as THREE.SpriteMaterial;
      km.map?.dispose(); km.dispose();
    }
    this.tablalar = [];
    this.tablaAcikT = 0;
  }
  /** Tablaların yerleri (oyun hangi tablada durulduğunu buradan bilir). */
  tablaYerleriAl(): Array<{ x: number; z: number }> { return this.tablalar.map((t) => ({ x: t.x, z: t.z })); }
  private tablaKare(dt: number) {
    if (!this.tablalar.length) return;
    const rz = hareketKatsayisi();
    if (this.tablaAcikT > 0) this.tablaAcikT += dt;
    this.tablalar.forEach((t, i) => {
      t.t += dt;
      // Çıkış: yerden fışkırır (sırayla, sıçrayarak).
      const c = Math.min(1, Math.max(0, t.t / 0.4));
      let s = t.durum === "kapali" || t.durum === "acik" ? (c <= 0 ? 0.001 : easeOutBack(c)) : 1;
      if (t.durum === "dogru") s = 1 + 0.18 * Math.max(0, 1 - t.t * 2) * Math.sin(t.t * 18);
      t.g.scale.setScalar(Math.max(0.001, s));
      // Kart süzülür; açıkken halka nabız atar; doğru kart büyür.
      const sal = Math.sin(this.zaman * 2.2 + i * 1.7) * 0.06 * rz;
      t.kart.position.y = TABLA_KART.y + sal + (t.durum === "dogru" ? 0.4 * Math.min(1, t.t / 0.4) : 0);
      t.kart.scale.setScalar(t.durum === "dogru" ? TABLA_KART.dogruBoy : t.durum === "acik" ? TABLA_KART.boy + 0.05 * Math.sin(this.zaman * 5 + i) : TABLA_KART.boy);
      const hm = t.halka.material as THREE.MeshBasicMaterial;
      if (t.durum === "acik") hm.opacity = 0.55 + 0.4 * (0.5 + 0.5 * Math.sin(this.zaman * 6 + i));
      // Çocuk tablanın üstündeyse disk hafif çöker (basıldığını hisseder).
      const ic = Math.hypot(t.x - this.oyuncuX, t.z - this.oyuncuZ) <= TABLA_YARICAP;
      t.disk.position.y = ic ? 0.02 : 0.05;
    });
  }

  // ---- Kargalar -------------------------------------------------------------------
  /**
   * 🐦‍⬛ Karga (kutu chibi, öbür hayvanlarla aynı dil): ayakları YERE basar, kafası ayrı döner (yüz
   * dokulu), gagası öne çıkar, kanatları omuzdan menteşeli, kuyruğu yelpaze. Davranışı saf beyinde
   * (`kargaAdim`, _ciftlikBahce) — burası yalnız çizer.
   */
  private kargaModeli(): Omit<KargaCizim, "b"> {
    const g = new THREE.Group(), govde = new THREE.Group();
    const kara = renkMat("#2b2f3c"), koyu = renkMat("#20232e"), gogus = renkMat("#3a4052"), gaga = renkMat("#5d606d"), ayak = renkMat("#4a4b55");
    govde.add(kutu(0.3, 0.28, 0.44, kara, 0, 0.36, 0));
    govde.add(kutu(0.24, 0.18, 0.05, gogus, 0, 0.34, 0.22));
    const kafa = pivot(0, 0.48, 0.18, yuzluKutu(0.26, 0.24, 0.24, "#2f3342", this.yuz("karga"), 0, 0.1, 0.05));
    kafa.add(kutu(0.1, 0.07, 0.16, gaga, 0, 0.06, 0.24), kutu(0.06, 0.05, 0.08, renkMat("#4a4c57"), 0, 0.05, 0.34));
    kafa.add(kutu(0.05, 0.07, 0.08, koyu, 0, 0.25, 0.02));
    govde.add(kafa);
    const kanatlar = [-1, 1].map((sx) => {
      const k = pivot(0.155 * sx, 0.45, 0.06, kutu(0.05, 0.2, 0.36, koyu, 0.02 * sx, -0.08, -0.07));
      govde.add(k);
      return k;
    }) as [THREE.Group, THREE.Group];
    const kuyruk = pivot(0, 0.38, -0.2, kutu(0.2, 0.05, 0.26, koyu, 0, 0, -0.12));
    kuyruk.rotation.x = 0.4;
    govde.add(kuyruk);
    for (const sx of [-1, 1]) govde.add(pivot(0.07 * sx, 0.22, 0.02, kutu(0.035, 0.22, 0.035, ayak, 0, -0.11, 0), kutu(0.08, 0.025, 0.11, ayak, 0, -0.21, 0.03)));
    g.add(govde);
    const golge = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.golgeMat);
    golge.rotation.x = -Math.PI / 2;
    golge.scale.set(0.6, 0.6, 1);
    golge.position.y = TEMAS_GOLGE_Y;
    this.scene.add(golge);
    g.scale.setScalar(1.15);
    return { g, govde, kafa, kanatlar, golge };
  }
  /** Tarlada duran (uçmamış) karga sayısı (deneme/ölçüm). */
  kargaSayisi(): number { return [...this.kargaGrup.values()].filter((k) => kargaYerdeMi(k.b) || k.b.durum === "gel").length; }
  kargaAyarla(liste: Array<{ i: number; x: number; z: number }>) {
    const var_ = new Set(liste.map((k) => k.i));
    // Saati dolan karga YOK OLMAZ, uçup gider (kovulmuş gibi ama ödülsüz).
    for (const [i, k] of this.kargaGrup) if (!var_.has(i)) kargaUcur(k.b);
    for (const k of liste) {
      if (this.kargaGrup.has(k.i)) continue;
      const c = this.kargaModeli();
      // Her karganın kendi tohumu: ikisi aynı anda aynı şeyi yapmaz.
      const b = kargaYeni(k.x, k.z, k.i * 131 + Math.floor(k.x * 17 + k.z * 29) + Math.floor(Math.random() * 1000));
      this.scene.add(c.g);
      this.kargaGrup.set(k.i, { ...c, b });
    }
  }
  /** Kovulabilecek (yerde duran) kargalar. */
  kargaKonumlari(): Array<{ i: number; x: number; z: number }> {
    return [...this.kargaGrup].filter(([, k]) => kargaYerdeMi(k.b)).map(([i, k]) => ({ i, x: k.b.x, z: k.b.z }));
  }
  /** Yeni konan kargalar (oyun "gak" der); okununca boşalır. */
  kargaKonanAl(): Array<{ x: number; z: number }> { const l = this.kargaKonan; this.kargaKonan = []; return l; }
  kargaKac(i: number) {
    const k = this.kargaGrup.get(i);
    if (!k || !kargaYerdeMi(k.b)) return;
    kargaUcur(k.b, this.oyuncuX, this.oyuncuZ);
    this.parcacik("tuy", k.b.x, ZEMIN_Y + 0.5, k.b.z, 6);
  }
  private kargaKare(dt: number) {
    // 🎬 Ara sahne / tek söz bandı: kargalar yerinde durur (zaman onlar için akmaz).
    if (this.sinemaDurgun) dt = 0;
    for (const [i, k] of this.kargaGrup) {
      const b = k.b, once = b.durum;
      kargaAdim(b, dt, this.oyuncuX, this.oyuncuZ);
      if (once === "gel" && b.durum !== "gel") {
        this.kargaKonan.push({ x: b.x, z: b.z });
        this.parcacik("toz", b.x, ZEMIN_Y + 0.05, b.z, 3);
      }
      if (b.durum === "uc" && b.t >= b.sure) {
        this.scene.remove(k.g); this.scene.remove(k.golge);
        k.g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !_kutuGeoMu(m.geometry)) m.geometry.dispose(); });
        k.golge.geometry.dispose();
        this.kargaGrup.delete(i);
        continue;
      }
      k.g.position.set(b.x, ZEMIN_Y + b.y, b.z);
      k.g.rotation.y = b.yon;
      k.kafa.rotation.y = b.kafa;
      // Gagalarken gövde ayaktan öne eğilir; kalkışta burun yukarı.
      k.govde.rotation.x = b.egil * 0.55;
      k.kafa.rotation.x = b.egil * 0.6;
      const nefes = 1 + Math.sin(this.zaman * 2.6 + i * 1.7) * 0.015;
      k.govde.scale.set(1, (1 - b.comel * 0.16) * nefes, 1);
      // Kanat: katlıyken gövdeye yapışık; açılınca yana kalkar; çırparken o açıklıkta salınır.
      const ac = b.cirp > 0 ? 0.55 + Math.sin(this.zaman * b.cirp * Math.PI * 2 + i) * 0.75 : b.kanat * 1.1;
      k.kanatlar[0].rotation.z = -ac; k.kanatlar[1].rotation.z = ac;
      // Gölge yerde kalır, karga yükseldikçe küçülüp solar.
      const h = Math.max(0, b.y);
      k.golge.position.set(b.x, ZEMIN_Y + TEMAS_GOLGE_Y, b.z);
      const gs = 0.6 / (1 + h * 0.35);
      k.golge.scale.set(gs, gs, 1);
      k.golge.visible = h < KARGA.gelYuk + 2 && !this.icerde;
    }
  }

  // ---- Kaçan tavuklar ---------------------------------------------------------
  /** Kaçan tavukların yerleri (oyun günün tohumuyla seçer). */
  kacakAyarla(yerler: Map<number, { x: number; z: number }>) {
    for (const [id, p] of yerler) {
      if (this.kacak.has(id)) continue;
      const g = this.hayvanlar.get(id);
      if (g) { g.x = g.hx = p.x; g.z = g.hz = p.z; }
    }
    for (const id of [...this.kacak.keys()]) if (!yerler.has(id)) this.kacakDon(id);
    this.kacak = new Map(yerler);
  }
  kacakDon(id: number) {
    const g = this.hayvanlar.get(id);
    this.kacak.delete(id);
    if (!g) return;
    this.parcacik("parilti", g.x, ZEMIN_Y + 0.5, g.z, 10);
    const [x, z] = this.binaKaresi(HAYVAN_BINASI[g.tur]);
    g.x = g.hx = x; g.z = g.hz = z;
    this.parcacik("konfeti", x, ZEMIN_Y + 0.6, z, 8);
  }
  /** 🧪 Yalnız geliştirme (model denetimi): karakterleri oyuncunun önüne, verilen yöne bakar dizer. */
  vitrin(turler: KarakterTuru[], yon = 0, aralik = 1.5) {
    turler.forEach((t, i) => {
      const k = this.karakterOlustur(t);
      k.grup.position.set(this.oyuncuX + (i - (turler.length - 1) / 2) * aralik, ZEMIN_Y, this.oyuncuZ + 1.6);
      k.grup.rotation.y = yon;
    });
  }

  kacakKonumlari(): Array<{ id: number; x: number; z: number }> {
    const out: Array<{ id: number; x: number; z: number }> = [];
    for (const id of this.kacak.keys()) { const g = this.hayvanlar.get(id); if (g) out.push({ id, x: g.x, z: g.z }); }
    return out;
  }

  // ---- Kardan adam -------------------------------------------------------------
  /** Kar topu geometrisi (bütün toplar paylaşır) ve topların son yeri (yuvarlanma dönüşü için). */
  private kardanGeo?: THREE.SphereGeometry;
  /** Kar topunun malzemesi: hafif kendi ışığı var (gece de karanlıkta seçilsin), kabuğu açık mavi. */
  private kardanMat?: { top: THREE.MeshLambertMaterial; kabuk: THREE.MeshBasicMaterial };
  private kardanSon: Array<{ x: number; z: number } | null> = [];
  /** Sıradaki hedefin yerde parlayan halkası ve kaidenin ⛄ tabelası (oyun sürerken). */
  private kardanHalka?: THREE.Mesh;
  private kardanTabela?: THREE.Sprite;
  /** Kardan adamın sallanma açısı (radyan; canlanmadan önce). */
  private kardanAci = 0;
  kardanSalla(aci: number) { this.kardanAci = aci; }
  /**
   * Kar topları: yerde, çocuğun önünde (yuvarlanıyor) ya da kaidede üst üste. 21 Kasım 2026: beyaz karda beyaz
   * leke seçilmiyordu → toplar mavi bir dış çizgi (arka yüz kabuğu) ve açık mavi kar topakları taşır; yerde
   * yuvarlanırken döner (topaklar döndüğü için yuvarlandığı görülür). `isaret`: sıradaki hedefin yerdeki halkası
   * (`hedef`; null: yok) ve kaidenin üstündeki tabela yazısı (`tabela`; null: yok). Boş liste her şeyi gizler.
   */
  kardanAyarla(
    toplar: ReadonlyArray<{ x: number; z: number; r: number; kaide: number | null; y?: number }>,
    sus: { burun: boolean; atki: boolean },
    isaret: { hedef: { x: number; z: number; r: number } | null; tabela: string | null } = { hedef: null, tabela: null },
  ) {
    const geo = (this.kardanGeo ??= new THREE.SphereGeometry(1, 16, 12));
    while (this.kardanToplar.length < toplar.length) {
      const mat = (this.kardanMat ??= { top: new THREE.MeshLambertMaterial({ color: "#f4f9ff", emissive: "#4a5b70" }), kabuk: new THREE.MeshBasicMaterial({ color: 0x7db8f0, side: THREE.BackSide }) });
      const m = new THREE.Mesh(geo, mat.top);
      // Dış çizgi: biraz büyük, ARKA yüzü çizilen mavi kabuk (her ışıkta seçilir).
      const kabuk = new THREE.Mesh(geo, mat.kabuk);
      kabuk.scale.setScalar(1.1);
      m.add(kabuk);
      // Kar topakları: yüzeyden hafif taşan açık mavi tümsekler (yuvarlanırken dönerler).
      for (const [x, y, z] of [[0.62, 0.45, 0.55], [-0.7, 0.1, 0.62], [0.1, -0.55, 0.78], [-0.2, 0.78, -0.55], [0.75, -0.3, -0.5]]) {
        const t = new THREE.Mesh(geo, renkMat("#cfe2f7"));
        t.scale.setScalar(0.24);
        t.position.set(x, y, z).setLength(0.82);
        m.add(t);
      }
      this.scene.add(m); this.kardanToplar.push(m);
    }
    this.kardanToplar.forEach((m, i) => {
      const t = toplar[i];
      m.visible = !!t;
      if (!t) { this.kardanSon[i] = null; return; }
      m.scale.setScalar(t.r);
      if (t.kaide !== null) {
        // Kaidede: alttaki büyük, üsttekiler sırayla oturur.
        // Sallanırken kaidenin üstünden (tabandan) eğilir: yükseldikçe yana kayar.
        const yuk = kardanAltlar(toplar, t.kaide) + t.r * 0.95;
        m.position.set(KARDAN.kaide.x + Math.sin(this.kardanAci) * yuk, ZEMIN_Y + KARDAN_KAIDE_Y + Math.cos(this.kardanAci) * yuk, KARDAN.kaide.z);
        this.kardanSon[i] = null;
        return;
      }
      m.position.set(t.x, ZEMIN_Y + t.r + (t.y ?? 0), t.z);
      // Yuvarlanma: gidilen yolun yönüne dik eksende, yol / yarıçap kadar döner.
      const son = this.kardanSon[i];
      if (son) {
        const dx = t.x - son.x, dz = t.z - son.z, d = Math.hypot(dx, dz);
        if (d > 1e-4 && d < 1.5) m.rotateOnWorldAxis(this._v.set(dz / d, 0, -dx / d), d / t.r);
      }
      this.kardanSon[i] = { x: t.x, z: t.z };
    });
    // Sıradaki hedef: yerde nabız atan sarı halka.
    const h = toplar.length ? isaret.hedef : null;
    if (h && !this.kardanHalka) {
      this.kardanHalka = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 6, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.9, depthWrite: false }));
      this.kardanHalka.renderOrder = 2;
      this.scene.add(this.kardanHalka);
    }
    if (this.kardanHalka) {
      this.kardanHalka.visible = !!h;
      if (h) {
        const nabiz = 1 + 0.08 * Math.sin(this.zaman * 6);
        this.kardanHalka.position.set(h.x, ZEMIN_Y + 0.06, h.z);
        this.kardanHalka.scale.set(h.r * nabiz, 1, h.r * nabiz);
        (this.kardanHalka.material as THREE.MeshBasicMaterial).opacity = 0.7 + 0.25 * Math.sin(this.zaman * 6);
      }
    }
    // Kaidenin tabelası "⛄ Kardan adam" (yazı dile göre oyundan gelir): kaidenin hemen üstünde, alçakta (ağacın
    // tacına karışmasın); ok kaideyi gösterirken (top taşınırken) çakışmasın diye kaidenin yanına geçer. Derinlik
    // sınanır: önündeki çocuk ve toplar onu örter, o onları örtmez. Dil değişince eski doku ve malzeme atılır.
    const yazi = toplar.length ? isaret.tabela : null;
    if (yazi && (!this.kardanTabela || this.kardanTabela.userData.yazi !== yazi)) {
      if (this.kardanTabela) {
        this.scene.remove(this.kardanTabela);
        const eski = this.kardanTabela.material;
        eski.map?.dispose(); eski.dispose();
      }
      const mat = this.tabelaMatYap("⛄", yazi, "#1f4f8f");
      mat.depthTest = true;
      this.kardanTabela = new THREE.Sprite(mat);
      this.kardanTabela.userData.yazi = yazi;
      this.kardanTabela.scale.set(2.4, 0.96, 1);
      this.scene.add(this.kardanTabela);
    }
    if (this.kardanTabela) {
      // Top taşınırken (ok ve halka kaidede) tabela gizlenir: çocuğun yürüdüğü yeri ve sıradaki topu örtmesin.
      const K = KARDAN.kaide, okKaidede = !!h && h.x === K.x && h.z === K.z;
      this.kardanTabela.visible = !!yazi && !okKaidede;
      this.kardanTabela.position.set(K.x, ZEMIN_Y + KARDAN_KAIDE_Y + kardanAltlar(toplar, 3) + 0.95, K.z);
    }
    // Süs: havuç burun + yün atkı + kömür gözler (üç top kaidedeyse).
    const tamam = toplar.length === 3 && toplar.every((t) => t.kaide !== null);
    if (tamam && !this.kardanSus) {
      const g = new THREE.Group();
      const ust = this.kardanToplar[toplar.findIndex((t) => t.kaide === 2)];
      const r = toplar.find((t) => t.kaide === 2)!.r;
      for (const s of [-1, 1]) g.add(kutu(0.07, 0.07, 0.04, renkMat("#222"), s * r * 0.35, r * 0.25, r * 0.92));
      if (sus.burun) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.07, r * 0.9, 6), renkMat("#ff8a1e")); b.rotation.x = Math.PI / 2; b.position.set(0, 0, r * 1.2); g.add(b); }
      if (sus.atki) { const a = new THREE.Mesh(new THREE.TorusGeometry(r * 0.95, 0.08, 6, 14), renkMat("#e53935")); a.rotation.x = Math.PI / 2; a.position.y = -r * 0.8; g.add(a); }
      g.position.copy(ust.position);
      // Yüz kameraya (güneye) dönük kalsın: üst top yuvarlanırken dönmüştü, süs onun dönüşünü almaz.
      ust.rotation.set(0, 0, 0);
      this.scene.add(g); this.kardanSus = g;
      this.parcacik("konfeti", KARDAN.kaide.x, ZEMIN_Y + 2.5, KARDAN.kaide.z, 30);
    }
    // Süs üst topu izler (sallanırken de).
    if (this.kardanSus) {
      const ui = toplar.findIndex((t) => t.kaide === 2);
      if (ui >= 0) { this.kardanSus.position.copy(this.kardanToplar[ui].position); this.kardanSus.rotation.z = -this.kardanAci; }
    }
    if (!toplar.length && this.kardanSus) {
      this.scene.remove(this.kardanSus);
      // ⚠️ Gözler paylaşılan kutu geometrisini kullanır: o atılmaz.
      this.kardanSus.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !_kutuGeoMu(m.geometry)) m.geometry.dispose(); });
      this.kardanSus = undefined;
    }
  }

  // ---- 🏘️ Dağ Köyü (`_ciftlikKoy.ts`) ----------------------------------------------------
  private koyNoktaGecer(x: number, z: number): boolean {
    // Çıkış tetiğinin ötesine de bir blok yürünür: gövde (0,27) tetiği en az 0,7 geçebilsin (düşük kare hızında, atla).
    if (z >= KOY.uzun - 0.02) return x > KOY_CIKIS.x0 && x < KOY_CIKIS.x1 + 1 && z < KOY_CIKIS_Z + 1;
    return koyGecer(Math.floor(x), Math.floor(z));
  }
  private koyGovdeGecer(x: number, z: number, r: number) {
    return this.koyNoktaGecer(x - r, z - r) && this.koyNoktaGecer(x + r, z - r) && this.koyNoktaGecer(x - r, z + r) && this.koyNoktaGecer(x + r, z + r)
      // 🧍 Kişilerin (usta, yürüyen komşu, onaran usta) içine yürünmez — aynı saatle (`koyZamani`).
      && !koyKisiyeDeger(x, z, r, this.koySaat, this.koyEk.insaat as OnarimId | null, this.koyEngelKonum);
  }
  /** Köy çarpışmasının kişi konumu: sürülen kişi sürüldüğü yerde; çiftlikte çalışan Marangoz Usta köyde engel değil. */
  private readonly koyEngelKonum = (id: string) => (id === "k_marangoz" && this.marangozCiftlikte ? { x: -1e4, z: -1e4 } : this.surulenKonum(id));
  /**
   * Çocuk köyün güney kenarını geçip çizili çıkış yolunda `KOY_CIKIS_Z`'ye vardı mı: orada kısa bir adım atar, ekran kararır
   * (`gecisBaslat`); adım bitince (bir sonraki sorguda) doğru döner, oyun çiftliğe döndürür.
   */
  koydenCiktiMi() {
    if (!this.koyde) return false;
    if (this.gecisHazir === "ada") { this.gecisHazir = null; return true; }
    if (!this.sekme && this.oyuncuZ - KOY.z0 > KOY_CIKIS_Z) this.gecisBaslat(KOY_GECIS_ADIM, "ada");
    return false;
  }
  /** 🚶 Köyde yürüyen komşular (`_ciftlikKoy.ts` → `komsuKonumu`): ilk girişte kurulur, köy dışında gizlenir. */
  private koyHalk: Karakter[] = [];
  /**
   * Komşuların konumunu veren saat (oyunun hedef bulması aynı saati kullanır). Ara sahne (sinema yuvası) sürerken
   * DURUR: yoksa yürüyen komşu donmuş çocuğun ve sahnedeki köylülerin içinden geçiyordu (bağımsız denetim, 20 Kas 2026).
   */
  private koySaat = 0;
  /** Oyun her karede yazar: sinema yuvası dolu mu (herhangi bir sinema; komşu saati durur). */
  koySaatDurgun = false;
  /**
   * Oyun her karede yazar: ara sahne olayı ya da tek söz bandı sürüyor mu. Doluyken çiftlikte gezinen Pıtırcıklar ve
   * hayvanlar yerinde durur (boşta canlanır): sahnenin içine yürümesinler (20 Kas 2026). Sabah gösterisinde YAZILMAZ:
   * orada Pıtırcıklar iş yapar, görünüşü değişmesin (ana oturum kararı).
   */
  sinemaDurgun = false;
  get koyZamani() { return this.koySaat; }
  // ---- 🎬 ara sahnede kişi sürme (`_ciftlikOlay.ts` → `KisiSurucu`) -------------------------------
  /** Sürülen kişiler (yerel poz; `kisiSurucu.alan`ın yereli). Alandan çıkınca ve köy yeniden kurulunca boşalır. */
  readonly kisiSurucu = new KisiSurucu();
  /** Sürülen KÖY kişisinin anlık yerel konumu (köydeki çarpışma ve tezgâh penceresi bunu kullanır). */
  readonly surulenKonum = (id: string) => (this.kisiSurucu.alan === "koy" ? this.kisiSurucu.poz(id) : undefined);
  /** Çocuk çiftlik adasında mı (hiçbir ayrı alanda, evde ya da iç mekânda değil). */
  get ciftlikte() {
    return !this.icerde && !this.magarada && !this.yaylada && !this.labirentte && !this.ormanda && !this.koyde && !this.golgede && !this.korude && !this.bulmacada && !this.mercanda && !this.muzede;
  }
  /** Çocuk olayın alanında mı (köy olayında köyde, çiftlik olayında çiftlikte). */
  olayAlanindaMi(a: OlayAlan) { return a === "koy" ? this.koyde : this.ciftlikte; }
  /** Kişi sürülüyorsa pozunu uygular ve true döner (kişinin kendi kare işlevi o karede atlanır). */
  private suruleniUygula(kar: Karakter, id: string, dt: number): boolean {
    const p = this.surulenKonum(id);
    if (!p) return false;
    kar.grup.position.set(KOY.x0 + p.x, ZEMIN_Y, KOY.z0 + p.z);
    kar.grup.rotation.y = p.yon;
    this.karakterAnim(kar, dt, p.yuruyor ? 0.6 : 0, -1);
    return true;
  }
  private _olayV = new THREE.Vector3();
  /** Olay alanının yerel noktası (gövde ortası) ekranın dışında mı. `pay`: ekran kenarının ötesinde tutulan pay
   *  (NDC; 1 = tam kenar). Varsayılan pay gövdenin yarısı da çıkmış olsun diye kenarın epey ötesi.
   *  `y`: yerden yükseklik (uçan baykuş; yürüyenlerde gövde ortası). `alan`: yoksa sürücünün alanı. */
  olayNoktasiGorunmez(x: number, z: number, pay = 1.3, y = 0.8, alan: OlayAlan = this.kisiSurucu.alan): boolean {
    const k = OLAY_KOKEN[alan];
    this._olayV.set(k.x0 + x, ZEMIN_Y + y, k.z0 + z).project(this.camera);
    return Math.abs(this._olayV.x) > pay || Math.abs(this._olayV.y) > pay || this._olayV.z > 1;
  }
  /** 💬 Konuşanın başında ifade balonu (tek sprite, sahneye eklenir; köy yeniden kurulunca kaybolmaz). */
  private ifadeSprite: THREE.Sprite | null = null;
  private ifadeMatlari = new Map<string, THREE.SpriteMaterial>();
  private ifade: { id: string; ikon: string; tek: boolean } | null = null;
  /** `tek`: bir kişinin tek cümlelik sözü (ara sahne değil): konuşan `sozKonusani` ile bulunur. */
  ifadeGoster(id: string | null, ikon = "", tek = false) {
    this.ifade = id ? { id, ikon, tek } : null;
    if (!this.ifade) { if (this.ifadeSprite) this.ifadeSprite.visible = false; return; }
    let mat = this.ifadeMatlari.get(ikon);
    if (!mat) {
      const c = document.createElement("canvas"); c.width = 128; c.height = 144;
      const g = c.getContext("2d");
      if (g) {
        g.fillStyle = "rgba(255,255,255,0.97)"; g.strokeStyle = "#5d4037"; g.lineWidth = 7;
        g.beginPath(); g.roundRect(6, 6, 116, 110, 34); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(50, 112); g.lineTo(64, 138); g.lineTo(78, 112); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(50, 116); g.lineTo(64, 138); g.lineTo(78, 116); g.stroke();
        g.textAlign = "center"; g.textBaseline = "middle"; g.font = "72px sans-serif"; g.fillStyle = "#000";
        g.fillText(ikon, 64, 64);
      }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      mat = new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, fog: false, transparent: true });
      this.ifadeMatlari.set(ikon, mat);
    }
    if (!this.ifadeSprite) {
      this.ifadeSprite = new THREE.Sprite(mat);
      this.ifadeSprite.renderOrder = 22;
      this.ifadeSprite.scale.set(0.95, 1.07, 1);
      this.scene.add(this.ifadeSprite);
    }
    this.ifadeSprite.material = mat;
  }
  /** Ara sahnede konuşanın karakteri: köyde köylü ya da baykuş, çiftlikte Pıtırcık ya da baykuş. */
  private olayKisiKar(id: string): Karakter | null {
    if (id === "baykus") return this.olayBaykusKar?.grup.visible ? this.olayBaykusKar : null;
    if (this.kisiSurucu.alan === "ciftlik") { const g = this.pitirler.get(id as PitirId); return g?.kar.grup.visible ? g.kar : null; }
    const t = this.tezgahcilar.find((u) => u.id === id);
    if (t) return t.kar;
    if (id === "usta") return this.ustaKar;
    if (id.startsWith("k_")) return this.koyHalk[KOMSU_SIRASI.indexOf(id.slice(2) as (typeof KOMSU_SIRASI)[number])] ?? null;
    return null;
  }
  /** Tek sözde konuşanın karakteri, yalnız dünyada görünür ve çocuğun yakınındaysa (uzaktaki yürüyen komşunun
   *  başında balon çıkmasın). Kimlikler: köylü, `usta`, `k_<komşu>`, iç mekân sahibi, `muzeci`, `orman_baykus`,
   *  çiftlik alanında Pıtırcık kimliği. */
  private sozKonusani(id: string): Karakter | null {
    let kar: Karakter | null = null;
    if (id === "orman_baykus") kar = this.ormanda ? this.baykusKar ?? null : null;
    else if (id === "muzeci") kar = this.muzeciKar;
    else if (this.icMekandaMi() && this.icKisiler.has(id as KisiId)) kar = this.icKisiler.get(id as KisiId) ?? null;
    else if (this.ciftlikte && this.pitirler.has(id as PitirId)) kar = this.pitirler.get(id as PitirId)?.kar ?? null;
    else if (this.koyde) {
      const t = this.tezgahcilar.find((u) => u.id === id);
      kar = t ? t.kar : id === "usta" ? this.ustaKar : id.startsWith("k_") ? this.koyHalk[KOMSU_SIRASI.indexOf(id.slice(2) as (typeof KOMSU_SIRASI)[number])] ?? null : null;
    }
    if (!kar || !kar.grup.visible) return null;
    const p = kar.grup.position;
    // Odada (müze, bina içi) herkes görünür; dışarıda yalnız yakındaki (uzakta yürüyen komşu değil).
    return this.muzede || Math.hypot(p.x - this.oyuncuX, p.z - this.oyuncuZ) <= 5 ? kar : null;
  }
  private ifadeKare() {
    const sp = this.ifadeSprite;
    if (!sp) return;
    const kar = !this.ifade ? null : this.ifade.tek ? this.sozKonusani(this.ifade.id)
      : this.olayAlanindaMi(this.kisiSurucu.alan) ? this.olayKisiKar(this.ifade.id) : null;
    sp.visible = !!kar;
    // Balon başın üstünde: baykuş kaideye konar, Pıtırcık hoplar ya da süzülür (köylüler yerde, y = ZEMIN_Y).
    const taban = kar ? kar.grup.position.y : ZEMIN_Y;
    if (kar) sp.position.set(kar.grup.position.x, basUstuY({ tabanY: taban, tepe: kar.tepe ?? kar.boy, olcek: kar.grup.scale.y, govdeY: kar.govde.position.y, govdeOlcek: kar.govde.scale.y, ust: 1.25, salinim: (1 + Math.sin(this.zaman * 3)) * 0.04 }), kar.grup.position.z);
  }
  // ---- 🦉 ara sahnede Bilge Baykuş (köyde anıt sahneleri, çiftlikte açılış) ---------------------------------
  // Ormandaki baykuştan (`baykusKar`) AYRI bir örnek: yalnız ara sahne onu sürerken (`kisiSurucu.poz("baykus")`)
  // görünür; alandan çıkınca ya da uçup gidince gizlenir (geometri paylaşılır, atılmaz). Uçarken kanat çırpar,
  // alçalırken kanatlarını açıp süzülür, konunca birkaç kez çırpıp kanatlarını toplar; gölgesi yerdedir.
  private olayBaykusKar?: Karakter;
  /** Konduktan sonra geçen süre (sn; konma çırpışı için). */
  private olayBaykusKonma = 9;
  private olayBaykusKare(dt: number) {
    const alan = this.kisiSurucu.alan, k = OLAY_KOKEN[alan];
    const p = this.olayAlanindaMi(alan) ? this.kisiSurucu.poz("baykus") : undefined;
    if (!p) { if (this.olayBaykusKar) this.olayBaykusKar.grup.visible = false; return; }
    let ilk = false;
    if (!this.olayBaykusKar) { this.olayBaykusKar = this.karakterOlustur("baykus"); this.olayBaykusKar.grup.scale.setScalar(1.6); ilk = true; }
    const b = this.olayBaykusKar, y = p.y ?? 0;
    if (!b.grup.visible) ilk = true;
    b.grup.visible = true;
    b.grup.position.set(k.x0 + p.x, ZEMIN_Y + y, k.z0 + p.z);
    if (ilk) b.grup.rotation.y = p.yon;
    else b.grup.rotation.y += Math.atan2(Math.sin(p.yon - b.grup.rotation.y), Math.cos(p.yon - b.grup.rotation.y)) * Math.min(1, dt * 6);
    // Gölge yerde; yükseldikçe küçülür.
    b.golge.position.y = temasGolgeY(y, b.grup.scale.y);
    const gs = 0.75 * Math.max(0.35, 1 - y / 12);
    b.golge.scale.set(gs, gs, 1);
    this.karakterAnim(b, dt, 0, -1);
    if (p.yuruyor) {
      this.olayBaykusKonma = 0;
      // Yüksekte çırpar; alçalırken (konmaya yakın) kanatları açık süzülür.
      const ac = y < 1.8 ? 1.0 + Math.sin(this.zaman * 8) * 0.2 : 0.6 + Math.sin(this.zaman * 16) * 0.55;
      b.ekstra.forEach((e, i) => { e.rotation.z = (i % 2 ? 1 : -1) * ac; });
      b.govde.rotation.x = 0.25;
    } else {
      this.olayBaykusKonma += dt;
      b.govde.rotation.x *= Math.max(0, 1 - dt * 8);
      // Konunca ~0,8 sn sönen çırpış, sonra kanat toplanır (boşta ara sıra gerinir: `karakterAnim`).
      if (this.olayBaykusKonma < 0.8) {
        const ac = (1 - this.olayBaykusKonma / 0.8) * (0.6 + Math.sin(this.zaman * 18) * 0.5);
        b.ekstra.forEach((e, i) => { e.rotation.z = (i % 2 ? 1 : -1) * ac; });
      }
    }
  }
  private koyHalkKare(dt: number) {
    if (this.koyde && !this.koyHalk.length) {
      // 🧑 Her komşu AYRI bir insan (`_ciftlikKisi.ts`): yüzü, saçı, giysisi, boyu ve elindeki şey farklı.
      this.koyHalk = KOMSU_SIRASI.map((id) => this.kisiOlustur(`k_${id}` as KisiId));
    }
    this.koyHalk.forEach((kar, i) => {
      // 🪚 Marangoz Usta iş gününde gündüz çiftlikte çalışır: köyde yürümez (tezgâhta çırağı ve "çiftlikte" levhası).
      kar.grup.visible = this.koyde && !(KOMSU_SIRASI[i] === "marangoz" && this.marangozCiftlikte);
      if (!kar.grup.visible) return;
      if (this.suruleniUygula(kar, `k_${KOMSU_SIRASI[i]}`, dt)) return;
      const k = komsuKonumu(KOMSU_SIRASI[i], this.koySaat);
      kar.grup.position.set(KOY.x0 + k.x, ZEMIN_Y, KOY.z0 + k.z);
      // Dururken çocuğa döner.
      kar.grup.rotation.y = k.yuruyor ? k.yon : Math.atan2(this.oyuncuX - (KOY.x0 + k.x), this.oyuncuZ - (KOY.z0 + k.z));
      this.karakterAnim(kar, dt, k.yuruyor ? 0.6 : 0, -1);
    });
  }
  koyYerel() { return { x: this.oyuncuX - KOY.x0, z: this.oyuncuZ - KOY.z0 }; }
  /** 🔨 Süren onarım ve hamamın açık olup olmadığı (oyun her karede yazar; değişince köy yeniden kurulur). */
  private koyEk: { insaat: string | null; hamam: boolean; kesikAgac: string } = { insaat: null, hamam: false, kesikAgac: "" };
  koyEkAyarla(insaat: string | null, hamam: boolean, kesikAgaclar: readonly number[] = []) {
    const kesikAgac = kesikAgaclar.join(",");
    if (this.koyEk.insaat === insaat && this.koyEk.hamam === hamam && this.koyEk.kesikAgac === kesikAgac) return;
    this.koyEk = { insaat, hamam, kesikAgac };
    if (this.koyde) this.koyKur();
  }
  // ---- 🧑‍🍳 Tezgâh ustaları ve 🧑‍🏫 müzeci (`_ciftlikKoy.ts` → `TEZGAHCILAR`) ----------------
  private tezgahcilar: Array<{ id: KoyTezgah; kar: Karakter; faz: number }> = [];
  /** 🪚 Marangoz Usta çiftlikteyken tezgâhın önündeki "🔨 Çiftlikte" levhası (dil değişince yeniden çizilir). */
  private marangozLevha: { sp: THREE.Sprite; dil: string } | null = null;
  /** Ustaların iş olayları (vuruş / sesleniş): oyun her karede boşaltır, ses ve konuşma balonu çıkarır. */
  tezgahOlaylari: KoyTezgah[] = [];
  private tezgahciKare(dt: number) {
    if (this.koyde && !this.tezgahcilar.length) {
      this.tezgahcilar = KOY_TEZGAH_SIRASI.map((id, i) => {
        // 🧑 Her usta AYRI bir insan (`_ciftlikKisi.ts`): yüzü, saçı, giysisi ve elindeki alet kendine özgü.
        const kar = this.kisiOlustur(id);
        return { id, kar, faz: (i * 0.37) % 1 };
      });
    }
    for (const u of this.tezgahcilar) {
      u.kar.grup.visible = this.koyde;
      if (!this.koyde) continue;
      // 🎬 Ara sahne bu ustayı sürüyor: işi, vuruşu ve seslenişi o sırada yok (`_ciftlikOlay.ts`).
      if (this.suruleniUygula(u.kar, u.id, dt)) continue;
      const b = TEZGAHCILAR[u.id], y = tezgahciYeri(u.id), wx = KOY.x0 + y.x, wz = KOY.z0 + y.z;
      u.kar.grup.position.set(wx, ZEMIN_Y, wz);
      const once = u.faz;
      u.faz = (u.faz + dt / b.tempo) % 1;
      if (b.is) {
        // İş başında: tezgâha (güneye) dönük, kolunu sallar; vuruş anında kıvılcım/talaş ve ses olayı.
        u.kar.grup.rotation.y = 0;
        const vurus = Math.min(1, u.faz * 2.2);            // hızlı vuruş, sonra kısa bekleme
        this.karakterAnim(u.kar, dt, 0, vurus < 1 ? vurus : -1);
        if (once < 0.25 && u.faz >= 0.25) {
          this.tezgahOlaylari.push(u.id);
          const isY = tezgahIsYeri(u.id);
          this.parcacik(u.id === "marangoz" ? "toz" : "parilti", KOY.x0 + isY.x, ZEMIN_Y + 0.75, KOY.z0 + isY.z, u.id === "marangoz" ? 5 : 6);
        }
      } else {
        // Satıcı: yakındaysan sana döner; arada seslenir.
        const yakin = Math.hypot(this.oyuncuX - wx, this.oyuncuZ - wz) < 7;
        u.kar.grup.rotation.y = yakin ? Math.atan2(this.oyuncuX - wx, this.oyuncuZ - wz) : 0;
        this.karakterAnim(u.kar, dt, 0, -1);
        if (u.faz < once) this.tezgahOlaylari.push(u.id);
      }
    }
    if (this.tezgahOlaylari.length > 12) this.tezgahOlaylari.length = 0;
    // 🪚 Usta çiftlikte çalışırken atölyenin tezgâhında küçük levha "🔨 Çiftlikte" (pencere yine açılır, çırak sipariş alır).
    const levha = this.koyde && this.marangozCiftlikte;
    if (levha) {
      const dil = getGameLang() === "en" ? "en" : "tr";
      if (!this.marangozLevha || this.marangozLevha.dil !== dil) {
        if (this.marangozLevha) this.scene.remove(this.marangozLevha.sp);
        const sp = this.tabelaSprite("🔨", dil === "en" ? "At the farm" : "Çiftlikte", "#f57c00");
        sp.scale.set(2.0, 0.8, 1);
        const t = KOY_TEZGAHLARI.marangoz;
        sp.position.set(KOY.x0 + t.x - 0.3, ZEMIN_Y + 2.6, KOY.z0 + t.z + 1.15);
        this.scene.add(sp);
        this.marangozLevha = { sp, dil };
      }
    }
    if (this.marangozLevha) this.marangozLevha.sp.visible = levha;
    // 🧑‍🏫 Müzeci: müze salonunda masanın yanında, çocuğa dönük.
    const muzede = this.muzede && this.muzeTur === "muze";
    if (muzede && !this.muzeciKar) {
      this.muzeciKar = this.kisiOlustur("muzeci");
    }
    if (this.muzeciKar) {
      this.muzeciKar.grup.visible = muzede;
      if (muzede) {
        const mx = MUZE.x0 + MUZECI.x, mz = MUZE.z0 + MUZECI.z;
        this.muzeciKar.grup.position.set(mx, ZEMIN_Y, mz);
        this.muzeciKar.grup.rotation.y = Math.atan2(this.oyuncuX - mx, this.oyuncuZ - mz);
        this.karakterAnim(this.muzeciKar, dt, 0, -1);
      }
    }
  }
  private muzeciKar: Karakter | null = null;
  /** 🪧 Köyün tabelaları ve HUD'ın ekranda ayırdığı kutular (oyun ölçüp yazar: `hudAlanlari`). */
  private koyTabelalari: THREE.Sprite[] = [];
  private hudKutulari: EkranKutusu[] = [];
  private _tabV = new THREE.Vector3();
  /** HUD kutuları (CSS pikseli, tuvalin sol üstüne göre): tabela bunlara değince solar. */
  hudAlanlari(kutular: EkranKutusu[]) { this.hudKutulari = kutular; }
  /** Bu karede her köy tabelasının ekrandaki kutusu (CSS pikseli) — bekçi ve ölçüm için de. */
  koyTabelaKutulari(): Array<{ kutu: EkranKutusu; opaklik: number; gorunur: boolean }> {
    return this.koyTabelalari.map((sp) => ({ kutu: this.spriteKutusu(sp), opaklik: (sp.material as THREE.SpriteMaterial).opacity, gorunur: sp.visible }));
  }
  private spriteKutusu(sp: THREE.Sprite): EkranKutusu {
    sp.getWorldPosition(this._v);
    const el = this.renderer.domElement, h = el.clientHeight, w = el.clientWidth;
    const derinlik = Math.max(0.1, -this._tabV.copy(this._v).applyMatrix4(this.camera.matrixWorldInverse).z);
    const ppu = h / (2 * derinlik * Math.tan((this.camera.fov * Math.PI) / 360));
    const p = this._v.project(this.camera);
    const cx = (p.x + 1) / 2 * w, cy = (1 - p.y) / 2 * h;
    const s = sp.getWorldScale(this._tabV);
    return { x0: cx - (s.x / 2) * ppu, y0: cy - (s.y / 2) * ppu, x1: cx + (s.x / 2) * ppu, y1: cy + (s.y / 2) * ppu };
  }
  /** Oyun her karede yazar: seyredilen ara sahne sürüyor mu. Sürerken bütün tabela ve levhalar gizlenir (kameranın yakınında dev
   *  boyda ekrana biniyor, sahneyi ve "Geç" düğmesini örtüyorlardı), bitince yumuşakça döner. */
  araSahne = false;
  private levhaAlfa = 1;
  /** Köy tabelası olmayan levhalar: yapım "🔨 N", engel "⏳", Marangoz "Çiftlikte", kardan adam. */
  levhalar(): THREE.Sprite[] {
    return [...[...this.yapimIsaretleri.values(), ...this.devIsaretleri.values()].map((i) => i.sp), ...(this.marangozLevha ? [this.marangozLevha.sp] : []), ...(this.kardanTabela ? [this.kardanTabela] : [])];
  }
  private tabelaHudKare(dt: number) {
    const k = Math.min(1, dt * 10), levha = this.araSahne ? 0 : 1;
    if (this.levhaAlfa !== levha) {
      this.levhaAlfa += (levha - this.levhaAlfa) * k;
      if (Math.abs(levha - this.levhaAlfa) < 0.02) this.levhaAlfa = levha;
    }
    // Malzemeyi levhalar paylaşır; sahne sırasında kurulan yeni levha da aynı değeri alır.
    for (const sp of this.levhalar()) (sp.material as THREE.SpriteMaterial).opacity = this.levhaAlfa;
    if (!this.koyde || !this.koyTabelalari.length) return;
    this.camera.updateMatrixWorld();
    for (const sp of this.koyTabelalari) {
      const hedef = this.araSahne ? 0 : this.hudKutulari.length ? tabelaHudGorunurlugu(this.spriteKutusu(sp), this.hudKutulari) : 1;
      const m = sp.material as THREE.SpriteMaterial;
      m.opacity += (hedef - m.opacity) * k;
      if (hedef === 0 && m.opacity < 0.02) m.opacity = 0;
      if (hedef === 1 && m.opacity > 0.98) m.opacity = 1;
      m.transparent = true;
      sp.visible = m.opacity > 0;
    }
  }
  /** 🪧 Uzaktan okunan simgeli tabela (yapıların ARKASINDA kalsa da görünür: derinlik sınanmaz). */
  private tabelaMatlari = new Map<string, THREE.SpriteMaterial>();
  /** Simgeli tabelanın malzemesi (önbelleksiz: sahibi atar). Derinlik sınanmaz: önündeki şeylerin üstünde çizilir. */
  private tabelaMatYap(ikon: string, ad: string, renk: string): THREE.SpriteMaterial {
      const c = document.createElement("canvas"); c.width = 320; c.height = 128;
      const g = c.getContext("2d");
      if (g) {
        g.fillStyle = "rgba(255,255,255,0.97)"; g.beginPath(); g.roundRect(5, 5, 310, 118, 30); g.fill();
        g.strokeStyle = renk; g.lineWidth = 9; g.stroke();
        g.textBaseline = "middle"; g.textAlign = "center"; g.font = "66px sans-serif"; g.fillStyle = "#000";
        g.fillText(ikon, 66, 68);
        let fs = 44; g.font = `bold ${fs}px sans-serif`;
        while (g.measureText(ad).width > 176 && fs > 22) { fs -= 2; g.font = `bold ${fs}px sans-serif`; }
        g.fillStyle = "#3b2a1a"; g.textAlign = "left"; g.fillText(ad, 118, 66);
      }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      return new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, fog: false });
  }
  private tabelaSprite(ikon: string, ad: string, renk: string): THREE.Sprite {
    const anahtar = `${ikon}|${ad}|${renk}`;
    let mat = this.tabelaMatlari.get(anahtar);
    if (!mat) { mat = this.tabelaMatYap(ikon, ad, renk); this.tabelaMatlari.set(anahtar, mat); }
    const sp = new THREE.Sprite(mat);
    sp.renderOrder = 20;
    return sp;
  }
  /** 🔨 Anıtı onaran usta: iskelenin önünde durur, çekiçle vurur. */
  private ustaKar: Karakter | null = null;
  private ustaFaz = 0;
  /** Ustanın çekiç vuruş sayacı (oyun "tak" sesini bununla çalar). */
  ustaVurus = 0;
  private ustaKare(dt: number) {
    const ins = this.koyde ? (this.koyEk.insaat as OnarimId | null) : null;
    if (ins && !this.ustaKar) {
      const kar = this.kisiOlustur("usta");
      this.ustaKar = kar;
    }
    if (!this.ustaKar) return;
    this.ustaKar.grup.visible = !!ins;
    if (!ins) return;
    if (this.suruleniUygula(this.ustaKar, "usta", dt)) return;
    const u = ustaYeri(ins), a = KOY_ANITLARI[ins];
    this.ustaKar.grup.position.set(KOY.x0 + u.x, ZEMIN_Y, KOY.z0 + u.z);
    this.ustaKar.grup.rotation.y = Math.atan2(a.x + 0.5 - u.x, a.z + 0.5 - u.z);
    const once = this.ustaFaz;
    this.ustaFaz = (this.ustaFaz + dt / 0.62) % 1;
    if (once < 0.55 && this.ustaFaz >= 0.55) {
      this.ustaVurus++;
      this.parcacik("toz", KOY.x0 + a.x + 0.5, ZEMIN_Y + 0.95, KOY.z0 + a.z + 0.5, 3);
    }
    this.karakterAnim(this.ustaKar, dt, 0, this.ustaFaz);
  }
  /** ✨ Anıt bitti kutlaması: yerden gökyüzüne yükselen ışık sütunu + konfeti. */
  private anitIsiklari: Array<{ m: THREE.Mesh; t: number }> = [];
  anitKutla(id: string) {
    const a = KOY_ANITLARI[id as OnarimId], o = ONARIMLAR.find((x) => x.id === id);
    if (!a || !o) return;
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: o.renk, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
    mesh.position.set(KOY.x0 + a.x + 0.5, ZEMIN_Y, KOY.z0 + a.z + 0.5);
    mesh.scale.y = 0.01;
    this.scene.add(mesh);
    this.anitIsiklari.push({ m: mesh, t: 0 });
    for (let k = 0; k < 3; k++) this.parcacik("konfeti", KOY.x0 + a.x + 0.5, ZEMIN_Y + 1.6 + k * 0.9, KOY.z0 + a.z + 0.5, 30);
    this.parcacik("parilti", KOY.x0 + a.x + 0.5, ZEMIN_Y + 1.4, KOY.z0 + a.z + 0.5, 20);
  }
  private anitIsikKare(dt: number) {
    for (let k = this.anitIsiklari.length - 1; k >= 0; k--) {
      const s = this.anitIsiklari[k];
      s.t += dt;
      const h = Math.min(1, s.t / 1.2) * 18;
      s.m.scale.y = Math.max(0.01, h);
      s.m.position.y = ZEMIN_Y + h / 2;
      (s.m.material as THREE.MeshBasicMaterial).opacity = s.t < 3.5 ? 0.55 : Math.max(0, 0.55 * (1 - (s.t - 3.5) / 1.5));
      if (s.t > 5 || !this.koyde) {
        this.scene.remove(s.m); s.m.geometry.dispose(); (s.m.material as THREE.Material).dispose();
        this.anitIsiklari.splice(k, 1);
      }
    }
  }
  /** Köyde değişen şeyler: bugün kesilen kütükler ve onarılan anıtlar. Köydeyken örgü yeniden kurulur. */
  private koyVeri: { kesilen: number[]; onarilan: string[]; sandik: number[] } = { kesilen: [], onarilan: [], sandik: [] };
  koyGuncelle(kesilen: readonly number[], onarilan: readonly string[], sandik: readonly number[] = []) {
    this.koyVeri = { kesilen: [...kesilen], onarilan: [...onarilan], sandik: [...sandik] };
    if (this.koyde) this.koyKur();
  }
  /** Köyün örgüsü (mevsim değişince yeniden kurulur): zemin, yollar, kayalık kenarlar, evler, tezgâhlar, kaplıca, maden ağzı. */
  private koyKur() {
    // 🎬 Köy yeniden kuruluyor: ara sahnenin sürdüğü kişiler kendi düzenine döner (sızıntı yok).
    this.kisiSurucu.temizle();
    const eski = this.koyGrup;
    if (eski) {
      this.scene.remove(eski);
      eski.traverse((x) => {
        const m = x as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | undefined;
        if (mat && mat !== this.opakMat && mat !== this.kesikMat && mat !== this.bitkiMat && mat !== this.urunMat && mat !== this.suMat) mat.dispose();
      });
    }
    const G = new THREE.Group();
    G.position.set(KOY.x0, ZEMIN_Y, KOY.z0);
    const opak = new Tampon(), kesik = new Tampon(), su = new Tampon();
    const M = new ModelDunyasi();
    const ms = this.mevsim;
    const kesikT = kesik;
    const cimen = (yon: number) => yuzDokuAdi(BL.CIMEN, yon, ms);
    const yaprak = (yon: number) => yuzDokuAdi(BL.YAPRAK, yon, ms);
    const { gen, uzun } = KOY;
    const suVar = this.koyVeri.onarilan.includes("cesme");
    const ortaX = (KOY_CIKIS.x0 + KOY_CIKIS.x1 + 1) / 2;
    const yolMu = (x: number, z: number) => (x >= KOY_CIKIS.x0 && x <= KOY_CIKIS.x1) || (x >= 2 && x <= gen - 3 && KOY_YOL_SATIRLARI.some(([a, b]) => z >= a && z <= b));
    const goletMi = (x: number, z: number) => x >= KOY_GOLET.x0 && x <= KOY_GOLET.x1 && z >= KOY_GOLET.z0 && z <= KOY_GOLET.z1;
    // Çevre (köyün dışı) kamera hiçbir konumda boşluk (gök rengi) görmeyecek kadar geniş çizilir (KAPI klibi,
    // 23 Kasım 2026: köyün uçlarında boşluk görünüyordu). Güneyde çıkış yolu ve çimen düz sürer; kuzeyde kaya
    // sırasının ardı yükselen dağ.
    for (let z = -20; z < uzun + 14; z++) for (let x = -14; x < gen + 14; x++) {
      const f = Math.sin(x * 12.99 + z * 78.23) * 437.5, fr = f - Math.floor(f);
      const ic = koydeMi(x, z);
      const cikis = z >= uzun && x >= KOY_CIKIS.x0 && x <= KOY_CIKIS.x1;
      if (ic && goletMi(x, z)) {
        // Gölet: sığ su, kıyısında kum.
        kutuEkle(opak, this.atlas, "kum", x, -1, z, x + 1, -0.4, z + 1);
        kutuEkle(su, this.atlas, "su", x, -0.4, z, x + 1, -0.12, z + 1);
        continue;
      }
      kutuEkle(opak, this.atlas, cikis || (ic && z > 0 && yolMu(x, z)) ? "yol" : cimen, x, -1, z, x + 1, 0, z + 1);
      if (ic && z > 0) {
        if (koyGecer(x, z) && !yolMu(x, z) && fr > 0.9) M.koy(ekinSablonu("bugday", 1), x + 0.5, 0, z + 0.5, fr * 6, 0.8, 0);
        continue;
      }
      if (cikis) continue;
      if (z >= uzun) {
        // Güney kenarı ALÇAK çit ve çalı (kamera bu yandan bakar); uzakta seyrekleşir.
        if (fr < (z <= uzun + 1 ? 0.5 : 0.22)) kutuEkle(kesik, this.atlas, yaprak, x + 0.1, 0, z + 0.1, x + 0.9, 0.55 + fr * 0.3, z + 0.9);
      } else if (z <= 0) {
        // Kuzey: dağın yamacı — kayalık, geriye doğru yükselir.
        // Yamaç alçak tutulur: dik ekranda köyün kuzey ucunda ekranın yarısını kaplıyordu.
        // Gerisi (z ≤ −5) çimenli yamaç: yükselmeyi sürdürür, üstünde seyrek çam.
        const yuk = 2.5 + Math.min(2, -z * 0.5) + fr * 0.6 + (z <= -5 ? Math.min(3.5, (-z - 4) * 0.35) : 0);
        if (!(z === 0 && x >= KOY_MADEN.x0 && x <= KOY_MADEN.x1)) kutuEkle(opak, this.atlas, z <= -5 ? cimen : "kaya", x, 0, z, x + 1, yuk, z + 1);
        if (z <= -5 && fr > 0.8) {
          kutuEkle(opak, this.atlas, "kutuk_yan", x + 0.38, yuk, z + 0.38, x + 0.62, yuk + 1.6 + fr, z + 0.62);
          kutuEkle(kesik, this.atlas, yaprak, x - 0.2, yuk + 1.4 + fr, z - 0.2, x + 1.2, yuk + 3.2 + fr, z + 1.2);
        }
      } else {
        // Doğu ve batı: önce kaya basamağı, sonra çamlık.
        const uz = x < 0 ? -x : x - gen + 1;
        if (uz <= 2) kutuEkle(opak, this.atlas, "kaya", x, 0, z, x + 1, 0.9 + uz * 0.7 + fr * 0.5, z + 1);
        else if (uz <= 7 || fr > 0.55) {
          // Çamlık; uzakta (kamera ancak geniş ekranda görür) seyrekleşir: zemin yine boşluksuz.
          kutuEkle(opak, this.atlas, "kutuk_yan", x + 0.38, 0, z + 0.38, x + 0.62, 2.2 + fr, z + 0.62);
          kutuEkle(kesik, this.atlas, yaprak, x - 0.2, 2 + fr, z - 0.2, x + 1.2, 4 + fr, z + 1.2);
        }
      }
    }
    // ♨️ Köy hamamı: KAPALI taş bina, kubbeli çatı. Açılmadıysa kapısı tahtayla çakılı; açıksa bacasından buhar çıkar.
    // ⚠️ ELİF BA: hamam kapalı (`HAMAM_ACIK`), bina hiç çizilmez; yeri boş köy zemini.
    if (HAMAM_ACIK) {
      const e = KAPLICA, kx = KOY_HAMAM_ONU.x, acik = this.koyEk.hamam;
      kutuEkle(opak, this.atlas, "tas", e.x0, 0, e.z0, e.x1 + 1, 2.3, e.z1 + 1);
      kutuEkle(opak, this.atlas, "cati", e.x0 - 0.25, 2.3, e.z0 - 0.2, e.x1 + 1.25, 2.6, e.z1 + 1.25);
      kutuEkle(opak, this.atlas, "tas", e.x0 + 0.9, 2.6, e.z0 + 0.4, e.x1 + 0.1, 3.1, e.z1 + 0.6);
      kutuEkle(opak, this.atlas, "tas", e.x0 + 1.4, 3.1, e.z0 + 0.7, e.x1 - 0.4, 3.45, e.z1 + 0.3);
      kutuEkle(opak, this.atlas, "kutuk_yan", kx - 0.45, 0, e.z1 + 1, kx + 0.45, 1.6, e.z1 + 1.06);
      kutuEkle(opak, this.atlas, "tezgah", kx - 0.6, 0, e.z1 + 1.06, kx + 0.6, 0.04, e.z1 + 1.8);
      for (const px of [e.x0 + 0.5, e.x1 + 0.1]) kutuEkle(opak, this.atlas, acik ? "ev_sari" : "kaya", px, 1.0, e.z1 + 1, px + 0.4, 1.5, e.z1 + 1.04);
      if (!acik) {
        kutuEkle(opak, this.atlas, "tahta", kx - 0.6, 0.45, e.z1 + 1.06, kx + 0.6, 0.6, e.z1 + 1.1);
        kutuEkle(opak, this.atlas, "tahta", kx - 0.6, 1.0, e.z1 + 1.06, kx + 0.6, 1.15, e.z1 + 1.1);
      } else {
        for (let b = 0; b < 4; b++) {
          const buhar = new THREE.Mesh(new THREE.SphereGeometry(0.32 + b * 0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42 - b * 0.08, depthWrite: false }));
          buhar.position.set((e.x0 + e.x1 + 1) / 2 + Math.sin(b * 1.7) * 0.3, 3.8 + b * 0.62, (e.z0 + e.z1 + 1) / 2);
          G.add(buhar);
        }
      }
      M.koy(esyaSablon("tabela"), e.x1 + 1.5, 0, e.z1 + 1.5, 0, 0.9, 0);
    }
    // Maden ağzı: kayanın içinde karanlık oyuk, ahşap payandalar.
    {
      const A = KOY_MADEN;
      kutuEkle(opak, this.atlas, "kaya", A.x0 - 0.5, 2.1, A.z - 0.2, A.x1 + 1.5, 3.4, A.z + 1);
      kutuEkle(opak, this.atlas, "kutuk_yan", A.x0 - 0.18, 0, A.z + 0.78, A.x0 + 0.06, 2.1, A.z + 1.02);
      kutuEkle(opak, this.atlas, "kutuk_yan", A.x1 + 0.94, 0, A.z + 0.78, A.x1 + 1.18, 2.1, A.z + 1.02);
      kutuEkle(opak, this.atlas, "kutuk_yan", A.x0 - 0.3, 2.0, A.z + 0.78, A.x1 + 1.3, 2.24, A.z + 1.02);
      const oyuk = new THREE.Mesh(new THREE.PlaneGeometry(A.x1 - A.x0 + 1, 2.05), new THREE.MeshBasicMaterial({ color: 0x07070c }));
      oyuk.position.set((A.x0 + A.x1 + 1) / 2, 1.02, A.z + 0.76);
      G.add(oyuk);
      M.koy(esyaSablon("tabela"), A.x1 + 1.9, 0, A.z + 1.5, 0, 1.0, 0);
    }
    // 🏡 EVLER: her biri ayrı biçimde (`EvBicimi`): taş zemin katlı cumbalı ev, kütük kulübe, mavi balıkçı evi,
    // bahçeli tek kat, çobanın taş evi, demirci ocağı, sarı iki katlı. Ortak parçalar: kapı, pencere, baca.
    const blokDoku = (b: number) => (yon: number) => yuzDokuAdi(b, yon, ms);
    const pencere = (x: number, y: number, z: number) => {
      kutuEkle(opak, this.atlas, "tahta", x - 0.06, y - 0.06, z, x + 0.5, y + 0.56, z + 0.04);
      kutuEkle(opak, this.atlas, blokDoku(BL.CAM), x, y, z + 0.03, x + 0.44, y + 0.5, z + 0.06);
    };
    const kapi = (kx: number, z: number, boy = 1.5) => {
      kutuEkle(opak, this.atlas, "kutuk_yan", kx - 0.4, 0, z, kx + 0.4, boy, z + 0.06);
      kutuEkle(opak, this.atlas, "tezgah", kx - 0.5, 0, z + 0.06, kx + 0.5, 0.04, z + 0.7);
    };
    const kiremit = (x0: number, z0: number, x1: number, z1: number, y: number, doku: string, kat = 3) => {
      for (let k = 0; k < kat; k++) kutuEkle(opak, this.atlas, doku, x0 - 0.3 + k * 0.45, y + k * 0.36, z0 - 0.3 + k * 0.4, x1 + 1.3 - k * 0.45, y + 0.36 + k * 0.36, z1 + 1.3 - k * 0.4);
    };
    const koyEvi = (e: { x0: number; z0: number; x1: number; z1: number }, bicim: EvBicimi) => {
      const kx = (e.x0 + e.x1 + 1) / 2, on = e.z1 + 1;
      if (bicim === "cumbali" || bicim === "sarikat") {
        // Taş zemin kat + sıvalı üst kat; üst kat güneye (sokağa) taşar: CUMBA. Köşelerde ahşap dikmeler.
        const sivaB = bicim === "cumbali" ? BL.EV_BEYAZ : BL.EV_SARI;
        kutuEkle(opak, this.atlas, "tas", e.x0, 0, e.z0, e.x1 + 1, 1.7, on);
        kutuEkle(opak, this.atlas, blokDoku(sivaB), e.x0 - 0.12, 1.7, e.z0 - 0.05, e.x1 + 1.12, 3.2, on + 0.3);
        kutuEkle(opak, this.atlas, "kutuk_yan", e.x0 - 0.16, 1.62, e.z0 - 0.08, e.x1 + 1.16, 1.76, on + 0.34);
        for (const dx of [e.x0 - 0.14, kx - 0.05, e.x1 + 1.04]) kutuEkle(opak, this.atlas, "kutuk_yan", dx, 1.76, on + 0.28, dx + 0.1, 3.2, on + 0.34);
        for (const px of [e.x0 + 0.25, e.x1 + 0.3]) pencere(px, 2.15, on + 0.3);
        // cumbayı taşıyan eğik payandalar
        for (const px of [e.x0 + 0.2, e.x1 + 0.7]) kutuEkle(opak, this.atlas, "kutuk_yan", px, 1.3, on, px + 0.1, 1.7, on + 0.26);
        kiremit(e.x0, e.z0, e.x1, e.z1 + 0.3, 3.2, "cati");
        kutuEkle(opak, this.atlas, "tas", e.x1 + 0.3, 3.5, e.z0 + 0.3, e.x1 + 0.7, 4.7, e.z0 + 0.7);
        kapi(kx, on, 1.45);
      } else if (bicim === "kutuk") {
        // Kütük kulübe: yatay tomruk duvar, dik gri çatı, yanında odunluk.
        kutuEkle(opak, this.atlas, "kutuk_yan", e.x0, 0, e.z0, e.x1 + 1, 2.0, on);
        for (const yy of [0.5, 1.0, 1.5]) kutuEkle(opak, this.atlas, "tahta", e.x0 - 0.04, yy, e.z0 - 0.04, e.x1 + 1.04, yy + 0.05, on + 0.04);
        kiremit(e.x0, e.z0, e.x1, e.z1, 2.0, "cati_gri", 4);
        pencere(e.x0 + 0.3, 0.9, on);
        kapi(kx + 0.5, on);
        for (let k = 0; k < 3; k++) kutuEkle(opak, this.atlas, "kutuk_yan", e.x0 - 0.5, k * 0.22, e.z0 + 0.3 + k * 0.08, e.x0 - 0.05, k * 0.22 + 0.22, e.z1 + 0.7 - k * 0.08);
      } else if (bicim === "balikci") {
        // Mavi boyalı ahşap ev, beyaz saçak; önünde ağ kurutma sırığı ve küçük kayık.
        kutuEkle(opak, this.atlas, blokDoku(BL.EV_MAVI), e.x0, 0, e.z0, e.x1 + 1, 2.1, on);
        kutuEkle(opak, this.atlas, blokDoku(BL.EV_BEYAZ), e.x0 - 0.15, 2.1, e.z0 - 0.15, e.x1 + 1.15, 2.25, on + 0.15);
        kiremit(e.x0, e.z0, e.x1, e.z1, 2.25, "cati");
        for (const px of [e.x0 + 0.25, e.x1 + 0.3]) pencere(px, 0.95, on);
        kapi(kx, on);
        kutuEkle(opak, this.atlas, "tahta", e.x1 + 1.3, 0, e.z0 + 0.2, e.x1 + 2.0, 0.28, e.z1 + 0.9);
        kutuEkle(opak, this.atlas, blokDoku(BL.EV_MAVI), e.x1 + 1.36, 0.28, e.z0 + 0.26, e.x1 + 1.94, 0.34, e.z1 + 0.84);
        for (const sz of [e.z0 + 0.1, e.z1 + 0.9]) kutuEkle(opak, this.atlas, "kutuk_yan", e.x0 - 0.55, 0, sz, e.x0 - 0.47, 1.6, sz + 0.08);
        kutuEkle(opak, this.atlas, "tente_k", e.x0 - 0.53, 0.9, e.z0 + 0.14, e.x0 - 0.5, 1.5, e.z1 + 0.9);
      } else if (bicim === "bahceli") {
        // Pembe sıvalı tek katlı ev; pencere altlarında çiçeklik, kapı üstünde sundurma.
        kutuEkle(opak, this.atlas, "tas", e.x0, 0, e.z0, e.x1 + 1, 0.4, on);
        kutuEkle(opak, this.atlas, blokDoku(BL.EV_PEMBE), e.x0, 0.4, e.z0, e.x1 + 1, 2.0, on);
        kiremit(e.x0, e.z0, e.x1, e.z1, 2.0, "cati");
        for (const px of [e.x0 + 0.25, e.x1 + 0.3]) {
          pencere(px, 0.95, on);
          kutuEkle(opak, this.atlas, "tente_k", px - 0.06, 0.72, on, px + 0.5, 0.88, on + 0.16);
          kutuEkle(kesik, this.atlas, yaprak, px, 0.88, on + 0.02, px + 0.44, 1.04, on + 0.14);
        }
        kapi(kx, on);
        kutuEkle(opak, this.atlas, "tente_k", kx - 0.7, 1.6, on, kx + 0.7, 1.72, on + 0.6);
        kutuEkle(opak, this.atlas, "tas", e.x1 + 0.35, 2.3, e.z0 + 0.3, e.x1 + 0.7, 3.4, e.z0 + 0.65);
      } else if (bicim === "tas") {
        // Çobanın taş evi: alçak moloz taş duvar, gri çatı; yanında saman yığını ve ağıl çiti.
        kutuEkle(opak, this.atlas, "kaya", e.x0, 0, e.z0, e.x1 + 1, 1.8, on);
        kutuEkle(opak, this.atlas, "kutuk_yan", e.x0 - 0.1, 1.8, e.z0 - 0.1, e.x1 + 1.1, 1.92, on + 0.1);
        kiremit(e.x0, e.z0, e.x1, e.z1, 1.92, "cati_gri", 2);
        pencere(e.x1 + 0.3, 0.85, on);
        kapi(kx - 0.4, on, 1.4);
        kutuEkle(opak, this.atlas, "ev_sari", e.x1 + 1.25, 0, e.z0 + 0.2, e.x1 + 2.05, 0.75, e.z0 + 1.0);
        kutuEkle(opak, this.atlas, "ev_sari", e.x1 + 1.4, 0.75, e.z0 + 0.32, e.x1 + 1.9, 1.15, e.z0 + 0.88);
        for (const fx of [e.x1 + 1.2, e.x1 + 1.75, e.x1 + 2.3]) kutuEkle(opak, this.atlas, "kutuk_yan", fx, 0, e.z1 + 0.6, fx + 0.08, 0.6, e.z1 + 0.68);
        kutuEkle(opak, this.atlas, "kutuk_yan", e.x1 + 1.2, 0.36, e.z1 + 0.62, e.x1 + 2.38, 0.44, e.z1 + 0.66);
      } else {
        // Demirci ocağı: koyu taş bina, geniş gri çatı, dumanı tüten kalın baca.
        kutuEkle(opak, this.atlas, "tas", e.x0, 0, e.z0, e.x1 + 1, 2.2, on);
        kiremit(e.x0, e.z0, e.x1, e.z1, 2.2, "cati_gri", 2);
        kutuEkle(opak, this.atlas, "kaya", e.x0 + 0.3, 2.2, e.z0 + 0.3, e.x0 + 1.0, 4.0, e.z0 + 1.0);
        kutuEkle(opak, this.atlas, "kaya", kx - 0.5, 0, on, kx + 0.5, 1.5, on + 0.05);
        for (let b = 0; b < 3; b++) {
          const duman = new THREE.Mesh(new THREE.SphereGeometry(0.26 + b * 0.1, 7, 5), new THREE.MeshBasicMaterial({ color: 0x8d8d8d, transparent: true, opacity: 0.4 - b * 0.1, depthWrite: false }));
          duman.position.set(e.x0 + 0.65 + b * 0.18, 4.3 + b * 0.55, e.z0 + 0.65);
          G.add(duman);
        }
      }
    };
    let susNo = 0;
    for (const e of KOY_EVLERI) {
      if (e.x1 === e.x0 && e.z1 === e.z0) {
        // Tek karelik: çeşme (taş tekne + lüle).
        kutuEkle(opak, this.atlas, "tas", e.x0 + 0.1, 0, e.z0 + 0.1, e.x0 + 0.9, 0.5, e.z0 + 0.9);
        if (suVar) kutuEkle(su, this.atlas, "su", e.x0 + 0.2, 0.5, e.z0 + 0.2, e.x0 + 0.8, 0.56, e.z0 + 0.8);
        kutuEkle(opak, this.atlas, "tas", e.x0 + 0.42, 0.5, e.z0 + 0.42, e.x0 + 0.58, 1.2, e.z0 + 0.58);
        continue;
      }
      koyEvi(e, SUS_EV_BICIMI[susNo++ % SUS_EV_BICIMI.length]);
    }
    for (const id of KOMSU_SIRASI) {
      const e = KOMSULAR[id].ev;
      koyEvi(e, KOMSU_EV_BICIMI[id]);
      M.koy(esyaSablon("tabela"), e.x1 + 1.5, 0, e.z1 + 1.4, 0, 0.9, 0);
    }
    // 🌳 Meydan çınarı: kalın gövde, yüksekte geniş taç, dibinde çepeçevre sedir (köy meydanının işareti).
    {
      const C = KOY_CINAR;
      kutuEkle(opak, this.atlas, "kutuk_yan", C.x + 0.15, 0, C.z + 0.15, C.x + 0.85, 3.4, C.z + 0.85);
      kutuEkle(opak, this.atlas, "tahta", C.x - 0.35, 0.32, C.z - 0.35, C.x + 1.35, 0.42, C.z + 1.35);
      for (const [bx, bz] of [[-0.3, -0.3], [1.2, -0.3], [-0.3, 1.2], [1.2, 1.2]]) kutuEkle(opak, this.atlas, "kutuk_yan", C.x + bx, 0, C.z + bz, C.x + bx + 0.1, 0.32, C.z + bz + 0.1);
      kutuEkle(kesik, this.atlas, yaprak, C.x - 1.4, 3.2, C.z - 1.4, C.x + 2.4, 4.3, C.z + 2.4);
      kutuEkle(kesik, this.atlas, yaprak, C.x - 0.8, 4.3, C.z - 0.8, C.x + 1.8, 5.2, C.z + 1.8);
      kutuEkle(kesik, this.atlas, yaprak, C.x - 0.1, 5.2, C.z - 0.1, C.x + 1.1, 5.8, C.z + 1.1);
    }
    // 🏮 Sokak fenerleri: yolların kenarında aralıklı direkler (köy "yaşanan bir yer" gibi dursun).
    // Yerler `koySokakFenerleri` (tezgâhçının önüne düşen direk yana kayar: kamera güneyden baktığı için yüzünü örtüyordu).
    for (const { x: fx, z: r0 } of koySokakFenerleri()) {
      kutuEkle(opak, this.atlas, "kutuk_yan", fx + 0.45, 0, r0 - 0.2, fx + 0.55, 1.9, r0 - 0.1);
      kutuEkle(opak, this.atlas, "ev_sari", fx + 0.36, 1.9, r0 - 0.29, fx + 0.64, 2.2, r0 - 0.01);
      kutuEkle(opak, this.atlas, "cati_gri", fx + 0.3, 2.2, r0 - 0.35, fx + 0.7, 2.28, r0 + 0.05);
    }
    // 🏛️ Müze: taş bina, önünde dört sütun, geniş kapı.
    {
      const e = KOY_MUZE, kx = KOY_MUZE_ONU.x;
      kutuEkle(opak, this.atlas, "tas", e.x0, 0, e.z0, e.x1 + 1, 2.6, e.z1 + 1);
      kutuEkle(opak, this.atlas, "cati_gri", e.x0 - 0.3, 2.6, e.z0 - 0.2, e.x1 + 1.3, 2.95, e.z1 + 1.6);
      kutuEkle(opak, this.atlas, "cati_gri", e.x0 + 0.8, 2.95, e.z0 + 0.3, e.x1 + 0.2, 3.4, e.z1 + 1.1);
      for (const sx of [e.x0 + 0.1, e.x0 + 1.4, e.x1 - 0.7, e.x1 + 0.6]) kutuEkle(opak, this.atlas, "ev_sari", sx, 0, e.z1 + 1.15, sx + 0.3, 2.6, e.z1 + 1.45);
      // Görkemli cephe: geniş basamak, kademeli alınlık ve sütun aralarında kırmızı flamalar.
      kutuEkle(opak, this.atlas, "tas", e.x0 - 0.2, 0, e.z1 + 1.0, e.x1 + 1.2, 0.12, e.z1 + 1.75);
      kutuEkle(opak, this.atlas, "tas", e.x0 + 0.9, 2.95, e.z1 + 1.0, e.x1 + 0.1, 3.3, e.z1 + 1.55);
      kutuEkle(opak, this.atlas, "tas", e.x0 + 1.7, 3.3, e.z1 + 1.0, e.x1 - 0.7, 3.6, e.z1 + 1.5);
      for (const fx of [e.x0 + 0.7, e.x1 - 0.1]) kutuEkle(opak, this.atlas, "tente_k", fx, 1.2, e.z1 + 1.06, fx + 0.42, 2.4, e.z1 + 1.1);
      kutuEkle(opak, this.atlas, "kutuk_yan", kx - 0.6, 0, e.z1 + 1, kx + 0.6, 1.8, e.z1 + 1.06);
      M.koy(esyaSablon("tabela"), e.x1 + 1.7, 0, e.z1 + 1.9, 0, 1.0, 0);
    }
    // 📋 Meydan panosu: iki direk + tahta levha + üstünde kâğıtlar.
    {
      const P = KOY_PANO;
      for (const dx of [0.12, 0.8]) kutuEkle(opak, this.atlas, "kutuk_yan", P.x + dx, 0, P.z + 0.45, P.x + dx + 0.08, 1.7, P.z + 0.55);
      kutuEkle(opak, this.atlas, "tezgah", P.x + 0.05, 0.75, P.z + 0.42, P.x + 0.95, 1.6, P.z + 0.5);
      kutuEkle(opak, this.atlas, "ev_sari", P.x + 0.15, 0.95, P.z + 0.5, P.x + 0.45, 1.4, P.z + 0.52);
      kutuEkle(opak, this.atlas, "ev_sari", P.x + 0.55, 0.9, P.z + 0.5, P.x + 0.85, 1.3, P.z + 0.52);
    }
    // 🎁 Saklı sandıklar: açılmamışı kapaklı sandık, açılanı boş ve kapağı açık.
    KOY_SANDIKLARI.forEach((sd, i) => {
      const acik = this.koyVeri.sandik.includes(i);
      kutuEkle(opak, this.atlas, "tezgah", sd.x + 0.18, 0, sd.z + 0.25, sd.x + 0.82, 0.42, sd.z + 0.75);
      if (acik) kutuEkle(opak, this.atlas, "kutuk_yan", sd.x + 0.18, 0.42, sd.z + 0.22, sd.x + 0.82, 0.9, sd.z + 0.3);
      else {
        kutuEkle(opak, this.atlas, "kutuk_yan", sd.x + 0.15, 0.42, sd.z + 0.22, sd.x + 0.85, 0.6, sd.z + 0.78);
        const kilit = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.06), new THREE.MeshBasicMaterial({ color: "#ffd84a" }));
        kilit.position.set(sd.x + 0.5, 0.42, sd.z + 0.79);
        G.add(kilit);
      }
    });
    // Tezgâhlar: tahta tezgâh + tente; yanında tabela.
    for (const id of KOY_TEZGAH_SIRASI) {
      const t = KOY_TEZGAHLARI[id];
      kutuEkle(opak, this.atlas, "tezgah", t.x, 0, t.z + 0.15, t.x + t.gen, 0.9, t.z + 0.85);
      for (const xx of [t.x + 0.05, t.x + t.gen - 0.15]) kutuEkle(opak, this.atlas, "kutuk_yan", xx, 0.9, t.z + 0.2, xx + 0.1, 2.1, t.z + 0.3);
      const tt = tezgahTentesi(id);
      kutuEkle(opak, this.atlas, id === "demirci" || id === "madenci" ? "cati_gri" : id === "marangoz" ? "tahta" : "tente_k", tt.x0, tt.y0, tt.z0, tt.x1, tt.y1, tt.z1);
      M.koy(esyaSablon("tabela"), t.x + t.gen + 0.5, 0, t.z + 1.2, 0, 0.9, 0);
    }
    // 🪚 Marangoz Atölyesi: ahşap bina, geniş kapı, yanında tomruk yığını; tezgâhında kalaslar.
    {
      const e = KOY_MARANGOZ, t = KOY_TEZGAHLARI.marangoz;
      kutuEkle(opak, this.atlas, "tahta", e.x0, 0, e.z0, e.x1 + 1, 2.4, e.z1 + 1);
      kutuEkle(opak, this.atlas, "cati", e.x0 - 0.3, 2.4, e.z0 - 0.2, e.x1 + 1.3, 2.8, e.z1 + 1.3);
      kutuEkle(opak, this.atlas, "cati", e.x0 + 0.5, 2.8, e.z0 + 0.4, e.x1 + 0.5, 3.2, e.z1 + 0.6);
      kutuEkle(opak, this.atlas, "kutuk_yan", e.x0 + 0.9, 0, e.z1 + 1, e.x1 + 0.1, 1.7, e.z1 + 1.05);
      for (let k = 0; k < 3; k++) kutuEkle(opak, this.atlas, "kutuk_yan", e.x1 + 1.15, k * 0.24, e.z0 + 0.2 + k * 0.1, e.x1 + 1.4, k * 0.24 + 0.24, e.z1 + 0.8 - k * 0.1);
      kutuEkle(opak, this.atlas, "tahta", t.x + 0.3, 0.9, t.z + 0.3, t.x + 1.5, 1.0, t.z + 0.5);
      kutuEkle(opak, this.atlas, "kutuk_yan", t.x + 1.9, 0.9, t.z + 0.3, t.x + 2.6, 1.15, t.z + 0.6);
    }
    // ⛏️ Madenci: tezgâhında cevher sandıkları.
    {
      const t = KOY_TEZGAHLARI.madenci;
      kutuEkle(opak, this.atlas, "kaya", t.x + 0.2, 0.9, t.z + 0.3, t.x + 0.8, 1.25, t.z + 0.7);
      kutuEkle(opak, this.atlas, "tas", t.x + 1.1, 0.9, t.z + 0.3, t.x + 1.8, 1.15, t.z + 0.7);
      kutuEkle(opak, this.atlas, "kaya", t.x - 0.7, 0, t.z + 0.2, t.x - 0.15, 0.5, t.z + 0.8);
    }
    // Demirci'nin örsü ve ocağı (tezgâhın üstünde koyu taşlar).
    {
      const t = KOY_TEZGAHLARI.demirci;
      kutuEkle(opak, this.atlas, "kaya", t.x + 0.3, 0.9, t.z + 0.3, t.x + 0.9, 1.2, t.z + 0.7);
      kutuEkle(opak, this.atlas, "tas", t.x + 1.6, 0.9, t.z + 0.3, t.x + 2.5, 1.35, t.z + 0.7);
    }
    // 🪵 Kütükler: çiftlikteki yabani kütüğün iki biçimi KARIŞIK (karesinden: devrik gövde ya da kesik kütük, tur 61);
    // büyük kütük (bakır balta ister) çiftlikteki "büyük" boyla aynı görünür. Kesileni alçak bir kök (ertesi sabah yeniden çıkar).
    KOY_KUTUKLERI.forEach((k, i) => {
      if (this.koyVeri.kesilen.includes(i)) { kutuEkle(opak, this.atlas, "kutuk_yan", k.x + 0.3, 0, k.z + 0.3, k.x + 0.7, 0.12, k.z + 0.7); return; }
      for (const b of yerKutuguKutulari(kutukBicimi(k.x, k.z), kareKarmasi(k.x, k.z, 0x61) < 0.5, k.buyuk ? 1 : 0)) {
        kutuEkle(opak, this.atlas, b.doku, k.x + b.x0, b.y0, k.z + b.z0, k.x + b.x1, b.y1, k.z + b.z1, b.tam);
      }
    });
    // 🪧 TABELALAR: neresi ne, yazıyı aramadan anlaşılsın. Her tezgâhın, müzenin, hamamın, madenin ve komşu
    // evlerinin üstünde simgeli levha; derinlik sınanmadığı için bir çatının arkasında kalan da görünür.
    {
      this.koyTabelalari = [];
      // 🌐 Yazı dile göre: İngilizce kipte `adEn` (verilmediyse `TABELA_EN` sözlüğü), Türkçe kipte `ad`.
      const dil = getGameLang();
      const koy = (ikon: string, ad: string, renk: string, x: number, y: number, z: number, boy = 1, adEn?: string) => {
        const sp = this.tabelaSprite(ikon, dil === "en" ? adEn ?? TABELA_EN[ad] ?? ad : ad, renk);
        // Kendi saydamlığı olsun (HUD'a değince yalnız bu tabela solar); doku paylaşılır, çizim sayısı aynı.
        sp.material = sp.material.clone();
        sp.position.set(x, y, z); sp.scale.set(2.5 * boy, 1.0 * boy, 1);
        G.add(sp);
        this.koyTabelalari.push(sp);
      };
      const RENK: Record<KoyTezgah, string> = { demirci: "#546e7a", madenci: "#f9a825", marangoz: "#8d5a2b", manav: "#43a047", asci: "#e53935", tohumcu: "#7cb342" };
      // İş yapan ustaların önündeki iş kütüğü: örs (koyu taş), cevher (kaya), tomruk.
      for (const id of KOY_TEZGAH_SIRASI) {
        if (!TEZGAHCILAR[id].is) continue;
        const w = tezgahIsYeri(id), doku = id === "marangoz" ? "kutuk_yan" : id === "madenci" ? "kaya" : "tas";
        kutuEkle(opak, this.atlas, "kutuk_yan", w.x - 0.2, 0, w.z - 0.2, w.x + 0.2, 0.42, w.z + 0.2);
        kutuEkle(opak, this.atlas, doku, w.x - 0.3, 0.42, w.z - 0.22, w.x + 0.3, 0.66, w.z + 0.22);
      }
      for (const id of KOY_TEZGAH_SIRASI) { const t = KOY_TEZGAHLARI[id]; koy(t.ikon, TEZGAHCILAR[id].ad, RENK[id], t.x + t.gen / 2, 3.25, t.z + 0.5, 1, TEZGAHCILAR[id].adEn); }
      koy("🏛️", "Müze", "#7e57c2", (KOY_MUZE.x0 + KOY_MUZE.x1 + 1) / 2, 4.5, KOY_MUZE.z1 + 1.2);
      if (HAMAM_ACIK) koy("♨️", "Hamam", "#26a69a", (KAPLICA.x0 + KAPLICA.x1 + 1) / 2, 4.3, KAPLICA.z1 + 1);
      koy("⛰️", "Maden", "#5d4037", (KOY_MADEN.x0 + KOY_MADEN.x1 + 1) / 2, 4.2, KOY_MADEN.z + 1);
      for (const id of KOMSU_SIRASI) { const k = KOMSULAR[id], e = k.ev; koy(k.ikon, k.ad.split(" ").slice(-1)[0], "#90a4ae", (e.x0 + e.x1 + 1) / 2, 3.55, e.z1 + 1, 0.72, k.adEn.split(" ").slice(-1)[0]); }
      // 🚪 Girilebilen dükkân binaları: kapısının üstünde adı (komşu evlerinin tabelası yukarıda).
      for (const id of IC_SIRASI) {
        const im = IC_MEKANLAR[id];
        if (im.is === "komsu") continue;
        const k = icKapisi(id);
        // İngilizcede "Greengrocer's Shop" → "Greengrocer" (iyelikten sonrası atılır).
        koy("🚪", id === "atolye" ? "Atölye" : im.ad.split(" ")[0], "#6d4c41", im.yan ? k.x - 0.4 : k.x, 3.75, im.yan ? k.z : k.z - 0.9, 0.78, id === "atolye" ? undefined : im.adEn.replace(/'s\b.*$/, ""));
      }
    }
    // 🌳 Kesilebilen ağaçlar: ayaktaysa gövde + üç katlı taç; kesildiyse kütük ve yeniden büyüyen fidan.
    {
      const kesik = new Set(this.koyEk.kesikAgac ? this.koyEk.kesikAgac.split(",").map(Number) : []);
      KOY_AGACLARI.forEach((a, i) => {
        if (kesik.has(i)) {
          kutuEkle(opak, this.atlas, "kutuk_yan", a.x + 0.3, 0, a.z + 0.3, a.x + 0.7, 0.28, a.z + 0.7);
          kutuEkle(opak, this.atlas, "kutuk_yan", a.x + 0.78, 0, a.z + 0.46, a.x + 0.84, 0.55, a.z + 0.52);
          kutuEkle(kesikT, this.atlas, yaprak, a.x + 0.66, 0.5, a.z + 0.34, a.x + 0.96, 0.82, a.z + 0.64);
          return;
        }
        const f = Math.sin(a.x * 12.99 + a.z * 78.23) * 437.5, boy = 2.5 + (f - Math.floor(f)) * 0.7;
        kutuEkle(opak, this.atlas, "kutuk_yan", a.x + 0.34, 0, a.z + 0.34, a.x + 0.66, boy, a.z + 0.66);
        kutuEkle(kesikT, this.atlas, yaprak, a.x - 0.55, boy - 0.5, a.z - 0.55, a.x + 1.55, boy + 0.45, a.z + 1.55);
        kutuEkle(kesikT, this.atlas, yaprak, a.x - 0.25, boy + 0.45, a.z - 0.25, a.x + 1.25, boy + 1.2, a.z + 1.25);
        kutuEkle(kesikT, this.atlas, yaprak, a.x + 0.15, boy + 1.2, a.z + 0.15, a.x + 0.85, boy + 1.75, a.z + 0.85);
      });
    }
    // 🗿 Anıtlar: taş kaide + tepesinde kristal. Onarılmamışı gri ve küçük; onarılanı kendi renginde, parlak.
    for (const o of ONARIMLAR) {
      const a = KOY_ANITLARI[o.id], tamam = this.koyVeri.onarilan.includes(o.id);
      // Kaide (boyu `ANIT_KAIDE_Y`: ara sahnede Bilge Baykuş buraya konar).
      kutuEkle(opak, this.atlas, "tas", a.x + 0.12, 0, a.z + 0.12, a.x + 0.88, ANIT_KAIDE_Y, a.z + 0.88);
      // Onarılan anıt BÜYÜR ve gökyüzüne bir ışık sütunu yollar (uzaktan da görünsün). 🗼 Işık Kulesi gerçek bir kuledir.
      const kule = tamam && o.id === "isik";
      const boy = tamam ? (kule ? 3.2 : 1.25) : 0.85;
      kutuEkle(opak, this.atlas, "tas", a.x + 0.26, ANIT_KAIDE_Y, a.z + 0.26, a.x + 0.74, boy, a.z + 0.74);
      if (kule) kutuEkle(opak, this.atlas, "tas", a.x + 0.14, boy - 0.25, a.z + 0.14, a.x + 0.86, boy, a.z + 0.86);
      const kr = new THREE.Mesh(new THREE.OctahedronGeometry(tamam ? (kule ? 0.5 : 0.36) : 0.22), new THREE.MeshBasicMaterial({ color: tamam ? o.renk : "#7d828c" }));
      kr.position.set(a.x + 0.5, boy + (tamam ? 0.5 : 0.3), a.z + 0.5);
      G.add(kr);
      if (tamam) {
        const hale = new THREE.Mesh(new THREE.OctahedronGeometry(kule ? 0.85 : 0.6), new THREE.MeshBasicMaterial({ color: o.renk, transparent: true, opacity: 0.22, depthWrite: false }));
        hale.position.copy(kr.position);
        G.add(hale);
        const yuk = kule ? 18 : 5;
        const isin = new THREE.Mesh(new THREE.BoxGeometry(kule ? 0.22 : 0.1, yuk, kule ? 0.22 : 0.1), new THREE.MeshBasicMaterial({ color: o.renk, transparent: true, opacity: kule ? 0.5 : 0.3, depthWrite: false }));
        isin.position.set(a.x + 0.5, kr.position.y + yuk / 2, a.z + 0.5);
        G.add(isin);
      }
      // 🔨 Usta çalışırken: dört direkli iskele ve iki kalas.
      if (this.koyEk.insaat === o.id) {
        for (const [dx, dz] of [[-0.06, -0.06], [0.98, -0.06], [-0.06, 0.98], [0.98, 0.98]]) kutuEkle(opak, this.atlas, "kutuk_yan", a.x + dx, 0, a.z + dz, a.x + dx + 0.08, 2.0, a.z + dz + 0.08);
        kutuEkle(opak, this.atlas, "tahta", a.x - 0.08, 1.02, a.z - 0.08, a.x + 1.08, 1.09, a.z + 0.08);
        kutuEkle(opak, this.atlas, "tahta", a.x - 0.08, 1.02, a.z + 0.92, a.x + 1.08, 1.09, a.z + 1.08);
        kutuEkle(opak, this.atlas, "tahta", a.x - 0.08, 1.9, a.z - 0.08, a.x + 1.08, 1.97, a.z + 0.02);
        kutuEkle(opak, this.atlas, "tahta", a.x - 0.08, 1.9, a.z + 0.98, a.x + 1.08, 1.97, a.z + 1.08);
      }
    }
    void ortaX;
    G.add(new THREE.Mesh(opak.geometri(), this.opakMat));
    G.add(new THREE.Mesh(kesik.geometri(), this.kesikMat));
    G.add(new THREE.Mesh(su.geometri(), this.suMat));
    G.add(new THREE.Mesh(M.bitkiGeo(), this.bitkiMat), new THREE.Mesh(M.urunGeo(), this.urunMat));
    G.visible = this.koyde;
    this.scene.add(G);
    this.koyGrup = G;
  }
  /**
   * Köye gir: çiftlikten (güney kapısı) ya da madenden çıkarken (kuzey, ağzın önü; yüzü ağızdan uzağa, güneye).
   * `yuruyerek`: YALNIZ çiftlikteki köy yolunun kenarından yürüyerek gelinince (oyun döngüsü): ekran açılırken çocuk
   * kenarın ötesindeki yoldan içeri yürür. Öbür her giriş (iç mekândan çıkış, deneme, ışınlama) anında, kararmasız.
   */
  koyeGir(yer: "giris" | "maden" | "muze" | "hamam" = "giris", yuruyerek = false) {
    if (this.binis) this.atBin(false);
    this.sekme = null; this.gecisHazir = null; this.karartmaHedef = 0; this.karartma = 0;
    this.koyde = true;
    this.koyKur();
    if (yer === "maden") {
      this.oyuncuX = KOY.x0 + KOY_MADEN_ONU.x; this.oyuncuZ = KOY.z0 + KOY_MADEN_ONU.z; this.yon = 0;
    } else if (yer === "hamam") {
      this.oyuncuX = KOY.x0 + KOY_HAMAM_ONU.x; this.oyuncuZ = KOY.z0 + KOY_HAMAM_ONU.z; this.yon = 0;
    } else if (yer === "muze") {
      this.oyuncuX = KOY.x0 + KOY_MUZE_ONU.x; this.oyuncuZ = KOY.z0 + KOY_MUZE_ONU.z; this.yon = 0;
    } else {
      this.oyuncuX = KOY.x0 + (KOY_CIKIS.x0 + KOY_CIKIS.x1 + 1) / 2;
      // Güney kenarının ötesindeki çizili yoldan (alt düğmelerin üstünde) köyün içine yürür, yüzü kuzeye; ekran açılır.
      this.oyuncuZ = KOY.z0 + KOY_VARIS_Z;
      this.yon = Math.PI;
      if (yuruyerek) this.iceriYuru(this.oyuncuX, KOY.z0 + KOY_VARIS_BAS, 0.95);
    }
    this.kamIlk = true;
    if (this.okyanus) this.okyanus.visible = false;
    if (this.koyGrup) this.koyGrup.visible = true;
  }
  /**
   * Çiftliğe dön (köy yolunun kuzey ucuna; geçit kaldırıldı). `adaya` false: yalnız köyü kapat (uyku, başka alana geçiş).
   * `yuruyerek`: YALNIZ köyün güney kenarından yürüyerek çıkınca (oyun döngüsü): çocuk kenarın ötesinden yolun ucuna yürür,
   * ekran açılır. Öbür çağıranlar (yerleştirme, ışınlama) anında; sonra çocuğu kendileri yerleştirir.
   */
  koydenCik(adaya = true, yuruyerek = false) {
    this.koyGeri = false;
    this.sekme = null; this.gecisHazir = null; this.karartmaHedef = 0; this.karartma = 0;
    if (this.kisiSurucu.alan === "koy") this.kisiSurucu.temizle();
    if (!this.koyde) return;
    this.koyde = false;
    if (this.koyGrup) this.koyGrup.visible = false;
    if (this.okyanus) this.okyanus.visible = true;
    if (!adaya) return;
    // Köyden (güney kapısından) çıkan çocuk kuzey kenarın ötesindeki çizili yolda (üst düğmelerin altında) belirir, ekran
    // açılırken köy yolunun ucuna yürür, yüzü güneye (çiftliğe, ekranda aşağı) dönük.
    this.oyuncuX = KOY_DONUS.x; this.oyuncuZ = KOY_DONUS.z; this.yon = 0;
    if (yuruyerek) this.iceriYuru(KOY_DONUS.x, KOY_DONUS_BAS, 1.1);
    this.kamIlk = true;
  }
  /**
   * 🛤️ Çocuk köy yolunun KUZEY UCUNA (köprünün ötesinden yukarı çıkan yolun sonu, haritanın kuzey kenarı) vardı mı (adada,
   * açık havada). Güney yolunun sonu köye götürmez (kapalı kapı, 24 Kasım 2026). Tetik haritanın DIŞINDA (`KOY_TETIK_Z`,
   * kenarın ötesindeki çizili yolda iki blok): çocuk orada kısa bir adım atar, ekran kararır (`gecisBaslat`); adım bitince
   * (bir sonraki sorguda) doğru döner, oyun köye geçirir.
   */
  koyYoluSonu() {
    if (this.koyde || this.icerde || this.ormanda || this.labirentte) return false;
    if (this.oyuncuX <= KOY_YOLU.x0 - 0.3 || this.oyuncuX >= KOY_YOLU.x1 + 1.3 || this.oyuncuZ > KOY_YOLU.z0) return false;
    if (this.gecisHazir === "koy") { this.gecisHazir = null; return true; }
    if (!this.sekme && this.oyuncuZ < KOY_TETIK_Z && this.oyuncuZ > KOY_YOLU.z0 - KOY_YOLU_TASMA - 0.5) this.gecisBaslat(-KOY_GECIS_ADIM, "koy");
    return false;
  }

  // ---- Fısıltı Ormanı ----------------------------------------------------------------
  private ormanNoktaGecer(x: number, z: number): boolean {
    const o = this.ormanV;
    if (!o) return false;
    if (z >= ORMAN.uzun - 0.02) return x > ORMAN_CIKIS.x0 && x < ORMAN_CIKIS.x1 + 1 && z < ORMAN.uzun + 0.8;
    return ormanGecer(o, Math.floor(x), Math.floor(z));
  }
  private ormanGovdeGecer(x: number, z: number, r: number) {
    return this.ormanNoktaGecer(x - r, z - r) && this.ormanNoktaGecer(x + r, z - r) && this.ormanNoktaGecer(x - r, z + r) && this.ormanNoktaGecer(x + r, z + r);
  }
  ormandanCiktiMi() { return this.ormanda && this.oyuncuZ - ORMAN.z0 > ORMAN.uzun + 0.35; }
  ormanYerel() { return { x: this.oyuncuX - ORMAN.x0, z: this.oyuncuZ - ORMAN.z0 }; }
  /** Ormanın örgüsü: zemin, kısa ağaçlar, çalılar, kenarda sık orman duvarı, baykuşun yaşlı ağacı,
   *  derin ağzı ve toplanmamış mantar/çiçek/kozalak. Toplanınca yeniden kurulur (küçük örgü). */
  ormanKur(o: Orman, toplanan: ReadonlySet<number>, derinAcik: boolean) {
    const eski = this.ormanGrup;
    if (eski) {
      this.scene.remove(eski);
      eski.traverse((x) => {
        const m = x as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | undefined;
        if (mat && mat !== this.opakMat && mat !== this.kesikMat && mat !== this.bitkiMat && mat !== this.urunMat && mat !== this.suMat) mat.dispose();
      });
    }
    this.ormanV = o; this.ormanDerin = derinAcik;
    const G = new THREE.Group();
    G.position.set(ORMAN.x0, ZEMIN_Y, ORMAN.z0);
    const opak = new Tampon(), kesik = new Tampon();
    const M = new ModelDunyasi();
    const ms = this.mevsim;
    const cimen = (yon: number) => yuzDokuAdi(BL.CIMEN, yon, ms);
    const yaprak = (yon: number) => yuzDokuAdi(BL.YAPRAK, yon, ms);
    const { gen, uzun } = ORMAN;
    // ⚠️ YAPRAK TİTREMESİ (kullanıcı, 24 Kasım 2026: *"ağaçlar yukarı aşağı giderken titriyor"*): komşu taçlar (1,55 geniş,
    // 1 kare arayla) iç içe giriyordu ve aynı sıradaki taçların ön/arka yüzleri, aynı sütundakilerin yan yüzleri AYNI
    // düzlemdeydi: kamera kayınca derinlik kavgası (z-fighting). Her taç sütununa göre z'de, sırasına göre x'te biraz
    // kayar (komşular en az 0,05 ayrı) ve yüksekliği de kareye göre değişir: hiçbir iki yüz aynı düzlemde kalmaz.
    const kay = (n: number) => (((n % 3) + 3) % 3) * 0.05;
    const agac = (x: number, z: number, gov: number, tac: number, en: number) => {
      kutuEkle(opak, this.atlas, "kutuk_yan", x + 0.38, 0, z + 0.38, x + 0.62, gov, z + 0.62);
      const ox = x + 0.5 + kay(z) - 0.05, oz = z + 0.5 + kay(x) - 0.05, ey = kay(x + z) * 0.6;
      kutuEkle(kesik, this.atlas, yaprak, ox - en / 2, gov - 0.25 - ey, oz - en / 2, ox + en / 2, gov - 0.25 + tac + ey, oz + en / 2);
    };
    // 🌿 ÇALI ORMANI (kullanıcı, 24 Kasım 2026: *"ormanın ağaçlık olması çok iyi olmamış… çalılarla dolu olsa daha iyi;
    // taş çalı, yeşil çalı… ağaçlar yüksek, nerede olduğunu tam göremiyorsun"*). İçerideki ağaçlar ve yanlardaki sık orman
    // artık ALÇAK çalı: yeşil yapraklı çalı ya da yosunlu taş çalı (kesilmez; yürünmezliği aynı). Yalnız kuzey kenarında
    // (kameranın arkası, hiçbir şeyi örtmez) ve baykuşun yaşlı ağacında ağaç kaldı.
    const cali = (x: number, z: number, fr: number, boy: number) => {
      if (fr < 0.38) {
        // 🪨 Taş çalı: yosunlu alçak kaya, üstünde yaprak tutamı.
        kutuEkle(opak, this.atlas, "tas", x + 0.1, 0, z + 0.12, x + 0.9, boy * 0.55, z + 0.88);
        kutuEkle(kesik, this.atlas, yaprak, x + 0.2, boy * 0.55, z + 0.22, x + 0.78, boy * 0.55 + 0.28, z + 0.78);
      } else {
        // 🌿 Yeşil çalı: iki katlı yaprak yığını (alt geniş, üst dar).
        kutuEkle(kesik, this.atlas, yaprak, x + 0.04, 0, z + 0.04, x + 0.96, boy * 0.7, z + 0.96);
        kutuEkle(kesik, this.atlas, yaprak, x + 0.18, boy * 0.7, z + 0.18, x + 0.82, boy, z + 0.82);
      }
    };
    for (let z = -5; z < uzun + 5; z++) for (let x = -6; x < gen + 6; x++) {
      const f = Math.sin(x * 12.99 + z * 78.23) * 437.5, fr = f - Math.floor(f);
      const ic = ormandaMi(x, z);
      const cikis = z >= uzun && x >= ORMAN_CIKIS.x0 && x <= ORMAN_CIKIS.x1;
      kutuEkle(opak, this.atlas, cikis ? "yol" : cimen, x, -1, z, x + 1, 0, z + 1);
      if (ic) {
        const h = o.hucre[oix(x, z)];
        if (h === 1) cali(x, z, fr, 0.95 + fr * 0.25);
        else if (h === 2) kutuEkle(kesik, this.atlas, yaprak, x + 0.08, 0, z + 0.08, x + 0.92, 0.7 + fr * 0.2, z + 0.92);
        else if (h === 0 && fr > 0.86) M.koy(ekinSablonu("bugday", 1), x + 0.5, 0, z + 0.5, fr * 6, 0.9, 0);
      } else if (z >= uzun) {
        // Güney kenarı ALÇAK (kamera bu yandan bakar — yüksek ağaç alt sıraları örterdi).
        if (!cikis && fr < 0.45) kutuEkle(kesik, this.atlas, yaprak, x + 0.1, 0, z + 0.1, x + 0.9, 0.6 + fr * 0.3, z + 0.9);
      } else if (z < 0) agac(x, z, 2.0 + fr * 1.3, 2.0, 1.55);   // kuzey kenarı: sık orman (kameranın arkası)
      else cali(x, z, fr, 1.15 + fr * 0.3);                        // doğu/batı kenarı: sık, alçak çalılık
    }
    // Bilge Baykuş'un yaşlı ağacı: kalın gövde, öne uzanan dal, geniş taç.
    const B = BAYKUS_AGACI;
    kutuEkle(opak, this.atlas, "kutuk_yan", B.x + 0.1, 0, B.z + 0.1, B.x + 1.9, 4.2, B.z + 1.9);
    kutuEkle(opak, this.atlas, "kutuk_yan", B.x + 0.7, 1.72, B.z + 1.9, B.x + 1.3, 1.92, B.z + 2.6);
    kutuEkle(kesik, this.atlas, yaprak, B.x - 2, 3.9, B.z - 2, B.x + 4, 6.1, B.z + 2.6);
    // Derin ağzı: kayalık; açıksa karanlık oyuk, kapalıysa önünde iri kayalar.
    const A = DERIN_AGZI;
    kutuEkle(opak, this.atlas, "kaya", A.x0 - 0.4, 0, A.z - 0.6, A.x1 + 1.4, 2.4, A.z + 0.95);
    if (derinAcik) {
      const oyuk = new THREE.Mesh(new THREE.PlaneGeometry(A.x1 - A.x0 + 0.8, 1.55), new THREE.MeshBasicMaterial({ color: 0x07070c }));
      oyuk.position.set((A.x0 + A.x1 + 1) / 2, 0.78, A.z + 0.97);
      G.add(oyuk);
    } else {
      for (const [x0, y0, x1, y1] of [[A.x0, 0, A.x0 + 1, 0.9], [A.x0 + 0.9, 0, A.x1 + 1, 1.0], [A.x0 + 0.4, 0.85, A.x1 + 0.6, 1.6]]) {
        kutuEkle(opak, this.atlas, "kaya", x0, y0, A.z + 0.9, x1, y1, A.z + 1.3);
      }
    }
    // Taş Bahçesi kemeri (kuzeydoğu): iki yosunlu taş sütun + üst kiriş; arkada sarmaşıklı geçit.
    const KM = BAHCE_KEMERI;
    kutuEkle(opak, this.atlas, "tas", KM.x0 - 0.2, 0, KM.z + 0.25, KM.x0 + 0.25, 2.3, KM.z + 0.75);
    kutuEkle(opak, this.atlas, "tas", KM.x1 + 0.75, 0, KM.z + 0.25, KM.x1 + 1.2, 2.3, KM.z + 0.75);
    kutuEkle(opak, this.atlas, "tas", KM.x0 - 0.3, 2.3, KM.z + 0.2, KM.x1 + 1.3, 2.7, KM.z + 0.8);
    kutuEkle(kesik, this.atlas, yaprak, KM.x0 - 0.4, 2.6, KM.z + 0.1, KM.x1 + 1.4, 3.0, KM.z + 0.9);
    {
      const gecit = new THREE.Mesh(new THREE.PlaneGeometry(KM.x1 - KM.x0 + 0.5, 2.3), new THREE.MeshBasicMaterial({ color: 0x23402a }));
      gecit.position.set((KM.x0 + KM.x1 + 1) / 2, 1.15, KM.z + 0.5);
      G.add(gecit);
    }
    const SABLON = { mantar: "mantarK", cicek: "cicekK", kozalak: "kozalak" } as const;
    o.toplama.forEach((t, i) => {
      if (toplanan.has(i)) return;
      M.koy(digerSablon(SABLON[t.tur]), t.x + 0.5, 0, t.z + 0.5, i * 1.7, t.tur === "kozalak" ? 1.9 : 1.6, 0);
    });
    G.add(new THREE.Mesh(opak.geometri(), this.opakMat));
    G.add(new THREE.Mesh(kesik.geometri(), this.kesikMat));
    G.add(new THREE.Mesh(M.bitkiGeo(), this.bitkiMat), new THREE.Mesh(M.urunGeo(), this.urunMat));
    G.visible = this.ormanda;
    this.scene.add(G);
    this.ormanGrup = G;
  }
  /** Ormana gir (güneyden). `kacis`: bugün kaçmış sayılar; görülenler mutlu bekler. */
  ormanaGir(o: Orman, toplanan: ReadonlySet<number>, gorulen: readonly OrmanHayvanId[], kacis: Partial<Record<OrmanHayvanId, number>>, derinAcik: boolean, yer: "giris" | "derin" | "bahce" = "giris") {
    if (this.binis) this.atBin(false);
    this.ormanda = true;
    this.ormanKur(o, toplanan, derinAcik);
    if (yer === "derin") {
      // Gölge Mağarası / Koru'dan dönüş: derin ağzının önünde, güneye bakarak.
      this.oyuncuX = ORMAN.x0 + DERIN_ONU.x; this.oyuncuZ = ORMAN.z0 + DERIN_ONU.z + 0.2; this.yon = 0;
    } else if (yer === "bahce") {
      // Taş Bahçesi'nden dönüş: kemerin önünde.
      this.oyuncuX = ORMAN.x0 + BAHCE_KEMERI.x1 + 0.5; this.oyuncuZ = ORMAN.z0 + 2.1; this.yon = 0;
    } else {
      this.oyuncuX = ORMAN.x0 + (ORMAN_CIKIS.x0 + ORMAN_CIKIS.x1 + 1) / 2;
      this.oyuncuZ = ORMAN.z0 + ORMAN.uzun - 0.6;
      this.yon = Math.PI;
    }
    this.kamIlk = true;
    for (const h of this.ormanHayvanlar) this.scene.remove(h.kar.grup);
    this.ormanHayvanlar = o.hayvanlar.map((h) => {
      const kar = this.karakterOlustur(h.id);
      const x = ORMAN.x0 + h.x + 0.5, z = ORMAN.z0 + h.z + 0.5;
      return { id: h.id, kar, x, z, yon: Math.random() * 6, durum: gorulen.includes(h.id) ? "gorundu" : "bekle", t: 0, sx: x, sz: z, hx: x, hz: z, kacis: kacis[h.id] ?? 0 };
    });
    if (!this.baykusKar) { this.baykusKar = this.karakterOlustur("baykus"); this.baykusKar.golge.visible = false; }
    this.baykusKar.grup.position.set(ORMAN.x0 + BAYKUS_AGACI.x + 1, ZEMIN_Y + 1.92, ORMAN.z0 + BAYKUS_AGACI.z + 2.3);
    this.baykusKar.grup.visible = true;
    this.ormanOlay = [];
    if (this.okyanus) this.okyanus.visible = false;
    if (this.ormanGrup) this.ormanGrup.visible = true;
  }
  /** Adaya dön (köprünün önüne, doğuya bakarak). */
  ormandanCik() {
    if (!this.ormanda) return;
    this.ormanda = false;
    for (const h of this.ormanHayvanlar) this.scene.remove(h.kar.grup);
    this.ormanHayvanlar = [];
    if (this.baykusKar) this.baykusKar.grup.visible = false;
    this.oyuncuX = ORMAN_KAPISI.x + 1.6;
    this.oyuncuZ = ORMAN_KAPISI.z + 0.5;
    this.yon = Math.PI / 2;
    this.kamIlk = true;
    if (this.okyanus) this.okyanus.visible = true;
    if (this.ormanGrup) this.ormanGrup.visible = false;
  }
  /** Ormandaki hayvanlar (ok ve dokun-yürü için): dünya konumu + görüldü mü. */
  ormanHayvanKonumlari() { return this.ormanHayvanlar.map((h) => ({ id: h.id, x: h.x, z: h.z, gorundu: h.durum === "gorundu", kaciyor: h.durum === "kac" })); }
  /** Bu karede olan gözlem olayları (oyun ödülü yazar, sesi çalar). */
  ormanOlaylari() { const o = this.ormanOlay; this.ormanOlay = []; return o; }
  /** HUD ipucu: bir hayvanın yakınında mı, ona bakıyor mu. */
  ormanIpucu(): "dur" | "yaklas" | null {
    let ipucu: "dur" | "yaklas" | null = null;
    for (const h of this.ormanHayvanlar) {
      if (h.durum === "bak") return "dur";
      if (h.durum === "bekle" && Math.hypot(h.x - this.oyuncuX, h.z - this.oyuncuZ) < 4.2) ipucu = "yaklas";
    }
    return ipucu;
  }
  private ormanKare(dt: number) {
    const o = this.ormanV;
    if (!o) return;
    const px = this.oyuncuX, pz = this.oyuncuZ;
    for (const h of this.ormanHayvanlar) {
      const m = Math.hypot(h.x - px, h.z - pz);
      const bak = () => { const hedef = Math.atan2(px - h.x, pz - h.z); h.yon += Math.atan2(Math.sin(hedef - h.yon), Math.cos(hedef - h.yon)) * Math.min(1, dt * 6); };
      let hiz = 0, y = 0, olcek = 1;
      if (h.durum === "kac") {
        h.t += dt;
        const k = Math.min(1, h.t / 0.8);
        h.x = h.sx + (h.hx - h.sx) * k; h.z = h.sz + (h.hz - h.sz) * k;
        y = Math.sin(k * Math.PI * 2) ** 2 * 0.45;
        h.yon = Math.atan2(h.hx - h.sx, h.hz - h.sz);
        hiz = 1;
        if (k >= 1) { h.durum = "bekle"; h.t = 0; }
      } else if (h.durum === "gorundu") {
        bak();
        y = Math.abs(Math.sin(this.zaman * 3 + h.x)) * 0.06;
      } else {
        const kacabilir = h.kacis < GOZLEM_KACIS_AZAMI;
        if (m < GOZLEM.kacYakin && this.hizOran > GOZLEM.kacHiz && kacabilir) {
          // Üstüne koşuldu: birkaç kare öteye zıplar (görülmüş sayılmaz, ceza da yok).
          const digerleri = this.ormanHayvanlar.filter((b) => b !== h).map((b) => ({ x: Math.floor(b.hx - ORMAN.x0), z: Math.floor(b.hz - ORMAN.z0) }));
          const yer = kacisYeri(o, Math.floor(h.x - ORMAN.x0), Math.floor(h.z - ORMAN.z0), px - ORMAN.x0, pz - ORMAN.z0, digerleri, Math.random);
          h.kacis++;
          if (yer) {
            h.durum = "kac"; h.t = 0; h.sx = h.x; h.sz = h.z;
            h.hx = ORMAN.x0 + yer.x + 0.5; h.hz = ORMAN.z0 + yer.z + 0.5;
            this.parcacik("yaprak", h.x, ZEMIN_Y + 0.4, h.z, 10);
            this.ormanOlay.push({ tur: "kac", id: h.id, x: h.x, z: h.z });
            continue;
          }
        }
        if (m < GOZLEM.yakin || (!kacabilir && m < GOZLEM.kacYakin)) {
          h.durum = "bak";
          bak();
          // Durgun durdukça "güven" dolar; kaçamayan hayvan (kaçış hakkı bitti) yine de bekler.
          h.t = Math.max(0, h.t + (this.hizOran < GOZLEM.durgun || !kacabilir ? dt : -dt * 0.5));
          olcek = 1 + Math.min(1, h.t / GOZLEM.sure) * 0.08;
          if (h.t >= GOZLEM.sure) {
            h.durum = "gorundu"; h.t = 0;
            this.parcacik("parilti", h.x, ZEMIN_Y + 0.8, h.z, 16);
            this.ormanOlay.push({ tur: "gor", id: h.id, x: h.x, z: h.z });
          }
        } else {
          h.durum = "bekle";
          h.t = Math.max(0, h.t - dt);
          // Bekleme hâli: kendi işinde (tavşan zıplar, kuş gagalar, ayı koklar, tilki bakınır).
          h.yon += Math.sin(this.zaman * 0.6 + h.x) * dt * 0.6;
          if (h.id === "tavsan") y = Math.max(0, Math.sin(this.zaman * 4 + h.z)) * 0.12;
          if (h.id === "kus") h.kar.govde.rotation.x = Math.max(0, Math.sin(this.zaman * 5 + h.x)) * 0.5;
          olcek = 0.94;
        }
      }
      if (h.id === "kus" && h.durum !== "bekle") h.kar.govde.rotation.x = 0;
      h.kar.grup.position.set(h.x, ZEMIN_Y + y, h.z);
      h.kar.grup.rotation.y = h.yon;
      h.kar.grup.scale.setScalar(olcek);
      h.kar.golge.position.y = temasGolgeY(y, olcek);
      this.karakterAnim(h.kar, dt, hiz, -1);
    }
    if (this.baykusKar) {
      const b = this.baykusKar;
      const hedef = Math.atan2(px - b.grup.position.x, pz - b.grup.position.z);
      b.grup.rotation.y += Math.atan2(Math.sin(hedef - b.grup.rotation.y), Math.cos(hedef - b.grup.rotation.y)) * Math.min(1, dt * 2);
      this.karakterAnim(b, dt, 0, -1);
    }
  }

  // ---- Gölge Mağarası (Macera/Kahraman) ---------------------------------------------------
  private parlak(): THREE.SpriteMaterial {
    if (!this.parlakMat) {
      const t = new THREE.CanvasTexture(isikDokusu());
      t.colorSpace = THREE.SRGBColorSpace;
      this.parlakMat = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    }
    return this.parlakMat;
  }
  private golgeNoktaGecer(x: number, z: number): boolean {
    const k = this.golgeKatV;
    if (!k) return false;
    if (z >= GOLGE.der - 0.02) return x > GOLGE_GIRIS.x0 && x < GOLGE_GIRIS.x1 + 1 && z < GOLGE.der + 0.8;
    return golgeGecer(k, Math.floor(x), Math.floor(z));
  }
  private golgeGovdeGecer(x: number, z: number, r: number) {
    return this.golgeNoktaGecer(x - r, z - r) && this.golgeNoktaGecer(x + r, z - r) && this.golgeNoktaGecer(x - r, z + r) && this.golgeNoktaGecer(x + r, z + r);
  }
  golgedenCiktiMi() { return this.golgede && this.oyuncuZ - GOLGE.z0 > GOLGE.der + 0.35; }
  golgeYerel() { return { x: this.oyuncuX - GOLGE.x0, z: this.oyuncuZ - GOLGE.z0 }; }
  /** Oda: taş zemin, kaya duvarlar (güney duvarı ALÇAK — kamera o yandan bakar), sütunlar, merdiven. */
  private golgeOdaKur(k: GolgeKat, merdiven: boolean) {
    const eski = this.golgeGrup;
    if (eski) {
      this.scene.remove(eski);
      eski.traverse((x) => {
        const m = x as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | undefined;
        if (mat && mat !== this.opakMat && mat !== this.kesikMat && mat !== this.bitkiMat && mat !== this.urunMat && mat !== this.suMat && mat !== this.parlakMat) mat.dispose();
      });
    }
    this.golgeKatV = k; this.golgeMerdiven = merdiven;
    const G = new THREE.Group();
    G.position.set(GOLGE.x0, ZEMIN_Y, GOLGE.z0);
    const opak = new Tampon();
    const { gen, der } = GOLGE;
    for (let z = -2; z < der + 3; z++) for (let x = -2; x < gen + 2; x++) {
      const ic = x >= 0 && z >= 0 && x < gen && z < der;
      const giris = z >= der && x >= GOLGE_GIRIS.x0 && x <= GOLGE_GIRIS.x1;
      kutuEkle(opak, this.atlas, ic || giris ? "tas" : "kaya", x, -1, z, x + 1, 0, z + 1);
      if (ic) { if (k.duvar[gix(x, z)]) kutuEkle(opak, this.atlas, "kaya", x + 0.06, 0, z + 0.06, x + 0.94, 2.1, z + 0.94); continue; }
      if (giris) continue;
      kutuEkle(opak, this.atlas, "kaya", x, 0, z, x + 1, z >= der ? 0.45 : 2.6, z + 1);
    }
    if (merdiven) {
      const m = k.merdiven;
      kutuEkle(opak, this.atlas, "kutuk_yan", m.x - 0.05, 0, m.z - 0.05, m.x + 1.05, 0.08, m.z + 0.05);
      kutuEkle(opak, this.atlas, "kutuk_yan", m.x - 0.05, 0, m.z + 0.95, m.x + 1.05, 0.08, m.z + 1.05);
      const delik = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), new THREE.MeshBasicMaterial({ color: 0x05050a }));
      delik.rotation.x = -Math.PI / 2;
      delik.position.set(m.x + 0.5, 0.02, m.z + 0.5);
      G.add(delik);
      const p = new THREE.Sprite(this.parlak());
      p.position.set(m.x + 0.5, 0.5, m.z + 0.5); p.scale.set(1.6, 1.6, 1);
      G.add(p);
    }
    G.add(new THREE.Mesh(opak.geometri(), this.opakMat));
    G.visible = this.golgede;
    this.scene.add(G);
    this.golgeGrup = G;
  }
  private golgecikTemizle() {
    for (const c of this.golgecikler) {
      this.scene.remove(c.grup);
      c.mat.dispose(); c.gozMat.dispose(); (c.halka.material as THREE.Material).dispose(); c.halka.geometry.dispose();
      c.isik.removeFromParent();
    }
    this.golgecikler = [];
  }
  /** Gölgecik: mor-siyah yumuşak bir küp; parlayan iki göz. Büyük Gölge 1.8 kat. Korkunç değil, somurtkan. */
  private golgecikKur(g: Golgecik) {
    const grup = new THREE.Group();
    // ⚠️ Koyu taş zeminde seçilsin diye mor + hafif kendi ışığı (siyah gölgecik zeminde kayboluyordu).
    const mat = new THREE.MeshLambertMaterial({ color: 0x51408a, emissive: 0x241a4a });
    const gozMat = new THREE.MeshBasicMaterial({ color: 0xd6d0ff });
    const gov = new THREE.Mesh(kutuGeo(0.62, 0.5, 0.58), mat); gov.position.y = 0.36; grup.add(gov);
    const tepe = new THREE.Mesh(kutuGeo(0.44, 0.16, 0.42), mat); tepe.position.y = 0.68; grup.add(tepe);
    for (const sx of [-1, 1]) {
      const goz = new THREE.Mesh(kutuGeo(0.14, 0.16, 0.04), gozMat); goz.position.set(0.14 * sx, 0.42, 0.3); grup.add(goz);
      const etek = new THREE.Mesh(kutuGeo(0.18, 0.12, 0.18), mat); etek.position.set(0.18 * sx, 0.08, 0.14 * sx); grup.add(etek);
    }
    const govde = [...grup.children];
    // 🕊️ ELİF BA: ışıkla aydınlanan gölgecik BEYAZ GÜVERCİN olup uçar (gizli; başı oyuncudan uzağa).
    const { g: guvercin, kanatlar } = guvercinModeli();
    guvercin.rotation.y = Math.PI; guvercin.visible = false; guvercin.scale.setScalar(1.5);
    grup.add(guvercin);
    if (g.buyuk) grup.scale.setScalar(1.8);
    const halka = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.62, 28), new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide }));
    halka.rotation.x = -Math.PI / 2;
    halka.visible = false;
    this.scene.add(halka);
    const isik = new THREE.Sprite(this.parlak());
    isik.scale.set(0.01, 0.01, 1);
    grup.add(isik); isik.position.y = 0.4;
    this.scene.add(grup);
    this.golgecikler.push({ g, grup, mat, gozMat, halka, isik, uc: 0, govde, guvercin, kanatlar });
  }
  /** Kata gir (ya da merdivenle in). */
  golgeyeGir(k: GolgeKat, ayar: ZindanAyari) {
    if (this.binis) this.atBin(false);
    // Orman gizlenir (oyun dönüşte ormanı yeniden kurar).
    if (this.ormanda) {
      this.ormanda = false;
      for (const h of this.ormanHayvanlar) this.scene.remove(h.kar.grup);
      this.ormanHayvanlar = [];
      if (this.baykusKar) this.baykusKar.grup.visible = false;
      if (this.ormanGrup) this.ormanGrup.visible = false;
    }
    this.golgede = true;
    this.golgeAyar = ayar;
    this.golgeOdaKur(k, false);
    this.golgecikTemizle();
    for (const p of k.golgeler) this.golgecikKur(yeniGolgecik(GOLGE.x0 + p.x + 0.5, GOLGE.z0 + p.z + 0.5, p.buyuk));
    this.oyuncuX = GOLGE.x0 + GOLGE_GIRIS.x0 + 1;
    this.oyuncuZ = GOLGE.z0 + GOLGE.der - 0.6;
    this.yon = Math.PI;
    this.kamIlk = true;
    this.korumaT = 0;
    this.golgeOlay = [];
    if (this.okyanus) this.okyanus.visible = false;
    if (this.magaraIsik) this.magaraIsik.visible = true;
  }
  golgedenCik() {
    if (!this.golgede) return;
    this.golgede = false;
    this.golgecikTemizle();
    if (this.golgeGrup) this.golgeGrup.visible = false;
    if (this.magaraIsik) this.magaraIsik.visible = false;
    if (this.fenerKoni) this.fenerKoni.visible = false;
    if (this.okyanus) this.okyanus.visible = true;
    this.korumaT = 0;
    this.oyuncu.grup.visible = true;   // yanıp sönerken çıkıldıysa görünmez kalmasın
  }
  golgeMerdivenAc() {
    if (!this.golgeKatV || this.golgeMerdiven) return;
    this.golgeOdaKur(this.golgeKatV, true);
    const m = this.golgeKatV.merdiven;
    this.parcacik("parilti", GOLGE.x0 + m.x + 0.5, ZEMIN_Y + 0.6, GOLGE.z0 + m.z + 0.5, 24);
  }
  golgeMerdivende() {
    const k = this.golgeKatV;
    if (!k || !this.golgeMerdiven) return false;
    const y = this.golgeYerel();
    return Math.hypot(y.x - (k.merdiven.x + 0.5), y.z - (k.merdiven.z + 0.5)) < 0.45;
  }
  golgeHepsiDost() { return this.golgecikler.every((c) => c.g.hal === "dost"); }
  golgeKalan() { return this.golgecikler.filter((c) => c.g.hal !== "dost").length; }
  golgeKonumlari() { return this.golgecikler.map((c) => ({ x: c.g.x, z: c.g.z, dost: c.g.hal === "dost", buyuk: c.g.buyuk, hal: c.g.hal })); }
  golgeMerdivenYeri() { const k = this.golgeKatV; return k && this.golgeMerdiven ? { x: GOLGE.x0 + k.merdiven.x + 0.5, z: GOLGE.z0 + k.merdiven.z + 0.5 } : null; }
  golgeOlaylari() { const o = this.golgeOlay; this.golgeOlay = []; return o; }
  /** 🔦 Fener: çocuğun baktığı yöne ışık konisi; içindeki gölgeciklere ışık değer. */
  fenerTut(f: { menzil: number; aci: number }): Array<{ x: number; z: number; sonuc: "dost" | "isabet"; buyuk: boolean }> {
    if (!this.fenerKoni) {
      const g = new THREE.ConeGeometry(1, 1, 20, 1, true);
      g.translate(0, -0.5, 0);
      g.rotateX(-Math.PI / 2);
      this.fenerKoni = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xfff1a6, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      this.scene.add(this.fenerKoni);
    }
    const r = Math.tan(f.aci) * f.menzil;
    this.fenerKoni.scale.set(r, r * 0.55, f.menzil);
    this.fenerKoniT = 0.28;
    const sonuc: Array<{ x: number; z: number; sonuc: "dost" | "isabet"; buyuk: boolean }> = [];
    const o = { x: this.oyuncuX, z: this.oyuncuZ, yon: this.yon };
    for (const c of this.golgecikler) {
      if (!this.golgeAyar || !fenerVurur(c.g, o, f)) continue;
      const s = isikVer(c.g, this.golgeAyar);
      sonuc.push({ x: c.g.x, z: c.g.z, sonuc: s, buyuk: c.g.buyuk });
      this.parcacik("parilti", c.g.x, ZEMIN_Y + 0.6, c.g.z, s === "dost" ? 26 : 8);
    }
    return sonuc;
  }
  /** Vuruldu: geri itilir (duvara girmez). */
  itil(kx: number, kz: number, mesafe = 0.7) {
    const dx = this.oyuncuX - kx, dz = this.oyuncuZ - kz, m = Math.hypot(dx, dz) || 1;
    for (let i = 0; i < 6; i++) {
      const nx = this.oyuncuX + (dx / m) * mesafe / 6, nz = this.oyuncuZ + (dz / m) * mesafe / 6;
      if (this.carpisir(nx, nz, 0.27)) break;
      this.oyuncuX = nx; this.oyuncuZ = nz;
    }
  }
  private golgeKare(dt: number) {
    // Karanlık oda (Kristal Mağarası'ndan daha mor) + çocuğun feneri.
    const gok = this.magaraGok;
    this.scene.background = gok;
    (this.scene.fog as THREE.Fog).color.copy(gok);
    this.ortamIsik.color.set(0x8a80c8); this.ortamIsik.intensity = 0.85;
    this.gunesIsik.color.set(0xb0a8ff); this.gunesIsik.intensity = 0.3;
    this.gunesIsik.position.set(this.oyuncuX - 3, ZEMIN_Y + 12, this.oyuncuZ + 5);
    this.gunesIsik.target.position.set(this.oyuncuX, ZEMIN_Y, this.oyuncuZ);
    if (this.magaraIsik) this.magaraIsik.position.set(this.oyuncuX, ZEMIN_Y + 1.6, this.oyuncuZ + 0.3);
    this.korumaT = Math.max(0, this.korumaT - dt);
    this.oyuncu.grup.visible = this.korumaT <= 0 || Math.sin(this.zaman * 30) > 0;
    if (this.fenerKoni) {
      this.fenerKoniT = Math.max(0, this.fenerKoniT - dt);
      this.fenerKoni.visible = this.fenerKoniT > 0;
      this.fenerKoni.position.set(this.oyuncuX + Math.sin(this.yon) * 0.25, ZEMIN_Y + 0.75, this.oyuncuZ + Math.cos(this.yon) * 0.25);
      this.fenerKoni.rotation.set(0, this.yon, 0);
      (this.fenerKoni.material as THREE.MeshBasicMaterial).opacity = 0.32 * (this.fenerKoniT / 0.28);
    }
    const k = this.golgeKatV, a = this.golgeAyar;
    const gecer = (x: number, z: number) => !!k && golgeGecer(k, x - GOLGE.x0, z - GOLGE.z0);
    const oyuncu = { x: this.oyuncuX, z: this.oyuncuZ };
    for (const c of this.golgecikler) {
      const g = c.g;
      if (!this.golgeDur && a) {
        const r = golgeAdim(g, oyuncu, a, dt, gecer);
        if (r.vurus && this.korumaT <= 0) this.golgeOlay.push({ tur: "vur", x: g.x, z: g.z });
      }
      let y = 0, titre = 0;
      if (g.hal === "dost") {
        // ⚠️ ELİF BA: ışıkta parlar, sonra BEYAZ GÜVERCİN olup kanat çırparak yükselir ve uzaklaşır.
        c.uc += dt;
        const u = c.uc;
        c.mat.color.lerp(new THREE.Color(0xfff1a6), Math.min(1, dt * 6));
        for (const m of c.govde) m.visible = u < 0.3;
        c.guvercin.visible = u >= 0.2;
        c.guvercin.position.set(Math.sin(u * 2.2) * 0.3 * u, 0.25, -u * 0.6);
        const ac = Math.sin(this.zaman * 18) * 0.9;
        c.kanatlar[0].rotation.z = ac; c.kanatlar[1].rotation.z = -ac;
        y = 0.2 + u * 1.3;
        const s = Math.max(0, Math.min(1, (2.4 - u) / 0.4));
        c.grup.scale.setScalar((g.buyuk ? 1.8 : 1) * Math.max(0.01, s));
        c.isik.scale.set(1.6 * Math.max(0, 1 - u / 0.6) + 0.01, 1.6 * Math.max(0, 1 - u / 0.6) + 0.01, 1);
        if (u > 2.4) c.grup.visible = false;
      } else {
        const hazir = g.hal === "hazir";
        c.gozMat.color.set(hazir || g.hal === "atil" ? 0xff5a5a : g.hal === "dinlen" ? 0x8c86b8 : 0xd6d0ff);
        if (hazir && a) {
          // Uyarı: titrer ve hedeflediği yerde kırmızı halka büyüyerek dolar.
          titre = 0.06;
          const p = Math.min(1, g.t / uyariSuresi(a, g.buyuk));
          c.halka.visible = true;
          c.halka.position.set(g.hx, ZEMIN_Y + 0.04, g.hz);
          const s = (g.buyuk ? 1.6 : 1) * (0.6 + p * 0.5);
          c.halka.scale.set(s, s, s);
          (c.halka.material as THREE.MeshBasicMaterial).opacity = 0.35 + p * 0.5;
        } else c.halka.visible = false;
        y = g.hal === "atil" ? 0.12 : Math.abs(Math.sin(this.zaman * 3 + g.x)) * 0.05;
        if (g.hal === "dinlen") c.grup.scale.set((g.buyuk ? 1.8 : 1) * 1.08, (g.buyuk ? 1.8 : 1) * 0.86, (g.buyuk ? 1.8 : 1) * 1.08);
        else c.grup.scale.setScalar(g.buyuk ? 1.8 : 1);
        c.isik.scale.set(0.01, 0.01, 1);
      }
      c.grup.position.set(g.x + (titre ? Math.sin(this.zaman * 60) * titre : 0), ZEMIN_Y + y, g.z);
      if (g.hal !== "dost") c.grup.rotation.y = Math.atan2(this.oyuncuX - g.x, this.oyuncuZ - g.z);
    }
  }

  // ---- Ateşböceği Korusu (Sakin) ----------------------------------------------------
  private koruNoktaGecer(x: number, z: number): boolean {
    if (!this.koruV) return false;
    if (z >= KORU.der - 0.02) return x > KORU_GIRIS.x0 && x < KORU_GIRIS.x1 + 1 && z < KORU.der + 0.8;
    if (x < 0 || z < 0 || x >= KORU.gen) return false;
    // Pınar (2×1 taş halka) yürünmez.
    return !(Math.abs(x - (KORU_PINAR.x + 0.5)) < 1.05 && Math.abs(z - KORU_PINAR.z) < 0.75);
  }
  private koruGovdeGecer(x: number, z: number, r: number) {
    return this.koruNoktaGecer(x - r, z - r) && this.koruNoktaGecer(x + r, z - r) && this.koruNoktaGecer(x - r, z + r) && this.koruNoktaGecer(x + r, z + r);
  }
  korudanCiktiMi() { return this.korude && this.oyuncuZ - KORU.z0 > KORU.der + 0.35; }
  koruYerel() { return { x: this.oyuncuX - KORU.x0, z: this.oyuncuZ - KORU.z0 }; }
  koruyaGir(k: Koru, toplanan: ReadonlySet<number>) {
    if (this.binis) this.atBin(false);
    if (this.ormanda) {
      this.ormanda = false;
      for (const h of this.ormanHayvanlar) this.scene.remove(h.kar.grup);
      this.ormanHayvanlar = [];
      if (this.baykusKar) this.baykusKar.grup.visible = false;
      if (this.ormanGrup) this.ormanGrup.visible = false;
    }
    this.korude = true;
    this.koruV = k;
    if (!this.koruGrup) {
      const G = new THREE.Group();
      G.position.set(KORU.x0, ZEMIN_Y, KORU.z0);
      const opak = new Tampon(), kesik = new Tampon(), su = new Tampon();
      const M = new ModelDunyasi();
      const ms = this.mevsim;
      const cimen = (yon: number) => yuzDokuAdi(BL.CIMEN, yon, ms);
      const yaprak = (yon: number) => yuzDokuAdi(BL.YAPRAK, yon, ms);
      for (let z = -4; z < KORU.der + 4; z++) for (let x = -5; x < KORU.gen + 5; x++) {
        const f = Math.sin(x * 12.99 + z * 78.23) * 437.5, fr = f - Math.floor(f);
        const ic = x >= 0 && z >= 0 && x < KORU.gen && z < KORU.der;
        const giris = z >= KORU.der && x >= KORU_GIRIS.x0 && x <= KORU_GIRIS.x1;
        kutuEkle(opak, this.atlas, giris ? "yol" : cimen, x, -1, z, x + 1, 0, z + 1);
        if (ic) { if (fr > 0.8) M.koy(digerSablon("cicekK"), x + 0.5, 0, z + 0.5, fr * 6, 1.1, 0); continue; }
        if (giris) continue;
        if (z >= KORU.der) { if (fr < 0.4) kutuEkle(kesik, this.atlas, yaprak, x + 0.1, 0, z + 0.1, x + 0.9, 0.6, z + 0.9); continue; }
        kutuEkle(opak, this.atlas, "kutuk_yan", x + 0.38, 0, z + 0.38, x + 0.62, 2.2 + fr, z + 0.62);
        kutuEkle(kesik, this.atlas, yaprak, x - 0.3, 1.9 + fr, z - 0.3, x + 1.3, 3.8 + fr, z + 1.3);
      }
      // Işık Pınarı: taş halka + su.
      const P = KORU_PINAR;
      kutuEkle(opak, this.atlas, "tas", P.x - 0.55, 0, P.z - 0.7, P.x + 1.55, 0.35, P.z - 0.5);
      kutuEkle(opak, this.atlas, "tas", P.x - 0.55, 0, P.z + 0.5, P.x + 1.55, 0.35, P.z + 0.7);
      kutuEkle(opak, this.atlas, "tas", P.x - 0.55, 0, P.z - 0.5, P.x - 0.35, 0.35, P.z + 0.5);
      kutuEkle(opak, this.atlas, "tas", P.x + 1.35, 0, P.z - 0.5, P.x + 1.55, 0.35, P.z + 0.5);
      kutuEkle(su, this.atlas, "su", P.x - 0.35, 0.1, P.z - 0.5, P.x + 1.35, 0.25, P.z + 0.5);
      const pp = new THREE.Sprite(this.parlak());
      pp.position.set(P.x + 0.5, 0.6, P.z); pp.scale.set(2.2, 2.2, 1);
      G.add(pp);
      G.add(new THREE.Mesh(opak.geometri(), this.opakMat), new THREE.Mesh(kesik.geometri(), this.kesikMat));
      G.add(new THREE.Mesh(su.geometri(), this.suMat));
      G.add(new THREE.Mesh(M.bitkiGeo(), this.bitkiMat), new THREE.Mesh(M.urunGeo(), this.urunMat));
      this.scene.add(G);
      this.koruGrup = G;
    }
    this.koruGrup.visible = true;
    for (const b of this.koruBocekler) { this.scene.remove(b.s); this.scene.remove(b.c); }
    this.koruBocekler = [];
    const cekirdekMat = new THREE.MeshBasicMaterial({ color: 0xfff59d });
    k.bocekler.forEach((b, i) => {
      if (toplanan.has(i)) return;
      const s = new THREE.Sprite(this.parlak());
      s.scale.set(0.9, 0.9, 1);
      const c = new THREE.Mesh(kutuGeo(0.09, 0.09, 0.09), cekirdekMat);
      this.scene.add(s, c);
      this.koruBocekler.push({ i, s, c });
    });
    this.oyuncuX = KORU.x0 + KORU_GIRIS.x0 + 1;
    this.oyuncuZ = KORU.z0 + KORU.der - 0.6;
    this.yon = Math.PI;
    this.kamIlk = true;
    if (this.okyanus) this.okyanus.visible = false;
    if (this.magaraIsik) this.magaraIsik.visible = true;
  }
  /**
   * 🏛️ Koleksiyon salonuna gir (evin sağ duvarındaki kapıdan). Üç duvarda vitrin: ürünler
   * (arka), taşlar (sol), yemekler (sağ); bağışlanan şey vitrinde resmiyle, eksikler "?".
   * Vitrin içeriği kanvasa çizilir (tek doku/vitrin — 56 ayrı nesne değil).
   */
  /** Müzeye nereden girildi: evin içindeki kapıdan ya da köydeki müze binasından (çıkınca oraya dönülür). */
  private muzeGeri: "ev" | "koy" = "ev";
  muzeyeGir(bagis: ReadonlySet<string>, salonlar: Record<MuzeSalonId, string[]>, ikon: (id: string) => string) {
    if (this.binis) this.atBin(false);
    this.oturuyor = false;
    this.muzeGeri = this.koyde ? "koy" : "ev";
    if (this.koyde) { this.koyde = false; if (this.koyGrup) this.koyGrup.visible = false; }
    this.icerde = false;
    if (this.evGrup) this.evGrup.visible = false;
    this.muzede = true;
    this.muzeTur = "muze";
    this.muzeKur(bagis, salonlar, ikon);
    this.oyuncuX = MUZE.x0 + MUZE_GIRIS.x0 + 0.5;
    this.oyuncuZ = MUZE.z0 + MUZE.der - 0.6;
    this.yon = Math.PI;
    this.kamIlk = true;
    if (this.okyanus) this.okyanus.visible = false;
    if (this.magaraIsik) this.magaraIsik.visible = true;
  }
  muzeKur(bagis: ReadonlySet<string>, salonlar: Record<MuzeSalonId, string[]>, ikon: (id: string) => string) {
    const eski = this.muzeGrup;
    if (eski) {
      this.scene.remove(eski);
      eski.traverse((o) => {
        if (o instanceof THREE.Sprite) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !_kutuGeoMu(m.geometry)) m.geometry.dispose();
        const mat = m.material as THREE.Material | undefined;
        if (mat && mat !== this.opakMat && mat !== this.kesikMat) { (mat as THREE.MeshBasicMaterial).map?.dispose(); mat.dispose(); }
      });
    }
    const G = new THREE.Group();
    G.position.set(MUZE.x0, ZEMIN_Y, MUZE.z0);
    const { gen, der } = MUZE;
    const opak = new Tampon();
    const orta = MUZE_GIRIS.x0 + 0.5;
    const MX = MUZE_MASA.x, MZ = MUZE_MASA.z;
    const duz = (renk: string | number) => new THREE.MeshLambertMaterial({ color: renk });
    const kutu = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: THREE.Material) => {
      const k = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
      k.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      G.add(k);
      return k;
    };
    const MERMER = duz("#f3ede2"), ALTIN = duz("#d9a441"), KOYU_AHSAP = duz("#4a2f22"), SARAP = duz("#8e1b2e"), DUVAR = duz("#e9dfc9");
    // ---- ZEMİN: tek kanvas (damarlı mermer dama + kenar bordürü + kırmızı halı + vitrin altı ışık havuzları) ----
    {
      const PX = 72, c = document.createElement("canvas");
      c.width = gen * PX; c.height = der * PX;
      const g = c.getContext("2d");
      if (g) {
        let tohum = 7;
        const rs = () => { tohum = (tohum * 16807) % 2147483647; return tohum / 2147483647; };
        for (let z = 0; z < der; z++) for (let x = 0; x < gen; x++) {
          g.fillStyle = (x + z) % 2 ? "#e4dac9" : "#f6f1e7";
          g.fillRect(x * PX, z * PX, PX, PX);
          // mermer damarı
          g.strokeStyle = (x + z) % 2 ? "rgba(140,120,95,0.28)" : "rgba(170,155,135,0.22)";
          g.lineWidth = 1.5;
          g.beginPath();
          const sx = x * PX + rs() * PX, sy = z * PX;
          g.moveTo(sx, sy);
          g.bezierCurveTo(sx + (rs() - 0.5) * PX, sy + PX * 0.35, sx + (rs() - 0.5) * PX, sy + PX * 0.7, x * PX + rs() * PX, sy + PX);
          g.stroke();
          g.strokeStyle = "rgba(120,100,80,0.18)"; g.lineWidth = 1; g.strokeRect(x * PX + 0.5, z * PX + 0.5, PX - 1, PX - 1);
        }
        // kenar bordürü: koyu yeşil mermer + altın çizgi
        g.strokeStyle = "#2f4f46"; g.lineWidth = PX * 0.36; g.strokeRect(PX * 0.18, PX * 0.18, c.width - PX * 0.36, c.height - PX * 0.36);
        g.strokeStyle = "#d9a441"; g.lineWidth = 4; g.strokeRect(PX * 0.42, PX * 0.42, c.width - PX * 0.84, c.height - PX * 0.84);
        // kırmızı halı: girişten bağış masasına; altın kenar, ortada desen
        const hx0 = (orta - 1.05) * PX, hw = 2.1 * PX, hz0 = (MZ + 1.25) * PX, hz1 = c.height;
        g.fillStyle = "#7a1426"; g.fillRect(hx0, hz0, hw, hz1 - hz0);
        g.fillStyle = "#9e2236"; g.fillRect(hx0 + 10, hz0 + 10, hw - 20, hz1 - hz0 - 10);
        g.strokeStyle = "#e3b655"; g.lineWidth = 5; g.strokeRect(hx0 + 5, hz0 + 5, hw - 10, hz1 - hz0);
        g.strokeStyle = "rgba(227,182,85,0.55)"; g.lineWidth = 2;
        for (let y = hz0 + 34; y < hz1 - 10; y += 46) {
          g.beginPath(); g.moveTo(orta * PX, y - 14); g.lineTo(orta * PX + 16, y); g.lineTo(orta * PX, y + 14); g.lineTo(orta * PX - 16, y); g.closePath(); g.stroke();
        }
        // masanın altında yuvarlak madalyon
        g.fillStyle = "#7a1426"; g.beginPath(); g.arc(orta * PX, (MZ + 0.5) * PX, 1.75 * PX, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "#e3b655"; g.lineWidth = 6; g.beginPath(); g.arc(orta * PX, (MZ + 0.5) * PX, 1.62 * PX, 0, Math.PI * 2); g.stroke();
        g.lineWidth = 2; g.beginPath(); g.arc(orta * PX, (MZ + 0.5) * PX, 1.4 * PX, 0, Math.PI * 2); g.stroke();
        // ışık havuzları: vitrinlerin ve kaidelerin altı
        const isikHavuzu = (x: number, z: number, r: number) => {
          const gr = g.createRadialGradient(x * PX, z * PX, 0, x * PX, z * PX, r * PX);
          gr.addColorStop(0, "rgba(255,244,200,0.55)"); gr.addColorStop(1, "rgba(255,244,200,0)");
          g.fillStyle = gr; g.fillRect((x - r) * PX, (z - r) * PX, r * 2 * PX, r * 2 * PX);
        };
        for (const sl of MUZE_SALON_SIRASI) { const a = MUZE_SALON_BILGI[sl].alan; if (a) isikHavuzu((a[0] + a[2]) / 2, (a[1] + a[3]) / 2, 2.6); }
        for (const k of MUZE_KAIDELER) isikHavuzu(k.x, k.z, 1.7);
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      const zemin = new THREE.Mesh(new THREE.PlaneGeometry(gen, der), new THREE.MeshBasicMaterial({ map: t }));
      zemin.rotation.x = -Math.PI / 2;
      zemin.position.set(gen / 2, 0.002, der / 2);
      G.add(zemin);
      kutu(-0.4, -0.3, -0.4, gen + 0.4, 0, der + 0.3, duz("#bfb5a3"));
    }
    // Giriş basamakları (mermer) ve iki yanında saksılar.
    for (let r = 0; r < 3; r++) kutu(orta - 1.2, -0.3, der + r * 0.3, orta + 1.2, -0.02 - r * 0.09, der + r * 0.3 + 0.3, MERMER);
    for (const sx of [orta - 1.9, orta + 1.9]) {
      const saksi = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.42, 10), duz("#a5562e"));
      saksi.position.set(sx, 0.21, der - 0.55); G.add(saksi);
      for (const [dx, dy, r] of [[0, 0.72, 0.34], [-0.16, 0.95, 0.24], [0.15, 1.02, 0.22]] as const) {
        const yap = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), duz("#3f8f4a"));
        yap.position.set(sx + dx, dy, der - 0.55); G.add(yap);
      }
    }
    // ---- DUVARLAR: krem sıva, koyu ahşap lambri, altın korniş ----
    const YUK = 3.6;
    kutu(-0.4, 0, -0.4, gen + 0.4, YUK, 0, DUVAR);
    kutu(-0.4, 0, -0.02, gen + 0.4, 0.9, 0.06, KOYU_AHSAP);
    kutu(-0.4, 0.9, -0.02, gen + 0.4, 0.98, 0.09, ALTIN);
    kutu(-0.4, YUK - 0.22, -0.02, gen + 0.4, YUK, 0.1, ALTIN);
    for (const [x0, x1] of [[-0.4, 0], [gen, gen + 0.4]] as const) {
      kutu(x0, 0, 0, x1, YUK, der, DUVAR);
      kutu(x0 - 0.03, 0, 0, x1 + 0.03, 0.9, der, KOYU_AHSAP);
      kutu(x0 - 0.05, 0.9, 0, x1 + 0.05, 0.98, der, ALTIN);
    }
    // Ön duvar alçak (kamera tarafı): mermer korkuluk.
    kutu(-0.4, 0, der, orta - 1.2, 0.4, der + 0.3, MERMER);
    kutu(orta + 1.2, 0, der, gen + 0.4, 0.4, der + 0.3, MERMER);
    // Arka duvarda iki UZUN PENCERE (kemerli) ve içeri süzülen ışık.
    for (const px of [1.6, gen - 1.6]) {
      const c = document.createElement("canvas"); c.width = 128; c.height = 320;
      const g = c.getContext("2d");
      if (g) {
        const gr = g.createLinearGradient(0, 0, 0, 320);
        gr.addColorStop(0, "#bfe6ff"); gr.addColorStop(1, "#fff6d8");
        g.fillStyle = "#e9dfc9"; g.fillRect(0, 0, 128, 320);
        g.fillStyle = gr; g.beginPath(); g.moveTo(8, 320); g.lineTo(8, 70); g.arc(64, 70, 56, Math.PI, 0); g.lineTo(120, 320); g.closePath(); g.fill();
        g.strokeStyle = "#d9a441"; g.lineWidth = 7; g.stroke();
        g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 4;
        g.beginPath(); g.moveTo(64, 14); g.lineTo(64, 320); g.moveTo(8, 130); g.lineTo(120, 130); g.moveTo(8, 225); g.lineTo(120, 225); g.stroke();
      }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const pen = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.5), new THREE.MeshBasicMaterial({ map: t }));
      pen.position.set(px, 2.2, 0.012); G.add(pen);
      const isik = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 4.6), new THREE.MeshBasicMaterial({ color: 0xfff1c2, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }));
      isik.position.set(px, 1.25, 1.75); isik.rotation.x = -0.95; G.add(isik);
    }
    // ---- SÜTUNLAR: kaide + yivli gövde + başlık ----
    const govdeGeo = new THREE.CylinderGeometry(0.21, 0.25, YUK - 0.7, 12);
    for (const [sx, sz] of MUZE_SUTUNLAR) {
      kutu(sx - 0.36, 0, sz - 0.36, sx + 0.36, 0.22, sz + 0.36, MERMER);
      kutu(sx - 0.29, 0.22, sz - 0.29, sx + 0.29, 0.36, sz + 0.29, MERMER);
      const gv = new THREE.Mesh(govdeGeo, MERMER); gv.position.set(sx, 0.36 + (YUK - 0.7) / 2, sz); G.add(gv);
      kutu(sx - 0.3, YUK - 0.34, sz - 0.3, sx + 0.3, YUK - 0.22, sz + 0.3, ALTIN);
      kutu(sx - 0.38, YUK - 0.22, sz - 0.38, sx + 0.38, YUK, sz + 0.38, MERMER);
    }
    // ---- KADİFE KORDONLAR: halının iki yanında altın direkler ve şarap rengi ip ----
    {
      const direkGeo = new THREE.CylinderGeometry(0.045, 0.06, 0.72, 8), topGeo = new THREE.SphereGeometry(0.085, 8, 6);
      const zler = [6.6, 8.0, 9.4, 10.6];
      for (const kx of [orta - 1.28, orta + 1.28]) {
        zler.forEach((kz, k) => {
          const dr = new THREE.Mesh(direkGeo, ALTIN); dr.position.set(kx, 0.36, kz); G.add(dr);
          const tp = new THREE.Mesh(topGeo, ALTIN); tp.position.set(kx, 0.76, kz); G.add(tp);
          if (k > 0) kutu(kx - 0.03, 0.56, zler[k - 1], kx + 0.03, 0.62, kz, SARAP);
        });
      }
    }
    // ---- BAĞIŞ MASASI: koyu ahşap, altın kenar, üstünde kadife ----
    kutu(MX - 0.45, 0, MZ + 0.1, MX + 1.45, 0.75, MZ + 0.9, KOYU_AHSAP);
    kutu(MX - 0.55, 0.75, MZ, MX + 1.55, 0.83, MZ + 1, ALTIN);
    kutu(MX - 0.47, 0.83, MZ + 0.08, MX + 1.47, 0.87, MZ + 0.92, SARAP);
    // ---- KAİDELİ YILDIZ ESERLER: dev kristal ve altın kupa ----
    for (const k of MUZE_KAIDELER) {
      kutu(k.x - 0.5, 0, k.z - 0.5, k.x + 0.5, 0.16, k.z + 0.5, MERMER);
      kutu(k.x - 0.38, 0.16, k.z - 0.38, k.x + 0.38, 1.0, k.z + 0.38, MERMER);
      kutu(k.x - 0.44, 1.0, k.z - 0.44, k.x + 0.44, 1.1, k.z + 0.44, ALTIN);
      if (k.tur === "kristal") {
        const kr = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), new THREE.MeshLambertMaterial({ color: "#7fd4ff", emissive: "#2a6f9a" }));
        kr.scale.set(0.8, 1.35, 0.8); kr.position.set(k.x, 1.75, k.z); G.add(kr);
        for (const [dx, dz, s] of [[-0.26, 0.1, 0.5], [0.24, -0.08, 0.42]] as const) {
          const ku = new THREE.Mesh(new THREE.OctahedronGeometry(0.42 * s), new THREE.MeshLambertMaterial({ color: "#c9a7ff", emissive: "#5a3f8a" }));
          ku.scale.set(0.8, 1.3, 0.8); ku.position.set(k.x + dx, 1.1 + 0.52 * s, k.z + dz); G.add(ku);
        }
      } else {
        const govde = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.12, 0.5, 12), ALTIN); govde.position.set(k.x, 1.62, k.z); G.add(govde);
        const sap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 8), ALTIN); sap.position.set(k.x, 1.27, k.z); G.add(sap);
        const taban = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.08, 12), ALTIN); taban.position.set(k.x, 1.14, k.z); G.add(taban);
        for (const sgn of [-1, 1]) { const kulp = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 6, 10), ALTIN); kulp.position.set(k.x + sgn * 0.33, 1.66, k.z); G.add(kulp); }
      }
      const par = new THREE.Sprite(this.parlak()); par.position.set(k.x, 1.8, k.z); par.scale.set(1.7, 1.7, 1); G.add(par);
    }
    // ---- BANKLAR: oturup bakılan, kadife minderli ----
    for (const b of MUZE_BANKLAR) {
      kutu(b[0], 0.26, b[1], b[2], 0.36, b[3], KOYU_AHSAP);
      kutu(b[0] + 0.05, 0.36, b[1] + 0.05, b[2] - 0.05, 0.44, b[3] - 0.05, SARAP);
      for (const bx of [b[0] + 0.08, b[2] - 0.2]) kutu(bx, 0, b[1] + 0.06, bx + 0.12, 0.26, b[3] - 0.06, KOYU_AHSAP);
    }
    // ---- VİTRİNLER: lacivert kadife zemin, altın başlık; bağışlanan eser krem yuvada ----
    const vitrin = (salon: MuzeSalonId) => {
      const bilgi = MUZE_SALON_BILGI[salon], liste = salonlar[salon];
      const sutun = bilgi.sutun, satir = Math.ceil(liste.length / sutun);
      const H = 100, c = document.createElement("canvas");
      c.width = sutun * H; c.height = satir * H + 78;
      const g = c.getContext("2d");
      if (g) {
        const gr = g.createLinearGradient(0, 0, 0, c.height);
        gr.addColorStop(0, "#22324f"); gr.addColorStop(1, "#16223a");
        g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
        g.strokeStyle = "#d9a441"; g.lineWidth = 6; g.strokeRect(5, 5, c.width - 10, c.height - 10);
        g.fillStyle = "#ffe08a"; g.font = "bold 42px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
        const n = liste.filter((i) => bagis.has(i)).length;
        g.fillText(`${bilgi.ikon} ${adi(bilgi, getGameLang())}  ${n}/${liste.length}`, c.width / 2, 42);
        liste.forEach((id, i) => {
          const cx = (i % sutun) * H + H / 2, cy = 78 + Math.floor(i / sutun) * H + H / 2;
          if (bagis.has(id)) {
            g.fillStyle = "#fff8e6"; g.beginPath(); g.roundRect(cx - 42, cy - 42, 84, 84, 14); g.fill();
            g.strokeStyle = "#d9a441"; g.lineWidth = 3; g.stroke();
            g.fillStyle = "#000"; g.font = "56px sans-serif"; g.fillText(ikon(id), cx, cy + 3);
          } else {
            g.fillStyle = "rgba(255,255,255,0.07)"; g.beginPath(); g.roundRect(cx - 42, cy - 42, 84, 84, 14); g.fill();
            g.strokeStyle = "rgba(217,164,65,0.35)"; g.lineWidth = 2; g.setLineDash([6, 6]); g.stroke(); g.setLineDash([]);
            g.fillStyle = "rgba(255,255,255,0.3)"; g.font = "bold 44px sans-serif"; g.fillText("?", cx, cy + 2);
          }
        });
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      const a = bilgi.alan;
      if (!a) {
        // Arka duvarın ortasında ALTIN ÇERÇEVELİ büyük pano; altında koyu ahşap konsol.
        const en = gen - 6.2, boy = Math.min(2.5, en * c.height / c.width);
        kutu(gen / 2 - en / 2 - 0.14, 0.94 - 0.14, 0.0, gen / 2 + en / 2 + 0.14, 0.94 + boy + 0.14, 0.14, ALTIN);
        const pano = new THREE.Mesh(new THREE.PlaneGeometry(en, boy), new THREE.MeshBasicMaterial({ map: t }));
        pano.position.set(gen / 2, 0.94 + boy / 2, 0.15);
        G.add(pano);
        kutu(gen / 2 - en / 2 - 0.3, 0, 0.0, gen / 2 + en / 2 + 0.3, 0.7, 0.62, KOYU_AHSAP);
        kutu(gen / 2 - en / 2 - 0.36, 0.7, 0.0, gen / 2 + en / 2 + 0.36, 0.78, 0.68, ALTIN);
        return;
      }
      // CAMLI vitrin masası: koyu ahşap gövde, altın kenar, üstünde cam fanus.
      kutu(a[0], 0, a[1], a[2], 0.6, a[3], KOYU_AHSAP);
      kutu(a[0] - 0.07, 0.6, a[1] - 0.07, a[2] + 0.07, 0.68, a[3] + 0.07, ALTIN);
      const w = a[2] - a[0] - 0.1, h = a[3] - a[1] - 0.1;
      const ust = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
      ust.rotation.x = -Math.PI / 2;
      ust.position.set((a[0] + a[2]) / 2, 0.685, (a[1] + a[3]) / 2);
      G.add(ust);
      const cam = new THREE.Mesh(new THREE.BoxGeometry(a[2] - a[0], 0.34, a[3] - a[1]), new THREE.MeshBasicMaterial({ color: 0xcfeeff, transparent: true, opacity: 0.13, depthWrite: false }));
      cam.position.set((a[0] + a[2]) / 2, 0.86, (a[1] + a[3]) / 2);
      G.add(cam);
      for (const [cx, cz] of [[a[0], a[1]], [a[2], a[1]], [a[0], a[3]], [a[2], a[3]]]) kutu(cx - 0.025, 0.68, cz - 0.025, cx + 0.025, 1.03, cz + 0.025, ALTIN);
    };
    for (const sl of MUZE_SALON_SIRASI) vitrin(sl);
    G.add(new THREE.Mesh(opak.geometri(), this.opakMat));
    const pp = new THREE.Sprite(this.parlak());
    pp.position.set(MX + 0.5, 1.4, MZ + 0.5); pp.scale.set(1.8, 1.8, 1);
    G.add(pp);
    G.visible = this.muzede;
    this.scene.add(G);
    this.muzeGrup = G;
  }
  // ---- ♨️ Köy hamamının içi (`_ciftlikHamam.ts`) ---------------------------------------------
  /** Müze kutusunda şu an hangi salon kurulu. */
  muzeTur: "muze" | "hamam" | "ic" = "muze";
  /** Hamamdaki sıra: 0 girdi · 1 üstünü değişti · 2 duş aldı (havuz açık) · 3 dinlendi. */
  hamamAdim: HamamAdim = 0;
  // ---- 🚪 Köy binalarının içi (`_ciftlikIcMekan.ts` · çizim `_ciftlikIcCizim.ts`) ----------------
  /** İçinde bulunulan köy binası (yoksa null). Oda müze kutusunda kurulur. */
  icId: IcId | BinaIcId | null = null;
  private icKisiler = new Map<KisiId, Karakter>();
  private icAtesler: THREE.Mesh[] = [];
  /** Köy binasının odasında mı (sahibi içeride). Çiftlik binasının odası ayrı: `binaOdasindaMi`. */
  icMekandaMi() { return this.muzede && this.muzeTur === "ic" && !!this.icId && !binaIcIdMi(this.icId); }
  /** 🐔 Çiftlik binasının (kümes, ahır, at ahırı) odasındaysa odanın kimliği, değilse null. */
  binaOdasindaMi(): BinaIcId | null { return this.muzede && this.muzeTur === "ic" && binaIcIdMi(this.icId) ? this.icId : null; }
  /** Kurulu odanın verisi (köy ya da çiftlik binası; çiftlikte alınan eşyalar dahil). Oda yoksa null. */
  private odaNesnesi(): IcOda | null {
    if (!this.muzede || this.muzeTur !== "ic" || !this.icId) return null;
    return binaIcIdMi(this.icId) ? this.binaOdaV : IC_MEKANLAR[this.icId];
  }
  icMekanaGir(id: IcId) {
    if (this.binis) this.atBin(false);
    this.oturuyor = false;
    if (this.koyde) { this.koyde = false; if (this.koyGrup) this.koyGrup.visible = false; }
    this.icerde = false;
    this.muzede = true;
    this.muzeTur = "ic";
    this.icId = id;
    this.muzeGrupSok();
    const im = IC_MEKANLAR[id];
    const G = new THREE.Group();
    G.position.set(MUZE.x0, ZEMIN_Y, MUZE.z0);
    this.icAtesler = icMekanCiz(G, im).atesler;
    this.scene.add(G);
    this.muzeGrup = G;
    this.oyuncuX = MUZE.x0 + icGiris(im) + 0.5;
    this.oyuncuZ = MUZE.z0 + im.der - 0.6;
    this.yon = Math.PI;
    this.kamIlk = true;
    if (this.okyanus) this.okyanus.visible = false;
    if (this.magaraIsik) this.magaraIsik.visible = true;
  }
  /** Müze kutusundaki grubu (salon, hamam ya da oda) söker; paylaşılan geometri ve malzeme atılmaz. */
  private muzeGrupSok() {
    const eski = this.muzeGrup;
    if (!eski) return;
    this.scene.remove(eski);
    eski.traverse((o) => {
      if (o instanceof THREE.Sprite) return;
      const ms = o as THREE.Mesh;
      if (ms.geometry && !_kutuGeoMu(ms.geometry)) ms.geometry.dispose();
      const mat = ms.material as THREE.Material | undefined;
      if (mat && mat !== this.opakMat && mat !== this.kesikMat) { (mat as THREE.MeshBasicMaterial).map?.dispose(); mat.dispose(); }
    });
    this.muzeGrup = undefined;
  }

  // ---- 🐔 Çiftlik binalarının içi (`_ciftlikBinaIci.ts`; çizim köy odalarıyla ortak `_ciftlikIcCizim.ts`) -----------
  /** Alınan bina eşyaları (`d.binaEsya`; `dinamikYenile` eşitler) ve kurulu odanın verisi (sabit + alınan eşya). */
  private binaEsya: Record<string, boolean> = {};
  private binaOdaV: BinaOdasi | null = null;
  private binaOdaImza = "";
  /** Kümeste yuva rafındaki yumurtalar; fenerlerin halesi. */
  private yuvaYumurtalari: THREE.Mesh[] = [];
  private odaFenerHaleleri: THREE.Sprite[] = [];
  /** Kurulu odada hayvanların gezindiği kareler (dünya, tam sayı). */
  private odaHayvanListe: Array<[number, number]> = [];
  /** Aynı kareler `kix` anahtarıyla (oda MUZE kutusunda; 15 kare genişlik < harita eni, anahtarlar çakışmaz). */
  private odaHayvanSet = new Set<number>();
  /** 🌕 Binaların kapı önü ve ona giden gezinme hedefi (`binalarEsitle` kurar). */
  private binaKapiNok = new Map<BinaTur, { x: number; z: number; hedef: () => [number, number] }>();
  /** Gece hayvanlarının kare başına kapanış kurmadan verdiği gezinme işlevleri (`hayvanGeceKare`). */
  private readonly gecilirKare = (x: number, z: number) => this.gecilir(x + 0.5, z + 0.5);
  private readonly odaKaresiMi = (x: number, z: number) => this.odaHayvanSet.has(kix(x, z));
  private odaGezen: Gezgin | null = null;
  private readonly odaGezenHedefi = (): [number, number] => {
    const g = this.odaGezen!;
    return odaBosKareSec(this.odaHayvanListe, this.odadakiOtekiler(g)) ?? [g.x, g.z];
  };
  /** 🌕 İçeri girmiş hayvan → girdiği oda (`hayvanIceride`; sabah boşalır). */
  private hayvanIc = new Map<number, BinaIcId>();
  private binaEsyaImzasi(tur: IcBinaTur) { return Object.keys(this.binaEsya).filter((k) => this.binaEsya[k] && k.startsWith(`${tur}:`)).sort().join(","); }
  /** 🚪 Çiftlik binasının odasına gir (kapının önünden "Gir"). Çıkış güney eşiğinden: binanın kapısının önüne döner. */
  binaOdasinaGir(id: BinaIcId) {
    if (this.binis) this.atBin(false);
    this.oturuyor = false;
    if (this.koyde) { this.koyde = false; if (this.koyGrup) this.koyGrup.visible = false; }
    this.icerde = false;
    if (this.evGrup) this.evGrup.visible = false;
    this.muzede = true;
    this.muzeTur = "ic";
    this.icId = id;
    this.binaOdasiKur(id);
    const gi = odaGirisi(BINA_ODALARI[id]);
    this.oyuncuX = MUZE.x0 + gi.x; this.oyuncuZ = MUZE.z0 + gi.z; this.yon = gi.yon;
    this.kamIlk = true;
    if (this.okyanus) this.okyanus.visible = false;
    if (this.magaraIsik) this.magaraIsik.visible = true;
    // İçerideki hayvanlar odanın karelerine dağılır (çocuk yokken yerleri yoktu).
    for (const [hid, g] of this.hayvanlar) if (this.hayvanIc.get(hid) === id) this.hayvanOdayaKoy(g);
  }
  private binaOdasiKur(id: BinaIcId) {
    this.muzeGrupSok();
    const tur = ODA_BINASI[id], oda = binaOdasiAl(id, this.binaEsya);
    this.binaOdaV = oda; this.binaOdaImza = this.binaEsyaImzasi(tur);
    const G = new THREE.Group();
    G.position.set(MUZE.x0, ZEMIN_Y, MUZE.z0);
    const c = icMekanCiz(G, oda, { bosYerler: bosEsyaYerleri(tur, this.binaEsya) });
    this.icAtesler = c.atesler;
    this.yuvaYumurtalari = c.yuvalar.map((p) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshLambertMaterial({ color: "#fff4e0", emissive: "#3a3226" }));
      m.scale.set(1, 1.28, 1); m.position.copy(p); m.visible = false; G.add(m);
      return m;
    });
    this.odaFenerHaleleri = c.isiklar.map((p) => {
      const sp = new THREE.Sprite(this.parlak());
      sp.position.copy(p); sp.scale.set(1.5, 1.5, 1); sp.visible = false; G.add(sp);
      return sp;
    });
    this.scene.add(G);
    this.muzeGrup = G;
    this.odaHayvanListe = odaHayvanKareleri(oda).map((k) => [MUZE.x0 + k.x, MUZE.z0 + k.z] as [number, number]);
    this.odaHayvanSet = new Set(this.odaHayvanListe.map(([x, z]) => kix(x, z)));
  }
  /** Alınan eşyaları eşitler; odadayken yeni eşya alındıysa oda yeniden kurulur (eşya konfetiyle belirir). Sabah içeridekiler dışarı. */
  private binaEsyaEsitle(d: CiftlikDurum) {
    this.binaEsya = { ...d.binaEsya };
    const id = this.binaOdasindaMi();
    if (id && this.binaEsyaImzasi(ODA_BINASI[id]) !== this.binaOdaImza) {
      this.binaOdasiKur(id);
      this.parcacik("konfeti", this.oyuncuX + Math.sin(this.yon) * 0.9, ZEMIN_Y + 1.1, this.oyuncuZ + Math.cos(this.yon) * 0.9, 22);
    }
    if (!hayvanIceride(d.saat)) for (const [hid] of [...this.hayvanIc]) { const g = this.hayvanlar.get(hid); if (g) this.hayvanDisariCikar(hid, g); else this.hayvanIc.delete(hid); }
  }
  private hayvanOdayaKoy(g: Gezgin) {
    const k = odaBosKareSec(this.odaHayvanListe, this.odadakiOtekiler(g));
    if (!k) return;
    g.x = g.hx = k[0]; g.z = g.hz = k[1]; g.bekle = Math.random() * 2;
  }
  /** Bu odadaki öteki hayvanların konumu ve gittiği yer (üst üste binmesin; `odaBosKareSec`). */
  private odadakiOtekiler(g: Gezgin): Array<{ x: number; z: number }> {
    const id = this.binaOdasindaMi(), out: Array<{ x: number; z: number }> = [];
    if (!id) return out;
    // Çocuk da "öteki" sayılır: hayvan onun durduğu yere konmaz, oraya yürümez.
    out.push({ x: this.oyuncuX, z: this.oyuncuZ });
    for (const [hid, o] of this.hayvanlar) if (o !== g && this.hayvanIc.get(hid) === id) { out.push({ x: o.x, z: o.z }, { x: o.hx, z: o.hz }); }
    return out;
  }
  private hayvanDisariCikar(hid: number, g: Gezgin & { tur: HayvanTuru }) {
    this.hayvanIc.delete(hid);
    const [x, z] = this.binaKaresi(HAYVAN_BINASI[g.tur]);
    g.x = g.hx = x; g.z = g.hz = z; g.bekle = Math.random() * 2;
    g.hiz = g.tur === "tavuk" ? 1.0 : 0.7;
    g.kar.grup.visible = true;
  }
  /**
   * 🌕 Akşam (`hayvanIceride`) kümes ve ahırın hayvanları kapının önüne yürüyüp içeri girer (çocuk çiftlikte değilse hemen);
   * içerideyken YALNIZ kendi odasında görünür ve küçük alanda yavaşça gezinir (`hayvanHedeflenir`). Sabah dışarı çıkar.
   * Kaçak hayvan dışarıda kalır; kartlı hayvan soru bitene dek bekler. Döner: bu karede hayvanı bu işlev yürüttü mü.
   */
  private hayvanGeceKare(hid: number, g: Gezgin & { tur: HayvanTuru }, dt: number, d: Pick<CiftlikDurum, "saat" | "binalar">, kacak: boolean, kartli: boolean): boolean {
    const tur = HAYVAN_BINASI[g.tur], oda = binaOdasi(tur);
    // İçeri girip girmeyeceği saf kuraldan (`hayvanIcerGirer`; bekçi aynı işlevi sınar); kapı önü `binalarEsitle`den.
    const p = this.binaKapiNok.get(tur);
    const ic = this.hayvanIc.get(hid);
    if (!oda || !p || kacak || !hayvanIcerGirer(d, g.tur)) {
      if (ic) this.hayvanDisariCikar(hid, g);
      g.kar.grup.visible = true;
      return false;
    }
    if (!ic) {
      if (kartli) return false;
      const ciftlikte = this.ciftlikte;
      if (!ciftlikte || Math.hypot(g.x - p.x, g.z - p.z) < 0.35) {
        if (ciftlikte) this.parcacik("parilti", p.x, ZEMIN_Y + 0.5, p.z, 6);
        this.hayvanIc.set(hid, oda);
        // Çocuk o odadaysa (gece odadayken başladı) hayvan odanın boş bir karesine konur: hepsi aynı anda girip kapıda,
        // çocuğun içinde üst üste belirmesin (`odaBosKareSec`). Değilse oda kurulunca yerine dağılır.
        const burada = hayvanHedeflenir(oda, this.binaOdasindaMi());
        if (burada) this.hayvanOdayaKoy(g);
        else { const gi = odaGirisi(BINA_ODALARI[oda]); g.x = g.hx = MUZE.x0 + gi.x; g.z = g.hz = MUZE.z0 + gi.z - 0.4; g.bekle = 0.5; }
        g.kar.grup.visible = burada;
        return true;
      }
      if (this.sinemaDurgun) gezinmeKilidi(g);
      else { g.hx = p.x; g.hz = p.z; g.bekle = 0; }
      this.gezdir(g, dt, this.gecilirKare, p.hedef);
      g.kar.grup.visible = true;
      return true;
    }
    const burada = hayvanHedeflenir(ic, this.binaOdasindaMi());
    g.kar.grup.visible = burada;
    if (!burada) return true;
    g.hiz = (g.tur === "tavuk" ? 1.0 : 0.7) * 0.6;
    if (this.sinemaDurgun) gezinmeKilidi(g);
    // Hedef seçimi `odaGezenHedefi`nde (öteki hayvanlardan uzak kare, `odaBosKareSec`); gezdir onu yalnız gerekince çağırır.
    this.odaGezen = g;
    this.gezdir(g, dt, this.odaKaresiMi, this.odaGezenHedefi);
    this.odaGezen = null;
    return true;
  }
  /** 🥚 Kümeste hazır yumurta yuva rafında da görünür; 🏮 fener gece parlar. */
  private binaOdasiKare(d: CiftlikDurum, gece: number) {
    const id = this.binaOdasindaMi();
    if (!id) return;
    if (this.yuvaYumurtalari.length) {
      let n = 0;
      for (const h of d.hayvanlar) if (h.tur === "tavuk" && h.urunHazir && this.hayvanIc.get(h.id) === id) n++;
      this.yuvaYumurtalari.forEach((m, i) => { m.visible = i < n; });
    }
    const hale = 1.4 + Math.sin(this.zaman * 6.5) * 0.08 + Math.sin(this.zaman * 17) * 0.04;
    for (const sp of this.odaFenerHaleleri) { sp.visible = gece > 0.02; sp.scale.set(hale, hale, 1); }
  }

  /** Ev sahibi odasında durur, çocuk yaklaşınca ona döner; şömine ve ocak ateşleri titreşir. */
  /** İç mekânın ev sahibi şu an evinde mi (Marangoz Usta iş gününde gündüz çiftlikte çalışır). */
  icKisiEvdeMi(id: string) { return !(id === "k_marangoz" && this.marangozCiftlikte); }
  private icKisiKare(dt: number) {
    const im = this.icMekandaMi() && this.icId && !binaIcIdMi(this.icId) ? IC_MEKANLAR[this.icId] : null;
    if (im && !this.icKisiler.has(im.kisi)) this.icKisiler.set(im.kisi, this.kisiOlustur(im.kisi));
    for (const [id, kar] of this.icKisiler) {
      // 🪚 Marangoz Usta iş gününde gündüz çiftlikte: evi boş (`icKisiEvdeMi`).
      const burada = !!im && im.kisi === id && this.icKisiEvdeMi(id);
      kar.grup.visible = burada;
      if (!burada || !im) continue;
      const wx = MUZE.x0 + im.kisiYeri.x, wz = MUZE.z0 + im.kisiYeri.z;
      kar.grup.position.set(wx, ZEMIN_Y, wz);
      const yakin = Math.hypot(this.oyuncuX - wx, this.oyuncuZ - wz) < 5;
      let fark = (yakin ? Math.atan2(this.oyuncuX - wx, this.oyuncuZ - wz) : 0) - kar.grup.rotation.y;
      fark = Math.atan2(Math.sin(fark), Math.cos(fark));
      kar.grup.rotation.y += fark * (1 - Math.exp(-dt * 7));
      this.karakterAnim(kar, dt, 0, -1);
    }
    if (im || this.binaOdasindaMi()) this.icAtesler.forEach((a, i) => { const s = 1 + Math.sin(this.zaman * 9 + i * 1.7) * 0.16 + Math.sin(this.zaman * 23 + i) * 0.07; a.scale.set(1 + (s - 1) * 0.4, s, 1); });
  }
  hamamdaMi() { return this.muzede && this.muzeTur === "hamam"; }
  hamamYerel() { return { x: this.oyuncuX - MUZE.x0, z: this.oyuncuZ - MUZE.z0 }; }
  hamamHavuzda() { return this.hamamdaMi() && hamamHavuzdaMi(this.oyuncuX - MUZE.x0, this.oyuncuZ - MUZE.z0); }
  /** Havuz kordonu (duş alınana dek görünür). */
  private hamamKordon?: THREE.Group;
  hamamAdimAyarla(a: HamamAdim) { this.hamamAdim = a; if (this.hamamKordon) this.hamamKordon.visible = a < 2; }
  hamamaGir() {
    if (this.binis) this.atBin(false);
    this.oturuyor = false;
    if (this.koyde) { this.koyde = false; if (this.koyGrup) this.koyGrup.visible = false; }
    this.icerde = false;
    this.muzede = true;
    this.muzeTur = "hamam";
    this.hamamKur();
    this.hamamAdimAyarla(0);
    this.oyuncuX = MUZE.x0 + HAMAM.giris + 0.5;
    this.oyuncuZ = MUZE.z0 + HAMAM.der - 0.6;
    this.yon = Math.PI;
    this.kamIlk = true;
    if (this.okyanus) this.okyanus.visible = false;
    if (this.magaraIsik) this.magaraIsik.visible = true;
  }
  private hamamKur() {
    const eski = this.muzeGrup;
    if (eski) {
      this.scene.remove(eski);
      eski.traverse((o) => {
        if (o instanceof THREE.Sprite) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !_kutuGeoMu(m.geometry)) m.geometry.dispose();
        const mat = m.material as THREE.Material | undefined;
        if (mat && mat !== this.opakMat && mat !== this.kesikMat) { (mat as THREE.MeshBasicMaterial).map?.dispose(); mat.dispose(); }
      });
    }
    const G = new THREE.Group();
    G.position.set(MUZE.x0, ZEMIN_Y, MUZE.z0);
    const { gen, der } = HAMAM;
    const P = HAMAM_HAVUZ, orta = HAMAM.giris + 0.5;
    const duz = (renk: string | number) => new THREE.MeshLambertMaterial({ color: renk });
    const kutu = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: THREE.Material, ust: THREE.Object3D = G) => {
      const k = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
      k.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      ust.add(k);
      return k;
    };
    const MERMER = duz("#f1ebe0"), TURKUAZ = duz("#3aa7a3"), KOYU_T = duz("#1f6f73"), AHSAP = duz("#8a5a36"), KOYU_AHSAP = duz("#4a2f22"), ALTIN = duz("#d9a441"), KREM = duz("#efe2c8"), GRI = duz("#9aa3a8");
    // ---- ZEMİN: sıcak taş karolar; havuzun yeri DELİK (su gerçekten aşağıda dursun) ----
    {
      const PX = 64, c = document.createElement("canvas");
      c.width = gen * PX; c.height = der * PX;
      const g = c.getContext("2d");
      if (g) {
        const K = PX / 2;
        for (let z = 0; z < der * 2; z++) for (let x = 0; x < gen * 2; x++) {
          g.fillStyle = (x + z) % 2 ? "#e8d3b0" : "#f3e4c8";
          g.fillRect(x * K, z * K, K, K);
          g.strokeStyle = "rgba(150,115,70,0.3)"; g.lineWidth = 1; g.strokeRect(x * K + 0.5, z * K + 0.5, K - 1, K - 1);
        }
        // havuzun çevresinde turkuaz mozaik şerit
        g.strokeStyle = "#2f8f8c"; g.lineWidth = PX * 0.3;
        g.strokeRect((P.x0 - 0.45) * PX, (P.z0 - 0.45) * PX, (P.x1 - P.x0 + 0.9) * PX, (P.z1 - P.z0 + 0.9) * PX);
        g.strokeStyle = "#e3b655"; g.lineWidth = 3;
        g.strokeRect((P.x0 - 0.62) * PX, (P.z0 - 0.62) * PX, (P.x1 - P.x0 + 1.24) * PX, (P.z1 - P.z0 + 1.24) * PX);
        // girişten havuza uzanan hasır yolluk
        g.fillStyle = "#c98e4b"; g.fillRect((orta - 0.8) * PX, (P.z1 + 0.9) * PX, 1.6 * PX, c.height);
        g.strokeStyle = "rgba(120,70,30,0.5)"; g.lineWidth = 2;
        for (let y = (P.z1 + 0.9) * PX; y < c.height; y += 10) { g.beginPath(); g.moveTo((orta - 0.8) * PX, y); g.lineTo((orta + 0.8) * PX, y); g.stroke(); }
        // duşların altı: ıslak, koyu karo
        g.fillStyle = "rgba(60,130,140,0.35)"; g.fillRect(11.7 * PX, HAMAM_DUSLAR.z0 * PX, (gen - 11.7) * PX, (HAMAM_DUSLAR.z1 - HAMAM_DUSLAR.z0) * PX);
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / gen, 1 / der); t.offset.set(0, 1);
      // Şekil XY düzleminde (y = −z); −90° döndürülünce z = −y olur.
      const sekil = new THREE.Shape();
      sekil.moveTo(0, 0); sekil.lineTo(gen, 0); sekil.lineTo(gen, -der); sekil.lineTo(0, -der); sekil.closePath();
      const delik = new THREE.Path();
      delik.moveTo(P.x0, -P.z0); delik.lineTo(P.x0, -P.z1); delik.lineTo(P.x1, -P.z1); delik.lineTo(P.x1, -P.z0); delik.closePath();
      sekil.holes.push(delik);
      const zemin = new THREE.Mesh(new THREE.ShapeGeometry(sekil), new THREE.MeshBasicMaterial({ map: t }));
      zemin.rotation.x = -Math.PI / 2;
      zemin.position.y = 0.002;
      G.add(zemin);
    }
    // ---- GÖMME HAVUZ: turkuaz çiniden tekne, içinde su; güney kenarın ortasında basamaklar ----
    const DERIN = -0.75;
    kutu(P.x0, DERIN - 0.1, P.z0, P.x1, DERIN, P.z1, TURKUAZ);
    kutu(P.x0 - 0.1, DERIN, P.z0 - 0.1, P.x0, 0, P.z1 + 0.1, KOYU_T);
    kutu(P.x1, DERIN, P.z0 - 0.1, P.x1 + 0.1, 0, P.z1 + 0.1, KOYU_T);
    kutu(P.x0, DERIN, P.z0 - 0.1, P.x1, 0, P.z0, KOYU_T);
    kutu(P.x0, DERIN, P.z1, HAMAM_BASAMAK.x0, 0, P.z1 + 0.1, KOYU_T);
    kutu(HAMAM_BASAMAK.x1, DERIN, P.z1, P.x1, 0, P.z1 + 0.1, KOYU_T);
    for (let b = 0; b < 3; b++) kutu(HAMAM_BASAMAK.x0, DERIN, P.z1 - 0.3 * (b + 1), HAMAM_BASAMAK.x1, DERIN + 0.5 - b * 0.17, P.z1 - 0.3 * b, MERMER);
    const su = new THREE.Mesh(new THREE.PlaneGeometry(P.x1 - P.x0, P.z1 - P.z0), new THREE.MeshBasicMaterial({ color: 0x7fe3e6, transparent: true, opacity: 0.62, depthWrite: false }));
    su.rotation.x = -Math.PI / 2; su.position.set((P.x0 + P.x1) / 2, -0.16, (P.z0 + P.z1) / 2);
    G.add(su);
    // mermer kenar (basamakların önü açık) ve dört köşede sütun
    kutu(P.x0 - 0.32, 0, P.z0 - 0.32, P.x1 + 0.32, 0.14, P.z0, MERMER);
    kutu(P.x0 - 0.32, 0, P.z0, P.x0, 0.14, P.z1 + 0.32, MERMER);
    kutu(P.x1, 0, P.z0, P.x1 + 0.32, 0.14, P.z1 + 0.32, MERMER);
    kutu(P.x0, 0, P.z1, HAMAM_BASAMAK.x0, 0.14, P.z1 + 0.32, MERMER);
    kutu(HAMAM_BASAMAK.x1, 0, P.z1, P.x1, 0.14, P.z1 + 0.32, MERMER);
    const YUK = 3.4, sutunGeo = new THREE.CylinderGeometry(0.17, 0.2, YUK - 0.5, 12);
    for (const [sx, sz] of [[P.x0 - 0.5, P.z0 - 0.45], [P.x1 + 0.5, P.z0 - 0.45], [P.x0 - 0.5, P.z1 + 0.5], [P.x1 + 0.5, P.z1 + 0.5]]) {
      kutu(sx - 0.26, 0, sz - 0.26, sx + 0.26, 0.2, sz + 0.26, MERMER);
      const gv = new THREE.Mesh(sutunGeo, MERMER); gv.position.set(sx, 0.2 + (YUK - 0.5) / 2, sz); G.add(gv);
      kutu(sx - 0.28, YUK - 0.3, sz - 0.28, sx + 0.28, YUK - 0.14, sz + 0.28, ALTIN);
    }
    // buhar: suyun üstünde yumuşak beyaz bulutlar
    for (let b = 0; b < 7; b++) {
      const bu = new THREE.Mesh(new THREE.SphereGeometry(0.42 + (b % 3) * 0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false }));
      bu.position.set(P.x0 + 0.9 + b * 1.15, 0.5 + (b % 2) * 0.45, P.z0 + 0.8 + ((b * 7) % 5) * 0.5);
      G.add(bu);
    }
    // ---- KORDON: duş alınana dek basamakların önünü kapatan iki direk ve ip ----
    {
      const K = new THREE.Group();
      const direkGeo = new THREE.CylinderGeometry(0.045, 0.06, 0.72, 8);
      for (const kx of [HAMAM_BASAMAK.x0 - 0.1, HAMAM_BASAMAK.x1 + 0.1]) {
        const dr = new THREE.Mesh(direkGeo, ALTIN); dr.position.set(kx, 0.36, P.z1 + 0.5); K.add(dr);
        const tp = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), ALTIN); tp.position.set(kx, 0.76, P.z1 + 0.5); K.add(tp);
      }
      kutu(HAMAM_BASAMAK.x0 - 0.1, 0.55, P.z1 + 0.47, HAMAM_BASAMAK.x1 + 0.1, 0.62, P.z1 + 0.53, duz("#8e1b2e"), K);
      G.add(K);
      this.hamamKordon = K;
    }
    // ---- DUVARLAR: altı turkuaz çini, üstü krem sıva, altın şerit ----
    kutu(-0.4, 0, -0.4, gen + 0.4, YUK, 0, KREM);
    kutu(-0.4, 0, -0.02, gen + 0.4, 1.3, 0.05, TURKUAZ);
    kutu(-0.4, 1.3, -0.02, gen + 0.4, 1.38, 0.08, ALTIN);
    for (const [x0, x1] of [[-0.4, 0], [gen, gen + 0.4]] as const) {
      kutu(x0, 0, 0, x1, YUK, der, KREM);
      kutu(x0 - 0.03, 0, 0, x1 + 0.03, 1.3, der, TURKUAZ);
      kutu(x0 - 0.05, 1.3, 0, x1 + 0.05, 1.38, der, ALTIN);
    }
    kutu(-0.4, 0, der, orta - 1.0, 0.4, der + 0.3, MERMER);
    kutu(orta + 1.0, 0, der, gen + 0.4, 0.4, der + 0.3, MERMER);
    // arka duvarda üç kemerli niş (içinde sıcak ışık)
    for (const nx of [gen / 2 - 3.4, gen / 2, gen / 2 + 3.4]) {
      const c = document.createElement("canvas"); c.width = 128; c.height = 200;
      const g = c.getContext("2d");
      if (g) {
        g.fillStyle = "#efe2c8"; g.fillRect(0, 0, 128, 200);
        const gr = g.createLinearGradient(0, 0, 0, 200);
        gr.addColorStop(0, "#ffe7a8"); gr.addColorStop(1, "#f3b96a");
        g.fillStyle = gr; g.beginPath(); g.moveTo(14, 200); g.lineTo(14, 66); g.arc(64, 66, 50, Math.PI, 0); g.lineTo(114, 200); g.closePath(); g.fill();
        g.strokeStyle = "#2f8f8c"; g.lineWidth = 8; g.stroke();
      }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const nis = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9), new THREE.MeshBasicMaterial({ map: t }));
      nis.position.set(nx, 2.38, 0.012); G.add(nis);
    }
    // ---- SOYUNMA KABİNLERİ (batı): ahşap bölmeler, renkli perdeler, üstünde askılık ----
    {
      const A = HAMAM_KABINLER, boy = (A.z1 - A.z0) / 3;
      kutu(A.x0, 0, A.z0, A.x1 - 0.1, 2.1, A.z0 + 0.08, KOYU_AHSAP);
      for (let k = 0; k < 3; k++) {
        const z0 = A.z0 + k * boy;
        kutu(A.x0, 0, z0 + boy - 0.08, A.x1 - 0.1, 2.1, z0 + boy, KOYU_AHSAP);
        kutu(A.x0, 2.1, z0, A.x1, 2.2, z0 + boy, AHSAP);
        kutu(A.x1 - 0.12, 0.25, z0 + 0.14, A.x1 - 0.06, 1.95, z0 + boy - 0.14, duz(["#e2574c", "#f2b134", "#3d8fd1"][k]));
        kutu(A.x1 - 0.14, 1.95, z0 + 0.08, A.x1 - 0.02, 2.02, z0 + boy - 0.08, ALTIN);
        kutu(A.x0 + 0.1, 0.3, z0 + 0.2, A.x0 + 0.6, 0.42, z0 + boy - 0.2, AHSAP);
      }
      kutu(A.x0, 0, A.z0, A.x0 + 0.08, 2.1, A.z1, KOYU_AHSAP);
    }
    // ---- DUŞLAR (doğu): çinili duvar, üç duş başlığı, akan su ----
    {
      const A = HAMAM_DUSLAR, boy = (A.z1 - A.z0) / 3;
      kutu(A.x0, 0, A.z0, A.x1, 2.5, A.z1, TURKUAZ);
      kutu(A.x0 - 0.03, 2.5, A.z0 - 0.03, A.x1, 2.58, A.z1 + 0.03, ALTIN);
      for (let k = 0; k < 3; k++) {
        const zc = A.z0 + (k + 0.5) * boy;
        const boru = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 6), GRI);
        boru.rotation.z = Math.PI / 2; boru.position.set(A.x0 - 0.3, 2.1, zc); G.add(boru);
        const baslik = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.1, 10), GRI);
        baslik.position.set(A.x0 - 0.6, 2.04, zc); G.add(baslik);
        for (const [dx, dz] of [[0, 0], [-0.07, 0.06], [0.06, -0.06]] as const) {
          const akan = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.95, 0.025), new THREE.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: 0.55, depthWrite: false }));
          akan.position.set(A.x0 - 0.6 + dx, 1.0, zc + dz); G.add(akan);
        }
        if (k > 0) kutu(A.x0 - 0.95, 0, A.z0 + k * boy - 0.04, A.x0, 1.7, A.z0 + k * boy + 0.04, MERMER);
      }
    }
    // ---- HAVLU RAFI ve bank (girişin iki yanı) ----
    for (const [rx, sgn] of [[orta - 3.2, 1], [orta + 2.2, -1]] as const) {
      kutu(rx, 0.3, der - 0.9, rx + 1.0, 0.4, der - 0.35, AHSAP);
      for (const bx of [rx + 0.05, rx + 0.85]) kutu(bx, 0, der - 0.85, bx + 0.1, 0.3, der - 0.4, KOYU_AHSAP);
      ["#ffffff", "#f7c6d0", "#bfe3ff"].forEach((renk, k) => {
        const havlu = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 10), duz(renk));
        havlu.rotation.x = Math.PI / 2; havlu.position.set(rx + 0.22 + k * 0.28, 0.51, der - 0.62 + sgn * 0); G.add(havlu);
      });
    }
    G.visible = this.muzede;
    this.scene.add(G);
    this.muzeGrup = G;
  }
  /** Güney eşiğinden çıkan eve, kapının önüne döner. */
  muzedenCiktiMi() { return this.muzede && odadanCiktiMi(this.odaNesnesi() ?? MUZE, this.oyuncuZ - MUZE.z0); }
  muzedenCik() {
    if (!this.muzede) return;
    this.muzede = false;
    if (this.muzeGrup) this.muzeGrup.visible = false;
    if (this.magaraIsik) this.magaraIsik.visible = false;
    if (this.muzeTur === "hamam") { this.muzeTur = "muze"; this.hamamAdim = 0; this.koyeGir("hamam"); return; }
    if (this.muzeTur === "ic") {
      // Köy binasından çıkış: kapısının önüne, sokağa dönük.
      const id = this.icId;
      this.muzeTur = "muze"; this.icId = null;
      if (binaIcIdMi(id)) {
        // 🐔 Çiftlik binasından çıkış: köye değil, çiftlikte o binanın kapısının önüne, çiftliğe dönük (`binaOdaCikisi`).
        this.binaOdaV = null; this.yuvaYumurtalari = []; this.odaFenerHaleleri = [];
        if (this.okyanus) this.okyanus.visible = true;
        const c = binaOdaCikisi(this.binalar, id) ?? { x: NOKTALAR.kapi.x + 0.5, z: NOKTALAR.kapi.z + 1.6, yon: 0 };
        this.oyuncuX = c.x; this.oyuncuZ = c.z; this.yon = c.yon;
        this.kamIlk = true;
        return;
      }
      this.koyeGir();
      if (id) { const k = icKapisi(id); this.oyuncuX = KOY.x0 + k.x; this.oyuncuZ = KOY.z0 + k.z; this.yon = k.yon; }
      return;
    }
    if (this.muzeGeri === "koy") { this.muzeGeri = "ev"; this.koyeGir("muze"); return; }
    this.icerde = true;
    if (this.evGrup) this.evGrup.visible = true;
    this.oyuncuX = EV_ICI.x0 + 8.2; this.oyuncuZ = EV_ICI.z0 + 1.6; this.yon = -Math.PI / 2;
    this.kamIlk = true;
  }
  /** Salonda bağış masasına bakıyor mu (yerel koordinatla). */
  muzeMasaOnunde(): boolean {
    if (!this.muzede || this.muzeTur !== "muze") return false;
    const ux = this.oyuncuX - MUZE.x0 + Math.sin(this.yon) * 0.8, uz = this.oyuncuZ - MUZE.z0 + Math.cos(this.yon) * 0.8;
    return ux > MUZE_MASA.x - 0.7 && ux < MUZE_MASA.x + 1.7 && uz > MUZE_MASA.z - 0.3 && uz < MUZE_MASA.z + 1.3;
  }
  korudanCik() {
    if (!this.korude) return;
    this.korude = false;
    for (const b of this.koruBocekler) { this.scene.remove(b.s); this.scene.remove(b.c); }
    this.koruBocekler = [];
    if (this.koruGrup) this.koruGrup.visible = false;
    if (this.magaraIsik) this.magaraIsik.visible = false;
    if (this.okyanus) this.okyanus.visible = true;
  }
  /** Ateşböceğinin şu anki dünya konumu (süzülür). */
  koruBocekKonumu(i: number) {
    const b = this.koruV?.bocekler[i];
    if (!b) return null;
    const t = this.zaman * 0.7 + b.faz;
    return { x: KORU.x0 + b.x + Math.cos(t) * 0.35, z: KORU.z0 + b.z + Math.sin(t * 1.3) * 0.3, y: 0.7 + Math.sin(t * 2.1) * 0.25 };
  }
  koruBocekleri() { return this.koruBocekler.map((b) => b.i); }
  koruBocekAl(i: number) {
    const b = this.koruBocekler.find((x) => x.i === i);
    if (!b) return;
    const p = this.koruBocekKonumu(i);
    if (p) this.parcacik("parilti", p.x, ZEMIN_Y + p.y, p.z, 14);
    this.scene.remove(b.s); this.scene.remove(b.c);
    this.koruBocekler = this.koruBocekler.filter((x) => x !== b);
  }
  private koruKare() {
    // Alacakaranlık: mavi gök, kısık güneş; ateşböcekleri ve pınar kendi ışığıyla.
    const gok = this.koruGok;
    this.scene.background = gok;
    (this.scene.fog as THREE.Fog).color.copy(gok);
    this.ortamIsik.color.set(0x9fb4e8); this.ortamIsik.intensity = 1.15;
    this.gunesIsik.color.set(0xc8d4ff); this.gunesIsik.intensity = 0.45;
    this.gunesIsik.position.set(this.oyuncuX - 3, ZEMIN_Y + 12, this.oyuncuZ + 5);
    this.gunesIsik.target.position.set(this.oyuncuX, ZEMIN_Y, this.oyuncuZ);
    if (this.magaraIsik) this.magaraIsik.position.set(this.oyuncuX, ZEMIN_Y + 1.6, this.oyuncuZ + 0.3);
    for (const b of this.koruBocekler) {
      const p = this.koruBocekKonumu(b.i);
      if (!p) continue;
      const parla = 0.65 + Math.sin(this.zaman * 3 + b.i) * 0.35;
      b.s.position.set(p.x, ZEMIN_Y + p.y, p.z);
      b.s.scale.set(0.9 * parla, 0.9 * parla, 1);
      b.c.position.copy(b.s.position);
    }
  }
  private koruGok = new THREE.Color(0x1d2b52);

  /** 🏮 Bahçe fenerleri (Atölye): yol boyunca direkler; geceleri başları parlar. */
  bahceFenerleriAyarla(var_: boolean) {
    if (!var_ || this.bahceFenerGrup) return;
    const G = new THREE.Group();
    const opak = new Tampon();
    for (const [x, z] of BAHCE_FENER_YERLERI) {
      kutuEkle(opak, this.atlas, "kutuk_yan", x - 0.06, ZEMIN_Y, z - 0.06, x + 0.06, ZEMIN_Y + 1.5, z + 0.06);
      kutuEkle(opak, this.atlas, "ev_sari", x - 0.15, ZEMIN_Y + 1.5, z - 0.15, x + 0.15, ZEMIN_Y + 1.8, z + 0.15);
      const s = new THREE.Sprite(this.parlak());
      s.position.set(x, ZEMIN_Y + 1.65, z); s.scale.set(1.8, 1.8, 1);
      s.userData.bahceFener = true;
      G.add(s);
    }
    G.add(new THREE.Mesh(opak.geometri(), this.opakMat));
    this.scene.add(G);
    this.bahceFenerGrup = G;
  }

  // ---- Taş Bahçesi (Paket L) ------------------------------------------------------------
  private bulmacaNoktaGecer(x: number, z: number): boolean {
    const o = this.bulmacaOdaV;
    if (!o) return false;
    const fx = Math.floor(x), fz = Math.floor(z);
    if (fz >= o.der - 1) return fx === o.bas.x && z < o.der + 0.8;                       // güney girişi
    if (fz <= 0) return this.bulmacaKapi && fx === o.kapi.x && z > -1.2;                 // açık kuzey kapısı
    return odaZeminMi(o, fx, fz) && !tasVarMi(this.bulmacaTas, fx, fz);
  }
  private bulmacaGovdeGecer(x: number, z: number, r: number) {
    return this.bulmacaNoktaGecer(x - r, z - r) && this.bulmacaNoktaGecer(x + r, z - r) && this.bulmacaNoktaGecer(x - r, z + r) && this.bulmacaNoktaGecer(x + r, z + r);
  }
  bulmacaYerel() { return { x: this.oyuncuX - BULMACA.x0, z: this.oyuncuZ - BULMACA.z0 }; }
  bulmacadanCiktiMi() { return this.bulmacada && !!this.bulmacaOdaV && this.oyuncuZ - BULMACA.z0 > this.bulmacaOdaV.der + 0.35; }
  bulmacaKapidanGectiMi() { return this.bulmacada && this.bulmacaKapi && this.oyuncuZ - BULMACA.z0 < -0.5; }
  bulmacaTaslari() { return this.bulmacaTas.map((t) => ({ x: t.x, z: t.z })); }
  bulmacaOda() { return this.bulmacaOdaV; }
  /** Odanın sabit örgüsü: çim zemin, alçak taş duvarlar (kamera güneyden bakar), çiçek tablaları, kapı. */
  private bulmacaOdaKur() {
    const o = this.bulmacaOdaV;
    if (!o) return;
    const eski = this.bulmacaGrup;
    if (eski) {
      this.scene.remove(eski);
      eski.traverse((x) => {
        const m = x as THREE.Mesh;
        if (m.geometry && !(m as unknown as THREE.Sprite).isSprite) m.geometry.dispose();
        const mat = m.material as THREE.Material | undefined;
        if (mat && mat !== this.opakMat && mat !== this.kesikMat && mat !== this.bitkiMat && mat !== this.urunMat && mat !== this.parlakMat) mat.dispose();
      });
    }
    const G = new THREE.Group();
    G.position.set(BULMACA.x0, ZEMIN_Y, BULMACA.z0);
    const opak = new Tampon(), kesik = new Tampon();
    const M = new ModelDunyasi();
    const ms = this.mevsim;
    const cimen = (yon: number) => yuzDokuAdi(BL.CIMEN, yon, ms);
    const yaprak = (yon: number) => yuzDokuAdi(BL.YAPRAK, yon, ms);
    for (let z = -4; z < o.der + 4; z++) for (let x = -5; x < o.gen + 5; x++) {
      const ic = x >= 0 && z >= 0 && x < o.gen && z < o.der;
      const f = Math.sin(x * 12.99 + z * 78.23) * 437.5, fr = f - Math.floor(f);
      const giris = z >= o.der - 1 && x === o.bas.x;
      const kapi = z <= 0 && x === o.kapi.x;
      kutuEkle(opak, this.atlas, giris || kapi ? "yol" : cimen, x, -1, z, x + 1, 0, z + 1);
      if (ic && o.duvar[z * o.gen + x] && !giris && !kapi) {
        // Güney sırası ALÇAK: yüksek duvar alt sıradaki taşları kameradan saklardı.
        const h = z === o.der - 1 ? 0.45 : 1.25;
        // ⚠️ Duvarda yosun YOK: yalnız itilebilir taşlar yosunlu (ilk sürümde ikisi karışıyordu).
        kutuEkle(opak, this.atlas, "tas", x, 0, z, x + 1, h, z + 1);
      } else if (!ic && z < o.der && (fr > 0.35 || z < 0)) {
        kutuEkle(opak, this.atlas, "kutuk_yan", x + 0.4, 0, z + 0.4, x + 0.6, 1.6 + fr, z + 0.6);
        kutuEkle(kesik, this.atlas, yaprak, x - 0.2, 1.4 + fr, z - 0.2, x + 1.2, 2.8 + fr, z + 1.2);
      } else if (!ic && fr > 0.85) M.koy(digerSablon("cicekK"), x + 0.5, 0, z + 0.5, fr * 6, 1.2, 0);
    }
    // Çiçek tablaları: yassı taş halka + ortada çiçek (taş gelince ezilmez, üstünde durur).
    for (const p of o.tablalar) {
      kutuEkle(opak, this.atlas, "tas", p.x + 0.06, 0, p.z + 0.06, p.x + 0.94, 0.06, p.z + 0.94);
      kutuEkle(kesik, this.atlas, cimen, p.x + 0.18, 0.06, p.z + 0.18, p.x + 0.82, 0.1, p.z + 0.82);
      M.koy(digerSablon("cicekK"), p.x + 0.5, 0.08, p.z + 0.5, p.x, 1.3, 0);
    }
    // 🌸 Boş tablanın üstünde yumuşak nabız gibi bir ışık (kullanıcı, 25 Kasım 2026: *"em üstteki çiçek gözükmüyordu, zor
    // buldum"*): küçük çiçek duvarın dibinde kayboluyordu. Taş gelince söner (`bulmacaKare`).
    this.bulmacaTablaIsik = o.tablalar.map((p) => {
      const sp = new THREE.Sprite(this.parlak());
      sp.position.set(p.x + 0.5, 0.55, p.z + 0.5); sp.scale.set(1.1, 1.1, 1);
      G.add(sp);
      return { x: p.x, z: p.z, s: sp };
    });
    // Kapı: iki direk; kapalıyken çit kanatları.
    const K = o.kapi;
    kutuEkle(opak, this.atlas, "kutuk_yan", K.x - 0.05, 0, K.z + 0.4, K.x + 0.12, 1.7, K.z + 0.6);
    kutuEkle(opak, this.atlas, "kutuk_yan", K.x + 0.88, 0, K.z + 0.4, K.x + 1.05, 1.7, K.z + 0.6);
    if (!this.bulmacaKapi) {
      for (const y of [0.35, 0.75, 1.15]) kutuEkle(opak, this.atlas, "cit", K.x, y, K.z + 0.45, K.x + 1, y + 0.12, K.z + 0.55);
    } else {
      const s = new THREE.Sprite(this.parlak());
      s.position.set(K.x + 0.5, 1.5, K.z + 0.3); s.scale.set(1.3, 1.3, 1);
      G.add(s);
    }
    G.add(new THREE.Mesh(opak.geometri(), this.opakMat), new THREE.Mesh(kesik.geometri(), this.kesikMat));
    G.add(new THREE.Mesh(M.bitkiGeo(), this.bitkiMat), new THREE.Mesh(M.urunGeo(), this.urunMat));
    this.scene.add(G);
    this.bulmacaGrup = G;
  }
  private tasMeshKur(): THREE.Mesh {
    // İtilecek taş AÇIK RENK kumtaşı: gri duvardan da çimenden de bir bakışta ayrılır. ⚠️ Eski hâli gri kayanın üstünde
    // çimen dokulu şapkaydı; kamera yukarıdan baktığı için görünen yüz çimenle aynıydı ve itilecek taş yerde
    // kayboluyordu (gözle denetim, 22 Aralık 2026). Üstündeki küçük basamak "itilir taş" siluetini verir.
    const t = new Tampon();
    kutuEkle(t, this.atlas, "kum", -0.42, 0, -0.42, 0.42, 0.72, 0.42);
    kutuEkle(t, this.atlas, "kum", -0.3, 0.72, -0.3, 0.3, 0.86, 0.3);
    return new THREE.Mesh(t.geometri(), this.opakMat);
  }
  /** Odaya gir (baştan kurar: ↺ da bunu çağırır). */
  bulmacayaGir(o: Oda) {
    if (this.binis) this.atBin(false);
    if (this.ormanda) {
      this.ormanda = false;
      for (const h of this.ormanHayvanlar) this.scene.remove(h.kar.grup);
      this.ormanHayvanlar = [];
      if (this.baykusKar) this.baykusKar.grup.visible = false;
      if (this.ormanGrup) this.ormanGrup.visible = false;
    }
    this.bulmacada = true;
    this.bulmacaOdaV = o;
    this.bulmacaKapi = false;
    this.bulmacaOdaKur();
    for (const t of this.bulmacaTas) { this.scene.remove(t.m); t.m.geometry.dispose(); }
    this.bulmacaTas = o.taslar.map((p) => {
      const m = this.tasMeshKur();
      m.position.set(BULMACA.x0 + p.x + 0.5, ZEMIN_Y, BULMACA.z0 + p.z + 0.5);
      this.scene.add(m);
      return { x: p.x, z: p.z, m, ax: p.x, az: p.z, t: 1 };
    });
    this.oyuncuX = BULMACA.x0 + o.bas.x + 0.5;
    this.oyuncuZ = BULMACA.z0 + o.bas.z + 0.45;
    this.yon = Math.PI;
    this.kamIlk = true;
    this.bulmacaItT = 0;
    if (this.okyanus) this.okyanus.visible = false;
  }
  bulmacadanCik() {
    if (!this.bulmacada) return;
    this.bulmacada = false;
    for (const t of this.bulmacaTas) { this.scene.remove(t.m); t.m.geometry.dispose(); }
    this.bulmacaTas = [];
    if (this.bulmacaGrup) this.bulmacaGrup.visible = false;
    if (this.okyanus) this.okyanus.visible = true;
  }
  bulmacaKapiAc() {
    if (this.bulmacaKapi || !this.bulmacaOdaV) return;
    this.bulmacaKapi = true;
    this.bulmacaOdaKur();
    const K = this.bulmacaOdaV.kapi;
    this.parcacik("konfeti", BULMACA.x0 + K.x + 0.5, ZEMIN_Y + 1.2, BULMACA.z0 + K.z + 0.5, 24);
  }
  /** (x,z)'deki taşı (dx,dz)'ye it (dokunuşla itme de bunu kullanır). Tablalar doldu mu döner. */
  bulmacaTasIt(x: number, z: number, dx: number, dz: number): { itildi: boolean; doldu: boolean } {
    const o = this.bulmacaOdaV;
    // ⚠️ Çözülen odada taşlar KİLİTLENİR: tuşu basılı tutan çocuk tabladaki taşı ikinci kez itip
    // kapının önüne yığıyordu (tarayıcıda görüldü).
    if (!o || tablalarDoluMu(o, this.bulmacaTas) || !itilebilirMi(o, this.bulmacaTas, x, z, dx, dz)) return { itildi: false, doldu: false };
    const t = this.bulmacaTas.find((s) => s.x === x && s.z === z)!;
    t.ax = t.x; t.az = t.z; t.t = 0;
    t.x += dx; t.z += dz;
    this.parcacik("toprak", BULMACA.x0 + t.x + 0.5, ZEMIN_Y + 0.2, BULMACA.z0 + t.z + 0.5, 6);
    void tasIt;
    return { itildi: true, doldu: tablalarDoluMu(o, this.bulmacaTas) };
  }
  /**
   * Yürürken itme (Zelda): taşa doğru, eksene hizalı ve ona dayalı yürümek 0.2 sn sürerse taş bir
   * kare kayar. Çapraz yürüyüş itmez (kazara itme olmasın).
   */
  bulmacaYuruIt(vx: number, vz: number, dt: number): { itildi: boolean; doldu: boolean } | null {
    const o = this.bulmacaOdaV;
    if (!o || this.bulmacaTas.some((t) => t.t < 1)) return null;
    let dx = 0, dz = 0;
    if (Math.abs(vx) > 0.3 && Math.abs(vx) > Math.abs(vz) * 1.4) dx = Math.sign(vx);
    else if (Math.abs(vz) > 0.3 && Math.abs(vz) > Math.abs(vx) * 1.4) dz = Math.sign(vz);
    if (!dx && !dz) { this.bulmacaItT = 0; return null; }
    const y = this.bulmacaYerel();
    const sx = Math.floor(y.x + dx * 0.75), sz = Math.floor(y.z + dz * 0.75);
    const hizali = dx ? Math.abs(y.z - (sz + 0.5)) < 0.38 : Math.abs(y.x - (sx + 0.5)) < 0.38;
    const yon = `${dx},${dz},${sx},${sz}`;
    if (!hizali || !tasVarMi(this.bulmacaTas, sx, sz)) { this.bulmacaItT = 0; return null; }
    if (yon !== this.bulmacaItYon) { this.bulmacaItYon = yon; this.bulmacaItT = 0; }
    this.bulmacaItT += dt;
    if (this.bulmacaItT < 0.2) return null;
    this.bulmacaItT = 0;
    return this.bulmacaTasIt(sx, sz, dx, dz);
  }
  private bulmacaKare(dt: number) {
    for (const t of this.bulmacaTas) {
      if (t.t < 1) t.t = Math.min(1, t.t + dt / 0.22);
      const k = t.t * t.t * (3 - 2 * t.t);
      t.m.position.set(BULMACA.x0 + t.ax + (t.x - t.ax) * k + 0.5, ZEMIN_Y, BULMACA.z0 + t.az + (t.z - t.az) * k + 0.5);
    }
    if (this.bulmacaGrup) this.bulmacaGrup.visible = true;
    const n = 1 + Math.sin(this.zaman * 3.2) * 0.18;
    for (const t of this.bulmacaTablaIsik) {
      t.s.visible = !this.bulmacaTas.some((s) => s.x === t.x && s.z === t.z);
      t.s.scale.set(1.1 * n, 1.1 * n, 1);
    }
  }

  // ---- Takvim olayları: tüccar arabası, doğum günü şapkası, denizanası göçü ----------------
  /** 🛒 Gezgin Tüccar'ın arabası ve kendisi (yalnız tüccar günlerinde görünür). */
  tuccarAyarla(var_: boolean) {
    if (var_ && !this.tuccarGrup) {
      const G = new THREE.Group();
      const opak = new Tampon();
      const x = TUCCAR_YERI.x, z = TUCCAR_YERI.z - 1.4;
      kutuEkle(opak, this.atlas, "kutuk_yan", x - 0.9, ZEMIN_Y + 0.35, z - 0.45, x + 0.9, ZEMIN_Y + 0.95, z + 0.45);
      for (const sx of [-0.95, 0.85]) for (const sz of [-0.55, 0.45]) kutuEkle(opak, this.atlas, "kutuk_ust", x + sx, ZEMIN_Y, z + sz, x + sx + 0.1, ZEMIN_Y + 0.55, z + sz + 0.1);
      for (const sx of [-0.85, 0.75]) kutuEkle(opak, this.atlas, "kutuk_yan", x + sx, ZEMIN_Y + 0.95, z - 0.4, x + sx + 0.08, ZEMIN_Y + 1.9, z - 0.32);
      kutuEkle(opak, this.atlas, "tente_k", x - 1.05, ZEMIN_Y + 1.9, z - 0.65, x + 1.05, ZEMIN_Y + 2.05, z + 0.55);
      G.add(new THREE.Mesh(opak.geometri(), this.opakMat));
      const M = new ModelDunyasi();
      for (const [sablon, dx] of [["saman", -0.45], ["yun", 0.1], ["bal", 0.5]] as const) M.koy(digerSablon(sablon), x + dx, ZEMIN_Y + 0.95, z, dx * 3, 1.1, 0);
      G.add(new THREE.Mesh(M.urunGeo(), this.urunMat), new THREE.Mesh(M.bitkiGeo(), this.bitkiMat));
      this.scene.add(G);
      this.tuccarGrup = G;
      // Tüccar: dükkâncının mor giysili kopyası (aynı kişi sanılmasın diye renk farklı).
      const kar = this.karakterOlustur("dukkanci");
      const mor = new THREE.Color(0x8e5cc8);
      kar.govde.traverse((o) => {
        const m = o as THREE.Mesh;
        const mat = m.material as THREE.MeshLambertMaterial | undefined;
        if (!m.isMesh || !mat || mat.map) return;
        const yeni = mat.clone(); yeni.color.lerp(mor, 0.55); m.material = yeni;
      });
      kar.grup.position.set(x + 0.2, ZEMIN_Y, z - 0.9);
      this.tuccarKar = kar;
    }
    if (this.tuccarGrup) this.tuccarGrup.visible = var_;
    if (this.tuccarKar) this.tuccarKar.grup.visible = var_;
  }
  /** 🎂 Doğum günü olan Pıtırcığın başında parti şapkası. */
  pitirSapka(id: PitirId | null) {
    for (const [pid, sapka] of this.sapkalar) if (pid !== id) { sapka.removeFromParent(); this.sapkalar.delete(pid); }
    if (!id || this.sapkalar.has(id)) return;
    const g = this.pitirler.get(id);
    if (!g) return;
    const sapka = new THREE.Group();
    const koni = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 10), new THREE.MeshLambertMaterial({ color: 0xff6fae }));
    koni.position.y = 0.18; sapka.add(koni);
    const ponpon = new THREE.Mesh(kutuGeo(0.09, 0.09, 0.09), new THREE.MeshLambertMaterial({ color: 0xffe066 }));
    ponpon.position.y = 0.38; sapka.add(ponpon);
    sapka.position.y = g.kar.boy - 0.08;
    sapka.rotation.z = 0.18;
    g.kar.govde.add(sapka);
    this.sapkalar.set(id, sapka);
  }
  /** 🪼 Denizanası Gecesi: iskelenin doğusunda ışıklı denizanaları kuzeye süzülür. */
  denizanasiAyarla(acik: boolean) {
    if (acik && !this.denizanaGrup) {
      const G = new THREE.Group();
      const kubbe = new THREE.SphereGeometry(0.26, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
      const renkler = [0xff8fd0, 0x9ad7ff, 0xc3a6ff, 0x9dffd8];
      for (let i = 0; i < 16; i++) {
        const o = new THREE.Group();
        const m = new THREE.Mesh(kubbe, new THREE.MeshBasicMaterial({ color: renkler[i % 4], transparent: true, opacity: 0.8 }));
        o.add(m);
        const s = new THREE.Sprite(this.parlak()); s.scale.set(1.3, 1.3, 1); o.add(s);
        G.add(o);
        this.denizanalari.push({ o, x: 59.6 + (i % 4) * 1.7 + (i % 3) * 0.4, z: 13 + Math.floor(i / 4) * 3.4 + (i % 2), faz: i * 0.8 });
      }
      this.scene.add(G);
      this.denizanaGrup = G;
    }
    if (this.denizanaGrup) this.denizanaGrup.visible = acik;
  }
  private takvimKare(dt: number, adada: boolean) {
    if (this.denizanaGrup?.visible) {
      this.denizanaGrup.visible = adada;
      for (const j of this.denizanalari) {
        j.z -= dt * 0.35;
        if (j.z < 8) j.z = 30;
        j.o.position.set(j.x + Math.sin(this.zaman * 0.6 + j.faz) * 0.4, ZEMIN_Y - 0.25 + Math.sin(this.zaman * 1.4 + j.faz) * 0.12, j.z);
      }
    }
    if (this.tuccarKar?.grup.visible) {
      this.tuccarKar.grup.rotation.y = Math.atan2(this.oyuncuX - this.tuccarKar.grup.position.x, this.oyuncuZ - this.tuccarKar.grup.position.z) * 0.5;
      this.karakterAnim(this.tuccarKar, dt, 0, -1);
    }
  }

  // ---- Mercan Koyu (Paket K) ------------------------------------------------------------
  private mercanNoktaGecer(x: number, z: number): boolean {
    if (z >= MERCAN.uzun - 0.02) return x > MERCAN_CIKIS.x0 && x < MERCAN_CIKIS.x1 + 1 && z < MERCAN.uzun + 0.8;
    return mercanGecer(Math.floor(x), Math.floor(z));
  }
  private mercanGovdeGecer(x: number, z: number, r: number) {
    return this.mercanNoktaGecer(x - r, z - r) && this.mercanNoktaGecer(x + r, z - r) && this.mercanNoktaGecer(x - r, z + r) && this.mercanNoktaGecer(x + r, z + r);
  }
  mercandanCiktiMi() { return this.mercanda && this.oyuncuZ - MERCAN.z0 > MERCAN.uzun + 0.35; }
  mercanYerel() { return { x: this.oyuncuX - MERCAN.x0, z: this.oyuncuZ - MERCAN.z0 }; }
  /** Resifin örgüsü: kum, kayalar, yosunlar, mercanlar (solgun/renkli), toplanmamış çöpler. */
  mercanKur(m: MercanDurum) {
    const eski = this.mercanGrup;
    if (eski) {
      this.scene.remove(eski);
      eski.traverse((x) => {
        const o = x as THREE.Mesh;
        if (o.geometry && !(o as unknown as THREE.Sprite).isSprite && !_kutuGeoMu(o.geometry)) o.geometry.dispose();
        const mat = o.material as THREE.Material | undefined;
        if (mat && mat !== this.opakMat && mat !== this.kesikMat && mat !== this.bitkiMat && mat !== this.urunMat && mat !== this.parlakMat) mat.dispose();
      });
    }
    for (const s of this.mercanSuru) this.scene.remove(s.m);
    this.mercanSuru = [];
    const G = new THREE.Group();
    G.position.set(MERCAN.x0, ZEMIN_Y, MERCAN.z0);
    const opak = new Tampon(), kesik = new Tampon();
    const yosun = (yon: number) => yuzDokuAdi(BL.YAPRAK, yon, 1);
    const { gen, uzun } = MERCAN;
    for (let z = -4; z < uzun + 4; z++) for (let x = -5; x < gen + 5; x++) {
      const f = Math.sin(x * 12.99 + z * 78.23) * 437.5, fr = f - Math.floor(f);
      const ic = x >= 0 && z >= 0 && x < gen && z < uzun;
      const cikis = z >= uzun && x >= MERCAN_CIKIS.x0 && x <= MERCAN_CIKIS.x1;
      kutuEkle(opak, this.atlas, "kum", x, -1, z, x + 1, 0, z + 1);
      if (cikis) continue;
      if (!ic) {
        // Resifin kenarı: kaya duvarlar (güney kenarı ALÇAK — kamera o yandan bakar).
        const h = z >= uzun ? 0.4 + fr * 0.3 : 1.2 + fr * 1.4;
        kutuEkle(opak, this.atlas, "kaya", x, 0, z, x + 1, h, z + 1);
        continue;
      }
      if (fr > 0.88 && mercanGecer(x, z)) kutuEkle(kesik, this.atlas, yosun, x + 0.4, 0, z + 0.4, x + 0.6, 0.9 + fr * 0.8, z + 0.6);
      else if (fr < 0.05 && mercanGecer(x, z)) kutuEkle(opak, this.atlas, "tas", x + 0.2, 0, z + 0.2, x + 0.8, 0.25, z + 0.8);
    }
    // Mercanlar: iyileşen renkli + şakayık; solgun beyaz-gri ve kırık dallı.
    const iyiler = new Set(m.iyi);
    MERCAN_YERLERI.forEach((y, i) => {
      const iyi = iyiler.has(i);
      const ana = new THREE.MeshLambertMaterial({ color: iyi ? y.renk : 0xd8d4cc, emissive: iyi ? new THREE.Color(y.renk).multiplyScalar(0.15) : new THREE.Color(0) });
      const ikinci = new THREE.MeshLambertMaterial({ color: iyi ? new THREE.Color(y.renk).offsetHSL(0.08, 0, 0.1) : 0xb9b4aa });
      const dallar: Array<[number, number, number, number, number]> = [[0.5, 0.5, 0.3, 1.1, 0], [1.3, 0.6, 0.25, 0.9, 1], [0.9, 1.4, 0.3, 1.3, 0], [1.5, 1.5, 0.22, 0.7, 1], [0.4, 1.5, 0.2, 0.6, 1]];
      for (const [dx, dz, w, h, k] of dallar) {
        const b = new THREE.Mesh(kutuGeo(w, iyi ? h : h * 0.6, w), k ? ikinci : ana);
        b.position.set(y.x + dx, (iyi ? h : h * 0.6) / 2, y.z + dz);
        b.rotation.y = dx * 2.3;
        G.add(b);
        if (iyi) { const uc = new THREE.Mesh(kutuGeo(w * 1.5, 0.12, w * 1.5), ikinci); uc.position.set(y.x + dx, h, y.z + dz); G.add(uc); }
      }
      if (iyi) {
        // Etrafında küçük balık sürüsü (iyileşmenin canlı kanıtı).
        const bm = new THREE.MeshLambertMaterial({ color: 0xffd43b, emissive: 0x332200 });
        for (let k = 0; k < 5; k++) {
          const s = new THREE.Mesh(kutuGeo(0.18, 0.1, 0.08), bm);
          this.scene.add(s);
          this.mercanSuru.push({ m: s, yer: i, faz: k * 1.25 });
        }
      }
      // Çöpler: şişe · kutu · poşet.
      y.coplar.forEach((c, k) => {
        if (m.cop.includes(i * 3 + k)) return;
        const renk = [0x8ce99a, 0xadb5bd, 0xf1f3f5][k];
        const g = k === 0 ? new THREE.CylinderGeometry(0.1, 0.1, 0.38, 8) : k === 1 ? new THREE.CylinderGeometry(0.13, 0.13, 0.24, 8) : new THREE.BoxGeometry(0.4, 0.08, 0.3);
        const o = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: renk, transparent: k === 0, opacity: 0.85 }));
        o.position.set(c.x + 0.5, k === 2 ? 0.05 : 0.12, c.z + 0.5);
        if (k === 0) o.rotation.z = Math.PI / 2;
        G.add(o);
        const p = new THREE.Sprite(this.parlak()); p.position.set(c.x + 0.5, 0.25, c.z + 0.5); p.scale.set(0.7, 0.7, 1); G.add(p);
      });
    });
    G.add(new THREE.Mesh(opak.geometri(), this.opakMat), new THREE.Mesh(kesik.geometri(), this.kesikMat));
    G.visible = this.mercanda;
    this.scene.add(G);
    this.mercanGrup = G;
  }
  private denizCanlisiKur(id: ResifCanli): THREE.Group {
    const g = new THREE.Group();
    const mat = (c: number, e = 0, op = 1) => new THREE.MeshLambertMaterial({ color: c, emissive: e, transparent: op < 1, opacity: op });
    const goz = mat(0x1a1a1a);
    const kutu2 = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(kutuGeo(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
    if (id === "balik") { const m = mat(0xff922b); kutu2(0.22, 0.3, 0.5, m); kutu2(0.06, 0.26, 0.18, m, 0, 0, -0.32); for (const s of [-1, 1]) kutu2(0.02, 0.06, 0.06, goz, 0.11 * s, 0.05, 0.16); }
    else if (id === "yengec") { const m = mat(0xe8452c); kutu2(0.42, 0.18, 0.3, m); for (const s of [-1, 1]) { kutu2(0.12, 0.12, 0.12, m, 0.27 * s, 0.02, 0.14); kutu2(0.05, 0.1, 0.05, goz, 0.08 * s, 0.14, 0.1); } }
    else if (id === "ahtapot") { const m = mat(0xb46ad8); kutu2(0.42, 0.42, 0.42, m, 0, 0.32, 0); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; kutu2(0.08, 0.3, 0.08, m, Math.cos(a) * 0.18, 0.05, Math.sin(a) * 0.18); } for (const s of [-1, 1]) kutu2(0.07, 0.1, 0.02, goz, 0.1 * s, 0.38, 0.21); }
    else if (id === "denizanasi") { const m = mat(0xff8fd0, 0x40102a, 0.75); const kub = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), m); kub.position.y = 0.6; g.add(kub); for (let k = 0; k < 4; k++) kutu2(0.03, 0.4, 0.03, m, Math.cos(k * 1.57) * 0.12, 0.38, Math.sin(k * 1.57) * 0.12); }
    else if (id === "kaplumbaga") { kutu2(0.5, 0.18, 0.6, mat(0x37b24d), 0, 0.14, 0); kutu2(0.18, 0.14, 0.18, mat(0x8ce99a), 0, 0.12, 0.38); for (const [x, z] of [[-0.3, 0.2], [0.3, 0.2], [-0.25, -0.22], [0.25, -0.22]]) kutu2(0.18, 0.05, 0.12, mat(0x8ce99a), x, 0.08, z); }
    else { const m = mat(0x748ffc); kutu2(0.3, 0.3, 1.0, m, 0, 0.1, 0); kutu2(0.06, 0.24, 0.2, m, 0, 0.32, -0.05); kutu2(0.4, 0.05, 0.16, m, 0, 0.05, -0.55); for (const s of [-1, 1]) kutu2(0.02, 0.06, 0.06, goz, 0.15 * s, 0.16, 0.38); }
    return g;
  }
  mercanaGir(m: MercanDurum, canlilar: Array<{ id: ResifCanli; x: number; z: number; r: number; faz: number }>) {
    if (this.binis) this.atBin(false);
    this.mercanda = true;
    this.mercanKur(m);
    for (const c of this.mercanCanli) this.scene.remove(c.m);
    this.mercanCanli = canlilar.map((c) => { const g = this.denizCanlisiKur(c.id); this.scene.add(g); return { id: c.id, c, m: g }; });
    this.oyuncuX = MERCAN.x0 + (MERCAN_CIKIS.x0 + MERCAN_CIKIS.x1 + 1) / 2;
    this.oyuncuZ = MERCAN.z0 + MERCAN.uzun - 0.6;
    this.yon = Math.PI;
    this.kamIlk = true;
    if (this.okyanus) this.okyanus.visible = false;
    if (this.mercanGrup) this.mercanGrup.visible = true;
  }
  mercandanCik() {
    if (!this.mercanda) return;
    this.mercanda = false;
    for (const c of this.mercanCanli) this.scene.remove(c.m);
    this.mercanCanli = [];
    for (const s of this.mercanSuru) this.scene.remove(s.m);
    this.mercanSuru = [];
    if (this.mercanGrup) this.mercanGrup.visible = false;
    if (this.okyanus) this.okyanus.visible = true;
    // İskelenin ucuna çık (batıya, adaya bakarak).
    this.oyuncuX = 58.3; this.oyuncuZ = 20.9; this.yon = -Math.PI / 2;
    this.kamIlk = true;
  }
  /** Canlıların şu anki dünya konumu (oyun "tanıma"yı buradan ölçer). */
  mercanCanliKonumlari() {
    return this.mercanCanli.map((c) => { const p = resifKonum(c.c, this.zaman); return { id: c.id, x: MERCAN.x0 + p.x, z: MERCAN.z0 + p.z }; });
  }
  private mercanKare(dt: number) {
    const gok = this.suAltiGok;
    this.scene.background = gok;
    (this.scene.fog as THREE.Fog).color.copy(gok);
    this.ortamIsik.color.set(0xa5d8ff); this.ortamIsik.intensity = 1.5;
    this.gunesIsik.color.set(0xd0ebff); this.gunesIsik.intensity = 0.9;
    this.gunesIsik.position.set(this.oyuncuX - 3, ZEMIN_Y + 12, this.oyuncuZ + 5);
    this.gunesIsik.target.position.set(this.oyuncuX, ZEMIN_Y, this.oyuncuZ);
    const t = this.zaman;
    for (const c of this.mercanCanli) {
      const p = resifKonum(c.c, t);
      const y = c.id === "yengec" ? 0 : c.id === "denizanasi" ? 0.5 + Math.sin(t * 1.3 + c.c.faz) * 0.25 : 0.6 + Math.sin(t * 1.7 + c.c.faz) * 0.12;
      c.m.position.set(MERCAN.x0 + p.x, ZEMIN_Y + y, MERCAN.z0 + p.z);
      c.m.rotation.y = c.id === "yengec" ? p.yon + Math.PI / 2 : p.yon;
    }
    for (const s of this.mercanSuru) {
      const y = MERCAN_YERLERI[s.yer];
      const a = t * 1.4 + s.faz;
      s.m.position.set(MERCAN.x0 + y.x + 1 + Math.cos(a) * 1.5, ZEMIN_Y + 1.3 + Math.sin(a * 2) * 0.15, MERCAN.z0 + y.z + 1 + Math.sin(a) * 1.2);
      s.m.rotation.y = -a;
    }
    // Kabarcıklar: arada bir çocuğun başından yukarı.
    this.kabarcikT -= dt;
    if (this.kabarcikT <= 0) { this.kabarcikT = 0.9 + Math.random(); this.parcacik("parilti", this.oyuncuX, ZEMIN_Y + 1.6, this.oyuncuZ, 3); }
  }

  // ---- Etkinlik günü (Paket J) ----------------------------------------------------------
  /** Günün parçalarını kur (bulunanlar çizilmez; fener gecesinde YAKILANLAR yanar). */
  etkinlikAyarla(tur: EtkinlikId | null, yerler: ReadonlyArray<{ x: number; z: number }>, bulunan: readonly number[], basladi: boolean) {
    const eski = this.etkinlikGrup;
    if (eski) {
      this.scene.remove(eski);
      eski.traverse((x) => {
        const m = x as THREE.Mesh;
        // Önbellekteki kutu geometrisi PAYLAŞILIR (fiyonk, fener direği): atılmaz.
        if (m.geometry && !(m as unknown as THREE.Sprite).isSprite && !_kutuGeoMu(m.geometry)) m.geometry.dispose();
        const mat = m.material as THREE.Material | undefined;
        if (mat && mat !== this.opakMat && mat !== this.parlakMat) mat.dispose();
      });
    }
    this.etkinlikGrup = undefined;
    this.etkinlikNesne = []; this.ucurtmalar = []; this.yengecler = [];
    this.etkinlikTur = tur;
    if (!tur) return;
    const G = new THREE.Group();
    const bul = new Set(bulunan);
    const RENK = [0xff5a7a, 0xffb02e, 0x4fc3f7, 0x8bd450, 0xb388ff, 0xff7043, 0x26c6da, 0xffd54f];
    const basit = (c: number) => new THREE.MeshLambertMaterial({ color: c });
    yerler.forEach((p, i) => {
      const x = p.x + 0.5, z = p.z + 0.5;
      if (tur === "fener") {
        // Fener direği: yakılınca başı parlar.
        const o = new THREE.Group();
        const direk = new THREE.Mesh(kutuGeo(0.1, 1.3, 0.1), basit(0x6b4a2e)); direk.position.y = 0.65; o.add(direk);
        const yandi = bul.has(i);
        const bas = new THREE.Mesh(kutuGeo(0.3, 0.32, 0.3), yandi ? new THREE.MeshBasicMaterial({ color: 0xffd36b }) : basit(0x4a3b33));
        bas.position.y = 1.45; o.add(bas);
        const tepe = new THREE.Mesh(kutuGeo(0.38, 0.08, 0.38), basit(0xc0392b)); tepe.position.y = 1.65; o.add(tepe);
        if (yandi) { const s = new THREE.Sprite(this.parlak()); s.position.y = 1.45; s.scale.set(1.9, 1.9, 1); o.add(s); }
        o.position.set(x, ZEMIN_Y, z);
        G.add(o);
        this.etkinlikNesne.push({ i, o, y: 0 });
        return;
      }
      if (bul.has(i)) return;
      const o = new THREE.Group();
      if (tur === "ucurtma") {
        // Kurdele fiyonk: iki çapraz şerit + düğüm.
        const m = basit(RENK[i % RENK.length]);
        for (const a of [0.6, -0.6]) { const s = new THREE.Mesh(kutuGeo(0.42, 0.06, 0.14), m); s.rotation.y = a; o.add(s); }
        const d = new THREE.Mesh(kutuGeo(0.12, 0.1, 0.12), m); d.position.y = 0.03; o.add(d);
      } else if (tur === "sahil") {
        // Kıyıya vurmuş şişe (yatık).
        const sise = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.36, 8), new THREE.MeshLambertMaterial({ color: 0x9fe3f0, transparent: true, opacity: 0.85 }));
        sise.rotation.z = Math.PI / 2; o.add(sise);
        const kapak = new THREE.Mesh(kutuGeo(0.08, 0.1, 0.1), basit(0x2e86de)); kapak.position.x = 0.22; o.add(kapak);
      } else if (tur === "yildiz") {
        if (!basladi) return;   // akşam düşer
        const m = new THREE.MeshBasicMaterial({ color: 0xffe066 });
        for (const a of [0, Math.PI / 2]) { const s = new THREE.Mesh(kutuGeo(0.42, 0.12, 0.08), m); s.rotation.z = a + Math.PI / 4; o.add(s); }
        const s = new THREE.Sprite(this.parlak()); s.scale.set(1.5, 1.5, 1); o.add(s);
      }
      if (tur !== "yildiz") { const s = new THREE.Sprite(this.parlak()); s.scale.set(0.8, 0.8, 1); s.position.y = 0.05; o.add(s); }
      o.position.set(x, ZEMIN_Y + 0.3, z);
      G.add(o);
      this.etkinlikNesne.push({ i, o, y: tur === "yildiz" ? 0.6 : 0.28 });
    });
    if (tur === "ucurtma") {
      // Dört uçurtma GÖLETİN üstünde salınır. ⚠️ İlk sürüm 7 blok yüksekte ve meydanın kuzeyindeydi
      // (kamera güneyden ~55° bakıyor → ekranın üstünden taşıyordu); alçaltılınca da yürünen yolun
      // üstüne düşüp çocuğun başında şapka gibi duruyordu. Gölet yürünmez: uçurtma kimsenin önünü kesmez.
      const KR = [0xff5a7a, 0xb388ff, 0xffb02e, 0x26c6da];
      [[-1.5, -1], [1, 0.5], [-0.5, 2.6], [2.2, -1.6]].forEach(([dx, dz], i) => {
        const o = new THREE.Group();
        const kanat = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ color: KR[i], side: THREE.DoubleSide }));
        kanat.rotation.z = Math.PI / 4; o.add(kanat);
        for (let k = 0; k < 3; k++) { const kuy = new THREE.Mesh(kutuGeo(0.12, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: RENK[(i * 3 + k + 1) % RENK.length] })); kuy.position.set(0, -0.85 - k * 0.3, 0); o.add(kuy); }
        const x = NOKTALAR.gol.cx + dx, z = NOKTALAR.gol.cz + dz;
        o.position.set(x, ZEMIN_Y + 4.6, z);
        G.add(o);
        this.ucurtmalar.push({ o, faz: i * 1.7, x, z });
      });
    }
    if (tur === "sahil" && bul.size >= yerler.length && yerler.length) {
      // Kıyı temizlendi: yengeçler geri geldi.
      yerler.slice(0, 4).forEach((p, i) => {
        const o = new THREE.Group();
        const m = basit(0xe8452c);
        const g = new THREE.Mesh(kutuGeo(0.34, 0.16, 0.24), m); g.position.y = 0.1; o.add(g);
        for (const sx of [-1, 1]) {
          const k = new THREE.Mesh(kutuGeo(0.1, 0.1, 0.1), m); k.position.set(0.22 * sx, 0.12, 0.12); o.add(k);
          const goz = new THREE.Mesh(kutuGeo(0.05, 0.08, 0.05), new THREE.MeshBasicMaterial({ color: 0x222222 })); goz.position.set(0.07 * sx, 0.24, 0.08); o.add(goz);
        }
        o.position.set(p.x + 0.5, ZEMIN_Y, p.z + 0.5);
        G.add(o);
        this.yengecler.push({ o, x: p.x + 0.5, z: p.z + 0.5, faz: i * 2.1 });
      });
    }
    this.scene.add(G);
    this.etkinlikGrup = G;
  }
  private etkinlikKare(dt: number, adada: boolean) {
    if (!this.etkinlikGrup) return;
    this.etkinlikGrup.visible = adada;
    if (!adada) return;
    const z = this.zaman;
    for (const n of this.etkinlikNesne) {
      if (this.etkinlikTur === "fener") continue;
      n.o.position.y = ZEMIN_Y + n.y + Math.abs(Math.sin(z * 2.2 + n.i)) * 0.15;
      n.o.rotation.y = z * (this.etkinlikTur === "yildiz" ? 1.6 : 0.8) + n.i;
    }
    for (const u of this.ucurtmalar) {
      u.o.position.set(u.x + Math.sin(z * 0.7 + u.faz) * 1.2, ZEMIN_Y + 4.6 + Math.sin(z * 1.1 + u.faz) * 0.5, u.z + Math.cos(z * 0.5 + u.faz) * 0.6);
      u.o.rotation.z = Math.sin(z * 1.3 + u.faz) * 0.25;
    }
    for (const y of this.yengecler) {
      const a = z * 0.9 + y.faz;
      y.o.position.set(y.x + Math.sin(a) * 0.6, ZEMIN_Y, y.z + Math.sin(a * 0.5) * 0.15);
      y.o.rotation.y = Math.PI / 2 + Math.sin(a * 3) * 0.15;
    }
    if (this.etkinlikTur === "yildiz" && this.etkinlikNesne.length) {
      // Kayan yıldız: arada bir gökten parıltı süzülür.
      this.kayanYildizT -= dt;
      if (this.kayanYildizT <= 0) {
        this.kayanYildizT = 1.4 + Math.random() * 1.6;
        this.parcacik("parilti", this.oyuncuX + (Math.random() - 0.5) * 8, ZEMIN_Y + 6, this.oyuncuZ - 3 - Math.random() * 3, 10);
      }
    }
  }

  // ---- Mısır labirenti -------------------------------------------------------------
  private labirentNoktaGecer(x: number, z: number): boolean {
    const L = this.labirentV;
    if (!L) return false;
    const n = LABIRENT.n;
    if (z < 0) return x > L.cikis.x && x < L.cikis.x + 1;            // çıkış (kuzey)
    if (z >= n) return x > L.giris.x && x < L.giris.x + 1 && z < n + 0.8; // giriş (güney)
    if (x < 0 || x >= n) return false;
    const i = lix(Math.floor(x), Math.floor(z));
    if (L.kapilar.includes(i) && !this.labirentAcik.has(i)) return false;
    return !L.duvar[i];
  }
  private labirentGovdeGecer(x: number, z: number, r: number) {
    return this.labirentNoktaGecer(x - r, z - r) && this.labirentNoktaGecer(x + r, z - r) && this.labirentNoktaGecer(x - r, z + r) && this.labirentNoktaGecer(x + r, z + r);
  }
  labirentYerel() { return { x: this.oyuncuX - LABIRENT.x0, z: this.oyuncuZ - LABIRENT.z0 }; }
  labirentDunya(i: number) { return { x: LABIRENT.x0 + (i % LABIRENT.n) + 0.5, z: LABIRENT.z0 + Math.floor(i / LABIRENT.n) + 0.5 }; }
  labirentKur(L: Labirent, acik: ReadonlySet<number>, bulunan: ReadonlySet<number>) {
    const eski = this.labirentGrup;
    if (eski) {
      this.scene.remove(eski);
      eski.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); });
    }
    this.labirentV = L; this.labirentAcik = new Set(acik);
    const G = new THREE.Group();
    G.position.set(LABIRENT.x0, ZEMIN_Y, LABIRENT.z0);
    const opak = new Tampon(), kesik = new Tampon();
    const M = new ModelDunyasi();
    const n = LABIRENT.n;
    const cimen = (yon: number) => yuzDokuAdi(BL.CIMEN, yon, this.mevsim);
    for (let z = -3; z < n + 4; z++) for (let x = -4; x < n + 4; x++) {
      const ic = x >= 0 && z >= 0 && x < n && z < n;
      const i = ic ? lix(x, z) : -1;
      const duvar = ic && L.duvar[i];
      kutuEkle(opak, this.atlas, duvar ? "tarla" : cimen, x, -1, z, x + 1, 0, z + 1);
      if (duvar) {
        // Mısır duvarı: iki kat çapraz mısır (çocuk üstünden görmez ama kamera görür).
        caprazEkle(kesik, this.atlas, "ekin_misir_3", x, 0, z, 1.05, 1.05);
        caprazEkle(kesik, this.atlas, "ekin_misir_3u", x, 1.0, z, 0.9, 1.05);
      } else if (!ic && (x + z) % 3 === 0) M.koy(digerSablon("cicekK"), x + 0.5, 0, z + 0.5, x * 2, 1, 0);
      if (ic && L.kapilar.includes(i) && !acik.has(i)) {
        // Kapalı soru kapısı: çit + "?" tabelası.
        kutuEkle(opak, this.atlas, "cit", x, 0.3, z + 0.42, x + 1, 0.45, z + 0.58);
        kutuEkle(opak, this.atlas, "cit", x, 0.65, z + 0.42, x + 1, 0.8, z + 0.58);
        M.koy(esyaSablon("tabela"), x + 0.5, 0, z + 0.9, 0, 0.9, 0);
      }
      if (ic && L.hazineler.includes(i) && !bulunan.has(i)) M.koy(digerSablon("kestane"), x + 0.5, 0, z + 0.5, x, 1.6, 0);
    }
    // Çıkış kapısı (kuzey): iki direk + bayrak.
    for (const ox of [0, 0.92]) kutuEkle(opak, this.atlas, "kutuk_yan", L.cikis.x + ox, 0, L.cikis.z - 0.6, L.cikis.x + ox + 0.08, 2, L.cikis.z - 0.52);
    kutuEkle(opak, this.atlas, "tente_k", L.cikis.x, 1.7, L.cikis.z - 0.6, L.cikis.x + 1, 2, L.cikis.z - 0.52);
    G.add(new THREE.Mesh(opak.geometri(), this.opakMat));
    G.add(new THREE.Mesh(kesik.geometri(), this.kesikMat));
    G.add(new THREE.Mesh(M.bitkiGeo(), this.bitkiMat), new THREE.Mesh(M.urunGeo(), this.urunMat));
    G.visible = this.labirentte;
    this.scene.add(G);
    this.labirentGrup = G;
  }
  labirenteGir(L: Labirent) {
    if (this.binis) this.atBin(false);
    this.labirentte = true;
    this.labirentKur(L, new Set(), new Set());
    this.oyuncuX = LABIRENT.x0 + L.giris.x + 0.5;
    this.oyuncuZ = LABIRENT.z0 + L.giris.z + 0.4;
    this.yon = Math.PI;
    this.kamIlk = true;
    if (this.okyanus) this.okyanus.visible = false;
    if (this.labirentGrup) this.labirentGrup.visible = true;
  }
  labirenttenCik(x: number, z: number) {
    if (!this.labirentte) return;
    this.labirentte = false;
    this.oyuncuX = x; this.oyuncuZ = z; this.yon = 0;
    this.kamIlk = true;
    if (this.okyanus) this.okyanus.visible = true;
    if (this.labirentGrup) this.labirentGrup.visible = false;
  }

  boyutla(w: number, h: number) {
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  // ---- kare -------------------------------------------------------------
  kare(dt: number, d: CiftlikDurum) {
    this.zaman += dt;
    if (!this.koySaatDurgun) this.koySaat += dt;
    const z = this.zaman;
    // Bulunmamış keşiflerden biri ve ✖ hazine sırayla parıldar.
    this.kesifPirilti -= dt;
    if (this.kesifPirilti <= 0 && !this.icerde && !this.magarada && !this.yaylada && !this.labirentte && !this.ormanda && !this.koyde && !this.golgede && !this.korude && !this.bulmacada && !this.mercanda && !this.muzede) {
      this.kesifPirilti = 0.7;
      const kalan = this.kesifler.filter((_k, i) => !this.kesifBulunan.has(i));
      const sec = this.hazine && (kalan.length === 0 || Math.random() < 0.3) ? this.hazine : kalan[Math.floor(Math.random() * kalan.length)];
      if (sec) this.parcacik("parilti", sec.x + 0.5, ZEMIN_Y + 0.7, sec.z + 0.5, 4);
    }
    const saat = 6 + 18 * d.saat;
    const kis = mevsimOf(d.gun) === 3;
    const isik = isikHesapla(saat, d.hava !== "gunes", kis);
    this.gokRengi.copy(isik.gok);
    (this.scene.fog as THREE.Fog).color.copy(isik.gok);
    this.ortamIsik.color.copy(isik.ortam); this.ortamIsik.intensity = isik.ortamG;
    // 🏮 Fener alınmış çiftlik binası odası gece sıcak ışıkla aydınlanır.
    const fenerOda = this.binaOdasindaMi();
    if (fenerOda && isik.gece > 0 && odadaFenerVar(ODA_BINASI[fenerOda], this.binaEsya)) {
      this.ortamIsik.color.lerp(FENER_ISIGI, isik.gece * 0.7);
      this.ortamIsik.intensity += (1.7 - this.ortamIsik.intensity) * isik.gece;
    }
    this.gunesIsik.color.copy(isik.gunes); this.gunesIsik.intensity = isik.gunesG;
    // Güneş doğudan batıya, güney gökyüzünden geçer.
    const a = ((saat - 6) / 14) * Math.PI;
    this.gunesIsik.position.set(this.oyuncuX - Math.cos(a) * 12, 10 + Math.sin(a) * 14, this.oyuncuZ + 10);
    this.gunesIsik.target.position.set(this.oyuncuX, 0, this.oyuncuZ);
    for (const f of this.fenerler) { f.visible = isik.gece > 0.02; (f.material as THREE.SpriteMaterial).opacity = isik.gece * 0.85; }
    if (this.bahceFenerGrup) for (const o of this.bahceFenerGrup.children) if (o.userData.bahceFener) o.visible = isik.gece > 0.15;
    this.fenerIsik.visible = isik.gece > 0.02;
    (this.fenerIsik.material as THREE.SpriteMaterial).opacity = isik.gece * (0.75 + Math.sin(this.zaman * 2) * 0.2);

    // Su akışı
    this.suTex.offset.set((z * 0.03) % 1, (z * 0.017) % 1);
    if (this.okyanusTex) this.okyanusTex.offset.set((z * 0.02) % 1, (z * 0.012) % 1);

    // Oyuncu (ata binmişse eyerde oturur, at onun altında koşar)
    this.cekPozKare(dt);
    this.karakterAnim(this.oyuncu, dt, this.binis ? 0 : this.hizOran, this.eylemT > 0 ? 1 - this.eylemT / EYLEM_SURE_SN : -1);
    this.cekPozUygula();
    const binY = this.binis && this.atKar ? 0.78 : this.oturuyor ? 0.06 : 0;
    if (this.binis || this.oturuyor) this.oyuncu.bacaklar.forEach((b) => { b.rotation.x = this.oturuyor ? -1.45 : -1.2; });
    kucakAyarla(this.oyuncu, !!this.binis || this.oturuyor);
    // ♨️ Hamam havuzunda çocuk suyun İÇİNDE durur (beline kadar batar), üstünde yürümez.
    const batma = this.hamamHavuzda() ? HAMAM_BATMA : 0;
    this.oyuncu.grup.position.set(this.oyuncuX, ZEMIN_Y + this.oyuncuY + binY - batma, this.oyuncuZ);
    this.oyuncu.golge.visible = !this.binis;
    if (this.atKar) {
      if (this.binis) { this.atX = this.oyuncuX; this.atZ = this.oyuncuZ; }
      // 🐎 Gece at ahırında (`atIceride`): dışarıda gizli, odasında bölmesinde durur. Gece çağrılırsa (binilirse) dışarıdadır.
      const atIc = atIceride(d, this.binis), odada = atIc && this.binaOdasindaMi() === "b_atAhiri";
      this.atKar.grup.visible = !atIc || odada;
      const ay = BINA_ODALARI.b_atAhiri.atYeri;
      if (odada && ay) { this.atKar.grup.position.set(MUZE.x0 + ay.x, ZEMIN_Y, MUZE.z0 + ay.z); this.atKar.grup.rotation.y = 0; }
      else this.atKar.grup.position.set(this.atX, ZEMIN_Y + (this.binis ? this.oyuncuY : 0), this.atZ);
      if (this.binis) this.atKar.grup.rotation.y = this.yon;
      this.karakterAnim(this.atKar, dt, this.binis ? this.hizOran : 0, -1);
    }
    if (this.evcilG) this.evcilTakip(this.evcilG, dt);
    this.oyuncu.grup.rotation.y = this.yon;
    this.oyuncu.govde.scale.set(this.oyuncuOlcek.sx, this.oyuncuOlcek.sy, this.oyuncuOlcek.sx);
    this.carpmaKare(dt);
    this.oyuncu.golge.position.y = temasGolgeY(this.oyuncuY);
    if (this.eylemT > 0) {
      this.eylemT -= dt;
      if (this.oyuncu.aletler) for (const [k, o] of Object.entries(this.oyuncu.aletler)) o.visible = this.eylemT > 0 && k === this.eylemAlet;
    }

    this.karakterAnim(this.dukkanci, dt, 0, -1);
    this.dukkanci.grup.rotation.y = Math.atan2(this.oyuncuX - this.dukkanci.grup.position.x, this.oyuncuZ - this.dukkanci.grup.position.z) * 0.6;
    // 🪚 Marangoz iş başında (iş günleri, gündüz): iskelede çekiç, kayada balyoz, kökte balta.
    this.ciftciKare(dt, d);
    if (this.oyuncuGizli) this.oyuncu.grup.visible = false;
    this.binaGolgesiKare(dt);

    // Pıtırcıklar
    // 🎬 Çiftlikteki ara sahne (dostluk sahnesi) bir Pıtırcığı sürerken pozu sürücüden gelir; bırakılınca bulunduğu
    // yerden kendi gezinmesine döner (hedefi kendi yeri: ışınlanma yok). Sinema sürerken ötekiler yerinde durur.
    const ciftlikSurucu = this.kisiSurucu.alan === "ciftlik";
    for (const [id, g] of this.pitirler) {
      if (!g.kar.grup.visible) continue;
      const dost = d.pitir[id].durum === "dost";
      const sp = ciftlikSurucu ? this.kisiSurucu.poz(id) : undefined;
      if (sp) {
        g.x = g.hx = sp.x; g.z = g.hz = sp.z; g.yon = sp.yon; g.bekle = Math.max(g.bekle, 1.2);
        g.kar.grup.position.x = g.x; g.kar.grup.position.z = g.z;
        g.kar.grup.rotation.y = g.yon;
        this.karakterAnim(g.kar, dt, sp.yuruyor ? 0.6 : 0, -1);
      } else if (g.kilit) {
        g.kar.grup.position.x = g.x; g.kar.grup.position.z = g.z;
        g.kar.grup.rotation.y = g.yon;
        this.karakterAnim(g.kar, dt, g.kilitHiz ?? 0, -1);
      } else {
        const [mx, mz] = this.pitirMerkez(id, dost, d);
        // Rota değişince (sabah → öğlen) yeni yere YÜRÜR: hedef uzaktaysa beklemeden yola çıkar.
        if (this.sinemaDurgun) gezinmeKilidi(g);
        // (mx, mz) `pitirMerkez`ten gelir: `isDisi` duruş denetiminden geçmiştir, iş alanına düşmez.
        else if (dost && !this.senlik && Math.hypot(g.hx - mx, g.hz - mz) > 6 && Math.hypot(g.x - mx, g.z - mz) > 6) { g.hx = mx; g.hz = mz; g.bekle = 0; }
        // 🧍 İş alanında (tarla, yabani, bahçe yuvası) DURMAZ, beklemez; üstünden yürüyerek geçebilir (iş alanı engel değil:
        // engel sayılınca tarlanın öbür yanına giden Pıtırcık "puf"la ışınlanıyordu; denetçi). Hedefi hep durulabilir kare
        // (`pitirHedefi`, günlük yer değişiminin merkezi de `pitirMerkez` → `isDisi`); iş alanında durursa hemen yeni hedef.
        if (!this.sinemaDurgun && Math.hypot(g.hx - g.x, g.hz - g.z) < 0.08 && this.isAlani(d, Math.floor(g.x), Math.floor(g.z))) g.bekle = Math.min(g.bekle, 0.15);
        const r = dost && this.senlik ? 0.7 : dost ? 2.2 : 3.2;
        this.gezdir(g, dt, (x, zz) => this.gecilir(x + 0.5, zz + 0.5), () => this.pitirHedefi(g, d, mx, mz, r));
        // Şenlikte dans: arada bir zıplar.
        if (dost && this.senlik && g.ziplama <= 0 && Math.random() < dt * 0.9) g.ziplama = 1;
      }
      const ucan = id === "pofu" || id === "vizviz" || id === "aycik";
      const hop = (g.ekY ?? 0) + (g.ziplama > 0 ? Math.abs(Math.sin(g.ziplama * Math.PI * 3)) * 0.5 : 0) + (ucan ? Math.sin(z * 2.2 + g.kar.evre) * 0.08 + (id === "pofu" ? 0.12 : 0.4) : 0);
      if (g.ziplama > 0) g.ziplama = Math.max(0, g.ziplama - dt * 0.9);
      g.kar.grup.position.y = ZEMIN_Y + hop;
      g.kar.golge.position.y = temasGolgeY(hop, g.kar.grup.scale.y);
      const balon = this.balonlar.get(id);
      // Ara sahne bu Pıtırcığı sürerken misafir "!" balonu gizli (konuşanın ifade balonuyla üst üste binmesin).
      if (balon) balon.visible = d.pitir[id].durum === "misafir" && !this.pitirGizlenen.has(id) && !sp;
      // 💬 Balon karakterin O ANKİ tepesinin üstünde: zıplama, süzülme, adım hoplaması ve büyütme dahil (`basUstuY`).
      if (balon?.visible) balon.position.set(g.x, basUstuY({ tabanY: g.kar.grup.position.y, tepe: g.kar.tepe ?? g.kar.boy, olcek: g.kar.grup.scale.y, govdeY: g.kar.govde.position.y, govdeOlcek: g.kar.govde.scale.y, ust: BALON_UST, salinim: (1 + Math.sin(z * 3)) * 0.04 }), g.z);
      if (id === "piril") {
        this.pirilIsik.visible = isik.gece > 0.05;
        this.pirilIsik.position.set(g.x, ZEMIN_Y + 0.5 + hop, g.z);
        (this.pirilIsik.material as THREE.SpriteMaterial).opacity = isik.gece * (0.7 + Math.sin(z * 4) * 0.2);
      }
    }
    // 🐔 Hayvan sorusu: kartlı hayvanın çevresi kartsız gezginlere kapalı (iki hayvan tek kartın altında kalmasın).
    const kartliYer: Array<{ x: number; z: number }> = [];
    for (const id of this.soruHayvanlari) { const g = this.hayvanlar.get(id); if (g) kartliYer.push({ x: g.x, z: g.z }); }
    for (const [hid, g] of this.hayvanlar) {
      const kc = this.kacak.get(hid);
      // Kartlı hayvan soru boyunca yerinde durur, kartı onu izler.
      const kn = this.soruHayvanlari.indexOf(hid);
      if (kn >= 0) { gezinmeKilidi(g); this.madenKartTasi(kn, g.x, g.z); }
      // 🎬 Ara sahne ya da tek söz bandı sürerken hayvanlar yerinde durur, boşta canlanır (sabah gösterisinde değil).
      else if (this.sinemaDurgun) gezinmeKilidi(g);
      const yasak = kn >= 0 ? [] : kartliYer;
      if (this.hayvanGeceKare(hid, g, dt, d, !!kc, kn >= 0)) { /* 🌕 kapıya yürüyor ya da içeride */ }
      else if (kc) this.gezdir(g, dt, (x, zz) => this.gecilir(x + 0.5, zz + 0.5), kc.x, kc.z, 1.6, yasak);
      else { const tur = HAYVAN_BINASI[g.tur]; this.gezdir(g, dt, this.binaUygun(tur), () => this.binaKaresi(tur), undefined, undefined, yasak); }
      const hhop = g.ziplama > 0 ? Math.abs(Math.sin(g.ziplama * Math.PI * 2)) * 0.3 : 0;
      g.kar.grup.position.y = ZEMIN_Y + hhop;
      g.kar.golge.position.y = temasGolgeY(hhop, g.kar.grup.scale.y);   // zıplarken gölge yerde kalır
      if (g.ziplama > 0) g.ziplama = Math.max(0, g.ziplama - dt * 1.2);
    }

    this.devAgacKare(dt);
    this.tablaKare(dt);
    this.hisKare(dt);
    this.elmaKare(dt);
    this.sepetKare(dt);
    this.kargaKare(dt);
    // Şenlik gecesi havai fişek (meydanın üstünde, sırayla).
    if (this.senlik && isik.gece > 0.3 && !this.icerde && !this.magarada && !this.yaylada && !this.labirentte && !this.ormanda && !this.koyde && !this.golgede && !this.korude && !this.bulmacada && !this.mercanda && !this.muzede) {
      this.fisekT -= dt;
      if (this.fisekT <= 0) {
        this.fisekT = 0.7 + Math.random() * 0.8;
        const M = SENLIK_MEYDANI;
        this.parcacik("konfeti", M.x + (Math.random() - 0.5) * 8, ZEMIN_Y + 7 + Math.random() * 2, M.z - 2 + (Math.random() - 0.5) * 4, 34);
        this.fisekSay++;
      }
    }
    if (this.boz && this.sinemaDurgun) gezinmeKilidi(this.boz);
    if (this.boz) this.gezdir(this.boz, dt, this.binaUygun("agil"), () => this.binaKaresi("agil"), undefined, undefined, kartliYer);
    this.kurtKare(dt);

    // Yıldızlar, kalpler, ok
    for (const s of this.yildizlar) {
      if (!s.visible) continue;
      const f = (s.userData.faz as number) ?? 0;
      s.position.y = ZEMIN_Y + 1.15 + Math.sin(z * 2.6 + f) * 0.12;
      const o = 0.35 + 0.12 * Math.sin(z * 5 + f);
      s.scale.set(o, o, 1);
    }
    for (const k of this.kalpler) {
      if (!k.s.visible) continue;
      k.t += dt;
      k.s.position.y = (k.s.userData.y0 as number) + k.t * 1.2;
      (k.s.material as THREE.SpriteMaterial).opacity = Math.max(0, 1 - k.t / 1.1);
      if (k.t > 1.1) k.s.visible = false;
    }
    const okKenar = !!this.okHedef && (this.magarada || this.okKenarDisarida) && this.okKenarda(z);
    this.ok.visible = !!this.okHedef && !(okKenar && this.okKenarGizli) && !this.kartliSoruVar();   // 🪧 ok harfin üstüne binmesin
    if (this.okHedef && !okKenar) {
      // Simgeli (çözüm) ok zıplamaz: yerinde hafifçe süzülür (tur 65: "sabit, hafif hareketli").
      const sal = this.okSimge ? 0.08 + Math.sin(z * 2.2) * 0.08 : Math.abs(Math.sin(z * 3.2)) * 0.35;
      this.ok.position.set(this.okHedef.x, this.okHedef.y + sal, this.okHedef.z);
      (this.ok.material as THREE.SpriteMaterial).rotation = 0;
      this.ok.scale.set(0.95, 0.95, 1);
    }
    if (this.okSimgeSp?.visible) {
      const sp = this.okSimgeSp;
      sp.visible = this.ok.visible;
      if (!okKenar) sp.position.set(this.ok.position.x, this.ok.position.y + 1, this.ok.position.z);
      else {
        // Kenarda: simge okun ekranın ortasına bakan yanında (çocuğa doğru 1,1 blok).
        const dx = this.oyuncuX - this.ok.position.x, dz = this.oyuncuZ - this.ok.position.z, m = Math.hypot(dx, dz) || 1;
        sp.position.set(this.ok.position.x + dx / m * 1.1, this.ok.position.y, this.ok.position.z + dz / m * 1.1);
      }
    }
    const hedefNet = this.hedefKare(dt, z);
    if (this.hedefUst.visible) (this.hedefUst.material as THREE.MeshBasicMaterial).opacity = (this.hedefTaban + Math.sin(z * 6) * this.hedefTaban * 0.5) * hedefNet;

    if (this.oltaHedef) {
      const dalis = this.oltaIsirdi ? -0.12 + Math.sin(z * 22) * 0.08 : Math.sin(z * 3) * 0.04;
      this.samandira.position.set(this.oltaHedef.x, ZEMIN_Y - 0.05 + dalis, this.oltaHedef.z);
      const pos = this.oltaCizgi.geometry.getAttribute("position") as THREE.BufferAttribute;
      const elX = this.oyuncuX + Math.sin(this.yon) * 0.45, elZ = this.oyuncuZ + Math.cos(this.yon) * 0.45;
      pos.setXYZ(0, elX, ZEMIN_Y + 1.1 + binY, elZ);
      pos.setXYZ(1, this.samandira.position.x, this.samandira.position.y + 0.1, this.samandira.position.z);
      pos.needsUpdate = true;
    }

    this.ruzgar.uRuzgar.value = this.zaman;
    this.esyalariCiz(d);
    if (this.senlik) {
      // Meydanda arada bir konfeti (çocuk yakınındayken — uzakta boşuna parçacık yok).
      this.konfetiT -= dt;
      if (this.konfetiT <= 0) {
        this.konfetiT = 1.6 + Math.random() * 1.4;
        if (Math.hypot(this.oyuncuX - SENLIK_MEYDANI.x, this.oyuncuZ - SENLIK_MEYDANI.z) < 12) {
          this.parcacik("konfeti", SENLIK_MEYDANI.x, ZEMIN_Y + 2.9, SENLIK_MEYDANI.z, 10);
        }
      }
    }

    this.parcacikGuncelle(dt);
    this.takvimKare(dt, !this.icerde && !this.magarada && !this.yaylada && !this.labirentte && !this.ormanda && !this.koyde && !this.golgede && !this.korude && !this.bulmacada && !this.mercanda && !this.muzede);
    this.etkinlikKare(dt, !this.icerde && !this.magarada && !this.yaylada && !this.labirentte && !this.ormanda && !this.koyde && !this.golgede && !this.korude && !this.bulmacada && !this.mercanda && !this.muzede);
    const tavanli = this.icerde || this.magarada || this.golgede || this.mercanda;
    this.yagmurGuncelle(dt, d.hava === "yagmur" && !tavanli);
    this.karGuncelle(dt, kis && !tavanli, d.hava === "kar");
    this.kisiSurucu.kare(dt, this.olayAlanindaMi(this.kisiSurucu.alan), (x, z, y) => this.olayNoktasiGorunmez(x, z, 1.3, y ?? 0.8));
    this.olayBaykusKare(dt);
    this.marangozCiftlikte = marangozCiftlikteMi(d);
    this.koyHalkKare(dt);
    this.ustaKare(dt);
    this.tezgahciKare(dt);
    this.ifadeKare();
    this.icKisiKare(dt);
    this.binaOdasiKare(d, isik.gece);
    this.anitIsikKare(dt);
    // Resimli kartlar madende de tarlada da (hasat sorusu) aynı örgüyle canlanır.
    this.madenSoruKare(dt);
    if (this.magarada) this.magaraKare(dt);
    else if (this.yaylada) { this.yaylaKare(dt); this.scene.background = this.gokRengi; }
    else if (this.labirentte) this.scene.background = this.gokRengi;
    else if (this.ormanda) { this.ormanKare(dt); this.scene.background = this.gokRengi; }
    else if (this.koyde) this.scene.background = this.gokRengi;
    else if (this.golgede) this.golgeKare(dt);
    else if (this.korude) this.koruKare();
    else if (this.bulmacada) { this.bulmacaKare(dt); this.scene.background = this.gokRengi; }
    else if (this.mercanda) this.mercanKare(dt);
    else if (this.icerde) {
      // Oda: pencerede dışarının gökyüzü; içerisi saatten bağımsız sıcak ve aydınlık.
      this.evPencereMat.color.copy(isik.gok);
      this.scene.background = this.evIcGok;
      const fog = this.scene.fog as THREE.Fog;
      fog.color.copy(this.evIcGok);
      this.ortamIsik.color.set(0xfff3e0); this.ortamIsik.intensity = 2.1;
      this.gunesIsik.color.set(0xfff8e1); this.gunesIsik.intensity = 1.1;
      this.gunesIsik.position.set(this.oyuncuX - 4, ZEMIN_Y + 12, this.oyuncuZ + 6);
      this.gunesIsik.target.position.set(this.oyuncuX, ZEMIN_Y, this.oyuncuZ);
      for (const f of this.evBaliklar) {
        const a = this.zaman * f.hiz + f.faz;
        const o = EV_ESYALARI.find((e) => e.id === "akvaryum")!;
        const cx = (o.alan[0] + o.alan[2]) / 2, cz = (o.alan[1] + o.alan[3]) / 2;
        f.m.position.set(cx + Math.cos(a) * 0.26, f.y + Math.sin(a * 2.3) * 0.04, cz + Math.sin(a) * 0.32);
        f.m.rotation.y = -a - Math.PI / 2;
      }
    } else this.scene.background = this.gokRengi;
    this.kameraGuncelle(dt);
    this.tabelaHudKare(dt);
    // Göğüs hizası: ata binince karakter + at daha yukarıda.
    this._perdeMerkez.set(this.oyuncuX, ZEMIN_Y + this.oyuncuY + (this.binis ? PERDE.binisGogusY : PERDE.gogusY), this.oyuncuZ);
    perdeGuncelle(this.perde, this.camera, this.renderer, this._perdeMerkez, this.binis, this.gorunurluk);
    this.renderer.render(this.scene, this.camera);
  }

  /** `cx`: gezinme merkezi (çevresinde `r` içinde rastgele kare) ya da yeni hedefi veren işlev (hayvanlar: binanın alanı). */
  private gezdir(g: Gezgin, dt: number, uygun: (x: number, z: number) => boolean, cx: number | (() => [number, number] | null), cz?: number, r = 4, yasak: ReadonlyArray<{ x: number; z: number }> = []) {
    // Yürüyüş kuralı saf işlevde (`gezginAdim`): hayvan sorusunun bekçisi aynı adımı benzetir.
    const hizOran = gezginAdim(g, dt, uygun,
      () => (typeof cx === "function" ? cx() : cz === undefined ? null : this.rastgeleKare(uygun, cx, cz, r)),
      (x, z) => this.parcacik("parilti", x, ZEMIN_Y + 0.4, z, 8), yasak);
    g.kar.grup.position.x = g.x; g.kar.grup.position.z = g.z;
    g.kar.grup.rotation.y = g.yon;
    this.karakterAnim(g.kar, dt, hizOran, -1);
  }

  /**
   * 🦵 ADIM YOLDAN TÜRER, SAATTEN DEĞİL. Kullanıcı (Kasım 2026): *"inek mi koyun mu, oldukları yerde
   * koşuyorlar gibi; köpek bacakları küçük olduğu hâlde az adım atıyor."* Eski kod evreyi SÜREYLE
   * ilerletiyordu (`dt·(4 + hız·7)`): her canlı, ne kadar yol aldığına ve bacağının boyuna
   * bakılmadan saniyede ~2.8 tur atıyordu — uzun bacaklı yavaş hayvan yerinde koşuyor, kısa bacaklı
   * hızlı hayvan gövdesine yetişemiyordu. Şimdi: adım boyu = 2·bacak·sin(genlik); evre, GERÇEKTEN
   * alınan yol kadar ilerler → ayak yerde kaymaz. Kısa bacak kendiliğinden sık, uzun bacak seyrek
   * adım atar. Tempo bacağın doğal salınımıyla (∝ 1/√boy) sınırlı — çok hızlı giden kısa bacak
   * titremesin. `hiz` artık yalnız "yürüyor mu" kapısıdır (binişte/oturmada 0 gelir).
   */
  private karakterAnim(k: Karakter, dt: number, hiz: number, eylem: number) {
    const px = k.grup.position.x, pz = k.grup.position.z;
    let yol = 0;
    if (k.sonX !== undefined && dt > 0 && hiz > 0.01) {
      yol = Math.hypot(px - k.sonX, pz - (k.sonZ ?? pz)) / (k.grup.scale.x || 1);
      if (yol > 1.2) yol = 0;                                   // ışınlanma adım sayılmaz
    }
    k.sonX = px; k.sonZ = pz;
    const L = k.bacakBoy ?? 0.3;
    const v = dt > 0 ? yol / dt : 0;
    k.vy = (k.vy ?? 0) + (v - (k.vy ?? 0)) * Math.min(1, dt * 12);
    const hedefSal = k.vy < 0.08 ? 0 : YURUYUS.genlikMin + (YURUYUS.genlikMaks - YURUYUS.genlikMin) * Math.min(1, k.vy / (L * YURUYUS.kosuKat));
    k.sal = (k.sal ?? 0) + (hedefSal - (k.sal ?? 0)) * Math.min(1, dt * 10);
    const A = k.sal;
    const yur = Math.min(1, A / YURUYUS.genlikMin);               // 0 duruyor … 1 yürüyor
    // Boştayken evre eski temposunda akar (jöle titremesi, hoplama onu kullanıyor); bacak genliği 0.
    k.evre += yurumeTuru(L, Math.max(A, YURUYUS.genlikMin), yol, dt) / 1.6 + dt * 4 * (1 - yur);
    k.bos = (k.bos ?? k.evre) + dt;
    const s = Math.sin(k.evre * 1.6);
    const pitir = PITIR_IDLERI.includes(k.tur as PitirId);
    if (k.tur === "vizviz" || k.tur === "aycik") {
      const h = k.tur === "vizviz" ? 26 : 7;
      k.ekstra.forEach((e, i) => { e.rotation.z = (i % 2 ? -1 : 1) * (0.25 + Math.sin(this.zaman * h) * 0.45); });
    } else if (k.tur === "kipir" || k.tur === "kedi" || k.tur === "kopek" || k.tur === "tilki") {
      k.ekstra.forEach((e) => { e.rotation.y = Math.sin(this.zaman * (k.tur === "kopek" ? 14 : 5)) * 0.5; });
    } else if (k.tur === "kus" || k.tur === "baykus") {
      // Kanat: kuş yürürken/kaçarken çırpar, baykuş ara sıra gerinir.
      const ac = k.tur === "kus" ? hiz * (0.4 + Math.sin(this.zaman * 30) * 0.5) : Math.max(0, Math.sin(this.zaman * 0.9)) ** 8 * 0.9;
      k.ekstra.forEach((e, i) => { e.rotation.z = (i % 2 ? 1 : -1) * ac; });
    } else if (k.tur === "tavsan") {
      k.ekstra.forEach((e, i) => { e.rotation.x = Math.sin(this.zaman * 3 + i) * 0.12 - hiz * 0.5; });
    }
    if (k.tur === "damla") {
      // Jöle: zıplarken uzar, inerken yayvanlaşır.
      const sy = 1 + Math.sin(k.evre * 2) * (0.05 + yur * 0.08);
      k.govde.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
      k.govde.position.y = yur * Math.abs(Math.sin(k.evre * 2)) * 0.12;
    } else if (pitir) {
      k.govde.position.y = yur * Math.abs(Math.sin(k.evre * 2)) * 0.1 + Math.sin(k.bos * 2.8) * 0.012;
      if (k.tur === "filiz" || k.tur === "piril" || k.tur === "kartopu") for (const e of k.ekstra) e.rotation.x = Math.sin(k.bos * 5.2) * 0.15;
    } else {
      // Gövde adımda hafifçe iner-kalkar (bacak boyuyla orantılı), boşta nefes alır.
      k.govde.position.y = yur * Math.abs(s) * L * 0.12 + (1 - yur) * Math.sin(k.bos * 2) * 0.008;
    }
    const capraz = k.dortAyak;
    k.bacaklar.forEach((b, i) => { b.rotation.x = s * A * (k.bacakSalinim ?? 1) * (capraz ? (i === 0 || i === 3 ? 1 : -1) : i % 2 ? -1 : 1); });
    if (k.kolSol) k.kolSol.rotation.x = -s * A * 0.85;
    if (k.kolSag) {
      if (eylem >= 0) {
        // Eylem: kol öne kalkıp iner (çapa vuruşu / sulama).
        k.kolSag.rotation.x = -Math.sin(eylem * Math.PI) * 1.6;
      } else k.kolSag.rotation.x = s * A * 0.85;
    }
    if (k.kafa && k.tur !== "oyuncu") {
      k.kafaX0 ??= k.kafa.rotation.x; k.kafaZ0 ??= k.kafa.position.z;
      // Yürürken baş öne bakar; dururken ağır ağır sağa sola döner.
      k.kafa.rotation.y = Math.sin(k.bos * 1.24) * 0.3 * (1 - yur * 0.75);
      let egim = 0;
      if (k.dortAyak) egim = Math.sin(k.evre * 3.2) * 0.05 * yur;             // adımla baş sallama
      if (k.tur === "inek" || k.tur === "koyun" || k.tur === "at") {
        // Otlama: dururken ara sıra başını yere indirir (binili at otlamaz).
        const f = (k.bos + (k.grup.id % 7)) % 11;
        if (f < 3.2 && !(k.tur === "at" && this.binis)) egim += Math.sin((f / 3.2) * Math.PI) ** 0.6 * 0.75 * (1 - yur);
      } else if (k.tur === "tavuk") {
        // Tavuk: adımda başını ileri-geri iter; dururken ara sıra yeri gagalar.
        k.kafa.position.z = k.kafaZ0 + Math.sin(k.evre * 3.2) * 0.035 * yur;
        const f = (k.bos + (k.grup.id % 5)) % 4.5;
        if (f < 0.5) egim += Math.sin((f / 0.5) * Math.PI) * 0.9 * (1 - yur);
      }
      k.kafa.rotation.x = k.kafaX0 + egim;
    }
    if (k.kuyruk) k.kuyruk.rotation.z = Math.sin(k.bos * (k.tur === "koyun" ? 9 : 2.3) + k.grup.id) * (k.tur === "koyun" ? 0.25 : 0.3);
    if (k.kanatlar) {
      // Koşan/kaçan tavuk kanat çırpar; yürürken kanat kapalı.
      const cirp = Math.max(0, Math.min(1, ((k.vy ?? 0) - 1.8) / 1.2));
      k.kanatlar.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * cirp * (0.5 + Math.sin(this.zaman * 26) * 0.5); });
    }
  }

  private parcacikGuncelle(dt: number) {
    const L = this.pListe;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      p.omur += dt;
      if (p.omur >= p.azami) { L.splice(i, 1); continue; }
      p.vy -= 9.8 * p.agirlik * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < ZEMIN_Y + 0.05 && p.agirlik > 0) { p.y = ZEMIN_Y + 0.05; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; }
    }
    for (let i = 0; i < P_AZAMI; i++) {
      const p = L[i];
      if (!p) { this._m.makeScale(0, 0, 0); this.parcaciklar.setMatrixAt(i, this._m); continue; }
      const k = p.boy * Math.sqrt(1 - p.omur / p.azami);
      this._m.compose(this._v.set(p.x, p.y, p.z), this._q.identity(), this._s.set(k, k, k));
      this.parcaciklar.setMatrixAt(i, this._m);
      this.parcaciklar.setColorAt(i, p.renk);
    }
    this.parcaciklar.instanceMatrix.needsUpdate = true;
    if (this.parcaciklar.instanceColor) this.parcaciklar.instanceColor.needsUpdate = true;
  }

  /** Evcil dost oyuncunun ardından koşar, yakınındayken oturur. */
  private evcilTakip(g: Gezgin & { tur: EvcilTuru }, dt: number) {
    const hx = this.oyuncuX - Math.sin(this.yon) * 1.1 + Math.cos(this.yon) * 0.6;
    const hz = this.oyuncuZ - Math.cos(this.yon) * 1.1 - Math.sin(this.yon) * 0.6;
    const dx = hx - g.x, dz = hz - g.z, m = Math.hypot(dx, dz);
    let hiz = 0;
    // 🎬 Ara sahne / tek söz bandı: evcil dost da yerinde durur (çocuk konuşana dönünce peşinden sahneye yürümesin).
    if (this.sinemaDurgun) { /* durur */ }
    else if (m > 12) { g.x = hx; g.z = hz; }                          // çok geride kaldıysa yanına gelir
    else if (m > 0.5) {
      const adim = Math.min(m, (this.binis ? 7 : 4.4) * dt * Math.min(1, m / 1.5 + 0.3));
      g.x += (dx / m) * adim; g.z += (dz / m) * adim;
      let fark = Math.atan2(dx, dz) - g.yon;
      fark = Math.atan2(Math.sin(fark), Math.cos(fark));
      g.yon += fark * Math.min(1, dt * 10);
      hiz = Math.min(1, m / 2);
    }
    const ehop = g.ziplama > 0 ? Math.abs(Math.sin(g.ziplama * Math.PI * 3)) * 0.35 : 0;
    g.kar.grup.position.set(g.x, ZEMIN_Y + ehop, g.z);
    g.kar.golge.position.y = temasGolgeY(ehop, g.kar.grup.scale.y);
    if (g.ziplama > 0) g.ziplama = Math.max(0, g.ziplama - dt * 0.8);
    g.kar.grup.rotation.y = g.yon;
    this.karakterAnim(g.kar, dt, hiz, -1);
  }
  evcilSevin() { if (this.evcilG) this.evcilG.ziplama = 1; }

  private karGuncelle(dt: number, kis: boolean, yogun: boolean) {
    this.kar.visible = kis;
    if (!kis) return;
    const P = this.karPos, n = P.length / 3;
    const cx = this.kamHedef.x, cz = this.kamHedef.z;
    const kaç = yogun ? n : Math.floor(n * 0.35);
    for (let i = 0; i < n; i++) {
      if (i >= kaç) { this._m.makeScale(0, 0, 0); this.kar.setMatrixAt(i, this._m); continue; }
      P[i * 3 + 1] -= dt * (1.4 + (i % 5) * 0.2);
      P[i * 3] += Math.sin(this.zaman * 1.3 + i) * dt * 0.4;
      if (P[i * 3 + 1] < 0) { P[i * 3 + 1] += 14; P[i * 3] = (Math.random() - 0.5) * 30; P[i * 3 + 2] = (Math.random() - 0.5) * 26; }
      this._m.makeTranslation(cx + P[i * 3], ZEMIN_Y + P[i * 3 + 1], cz + P[i * 3 + 2]);
      this.kar.setMatrixAt(i, this._m);
    }
    this.kar.instanceMatrix.needsUpdate = true;
  }

  private yagmurGuncelle(dt: number, acik: boolean) {
    this.yagmur.visible = acik;
    if (!acik) return;
    const P = this.yagmurPos, n = P.length / 3;
    const cx = this.kamHedef.x, cz = this.kamHedef.z;
    for (let i = 0; i < n; i++) {
      P[i * 3 + 1] -= dt * 13;
      if (P[i * 3 + 1] < 0) { P[i * 3 + 1] += 14; P[i * 3] = (Math.random() - 0.5) * 30; P[i * 3 + 2] = (Math.random() - 0.5) * 26; }
      this._m.makeTranslation(cx + P[i * 3], ZEMIN_Y + P[i * 3 + 1], cz + P[i * 3 + 2]);
      this.yagmur.setMatrixAt(i, this._m);
    }
    this.yagmur.instanceMatrix.needsUpdate = true;
  }

  /**
   * 📷 Maden kamerasının hedefi: sınır IZGARADAN değil katın YÜRÜNÜR alanının kutusundan (`magaraSinir`).
   * Her yönde kamera, kutunun kenarı ekranın o kenarına ~1,5 hücre kalana dek gider (en çok `MAGARA_KAM_PAY`);
   * kutu ekrandan küçükse kat ortalanır (küçük kovuk, dinlenme katı). Ekranın yer üstündeki uzanımı kameranın
   * eğiminden ve görüş açısından hesaplanır; dik ekranda (yf = 1) kamera doğudan baktığı için yönler döner.
   */
  private magaraKamHedefi(ox: number, oz: number, uzak: number, yf: number): { x: number; z: number } {
    const S = this.magaraSinir, egim = CIFTLIK_KAMERA.EGIM, yv = (this.camera.fov * Math.PI) / 360;
    const yuk = Math.sin(egim) * uzak, yat = Math.cos(egim) * uzak;
    const ust = yuk / Math.tan(Math.max(0.2, egim - yv)) - yat, alt = yat - yuk / Math.tan(egim + yv);
    const yan = uzak * Math.tan(yv) * this.camera.aspect;
    const pay = (u: number, en: number) => Math.max(0.5, Math.min(en, u - 1.5));
    // Batı/doğu/kuzey/güney payları: yatayda x yanlara, z üst/alta düşer; dikte x üst/alta, z yanlara.
    // ⚠️ Ekranın ALT yarısının yarısını düğmeler kaplar (joystick, alet kutusu, eylem düğmesi): kutunun alt kenarı
    // ekranın dibine kadar inerse kenardaki çocuk düğmelerin ARKASINDA kalır (kapı klibi, 21 Kasım 2026: 55. sn).
    // Alt yönde pay bu yüzden uzanımın yarısıdır (`altU`); öteki yönlerde kenara 1,5 hücre.
    const altU = alt * 0.5 + 1.5;
    const bati = pay(yan + (ust - yan) * yf, 5.2), dogu = pay(yan + (altU - yan) * yf, 5.2);
    const kuzey = pay(ust + (yan - ust) * yf, 4.6), guney = pay(altU + (yan - altU) * yf, 3.4);
    const sinirla = (v: number, a: number, b: number) => (a <= b ? Math.min(b, Math.max(a, v)) : (a + b) / 2);
    return {
      x: MAGARA.x0 + sinirla(ox - MAGARA.x0, S.x0 + bati, S.x1 - dogu),
      z: MAGARA.z0 + sinirla(oz - MAGARA.z0, S.z0 + kuzey, S.z1 - guney),
    };
  }

  /**
   * 📏 Kamera hedefinden ekranın üst (kuzey, `ust`) ve alt (güney, `alt`) kenarına YERDE kaç blok var (yatay ekran yönü,
   * yaw 0). Hedef yerden 0,8 yukarıda (`kamHedef.y`); eğim ve dikey görüş açısından. Telefonda dikey ekranda üst ~20, alt ~11.
   * 📷 KENARDA DURAN KAMERA (kullanıcı, 24 Kasım 2026: *"karakter çok yukarıdaysa kamera biraz aşağıda kalsın, oyuncu gördüğü
   * sahnenin dışına çıksın"*): kamera hedefi bu uzanım kadar içeride durur, ekranın kenarı alanın kenarını yalnız pay kadar
   * geçer (çiftliğin güneyi: `GUNEY_KAM_PAY`, düğmeler yüzünden geniş). Çiftliğin kuzeyinde ve köyün güneyinde ise kenar
   * ekranın içinde bir orana gelince durur (`yerOfset`): kenarın ötesindeki çizili yol görünür, geçiş orada kararmayla olur;
   * çocuk düğmelerin arkasına girmez (denetçi, 24 Kasım 2026). Çiftliğin kuzeyinde yalnız köy yolunun yanında (x 36-48,
   * z < 14; yumuşak geçiş): bahçede ve ana adanın kuzeyinde eski sınır (8). Güneyde her yerde.
   */
  yerUzanim(uzak: number): { ust: number; alt: number } {
    const egim = CIFTLIK_KAMERA.EGIM, yv = (this.camera.fov * Math.PI) / 360;
    const yuk = Math.sin(egim) * uzak + 0.8, yat = Math.cos(egim) * uzak;
    return { ust: yuk / Math.tan(Math.max(0.2, egim - yv)) - yat, alt: yat - yuk / Math.tan(egim + yv) };
  }
  /**
   * Ekranın üstten `oran`ında (0 üst kenar, 1 alt kenar) görünen yer noktası kamera hedefinin kaç blok KUZEYİNDE (eksi: güneyinde).
   * Kenar orana göre durur: çiftliğin kuzey kenarı ≈ %30'da (`KUZEY_KENAR_ORAN`), köyün güney kenarı ≈ %68'de (`KOY_KENAR_ORAN`).
   */
  yerOfset(uzak: number, oran: number): number {
    return yerOfsetiHesapla(uzak, oran, CIFTLIK_KAMERA.EGIM, (this.camera.fov * Math.PI) / 360);
  }

  /** Elma sorusunda kameranın ek uzaklaşması (yumuşak). */
  private tablaKat = 1;
  private kameraGuncelle(dt: number) {
    // 🎚️ Sayılar `CIFTLIK_KAMERA`dan (ayar paneli, `_ciftlikAyar.ts`; varsayılanlar eski satır içi sayılar).
    if (this.camera.fov !== CIFTLIK_KAMERA.FOV) { this.camera.fov = CIFTLIK_KAMERA.FOV; this.camera.updateProjectionMatrix(); }
    // ⚠️ DİKEY EKRANDA UZAKLAŞIR: yatay görüş ~9 blok altına inmesin
    // (412 px telefonda en-boy 0.47 → kamera biraz geri çekilir).
    const yarim = Math.tan((this.camera.fov * Math.PI) / 360);
    // ⚠️ İlk ölçüm 9.5 blok genişlikti — dikey ekranda evin çatısı ekranın
    // yarısını kaplıyordu (ekran görüntüsü). 11 blok + daha dik bakış
    // (12'de karakter ~40 px kalıyordu — çocuk kendi çiftçisini görmeli).
    // Evin içinde oda (9.6 blok) ekranı biraz daha doldursun.
    const oda = this.icerde || this.magarada || this.yaylada || this.labirentte || this.ormanda || this.koyde || this.golgede || this.korude || this.bulmacada || this.mercanda || this.muzede;
    const icOda = this.odaNesnesi();
    // 🪨 Taş Bahçesi: odanın TAMAMI ekrana sığar (geniş odalarda köşedeki çiçek ekranın kenarında, düğmelerin altında kalıyordu).
    const odaGen = icOda ? icOda.gen + 1.4 : this.bulmacada && this.bulmacaOdaV ? Math.max(12.4, this.bulmacaOdaV.gen + 2)
      : this.magarada || this.yaylada || this.ormanda || this.golgede || this.korude || this.mercanda || this.muzede ? 12.4 : this.labirentte ? 11 : 10.2;
    // 🦘 Zıplama pilotu: kamera YAKIN (7 blok) ve çocuğu izler — odanın tamamını gösteren uzak kamerada
    // taşçıklar telefonda ~25 px kalıyordu, kafaya inmeyi gözle seçmek imkânsızdı.
    // 📷 MADENDE TEK KAMERA (`docs/ciftlik-ana-plan.md` §9.1): hep yakın ve çocuğu izler. Eskiden kat
    // 12×10'du ve tamamı ekrandaydı; yaratık çıkınca kamera ayrıca yakına geçiyordu (ani geçiş). Kat
    // 40×32 ızgarada, biçimi kata göre değişir: tamamı zaten sığmaz, keşif hissi de buradan gelir.
    const pilot = this.magarada;
    const yawHedef = this.magarada && this.camera.aspect < 1 ? Math.PI / 2 : 0;
    if (this.kamIlk) this.kamYaw = yawHedef;
    else this.kamYaw += (yawHedef - this.kamYaw) * (1 - Math.exp(-dt * 6));
    if (Math.abs(yawHedef - this.kamYaw) < 0.002) this.kamYaw = yawHedef;
    const yf = Math.min(1, Math.max(0, this.kamYaw / (Math.PI / 2)));   // 0 = yatay ekran · 1 = dik ekran
    // 📐 Odaya sabit kamerada odanın GÜNEY kenarı da ekrana sığar (`guneyeYetenUzaklik`; hedefin z'si aşağıdaki `hz` ile aynı).
    const sabitGuney = this.icerde ? EV_ICI.der / 2 - 0.6 : icOda ? icOda.der / 2 - 0.5 : this.muzede ? MUZE.der / 2 + 0.6
      : this.bulmacada && this.bulmacaOdaV ? this.bulmacaOdaV.der / 2 + 0.6 : null;
    const uzakGuney = sabitGuney === null ? 0 : guneyeYetenUzaklik(sabitGuney + ODA_GUNEY_PAYI, CIFTLIK_KAMERA.EGIM, (this.camera.fov * Math.PI) / 360);
    let uzak = Math.min(this.bulmacada ? 48 : 32, Math.max(oda ? 13 : 17, uzakGuney, (pilot ? 7 : oda ? odaGen : 11) / (2 * yarim * Math.max(0.3, this.camera.aspect)))) * CIFTLIK_KAMERA.UZAK;
    // 🍎 HASAT SAHNESİ (v3): dev ağaç büyürken kamera ağacın önündeki iniş şeridine kayar ve biraz
    // geri çekilir — dev taç, süzülen meyveler ve sepetli çocuk aynı karede kalsın; çocuk sağa-sola
    // koşarken sahne onunla birlikte savrulmasın (yalnız bir kısmını izler).
    let hk = 0, hsx = 0, hsz = 0;
    if (!this.kamOdak && !oda) for (const ag of this.devAgaclar.values()) if (ag.b > hk) { hk = ag.b; hsx = ag.cx; hsz = ag.cz + ag.seritZ; }
    hk = hk * hk * (3 - 2 * hk);
    uzak *= 1 + HASAT_UZAK * hk;
    let ox = this.kamOdak?.x ?? this.oyuncuX, oz = this.kamOdak?.z ?? this.oyuncuZ;
    // 🎯 Elma sorusu: harf levhalarının HEPSİ ve çocuk aynı karede (dar ekranda soldaki levha dışarıda kalıyordu).
    const tk = this.tablalar.length && !this.kamOdak && !oda
      ? tablaKamerasi(hk > 0 ? ox + (hsx - ox) * HASAT_KAM * hk : ox, uzak * yarim * this.camera.aspect, this.tablalar.map((t) => t.x + t.levha.dx), this.oyuncuX) : null;
    this.tablaKat += ((tk?.kat ?? 1) - this.tablaKat) * (1 - Math.exp(-dt * 8));
    uzak *= this.tablaKat;
    // ⚠️ KENAR SINIRI GÖRÜŞ GENİŞLİĞİNDEN: sabit "W − 9" telefonda (görüş ±5.5
    // blok) iskelenin ucundaki çocuğu ekranın DIŞINDA bırakıyordu — oltası da.
    // Haritanın dışında okyanus düzlemi var: 2 blok taşmak serbest (şamandıra görünsün).
    const yariGen = Math.min(W / 2, uzak * yarim * this.camera.aspect - 1.5);
    // 🏗️ Yerleştirme gölgesi açıkken kamera çocukla gölgenin ortasına bakar (güneye bakınca 6×6 ağıl ekranın altında kalıyordu).
    if (!this.kamOdak && this.binaGolge?.visible && this.binaGolgeMerkez) { ox = (ox + this.binaGolgeMerkez.x) / 2; oz = (oz + this.binaGolgeMerkez.z) / 2; }
    if (hk > 0) { ox += (hsx - ox) * HASAT_KAM * hk; oz += (hsz - HASAT_KAM_GERI - oz) * HASAT_KAM * hk; }
    if (tk) ox = tk.x;
    const mk = pilot ? this.magaraKamHedefi(ox, oz, uzak, yf) : null;
    // 📷 Kenarda duran kamera (`yerUzanim`): kuzeyde yalnız köy yolu tarafında (x ≳ 38), güneyde her yerde.
    const uz = this.yerUzanim(uzak);
    const ara = (v: number) => Math.min(1, Math.max(0, v));
    const kuzeyW = ara((ox - 36) / 2) * ara((48 - ox) / 2) * ara((14 - oz) / 2), kw = kuzeyW * kuzeyW * (3 - 2 * kuzeyW);
    const kuzeyMin = 8 + (this.yerOfset(uzak, KUZEY_KENAR_ORAN) - 8) * kw, guneyMax = Math.max(kuzeyMin, D + GUNEY_KAM_PAY - uz.alt);
    // Evin içinde kamera ODAYA sabit (oda tek ekrana sığar), ada sınırları uygulanmaz.
    let hx = this.icerde ? EV_ICI.x0 + EV_ICI.gen / 2 : icOda ? MUZE.x0 + icOda.gen / 2 : this.muzede ? MUZE.x0 + MUZE.gen / 2
      : mk ? mk.x
      : this.magarada ? MAGARA.x0 + MAGARA.gen / 2 : this.yaylada ? YAYLA.x0 + YAYLA.gen / 2
      : this.labirentte ? Math.min(LABIRENT.x0 + LABIRENT.n - 5, Math.max(LABIRENT.x0 + 5, ox))
      : this.ormanda ? Math.min(ORMAN.x0 + ORMAN.gen - 6.2, Math.max(ORMAN.x0 + 6.2, ox))
      : this.koyde ? Math.min(KOY.x0 + KOY.gen - 5.5, Math.max(KOY.x0 + 5.5, ox))
      : this.golgede ? Math.min(GOLGE.x0 + GOLGE.gen - 4.6, Math.max(GOLGE.x0 + 4.6, ox))
      : this.korude ? Math.min(KORU.x0 + KORU.gen - 6.2, Math.max(KORU.x0 + 6.2, ox))
      : this.mercanda ? Math.min(MERCAN.x0 + MERCAN.gen - 6.2, Math.max(MERCAN.x0 + 6.2, ox))
      : this.bulmacada && this.bulmacaOdaV ? BULMACA.x0 + this.bulmacaOdaV.gen / 2
      : Math.min(W - yariGen, Math.max(yariGen, ox));
    let hz = this.icerde ? EV_ICI.z0 + EV_ICI.der / 2 + 0.6 : icOda ? MUZE.z0 + icOda.der / 2 + 0.5 : this.muzede ? MUZE.z0 + MUZE.der / 2 - 0.6
      : mk ? mk.z
      : this.magarada ? MAGARA.z0 + MAGARA.der / 2 + 0.4
      : this.yaylada ? Math.min(YAYLA.z0 + YAYLA.uzun - 4, Math.max(YAYLA.z0 + 5, oz))
      : this.labirentte ? Math.min(LABIRENT.z0 + LABIRENT.n - 3, Math.max(LABIRENT.z0 + 4, oz))
      : this.ormanda ? Math.min(ORMAN.z0 + ORMAN.uzun - 3, Math.max(ORMAN.z0 + 4, oz))
      : this.koyde ? Math.min(Math.max(KOY.z0 + 3.5, KOY.z0 + KOY.uzun + this.yerOfset(uzak, KOY_KENAR_ORAN)), Math.max(KOY.z0 + 3.5, oz))
      : this.golgede ? Math.min(GOLGE.z0 + GOLGE.der - 3, Math.max(GOLGE.z0 + 4, oz))
      : this.korude ? Math.min(KORU.z0 + KORU.der - 3, Math.max(KORU.z0 + 4, oz))
      : this.mercanda ? Math.min(MERCAN.z0 + MERCAN.uzun - 3, Math.max(MERCAN.z0 + 4, oz))
      // Oda ekranın biraz aşağısında: üst sıra (kapı, köşe çiçekleri) üstteki kartların ve sağ sütunun altında kalmasın.
      : this.bulmacada && this.bulmacaOdaV ? BULMACA.z0 + this.bulmacaOdaV.der / 2 - 0.6
      : Math.min(guneyMax, Math.max(kuzeyMin, oz));
    // 🦅 Yerleştirme kipinin kuşbakışı: hedef, uzaklık ve eğim normal kameradan kuşbakışına yumuşakça karışır (`kusK`,
    // yumuşak adım); kip kapanınca aynı yoldan çocuğa döner. Kip açıkken takip hızlı: parmakla kaydırma gecikmesin.
    // 💬 Konuşma bandı açıkken odaya sabit kamera çocuğu bandın üstünde tutar (müze girişinde Müzeci konuşurken).
    if (sabitGuney !== null) hz = bantliHedefZ(hz, this.oyuncuZ, this.altPerde, uzak, CIFTLIK_KAMERA.EGIM, (this.camera.fov * Math.PI) / 360);
    if (this.kusBakis && !oda) this.kusSon = { ...this.kusBakis };
    const kusHedef = this.kusBakis && !oda ? 1 : 0;
    this.kusK += (kusHedef - this.kusK) * (1 - Math.exp(-dt * KUS.GECIS));
    if (Math.abs(kusHedef - this.kusK) < 0.002) this.kusK = kusHedef;
    const kk = this.kusK * this.kusK * (3 - 2 * this.kusK);
    if (kk > 0) {
      hx += (this.kusSon.x - hx) * kk; hz += (this.kusSon.z - hz) * kk;
      uzak += (this.kusSon.uzak - uzak) * kk;
    }
    this.karartmaGuncelle(dt);
    if (this.kamIlk) { this.kamHedef.set(hx, ZEMIN_Y + 0.8, hz); this.kamIlk = false; }
    const k = 1 - Math.exp(-dt * (kusHedef ? Math.max(CIFTLIK_KAMERA.TAKIP, 14) : CIFTLIK_KAMERA.TAKIP));
    this.kamHedef.x += (hx - this.kamHedef.x) * k;
    this.kamHedef.z += (hz - this.kamHedef.z) * k;
    // KAMERA_EGIM, ~55° aşağı (ürün düzlemleri de bu açıyla kameraya döner); kuşbakışında `KUS.EGIM`e (≈ 72°) dikleşir.
    const egim = CIFTLIK_KAMERA.EGIM + (KUS.EGIM - CIFTLIK_KAMERA.EGIM) * kk;
    const yatayUzak = Math.cos(egim) * uzak;
    this.camera.position.set(this.kamHedef.x + Math.sin(this.kamYaw) * yatayUzak, this.kamHedef.y + Math.sin(egim) * uzak, this.kamHedef.z + Math.cos(this.kamYaw) * yatayUzak);
    this.camera.lookAt(this.kamHedef);
    // ⚠️ SARSINTI TAKİPTEN SONRA eklenir (yumuşatma onu geri emmesin); yalnız konum, dönüş yok.
    const so = this.sarsinti.ofset();
    this.camera.position.x += so.x;
    this.camera.position.y += so.y;
    const fog = this.scene.fog as THREE.Fog;
    fog.near = uzak + 10; fog.far = uzak + 45;
  }

  dispose() {
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = (m as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    });
    _kutuGeo.forEach((g) => g.dispose()); _kutuGeo.clear();
    _matOnbellek.forEach((m) => m.dispose()); _matOnbellek.clear();
    // 🎯 Hedef önizleme (tur 60): sahnede takılı olmayan simge malzemeleri ve resimleri, iki çizgi malzemesi.
    this.hedefSimgeMat.forEach((m) => { m.map?.dispose(); m.dispose(); }); this.hedefSimgeMat.clear();
    this.okSimgeMat.forEach((m) => { m.map?.dispose(); m.dispose(); }); this.okSimgeMat.clear();
    this.hedefDuz.dispose(); this.hedefKesikMat.dispose();
    this.magaraCizim?.dispose(); this.magaraCizim = null;
    this.atlasTex.dispose();
    this.suTex.dispose();
    this.renderer.dispose();
  }
}

