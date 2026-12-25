// 🌾 KELİME ÇİFTLİĞİ — blok dünyada çiftlik (ek · sula · topla · sat · dost ol).
//
// Tür: rahat çiftlik/yaşam oyunu (Stardew Valley, Pokopia, Animal Crossing'in
// türü — araştırma ve kararlar `docs/ciftlik-tasarim.md`). ÖZGÜN bir oyun:
// harita, karakterler, "Pıtırcıklar" ve bütün dokular bize ait (dokular kodla).
//
// DOSYALAR: `_ciftlikHarita` (ada + yürünebilirlik) · `_ciftlikMantik` (kurallar,
// saf) · `_ciftlikSoru` (öğrenme köprüsü) · `_ciftlikDoku` (piksel dokular) ·
// `_ciftlikSahne` (three.js). Bu dosya yalnız döngüyü, girdiyi ve HUD'u kurar.
//
// ÖĞRENME: 🐾 Pıtırcık sohbeti, altın elma, maden ve balık SESLE sorulan sorulardır;
// ürün toplayınca adı ("carrot") dinletilir. ✨ Parıltılı ekin soru SORMAZ (8 Kasım
// 2026'dan beri dev ürün olur, topraktan çekilir — `DevCek`). Ayrıntı `_ciftlikSoru.ts`.
//
// ⚠️ KONTROL TEK DÜĞME: büyük düğme önündeki şeye göre çapala / ek / sula /
// topla / konuş / uyu / pişir / balık tut olur — alet seçimi yok (3-11 yaş).
// Ekrana dokunmak da oraya yürüyüp aynı işi yapar.
//
// İÇERİK (~10 saat): 4 mevsim × 7 gün + şenlikler (Pıtırcık neşesi + saklı şey
// avı), 18 ekin, Doğu Adası (köprü, meyve bahçesi, arı kovanları, iskele, deniz),
// yakala-tanı-bırak balıkçılık (mini oyun + 4 olta), mutfak (12 tarif), ev içi
// (günlük hediye, takvim, süsler), koyun/at/evcil dost, 8 Pıtırcık (işlerini
// sabah gösterisinde yaparlar), koleksiyon defteri ve 6 bölümlük 61 görev.
// Kazanılan her şeyin RESMİ HUD'daki yerine uçar (ödül uçuşu).
// Ayrıntı `docs/ciftlik-tasarim.md`.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type WheelEvent as RWheelEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Maximize, Minimize, Volume2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { sfx } from "@/lib/juice";
import { titre } from "@/lib/titresim";
import { ezilmeUzama, hareketKatsayisi } from "@/lib/gameFeel";
import { getZorluk, sureIcin, type Zorluk } from "@/lib/zorluk";
import { oyunBitti } from "@/lib/oyunSonucu";
import { gurultu, gurultuDongusu, kayanTon, playItem, playSfx, primeAudio, tone, type SurekliSes } from "@/lib/audio";
import { kartResmi } from "@/lib/kartResmi";
import { soruIzni, soruSoruldu, soruCevaplandi, soruZamanAsimi, type SoruKaynagi } from "@/lib/soruTemposu";
import { getActiveStudent } from "@/lib/students";
import { useLockBodyScroll } from "@/hooks/useLockBodyScroll";
import { useSecenekTuslari } from "@/lib/klavye";
import { bulutKayitOyunu } from "@/lib/bulutIlerleme";
import { EmojiView } from "@/components/EmojiView";
import { kostebekYerleri, kostebekTemas, kostebekKilidi } from "./_ciftlikKostebek";
import { OkunurMetin } from "@/components/OkunurMetin";
import { adi, type IkiDil } from "./_ciftlikDil";
import type { ContentItem, Lang } from "@/data/types";
import { M3, S3, KULCE_AD_EN, SATICI_BASLIK_IKI, SEKME_EN, DEFTER_GRUP_EN } from "./_ciftlikMetin3";
import { BOLUMLER_EN, muzeAdEn, gunlukMetni } from "./_ciftlikMantik";
import {
  agilKapisi, BINALAR, BINA_SIRASI, binaAl, binaBoyu, binaBuyut, binaBuyutulurMu, binaKurulumda, binaKurulurMu, binaVarMi, binaYapimKalan,
  binaYerKademesi, HAYVAN_BINASI, sonrakiKademe, EV_ONU, YAPIM_SES_MENZIL, yapimSesGucu, yerlestirmeBitir, yerlestirmeCevir, yerlestirmeDokun, yerlestirmeEngeli, kuruluYapilar, yapiKonumu, bosYapiIndisi, type BinaTur, type BinaYerlestirme,
} from "./_ciftlikBina";
import { ekranZeminNoktasi, golgeOrtasi, kipBaslat, kusUzakAraligi, kusUzakligi, kusMerkezSinirla, KUS, yerNedenSimgesi, YerlesJest, type JestGoz } from "./_ciftlikYerlesKipi";
import { madenAdEn } from "./_ciftlikMagara";
import { elifbaDili as getGameLang } from "./_ciftlikDil";
import { ozelAdIlgi } from "@/lib/turkce";
import { KILIT30_MS } from "./_perf";
import { goruntuKur, goruntuCanli, goruntuDinle, goruntuModu, GORUNTU_BILGI, GORUNTU_MODLARI, goruntuModuAyarla, type GoruntuModu } from "./_ciftlikGoruntu";
import {
  haritaKur, KOY_YOLU, KOY_TETIK_Z, golKenariMi, yolBul, serbestBolgedeMi, bolgeKareleri, ILK_TARLA_YERI, W as ADA_W, D as ADA_D, senlikSaklamaYerleri, kesifYerleri, etkinlikYerleri, NOKTALAR, ZEMIN_Y, EV_YERLERI, MEYVE_SLOTLARI, KOVAN_SLOTLARI, PITIR_IDLERI,
  elmaMerkez, ELMA_KUTUK, ELMA_TACI_NORMAL, haritadaMi,
  type Harita, type PitirId,
} from "./_ciftlikHarita";
import {
  EKINLER, EKIN_SIRASI, URUNLER, HAYVANLAR, PITIRLER, DOST_KALP, GOREVLER,
  KALP_AZAMI, KALP_OLAYLARI, EN_IYI_DOST_ODUL, dostSohbetOdulu, kalpAlabilirMi, sevdikleri, verilecekHediye, hediyeIkonu, pitirGuclu,
  kayitCoz, kayitOku, GOC_YEDEK_EK, BOZUK_YEDEK_EK, yeniDurum, KAYIT_ANAHTARI, kareEylemi, hayvanSev, capala, ek, sula, hasatEt, parlakHasatBitir,
  kovaDoldur, sat, satinAl, dukkanListesi, hayvanAzami, siparisTeslim, eldekiAdet, gunuBitir, gorevKontrol,
  sepetParcaKoy, sepetParcaHazirMi, sepetParcaIlerleme,
  ormanHayvanGor, ormanKacti, ormanTopla, baykusOdul, baykusBugunMu,
  golgeDostEt, golgeSoruOdul, golgeKatGecti, koruTopla, pinarOdul, pinarBugunMu,
  gununEtkinligi, etkinlikBul, etkinlikGunuMu, bulmacaCozuldu, bulmacaSoruOdul, yarinHavasi, copTopla, resifTani,
  dogumGunuOlan, dogumGunuMu, dogumGunuBonus, tuccarGunuMu, tuccarTeklifleri, tuccardanAl, tuccardanAlindiMi,
  denizanasiGecesiMi, denizanasiVakti, denizanasiIzle, derbiGunuMu, derbiTutus,
  aktifGorev, aktifGorevIndisi, gorevBittiMi, gorevKimligi, simdikiGrup, gerideKalanGorevler, gorevBekletirMi, gorevTakipEt, acikGrupSayisi, GOREV_OGRETICI,
  enerjiHarca, enerjiYeterMi, yorgunMu, yildizMeyvesiVer,
  MUZE_SALONLARI, MUZE_TOPLAM, muzeIkon, muzeAd, muzeSalonOf, muzeBagislanabilir, muzeBagisla,
  DIYAR_GOREVLERI, kardanAdamBitti, kardanKosesi, diyarKontrol, diyarBittiMi, kisHediyeGunuMu, kisHediyeKime, kisHediyesiVerildiMi, kisHediyesiVer, aktifGuc, enerjiAzamiD, ye, yenebilirMi, yemekEnerjiDegeri, yemekGucuOf, oturDinlen, bitenGorevSayisi, pitirGelisKontrol, kalpVer, besle, besleyebilirMi, hayvanTopla, agacSalla,
  agacMeyveVarMi, seviyeOf, seviyeIlerleme, sepetToplami, sepetDegeri, anahtarCoz, anahtarFiyati,
  tarlaKaresiMi, tarlaSayiYazisi, tarlaKareSayisi, tarlaSiniri, cimenEk, kareAl, olgunMu, soruSay, xpEkle, saatYazisi, sayacAl, sepeteEkle, SEVIYE_ACILIM, kisaGunMu, GUN_ISIGI,
  MEVSIMLER, MEVSIM_GUN, mevsimOf, mevsimGunu, senlikMi, SENLIKLER, YEMEKLER, YEMEK_SIRASI, CANLILAR, EVCILLER,
  DEFTER, DEFTER_TOPLAM, BOLUMLER, MEYVELER, aletKareleri, capaEni, kovaEni, fiskiyeKur, bahceDurumu,
  fidanDik, meyveTopla, ilkFidan, kovanKur, balTopla, evcilTeklifiMi, evcilSahiplen, canliSec, canliYakala,
  HAMAM_SEVIYE, HAMAM_FIYAT, dukkanSaticisi, pisirebilirMi, tarifUstasiMi, tarifBiliniyorMu, tarifBul, tarifKontrol, tarifIlerleme, TARIF_SARTLARI, TARIF_YERINE_ALTIN, pisir, geceKontrol, binisSay, dostMu, agacMeyveVarMi as elmaVarMi, dostlar, dinamikEngel,
  OLTALAR, DEKORLAR, hediyeVarMi, YAPILAR, YAPI_SIRASI, yapiKur, yapiVarMi, samanKoy, caliSamaniKoy, caliSamaniYeri, hayvanUrunAdet, SAMAN_AZAMI, CIVCIV_TESEKKUR,
  KESIFLER, KESIF_SAYI, MEVSIM_KESIF, kesifTuru, gununKesfi, kesifTopla, hazineKaz, gununIsleri, isIlerleme, gunlukKontrol, GUNLUK_ODUL_TABAN, GUNLUK_ODUL_SEVIYE, hediyeAc, SENLIK_AV, SENLIK_AV_SAYI, senlikAvi, senlikAvBul,
  type CiftlikDurum, type HayvanTuru, type EkinId, type KareEylemi, type GunOzeti, type DukkanId, type UrunId,
  type YemekId, type CanliId, type EvcilTuru, type GorevTanimi, type DukkanKategori, type DukkanUrunu, type DekorId, type Mevsim, type YapiId, type KesifTur,
} from "./_ciftlikMantik";
import {
  soruKur, soruAcikMi, tazeDokunusMu, cevapYaz, soruSesiCal, urunKelimesi, SORU_SONUC_MS, type CiftlikSorusu,
} from "./_ciftlikSoru";
import { CIFTLIK_KART_OLCEK, CiftlikSahne, type Varlik } from "./_ciftlikSahne";
import { OYUNCU_GORUNUMLERI, oyuncuGorunumOku, oyuncuGorunumYaz, oyuncuGorunumu, type OyuncuGorunum } from "@/lib/karakter";

/**
 * 💥 Taşçık çarpmasının SES ve HUD ayarları (görüntüsü `_ciftlikSahne.ts` → `CARPMA`). Kural (kalp, dokunulmazlık,
 * isabet) değişmez. Ses tok bir çizgi film "bom"u: aşağı kayan üçgen + boğuk gürültü; telefon hoparlörü 700 Hz
 * altını basmadığı için gövde orta bantta, dip yalnız destek.
 */
const CARPMA_SES = {
  kayan: { bas: 620, son: 170, dur: 0.24, type: "triangle" as OscillatorType, gain: 0.12 },
  puf: { dur: 0.26, bas: 2600, tepe: 900, son: 220, q: 1.2, gain: 0.1 },
  dip: { frek: 120, dur: 0.22, gain: 0.08 },
} as const;
/** HUD: kalplerin sallanması ve giden kalbin küçülmesi (sn); ekran kenarının tek yumuşak kırmızımsı parlaması (≤ 0,25 sn). */
const CARPMA_HUD = { sallaSn: 0.4, gidenSn: 0.55, kenarSn: 0.24 } as const;
import { cekYeri } from "./_ciftlikCek";
import { useYuzenJoystick } from "@/hooks/useYuzenJoystick";
import { ekranBolgesi } from "./_ciftlikGirdi";
import { DOKUNUS_AZAMI_MS } from "@/lib/yuzenJoystick";
import { AyarDugmesi } from "@/components/AyarDugmesi";
import { ayarPaneliAcik, ayarPaneliAcmaIste, gelistiriciAyarAc } from "@/lib/ayarPaneli";
import { testToolsEnabled } from "@/lib/testUnlock";
// 🛗 Asansör ÖRNEKLERİ (yalnız seçim için; kullanıcı seçene kadar main'e çıkmaz): 3B biçim + kat seçme ekranı.
import { asansorBagla, asansorIleGit, eskiAsansorSeciminiSil } from "./_ciftlikAsansor";
import { AsansorPanel } from "./_ciftlikAsansorSecim";
import { ciftlikHisiKur, CIFTLIK_JOY } from "./_ciftlikAyar";
import { YuzenJoystick, JoystickIpucu } from "@/components/YuzenJoystick";
import { balikBaslat, balikAdim, balikIcerdeMi, ZORLUK_HIZ, oltaSuyu, samandiraYeri, type BalikOyunu, type BalikAyari } from "./_ciftlikBalik";
import { EV_ICI, EV_ESYALARI, esyaVarMi, esyaOnu, evdenCiktiMi, type EvEsya } from "./_ciftlikEv";
import type { DigerSablon, MeyveSablonu } from "./_ciftlikModel";
import {
  MAGARA_SEVIYE, MAGARA_KAT, MADEN_SIRASI, MADEN_FIYAT, madenBirimFiyat, madenSat, KAT_BICIM_AD, katBicimi, arenaOdulu, ARENA_ODUL, KRISTAL_KELIME, ATOLYE, atolyeSaticisi, magaraAc, magarayaGir, magaradanCik as magaraDurumCik, gunceKat,
  KUYU_SON, hucreKir, madenEkle, soruPatlat, kucukPatlat, KOSTEBEK_KAZI, soruTasiBitti, yurumeAdimlari, tasaAdim, merdivenIn, cesmeDokun, kalbiDokun, bocekYakala, vurusSayisi, kirilirMi, dinlenmeMi, tascikKatiMi, tascikSayisi,
  asansorleGit, asansorVarMi, asansorVarisYeri, kuyuAgzindanIn, onSalonKati, onSalonMu, ON_SALON_KAT, ON_SALON_MERDIVEN, ASANSOR_YERI, sandikAc, sandikAcildiMi, bolgeOf, sandikKatiMi,
  madenIkon, madenAd, madenAdet, atolyeEngel, atolyeYap, hucreYurunur, hxz, hix, MAGARA,
  type Kat, type MadenId, type KristalRenk, type AtolyeId,
} from "./_ciftlikMagara";
import { tascikKur as tascikUret, tascikAdim, carpmaSonrasi, bastiMi, degdiMi, miknatisHedefi, bas as tascikBas, TASCIK, ZIPLA_HIZ, SEKME_HIZ, type Tascik, ziplaYardimi, ziplaCekimi, tascikTuruSec, TASCIK_TURLERI, KALP, kalpAzami, kalpCarp, DOVUS, dovusKartlilari, dovusYen, dovusDurdur, levhalar, levhaUzak, dovusTemas, dovusKilidi, dovusYaklasma, type Levhali } from "./_ciftlikZipla";
import { getAge } from "@/lib/age";
import { tamEkranAc, tamEkranKapat, tarayiciDestekler, tarayiciTamEkranda, yerelMi } from "@/lib/tamEkran";
import {
  YAYLA_SEVIYE, yolUret, YOL_ENGELLERI, yaylaAcikMi, yaylaBugunMu, yaylaTamam, suruOf, HUYLAR, huyOf,
  kurtOrtadaMi, kurtOturur, kurtGecesiMi, kurtKov, kurtYemVer, kurtYemVerebilirMi, kurtSev, KURT_SAAT, KURT_EHLI_YEM,
  kacanTavuklar, tavukKacakMi, tavukYakala, ritimYesil, ibre, ritimBonus, RITIM_PERIYOT, YAYLA, type Yol,
} from "./_ciftlikCoban";
import { ciftlikMuzik, ruhSec, MUZIK_KADEMELERI, type Jingle, type MuzikRuhu } from "./_ciftlikMuzik";
import {
  elmaYagmuru, elmaOtoListesi, otoListesi, bahceYagmuru, elmaSoruluMu, bahceSoruluMu, soruTablaYerleri, tablaUygun,
  yerdenTopla, havadaYakala, altinElma, kargalar, kargaSaatiMi, kargaKov, KARGA_ODUL, kotuMu, type DusenElma,
} from "./_ciftlikBahce";
import {
  SENLIK_OYUNLARI, OYUN_BILGI, MADALYA, TEZGAHLAR, PARKUR, KARDAN, LABIRENT, senlikOyunBitir, oynandiMi,
  kasikSallanti, kasikDerece, cuvalAdim, cuvalDerece, labirentUret, labirentDerece, sergiSec, lix,
  kardanYeni, kardanEtkinHedef, kardanGriHedef, ciftlikDugmeSec, kardanKipi, kardanTopDonus, kardanTopYerleri, kardanKaidede, kardanEylem, kardanBirak, kardanKare, kardanGosteriSonu, kardanSiradaki, kardanGosteriGerekli, kardanTopYuksekligi, kardanKoy, KARDAN_GOSTERI, KARDAN_TABAN, KARDAN_KAIDE_Y,
  type SenlikOyunId, type Derece, type Labirent, type KardanHedef, type KardanOyun, type KardanSonuc,
} from "./_ciftlikSenlik";
import { ParentGate } from "@/components/ParentGate";
import {
  DENEME_YEDEK_EK, DENEME_UZUN_BASIS_MS, denemeSenaryosu, denemeBolumleri, kayitOzeti,
  denemeVeliTaze, denemeKisayolAcik, denemeKisayolYaz, denemeVeliGecti, bekleyenDenemeAdimi, denemeAdimiYaz, type DenemeId, GUNCELLEMELER, GUNCELLEME_GORUNEN } from "./_ciftlikDeneme";
import { OYUN_MODLARI, MOD_BILGI, zindanVarMi, varsayilanMod, gunSuresiSn, type OyunModu } from "./_ciftlikMod";
import { KOY, KOY_MADEN, KOY_TEZGAHLARI, KOY_TEZGAH_SIRASI, TEZGAHCILAR, tezgahciYeri, koySat, koyDegeri, koySatBir, koySepeti, koyVitrin, koyAl, VITRIN_STOK, type KoyAlici, hamamKapisinda, hamamKullan, hamamVarMi, hamamBugunKullanildiMi, koyFazla, tezgahciYerindeMi, KOMSULAR, KOY_SANDIKLARI, KOY_MUZE_ONU, KOY_PANO, yakinKomsu, komsuKonumu, komsuKapisinda, muzeKapisinda, yakinSandik, koySandikAc, komsuZiyaret, komsuBugunZiyaretMi, type KoyTezgah, type KomsuId } from "./_ciftlikKoy";
import { KAYNAKLAR, KAYNAK_SIRASI, KOY_KUTUKLERI, bedelGirdileri, bedelIkon, bedelAdet, bedelYeterMi, yildizKazan, yakinKutuk, kutukVur, kutukEngel, kutukInenVurus, kesilenKutukler, KOY_AGACLARI, yakinAgac, agacVur, agacInenVurus, kesikAgaclar, yakinCiftlikAgaci, ciftlikAgacVur, ciftlikAgacInenVurus, kesikCiftlikAgaclari, KAYNAK_FIYAT, kaynakSat, type Bedel, type KaynakId } from "./_ciftlikKaynak";
import { sahneGor, acilisGerekli, anitSahnesi, dostSahnesi, dostSahneKimligi, bekleyenDostSahneleri, KONUSANLAR } from "./_ciftlikHikaye";
import { pitirSozu } from "./_ciftlikPitirSoz";
import { KOY_OLAYI, ANIT_GOSTERI_SN, anitOlayi, acilisOlayi, acilisYerleri, dostOlayi, dostDonusYolu, ciftlikIzgarasi, olayAlani, OLAY_KOKEN, olayBaslat, olayIlerle, olayKareSuresi, olayDokun, olayGec, olayOdak, olayDonusYolu, olayUcusYolu, durgunMu, soruAcilabilir, kardanGosteriOlayi, kardanGostereniSec, kaideDisiDonusYolu, kartopuCanlanmaOlayi, canlanmaInisi, CANLANMA_ISARET, KARDAN_GOSTERI_NESNE, type Olay, type OlayOynatici, type OlayReplik, type BantReplik, OLAY_TAZE_SN } from "./_ciftlikOlay";
import { PencereKabugu } from "./_ciftlikPencere";
import { HASAT_SORU, hasatSoruKareleri, hasatBonusu, oncelikliKart, oncelikliNokta, seciliKart, kartDokunusu, kartaDokunulurMu } from "./_ciftlikHasatSoru";
import { bantBedeli, bantKaymasi, bantYeriSec, type BantYeri } from "./_ciftlikBantYeri";
import { kartaBineniGizle, kartsizYer, odulKutulari, ritimKutusu, yaziKutusu } from "./_ciftlikKartKoru";
import { siradanAl, sirayaKoy, type BekleyenBildirim } from "./_ciftlikBildirim";
import { HAYVAN_SORU, hayvanSoruAdaylari, hayvanSoruKur, hayvanToplamaKarari, hayvanCevabi, hayvanSoruBitmeli, oncelikliHayvan, type HayvanKart } from "./_ciftlikHayvanSoru";
import { kovanSoruAdaylari, kovanSoruBitmeli, kovanToplamaKarari, oncelikliKovan } from "./_ciftlikKovanSoru";
import { useSubscription } from "@/hooks/useSubscription";
import { BOLUMLER as YOL_BOLUMLERI, aktifBolum, bolumIlerleme, bitenBolumSayisi, bolumKontrol, bolumOdulu, siradakiHedef } from "./_ciftlikBolum";
import { YABANI, yabaniVarMi, yabaniSimdi, yabaniBoy, araziEngel, araziGereken, araziVur, yabaniInenVurus, enerjiIsterMi, araziUstaTemizle, isAlaniMi } from "./_ciftlikArazi";
import { DEV_ENGEL_TUR, DEV_ENGEL_METIN, aktifDevEngeller, devEngelAcilistaBiten, devEngelBul, devEngelCalisiliyorMu, devEngelIsBaslat, devEngelIslenirMi, devEngelKalan, devEngelKaldirEngel, devEngelKaresi, devEngelOrtasi, devEngelSimgeYuksek, devEngelYuksek, ustaninIsi } from "./_ciftlikDevEngel";
import { MadenResmi, KulceResmi } from "./_ciftlikIkon";
import { veriKur, veriTik, veriKapat, veriDevam, type VeriGonder } from "./_ciftlikVeri";
import { huniOyun, huniHemenGonder } from "@/lib/huni";
import { KISILER } from "./_ciftlikKisi";
import { IC_MEKANLAR, icKapisinda, icKisiYakinMi, oduncuZiyaret, ODUNCU_SOZLERI, type IcId } from "./_ciftlikIcMekan";
import { bakisHedefiSec, kareSinifi, sabitYerAlaninda, tuccarUzakligi } from "./_ciftlikHedefSec";
import { BINA_ODALARI, ODA_BINASI, binaEsyaOdadaBas, binaEsyaTanimi, binaKapiHedefi, odaHedefiSec, saticiBinaEsyalari, saticidanBinaEsyaAl, urunluHayvanOku, type BinaEsyaSatici, type BinaIcId, type IcBinaTur } from "./_ciftlikBinaIci";
import { KULCE_SIRASI, KULCE_AD, KULCE_CEVHER, KULCE_ODUN, kulceAdet, kulceBirimFiyat, ocakEnCok, ocakHazirMi, ocakBaslat, ocakAl, kulceSat, type KulceId } from "./_ciftlikKulce";
import { HAMAM_YONERGE, HAMAM_DINLENME_SN, hamamSoyunmaOnunde, hamamDusAltinda } from "./_ciftlikHamam";
import { ONARIMLAR, KOY_ANITLARI, ONARIM_GUNLERI, onarimEngel, onarimBedeli, onarimBaslat, insaatKontrol, insaatKalanGun, anitYakinMi, siradakiOnarim, onarildiMi, onarilanSayisi, type OnarimId } from "./_ciftlikOnarim";
import { GUNLUK_EK, GUNLUK_YERLER, GUNLUK_YER_IKON, gunlukYeni, gunlukTik, gunlukSoru, gunlukKapat, gunlukOku, gunlukEkle, gunlukOzet, gunlukSaatYazi, type GunlukYer } from "./_ciftlikGunluk";
import {
  GOLGE, KORU, KORU_PINAR, KORU_BOCEK, FENER, KALP_KORUMA, golgeKatUret, golgeGecer, girisKati, koruUret, koruBugun,
  type GolgeKat, type Koru,
} from "./_ciftlikGolge";
import { ZINDAN } from "./_ciftlikMod";
import { MUZECI, MUZE_EV_KAPISI, MUZE, MUZE_MASA, MUZE_MASA_ONU, MUZE_SALON_BILGI, MUZE_SALON_SIRASI, MUZE_ESIKLERI, MUZE_ESIK_ODUL, MUZE_TAMAM_ODUL } from "./_ciftlikMuze";
import { GUCLER, HIZ_KAT, YORGUN_YURUYUS, BALIKCI_EK, YILDIZ_KAYNAKLARI, isDururMu, type EnerjiIs, type GucTur } from "./_ciftlikEnerji";
import { DOGUM_GUNLERI, DERBI_HEDEF, TUCCAR_GUNLERI, DENIZANASI_GUNU, DERBI_GUNU, DERBI_MEVSIMLERI } from "./_ciftlikTakvim";
import { MERCAN, MERCAN_YERLERI, MERCAN_ODUL, DALIS_YERI, TANIMA_YAKIN, MASKE_SEVIYE, resifCanlilari, type ResifCanli } from "./_ciftlikMercan";
import { BULMACA, ODA_SAYISI, odaKur, girisOdasi, zeminMi as odaZeminMi, tasVarMi, BAHCE_SORU, sikistiMi, bahceBugunBittiMi } from "./_ciftlikBulmaca";
import { ETKINLIKLER, ETKINLIK_GUNU, ETKINLIK_SAYI, ETKINLIK_ODUL, etkinlikBasladiMi } from "./_ciftlikEtkinlik";
import {
  ORMAN, ORMAN_KAPISI, ORMAN_CIKIS, ORMAN_HAYVANLARI, ORMAN_TOPLAMA, ORMAN_ODUL, BAYKUS_AGACI, BAYKUS_ONU, DERIN_ONU, BAHCE_ONU, KACIS_AZAMI,
  ormanUret, ormanBugun, ormanGecer, type Orman,
} from "./_ciftlikOrman";
import { KOY_ODALARI, sepetTamamMi, odaTamamMi, acilisVarMi, type SepetParca } from "./_ciftlikSepet";
// 🌐 Kol C2 (eylemYap → JSX dönüşü arası metinler): tablo + İngilizce kardeş tablolar.
import { M2, m2 } from "./_ciftlikMetin2";
import { cdil } from "./_ciftlikDil";
import { HAMAM_YONERGE_EN } from "./_ciftlikHamam";
import { ODUNCU_SOZLERI_EN } from "./_ciftlikIcMekan";
import { KAT_BICIM_AD_EN } from "./_ciftlikMagara";
import { YILDIZ_KAYNAKLARI_EN } from "./_ciftlikEnerji";
// 🌐 Kol C1 yazıları (dosyanın başından `eylemYap`'a kadar). Takma adlar, öteki kolların aynı içe aktarımıyla çakışmasın diye.
import { cdil as cdil1, adi as adi1, type IkiDil as IkiDil1 } from "./_ciftlikDil";
import { DUGME, DUGME_SABLON, YAZI, SABLON } from "./_ciftlikMetin1";
import { DugmeSesDugmesi } from "./_ciftlikDugmeSesDugmesi";
import { SEVIYE_ACILIM_EN as SEVIYE_ACILIM_EN1 } from "./_ciftlikMantik";
import {
  uyariSuz, sallaBuyukMu, sallaKareleri, hedefSimgesi, kareOnizlemeVarMi, kaynakSifirla, KARE_EKSIK_SIMGE, ALET_EKSIK_SIMGE, aletEksikSimge, COZUM_OKU_MS, COZUM_SIMGE, cozumOkuSursunMu, gorevEngeli, cozumDibindeMi, cozumYapilabilirMi, type CozumOku, okGorulenOku, cozumIpucu,
  type UyariSuzgeci, type UyariSebep, type SallaYer, type HedefDurum, type UyariKaynak,
} from "./_ciftlikUyari";
import { artciMi, bilerekMi, hedefAnahtari, tarlaIsiMi, type IsBitti } from "./_ciftlikArtci";

/** Oyunun dilinde metin (dil oyun sırasında değişmez; `getGameLang` ucuzdur, kare döngüsü dışında çağrılır). */
const yz = (x: IkiDil1) => cdil1(x.tr, x.en, getGameLang());
/** Tablodaki bir şeyin oyunun dilindeki adı. */
const adYz = (x: { ad: string; adEn?: string }) => adi1(x, getGameLang());
/** Bir şeyin iki dildeki adı (şablonlara verilir). */
const ad2 = (x: { ad: string; adEn?: string }): IkiDil1 => ({ tr: x.ad, en: x.adEn ?? x.ad });

// ---- sabitler ------------------------------------------------------------
const YURUME_HIZI = 3.7;          // blok/sn
const ERISIM = 0.75;              // önündeki noktanın uzaklığı
const TEKRAR_MS = 380;            // düğme basılı tutulunca tekrar
const BUYUT_KILIT_MS = 800;       // Marangoz'da "Büyüt"ten sonra yeni basış yok sayılır (çift basış iki kademe almasın)
/**
 * 🏘️ Köyden açılan yerleştirmede ✅'dan sonra kuşbakışının yeni binada kaldığı süre (ms); sonra çocuk köye döner. Bu
 * sürede girdi kilitli ve saat durgun (çocuk gizli; `koyeDonusBekliyor`).
 */
const KOYE_DONUS_MS = 1300;
/**
 * ⛏️ Madende basılı tutunca kazma temposu. Ölçüm (21 Kasım 2026): olabildiğince hızlı dokunan parmak ~210 ms'de
 * bir vuruyor. İlk ayar sallanış süresiydi (420 ms): tutmak dokunmanın YARI hızında kalıyordu, yani çocuk yine
 * düğmeye abanırdı (kullanıcının şikâyeti tam buydu: "click oyunlarına benzedi"). 280 ms: abanan parmaktan yavaş
 * (hile değil), sakin dokunan çocuktan hızlı → rahat olan tutmak. Sallanış süresinin altına inebilir; hızlı
 * dokunuş da canlandırmayı aynı biçimde yeniden başlatıyor.
 */
const KAZMA_TUTMA_MS = 280;
/** Madende ekranda kıpırdamadan bu kadar basılı kalan parmak kazmayı tutar (dokunuş sınırından biraz uzun: çift vuruş olmasın). */
const EKRAN_TUT_MS = DOKUNUS_AZAMI_MS + 10;   // denetçi: arada "bastım, vurmadı" boşluğu kısa kalsın
/** Dost Pıtırcık'la sohbet arası (sn) — doğru cevaba altın verir. */
const DOST_SOHBET_SN = 30;
/** Ata binince hız katı. */
const AT_HIZ = 1.75;
/**
 * 🎚️ AYAR PANELİ (`_ciftlikAyar.ts`, yalnız yönetici / test araçları): döngü yürüme hızını bu nesneden OKUR;
 * varsayılan yukarıdaki `YURUME_HIZI`dır (bekçi onu `_ciftlikBahce.YURUME` ile kıyaslar). Kamera sayıları
 * `CIFTLIK_KAMERA`da (sahne okur), joystick seçenekleri `CIFTLIK_JOY`da.
 */
const CIFTLIK_HIS = ciftlikHisiKur({ YURUME_HIZI });
/** Balık tutarken "ÇEK!" penceresi (sn) — zorluğa göre; Kıpır dostsa +0.4. */
const OLTA_PENCERE: Record<Zorluk, number> = { kolay: 1.7, orta: 1.3, zor: 1.0 };
/** Yakalanan canlının parıltılı (soru soran) olma şansı. */
const BALIK_SORU_SANS = 0.22;
/** Keşfin 3B modeli (festival avının modelleri de kullanılır). */
const KESIF_SABLON: Record<KesifTur, DigerSablon> = {
  cicek: "cicekK", mantar: "mantarK", kabuk: "av1", yaprak: "av2", kar: "av3", kestane: "kestane",
};

type Hedef =
  | { tur: "kare"; x: number; z: number; eylem: KareEylemi } | { tur: "ciftlikAgac"; i: number }
  | { tur: "kapi" } | { tur: "sandik" } | { tur: "pano" } | { tur: "dukkan" } | { tur: "gol" }
  | { tur: "agac"; x: number; z: number }
  | { tur: "pitir"; id: PitirId }
  | { tur: "hayvan"; id: number }
  | { tur: "ocak" } | { tur: "evcil" } | { tur: "at" }
  | { tur: "bahce"; i: number } | { tur: "kovan"; i: number }
  | { tur: "su"; yer: "gol" | "deniz"; x: number; z: number }
  | { tur: "evici"; esya: EvEsya }
  | { tur: "yapi"; i: number } | { tur: "hazine" }
  | { tur: "magara"; i: number }
  | { tur: "yayla" } | { tur: "yaylaDon" } | { tur: "kurt" }
  | { tur: "tezgah"; i: number } | { tur: "zipla" } | { tur: "hopla" }
  | { tur: "koyMaden" } | { tur: "koyTezgah"; id: KoyTezgah } | { tur: "koyKapi"; id: IcId } | { tur: "icKisi"; id: IcId } | { tur: "binaKapi"; id: BinaIcId } | { tur: "binaEsya"; bina: IcBinaTur; id: string } | { tur: "koyKutuk"; i: number } | { tur: "koyAgac"; i: number } | { tur: "koyAnit" } | { tur: "koyKomsu"; id: KomsuId } | { tur: "koyMuze" } | { tur: "koyHamam" } | { tur: "hamamSoyun" } | { tur: "hamamDus" } | { tur: "koySandik"; i: number } | { tur: "yabani"; x: number; z: number } | { tur: "devEngel"; id: string }
  | { tur: "orman" } | { tur: "baykus" } | { tur: "derin" } | { tur: "ormanBak" }
  | { tur: "fener" } | { tur: "pinar" } | { tur: "tasBahce" } | { tur: "dalis" } | { tur: "tuccar" } | { tur: "denizanasi" } | { tur: "muzeMasa" }
  | { tur: "cek" } | { tur: "kardan"; h: KardanHedef };

type Modal =
  | null
  | { tur: "dukkan"; sekme: DukkanKategori; satici?: Satici }
  | { tur: "koyTicaret"; id: KoyAlici; sekme: "sat" | "al" }
  | { tur: "sat" } | { tur: "pano"; sekme?: "siparis" | "sepet" } | { tur: "gorevler" } | { tur: "uyu" }
  | { tur: "gece"; ozet: GunOzeti; rekor: boolean; otomatik: boolean }
  | { tur: "pitir"; id: PitirId }
  | { tur: "sepet" } | { tur: "mutfak" } | { tur: "defter" } | { tur: "evcil" } | { tur: "karakter" }
  | { tur: "takvim" } | { tur: "gunluk" } | { tur: "deneme" } | { tur: "mod" } | { tur: "tuccar" } | { tur: "asansor" } | { tur: "enerji" } | { tur: "muze" } | { tur: "onarim" };

/**
 * 🦘 Taşçıkların doğacağı hücreler (büyük kat, `docs/ciftlik-buyuk-maden-plan.md`): çocuğun bulunduğu yerden
 * YÜRÜYEREK varılan (taşların ardındaki kapalı cepte ya da uçurumun ötesinde değil), ondan en az `TASCIK_UZAK`
 * adım ötede, birbirinden ve var olan taşçıklardan olabildiğince uzak (en uzak nokta seçimi, en iyi üçten biri).
 * Uzak yer yetmezse eşik düşer. Sayı kuralı değişmez (`tascikSayisi`).
 */
const TASCIK_UZAK = 6;
function tascikYerleri(k: Kat, ox: number, oz: number, n: number, mevcut: ReadonlyArray<{ x: number; z: number }>, rng: () => number = Math.random): Set<number> {
  const bas = hix(Math.max(0, Math.min(MAGARA.gen - 1, ox)), Math.max(0, Math.min(MAGARA.der - 1, oz)));
  const adim = yurumeAdimlari(k, bas);
  const ic = (i: number) => { const p = hxz(i); return p.x > 0 && p.z > 0 && p.x < MAGARA.gen - 1 && p.z < MAGARA.der - 1 && hucreYurunur(k.hucreler[i]); };
  let aday: number[] = [];
  for (const esik of [TASCIK_UZAK, 4, 2]) {
    aday = [...adim].filter(([i, a]) => a >= esik && ic(i)).map(([i]) => i);
    if (aday.length >= n * 3) break;
  }
  const secilen: Array<{ x: number; z: number }> = mevcut.map((t) => ({ x: t.x - 0.5, z: t.z - 0.5 }));
  const out = new Set<number>();
  for (let s = 0; s < n && aday.length; s++) {
    let sec: number;
    if (!secilen.length) sec = aday[Math.floor(rng() * aday.length)];
    else {
      const puan = aday.map((i) => { const p = hxz(i); return { i, u: Math.min(...secilen.map((q) => Math.hypot(q.x - p.x, q.z - p.z))) }; });
      puan.sort((a, b) => b.u - a.u);
      sec = puan[Math.floor(rng() * Math.min(3, puan.length))].i;
    }
    out.add(sec);
    secilen.push(hxz(sec));
    aday = aday.filter((i) => i !== sec);
  }
  return out;
}

/** Bitirilen görev bölümü sayısı (evdeki kupa rafında o kadar kupa durur). */
function bitenBolum(d: CiftlikDurum): number {
  let n = 0;
  for (let b = 0; b < BOLUMLER.length; b++) {
    const bolum = GOREVLER.filter((g) => g.bolum === b);
    if (bolum.length && bolum.every((g) => gorevBittiMi(d, g))) n++;
  }
  return n;
}

interface Olta {
  yer: "gol" | "deniz";
  evre: "bekle" | "isirdi";
  /** performance.now() zamanları (pencere açıkken ileri kaydırılır — saat durur). */
  isirma: number; bitis: number; pencere: number;
}

/**
 * 🎯 DÜŞERKEN SORU (v5, 9 Kasım 2026): pencere AÇMAZ, oyun durmaz. Elma koparken soru SESLE sorulur,
 * şıklar iniş yerinin hemen çevresindeki renkli tablalardır (2 şık yan yana, altın elmada 3), elma
 * tam ORTALARINA süzülür. Çocuk bir tablaya geçince elma oraya kayar; elma sepet hizasına vardığında
 * çocuğun durduğu tabla CEVAPTIR (`soruVaris`). Altın elmanın yanında, tempo izin verirse sıradan
 * yağmur elmaları da sorulur (`soruAday`).
 */
/** 🦘 Zıplama pilotu: kelebeklerin kanat rengi ve bıraktığı kristal (aynı sırayla). */
const PILOT_RENK = ["#4fc3f7", "#f48fb1", "#ffd54f"];
const PILOT_MADEN: KristalRenk[] = ["mavi", "pembe", "sari"];
/** 🧨 Madende soru: şık taşlarına kart uçtu, doğru taşı kıran patlatır. */
interface MadenSoru {
  no: number; s: CiftlikSorusu; yildiz: number; hucreler: number[]; kat: number;
  /** ⚔️ Kelime dövüşü: kart bu yaratıkların yanındaki levhada (şık sırasıyla; `_ciftlikZipla.ts` → DOVUS). */
  yaratik?: number[];
  /** Levhalı yaratıkların yeri (kat koordinatı) ve kilitli olanlar (ses biterken yanında durulan). */
  levha?: { yer: Levhali[]; kilit: Set<number> };
  /** 🧺 Hasat sorusu: kartlar tarladaki bu olgun ekinlerin üstünde (şık sırasıyla). */
  tarla?: Array<{ x: number; z: number }>;
  /** 🐔 Hayvan sorusu: kartlar ürünü hazır bu hayvanların başında (şık sırasıyla; `_ciftlikHayvanSoru.ts`). */
  hayvan?: HayvanKart[];
  /** 🍯 Kovan sorusu: kartlar balı hazır bu kovanların üstünde (şık sırasıyla, `id` = yer indisi; `_ciftlikKovanSoru.ts`). */
  kovan?: HayvanKart[];
  /**
   * 🐾 Köstebek sorusu (madende yıldızlı taş; `_ciftlikKostebek.ts`): Elif Ba harfi taşın üstüne konup kazmayla
   * VURULMAZ — madenin zemininde yuvalardan köstebekler çıkar, kart her birinin başının üstünde (3B sahne), çocuk
   * KOŞUP doğru köstebeğe VARIR. `yer` yuva ortaları (dünya, şık sırasıyla); `kilit` ses biterken yanında
   * durulan köstebekler (uzaklaşmadan sayılmaz). `hucreler` boş.
   */
  kostebek?: { secilen: number | null; yer: Array<{ x: number; z: number }>; kilit: Set<number> };
  baslangic: number; acik: boolean; acikAt: number | null;
  bitti: boolean; dogru: boolean | null;
  sesNo: number; sesBitis: number | null;
}
/** Merdivene ilk basıştan sonra inmek için beklenen en kısa süre ve onayın geçerli kaldığı süre (ms). */
const MERDIVEN_ONAY_MS = 900;
const MERDIVEN_ONAY_SURE_MS = 8000;
/** Şıklar açıldıktan sonra bu kadar sn cevapsız kalırsa doğru taş kendisi (küçük) patlar — yazılmaz. */
const MADEN_SORU_SURE_MS = 25000;
/** Çocuk yıldızlı taştan bu kadar hücre uzaklaşırsa soru cevapsız sayılır. */
const MADEN_SORU_UZAK = 6;
/** Kovan sorusunda kartın yüksekliği: kovanın ve üstündeki bal kavanozunun üstü. */
const KOVAN_KART_Y = 2.6;

interface TablaSoru {
  no: number; anahtar: string; meyve: MeyveSablonu; altin: boolean;
  s: CiftlikSorusu; yerler: Array<{ x: number; z: number }>;
  baslangic: number; acik: boolean; acikAt: number | null;
  bitti: boolean; dogru: boolean | null;
  sesNo: number; sesBitis: number | null;
}
/**
 * 💪 DEV ÜRÜN (parıltılı ekin, 8 Kasım 2026). Kullanıcı: *"ekinleri toplarken olan sorular aşırı
 * saçma — havuç topluyorum, iki ayrı yer çıkıyor, birine gidiyorum"*. Havucun yanında rastgele bir
 * kartın ("cat") sorulması hasatla ilgisizdi; ilgisiz soru oyunun içinde bile "ders kesintisi"dir
 * (`docs/ciftlik-hasat-arastirma.md`). Artık parıltılı ekin DEV büyür ve topraktan ÇEKİLİR (Dev
 * Şalgam masalı / Pikmin'in koparması): düğmeye her basış bir çekiş, basılı tutmak da çeker.
 * Çocuk uzaklaşırsa ya da `CEK_BEKLE_MS` boyunca çekmezse ürün kendisi fırlar — ödül yine iki ürün.
 */
interface DevCek { x: number; z: number; urun: EkinId; ilerleme: number; gerek: number; son: number }
/** Kaç çekişte çıkar (zorluğa göre). Basılı tutmak `TEKRAR_MS`'de bir çeker. */
const CEK_GEREK: Record<Zorluk, number> = { kolay: 4, orta: 6, zor: 8 };
/** 🪵 Kuru dal sepete düşünce (yalnız Macera/Kahraman) yürüyememe süresi. */
const SERSEM_MS = 550;
/** Çekmeden bu kadar beklenirse dev ürün kendiliğinden fırlar (ceza yok). */
const CEK_BEKLE_MS = 7000;
/** Bu kadar uzaklaşınca da fırlar (blok). */
const CEK_UZAK = 3.2;
/** Dev ürün çıktıktan sonra bu kadar ms tarla işi yapılmaz (hızlı basan çocuk kazara tohum ekmesin). */
const CEK_SOGUMA_MS = 650;
/**
 * 🧠 Soru temposu (`@/lib/soruTemposu`): oyunu KESEN sorular (Pıtırcık sohbeti,
 * maden, balık, altın elma) uygulama genelindeki tempoya uyar — izin yoksa oyun sorusuz devam eder,
 * ödül yine verilir. Çocuğun kendi gidip açtığı kapılar (baykuş, pınar, şenlik tezgâhı, zindan ve
 * yayla kapıları) kısılmaz, yalnız sayılır.
 */
const SORU_KAYNAK: Record<SoruUI["tur"], SoruKaynagi> = {
  pitir: "araya", balik: "araya",
  coban: "kapi", labirent: "kapi", senlik: "kapi", baykus: "kapi", golge: "kapi", pinar: "kapi", bulmaca: "kapi",
};
/** Tabla sorusu bu kadar etkin saniye cevapsız kalırsa elma doğru tablaya kendisi düşer (yazılmaz). */
/** Meyvenin simgesi ve küçük harfli adı (koca ağaç elma, bahçe ağaçları kendi meyvesi). */
const meyveIkon = (m: MeyveSablonu) => (m === "elma" ? "🍎" : MEYVELER[m].ikon);
const meyveAdi2 = (m: MeyveSablonu): IkiDil1 => (m === "elma"
  ? { tr: "elma", en: "apple" }
  : { tr: MEYVELER[m].ad.toLocaleLowerCase("tr"), en: MEYVELER[m].adEn.toLowerCase() });
/** Oyunun dilinde (Türkçede "elma", İngilizcede "apple"). */
const meyveAdi = (m: MeyveSablonu) => yz(meyveAdi2(m));

interface SoruUI {
  no: number;
  tur: "pitir" | "balik" | "coban" | "labirent" | "senlik" | "baykus" | "golge" | "pinar" | "bulmaca";
  s: CiftlikSorusu;
  baslangic: number;
  acik: boolean;
  /** Şıkların açıldığı an (`performance.now`) — taze dokunuş kuralı buna göre. */
  acikAt: number | null;
  sonuc: null | { secilen: string; dogru: boolean };
  pitir?: PitirId;
  canli?: CanliId;
  /** Mağarada sorulu taşın hücresi. */
  hucre?: number;
}

interface Hud {
  gun: number; saat: number; altin: number; seviye: number; xpOran: number;
  kovaSu: number; kovaKap: number; sepet: number; hava: CiftlikDurum["hava"];
  gorev: ReturnType<typeof aktifGorev>;
  /** `sayi`: tarla düğmesinde ayrı duran "18/24" (tur 65: tarla dolunca o sayı sallanır, `data-salla="tarla"`). */
  eylem: { ikon: string; ad: string; aktif: boolean; sayi?: string };
  /** 🧭 Sallanan çözüm simgesi (ok ilk seferde gösterildi; sonra bu). */
  ipucu?: string | null;
  tohum: EkinId | null; tohumSayi: number;
  fiskiye: boolean; at: boolean; binis: boolean; cek: boolean;
  /** Şenlik avı sürüyorsa: neyi arıyor, kaçını buldu. */
  av: { ikon: string; bulunan: number } | null;
  /** Günün 3 işi: kaçı bitti, ödül verildi mi. */
  gunluk: { bitti: number; toplam: number; odul: boolean } | null;
  /** Mağaradaysa: kat, elde olan kristal/cevherler ve dokunuşun vuracağı şeyin görünümü (sağ üst rozet). */
  magara: { kat: number; maden: Array<[MadenId, number]>; hedef: { ikon: string; ad: string; aktif: boolean } | null } | null;
  /** Yayla yolundaysa: çayırdaki koyun / sürü, çan var mı. */
  yayla: { cayirda: number; suru: number; can: boolean; vardi: boolean } | null;
  /** Sürmekte olan şenlik oyunu (HUD satırı). */
  senlikOyun: { ikon: string; metin: string; sallanti?: number } | null;
  /** Fısıltı Ormanı: günün hayvanları (görüldü mü), mantar, ipucu. */
  orman: { hayvanlar: Array<{ ikon: string; gorundu: boolean }>; mantar: number; mantarTop: number; ipucu: "dur" | "yaklas" | null } | null;
  /** Gölge Mağarası: kat, kalpler, kalan gölgecik, ✨ toz. */
  golge: { kat: number; kalp: number; kalpAzami: number; kalan: number; toz: number } | null;
  /** Ateşböceği Korusu: kavanozdaki böcek, pınar soruldu mu, ✨ toz. */
  koru: { bocek: number; pinar: boolean; toz: number } | null;
  /** Mercan Koyu: iyileşen mercan, toplanan çöp, bugün tanınan canlılar. */
  mercan: { iyi: number; cop: number; tanilan: string[] } | null;
  /** Taş Bahçesi: oda no, tablaların kaçı dolu. */
  bulmaca: { no: number; dolu: number; tabla: number; kapi: boolean; sikisti: boolean } | null;
  /** Etkinlik günü: simge, kaçı bulundu, başladı mı (gece etkinliği akşam). */
  etkinlik: { ikon: string; ad: string; bulunan: number; basladi: boolean } | null;
  /** ⚡ Enerji: değer / azami, etkin yemek gücü ve kalan oranı. */
  enerji: { deger: number; azami: number; guc: GucTur | null; gucOran: number };
}

interface Ucan { id: number; x: number; y: number; metin: string; renk?: string }
/**
 * ÖDÜL UÇUŞU (kullanıcı: *"verirken bir animasyon olsun ki anlaşılsın — sana ne
 * kazandırdığı belli olsun"*): kazanılan şeyin RESMİ kazanıldığı yerden çıkar,
 * HUD'daki yerine (sepet, altın, tohum, şenlik sayacı) uçar; oraya varınca o
 * düğme zıplar. Rakam okumayan çocuk "iki havuç sepetime gitti"yi görür.
 */
type OdulHedef = "sepet" | "altin" | "tohum" | "senlik" | "maden";
interface Odul { id: number; ikon: string; x: number; y: number; dx: number; dy: number; gecikme: number }
const ODUL_MS = 900;
/** Anıt onarılınca kameranın anıtta kaldığı süre (sn); ışık sütunu ~1,2 sn'de yükselir. Ara sahne de aynı süreyi kullanır. */
const ANIT_KAMERA_SN = ANIT_GOSTERI_SN;
const ODUL_ARA_MS = 120;

/** Sabah gösterisinin bir adımı (CiftlikGame'in döngüsü sürer). */
interface GosteriAdim {
  sure: number; yazi: string;
  bas?: () => void; kare?: (p: number) => void; bit?: () => void;
  odak?: () => { x: number; z: number } | null;
}
/**
 * 🎬 SİNEMA YUVASI: sabah gösterisi, köy ara sahnesi ve anıt kutlaması aynı kilidi kullanır (yuva doluyken
 * saat durur, çocuk yürümez, soru açılmaz: `durgunMu`). Oynatıcılar ayrıdır; yuva yalnız arayüzü bilir.
 */
interface Sinema {
  /** Pencere kapalıyken her karede çağrılır. `ham`: karenin GERÇEK süresi (sn; `dt` en çok 0,1'dir): ara sahne bununla ilerler (`olayKareSuresi`). */
  kare: (dt: number, ham?: number) => void;
  /** Kameranın bakacağı dünya noktası (null: çocuk). */
  odak: () => { x: number; z: number } | null;
  bitti: () => boolean;
  /** Ekrana dokunuş (ara sahnede sıradaki replik). */
  dokun?: () => void;
  /** Görüntüyü toplar: doğal bitişte de "Geç"te de çağrılır. */
  bitir: (gecildi: boolean) => void;
  sonra: () => void;
  bilgi: () => { adim: number; toplam: number };
  /** Çiftlikte gezinen Pıtırcıklar ve hayvanlar dursun mu (ara sahne ve tek söz bandı; sabah gösterisinde HAYIR: orada Pıtırcıklar iş yapar). */
  dondur?: boolean;
  /** Seyredilen ara sahne mi (olay, anıt kamerası, şenlik neşesi): sürerken göstergeler, tabelalar ve hedef çerçevesi gizlenir. Tek söz bandı
   *  (oyunun içinde kısa konuşma) ve sabah gösterisi (ürünler sepete, tohumlar düğmeye uçar) DEĞİL. */
  araSahne?: boolean;
}

/** Balık mini oyunu (kurallar `_ciftlikBalik.ts`). */
interface BalikUI { o: BalikOyunu; id: CanliId; ayar: BalikAyari; makaraT: number; bitti: boolean }
interface Bildirim { id: number; metin: string; ikon: string }

/** 🏪 Dükkânın üstü (görev oku ve çözüm oku: tohum yok, daha iyi çapa lazım). */
const DUKKAN_OKU: [number, number, number] = [29.5, ZEMIN_Y + 2.4, 11.8];
/**
 * 🧭 ÇÖZÜM OKU (tur 60; tur 65: varana dek kalır, yanında simge): aynı eksik art arda üçüncü kez takılınca ok çözümü gösterir (yalnız
 * çiftlikte): tohum yok / tarla dolu → dükkân (tohum, altın çapa), su yok → göletin kıyısı, enerji yok → ev.
 */
/** Dükkânda şu an ALINABİLİR (seviye, mevsim, altın tutuyor) tohum ve daha iyi çapa var mı (çözüm okunun ön koşulu). */
function cozumAlinirlik(d: CiftlikDurum): { tohumAlinir: boolean; capaAlinir: boolean } {
  const l = dukkanListesi(d);
  return { tohumAlinir: l.some((u) => u.kategori === "tohum" && !u.engel), capaAlinir: l.some((u) => u.id.startsWith("capa") && !u.engel) };
}
const COZUM_YERI: Partial<Record<UyariSebep, [number, number, number]>> = {
  tohumYok: DUKKAN_OKU, tarlaDolu: DUKKAN_OKU,
  kovaBos: [NOKTALAR.gol.cx - NOKTALAR.gol.r - 0.2, ZEMIN_Y + 1.4, NOKTALAR.gol.cz],
  enerji: [NOKTALAR.kapi.x + 0.5, ZEMIN_Y + 2.4, NOKTALAR.kapi.z + 1.2],
  // 🪨 Çok büyük engel: köydeki Marangoz kaldırır; ok çiftlikte köy yolunu (kuzey ucu) gösterir.
  yabaniCiftci: [(KOY_YOLU.x0 + KOY_YOLU.x1 + 1) / 2, ZEMIN_Y + 2.2, KOY_TETIK_Z + 0.5],
};
function kayitAnahtari(): string {
  const s = getActiveStudent();
  return s ? `${KAYIT_ANAHTARI}-ogrenci-${s.id}` : KAYIT_ANAHTARI;
}
/** Yedek YALNIZ yoksa yazılır: göçten önceki İLK hâl korunur, sonraki açılışlar üstüne yazmaz. */
function yedekYaz(anahtar: string, ham: string) {
  try { if (localStorage.getItem(anahtar) === null) localStorage.setItem(anahtar, ham); } catch { /* dolu/özel pencere */ }
}
/** Kayıt bu kodun bilmediği DAHA YENİ bir sürümle mi yazılmış? (O zaman oyun açılmaz — `CiftlikGame`.) */
function kayitIleriMi(): boolean {
  try { return kayitOku(localStorage.getItem(kayitAnahtari())).tur === "ileri"; } catch { return false; }
}
/**
 * 💾 Açılış yolu (`_ciftlikMantik.ts` → "KAYIT SÜRÜMÜ VE GÖÇ ZİNCİRİ"): göç edilen ve ayrıştırılamayan
 * kaydın HAM hâli önce yedeklenir; oyun ancak ondan sonra yeni hâlin üstüne yazabilir.
 */
function kayitYukle(): CiftlikDurum {
  try {
    const anahtar = kayitAnahtari(), ham = localStorage.getItem(anahtar);
    const r = kayitOku(ham);
    if (r.tur === "ileri") return yeniDurum();   // buraya gelinmez: kapı oyunu açmaz, bu durum da kaydedilmez
    if (ham && r.tur === "goc") yedekYaz(anahtar + GOC_YEDEK_EK + r.eskiSurum, ham);
    if (ham && r.tur === "bozuk") yedekYaz(anahtar + BOZUK_YEDEK_EK, ham);
    // Yeni oyunun kipi yaştan gelir (7+ → Macera); var olan kaydın kipine dokunulmaz.
    if (r.tur === "yok") r.durum.oyunModu = varsayilanMod(getAge());
    return r.durum;
  } catch { return yeniDurum(); }
}
/** 📊 Oyun günlüğü (`_ciftlikGunluk.ts`): kayıttan AYRI anahtar, cihazdan çıkmaz. */
const gunlukAnahtari = () => kayitAnahtari() + GUNLUK_EK;
function gunlukYukle() {
  try { return gunlukOku(localStorage.getItem(gunlukAnahtari())); } catch { return []; }
}
/** 🧪 Deneme menüsü: ilk senaryodan önce alınan gerçek kaydın yedeği (öğrenciye özel). */
const denemeYedekAnahtari = () => kayitAnahtari() + DENEME_YEDEK_EK;
function denemeYedekOzeti(): string | null {
  try {
    const h = localStorage.getItem(denemeYedekAnahtari());
    if (!h) return null;
    const v = JSON.parse(h) as { gun?: number; xp?: number; altin?: number };
    return kayitOzeti({ gun: v.gun ?? 1, xp: v.xp ?? 0, altin: v.altin ?? 0 });
  } catch { return null; }
}

const EYLEM_GORUNUM: Record<KareEylemi, { ikon: string; ad: IkiDil1; aktif: boolean }> = {
  capala: { ikon: "⛏️", ad: DUGME.capala, aktif: true },
  ek: { ikon: "🌱", ad: DUGME.ek, aktif: true },
  sula: { ikon: "💧", ad: DUGME.sula, aktif: true },
  hasat: { ikon: "🧺", ad: DUGME.topla, aktif: true },
  bekle: { ikon: "🌿", ad: DUGME.buyuyor, aktif: false },
  // Bilgi veren durumlar GRİ: dokununca ne yapılacağını söyler ama "iş" yapmaz.
  tohumYok: { ikon: "🛒", ad: DUGME.tohumYok, aktif: true },
  kovaBos: { ikon: "🪣", ad: DUGME.kovaBos, aktif: true },
  fiskiye: { ikon: "⛲", ad: DUGME.kur, aktif: true },
  fiskiyeVar: { ikon: "⛲", ad: DUGME.fiskiye, aktif: false },
  tarlaDolu: { ikon: "🔒", ad: DUGME.tarlaDolu, aktif: true },
  cimen: { ikon: "🌿", ad: DUGME.cimenEk, aktif: true },
};
/** ⏱️ Çapayla başlayan basılı tutuşta tekrar aralığı (kullanıcı: *"tarlayı sürmeyi bayağı yavaşlatalım"*): ≈ saniyede 1 kare. */
const CAPA_TEKRAR_MS = 1000;

/** Sahnedeki varlık → düğme hedefi. */
function varlikHedefi(v: Varlik): Hedef {
  if (v.tur === "pitir") return { tur: "pitir", id: v.id as PitirId };
  if (v.tur === "evcil") return { tur: "evcil" };
  if (v.tur === "at") return { tur: "at" };
  return { tur: "hayvan", id: Number(v.id) };
}


/**
 * Perde çeşitlemesi (±1.2 yarım ton): sık tekrarlanan ses (çapa, sulama, ekme, kazma) her seferinde
 * birebir aynı çalınca "makineli tüfek" gibi duyulur; küçük oynama doğal kılar (juice araştırması).
 */
const pv = () => Math.pow(2, (Math.random() * 2.4 - 1.2) / 12);

// Sesler — hazır dosya yok, hepsi sentez (bkz. .claude/rules/ses-sentez.md).
const SES = {
  capa: () => { const p = pv(); gurultu({ dur: 0.13, bas: 1100 * p, tepe: 420 * p, son: 180 * p, q: 1.8, gain: 0.16 }); },
  ek: () => { const p = pv(); tone(620 * p, 0.06, "triangle", 0, 0.1); tone(930 * p, 0.07, "triangle", 0.05, 0.08); },
  sula: () => { const p = pv(); gurultu({ dur: 0.38, bas: 2600 * p, tepe: 1900 * p, son: 700 * p, q: 1.2, gain: 0.07 }); },
  doldur: () => { gurultu({ dur: 0.5, bas: 900, tepe: 2400, son: 1600, q: 2.5, gain: 0.08 }); tone(520, 0.08, "sine", 0.32, 0.08); },
  hayir: () => tone(240, 0.12, "triangle", 0, 0.1),
  tavuk: () => { tone(1250, 0.05, "square", 0, 0.045); tone(1480, 0.06, "square", 0.08, 0.04); },
  inek: () => tone(165, 0.42, "sawtooth", 0, 0.045),
  para: () => { tone(988, 0.07, "square", 0, 0.05); tone(1319, 0.12, "square", 0.07, 0.05); },
  uyku: () => { tone(523, 0.25, "sine", 0, 0.09); tone(392, 0.3, "sine", 0.22, 0.08); tone(330, 0.45, "sine", 0.48, 0.07); },
  sabah: () => { tone(523, 0.14, "triangle", 0, 0.08); tone(659, 0.14, "triangle", 0.12, 0.08); tone(784, 0.25, "triangle", 0.24, 0.09); },
  pitir: () => { tone(880, 0.07, "sine", 0, 0.08); tone(1175, 0.09, "sine", 0.07, 0.08); tone(1568, 0.12, "sine", 0.15, 0.07); },
  olta: () => { gurultu({ dur: 0.26, bas: 500, tepe: 2400, son: 900, q: 1, gain: 0.06 }); tone(300, 0.1, "sine", 0.24, 0.06); },
  isir: () => { gurultu({ dur: 0.2, bas: 1800, tepe: 900, son: 300, q: 2, gain: 0.13 }); tone(880, 0.07, "square", 0, 0.05); tone(880, 0.07, "square", 0.13, 0.05); },
  kacti: () => { gurultu({ dur: 0.3, bas: 1200, tepe: 500, son: 250, q: 1.4, gain: 0.08 }); tone(330, 0.14, "triangle", 0.05, 0.06); },
  pisir: () => { gurultu({ dur: 0.7, bas: 3200, tepe: 4600, son: 2600, q: 0.8, gain: 0.05 }); tone(784, 0.1, "triangle", 0.55, 0.08); tone(1047, 0.16, "triangle", 0.65, 0.08); },
  koyun: () => { tone(420, 0.24, "sawtooth", 0, 0.035); tone(395, 0.26, "sawtooth", 0.17, 0.03); },
  at: () => { tone(700, 0.12, "sawtooth", 0, 0.035); tone(920, 0.16, "sawtooth", 0.1, 0.03); tone(620, 0.22, "sawtooth", 0.24, 0.03); },
  miyav: () => { tone(720, 0.08, "triangle", 0, 0.06); tone(960, 0.2, "triangle", 0.07, 0.05); },
  hav: () => { tone(320, 0.07, "square", 0, 0.05); tone(300, 0.08, "square", 0.15, 0.05); },
  /** Ağaç sallandı: yaprak hışırtısı + gövdenin alçak gıcırtısı. */
  hisirti: () => {
    gurultu({ dur: 0.6, bas: 2400, tepe: 5200, son: 1600, q: 0.8, gain: 0.07 });
    gurultu({ dur: 0.35, bas: 3400, tepe: 4400, son: 2200, q: 1, gain: 0.04 });
    tone(110, 0.18, "triangle", 0.02, 0.05);
  },
  /** Elma yere değdi: yumuşak "tok" (perdesi her elmada biraz farklı — tekdüze olmasın). */
  tok: () => {
    const p = Math.pow(2, (Math.random() * 3 - 1.5) / 12);
    tone(190 * p, 0.08, "sine", 0, 0.08);
    gurultu({ dur: 0.06, bas: 900, tepe: 500, son: 250, q: 1.5, gain: 0.05 });
  },
  /** Ağaç büyüyor: yükselen "vuuup" + yaprak hışırtısı (hasat gösterisi başlıyor). */
  buyu: () => {
    kayanTon({ bas: 196, son: 523, dur: 0.85, type: "triangle", gain: 0.07 });
    gurultu({ dur: 0.8, bas: 1800, tepe: 4200, son: 2600, q: 0.7, gain: 0.04 });
    tone(784, 0.12, "sine", 0.82, 0.06); tone(1047, 0.18, "sine", 0.92, 0.05);
  },
  /** Gösteri bitti, ağaç eski boyuna dönüyor: inen yumuşak süpürme. */
  kucul: () => { kayanTon({ bas: 587, son: 247, dur: 0.6, type: "triangle", gain: 0.05 }); gurultu({ dur: 0.5, bas: 3000, tepe: 1600, son: 900, q: 0.8, gain: 0.03 }); },
  /** Tablalar açıldı: "şimdi seç" çınlaması. */
  tabla: () => { tone(988, 0.08, "sine", 0, 0.07); tone(1319, 0.12, "sine", 0.08, 0.06); },
  /** Ödül yerine vardı: perdesi sırayla yükselen kısa "tık" (seri hissi). */
  varis: (i: number) => tone(880 + Math.min(8, i) * 70, 0.05, "triangle", 0, 0.05),
  damla: (i: number) => { tone(1300 + (i % 4) * 120, 0.05, "sine", 0, 0.07); gurultu({ dur: 0.18, bas: 2400, tepe: 1600, son: 700, q: 1.2, gain: 0.04 }); },
  kapi: () => { gurultu({ dur: 0.25, bas: 500, tepe: 900, son: 300, q: 3, gain: 0.05 }); tone(392, 0.08, "triangle", 0.18, 0.06); },
  makara: (p: number) => tone(520 + p * 700, 0.03, "square", 0, 0.022),
  /** ⚒️ Demirci örse vuruyor: kısa, tiz madeni çınlama. */
  ors: () => { const p = pv(); tone(1320 * p, 0.1, "triangle", 0, 0.045); tone(1980 * p, 0.14, "sine", 0, 0.03); gurultu({ dur: 0.05, bas: 3200, tepe: 1800, son: 900, q: 2, gain: 0.05 }); },
  /** 👷 Marangoz'un balyozu kayaya iniyor: alçak, dolgun "güm" + kısa taş kırıntısı. */
  // ⚠️ Yalnız alçak "güm" telefon hoparlöründe duyulmuyordu (kayıt: 82 Hz vardı, dinleyen model duymadı): kare dalga
  // (üst tınıları hoparlörde duyulur), orta perdeli kırılma hışırtısı ve taşa değen kısa tık eklendi.
  balyoz: (g = 1) => { const p = pv(); tone(150 * p, 0.12, "square", 0, 0.09 * g); tone(82 * p, 0.16, "triangle", 0, 0.14 * g); gurultu({ dur: 0.18, bas: 2400 * p, tepe: 900 * p, son: 300, q: 1.2, gain: 0.24 * g }); tone(1250 * p, 0.04, "triangle", 0, 0.06 * g); },
  /**
   * 👷 Marangoz'un iş sesi (`g` = uzaklığa göre güç 0..1, `yapimSesGucu`: yakın yüksek, uzak alçak). Çekiç "tok", her
   * dördüncü vuruşta testere; balyoz "güm", her üçüncüde YUMUŞAK kaya kırılması (çocuğun kendi kırışından alçak ve kısa:
   * üst üste sert gelmesin); balta "tok"u, her dördüncüde testere.
   */
  isSesi: (alet: "cekic" | "balyoz" | "balta" | null, n: number, g: number) => {
    if (!(g > 0)) return;
    const p = pv();
    const testere = () => { gurultu({ dur: 0.2, bas: 1500, tepe: 2600, son: 1700, q: 3.2, gain: 0.045 * g }); setTimeout(() => gurultu({ dur: 0.2, bas: 2400, tepe: 1500, son: 1200, q: 3.2, gain: 0.04 * g }), 260); };
    if (alet === "balyoz") {
      if (n % 3 === 0) { gurultu({ dur: 0.22, bas: 1500 * p, tepe: 600 * p, son: 180, q: 1.1, gain: 0.1 * g }); tone(120 * p, 0.1, "triangle", 0, 0.06 * g); }
      else SES.balyoz(g);
    } else if (alet === "balta") {
      if (n % 4 === 0) testere();
      else { gurultu({ dur: 0.11, bas: 2600 * p, tepe: 900 * p, son: 300 * p, q: 2.2, gain: 0.14 * g }); tone(180 * p, 0.06, "square", 0, 0.05 * g); }
    } else if (n % 4 === 0) testere();
    else { tone(190 * p, 0.08, "sine", 0, 0.08 * g); gurultu({ dur: 0.06, bas: 900, tepe: 500, son: 250, q: 1.5, gain: 0.05 * g }); }
  },
  /** 🪚 Marangoz testeresi: iki kısa hışırtı (git-gel). */
  testere: () => { gurultu({ dur: 0.2, bas: 1500, tepe: 2600, son: 1700, q: 3.2, gain: 0.045 }); setTimeout(() => gurultu({ dur: 0.2, bas: 2400, tepe: 1500, son: 1200, q: 3.2, gain: 0.04 }), 260); },
  kaz: () => { const p = pv(); gurultu({ dur: 0.11, bas: 2600 * p, tepe: 900 * p, son: 300 * p, q: 2.2, gain: 0.14 }); tone(180 * p, 0.06, "square", 0, 0.05); },
  /** Taş kırıldı: alçak "kırt" + dağılan kırıntı (vuruştan daha dolgun — sonuç vuruştan büyük). */
  kirildi: () => { gurultu({ dur: 0.28, bas: 1800, tepe: 600, son: 140, q: 1.2, gain: 0.16 }); tone(120 * pv(), 0.12, "triangle", 0, 0.09); },
  /** 🧨 Yıldızlı taş patladı, kartlar fışkırdı: yükselen parıltı. */
  yildizPatla: () => { kayanTon({ bas: 660, son: 1760, dur: 0.32, type: "triangle", gain: 0.06 }); tone(2093, 0.12, "sine", 0.26, 0.05); },
  /** Doğru taşın fitili: kısa cızırtı (patlamadan hemen önce — "geliyor"). */
  fitil: () => { gurultu({ dur: 0.26, bas: 5200, tepe: 3800, son: 2600, q: 1.6, gain: 0.05 }); },
  /**
   * 💥 Zararsız patlama: boğuk gövde (`gum`) + telefonun duyduğu bantta çatırtı + (büyükse) kristal
   * çınlaması. Korkutucu olmasın: gürleme kısa, ardından parlak notalar ("hazine çıktı").
   */
  patlama: (buyuk: boolean) => {
    sfx("gum");
    gurultu({ dur: buyuk ? 0.55 : 0.32, bas: 2600, tepe: 900, son: 160, q: 0.9, gain: buyuk ? 0.2 : 0.12 });
    if (buyuk) [1319, 1568, 2093].forEach((f, i) => tone(f, 0.16, "sine", 0.18 + i * 0.07, 0.06));
  },
  /** Yanlış taş: fitil "fıss" diye söner (ceza sesi DEĞİL — buzz `cevapYaz`dan gelir). */
  fiss: () => { gurultu({ dur: 0.45, bas: 4200, tepe: 2200, son: 900, q: 1, gain: 0.06 }); kayanTon({ bas: 520, son: 260, dur: 0.3, type: "triangle", gain: 0.035 }); },
  kristal: (i: number) => { tone(1568 + (i % 3) * 196, 0.12, "sine", 0, 0.08); tone(2093 + (i % 3) * 196, 0.18, "sine", 0.06, 0.06); },
  merdiven: () => { for (let i = 0; i < 4; i++) tone(520 - i * 70, 0.07, "triangle", i * 0.08, 0.07); },
  /**
   * 🛗 Maden asansörü (kullanıcı: *"asansör kata gelince kapı açılır ya, öyle bir ses"*): makara
   * tıkırtısıyla iner (alçalan dört tık + halat hışırtısı), durur, "ding-dong" çalar, kafes kapı
   * sürgüsü açılır. Hepsi sentez; ~1.2 sn. Merdivenin sesinden AYRI olmalı — çocuk kulağıyla da
   * "asansöre bindim" desin.
   */
  asansor: () => {
    gurultu({ dur: 0.55, bas: 260, tepe: 520, son: 180, q: 1.2, gain: 0.06 });               // halat/makara
    for (let i = 0; i < 5; i++) tone(196 - i * 14, 0.05, "square", i * 0.1, 0.035);          // dişli tıkırtısı
    tone(98, 0.12, "sine", 0.55, 0.09);                                                      // oturma "tok"u
    tone(1318.5, 0.5, "sine", 0.72, 0.085); tone(2637, 0.3, "sine", 0.72, 0.02);             // ding
    tone(1046.5, 0.7, "sine", 0.98, 0.085); tone(2093, 0.4, "sine", 0.98, 0.02);             // dong
    window.setTimeout(() => gurultu({ dur: 0.28, bas: 900, tepe: 2400, son: 700, q: 4, gain: 0.05 }), 1150); // kafes kapı
  },
  bulundu: () => { tone(1047, 0.07, "triangle", 0, 0.08); tone(1397, 0.1, "triangle", 0.07, 0.08); tone(1760, 0.14, "triangle", 0.15, 0.07); },
  /** ⚠️ ELİF BA: ezgi yok (E6, efektler tek perde): piyano tek yumuşak nota verir. */
  piyano: () => tone(523, 0.7, "sine", 0, 0.09),
  /**
   * 💪 Dev ürünü çekiş: her çekişte bir "hıh" — toprak gıcırtısı + perdesi çekiş çekiş YÜKSELEN kısa
   * ton (Mario'nun para kuralı: biriktirdiğini kulak da duyar). `k` = 0..1 ilerleme.
   */
  cek: (k: number) => {
    gurultu({ dur: 0.16, bas: 420, tepe: 900 + 900 * k, son: 260, q: 2.2, gain: 0.12 });
    kayanTon({ bas: 220 + 260 * k, son: 300 + 420 * k, dur: 0.14, type: "triangle", gain: 0.07 });
  },
  /** 🤢 Çürük sepete girdi: inen "ııh" — ceza sesi değil, burun kıvırma. */
  iyy: () => { kayanTon({ bas: 420, son: 210, dur: 0.28, type: "triangle", gain: 0.06 }); gurultu({ dur: 0.2, bas: 700, tepe: 400, son: 200, q: 2, gain: 0.04 }); },
  /**
   * 🐦‍⬛ Karga "gak": perdesi DÜŞEN pürüzlü testere + boğazdan gürültü (kuşun sesi hırıltılıdır,
   * temiz bir bip değil). Eskiden kovulunca iki kare dalga "bip"i çalıyordu.
   */
  gak: (kez = 2, ses = 1) => {
    for (let i = 0; i < kez; i++) {
      const t = i * 0.26, p = 1 + (i % 2) * 0.06;
      kayanTon({ bas: 660 * p, son: 420 * p, dur: 0.17, type: "sawtooth", gain: 0.045 * ses, startOffset: t });
      gurultu({ dur: 0.16, bas: 2000, tepe: 1300, son: 700, q: 1.6, gain: 0.03 * ses, startOffset: t });
    }
  },
  /** 🪵 Kuru dal: kuru tahta "tak" + kısa çınlama (kafaya değdi). */
  dal: () => { gurultu({ dur: 0.07, bas: 3200, tepe: 1800, son: 900, q: 4, gain: 0.12 }); tone(1568, 0.05, "sine", 0.06, 0.04); tone(1319, 0.06, "sine", 0.12, 0.035); },
  /** 🧺 Hepsi sepette: kısa "tada". */
  tamSepet: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, i === 3 ? 0.3 : 0.12, "triangle", i * 0.09, 0.08)),
  /** Dev ürün topraktan fırladı: mantar tıpası "pop"u + yükselen parıltı. */
  firla: () => {
    gurultu({ dur: 0.12, bas: 2600, tepe: 900, son: 300, q: 3, gain: 0.16 });
    kayanTon({ bas: 330, son: 990, dur: 0.22, type: "triangle", gain: 0.08 });
    [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.12, "sine", 0.18 + i * 0.07, 0.06));
  },
  /** İnşa: üç çekiç vuruşu + yükselen "tada". */
  insa: () => {
    for (let i = 0; i < 3; i++) { gurultu({ dur: 0.08, bas: 1600, tepe: 700, son: 300, q: 2.5, gain: 0.12 }); tone(220, 0.06, "square", i * 0.16, 0.05); }
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, "triangle", 0.55 + i * 0.1, 0.08));
  },
};

/** Müziğin ruhu oyunun o anki durumundan (bölge > şenlik > yağmur > gece > mevsim) + evdeki mevsim. */
function muzikRuhu(s: CiftlikSahne, d: CiftlikDurum): [MuzikRuhu, MuzikRuhu] {
  const ms = mevsimOf(d.gun);
  return [ruhSec({
    mevsim: ms, saat: 6 + 18 * d.saat, hava: d.hava, senlik: senlikMi(d.gun) || s.labirentte,
    icerde: s.icerde || s.muzede, magara: s.magarada || s.golgede,
    orman: s.ormanda || s.korude || s.bulmacada || s.mercanda,
  }), (["ilkbahar", "yaz", "sonbahar", "kis"] as const)[ms]];
}

/**
 * Sayaç: değer değişince eskisinden yenisine SAYARAK gider (~0.25-0.6 sn, yavaşlayarak) —
 * kazandığın para gözünün önünde birikir (juice araştırması: 300-600 ms). Hareket azaltmada anında.
 */
function SayanSayi({ deger }: { deger: number }) {
  const [gor, setGor] = useState(deger);
  const gorRef = useRef(deger);
  useEffect(() => {
    const bas = gorRef.current, fark = deger - bas;
    if (!fark) return;
    if (hareketKatsayisi() < 0.5) { gorRef.current = deger; setGor(deger); return; }
    const t0 = performance.now(), T = Math.min(600, 250 + Math.abs(fark) * 6);
    let raf = 0;
    const adim = (now: number) => {
      const u = Math.min(1, (now - t0) / T);
      const v = Math.round(bas + fark * (1 - Math.pow(1 - u, 3)));
      gorRef.current = v;
      setGor(v);
      if (u < 1) raf = requestAnimationFrame(adim);
    };
    raf = requestAnimationFrame(adim);
    return () => cancelAnimationFrame(raf);
  }, [deger]);
  return <>{gor}</>;
}

/**
 * Büyük an (görev, seviye, sandık): müzik açıksa temanın tonunda kısa "stinger" çalar ve
 * telefon titrer; müzik kapalıysa uygulamanın ortak kutlama sesi.
 */
function kutla(j: Jingle) {
  if (ciftlikMuzik.jingle(j)) titre("basari");
  else sfx("kutlama");
}

/**
 * 💾 KAPI: kayıt DAHA YENİ bir sürümle yazılmışsa (site güncellendi, bu cihazda eski paket çalışıyor)
 * oyun HİÇ AÇILMAZ. Oyun bileşeni kaydı açılışta, uykuda ve kapanırken yazar; eski kod yeni kaydı
 * tanımadığı için üstüne yeni oyun yazardı. Bileşen bağlanmadığı için yazan hiçbir yol çalışmaz.
 */
export default function CiftlikGame() {
  const [ileri] = useState(kayitIleriMi);
  return ileri ? <KayitIleriEkrani /> : <CiftlikOyunu />;
}

function KayitIleriEkrani() {
  const navigate = useNavigate();
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-emerald-50 p-6 text-center">
      <div className="text-6xl" aria-hidden>🌾</div>
      <h1 className="font-display text-2xl font-bold text-emerald-900">{yz(YAZI.ileriBaslik)}</h1>
      <p className="max-w-sm text-base text-emerald-900/80">
        {yz(YAZI.ileriMetin)}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={() => window.location.reload()} className="rounded-2xl bg-emerald-600 px-6 py-3 text-lg font-bold text-white shadow active:scale-95">
          {yz(YAZI.yenile)}
        </button>
        <button type="button" onClick={() => navigate("/oyunlar")} className="rounded-2xl bg-white px-6 py-3 text-lg font-bold text-emerald-800 shadow active:scale-95">
          {yz(YAZI.oyunlaraDon)}
        </button>
      </div>
    </div>
  );
}

/** 📊 Günlük için: çocuk şu an nerede. */
function gunlukYeri(s: CiftlikSahne | null): GunlukYer {
  if (!s) return "ciftlik";
  return s.koyde ? "koy" : s.magarada ? "maden" : s.golgede || s.korude ? "zindan" : s.ormanda ? "orman" : s.yaylada ? "yayla"
    : s.bulmacada ? "bulmaca" : s.mercanda ? "dalis" : s.icerde || s.muzede ? "ev" : "ciftlik";
}

function CiftlikOyunu() {
  const gunlukRef = useRef(gunlukYeni(0));
  useLockBodyScroll();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const sahneRef = useRef<CiftlikSahne | null>(null);
  const harita = useMemo(() => haritaKur(), []);
  const durumRef = useRef<CiftlikDurum>(kayitYukle());
  const lang = useMemo(() => getGameLang(), []);

  const [hud, setHud] = useState<Hud | null>(null);
  /** Enerji reddedilince çubuk zıplasın (sayaç = yeniden tetikleme anahtarı). */
  const [enerjiUyari, setEnerjiUyari] = useState(0);
  /** Duyurulmuş yıldız meyvesi sayısı (−1: henüz okunmadı — açılışta eskiler duyurulmaz). */
  const yildizSayRef = useRef(-1);
  const [modal, setModalState] = useState<Modal>(null);
  const modalRef = useRef<Modal>(null);
  /**
   * 🏘️ Köyden açılan yerleştirmenin ✅'sından sonra köye dönüş beklenirken (`KOYE_DONUS_MS`) true: girdi kilitli, saat
   * durgun, pencere açılmaz (çocuk gizli; `koyeDon` sıfırlar).
   */
  const koyeDonusBekliyorRef = useRef(false);
  /** 🦅 Yerleştirme kipi açık ya da köye dönüş bekleniyor: yürüme, düğme, saat ve pencereler durur. */
  const yerlesKilidiRef = useRef<() => boolean>(() => false);
  const setModal = useCallback((m: Modal) => {
    // 🦅 Kip açıkken (ve köye dönüşü beklerken) üst bardaki düğmeler pencere AÇMAZ (gece penceresi ve kapatma hariç).
    if (m && m.tur !== "gece" && yerlesKilidiRef.current()) return;
    modalRef.current = m; setModalState(m);
  }, []);
  // 🧒 Karakter normalde ana sayfada ilk girişte seçilir (`lib/karakter.ts`). Oyuna doğrudan bağlantıyla gelinip hiç
  //    seçilmemişse burada sorulur; başka pencere açıksa o kapanınca bir daha denenir.
  useEffect(() => {
    if (oyuncuGorunumOku() !== null) return;
    const id = window.setInterval(() => {
      if (oyuncuGorunumOku() !== null) { window.clearInterval(id); return; }
      if (!modalRef.current && !soruRef.current) { setModal({ tur: "karakter" }); if (modalRef.current) window.clearInterval(id); }
    }, 1500);
    return () => window.clearInterval(id);
  }, [setModal]);
  const [soru, setSoruState] = useState<SoruUI | null>(null);
  const soruRef = useRef<SoruUI | null>(null);
  const setSoru = useCallback((s: SoruUI | null) => { soruRef.current = s; setSoruState(s); }, []);
  const [ucanlar, setUcanlar] = useState<Ucan[]>([]);
  /** 🪧 Uçan yazıların ve ödül resimlerinin kapları (kartlı soruda harfin üstüne kayan gizlenir). */
  const ucanKabiRef = useRef<HTMLDivElement>(null), odulKabiRef = useRef<HTMLDivElement>(null);
  const [bildirimler, setBildirimler] = useState<Bildirim[]>([]);
  const [tepsi, setTepsi] = useState(false);
  const [seciliTohum, setSeciliTohumState] = useState<EkinId | null>("havuc");
  const seciliRef = useRef<EkinId | null>("havuc");
  // Fıskiye seçiliyken boş tarla karesine fıskiye kurulur (tohum seçimini bırakır).
  const fiskiyeRef = useRef(false);
  /** 🌿 Çimen tohumu seçili: boş toprağı çimene çevirir (yanlış yere açılan tarlayı kapatmak). */
  const cimenRef = useRef(false);
  /**
   * 🏗️ Yerleştirme kipi (Çiftçi'den "Kur", Çiftçi ya da Marangoz'dan "Taşı"; `_ciftlikYerlesKipi.ts` → `kipBaslat`):
   * 🦅 KUŞBAKIŞI (24 Kasım 2026; kullanıcı: *"kuşbakışı görsek, yakınlaştırıp uzaklaştırabilse, o kulübeyi istediği yere
   * parmağıyla koysa, en sonda 'bu olur' deyip Tamam'a bassa"*): kamera yukarı çıkar, çocuk yürümez; gölge parmakla
   * sürüklenir ya da dokunulan kareye gelir, boş yerde sürüklemek haritayı kaydırır, iki parmak yakınlaştırır. Altta
   * ✖ Vazgeç, ↻ Çevir, ✔ Tamam (yalnız yeşilde). `neden`: kırmızıysa kısa simge (`yerNedenSimgesi`).
   */
  const yerlesRef = useRef<BinaYerlestirme | null>(null);
  yerlesKilidiRef.current = () => !!yerlesRef.current || koyeDonusBekliyorRef.current;
  const [yerles, setYerles] = useState<{ tur: BinaTur; tasi: boolean; uygun: boolean; neden: string | null; yapi?: YapiId } | null>(null);
  const yerlesJestRef = useRef(new YerlesJest());
  /** Kırmızı gölgenin üstündeki neden simgesi (döngü her karede ekran yerine taşır; yeniden çizim yok). */
  const yerlesNedenEl = useRef<HTMLDivElement | null>(null);
  /** Döngüden çağrılır (döngü bir kez kurulur; işlev ref'te güncel kalır). */
  const yerlesYenileRef = useRef<() => void>(() => {});
  const yerlesBaslatRef = useRef<(tur: BinaTur, tasi: boolean, yapi?: YapiId) => void>(() => {});
  const setSeciliTohum = useCallback((e: EkinId | null) => { seciliRef.current = e; fiskiyeRef.current = false; cimenRef.current = false; setSeciliTohumState(e); }, []);
  const oltaRef = useRef<Olta | null>(null);
  // eylemYap → binisDegistir (sonra tanımlanıyor); ref, döngüsel bağımlılığı keser.
  const binisDegistirRef = useRef<() => void>(() => {});
  const [, yenile] = useState(0);
  const tazele = useCallback(() => yenile((n) => n + 1), []);
  /** 🌟 Harf yıldızı: kart bugün İLK KEZ doğru bilindiyse 1 yıldız (`_ciftlikKaynak.ts`). */
  const yildizVer = useCallback((kartId: string) => {
    const d = durumRef.current, s = sahneRef.current;
    if (!yildizKazan(d, kartId)) return;
    if (s) setTimeout(() => { const s2 = sahneRef.current; if (s2) ucurRef.current?.(s2.oyuncuX, ZEMIN_Y + 2.6, s2.oyuncuZ, "+1 🌟", "#fff3a0"); }, 500);
  }, []);
  /** ⛄ Kardan adam gösterisini başlatır (tanımı ara sahne oynatıcısından sonra; başladıysa true). */
  const kardanGosteriRef = useRef<((st: { tur: "kardan" } & KardanOyun, sonra: () => void) => boolean) | null>(null);
  /** ⛄ İlk kardan adam canlanıp Kartopu olur (tanımı ara sahne oynatıcısından sonra; başladıysa true). Sonuç önceden yazılmıştır. */
  const kartopuCanlanmaRef = useRef<((st: KardanOyun, sus: { burun: boolean; atki: boolean }, goster: () => void) => boolean) | null>(null);
  /** Canlanma sahnesi başlayamazsa: bulut, kaide boşalır, Kartopu kaidenin yanında belirip çocuğu bekler. */
  const kartopuCanlanmaYedekRef = useRef<(() => void) | null>(null);
  /** ⛄ Kışın serbest kardan adamın yerdeki topları (çocuk "Yuvarla" deyince oyun başlar ve `senlikRef`'e geçer). */
  const serbestKardanRef = useRef<{ gun: number; st: { tur: "kardan" } & KardanOyun } | null>(null);
  /** Canlanma günü Kartopu iniş yerinde çocuğu bekler (konuşunca ya da gün bitince normal misafir düzenine geçer). */
  const kartopuBekliyorRef = useRef(false);
  const kardanCizRef = useRef<((st: KardanOyun, o?: { halka?: boolean }) => void) | null>(null);
  /**
   * ⛄ Süren kardan oyunu: şenlik günü yarışma (`senlikRef`) ya da kışın serbest topları (`serbestKardanRef`). Serbest
   * günde kardan bir "kip" DEĞİLDİR: kardan oku, HUD ve gri bilgi yalnız top TAŞINIRKEN (`kardanKipi`); görev oku ve
   * ara sahneler normal sürer (bağımsız denetim, 21 Kas 2026).
   */
  const kardanOyunu = () => (senlikRef.current?.tur === "kardan" ? senlikRef.current : serbestKardanRef.current?.st ?? null);
  /** `kisiKonusur` (aşağıda tanımlı): ondan ÖNCE tanımlanan `soruBitir` baykuşun sözünü bununla banda yazar. */
  const kisiKonusurRef = useRef<((r: Omit<BantReplik, "sira" | "toplam">, kisi?: string, kapaninca?: () => void) => boolean) | null>(null);
  const ucurRef = useRef<((x: number, y: number, z: number, metin: string, renk?: string) => void) | null>(null);

  const girdiRef = useRef({ x: 0, z: 0 });
  const tuslarRef = useRef(new Set<string>());
  const yolRef = useRef<{ yol: Array<{ x: number; z: number }>; hedef: Hedef | null; hx: number; hz: number } | null>(null);
  const sesBitisRef = useRef<number | null>(null);
  const sesNoRef = useRef(0);
  const soruNoRef = useRef(0);
  const sonKelimeRef = useRef(0);
  const hasatSeriRef = useRef({ n: 0, t: 0 });
  const zipRef = useRef({ y: 0, vy: 0, inisT: 99, hop: false });
  const sonSohbetRef = useRef<Record<string, number>>({});
  /** 💬 Pıtırcık'ın günün sözünü bugün söylediği gün (oturumluk; kayda yazılmaz): `{[id]: gun}`. */
  const pitirSozGunRef = useRef<Record<string, number>>({});
  const kayitZamanRef = useRef<ReturnType<typeof setTimeout>>();
  const yagmurSesRef = useRef<SurekliSes | null>(null);
  const eylemSayRef = useRef(0);
  const gunKaydedildiRef = useRef(false);
  const ucanNo = useRef(0);
  const [oduller, setOduller] = useState<Odul[]>([]);
  /** Ödülün uçtuğu HUD öğeleri (callback ref'lerle doldurulur). */
  const hedefEl = useRef<Partial<Record<OdulHedef, HTMLElement | null>>>({});
  const hudElRef = useRef<HTMLDivElement | null>(null);
  /** 🎬 Sinema yuvası (sabah gösterisi, köy ara sahnesi, anıt kutlaması): doluyken oyun durgun. */
  const gosteriRef = useRef<Sinema | null>(null);
  const [gosteriYazi, setGosteriYazi] = useState<string | null>(null);
  /** Sinema sürüyor mu (kontroller sıfırlanır) ve ara sahnenin alttaki bandı. */
  const [sinemaAcik, setSinemaAcik] = useState(false);
  /** Seyredilen ara sahne sürüyor mu (`Sinema.araSahne`): üstteki göstergeler gizli. */
  const [araSahne, setAraSahne] = useState(false);
  /** `tek`: bir kişinin tek cümlelik sözü (ara sahne değil): "Geç" düğmesi yok, ✓ kapatır. */
  const [olayBant, setOlayBant] = useState<{ replik: BantReplik | null; tek?: boolean } | null>(null);
  /** 💬 Konuşma bandının alt kutusu: örttüğü pay sahneye yazılır (`altPerde`; odaya sabit kamera çocuğu bandın üstünde tutar). */
  const olayBantAltRef = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const olc = () => {
      const s = sahneRef.current, el = olayBantAltRef.current, dis = el?.parentElement;
      if (!s) return;
      if (!el || !dis) { s.altPerde = 0; return; }
      const a = dis.getBoundingClientRect(), b = el.getBoundingClientRect();
      s.altPerde = a.height > 0 ? Math.min(0.6, Math.max(0, (a.bottom - b.top) / a.height)) : 0;
    };
    olc();
    if (!olayBant) return;
    window.addEventListener("resize", olc);
    return () => { window.removeEventListener("resize", olc); if (sahneRef.current) sahneRef.current.altPerde = 0; };
  }, [olayBant, modal]);
  const balikRef = useRef<BalikUI | null>(null);
  const [balikAcik, setBalikAcik] = useState(false);
  const basiliRef = useRef(false);
  const balikEl = useRef<{ bolge?: HTMLDivElement | null; balik?: HTMLDivElement | null; dolum?: HTMLDivElement | null }>({});
  /** Bugünün şenlik avının yerleri (gün başına bir kez seçilir). */
  const avRef = useRef<{ gun: number; yerler: Array<{ x: number; z: number }> } | null>(null);
  /** Günün keşif yerleri (son yer = ✖ hazine), günde bir seçilir. */
  const kesifRef = useRef<{ gun: number; yerler: Array<{ x: number; z: number }> } | null>(null);
  /** Etkinlik günü (her mevsimin 4. günü): parçaların yerleri; gece etkinliği başladı mı. */
  const etkinlikRef = useRef<{ gun: number; yerler: Array<{ x: number; z: number }>; basladi: boolean } | null>(null);
  /** Mağaradaki güncel kat (kırılanlar uygulanmış) ve sürmekte olan vuruş. */
  const katRef = useRef<Kat | null>(null);
  const vurusRef = useRef<{ i: number; kalan: number } | null>(null);
  /** Yayla yolunun bu seferki durumu (kapı açıldı mı, doğru kart bulundu mu). */
  const yaylaRef = useRef<{ yol: Yol; kapiAcik: boolean; dogru: boolean; soruldu: boolean } | null>(null);
  /** Fısıltı Ormanı'ndaysa bugünkü orman (gün tohumuyla üretilir). */
  const ormanRef = useRef<Orman | null>(null);
  /** Gölge Mağarası'ndaysa: kat, kalpler, merdiven açıldı mı, soru kapısı soruldu mu. */
  const golgeRef = useRef<{ kat: number; k: GolgeKat; kalp: number; merdiven: boolean; soruldu: boolean } | null>(null);
  /** Ateşböceği Korusu'ndaysa bugünkü koru. */
  const koruRef = useRef<Koru | null>(null);
  /** Mercan Koyu'ndaysa günün canlıları. */
  const mercanRef = useRef<ReturnType<typeof resifCanlilari> | null>(null);
  /** Taş Bahçesi'ndeyse: oda, çözüldü mü (kapı açıldı), soru soruldu mu. */
  /** `sikisti`: taşlar artık çözülemeyen yerde (büyük düğme "↺ Baştan" olur, küçük ↺ sallanır). */
  const bulmacaRef = useRef<{ no: number; cozuldu: boolean; soruldu: boolean; sikisti?: boolean } | null>(null);
  /** Fener bir sonraki kez ne zaman yakılabilir (performance.now). */
  const fenerHazirRef = useRef(0);
  /** Sürmekte olan şenlik oyunu (yarış, labirent, kardan adam, soru tezgâhı). */
  const senlikRef = useRef<
    | { tur: "kasik"; t0: number; dusme: number; sallanti: number; donmaT: number; yon: number }
    | { tur: "cuval"; t0: number; sonZipla: number; hedefX: number }
    | { tur: "labirent"; L: Labirent; acik: Set<number>; bulunan: Set<number>; soruldu: Set<number> }
    | ({ tur: "kardan" } & KardanOyun)
    | { tur: "soru"; n: number; dogru: number }
    | null
  >(null);
  const fisekRef = useRef(0);
  /** Bugünün kargaları (gün başına bir kez seçilir; çocuk hasat ettikçe yerleri kaymasın). */
  const kargaRef = useRef<{ gun: number; liste: Array<{ i: number; x: number; z: number }> } | null>(null);
  /** Sağma/kırkma ritmi: ibre gidip gelir, ikinci dokunuş yeşildeyse bir ürün fazla. */
  const [ritim, setRitim] = useState<{ id: number; t0: number; x: number; y: number; yesil: [number, number] } | null>(null);
  const ritimRef = useRef(ritim);
  ritimRef.current = ritim;
  const sesAcildiRef = useRef(false);
  /** İlk dokunuşta ses kilidini aç (her eylemde değil — `primeAudio` sessiz bir Audio çalar). */
  const sesiAc = useCallback(() => {
    if (sesAcildiRef.current) return;
    sesAcildiRef.current = true;
    primeAudio();
  }, []);

  // ---- kayıt -------------------------------------------------------------
  // ☁️ Oyun açıkken hesaptan gelen kayıt yerele YAZILMAZ (kayıt bellekte; üstüne yazılırdı).
  // Kapanınca son kayıt gönderilir, öteki cihazın daha ileri kaydı varsa alınır (`bulutKayit.ts`).
  useEffect(() => {
    const d = durumRef.current;                // yerinde değiştirilen TEK nesne (deneme menüsü de öyle)
    bulutKayitOyunu("kayit_ciftlik", true);
    return () => { try { localStorage.setItem(kayitAnahtari(), JSON.stringify(d)); } catch { /* */ } bulutKayitOyunu("kayit_ciftlik", false); };
  }, []);
  const kaydetSimdi = useCallback(() => {
    try { localStorage.setItem(kayitAnahtari(), JSON.stringify(durumRef.current)); } catch { /* dolu/özel pencere */ }
  }, []);
  const kaydet = useCallback(() => {
    clearTimeout(kayitZamanRef.current);
    kayitZamanRef.current = setTimeout(kaydetSimdi, 700);
  }, [kaydetSimdi]);

  // ---- 🧪 deneme menüsü (gün rozetine uzun basış → veli kapısı; bkz. _ciftlikDeneme.ts) ----
  // Senaryo durumu YERİNDE değiştirir (her yer aynı nesneye bakıyor; geç gelen bir kayıt
  // yazımı bile yeni durumu yazar), kaydeder ve oyunu YENİDEN AÇAR: mevsim, hava, Pıtırcık
  // evleri, keşifler, kaçan tavuklar, kargalar — hepsi açılışta kurulur, yerinde tazeleme
  // birini kaçırırdı. Bekleyen adım (ışınlan + düğme) açılışta `bekleyenDenemeAdimi` ile.
  /** Veli kapısının arkasındaki pencere (deneme menüsü ya da oyun modu). */
  const [veliKapisi, setVeliKapisi] = useState<null | "deneme" | "mod" | "ayar">(null);
  /** 🧪 Yönetici hesabında deneme menüsü tek dokunuş, sorusuz. */
  const { isAdmin } = useSubscription();
  const denemeYenidenAc = useCallback((yeni?: CiftlikDurum) => {
    const d = durumRef.current;
    if (yeni) {
      for (const k of Object.keys(d)) delete (d as unknown as Record<string, unknown>)[k];
      Object.assign(d, yeni);
    }
    kaydetSimdi();
    window.location.reload();
  }, [kaydetSimdi]);
  const denemeYedekle = useCallback(() => {
    try {
      const yk = denemeYedekAnahtari();
      if (!localStorage.getItem(yk)) localStorage.setItem(yk, JSON.stringify(durumRef.current));
    } catch { /* dolu/özel pencere */ }
  }, []);
  /** `eylemsiz`: senaryonun kendiliğinden yaptığı ilk iş (ağacı sallamak gibi) yapılmaz; yalnız yere ışınlanılır
   *  (ayar paneli açık gelirken elma yağmuru panelin arkasında akıp gitmesin). */
  const denemeUygula = useCallback((id: DenemeId, eylemsiz = false) => {
    const sn = denemeSenaryosu(id);
    if (!sn) return;
    denemeYedekle();
    const d = durumRef.current;
    d.magara.kat = null;                       // mağaradaysan dışarıda uyanırsın
    const adim = sn.kur(d);
    denemeAdimiYaz(id, eylemsiz ? { ...adim, eylem: false } : adim);
    denemeYenidenAc();
  }, [denemeYedekle, denemeYenidenAc]);
  /** 🎚️ Deneme menüsünden ayar paneli: cihazdaki ayar düğmesi anahtarını açar, oyunu elma ağacının önüne kurar
   *  (ağaç sallanmaz) ve yeni sayfada paneli kendiliğinden açtırır. ⚠️ Anahtar "yönetici hesabıyla açık aile
   *  tabletinde çocuk düğmeyi görmesin" diye var: yöneticide de TAZE veli kapısı ister (🧪 yöneticide kapısız açılır). */
  const ayarPaneliDeneme = useCallback(() => {
    gelistiriciAyarAc(true);
    ayarPaneliAcmaIste("ciftlik");
    denemeUygula("elma", true);
  }, [denemeUygula]);
  const ayarPaneliDenemeAc = useCallback(() => {
    if (denemeVeliTaze()) ayarPaneliDeneme();
    else { setModal(null); setVeliKapisi("ayar"); }
  }, [ayarPaneliDeneme, setModal]);
  const denemeYedekGeri = useCallback(() => {
    let ham: string | null = null;
    try { const yk = denemeYedekAnahtari(); ham = localStorage.getItem(yk); localStorage.removeItem(yk); } catch { /* özel pencere */ }
    if (!ham) return;
    denemeYenidenAc(kayitCoz(ham));
  }, [denemeYenidenAc]);
  const denemeYeniOyun = useCallback(() => {
    denemeYedekle();
    denemeYenidenAc(yeniDurum());
  }, [denemeYedekle, denemeYenidenAc]);
  const denemeMenusuAc = useCallback(() => {
    if (soruRef.current || gosteriRef.current || modalRef.current?.tur === "gece") return;
    if (isAdmin || denemeKisayolAcik() || denemeVeliTaze()) setModal({ tur: "deneme" }); else setVeliKapisi("deneme");
  }, [isAdmin, setModal]);
  /** 🛡️ Oyun modu (Sakin/Macera/Kahraman) — veli seçer. */
  const modMenusuAc = useCallback(() => {
    if (soruRef.current || gosteriRef.current || modalRef.current?.tur === "gece") return;
    if (denemeVeliTaze()) setModal({ tur: "mod" }); else setVeliKapisi("mod");
  }, [setModal]);

  // ---- küçük geri bildirimler ------------------------------------------------
  /** 📬 Ara sahne sürerken, kapanış ekranında ve kartlı soru açıkken bekleyen bildirimler: örtmez, kaybolmaz, bitince sırayla çıkar (`_ciftlikBildirim.ts`). */
  const bekleyenBildirimRef = useRef<BekleyenBildirim[]>([]);
  const bildirimBeklet = useCallback((ikon: string, metin: string) => {
    bekleyenBildirimRef.current = sirayaKoy(bekleyenBildirimRef.current, { ikon, metin });
  }, []);
  const bildir = useCallback((ikon: string, metin: string) => {
    if (gosteriRef.current?.araSahne || madenSoruRef.current || tablaRef.current) { bildirimBeklet(ikon, metin); return; }
    const id = ++ucanNo.current;
    // Aynı pankart ekrandayken yenisi eklenmez (art arda basınca üç kopya üst üste biniyordu).
    setBildirimler((b) => (b.some((x) => x.metin === metin) ? b : [...b.slice(-2), { id, ikon, metin }]));
    setTimeout(() => setBildirimler((b) => b.filter((x) => x.id !== id)), 2800);
  }, [bildirimBeklet]);
  const ucur = useCallback((x: number, y: number, z: number, metin: string, renk?: string) => {
    const s = sahneRef.current;
    if (!s) return;
    const e = s.ekranKonumu(x, y, z);
    if (!e.gorunur) return;
    // 🪧 Yazı harf kartının üstünden geçmez: yanına kayar, yer yoksa çıkmaz.
    const p = kartsizYer(e, (q) => [yaziKutusu(q, metin)], s.harfKutulari(), window.innerWidth, window.innerHeight);
    if (!p) return;
    const id = ++ucanNo.current;
    setUcanlar((u) => [...u.slice(-7), { id, x: p.x, y: p.y, metin, renk }]);
    setTimeout(() => setUcanlar((u) => u.filter((q) => q.id !== id)), 1100);
  }, []);
  ucurRef.current = ucur;
  // ---- ⚠️ AYNI SEBEP TEKRARI (tur 60, `_ciftlikUyari.ts`) -------------------------------------------------
  // Kullanıcı: art arda basınca aynı uyarı her basışta yeniden çıkıp çocuğun yanında üst üste biniyordu.
  // Bütün "yapılamaz" uyarıları `uyar`dan geçer: ilk kez yazı (yeri değişmez) + hayır sesi; ~7 sn içinde aynı
  // sebep yine gelirse yazı YOK, eksik olan HUD parçası sallanır + yumuşak "tok"; üçüncü takılışta çözüm oku.
  const uyariRef = useRef<UyariSuzgeci>(new Map());
  // ---- 👆 ARTÇI BASIŞ (tur 75, `_ciftlikArtci.ts`) -------------------------------------------------------------
  // Kullanıcı: taşı tak tak kırınca bir fazla basış önündeki toprağa gidip "tarla dolu" diyor, ok dükkânı gösteriyordu.
  // `isBittiRef`: son biten iş; `basisRef`: son iki YENİ basışın zamanı; `basisYeniRef`: şu anki eylem bir girdiden mi
  // (true yeni basış, false basılı tutmanın tekrarı, null girdi dışı çağrı = eski davranış).
  const isBittiRef = useRef<IsBitti | null>(null);
  const basisRef = useRef({ t: -1e9, onceki: -1e9 });
  const basisYeniRef = useRef<boolean | null>(null);
  /** 🪨 Çocuğun en son vurduğu çok büyük engel (Çiftçi penceresi onu en üstte gösterir; kayda yazılmaz). */
  const devEngelSonRef = useRef<string | null>(null);
  const cozumOkuRef = useRef<(CozumOku & { sebep: UyariSebep; yer: [number, number, number] }) | null>(null);
  /** 🧭 Bu cihazda oku bir kez gösterilmiş sebepler (sonra ok yerine sağ üstte sallanan simge: `cozumIpucu`). */
  const okGorulenRef = useRef<Set<string>>(okGorulenOku());
  /** Görevin çözüm oku bu oturumda ilk kez gösterilen sebep (o ok görev sürdükçe kalır; sonraki seferde simge). */
  const gorevOkuGorulenRef = useRef<UyariSebep | null>(null);
  /** Sağ sütunun altında sallanan çözüm simgesi (🛒 💧 🛏️ 🪚): sebep, yeri, ne zamana dek. Dokununca ok bir kez daha. */
  const ipucuRef = useRef<{ sebep: UyariSebep; yer: [number, number, number]; bitis: number } | null>(null);
  /** Eksik olanı salla (`data-salla`). 7 yaş altı ya da Sakin kipte daha büyük ve parlamalı. */
  const eksikSalla = useCallback((yer: SallaYer) => {
    const el = document.querySelector<HTMLElement>(`[data-salla="${yer}"]`) ?? (yer === "tarla" ? document.querySelector<HTMLElement>('[data-salla="eylem"]') : null);
    if (!el?.animate) return;
    const { kareler, sure } = sallaKareleri(sallaBuyukMu(getAge(), durumRef.current.oyunModu));
    el.animate(kareler as Keyframe[], { duration: sure, easing: "ease-out" });
  }, []);
  const uyar = useCallback((sebep: UyariSebep, yaz: () => void, salla: SallaYer = "eylem") => {
    const simdi = performance.now();
    // Tur 75: çözüm oku yalnız BİLEREK takılışları sayar (yeni basış, hızlı tekrar değil, iş bitişinden uzak).
    const yeni = basisYeniRef.current;
    const bilerek = yeni === null || bilerekMi({ simdi, yeni, basis: basisRef.current.t, oncekiBasis: basisRef.current.onceki, sonBitis: isBittiRef.current?.t ?? -1e9, sebep });
    const k = uyariSuz(uyariRef.current, sebep, simdi, undefined, bilerek);
    if (k.tur === "yazi") { SES.hayir(); yaz(); }
    else { SES.tok(); eksikSalla(salla); }
    // Tur 65: üçüncü ve sonraki takılışlarda (ok kalkmışsa ve sebep sürüyorsa yeniden); aynı sebeple ok açıksa
    // yeniden başlatılmaz. Çözüm yapılamıyorsa (tohuma altın yetmiyor, çapa en üstte) ok hiç çıkmaz.
    const s = sahneRef.current;
    const sabitYer = k.ok && s?.ciftlikte && cozumOkuRef.current?.sebep !== sebep && cozumYapilabilirMi(sebep, cozumAlinirlik(durumRef.current)) ? COZUM_YERI[sebep] : undefined;
    // 🪚 Çok büyük engelde ok köy yolunu gösterir (Marangoz köyde; pencere atölyesinde).
    const yer: [number, number, number] | undefined = sabitYer;
    if (yer && s) {
      // Çocuk zaten hedefin dibindeyse ok yerine hedefin üstünde kısa parlama + simge.
      if (cozumDibindeMi(yer, { x: s.oyuncuX, z: s.oyuncuZ })) { s.parcacik("altin", yer[0], yer[1], yer[2], 12); ucur(yer[0], yer[1] + 0.4, yer[2], COZUM_SIMGE[sebep] ?? "✨"); }
      // 🧭 Ok bu cihazda yalnız İLK seferde; sonra sağ üstte sallanan çözüm simgesi (dokununca ok bir kez daha).
      else if (cozumIpucu(okGorulenRef.current, sebep) === "ok") cozumOkuRef.current = { sebep, yer, bitis: simdi + COZUM_OKU_MS, t0: simdi, uzaklasti: false };
      else if (gorevOkuGorulenRef.current !== sebep) ipucuRef.current = { sebep, yer, bitis: simdi + COZUM_OKU_MS };   // aynı sebebin görev oku ekrandaysa simge yok
    }
  }, [eksikSalla, ucur]);
  const mutluZipla = useCallback((g = 3.2) => {
    if (zipRef.current.y <= 0.001) zipRef.current.vy = g;
  }, []);

  /** Ödülü ekran noktasından HUD'daki yerine uçur (en çok 6 kopya, sırayla). */
  const odulGonder = useCallback((sx: number, sy: number, ikon: string, hedef: OdulHedef, adet = 1) => {
    const el = hedefEl.current[hedef];
    const r = el?.getBoundingClientRect();
    const W0 = window.innerWidth, H0 = window.innerHeight;
    // Hedef gizliyse (pencere açıkken alt çubuk yok) ekranın o köşesine uçar.
    const ust = hedef === "altin" || hedef === "senlik";
    const tx = r && r.width ? r.left + r.width / 2 : ust ? W0 - 70 : W0 / 2;
    const ty = r && r.width ? r.top + r.height / 2 : ust ? 32 : H0 - 60;
    const n = Math.max(1, Math.min(6, Math.round(adet)));
    const yeni: Odul[] = [];
    // 🪧 Ödül resmi harf kartının üstünden uçmaz: yolu kartlara değmeyen bir yerden çıkar; yol yoksa çizilmez (HUD'daki yeri yine zıplar).
    const p = kartsizYer({ x: sx, y: sy }, (q) => odulKutulari(q, { x: tx, y: ty }, n), sahneRef.current?.harfKutulari() ?? [], W0, H0);
    const cx = p?.x ?? sx, cy = p?.y ?? sy;
    for (let i = 0; i < n; i++) {
      const ox = (i - (n - 1) / 2) * 24;
      yeni.push({ id: ++ucanNo.current, ikon, x: cx + ox, y: cy, dx: tx - cx - ox, dy: ty - cy, gecikme: i * ODUL_ARA_MS });
    }
    if (p) setOduller((o) => [...o.slice(-30), ...yeni]);
    yeni.forEach((_, i) => setTimeout(() => {
      SES.varis(i);
      hedefEl.current[hedef]?.animate(
        [{ transform: "scale(1)" }, { transform: "scale(1.3)" }, { transform: "scale(1)" }],
        { duration: 260, easing: "ease-out" },
      );
    }, i * ODUL_ARA_MS + ODUL_MS - 40));
    setTimeout(() => setOduller((o) => o.filter((q) => !yeni.some((y) => y.id === q.id))), (n - 1) * ODUL_ARA_MS + ODUL_MS + 120);
  }, []);
  /** Dünyadaki bir noktadan uçur (görünmüyorsa ekranın ortasından). */
  const odulDunya = useCallback((x: number, y: number, z: number, ikon: string, hedef: OdulHedef, adet = 1) => {
    const p = sahneRef.current?.ekranKonumu(x, y, z);
    if (p?.gorunur) odulGonder(p.x, p.y, ikon, hedef, adet);
    else odulGonder(window.innerWidth / 2, window.innerHeight * 0.5, ikon, hedef, adet);
  }, [odulGonder]);
  /** Altını kaç para resmiyle göstereyim (1-6): az altın tek para, çok altın yağmur. */
  const paraSayisi = (n: number) => Math.max(1, Math.min(6, Math.ceil(n / 25)));

  /**
   * Dostluk kalbi geldi: o kalbin olayını GÖSTER (kalp yolu, Pıtırcık penceresinde).
   * 8. kalpte Pıtırcık neşeyle zıplar (konfeti), 10. kalpte en iyi dost kutlaması.
   */
  /** 💞 Sırada bekleyen dostluk sahneleri (`kalpKutla` ekler, aşağıdaki bekçi döngüsü uygun anda oynatır). */
  /** 💞 Son kalp anı ve son dostluk sahnesinin bittiği an (ms): sahne bildirimden biraz sonra, iki sahne arka arkaya değil. */
  const dostKalpRef = useRef(0), dostBittiRef = useRef(-1e9);
  const kalpKutla = useCallback((id: PitirId) => {
    const d = durumRef.current, s = sahneRef.current;
    const k = d.pitir[id].kalp;
    const o = KALP_OLAYLARI[k];
    const g = s?.pitirler.get(id);
    // 💞 Dostluk sahnesi (3, 7 ve 10. kalp): bir kez, ÇİFTLİKTE ara sahne (`dostOlayi`). Bekleyen sahne kayıttan
    // türer (`bekleyenDostSahneleri`); pencere, soru ya da başka sahne kapanınca ve çocuk çiftlikteyken (bildirimden
    // biraz sonra) oynar; "görüldü" sahne BAŞLAYINCA yazılır.
    if (dostSahnesi(id, k)) dostKalpRef.current = performance.now();
    if (!o) return;
    const pk = PITIRLER[id];
    bildir(o.ikon, yz(SABLON.kalp(pk.ad, k, k === 5 ? { tr: pk.guclu, en: pk.gucluEn } : k === 6 ? SABLON.bunuDaSever(URUNLER[pk.sevdigi2].ikon) : { tr: o.metin, en: o.metinEn })));
    if (!s || !g) return;
    if (k >= 8) {
      s.parcacik("konfeti", g.x, ZEMIN_Y + 1.6, g.z, k === KALP_AZAMI ? 40 : 22);
      for (let i = 0; i < (k === KALP_AZAMI ? 5 : 3); i++) setTimeout(() => sahneRef.current?.pitirSevin(id), i * 420);
      sfx(k === KALP_AZAMI ? "kutlama" : "seri");
    } else sfx("seri");
    if (k === KALP_AZAMI) {
      ucur(g.x, ZEMIN_Y + 2, g.z, `🏆 +${EN_IYI_DOST_ODUL} 🪙`, "#ffd84a");
      odulDunya(g.x, ZEMIN_Y + 1.2, g.z, "🪙", "altin", paraSayisi(EN_IYI_DOST_ODUL));
    }
  }, [bildir, odulDunya, ucur]);

  /** Ürünün adını dinlet (kelimeyi bağlamda duyma). Soru açıkken ASLA. */
  const kelimeSoyle = useCallback((ikon: string) => {
    if (soruRef.current) return;
    const now = performance.now();
    if (now - sonKelimeRef.current < 1800) return;
    const it = urunKelimesi(ikon, lang);
    if (!it) return;
    sonKelimeRef.current = now;
    void playItem(it);
  }, [lang]);
  /** Kristal/cevher çıktı: resmi HUD'daki maden çipine uçar, kristalin rengi İngilizce söylenir. */
  /** 📜 Tarif sayfası ödülü: bilinmeyen en kolay tarifi açar; hepsi biliniyorsa altın verir. */
  const tarifSayfasi = useCallback((nereden: string) => {
    const d = durumRef.current;
    const y = tarifBul(d);
    if (y) setTimeout(() => bildir("📜", yz(SABLON.tarifSayfasi(nereden, YEMEKLER[y].ikon, ad2(YEMEKLER[y])))), 900);
    else { d.altin += TARIF_YERINE_ALTIN; setTimeout(() => bildir("📜", yz(SABLON.tarifHepsi(nereden, TARIF_YERINE_ALTIN))), 900); }
  }, [bildir]);
  const madenOdulu = useCallback((x: number, z: number, liste: MadenId[]) => {
    liste.forEach((m, i) => {
      setTimeout(() => {
        ucur(x, ZEMIN_Y + 1.2 + i * 0.15, z, `+1 ${madenIkon(m)}`, "#bfe9ff");
        odulDunya(x, ZEMIN_Y + 0.6, z, madenIkon(m), "maden", 1);
        SES.kristal(i);
      }, i * 140);
    });
    const ilk = liste.find((m) => m in KRISTAL_KELIME) as KristalRenk | undefined;
    if (ilk) setTimeout(() => kelimeSoyle(KRISTAL_KELIME[ilk]), 260);
  }, [kelimeSoyle, odulDunya, ucur]);

  // ---- olaylardan sonra: görev, Pıtırcık gelişi, seviye ----------------------
  const sonrasi = useCallback((onceSeviye: number) => {
    const d = durumRef.current;
    const s = sahneRef.current;
    // Günün 3 işi bittiyse hediye sandığı (görevden ÖNCE: "Günün işini bitir" görevi aynı anda tamamlansın).
    const gr = gunlukKontrol(d);
    if (gr) {
      bildir("🎁", yz(SABLON.gunlukTamam(gr.altin, gr.adet, EKINLER[gr.tohum].ikon)));
      kutla("sandik");
      if (s) s.parcacik("konfeti", s.oyuncuX, ZEMIN_Y + 1.6, s.oyuncuZ, 26);
      setTimeout(() => odulGonder(window.innerWidth / 2, 116, "🪙", "altin", paraSayisi(gr.altin)), 300);
      setTimeout(() => odulGonder(window.innerWidth / 2, 116, EKINLER[gr.tohum].ikon, "tohum", gr.adet), 650);
    }
    const onceGrup = acikGrupSayisi(d);
    const bitenGorevler = gorevKontrol(d);
    for (const g of bitenGorevler) {
      bildir("🏅", yz(SABLON.gorevTamam({ tr: g.metin, en: g.metinEn }, g.odul)));
      kutla("gorev");
      if (s) s.parcacik("konfeti", s.oyuncuX, ZEMIN_Y + 1.6, s.oyuncuZ, 16);
      // Ödül bildirimin olduğu yerden altına uçar.
      setTimeout(() => odulGonder(window.innerWidth / 2, 116, "🪙", "altin", paraSayisi(g.odul)), 350);
    }
    // 🔓 Kilit kuralı: grubun altısı bitti, yeni hedefler açıldı (öğretici adımlarında duyurulmaz).
    if (bitenGorevler.length && onceGrup >= GOREV_OGRETICI && acikGrupSayisi(d) > onceGrup) bildir("🔓", t3(M3.yeniHedefler, getGameLang()));
    // 📜 Şartı sağlanan tarifler açılır ve duyurulur.
    for (const y of tarifKontrol(d)) { bildir("📜", yz(SABLON.yeniTarif(YEMEKLER[y].ikon, ad2(YEMEKLER[y])))); kutla("gorev"); }
    // 🗺️ Yolculuk: biten bölümün ödülü (bir kez) ve kutlaması.
    for (const b of bolumKontrol(d)) {
      const o = bolumOdulu(b);
      bildir("🗺️", yz(SABLON.bolumTamam(b.no, b.ikon, ad2(b), o.altin, o.yildiz)));
      kutla("gorev");
      tarifSayfasi(yz(YAZI.bolumOdulu));
      if (s) s.parcacik("konfeti", s.oyuncuX, ZEMIN_Y + 1.8, s.oyuncuZ, 36);
    }
    for (const g of diyarKontrol(d)) {
      bildir("🗺️", yz(SABLON.diyarGorevi(g.ikon, { tr: g.metin, en: g.metinEn }, g.odul)));
      kutla("gorev");
      setTimeout(() => odulGonder(window.innerWidth / 2, 116, "🪙", "altin", paraSayisi(g.odul)), 350);
    }
    for (const id of pitirGelisKontrol(d)) {
      const p = PITIRLER[id];
      bildir(p.ikon, yz(SABLON.pitirGeldi(p.ad)));
      sfx("guc");
      s?.varliklariEsitle(d);
    }
    const sonra = seviyeOf(d.xp);
    if (sonra > onceSeviye) {
      const yeni = EKIN_SIRASI.filter((e) => EKINLER[e].seviye === sonra).map((e) => EKINLER[e].ikon).join(" ");
      const tarif = "";   // tarifler artık seviyeyle değil ŞARTLA açılır (`tarifKontrol`)
      const acilim = SEVIYE_ACILIM[sonra];
      bildir("⭐", yz(SABLON.seviye(sonra, yeni, tarif, acilim ? { tr: acilim, en: SEVIYE_ACILIM_EN1[sonra] ?? acilim } : null)));
      kutla("seviye");
      if (s) s.parcacik("altin", s.oyuncuX, ZEMIN_Y + 1.4, s.oyuncuZ, 20);
    }
    eylemSayRef.current++;
    kaydet();
  }, [bildir, kaydet, odulGonder, tarifSayfasi]);

  /** Bugünün keşiflerini ve ✖ hazineyi sahneye koy. Yerler GÜNDE BİR seçilir. */
  const kesifHazirla = useCallback(() => {
    const s = sahneRef.current, d = durumRef.current;
    if (!s) return;
    const k = gununKesfi(d);
    if (!k) {
      kesifRef.current = null; s.kesifAyarla([], [], null);
      const kacan = kacanTavuklar(d).filter((id) => tavukKacakMi(d, id));
      if (!kacan.length) s.kacakAyarla(new Map());
      return;
    }
    if (kesifRef.current?.gun !== d.gun) {
      const dyn = dinamikEngel(d);
      kesifRef.current = { gun: d.gun, yerler: kesifYerleri(harita, dyn, d.gun, KESIF_SAYI) };
    }
    // Kaçan tavuklar (bu sabah kümesten kaçtılarsa): köyün yürünür yerlerine dağılır.
    const kacan = kacanTavuklar(d).filter((id) => tavukKacakMi(d, id));
    const dyn2 = dinamikEngel(d);
    const kYer = kacan.length ? senlikSaklamaYerleri(harita, dyn2, d.gun, kacan.length, 7).filter((p) => p.x < 38) : [];
    s.kacakAyarla(new Map(kacan.map((id, i) => [id, { x: (kYer[i] ?? kYer[0] ?? { x: 14, z: 13 }).x + 0.5, z: (kYer[i] ?? kYer[0] ?? { x: 14, z: 13 }).z + 0.5 }])));
    const y = kesifRef.current.yerler;
    s.kesifAyarla(
      y.slice(0, KESIF_SAYI).map((p, i) => ({ ...p, sablon: KESIF_SABLON[kesifTuru(d.gun, i)] })),
      k.bulunan,
      k.kazildi ? null : y[KESIF_SAYI] ?? null,
    );
  }, [harita]);

  /** Yakala · tanı · bırak: canlı sepete girmez, adını duyar, suya döner. */
  const yakalandi = useCallback((id: CanliId, carpan: number) => {
    const d = durumRef.current;
    const s = sahneRef.current;
    const once = seviyeOf(d.xp);
    const c = CANLILAR[id];
    const r = canliYakala(d, id, carpan);
    enerjiHarca(d, "balik", true);
    // 🎣 Balık Derbisi: bazı canlılar etiketli; üç etiket bir ödül.
    const derbi = derbiTutus(d);
    if (derbi?.etiket) setTimeout(() => {
      if (derbi.odul) { sfx("kutlama"); bildir("🏆", yz(SABLON.derbiKazandin(derbi.sayi, DERBI_HEDEF, derbi.odul))); }
      else bildir("🏷️", yz(SABLON.etiketli(derbi.sayi, DERBI_HEDEF)));
    }, 600);
    if (s) {
      ucur(s.oyuncuX, ZEMIN_Y + 2, s.oyuncuZ, `${c.ikon} +${r.odul} 🪙`, carpan > 1 ? "#ffd84a" : undefined);
      s.parcacik(carpan > 1 ? "altin" : "su", s.oyuncuX + Math.sin(s.yon) * 1.4, ZEMIN_Y + 0.3, s.oyuncuZ + Math.cos(s.yon) * 1.4, 16);
      odulDunya(s.oyuncuX, ZEMIN_Y + 1.6, s.oyuncuZ, "🪙", "altin", paraSayisi(r.odul));
    }
    sfx("topla");
    mutluZipla(3);
    bildir(c.ikon, yz(r.yeni ? SABLON.yeniCanli(ad2(c)) : SABLON.merhabaCanli(ad2(c))));
    kelimeSoyle(c.ikon);
    sonrasi(once);
  }, [bildir, kelimeSoyle, mutluZipla, odulDunya, sonrasi, ucur]);

  // ---- soru ---------------------------------------------------------------
  const soruSesi = useCallback((q: SoruUI) => {
    const no = ++sesNoRef.current;
    sesBitisRef.current = null;
    void soruSesiCal(q.s).then(() => {
      if (no !== sesNoRef.current || soruRef.current?.no !== q.no) return;
      sesBitisRef.current = performance.now();
    });
  }, []);

  // ---- şenlik oyunları -------------------------------------------------------
  /** Pıtırcık rakipleri bırak (yarış bitti/iptal). */
  const rakipBirak = useCallback(() => {
    const s = sahneRef.current, d = durumRef.current;
    if (!s) return;
    for (const id of dostlar(d).slice(0, 3)) s.pitirSerbest(id);
  }, []);
  /** Şenlik oyunu bitti: madalya + ödül yazılır ve gösterilir. `hazirAltin`: sonuç önceden yazıldı (kardan adam), yalnız gösterilir. */
  const senlikBitir = useCallback((id: SenlikOyunId, derece: Derece, ek = "", hazirAltin?: number) => {
    const d = durumRef.current, s = sahneRef.current;
    const once = seviyeOf(d.xp);
    const altin = hazirAltin ?? senlikOyunBitir(d, id, derece);
    senlikRef.current = null;
    rakipBirak();
    sfx("kutlama"); mutluZipla(4.2);
    if (s) {
      s.parcacik("konfeti", s.oyuncuX, ZEMIN_Y + 1.6, s.oyuncuZ, 34);
      ucur(s.oyuncuX, ZEMIN_Y + 2.2, s.oyuncuZ, `${MADALYA[derece]} ${adYz(OYUN_BILGI[id])}!`, "#ffd84a");
      if (altin) odulDunya(s.oyuncuX, ZEMIN_Y + 1.2, s.oyuncuZ, "🪙", "altin", paraSayisi(altin));
    }
    bildir(MADALYA[derece], yz(SABLON.senlikDerece(ad2(OYUN_BILGI[id]), derece, altin, ek)));
    sonrasi(once);
    tazele();
  }, [bildir, mutluZipla, odulDunya, rakipBirak, sonrasi, tazele, ucur]);
  /**
   * ⛄ Kardan adamı çiz: toplar, süs ve sıradaki hedefin işaretleri (yerde parlayan halka + kaidenin ⛄ tabelası).
   * Zıplayan ok HUD tikinde aynı hedefe konur (`kardanSiradaki`). `halka: false` gösteride ve bitişte.
   */
  const kardanCiz = useCallback((st: KardanOyun, o: { sus?: { burun: boolean; atki: boolean }; halka?: boolean; tabela?: boolean } = {}) => {
    const s = sahneRef.current;
    if (!s) return;
    const hd = o.halka === false ? null : kardanSiradaki(st, s.oyuncuX, s.oyuncuZ);
    s.kardanAyarla(st.toplar, o.sus ?? { burun: false, atki: false }, { hedef: hd && { x: hd.x, z: hd.z, r: hd.r }, tabela: o.tabela === false ? null : adYz(OYUN_BILGI.kardan) });
  }, []);
  kardanCizRef.current = kardanCiz;
  /** Top kaideye kondu (çocuğun düğmesiyle ya da Kartopu'nun gösterisinin sonunda): ses, parıltı; üçüncüsünde süs ve bitiş. */
  const kardanKondu = useCallback((st: { tur: "kardan" } & KardanOyun, r: KardanSonuc) => {
    const d = durumRef.current, s = sahneRef.current, K = KARDAN.kaide;
    if (!s || r.tur !== "kondu") return;
    sfx("topla"); s.parcacik("parilti", K.x, ZEMIN_Y + 1, K.z, 12);
    if (!r.bitti) { kardanCiz(st); return; }
    // ⛄ SONUÇ SAHNEDEN ÖNCE YAZILIR (bağımsız denetim, 21 Kas 2026): süs, derece, ödül, sayaç, günün işareti ve ilk
    // kardan adamsa Kartopu'nun gelişi (`kardanAdamBitti`), sonra kayıt. Canlanma sahnesi yalnız görüntüdür: çıkış, arka
    // plan, "Geç" ya da başlamayan sahne sonucu bozmaz. Bildirimler sahne bitince gösterilir.
    const once = seviyeOf(d.xp);
    const mod = st.mod ?? "senlik", sonuc = kardanAdamBitti(d, mod);
    const sus = { burun: sonuc.burun, atki: sonuc.atki };
    senlikRef.current = null;
    if (mod === "serbest") serbestKardanRef.current = null;   // bugünkü kardan adam bitti (kaidede kalır ya da canlanır)
    kaydetSimdi();
    kardanCiz(st, { sus, halka: false, tabela: false });
    const goster = () => {
      if (mod === "senlik" && sonuc.derece) senlikBitir("kardan", sonuc.derece, m2(sonuc.burun || sonuc.atki ? M2.kardanSus(`${sonuc.burun ? "🥕" : ""}${sonuc.atki ? "🧣" : ""}`) : M2.kardanSussuz, lang), sonuc.altin);
      else {
        sfx("kutlama"); mutluZipla(3.2);
        s.parcacik("konfeti", s.oyuncuX, ZEMIN_Y + 1.6, s.oyuncuZ, 24);
        odulDunya(s.oyuncuX, ZEMIN_Y + 1.2, s.oyuncuZ, "🪙", "altin", paraSayisi(sonuc.altin));
        bildir("⛄", m2(M2.kardanSerbestBitti(sonuc.altin), lang));
        sonrasi(once);
        tazele();
      }
      if (sonuc.kartopuGeldi) { bildir(PITIRLER.kartopu.ikon, yz(SABLON.pitirGeldi(PITIRLER.kartopu.ad))); sfx("guc"); }
    };
    // Kartopu'yu çocuk kendisi yapar: ilk kardan adam canlanır (`kartopuCanlanmaBaslat`; başlayamazsa yine bulutla
    // kaide boşalır, Kartopu kaidenin yanında belirir). Sonraki kardan adamlar kaidede kalır.
    if (sonuc.kartopuGeldi) { if (!kartopuCanlanmaRef.current?.(st, sus, goster)) { kartopuCanlanmaYedekRef.current?.(); goster(); } return; }
    goster();
  }, [bildir, kardanCiz, kaydetSimdi, mutluZipla, odulDunya, senlikBitir, sonrasi, tazele, lang]);
  const soruBaslat = useCallback((tur: SoruUI["tur"], baglam: { pitir?: PitirId; canli?: CanliId; hucre?: number }, sans = 1): boolean => {
    // 🎬 Sinema yuvası doluyken hiçbir soru açılmaz (çağıranın durgununa güvenilmez).
    if (!soruAcilabilir({ sinema: !!gosteriRef.current })) return false;
    // 🧠 Tempo izin vermezse soru yok — çağıran sorusuz yola düşer (ödül yine verilir).
    if (!soruIzni(SORU_KAYNAK[tur], sans)) return false;
    const s = soruKur(lang);
    if (!s) return false;
    soruSoruldu();
    const q: SoruUI = { no: ++soruNoRef.current, tur, s, baslangic: performance.now(), acik: false, acikAt: null, sonuc: null, ...baglam };
    setSoru(q);
    soruSesi(q);
    return true;
  }, [lang, setSoru, soruSesi]);

  // Şıklar ancak ses bitip BAKIŞ payı geçince açılır (bkz. _ciftlikSoru).
  useEffect(() => {
    if (!soru || soru.acik) return;
    const t = setInterval(() => {
      const q = soruRef.current;
      if (!q || q.acik) return;
      if (soruAcikMi({ simdi: performance.now(), baslangic: q.baslangic, sesBitis: sesBitisRef.current })) {
        setSoru({ ...q, acik: true, acikAt: performance.now() });
      }
    }, 90);
    return () => clearInterval(t);
  }, [soru, setSoru]);

  /** 😋 Sepetten bir şey ye: enerji + (pişmiş yemekse) güç. */
  const yemekYe = useCallback((anahtar: string) => {
    const d = durumRef.current, s = sahneRef.current;
    const u = anahtarCoz(anahtar).urun;
    const r = ye(d, anahtar);
    if (!r) return;
    sfx("topla");
    if (s) {
      s.eylemOynat("sepet");
      ucur(s.oyuncuX, ZEMIN_Y + 2, s.oyuncuZ, `${URUNLER[u].ikon} ⚡+${Math.round(r.enerji)}${r.guc ? ` ${GUCLER[r.guc].ikon}` : ""}`, "#ffd84a");
      if (r.guc) s.parcacik("altin", s.oyuncuX, ZEMIN_Y + 1.2, s.oyuncuZ, 14);
    }
    if (r.guc) bildir(GUCLER[r.guc].ikon, yz(SABLON.guc(ad2(GUCLER[r.guc]), { tr: GUCLER[r.guc].metin, en: GUCLER[r.guc].metinEn })));
    kelimeSoyle(URUNLER[u].ikon);
    tazele();
  }, [bildir, kelimeSoyle, tazele, ucur]);

  /** 🏛️ Bağışla: vitrin anında yenilenir; kilometre taşının hediyesi uçar. */
  const muzeBagis = useCallback((id: string) => {
    const d = durumRef.current, s = sahneRef.current;
    const once = seviyeOf(d.xp);
    const r = muzeBagisla(d, id);
    if (!r) return;
    sfx("topla");
    kelimeSoyle(muzeIkon(id));
    if (s) {
      s.muzeKur(new Set(d.muze.bagis), MUZE_SALONLARI, muzeIkon);
      ucur(s.oyuncuX, ZEMIN_Y + 2, s.oyuncuZ, yz(SABLON.vitrinde(muzeIkon(id))), "#ffd84a");
    }
    for (const o of r.oduller) {
      sfx("kutlama"); mutluZipla(3.6);
      if (s) s.parcacik("konfeti", s.oyuncuX, ZEMIN_Y + 1.6, s.oyuncuZ, 30);
      bildir("🏛️", yz(o.esik === 0 ? SABLON.muzeHepsi(o.altin) : SABLON.muzeEsik(o.esik, o.altin, o.tohumlar.map((t) => EKINLER[t].ikon).join(""), o.maden.length)));
      setTimeout(() => odulGonder(window.innerWidth / 2, 116, "🪙", "altin", paraSayisi(o.altin)), 350);
    }
    sonrasi(once); tazele();
  }, [bildir, kelimeSoyle, mutluZipla, odulGonder, sonrasi, tazele, ucur]);

  /** ❄️ Kış hediyesi: gizli dosta ver, karşılığında başka bir Pıtırcık hediye getirir. */
  const kisHediye = useCallback((id: PitirId) => {
    const d = durumRef.current, s = sahneRef.current;
    const once = seviyeOf(d.xp);
    const r = kisHediyesiVer(d, id);
    if (!r) return;
    sfx("kutlama"); mutluZipla(4);
    const g = s?.pitirler.get(id);
    if (s && g) { s.parcacik("konfeti", g.x, ZEMIN_Y + 1.5, g.z, 34); for (let i = 0; i < r.kalp; i++) setTimeout(() => s.kalpUcur(g.x, ZEMIN_Y + 1.4, g.z), i * 250); }
    bildir("🎁", yz(SABLON.hediyeyeBayildi(PITIRLER[id].ad, r.kalp)));
    setTimeout(() => {
      bildir(PITIRLER[r.kimden].ikon, yz(SABLON.surpriz(PITIRLER[r.kimden].ad, `${r.tohumlar.map((t) => EKINLER[t].ikon).join("")} + ${madenIkon(r.kristal)} + ${r.altin} 🪙`)));
      odulGonder(window.innerWidth / 2, 116, "🪙", "altin", paraSayisi(r.altin));
    }, 1800);
    sonrasi(once); tazele();
  }, [bildir, mutluZipla, odulGonder, sonrasi, tazele]);

  // ---- ⛏️ + 🦘 madende İKİ İŞ İKİ YOL (alet seçimi YOK) ---------------------------
  // Kullanıcı (23 Kasım 2026): *"Oyuna zıplama tuşu farklı olsun; madene giriyoruz ya."* Eskiden tek
  // büyük düğme seçili alete göre kazıyor ya da zıplıyordu (⛏️↔🦘 anahtarı, canavarlı katta kendiliğinden
  // değişirdi). Artık madende: EKRANA DOKUNMAK (ve basılı tutmak) baktığı yöne VURUR, sağ alttaki büyük
  // düğme HEP 🦘 ZIPLATIR. Vurulacak şeyin ikonu sağ üstte küçük rozette (dünyada çerçeve de var).
  // PC: Boşluk zıplar, E / Enter / sol tık vurur.
  /** Kata girildi: canavarlı katsa taşçıkları başlatır (aşağıda, taşçık kodundan sonra bağlanır). */
  const katCanavarRef = useRef<() => void>(() => {});
  /** ❤️ Taşçıklar gezerken ekranın üstünde görünen kalpler (yoksa null). */
  /** `vurus`: çarpma sayacı (HUD sarsıntısı ve kenar parlaması bununla yeniden oynar); `giden`: az önce giden kalbin sırası. */
  const [canHud, setCanHud] = useState<{ kalp: number; azami: number; vurus?: number; giden?: number } | null>(null);
  const carpmaNoRef = useRef(0);
  const canGorunurRef = useRef(false);

  /**
   * 🛗 MADEN ÖN SALONU (`_ciftlikMagara.ts` → `onSalonKati`): köydeki maden ağzından girilen giriş mağarası (asansör,
   * kuyu ağzı, çıkış). Kayıtta yok: içindeyken `d.magara.kat === null`, `katRef` salonun kat-0 çizimini tutar.
   * `nereden`: köyden (giriş eşiğinde), madenden giriş merdiveniyle (kuyu ağzının önünde) ya da asansörle (asansörün yanında).
   */
  const salonaGir = useCallback((nereden: "koy" | "merdiven" | "asansor") => {
    const s = sahneRef.current, d = durumRef.current;
    if (!s) return;
    if (nereden === "koy") madenKalpRef.current = null;
    magaraDurumCik(d);
    const k = onSalonKati();
    katRef.current = k; vurusRef.current = null; yolRef.current = null;
    s.magarayaGir(k, [], nereden === "asansor", nereden === "merdiven" ? { x: ON_SALON_MERDIVEN.x, z: ON_SALON_MERDIVEN.z + 1, yon: 0 } : undefined);
    SES.kapi();
  }, []);

  /** 🛗 Asansör: bir kata in ya da ön salona çık (salondaki ve içerideki asansör, deneme menüsü). */
  const asansorGit = useCallback((kat: number | "yuzey", deneme = false) => {
    madenKalpRef.current = null;
    const s = sahneRef.current, d = durumRef.current;
    if (!s) return;
    setModal(null);
    if (kat === "yuzey") {
      // ⬆️ Madenin içinden yukarı: ön salona, asansörün yanına (salondan köye çıkış yürüyerek).
      if (s.magarada && !onSalonMu(katRef.current)) salonaGir("asansor");
      return;
    }
    const k = asansorleGit(d, kat, deneme);
    if (!k) return;
    katRef.current = k; vurusRef.current = null; yolRef.current = null;
    // 🛗⛲ Asansörlü katta (5'in katı) çocuk çeşmenin yanındaki asansörün önünde belirir; öbür katlarda girişte.
    s.magarayaGir(k, d.magara.bocek, true, asansorVarisYeri(k));
    SES.asansor();
    window.setTimeout(() => katCanavarRef.current(), 400);
    // Kat adı (kalıbın adı: 🐍 Kıvrılan yol, 🌉 Köprülü kat…) asansörle inişte de yazılır.
    const bAd = cdil(KAT_BICIM_AD[k.bicim], KAT_BICIM_AD_EN[k.bicim], getGameLang());
    bildir("🛗", yz(k.kat === MAGARA_KAT ? YAZI.asansorDip : SABLON.asansorKat(k.kat, dinlenmeMi(k.kat))) + (k.kat !== MAGARA_KAT && bAd ? ` — ${bAd}` : ""));
    tazele();
  }, [bildir, setModal, tazele, salonaGir]);

  // ---- Taş Bahçesi (Paket L) ----
  const bulmacaBaslat = useCallback((no: number) => {
    const s = sahneRef.current;
    if (!s) return;
    bulmacaRef.current = { no, cozuldu: false, soruldu: false, sikisti: false };
    yolRef.current = null;
    s.bulmacayaGir(odaKur(no));
  }, []);
  /** 🪨↺ İtişten sonra: oda artık çözülemiyorsa bir kez söyle; büyük düğme "↺ Baştan" olur (`sikistiMi`). */
  const bulmacaSikismaBak = useCallback(() => {
    const s = sahneRef.current, b = bulmacaRef.current;
    const o = s?.bulmacaOda();
    if (!s || !b || !o || b.sikisti || b.cozuldu) return;
    const y = s.bulmacaYerel();
    if (!sikistiMi(o, s.bulmacaTaslari(), Math.floor(y.x), Math.floor(y.z))) return;
    b.sikisti = true;
    sfx("gum");
    bildir("🪨", m2(M2.tasSikistiSimdi, getGameLang()));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Endless Mum'dan taşındığı gibi; bağımlılık eklemek davranışı değiştirir
  }, []);
  /** Kapıyı aç + ilk çözüm ödülü. */
  const bulmacaKapiAc = useCallback(() => {
    const s = sahneRef.current, d = durumRef.current, b = bulmacaRef.current;
    if (!s || !b) return;
    const once = seviyeOf(d.xp);
    s.bulmacaKapiAc();
    const r = bulmacaCozuldu(d, b.no);
    sfx("kilit");
    const o = s.bulmacaOda();
    if (o && r.altin) {
      const kx = BULMACA.x0 + o.kapi.x + 0.5, kz = BULMACA.z0 + o.kapi.z + 0.8;
      odulDunya(kx, ZEMIN_Y + 1, kz, "🪙", "altin", paraSayisi(r.altin));
      ucur(kx, ZEMIN_Y + 1.8, kz, yz(SABLON.kapiAcildiAltin(r.altin)), "#ffd84a");
    } else bildir("🌸", yz(YAZI.kapiAcildi));
    if (r.kupa) { sfx("kutlama"); mutluZipla(4.5); bildir("🏆", yz(YAZI.tasBahcesiBitti)); }
    sonrasi(once);
  }, [bildir, mutluZipla, odulDunya, sonrasi, ucur]);
  /** Bütün tablalar doldu: soru odasıysa önce soru, sonra kapı. */
  const bulmacaCozum = useCallback(() => {
    const b = bulmacaRef.current;
    if (!b || b.cozuldu) return;
    b.cozuldu = true;
    sfx("kutlama");
    if (odaKur(b.no).soru && !b.soruldu) {
      b.soruldu = true;
      yolRef.current = null;
      if (soruBaslat("bulmaca", {})) return;
    }
    bulmacaKapiAc();
  }, [bulmacaKapiAc, soruBaslat]);

  const soruBitir = useCallback((q: SoruUI, dogru: boolean) => {
    const d = durumRef.current;
    const s = sahneRef.current;
    const once = seviyeOf(d.xp);
    soruSay(d);
    if (q.tur === "pitir" && q.pitir) {
      const id = q.pitir;
      const p = d.pitir[id];
      if (p.durum === "misafir") {
        if (dogru) {
          const r = kalpVer(d, id);
          s?.pitirSevin(id);
          if (s) { const g = s.pitirler.get(id); if (g) s.kalpUcur(g.x, ZEMIN_Y + 1.2, g.z); }
          if (r === "dost") {
            dostKalpRef.current = performance.now();   // 💞 3. kalp sahnesi bildirimden biraz sonra
            bildir(PITIRLER[id].ikon, yz(SABLON.dostOldu(PITIRLER[id].ad, { tr: PITIRLER[id].yetenek, en: PITIRLER[id].yetenekEn })));
            sfx("kutlama");
            const e = EV_YERLERI[id];
            if (s) {
              s.dinamikYenile(d);
              s.pitirMerkezeDon(d, id);
              s.parcacik("konfeti", e.x + 1, ZEMIN_Y + 2.5, e.z + 1, 30);
            }
          }
        }
      } else if (dogru) {
        const r = dostSohbetOdulu(d, id);
        s?.pitirSevin(id);
        if (s) {
          const g = s.pitirler.get(id);
          if (g) { s.kalpUcur(g.x, ZEMIN_Y + 1.2, g.z); ucur(g.x, ZEMIN_Y + 1.6, g.z, `+${r.altin} 🪙`, "#ffd84a"); odulDunya(g.x, ZEMIN_Y + 1.2, g.z, "🪙", "altin", 1); }
        }
        if (r.kalp) kalpKutla(id);
      }
    }
    if (q.tur === "labirent" && q.hucre !== undefined) {
      const st = senlikRef.current;
      if (st?.tur === "labirent") {
        st.acik.add(q.hucre);
        s?.labirentKur(st.L, st.acik, st.bulunan);
        if (dogru) { d.altin += 10; bildir("🌽", yz(YAZI.labirentDogru)); } else bildir("🌽", yz(YAZI.labirentDevam));
      }
    }
    if (q.tur === "senlik") {
      const st = senlikRef.current;
      if (st?.tur === "soru") {
        st.n += 1;
        if (dogru) { st.dogru += 1; d.altin += 10; if (s) ucur(s.oyuncuX, ZEMIN_Y + 1.8, s.oyuncuZ, "+10 🪙", "#ffd84a"); }
        if (st.n < 3) setTimeout(() => { if (senlikRef.current === st && !soruBaslat("senlik", {})) senlikBitir("soru", 2); }, 900);
        else setTimeout(() => senlikBitir("soru", st.dogru === 3 ? 1 : st.dogru === 2 ? 2 : 3, yz(SABLON.soruDogru(st.dogru))), 600);
      }
    }
    if (q.tur === "bulmaca") {
      const ek = bulmacaSoruOdul(d, dogru);
      if (ek && s) ucur(s.oyuncuX, ZEMIN_Y + 1.8, s.oyuncuZ, `+${ek} 🪙`, "#ffd84a");
      setTimeout(() => bulmacaKapiAc(), 300);
    }
    if (q.tur === "golge") {
      const g = golgeRef.current;
      const toz = golgeSoruOdul(d, dogru);
      if (g) { g.merdiven = true; s?.golgeMerdivenAc(); }
      if (s) odulDunya(s.oyuncuX, ZEMIN_Y + 1.2, s.oyuncuZ, "✨", "maden", toz);
      bildir("⬇️", yz(SABLON.isikKapisi(dogru, toz)));
    }
    if (q.tur === "pinar") {
      const toz = pinarOdul(d, dogru ? "dogru" : "yanlis");
      if (toz) {
        const px = KORU.x0 + KORU_PINAR.x + 0.5, pz = KORU.z0 + KORU_PINAR.z;
        odulDunya(px, ZEMIN_Y + 0.8, pz, "✨", "maden", toz);
        if (s) s.parcacik("parilti", px, ZEMIN_Y + 0.6, pz, dogru ? 28 : 12);
        bildir("✨", yz(SABLON.pinar(dogru, toz)));
      }
    }
    if (q.tur === "baykus") {
      const r = baykusOdul(d, dogru ? "dogru" : "yanlis");
      if (r) {
        const bx = ORMAN.x0 + BAYKUS_AGACI.x + 1, bz = ORMAN.z0 + BAYKUS_AGACI.z + 2.3;
        if (s) { ucur(bx, ZEMIN_Y + 2.8, bz, `+${r.altin} 🪙`, dogru ? "#ffd84a" : undefined); odulDunya(bx, ZEMIN_Y + 2.2, bz, "🪙", "altin", paraSayisi(r.altin)); }
        if (dogru && s) s.parcacik("altin", bx, ZEMIN_Y + 2.2, bz, 18);
        const bs = SABLON.baykus(dogru), bk = KONUSANLAR.baykus;
        kisiKonusurRef.current?.({ simge: bk.ikon, ad: bk.ad, adEn: bk.adEn, metin: bs.tr, metinEn: bs.en, hediye: `${r.altin} 🪙` }, "orman_baykus");
        setTimeout(() => kelimeSoyle("🦉"), 900);
      }
    }
    if (q.tur === "coban") {
      const yr = yaylaRef.current;
      if (yr) {
        yr.kapiAcik = true; yr.dogru = dogru;
        s?.yaylaKapiAc();
        bildir("🚪", yz(dogru ? YAZI.cobanDogru : YAZI.cobanDevam));
      }
    }
    setSoru(null);
    if (q.tur === "balik" && q.canli) yakalandi(q.canli, dogru ? 3 : 1);
    s?.dinamikYenile(d);
    sonrasi(once);
    // Pıtırcık penceresi sorudan sonra açık kalır (kalpleri görsün), sonra kapanır.
    // ⚠️ VERİLECEK HEDİYE VARSA KAPANMAZ: "Ver" düğmesi soru sürerken gizli; pencere
    // kendiliğinden kapansaydı çocuk hediyeyi (doğum günü dahil) ancak ikinci kez konuşunca
    // verebilirdi (tarayıcıda yaşandı).
    const kisVar = !!q.pitir && kisHediyeGunuMu(d.gun) && kisHediyeKime(d) === q.pitir && !kisHediyesiVerildiMi(d);
    if (q.tur === "pitir" && !(q.pitir && (besleyebilirMi(d, q.pitir) || kisVar))) {
      setTimeout(() => { if (modalRef.current?.tur === "pitir") setModal(null); }, 900);
    }
  }, [bildir, bulmacaKapiAc, kalpKutla, kelimeSoyle, odulDunya, senlikBitir, setModal, setSoru, sonrasi, soruBaslat, ucur, yakalandi]);

  const cevapla = useCallback((secilenId: string) => {
    const q = soruRef.current;
    if (!q || !q.acik || q.sonuc) return;
    const dogru = cevapYaz(q.s, secilenId);
    gunlukSoru(gunlukRef.current, dogru);
    if (dogru) yildizVer(q.s.hedef.id);
    soruCevaplandi(dogru, q.acikAt !== null ? performance.now() - q.acikAt : undefined);
    setSoru({ ...q, sonuc: { secilen: secilenId, dogru } });
    // Yanlışta öğret: doğru kart yeşil gösterilir, kelime bir daha dinletilir.
    if (!dogru) setTimeout(() => { if (soruRef.current?.no === q.no) void playItem(q.s.hedef); }, 650);
    setTimeout(() => soruBitir(q, dogru), dogru ? SORU_SONUC_MS : SORU_SONUC_MS + 700);
  }, [setSoru, soruBitir, yildizVer]);

  useSecenekTuslari(soru?.acik && !soru.sonuc ? soru.s.secenekler.length : 0,
    (i) => { const q = soruRef.current; if (q) cevapla(q.s.secenekler[i].id); }, !!soru?.acik);

  const tekrarDinle = useCallback(() => {
    const q = soruRef.current;
    if (!q || q.sonuc) return;
    primeAudio();
    soruSesi(q);
  }, [soruSesi]);
  /** Kilitli karta dokunuş: sesi YENİDEN BAŞLATMAZ (açılışı geciktirirdi), yalnız ses kilidini açar. */
  const tekrarDinleIpucu = useCallback(() => { primeAudio(); }, []);

  // ---- 🎯 tabla sorusu (altın elma) -------------------------------------------------
  const tablaRef = useRef<TablaSoru | null>(null);
  /** Son "gak" (konan kargalar art arda bağırmasın). */
  const kargaGakRef = useRef(0);
  const [tablaHud, setTablaHud] = useState<{ no: number; acik: boolean; bitti: boolean; dogru: boolean | null; meyve: MeyveSablonu; altin: boolean } | null>(null);
  const tablaHudYaz = useCallback((t: TablaSoru | null) => setTablaHud(t ? { no: t.no, acik: t.acik, bitti: t.bitti, dogru: t.dogru, meyve: t.meyve, altin: t.altin } : null), []);
  /** Havada üst üste yakalanan meyve (perde tırmanır); gösteri bitince sıfırlanır. */
  const havaSeriRef = useRef(0);
  /** 🧺 Bu hasatta kaç iyi meyve yağdı, kaçı sepetle yakalandı (sonda özet). */
  const yakalamaRef = useRef<{ anahtar: string; iyi: number; yakalanan: number; ikon: string } | null>(null);
  /** 🪵 Kuru dal sepete düştüyse (Macera/Kahraman) bu ana kadar sersem. */
  const sersemRef = useRef(0);
  const yakalamaBasla = useCallback((anahtar: string, yagmur: DusenElma[], ikon: string) => {
    yakalamaRef.current = { anahtar, iyi: yagmur.filter((e) => !kotuMu(e) && !e.altin && !e.oto).length, yakalanan: 0, ikon };
    havaSeriRef.current = 0;
  }, []);
  /** Gösteri bitti: kaç tanesini havada yakaladığını söyle (hepsiyse küçük kutlama). */
  const yakalamaBitti = useCallback((anahtar: string) => {
    const yk = yakalamaRef.current, s = sahneRef.current;
    if (!yk || yk.anahtar !== anahtar || !s) return;
    yakalamaRef.current = null;
    if (!yk.iyi) return;
    const hepsi = yk.yakalanan >= yk.iyi;
    if (hepsi) { SES.tamSepet(); s.parcacik("konfeti", s.oyuncuX, ZEMIN_Y + 2.2, s.oyuncuZ, 22); mutluZipla(4); }
    ucur(s.oyuncuX, ZEMIN_Y + 3, s.oyuncuZ, yz(hepsi ? SABLON.hepsiniYakaladin(yk.yakalanan, yk.iyi) : SABLON.havadaYakaladin(yk.yakalanan, yk.iyi)), hepsi ? "#ffd84a" : undefined);
    // Baştaki sepet ekrandaki sepete boşalır: yakalananlar tek uçuşla (en çok 6 resim).
    if (yk.yakalanan > 0) odulDunya(s.oyuncuX, ZEMIN_Y + 2.2, s.oyuncuZ, yk.ikon, "sepet", Math.min(6, yk.yakalanan));
  }, [mutluZipla, odulDunya, ucur]);
  const tablaSesi = useCallback((t: TablaSoru) => {
    const no = ++t.sesNo;
    t.sesBitis = null;
    void soruSesiCal(t.s).then(() => { if (tablaRef.current === t && t.sesNo === no) t.sesBitis = performance.now(); });
  }, []);
  /** Tempo izin verdi, soru kuruldu; hava boşalınca (`soruHazir`) tablalar dizilir. */
  const soruBekleyenRef = useRef<{ anahtar: string; meyve: MeyveSablonu; altin: boolean; q: CiftlikSorusu } | null>(null);
  /** 🧪 Deneme menüsü: sıradaki düşerken sorusu tempoya takılmasın (bir kez). */
  const soruZorlaRef = useRef(false);
  /**
   * Soru elmasının sırası geldi (altın ya da aday): 🧠 soru temposu izin vermezse elma SORUSUZ düşer
   * (ödül yine verilir). Normal elmada 2 şık (hızlı, akışta), altın elmada 3.
   */
  const soruAdayIsle = useCallback((anahtar: string, meyve: MeyveSablonu, altin: boolean) => {
    const s = sahneRef.current;
    if (!s) return;
    const izin = soruAcilabilir({ sinema: !!gosteriRef.current }) && (soruZorlaRef.current || soruIzni("araya"));
    const q = !tablaRef.current && !soruBekleyenRef.current && izin ? soruKur(lang, altin ? 3 : 2) : null;
    if (!q) { s.soruElmasiIptal(anahtar); return; }
    soruZorlaRef.current = false;
    soruBekleyenRef.current = { anahtar, meyve, altin, q };
    s.soruElmasiTut(anahtar);
  }, [lang]);
  /**
   * Hava boşaldı: iniş yerinin (cx, cz) çevresine tablaları diz, elmayı kopar, SESLE sor. Yer yoksa
   * (kıyı, keşif işareti) soru sorulmaz — elma sıradan düşer, hiçbir şey yazılmaz.
   */
  const tablaBaslat = useCallback((anahtar: string, cx: number, cz: number) => {
    const s = sahneRef.current, b = soruBekleyenRef.current;
    soruBekleyenRef.current = null;
    if (!s) return;
    if (!b || b.anahtar !== anahtar) { s.soruElmasiIptal(anahtar); return; }
    const q = b.q;
    const gecer = (x: number, z: number) => s.gecilir(x + 0.5, z + 0.5);
    // Günün keşif/hazine/av/etkinlik işaretlerinin ve bahçe ağaçlarının üstüne konmaz; çocuğun dibi
    // `soruTablaYerleri`nin kendi kuralı (başlangıçta hiçbir tablanın içinde olamaz).
    const isaretler = [kesifRef.current, avRef.current, etkinlikRef.current].flatMap((r) => (r?.gun === durumRef.current.gun ? r.yerler : []))
      .map((p) => ({ x: p.x + 0.5, z: p.z + 0.5 }));
    const yerler = soruTablaYerleri(cx, cz, q.secenekler.length, s.oyuncuX, s.oyuncuZ, gecer, tablaUygun(s.oyuncuX, s.oyuncuZ, isaretler, 0));
    if (!yerler) { s.soruElmasiIptal(anahtar); return; }
    s.tablaKur(yerler, q.secenekler.map((o) => kartResmi(o.emoji ?? "")));
    s.soruElmasiBaslat(anahtar, yerler, cx, cz);
    soruSoruldu();
    const t: TablaSoru = {
      no: ++soruNoRef.current, anahtar, meyve: b.meyve, altin: b.altin, s: q, yerler, baslangic: performance.now(),
      acik: false, acikAt: null, bitti: false, dogru: null, sesNo: 0, sesBitis: null,
    };
    tablaRef.current = t;
    tablaHudYaz(t);
    tablaSesi(t);
  }, [tablaHudYaz, tablaSesi]);
  const tablaKapatRef = useRef<((t: TablaSoru | null) => void) | null>(null);
  /**
   * Elma sepet hizasına vardı ve çocuk bir tablada: cevap YAZILIR. Doğruysa elma SEPETE girer; değilse
   * doğru tablaya süzülür (doğru tabla yeşil yanar, kelime bir daha dinletilir — ceza yok).
   */
  const tablaCevapla = useCallback((i: number) => {
    const t = tablaRef.current, s = sahneRef.current;
    if (!t || t.bitti || !s) return;
    t.bitti = true;
    const dogruI = t.s.secenekler.findIndex((o) => o.id === t.s.hedef.id);
    const dogru = cevapYaz(t.s, t.s.secenekler[i].id);
    gunlukSoru(gunlukRef.current, dogru);
    if (dogru) yildizVer(t.s.hedef.id);
    soruCevaplandi(dogru, t.acikAt !== null ? performance.now() - t.acikAt : undefined);
    t.dogru = dogru;
    s.tablaSonuc(i, dogruI);
    s.soruElmasiSonuc(t.anahtar, dogru, t.yerler[dogruI]);
    const y = t.yerler[i];
    // Yazı diskin ÖNÜNDEN (güney) uçar: kuzeydeki levhanın harfini örtmesin.
    if (dogru) { ucur(y.x, ZEMIN_Y + 0.2, y.z + 1.7, yz(SABLON.meyveSepette(t.altin, meyveAdi2(t.meyve))), "#ffd84a"); mutluZipla(2.6); }
    else {
      // Yanlışta öğret: doğru tabla yeşil yanar, kelime bir daha dinletilir; elma yine gelir (ceza yok).
      ucur(y.x, ZEMIN_Y + 0.2, y.z + 1.7, yz(YAZI.dogrusuYesil));
      setTimeout(() => { if (tablaRef.current === t) void playItem(t.s.hedef); }, 650);
    }
    tablaHudYaz(t);
  }, [mutluZipla, tablaHudYaz, ucur, yildizVer]);
  /** Cevapsız kaldı (elma vardığında çocuk hiçbir tablada değildi): elma doğru tablaya iner, kelime söylenir — YAZILMAZ. */
  const tablaZaman = useCallback(() => {
    const t = tablaRef.current, s = sahneRef.current;
    if (!t || t.bitti || !s) return;
    t.bitti = true;
    const dogruI = t.s.secenekler.findIndex((o) => o.id === t.s.hedef.id);
    s.tablaSonuc(null, dogruI);
    soruZamanAsimi();
    void playItem(t.s.hedef);
    s.soruElmasiSonuc(t.anahtar, null, t.yerler[dogruI]);
    tablaHudYaz(t);
  }, [tablaHudYaz]);
  /** Soru elması sepet hizasında: çocuk açık bir tabladaysa cevap, değilse cevapsız. */
  const tablaVaris = useCallback((anahtar: string, tabla: number) => {
    const t = tablaRef.current;
    if (!t || t.bitti || t.anahtar !== anahtar) return;
    if (t.acik && tabla >= 0) tablaCevapla(tabla); else tablaZaman();
  }, [tablaCevapla, tablaZaman]);
  const tablaKapat = useCallback((t: TablaSoru | null) => {
    if (!t || tablaRef.current !== t) return;
    tablaRef.current = null;
    tablaHudYaz(null);
    sahneRef.current?.tablaSil();
  }, [tablaHudYaz]);
  tablaKapatRef.current = tablaKapat;
  const tablaTekrar = useCallback(() => {
    const t = tablaRef.current;
    if (!t || t.bitti) return;
    primeAudio();
    tablaSesi(t);
  }, [tablaSesi]);

  // ---- 🦘 zıplama pilotu (yalnız 🧪 deneme menüsü) ------------------------------
  // Kullanıcı (9 Kasım 2026): *"Super Mario gibi madende yaratığın kafasına zıplasam — zor olur mu?
  // Bir pilot bölüm yapabiliriz; 3+ yaşı geçer mi?"* Kristal Mağarası'nın 5. katında (çeşmeli, açık
  // kat) Somurtkan Taşçıklar gezer; kafasına zıplanınca sersemler → puf → kristal kelebek olup uçar,
  // bir kristal bırakır. Yandan değmek yalnız geri seker. Kurallar `_ciftlikZipla.ts`.
  const pilotRef = useRef<{ kat: number; tek: boolean; hedefSayi: number; ekT: number; kalp: number; kalpAzami: number; liste: Tascik[]; dalga: number; bitisT: number; degdi: number; ipucu: boolean; hedef: number | null; basilan: number } | null>(null);
  const pilotDalga = useCallback((n: number) => {
    const s = sahneRef.current, k = katRef.current, p = pilotRef.current;
    if (!s || !k || !p) return;
    // 🗺️ Büyük katta (40×32) doğma yeri: çocuğun YÜRÜYEREK vardığı, ondan uzak ve birbirinden yayılı hücreler.
    const yer = tascikYerleri(k, Math.floor(s.oyuncuX - MAGARA.x0), Math.floor(s.oyuncuZ - MAGARA.z0), n, []);
    const gecer = (x: number, z: number) => yer.has(hix(x, z));
    p.liste = tascikUret(n, gecer, MAGARA.gen, MAGARA.der, Math.floor(s.oyuncuX - MAGARA.x0), Math.floor(s.oyuncuZ - MAGARA.z0), Math.random, (i) => tascikTuruSec(p.kat, i));
    p.bitisT = 0;
    s.tascikKur(p.liste, PILOT_RENK);
    for (const t of p.liste) s.parcacik("parilti", MAGARA.x0 + t.x, ZEMIN_Y + 0.5, MAGARA.z0 + t.z, 8);
  }, []);
  /**
   * Kazdıkça ORTAYA ÇIKAR: taşla dolu katta inişte gezecek yer yoktur (kullanıcı: *"canavar
   * çıkmıyor"*). Eksik taşçık, çocuk yer açtıkça — ondan en az 3 hücre uzakta — belirir.
   */
  const tascikEkle = useCallback((): boolean => {
    const s = sahneRef.current, k = katRef.current, p = pilotRef.current;
    if (!s || !k || !p) return false;
    const yer = tascikYerleri(k, Math.floor(s.oyuncuX - MAGARA.x0), Math.floor(s.oyuncuZ - MAGARA.z0), 1, p.liste.filter((t) => t.durum !== "gitti"));
    const gecer = (x: number, z: number) => yer.has(hix(x, z));
    const no = p.liste.length;
    const [yeni] = tascikUret(1, gecer, MAGARA.gen, MAGARA.der, Math.floor(s.oyuncuX - MAGARA.x0), Math.floor(s.oyuncuZ - MAGARA.z0), Math.random, () => tascikTuruSec(p.kat, no));
    if (!yeni) return false;
    yeni.id = no;
    p.liste.push(yeni);
    p.bitisT = 0;
    s.tascikKur(p.liste, PILOT_RENK);
    s.parcacik("parilti", MAGARA.x0 + yeni.x, ZEMIN_Y + 0.5, MAGARA.z0 + yeni.z, 12);
    return true;
  }, []);
  /**
   * ❤️ Madendeki kalpler KATTAN KATA TAŞINIR (null = dolu). Kullanıcı (11 Kasım 2026): *"her maden
   * geçince can fulleniyor, ne manası var."* Eskiden her yeni katta kalpler tam doluyordu; çarpmanın
   * hiçbir bedeli yoktu. Artık yalnız madene girişte, asansörde ve dinlenme katında (her 5 kat) dolar.
   */
  const madenKalpRef = useRef<number | null>(null);
  const pilotBaslat = useCallback(() => {
    const s = sahneRef.current, d = durumRef.current;
    if (!s || !s.magarada || d.magara.kat === null) return;
    pilotRef.current = { kat: d.magara.kat, tek: false, hedefSayi: 0, ekT: 0, kalp: Math.min(kalpAzami(d.oyunModu), madenKalpRef.current ?? kalpAzami(d.oyunModu)), kalpAzami: kalpAzami(d.oyunModu), liste: [], dalga: 1, bitisT: 0, degdi: 0, ipucu: false, hedef: null, basilan: 0 };
    s.pilotKamera = true;
    pilotDalga(3);
    bildir("🦘", yz(YAZI.pilot));
  }, [bildir, pilotDalga]);
  const pilotBitir = useCallback(() => {
    pilotRef.current = null;
    canGorunurRef.current = false; setCanHud(null);
    if (sahneRef.current) sahneRef.current.pilotKamera = false;
    sahneRef.current?.tascikSil();
  }, []);
  /**
   * 🦘 Normal oyun: canavarlı kata inildi — TEK dalga (yenisi gelmez). Hepsi kelebek olunca kat
   * sıradan bir maden katıdır. Aynı kattayken yeniden başlamaz. (Alet değişmez: dokunuş hep vurur,
   * büyük düğme hep zıplatır; taşçıklara kazma vurulmaz, kafalarına zıplanır.)
   */
  const tascikKatiBaslat = useCallback(() => {
    const s = sahneRef.current, d = durumRef.current;
    if (!s || !s.magarada || d.magara.kat === null || !tascikKatiMi(d.magara.kat)) return;
    if (pilotRef.current?.kat === d.magara.kat) return;
    const n = tascikSayisi(d.magara.kat);
    pilotRef.current = { kat: d.magara.kat, tek: true, hedefSayi: n, ekT: 0, kalp: Math.min(kalpAzami(d.oyunModu), madenKalpRef.current ?? kalpAzami(d.oyunModu)), kalpAzami: kalpAzami(d.oyunModu), liste: [], dalga: 1, bitisT: 0, degdi: 0, ipucu: false, hedef: null, basilan: 0 };
    pilotDalga(n);
    // Yer yoksa oturum AÇIK kalır: eksikler kazdıkça çıkar (döngüde `tascikEkle`).
    if (!pilotRef.current.liste.length) return;
    s.pilotKamera = true;
    bildir("🦘", yz(YAZI.tascikGeliyor));
  }, [bildir, pilotDalga]);
  katCanavarRef.current = tascikKatiBaslat;

  // ---- 🧨 madende soru: doğru taşı kır → patlama ----------------------------------
  // Kullanıcı (9 Kasım 2026): *"maden Minecraft benzeri oyundaki gibi olsun — doğru madeni kırarsa
  // patlama olsun; direkt test sorusu çıkması çok hoş değil."* Yıldızlı taşa İLK vuruşta yıldız
  // patlar, kartlar yakındaki taşlara uçar, çocuk bir adım geri seker, kelime SESLE sorulur. Şıklar
  // ses bitince açılır; çocuk doğru resmin taşına YÜRÜYÜP kırar → büyük patlama (+2 kristal).
  // Yanlış: o taş "fıss" der ve sıradan kırılır, doğru taş yeşil yanar, kelime bir daha, sonra o
  // KÜÇÜK patlar (ceza yok). Tempo izin vermezse yıldızlı taş hemen küçük patlar (ödül yine var).
  const madenSoruRef = useRef<MadenSoru | null>(null);
  // 📏 Görünen alanın yüksekliği → --ciftlik-h (adres çubuğu açılıp kapanınca, telefon dönünce yenilenir).
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const vv = window.visualViewport;
    const yaz = () => { const h = Math.round(vv?.height ?? window.innerHeight); if (h > 0) el.style.setProperty("--ciftlik-h", `${h}px`); };
    yaz();
    vv?.addEventListener("resize", yaz);
    window.addEventListener("resize", yaz);
    window.addEventListener("orientationchange", yaz);
    return () => { vv?.removeEventListener("resize", yaz); window.removeEventListener("resize", yaz); window.removeEventListener("orientationchange", yaz); };
  }, []);
  const [madenHud, setMadenHud] = useState<{ no: number; acik: boolean; bitti: boolean; dogru: boolean | null; dovus: boolean; tarla: boolean; hayvan: boolean; kovan: boolean; kostebek: { secenekler: ContentItem[]; dogruI: number; secilen: number | null } | null } | null>(null);
  const madenHudYaz = useCallback((m: MadenSoru | null) => setMadenHud(m ? {
    no: m.no, acik: m.acik, bitti: m.bitti, dogru: m.dogru, dovus: !!m.yaratik, tarla: !!m.tarla, hayvan: !!m.hayvan, kovan: !!m.kovan,
    kostebek: m.kostebek ? { secenekler: m.s.secenekler, dogruI: m.s.secenekler.findIndex((o) => o.id === m.s.hedef.id), secilen: m.kostebek.secilen } : null,
  } : null), []);
  /** 📐 Soru bandı kartları örtmez: kartların ekrandaki yerine göre asıl yerinde ya da karşı tarafta durur (`_ciftlikBantYeri.ts`). */
  const bantElRef = useRef<HTMLDivElement>(null);
  const bantRef = useRef<{ el: HTMLElement; yer: BantYeri; t: number } | null>(null);
  const bantYerlestir = useCallback(() => {
    const el = bantElRef.current, ic = el?.firstElementChild as HTMLElement | null | undefined, s = sahneRef.current;
    if (!el || !ic || !s) { bantRef.current = null; return; }
    const kok = s.renderer.domElement.getBoundingClientRect(), en = kok.width, boy = kok.height;
    // İki yerin kutusu da ölçülür (yer CSS'te; iç kutunun giriş animasyonu `offset*` ölçüsüne karışmaz). Arada çizim olmaz.
    const kutu = (yer: BantYeri) => {
      el.dataset.yer = yer;
      const d = el.getBoundingClientRect(), x0 = d.left - kok.left + ic.offsetLeft, y0 = d.top - kok.top + ic.offsetTop;
      return { x0, y0, x1: x0 + ic.offsetWidth, y1: y0 + ic.offsetHeight };
    };
    el.style.transform = "";
    const asil = kutu("asil"), karsiHam = kutu("karsi");
    const sag = [...(hudElRef.current?.querySelectorAll<HTMLElement>("[data-hud-kutu]") ?? [])].pop()?.getBoundingClientRect();
    const kay = bantKaymasi(karsiHam, sag ? { x0: sag.left - kok.left, y0: sag.top - kok.top, x1: sag.right - kok.left, y1: sag.bottom - kok.top } : null);
    const karsi = { ...karsiHam, x0: karsiHam.x0 + kay, x1: karsiHam.x1 + kay };
    const kartlar = s.soruKartiKutulari(), bas = s.ekranKonumu(s.oyuncuX, 2.9, s.oyuncuZ), ayak = s.ekranKonumu(s.oyuncuX, 1, s.oyuncuZ);
    const yari = Math.abs(ayak.y - bas.y) / 2, cocuk = { x0: bas.x - yari, y0: bas.y, x1: bas.x + yari, y1: ayak.y };
    const simdi = performance.now(), b = bantRef.current?.el === el ? bantRef.current : null;
    const yer = bantYeriSec(b?.yer ?? null, { asil: bantBedeli(asil, kartlar, cocuk, en, boy), karsi: bantBedeli(karsi, kartlar, cocuk, en, boy) }, b ? simdi - b.t : 0);
    if (!b || b.yer !== yer) bantRef.current = { el, yer, t: simdi };
    el.dataset.yer = yer;
    if (yer === "karsi" && kay) el.style.transform = `translateX(${kay}px)`;
  }, []);
  useLayoutEffect(() => { bantYerlestir(); }, [madenHud, tablaHud, bantYerlestir]);
  // 📬 Kartlı soru açılınca ekrandaki bildirimler çekilir (kartları örtüyordu); soru kapanınca sırayla çıkar.
  const kartliSoru = !!madenHud || !!tablaHud;
  useLayoutEffect(() => {
    if (kartliSoru) setBildirimler((b) => { for (const x of b) bildirimBeklet(x.ikon, x.metin); return b.length ? [] : b; });
  }, [kartliSoru, bildirimBeklet]);
  useEffect(() => {
    if (araSahne || modal || kartliSoru) return;
    const { cikan, kalan } = siradanAl(bekleyenBildirimRef.current, bildirimler.length);
    if (!cikan.length) return;
    bekleyenBildirimRef.current = kalan;
    for (const b of cikan) bildir(b.ikon, b.metin);
  }, [araSahne, modal, kartliSoru, bildirimler.length, bildir]);
  const madenSesi = useCallback((m: MadenSoru) => {
    const no = ++m.sesNo;
    m.sesBitis = null;
    void soruSesiCal(m.s).then(() => { if (madenSoruRef.current === m && m.sesNo === no) m.sesBitis = performance.now(); });
  }, []);
  /**
   * Taşı patlat (mantık hemen, görüntü DALGA DALGA): önce merkez, sonra her halka 90 ms arayla
   * kırılmış görünür — patlama içeriden dışarı yayılır. Madenler ödül olarak uçar.
   */
  const madenPatlat = useCallback((i: number, buyuk: boolean, yaricap?: number) => {
    const d = durumRef.current, s = sahneRef.current;
    if (!s || !s.magarada) return;
    const once = katRef.current;
    const r = buyuk ? soruPatlat(d, i, Math.random, yaricap) : kucukPatlat(d, i);
    const son = gunceKat(d);
    if (!son) return;
    katRef.current = son; vurusRef.current = null;
    const bekleyen = (n: number) => new Set(r.halkalar.slice(n + 1).flat());
    const ara = (n: number): Kat => {
      if (!once) return son;
      const b = bekleyen(n);
      return { ...son, hucreler: son.hucreler.map((c, j) => (b.has(j) ? once.hucreler[j] : c)) };
    };
    s.magaraKur(ara(-1), d.magara.bocek);
    s.magaraPatlama(i, buyuk);
    SES.patlama(buyuk);
    r.halkalar.forEach((h, n) => setTimeout(() => {
      if (!sahneRef.current?.magarada || katRef.current !== son) return;
      s.magaraKur(n === r.halkalar.length - 1 ? son : ara(n), d.magara.bocek);
      s.patlamaHalka(h);
    }, 90 * (n + 1)));
    const p = s.magaraDunya(i);
    madenOdulu(p.x, p.z, r.madenler);
    if (r.merdiven) setTimeout(() => ucur(p.x, ZEMIN_Y + 1.8, p.z, yz(YAZI.merdiven), "#ffd84a"), 500);
  }, [madenOdulu, ucur]);
  const madenKapat = useCallback((m: MadenSoru, gecikme: number) => {
    setTimeout(() => {
      if (madenSoruRef.current !== m) return;
      madenSoruRef.current = null;
      sahneRef.current?.madenSoruSil();
      madenHudYaz(null);
    }, gecikme);
  }, [madenHudYaz]);
  /** Soru yarıda kaldı (kat değişti, mağaradan çıkıldı): açıksa cevapsız sayılır, hiçbir şey patlamaz. */
  const madenSoruBirak = useCallback(() => {
    const m = madenSoruRef.current;
    if (!m) return;
    madenSoruRef.current = null;
    if (!m.bitti && m.acik) soruZamanAsimi();
    sahneRef.current?.madenSoruSil();
    madenHudYaz(null);
  }, [madenHudYaz]);
  /** Yıldızlı taşa ilk vuruş: soruyu madenin içinde kur (ya da sorusuz küçük patlama). */
  const madenSoruBaslat = useCallback((i: number) => {
    const d = durumRef.current, s = sahneRef.current;
    if (!s || !s.magarada || madenSoruRef.current) return;
    // ⚠️ YILDIZLI TAŞ BİR "KAPI"DIR, araya giren soru DEĞİL (kullanıcı, 9 Aralık 2026: "maden 2 kat indim,
    // 1 kere soru sormadı… 1. öncelik öğretme"). Çocuk parlayan taşı görüp KENDİSİ gidip vuruyor; eskiden
    // tempo ("araya") izin vermeyince yıldız sessizce sönüyordu — oturumun ilk 1.5 dakikası ve sorular
    // arası 4 dakikaya varan bekleme yüzünden iki katlık kazıda hiç soru çıkmıyordu. Sinema sürerken
    // yıldız SÖNMEZ, sonraki vuruşta sorulur.
    if (!soruAcilabilir({ sinema: !!gosteriRef.current })) return;
    // 🐾 Köstebek yuvaları yıldız tüketilmeden ÖNCE aranır: dar bir tünelde yer yoksa yıldız SÖNMEZ, çocuk
    // açıklığa çıkınca sonraki vuruşta sorulur.
    const k0 = gunceKat(d);
    const yuvalar = k0 ? kostebekYerleri(k0, s.oyuncuX - MAGARA.x0, s.oyuncuZ - MAGARA.z0, i, 3) : [];
    if (yuvalar.length < 2) return;
    soruTasiBitti(d, i);
    katRef.current = gunceKat(d);
    const k = katRef.current;
    if (!k) return;
    s.magaraKur(k, d.magara.bocek);
    soruZorlaRef.current = false;
    const q = soruIzni("kapi") ? soruKur(lang, yuvalar.length) : null;
    const p = s.magaraDunya(i);
    if (!q) {
      // Soru yok (havuz boş): PATLAMA DA YOK. Kullanıcı (11 Kasım 2026): *"patlama sadece
      // soru sorarken olması lazım… sürekli patlama"*. Yıldız söner, taş sıradan taş olarak kırılmayı bekler.
      return;
    }
    // 🐾 Yuvalardan köstebekler çıkar, kartlar başlarının üstünde — taşın üstüne harf konmaz, harfe vurulmaz.
    const yer = yuvalar.slice(0, q.secenekler.length).map((h) => s.magaraDunya(h));
    const m: MadenSoru = {
      no: ++soruNoRef.current, s: q, yildiz: i, hucreler: [], kat: d.magara.kat ?? 0, kostebek: { secilen: null, yer, kilit: new Set() },
      baslangic: performance.now(), acik: false, acikAt: null, bitti: false, dogru: null, sesNo: 0, sesBitis: null,
    };
    madenSoruRef.current = m;
    s.kostebekSoruKur(yer, q.secenekler.map((o) => kartResmi(o.emoji ?? "")), p);
    soruSoruldu();
    SES.yildizPatla();
    madenHudYaz(m);
    madenSesi(m);
  }, [lang, madenHudYaz, madenSesi]);
  // ---- ⚔️ KELİME DÖVÜŞÜ (`_ciftlikZipla.ts` → DOVUS) ------------------------------------
  const dovusRef = useRef({ sonra: 0, zincir: 0, kat: -1 });
  /** Yaratıklı katta, soru yokken: yeterince yaratık varsa ve tempo izin veriyorsa soruyu kur. */
  const dovusSoruDene = useCallback(() => {
    const pl = pilotRef.current, s = sahneRef.current, d = durumRef.current, dv = dovusRef.current;
    if (!pl || !s || madenSoruRef.current) return;
    const simdi = performance.now();
    if (dv.kat !== pl.kat) { dv.kat = pl.kat; dv.zincir = 0; dv.sonra = simdi + DOVUS.ilkMs; return; }
    if (simdi < dv.sonra) return;
    const ox = s.oyuncuX - MAGARA.x0, oz = s.oyuncuZ - MAGARA.z0;
    // Levhalı taşçık yerinde durur (kendisi yaklaşmaz): bütün kartlar soru başlarken ekranda ve göstergelerin dışında olsun.
    // Ekranda yer bir süre bulunamazsa (dar tünel) yalnız uzaklığa bakılır.
    const gorunur = (t: Tascik) => { const e = s.kartEkranOrani(MAGARA.x0 + t.x, MAGARA.z0 + t.z); return e.x > 0.12 && e.x < 0.8 && e.y > 0.24 && e.y < 0.72; };
    const adaylar = dovusKartlilari(simdi - dv.sonra < DOVUS.ekranBekleMs ? pl.liste.filter(gorunur) : pl.liste, ox, oz, DOVUS.azamiKart, DOVUS.gorus);
    if (adaylar.length < DOVUS.enAz) return;
    dv.sonra = simdi + DOVUS.araMs;                       // izin yoksa da bir süre sonra yeniden dener
    const izin = soruAcilabilir({ sinema: !!gosteriRef.current }) && (soruZorlaRef.current || soruIzni("araya"));
    soruZorlaRef.current = false;
    const q = izin ? soruKur(lang, adaylar.length) : null;
    if (!q) return;
    // Yaratık azsa şık AZ olur — hedef her zaman şıklarda, yeri rastgele.
    let secenekler = q.secenekler;
    if (adaylar.length < secenekler.length) {
      secenekler = [q.hedef, ...secenekler.filter((o) => o.id !== q.hedef.id).slice(0, adaylar.length - 1)];
      for (let a = secenekler.length - 1; a > 0; a--) { const b = Math.floor(Math.random() * (a + 1)); [secenekler[a], secenekler[b]] = [secenekler[b], secenekler[a]]; }
    }
    const yaratik = adaylar.slice(0, secenekler.length);
    if (yaratik.length < DOVUS.enAz) return;
    // 🪧 Harf yaratığın kafasında değil YANINDA, direkli levhada: ekranın sağ yanı (madende dikey ekranda kamera döner).
    const sag = Math.abs(Math.sin(s.kameraYaw)) > 0.7 ? { x: 0, z: -Math.sign(Math.sin(s.kameraYaw)) } : { x: 1, z: 0 };
    const kp = katRef.current;
    const bos = (x: number, z: number) => !!kp && x > 0 && z > 0 && x < MAGARA.gen - 1 && z < MAGARA.der - 1 && hucreYurunur(kp.hucreler[hix(x, z)]);
    const yer = levhalar(yaratik.map((id) => pl.liste.find((x) => x.id === id)!), sag, ox, oz, bos);
    const m: MadenSoru = {
      no: ++soruNoRef.current, s: { hedef: q.hedef, secenekler }, yildiz: -1, hucreler: [], yaratik, levha: { yer, kilit: new Set() }, kat: d.magara.kat ?? 0,
      baslangic: simdi, acik: false, acikAt: null, bitti: false, dogru: null, sesNo: 0, sesBitis: null,
    };
    madenSoruRef.current = m;
    s.madenSoruKurNokta(yer.map((l) => ({ x: MAGARA.x0 + l.x, z: MAGARA.z0 + l.z, levha: { dx: l.dx, dz: l.dz } })),
      secenekler.map((o) => kartResmi(o.emoji ?? "")), { x: s.oyuncuX, z: s.oyuncuZ });
    soruSoruldu();
    madenHudYaz(m);
    madenSesi(m);
  }, [lang, madenHudYaz, madenSesi]);
  // ---- 🧺 Hasat sorusu (`_ciftlikHasatSoru.ts`): kartlar tarladaki olgun ekinlerin üstünde ----
  const hasatSonraRef = useRef(0);
  /** Son hasat sorusundan beri toplanan ürün (soru, çocuk hasada başladıktan sonra gelir). */
  const hasatSayRef = useRef(0);
  // ---- 🐔 Hayvan sorusu (`_ciftlikHayvanSoru.ts`): kartlar ürünü hazır hayvanların başında ----
  /** Son sorudan beri toplanan hayvan ürünü (soru, çocuk o işe başladıktan sonra gelir). */
  const hayvanSayRef = useRef(0);
  /** Deneme menüsü: ilk hayvan sorusu hemen ve tempoya takılmadan. */
  const hayvanZorlaRef = useRef(false);
  /** Çocuğun son işi: soru o işin içinde sorulur (tarla mı, kümes/ahır mı, kovan mı). */
  const sonIsRef = useRef<"tarla" | "hayvan" | "kovan">("tarla");
  const hayvanSoruDene = useCallback((simdi: number): boolean => {
    const s = sahneRef.current, d = durumRef.current;
    if (!s || madenSoruRef.current) return false;
    const zorla = hayvanZorlaRef.current;
    if (!zorla && hayvanSayRef.current < HAYVAN_SORU.onceToplama) return false;
    // 🍯 Son iş bal almaksa aynı soru kovanların üstünde (`_ciftlikKovanSoru.ts`).
    const kovanda = sonIsRef.current === "kovan";
    const kacak = new Set(s.kacakKonumlari().map((k) => k.id));
    const adaylar = kovanda ? kovanSoruAdaylari(d, s.oyuncuX, s.oyuncuZ) : hayvanSoruAdaylari(d.hayvanlar, (id) => s.hayvanKonumu(id), s.oyuncuX, s.oyuncuZ, kacak);
    if (!adaylar) return false;
    hasatSonraRef.current = simdi + HASAT_SORU.araMs;            // soru arası tarla sorusuyla ORTAK
    hayvanZorlaRef.current = false;
    const izin = soruAcilabilir({ sinema: !!gosteriRef.current }) && (zorla || soruIzni("araya"));
    const k = hayvanSoruKur(adaylar, izin, (n) => soruKur(lang, n));
    if (!k) return true;                                         // izin yok: oyun sorusuz sürer, ürün normal
    const m: MadenSoru = {
      no: ++soruNoRef.current, s: k.s, yildiz: -1, hucreler: [], ...(kovanda ? { kovan: k.hayvan } : { hayvan: k.hayvan }), kat: -1,
      baslangic: simdi, acik: false, acikAt: null, bitti: false, dogru: null, sesNo: 0, sesBitis: null,
    };
    madenSoruRef.current = m;
    hayvanSayRef.current = 0; hasatSayRef.current = 0;
    const resimler = k.s.secenekler.map((o) => kartResmi(o.emoji ?? "")), bas = { x: s.oyuncuX, z: s.oyuncuZ };
    if (kovanda) s.madenSoruKurNokta(k.hayvan.map((h) => ({ x: h.x, z: h.z, y: KOVAN_KART_Y })), resimler, bas, CIFTLIK_KART_OLCEK);
    else s.hayvanSoruKur(k.hayvan.map((h) => h.id), resimler, bas);
    soruSoruldu();
    madenHudYaz(m);
    madenSesi(m);
    return true;
  }, [lang, madenHudYaz, madenSesi]);
  /** 🪚 Marangoz'un ekibinin çalışacağı yer: çiftlikteyse çocuğun durduğu yer, değilse (köyde) evin önü. */
  const ustaYeri = useCallback((): { x: number; z: number } => {
    const s = sahneRef.current;
    return s && s.oyuncuX >= 0 && s.oyuncuX < ADA_W && s.oyuncuZ >= 0 && s.oyuncuZ < ADA_D ? { x: s.oyuncuX, z: s.oyuncuZ } : { x: NOKTALAR.baslangic.x, z: NOKTALAR.baslangic.z };
  }, []);
  const hasatSoruDene = useCallback(() => {
    const s = sahneRef.current, d = durumRef.current;
    if (!s || madenSoruRef.current) return;
    const simdi = performance.now();
    if (hasatSonraRef.current === 0) { hasatSonraRef.current = simdi + HASAT_SORU.ilkMs; return; }
    if (simdi < hasatSonraRef.current) return;
    // 🐔 Çocuk kümeste/ahırda çalışıyorsa soru hayvanların üstünde sorulur (tarlayla aynı ara).
    if ((sonIsRef.current !== "tarla" || hayvanZorlaRef.current) && hayvanSoruDene(simdi)) return;
    // Yoldan geçerken soru sorulmaz: önce birkaç ürün toplamış olmalı (deneme senaryosu bunu atlar).
    if (!soruZorlaRef.current && hasatSayRef.current < HASAT_SORU.onceHasat) return;
    // Serbest tarla: olgun ekinler `d.kareler`'den (tarla bir dikdörtgen değil). Sıra sabit: z, sonra x.
    const olgun: Array<{ x: number; z: number }> = [];
    for (const [a, k] of Object.entries(d.kareler)) if (k.ekin && olgunMu(k.ekin)) { const [x, z] = a.split(",").map(Number); olgun.push({ x, z }); }
    olgun.sort((p, q) => p.z - q.z || p.x - q.x);
    const kareler = hasatSoruKareleri(olgun, s.oyuncuX, s.oyuncuZ);
    if (!kareler) { hasatSonraRef.current = simdi + 2000; return; }
    hasatSonraRef.current = simdi + HASAT_SORU.araMs;            // izin yoksa da bir süre sonra yeniden dener
    const izin = soruAcilabilir({ sinema: !!gosteriRef.current }) && (soruZorlaRef.current || soruIzni("araya"));
    soruZorlaRef.current = false;
    const q = izin ? soruKur(lang, HASAT_SORU.kart) : null;
    // Yeni kartta şık az gelebilir (2): kart sayısı şık sayısına iner — hedef her zaman şıklarda.
    const kartli = q ? kareler.slice(0, q.secenekler.length) : [];
    if (!q || kartli.length < 2 || kartli.length !== q.secenekler.length) return;
    const m: MadenSoru = {
      no: ++soruNoRef.current, s: q, yildiz: -1, hucreler: [], tarla: kartli, kat: -1,
      baslangic: simdi, acik: false, acikAt: null, bitti: false, dogru: null, sesNo: 0, sesBitis: null,
    };
    madenSoruRef.current = m;
    hasatSayRef.current = 0;
    s.madenSoruKurNokta(kartli.map((k) => ({ x: k.x + 0.5, z: k.z + 0.5 })), q.secenekler.map((o) => kartResmi(o.emoji ?? "")), { x: s.oyuncuX, z: s.oyuncuZ }, CIFTLIK_KART_OLCEK);
    soruSoruldu();
    madenHudYaz(m);
    madenSesi(m);
  }, [lang, madenHudYaz, madenSesi, hayvanSoruDene]);
  /**
   * Kartlı hayvanın ürünü ya da kartlı kovanın balı toplandı (normal ürün sepette): cevap yazılır. Doğruysa fazladan
   * `hasatBonusu` ürün + 🌟; yanlışta ceza yok, doğru kart yeşil yanar, kelime yeniden söylenir.
   */
  const hayvanCevapla = useCallback((n: number, urun: UrunId, x: number, z: number) => {
    const m = madenSoruRef.current, s = sahneRef.current, d = durumRef.current;
    if (!m || m.bitti || !m.acik || !s || !(m.hayvan || m.kovan)) return;
    m.bitti = true;
    const dogruI = m.s.secenekler.findIndex((o) => o.id === m.s.hedef.id);
    const { dogru, bonus } = hayvanCevabi(d, m, n, urun);
    gunlukSoru(gunlukRef.current, dogru);
    if (dogru) yildizVer(m.s.hedef.id);
    soruCevaplandi(dogru, m.acikAt !== null ? performance.now() - m.acikAt : undefined);
    m.dogru = dogru;
    s.madenSoruSonuc(n, dogruI);
    if (dogru) {
      sfx("kutlama"); mutluZipla(2.8);
      s.parcacik("konfeti", x, ZEMIN_Y + 1.6, z, 18);
      setTimeout(() => ucur(x, ZEMIN_Y + 2.4, z, yz(SABLON.dogruBonus(bonus, URUNLER[urun].ikon)), "#ffd84a"), 350);
      odulDunya(x, ZEMIN_Y + 1.3, z, URUNLER[urun].ikon, "sepet", bonus);
    } else {
      setTimeout(() => { if (madenSoruRef.current === m) void playItem(m.s.hedef); }, 650);
    }
    madenHudYaz(m);
    madenKapat(m, dogru ? 1500 : 2600);
    tazele();
  }, [madenHudYaz, madenKapat, mutluZipla, odulDunya, tazele, ucur, yildizVer]);
  /** Kartlı ekin toplandı: cevap yazılır. Doğruysa fazladan `HASAT_SORU.bonus` ürün. */
  const hasatCevapla = useCallback((n: number, urun: EkinId, x: number, z: number) => {
    const m = madenSoruRef.current, s = sahneRef.current, d = durumRef.current;
    if (!m || m.bitti || !m.acik || !s || !m.tarla) return;
    m.bitti = true;
    const dogruI = m.s.secenekler.findIndex((o) => o.id === m.s.hedef.id);
    const dogru = cevapYaz(m.s, m.s.secenekler[n].id);
    gunlukSoru(gunlukRef.current, dogru);
    if (dogru) yildizVer(m.s.hedef.id);
    soruCevaplandi(dogru, m.acikAt !== null ? performance.now() - m.acikAt : undefined);
    m.dogru = dogru;
    s.madenSoruSonuc(n, dogruI);
    if (dogru) {
      const bonus = hasatBonusu(!!d.esya["atolye:eldiven"]);
      sepeteEkle(d, urun, bonus);
      sfx("kutlama"); mutluZipla(2.8);
      s.parcacik("konfeti", x + 0.5, ZEMIN_Y + 1.4, z + 0.5, 18);
      ucur(x + 0.5, ZEMIN_Y + 2.2, z + 0.5, yz(SABLON.dogruBonus(bonus, EKINLER[urun].ikon)), "#ffd84a");
    } else {
      // Ceza yok: ürününü aldı. Doğru kart yeşil yanar, kelime bir daha dinletilir.
      setTimeout(() => { if (madenSoruRef.current === m) void playItem(m.s.hedef); }, 650);
    }
    madenHudYaz(m);
    madenKapat(m, dogru ? 1500 : 2600);
    tazele();
  }, [madenHudYaz, madenKapat, mutluZipla, tazele, ucur, yildizVer]);
  /** Hasat sorusu cevapsız kaldı (süre doldu ya da kartlı ekinler başka yoldan toplandı): yazılmaz. */
  const hasatZaman = useCallback(() => {
    const m = madenSoruRef.current, s = sahneRef.current;
    if (!m || m.bitti || !s) return;
    m.bitti = true;
    s.madenSoruSonuc(null, m.s.secenekler.findIndex((o) => o.id === m.s.hedef.id));
    soruZamanAsimi();
    madenHudYaz(m);
    madenKapat(m, 1600);
  }, [madenHudYaz, madenKapat]);
  /** Levhalı yaratığa varıldı ya da yakındaki kartına dokunuldu (kartlar açık): cevap yazılır. Doğruysa true. */
  const dovusCevapla = useCallback((n: number, t: Tascik): boolean => {
    const m = madenSoruRef.current, s = sahneRef.current, d = durumRef.current, pl = pilotRef.current, dv = dovusRef.current;
    if (!m || m.bitti || !m.acik || !s || !pl || !m.yaratik) return false;
    m.bitti = true;
    const once = seviyeOf(d.xp);
    const dogruI = m.s.secenekler.findIndex((o) => o.id === m.s.hedef.id);
    const dogru = cevapYaz(m.s, m.s.secenekler[n].id);
    gunlukSoru(gunlukRef.current, dogru);
    if (dogru) yildizVer(m.s.hedef.id);
    soruCevaplandi(dogru, m.acikAt !== null ? performance.now() - m.acikAt : undefined);
    m.dogru = dogru;
    s.madenSoruSonuc(n, dogruI);
    const wx = s.oyuncuX, wz = s.oyuncuZ;   // ödül ve yazı çocuğun başından uçar: levhadaki harfi örtmesin
    if (dogru) {
      // Bilgi yaratığı tek hamlede dönüştürür; ötekiler şaşırıp durur; fazladan bir kristal.
      dovusYen(t); pl.basilan++;
      for (const id of m.yaratik) if (id !== t.id) { const o = pl.liste.find((x) => x.id === id); if (o) dovusDurdur(o); }
      const bonus = PILOT_MADEN[m.no % PILOT_MADEN.length];
      madenEkle(d, bonus); madenOdulu(wx, wz, [bonus]);
      dv.zincir++;
      sfx("seri", { seri: dv.zincir });
      ucur(wx, ZEMIN_Y + 2, wz, yz(dv.zincir > 1 ? SABLON.dogruZincir(dv.zincir) : YAZI.dogru), "#ffd84a");
      if (dv.zincir % DOVUS.kalpZinciri === 0 && pl.kalp < pl.kalpAzami) {
        pl.kalp++; madenKalpRef.current = pl.kalp; setCanHud({ kalp: pl.kalp, azami: pl.kalpAzami });
        ucur(s.oyuncuX, ZEMIN_Y + 2.4, s.oyuncuZ, "❤️ +1", "#ff8fa3");
      }
      dv.sonra = performance.now() + DOVUS.zincirMs;
      madenKapat(m, 900);
    } else {
      // Yanlış: hasar yok, yaratık dönüşmez. Doğru kart yeşil, kelime bir daha.
      dv.zincir = 0;
      SES.fiss();
      ucur(wx, ZEMIN_Y + 2, wz, yz(YAZI.dogrusuYesil));
      setTimeout(() => { if (madenSoruRef.current === m) void playItem(m.s.hedef); }, 500);
      dv.sonra = performance.now() + DOVUS.araMs;
      madenKapat(m, 2200);
    }
    madenHudYaz(m);
    sonrasi(once);
    tazele();
    return dogru;
  }, [madenHudYaz, madenKapat, madenOdulu, sonrasi, tazele, ucur, yildizVer]);
  /** Dövüş sorusu cevapsız kaldı: doğru kart yeşil yanar, kelime söylenir — YAZILMAZ, kimse dönüşmez. */
  const dovusZaman = useCallback(() => {
    const m = madenSoruRef.current, s = sahneRef.current;
    if (!m || m.bitti || !s) return;
    m.bitti = true;
    s.madenSoruSonuc(null, m.s.secenekler.findIndex((o) => o.id === m.s.hedef.id));
    soruZamanAsimi();
    void playItem(m.s.hedef);
    dovusRef.current.zincir = 0;
    dovusRef.current.sonra = performance.now() + DOVUS.araMs;
    madenKapat(m, 1800);
    madenHudYaz(m);
  }, [madenHudYaz, madenKapat]);
  /** Şık taşına vuruldu (şıklar açık): cevap yazılır. */
  const madenCevapla = useCallback((n: number) => {
    const m = madenSoruRef.current, s = sahneRef.current, d = durumRef.current;
    if (!m || m.bitti || !m.acik || !s) return;
    m.bitti = true;
    const once = seviyeOf(d.xp);
    const dogruI = m.s.secenekler.findIndex((o) => o.id === m.s.hedef.id);
    const dogru = cevapYaz(m.s, m.s.secenekler[n].id);
    gunlukSoru(gunlukRef.current, dogru);
    if (dogru) yildizVer(m.s.hedef.id);
    soruCevaplandi(dogru, m.acikAt !== null ? performance.now() - m.acikAt : undefined);
    m.dogru = dogru;
    s.madenSoruSonuc(n, dogruI);
    if (m.kostebek) {
      // 🐾 Köstebek: doğruysa sevinip zıplar, yıldızlı taşa dalar ve GENİŞ bir alanı kazar; yanlışta ceza yok —
      // varılan köstebek yuvasına iner, doğru kart yeşil, harf bir daha söylenir, doğru köstebek biraz kazar.
      m.kostebek.secilen = n;
      const p = s.magaraDunya(m.yildiz);
      m.kostebek.yer.forEach((_, j) => { if (j !== dogruI) s.kostebekDurum(j, "in"); });
      if (dogru) {
        sfx("kutlama"); mutluZipla(3.4);
        s.kostebekDurum(n, "sevin");
        setTimeout(() => { if (madenSoruRef.current === m) s.kostebekDurum(n, "dal", p); }, 650);
        setTimeout(() => {
          if (madenSoruRef.current !== m) return;
          madenPatlat(m.yildiz, true, KOSTEBEK_KAZI);
          ucur(p.x, ZEMIN_Y + 2.2, p.z, t3(M3.kostebekDogru, lang), "#ffd84a");
          madenKapat(m, 1100);
        }, 1300);
      } else {
        setTimeout(() => { if (madenSoruRef.current === m) void playItem(m.s.hedef); }, 650);
        setTimeout(() => { if (madenSoruRef.current === m) s.kostebekDurum(dogruI, "dal", p); }, 1900);
        setTimeout(() => {
          if (madenSoruRef.current !== m) return;
          madenPatlat(m.yildiz, false);
          madenKapat(m, 900);
        }, 2550);
      }
      madenHudYaz(m);
      sonrasi(once);
      tazele();
      return;
    }
    const hi = m.hucreler[n];
    const p = s.magaraDunya(hi);
    s.yuzunuDondur(p.x, p.z);
    s.eylemOynat("capa"); SES.kaz();
    if (dogru) {
      // Fitil (taş titrer, cızırtı) → 0.26 sn sonra BÜYÜK patlama.
      s.catlakGoster(hi, 0.95); SES.fitil();
      setTimeout(() => {
        if (madenSoruRef.current !== m) return;
        madenPatlat(hi, true);
        mutluZipla(3.4);
        ucur(p.x, ZEMIN_Y + 2.2, p.z, yz(YAZI.kristalPatlamasi), "#ffd84a");
        madenKapat(m, 900);
      }, 260);
    } else {
      // Yanlış taş söner ve sıradan kırılır; doğru taş yeşil, kelime bir daha, sonra o küçük patlar.
      s.magaraFiss(hi); SES.fiss();
      const r = hucreKir(d, hi);
      katRef.current = gunceKat(d);
      if (katRef.current) s.magaraKur(katRef.current, d.magara.bocek);
      if (r?.merdiven) ucur(p.x, ZEMIN_Y + 1.4, p.z, yz(YAZI.merdiven), "#ffd84a");
      ucur(p.x, ZEMIN_Y + 2, p.z, yz(YAZI.dogrusuYesil));
      setTimeout(() => { if (madenSoruRef.current === m) void playItem(m.s.hedef); }, 650);
      setTimeout(() => {
        if (madenSoruRef.current !== m) return;
        madenPatlat(m.hucreler[dogruI], false);
        madenKapat(m, 700);
      }, 2000);
    }
    madenHudYaz(m);
    sonrasi(once);
    tazele();
  }, [lang, madenHudYaz, madenKapat, madenPatlat, mutluZipla, sonrasi, tazele, ucur, yildizVer]);
  /** Cevapsız kaldı (süre doldu / çocuk uzaklaştı): doğru taş yeşil yanar, kelime söylenir, küçük patlar — YAZILMAZ. */
  const madenZaman = useCallback(() => {
    const m = madenSoruRef.current, s = sahneRef.current;
    if (!m || m.bitti || !s) return;
    m.bitti = true;
    const dogruI = m.s.secenekler.findIndex((o) => o.id === m.s.hedef.id);
    s.madenSoruSonuc(null, dogruI);
    soruZamanAsimi();
    void playItem(m.s.hedef);
    if (m.kostebek) {
      const y = s.magaraDunya(m.yildiz);
      m.kostebek.yer.forEach((_, j) => { if (j !== dogruI) s.kostebekDurum(j, "in"); });
      setTimeout(() => { if (madenSoruRef.current === m) s.kostebekDurum(dogruI, "dal", y); }, 900);
    }
    setTimeout(() => {
      if (madenSoruRef.current !== m) return;
      madenPatlat(m.kostebek ? m.yildiz : m.hucreler[dogruI], false);
      madenKapat(m, 700);
    }, 1500);
    madenHudYaz(m);
  }, [madenHudYaz, madenKapat, madenPatlat]);
  /**
   * 🧨 Kattan ayrılırken (merdiven, çıkış) açık maden sorusu sessizce silinmez: soru uzaklaşınca olduğu gibi GÖRÜNÜR kapanır
   * (doğru taş yeşil, kelime söylenir, küçük patlar). true: katta soru var, çağıran bu kez ayrılmaz (ses çalarken "Önce dinle").
   */
  const soruBekliyorRef = useRef(0);
  const madenSorusuBekletir = useCallback((x: number, z: number): boolean => {
    const m = madenSoruRef.current;
    if (!m || m.tarla || m.hayvan || m.kovan) return false;
    if (m.bitti) return true;                                 // kapanıyor (≈2 sn)
    if (m.acik) { if (m.yaratik) dovusZaman(); else madenZaman(); return true; }
    if (performance.now() - soruBekliyorRef.current > 1200) { soruBekliyorRef.current = performance.now(); ucur(x, ZEMIN_Y + 1.7, z, yz(M2.onceDinle)); }
    return true;
  }, [dovusZaman, madenZaman, ucur]);
  const madenTekrar = useCallback(() => {
    const m = madenSoruRef.current;
    if (!m || m.bitti) return;
    primeAudio();
    madenSesi(m);
  }, [madenSesi]);
  /** 🧪 Deneme: girişten varılabilen en yakın yıldızlı taşın önüne geç ve vur (soru tempoya takılmaz). */
  const madenSoruDene = useCallback(() => {
    const s = sahneRef.current, k = katRef.current;
    if (!s || !k || !s.magarada) return;
    const bas = hix(MAGARA.giris.x, MAGARA.giris.z - 1);
    const adim = yurumeAdimlari(k, bas);
    // 🗺️ Büyük katta yıldızlı taş girişten uzak olabilir: girişten yürüyerek varılan en yakın yıldızlı taş,
    const aday: Array<{ i: number; j: number; a: number }> = [];
    k.hucreler.forEach((c, i) => {
      if (c.tur !== "tas" || !c.soru) return;
      const { x, z } = hxz(i);
      for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (nx <= 0 || nz <= 0 || nx >= MAGARA.gen - 1 || nz >= MAGARA.der - 1) continue;
        const j = hix(nx, nz), a = adim.get(j);
        if (a === undefined || !hucreYurunur(k.hucreler[j]) || !Number.isFinite(tasaAdim(k, adim, i))) continue;
        aday.push({ i, j, a });
      }
    });
    aday.sort((p, q) => p.a - q.a);
    const en = aday[0];   // 🐾 köstebek sorusu şık taşı istemez
    if (!en) { bildir("🧪", yz(YAZI.yildizliTasYok)); return; }
    const { i, j } = en;
    const pj = s.magaraDunya(j), pi = s.magaraDunya(i);
    s.oyuncuX = pj.x; s.oyuncuZ = pj.z; yolRef.current = null;
    s.yuzunuDondur(pi.x, pi.z);
    soruZorlaRef.current = true;
    madenSoruBaslat(i);
  }, [bildir, madenSoruBaslat]);

  // ---- 💪 dev ürün (parıltılı ekin) — topraktan çekilir --------------------------
  const cekRef = useRef<DevCek | null>(null);
  /** Dev ürün çıktığı an: hemen ardından gelen basışlar tohum ekmesin/çapalamasın (`CEK_SOGUMA_MS`). */
  const cekBittiRef = useRef(0);
  /** Dev ürün çıktı (çocuk çekti ya da kendisi fırladı): İKİ ürün sepete — ödül çekişe bağlı değil. */
  const cekBitir = useCallback((kendisi: boolean) => {
    const c = cekRef.current, s = sahneRef.current, d = durumRef.current;
    if (!c) return;
    cekRef.current = null;
    cekBittiRef.current = performance.now();
    s?.cekDurusuBitir();
    const once = seviyeOf(d.xp);
    const n = parlakHasatBitir(d, c.urun, true);
    const t = EKINLER[c.urun], x = c.x + 0.5, z = c.z + 0.5;
    if (s) {
      s.devUrunCik();
      s.parcacik("altin", x, ZEMIN_Y + 1.2, z, 22);
      s.parcacik("toprak", x, ZEMIN_Y + 0.2, z, 14);
      s.sars(kendisi ? 0.15 : 0.32);
      ucur(x, ZEMIN_Y + 2.6, z, yz(SABLON.devCikti({ tr: t.ad.toLocaleLowerCase("tr"), en: t.adEn.toLowerCase() }, n, t.ikon)), "#ffd84a");
      odulDunya(x, ZEMIN_Y + 1.6, z, t.ikon, "sepet", n);
      s.dinamikYenile(d);
    }
    SES.firla();
    mutluZipla(kendisi ? 2.6 : 4);
    kelimeSoyle(t.ikon);
    sonrasi(once);
    tazele();
  }, [kelimeSoyle, mutluZipla, odulDunya, sonrasi, tazele, ucur]);
  /** Parıltılı ekin hasat edildi: dev büyür, toprakta sıkışır — "Çek!". */
  const cekBaslat = useCallback((urun: EkinId, x: number, z: number) => {
    const s = sahneRef.current;
    if (!s) return;
    if (cekRef.current) cekBitir(true);
    cekRef.current = { x, z, urun, ilerleme: 0, gerek: CEK_GEREK[getZorluk()], son: performance.now() };
    s.devUrunKur(urun, x, z);
    // ⚠️ Kamera güneyden bakar: çocuk ürünün dibinde dururken DEV ürün onun ARKASINDA kalıyordu
    // (ekranda yalnız yaprak ucu). Çocuk ürünün YANINA geçer (profilden çeker — `cekYeri`), oraya
    // ışınlanmaz, kısa bir kaymayla gider.
    const yer = cekYeri(s.oyuncuX, s.oyuncuZ, x + 0.5, z + 0.5, s.gecilir);
    yolRef.current = null;
    s.cekDurusu(x + 0.5, z + 0.5, yer.x, yer.z);
    s.yuzunuDondur(x + 0.5, z + 0.5);
    SES.pitir();
    ucur(x + 0.5, ZEMIN_Y + 2.2, z + 0.5, yz(SABLON.devCek(EKINLER[urun].ikon)), "#ffd84a");
    tazele();
  }, [cekBitir, tazele, ucur]);
  /** Bir çekiş (düğmeye basış; basılı tutunca `TEKRAR_MS`'de bir). */
  const cekBas = useCallback(() => {
    const c = cekRef.current, s = sahneRef.current;
    if (!c || !s) return;
    c.ilerleme = Math.min(1, c.ilerleme + 1 / c.gerek);
    c.son = performance.now();
    s.yuzunuDondur(c.x + 0.5, c.z + 0.5);
    s.devUrunCek(c.ilerleme);
    s.cekNabiz();                              // iki kol üründe, gövde geriye yatar (sepet sallamaz)
    s.parcacik("toprak", c.x + 0.5, ZEMIN_Y + 0.15, c.z + 0.5, 4);
    SES.cek(c.ilerleme);
    if (c.ilerleme >= 1 - 1e-6) cekBitir(false);
  }, [cekBitir]);

  // ---- balık tutma -------------------------------------------------------------
  const oltaBirak = useCallback(() => {
    oltaRef.current = null;
    sahneRef.current?.oltaTopla();
  }, []);
  /**
   * ÇEK! — ısırık penceresinde basılırsa BALIK MİNİ OYUNU başlar (Stardew
   * Valley'in türü: basılı tut → yeşil bölge yükselir; balığı bölgede tut).
   * `basili`: çağıran basma anında mı (düğme/klavye: parmak hâlâ basılı) yoksa
   * bırakma anında mı (ekrana dokunuş) — ilk karede bölge doğru yöne gitsin.
   */
  const oltaCek = useCallback((basili = true) => {
    const o = oltaRef.current;
    const s = sahneRef.current;
    if (!o || !s) return;
    if (o.evre !== "isirdi") {
      oltaBirak();
      ucur(s.oyuncuX, ZEMIN_Y + 1.9, s.oyuncuZ, yz(YAZI.samandira));
      return;
    }
    const d = durumRef.current;
    const id = canliSec(d, o.yer);
    const ayar: BalikAyari = {
      // Kıpır dostsa bölge biraz daha geniş (balık dostu).
      bolgeBoy: OLTALAR[d.aletler.olta].bolge + (dostMu(d, "kipir") ? (pitirGuclu(d, "kipir") ? 0.1 : 0.06) : 0) + (aktifGuc(d) === "balikci" ? BALIKCI_EK : 0),
      zorluk: CANLILAR[id].zorluk,
      hizCarpani: ZORLUK_HIZ[getZorluk()],
    };
    balikRef.current = { o: balikBaslat(), id, ayar, makaraT: 0, bitti: false };
    basiliRef.current = basili;
    setBalikAcik(true);
    SES.isir();
  }, [oltaBirak, ucur]);

  /** Mini oyun bitti: yakalandıysa (bazen soru sorarak) tanı-bırak, kaçtıysa yine dene. */
  const balikSonuc = useCallback((b: BalikUI) => {
    balikRef.current = null;
    basiliRef.current = false;
    setBalikAcik(false);
    oltaBirak();
    const s = sahneRef.current;
    if (b.o.bitti !== "yakalandi") {
      SES.kacti();
      if (s) ucur(s.oyuncuX, ZEMIN_Y + 1.9, s.oyuncuZ, yz(YAZI.kacti));
      tazele();
      return;
    }
    // Şans tempoya verilir: Dengeli'de %22, oturum başında ve geri çekilmede daha az.
    if (soruBaslat("balik", { canli: b.id }, BALIK_SORU_SANS)) { SES.pitir(); return; }
    yakalandi(b.id, 1);
    tazele();
  }, [oltaBirak, soruBaslat, tazele, ucur, yakalandi]);

  // ---- hedef bulma ----------------------------------------------------------
  const hedefBul = useCallback((): Hedef | null => {
    const s = sahneRef.current;
    if (!s) return null;
    const d = durumRef.current;
    const px = s.oyuncuX, pz = s.oyuncuZ;
    const ux = px + Math.sin(s.yon) * ERISIM, uz = pz + Math.cos(s.yon) * ERISIM;
    const ux0 = Math.floor(ux), uz0 = Math.floor(uz);
    const uzak = (x: number, z: number) => Math.hypot(x - ux, z - uz);
    // Evin içi: önündeki eşya (yoksa peşindeki evcil dost).
    if (s.icerde) {
      const e = s.evEsyasi();
      if (e) return { tur: "evici", esya: e };
      const ev = s.evcilG;
      return ev && Math.hypot(ev.x - ux, ev.z - uz) < 0.75 ? { tur: "evcil" } : null;
    }
    // 🏘️ Dağ Köyü: kuzeyde maden ağzı, tezgâhlara GÜNEYİNDEN yaklaşılır.
    if (s.koyde) {
      const lx = ux - KOY.x0, lz = uz - KOY.z0;
      if (lx > KOY_MADEN.x0 - 0.3 && lx < KOY_MADEN.x1 + 1.3 && lz < 1.5) return { tur: "koyMaden" };
      for (const id of KOY_TEZGAH_SIRASI) {
        const t = KOY_TEZGAHLARI[id];
        // Sahibi ara sahneden henüz dönmediyse tezgâhta pencere açılmaz.
        if (lx > t.x - 0.2 && lx < t.x + t.gen + 0.2 && lz > t.z - 0.2 && lz < t.z + 1.5 && tezgahciYerindeMi(id, s.surulenKonum)) return { tur: "koyTezgah", id };
      }
      // 🗿 Anıt Yolu ve 🪵 kütükler (`_ciftlikOnarim.ts`, `_ciftlikKaynak.ts`).
      if (anitYakinMi(lx, lz)) return { tur: "koyAnit" };
      // 🏠 Komşu kapıları, 🏛️ müze ve 🎁 saklı sandıklar (çocuğun DURDUĞU yere göre: kapının önü).
      const kl = s.koyYerel();
      if (Math.hypot(KOY_PANO.x + 0.5 - lx, KOY_PANO.z + 0.5 - lz) < 1.15) return { tur: "pano" };
      // 🚶 Yolda yürüyen komşuyla da konuşulur (bakılan noktaya yakınsa).
      // 🚪 Her binanın kapısından içeri girilir (komşu evleri, dükkânlar, atölye, kulübe).
      const kapi = icKapisinda(kl.x, kl.z);
      if (kapi) return { tur: "koyKapi", id: kapi };
      // (Kapı önce: komşu evinin önünden yola çıkarken düğmeyi kapmasın.)
      const yuruyen = yakinKomsu(lx, lz, s.koyZamani);
      // 🪚 Marangoz Usta iş gününde çiftlikte: köyde yürüyen hâli gizli, konuşulmaz.
      if (yuruyen && !(yuruyen === "marangoz" && s.marangozCiftlikte)) return { tur: "koyKomsu", id: yuruyen };
      if (muzeKapisinda(kl.x, kl.z)) return { tur: "koyMuze" };
      if (hamamKapisinda(kl.x, kl.z)) return { tur: "koyHamam" };
      const si = yakinSandik(d, lx, lz);
      if (si >= 0) return { tur: "koySandik", i: si };
      const ki = yakinKutuk(d, lx, lz);
      const agi = ki >= 0 ? -1 : yakinAgac(d, lx, lz);
      if (agi >= 0) return { tur: "koyAgac", i: agi };
      if (ki >= 0) return { tur: "koyKutuk", i: ki };
      return null;
    }
    // ⛏️ Madende hedef HEP baktığı yöndeki hücredir (dokunuş ve ikinci parmak bunu vurur). Büyük düğme
    // burayı okumaz: madende hep zıplatır (`dugmeBas`).
    if (s.magarada) { const o = s.magaraOnu(); return o ? { tur: "magara", i: o.i } : null; }
    // 🐔 Çiftlik binasının odası: ürünü hazır hayvan önce, sonra önünde durulan boş eşya yeri, sonra sevilecek hayvan / at.
    const bOda = s.binaOdasindaMi();
    if (bOda) { const hy = s.hamamYerel(); return odaHedefiSec(d, ODA_BINASI[bOda], s.varliklar(), ux, uz, { x: px, z: pz, lx: hy.x, lz: hy.z, yon: s.yon }); }
    if (s.icMekandaMi() && s.icId) {
      const hy = s.hamamYerel(), kid = s.icId as IcId;
      // 🪚 Ev sahibi evde değilse (Marangoz Usta iş günü çiftlikte) konuşulmaz, ziyaret sayılmaz.
      return icKisiYakinMi(IC_MEKANLAR[kid], hy.x, hy.z) && s.icKisiEvdeMi(IC_MEKANLAR[kid].kisi) ? { tur: "icKisi", id: kid } : null;
    }
    if (s.hamamdaMi()) {
      const hy = s.hamamYerel();
      if (s.hamamAdim === 0 && hamamSoyunmaOnunde(hy.x, hy.z)) return { tur: "hamamSoyun" };
      if (s.hamamAdim === 1 && hamamDusAltinda(hy.x, hy.z)) return { tur: "hamamDus" };
      return null;
    }
    if (s.muzede) return s.muzeMasaOnunde() ? { tur: "muzeMasa" } : null;
    if (s.yaylada) return s.yaylaSuruVardi() && yaylaBugunMu(d) ? { tur: "yaylaDon" } : null;
    if (s.golgede) return { tur: "fener" };
    if (s.bulmacada) return null;
    if (s.korude) {
      const lx = ux - KORU.x0, lz = uz - KORU.z0;
      return Math.hypot(KORU_PINAR.x + 0.5 - lx, KORU_PINAR.z + 0.3 - lz) < 1.25 ? { tur: "pinar" } : null;
    }
    if (s.ormanda) {
      // Bakılan nokta: baykuşun dalı (ağacın önü) ya da derin ağzı.
      const lx = ux - ORMAN.x0, lz = uz - ORMAN.z0;
      if (Math.hypot(BAYKUS_ONU.x - lx, BAYKUS_ONU.z - 0.9 - lz) < 1.0) return { tur: "baykus" };
      if (Math.hypot(DERIN_ONU.x - lx, DERIN_ONU.z - 0.8 - lz) < 1.0) return { tur: "derin" };
      if (Math.hypot(BAHCE_ONU.x - lx, BAHCE_ONU.z - 0.8 - lz) < 1.0) return { tur: "tasBahce" };
      return null;
    }
    if (senlikRef.current?.tur === "cuval") return { tur: "zipla" };
    if (s.labirentte) return null;
    // 🏗️ Yerleştirme kipinde düğme başka iş yapmaz (✅ Kur / ✖ İptal ekranda). Soru açıksa kip zaten kapanır (döngü);
    // aynı karede açılan sorunun şıkları da seçilebilsin.
    if (yerlesRef.current && !soruRef.current && !madenSoruRef.current) return null;
    // ⛄ Çiftlikte düğmenin sırası TEK saf işlevde (`ciftlikDugmeSec`, bekçili; bağımsız denetim 21 Kas 2026): açık sorunun
    // şıkları · kardanın ETKİN işi (topun yanında "Yuvarla", taşırken kaidenin yanında "Koy"; kışın serbest toplar da) ·
    // dev ürün · şenlik tezgâhı (kardan sürerken yok) · kurt · öteki her iş · en sonda kardanın GRİ bilgisi.
    const kOyun = kardanOyunu(), kKip = kardanKipi(kOyun) ? kOyun : null;
    const kEtkin = kOyun && kardanEtkinHedef(kOyun, px, pz);
    const kardanHd = (h: KardanHedef | null): Hedef | null => (h ? { tur: "kardan", h } : null);
    let evcilHd: Hedef | null = null;
    // 💪 Toprakta sıkışmış dev ürün: yanındayken düğme "Çek!".
    const ck = cekRef.current;
    const cekHd: Hedef | null = ck && Math.hypot(ck.x + 0.5 - px, ck.z + 0.5 - pz) < 2.2 ? { tur: "cek" } : null;
    // Şenlik tezgâhları (yalnız şenlik günü).
    let tezgahHd: Hedef | null = null;
    if (senlikMi(d.gun)) for (let i = 0; i < TEZGAHLAR.length && !tezgahHd; i++) {
      const t = TEZGAHLAR[i];
      if (Math.hypot(t.x + 0.5 - ux, t.z + 0.8 - uz) < 0.75) tezgahHd = { tur: "tezgah", i };
    }
    // Kurt (gece, ağılın çevresinde) — varlıklardan önce: çocuk onu kovmak için yaklaşır.
    const kp = s.kurtKonumu();
    const kurtHd: Hedef | null = kp && Math.hypot(kp.x - ux, kp.z - uz) < 1.4 ? { tur: "kurt" } : null;

    // 🌱 TARLA İŞİ ÖNCE (kullanıcı, ekran görüntüsüyle: *"dükkânın yanındaki toprağı sulayayım
    // diyorum, dükkâna giriyor, hayvanla konuşuyor"*). Bakılan nokta İŞ BEKLEYEN bir tarla karesinin
    // içindeyse çocuk o kareyi gösteriyordur: dükkânın erişim bölgesi tarlanın ilk sırasına taşıyor,
    // Pıtırcığın yarıçapı (1.15) da komşu kareyi kapıyordu. Sabit yerler tarla karesi olmadığı için
    // bu kural onlardan bir şey çalmaz.
    // 🌿 Yabani arazi: bakılan karede çalı, taş, kütük ya da iri kaya varsa onu temizler.
    // 🎯 Hasat sorusu açıkken düğme ÖNCE şıklara gider: önündeki kartlı ekin, yanındaki kartsız ekinden önce gelir.
    const soruHd = ((): Hedef | null => {
      const hq = madenSoruRef.current;
      if (hq?.tarla && !hq.bitti) {
        const oi = oncelikliKart(hq.tarla, px, pz, s.yon);
        if (oi >= 0 && kareEylemi(d, hq.tarla[oi].x, hq.tarla[oi].z, seciliRef.current, false) === "hasat") return { tur: "kare", x: hq.tarla[oi].x, z: hq.tarla[oi].z, eylem: "hasat" };
      }
      // 🐔 Hayvan sorusunda da: önündeki kartlı hayvan, yanındaki kartsız hayvandan önce.
      const ho = oncelikliHayvan(hq, px, pz, s.yon);
      if (hq?.hayvan && ho >= 0) return { tur: "hayvan", id: hq.hayvan[ho].id };
      const ko = oncelikliKovan(hq, px, pz, s.yon);
      if (hq?.kovan && ko >= 0) return { tur: "kovan", i: hq.kovan[ko].id };
      return null;
    })();
    /** Öteki her iş (kardan sürmüyorsa düğmenin bütün işi). Sıra TEK saf işlevde: `bakisHedefiSec` (`_ciftlikHedefSec.ts`). */
    const oteki = (): Hedef | null => {
    const sec = seciliRef.current, fis = fiskiyeRef.current;
    const cim = cimenRef.current;
    const ondeki = kareEylemi(d, ux0, uz0, sec, fis, cim);
    /** İşe yarar kare: iş yapan ya da (yeni çapa sayılırsa) çapalanacak boş çimen (`kareSinifi`). */
    const ise = (e: KareEylemi | null) => kareSinifi(e) === "is" || e === "capala";
    const canlilar = s.varliklar();
    /** Çevrede (önde) işe yarayan en yakın kare — art arda basarak etrafını işleyen çocuk için. `capa`: yeni çapa da sayılır. */
    const yakinKare = (capa = true): Hedef | null => {
      let yakin: { h: Hedef; m: number } | null = null;
      const fx = Math.sin(s.yon), fz = Math.cos(s.yon);
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const x = Math.floor(px) + dx, z = Math.floor(pz) + dz;
        const e = kareEylemi(d, x, z, sec, fis, cim);
        if (!ise(e) || (!capa && e === "capala")) continue;
        const ox = x + 0.5 - px, oz = z + 0.5 - pz, m = Math.hypot(ox, oz);
        const on = m < 0.3 ? 1 : (ox * fx + oz * fz) / m;
        if (on < 0.15) continue;
        if (!yakin || m - on * 0.4 < yakin.m) yakin = { h: { tur: "kare", x, z, eylem: e! }, m: m - on * 0.4 };
      }
      return yakin ? yakin.h : null;
    };
    let evcil: Hedef | null = null;
    return bakisHedefiSec<Hedef>({
      // 1) 🎯 İŞ YAPAN HEDEF ÖNCE (kullanıcı, 15 Aralık 2026: *"Çalıları keseyim diyorum, market açılıyor … sulamak istiyorum
      // ama Pıtırcığa dokunuyorum"*). Tarla karesinin basamağı `kareSinifi`'nde (ek, sula, topla…); yabani (çalı, ot, taş, kütük,
      // kaya) kesilir: iş.
      is: () => {
        if (ise(ondeki) && ondeki !== "capala") return { tur: "kare", x: ux0, z: uz0, eylem: ondeki! };
        if (yabaniVarMi(d, ux0, uz0)) return { tur: "yabani", x: ux0, z: uz0 };
        return null;
      },
      // 2) Kapı ve canlılar.
      canli: () => {
        // 🚪 Kümes, ahır, at ahırı: kapının önünde kapıya bakarken "Gir"; yalnız ürünü hazır hayvan ve at kapıdan önce gelir
        // (sevilecek hayvan ve Pıtırcık kapıdan sonra; `binaKapiHedefi`).
        const bKapi = binaKapiHedefi(d, canlilar, px, pz, s.yon, ux, uz);
        if (bKapi) return bKapi;
        // Hareketli varlıklar. ⚠️ Evcil dost peşinden geldiği için çoğu zaman yanındadır — öne alınsaydı tarlada dönen
        // çocuğun düğmesi "Sev" olurdu.
        let enIyi: { h: Hedef; m: number; pitir: boolean } | null = null;
        let urunlu: { h: Hedef; m: number } | null = null;
        for (const v of canlilar) {
          const m = uzak(v.x, v.z);
          if (v.tur === "evcil") { if (m < 0.75) evcil = varlikHedefi(v); continue; }
          // 🥚 TOPLAMAK ÖNCELİKLİ: ürünü hazır hayvan, daha yakındaki başka bir canlıdan önce seçilir
          // (ve biraz daha uzaktan) — sürünün içinde "Sev" ile "Topla" arasında gidip gelinmesin.
          if (v.tur === "hayvan" && m < 1.3 && d.hayvanlar.some((a) => String(a.id) === v.id && a.urunHazir) && (!urunlu || m < urunlu.m)) urunlu = { h: varlikHedefi(v), m };
          const sinir = v.tur === "pitir" ? 1.15 : v.tur === "at" ? 1.3 : 1.0;
          if (m < sinir && (!enIyi || m < enIyi.m)) enIyi = { h: varlikHedefi(v), m, pitir: v.tur === "pitir" };
        }
        if (urunlu) return urunlu.h;
        // Tarlanın İÇİNDE duran çocuğun yanına gelen Pıtırcık işi bölmez: çevrede iş varsa o seçilir
        // (Pıtırcıkla konuşmak için ona dönüp dibine gelmek yeter).
        if (enIyi?.pitir && enIyi.m > 0.6 && tarlaKaresiMi(d, Math.floor(px), Math.floor(pz))) {
          const yk = yakinKare(false);
          if (yk) return yk;
        }
        if (enIyi) return enIyi.h;
        return null;
      },
      // 3) Sabit yerler (dokunma alanları `SABIT_YER_ALANLARI`; pay yok).
      yer: () => {
        const K = NOKTALAR;
        if (sabitYerAlaninda("kapi", ux, uz)) return { tur: "kapi" };
        // 🪚 Çiftlikte konuşulacak usta YOK: binalar ve çok büyük engeller köydeki Marangoz'un penceresinden (24 Kasım 2026).
        if (sabitYerAlaninda("sandik", ux, uz)) return { tur: "sandik" };
        if (sabitYerAlaninda("pano", ux, uz)) return { tur: "pano" };
        if (sabitYerAlaninda("ocak", ux, uz)) return { tur: "ocak" };
        if (sabitYerAlaninda("dukkan", ux, uz)) return { tur: "dukkan" };
        // Koca ağaç: 2×2 gövde — erişim noktası gövdenin kenarına değiyorsa.
        for (const a of K.elmaAgaclari) { const m = elmaMerkez(a); if (Math.abs(ux - m.x) < 1.4 && Math.abs(uz - m.z) < 1.4) return { tur: "agac", x: a.x, z: a.z }; }
        for (let i = 0; i < MEYVE_SLOTLARI.length; i++) if (uzak(MEYVE_SLOTLARI[i].x + 0.5, MEYVE_SLOTLARI[i].z + 0.5) < 0.95) return { tur: "bahce", i };
        for (let i = 0; i < KOVAN_SLOTLARI.length; i++) if (uzak(KOVAN_SLOTLARI[i].x + 0.5, KOVAN_SLOTLARI[i].z + 0.5) < 0.85) return { tur: "kovan", i };
        // ✖ Günün hazinesi (kazılmadıysa).
        const hz = kesifRef.current?.yerler[KESIF_SAYI];
        if (hz && d.kesif?.gun === d.gun && !d.kesif.kazildi && uzak(hz.x + 0.5, hz.z + 0.5) < 0.9) return { tur: "hazine" };
        // Yapı yerleri (2×2): bakılan nokta yerin içinde ya da hemen kenarında.
        for (const y of kuruluYapilar(d)) {
          if (ux > y.x - 0.3 && ux < y.x + 2.3 && uz > y.z - 0.3 && uz < y.z + 2.3) return { tur: "yapi", i: y.i };
        }
        // Ağılın (binanın) kapısı: yaylaya çıkış. Ağıl yoksa yayla yok.
        const agK = agilKapisi(d);
        if (agK && uzak(agK.x + 0.5, agK.z + 0.5) < 0.95) return { tur: "yayla" };
        // Batı kıyısındaki köprü: Fısıltı Ormanı.
        if (sabitYerAlaninda("orman", ux, uz)) return { tur: "orman" };
        // İskelenin ucu, denize (doğuya) bakarken: Mercan Koyu'na dal. İskelenin yanlarından balık
        // tutulmaya devam eder.
        if (px > DALIS_YERI.x0 && pz > DALIS_YERI.z0 && pz < DALIS_YERI.z1 && Math.sin(s.yon) > 0.6) {
          // Denizanası Gecesi'nde iskelenin ucu seyir yeridir.
          return denizanasiVakti(d) && d.takvim.dz !== d.gun ? { tur: "denizanasi" } : { tur: "dalis" };
        }
        // 🛒 Gezgin Tüccar (mevsimin 2. ve 5. günü, meydanın güneybatısında).
        // ⚠️ Tüccarın tezgâhı TARLANIN KENARINDA kurulur (kullanıcının ekran görüntüsü: düğme "Tüccar"
        // diyordu, çocuk yanındaki toprağı sulamak istiyordu). Tarlanın içinde duran ve çevresinde iş
        // olan çocuk için tezgâh ancak tam önündeyse (0.7) seçilir; yoksa iş kazanır.
        if (tuccarGunuMu(d.gun) && sabitYerAlaninda("tuccar", ux, uz)) {
          if (tuccarUzakligi(ux, uz) < 0.7 || !tarlaKaresiMi(d, Math.floor(px), Math.floor(pz)) || !yakinKare(false)) return { tur: "tuccar" };
        }
        // 🌉 Köprünün altındaki su balık suyu değil (`oltaSuyu`): şamandıra tahtaya düşüyordu (24 Kasım 2026).
        const su = oltaSuyu(harita, ux0, uz0);
        if (su === "gol" && golKenariMi(harita, Math.floor(px), Math.floor(pz))) {
          // Kova eksikse önce doldurur; doluysa balık tutar.
          return d.kovaSu < d.kovaKapasite ? { tur: "gol" } : { tur: "su", yer: "gol", x: ux0 + 0.5, z: uz0 + 0.5 };
        }
        if (su === "deniz") return { tur: "su", yer: "deniz", x: ux0 + 0.5, z: uz0 + 0.5 };
        return null;
      },
      // 4) Gri bilgi hâli (bekle, kova boş, tohum yok, çok büyük engel): iş YAPMAZ, bu yüzden kişiden ve sabit yerden sonra
      // (yoksa ekili karenin arkasındaki Tüccar'a ve kapıya ulaşılamıyordu; denetçi, 15 Aralık 2026). Çevrede iş yapan kare
      // varsa o (art arda basarak tarlasını işleyen çocuk).
      gri: () => {
        if (kareSinifi(ondeki) === "gri") return yakinKare(false) ?? { tur: "kare", x: ux0, z: uz0, eylem: ondeki! };
        // 🪨 Çok büyük engel (kocaman kaya, devrilmiş koca ağaç, dev kök): aletle kırılmaz, Marangoz kaldırır.
        const de = devEngelKaresi(d, ux0, uz0);
        if (de) return { tur: "devEngel", id: de.id };
        return null;
      },
      // 5) Boş çimeni çapalamak ve çevredeki işe yarar kare (sabit yerlerden SONRA: bölge onların önüne kadar uzanıyor;
      // önce gelince panonun yanındaki çimen "Çapala" diyordu — denetçi, 22 Kasım 2026).
      capa: () => {
        if (ondeki === "capala") return { tur: "kare", x: ux0, z: uz0, eylem: "capala" };
        const yakin = yakinKare();
        if (yakin) return yakin;
        if (ondeki) return { tur: "kare", x: ux0, z: uz0, eylem: ondeki };
        // 🌳 Çiftlikteki ağaç (elma ağacı hariç): dibine bakınca kesilir.
        if (!evcil) { const cai = yakinCiftlikAgaci(d, harita, ux, uz); if (cai >= 0) return { tur: "ciftlikAgac", i: cai }; }
        // Peşindeki evcil dost ayrı katmanda: kardanın "Yuvarla"sı ondan önce gelir.
        evcilHd = evcil;
        return null;
      },
    });
    };
    return ciftlikDugmeSec<Hedef>({
      soru: soruHd, kardanKoy: kEtkin?.tur === "koy" ? kardanHd(kEtkin) : null, cek: cekHd, tezgah: tezgahHd, kurt: kurtHd,
      kardanSuruyor: !!kKip, kalan: oteki, kardanYuvarla: kEtkin?.tur === "yuvarla" ? kardanHd(kEtkin) : null,
      evcil: () => evcilHd, kardanGri: kardanHd(kKip && kardanGriHedef(kKip, px, pz)),
    });
  }, [harita]);

  const hedefGorunumu = useCallback((h: Hedef | null): Hud["eylem"] => {
    const d = durumRef.current;
    if (!h) return { ikon: "✋", ad: "", aktif: false };
    switch (h.tur) {
      case "kare": {
        const g = EYLEM_GORUNUM[h.eylem];
        if (h.eylem === "ek" && seciliRef.current) return { ...g, ad: yz(g.ad), ikon: EKINLER[seciliRef.current].ikon };
        // 🔒 Tarla sınırı her an görünür (tur 65, kullanıcı: *"Tarla sayısı neden çıkmıyor? Çıksın, görelim."*):
        // "Çapala 18/24", dolunca "Tarla dolu 24/24", eski kayıtta aşılmışsa gerçek sayı "50/24". Sayı ayrı parça:
        // tarla doluyken basınca o sayı sallanır (`uyar("tarlaDolu", …, "tarla")`).
        if (h.eylem === "capala" || h.eylem === "tarlaDolu") return { ...g, ad: yz(g.ad), sayi: tarlaSayiYazisi(d) };
        return { ...g, ad: yz(g.ad) };
      }
      case "ocak": return { ikon: "🍳", ad: yz(DUGME.pisir), aktif: true };
      case "bahce": {
        const b = bahceDurumu(d, h.i);
        if (b === "bos") return ilkFidan(d) ? { ikon: "🌳", ad: yz(DUGME.dik), aktif: true } : { ikon: "🛒", ad: yz(DUGME.fidanYok), aktif: true };
        if (b === "meyveli") return { ikon: MEYVELER[d.bahce[String(h.i)].tur].ikon, ad: yz(DUGME.topla), aktif: true };
        return { ikon: "🌿", ad: yz(DUGME.buyuyor), aktif: false };
      }
      case "kovan": {
        const k = d.kovanlar[String(h.i)];
        if (!k) return (d.esya.kovan ?? 0) > 0 ? { ikon: "🐝", ad: yz(DUGME.kur), aktif: true } : { ikon: "🛒", ad: yz(DUGME.kovanYok), aktif: true };
        return k.hazir ? { ikon: "🍯", ad: yz(DUGME.topla), aktif: true } : { ikon: "🐝", ad: yz(DUGME.balYapiyor), aktif: false };
      }
      case "su": return { ikon: "🎣", ad: yz(DUGME.balikTut), aktif: true };
      case "evcil": return { ikon: "💕", ad: yz(DUGME.sev), aktif: true };
      // 🐎 At ahırının odasında ata binilmez, sevilir.
      case "at": return sahneRef.current?.binaOdasindaMi() ? { ikon: "💕", ad: yz(DUGME.sev), aktif: true } : { ikon: "🐎", ad: yz(DUGME.bin), aktif: true };
      case "kapi": return { ikon: hediyeVarMi(d) ? "🎁" : "🏠", ad: yz(DUGME.eveGir), aktif: true };
      case "hazine": return { ikon: "⛏️", ad: yz(DUGME.hazineyiKaz), aktif: true };
      case "yayla": {
        if (yaylaBugunMu(d)) return { ikon: "⛰️", ad: yz(DUGME.bugunGittin), aktif: false };
        if (seviyeOf(d.xp) < YAYLA_SEVIYE) return { ikon: "🔒", ad: yz(DUGME_SABLON.yaylaSeviye(YAYLA_SEVIYE)), aktif: false };
        if (!yaylaAcikMi(d, seviyeOf(d.xp))) return { ikon: "🐑", ad: yz(DUGME.koyunLazim), aktif: false };
        return { ikon: "⛰️", ad: yz(DUGME.yaylayaCik), aktif: true };
      }
      case "yaylaDon": return { ikon: "🏠", ad: yz(DUGME.ciftligeDon), aktif: true };
      case "zipla": return { ikon: "🦘", ad: yz(DUGME.zipla), aktif: true };
      case "kardan":
        switch (h.h.tur) {
          case "yuvarla": return { ikon: "⛄", ad: yz(DUGME.yuvarla), aktif: true };
          case "koy": return { ikon: "⬆️", ad: yz(DUGME.kaideyeKoy), aktif: true };
          case "kaideyeGotur": return { ikon: "⛄", ad: yz(DUGME.kaideyeGotur), aktif: false };
          default: return { ikon: "⛄", ad: yz(DUGME.topaGit), aktif: false };
        }
      case "hopla": return { ikon: "🦘", ad: yz(DUGME.hopla), aktif: true };
      case "cek": { const c = cekRef.current; return { ikon: c ? EKINLER[c.urun].ikon : "💪", ad: yz(DUGME.cek), aktif: true }; }
      // Kilitliyken de basılır: nasıl açılacağını söyler (🧺 panodaki Köy Sepetleri).
      case "orman": return acilisVarMi(d.koySepet, "orman") ? { ikon: "🌲", ad: yz(DUGME.ormanaGir), aktif: true } : { ikon: "🔒", ad: yz(DUGME.ormanKapali), aktif: true };
      case "baykus": return baykusBugunMu(d) ? { ikon: "🦉", ad: yz(DUGME.yarinGel), aktif: false } : { ikon: "🦉", ad: yz(DUGME.baykusaSor), aktif: true };
      case "derin":
        if (!acilisVarMi(d.koySepet, "derin")) return { ikon: "🔒", ad: yz(DUGME.kayalar), aktif: true };
        return zindanVarMi(d.oyunModu) ? { ikon: "🔦", ad: yz(DUGME.golgeMagarasi), aktif: true } : { ikon: "✨", ad: yz(DUGME.atesbocegiKorusu), aktif: true };
      case "ormanBak": return { ikon: "👀", ad: "", aktif: false };
      case "fener": return { ikon: "🔦", ad: yz(DUGME.isik), aktif: true };
      case "tuccar": return { ikon: "🛒", ad: yz(DUGME.tuccar), aktif: true };
      case "denizanasi": return { ikon: "🪼", ad: yz(DUGME.izle), aktif: true };
      case "dalis": return d.esya.maske ? { ikon: "🤿", ad: yz(DUGME.dal), aktif: true } : { ikon: "🔒", ad: yz(DUGME.maskeLazim), aktif: true };
      case "tasBahce": return bahceBugunBittiMi(d.bulmaca, d.gun) ? { ikon: "⏳", ad: yz(DUGME.yarin), aktif: true }
        : { ikon: "🪨", ad: yz(d.bulmaca.kupa ? DUGME.tasBahcesiTamam : DUGME_SABLON.tasBahcesi(d.bulmaca.cozulen.length, ODA_SAYISI)), aktif: true };
      case "pinar": return pinarBugunMu(d) ? { ikon: "💧", ad: yz(DUGME.yarinGel), aktif: false } : { ikon: "✨", ad: yz(DUGME.pinaraDokun), aktif: true };
      case "tezgah": {
        const id = SENLIK_OYUNLARI[mevsimOf(d.gun)][h.i];
        const r = d.senlikOyun.gun === d.gun ? d.senlikOyun.rozet[id] : undefined;
        if (r) return { ikon: MADALYA[r], ad: adYz(OYUN_BILGI[id]), aktif: false };
        if (senlikRef.current) return { ikon: "⏳", ad: yz(DUGME.onceOyunuBitir), aktif: false };
        return { ikon: OYUN_BILGI[id].ikon, ad: adYz(OYUN_BILGI[id]), aktif: true };
      }
      case "kurt":
        if (kurtOturur(d)) return { ikon: "💕", ad: yz(DUGME.sev), aktif: true };
        if (kurtYemVerebilirMi(d)) return { ikon: "🍞", ad: yz(DUGME.yemBirak), aktif: true };
        return { ikon: "🔦", ad: yz(DUGME.kov), aktif: true };
      case "muzeMasa": return { ikon: "🏛️", ad: yz(muzeBagislanabilir(d).length ? DUGME.bagisla : DUGME.vitrinler), aktif: true };
      case "koyMaden":
        if (d.magara.acik) return { ikon: "⛏️", ad: yz(DUGME.madeneGir), aktif: true };
        return seviyeOf(d.xp) < MAGARA_SEVIYE ? { ikon: "🔒", ad: yz(DUGME_SABLON.seviye(MAGARA_SEVIYE)), aktif: true } : { ikon: "⛏️", ad: yz(DUGME.kayalariKir), aktif: true };
      case "koyAgac": return { ikon: "🌳", ad: yz(DUGME.agaciKes), aktif: true };
      case "ciftlikAgac": return { ikon: "🌳", ad: yz(DUGME.agaciKes), aktif: true };
      case "koyKutuk": return kutukEngel(d, h.i) === "balta" ? { ikon: "🔒", ad: yz(DUGME.bakirBalta), aktif: true } : { ikon: "🪓", ad: yz(KOY_KUTUKLERI[h.i]?.buyuk ? DUGME.buyukKutuk : DUGME.kutugeVur), aktif: true };
      case "koyAnit": { const o = siradakiOnarim(d); return { ikon: "🗿", ad: yz(o ? DUGME_SABLON.anitlar(onarilanSayisi(d), ONARIMLAR.length) : DUGME.anitlarTamam), aktif: true }; }
      case "koyTezgah": {
        const t = KOY_TEZGAHLARI[h.id];
        if (h.id !== "manav" && h.id !== "asci") return { ikon: t.ikon, ad: adYz(t), aktif: true };
        const v = koyDegeri(d, h.id);
        return { ikon: t.ikon, ad: v.adet ? `${adYz(t)} · 🧺${v.adet}` : adYz(t), aktif: true };
      }
      case "koyKomsu": return { ikon: KOMSULAR[h.id].ikon, ad: yz(komsuBugunZiyaretMi(d, h.id) ? DUGME.konus : DUGME.kapiyiCal), aktif: true };
      case "koyMuze": return { ikon: "🏛️", ad: yz(DUGME.muzeyeGir), aktif: true };
      case "koyKapi": return { ikon: "🚪", ad: yz(DUGME_SABLON.gir(ad2(IC_MEKANLAR[h.id]))), aktif: true };
      case "binaKapi": return { ikon: "🚪", ad: yz(DUGME_SABLON.gir(ad2(BINA_ODALARI[h.id]))), aktif: true };
      case "binaEsya": {
        // 🧑‍🔧 Boş eşya yeri: düğme SATIN ALMAZ (tur 2, karar A); gri bilgi düğmesi eşyanın satıcısını söyler ("⚒️ Demirci'den al").
        const b = binaEsyaOdadaBas(h.bina, h.id), t = binaEsyaTanimi(h.bina, h.id);
        if (!b || !t) return { ikon: "✋", ad: "", aktif: false };
        return { ikon: t.ikon, ad: cdil(b.metin, b.metinEn, getGameLang()), aktif: false };
      }
      case "icKisi": {
        const im = IC_MEKANLAR[h.id];
        if (im.is === "komsu" && im.komsu) return { ikon: im.ikon, ad: yz(komsuBugunZiyaretMi(d, im.komsu) ? DUGME.konus : DUGME.konusHediye), aktif: true };
        if (im.is === "oduncu") return { ikon: im.ikon, ad: yz(d.sayac.oduncuGun === d.gun ? DUGME.konus : DUGME.konusHediye), aktif: true };
        return { ikon: im.ikon, ad: yz(DUGME.alisveris), aktif: true };
      }
      case "hamamSoyun": return { ikon: "🚪", ad: yz(DUGME.ustunuDegistir), aktif: true };
      case "hamamDus": return { ikon: "🚿", ad: yz(DUGME.dusAl), aktif: true };
      case "koyHamam": return { ikon: hamamVarMi(d) ? "♨️" : "🔒", ad: yz(!hamamVarMi(d) ? DUGME.hamamKapali : hamamBugunKullanildiMi(d) ? DUGME.hamamYarin : DUGME.hamamaGir), aktif: true };
      case "koySandik": return { ikon: "🎁", ad: yz(DUGME.sandigiAc), aktif: true };
      case "yabani": {
        const e = araziEngel(d, h.x, h.z), t = YABANI[yabaniSimdi(d, h.x, h.z) ?? "cali"];
        // 📏 Büyük/dev kütük ve kaya (tur 61): düğme HANGİ kademenin lazım olduğunu söyler (bakır · gümüş · altın).
        if (e === "balta" || e === "kazma") {
          const k = araziGereken(d, h.x, h.z)?.kademe ?? 2;
          const ad = e === "balta" ? (k === 4 ? DUGME.altinBalta : k === 3 ? DUGME.gumusBalta : DUGME.bakirBalta) : (k === 4 ? DUGME.altinKazma : k === 3 ? DUGME.gumusKazma : DUGME.bakirKazma);
          return { ikon: "🔒", ad: yz(ad), aktif: true };
        }
        return { ikon: t.ikon, ad: yz(DUGME.temizle), aktif: true };
      }
      // 🪨 Çok büyük engel: düğme "Marangoz kaldırır" (basınca kısa uyarı; köydeki Marangoz penceresinde bedeli ve "Kaldır").
      // 🔨 İşi süren engelde düğme ustanın kalan gününü gösterir (sırada bekliyorsa ⏳).
      case "devEngel": return devEngelIslenirMi(d, h.id)
        ? { ikon: "🪚", ad: devEngelCalisiliyorMu(d, h.id) ? `🔨 ${devEngelKalan(d, h.id)}` : "⏳", aktif: true }
        : { ikon: "🪚", ad: yz(DEV_ENGEL_METIN.dugme), aktif: true };
      case "magara": {
        const c = katRef.current?.hucreler[h.i];
        if (!c) return { ikon: "✋", ad: "", aktif: false };
        const ms = madenSoruRef.current;
        if (ms && !ms.bitti && ms.hucreler.includes(h.i)) return ms.acik ? { ikon: "💥", ad: yz(DUGME.buTas), aktif: true } : { ikon: "👂", ad: yz(DUGME.dinle), aktif: false };
        if (c.tur === "tas" && c.soru && !ms) return { ikon: "✨", ad: yz(DUGME.kir), aktif: true };
        if (c.tur === "tas") return { ikon: "⛏️", ad: yz(DUGME.kir), aktif: true };
        if (c.tur === "kristal" || c.tur === "cevher") return { ikon: madenIkon(c.maden!), ad: yz(DUGME.kir), aktif: true };
        if (c.tur === "merdiven") return { ikon: "⬇️", ad: yz(DUGME.asagiIn), aktif: true };
        if (c.tur === "cesme") return { ikon: "⛲", ad: yz(DUGME.dokun), aktif: true };
        if (c.tur === "asansor") return { ikon: "🛗", ad: yz(DUGME.asansor), aktif: true };
        if (c.tur === "sandik") return sandikAcildiMi(d, d.magara.kat ?? 0) ? { ikon: "🎁", ad: yz(DUGME.bos), aktif: false } : { ikon: "🎁", ad: yz(DUGME.ac), aktif: true };
        if (c.tur === "kalbi") return d.magara.kalbi ? { ikon: "💖", ad: yz(DUGME.parliyor), aktif: false } : { ikon: "💖", ad: yz(DUGME.dokun), aktif: true };
        return { ikon: "✋", ad: "", aktif: false };
      }
      case "yapi": {
        const yapi = d.yapilar[String(h.i)];
        if (!yapi) return { ikon: "✋", ad: "", aktif: false };
        if (yapi === "kuyu") return { ikon: "💧", ad: yz(d.kovaSu < d.kovaKapasite ? DUGME.doldur : DUGME.kovaDolu), aktif: true };
        if (yapi === "ambar") return eldekiAdet(d, "bugday") > 0 || (eldekiAdet(d, "saman") > 0 && caliSamaniYeri(d) > 0) ? { ikon: "🌾", ad: yz(DUGME.samanKoy), aktif: true } : { ikon: "🌾", ad: yz(DUGME_SABLON.saman(d.saman)), aktif: true };
        return { ikon: "🐣", ad: yz(DUGME.civcivler), aktif: true };
      }
      case "evici": {
        if (h.esya.id === "hediye") return hediyeVarMi(d) ? { ikon: "🎁", ad: yz(DUGME.ac), aktif: true } : { ikon: "🎁", ad: yz(DUGME.yarin), aktif: false };
        if (h.esya.id === "masa") return { ikon: "🪑", ad: yz(DUGME.otur), aktif: true };
        return { ikon: h.esya.ikon, ad: adYz(h.esya), aktif: true };
      }
      case "sandik": return { ikon: "📦", ad: yz(DUGME.sat), aktif: true };
      case "pano": return { ikon: "📋", ad: yz(DUGME.siparis), aktif: true };
      case "dukkan": return { ikon: "🛒", ad: yz(DUGME.dukkan), aktif: true };
      case "gol": return { ikon: "💧", ad: yz(DUGME.doldur), aktif: true };
      case "agac": return { ikon: "🍎", ad: yz(sahneRef.current?.hasatSuruyorMu("elma") ? DUGME.yakala : agacMeyveVarMi(d, h.x, h.z) ? DUGME.salla : DUGME.bekle), aktif: true };
      case "pitir": return { ikon: "💬", ad: yz(DUGME.konus), aktif: true };
      case "hayvan": {
        const a = d.hayvanlar.find((x) => x.id === h.id);
        if (a && ritimRef.current?.id === a.id) return { ikon: "⏱️", ad: yz(DUGME.simdi), aktif: true };
        if (a?.urunHazir) return { ikon: URUNLER[HAYVANLAR[a.tur].urun].ikon, ad: yz(a.tur === "inek" ? DUGME.sag : a.tur === "koyun" ? DUGME.kirk : DUGME.topla), aktif: true };
        return { ikon: "💕", ad: yz(DUGME.sev), aktif: true };
      }
      default: return { ikon: "✋", ad: "", aktif: false };
    }
  }, []);

  /**
   * 🎯 HEDEF ÖNİZLEME (tur 60; madendeki çerçeve + rozet gibi): basmadan önce NEYE ne yapılacağı belli olsun.
   * Çiftlikte ve köyde (iç mekân, oda, hamam ve madende değil) önündeki hedefin karesi çerçevelenir, üstünde
   * bağlam düğmesinin simgesi küçük bir yuvarlakta durur. İş yapılamıyorsa (tohum yok, su yok, tarla dolu, enerji
   * yok, kilit) çerçeve kesik, simge EKSİK olanı gösterir. Kare: `x`,`z` (zemin karesi), `y`: simgenin yüksekliği.
   */
  const hedefOnizleme = useCallback((h: Hedef | null): { x: number; z: number; y: number; ikon: string; durum: HedefDurum; en?: number; boy?: number } | null => {
    const s = sahneRef.current;
    if (!s || !h) return null;
    const alan = (s.ciftlikte && !s.binaOdasindaMi()) || (s.koyde && !s.icMekandaMi() && !s.hamamdaMi());
    if (!alan) return null;
    // Kendi göstergesi olan işler: zıplama, dev ürün çekişi, kardan adam (yerde halka), madendeki kaya.
    if (h.tur === "magara" || h.tur === "zipla" || h.tur === "hopla" || h.tur === "cek" || h.tur === "kardan") return null;
    const d = durumRef.current;
    // 🌾 Tur 64: simge yalnız bir ŞEYİN önünde. Boş çimen (çapala), tarla kilidi, boş toprak, büyüyen ekin: simge de
    // çerçeve de yok (kullanıcı: "nereye gitsem sürekli o yuvarlak şey"). Tarlada yalnız su, ekim, toplama.
    if (h.tur === "kare" && !kareOnizlemeVarMi(h.eylem, !!kareAl(d, h.x, h.z).ekin)) return null;
    // Önünde hiçbir şey yokken (✋, gri): simge çıkmaz.
    if (h.tur !== "kare" && hedefGorunumu(h).ikon === "✋") return null;
    let x: number, z: number, y = 1.25;
    if (h.tur === "kare") { x = h.x; z = h.z; }
    else if (h.tur === "yabani") {
      x = h.x; z = h.z;
      // 📏 Büyük/dev kütük ve kaya daha yüksek: simge tepesinin üstünde dursun.
      const yt = yabaniSimdi(d, h.x, h.z), b = yt === "kutuk" || yt === "kaya" ? yabaniBoy(h.x, h.z) : 0;
      if (b) y = yt === "kaya" ? [1.25, 1.85, 2.4][b] : [1.25, 1.55, 1.85][b];
    }
    else if (h.tur === "devEngel") {
      // 🪨 Çerçeve engelin TAMAMINI sarar; simge gerçek ortasında (2×2'de karelerin köşesinde), tepesinin üstünde.
      const e = devEngelBul(h.id);
      if (!e) return null;
      // Simge Marangoz 🪚, soluk ("bekle"; çizik değil: "Marangoz yok" gibi okunmasın, iş Marangoz'un).
      const g = hedefSimgesi(hedefGorunumu(h), null, true);
      return { x: e.x, z: e.z, en: e.en, boy: e.boy, y: ZEMIN_Y + devEngelSimgeYuksek(e), ...g };
    }
    else if (h.tur === "hayvan" || h.tur === "pitir" || h.tur === "evcil" || h.tur === "at") {
      const v = s.varliklar().find((q) => q.tur === h.tur && (h.tur === "hayvan" ? q.id === String(h.id) : h.tur === "pitir" ? q.id === h.id : true));
      if (!v) return null;
      x = Math.floor(v.x); z = Math.floor(v.z); y = 1.75;
    } else {
      // Kapı, sandık, dükkân, pano, ağaç, tezgâh…: çocuğun baktığı kare (düğme de oraya bakarak seçer).
      x = Math.floor(s.oyuncuX + Math.sin(s.yon) * ERISIM); z = Math.floor(s.oyuncuZ + Math.cos(s.yon) * ERISIM); y = 1.45;
    }
    let eksik: string | null = null;
    // ⚡ Bu basış enerji isteyecek mi (`eylemYap`'taki AYNI koşullar: kütük/ağaç/yabani yalnız ilk vuruşta).
    let is: EnerjiIs | null = null;
    if (h.tur === "kare") {
      eksik = KARE_EKSIK_SIMGE[h.eylem] ?? null;
      if (h.eylem === "capala" || h.eylem === "sula") is = h.eylem;
    } else if (h.tur === "bahce" && bahceDurumu(d, h.i) === "bos" && !ilkFidan(d)) eksik = "🌳";
    else if (h.tur === "kovan" && !d.kovanlar[String(h.i)] && !((d.esya.kovan ?? 0) > 0)) eksik = "🐝";
    else if (h.tur === "yabani") {
      // 🪓 / ⛏️ Hangi aletin eksik olduğu (kilit yerine); büyük/dev için kademe madalyası (🥈 gümüş, 🥇 altın).
      const e = araziEngel(d, h.x, h.z);
      if (e === "balta" || e === "kazma") eksik = aletEksikSimge(e, araziGereken(d, h.x, h.z)?.kademe ?? 2);
      else if (e === null) { const yt = yabaniSimdi(d, h.x, h.z); if (yt && enerjiIsterMi(yt) && yabaniInenVurus(d, h.x, h.z) === 0) is = "agac"; }
    } else if (h.tur === "koyKutuk") {
      const ke = kutukEngel(d, h.i);
      if (ke === "balta") eksik = ALET_EKSIK_SIMGE.balta;
      else if (ke !== "yok" && kutukInenVurus(d, h.i) === 0) is = "agac";
    } else if (h.tur === "ciftlikAgac") { if (ciftlikAgacInenVurus(d, h.i) === 0) is = "agac"; }
    else if (h.tur === "koyAgac") { if (agacInenVurus(d, h.i) === 0) is = "agac"; }
    else if (h.tur === "hazine") is = "kazi";
    else if (h.tur === "su") is = "balik";
    else if (h.tur === "agac") is = "agac";
    else if (h.tur === "hayvan") {
      const a = d.hayvanlar.find((q) => q.id === h.id);
      if (a?.urunHazir && a.tur !== "tavuk" && ritimRef.current?.id !== a.id) is = "hayvan";
    }
    if (!eksik && is && !enerjiYeterMi(d, is)) eksik = "⚡";
    // Basılır ama iş olmaz (eylemin gerçek sonucu): meyvesiz elma ağacı, bugün kullanılmış hamam, kova doluyken kuyu.
    const bekle = (h.tur === "agac" && !agacMeyveVarMi(d, h.x, h.z) && !s.hasatSuruyorMu("elma"))
      || (h.tur === "koyHamam" && hamamVarMi(d) && hamamBugunKullanildiMi(d))
      || (h.tur === "yapi" && d.yapilar[String(h.i)] === "kuyu" && d.kovaSu >= d.kovaKapasite);
    return { x, z, y: ZEMIN_Y + y, ...hedefSimgesi(hedefGorunumu(h), eksik, bekle) };
  }, [hedefGorunumu]);

  // ---- eylem ----------------------------------------------------------------
  const pitirKonus = useCallback((id: PitirId) => {
    const d = durumRef.current;
    const p = d.pitir[id];
    // ⛄ Canlanma günü iniş yerinde bekleyen Kartopu: konuşunca normal misafir düzenine geçer.
    if (id === "kartopu" && kartopuBekliyorRef.current) { kartopuBekliyorRef.current = false; sahneRef.current?.pitirSerbest("kartopu"); }
    SES.pitir();
    sahneRef.current?.pitirSevin(id);
    const akis = () => {
      setModal({ tur: "pitir", id });
      if (p.durum === "dost") {
        const son = sonSohbetRef.current[id] ?? -1e9;
        if (performance.now() - son < DOST_SOHBET_SN * 1000) return;
        sonSohbetRef.current[id] = performance.now();
      }
      soruBaslat("pitir", { pitir: id });
    };
    // 💬 Günün İLK konuşmasında Pıtırcık önce bantta tek cümle söyler (`pitirSozu`); ✓ ile kapanınca (sinema yuvası
    // boşaldıktan sonra) pencere ve soru açılır. Aynı gün yeniden konuşunca söz yok. Bant açılamazsa söz bildirime
    // düşer ve akış hemen sürer.
    if (p.durum !== "yok" && pitirSozGunRef.current[id] !== d.gun) {
      pitirSozGunRef.current[id] = d.gun;
      const pk = PITIRLER[id], soz = pitirSozu(id, p.durum === "dost", d.gun, p.kalp);
      if (kisiKonusurRef.current?.({ simge: pk.ikon, ad: pk.ad, adEn: pk.ad, metin: soz.tr, metinEn: soz.en }, id, akis)) return;
    }
    akis();
  }, [setModal, soruBaslat]);

  const senlikBaslat = useCallback((i: number) => {
    const d = durumRef.current, s = sahneRef.current;
    if (!s || senlikRef.current || !senlikMi(d.gun)) return;
    const id = SENLIK_OYUNLARI[mevsimOf(d.gun)][i];
    if (oynandiMi(d, id)) return;
    const t = TEZGAHLAR[i];
    s.yuzunuDondur(t.x + 0.5, t.z + 0.5);
    yolRef.current = null;
    if (s.binis) s.atBin(false);           // yarışa/labirente atla girilmez (hız değişirdi)
    if (id === "kasik" || id === "cuval") {
      s.oyuncuX = PARKUR.bas; s.oyuncuZ = PARKUR.z; s.yon = Math.PI / 2;
      senlikRef.current = id === "kasik"
        ? { tur: "kasik", t0: performance.now(), dusme: 0, sallanti: 0, donmaT: 0, yon: s.yon }
        : { tur: "cuval", t0: performance.now(), sonZipla: 0, hedefX: PARKUR.bas };
      s.parcacik("konfeti", PARKUR.bas, ZEMIN_Y + 1.5, PARKUR.z, 16);
    } else if (id === "labirent") {
      const L = labirentUret(d.gun);
      senlikRef.current = { tur: "labirent", L, acik: new Set(), bulunan: new Set(), soruldu: new Set() };
      s.labirenteGir(L);
    } else if (id === "kardan") {
      // Şenlik günü serbest toplar yok; tezgâh madalyalı yarışmayı başlatır.
      serbestKardanRef.current = null;
      const st = { tur: "kardan" as const, ...kardanYeni(kardanTopYerleri(harita)), mod: "senlik" as const };
      senlikRef.current = st;
      kardanCiz(st);
      sfx("start");
      // ⛄ İlk oynayışta bir dost Pıtırcık bir topu yuvarlayıp gösterir; kısa bildirim çocuğun sırası gelince çıkar.
      // Gösteri başlayamazsa (Kartopu görünmüyor, yuva dolu) hemen çıkar ve gösteri görülmemiş kalır.
      const basla = () => bildir("⛄", m2(M2.kardanBasla, lang));
      if (!(kardanGosteriGerekli(d) && kardanGosteriRef.current?.(st, basla))) basla();
      return;
    } else if (id === "sergi") {
      const sec = sergiSec(d, anahtarFiyati);
      if (!sec) { uyar("sepetBos", () => ucur(t.x + 0.5, ZEMIN_Y + 2, t.z + 1, yz(YAZI.sepetBos))); return; }
      const { urun } = anahtarCoz(sec.anahtar);
      s.parcacik("altin", t.x + 0.5, ZEMIN_Y + 1.4, t.z + 0.8, 20);
      kelimeSoyle(URUNLER[urun].ikon);
      senlikBitir("sergi", sec.derece, yz(SABLON.juri(URUNLER[urun].ikon)));
      return;
    } else if (id === "soru") {
      senlikRef.current = { tur: "soru", n: 0, dogru: 0 };
      if (!soruBaslat("senlik", {})) { senlikBitir("soru", 2); return; }
    }
    sfx("start");
    bildir(OYUN_BILGI[id].ikon, yz(SABLON.senlikBasla(ad2(OYUN_BILGI[id]), { tr: OYUN_BILGI[id].ipucu, en: OYUN_BILGI[id].ipucuEn })));
  }, [bildir, harita, kardanCiz, kelimeSoyle, senlikBitir, soruBaslat, ucur, uyar, lang]);

  // ---- Ormanın derini: Gölge Mağarası (Macera/Kahraman) ya da Ateşböceği Korusu (Sakin) ----
  /** Gölge/Koru'dan ormana dön (derin ağzının önüne). */
  const ormanaDon = useCallback((yer: "derin" | "bahce" = "derin") => {
    const s = sahneRef.current, d = durumRef.current;
    if (!s) return;
    s.golgedenCik(); s.korudanCik(); s.bulmacadanCik();
    golgeRef.current = null; koruRef.current = null; bulmacaRef.current = null;
    const o = ormanRef.current ?? ormanUret(d.gun, getAge());
    ormanRef.current = o;
    const od = ormanBugun(d.orman, d.gun);
    s.ormanaGir(o, new Set(od.toplanan), od.gorulen, od.kacis, acilisVarMi(d.koySepet, "derin"), yer);
  }, []);
  const golgeBaslat = useCallback((kat: number) => {
    const s = sahneRef.current, d = durumRef.current;
    if (!s || d.oyunModu === "sakin") return;
    const ayar = ZINDAN[d.oyunModu];
    const k = golgeKatUret(kat, d.gun, d.oyunModu);
    const eski = golgeRef.current;
    // Kalpler katlar arasında taşınır; her yeni kat bir kalp geri verir (ceza değil, nefes).
    golgeRef.current = { kat, k, kalp: eski ? Math.min(ayar.kalp, eski.kalp + 1) : ayar.kalp, merdiven: false, soruldu: false };
    yolRef.current = null;
    s.golgeyeGir(k, ayar);
  }, []);
  const derineGir = useCallback(() => {
    const s = sahneRef.current, d = durumRef.current;
    if (!s) return;
    yolRef.current = null;
    if (zindanVarMi(d.oyunModu)) {
      golgeRef.current = null;
      const kat = girisKati(d.golge);
      golgeBaslat(kat);
      SES.kapi();
      bildir("🔦", yz(kat === 1 ? YAZI.golgeIlk : SABLON.golgeKat(kat)));
    } else {
      const k = koruUret(d.gun);
      koruRef.current = k;
      s.koruyaGir(k, new Set(koruBugun(d.golge, d.gun).toplanan));
      SES.kapi();
      bildir("✨", yz(YAZI.koru));
    }
  }, [bildir, golgeBaslat]);
  /** Uykuda/çıkışta: gölge ve koruyu bırak (ormana dönmeden). */
  const derindenCik = useCallback(() => {
    const s = sahneRef.current;
    s?.golgedenCik(); s?.korudanCik(); s?.bulmacadanCik(); s?.mercandanCik();
    golgeRef.current = null; koruRef.current = null; bulmacaRef.current = null; mercanRef.current = null;
  }, []);

  /**
   * ⚡ Enerji isteyen iş. Macera/Kahraman'da yetmiyorsa iş YAPILMAZ ("😴") — zarar yok.
   * Sakin'de hiç durmaz; çubuk ilk kez boşalınca bir kez söylenir (esner, biraz yavaş yürür).
   */
  const yorgunSoyleRef = useRef(0);
  /** Merdivene ilk basış (kat, hücre, an): inmek ikinci basışı ister. */
  const merdivenOnayRef = useRef<{ kat: number; i: number; t: number } | null>(null);
  const ustaVurusRef = useRef(0);
  const ciftciVurusRef = useRef(0);
  /** Hamam havuzunda geçen süre (sn). */
  const hamamSureRef = useRef(0);
  /** Enerji yetmediği için geri çevrilen iş sayısı (basılı tutulan kazma bunu görünce durur). */
  const enerjiRetRef = useRef(0);
  const enerjiIste = useCallback((is: EnerjiIs, x: number, z: number, zorla = false): boolean => {
    const d = durumRef.current, s = sahneRef.current;
    const ok = enerjiHarca(d, is, zorla);
    if (!ok) {
      enerjiRetRef.current++;
      const yaz = () => { if (s) ucur(x, ZEMIN_Y + 1.8, z, yz(YAZI.yorgunsun), "#ffd0a0"); setEnerjiUyari((n) => n + 1); };
      // ⛏️ Madendeki düzen değişmez (orada kendi kuralı var); öteki her yerde aynı sebep tekrarı süzgeci.
      if (s?.magarada) { SES.hayir(); yaz(); } else uyar("enerji", yaz, "enerji");
      return false;
    }
    if (yorgunMu(d) && performance.now() - yorgunSoyleRef.current > 60000) {
      yorgunSoyleRef.current = performance.now();
      bildir("😴", yz(d.oyunModu === "sakin" ? YAZI.yorulduSakin : YAZI.enerjiBitti));
      setEnerjiUyari((n) => n + 1);
    }
    return true;
  }, [bildir, ucur, uyar]);

  /** Yuvaya bir sinema koy (doluysa koymaz). */
  const sinemaBaslat = useCallback((sn: Sinema): boolean => {
    if (gosteriRef.current) return false;
    gosteriRef.current = sn;
    setSinemaAcik(true);
    setAraSahne(!!sn.araSahne);
    // Ekrandaki bildirimler sahnenin üstünde kalmaz: bekletilir, sahne bitince yeniden çıkar.
    if (sn.araSahne) setBildirimler((b) => { for (const x of b) bildirimBeklet(x.ikon, x.metin); return b.length ? [] : b; });
    return true;
  }, [bildirimBeklet]);

  // ---- 🎬 ara sahne oynatıcısı (`_ciftlikOlay.ts`): köye ilk giriş, anıt sahneleri, çiftlikte açılış ve dostluk -----
  // Olaydaki kişiler (`olay.kisiler`: yürüyen köylüler, Pıtırcık, uçan Bilge Baykuş) sinema yuvasından sürülür;
  // konuşanın başında simge balonu, kamera konuşana (yer anlatan replikte o yere) kayar. Bandın ▶ düğmesi
  // sıradaki replik (boş yere dokunuş ilerletmez); "Geç ⏭" her an bitirir. Bitince köylüler bulundukları yerden tezgâhına YÜRÜR (ekrandan çıkınca
  // yerine oturur), baykuş uçup gider, Pıtırcık bırakılır ve kendi gezinmesine yürüyerek döner. Olay hiçbir oyun
  // durumu yazmaz. Olay KENDİ ALANINDA oynar (`olayAlani`: köy ya da çiftlik); çocuk alandan çıkarsa biter.
  // `kare`: olayın her karesinde (oynatıcı ilerledikten sonra) çağrılır: oyunun kendi çizdiği şeyi (Kartopu'nun
  // ittiği kar topu) oynatıcının nesne pozundan günceller.
  const olayOynat = useCallback((olay: Olay, sonra?: () => void, kare?: (o: OlayOynatici) => void): boolean => {
    const s = sahneRef.current;
    const alan = olayAlani(olay), kok = OLAY_KOKEN[alan];
    if (!s || !s.olayAlanindaMi(alan) || gosteriRef.current) return false;
    s.kisiSurucu.alanAyarla(alan);
    const o = olayBaslat(olay);
    const uygula = () => { for (const k of olay.kisiler) s.kisiSurucu.sur(k, o.poz[k]); };
    uygula();
    let gosterilen: OlayReplik | null = null;
    const bantYaz = () => {
      if (o.replik === gosterilen) return;
      gosterilen = o.replik;
      s.ifadeGoster(o.replik?.kisi ?? null, o.replik?.ikon);
      if (o.replik) {
        SES.pitir();
        // Çiftlikte çocuk konuşana döner (yer gösteren replikte de konuşan yanındadır).
        if (alan === "ciftlik") { const p = o.poz[o.replik.kisi]; if (p) s.yuzunuDondur(kok.x0 + p.x, kok.z0 + p.z); }
      }
      setOlayBant({ replik: o.replik });
    };
    // Bant olay boyunca açık (yürüyüşte yalnız "Geç ⏭"; kontroller gizli).
    setOlayBant({ replik: null });
    bantYaz();
    return sinemaBaslat({
      kare: (dt, ham) => {
        // Olay sürerken alandan çıkıldıysa (başka alana geçiş) olay iptal: kişiler yerine.
        if (!s.olayAlanindaMi(alan)) { olayGec(o); return; }
        // ⏱️ Gerçek süreyle ilerler: yavaş çizen cihazda sahne ağırlaşmaz (`olayKareSuresi`).
        olayIlerle(o, olayKareSuresi(dt, ham));
        if (!o.bitti) uygula();
        kare?.(o);
        bantYaz();
      },
      odak: () => { const p = olayOdak(o); return p && { x: kok.x0 + p.x, z: kok.z0 + p.z }; },
      bitti: () => o.bitti,
      dokun: () => { olayDokun(o); bantYaz(); },
      bitir: () => {
        if (!o.bitti) olayGec(o);
        s.ifadeGoster(null);
        setOlayBant(null);
        // Doğal bitişte de "Geç"te de köylüler bulundukları yerden tezgâhına YÜRÜR, baykuş uçup gider
        // (görünürken ışınlanma ya da kaybolma yok); yalnız alandan çıkıldıysa hemen yerine oturur. Dönüş yolu
        // olmayan kişi (çiftlikte Pıtırcık) bırakılır: bulunduğu yerden kendi gezinmesine yürür.
        for (const k of olay.kisiler) {
          if (!s.olayAlanindaMi(alan) || olay.yerindeKalsin) s.kisiSurucu.birak(k);
          else if (k === "baykus") s.kisiSurucu.ucsun(k, olayUcusYolu(o));
          else if (alan === "ciftlik" && (PITIR_IDLERI as string[]).includes(k)) {
            // 💞 Pıtırcık kendi gezinme yerine YOL boyunca yürür (çocuğun içinden geçmeden), yolun sonuna dek sürülür:
            // bırakılsaydı kendi gezinmesi düz çizgide çite takılıp görünürken hedefe ışınlanabiliyordu (bağımsız denetim).
            const p = o.poz[k], ev = s.pitirDonusYeri(k as PitirId, durumRef.current);
            // ⛄ Kışın kaide sahnede: dönüş yolu kaideden ve kardan adamdan geçmez (`kaideDisiDonusYolu`; kaidenin dibinde
            // kalan da önce kaideye değmeden çıkar).
            const gd = durumRef.current, iz0 = ciftlikIzgarasi((x, z) => s.gecilir(x + 0.5, z + 0.5)), cocuk = { x: s.oyuncuX, z: s.oyuncuZ };
            const yol = mevsimOf(gd.gun) === 3 ? kaideDisiDonusYolu(iz0, p, ev, cocuk) : dostDonusYolu(iz0, p, ev, cocuk);
            if (yol) s.kisiSurucu.donsun(k, yol, true); else s.kisiSurucu.birak(k);
          }
          else s.kisiSurucu.donsun(k, olayDonusYolu(o, k));
        }
      },
      sonra: () => { sonra?.(); },
      bilgi: () => ({ adim: o.i, toplam: o.olay.adimlar.length }),
      dondur: true,
      araSahne: true,
    });
  }, [sinemaBaslat]);

  // ---- ⛄ kardan adam gösterisi: bir DOST Pıtırcık ilk topu yuvarlar (`kardanGosteriOlayi`) ---------------------
  // İlk oynayışta bir kez: görünen dostlardan biri (`kardanGostereniSec`) topun arkasına yürür, onu kaideye iter (top
  // yolda büyür), yana çekilip "Bak, böyle yuvarlanır! Hadi, sen de yap!" der. Top vardığında (ya da "Geç"te) kaidede
  // sayılır (HUD 1/3) ve kısa bildirim çıkar; gösteren kaideden geçmeden kendi yerine yürür. Dost yoksa gösteri yok.
  // Gösteri BAŞLAYINCA kayda görüldü yazılır.
  const kardanGosteriBaslat = useCallback((st: { tur: "kardan" } & KardanOyun, sonra: () => void): boolean => {
    const s = sahneRef.current, d = durumRef.current;
    if (!s || gosteriRef.current || !s.olayAlanindaMi("ciftlik")) return false;
    // Gösteriyi çocuğun görünen dost Pıtırcıklarından biri yapar (yerde yürüyen önce, en yakın); dost yoksa gösteri yok.
    const cocuk = { x: s.oyuncuX, z: s.oyuncuZ };
    const gosteren = kardanGostereniSec(PITIR_IDLERI.filter((id) => d.pitir[id].durum === "dost").flatMap((id) => { const p = s.pitirKonumu(id); return p ? [{ id, ...p }] : []; }), cocuk);
    if (!gosteren) return false;
    const g = kardanGosteriOlayi({
      gosteren, cocuk, toplar: st.toplar,
      izgara: ciftlikIzgarasi((x, z) => s.gecilir(x + 0.5, z + 0.5)),
      gorunmez: (x, z) => s.olayNoktasiGorunmez(x, z, 1.1, 0.6, "ciftlik"),
    });
    if (!g) return false;
    const top = st.toplar[g.top], r0 = top.r;
    /** Top kaideye konur (varış anında, "Geç"te ya da doğal bitişte; ikinci çağrı bir şey yapmaz): HUD 1/3. */
    const koy = () => { if (kardanOyunu() !== st) return; const r = kardanGosteriSonu(st, g.top); if (r) kardanKondu(st, r); };
    const bitir = () => { koy(); sonra(); };
    const ok = olayOynat(g.olay, bitir, (o) => {
      const n = o.nesne[KARDAN_GOSTERI_NESNE];
      if (n && top.kaide === null) {
        // Kartopu iterken top yolda büyür (kaideye vardığında alttaki topun boyunda) ve kaidenin kenarından
        // ÜSTÜNE çıkar (gömülmez); vardığı an konur, sayaç hemen 1/3 olur.
        top.x = n.x; top.z = n.z; top.r = r0 + (KARDAN_TABAN[0] - r0) * n.k;
        top.y = kardanTopYuksekligi(n.x, n.z, top.r);
        if (n.k >= 1 - 1e-9) koy();
      }
      kardanCiz(st, { halka: false });
    });
    if (ok) { sahneGor(d, KARDAN_GOSTERI); kaydet(); }
    return ok;
  }, [kardanCiz, kardanKondu, kaydet, olayOynat]);
  kardanGosteriRef.current = kardanGosteriBaslat;

  // ---- ⛄ ilk kardan adam canlanır, Kartopu olur (`kartopuCanlanmaOlayi`) ---------------------------------------
  // SONUÇ ÖNCEDEN YAZILDI (`kardanAdamBitti`: Kartopu misafir, ödül, süs, kayıt); bu sahne yalnız GÖRÜNTÜDÜR: parıltı →
  // kardan adam sallanır → "poof" bulutu (kardan adam kaybolur, Kartopu belirir; iki model farklı, bulut örter) →
  // Kartopu kaideden zıplayıp iner → "Merhaba! Ben Kartopu!". Kaide boş kalır. "Geç" her an biter, sonu aynı. Bitince
  // `goster` (madalya/ödül ve "Kartopu çiftliğe geldi" bildirimi). Kartopu o gün iniş yerinde çocuğu BEKLER (meydana
  // yürüyüp gitmez): çocuk onunla konuşunca ya da gün bitince normal misafir düzenine geçer.
  const kartopuBeklet = useCallback((x: number, z: number) => {
    const s = sahneRef.current;
    if (!s) return;
    s.pitirEkY("kartopu", 0);
    s.pitirKonumla("kartopu", x, z);
    s.pitirSevin("kartopu");
    kartopuBekliyorRef.current = true;
  }, []);
  const kardanPoof = useCallback(() => {
    const s = sahneRef.current, K = KARDAN.kaide;
    if (!s) return;
    // İri kar bulutu kardan adamın boyunca kabarır: iki model farklı (üç yuvarlak top → iki küp kar), dönüşüm onun içinde.
    s.parcacik("bulut", K.x, ZEMIN_Y + 0.5, K.z, 36);
    s.parcacik("bulut", K.x, ZEMIN_Y + 1.2, K.z, 32);
    s.parcacik("bulut", K.x, ZEMIN_Y + 1.9, K.z, 24);
    s.parcacik("parilti", K.x, ZEMIN_Y + 1.4, K.z, 24);
    sfx("guc");
    s.kardanSalla(0);
    s.kardanAyarla([], { burun: false, atki: false });       // kardan adam Kartopu oldu: kaide boş
  }, []);
  const kartopuCanlanmaBaslat = useCallback((st: KardanOyun, sus: { burun: boolean; atki: boolean }, goster: () => void): boolean => {
    const s = sahneRef.current, d = durumRef.current;
    if (!s || gosteriRef.current || !s.olayAlanindaMi("ciftlik")) return false;
    const K = KARDAN.kaide;
    const olay = kartopuCanlanmaOlayi({ x: s.oyuncuX, z: s.oyuncuZ }, ciftlikIzgarasi((x, z) => s.gecilir(x + 0.5, z + 0.5)));
    const yuru = olay.adimlar.find((x) => x.tur === "yuru");
    const inis = yuru && yuru.tur === "yuru" ? { x: yuru.yol[1][0], z: yuru.yol[1][1] } : { x: K.x + 1.4, z: K.z };
    // Kartopu (artık misafir) sahnede, ama "poof"a dek görünmez; kaidenin üstünde (kaide boyu) başlar.
    s.pitirGizle("kartopu", true, d);
    s.pitirEkY("kartopu", KARDAN_KAIDE_Y);
    // Kardan oyunu bitti: kaidenin tabelası, yerdeki halka ve ok gizlenir (canlanma anını hiçbir şey örtmesin).
    s.kardanAyarla(st.toplar, sus);
    s.okGoster(null);
    let islenen = 0, salla = -1, poofOldu = false;
    const inisL = Math.max(1e-6, Math.hypot(inis.x - K.x, inis.z - K.z));
    const poof = () => { if (poofOldu) return; poofOldu = true; kardanPoof(); s.pitirGizle("kartopu", false, durumRef.current); };
    const ok = olayOynat(olay, () => {
      poof();
      kartopuBeklet(inis.x, inis.z);
      goster();
    }, (o) => {
      for (; islenen < o.isaretler.length; islenen++) {
        const ad = o.isaretler[islenen];
        if (ad === CANLANMA_ISARET.parilti) { s.parcacik("parilti", K.x, ZEMIN_Y + 1.2, K.z, 30); s.parcacik("parilti", K.x, ZEMIN_Y + 2.2, K.z, 20); SES.bulundu(); }
        else if (ad === CANLANMA_ISARET.salla) { salla = performance.now(); tone(660, 0.08, "sine", 0, 0.06); tone(880, 0.08, "sine", 0.1, 0.06); }
        else if (ad === CANLANMA_ISARET.poof) poof();
      }
      // Sallanma: kaidenin üstünden sağa sola eğilir (poof'a dek).
      if (salla >= 0 && !poofOldu) { s.kardanSalla(Math.sin((performance.now() - salla) / 1000 * 14) * 0.14); s.kardanAyarla(st.toplar, sus); }
      // Zıplayış: kaidenin üstünden (kaide boyu) yay çizerek yere iner.
      if (poofOldu) {
        const kp = o.poz.kartopu, t = Math.min(1, Math.hypot(kp.x - K.x, kp.z - K.z) / inisL);
        s.pitirEkY("kartopu", KARDAN_KAIDE_Y * (1 - t) + 0.6 * Math.sin(Math.PI * t));
      }
    });
    if (!ok) { s.pitirGizle("kartopu", false, d); s.pitirEkY("kartopu", 0); return false; }
    return true;
  }, [kardanPoof, kartopuBeklet, olayOynat]);
  kartopuCanlanmaRef.current = kartopuCanlanmaBaslat;
  /** Sahne başlayamazsa: bulut, kaide boşalır, Kartopu kaidenin yanında (önü açık iniş yerinde) belirir ve bekler. */
  kartopuCanlanmaYedekRef.current = () => {
    const s = sahneRef.current;
    if (!s) return;
    kardanPoof();
    s.varliklariEsitle(durumRef.current);
    const inis = canlanmaInisi({ x: s.oyuncuX, z: s.oyuncuZ }, ciftlikIzgarasi((x, z) => s.gecilir(x + 0.5, z + 0.5)));
    kartopuBeklet(inis.x, inis.z);
  };

  // ---- 🎬 köye ilk giriş: yürüyen karakterli ara sahne (`_ciftlikOlay.ts` → KOY_OLAYI) ------------
  // Demirci, Manav ve Aşçı kapının kuzeyinde bekler, birer birer çocuğun önüne yürür ve kendini tanıtır;
  // anıtları anlatırken kamera çeşmeye kayar. Bir kez gösterildiği `gorulenSahne`'ye yazılır.
  const koyIlkGiris = useCallback((): boolean => {
    const s = sahneRef.current, d = durumRef.current;
    if (!s || !s.koyde || gosteriRef.current) return false;
    if (!sahneGor(d, "koy")) return false;
    kaydet();
    return olayOynat(KOY_OLAYI);
  }, [kaydet, olayOynat]);

  // ---- 📖 açılış ve 💞 dostluk sahneleri: ÇİFTLİKTE ara sahne (`acilisOlayi`, `dostOlayi`) -------------------
  // Pencere değil (20 Kas 2026): yeni oyunda Bilge Baykuş gökten çocuğun yanına iner ve vadiyi anlatır; kalp
  // eşiğindeki Pıtırcık çocuğa yürür ve konuşur. İkisi de oyun durgun değilken (pencere, soru, başka sahne, balık
  // yok) ve çocuk çiftlikteyken başlar; o ana kadar bekler.
  useEffect(() => {
    const acilis0 = performance.now();
    const t = setInterval(() => {
      const d = durumRef.current, s = sahneRef.current;
      if (!s || modalRef.current || ayarPaneliAcik() || soruRef.current || gosteriRef.current || balikRef.current || document.hidden || !s.olayAlanindaMi("ciftlik")) return;
      // Süreli bir işin ortasına girmez: şenlik oyunu, tarla/hayvan/maden sorusu, elma tablası, dev ürün çekme, olta,
      // ağaç hasat gösterisi sürerken bekler.
      if (senlikRef.current || madenSoruRef.current || tablaRef.current || cekRef.current || oltaRef.current || s.hasatSuruyorMu()) return;
      const izgara = ciftlikIzgarasi((x, z) => s.gecilir(x + 0.5, z + 0.5));
      const cocuk = { x: s.oyuncuX, z: s.oyuncuZ };
      // 📖 Açılış: yalnız gerçekten yeni oyunda, bir kez; oyun açıldıktan biraz sonra.
      if (performance.now() - acilis0 > 1800 && acilisGerekli(d) && sahneGor(d, "acilis")) {
        if (olayOynat(acilisOlayi(cocuk, izgara, acilisYerleri(), d.binalar))) kaydet();
        else d.gorulenSahne = d.gorulenSahne.filter((x) => x !== "acilis");
        return;
      }
      // 💞 Dostluk: kalp bildiriminden 1,6 sn, önceki dostluk sahnesinden 8 sn sonra; Pıtırcığı çiftlikte görünür
      // olan ilk bekleyen sahne. Sahne başlayınca görüldü yazılır (başlamazsa sonra yine denenir).
      const simdi = performance.now();
      if (simdi - dostKalpRef.current < 1600 || simdi - dostBittiRef.current < 8000) return;
      for (const q of bekleyenDostSahneleri(d)) {
        const p = s.pitirKonumu(q.id);
        if (!p) continue;
        const olay = dostOlayi(q.id, q.esik, { pitir: p, cocuk, izgara, gorunmez: (x, z) => s.olayNoktasiGorunmez(x, z, 1.1, 0.6, "ciftlik"), isAlani: (x, z) => haritadaMi(x, z) && isAlaniMi(d, x, z) });
        if (olayOynat(olay, () => { dostBittiRef.current = performance.now(); })) { sahneGor(d, dostSahneKimligi(q.id, q.esik)); kaydet(); }
        return;
      }
    }, 300);
    return () => clearInterval(t);
  }, [kaydet, olayOynat]);

  // ---- 💬 bir kişinin kısa sözü: üstteki bildirim yerine ara sahnenin KONUŞMA BANDINDA ------------------
  // Kullanıcı (veli, 20 Kas 2026): "Sohbet et gibisinden bir şey yazıyorsun, bilgilendirici mesaj gibi bir şey
  // bırakıyor. O da sohbete girsin." Komşunun, bina sahibinin, oduncunun sözü bantta görünür (konuşanın simgesi
  // ve adı, kelimeye dokunulan metin, varsa hediyesi). Tek replik: YALNIZ ✓ düğmesi kapatır (boş yere dokunuş
  // yutulur; ara sahnedeki gibi açıldıktan sonraki ilk `OLAY_TAZE_SN` içindeki basış da sayılmaz: söz okunmadan
  // kapanmasın). Bant açıkken sinema yuvası doludur: çocuk yürümez, soru açılmaz; kamera yerinde kalır.
  // Bilgi veren SİSTEM bildirimleri (ödül, uyarı) bildirim olarak kalır. Yuva doluysa söz bildirime düşer.
  // `kisi`: konuşanın sahnedeki kimliği (köylü, komşu `k_<id>`, iç mekân sahibi, "muzeci", "orman_baykus"); dünyada
  // ve çocuğun yakınında görünüyorsa başında ifade balonu belirir (hediye varsa 🎁, yoksa 💬).
  // `kapaninca`: bant ✓ ile kapanıp sinema yuvası boşaldıktan SONRA çağrılır (`gosteriBitir` → `sonra`); bant
  // açılamazsa çağrılmaz (çağıran `false` dönüşüne göre kendisi sürer).
  const kisiKonusur = useCallback((r: Omit<BantReplik, "sira" | "toplam">, kisi?: string, kapaninca?: () => void): boolean => {
    let kapandi = false, t = 0;
    const s0 = sahneRef.current;
    const ok = sinemaBaslat({
      kare: (dt) => { t += dt; },
      odak: () => null,
      bitti: () => kapandi,
      dokun: () => { if (t >= OLAY_TAZE_SN) kapandi = true; },
      bitir: () => { setOlayBant(null); if (kisi) s0?.ifadeGoster(null); },
      sonra: () => { kapaninca?.(); },
      bilgi: () => ({ adim: kapandi ? 1 : 0, toplam: 1 }),
      dondur: true,
    });
    if (!ok) {
      bildir(r.simge, `${adi(r, lang)}: ${cdil(r.metin, r.metinEn, lang)}${r.hediye ? ` (+${cdil(r.hediye, r.hediyeEn ?? r.hediye, lang)})` : ""}`);
      return false;
    }
    setOlayBant({ replik: { ...r, sira: 1, toplam: 1 }, tek: true });
    if (kisi) s0?.ifadeGoster(kisi, r.hediye ? "🎁" : "💬", true);
    return true;
  }, [bildir, lang, sinemaBaslat]);
  kisiKonusurRef.current = kisiKonusur;

  const eylemYap = useCallback((h: Hedef | null) => {
    const s = sahneRef.current;
    // 🎚️ Ayar paneli açıkken hiçbir yol (düğme, ikinci parmak, tuş) tarla işi yapmaz, kayda yazmaz.
    if (!s || modalRef.current || ayarPaneliAcik() || soruRef.current || gosteriRef.current || balikRef.current) return;
    // 🌑 Köy geçişi (kararma adımı ya da içeri yürüyüş) sürerken iş yapılmaz.
    if (s.gecisSuruyor) return;
    // 🛗 Asansör inişi sürerken (tur 65) eylem düğmesi çalışmaz: kat geçişi bir kez, iniş bitince.
    if (s.girdiKilit) return;
    // Olta atılmışsa düğme ÇEK'tir (önünde ne olursa olsun).
    if (oltaRef.current) { oltaCek(true); tazele(); return; }
    if (!h) return;
    // ⛄ Top taşırken BAŞKA bir iş yapılırsa (kapı, dükkân, tarla, hayvan…) top olduğu yerde bırakılır: serbest kalır,
    // boyunu korur, ok yeniden ona döner (bağımsız denetim, 21 Kas 2026).
    { const ks = kardanOyunu(); if (ks && h.tur !== "kardan" && kardanBirak(ks)) kardanCiz(ks); }
    // 💪 Dev ürün az önce çıktı: hızlı basan çocuğun fazladan basışları tarla işi yapmasın.
    if (h.tur === "kare" && performance.now() - cekBittiRef.current < CEK_SOGUMA_MS) return;
    const d = durumRef.current;
    const once = seviyeOf(d.xp);
    sesiAc();
    const kx = (x: number) => x + 0.5;
    /** 👆 Tur 75: bu hedefin işi BİTTİ (artçı basış süresi buradan sayılır, `_ciftlikArtci.ts`). */
    const bitti = () => { isBittiRef.current = { t: performance.now(), anahtar: hedefAnahtari(h), tarla: tarlaIsiMi(h) }; };
    switch (h.tur) {
      case "kare": {
        const { x, z } = h;
        const e = kareEylemi(d, x, z, seciliRef.current, fiskiyeRef.current, cimenRef.current);
        if (e !== "bekle" && e !== null) s.yuzunuDondur(kx(x), kx(z));
        // Geniş alet (altın çapa / büyük kova) önündeki + iki yanındaki kareye işler.
        const kareler = (genis: boolean | number) => aletKareleri(x, z, Math.sin(s.yon), Math.cos(s.yon), genis);
        if (e === "capala") {
          if (!enerjiIste("capala", kx(x), kx(z))) break;
          let n = 0;
          for (const [ax, az] of kareler(capaEni(d))) if (capala(d, ax, az)) { n++; s.parcacik("toprak", kx(ax), ZEMIN_Y + 0.1, kx(az), 7); }
          if (n) { s.eylemOynat("capa"); SES.capa(); bitti(); }
        } else if (e === "fiskiye" && fiskiyeKur(d, x, z)) {
          s.eylemOynat("kese"); SES.ek(); s.parcacik("su", kx(x), ZEMIN_Y + 0.6, kx(z), 12); bitti();
          ucur(kx(x), ZEMIN_Y + 1.3, kx(z), m2(M2.fiskiyeSular, lang));
          if ((d.esya.fiskiye ?? 0) <= 0) { fiskiyeRef.current = false; setSeciliTohum(seciliRef.current); }
        } else if (e === "fiskiyeVar") {
          ucur(kx(x), ZEMIN_Y + 1.3, kx(z), m2(M2.fiskiyeVar, lang));
        } else if (e === "cimen" && cimenEk(d, x, z)) {
          s.eylemOynat("kese"); SES.ek(); s.parcacik("yaprak", kx(x), ZEMIN_Y + 0.3, kx(z), 10); bitti();
        } else if (e === "tarlaDolu") {
          // Tur 65: ilk basışta da (yazıyla birlikte) düğmedeki tarla sayısı sallanır: neyle ilgili olduğu belli olsun.
          uyar("tarlaDolu", () => { ucur(kx(x), ZEMIN_Y + 1.3, kx(z), m2(M2.tarlaDolu, lang)); eksikSalla("tarla"); }, "tarla");
        } else if (e === "ek" && seciliRef.current && ek(d, x, z, seciliRef.current)) {
          s.eylemOynat("kese"); SES.ek(); s.parcacik("tohum", kx(x), ZEMIN_Y + 0.2, kx(z), 6); bitti();
          const kalan = d.tohum[seciliRef.current] ?? 0;
          if (kalan <= 0) {
            const baska = EKIN_SIRASI.find((t) => (d.tohum[t] ?? 0) > 0) ?? null;
            setSeciliTohum(baska);
          }
        } else if (e === "sula") {
          if (!enerjiIste("sula", kx(x), kx(z))) break;
          let n = 0;
          for (const [ax, az] of kareler(kovaEni(d))) if (sula(d, ax, az)) { n++; s.parcacik("su", kx(ax), ZEMIN_Y + 0.9, kx(az), 8); s.sulamaIzi(ax, az); }
          if (n) { s.eylemOynat("kova"); SES.sula(); bitti(); }
        } else if (e === "hasat") {
          // 🧺 Kartlı ekin: ses bitmeden toplanmaz (kazara cevap koruması); toplanınca cevap sayılır.
          const hq = madenSoruRef.current;
          const hi = hq?.tarla && !hq.bitti ? hq.tarla.findIndex((c) => c.x === x && c.z === z) : -1;
          if (hi >= 0 && !hq!.acik) { SES.pitir(); ucur(kx(x), ZEMIN_Y + 1.6, kx(z), m2(M2.onceDinle, lang)); break; }
          const r = hasatEt(d, x, z);
          if (r) hasatSayRef.current += 1;
          if (r) { sonIsRef.current = "tarla"; bitti(); }
          if (r && hi >= 0) hasatCevapla(hi, r.urun, x, z);
          if (r) {
            s.eylemOynat("sepet");
            const t = EKINLER[r.urun];
            s.parcacik("yaprak", kx(x), ZEMIN_Y + 0.5, kx(z), 8);
            s.hasatPop(r.urun, x, z);
            if (r.bitti) setTimeout(() => ucur(kx(x), ZEMIN_Y + 0.9, kx(z), m2(M2.bitkiYoruldu, lang)), 450);
            if (r.sans) { ucur(kx(x), ZEMIN_Y + 1.7, kx(z), `🍀 +1 ${t.ikon}`, "#9be15d"); odulDunya(kx(x), ZEMIN_Y + 0.9, kx(z), t.ikon, "sepet", 1); }
            if (r.parilti) {
              // 💪 Parıltılı ekin DEV büyür ve topraktan çekilir (soru değil — bkz. `DevCek`).
              s.dinamikYenile(d);
              cekBaslat(r.urun, x, z);
            } else {
              const now = performance.now();
              const seri = hasatSeriRef.current;
              seri.n = now - seri.t < 1500 ? seri.n + 1 : 0;
              seri.t = now;
              sfx("topla", { seri: seri.n });
              ucur(kx(x), ZEMIN_Y + 1.3, kx(z), `+1 ${t.ikon}`);
              odulDunya(kx(x), ZEMIN_Y + 0.6, kx(z), t.ikon, "sepet", 1);
              mutluZipla(2.6);
              kelimeSoyle(t.ikon);
            }
          }
        } else if (e === "bekle") {
          uyar("bekle", () => ucur(kx(x), ZEMIN_Y + 1.1, kx(z), m2(M2.yarinBuyur, lang)));
        } else if (e === "tohumYok") {
          // ⚠️ BİR KEZ söylenir (kullanıcı: *"tohum yoksa 'tohum yok' deyip duruyor"*): sonraki basışlarda yazı yok,
          // 0 yazan tohum düğmesi sallanır; üçüncü takılışta ok dükkânı gösterir (`uyar`).
          uyar("tohumYok", () => { bildir("🛒", m2(M2.tohumBitti, lang)); setTepsi(true); }, "tohum");
        } else if (e === "kovaBos") {
          uyar("kovaBos", () => bildir("🪣", m2(M2.kovaBos, lang)), "kova");
        }
        s.dinamikYenile(d);
        break;
      }
      // ⚠️ EV 3B BİR ODA (kullanıcı: "evin içi iki boyutlu, çok kötü"): kapıdan girince
      // karakter odaya geçer; yatak, hediye, takvim, kupa rafı, kitaplık, mutfak, süsler
      // içeride 3B eşya — düğme önündeki eşyaya göre çalışır (`_ciftlikEv.ts`).
      case "kapi":
        SES.kapi();
        s.eveGir(d, bitenBolum(d), hediyeVarMi(d));
        if (sayacAl(d, "evGiris") === 0) bildir("🏠", m2(M2.evHosgeldin, lang));
        d.sayac.evGiris = (d.sayac.evGiris ?? 0) + 1;
        break;
      case "hazine": {
        const y = kesifRef.current?.yerler[KESIF_SAYI];
        if (!y) break;
        s.yuzunuDondur(y.x + 0.5, y.z + 0.5);
        if (!enerjiIste("kazi", y.x + 0.5, y.z + 0.5)) break;
        const r = hazineKaz(d);
        if (!r) break;
        s.eylemOynat("capa"); SES.capa();
        sfx("kutlama");
        s.sars(0.55);
        s.parcacik("toprak", y.x + 0.5, ZEMIN_Y + 0.3, y.z + 0.5, 24);
        s.parcacik("altin", y.x + 0.5, ZEMIN_Y + 0.8, y.z + 0.5, 14);
        if (r.tohum) {
          odulDunya(y.x + 0.5, ZEMIN_Y + 0.7, y.z + 0.5, EKINLER[r.tohum].ikon, "tohum", r.adet);
          ucur(y.x + 0.5, ZEMIN_Y + 1.7, y.z + 0.5, m2(M2.hazineTohum(r.adet, EKINLER[r.tohum].ikon), lang), "#ffd84a");
        } else {
          odulDunya(y.x + 0.5, ZEMIN_Y + 0.7, y.z + 0.5, "🪙", "altin", paraSayisi(r.altin));
          ucur(y.x + 0.5, ZEMIN_Y + 1.7, y.z + 0.5, m2(M2.hazineAltin(r.altin), lang), "#ffd84a");
        }
        kesifHazirla();
        break;
      }
      case "yayla": {
        if (yaylaBugunMu(d) || !yaylaAcikMi(d, seviyeOf(d.xp))) { SES.hayir(); break; }
        const yol = yolUret(d.gun);
        yaylaRef.current = { yol, kapiAcik: false, dogru: false, soruldu: false };
        yolRef.current = null;
        s.yaylayaCik(yol, suruOf(d).map((x) => x.id));
        SES.koyun(); SES.kapi();
        bildir("⛰️", m2(M2.yaylaYol(yol.engeller.map((e) => `${YOL_ENGELLERI[e.tur].ikon} ${adi(YOL_ENGELLERI[e.tur], lang)}`).join(" · ")), lang));
        // Sürünün huyları (çocuk koyunlarını tanımaya başlasın): 🐢 geride · 🤸 kaçar · 🌼 çiçekte durur.
        bildir("🐑", m2(M2.suruHuy(suruOf(d).map((x) => HUYLAR[huyOf(x.id)].ikon).join(" ")), lang));
        setTimeout(() => bildir(YOL_ENGELLERI[yol.engeller[0].tur].ikon, cdil(YOL_ENGELLERI[yol.engeller[0].tur].ipucu, YOL_ENGELLERI[yol.engeller[0].tur].ipucuEn, lang)), 1600);
        break;
      }
      case "yaylaDon": { s.yayladanDon(); yaylaRef.current = null; SES.kapi(); break; }
      case "orman": {
        if (!acilisVarMi(d.koySepet, "orman")) {
          uyar("ormanKapali", () => bildir("🧺", m2(M2.ormanKapali, lang)));
          break;
        }
        const o = ormanUret(d.gun, getAge());
        ormanRef.current = o;
        const od = ormanBugun(d.orman, d.gun);
        yolRef.current = null;
        s.ormanaGir(o, new Set(od.toplanan), od.gorulen, od.kacis, acilisVarMi(d.koySepet, "derin"));
        SES.kapi();
        bildir("🌲", m2(M2.ormanGiris, lang));
        if (!baykusBugunMu(d)) setTimeout(() => bildir("🦉", m2(M2.baykusBekliyor, lang)), 1800);
        break;
      }
      case "baykus": {
        if (baykusBugunMu(d)) { SES.hayir(); break; }
        if (!soruBaslat("baykus", {})) {
          // Soru havuzu boş (az kart görülmüş): baykuş yine tanışır, adını söyler.
          const r = baykusOdul(d, "sorusuz");
          if (r) {
            const bx = ORMAN.x0 + BAYKUS_AGACI.x + 1, bz = ORMAN.z0 + BAYKUS_AGACI.z + 2.3;
            odulDunya(bx, ZEMIN_Y + 2.2, bz, "🪙", "altin", paraSayisi(r.altin));
            const bk = KONUSANLAR.baykus;
            kisiKonusur({ simge: bk.ikon, ad: bk.ad, adEn: bk.adEn, metin: M2.baykusSelam.tr, metinEn: M2.baykusSelam.en, hediye: `${r.altin} 🪙` }, "orman_baykus");
            kelimeSoyle("🦉");
          }
        }
        break;
      }
      case "derin": {
        if (!acilisVarMi(d.koySepet, "derin")) {
          uyar("derinKapali", () => bildir("🧺", m2(M2.derinKapali, lang)));
          break;
        }
        derineGir();
        break;
      }
      case "ormanBak": break;
      case "tuccar": setModal({ tur: "tuccar" }); SES.kapi(); break;
      case "denizanasi": {
        const r = denizanasiIzle(d);
        if (!r) break;
        sfx("kutlama");
        s.parcacik("parilti", s.oyuncuX + 1.5, ZEMIN_Y + 0.8, s.oyuncuZ, 30);
        odulDunya(s.oyuncuX + 1, ZEMIN_Y + 1, s.oyuncuZ, "🪙", "altin", paraSayisi(r.altin));
        bildir("🪼", m2(M2.denizanasi(r.altin, !!r.yeni), lang));
        setTimeout(() => kelimeSoyle("🪼"), 700);
        break;
      }
      case "dalis": {
        if (!d.esya.maske) { uyar("maske", () => bildir("🤿", m2(M2.maskeDukkanda(MASKE_SEVIYE), lang))); break; }
        const c = resifCanlilari(d.gun);
        mercanRef.current = c;
        yolRef.current = null;
        s.mercanaGir(d.mercan, c);
        sfx("hopla");
        bildir("🪸", m2(d.mercan.koy ? M2.mercanKoy : M2.mercanIlk, lang));
        break;
      }
      case "tasBahce": {
        // 🦉 Bugünün iki yeni odası bitti: kapı yarın açılır (baykuşun söylediği havayı bir daha hatırlatır).
        if (bahceBugunBittiMi(d.bulmaca, d.gun)) { SES.hayir(); bildir("🦉", m2(M2.bahceYarin, lang)); break; }
        const no = girisOdasi(d.bulmaca);
        bulmacaBaslat(no);
        SES.kapi();
        bildir("🪨", m2(no === 0 ? M2.tasBahceIlk : M2.tasBahceOda(no + 1), lang));
        if (no === 0) setTimeout(() => bildir("↺", m2(M2.tasSikisti, lang)), 2200);
        break;
      }
      case "fener": {
        // 🔦 Işık: konideki gölgeciklere değer; hazırlananın atılışı iptal olur, yeterince ışık dost eder.
        const now = performance.now();
        if (now < fenerHazirRef.current) break;
        const f = d.esya["atolye:fener2"] ? FENER.guclu : FENER.normal;
        fenerHazirRef.current = now + f.bekleme * 1000;
        tone(990, 0.09, "triangle", 0, 0.05); tone(1480, 0.12, "sine", 0.05, 0.035);
        for (const r of s.fenerTut(f)) {
          if (r.sonuc !== "dost") { ucur(r.x, ZEMIN_Y + 1.3, r.z, "✨"); continue; }
          const once = seviyeOf(d.xp);
          const o = golgeDostEt(d, r.buyuk);
          odulDunya(r.x, ZEMIN_Y + 0.8, r.z, "✨", "maden", o.toz);
          ucur(r.x, ZEMIN_Y + 1.6, r.z, m2(r.buyuk ? M2.buyukGolgeDost : M2.golgeDost, lang), "#ffd84a");
          // 🕊️ ELİF BA: gölgecik güvercin olup uçar.
          playSfx("dove");
          if (r.buyuk) sfx("kutlama");
          if (o.altin) bildir("🌟", m2(M2.buyukGolgeAltin(o.altin), lang));
          sonrasi(once);
        }
        break;
      }
      case "pinar": {
        if (pinarBugunMu(d)) { SES.hayir(); break; }
        if (!soruBaslat("pinar", {})) {
          const toz = pinarOdul(d, "sorusuz");
          if (toz) {
            const px = KORU.x0 + KORU_PINAR.x + 0.5, pz = KORU.z0 + KORU_PINAR.z;
            odulDunya(px, ZEMIN_Y + 0.8, pz, "✨", "maden", toz);
            s.parcacik("parilti", px, ZEMIN_Y + 0.6, pz, 20);
            bildir("✨", m2(M2.pinar(toz), lang));
          }
        }
        break;
      }
      case "cek": cekBas(); break;
      case "hopla": {
        // 🦘 Pilot: yerdeyken zıpla (havada ikinci zıplama yok — gölge "nereye ineceğim"i söyler).
        const zp = zipRef.current;
        if (zp.y > 0.001 || zp.vy > 0) break;
        zp.vy = ZIPLA_HIZ; zp.hop = true;
        sfx("hopla");
        break;
      }
      case "zipla": {
        const st = senlikRef.current;
        if (st?.tur !== "cuval") break;
        const simdi = performance.now();
        const adim = cuvalAdim((simdi - st.sonZipla) / 1000);
        st.sonZipla = simdi;
        st.hedefX = Math.min(PARKUR.bit + 0.4, Math.max(st.hedefX, s.oyuncuX) + adim);
        mutluZipla(adim > 1 ? 3.6 : 2.2);
        tone(adim > 1 ? 660 : 440, 0.07, "triangle", 0, 0.07);
        if (adim > 1) s.parcacik("toprak", s.oyuncuX, ZEMIN_Y + 0.1, s.oyuncuZ, 5);
        break;
      }
      case "kardan": {
        // ⛄ Yuvarla: top yapışır (çocuk topa döner, top önünde yuvarlanır). Koy: kaideye konur. Gri işte hiçbir şey olmaz.
        const st = kardanOyunu();
        if (!st) break;
        // ⛄ Kışın serbest toplarda "Yuvarla" bir kip açmaz (yalnız top yapışır). Kardan adamın ilk topunda gösteri
        // gerekiyorsa önce bir dost gösterir (çocuk sonra yeniden basar).
        if (st.mod === "serbest" && h.h.tur === "yuvarla" && kardanKaidede(st) === 0 && kardanGosteriGerekli(durumRef.current)
          && kardanGosteriRef.current?.(st, () => bildir("⛄", m2(M2.kardanBasla, lang)))) break;
        const r = kardanEylem(st, h.h);
        if (r?.tur === "yapisti") {
          const t = st.toplar[r.i];
          s.yuzunuDondur(t.x, t.z);
          tone(520, 0.08, "sine", 0, 0.07); tone(780, 0.08, "sine", 0.07, 0.06);
          s.parcacik("parilti", t.x, ZEMIN_Y + t.r * 2, t.z, 8);
          kardanCiz(st);
        } else if (r) kardanKondu(st, r);
        break;
      }
      case "tezgah": senlikBaslat(h.i); break;
      case "kurt": {
        const kp = s.kurtKonumu();
        if (kp) s.yuzunuDondur(kp.x, kp.z);
        if (kurtOturur(d)) {
          if (kurtSev(d)) {
            sfx("kutlama"); mutluZipla(4);
            if (kp) s.parcacik("konfeti", kp.x, ZEMIN_Y + 1.2, kp.z, 36);
            bildir("🐺", m2(M2.kurtDost, lang));
            s.kurtAyarla(false, false, true);
          }
          break;
        }
        if (kurtYemVerebilirMi(d)) {
          kurtYemVer(d);
          s.kurtKac(true); sfx("topla");
          if (kp) s.kalpUcur(kp.x, ZEMIN_Y + 1.1, kp.z);
          const n = d.coban.kurtYem;
          bildir("🍞", m2(n >= KURT_EHLI_YEM ? M2.kurtYedi : M2.kurtYemSay(n, KURT_EHLI_YEM), lang));
          break;
        }
        const r = kurtKov(d);
        if (r) {
          s.kurtKac(r === "gitti"); SES.hav(); sfx("patlat");
          if (kp) s.parcacik("parilti", kp.x, ZEMIN_Y + 1, kp.z, 18);
          if (r === "gitti") bildir("🐺", m2(M2.kurtGitti, lang));
          else ucur(kp?.x ?? s.oyuncuX, ZEMIN_Y + 1.6, kp?.z ?? s.oyuncuZ, m2(M2.kurtKacti(d.coban.kurtKovma), lang));
        }
        break;
      }
      case "muzeMasa": setModal({ tur: "muze" }); break;
      case "koyKutuk": {
        const k = KOY_KUTUKLERI[h.i], wx = KOY.x0 + k.x + 0.5, wz = KOY.z0 + k.z + 0.5;
        s.yuzunuDondur(wx, wz);
        const ke = kutukEngel(d, h.i);
        if (ke === "yok") break;
        if (ke === "balta") { uyar("kutukBalta", () => ucur(wx, ZEMIN_Y + 1.9, wz, m2(M2.buyukKutuk, lang))); break; }
        // Enerji kütük başına BİR kez, ilk vuruşta harcanır.
        if (kutukInenVurus(d, h.i) === 0 && !enerjiIste("agac", wx, wz)) break;
        const v = kutukVur(d, h.i);
        if (!v) break;
        s.eylemOynat("capa"); SES.kaz();
        s.parcacik("toz", wx, ZEMIN_Y + 0.6, wz, k.buyuk ? 12 : 7);
        if (!v.bitti) { ucur(wx, ZEMIN_Y + 1.5, wz, `🪓 ${v.kalan}`, "#ffe9c4"); kaydet(); break; }
        sfx("topla"); bitti();
        s.parcacik("toz", wx, ZEMIN_Y + 0.5, wz, 16);
        ucur(wx, ZEMIN_Y + 1.6, wz, `+${v.odun} 🪵`, "#ffd9a0");
        s.koyGuncelle(kesilenKutukler(d), d.onarim, d.koyGezi.sandik);
        kaydet(); tazele();
        break;
      }
      case "ciftlikAgac": {
        // 🌳 Çiftlik ağacı: fidan az vuruşla az odun, büyük ağaç çok vuruşla çok odun; dört günde yeniden büyür.
        const a = harita.agaclar[h.i], wx = a.x + 0.5, wz = a.z + 0.5;
        s.yuzunuDondur(wx, wz);
        if (ciftlikAgacInenVurus(d, h.i) === 0 && !enerjiIste("agac", wx, wz)) break;
        const v = ciftlikAgacVur(d, harita, h.i);
        if (!v) break;
        s.eylemOynat("capa"); SES.kaz();
        s.parcacik("yaprak", wx, ZEMIN_Y + 2.4, wz, 6);
        s.parcacik("toz", wx, ZEMIN_Y + 0.6, wz, 6);
        if (!v.bitti) { ucur(wx, ZEMIN_Y + 1.5, wz, `🪓 ${v.kalan}`, "#ffe9c4"); kaydet(); break; }
        sfx("topla"); SES.insa(); bitti();
        s.ciftlikAgacAyarla(kesikCiftlikAgaclari(d));
        s.parcacik("yaprak", wx, ZEMIN_Y + 2.2, wz, 26);
        s.parcacik("toz", wx, ZEMIN_Y + 0.5, wz, 18);
        ucur(wx, ZEMIN_Y + 1.8, wz, `+${v.odun} 🪵`, "#ffd9a0");
        kaydet(); tazele();
        break;
      }
      case "koyAgac": {
        // 🌳 Ağaç: kütükten çok odun, çok vuruş; kesilince üç gün sonra yeniden büyür.
        const k = KOY_AGACLARI[h.i], wx = KOY.x0 + k.x + 0.5, wz = KOY.z0 + k.z + 0.5;
        s.yuzunuDondur(wx, wz);
        if (agacInenVurus(d, h.i) === 0 && !enerjiIste("agac", wx, wz)) break;
        const v = agacVur(d, h.i);
        if (!v) break;
        s.eylemOynat("capa"); SES.kaz();
        s.parcacik("yaprak", wx, ZEMIN_Y + 2.6, wz, 6);
        s.parcacik("toz", wx, ZEMIN_Y + 0.6, wz, 6);
        if (!v.bitti) { ucur(wx, ZEMIN_Y + 1.5, wz, `🪓 ${v.kalan}`, "#ffe9c4"); kaydet(); break; }
        sfx("topla"); SES.insa(); bitti();
        s.parcacik("yaprak", wx, ZEMIN_Y + 2.4, wz, 26);
        s.parcacik("toz", wx, ZEMIN_Y + 0.5, wz, 18);
        ucur(wx, ZEMIN_Y + 1.8, wz, `+${v.odun} 🪵`, "#ffd9a0");
        bildir("🌳", m2(M2.agacDevrildi(v.odun), lang));
        kaydet(); tazele();
        break;
      }
      case "koyAnit": SES.pitir(); setModal({ tur: "onarim" }); break;
      case "koyKomsu": {
        const k = KOMSULAR[h.id];
        // Komşu yakındaysa ona, değilse evinin kapısına döner.
        const kk = komsuKonumu(h.id, s.koyZamani), yakinda = Math.hypot(KOY.x0 + kk.x - s.oyuncuX, KOY.z0 + kk.z - s.oyuncuZ) < 2.2;
        if (yakinda) s.yuzunuDondur(KOY.x0 + kk.x, KOY.z0 + kk.z); else s.yuzunuDondur(KOY.x0 + (k.ev.x0 + k.ev.x1 + 1) / 2, KOY.z0 + k.ev.z1 + 0.5);
        const z = komsuZiyaret(d, h.id);
        SES.kapi();
        if (z.hediye) { sfx("topla"); mutluZipla(2.4); }
        kisiKonusur({ simge: k.ikon, ad: k.ad, adEn: k.adEn, metin: z.soz, metinEn: z.sozEn, ...(z.hediye ? { hediye: k.hediye, hediyeEn: k.hediyeEn } : {}) }, `k_${h.id}`);
        kaydet(); tazele();
        break;
      }
      case "hamamSoyun": {
        s.hamamAdimAyarla(1);
        SES.kapi(); sfx("topla");
        ucur(s.oyuncuX, ZEMIN_Y + 2, s.oyuncuZ, m2(M2.hazirsin, lang), "#ffe9c4");
        bildir("🚿", cdil(HAMAM_YONERGE[1], HAMAM_YONERGE_EN[1], lang));
        break;
      }
      case "hamamDus": {
        s.hamamAdimAyarla(2);
        SES.sula(); sfx("topla");
        s.parcacik("su", s.oyuncuX, ZEMIN_Y + 1.6, s.oyuncuZ, 26);
        bildir("♨️", cdil(HAMAM_YONERGE[2], HAMAM_YONERGE_EN[2], lang));
        break;
      }
      case "koyHamam": {
        // ♨️ Enerjiyi dolduran TEK yer; geç ve pahalı açılır (dükkân → Gelişim).
        if (!hamamVarMi(d)) { uyar("hamamKapali", () => bildir("🔒", m2(M2.hamamKapali(HAMAM_SEVIYE, HAMAM_FIYAT), lang))); break; }
        if (hamamBugunKullanildiMi(d)) { SES.pitir(); bildir("♨️", m2(M2.hamamYarin, lang)); break; }
        // İçeri girilir: soyunma kabini → duş → havuz (sıra `_ciftlikHamam.ts`).
        SES.kapi(); yolRef.current = null;
        hamamSureRef.current = 0;
        s.hamamaGir();
        bildir("♨️", cdil(HAMAM_YONERGE[0], HAMAM_YONERGE_EN[0], lang));
        break;
      }
      case "binaKapi": {
        // 🚪 Çiftlik binasına gir: oda adı kısa bir an görünür (içeride kişi yok).
        const o = BINA_ODALARI[h.id];
        SES.kapi(); yolRef.current = null;
        s.binaOdasinaGir(h.id);
        bildir(o.ikon, cdil(o.ad, o.adEn, lang));
        break;
      }
      case "binaEsya": {
        // 🧑‍🔧 Odada eşya ALINMAZ, altın düşmez: tek kısa satır satıcıyı söyler (eşya satıcıdan alınınca odaya kendiliğinden konur).
        const b = binaEsyaOdadaBas(h.bina, h.id);
        if (!b) break;
        SES.pitir();
        bildir(b.ikon, cdil(b.metin, b.metinEn, lang));
        break;
      }
      case "koyKapi": {
        // 🚪 Köy binasına gir: içeride sahibi karşılar.
        const im = IC_MEKANLAR[h.id];
        SES.kapi(); yolRef.current = null;
        s.icMekanaGir(h.id);
        kisiKonusur({ simge: im.ikon, ad: KISILER[im.kisi].ad, adEn: KISILER[im.kisi].adEn, metin: im.selam, metinEn: im.selamEn }, im.kisi);
        break;
      }
      case "icKisi": {
        const im = IC_MEKANLAR[h.id];
        s.yuzunuDondur(MUZE.x0 + im.kisiYeri.x, MUZE.z0 + im.kisiYeri.z);
        if (im.is === "komsu" && im.komsu) {
          const k = KOMSULAR[im.komsu], z = komsuZiyaret(d, im.komsu);
          SES.pitir();
          if (z.hediye) { sfx("topla"); mutluZipla(2.4); }
          kisiKonusur({ simge: k.ikon, ad: k.ad, adEn: k.adEn, metin: z.soz, metinEn: z.sozEn, ...(z.hediye ? { hediye: k.hediye, hediyeEn: k.hediyeEn } : {}) }, im.kisi);
          kaydet(); tazele();
        } else if (im.is === "oduncu") {
          const n = oduncuZiyaret(d);
          SES.pitir();
          if (n) { sfx("topla"); mutluZipla(2.4); }
          kisiKonusur({ simge: "🪓", ad: KISILER.oduncu.ad, adEn: KISILER.oduncu.adEn, metin: ODUNCU_SOZLERI[d.gun % ODUNCU_SOZLERI.length], metinEn: ODUNCU_SOZLERI_EN[d.gun % ODUNCU_SOZLERI_EN.length], ...(n ? { hediye: `${n} 🪵` } : {}) }, im.kisi);
          kaydet(); tazele();
        } else if (im.is === "demirci") { SES.pitir(); setModal({ tur: "dukkan", sekme: "atolye", satici: "demirci" }); }
        else if (im.is === "marangoz") { SES.pitir(); setModal({ tur: "dukkan", sekme: "ev", satici: "marangoz" }); }
        else if (im.is === "manav" || im.is === "asci") { SES.pitir(); setModal({ tur: "koyTicaret", id: im.is, sekme: koyDegeri(d, im.is).adet ? "sat" : "al" }); }
        break;
      }
      case "koyMuze": {
        SES.kapi(); yolRef.current = null;
        s.muzeyeGir(new Set(d.muze.bagis), MUZE_SALONLARI, muzeIkon);
        // 🧑‍🏫 Müzeci'nin karşılaması da öteki bina sahipleri gibi konuşma bandında (bildirim değil).
        {
          const sz = sayacAl(d, "muzeGiris") === 0 ? M2.muzeIlkSoz : M2.muzeYineSoz(d.muze.bagis.length);
          kisiKonusur({ simge: "🧑‍🏫", ad: MUZECI.ad, adEn: MUZECI.adEn, metin: sz.tr, metinEn: sz.en }, "muzeci");
        }
        d.sayac.muzeGiris = (d.sayac.muzeGiris ?? 0) + 1;
        break;
      }
      case "koySandik": {
        const sd = KOY_SANDIKLARI[h.i], wx = KOY.x0 + sd.x + 0.5, wz = KOY.z0 + sd.z + 0.5;
        s.yuzunuDondur(wx, wz);
        const once = seviyeOf(d.xp);
        const odul = koySandikAc(d, h.i);
        if (!odul) break;
        sfx("kutlama"); mutluZipla(3);
        s.parcacik("konfeti", wx, ZEMIN_Y + 1.4, wz, 30);
        s.koyGuncelle(kesilenKutukler(d), d.onarim, d.koyGezi.sandik);
        tarifSayfasi(m2(M2.sakliSandik, lang));
        bildir("🎁", m2(M2.sakliSandikOdul(`+${odul.altin} 🪙${odul.odun ? ` +${odul.odun} 🪵` : ""}${odul.tas ? ` +${odul.tas} 🪨` : ""} +${odul.yildiz} 🌟`, d.koyGezi.sandik.length, KOY_SANDIKLARI.length), lang));
        sonrasi(once); kaydet(); tazele();
        break;
      }
      case "devEngel": {
        // 🪨 Aletle kırılmaz: kısa uyarı (aynı uyarı üst üste yazılmaz; üçüncüde ok Marangoz'yı gösterir). Marangoz penceresi
        // bu engeli en üstte gösterir.
        const e = devEngelBul(h.id);
        if (!e) break;
        const o = devEngelOrtasi(e);
        s.yuzunuDondur(o.x, o.z);
        devEngelSonRef.current = e.id;
        s.parcacik("toz", s.oyuncuX + Math.sin(s.yon) * 0.8, ZEMIN_Y + 0.5, s.oyuncuZ + Math.cos(s.yon) * 0.8, 4);
        // 👷 Üstünde iş varsa: "usta çalışıyor" (ok yok; iş zaten verildi).
        if (devEngelIslenirMi(d, e.id)) { ucur(o.x, ZEMIN_Y + devEngelYuksek(e) + 0.3, o.z, yz(DEV_ENGEL_METIN.ustaCalisiyor)); break; }
        uyar("yabaniCiftci", () => ucur(o.x, ZEMIN_Y + devEngelYuksek(e) + 0.3, o.z, yz(DEV_ENGEL_METIN.ciftciyeGit)));
        break;
      }
      case "yabani": {
        const wx = h.x + 0.5, wz = h.z + 0.5;
        s.yuzunuDondur(wx, wz);
        const e = araziEngel(d, h.x, h.z);
        if (e === "yok") break;
        // 📏 Büyük kütük/kaya gümüş, dev olan altın alet ister (tur 61): yazı hangisinin lazım olduğunu söyler.
        const gk = araziGereken(d, h.x, h.z)?.kademe ?? 2;
        if (e) { uyar(e === "balta" ? "yabaniBalta" : "yabaniKazma", () => ucur(wx, ZEMIN_Y + 1.8, wz, m2(gk > 2 ? M2.ustAletLazim(e, gk as 3 | 4) : e === "balta" ? M2.baltaLazim : M2.kazmaLazim, lang))); break; }
        // 🍃 Ot aletsiz ve enerjisiz yolunur (hiçbir şey vermez); ötekiler ilk vuruşta "agac" işi kadar enerji ister.
        const yt = yabaniSimdi(d, h.x, h.z);
        if (yt && enerjiIsterMi(yt) && yabaniInenVurus(d, h.x, h.z) === 0 && !enerjiIste("agac", wx, wz)) break;
        const once = seviyeOf(d.xp);
        // 🪓 Birkaç vuruşta gider (ağaç gibi): kalan vuruş uçan sayıyla görünür.
        const v = araziVur(d, h.x, h.z);
        if (!v) break;
        if (!v.bitti) {
          s.eylemOynat("capa"); SES.kaz();
          s.parcacik(yt === "tas" || yt === "kaya" ? "toz" : "yaprak", wx, ZEMIN_Y + 0.5, wz, 6);
          ucur(wx, ZEMIN_Y + 1.5, wz, `${YABANI[yt ?? "cali"].ikon} ${v.kalan}`, "#ffe9c4");
          kaydet();
          break;
        }
        const sonuc = v.sonuc;
        if (!sonuc) break;
        s.eylemOynat("capa"); SES.kaz(); sfx("topla"); bitti();
        s.parcacik("toprak", wx, ZEMIN_Y + 0.5, wz, 12);
        ucur(wx, ZEMIN_Y + 1.6, wz, sonuc.odun ? `+${sonuc.odun} 🪵` : sonuc.tas ? `+${sonuc.tas} 🪨` : sonuc.saman ? `+${sonuc.saman} 🍃` : "✨", "#ffd9a0");
        s.dinamikYenile(d);
        sonrasi(once); kaydet(); tazele();
        break;
      }
      case "koyTezgah": {
        const t = KOY_TEZGAHLARI[h.id];
        s.yuzunuDondur(KOY.x0 + t.x + t.gen / 2, KOY.z0 + t.z + 0.5);
        // 🧑‍🔧 Her işin ayrı ustası: Demirci ve Madenci atölyeyi, Marangoz yapı işlerini açar.
        if (h.id === "demirci" || h.id === "madenci") { SES.pitir(); setModal({ tur: "dukkan", sekme: "atolye", satici: h.id }); break; }
        if (h.id === "marangoz") { SES.pitir(); setModal({ tur: "dukkan", sekme: "ev", satici: "marangoz" }); break; }
        if (h.id === "tohumcu") { SES.pitir(); setModal({ tur: "dukkan", sekme: "tohum", satici: "tohumcu" }); break; }
        // 🛒 Manav ve Aşçı: tek tuşla satış YOK; alışveriş penceresi açılır (tek tek sat ya da vitrinden al).
        SES.pitir();
        setModal({ tur: "koyTicaret", id: h.id as KoyAlici, sekme: koyDegeri(d, h.id as KoyAlici).adet ? "sat" : "al" });
        break;
      }
      case "koyMaden": {
        s.yuzunuDondur(KOY.x0 + KOY_MADEN.x0 + 1, KOY.z0 + KOY_MADEN.z + 0.5);
        if (!d.magara.acik) {
          const mx = KOY.x0 + KOY_MADEN.x0 + 1, mz = KOY.z0 + KOY_MADEN.z + 1.2;
          if (magaraAc(d, seviyeOf(d.xp))) {
            s.eylemOynat("capa"); SES.kaz(); sfx("kutlama");
            s.parcacik("toprak", mx, ZEMIN_Y + 0.9, mz, 30);
            bildir("⛏️", m2(M2.madenAcildi, lang));
            kaydet(); tazele();
          } else uyar("madenSeviye", () => ucur(mx, ZEMIN_Y + 2, mz, m2(M2.seviyedeAcilir(MAGARA_SEVIYE), lang)));
          break;
        }
        // 🛗 Önce MADEN ÖN SALONU (24 Kasım 2026): asansör, kuyu ağzı (1. kata in), çıkış.
        salonaGir("koy");
        break;
      }
      case "magara": {
        const k = katRef.current;
        if (!k) break;
        const c = k.hucreler[h.i];
        // 🛗 Ön salon: kuyu ağzı (merdiven) madene indirir, asansör düğme panelini açar; başka iş yok.
        if (onSalonMu(k)) {
          if (c.tur === "asansor") setModal({ tur: "asansor" });
          else if (c.tur === "merdiven") {
            const yk = kuyuAgzindanIn(d);
            if (!yk) break;
            katRef.current = yk; vurusRef.current = null; yolRef.current = null;
            madenKalpRef.current = null;               // salondan madene iniş = madene giriş: kalpler dolar
            s.magarayaGir(yk, d.magara.bocek, true);
            SES.merdiven();
            window.setTimeout(() => katCanavarRef.current(), 400);
            bildir(dinlenmeMi(yk.kat) ? "⛲" : "💎", m2(M2.madenKat(yk.kat), lang));
          }
          break;
        }
        const p = s.magaraDunya(h.i);
        s.yuzunuDondur(p.x, p.z);
        // 🧨 Madende soru: şık taşına vuruş = cevap (enerji istemez — cevap "😴" ile engellenmez).
        const ms = madenSoruRef.current;
        const sikN = ms && !ms.bitti ? ms.hucreler.indexOf(h.i) : -1;
        if (ms && sikN >= 0) {
          if (!ms.acik) { ucur(p.x, ZEMIN_Y + 1.7, p.z, m2(M2.onceDinle, lang)); break; }
          madenCevapla(sikN);
          break;
        }
        // Yıldızlı taşa İLK vuruş: yıldız patlar, soru madenin içinde kurulur.
        if (c.tur === "tas" && c.soru && !ms) {
          if (!enerjiIste("maden", p.x, p.z)) break;
          s.eylemOynat("capa"); SES.kaz(); s.magaraVur(h.i, false);
          madenSoruBaslat(h.i);
          break;
        }
        if (kirilirMi(c)) {
          // Vuruş = taş canı ÷ kazma gücü (`vurusSayisi`); her vuruş toz kaldırır.
          const v = vurusRef.current;
          // ⚡ Her vuruş enerji ister; ⛏️ Madenci gücü taşı bir vuruş erken kırar.
          if (!enerjiIste("maden", p.x, p.z)) break;
          const ilk = Math.max(1, vurusSayisi(c, d.magara.kazma, d.magara.kat ?? 1, d.oyunModu === "sakin") - (aktifGuc(d) === "madenci" ? 1 : 0));
          const kalan = (v && v.i === h.i ? v.kalan : ilk) - 1;
          s.eylemOynat("capa"); SES.kaz();
          // Çatlak her vuruşta büyür: çocuk taşın KIRILMAYA yaklaştığını görür.
          if (kalan > 0) { vurusRef.current = { i: h.i, kalan }; s.magaraVur(h.i, false); s.catlakGoster(h.i, 1 - kalan / ilk); break; }
          vurusRef.current = null;
          SES.kirildi();
          const r = hucreKir(d, h.i);
          katRef.current = gunceKat(d);
          s.magaraKur(katRef.current!, d.magara.bocek);
          s.magaraVur(h.i, true);
          if (r?.maden) madenOdulu(p.x, p.z, [r.maden]);
          // Yazı ödül topunun (ve "+1" yazısının) üstünde, top uçmaya başladıktan sonra: arkasında kalmasın.
          if (r?.merdiven) { setTimeout(() => ucur(p.x, ZEMIN_Y + 2.4, p.z, m2(M2.merdiven, lang), "#ffd84a"), 350); SES.bulundu(); }
          break;
        }
        if (c.tur === "merdiven") {
          // ⬇️ MERDİVEN KENDİLİĞİNDEN İNDİRMEZ (kullanıcı: *"kazarken merdiven çıkınca bir anda aşağı iniyoruz,
          // belki inmek istemiyorum"*): taşı kıran art arda basışın devamı merdivene denk geliyordu. İlk basış
          // yalnız SORAR; inmek için en az `MERDIVEN_ONAY_MS` sonra bir kez daha basılır.
          // 🕳️ Dipsiz Kuyu'nun son katı: merdiven çizilir ama aşağısı yok; HER basış bunu söyler (ikinci basış sessizdi).
          if (d.magara.kat === KUYU_SON) { SES.hayir(); bildir("🕳️", m2(M2.kuyuDibi, lang)); break; }
          const simdiM = performance.now(), mo = merdivenOnayRef.current;
          if (!mo || mo.kat !== d.magara.kat || mo.i !== h.i || simdiM - mo.t > MERDIVEN_ONAY_SURE_MS) {
            merdivenOnayRef.current = { kat: d.magara.kat ?? 0, i: h.i, t: simdiM };
            const mp = s.magaraDunya(h.i);
            SES.pitir(); ucur(mp.x, ZEMIN_Y + 1.6, mp.z, m2(M2.inmekIcin, lang), "#ffd84a");
            break;
          }
          if (simdiM - mo.t < MERDIVEN_ONAY_MS) break;
          // 🧨 Katta açık soru varken bu basış soruyu görünür kapatır, sonraki basış iner (`madenSorusuBekletir`).
          if (madenSorusuBekletir(p.x, p.z)) { merdivenOnayRef.current = { ...mo, t: simdiM }; break; }
          merdivenOnayRef.current = null;
          const yk = merdivenIn(d);
          if (!yk) { if (d.magara.kat === MAGARA_KAT && !d.magara.kalbi) { SES.hayir(); bildir("🕳️", m2(M2.dipsizKuyu, lang)); } break; }
          katRef.current = yk; vurusRef.current = null; yolRef.current = null;
          if (dinlenmeMi(yk.kat)) madenKalpRef.current = null;       // çeşme katı: kalpler dolar
          s.magarayaGir(yk, d.magara.bocek, true);
          SES.merdiven();
          window.setTimeout(() => katCanavarRef.current(), 400);
          const kat = d.magara.kat!;
          const bolge = bolgeOf(kat);
          bildir(kat === MAGARA_KAT ? "💖" : dinlenmeMi(kat) ? "⛲" : bolge.ikon, m2(kat === MAGARA_KAT ? M2.magaraDibi
            : kat === bolge.ilk ? M2.yeniBolge(bolge.ikon, adi(bolge, lang)) : sandikKatiMi(kat) ? M2.sandikKati(kat)
            : dinlenmeMi(kat) ? M2.dinlenmeKati(kat) : M2.katAd(kat, cdil(KAT_BICIM_AD[katBicimi(kat, d.gun)], KAT_BICIM_AD_EN[katBicimi(kat, d.gun)], lang)), lang));
          break;
        }
        // Asansörlü katta soru çıkmaz (sorulacak taş ve yaratık yok; bekçi `ciftlikMerdivenSoru.test.tsx`): soru denetimi gerekmez.
        if (c.tur === "asansor") { setModal({ tur: "asansor" }); break; }
        if (c.tur === "sandik") {
          const r = sandikAc(d);
          if (!r) { ucur(p.x, ZEMIN_Y + 1.6, p.z, m2(M2.sandikAcildi, lang)); break; }
          sfx("kutlama"); mutluZipla(3.5);
          s.parcacik("konfeti", p.x, ZEMIN_Y + 1.2, p.z, 30);
          ucur(p.x, ZEMIN_Y + 1.9, p.z, m2(M2.sandikHazine(r.altin), lang), "#ffd84a");
          odulDunya(p.x, ZEMIN_Y + 1, p.z, "🪙", "altin", paraSayisi(r.altin));
          madenOdulu(p.x, p.z, r.madenler);
          tarifSayfasi(m2(M2.hazineSandigi, lang));
          katRef.current = gunceKat(d); s.magaraKur(katRef.current!, d.magara.bocek);
          break;
        }
        if (c.tur === "cesme") {
          const hed = cesmeDokun(d);
          if (hed.length) {
            sfx("kutlama"); s.parcacik("su", p.x, ZEMIN_Y + 0.8, p.z, 20);
            ucur(p.x, ZEMIN_Y + 1.8, p.z, m2(M2.cesmeHediye, lang), "#7fe3ff");
            madenOdulu(p.x, p.z, hed);
          } else ucur(p.x, ZEMIN_Y + 1.6, p.z, m2(M2.cesmeYarin, lang));
          break;
        }
        if (c.tur === "kalbi" && kalbiDokun(d)) {
          yildizMeyvesiVer(d, "kalbi");
          sfx("kutlama"); mutluZipla(4);
          s.parcacik("konfeti", p.x, ZEMIN_Y + 1.5, p.z, 40);
          madenOdulu(p.x, p.z, ["mavi", "pembe", "sari", "beyaz"]);
          bildir("💖", m2(M2.kalbi, lang));
        }
        break;
      }
      case "yapi": {
        const y = yapiKonumu(d, h.i);
        const cx = y.x + 1, cz = y.z + 1;
        s.yuzunuDondur(cx, cz);
        const yapi = d.yapilar[String(h.i)];
        if (!yapi) break;
        if (yapi === "kuyu") {
          if (kovaDoldur(d)) {
            s.eylemOynat("kova"); SES.doldur();
            s.parcacik("su", cx, ZEMIN_Y + 0.8, cz, 14);
            ucur(cx, ZEMIN_Y + 2, cz, m2(M2.kovaDoldu, lang));
          } else ucur(cx, ZEMIN_Y + 2, cz, m2(M2.kovaZatenDolu, lang));
        } else if (yapi === "ambar") {
          // 🍃 Önce buğday (3'er saman), sonra çalıdan gelen saman (1'er): ikisi de aynı ambara girer.
          const n = samanKoy(d), cali = caliSamaniKoy(d);
          if (n > 0 || cali > 0) {
            s.eylemOynat("sepet"); sfx("topla", { seri: 4 });
            s.parcacik("yaprak", cx, ZEMIN_Y + 1.2, cz + 0.6, 14);
            ucur(cx, ZEMIN_Y + 2.4, cz, m2(M2.saman(n * 3 + cali, d.saman, SAMAN_AZAMI), lang), "#ffd84a");
            if (sayacAl(d, "samanKoy") + sayacAl(d, "caliSaman") <= n + cali) bildir("🌾", m2(M2.samanBilgi, lang));
            s.dinamikYenile(d);
          } else {
            ucur(cx, ZEMIN_Y + 2.4, cz, m2(d.saman >= SAMAN_AZAMI ? M2.ambarDolu : M2.samanAz(d.saman, SAMAN_AZAMI), lang));
            SES.hayir();
          }
        } else {
          s.parcacik("parilti", cx, ZEMIN_Y + 0.6, cz + 0.6, 12);
          ucur(cx, ZEMIN_Y + 2, cz, m2(M2.civciv, lang));
          SES.tavuk();
        }
        break;
      }
      case "evici": {
        const e = h.esya;
        const o = s.evDunya((e.alan[0] + e.alan[2]) / 2, (e.alan[1] + e.alan[3]) / 2);
        s.yuzunuDondur(o.x, o.z);
        switch (e.id) {
          case "yatak": SES.pitir(); setModal({ tur: "uyu" }); break;
          case "takvim": setModal({ tur: "takvim" }); break;
          case "kupa": setModal({ tur: "gorevler" }); break;
          case "kitap": setModal({ tur: "defter" }); break;
          case "mutfak": setModal({ tur: "mutfak" }); break;
          case "kapi": SES.kapi(); s.evdenCik(); break;
          case "muze": {
            // 🚪 Evdeki kapı müzeye KESTİRMEDİR; Müzeci onu yeterince bağıştan sonra açar. Müzenin kendisi köyde.
            if (d.muze.bagis.length < MUZE_EV_KAPISI) {
              SES.hayir();
              bildir("🔒", m2(M2.muzeKapiKapali(MUZE_EV_KAPISI, adi(MUZECI, lang), d.muze.bagis.length), lang));
              break;
            }
            SES.kapi(); yolRef.current = null;
            s.muzeyeGir(new Set(d.muze.bagis), MUZE_SALONLARI, muzeIkon);
            bildir("🏛️", m2(sayacAl(d, "muzeGiris") === 0 ? M2.koleksiyonIlk : M2.koleksiyon(d.muze.bagis.length, MUZE_TOPLAM), lang));
            d.sayac.muzeGiris = (d.sayac.muzeGiris ?? 0) + 1;
            break;
          }
          case "hediye": {
            const r = hediyeAc(d);
            if (!r) { uyar("hediyeYarin", () => ucur(o.x, ZEMIN_Y + 1.2, o.z, m2(M2.hediyeYarin, lang))); break; }
            sfx("kutlama");
            s.parcacik("konfeti", o.x, ZEMIN_Y + 0.9, o.z, 26);
            odulDunya(o.x, ZEMIN_Y + 0.7, o.z, "🪙", "altin", paraSayisi(r.altin));
            setTimeout(() => odulDunya(o.x, ZEMIN_Y + 0.7, o.z, EKINLER[r.tohum].ikon, "tohum", r.adet), 300);
            bildir("🎁", m2(M2.hediye(r.altin, r.adet, EKINLER[r.tohum].ikon), lang));
            s.evYenile(d, bitenBolum(d), false);
            mutluZipla(3.4);
            break;
          }
          case "piyano": SES.piyano(); s.parcacik("parilti", o.x - 0.4, ZEMIN_Y + 1.3, o.z, 18); mutluZipla(2.6); break;
          case "akvaryum": {
            const n = Object.keys(d.defter).filter((k) => k.startsWith("canli:")).length;
            s.parcacik("su", o.x, ZEMIN_Y + 1.2, o.z, 12);
            ucur(o.x, ZEMIN_Y + 1.6, o.z, m2(n ? M2.akvaryum(Math.min(5, n)) : M2.balikTut, lang));
            break;
          }
          case "koltuk": mutluZipla(3); s.kalpUcur(s.oyuncuX, ZEMIN_Y + 1.6, s.oyuncuZ); SES.uyku(); break;
          case "saksi": SES.sula(); s.parcacik("su", o.x, ZEMIN_Y + 1, o.z, 10); ucur(o.x, ZEMIN_Y + 1.4, o.z, m2(M2.cicekSevindi, lang)); break;
          case "masa": {
            // Taburelerden yakın olanına otur, masaya dön; sepette yemek varsa adını duy.
            const M = EV_ESYALARI.find((e) => e.id === "masa")!;
            const cx = EV_ICI.x0 + (M.alan[0] + M.alan[2]) / 2, cz = EV_ICI.z0 + (M.alan[1] + M.alan[3]) / 2;
            const bati = s.oyuncuX < cx;
            s.otur(cx + (bati ? -0.85 : 0.85), cz, bati ? Math.PI / 2 : -Math.PI / 2);
            yolRef.current = null;
            const yemek = YEMEK_SIRASI.filter((y) => (d.sepet[y] ?? 0) > 0).sort((a, b) => YEMEKLER[b].fiyat - YEMEKLER[a].fiyat)[0];
            if (yemek) {
              ucur(cx, ZEMIN_Y + 1.5, cz, m2(M2.afiyet(YEMEKLER[yemek].ikon), lang), "#ffb74d");
              s.kalpUcur(s.oyuncuX, ZEMIN_Y + 1.3, s.oyuncuZ);
              setTimeout(() => kelimeSoyle(YEMEKLER[yemek].ikon), 500);
            } else ucur(cx, ZEMIN_Y + 1.5, cz, m2(M2.mutfakta, lang), "#ffb74d");
            break;
          }
        }
        break;
      }
      case "sandik": setModal({ tur: "sat" }); break;
      case "pano": setModal({ tur: "pano" }); break;
      case "dukkan": setModal({ tur: "dukkan", sekme: "tohum" }); break;
      case "ocak": s.yuzunuDondur(NOKTALAR.ocak.x + 0.5, NOKTALAR.ocak.z + 0.5); setModal({ tur: "mutfak" }); break;
      case "bahce": {
        const sl = MEYVE_SLOTLARI[h.i];
        s.yuzunuDondur(sl.x + 0.5, sl.z + 0.5);
        const b = bahceDurumu(d, h.i);
        const f = ilkFidan(d);
        if (b === "bos" && f && fidanDik(d, h.i, f)) {
          s.eylemOynat("kese"); SES.ek(); s.parcacik("toprak", sl.x + 0.5, ZEMIN_Y + 0.2, sl.z + 0.5, 10); bitti();
          ucur(sl.x + 0.5, ZEMIN_Y + 1.5, sl.z + 0.5, m2(M2.fidanDikildi(adi(MEYVELER[f], lang)), lang));
          s.dinamikYenile(d);
        } else if (b === "bos") {
          bildir("🛒", m2(M2.fidanAl, lang));
          setModal({ tur: "dukkan", sekme: "fidan" });
        } else if (b === "meyveli") {
          if (s.hasatSuruyorMu(`bahce:${h.i}`)) { ucur(sl.x + 0.5, ZEMIN_Y + 2.2, sl.z + 0.5, m2(M2.meyveDusuyor, lang)); break; }
          const r = meyveTopla(d, h.i);
          if (r) {
            // 🌳 HASAT GÖSTERİSİ (koca elma ağacıyla aynı oyun): ağaç büyür, sallanır, önce kendi
            // meyveleri iner (zaten sepette — inince sepete UÇAR), sonra yağmur: havada yakala ×2.
            s.eylemOynat("sepet"); SES.buyu(); bitti();
            const gecer = (x: number, z: number) => s.gecilir(x + 0.5, z + 0.5);
            const soru = bahceSoruluMu(d.gun, h.i);
            const yagmur = bahceYagmuru(d.gun, h.i, sl, gecer, soru, getZorluk());
            yakalamaBasla(`bahce:${h.i}`, yagmur, MEYVELER[r.tur].ikon);
            s.hasatBasla(`bahce:${h.i}`, [...otoListesi(sl.x + 0.5, sl.z + 0.5, r.adet, gecer, 0.55), ...yagmur], d);
            setTimeout(() => { SES.hisirti(); s.sars(0.25); }, 1050);
            ucur(sl.x + 0.5, ZEMIN_Y + 2.4, sl.z + 0.5, `+${r.adet} ${MEYVELER[r.tur].ikon}`);
            kelimeSoyle(MEYVELER[r.tur].ikon);
            setTimeout(() => bildir("🧺", m2(soru ? M2.meyveSoru : M2.meyveSorusuz, lang)), 900);
          }
        } else uyar("agacBuyuyor", () => ucur(sl.x + 0.5, ZEMIN_Y + 2, sl.z + 0.5, m2(M2.agacBuyuyor, lang)));
        break;
      }
      case "kovan": {
        const sl = KOVAN_SLOTLARI[h.i];
        s.yuzunuDondur(sl.x + 0.5, sl.z + 0.5);
        const k = d.kovanlar[String(h.i)];
        // 🍯 Kartlı kovan: ses bitmeden balı alınmaz (kazara cevap koruması); alınınca cevap sayılır.
        const kk = k?.hazir ? kovanToplamaKarari(madenSoruRef.current, h.i) : null;
        if (kk?.tur === "dinle") { SES.pitir(); ucur(sl.x + 0.5, ZEMIN_Y + 1.8, sl.z + 0.5, m2(M2.onceDinle, lang)); break; }
        if (!k && kovanKur(d, h.i)) {
          s.eylemOynat("kese"); sfx("guc"); bitti();
          ucur(sl.x + 0.5, ZEMIN_Y + 1.5, sl.z + 0.5, m2(M2.kovanKuruldu, lang));
          s.dinamikYenile(d);
        } else if (!k) {
          bildir("🛒", m2(M2.kovanAl, lang));
          setModal({ tur: "dukkan", sekme: "alet" });
        } else if (balTopla(d, h.i)) {
          s.eylemOynat("sepet"); sfx("topla"); bitti();
          ucur(sl.x + 0.5, ZEMIN_Y + 1.6, sl.z + 0.5, "+1 🍯");
          odulDunya(sl.x + 0.5, ZEMIN_Y + 1.2, sl.z + 0.6, "🍯", "sepet", 1);
          kelimeSoyle("🍯");
          hayvanSayRef.current += 1; sonIsRef.current = "kovan";
          if (kk?.tur === "cevap") hayvanCevapla(kk.n, "bal", sl.x + 0.5, sl.z + 0.5);
          s.dinamikYenile(d);
        } else uyar("arilarBal", () => ucur(sl.x + 0.5, ZEMIN_Y + 1.6, sl.z + 0.5, m2(M2.arilarBal, lang)));
        break;
      }
      case "su": {
        s.yuzunuDondur(h.x, h.z);
        // Enerji yalnız YAKALAYINCA düşer (kaçan balık enerji yemez); atmadan önce yetiyor mu bakılır.
        if (!enerjiYeterMi(d, "balik")) { enerjiIste("balik", h.x, h.z); break; }
        const kipir = dostMu(d, "kipir");
        const now = performance.now();
        // Şamandıra biraz açığa düşer (kıyının dibine değil) — orası da açık suysa (köprünün altı değil: `samandiraYeri`).
        const sy = samandiraYeri(harita, s.oyuncuX, s.oyuncuZ, s.yon, h);
        oltaRef.current = {
          yer: h.yer, evre: "bekle",
          isirma: now + (kipir ? 700 + Math.random() * 1100 : 1500 + Math.random() * 2300),
          bitis: 0,
          pencere: (OLTA_PENCERE[getZorluk()] + (kipir ? 0.4 : 0)) * 1000,
        };
        s.oltaAt(sy.x, sy.z);
        s.eylemOynat("kova");
        SES.olta();
        if (sayacAl(d, "balik") < 3) bildir("🎣", m2(M2.samandira, lang));
        break;
      }
      case "evcil": {
        const g = s.evcilG;
        if (g) { s.yuzunuDondur(g.x, g.z); s.kalpUcur(g.x, ZEMIN_Y + 0.9, g.z); }
        s.evcilSevin();
        if (d.evcil === "kedi") SES.miyav(); else SES.hav();
        break;
      }
      case "at": {
        // 🐎 At ahırının odasında at sevilir (binilmez): kalp ve kişneme.
        if (s.binaOdasindaMi()) {
          const p = s.varliklar().find((v) => v.tur === "at");
          if (p) { s.yuzunuDondur(p.x, p.z); s.kalpUcur(p.x, ZEMIN_Y + 1.6, p.z); ucur(p.x, ZEMIN_Y + 2.2, p.z, m2(M2.mutluOldu, lang), "#ff8fb1"); }
          SES.at();
          break;
        }
        binisDegistirRef.current(); break;
      }
      case "gol":
        if (kovaDoldur(d)) {
          s.eylemOynat("kova"); SES.doldur();
          s.parcacik("su", s.oyuncuX + Math.sin(s.yon), ZEMIN_Y + 0.2, s.oyuncuZ + Math.cos(s.yon), 14);
          ucur(s.oyuncuX, ZEMIN_Y + 1.9, s.oyuncuZ, m2(M2.kovaDoldu, lang));
        } else ucur(s.oyuncuX, ZEMIN_Y + 1.9, s.oyuncuZ, m2(M2.kovaZatenDolu, lang));
        break;
      case "agac": {
        const m = elmaMerkez(h);
        s.yuzunuDondur(m.x, m.z);
        // Boş ağacı sallamak enerji yemez (başarısızlığa enerji harcanmaz).
        if (!enerjiYeterMi(d, "agac")) { enerjiIste("agac", m.x, m.z); break; }
        if (s.hasatSuruyorMu("elma")) { ucur(m.x, ZEMIN_Y + 2.6, m.z + 1.4, m2(M2.elmaDusuyor, lang)); break; }
        const n = agacSalla(d, h.x, h.z);
        if (n > 0) enerjiIste("agac", m.x, m.z, true);
        if (n > 0) {
          bitti();
          // 🌳 HASAT GÖSTERİSİ (kullanıcı: "ağaç normalde büyük durmasın, toplarken büyüsün; elmalar
          // çabucak düşmesin; havada yakalarsa daha iyisi; bazen düşeceği yer soruyla gösterilsin"):
          // ağaç büyür (~1 sn), sallanır, önce kendi n elması iner (zaten sepette — sepete UÇAR),
          // sonra yağmur (gölgeye koş: havada ×2, yerden +1), bazen sonda altın elmanın TABLA sorusu.
          // Gösteri bitince ağaç eski boyuna döner.
          SES.buyu();
          const gecer = (x: number, z: number) => s.gecilir(x + 0.5, z + 0.5);
          const soru = elmaSoruluMu(d.gun, h.x, h.z);
          const yagmur = elmaYagmuru(d.gun, h.x, h.z, gecer, soru, getZorluk());
          yakalamaBasla("elma", yagmur, "🍎");
          s.hasatBasla("elma", [...elmaOtoListesi(gecer, h.x, h.z).slice(0, n), ...yagmur], d);
          setTimeout(() => { SES.hisirti(); s.sars(0.35); }, 1050);
          ucur(m.x, ZEMIN_Y + 2.6, m.z + 1.4, `+${n} 🍎`);
          kelimeSoyle("🍎");
          setTimeout(() => { ciftlikMuzik.jingle("elma"); bildir("🧺", m2(soru ? M2.elmaSoru : M2.elmaSorusuz, lang)); }, 900);
        } else {
          // Meyvesiz ağaç büyümez: yalnız sallanır (daha az).
          s.kocaSalla(0.55); s.sars(0.2); SES.hisirti();
          uyar("elmaYakinda", () => ucur(m.x, ZEMIN_Y + 2.6, m.z + 1.4, m2(M2.elmaYakinda, lang)));
        }
        break;
      }
      case "pitir": {
        const g = s.pitirler.get(h.id);
        if (g) s.yuzunuDondur(g.x, g.z);
        pitirKonus(h.id);
        break;
      }
      case "hayvan": {
        const a = d.hayvanlar.find((x) => x.id === h.id);
        const g = s.hayvanlar.get(h.id);
        if (!a || !g) break;
        s.yuzunuDondur(g.x, g.z);
        g.ziplama = 1;
        // 🐔 Kartlı hayvan: ses bitmeden ürünü alınmaz (kazara cevap koruması); toplanınca cevap sayılır.
        const hk = a.urunHazir ? hayvanToplamaKarari(madenSoruRef.current, a.id) : null;
        if (hk?.tur === "dinle") { SES.pitir(); ucur(g.x, ZEMIN_Y + 1.8, g.z, m2(M2.onceDinle, lang)); break; }
        // Süt ve yün: önce ritim (ibre gidip gelir), ikinci dokunuş yeşildeyse bir tane fazla.
        const rt = ritimRef.current;
        let tuttu = false;
        if (a.urunHazir && a.tur !== "tavuk") {
          if (!rt || rt.id !== a.id) {
            if (!enerjiYeterMi(d, "hayvan")) { enerjiIste("hayvan", g.x, g.z); break; }
            const e = s.ekranKonumu(g.x, ZEMIN_Y + 2.1, g.z);
            // 🪧 Çubuk harf kartının ve soru bandının üstüne/altına girmez.
            const kr = s.harfKutulari(), bant = kr.length ? bantElRef.current?.firstElementChild?.getBoundingClientRect() : undefined;
            if (bant?.width) kr.push({ x0: bant.left, y0: bant.top, x1: bant.right, y1: bant.bottom });
            const p = kartsizYer(e, (q) => [ritimKutusu(q)], kr, window.innerWidth, window.innerHeight) ?? { x: window.innerWidth / 2, y: window.innerHeight * 0.85 };
            g.bekle = 5;
            setRitim({ id: a.id, t0: performance.now(), x: p.x, y: p.y, yesil: ritimYesil(getZorluk()) });
            tone(660, 0.06, "triangle", 0, 0.07);
            break;
          }
          const v = ibre((performance.now() - rt.t0) / 1000);
          tuttu = v >= rt.yesil[0] && v <= rt.yesil[1];
          setRitim(null);
        }
        if (a.tur === "tavuk") SES.tavuk(); else if (a.tur === "koyun") SES.koyun(); else SES.inek();
        const adet = hayvanUrunAdet(a) + (tuttu ? 1 : 0);      // samanla doyan hayvan 2 verir
        const u = hayvanTopla(d, a.id);
        if (u) {
          if (u === "sut" || u === "yun") enerjiIste("hayvan", g.x, g.z, true);
          if (tuttu && (u === "sut" || u === "yun")) ritimBonus(d, a, u);
          sfx(tuttu ? "seri" : "topla");
          ucur(g.x, ZEMIN_Y + 1.4, g.z, `${tuttu ? "🎯 " : ""}+${adet} ${URUNLER[u].ikon}`, adet > 1 ? "#ffd84a" : undefined);
          odulDunya(g.x, ZEMIN_Y + 1.3, g.z, URUNLER[u].ikon, "sepet", adet);
          kelimeSoyle(URUNLER[u].ikon);
          hayvanSayRef.current += 1; sonIsRef.current = "hayvan"; bitti();
          if (hk?.tur === "cevap") hayvanCevapla(hk.n, u, g.x, g.z);
        } else {
          s.kalpUcur(g.x, ZEMIN_Y + 1.1, g.z);
          // 💗 Günün ilk sevgisi: hayvanın üstündeki "sev beni" işareti kalkar.
          if (hayvanSev(d, a.id)) { sfx("topla"); ucur(g.x, ZEMIN_Y + 1.6, g.z, m2(M2.mutluOldu, lang), "#ff8fb1"); }
        }
        break;
      }
    }
    sonrasi(once);
    tazele();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Endless Mum'dan taşındığı gibi; bağımlılık eklemek davranışı değiştirir
  }, [bildir, bulmacaBaslat, derineGir, enerjiIste, harita, kardanCiz, kardanKondu, hasatCevapla, hayvanCevapla, kaydet, kelimeSoyle, kisiKonusur, koyIlkGiris, tarifSayfasi, kesifHazirla, madenCevapla, madenSorusuBekletir, madenOdulu, madenSoruBaslat, mutluZipla, odulDunya, oltaCek, pitirKonus, senlikBaslat, sesiAc, setModal, setSeciliTohum, sonrasi, soruBaslat, cekBaslat, cekBas, tazele, ucur, uyar, yakalamaBasla, lang]); // paraSayisi saf

  /**
   * 👆 GİRDİDEN EYLEM (tur 75, `_ciftlikArtci.ts`): dokunuş, büyük düğme (ve basılı tutmanın tekrarı), ikinci parmak,
   * Boşluk/E/Enter buradan geçer. `yeni`: yeni basış mı (tutmanın tekrarı değil). İş bittikten sonra `ARTCI_MS`
   * içinde BAŞKA hedefe giden basış yok sayılır (tarla zinciri hariç); yok sayıldıysa `false` döner. Madende
   * uygulanmaz. Uyarılar bu çağrı boyunca basışın bilerek olup olmadığını `basisYeniRef`ten okur.
   */
  const girdiEylem = useCallback((h: Hedef | null, yeni: boolean): boolean => {
    // 🏘️ Köye dönüş beklenirken (çocuk gizli) eylem yok.
    if (koyeDonusBekliyorRef.current) return false;
    const simdi = performance.now();
    if (yeni) basisRef.current = { t: simdi, onceki: basisRef.current.t };
    const s = sahneRef.current;
    if (h && s && !s.magarada && !oltaRef.current && artciMi(isBittiRef.current, simdi, hedefAnahtari(h), tarlaIsiMi(h))) return false;
    basisYeniRef.current = yeni;
    try { eylemYap(h); } finally { basisYeniRef.current = null; }
    return true;
  }, [eylemYap]);


  // ---- ata bin / in -------------------------------------------------------------
  // 🐎 düğmesi atı çağırır (yanına gelir, binersin) — yürüyüp bulmak şart değil.
  const binisDegistir = useCallback(() => {
    const s = sahneRef.current;
    const d = durumRef.current;
    if (!s || !d.at || s.icerde || s.binaOdasindaMi() || modalRef.current || soruRef.current || gosteriRef.current || balikRef.current) return;
    sesiAc();
    if (oltaRef.current) oltaBirak();
    const once = seviyeOf(d.xp);
    yolRef.current = null;
    if (s.binis) s.atBin(false);
    else { s.atBin(true); binisSay(d); mutluZipla(3); }
    SES.at();
    sonrasi(once);
    tazele();
  }, [mutluZipla, oltaBirak, sesiAc, sonrasi, tazele]);
  binisDegistirRef.current = binisDegistir;

  // ---- şenlik: av + meydan ----------------------------------------------------------
  /** Bugünün şenlik avını sahneye koy (şenlik günü değilse kaldır). Yerler GÜNDE BİR seçilir. */
  const senlikHazirla = useCallback(() => {
    const s = sahneRef.current, d = durumRef.current;
    if (!s) return;
    // ⛄ Kardan adam köşesi bütün kış (`kardanKosesi`): şenlik dışındaki günlerde serbest toplar yerde bekler (topa
    // yaklaşıp "Yuvarla" demek başlatır). Bugün yapıldıysa ya da kış değilse köşe boş.
    if (kardanKosesi(d) === "serbest" && !(senlikRef.current?.tur === "kardan")) {
      if (serbestKardanRef.current?.gun !== d.gun) serbestKardanRef.current = { gun: d.gun, st: { tur: "kardan", ...kardanYeni(kardanTopYerleri(harita)), mod: "serbest" } };
      kardanCizRef.current?.(serbestKardanRef.current.st, { halka: false });
    } else serbestKardanRef.current = null;
    const av = senlikAvi(d);
    if (!av) { avRef.current = null; s.avAyarla(null); return; }
    if (avRef.current?.gun !== d.gun) {
      avRef.current = { gun: d.gun, yerler: senlikSaklamaYerleri(harita, { ...dinamikEngel(d), yapilar: undefined }, d.gun, SENLIK_AV_SAYI) };
    }
    s.avAyarla(avRef.current.yerler, av.bulunan, mevsimOf(d.gun));
    s.senlikToplan(d);
  }, [harita]);

  // ---- günün keşifleri (kullanıcı: "yapacak bir şey yok, sürekli uyuyorum") ----------
  /** Keşfin üstünden geçti: toplandı (mantar sepete, ötekiler keşif altını) + kelimesi. */
  const kesifBul = useCallback((i: number) => {
    const s = sahneRef.current, d = durumRef.current, y = kesifRef.current?.yerler[i];
    if (!s || !y) return;
    const once = seviyeOf(d.xp);
    const r = kesifTopla(d, i);
    if (!r) return;
    const t = KESIFLER[r.tur];
    SES.bulundu();
    s.parcacik("parilti", y.x + 0.5, ZEMIN_Y + 0.6, y.z + 0.5, 14);
    if (r.urun) odulDunya(y.x + 0.5, ZEMIN_Y + 0.6, y.z + 0.5, t.ikon, "sepet", 1);
    else odulDunya(y.x + 0.5, ZEMIN_Y + 0.6, y.z + 0.5, "🪙", "altin", 1);
    ucur(y.x + 0.5, ZEMIN_Y + 1.5, y.z + 0.5, r.urun ? `${t.ikon} +1` : `${t.ikon} +${r.altin} 🪙`);
    kelimeSoyle(t.ikon);
    kesifHazirla();
    sonrasi(once);
    tazele();
  }, [kelimeSoyle, kesifHazirla, odulDunya, sonrasi, tazele, ucur]);

  /** Etkinlik gününün parçalarını kur (keşiflerden SONRA: aynı kareye düşmesinler). */
  const etkinlikHazirla = useCallback(() => {
    const s = sahneRef.current, d = durumRef.current;
    if (!s) return;
    const g = gununEtkinligi(d);
    if (!g) { etkinlikRef.current = null; s.etkinlikAyarla(null, [], [], false); return; }
    if (etkinlikRef.current?.gun !== d.gun) {
      const dyn = dinamikEngel(d);
      const haric = new Set((kesifRef.current?.yerler ?? []).map((p) => `${p.x},${p.z}`));
      etkinlikRef.current = { gun: d.gun, yerler: etkinlikYerleri(harita, dyn, d.gun, ETKINLIK_SAYI, g.e.id === "sahil", haric), basladi: false };
    }
    const r = etkinlikRef.current;
    r.basladi = etkinlikBasladiMi(g.e, d.saat);
    s.etkinlikAyarla(g.e.id, r.yerler, g.durum.bulunan, r.basladi);
  }, [harita]);
  /** Bir parça bulundu: ödül uçar; hepsi bulununca günün ödülü + kelimesi. */
  const etkinlikParca = useCallback((i: number) => {
    const s = sahneRef.current, d = durumRef.current, r = etkinlikRef.current, g = gununEtkinligi(d);
    const yer = r?.yerler[i];
    if (!s || !r || !g || !yer) return;
    const once = seviyeOf(d.xp);
    const sonuc = etkinlikBul(d, i);
    if (!sonuc) return;
    const n = g.durum.bulunan.length;
    s.etkinlikAyarla(g.e.id, r.yerler, g.durum.bulunan, r.basladi);
    sfx("topla", { seri: n });
    s.parcacik("parilti", yer.x + 0.5, ZEMIN_Y + 0.8, yer.z + 0.5, 14);
    odulDunya(yer.x + 0.5, ZEMIN_Y + 0.8, yer.z + 0.5, "🪙", "altin", 1);
    ucur(yer.x + 0.5, ZEMIN_Y + 1.6, yer.z + 0.5, `${g.e.parca.ikon} ${n}/${ETKINLIK_SAYI}`);
    if (sonuc.bitti) {
      sfx("kutlama"); mutluZipla(4);
      s.parcacik("konfeti", s.oyuncuX, ZEMIN_Y + 1.6, s.oyuncuZ, 30);
      bildir(g.e.ikon, `${cdil(g.e.bitis, g.e.bitisEn, lang)} +${ETKINLIK_ODUL.hepsi} 🪙`);
      setTimeout(() => odulGonder(window.innerWidth / 2, 116, "🪙", "altin", 5), 400);
      if (g.e.kelime) setTimeout(() => kelimeSoyle(g.e.kelime), 900);
    }
    sonrasi(once);
  }, [bildir, kelimeSoyle, mutluZipla, odulDunya, odulGonder, sonrasi, ucur, lang]);

  const senlikDuyur = useCallback(() => {
    const d = durumRef.current;
    const et = gununEtkinligi(d);
    if (et && et.durum.bulunan.length < ETKINLIK_SAYI) {
      setTimeout(() => bildir(et.e.ikon, `${m2(M2.bugunEtkinlik(adi(et.e, lang), cdil(et.e.ipucu, et.e.ipucuEn, lang)), lang)}${et.e.gece ? " 🌕" : ""}`), 1200);
    }
    const k = gununKesfi(d);
    if (k && (k.bulunan.length < KESIF_SAYI || !k.kazildi)) {
      const ikonlar = [...new Set(MEVSIM_KESIF[mevsimOf(d.gun)].map((t) => KESIFLER[t].ikon))].join(" ");
      bildir("🔍", m2(M2.kesifDuyur(ikonlar), lang));
    }
    if (!senlikMi(d.gun)) return;
    const f = SENLIKLER[mevsimOf(d.gun)], a = SENLIK_AV[mevsimOf(d.gun)];
    bildir(f.ikon, m2(M2.senlikBugun(adi(f, lang), SENLIK_AV_SAYI, a.ikon), lang));
    setTimeout(() => bildir("🎪", m2(M2.pitirDans, lang)), 1500);
  }, [bildir, lang]);

  /** Saklı şeyin yanından geçti: bulundu. Hepsi bulununca şenlik ödülü. */
  const avBul = useCallback((i: number) => {
    const s = sahneRef.current, d = durumRef.current, yerler = avRef.current?.yerler;
    const yer = yerler?.[i];
    if (!s || !yerler || !yer) return;
    const once = seviyeOf(d.xp);
    const r = senlikAvBul(d, i);
    if (!r) return;
    const a = SENLIK_AV[mevsimOf(d.gun)];
    const bulunan = senlikAvi(d)?.bulunan ?? [];
    SES.bulundu();
    s.avAyarla(yerler, bulunan, mevsimOf(d.gun));
    s.parcacik("parilti", yer.x + 0.5, ZEMIN_Y + 0.6, yer.z + 0.5, 14);
    odulDunya(yer.x + 0.5, ZEMIN_Y + 0.6, yer.z + 0.5, a.ikon, "senlik", 1);
    if (r.bitti) {
      sfx("kutlama");
      s.parcacik("konfeti", s.oyuncuX, ZEMIN_Y + 1.6, s.oyuncuZ, 30);
      bildir("🏆", m2(M2.hepsiniBuldun(r.odul), lang));
      setTimeout(() => odulGonder(window.innerWidth / 2, 116, "🪙", "altin", 6), 400);
    } else ucur(yer.x + 0.5, ZEMIN_Y + 1.4, yer.z + 0.5, `${a.ikon} ${bulunan.length}/${SENLIK_AV_SAYI}`);
    sonrasi(once);
    tazele();
  }, [bildir, odulDunya, odulGonder, sonrasi, tazele, ucur, lang]);

  // ---- sabah gösterisi -----------------------------------------------------------
  // Kullanıcı: *"Damla her gün 8 kare sular diyor — sabah uyandın ya, o damlacık
  // gitsin 8 yeri sulasın, görelim; bir işe yaradı hissedilsin."* Gece hesaplanan
  // işi (`GunOzeti`) sabah SAHNEDE oynatır: fıskiyeler fışkırır, Damla kare kare
  // zıplayıp sular (kare o an ıslanır), Ayçık ekini parlatır, Pofu hayvanlardan
  // ürünü alıp sepete uçurur, Kartopu tohumu getirir. Durum zaten yazılı — gösteri
  // yalnız GÖRÜNTÜDÜR; "Geç" ile atlanır, hiçbir şey kaybolmaz.
  /** Sinema yuvasını boşalt: doğal bitişte ve "Geç ⏭"te (her sinema türü için aynı yol). */
  const gosteriBitir = useCallback((gecildi = true) => {
    const g = gosteriRef.current;
    const s = sahneRef.current;
    gosteriRef.current = null;
    setSinemaAcik(false);
    setAraSahne(false);
    if (s) s.kamOdak = null;
    g?.bitir(gecildi);
    g?.sonra();
  }, []);

  /** Sabah gösterisinin görüntüsünü topla (gösteri bitince ya da hiç başlamadıysa). */
  const sabahTemizle = useCallback(() => {
    const s = sahneRef.current;
    setGosteriYazi(null);
    if (!s) return;
    for (const id of Object.keys(PITIRLER) as PitirId[]) s.pitirSerbest(id);
    s.kuruGoster.clear();
    s.hazirGoster.clear();
    s.dinamikYenile(durumRef.current);
  }, []);
  const sabahGosterisi = useCallback((o: GunOzeti, sonra: () => void): boolean => {
    const s = sahneRef.current, d = durumRef.current;
    if (!s) return false;
    const A: GosteriAdim[] = [];
    const ara = (a: number, b: number, p: number) => a + (b - a) * p;
    const kare = (ad: string) => { const [x, z] = ad.split(",").map(Number); return { x: x + 0.5, z: z + 0.5 }; };
    /** Pıtırcık bir yerden ötekine yay çizerek gider; varınca `bit`. */
    const git = (id: PitirId, hedef: () => { x: number; z: number }, sure: number, yazi: string, yuk: number, taban: number, bit?: () => void) => {
      let a = { x: 0, z: 0 }, b = { x: 0, z: 0 };
      A.push({
        sure, yazi,
        bas: () => {
          a = s.pitirKonumu(id) ?? a; b = hedef();
          // Uzaktaysa (ör. Doğu Adası'ndaki evi) "puf" diye hedefin yakınında belirir:
          // kamera haritayı boydan boya kaydırmasın, çocuk işin kendisini görsün.
          if (Math.hypot(b.x - a.x, b.z - a.z) > 7) {
            s.parcacik("parilti", a.x, ZEMIN_Y + 0.6, a.z, 10);
            a = { x: b.x - 2.2, z: b.z + 1.6 };
            s.pitirKonumla(id, a.x, a.z, taban, 0);
            s.parcacik("konfeti", a.x, ZEMIN_Y + 0.6, a.z, 10);
          }
        },
        kare: (p) => s.pitirKonumla(id, ara(a.x, b.x, p), ara(a.z, b.z, p), taban + Math.sin(p * Math.PI) * yuk, 1),
        bit: () => { s.pitirKonumla(id, b.x, b.z, taban, 0); bit?.(); },
        odak: () => s.pitirKonumu(id),
      });
    };
    // 0) 🔨 Bu sabah biten bina yapımları: kamera binaya, konfeti + kısa "tada", tek satır (kuruldu / büyüdü).
    for (const by of o.binaBitti ?? []) {
      const b = binaAl(d, by.tur);
      if (!b) continue;
      const bb = binaBoyu(by.tur, b.kademe, b.yon), m = { x: b.x + bb.en / 2, z: b.z + bb.boy / 2 };
      const t = BINALAR[by.tur], hayvan = t.hayvan === "at" ? null : t.hayvan;
      const yazi = !by.kurulum && hayvan
        ? t3(S3.binaBuyudu(t.ad, t.adEn, hayvanAzami(d, hayvan), HAYVANLAR[hayvan].ad, HAYVAN_COGUL_EN[hayvan]), lang)
        : t3(BINA_KURULDU[by.tur], lang);
      A.push({
        sure: 1.8, yazi, odak: () => m,
        bas: () => {
          s.parcacik("konfeti", m.x, ZEMIN_Y + 3, m.z, 36);
          s.parcacik("parilti", m.x, ZEMIN_Y + 1.6, m.z, 16);
          SES.insa(); sfx("kutlama");
        },
      });
    }
    // 0b) 👷 Bu sabah Marangoz'un bitirdiği çok büyük engel işleri: kamera engelin yerine, konfeti + kutlama, ödül satırı.
    for (const de of o.devEngelBitti ?? []) {
      const e = devEngelBul(de.id);
      if (!e) continue;
      const m = devEngelOrtasi(e);
      A.push({
        sure: 1.8, yazi: `👷 ${t3(DEV_ENGEL_METIN.kaldirildi, lang)}${de.odun ? ` +${de.odun} 🪵` : ""}${de.tas ? ` +${de.tas} 🪨` : ""}`, odak: () => m,
        bas: () => {
          s.parcacik("konfeti", m.x, ZEMIN_Y + 2.2, m.z, 36);
          s.parcacik(e.tur === "kaya" ? "tas" : "toprak", m.x, ZEMIN_Y + 0.6, m.z, 14);
          SES.insa(); sfx("kutlama");
        },
      });
    }
    // 1) Fıskiyeler: hepsi birlikte fışkırır, su sırayla komşu karelere düşer.
    if (o.fiskiyeler.length) {
      const hepsi = o.fiskiyeler.flatMap(([, k]) => k);
      const fk = o.fiskiyeler.map(([ad]) => kare(ad));
      const merkez = { x: fk.reduce((t, k) => t + k.x, 0) / fk.length, z: fk.reduce((t, k) => t + k.z, 0) / fk.length };
      let son = -1;
      A.push({
        sure: 1.6, yazi: m2(M2.fiskiyeSuluyor, lang), odak: () => merkez, bas: () => SES.sula(),
        kare: (p) => {
          const adim = Math.floor(p * 14);
          if (adim === son) return;
          son = adim;
          for (const [ad, kareler] of o.fiskiyeler) {
            const f = kare(ad);
            s.parcacik("su", f.x, ZEMIN_Y + 0.7, f.z, 3);
            const k = kareler[adim % kareler.length];
            if (k) {
              const q = kare(k);
              s.parcacik("su", q.x, ZEMIN_Y + 0.4, q.z, 2);
              if (s.kuruGoster.delete(k)) s.dinamikYenile(d);
            }
          }
        },
        bit: () => { hepsi.forEach((k) => s.kuruGoster.delete(k)); s.dinamikYenile(d); ucur(merkez.x, ZEMIN_Y + 1.4, merkez.z, m2(M2.kareSulandi(hepsi.length), lang)); },
      });
    }
    // 2) Damla: kare kare zıplar, değdiği kare ıslanır.
    if (o.damlaKareleri.length && s.pitirKonumu("damla")) {
      const n = o.damlaKareleri.length;
      o.damlaKareleri.forEach((ad, i) => {
        git("damla", () => kare(ad), i === 0 ? 1.0 : 0.42, m2(M2.damlaSuluyor(i + 1, n), lang), i === 0 ? 1.6 : 0.7, 0, () => {
          const q = kare(ad);
          s.parcacik("su", q.x, ZEMIN_Y + 0.9, q.z, 12);
          s.kuruGoster.delete(ad);
          s.dinamikYenile(d);
          SES.damla(i);
        });
      });
      A.push({ sure: 0.8, yazi: m2(M2.damlaSuladi(n), lang), odak: () => s.pitirKonumu("damla"), bas: () => { s.pitirSevin("damla"); SES.pitir(); } });
    }
    // 3) Ayçık: bir ekinin üstüne süzülür, ekin parlar.
    if (o.aycikKare && s.pitirKonumu("aycik")) {
      const ad = o.aycikKare;
      git("aycik", () => { const q = kare(ad); return { x: q.x, z: q.z + 0.6 }; }, 1.1, m2(M2.aycikOlgunlastiriyor, lang), 1.0, 0.5, () => {
        const q = kare(ad);
        s.parcacik("parilti", q.x, ZEMIN_Y + 0.8, q.z, 24);
        s.parcacik("altin", q.x, ZEMIN_Y + 0.6, q.z, 10);
        ucur(q.x, ZEMIN_Y + 1.6, q.z, m2(M2.olgunlasti, lang), "#ffd84a");
        SES.pitir();
      });
      A.push({ sure: 0.8, yazi: m2(M2.aycikOlgunlastirdi, lang), odak: () => kare(ad) });
    }
    // 4) Pofu: hayvandan hayvana süzülür, ürün sepete uçar.
    if (o.pofuHayvanlar.length && s.pitirKonumu("pofu")) {
      const n = o.pofuHayvanlar.length;
      o.pofuHayvanlar.forEach((id, i) => {
        git("pofu", () => { const h = s.hayvanKonumu(id); return h ? { x: h.x, z: h.z + 0.7 } : (s.pitirKonumu("pofu") ?? { x: 8, z: 20 }); },
          i === 0 ? 1.1 : 0.65, m2(M2.pofuTopluyor(i + 1, n), lang), i === 0 ? 1.2 : 0.5, 0.15, () => {
            const h = d.hayvanlar.find((a) => a.id === id), k = s.hayvanKonumu(id);
            s.hazirGoster.delete(id);
            s.hayvanSevin(id);
            if (h && k) {
              odulDunya(k.x, ZEMIN_Y + 1.4, k.z, URUNLER[HAYVANLAR[h.tur].urun].ikon, "sepet", 1);
              if (h.tur === "tavuk") SES.tavuk(); else if (h.tur === "koyun") SES.koyun(); else SES.inek();
            }
          });
      });
    }
    // 5) Kartopu: yanına gelir, tohumlar tohum düğmesine uçar.
    const tohumlar = Object.entries(o.kartopuTohum) as Array<[EkinId, number]>;
    if (tohumlar.length && s.pitirKonumu("kartopu")) {
      git("kartopu", () => ({ x: s.oyuncuX + 1.0, z: s.oyuncuZ + 0.5 }), 1.3, m2(M2.kartopuTohum, lang), 1.0, 0, () => {
        const k = s.pitirKonumu("kartopu");
        if (k) tohumlar.forEach(([e, n], i) => setTimeout(() => odulDunya(k.x, ZEMIN_Y + 1, k.z, EKINLER[e].ikon, "tohum", n), i * 260));
        s.pitirSevin("kartopu");
        SES.pitir();
      });
      A.push({ sure: 1.0, yazi: m2(M2.kartopuTohum, lang), odak: () => s.pitirKonumu("kartopu") });
    }
    if (!A.length) return false;
    const g = { i: 0, t: 0, basladi: false };
    return sinemaBaslat({
      kare: (dt) => {
        const a = A[g.i];
        if (!a) return;
        if (!g.basladi) { g.basladi = true; a.bas?.(); setGosteriYazi(a.yazi); }
        g.t += dt;
        a.kare?.(Math.min(1, g.t / a.sure));
        if (g.t >= a.sure) { a.bit?.(); g.i++; g.t = 0; g.basladi = false; }
      },
      odak: () => A[g.i]?.odak?.() ?? null,
      bitti: () => g.i >= A.length,
      bitir: sabahTemizle,
      sonra,
      bilgi: () => ({ adim: g.i, toplam: A.length }),
    });
  }, [odulDunya, ucur, sinemaBaslat, sabahTemizle, lang]);

  // ---- uyku -------------------------------------------------------------------
  const uyu = useCallback((otomatik: boolean) => {
    const d = durumRef.current;
    // 🌙 Gün biterken açık kartlı soru (tarla, kümes, kovan, maden) kapanır: bandı sabah gösterisinin üstünde kalıyordu.
    madenSoruBirak();
    const s = sahneRef.current;
    const once = seviyeOf(d.xp);
    const uykuSaat = d.saat, enerjiKalan = d.enerji.deger;      // gece ikisi de sıfırlanır: önce oku
    gunlukRef.current.gun = d.gun;
    // ☀️ Öğleden önce yatılan gün kısadır (Macera/Kahraman): ekin büyümez. Kendiliğinden biten gün kısa olmaz.
    const ozet = gunuBitir(d, Math.random, !otomatik && kisaGunMu(d, uykuSaat));
    // 🔨 Usta sabaha işini bitirdiyse anıt onarılır (kutlaması köye gelince oynar).
    const bitenAnit = insaatKontrol(d);
    // 📊 Günlük: biten günü yaz, yenisini aç (kayda ve buluta girmez).
    try { localStorage.setItem(gunlukAnahtari(), JSON.stringify(gunlukEkle(gunlukYukle(), gunlukKapat(gunlukRef.current, uykuSaat, otomatik, ozet.kazanc, enerjiKalan, d.magara.enDerin)))); } catch { /* dolu/özel pencere */ }
    gunlukRef.current = gunlukYeni(d.gun);
    const rapor = oyunBitti("ciftlik", ozet.kazanc, { birim: "altın" });
    gunKaydedildiRef.current = true;
    oltaBirak();
    if (s) {
      // 🚪 Gece biterken bir odadaysa (çiftlik binası, köy binası, müze, hamam) önce oradan çıkar; sonra herkes evin önüne.
      if (s.muzede) s.muzedenCik();
      s.evdenCik();
      s.magaradanCik(); katRef.current = null; vurusRef.current = null;
      s.koydenCik(false);
      s.yayladanDon(); yaylaRef.current = null; setRitim(null);
      if (s.labirentte) s.labirenttenCik(TEZGAHLAR[0].x + 0.5, TEZGAHLAR[0].z + 1.6);
      s.ormandanCik(); ormanRef.current = null;
      derindenCik();
      if (senlikRef.current) { senlikRef.current = null; rakipBirak(); }
      s.kardanAyarla([], { burun: false, atki: false });
      serbestKardanRef.current = null;
      if (kartopuBekliyorRef.current) { kartopuBekliyorRef.current = false; s.pitirSerbest("kartopu"); }
      s.oyuncuX = NOKTALAR.baslangic.x; s.oyuncuZ = NOKTALAR.baslangic.z; s.yon = 0;
      if (s.binis) s.atBin(false);
      // Sabah gösterisi bu kareleri sularken ıslanacak; o zamana dek kuru görünürler.
      for (const k of [...ozet.fiskiyeKareleri, ...ozet.damlaKareleri]) s.kuruGoster.add(k);
      for (const id of ozet.pofuHayvanlar) s.hazirGoster.add(id);
      s.dinamikYenile(d);
      s.varliklariEsitle(d);
    }
    senlikHazirla();
    kesifHazirla();
    etkinlikHazirla();
    yolRef.current = null;
    SES.uyku();
    setModal({ tur: "gece", ozet, rekor: rapor.rekor, otomatik });
    for (const id of ozet.gelenler) bildir(PITIRLER[id].ikon, m2(M2.pitirGeldi(PITIRLER[id].ad), lang));
    if (bitenAnit) bildir("🔨", m2(M2.ustaBitti(adi(bitenAnit, lang)), lang));
    else if (d.insaat) bildir("🔨", m2(M2.ustaCalisiyor(insaatKalanGun(d)), lang));
    sonrasi(once);
    kaydetSimdi();
  }, [bildir, derindenCik, etkinlikHazirla, kaydetSimdi, kesifHazirla, madenSoruBirak, oltaBirak, rakipBirak, senlikHazirla, setModal, sonrasi, lang]);

  // ---- dokunuşla hedefe yürü (kısa dokunuş = oraya yürü + düğmenin işi: `hedefBul`) ----------------
  const dokunusYuru = useCallback((cx: number, cy: number) => {
    const s = sahneRef.current;
    // 🎚️ Kanca `engelli` iken dokunuşu zaten iletmez; bu, başka yoldan gelen çağrıya karşı savunma.
    if (!s || modalRef.current || ayarPaneliAcik() || soruRef.current || gosteriRef.current || balikRef.current) return;
    sesiAc();
    // Olta suda iken ekrana dokunmak da ÇEK'tir (çocuk düğmeyi aramasın).
    // Dokunuş BIRAKMADA işlenir: parmak kalkmış, mini oyun "bırakılmış" başlar.
    if (oltaRef.current) { oltaCek(false); tazele(); return; }
    // 👆 DOKUNUŞ YÜRÜTMEZ, İŞ YAPAR (kullanıcı, Kasım 2026: *"bir yere basınca oraya gitmeyi kapat"*).
    // Yürümek YALNIZ joystick'te (sürükle); kısa dokunuş düğmeyle AYNI işi yapar: önündekini kır,
    // sula, topla, konuş. Eskiden dokunulan yere yol bulup yürüyordu: joystick'i tutmak isterken
    // kısa kalan her dokunuş karakteri istenmeyen yere gönderiyordu.
    if (s.magarada) {
      // ⛏️ Madende dokunuş HEP vurur (zıplama büyük düğmede): BAKTIĞI YÖNDEKİ (çerçeveli) hücreye —
      // dokunulan kaya hedef OLMAZ (uzak kayaya dokunup yanlışını kırmak, soru açıkken yanlış cevaptı).
      // 🪧 Kelime dövüşünde KARTA dokunmak: yanındaysa cevaptır, uzaktaysa kart yalnız parlar (oraya yürüsün).
      const mq = madenSoruRef.current, pl = pilotRef.current;
      const kd = mq?.levha && mq.acik && !mq.bitti && pl ? s.soruKartiDokunus(cx, cy) : null;
      if (kd && mq?.levha) {
        const t = pl!.liste.find((x) => x.id === mq.yaratik![kd.n]);
        if (t && levhaUzak(mq.levha.yer[kd.n], s.oyuncuX - MAGARA.x0, s.oyuncuZ - MAGARA.z0) <= DOVUS.dokun) dovusCevapla(kd.n, t);
        else { s.soruKartiParla(kd.n); SES.pitir(); }
        tazele();
        return;
      }
      const mo = s.magaraOnu();
      if (mo) { eylemYap({ tur: "magara", i: mo.i }); tazele(); }
      return;
    }
    if (s.bulmacada) {
      // Taş Bahçesi: yanındaki taşa dokunmak onu ÖTE YANA iter (bu bir iş, yürüme değil).
      const p = s.dokunusNoktasi(cx, cy), o = s.bulmacaOda();
      if (!p || !o) return;
      const y = s.bulmacaYerel(), t = s.bulmacaTaslari();
      const px = Math.floor(y.x), pz = Math.floor(y.z), tx = Math.floor(p.x - BULMACA.x0), tz = Math.floor(p.z - BULMACA.z0);
      if (tasVarMi(t, tx, tz) && Math.abs(tx - px) + Math.abs(tz - pz) === 1) {
        const r = s.bulmacaTasIt(tx, tz, tx - px, tz - pz);
        if (r.itildi) { sfx("kaydir"); if (r.doldu) bulmacaCozum(); else bulmacaSikismaBak(); }
      }
      return;
    }
    // 🏗️ Yerleştirme kipinde dokunmak gölgeyi o kareye götürür (karakter yürümez).
    if (yerlesRef.current) {
      const k = s.dokunusKaresi(cx, cy);
      if (k) { yerlestirmeDokun(yerlesRef.current, k.x, k.z); sfx("kaydir"); }
      return;
    }
    // 🌿 Çimen tohumu seçiliyken dokunulan karenin KENDİSİ çimen olur (kullanıcı: *"nereye çimen koyacaksa seçebilir"*):
    // karakter yürümez, uzaktaki yanlış kare de ekrana dokunarak kapatılır. Boş toprak değilse sessiz bir "hayır".
    if (cimenRef.current) {
      const k = s.dokunusKaresi(cx, cy), d = durumRef.current;
      if (k && cimenEk(d, k.x, k.z)) {
        s.eylemOynat("kese"); SES.ek(); s.parcacik("yaprak", k.x + 0.5, ZEMIN_Y + 0.3, k.z + 0.5, 10);
        s.dinamikYenile(d); kaydet();
      } else SES.hayir();
      tazele();
      return;
    }
    // 👆 Kartlı soru (tarla, kümes) açıkken UZAKTAKİ karta dokunmak önündekini toplamaz: o kart parlar, cevap sayılmaz
    // (`onundekiKartMi`; üçüncü canlı kontrol, 20 Aralık 2026: doğru resme dokunan çocuk yanlış sayılıyordu).
    {
      const mq = madenSoruRef.current;
      if (kartaDokunulurMu(mq)) {
        const k = s.soruKartiDokunus(cx, cy);
        const on = { x: s.oyuncuX + Math.sin(s.yon) * ERISIM, z: s.oyuncuZ + Math.cos(s.yon) * ERISIM };
        // Düğmenin seçtiği kart (başında 🧺) dokununca da toplanır; başka karta dokunuş seçileni toplamaz.
        if (k && kartDokunusu(k, mq, hedefBul(), on) === "parla") { s.soruKartiParla(k.n); SES.pitir(); tazele(); return; }
      }
    }
    girdiEylem(hedefBul(), true);
    tazele();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Endless Mum'dan taşındığı gibi; bağımlılık eklemek davranışı değiştirir
  }, [bulmacaCozum, eylemYap, girdiEylem, hedefBul, oltaCek, sesiAc, tazele, kaydet]);
  /**
   * ↔️👆 Yatayda SOL yarıdan kalkan kısa dokunuş: sol yan yürütür, iş yapmaz; ama tarla ve kümes sorusunda KARTIN üstündeyse
   * sağ yarıdaki gibi karta dokunmaktır (22 Aralık 2026: ekranın solundaki doğru karta dokunmak hiçbir şey yapmıyordu).
   */
  const joyYaniDokunus = useCallback((cx: number, cy: number) => {
    if (kartaDokunulurMu(madenSoruRef.current) && sahneRef.current?.soruKartiDokunus(cx, cy)) dokunusYuru(cx, cy);
  }, [dokunusYuru]);

  // ---- 🏗️ binalar: kur, büyüt, taşı (köydeki Marangoz) ------------------------------------------------------
  /**
   * 🏘️ Yerleştirme kipi KÖYDEN açıldıysa (Marangoz'un "Kur"/"Taşı"sı) çocuğun köyde durduğu yer: kip boyunca kamera
   * ÇİFTLİĞİN üstündedir, çocuk köyde kalır (modeli gizli); Tamam ya da Vazgeç ile buraya döner (`koyeDon`).
   */
  const koyDonusRef = useRef<{ x: number; z: number; yon: number } | null>(null);
  /** 🏘️ Köyden açılan kip kapandı: köye, Marangoz'un önünde kalınan yere dön (kamera anında; çocuk yeniden görünür). */
  const koyeDon = useCallback(() => {
    const s = sahneRef.current, k = koyDonusRef.current, d = durumRef.current;
    koyeDonusBekliyorRef.current = false;
    // 🙈 Gizlilik her durumda kalkar (köyden açılmamış kipte de: oturum boyunca görünmez kalmasın).
    if (s && s.oyuncuGizli) { s.oyuncuGizli = false; s.oyuncu.grup.visible = true; }
    if (!s || !k) return;
    koyDonusRef.current = null;
    // Kip sırasında başka bir alana geçildiyse (ev, iç mekân) önce oradan çıkılır.
    if (s.muzede) s.muzedenCik();
    if (s.icerde) s.evdenCik();
    if (s.koyde) s.koydenCik(false);
    s.koyGuncelle(kesilenKutukler(d), d.onarim, d.koyGezi.sandik);
    s.koyeGir();
    s.kusBakisBirak();
    s.oyuncuX = k.x; s.oyuncuZ = k.z; s.yon = k.yon;
    yolRef.current = null;
    joySifirlaRef.current();
  }, []);
  /**
   * Yerleştirme kipini açar. Köyde (Marangoz'un "Kur"/"Taşı"sı; atölyenin içinden de) kip ÇİFTLİĞİN üstünde açılır: sahne
   * çiftliğe geçer, kamera kuşbakışı; çocuk köyde kalır (modeli gizli, köydeki yeri saklı), Tamam ya da Vazgeç ile oraya döner.
   */
  const yerlesBaslat = useCallback((tur: BinaTur, tasi: boolean, yapi?: YapiId) => {
    const s = sahneRef.current, d = durumRef.current;
    if (!s) return;
    setModal(null);
    if (s.muzede || s.koyde) {
      // Atölyenin içindeyse önce kapısının önüne (köye) çıkar: dönüş oraya.
      if (s.muzede) s.muzedenCik();
      if (s.koyde) {
        koyDonusRef.current = { x: s.oyuncuX, z: s.oyuncuZ, yon: s.yon };
        s.koydenCik(false);
        s.oyuncuGizli = true;
        s.kameraSicra();
      }
      yolRef.current = null;
      s.oyuncuX = EV_ONU.x; s.oyuncuZ = EV_ONU.z + 0.6; s.yon = 0;
      if (!koyDonusRef.current) SES.kapi();
    }
    const y = kipBaslat(d, tur, tasi, s.oyuncuX, s.oyuncuZ, s.yon, yapi);
    yerlesRef.current = y;
    const uygun = !yerlestirmeEngeli(d, y);
    s.binaGolgesi({ tur, x: y.x, z: y.z, uygun, kademe: y.kademe, yon: y.yon, yapi: !!yapi });
    setYerles({ tur, tasi, uygun, neden: uygun ? null : yerNedenSimgesi(d, y), yapi });
    // 🦅 Kuşbakışı: kamera gölgenin ortasına bakar; çocuk durur (joystick ve klavye yürüyüşü kip boyunca kapalı).
    const o = golgeOrtasi(y);
    s.kusBakis = kusMerkezSinirla({ x: o.x, z: o.z, uzak: kusUzakligi(KUS.ACILIS_BLOK, Math.tan((s.camera.fov * Math.PI) / 360), s.camera.aspect) });
    yolRef.current = null;
    joySifirlaRef.current();
    yerlesJestRef.current.sifirla();
    bildir(yapi ? YAPILAR[yapi].ikon : BINALAR[tur].ikon, t3(tasi ? M3.binaTasiYerSec : M3.binaYerSec, lang));
  }, [bildir, lang, setModal]);
  yerlesBaslatRef.current = yerlesBaslat;
  /** ✖ Vazgeç (ve kipi kapatan her yol): gölge silinir, hiçbir şey değişmez, kamera yumuşakça çocuğa döner. */
  const yerlesIptal = useCallback(() => {
    yerlesRef.current = null;
    const s = sahneRef.current;
    if (s) { s.binaGolgesi(null); s.kusBakis = null; }
    yerlesJestRef.current.sifirla();
    setYerles(null);
    koyeDon();
  }, [koyeDon]);
  /** Gölge yer değiştirince (sürükle, dokun, ↻): rengi ve nedeni o an yeniden denetlenir. */
  const yerlesYenile = useCallback(() => {
    const s = sahneRef.current, d = durumRef.current, y = yerlesRef.current;
    if (!s || !y) return;
    const uygun = !yerlestirmeEngeli(d, y), neden = uygun ? null : yerNedenSimgesi(d, y);
    s.binaGolgesi({ tur: y.tur, x: y.x, z: y.z, uygun, kademe: y.kademe, yon: y.yon, yapi: !!y.yapi });
    setYerles((v) => (v && (v.uygun !== uygun || v.neden !== neden) ? { ...v, uygun, neden } : v));
  }, []);
  yerlesYenileRef.current = yerlesYenile;
  /** ↻: gölge yerinde 90° döner (kapı başka yöne bakar; `yerlestirmeCevir`), rengi o an yeniden denetlenir. */
  const yerlesCevir = useCallback(() => {
    const s = sahneRef.current, d = durumRef.current, y = yerlesRef.current;
    if (!s || !y) return;
    yerlestirmeCevir(y);
    yerlesYenile();
    sfx("kaydir");
  }, [yerlesYenile]);
  /** ✅: yer ve bedel O AN yeniden denetlenir; kırmızıyken kısa bir "hayır" ve gölge titrer. */
  const yerlesBitirDugme = useCallback(() => {
    const s = sahneRef.current, d = durumRef.current, y = yerlesRef.current;
    if (!s || !y) return;
    sesiAc();
    const once = seviyeOf(d.xp);
    if (y.yapi) {
      // 🪚 Küçük yapı: yer O AN denetlenir; uygunsa Marangoz anında kurar (eski yapı yeri penceresindeki gibi).
      const id = y.yapi, yt = YAPILAR[id];
      if (yerlestirmeEngeli(d, y)) { SES.hayir(); s.binaGolgesiTitret(); bildir("🚫", t3(M3.buradaOlmaz, lang)); return; }
      const i = bosYapiIndisi(d);
      if (i < 0 || !yapiKur(d, i, id)) {
        SES.hayir();
        bildir("🔒", seviyeOf(d.xp) < yt.seviye ? `🔒 ⭐${yt.seviye}` : d.altin < yt.fiyat ? t3(S3.eksik(yt.fiyat - d.altin), lang) : t3(M3.malzemeEksikTugla, lang));
        yerlesIptal(); tazele(); return;
      }
      (d.yapiKonum ??= {})[String(i)] = { x: y.x, z: y.z };
      const koydenYapi = !!koyDonusRef.current;
      yerlesRef.current = null; s.binaGolgesi(null); if (!koydenYapi) s.kusBakis = null; yerlesJestRef.current.sifirla(); setYerles(null);
      if (koydenYapi) { koyeDonusBekliyorRef.current = true; joySifirlaRef.current(); window.setTimeout(() => koyeDon(), KOYE_DONUS_MS); }
      s.dinamikYenile(d);
      if (!s.koyde) s.disariTasi(y.x + 1, y.z + 2.7);
      s.parcacik("toprak", y.x + 1, ZEMIN_Y + 0.3, y.z + 1, 24);
      s.parcacik("konfeti", y.x + 1, ZEMIN_Y + 2.2, y.z + 1, 30);
      SES.insa(); sfx("kutlama");
      bildir(yt.ikon, t3(S3.kuruldu(yt.ad, yt.adEn, yt.aciklama, yt.aciklamaEn), lang));
      sonrasi(once); kaydetSimdi(); tazele();
      return;
    }
    const t = BINALAR[y.tur], k0 = t.kademeler[0];
    const r = yerlestirmeBitir(d, y);
    if (r === "yer") { SES.hayir(); s.binaGolgesiTitret(); bildir("🚫", t3(M3.buradaOlmaz, lang)); return; }
    if (r !== "tamam") {
      // Kip açıkken para ya da malzeme başka yere harcandıysa (ya da seviye): kurulmaz, kip kapanır.
      SES.hayir();
      bildir("🔒", r === "para" ? t3(S3.eksik(k0.fiyat - d.altin), lang) : r === "seviye" ? `🔒 ⭐${k0.seviye}` : t3(M3.malzemeEksikTugla, lang));
      yerlesIptal(); tazele(); return;
    }
    // 🏘️ Köyden açıldıysa kuşbakışı bir an yeni yerde kalır (iskele/konfeti görünsün), sonra çocuk köye, Marangoz'un önüne döner.
    const koydenMi = !!koyDonusRef.current;
    yerlesRef.current = null; s.binaGolgesi(null); if (!koydenMi) s.kusBakis = null; yerlesJestRef.current.sifirla(); setYerles(null);
    if (koydenMi) { koyeDonusBekliyorRef.current = true; joySifirlaRef.current(); window.setTimeout(() => koyeDon(), KOYE_DONUS_MS); }
    s.dinamikYenile(d);
    const yb = binaBoyu(y.tur, y.kademe, y.yon), cx = y.x + yb.en / 2, cz = y.z + yb.boy / 2;
    s.parcacik("toprak", cx, ZEMIN_Y + 0.3, cz, 24);
    if (y.tasi) {
      s.parcacik("konfeti", cx, ZEMIN_Y + 2.4, cz, 30);
      SES.insa(); sfx("kutlama"); mutluZipla(2.4);
      bildir(t.ikon, t3(M3.binaTasindi, lang));
    } else {
      // 🔨 Kurulum BAŞLADI: iskele ve yarım duvar belirir, Marangoz gündüz çekiçle vurur; bina günler sonra sabah biter
      // (konfeti ve "kuruldu" satırı o sabah: sabah gösterisi).
      s.parcacik("toz", cx, ZEMIN_Y + 1.2, cz, 24);
      SES.tok(); SES.testere(); mutluZipla(1.6);
      bildir("🔨", t3(S3.binaYapiliyor(binaYapimKalan(d, binaAl(d, y.tur))), lang));
    }
    sonrasi(once); kaydetSimdi(); tazele();
  }, [bildir, kaydetSimdi, koyeDon, lang, mutluZipla, sesiAc, sonrasi, tazele, yerlesIptal]);
  /**
   * 👆 Yerleştirme yüzeyi (kip açıkken tuvalin üstünde; kurallar `YerlesJest`te): gölgenin üstünde başlayan sürükleme
   * gölgeyi kareye oturtarak taşır, başka yerde başlayan haritayı kaydırır, kısa dokunuş gölgeyi o kareye getirir, iki
   * parmak ve fare tekerleği yakınlaştırır.
   */
  const yerlesGoz = (): JestGoz | null => {
    const s = sahneRef.current, c = canvasRef.current;
    if (!s || !c) return null;
    const r = c.getBoundingClientRect();
    return { nokta: (cx, cy) => ekranZeminNoktasi(s.camera, r, cx, cy) };
  };
  const yerlesAralik = (s: CiftlikSahne) => kusUzakAraligi(Math.tan((s.camera.fov * Math.PI) / 360), s.camera.aspect);
  const yerlesYuzey = {
    onPointerDown: (e: RPointerEvent<HTMLDivElement>) => {
      const s = sahneRef.current, y = yerlesRef.current, g = yerlesGoz();
      if (!s || !y || !g || !s.kusBakis) return;
      sesiAc();
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* eski WebView */ }
      yerlesJestRef.current.bas(e.pointerId, e.clientX, e.clientY, y, s.kusBakis, g);
    },
    onPointerMove: (e: RPointerEvent<HTMLDivElement>) => {
      const s = sahneRef.current, y = yerlesRef.current, g = yerlesGoz();
      if (!s || !y || !g || !s.kusBakis) return;
      if (yerlesJestRef.current.kay(e.pointerId, e.clientX, e.clientY, y, s.kusBakis, g, yerlesAralik(s)) === "golge") yerlesYenile();
    },
    onPointerUp: (e: RPointerEvent<HTMLDivElement>) => {
      const y = yerlesRef.current, g = yerlesGoz();
      if (!y || !g) { yerlesJestRef.current.iptal(e.pointerId); return; }
      // Ses yalnız gölge yer değiştirdiyse (gölgeye kaydırmadan dokunup bırakmak sessiz).
      const once = `${y.x},${y.z}`;
      yerlesJestRef.current.birak(e.pointerId, e.clientX, e.clientY, y, g);
      if (`${y.x},${y.z}` !== once) { sfx("kaydir"); yerlesYenile(); }
    },
    onPointerCancel: (e: RPointerEvent<HTMLDivElement>) => yerlesJestRef.current.iptal(e.pointerId),
    onWheel: (e: RWheelEvent<HTMLDivElement>) => {
      const s = sahneRef.current;
      if (s?.kusBakis) yerlesJestRef.current.tekerlek(e.deltaY, s.kusBakis, yerlesAralik(s));
    },
  };
  /** Son büyütme basışının anı: çift basış iki kademe almasın (bağımsız denetim, 22 Kasım 2026). */
  const buyutKilitRef = useRef(0);
  /**
   * ⬆️ Çiftçi'nin penceresinden büyüt (pencere açık kalır: yeni kademe ve sonraki bedel görünür). Basıştan sonra
   * `BUYUT_KILIT_MS` boyunca yeni basış yok sayılır (pencere açık kaldığı için ikinci dokunuş sonraki kademeyi alıyordu).
   */
  const binaBuyutDugme = useCallback((tur: BinaTur) => {
    const s = sahneRef.current, d = durumRef.current;
    const simdi = performance.now();
    if (simdi - buyutKilitRef.current < BUYUT_KILIT_MS) return;
    buyutKilitRef.current = simdi;
    const once = seviyeOf(d.xp);
    if (!binaBuyut(d, tur)) { SES.hayir(); tazele(); return; }
    // 🔨 Büyütme BAŞLADI: iskele binanın (ağılda ayrılan yeni alanın) dışında; bina eski kademesiyle çalışmayı sürdürür,
    // günler sonra sabah büyür ("büyüdü" satırı ve konfeti o sabah: sabah gösterisi).
    const b = binaAl(d, tur)!, bb = binaBoyu(tur, binaYerKademesi(b), b.yon);
    if (s) {
      s.dinamikYenile(d);
      s.parcacik("toz", b.x + bb.en / 2, ZEMIN_Y + 2, b.z + bb.boy / 2, 24);
    }
    SES.tok(); SES.testere();
    bildir("🔨", t3(S3.binaYapiliyor(binaYapimKalan(d, b)), lang));
    sonrasi(once); kaydetSimdi(); tazele();
  }, [bildir, kaydetSimdi, lang, sonrasi, tazele]);

  // ---- sahne kurulumu + döngü --------------------------------------------------
  useEffect(() => {
    const canvas = canvasRef.current, wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    // ⚠️ KENAR YUMUŞATMA HER CİHAZDA AÇIK (öteki 3B oyunlar `mobilKalite()` ile yalnız
    // masaüstünde açıyor): Honor 9X'te bloklu dünyanın her kenarı tırtıklıydı. Telefon
    // GPU'su 4× MSAA'yı karo belleğinde çözer — gerekçe `_ciftlikGoruntu.ts`.
    // 🛗 Asansör örneklerinin (tur 65) tarayıcıda kalmış seçimi: seçim düzeni kalktı (A2 + B1 kalıcı), anahtarlar silinir.
    eskiAsansorSeciminiSil();
    const s = new CiftlikSahne(canvas, harita, true);
    // 🎵 Çiftlik müziği (sayfa bir dokunuşla açıldı — ses kilidi açık; kapalıysa hiçbir şey yapmaz).
    // Ruh ÖNCE kurulur: yoksa ilk HUD tikinde tema değişip oyun bir barlık sönmeyle başlıyordu.
    { const [r, ev] = muzikRuhu(s, durumRef.current); ciftlikMuzik.ruhAyarla(r, ev, true); }
    ciftlikMuzik.baslat();
    sahneRef.current = s;
    // 🛗 A2 tahta asansör: ön salonda ve dinlenme katlarında görünür, kat seçilince iniş oynar.
    const asansorS = asansorBagla(s, () => durumRef.current, () => s.magarada && onSalonMu(katRef.current));
    const boyut = () => ({ w: wrap.clientWidth, h: wrap.clientHeight });
    // 🖼️ Çözünürlük: velinin seçtiği kip (Görevler → Görüntü); değişince örnekleyici yeniden kurulur.
    const dprNe = () => window.devicePixelRatio || 1;
    let ar = goruntuKur(goruntuModu(), s.renderer, boyut, dprNe());
    const goruntuBirak = goruntuDinle((m) => { ar = goruntuKur(m, s.renderer, boyut, dprNe()); });
    let fpsN = 0, fpsT = 0;
    const ro = new ResizeObserver(() => { const b = boyut(); s.boyutla(b.w, b.h); });
    ro.observe(wrap);
    s.boyutla(wrap.clientWidth, wrap.clientHeight);
    const d = durumRef.current;
    s.dinamikYenile(d);
    if (!d.tohum[seciliRef.current ?? "havuc"]) setSeciliTohum(EKIN_SIRASI.find((t) => (d.tohum[t] ?? 0) > 0) ?? null);
    senlikHazirla();
    kesifHazirla();
    etkinlikHazirla();
    const duyuruT = setTimeout(senlikDuyur, 900);
    // 👷 Açılışta (kayıt okunurken) günü geçmiş engel işi bittiyse sabah gösterisi oynamadı: kısa kutlama + ödül satırı.
    // (Liste zamanlayıcının İÇİNDE alınır: geliştirmedeki çift etki çalışmasında ilk zamanlayıcı iptal edilince kaybolmasın.)
    const acilisT = setTimeout(() => {
      const acilisBiten = devEngelAcilistaBiten(d);
      if (!acilisBiten.length) return;
      for (const de of acilisBiten) {
        const e = devEngelBul(de.id);
        if (!e) continue;
        const m = devEngelOrtasi(e);
        s.parcacik("konfeti", m.x, ZEMIN_Y + 2.2, m.z, 30);
        bildir("👷", `${yz(DEV_ENGEL_METIN.kaldirildi)}${de.odun ? ` +${de.odun} 🪵` : ""}${de.tas ? ` +${de.tas} 🪨` : ""}`);
      }
      SES.insa(); sfx("kutlama");
    }, 1400);

    let raf = 0, son = performance.now();
    let panelOnce = false;
    /** Yerleştirme kipinde oyuncunun bir önceki karedeki yeri (ışınlanmayı sezmek için). */
    let yerlesSon: { x: number; z: number } | null = null, yerlesDenetim = 0;
    const hazir = { gece: false };
    const dongu = () => {
      raf = requestAnimationFrame(dongu);
      const now = performance.now();
      // 🎞️ 30 KİLİDİ (`createSakinTempo`): 60'ı tutamayan telefonda kare 16/33/49 ms arasında
      // oynayıp takılıyordu; şimdi her ikinci tazelemede çizilir, kareler düzenli 33 ms.
      if (ar.kilit30() && now - son < KILIT30_MS) return;
      const dtHam = (now - son) / 1000;
      son = now;
      const dt = Math.min(0.1, dtHam);
      const gs = gosteriRef.current, bl = balikRef.current;
      // 🎚️ Ayar paneli bir PENCERE sayılır: açıkken zaman durur, çocuk yürümez; açıldığı an kontroller
      // sıfırlanır (yoksa panel kapanınca çocuk kendiliğinden yürürdü).
      const panel = ayarPaneliAcik();
      if (panel && !panelOnce) {
        joySifirlaRef.current?.();
        tuslarRef.current.clear();
        girdiRef.current = { x: 0, z: 0 };
        yolRef.current = null;
        basiliRef.current = false;
        clearInterval(tekrarRef.current);
      }
      panelOnce = panel;
      let durgun = durgunMu({ modal: !!modalRef.current || panel, soru: !!soruRef.current, sinema: !!gs, balik: !!bl, gizli: document.hidden });
      // 🌑 Köy geçişinin kararma adımı sürerken pencere/soru/ara sahne açılırsa geçiş bırakılır, perde açılır (ekran kararık
      // kalmasın); çocuk yolda durur, pencere kapanınca yürürse geçiş yeniden başlar.
      if (durgun) sahneRef.current?.gecisIptal();
      if (!document.hidden) gunlukTik(gunlukRef.current, dt, gunlukYeri(sahneRef.current), durgun);
      // Saat (soru/pencere açıkken durur). 🦅 Bina yerleştirme kipinde de durur: çocuk yer düşünürken gece gelip kipi
      // kapatmasın (denetçi, 24 Kasım 2026).
      if (!durgun && !yerlesKilidiRef.current()) {
        d.saat += dt / gunSuresiSn(d.oyunModu);
        if (d.saat >= 1 && !hazir.gece) { hazir.gece = true; d.saat = 1; uyu(true); }
      }
      if (d.saat < 1) hazir.gece = false;
      // Girdi: klavye + joystick, yoksa dokunuş yolu.
      let vx = girdiRef.current.x, vz = girdiRef.current.z;
      const T = tuslarRef.current;
      if (T.has("ArrowLeft") || T.has("KeyA")) vx -= 1;
      if (T.has("ArrowRight") || T.has("KeyD")) vx += 1;
      if (T.has("ArrowUp") || T.has("KeyW")) vz -= 1;
      if (T.has("ArrowDown") || T.has("KeyS")) vz += 1;
      const m = Math.hypot(vx, vz);
      if (m > 1) { vx /= m; vz /= m; }
      // 📷 Kontroller KAMERAYA göre: madende dik ekranda kamera 90° döner; "yukarı" yine ekranın yukarısı.
      const yaw = s.kameraYaw;
      if (yaw !== 0 && m > 0) { const c = Math.cos(yaw), sn = Math.sin(yaw); [vx, vz] = [vx * c + vz * sn, -vx * sn + vz * c]; }
      // 🦅 Yerleştirme kipinde çocuk yürümez (kuşbakışı; parmak gölgeyi ve haritayı taşır).
      if (durgun || yerlesKilidiRef.current()) { vx = 0; vz = 0; yolRef.current = null; }
      if (m > 0.1) yolRef.current = null;
      // Olta: hareket edince toplanır; ısırık ve "kaçtı" zamanları.
      const o = oltaRef.current;
      if (o && durgun) { o.isirma += dtHam * 1000; o.bitis += dtHam * 1000; }
      else if (o) {
        if (m > 0.1) oltaBirak();
        else if (o.evre === "bekle" && now >= o.isirma) { o.evre = "isirdi"; o.bitis = now + o.pencere; s.oltaIsir(); SES.isir(); titre("orta"); }
        else if (o.evre === "isirdi" && now > o.bitis) {
          oltaBirak(); SES.kacti();
          ucur(s.oyuncuX, ZEMIN_Y + 1.9, s.oyuncuZ, m2(M2.balikKacti, lang));
        }
      }
      const y = yolRef.current;
      if (!durgun && m <= 0.1 && y) {
        const kalan = Math.hypot(y.hx - s.oyuncuX, y.hz - s.oyuncuZ);
        const ulasti = y.hedef ? kalan < (y.hedef.tur === "kare" ? 1.15 : y.hedef.tur === "evici" ? 0.3 : 1.35) : kalan < 0.25;
        if (ulasti || !y.yol.length) {
          yolRef.current = null;
          if (y.hedef?.tur === "evici") {
            // Eşyanın önünde dur, ona dön, sonra iş.
            const e = y.hedef.esya, o = s.evDunya((e.alan[0] + e.alan[2]) / 2, (e.alan[1] + e.alan[3]) / 2);
            s.yuzunuDondur(o.x, o.z);
            eylemYap(y.hedef);
          } else if (y.hedef) { s.yuzunuDondur(y.hx, y.hz); eylemYap(y.hedef); }
        } else {
          const n = y.yol[0];
          const tx = n.x + 0.5 - s.oyuncuX, tz = n.z + 0.5 - s.oyuncuZ, tm = Math.hypot(tx, tz);
          if (tm < 0.2) y.yol.shift();
          else { vx = tx / tm; vz = tz / tm; }
        }
      }
      const sen = senlikRef.current;
      // Kaşık: yumurta düşünce bir an durur (alıp devam eder); çuval: yürüme yok, zıplama var.
      if ((sen?.tur === "kasik" && sen.donmaT > 0) || sen?.tur === "cuval") { vx = 0; vz = 0; }
      // ⚡ 🏃 Hız gücü hızlandırır; Sakin'de çubuk boşken çocuk esner, biraz yavaş yürür.
      const hiz = CIFTLIK_HIS.YURUME_HIZI * (s.binis ? AT_HIZ : 1) * (aktifGuc(d) === "hiz" ? HIZ_KAT : 1)
        * (d.oyunModu === "sakin" && yorgunMu(d) ? YORGUN_YURUYUS : 1)
        // 🪵 Kuru dal sepete düştüyse (Macera/Kahraman) yarım saniye sersem: yürüyemez.
        * (performance.now() < sersemRef.current ? 0 : 1);
      // 🪑 Masada oturmak enerjiyi yavaşça doldurur.
      const konumOnce = { x: s.oyuncuX, z: s.oyuncuZ };   // 🪧 levhalı taşçığa yaklaşma sınırı bundan ölçülür
      s.oyuncuIlerlet(vx * hiz, vz * hiz, durgun ? 0 : dt);
      // Kapı eşiğini geçen çocuk dışarı çıkar (düğmeyi aramasın).
      if (s.icerde && evdenCiktiMi(s.oyuncuX - EV_ICI.x0, s.oyuncuZ - EV_ICI.z0)) { s.evdenCik(); yolRef.current = null; SES.kapi(); }
      // Mağara: giriş eşiğinden geçen yukarı (tepedeki ağza) çıkar; böceğe değmek onu yakalar.
      // ♨️ Hamam: duş alındıysa ve çocuk havuzun içindeyse dinlenir; süre dolunca enerji tamamlanır.
      if (!durgun && s.hamamAdim === 2 && s.hamamHavuzda()) {
        hamamSureRef.current += dt;
        if (Math.random() < dt * 7) s.parcacik("su", s.oyuncuX + (Math.random() - 0.5) * 1.2, ZEMIN_Y + 0.1, s.oyuncuZ + (Math.random() - 0.5) * 1.2, 2);
        if (hamamSureRef.current >= HAMAM_DINLENME_SN) {
          hamamSureRef.current = 0;
          s.hamamAdimAyarla(3);
          const dolan = hamamKullan(d);
          if (dolan) { sfx("kutlama"); mutluZipla(2.6); bildir("♨️", m2(M2.hamamDinlendin, lang)); tazele(); }
        }
      }
      if (s.muzedenCiktiMi()) { s.muzedenCik(); yolRef.current = null; SES.kapi(); }
      // ⬆️ Giriş merdiveni: maden katından ön salona (kuyu ağzının önü), ön salondan köye (maden ağzının önü).
      if (s.magaradanCiktiMi()) {
        if (onSalonMu(katRef.current)) { s.magaradanCik(); magaraDurumCik(d); katRef.current = null; vurusRef.current = null; yolRef.current = null; SES.kapi(); }
        // 🧨 Açık soru varken eşikte beklenir: soru görünür kapanınca (≈2 sn) çocuk kendiliğinden çıkar.
        else if (madenSorusuBekletir(s.oyuncuX, s.oyuncuZ)) s.oyuncuZ = Math.min(s.oyuncuZ, MAGARA.z0 + MAGARA.der + 0.4);
        else salonaGir("merdiven");
      }
      // Yayla: güneyden çıkan çiftliğe döner; kapıya gelince soru; bütün sürü çayırdaysa tamam.
      if (s.yaylada) {
        const yr = yaylaRef.current;
        if (s.yayladanCiktiMi()) { s.yayladanDon(); yaylaRef.current = null; yolRef.current = null; SES.kapi(); }
        else if (yr && !durgun) {
          if (!yr.kapiAcik && !yr.soruldu && s.yaylaYerelZ() < yr.yol.kapiZ + 2.3) {
            yr.soruldu = true;
            yolRef.current = null;
            if (!soruBaslat("coban", {})) { yr.kapiAcik = true; s.yaylaKapiAc(); }
          }
          if (!yaylaBugunMu(d) && s.yaylaSuruVardi()) {
            const once = seviyeOf(d.xp);
            const r = yaylaTamam(d, yr.dogru);
            sfx("kutlama"); mutluZipla(4);
            s.parcacik("konfeti", s.oyuncuX, ZEMIN_Y + 1.5, s.oyuncuZ, 30);
            bildir("⛰️", m2(M2.yaylaTamam, lang));
            if (r.bonusYun) odulDunya(s.oyuncuX, ZEMIN_Y + 1, s.oyuncuZ, "🧶", "sepet", r.bonusYun);
            sonrasi(once);
          }
        }
      }
      // 🛤️ Köy yolu: köprünün ötesinden kuzeye çıkan yolun ucuna yürüyen çocuk köye girer (düğme yok, yürümek yeter).
      if (!durgun && s.koyYoluSonu()) {
        yolRef.current = null;
        s.koyYoldan = true;
        s.koyGuncelle(kesilenKutukler(d), d.onarim, d.koyGezi.sandik);
        s.koyeGir("giris", true);
        SES.kapi();
        // Ara sahne bu karede başladıysa karenin geri kalanı da durgun (anıt kutlaması, pencere açılmaz). Sahnede çocuk
        // durur: içeri yürüyüşü (ekranın altından) yerinde biter, yoksa durgun oyunda kenarın ötesinde kalırdı.
        if (koyIlkGiris()) { s.sekmeTamamla(); durgun = true; }
        // Biten bir anıt varsa ara sahnesi hemen başlar: giriş kutusu ışık gösterisinin üstünü örtmesin.
        else if (!d.sayac.anitKutla) bildir("🏘️", m2(M2.koyYolGiris, lang));
        tazele();
      }
      // 🏘️ Dağ Köyü: güneyden çıkan çiftliğe döner. Usta ve hamam durumu sahneye her karede bildirilir.
      s.koyEkAyarla(d.insaat?.id ?? null, hamamVarMi(d), kesikAgaclar(d));
      s.ciftlikAgacAyarla(kesikCiftlikAgaclari(d));
      if (s.koyde) {
        if (!durgun && s.koydenCiktiMi()) { s.koydenCik(true, true); yolRef.current = null; SES.kapi(); }
        else if (!durgun && !gosteriRef.current && d.sayac.anitKutla && !modalRef.current) {
          // ✨ Usta işini bitirdi: çocuk köye gelince anıt GÖZÜNÜN ÖNÜNDE ışıldar (okumayan da görsün). Köye girişin içeri
          // yürüyüşü sürüyorsa yerinde biter (ara sahnede çocuk kenarın ötesinde kalmasın).
          s.sekmeTamamla();
          const biten = ONARIMLAR[d.sayac.anitKutla - 1];
          d.sayac.anitKutla = 0;
          if (biten) {
            s.anitKutla(biten.id);
            SES.insa(); sfx("kutlama"); mutluZipla(3.4);
            const sid = anitSahnesi(biten.id), yeni = sahneGor(d, sid);
            const anitBildir = () => bildir(biten.ikon, m2(M2.anitOnarildi(adi(biten, lang), cdil(biten.odul, biten.odulEn, lang)), lang));
            // 🎬 İlk kez: pencere değil KÖYDE ara sahne (`anitOlayi`). Kamera ışıldayan anıta kayar; o sahnede
            // konuşan köylüler kendi tezgâhından anıtın yanına yürür, Bilge Baykuş gökten süzülüp kaideye konar
            // (hepsi ışık gösterisiyle aynı anda); herkes yerine varınca konuşurlar.
            // Çocuk nerede duruyorsa dursun köylüler onun içine yürümez, durakları ona değmez (köy yereli).
            const cocuk = { x: s.oyuncuX - KOY.x0, z: s.oyuncuZ - KOY.z0 };
            if (!(yeni && olayOynat(anitOlayi(biten.id, cocuk), anitBildir))) {
              // Sahne önceden görüldüyse yalnız kamera birkaç saniye ışıldayan anıtta kalır (sinema yuvası: kare
              // döngüsüne bağlı, çıplak zamanlayıcı yok), sonra çocuğa döner.
              // Ödül bildirimi ara sahnede sahne BİTİNCE gelir (üstteki kutu ışık gösterisini örtüyordu); burada hemen.
              anitBildir();
              const an = KOY_ANITLARI[biten.id];
              let anT = 0;
              sinemaBaslat({
                kare: (sn) => { anT += sn; },
                odak: () => ({ x: KOY.x0 + an.x + 0.5, z: KOY.z0 + an.z + 0.5 }),
                bitti: () => anT >= ANIT_KAMERA_SN,
                bitir: () => {},
                sonra: () => {},
                bilgi: () => ({ adim: anT >= ANIT_KAMERA_SN ? 1 : 0, toplam: 1 }),
                araSahne: true,
              });
            }
            tazele();
          }
        }
        // 🧑‍🍳 Tezgâh ustaları: yakındaysan işlerinin sesi duyulur; satıcılar seslenir (konuşma balonu).
        if (s.koyde && s.tezgahOlaylari.length) {
          for (const tid of s.tezgahOlaylari.splice(0)) {
            const ty = tezgahciYeri(tid), wx = KOY.x0 + ty.x, wz = KOY.z0 + ty.z;
            const uzakT = Math.hypot(s.oyuncuX - wx, s.oyuncuZ - wz);
            if (uzakT > 8 || durgun) continue;
            if (tid === "demirci") SES.ors();
            else if (tid === "madenci") SES.kaz();
            else if (tid === "marangoz") SES.testere();
            else {
              const soz = lang === "en" ? TEZGAHCILAR[tid].sozlerEn : TEZGAHCILAR[tid].sozler;
              if (uzakT < 6 && soz.length) { SES.pitir(); ucur(wx, ZEMIN_Y + 2.7, wz, soz[Math.floor(Math.random() * soz.length)], "#ffffff"); }
            }
          }
        }
        // 🔨 Ustanın çekici: yakındaysan "tak tak" duyulur.
        if (s.koyde && d.insaat && s.ustaVurus !== ustaVurusRef.current) {
          ustaVurusRef.current = s.ustaVurus;
          const ua = KOY_ANITLARI[d.insaat.id as OnarimId];
          if (ua && Math.hypot(s.oyuncuX - KOY.x0 - ua.x - 0.5, s.oyuncuZ - KOY.z0 - ua.z - 0.5) < 9) SES.tok();
        }
      }
      // 🔨 Marangoz çalışıyor: çiftlikte yakındaysan (≈ 8 blok) iş sesi. İskelede çekiç "tak", her dördüncüde testere;
      // kayada balyoz "güm", her üçüncüde kaya kırılır; ağaçta ve kökte balta "tok", her dördüncüde testere.
      if (s.ciftciVurus !== ciftciVurusRef.current) {
        ciftciVurusRef.current = s.ciftciVurus;
        // Güç uzaklıkla azalır (`yapimSesGucu`: 2 blok içinde tam, menzilin ucunda 0,2).
        if (s.ciftlikte && !durgun) SES.isSesi(s.ciftciIsTuru, s.ciftciVurus, yapimSesGucu(Math.hypot(s.oyuncuX - s.ciftciX, s.oyuncuZ - s.ciftciZ)));
      }
      // Fısıltı Ormanı: güneyden çıkan adaya döner; gözlem olayları ve toplama.
      if (s.ormanda) {
        const o = ormanRef.current;
        if (s.ormandanCiktiMi()) { s.ormandanCik(); ormanRef.current = null; yolRef.current = null; SES.kapi(); }
        else if (o && !durgun) {
          for (const e of s.ormanOlaylari()) {
            const h = ORMAN_HAYVANLARI[e.id];
            if (e.tur === "kac") {
              const n = ormanKacti(d, e.id);
              sfx("hopla");
              ucur(e.x, ZEMIN_Y + 1.3, e.z, m2(n >= KACIS_AZAMI ? M2.hayvanKacisYavas(h.ikon) : M2.hayvanKacti(h.ikon), lang));
              continue;
            }
            const once = seviyeOf(d.xp);
            const r = ormanHayvanGor(d, e.id);
            if (!r) continue;
            kelimeSoyle(h.ikon);
            sfx("topla"); mutluZipla(3);
            ucur(e.x, ZEMIN_Y + 1.6, e.z, `${h.ikon} ${adi(h, lang)}!`, "#ffd84a");
            odulDunya(e.x, ZEMIN_Y + 1, e.z, "🪙", "altin", paraSayisi(r.altin));
            bildir(h.ikon, m2(r.yeni ? M2.yeniDefter(adi(h, lang)) : M2.gorundu(adi(h, lang)), lang));
            sonrasi(once);
          }
          const od = ormanBugun(d.orman, d.gun);
          const yr = s.ormanYerel();
          for (let i = 0; i < o.toplama.length; i++) {
            const t = o.toplama[i];
            if (od.toplanan.includes(i) || Math.hypot(t.x + 0.5 - yr.x, t.z + 0.5 - yr.z) > 0.75) continue;
            const once = seviyeOf(d.xp);
            const r = ormanTopla(d, o, i);
            if (!r) continue;
            const T = ORMAN_TOPLAMA[r.tur];
            const wx = ORMAN.x0 + t.x + 0.5, wz = ORMAN.z0 + t.z + 0.5;
            s.ormanKur(o, new Set(od.toplanan), acilisVarMi(d.koySepet, "derin"));
            sfx("topla");
            if (r.tur === "mantar") { odulDunya(wx, ZEMIN_Y + 0.6, wz, "🍄", "sepet", 1); kelimeSoyle("🍄"); }
            else {
              odulDunya(wx, ZEMIN_Y + 0.6, wz, "🪙", "altin", paraSayisi(r.altin));
              ucur(wx, ZEMIN_Y + 1.4, wz, `${T.ikon} +${r.altin} 🪙`, r.tur === "kozalak" ? "#ffd84a" : undefined);
              if (r.tur === "cicek") kelimeSoyle("🌼"); else s.parcacik("altin", wx, ZEMIN_Y + 0.6, wz, 18);
            }
            sonrasi(once);
            break;
          }
        }
      }
      // Gölge Mağarası: vuruşlar, merdiven, soru kapısı. ⚠️ Pencere/soru açıkken gölgecikler DURUR.
      s.golgeDur = durgun;
      if (s.golgede) {
        const g = golgeRef.current;
        if (s.golgedenCiktiMi()) { ormanaDon(); yolRef.current = null; SES.kapi(); }
        else if (g && !durgun) {
          for (const e of s.golgeOlaylari()) {
            if (s.korumaT > 0) continue;
            g.kalp -= 1;
            s.korumaT = KALP_KORUMA;
            s.itil(e.x, e.z);
            sfx("carp");
            ucur(s.oyuncuX, ZEMIN_Y + 1.8, s.oyuncuZ, "💔");
            if (g.kalp <= 0) {
              // CEZA YOK: ormanda uyanır, topladığı ✨ ve en derin kat kalır.
              bildir("😴", m2(M2.yoruldun, lang));
              ormanaDon();
              break;
            }
          }
          if (golgeRef.current === g && !g.merdiven && s.golgeHepsiDost()) {
            if (g.k.soru && !g.soruldu) {
              g.soruldu = true;
              yolRef.current = null;
              if (!soruBaslat("golge", {})) { g.merdiven = true; s.golgeMerdivenAc(); bildir("⬇️", m2(M2.merdivenAcildi, lang)); }
            } else if (!g.k.soru) {
              g.merdiven = true;
              s.golgeMerdivenAc();
              sfx("kilit");
              bildir("⬇️", m2(M2.hepsiDostMerdiven, lang));
            }
          }
          if (golgeRef.current === g && g.merdiven && s.golgeMerdivende()) {
            const once = seviyeOf(d.xp);
            const r = golgeKatGecti(d, g.kat);
            if (r.sonKat) {
              sfx("kutlama"); mutluZipla(4.5);
              bildir("🏆", m2(M2.golgeSon(r.altin, r.toz), lang));
              ormanaDon();
            } else {
              SES.kapi();
              golgeBaslat(g.kat + 1);
              bildir("🔦", m2(M2.golgeKat(g.kat + 1, g.kat + 1 === 5 || g.kat + 1 === 10), lang));
            }
            sonrasi(once);
          }
        }
      }
      // Ateşböceği Korusu: böceğin yanından geçmek onu kavanoza alır; güneyden çıkılır.
      if (s.korude) {
        if (s.korudanCiktiMi()) { ormanaDon(); yolRef.current = null; SES.kapi(); }
        else if (koruRef.current && !durgun) {
          for (const i of s.koruBocekleri()) {
            const p = s.koruBocekKonumu(i);
            if (!p || Math.hypot(p.x - s.oyuncuX, p.z - s.oyuncuZ) > 0.85) continue;
            const once = seviyeOf(d.xp);
            const toz = koruTopla(d, i);
            s.koruBocekAl(i);
            if (toz) {
              odulDunya(p.x, ZEMIN_Y + p.y, p.z, "✨", "maden", toz);
              tone(1320 + koruBugun(d.golge, d.gun).toplanan.length * 40, 0.12, "sine", 0, 0.05);
              if (koruBugun(d.golge, d.gun).toplanan.length === KORU_BOCEK) bildir("✨", m2(M2.atesbocekleri, lang));
            }
            sonrasi(once);
            break;
          }
        }
      }
      // Mercan Koyu: çöpün yanından geçmek onu toplar; canlının yanına yüzmek onu tanır.
      if (s.mercanda) {
        if (s.mercandanCiktiMi()) { s.mercandanCik(); mercanRef.current = null; yolRef.current = null; sfx("hopla"); }
        else if (!durgun) {
          const y = s.mercanYerel();
          coplar: for (let i = 0; i < MERCAN_YERLERI.length; i++) for (let k = 0; k < 3; k++) {
            const c = MERCAN_YERLERI[i].coplar[k];
            if (d.mercan.cop.includes(i * 3 + k) || Math.hypot(c.x + 0.5 - y.x, c.z + 0.5 - y.z) > 0.8) continue;
            const once = seviyeOf(d.xp);
            const r = copTopla(d, i, k);
            if (!r) continue;
            const wx = MERCAN.x0 + c.x + 0.5, wz = MERCAN.z0 + c.z + 0.5;
            s.mercanKur(d.mercan);
            sfx("topla");
            odulDunya(wx, ZEMIN_Y + 0.6, wz, "🪙", "altin", 1);
            ucur(wx, ZEMIN_Y + 1.3, wz, m2(M2.toplandi(["🧴", "🥫", "🛍️"][k]), lang));
            if (r.iyilesti) {
              const m = MERCAN_YERLERI[i];
              sfx("kutlama"); mutluZipla(3.5);
              s.parcacik("konfeti", MERCAN.x0 + m.x + 1, ZEMIN_Y + 1, MERCAN.z0 + m.z + 1, 28);
              bildir("🪸", m2(M2.mercanIyilesti(MERCAN_ODUL.iyilesen), lang));
            }
            if (r.koy) setTimeout(() => bildir("🌈", m2(M2.mercanTertemiz, lang)), 1400);
            sonrasi(once);
            break coplar;
          }
          for (const c of s.mercanCanliKonumlari()) {
            if (Math.hypot(c.x - s.oyuncuX, c.z - s.oyuncuZ) > TANIMA_YAKIN) continue;
            const once = seviyeOf(d.xp);
            const r = resifTani(d, c.id);
            if (!r) continue;
            const t = CANLILAR[c.id];
            // 🐢'nin Türkçe kaydı "yavaş" kavramına bağlı: Türkçede söylenmez.
            if (!(c.id === "kaplumbaga" && lang === "tr")) kelimeSoyle(t.ikon);
            ucur(c.x, ZEMIN_Y + 1.6, c.z, `${t.ikon} ${adi(t, lang)}!`, "#ffd84a");
            odulDunya(c.x, ZEMIN_Y + 1, c.z, "🪙", "altin", paraSayisi(r.altin));
            if (r.yeni) bildir(t.ikon, m2(M2.yeniDefter(adi(t, lang)), lang));
            sonrasi(once);
          }
        }
      }
      // Taş Bahçesi: taşa dayanarak yürümek iter; tablalar dolunca kapı; kuzey kapıdan sonraki oda.
      if (s.bulmacada) {
        const b = bulmacaRef.current;
        if (s.bulmacadanCiktiMi()) { ormanaDon("bahce"); yolRef.current = null; SES.kapi(); }
        else if (b && !durgun) {
          const r = s.bulmacaYuruIt(vx, vz, dt);
          if (r?.itildi) { sfx("kaydir"); if (r.doldu) bulmacaCozum(); else bulmacaSikismaBak(); }
          if (s.bulmacaKapidanGectiMi()) {
            SES.kapi();
            // 🦉 Günün yeni oda payı doldu (`BAHCE_GUNLUK`): bahçeden çıkılır, baykuş yarının havasını söyler; kalanı yarın.
            if (b.no + 1 < ODA_SAYISI && bahceBugunBittiMi(durumRef.current.bulmaca, durumRef.current.gun)) {
              ormanaDon("bahce");
              const h = yarinHavasi(durumRef.current);
              sfx("kutlama");
              window.setTimeout(() => bildir("🦉", m2(M2.baykusHava(h), lang)), 600);
            } else if (b.no + 1 < ODA_SAYISI) { bulmacaBaslat(b.no + 1); bildir("🪨", m2(M2.oda(b.no + 2, !!odaKur(b.no + 1).soru), lang)); }
            else { ormanaDon("bahce"); bildir("🏆", m2(M2.sonOda, lang)); }
          }
        }
      }
      // Kaçan tavuklar: yanından geçmek kümese yollar.
      if (!durgun && !s.icerde && !s.magarada && !s.yaylada) {
        for (const t of s.kacakKonumlari()) {
          if (Math.hypot(t.x - s.oyuncuX, t.z - s.oyuncuZ) > 0.95) continue;
          const once = seviyeOf(d.xp);
          const r = tavukYakala(d, t.id);
          s.kacakDon(t.id); SES.tavuk();
          if (r?.hepsi) {
            sfx("kutlama");
            bildir("🐔", m2(M2.tavuklarKumeste(r.yumurta), lang));
            odulDunya(t.x, ZEMIN_Y + 0.8, t.z, "🥚", "sepet", r.yumurta);
          } else ucur(t.x, ZEMIN_Y + 1.2, t.z, m2(M2.kumese, lang));
          sonrasi(once);
          break;
        }
      }
      // Şenlik oyunları (yarış, labirent, kardan adam).
      const st = senlikRef.current;
      if (st && (st.tur === "kasik" || st.tur === "cuval")) {
        // Pıtırcık rakipler parkurda koşar (en çok 3 dost).
        const gec = (performance.now() - st.t0) / 1000;
        dostlar(d).slice(0, 3).forEach((id, i) => {
          const x = Math.min(PARKUR.bit + 0.6, PARKUR.bas + gec * (st.tur === "kasik" ? 1.1 + i * 0.18 : 0.9 + i * 0.15));
          s.pitirKonumla(id, x, PARKUR.z + (i - 1) * 0.55 + 0.9, st.tur === "cuval" ? Math.abs(Math.sin(gec * 6 + i)) * 0.3 : 0, x < PARKUR.bit ? 1 : 0);
        });
      }
      if (st?.tur === "kasik" && !durgun) {
        const donus = Math.abs(Math.atan2(Math.sin(s.yon - st.yon), Math.cos(s.yon - st.yon))) / Math.max(1e-3, dt);
        st.yon = s.yon;
        if (st.donmaT > 0) st.donmaT -= dt;
        st.sallanti = kasikSallanti(st.sallanti, s.yuruyusHizi, Math.min(3, donus) * 0.25, dt);
        if (st.sallanti > 1) {
          st.dusme += 1; st.sallanti = 0.25; st.donmaT = 0.9;
          s.parcacik("altin", s.oyuncuX + Math.sin(s.yon) * 0.5, ZEMIN_Y + 0.3, s.oyuncuZ, 10);
          ucur(s.oyuncuX, ZEMIN_Y + 1.8, s.oyuncuZ, m2(M2.yumurtaDustu, lang));
          tone(300, 0.12, "triangle", 0, 0.07);
        }
        if (s.oyuncuX >= PARKUR.bit) senlikBitir("kasik", kasikDerece(st.dusme), m2(st.dusme ? M2.kasikDustu(st.dusme) : M2.hicDusmedi, lang));
      }
      if (st?.tur === "cuval") {
        if (s.oyuncuX < st.hedefX) { s.oyuncuX = Math.min(st.hedefX, s.oyuncuX + dt * 4.5); s.oyuncuZ += (PARKUR.z - s.oyuncuZ) * Math.min(1, dt * 4); s.yon = Math.PI / 2; }
        if (s.oyuncuX >= PARKUR.bit) senlikBitir("cuval", cuvalDerece((performance.now() - st.t0) / 1000));
      }
      if (st?.tur === "labirent" && s.labirentte && !durgun) {
        const yr = s.labirentYerel();
        if (yr.z < -0.2) {
          const T = TEZGAHLAR[0];
          s.labirenttenCik(T.x + 0.5, T.z + 1.6);
          senlikBitir("labirent", labirentDerece(st.bulunan.size), m2(M2.labirentBuldun(st.bulunan.size), lang));
        } else if (yr.z > LABIRENT.n + 0.4) {
          const T = TEZGAHLAR[0];
          s.labirenttenCik(T.x + 0.5, T.z + 1.6);
          senlikRef.current = null;
          bildir("🌽", m2(M2.labirentCikti, lang));
        } else {
          for (const k of st.L.kapilar) {
            if (st.acik.has(k) || st.soruldu.has(k)) continue;
            const p = s.labirentDunya(k);
            if (Math.hypot(p.x - s.oyuncuX, p.z - s.oyuncuZ) < 1.25) {
              st.soruldu.add(k); yolRef.current = null;
              if (!soruBaslat("labirent", { hucre: k })) { st.acik.add(k); s.labirentKur(st.L, st.acik, st.bulunan); }
              break;
            }
          }
          for (const hz of st.L.hazineler) {
            if (st.bulunan.has(hz)) continue;
            const p = s.labirentDunya(hz);
            if (Math.hypot(p.x - s.oyuncuX, p.z - s.oyuncuZ) < 0.75) {
              st.bulunan.add(hz);
              s.labirentKur(st.L, st.acik, st.bulunan);
              SES.bulundu(); d.altin += 5;
              ucur(p.x, ZEMIN_Y + 1.4, p.z, m2(M2.kestaneBuldun, lang), "#ffd84a");
              odulDunya(p.x, ZEMIN_Y + 0.8, p.z, "🪙", "altin", 1);
            }
          }
        }
      }
      const kOy = kardanOyunu();
      if (kOy && !durgun) {
        // ⛄ Taşınan top çocuğun önünde yuvarlanır ve büyür. Yapışmak ve kaideye koymak DÜĞMEYLE (`kardanEylem`):
        // eskiden yakınlaşınca kendiliğinden oluyordu, ıskalayan çocuk ne olduğunu anlamıyordu (21 Kasım 2026).
        // Çiftlikten (köy, ev, yayla, maden…) ya da kardan alanından çıkınca top bırakılır (`kardanKare`); bırakılan top
        // kendi başlangıç yerine yuvarlanarak döner (`kardanTopDonus`). Halka yalnız kardan kipinde (`kardanKipi`).
        kardanKare(kOy, { x: s.oyuncuX, z: s.oyuncuZ, yon: s.yon }, s.olayAlanindaMi("ciftlik"));
        kardanTopDonus(kOy, dt);
        kardanCiz(kOy, { halka: kardanKipi(kOy) });
      }
      // Elma yağmuru: yakalananlar. ⚠️ Soru/pencere açıkken KUYRUKTA BEKLER: elma
      // sahnede düşmeye devam ediyor, altın elma o sırada yakalanırsa açık soruyu eziyordu.
      // "Yere değdi" sesi o anın sesidir: soru açıkken biriktirilmez (sonra hepsi birden çalardı).
      if (durgun && s.elmaOlaylari.some((e) => e.tur === "yere")) s.elmaOlaylari = s.elmaOlaylari.filter((e) => e.tur !== "yere");
      while (!durgun && s.elmaOlaylari.length) {
        const e = s.elmaOlaylari.shift()!;
        const ikon = meyveIkon(e.meyve);
        if (e.tur === "yere") { SES.tok(); continue; }
        // Sallamanın kendi meyvesi (zaten sayıldı): yerden sepete uçar.
        if (e.tur === "oto") { odulDunya(e.x, ZEMIN_Y + 0.4, e.z, ikon, "sepet", 1); continue; }
        // 🤢 / 🪵 Kaçınılacak şey sepete girdi: hiçbir şey ALINMAZ (ceza yok), seri bozulur. Dal "tok"
        // der; Macera/Kahraman'da çocuk yarım saniye sersemler (yıldızlar) — Sakin'de durmaz.
        if (e.tur === "curuk") { havaSeriRef.current = 0; ucur(e.x, ZEMIN_Y + 2.3, e.z, m2(M2.curuk, lang)); SES.iyy(); continue; }
        if (e.tur === "dal") {
          havaSeriRef.current = 0;
          ucur(e.x, ZEMIN_Y + 2.3, e.z, m2(M2.dal, lang));
          SES.tok(); SES.dal();
          if (d.oyunModu !== "sakin") { sersemRef.current = performance.now() + SERSEM_MS; s.parcacik("parilti", s.oyuncuX, ZEMIN_Y + 2.1, s.oyuncuZ, 8); }
          s.sars(0.18);
          continue;
        }
        if (e.tur === "soruAday") { soruAdayIsle(e.anahtar, e.meyve, !!e.altin); continue; }
        if (e.tur === "soruHazir") { tablaBaslat(e.anahtar, e.x, e.z); continue; }
        if (e.tur === "soruVaris") { tablaVaris(e.anahtar, e.tabla ?? -1); continue; }
        if (e.tur === "bitti") {
          SES.kucul(); havaSeriRef.current = 0; yakalamaBitti(e.anahtar);
          // Gösteri bitti: el sıkışması yarım kalan soru sonrakileri kilitlemesin.
          if (soruBekleyenRef.current?.anahtar === e.anahtar) soruBekleyenRef.current = null;
          continue;
        }
        const once = seviyeOf(d.xp);
        if (e.tur === "hava") {
          // ✨ HAVADA: parlak meyve, ×2 — üst üste yakaladıkça perde tırmanır.
          const n = havadaYakala(d, e.meyve);
          havaSeriRef.current += 1;
          const yk = yakalamaRef.current;
          if (yk && yk.anahtar === e.anahtar) yk.yakalanan += 1;
          sfx("topla", { seri: havaSeriRef.current });
          s.parcacik("altin", e.x, ZEMIN_Y + 2.1, e.z, 10);
          ucur(e.x, ZEMIN_Y + 2.6, e.z, m2(havaSeriRef.current >= 3 ? M2.havaSeri(n, ikon, havaSeriRef.current) : M2.sepette(n, ikon), lang), "#ffd84a");
          // Yakalanan meyve BAŞTAKİ SEPETE girer (sahnede sepet zıplar); sepet ekrandaki sepete gösteri
          // bitince TEK uçuşla boşalır (`yakalamaBitti`) — her yakalamada ekranı kaplayan resim uçmasın.
          if (!yk || yk.anahtar !== e.anahtar) odulDunya(e.x, ZEMIN_Y + 1.3, e.z, ikon, "sepet", n);
        } else if (e.tur === "yerden") {
          yerdenTopla(d, e.meyve);
          SES.varis(1); ucur(e.x, ZEMIN_Y + 1.4, e.z, `+1 ${ikon}`);
          odulDunya(e.x, ZEMIN_Y + 0.6, e.z, ikon, "sepet", 1);
        } else if (e.tur === "altin") {
          // Soru elması sepete girdi ya da doğru tablaya indi: doğruysa 3, değilse 1 (ceza yok).
          const dogru = e.dogru === true;
          const n = altinElma(d, dogru, e.meyve);
          if (dogru) {
            sfx("kutlama"); s.parcacik("altin", e.x, ZEMIN_Y + 1, e.z, 22); s.parcacik("konfeti", e.x, ZEMIN_Y + 1.6, e.z, 18);
            // Sıradan yağmur elması soruyla SEPETE girdi: "havada yakaladın" sayısına girer.
            const yk = yakalamaRef.current;
            if (!e.altin && yk && yk.anahtar === e.anahtar) yk.yakalanan += 1;
          }
          else SES.varis(3);
          ucur(e.x, ZEMIN_Y + 0.2, e.z + 2.6, dogru ? m2(M2.altinMeyve(!!e.altin, ikon, n), lang) : `+${n} ${ikon}`, dogru ? "#ffd84a" : undefined);
          odulDunya(e.x, ZEMIN_Y + 0.2, e.z + 1, ikon, "sepet", n);   // levhanın önünden geçmesin
          const t = tablaRef.current;
          if (t && t.anahtar === e.anahtar) setTimeout(() => tablaKapat(t), 900);
        }
        sonrasi(once);
      }
      // 🎯 Düşerken soru: şıklar ses bitince açılır (elma o sırada süzülüyor); cevap elma sepet
      // hizasına VARINCA okunur (`soruVaris`).
      const tq = tablaRef.current;
      if (!durgun && tq && !tq.bitti && !tq.acik) {
        const simdi = performance.now();
        if (soruAcikMi({ simdi, baslangic: tq.baslangic, sesBitis: tq.sesBitis })) {
          tq.acik = true; tq.acikAt = simdi; s.tablaAc(); SES.tabla(); tablaHudYaz(tq);
        }
      }
      // 🧨 Madende soru: şıklar ses bitince açılır; kat değişti / mağaradan çıkıldıysa bırakılır;
      // açıkken çok uzaklaşan ya da uzun süre seçmeyen çocukta doğru taş kendisi (küçük) patlar.
      const mq = madenSoruRef.current;
      const ciftlikte = gunlukYeri(s) === "ciftlik";
      if (!mq && ciftlikte && !durgun) hasatSoruDene();
      if (mq?.tarla ? !ciftlikte : mq?.hayvan || mq?.kovan ? !ciftlikte : mq && (!s.magarada || d.magara.kat !== mq.kat)) madenSoruBirak();
      else if (!durgun && mq && !mq.bitti) {
        const simdi = performance.now();
        if (!mq.acik && soruAcikMi({ simdi, baslangic: mq.baslangic, sesBitis: mq.sesBitis })) {
          mq.acik = true; mq.acikAt = simdi; s.madenSoruAc(); SES.tabla(); madenHudYaz(mq);
          // 🐾 Ses biterken yanında durulan köstebek sayılmaz: çocuk uzaklaşıp yeniden gelmeli.
          if (mq.levha) { const t = dovusTemas(mq.levha.yer, s.oyuncuX - MAGARA.x0, s.oyuncuZ - MAGARA.z0); if (t >= 0) mq.levha.kilit = new Set([t]); }
          if (mq.kostebek) { const t = kostebekTemas(mq.kostebek.yer, s.oyuncuX, s.oyuncuZ); if (t >= 0) mq.kostebek.kilit = new Set([t]); }
        } else if (mq.acik && mq.acikAt !== null) {
          if (mq.tarla) {
            // Süre doldu ya da doğru ekin artık olgun değil (yardımcı topladı, gün döndü): soru kapanır.
            const dk = mq.tarla[mq.s.secenekler.findIndex((o) => o.id === mq.s.hedef.id)];
            const de = dk ? kareAl(d, dk.x, dk.z).ekin : undefined;
            if (simdi - mq.acikAt > HASAT_SORU.sureMs || !de || !olgunMu(de)) hasatZaman();
          } else if (mq.hayvan) {
            // Süre doldu ya da doğru hayvanın ürünü artık yok: soru cevapsız kapanır (yazılmaz).
            if (hayvanSoruBitmeli(mq, d.hayvanlar, simdi - mq.acikAt)) hasatZaman();
          } else if (mq.kovan) { if (kovanSoruBitmeli(mq, d, simdi - mq.acikAt)) hasatZaman(); }
          else if (mq.levha && mq.yaratik) {
            // 🪧 Cevap levhalı yaratığa VARMAKTIR (kilitli olan hariç); havadayken sayılmaz, harfin üstüne zıplanmaz.
            const ox = s.oyuncuX - MAGARA.x0, oz = s.oyuncuZ - MAGARA.z0, lv = mq.levha;
            lv.kilit = dovusKilidi(lv.kilit, lv.yer, ox, oz);
            const n = zipRef.current.y > 0.02 ? -1 : dovusTemas(lv.yer, ox, oz);
            const t = n >= 0 && !lv.kilit.has(n) ? pilotRef.current?.liste.find((x) => x.id === mq.yaratik![n]) : undefined;
            if (t) dovusCevapla(n, t);
            else if (simdi - mq.acikAt > MADEN_SORU_SURE_MS) dovusZaman();
          }
          else {
            const y = s.magaraDunya(mq.yildiz);
            // 🐾 Cevap köstebeğe VARMAKTIR (kilitli olan hariç).
            const kb = mq.kostebek;
            if (kb) {
              kb.kilit = kostebekKilidi(kb.kilit, kb.yer, s.oyuncuX, s.oyuncuZ);
              const t = kostebekTemas(kb.yer, s.oyuncuX, s.oyuncuZ);
              if (t >= 0 && !kb.kilit.has(t)) madenCevapla(t);
            }
            if (simdi - mq.acikAt > MADEN_SORU_SURE_MS || Math.hypot(y.x - s.oyuncuX, y.z - s.oyuncuZ) > MADEN_SORU_UZAK) madenZaman();
          }
        }
      }
      // 💪 Dev ürün: çocuk uzaklaştıysa ya da bir süre çekmediyse kendisi fırlar (ödül yine iki ürün).
      const ck = cekRef.current;
      if (!durgun && ck && (Math.hypot(ck.x + 0.5 - s.oyuncuX, ck.z + 0.5 - s.oyuncuZ) > CEK_UZAK || performance.now() - ck.son > CEK_BEKLE_MS || s.icerde)) cekBitir(true);
      // Kargalar: yanlarına koşunca uçarlar (ekin yemezler).
      for (const k of s.kargaKonumlari()) {
        if (durgun || Math.hypot(k.x - s.oyuncuX, k.z - s.oyuncuZ) > 1.4) continue;
        const once = seviyeOf(d.xp);
        if (kargaKov(d, k.i)) {
          s.kargaKac(k.i);
          SES.gak(2); gurultu({ dur: 0.35, bas: 900, tepe: 2400, son: 1200, q: 0.8, gain: 0.04 });
          ucur(k.x, ZEMIN_Y + 1.6, k.z, m2(M2.karga(KARGA_ODUL), lang), "#ffd84a");
          odulDunya(k.x, ZEMIN_Y + 1, k.z, "🪙", "altin", 1);
          sonrasi(once);
        } else s.kargaKac(k.i);
      }
      // Karga konunca bir kez (kısık) "gak gak": çocuk tarlaya bakmadan da geldiklerini duysun.
      if (s.kargaKonanAl().length && !durgun && performance.now() - kargaGakRef.current > 2500) { kargaGakRef.current = performance.now(); SES.gak(2, 0.6); }
      // Ritim zaman aşımı: dokunmayan çocuk ürünü yine alır (ceza yok).
      const rt = ritimRef.current;
      // (Ürün hayvanda kalır; bir daha dokununca ibre yeniden başlar.)
      if (rt && performance.now() - rt.t0 > 4200) setRitim(null);
      if (s.magarada && !durgun) {
        for (const b of s.magaraBocekler) {
          if (Math.hypot(MAGARA.x0 + b.x - s.oyuncuX, MAGARA.z0 + b.z - s.oyuncuZ) > 0.7) continue;
          const r = bocekYakala(d, b.i);
          const bx = MAGARA.x0 + b.x, bz = MAGARA.z0 + b.z;
          s.bocekUcur(b.i);
          if (r) { madenOdulu(bx, bz, [r]); ucur(bx, ZEMIN_Y + 1.6, bz, m2(M2.parilti, lang), "#fff59d"); }
          break;
        }
      }
      // Şenlik avı: saklı şeyin yanından geçmek yeter (düğme aramasın).
      const avY = avRef.current?.yerler;
      if (!durgun && avY && d.senlikAv?.gun === d.gun) {
        for (let i = 0; i < avY.length; i++) {
          if (d.senlikAv.bulunan.includes(i)) continue;
          if (Math.hypot(avY[i].x + 0.5 - s.oyuncuX, avY[i].z + 0.5 - s.oyuncuZ) < 0.85) avBul(i);
        }
      }
      // Günün keşifleri: üstünden geçmek toplar (✖ hazine ise düğmeyle kazılır).
      const kY = kesifRef.current?.yerler, kD = d.kesif;
      if (!durgun && !s.icerde && kY && kD?.gun === d.gun) {
        for (let i = 0; i < Math.min(KESIF_SAYI, kY.length); i++) {
          if (kD.bulunan.includes(i)) continue;
          if (Math.hypot(kY[i].x + 0.5 - s.oyuncuX, kY[i].z + 0.5 - s.oyuncuZ) < 0.85) kesifBul(i);
        }
      }
      // Etkinlik günü: gece etkinliği akşam başlar; parçanın yanından geçmek onu bulur.
      const et = etkinlikRef.current;
      const adada = !s.icerde && !s.magarada && !s.yaylada && !s.labirentte && !s.ormanda && !s.golgede && !s.korude;
      if (et && et.gun === d.gun && adada) {
        const g = gununEtkinligi(d);
        if (g) {
          const bas = etkinlikBasladiMi(g.e, d.saat);
          if (bas !== et.basladi) {
            et.basladi = bas;
            s.etkinlikAyarla(g.e.id, et.yerler, g.durum.bulunan, bas);
            if (bas && g.e.gece) bildir(g.e.ikon, m2(M2.etkinlikBasladi(adi(g.e, lang), cdil(g.e.ipucu, g.e.ipucuEn, lang)), lang));
          }
          if (bas && !durgun) {
            for (let i = 0; i < et.yerler.length; i++) {
              if (g.durum.bulunan.includes(i)) continue;
              if (Math.hypot(et.yerler[i].x + 0.5 - s.oyuncuX, et.yerler[i].z + 0.5 - s.oyuncuZ) < 0.85) { etkinlikParca(i); break; }
            }
          }
        }
      }
      // 🎬 Sinema (sabah gösterisi, köy ara sahnesi, anıt kutlaması): saat durur, kamera onu izler.
      // 🎚️ Panel açıkken ara sahne de bekler (kamera son odakta kalır).
      if (gs && gosteriRef.current === gs && !modalRef.current && !panel) {
        gs.kare(dt, dtHam);
        s.kamOdak = gs.odak();
        if (gs.bitti()) gosteriBitir(false);
      }
      // Balık mini oyunu. Konumlar DOM'a doğrudan yazılır (her karede React çizmez).
      // 🎚️ Panel açıkken balık mini oyunu da durur (balık kaçmaz, ilerleme değişmez).
      if (bl && !bl.bitti && !panel) {
        balikAdim(bl.o, dt, basiliRef.current, bl.ayar);
        const E = balikEl.current;
        const icerde = balikIcerdeMi(bl.o, bl.ayar.bolgeBoy);
        if (E.bolge) {
          E.bolge.style.bottom = `${bl.o.bolge * 100}%`;
          E.bolge.dataset.icerde = icerde ? "1" : "0";
        }
        if (E.balik) E.balik.style.bottom = `calc(${bl.o.balik * 100}% - 1.1rem)`;
        if (E.dolum) E.dolum.style.height = `${bl.o.ilerleme * 100}%`;
        bl.makaraT -= dt;
        if (icerde && bl.makaraT <= 0) { bl.makaraT = 0.16; SES.makara(bl.o.ilerleme); }
        if (bl.o.bitti) {
          bl.bitti = true;
          if (bl.o.bitti === "yakalandi") { sfx("topla", { seri: 6 }); titre("orta"); }
          setTimeout(() => balikSonuc(bl), bl.o.bitti === "yakalandi" ? 550 : 350);
        }
      }
      // Mutlu zıplama + ezilme-uzama (hacim korunur, ayaktan ölçeklenir).
      const zp = zipRef.current;
      if (zp.y > 0 || zp.vy > 0) {
        // 🦘 Çocuğun kendi zıplaması tepede asılı kalır (`ziplaCekimi`); mutlu zıplama eski yerçekimiyle.
        zp.vy -= (zp.hop ? ziplaCekimi(zp.vy) : 18) * dt; zp.y += zp.vy * dt;
        if (zp.y <= 0) { zp.y = 0; zp.vy = 0; zp.inisT = 0; zp.hop = false; }
      } else zp.inisT += dt;
      const eu = ezilmeUzama(zp.vy, 4, zp.inisT);
      const k = hareketKatsayisi();
      // 🦘 Zıplama pilotu: taşçıklar gezer; düşen çocuk yakındakine mıknatıslanır; kafaya basış
      // sersemletir (çocuk "boing" diye seker); yandan değmek yalnız geri seker (ceza yok).
      const pl = pilotRef.current;
      if (pl && (!s.magarada || d.magara.kat !== pl.kat)) pilotBitir();
      else if (pl && !durgun) {
        const kp = katRef.current;
        const gecer = (x: number, z: number) => !!kp && x > 0 && z > 0 && x < MAGARA.gen - 1 && z < MAGARA.der - 1 && hucreYurunur(kp.hucreler[hix(x, z)]);
        const ox = s.oyuncuX - MAGARA.x0, oz = s.oyuncuZ - MAGARA.z0;
        const levhali = madenSoruRef.current?.yaratik;
        for (const t of pl.liste) {
          const once = t.durum, tutuyor = !!levhali?.includes(t.id);
          // Levhasını bırakan taşçık yanındaki çocuğa hemen çarpmaz: önce geri çekilir.
          if (t.levha && !tutuyor && t.durum === "gez") { const b = t.bekle; carpmaSonrasi(t, ox, oz, gecer); t.bekle = Math.max(b, t.bekle); }
          t.levha = tutuyor;
          tascikAdim(t, dt, gecer, Math.random, { x: ox, z: oz });
          if (once !== "puf" && t.durum === "puf") { s.tascikPuf(t.x, t.z); gurultu({ dur: 0.3, bas: 3200, tepe: 1800, son: 600, q: 0.7, gain: 0.07 }); }
          if (once === "puf" && t.durum === "kelebek") {
            const m = PILOT_MADEN[t.id % PILOT_MADEN.length];
            madenEkle(d, m);
            madenOdulu(MAGARA.x0 + t.x, MAGARA.z0 + t.z, [m]);
            ucur(MAGARA.x0 + t.x, ZEMIN_Y + 1.6, MAGARA.z0 + t.z, m2(M2.kelebek, lang), "#bfe9ff");
            // 🕊️ ELİF BA: taşçık güvercin olup uçar — Macera'nın güvercin sesi (`playSfx("dove")`).
            playSfx("dove");
          }
        }
        // Mıknatıs: düşerken en yakın taşçığın üstüne doğru hafifçe çekilir (3 yaş için).
        // Yardım YAŞLA azalır (`ziplaYardimi`): küçük çocukta güçlü, büyükte zayıf — ama hiç sıfırlanmaz.
        const yrd = ziplaYardimi(getAge());
        const mh = miknatisHedefi(pl.liste, ox, oz, zp.y, zp.vy, yrd.miknatis);
        pl.hedef = mh ? mh.id : null;
        if (mh) {
          const dx = mh.x - ox, dz = mh.z - oz, u = Math.hypot(dx, dz);
          if (u > 0.02) { const a = Math.min(u, TASCIK.miknatisHiz * yrd.miknatis * dt); s.oyuncuX += (dx / u) * a; s.oyuncuZ += (dz / u) * a; }
        }
        // ⚔️ Kelime dövüşü: soru yoksa yenisi denenir. Soru sürerken çocuk (yürürken de havada da) harfe ve taşıyana değmez.
        const dq = madenSoruRef.current;
        if (!dq) dovusSoruDene();
        else if (dq.levha) {
          const p = dovusYaklasma(dq.levha.yer, { x: konumOnce.x - MAGARA.x0, z: konumOnce.z - MAGARA.z0 }, { x: s.oyuncuX - MAGARA.x0, z: s.oyuncuZ - MAGARA.z0 }, dt * 2, (x, z) => s.carpisirMi(MAGARA.x0 + x, MAGARA.z0 + z));
          s.oyuncuX = MAGARA.x0 + p.x; s.oyuncuZ = MAGARA.z0 + p.z;
        }
        for (const t of pl.liste) {
          if (bastiMi(t, s.oyuncuX - MAGARA.x0, s.oyuncuZ - MAGARA.z0, zp.y, zp.vy, yrd.basma)) {
            // (Levhalı yaratığa basılmaz: `bastiMi` onu saymaz, `dovusYaklasma` çocuğu üstüne indirmez.)
            const sersem = tascikBas(t);
            if (sersem) pl.basilan++;
            zp.vy = SEKME_HIZ; zp.hop = true;
            sfx("yay");
            s.tascikBasildi(t.x, t.z);
            if (!sersem) gurultu({ dur: 0.18, bas: 1400, tepe: 700, son: 300, q: 1.5, gain: 0.07 });   // çatlama
            ucur(MAGARA.x0 + t.x, ZEMIN_Y + 1.4, MAGARA.z0 + t.z, m2(sersem ? M2.boing : M2.catladi, lang), "#ffd84a");
            break;
          }
          if (performance.now() - pl.degdi > KALP.dokunulmazSn * 1000 && degdiMi(t, s.oyuncuX - MAGARA.x0, s.oyuncuZ - MAGARA.z0, zp.y)) {
            pl.degdi = performance.now();
            // 💥 Görünür darbe (yalnız görüntü ve ses): taşçık atılır, kıvılcım, sarsıntı, çocuk parlar ve yanıp söner.
            s.tascikCarpti(t.id, t.x, t.z);
            carpmaSonrasi(t, ox, oz, gecer);   // taşçık geri çekilir: üst üste çarpmaz
            const ax = s.oyuncuX - (MAGARA.x0 + t.x), az = s.oyuncuZ - (MAGARA.z0 + t.z), au = Math.hypot(ax, az) || 1;
            const tx = s.oyuncuX + (ax / au) * 0.8, tz = s.oyuncuZ + (az / au) * 0.8;
            if (!s.carpisirMi(tx, tz)) s.geriSek(tx, tz, 0.22);
            kayanTon(CARPMA_SES.kayan); gurultu(CARPMA_SES.puf); tone(CARPMA_SES.dip.frek, CARPMA_SES.dip.dur, "sine", 0, CARPMA_SES.dip.gain);
            titre("orta");
            // ❤️ Çarpma bir kalp götürür; kalpler bitince çocuk girişte uyanır (kayıp yok).
            const kc = kalpCarp(pl.kalp, pl.kalpAzami);
            pl.kalp = kc.kalp;
            madenKalpRef.current = kc.kalp;
            if (kc.bayildi) {
              kazTutBitir();      // ⛏️ bayılınca basılı tutulan kazma biter
              s.sekmeBitir();     // çarpmanın geri sekmesi sürerse çocuğu girişten eski yerine geri taşıyordu
              s.oyuncuX = MAGARA.x0 + MAGARA.giris.x + 0.5; s.oyuncuZ = MAGARA.z0 + MAGARA.giris.z - 0.5; yolRef.current = null;
              zp.y = 0; zp.vy = 0; zp.hop = false;
              s.parcacik("parilti", s.oyuncuX, ZEMIN_Y + 0.8, s.oyuncuZ, 16);
              bildir("💫", m2(M2.basinDondu, lang));
            } else {
              ucur(s.oyuncuX, ZEMIN_Y + 1.8, s.oyuncuZ, pl.ipucu ? "💔" : m2(M2.hopKafasina, lang));
              pl.ipucu = true;
            }
            // Bayılınca kalpler dolar: giden kalp gösterilmez, yalnız sarsıntı ve kenar parlaması.
            const vno = ++carpmaNoRef.current;
            setCanHud({ kalp: pl.kalp, azami: pl.kalpAzami, vurus: vno, giden: kc.bayildi ? undefined : pl.kalp });
            // Efekt bitince işaret silinir: pencere kapanıp HUD yeniden çizilince sarsıntı ve parlama YİNELENMESİN.
            window.setTimeout(() => setCanHud((h) => (h && h.vurus === vno ? { kalp: h.kalp, azami: h.azami } : h)), Math.max(CARPMA_HUD.sallaSn, CARPMA_HUD.gidenSn, CARPMA_HUD.kenarSn) * 1000 + 60);
          }
        }
        s.tascikCiz(pl.liste, pl.hedef);
        // Normal kat: eksik taşçık, çocuk yer açtıkça belirir (1.5 sn'de bir denenir).
        if (pl.tek && pl.liste.length < pl.hedefSayi) {
          pl.ekT += dt;
          if (pl.ekT > 1.5) {
            pl.ekT = 0;
            if (tascikEkle()) {
              const yeni = pl.liste[pl.liste.length - 1];
              sfx("kilit");
              bildir("🪨", m2(M2.tascikCikti(adi(TASCIK_TURLERI[yeni.tur ?? "tascik"], lang)), lang));
            }
          }
        }
        {
          const gorunsun = pl.liste.some((t) => t.durum !== "gitti");
          if (gorunsun !== canGorunurRef.current) { canGorunurRef.current = gorunsun; setCanHud(gorunsun ? { kalp: pl.kalp, azami: pl.kalpAzami } : null); }
        }
        if (pl.tek) {
          s.pilotKamera = pl.liste.some((t) => t.durum !== "gitti");
        }
        // Hepsi kelebek olup gittiyse 2 sn sonra yeni dalga (biraz daha kalabalık).
        if (pl.liste.length >= pl.hedefSayi && pl.liste.length && pl.liste.every((t) => t.durum === "gitti")) {
          pl.bitisT += dt;
          // ⚔️ Arena katı temizlendi: bir kez kristal ve yıldız ödülü.
          if (pl.tek && pl.bitisT > 0.8) { const ao = arenaOdulu(d); if (ao) { const once = seviyeOf(d.xp); xpEkle(d, ARENA_ODUL.xp); madenOdulu(s.oyuncuX, s.oyuncuZ, ao); bildir("🕊️", m2(M2.arenaTemiz(ao.length, ARENA_ODUL.yildiz), lang)); tarifSayfasi(m2(M2.arena, lang)); sonrasi(once); } }
          if (pl.tek) { if (pl.bitisT > 0.8) { bildir("🎉", m2(M2.hepsiKelebek, lang)); sfx("kutlama"); pilotRef.current = null; canGorunurRef.current = false; setCanHud(null); s.pilotKamera = false; s.tascikSil(); } }
          else if (pl.bitisT > 2) { pl.dalga++; bildir("🎉", m2(M2.dalga(pl.dalga), lang)); pilotDalga(Math.min(6, 2 + pl.dalga)); }
        }
      }
      s.oyuncuY = zp.y;
      s.oyuncuOlcek = { sx: 1 + (eu.sx - 1) * k, sy: 1 + (eu.sy - 1) * k };
      // ⚠️ ÇÖZÜNÜRLÜK ÇİZİMDEN ÖNCE ayarlanır: `setSize` tuvalin belleğini BOŞALTIR. Çizimden
      // sonra çağrılınca o kare ekrana BOŞ gidiyor, arkadaki açık mavi zemin bir an görünüyordu
      // (kullanıcı: "oyunu açınca 2-3 sn sonra ekran 0.1 sn bembeyaz oluyor" — tam da uyarlanır
      // çözünürlüğün ilk kez oran değiştirdiği an; gün değişimindeki ağır karede de).
      ar.sample(dtHam);
      {
        // 🏗️ Yerleştirme kipi şunlarda İPTAL olur (bedel düşmemişti; gölge sürüp gitmesin): adadan çıkış (köy, ev, müze),
        // pencere (uyku ve gün bitiminin "gece" penceresi dahil), soru (kelime: `soruRef`; hayvan, hasat: `madenSoruRef`),
        // ara sahne ve ışınlanma
        // (bir karede 3 bloktan uzun sıçrama: eve dönüş, deneme senaryosu…). Bağımsız denetim, 22 Kasım 2026.
        const yr = yerlesRef.current;
        if (yr) {
          const adada = !s.koyde && !s.icerde && !s.muzede && s.oyuncuX >= 0 && s.oyuncuX < ADA_W && s.oyuncuZ >= 0 && s.oyuncuZ < ADA_D;
          const sicradi = !!yerlesSon && Math.hypot(s.oyuncuX - yerlesSon.x, s.oyuncuZ - yerlesSon.z) > 3;
          yerlesSon = { x: s.oyuncuX, z: s.oyuncuZ };
          if (!adada || sicradi || modalRef.current || soruRef.current || madenSoruRef.current || gosteriRef.current) {
            yerlesRef.current = null; yerlesSon = null; s.binaGolgesi(null); s.kusBakis = null; yerlesJestRef.current.sifirla(); setYerles(null);
            // 🏘️ Köyden açılan kip kendiliğinden kapandıysa da çocuk köye, Marangoz'un önüne döner; gizlilik her durumda kalkar.
            koyeDon();
          } else {
            // 🦅 Kuşbakışı kipte gölge karakteri İZLEMEZ (parmakla taşınır); renk ve neden yarım saniyede bir de
            // yeniden denetlenir (o arada tarla açılır, engel kalkar…), yer değişince hemen (`yerlesYenile`).
            yerlesDenetim -= dt;
            if (yerlesDenetim <= 0) { yerlesDenetim = 0.5; yerlesYenileRef.current(); }
            const ne = yerlesNedenEl.current;
            if (ne) {
              const o = golgeOrtasi(yr), e = s.ekranKonumu(o.x, ZEMIN_Y + 3.2, o.z);
              ne.style.transform = `translate(${Math.round(e.x)}px, ${Math.round(e.y)}px) translate(-50%, -100%)`;
            }
          }
        } else { yerlesSon = null; yerlesDenetim = 0; }
      }
      s.koySaatDurgun = !!gosteriRef.current;
      s.sinemaDurgun = !!gosteriRef.current?.dondur;
      s.araSahne = !!gosteriRef.current?.araSahne;
      s.kare(dt, d);
      if (s.kartliSoruVar()) kartaBineniGizle([ucanKabiRef.current, odulKabiRef.current], s.harfKutulari());
      fpsN++; fpsT += dtHam;
      if (fpsT >= 1) { goruntuCanli.fps = Math.round(fpsN / fpsT); goruntuCanli.oran = ar.current(); goruntuCanli.kilit30 = ar.kilit30(); fpsN = 0; fpsT = 0; }
    };
    raf = requestAnimationFrame(dongu);

    // 📊 Oyun ölçümü (`_ciftlikVeri.ts`): anonim, saniyede bir; gizlenince/kapanınca "oyun_kapandi".
    const veriG: VeriGonder = (o, a) => huniOyun("ciftlik", o, a);
    const veri = veriKur(durumRef.current, veriG, performance.now());
    const veriT = setInterval(() => veriTik(veri, durumRef.current, veriG, performance.now(), document.visibilityState === "visible", gunlukYeri(s)), 1000);
    const veriKapanis = () => { veriKapat(veri, durumRef.current, veriG, gunlukYeri(s)); huniHemenGonder(); };
    const veriGorunurluk = () => { if (document.visibilityState === "hidden") veriKapanis(); else veriDevam(veri, performance.now()); };
    document.addEventListener("visibilitychange", veriGorunurluk);
    window.addEventListener("pagehide", veriKapanis);

    // HUD + hedef çerçevesi + görev oku: 5 Hz (her karede React çizmemek için).
    let uyariKaynakOnce: UyariKaynak | null = null;
    const hudT = setInterval(() => {
      const hd = hedefBul();
      // 🎯 Seçilecek şık önceden parlar (tarlada kartlı ekin, madende kartlı taş).
      {
        const hq = madenSoruRef.current;
        s.madenSoruSeciliAyarla(hq?.kostebek && !hq.bitti ? oncelikliNokta(hq.kostebek.yer, s.oyuncuX, s.oyuncuZ, s.yon, 2.2) : seciliKart(hd, hq));
      }
      bantYerlestir();
      // ⛏️ Madende de: dokunuş / E / tık HANGİ kayaya vuracak, vurmadan önce görünsün. Soru açıkken
      // (şıklar kayaların üstünde) çerçeve SARI — yanlış kayaya vurmak yanlış cevap demek.
      const mo = s.magarada && hd?.tur === "magara" ? s.magaraOnu() : null;
      const mk = mo ? katRef.current : null;
      // 🔁 Eksik olan kaynak GELDİYSE (tohum arttı, kova doldu, enerji arttı, alet büyüdü) o sebebin sayacı silinir:
      // sonraki yeni eksiklik yine yazıyla söylenir; o sebebin çözüm oku da kalkar.
      {
        const kn: UyariKaynak = {
          tohum: Object.values(d.tohum).reduce((a, n) => a + (n ?? 0), 0), kova: d.kovaSu, enerji: d.enerji.deger,
          capa: d.aletler.capa, balta: d.aletler.balta ?? 0, kazma: d.magara.kazma ?? 0,
        };
        const silinen = kaynakSifirla(uyariRef.current, uyariKaynakOnce, kn);
        uyariKaynakOnce = kn;
        if (cozumOkuRef.current && silinen.includes(cozumOkuRef.current.sebep)) cozumOkuRef.current = null;
        if (ipucuRef.current && silinen.includes(ipucuRef.current.sebep)) ipucuRef.current = null;
      }
      // 🎯 Çiftlikte ve köyde: önündeki hedefin karesi + üstünde küçük iş simgesi (yapılamıyorsa kesik, eksik simgesi).
      const ara = !!gosteriRef.current?.araSahne;
      const ho = ara ? null : hedefOnizleme(hd);
      if (ara) s.hedefGoster(null);
      else if (ho) s.hedefGoster(ho.x, ho.z, false, undefined, ho.durum, ho.en, ho.boy);
      // Tarlada işsiz karede (çimen, boş toprak, tarla kilidi) çerçeve de yok (tur 64); öteki yerlerde eski düzen.
      else if (hd?.tur === "kare" && !s.ciftlikte && !s.koyde) s.hedefGoster(hd.x, hd.z);
      else if (mo && mk && kirilirMi(mk.hucreler[mo.i])) {
        const p = s.magaraDunya(mo.i);
        s.hedefGoster(p.x - 0.5, p.z - 0.5, true, madenSoruRef.current ? 0xffd54a : 0xffffff);
      } else s.hedefGoster(null);
      // 🎣 Olta atılıyken (düğme ÇEK) hedef simgesi gizli.
      s.hedefSimge(ho && !modalRef.current && !soruRef.current && !gosteriRef.current && !oltaRef.current ? { ikon: ho.ikon, durum: ho.durum, x: ho.x + (ho.en ?? 1) / 2, y: ho.y, z: ho.z + (ho.boy ?? 1) / 2 } : null);
      // Gece 22:00'yi dışarıda görmek (Ayçık'ın gelme şartı).
      if (!modalRef.current && geceKontrol(d)) {
        bildir("🌕", m2(M2.geceOldu, lang));
        sonrasi(seviyeOf(d.xp));
      }
      const g = aktifGorev(d);
      const av = senlikAvi(d);
      const avBilgi = av && avRef.current ? { yerler: avRef.current.yerler, bulunan: av.bulunan } : null;
      const kesifBilgi = kesifRef.current && d.kesif?.gun === d.gun
        ? { yerler: kesifRef.current.yerler, bulunan: d.kesif.bulunan, kazildi: d.kesif.kazildi } : null;
      // ⛄ Kardan adam sürerken (çiftlikteyse) ok görevi değil SIRADAKİ HEDEFİ gösterir: taşımıyorken en yakın serbest top,
      // taşırken kaide (yerdeki halka da aynı hedefte, `kardanCiz`). Tarladaki görev oku o sırada ekranı karıştırmaz.
      const ks = kardanOyunu();
      const kardanOk = ks && kardanKipi(ks) && s.olayAlanindaMi("ciftlik") ? kardanSiradaki(ks, s.oyuncuX, s.oyuncuZ) : undefined;
      // 🧭 Çözüm oku (tur 60): aynı eksik üçüncü kez takılınca çözümün yerini gösterir (dükkân, gölet, ev). Tur 65:
      // süreyle kaybolmaz; çocuk oraya varınca, eksik gelince ya da çiftlikten çıkınca kalkar. Yanında hedefin simgesi.
      const cz = cozumOkuRef.current;
      const alin = cozumAlinirlik(d);
      if (cz && (!cozumOkuSursunMu(cz, performance.now(), { x: s.oyuncuX, z: s.oyuncuZ }, s.ciftlikte) || !cozumYapilabilirMi(cz.sebep, alin))) cozumOkuRef.current = null;
      // 🎯 Görev yapılamıyorsa (ek görevi ama tohum yok, sula görevi ama kova boş, çapala ama tarla dolu) görev oku da
      // çözümü gösterir: tek ok, simgesiyle, yerinde sabit (tur 65; önceden tarlada çocuğun başında duruyordu).
      const ge = g && g.isaret === "tarla" && s.ciftlikte ? gorevEngeli(g.sayac, {
        tohum: Object.values(d.tohum).reduce((a, n) => a + (n ?? 0), 0), kova: d.kovaSu, tarlaDolu: tarlaKareSayisi(d) >= tarlaSiniri(d),
      }) : null;
      // Çözüm yapılamıyorsa (altın yetmiyor, çapa en üstte) görev oku hiç çıkmaz: yapılamayacak bir şeyi göstermesin.
      let gorevCozum = ge && cozumYapilabilirMi(ge, alin) ? COZUM_YERI[ge] : undefined;
      // 🧭 Görevin çözüm oku da bu cihazda bir kez: sonra ok yok, sağ üstte simge sallanır.
      if (ge && gorevCozum && okGorulenRef.current.has(ge) && gorevOkuGorulenRef.current !== ge) {
        if (ipucuRef.current?.sebep !== ge) ipucuRef.current = { sebep: ge, yer: gorevCozum, bitis: performance.now() + COZUM_OKU_MS };
        gorevCozum = undefined;
      } else if (ge && gorevCozum && !okGorulenRef.current.has(ge)) { cozumIpucu(okGorulenRef.current, ge); gorevOkuGorulenRef.current = ge; }
      // İpucu simgesi: süresi dolunca, çocuk çözümün yanına varınca ya da sorun çözülünce kalkar.
      if (!ge) gorevOkuGorulenRef.current = null;
      {
        const ip = ipucuRef.current;
        // Sorun bitti mi: tohum geldi, kova doldu, enerji geldi, tarlada yer açıldı (Marangoz işi süre/varışla kalkar).
        const bitti = ip && ((ip.sebep === "tohumYok" && Object.values(d.tohum).some((n) => (n ?? 0) > 0)) || (ip.sebep === "kovaBos" && d.kovaSu > 0)
          || (ip.sebep === "enerji" && d.enerji.deger >= 1) || (ip.sebep === "tarlaDolu" && tarlaKareSayisi(d) < tarlaSiniri(d)));
        if (ip && (bitti || performance.now() > ip.bitis || (s.ciftlikte && cozumDibindeMi(ip.yer, { x: s.oyuncuX, z: s.oyuncuZ })) || !cozumYapilabilirMi(ip.sebep, alin))) ipucuRef.current = null;
      }
      // Dev ürün çekilirken ok gizlenir: çocuk ürünün yanında durur, görev oku çoğu zaman aynı tarlayı
      // gösterip karakterin ve dev ürünün üstüne biner (plan §15 küçük işler).
      const durgun = modalRef.current || soruRef.current || gosteriRef.current || balikRef.current || cekRef.current;
      const ok = durgun ? null
        : cozumOkuRef.current ? cozumOkuRef.current.yer
        : kardanOk !== undefined ? (kardanOk && [kardanOk.x, ZEMIN_Y + kardanOk.y, kardanOk.z] as [number, number, number])
        : ge ? gorevCozum ?? null : gorevOku(d, s, g, avBilgi, kesifBilgi);
      const okSimge = !ok ? null
        : cozumOkuRef.current && ok === cozumOkuRef.current.yer ? COZUM_SIMGE[cozumOkuRef.current.sebep] ?? null
        : ge && ok === gorevCozum ? COZUM_SIMGE[ge] ?? null : null;
      // Günün 3 işi: bir eylem sonrasına (sonrasi) bağlanmayan sayaç da bitirebilir; burada da bak.
      const gl = gununIsleri(d);
      const gunlukOzet = { bitti: gl.isler.filter((i) => isIlerleme(d, i) >= i.hedef).length, toplam: gl.isler.length, odul: gl.odulVerildi };
      if (!gl.odulVerildi && !modalRef.current && !soruRef.current && !gosteriRef.current && !balikRef.current && gl.isler.length && gunlukOzet.bitti >= gunlukOzet.toplam) sonrasi(seviyeOf(d.xp));
      if (ok) s.okGoster(ok[0], ok[1], ok[2], okSimge); else s.okGoster(null);
      // 🧭 Madende kenar oku joystick halkasına ve eylem düğmelerine binmez; soru kartları açıkken gizlenir.
      // Çözüm oku (tur 60) çiftlikte de kenara iner: dükkân ekranın dışındayken de yönü belli olsun.
      s.okKenarDisarida = !!okSimge;
      if (s.magarada || s.okKenarDisarida) {
        const tr = s.renderer.domElement.getBoundingClientRect();
        const yasak = Array.from(document.querySelectorAll("[data-ok-yasak]"), (el) => {
          const r = el.getBoundingClientRect();
          return { x0: r.left - tr.left, y0: r.top - tr.top, x1: r.right - tr.left, y1: r.bottom - tr.top };
        }).filter((b) => b.x1 > b.x0 && b.y1 > b.y0);
        const mq = madenSoruRef.current;
        s.okKenarAyarla(yasak, !!mq && !mq.bitti);
      }
      const sec = seciliRef.current;
      const o = oltaRef.current;
      if (kargaSaatiMi(d.saat) && !s.icerde && !s.magarada && !s.yaylada) {
        if (kargaRef.current?.gun !== d.gun) {
          // Ekili (büyüyen ya da olgun) karelere iner — sabah hasat eden çocuk da kargaları görsün.
          const olgun = Object.entries(d.kareler).filter(([, k]) => k.ekin).map(([a]) => { const [x, z] = a.split(",").map(Number); return { x, z }; });
          kargaRef.current = { gun: d.gun, liste: kargalar(d, olgun) };
        }
        s.kargaAyarla(kargaRef.current.liste.filter((k) => !(d.bahceOyun.kargaGun === d.gun && d.bahceOyun.kargaKovulan.includes(k.i))));
      } else s.kargaAyarla([]);
      // Şenlik gecesi havai fişek sesi (efekt — kayıtların altında kısılır).
      if (s.fisekSay !== fisekRef.current) {
        fisekRef.current = s.fisekSay;
        gurultu({ dur: 0.35, bas: 300, tepe: 2600, son: 500, q: 0.9, gain: 0.05 });
        tone(880 + Math.random() * 600, 0.18, "sine", 0.05, 0.03);
      }
      s.kurtAyarla(kurtOrtadaMi(d), kurtOturur(d) && kurtGecesiMi(d) && d.saat >= KURT_SAAT, d.coban.boz);
      s.tuccarAyarla(tuccarGunuMu(d.gun));
      { const dg = dogumGunuOlan(d.gun); s.pitirSapka(dg && d.pitir[dg].durum !== "yok" ? dg : null); }
      s.denizanasiAyarla(denizanasiVakti(d));
      // 🎵 Müziğin ruhu: bölge > şenlik > yağmur > gece > mevsim (içeride mevsimin boğuk hâli).
      { const [r, ev] = muzikRuhu(s, d); ciftlikMuzik.ruhAyarla(r, ev); }
      // ⭐ Yıldız meyvesi (hangi işten gelirse gelsin) tek yerden duyurulur.
      if (d.enerji.yildiz.length > yildizSayRef.current) {
        const yeni = d.enerji.yildiz[d.enerji.yildiz.length - 1];
        if (yildizSayRef.current >= 0) setTimeout(() => { sfx("kutlama"); bildir("⭐", m2(M2.yildizMeyvesi(cdil(YILDIZ_KAYNAKLARI[yeni], YILDIZ_KAYNAKLARI_EN[yeni], lang)), lang)); }, 1600);
        yildizSayRef.current = d.enerji.yildiz.length;
      }
      setHud({
        gun: d.gun, saat: d.saat, altin: d.altin, seviye: seviyeOf(d.xp), xpOran: seviyeIlerleme(d.xp),
        kovaSu: d.kovaSu, kovaKap: d.kovaKapasite, sepet: sepetToplami(d), hava: d.hava,
        gorev: g,
        // 🦘 Madende büyük düğme HEP zıplar; vurulacak şeyin ikonu sağ üstteki küçük rozette (`magara.hedef`).
        // 🪨↺ Taş Bahçesi çözülemez olduysa büyük düğme "↺ Baştan" (basınca oda baştan kurulur).
        eylem: s.bulmacada && bulmacaRef.current?.sikisti && !bulmacaRef.current.cozuldu ? { ikon: "↺", ad: yz(DUGME.bastan), aktif: true } : o ? (o.evre === "isirdi" ? { ikon: "❗", ad: m2(M2.cek, lang), aktif: true } : { ikon: "🎣", ad: m2(M2.bekle, lang), aktif: false }) : hedefGorunumu(s.magarada && !onSalonMu(katRef.current) && s.magaraOnu()?.c.tur !== "asansor" ? { tur: "hopla" } : hd),
        tohum: sec, tohumSayi: sec ? d.tohum[sec] ?? 0 : 0,
        // 🐎 Çiftlik binasının odasında ata binilmez (`binisDegistir` orada bir şey yapmaz): düğme gizli.
        fiskiye: fiskiyeRef.current, at: d.at && !s.binaOdasindaMi(), binis: s.binis, cek: o?.evre === "isirdi",
        av: avBilgi ? { ikon: SENLIK_AV[mevsimOf(d.gun)].ikon, bulunan: avBilgi.bulunan.length } : null,
        gunluk: gunlukOzet,
        enerji: (() => {
          const gt = aktifGuc(d), g = d.enerji.guc;
          return { deger: d.enerji.deger, azami: enerjiAzamiD(d), guc: gt, gucOran: gt && g ? Math.max(0, Math.min(1, (g.bitis - d.gun - d.saat) / 0.5)) : 0 };
        })(),
        senlikOyun: senlikHudBilgi(senlikRef.current ?? (() => { const k = serbestKardanRef.current?.st; return k && kardanKipi(k) ? k : null; })()),
        golge: s.golgede && golgeRef.current && d.oyunModu !== "sakin"
          ? { kat: golgeRef.current.kat, kalp: golgeRef.current.kalp, kalpAzami: ZINDAN[d.oyunModu].kalp, kalan: s.golgeKalan(), toz: madenAdet(d, "isik") }
          : null,
        mercan: s.mercanda ? {
          iyi: d.mercan.iyi.length, cop: d.mercan.cop.length,
          tanilan: (d.mercan.gun === d.gun ? d.mercan.tanilan : []).map((id) => CANLILAR[id as ResifCanli].ikon),
        } : null,
        ipucu: (() => {
          // 🧭 Çözümün penceresi açıldıysa (dükkân: tohum/çapa; Marangoz: büyük işler) simge işini yaptı, kalkar.
          const m = modalRef.current, ip = ipucuRef.current;
          if (ip && m?.tur === "dukkan" && ((ip.sebep === "yabaniCiftci" && m.satici === "marangoz") || ((ip.sebep === "tohumYok" || ip.sebep === "tarlaDolu") && (!m.satici || m.satici === "ciftlik" || m.satici === "tohumcu")))) ipucuRef.current = null;
          return ipucuRef.current && !m ? COZUM_SIMGE[ipucuRef.current.sebep] ?? null : null;
        })(),
        bulmaca: s.bulmacada && bulmacaRef.current ? (() => {
          const o = s.bulmacaOda(), t = s.bulmacaTaslari();
          return { no: bulmacaRef.current!.no, dolu: o ? o.tablalar.filter((p) => tasVarMi(t, p.x, p.z)).length : 0, tabla: o?.tablalar.length ?? 0, kapi: bulmacaRef.current!.cozuldu, sikisti: !!bulmacaRef.current!.sikisti };
        })() : null,
        etkinlik: (() => {
          const g = gununEtkinligi(d);
          return g ? { ikon: g.e.ikon, ad: adi(g.e, lang), bulunan: g.durum.bulunan.length, basladi: etkinlikBasladiMi(g.e, d.saat) } : null;
        })(),
        koru: s.korude ? { bocek: koruBugun(d.golge, d.gun).toplanan.length, pinar: pinarBugunMu(d), toz: madenAdet(d, "isik") } : null,
        orman: s.ormanda && ormanRef.current ? (() => {
          const od = ormanBugun(d.orman, d.gun), o = ormanRef.current!;
          return {
            hayvanlar: o.hayvanlar.map((h) => ({ ikon: ORMAN_HAYVANLARI[h.id].ikon, gorundu: od.gorulen.includes(h.id) })),
            mantar: o.toplama.filter((t, i) => t.tur === "mantar" && od.toplanan.includes(i)).length,
            mantarTop: o.toplama.filter((t) => t.tur === "mantar").length,
            ipucu: s.ormanIpucu(),
          };
        })() : null,
        yayla: s.yaylada ? { cayirda: s.yaylaCayirda(), suru: s.yaylaKoyunlar.length, can: !!d.esya["atolye:can"], vardi: yaylaBugunMu(d) } : null,
        // 🛗 Ön salonda da gösterge (kat 0 = salon: 🛗) ve önündeki şeyin rozeti (asansör, kuyu ağzı).
        magara: s.magarada && (d.magara.kat !== null || onSalonMu(katRef.current))
          ? { kat: d.magara.kat ?? ON_SALON_KAT, maden: MADEN_SIRASI.filter((m) => madenAdet(d, m) > 0).map((m) => [m, madenAdet(d, m)] as [MadenId, number]), hedef: hd?.tur === "magara" ? hedefGorunumu(hd) : null }
          : null,
      });
      // 🪧 HUD'ın ekranda kapladığı kutular: köy tabelası bunlara değince solar (`tabelaHudGorunurlugu`).
      // Yalnız köydeyken ölçülür (bu aralık 200 ms'de bir döner; öteki bölgelerde tabela yok).
      if (s.koyde) {
        const hudEl = hudElRef.current, c = s.renderer.domElement.getBoundingClientRect();
        s.hudAlanlari(hudEl ? [...hudEl.querySelectorAll<HTMLElement>("[data-hud-kutu]")].map((e) => {
          const r = e.getBoundingClientRect();
          return { x0: r.left - c.left, y0: r.top - c.top, x1: r.right - c.left, y1: r.bottom - c.top };
        }).filter((k) => k.x1 > k.x0 && k.y1 > k.y0) : []);
      }
      // Yağmur sesi (sürekli katman ortak yoldan gider — konuşmada kısılır).
      if (d.hava === "yagmur" && !yagmurSesRef.current) {
        yagmurSesRef.current = gurultuDongusu({ tip: "lowpass", bas: 1400, tepe: 2600, q: 0.6, gain: 0.045 });
        yagmurSesRef.current.ayarla(1);
      } else if (d.hava !== "yagmur" && yagmurSesRef.current) { yagmurSesRef.current.dur(); yagmurSesRef.current = null; }
    }, 200);

    const eylemSay = eylemSayRef, gunKaydedildi = gunKaydedildiRef;
    // 🧪 YALNIZ GELİŞTİRMEDE: otomatik oynama/ölçüm kancası (Yarış'taki `__kart` gibi).
    if (import.meta.env.DEV) {
      (window as unknown as Record<string, unknown>).__ciftlik = {
        durum: () => d,
        muzik: () => ciftlikMuzik.durum(),
        sahne: () => s,
        goruntu: () => ({ oran: ar.current(), kilit30: ar.kilit30(), fps: goruntuCanli.fps }),
        git: (x: number, z: number, yon = 0) => { s.sekmeBitir(); s.oyuncuX = x; s.oyuncuZ = z; s.yon = yon; yolRef.current = null; },
        oyuncu: () => ({ x: s.oyuncuX, z: s.oyuncuZ, yon: s.yon, y: zipRef.current.y }),
        yenile: () => { s.dinamikYenile(d); s.varliklariEsitle(d); },
        /** 🛗 Maden ön salonunda mı (madene köyden girilen giriş mağarası). */
        onSalon: () => s.magarada && onSalonMu(katRef.current),
        hedef: () => hedefBul(),
        eylem: () => eylemYap(hedefBul()),
        ekran: (x: number, y: number, z: number) => s.ekranKonumu(x, y, z),
        pitir: () => [...s.pitirler.entries()].map(([id, g]) => ({ id, x: g.x, z: g.z })),
        /** Sürmekte olan şenlik oyunu (kardan adamda toplar ve taşınan; kışın serbest toplar da). */
        senlik: () => senlikRef.current ?? serbestKardanRef.current?.st ?? null,
        cizim: () => ({ ...s.renderer.info.render, oran: s.renderer.getPixelRatio() }),
        tabelalar: () => s.koyTabelaKutulari(),
        olta: () => oltaRef.current,
        balik: () => balikRef.current && { ...balikRef.current.o, bolgeBoy: balikRef.current.ayar.bolgeBoy },
        basili: (b: boolean) => { basiliRef.current = b; },
        gosteri: () => gosteriRef.current && gosteriRef.current.bilgi(),
        /** 🎬 Ara sahne: sürülen kişi sayısı, sinema yuvası, dokun ve geç (ölçüm/oynama). */
        olay: () => ({ surulen: s.kisiSurucu.sayi, sinema: gosteriRef.current?.bilgi() ?? null, odak: s.kamOdak, bekleten: { pencere: modalRef.current?.tur ?? null, panel: ayarPaneliAcik(), gizli: document.hidden } }),
        olayDokun: () => gosteriRef.current?.dokun?.(),
        olayGec: () => gosteriBitir(),
        bildir: (metin: string) => bildir("🧪", metin),
        av: () => avRef.current,
        kesif: () => kesifRef.current,
        soru: () => { const q = soruRef.current; return q && { acik: q.acik, hedef: q.s.hedef.id, sira: q.s.secenekler.map((o) => o.id) }; },
        gorunurluk: (acik: boolean) => s.gorunurlukAyarla(acik),
        binis: () => s.binis,
        /** Durumu değiştir + sahneyi tazele (ölçüm/oynama kurulumu). */
        ayarla: (fn: (dd: CiftlikDurum) => void) => { fn(d); s.dinamikYenile(d); s.varliklariEsitle(d); },
        kurt: () => s.kurtKonumu(),
        ritim: () => ritimRef.current,
        deneme: (id: DenemeId) => denemeUygula(id),
        /** 🦅 Bina yerleştirme kipini aç (Çiftçi'nin Kur / Taşı'sı gibi) ve durumu: gölge, kuşbakışı, geçiş. */
        yerlesAc: (tur: BinaTur, tasi = false) => yerlesBaslatRef.current(tur, tasi),
        yerles: () => ({ golge: yerlesRef.current && { ...yerlesRef.current }, kus: s.kusBakis && { ...s.kusBakis }, gecis: s.kusGecisi }),
        vitrin: (turler: Parameters<typeof s.vitrin>[0], yon = 0, aralik = 1.5) => s.vitrin(turler, yon, aralik),
        kacak: () => s.kacakKonumlari(),
        karga: () => s.kargaSayisi(),
        magara: () => ({ kat: katRef.current && { kat: katRef.current.kat, bicim: katRef.current.bicim, hucreler: katRef.current.hucreler.map((c) => c.tur) }, durum: d.magara, iceride: s.magarada }),
        /** ⛏️ Maden çiziminin son kurma/güncelleme süresi (ms) ve durağan örgünün üçgeni. */
        madenCizim: () => s.magaraOlcum(),
        orman: () => ({ iceride: s.ormanda, hayvanlar: s.ormanHayvanKonumlari(), ipucu: s.ormanIpucu(), durum: d.orman, orman: ormanRef.current && { toplama: ormanRef.current.toplama } }),
        golge: () => ({ iceride: s.golgede, golgeler: s.golgeKonumlari(), merdiven: s.golgeMerdivenYeri(), kat: golgeRef.current?.kat, kalp: golgeRef.current?.kalp, korumaT: s.korumaT, durum: d.golge, toz: madenAdet(d, "isik") }),
        etkinlik: () => ({ ref: etkinlikRef.current, durum: d.etkinlik }),
        mercan: () => ({ iceride: s.mercanda, canlilar: s.mercanCanliKonumlari(), durum: d.mercan }),
        bulmaca: () => ({ iceride: s.bulmacada, oda: s.bulmacaOda()?.no, taslar: s.bulmacaTaslari(), ref: bulmacaRef.current, durum: d.bulmaca }),
        hasat: () => ({ suruyor: s.hasatSuruyorMu(), elmalar: s.elmaYerleri(), tablalar: s.tablaYerleriAl() }),
        dovusZorla: () => { soruZorlaRef.current = true; dovusRef.current.sonra = Math.min(dovusRef.current.sonra, performance.now()); },
        hasatSoru: () => { const q = madenSoruRef.current; return q?.tarla ? { kareler: q.tarla, dogru: q.s.secenekler.findIndex((o) => o.id === q.s.hedef.id), acik: q.acik, bitti: q.bitti } : null; },
        /** 🍯 Kovan sorusu: kartlı kovanların yer indisleri, doğru şık, açık mı. */
        kovanSoru: () => { const q = madenSoruRef.current; return q?.kovan ? { kovan: q.kovan, dogru: q.s.secenekler.findIndex((o) => o.id === q.s.hedef.id), acik: q.acik, bitti: q.bitti, dogruMu: q.dogru } : null; },
        /** 🐔 Hayvan sorusu: kartlı hayvanlar, doğru şık, açık mı; sahnede yerinde tutulanlar. */
        hayvanSoru: () => { const q = madenSoruRef.current; return q?.hayvan ? { hayvan: q.hayvan, dogru: q.s.secenekler.findIndex((o) => o.id === q.s.hedef.id), acik: q.acik, bitti: q.bitti, dogruMu: q.dogru, tutulan: s.soruHayvanIdleri() } : null; },
        pilot: () => { const p = pilotRef.current; return p && { dalga: p.dalga, basilan: p.basilan, hedef: p.hedef, liste: p.liste.map((t) => ({ id: t.id, x: t.x, z: t.z, durum: t.durum })) }; },
        maden: () => { const m = madenSoruRef.current; return m && { acik: m.acik, bitti: m.bitti, dogru: m.dogru, hucreler: m.hucreler, yildiz: m.yildiz, yaratik: m.yaratik ?? null, levha: m.levha ? { yer: m.levha.yer, kilit: [...m.levha.kilit] } : null, dogruI: m.s.secenekler.findIndex((o) => o.id === m.s.hedef.id), kirilan: [...d.magara.kirilan] }; },
        madenDene: () => madenSoruDene(),
        madenVur: (n: number) => { const m = madenSoruRef.current; if (m?.kostebek) madenCevapla(n); else if (m) eylemYap({ tur: "magara", i: m.hucreler[n] }); },
        tabla: () => { const t = tablaRef.current; return t && { acik: t.acik, bitti: t.bitti, dogru: t.dogru, yerler: t.yerler, dogruI: t.s.secenekler.findIndex((o) => o.id === t.s.hedef.id) }; },
        koru: () => ({ iceride: s.korude, bocekler: s.koruBocekleri().map((i) => ({ i, ...s.koruBocekKonumu(i) })), durum: d.golge.koru, toz: madenAdet(d, "isik") }),
      };
    }
    // 🧪 Deneme menüsü: yeniden yüklemeden sonra bekleyen adım (ışınlan + gerekirse düğmeye bas).
    const bekleyen = bekleyenDenemeAdimi();
    const denemeT = bekleyen ? window.setTimeout(() => {
      const sn = denemeSenaryosu(bekleyen.id), a = bekleyen.adim;
      s.varliklariEsitle(d);
      let x = a.x, z = a.z, bak: { x: number; z: number } | null = null;
      if (a.pitir) { const p = s.pitirKonumu(a.pitir); if (p) { x = p.x + 0.9; z = p.z + 0.4; bak = p; } }
      if (a.hayvan) { const h = d.hayvanlar.find((v) => v.tur === a.hayvan); const p = h ? s.hayvanKonumu(h.id) : null; if (p) { x = p.x + 0.9; z = p.z + 0.4; bak = p; } }
      if (s.binis) s.atBin(false);
      if (a.ev) s.eveGir(d, bitenBolum(d), hediyeVarMi(d));
      if (a.koy) { s.koyGuncelle(kesilenKutukler(d), d.onarim, d.koyGezi.sandik); s.koyeGir(); }
      if (a.hasatSoru) { soruZorlaRef.current = true; hasatSonraRef.current = performance.now() + 900; }
      if (a.hayvanSoru) { hayvanZorlaRef.current = true; sonIsRef.current = "hayvan"; hasatSonraRef.current = performance.now() + 900; }
      if (a.kovanSoru) { hayvanZorlaRef.current = true; sonIsRef.current = "kovan"; hasatSonraRef.current = performance.now() + 900; }
      s.sekmeBitir(); s.oyuncuX = x; s.oyuncuZ = z; s.yon = a.yon ?? 0; yolRef.current = null;
      if (bak) s.yuzunuDondur(bak.x, bak.z);
      // ⛄ Kışın serbest kardan adam: topun yanına (topların yeri taramayla seçildiği için oyunda bilinir).
      { const t = a.kardanTopa !== undefined ? serbestKardanRef.current?.st.toplar[a.kardanTopa] : undefined; if (t) { s.oyuncuX = t.x + 0.7; s.oyuncuZ = t.z; s.yuzunuDondur(t.x, t.z); } }
      if (a.tezgah !== undefined) {
        senlikBaslat(a.tezgah);
        // ⛄ Canlanma denemesi: iki top kaidede, üçüncüsü çocuğun önünde; çocuk kaidenin yanında (düğme ⬆️ Koy).
        const ks = senlikRef.current;
        if (a.kardanSon && ks?.tur === "kardan") {
          kardanKoy(ks, 0); kardanKoy(ks, 1); ks.tasinan = 2;
          s.oyuncuX = KARDAN.kaide.x + 1.1; s.oyuncuZ = KARDAN.kaide.z + 0.3; s.yuzunuDondur(KARDAN.kaide.x, KARDAN.kaide.z);
          kardanCiz(ks);
        }
      } else if (a.pencere === "sepet") setModal({ tur: "pano", sekme: "sepet" });
      else if (a.pencere === "mod") setModal({ tur: "mod" });
      else if (a.pencere === "enerji") setModal({ tur: "enerji" });
      else if (a.pencere === "hayvan") setModal({ tur: "dukkan", sekme: "hayvan" });
      // 🔨 Bina ve çok büyük engel işleri köydeki Marangoz'un "Çiftlik işleri" sekmesinde ("binalar": eski çiftlik penceresinin adı).
      else if (a.pencere === "binalar" || a.pencere === "marangozTasi") setModal({ tur: "dukkan", sekme: "hayvan", satici: "marangoz" });
      else if (a.pencere === "gorevler") setModal({ tur: "gorevler" });
      else if (a.derin) derineGir();
      else if (a.bulmaca !== undefined) bulmacaBaslat(a.bulmaca);
      else if (a.magaraKat !== undefined) {
        asansorGit(a.magaraKat, true);
        if (a.pilot === "zipla") window.setTimeout(() => pilotBaslat(), 400);
        if (a.madenSoru) window.setTimeout(() => madenSoruDene(), 500);
      }
      else if (a.eylem) {
        if (a.soruZorla) soruZorlaRef.current = true;
        eylemYap(hedefBul());
        if (a.madenSoru) window.setTimeout(() => madenSoruDene(), 500);
      }
      if (sn) bildir("🧪", `${sn.ad} — ${sn.gor}`);
    }, 600) : 0;
    const gizlen = () => { if (document.hidden) kaydetSimdi(); };
    document.addEventListener("visibilitychange", gizlen);
    return () => {
      cancelAnimationFrame(raf);
      goruntuBirak();
      clearInterval(hudT);
      clearInterval(veriT);
      document.removeEventListener("visibilitychange", veriGorunurluk);
      window.removeEventListener("pagehide", veriKapanis);
      veriKapanis();
      clearTimeout(duyuruT);
      clearTimeout(acilisT);
      clearTimeout(denemeT);
      ro.disconnect();
      document.removeEventListener("visibilitychange", gizlen);
      yagmurSesRef.current?.dur(); yagmurSesRef.current = null;
      ciftlikMuzik.dur();
      clearTimeout(kayitZamanRef.current);
      // Çekilmekte olan dev ürün kaybolmasın: çıkarken sepete girer (ceza yok).
      const ck = cekRef.current;
      if (ck) { parlakHasatBitir(d, ck.urun, true); cekRef.current = null; }
      kaydetSimdi();
      // Gün bitmeden çıkan çocuğun oyunu da günlük seriyi besler.
      // (Sayaç ref'i bilerek SON değeriyle okunur — kurulumdaki kopya değil.)
      if (!gunKaydedildi.current && eylemSay.current >= 5) oyunBitti("ciftlik", d.bugunKazanc, { birim: "altın" });
      asansorS.birak();
      s.dispose();
      sahneRef.current = null;
      if (import.meta.env.DEV) delete (window as unknown as Record<string, unknown>).__ciftlik;
    };
    // Kurulum bir kez: işleyiciler ref'lerle güncel kalıyor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- ⛏️ madende basılı tutunca kazma ---------------------------------------------
  // Kullanıcı: *"kazmayı sürekli ekrana basmak zorunda kalıyoruz, click oyunlarına benzedi ... basılı da
  // tutabilelim kazarken"*. EKRAN (parmak kıpırdamadan `EKRAN_TUT_MS` basılı kalınca; 23 Kasım 2026'dan beri
  // büyük düğme madende zıplatır) ya da E/Enter basılı kaldıkça çocuk `KAZMA_TUTMA_MS` arayla
  // vurur: tempo kazma sallanışının süresi, hızlı dokunan çocuktan HIZLI değil (kolaylık, hız hilesi değil).
  // Önündeki taş kırılınca sıradakine geçer (`magaraOnu`: baktığı yön, yoksa dibindeki; dönüş eylemin
  // kendisinde). Önünde kırılacak şey yoksa SALLAMAZ (merdivene, sandığa, çeşmeye asla vurmaz). İki elle:
  // bir parmak joystick'le yürürken öteki ekranda basılı kalırsa yeni taşa varınca vurmayı sürdürür.
  // BİTER: parmak/tuş kalkınca, basılı parmak KAYINCA (o artık joystick'tir), kırılan taşın altından MERDİVEN
  // çıkınca (çocuk kutlamayı görsün, kazarak geçip gitmesin), soru açılınca ya da açıkken (yıldızlı taş: soru açılır, AYNI basış şıkka vuramaz; yeni basış
  // gerekir), enerji bitince (uyarı bir kez), pencere/sinema/ayar/balık açılınca, bayılınca, sekme
  // gizlenince, madenden çıkınca. Tek dokunuş bugünkü gibi tek vuruş. Yalnız MADENDE kazma için.
  const tekrarRef = useRef<ReturnType<typeof setInterval>>();
  /** Basılı tutulan kazmanın kaynağı (ekran ya da tuş); null = tutma yok. */
  const kazTutKaynakRef = useRef<"ekran" | "tus" | null>(null);
  /** ↔️ Yatay dokunmatik ekranda parmağın yanı (sol: yürü, sağ: iş); dikeyde null. */
  const bolgeBul = useCallback((x: number, _y: number, tur: string) => {
    const r = wrapRef.current?.getBoundingClientRect();
    return r ? ekranBolgesi(x - r.left, r.width, r.height, tur) : null;
  }, []);
  /** Madende ekranda kıpırdamadan basılı duran parmak: süre dolunca kazma tutması başlar. */
  const ekranTutRef = useRef<{ id: number; sx: number; sy: number; zaman: ReturnType<typeof setTimeout> } | null>(null);
  const madenSoruAcik = useCallback(() => { const ms = madenSoruRef.current; return !!ms && !ms.bitti; }, []);
  /** Önündeki (çerçeveli) hücre kırılabilir ise onun sırası (yıldızlı taş dahil), değilse null. */
  const kazilirOn = useCallback((): number | null => {
    const s = sahneRef.current;
    const mo = s?.magarada ? s.magaraOnu() : null;
    return mo && (kirilirMi(mo.c) || (mo.c.tur === "tas" && !!mo.c.soru)) ? mo.i : null;
  }, []);
  /** Kattaki açık merdiven sayısı: basılı tutarken saklı merdiven çıktıysa tutma biter. */
  const merdivenSay = useCallback(() => {
    const k = sahneRef.current?.magarada ? katRef.current : null;
    let n = 0;
    if (k) for (const c of k.hucreler) if (c.tur === "merdiven") n++;
    return n;
  }, []);
  /** Az önceki vuruş tutmayı bitirmeli mi: enerji yetmedi, soru açıldı ya da merdiven çıktı. */
  const kazTutKesildi = useCallback((red: number, merdiven: number) => enerjiRetRef.current !== red || madenSoruAcik() || merdivenSay() > merdiven, [madenSoruAcik, merdivenSay]);
  const kazTutBitir = useCallback(() => {
    kazTutKaynakRef.current = null;
    clearInterval(tekrarRef.current);
  }, []);
  const kazTutBasla = useCallback((kaynak: "ekran" | "tus") => {
    clearInterval(tekrarRef.current);
    kazTutKaynakRef.current = kaynak;
    tekrarRef.current = setInterval(() => {
      const s = sahneRef.current;
      if (!s?.magarada || modalRef.current || ayarPaneliAcik() || soruRef.current || gosteriRef.current || balikRef.current
        || oltaRef.current || document.hidden || madenSoruAcik()) { kazTutBitir(); return; }
      const i = kazilirOn();
      if (i === null) return;
      const red = enerjiRetRef.current, mer = merdivenSay();
      eylemYap({ tur: "magara", i });
      if (kazTutKesildi(red, mer)) kazTutBitir();
    }, KAZMA_TUTMA_MS);
  }, [eylemYap, kazilirOn, kazTutBitir, kazTutKesildi, madenSoruAcik, merdivenSay]);
  /** Ekrandaki basılı parmak kalktı / kaydı / pencere açıldı: bekleyen tutma iptal, süren ekran tutması biter. */
  const ekranTutBirak = useCallback(() => {
    const t = ekranTutRef.current;
    if (t) clearTimeout(t.zaman);
    ekranTutRef.current = null;
    if (kazTutKaynakRef.current === "ekran") kazTutBitir();
  }, [kazTutBitir]);
  /**
   * 👆⛏️ Madende ekrana değen parmak: kıpırdamadan `EKRAN_TUT_MS` basılı kalırsa önündeki taşa vurur ve tutma
   * başlar. Kısa dokunuşla (bırakmada tek vuruş, `dokunusYuru`) çakışmaz: süre dokunuş sınırından uzun, o
   * yüzden uzun basışın kalkışı dokunuş sayılmaz. Parmak kayarsa joystick olur, tutma başlamaz / biter.
   */
  const ekranTutBasla = useCallback((e: { pointerId: number; clientX: number; clientY: number; pointerType: string }) => {
    if (ekranTutRef.current || !sahneRef.current?.magarada) return;
    if (bolgeBul(e.clientX, e.clientY, e.pointerType) === "joy") return;   // ↔️ yatayda sol yan yalnız yürütür
    const id = e.pointerId;
    const zaman = setTimeout(() => {
      if (ekranTutRef.current?.id !== id) return;
      const s = sahneRef.current;
      if (!s?.magarada || modalRef.current || ayarPaneliAcik() || soruRef.current || gosteriRef.current || balikRef.current
        || oltaRef.current || madenSoruAcik()) return;
      const i = kazilirOn();
      if (i === null) return;
      const red = enerjiRetRef.current, mer = merdivenSay();
      eylemYap({ tur: "magara", i });
      tazele();
      if (!kazTutKesildi(red, mer)) kazTutBasla("ekran");
    }, EKRAN_TUT_MS);
    ekranTutRef.current = { id, sx: e.clientX, sy: e.clientY, zaman };
  }, [bolgeBul, eylemYap, kazilirOn, kazTutBasla, kazTutKesildi, madenSoruAcik, merdivenSay, tazele]);
  // Basılı parmak nerede kalkarsa kalksın (tuval parmağı yakalar ama ikinci parmak yakalanmaz) pencereden dinlenir;
  // parmak eşikten fazla KAYINCA da biter (o artık joystick). Sekme gizlenince de biter.
  useEffect(() => {
    const kalkti = (e: PointerEvent) => { if (e.pointerId === ekranTutRef.current?.id) ekranTutBirak(); };
    const kaydi = (e: PointerEvent) => {
      const t = ekranTutRef.current;
      if (t && e.pointerId === t.id && Math.hypot(e.clientX - t.sx, e.clientY - t.sy) > CIFTLIK_JOY.ESIK) ekranTutBirak();
    };
    window.addEventListener("pointermove", kaydi);
    const gizlendi = () => { if (!document.hidden) return; ekranTutBirak(); if (kazTutKaynakRef.current) kazTutBitir(); };
    window.addEventListener("pointerup", kalkti);
    window.addEventListener("pointercancel", kalkti);
    document.addEventListener("visibilitychange", gizlendi);
    return () => {
      window.removeEventListener("pointermove", kaydi);
      window.removeEventListener("pointerup", kalkti);
      window.removeEventListener("pointercancel", kalkti);
      document.removeEventListener("visibilitychange", gizlendi);
    };
  }, [ekranTutBirak, kazTutBitir]);

  // ---- klavye -------------------------------------------------------------------
  useEffect(() => {
    const T = tuslarRef.current;
    const CEK_TUSLARI = ["Space", "KeyE", "Enter", "ArrowUp", "KeyW"];
    const asagi = (e: KeyboardEvent) => {
      // 🎚️ Ayar paneli açıkken tuş oyuna gitmez ve ENGELLENMEZ (odaktaki sürgü ok tuşuyla kaysın).
      if (ayarPaneliAcik()) return;
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(e.code)) e.preventDefault();
      // 🏘️ Köye dönüş beklenirken tuş oyuna gitmez.
      if (koyeDonusBekliyorRef.current) return;
      // Balık mini oyunu: basılı tut = bölge yükselir.
      if (balikRef.current) { if (CEK_TUSLARI.includes(e.code)) basiliRef.current = true; return; }
      if (e.code === "Escape") {
        // 🦅 Bina yerleştirme kipinde Esc = ✖ Vazgeç (masaüstü).
        if (yerlesRef.current && !modalRef.current && !soruRef.current) { sfx("kaydir"); yerlesIptal(); return; }
        if (!soruRef.current && modalRef.current && modalRef.current.tur !== "gece") setModal(null);
        return;
      }
      // 💬 Konuşma bandı açıkken (ara sahne de tek söz de) Enter ve Boşluk ▶/✓ ile AYNI işi yapar; odak gerekmez,
      // taze dokunuş kuralı `dokun`un içinde. Odaktaki düğmenin kendi tıkı engellenir (çift ilerleme olmasın).
      if (!modalRef.current && !soruRef.current && (e.code === "Enter" || e.code === "Space" || e.code === "NumpadEnter") && document.querySelector("[data-olay-ileri]")) {
        e.preventDefault();
        if (!e.repeat) gosteriRef.current?.dokun?.();
        return;
      }
      if (modalRef.current || soruRef.current || gosteriRef.current) return;
      T.add(e.code);
      const sm = sahneRef.current;
      if (sm?.magarada && !onSalonMu(katRef.current) && !e.repeat) {
        // ⛏️ E / Enter basılı kalırsa kazma sürer (ekrandaki tutmayla aynı kural: basış anında önünde kırılacak taş var, soru yok).
        const kazTut = (e.code === "KeyE" || e.code === "Enter") && !madenSoruAcik() && kazilirOn() !== null;
        const red = enerjiRetRef.current, mer = merdivenSay();
        // ⌨️ Madende iki iş iki tuş (telefondaki gibi): Boşluk zıplar, E / Enter baktığı yöne vurur.
        if (e.code === "Space") eylemYap({ tur: "hopla" });
        else if (e.code === "KeyE" || e.code === "Enter") { const mo = sm.magaraOnu(); eylemYap(mo ? { tur: "magara", i: mo.i } : null); }
        if (kazTut && !kazTutKesildi(red, mer)) kazTutBasla("tus");
      } else if (!e.repeat && (e.code === "Space" || e.code === "KeyE" || e.code === "Enter")) girdiEylem(hedefBul(), true);
      if (!e.repeat && e.code === "KeyH") binisDegistir();
      const m = /^Digit([1-9])$/.exec(e.code);
      if (m) {
        const sahip = EKIN_SIRASI.filter((t) => (durumRef.current.tohum[t] ?? 0) > 0);
        const t = sahip[Number(m[1]) - 1];
        if (t) setSeciliTohum(t);
      }
    };
    const yukari = (e: KeyboardEvent) => {
      T.delete(e.code);
      if (CEK_TUSLARI.includes(e.code)) basiliRef.current = false;
      if ((e.code === "KeyE" || e.code === "Enter") && kazTutKaynakRef.current === "tus") kazTutBitir();
    };
    const bulanik = () => { T.clear(); basiliRef.current = false; ekranTutBirak(); if (kazTutKaynakRef.current) kazTutBitir(); };
    window.addEventListener("keydown", asagi);
    window.addEventListener("keyup", yukari);
    window.addEventListener("blur", bulanik);
    return () => {
      window.removeEventListener("keydown", asagi);
      window.removeEventListener("keyup", yukari);
      window.removeEventListener("blur", bulanik);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Endless Mum'dan taşındığı gibi; bağımlılık eklemek davranışı değiştirir
  }, [binisDegistir, eylemYap, girdiEylem, hedefBul, kazilirOn, kazTutBasla, kazTutBitir, kazTutKesildi, madenSoruAcik, merdivenSay, setModal, setSeciliTohum, yerlesIptal]);

  // ---- yüzen joystick + dokun-yürü (ikisi de tuvalin üstünde) ----------------------
  // Ekranın HERHANGİ bir yerine basıp sürüklemek yürütür; taban parmağın ilk
  // değdiği yerde belirir. Sürüklemeden kalkan kısa dokunuş "oraya yürü/yap".
  // Kurallar ve sayılar `_ciftlikGirdi.ts`te (bekçisi var).
  const { joy, sifirla: joySifirla, yuzeyProps } = useYuzenJoystick({
    girdiRef,
    // 🦅 Yerleştirme kipinde joystick KAPALI (dokunuşları yerleştirme yüzeyi alır; bu da ikinci bekçi).
    engelli: () => !!(modalRef.current || ayarPaneliAcik() || soruRef.current || gosteriRef.current || balikRef.current || yerlesKilidiRef.current()),
    // 🎚️ Yarıçap ve eşik ayar panelinden (`CIFTLIK_JOY`; varsayılan kancanın kendi sayıları 52 / 14). Kanca
    // seçenekleri her harekette okur; alıcı (get) sayesinde sürgü yeniden çizim beklemeden etki eder.
    get yaricap() { return CIFTLIK_JOY.YARICAP; },
    onBasla: sesiAc,
    onDokunus: dokunusYuru,
    onJoyDokunus: joyYaniDokunus,
    // ⚠️ PARMAK DEĞDİĞİ AN ZIPLAMA KALDIRILDI (`onBasis` yok). Denendi: joystick de parmağın ilk
    // değdiği yerde açıldığı için YÜRÜMEK İSTEYEN HER DOKUNUŞ önce zıplatıyordu (kullanıcı:
    // *"zıplıyor, ondan sonra joystick çıkıyor — joystick'i açmak için ekrana dokunmak lazım"*).
    // Tek parmak iki işi aynı anda başlatamaz; niyet ancak parmak kayınca (yürü) ya da kalkınca
    // (iş) belli olur. Madende zıplama 23 Kasım 2026'dan beri YALNIZ büyük düğmede (ve PC'de Boşluk'ta);
    // ekrana dokunuş orada hep vurur.
    // ✌️ İki elle: bir parmak yürütürken öteki ekrana basınca iş yapar (kaz / sula / topla…).
    onIkinci: () => {
      if (!sahneRef.current) return;
      girdiEylem(hedefBul(), true);
      tazele();
    },
    esik: () => CIFTLIK_JOY.ESIK,
    // ↔️ Yatay tutulunca sol yarı joystick, sağ yarı iş (dokun = vur/yap, madende basılı tut = kaz). Dikey aynı.
    bolge: bolgeBul,
  });
  const joySifirlaRef = useRef(joySifirla);
  joySifirlaRef.current = joySifirla;

  // ---- eylem düğmesi (basılı tutunca tekrar) -------------------------------------
  // (`tekrarRef` ve madendeki kazma tutması yukarıda: "madende basılı tutunca kazma".)
  const dugmeBas = () => {
    if (ayarPaneliAcik()) return;   // 🎚️ panel açıkken eylem düğmesi oyuna gitmez (oyun duruyor)
    // 🪨↺ Taş Bahçesi'nde oda çözülemez olduysa büyük düğme odayı baştan kurar.
    { const b = bulmacaRef.current; if (sahneRef.current?.bulmacada && b?.sikisti && !b.cozuldu) { bulmacaBaslat(b.no); tone(520, 0.12, "triangle", 0, 0.05); return; } }
    // 🦘 Madende büyük düğme HEP zıplatır (vurmak ekrana dokunarak / basılı tutarak). Süren ekran tutmasına
    // dokunmaz: iki elle bir parmak kazarken öteki zıplayabilir.
    // 🛗 Ön salonda zıplama yok: düğme önündeki şeyin işini yapar (asansör, kuyu ağzı).
    // 🛗 Kabinin içinde (ya da önünde) büyük düğme "Asansör"dür: kata seçme penceresini açar (zıplamaz).
    if (sahneRef.current?.magarada && !onSalonMu(katRef.current) && sahneRef.current.magaraOnu()?.c.tur !== "asansor") { eylemYap({ tur: "hopla" }); return; }
    const ilk = hedefBul();
    clearInterval(tekrarRef.current);
    // 👆 Tur 75: artçı sayılıp yok sayılan basış tutma da başlatmaz (parmağı kaldırıp yeniden basmak gerekir).
    if (!girdiEylem(ilk, true)) return;
    // 👆 Tur 75: tutma yalnız TARLA ZİNCİRİNDE sürer (tarla işiyle, çekişle ya da boşlukta başlayan tutuş). Taş,
    // kütük, ağaç, meyve, hayvan… ile başlayan tutuş o iş bitince başka hedefe (tarlaya) kendiliğinden geçmez.
    if (ilk && ilk.tur !== "kare" && ilk.tur !== "cek") return;
    // Çekişle başlayan basılı tutuş yalnız ÇEKER (ürün çıkınca tarla işine geçmez); tarla işiyle
    // başlayan tutuş (sıra sıra hasat) dev ürüne denk gelirse onu da çeker.
    const yalnizCek = ilk?.tur === "cek";
    // 🌾 Serbest tarla: çimenin her karesi "Çapala" olabildiği için yeni çapa YALNIZ çapayla başlayan tutuşta tekrarlanır
    // (eskiden tarlanın kenarında "kilitli" çıkıp dururdu; şimdi hasatla, sulamayla başlayan tutuş tarladan çıkınca
    // çayırı sürmeye geçmesin).
    const capaTut = ilk?.tur === "kare" && ilk.eylem === "capala";
    clearInterval(tekrarRef.current);
    tekrarRef.current = setInterval(() => {
      const h = hedefBul();
      // Tarla işleri ve dev ürünü çekmek basılı tutunca tekrarlanır (kaldırınca durur).
      if (h?.tur === "cek" || (!yalnizCek && h?.tur === "kare" && (["ek", "sula", "hasat"].includes(h.eylem) || (h.eylem === "capala" && capaTut)))) girdiEylem(h, false);
    }, capaTut ? CAPA_TEKRAR_MS : TEKRAR_MS);
  };
  // Madendeki kazma tutması (ekran / tuş) aynı zamanlayıcıyı kullanır: düğme bırakılınca o sürmeye devam eder.
  const dugmeBirak = () => { if (!kazTutKaynakRef.current) clearInterval(tekrarRef.current); };
  useEffect(() => () => clearInterval(tekrarRef.current), []);
  // ⚠️ PENCERE AÇILINCA KONTROLLER SÖKÜLÜR — bırakma olayı hiç gelmez. Sıfırlanmasa
  // pencere kapanınca çocuk kendiliğinden yürümeye / hasat etmeye devam ederdi.
  useEffect(() => {
    if (!modal && !soru && !gosteriYazi && !sinemaAcik && !balikAcik) return;
    joySifirla();
    ekranTutBirak();
    kazTutBitir();   // zamanlayıcıyı da durdurur (eylem düğmesinin tekrarı dahil)
  }, [modal, soru, gosteriYazi, sinemaAcik, balikAcik, joySifirla, ekranTutBirak, kazTutBitir]);
  // Balık oyununda parmak NEREDE kalkarsa kalksın bölge düşmeye başlar
  // (ÇEK düğmesine basan parmak oyuna basılı geçer, düğme çoktan gizlenmiştir).
  useEffect(() => {
    if (!balikAcik) return;
    const birak = () => { basiliRef.current = false; };
    window.addEventListener("pointerup", birak);
    window.addEventListener("pointercancel", birak);
    return () => { window.removeEventListener("pointerup", birak); window.removeEventListener("pointercancel", birak); };
  }, [balikAcik]);

  const d = durumRef.current;
  const cikis = () => { kaydetSimdi(); navigate("/oyunlar"); };

  // ---- pencereler -----------------------------------------------------------------
  const sahipTohumlar = EKIN_SIRASI.filter((t) => (d.tohum[t] ?? 0) > 0);

  return (
    <div ref={wrapRef} className="ciftlik-kok fixed inset-x-0 top-0 select-none overflow-hidden overscroll-none bg-sky-200 font-display" onContextMenu={(e) => e.preventDefault()}>
      <style>{CSS}</style>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full touch-none"
        {...yuzeyProps}
        // ⛏️ Madende ekranda basılı tutmak kazar (yakalama evresi: joystick kancasıyla yarışmaz, onu değiştirmez).
        onPointerDownCapture={ekranTutBasla}
      />

      {/* Yüzen joystick: parmağın değdiği yerde (dokunuşları tuvale bırakır). */}
      <YuzenJoystick joy={joy} yaricap={CIFTLIK_JOY.YARICAP} />

      {/* 🦅 Yerleştirme kipi: tuvalin üstünde dokunuş yüzeyi (joystick yerine; `yerlesYuzey`) ve kırmızı gölgenin nedeni. */}
      {yerles && <div data-yerles-yuzey className="absolute inset-0 touch-none" {...yerlesYuzey} />}
      {yerles && (
        <div ref={yerlesNedenEl} data-yerles-neden={yerles.neden ?? ""}
          className={cn("pointer-events-none absolute left-0 top-0 flex items-center gap-0.5 rounded-full border-4 border-white bg-rose-500 px-2 py-1 text-2xl shadow-elegant", (yerles.uygun || !yerles.neden) && "hidden")}>
          <span className="text-xl leading-none">🚫</span><span className="leading-none">{yerles.neden}</span>
        </div>
      )}

      {/* 🎚️ Ayar paneli düğmesi — yalnız yönetici / test araçları; açıkken oyun durur (pencere sayılır). */}
      <AyarDugmesi oyun="ciftlik" />

      {/* Uçan "+1" yazıları */}
      <div ref={ucanKabiRef} className="pointer-events-none absolute inset-0">
        {ritim && (
          // Sağma/kırkma ritmi: ibre gidip gelir, yeşilde düğmeye bas (okuma yok, renk + hareket).
          <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full" style={{ left: ritim.x, top: ritim.y }}>
            <div className="relative h-6 w-40 overflow-hidden rounded-full border-4 border-white bg-rose-300/90 shadow-elegant">
              <div className="absolute inset-y-0 bg-emerald-400" style={{ left: `${ritim.yesil[0] * 100}%`, width: `${(ritim.yesil[1] - ritim.yesil[0]) * 100}%` }} />
              <div className="ciftlik-ibre absolute inset-y-0 w-1.5 -translate-x-1/2 rounded-full bg-slate-900" style={{ animationDuration: `${RITIM_PERIYOT / 2}s` }} />
            </div>
            <div className="mt-0.5 text-center text-xs font-extrabold text-white drop-shadow">{t3(M3.yesildeBas, lang)}</div>
          </div>
        )}
        {ucanlar.map((u) => (
          <div
            key={u.id}
            className="ciftlik-ucan absolute whitespace-nowrap text-lg font-extrabold text-white"
            style={{ left: u.x, top: u.y, color: u.renk, textShadow: "0 2px 0 rgba(0,0,0,.55), 0 0 6px rgba(0,0,0,.35)" }}
          >{u.metin}</div>
        ))}
      </div>

      {/* Ödül uçuşları: kazanılanın RESMİ HUD'daki yerine uçar (en üst katman). */}
      <div ref={odulKabiRef} className="pointer-events-none absolute inset-0 z-40">
        {oduller.map((o) => (
          <div
            key={o.id}
            className="ciftlik-odul absolute text-4xl leading-none"
            style={{ left: o.x, top: o.y, animationDelay: `${o.gecikme}ms`, ["--dx" as string]: `${o.dx}px`, ["--dy" as string]: `${o.dy}px` }}
          >{o.ikon}</div>
        ))}
      </div>

      {/* Üst bar */}
      {hud && (
        // 🎬 Ara sahnede gizli (yerleşim kalır: bitince aynı yerde döner).
        <div ref={hudElRef} data-hud-ust="" style={araSahne ? { visibility: "hidden" } : undefined} className="ciftlik-hud pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <div data-hud-kutu="" className="flex min-w-0 flex-col gap-1.5">
            {/* 📱 Dar telefonda (360-412 px) düğmeler ezilmez, görev kartı sığmazsa ALT SATIRA geçer (23 Kasım 2026:
                360 px'te kart 20 px'e, tam ekran düğmesi 17 px'e eziliyordu). */}
            <div className="flex flex-wrap items-center gap-1.5 [&>*]:shrink-0">
              <button
                aria-label={t3(M3.cik, lang)}
                onClick={cikis}
                className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-black/35 text-white shadow-soft backdrop-blur active:scale-90"
              ><X className="h-6 w-6" /></button>
              <TamEkranDugmesi />
              <button
                aria-label={t3(M3.defter, lang)}
                onClick={() => setModal({ tur: "defter" })}
                className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-white/90 text-2xl shadow-soft active:scale-90"
              >📖</button>
              {/* 🧪 Deneme menüsü tek dokunuş: yönetici hesabında ya da bu cihazda bir büyük kapıyı bir kez geçtiyse. */}
              {(isAdmin || denemeKisayolAcik()) && (
                <button
                  aria-label="Deneme menüsü" data-deneme-kisayol=""
                  onClick={denemeMenusuAc}
                  className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100/95 text-2xl shadow-soft active:scale-90"
                >🧪</button>
              )}
              {/* ↩️ Deneme sürerken gerçek oyuna tek dokunuşla dönülür: deneme gerçek kaydı ETKİLEMEZ (yedekte durur). */}
              {denemeYedekOzeti() !== null && (
                <button
                  aria-label="Gerçek oyuna dön" data-deneme-geri=""
                  onClick={denemeYedekGeri}
                  className="pointer-events-auto flex h-11 items-center gap-1 rounded-2xl bg-amber-200/95 px-2.5 text-[11px] font-extrabold leading-tight text-amber-900 shadow-soft active:scale-95"
                >↩️ Gerçek<br />oyun</button>
              )}
              <button
                onClick={() => setModal({ tur: "gorevler" })}
                className="pointer-events-auto flex min-w-0 items-center gap-1.5 rounded-2xl bg-white/90 px-2.5 py-1.5 text-left shadow-soft active:scale-95"
              >
                <span className="flex shrink-0 flex-col items-center">
                  <span className="text-xl">{hud.gorev?.ikon ?? "🏆"}</span>
                  {/* 🔓 Kilit kuralı: şimdiki 8 hedeften kaçı bitti (6 olunca yenileri açılır). Öğreticide yok. */}
                  {(() => { const gr = simdikiGrup(d); return hud.gorev && gr && gr.son - gr.bas > 1 ? <span data-gorev-grup className="text-[9px] font-extrabold leading-none text-emerald-700">🎯{Math.min(gr.biten, gr.esik)}/{gr.esik}</span> : null; })()}
                </span>
                <span className="min-w-0">
                  <span data-gorev-metni className="line-clamp-3 min-w-[4.25rem] max-w-[7.25rem] text-[11px] font-extrabold leading-tight text-foreground sm:max-w-[16rem]">
                    {hud.gorev ? (lang === "en" ? hud.gorev.metinEn : hud.gorev.metin) : t3(M3.ciftlikUstasi, lang)}
                  </span>
                  {hud.gorev && (
                    <span className="mt-0.5 block h-1.5 w-full overflow-hidden rounded-full bg-black/10">
                      <span className="block h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(hud.gorev.ilerleme / hud.gorev.hedef) * 100}%` }} />
                    </span>
                  )}
                  {/* 🗺️ Yolculuğun sıradaki hedefi (uzun yol hep görünsün). */}
                  {(() => { const yh = siradakiHedef(d); return yh ? <span data-yol-hedefi className="mt-0.5 line-clamp-2 max-w-[7.25rem] text-[10px] font-bold leading-tight text-violet-700 sm:max-w-[16rem]">🗺️ {lang === "en" ? yh.metinEn : yh.metin}</span> : null; })()}
                </span>
              </button>
            </div>
            {canHud && !modal && !soru && (
              // 📱 Kalpler SOL HUD SÜTUNUNDA, görev kartının ALTINDA (Honor 9X, 24 Kasım 2026: sabit `top-[5.5rem]`te görev kartı
              // uzayınca / üst çentik payı büyüyünce kalpler kartın üstüne biniyordu). Eskiden: kalpler SOLDA durur (`self-start`): ortadayken dar telefonda (360 px) sağ sütunun gün çubuğu, taş/maden
              // sayaç satırı belirince aşağı kayıp kalplerin altına giriyordu ("Day 6" okunmuyordu; kapı klibi, 21 Kasım 2026).
              // 💥 Çarpmada (`vurus`) kutu kısa sallanır; giden kalp beyaz kalbin üstünde küçülerek kaybolur.
              <div key={canHud.vurus ? `kalp-${canHud.vurus}` : "kalp"} data-kalp={canHud.kalp} aria-label={t3(S3.kalpAria(canHud.kalp, canHud.azami), lang)}
                className={cn("pointer-events-none self-start rounded-full bg-white/90 px-3 py-1 text-base leading-none shadow-soft", canHud.vurus && "ciftlik-kalp-salla")}>
                {"❤️".repeat(Math.max(0, canHud.kalp))}
                {canHud.giden !== undefined && canHud.giden < canHud.azami && (
                  <span className="relative inline-block"><span className="opacity-30">🤍</span><span className="ciftlik-kalp-git absolute inset-0">❤️</span></span>
                )}
                <span className="opacity-30">{"🤍".repeat(Math.max(0, canHud.azami - canHud.kalp - (canHud.giden !== undefined && canHud.giden < canHud.azami ? 1 : 0)))}</span>
              </div>
            )}
          </div>
          <div data-hud-kutu="" className="flex flex-col items-end gap-1.5">
            <div className="flex items-center gap-1.5">
              <span ref={(el) => { hedefEl.current.altin = el; }} className="rounded-2xl bg-white/90 px-2.5 py-1.5 text-sm font-extrabold tabular-nums text-amber-700 shadow-soft">🪙 <SayanSayi deger={hud.altin} /></span>
              <span className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-white/90 text-sm font-extrabold text-violet-700 shadow-soft">
                ⭐{hud.seviye}
                <span className="absolute inset-x-1 bottom-0.5 h-1 overflow-hidden rounded-full bg-black/10">
                  <span className="block h-full bg-violet-500" style={{ width: `${hud.xpOran * 100}%` }} />
                </span>
              </span>
            </div>
            {(d.kaynak.odun > 0 || d.kaynak.tas > 0 || d.kaynak.yildiz > 0) && (
              <span data-kaynak className="rounded-2xl bg-white/85 px-2 py-1 text-[11px] font-extrabold tabular-nums text-foreground shadow-soft">
                🪵 {d.kaynak.odun} · 🪨 {d.kaynak.tas} · 🌟 {d.kaynak.yildiz}
              </span>
            )}
            <GunGostergesi gun={hud.gun} saat={hud.saat} hava={hud.hava} onUzunBas={denemeMenusuAc} />
            {hud.gunluk && hud.gunluk.toplam > 0 && (
              <button onClick={() => setModal({ tur: "gunluk" })} aria-label={t3(M3.gununIsleri, lang)}
                className={cn("pointer-events-auto rounded-2xl px-2.5 py-1 text-sm font-extrabold shadow-soft active:scale-95",
                  hud.gunluk.odul ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800")}>
                📋 {hud.gunluk.bitti}/{hud.gunluk.toplam}{hud.gunluk.odul ? " 🎁✓" : " 🎁"}
              </button>
            )}
            {hud.av && (
              <span ref={(el) => { hedefEl.current.senlik = el; }}
                className={cn("rounded-2xl px-2.5 py-1 text-sm font-extrabold shadow-soft",
                  hud.av.bulunan >= SENLIK_AV_SAYI ? "bg-emerald-100 text-emerald-700" : "bg-pink-100 text-pink-700")}>
                🔍 {hud.av.ikon} {hud.av.bulunan}/{SENLIK_AV_SAYI}
              </span>
            )}
            {hud.magara && (
              <span ref={(el) => { hedefEl.current.maden = el; }} className="max-w-[11rem] rounded-2xl bg-indigo-950/80 px-2.5 py-1 text-right text-xs font-extrabold text-indigo-50 shadow-soft">
                {hud.magara.kat === ON_SALON_KAT ? <span data-maden-salon="">🛗 ⛏️</span> : <>⛏️ {t3(S3.kat(hud.magara.kat), lang)}{hud.magara.kat === MAGARA_KAT ? " 💖" : ""}</>}
                {hud.magara.maden.length > 0 && <span className="block">{hud.magara.maden.map(([m, n]) => `${madenIkon(m)}${n}`).join(" ")}</span>}
              </span>
            )}
            {hud.mercan && (
              <span className="rounded-2xl bg-cyan-100 px-2.5 py-1 text-right text-sm font-extrabold text-cyan-800 shadow-soft">
                🪸 {hud.mercan.iyi}/{MERCAN_YERLERI.length} · 🗑️ {hud.mercan.cop}/{MERCAN_YERLERI.length * 3}
                {hud.mercan.tanilan.length > 0 && <span className="block text-xs">{hud.mercan.tanilan.join(" ")}</span>}
              </span>
            )}
            {hud.bulmaca && (
              <span className="flex items-center gap-1.5">
                <span className="rounded-2xl bg-stone-100 px-2.5 py-1 text-right text-sm font-extrabold text-stone-700 shadow-soft">
                  🪨 {hud.bulmaca.no + 1}/{ODA_SAYISI} · 🌸 {hud.bulmaca.dolu}/{hud.bulmaca.tabla}{hud.bulmaca.kapi ? " ✓" : ""}
                </span>
                {!hud.bulmaca.kapi && (
                  <button onClick={() => { const b = bulmacaRef.current; if (b) { bulmacaBaslat(b.no); tone(520, 0.12, "triangle", 0, 0.05); } }}
                    aria-label={t3(M3.odayiBastan, lang)} className={cn("pointer-events-auto rounded-2xl bg-white/90 px-2.5 py-1 text-sm font-extrabold text-stone-700 shadow-soft active:scale-95", hud.bulmaca.sikisti && "ciftlik-dinle-zipla bg-amber-200 ring-2 ring-amber-500")}>↺</button>
                )}
              </span>
            )}
            {hud.etkinlik && (
              <span className={cn("rounded-2xl px-2.5 py-1 text-right text-sm font-extrabold shadow-soft",
                hud.etkinlik.bulunan >= ETKINLIK_SAYI ? "bg-emerald-100 text-emerald-700" : "bg-sky-100 text-sky-800")}>
                {hud.etkinlik.ikon} {hud.etkinlik.bulunan}/{ETKINLIK_SAYI}{hud.etkinlik.bulunan >= ETKINLIK_SAYI ? " ✓" : ""}
                {!hud.etkinlik.basladi && <span className="block text-xs">{t3(M3.aksamBaslar, lang)}</span>}
              </span>
            )}
            {hud.golge && (
              <span ref={(el) => { hedefEl.current.maden = el; }} className="rounded-2xl bg-indigo-950/85 px-2.5 py-1 text-right text-sm font-extrabold text-indigo-50 shadow-soft">
                🔦 {t3(S3.kat(hud.golge.kat), lang)} · 🌫️ {hud.golge.kalan}
                <span className="block">{"❤️".repeat(Math.max(0, hud.golge.kalp))}{"🤍".repeat(Math.max(0, hud.golge.kalpAzami - hud.golge.kalp))} · ✨{hud.golge.toz}</span>
              </span>
            )}
            {hud.koru && (
              <span ref={(el) => { hedefEl.current.maden = el; }} className="rounded-2xl bg-indigo-900/80 px-2.5 py-1 text-right text-sm font-extrabold text-amber-100 shadow-soft">
                🫙 {hud.koru.bocek}/{KORU_BOCEK} · ✨{hud.koru.toz}
                {!hud.koru.pinar && <span className="block text-xs">{t3(M3.pinarBekliyor, lang)}</span>}
              </span>
            )}
            {hud.orman && (
              <span className="rounded-2xl bg-emerald-100 px-2.5 py-1 text-right text-sm font-extrabold text-emerald-800 shadow-soft">
                🌲 {hud.orman.hayvanlar.map((h, i) => <span key={i} className={h.gorundu ? "" : "opacity-40 grayscale"}>{h.ikon}</span>)} · 🍄 {hud.orman.mantar}/{hud.orman.mantarTop}
                {hud.orman.ipucu && <span className="block text-xs">{t3(hud.orman.ipucu === "dur" ? M3.ormanDur : M3.ormanYanina, lang)}</span>}
              </span>
            )}
            {hud.yayla && (
              <span className="rounded-2xl bg-lime-100 px-2.5 py-1 text-sm font-extrabold text-lime-800 shadow-soft">
                🐑 {t3(S3.cayirda(hud.yayla.cayirda, hud.yayla.suru), lang)}{hud.yayla.vardi ? " ✓" : ""}
              </span>
            )}
            {hud.senlikOyun && (
              <span className="rounded-2xl bg-pink-100 px-2.5 py-1 text-sm font-extrabold text-pink-800 shadow-soft">
                {hud.senlikOyun.ikon} {hud.senlikOyun.metin}
                {hud.senlikOyun.sallanti !== undefined && (
                  <span className="mt-0.5 block h-2 w-24 overflow-hidden rounded-full bg-emerald-200">
                    <span className={cn("block h-full rounded-full", hud.senlikOyun.sallanti > 0.7 ? "bg-rose-500" : hud.senlikOyun.sallanti > 0.4 ? "bg-amber-400" : "bg-emerald-500")} style={{ width: `${hud.senlikOyun.sallanti * 100}%` }} />
                  </span>
                )}
              </span>
            )}
            {hud.yayla?.can && !hud.yayla.vardi && (
              <button onClick={() => { sahneRef.current?.yaylaCanCal(); tone(1320, 0.3, "sine", 0, 0.08); tone(1760, 0.4, "sine", 0.12, 0.06); }}
                className="pointer-events-auto rounded-2xl bg-sky-100 px-2.5 py-1 text-sm font-extrabold text-sky-800 shadow-soft active:scale-95">{t3(M3.can, lang)}</button>
            )}
            <span data-salla="kova" className="inline-block rounded-2xl bg-white/90 px-2 py-1 text-xs font-extrabold text-sky-700 shadow-soft">
              🪣 <span className="inline-block h-2 w-14 overflow-hidden rounded-full bg-sky-100 align-middle">
                <span className="block h-full rounded-full bg-sky-500 transition-all" style={{ width: `${(hud.kovaSu / hud.kovaKap) * 100}%` }} />
              </span>
            </span>
            {/* ⚡ Enerji çubuğu: dokununca yemek penceresi. Rakam yok (okuma gerektirmez); renk + 😴. */}
            <button key={`enerji-${enerjiUyari}`} data-enerji="" data-salla="enerji" onClick={() => setModal({ tur: "enerji" })}
              aria-label={t3(S3.enerjiAria(Math.round(hud.enerji.deger), hud.enerji.azami), lang)}
              className={cn("pointer-events-auto rounded-2xl bg-white/90 px-2 py-1 text-xs font-extrabold text-amber-700 shadow-soft active:scale-95", enerjiUyari > 0 && "ciftlik-dinle-zipla")}>
              {hud.enerji.deger <= 0.01 ? "😴" : "⚡"} <span className="inline-block h-2 w-14 overflow-hidden rounded-full bg-amber-100 align-middle">
                <span className={cn("block h-full rounded-full transition-all", hud.enerji.deger / hud.enerji.azami > 0.5 ? "bg-emerald-500" : hud.enerji.deger / hud.enerji.azami > 0.2 ? "bg-amber-400" : "bg-rose-500")}
                  style={{ width: `${(hud.enerji.deger / hud.enerji.azami) * 100}%` }} />
              </span>
              {hud.enerji.guc && <span className="ml-1" title={adi(GUCLER[hud.enerji.guc], lang)}>{GUCLER[hud.enerji.guc].ikon}</span>}
            </button>
            {/* 👆 Madende dokunuşun vuracağı şey (eskiden büyük düğmenin üstündeydi; düğme artık hep zıplatır): yalnız ikon.
                📱 SÜTUNUN EN ALTINDA (kullanıcı, 24 Kasım 2026: telefonda çıkıp kaybolurken altındaki kova/enerji çubuklarını
                aşağı itiyordu; artık altında hiçbir şey yok, kimseyi kaydırmaz). */}
            {/* 🧭 Çözüm simgesi (🛒 💧 🛏️ 🪚): ok bu cihazda bir kez gösterildi, sonra burada sallanır; dokununca ok bir kez daha. */}
            {hud.ipucu && (
              <button data-ipucu={hud.ipucu} aria-label={hud.ipucu}
                onClick={() => { const ip = ipucuRef.current; if (!ip) return; const t = performance.now(); cozumOkuRef.current = { sebep: ip.sebep, yer: ip.yer, bitis: t + COZUM_OKU_MS, t0: t, uzaklasti: false }; ipucuRef.current = null; tazele(); }}
                className="ciftlik-ipucu pointer-events-auto flex h-12 w-12 items-center justify-center rounded-full border-4 border-white bg-amber-100 text-2xl leading-none shadow-card active:scale-90">
                {hud.ipucu}
              </button>
            )}
            {hud.magara?.hedef && hud.magara.hedef.ikon !== "✋" && (
              <span data-maden-hedef={hud.magara.hedef.ikon} aria-label={hud.magara.hedef.ad || undefined}
                className={cn("flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/80 bg-indigo-950/80 text-2xl leading-none shadow-soft",
                  !hud.magara.hedef.aktif && "opacity-50")}>
                {hud.magara.hedef.ikon}
              </span>
            )}
          </div>
        </div>
      )}

      {/* 💥 Taşçık çarpması: ekran kenarında TEK, yumuşak, kısa kırmızımsı parlama (tam ekran yanıp sönme yok). */}
      {canHud?.vurus && !modal && !soru ? <div key={`kenar-${canHud.vurus}`} aria-hidden className="ciftlik-kenar-parla pointer-events-none absolute inset-0" /> : null}

      {/* Bildirimler */}
      <div className="pointer-events-none absolute inset-x-0 top-[5.5rem] flex flex-col items-center gap-1.5 px-3">
        {bildirimler.map((b) => (
          <div key={b.id} className="ciftlik-bildirim max-w-md rounded-2xl bg-white/95 px-3 py-2 text-center text-sm font-extrabold text-foreground shadow-elegant">
            <span className="mr-1 text-lg">{b.ikon}</span>{b.metin}
          </div>
        ))}
      </div>

      {/* 🦅 Yerleştirme kipi: altta ortada büyük ✖ Vazgeç, ↻ Çevir, ✔ Tamam (Tamam yalnız yeşil gölgede basılır). */}
      {yerles && !modal && !soru && (
        <div data-yerles-cubuk className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-center gap-4 p-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button data-yerles-iptal onClick={() => { sfx("kaydir"); yerlesIptal(); }} aria-label={t3(M3.iptal, lang)}
            className="pointer-events-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-white/95 text-4xl font-extrabold text-rose-500 shadow-card active:scale-90">
            ✖
          </button>
          {!yerles.yapi && <button data-yerles-cevir onClick={yerlesCevir} aria-label={t3(M3.binaCevir, lang)}
            className="pointer-events-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-white/95 text-4xl font-extrabold text-foreground shadow-card active:scale-90">
            ↻
          </button>}
          <button data-yerles-kur={yerles.uygun ? "yesil" : "kirmizi"} onClick={yerlesBitirDugme} disabled={!yerles.uygun}
            aria-label={t3(yerles.tasi ? M3.buradaTasi : M3.binaKur, lang)}
            className={cn("pointer-events-auto flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-full border-[6px] shadow-elegant transition-transform",
              yerles.uygun ? "border-white bg-gradient-to-b from-lime-300 to-emerald-600 text-white active:scale-90" : "border-white/60 bg-slate-400/70 text-white/70")}>
            <span className="text-4xl leading-none drop-shadow">✔</span>
            <span className="mt-0.5 text-xs font-extrabold leading-tight drop-shadow">{t3(M3.tamam, lang).replace(/\s*✓$/, "")}</span>
          </button>
        </div>
      )}

      {/* Alt kontroller */}
      {hud && !modal && !soru && !balikAcik && !olayBant && (
        <div className="ciftlik-hud pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] max-[399px]:gap-1.5 max-[399px]:px-2">
          {/* İpucu halkası: dokunuşu YAKALAMAZ (tuvale geçer) — buradan da, ekranın
              başka her yerinden de sürüklemek yürütür. Joystick açıkken gizlenir. */}
          {/* `data-ok-yasak`: madendeki kenar oku bu kutulara binmez (`okKenarAyarla`). */}
          {/* 📱 Dar telefonda (360 px, Honor 9X) halka küçülür: 128 px halka + tepsi + 112 px düğme sığmıyor, düğme sağdan taşıyordu. */}
          <div data-ok-yasak className="shrink-0"><JoystickIpucu gizli={!!joy || !!gosteriYazi || !!yerles} className="max-[399px]:h-20 max-[399px]:w-20" /></div>

          <div className={cn("pointer-events-auto flex flex-col items-center gap-1.5", yerles && "invisible")}>
            {tepsi && (
              <div className="ciftlik-bildirim flex max-w-[11rem] flex-wrap justify-center gap-1 rounded-2xl bg-white/95 p-1.5 shadow-elegant sm:max-w-xs">
                {sahipTohumlar.length === 0 && !(d.esya.fiskiye > 0) && (
                  <span className="flex items-center gap-1 px-2 py-1 text-xs font-bold text-muted-foreground">
                    {t3(M3.tohumYok, lang)}
                    {lang === "en" && <DugmeSesDugmesi ad="tohum" etiket={M3.tohumYok.en} className="h-9 w-9 border-2 text-base" />}
                  </span>
                )}
                {/* 🌿 Çimen tohumu: bedava, sınırsız; boş toprağı çimene çevirir (yanlış yere açılan tarlayı kapatmak). */}
                <button
                  onClick={() => { cimenRef.current = true; fiskiyeRef.current = false; setTepsi(false); bildir("🌿", m2(M2.cimenIpucu, lang)); tazele(); }}
                  className={cn("relative flex h-11 w-11 items-center justify-center rounded-xl text-2xl active:scale-90",
                    cimenRef.current ? "bg-lime-200 ring-2 ring-lime-500" : "bg-black/5")}
                  aria-label={DUGME.cimenEk[lang === "en" ? "en" : "tr"]}
                >🌿</button>
                {d.esya.fiskiye > 0 && (
                  <button
                    onClick={() => { fiskiyeRef.current = true; cimenRef.current = false; setTepsi(false); tazele(); }}
                    className={cn("relative flex h-11 w-11 items-center justify-center rounded-xl text-2xl active:scale-90",
                      hud.fiskiye ? "bg-sky-200 ring-2 ring-sky-500" : "bg-black/5")}
                    aria-label={t3(M3.fiskiye, lang)}
                  >
                    ⛲<span className="absolute -bottom-1 -right-1 rounded-full bg-sky-600 px-1 text-[10px] font-extrabold text-white">{d.esya.fiskiye}</span>
                  </button>
                )}
                {sahipTohumlar.map((t, i) => (
                  <button
                    key={t}
                    onClick={() => { setSeciliTohum(t); setTepsi(false); }}
                    className={cn("relative flex h-11 w-11 items-center justify-center rounded-xl text-2xl active:scale-90",
                      seciliTohum === t && !hud.fiskiye && !cimenRef.current ? "bg-emerald-200 ring-2 ring-emerald-500" : "bg-black/5")}
                  >
                    {EKINLER[t].ikon}
                    <span className="absolute -bottom-1 -right-1 rounded-full bg-emerald-600 px-1 text-[10px] font-extrabold text-white">{d.tohum[t]}</span>
                    <span className="absolute -left-0.5 -top-1 text-[9px] font-black text-muted-foreground">{i + 1}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <button
                ref={(el) => { hedefEl.current.tohum = el; }}
                data-salla="tohum"
                onClick={() => setTepsi((v) => !v)}
                className="relative flex h-14 w-14 items-center justify-center rounded-2xl border-4 border-white bg-emerald-100 text-3xl shadow-card active:scale-90"
                aria-label={t3(M3.tohumSec, lang)}
              >
                {cimenRef.current ? "🌿" : hud.fiskiye ? "⛲" : hud.tohum ? EKINLER[hud.tohum].ikon : "🌱"}
                {!cimenRef.current && <span className="absolute -bottom-1.5 -right-1.5 rounded-full bg-emerald-600 px-1.5 text-xs font-extrabold text-white">{hud.fiskiye ? d.esya.fiskiye ?? 0 : hud.tohumSayi}</span>}
              </button>
              <button
                ref={(el) => { hedefEl.current.sepet = el; }}
                onClick={() => setModal({ tur: "sepet" })}
                className="relative flex h-14 w-14 items-center justify-center rounded-2xl border-4 border-white bg-amber-100 text-3xl shadow-card active:scale-90"
                aria-label={t3(M3.sepet, lang)}
              >
                🧺
                {hud.sepet > 0 && <span className="absolute -bottom-1.5 -right-1.5 rounded-full bg-amber-600 px-1.5 text-xs font-extrabold text-white">{hud.sepet}</span>}
              </button>
            </div>
          </div>

          <div data-ok-yasak className={cn("flex shrink-0 flex-col items-end gap-2", gosteriYazi && "invisible")}>
            {hud.at && !yerles && (
              <button
                onClick={binisDegistir}
                aria-label={t3(hud.binis ? M3.attanIn : M3.ataBin, lang)}
                className={cn("pointer-events-auto mr-2 flex h-14 w-14 items-center justify-center rounded-2xl border-4 border-white text-3xl shadow-card active:scale-90",
                  hud.binis ? "bg-orange-200 ring-2 ring-orange-500" : "bg-white/90")}
              >🐎</button>
            )}
            {/* 🦅 Yerleştirme kipinde büyük düğmenin yeri boş kalır (✖ ↻ ✔ altta ortada: `data-yerles-cubuk`). */}
            {yerles ? (
              <div className="h-28 w-28 shrink-0" />
            ) : (
            // 🔊 İngilizce kipte düğmenin sol üst köşesinde küçük dinle düğmesi (24 Kas 2026; kullanıcı: *"Otomatik
            // değil; kendisi bassın."*). Kardeş öğe: basışı yutar, eylemi tetiklemez (`_ciftlikDugmeSesDugmesi.tsx`).
            <div className="relative">
            {lang === "en" && hud.eylem.ad && (
              <DugmeSesDugmesi ad="eylem" etiket={hud.eylem.ad} className="absolute -left-3 -top-2 z-10" />
            )}
            <button
              data-salla="eylem"
              onPointerDown={(e) => { e.preventDefault(); dugmeBas(); }}
              onPointerUp={dugmeBirak}
              onPointerLeave={dugmeBirak}
              onPointerCancel={dugmeBirak}
              className={cn(
                "pointer-events-auto flex h-28 w-28 shrink-0 touch-none flex-col items-center justify-center rounded-full border-[6px] shadow-elegant transition-transform active:scale-90",
                hud.eylem.aktif ? "border-white bg-gradient-to-b from-amber-300 to-orange-500 text-white" : "border-white/60 bg-black/25 text-white/80",
                hud.cek && "ciftlik-cek from-rose-400 to-red-600",
              )}
              aria-label={hud.eylem.ad ? `${hud.eylem.ad}${hud.eylem.sayi ? ` ${hud.eylem.sayi}` : ""}` : t3(M3.eylem, lang)}
            >
              <span className="text-5xl leading-none drop-shadow">{hud.eylem.ikon}</span>
              <span className="mt-1 text-xs font-extrabold drop-shadow">{hud.eylem.ad}</span>
              {hud.eylem.sayi && <span data-salla="tarla" className="inline-block rounded-full bg-black/25 px-1.5 text-xs font-extrabold leading-tight drop-shadow">{hud.eylem.sayi}</span>}
            </button>
            </div>
            )}
          </div>
        </div>
      )}

      {/* Sabah gösterisi şeridi: kim ne yapıyor + "Geç". */}
      {gosteriYazi && !modal && (
        <div className="absolute inset-x-0 top-[5.4rem] z-20 flex justify-center px-3">
          <div className="ciftlik-bildirim flex items-center gap-2 rounded-3xl border-4 border-white bg-gradient-to-b from-sky-50 to-cyan-100 py-2 pl-4 pr-2 shadow-elegant">
            <span className="text-base font-extrabold text-sky-900">{t3(M3.gunaydinOn, lang)} {gosteriYazi}</span>
            <button onClick={() => gosteriBitir()} className="shrink-0 rounded-2xl bg-white px-3 py-1.5 text-sm font-extrabold text-sky-800 shadow-soft active:scale-90">{t3(M3.gec, lang)}</button>
          </div>
        </div>
      )}

      {/* 🎬 Köy ara sahnesi: dünya görünür kalır; YALNIZ sağdaki yuvarlak ▶ düğmesi sıradaki replik, "Geç ⏭" bitirir.
          Kullanıcı (20 Kas 2026): baloncuğun boş yerine dokunmak cümleyi geçiriyordu; çocuk kelimeye basarken yanlışlıkla
          boşluğa da basabilir. Katman dokunuşu yutar (oyuna gitmez) ama ilerletmez. Aynı bant bir kişinin tek cümlelik
          sözünü de gösterir (`kisiKonusur`: komşu, bina sahibi, oduncu); o zaman "Geç" yok, ✓ kapatır, hediyesi metnin altında. */}
      {olayBant && !modal && (
        <div data-olay="" className="absolute inset-0 z-30 touch-none select-none"
          onPointerDown={(e) => { e.preventDefault(); }}>
          {/* Alt köşe: "Geç ⏭" bandın hemen üstünde (üstteki HUD rozetlerinin üstüne binmez). */}
          <div ref={olayBantAltRef} className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 px-3 pb-[max(0.9rem,env(safe-area-inset-bottom))]">
            {!olayBant.tek && <div className="flex w-full max-w-lg justify-end">
              <button
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => gosteriBitir()}
                className="rounded-2xl border-4 border-white bg-white/95 px-4 py-2 text-base font-extrabold text-amber-900 shadow-elegant active:scale-90">
                {t3(M3.gec, lang)}
              </button>
            </div>}
          {olayBant.replik && (
            <div className="ciftlik-bildirim flex w-full justify-center">
              <div data-replik={olayBant.replik.sira} className="flex w-full max-w-lg items-center gap-3 rounded-3xl border-4 border-white bg-gradient-to-b from-amber-50 to-orange-100 p-3 shadow-elegant">
                <div className="flex shrink-0 flex-col items-center">
                  <span className="text-5xl leading-none">{olayBant.replik.simge}</span>
                  <span className="mt-1 text-xs font-extrabold text-amber-900">{adi(olayBant.replik, lang)}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-bold leading-snug text-foreground"><OkunurMetin en={olayBant.replik.metinEn} tr={olayBant.replik.metin} dil={lang} kilitli={!!soru} /></p>
                  {olayBant.replik.hediye && (
                    <span data-bant-hediye="" className="mt-1.5 inline-block rounded-full bg-white/90 px-2.5 py-0.5 text-sm font-extrabold text-amber-900 shadow-soft">
                      🎁 +{cdil(olayBant.replik.hediye, olayBant.replik.hediyeEn ?? olayBant.replik.hediye, lang)}
                    </span>
                  )}
                </div>
                {/* Dokunuş pointerdown'da işler; klavyedeki Enter/Boşluk `click`i (detail 0) ayrıca işlenir, fare/parmak
                    tıkı (detail ≥ 1) yok sayılır: çift ilerleme olmasın. */}
                <button type="button" data-olay-ileri=""
                  aria-label={t3(olayBant.replik.sira < olayBant.replik.toplam ? M3.siradaki : M3.tamam, lang)}
                  onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); gosteriRef.current?.dokun?.(); }}
                  onClick={(e) => { if (e.detail === 0) gosteriRef.current?.dokun?.(); }}
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-b-4 border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-2xl text-white shadow-card active:translate-y-0.5 active:border-b-2">
                  {olayBant.replik.sira < olayBant.replik.toplam ? "▶" : "✓"}
                </button>
              </div>
            </div>
          )}
          </div>
        </div>
      )}

      {/* 🎣 Balık mini oyunu: basılı tut → yeşil bölge yükselir; balığı içinde tut. */}
      {balikAcik && (
        <div
          className="absolute inset-0 z-30 touch-none select-none bg-sky-950/25"
          onPointerDown={(e) => { e.preventDefault(); basiliRef.current = true; }}
          onPointerUp={() => { basiliRef.current = false; }}
          onPointerCancel={() => { basiliRef.current = false; }}
        >
          <div className="ciftlik-bildirim absolute inset-x-0 top-[5.2rem] flex justify-center px-3">
            <div className="rounded-3xl border-4 border-white bg-white/95 px-4 py-2 text-center shadow-elegant">
              {(() => { const b = S3.baliginiTut(`${OLTALAR[d.aletler.olta].ikon} ${adi(OLTALAR[d.aletler.olta], lang)}`)[lang === "en" ? "en" : "tr"]; return <div className="text-sm font-extrabold text-foreground">{b[0]}<span className="text-emerald-600">{b[1]}</span>{b[2]}</div>; })()}
              <div className="text-xs font-bold text-muted-foreground">{t3(M3.basiliTut, lang)}</div>
            </div>
          </div>
          <div className="absolute right-[10%] top-1/2 flex -translate-y-1/2 items-end gap-2 sm:right-[22%]">
            <div className="relative h-[min(56dvh,22rem)] w-[4.5rem] overflow-hidden rounded-3xl border-4 border-white bg-gradient-to-b from-sky-300 via-sky-500 to-blue-800 shadow-elegant">
              <div className="absolute inset-x-0 bottom-0 h-3 bg-amber-200/60" />
              <div
                ref={(el) => { balikEl.current.bolge = el; }}
                className="ciftlik-bolge absolute inset-x-1 rounded-2xl border-[3px] border-emerald-100 bg-emerald-400/60"
                style={{ bottom: 0, height: `${(balikRef.current?.ayar.bolgeBoy ?? 0.28) * 100}%` }}
              />
              <div ref={(el) => { balikEl.current.balik = el; }} className="absolute left-1/2 -translate-x-1/2 text-[2.2rem] leading-none drop-shadow">🐟</div>
            </div>
            <div className="relative h-[min(56dvh,22rem)] w-5 overflow-hidden rounded-full border-[3px] border-white bg-black/30 shadow-soft">
              <div ref={(el) => { balikEl.current.dolum = el; }} className="absolute inset-x-0 bottom-0 rounded-full bg-gradient-to-t from-amber-400 to-lime-400" style={{ height: "30%" }} />
            </div>
          </div>
          <div className="ciftlik-el pointer-events-none absolute bottom-[12%] left-[14%] text-6xl sm:left-[30%]">👆</div>
        </div>
      )}

      {/* 📐 Yatay ekranda bant ALTTA, alet kutusunun üstünde durur: üstteyken ekinlerin ve hayvanların başındaki resimli
          kartları örtüyordu (canlı kontrol, 19 Aralık 2026). Yatay TELEFONDA da (≤ 460 px: HUD küçülür, kutu alçalır): orada
          bant kartların ve çocuğun tam üstündeydi (gözle kontrol, 22 Aralık 2026). Dikey ekranda üstte. Bu ASIL yeridir; kartları
          orada örtüyorsa (`bantYerlestir`) karşı tarafa geçer: `data-yer="karsi"` (yatayda üst sıranın altı, dikeyde alt düğmelerin üstü).
          🎯 Elma sorusu da (düşerken soru; oyun durmaz) AYNI kabı kullanır: kendi sabit bandı harf kartlarını örtüyordu (25 Aralık 2026). */}
      {kartliSoru && !soru && !modal && (
        <div ref={bantElRef} data-soru-bandi="" className="pointer-events-none absolute inset-x-0 top-[12.5rem] z-20 flex justify-center px-3 [@media(orientation:landscape)_and_(min-height:461px)]:bottom-[7.5rem] [@media(orientation:landscape)_and_(max-height:460px)]:bottom-[3.75rem] landscape:top-auto data-[yer=karsi]:portrait:!bottom-[8.5rem] data-[yer=karsi]:portrait:!top-auto data-[yer=karsi]:landscape:!bottom-auto data-[yer=karsi]:[@media(orientation:landscape)_and_(min-height:461px)]:!top-[5.5rem] data-[yer=karsi]:[@media(orientation:landscape)_and_(max-height:460px)]:!top-[2.75rem]">
          {tablaHud ? (
            <div key="tabla" className={cn(
              "ciftlik-bildirim pointer-events-auto flex items-center gap-2 rounded-3xl border-4 py-1.5 pl-2 pr-4 shadow-elegant",
              tablaHud.bitti ? (tablaHud.dogru ? "border-emerald-200 bg-emerald-50" : "border-white bg-amber-50") : "border-amber-200 bg-gradient-to-b from-amber-50 to-yellow-100",
            )} data-test="tabla-soru">
              {!tablaHud.bitti && (
                <button onClick={tablaTekrar} aria-label={t3(M3.soruyuTekrar, lang)} className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-amber-700 shadow-soft active:scale-90">
                  <Volume2 className="h-6 w-6" />
                </button>
              )}
              <span className="text-base font-extrabold text-amber-900">
                {tablaHud.bitti
                  ? t3(tablaHud.dogru ? S3.tablaDogru(!!tablaHud.altin, meyveAdi(tablaHud.meyve), meyveAdiEn(tablaHud.meyve)) : S3.tablaYanlis(meyveAdi(tablaHud.meyve), meyveAdiEn(tablaHud.meyve)), lang)
                  : t3(tablaHud.acik ? M3.tablaGec : M3.dinleNokta, lang)}
              </span>
            </div>
          ) : madenHud && (
            <div key="maden" className={cn(
              "ciftlik-bildirim pointer-events-auto flex items-center gap-2 rounded-3xl border-4 py-1.5 pl-2 pr-4 shadow-elegant",
              madenHud.bitti ? (madenHud.dogru ? "border-emerald-200 bg-emerald-50" : "border-white bg-amber-50") : "border-sky-200 bg-gradient-to-b from-sky-50 to-indigo-100",
            )} data-test="maden-soru">
              {!madenHud.bitti && (
                <button onClick={madenTekrar} aria-label={t3(M3.soruyuTekrar, lang)} className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-indigo-700 shadow-soft active:scale-90">
                  <Volume2 className="h-6 w-6" />
                </button>
              )}
              <span className="text-base font-extrabold text-indigo-950">
                {madenHud.kostebek
                  ? t3(madenHud.bitti ? (madenHud.dogru ? M3.kostebekDogru : M3.kostebekYesil) : madenHud.acik ? M3.kostebekAcik : M3.dinleNokta, lang)
                  : madenHud.bitti
                  ? t3(madenHud.dovus && madenHud.dogru !== null ? (madenHud.dogru ? M3.madenDovusDogru : M3.madenKartYesil) : madenHud.tarla ? (madenHud.dogru ? M3.madenTarlaDogru : M3.madenKartYesil)
                    : madenHud.hayvan || madenHud.kovan ? (madenHud.dogru ? M3.madenHayvanDogru : M3.madenKartYesil)
                    : madenHud.dogru ? M3.madenDogru : madenHud.dogru === false ? M3.madenTasYesil : M3.madenTasBuydu, lang)
                  : t3(madenHud.acik ? (madenHud.tarla ? M3.madenTarlaAcik : madenHud.hayvan ? M3.madenHayvanAcik : madenHud.kovan ? M3.madenKovanAcik : madenHud.dovus ? M3.madenDovusAcik : M3.madenAcik) : M3.dinleNokta, lang)}
              </span>
            </div>
          )}
        </div>
      )}


      {/* Soru kartı */}
      {soru && (
        <SoruKarti
          soru={soru}
          onErken={tekrarDinleIpucu}
          baslik={soru.tur === "balik"
              ? <><span className="text-2xl">🎣</span> {t3(M3.soruBalik, lang)}</>
              : soru.tur === "labirent"
                  ? <><span className="text-2xl">🌽</span> {t3(M3.soruLabirent, lang)}</>
                : soru.tur === "bulmaca"
                  ? <><span className="text-2xl">🪨</span> {t3(S3.soruBulmaca(BAHCE_SORU), lang)}</>
                : soru.tur === "golge"
                  ? <><span className="text-2xl">🔦</span> {t3(M3.soruGolge, lang)}</>
                : soru.tur === "pinar"
                  ? <><span className="text-2xl">✨</span> {t3(M3.soruPinar, lang)}</>
                : soru.tur === "baykus"
                  ? <><span className="text-2xl">🦉</span> {t3(S3.soruBaykus(ORMAN_ODUL.baykusDogru), lang)}</>
                : soru.tur === "senlik"
                  ? <><span className="text-2xl">❓</span> {t3(M3.soruSenlik, lang)}</>
                : soru.tur === "coban"
                  ? <><span className="text-2xl">🚪</span> {t3(M3.soruCoban, lang)}</>
                  : <><span className="text-2xl">{soru.pitir ? PITIRLER[soru.pitir].ikon : "🐾"}</span> {t3(S3.soruyor(soru.pitir ? PITIRLER[soru.pitir].ad : ""), lang)}</>}
          onCevap={cevapla}
          onDinle={tekrarDinle}
        />
      )}

      {modal && <Pencere modal={modal} d={d} kapat={() => setModal(null)} setModal={setModal} soruVar={!!soru}
        onSat={(a) => {
          const once = seviyeOf(d.xp);
          const n = sat(d, a);
          if (n > 0) {
            SES.para(); sfx("topla", { seri: 5 });
            const s = sahneRef.current;
            if (s) { s.parcacik("altin", NOKTALAR.sandik.x + 0.5, ZEMIN_Y + 1, NOKTALAR.sandik.z + 0.5, 16); }
            bildir("🪙", t3(S3.altinKazandin(n), lang));
            odulGonder(window.innerWidth / 2, window.innerHeight * 0.62, "🪙", "altin", paraSayisi(n));
          }
          sonrasi(once); tazele();
        }}
        onMadenSat={(m, adet) => {
          const kazanc = madenSat(d, m, adet);
          if (kazanc > 0) { sfx("topla"); bildir("🪙", t3(S3.altinArti(kazanc), lang)); kaydet(); }
          tazele();
        }}
        onOcak={(km, adet) => {
          if (!ocakBaslat(d, km, adet)) { SES.hayir(); tazele(); return; }
          SES.insa(); sfx("topla");
          bildir("🔥", t3(S3.ocagaKondu(adet, KULCE_AD[km], KULCE_AD_EN[km]), lang));
          kaydet(); tazele();
        }}
        onOcakAl={() => {
          const n = ocakAl(d);
          if (n > 0) { sfx("kutlama"); bildir("🧱", t3(S3.kulceHazir(n), lang)); kaydet(); }
          tazele();
        }}
        onKoySat={(id, anahtar, adet) => {
          const once = seviyeOf(d.xp);
          const kazanc = anahtar ? koySatBir(d, id, anahtar, adet) : koySat(d, id).altin;
          if (kazanc > 0) { sfx(anahtar ? "topla" : "kutlama"); bildir("🪙", t3(S3.koySat(KISILER[id].ad, KISILER[id].adEn, kazanc, Math.round((koyFazla(d) - 1) * 100)), lang)); sonrasi(once); kaydet(); }
          else SES.hayir();
          tazele();
        }}
        onKoyAl={(id, urun) => {
          const r = koyAl(d, id, urun);
          if (r === "tamam") { sfx("topla"); bildir(URUNLER[urun].ikon, t3(S3.sepetinde(URUNLER[urun].ad, URUNLER[urun].adEn), lang)); kaydet(); }
          else { SES.hayir(); bildir("🔒", t3(r === "altin" ? M3.altinYetmiyor : r === "stok" ? M3.bugunlukBitti : M3.vitrindeYok, lang)); }
          tazele();
        }}
        onBinaEsyaAl={(satici, bina, id) => {
          // 🐔 Satıcıdan bina eşyası: altın bir kez düşer, eşya odasına kendiliğinden konur (`d.binaEsya`), +5 XP.
          const once = seviyeOf(d.xp);
          const t = binaEsyaTanimi(bina, id);
          const r = saticidanBinaEsyaAl(d, satici, bina, id);
          if (r === "tamam" && t) {
            SES.para(); sfx("kutlama");
            sahneRef.current?.dinamikYenile(d);
            bildir(t.ikon, t3(M3.odayaKondu, lang));
            kaydet();
          } else SES.hayir();
          sonrasi(once); tazele();
        }}
        onKulceSat={(km, adet) => {
          const kazanc = kulceSat(d, km, adet);
          if (kazanc > 0) { sfx("topla"); bildir("🪙", t3(S3.altinArti(kazanc), lang)); kaydet(); }
          tazele();
        }}
        ustaYeri={ustaYeri}
        devEngelSon={() => devEngelSonRef.current}
        onDevEngel={(id) => {
          // 👷 Marangoz işe BAŞLAR (anında kalkmaz): bedel düşer, hafif bir onay sesi; usta günlerce engelin yanında çalışır,
          // engel iş bitince sabah kalkar (kutlama ve odun/taş o sabah: `devEngelBitti`).
          const e = devEngelBul(id), r = devEngelIsBaslat(d, id);
          if (!e || !r) { SES.hayir(); tazele(); return; }
          sahneRef.current?.dinamikYenile(d);
          SES.para();
          bildir("👷", yz(DEV_ENGEL_METIN.basladi(r.gun)));
          kaydetSimdi(); tazele();
        }}
        onAraziUsta={() => {
          const once = seviyeOf(d.xp);
          const u = ustaYeri();
          const n = araziUstaTemizle(d, u.x, u.z);
          if (!n) { SES.hayir(); tazele(); return; }
          sahneRef.current?.dinamikYenile(d);
          SES.insa(); sfx("kutlama");
          bildir("🪚", t3(S3.araziTemiz(n), lang));
          sonrasi(once); kaydetSimdi(); tazele();
        }}
        onKaynakSat={(k, adet) => {
          const kazanc = kaynakSat(d, k, adet);
          if (kazanc > 0) { sfx("topla"); bildir("🪙", t3(S3.altinArti(kazanc), lang)); kaydet(); }
          tazele();
        }}
        onAtolye={(id) => {
          const once = seviyeOf(d.xp);
          if (atolyeYap(d, id, seviyeOf(d.xp))) {
            sfx("kutlama"); SES.kaz();
            const t = ATOLYE.find((a) => a.id === id)!;
            bildir(t.ikon, t3(S3.hazirAciklama(t.ad, t.adEn, t.aciklama, t.aciklamaEn), lang));
          }
          sonrasi(once); tazele();
        }}
        onAl={(id, adet) => {
          const once = seviyeOf(d.xp);
          let alinan = 0;
          for (let i = 0; i < adet; i++) if (satinAl(d, id)) alinan++;
          if (alinan > 0) {
            SES.para();
            const s = sahneRef.current;
            if (id === "tavuk" || id === "inek" || id === "koyun") { s?.varliklariEsitle(d); bildir(HAYVANLAR[id].ikon, t3(S3.agilaGeldi(HAYVANLAR[id].ad, HAYVANLAR[id].adEn), lang)); }
            if (id === "ev2" || id === "ev3") { s?.dinamikYenile(d); SES.insa(); sfx("kutlama"); bildir(id === "ev2" ? "🏠" : "🏡", t3(id === "ev2" ? M3.ev2 : M3.ev3, lang)); }
            if (id === "at") { s?.varliklariEsitle(d); SES.at(); bildir("🐎", t3(M3.at, lang)); }
            if (id === "fiskiye") bildir("⛲", t3(M3.fiskiyeKur, lang));
            if (id === "kovan") bildir("🐝", t3(M3.kovanKur, lang));
            if (id.startsWith("fidan:")) bildir("🌳", t3(M3.fidanDik, lang));
            if (id === "kova2" || id === "kova3" || id === "capa2") bildir(id === "capa2" ? "⛏️" : "🪣", t3(id === "kova2" ? M3.kova2 : M3.yeniAlet, lang));
            if (id === "olta2" || id === "olta3" || id === "olta4") bildir(OLTALAR[d.aletler.olta].ikon, t3(M3.yeniOlta, lang));
            if (id.startsWith("dekor:")) bildir(DEKORLAR[id.slice(6) as DekorId].ikon, t3(M3.dekorKondu, lang));
            if (id.startsWith("tohum:")) {
              const t = id.slice(6) as EkinId;
              if (!seciliRef.current || !(d.tohum[seciliRef.current] ?? 0)) setSeciliTohum(t);
            }
          } else SES.hayir();
          sonrasi(once); tazele();
        }}
        onTeslim={() => {
          const once = seviyeOf(d.xp);
          const t = siparisTeslim(d);
          if (t.length) {
            sfx("kutlama"); SES.para();
            const top = t.reduce((a, s) => a + s.odul, 0);
            bildir("📋", t3(S3.siparisTeslim(t.length, top), lang));
            odulGonder(window.innerWidth / 2, window.innerHeight * 0.62, "🪙", "altin", paraSayisi(top));
          }
          sonrasi(once); tazele();
        }}
        onUyu={() => uyu(false)}
        onBesle={(id) => {
          const once = seviyeOf(d.xp);
          const hediye = verilecekHediye(d, id);
          const r = besle(d, id);
          const s = sahneRef.current;
          if (r) {
            sfx("topla");
            s?.pitirSevin(id);
            if (s) {
              const g = s.pitirler.get(id);
              if (g) {
                s.kalpUcur(g.x, ZEMIN_Y + 1.2, g.z);
                if (hediye) ucur(g.x, ZEMIN_Y + 1.7, g.z, `${hediyeIkonu(hediye)} → 💕`, "#ff7eb6");
              }
            }
            if (r === "kalp" && d.pitir[id].durum === "dost") kalpKutla(id);
            // 🎂 Doğum günü: bir kalp DAHA + altın + konfeti.
            if (dogumGunuMu(d.gun, id)) {
              const b = dogumGunuBonus(d, id);
              if (b) {
                sfx("kutlama");
                const g = s?.pitirler.get(id);
                if (s && g) { s.parcacik("konfeti", g.x, ZEMIN_Y + 1.5, g.z, 30); if (b.kalp) s.kalpUcur(g.x, ZEMIN_Y + 1.6, g.z); odulDunya(g.x, ZEMIN_Y + 1, g.z, "🪙", "altin", paraSayisi(b.altin)); }
                bildir("🎂", t3(S3.dogumGunu(PITIRLER[id].ad, !!b.kalp, b.altin), lang));
              }
            }
            if (r === "dost") {
              dostKalpRef.current = performance.now();
              bildir(PITIRLER[id].ikon, t3(S3.dostOldu(PITIRLER[id].ad, PITIRLER[id].yetenek, PITIRLER[id].yetenekEn), lang));
              sfx("kutlama");
              s?.dinamikYenile(d); s?.pitirMerkezeDon(d, id);
            }
          }
          sonrasi(once); tazele();
        }}
        onGunaydin={() => {
          // ☀️ Gün doğumu müziği + mevsimin teması HEMEN (gece ninnisinden geçiş beklemeden);
          // müzik kapalıysa eski sabah sesi.
          { const s0 = sahneRef.current; const [r, ev] = s0 ? muzikRuhu(s0, durumRef.current) : (["ilkbahar", "ilkbahar"] as const); if (!ciftlikMuzik.sabah(r, ev)) SES.sabah(); }
          const dd = durumRef.current;
          const m = modalRef.current;
          setModal(null);
          // Önce Pıtırcıkların gece yaptığı iş GÖSTERİLİR; sonra evcil teklifi / şenlik duyurusu.
          const sonra = () => {
            // Evcil dost teklifi SABAH gelir (oyunun ortasında araya girmez).
            if (evcilTeklifiMi(dd)) { setModal({ tur: "evcil" }); return; }
            senlikDuyur();
          };
          if (m?.tur === "gece" && sabahGosterisi(m.ozet, sonra)) return;
          gosteriBitir();
          sabahTemizle();
          sonra();
        }}
        onTohumSec={(t) => setSeciliTohum(t)}
        onPisirSirali={(y, sirali) => {
          const once = seviyeOf(d.xp);
          if (pisir(d, y, sirali)) {
            SES.pisir(); sfx(sirali ? "kutlama" : "topla");
            const s = sahneRef.current;
            if (s) s.parcacik(sirali ? "konfeti" : "altin", NOKTALAR.ocak.x + 0.5, ZEMIN_Y + 1.2, NOKTALAR.ocak.z + 0.5, sirali ? 24 : 14);
            odulGonder(window.innerWidth / 2, window.innerHeight * 0.55, YEMEKLER[y].ikon, "sepet", sirali ? 2 : 1);
            bildir(YEMEKLER[y].ikon, t3(sirali ? S3.siraTuttu(YEMEKLER[y].ad, YEMEKLER[y].adEn) : S3.yemekHazir(YEMEKLER[y].ad, YEMEKLER[y].adEn), lang));
            setTimeout(() => kelimeSoyle(YEMEKLER[y].ikon), 700);
          } else SES.hayir();
          sonrasi(once); tazele();
        }}
        onPisir={(y) => {
          const once = seviyeOf(d.xp);
          if (pisir(d, y)) {
            SES.pisir(); sfx("topla");
            const s = sahneRef.current;
            if (s) s.parcacik("altin", NOKTALAR.ocak.x + 0.5, ZEMIN_Y + 1.2, NOKTALAR.ocak.z + 0.5, 14);
            odulGonder(window.innerWidth / 2, window.innerHeight * 0.55, YEMEKLER[y].ikon, "sepet", 1);
            bildir(YEMEKLER[y].ikon, t3(S3.yemekHazir(YEMEKLER[y].ad, YEMEKLER[y].adEn), lang));
            setTimeout(() => kelimeSoyle(YEMEKLER[y].ikon), 700);
          } else SES.hayir();
          sonrasi(once); tazele();
        }}
        onKelime={(ikon) => {
          sesiAc();
          const it = urunKelimesi(ikon, lang);
          if (it) void playItem(it); else SES.pitir();
        }}
        onYapiKur={(id) => yerlesBaslat("kumes", false, id)}
        onEvcil={(tur) => {
          const once = seviyeOf(d.xp);
          if (evcilSahiplen(d, tur)) {
            sahneRef.current?.varliklariEsitle(d);
            if (tur === "kedi") SES.miyav(); else SES.hav();
            sfx("kutlama");
            bildir(EVCILLER[tur].ikon, t3(S3.evcilGeldi(EVCILLER[tur].isim), lang));
          }
          setModal(null);
          sonrasi(once); tazele();
        }}
        onKarakter={(g) => {
          oyuncuGorunumYaz(g);
          sahneRef.current?.oyuncuGorunumYenile();
          sfx("topla");
          setModal(null);
        }}
        onDeneme={denemeUygula}
        onBinaKur={(tur) => yerlesBaslat(tur, false)}
        onBinaTasi={(tur) => yerlesBaslat(tur, true)}
        onBinaBuyut={binaBuyutDugme}
        onAyarPaneli={isAdmin || testToolsEnabled() ? ayarPaneliDenemeAc : undefined}
        onYedekGeri={denemeYedekGeri}
        onYeniOyun={denemeYeniOyun}
        yedek={modal.tur === "deneme" ? denemeYedekOzeti() : null}
        onDenemeAc={() => { setModal(null); denemeMenusuAc(); }}
        onModAc={() => { setModal(null); modMenusuAc(); }}
        onGorevTakip={(kimlik) => { gorevTakipEt(d, kimlik); kaydet(); tazele(); }}
        onSepetKoy={(sid, i) => {
          const once = seviyeOf(d.xp);
          const r = sepetParcaKoy(d, sid, i);
          if (!r) { SES.hayir(); return; }
          SES.para(); sfx("topla");
          if (r.sepetTamam) {
            sfx("kutlama");
            bildir("🧺", t3(S3.sepetDoldu(r.sepetOdul), lang));
            odulGonder(window.innerWidth / 2, window.innerHeight * 0.55, "🪙", "altin", paraSayisi(r.sepetOdul));
          }
          if (r.oda) {
            setTimeout(() => { sfx("kilit"); bildir(r.oda!.ikon, t3(S3.odaTamam(r.oda!.ad, r.oda!.adEn, r.oda!.acilisMetni, r.oda!.acilisMetniEn), lang)); }, 700);
            sahneRef.current?.dinamikYenile(d);
          }
          if (r.kahraman) setTimeout(() => { sfx("kutlama"); bildir("🏆", t3(M3.kahraman, lang)); }, 1500);
          sonrasi(once); tazele();
        }}
        onAsansor={(k) => asansorIleGit(k, asansorGit, () => setModal(null))}
        onOnar={(id) => {
          // 🔨 Anıt bir dokunuşta onarılmaz: bedel ödenir, USTA günlerce çalışır (`onarimBaslat`).
          const o = ONARIMLAR.find((x) => x.id === id)!;
          if (!onarimBaslat(d, id)) { SES.hayir(); return; }
          setModal(null);
          SES.insa(); sfx("topla");
          bildir("🔨", t3(S3.ustaBasladi(o.ad, o.adEn, ONARIM_GUNLERI[id]), lang));
          kaydetSimdi(); tazele();
        }}
        onYe={yemekYe}
        onMuzeBagis={muzeBagis}
        onKisHediye={kisHediye}
        onTuccar={(no) => {
          const r = tuccardanAl(d, no);
          if (!r) { SES.hayir(); return; }
          sfx("topla");
          for (const ik of r.ikonlar) odulGonder(window.innerWidth / 2, window.innerHeight / 2, ik, "sepet", 1);
          bildir("🛒", t3(S3.tuccardan(r.ikonlar.join(" ")), lang));
          kaydetSimdi(); tazele();
        }}
        onModSec={(m) => {
          d.oyunModu = m; kaydetSimdi(); setModal(null);
          bildir(MOD_BILGI[m].ikon, `Oyun modu: ${MOD_BILGI[m].ad} — ${MOD_BILGI[m].metin}`);
          tazele();
        }}
      />}
      <ParentGate open={veliKapisi !== null} title={veliKapisi === "mod" ? "🛡️ Oyun modu" : veliKapisi === "ayar" ? "🎚️ Ayar paneli" : "🧪 Deneme menüsü"}
        aciklama={veliKapisi === "mod"
          ? <>Çocuğun yaşına göre oyunun zorluğunu <b>büyükler</b> seçer: Sakin (yaratıksız), Macera, Kahraman.</>
          : veliKapisi === "ayar" ? <>Oyunların hız ve kamera sürgüleri bu cihazda açılır: <b>büyükler</b> için.</>
          : <>Oyunu baştan oynamadan bir özelliğe atlamak için — <b>büyükler</b> açar. Gerçek kayıt ilk denemeden önce yedeklenir.</>}
        onCancel={() => setVeliKapisi(null)}
        onPass={() => { const h = veliKapisi; setVeliKapisi(null); denemeVeliGecti(); if (h === "ayar") { ayarPaneliDeneme(); return; } if (h !== "mod") denemeKisayolYaz(true); if (h === "mod") setModal({ tur: "mod" }); else setModal({ tur: "deneme" }); }} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Görev oku: sıradaki görevin YAPILACAĞI yer (okuma bilmeyen çocuk için).
// ---------------------------------------------------------------------------
/** 🛤️ Köy yolunun kuzey ucu (köprünün ötesinden yukarı çıkan yolun sonu, köye girilen yer): köydeki işlerin görev oku çiftlikteyken buraya bakar. */
/** Görev oku köy yolunun ucunu gösterir: kenarın ötesindeki çizili yolda, köy tetiğinin hemen berisi (ekranda görünür). */
const koyYoluOku = (): [number, number, number] => [(KOY_YOLU.x0 + KOY_YOLU.x1 + 1) / 2, ZEMIN_Y + 2.2, KOY_TETIK_Z + 0.5];

function gorevOku(
  d: CiftlikDurum, s: CiftlikSahne, g: GorevTanimi | null,
  av: { yerler: Array<{ x: number; z: number }>; bulunan: number[] } | null,
  kesif: { yerler: Array<{ x: number; z: number }>; bulunan: number[]; kazildi: boolean } | null = null,
): [number, number, number] | null {
  if (!g) return null;
  const K = NOKTALAR;
  if (s.icerde) {
    // Odada ok yalnız evdeki işi gösterir: hediye ya da yatak; öteki görevlerde kapı.
    const bul = (id: string) => EV_ESYALARI.find((e) => e.id === id)!;
    const yer = (id: string, y: number): [number, number, number] => {
      const e = bul(id), o = s.evDunya((e.alan[0] + e.alan[2]) / 2, (e.alan[1] + e.alan[3]) / 2);
      return [o.x, ZEMIN_Y + y, o.z];
    };
    if (g.sayac === "hediye") return hediyeVarMi(d) ? yer("hediye", 1.3) : null;
    if (g.isaret === "ev") return yer("yatak", 1.4);
    return yer("kapi", 1.2);
  }
  if (s.yaylada) {
    // Yayla yolunda ok hep çayırı gösterir (sürüyü oraya götür).
    return [YAYLA.x0 + 6, ZEMIN_Y + 1.6, YAYLA.z0 + 3.5];
  }
  if (s.mercanda) {
    // Mercan Koyu: en yakın çöp; çöp kalmadıysa bugün tanınmamış en yakın canlı.
    let en: [number, number, number] | null = null, enM = Infinity;
    MERCAN_YERLERI.forEach((m, i) => m.coplar.forEach((c, k) => {
      if (d.mercan.cop.includes(i * 3 + k)) return;
      const x = MERCAN.x0 + c.x + 0.5, z = MERCAN.z0 + c.z + 0.5, u = Math.hypot(x - s.oyuncuX, z - s.oyuncuZ);
      if (u < enM) { enM = u; en = [x, ZEMIN_Y + 1.4, z]; }
    }));
    if (en) return en;
    const bugun = d.mercan.gun === d.gun ? d.mercan.tanilan : [];
    for (const c of s.mercanCanliKonumlari()) {
      if (bugun.includes(c.id)) continue;
      const u = Math.hypot(c.x - s.oyuncuX, c.z - s.oyuncuZ);
      if (u < enM) { enM = u; en = [c.x, ZEMIN_Y + 1.8, c.z]; }
    }
    return en;
  }
  if (s.bulmacada) {
    // Taş Bahçesi: çözümü söylemez; yalnız açılan kapıyı gösterir.
    const o = s.bulmacaOda();
    return o && bulmacaAcikMi(s) ? [BULMACA.x0 + o.kapi.x + 0.5, ZEMIN_Y + 1.9, BULMACA.z0 + o.kapi.z + 0.5] : null;
  }
  if (s.golgede) {
    // Gölge Mağarası: merdiven açıksa merdiven; değilse en yakın gölgecik.
    const m = s.golgeMerdivenYeri();
    if (m) return [m.x, ZEMIN_Y + 1.5, m.z];
    let en: [number, number, number] | null = null, enM = Infinity;
    for (const c of s.golgeKonumlari()) {
      if (c.dost) continue;
      const u = Math.hypot(c.x - s.oyuncuX, c.z - s.oyuncuZ);
      if (u < enM) { enM = u; en = [c.x, ZEMIN_Y + (c.buyuk ? 2.6 : 1.6), c.z]; }
    }
    return en;
  }
  if (s.korude) {
    // Koru: en yakın ateşböceği; hepsi alındıysa (bugün sorulmadıysa) pınar.
    let en: [number, number, number] | null = null, enM = Infinity;
    for (const i of s.koruBocekleri()) {
      const p = s.koruBocekKonumu(i);
      if (!p) continue;
      const u = Math.hypot(p.x - s.oyuncuX, p.z - s.oyuncuZ);
      if (u < enM) { enM = u; en = [p.x, ZEMIN_Y + 1.6, p.z]; }
    }
    if (en) return en;
    return pinarBugunMu(d) ? null : [KORU.x0 + KORU_PINAR.x + 0.5, ZEMIN_Y + 1.5, KORU.z0 + KORU_PINAR.z];
  }
  if (s.ormanda) {
    // Orman: en yakın görülmemiş hayvan; sonra Bilge Baykuş; sonra çıkış.
    let en: [number, number, number] | null = null, enM = Infinity;
    for (const h of s.ormanHayvanKonumlari()) {
      if (h.gorundu) continue;
      const u = Math.hypot(h.x - s.oyuncuX, h.z - s.oyuncuZ);
      if (u < enM) { enM = u; en = [h.x, ZEMIN_Y + 1.7, h.z]; }
    }
    if (en) return en;
    if (!baykusBugunMu(d)) return [ORMAN.x0 + BAYKUS_AGACI.x + 1, ZEMIN_Y + 3.1, ORMAN.z0 + BAYKUS_AGACI.z + 2.3];
    return null;
  }
  if (s.labirentte) {
    // Labirentte ok çıkışı gösterir (tepedeki bayraklı kapı).
    return [LABIRENT.x0 + LABIRENT.n - 1.5, ZEMIN_Y + 2.2, LABIRENT.z0 - 0.5];
  }
  if (s.magarada) {
    // Mağarada ok: mağara görevinde görünen merdiven (ya da kalp/çeşme; büyük katta ekran dışındaysa ok ekranın
    // kenarına iner, `okKenarda`, plan §9.1); öteki görevlerde çıkış. Kat 50'de Kalp alınmadan merdiven hedef olmaz.
    // 🛗 Ön salonda (kat boş) asansör açıksa ok ASANSÖRÜ gösterir: kuyu ağzı o zaman hep 1. kata iner (`kuyuAgzindanIn`).
    if (d.magara.kat === null && g.isaret === "magara" && asansorVarMi(d.magara)) return [MAGARA.x0 + ASANSOR_YERI.x + 0.5, ZEMIN_Y + 2.2, MAGARA.z0 + ASANSOR_YERI.z + 0.5];
    const md = g.isaret === "magara" && !(d.magara.kat === MAGARA_KAT && !d.magara.kalbi) ? s.magaraAcikMerdiven() : null;
    if (md) return [md.x, ZEMIN_Y + 1.5, md.z];
    if (g.isaret === "magara") { const m = s.magaraHedefi(d.magara.kat === MAGARA_KAT && !d.magara.kalbi); return m ? [m.x, ZEMIN_Y + 1.5, m.z] : null; }
    return [MAGARA.x0 + MAGARA.giris.x + 0.5, ZEMIN_Y + 1.2, MAGARA.z0 + MAGARA.der - 0.2];
  }
  const yakinda = <T extends { x: number; z: number }>(liste: T[], uygun: (t: T, i: number) => boolean, y = 1.6): [number, number, number] | null => {
    let en: [number, number, number] | null = null, enM = 1e9;
    liste.forEach((t, i) => {
      if (!uygun(t, i)) return;
      const m = Math.hypot(t.x + 0.5 - s.oyuncuX, t.z + 0.5 - s.oyuncuZ);
      if (m < enM) { enM = m; en = [t.x + 0.5, ZEMIN_Y + y, t.z + 0.5]; }
    });
    return en;
  };
  /**
   * 🌾 Serbest tarla: koşulu tutan en yakın kare (bölgenin her karesi + bölge dışındaki eski ekinler). `merkez`
   * verilmezse çocuğa en yakın; yeni çapa için EVE (ilk çapa yerine) en yakın: tarla evin önünde büyür.
   */
  const kareBul = (uygun: (x: number, z: number) => boolean, merkez?: { x: number; z: number }): [number, number, number] | null => {
    let en: [number, number, number] | null = null, enM = 1e9;
    const mx = merkez ? merkez.x : s.oyuncuX, mz = merkez ? merkez.z : s.oyuncuZ;
    const dene = (x: number, z: number) => {
      if (!uygun(x, z)) return;
      const m = Math.hypot(x + 0.5 - mx, z + 0.5 - mz);
      if (m < enM) { enM = m; en = [x + 0.5, ZEMIN_Y + 1.5, z + 0.5]; }
    };
    for (const k of bolgeKareleri()) dene(k.x, k.z);
    for (const a of Object.keys(d.kareler)) { const [x, z] = a.split(",").map(Number); if (!serbestBolgedeMi(x, z)) dene(x, z); }
    return en;
  };
  const ev = { x: ILK_TARLA_YERI.x + 1.5, z: ILK_TARLA_YERI.z + 1.5 };
  const capalanir = (x: number, z: number) => kareEylemi(d, x, z, null) === "capala";
  const dukkan = DUKKAN_OKU;
  // 🪚 Marangoz (köyde): bina kurma ve büyütme görevleri, binası olmayan hayvanı almak, ağılsız yayla. Çiftlikteyken ok köy
  // yolunu, köydeyken Marangoz'un tezgâhını gösterir (24 Kasım 2026: binalar artık köydeki Marangoz'dan).
  const ciftci: [number, number, number] = s.koyde
    ? [KOY.x0 + KOY_TEZGAHLARI.marangoz.x + KOY_TEZGAHLARI.marangoz.gen / 2, ZEMIN_Y + 2.6, KOY.z0 + KOY_TEZGAHLARI.marangoz.z + 1.2]
    : koyYoluOku();
  const binaIster: Partial<Record<string, BinaTur>> = { tavuk: "kumes", inek: "ahir", koyun: "agil", at: "atAhiri" };
  /** Doğu Adası'ndaki bir yer (köprü baştan sağlam: doğrudan). */
  const ada = (o: [number, number, number] | null) => o;
  const sayac = g.sayac;
  switch (g.isaret) {
    case "tarla": {
      // 🌿 Temizleme görevi: ok, çocuğa en yakın temizlenebilen yabaniyi gösterir (yoksa bakır alet lazım: köy yolu).
      if (sayac === "arazi") {
        return kareBul((x, z) => araziEngel(d, x, z) === null) ?? koyYoluOku();
      }
      if (sayac === "capa") return kareBul(capalanir, ev);
      if (sayac === "ekim") return kareBul((x, z) => { const k = kareAl(d, x, z); return k.surulu && !k.ekin && !k.fiskiye; });
      if (sayac === "sulama") return d.kovaSu <= 0
        ? [K.gol.cx - K.gol.r - 0.2, ZEMIN_Y + 1.4, K.gol.cz]
        : kareBul((x, z) => { const k = kareAl(d, x, z); return !!k.ekin && !k.islak && !olgunMu(k.ekin); }) ?? kareBul(capalanir, ev);
      if (sayac === "fiskiye") return (d.esya.fiskiye ?? 0) > 0 ? kareBul((x, z) => { const k = kareAl(d, x, z); return tarlaKaresiMi(d, x, z) && !k.ekin && !k.fiskiye; }) ?? kareBul(capalanir, ev) : dukkan;
      if (sayac === "parilti") return kareBul((x, z) => { const e = kareAl(d, x, z).ekin; return !!e && e.parilti && olgunMu(e); });
      // hasat / hasat:<ekin>: olgun ekin, yoksa sulanmamış ekin.
      return kareBul((x, z) => { const k = kareAl(d, x, z); return !!k.ekin && olgunMu(k.ekin); })
        ?? kareBul((x, z) => { const k = kareAl(d, x, z); return !!k.ekin && !k.islak; });
    }
    case "parilti": return kareBul((x, z) => { const e = kareAl(d, x, z).ekin; return !!e && e.parilti && olgunMu(e); });
    case "ev": return [K.kapi.x + 0.5, ZEMIN_Y + 2.4, K.kapi.z + 1.2];
    case "sandik": return sepetToplami(d) > 0 ? [K.sandik.x + 0.5, ZEMIN_Y + 1.6, K.sandik.z + 0.5] : null;
    case "dukkan": {
      // 🔨 İş bir yapımın bitmesine bağlıysa ok iskeleyi gösterir (hayvan alınmaz, Marangoz'da yapılacak bir şey yok).
      const yapim = (t: BinaTur | undefined, kurulum: boolean): [number, number, number] | null => {
        const b = t ? binaAl(d, t) : undefined;
        if (!b?.yapim || (kurulum && !binaKurulumda(b))) return null;
        const bb = binaBoyu(b.tur, binaYerKademesi(b), b.yon);
        return [b.x + bb.en / 2, ZEMIN_Y + 3.2, b.z + bb.boy / 2];
      };
      const ilkYapim = (kurulum: boolean) => BINA_SIRASI.map((t) => yapim(t, kurulum)).find((p) => p) ?? null;
      if (sayac === "buyut") return ilkYapim(false) ?? ciftci;
      if (sayac === "onarAgil") return ilkYapim(true) ?? ciftci;
      if (sayac.startsWith("bina:")) return yapim(sayac.slice(5) as BinaTur, true) ?? ciftci;
      const bt = binaIster[sayac];
      return (bt && yapim(bt, true)) ?? (bt && !binaVarMi(d, bt) ? ciftci : dukkan);
    }
    case "pano": return [K.pano.x + 0.5, ZEMIN_Y + 2.6, K.pano.z + 0.5];
    case "ocak": return [K.ocak.x + 0.5, ZEMIN_Y + 1.8, K.ocak.z + 0.5];
    case "elma": {
      // Ağacın önünde, tacın hemen dışında (tacın içine çizilen ok görünmüyordu).
      const a = K.elmaAgaclari.find((t) => elmaVarMi(d, t.x, t.z));
      if (!a) return null;
      const m = elmaMerkez(a);
      return [m.x, ZEMIN_Y + 2.1, m.z + ELMA_TACI_NORMAL.rz + 0.5];
    }
    case "agil": {
      // 🌕 Gece içerideki hayvan: çiftlikten binanın kapısı, odasından kendisi, başka yerden ok yok (`urunluHayvanOku`).
      const p = urunluHayvanOku(d.hayvanlar, (id) => s.hayvanYeri(id), d.binalar, s.ciftlikte ? "ciftlik" : s.binaOdasindaMi(), { x: s.oyuncuX, z: s.oyuncuZ, kareler: d.kareler });
      return p ? [p.x, ZEMIN_Y + 2, p.z] : null;
    }
    case "pitir": {
      for (const [id, v] of s.pitirler) if (d.pitir[id].durum === "misafir" && v.kar.grup.visible) return [v.x, ZEMIN_Y + 2.2, v.z];
      // Kalp görevleri: bugün kalp alabilecek bir dost (önce hediyesi elde olan).
      let yedek: [number, number, number] | null = null;
      for (const [id, v] of s.pitirler) {
        if (d.pitir[id].durum !== "dost" || !v.kar.grup.visible || !kalpAlabilirMi(d, id)) continue;
        if (besleyebilirMi(d, id)) return [v.x, ZEMIN_Y + 2.2, v.z];
        yedek ??= [v.x, ZEMIN_Y + 2.2, v.z];
      }
      return yedek;
    }
    case "bahce": {
      if (sayac === "meyve") return ada(yakinda(MEYVE_SLOTLARI, (_t, i) => bahceDurumu(d, i) === "meyveli", 2.6));
      // fidan / fidan:<meyve>: elde fidan varsa boş yer, yoksa dükkân.
      return ilkFidan(d) ? ada(yakinda(MEYVE_SLOTLARI, (_t, i) => bahceDurumu(d, i) === "bos")) : dukkan;
    }
    case "kovan": {
      if (sayac === "bal") return ada(yakinda(KOVAN_SLOTLARI, (_t, i) => !!d.kovanlar[String(i)]?.hazir));
      return (d.esya.kovan ?? 0) > 0 ? ada(yakinda(KOVAN_SLOTLARI, (_t, i) => !d.kovanlar[String(i)])) : dukkan;
    }
    // 🛤️ Maden köyde: çiftlikteyken ok köy yolunu (köprünün ötesinden kuzeye) gösterir (dağdaki geçit kaldırıldı, 23 Kasım 2026);
    // köydeyken kuzeydeki maden ağzını.
    case "magara": return s.koyde ? [KOY.x0 + KOY_MADEN.x0 + 1, ZEMIN_Y + 2.6, KOY.z0 + KOY_MADEN.z + 1.2] : koyYoluOku();
    case "yayla": {
      const k = agilKapisi(d);
      if (k) return [k.x + 0.5, ZEMIN_Y + 2.2, k.z + 0.5];
      // 🔨 Ağıl kuruluyorsa ok iskeleyi gösterir (öbür görevlerdeki gibi; Marangoz'da yapılacak bir şey yok).
      const b = binaAl(d, "agil");
      if (b && binaKurulumda(b)) { const bb = binaBoyu(b.tur, binaYerKademesi(b), b.yon); return [b.x + bb.en / 2, ZEMIN_Y + 3.2, b.z + bb.boy / 2]; }
      return ciftci;
    }
    case "kurt": { const k = s.kurtKonumu(); return k ? [k.x, ZEMIN_Y + 2, k.z] : null; }
    case "iskele": return ada([(K.iskele.x0 + K.iskele.x1) / 2 + 0.5, ZEMIN_Y + 1.6, K.iskele.z0 + 1]);
    case "yapi": {
      // Ambar/civciv görevi: o yapı varsa onu, yoksa ilk boş yapı yerini göster.
      const istenen: YapiId | null = sayac === "samanKoy" ? "ambar" : sayac === "civciv" ? "kulucka" : null;
      const yer = (i: number): [number, number, number] => { const k = yapiKonumu(d, i); return [k.x + 1, ZEMIN_Y + 2.6, k.z + 1]; };
      if (istenen) {
        const i = Object.entries(d.yapilar).find(([, v]) => v === istenen)?.[0];
        if (i !== undefined) return sayac === "samanKoy" && eldekiAdet(d, "bugday") <= 0 ? dukkan : yer(Number(i));
      }
      // 🪚 Kurulmamış yapıyı köydeki Marangoz kurar: ok Marangoz'u (çiftlikteyken köy yolunu) gösterir.
      return bosYapiIndisi(d) >= 0 ? ciftci : null;
    }
    case "kesif": {
      if (!kesif) return null;
      const hz = kesif.yerler[KESIF_SAYI];
      const hazineOk: [number, number, number] | null = hz && !kesif.kazildi ? [hz.x + 0.5, ZEMIN_Y + 1.6, hz.z + 0.5] : null;
      if (g.sayac === "kazi" && hazineOk) return hazineOk;
      return yakinda(kesif.yerler.slice(0, KESIF_SAYI), (_t, i) => !kesif.bulunan.includes(i), 1.3) ?? hazineOk;
    }
    case "senlik": {
      // Şenlik günü değilse eve (takvim orada: şenlik her mevsimin 7. günü).
      if (!senlikMi(d.gun)) return [K.kapi.x + 0.5, ZEMIN_Y + 2.4, K.kapi.z + 1.2];
      if (av && av.bulunan.length < av.yerler.length) return yakinda(av.yerler, (_t, i) => !av.bulunan.includes(i), 1.4);
      if (d.siparisler.some((x) => x.senlik)) return [K.pano.x + 0.5, ZEMIN_Y + 2.6, K.pano.z + 0.5];
      return null;
    }
    default: return null;
  }
}

// ---------------------------------------------------------------------------
// HUD parçaları
// ---------------------------------------------------------------------------
function GunGostergesi({ gun, saat, hava, onUzunBas }: { gun: number; saat: number; hava: CiftlikDurum["hava"]; onUzunBas?: () => void }) {
  const gece = saat > 0.75;
  const m = MEVSIMLER[mevsimOf(gun)];
  const dil = getGameLang();
  // 🧪 Rozete basılı tutmak (DENEME_UZUN_BASIS_MS) deneme menüsünü açar — kısa dokunuş hiçbir şey yapmaz.
  const basT = useRef(0);
  const bas = () => { clearTimeout(basT.current); basT.current = window.setTimeout(() => onUzunBas?.(), DENEME_UZUN_BASIS_MS); };
  const birak = () => clearTimeout(basT.current);
  return (
    <div className="pointer-events-auto flex select-none items-center gap-1.5 rounded-2xl bg-white/90 px-2.5 py-1 shadow-soft"
      style={{ touchAction: "none", WebkitTouchCallout: "none" }}
      onPointerDown={bas} onPointerUp={birak} onPointerCancel={birak} onPointerLeave={birak} onContextMenu={(e) => e.preventDefault()}>
      <span className="text-xs font-extrabold text-foreground" title={`${adi(m, dil)} · ${mevsimGunu(gun)}/${MEVSIM_GUN}`}>
        <span className="whitespace-nowrap">{m.ikon} {t3(S3.gun(gun), dil)}{senlikMi(gun) ? " 🎪" : ""}</span>
      </span>
      <span className="relative h-3 w-16 overflow-hidden rounded-full bg-gradient-to-r from-orange-200 via-sky-300 to-indigo-700">
        <span className="absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-white bg-yellow-300 shadow" style={{ left: `calc(${saat * 100}% - 6px)` }} />
      </span>
      <span className="text-base" title={saatYazisi(saat)}>{hava === "yagmur" ? "🌧️" : hava === "kar" ? "🌨️" : gece ? "🌌" : "☀️"}</span>
    </div>
  );
}

function SoruKarti({ soru, baslik, onCevap, onDinle, onErken }: {
  soru: SoruUI; baslik: React.ReactNode; onCevap: (id: string) => void; onDinle: () => void; onErken: () => void;
}) {
  const { s, acik, sonuc } = soru;
  // TAZE DOKUNUŞ (`tazeDokunusMu`): kart ancak şıklar açıldıktan sonra BAŞLAYAN basışla seçilir.
  // `click` basıştan sonra gelir; hangi kartın taze basıldığı burada tutulur.
  const tazeRef = useRef<string | null>(null);
  // Kilitliyken dokunan çocuk "bir şey olmuyor" sanmasın: yazı ve 🔊 zıplar (cevap sayılmaz).
  const [erken, setErken] = useState(0);
  const dil = getGameLang();
  return (
    // ⚠️ KART SIRASI EYLEM DÜĞMESİNİN ÜSTÜNDE (alt pay 8rem ≈ düğme + kenar): düğmeye art arda
    // vuran çocuğun parmağı karta değil, o an kapalı tuvale düşer.
    <div className="absolute inset-x-0 bottom-0 z-30 flex justify-center p-3 pb-[calc(max(1rem,env(safe-area-inset-bottom))+7.5rem)]"
      data-soru-paneli=""
      onPointerDownCapture={(e) => {
        if (soru.sonuc) return;
        if (!acik || !tazeDokunusMu(e.timeStamp, soru.acikAt)) {
          tazeRef.current = null;
          if ((e.target as HTMLElement).closest("[data-sik]")) { setErken((n) => n + 1); onErken(); }
        }
      }}>
      <div className="ciftlik-kart w-full max-w-lg rounded-[1.7rem] border-[5px] border-[#5b3716] shadow-[0_8px_0_#3a220d,0_18px_28px_rgba(0,0,0,0.5)] bg-[#fbeecb] p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-sm font-extrabold text-foreground">{baslik}</div>
          <button
            key={`dinle-${erken}`}
            onClick={onDinle}
            disabled={!!sonuc}
            className={cn("flex shrink-0 items-center gap-1 rounded-2xl bg-sky-500 px-3 py-2 text-sm font-extrabold text-white shadow-soft active:scale-90 disabled:opacity-50", erken > 0 && !acik && "ciftlik-dinle-zipla")}
          ><Volume2 className="h-5 w-5" /> {t3(M3.dinle, dil)}</button>
        </div>
        <div key={`yazi-${erken}`} className={cn("mb-2 text-center text-xs font-extrabold text-muted-foreground", erken > 0 && !acik && "ciftlik-dinle-zipla")}>
          {t3(sonuc ? (sonuc.dogru ? M3.sonucDogru : M3.sonucYanlis) : acik ? M3.simdiSec : M3.onceDinle, dil)}
        </div>
        <div className="flex justify-center gap-2.5">
          {s.secenekler.map((o, i) => {
            const dogruKart = o.id === s.hedef.id;
            const secilen = sonuc?.secilen === o.id;
            return (
              <button
                key={o.id}
                data-sik=""
                aria-disabled={!acik || !!sonuc}
                onPointerDown={(e) => { tazeRef.current = acik && !sonuc && tazeDokunusMu(e.timeStamp, soru.acikAt) ? o.id : null; }}
                onClick={(e) => {
                  // Fare/dokunuş: taze basılan kart. Klavye (Enter/boşluk): `detail` 0 — basış yok.
                  const taze = e.detail === 0 ? acik : tazeRef.current === o.id;
                  tazeRef.current = null;
                  if (acik && !sonuc && taze) onCevap(o.id);
                }}
                style={{ animationDelay: `${i * 70}ms` }}
                className={cn(
                  "ciftlik-sik relative flex aspect-square w-[22%] max-w-[7rem] items-center justify-center rounded-3xl border-4 bg-white shadow-card transition-transform active:scale-90",
                  !acik && !sonuc && "border-dashed border-amber-300 opacity-70",
                  acik && !sonuc && "border-amber-400",
                  sonuc && dogruKart && "border-emerald-500 bg-emerald-50 ring-4 ring-emerald-300",
                  sonuc && secilen && !dogruKart && "ciftlik-salla border-rose-400 bg-rose-50",
                  sonuc && !secilen && !dogruKart && "opacity-40",
                )}
              >
                <EmojiView value={o.emoji} fit className="text-5xl sm:text-6xl" />
                <span className="absolute left-1.5 top-1 text-[10px] font-black text-muted-foreground">{i + 1}</span>
                {sonuc && dogruKart && <span className="absolute -right-2 -top-2 text-2xl">✅</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Panonun iki sekmesi: siparişler ve Köy Sepetleri. */
function PanoSekmeleri({ sekme, setModal }: { sekme: "siparis" | "sepet"; setModal: (m: Modal) => void }) {
  return (
    <div className="mb-2 grid grid-cols-2 gap-1.5">
      {([["siparis", M3.siparisler], ["sepet", M3.koySepetleri]] as const).map(([k, ad]) => (
        <button key={k} onClick={() => setModal({ tur: "pano", sekme: k })} data-pano-sekme={k}
          className={cn("rounded-2xl py-2 text-sm font-extrabold shadow-soft active:scale-95", sekme === k ? "bg-emerald-500 text-white" : "bg-white/80 text-foreground")}>{t3(ad, getGameLang())}</button>
      ))}
    </div>
  );
}
function parcaIkonu(pc: SepetParca): string {
  if (pc.tur === "urun") return URUNLER[pc.id as keyof typeof URUNLER]?.ikon ?? "❓";
  if (pc.tur === "maden") return madenIkon(pc.id);
  return pc.ikon;
}

/**
 * 🧒 Karakter seçimi: iki büyük kart, üstünde karakterin oyundaki 3B modelinin önden resmi (okuma bilmeyen çocuk
 * resimden seçer). İlk girişte bir kez açılır; sonra Görevler penceresinin altındaki 🧒 düğmesinden.
 */
function KarakterPenceresi({ kapat, sec }: { kapat: () => void; sec: (g: OyuncuGorunum) => void }) {
  const simdiki = oyuncuGorunumu();
  return (
    <PencereKabugu kapat={kapat} baslik="Karakterini seç">
      <div className="grid grid-cols-2 gap-3" data-karakter-sec="">
        {(["mim", "kiz"] as OyuncuGorunum[]).map((g) => (
          <button key={g} onClick={() => sec(g)} data-karakter={g}
            className={cn("flex flex-col items-center rounded-3xl border-4 bg-white/90 p-2 shadow-card active:scale-95",
              g === simdiki ? "border-emerald-500" : "border-white")}>
            <img src={OYUNCU_GORUNUMLERI[g].resim} alt="" className="h-36 w-36 object-contain" draggable={false} />
            <span className="mt-1 text-lg font-extrabold text-foreground">{OYUNCU_GORUNUMLERI[g].ad}</span>
          </button>
        ))}
      </div>
    </PencereKabugu>
  );
}

function Pencere(p: {
  modal: NonNullable<Modal>; d: CiftlikDurum; kapat: () => void; setModal: (m: Modal) => void; soruVar: boolean;
  onSat: (anahtar?: string) => void; onAl: (id: DukkanId, adet: number) => void; onTeslim: () => void;
  onUyu: () => void; onBesle: (id: PitirId) => void; onGunaydin: () => void; onTohumSec: (t: EkinId) => void;
  onPisir: (y: YemekId) => void; onKelime: (ikon: string) => void; onEvcil: (t: EvcilTuru) => void;
  /** 🧒 Karakter seçimi (Mim ya da başörtülü kız): yalnız görünüm, kayda dokunmaz. */
  onKarakter: (g: OyuncuGorunum) => void;
  /** 🪚 Marangoz'da "Kur": kuyu, ambar ya da civciv yuvası için kuşbakışı yer seçme kipi açılır. */
  onYapiKur: (id: YapiId) => void;
  onAtolye: (id: AtolyeId) => void;
  onMadenSat: (m: MadenId, adet: number) => void;
  onKaynakSat: (k: KaynakId, adet: number) => void;
  onAraziUsta: () => void;
  /** Marangoz'un ekibinin çalışacağı yer: çiftlikteyse çocuğun durduğu yer, değilse evin önü. */
  ustaYeri: () => { x: number; z: number };
  /** 🪨 Çiftçi penceresi: en son vurulan çok büyük engel ve kaldırma. */
  devEngelSon: () => string | null;
  onDevEngel: (id: string) => void;
  onPisirSirali: (y: YemekId, sirali: boolean) => void;
  onDeneme: (id: DenemeId) => void; onYedekGeri: () => void; onYeniOyun: () => void; yedek: string | null;
  /** 🎚️ Ayar paneli maddesi; yalnız yetkiliye (yönetici ya da test araçları) verilir, yoksa madde gizlenir. */
  onAyarPaneli?: () => void;
  /** Görevler penceresinin altındaki küçük "🧪 Büyükler için" bağlantısı (veli kapısından geçer). */
  onDenemeAc: () => void;
  onModAc: () => void; onModSec: (m: OyunModu) => void;
  /** 📌 Görev penceresinde bir hedef seçildi: ok ve üstteki kutu onu gösterir. */
  onGorevTakip: (kimlik: string) => void;
  onTuccar: (no: number) => void;
  onAsansor: (kat: number | "yuzey") => void;
  onOnar: (id: OnarimId) => void;
  onOcak: (m: KulceId, adet: number) => void;
  onOcakAl: () => void;
  onKulceSat: (m: KulceId, adet: number) => void;
  onKoySat: (id: KoyAlici, anahtar: string | null, adet: number) => void;
  onKoyAl: (id: KoyAlici, urun: UrunId) => void;
  /** 🐔 Satıcının penceresinden bina eşyası al (odaya kendiliğinden konur). */
  onBinaEsyaAl: (satici: BinaEsyaSatici, bina: IcBinaTur, id: string) => void;
  onYe: (anahtar: string) => void;
  onMuzeBagis: (id: string) => void;
  onKisHediye: (id: PitirId) => void;
  onSepetKoy: (sepetId: string, i: number) => void;
  /** 🏗️ Çiftçi: kur (yerleştirme kipi), büyüt; Çiftçi ve Marangoz: taşı (yerleştirme kipi). */
  onBinaKur: (tur: BinaTur) => void; onBinaTasi: (tur: BinaTur) => void; onBinaBuyut: (tur: BinaTur) => void;
}) {
  const { modal, d } = p;
  const [muzikDuzey, setMuzikDuzey] = useState(() => ciftlikMuzik.duzey());
  const muzikKademe = MUZIK_KADEMELERI.find((k) => Math.abs(k.deger - muzikDuzey) < 0.01) ?? MUZIK_KADEMELERI[2];
  const sev = seviyeOf(d.xp);
  const dil = getGameLang();
  const kapat = modal.tur === "gece" ? undefined : p.kapat;
  /**
   * 🔨 ÇİFTLİK İŞLERİ (köydeki 🪚 Marangoz'un penceresi, "🔨 Çiftlik işleri" sekmesi; 24 Kasım 2026'ya dek çiftlikteki
   * Marangoz'un penceresiydi): dört bina; kurulu değilse "Kur" + bedel (eksik kırmızı), kuruluysa "Büyüt" (sonraki kademe)
   * ve "Taşı" (bedava). Kur ve Taşı kuşbakışı kipi ÇİFTLİĞİN üstünde açar, çocuk köyde kalır. Altta çok büyük engeller.
   */
  const ciftlikIsleri = () => {
    const durumu = (e: string | null, k: { fiyat: number; seviye: number }) => e === "seviye" ? <span className="shrink-0 text-xs font-extrabold text-violet-700">🔒 ⭐{k.seviye}</span>
      : e === "para" ? <span className="shrink-0 text-right text-xs font-extrabold text-amber-700">{t3(S3.eksik(k.fiyat - d.altin), dil)}</span>
      : e === "maden" ? <span className="shrink-0 text-right text-xs font-extrabold text-indigo-700">{t3(M3.malzemeEksikTugla, dil)}</span>
      : e === "yer" ? <span className="shrink-0 text-right text-xs font-extrabold text-rose-700" data-bina-yer-yok>{t3(M3.buyuyecekYerYok, dil)}</span> : null;
    return (
      <div data-ciftlik-isleri>
        {BINA_SIRASI.map((tur) => {
          const t = BINALAR[tur], b = binaAl(d, tur), n = t.kademeler.length;
          if (!b) {
            const k = t.kademeler[0], e = binaKurulurMu(d, tur);
            return (
              <Satir key={tur} ikon={t.ikon} soluk={e === "seviye"}
                ad={<>{adi(t, dil)}<div className="text-xs font-bold text-amber-700">🪙 {k.fiyat}</div>
                  <div className="mt-0.5 flex flex-wrap gap-1"><BedelRozetleri d={d} b={k.bedel} /></div></>}
                sag={durumu(e, k) ?? <span data-bina-kur={tur}><Dugme onClick={() => p.onBinaKur(tur)} renk="bg-orange-500">{t3(M3.binaKur, dil)}</Dugme></span>} />
            );
          }
          if (b.yapim) {
            // 🔨 Yapım sürüyor: Büyüt ve Taşı yok; yalnız çekiç ve kalan gün (yazı yok). Kurulumda kademe noktası boş.
            return (
              <Satir key={tur} ikon={t.ikon}
                ad={<>{adi(t, dil)} <span className="text-sm font-black tracking-tight text-emerald-600">{kademeNokta(binaKurulumda(b) ? 0 : b.kademe, n)}</span></>}
                sag={<span className="shrink-0 text-base font-extrabold text-orange-600" data-bina-yapim={tur}>🔨 {binaYapimKalan(d, b)}</span>} />
            );
          }
          const k = sonrakiKademe(d, tur), e = binaBuyutulurMu(d, tur);
          return (
            <Satir key={tur} ikon={t.ikon}
              ad={<>{adi(t, dil)} <span className="text-sm font-black tracking-tight text-emerald-600">{kademeNokta(b.kademe, n)}</span>
                {k && <><div className="text-xs font-bold text-amber-700">⬆️ 🪙 {k.fiyat}</div>
                  <div className="mt-0.5 flex flex-wrap gap-1"><BedelRozetleri d={d} b={k.bedel} /></div></>}</>}
              sag={<span className="flex shrink-0 flex-col items-end gap-1">
                {!k ? (n > 1 ? <span className="text-xs font-extrabold text-emerald-700">{t3(M3.enBuyuk, dil)}</span> : null)
                  : durumu(e, k) ?? <span data-bina-buyut={tur}><Dugme onClick={() => p.onBinaBuyut(tur)} renk="bg-emerald-500">{t3(M3.binaBuyut, dil)}</Dugme></span>}
                <span data-bina-tasi={tur}><Dugme onClick={() => p.onBinaTasi(tur)} renk="bg-sky-500">🚚 {t3(M3.binaTasi, dil)}</Dugme></span>
              </span>} />
          );
        })}
        {/* 🔨 Çiftlik avlusundaki boş yapı yerleri (kuyu, ambar, kuluçka): seçince yapı penceresi açılır, kurulan anında çiftlikte. */}
        {YAPI_SIRASI.some((id) => !yapiVarMi(d, id)) && (
          <div className="mt-3" data-yapi-yerleri>
            <h3 className="mb-1 text-sm font-extrabold text-foreground">🔨 {cdil(DEV_ENGEL_METIN.yapiYerleri.tr, DEV_ENGEL_METIN.yapiYerleri.en, dil)}</h3>
            {YAPI_SIRASI.map((id) => {
              if (yapiVarMi(d, id)) return null;
              const t = YAPILAR[id], kilit = sev < t.seviye, para = d.altin < t.fiyat || !bedelYeterMi(d, t.bedel);
              return (
                <Satir key={id} ikon={t.ikon} soluk={kilit}
                  ad={<>{adi(t, dil)}<div className="text-xs font-bold text-muted-foreground"><OkunurMetin en={t.aciklamaEn} tr={t.aciklama} dil={dil} kilitli={p.soruVar} /></div>
                    <div className="text-xs font-bold text-amber-700">🪙 {t.fiyat}</div>
                    <div className="mt-0.5 flex flex-wrap gap-1"><BedelRozetleri d={d} b={t.bedel} /></div></>}
                  sag={kilit ? <span className="shrink-0 text-xs font-extrabold text-violet-700">🔒 ⭐{t.seviye}</span>
                    : <span data-yapi-kur={id}><Dugme onClick={() => p.onYapiKur(id)} disabled={para} renk="bg-orange-500">{t3(M3.kur, dil)}</Dugme></span>} />
              );
            })}
          </div>
        )}
        {(() => {
          // 🪨 Çok büyük engeller (aletle kırılmaz): Marangoz parayla, GÜNLERCE çalışarak kaldırır. İşi süren engeller en üstte
          // (🔨 kalan gün; usta başka işteyse ⏳ ve tek kısa satır), sonra en son vurulan, sonra evin önüne yakın olan.
          const son = p.devEngelSon(), c = NOKTALAR.ciftci, usta = ustaninIsi(d);
          const liste = aktifDevEngeller(d).sort((a, b) => Number(devEngelIslenirMi(d, b.id)) - Number(devEngelIslenirMi(d, a.id))
            || Number(b.id === son) - Number(a.id === son)
            || Math.hypot(devEngelOrtasi(a).x - c.x, devEngelOrtasi(a).z - c.z) - Math.hypot(devEngelOrtasi(b).x - c.x, devEngelOrtasi(b).z - c.z));
          /** Usta şu an nerede (bekleyen işin satırına yazılır). */
          const ustaYerYazi = () => {
            if (usta?.tur === "bina") { const t = BINALAR[usta.bina as BinaTur]; return DEV_ENGEL_METIN.sirada(t.ikon, t.ad, t.adEn); }
            const ue = usta ? devEngelBul(usta.id) : null, ut = ue ? DEV_ENGEL_TUR[ue.tur] : null;
            return ut ? DEV_ENGEL_METIN.sirada(ut.ikon, ut.ad, ut.adEn) : null;
          };
          if (!liste.length) return null;
          return (
            <div className="mt-2" data-dev-engel-liste>
              <h3 className="mb-1 text-sm font-extrabold text-foreground">🪨 {cdil(DEV_ENGEL_METIN.baslik.tr, DEV_ENGEL_METIN.baslik.en, dil)}</h3>
              {liste.map((e) => {
                const t = DEV_ENGEL_TUR[e.tur], en = devEngelKaldirEngel(d, e.id);
                if (en === "is") {
                  // 🔨 İş sürüyor: kalan gün (yazı yok); usta başka işteyse ⏳ ve nerede olduğu tek satır.
                  const calisiyor = devEngelCalisiliyorMu(d, e.id), yazi = calisiyor ? null : ustaYerYazi();
                  return (
                    <Satir key={e.id} ikon={t.ikon}
                      ad={<>{cdil(t.ad, t.adEn, dil)}<div className="text-xs font-bold text-emerald-700">🪚 → {t.odun ? `+${t.odun} 🪵` : ""}{t.tas ? `+${t.tas} 🪨` : ""}</div>
                        {yazi && <div className="text-xs font-bold text-sky-700" data-dev-engel-sirada={e.id}>{cdil(yazi.tr, yazi.en, dil)}</div>}</>}
                      sag={<span className="shrink-0 text-base font-extrabold text-orange-600" data-dev-engel-is={e.id}>{calisiyor ? `🔨 ${devEngelKalan(d, e.id)}` : "⏳"}</span>} />
                  );
                }
                return (
                  <Satir key={e.id} ikon={t.ikon} soluk={en === "para"}
                    ad={<>{cdil(t.ad, t.adEn, dil)}{e.id === son && <span className="ml-1 text-xs font-bold text-rose-600">📍 {cdil(DEV_ENGEL_METIN.sonVurulan.tr, DEV_ENGEL_METIN.sonVurulan.en, dil)}</span>}
                      <div className="text-xs font-bold text-amber-700">🪙 {t.fiyat} · 🔨 {t.gun} <span className="text-emerald-700">→ {t.odun ? `+${t.odun} 🪵` : ""}{t.tas ? `+${t.tas} 🪨` : ""}</span></div></>}
                    sag={en === "para" ? <span className="shrink-0 text-right text-xs font-extrabold text-amber-700">{t3(S3.eksik(t.fiyat - d.altin), dil)}</span>
                      : <span data-dev-engel-kaldir={e.id}><Dugme onClick={() => p.onDevEngel(e.id)} renk="bg-emerald-500">{cdil(DEV_ENGEL_METIN.kaldir.tr, DEV_ENGEL_METIN.kaldir.en, dil)}</Dugme></span>} />
                );
              })}
            </div>
          );
        })()}
      </div>
    );
  };
  if (modal.tur === "mod") {
    return (
      <PencereKabugu kapat={kapat} baslik="🛡️ Oyun modu">
        <p className="mb-3 text-[12px] font-bold leading-snug text-muted-foreground">
          Çocuğun yaşına uygun olanı seçin. Hiçbir modda ceza yok: zindanda kalpler biterse çocuk girişte uyanır, kazandıkları kalır.
        </p>
        {OYUN_MODLARI.map((m) => (
          <button key={m} onClick={() => p.onModSec(m)} data-mod={m}
            className={cn("mb-2 flex w-full items-start gap-3 rounded-2xl p-3 text-left shadow-soft active:scale-[0.98]", d.oyunModu === m ? "bg-emerald-200 ring-2 ring-emerald-500" : "bg-white/85")}>
            <span className="text-3xl">{MOD_BILGI[m].ikon}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-extrabold text-foreground">{MOD_BILGI[m].ad} <span className="text-xs text-muted-foreground">· {MOD_BILGI[m].yas}</span>{d.oyunModu === m ? " ✓" : ""}</span>
              <span className="block text-[12px] font-bold leading-snug text-muted-foreground">{MOD_BILGI[m].metin}</span>
            </span>
          </button>
        ))}
      </PencereKabugu>
    );
  }
  if (modal.tur === "deneme") return <DenemePencere kapat={kapat} yedek={p.yedek} onDeneme={p.onDeneme} onAyarPaneli={p.onAyarPaneli} onYedekGeri={p.onYedekGeri} onYeniOyun={p.onYeniOyun} />;
  if (modal.tur === "takvim") return <Takvim d={d} kapat={kapat} />;
  if (modal.tur === "muze") {
    const can = muzeBagislanabilir(d);
    const n = d.muze.bagis.length;
    const sonraki = MUZE_ESIKLERI.find((e) => e > n) ?? MUZE_TOPLAM;
    const od = sonraki === MUZE_TOPLAM ? MUZE_TAMAM_ODUL : MUZE_ESIK_ODUL[sonraki];
    return (
      <PencereKabugu kapat={kapat} baslik={<>{t3(M3.koleksiyonSalonu, dil)}</>}>
        <div className="mb-2 rounded-2xl bg-white/80 p-3">
          <div className="mb-1 flex justify-between text-sm font-extrabold"><span>{t3(M3.bagislanan, dil)}</span><span>{n} / {MUZE_TOPLAM}</span></div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-amber-100"><div className="h-full rounded-full bg-amber-500" style={{ width: `${(n / MUZE_TOPLAM) * 100}%` }} /></div>
          {n < MUZE_TOPLAM && <p className="mt-1.5 text-[11px] font-bold text-muted-foreground">{t3(S3.muzeHediye(sonraki, od.altin, od.tohum ?? 0, od.maden.length, !!od.yildiz), dil)}</p>}
          <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] font-extrabold">
            {MUZE_SALON_SIRASI.map((sl) => <span key={sl} className="rounded-full bg-amber-100 px-2 py-0.5">{MUZE_SALON_BILGI[sl].ikon} {adi(MUZE_SALON_BILGI[sl], dil)} {MUZE_SALONLARI[sl].filter((i) => d.muze.bagis.includes(i)).length}/{MUZE_SALONLARI[sl].length}</span>)}
          </div>
        </div>
        {can.length === 0 && <p className="p-3 text-center text-sm font-bold text-muted-foreground">{t3(M3.muzeBos, dil)}</p>}
        {can.map((id) => (
          <Satir key={id} ikon={muzeIkon(id)} ad={<>{dil === "en" ? muzeAdEn(id) : muzeAd(id)}<div className="text-xs font-bold text-muted-foreground">{MUZE_SALON_BILGI[muzeSalonOf(id)].ikon} {t3(S3.vitrini(MUZE_SALON_BILGI[muzeSalonOf(id)].ad, MUZE_SALON_BILGI[muzeSalonOf(id)].adEn), dil)}</div></>}
            sag={<Dugme onClick={() => p.onMuzeBagis(id)} renk="bg-amber-500">{t3(M3.bagisla, dil)}</Dugme>} />
        ))}
      </PencereKabugu>
    );
  }
  if (modal.tur === "enerji") {
    const azami = enerjiAzamiD(d), deger = d.enerji.deger, gt = aktifGuc(d);
    const yenir = Object.entries(d.sepet).filter(([a, n]) => n > 0 && yenebilirMi(anahtarCoz(a).urun))
      .map(([a, n]) => ({ a, n, u: anahtarCoz(a).urun, e: yemekEnerjiDegeri(anahtarCoz(a).urun), g: yemekGucuOf(anahtarCoz(a).urun) }))
      .sort((x, y) => (y.g ? 1 : 0) - (x.g ? 1 : 0) || y.e - x.e);
    return (
      <PencereKabugu kapat={kapat} baslik={<>{t3(M3.enerji, dil)}</>}>
        <div className="mb-2 rounded-2xl bg-white/80 p-3">
          <div className="mb-1 flex items-center justify-between text-sm font-extrabold">
            <span>{t3(deger <= 0.01 ? M3.yorgunsun : M3.enerjin, dil)}</span><span className="text-xs text-muted-foreground">{Math.round(deger)} / {azami}</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-amber-100">
            <div className={cn("h-full rounded-full", deger / azami > 0.5 ? "bg-emerald-500" : deger / azami > 0.2 ? "bg-amber-400" : "bg-rose-500")} style={{ width: `${(deger / azami) * 100}%` }} />
          </div>
          <p className="mt-1.5 text-[11px] font-bold text-muted-foreground">
            {t3(M3.enerjiIster, dil)}
            {t3(isDururMu(d.oyunModu) ? M3.enerjiDurur : M3.enerjiSakin, dil)}
            {" "}{t3(S3.uykuDoldurur(d.enerji.yildiz.length), dil)}
          </p>
          {gt && <p className="mt-1 text-xs font-extrabold text-violet-700">{t3(S3.gucEtkin(GUCLER[gt].ikon, GUCLER[gt].ad, GUCLER[gt].adEn, GUCLER[gt].metin, GUCLER[gt].metinEn), dil)}</p>}
        </div>
        {yenir.length === 0 && <p className="p-3 text-center text-sm font-bold text-muted-foreground">{t3(M3.yenecekYok, dil)}</p>}
        {yenir.map((y) => (
          <Satir key={y.a} ikon={URUNLER[y.u].ikon}
            ad={<>{adi(URUNLER[y.u], dil)} <span className="text-xs text-muted-foreground">×{y.n}</span>
              <div className="text-xs font-bold text-amber-700">⚡ +{y.e}{y.g ? <span className="text-violet-700"> · {GUCLER[y.g].ikon} {adi(GUCLER[y.g], dil)}</span> : null}</div></>}
            sag={<Dugme onClick={() => p.onYe(y.a)} renk="bg-emerald-500">{t3(M3.ye, dil)}</Dugme>} />
        ))}
      </PencereKabugu>
    );
  }
  if (modal.tur === "onarim") {
    const kaynakSatiri = (
      <div className="mb-3 flex flex-wrap justify-center gap-1.5">
        {KAYNAK_SIRASI.map((k) => (
          <span key={k} title={adi(KAYNAKLAR[k], dil)} className="rounded-xl bg-white/85 px-2 py-1 text-sm font-extrabold shadow-soft">{KAYNAKLAR[k].ikon} {d.kaynak[k]}</span>
        ))}
        <span className="rounded-xl bg-white/85 px-2 py-1 text-sm font-extrabold text-amber-700 shadow-soft">🪙 {d.altin}</span>
      </div>
    );
    return (
      <PencereKabugu kapat={kapat} baslik={<>{t3(M3.anitYolu, dil)} <span className="ml-1 text-sm text-violet-700">{onarilanSayisi(d)}/{ONARIMLAR.length}</span></>}>
        <p className="mb-2 text-center text-[11px] font-bold text-muted-foreground">{t3(M3.anitAciklama, dil)}</p>
        {kaynakSatiri}
        {ONARIMLAR.map((o) => {
          const engel = onarimEngel(d, o);
          const b = onarimBedeli(d, o);
          return (
            <Satir key={o.id} ikon={o.ikon} soluk={engel === "sira" || (engel === "insaat" && d.insaat?.id !== o.id)}
              ad={<>{adi(o, dil)}<div className="text-xs font-bold text-muted-foreground"><OkunurMetin en={o.odulEn} tr={o.odul} dil={dil} kilitli={p.soruVar} /></div>
                {engel !== "bitti" && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    <span className={cn("rounded-lg px-1.5 py-0.5 text-xs font-bold", d.altin >= o.altin ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700")}>🪙 {o.altin}</span>
                    <BedelRozetleri d={d} b={b} />
                    {o.urun && (
                      <span className={cn("rounded-lg px-1.5 py-0.5 text-xs font-bold", eldekiAdet(d, o.urun.id) >= o.urun.adet ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700")}>
                        {URUNLER[o.urun.id].ikon} {Math.min(eldekiAdet(d, o.urun.id), o.urun.adet)}/{o.urun.adet}
                      </span>
                    )}
                  </div>
                )}</>}
              sag={engel === "bitti" ? <span className="shrink-0 text-xs font-extrabold text-emerald-700">{t3(M3.onarildi, dil)}</span>
                : engel === "insaat" && d.insaat?.id === o.id ? <span className="shrink-0 text-xs font-extrabold text-amber-700">{t3(S3.ustaCalisiyor(insaatKalanGun(d)), dil)}</span>
                : engel === "sira" || engel === "insaat" ? <span className="shrink-0 text-xs font-extrabold text-violet-700">{t3(M3.sirada, dil)}</span>
                : <Dugme onClick={() => p.onOnar(o.id)} disabled={engel === "eksik"} renk="bg-violet-500">{t3(S3.ustayiCagir(ONARIM_GUNLERI[o.id]), dil)}</Dugme>} />
          );
        })}
      </PencereKabugu>
    );
  }
  if (modal.tur === "asansor") {
    // 🛗 B1 düğme paneli (kullanıcı seçti, 24 Kasım 2026): duraklar + parlayan kaldığın kat; madenin içindeyse 🏡⬆️.
    return (
      <PencereKabugu kapat={kapat} baslik={<>{t3(M3.asansor, dil)}</>}>
        <AsansorPanel enDerin={d.magara.enDerin} kat={d.magara.kat} onSec={p.onAsansor} />
      </PencereKabugu>
    );
  }
  if (modal.tur === "tuccar") {
    const teklifler = tuccarTeklifleri(d);
    return (
      <PencereKabugu kapat={kapat} baslik={<>{t3(M3.gezginTuccar, dil)}</>}>
        <p className="mb-2 text-center text-[11px] font-bold text-muted-foreground">{t3(M3.tuccarAciklama, dil)}</p>
        {teklifler.map((t) => {
          const alindi = tuccardanAlindiMi(d, t.no);
          return (
            <Satir key={t.no} ikon={t.ikon} soluk={alindi}
              ad={<>{adi(t, dil)}<div className="text-xs font-bold text-amber-700">🪙 {t.fiyat}</div></>}
              sag={alindi ? <span className="shrink-0 text-xs font-extrabold text-emerald-700">{t3(M3.alindi, dil)}</span>
                : <Dugme onClick={() => p.onTuccar(t.no)} disabled={d.altin < t.fiyat} renk="bg-violet-500">{d.altin < t.fiyat ? t3(S3.eksik(t.fiyat - d.altin), dil) : t3(M3.al, dil)}</Dugme>} />
          );
        })}
      </PencereKabugu>
    );
  }
  if (modal.tur === "gunluk") {
    const g = gununIsleri(d);
    const k = gununKesfi(d);
    const ikonlar = [...new Set(MEVSIM_KESIF[mevsimOf(d.gun)].map((t) => KESIFLER[t].ikon))].join(" ");
    return (
      <PencereKabugu kapat={kapat} baslik={<>{t3(M3.gununIsleriBaslik, dil)}</>}>
        <p className="mb-2 text-center text-[11px] font-bold text-muted-foreground">{t3(M3.gunlukAciklama, dil)}</p>
        {g.isler.map((i) => {
          const n = isIlerleme(d, i), ok = n >= i.hedef;
          return (
            <Satir key={i.id} ikon={ok ? "✅" : i.ikon}
              ad={<>{(() => { const gm = gunlukMetni(i); return <OkunurMetin en={gm.en} tr={gm.tr} dil={dil} kilitli={p.soruVar} />; })()}
                <span className="mt-1 block h-1.5 w-full overflow-hidden rounded-full bg-black/10">
                  <span className="block h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(n / i.hedef) * 100}%` }} />
                </span></>}
              sag={<span className="shrink-0 text-xs font-extrabold text-emerald-700">{n}/{i.hedef}</span>} />
          );
        })}
        <div className={cn("mt-2 rounded-2xl p-3 text-center text-sm font-extrabold", g.odulVerildi ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800")}>
          {t3(g.odulVerildi ? M3.sandikAcildi : S3.sandikta(GUNLUK_ODUL_TABAN + GUNLUK_ODUL_SEVIYE * sev), dil)}
        </div>
        {k && (
          <p className="mt-3 text-center text-xs font-bold text-muted-foreground">
            {t3(S3.kesifler(ikonlar, k.bulunan.length, KESIF_SAYI, k.kazildi), dil)}
          </p>
        )}
      </PencereKabugu>
    );
  }
  if (modal.tur === "koyTicaret") {
    // 🛒 Manav ve Aşçı ile alışveriş (`_ciftlikKoy.ts` → `koySepeti` · `koyVitrin`).
    const id = modal.id, t = KOY_TEZGAHLARI[id], kisi = KISILER[id];
    const kalemler = koySepeti(d, id), toplam = koyDegeri(d, id);
    const vitrin = koyVitrin(d, id);
    const fazla = Math.round((koyFazla(d) - 1) * 100);
    return (
      <PencereKabugu kapat={kapat} baslik={<>{t.ikon} {adi(kisi, dil)} <span className="ml-1 text-sm text-amber-700">🪙 {d.altin}</span></>}
        alt={modal.sekme === "sat" ? (
          <button data-koy-hepsi onClick={() => p.onKoySat(id, null, 0)} disabled={!toplam.adet}
            className="w-full rounded-2xl border-b-4 border-orange-700 bg-gradient-to-b from-amber-400 to-orange-500 py-2.5 text-lg font-extrabold text-white [text-shadow:0_1px_0_rgba(0,0,0,0.35)] active:translate-y-0.5 active:border-b-2 disabled:opacity-50">
            {t3(M3.hepsiniSat, dil)} · 🪙 {toplam.altin}
          </button>
        ) : undefined}>
        <div className="mb-3 grid grid-cols-2 gap-1">
          {([["sat", "🧺", M3.onaSat], ["al", "🛒", M3.ondanAl]] as const).map(([k, ikon, ad]) => (
            <button key={k} data-koy-sekme={k} onClick={() => p.setModal({ tur: "koyTicaret", id, sekme: k })}
              className={cn("flex flex-col items-center rounded-2xl py-1.5 text-[11px] font-extrabold leading-tight active:scale-95", modal.sekme === k ? "bg-emerald-500 text-white" : "bg-white/80 text-foreground")}>
              <span className="text-xl">{ikon}</span>{t3(ad, dil)}
            </button>
          ))}
        </div>
        {modal.sekme === "sat" && <>
          <p className="mb-2 text-center text-xs font-bold text-amber-800">{t3(id === "asci" ? M3.asciAlir : M3.manavAlir, dil)}{t3(S3.fazlaVeririm(fazla), dil)}</p>
          {kalemler.length === 0 && <p className="py-5 text-center text-sm font-bold text-muted-foreground">{t3(id === "asci" ? M3.asciBos : M3.manavBos, dil)}</p>}
          {kalemler.map((k) => {
            const { urun, altin } = anahtarCoz(k.anahtar);
            return (
              <Satir key={k.anahtar} ikon={<span className={cn(altin && "ciftlik-altin")}>{URUNLER[urun].ikon}</span>}
                ad={<>{altin ? t3(M3.altinOn, dil) : ""}{adi(URUNLER[urun], dil)} × {k.adet}<div className="text-xs font-bold text-amber-700">{t3(S3.tanesi(k.birim), dil)}</div></>}
                sag={<span className="flex shrink-0 gap-1">
                  <Dugme onClick={() => p.onKoySat(id, k.anahtar, 1)} renk="bg-amber-500">{t3(M3.birSat, dil)}</Dugme>
                  {k.adet > 1 && <Dugme onClick={() => p.onKoySat(id, k.anahtar, k.adet)} renk="bg-orange-600">{t3(M3.hepsi, dil)}</Dugme>}
                </span>} />
            );
          })}
        </>}
        {modal.sekme === "al" && <>
          <p className="mb-2 text-center text-xs font-bold text-amber-800">{t3(id === "asci" ? M3.asciVitrin : M3.manavVitrin, dil)}{t3(S3.gundeStok(VITRIN_STOK), dil)}</p>
          {vitrin.map((v) => (
            <Satir key={v.urun} ikon={URUNLER[v.urun].ikon} soluk={v.kalan <= 0}
              ad={<>{adi(URUNLER[v.urun], dil)}<div className="text-xs font-bold text-muted-foreground">{t3(v.kalan > 0 ? S3.kaldi(v.kalan) : M3.bugunlukBittiKucuk, dil)}{(d.sepet[v.urun] ?? 0) > 0 ? t3(S3.sepetindeSayi(d.sepet[v.urun]), dil) : ""}</div></>}
              sag={<Dugme onClick={() => p.onKoyAl(id, v.urun)} disabled={v.kalan <= 0 || d.altin < v.fiyat}>{t3(S3.alFiyat(v.fiyat), dil)}</Dugme>} />
          ))}
          {id === "manav" && <BinaEsyaSatirlari d={d} satici="manav" onAl={p.onBinaEsyaAl} />}
        </>}
      </PencereKabugu>
    );
  }
  if (modal.tur === "dukkan") {
    const satici: Satici = modal.satici ?? "ciftlik";
    const liste = satici === "demirci" || satici === "madenci" ? [] : dukkanListesi(d).filter((u) => u.kategori === modal.sekme && dukkanSaticisi(u.id) === (satici === "tohumcu" ? "ciftlik" : satici));
    const sekmeler = SATICI_SEKMELERI[satici];
    const mev = mevsimOf(d.gun);
    return (
      <PencereKabugu kapat={kapat} baslik={<>{t3(SATICI_BASLIK_IKI[satici], dil)} <span className="ml-1 text-sm text-amber-700">🪙 {d.altin}</span></>}>
        <div className={cn("mb-3 grid gap-1", sekmeler.length <= 1 ? "hidden" : sekmeler.length === 2 ? "grid-cols-2" : sekmeler.length === 3 ? "grid-cols-3" : "grid-cols-5")}>
          {sekmeler.map(([k, ikon, ad]) => (
            <button key={k} onClick={() => p.setModal({ tur: "dukkan", sekme: k, satici: modal.satici })}
              className={cn("flex flex-col items-center rounded-2xl py-1.5 text-[11px] font-extrabold leading-tight active:scale-95", modal.sekme === k ? "bg-emerald-500 text-white" : "bg-white/80 text-foreground")}>
              <span className="text-xl">{ikon}</span>{dil === "en" ? SEKME_EN[ad] ?? ad : ad}
            </button>
          ))}
        </div>
        {modal.sekme === "tohum" && (
          <p className="mb-2 text-center text-[11px] font-bold text-muted-foreground">{t3(S3.simdiMevsim(MEVSIMLER[mev].ikon, MEVSIMLER[mev].ad, MEVSIMLER[mev].adEn), dil)}</p>
        )}
        {modal.sekme === "atolye" && (
          <>
            <p className="mb-2 text-center text-[11px] font-bold text-muted-foreground">{t3(M3.atolyeAciklama, dil)}</p>
            <div className="mb-3 flex flex-wrap justify-center gap-1.5">
              {KAYNAK_SIRASI.map((k) => (
                <span key={k} title={adi(KAYNAKLAR[k], dil)} className="rounded-xl bg-white/85 px-2 py-1 text-sm font-extrabold shadow-soft">{KAYNAKLAR[k].ikon} {d.kaynak[k]}</span>
              ))}
              {MADEN_SIRASI.map((m) => (
                <span key={m} title={dil === "en" ? madenAdEn(m) : madenAd(m)} className="flex items-center gap-1 rounded-xl border-2 border-[#d6b06a] bg-[#fffaf0] px-1.5 py-0.5 text-sm font-extrabold"><MadenResmi m={m} boy={22} /> {madenAdet(d, m)}</span>
              ))}
            </div>
            {ATOLYE.filter((t) => atolyeSaticisi(t.id) === satici).map((t) => {
              const engel = atolyeEngel(d, t, sev);
              return (
                <Satir key={t.id} ikon={t.ikon} soluk={engel === "sahip" || engel === "once" || engel === "dolu" || engel === "mod" || engel === "seviye"}
                  ad={<>{adi(t, dil)}<div className="text-xs font-bold text-muted-foreground">{dil === "en" ? t.aciklamaEn : t.aciklama}</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <BedelRozetleri d={d} b={t.bedel} />
                      {t.altin > 0 && <span className={cn("rounded-lg px-1.5 py-0.5 text-xs", d.altin >= t.altin ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700")}>🪙 {t.altin}</span>}
                    </div></>}
                  sag={engel === "sahip" ? <span className="shrink-0 text-xs font-extrabold text-emerald-700">{t3(M3.var, dil)}</span>
                    : engel === "dolu" ? <span className="shrink-0 text-xs font-extrabold text-sky-700">{t3(M3.tarlaDolu, dil)}</span>
                    : engel === "once" ? <span className="shrink-0 text-xs font-extrabold text-violet-700">{t3(M3.onceAltKademe, dil)}</span>
                    : engel === "seviye" ? <span className="shrink-0 text-xs font-extrabold text-violet-700">🔒 ⭐{t.seviye}</span>
                    : engel === "mod" ? <span className="shrink-0 text-xs font-extrabold text-violet-700">{t3(M3.maceraModunda, dil)}</span>
                    : <Dugme onClick={() => p.onAtolye(t.id)} disabled={engel === "eksik"} renk="bg-indigo-500">{t3(M3.yap, dil)}</Dugme>} />
              );
            })}
            {satici === "madenci" && (
              <>
                <h3 lang={dil} className="mb-1 mt-2 text-[11px] font-extrabold uppercase tracking-wide text-emerald-800/70">{t3(M3.eritmeOcagi, dil)}</h3>
                <p className="mb-1 text-center text-[11px] font-bold text-muted-foreground">{t3(S3.eritme(KULCE_CEVHER, KULCE_ODUN), dil)}</p>
                {d.ocak && (
                  <Satir ikon={<KulceResmi m={d.ocak.maden} />} ad={<>{t3(S3.ocakta(d.ocak.adet, KULCE_AD[d.ocak.maden], KULCE_AD_EN[d.ocak.maden]), dil)}<div className="text-xs font-bold text-muted-foreground">{t3(ocakHazirMi(d) ? M3.hazir : M3.yarinHazir, dil)}</div></>}
                    sag={ocakHazirMi(d) ? <Dugme onClick={p.onOcakAl} renk="bg-emerald-500">{t3(M3.ocakAl, dil)}</Dugme> : <span className="shrink-0 text-xs font-extrabold text-amber-700">{t3(M3.eriyor, dil)}</span>} />
                )}
                {!d.ocak && KULCE_SIRASI.map((km) => {
                  const enCok = ocakEnCok(d, km);
                  return (
                    <Satir key={`ocak-${km}`} ikon={<KulceResmi m={km} />} soluk={enCok < 1}
                      ad={<>{dil === "en" ? KULCE_AD_EN[km] : KULCE_AD[km]}<div className="text-xs font-bold text-amber-700">{t3(S3.tanesi(kulceBirimFiyat(d, km)), dil)} <span className="text-muted-foreground">{t3(S3.besCevher(madenBirimFiyat(d, km) * KULCE_CEVHER), dil)}</span></div></>}
                      sag={enCok < 1 ? <span className="shrink-0 text-xs font-extrabold text-rose-700">{t3(M3.malzemeEksik, dil)}</span>
                        : <span className="flex shrink-0 gap-1">
                          <Dugme onClick={() => p.onOcak(km, 1)} renk="bg-orange-500">{t3(M3.birErit, dil)}</Dugme>
                          {enCok > 1 && <Dugme onClick={() => p.onOcak(km, enCok)} renk="bg-orange-600">{t3(S3.erit(enCok), dil)}</Dugme>}
                        </span>} />
                  );
                })}
                {KULCE_SIRASI.filter((km) => kulceAdet(d, km) > 0).map((km) => (
                  <Satir key={`kulce-${km}`} ikon={<KulceResmi m={km} />}
                    ad={<>{dil === "en" ? KULCE_AD_EN[km] : KULCE_AD[km]} <span className="text-xs font-bold text-muted-foreground">× {kulceAdet(d, km)}</span><div className="text-xs font-bold text-amber-700">{t3(S3.tanesi(kulceBirimFiyat(d, km)), dil)}</div></>}
                    sag={<Dugme onClick={() => p.onKulceSat(km, kulceAdet(d, km))} renk="bg-amber-600">{t3(M3.hepsiniSat, dil)}</Dugme>} />
                ))}
              </>
            )}
            {satici === "madenci" && <h3 lang={dil} className="mb-1 mt-2 text-[11px] font-extrabold uppercase tracking-wide text-emerald-800/70">{t3(M3.fazlasiniSat, dil)}</h3>}
            {satici === "demirci" && <p className="mt-2 text-center text-[11px] font-bold text-muted-foreground">{t3(M3.demirciNot, dil)}</p>}
            {MADEN_SIRASI.filter((m) => satici === "madenci" && MADEN_FIYAT[m] > 0 && madenAdet(d, m) > 0).map((m) => (
              <Satir key={`sat-${m}`} ikon={<MadenResmi m={m} />}
                ad={<>{dil === "en" ? madenAdEn(m) : madenAd(m)} <span className="text-xs font-bold text-muted-foreground">× {madenAdet(d, m)}</span><div className="text-xs font-bold text-amber-700">{t3(S3.tanesi(madenBirimFiyat(d, m)), dil)}</div></>}
                sag={<span className="flex shrink-0 gap-1">
                  <Dugme onClick={() => p.onMadenSat(m, 1)} renk="bg-amber-500">{t3(M3.birSat, dil)}</Dugme>
                  <Dugme onClick={() => p.onMadenSat(m, madenAdet(d, m))} renk="bg-amber-600">{t3(M3.hepsi, dil)}</Dugme>
                </span>} />
            ))}
            {KAYNAK_SIRASI.filter((k) => satici === "madenci" && k === "tas" && KAYNAK_FIYAT[k] > 0 && d.kaynak[k] > 0).map((k) => (
              <Satir key={`sat-${k}`} ikon={KAYNAKLAR[k].ikon}
                ad={<>{adi(KAYNAKLAR[k], dil)} <span className="text-xs font-bold text-muted-foreground">× {d.kaynak[k]}</span><div className="text-xs font-bold text-amber-700">{t3(S3.tanesi(KAYNAK_FIYAT[k]), dil)}</div></>}
                sag={<span className="flex shrink-0 gap-1">
                  <Dugme onClick={() => p.onKaynakSat(k, 10)} renk="bg-amber-500">{t3(M3.onSat, dil)}</Dugme>
                </span>} />
            ))}
          </>
        )}
        {liste.map((u) => (
          <Satir
            key={u.id} ikon={u.ikon} soluk={u.engel === "seviye" || u.engel === "sahip" || u.engel === "mevsim"}
            ad={<>{adi(u, dil)}<div className="text-xs font-bold text-amber-700">🪙 {u.fiyat}
              {u.id.startsWith("tohum:") ? t3(S3.elinde(d.tohum[u.id.slice(6) as EkinId] ?? 0), dil) : ""}
              {u.mevsim !== undefined ? ` · ${MEVSIMLER[u.mevsim].ikon}` : ""}</div>
              {u.maden && u.engel !== "sahip" && (
                <div className="mt-0.5 flex flex-wrap gap-1">
                  <BedelRozetleri d={d} b={u.maden} />
                </div>
              )}</>}
            sag={<DukkanSag u={u} d={d} onAl={p.onAl} />}
          />
        ))}
        {((satici === "demirci" && modal.sekme === "atolye") || (satici === "marangoz" && modal.sekme === "ev")) && (
          <BinaEsyaSatirlari d={d} satici={satici} onAl={p.onBinaEsyaAl} />
        )}
        {satici === "marangoz" && modal.sekme === "hayvan" && ciftlikIsleri()}
        {/* 🚫 Parayla toptan temizletme (ekip) SATIŞTAN KALKTI (kullanıcı, 24 Kasım 2026: *"marangoz toptan her şeyi temizleyen bir
            şey olmasın… satıştan kaldır"*). Çalı, taş, kütük, kaya çocuk kendi kırar; çok büyük engeller Marangoz'un işi olarak kaldı. */}
        {satici === "marangoz" && d.kaynak.odun > 0 && (
          <Satir ikon="🪵" ad={<>{t3(M3.odun, dil)} <span className="text-xs font-bold text-muted-foreground">× {d.kaynak.odun}</span><div className="text-xs font-bold text-amber-700">{t3(S3.tanesi(KAYNAK_FIYAT.odun), dil)}</div></>}
            sag={<Dugme onClick={() => p.onKaynakSat("odun", 10)} renk="bg-amber-500">{t3(M3.onSat, dil)}</Dugme>} />
        )}
        <p className="mt-1 text-center text-[11px] font-bold text-muted-foreground">
          {t3(satici === "ciftlik" ? M3.koydeUstalar : M3.seviyeAcar, dil)}
        </p>
      </PencereKabugu>
    );
  }

  if (modal.tur === "mutfak") return <MutfakPencere d={d} sev={sev} kapat={kapat} onPisir={p.onPisirSirali} />;

  if (modal.tur === "defter") {
    const bulunan = DEFTER.filter((x) => d.defter[x.anahtar] !== undefined).length;
    return (
      <PencereKabugu kapat={kapat} baslik={<>{t3(M3.defterBaslik, dil)} <span className="ml-1 text-sm text-violet-700">{bulunan}/{DEFTER_TOPLAM}</span></>}>
        <p className="mb-2 text-center text-[11px] font-bold text-muted-foreground">{t3(M3.defterAciklama, dil)}</p>
        {DEFTER_GRUPLARI.map(([g, ad]) => (
          <div key={g} className="mb-3">
            <h3 className="mb-1.5 text-sm font-extrabold text-foreground">{dil === "en" ? DEFTER_GRUP_EN[ad] ?? ad : ad}</h3>
            <div className="grid grid-cols-5 gap-1.5">
              {DEFTER.filter((x) => x.grup === g).map((x) => {
                const bulundu = d.defter[x.anahtar] !== undefined;
                return (
                  <button key={x.anahtar} disabled={!bulundu} onClick={() => p.onKelime(x.ikon)}
                    className={cn("flex aspect-square flex-col items-center justify-center rounded-xl p-0.5 shadow-soft active:scale-90",
                      bulundu ? "bg-white" : "bg-black/5")}>
                    <span className={cn("text-2xl leading-none", !bulundu && "opacity-40 grayscale")}>{bulundu ? x.ikon : "❔"}</span>
                    <span className="mt-0.5 w-full truncate text-center text-[9px] font-extrabold text-muted-foreground">{bulundu ? adi(x, dil) : "???"}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </PencereKabugu>
    );
  }

  if (modal.tur === "karakter") return <KarakterPenceresi kapat={() => p.onKarakter(oyuncuGorunumu())} sec={p.onKarakter} />;

  if (modal.tur === "evcil") {
    return (
      <PencereKabugu kapat={kapat} baslik={t3(M3.dostGeldi, dil)}>
        <p className="mb-3 text-center text-sm font-bold text-foreground">{t3(M3.hangisiKalsin, dil)}</p>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(EVCILLER) as EvcilTuru[]).map((t) => (
            <button key={t} onClick={() => p.onEvcil(t)}
              className="flex flex-col items-center rounded-3xl border-4 border-white bg-white/90 p-3 shadow-card active:scale-95">
              <span className="text-6xl">{EVCILLER[t].ikon}</span>
              <span className="mt-1 text-base font-extrabold text-foreground">{EVCILLER[t].isim}</span>
              <span className="text-xs font-bold text-muted-foreground">{adi(EVCILLER[t], dil)}</span>
            </button>
          ))}
        </div>
      </PencereKabugu>
    );
  }

  if (modal.tur === "sat" || modal.tur === "sepet") {
    const satis = modal.tur === "sat";
    const anahtarlar = Object.keys(d.sepet).filter((k) => d.sepet[k] > 0);
    const istenen = new Set(d.siparisler.map((s) => s.urun));
    return (
      <PencereKabugu kapat={kapat}
        baslik={t3(satis ? M3.satisSandigi : M3.sepetin, dil)}
        alt={satis ? (
          <button onClick={() => p.onSat()} disabled={!anahtarlar.length}
            className="w-full rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 py-3 text-lg font-extrabold text-white shadow-card active:scale-95 disabled:opacity-50">
            {t3(M3.hepsiniSat, dil)} · 🪙 {sepetDegeri(d)}
          </button>
        ) : undefined}
      >
        {anahtarlar.length === 0 && <p className="py-6 text-center text-sm font-bold text-muted-foreground">{t3(M3.sepetBos, dil)}</p>}
        {anahtarlar.map((a) => {
          const { urun, altin } = anahtarCoz(a);
          return (
            <Satir key={a} ikon={<span className={cn(altin && "ciftlik-altin")}>{URUNLER[urun].ikon}</span>}
              ad={<>{altin ? t3(M3.altinOn, dil) : ""}{adi(URUNLER[urun], dil)} × {d.sepet[a]}{istenen.has(urun) && <span className="ml-1 text-xs text-sky-700">{t3(M3.sipariste, dil)}</span>}
                <div className="text-xs font-bold text-amber-700">{t3(S3.tanesi(anahtarFiyati(a)), dil)}</div></>}
              sag={satis ? <Dugme onClick={() => p.onSat(a)} renk="bg-amber-500">{t3(M3.sat, dil)}</Dugme> : undefined}
            />
          );
        })}
        {!satis && (
          <>
            <h3 className="mb-2 mt-3 text-sm font-extrabold text-foreground">{t3(M3.tohumlar, dil)} <span className="text-xs text-muted-foreground">{t3(M3.dokunSec, dil)}</span></h3>
            <div className="flex flex-wrap gap-1.5">
              {EKIN_SIRASI.filter((t) => (d.tohum[t] ?? 0) > 0).map((t) => (
                <button key={t} onClick={() => { p.onTohumSec(t); p.kapat(); }} className="relative flex h-12 w-12 items-center justify-center rounded-xl bg-white/85 text-2xl shadow-soft active:scale-90">
                  {EKINLER[t].ikon}<span className="absolute -bottom-1 -right-1 rounded-full bg-emerald-600 px-1 text-[10px] font-extrabold text-white">{d.tohum[t]}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </PencereKabugu>
    );
  }

  if (modal.tur === "pano" && modal.sekme === "sepet") {
    return (
      <PencereKabugu kapat={kapat} baslik={t3(M3.koySepetleri, dil)}>
        <PanoSekmeleri sekme="sepet" setModal={p.setModal} />
        <p className="mb-2 text-[12px] font-bold leading-snug text-muted-foreground">
          {t3(M3.sepetlerAciklama, dil)}
        </p>
        {KOY_ODALARI.map((o) => {
          const bitti = odaTamamMi(d.koySepet, o);
          return (
            <div key={o.id} className={cn("mb-3 rounded-2xl p-2", bitti ? "bg-emerald-100" : "bg-white/60")}>
              <div className="mb-1 flex items-center gap-2 px-1">
                <span className="text-2xl">{o.ikon}</span>
                <span className="flex-1 text-sm font-extrabold text-foreground">{adi(o, dil)}{bitti ? " ✓" : ""}</span>
              </div>
              <div className="mb-2 px-1 text-[11px] font-bold text-emerald-800">{t3(bitti ? M3.acildiOn : M3.odulOn, dil)}{dil === "en" ? o.acilisMetniEn : o.acilisMetni}</div>
              {o.sepetler.map((s) => {
                const tamam = sepetTamamMi(d.koySepet, s);
                const konan = d.koySepet.konan[s.id] ?? [];
                return (
                  <div key={s.id} className={cn("mb-2 rounded-xl p-2 shadow-soft", tamam ? "bg-emerald-50" : "bg-white")}>
                    <div className="mb-1 flex items-center gap-2 text-sm font-extrabold text-foreground">
                      <span className="text-xl">{s.ikon}</span>
                      <span className="flex-1">{adi(s, dil)} <span className="text-xs text-muted-foreground">· {Math.min(konan.length, s.gereken)}/{s.gereken}</span></span>
                      <span className="text-xs text-amber-700">🪙 {s.odul}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {s.parcalar.map((pc, i) => {
                        const kondu = konan.includes(i);
                        const hazir = !tamam && !kondu && sepetParcaHazirMi(d, pc);
                        const [el, ger] = sepetParcaIlerleme(d, pc);
                        return (
                          <button key={i} disabled={!hazir} onClick={() => p.onSepetKoy(s.id, i)} data-sepet={`${s.id}:${i}`}
                            className={cn("flex min-w-[4.2rem] flex-col items-center rounded-xl border-2 px-2 py-1 text-xs font-extrabold active:scale-95",
                              kondu ? "border-emerald-400 bg-emerald-100 text-emerald-800" : hazir ? "border-amber-400 bg-amber-100 text-amber-900 animate-pulse" : "border-black/10 bg-white text-muted-foreground")}>
                            <span className="text-2xl leading-none">{parcaIkonu(pc)}</span>
                            <span>{kondu ? "✓" : pc.tur === "defter" ? `${el}/${ger}` : `${el}/${ger}`}</span>
                          </button>
                        );
                      })}
                    </div>
                    {s.parcalar.some((pc) => pc.tur === "defter") && (
                      <div className="mt-1 text-[11px] font-bold text-muted-foreground">{s.parcalar.filter((pc): pc is Extract<SepetParca, { tur: "defter" }> => pc.tur === "defter").map((pc) => adi(pc, dil)).join(" · ")}</div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </PencereKabugu>
    );
  }
  if (modal.tur === "pano") {
    const yapilabilir = d.siparisler.some((s) => eldekiAdet(d, s.urun) >= s.adet);
    return (
      <PencereKabugu kapat={kapat} baslik={t3(M3.siparisPanosu, dil)}
        alt={<button onClick={p.onTeslim} disabled={!yapilabilir} className="w-full rounded-2xl bg-gradient-to-b from-sky-400 to-indigo-500 py-3 text-lg font-extrabold text-white shadow-card active:scale-95 disabled:opacity-50">{t3(M3.teslimEt, dil)}</button>}>
        <PanoSekmeleri sekme="siparis" setModal={p.setModal} />
        {d.siparisler.length === 0 && <p className="py-6 text-center text-sm font-bold text-muted-foreground">{t3(M3.siparisBitti, dil)}</p>}
        {d.siparisler.map((s) => {
          const el = Math.min(s.adet, eldekiAdet(d, s.urun));
          return (
            <Satir key={s.id} ikon={URUNLER[s.urun].ikon}
              ad={<>{s.senlik && <span className="mr-1 rounded-lg bg-pink-500 px-1.5 text-[10px] text-white">{t3(M3.senlikEtiket, dil)}</span>}
                {s.buyuk && <span className="mr-1 rounded-lg bg-indigo-500 px-1.5 text-[10px] text-white">{t3(S3.buyukSiparis(Math.max(0, (s.sonGun ?? d.gun) - d.gun)), dil)}</span>}
                {s.pitir && <span className="mr-1 rounded-lg px-1.5 text-[10px] font-extrabold text-slate-800" style={{ background: PITIRLER[s.pitir].renk }}>{PITIRLER[s.pitir].ikon} {PITIRLER[s.pitir].ad} · 💕</span>}
                {s.adet} {adi(URUNLER[s.urun], dil)}
                <span className="mt-1 block h-2 overflow-hidden rounded-full bg-black/10"><span className="block h-full rounded-full bg-sky-500" style={{ width: `${(el / s.adet) * 100}%` }} /></span>
                <span className="text-xs font-bold text-muted-foreground">{el}/{s.adet}</span></>}
              sag={<span className="text-sm font-extrabold text-amber-700">🪙 {s.odul}</span>} />
          );
        })}
        <KoyHaberi d={d} />
        <p className="mt-1 text-center text-[11px] font-bold text-muted-foreground">{t3(M3.siparisNot, dil)}</p>
      </PencereKabugu>
    );
  }

  if (modal.tur === "gorevler") {
    return (
      <PencereKabugu kapat={kapat} baslik={<>{t3(M3.gorevler, dil)} <span className="ml-1 text-sm text-emerald-700">{bitenGorevSayisi(d)}/{GOREVLER.length}</span></>}
        alt={<div className="flex flex-col gap-2"><div className="flex gap-2">
          <button onClick={p.onModAc} data-mod-ac=""
            className="flex-1 rounded-2xl bg-white/70 py-2 text-xs font-extrabold text-muted-foreground shadow-soft active:scale-95">
            {MOD_BILGI[d.oyunModu].ikon} Oyun modu: {MOD_BILGI[d.oyunModu].ad}
          </button>
          <button onClick={p.onDenemeAc} data-deneme-ac=""
            className="flex-1 rounded-2xl bg-white/70 py-2 text-xs font-extrabold text-muted-foreground shadow-soft active:scale-95">
            🧪 Büyükler için: deneme menüsü
          </button>
          {/* 🧒 Karakterini değiştir (Mim ↔ başörtülü kız). */}
          <button onClick={() => p.setModal({ tur: "karakter" })} data-karakter-ac=""
            aria-label="Karakterin"
            className="shrink-0 rounded-2xl bg-white/70 px-3 py-2 text-xs font-extrabold text-muted-foreground shadow-soft active:scale-95">
            🧒
          </button>
          {/* 🎵 Müzik sesi: dokundukça Kapalı → Kısık → Normal → Yüksek. */}
          <button onClick={() => { const v = ciftlikMuzik.sonrakiKademe(); ciftlikMuzik.duzeyAyarla(v); setMuzikDuzey(v); }}
            data-muzik={muzikDuzey > 0 ? "acik" : "kapali"} data-muzik-duzey={muzikKademe.ad}
            aria-label={t3(S3.muzik(muzikKademe.ad, muzikKademe.adEn), dil)}
            className="shrink-0 rounded-2xl bg-white/70 px-3 py-2 text-xs font-extrabold text-muted-foreground shadow-soft active:scale-95">
            🎵 {muzikKademe.ikon}
          </button>
        </div><GoruntuDugmesi /></div>} altKayar>
        {/* 🗺️ Yolculuk: altı bölüm, her biri bir anıtla biter (`_ciftlikBolum.ts`). Kilit değil, yol gösterir. */}
        {(() => {
          const b = aktifBolum(d);
          if (!b) return <p data-yolculuk="bitti" className="mb-2 rounded-2xl bg-violet-100 p-3 text-center text-sm font-extrabold text-violet-900">{t3(M3.yolculukTamam, dil)}</p>;
          const [biten, toplam] = bolumIlerleme(d, b);
          return (
            <div data-yolculuk={b.no} className="mb-3 rounded-2xl border-2 border-violet-300 bg-violet-50 p-2.5">
              <h3 className="text-sm font-extrabold text-violet-900">{t3(S3.yolculukBolum(b.no), dil)}{b.ikon} {adi(b, dil)} <span className="text-xs font-bold text-violet-700">{biten}/{toplam}</span></h3>
              <div className="my-1.5 h-2 w-full overflow-hidden rounded-full bg-violet-200"><div className="h-full rounded-full bg-violet-500" style={{ width: `${(biten / toplam) * 100}%` }} /></div>
              {b.hedefler.map((h, hi) => {
                const tamam = h.tamam(d);
                return <div key={hi} className={cn("flex items-center gap-2 py-0.5 text-[13px] font-bold", tamam ? "text-emerald-700 line-through decoration-emerald-400" : "text-foreground")}><span className="w-6 text-center text-base">{tamam ? "✅" : h.ikon}</span><span><OkunurMetin en={h.metinEn} tr={h.metin} dil={dil} kilitli={p.soruVar} /></span></div>;
              })}
              <p className="mt-1 text-[11px] font-bold text-violet-700">{t3(S3.bolumBitti(YOL_BOLUMLERI.length, bitenBolumSayisi(d)), dil)}</p>
            </div>
          );
        })()}
        {/* 🔓 Kilit kuralı "8'den 6" (89. tur): öğretici sırayla gider; sonrası 8'li grup, sırasız. Çocuk 📌 ile sırayı istediği hedeften sürdürür. */}
        {(() => {
          const ai = aktifGorevIndisi(d), grup = simdikiGrup(d);
          if (ai < 0 || !grup) return <p className="py-3 text-center text-base font-extrabold text-emerald-700">{t3(M3.ustaOldun, dil)}</p>;
          const bolumBasligi = (g: typeof GOREVLER[number]) => <h3 lang={dil} className="mb-1.5 mt-2 text-xs font-extrabold uppercase tracking-wide text-emerald-800">{t3(S3.bolumBaslik(g.bolum + 1, BOLUMLER[g.bolum], BOLUMLER_EN[g.bolum]), dil)}</h3>;
          // Öğretici (tek görevlik grup): eskisi gibi sıradaki + önündeki iki + arkasındaki iki.
          if (grup.son - grup.bas === 1) {
            return GOREVLER.map((g, i) => {
              if (i > ai + 2 || i < ai - 2) return null;
              const bitti = gorevBittiMi(d, g), simdi = i === ai;
              const yeniBolum = i === 0 || GOREVLER[i - 1].bolum !== g.bolum || i === Math.max(0, ai - 2);
              return (
                <div key={i}>
                {yeniBolum && bolumBasligi(g)}
                <Satir ikon={bitti ? "✅" : g.ikon} soluk={!bitti && !simdi}
                  ad={<><OkunurMetin en={g.metinEn} tr={g.metin} dil={dil} kilitli={p.soruVar} />{simdi && <div className="text-xs font-bold text-emerald-700">{Math.min(g.hedef, sayacAl(d, g.sayac))}/{g.hedef}</div>}</>}
                  sag={<span className="text-xs font-extrabold text-amber-700">+{g.odul} 🪙</span>} />
                </div>
              );
            });
          }
          const satir = (i: number) => {
            const g = GOREVLER[i], k = gorevKimligi(g), bitti = gorevBittiMi(d, g), simdi = i === ai;
            return (
              <div key={k} data-gorev={k} data-gorev-durum={bitti ? "bitti" : simdi ? "secili" : "acik"} className={cn(simdi && "rounded-2xl ring-4 ring-emerald-400")}>
                <Satir ikon={bitti ? "✅" : g.ikon} soluk={bitti}
                  ad={<><OkunurMetin en={g.metinEn} tr={g.metin} dil={dil} kilitli={p.soruVar} />
                    {!bitti && <div className="text-xs font-bold text-emerald-700">{Math.min(g.hedef, sayacAl(d, g.sayac))}/{g.hedef}{gorevBekletirMi(g) && <span className="ml-1.5 text-amber-700">{t3(M3.gorevBekler, dil)}</span>}</div>}</>}
                  sag={<span className="flex shrink-0 flex-col items-end gap-1"><span className="text-xs font-extrabold text-amber-700">+{g.odul} 🪙</span>
                    {!bitti && <button type="button" onClick={() => p.onGorevTakip(k)} data-gorev-takip={k} aria-pressed={simdi} aria-label={t3(M3.gorevTakipAd, dil)}
                      className={cn("flex h-10 w-10 items-center justify-center rounded-xl border-2 text-lg active:scale-95", simdi ? "border-emerald-600 bg-emerald-400" : "border-[#d6b06a] bg-white/80")}>📌</button>}</span>} />
              </div>
            );
          };
          const geride = gerideKalanGorevler(d);
          const hedefler = Array.from({ length: grup.son - grup.bas }, (_, n) => grup.bas + n);
          return (
            <>
              {/* Önceki gruplardan kalanlar ÜSTTE: sırayla giden çocuğun gösterilen görevi çoğu zaman bunlardan biridir. */}
              {geride.length > 0 && <h3 data-gorev-geride="" className="mb-1.5 mt-1 text-xs font-extrabold text-amber-800">{t3(M3.gerideKalan, dil)}</h3>}
              {geride.map(satir)}
              <div data-gorev-grubu={grup.no} className="mb-2 rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-2.5">
                <h3 className="text-sm font-extrabold text-emerald-900">{t3(S3.grupBaslik(grup.son - grup.bas, grup.esik), dil)} <span className="text-xs font-bold text-emerald-700">{Math.min(grup.biten, grup.esik)}/{grup.esik}</span></h3>
                <div className="my-1.5 h-2 w-full overflow-hidden rounded-full bg-emerald-200"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${grup.esik ? Math.min(1, grup.biten / grup.esik) * 100 : 100}%` }} /></div>
                <p className="text-[11px] font-bold text-emerald-800">{t3(M3.gorevTakipIpucu, dil)}</p>
              </div>
              {hedefler.map((i) => <div key={i}>{(i === grup.bas || GOREVLER[i - 1].bolum !== GOREVLER[i].bolum) && bolumBasligi(GOREVLER[i])}{satir(i)}</div>)}
            </>
          );
        })()}
        {/* 🗺️ Diyar görevleri: sırasız, yeni bölgelerin hedefleri — biten aşağı, süren üstte. */}
        <h3 className="mb-2 mt-3 text-sm font-extrabold text-foreground" data-diyar="">{t3(M3.diyarGorevleri, dil)} <span className="text-xs text-emerald-700">{d.diyarBitti.length}/{DIYAR_GOREVLERI.length}</span></h3>
        {[...DIYAR_GOREVLERI].sort((a, b) => Number(diyarBittiMi(d, a)) - Number(diyarBittiMi(d, b))).slice(0, 8).map((g) => {
          const bitti = diyarBittiMi(d, g), n = Math.min(g.hedef, g.ilerleme(d));
          return (
            <Satir key={g.id} ikon={bitti ? "✅" : g.ikon} soluk={bitti}
              ad={<><OkunurMetin en={g.metinEn} tr={g.metin} dil={dil} kilitli={p.soruVar} />{!bitti && <div className="text-xs font-bold text-emerald-700">{n}/{g.hedef}</div>}</>}
              sag={<span className="text-xs font-extrabold text-amber-700">+{g.odul} 🪙</span>} />
          );
        })}
        <h3 className="mb-2 mt-3 text-sm font-extrabold text-foreground">{t3(M3.pitirciklar, dil)}</h3>
        {(Object.keys(PITIRLER) as PitirId[]).map((id) => {
          const t = PITIRLER[id], pd = d.pitir[id];
          return (
            <Satir key={id} ikon={pd.durum === "yok" ? "❔" : t.ikon} soluk={pd.durum === "yok"}
              ad={<>{pd.durum === "yok" ? "???" : t.ad}
                <div className="text-xs font-bold text-muted-foreground">{pd.durum === "yok" ? <>{t3(M3.gelmesiIcin, dil)}<OkunurMetin en={t.sartMetniEn} tr={t.sartMetni} dil={dil} kilitli={p.soruVar} /></>
                  : pd.durum === "dost" ? <OkunurMetin en={t.yetenekEn} tr={t.yetenek} dil={dil} kilitli={p.soruVar} />
                  : `${t3(M3.sevdigiOn, dil)}${URUNLER[t.sevdigi].ikon}${t3(M3.konusDostOl, dil)}`}</div></>}
              // ⚠️ Kalp DOST_KALP'ten (3) sonra da artar (KALP_AZAMI 10): kelepçesiz `repeat(3 - kalp)`
              // negatif sayıyla RangeError atıp BÜTÜN ekranı çökertiyordu ("Bir şey ters gitti").
              sag={<span className="text-sm">{"❤️".repeat(Math.max(0, Math.floor(pd.kalp)))}{"🤍".repeat(Math.max(0, DOST_KALP - Math.floor(pd.kalp)))}</span>} />
          );
        })}
      </PencereKabugu>
    );
  }

  if (modal.tur === "uyu") {
    return (
      <PencereKabugu kapat={kapat} baslik={t3(M3.uyuyalimMi, dil)}
        alt={<div className="flex gap-2">
          <button onClick={p.kapat} className="flex-1 rounded-2xl bg-white py-3 text-lg font-extrabold text-foreground shadow-soft active:scale-95">{t3(M3.simdiDegil, dil)}</button>
          <button onClick={p.onUyu} className="flex-[2] rounded-2xl bg-gradient-to-b from-indigo-400 to-violet-600 py-3 text-lg font-extrabold text-white shadow-card active:scale-95">{t3(M3.uyu, dil)}</button>
        </div>}>
        {kisaGunMu(d) ? (
          <div data-kisa-gun className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-3 text-center">
            <div className="text-4xl">☀️</div>
            <p className="text-sm font-extrabold text-amber-900">{t3(M3.ogleOlmadi, dil)}</p>
            <p className="mt-1 text-xs font-bold text-amber-800">{t3(S3.ogleye(Math.max(1, Math.ceil(((GUN_ISIGI - d.saat) * gunSuresiSn(d.oyunModu)) / 60))), dil)}</p>
          </div>
        ) : (
          <p className="text-center text-sm font-bold text-foreground">{t3(M3.uyuyunca, dil)}</p>
        )}
      </PencereKabugu>
    );
  }

  if (modal.tur === "gece") {
    const o = modal.ozet;
    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-gradient-to-b from-indigo-950/90 to-violet-900/90 p-4">
        <div className="ciftlik-kart w-full max-w-sm rounded-[1.7rem] border-[5px] border-[#5b3716] shadow-[0_8px_0_#3a220d,0_18px_28px_rgba(0,0,0,0.5)] bg-[#fbeecb] p-5 text-center">
          <div className="text-5xl">🌕</div>
          <h2 className="mt-1 text-xl font-extrabold text-foreground">{t3(modal.otomatik ? M3.cokGec : S3.gunBitti(o.gun), dil)}</h2>
          {o.kisaGun && <p className="mt-1 rounded-xl bg-amber-100 px-2 py-1 text-xs font-extrabold text-amber-900">{t3(M3.kisaGun, dil)}</p>}
          <div className="mt-3 grid grid-cols-3 gap-2 text-sm font-extrabold">
            <div className="rounded-2xl bg-amber-100 p-2">🪙<div className="text-lg">{o.kazanc}</div></div>
            <div className="rounded-2xl bg-emerald-100 p-2">🌱<div className="text-lg">{o.buyuyen}</div></div>
            <div className="rounded-2xl bg-yellow-100 p-2">✨<div className="text-lg">{o.parlayan}</div></div>
          </div>
          {modal.rekor && <p className="mt-2 text-sm font-extrabold text-amber-600">{t3(M3.enIyiGun, dil)}</p>}
          {o.yeniMevsim !== null && (
            <p className="mt-2 rounded-2xl bg-pink-50 p-2 text-sm font-extrabold text-pink-700">{t3(S3.yeniMevsim(MEVSIMLER[o.yeniMevsim].ikon, MEVSIMLER[o.yeniMevsim].ad, MEVSIMLER[o.yeniMevsim].adEn), dil)}</p>
          )}
          {o.senlik && <p className="mt-2 rounded-2xl bg-amber-50 p-2 text-sm font-extrabold text-amber-700">{t3(S3.yarinSenlik(SENLIKLER[mevsimOf(o.gun + 1)].ad, SENLIKLER[mevsimOf(o.gun + 1)].adEn), dil)}</p>}
          {o.damlaSuladi > 0 && <p className="mt-2 text-xs font-bold text-sky-700">{t3(S3.damlaSuladi(o.damlaSuladi), dil)}</p>}
          {o.fiskiyeSuladi > 0 && <p className="mt-1 text-xs font-bold text-sky-700">{t3(S3.fiskiyeSuladi(o.fiskiyeSuladi), dil)}</p>}
          {o.pofuTopladi > 0 && <p className="mt-1 text-xs font-bold text-pink-600">{t3(S3.pofuTopladi(o.pofuTopladi), dil)}</p>}
          {o.fenerAltin > 0 && <p className="mt-1 text-xs font-bold text-amber-700">{t3(S3.fenerAltin(o.fenerAltin), dil)}</p>}
          {o.suruTok > 0 && <p className="mt-1 text-xs font-bold text-lime-700">{t3(S3.suruTok(o.suruTok), dil)}</p>}
          {!!o.yaylaYun && <p data-sabah-yayla className="mt-1 text-xs font-bold text-lime-700">{t3(S3.yaylaYun(o.yaylaYun), dil)}</p>}
          {o.pitirHediye.length > 0 && (
            <p className="mt-1 text-xs font-bold text-rose-600">{t3(M3.dostHediye, dil)}{o.pitirHediye.map((h) => `${PITIRLER[h.id].ikon}${h.ikon}×${h.adet}`).join(" ")}</p>
          )}
          {Object.keys(o.kartopuTohum).length > 0 && (
            <p className="mt-1 text-xs font-bold text-slate-600">{t3(M3.kartopuTohum, dil)}{(Object.entries(o.kartopuTohum) as Array<[EkinId, number]>).map(([e, n]) => `${EKINLER[e].ikon}×${n}`).join(" ")}</p>
          )}
          {o.aycikParlatti && <p className="mt-1 text-xs font-bold text-violet-700">{t3(M3.aycik, dil)}</p>}
          {o.meyveHazir > 0 && <p className="mt-1 text-xs font-bold text-orange-600">{t3(S3.meyveHazir(o.meyveHazir), dil)}</p>}
          {o.balHazir > 0 && <p className="mt-1 text-xs font-bold text-amber-700">{t3(S3.balHazir(o.balHazir), dil)}</p>}
          {o.yemlenen > 0 && <p className="mt-1 text-xs font-bold text-amber-700">{t3(S3.yemlenen(o.yemlenen), dil)}</p>}
          {o.civciv === "yeni" && <p className="mt-1 text-xs font-bold text-yellow-600">{t3(M3.civcivYeni, dil)}</p>}
          {o.civciv === "komsu" && <p className="mt-1 text-xs font-bold text-yellow-600">{t3(S3.civcivKomsu(CIVCIV_TESEKKUR), dil)}</p>}
          <p className="mt-2 text-sm font-bold text-muted-foreground">{t3(M3.yarinOn, dil)}{t3(o.yarinHava === "yagmur" ? M3.yarinYagmur : o.yarinHava === "kar" ? M3.yarinKar : M3.yarinGunes, dil)}</p>
          <button onClick={p.onGunaydin} className="mt-4 w-full rounded-2xl bg-gradient-to-b from-amber-300 to-orange-500 py-3 text-xl font-extrabold text-white shadow-card active:scale-95">{t3(M3.gunaydinOn, dil)}</button>
        </div>
      </div>
    );
  }

  // Pıtırcık penceresi (soru kartı alttan açılır)
  const id = modal.id;
  const t = PITIRLER[id], pd = d.pitir[id];
  const dost = pd.durum === "dost";
  const tavan = dost ? KALP_AZAMI : DOST_KALP;
  const bugunDoldu = dost && !kalpAlabilirMi(d, id) && pd.kalp < KALP_AZAMI;
  const sonraki = dost ? Object.keys(KALP_OLAYLARI).map(Number).find((k) => k > pd.kalp) : DOST_KALP;
  return (
    <div className="absolute inset-x-0 top-[4.5rem] z-20 flex justify-center px-3">
      <div className="ciftlik-kart w-full max-w-md rounded-[1.7rem] border-[5px] border-[#5b3716] shadow-[0_8px_0_#3a220d,0_18px_28px_rgba(0,0,0,0.5)] p-3" style={{ background: t.renk }}>
        <div className="flex items-center gap-3">
          <span className="text-4xl">{t.ikon}</span>
          <div className="min-w-0 flex-1">
            <div className="text-base font-extrabold text-slate-800">{t.ad} {dost && t3(pd.kalp >= KALP_AZAMI ? M3.enIyiDost : M3.dostun, dil)}</div>
            {/* Kalp yolu: dolu kalpler + sıradaki olayın simgesi (okuma gerektirmez). */}
            <div className="flex flex-wrap items-center gap-0.5 text-base leading-none" aria-label={t3(S3.kalpYolAria(pd.kalp, tavan), dil)}>
              {Array.from({ length: tavan }, (_, i) => {
                const k = i + 1;
                const olay = dost ? KALP_OLAYLARI[k] : undefined;
                return (
                  <span key={k} className={cn("relative", k > pd.kalp && "opacity-60")}>
                    {k <= pd.kalp ? "❤️" : "🤍"}
                    {olay && k > DOST_KALP && k > pd.kalp && <span className="absolute -right-1 -top-2 text-[10px]">{olay.ikon}</span>}
                  </span>
                );
              })}
            </div>
          </div>
          {besleyebilirMi(d, id) && !p.soruVar && (
            <button onClick={() => p.onBesle(id)} className="shrink-0 rounded-2xl bg-white px-3 py-2 text-sm font-extrabold text-slate-800 shadow-soft active:scale-90">{hediyeIkonu(verilecekHediye(d, id)!)} {t3(M3.ver, dil)}</button>
          )}
          {!p.soruVar && (
            <button onClick={p.kapat} aria-label={t3(M3.kapat, dil)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/70 active:scale-90"><X className="h-5 w-5" /></button>
          )}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-slate-700">
          <span className="rounded-full bg-white/60 px-2 py-0.5">{t3(M3.severOn, dil)}{sevdikleri(d, id).map((u) => URUNLER[u].ikon).join(" ")}</span>
          {dost && <span className="rounded-full bg-white/60 px-2 py-0.5">{pitirGuclu(d, id) ? <>⚡ <OkunurMetin en={t.gucluEn} tr={t.guclu} dil={dil} kilitli={p.soruVar} /></> : <OkunurMetin en={t.yetenekEn} tr={t.yetenek} dil={dil} kilitli={p.soruVar} />}</span>}
          {pd.sonBesleme === d.gun && <span className="rounded-full bg-white/60 px-2 py-0.5">{t3(M3.bugunHediye, dil)}</span>}
          {bugunDoldu && <span className="rounded-full bg-white/60 px-2 py-0.5">{t3(M3.kalpTamam, dil)}</span>}
          {sonraki !== undefined && KALP_OLAYLARI[sonraki] && pd.kalp < tavan && (
            <span className="rounded-full bg-white/60 px-2 py-0.5">{t3(S3.kalpN(sonraki), dil)}{KALP_OLAYLARI[sonraki].ikon} <OkunurMetin en={KALP_OLAYLARI[sonraki].metinEn} tr={KALP_OLAYLARI[sonraki].metin} dil={dil} kilitli={p.soruVar} /></span>
          )}
          {!dost && <span className="rounded-full bg-white/60 px-2 py-0.5">{t3(M3.dogruCevapVer, dil)}</span>}
        </div>
        {/* ❄️ Kış Şenliği: yılın gizli dostuna hediye (tahmin yok — kutu hazır). */}
        {kisHediyeGunuMu(d.gun) && kisHediyeKime(d) === id && !kisHediyesiVerildiMi(d) && !p.soruVar && (
          <button data-kis-hediye="" onClick={() => p.onKisHediye(id)}
            className="mt-2 w-full rounded-2xl bg-gradient-to-b from-sky-300 to-indigo-500 py-2.5 text-sm font-extrabold text-white shadow-soft active:scale-95">
            {t3(M3.kisHediyeVer, dil)}
          </button>
        )}
      </div>
    </div>
  );
}

// ⚠️ PENCERE PARÇALARI MODÜL DÜZEYİNDE: `Pencere`nin içinde tanımlanınca her
// çizimde YENİ bileşen türü oluyor, React DOM'u söküp yeniden kuruyordu —
// her satın almada pencere giriş animasyonunu baştan oynatıp titriyordu.
/**
 * 🖼️ Görüntü kalitesi (Görevler penceresinin altı): dokundukça Otomatik → Keskin → Akıcı.
 * Altında o anki çözünürlük ve kare hızı yazar — veli farkı kendi telefonunda görsün.
 */
/** 👆 Kısa dokunuş ne yapar: "yuru" (dokunulan yere yürü — varsayılan) ya da "yap" (düğmenin işi). */
type DokunmaModu = "yuru" | "yap";
const DOKUNMA_ANAHTARI = "endlessmum-ciftlik-dokunma-v1";
function dokunmaModu(): DokunmaModu {
  try { return localStorage.getItem(DOKUNMA_ANAHTARI) === "yap" ? "yap" : "yuru"; } catch { return "yuru"; }
}
function DokunmaDugmesi() {
  const [mod, setMod] = useState<DokunmaModu>(() => dokunmaModu());
  const dil = getGameLang();
  return (
    <button data-dokunma={mod}
      onClick={() => { const m: DokunmaModu = mod === "yap" ? "yuru" : "yap"; try { localStorage.setItem(DOKUNMA_ANAHTARI, m); } catch { /* özel pencere */ } setMod(m); }}
      className="mb-2 flex w-full items-center justify-between gap-2 rounded-2xl bg-white/70 px-3 py-2 text-left text-xs font-extrabold text-muted-foreground shadow-soft active:scale-95">
      <span>{t3(M3.dokununca, dil)}{t3(mod === "yap" ? M3.dokunYap : M3.dokunYuru, dil)} <span className="font-bold opacity-70">· {t3(mod === "yap" ? M3.dokunYapNot : M3.dokunYuruNot, dil)}</span></span>
    </button>
  );
}
/**
 * ⛶ Tam ekran (yalnız tarayıcıda; uygulamada zaten tam ekran). Telefon Chrome'unda adres çubuğu ve
 * sekmeler yatayda yüksekliğin üçte birini yiyor. Tarayıcı kuralı: KULLANICI DOKUNUŞU ister.
 */
function TamEkranDugmesi() {
  const [acik, setAcik] = useState(() => tarayiciTamEkranda());
  useEffect(() => {
    const f = () => setAcik(tarayiciTamEkranda());
    document.addEventListener("fullscreenchange", f);
    document.addEventListener("webkitfullscreenchange", f);
    return () => { document.removeEventListener("fullscreenchange", f); document.removeEventListener("webkitfullscreenchange", f); };
  }, []);
  if (yerelMi() || !tarayiciDestekler(document.documentElement)) return null;
  return (
    <button
      aria-label={t3(acik ? M3.tamEkrandanCik : M3.tamEkran, getGameLang())}
      data-tam-ekran={acik ? "1" : "0"}
      onClick={() => { void (acik ? tamEkranKapat() : tamEkranAc(document.documentElement)); }}
      className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-black/35 text-xl text-white shadow-soft backdrop-blur active:scale-90"
    >{acik ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}</button>
  );
}
function GoruntuDugmesi() {
  const [mod, setMod] = useState<GoruntuModu>(() => goruntuModu());
  const [, tik] = useState(0);
  useEffect(() => { const t = setInterval(() => tik((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  const b = GORUNTU_BILGI[mod];
  const dil = getGameLang();
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  const netlik = goruntuCanli.oran > 0 ? Math.round(Math.min(1, goruntuCanli.oran / dpr) * 100) : 0;
  return (
    <button data-goruntu={mod}
      onClick={() => { const m = GORUNTU_MODLARI[(GORUNTU_MODLARI.indexOf(mod) + 1) % GORUNTU_MODLARI.length]; goruntuModuAyarla(m); setMod(m); }}
      className="flex w-full items-center justify-between gap-2 rounded-2xl bg-white/70 px-3 py-2 text-left text-xs font-extrabold text-muted-foreground shadow-soft active:scale-95">
      <span>{b.ikon} {t3(M3.goruntu, dil)}{adi(b, dil)} <span className="font-bold opacity-70">· {dil === "en" ? b.aciklamaEn : b.aciklama}</span></span>
      {netlik > 0 && <span className="shrink-0 font-bold opacity-70" data-goruntu-canli="">{t3(S3.netlik(netlik, goruntuCanli.fps, !!goruntuCanli.kilit30), dil)}</span>}
    </button>
  );
}

function Satir({ ikon, ad, sag, soluk }: { ikon: React.ReactNode; ad: React.ReactNode; sag?: React.ReactNode; soluk?: boolean }) {
  return (
    <div className={cn("mb-2 flex items-center gap-3 rounded-2xl border-2 border-[#d6b06a] bg-[#fffaf0] p-2 shadow-[0_3px_0_#d6b06a]", soluk && "opacity-55")}>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#a97a3c] bg-[#ecd29a] text-3xl shadow-[inset_0_3px_0_rgba(90,55,20,0.22)]">{ikon}</span>
      <div className="min-w-0 flex-1 text-sm font-extrabold leading-tight text-foreground">{ad}</div>
      {sag}
    </div>
  );
}
function Dugme({ children, onClick, disabled, renk = "bg-emerald-500" }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; renk?: string }) {
  return (
    <button onClick={onClick} disabled={disabled} className={cn("shrink-0 rounded-xl border-b-4 border-black/30 px-3 py-1.5 text-sm font-extrabold text-white [text-shadow:0_1px_0_rgba(0,0,0,0.35)] active:translate-y-0.5 active:border-b-2 disabled:border-black/10 disabled:bg-black/20 disabled:text-white/90", renk)}>{children}</button>
  );
}

/**
 * MUTFAK v2 (Paket D): "Pişir"e basınca malzemeler karışık dizilir; çocuk onları
 * tarifteki SIRAYLA (numaralı yuvalara) ocağa atar. Doğru sıra = parıltılı yemek
 * (iki tane); yanlış sıra ceza değil, normal bir yemek. Sıra resimle gösterilir —
 * okuma gerekmez. Tek malzemeli tarifte sıra yoktur, doğrudan pişer.
 */
/** Sürmekte olan şenlik oyununun HUD satırı (okuma az: simge + sayı). */
function senlikHudBilgi(st: unknown): Hud["senlikOyun"] {
  const t = st as { tur?: string } | null;
  if (!t) return null;
  const x = st as Record<string, unknown>;
  const dil = getGameLang();
  switch (t.tur) {
    case "kasik": return { ikon: "🥄🥚", metin: t3(S3.dustu(x.dusme as number), dil), sallanti: Math.min(1, x.sallanti as number) };
    case "cuval": return { ikon: "🦘", metin: t3(M3.ritimleZipla, dil) };
    case "labirent": return { ikon: "🌽", metin: t3(S3.labirentHud((x.bulunan as Set<number>).size, (x.L as Labirent).hazineler.length), dil) };
    case "kardan": return { ikon: "⛄", metin: t3(S3.kardanHud((x.toplar as Array<{ kaide: number | null }>).filter((o) => o.kaide !== null).length), dil) };
    case "soru": return { ikon: "❓", metin: t3(S3.soruHud(x.n as number), dil) };
    default: return null;
  }
}

/** Taş Bahçesi'nin kapısı açık mı (ok yalnız o zaman gösterir). */
const bulmacaAcikMi = (s: CiftlikSahne) => { const o = s.bulmacaOda(); return !!o && tablaHepsi(o, s.bulmacaTaslari()); };
const tablaHepsi = (o: { tablalar: Array<{ x: number; z: number }> }, t: Array<{ x: number; z: number }>) => o.tablalar.every((p) => tasVarMi(t, p.x, p.z));

/** Panodaki köy haberi: bugün ne olabilir (resimli, kısa). */
function KoyHaberi({ d }: { d: CiftlikDurum }) {
  const haber: string[] = [];
  const dil = getGameLang();
  const kalan = MEVSIM_GUN - mevsimGunu(d.gun);
  if (senlikMi(d.gun)) haber.push(t3(S3.bugunSenlik(SENLIKLER[mevsimOf(d.gun)].ad, SENLIKLER[mevsimOf(d.gun)].adEn), dil));
  else haber.push(t3(S3.senligeKalan(kalan), dil));
  {
    // Etkinlik günü (mevsimin 4. günü): bugünse adı, önceyse kaç gün kaldı.
    const mg = mevsimGunu(d.gun), e = ETKINLIKLER[mevsimOf(d.gun)];
    if (etkinlikGunuMu(d.gun)) haber.push(t3(S3.bugunEtkinlik(e.ikon, e.ad, e.adEn), dil));
    else if (mg < ETKINLIK_GUNU) haber.push(t3(S3.etkinligeKalan(e.ikon, e.ad, e.adEn, ETKINLIK_GUNU - mg), dil));
  }
  {
    // 🎂 Doğum günleri (bugün ve yarın — Stardew'de takvimi kaçıran çok), 🛒 tüccar, 🪼, 🎣.
    const bugun = dogumGunuOlan(d.gun), yarin = dogumGunuOlan(d.gun + 1);
    if (bugun && d.pitir[bugun].durum !== "yok") haber.push(t3(S3.dogumGunuBugun(PITIRLER[bugun].ad, ozelAdIlgi(PITIRLER[bugun].ad)), dil));
    if (yarin && d.pitir[yarin].durum !== "yok") haber.push(t3(S3.dogumGunuYarin(PITIRLER[yarin].ad, ozelAdIlgi(PITIRLER[yarin].ad)), dil));
    if (tuccarGunuMu(d.gun)) haber.push(t3(M3.gezginMeydanda, dil));
    if (denizanasiGecesiMi(d.gun)) haber.push(t3(M3.denizanasiGecesi, dil));
    if (derbiGunuMu(d.gun)) haber.push(t3(M3.derbi, dil));
    // ❄️ Kış hediyesi: gizli dost kışın İLK gününden yazar (Stardew: bir hafta önceden mektup).
    const kime = mevsimOf(d.gun) === 3 && !kisHediyesiVerildiMi(d) ? kisHediyeKime(d) : null;
    if (kime) haber.push(t3(kisHediyeGunuMu(d.gun) ? S3.kisBugun(PITIRLER[kime].ikon, PITIRLER[kime].ad) : S3.kisDost(PITIRLER[kime].ikon, PITIRLER[kime].ad), dil));
  }
  if (kurtGecesiMi(d) && !d.coban.boz) haber.push(t3(M3.kurt, dil));
  if (kacanTavuklar(d).some((id) => tavukKacakMi(d, id))) haber.push(t3(M3.tavukKacti, dil));
  if (d.hava !== "gunes") haber.push(t3(d.hava === "kar" ? M3.karYagiyor : M3.yagmurSulandi, dil));
  return <div className="mb-1 mt-2 rounded-2xl bg-amber-50 p-2 text-center text-xs font-extrabold text-amber-800">📰 {haber.join(" · ")}</div>;
}

/** 🧪 Deneme menüsü: her senaryo bir dokunuş; altında ne görülmesi gerektiği yazar. */
/** 📊 Oyun günlüğü: son günlerin GERÇEK süresi, uyku saati, yerler ve sorular (`_ciftlikGunluk.ts`). */
function GunlukTablosu() {
  const [acik, setAcik] = useState(false);
  const liste = useMemo(() => gunlukYukle(), []);
  const o = gunlukOzet(liste);
  const yuzde = (x: number) => `%${Math.round(x * 100)}`;
  return (
    <div className="mb-3 rounded-2xl bg-white/85 p-2.5 shadow-soft" data-gunluk>
      <button onClick={() => setAcik((a) => !a)} className="flex w-full items-center justify-between text-left text-sm font-extrabold text-foreground">
        <span>📊 Oyun günlüğü</span>
        <span className="text-[11px] font-bold text-muted-foreground">{o.gunSayisi ? `son ${o.gunSayisi} gün · gün başına ${o.ortDk.toFixed(1)} dk` : "henüz gün yok"} {acik ? "▲" : "▼"}</span>
      </button>
      {acik && o.gunSayisi > 0 && (
        <div className="mt-2 text-[11px] font-bold leading-snug text-foreground">
          <p className="mb-1 text-muted-foreground">
            Erken uyunan gün (15:00'ten önce): {yuzde(o.erkenUykuOran)} · saat dolunca uyunan: {yuzde(o.otomatikOran)} · gün başına {o.ortSoru.toFixed(1)} soru, doğru {yuzde(o.dogruOran)}
          </p>
          <p className="mb-2 text-muted-foreground">
            Zaman: {GUNLUK_YERLER.filter((y) => o.yerOran[y]).map((y) => `${GUNLUK_YER_IKON[y]} ${yuzde(o.yerOran[y]!)}`).join(" · ")}
          </p>
          <table className="w-full text-left">
            <thead><tr className="text-muted-foreground"><th>Gün</th><th>Süre</th><th>Uyku</th><th>Yerler</th><th>Soru</th><th>🪙</th><th>⛏️ kat</th></tr></thead>
            <tbody>
              {liste.slice(-14).reverse().map((k, i) => (
                <tr key={i} className="border-t border-black/5">
                  <td>{k.gun}</td>
                  <td>{(k.sn / 60).toFixed(1)} dk</td>
                  <td>{gunlukSaatYazi(k.uykuSaat)}{k.otomatik ? " ⏰" : ""}</td>
                  <td>{GUNLUK_YERLER.filter((y) => k.yer[y]).map((y) => `${GUNLUK_YER_IKON[y]}${Math.round(k.yer[y]!)}`).join(" ")}</td>
                  <td>{k.dogru}/{k.soru}</td>
                  <td>{k.kazanc}</td>
                  <td>{k.enDerin || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1 text-muted-foreground">Yerlerdeki sayılar saniyedir. Bu veri yalnız bu cihazda durur.</p>
        </div>
      )}
    </div>
  );
}

function DenemePencere({ kapat, yedek, onDeneme, onYedekGeri, onYeniOyun, onAyarPaneli }: {
  kapat?: () => void; yedek: string | null; onDeneme: (id: DenemeId) => void; onYedekGeri: () => void; onYeniOyun: () => void;
  onAyarPaneli?: () => void;
}) {
  const [onay, setOnay] = useState(false);
  const [hepsi, setHepsi] = useState(false);
  return (
    <PencereKabugu kapat={kapat} baslik="🧪 Deneme menüsü"
      alt={<div className="flex gap-2">
        <button onClick={onYedekGeri} disabled={!yedek}
          className="flex-1 rounded-2xl bg-white py-2.5 text-sm font-extrabold text-foreground shadow-soft active:scale-95 disabled:opacity-40">
          ↩️ Yedeği geri yükle
          <span className="block text-[11px] font-bold text-muted-foreground">{yedek ?? "yedek yok"}</span>
        </button>
        <button onClick={() => (onay ? onYeniOyun() : setOnay(true))}
          className={cn("flex-1 rounded-2xl py-2.5 text-sm font-extrabold text-white shadow-soft active:scale-95", onay ? "bg-rose-600" : "bg-rose-400")}>
          {onay ? "Emin misin? Sıfırla" : "🆕 Yeni oyun"}
          <span className="block text-[11px] font-bold text-white/80">{onay ? "kayıt yedeklenir" : "1. günden başla"}</span>
        </button>
      </div>}>
      <p className="mb-2 rounded-2xl bg-white/70 px-3 py-2 text-center text-[11px] font-bold text-muted-foreground">
        Deneme gerçek oyunu ETKİLEMEZ: ilk denemeden önce kaydın yedeklenir; üstteki ↩️ düğmesi ya da alttaki "Yedeği geri yükle" seni kaldığın yere döndürür.
        {denemeKisayolAcik() && <> Üstteki 🧪 kısayolu bu cihazda açık. <button data-kisayol-gizle="" onClick={() => { denemeKisayolYaz(false); kapat?.(); }} className="font-extrabold text-violet-700 underline">Kısayolu gizle</button></>}
      </p>
      {/* 🆕 Son güncellemeler: en yeni tur başta; her madde tek dokunuşla o değişikliği kurar. */}
      <div data-guncellemeler className="mb-3 rounded-2xl border-2 border-amber-300 bg-amber-50 p-2.5">
        <h3 className="mb-1.5 text-sm font-extrabold text-amber-900">🆕 Son güncelleme <span className="text-[11px] font-bold text-amber-800/70">{GUNCELLEMELER[0].tarih}</span></h3>
        {GUNCELLEMELER.map((g) => ({ ...g, maddeler: g.maddeler.filter((md) => !md.ayarPaneli || onAyarPaneli) }))
          .filter((g) => g.maddeler.length > 0)
          .slice(0, hepsi ? GUNCELLEMELER.length : GUNCELLEME_GORUNEN).map((g, gi) => (
          <div key={g.tur} className="mb-2">
            <p className="mb-1 text-[12px] font-extrabold leading-tight text-amber-900">{gi === 0 ? "▶ " : ""}{g.tur}. tur · {g.baslik}</p>
            {g.maddeler.map((md, mi) => (
              <button key={`${g.tur}-${mi}`} onClick={() => (md.ayarPaneli ? onAyarPaneli?.() : onDeneme(md.deneme))} data-guncelleme={`${g.tur}:${md.deneme}`}
                className="mb-1.5 block w-full rounded-xl bg-white/90 p-2 text-left shadow-soft active:scale-[0.98]">
                <span className="block text-[13px] font-extrabold leading-tight text-foreground">{md.ad} <span className="text-[11px] font-bold text-emerald-700">· dene ▶</span></span>
                <span className="mt-0.5 block text-[11px] font-bold leading-snug text-muted-foreground">{md.ne}</span>
              </button>
            ))}
          </div>
        ))}
        {GUNCELLEMELER.length > GUNCELLEME_GORUNEN && (
          <button onClick={() => setHepsi((v) => !v)} className="w-full rounded-xl bg-amber-200/70 py-1.5 text-[12px] font-extrabold text-amber-900 active:scale-95">
            {hepsi ? "Yalnız son turları göster" : `Önceki ${GUNCELLEMELER.length - GUNCELLEME_GORUNEN} turu da göster`}
          </button>
        )}
      </div>
      <GunlukTablosu />
      <p className="mb-3 text-[12px] font-bold leading-snug text-muted-foreground">
        Bir senaryoya dokun: oyun o özelliğin eşiğine kurulur ve yeniden açılır. Gerçek kaydın ilk denemeden önce yedeklenir; işin bitince geri yükle.
      </p>
      {denemeBolumleri().map((b) => (
        <div key={b.bolum} className="mb-3">
          <h3 className="mb-1 text-[11px] font-extrabold uppercase tracking-wide text-emerald-800/70">{b.bolum}</h3>
          {b.senaryolar.map((sn) => (
            <button key={sn.id} onClick={() => onDeneme(sn.id)} data-deneme={sn.id}
              className="mb-2 flex w-full items-start gap-3 rounded-2xl bg-white/85 p-2.5 text-left shadow-soft active:scale-[0.98]">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-black/5 text-2xl">{sn.ikon}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-extrabold leading-tight text-foreground">{sn.ad}</span>
                <span className="mt-0.5 block text-[11px] font-bold leading-snug text-muted-foreground">{sn.gor}</span>
              </span>
            </button>
          ))}
        </div>
      ))}
    </PencereKabugu>
  );
}
function MutfakPencere({ d, sev, kapat, onPisir }: { d: CiftlikDurum; sev: number; kapat?: () => void; onPisir: (y: YemekId, sirali: boolean) => void }) {
  const [sec, setSec] = useState<{ y: YemekId; sira: UrunId[]; atilan: UrunId[]; karisik: UrunId[] } | null>(null);
  const dil = getGameLang();
  if (sec) {
    const t = YEMEKLER[sec.y];
    const at = (u: UrunId) => {
      const atilan = [...sec.atilan, u];
      tone(520 + atilan.length * 140, 0.08, "triangle", 0, 0.07);
      if (atilan.length < sec.sira.length) { setSec({ ...sec, atilan }); return; }
      const dogru = atilan.every((x, i) => x === sec.sira[i]);
      setSec(null);
      onPisir(sec.y, dogru);
    };
    return (
      <PencereKabugu kapat={() => setSec(null)} baslik={<>{t.ikon} {adi(t, dil)}</>}>
        <p className="mb-2 text-center text-sm font-extrabold text-orange-700">{t3(M3.sirayaAt, dil)}</p>
        <div className="mb-3 flex justify-center gap-2">
          {sec.sira.map((u, i) => (
            <div key={i} className={cn("flex h-14 w-14 flex-col items-center justify-center rounded-2xl border-4 text-2xl shadow-soft",
              i < sec.atilan.length ? (sec.atilan[i] === u ? "border-emerald-400 bg-emerald-50" : "border-rose-300 bg-rose-50") : i === sec.atilan.length ? "border-amber-400 bg-amber-50" : "border-white bg-white/70")}>
              <span className="text-[10px] font-extrabold text-slate-500">{i + 1}</span>
              <span className={cn(i >= sec.atilan.length && "opacity-35")}>{URUNLER[u].ikon}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {sec.karisik.map((u, i) => {
            const kullanildi = sec.atilan.filter((x) => x === u).length >= sec.karisik.slice(0, i + 1).filter((x) => x === u).length;
            return (
              <button key={i} disabled={kullanildi} onClick={() => at(u)}
                className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-4xl shadow-card active:scale-90 disabled:opacity-25">{URUNLER[u].ikon}</button>
            );
          })}
        </div>
      </PencereKabugu>
    );
  }
  const basla = (y: YemekId) => {
    const sira = Object.entries(YEMEKLER[y].malzeme).flatMap(([u, n]) => Array.from({ length: n ?? 0 }, () => u as UrunId));
    // Tek çeşit malzeme (ör. 3 buğday): sıra yok, doğrudan pişer.
    if (new Set(sira).size < 2) { onPisir(y, false); return; }
    const karisik = [...sira];
    for (let k = 0; k < 8 && karisik.join() === sira.join(); k++) karisik.sort(() => Math.random() - 0.5);
    setSec({ y, sira, atilan: [], karisik });
  };
  return (
    <PencereKabugu kapat={kapat} baslik={t3(M3.mutfak, dil)}>
      {YEMEK_SIRASI.map((y) => {
        const t = YEMEKLER[y];
        const kilit = !tarifBiliniyorMu(d, y);
        return (
          <Satir key={y} ikon={kilit ? "🔒" : t.ikon} soluk={kilit}
            ad={<>{kilit ? <>{adi(t, dil)} <span className="text-xs font-bold text-violet-700">· {dil === "en" ? TARIF_SARTLARI[y].metinEn : TARIF_SARTLARI[y].metin} ({tarifIlerleme(d, y)[0]}/{tarifIlerleme(d, y)[1]})</span></> : adi(t, dil)}
              <div className="mt-1 flex flex-wrap gap-1">
                {Object.entries(t.malzeme).map(([u, n]) => {
                  const el = eldekiAdet(d, u as UrunId), gerek = n ?? 0;
                  return (
                    <span key={u} className={cn("rounded-lg px-1.5 py-0.5 text-xs", el >= gerek ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700")}>
                      {URUNLER[u as UrunId].ikon} {Math.min(el, gerek)}/{gerek}
                    </span>
                  );
                })}
              </div>
              <div className="mt-0.5 text-xs font-bold text-amber-700">🪙 {t.fiyat}{!kilit && d.defter[`yemek:${y}`] === undefined ? t3(M3.yeniTarif, dil) : ""}</div></>}
            sag={kilit ? undefined : tarifUstasiMi(d, y) ? (
              <span className="flex shrink-0 gap-1">
                <Dugme onClick={() => onPisir(y, false)} disabled={!pisirebilirMi(d, y)} renk="bg-amber-500">{t3(M3.hizli, dil)}</Dugme>
                {Object.keys(t.malzeme).length >= 2 && <Dugme onClick={() => basla(y)} disabled={!pisirebilirMi(d, y)} renk="bg-orange-500">{t3(M3.elle, dil)}</Dugme>}
              </span>
            ) : <Dugme onClick={() => basla(y)} disabled={!pisirebilirMi(d, y)} renk="bg-orange-500">{t3(M3.pisir, dil)}</Dugme>} />
        );
      })}
      <p className="mt-1 text-center text-[11px] font-bold text-muted-foreground">{t3(M3.mutfakNot, dil)}</p>
    </PencereKabugu>
  );
}

/** 🏗️ Bina kurulunca tek satırlık bildirim. */
const BINA_KURULDU: Record<BinaTur, { tr: string; en: string }> = { kumes: M3.kumesKuruldu, ahir: M3.ahirKuruldu, agil: M3.agilKuruldu, atAhiri: M3.atAhiriKuruldu };
/** Büyüyen binanın hayvanının İngilizce çoğulu ("Now 8 chickens fit"). */
const HAYVAN_COGUL_EN: Record<HayvanTuru, string> = { tavuk: "chickens", inek: "cows", koyun: "sheep" };
/** Kademe noktaları (●●○): binanın kaçıncı kademede olduğu, okumadan. */
const kademeNokta = (k: number, n: number) => "●".repeat(Math.max(0, k)) + "○".repeat(Math.max(0, n - k));

/** Pencereyi açan satıcı: çiftlik dükkânı ya da köydeki ustalardan biri. */
type Satici = "ciftlik" | "marangoz" | "demirci" | "madenci" | "tohumcu";
/** Her satıcının sekmeleri: çiftlik dükkânında yapı işi ve atölye YOK (köydeki ustalarda). */
const SATICI_SEKMELERI: Record<Satici, Array<[DukkanKategori, string, string]>> = {
  ciftlik: [["tohum", "🌱", "Tohum"], ["fidan", "🌳", "Fidan"], ["hayvan", "🐔", "Hayvan"], ["alet", "🪣", "Alet"], ["gelisim", "🔧", "Gelişim"]],
  // 🔨 "hayvan" sekmesi "Çiftlik işleri": kümes, ahır, ağıl, at ahırı kur / büyüt / taşı / çevir ve çok büyük engeller
  // (24 Kasım 2026: çiftlikteki Marangoz'un bütün işleri köydeki Marangoz'a taşındı).
  marangoz: [["ev", "🏠", "Ev · Mobilya"], ["gelisim", "🌿", "Arazi"], ["hayvan", "🔨", "Çiftlik işleri"]],
  demirci: [["atolye", "⚒️", "Atölye"]],
  madenci: [["atolye", "⛏️", "Atölye"]],
  // 🌱 Köydeki Tohumcu: çiftlik dükkânının tohum ve fidan rafı (aynı fiyat, aynı kural).
  tohumcu: [["tohum", "🌱", "Tohum"], ["fidan", "🌳", "Fidan"]],
};
const DEFTER_GRUPLARI: Array<[(typeof DEFTER)[number]["grup"], string]> = [
  ["urun", "🌾 Ürünler"], ["canli", "🐟 Su canlıları"], ["yemek", "🍳 Yemekler"], ["dost", "🐾 Dostlar"],
];

/** Dükkân satırının sağı: neden alınamadığı ya da Al düğmeleri. */
/** Bedel rozetleri: odun, taş, yıldız ve madenler; eldeki yetiyorsa yeşil, yetmiyorsa kırmızı. */
function BedelRozetleri({ d, b }: { d: CiftlikDurum; b: Bedel | undefined }) {
  return (
    <>
      {bedelGirdileri(b).map(([k, n]) => (
        <span key={k} className={cn("rounded-lg px-1.5 py-0.5 text-xs font-bold", bedelAdet(d, k) >= n ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700")}>{k === "odun" || k === "tas" || k === "yildiz" ? bedelIkon(k) : <MadenResmi m={k} boy={16} />} {Math.min(bedelAdet(d, k), n)}/{n}</span>
      ))}
    </>
  );
}
/**
 * 🐔 Satıcının penceresinde kümes, ahır ve at ahırının eşyaları (kendi başlığında, fiyat odadakiyle aynı). Bina kurulu
 * değilse satır kilitli ("🧑‍🌾 Önce kümes kur"); alınmışsa "✓ Var". Alınan eşya odaya kendiliğinden konur.
 */
function BinaEsyaSatirlari({ d, satici, onAl }: { d: CiftlikDurum; satici: BinaEsyaSatici; onAl: (satici: BinaEsyaSatici, bina: IcBinaTur, id: string) => void }) {
  const dil = getGameLang();
  const satirlar = saticiBinaEsyalari(d, satici);
  if (!satirlar.length) return null;
  const etiket = (metin: string, renk: string) => <span className={cn("shrink-0 text-right text-xs font-extrabold", renk)}>{metin}</span>;
  return (
    <div data-bina-esya-satici={satici}>
      <h3 lang={dil} className="mb-1 mt-2 text-[11px] font-extrabold uppercase tracking-wide text-emerald-800/70">{t3(M3.binaEsyalari, dil)}</h3>
      {satirlar.map(({ bina, t, engel }) => (
        <Satir key={`${bina}:${t.id}`} ikon={t.ikon} soluk={engel === "sahip" || engel === "once" || engel === "yapim"}
          ad={<>{adi(t, dil)}<div className="text-xs font-bold text-amber-700">🪙 {t.fiyat} <span className="text-muted-foreground">· {BINALAR[bina].ikon} {adi(BINALAR[bina], dil)}</span></div></>}
          sag={engel === "sahip" ? etiket(t3(M3.var, dil), "text-emerald-700")
            : engel === "yapim" ? etiket(`🔨 ${binaYapimKalan(d, binaAl(d, bina))}`, "text-orange-600")
            : engel === "once" ? etiket(t3(bina === "kumes" ? M3.onceKumes : bina === "ahir" ? M3.onceAhir : M3.onceAtAhiri, dil), "text-violet-700")
            : engel === "para" ? etiket(t3(S3.eksik(t.fiyat - d.altin), dil), "text-amber-700")
            : <span data-bina-esya-al={`${bina}:${t.id}`}><Dugme onClick={() => onAl(satici, bina, t.id)} disabled={!!engel}>{t3(M3.al, dil)}</Dugme></span>} />
      ))}
    </div>
  );
}
function DukkanSag({ u, d, onAl }: { u: DukkanUrunu; d: CiftlikDurum; onAl: (id: DukkanId, adet: number) => void }) {
  const dil = getGameLang();
  const etiket = (metin: string, renk = "text-muted-foreground") => <span className={cn("shrink-0 text-right text-xs font-extrabold", renk)}>{metin}</span>;
  if (u.engel === "seviye") return etiket(`🔒 ⭐${u.seviye}`, "text-violet-700");
  // ⚠️ Altın yetmezken gri "Al" düğmesi basılınca hiçbir şey söylemiyordu (kullanıcı:
  // "tarlayı büyüt'e bastım, basmadı"). Eksik altın görünür yazılır.
  if (u.engel === "para") return etiket(t3(S3.eksik(u.fiyat - d.altin), dil), "text-amber-700");
  if (u.engel === "maden") return etiket(t3(M3.malzemeEksikTugla, dil), "text-indigo-700");
  if (u.engel === "sahip") return etiket(t3(M3.var, dil), "text-emerald-700");
  if (u.engel === "dolu") return etiket(t3(M3.dolu, dil));
  // 🔨 Hayvanın binası kuruluyor: çekiç ve kalan gün (yazı yok).
  if (u.engel === "yapim") {
    const bt = u.id === "at" ? "atAhiri" : HAYVAN_BINASI[u.id as HayvanTuru];
    return etiket(`🔨 ${binaYapimKalan(d, binaAl(d, bt))}`, "text-orange-600");
  }
  if (u.engel === "mevsim" && u.mevsim !== undefined) return etiket(`${MEVSIMLER[u.mevsim].ikon} ${adi(MEVSIMLER[u.mevsim], dil)}`, "text-pink-700");
  if (u.engel === "once") {
    return etiket(t3(u.id === "kova3" ? M3.onceBuyukKova : u.id === "ev3" ? M3.onceRahatEv : u.id === "tavuk" ? M3.onceKumes : u.id === "inek" ? M3.onceAhir : u.id === "koyun" ? M3.onceAgil : u.id === "at" ? M3.onceAtAhiri : u.id.startsWith("olta") ? M3.onceOlta : M3.onceGenel, dil));
  }
  return (
    <div className="flex shrink-0 gap-1">
      <Dugme onClick={() => onAl(u.id, 1)} disabled={!!u.engel}>{t3(M3.al, dil)}</Dugme>
      {(u.id.startsWith("tohum:") || u.id === "fiskiye") && (
        <Dugme onClick={() => onAl(u.id, 5)} disabled={d.altin < u.fiyat * 5} renk="bg-teal-600">×5</Dugme>
      )}
    </div>
  );
}

/** 📅 Takvim: 4 mevsim × 7 gün; bugün, geçen günler, şenlik günleri, mevsim tohumları. */
function Takvim({ d, kapat }: { d: CiftlikDurum; kapat?: () => void }) {
  const yilUzun = MEVSIM_GUN * 4;
  const yil = Math.floor((d.gun - 1) / yilUzun) + 1;
  const yilBas = (yil - 1) * yilUzun + 1;
  const dil = getGameLang();
  return (
    <PencereKabugu kapat={kapat} baslik={<>{t3(M3.takvim, dil)} <span className="ml-1 text-sm text-muted-foreground">{t3(S3.yilGun(yil, d.gun), dil)}</span></>}>
      <p className="mb-2 text-center text-[11px] font-bold text-muted-foreground">{t3(M3.takvimAciklama, dil)}</p>
      {MEVSIMLER.map((m, mi) => {
        const mev = mi as Mevsim;
        const tohum = EKIN_SIRASI.filter((e) => EKINLER[e].mevsim === mev).map((e) => EKINLER[e].ikon).join(" ");
        return (
          <div key={mi} className={cn("mb-2 rounded-2xl p-2 shadow-soft", mevsimOf(d.gun) === mev ? "bg-white ring-2 ring-emerald-400" : "bg-white/75")}>
            <div className="mb-1 flex items-center justify-between gap-2 text-sm font-extrabold text-foreground">
              <span>{m.ikon} {adi(m, dil)}</span>
              {tohum && <span className="text-xs" title={t3(M3.mevsimTohumlari, dil)}>🌱 {tohum}</span>}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: MEVSIM_GUN }, (_, k) => {
                const gun = yilBas + mi * MEVSIM_GUN + k;
                const bugun = gun === d.gun, gecti = gun < d.gun, senlik = senlikMi(gun);
                const dg = dogumGunuOlan(gun);
                const kucuk = dg ? "🎂" : etkinlikGunuMu(gun) ? ETKINLIKLER[mev].ikon : denizanasiGecesiMi(gun) ? "🪼" : derbiGunuMu(gun) ? "🎣" : tuccarGunuMu(gun) ? "🛒" : "";
                return (
                  <div key={k} className={cn("flex aspect-square items-center justify-center rounded-lg text-xs font-extrabold",
                    bugun ? "bg-amber-400 text-white ring-2 ring-amber-600" : senlik ? "bg-pink-100 text-pink-700" : "bg-black/5 text-foreground",
                    gecti && !bugun && "opacity-45")}>
                    <span className="relative text-base leading-none">{senlik ? SENLIKLER[mev].ikon : gecti ? "✓" : k + 1}
                      {kucuk && !senlik && <span className="absolute -right-2.5 -top-2 text-[10px]">{kucuk}</span>}</span>
                  </div>
                );
              })}
            </div>
            <div className="mt-1 text-[11px] font-bold text-pink-700">{t3(S3.senlikAv(SENLIKLER[mev].ad, SENLIKLER[mev].adEn, SENLIK_AV_SAYI, SENLIK_AV[mev].ikon), dil)}</div>
            <div className="text-[11px] font-bold text-sky-700">
              {ETKINLIKLER[mev].ikon} {adi(ETKINLIKLER[mev], dil)}{t3(S3.tuccarGunleri([...TUCCAR_GUNLERI]), dil)}
              {mev === DENIZANASI_GUNU.mevsim ? t3(S3.denizanasiGun(DENIZANASI_GUNU.gun), dil) : ""}
              {(DERBI_MEVSIMLERI as readonly number[]).includes(mev) ? t3(S3.derbiGun(DERBI_GUNU), dil) : ""}
              {PITIR_IDLERI.filter((id) => DOGUM_GUNLERI[id].mevsim === mev).map((id) => t3(S3.dogumGunuGun(PITIRLER[id].ikon, DOGUM_GUNLERI[id].gun), dil)).join("")}
            </div>
          </div>
        );
      })}
    </PencereKabugu>
  );
}

/** Kol C3: tablo metnini dile göre seç (`_ciftlikMetin3.ts`). */
function t3(x: IkiDil, dil: Lang): string { return dil === "en" ? x.en : x.tr; }
/** Tabla sorusundaki meyvenin İngilizce adı (Türkçesi `meyveAdi`). */
function meyveAdiEn(m: MeyveSablonu): string { return m === "elma" ? "apple" : MEYVELER[m].adEn.toLowerCase(); }

// Kendi animasyonları (oyun hissi): uçan "+1", kartların süzülmesi, yanlışta sallanma.
const CSS = `
/* 📱 YATAY TELEFON (web): tarayıcı çubuklarından sonra yükseklik ~300 px kalıyor; dikeye göre
   boyutlanmış düğmeler ekranın yarısını kaplayıp birbirine biniyordu (Honor 9X, ekran görüntüsü). */
@media (max-height: 460px) { .ciftlik-hud { zoom: .66; } }
/* 📏 YÜKSEKLİK GÖRÜNEN ALANDAN: \`fixed inset-0\` telefon tarayıcısında adres çubuğunun ARKASINDA kalan
   alanı da sayabiliyor — Honor 9X'te yatayda alt düğmeler (joystick, el, tepsi) hiç görünmüyordu,
   dikeyde alttan kesiliyordu (kullanıcının iki ekran görüntüsü). Önce 100dvh, üstüne ölçülen değer. */
.ciftlik-kok { height: 100vh; height: 100dvh; height: var(--ciftlik-h, 100dvh); }
@keyframes ciftlik-yuksel { 0% { transform: translate(-50%, -20%) scale(.6); opacity: 0 } 15% { transform: translate(-50%, -60%) scale(1.15); opacity: 1 } 100% { transform: translate(-50%, -260%) scale(1); opacity: 0 } }
.ciftlik-ucan { animation: ciftlik-yuksel 1.05s ease-out forwards; }
@keyframes ciftlik-gir { 0% { transform: translateY(24px) scale(.94); opacity: 0 } 100% { transform: none; opacity: 1 } }
.ciftlik-kart { animation: ciftlik-gir .28s cubic-bezier(.2,1.4,.4,1) both; }
.ciftlik-bildirim { animation: ciftlik-gir .3s cubic-bezier(.2,1.4,.4,1) both; }
@keyframes ciftlik-sik { 0% { transform: translateY(-60px) scale(.3) rotate(-12deg); opacity: 0 } 70% { transform: translateY(4px) scale(1.06) rotate(2deg); opacity: 1 } 100% { transform: none; opacity: 1 } }
.ciftlik-sik { animation: ciftlik-sik .38s cubic-bezier(.2,1.2,.4,1) both; }
@keyframes ciftlik-dinle-zipla { 0%,100% { transform: none } 35% { transform: scale(1.18) } 70% { transform: scale(.95) } }
.ciftlik-dinle-zipla { animation: ciftlik-dinle-zipla .45s ease-out; }
@keyframes ciftlik-ipucu { 0%,70%,100% { transform: rotate(0) scale(1) } 75% { transform: rotate(-14deg) scale(1.12) } 82% { transform: rotate(12deg) scale(1.12) } 89% { transform: rotate(-8deg) scale(1.06) } 95% { transform: rotate(4deg) scale(1) } }
.ciftlik-ipucu { animation: ciftlik-ipucu 1.6s ease-in-out infinite; }
@keyframes ciftlik-salla { 0%,100% { transform: translateX(0) } 25% { transform: translateX(-7px) } 75% { transform: translateX(7px) } }
.ciftlik-salla { animation: ciftlik-salla .32s ease-in-out 2; }
@keyframes ciftlik-pirilti { 0%,100% { filter: drop-shadow(0 0 2px #ffd84a) } 50% { filter: drop-shadow(0 0 7px #ffb300) } }
.ciftlik-altin { animation: ciftlik-pirilti 1.2s ease-in-out infinite; }
@keyframes ciftlik-cek { 0%,100% { transform: scale(1) } 50% { transform: scale(1.12) } }
.ciftlik-cek { animation: ciftlik-cek .32s ease-in-out infinite; }
/* Ödül uçuşu: kazanıldığı yerde büyüyüp zıplar, sonra HUD'daki yerine (--dx, --dy) uçar. */
@keyframes ciftlik-ibre { from { left: 0% } to { left: 100% } }
/* ⚠️ "Hareketi azalt" için yavaşlatılmaz: ibrenin hızı oyunun kuralıdır (ibre()), görüntü
   onunla aynı olmazsa çocuk yeşilde basar ama hesap kırmızı der. */
.ciftlik-ibre { animation: ciftlik-ibre linear infinite alternate; }
@keyframes ciftlik-odul { 0% { transform: translate(-50%,-50%) scale(.2); opacity: 0 } 16% { transform: translate(-50%,-125%) scale(1.35); opacity: 1 } 34% { transform: translate(-50%,-115%) scale(1.15); opacity: 1 } 100% { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(.55); opacity: .85 } }
.ciftlik-odul { animation: ciftlik-odul .9s cubic-bezier(.45,0,.75,1) both; filter: drop-shadow(0 2px 2px rgba(0,0,0,.35)); }
@keyframes ciftlik-el { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-14px) } }
.ciftlik-el { animation: ciftlik-el .9s ease-in-out infinite; }
.ciftlik-bolge { transition: background-color .12s, box-shadow .12s; }
.ciftlik-bolge[data-icerde="1"] { background: rgba(74,222,128,.88); box-shadow: 0 0 18px rgba(134,239,172,.95); }
@keyframes ciftlik-sallan { 0%,100% { transform: rotate(0) } 25% { transform: rotate(-11deg) scale(1.06) } 75% { transform: rotate(11deg) scale(1.06) } }
.ciftlik-sallan { animation: ciftlik-sallan .8s ease-in-out infinite; display: inline-block; }
@keyframes ciftlik-yuz { 0% { left: -25% } 100% { left: 105% } }
.ciftlik-yuz { animation: ciftlik-yuz 5s linear infinite; }
/* 💥 Taşçık çarpması: kalp kutusu sallanır, giden kalp küçülerek söner, ekran kenarı bir kez yumuşakça kızarır. */
@keyframes ciftlik-kalp-salla { 0%,100% { transform: translateX(0) rotate(0) } 20% { transform: translateX(-6px) rotate(-4deg) } 45% { transform: translateX(5px) rotate(3deg) } 70% { transform: translateX(-3px) rotate(-1deg) } }
.ciftlik-kalp-salla { animation: ciftlik-kalp-salla ${CARPMA_HUD.sallaSn}s ease-out; }
@keyframes ciftlik-kalp-git { 0% { transform: scale(1); opacity: 1 } 30% { transform: scale(1.35); opacity: 1 } 100% { transform: scale(0); opacity: 0 } }
.ciftlik-kalp-git { animation: ciftlik-kalp-git ${CARPMA_HUD.gidenSn}s ease-in forwards; }
@keyframes ciftlik-kenar-parla { 0% { opacity: 0 } 30% { opacity: 1 } 100% { opacity: 0 } }
.ciftlik-kenar-parla { box-shadow: inset 0 0 56px 18px rgba(255, 92, 92, .5); opacity: 0; animation: ciftlik-kenar-parla ${CARPMA_HUD.kenarSn}s ease-out forwards; }
@media (prefers-reduced-motion: reduce) { .ciftlik-ucan, .ciftlik-kart, .ciftlik-sik, .ciftlik-salla, .ciftlik-bildirim, .ciftlik-altin, .ciftlik-cek, .ciftlik-odul, .ciftlik-el, .ciftlik-sallan, .ciftlik-dinle-zipla, .ciftlik-ipucu, .ciftlik-kalp-salla, .ciftlik-kalp-git { animation-duration: .01s; } }
`;
