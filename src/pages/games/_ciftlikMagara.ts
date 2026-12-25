// ⛏️ Kelime Çiftliği — KRİSTAL MAĞARASI (saf kurallar; React/three yok).
//
// Kullanıcı (Kasım 2026): *"yapacak bir şey olmadığından sürekli uyuyorum."*
// Stardew'de "her gün gidilecek yer" madendir. Bu, onun çocuk sürümü:
// Kat kat inilir, taş kırılır, kristal ve cevher toplanır; cevher ve kristal Atölye'de aletlere ve
// hediyelere döner. ⚠️ Bu başlık bir dönem "SAVAŞ YOK, CAN YOK, ENERJİ YOK" diyordu; ÜÇÜ DE ESKİDİ:
// her vuruş enerji ister (`_ciftlikEnerji.ts`), 2. kattan itibaren taşçıklar gezer ve kalp vardır
// (`_ciftlikZipla.ts`). Bugünkü durum: docs/ciftlik-mevcut-durum.md §2.9; yeniden kurma planı:
// docs/ciftlik-ana-plan.md §9.1 (ürünler satılmıyor, maden XP vermiyor — bilinen kusur).
//
// Kat, dünyanın uzağında (evin odası gibi) duran 40×32'lik bir ızgara; içinde parçalardan kurulmuş
// doğal biçimli bir mağara (`docs/ciftlik-buyuk-maden-plan.md`). Kat GÜNÜN TOHUMUYLA üretilir: aynı gün
// aynı kat aynı görünür (çocuk çıkıp girince yer değişmesin), ertesi gün yenisi. Kırılan hücreler kat
// değişene ya da gün dönene kadar kayıtta durur.
import { tohumluRastgele } from "./_ciftlikHarita";
import type { CiftlikDurum } from "./_ciftlikMantik";
import type { Bedel, BedelId } from "./_ciftlikKaynak";

/**
 * Kullanıcı (21 Kasım 2026): *"5 kat büyüsün ama her adımda taş olmasın, etrafta dolaşabilelim."*
 * Izgara her katta AYNI boyda (indisler kayıtta durur); katın ayak izi ızgaranın içinde değişir.
 */
const MAGARA_GEN = 40, MAGARA_DER = 32;
export const MAGARA = {
  /** Dünyada katın köşesi — evin odasından (200,200) ayrı, sisin dışında (Yayla 400'de başlar). */
  x0: 300, z0: 200,
  gen: MAGARA_GEN, der: MAGARA_DER,
  /** Giriş (alt kenarın ortası): buradan girilir, eşiği geçen yukarı çıkar. */
  giris: { x: MAGARA_GEN >> 1, z: MAGARA_DER - 1 },
};
/**
 * ⚖️ DENGELEME (Kasım 2026, `docs/ciftlik-dengeleme.md`): 30 → 50 kat, ÜÇ BÖLGE. Stardew'in
 * madeni 120 kat / 3 bölge (bakır 1-39 · demir 40-79 · altın 80-119), Sun Haven 50, Coral Island
 * 4 × 40, Fae Farm 3 × 25; ortak ders: her 5 katta kalıcı durak + her 10 katta hazine. Bizde
 * bölgeler örtüşür (çocuk cevher için tek bölgeye kilitlenmesin) ve taş derinlikle sertleşir
 * (Stardew: kaya canı 1/3/4) — asansör böylece işe yarar: bakır sığda, altın dipte.
 */
export const MAGARA_KAT = 50;
/**
 * 🕳️ DİPSİZ KUYU (`docs/ciftlik-ana-plan.md` §9.1, "ikinci maden"): Kristal Kalbi bulununca 50. katta
 * aşağı inen bir merdiven açılır. 51. kattan sonrası aynı madenin devamıdır ama bitmez gibidir
 * (`KUYU_SON`): taşlar her katta biraz daha sertleşir, dinlenme ve sandık katları sürer, arenalar sürer.
 * Uzun oyunun madeni: kristal kazma ve gücü en çok burada işe yarar.
 */
export const KUYU_SON = 200;
export const kuyudaMi = (kat: number) => kat > MAGARA_KAT;
export interface MagaraBolge { ad: string; adEn: string; ikon: string; ilk: number; son: number; tasVurus: number }
export const MAGARA_BOLGELERI: MagaraBolge[] = [
  { ad: "Mavi Mağara", adEn: "Blue Cave", ikon: "🔷", ilk: 1, son: 14, tasVurus: 2 },
  { ad: "Gümüş Damar", adEn: "Silver Vein", ikon: "⚪", ilk: 15, son: 29, tasVurus: 3 },
  { ad: "Altın Derinlik", adEn: "Golden Depths", ikon: "🟡", ilk: 30, son: 50, tasVurus: 4 },
  { ad: "Dipsiz Kuyu", adEn: "Deep Well", ikon: "🕳️", ilk: 51, son: 200, tasVurus: 5 },
];
export const bolgeOf = (kat: number) => MAGARA_BOLGELERI.find((b) => kat >= b.ilk && kat <= b.son) ?? MAGARA_BOLGELERI[MAGARA_BOLGELERI.length - 1];
/** Her 10 katta bir hazine sandığı (Stardew'in 10'ar katlık sandıkları) — bir kez açılır. */
export const SANDIK_ARALIK = 10;
export const sandikKatiMi = (kat: number) => kat % SANDIK_ARALIK === 0 && kat !== MAGARA_KAT && kat <= KUYU_SON;
export const SANDIK_ODUL = (kat: number) => ({ altin: 60 + kat * 8, maden: (kat >= 30 ? ["beyaz", "sari", "altin"] : kat >= 20 ? ["sari", "pembe", "gumus"] : ["mavi", "pembe", "bakir"]) as MadenId[] });
// ⛏️ Maden BAŞTAN açık (kullanıcı, 9 Aralık 2026: "madenlerdeki 3 level şartını kaldır"). 1 = seviye şartı yok.
export const MAGARA_SEVIYE = 1;
/** Her 5 katta bir dinlenme katı: kristal çeşme (günde bir kristal hediye). */
export const DINLENME_ARALIK = 5;
/**
 * 🛗 ASANSÖR (kullanıcı: *"madene 5-10 katta bir asansör koy, o bölümü geçtiysek"* — Stardew'in
 * madeninde her 5 katta bir durak). Asansör HÜCREDİR (çeşme gibi): üstüne basılmaz, önünde durup düğmeye basılır.
 * 24 Kasım 2026 (kullanıcı, önce): *"Katlar 3'ün katları olsun. 3'ün katı olan kata gelemediyse en baştan başlasın."*
 * 24 Kasım 2026 (kullanıcı, sonra, 12. katta asansörün önünde): *"Asansör 5 katta bir olsun; zaten 5 katta bir çeşme
 * var, asansör çeşmede olur."* → Durak = 1. kat (kuyu ağzı) + ULAŞILMIŞ her 5'in katı (5, 10, 15 … `KUYU_SON`a dek).
 * "Kaldığın kat" seçeneği YOK: 17'de bırakan en çok 15'ten başlar. Madenin içinde asansör yalnız 5'in katı katlarda
 * (`asansorKatiMi`: çeşmeli dinlenme katları ve 50. kat, Kristal Kalbi), ÇEŞMENİN (50'de Kalbin) YANINDA
 * (`CESME_ASANSOR_YERI`). Ön salondaki asansör yerinde kalır (`ASANSOR_YERI`). Eski kayıtlar `enDerin`den türer.
 */
export const ASANSOR_ARALIK = 5;
/** Bu katın içinde asansör var mı (5'in katları: çeşmeli dinlenme katları ve 50. kat). */
export const asansorKatiMi = (kat: number) => kat >= ASANSOR_ARALIK && kat % ASANSOR_ARALIK === 0 && kat <= KUYU_SON;
/**
 * Özel katların (dinlenme, Kristal Kalbi) 12×10'luk yerleşimi büyük ızgaranın içinde girişin hemen
 * önüne oturur: yerleşimin (6, 9) hücresi giriştir. Izgaranın gerisi kayadır.
 */
export const OZEL_DX = MAGARA.giris.x - 6, OZEL_DZ = MAGARA.giris.z - 9;
/**
 * Ön salonda asansörün yeri (eskiden madenin asansörlü katlarında da buradaydı; 24 Kasım 2026'dan beri madende çeşmenin
 * yanında, `CESME_ASANSOR_YERI`): GİRİŞ MERDİVENİNİN (yukarı çıkış, sarı okun gösterdiği basamaklar)
 * hemen yanı (tur 65, kullanıcı telefonda 15. katta: *"Asansör merdivenin olduğu yerde olsun"*).
 * Eskiden girişin üç hücre sağındaydı (9, 8): dik ekranda kamera doğudan baktığı için odanın ortasında görünüyordu.
 * Şimdi (5, 8): giriş eşiğinin (6, 9) çapraz komşusu, eşiğin önündeki hücrenin (6, 8) batısı. Asansörle inen çocuk
 * eşikte belirir, asansör tam yanındadır (Stardew'deki gibi: asansör çıkış merdiveninin yanında). Eşiğin yanı (5, 9)
 * olamaz: ızgaranın kenarı, orası hep kaya (bekçi: kenar kapalı, en dar geçit 3). Batı yanı seçildi: kamera doğudan
 * bakar, doğu yanındaki uzun model girişte duran çocuğu örterdi. Sandık (3, 8) bir hücre arayla batıda; çeşme,
 * kristaller, aşağı merdiven ve Kristal Kalbi uzakta.
 * ⚠️ (24 Kasım 2026, kullanıcı: *"asansör taşın içine girmiş"*) Bir hücre kuzeye alındı (5, 7): (5, 8) güney duvarının
 * dibiydi, kuyu ağzı ve fenerler duvar taşına giriyordu, kabinin açık önü duvara bakıyordu. Şimdi önünde bir sıra boş
 * zemin var: çocuk önden girer; vinç ve kol da girişin önündeki sırayı kesmez.
 */
export const ASANSOR_YERI = { x: 5 + OZEL_DX, z: 7 + OZEL_DZ };
/**
 * 🛗⛲ Madenin içindeki asansörün yeri (5'in katı katlar; 24 Kasım 2026, kullanıcı: *"asansör çeşmede olur"*):
 * çeşmenin (50'de Kristal Kalbi'nin; ikisi de yerleşimin (6, 4) hücresi) BATISI, arada bir hücre — yerleşimin (4, 4)'ü.
 * Model 1 hücreden geniş (vinç ve kol yana taşar): çeşmenin dibine konsa taş bileziği modelin kuyu ağzıyla çakışırdı.
 * Batı seçildi: dik ekranda kamera doğudan bakar, çeşme alçak olduğu için asansörün önünde kalır, ikisi birden görünür
 * (doğusuna konsa uzun model çeşmeyi örterdi). Vinç tarafı çeşmeden öbür yana çevrilir (`_ciftlikAsansor.ts`, ayna).
 * Oda 14×10 açık: girişten merdivene, çeşmeye ve her köşeye yol kesilmez (bekçi). Asansörle gelen çocuk kabinin
 * güneydoğu çaprazında belirir (`asansorVarisYeri`).
 */
export const CESME_ASANSOR_YERI = { x: 4 + OZEL_DX, z: 4 + OZEL_DZ };
/** Bu kattaki asansör hücresinin yeri (ön salonda `ASANSOR_YERI`, madende `CESME_ASANSOR_YERI`); asansör yoksa null. */
export function asansorYeri(kat: number): { x: number; z: number } | null {
  if (kat === ON_SALON_KAT) return ASANSOR_YERI;
  return asansorKatiMi(kat) ? CESME_ASANSOR_YERI : null;
}
/**
 * Asansörle bir kata inen çocuğun belirdiği yer: madenin içinde asansörün güneydoğu çaprazı, yüzü asansöre.
 * 50. katta kuzeybatı çaprazı: doğudaki uzun Kristal Kalbi dik ekranda çocuğu örtüyordu.
 * Asansörsüz katta `undefined`: çocuk girişte belirir.
 */
export function asansorVarisYeri(k: { kat: number }): { x: number; z: number; yon: number } | undefined {
  if (k.kat === ON_SALON_KAT || !asansorKatiMi(k.kat)) return undefined;
  // ⚠️ ÇAPRAZ KOMŞU, yüzü asansöre (25 Kasım 2026, kullanıcı: *"joystick'in gittiği yöne gidemiyorum"*): asansöre çarpılır
  // olunca eski yer (doğusu) kabinin direğinin ve payandasının içinde kaldı, inen çocuk hiçbir yöne yürüyemiyordu. Model
  // kameraya döndüğü için yan komşu her dönüşte bir parçaya değebilir; çapraz komşu hiçbir dönüşte değmez (bekçi).
  // 50. katta kuzeybatı (doğudaki uzun Kristal Kalbi çocuğu örtmesin), öbür katlarda güneydoğu (çeşmeyle arası).
  if (k.kat === MAGARA_KAT) return { x: CESME_ASANSOR_YERI.x - 1, z: CESME_ASANSOR_YERI.z - 1, yon: Math.PI / 4 };
  return { x: CESME_ASANSOR_YERI.x + 1, z: CESME_ASANSOR_YERI.z + 1, yon: (-3 * Math.PI) / 4 };
}
/** Hazine sandığının yeri (10'un katlarında, girişin solu). */
export const SANDIK_YERI = { x: 3 + OZEL_DX, z: 8 + OZEL_DZ };

/**
 * 🛗 MADEN ÖN SALONU (24 Kasım 2026, kullanıcı: *"Madene giriş yapınca direkt madene girmesin. Önce bir mağara gibi
 * bir yere girsin; orada asansörümüz olsun."*). Köydeki maden ağzından girilen küçük giriş mağarası: kaya duvar,
 * fenerler, ahşap destekler, Madenci'nin ilan panosu (çizim: `_ciftlikMagaraCizim.ts`). İçinde:
 *  · ASANSÖR (`ASANSOR_YERI`, girişin hemen yanı) → 1 + 5/10/15… duraklar (`asansorVarMi`);
 *  · KUYU AĞZI / MERDİVEN (kuzeyde, `ON_SALON_MERDIVEN`) → hep 1. kat (`kuyuAgzindanIn`);
 *  · ÇIKIŞ (güneydeki giriş eşiği) → köyde maden ağzının önü.
 * Madenin içinde giriş merdiveninden (ya da asansörün ⬆️ düğmesiyle) yukarı çıkan çocuk buraya döner.
 * ⚠️ Ön salon KAYITTA YOK: içindeyken `d.magara.kat === null` (oyun mantığı için "dışarıda"); yalnız sahne ve oyun
 * onu kat 0 diye çizer (`ON_SALON_KAT`). Eski kayıtlar olduğu gibi açılır.
 */
export const ON_SALON_KAT = 0;
/** Kuyu ağzının (aşağı inen merdiven) yeri: salonun kuzey duvarının önü, girişin tam karşısı. */
export const ON_SALON_MERDIVEN = { x: 6 + OZEL_DX, z: 3 + OZEL_DZ };
/** Salonun açık alanı (kat koordinatı, kapalı aralık): 11 × 6, girişin önünde. */
export const ON_SALON_ALAN = { x0: 1 + OZEL_DX, x1: 11 + OZEL_DX, z0: 3 + OZEL_DZ, z1: 8 + OZEL_DZ };
export const onSalonMu = (k: { kat: number } | null | undefined) => !!k && k.kat === ON_SALON_KAT;
/** Ön salonun hücreleri (günden bağımsız, hep aynı). */
export function onSalonKati(): Kat {
  const { gen, der } = MAGARA;
  const h: Hucre[] = Array.from({ length: gen * der }, () => ({ tur: "duvar" as HucreTur }));
  const A = ON_SALON_ALAN;
  for (let z = A.z0; z <= A.z1; z++) for (let x = A.x0; x <= A.x1; x++) h[hix(x, z)] = { tur: "bos" };
  h[hix(MAGARA.giris.x, MAGARA.giris.z)] = { tur: "bos" };
  h[hix(ASANSOR_YERI.x, ASANSOR_YERI.z)] = { tur: "asansor" };
  h[hix(ON_SALON_MERDIVEN.x, ON_SALON_MERDIVEN.z)] = { tur: "merdiven" };
  return { kat: ON_SALON_KAT, hucreler: h, bocekler: [], bicim: "ozel" };
}

/** Sorulu (yıldızlı) taş oranı. Vurunca soru MADENİN İÇİNDE sorulur — bkz. "Patlayan doğru taş". */
export const SORU_TAS_ORAN = 0.2;

/**
 * `ucurum`: katın içindeki boşluk (çukur, nehir). Yürünmez, kırılmaz, patlama etkilemez; ulaşılabilirlikte
 * duvar gibidir. Alçak çizilir (görüşü kapatmaz). Görünüşü kata göre: `ucurumTemasi`.
 */
export type HucreTur = "bos" | "duvar" | "ucurum" | "tas" | "kristal" | "cevher" | "merdiven" | "cesme" | "kalbi" | "asansor" | "sandik";
export type KristalRenk = "mavi" | "pembe" | "sari" | "beyaz";
/** ⚠️ "isik" (✨ ışık tozu) cevher DEĞİL: Kristal Mağarası'nda hiç çıkmaz (`kat` 999), yalnız
 *  Gölge Mağarası'nın dost gölgeciklerinden ve Ateşböceği Korusu'ndan gelir; Atölye'de harcanır. */
export type CevherTur = "bakir" | "gumus" | "altin" | "isik";
export type MadenId = KristalRenk | CevherTur;

export const KRISTALLER: Record<KristalRenk, { ad: string; adEn: string; renk: string; ikon: string }> = {
  mavi: { ad: "Mavi kristal", adEn: "Blue crystal", renk: "#4fc3f7", ikon: "🔷" },
  pembe: { ad: "Pembe kristal", adEn: "Pink crystal", renk: "#f48fb1", ikon: "🌸" },
  sari: { ad: "Sarı kristal", adEn: "Yellow crystal", renk: "#ffd54f", ikon: "🔶" },
  beyaz: { ad: "Beyaz kristal", adEn: "White crystal", renk: "#f5f5ff", ikon: "💎" },
};
/** `kat` = ilk çıktığı kat, `son` = son çıktığı kat (bölgeler örtüşür). */
export const CEVHERLER: Record<CevherTur, { ad: string; adEn: string; renk: string; ikon: string; kat: number; son: number }> = {
  bakir: { ad: "Bakır", adEn: "Copper", renk: "#d9804a", ikon: "🟠", kat: 1, son: 24 },
  gumus: { ad: "Gümüş", adEn: "Silver", renk: "#cfd8dc", ikon: "⚪", kat: 15, son: 39 },
  altin: { ad: "Altın cevheri", adEn: "Gold ore", renk: "#ffca28", ikon: "🟡", kat: 30, son: 999 },
  isik: { ad: "Işık tozu", adEn: "Light dust", renk: "#fff59d", ikon: "✨", kat: 999, son: 999 },
};
/** Kristalin rengini İngilizce dinletmek için (Colors kartlarının yüzü). */
export const KRISTAL_KELIME: Record<KristalRenk, string> = { mavi: "🟦", pembe: "🌸", sari: "🟨", beyaz: "⬜" };
export const MADEN_SIRASI: MadenId[] = ["mavi", "pembe", "sari", "beyaz", "bakir", "gumus", "altin", "isik"];
export const madenIkon = (m: MadenId) => (m in KRISTALLER ? KRISTALLER[m as KristalRenk].ikon : CEVHERLER[m as CevherTur].ikon);
export const madenAd = (m: MadenId) => (m in KRISTALLER ? KRISTALLER[m as KristalRenk].ad : CEVHERLER[m as CevherTur].ad);
/** `madenAd`ın İngilizcesi. */
export const madenAdEn = (m: MadenId) => (m in KRISTALLER ? KRISTALLER[m as KristalRenk].adEn : CEVHERLER[m as CevherTur].adEn);
export const madenRenk = (m: MadenId) => (m in KRISTALLER ? KRISTALLER[m as KristalRenk].renk : CEVHERLER[m as CevherTur].renk);

export interface Hucre {
  tur: HucreTur;
  /** Kristal/cevher ise ne olduğu. */
  maden?: MadenId;
  /** Taşın içinde sesli soru var (kırınca sorulur). */
  soru?: boolean;
  /**
   * ESKİ: merdiven bu taşın altında saklıydı. ⚠️ Artık ÜRETİLMEZ (21 Kasım 2026): saklı merdiven belli bir taşa
   * bağlı değil, `Kat.sakliMerdiven`e bakın. Alan yalnız dışa açık imza bozulmasın diye duruyor.
   */
  merdivenAlti?: boolean;
}
export interface Kat {
  kat: number;
  hucreler: Hucre[];
  /** Parıltı Böcekleri: başlangıç kareleri (hücre indisi). */
  bocekler: number[];
  /** Katın kalıbı (`katBicimi(kat, gun)` ile aynı): çizim ve Deneme Alanı için. */
  bicim: KatBicimi;
  /**
   * 🪜 SAKLI MERDİVEN (kullanıcı, 21 Kasım 2026: *"Merdiven bazen açıkta bazen taşın altında olsun."*). Varsa bu
   * katta üretimde merdiven YOK: çocuğun bu katta kırdığı N'inci KIRILABİLİRİN (taş, yıldızlı taş, cevher,
   * kristal; patlamayla kırılan da) altından çıkar (`gunceKat`, `hucreKir`). Kullanıcı: *"bakırın altından da
   * merdiven çıkabilsin, başka şeylerin altından da."* Sıra `MagaraDurum.kirilan`dan okunur.
   * Eskiden merdiven rastgele TEK bir taşın altındaydı: büyük katta bot 125-180 vuruşta buluyordu.
   */
  sakliMerdiven?: number;
}

