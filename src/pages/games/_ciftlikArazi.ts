// 🌿 Kelime Çiftliği — YABANİ ARAZİ ve SERBEST TARLA (saf kurallar; React/three yok).
//
// `docs/ciftlik-serbest-tarla-plan.md`. Kullanıcı (21-22 Kasım 2026): *"Tarla içinde ilk başta hiç tarla olmasın."*
// · *"Yabani yoğunluğu ... şimdilik 10 karenin 4'ünde yap."* · *"kestikten sonra mesela 10 gün sonra tekrar yabani ot
// çıkabilir ... taş falan çıkmasın ... odun da çıkmasın."*
// Başta tarla YOKTUR. Serbest bölgenin (`serbestBolgedeMi`, `_ciftlikHarita.ts`) her karesi, üstünde yabani bir şey
// yoksa çapayla sürülür. Yabani şeyler (ot, çalı, taş, kütük, iri kaya) bölge karelerinin ≈ %40'ında, 3-7'lik
// ÖBEKLER hâlinde durur (arası boş çimen). Türü kareden türetilir (tohumlu, kayıtta tutulmaz); temizlenenler
// `d.arazi`'dedir. Yeniden doğan TEK şey ottur (`otGece`).
//   · Eve yakın kuşakta (ana ada, z ≤ `ESKI_SON_Z`) yalnız ot, çalı, taş: ilk günün aletleriyle tarla açılır.
//   · Kütük (BAKIR BALTA) ve iri kaya (BAKIR KAZMA) yalnız güney çayırında; eve uzaklaştıkça artar. Uzaktakilerin
//     bir kısmı BÜYÜK (gümüş alet) ya da DEV (altın alet): `yabaniBoy` (tur 61).
//   · İlk çapa yeri (`ILK_TARLA_YERI`, 3×3) ve çevresindeki bir kare hep boştur.
// 🚧 Çalı, taş, kütük ve iri kaya YÜRÜNMEZ (kullanıcı, 24 Kasım 2026: *"Çalıların falan içinden geçebiliyoruz; taşların
// vs. geçemeyelim."*); ot alçak, içinden geçilir. Kural tek yerde: `yabaniEngelMaskesi` → `DinamikEngel.yabani` →
// `yurunurMu` (çocuk, hayvanlar, Pıtırcıklar, Çiftçi, at, keşif yerleri). Sıkışma önlemi: `yabaniMuafHaritasi` (önemli yerlerin
// ve bina kapılarının yolunu kapatan yabani yürünür kalır; durumdan, binalar değişince yeniden) ve sahnede yabaninin üstünde kalan çocuğun en yakın yürünür kareye alınması.
// ⚠️ Bu modül `_ciftlikMantik`'ten YALNIZ TİP alır: Mantik bunu çalışma zamanında içe aktarır (döngüsel import kuralı).
import {
  D, W, ESKI_SON_Z, ESKI_AGIL_KUTUSU, ILK_TARLA_YERI, bolgeKareleri, dikIcinde, haritadaMi, ilkTarlaYeriMi, kix, serbestBolgedeMi, tohumluRastgele,
  NOKTALAR, EV_YERLERI, KOY_YOLU, GUNEY_YOLU, PITIR_IDLERI, PITIR_SEVDIGI_YER, SENLIK_MEYDANI, ilkHarita, golKenariMi, misafirYeri, yurunurMu,
  MEYVE_SLOTLARI, KOVAN_SLOTLARI,
  type DinamikEngel, type Harita,
} from "./_ciftlikHarita";
import { yerDibiMi } from "./_ciftlikHedefSec";
import { TUCCAR_YERI } from "./_ciftlikTakvim";
import { ORMAN_KAPISI } from "./_ciftlikOrman";
import { kuruluYapilar, yapiOnKareleri, binaAltiVeyaOnuMu, binaBahceAlani, binaCitTarlaImzasi, binaEngeli, binaGirisOnu, binaKapiNoktasi } from "./_ciftlikBina";
import { DEV_ENGELLER, aktifDevEngeller, devEngelKareleri, devEngelVarMi } from "./_ciftlikDevEngel";
import { kareKarmasi, type YabaniBoy } from "./_ciftlikKutukBicim";
import { sepeteEkle, type CiftlikDurum } from "./_ciftlikMantik";
export type { YabaniBoy } from "./_ciftlikKutukBicim";

export type YabaniTur = "ot" | "cali" | "tas" | "kutuk" | "kaya";
export const YABANI: Record<YabaniTur, { ikon: string; ad: string; adEn: string; odun: number; tas: number; saman?: number; alet?: "balta" | "kazma" }> = {
  ot: { ikon: "🍃", ad: "Ot", adEn: "Weeds", odun: 0, tas: 0 },
  // 🍃 Çalı ODUN vermez, sepete SAMAN verir (kullanıcı, 9 Aralık 2026: "çalıdan kütük olmaz ki… saman falan olsun").
  cali: { ikon: "🌿", ad: "Çalı", adEn: "Bush", odun: 0, tas: 0, saman: 1 },
  tas: { ikon: "🪨", ad: "Taş", adEn: "Stone", odun: 0, tas: 2 },
  kutuk: { ikon: "🪵", ad: "Kütük", adEn: "Log", odun: 4, tas: 0, alet: "balta" },
  kaya: { ikon: "⛰️", ad: "İri kaya", adEn: "Big rock", odun: 0, tas: 5, alet: "kazma" },
};
/** Ot temizlemek enerji İSTEMEZ (aletsiz, hiçbir şey vermez); ötekiler oyunun "agac" işi kadar. */
export const enerjiIsterMi = (t: YabaniTur) => t !== "ot";

// ---- 🗺️ yabani dağılımı (haritadan türer) ----------------------------------------------------
/** Bölge karelerinin dolu oranı (kullanıcı: "10 karenin 4'ü"). */
export const YABANI_ORAN = 0.4;
/** Öbek boyu (kare): tek tek serpme değil, arası boş çimen. */
export const OBEK_EN_AZ = 3, OBEK_EN_COK = 7;
/** Eve yakın kuşağın (ana ada) tür karışımı — TAHMİN; denge botla ölçülür. */
export const YAKIN_KARISIM: Record<"ot" | "cali" | "tas", number> = { ot: 0.45, cali: 0.3, tas: 0.25 };
/** Çayırda alet isteyen öbeğin (kütük/kaya) olasılığı: kıyıda `TABAN`, güney ucunda `TABAN + ARTIS` — TAHMİN. */
export const CAYIR_ALET_TABAN = 0.2, CAYIR_ALET_ARTIS = 0.45;
const YABANI_TOHUM = 0x7ab12026;
const TUR_KOD: YabaniTur[] = ["ot", "cali", "tas", "kutuk", "kaya"];

