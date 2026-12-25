// 🎬 Kelime Çiftliği — OLAY MOTORU (ara sahneler; saf: React ve three yok).
//
// `docs/ciftlik-ana-plan.md` §8.2. Hikâye anları penceredeki yazı değil DÜNYADA yaşansın: kişi yürüyerek
// gelir, izleyiciye döner, başının üstünde simge balonu belirir, konuşur; kamera ona kayar. Okumayan çocuk
// da ne olduğunu görür. Olay bir adım TABLOSUDUR; oynatıcı (`olayBaslat` → `olayIlerle` / `olayDokun` /
// `olayGec`) o andaki her kişinin pozunu, kamera odağını ve görünen repliği verir. Oyun ve bekçi AYNI
// oynatıcıyı çağırır. Yürüme süresi mesafe / olayın hızından türer (sabit süre yazılmaz).
//
// Olaylar: köye ilk giriş (`KOY_OLAYI`, 17 Kasım 2026) ve altı anıtın onarım sahnesi (`anitOlayi(id)`,
// 20 Kasım 2026: pencere yerine köyde oynar); ÇİFTLİKTE açılış (`acilisOlayi`: Bilge Baykuş gökten iner) ve
// Pıtırcık dostluk sahneleri (`dostOlayi`: Pıtırcık çocuğa yürür), 20 Kasım 2026. Olay hiçbir oyun durumu
// yazmaz; bir kez gösterildiği `gorulenSahne`'ye yazılır (oyun `sahneGor` ile).
//
// ALAN: olay bir alanda oynar (`Olay.alan`: köy ya da çiftlik; yoksa köy). Konumlar o alanın YEREL
// koordinatıdır (dünya = `OLAY_KOKEN[alan]` + yerel); yürünebilirlik alanın ızgarasından gelir
// (`Izgara`; köyde `koyGecer`, çiftlikte oyunun verdiği `gecilir`). Çocuk alandan çıkarsa olay biter,
// sürücü boşalır.
//
// PARALEL HAREKET: `yuru`/`uc` adımı `beklemeden: true` taşırsa kişi yola çıkar ve tablo HEMEN sıradaki
// adıma geçer (anıt sahnesinde köylüler ışık gösterisiyle aynı anda yürür, baykuş aynı anda süzülür).
// `konus` adımı süren BÜTÜN hareketler bitmeden replik göstermez: konuşurken kimse yürümez, uçmaz.
// YÜKSEKLİK: yalnız baykuş uçar (`uc` adımı, yol `[x, y, z]`); yürüyen kişilerin `y`'si yoktur (yerde).
import { KOY_CIKIS, KOY, KOY_VARIS_Z, KOY_YOL_SATIRLARI, KOY_TEZGAH_SIRASI, TEZGAHCILAR, koyGecer, tezgahciYeri, tezgahIsYeri, yolBoyu, yolUstunde } from "./_ciftlikKoy";
import { KONUSANLAR, SAHNELER, dostSahneKimligi, sahneSatirlari, type DostEsik, type KonusanId } from "./_ciftlikHikaye";
import { KOY_ANITLARI, type OnarimId } from "./_ciftlikOnarim";
import { KARDAN, kardanKaidedeMi, kardanKaideKaresiMi, senlikYuksekleri, type YerKutusu } from "./_ciftlikSenlik";
import { PITIRLER } from "./_ciftlikMantik";
import { binaVeKapiSirasi, type BinaYeri } from "./_ciftlikBina";
import { M2 } from "./_ciftlikMetin2";
import { KAMERA_EGIM, KOY_YOLU, NOKTALAR, TARLA_ALANLARI, ILK_TARLA_YERI, YAPI_YERLERI, EV_YERLERI, W as CIFTLIK_GEN, D as CIFTLIK_UZUN, type PitirId } from "./_ciftlikHarita";

/** Ara sahnede YÜRÜYEN köylü (köyün tezgâh ustaları; sahnede `KisiId` ile aynı ad). */
export type YuruyenKisi = "demirci" | "manav" | "asci";
/** Yerde yürüyen her kişi: köylüler ve (çiftlikte) Pıtırcıklar. */
export type YerKisi = YuruyenKisi | PitirId;
/** Ara sahnede görünen kişi: yürüyenler + uçan Bilge Baykuş. */
export type OlayKisi = YerKisi | "baykus";
/** Olayın oynadığı alan. */
export type OlayAlan = "koy" | "ciftlik";
/** Alanın dünyadaki kökü: dünya = kök + yerel. Çiftlik adası dünyanın kökündedir. */
export const OLAY_KOKEN: Record<OlayAlan, { x0: number; z0: number }> = { koy: { x0: KOY.x0, z0: KOY.z0 }, ciftlik: { x0: 0, z0: 0 } };
/** Yerel yürünebilirlik ızgarası: `gecer(x, z)` TAM SAYI kare (yerel) yürünür mü. */
export interface Izgara { gen: number; uzun: number; gecer: (x: number, z: number) => boolean }
/** Konuşanın bantta görünen simgesi ve adı (yoksa `KONUSANLAR[kisi]`). Pıtırcık konuşurken dolu gelir. */
export interface Konusan { simge: string; ad: string; adEn: string }
export interface Nokta { x: number; z: number }
export interface Nokta3 { x: number; y: number; z: number }
export type Yol = Array<[number, number]>;
/** Uçuş yolu: `[x, y, z]` (y köy zemininden yukarı, blok). */
export type Yol3 = Array<[number, number, number]>;
export type OlayAdim =
  /** Kişi kırık çizgi boyunca yürür (yol, kişinin o anki yerinden başlar). `beklemeden`: tablo yürüyüşü beklemez. */
  | { tur: "yuru"; kisi: YerKisi; yol: Yol; beklemeden?: boolean }
  /** Baykuş havada kırık çizgi boyunca uçar (yol o anki yerinden başlar). `beklemeden`: tablo uçuşu beklemez. */
  | { tur: "uc"; kisi: "baykus"; yol: Yol3; beklemeden?: boolean }
  /**
   * Kişi bir NESNEYİ önünde iterek yürür (Kartopu kar topunu yuvarlar): kişi `yol` boyunca yürür, nesne yolun
   * `ileri` blok önündedir (son parçanın yönünde uzar). Oynatıcı nesnenin yerini ve yolun ne kadarının alındığını
   * (`k`, 0-1) `o.nesne[nesne]`'ye yazar; nesneyi oyun çizer (olay oyun durumu yazmaz). `hiz`: yoksa olayın hızı.
   */
  | { tur: "it"; kisi: YerKisi; nesne: string; yol: Yol; ileri: number; hiz?: number }
  /** İşaret: oyuna "şimdi şunu çiz" der (parıltı, bulut…); tablo hemen sıradakine geçer. `o.isaretler`'e eklenir. */
  | { tur: "isaret"; ad: string }
  /** Kişi konuşur: başında `ikon` balonu, altta replik. Çocuk DOKUNUNCA sıradakine geçilir. `konusan`: bantta simge/ad (yoksa `KONUSANLAR`). */
  | { tur: "konus"; kisi: OlayKisi; metin: string; metinEn: string; ikon: string; konusan?: Konusan }
  /** Kamera bir kişiye, bir noktaya (yerel) ya da çocuğa (null) kayar. Anlıktır; kayma sahnede yumuşar. */
  | { tur: "kamera"; hedef: OlayKisi | Nokta | null }
  | { tur: "bekle"; sn: number }
  /** Süren BÜTÜN yürüyüş ve uçuşlar (paralel olanlar dahil) bitene dek bekle (kamera o sırada yerinde kalır). */
  | { tur: "varis" };
export interface Olay {
  id: string;
  /** Oynadığı alan (yoksa köy). Konumlar bu alanın yerel koordinatıdır. */
  alan?: OlayAlan;
  /** Duran kişilerin döndüğü yer (yerel): köye girişte çocuk, anıt sahnesinde kameranın tarafı (güney). */
  oyuncu: Nokta;
  /**
   * Olay başlarken yerde yürüyen kişilerin beklediği yer (yerel). Köy olaylarında üç köylü de yazılır (olayda
   * yer almayan tezgâhında bekler); çiftlikte yalnız sahnedeki Pıtırcık.
   */
  bekleme: Partial<Record<YerKisi, Nokta>>;
  adimlar: OlayAdim[];
  /** Olay bitince kişilerin kendi yerine yürüdüğü yol (son konumlarından başlar). Yoksa kişi bırakılır (kendi işine döner). */
  donus: Partial<Record<YerKisi, Yol>>;
  /** Olayda görünen (oyunun SÜRDÜĞÜ) kişiler; ötekiler kendi düzeninde kalır. */
  kisiler: OlayKisi[];
  /** Yürüme hızı (blok/sn; yoksa `OLAY_YURU_HIZ`). */
  hiz?: number;
  /** Baykuş: başladığı yer (gökte, ekran dışı) ve olay bitince uçup gideceği yer (yerel; y yukarı). */
  baykus?: { bekleme: Nokta3; gidis: Nokta3 };
  /** true: dönüş yolu kişinin GELDİĞİ yolun tersidir (`olayDonusYolu` izden kurar; `donus` tam yolun tersi). */
  donusIzden?: boolean;
  /** Olayın başında izlenen gösterinin süresi (sn; anıtın ışık sütunu). Dokunuşsuz sınıra eklenir (`olayDokunussuzAzami`). */
  gosteriSn?: number;
  /** true: olay bitince kişiler bulundukları yerde KALIR (yerine yürümez; canlanan Kartopu çocuğu bekler). */
  yerindeKalsin?: true;
}

/** Ara sahnede yürüme hızı (blok/sn). Yürüyen komşudan biraz hızlı: çocuk beklemesin. */
export const OLAY_YURU_HIZ = 1.6;
/** Anıt sahnelerinde yürüme hızı: köylüler tezgâhından anıta ışık gösterisi sürerken gelir (≤ 6 sn). */
export const OLAY_ANIT_HIZ = 2.2;
/** Baykuşun süzülme hızı (blok/sn, üç boyutta). */
export const OLAY_UCUS_HIZ = 3;
/** Dokunuşsuz geçen süre (ilk replikten önce) en çok bu kadar olur (bekçili). */
export const OLAY_DOKUNUSSUZ_AZAMI = 6;
/**
 * Bu olayda ilk replikten önce dokunuşsuz geçebilecek en uzun süre (sn). Köye girişte `OLAY_DOKUNUSSUZ_AZAMI`;
 * anıt sahnesinde ışık gösterisi İZLENEN bir şeydir, sınır gösteri + `OLAY_DOKUNUSSUZ_AZAMI` olur (ana oturum
 * kararı, 20 Kasım 2026: gösteriden sonra en çok 6 sn yürüyüş).
 */
export const olayDokunussuzAzami = (olay: Olay) => (olay.gosteriSn ?? 0) + OLAY_DOKUNUSSUZ_AZAMI;
/** Yürüyen kişiler (sürücü, dönüş ve bekçi bunları sayar). Baykuş ayrıdır: uçar, tezgâhı yoktur. */
export const OLAY_KISILERI: YuruyenKisi[] = ["demirci", "manav", "asci"];
/** Olaydaki her kişi (yürüyenler + baykuş). */
export const OLAY_TUM_KISILER: OlayKisi[] = [...OLAY_KISILERI, "baykus"];
/** Olayın yürüme hızı (blok/sn). */
export const olayHizi = (olay: Olay) => olay.hiz ?? OLAY_YURU_HIZ;
/** Olayın alanı (yoksa köy). */
export const olayAlani = (olay: Olay): OlayAlan => olay.alan ?? "koy";
/** Olayın yerde duran/yürüyen kişileri (bekleme yeri yazılı olanlar). */
export const olayYerKisileri = (olay: Olay) => Object.keys(olay.bekleme) as YerKisi[];

// ---- 🏘️ köye ilk giriş -------------------------------------------------------------------------
/*
 * Çocuk güney kapısından girer (`koyeGir("giris")`: kapının ortası, güney kenarının hemen içi: `KOY_VARIS_Z`). Demirci, Manav ve Aşçı
 * kapının birkaç blok kuzeyinde bekler; birer birer çocuğun önüne yürür (konuşurken kimse yürümez), sonra
 * sırayla tanıtır (metinler `SAHNELER.koy`). Demirci anıtları anlatırken kamera Meydan Çeşmesi'ne kayar.
 * Bitince üçü ana yoldan kendi tezgâhına yürür. Aşçı batıda, Manav doğuda durur: dönüşte yolları kesişmez.
 */
