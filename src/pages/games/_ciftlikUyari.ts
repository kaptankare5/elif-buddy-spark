/**
 * Kelime Çiftliği — AYNI UYARININ TEKRARI ve HEDEF ÖNİZLEME SİMGESİ (tur 60, 24 Kasım 2026). Saf modül.
 *
 * Kullanıcı: art arda basınca aynı uyarı ("Tohum yok", "Tarla dolu: daha iyi çapa lazım", su yok…) her basışta
 * yeniden çıkıyor, çocuğun yanında üst üste biniyordu. Kural:
 *  - Aynı SEBEP ilk kez → kısa yazı (yeri değişmez; köşeye taşınmaz) + "hayır" sesi.
 *  - Aynı sebep `UYARI_TEKRAR_MS` içinde yine gelirse → yazı YOK; eksik olan şey HUD'da sallanır + yumuşak "tok".
 *  - Aynı eksik art arda `COZUM_OKU_SAYI`. kez takılınca → çözümü gösteren ok (yanında hedefin simgesi); tur 65'ten
 *    beri çocuk oraya varana ya da eksik gelene dek kalır (`cozumOkuSursunMu`, üst sınır `COZUM_OKU_MS`).
 * Sallanma 7 yaş altı ya da Sakin kipte daha büyük ve parlamalı.
 *
 * Hedef önizleme (madendeki çerçeve gibi): çocuğun önündeki hedefin çevresinde ince çerçeve ve üstünde küçük
 * iş simgesi. İş yapılamıyorsa çerçeve kesik/soluk, simge EKSİK olanı gösterir (boş tohum, boş kova, kilit).
 */

/** Aynı sebebin "tekrar" sayıldığı süre (ms): bundan sonra gelen yine yazıyla söylenir. */
export const UYARI_TEKRAR_MS = 7000;
/** Aynı eksik art arda kaçıncı kez takılınca çözüm oku çıkar. */
export const COZUM_OKU_SAYI = 3;

/** Uyarının sebebi (aynı sebep = aynı anahtar). */
export type UyariSebep =
  | "tohumYok" | "kovaBos" | "tarlaDolu" | "bekle" | "enerji"
  | "agacBuyuyor" | "arilarBal" | "elmaYakinda" | "hediyeYarin" | "sepetBos"
  | "ormanKapali" | "derinKapali" | "maske" | "hamamKapali" | "kutukBalta" | "yabaniBalta" | "yabaniKazma" | "madenSeviye"
  /** 🪨 Çok büyük engel: aletle kırılmaz, köydeki Marangoz kaldırır (`_ciftlikDevEngel.ts`). */
  | "yabaniCiftci";

/**
 * Sallanacak HUD parçası (`data-salla`): tohum düğmesi, su çubuğu, enerji çubuğu, büyük eylem düğmesi, eylem
 * düğmesindeki tarla sayısı ("24/24", tur 65: tarla dolunca sallanan bu sayı).
 */
export type SallaYer = "tohum" | "kova" | "enerji" | "eylem" | "tarla";

/**
 * Çözüm okunun EN UZUN kalış süresi (ms). Tur 65 (kullanıcı telefonda: *"biraz yürüdükten sonra ok kayboluyor,
 * neyi gösterdiğini nereden anlayayım?"*): ok artık süreyle kaybolmaz; çocuk hedefe varınca ya da sorun
 * çözülünce (tohum geldi, kova doldu, enerji geldi) kalkar. Bu yalnız unutulmuş bir okun güvenlik sınırı (3 dk).
 */
export const COZUM_OKU_MS = 180_000;
/** Çocuk çözüm yerine bu kadar (blok, yatayda) yaklaşınca "vardı" sayılır ve çözüm oku kalkar. */
export const COZUM_VARIS_BLOK = 2.6;
/**
 * 🧭 Çözüm okunun yanındaki HEDEF SİMGESİ (tur 65): okun neyi gösterdiği okuma bilmeyen çocuğa da belli olsun.
 * Tohum yok / tarla dolu → dükkân 🛒, su yok → gölet 💧, enerji yok → ev 🛏️.
 */