let YABANI_HARITA: Int8Array | null = null;
/** İlk çapa yeri + çevresindeki bir kare: hiç yabani konmaz. */
const ilkYerCevresi = (x: number, z: number) => x >= ILK_TARLA_YERI.x - 1 && x <= ILK_TARLA_YERI.x + 3 && z >= ILK_TARLA_YERI.z - 1 && z <= ILK_TARLA_YERI.z + 3;
function obekTuru(z: number, r: () => number): YabaniTur {
  const u = r();
  if (z > ESKI_SON_Z) {
    const p = CAYIR_ALET_TABAN + CAYIR_ALET_ARTIS * Math.min(1, (z - ESKI_SON_Z) / Math.max(1, D - 1 - ESKI_SON_Z));
    if (u < p) return r() < 0.5 ? "kutuk" : "kaya";
  }
  const v = r();
  return v < YAKIN_KARISIM.ot ? "ot" : v < YAKIN_KARISIM.ot + YAKIN_KARISIM.cali ? "cali" : "tas";
}
/**
 * Dağılım (bir kez, tohumlu): bölge kareleri karıştırılır; sıradaki boş kareden 3-7 karelik bir öbek büyütülür.
 * Öbekler birbirine 8 komşulukta DEĞMEZ (arası boş çimen); alet isteyen öbek yalnız çayıra büyür. Hedefe
 * (%40) ulaşılana dek liste baştan yeniden taranır.
 * 🏗️ Eski ağılın kutusu (`ESKI_AGIL_KUTUSU`, bölgeye sonradan katıldı) yabanisiz başlar ve listeye girmez: öteki
 * karelerin dağılımı (ve botların dengesi) eskisi gibi kalır.
 */
function yabaniHaritasi(): Int8Array {
  if (YABANI_HARITA) return YABANI_HARITA;
  const tur = new Int8Array(W * D).fill(-1), obek = new Int32Array(W * D).fill(-1);
  const kareler = bolgeKareleri().filter((k) => !dikIcinde(ESKI_AGIL_KUTUSU, k.x, k.z));
  const r = tohumluRastgele(YABANI_TOHUM);
  const sira = [...kareler];
  for (let i = sira.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [sira[i], sira[j]] = [sira[j], sira[i]]; }
  const uygun = (x: number, z: number, id: number, cayir: boolean): boolean => {
    if (!serbestBolgedeMi(x, z) || dikIcinde(ESKI_AGIL_KUTUSU, x, z) || ilkYerCevresi(x, z) || tur[kix(x, z)] >= 0 || (cayir && z <= ESKI_SON_Z)) return false;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!haritadaMi(x + dx, z + dz)) continue;
      const o = obek[kix(x + dx, z + dz)];
      if (o >= 0 && o !== id) return false;
    }
    return true;
  };
  const hedef = Math.round(kareler.length * YABANI_ORAN);
  let dolu = 0, id = 0;
  for (let tur2 = 0; tur2 < 4 && dolu < hedef; tur2++) for (const s of sira) {
    if (dolu >= hedef) break;
    const t = obekTuru(s.z, r), alet = !!YABANI[t].alet;
    if (!uygun(s.x, s.z, id, alet)) continue;
    const boy = OBEK_EN_AZ + Math.floor(r() * (OBEK_EN_COK - OBEK_EN_AZ + 1));
    const obekKare = [s];
    obek[kix(s.x, s.z)] = id;
    while (obekKare.length < boy) {
      const aday: Array<{ x: number; z: number }> = [];
      for (const u of obekKare) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = u.x + dx, nz = u.z + dz;
        if (!haritadaMi(nx, nz) || obek[kix(nx, nz)] === id || !uygun(nx, nz, id, alet)) continue;
        if (!aday.some((a) => a.x === nx && a.z === nz)) aday.push({ x: nx, z: nz });
      }
      if (!aday.length) break;
      const a = aday[Math.floor(r() * aday.length)];
      obek[kix(a.x, a.z)] = id;
      obekKare.push(a);
    }
    if (obekKare.length < OBEK_EN_AZ) { for (const u of obekKare) obek[kix(u.x, u.z)] = -1; continue; }
    for (const u of obekKare) tur[kix(u.x, u.z)] = TUR_KOD.indexOf(t);
    dolu += obekKare.length;
    id++;
  }
  YABANI_HARITA = tur;
  return tur;
}
/** O karede (temizlenmeden önce) ne durur — haritadan türetilir, kayıtta tutulmaz. Bölge dışı ve boş çimen null. */
export function yabaniTur(x: number, z: number): YabaniTur | null {
  if (!haritadaMi(x, z)) return null;
  const k = yabaniHaritasi()[kix(x, z)];
  return k >= 0 ? TUR_KOD[k] : null;
}
export const araziAnahtari = (x: number, z: number) => `${x},${z}`;

// ---- 📏 kütük ve kayanın BOYU (tur 61) ------------------------------------------------------
/*
 * Kullanıcı (24 Kasım 2026): *"Daha büyüklerini de ekle; onlar için daha iyi alet gereksin."* Yeni yabani TÜRÜ yok
 * (dağılım tohumlu rastgele diziyle üretiliyor; eski kayıtlar karelere bağlı, dizi kaymamalı). Var olan kütük ve
 * kayaların bir kısmı KAREDEN türeyen bir boy alır: 0 küçük (bugünkü) · 1 büyük · 2 dev. Boy, ilk çapa yerinin
 * ortasına (evin önü) uzaklıkla artar; `BOY_SALINIM` kadar karma eklenir (eşik çizgisi düz görünmesin).
 * Ölçüm (tur 61): 83 kütük + 41 kaya; uzaklıklar 16..46 kare. Bu eşiklerle 124'ün 82'si küçük, 32'si büyük, 10'u dev
 * (kütük 56/18/9, kaya 26/14/1); uzaklığı 35'ten az olan hep küçük. Kütük ve kaya her boyda yürünmez (24 Kasım 2026); önemli yerlerin yolu açık kalır (`yabaniMuafHaritasi`, bekçi).
 * Temizlenmiş kare temiz kalır (`d.arazi`); boy yalnız hâlâ duran kütük/kayada görünür.
 */
/** Uzaklık (karma eklenmiş) bu eşiği geçince büyük, ikincisini geçince dev. */
export const BOY_BUYUK_UZAK = 39, BOY_DEV_UZAK = 44;
/** Karmanın uzaklığa en çok ± yarısı kadar katkısı (kare). */
export const BOY_SALINIM = 8;
/** Boy başına gereken alet kademesi: bakır (2) · gümüş (3) · altın (4) — balta için `d.aletler.balta`, kazma için `d.magara.kazma`. */
export const BOY_KADEME = [2, 3, 4] as const;
export const KADEME_AD = { 2: "Bakır", 3: "Gümüş", 4: "Altın" } as const;
/** Boy başına vuruş çarpanı (`YABANI_VURUS` × bu, gereken kademede). */
export const BOY_VURUS_KAT = [1, 1.5, 2] as const;
/** Boy başına verim: kütük odunu, kaya taşı (küçük = `YABANI`'deki eski sayı). */
export const KUTUK_ODUN_BOY = [4, 8, 14] as const;
export const KAYA_TAS_BOY = [5, 10, 16] as const;
/** Kare ve türden boy (yalnız kütük ve kaya; ötekiler 0). Haritadaki ilk türe bakar; temizlenmiş mi bakmaz. */
export function yabaniBoy(x: number, z: number): YabaniBoy {
  const t = yabaniTur(x, z);
  if (t !== "kutuk" && t !== "kaya") return 0;
  const cx = ILK_TARLA_YERI.x + 1.5, cz = ILK_TARLA_YERI.z + 1.5;
  const u = Math.hypot(x + 0.5 - cx, z + 0.5 - cz) + (kareKarmasi(x, z, t === "kutuk" ? 0x62 : 0x6b) - 0.5) * BOY_SALINIM;
  return u >= BOY_DEV_UZAK ? 2 : u >= BOY_BUYUK_UZAK ? 1 : 0;
}
/** Bu tür ve boy için gereken alet ve kademesi (aletsiz türler null). */
export function yabaniGereken(tur: YabaniTur, boy: YabaniBoy = 0): { alet: "balta" | "kazma"; kademe: 2 | 3 | 4 } | null {
  const a = YABANI[tur].alet;
  return a ? { alet: a, kademe: BOY_KADEME[boy] } : null;
}
/** Bu tür ve boy temizlenince verdiği odun ve taş. */
export function yabaniVerim(tur: YabaniTur, boy: YabaniBoy = 0): { odun: number; tas: number } {
  if (tur === "kutuk") return { odun: KUTUK_ODUN_BOY[boy], tas: 0 };
  if (tur === "kaya") return { odun: 0, tas: KAYA_TAS_BOY[boy] };
  return { odun: YABANI[tur].odun, tas: YABANI[tur].tas };
}

