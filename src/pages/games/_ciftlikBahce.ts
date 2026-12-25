// 🍎 Kelime Çiftliği — TARLA/BAHÇE OYUNLARI (saf kurallar; React/three yok).
//
// Paket D (docs/ciftlik-icerik-plani.md §4): ağacı sallayınca elmalar YAĞAR ve
// çocuk sepetiyle (kendisiyle) yakalar; öğleden sonra tarlaya kargalar iner,
// yanlarına koşunca uçarlar. İkisi de CEZASIZ: yakalanmayan elma kaybolmaz
// (ağacın verdiği iki elma zaten sepette), karga ekin YEMEZ.
import { tohumluRastgele, MEYVE_SLOTLARI, KOVAN_SLOTLARI } from "./_ciftlikHarita";
import type { CiftlikDurum } from "./_ciftlikMantik";

const say = (d: CiftlikDurum, s: string, n = 1) => { d.sayac[s] = (d.sayac[s] ?? 0) + n; };
const sepeteKoy = (d: CiftlikDurum, u: string, n: number) => { d.sepet[u] = (d.sepet[u] ?? 0) + n; };

// ---- Meyve yağmuru (HASAT ŞOVU) — v3: YAKALAMA OYUNU ---------------------------------
// v2 (5 Kasım): elmalar gövdenin dibine, 1.6-2.8 blok halkaya düşüyordu — karakterin hemen
// yanına, küçücük bir alana; ekranda "yakalama oyunu" gibi durmuyordu (8 Kasım ekran görüntüsü).
// ⚠️ v3 (kullanıcı, 8 Kasım 2026: *"ağacı bayağı büyüt, düşüşü yavaşlat, düşerken yakalamaya
// çalışalım — 2 boyutlu meyve toplama oyunları gibi: yukarıdan bir şeyler düşüyor, bomba oluyor,
// bombayı toplamamaya çalışıyorsun; bizde de toplanmayacak şeyler olsun"*). Türün ortak kuralları
// (`docs/ciftlik-hasat-arastirma.md`): tek eksende hareket + YAVAŞ, SABİT hızlı düşüş + iniş
// yerinde gölge/halka + iyi ile kötü bir bakışta ayrılır + tempo yavaştan hızlanır.
//  · Meyveler tacın ÖNÜNE (güneyine, kameraya doğru) açık bir ŞERİDE iner (`SERIT`): çocuk ağacın
//    önünde sağa-sola koşar, taç onu örtmez. İniş yerleri rastgele yürüyüş: ardışık iki İYİ meyve
//    arası, aradaki sürede yürünebilecek mesafeyi aşmaz (`yetisir`) — kusursuz oyun hep mümkün.
//  · KAÇINILACAK ŞEYLER (bomba yerine — şiddetsiz): 🤢 çürük meyve (sinekli) ve 🪵 kuru dal.
//    Yakalamak hiçbir şey ALMAZ (ceza yok), yalnız seriyi bozar; dal "tok" der. İyi meyvelerin
//    iniş yerinden uzağa düşerler (`KOTU_ARA`): iyiyi yakalamak kötüyü yakalamaya zorlamaz.
//  · Yerden +1, HAVADA +2 (v2'nin kuralı, kullanıcının: "yere düşerse bir elma, havada toplarsa
//    kaliteli"). Yakalanmayan meyve KAYBOLMAZ: bir süre sonra kendisi sepete uçar.
//  · Bazen (`SORU_SANSI`) yağmurun sonunda ALTIN ELMA, öteki günlerde tempo izin verirse sıradan bir
//    yağmur elması (`soruAday`) DÜŞERKEN sorulur (v5, aşağıda "DÜŞERKEN SORU"): yere yakın resimli
//    şık TABLALARI çıkar, elma tam ortalarına süzülür, çocuk doğru resmin tablasına geçer; elma oraya
//    kayar. Doğruysa 3, değilse 1 (`altinElma`).
export interface YagmurAyar {
  /** İyi meyve ve kaçınılacak şey sayısı (koca ağaç; bahçe ağacı yarısı). */
  iyi: number; kotu: number;
  /** İki düşüş arası (sn): ilk → son (tempo yavaştan hızlanır). En kısası bile `TEK_TEK_SN`'den uzun. */
  araBas: number; araSon: number;
  /** Süzülme hızı (blok/sn) — sabit: çocuk ne zaman yetişeceğini kestirebilsin. */
  hiz: number;
}
export type YagmurZorluk = "kolay" | "orta" | "zor";
// ⚠️ TEK TEK (kullanıcı, 9 Kasım 2026: *"hepsi birden aşağı iniyor gibi oluyor — tek tek
// yakalayabilirsin; aynı anda iki tane birden yere değerse çok iyi olmayabilir"*). ÖLÇÜLDÜ (tarayıcı,
// yakalamadan): aralık 1.25 → 0.82 sn, süzülme ~5 sn → havada aynı anda 5 şey; son meyve ile altın
// elma 0.2 sn arayla yere indi. Artık aralık süzülme süresinin üçte birinden uzun (havada en çok
// `HAVADA_AZAMI` şey, alçaktaki "sıradaki" — halkası parlak, ötekiler soluk) ve iki iniş arası hep
// `TEK_TEK_SN`'den uzun. Sayılar biraz azaldı ki gösteri uzamasın (orta ~25 sn).
export const YAGMUR_AYAR: Record<YagmurZorluk, YagmurAyar> = {
  kolay: { iyi: 6, kotu: 2, araBas: 2.4, araSon: 1.9, hiz: 1.3 },
  orta: { iyi: 7, kotu: 3, araBas: 2.1, araSon: 1.6, hiz: 1.55 },
  zor: { iyi: 9, kotu: 4, araBas: 1.8, araSon: 1.35, hiz: 1.85 },
};
/** İki şeyin sepete/yere varışı arasındaki en kısa süre (sn) — her zorlukta. */
export const TEK_TEK_SN = 1.3;
/** Havada (koptuğundan yere inene dek) aynı anda en çok bu kadar yağmur şeyi. */
export const HAVADA_AZAMI = 3;
/**
 * Süzülme zaman çizelgesi (sahne bunları kullanır; bekçi buradan hesaplar). Koca ağaçta kopan meyve
 * `ELMA_POP_SN`'de tacın altından şeridin üstüne (`ELMA_SUZ_Y`) iner, sonra sabit hızla süzülür;
 * bahçe ağacında `POP_SN` ve tacın altı (`bahceSuzY`). v5: 6.2/1.0 → 5.6/0.9 (havada daha kısa kalır,
 * süzülme hızı — kullanıcının sevdiği "pervane" — aynı).
 */