export const COZUM_SIMGE: Readonly<Partial<Record<UyariSebep, string>>> = { tohumYok: "🛒", tarlaDolu: "🛒", kovaBos: "💧", enerji: "🛏️", yabaniCiftci: "🪚" };
/** Ok en az bu kadar (ms) görünür kalmadan "varış"la kalkmaz (çocuk okun neyi gösterdiğini görsün). */
export const COZUM_OKU_EN_AZ_MS = 1500;
/** Çözüm okunun durumu: `t0` çıktığı an, `uzaklasti` çocuk hedeften bir kez uzakta (> varış) oldu mu. */
export interface CozumOku { yer: readonly [number, number, number]; bitis: number; t0: number; uzaklasti: boolean }
/** Çocuk çözüm yerinin dibinde mi (varış mesafesinde). */
export const cozumDibindeMi = (yer: readonly [number, number, number], oyuncu: { x: number; z: number }) =>
  Math.hypot(yer[0] - oyuncu.x, yer[2] - oyuncu.z) <= COZUM_VARIS_BLOK;
/**
 * Çözüm oku sürsün mü (her HUD tikinde; `uzaklasti`yı yerinde günceller). Süre sınırı ya da çiftlikten çıkış
 * kaldırır. VARIŞ ancak çocuk hedeften bir kez uzaklaşıp yaklaşınca ya da ok en az `COZUM_OKU_EN_AZ_MS`
 * görünür kaldıktan sonra kaldırır (hedefin yakınında çıkan ok hemen sönmesin).
 */
export function cozumOkuSursunMu(ok: CozumOku, simdi: number, oyuncu: { x: number; z: number }, ciftlikte: boolean): boolean {
  if (!ciftlikte || simdi > ok.bitis) return false;
  if (!cozumDibindeMi(ok.yer, oyuncu)) { ok.uzaklasti = true; return true; }
  return !(ok.uzaklasti || simdi - ok.t0 >= COZUM_OKU_EN_AZ_MS);
}
/**
 * 🛒 Çözüm YAPILABİLİR Mİ (tur 65): ok yapılamayacak bir çözümü göstermesin. Tohum yok → dükkânda alınabilir
 * (seviye, mevsim, ALTIN yetiyor) bir tohum var mı; tarla dolu → alınabilir daha iyi çapa var mı (en üst çapada ya
 * da altın yetmezken yok). Su (gölet) ve enerji (ev) hep yapılabilir.
 */
export function cozumYapilabilirMi(sebep: UyariSebep, k: { tohumAlinir: boolean; capaAlinir: boolean }): boolean {
  if (sebep === "tohumYok") return k.tohumAlinir;
  if (sebep === "tarlaDolu") return k.capaAlinir;
  return true;
}
/**
 * 🎯 GÖREV YAPILAMAZ MI (tur 65): görev oku "4 havuç tohumu ek" derken tohum yoksa tarlayı (çocuğun başını)
 * gösterip duruyordu. Görevin işi şu an yapılamıyorsa eksiğin sebebi döner; görev oku o zaman çözümü (dükkân,
 * gölet) simgesiyle gösterir: tek ok. `tarlaDolu`: çapalama görevi ama tarla sınırı dolu (daha iyi çapa dükkânda).
 */
export function gorevEngeli(sayac: string, k: { tohum: number; kova: number; tarlaDolu: boolean }): UyariSebep | null {
  if (sayac === "ekim" && k.tohum <= 0) return "tohumYok";
  if (sayac === "sulama" && k.kova <= 0) return "kovaBos";
  if (sayac === "capa" && k.tarlaDolu) return "tarlaDolu";
  return null;
}