export interface MagaraDurum {
  acik: boolean;
  /** Ulaşılan en derin kat. */
  enDerin: number;
  /**
   * Eski alan (ilk taslakta "son çeşme" idi). ⚠️ Artık girişte EN DERİN kattan
   * başlanır: gün Orta'da 5 dakika, 5 katı tek seferde inmek küçük çocuğa fazla.
   */
  kayit: number;
  /** Çeşmenin en son kristal verdiği gün (günde bir). */
  cesmeGun?: number;
  /** Şu an hangi kattayız (dışarıdaysa null). */
  kat: number | null;
  /** Bu katın üretildiği gün ve kırılan hücreler (kat/gün değişince sıfırlanır). */
  katGun: number;
  kirilan: number[];
  /** Bu katta yakalanan böcekler (indis). */
  bocek: number[];
  /**
   * `kirilan`/`bocek` listelerinin AİT OLDUĞU kat. ⚠️ Çıkıp aynı gün yeniden girince
   * liste SIFIRLANMAMALI: ilk sürüm sıfırlıyordu — aynı kat aynı tohumla aynı kurulduğu
   * için kırılmış kristaller ve yakalanmış böcekler geri geliyor, çıkıp girerek
   * sınırsız kristal toplanıyordu (sayfayı yenileyince de).
   */
  kirilanKat?: number;
  kalbi: boolean;
  kazma: KazmaKademe;
  /** Açılmış hazine sandıkları (kat). */
  sandik?: number[];
  /** Bu katta sorusu sorulmuş yıldızlı taşlar (yıldızı söner; `kirilan` ile birlikte sıfırlanır). */
  soruBitti?: number[];
  /**
   * 🛗 Bugün gezilen ÖTEKİ katların kırılanları (kat → hâl). Asansörle ya da merdivenle başka kata gidip dönünce taş ve kristal
   * aynı gün yeniden dolmaz; gün dönünce boşalır. Şimdiki katınki yukarıdaki alanlardadır. Eski kayıtta yoktur (boş sayılır).
   */
  gunKatlar?: Record<string, KatHali>;
}
/** Bir katın o günkü hâli (hücre indisleri). `kirilan`ın SIRASI saklı merdivenin yerini belirler: sırasıyla saklanır. */
export interface KatHali { kirilan: number[]; bocek: number[]; soruBitti: number[] }
export const yeniMagara = (): MagaraDurum => ({
  acik: false, enDerin: 0, kayit: 1, kat: null, katGun: 0, kirilan: [], bocek: [], kalbi: false, kazma: 1,
});

export const hix = (x: number, z: number) => x + z * MAGARA.gen;
export const hxz = (i: number) => ({ x: i % MAGARA.gen, z: Math.floor(i / MAGARA.gen) });
export const dinlenmeMi = (kat: number) => kat % DINLENME_ARALIK === 0 && kat !== MAGARA_KAT;
/**
 * 🦘 Somurtkan Taşçıklar hangi katta gezer (kullanıcı: *"Stardew'da neredeyse her katta canavar
 * oluyor; asansör katında falan olmaz"*). 1. kat öğretici (yalnız kazma); dinlenme katları
 * (çeşme + asansör + sandık, her 5 katta) ve mağaranın dibi sakin kalır.
 */
export const tascikKatiMi = (kat: number) => kat >= 2 && kat !== MAGARA_KAT && !dinlenmeMi(kat);
/** Kattaki taşçık sayısı: derine indikçe kalabalıklaşır (2 → 5). */
export const tascikSayisi = (kat: number) => Math.min(6, Math.min(5, 2 + Math.floor(kat / 12)) + (arenaMi(kat) ? 2 : 0));

/** Bu katta hangi kristaller çıkar (derinlikle zenginleşir). */
export function kristalHavuzu(kat: number): KristalRenk[] {
  const h: KristalRenk[] = ["mavi", "mavi", "pembe"];
  if (kat >= 6) h.push("pembe", "sari");
  if (kat >= 15) h.push("sari");
  if (kat >= 25) h.push("beyaz");
  if (kat >= 35) h.push("beyaz");
  return h;
}
/**
 * Bu katta hangi cevher, hangi ağırlıkla çıkar (havuzda yineleme = ağırlık; çağıran eşit olasılıkla seçer).
 * Kullanıcı (21 Kasım 2026): *"alt katlarda değersiz madenler daha çoktur, gittikçe değerli madenler olasılığı
 * artar. Ama oyunu bozmasın, aşırı da olmasın."* Eskiden iki cevherin örtüştüğü katlarda (15-24 bakır+gümüş,
 * 30-39 gümüş+altın) pay birden yarı yarıya oluyordu. Artık YUMUŞAK geçiş: örtüşmenin başında değerli olan
 * 10'da 2, sonunda 10'da 8. Örtüşme boyunca ORTALAMA pay yine yarı yarıya → toplam kazanç değişmez (denge
 * bozulmaz); yalnız "indikçe iyileşiyor" hissi gelir. Tek cevherli katlar (1-14, 25-29, 40+) aynen.
 */
export function cevherHavuzu(kat: number): CevherTur[] {
  const acik = (Object.keys(CEVHERLER) as CevherTur[]).filter((c) => kat >= CEVHERLER[c].kat && kat <= CEVHERLER[c].son);
  if (acik.length !== 2) return acik;
  // `acik` CEVHERLER sırasında: [ucuz, değerli]. Örtüşme aralığı = değerlinin ilk katı … ucuzun son katı.
  const [ucuz, degerli] = acik;
  const ilk = CEVHERLER[degerli].kat, son = CEVHERLER[ucuz].son;
  const t = son > ilk ? (kat - ilk) / (son - ilk) : 0.5;
  const pay = Math.round(2 + 6 * t);                       // değerlinin 10'daki payı: 2 → 8
  return [...Array<CevherTur>(10 - pay).fill(ucuz), ...Array<CevherTur>(pay).fill(degerli)];
}

/*
 * 🗺️ KAT KALIPLARI (`docs/ciftlik-buyuk-maden-plan.md`). Kullanıcı (21 Kasım 2026, iki kuşbakışı maden
 * resmiyle): *"Boyut olarak da hepsi aynı dikdörtgen olmasın … yılan gibi baya geniş olan yerler, direkt
 * seviye tasarım gibi bir şey."* Kat "elle tasarlanmış gibi" parçalardan kurulur:
 *  · SALON — farklı boyda, kenarı girintili oyuk.        · GENİŞ YOL — kıvrılan, eni 4-7 arası değişir (en dar 3).
 *  · NEHİR — katı kesen eğik `ucurum` bandı; karşıya 3+ geniş köprüyle geçilir.
 *  · ÇUKUR — salonun içinde `ucurum` lekesi; çevresi en az 3 hücre zemin (halka yol).
 *  · CEP — kısa boğazla bağlı küçük yan oda; içinde zengin öbek (eski "cevher damarı" buraya taşındı).
 *  · DİL — duvarın ya da boşluğun zemine doğru girdiği çıkıntı.
 * Kalıplar: magara (tek büyük oyuk + çukur + dil) · yilan (girişten yukarı dönemeçli geniş yol, sonunda
 * merdiven) · nehir (altta giriş salonu, üstte salon, arada nehir) · odalar (4-6 ayrı oda, 3 geniş geçitlerle
 * bağlı, en az bir halka) · kovuk (küçük, sıcak, az taş). Ayak izi kalıba göre değişir; ızgara hep `MAGARA.gen × der`, ayak izi dışı duvar.
 * ⚠️ KURALLAR (bekçili): girişten merdivene (ya da çeşme/kalbe) kırarak yol hep var; her kırılabilir
 * girişten kırarak ulaşılır (uçurum ve duvar hiçbirini hapsetmez); her yürünür hücre 3×3'lük açık bir
 * karenin içinde (en dar geçit 3 hücre); girişin çevresi (3 adım) boş; aynı gün art arda iki kat aynı kalıp olmaz.
 * Eski biçimler (Kasım 2026): acik/koridor/ada/damar — koridor ve ada kalktı, damar CEP oldu.
 */
export type KatBicimi = "magara" | "yilan" | "nehir" | "odalar" | "kovuk" | "arena" | "ozel";
/** Sıradan katların kalıpları (arena ve özel katlar dışı). */
export type KatKalibi = Exclude<KatBicimi, "arena" | "ozel">;
export const KAT_KALIPLARI: readonly KatKalibi[] = ["magara", "yilan", "nehir", "odalar", "kovuk"];
/** Kalıp ağırlıkları (kat 4'ten sonra). Tahmin: kullanıcı A (mağara) ve uçurumlu biçimleri sevdi. */
const KALIP_AGIRLIK: Record<KatKalibi, number> = { magara: 3, yilan: 3, nehir: 2, odalar: 2, kovuk: 1 };
export const arenaMi = (kat: number) => kat % 10 === 7;
const ozelKatMi = (kat: number) => kat === MAGARA_KAT || dinlenmeMi(kat);
const agirlikliSec = (r: number, haric: KatKalibi | null): KatKalibi => {
  const liste = KAT_KALIPLARI.filter((k) => k !== haric);
  const top = liste.reduce((n, k) => n + KALIP_AGIRLIK[k], 0);
  let x = r * top;
  for (const k of liste) { x -= KALIP_AGIRLIK[k]; if (x < 0) return k; }
  return liste[liste.length - 1];
};
/**
 * Katın kalıbı (kat ve günden; aynı gün aynı kat hep aynı). İlk üç kat küçük `magara` (öğretici).
 * Aynı gün art arda iki sıradan kat aynı kalıp olmaz (zincir en çok 4 kat geriye gider: her 5 katta özel kat).
 */
export function katBicimi(kat: number, gun: number): KatBicimi {
  if (ozelKatMi(kat)) return "ozel";
  if (arenaMi(kat)) return "arena";
  if (kat <= 3) return "magara";
  const r = tohumluRastgele(kat * 92821 + gun * 68917 + 5);
  const onceki = kat - 1 >= 1 && !ozelKatMi(kat - 1) && !arenaMi(kat - 1) ? katBicimi(kat - 1, gun) : null;
  const ilk = agirlikliSec(r(), null);
  return ilk !== onceki ? ilk : agirlikliSec(r(), onceki as KatKalibi);
}
/**
 * Uçurumun görünüşü (yalnız çizim; kural olarak hepsi `ucurum`): 1-20 zehirli bataklık, 21-35 su, 36+ lav.
 * Eskiden 1-20 kapkara "boşluk"tu; yukarıdan bakan kamerada derinlik okunmuyor, boyanmamış zemin gibi duruyordu
 * (kullanıcı: *"siyah kısım dümdüz, sadece karşıya geçemiyorsun… araya zehirli su falan ekle"*). Oynanış aynı:
 * yürünmez, kırılmaz, zarar vermez.
 */
export type UcurumTemasi = "zehir" | "su" | "lav";
export function ucurumTemasi(kat: number): UcurumTemasi {
  return kat <= 20 ? "zehir" : kat <= 35 ? "su" : "lav";
}
/** ⚔️ Arena ödülü: arena katındaki bütün yaratıklar dönüşünce bir kez (kat başına günde bir). */
export const ARENA_ODUL = { kristal: 3, yildiz: 2, xp: 10 } as const;
/** Arena ödülünü ver (o kat bugün verilmediyse). Verilen kristalleri döndürür; verilmediyse null. */
export function arenaOdulu(d: CiftlikDurum, rng: () => number = Math.random): MadenId[] | null {
  const kat = d.magara.kat;
  if (kat === null || !arenaMi(kat)) return null;
  const anahtar = `arena:${d.gun}:${kat}`;
  if (d.sayac[anahtar]) return null;
  // Eski günlerin anahtarları birikmesin.
  for (const k of Object.keys(d.sayac)) if (k.startsWith("arena:") && !k.startsWith(`arena:${d.gun}:`)) delete d.sayac[k];
  d.sayac[anahtar] = 1;
  const havuz = kristalHavuzu(kat), out: MadenId[] = [];
  for (let i = 0; i < ARENA_ODUL.kristal; i++) { const m = havuz[Math.floor(rng() * havuz.length)]; madenEkle(d, m); out.push(m); }
  d.kaynak.yildiz += ARENA_ODUL.yildiz;
  d.sayac.arena = (d.sayac.arena ?? 0) + 1;
  return out;
}
export const KAT_BICIM_AD: Record<KatBicimi, string> = { magara: "", yilan: "🐍 Kıvrılan yol", nehir: "🌉 Köprülü kat", odalar: "🚪 Odalı kat", kovuk: "🪨 Küçük kovuk", arena: "🕊️ Kalabalık kat: yaratıklar çok, taş az", ozel: "" };
/** `KAT_BICIM_AD`ın İngilizcesi. */
export const KAT_BICIM_AD_EN: Record<KatBicimi, string> = { magara: "", yilan: "🐍 Winding path", nehir: "🌉 Bridge floor", odalar: "🚪 Rooms floor", kovuk: "🪨 Little cave", arena: "🕊️ Busy floor: many creatures, few stones", ozel: "" };

// ---- 🧱 Kat taslağı (saf; yalnız katUret kullanır) --------------------------------------
const DUV = 0, ZEM = 1, UCU = 2;
/** Ayak izi (kapalı aralık, ızgaranın iç hücrelerinde). */
interface Ayak { x0: number; z0: number; x1: number; z1: number }
const K4 = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** Giriş eşiğinin önündeki hücre (her BFS buradan başlar). */
const girisOnu = () => hix(MAGARA.giris.x, MAGARA.giris.z - 1);
/** Ayak izi: girişin ortasından yukarı büyür (alt kenar hep ızgaranın alt iç sırası). */
function ayakKur(en: number, boy: number): Ayak {
  const { gen, der, giris } = MAGARA;
  en = Math.max(8, Math.min(gen - 2, Math.round(en)));
  boy = Math.max(8, Math.min(der - 2, Math.round(boy)));
  const x0 = Math.max(1, Math.min(gen - 1 - en, giris.x - Math.floor(en / 2)));
  return { x0, z0: der - 1 - boy, x1: x0 + en - 1, z1: der - 2 };
}
class Taslak {
  readonly g: Uint8Array;
  /** Cep hücreleri (zengin öbek buraya konur). */
  readonly cep = new Set<number>();
  /** Taşsız kalacak hücreler (odalar kalıbının geçitleri: ağzına odanın öbeği taşmasın). */
  readonly tasYok = new Set<number>();
  /** Kalıba özel merdiven yeri (yoksa genel kural: en uzağın %55-80'i). */
  merdivenSuz: ((i: number, d: number, uzak: number) => boolean) | null = null;
  constructor(readonly a: Ayak, readonly rng: () => number) { this.g = new Uint8Array(MAGARA.gen * MAGARA.der); }
  icinde(x: number, z: number) { const a = this.a; return x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1; }
  ara(p: number, q: number) { return p + this.rng() * (q - p); }
  /** Kenarı dalgalı elips (sürekli koordinat; hücre merkezi x+0.5). */
  blob(cx: number, cz: number, rx: number, rz: number, v = ZEM, yalnizZemin = false): number[] {
    const r = this.rng, f0 = r() * 6.283, f1 = r() * 6.283, a0 = 0.1 + r() * 0.12, a1 = 0.05 + r() * 0.08;
    const out: number[] = [];
    for (let z = Math.floor(cz - rz * 1.4); z <= Math.ceil(cz + rz * 1.4); z++) for (let x = Math.floor(cx - rx * 1.4); x <= Math.ceil(cx + rx * 1.4); x++) {
      if (!this.icinde(x, z)) continue;
      const dx = (x + 0.5 - cx) / rx, dz = (z + 0.5 - cz) / rz, t = Math.atan2(dz, dx);
      const s = 1 + a0 * Math.sin(3 * t + f0) + a1 * Math.sin(5 * t + f1);
      if (dx * dx + dz * dz > s * s) continue;
      const i = hix(x, z);
      if (yalnizZemin && this.g[i] !== ZEM) continue;
      this.g[i] = v; out.push(i);
    }
    return out;
  }
  firca(cx: number, cz: number, r: number, v = ZEM) {
    for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if (this.icinde(x, z) && (x + 0.5 - cx) ** 2 + (z + 0.5 - cz) ** 2 <= r * r) this.g[hix(x, z)] = v;
    }
  }
  /** Noktalardan geçen yol (r = yarı genişlik; 2 → 4 hücre, 3 → 6 hücre). */
  yol(pts: Array<[number, number]>, r: number, v = ZEM) {
    for (let k = 0; k + 1 < pts.length; k++) {
      const [ax, az] = pts[k], [bx, bz] = pts[k + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.35));
      for (let s = 0; s <= n; s++) this.firca(ax + ((bx - ax) * s) / n, az + ((bz - az) * s) / n, r, v);
    }
  }
}
/** Yumuşak değer gürültüsü (yaklaşık -1..1, tohumlu): `olcek` hücrelik kafes, aradaki değer yumuşak geçer. */
function gurultu(rng: () => number, olcek: number): (x: number, z: number) => number {
  const W = Math.ceil(MAGARA.gen / olcek) + 3, D = Math.ceil(MAGARA.der / olcek) + 3;
  const v = Float32Array.from({ length: W * D }, () => rng() * 2 - 1);
  const yum = (s: number) => s * s * (3 - 2 * s);
  return (x, z) => {
    const fx = Math.min(W - 1.001, Math.max(0, x / olcek)), fz = Math.min(D - 1.001, Math.max(0, z / olcek));
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = yum(fx - ix), tz = yum(fz - iz);
    const p = v[iz * W + ix], q = v[iz * W + ix + 1], r = v[(iz + 1) * W + ix], s = v[(iz + 1) * W + ix + 1];
    return p + (q - p) * tx + (r - p) * tz + (p - q - r + s) * tx * tz;
  };
}
/**
 * Taslağı bitir: ayak izi dışı ve ızgara kenarı duvar; giriş koridoru açık; DAR zemin (3×3 açık kareye
 * girmeyen) temizlenir (uçurum yanındaysa uçuruma, değilse duvara döner); girişten yürünmeyen zemin duvar,
 * yürünen zemine değmeyen uçurum duvar olur. Yürünür zemin sayısını döndürür.
 */