const KAPI_X = (KOY_CIKIS.x0 + KOY_CIKIS.x1 + 1) / 2;
const GIRIS: Nokta = { x: KAPI_X, z: KOY_VARIS_Z };
const YOL1 = KOY_YOL_SATIRLARI[0][0] + 0.6, YOL2 = KOY_YOL_SATIRLARI[1][0] + 0.6;
const ON: Record<YuruyenKisi, Nokta> = {
  demirci: { x: KAPI_X, z: GIRIS.z - 2.0 },
  asci: { x: KAPI_X - 1.4, z: GIRIS.z - 1.5 },
  manav: { x: KAPI_X + 1.4, z: GIRIS.z - 1.5 },
};
const BEKLE: Record<YuruyenKisi, Nokta> = {
  demirci: { x: KAPI_X, z: ON.demirci.z - 2.4 },
  asci: { x: KAPI_X - 1.6, z: ON.asci.z - 2.5 },
  manav: { x: KAPI_X + 1.6, z: ON.manav.z - 2.5 },
};
const nk = (p: Nokta): [number, number] => [p.x, p.z];
const yerine = (id: YuruyenKisi): [number, number] => nk(tezgahciYeri(id));
const anit = KOY_ANITLARI.cesme;
/** `SAHNELER.koy` sırasıyla her replikte konuşanın ifade simgesi. */
const KOY_IFADE = ["👋", "🥕", "🍲", "✨", "🔨"];
/** Kamera: konuşana; yalnız Demirci anıtları anlattığı replikte (4.) çeşmeye, sonra yine konuşana. */
const KOY_ANIT_REPLIGI = 3;
const KOY_KAMERA = (i: number, kisi: OlayKisi): OlayKisi | Nokta =>
  i === KOY_ANIT_REPLIGI ? { x: anit.x + 0.5, z: anit.z + 0.5 } : kisi;

export const KOY_OLAYI: Olay = {
  id: "koy",
  oyuncu: GIRIS,
  bekleme: BEKLE,
  kisiler: [...OLAY_KISILERI],
  adimlar: [
    { tur: "bekle", sn: 0.6 },
    { tur: "yuru", kisi: "demirci", yol: [nk(BEKLE.demirci), nk(ON.demirci)] },
    { tur: "yuru", kisi: "asci", yol: [nk(BEKLE.asci), nk(ON.asci)] },
    { tur: "yuru", kisi: "manav", yol: [nk(BEKLE.manav), nk(ON.manav)] },
    ...SAHNELER.koy.flatMap((r, i): OlayAdim[] => {
      const kisi = r.kim as OlayKisi;
      return [{ tur: "kamera", hedef: KOY_KAMERA(i, kisi) }, { tur: "konus", kisi, metin: r.metin, metinEn: r.metinEn, ikon: KOY_IFADE[i] ?? "💬" }];
    }),
    { tur: "kamera", hedef: null },
  ],
  donus: {
    demirci: [nk(ON.demirci), [KAPI_X - 0.5, ON.demirci.z - 0.6], [KAPI_X - 0.5, YOL1], [yerine("demirci")[0], YOL1], yerine("demirci")],
    asci: [nk(ON.asci), [KAPI_X - 1.4, YOL2], [yerine("asci")[0], YOL2], yerine("asci")],
    manav: [nk(ON.manav), [KAPI_X + 0.5, ON.manav.z - 0.8], [KAPI_X + 0.5, YOL2], [yerine("manav")[0], YOL2], yerine("manav")],
  },
};
export const OLAYLAR: Record<string, Olay> = { koy: KOY_OLAYI };

// ---- 🧭 köyde yol bulma (anıt sahneleri; elle köşe yazılmaz) --------------------------------------
/*
 * Köyün kendi yürünebilirliği (`koyGecer`) üstünde 8 yönlü en kısa yol (çapraz adım iki yanı da açıksa),
 * sonra İP GERME: gövde payı (`OLAY_GOVDE_PAYI`) kadar açık kalan en uzak noktaya düz yürünür. Öteki
 * tezgâh ustalarının durduğu ve iş kütüklerinin olduğu kare de kaçınılır (kişinin içinden geçilmez).
 */
/** Yol bulurken gövdenin duvardan uzak durduğu pay (blok). */
export const OLAY_GOVDE_PAYI = 0.3;
/** Yürüyen köylünün ve durağının ÇOCUĞA en az bu kadar uzak kalması (merkezler arası, blok): iç içe girmesinler. */
export const OLAY_COCUK_PAYI = 1.1;
/** Köydeki duran kişilerin (tezgâh ustaları ve iş kütükleri) kareleri; `haric` kişinin kendi yeri hariç. */
function kisiKareleri(haric: Nokta[]): Set<number> {
  const hk = (x: number, z: number) => z * KOY.gen + x;
  const s = new Set<number>();
  const ekle = (p: Nokta) => s.add(hk(Math.floor(p.x), Math.floor(p.z)));
  for (const id of KOY_TEZGAH_SIRASI) { ekle(tezgahciYeri(id)); if (TEZGAHCILAR[id].is) ekle(tezgahIsYeri(id)); }
  for (const p of haric) s.delete(hk(Math.floor(p.x), Math.floor(p.z)));
  return s;
}
/** Izgarada (sınırlar içinde) yerel nokta yürünür kareye düşüyor mu. */
const noktaGecer = (iz: Izgara, x: number, z: number) => x >= 0 && z >= 0 && x < iz.gen && z < iz.uzun && iz.gecer(Math.floor(x), Math.floor(z));
/** Gövde (`r` yarıçaplı kare) tamamen yürünür karelerde mi. */
function acikMi(iz: Izgara, x: number, z: number, r: number): boolean {
  for (const [dx, dz] of [[0, 0], [-r, -r], [r, -r], [-r, r], [r, r]]) if (!noktaGecer(iz, x + dx, z + dz)) return false;
  return true;
}
function serbestMi(iz: Izgara, a: readonly [number, number], b: readonly [number, number], r: number, cocuk?: Nokta | null): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05));
  for (let s = 0; s <= n; s++) {
    const x = a[0] + ((b[0] - a[0]) * s) / n, z = a[1] + ((b[1] - a[1]) * s) / n;
    if (!acikMi(iz, x, z, r)) return false;
    if (cocuk && Math.hypot(x - cocuk.x, z - cocuk.z) < OLAY_COCUK_PAYI) return false;
  }
  return true;
}
/** Köyün ızgarası: `koyGecer` ve duran kişilerin kareleri (`haric` hariç). */
function koyIzgarasi(haric: Nokta[]): Izgara {
  const kacin = kisiKareleri(haric);
  return { gen: KOY.gen, uzun: KOY.uzun, gecer: (x, z) => koyGecer(x, z) && !kacin.has(z * KOY.gen + x) };
}
/**
 * Köyde `bas`tan `son`a yürünür yol (yerel; her 0,25 blokta yürünür kare). Yol yoksa null. `cocuk` verilirse
 * yol çocuğun çevresinden (`OLAY_COCUK_PAYI`) dolanır; başlangıç ve varış karesi bu kuraldan muaftır.
 */
export function koyYolBul(bas: Nokta, son: Nokta, cocuk?: Nokta | null): Yol | null {
  return izgaraYolBul(koyIzgarasi([bas, son]), bas, son, cocuk);
}
/**
 * Herhangi bir alanın ızgarasında (`Izgara`) `bas`tan `son`a yürünür yol: 8 yönlü en kısa ızgara yolu, sonra
 * ip germe (gövde payı `OLAY_GOVDE_PAYI`). Her 0,25 blokta yürünür; yol yoksa null. `cocuk` verilirse yol
 * çocuğun çevresinden dolanır (başlangıç ve varış karesi muaf). Köyde de çiftlikte de AYNI işlev.
 */
export function izgaraYolBul(iz: Izgara, bas: Nokta, son: Nokta, cocuk?: Nokta | null): Yol | null {
  const W = iz.gen, U = iz.uzun, hk = (x: number, z: number) => z * W + x;
  const bx = Math.floor(bas.x), bz = Math.floor(bas.z), sx = Math.floor(son.x), sz = Math.floor(son.z);
  // Izgarada çocuğa yakın kareler kapalı (ortası paydan biraz fazlası içinde); ip germe kesin mesafeye bakar.
  const cocugaYakin = (x: number, z: number) => !!cocuk && !(x === bx && z === bz) && !(x === sx && z === sz)
    && Math.hypot(x + 0.5 - cocuk.x, z + 0.5 - cocuk.z) < OLAY_COCUK_PAYI + 0.25;
  const gecer = (x: number, z: number) => x >= 0 && z >= 0 && x < W && z < U && iz.gecer(x, z) && !cocugaYakin(x, z);
  if (!gecer(bx, bz) || !gecer(sx, sz)) return null;
  // Dijkstra (küçük ızgara; ikili yığın).
  const N = W * U, uz = new Float64Array(N).fill(Infinity), once = new Int32Array(N).fill(-1);
  const yigin: Array<[number, number]> = [];
  const it = (d: number, k: number) => {
    yigin.push([d, k]);
    for (let i = yigin.length - 1; i > 0;) { const p = (i - 1) >> 1; if (yigin[p][0] <= yigin[i][0]) break; [yigin[p], yigin[i]] = [yigin[i], yigin[p]]; i = p; }
  };
  const al = (): [number, number] => {
    const ust = yigin[0], son2 = yigin.pop()!;
    if (yigin.length) {
      yigin[0] = son2;
      for (let i = 0; ;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < yigin.length && yigin[l][0] < yigin[m][0]) m = l;
        if (r < yigin.length && yigin[r][0] < yigin[m][0]) m = r;
        if (m === i) break;
        [yigin[m], yigin[i]] = [yigin[i], yigin[m]]; i = m;
      }
    }
    return ust;
  };
  uz[hk(bx, bz)] = 0; it(0, hk(bx, bz));
  const hedef = hk(sx, sz);
  while (yigin.length) {
    const [d, k] = al();
    if (d > uz[k]) continue;
    if (k === hedef) break;
    const x = k % W, z = (k - x) / W;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const nx = x + dx, nz = z + dz;
      if (!gecer(nx, nz)) continue;
      if (dx && dz && (!gecer(x + dx, z) || !gecer(x, z + dz))) continue;
      const nd = d + (dx && dz ? Math.SQRT2 : 1), nkk = hk(nx, nz);
      if (nd < uz[nkk] - 1e-9) { uz[nkk] = nd; once[nkk] = k; it(nd, nkk); }
    }
  }
  if (!Number.isFinite(uz[hedef])) return null;
  const kareler: number[] = [];
  for (let k = hedef; k !== -1; k = once[k]) kareler.push(k);
  kareler.reverse();
  // Nokta dizisi: gerçek başlangıç, aradaki karelerin ortası, gerçek varış.
  const K: Yol = [[bas.x, bas.z], ...kareler.slice(1, -1).map((k): [number, number] => [(k % W) + 0.5, Math.floor(k / W) + 0.5]), [son.x, son.z]];
  // Izgara yolu 0,25 blokta sıklaştırılır: ip köşeyi kare ortasından değil köşenin dibinden döner.
  const P: Yol = [K[0]];
  for (let i = 1; i < K.length; i++) {
    const [ax, az] = K[i - 1], [bx, bz] = K[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25));
    for (let s = 1; s <= n; s++) P.push([ax + ((bx - ax) * s) / n, az + ((bz - az) * s) / n]);
  }
  // İp germe: gövde payıyla açık kalan en uzak noktaya düz git; olmazsa komşu noktaya (ızgara yolu yürünür).
  const yol: Yol = [P[0]];
  for (let i = 0; i < P.length - 1;) {
    let j = i + 1;
    for (let k = P.length - 1; k > i + 1; k--) if (serbestMi(iz, P[i], P[k], OLAY_GOVDE_PAYI, cocuk)) { j = k; break; }
    yol.push(P[j]);
    i = j;
  }
  return yol;
}

// ---- 🗿 anıt onarım sahneleri -----------------------------------------------------------------
/*
 * Usta anıtı bitirince çocuk köye girdiğinde (20 Kasım 2026, pencere yerine): kamera ışıldayan anıta kayar
 * (ışık sütunu + konfeti sahnede), o sahnede konuşan köylüler (`SAHNELER["anit:<id>"]`) KENDİ tezgâhlarından
 * anıt yoluna yürür ve anıtın yanında, yolun üstünde yan yana durur; konuşuyorsa Bilge Baykuş gökten süzülüp
 * anıtın kaidesine konar. Yürüyüş ve uçuş gösteriyle AYNI ANDA başlar (`beklemeden`); ilk replik herkes
 * yerine varınca gelir. Duranlar kameraya (güneye) döner. Bitince köylüler geldikleri yoldan tezgâhına
 * yürür, baykuş yukarı uçup gider.
 */