// ---- 🚧 yürünmez yabani ---------------------------------------------------------------------------
/** Hangi yabani yürümeyi keser (kullanıcı, 24 Kasım 2026): ot alçak, geçilir; çalı, taş, kütük, kaya (her boy) geçilmez. */
export const YABANI_ENGEL: Record<YabaniTur, boolean> = { ot: false, cali: true, tas: true, kutuk: true, kaya: true };
/** Tam yerleşik engel (ilk harita; bütün dost evleri ve yapılar kurulu, köprü sağlam): en kötü durumda ulaşılabilirlik. */
const tamEngel = (yabani?: Uint8Array): DinamikEngel => ({ evler: new Set(PITIR_IDLERI), kopru: true, yapilar: [], yabani });
/**
 * 📍 ÖNEMLİ YERLER: başlangıçtan yürünerek ulaşılması gereken kareler (ev kapısı, sandık, pano, ocak, Çiftçi, dükkân,
 * Tüccar, gölet kıyısı, köprü, köy yolu, güney yolu, orman köprüsü, mağara ağzı, Pıtırcık evlerinin önü ve sevdiği yerler,
 * misafir yerleri, şenlik meydanı, yapı yerlerinin önü). Muafiyet hesabı ve bekçi (`ciftlikYabaniEngel.test.ts`) kullanır.
 * Yalnız haritanın İLK hâlinde (yabanisiz) ulaşılan kareler döner. Yere VARILMIŞ sayılır: karesine ya da 4 komşusundan
 * birine yürünerek ulaşılıyorsa (`yereVarilirMi`; ör. Tüccar'ın önündeki ve Damla'nın sevdiği yerdeki kare bir çalı/taş:
 * çocuk yanına gelir, Pıtırcık çevresinde gezinir — içinden geçilmez).
 */
export function onemliYerler(): Array<{ x: number; z: number; ad: string }> {
  const h = ilkHarita(), out: Array<{ x: number; z: number; ad: string }> = [];
  const ekle = (x: number, z: number, ad: string) => out.push({ x: Math.floor(x), z: Math.floor(z), ad });
  const K = NOKTALAR;
  ekle(K.kapi.x, K.kapi.z + 1, "ev kapısı"); ekle(K.sandik.x, K.sandik.z + 1, "sandık"); ekle(K.pano.x, K.pano.z + 1, "pano");
  ekle(K.ocak.x, K.ocak.z + 1, "ocak"); ekle(K.ciftci.x, K.ciftci.z + 1, "Çiftçi");
  for (let x = K.dukkan.x0; x <= K.dukkan.x1; x++) ekle(x, K.dukkan.z + 1, "dükkân");
  ekle(TUCCAR_YERI.x, TUCCAR_YERI.z - 0.9, "Tüccar");
  ekle(ORMAN_KAPISI.x, ORMAN_KAPISI.z, "orman köprüsü");
  for (let x = K.magara.x0; x <= K.magara.x1; x++) ekle(x, K.magara.z + 1, "mağara ağzı");
  ekle(SENLIK_MEYDANI.x, SENLIK_MEYDANI.z, "şenlik meydanı");
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) if (h.yurunur[kix(x, z)] && golKenariMi(h, x, z)) ekle(x, z, "gölet kıyısı");
  for (const k of h.kopruKareleri) ekle(k.x, k.z, "köprü");
  for (let z = KOY_YOLU.z0; z <= KOY_YOLU.z1; z++) for (let x = KOY_YOLU.x0; x <= KOY_YOLU.x1; x++) ekle(x, z, "köy yolu");
  for (let z = GUNEY_YOLU.z0; z < D - 1; z++) for (let x = GUNEY_YOLU.x0; x <= GUNEY_YOLU.x1; x++) ekle(x, z, "güney yolu");
  for (const id of PITIR_IDLERI) {
    const e = EV_YERLERI[id];
    ekle(e.x + 1, e.z + 3, `${id} evi`);
    ekle(PITIR_SEVDIGI_YER[id].x, PITIR_SEVDIGI_YER[id].z, `${id} sevdiği yer`);
    const m = misafirYeri(id); ekle(m.x, m.z, `${id} misafir yeri`);
  }
  const ulas = ulasilan(tamEngel());
  return out.filter((k) => haritadaMi(k.x, k.z) && ulas[kix(k.x, k.z)]);
}
/** Yere varılır mı: karesi ya da 4 komşusundan biri `ulas`ta (bkz. `onemliYerler`). */
export function yereVarilirMi(ulas: Uint8Array, x: number, z: number): boolean {
  for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (haritadaMi(x + dx, z + dz) && ulas[kix(x + dx, z + dz)]) return true;
  return false;
}
/** Başlangıçtan 4 komşulukla ulaşılan kareler (verilen harita ve engel; harita verilmezse ilk hâli). */
export function ulasilan(dyn: DinamikEngel, h = ilkHarita()): Uint8Array {
  const ulas = new Uint8Array(W * D), q = [kix(Math.floor(NOKTALAR.baslangic.x), Math.floor(NOKTALAR.baslangic.z))];
  ulas[q[0]] = 1;
  for (let k = 0; k < q.length; k++) {
    const x = q[k] % W, z = (q[k] / W) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      if (!yurunurMu(h, dyn, nx, nz)) continue;
      const j = kix(nx, nz);
      if (ulas[j]) continue;
      ulas[j] = 1; q.push(j);
    }
  }
  return ulas;
}
/**
 * 🛟 YOL AÇMA (muafiyet): `hedefler`den başlangıçtan (`ulas`) varılamayanlar için en az yabaniden geçen yol (0-1 arama:
 * muaf olmayan yabani kare 1, boş kare 0 bedel; binalar, evler, yapılar `acik` engelde geçilmez) bulunur ve o yoldaki
 * yabaniler `muaf`a yazılır (yürünür sayılır, yabani yerinde durur, temizlenebilir). Hedefin karesi ya da en ucuz 4
 * komşusu yeter (hedefin kendisi yabaniyse içinden geçilmesin). `kendisi`: karenin KENDİSİNE varılmalı (bahçe girişinin
 * önü: taşa düşerse o taş da muaf olur; denetçi, 24 Kasım 2026). 🪨 Çok büyük engeller (`devMaske`) `acik.yabani`
 * olarak verilir: yol onların içinden HİÇ geçmez (muaf olmaz). `muaf` yerinde güncellenir; yeni muaf sayısı döner.
 */