export const ELMA_SUZ_Y = 5.6, ELMA_POP_SN = 0.9, POP_SN = 0.6;
/** Hasatta bahçe ağacı bu kat büyür (küçük kutu taç → koca ağaç kadar). */
export const BAHCE_DEV_OLCEK = 2.8;
/** Bahçe ağacının devinde süzülmenin başladığı yükseklik (tacın altı). `govde` = kütük boyu. */
export const bahceSuzY = (govde: number) => Math.max(2.6, (govde - 0.3) * BAHCE_DEV_OLCEK);
/** Bir yağmur şeyinin koptuğundan yere inene dek havada geçen süre (sn). */
export const havadaSure = (suzY: number, pop: number, hiz: number) => pop + suzY / hiz;
/** Oyuncunun yürüme hızı (blok/sn — `CiftlikGame.YURUME_HIZI`); yetişme payı bunun bir kesri. */
export const YURUME = 3.7, YETISME_PAYI = 0.62;
/** Kaçınılacak şey, komşu iyi meyvelerin iniş yerinden en az bu kadar uzak (blok). */
export const KOTU_ARA = 1.5;
/** İniş şeridi: merkeze göre x ∈ [−yari, yari], z ∈ [z0, z1] (+z GÜNEY = kameraya doğru). */
export const SERIT = {
  // v4: koca ağaç dev (taç 16 blok) — şerit 12 × 4 blok, tacın altından değil ÖNÜNDEN başlar
  // (yakın uçta süzülen meyveyi tacın ön yüzü örtüyordu; bekçi ışınla sınar).
  elma: { yari: 6.0, z0: 3.6, z1: 7.6 },
  bahce: { yari: 2.7, z0: 1.6, z1: 3.0 },
} as const;
/** Ardışık iki iniş yeri `sure` saniyede yürünebilir mi (pay bırakarak). */
export const yetisir = (a: { dx: number; dz: number }, b: { dx: number; dz: number }, sure: number) =>
  Math.hypot(a.dx - b.dx, a.dz - b.dz) <= YURUME * YETISME_PAYI * sure + 1e-9;
/** Eski adlar (testler/çağıranlar): koca ağacın yağmuru ve şerit. */
export const ELMA_YAGMUR = YAGMUR_AYAR.orta.iyi + YAGMUR_AYAR.orta.kotu;
export const ELMA_YAKIN = SERIT.elma.z0, ELMA_UZAK = SERIT.elma.z1;
/** İlk iki düşüş arası (sn) — tempo buradan başlar. */
export const ELMA_ARA = YAGMUR_AYAR.orta.araBas;
/**
 * İlk yağmur meyvesinin gecikmesi (sn): ağaç büyür, sallamanın kendi elmaları gövdenin dibine düşer
 * (`otoListesi`), SONRA yağmur başlar — ikisi üst üste binmesin (eskiden 2.9: ilk yağmur meyvesi
 * kendi elmalarıyla birlikte havadaydı).
 */
export const ELMA_ILK = 4.0;
export interface DusenElma {
  /** Ağacın MERKEZİNE göre iniş yeri (blok) ve düşmeye başlama gecikmesi (sn). */
  dx: number; dz: number; gecikme: number;
  /** Çürük meyve (kahverengi, sinekli): yakalayınca "Iyy!", hiçbir şey olmaz. */
  curuk: boolean;
  /** Kuru dal: yakalayınca "Tok!", seri bozulur. */
  dal?: boolean;
  /** Altın elma = SORU elması: dalda bekler; soru cevaplanınca (ya da süre dolunca) düşer. */
  altin: boolean;
  /** Sallamanın KENDİ elmaları (zaten sepette): yere inince sepete uçar, yakalamak gerekmez. */
  oto?: boolean;
  /** Süzülme hızı (blok/sn); yoksa `YAGMUR_AYAR.orta.hiz`. */
  hiz?: number;
  /**
   * 🎯 SORU ADAYI (v5): sırası gelince oyun soru temposuna sorar (`soruIzni`); izin varsa bu elma
   * DÜŞERKEN sorulur — yere yakın iki tablanın tam ortasına iner. İzin yoksa sıradan meyvedir.
   */
  soruAday?: boolean;
}
/** Kaçınılacak şey mi (çürük ya da dal). */
export const kotuMu = (e: DusenElma) => e.curuk || !!e.dal;
/** Hasatların yarısında altın elma (soru) çıkar — "bazen". */
export const SORU_SANSI = 0.5;
/** Bu hasatta altın elma olacak mı: gün + ağaç tohumuyla (sayfayı yenilemek kurayı değiştirmez). */
export function hasatSoruluMu(gun: number, tuz: number): boolean {
  return tohumluRastgele(gun * 7919 + tuz * 131 + 17)() < SORU_SANSI;
}
/**
 * Bir hasadın yağmuru: `ayar.iyi` meyve + `ayar.kotu` kaçınılacak şey (çürük/dal sırayla), şeritte;
 * istenirse sonda dalda bekleyen altın elma. Gün + tuzla belirlenir (aynı gün aynı yağmur).
 */