/** Işık gösterisi (kamera anıtta) en az bu kadar sürer (sn); yürüyüşler bu sürenin İÇİNDE başlar. */
export const ANIT_GOSTERI_SN = 2.6;
/** Durak seçerken bir köylünün yürüyüşü en çok bu kadar sürsün (sn; anıt sahnesinin dokunuşsuz sınırı
 *  `ANIT_GOSTERI_SN + OLAY_DOKUNUSSUZ_AZAMI`'nın altında pay). Yürüyüş gösteriyle aynı anda başlar. */
export const ANIT_YURUME_AZAMI_SN = ANIT_GOSTERI_SN + OLAY_DOKUNUSSUZ_AZAMI - 0.2;
/** Anıt kaidesinin yüksekliği (blok): baykuş buraya konar. Sahne kaideyi bu boyla çizer. */
export const ANIT_KAIDE_Y = 0.3;
/** Her anıt sahnesinde, `SAHNELER["anit:<id>"]` sırasıyla konuşanın ifade simgesi. */
export const ANIT_IFADE: Record<OnarimId, string[]> = {
  cesme: ["💧", "⭐", "🌉"],
  kopru: ["🌉", "🏮"],
  fener: ["💡", "⚡"],
  orman: ["🌲", "🔨"],
  degirmen: ["🐄", "🗼"],
  isik: ["🌈", "🎉", "👏", "💛"],
};
/**
 * Konuşanların durabileceği yerler (yerel): önce anıtın sırasında yolun üstünde (anıttan dışa doğru üç durak),
 * sonra bir buçuk blok güneyindeki sırada (çocuk öndeki durakları kapatıyorsa yedek). Birbirine ≥ 1,2 blok.
 */