/** `bilerek` (tur 75): art arda takılışların kaçı bilerek (ok buna bakar). */
export interface UyariKaydi { son: number; sayi: number; bilerek?: number }
export type UyariSuzgeci = Map<string, UyariKaydi>;
export interface UyariKarari {
  /** `yazi`: ilk kez (yazı + hayır sesi); `salla`: tekrar (yazı yok, eksik olan sallanır + tok). */
  tur: "yazi" | "salla";
  /** Bu sebep art arda kaçıncı kez (aralık `ara`'yı aşınca 1'e döner). */
  sayi: number;
  /** Çözüm oku çıksın mı: `COZUM_OKU_SAYI`. takılış ve sonrası (tur 65; ok zaten açıksa oyun yeniden başlatmaz). */
  ok: boolean;
}

/**
 * Sebebi süzgeçten geçir (süzgeç yerinde güncellenir). Her takılış zamanı yeniler: basmayı sürdüren çocuk yazı görmez.
 * `bilerek` (tur 75, `_ciftlikArtci.ts`): yalnız bilerek takılışlar çözüm okuna sayılır; artçı ya da çok hızlı
 * tekrar basış yazı/sallanmayı bugünkü gibi alır ama oku yaklaştırmaz. Varsayılan `true` (eski davranış).
 */
export function uyariSuz(s: UyariSuzgeci, sebep: string, simdi: number, ara = UYARI_TEKRAR_MS, bilerek = true): UyariKarari {
  const k = s.get(sebep);
  const tekrar = !!k && simdi - k.son <= ara;
  const sayi = tekrar && k ? k.sayi + 1 : 1;
  const b = (tekrar && k ? (k.bilerek ?? k.sayi) : 0) + (bilerek ? 1 : 0);
  s.set(sebep, { son: simdi, sayi, bilerek: b });
  return { tur: tekrar ? "salla" : "yazi", sayi, ok: b >= COZUM_OKU_SAYI };
}

/** Süzgecin baktığı kaynaklar (oyun her HUD tikinde verir). */
export interface UyariKaynak { tohum: number; kova: number; enerji: number; capa: number; balta: number; kazma: number }
/** Kaynak ARTINCA o eksiğin sayacı silinir: sonraki yeni eksiklik yine yazıyla söylenir (sallanmayla değil). */
const KAYNAK_SEBEP: Record<keyof UyariKaynak, UyariSebep[]> = {
  tohum: ["tohumYok"], kova: ["kovaBos"], enerji: ["enerji"], capa: ["tarlaDolu"],
  balta: ["yabaniBalta", "kutukBalta"], kazma: ["yabaniKazma"],
};
/** Önceki ve şimdiki kaynaklara bakıp artanların sebeplerini süzgeçten siler; silinen sebepleri döner. */
export function kaynakSifirla(s: UyariSuzgeci, once: UyariKaynak | null, simdi: UyariKaynak): UyariSebep[] {
  if (!once) return [];
  const silinen: UyariSebep[] = [];
  for (const k of Object.keys(KAYNAK_SEBEP) as Array<keyof UyariKaynak>) {
    if (simdi[k] > once[k] + 1e-9) for (const sb of KAYNAK_SEBEP[k]) if (s.delete(sb)) silinen.push(sb);
  }
  return silinen;
}

/** Küçük çocuk (7 yaş altı) ya da Sakin kip: sallanma daha büyük ve parlamalı. Yaş bilinmiyorsa kipe bakılır. */
export function sallaBuyukMu(yas: number | null, kip: string): boolean {
  return kip === "sakin" || (yas !== null && yas < 7);
}

/** Sallanmanın anahtar kareleri (`Element.animate`) ve süresi (ms). */
export function sallaKareleri(buyuk: boolean): { kareler: Array<Record<string, string | number>>; sure: number } {
  const a = buyuk ? 9 : 4;
  const parla = buyuk ? "drop-shadow(0 0 10px rgba(255,214,74,0.95)) brightness(1.15)" : "none";
  const sade = "drop-shadow(0 0 0 rgba(0,0,0,0)) brightness(1)";
  return {
    sure: buyuk ? 620 : 360,
    kareler: [
      { transform: "translateX(0) scale(1)", filter: sade },
      { transform: `translateX(${-a}px) scale(${buyuk ? 1.12 : 1})`, filter: parla },
      { transform: `translateX(${a}px) scale(${buyuk ? 1.12 : 1})`, filter: parla },
      { transform: `translateX(${-a * 0.6}px) scale(${buyuk ? 1.06 : 1})`, filter: parla },
      { transform: `translateX(${a * 0.4}px) scale(1)`, filter: sade },
      { transform: "translateX(0) scale(1)", filter: sade },
    ],
  };
}

