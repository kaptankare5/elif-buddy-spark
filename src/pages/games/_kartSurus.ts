// 🏎️ KELİME YARIŞI — SÜRÜŞ MODELİ (Kasım 2026, "kontrol hissi" turu).
//
// Kullanıcı: *"Görseller iyi olmuş ama yarış, araba kontrol hiç iyi
// hissettirmiyor. Mario Kart World videolarına bakıp esinlenebilirsin."*
// Araştırma ve gerekçe: `docs/yaris-tasarim.md` → "Sürüş hissi".
//
// ⚠️ ESKİ MODEL ARABA DEĞİL, HAVADA KAYAN BİR KUTUYDU. Parmak hedef bir yanal
// konum (u) veriyordu ve araç oraya SABİT hızla (22.5 birim/sn) YANA
// kayıyordu: hareket başlarken ve biterken ivme yoktu, burun hep pistin
// teğetine bakıyordu, virajı pist kendisi alıyordu. Gözün "araba" diye
// okuduğu üç şeyin üçü de eksikti:
//  1. YÖN — araba gitmek istediği yere ÖNCE DÖNER, sonra oraya gider.
//  2. ATALET — dönüş de yanal hareket de yumuşak başlar, yumuşak biter.
//  3. VİRAJ — Mario Kart'ta viraj ödüldür (drift → kıvılcım → mini turbo);
//     bizde viraj yalnız CEZAYDI (hız sınırı arabayı kendiliğinden yavaşlatıyordu).
//
// YENİ MODEL — hepsi bu dosyada, oyun ve bekçi (`kartSurus.test.ts`) AYNI
// işlevleri çağırır:
//  · Parmak hâlâ HEDEF ŞERİDİ verir (3-5 yaş için doğru kontrol; Mario Kart
//    Tour'un "Smart Steering"ı ve MKW'nin "yoldan düşmezsin" yardımıyla aynı
//    ruh). Ama araç oraya "takip noktası" (pure pursuit) ile SÜRÜLÜR: hedefe
//    doğru bir YÖN açısı (ψ) seçilir, ψ yay + dönme hızı tavanıyla değişir,
//    yanal hız = v·sin ψ. Araç döner, gider, düzelir — kaymaz.
//  · Hız üstel yaklaşır: kalkışta güçlü çeker, tavana yaklaşınca yumuşar.
//  · Virajda KENDİLİĞİNDEN drift (MK8D/Tour'un "auto drift"ı; MKW onu
//    kaldırdı ama orada çocuk tuşa basabiliyor, bizim çocuğumuz okuma bile
//    bilmiyor). Kıvılcım MAVİ → TURUNCU → MOR, bırakınca mini turbo.
//    Beceri payı Mario Kart'taki gibi "virajın İÇİNE yönel": içeride duran
//    ya da içe dönen kart 1.8 kat hızlı şarj olur (MK8: 5 birim/kare vs 2).
import type { PistOrnek } from "./_kartPist";