export function meyveYagmuru(o: {
  gun: number; mx: number; mz: number; tuz: number; soru: boolean; ilk: number;
  serit: { yari: number; z0: number; z1: number }; ayar: YagmurAyar;
  gecer?: (x: number, z: number) => boolean;
  /** Soru adayı sayısı (altın elma yoksa): koca ağaç 2, bahçe ağacı 1. */
  adaySayisi?: number;
}): DusenElma[] {
  const rng = tohumluRastgele(o.gun * 92821 + o.tuz);
  const { serit: S, ayar: A } = o;
  const N = A.iyi + A.kotu;
  // Kötülerin sırası: dizinin içine yayılır — ilk iki ve son düşüş hep iyi meyve.
  const kotuSira = new Set<number>();
  for (let k = 0; k < A.kotu; k++) {
    let i = Math.max(2, Math.min(N - 2, Math.round(((k + 1) * N) / (A.kotu + 1))));
    while (kotuSira.has(i) && i < N - 2) i++;
    kotuSira.add(i);
  }
  // Zaman çizelgesi: aralık ilk → son doğrusal kısalır.
  const zaman: number[] = [];
  for (let i = 0, t = o.ilk; i < N; i++) {
    if (i > 0) t += A.araBas + (A.araSon - A.araBas) * ((i - 1) / Math.max(1, N - 2));
    zaman.push(t);
  }
  const yurunur = (dx: number, dz: number) => !o.gecer || o.gecer(Math.floor(o.mx + dx), Math.floor(o.mz + dz));
  const seritte = (p: { dx: number; dz: number }) => ({ dx: Math.max(-S.yari, Math.min(S.yari, p.dx)), dz: Math.max(S.z0, Math.min(S.z1, p.dz)) });
  // 1) İYİ meyveler: rastgele yürüyüş — bir öncekinden, aradaki sürede yetişilecek kadar uzakta.
  const iyiSira = [...Array(N).keys()].filter((i) => !kotuSira.has(i));
  const yer = new Map<number, { dx: number; dz: number }>();
  let onceki: { dx: number; dz: number } | null = null, onceT = 0;
  for (const i of iyiSira) {
    let p = { dx: 0, dz: (S.z0 + S.z1) / 2 };
    for (let dene = 0; dene < 24; dene++) {
      let q: { dx: number; dz: number };
      if (!onceki) q = { dx: (rng() - 0.5) * S.yari, dz: S.z0 + rng() * (S.z1 - S.z0) };
      else {
        // Adım: yetişme sınırının %35-100'ü, rastgele yönde (kenara çarparsa içeri seker).
        const sinir = YURUME * YETISME_PAYI * (zaman[i] - onceT);
        const a = rng() * Math.PI * 2, r = sinir * (0.35 + 0.65 * rng());
        q = seritte({ dx: onceki.dx + Math.cos(a) * r, dz: onceki.dz + Math.sin(a) * r * 0.45 });
      }
      p = q;
      if (yurunur(p.dx, p.dz) && (!onceki || yetisir(onceki, p, zaman[i] - onceT))) break;
    }
    yer.set(i, p);
    onceki = p; onceT = zaman[i];
  }
  // 2) KÖTÜLER: çocuğun o sırada arasında koştuğu iki iyi meyvenin (bir önceki ve bir sonraki)
  // iniş yerinden en az `KOTU_ARA` uzakta — iyiyi tutmak kötüyü tutturmaz. ⚠️ Rastgele denemeyle
  // değil ŞERİT TARAMASIYLA: 40 rastgele deneme dar bahçe şeridinde uygun yeri kaçırıp kötü şeyi
  // iyinin 1.3 blok yanına koyuyordu (bekçi yakaladı). Uygun yerler arasından rastgele seçilir.
  for (const i of kotuSira) {
    const onceki = iyiSira.filter((j) => j < i).pop(), sonraki = iyiSira.find((j) => j > i);
    const kom = [onceki, sonraki].filter((j): j is number => j !== undefined).map((j) => yer.get(j)!);
    const uygun: Array<{ dx: number; dz: number }> = [];
    let en = { dx: 0, dz: S.z0 }, enUzak = -1;
    for (let dx = -S.yari; dx <= S.yari + 1e-9; dx += 0.2) for (let dz = S.z0; dz <= S.z1 + 1e-9; dz += 0.2) {
      if (!yurunur(dx, dz)) continue;
      const m = Math.min(...kom.map((p) => Math.hypot(p.dx - dx, p.dz - dz)), 99);
      if (m >= KOTU_ARA) uygun.push({ dx, dz });
      if (m > enUzak) { enUzak = m; en = { dx, dz }; }
    }
    yer.set(i, uygun.length ? uygun[Math.floor(rng() * uygun.length)] : en);
  }
  // 3) SORU ADAYLARI (altın elmanın OLMADIĞI hasatta): dizinin ortasında ve sonlarına doğru birer iyi
  // meyve. Hangisinde gerçekten sorulacağına oyun karar verir (soru temposu — çocuğa göre).
  const aday = new Set<number>();
  if (!o.soru) for (const f of [0.45, 0.75].slice(0, o.adaySayisi ?? 2)) {
    let i = Math.round(f * (N - 1));
    while (i < N - 1 && (kotuSira.has(i) || aday.has(i))) i++;
    if (i >= 2 && i < N - 1 && !kotuSira.has(i)) aday.add(i);
  }
  let kotuNo = 0;
  const out: DusenElma[] = [];
  for (let i = 0; i < N; i++) {
    const p = yer.get(i)!, kotu = kotuSira.has(i);
    const dal = kotu && kotuNo++ % 2 === 1;
    out.push({ dx: p.dx, dz: p.dz, gecikme: zaman[i], curuk: kotu && !dal, ...(dal ? { dal } : {}), altin: false, hiz: A.hiz, ...(aday.has(i) ? { soruAday: true } : {}) });
  }
  // Altın elma: iniş yeri SORUYA göre seçilir (tabla) — buradaki yalnız yedek.
  if (o.soru) out.push({ dx: 0, dz: (S.z0 + S.z1) / 2, gecikme: zaman[N - 1] + 1.4, curuk: false, altin: true, hiz: A.hiz });
  return out;
}
/** Ağacın tohum tuzu: yağmur ve "bugün altın elma var mı" kurası aynı tuzla (sahne ile oyun anlaşsın). */
export const elmaTuz = (x: number, z: number) => x * 131 + z * 17;
export const bahceTuz = (i: number) => 7000 + i * 977;
/** Koca ağaçta bugün altın (soru) elması var mı — ağaç olgunken tacında GÖRÜNÜR. */
export const elmaSoruluMu = (gun: number, x: number, z: number) => hasatSoruluMu(gun, elmaTuz(x, z));
export const bahceSoruluMu = (gun: number, i: number) => hasatSoruluMu(gun, bahceTuz(i));
/** Koca elma ağacının yağmuru. `x, z` = 2×2 gövdenin köşesi (merkez x+1, z+1). */
export function elmaYagmuru(gun: number, x: number, z: number, gecer?: (x: number, z: number) => boolean, soru = false, zorluk: YagmurZorluk = "orta"): DusenElma[] {
  return meyveYagmuru({ gun, mx: x + 1, mz: z + 1, tuz: elmaTuz(x, z), soru, ilk: ELMA_ILK, serit: SERIT.elma, ayar: YAGMUR_AYAR[zorluk], gecer });
}
/** Meyve bahçesi ağacının yağmuru (küçük ağaç: koca ağacınkinin yarısı, dar şerit). `sl` = fidan karesi. */
export const bahceAyar = (a: YagmurAyar): YagmurAyar => ({ ...a, iyi: Math.ceil(a.iyi / 2), kotu: Math.max(1, Math.floor(a.kotu / 2)) });
export const BAHCE_YAGMUR = bahceAyar(YAGMUR_AYAR.orta).iyi + bahceAyar(YAGMUR_AYAR.orta).kotu;
export function bahceYagmuru(gun: number, i: number, sl: { x: number; z: number }, gecer?: (x: number, z: number) => boolean, soru = false, zorluk: YagmurZorluk = "orta"): DusenElma[] {
  return meyveYagmuru({ gun, mx: sl.x + 0.5, mz: sl.z + 0.5, tuz: bahceTuz(i), soru, ilk: ELMA_ILK, serit: SERIT.bahce, ayar: bahceAyar(YAGMUR_AYAR[zorluk]), gecer, adaySayisi: 1 });
}
/**
 * Sallamanın kendi elmaları (`agacSalla` sayısı): ağaç büyüyüp sallanınca hemen düşerler — "pat pat
 * pat" — ve sepete uçarlar. ⚠️ GÖVDENİN DİBİNE, şeridin DIŞINA düşerler (v5): şeride düştüklerinde
 * yakalanamayan (zaten sepette) meyveler yakalanacakların arasına karışıyordu.
 */