function sonla(t: Taslak): number {
  const { gen, der, giris } = MAGARA, g = t.g;
  for (let z = 0; z < der; z++) for (let x = 0; x < gen; x++) {
    if (!t.icinde(x, z) || x === 0 || z === 0 || x === gen - 1 || z === der - 1) g[hix(x, z)] = DUV;
  }
  for (let z = der - 5; z <= der - 2; z++) for (let dx = -1; dx <= 1; dx++) g[hix(giris.x + dx, z)] = ZEM;
  const W1 = gen + 1, S = new Int32Array(W1 * (der + 1));
  for (let tur = 0; tur < 24; tur++) {
    for (let z = 0; z < der; z++) for (let x = 0; x < gen; x++) {
      S[(z + 1) * W1 + x + 1] = (g[hix(x, z)] === ZEM ? 1 : 0) + S[z * W1 + x + 1] + S[(z + 1) * W1 + x] - S[z * W1 + x];
    }
    const kare = (ox: number, oz: number) => ox >= 0 && oz >= 0 && ox + 3 <= gen && oz + 3 <= der
      && S[(oz + 3) * W1 + ox + 3] - S[oz * W1 + ox + 3] - S[(oz + 3) * W1 + ox] + S[oz * W1 + ox] === 9;
    const dar: number[] = [];
    for (let z = 0; z < der; z++) for (let x = 0; x < gen; x++) {
      if (g[hix(x, z)] !== ZEM) continue;
      let acik = false;
      for (let oz = z - 2; oz <= z && !acik; oz++) for (let ox = x - 2; ox <= x; ox++) if (kare(ox, oz)) { acik = true; break; }
      if (!acik) dar.push(hix(x, z));
    }
    if (!dar.length) break;
    for (const i of dar) {
      const x = i % gen, z = (i / gen) | 0;
      let ucu = false;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const a = x + dx, b = z + dz;
        if (a >= 0 && b >= 0 && a < gen && b < der && g[hix(a, b)] === UCU) ucu = true;
      }
      g[i] = ucu ? UCU : DUV;
    }
  }
  // Girişten yürünen zemin.
  const ulas = new Uint8Array(gen * der), q = [girisOnu()];
  ulas[q[0]] = 1;
  for (let h = 0; h < q.length; h++) {
    const x = q[h] % gen, z = (q[h] / gen) | 0;
    for (const [dx, dz] of K4) {
      const a = x + dx, b = z + dz;
      if (a < 0 || b < 0 || a >= gen || b >= der) continue;
      const j = hix(a, b);
      if (ulas[j] || g[j] !== ZEM) continue;
      ulas[j] = 1; q.push(j);
    }
  }
  for (let i = 0; i < g.length; i++) if (g[i] === ZEM && !ulas[i]) g[i] = DUV;
  // Uçurum parçaları: yürünen zemine değmeyen parça kayaya döner.
  const gor = new Uint8Array(gen * der);
  for (let s = 0; s < g.length; s++) {
    if (g[s] !== UCU || gor[s]) continue;
    const parca = [s]; gor[s] = 1;
    let deger = false;
    for (let h = 0; h < parca.length; h++) {
      const x = parca[h] % gen, z = (parca[h] / gen) | 0;
      for (const [dx, dz] of K4) {
        const a = x + dx, b = z + dz;
        if (a < 0 || b < 0 || a >= gen || b >= der) continue;
        const j = hix(a, b);
        if (ulas[j]) deger = true;
        if (g[j] === UCU && !gor[j]) { gor[j] = 1; parca.push(j); }
      }
    }
    if (!deger) for (const j of parca) g[j] = DUV;
  }
  return q.length;
}
/** Yürünür zemin sayısı (sonla'dan sonra her ZEM girişten yürünür). */
const zeminSay = (t: Taslak) => t.g.reduce((n, v) => n + (v === ZEM ? 1 : 0), 0);
/** Girişin yakını (Manhattan) — süs parçaları girişi kapatmasın. */
const giriseYakin = (x: number, z: number, r: number) => Math.abs(x - MAGARA.giris.x) + Math.abs(z - (MAGARA.giris.z - 1)) <= r;
/** Rastgele bir zemin hücresi (yoksa -1). */
function rastgeleZemin(t: Taslak, suz: (x: number, z: number) => boolean): number {
  const liste: number[] = [];
  for (let i = 0; i < t.g.length; i++) if (t.g[i] === ZEM) { const { x, z } = hxz(i); if (suz(x, z)) liste.push(i); }
  return liste.length ? liste[Math.floor(t.rng() * liste.length)] : -1;
}
/** ÇUKUR: salonun içinde uçurum lekesi; çevresinde en az 3 hücre zemin kalmazsa vazgeçilir. */
function cukurEkle(t: Taslak, buyuk = 1): boolean {
  const { gen, der } = MAGARA;
  for (let dene = 0; dene < 30; dene++) {
    const i = rastgeleZemin(t, (x, z) => !giriseYakin(x, z, 8));
    if (i < 0) return false;
    const { x, z } = hxz(i);
    const eski = t.g.slice(), once = zeminSay(t);
    const yeni = t.blob(x + 0.5, z + 0.5, t.ara(1.6, 3.2) * buyuk, t.ara(1.4, 2.6) * buyuk, UCU, true);
    let uygun = yeni.length >= 4;
    for (const j of yeni) {
      if (!uygun) break;
      const p = hxz(j);
      for (let dz = -3; dz <= 3 && uygun; dz++) for (let dx = -3; dx <= 3; dx++) {
        const a = p.x + dx, b = p.z + dz;
        if (a < 1 || b < 1 || a >= gen - 1 || b >= der - 1 || t.g[hix(a, b)] === DUV) { uygun = false; break; }
      }
    }
    if (uygun && sonla(t) >= once - yeni.length - 6) return true;
    t.g.set(eski);
  }
  return false;
}
/** DİL: zemin kenarından içeri giren sivri çıkıntı (kaya ya da boşluk). Yolu kesiyorsa geri alınır. */
function dilEkle(t: Taslak, v: number): boolean {
  const { gen, der } = MAGARA;
  for (let dene = 0; dene < 20; dene++) {
    const i = rastgeleZemin(t, (x, z) => !giriseYakin(x, z, 7) && K4.some(([dx, dz]) => t.g[hix(x + dx, z + dz)] === DUV));
    if (i < 0) return false;
    const { x, z } = hxz(i);
    let sx = 0, sz = 0;
    for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) {
      const a = x + dx, b = z + dz;
      if (a >= 0 && b >= 0 && a < gen && b < der && t.g[hix(a, b)] === ZEM) { sx += dx; sz += dz; }
    }
    const u = Math.hypot(sx, sz);
    if (u < 4) continue;
    const eski = t.g.slice(), once = zeminSay(t);
    const L = t.ara(3, 6.5), yx = sx / u, yz = sz / u;
    for (let s = 0; s <= L; s += 0.35) t.firca(x + 0.5 + yx * s, z + 0.5 + yz * s, 0.6 + 1.3 * (1 - s / L), v);
    let degisen = 0;
    for (let j = 0; j < t.g.length; j++) if (eski[j] === ZEM && t.g[j] !== ZEM) degisen++;
    if (degisen >= 3 && sonla(t) >= once - degisen - 8) return true;
    t.g.set(eski);
  }
  return false;
}
/** CEP: kayanın içine oyulmuş küçük yan oda + kısa boğaz (kör uç). İçine zengin öbek konur. */
function cepEkle(t: Taslak, boyun: [number, number] = [3, 8]): boolean {
  const { a } = t;
  for (let dene = 0; dene < 80; dene++) {
    const cx = Math.floor(t.ara(a.x0 + 3, a.x1 - 2)) + 0.5, cz = Math.floor(t.ara(a.z0 + 3, a.z1 - 2)) + 0.5;
    let bos = true;
    for (let z = Math.floor(cz - 4); z <= cz + 4 && bos; z++) for (let x = Math.floor(cx - 4); x <= cx + 4; x++) {
      if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) > 3.4) continue;
      if (!t.icinde(x, z) || t.g[hix(x, z)] !== DUV) { bos = false; break; }
    }
    if (!bos) continue;
    let en = Infinity, hx = 0, hz = 0;
    for (let z = Math.floor(cz - 11); z <= cz + 11; z++) for (let x = Math.floor(cx - 11); x <= cx + 11; x++) {
      if (!t.icinde(x, z) || t.g[hix(x, z)] !== ZEM) continue;
      const u = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
      if (u < en) { en = u; hx = x + 0.5; hz = z + 0.5; }
    }
    if (en - 2.2 < boyun[0] || en - 2.2 > boyun[1]) continue;
    const eski = t.g.slice();
    t.yol([[cx, cz], [hx, hz]], 1.75);
    const oda = t.blob(cx, cz, t.ara(2.2, 2.8), t.ara(2, 2.6));
    sonla(t);
    const kalan = oda.filter((i) => t.g[i] === ZEM);
    if (kalan.length >= 8) { for (const i of kalan) t.cep.add(i); return true; }
    t.g.set(eski);
  }
  return false;
}
/** Dikdörtgen kaz (kapalı aralık, ayak izi içinde). */
function kaz(t: Taslak, x0: number, z0: number, x1: number, z1: number, v = ZEM) {
  for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) if (t.icinde(x, z)) t.g[hix(x, z)] = v;
}
/** Dikdörtgen kayanın tamamı (1 pay ile) ayak izinde ve duvar mı. */
function kayaMi(t: Taslak, x0: number, z0: number, x1: number, z1: number, pay = 1): boolean {
  for (let z = Math.min(z0, z1) - pay; z <= Math.max(z0, z1) + pay; z++) for (let x = Math.min(x0, x1) - pay; x <= Math.max(x0, x1) + pay; x++) {
    if (!t.icinde(x, z) || t.g[hix(x, z)] !== DUV) return false;
  }
  return true;
}
/**
 * ⛏️ KAZILMIŞ ODA (kullanıcı: *"yamuk yumuk, bazen bazı kısımlar dikdörtgen"*): kayaya oyulmuş düz kenarlı
 * oda (7×5 - 10×7) + 3 geniş düz koridorla zemine bağlanır. Koridorun üç şeridi de zemine değene kadar
 * uzar (ağzı daralmasın).
 */
function kazilmisOdaEkle(t: Taslak): boolean {
  const a = t.a;
  for (let dene = 0; dene < 60; dene++) {
    const w = 7 + Math.floor(t.rng() * 4), d = 5 + Math.floor(t.rng() * 3);
    const x0 = Math.floor(t.ara(a.x0 + 1, a.x1 - w)), z0 = Math.floor(t.ara(a.z0 + 1, a.z1 - d));
    const x1 = x0 + w - 1, z1 = z0 + d - 1;
    if (!kayaMi(t, x0, z0, x1, z1)) continue;
    // Dört yandan zemine en kısa düz koridor.
    let en: { yon: readonly [number, number]; mx: number; mz: number; boy: number } | null = null;
    for (const yon of K4) {
      const mx = yon[0] ? (yon[0] > 0 ? x1 : x0) : Math.floor((x0 + x1) / 2), mz = yon[1] ? (yon[1] > 0 ? z1 : z0) : Math.floor((z0 + z1) / 2);
      let boy = 0;
      for (let s = 1; s <= 12; s++) {
        let hepsi = true;
        for (let p = -1; p <= 1; p++) {
          const x = mx + yon[0] * s + (yon[1] ? p : 0), z = mz + yon[1] * s + (yon[0] ? p : 0);
          if (!t.icinde(x, z)) { hepsi = false; boy = -1; break; }
          if (t.g[hix(x, z)] !== ZEM) hepsi = false;
        }
        if (boy < 0) break;
        if (hepsi) { boy = s; break; }
      }
      if (boy > 1 && (!en || boy < en.boy)) en = { yon, mx, mz, boy };
    }
    if (!en) continue;
    const eski = t.g.slice();
    kaz(t, x0, z0, x1, z1);
    const { yon, mx, mz, boy } = en;
    for (let s = 1; s < boy; s++) for (let p = -1; p <= 1; p++) t.g[hix(mx + yon[0] * s + (yon[1] ? p : 0), mz + yon[1] * s + (yon[0] ? p : 0))] = ZEM;
    sonla(t);
    let kalan = 0;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (t.g[hix(x, z)] === ZEM) kalan++;
    if (kalan >= w * d * 0.9) return true;
    t.g.set(eski);
  }
  return false;
}
/** ⛏️ MADEN KORİDORU: zeminden kayaya giren 3 geniş düz koridor (bazen tek dirsekli); kör uçta bazen zengin öbek. */
function madenKoridoruEkle(t: Taslak): boolean {
  for (let dene = 0; dene < 40; dene++) {
    const yon = K4[Math.floor(t.rng() * 4)];
    const px = yon[1] ? 1 : 0, pz = yon[0] ? 1 : 0;       // yana dik
    const b = rastgeleZemin(t, (x, z) => !giriseYakin(x, z, 6)
      && [-1, 0, 1].every((p) => t.g[hix(x + px * p, z + pz * p)] === ZEM && t.g[hix(x + px * p + yon[0], z + pz * p + yon[1])] === DUV));
    if (b < 0) return false;
    const { x, z } = hxz(b);
    const L1 = 4 + Math.floor(t.rng() * 5);
    const ax = x + yon[0] * L1, az = z + yon[1] * L1;
    if (!kayaMi(t, x + yon[0] - px, z + yon[1] - pz, ax + px, az + pz, 0) || !kayaMi(t, x + yon[0] * 2 - px, z + yon[1] * 2 - pz, ax + px, az + pz)) continue;
    const eski = t.g.slice();
    kaz(t, x + yon[0] - px, z + yon[1] - pz, ax + px, az + pz);
    let sx = ax, sz = az;
    if (t.rng() < 0.5) {
      // Tek dirsek.
      const s = t.rng() < 0.5 ? 1 : -1, L2 = 3 + Math.floor(t.rng() * 4);
      const bx = ax + px * s * (L2 + 1), bz = az + pz * s * (L2 + 1);
      if (kayaMi(t, ax + px * s * 3 - pz, az + pz * s * 3 - px, bx + pz, bz + px)) {
        kaz(t, ax + px * s * 2 - pz, az + pz * s * 2 - px, bx + pz, bz + px);
        sx = bx; sz = bz;
      }
    }
    const once = zeminSay(t);
    sonla(t);
    if (zeminSay(t) >= once - 4) {
      if (t.rng() < 0.5) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (t.g[hix(sx + dx, sz + dz)] === ZEM) t.cep.add(hix(sx + dx, sz + dz));
      return true;
    }
    t.g.set(eski);
  }
  return false;
}
/**
 * ✂️ UZUN DÜZ KENARI BOZ (kullanıcı, 21 Kasım 2026: kenarlar "cetvelle çizilmiş" gibi durmasın). 7+ hücrelik
 * dümdüz zemin-kaya kenarında birkaç hücrede bir: kayaya 3-5 enli, 1-2 derin GİRİNTİ (arkasında en az 2 kaya
 * kalır, başka zemine delinmez) ya da zemine 1-2 hücrelik ÇIKINTI (zemin orada en az 5 derin). Kazılmış
 * (bilerek düz) parçalar bundan SONRA eklenir. Sonunda `sonla` (dar kalan hücreleri temizler).
 */
function kenarBoz(t: Taslak) {
  const { gen, der } = MAGARA, g = t.g, rng = t.rng;
  const deg = (x: number, z: number) => (x >= 0 && z >= 0 && x < gen && z < der ? g[hix(x, z)] : DUV);
  const oyulur = (x: number, z: number) => x >= 1 && z >= 1 && x < gen - 1 && z < der - 1 && t.icinde(x, z) && g[hix(x, z)] === DUV;
  const kosular: Array<{ x: number; z: number; ux: number; uz: number; wx: number; wz: number; L: number }> = [];
  for (const [wx, wz] of K4) {
    const ux = wz ? 1 : 0, uz = wx ? 1 : 0, hatSay = ux ? der : gen, boy = ux ? gen : der;
    for (let h = 0; h < hatSay; h++) {
      let bas = -1;
      for (let s = 0; s <= boy; s++) {
        const x = ux ? s : h, z = ux ? h : s;
        const ok = s < boy && deg(x, z) === ZEM && deg(x + wx, z + wz) === DUV;
        if (ok && bas < 0) bas = s;
        if (!ok && bas >= 0) {
          if (s - bas >= 7) kosular.push({ x: ux ? bas : h, z: ux ? h : bas, ux, uz, wx, wz, L: s - bas });
          bas = -1;
        }
      }
    }
  }
  for (const k of kosular) {
    for (let p = Math.floor(rng() * 3); p < k.L - 1;) {
      const x = k.x + k.ux * p, z = k.z + k.uz * p;
      if (giriseYakin(x, z, 5)) { p += 2; continue; }
      const n = Math.min(3 + Math.floor(rng() * 3), k.L - p), dp = rng() < 0.4 ? 2 : 1;
      let oldu = false;
      if (n >= 3 && rng() < 0.6) {
        let uygun = true;
        for (let q = 0; q < n && uygun; q++) for (let j = 1; j <= dp + 2; j++) {
          const a = x + k.ux * q + k.wx * j, b = z + k.uz * q + k.wz * j;
          if (j <= dp ? !oyulur(a, b) : deg(a, b) !== DUV) { uygun = false; break; }
        }
        if (uygun) {
          for (let q = 0; q < n; q++) for (let j = 1; j <= dp; j++) g[hix(x + k.ux * q + k.wx * j, z + k.uz * q + k.wz * j)] = ZEM;
          oldu = true;
        }
      }
      if (!oldu) {
        const m = 1 + Math.floor(rng() * 2), dc = rng() < 0.3 ? 2 : 1;
        let uygun = true;
        for (let q = 0; q < m && uygun; q++) for (let j = 0; j <= dc + 4; j++) {
          if (deg(x + k.ux * q - k.wx * j, z + k.uz * q - k.wz * j) !== ZEM) { uygun = false; break; }
        }
        if (uygun) {
          for (let q = 0; q < m; q++) for (let j = 0; j < dc; j++) g[hix(x + k.ux * q - k.wx * j, z + k.uz * q - k.wz * j)] = DUV;
          oldu = true;
        }
      }
      p += oldu ? n + 1 + Math.floor(rng() * 3) : 1;
    }
  }
  sonla(t);
}
/** Süsler: çukur, dil, cep (sayılar [en az, en çok]). */
function susle(t: Taslak, s: { cukur?: [number, number]; dil?: [number, number]; cep?: [number, number]; bosDil?: number }) {
  const say = (p?: [number, number]) => (p ? p[0] + Math.floor(t.rng() * (p[1] - p[0] + 1)) : 0);
  for (let n = say(s.cep); n > 0; n--) cepEkle(t);
  for (let n = say(s.cukur); n > 0; n--) cukurEkle(t);
  for (let n = say(s.dil); n > 0; n--) dilEkle(t, t.rng() < (s.bosDil ?? 0.3) ? UCU : DUV);
}

/** 1 · MAĞARA: tek büyük oyuk (birbirine geçen salonlar), içinde çukur ve diller. */
function kalipMagara(t: Taslak, kucuk: boolean) {
  const a = t.a, W = a.x1 - a.x0 + 1, H = a.z1 - a.z0 + 1;
  t.blob((a.x0 + a.x1 + 1) / 2, (a.z0 + a.z1 + 1) / 2 + 1, W * 0.44, H * 0.42);
  let cx = MAGARA.giris.x + 0.5, cz = a.z1 - 2;
  const n = kucuk ? 3 : 4 + Math.floor(t.rng() * 3);
  for (let k = 0; k < n; k++) {
    t.blob(cx, cz, t.ara(kucuk ? 3.5 : 4.5, kucuk ? 5 : 8), t.ara(kucuk ? 2.8 : 3.5, kucuk ? 4 : 6));
    cx = Math.min(a.x1 - 3, Math.max(a.x0 + 4, cx + t.ara(-W * 0.3, W * 0.3)));
    cz -= t.ara(2, H * 0.3);
    if (cz < a.z0 + 3) cz = t.ara(a.z0 + 3, a.z1 - 3);
  }
  sonla(t);
  susle(t, kucuk ? { cukur: [0, 1], dil: [1, 2], bosDil: 0 } : { cukur: [1, 2], dil: [1, 3], cep: [0, 1], bosDil: 0.4 });
}
/**
 * 2 · YILAN: girişten yukarı kıvrıla kıvrıla çıkan GENİŞ, yamuk yumuk yol (kullanıcının kuşbakışı maden
 * resmi, 21 Kasım 2026: bantlar düz değil, dönemeçler salon, kenarlar girintili). Yapı:
 *  · Her bant bir EĞRİ omurga (iki dalganın toplamı); yolun yarı eni omurga boyunca değişir (en ~4-7).
 *  · Dönemeç: bükülerek yukarı çıkan geçit + genişleyen salon; dönemeç ayak izinin kenarında ya da içeride.
 *  · Bantlar arası kaya şeridi de eğri ve değişken kalın (2-4+), dönemeç ucunda yuvarlanır.
 *  · Kenar: omurgaya uzaklık + iki gürültü (girinti/çıkıntı). Kör kollar: girişin öbür yanı ve içeride
 *    kalan dönemeçlerin dışı (ucunda cep). Yolun sonu merdiven salonu.
 */