export function anitDuraklari(id: OnarimId): Nokta[] {
  const a = KOY_ANITLARI[id], sol = a.x < KOY_CIKIS.x0;
  return [0.6, 2.1].flatMap((dz) => [0, 1, 2].map((k) => ({ x: sol ? a.x + 1.6 + 1.2 * k : a.x - 0.6 - 1.2 * k, z: a.z + dz })));
}
/** Baykuşun inip kalktığı dikey hat tünekten bu kadar güneyde (blok): kristalin ve halesinin önünden geçer. */
const BAYKUS_ON = 0.46;
/** Baykuşun konduğu yer: anıtın kaidesinin ön (güney) kenarı. */
export const anitTunegi = (id: OnarimId): Nokta3 => { const a = KOY_ANITLARI[id]; return { x: a.x + 0.5, y: ANIT_KAIDE_Y, z: a.z + 0.84 }; };
const izinler = <T,>(l: T[]): T[][] => (l.length <= 1 ? [l] : l.flatMap((x, i) => izinler([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [x, ...r])));
const ANIT_ONBELLEK = new Map<OnarimId, Olay>();
/**
 * Anıtın onarım sahnesi (oyun ve bekçi bunu çağırır). `cocuk`: çocuğun YEREL konumu (köy yereli); verilirse
 * duraklar ve yürüyüş yolları çocuğun gövdesine girmez (`OLAY_COCUK_PAYI`). Verilmezse önbellekli sonuç.
 */
export function anitOlayi(id: OnarimId, cocuk?: Nokta | null): Olay {
  if (cocuk) return anitOlayiKur(id, cocuk);
  const hazir = ANIT_ONBELLEK.get(id);
  if (hazir) return hazir;
  const olay = anitOlayiKur(id, null);
  ANIT_ONBELLEK.set(id, olay);
  return olay;
}
function anitOlayiKur(id: OnarimId, cocuk: Nokta | null): Olay {
  const a = KOY_ANITLARI[id], sol = a.x < KOY_CIKIS.x0;
  const replikler = SAHNELER[`anit:${id}`];
  const yuruyenler = [...new Set(replikler.map((r) => r.kim).filter((k): k is YuruyenKisi => k !== "baykus"))];
  const baykusVar = replikler.some((r) => r.kim === "baykus");
  // Konuşanları duraklara yerleştir (TARAMA: her kişi ayrı durağa, bütün dağılımlar; 6 durak × en çok 3 kişi).
  // Sıra: (1) çocuğa değmeyen dağılım (durak ve yol çocuktan `OLAY_COCUK_PAYI` uzakta), (2) en uzun yürüyüşü
  // `ANIT_YURUME_AZAMI_SN`'ye sığan, (3) anıta en yakın duran, (4) en uzun yürüyüşü kısa olan. Uygun durak
  // hiç yoksa en iyisi yine seçilir (çocuğa yakın da olsa): sahne her zaman kurulur.
  const duraklar = anitDuraklari(id);
  const cocugaDeger = (p: Nokta) => !!cocuk && Math.hypot(p.x - cocuk.x, p.z - cocuk.z) < OLAY_COCUK_PAYI;
  const yolOnbellek = new Map<string, { yol: Yol; temiz: boolean } | null>();
  const yolu = (k: YuruyenKisi, d: number) => {
    const an = `${k}@${d}`;
    if (!yolOnbellek.has(an)) {
      // Önce çocuğun çevresinden dolanan yol; bulunamazsa düz yol (o dağılım "çocuğa değer" sayılır).
      const dolanan = cocuk && !cocugaDeger(duraklar[d]) ? koyYolBul(tezgahciYeri(k), duraklar[d], cocuk) : null;
      const yol = dolanan ?? koyYolBul(tezgahciYeri(k), duraklar[d]);
      yolOnbellek.set(an, yol ? { yol, temiz: !cocuk || !!dolanan } : null);
    }
    return yolOnbellek.get(an)!;
  };
  const sigarMi = (L: number) => L / OLAY_ANIT_HIZ <= ANIT_YURUME_AZAMI_SN;
  // Yakınlık durak SIRASIDIR: önce anıtın sırası (yan yana), sonra güneydeki yedek sıra.
  const anitaUzak = (d: number) => d;
  let en: { yollar: Record<string, Yol>; enUzun: number; yakinlik: number; temiz: boolean } | null = null;
  const goruldu = new Set<string>();
  for (const sira of izinler(duraklar.map((_, i) => i)).map((s) => s.slice(0, yuruyenler.length))) {
    const imza = sira.join(",");
    if (goruldu.has(imza)) continue;
    goruldu.add(imza);
    const yollar: Record<string, Yol> = {};
    let enUzun = 0, yakinlik = 0, tamam = true, temiz = true;
    yuruyenler.forEach((k, i) => {
      const y = yolu(k, sira[i]);
      if (!y) { tamam = false; return; }
      yollar[k] = y.yol; enUzun = Math.max(enUzun, yolBoyu(y.yol)); yakinlik += anitaUzak(sira[i]); temiz &&= y.temiz;
    });
    if (!tamam) continue;
    const iyi = !en ? true
      : temiz !== en.temiz ? temiz
      : sigarMi(enUzun) !== sigarMi(en.enUzun) ? sigarMi(enUzun)
      : sigarMi(enUzun) ? yakinlik < en.yakinlik - 1e-6 || (Math.abs(yakinlik - en.yakinlik) <= 1e-6 && enUzun < en.enUzun - 1e-6)
      : enUzun < en.enUzun - 1e-6;
    if (iyi) en = { yollar, enUzun, yakinlik, temiz };
  }
  const yollar = en?.yollar ?? {};
  // 🦉 Baykuş gökten TÜNEĞİN TAM ÜSTÜNDEN, kristalin önünde (güneyinde, kamera tarafında) iner ve oradan
  // dimdik yükselip gider: kamera güneyden ~55° bakar, yüksek şeyler KUZEYİNİ örter; yandan (batıdan) inen
  // baykuş çınarın ve çatının arkasında kayboluyordu. Başlangıç ekranın üst kenarının epey dışında.
  const tunek = anitTunegi(id);
  const baykus = baykusVar ? {
    bekleme: { x: tunek.x, y: 12, z: tunek.z + BAYKUS_ON },
    gidis: { x: tunek.x, y: 14, z: tunek.z + BAYKUS_ON },
  } : undefined;
  const anitOdak: Nokta = { x: a.x + 0.5, z: a.z + 0.5 };
  const bekleme = {} as Record<YuruyenKisi, Nokta>, donus = {} as Record<YuruyenKisi, Yol>;
  for (const k of OLAY_KISILERI) {
    const t = tezgahciYeri(k);
    bekleme[k] = { x: t.x, z: t.z };
    donus[k] = yollar[k] ? [...yollar[k]].reverse() as Yol : [[t.x, t.z], [t.x, t.z]];
  }
  const ifade = ANIT_IFADE[id];
  // İzleyici noktası: anıtla duranların ortasının birkaç blok güneyi.
  const varislar = Object.values(yollar).map((y) => y[y.length - 1][0]);
  const ortaX = varislar.reduce((t, x) => t + x, anitOdak.x) / (varislar.length + 1);
  const olay: Olay = {
    id: `anit:${id}`,
    // Duranlar izleyiciye döner: kamera güneyden bakar.
    oyuncu: { x: ortaX, z: a.z + 0.6 + 5 },
    bekleme,
    kisiler: [...yuruyenler.filter((k) => yollar[k]), ...(baykus ? ["baykus" as const] : [])],
    hiz: OLAY_ANIT_HIZ,
    baykus,
    donusIzden: true,
    gosteriSn: ANIT_GOSTERI_SN,
    adimlar: [
      { tur: "kamera", hedef: anitOdak },
      ...yuruyenler.filter((k) => yollar[k]).map((k): OlayAdim => ({ tur: "yuru", kisi: k, yol: yollar[k], beklemeden: true })),
      ...(baykus ? [{
        tur: "uc", kisi: "baykus", beklemeden: true,
        yol: [[baykus.bekleme.x, baykus.bekleme.y, baykus.bekleme.z], [tunek.x, 1.2, tunek.z + BAYKUS_ON], [tunek.x, tunek.y, tunek.z]],
      } as OlayAdim] : []),
      { tur: "bekle", sn: ANIT_GOSTERI_SN },
      // Kamera anıtta kalır: herkes yerine varmadan konuşana kaymaz (yoldaki konuşana savrulmasın).
      { tur: "varis" },
      ...replikler.flatMap((r, i): OlayAdim[] => [
        { tur: "kamera", hedef: r.kim },
        { tur: "konus", kisi: r.kim, metin: r.metin, metinEn: r.metinEn, ikon: ifade[i] ?? "💬" },
      ]),
      { tur: "kamera", hedef: null },
    ],
    donus,
  };
  return olay;
}

// ---- 🌾 çiftlik alanı ------------------------------------------------------------------------------
/** Çiftlik ızgarasının boyu (yerel = dünya). Yürünebilirliği oyun verir (`gecilir`: evler, yapılar, köprü). */
export const ciftlikIzgarasi = (gecer: (x: number, z: number) => boolean): Izgara => ({ gen: CIFTLIK_GEN, uzun: CIFTLIK_UZUN, gecer });
/**
 * Çiftlikte çocuğun İŞ YAPTIĞI kareler (kapı, sandık, pano, ocak, dükkân, tarla, kurulu binalar ve kapılarının önü,
 * geçit, yapı yerleri, Pıtırcık evleri). Ara sahnede biri buraya ya da bunun hemen güneyine durmaz: kamera güneyden
 * bakar, yüksek şey KUZEYİNİ örter. `binalar`: `d.binalar` (kümes, ahır, ağıl, at ahırı; her yere taşınabilir).
 */
export function ciftlikIsKaresiMi(x: number, z: number, binalar: ReadonlyArray<BinaYeri> = []): boolean {
  const N = NOKTALAR;
  const icinde = (r: { x0: number; z0: number; x1: number; z1: number }) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
  for (const p of [N.kapi, N.sandik, N.pano, N.ocak]) if (Math.floor(p.x) === x && Math.floor(p.z) === z) return true;
  // 🧑‍🌾 Çiftçi'nin durduğu kare ve önü (çocuk ona oradan yaklaşır).
  if (x === Math.floor(N.ciftci.x) && (z === Math.floor(N.ciftci.z) || z === Math.floor(N.ciftci.z) + 1)) return true;
  for (const b of binalar) { const a = binaVeKapiSirasi(b); if (icinde({ x0: a.x0, x1: a.x1 - 1, z0: a.z0, z1: a.z1 - 1 })) return true; }
  if (icinde({ x0: N.dukkan.x0, x1: N.dukkan.x1, z0: N.dukkan.z - 1, z1: N.dukkan.z })) return true;
  // Tarla: serbest tarla en çok evin önündeki eski dikdörtgende ve ilk çapa yerinde açılır (bölgenin tamamı çok geniş:
  // ara sahnelere yer kalmazdı).
  if (icinde(TARLA_ALANLARI[3]) || icinde({ x0: ILK_TARLA_YERI.x, x1: ILK_TARLA_YERI.x + 2, z0: ILK_TARLA_YERI.z, z1: ILK_TARLA_YERI.z + 2 })) return true;
  if (icinde({ x0: N.magara.x0, x1: N.magara.x1, z0: N.magara.z, z1: N.magara.z + 1 })) return true;
  for (const y of YAPI_YERLERI) if (icinde({ x0: y.x, x1: y.x + 1, z0: y.z, z1: y.z + 1 })) return true;
  for (const e of Object.values(EV_YERLERI)) if (icinde({ x0: e.x, x1: e.x + 1, z0: e.z, z1: e.z + 2 })) return true;
  return false;
}
/** Kırık çizgi yolun baştan `m` blok ötesinden sonuna kalan kısmı. */
function yolKes(yol: Yol, m: number): Yol {
  const p = yolUstunde(yol, m), out: Yol = [[p.x, p.z]];
  let s = 0;
  for (let i = 1; i < yol.length; i++) { s += Math.hypot(yol[i][0] - yol[i - 1][0], yol[i][1] - yol[i - 1][1]); if (s > m + 1e-9) out.push(yol[i]); }
  if (out.length < 2) out.push([p.x, p.z]);
  return out;
}

// ---- 🦉 çiftlikte açılış (yeni oyun) -----------------------------------------------------------------
/*
 * Yeni oyunda (20 Kasım 2026, pencere yerine): Bilge Baykuş gökten (ekranın üst kenarının epey dışından) dimdik
 * süzülüp çocuğun YANINA konar (önemli bir yerin ya da onun hemen güneyinin üstüne değil), `SAHNELER.acilis`
 * repliklerini söyler; tarladan söz eden replikte kamera tarlaya, geçitten söz edende geçide kayar (yer anlatan
 * replik kuralı), sonra yine baykuşa. Bitince yukarı uçup gider. Baykuş kameraya (güneye) dönük, çocuğa doğru
 * hafif yan durur: yüzü ve gözleri görünsün.
 */
/** Açılışta kameranın gösterdiği yerler (çiftlik yereli = dünya). */
export interface AcilisYerleri { tarla: Nokta; gecit: Nokta }
/** Tarla replikinde kamera ilk çapa yerine (3×3, yabanisiz) bakar: "istediğin yeri çapala". */
export function acilisYerleri(): AcilisYerleri {
  // 🛤️ "Köye giden yol" replikinde kamera köprünün ötesindeki köy yolunun başına bakar (köprü ve tabela da görünür;
  // 24 Kasım 2026: köy yolu güneyden köprünün ötesine taşındı).
  return { tarla: { x: ILK_TARLA_YERI.x + 1.5, z: ILK_TARLA_YERI.z + 1.5 }, gecit: { x: (KOY_YOLU.x0 + KOY_YOLU.x1 + 1) / 2, z: KOY_YOLU.z1 - 3 } };
}
/** `SAHNELER.acilis` sırasıyla baykuşun ifade simgesi. */
export const ACILIS_IFADE = ["👋", "🌈", "🌱", "⭐"];
/** Yer anlatan replikler (`SAHNELER.acilis` sırası): kamera konuşana değil o yere bakar. */
export const ACILIS_YER_REPLIGI: Partial<Record<number, keyof AcilisYerleri>> = { 2: "tarla", 3: "gecit" };
/** Baykuşun indiği yükseklik (blok; ekranın üst kenarının dışı) ve gidişte çıktığı yükseklik. */
export const ACILIS_BAYKUS_Y = 12;
/** Baykuşun tüneğinin çocuktan uzaklığı: istenen ve en çok (blok). */
export const ACILIS_TUNEK_UZAK = 1.6, ACILIS_TUNEK_AZAMI = 4;
/** Tüneğin GÜNEYİNDE yürünür olması gereken kare sayısı: orada yüksek bir şey (çatı, ağaç) baykuşu örtmesin. */
export const ACILIS_GUNEY_ACIK = 3;
/**
 * Baykuşun konacağı yer (yerel; TARAMA, çocuğun çevresinde yarım blokluk ızgara): gövdesi yürünür karede, çocuğa
 * `OLAY_COCUK_PAYI`'ndan uzak; kendisi ve hemen kuzeyi bir iş karesi değil (`ciftlikIsKaresiMi`: baykuş kuzeyini
 * örter); güneyindeki `ACILIS_GUNEY_ACIK` kare yürünür (yüksek bir şey onu örtmesin; ilk denemede ahırın çatısı
 * baykuşun yarısını örtüyordu). Uygunlar arasında çocuğa `ACILIS_TUNEK_UZAK` uzaklıkta, yanında (kuzeyinde değil,
 * önünü kapatmayan) olan seçilir. Hiçbiri olmazsa güney şartı bırakılır, o da yoksa çocuğun doğusu.
 */
export function acilisTunegi(cocuk: Nokta, iz: Izgara, binalar: ReadonlyArray<BinaYeri> = []): Nokta {
  const adaylar: Array<{ p: Nokta; puan: number; temiz: boolean }> = [];
  for (let dz = -1; dz <= 2.01; dz += 0.5) for (let dx = -ACILIS_TUNEK_AZAMI; dx <= ACILIS_TUNEK_AZAMI + 0.01; dx += 0.5) {
    const p = { x: cocuk.x + dx, z: cocuk.z + dz }, m = Math.hypot(dx, dz);
    if (m < OLAY_COCUK_PAYI + 0.2 || m > ACILIS_TUNEK_AZAMI || !acikMi(iz, p.x, p.z, OLAY_GOVDE_PAYI)) continue;
    const fx = Math.floor(p.x), fz = Math.floor(p.z);
    if (ciftlikIsKaresiMi(fx, fz, binalar) || ciftlikIsKaresiMi(fx, fz - 1, binalar)) continue;
    let temiz = true;
    for (let k = 1; k <= ACILIS_GUNEY_ACIK; k++) if (!noktaGecer(iz, p.x, p.z + k)) temiz = false;
    // Puan: istenen uzaklık; kuzeyde (çocuğun arkasında) ya da tam önünde (çocuğu örter) durmak cezalı.
    const puan = Math.abs(m - ACILIS_TUNEK_UZAK) + 0.6 * Math.max(0, -dz) + (dz > 0.4 && Math.abs(dx) < 1 ? 2 : 0);
    adaylar.push({ p, puan, temiz });
  }
  adaylar.sort((a, b) => a.puan - b.puan);
  return (adaylar.find((a) => a.temiz) ?? adaylar[0])?.p ?? { x: cocuk.x + 1.5, z: cocuk.z };
}
/** Konan kişinin döndüğü nokta: çocuğun biraz güneyi (yüz kameraya, hafif çocuğa dönük). */
const izleyici = (cocuk: Nokta, pay: number): Nokta => ({ x: cocuk.x, z: cocuk.z + pay });
/**
 * Açılış olayı (oyun ve bekçi bunu çağırır). `cocuk`: çocuğun yeri (çiftlik yereli = dünya); `iz`: çiftliğin
 * yürünebilirliği (`ciftlikIzgarasi(gecilir)`); `yerler`: kameranın gösterdiği tarla ve geçit; `binalar`: `d.binalar`.
 */
export function acilisOlayi(cocuk: Nokta, iz: Izgara, yerler: AcilisYerleri = acilisYerleri(), binalar: ReadonlyArray<BinaYeri> = []): Olay {
  const t = acilisTunegi(cocuk, iz, binalar), on = 0.4;
  const bekleme = { x: t.x, y: ACILIS_BAYKUS_Y, z: t.z + on }, gidis = { x: t.x, y: ACILIS_BAYKUS_Y + 2, z: t.z + on };
  const orta: Nokta = { x: (t.x + cocuk.x) / 2, z: (t.z + cocuk.z) / 2 };
  return {
    id: "acilis",
    alan: "ciftlik",
    oyuncu: izleyici(cocuk, 7),
    bekleme: {},
    donus: {},
    kisiler: ["baykus"],
    baykus: { bekleme, gidis },
    adimlar: [
      // Kamera çocukla tüneğin ortasında: baykuş ekranın üstünden girer, dimdik süzülüp yanına konar.
      { tur: "kamera", hedef: orta },
      { tur: "bekle", sn: 0.4 },
      { tur: "uc", kisi: "baykus", yol: [[bekleme.x, bekleme.y, bekleme.z], [t.x, 1.2, t.z + on], [t.x, 0, t.z]] },
      ...SAHNELER.acilis.flatMap((r, i): OlayAdim[] => {
        const yer = ACILIS_YER_REPLIGI[i];
        return [{ tur: "kamera", hedef: yer ? yerler[yer] : "baykus" }, { tur: "konus", kisi: "baykus", metin: r.metin, metinEn: r.metinEn, ikon: ACILIS_IFADE[i] ?? "💬" }];
      }),
      { tur: "kamera", hedef: null },
    ],
  };
}

// ---- 💞 çiftlikte dostluk sahnesi (3, 7 ve 10. kalp) --------------------------------------------------
/*
 * Pıtırcık kalp eşiğine gelince (20 Kasım 2026, pencere yerine): bulunduğu yerden çocuğun YANINA yürür
 * (uçanlar aynı yoldan süzülür: sahne Pıtırcığı kendi kodu ile canlandırır), replikleri bantta kendi simgesi
 * ve adıyla söyler, sonra bırakılır ve kendi işine döner (kendi gezinme koduyla yürüyerek). Yol çiftliğin
 * ızgarasında, her 0,25 blokta yürünür, çocuğun içinden geçmez. Dokunuşsuz yürüyüş ≤ `DOST_YURUME_SN`
 * (gerekirse daha hızlı, en çok `DOST_HIZ_AZAMI`); yine sığmıyorsa ve Pıtırcık EKRAN DIŞINDAYSA yolun ekran
 * dışındaki daha yakın bir noktasından başlar (görünürken ışınlanmaz). Yol yoksa yerinde konuşur.
 */
/** Eşik başına, replik sırasıyla Pıtırcığın ifade simgesi. */
export const DOST_IFADE: Record<DostEsik, string[]> = { 3: ["🤝", "💛"], 7: ["🤫", "✨"], 10: ["🏆", "💖"] };
/** Pıtırcığın durabileceği yerler (çocuğa göre; en kısa yürüyüşlü olanı seçilir). */
export const DOST_DURAK_ADAYLARI: ReadonlyArray<[number, number]> = [
  [1.3, 0], [-1.3, 0], [1.2, 0.5], [-1.2, 0.5], [1.5, -0.4], [-1.5, -0.4], [1.0, 0.9], [-1.0, 0.9], [1.8, 0], [-1.8, 0], [0, 1.4], [2.2, 0.3], [-2.2, 0.3],
];
/**
 * 📷 Bu durak çocuğu ÖRTER mi: kamera güneyden bakar, çocuğun tam güneyinde duran Pıtırcık çocuğun önünü kapatır (gözle
 * denetim, 22 Aralık 2026: dikey ekranda Pofu'nun arkasındaki çocuk hiç görünmüyordu). Yalnız başka durak yoksa seçilir.
 */
export const durakCocuguOrter = (dx: number, dz: number) => dz > 0 && Math.abs(dx) < 0.9;
/** Dost sahnesinde Pıtırcığın olağan ve en yüksek yürüme hızı (blok/sn). */
export const DOST_YURU_HIZ = 2.6;
export const DOST_HIZ_AZAMI = 4;
/** Baştaki bekleme (sn) ve yürüyüşün en uzun süresi (sn): toplamı `OLAY_DOKUNUSSUZ_AZAMI`'nın altında. */
export const DOST_BASTA_BEKLE = 0.4;
export const DOST_YURUME_SN = OLAY_DOKUNUSSUZ_AZAMI - DOST_BASTA_BEKLE - 0.4;
export interface DostOlayGirdi {
  /** Pıtırcığın ve çocuğun yeri (çiftlik yereli = dünya). */
  pitir: Nokta; cocuk: Nokta;
  /** Çiftliğin yürünebilirliği (`ciftlikIzgarasi(gecilir)`). */
  izgara: Izgara;
  /** Yerel nokta ekran dışında mı (yoksa her yer görünür sayılır: kestirme yok). */
  gorunmez?: (x: number, z: number) => boolean;
  /**
   * 🧍 İş alanı karesi mi (tarla, yabani; `isAlaniMi`): durak oraya ancak başka uygun durak YOKSA düşer (yoksa Pıtırcık
   * uzakta, yerinde konuşurdu). Verilmezse her yer uygun.
   */
  isAlani?: (x: number, z: number) => boolean;
}
/** Dostluk sahnesi olayı (oyun ve bekçi bunu çağırır). Replikler `sahneSatirlari(dostSahneKimligi(id, esik))`. */
export function dostOlayi(id: PitirId, esik: DostEsik, g: DostOlayGirdi): Olay {
  const { pitir, cocuk, izgara: iz } = g;
  // Durak: TARAMA; yürünür, çocuğa değmeyen, yürüyüşü en kısa olan.
  let en: { yol: Yol; L: number } | null = null, enOrter: typeof en = null, enIs: typeof en = null;
  for (const [dx, dz] of DOST_DURAK_ADAYLARI) {
    const d = { x: cocuk.x + dx, z: cocuk.z + dz };
    if (!acikMi(iz, d.x, d.z, OLAY_GOVDE_PAYI) || Math.hypot(d.x - cocuk.x, d.z - cocuk.z) < OLAY_COCUK_PAYI) continue;
    const yol: Yol | null = Math.hypot(d.x - pitir.x, d.z - pitir.z) < 0.15 ? [[pitir.x, pitir.z], [pitir.x, pitir.z]] : izgaraYolBul(iz, pitir, d, cocuk);
    if (!yol) continue;
    const L = yolBoyu(yol);
    // 🧍 Durak iş alanında olmaz (tarlaya, çalıya basmaz; kullanıcı, 15 Aralık 2026); yalnız başka durak yoksa oraya düşer.
    if (g.isAlani?.(Math.floor(d.x), Math.floor(d.z))) { if (!enIs || L < enIs.L - 1e-6) enIs = { yol, L }; continue; }
    if (durakCocuguOrter(dx, dz)) { if (!enOrter || L < enOrter.L - 1e-6) enOrter = { yol, L }; continue; }
    if (!en || L < en.L - 1e-6) en = { yol, L };
  }
  en ??= enOrter ?? enIs;
  let bas: Nokta = { x: pitir.x, z: pitir.z }, yol: Yol | null = en?.yol ?? null, hiz = DOST_YURU_HIZ;
  if (yol && en) {
    let L = en.L;
    if (L > DOST_YURUME_SN * DOST_HIZ_AZAMI && g.gorunmez?.(pitir.x, pitir.z)) {
      // Çok uzakta ve ekran dışında: yolun ekran dışındaki, varışa en yakın sığan noktasından başla.
      const sigar = (m: number, h: number) => L - m <= DOST_YURUME_SN * h + 1e-9;
      let m0 = -1;
      for (const h of [DOST_YURU_HIZ, DOST_HIZ_AZAMI]) {
        for (let m = 0; m <= L && m0 < 0; m += 0.25) { const p = yolUstunde(yol, m); if (sigar(m, h) && g.gorunmez(p.x, p.z)) m0 = m; }
        if (m0 >= 0) break;
      }
      if (m0 > 0) { yol = yolKes(yol, m0); bas = { x: yol[0][0], z: yol[0][1] }; L = yolBoyu(yol); }
    }
    hiz = Math.min(DOST_HIZ_AZAMI, Math.max(OLAY_YURU_HIZ, L / DOST_YURUME_SN));
  }
  const satirlar = sahneSatirlari(dostSahneKimligi(id, esik)), ifade = DOST_IFADE[esik] ?? [];
  const yurur = !!yol && yolBoyu(yol) > 1e-6;
  return {
    id: dostSahneKimligi(id, esik),
    alan: "ciftlik",
    oyuncu: izleyici(cocuk, 3),
    bekleme: { [id]: bas },
    donus: {},
    kisiler: [id],
    hiz,
    adimlar: [
      { tur: "bekle", sn: DOST_BASTA_BEKLE },
      ...(yurur ? [{ tur: "yuru", kisi: id, yol: yol! } as OlayAdim] : []),
      ...satirlar.flatMap((r, i): OlayAdim[] => [
        { tur: "kamera", hedef: id },
        { tur: "konus", kisi: id, metin: r.metin, metinEn: r.metinEn, ikon: ifade[i] ?? "💬", konusan: { simge: r.ikon, ad: r.ad, adEn: r.adEn } },
      ]),
      { tur: "kamera", hedef: null },
    ],
  };
}

/**
 * Dost sahnesinden sonra Pıtırcığın kendi gezinme yerine YÜRÜYEREK döneceği yol (oyun ve bekçi bunu çağırır):
 * `bas`tan `hedef`e, çocuğun içinden geçmeden, her 0,25 blokta yürünür. Hedef karesine yol yoksa çevresindeki
 * (≤ 4 blok) en yakın ulaşılır kareye; o da yoksa çocuktan kaçınmadan dener; hiç yoksa null (kişi bırakılır).
 */
export function dostDonusYolu(iz: Izgara, bas: Nokta, hedef: Nokta, cocuk?: Nokta | null): Yol | null {
  const adaylar: Nokta[] = [hedef];
  for (let r = 1; r <= 4; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    adaylar.push({ x: Math.floor(hedef.x) + dx + 0.5, z: Math.floor(hedef.z) + dz + 0.5 });
  }
  for (const c of [cocuk ?? null, null]) {
    for (const a of adaylar) {
      if (!acikMi(iz, a.x, a.z, OLAY_GOVDE_PAYI)) continue;
      const y = izgaraYolBul(iz, bas, a, c);
      if (y) return y;
    }
    if (!cocuk) break;
  }
  return null;
}

// ---- ⛄ kış şenliği: kardan adam gösterisi ve Kartopu'nun canlanması -------------------------------------
/*
 * GÖSTERİ (kardan adam oyununu İLK oynayışta bir kez; 21 Kasım 2026): çocuğun dost Pıtırcıklarından biri
 * (`kardanGostereniSec`: görünenlerden, yerde yürüyen önce, en yakın) bulunduğu yerden bir kar topunun arkasına
 * yürür, topu önünde iterek kaideye yuvarlar (`it` adımı: top yolda büyür, oyun çizer), yana çekilir ve "Hadi,
 * sen de yap!" der. Kamera baştan onu izler. Bitince (ya da "Geç"te) top kaidede sayılır: HUD 1/3. Hiç dost
 * yoksa gösteri yoktur (ok, halka ve düğme yeter). Top seçimi TARAMA: itme yolu ve topun yolu yürünür ve çocuğa
 * değmez, yaklaşma yolu en kısa olan.
 *
 * CANLANMA (kullanıcı kararı: Kartopu'yu çocuk kendisi yapar): Kartopu henüz yokken ilk kardan adam tamamlanınca
 * (`kartopuCanlanmaOlayi`): parıltı → kardan adam sallanır → "poof" bulutu (dönüşümü örter; kardan adam kaybolur,
 * Kartopu belirir) → Kartopu kaideden zıplayıp iner → "Merhaba! Ben Kartopu!". Görsel işleri tablodaki `isaret`
 * adımları tetikler (oyun çizer); olay oyun durumu yazmaz. Sonunu (Kartopu misafir, kaide boş) oyun uygular.
 */
/** Gösterinin başındaki bekleme (sn). */
export const KARDAN_GOSTERI_BEKLE = 0.3;
/** İttikten sonra gösteren bu kadar yana çekilir (blok): konan top görünsün. */
export const KARDAN_KENAR = 1.0;
/** Gösteren topu bu hızla iter (blok/sn; yürümekten ağır: yuvarlandığı görülsün). */
export const KARDAN_ITME_HIZ = 1.8;
/** İtilen top gösterenin bu kadar önündedir (blok; büyümüş topun yarıçapı + gövde payı). */
export const KARDAN_ITME_ILERI = 0.85;
/** Gösterenin konuşurken başındaki ifade simgesi. */
export const KARDAN_GOSTERI_IFADE = "⛄";
/** `it` adımındaki nesnenin kimliği (oyun `o.nesne[KARDAN_GOSTERI_NESNE]`'den okur). */
export const KARDAN_GOSTERI_NESNE = "gosteri-top";
/** Uçan Pıtırcıklar (topu yerde yürüyen biri itsin; yalnız onlar varsa onlardan biri). */
const UCAN_PITIRLER: readonly PitirId[] = ["pofu", "vizviz", "aycik"];
/**
 * Gösteriyi kim yapar: görünen dost Pıtırcıklardan, yerde yürüyenler önce, sonra çocuğa en yakın olan. Kimse
 * yoksa null (gösteri yok). `dostlar`: dost Pıtırcıkların şimdiki yeri (görünmeyenler verilmez).
 */
export function kardanGostereniSec(dostlar: ReadonlyArray<{ id: PitirId; x: number; z: number }>, cocuk: Nokta): { id: PitirId; x: number; z: number } | null {
  return [...dostlar].sort((a, b) => Number(UCAN_PITIRLER.includes(a.id)) - Number(UCAN_PITIRLER.includes(b.id))
    || Math.hypot(a.x - cocuk.x, a.z - cocuk.z) - Math.hypot(b.x - cocuk.x, b.z - cocuk.z))[0] ?? null;
}
export interface KardanGosteriGirdi {
  /** Gösteren dost Pıtırcık ve yeri (`kardanGostereniSec`); çocuğun yeri (çiftlik yereli = dünya). */
  gosteren: { id: PitirId; x: number; z: number }; cocuk: Nokta;
  /** Çiftliğin yürünebilirliği (`ciftlikIzgarasi(gecilir)`). */
  izgara: Izgara;
  /** Oyundaki toplar (yalnız kaidede olmayanlar seçilir). */
  toplar: ReadonlyArray<{ x: number; z: number; kaide: number | null }>;
  /** Yerel nokta ekran dışında mı (çok uzaktaki gösteren ekran dışından başlayabilsin). */
  gorunmez?: (x: number, z: number) => boolean;
}
/** Doğru parça her 0,25 blokta gövdesiyle yürünür ve (verilirse) çocuğa `OLAY_COCUK_PAYI`'ndan uzak mı. */
const parcaSerbest = (iz: Izgara, a: Nokta, b: Nokta, cocuk: Nokta | null) => serbestMi(iz, [a.x, a.z], [b.x, b.z], OLAY_GOVDE_PAYI, cocuk);
/**
 * Kardan kaidesinin altındaki kareler KAPALI sayılan ızgara: gösterenin yaklaşması, yana çekilmesi ve gösteriden
 * sonra (`olayOynat` → `dostDonusYolu`) kendi yerine dönüşü kaideden ve kardan adamdan geçmez. Oyun bunu kış
 * şenliği günü (kaide sahnedeyken) kullanır; bekçi aynı işlevi çağırır.
 */
export const kardanIzgarasi = (iz: Izgara): Izgara => ({ ...iz, gecer: (x, z) => iz.gecer(x, z) && !kardanKaideKaresiMi(x, z) });
/** Doğru parçanın hiçbir noktası (0,05 blokta) kaidenin üstünde değil mi. */
const kaidedenGecmez = (a: Nokta, b: Nokta) => {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.05));
  for (let s = 0; s <= n; s++) if (kardanKaidedeMi(a.x + ((b.x - a.x) * s) / n, a.z + ((b.z - a.z) * s) / n)) return false;
  return true;
};
/**
 * Kış şenliğinde ara sahneden sonra Pıtırcığın dönüş yolu, kaideden ve kardan adamdan GEÇMEDEN (oyun ve bekçi bunu
 * çağırır): kaidenin kapalı sayıldığı ızgarada `dostDonusYolu`. Pıtırcık kaidenin dibinde kapalı bir karede duruyorsa
 * (yana çekilecek yer bulunamadıysa) önce kaideye değmeden en yakın açık yere çıkar, oradan döner. Yol yoksa null.
 */