/** Hedefin önizleme durumu: `hazir` iş yapılır; `eksik` bir şey lazım (kesik çerçeve); `bekle` iş yok (büyüyor…). */
export type HedefDurum = "hazir" | "eksik" | "bekle";
export interface HedefSimge { ikon: string; durum: HedefDurum }

/** Tarla karesinde eksik olanın simgesi (düğmedeki 🛒 yerine NEYİN eksik olduğu). */
export const KARE_EKSIK_SIMGE: Readonly<Record<string, string>> = { tohumYok: "🌱", kovaBos: "🪣", tarlaDolu: "🔒" };
/** Eksik ALET (yabani arazi, köy kütüğü): kilit yerine hangi aletin eksik olduğu (çizik). */
export const ALET_EKSIK_SIMGE: Readonly<Record<"balta" | "kazma", string>> = { balta: "🪓", kazma: "⛏️" };
/** Kademe madalyası (tur 61, büyük/dev kütük ve kaya): gümüş 🥈, altın 🥇; bakırda madalya yok. */
export const KADEME_MADALYA: Readonly<Record<2 | 3 | 4, string>> = { 2: "", 3: "🥈", 4: "🥇" };
/** Eksik aletin simgesi ve kademesi: bakır → 🪓, gümüş → 🪓🥈, altın → 🪓🥇 (sahne madalyayı köşeye küçük çizer). */
export const aletEksikSimge = (alet: "balta" | "kazma", kademe: 2 | 3 | 4 = 2) => ALET_EKSIK_SIMGE[alet] + KADEME_MADALYA[kademe];

/**
 * Bağlam düğmesinin görünümünden (ikon, etkin mi) hedefin simgesi. `eksik`: çağıran biliyorsa eksik olanın simgesi
 * (boş tohum 🌱, boş kova 🪣, enerji ⚡, kilit 🔒). Düğmede 🔒 de eksik sayılır. ⚠️ 🛒 sayılmaz: dükkânın ve
 * tüccarın kendi simgesi de 🛒 (orada iş yapılır); "alınmalı" anlamındaki 🛒'yi çağıran `eksik` ile çevirir.
 */
export function hedefSimgesi(g: { ikon: string; aktif: boolean }, eksik?: string | null, bekle = false): HedefSimge {
  if (eksik) return { ikon: eksik, durum: "eksik" };
  if (g.ikon === "🔒") return { ikon: g.ikon, durum: "eksik" };
  // `bekle`: düğme basılır ama iş olmaz (meyvesiz elma ağacı, bugün kullanılmış hamam, dolu kovayla kuyu).
  if (!g.aktif || bekle) return { ikon: g.ikon, durum: "bekle" };
  return { ikon: g.ikon, durum: "hazir" };
}

/**
 * 🌾 TARLA KARESİNDE ÖNİZLEME VAR MI (tur 64, kullanıcı telefonda: *"nereye gitsem sürekli ekranda oynayan yuvarlak
 * nesne var… özellikle tarlada"*). Simge yalnız bir ŞEYİN önünde çıkar; boş çimen (çapala), sınır dolu tarla
 * (kilit), boş/sürülü toprak (tohum yok, boş toprağı sulamak) ve büyümekte olan ekin (bekle) için ÇIKMAZ. Tarlada
 * yalnız gerçek iş: susamış ekin (su ya da boş kova), tohum varken sürülü boş kare (ekim), olgun ekin (toplama),
 * elde seçili fıskiye ya da çimen tohumu. Basınca geri bildirim yine `uyar` süzgecinden gelir (değişmedi).
 * `ekinVar`: karede ekin var mı (sula/kovaBos boş toprakta da çıkar: orada iş yok sayılır).
 */