export function yolAc(h: Harita, acik: DinamikEngel, taban: Uint8Array, muaf: Uint8Array, hedefler: ReadonlyArray<{ x: number; z: number; kendisi?: boolean }>): number {
  const engelli = (): DinamikEngel => { const m = new Uint8Array(W * D); for (let i = 0; i < m.length; i++) m[i] = taban[i] && !muaf[i] ? 1 : 0; return { ...acik, yabani: m }; };
  const bas = kix(Math.floor(NOKTALAR.baslangic.x), Math.floor(NOKTALAR.baslangic.z));
  let ulas = ulasilan(engelli(), h), yeni = 0;
  for (const y of hedefler) {
    if (!haritadaMi(y.x, y.z) || (y.kendisi ? ulas[kix(y.x, y.z)] : yereVarilirMi(ulas, y.x, y.z))) continue;
    const bedel = new Int32Array(W * D).fill(1 << 30), once = new Int32Array(W * D).fill(-1), dq: number[] = [bas];
    bedel[bas] = 0;
    while (dq.length) {
      const i = dq.shift()!, x = i % W, z = (i / W) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (!yurunurMu(h, acik, nx, nz)) continue;
        const j = kix(nx, nz), b = bedel[i] + (taban[j] && !muaf[j] ? 1 : 0);
        if (b >= bedel[j]) continue;
        bedel[j] = b; once[j] = i;
        if (b === bedel[i]) dq.unshift(j); else dq.push(j);
      }
    }
    const fiyat = (j: number) => bedel[j] + (taban[j] && !muaf[j] ? 0.5 : 0);
    let son = -1;
    for (const [dx, dz] of y.kendisi ? [[0, 0]] : [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = y.x + dx, z = y.z + dz;
      if (!haritadaMi(x, z) || bedel[kix(x, z)] >= 1 << 30) continue;
      if (son < 0 || fiyat(kix(x, z)) < fiyat(son)) son = kix(x, z);
    }
    if (son < 0) continue;   // yabanisiz de varılamıyor (bina/su arkası): yabani açmak çözmez
    for (let c = son; c !== bas && c >= 0; c = once[c]) if (taban[c] && !muaf[c]) { muaf[c] = 1; yeni++; }
    ulas = ulasilan(engelli(), h);
  }
  return yeni;
}
/**
 * Şu an yürümeyi kesen yabani kareler, muafiyetsiz (çalı, taş, kütük, kaya; temizlenmemiş, bina örtmemiş) ve 🪨 duran
 * ÇOK BÜYÜK engellerin kareleri (`_ciftlikDevEngel.ts`; yabani değiller ama aynı maskeyle yürünmez).
 */
function tabanMaske(d: CiftlikDurum): Uint8Array {
  const m = new Uint8Array(W * D);
  for (const k of bolgeKareleri()) { const t = yabaniSimdi(d, k.x, k.z); if (t && YABANI_ENGEL[t]) m[kix(k.x, k.z)] = 1; }
  for (const e of aktifDevEngeller(d)) for (const k of devEngelKareleri(e)) if (haritadaMi(k.x, k.z)) m[kix(k.x, k.z)] = 1;
  return m;
}
/** Durumun yabanisiz engeli (dost evleri, köprü, yapılar, binalar): `dinamikEngel` ile aynı (Mantık'ı içe aktarmadan). */
const durumEngeli = (d: CiftlikDurum): DinamikEngel => ({
  evler: new Set(PITIR_IDLERI.filter((p) => d.pitir?.[p]?.durum === "dost")), kopru: d.kopru,
  yapilar: kuruluYapilar(d), bina: binaEngeli(d.binalar ?? [], d.kareler ?? {}),
});
/**
 * Başlangıçtan varılması gereken bina yerleri: 🪵 çitli bahçenin GİRİŞ aralığının dışı (`binaGirisOnu`; ağılda kapının dışı)
 * ve kapının dışı (bahçenin içinde: oraya aralıktan girilir; eski kayıtta çit çizilmediyse de varılır).
 */
const binaKapilari = (d: CiftlikDurum) => (d.binalar ?? []).flatMap((b) => { const k = binaKapiNoktasi(b, 1); return [{ ...binaGirisOnu(b), kendisi: true }, { x: Math.floor(k.x), z: Math.floor(k.z) }]; });
/** 🪨 Duran çok büyük engellerin kareleri (W×D, 1 = engel): yol açıcı bunları HİÇ geçmez (`yolAc`'a `acik.yabani` olarak). */
function devMaske(d: CiftlikDurum): Uint8Array {
  const m = new Uint8Array(W * D);
  for (const e of aktifDevEngeller(d)) for (const k of devEngelKareleri(e)) if (haritadaMi(k.x, k.z)) m[kix(k.x, k.z)] = 1;
  return m;
}
let ONEMLI: ReturnType<typeof onemliYerler> | null = null;
const MUAF_ONB = new WeakMap<CiftlikDurum, { anahtar: string; muaf: Uint8Array }>();
/**
 * 🛟 Durumun MUAF yabanileri (W×D, 1 = yürünür sayılan yabani). Yabani DAĞILIMI DEĞİŞMEZ (eski kayıtlar, `ciftlikKoyYolu`
 * izi): başlangıçtan önemli yerlere (`onemliYerler`) ve HER BİNANIN KAPISINA varılamıyorsa en az yabaniden geçen yol
 * açılır (`yolAc`). Binalar ya da yolu kesen başka durum (dost evleri, yapılar, köprü) değişince yeniden hesaplanır
 * (önbellek anahtarı): çocuk binayı kütük/kaya öbeğinin içine kursa da, eski kayıtta kurulu bina birden kapalı kalsa
 * da kapıya yürünür. Yeni oyunda hiç muaf kare yok (bekçi ölçer).
 */
export function yabaniMuafHaritasi(d: CiftlikDurum): Uint8Array {
  // 🪨 Çok büyük engeller açık engelde: muafiyet onların içinden yol açmaz.
  const acik = { ...durumEngeli(d), yabani: devMaske(d) };
  const anahtar = [(d.binalar ?? []).map((b) => `${b.tur}:${b.x},${b.z},${b.yon ?? 0},${b.kademe ?? 1},${JSON.stringify(b.yapim ?? null)}`).join(";"),
    [...acik.evler].join(","), (acik.yapilar ?? []).map((y) => `${y.x},${y.z}`).join(","), d.kopru,
    // 🪨 Duran çok büyük engeller (eski kayıtta karar verilince yol değişebilir).
    aktifDevEngeller(d).map((e) => e.id).join(","),
    // 🪵 Çit karelerindeki tarla (eski kayıtta oraya çit konmaz: tarla kalkınca çit çizilir, yol değişebilir).
    binaCitTarlaImzasi(d.binalar ?? [], d.kareler ?? {})].join("|");
  const onb = MUAF_ONB.get(d);
  if (onb && onb.anahtar === anahtar) return onb.muaf;
  const muaf = new Uint8Array(W * D);
  yolAc(ilkHarita(), acik, tabanMaske(d), muaf, [...(ONEMLI ??= onemliYerler()), ...binaKapilari(d), ...kuruluYapilar(d).map((y) => yapiOnKareleri(y.x, y.z)[0])]);
  MUAF_ONB.set(d, { anahtar, muaf });
  return muaf;
}
/** Muaf kare sayısı (bekçi ölçer). */
export const yabaniMuafSayisi = (d: CiftlikDurum) => yabaniMuafHaritasi(d).reduce((n, v) => n + v, 0);
/** Karede ŞU AN yürümeyi kesen bir yabani (çalı, taş, kütük, kaya; temizlenmemiş, bina örtmemiş) ya da 🪨 çok büyük engel var mı (muaf değil). */
export function yabaniEngelMi(d: CiftlikDurum, x: number, z: number): boolean {
  const t = yabaniSimdi(d, x, z);
  return (devEngelVarMi(d, x, z) || (!!t && YABANI_ENGEL[t])) && !(haritadaMi(x, z) && yabaniMuafHaritasi(d)[kix(x, z)] === 1);
}
/**
 * Yürünmez yabani kareleri (W×D, 1 = engel): `DinamikEngel.yabani` (`dinamikEngel`, sahne). Durum değişince yeniden
 * kurulur. `cocuk` verilirse (sahne) çocuğun durduğu yer ana bölgeden kopuk bir cepteyse (ör. eski kayıt) onu ana bölgeye
 * bağlayan en az yabanili yol da muaf olur.
 */