export function kaideDisiDonusYolu(iz: Izgara, bas: Nokta, hedef: Nokta, cocuk?: Nokta | null): Yol | null {
  const izK = kardanIzgarasi(iz);
  const dogrudan = dostDonusYolu(izK, bas, hedef, cocuk);
  if (dogrudan) return dogrudan;
  const adaylar: Nokta[] = [];
  for (let r = 0.75; r <= 2.01; r += 0.25) for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2, q = { x: bas.x + Math.sin(a) * r, z: bas.z + Math.cos(a) * r };
    if (acikMi(izK, q.x, q.z, OLAY_GOVDE_PAYI) && kaidedenGecmez(bas, q) && serbestMi(iz, [bas.x, bas.z], [q.x, q.z], 0, null)) adaylar.push(q);
  }
  for (const q of adaylar) {
    const y = dostDonusYolu(izK, q, hedef, cocuk);
    if (y) return [[bas.x, bas.z], ...y];
  }
  return null;
}
/**
 * Gösteri olayı ve yuvarlanacak topun sırası (oyun ve bekçi bunu çağırır). Uygun top ya da yol yoksa null (oyun
 * gösterisiz başlar, gösteri görülmemiş kalır).
 */
export function kardanGosteriOlayi(g: KardanGosteriGirdi): { olay: Olay; top: number } | null {
  const { izgara: iz, cocuk, gosteren } = g, kisi = gosteren.id, K = KARDAN.kaide, ileri = KARDAN_ITME_ILERI, izK = kardanIzgarasi(iz);
  type Aday = { top: number; yaklas: Yol | null; L: number; it: Yol; kenar: Nokta | null };
  let en: Aday | null = null;
  g.toplar.forEach((t, i) => {
    if (t.kaide !== null) return;
    const dx = K.x - t.x, dz = K.z - t.z, m = Math.hypot(dx, dz);
    if (m < 1) return;
    const ux = dx / m, uz = dz / m;
    const p0 = { x: t.x - ux * ileri, z: t.z - uz * ileri }, p1 = { x: K.x - ux * ileri, z: K.z - uz * ileri };
    // İtme yolu gövdesiyle yürünür; topun kendi yolu da çocuğun içinden geçmez.
    if (!parcaSerbest(iz, p0, p1, cocuk) || !serbestMi(iz, [t.x, t.z], [K.x, K.z], 0, cocuk)) return;
    const yaklas: Yol | null = Math.hypot(p0.x - gosteren.x, p0.z - gosteren.z) < 0.15 ? null : izgaraYolBul(izK, gosteren, p0, cocuk);
    if (Math.hypot(p0.x - gosteren.x, p0.z - gosteren.z) >= 0.15 && !yaklas) return;
    const L = yaklas ? yolBoyu(yaklas) : 0;
    // İttikten sonra bir adım YANA çekilir: kaidenin güneyinde kalırsa (kamera güneyden bakar) konan topu örterdi.
    // Yanlardan yürünür olan seçilir: önce topun önünü (kaidenin güneyini) kapatmayan, sonra çocuğa uzak olan;
    // ikisi de olmazsa yerinde kalır.
    const ortur = (q: Nokta) => (q.z > K.z + 0.3 && Math.abs(q.x - K.x) < 0.7 ? 1 : 0);
    const kenar = ([[-uz, ux], [uz, -ux]] as Array<[number, number]>)
      .map(([px, pz]) => ({ x: p1.x + px * KARDAN_KENAR, z: p1.z + pz * KARDAN_KENAR }))
      .filter((q) => parcaSerbest(iz, p1, q, cocuk) && kaidedenGecmez(p1, q) && izK.gecer(Math.floor(q.x), Math.floor(q.z)))
      .sort((a, b) => ortur(a) - ortur(b) || Math.hypot(b.x - cocuk.x, b.z - cocuk.z) - Math.hypot(a.x - cocuk.x, a.z - cocuk.z))[0] ?? null;
    if (!en || L < en.L - 1e-6) en = { top: i, yaklas, L, it: [[p0.x, p0.z], [p1.x, p1.z]], kenar };
  });
  if (!en) return null;
  const sec: Aday = en;
  // Dokunuşsuz süre: bekleme + yaklaşma + itme + yana çekilme ≤ `OLAY_DOKUNUSSUZ_AZAMI` (biraz payla; çekilme en
  // yavaş hızla hesaplanır).
  const itSn = yolBoyu(sec.it) / KARDAN_ITME_HIZ, kenarSn = sec.kenar ? KARDAN_KENAR / OLAY_YURU_HIZ : 0;
  const butce = Math.max(0.5, OLAY_DOKUNUSSUZ_AZAMI - KARDAN_GOSTERI_BEKLE - itSn - kenarSn - 0.3);
  let bas: Nokta = { x: gosteren.x, z: gosteren.z }, yol = sec.yaklas, hiz = DOST_YURU_HIZ;
  if (yol) {
    let L = yolBoyu(yol);
    if (L > butce * DOST_HIZ_AZAMI && g.gorunmez?.(gosteren.x, gosteren.z)) {
      // Çok uzakta ve ekran dışında: yolun ekran dışındaki, varışa en yakın sığan noktasından başla (görünürken ışınlanmaz).
      let m0 = -1;
      for (let m = 0; m <= L && m0 < 0; m += 0.25) { const p = yolUstunde(yol, m); if (L - m <= butce * DOST_HIZ_AZAMI + 1e-9 && g.gorunmez(p.x, p.z)) m0 = m; }
      if (m0 > 0) { yol = yolKes(yol, m0); bas = { x: yol[0][0], z: yol[0][1] }; L = yolBoyu(yol); }
    }
    hiz = Math.min(DOST_HIZ_AZAMI, Math.max(OLAY_YURU_HIZ, L / butce));
  }
  const pk = PITIRLER[kisi], metin = M2.kardanGosteri;
  return {
    top: sec.top,
    olay: {
      id: "kardan",
      alan: "ciftlik",
      oyuncu: izleyici(cocuk, 3),
      bekleme: { [kisi]: bas },
      donus: {},
      kisiler: [kisi],
      hiz,
      adimlar: [
        // Kamera gösterene bakar: ekran dışından yürürken de ekranda bir şey olsun (denetim: ilk ~3 sn boş kalıyordu).
        { tur: "kamera", hedef: kisi },
        { tur: "bekle", sn: KARDAN_GOSTERI_BEKLE },
        ...(yol && yolBoyu(yol) > 1e-6 ? [{ tur: "yuru", kisi, yol } as OlayAdim] : []),
        { tur: "it", kisi, nesne: KARDAN_GOSTERI_NESNE, yol: sec.it, ileri, hiz: KARDAN_ITME_HIZ },
        ...(sec.kenar ? [{ tur: "yuru", kisi, yol: [sec.it[1], [sec.kenar.x, sec.kenar.z]] } as OlayAdim] : []),
        { tur: "kamera", hedef: kisi },
        { tur: "konus", kisi, metin: metin.tr, metinEn: metin.en, ikon: KARDAN_GOSTERI_IFADE, konusan: { simge: pk.ikon, ad: pk.ad, adEn: pk.ad } },
        { tur: "kamera", hedef: null },
      ],
    },
  };
}