export const ELMA_OTO_SAYI = 3;
const OTO_YERLER: Array<[number, number]> = [[0, 2.3], [-1.8, 2.1], [1.8, 2.2]];
/** Kendi meyveleri (zaten sepette): ağaç büyüdükten SONRA, sırayla. `mx, mz` = merkez; `k` = uzaklık katı. */
export function otoListesi(mx: number, mz: number, n: number, gecer?: (x: number, z: number) => boolean, k = 1): DusenElma[] {
  return OTO_YERLER.slice(0, n).map(([ox, oz], i) => {
    const dx = ox * k, dz = oz * k;
    // Yürünmeyen kareye düşecekse biraz daha yakına (gövdenin önü hep açık).
    const ok = !gecer || gecer(Math.floor(mx + dx), Math.floor(mz + dz));
    return { dx: ok ? dx : dx * 0.8, dz: ok ? dz : dz * 0.85, gecikme: 1.45 + i * 0.4, curuk: false, altin: false, oto: true };
  });
}
export function elmaOtoListesi(gecer?: (x: number, z: number) => boolean, x = 0, z = 0): DusenElma[] {
  return otoListesi(x + 1, z + 1, ELMA_OTO_SAYI, gecer);
}
/** Tablanın yarıçapı (blok): çocuk bunun içindeyse o tabladadır. */
export const TABLA_YARICAP = 0.62;
/**
 * Tabla nereye KONMAZ: bahçedeki başka bir ağacın/kovanın altına (kart tacın içinde kalıyordu), günün
 * keşif/hazine/av işaretlerinin üstüne ve (`cevre` > 0 ise) çocuğun dibine. Düşerken soruda çocuğun
 * dibini `soruTablaYerleri` kendisi denetler (`cevre` 0).
 */
export const TABLA_CEVRE = 1.6;
export function tablaUygun(px: number, pz: number, isaretler: Array<{ x: number; z: number }> = [], cevre = TABLA_CEVRE) {
  return (x: number, z: number) =>
    Math.hypot(x - px, z - pz) > cevre &&
    ![...MEYVE_SLOTLARI, ...KOVAN_SLOTLARI].some((sl) => Math.hypot(sl.x + 0.5 - x, sl.z + 0.5 - z) < 1.15) &&
    !isaretler.some((p) => Math.hypot(p.x - x, p.z - z) < 1.5);
}
/**
 * Çocuk hangi tablanın içinde (yoksa -1). Düşerken soruda cevap, elma sepet hizasına vardığında
 * çocuğun durduğu tabladır; kazara cevaba karşı çocuk başlangıçta hiçbir tablanın içinde OLAMAZ
 * (`soruTablaYerleri`) — Macera'nın kabarcık dersi, "taze giriş" kuralının yerini aldı.
 */
export function tablaIcinde(yerler: Array<{ x: number; z: number }>, x: number, z: number): number {
  return yerler.findIndex((p) => Math.hypot(p.x - x, p.z - z) <= TABLA_YARICAP);
}
// ---- 🎯 DÜŞERKEN SORU (v5, 9 Kasım 2026) -------------------------------------------------------
// Kullanıcı: *"elmalar yere düşerken soru sorulsun; önce soruyu sorup bekleme, elmayı da tam ortalarına
// at ve şıklar da birbirine yakın olsun — soru 2 konumda olsa da uçan elma gideceği yere aslında
// gidiyormuş gibi gözükür"*. Eski akış: altın elma dalda BEKLER, tablalar ağacın önündeki geniş yaya
// dizilir, soru sorulur, çocuk yürür, elma ANCAK ondan sonra düşerdi (soru ile yakalama ayrı iki iş).
// Yeni: elma soruyla birlikte koparak SÜZÜLÜR, tablalar iniş yerinin hemen iki yanında (2 şık) ya da
// çevresinde (3 şık, üçgen), elmanın hedefi tam ORTALARI — hiçbir şıkka yakın değil, ipucu vermez.
// Çocuk bir tablaya geçince elma o tablaya kayar (sapma yalnız ~0.9 blok — "zaten oraya gidiyormuş").
// Cevap, elma SEPET HİZASINA vardığında çocuğun durduğu tabladır.
/** Tablaların iniş yerine uzaklığı (blok): 2 şık yan yana (aralık 1.8), 3 şık üçgen. */
export const SORU_TABLA_R: Record<2 | 3, number> = { 2: 0.9, 3: 1.05 };
/** Soru elması bu kat YAVAŞ süzülür: ses + düşünme + bir adım (≈ 3 sn) sığsın. */
export const SORU_SUZ_KAT = 0.7;
/** Soru elması en az bu yükseklikten süzülür (bahçe ağacının devi alçak: tacın altı ~3 blok). */
export const SORU_SUZ_Y_MIN = 4.6;
/**
 * Soru tablalarının yeri: (cx, cz) çevresinde `n` tabla. Çocuk (kx, kz) başlangıçta HİÇBİR tablanın
 * içinde olmaz (kazara cevap yok); her tabla yürünür ve `uygun`. Yön tercihi: 2 şık doğu-batı (kamera
 * güneyden bakar, kartlar yan yana okunur), 3 şıkta bir tabla kuzeyde iki tabla önde. Olmazsa yön
 * çevrilerek aranır; hiç olmazsa null (soru sorulmaz, elma sıradan düşer).
 */