export function yabaniEngelMaskesi(d: CiftlikDurum, cocuk?: { x: number; z: number }, h: Harita = ilkHarita()): Uint8Array {
  const taban = tabanMaske(d), muaf = yabaniMuafHaritasi(d);
  let m = new Uint8Array(W * D);
  for (let i = 0; i < m.length; i++) m[i] = taban[i] && !muaf[i] ? 1 : 0;
  if (cocuk && haritadaMi(Math.floor(cocuk.x), Math.floor(cocuk.z))) {
    const cx = Math.floor(cocuk.x), cz = Math.floor(cocuk.z), acik = { ...durumEngeli(d), yabani: devMaske(d) };
    const ulas = ulasilan({ ...acik, yabani: m }, h);
    // Çocuk yabaninin ÜSTÜNDEYSE yol açılmaz: sahne onu en yakın ana bölge karesine alır (`yabanidenCikar`).
    if (!ulas[kix(cx, cz)] && !taban[kix(cx, cz)] && yurunurMu(h, acik, cx, cz)) {
      const ek = muaf.slice();
      if (yolAc(h, acik, taban, ek, [{ x: cx, z: cz }])) { m = new Uint8Array(W * D); for (let i = 0; i < m.length; i++) m[i] = taban[i] && !ek[i] ? 1 : 0; }
    }
  }
  return m;
}

// ---- 🧹 temizlenenler ---------------------------------------------------------------------------
const TEMIZ = new WeakMap<string[], { n: number; s: Set<string> }>();
/** `d.arazi` (temizlenen ilk yabaniler) kümesi; dizi yalnız büyür, boyu değişince yeniden kurulur. */
function temizMi(d: CiftlikDurum, a: string): boolean {
  let c = TEMIZ.get(d.arazi);
  if (!c || c.n !== d.arazi.length) { c = { n: d.arazi.length, s: new Set(d.arazi) }; TEMIZ.set(d.arazi, c); }
  return c.s.has(a);
}
/**
 * Karede ŞU AN ne yabani duruyor: yeniden çıkan ot, ya da temizlenmemiş ilk yabani. Sürülü/ekili/fıskiyeli kare null.
 * 🏗️ Binanın ALTINDAKİ (ve bahçesindeki) kare de null: orada kalan yabani ÖRTÜLÜR (çizilmez, hedef olmaz, ustaya sayılmaz,
 * gece oraya ot yazılmaz). 24 Kasım 2026'dan beri bina kurulurken alanındaki küçük yabaniyi TEMİZLER (`binaYeriniTemizle`;
 * ödülsüz); örtülen yalnız eski kayıttan kalan büyük/dev kütük-kaya olabilir, bina taşınınca o yerinde görünür.
 */
export function yabaniSimdi(d: CiftlikDurum, x: number, z: number): YabaniTur | null {
  const a = araziAnahtari(x, z), k = d.kareler[a];
  if (k && (k.surulu || k.ekin || k.fiskiye)) return null;
  if ((d.binalar?.length || d.yapilar) && binaAltiVeyaOnuMu(d, x, z)) return null;   // kapı önü de (hayvan yeri)
  // 🪨 Çok büyük engelin altı: eski kayıttan kalan ot görünmez, ekip temizlemez, sayılmaz (engel kalkınca yine ot).
  if (devEngelVarMi(d, x, z)) return null;
  // 🎯 Sabit yerin dibinde (Tüccar'ın tezgâhı…) yabani ve ot YOK (`yerDibiMi`): dağılım (`yabaniTur`) aynı kalır, orada
  // durmaz, çizilmez, hedef olmaz; eski kayıtta çıkmış ot da.
  if (yerDibiMi(x, z)) return null;
  if (d.ot[a] !== undefined) return "ot";
  const t = yabaniTur(x, z);
  return t && !temizMi(d, a) ? t : null;
}
/** Bu karede hâlâ yabani bir şey var mı (temizlenmemiş; karede sürülü toprak, ekin ya da fıskiye yok). */
export const yabaniVarMi = (d: CiftlikDurum, x: number, z: number): boolean => yabaniSimdi(d, x, z) !== null;
/**
 * 🧍 İŞ ALANI: çocuğun iş yaptığı kare (tarla karesi, yabani, çok büyük engel, meyve ve kovan yuvası). Pıtırcık burada
 * durmaz, üstünden geçmez (kullanıcı, 15 Aralık 2026: *"sulamak istiyorum ama Pıtırcığa dokunuyorum"*); sahne ve bekçi
 * bunu çağırır (`kisiDurusKaresi`, `_ciftlikHedefSec.ts`).
 */
export function isAlaniMi(d: CiftlikDurum, x: number, z: number): boolean {
  const k = d.kareler[araziAnahtari(x, z)];
  if (k && (k.surulu || k.ekin || k.fiskiye)) return true;
  if (yabaniSimdi(d, x, z) !== null || devEngelVarMi(d, x, z)) return true;
  return MEYVE_SLOTLARI.some((s) => s.x === x && s.z === z) || KOVAN_SLOTLARI.some((s) => s.x === x && s.z === z);
}
/** Karedeki (şu an duran) yabaninin istediği alet ve kademesi; aletsizse ya da boşsa null. */
export function araziGereken(d: CiftlikDurum, x: number, z: number): { alet: "balta" | "kazma"; kademe: 2 | 3 | 4 } | null {
  const t = yabaniSimdi(d, x, z);
  return t ? yabaniGereken(t, yabaniBoy(x, z)) : null;
}
/**
 * Neden temizlenemez: yok · balta yetmez · kazma yetmez (null = temizlenir). Hangi kademenin gerektiği
 * `araziGereken`de (küçük bakır, büyük gümüş, dev altın).
 */