function kalipYilan(t: Taslak) {
  const a = t.a, W = a.x1 - a.x0 + 1, gx = MAGARA.giris.x + 0.5, rng = t.rng;
  const R = rng() < 0.25 ? 4 : 3;
  const rMin = R === 4 ? 2 : 2.1, rMax = R === 4 ? 2.8 : 3.6;
  const L1 = a.z1 - 2.2, ust = a.z0 + rMax + 0.3, ara = (L1 - ust) / (R - 1);
  const nR = gurultu(rng, 4), nS = gurultu(rng, 5), nT = gurultu(rng, 3), nE = gurultu(rng, 2.2), nK = gurultu(rng, 3.4), nD = gurultu(rng, 2);
  // Omurgalar: bant k'nın z'si x'e göre (iki dalga). İlk bant girişe yakın kalır.
  const omurga = Array.from({ length: R }, (_, k) => {
    const lv = L1 - k * ara + (k > 0 && k < R - 1 ? t.ara(-0.5, 0.5) : 0);
    const A = k === 0 ? t.ara(0.4, 1) : R === 4 ? t.ara(0.5, 1) : t.ara(1, 2);
    const w = 6.283 / t.ara(9, 16), f = rng() * 6.283, B = t.ara(0.15, 0.45), f2 = rng() * 6.283;
    return (x: number) => lv + A * Math.sin(x * w + f) + B * Math.sin(x * w * 2.3 + f2);
  });
  const yariEn = (k: number, x: number) => rMin + (rMax - rMin) * Math.min(1, Math.max(0, 0.5 + 0.9 * nR(x, 3 + k * 7)));
  // Uzaklık alanı: her hücrede (omurgaya uzaklık - yarı en) en küçüğü; `cekirdek` yol omurgasına salt uzaklık
  // (çekirdek ~1.6 hep açık kalır: gürültü ve kaya şeridi yolu 3'ün altına daraltamaz).
  const N = MAGARA.gen * MAGARA.der, alan = new Float32Array(N).fill(99), cekirdek = new Float32Array(N).fill(99);
  const iz = (x: number, z: number, r: number, yol = false) => {
    for (let zz = Math.floor(z - r - 1); zz <= Math.ceil(z + r + 1); zz++) for (let xx = Math.floor(x - r - 1); xx <= Math.ceil(x + r + 1); xx++) {
      if (!t.icinde(xx, zz)) continue;
      const i = hix(xx, zz), u = Math.hypot(xx + 0.5 - x, zz + 0.5 - z);
      if (u - r < alan[i]) alan[i] = u - r;
      if (yol && u < cekirdek[i]) cekirdek[i] = u;
    }
  };
  const bant = (k: number, xa: number, xb: number, carp = 1) => {
    const n = Math.max(2, Math.ceil(Math.abs(xb - xa) / 0.5));
    for (let s = 0; s <= n; s++) { const x = xa + ((xb - xa) * s) / n; iz(x, omurga[k](x), yariEn(k, x) * carp, true); }
  };
  // Dönemeçler: yanlar sırayla; geniş ayak izinde dönemeç bazen içeride (dışında kaya kalır → kör kol yeri).
  const pay = Math.max(0, W - 27), ilkSag = rng() < 0.5;
  const donemec = Array.from({ length: R - 1 }, (_, k) => {
    const yan = (k % 2 === 0) === ilkSag ? 1 : -1, ic = rng() < 0.5 ? t.ara(0, pay) : 0, rT = t.ara(2.5, 3.2);
    return { yan, ic, rT, x: yan > 0 ? a.x1 + 1 - rT - 1 - ic : a.x0 + rT + 1 + ic };
  });
  const sonYan = -donemec[R - 2].yan, sonIc = rng() < 0.5 ? t.ara(0, pay) : 0;
  const sx = sonYan > 0 ? a.x1 + 1 - 4.6 - sonIc : a.x0 + 4.6 + sonIc, sz = omurga[R - 1](sx);
  // Bantlar.
  bant(0, gx, donemec[0].x);
  for (let k = 1; k < R; k++) bant(k, donemec[k - 1].x, k < R - 1 ? donemec[k].x : sx);
  // Kör kol: ilk bandın öbür yanı.
  const kolYan = -donemec[0].yan, kolSiniri = kolYan > 0 ? a.x1 - 3 : a.x0 + 3;
  const kolSon = gx + kolYan * t.ara(6, Math.max(7, Math.abs(kolSiniri - gx)));
  bant(0, gx, kolSon, 0.85);
  // Dönemeç: bükülerek yukarı çıkan geçit + genişleyen salon.
  for (let k = 0; k < R - 1; k++) {
    const d = donemec[k], z0 = omurga[k](d.x), z1 = omurga[k + 1](d.x), bk = d.yan * t.ara(0.8, 2.2);
    for (let s = 0; s <= 24; s++) {
      const u = s / 24;
      iz(d.x + 4 * u * (1 - u) * bk, z0 + (z1 - z0) * u, d.rT, true);
    }
    const mz = (z0 + z1) / 2 + t.ara(-1.2, 1.2);
    iz(d.x - d.yan * t.ara(0.5, 2), mz, t.ara(3.6, R === 4 ? 4.2 : 5));
    if (rng() < 0.7) iz(d.x - d.yan * t.ara(2.5, 4.5), mz + t.ara(-2.5, 2.5), t.ara(2.4, 3.4));
  }
  // Yolun sonu: merdiven salonu (iki daire, yamuk).
  iz(sx, sz, t.ara(3.6, 4.6));
  iz(sx - sonYan * t.ara(1.5, 3.5), sz + t.ara(-1.5, 1.5), t.ara(2.6, 3.6));
  // Zemin: alan + iki gürültü → kenar girintili çıkıntılı (±1.4 hücre); çekirdek hep açık.
  const acik = (i: number, px: number, pz: number) => cekirdek[i] <= 1.6 || alan[i] - 0.25 + 0.85 * nE(px, pz) + 0.55 * nK(px, pz) <= 0;
  for (let z = a.z0; z <= a.z1; z++) for (let x = a.x0; x <= a.x1; x++) if (acik(hix(x, z), x + 0.5, z + 0.5)) t.g[hix(x, z)] = ZEM;
  if (rng() < 0.6) for (const i of t.blob(kolSon, omurga[0](kolSon) - 0.5, t.ara(2.3, 3), t.ara(2, 2.6))) t.cep.add(i);
  // İçeride kalan dönemecin dışı: kör kol + cep.
  for (let k = 0; k < R - 1; k++) {
    const d = donemec[k], kenar = d.yan > 0 ? a.x1 - 2.6 : a.x0 + 3.6;
    if ((kenar - d.x) * d.yan < 4 || rng() < 0.3) continue;
    const mz = (omurga[k](d.x) + omurga[k + 1](d.x)) / 2 + t.ara(-2, 2);
    t.yol([[d.x, mz], [(d.x + kenar) / 2, mz + t.ara(-1.5, 1.5)], [kenar, mz + t.ara(-2, 2)]], t.ara(1.7, 2.1));
    for (const i of t.blob(kenar, mz, t.ara(2.2, 2.8), t.ara(2.2, 2.8))) t.cep.add(i);
  }
  // Bantlar arası kaya şeridi: iki omurganın ortası (+ kıvrım), kalınlık değişken (en az 1, çoğu 2-4),
  // kenarı gürültülü, dönemeç ucunda yuvarlak. Yol çekirdeğine girmez.
  for (let k = 0; k < R - 1; k++) {
    const d = donemec[k], uc = d.x - d.yan * (d.rT + t.ara(0.6, 2)), bas = d.yan > 0 ? a.x0 - 1 : a.x1 + 1;
    const h0 = R === 4 ? 0.8 : 1, h1 = R === 4 ? 0.6 : 1.2;
    for (let x = Math.floor(Math.min(bas, uc)); x <= Math.ceil(Math.max(bas, uc)); x++) {
      const px = x + 0.5, kalan = (uc - px) * d.yan;
      if (kalan < 0) continue;
      const c = (omurga[k](px) + omurga[k + 1](px)) / 2 + 0.9 * nS(px, 4 + k * 6);
      let h = h0 + h1 * (0.5 + 0.5 * nT(px, 6 + k * 5)), ic = 0.7;
      if (kalan < h) { const o = Math.sqrt(Math.max(0, h * h - (h - kalan) ** 2)) / h; h *= o; ic *= o; }
      for (let z = Math.floor(c - h - 2); z <= Math.ceil(c + h + 2); z++) {
        if (!t.icinde(x, z)) continue;
        const i = hix(x, z), u = Math.abs(z + 0.5 - c);
        if (cekirdek[i] > 1.6 && (u <= ic || u <= h + 0.8 * nD(px, z + 0.5))) t.g[i] = DUV;
      }
    }
  }
  sonla(t);
  susle(t, { cep: [0, 2], dil: [1, 2], cukur: [0, 1], bosDil: 0.3 });
  t.merdivenSuz = (i, d, uzak) => d >= 0.8 * uzak && Math.hypot(hxz(i).x + 0.5 - sx, hxz(i).z + 0.5 - sz) < 9;
}
/** 3 · NEHİR: altta giriş salonu, üstte salon(lar), arada katı kesen uçurum nehri; 1-2 köprü; merdiven öte yakada. */
function kalipNehir(t: Taslak): (x: number, z: number) => boolean {
  const a = t.a, H = a.z1 - a.z0 + 1, gx = MAGARA.giris.x + 0.5;
  const kal = t.ara(2, 4), kiyi = t.ara(3.6, 5);
  const zc0 = a.z0 + H * t.ara(0.4, 0.5), egim = t.ara(-0.16, 0.16), faz = t.rng() * 6.283, dalga = t.ara(0.5, 1.3);
  const zc = (x: number) => zc0 + egim * (x - gx) + dalga * Math.sin(x * 0.33 + faz);
  // Kıyı bandı (nehrin iki yanında geniş yol).
  const bx0 = a.x0 + Math.floor(t.ara(0, 3)), bx1 = a.x1 - Math.floor(t.ara(0, 3));
  for (let x = bx0; x <= bx1; x++) for (let z = a.z0; z <= a.z1; z++) {
    if (Math.abs(z + 0.5 - zc(x + 0.5)) <= kal / 2 + kiyi) t.g[hix(x, z)] = ZEM;
  }
  // Alt salon (giriş) ve bağlantısı.
  t.blob(gx + t.ara(-3, 3), a.z1 - t.ara(3, 4.5), t.ara(7, 10), t.ara(3.5, 5));
  const ax = gx + t.ara(-8, 8);
  t.yol([[gx, a.z1 - 1], [ax, zc(ax) + kal / 2 + 1.5]], t.ara(2, 2.6));
  // Üst salon(lar).
  const n = t.rng() < 0.5 ? 1 : 2;
  for (let k = 0; k < n; k++) {
    const ux = n === 1 ? gx + t.ara(-8, 8) : (k === 0 ? t.ara(a.x0 + 7, gx - 3) : t.ara(gx + 3, a.x1 - 6));
    const uz = a.z0 + t.ara(3.5, 5.5);
    t.blob(ux, uz, n === 1 ? t.ara(7, 10) : t.ara(5, 8), t.ara(3.2, 4.6));
    t.yol([[ux, uz], [ux + t.ara(-3, 3), zc(ux) - kal / 2 - 1.5]], t.ara(2, 2.6));
  }
  // Nehir (yarım ya da boydan boya) ve köprüler.
  const yarim = t.rng() < 0.35, soldan = t.rng() < 0.5;
  const nx0 = yarim && !soldan ? Math.round(bx0 + (bx1 - bx0) * t.ara(0.3, 0.45)) : bx0;
  const nx1 = yarim && soldan ? Math.round(bx0 + (bx1 - bx0) * t.ara(0.55, 0.7)) : bx1;
  const kopruler: number[] = [];
  const kopruSay = yarim ? (t.rng() < 0.5 ? 1 : 0) : t.rng() < 0.5 ? 1 : 2;
  for (let dene = 0; kopruler.length < kopruSay && dene < 40; dene++) {
    const k = Math.floor(t.ara(nx0 + 3, nx1 - 6));
    if (kopruler.every((o) => Math.abs(o - k) >= 8)) kopruler.push(k);
  }
  for (let x = nx0; x <= nx1; x++) {
    if (kopruler.some((k) => x >= k && x < k + 4)) continue;
    for (let z = a.z0; z <= a.z1; z++) {
      const i = hix(x, z);
      if (t.g[i] === ZEM && Math.abs(z + 0.5 - zc(x + 0.5)) < kal / 2) t.g[i] = UCU;
    }
  }
  sonla(t);
  susle(t, { cep: [1, 2], dil: [0, 1], bosDil: 0 });
  const ote = (x: number, z: number) => z + 0.5 < zc(x + 0.5) - kal / 2;
  t.merdivenSuz = (i, d, uzak) => { const p = hxz(i); return ote(p.x, p.z) && d >= 0.55 * uzak && d <= 0.8 * uzak; };
  return ote;
}
/**
 * 4 · ODALAR (kullanıcı, 21 Kasım 2026, iki hâl resimle gösterildi: *"Odalara ayır."*): AYRI odalar ve aralarında
 * boğaz gibi geçitler; çocuk bir odadan çıkıp boğazdan geçip ötekine girer. Geniş salonlu `magara`dan belirgin farklı.
 *  · 4-6 oda, boyları farklı (bir büyük, birkaç orta, bir iki küçük); çoğu kenarı dalgalı doğal oyuk, ara sıra biri
 *    düz kenarlı (kazılmış). Odalar birbirine değmez: planda arada en az 3 hücre kaya (kenar girintisi 2'ye indirebilir).
 *  · Geçit 3 geniş, 3-9 uzun; düz, tek basamaklı (hafif kıvrık) ya da tek dirsekli. Başka odaya ve geçide 2 hücreden
 *    yaklaşmaz, içinde 4×4 açık kare yok (doldurmanın geçit kuralı: öbek konmaz, yalnız tek tük taş).
 *  · Bağlantı: kısa geçitlerden ağaç + en az bir fazla geçit (halka). Tek geçitli küçük oda kör uç: cep (zengin öbek).
 *  · Giriş odası alt ortada; açık merdiven girişten uzak bir odada (geçitte, cepte değil). Ara sıra bir odada çukur.
 *  · Geçitlere öbek konmadığından kırılabilirler odalarda toplanır: oda zemininin %22'sini geçmez (`odaZeminPayi`).
 */
function kalipOdalar(t: Taslak) {
  for (let tur = 0; tur < 10; tur++) {
    t.g.fill(DUV); t.cep.clear(); t.tasYok.clear(); t.merdivenSuz = null;
    if (odalarKur(t)) return;
  }
  t.g.fill(DUV);                                     // kurulamadı: zemin yok, `katUretHam` başka tohumla dener
}
/** Oda boyları (yarıçap aralıkları): büyük, orta, küçük. Küçük oda da 5×5 açık kare taşır. */
const ODA_BOY: ReadonlyArray<{ rx: readonly [number, number]; rz: readonly [number, number] }> = [
  { rx: [7.5, 9], rz: [5.4, 6.6] },
  { rx: [5.2, 6.4], rz: [4, 5] },
  { rx: [3.4, 4], rz: [3, 3.6] },
];
/** Kaynak hücrelere Chebyshev uzaklığı (8 komşulu yayılma; kaya sayılmaz), en çok 60; ulaşılmayan 255. */
function cebUzaklik(kaynak: readonly number[]): Uint8Array {
  const { gen, der } = MAGARA, d = new Uint8Array(gen * der).fill(255), q = kaynak.slice();
  for (const i of q) d[i] = 0;
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % gen, z = (i / gen) | 0;
    if (d[i] >= 60) continue;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const a = x + dx, b = z + dz;
      if (a < 0 || b < 0 || a >= gen || b >= der) continue;
      const j = hix(a, b);
      if (d[j] === 255) { d[j] = d[i] + 1; q.push(j); }
    }
  }
  return d;
}
/**
 * Oda biçimi (ızgaraya yazmaz): kenarı dalgalı elips (`blob` ile aynı kural), çoğu zaman yanına taşan bir yumru
 * (oda yamuk yumuk olsun, düz elips değil) ya da düz kenarlı dikdörtgen (kazılmış). Ayak izinden `kirp` hücreden
 * çok taşarsa ya da `engel`e değerse null (taşan atılır; giriş odası alt kenara dayanır).
 */
function odaSekli(t: Taslak, cx: number, cz: number, rx: number, rz: number, duz: boolean, kirp: number, engel?: Uint8Array): number[] | null {
  const out = new Set<number>();
  let tasan = 0;
  const al = (x: number, z: number) => {
    if (!t.icinde(x, z)) return ++tasan <= kirp;
    const i = hix(x, z);
    if (engel?.[i]) return false;
    out.add(i); return true;
  };
  if (duz) {
    const w = Math.round(rx * 1.7), d = Math.round(rz * 1.7), x0 = Math.round(cx - w / 2), z0 = Math.round(cz - d / 2);
    for (let z = z0; z < z0 + d; z++) for (let x = x0; x < x0 + w; x++) if (!al(x, z)) return null;
    return [...out];
  }
  const r = t.rng;
  const elips = (ex: number, ez: number, ax: number, az: number): boolean => {
    const f0 = r() * 6.283, f1 = r() * 6.283, a0 = 0.1 + r() * 0.12, a1 = 0.05 + r() * 0.08;
    const ic = (1 - a0 - a1) ** 2, dis = (1 + a0 + a1) ** 2;
    for (let z = Math.floor(ez - az * 1.4); z <= Math.ceil(ez + az * 1.4); z++) for (let x = Math.floor(ex - ax * 1.4); x <= Math.ceil(ex + ax * 1.4); x++) {
      const dx = (x + 0.5 - ex) / ax, dz = (z + 0.5 - ez) / az, u = dx * dx + dz * dz;
      if (u > dis) continue;
      if (u > ic) {
        const th = Math.atan2(dz, dx), s = 1 + a0 * Math.sin(3 * th + f0) + a1 * Math.sin(5 * th + f1);
        if (u > s * s) continue;
      }
      if (!al(x, z)) return false;
    }
    return true;
  };
  if (!elips(cx, cz, rx, rz)) return null;
  // Yumru: odanın bir yanına taşan küçük oyuk (yarı yarıya yatay ya da dikey).
  if (r() < 0.65) {
    const yatay = r() < 0.6, y = r() < 0.5 ? -1 : 1;
    const ex = cx + (yatay ? y * rx * t.ara(0.5, 0.75) : rx * t.ara(-0.4, 0.4)), ez = cz + (yatay ? rz * t.ara(-0.4, 0.4) : y * rz * t.ara(0.5, 0.75));
    if (!elips(ex, ez, rx * t.ara(0.4, 0.6), rz * t.ara(0.5, 0.7))) return null;
  }
  return [...out];
}
/**
 * Geçit biçimleri (3 geniş dikdörtgen şeritler): düz, tek basamaklı, tek dirsekli (iki yönden). Izgara dışına taşan
 * atılır. `yan`: basamağın iki yanındaki 4'er hücre (biri tamamen açıksa basamakla 4×4 açık kare olur: geçit sayılmaz).
 */
function gecitSekilleri(ia: number, ib: number): Array<{ c: number[]; yan: number[][] }> {
  const { gen, der } = MAGARA, { x: ax, z: az } = hxz(ia), { x: bx, z: bz } = hxz(ib);
  const dx = bx - ax, dz = bz - az, sx = Math.sign(dx), sz = Math.sign(dz), out: Array<{ c: number[]; yan: number[][] }> = [];
  const yap = (dik: ReadonlyArray<readonly [number, number, number, number]>, yan: number[][] = []) => {
    const s = new Set<number>();
    for (const [x0, z0, x1, z1] of dik) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) {
      if (x < 1 || z < 1 || x > gen - 2 || z > der - 2) return;
      s.add(hix(x, z));
    }
    out.push({ c: [...s], yan });
  };
  /** Basamak bloğunun (3 × 4) iki yanı: `dik` ise yan sütunlar, değilse yan satırlar. */
  const yanlar = (m: number, r0: number, dik: boolean) => [m - 2, m + 2].map((k) => [0, 1, 2, 3].map((j) => (dik ? hix(k, r0 + j) : hix(r0 + j, k))));
  if (Math.abs(dz) <= 1 && Math.abs(dx) >= 5) {
    // Basamak bir hücre: iki şerit 3 sütun üst üste biner (3×4 açık blok; kendi başına 4×4 kare olmaz).
    const xm = Math.round((ax + bx) / 2);
    if (dz === 0) yap([[ax, az - 1, bx, az + 1]]);
    else yap([[ax, az - 1, xm + sx, az + 1], [xm - sx, bz - 1, bx, bz + 1]], yanlar(xm, Math.min(az, bz) - 1, true));
  }
  if (Math.abs(dx) <= 1 && Math.abs(dz) >= 5) {
    const zm = Math.round((az + bz) / 2);
    if (dx === 0) yap([[ax - 1, az, ax + 1, bz]]);
    else yap([[ax - 1, az, ax + 1, zm + sz], [bx - 1, zm - sz, bx + 1, bz]], yanlar(zm, Math.min(ax, bx) - 1, false));
  }
  if (Math.abs(dx) >= 3 && Math.abs(dz) >= 3) {
    // Tek dirsek; köşe tam 3×3 (şerit köşeden bir hücre öteye uzar).
    yap([[ax, az - 1, bx + sx, az + 1], [bx - 1, az - sz, bx + 1, bz]]);
    yap([[ax - 1, az, ax + 1, bz + sz], [ax - sx, bz - 1, bx, bz + 1]]);
  }
  return out;
}
/** ÇUKUR (odalar): odanın ortasında küçük uçurum lekesi; her yanında en az 3 hücre zemin kalır (çevresi dolaşılır). */
function odaCukuru(t: Taslak, hucre: readonly number[]): boolean {
  const g = t.g, duvar: number[] = [];
  for (let i = 0; i < g.length; i++) if (g[i] !== ZEM) duvar.push(i);
  const kaya = cebUzaklik(duvar);
  const aday = hucre.filter((i) => g[i] === ZEM && kaya[i] >= 5 && !giriseYakin(i % MAGARA.gen, (i / MAGARA.gen) | 0, 8));
  for (let dene = 0; dene < 8 && aday.length; dene++) {
    const c = aday[Math.floor(t.rng() * aday.length)], eski = g.slice(), once = zeminSay(t);
    const yeni = t.blob((c % MAGARA.gen) + 0.5, ((c / MAGARA.gen) | 0) + 0.5, t.ara(1.2, 2), t.ara(1, 1.7), UCU, true);
    if (yeni.length >= 4 && yeni.every((j) => kaya[j] >= 4) && sonla(t) >= once - yeni.length - 4) return true;
    g.set(eski);
  }
  return false;
}
/**
 * Odalar katını bir kez kurmayı dener (olmazsa false). Odalar sırayla yerleşir ve her yeni oda YERLEŞİRKEN bir
 * geçitle eskilerden birine bağlanır (bağlanamayan yer seçilmez): kat hep tek parça, oda boşa düşmez.
 */