export function soruTablaYerleri(
  cx: number, cz: number, n: number, kx: number, kz: number,
  gecer?: (x: number, z: number) => boolean, uygun?: (x: number, z: number) => boolean,
): Array<{ x: number; z: number }> | null {
  const k = n >= 3 ? 3 : 2, R = SORU_TABLA_R[k];
  const temel = k === 2 ? [0, Math.PI] : [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6];
  if (gecer && !gecer(Math.floor(cx), Math.floor(cz))) return null;
  for (let j = 0; j < 24; j++) {
    const don = (j % 2 ? -1 : 1) * Math.ceil(j / 2) * (Math.PI / 12);
    const yer = temel.map((a) => ({ x: cx + Math.cos(a + don) * R, z: cz + Math.sin(a + don) * R }));
    if (yer.some((p) => (gecer && !gecer(Math.floor(p.x), Math.floor(p.z))) || (uygun && !uygun(p.x, p.z)))) continue;
    if (yer.some((p) => Math.hypot(p.x - kx, p.z - kz) <= TABLA_YARICAP + 0.25)) continue;
    // Soldan sağa (batıdan doğuya) — renk sırası ekranda düzenli dursun.
    return yer.sort((a, b) => a.x - b.x || a.z - b.z);
  }
  return null;
}
/** 🪧 Harf levhasının tabladan uzaklığı (yana / kuzeye) ve kartın boyu (blok). */
export const TABLA_LEVHA = { yan: 1.45, kuzey: 1.2, boy: 1.5 } as const;
/**
 * ⚠️ ELİF BA (harfe saygı): çocuk renkli tablanın ÜSTÜNDE durur; harf kartı orada olmaz, tablanın dışındaki direkli
 * levhadadır. Dışa doğru yana, en kuzeydekinde kuzeye; hiçbir tablanın üstüne düşmez, levhalar üst üste binmez.
 * Dönen: her tabla için levhanın tablaya göre yeri.
 */
export function tablaLevhalari(yerler: ReadonlyArray<{ x: number; z: number }>): Array<{ dx: number; dz: number }> {
  const cx = yerler.reduce((a, p) => a + p.x, 0) / yerler.length, cz = yerler.reduce((a, p) => a + p.z, 0) / yerler.length;
  const yari = TABLA_LEVHA.boy / 2, koyulan: Array<{ x: number; z: number }> = [];
  return yerler.map((p) => {
    const yon = p.x - cx < -0.05 ? -1 : 1;
    const yanlar = [{ dx: yon * TABLA_LEVHA.yan, dz: -0.2 }, { dx: -yon * TABLA_LEVHA.yan, dz: -0.2 }], kuzey = { dx: 0, dz: -TABLA_LEVHA.kuzey };
    const adaylar = Math.abs(p.x - cx) > 0.3 || p.z > cz ? [yanlar[0], kuzey, yanlar[1]] : [kuzey, ...yanlar];
    // Pay: kartın alt kenarının tablalara, kartın öbür kartlara uzaklığı (eksi = üstüne düşüyor).
    const pay = (a: { dx: number; dz: number }) => {
      const x = p.x + a.dx, z = p.z + a.dz;
      const tabla = yerler.map((q) => Math.hypot(Math.max(0, Math.abs(q.x - x) - yari), q.z - z) - TABLA_YARICAP);
      const kart = koyulan.map((q) => Math.max(Math.abs(q.x - x) - TABLA_LEVHA.boy, Math.abs(q.z - z) - 1.2));
      return Math.min(...tabla, ...kart);
    };
    const sec = adaylar.find((a) => pay(a) >= 0) ?? adaylar.reduce((a, b) => (pay(b) > pay(a) ? b : a));
    koyulan.push({ x: p.x + sec.dx, z: p.z + sec.dz });
    return sec;
  });
}
/**
 * 📷 Elma sorusunda kamera (yatay): bütün harf levhaları ve çocuk aynı karede kalsın. `x`: kameranın bakmak istediği yer, `yari`:
 * ekranın yarısına sığan blok (levha havada ve öndedir, orada `yakin` kadarı sığar), `levhalar`: levhaların x'i. Sığmıyorsa kamera `kat` kat uzaklaşır (en çok `TABLA_KAMERA.azami`;
 * o da yetmezse çocuk karede kalır).
 */
export const TABLA_KAMERA = { pay: 1.15, cocuk: 0.8, azami: 1.9, yakin: 0.85 } as const;
export function tablaKamerasi(x: number, yari: number, levhalar: readonly number[], kx: number): { x: number; kat: number } {
  const sol = Math.min(kx - TABLA_KAMERA.cocuk, ...levhalar.map((l) => l - TABLA_KAMERA.pay)), sag = Math.max(kx + TABLA_KAMERA.cocuk, ...levhalar.map((l) => l + TABLA_KAMERA.pay));
  const kat = Math.min(TABLA_KAMERA.azami, Math.max(1, (sag - sol) / 2 / (yari * TABLA_KAMERA.yakin))), y = yari * TABLA_KAMERA.yakin * kat;
  const kis = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)));
  return { x: kis(kis(x, sag - y, sol + y), kx + TABLA_KAMERA.cocuk - y, kx - TABLA_KAMERA.cocuk + y), kat };
}
/**
 * Soru elmasının o anki hedefi: şıklar AÇIKKEN çocuk bir tablanın içindeyse o tabla, değilse orta
 * nokta. Hep ÇOCUĞUN seçimini izler — doğru cevabı ele vermez.
 */