export function kareOnizlemeVarMi(eylem: string, ekinVar: boolean): boolean {
  if (eylem === "ek" || eylem === "hasat" || eylem === "fiskiye" || eylem === "cimen") return true;
  if (eylem === "sula" || eylem === "kovaBos") return ekinVar;
  return false;
}

/** 🚶 Çocuk durduktan sonra simgenin belirmesi için beklenen süre (sn). Yürürken simge ve çerçeve tamamen gizli. */
export const HEDEF_DURMA_SN = 0.3;
/** Bu hızın (blok/sn) üstünde çocuk "yürüyor" sayılır (eski eşik: kare başına 0,004 blok = 60 karede ≈ 0,24 blok/sn). */
export const HEDEF_YURUR_HIZ = 0.25;
/** Bir karedeki yer değiştirmeden (blok) ve kare süresinden (sn) "yürüyor mu": kare hızından bağımsız. dt ≤ 0: durgun. */
export const hedefYururMu = (adim: number, dt: number) => dt > 0 && adim / dt > HEDEF_YURUR_HIZ;
/** Belirme hızı (saniyede): 0'dan 1'e ≈ 0,25 sn'de yumuşakça. */
export const HEDEF_BELIRME_HIZ = 4;
/**
 * Bir karede simge/çerçeve görünürlüğü (0 gizli … 1 net). Yürürken 0 ve durma sayacı sıfırlanır; durunca
 * `HEDEF_DURMA_SN` dolana dek 0 kalır, sonra yumuşakça 1'e çıkar.
 */
export function hedefNetAdim(net: number, durma: number, yurur: boolean, dt: number): { net: number; durma: number } {
  if (yurur) return { net: 0, durma: 0 };
  const d = durma + dt;
  return { net: d < HEDEF_DURMA_SN ? 0 : Math.min(1, net + dt * HEDEF_BELIRME_HIZ), durma: d };
}

// ---- 🧭 OK YALNIZ İLK SEFERDE, SONRA SALLANAN SİMGE ------------------------------------------------------------
/**
 * Kullanıcı (24 Kasım 2026): *"tohum, kovayla su almak, marangoza götürmek… ok işaretleri var ya; ilk defa karşılaşıyorsa
 * 1 kere göstersin, ondan sonra sağ üstte simge çıksın, o titresin. Mesela marangoz simgesi."* Bir sebebin çözüm oku
 * (uyarıdan ya da görevden) bu cihazda BİR KEZ çıkar; sonraki takılışlarda ok yerine sağ sütunun altında çözümün simgesi
 * (🛒 💧 🛏️ 🪚) sallanarak durur. Simgeye dokununca ok bir kez daha gösterilir. Kayıt cihazda (oyun kaydını değiştirmez).
 */
export const OK_GORULEN_ANAHTAR = "ciftlik-cozum-oku-gorulen";
export function okGorulenOku(): Set<string> {
  try { const v = JSON.parse(localStorage.getItem(OK_GORULEN_ANAHTAR) ?? "[]"); return new Set(Array.isArray(v) ? v.filter((x) => typeof x === "string") : []); }
  catch { return new Set(); }
}
export function okGorulenYaz(s: ReadonlySet<string>) {
  try { localStorage.setItem(OK_GORULEN_ANAHTAR, JSON.stringify([...s])); } catch { /* gizli pencere */ }
}
/** Çözüm ipucu: ok mu (ilk kez), simge mi (sonra)? Görülmemişse görüldü yazılır. */
export function cozumIpucu(gorulen: Set<string>, sebep: UyariSebep): "ok" | "simge" {
  if (gorulen.has(sebep)) return "simge";
  gorulen.add(sebep);
  okGorulenYaz(gorulen);
  return "ok";
}