function odalarKur(t: Taslak): boolean {
  const { gen, der, giris } = MAGARA, a = t.a, rng = t.rng, g = t.g, N = gen * der;
  const basik = a.z1 - a.z0 < 26;
  const n = basik ? 4 + Math.floor(rng() * 2) : rng() < 0.15 ? 4 : 5 + Math.floor(rng() * 2);
  const kucukSay = n >= 5 && rng() < 0.5 ? 2 : 1;
  // Boy sırası: giriş odası (orta), büyük, ortalar, küçükler (sığması zor olan önce).
  const boylar = [1, 0, ...Array<number>(n - 2 - kucukSay).fill(1), ...Array<number>(kucukSay).fill(2)];
  const duzSira = rng() < 0.35 ? 2 + Math.floor(rng() * (n - 2)) : -1;
  const sahip = new Int8Array(N).fill(-1);
  const oda: Array<{ hucre: number[]; boy: number; duz: boolean }> = [];
  const odaUz: Uint8Array[] = [], cekirdek: number[][] = [];
  const gecitNo = new Int16Array(N).fill(-1), gecitYakin = new Uint8Array(N), engel = new Uint8Array(N);
  let gecitSay = 0;
  const derece: number[] = [], bagli = new Set<number>();

  // ---- Geçit (3 geniş şerit) seçimi ----
  /** Geçidin kaya boyu (hücre/3); kurala uymuyorsa null. */
  const olc = (c: number[], yan: number[][], p: number, q: number): number | null => {
    let kaya = 0, yakinP = 0, yakinQ = 0, bitisikP = 0, bitisikQ = 0;
    for (const i of c) {
      const s = sahip[i];
      if (s === p || s === q) continue;
      if (s >= 0 || engel[i] || gecitYakin[i] || !t.icinde(i % gen, (i / gen) | 0)) return null;
      kaya++;
      if (odaUz[p][i] <= 2) yakinP++;
      if (odaUz[q][i] <= 2) yakinQ++;
      if (odaUz[p][i] <= 1) bitisikP++;
      if (odaUz[q][i] <= 1) bitisikQ++;
    }
    // Odanın yanına yapışıp boyunca yürümesin: odaya bitişik kaya hücresi ağız kadar (3-5), 2 hücre yakın olan
    // iki dilim kadar; boy 3-9.
    if (yakinP > 10 || yakinQ > 10 || bitisikP > 5 || bitisikQ > 5) return null;
    // Basamak odanın ağzına düşüp onunla 4×4 açık kare kurmasın (orası geçit sayılmaz, öbek konurdu).
    if (yan.length) {
      const s = new Set(c), acik = (j: number) => s.has(j) || g[j] === ZEM || sahip[j] === p || sahip[j] === q;
      if (yan.some((l) => l.every(acik))) return null;
    }
    const boy = kaya / 3;
    return boy >= 3 && boy <= 9.5 ? boy : null;
  };
  /** Uca en yakın 6 çekirdek; `genis`te (halka) biraz daha uzaktan 6 tane daha (yakın ağız başka geçitle dolu olabilir). */
  const uclar = (liste: number[], u: Uint8Array, genis: boolean) => {
    const s = liste.slice().sort((i, j) => u[i] - u[j] || i - j);
    if (!genis || s.length <= 6) return s.slice(0, 6);
    const sinir = u[s[0]] + 5;
    const uzak = s.slice(6).filter((i) => u[i] <= sinir);
    const adim = Math.max(1, Math.floor(uzak.length / 6));
    return [...s.slice(0, 6), ...uzak.filter((_, k) => k % adim === 0).slice(0, 6)];
  };
  const enIyiGecit = (p: number, q: number, genis = false): number[] | null => {
    // Engel: öbür odalara 2 hücre kayadan yakın yer (başka geçide yakınlık `gecitYakin`).
    const R = oda.length;
    for (let i = 0; i < N; i++) { let e = 0; for (let k = 0; k < R && !e; k++) if (k !== p && k !== q && odaUz[k][i] < 3) e = 1; engel[i] = e; }
    const A = uclar(cekirdek[p], odaUz[q], genis), B = uclar(cekirdek[q], odaUz[p], genis);
    const hedef = t.ara(3.5, 6.5);
    let en: number[] | null = null, enP = Infinity;
    for (const ia of A) for (const ib of B) for (const { c, yan } of gecitSekilleri(ia, ib)) {
      const boy = olc(c, yan, p, q);
      if (boy === null) continue;
      const puan = Math.abs(boy - hedef) + rng() * 1.5;
      if (puan < enP) { enP = puan; en = c; }
    }
    return en;
  };
  const gecitKaz = (c: number[], p: number, q: number) => {
    for (const i of c) {
      g[i] = ZEM;
      if (sahip[i] >= 0) continue;
      gecitNo[i] = gecitSay;
      const x = i % gen, z = (i / gen) | 0;
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        const u = x + dx, v = z + dz;
        if (u >= 0 && v >= 0 && u < gen && v < der) gecitYakin[hix(u, v)] = 1;
      }
    }
    gecitSay++; derece[p]++; derece[q]++; bagli.add(p * 8 + q);
  };
  const odaKaydet = (h: number[], boy: number, duz: boolean) => {
    const k = oda.length;
    for (const i of h) sahip[i] = k;
    oda.push({ hucre: h, boy, duz }); odaUz.push(cebUzaklik(h)); derece.push(0);
    // Çekirdek: 3×3'ü tamamen kendi odasında olan hücre (geçit buradan başlar, ağzı daralmaz).
    cekirdek.push(h.filter((i) => {
      const x = i % gen, z = (i / gen) | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (sahip[hix(x + dx, z + dz)] !== k) return false;
      return true;
    }));
  };
  /** Oda en az bir 5×5 açık kare taşır (küçük oda da "oda": içinde dolaşılır, geçitten ayırt edilir). */
  const besBes = (h: number[]) => {
    const s = new Set(h);
    return h.some((i) => {
      if (i % gen > gen - 5) return false;
      for (let dz = 0; dz < 5; dz++) for (let dx = 0; dx < 5; dx++) if (!s.has(i + dx + dz * gen)) return false;
      return true;
    });
  };
  const odaSil = () => { for (const i of oda[oda.length - 1].hucre) sahip[i] = -1; oda.pop(); odaUz.pop(); cekirdek.pop(); derece.pop(); };
  /** Son odayı en yakın eski odalardan birine bağla (aralık 12'ye kadar). */
  const yeniBagla = (): boolean => {
    const q = oda.length - 1, yakinlar: Array<[number, number]> = [];
    for (let p = 0; p < q; p++) {
      let m = 255;
      for (const i of oda[q].hucre) m = Math.min(m, odaUz[p][i]);
      if (m <= 12) yakinlar.push([m, p]);
    }
    yakinlar.sort((e, f) => e[0] - f[0] || e[1] - f[1]);
    for (const [, p] of yakinlar.slice(0, 3)) { const c = enIyiGecit(p, q); if (c) { gecitKaz(c, p, q); return true; } }
    return false;
  };

  // ---- 1) Odalar ----
  // Yeni oda öbür odalara en az 3 hücre kaya (uzaklık ≥ 4), geçitlere en az 2 hücre kaya bırakır.
  let uz = cebUzaklik([]);
  const yakin = new Uint8Array(N);
  for (let k = 0; k < boylar.length; k++) {
    let boy = boylar[k];
    const ilk = k === 0, duz = k === duzSira;
    for (let i = 0; i < N; i++) yakin[i] = uz[i] < 4 || gecitYakin[i] ? 1 : 0;
    // Aday odalar: komşusuna uzaklığı odanın hedefine (4-6: geçit 3-5) yakın, ayak izinin kenarına yaslanan
    // (ortada yer harcamaz); büyük oda girişten uzağı sever (kat yukarı doğru dolar).
    const hedefAra = 4 + Math.floor(rng() * 3);
    const merkezler = (B: typeof ODA_BOY[number]) => {
      const out: number[] = [], r0 = Math.min(B.rx[0], B.rz[0]), r1 = Math.max(B.rx[1], B.rz[1]);
      for (let z = Math.ceil(a.z0 + B.rz[0] * 0.8); z <= a.z1 - B.rz[0] * 0.8; z++) for (let x = Math.ceil(a.x0 + B.rx[0] * 0.8); x <= a.x1 - B.rx[0] * 0.8; x++) {
        const u = uz[hix(x, z)];
        if (u >= 4 + Math.floor(0.45 * r0) && u <= 10 + 1.4 * r1) out.push(hix(x, z));
      }
      return out;
    };
    let aday = ilk ? [] : merkezler(ODA_BOY[boy]);
    const secenek: Array<{ h: number[]; p: number; boy: number }> = [];
    for (let dene = 0; dene < 160 && secenek.length < (ilk ? 1 : 16); dene++) {
      if (dene === 100 && boy < 2 && !secenek.length) { boy++; if (!ilk) aday = merkezler(ODA_BOY[boy]); }  // sığmıyorsa bir boy küçük
      if (!ilk && !aday.length) continue;
      const B = ODA_BOY[boy], rx = t.ara(B.rx[0], B.rx[1]), rz = t.ara(B.rz[0], B.rz[1]);
      const m = ilk ? 0 : aday[Math.floor(rng() * aday.length)];
      const cx = ilk ? giris.x + 0.5 + t.ara(-3, 3) : (m % gen) + rng();
      const cz = ilk ? a.z1 + 1 - rz * t.ara(0.75, 0.9) : ((m / gen) | 0) + rng();
      const h = odaSekli(t, cx, cz, rx, rz, duz, ilk ? 99 : duz ? 0 : 6, yakin);
      if (!h || h.length < 25 || !besBes(h)) continue;
      if (ilk) {
        // Girişin açık koridoru (`sonla`: alttan 4 sıra) odaya 3 genişle girsin.
        const s = new Set(h);
        if ([-1, 0, 1].every((dx) => s.has(hix(giris.x + dx, der - 6)))) secenek.push({ h, p: 0, boy });
        continue;
      }
      let enAz = 255;
      for (const i of h) enAz = Math.min(enAz, uz[i]);
      if (enAz > 8) continue;
      let kx0 = gen, kx1 = 0, kz0 = der, kz1 = 0;
      for (const i of h) { const x = i % gen, z = (i / gen) | 0; kx0 = Math.min(kx0, x); kx1 = Math.max(kx1, x); kz0 = Math.min(kz0, z); kz1 = Math.max(kz1, z); }
      const kenar = Math.min(kx0 - a.x0, a.x1 - kx1) + Math.min(kz0 - a.z0, a.z1 - kz1);
      secenek.push({ h, boy, p: Math.abs(enAz - hedefAra) + 0.35 * kenar + rng() * 0.8 + (boy === 0 ? ((cz - a.z0) / (a.z1 - a.z0)) * 3 : 0) });
    }
    secenek.sort((e, f) => e.p - f.p);
    // En iyi birkaç adaydan bir geçitle bağlanabilen ilki.
    let oldu = false;
    for (const s of secenek.slice(0, 4)) {
      odaKaydet(s.h, s.boy, duz);
      if (ilk || yeniBagla()) { oldu = true; break; }
      odaSil();
    }
    if (!oldu) { if (ilk) return false; continue; }
    for (const i of oda[oda.length - 1].hucre) g[i] = ZEM;
    uz = cebUzaklik(oda.flatMap((o) => o.hucre));
  }
  const R = oda.length;
  if (R < 4) return false;
  // ---- 2) Halka: ağaçta olmayan bir (ara sıra iki) geçit; olmazsa bağlı iki oda arasına ikinci, ayrı geçit ----
  const ciftler: Array<[number, number, number]> = [];
  for (let p = 0; p < R; p++) for (let q = p + 1; q < R; q++) {
    let m = 255;
    for (const i of oda[q].hucre) m = Math.min(m, odaUz[p][i]);
    if (m <= 12) ciftler.push([p, q, m]);
  }
  ciftler.sort((e, f) => e[2] - f[2] || e[0] - f[0] || e[1] - f[1]);
  const halkaHedef = rng() < 0.3 ? 2 : 1;
  let halka = 0;
  for (const [p, q] of ciftler) {
    if (halka >= halkaHedef) break;
    if (bagli.has(p * 8 + q)) continue;
    const c = enIyiGecit(p, q, true);
    if (c) { gecitKaz(c, p, q); halka++; }
  }
  for (const [p, q] of ciftler) {
    if (halka || !bagli.has(p * 8 + q)) continue;
    const c = enIyiGecit(p, q, true);
    if (c) { gecitKaz(c, p, q); halka++; }
  }
  if (!halka) return false;
  sonla(t);
  if (oda.some((o) => o.hucre.filter((i) => g[i] === ZEM).length < o.hucre.length * 0.7)) return false;
  // ---- 3) Kenar bozma: odaların kenarı girintili; geçitler ve kazılmış oda düz kalır (kenarBoz'un oradaki işi geri alınır) ----
  const koru = new Uint8Array(N);
  const korumaya = (i: number) => {
    const x = i % gen, z = (i / gen) | 0;
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const u = x + dx, v = z + dz;
      if (u >= 0 && v >= 0 && u < gen && v < der) koru[hix(u, v)] = 1;
    }
  };
  for (let i = 0; i < N; i++) if (gecitNo[i] >= 0) korumaya(i);
  for (const o of oda) if (o.duz) for (const i of o.hucre) korumaya(i);
  const once = g.slice();
  kenarBoz(t);
  for (let i = 0; i < N; i++) if (koru[i]) g[i] = once[i];
  sonla(t);
  // ---- 4) Ara sıra bir odanın ortasında çukur (giriş odası dışında, büyükten küçüğe) ----
  if (rng() < 0.35) for (const k of oda.map((_, k) => k).filter((k) => k > 0).sort((p, q) => oda[q].hucre.length - oda[p].hucre.length)) if (odaCukuru(t, oda[k].hucre)) break;
  // ---- 5) Kör uç: tek geçitli küçük oda cep olur (içine zengin öbek) ----
  let cep = 0;
  for (let k = 1; k < R && cep < 2; k++) {
    if (derece[k] !== 1 || oda[k].boy !== 2 || rng() < 0.3) continue;
    for (const i of oda[k].hucre) if (g[i] === ZEM) t.cep.add(i);
    cep++;
  }
  // ---- 6) Geçitler ve ağızlarının önü (1 hücre) taşsız: doldurmanın 4×4 kuralı ağızdaki hücreyi oda sayıp odanın
  //         öbeğini oraya taşırıyor, ağzı tıkıyordu ----
  for (let i = 0; i < N; i++) {
    if (gecitNo[i] < 0 || g[i] !== ZEM) continue;
    const x = i % gen, z = (i / gen) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (g[hix(x + dx, z + dz)] === ZEM) t.tasYok.add(hix(x + dx, z + dz));
  }
  // ---- 7) Merdiven (açık katta): giriş odası dışında, girişten uzak bir odada; geçitte ve cepte değil ----
  t.merdivenSuz = (i, d, uzak) => sahip[i] > 0 && !t.cep.has(i) && d >= 0.6 * uzak;
  return true;
}
/** 5 · KOVUK: küçük, sıcak kat; az taş, hızlı geçilir. */
function kalipKovuk(t: Taslak) {
  const a = t.a, W = a.x1 - a.x0 + 1, H = a.z1 - a.z0 + 1;
  const mx = (a.x0 + a.x1 + 1) / 2, mz = (a.z0 + a.z1 + 1) / 2;
  const duz = t.rng() < 0.35;
  if (duz) {
    // Düz kenarlı küçük oda (kazılmış), bir köşesi doğal oyuk.
    kaz(t, a.x0 + 1, a.z0 + 1, a.x1 - 1, a.z1);
    t.blob(t.rng() < 0.5 ? a.x0 + 2 : a.x1 - 1, a.z0 + 2, W * 0.2, H * 0.22);
  } else {
    t.blob(mx, mz + 0.5, W * 0.46, H * 0.44);
    t.blob(mx + (t.rng() < 0.5 ? -1 : 1) * W * 0.25, a.z0 + H * 0.3, W * 0.22, H * 0.22);
  }
  sonla(t);
  if (!duz) kenarBoz(t);
  susle(t, { cukur: [0, 1], dil: [0, 1], bosDil: 0.5 });
}

/** Normal katın ayak izi + kalıbı (tohumlu). Nehirde merdivenin öte yakada olması da sınanır. */
function kalipKur(bicim: KatKalibi, kat: number, rng: () => number): Taslak {
  const ara = (p: number, q: number) => p + rng() * (q - p);
  let t: Taslak;
  if (bicim === "magara") {
    const kucuk = kat <= 3, basik = !kucuk && rng() < 0.25;
    t = new Taslak(kucuk ? ayakKur(ara(22, 26), ara(16, 20)) : basik ? ayakKur(ara(36, 38), ara(19, 23)) : ayakKur(ara(32, 38), ara(25, 30)), rng);
    kalipMagara(t, kucuk);
  } else if (bicim === "yilan") {
    t = new Taslak(rng() < 0.4 ? ayakKur(ara(28, 31), 30) : ayakKur(ara(34, 38), 30), rng);
    kalipYilan(t);
  } else if (bicim === "nehir") {
    t = new Taslak(ayakKur(ara(34, 38), ara(26, 30)), rng);
    kalipNehir(t);
  } else if (bicim === "odalar") {
    t = new Taslak(rng() < 0.85 ? ayakKur(ara(36, 38), ara(28, 30)) : ayakKur(ara(37, 38), ara(23, 25)), rng);
    kalipOdalar(t);
    // Kenar bozma ve kazılmış oda kalıbın içinde (geçitler düz kalsın); maden koridoru eklenmez (odaları birleştirir).
    return t;
  } else {
    t = new Taslak(ayakKur(ara(16, 20), ara(12, 16)), rng);
    kalipKovuk(t);
    return t;
  }
  kenarBoz(t);
  // Ara sıra düz kenarlı (kazılmış) parçalar: katın bir kısmı düz, kalanı yamuk (tahmin: %35 ve %30).
  if (rng() < 0.35) kazilmisOdaEkle(t);
  if (rng() < 0.3) madenKoridoruEkle(t);
  return t;
}
/** Halka var mı: zeminle çevrili (ızgara kenarına değmeyen) en az 6 hücrelik kaya adası. */
function halkaVar(t: Taslak): boolean {
  const { gen, der } = MAGARA, g = t.g, gor = new Uint8Array(gen * der);
  for (let s = 0; s < g.length; s++) {
    if (g[s] !== DUV || gor[s]) continue;
    const p = [s]; gor[s] = 1;
    let kenar = false;
    for (let k = 0; k < p.length; k++) {
      const x = p[k] % gen, z = (p[k] / gen) | 0;
      if (x === 0 || z === 0 || x === gen - 1 || z === der - 1) kenar = true;
      for (const [dx, dz] of K4) {
        const a = x + dx, b = z + dz;
        if (a < 0 || b < 0 || a >= gen || b >= der) continue;
        const j = hix(a, b);
        if (!gor[j] && g[j] === DUV) { gor[j] = 1; p.push(j); }
      }
    }
    if (!kenar && p.length >= 6) return true;
  }
  return false;
}
/** Odalı katta kırılabilir / ODA zemini en çok (geçit sayılmaz). */
const ODA_DOLGU_AZAMI = 0.22;
/** Zeminin oda payı: 4×4 açık kareye giren zemin (doldurmanın geçit kuralının tersi) / bütün zemin. */
function odaZeminPayi(t: Taslak): number {
  const { gen, der } = MAGARA, g = t.g, W1 = gen + 1, S = new Int32Array(W1 * (der + 1)), oda = new Uint8Array(gen * der);
  for (let z = 0; z < der; z++) for (let x = 0; x < gen; x++) S[(z + 1) * W1 + x + 1] = (g[hix(x, z)] === ZEM ? 1 : 0) + S[z * W1 + x + 1] + S[(z + 1) * W1 + x] - S[z * W1 + x];
  for (let oz = 0; oz + 4 <= der; oz++) for (let ox = 0; ox + 4 <= gen; ox++) {
    if (S[(oz + 4) * W1 + ox + 4] - S[oz * W1 + ox + 4] - S[(oz + 4) * W1 + ox] + S[oz * W1 + ox] !== 16) continue;
    for (let z = oz; z < oz + 4; z++) for (let x = ox; x < ox + 4; x++) oda[hix(x, z)] = 1;
  }
  const z = zeminSay(t);
  return z ? oda.reduce((n, v) => n + v, 0) / z : 0;
}
/** Kalıp başına en az yürünür zemin (altında kalırsa başka tohumla yeniden kurulur). */
const KALIP_EN_AZ: Record<KatKalibi, number> = { magara: 160, yilan: 380, nehir: 300, odalar: 300, kovuk: 90 };

// ---- 🪨 Dolgu: seyrek öbekler, yıldızlı taş, merdiven, böcekler ------------------------
/**
 * Eşit adımlı şık adaylarının sırası: oyun (`sikTaslari`) eşitliği RASTGELE bozar, denetim birkaç sırayı dener
 * (artan, azalan, iki karışık) ve en kötüsünü alır.
 */
const SIK_SIRALARI: ReadonlyArray<(i: number) => number> = [(i) => i, (i) => -i, (i) => (i * 2654435761) >>> 0, (i) => (i * 40503 + 7919) % 1031];
/**
 * Yıldızlı taşın şık taşı sayısı (`sikTaslari` ile AYNI kural, n = 3), `SIK_SIRALARI`nın en kötüsü.
 * Oyun `oyuncu`yu çocuğun durduğu hücreden verir: yıldızın 8 komşusundan biri (çapraz da: `magaraOnHucre`).
 */
function sikSayisi(h: Hucre[], yildiz: number, oyuncu: number): number {
  const { gen, der } = MAGARA;
  const adim = new Map<number, number>([[oyuncu, 0]]), q = [oyuncu];
  for (let k = 0; k < q.length; k++) {
    const i = q[k], a0 = adim.get(i)!;
    if (a0 >= SIK_TAS_ADIM) continue;
    const x = i % gen, z = (i / gen) | 0;
    for (const [dx, dz] of K4) {
      const a = x + dx, b = z + dz;
      if (a < 0 || b < 0 || a >= gen || b >= der) continue;
      const j = hix(a, b);
      if (adim.has(j) || !hucreYurunur(h[j])) continue;
      adim.set(j, a0 + 1); q.push(j);
    }
  }
  const { x: yx, z: yz } = hxz(yildiz);
  const aday: Array<{ i: number; a: number }> = [];
  for (let z = Math.max(0, yz - SIK_TAS_YAKIN); z <= Math.min(der - 1, yz + SIK_TAS_YAKIN); z++) for (let x = Math.max(0, yx - SIK_TAS_YAKIN); x <= Math.min(gen - 1, yx + SIK_TAS_YAKIN); x++) {
    const i = hix(x, z), c = h[i];
    if (i === yildiz || c.tur !== "tas" || c.soru) continue;
    let en = Infinity;
    for (const [dx, dz] of K4) {
      const a = x + dx, b = z + dz;
      if (a < 0 || b < 0 || a >= gen || b >= der) continue;
      const j = hix(a, b);
      if (adim.has(j) && hucreYurunur(h[j])) en = Math.min(en, adim.get(j)!);
    }
    if (en <= SIK_TAS_ADIM) aday.push({ i, a: en });
  }
  let enAz = 3;
  for (const sira of SIK_SIRALARI) {
    aday.sort((p, r) => p.a - r.a || sira(p.i) - sira(r.i));
    const secilen = [yildiz];
    for (const c of aday) {
      if (secilen.length >= 3) break;
      const p = hxz(c.i);
      if (secilen.every((j) => { const r = hxz(j); return Math.abs(p.x - r.x) + Math.abs(p.z - r.z) >= 2; })) secilen.push(c.i);
    }
    enAz = Math.min(enAz, secilen.length);
  }
  return enAz;
}
/** Yıldızın iki şık taşı: çapraz ya da iki ötede (birbirine ve yıldıza kenardan değmez). */
const SIK_YERLERI = [[1, 1], [1, -1], [-1, 1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2]] as const;
/**
 * İki şık yeri birlikte olur mu. Çapraz şık ile ona bitişik "iki öte" şık (ör. (1,1) + (2,0)) olmaz: yıldızın
 * ÇAPRAZ komşusunda duran çocuktan uzak şıka yol yıldız ve öteki şıkla tıkanır, 4 adımı aşar (ölçüm: büyük
 * katta yıldızların ~%7'si çaprazdan 2 şıklı kalıyordu). Kalan 20 çift, yıldızın 5×5'i açıkken 8 komşudan da tutar.
 */
const sikCiftiOlur = (p: readonly [number, number], q: readonly [number, number]) =>
  !((Math.abs(p[0]) === 1) !== (Math.abs(q[0]) === 1) && Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) === 2);