export function soruHedefi(yerler: Array<{ x: number; z: number }>, cx: number, cz: number, acik: boolean, kx: number, kz: number): { x: number; z: number } {
  const i = acik ? tablaIcinde(yerler, kx, kz) : -1;
  return i >= 0 ? yerler[i] : { x: cx, z: cz };
}
/** Elma (ya da meyve) YERDEN toplandı: +1. */
export function yerdenTopla(d: CiftlikDurum, tur = "elma"): number {
  sepeteKoy(d, tur, 1);
  say(d, tur === "elma" ? "elma" : "meyve");
  return 1;
}
/** HAVADA yakalandı — parlak meyve: +2 (yerdekinin iki katı). "Havada yakala" görevini sayar. */
export const HAVADA_ODUL = 2;
export function havadaYakala(d: CiftlikDurum, tur = "elma"): number {
  sepeteKoy(d, tur, HAVADA_ODUL);
  say(d, tur === "elma" ? "elma" : "meyve", HAVADA_ODUL);
  say(d, "elmaYakala");
  return HAVADA_ODUL;
}
/** Eski ad (benzetim/testler): havada yakalama. */
export const elmaYakala = (d: CiftlikDurum): number => havadaYakala(d);
/** Altın elmanın sorusu: doğruysa 3, değilse 1 (ceza yok). Bahçede o ağacın meyvesi. */
export function altinElma(d: CiftlikDurum, dogru: boolean, tur = "elma"): number {
  const n = dogru ? 3 : 1;
  sepeteKoy(d, tur, n);
  say(d, tur === "elma" ? "elma" : "meyve", n);
  say(d, "elmaYakala");
  return n;
}

// ---- Kargalar ----------------------------------------------------------------
export interface BahceOyun { kargaGun: number; kargaKovulan: number[] }
export const yeniBahceOyun = (): BahceOyun => ({ kargaGun: 0, kargaKovulan: [] });
export function bahceOyunCoz(v: unknown): BahceOyun {
  const t = yeniBahceOyun();
  if (!v || typeof v !== "object") return t;
  const b = { ...t, ...(v as Partial<BahceOyun>) };
  if (!Array.isArray(b.kargaKovulan)) b.kargaKovulan = [];
  return b;
}
/** Kargalar öğleden sonra (12:00-19:00) gelir. */
export const KARGA_SAAT: [number, number] = [6 / 18, 13 / 18];
export const KARGA_SANS = 0.4;
export const KARGA_ODUL = 4;
/**
 * Bugünün kargaları: ekili karelerin üstünde (en çok 3; oyun ekili kareleri verir). Çocuğa "tarlana
 * bak" der; ekin yemezler — kovmak küçük bir ödül, kovmamak hiçbir şey kaybettirmez.
 */
export function kargalar(d: CiftlikDurum, olgunKareler: Array<{ x: number; z: number }>): Array<{ i: number; x: number; z: number }> {
  if (d.gun < 3 || olgunKareler.length < 2) return [];
  const rng = tohumluRastgele(d.gun * 48271 + 3);
  if (rng() >= KARGA_SANS) return [];
  const n = Math.min(3, olgunKareler.length);
  const secilen: Array<{ i: number; x: number; z: number }> = [];
  const havuz = [...olgunKareler];
  for (let i = 0; i < n; i++) {
    const k = havuz.splice(Math.floor(rng() * havuz.length), 1)[0];
    if (!(d.bahceOyun.kargaGun === d.gun && d.bahceOyun.kargaKovulan.includes(i))) secilen.push({ i, x: k.x + 0.5, z: k.z + 0.5 });
  }
  return secilen;
}
export const kargaSaatiMi = (saat: number) => saat >= KARGA_SAAT[0] && saat <= KARGA_SAAT[1];
export function kargaKov(d: CiftlikDurum, i: number): boolean {
  const b = d.bahceOyun;
  if (b.kargaGun !== d.gun) { b.kargaGun = d.gun; b.kargaKovulan = []; }
  if (b.kargaKovulan.includes(i)) return false;
  b.kargaKovulan.push(i);
  d.altin += KARGA_ODUL;
  say(d, "karga");
  return true;
}