/** Canlanmanın işaretleri (oyun bunlarla çizer): parıltı, sallanma, "poof" (kardan adam → Kartopu). */
export const CANLANMA_ISARET = { parilti: "parilti", salla: "salla", poof: "poof" } as const;
/** Canlanmanın beklemeleri (sn): parıltı, sallanma, bulut. */
export const CANLANMA_SN = { parilti: 0.9, salla: 1.1, poof: 0.6 } as const;
/** Kartopu kaideden bu kadar öteye zıplayıp iner (blok). */
export const CANLANMA_INIS = 1.4;
/** Kartopu'nun konuşurken başındaki ifade simgesi. */
export const CANLANMA_IFADE = "👋";
/** Kartopu'nun gövdesi (örtülme hesabı için): yarı genişlik (dal kollar dahil) ve boy (blok; ifade balonu dahil değil). */
export const KARTOPU_GOVDE = { yari: 0.5, boy: 1.15 };
/**
 * Kameradan bakınca (güneyden `KAMERA_EGIM` ile) önündeki kutulardan biri bu gövdeyi örtüyor mu. Ekranda dikey konum
 * s = z·sin(eğim) − y·cos(eğim): kutu gövdeden kameraya yakınsa (güneyindeyse), x'te çakışıyorsa ve s aralıkları
 * kesişiyorsa örter. Yüksek şey kuzeyini örter (direk 1,6 blok boyla ~1,1 blok kuzeyini).
 */
export function kameradanOrtuluMu(p: Nokta, kutular: ReadonlyArray<YerKutusu>, govde = KARTOPU_GOVDE): boolean {
  const sn = Math.sin(KAMERA_EGIM), cs = Math.cos(KAMERA_EGIM);
  const gArka = p.z - govde.yari, gOn = p.z + govde.yari;
  for (const k of kutular) {
    if (k.x1 < p.x - govde.yari || k.x0 > p.x + govde.yari) continue;     // yanında, önünde değil
    if (k.z1 <= p.z) continue;                                           // arkasında (kuzeyinde): örtmez
    const kUst = k.z0 * sn - k.h * cs, kAlt = k.z1 * sn, gUst = gArka * sn - govde.boy * cs, gAlt = gOn * sn;
    if (kUst < gAlt && kAlt > gUst) return true;
  }
  return false;
}
/** Çocuğun gövdesi örtülme hesabında bir kutu (Kartopu onun arkasına inmesin). */
const cocukKutusu = (c: Nokta): YerKutusu => ({ x0: c.x - 0.3, x1: c.x + 0.3, z0: c.z - 0.3, z1: c.z + 0.3, h: 1.3 });
/**
 * Kartopu'nun indiği yer (TARAMA): kaideden 1,4–2,2 blok uzakta, yürünür, kaide karesinin dışında, çocuğa
 * `OLAY_COCUK_PAYI`'ndan uzak; kaideden oraya giden çizgi yürünür ve kameradan bakınca ÖNÜNDE hiçbir şey yok
 * (bayraklı direk, kapı, tezgâh, kaide, çocuk: `kameradanOrtuluMu`; ilk denemede direğin arkasına iniyordu).
 * Uygunlar arasında kaideye yakın, güneye (kameraya) ve çocuğa dönük olan. Örtülmeyen yoksa eski kural.
 */
export function canlanmaInisi(cocuk: Nokta, iz: Izgara): Nokta {
  const K = KARDAN.kaide, izK = kardanIzgarasi(iz), kutular = [...senlikYuksekleri(), cocukKutusu(cocuk)];
  const adaylar: Array<{ p: Nokta; puan: number; acik: boolean }> = [];
  for (const r of [CANLANMA_INIS, 1.8, 2.2]) for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2, p = { x: K.x + Math.sin(a) * r, z: K.z + Math.cos(a) * r };
    if (!acikMi(izK, p.x, p.z, OLAY_GOVDE_PAYI) || Math.hypot(p.x - cocuk.x, p.z - cocuk.z) < OLAY_COCUK_PAYI + 0.1) continue;
    if (!serbestMi(iz, [K.x, K.z], [p.x, p.z], 0, null)) continue;
    const guney = Math.cos(a), cocugaDogru = ((p.x - K.x) * (cocuk.x - K.x) + (p.z - K.z) * (cocuk.z - K.z)) / Math.max(1e-6, Math.hypot(cocuk.x - K.x, cocuk.z - K.z));
    adaylar.push({ p, acik: !kameradanOrtuluMu(p, kutular), puan: (r - CANLANMA_INIS) * 0.8 - guney * 0.6 - cocugaDogru * 0.3 + (Math.abs(Math.sin(a)) < 0.3 ? 0.5 : 0) });
  }
  adaylar.sort((x, y) => Number(y.acik) - Number(x.acik) || x.puan - y.puan);
  return adaylar[0]?.p ?? { x: K.x + CANLANMA_INIS, z: K.z };
}
/** Canlanma olayı (oyun ve bekçi bunu çağırır). Kartopu kaidenin ortasında başlar (oyun onu "poof"a dek gizler). */
export function kartopuCanlanmaOlayi(cocuk: Nokta, iz: Izgara): Olay {
  const K = KARDAN.kaide, inis = canlanmaInisi(cocuk, iz), metin = M2.kartopuMerhaba, pk = PITIRLER.kartopu;
  return {
    id: "kartopuCanlanma",
    alan: "ciftlik",
    // Kartopu indiği yerde çocuğu bekler (meydana yürüyüp gitmez; bağımsız denetim).
    yerindeKalsin: true,
    oyuncu: izleyici(cocuk, 3),
    bekleme: { kartopu: { x: K.x, z: K.z } },
    donus: {},
    kisiler: ["kartopu"],
    hiz: OLAY_YURU_HIZ,
    adimlar: [
      { tur: "kamera", hedef: { x: K.x, z: K.z } },
      { tur: "isaret", ad: CANLANMA_ISARET.parilti },
      { tur: "bekle", sn: CANLANMA_SN.parilti },
      { tur: "isaret", ad: CANLANMA_ISARET.salla },
      { tur: "bekle", sn: CANLANMA_SN.salla },
      { tur: "isaret", ad: CANLANMA_ISARET.poof },
      { tur: "bekle", sn: CANLANMA_SN.poof },
      { tur: "yuru", kisi: "kartopu", yol: [[K.x, K.z], [inis.x, inis.z]] },
      { tur: "kamera", hedef: "kartopu" },
      { tur: "konus", kisi: "kartopu", metin: metin.tr, metinEn: metin.en, ikon: CANLANMA_IFADE, konusan: { simge: pk.ikon, ad: pk.ad, adEn: pk.ad } },
      { tur: "kamera", hedef: null },
    ],
  };
}