export function araziEngel(d: CiftlikDurum, x: number, z: number): null | "yok" | "balta" | "kazma" {
  const t = yabaniSimdi(d, x, z);
  if (!t) return "yok";
  const g = yabaniGereken(t, yabaniBoy(x, z));
  if (g?.alet === "balta" && d.aletler.balta < g.kademe) return "balta";
  if (g?.alet === "kazma" && d.magara.kazma < g.kademe) return "kazma";
  return null;
}
export interface AraziSonucu { tur: YabaniTur; odun: number; tas: number; saman: number; yeniden: boolean }
/** Temizlenen karenin kaydı (`yeniden`: sonradan çıkan ot). Sayaç: ilk yabaniler `arazi`, yeniden çıkan ot `ot`. */
function temizYaz(d: CiftlikDurum, a: string): boolean {
  const yeniden = d.ot[a] !== undefined;
  if (yeniden) delete d.ot[a];
  else d.arazi.push(a);
  d.temizGun[a] = d.gun;
  // ⚠️ Yeniden çıkan ot `arazi` sayacını ARTIRMAZ: yoksa "N yabani şey temizle" görevi sonsuz ottan beslenirdi.
  if (yeniden) d.sayac.ot = (d.sayac.ot ?? 0) + 1;
  else d.sayac.arazi = (d.sayac.arazi ?? 0) + 1;
  return yeniden;
}
/**
 * 🪓 VURUŞ (kullanıcı, 22 Kasım 2026: *"odunlar, taşlar çok yavaş kırılsın"*): ağaç kesmedeki gibi her yabani birkaç
 * vuruşta gider. Sayı GEREKEN aletin ilk kademesinde `YABANI_VURUS`; her üst kademe gücü yarım artırır (bakır balta ile
 * çalı 3 → 2). Çalı ve kütük baltaya, taş ve kaya kazmaya bakar; ot hep 1. Vuruşlar o günün sayacında
 * (`d.kaynak.vurus`, gün dönünce sıfırlanır: ağaç ve kütükle aynı).
 */
// 🪓 Kullanıcı (24 Kasım 2026): "çiftlikteki taş, odun… hepsi" 2-3 kat daha çok vuruş (önce ot 1, çalı 3, taş 4, kütük 6, kaya 8).
export const YABANI_VURUS: Record<YabaniTur, number> = { ot: 2, cali: 8, tas: 10, kutuk: 15, kaya: 20 };
/** 📏 Boy (tur 61): taban `YABANI_VURUS × BOY_VURUS_KAT[boy]`, gereken kademe boyunkidir (dev kütük altın baltada 12). */
export function yabaniVurusu(d: CiftlikDurum, tur: YabaniTur, boy: YabaniBoy = 0): number {
  if (tur === "ot") return YABANI_VURUS.ot;
  const kademe = tur === "cali" || tur === "kutuk" ? d.aletler.balta : d.magara.kazma;
  const gereken = YABANI[tur].alet ? BOY_KADEME[boy] : 1;
  const taban = YABANI_VURUS[tur] * (YABANI[tur].alet ? BOY_VURUS_KAT[boy] : 1);
  return Math.max(1, Math.ceil(taban / (1 + 0.5 * Math.max(0, kademe - gereken)) - 1e-9));
}
const vurusAnahtari = (x: number, z: number) => `y${x},${z}`;
const vurusGunu = (d: CiftlikDurum) => { const k = d.kaynak; if (k.kGun !== d.gun) { k.kGun = d.gun; k.kesilen = []; k.vurus = {}; } };
/** Bu yabaniye bugün inen vuruş (0 = ilk vuruş: oyun enerjiyi o zaman harcar). */
export const yabaniInenVurus = (d: CiftlikDurum, x: number, z: number) => (d.kaynak.kGun === d.gun ? d.kaynak.vurus[vurusAnahtari(x, z)] ?? 0 : 0);
/** Yabaniye BİR vuruş: son vuruşta temizlenir (`araziTemizle`). Temizlenemiyorsa (yok, alet) null. */
export function araziVur(d: CiftlikDurum, x: number, z: number): { bitti: boolean; kalan: number; sonuc: AraziSonucu | null } | null {
  if (araziEngel(d, x, z)) return null;
  vurusGunu(d);
  const a = vurusAnahtari(x, z), once = d.kaynak.vurus[a] ?? 0, gerek = yabaniVurusu(d, yabaniSimdi(d, x, z)!, yabaniBoy(x, z));
  if (once + 1 < gerek) { d.kaynak.vurus[a] = once + 1; return { bitti: false, kalan: gerek - once - 1, sonuc: null }; }
  delete d.kaynak.vurus[a];
  return { bitti: true, kalan: 0, sonuc: araziTemizle(d, x, z) };
}
/** Karedeki yabani şeyi temizle (enerjiyi OYUN harcar; ot enerji istemez: `enerjiIsterMi`). */
export function araziTemizle(d: CiftlikDurum, x: number, z: number): AraziSonucu | null {
  if (araziEngel(d, x, z)) return null;
  const tur = yabaniSimdi(d, x, z)!, t = yabaniVerim(tur, tur === "ot" ? 0 : yabaniBoy(x, z));
  const yeniden = temizYaz(d, araziAnahtari(x, z));
  d.kaynak.odun += t.odun; d.kaynak.tas += t.tas;
  if (t.odun) d.sayac["kaynak:odun"] = (d.sayac["kaynak:odun"] ?? 0) + t.odun;
  if (t.tas) d.sayac["kaynak:tas"] = (d.sayac["kaynak:tas"] ?? 0) + t.tas;
  const saman = YABANI[tur].saman ?? 0;
  if (saman) sepeteEkle(d, "saman", saman);
  return { tur, odun: t.odun, tas: t.tas, saman, yeniden };
}
/** Bölgede kalan yabani kare sayısı. */
export function kalanYabani(d: CiftlikDurum): number {
  let n = 0;
  for (const k of bolgeKareleri()) if (yabaniSimdi(d, k.x, k.z)) n++;
  return n;
}

// ---- 🪚 araziyi PARAYLA temizletmek ----------------------------------------------------------
/*
 * Kullanıcı (12 Kasım 2026): *"neden ekilecek alanların etrafı full odun, taş dolu? Parayla falan çiftliği
 * büyütebileyim."* Elle temizlemek tek yol olmasın: Marangoz'un ekibi çocuğun durduğu yere EN YAKIN
 * `USTA_KARE_SAYISI` yabani kareyi temizler (ot dahil; balta/kazma kademesi ve enerji istemez). Bedel tür başına;
 * odun ve taş ekibin emeğine sayılır, çocuğa gelmez.
 */
export const USTA_KARE_SAYISI = 12;
/** Kare başına bedel (küçük kütük/kaya; büyük ve devi `ARAZI_USTA_BOY_FIYAT`). */
export const ARAZI_USTA_FIYAT: Record<YabaniTur, number> = { ot: 25, cali: 25, tas: 25, kutuk: 60, kaya: 60 };
/**
 * 📏 Kütük ve kayanın BOYUNA göre kare bedeli (kullanıcı, 24 Kasım 2026: *"Fiyatlarını artırabilirsin"*): küçük 60 ·
 * büyük 120 · dev 200. 🪨 Çok büyük engeller ekibin işi değil: ayrı, kendi bedeliyle (`DEV_ENGEL_TUR`, Çiftçi).
 */