export const SURUS = {
  // ── hız ──
  /** Hızlanma: dv/dt = max(EN_AZ, K·(sınır − v)). Kalkışta ~40 b/sn², tavanda 6. */
  GAZ_K: 1.35,
  GAZ_EN_AZ: 6,
  /** Yavaşlama (sınır düşünce): dv/dt = −max(EN_AZ, K·(v − sınır)). */
  FREN_K: 2.4,
  FREN_EN_AZ: 9,

  // ── direksiyon ──
  /** En büyük yön açısı, pistin teğetine göre (rad ≈ 35°). */
  PSI_MAX: 0.62,
  /** Yön yayı (1/sn): ψ hedefe bu sertlikle yaklaşır. */
  YON_YAY: 12,
  /** Dönme hızı tavanı (rad/sn) — direksiyonun kendisi. */
  YON_HIZ: 3.6,
  /** Takip noktası: hızın bu kadar saniyelik yolu ileride (en az TAKIP_EN_AZ birim). */
  TAKIP_SN: 0.32,
  TAKIP_EN_AZ: 7,
  /**
   * Yanal hareket için en düşük "etkin hız". Çamurda (9 b/sn) gerçek hızla
   * sürülseydi çocuk şerit DEĞİŞTİREMEZDİ — yanlış cevabın cezası yavaşlık,
   * kontrolü kaybetmek değil.
   */
  YANAL_V_EN_AZ: 13,
  /** Klavyede (PC) tuş basılıyken hedef yön, PSI_MAX'ın bu kesri. */
  KLAVYE_PSI: 0.8,

  // ── viraj ──
  /** Viraj hız sınırı √(a/κ)'nın oyuncu payı — drift YOKKEN. */
  VIRAJ_PAY: 1.25,
  /** Drift VARKEN: Mario Kart'ın "drift virajı hız kaybetmeden daraltır"ı. */
  VIRAJ_PAY_KAYMA: 1.45,

  // ── drift (kayma) ──
  /** Bu hızın altında drift başlamaz (kalkış, çamur). */
  KAYMA_HIZ: 20,
  /** Başlama eşiği: ilerideki eğrilik (1/birim) — R ≈ 180 birim. */
  KAYMA_GIR: 0.0055,
  /** Bitiş eşiği (histerezis): burası da ilerisi de bunun altına inince. */
  KAYMA_CIK: 0.0032,
  /** Virajı önceden sezmek: hızın bu kadar saniyelik yolu ileriye bakılır. */
  KAYMA_BAKIS_SN: 0.33,
  /** Drift en az bu kadar sürmeden "viraj bitti" sayılmaz (sn). */
  KAYMA_EN_KISA: 0.3,
  /**
   * Drift bittikten sonra yenisi bu kadar (sn) başlamaz — Mario Kart'ta da
   * yeni drift yeni bir "hop" ister. ⚠️ Ölçüldü: bekleme yokken, dışa sert
   * yönelip driftini bitiren kart AYNI virajda her karede yeniden drifte
   * girip çıkıyordu (1. pistte 0.12 sn'de 12 kez "hop").
   */
  KAYMA_BEKLE: 0.45,
  /** Dışa bu kadar yönelmiş (ψ·yön < −PSI_MAX·KESİR) kart drifte BAŞLAMAZ. */
  KAYMA_DIS_KESIR: 0.3,
  /** İçe yönelen/içeride duran kartın ek şarj hızı (1 + SARJ_IC·iç). */
  SARJ_IC: 0.8,
  /**
   * Kademe eşikleri (taban şarj hızında SANİYE). Mario Kart 8 (Wii U, 60 kare):
   * mini turbo 270 birim = içe yönelince 54 kare (0.9 sn), süper 570 = 1.9 sn.
   * Bizde ortadan giden kart 0.6 · 1.8 · 4.4 sn'de, virajın içine yönelen
   * 0.33 · 1.0 · 2.4 sn'de kademe atlar. Driftler tam hızda çoğunlukla
   * 2-5 sn (8 pist, `kartSurus.test.ts`): ortadan giden turuncuya, içeriden
   * giden mora varır.
   * ⚠️ İlk ayar (0.8 · 1.7 · 2.8, iç payı 1.4) ölçüldü: 7 driftin 5'i MOR
   * bitti — en büyük kademe sıradanlaşınca renk hiçbir şey söylemiyor.
   * Mor, iyi çizginin ödülü olmalı.
   */
  KADEME_SARJ: [0.6, 1.8, 4.4] as const,
  /**
   * Mora varan drift bu kadar (şarj birimi ≈ sn) daha sürünce KENDİLİĞİNDEN
   * bırakılır. ⚠️ Zincir virajlarda drift 10-15 sn sürüyordu (Çöl 14.9 sn):
   * çocuk 11 sn mor kıvılcım izleyip itişi bekliyordu. Mario Kart'ta mordan
   * sonra beklemek bir şey katmaz; usta oyuncu bırakıp yeniden drift atar
   * ("drift zinciri") — bizde bunu oyun yapar.
   */
  MOR_TUT: 0.8,
  /**
   * Mini turbo: süre (sn) ve hız çarpanı (BASE_MAX × kat). Süreler Nintendo'nun
   * MK8D eğitim videosundan (0.62 · 1.67 · 2.63 sn) KISALTILDI: kademe başına
   * daha sık ama kısa itiş. ⚠️ En büyüğü bile TURBO_MAX'ın (46) altında —
   * doğru kapının turbosu ÖĞRENMENİN ödülü, en büyük itiş o kalmalı; ayrıca
   * zıplama boyu kuralı (`ZIPLA_UCUS`) TURBO_MAX'a göre ölçülü.
   */
  MT: [
    { sure: 0.7, kat: 1.15 },
    { sure: 1.15, kat: 1.24 },
    { sure: 1.6, kat: 1.33 },
  ] as const,
  /** Drift görünüşü: gövde virajın İÇİNE bu kadar döner (rad) + iç çizgi payı. */
  KAYMA_ACI: 0.36,
  KAYMA_ACI_IC: 0.14,
} as const;

/** Hız bir kare: sınıra üstel yaklaşır (kalkış güçlü, tavan yumuşak). */
export function hizAdimi(v: number, sinir: number, dt: number): number {
  if (v < sinir) return Math.min(sinir, v + Math.max(SURUS.GAZ_EN_AZ, SURUS.GAZ_K * (sinir - v)) * dt);
  return Math.max(sinir, v - Math.max(SURUS.FREN_EN_AZ, SURUS.FREN_K * (v - sinir)) * dt);
}

/**
 * Hedef yön açısı (takip noktası). Araç, hedef şeridin `takip` birim
 * ilerisindeki noktaya bakar: uzaktaysa keskin döner, yaklaştıkça düzelir.
 * @param tembel botlar için takip mesafesi çarpanı (≥ 1 → daha yumuşak)
 */
export function yonHedefi(u: number, hedefU: number, vEtkin: number, tembel = 1): number {
  const takip = Math.max(SURUS.TAKIP_EN_AZ, vEtkin * SURUS.TAKIP_SN) * tembel;
  const psi = Math.atan2(hedefU - u, takip);
  return Math.max(-SURUS.PSI_MAX, Math.min(SURUS.PSI_MAX, psi));
}