interface DolguAyar {
  /** Kırılabilir / yürünür zemin. */
  oran: number;
  /** Taş ağırlığı (kristal ve cevher ağırlığı eski kattaki gibi). */
  tasAgirlik: number;
  /** Boş kalacak hücreler (arena halkası). */
  bos?: Set<number>;
  /**
   * Yıldız denetiminden ÖNCE hücrelere son eklemeler (arena: kristal halkası). Halka denetimden sonra konunca
   * şık taşlarına giden yolu kesiyordu (arena katlarında yıldızların ~%17'si 3 şıkla açılmıyordu).
   */
  sonKoy?: (h: Hucre[]) => void;
}
function doldur(t: Taslak, kat: number, bicim: KatBicimi, rng: () => number, ayar: DolguAyar): Kat {
  const { gen, der, giris } = MAGARA, g = t.g, N = gen * der;
  const h: Hucre[] = Array.from({ length: N }, (_, i) => ({ tur: (g[i] === ZEM ? "bos" : g[i] === UCU ? "ucurum" : "duvar") as HucreTur }));
  h[hix(giris.x, giris.z)] = { tur: "bos" };
  const gi = girisOnu();
  // Girişten adım uzaklığı (duvar ve uçurum dışı her şey geçilir).
  const d = new Int16Array(N).fill(-1), q = [gi];
  d[gi] = 0;
  let uzak = 0;
  for (let k = 0; k < q.length; k++) {
    const i = q[k], x = i % gen, z = (i / gen) | 0;
    for (const [dx, dz] of K4) {
      const a = x + dx, b = z + dz;
      if (a < 0 || b < 0 || a >= gen || b >= der) continue;
      const j = hix(a, b);
      if (d[j] >= 0 || g[j] !== ZEM) continue;
      d[j] = d[i] + 1; uzak = Math.max(uzak, d[j]); q.push(j);
    }
  }
  const zeminler = q.filter((i) => d[i] > 3);
  const secRast = <T,>(l: T[]) => l[Math.floor(rng() * l.length)];
  // Merdiven: girişten en uzak noktanın %55-80'i (kalıp kendi yerini isteyebilir).
  const genel = (_i: number, x: number, u: number) => x >= 0.55 * u && x <= 0.8 * u;
  let aday = zeminler.filter((i) => !t.cep.has(i) && (t.merdivenSuz ?? genel)(i, d[i], uzak));
  if (!aday.length) aday = zeminler.filter((i) => !t.cep.has(i) && genel(i, d[i], uzak));
  if (!aday.length) aday = zeminler.filter((i) => d[i] >= 0.5 * uzak);
  const m = aday.length ? secRast(aday) : q[q.length - 1];
  // 🪜 Saklı mı: yılan ve nehir HEP açık (yolun sonu / öte yaka: o katların tadı oraya yürümek); mağara, odalar,
  // kovuk yarı yarıya saklı; ilk 3 kat (öğretici), arena ve özel katlar açık. Saklıysa `m` yalnız yedek: taş
  // sayısı yetmezse (aşağıda) merdiven yine buraya açık konur.
  const sakliZar = rng();
  const sakli = kat > 3 && (bicim === "magara" || bicim === "odalar" || bicim === "kovuk") && sakliZar < 0.5;

  const ob = new Int32Array(N).fill(-1);       // öbek kimliği (dolu hücre)
  const yasak = new Uint8Array(N);
  for (const i of ayar.bos ?? []) yasak[i] = 1;
  yasak[m] = 1;
  if (!sakli) { const p = hxz(m); for (const [dx, dz] of K4) yasak[hix(p.x + dx, p.z + dz)] = 1; }
  // GEÇİT ve KÖPRÜ (3 geniş geçit kuralı taşla da daralmasın): 4×4 açık karenin içine girmeyen zemin ve iki
  // yanında (4 hücrede) uçurum olan zemin. Buraya öbek konmaz, yalnız tek tük taş (adım 4). Cep içi sayılmaz.
  const gecit = new Uint8Array(N);
  {
    const W1 = gen + 1, S = new Int32Array(W1 * (der + 1));
    for (let z = 0; z < der; z++) for (let x = 0; x < gen; x++) S[(z + 1) * W1 + x + 1] = (g[hix(x, z)] === ZEM ? 1 : 0) + S[z * W1 + x + 1] + S[(z + 1) * W1 + x] - S[z * W1 + x];
    const kare = (ox: number, oz: number) => ox >= 0 && oz >= 0 && ox + 4 <= gen && oz + 4 <= der
      && S[(oz + 4) * W1 + ox + 4] - S[oz * W1 + ox + 4] - S[(oz + 4) * W1 + ox] + S[oz * W1 + ox] === 16;
    const ucuVar = (x: number, z: number, dx: number, dz: number) => {
      for (let s = 1; s <= 4; s++) {
        const a = x + dx * s, b = z + dz * s;
        if (a < 0 || b < 0 || a >= gen || b >= der) return false;
        const v = g[hix(a, b)];
        if (v === UCU) return true;
        if (v !== ZEM) return false;
      }
      return false;
    };
    for (let i = 0; i < N; i++) {
      if (g[i] !== ZEM || t.cep.has(i)) continue;
      const x = i % gen, z = (i / gen) | 0;
      let genis = false;
      for (let oz = z - 3; oz <= z && !genis; oz++) for (let ox = x - 3; ox <= x; ox++) if (kare(ox, oz)) { genis = true; break; }
      if (!genis || (ucuVar(x, z, 1, 0) && ucuVar(x, z, -1, 0)) || (ucuVar(x, z, 0, 1) && ucuVar(x, z, 0, -1))) gecit[i] = 1;
    }
  }
  const serbest = (i: number) => i >= 0 && i < N && g[i] === ZEM && d[i] > 3 && ob[i] < 0 && !yasak[i] && !gecit[i];
  /** Komşusunda (8) başka öbek var mı — öbekler birbirine değmez. */
  const baskaYakin = (i: number, id: number) => {
    const x = i % gen, z = (i / gen) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const a = x + dx, b = z + dz;
      if (a >= 0 && b >= 0 && a < gen && b < der && ob[hix(a, b)] >= 0 && ob[hix(a, b)] !== id) return true;
    }
    return false;
  };
  const pencereBos = (i: number, r: number) => {
    const x = i % gen, z = (i / gen) | 0;
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      const a = x + dx, b = z + dz;
      if (a >= 0 && b >= 0 && a < gen && b < der && ob[hix(a, b)] >= 0) return false;
    }
    return true;
  };
  // Ne kadar ve ne: eski kattaki kristal / cevher / taş oranları.
  const kH = kristalHavuzu(kat), cH = cevherHavuzu(kat);
  // ⚖️ Denge (21 Kasım 2026, bot ölçümü: eski katla aynı günlük emekte bakır %24 eksik, kristal %36 fazla
  // çıkıyordu; açık katta çocuk parlayana yürüyor, kristal daha kolay toplanıyor) → cevher payı ×1,3,
  // kristal payı ×0,78. Sayılar BAŞLANGIÇ DEĞERİ; `magaraGunu` botuyla yeniden ölçülür.
  const eskiK = 0.05 + Math.min(0.03, kat * 0.002), eskiC = 0.1 + Math.min(0.04, kat * 0.002) - eskiK;
  // 2. ölçüm (bu paylarla): dengeli botta bakır −%8, kristal +%17, kazanç +%6; bütün bekçiler geçti.
  // 3. deneme (kristal ×0,70) GERİ ALINDI: erken kristal satışını kesip "uykucu, dengelinin %60'ını geçemez"
  // bekçisini düşürdü (0,70). Derinde (30+) çok vuran oyuncu altın cevherini eski katın yarısından az topluyor
  // (asıl sebep: küçük katta bütün cevher el altındaydı) → cevher çarpanı 25. kattan 40. kata 1,3'ten 1,8'e
  // çıkar (kullanıcı: "gittikçe değerli madenler olasılığı artar ... aşırı da olmasın"). ⚠️ AÇIK İŞ: çalışkan
  // bot 150 günde 5. kazmaya ulaşamıyor (main'de 23. gün); telefonda oynanınca altın cevheri yeniden ayarlanır.
  const derin = Math.max(0, Math.min(1, (kat - 25) / 15));
  const wK = eskiK * 0.78, wC = eskiC * (1.3 + 0.5 * derin), wT = ayar.tasAgirlik;
  const toplam = Math.min(KIRILIR_AZAMI, Math.round(zeminler.length * ayar.oran));
  let kalan = { K: 0, C: 0, T: 0 };
  const kristal = (): Hucre => ({ tur: "kristal", maden: kH[Math.floor(rng() * kH.length)] });
  const cevher = (): Hucre => ({ tur: "cevher", maden: cH[Math.floor(rng() * cH.length)] });
  let id = 0, konan = 0;
  const koy = (i: number, c: Hucre, oid: number) => { h[i] = c; ob[i] = oid; konan++; };
  /** Torbadan bir tür çek (kalan sayılarla orantılı). */
  const cek = (): Hucre => {
    const s = kalan.K + kalan.C + kalan.T;
    if (s <= 0) return { tur: "tas" };
    const r = rng() * s;
    if (r < kalan.K) { kalan.K--; return kristal(); }
    if (r < kalan.K + kalan.C) { kalan.C--; return cevher(); }
    kalan.T--; return { tur: "tas" };
  };
  // 1) Cep: zengin öbek (eski "cevher damarı").
  const cepler = [...t.cep].filter((i) => serbest(i)).sort((p, r) => p - r);
  for (let n = Math.min(8, Math.round(cepler.length * 0.6)); n > 0 && cepler.length && konan < toplam; n--) {
    const i = cepler.splice(Math.floor(rng() * cepler.length), 1)[0];
    const r = rng();
    koy(i, r < 0.65 ? cevher() : r < 0.9 ? kristal() : { tur: "tas" }, id);
  }
  id++;
  const geri = Math.max(0, toplam - konan), ws = wK + wC + wT;
  kalan = { K: Math.round((geri * wK) / ws), C: Math.round((geri * wC) / ws), T: 0 };
  kalan.T = Math.max(0, geri - kalan.K - kalan.C);
  /** Öbeği büyüt: komşu (8) serbest hücrelerden, başka öbeğe değmeden. */
  const buyut = (hucreler: number[], hedef: number, oid: number, tur: () => Hucre) => {
    for (let dene = 0; hucreler.length < hedef && dene < 40 && konan < toplam; dene++) {
      const c = hucreler[Math.floor(rng() * hucreler.length)], x = c % gen, z = (c / gen) | 0;
      const dx = Math.floor(rng() * 3) - 1, dz = Math.floor(rng() * 3) - 1;
      const j = hix(x + dx, z + dz);
      if (x + dx < 1 || z + dz < 1 || x + dx >= gen - 1 || z + dz >= der - 1 || !serbest(j) || baskaYakin(j, oid)) continue;
      koy(j, tur(), oid); hucreler.push(j);
    }
  };
  // 2) Açık merdiven (saklıysa hiçbir hücre merdiven değil: N'inci kırılabilirden (taş, cevher, kristal) çıkar).
  if (!sakli) h[m] = { tur: "merdiven" };
  // TAŞLIK bölgeler (kullanıcı: "her adımda taş olmasın, etrafta dolaşabilelim"): yumuşak gürültünün üst
  // %55'i. Öbekler çoğunlukla burada sık durur; arada geniş boş zemin kalır. Küçük katta bütün zemin taşlık.
  const bolge = new Uint8Array(N);
  if (zeminler.length >= 200) {
    const nB = gurultu(rng, 5.5), v = zeminler.map((i) => nB((i % gen) + 0.5, ((i / gen) | 0) + 0.5));
    const esik = [...v].sort((p, r) => p - r)[Math.floor(v.length * 0.45)];
    zeminler.forEach((i, k) => { if (v[k] >= esik) bolge[i] = 1; });
  } else for (const i of zeminler) bolge[i] = 1;
  // 3) Yıldızlı öbekler: yıldız + iki şık taşı (+ 0-2 süs). Yıldızlar birbirinden uzak (şık alanları çakışmaz).
  const yildizlar: number[] = [];
  const yildizHedef = Math.round(SORU_TAS_ORAN * (kalan.T + 1));
  for (let dene = 0; yildizlar.length < yildizHedef && dene < 600 && kalan.T >= 3; dene++) {
    const c = secRast(zeminler);
    if ((!bolge[c] && dene < 300) || !serbest(c) || !pencereBos(c, 2)) continue;
    const { x, z } = hxz(c);
    // Yıldızın çevresi (2 hücre) açık zemin: çocuk hangi yanında durursa dursun şıklara dolaşıp varır.
    let acik = true;
    for (let dz = -2; dz <= 2 && acik; dz++) for (let dx = -2; dx <= 2; dx++) if (g[hix(x + dx, z + dz)] !== ZEM) { acik = false; break; }
    if (!acik) continue;
    // Yıldızlar en az 3 hücre arayla: biri ötekinin şık alanına (2 hücre) düşmez.
    if (yildizlar.some((y) => { const p = hxz(y); return Math.max(Math.abs(p.x - x), Math.abs(p.z - z)) < 3; })) continue;
    const olur = [...SIK_YERLERI].sort(() => rng() - 0.5).filter(([dx, dz]) => { const j = hix(x + dx, z + dz); return serbest(j) && !baskaYakin(j, id); });
    let cift: [number, number] | null = null;
    for (let p = 0; p < olur.length && !cift; p++) for (let r = p + 1; r < olur.length; r++) {
      if (sikCiftiOlur(olur[p], olur[r])) { cift = [hix(x + olur[p][0], z + olur[p][1]), hix(x + olur[r][0], z + olur[r][1])]; break; }
    }
    if (!cift) continue;
    const yer = cift;
    koy(c, { tur: "tas", soru: true }, id);
    koy(yer[0], { tur: "tas" }, id);
    koy(yer[1], { tur: "tas" }, id);
    kalan.T -= 3;
    yildizlar.push(c);
    // Süs: şık taşlarının yanına (yıldızın kenar komşularına değil).
    const sus = Math.floor(rng() * 3), oek = [yer[0], yer[1]];
    for (let s = 0, d2 = 0; s < sus && d2 < 12; d2++) {
      const b = oek[Math.floor(rng() * 2)], p = hxz(b);
      const [dx, dz] = K4[Math.floor(rng() * 4)];
      const j = hix(p.x + dx, p.z + dz), pj = hxz(j);
      if (Math.abs(pj.x - x) + Math.abs(pj.z - z) <= 1 || !serbest(j) || baskaYakin(j, id) || konan >= toplam) continue;
      koy(j, cek(), id); s++;
    }
    id++;
  }
  // 4) Sıradan öbekler (3-8, ara sıra tek taş): çoğu taşlık bölgede. Geçitte/köprüde yalnız tek tük taş
  //    (çevresi 2 hücre boş, katta en çok 2).
  let tekTuk = 0;
  for (let dene = 0; konan < toplam && dene < 3000; dene++) {
    const c = secRast(zeminler);
    if (!bolge[c] && rng() > 0.12) continue;
    if (gecit[c]) {
      if (tekTuk < 2 && rng() < 0.05 && d[c] > 3 && ob[c] < 0 && !yasak[c] && pencereBos(c, 2)) { koy(c, cek(), id++); tekTuk++; }
      continue;
    }
    if (!serbest(c) || !pencereBos(c, dene < 1800 ? 2 : 1)) continue;
    const boy = rng() < 0.08 ? 1 : 3 + Math.floor(rng() * 6);
    koy(c, cek(), id);
    buyut([c], boy, id, cek);
    id++;
  }
  ayar.sonKoy?.(h);
  // 5) Yıldız denetimi: çocuk yıldızın hangi yürünür komşusunda (8 komşu: çapraz da) durursa dursun iki şık
  //    bulunmalı, eşitlik nasıl bozulursa bozulsun (yoksa yıldız söner, taş kalır). Bütün eklemelerden SONRA.
  for (const y of yildizlar) {
    const p = hxz(y);
    const yanlar: number[] = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if ((dx || dz) && hucreYurunur(h[hix(p.x + dx, p.z + dz)])) yanlar.push(hix(p.x + dx, p.z + dz));
    const kenar = yanlar.some((j) => { const r = hxz(j); return Math.abs(r.x - p.x) + Math.abs(r.z - p.z) === 1; });
    if (!kenar || yanlar.some((j) => sikSayisi(h, y, j) < 3)) h[y] = { tur: "tas" };
  }
  // 🪜 Saklı merdivenin sırası: 6-14 (katın tohumundan), kırılabilirlerin (taş, cevher, kristal) yarısını geçmez, en az 3. Kırılabilir 3'ten azsa
  //    (olmaz gibi; küçük kovukta bile ~8) merdiven yedek yerine açık konur: kat hiç merdivensiz kalmasın.
  let sakliMerdiven: number | undefined;
  if (sakli) {
    // Kullanıcı (21 Kasım 2026): "bakırın altından da merdiven çıkabilsin, başka şeylerin altından da" →
    // sayılan yalnız düz taş değil, kırılabilir HER şey (taş, cevher, kristal).
    const tasSay = h.reduce((n, c) => n + (c.tur === "tas" || c.tur === "cevher" || c.tur === "kristal" ? 1 : 0), 0);
    const sira = Math.max(3, Math.min(6 + Math.floor(rng() * 9), Math.floor(tasSay / 2)));
    if (tasSay >= sira) sakliMerdiven = sira;
    else h[m] = { tur: "merdiven" };
  }
  // 6) Böcekler (2. kattan sonra, 0-2): boş karelerde, birbirinden uzak.
  const boslar = zeminler.filter((i) => h[i].tur === "bos");
  const bocekler: number[] = [];
  const n = kat < 2 ? 0 : Math.floor(rng() * 3);
  for (let k = 0; k < n && boslar.length; k++) {
    let en = -1, enU = -1;
    for (let s = 0; s < 10; s++) {
      const c = secRast(boslar);
      const u = bocekler.length ? Math.min(...bocekler.map((b) => { const p = hxz(b), r = hxz(c); return Math.abs(p.x - r.x) + Math.abs(p.z - r.z); })) : 0;
      if (u > enU && !bocekler.includes(c)) { en = c; enU = u; }
    }
    if (en >= 0) bocekler.push(en);
  }
  return sakliMerdiven ? { kat, hucreler: h, bocekler, bicim, sakliMerdiven } : { kat, hucreler: h, bocekler, bicim };
}
/** Bir katta en çok bu kadar kırılabilir (kazanç büyük katla katlanmasın). */
export const KIRILIR_AZAMI = 130;
/**
 * Kırılabilir / yürünür zemin: %17'den derinlikle %19'a (tahmin; botla ayarlanır). Tam boy katta (~550 zemin)
 * kat başına ~90-110 kırılabilir: eski küçük katın kazancı (kullanıcı: yürünür zemin yine açık, ~%20'yi geçmez).
 */
const dolguOrani = (kat: number) => 0.17 + Math.min(0.02, Math.max(0, kat - 1) * 0.0005);

/**
 * ⚡ Son birkaç katın önbelleği. `tasPatlat` her hücrede `gunceKat` → `katUret` çağırır (büyük patlamada
 * ~40 kez); kat üretmek ~1 ms. Önbellekteki kat KİMSEYE verilmez: her çağrı kendi kopyasını alır (hücreler
 * dahil), çağıran kopyayı dilediğince değiştirebilir (`gunceKat` değiştirir). Davranış önbelleksizle aynı.
 */
const KAT_ONBELLEK: Array<{ kat: number; gun: number; k: Kat }> = [];
const ONBELLEK_BOY = 4;
const katKopya = (k: Kat): Kat => ({ ...k, hucreler: k.hucreler.map((c) => ({ ...c })), bocekler: k.bocekler.slice() });
/**
 * Katı üret (deterministik: aynı kat + aynı gün = aynı kat).
 * ⚠️ KURAL: girişten merdivene (ya da çeşme/kalbe) DUVARSIZ, UÇURUMSUZ bir yol her zaman var — taşlar
 * kırılır, duvar ve uçurum geçilmez. Bekçi her kat × birçok günde BFS ile sınar.
 */
export function katUret(kat: number, gun: number): Kat {
  return katKopya(katOku(kat, gun));
}
/** Önbellekteki katın KENDİSİ — ⚠️ yalnız bu dosyada, YALNIZ OKUMAK için (dışarı verilen her kat `katKopya`). */
function katOku(kat: number, gun: number): Kat {
  const j = KAT_ONBELLEK.findIndex((e) => e.kat === kat && e.gun === gun);
  if (j >= 0) {
    const e = KAT_ONBELLEK[j];
    if (j > 0) { KAT_ONBELLEK.splice(j, 1); KAT_ONBELLEK.unshift(e); }
    return e.k;
  }
  const k = asansorKoy(katUretHam(kat, gun));
  KAT_ONBELLEK.unshift({ kat, gun, k });
  if (KAT_ONBELLEK.length > ONBELLEK_BOY) KAT_ONBELLEK.pop();
  return k;
}
/**
 * 🛗 5'in katı katlarda asansör hücresi (`CESME_ASANSOR_YERI`: çeşmenin ya da Kalbin batısı). Bu katlar hep özel
 * odadır (14×10 açık): hücre odanın içinde, taş, kristal, merdiven ve böcek oraya konmaz; yol kesilmez (bekçi).
 */
function asansorKoy(k: Kat): Kat {
  if (!asansorKatiMi(k.kat)) return k;
  const i = hix(CESME_ASANSOR_YERI.x, CESME_ASANSOR_YERI.z);
  k.hucreler[i] = { tur: "asansor" };
  if (k.bocekler.includes(i)) k.bocekler = k.bocekler.filter((b) => b !== i);
  return k;
}
function katUretHam(kat: number, gun: number): Kat {
  const { gen, der } = MAGARA;
  // Özel katlar (dinlenme, kalp) girişin önündeki 12×10'luk yerleşime kurulur: kat büyüse de yerleşim aynı kalır.
  const oz = (x: number, z: number) => hix(x + OZEL_DX, z + OZEL_DZ);
  const tohum = kat * 7919 + gun * 104729 + 17;
  const rng = tohumluRastgele(tohum);
  const bicim = katBicimi(kat, gun);
  if (bicim === "ozel") {
    // Küçük oda: yerleşimin bir hücre fazlası (14×10) açık, ızgaranın gerisi kaya.
    const h: Hucre[] = Array.from({ length: gen * der }, () => ({ tur: "duvar" as HucreTur }));
    for (let z = -1; z <= 8; z++) for (let x = -1; x <= 12; x++) h[oz(x, z)] = { tur: "bos" };
    h[hix(MAGARA.giris.x, MAGARA.giris.z)] = { tur: "bos" };
    if (kat === MAGARA_KAT) {
      // Son kat: Kristal Kalbi ortada, çevresinde beyaz kristaller.
      h[oz(6, 4)].tur = "kalbi";
      // (4, 6) ve (4, 3)'teki kristaller (2, 6) ve (2, 3)'e kaydı (24 Kasım 2026): (4, 4)'teki asansörün vinci ve kuyu
      // ağzı üstlerine çiziliyordu; (4, 3) asansörle gelen çocuğun durduğu yer oldu (`asansorVarisYeri`).
      for (const [x, z] of [[2, 3], [8, 3], [2, 6], [8, 6], [6, 2]]) h[oz(x, z)] = { tur: "kristal", maden: x === 6 ? "beyaz" : (["mavi", "pembe", "sari", "beyaz"] as KristalRenk[])[(x + z) % 4] };
      // 🕳️ Dipsiz Kuyu'nun merdiveni: kuzeyde durur ama Kalbe dokunmadan inilmez (`merdivenIn`).
      h[oz(6, 0)].tur = "merdiven";
      return { kat, hucreler: h, bocekler: [oz(3, 7), oz(9, 6)], bicim };
    }
    // Dinlenme katı: taş yok; ortada çeşme, kuzeyde açık merdiven, birkaç kristal.
    h[oz(6, 4)].tur = "cesme";
    h[oz(6, 1)].tur = "merdiven";
    if (sandikKatiMi(kat)) h[hix(SANDIK_YERI.x, SANDIK_YERI.z)].tur = "sandik";
    const havuz = kristalHavuzu(kat);
    for (const [x, z] of [[2, 2], [10, 2], [2, 7], [10, 7]]) h[oz(x, z)] = { tur: "kristal", maden: havuz[Math.floor(rng() * havuz.length)] };
    // Böcek eskiden (3, 4)'teydi: asansörün (4, 4) vinci yatay ekranda oraya taşar; doğuya alındı.
    return { kat, hucreler: h, bocekler: [oz(9, 5)], bicim };
  }
  if (bicim === "arena") {
    // Arena: girişin önünde ~14×12 açık oda; taş az, ortada kristal halkası (dövüşün ödülü göz önünde).
    const t = new Taslak(ayakKur(14, 12), rng);
    const a = t.a;
    for (let z = a.z0; z <= a.z1; z++) for (let x = a.x0; x <= a.x1; x++) {
      const kose = (x === a.x0 || x === a.x1) && (z === a.z0 || z === a.z1);
      if (!kose) t.g[hix(x, z)] = ZEM;
    }
    sonla(t);
    const ox = MAGARA.giris.x, ozz = Math.floor((a.z0 + a.z1) / 2);
    const halka = [[-2, 0], [2, 0], [0, -2], [0, 2]].map(([dx, dz]) => hix(ox + dx, ozz + dz));
    const bos = new Set<number>(halka);
    for (const i of halka) { const p = hxz(i); for (const [dx, dz] of K4) bos.add(hix(p.x + dx, p.z + dz)); }
    // Halka yıldız denetiminden ÖNCE konur (`sonKoy`): şık taşlarına giden yolu kesmesin.
    const kH = kristalHavuzu(kat);
    const sonKoy = (h: Hucre[]) => { for (const i of halka) h[i] = { tur: "kristal", maden: kH[Math.floor(rng() * kH.length)] }; };
    return doldur(t, kat, bicim, rng, { oran: 0.2, tasAgirlik: 0.12, bos, sonKoy });
  }
  // Sıradan kat: kalıp yetersiz çıkarsa (çok küçük, nehrin öte yakası yok) başka tohumla yeniden kurulur.
  let t: Taslak | null = null;
  for (let dene = 0; dene < 16; dene++) {
    const r = tohumluRastgele(tohum * 31 + dene * 7907 + 3);
    const aday = kalipKur(bicim, kat, r);
    let ote = true;
    if (bicim === "nehir") {
      ote = false;
      for (let i = 0; i < aday.g.length && !ote; i++) if (aday.g[i] === ZEM && aday.merdivenSuz?.(i, 0.6, 1)) ote = true;
    }
    if (bicim === "odalar" && !halkaVar(aday)) continue;
    if (ote && zeminSay(aday) >= KALIP_EN_AZ[bicim]) { t = aday; break; }
  }
  if (!t) {
    // Son çare: girişin önünde düz bir mağara (hep kurulur).
    t = new Taslak(ayakKur(30, 22), rng);
    t.blob(MAGARA.giris.x + 0.5, MAGARA.der - 11.5, 13, 9.5);
    sonla(t);
  }
  // Odalı katta geçitlere öbek konmaz: kırılabilirler odalarda toplanır; oda zemininin %22'sini geçmesin (21 Kasım 2026 brifi).
  const oran = bicim === "odalar" ? Math.min(dolguOrani(kat), ODA_DOLGU_AZAMI * odaZeminPayi(t)) : dolguOrani(kat);
  return doldur(t, kat, bicim, rng, { oran, tasAgirlik: Math.min(0.62, 0.42 + kat * 0.006), bos: t.tasYok.size ? t.tasYok : undefined });
}