export const ARAZI_USTA_BOY_FIYAT = [60, 120, 200] as const;
/** Ekibin bu karedeki yabani için aldığı bedel (tür ve boy). */
export function ustaKareFiyati(tur: YabaniTur, x: number, z: number): number {
  return tur === "kutuk" || tur === "kaya" ? ARAZI_USTA_BOY_FIYAT[yabaniBoy(x, z)] : ARAZI_USTA_FIYAT[tur];
}
/** (x, z)'ye en yakın `USTA_KARE_SAYISI` yabani kare (uzaklık, sonra z, sonra x; tarama — sabit sıra). */
export function ustaKareleri(d: CiftlikDurum, x: number, z: number): Array<{ x: number; z: number; tur: YabaniTur }> {
  const out: Array<{ x: number; z: number; tur: YabaniTur; m: number }> = [];
  for (const k of bolgeKareleri()) {
    const t = yabaniSimdi(d, k.x, k.z);
    if (t) out.push({ x: k.x, z: k.z, tur: t, m: (k.x + 0.5 - x) ** 2 + (k.z + 0.5 - z) ** 2 });
  }
  out.sort((a, b) => a.m - b.m || a.z - b.z || a.x - b.x);
  return out.slice(0, USTA_KARE_SAYISI).map(({ x: kx, z: kz, tur }) => ({ x: kx, z: kz, tur }));
}
export const araziUstaFiyat = (d: CiftlikDurum, x: number, z: number): number => ustaKareleri(d, x, z).reduce((t, k) => t + ustaKareFiyati(k.tur, k.x, k.z), 0);
export function araziUstaEngel(d: CiftlikDurum, x: number, z: number): null | "bitti" | "para" {
  if (!ustaKareleri(d, x, z).length) return "bitti";
  return d.altin >= araziUstaFiyat(d, x, z) ? null : "para";
}
/** (x, z)'nin çevresindeki en yakın yabanileri parayla temizlet. Temizlenen kare sayısını döndürür. */
export function araziUstaTemizle(d: CiftlikDurum, x: number, z: number): number {
  if (araziUstaEngel(d, x, z)) return 0;
  const kareler = ustaKareleri(d, x, z);
  d.altin -= kareler.reduce((t, k) => t + ustaKareFiyati(k.tur, k.x, k.z), 0);
  for (const k of kareler) temizYaz(d, araziAnahtari(k.x, k.z));
  d.sayac.araziUsta = (d.sayac.araziUsta ?? 0) + 1;
  return kareler.length;
}

// ---- 🌱 ot yeniden çıkar ----------------------------------------------------------------------
/*
 * Yeniden doğan TEK şey ot (kullanıcı). Gece, bölgenin BOŞ karesinde (yabani yok; sürülmemiş, ekinsiz, fıskiyesiz;
 * ilk çapa yeri değil) en az `OT_BEKLEME_GUN` gündür boşsa küçük olasılıkla ot çıkar; aynı anda otlu kare sayısı
 * bölgenin `OT_AZAMI_ORAN`'ını geçmez. Sürülü kare çimene DÖNMEZ ve oraya ot çıkmaz (emek kaybı ceza sayılır).
 * "Ne zamandan beri boş": yalnız SON `OT_BEKLEME_GUN` günde temizlenen karelerin günü tutulur (`d.temizGun`,
 * süresi dolan silinir); damgası olmayan kare oyunun başından beri boş sayılır (kayıt şişmez).
 */
export const OT_BEKLEME_GUN = 10;
export const OT_AZAMI_ORAN = 0.1;
/** Uygun bir karede bir gecede ot çıkma olasılığı — TAHMİN. */
export const OT_GECE_OLASILIK = 0.004;
/** Gece işlevi (`gunuBitir` gün ilerledikten SONRA çağırır; bekçi de aynısını çağırır). Yeni otların anahtarları. */
export function otGece(d: CiftlikDurum, rng: () => number): string[] {
  for (const [a, g] of Object.entries(d.temizGun)) if (d.gun - g >= OT_BEKLEME_GUN) delete d.temizGun[a];
  const kareler = bolgeKareleri();
  const tavan = Math.floor(kareler.length * OT_AZAMI_ORAN);
  // Tavan YALNIZ sonradan çıkan otları sayar (baştaki ot öbekleri sayılsa, çocuk onları temizleyene dek hiç ot çıkmazdı).
  // Sabit yerin dibinde kalmış eski ot görünmez, hedef olmaz (`yerDibiMi`): tavana da sayılmaz.
  let otlu = 0;
  for (const a of Object.keys(d.ot)) { const [x, z] = a.split(",").map(Number); if (!yerDibiMi(x, z)) otlu++; }
  const aday: string[] = [];
  for (const { x, z } of kareler) {
    if (yabaniSimdi(d, x, z) || ilkTarlaYeriMi(x, z) || yerDibiMi(x, z)) continue;
    const a = araziAnahtari(x, z);
    if (d.kareler[a] || d.gun - (d.temizGun[a] ?? 0) < OT_BEKLEME_GUN) continue;
    aday.push(a);
  }
  const yeni: string[] = [];
  for (const a of aday) {
    if (otlu >= tavan) break;
    // Binanın örttüğü kare aday sayılır (rastgele dizi kaymasın); oradaki eski ot korunur (üstüne yazılıp silinmesin).
    // 🪨 Çok büyük engelin karesi de aday (dizi kaymasın) ama oraya ot yazılmaz.
    if (rng() < OT_GECE_OLASILIK) { otlu++; if (d.ot[a] === undefined && !devEngelVarMi(d, ...(a.split(",").map(Number) as [number, number]))) { d.ot[a] = d.gun; yeni.push(a); } }
  }
  return yeni;
}

// ---- 🏡 evin önü --------------------------------------------------------------------------------
let EVE_YAKIN: ReadonlyArray<{ x: number; z: number }> | null = null;
/**
 * Bölge kareleri, ilk çapa yerinin ortasına (evin önü) uzaklık sırasıyla (sabit sıra: uzaklık, z, x). Botlar, deneme
 * senaryoları ve bekçiler "eve en yakın tarla" için bunu kullanır (kopya sıralama yazma). DEĞİŞTİRME.
 */
export function eveYakinKareler(): ReadonlyArray<{ x: number; z: number }> {
  if (!EVE_YAKIN) {
    const cx = ILK_TARLA_YERI.x + 1.5, cz = ILK_TARLA_YERI.z + 1.5;
    const m = (k: { x: number; z: number }) => (k.x + 0.5 - cx) ** 2 + (k.z + 0.5 - cz) ** 2;
    EVE_YAKIN = [...bolgeKareleri()].sort((a, b) => m(a) - m(b) || a.z - b.z || a.x - b.x);
  }
  return EVE_YAKIN;
}
/** Deneme ve bekçi için: karedeki yabaniyi ödülsüz, sayaçsız kaldırır (alet ve enerji bakmaz). */
export function yabaniKaldir(d: CiftlikDurum, x: number, z: number) {
  const a = araziAnahtari(x, z);
  delete d.ot[a];
  if (yabaniTur(x, z) && !temizMi(d, a)) d.arazi.push(a);
}

