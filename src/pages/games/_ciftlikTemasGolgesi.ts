// 🌑 TEMAS GÖLGESİ YÜKSEKLİĞİ — hayvanın, Pıtırcığın, köylünün, çocuğun altındaki yumuşak gölge lekesi.
//
// Kullanıcı (24 Kasım 2026): *"Tavuklar yürürken altlarındaki gölge yanıp sönüyor gibi; diğer hayvanlarda da olabilir."*
// NEDEN: gölge yerden 0.02 yukarıdaydı; binaların önündeki çiğnenmiş toprak (`hayvan_yolu`) ve patika da TAM 0.02'de,
// sürülü tarla 0.03'te çizilir. Aynı yükseklikteki iki yüz derinlik sınamasında kare kare yer değiştirir (z-fighting):
// tavuk kümesinin önünde yürürken gölge bir görünür bir kaybolur; tarlada (0.03) gölge toprağın ALTINDA kalır.
// ÇÖZÜM: gölge her yer yüzünün (çimen 0, şerit 0.02, tarla 0.03) açıkça ÜSTÜNDE sabit bir yükseklikte durur
// (`TEMAS_GOLGE_Y`), zıplayan ya da büyütülmüş karakterde de dünyada aynı yükseklikte kalır (`temasGolgeY`), ve
// malzemesi derinlikte bir tık öne çekilir (`polygonOffset`): uzakta (derinlik duyarlılığı azken) de titremez.
// Saf kurallar + tek malzeme ayarı; bekçi `ciftlikGolgeAsansor.test.ts`.
import type * as THREE from "three";

/** Çiğnenmiş toprak (`hayvan_yolu`) ve patika yüzü (yerin üstü). */
export const SERIT_Y = 0.02;
/** Sürülü tarla yüzü (ekin, fıskiye bunun üstünde). */
export const TARLA_Y = 0.03;
/** Temas gölgesinin dünyadaki yüksekliği: en yüksek yer yüzünden en az 0.02 yukarıda. */
export const TEMAS_GOLGE_Y = 0.05;
/** Yer yüzleriyle gölge arasında bırakılan en az pay (derinlik titremesi olmasın). */
export const GOLGE_PAY = 0.015;

/**
 * Karakter grubunun İÇİNDEKİ gölgenin yerel y'si: grup `hop` kadar havadaysa ve `olcek` ile büyütülmüşse gölge yine
 * dünyada `TEMAS_GOLGE_Y`'de (yerde) kalır.
 */
export const temasGolgeY = (hop = 0, olcek = 1) => (TEMAS_GOLGE_Y - hop) / (olcek || 1);

/** Gölge malzemesi: saydam, derinliğe yazmaz, derinlikte bir tık öne çekilir (yer yüzüyle titreşmez). */
export function temasGolgeMalzemesi(m: THREE.Material) {
  m.transparent = true;
  m.depthWrite = false;
  m.polygonOffset = true;
  m.polygonOffsetFactor = -1;
  m.polygonOffsetUnits = -4;
  return m;
}

// ---- 💬 baş üstü işareti (Pıtırcığın "!" balonu, hayvanın kalbi ve ürünü, konuşma balonu) ----------------------------
/*
 * Kullanıcı (24 Kasım 2026): *"Bulutçuk var ya, kafasındaki ünlem işareti zıplarken, yürürken içine girip çıkıyor."*
 * NEDEN: balon sabit yükseklikteydi (`ZEMIN_Y + boy + 0.45`): Pıtırcığın zıplaması (≈ 0.5), süzülmesi (≈ 0.5), adım
 * hoplaması ve 1.35 büyütmesi hesaba girmiyordu; Pofu'nun tepesi zıplarken balonun içine giriyordu.
 * ÇÖZÜM: işaret karakterin O ANKİ en yüksek noktasına göre konur: grubun y'si (zıplama, süzülme dahil) + modelin tepesi
 * (`tepe`: modelin dinlenirkenki en yüksek noktası, en az `boy`) × gövdenin y ölçeği (jöle uzaması) + gövdenin kalkışı
 * (adım hoplaması), hepsi grubun ölçeğiyle; üstüne `ust` (tepe ile işaretin ORTASI arası). Hafif salınım yalnız YUKARI.
 * Bekçi: `ciftlikBaloncuk.test.ts`.
 */
/** İşaretin ALT kenarı ile karakterin tepesi arasında en az bu kadar boşluk (blok). */
export const BAS_ISARET_PAY = 0.12;
export interface BasUstu {
  /** Grubun dünya y'si (zıplama/süzülme dahil). */
  tabanY: number;
  /** Modelin dinlenirkenki en yüksek noktası (grubun yerel biriminde). */
  tepe: number;
  /** Grubun y ölçeği. */
  olcek?: number;
  /** Gövdenin grup içindeki kalkışı (adım hoplaması) ve y ölçeği (jöle). */
  govdeY?: number;
  govdeOlcek?: number;
  /** Tepeden işaretin ORTASINA uzaklık (dünya blok): en az `BAS_ISARET_PAY` + işaretin yarı boyu. */
  ust: number;
  /** Yalnız yukarı salınım (≥ 0). */
  salinim?: number;
}
/** Karakterin o anki en yüksek noktası (dünya y). */
export const karakterTepeY = (b: Omit<BasUstu, "ust" | "salinim">) =>
  b.tabanY + (b.tepe * Math.max(1, b.govdeOlcek ?? 1) + Math.max(0, b.govdeY ?? 0)) * (b.olcek ?? 1);
/** Baş üstü işaretinin ORTASININ dünya y'si: hep karakterin tepesinin üstünde. */
export const basUstuY = (b: BasUstu) => karakterTepeY(b) + b.ust + Math.max(0, b.salinim ?? 0);
/** "!" balonu (0.6 boy): tepe ile ortası arası (alt kenarı tepeden `BAS_ISARET_PAY` yukarıda). */
export const BALON_UST = BAS_ISARET_PAY + 0.3;