/** Yön bir kare: yay ile hedefe, dönme hızı tavanını aşmadan. */
export function yonAdimi(yon: number, hedef: number, dt: number): number {
  const ist = (hedef - yon) * Math.min(1, SURUS.YON_YAY * dt);
  const tavan = SURUS.YON_HIZ * dt;
  return yon + Math.max(-tavan, Math.min(tavan, ist));
}

/** Yanal hız (birim/sn): etkin hız × sin ψ. */
export function yanalHiz(v: number, yon: number): number {
  return Math.max(v, SURUS.YANAL_V_EN_AZ) * Math.sin(yon);
}

/** Şarj → kademe (0 = henüz kıvılcım yok, 1 mavi, 2 turuncu, 3 mor). */
export function kaymaKademesi(sarj: number): 0 | 1 | 2 | 3 {
  const [a, b, c] = SURUS.KADEME_SARJ;
  return sarj >= c ? 3 : sarj >= b ? 2 : sarj >= a ? 1 : 0;
}

/**
 * Virajın İÇİ ne kadar (0..1): iç yarıda durmak YA DA içe doğru yönelmek.
 * `kayma` virajın yönü (+1 = sağa dönüş, u'nun pozitif yanı).
 */
export function icCizgi(u: number, yon: number, kayma: number, yolYari: number): number {
  const konum = (u * kayma) / (yolYari * 0.55);
  // İçe yönelmek GEÇİCİDİR (araç oraya varınca düzelir), içeride durmak
  // kalıcı: yönelme en çok %60 sayılır. ⚠️ Tam sayılınca rastgele şerit
  // değiştiren pilot bile her virajı mor bitiriyordu (`kartSurus.cjs`).
  const yonelme = 0.6 * Math.max(0, Math.min(1, (yon * kayma) / (SURUS.PSI_MAX * 0.6)));
  return Math.max(0, Math.min(1, Math.max(konum, yonelme)));
}

/** Bir kare şarj artışı. */
export function sarjArtisi(ic: number, dt: number): number {
  return dt * (1 + SURUS.SARJ_IC * Math.max(0, Math.min(1, ic)));
}

/**
 * İŞARETLİ eğrilik (1/birim): + = SAĞA dönüş (u'nun pozitif yanı), − = sola.
 * `curvature` (pistOrnekle) yalnız büyüklüğü verir; drift virajın YÖNÜNÜ ister.
 * ⚠️ İşaret `worldAt`taki kuraldan: u pozitif = teğet × YUKARI. Teğet t0'dan
 * t1'e sağa dönüyorsa t1'in (t0 × YUKARI) = (−t0.z, 0, t0.x) bileşeni pozitif.
 */
export function isaretliEgrilik(o: PistOrnek): Float32Array {
  const n = o.curvature.length;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t0 = o.tangents[i], t1 = o.tangents[(i + 8) % n];
    const d = t0.x * t1.z - t0.z * t1.x;
    out[i] = (d >= 0 ? 1 : -1) * o.curvature[i];
  }
  return out;
}

/**
 * Drift başlamalı mı? Yerde, yeterince hızlı, ileride yeterince sert viraj,
 * son driftin üstünden bekleme geçmiş ve kart virajın DIŞINA dönük değil.
 */
export function kaymaBaslar(o: { uygun: boolean; kOn: number; yon: number; bekle: number }): -1 | 0 | 1 {
  if (!o.uygun || o.bekle > 0 || Math.abs(o.kOn) < SURUS.KAYMA_GIR) return 0;
  const yonu = o.kOn > 0 ? 1 : -1;
  if (o.yon * yonu < -SURUS.PSI_MAX * SURUS.KAYMA_DIS_KESIR) return 0;
  return yonu;
}

/**
 * Drift bitmeli mi? Şartlar bozuldu (çim, çamur, muz, yavaşladı) · mor
 * kademede yeterince durdu · viraj bitti (burası da ilerisi de çıkış
 * eşiğinin altında) · viraj YÖN değiştirdi (S) · çocuk virajın DIŞINA sert
 * yöneldi (Mario Kart'ta tuşu bırakmak).
 */
export function kaymaBiter(o: {
  uygun: boolean; kayma: number; sure: number; kBur: number; kOn: number; yon: number;
  /** Birikmiş şarj — mordan sonra MOR_TUT kadar daha sürünce bırakılır. */
  sarj: number;
}): boolean {
  if (!o.uygun) return true;
  if (o.sarj >= SURUS.KADEME_SARJ[2] + SURUS.MOR_TUT) return true;
  if (o.kOn * o.kayma < -SURUS.KAYMA_GIR) return true;
  if (o.yon * o.kayma < -SURUS.PSI_MAX * 0.55) return true;
  return o.sure > SURUS.KAYMA_EN_KISA
    && Math.abs(o.kBur) < SURUS.KAYMA_CIK && Math.abs(o.kOn) < SURUS.KAYMA_CIK;
}