// ---- 🏗️ bina kendi yerini temizler (24 Kasım 2026) ----------------------------------------------
/*
 * Kullanıcı (24 Kasım 2026): *"çalının üzerine koymayı kabul ediyor. Çalının üzerine koyunca da çit çalıların üzerine
 * olmuyor, daha küçük bir alan olmuş oluyor o toprak alanı."* · at ahırı küçük kütüklerin üstüne kurulunca da aynısı.
 * Önce bina yabaniyi ÖRTÜYORDU (silmeden); şimdi bina KURULMAYA BAŞLAYINCA (ve taşınınca, büyümeye başlayınca) kendi
 * alanındaki (bina, kapı önü şeridi, bahçe çiti, giriş aralığı) yabaniyi TEMİZLER: kayda yazılır (`d.arazi`, yeniden çıkan
 * ot `d.ot`'tan silinir), bina taşınınca eski yer temiz kalır. Ödül YOK (odun, taş, sayaç, XP): taşımak bedava, kaynak
 * fabrikası olmasın. Yalnız ilk aletlerle temizlenen şeyler: ot, çalı, taş ve KÜÇÜK kütük/kaya (bakır).
 * BÜYÜK ve DEV kütük/kaya (gümüş, altın alet) için KARAR: gölge yine YEŞİL (çocuk için tek kural: "bina her küçük şeyi
 * kaldırır, kırmızı yalnız gerçek engel"), ama onları bina temizlemez, eskisi gibi yalnız ÖRTER (`yabaniSimdi` bahçede
 * null; çit ve bahçe yine tam). Bina taşınınca yerinde görünürler. Neden: onları kırmak oyunun alet basamağı (gümüş,
 * altın balta/kazma) ve Marangoz'un paralı işi; bina bedavaya kırsa (taşımak bedava) o basamak boşa düşerdi. Kırmızı
 * yapmak da olurdu ama çocuk bahçede göremediği bir şey yüzünden "neden olmuyor" diye takılırdı; uygun yer de azalırdı.
 * Çok büyük engeller (`_ciftlikDevEngel.ts`) zaten engel (🪨, kırmızı).
 */
/** Bina örtse de karede DURAN yabani (temizlenmemiş ilk yabani ya da yeniden çıkan ot; tarla ve çok büyük engel null). */
// ⚠️ Eksik durumla da çalışır (deneme ve bekçilerin yarım durumları): alan yoksa boş sayılır.
export function yabaniDuran(d: CiftlikDurum, x: number, z: number): YabaniTur | null {
  const a = araziAnahtari(x, z), k = d.kareler?.[a];
  if (k && (k.surulu || k.ekin || k.fiskiye)) return null;
  if (devEngelVarMi(d, x, z)) return null;
  if (d.ot?.[a] !== undefined) return "ot";
  const t = yabaniTur(x, z);
  return t && !(d.arazi && temizMi(d, a)) ? t : null;
}
/** Bina bu yabaniyi kendisi temizler mi: ot, çalı, taş, küçük kütük ve kaya evet; büyük ve dev kütük/kaya hayır. */
export const binaTemizlerMi = (tur: YabaniTur, x: number, z: number): boolean => !YABANI[tur].alet || yabaniBoy(x, z) === 0;
/** Binanın temizleyeceği yabani (gölge bunları soluk işaretler). */
export function binaninTemizleyecegi(d: CiftlikDurum, x: number, z: number): YabaniTur | null {
  const t = yabaniDuran(d, x, z);
  return t && binaTemizlerMi(t, x, z) ? t : null;
}
/** Verilen karelerdeki (binanın alanı) küçük yabaniyi ödülsüz, sayaçsız temizler. Temizlenen kare sayısı. */
export function binaYeriniTemizle(d: CiftlikDurum, kareler: ReadonlyArray<{ x: number; z: number }>): number {
  let n = 0;
  for (const k of kareler) {
    if (!d.arazi || !d.ot || !haritadaMi(k.x, k.z) || !binaninTemizleyecegi(d, k.x, k.z)) continue;
    yabaniKaldir(d, k.x, k.z);
    n++;
  }
  return n;
}

// ---- 🪨 çok büyük engel: eski kayıtta bir kez karar --------------------------------------------
/**
 * 🪨 Kararı olmayan çok büyük engellere (alanı olmayan ESKİ kayıt; `kayitTamamla` en sonda çağırır) bir kez karar verir;
 * karar `d.devEngel`e yazılır, kalıcıdır. Engel ÇIKMAZ ("yok") eğer:
 *  · bir karesi bölge dışında, tarla (`d.kareler`'de herhangi bir girdi), binanın altı/kapı önü, bir binanın bahçesi (ve
 *    çevresindeki bir kare) ya da yabanisiz yürünmez (çit, ev, yapı); ya da
 *  · bir yerin YOLUNU KESİYORSA: engel eklenince, ondan önce başlangıçtan yürünerek varılan (engelin kendisi dışında)
 *    bir kare artık varılamıyorsa — hem bugünkü yabaniyle (muafiyet dahil) hem bütün yabani temizlenmiş hâlde (sonradan
 *    cep kalmasın). Böylece muafiyet (`yabaniMuafHaritasi`) engelin içinden yol açmak zorunda kalmaz.
 * Yoksa "var". Liste sırasıyla; önce karar verilen engel sonrakinin hesabına girer. Karar verilen sayısı döner.
 */
export function devEngelKarar(d: CiftlikDurum): number {
  const eksik = DEV_ENGELLER.filter((e) => !d.devEngel?.[e.id]);
  if (!eksik.length) return 0;
  d.devEngel = { ...(d.devEngel ?? {}) };
  const acik = durumEngeli(d), h = ilkHarita();
  const say = (u: Uint8Array) => u.reduce((n, v) => n + v, 0);
  for (const e of eksik) {
    const kareler = devEngelKareleri(e);
    const bahce = (d.binalar ?? []).some((b) => {
      const a = binaBahceAlani(b.tur, b.x, b.z, b.kademe ?? 1, b.yon ?? 0);
      return kareler.some((k) => k.x >= a.x0 - 1 && k.x < a.x1 + 1 && k.z >= a.z0 - 1 && k.z < a.z1 + 1);
    });
    const dolu = bahce || kareler.some((k) => !serbestBolgedeMi(k.x, k.z) || d.kareler[araziAnahtari(k.x, k.z)] !== undefined
      || binaAltiVeyaOnuMu(d, k.x, k.z) || !yurunurMu(h, acik, k.x, k.z));
    let kes = false;
    if (!dolu) {
      const muaf = yabaniMuafHaritasi(d), taban = tabanMaske(d);
      const simdi = new Uint8Array(W * D), bos = new Uint8Array(W * D);
      for (let i = 0; i < simdi.length; i++) simdi[i] = taban[i] && !muaf[i] ? 1 : 0;
      for (const o of aktifDevEngeller(d)) for (const k of devEngelKareleri(o)) bos[kix(k.x, k.z)] = 1;
      for (const m of [simdi, bos]) {
        const once = ulasilan({ ...acik, yabani: m }, h), ek = m.slice();
        for (const k of kareler) ek[kix(k.x, k.z)] = 1;
        const engelde = kareler.filter((k) => once[kix(k.x, k.z)]).length;
        if (say(ulasilan({ ...acik, yabani: ek }, h)) !== say(once) - engelde) { kes = true; break; }
      }
    }
    d.devEngel[e.id] = dolu || kes ? "yok" : "var";
    // Çıkan engelin altında eski kayıttan kalan ot silinir (kayıt temiz kalsın).
    if (!dolu && !kes) for (const k of kareler) delete d.ot[araziAnahtari(k.x, k.z)];
  }
  return eksik.length;
}