/** Duvar ve uçurum dışındaki her hücre kırılarak geçilebilir: girişten ulaşılabilen hücreler. */
export function ulasilabilir(h: Hucre[], bas: number): Set<number> {
  const g = new Set<number>([bas]);
  const q = [bas];
  while (q.length) {
    const i = q.pop()!;
    const { x, z } = hxz(i);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= MAGARA.gen || nz >= MAGARA.der) continue;
      const j = hix(nx, nz);
      if (g.has(j) || h[j].tur === "duvar" || h[j].tur === "ucurum") continue;
      g.add(j); q.push(j);
    }
  }
  return g;
}

/**
 * 🪜 Saklı merdivenin çıktığı hücre: `kirilan` sırasında N'inci (`Kat.sakliMerdiven`) kırılabilir (taş, cevher, kristal; yıldızlı
 * da). Henüz çıkmadıysa ya da kat saklı değilse -1. Kat başına tam bir merdiven: N'den sonraki taşlar sayılmaz.
 * `ham` = katın üretildiği hâli (kırılmamış). Aynı indis iki kez yazılmışsa (bozuk kayıt) bir kez sayılır.
 */
function sakliMerdivenYeri(ham: Kat, kirilan: readonly number[]): number {
  const n = ham.sakliMerdiven;
  if (!n) return -1;
  let say = 0;
  const gor = new Set<number>();
  for (const i of kirilan) {
    if (gor.has(i)) continue;
    gor.add(i);
    const t = ham.hucreler[i]?.tur;
    if ((t === "tas" || t === "cevher" || t === "kristal") && ++say === n) return i;
  }
  return -1;
}

/** Kırılan hücreleri uygulanmış güncel kat (kayıt + üretim). Saklı merdiven N'inci kırılabilirin (taş, cevher, kristal) yerinde. */
export function gunceKat(d: CiftlikDurum): Kat | null {
  const m = d.magara;
  if (m.kat === null) return null;
  const ham = katOku(m.kat, m.katGun);
  const k = katKopya(ham);
  const merdiven = sakliMerdivenYeri(ham, m.kirilan);
  // Kayıttaki indisler ızgara boyuna ve üretece bağlıdır; üreteç değişen bir güncelleme aynı gün gelirse eski
  // indisler kayada delik, uçurumda köprü açardı. Bu yüzden yalnız ham hâli kırılabilir olan hücre boşalır.
  for (const i of m.kirilan) {
    const t = ham.hucreler[i]?.tur;
    if (t !== "tas" && t !== "cevher" && t !== "kristal") continue;
    k.hucreler[i] = i === merdiven ? { tur: "merdiven" } : { tur: "bos" };
  }
  for (const i of m.soruBitti ?? []) if (k.hucreler[i]?.soru) k.hucreler[i] = { ...k.hucreler[i], soru: false };
  return k;
}

/** Hücre yürünür mü (boş, merdiven)? Çeşme ve kalp de üstüne basılmaz. */
export const hucreYurunur = (c: Hucre | undefined) => !!c && (c.tur === "bos" || c.tur === "merdiven");

/**
 * ⛏️ KAZMA MERDİVENİ (`docs/ciftlik-ana-plan.md` §9.1) — VURUŞ = ⌈taş canı ÷ kazma gücü⌉.
 *
 * Kullanıcı (11 Kasım 2026, kendi oyun günlüğüyle): *"2 günde 50. kata ulaştım, full spam
 * basıyorum; madenler kolayca geçiliyor, hileliymiş gibi. Kazmayı baya zorlaştırmak lazım."*
 * Eski kural düzdü: taş 2/3/4 vuruş, her kazma yalnız −1 (en az 1). Tahta kazmayla bile en dipteki
 * taş 4 vuruştu; kazma almanın hissedilir bir karşılığı yoktu.
 * Yeni kural: her 10 katta taş SERTLEŞİR, kazmanın GÜCÜ katlanarak artar. Doğru kazmayla 3 vuruş,
 * bir kademe gerideyken 6, ilerideyken 1-2 (Minecraft/Terraria/Dome Keeper'ın ortak kalıbı).
 *   kat      1-10  11-20  21-30  31-40  41-50
 *   tahta      3     6     12     21     36
 *   bakır      2     3      6     11     18
 *   gümüş      1     2      3      6      9
 *   altın      1     1      2      3      6
 * Cevher damarı taşın `CEVHER_CAN_KAT` (2,5) katı, kristal üçte biri candadır. 🌼 Sakin kipte can ×⅔ (küçük çocuk).
 * Kullanıcı (22 Kasım 2026): *"taş 3 kere de kırılır, bakır 8 kere de kırılır"* → cevher 1,5 → 2,5 kat (tahta kazma,
 * ilk 10 kat: taş 3, cevher 8 vuruş; basılı tutunca vuruşlar arası 280 ms → bakır ≈ 2 sn). Sakin kipte taş 2, cevher 5.
 * ⚠️ Sayılar BAŞLANGIÇ DEĞERİ: botla ve oynanarak ayarlanacak.
 */
export const MADEN_TAS_CANI = [3, 6, 12, 21, 36] as const;
/** Tahta · bakır · gümüş · altın · kristal (⭐17'de açılır). */
export type KazmaKademe = 1 | 2 | 3 | 4 | 5;
export const KAZMA_GUCU: Record<KazmaKademe, number> = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 12 };
export const MINIK_CAN_KAT = 2 / 3;
export const CEVHER_CAN_KAT = 2.5;
/** Kuyuda (51+) taş her 10 katta son bölgenin %20'si kadar daha sertleşir. */
export const KUYU_SERTLIK = 0.2;
export const tasCani = (kat: number) => {
  const taban = MADEN_TAS_CANI[Math.min(MADEN_TAS_CANI.length - 1, Math.max(0, Math.floor((kat - 1) / 10)))];
  return kat <= MAGARA_KAT ? taban : Math.round(taban * (1 + KUYU_SERTLIK * Math.ceil((kat - MAGARA_KAT) / 10)));
};
export function vurusSayisi(c: Hucre, kazma: KazmaKademe, kat = 1, minik = false): number {
  const t = tasCani(kat);
  const can = c.tur === "tas" ? t : c.tur === "cevher" ? Math.ceil(t * CEVHER_CAN_KAT) : c.tur === "kristal" ? Math.ceil(t / 3) : 0;
  if (!can) return 0;
  return Math.max(1, Math.ceil((can * (minik ? MINIK_CAN_KAT : 1)) / KAZMA_GUCU[kazma] - 1e-9));
}
/**
 * ⛏️ Karakterin "önündeki" hücre (kırılacak taş, merdiven, çeşme…) — kat koordinatında.
 *  1) BAKTIĞI YÖN: bakış doğrultusunda 0.75 ve 0.45 ilerideki nokta, sonra durduğu hücre.
 *  2) DİBİNDEKİ: orada bir şey yoksa, gövdesine DEĞEN (kenarı ≤ `ON_DEGME` uzakta) komşu
 *     hücrelerden bakışa en yakın olanı — arkasında kalan (açı > `ON_ACI`) sayılmaz.
 * Kullanıcı (ekran görüntüsüyle): *"taşın dibindeyiz resmen ama kazamıyoruz — sadece yönü doğru
 * değil diye."* Joystick'i bırakınca karakter çoğu zaman çapraz bakıyor; bakış noktası taşın
 * yanındaki boş hücreye düşüyor ve düğme "✋ yapacak iş yok" diyordu. Seçilen hücre çerçevelenir
 * ve vuruşta karakter ona döner, yani çocuk neye vuracağını yine önceden görür.
 */
export const ON_DEGME = 0.45;
export const ON_ACI = (110 * Math.PI) / 180;
export function magaraOnHucre(hucreler: readonly Hucre[], lx: number, lz: number, yon: number): number | null {
  const dolu = (x: number, z: number) => {
    if (x < 0 || z < 0 || x >= MAGARA.gen || z >= MAGARA.der) return false;
    const t = hucreler[hix(x, z)]?.tur;
    return !!t && t !== "bos" && t !== "duvar" && t !== "ucurum";
  };
  // 🛗 Kabinin içinde duran çocuğun işi asansördür (önündeki taş değil): içeri girdi, düğme "Asansör" olur.
  { const ic = hucreler[hix(Math.floor(lx), Math.floor(lz))]; if (ic?.tur === "asansor" && lx >= 0 && lz >= 0 && lx < MAGARA.gen && lz < MAGARA.der) return hix(Math.floor(lx), Math.floor(lz)); }
  for (const e of [0.75, 0.45, 0]) {
    const x = Math.floor(lx + Math.sin(yon) * e), z = Math.floor(lz + Math.cos(yon) * e);
    if (dolu(x, z)) return hix(x, z);
  }
  const cx = Math.floor(lx), cz = Math.floor(lz);
  let en: number | null = null, enAci = ON_ACI;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dz) continue;
    const x = cx + dx, z = cz + dz;
    if (!dolu(x, z)) continue;
    const ex = Math.max(Math.abs(lx - (x + 0.5)) - 0.5, 0), ez = Math.max(Math.abs(lz - (z + 0.5)) - 0.5, 0);
    if (Math.hypot(ex, ez) > ON_DEGME) continue;
    let aci = Math.abs(Math.atan2(x + 0.5 - lx, z + 0.5 - lz) - yon) % (2 * Math.PI);
    if (aci > Math.PI) aci = 2 * Math.PI - aci;
    if (aci < enAci) { enAci = aci; en = hix(x, z); }
  }
  return en;
}

export const kirilirMi = (c: Hucre | undefined) => !!c && (c.tur === "tas" || c.tur === "kristal" || c.tur === "cevher");

const say = (d: CiftlikDurum, s: string, n = 1) => { d.sayac[s] = (d.sayac[s] ?? 0) + n; };
export const madenEkle = (d: CiftlikDurum, m: MadenId, n = 1) => { d.maden[m] = (d.maden[m] ?? 0) + n; say(d, `maden:${m}`, n); };
export const madenAdet = (d: CiftlikDurum, m: MadenId) => d.maden[m] ?? 0;

/** Mağara ağzındaki kayaları temizle (MAGARA_SEVIYE'den sonra, bir kez). */
export function magaraAc(d: CiftlikDurum, seviye: number): boolean {
  if (d.magara.acik || seviye < MAGARA_SEVIYE) return false;
  d.magara.acik = true;
  say(d, "magaraAc");
  return true;
}

/**
 * 🛗 Ön salonun KUYU AĞZINDAN (merdiven) aşağı in: hep 1. kata (24 Kasım 2026, kullanıcı: *"3'ün katı olan kata
 * gelemediyse en baştan başlasın"*). Derine asansörle (ulaşılmış 5'in katı duraklar) inilir.
 */
export function kuyuAgzindanIn(d: CiftlikDurum): Kat | null {
  const m = d.magara;
  if (!m.acik) return null;
  katAyarla(d, 1);
  say(d, "magaraGiris");
  return gunceKat(d);
}

/** İçeri gir: ulaşılan en derin kattan başlanır (kat o günün tohumuyla yeniden kurulur). */
export function magarayaGir(d: CiftlikDurum): Kat | null {
  const m = d.magara;
  if (!m.acik) return null;
  katAyarla(d, Math.max(1, m.enDerin));
  say(d, "magaraGiris");
  return gunceKat(d);
}

/** Asansörün durakları: 1. kat + ulaşılmış her 5'in katı (`enDerin`den küçük ya da eşit). Eski kayıtta da `enDerin`den türer. */
export function asansorDuraklari(enDerin: number): number[] {
  const out = [1];
  for (let k = ASANSOR_ARALIK; k <= Math.min(enDerin, KUYU_SON); k += ASANSOR_ARALIK) out.push(k);
  return out;
}
/** Asansör (ya da girişteki seçim) gerekli mi: 5. kata ulaşılmadan tek durak var (1. kat: kuyu ağzı). */
export const asansorVarMi = (m: MagaraDurum) => asansorDuraklari(m.enDerin).length > 1;
/**
 * Asansörle bir kata git — yalnız açık durak (1 ya da ulaşılmış 5'in katı). Dışarıdan da (ön salon), içeriden de
 * (asansör hücresi) çağrılır. Geçersiz kat → null. `deneme`: Deneme Alanı kısayolu, ulaşılmış HER kata (1..`enDerin`)
 * iner (çocuğun oyununda "kaldığın kat" seçeneği yok).
 */
export function asansorleGit(d: CiftlikDurum, kat: number, deneme = false): Kat | null {
  const m = d.magara;
  if (!m.acik) return null;
  const hedef = Math.floor(kat);
  if (!(deneme && hedef >= 1 && hedef <= Math.max(1, m.enDerin)) && !asansorDuraklari(m.enDerin).includes(hedef)) return null;
  const disaridan = m.kat === null;
  katAyarla(d, hedef);
  if (disaridan) say(d, "magaraGiris");
  say(d, "asansor");
  return gunceKat(d);
}
function katAyarla(d: CiftlikDurum, kat: number) {
  const m = d.magara;
  if (m.katGun !== d.gun) { m.kirilan = []; m.bocek = []; m.soruBitti = []; m.gunKatlar = undefined; }
  else if (m.kirilanKat !== kat) {
    const katlar = { ...m.gunKatlar };
    if (m.kirilanKat !== undefined) katlar[m.kirilanKat] = { kirilan: m.kirilan, bocek: m.bocek, soruBitti: m.soruBitti ?? [] };
    const h = katlar[kat];
    delete katlar[kat];
    m.kirilan = h?.kirilan ?? []; m.bocek = h?.bocek ?? []; m.soruBitti = h?.soruBitti ?? [];
    m.gunKatlar = katlar;
  }
  m.kat = kat; m.katGun = d.gun; m.kirilanKat = kat;
  if (kat > m.enDerin) {
    m.enDerin = kat;
    d.sayac.magaraKat = kat;
    d.xp += MADEN_KAT_XP;                    // yeni kata İLK iniş (seviye sayacı sonraki `xpEkle`de eşitlenir)
  }
}
export function magaradanCik(d: CiftlikDurum) { d.magara.kat = null; }

/** Gün dönünce (uyku) kat yeniden üretilmeli: içerideyse dışarı alınır. */
export function magaraGece(d: CiftlikDurum) { d.magara.kat = null; d.magara.kirilan = []; d.magara.bocek = []; d.magara.soruBitti = []; d.magara.kirilanKat = undefined; d.magara.gunKatlar = undefined; }

export interface KirmaSonucu { maden: MadenId | null; merdiven: boolean; soru: boolean }
/**
 * Hücreyi kır (vuruşları oyun sayar; burada kırılma anı). Taşın içinden
 * merdiven, kristal/cevherden maden çıkar. Sorulu taşta `soru` döner — oyun
 * soruyu sorar, doğruysa `soruPatlat` çağrılır.
 */
export function hucreKir(d: CiftlikDurum, i: number): KirmaSonucu | null {
  const k = gunceKat(d);
  if (!k) return null;
  const c = k.hucreler[i];
  if (!kirilirMi(c)) return null;
  // 🪜 Saklı katta bu kırılış N'inci kırılabilirse (taş, cevher, kristal) merdiven buradan çıkar (`sakliMerdivenYeri`).
  const ham = katOku(d.magara.kat!, d.magara.katGun);
  const onceki = sakliMerdivenYeri(ham, d.magara.kirilan);
  d.magara.kirilan.push(i);
  const merdiven = onceki < 0 && sakliMerdivenYeri(ham, d.magara.kirilan) === i;
  say(d, "tasKir");
  let maden: MadenId | null = null;
  if ((c.tur === "kristal" || c.tur === "cevher") && c.maden) { maden = c.maden; madenEkle(d, maden); }
  // 🪨 Düz taş TAŞ verir (`_ciftlikKaynak.ts` → TAS_KIRMA; döngü olmasın diye alan doğrudan yazılır).
  else if (c.tur === "tas") { d.kaynak.tas += 1; d.sayac["kaynak:tas"] = (d.sayac["kaynak:tas"] ?? 0) + 1; }
  return { maden, merdiven, soru: !!c.soru };
}

// ---- 🧨 Patlayan doğru taş -------------------------------------------------------------
/*
 * Kullanıcı (9 Kasım 2026): *"maden Minecraft benzeri oyundaki gibi olsun — doğru madeni kırarsa
 * patlama olsun; direkt test sorusu çıkması çok hoş değil."* Eskiden yıldızlı taş kırılınca oyun
 * DURUP ekrana soru penceresi açıyordu. Artık soru madenin İÇİNDE (Survival'ın dinamiti, Habgood &
 * Ainsworth'ün içsel bütünleşmesi): yıldızlı taşa vurunca yıldız patlar, resimli kartlar yakındaki
 * taşlara uçar, kelime SESLE sorulur; çocuk doğru resmin taşını KIRAR → büyük, zararsız patlama.
 *  · Şık taşı = çocuğun yürüyüp yanına varabildiği düz taş, yıldızdan en çok 2 hücre ötede
 *    (şıklar yakın), birbirine kenardan değmez (hangi taşa vurulduğu belli olsun, kartlar binmesin).
 *  · DOĞRU → `soruPatlat`: 2.3 hücre yarıçap (~20 hücre) + 2 kristal hediye.
 *  · YANLIŞ / CEVAPSIZ / soru sorulamadı → `kucukPatlat`: doğru taş küçük patlar (8 komşu, hediyesiz).
 *    CEZA YOK, ödül yine var; doğru cevabın ödülü büyük olan.
 */
/** Doğru cevabın patlaması (hücre, Öklit) — merkez + 20 hücre. */
export const PATLAMA_BUYUK = 2.3;
/** Küçük patlama (şıksız / yanlış / cevapsız) — 8 komşu. */
export const PATLAMA_KUCUK = 1.5;
/** Şık taşı yıldızlı taştan en çok bu kadar uzakta (Chebyshev). */
export const SIK_TAS_YAKIN = 2;
/** Şık taşının yanına çocuğun bulunduğu yerden en çok bu kadar adımda varılır. */
export const SIK_TAS_ADIM = 4;

/** Yürünür hücrelerde adım sayıları (BFS); başlangıç hücresi yürünür olmasa da 0 sayılır. */
export function yurumeAdimlari(k: Kat, bas: number): Map<number, number> {
  const adim = new Map<number, number>([[bas, 0]]);
  const q = [bas];
  while (q.length) {
    const i = q.shift()!;
    const { x, z } = hxz(i);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= MAGARA.gen || nz >= MAGARA.der) continue;
      const j = hix(nx, nz);
      if (adim.has(j) || !hucreYurunur(k.hucreler[j])) continue;
      adim.set(j, adim.get(i)! + 1); q.push(j);
    }
  }
  return adim;
}
const komsu4 = (i: number) => {
  const { x, z } = hxz(i);
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => [x + dx, z + dz]).filter(([a, b]) => a >= 0 && b >= 0 && a < MAGARA.gen && b < MAGARA.der).map(([a, b]) => hix(a, b));
};
/** Taşa kaç adımda varılır (yürünür bir komşusuna) — varılamıyorsa Infinity. */
export function tasaAdim(k: Kat, adim: Map<number, number>, i: number): number {
  let en = Infinity;
  for (const j of komsu4(i)) if (adim.has(j) && hucreYurunur(k.hucreler[j])) en = Math.min(en, adim.get(j)!);
  return en;
}
/**
 * Şık taşları: yıldızlı taşın kendisi + çevresinden en çok n-1 düz taş. Aday yetmezse şık AZ olur
 * (`distractorKey` kuralı gibi — kısıt sessizce düşmez); tek şık kalırsa null (soru sorulmaz).
 * `oyuncu` = çocuğun durduğu hücre.
 */