// ---- ▶️ oynatıcı -----------------------------------------------------------------------------------
/** Kişinin pozu (yerel). `y`: yerden yükseklik (yalnız uçan baykuş; yürüyenlerde yok). */
export interface KisiPoz { x: number; z: number; yon: number; yuruyor: boolean; y?: number }
/**
 * Konuşma bandında görünen söz (ara sahne repliği de, bir kişinin tek cümlelik sözü de): `simge` + `ad` konuşan,
 * `metin` söz; `sira`/`toplam` 1'den (son sözde düğme ✓ olur). `hediye`: sözle verilen hediye ("🪵 2 odun"), bantta
 * metnin yanında görünür. `…En`: İngilizcesi (arayüz `dil`e göre seçer).
 */
export interface BantReplik { simge: string; ad: string; adEn: string; metin: string; metinEn: string; sira: number; toplam: number; hediye?: string; hediyeEn?: string }
/** Ara sahnenin görünen repliği: `ikon` konuşanın başındaki ifade balonu, `kisi` konuşan, `adim` tablodaki yeri. */
export interface OlayReplik extends BantReplik { kisi: OlayKisi; ikon: string; adim: number }
/** Süren bir yürüyüş ya da uçuş (`m`: yolda alınan mesafe; `adim`: başlatan adım). */
interface Hareket {
  kisi: OlayKisi; yol: Yol | Yol3; ucar: boolean; m: number; L: number; hiz: number; adim: number;
  /** İtilen nesne (`it` adımı): kimliği, kişinin önündeki mesafesi ve son parçası uzatılmış yolu. */
  nesne?: { id: string; ileri: number; yol: Yol };
}
/** İtilen nesnenin yeri (yerel) ve yolun alınan oranı `k` (0 başta, 1 sonda). */
export interface NesnePoz { x: number; z: number; k: number }
export interface OlayOynatici {
  olay: Olay;
  /** Sıradaki adım ve o adımda geçen süre. */
  i: number; t: number;
  poz: Record<OlayKisi, KisiPoz>;
  kamera: OlayKisi | Nokta | null;
  replik: OlayReplik | null;
  bitti: boolean;
  /** "Geç" ile mi bitti (kişiler yürümeden yerine oturur). */
  gecildi: boolean;
  /** Süren yürüyüş ve uçuşlar (paralel olanlar dahil). */
  hareket: Hareket[];
  /** Sıradaki yürüyüş/uçuş adımının hareketi başlatıldı mı. */
  basladi: boolean;
  /** Yürüyen kişinin bitirdiği yürüyüşlerin izi (bekleme yerinden başlar; `donusIzden` bunu ters yürür). */
  iz: Partial<Record<YerKisi, Yol>>;
  /** `it` adımlarının nesneleri: son bilinen yer ve alınan oran (adım başlamadan yok). */
  nesne: Record<string, NesnePoz>;
  /** Geçilen `isaret` adımlarının adları (sırayla). */
  isaretler: string[];
}
const bakis = (p: Nokta, h: Nokta) => Math.atan2(h.x - p.x, h.z - p.z);
const yolBoyu3 = (yol: Yol3) => yol.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - yol[i][0], p[1] - yol[i][1], p[2] - yol[i][2]), 0);
function yolUstunde3(yol: Yol3, mesafe: number): { x: number; y: number; z: number; dx: number; dy: number; dz: number } {
  let kalan = Math.min(yolBoyu3(yol), Math.max(0, mesafe));
  for (let i = 1; i < yol.length; i++) {
    const [ax, ay, az] = yol[i - 1], [bx, by, bz] = yol[i], s = Math.hypot(bx - ax, by - ay, bz - az);
    if (kalan <= s || i === yol.length - 1) {
      const k = s > 0 ? Math.min(1, kalan / s) : 0;
      return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k, z: az + (bz - az) * k, dx: bx - ax, dy: by - ay, dz: bz - az };
    }
    kalan -= s;
  }
  const [x, y, z] = yol[0] ?? [0, 0, 0];
  return { x, y, z, dx: 0, dy: 0, dz: 0 };
}
const adimSuresi = (olay: Olay, a: OlayAdim) =>
  a.tur === "yuru" ? yolBoyu(a.yol) / olayHizi(olay) : a.tur === "it" ? yolBoyu(a.yol) / (a.hiz ?? olayHizi(olay)) : a.tur === "uc" ? yolBoyu3(a.yol) / OLAY_UCUS_HIZ : a.tur === "bekle" ? a.sn : 0;

/** Uçan kişinin yönü: parça çoğunlukla YATAYSA gidiş yönü; dikine iniş/kalkışta yüzü değişmez (izleyiciye bakar). */
const ucusYonu = (p: { dx: number; dy: number; dz: number }, eski: number) =>
  Math.hypot(p.dx, p.dz) > 0.5 * Math.hypot(p.dx, p.dy, p.dz) ? Math.atan2(p.dx, p.dz) : eski;
function hareketPoz(o: OlayOynatici, h: Hareket) {
  const q = o.poz[h.kisi];
  const p = h.ucar ? yolUstunde3(h.yol as Yol3, h.m) : { ...yolUstunde(h.yol as Yol, h.m), y: undefined as number | undefined, dy: 0 };
  const yon = h.ucar ? ucusYonu(p, q.yon) : Math.abs(p.dx) + Math.abs(p.dz) > 1e-9 ? Math.atan2(p.dx, p.dz) : q.yon;
  o.poz[h.kisi] = h.ucar ? { x: p.x, z: p.z, y: p.y, yon, yuruyor: h.m < h.L - 1e-9 } : { x: p.x, z: p.z, yon, yuruyor: h.m < h.L - 1e-9 };
  if (h.nesne) { const n = yolUstunde(h.nesne.yol, h.m + h.nesne.ileri); o.nesne[h.nesne.id] = { x: n.x, z: n.z, k: h.L > 1e-9 ? h.m / h.L : 1 }; }
}
/** İtilen nesnenin yolu: kişinin yolu, son parçası `ileri` kadar uzatılmış (nesne hep kişinin önünde). */
function nesneYolu(yol: Yol, ileri: number): Yol {
  const n = yol.length, [ax, az] = yol[Math.max(0, n - 2)], [bx, bz] = yol[n - 1], L = Math.hypot(bx - ax, bz - az);
  if (L < 1e-9) return [...yol, [bx, bz]];
  return [...yol, [bx + ((bx - ax) / L) * ileri, bz + ((bz - az) / L) * ileri]];
}
/** Süren bütün hareketleri `sn` saniye ilerletir; bitenleri yerine oturtur. */
function ilerlet(o: OlayOynatici, sn: number) {
  for (const h of o.hareket) { h.m = Math.min(h.L, h.m + Math.max(0, sn) * h.hiz); hareketPoz(o, h); }
  o.hareket = o.hareket.filter((h) => {
    if (h.m < h.L - 1e-9) return true;
    o.poz[h.kisi] = { ...o.poz[h.kisi], yuruyor: false };
    if (!h.ucar) (o.iz[h.kisi as YerKisi] ??= [[(h.yol as Yol)[0][0], (h.yol as Yol)[0][1]]]).push(...(h.yol as Yol).slice(1));
    return false;
  });
}
const enUzunKalan = (o: OlayOynatici) => o.hareket.reduce((t, h) => Math.max(t, (h.L - h.m) / h.hiz), 0);

export function olayBaslat(olay: Olay): OlayOynatici {
  const poz = {} as Record<OlayKisi, KisiPoz>, iz: Partial<Record<YerKisi, Yol>> = {};
  for (const k of olayYerKisileri(olay)) { const b = olay.bekleme[k]!; poz[k] = { x: b.x, z: b.z, yon: bakis(b, olay.oyuncu), yuruyor: false }; iz[k] = [[b.x, b.z]]; }
  const bb = olay.baykus?.bekleme ?? { x: olay.oyuncu.x, y: 0, z: olay.oyuncu.z };
  poz.baykus = { x: bb.x, z: bb.z, y: bb.y, yon: bakis(bb, olay.oyuncu), yuruyor: false };
  const o: OlayOynatici = { olay, i: 0, t: 0, poz, kamera: null, replik: null, bitti: false, gecildi: false, hareket: [], basladi: false, iz, nesne: {}, isaretler: [] };
  olayIlerle(o, 0);
  return o;
}
/** `dt` saniye ilerlet. Konuşma adımında durur (dokunuş bekler); süren hareketler bitmeden replik gelmez. */
export function olayIlerle(o: OlayOynatici, dt: number): void {
  let kalan = Math.max(0, dt);
  const A = o.olay.adimlar;
  /** Süren hareketleri en çok `sure` kadar (ve kalan zamanı aşmadan) ilerletir. */
  const harca = (sure: number) => { const k = Math.min(kalan, Math.max(0, sure)); ilerlet(o, k); kalan -= k; return k; };
  for (let guvenlik = 0; guvenlik < 1000 && !o.bitti; guvenlik++) {
    const a = A[o.i];
    if (!a) {
      // Tablo bitti: süren (paralel) hareketler de bitince olay biter.
      o.replik = null;
      if (o.hareket.length) { harca(enUzunKalan(o)); if (o.hareket.length) break; }
      o.bitti = true;
      break;
    }
    if (a.tur === "kamera") { o.kamera = a.hedef; o.i++; continue; }
    if (a.tur === "isaret") { o.isaretler.push(a.ad); o.i++; continue; }
    if (a.tur === "varis") {
      o.replik = null;
      if (o.hareket.length) { harca(enUzunKalan(o)); if (o.hareket.length) break; }
      o.i++; o.t = 0;
      continue;
    }
    if (a.tur === "konus") {
      // Konuşurken kimse yürümez: süren yürüyüş/uçuş önce biter.
      if (o.hareket.length) { o.replik = null; harca(enUzunKalan(o)); if (o.hareket.length) break; }
      // Replik ekranda geçen süre (taze dokunuş için): `o.t` konuşma adımında bunu sayar.
      if (o.replik && o.replik.adim === o.i) o.t += kalan;
      if (!o.replik || o.replik.adim !== o.i) {
        o.t = 0;
        const k0 = KONUSANLAR[a.kisi as KonusanId], kon = a.konusan ?? { simge: k0?.ikon ?? "💬", ad: k0?.ad ?? "", adEn: k0?.adEn ?? "" };
        const sira = A.slice(0, o.i + 1).filter((x) => x.tur === "konus").length, toplam = A.filter((x) => x.tur === "konus").length;
        o.replik = { kisi: a.kisi, ikon: a.ikon, ad: kon.ad, adEn: kon.adEn, simge: kon.simge, metin: a.metin, metinEn: a.metinEn, adim: o.i, sira, toplam };
      }
      break;
    }
    o.replik = null;
    if (a.tur === "yuru" || a.tur === "uc" || a.tur === "it") {
      if (!o.basladi) {
        const ucar = a.tur === "uc";
        const h: Hareket = {
          kisi: a.kisi, yol: a.yol, ucar, m: 0, L: ucar ? yolBoyu3(a.yol as Yol3) : yolBoyu(a.yol as Yol),
          hiz: ucar ? OLAY_UCUS_HIZ : a.tur === "it" ? a.hiz ?? olayHizi(o.olay) : olayHizi(o.olay), adim: o.i,
          nesne: a.tur === "it" ? { id: a.nesne, ileri: a.ileri, yol: nesneYolu(a.yol, a.ileri) } : undefined,
        };
        // Aynı kişinin önceki hareketi sürüyorsa (tabloda olmamalı) yerine oturur, yenisi oradan başlar.
        o.hareket = o.hareket.filter((x) => x.kisi !== a.kisi);
        o.hareket.push(h);
        hareketPoz(o, h);
        o.basladi = true;
      }
      if (a.tur !== "it" && a.beklemeden) { o.i++; o.basladi = false; continue; }
      const kendi = () => o.hareket.find((x) => x.adim === o.i);
      const h = kendi();
      if (h) harca((h.L - h.m) / h.hiz);
      if (kendi()) break;
      o.i++; o.t = 0; o.basladi = false;
      continue;
    }
    // bekle (süren paralel hareketler bu sırada ilerler)
    o.t += harca(a.sn - o.t);
    if (o.t >= a.sn - 1e-9) { o.i++; o.t = 0; continue; }
    break;
  }
  // Duran kişiler izleyiciye (köye girişte çocuğa) döner.
  for (const k of Object.keys(o.poz) as OlayKisi[]) { const q = o.poz[k]; if (!q.yuruyor) q.yon = bakis(q, o.olay.oyuncu); }
}
/**
 * ⏱️ ARA SAHNENİN KARE SÜRESİ (canlı kontrol, 19 Aralık 2026): oyunun karesi en çok 0,1 sn sayılır (`dt`), yani saniyede 10
 * kareden az çizen cihazda oyun ağırlaşır. Ara sahne ise dokunuşsuz izlenir: yavaş ekranda (saniyede 2-3 kare) dostun
 * 5 sn'lik yürüyüşü 20 sn'yi aşıyor, ekranda yalnız "Geç" kalıyordu. Sahne bu yüzden GERÇEK geçen süreyle (`ham`)
 * ilerler; yürüyüş yol üstünde ölçüyle sürdüğü için büyük adım duvardan geçirmez. `OLAY_KARE_AZAMI`'dan uzun boşluk
 * (sekme arkadaydı, cihaz uyudu) gerçek bir duraklamadır: sahne atlamaz, olağan adımla sürer.
 */