// ---- 🐦‍⬛ Karganın davranışı (saf; sahne yalnız çizer) ---------------------------------------
// Kullanıcı (9 Kasım 2026): *"kargalar çok yapay zeka gibi"*. Eski kargalar tarlanın üstünde HAVADA
// duran, bacaksız kutulardı; hepsi aynı sinüsle öne eğilip sallanıyor, bir anda belirip kovulunca
// dümdüz kayıp gidiyordu. Gerçek kuşun hareketi ise KESİK ve DÜZENSİZDİR: kafa yumuşak dönmez,
// sıçrayarak bir yöne kilitlenir (sakkad); gagalama 2-4 hızlı vuruş; yer değiştirmek yürümek değil
// küçük zıplayış; yaklaşan birini önce İZLER, çekinip bir adım kaçar, sonra kalkar (çömelip
// sıçrayarak, kanat çırparak, kovalayandan UZAĞA). Burada o dil: her karganın kendi tohumu ve
// süreleri var, ikisi aynı anda aynı şeyi yapmaz.
export type KargaDurum = "gel" | "bak" | "gagala" | "zipla" | "kanat" | "tedirgin" | "uc";
export const KARGA = {
  /** Uçarak gelip konma süresi (sn) ve başladığı yükseklik/uzaklık (blok). */
  gelSn: 1.6, gelYuk: 6, gelUzak: 7,
  /** Bir zıplayış (sn) ve tepe yüksekliği (blok). */
  ziplaSn: 0.3, ziplaYuk: 0.2,
  /** Zıplarken ekinin ortasından en çok bu kadar uzaklaşır (kovmak zorlaşmasın). */
  evYaricap: 0.45,
  /** Çocuk bu kadar yaklaşınca İZLER, bir kez küçük bir adım kaçar. */
  tedirgin: 3.2, urkmeAdim: 0.3,
  /** Bir gagalama vuruşu (sn). */
  gagaSn: 0.36,
  /** Kalkış: çömelme (sn), uçuş süresi (sn) — sonra sahneden çıkar. */
  comelSn: 0.12, ucSn: 2.4,
} as const;
export interface KargaBeyin {
  durum: KargaDurum; t: number; sure: number;
  /** Yerdeki konum ve evi (ekinin ortası). */
  x: number; z: number; hx: number; hz: number;
  /** Çizim çıktıları: yükseklik, gövde yönü, kafanın gövdeye göre dönüşü, öne eğilme (gagalama
   *  +, kalkış −), çömelme 0..1, kanat açıklığı 0..1, kanat çırpma hızı (Hz; 0 = katlı). */
  y: number; yon: number; kafa: number; egil: number; comel: number; kanat: number; cirp: number;
  kafaHedef: number; kafaSonraki: number; yonHedef: number;
  /** Zıplayışın başı/sonu; gelişin başlangıç ofseti; kaçış yönü (birim). */
  zx0: number; zz0: number; zx1: number; zz1: number;
  gx: number; gz: number; ux: number; uz: number;
  /** Tedirginken bir kez çekinip kaçtı mı (sonra yerinde durur — kovmak hep mümkün). */
  urktu: boolean;
  /** Bir önceki boş zaman hâli (aynısı üst üste gelmesin). */
  onceki: KargaDurum;
  r: () => number;
}
const aciFark = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export function kargaYeni(hx: number, hz: number, tohum: number): KargaBeyin {
  const r = tohumluRastgele(Math.floor(tohum) * 2654435761 + 97);
  // Arkadan (kuzeyden) ya da yanlardan gelir — kameraya doğru değil (önden gelen kuş ekranı kaplar).
  const a = -Math.PI / 2 + (r() - 0.5) * 2.2;
  const gx = Math.cos(a) * KARGA.gelUzak, gz = Math.sin(a) * KARGA.gelUzak;
  return {
    durum: "gel", t: 0, sure: KARGA.gelSn * (0.85 + r() * 0.3),
    x: hx + gx, z: hz + gz, hx, hz, y: KARGA.gelYuk,
    yon: Math.atan2(-gx, -gz), kafa: 0, egil: 0, comel: 0, kanat: 1, cirp: 9,
    kafaHedef: 0, kafaSonraki: 0, yonHedef: Math.atan2(-gx, -gz),
    zx0: hx, zz0: hz, zx1: hx, zz1: hz, gx, gz, ux: 0, uz: -1, urktu: false, onceki: "gel", r,
  };
}
/** Karga havada mı ya da uçup gidiyor mu (kovulamaz). */
export const kargaYerdeMi = (k: KargaBeyin) => k.durum !== "gel" && k.durum !== "uc";
/** Sıradaki boş zaman hâli — ağırlıklı, aynısı üst üste gelmez. */
function kargaSec(k: KargaBeyin): void {
  const r = k.r;
  const secenek: Array<[KargaDurum, number]> = [["gagala", 0.38], ["bak", 0.3], ["zipla", 0.22], ["kanat", 0.1]];
  const havuz = secenek.filter(([d]) => d !== k.onceki);
  let u = r() * havuz.reduce((a, [, w]) => a + w, 0), d: KargaDurum = havuz[0][0];
  for (const [ad, w] of havuz) { if (u < w) { d = ad; break; } u -= w; }
  k.onceki = d; k.durum = d; k.t = 0;
  if (d === "gagala") k.sure = KARGA.gagaSn * (2 + Math.floor(r() * 3));
  else if (d === "bak") { k.sure = 0.9 + r() * 1.2; k.kafaSonraki = 0; if (r() < 0.45) k.yonHedef = k.yon + (r() - 0.5) * 2.4; }
  else if (d === "kanat") k.sure = 0.55;
  else {
    // Evin çevresinde küçük bir yere zıpla (1-2 zıplayış); önce o yöne DÖN.
    const a = r() * Math.PI * 2, m = KARGA.evYaricap * (0.35 + r() * 0.65);
    k.zx0 = k.x; k.zz0 = k.z; k.zx1 = k.hx + Math.cos(a) * m; k.zz1 = k.hz + Math.sin(a) * m;
    k.yonHedef = Math.atan2(k.zx1 - k.x, k.zz1 - k.z);
    k.sure = KARGA.ziplaSn;
  }
}
/** Kalk ve uç: kovalayandan (ox, oz) UZAĞA; kovalayan yoksa (saati doldu) arkaya, kuzeye. */
export function kargaUcur(k: KargaBeyin, ox?: number, oz?: number): void {
  if (k.durum === "uc") return;
  let ux = 0, uz = -1;
  if (ox !== undefined && oz !== undefined) {
    const dx = k.x - ox, dz = k.z - oz, m = Math.hypot(dx, dz);
    if (m > 1e-3) { ux = dx / m; uz = dz / m; }
  } else { const a = -Math.PI / 2 + (k.r() - 0.5) * 1.6; ux = Math.cos(a); uz = Math.sin(a); }
  k.ux = ux; k.uz = uz; k.durum = "uc"; k.t = 0; k.sure = KARGA.ucSn; k.y = Math.max(0, k.y);
  k.zx0 = k.x; k.zz0 = k.z;
}
/** Bir adım: durum makinesi + çizim çıktıları. `ox, oz` = çocuğun yeri. */
export function kargaAdim(k: KargaBeyin, dt: number, ox: number, oz: number): void {
  k.t += dt;
  const r = k.r;
  const yonaYaklas = (hiz: number) => { k.yon += aciFark(k.yonHedef, k.yon) * Math.min(1, dt * hiz); };
  // Kafa SAKKADLA döner: hedefe çok hızlı varır, sonra kilitli durur.
  k.kafa += aciFark(k.kafaHedef, k.kafa) * Math.min(1, dt * 22);
  k.comel += ((k.durum === "tedirgin" ? 0.6 : 0) - k.comel) * Math.min(1, dt * 10);
  if (k.durum === "gel") {
    const u = Math.min(1, k.t / k.sure), e = 1 - (1 - u) ** 2.2;
    k.x = k.hx + k.gx * (1 - e); k.z = k.hz + k.gz * (1 - e);
    k.y = KARGA.gelYuk * (1 - u) ** 1.7;
    // Önce çırpar, ortada süzülür (kanat açık), konarken FREN için yeniden çırpar.
    k.kanat = 1; k.cirp = u < 0.3 ? 10 : u < 0.72 ? 0 : 13;
    k.egil = u > 0.72 ? -0.35 : -0.1;
    if (u >= 1) { k.y = 0; k.x = k.hx; k.z = k.hz; k.egil = 0; k.kanat = 0; k.cirp = 0; k.onceki = "gel"; k.durum = "bak"; k.t = 0; k.sure = 0.6 + r() * 0.5; }
    return;
  }
  if (k.durum === "uc") {
    const tt = k.t - KARGA.comelSn;
    if (tt < 0) { k.comel = 1; k.egil = 0.15; k.kanat = 0.3; k.cirp = 0; return; }
    k.comel = 0; k.kanat = 1; k.cirp = tt < 0.9 ? 14 : 8; k.egil = -0.4;
    k.yonHedef = Math.atan2(k.ux, k.uz); yonaYaklas(12);
    const yol = 1.6 * tt + 2.2 * tt * tt;
    k.x = k.zx0 + k.ux * yol; k.z = k.zz0 + k.uz * yol;
    k.y = 2.6 * tt + 1.1 * tt * tt;
    return;
  }
  // Yerde: çocuk yaklaştıysa İZLE (her hâli keser).
  const ud = Math.hypot(ox - k.x, oz - k.z);
  if (k.durum !== "tedirgin" && ud < KARGA.tedirgin) {
    k.durum = "tedirgin"; k.t = 0; k.sure = 0; k.y = 0; k.egil = 0; k.kanat = 0;
    if (!k.urktu) {
      // Bir kez çekinip KÜÇÜK bir adım kaçar — evinden fazla uzaklaşmaz.
      k.urktu = true;
      const m = Math.max(1e-3, ud), ax = k.x + ((k.x - ox) / m) * KARGA.urkmeAdim, az = k.z + ((k.z - oz) / m) * KARGA.urkmeAdim;
      const ev = Math.hypot(ax - k.hx, az - k.hz), sinir = KARGA.evYaricap + KARGA.urkmeAdim;
      k.zx0 = k.x; k.zz0 = k.z;
      k.zx1 = ev > sinir ? k.hx + ((ax - k.hx) / ev) * sinir : ax; k.zz1 = ev > sinir ? k.hz + ((az - k.hz) / ev) * sinir : az;
      k.sure = KARGA.ziplaSn;
    }
  }
  if (k.durum === "tedirgin") {
    // Yüzünü çocuğa çevirir (gövde biraz, kafa gerisini), çömelir; çekinme zıplayışı varsa yapar.
    const aci = Math.atan2(ox - k.x, oz - k.z);
    k.yonHedef = aci; yonaYaklas(3);
    k.kafaHedef = Math.max(-1.3, Math.min(1.3, aciFark(aci, k.yon)));
    if (k.sure > 0) {
      const u = Math.min(1, k.t / k.sure);
      k.x = k.zx0 + (k.zx1 - k.zx0) * u; k.z = k.zz0 + (k.zz1 - k.zz0) * u;
      k.y = 4 * KARGA.ziplaYuk * u * (1 - u); k.kanat = 0.45 * Math.sin(Math.PI * u);
      if (u >= 1) { k.sure = 0; k.y = 0; k.kanat = 0; }
    }
    if (ud > KARGA.tedirgin + 0.6 && k.sure === 0) { k.kafaHedef = 0; kargaSec(k); }
    return;
  }
  if (k.durum === "bak") {
    yonaYaklas(9);
    if (k.t >= k.kafaSonraki) { k.kafaHedef = (r() - 0.5) * 2.2; k.kafaSonraki = k.t + 0.3 + r() * 0.45; }
    k.egil = 0; k.kanat = 0; k.cirp = 0;
  } else if (k.durum === "gagala") {
    k.kafaHedef = 0;
    const f = (k.t % KARGA.gagaSn) / KARGA.gagaSn;
    // Hızlı iniş (%30), kısa duruş, daha yavaş kalkış.
    k.egil = f < 0.3 ? 0.75 * (f / 0.3) : f < 0.5 ? 0.75 : 0.75 * (1 - (f - 0.5) / 0.5);
  } else if (k.durum === "kanat") {
    // Kanatlarını açıp silkelenir.
    const u = k.t / k.sure;
    k.kanat = Math.sin(Math.PI * Math.min(1, u)) * 0.8; k.cirp = 0; k.egil = -0.1;
  } else if (k.durum === "zipla") {
    yonaYaklas(18);
    const u = Math.min(1, k.t / k.sure);
    k.x = k.zx0 + (k.zx1 - k.zx0) * u; k.z = k.zz0 + (k.zz1 - k.zz0) * u;
    k.y = 4 * KARGA.ziplaYuk * u * (1 - u);
    k.kanat = 0.35 * Math.sin(Math.PI * u); k.egil = -0.1;
  }
  if (k.t >= k.sure) {
    k.y = 0; k.egil = 0; k.kanat = 0;
    // Zıplayış bazen ikinci kez (kısa bir sekme) sürer.
    if (k.durum === "zipla" && r() < 0.4) {
      const a = r() * Math.PI * 2, m = KARGA.evYaricap * r();
      k.zx0 = k.x; k.zz0 = k.z; k.zx1 = k.hx + Math.cos(a) * m; k.zz1 = k.hz + Math.sin(a) * m;
      k.yonHedef = Math.atan2(k.zx1 - k.x, k.zz1 - k.z); k.t = 0;
      return;
    }
    kargaSec(k);
  }
}