export function sikTaslari(k: Kat, yildiz: number, oyuncu: number, n: number, rng: () => number = Math.random): number[] | null {
  const adim = yurumeAdimlari(k, oyuncu);
  const { x: yx, z: yz } = hxz(yildiz);
  const aday: Array<{ i: number; a: number; r: number }> = [];
  for (let i = 0; i < k.hucreler.length; i++) {
    const c = k.hucreler[i];
    if (i === yildiz || c.tur !== "tas" || c.soru) continue;
    const { x, z } = hxz(i);
    if (Math.max(Math.abs(x - yx), Math.abs(z - yz)) > SIK_TAS_YAKIN) continue;
    const a = tasaAdim(k, adim, i);
    if (a > SIK_TAS_ADIM) continue;
    aday.push({ i, a, r: rng() });
  }
  aday.sort((p, q) => p.a - q.a || p.r - q.r);
  const secilen = [yildiz];
  const degerMi = (i: number) => secilen.every((j) => { const p = hxz(i), q = hxz(j); return Math.abs(p.x - q.x) + Math.abs(p.z - q.z) >= 2; });
  for (const c of aday) {
    if (secilen.length >= n) break;
    if (degerMi(c.i)) secilen.push(c.i);
  }
  return secilen.length >= 2 ? secilen : null;
}
/** Yıldızlı taşın sorusu soruldu: yıldızı söner (bir daha sorulmaz). */
export function soruTasiBitti(d: CiftlikDurum, i: number) {
  const m = d.magara;
  if (!(m.soruBitti ?? []).includes(i)) m.soruBitti = [...(m.soruBitti ?? []), i];
}
/** Patlamanın halkaları: [1. halka (komşular), 2. halka …] — yalnız iç hücreler (dış duvar sağlam). */
export function patlamaHalkalari(merkez: number, yaricap: number): number[][] {
  const { x, z } = hxz(merkez);
  const out: number[][] = [];
  const R = Math.ceil(yaricap);
  for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
    if (!dx && !dz) continue;
    const u = Math.hypot(dx, dz);
    if (u > yaricap + 1e-9) continue;
    const nx = x + dx, nz = z + dz;
    if (nx <= 0 || nz <= 0 || nx >= MAGARA.gen - 1 || nz >= MAGARA.der - 1) continue;
    const h = u <= 1.5 ? 0 : 1;
    (out[h] ??= []).push(hix(nx, nz));
  }
  return out.filter(Boolean);
}
export interface PatlamaSonucu { madenler: MadenId[]; merdiven: boolean; halkalar: number[][] }
/** Merkezdeki taşı ve yarıçaptaki kırılabilir hücreleri kır, madenleri topla, `hediye` kadar kristal ekle. */
export function tasPatlat(d: CiftlikDurum, i: number, yaricap: number, hediye: number, rng: () => number = Math.random): PatlamaSonucu {
  const k = gunceKat(d);
  const out: MadenId[] = [];
  let merdiven = false;
  const halkalar: number[][] = [];
  if (!k) return { madenler: out, merdiven, halkalar };
  const kir = (j: number) => {
    if (!kirilirMi(gunceKat(d)?.hucreler[j])) return false;
    const r = hucreKir(d, j);
    if (r?.maden) out.push(r.maden);
    if (r?.merdiven) merdiven = true;
    return true;
  };
  kir(i);
  for (const halka of patlamaHalkalari(i, yaricap)) halkalar.push(halka.filter((j) => kirilirMi(k.hucreler[j]) && kir(j)));
  const havuz = kristalHavuzu(d.magara.kat ?? 1);
  for (let n = 0; n < hediye; n++) { const m = havuz[Math.floor(rng() * havuz.length)]; madenEkle(d, m); out.push(m); }
  return { madenler: out, merdiven, halkalar };
}
/**
 * 🐾 KÖSTEBEK SORUSU (kullanıcı, 4 Aralık 2026: *"Ayak altı Elif Ba harfi olmaz… havada sorsun, bir köstebek
 * gelsin, doğru cevaplarsan toprağı baya kazsın"*). Elif Ba harfi taşın üstüne konup kazmayla VURULMAZ: yıldızlı
 * taştan köstebek çıkar, harf kartları HAVADA durur, çocuk karta DOKUNUR. Doğruysa köstebek madenin yardımcısı
 * olur ve geniş bir alanı kazar (yarıçap 3.2 → ~32 hücre; eski doğru taş patlaması 2.3 → ~20 hücre).
 */
export const KOSTEBEK_KAZI = 3.2;
/** Doğru cevap: BÜYÜK patlama (köstebekte daha geniş kazı) + iki kristal hediye. */
export function soruPatlat(d: CiftlikDurum, i: number, rng: () => number = Math.random, yaricap: number = PATLAMA_BUYUK): PatlamaSonucu {
  const r = tasPatlat(d, i, yaricap, 2, rng);
  say(d, "magaraSoru");
  return r;
}
/** Şıksız / yanlış / cevapsız: doğru taş küçük patlar (ceza yok, ödül küçük). */
export function kucukPatlat(d: CiftlikDurum, i: number, rng: () => number = Math.random): PatlamaSonucu {
  return tasPatlat(d, i, PATLAMA_KUCUK, 0, rng);
}

/** Merdivenden bir alt kata in. */
export function merdivenIn(d: CiftlikDurum): Kat | null {
  const m = d.magara;
  if (m.kat === null || m.kat >= KUYU_SON) return null;
  // 50. katın merdiveni Kristal Kalbi bulunmadan açılmaz.
  if (m.kat === MAGARA_KAT && !m.kalbi) return null;
  katAyarla(d, m.kat + 1);
  return gunceKat(d);
}

/** Dinlenme çeşmesi: günde bir kez iki kristal hediye eder. Verdiği kristalleri döndürür. */
export function cesmeDokun(d: CiftlikDurum, rng: () => number = Math.random): MadenId[] {
  const m = d.magara;
  if (m.kat === null || !dinlenmeMi(m.kat) || m.cesmeGun === d.gun) return [];
  m.cesmeGun = d.gun;
  m.kayit = Math.max(m.kayit, m.kat);
  const havuz = kristalHavuzu(m.kat);
  const out: MadenId[] = [];
  for (let n = 0; n < 2; n++) { const r = havuz[Math.floor(rng() * havuz.length)]; madenEkle(d, r); out.push(r); }
  say(d, "cesme");
  return out;
}

/** Kristal Kalbi: mağaranın sonu. Bir kez; sonra her sabah bir kristal. */
export function kalbiDokun(d: CiftlikDurum): boolean {
  const m = d.magara;
  if (m.kat !== MAGARA_KAT || m.kalbi) return false;
  m.kalbi = true;
  say(d, "kristalKalbi");
  for (const r of ["mavi", "pembe", "sari", "beyaz"] as KristalRenk[]) madenEkle(d, r, 2);
  return true;
}

/** 🎁 Hazine sandığı (10'un katlarında): bir kez; altın + üç maden. */
/**
 * 💰 MADEN ARTIK ÇIKMAZ SOKAK DEĞİL (`docs/ciftlik-ana-plan.md` §5). Eskiden cevher ve kristal
 * SATILAMIYOR, maden TECRÜBE PUANI vermiyordu: 50 kat inen oyuncu ile hiç inmeyen arasında altın
 * farkı yoktu (bot ölçümü). Artık fazla maden Atölye'de satılır ve yeni kata ilk iniş puan verir.
 * ✨ Işık tozu satılmaz (zindanın anahtarı). Fiyatlar BAŞLANGIÇ DEĞERİ.
 */
export const MADEN_FIYAT: Record<MadenId, number> = { bakir: 8, gumus: 20, altin: 45, mavi: 15, pembe: 20, sari: 30, beyaz: 80, isik: 0 };
export const MADEN_KAT_XP = 3;
export const MADEN_SANDIK_XP = 8;
/** `adet` kadar (en çok eldeki kadar) maden satar; kazanılan altını döndürür. */
/** 🌉 Taş Kemer onarıldıysa Demirci %25 fazla öder (`_ciftlikOnarim.ts`). */
export const MADEN_FAZLA = 1.25;
export const madenBirimFiyat = (d: CiftlikDurum, m: MadenId) => Math.round(MADEN_FIYAT[m] * (d.onarim.includes("kopru") ? MADEN_FAZLA : 1));
export function madenSat(d: CiftlikDurum, m: MadenId, adet: number): number {
  const n = Math.max(0, Math.min(Math.floor(adet), d.maden[m] ?? 0));
  const altin = n * madenBirimFiyat(d, m);
  if (!n || !altin) return 0;
  d.maden[m] = (d.maden[m] ?? 0) - n;
  if (d.maden[m]! <= 0) delete d.maden[m];
  d.altin += altin;
  d.bugunKazanc += altin;
  d.sayac.kazanc = (d.sayac.kazanc ?? 0) + altin;
  return altin;
}

export function sandikAc(d: CiftlikDurum): { altin: number; madenler: MadenId[] } | null {
  const m = d.magara;
  if (m.kat === null || !sandikKatiMi(m.kat) || (m.sandik ?? []).includes(m.kat)) return null;
  m.sandik = [...(m.sandik ?? []), m.kat];
  const o = SANDIK_ODUL(m.kat);
  d.altin += o.altin;
  d.xp += MADEN_SANDIK_XP;
  d.sayac.kazanc = (d.sayac.kazanc ?? 0) + o.altin;
  for (const x of o.maden) madenEkle(d, x);
  say(d, "madenSandik");
  return { altin: o.altin, madenler: o.maden };
}
export const sandikAcildiMi = (d: CiftlikDurum, kat: number) => (d.magara.sandik ?? []).includes(kat);

/** Parıltı Böceği'ne dokun: kristal bırakıp kaçar. */
export function bocekYakala(d: CiftlikDurum, b: number, rng: () => number = Math.random): MadenId | null {
  const m = d.magara;
  if (m.kat === null || m.bocek.includes(b)) return null;
  const k = gunceKat(d);
  if (!k || b < 0 || b >= k.bocekler.length) return null;
  m.bocek.push(b);
  const havuz = kristalHavuzu(m.kat);
  const r = havuz[Math.floor(rng() * havuz.length)];
  madenEkle(d, r);
  say(d, "bocek");
  return r;
}

// ---- Atölye -------------------------------------------------------------
export type AtolyeId = "kazma2" | "kazma3" | "kazma4" | "kazma5" | "balta2" | "balta3" | "balta4" | "capa3" | "kova4" | "eldiven" | "madalyon" | "kolye" | "fiskiye" | "can" | "fener2" | "fenerler";
export interface AtolyeTarif {
  id: AtolyeId; ikon: string; ad: string; aciklama: string;
  /** İngilizceleri (ayrı yazılmış). */
  adEn: string; aciklamaEn: string;
  /** Maden, odun, taş ve 🌟 kelime yıldızı (alet kademeleri yıldız ister: bilgiyle güçlenilir). */
  bedel: Bedel; altin: number;
  /** Bu seviyeden önce yapılamaz (yoksa hep açık). */
  seviye?: number;
  /** Bir kez yapılır mı. */
  tek: boolean;
}
/*
 * 🪜 ALET MERDİVENİ (`docs/ciftlik-ana-plan.md` §5.2, §6.2): her kademe bir öncekinden pahalı, malzemesi
 * daha derinden gelir ve 🌟 KELİME YILDIZI ister. Yıldız yalnız doğru bilinen kartlardan gelir: alet
 * altınla değil bilgiyle büyür. ⭐13'ten sonra her seviye bir şey açar (`SEVIYE_ACILIM`).
 */
export const ATOLYE: AtolyeTarif[] = [
  { id: "kazma2", ikon: "⛏️", ad: "Bakır kazma", aciklama: "İki kat güçlü: 11-20. katların kazması", adEn: "Copper pickaxe", aciklamaEn: "Two times stronger: the pickaxe for floors 11-20", bedel: { bakir: 6, yildiz: 5 }, altin: 120, tek: true },
  { id: "kazma3", ikon: "⛏️", ad: "Gümüş kazma", aciklama: "Dört kat güçlü: 21-30. katların kazması", adEn: "Silver pickaxe", aciklamaEn: "Four times stronger: the pickaxe for floors 21-30", bedel: { gumus: 6, mavi: 4, yildiz: 10 }, altin: 400, tek: true },
  { id: "kazma4", ikon: "⛏️", ad: "Altın kazma", aciklama: "Yedi kat güçlü: 31. kattan sonrası için", adEn: "Gold pickaxe", aciklamaEn: "Seven times stronger: for floor 31 and deeper", bedel: { altin: 6, beyaz: 4, yildiz: 20 }, altin: 900, tek: true },
  { id: "kazma5", ikon: "💎", ad: "Kristal kazma", aciklama: "On iki kat güçlü: en derin katlar oyun gibi", adEn: "Crystal pickaxe", aciklamaEn: "Twelve times stronger: the deepest floors are easy", bedel: { altin: 12, beyaz: 8, yildiz: 30 }, altin: 2500, tek: true, seviye: 17 },
  { id: "balta2", ikon: "🪓", ad: "Bakır balta", aciklama: "Her kütükten 2 yerine 3 odun; tarladaki kütükleri keser", adEn: "Copper axe", aciklamaEn: "3 wood from every log, not 2; it cuts the logs in the field", bedel: { bakir: 4, yildiz: 3 }, altin: 150, tek: true },
  { id: "balta3", ikon: "🪓", ad: "Gümüş balta", aciklama: "Her kütükten 4 odun", adEn: "Silver axe", aciklamaEn: "4 wood from every log", bedel: { gumus: 8, yildiz: 10 }, altin: 600, tek: true, seviye: 13 },
  { id: "balta4", ikon: "🪓", ad: "Altın balta", aciklama: "Her kütükten 6 odun", adEn: "Gold axe", aciklamaEn: "6 wood from every log", bedel: { altin: 8, yildiz: 20 }, altin: 1500, tek: true, seviye: 15 },
  { id: "capa3", ikon: "⛏️", ad: "Kristal çapa", aciklama: "Bir vuruşta 5 kareyi çapalar (altın çapadan sonra)", adEn: "Crystal hoe", aciklamaEn: "Hoes 5 squares in one hit (after the gold hoe)", bedel: { altin: 8, beyaz: 2, yildiz: 25 }, altin: 1800, tek: true, seviye: 14 },
  { id: "kova4", ikon: "🪣", ad: "Kristal kova", aciklama: "Bir dökmede 5 kareyi sular, 100 su alır (büyük kovadan sonra)", adEn: "Crystal bucket", aciklamaEn: "Waters 5 squares at once and holds 100 water (after the magic bucket)", bedel: { altin: 8, mavi: 6, yildiz: 25 }, altin: 1800, tek: true, seviye: 16 },
  { id: "eldiven", ikon: "🧤", ad: "Hasat eldiveni", aciklama: "Hasat sorusunu bilince 3 yerine 5 ürün", adEn: "Harvest gloves", aciklamaEn: "5 crops, not 3, when you know the harvest question", bedel: { gumus: 10, yildiz: 30 }, altin: 3000, tek: true, seviye: 18 },
  { id: "madalyon", ikon: "🏅", ad: "Yıldız madalyonu", aciklama: "Doğru bildiğin her yeni karttan 2 yıldız", adEn: "Star medal", aciklamaEn: "2 stars for every new card you know", bedel: { beyaz: 6, yildiz: 40 }, altin: 5000, tek: true, seviye: 19 },
  { id: "kolye", ikon: "💍", ad: "Kristal yüzük", aciklama: "Her Pıtırcık sever — hediye et", adEn: "Crystal ring", aciklamaEn: "Every Pıtırcık loves it — give it as a gift", bedel: { pembe: 3, bakir: 1 }, altin: 0, tek: false },
  { id: "fiskiye", ikon: "⛲", ad: "Kristal fıskiye", aciklama: "Tarlaya bir fıskiye daha", adEn: "Crystal sprinkler", aciklamaEn: "One more sprinkler for the field", bedel: { sari: 3, gumus: 2 }, altin: 0, tek: false },
  { id: "can", ikon: "🔔", ad: "Kristal çan", aciklama: "Koyunları toplar (yayla yolunda)", adEn: "Crystal bell", aciklamaEn: "Calls the sheep together (on the meadow road)", bedel: { mavi: 4, bakir: 2 }, altin: 60, tek: true },
  // ✨ Işık tozu (Gölge Mağarası / Ateşböceği Korusu) tarifleri.
  { id: "fener2", ikon: "🔦", ad: "Güçlü fener", aciklama: "Gölge Mağarası'nda ışık daha uzağa, daha geniş vurur", adEn: "Strong lamp", aciklamaEn: "In the Shadow Cave, the light goes farther and wider", bedel: { isik: 10 }, altin: 0, tek: true },
  { id: "fenerler", ikon: "🏮", ad: "Bahçe fenerleri", aciklama: "Gece çiftliğin yolunu fenerler aydınlatır", adEn: "Garden lamps", aciklamaEn: "At night, lamps light the road on your farm", bedel: { isik: 12, bakir: 2 }, altin: 50, tek: true },
];
/** Atölye tarifini kim yapar: kazmaları maden ağzındaki ⛏️ Madenci, gerisini ⚒️ Demirci. */
export const atolyeSaticisi = (id: string): "madenci" | "demirci" => (id.startsWith("kazma") ? "madenci" : "demirci");
/** Tarladaki + eldeki fıskiye sınırı — dükkândaki `FISKIYE_AZAMI` ile AYNI (bekçi eşitliği sınar). */
export const ATOLYE_FISKIYE_SINIR = 16;
const KAYNAK_ANAHTARLARI = ["odun", "tas", "yildiz"] as const;
const kaynakAnahtariMi = (k: BedelId): k is (typeof KAYNAK_ANAHTARLARI)[number] => (KAYNAK_ANAHTARLARI as readonly string[]).includes(k);
/** Bedel sözlüğündeki bir kalemden eldeki miktar (maden ya da odun/taş/yıldız). */
const atolyeEldeki = (d: CiftlikDurum, k: BedelId) => (kaynakAnahtariMi(k) ? d.kaynak[k] : madenAdet(d, k));
/** Seviyeyi `_ciftlikMantik` vermeden okuyabilmek için (döngü olmasın): eşik tablosu oyun tarafından verilir. */
export function atolyeEngel(d: CiftlikDurum, t: AtolyeTarif, seviye = Number.POSITIVE_INFINITY): null | "sahip" | "eksik" | "once" | "dolu" | "mod" | "seviye" {
  if (t.tek && d.esya[`atolye:${t.id}`]) return "sahip";
  if (t.seviye !== undefined && seviye < t.seviye) return "seviye";
  if (t.id === "kazma5" && d.magara.kazma < 4) return "once";
  if (t.id === "balta3" && d.aletler.balta < 2) return "once";
  if (t.id === "balta4" && d.aletler.balta < 3) return "once";
  if (t.id === "capa3" && d.aletler.capa < 2) return "once";
  if (t.id === "kova4" && d.aletler.kova < 3) return "once";
  // Güçlü fener yalnız Gölge Mağarası'nda işe yarar: Sakin modda tozunu boşa harcatma.
  if (t.id === "fener2" && d.oyunModu === "sakin") return "mod";
  if (t.id === "fiskiye" && Object.values(d.kareler).filter((k) => k.fiskiye).length + (d.esya.fiskiye ?? 0) >= ATOLYE_FISKIYE_SINIR) return "dolu";
  if (t.id === "kazma3" && d.magara.kazma < 2) return "once";
  if (t.id === "kazma4" && d.magara.kazma < 3) return "once";
  if (d.altin < t.altin) return "eksik";
  for (const [m, n] of Object.entries(t.bedel) as Array<[BedelId, number]>) if (atolyeEldeki(d, m) < n) return "eksik";
  return null;
}
export function atolyeYap(d: CiftlikDurum, id: AtolyeId, seviye = Number.POSITIVE_INFINITY): boolean {
  const t = ATOLYE.find((a) => a.id === id);
  if (!t || atolyeEngel(d, t, seviye)) return false;
  d.altin -= t.altin;
  for (const [m, n] of Object.entries(t.bedel) as Array<[BedelId, number]>) {
    if (kaynakAnahtariMi(m)) d.kaynak[m] = Math.max(0, d.kaynak[m] - n);
    else d.maden[m] = madenAdet(d, m) - n;
  }
  if (t.tek) d.esya[`atolye:${t.id}`] = 1;
  if (id === "kazma2") d.magara.kazma = 2;
  else if (id === "kazma3") d.magara.kazma = 3;
  else if (id === "kazma4") d.magara.kazma = 4;
  else if (id === "kazma5") d.magara.kazma = 5;
  else if (id === "balta2") d.aletler.balta = 2;
  else if (id === "balta3") d.aletler.balta = 3;
  else if (id === "balta4") d.aletler.balta = 4;
  else if (id === "capa3") d.aletler.capa = 3;
  else if (id === "kova4") { d.aletler.kova = 4; d.kovaKapasite = 100; d.kovaSu = 100; }
  else if (id === "kolye") d.esya.kolye = (d.esya.kolye ?? 0) + 1;
  else if (id === "fiskiye") d.esya.fiskiye = (d.esya.fiskiye ?? 0) + 1;
  say(d, "atolye");
  if (id === "kazma2" || id === "kazma3" || id === "kazma4" || id === "kazma5") say(d, "kazma");
  return true;
}

/** Kayıt göçü: eski kayıtta mağara yok. */
export function magaraCoz(v: unknown): MagaraDurum {
  const t = yeniMagara();
  if (!v || typeof v !== "object") return t;
  const m = { ...t, ...(v as Partial<MagaraDurum>) };
  m.enDerin = Math.max(0, Math.min(KUYU_SON, Number(m.enDerin) || 0));
  m.kayit = Math.max(1, Math.min(m.enDerin || 1, Number(m.kayit) || 1));
  m.kat = null;                         // kayıttan açılınca hep dışarıda
  // Kırılanlar KORUNUR (aynı gün yeniden girince kat aynı kalsın — bkz. kirilanKat).
  const sayilar = (x: unknown) => (Array.isArray(x) ? x.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < MAGARA.gen * MAGARA.der) : []);
  m.kirilan = sayilar(m.kirilan); m.bocek = sayilar(m.bocek); m.soruBitti = sayilar(m.soruBitti);
  m.katGun = Number(m.katGun) || 0;
  const ham = m.gunKatlar as unknown, katlar: Record<string, KatHali> = {};
  if (ham && typeof ham === "object") for (const [k, h] of Object.entries(ham as Record<string, Partial<KatHali> | null>)) {
    if (/^\d+$/.test(k) && Number(k) >= 1 && Number(k) <= KUYU_SON && h && typeof h === "object") katlar[k] = { kirilan: sayilar(h.kirilan), bocek: sayilar(h.bocek), soruBitti: sayilar(h.soruBitti) };
  }
  m.gunKatlar = Object.keys(katlar).length ? katlar : undefined;
  if (![1, 2, 3, 4, 5].includes(m.kazma)) m.kazma = 1;
  m.sandik = Array.isArray(m.sandik) ? [...new Set(m.sandik.filter((k) => Number.isInteger(k) && sandikKatiMi(k)))] : [];
  m.acik = !!m.acik; m.kalbi = !!m.kalbi;
  return m;
}