export const OLAY_KARE_AZAMI = 1;
export function olayKareSuresi(dt: number, ham?: number): number {
  return ham !== undefined && ham > dt && ham <= OLAY_KARE_AZAMI ? ham : dt;
}
/**
 * TAZE DOKUNUŞ: replik ekrana geldikten sonra bu süre geçmeden gelen dokunuş onu geçmez (çocuk art arda
 * basıyor; yürüyüşte basan parmak yeni repliği okumadan atlatıyordu). Yürüyüşteki dokunuş hiçbir şey yapmaz.
 */
export const OLAY_TAZE_SN = 0.6;
/** Çocuk dokundu: konuşma adımındaysa ve replik tazeyse sıradakine geçer. Geçtiyse true. */
export function olayDokun(o: OlayOynatici): boolean {
  if (o.bitti) return false;
  const a = o.olay.adimlar[o.i];
  if (a?.tur !== "konus" || !o.replik || o.replik.adim !== o.i || o.t < OLAY_TAZE_SN) return false;
  o.i++; o.t = 0; o.replik = null;
  olayIlerle(o, 0);
  return true;
}
/** "Geç ⏭": her an biter. */
export function olayGec(o: OlayOynatici): void { o.bitti = true; o.gecildi = true; o.replik = null; o.kamera = null; }
/**
 * Olay bitince (doğal bitiş ya da "Geç") kişinin tezgâhına yürüyeceği yol: ŞİMDİKİ yerinden başlar. Köye
 * girişte olayın dönüş yolunun ikinci noktasından devam eder (Geç'te çocuğa doğru geri yürümez); anıt
 * sahnesinde (`donusIzden`) GELDİĞİ yolu tersten yürür (yarıda kesilse de yol yürünür kalır). Oyun ve bekçi
 * bunu çağırır.
 */
export function olayDonusYolu(o: OlayOynatici, k: YerKisi): Yol {
  const p = o.poz[k];
  if (!o.olay.donusIzden) { const d = o.olay.donus[k]; return d ? [[p.x, p.z], ...d.slice(1)] : [[p.x, p.z]]; }
  const iz: Yol = [...(o.iz[k] ?? [[p.x, p.z]])];
  const h = o.hareket.find((x) => x.kisi === k && !x.ucar);
  if (h) {
    const yol = h.yol as Yol;
    let s = 0;
    for (let i = 1; i < yol.length; i++) { s += Math.hypot(yol[i][0] - yol[i - 1][0], yol[i][1] - yol[i - 1][1]); if (s < h.m - 1e-9) iz.push(yol[i]); else break; }
  }
  iz.push([p.x, p.z]);
  const ters: Yol = [];
  for (let i = iz.length - 1; i >= 0; i--) {
    const q = iz[i], son = ters[ters.length - 1];
    if (!son || Math.hypot(q[0] - son[0], q[1] - son[1]) > 1e-9) ters.push([q[0], q[1]]);
  }
  if (ters.length < 2) ters.push([ters[0][0], ters[0][1]]);
  return ters;
}
/** Olay bitince baykuşun uçup gideceği yol (şimdiki yerinden önce yukarı, sonra gökte ekran dışına). Baykuş yoksa boş. */
export function olayUcusYolu(o: OlayOynatici): Yol3 {
  const b = o.olay.baykus;
  if (!b) return [];
  const p = o.poz.baykus, y = p.y ?? 0;
  // Önce kristalin önüne (güneye) bir adım yükselir, sonra dimdik yukarı (kamera tarafında kalır).
  return [[p.x, y, p.z], [p.x, y + 1.0, Math.max(p.z, b.gidis.z)], [b.gidis.x, b.gidis.y, b.gidis.z]];
}
/** Kameranın baktığı nokta yerden bu kadar yüksekte (sahnenin `kamHedef.y`'si ile aynı). */
const KAMERA_HEDEF_Y = 0.8;
/**
 * Kameranın bakacağı yerel nokta (null: çocuk). Yükseklikteki kişide (baykuş) nokta, onun ekranda ortaya
 * geleceği yere kayar: kamera güneyden `KAMERA_EGIM` ile bakar, yüksek nokta yer izdüşümünün kuzeyinde görünür.
 */
export function olayOdak(o: OlayOynatici): Nokta | null {
  if (o.bitti || !o.kamera) return null;
  if (typeof o.kamera === "string") {
    const p = o.poz[o.kamera];
    return p.y === undefined ? { x: p.x, z: p.z } : { x: p.x, z: p.z - (p.y - KAMERA_HEDEF_Y) / Math.tan(KAMERA_EGIM) };
  }
  return o.kamera;
}
/** Bu adım dizisinde ilk replikten önce dokunuşsuz geçen süre (sn): paralel hareketlerin en geç bitişi dahil. */
export function dokunussuzSure(olay: Olay): number {
  let t = 0, paralel = 0;
  for (const a of olay.adimlar) {
    if (a.tur === "konus") break;
    if (a.tur === "varis") { t = Math.max(t, paralel); continue; }
    const s = adimSuresi(olay, a);
    if ((a.tur === "yuru" || a.tur === "uc") && a.beklemeden) paralel = Math.max(paralel, t + s);
    else t += s;
  }
  return Math.max(t, paralel);
}

// ---- 🚶 kişi sürücü (sahnenin kullandığı saf harita) --------------------------------------------
/*
 * Sahne kişileri (köylüler, Pıtırcıklar) her karede kendi düzenine göre yerleştirir. Ara sahne bir kişiyi
 * SÜRERKEN o kişinin kendi kare işlevi (tezgâh işi, vuruş, sesleniş, gezinme) çalışmaz; pozu buradan alınır.
 * Olay bitince kişi kendi yerine YÜRÜR (`donsun`), baykuş uçup gider (`ucsun`); yolu bitince ya da hem kendisi
 * hem varacağı yer ekran dışındaysa bırakılır (görünürken ışınlanma, kaybolma yok). Sürücü TEK alanı sürer
 * (`alan`: pozlar o alanın yerelidir); çocuk o alandan çıkınca ve köy yeniden kurulunca harita boşalır.
 */
export class KisiSurucu {
  private surulen = new Map<string, KisiPoz>();
  private donen = new Map<string, { yol: Yol; m: number; gorundu: boolean; sonunaDek?: boolean }>();
  private ucan = new Map<string, { yol: Yol3; m: number; gorundu: boolean }>();
  private _alan: OlayAlan = "koy";
  /** Sürülen kişilerin alanı (pozlar bu alanın yereli). */
  get alan(): OlayAlan { return this._alan; }
  /** Yeni olayın alanı: başka alandaysa eski sürülenler bırakılır. */
  alanAyarla(a: OlayAlan) { if (a !== this._alan) { this.temizle(); this._alan = a; } }
  get sayi() { return this.surulen.size; }
  poz(id: string): KisiPoz | undefined { return this.surulen.get(id); }
  sur(id: string, p: KisiPoz) { this.donen.delete(id); this.ucan.delete(id); this.surulen.set(id, { ...p }); }
  /**
   * Kişi `yol` boyunca kendi yerine yürür (yol kişinin şimdiki yerinden başlamalı). `sonunaDek`: ekrandan çıkınca da
   * bırakılmaz, yolun sonuna dek yürür (Pıtırcık: bırakılırsa kendi gezinmesi düz çizgide çite takılıp hedefe
   * ışınlanabiliyordu; bağımsız denetim, 20 Kas 2026).
   */
  donsun(id: string, yol: Yol, sonunaDek = false) {
    this.ucan.delete(id);
    if (yol.length < 2) { this.birak(id); return; }
    this.donen.set(id, { yol, m: 0, gorundu: false, sonunaDek });
    const p = yolUstunde(yol, 0);
    this.surulen.set(id, { x: p.x, z: p.z, yon: Math.atan2(p.dx, p.dz), yuruyor: true });
  }
  /** Uçan kişi (baykuş) `yol` boyunca uçup gider (yol şimdiki yerinden başlamalı); sonunda bırakılır. */
  ucsun(id: string, yol: Yol3) {
    this.donen.delete(id);
    if (yol.length < 2) { this.birak(id); return; }
    this.ucan.set(id, { yol, m: 0, gorundu: false });
    const p = yolUstunde3(yol, 0);
    this.surulen.set(id, { x: p.x, z: p.z, y: p.y, yon: ucusYonu(p, this.surulen.get(id)?.yon ?? 0), yuruyor: true });
  }
  birak(id: string) { this.surulen.delete(id); this.donen.delete(id); this.ucan.delete(id); }
  temizle() { this.surulen.clear(); this.donen.clear(); this.ucan.clear(); }
  /**
   * Bir kare: çocuk sürücünün alanında (`alanda`; köy olayında köyde, çiftlik olayında çiftlikte) değilse boşalır;
   * dönen ve uçan kişiler ilerler. `gorunmez(x, z, y?)`: yerel nokta ekran dışında mı.
   */
  kare(dt: number, alanda: boolean, gorunmez: (x: number, z: number, y?: number) => boolean) {
    if (!alanda) { this.temizle(); return; }
    for (const [id, d] of [...this.donen]) {
      d.m += Math.max(0, dt) * OLAY_YURU_HIZ;
      const L = yolBoyu(d.yol), p = yolUstunde(d.yol, d.m), son = d.yol[d.yol.length - 1];
      const disarda = gorunmez(p.x, p.z);
      // Ekrandan ÇIKINCA (önce görünmüş olmalı: olay biterken kamera başka yerdeyse çocuk dönüşü yine görür).
      if (d.m >= L || (!d.sonunaDek && d.gorundu && disarda && gorunmez(son[0], son[1]))) { this.birak(id); continue; }
      if (!disarda) d.gorundu = true;
      this.surulen.set(id, { x: p.x, z: p.z, yon: Math.atan2(p.dx, p.dz), yuruyor: true });
    }
    for (const [id, d] of [...this.ucan]) {
      d.m += Math.max(0, dt) * OLAY_UCUS_HIZ;
      const L = yolBoyu3(d.yol), p = yolUstunde3(d.yol, d.m), son = d.yol[d.yol.length - 1];
      const disarda = gorunmez(p.x, p.z, p.y);
      if (d.m >= L || (d.gorundu && disarda && gorunmez(son[0], son[2], son[1]))) { this.birak(id); continue; }
      if (!disarda) d.gorundu = true;
      const q = this.surulen.get(id);
      const yon = ucusYonu(p, q?.yon ?? 0);
      this.surulen.set(id, { x: p.x, z: p.z, y: p.y, yon, yuruyor: true });
    }
  }
}

/**
 * Soru açılabilir mi: sinema yuvası (sabah gösterisi, ara sahne, anıt kutlaması) doluyken HİÇBİR soru açıcı
 * açmaz. Her açıcı bunu kendi başında sorar (çağıranın `durgun`una güvenmez: ara sahne kare ortasında başlar).
 */
export function soruAcilabilir(o: { sinema: boolean }): boolean {
  return !o.sinema;
}

/** Oyun durgun mu (saat durur, çocuk yürümez, soru açılmaz): pencere, soru, sinema (gösteri/olay), balık ya da arka plan. */
export function durgunMu(o: { modal: boolean; soru: boolean; sinema: boolean; balik: boolean; gizli: boolean }): boolean {
  return o.modal || o.soru || o.sinema || o.balik || o.gizli;
}
