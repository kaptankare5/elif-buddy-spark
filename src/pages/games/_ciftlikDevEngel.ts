// 🪨 Kelime Çiftliği — ÇOK BÜYÜK ENGELLER (kocaman kaya, devrilmiş koca ağaç, dev ağaç kökü). Saf modül (React/three yok).
//
// Kullanıcı (24 Kasım 2026): *"Büyük ve dev kütük/kaya kazmayla, baltayla kırılabilsin (bugünkü gibi). Ama ÇOK BÜYÜK
// taş, odun, ağaç kökü falan ekleyebilirsin; onları Çiftçi (inşaatçı) halleder. Fiyatlarını artırabilirsin."*
// Kullanıcı (24 Kasım 2026, ikinci tur): *"Direkt satın alıp tıt tıt diye olumlu ses çıkması hoş değil. ... o taş için
// 3-4 gün uğraşsın; o günler geçerken inşaat sesi gelsin ... orada bir çalışan olduğu anlaşılsın. Bir de inşaat işlerine
// İNŞAATÇI baksın."*
//  · Birkaç kare kaplarlar (2×2, 3×2, 4×1…). Aletle KIRILMAZLAR: vurunca kısa uyarı "Marangoz'a git".
//  · 👷 Marangoz'dan (eski Çiftçi'nin yerinde duran usta; `KISILER.ciftci`) parayla kaldırtılır ama ANINDA DEĞİL: bedel
//    şimdi düşer, İŞ başlar (`devEngelIsBaslat`). Usta her gün gündüz engelin yanında çalışır (kaya: balyoz; gövde ve
//    kök: balta), engel her gün biraz ufalır (`devEngelKutulari` ilerlemeyle), `DEV_ENGEL_TUR[tur].gun` iş günü sonra
//    SABAH kalkmış olur; ödül (bol odun/taş) o sabah gelir (`devEngelIsBitir`). İş sürerken engel YÜRÜNMEZ.
//  · 🧱 TEK USTA, İŞLER SIRAYA GİRER: bina yapımı (`_ciftlikBina.ts` `yapim`) önce gelir; bina yapılırken engel işi
//    bekler (o gün sayılmaz). Engel işleri sırayla yapılır (önce başlatılan önce). Bekleyen işin bitiş günü her
//    beklenen gün bir ileri kayar (`devEngelGunBitti`).
//  · YÜRÜNMEZLER (`_ciftlikArazi.ts` `tabanMaske` → `yabaniEngelMaskesi`).
//  · YABANİ DEĞİLLER: yabani dağılımı (tohumlu rastgele dizi, `yabaniHaritasi`) DEĞİŞMEDİ; yerleri AYRI, SABİT bir
//    listede (`DEV_ENGELLER`, el ile seçildi: güney çayırının kenarları ve uzak köşeleri, o anda yabanisi olmayan
//    bölge kareleri, önemli yerlerin ve yolların dışında; tek tek ve hepsi birlikte hiçbir yerin yolunu kesmez —
//    `ciftlikDevEngel.test.ts`).
//  · KAYIT: `d.devEngel` (engel kimliği → "var" | "isleniyor" | "kalkti" | "yok") ve `d.devEngelIs` (işlenen engel →
//    `{ bitisGun }`; bina yapımındaki `yapim.bitisGun` gibi: o günün sabahı biter; anahtar sırası iş sırasıdır). Yeni
//    oyunda hepsi "var", iş yok. Alanı olmayan ESKİ kayıtta ilk açılışta BİR KEZ karar verilir (`devEngelKarar`,
//    `_ciftlikArazi.ts`): karelerinde tarla, bina, bahçe varsa ya da bir yerin yolunu kesecekse o engel "yok" (o kayıtta
//    hiç çıkmaz); karar kalıcıdır. `devEngelIs` alanı olmayan kayıtta iş yoktur; bitiş günü olmayan "isleniyor" baştan sayılır.
// ⚠️ Yalnız `_ciftlikHarita`'dan içe aktarır (Bina ve Arazi bunu kullanır; döngü olmasın). Mantık'tan YALNIZ TİP.
import { W, D, haritadaMi, kix, yakinYurunurKare } from "./_ciftlikHarita";
import type { CiftlikDurum } from "./_ciftlikMantik";

export type DevEngelTur = "kaya" | "govde" | "kok";
/** "isleniyor": Marangoz üstünde çalışıyor ya da iş sırada (`d.devEngelIs`); engel hâlâ durur, yürünmez. */
export type DevEngelDurum = "var" | "isleniyor" | "kalkti" | "yok";
/** Ustanın engelde kullandığı alet: kaya balyozla kırılır; gövde ve kök baltayla (arada testere) kesilir. */
export type DevEngelAlet = "balyoz" | "balta";
export interface DevEngelTanim { ikon: string; ad: string; adEn: string; fiyat: number; odun: number; tas: number; gun: number; alet: DevEngelAlet }
/**
 * Tür başına Marangoz bedeli (altın), iş günü ve bitince gelen odun/taş. PAHALI (küçük kütük/kaya ustası kare başına 60;
 * dev kütük/kaya 200): birkaç gün çalışıp biriktirilecek kadar. Ödül ≈ 8-10 dev kütük kadar. TAHMİN; denge botla ölçülür.
 * İş günü (kullanıcı: "3-4 gün"): kaya 4, gövde 3, kök 3.
 */
export const DEV_ENGEL_TUR: Record<DevEngelTur, DevEngelTanim> = {
  kaya: { ikon: "🪨", ad: "Kocaman kaya", adEn: "Huge boulder", fiyat: 500, odun: 0, tas: 40, gun: 4, alet: "balyoz" },
  govde: { ikon: "🪵", ad: "Devrilmiş koca ağaç", adEn: "Fallen giant tree", fiyat: 450, odun: 30, tas: 0, gun: 3, alet: "balta" },
  kok: { ikon: "🌳", ad: "Dev ağaç kökü", adEn: "Giant tree stump", fiyat: 350, odun: 25, tas: 0, gun: 3, alet: "balta" },
};
export interface DevEngel { id: string; tur: DevEngelTur; x: number; z: number; en: number; boy: number }
/**
 * 📍 SABİT YERLER (sol üst köşe, en × boy kare). El ile seçildi (24 Kasım 2026): her karesi serbest bölgede, ilk
 * yabani haritasında BOŞ çimen, önemli yer değil, ilk çapa yerinden ve eski ağıldan uzak; güney çayırının kenarları,
 * güney ucu, gölcüğün batısındaki dar yerler ve batı gölcüğünün doğusu. Seçim ölçüsü: binaların (her tür, her yön) kurulabildiği yerlerden
 * EN AZINI kapatsın (dört yön birlikte: kümes ve ağıl yerlerinin %1'den azı, ahırın hiçbiri, at ahırının ≈ %10'u;
 * `ciftlikDevEngel.test.ts`). ⚠️ SIRA ve KİMLİKLER DEĞİŞMEZ (eski kayıtlar kimliğe bağlı);
 * yeni engel listenin SONUNA, yeni kimlikle eklenir.
 */
export const DEV_ENGELLER: ReadonlyArray<DevEngel> = [
  { id: "kaya1", tur: "kaya", x: 3, z: 40, en: 3, boy: 2 },
  { id: "kaya2", tur: "kaya", x: 24, z: 57, en: 2, boy: 3 },
  { id: "kaya3", tur: "kaya", x: 32, z: 53, en: 3, boy: 2 },
  { id: "govde1", tur: "govde", x: 14, z: 59, en: 4, boy: 1 },
  { id: "govde2", tur: "govde", x: 21, z: 51, en: 4, boy: 1 },
  { id: "govde3", tur: "govde", x: 32, z: 35, en: 3, boy: 1 },
  { id: "kok1", tur: "kok", x: 4, z: 45, en: 2, boy: 2 },
  { id: "kok2", tur: "kok", x: 15, z: 42, en: 2, boy: 2 },
  { id: "kok3", tur: "kok", x: 34, z: 47, en: 2, boy: 2 },
];
export const devEngelBul = (id: string) => DEV_ENGELLER.find((e) => e.id === id) ?? null;
/** Engelin kareleri (z, sonra x). */
export function devEngelKareleri(e: DevEngel): Array<{ x: number; z: number }> {
  const out: Array<{ x: number; z: number }> = [];
  for (let z = e.z; z < e.z + e.boy; z++) for (let x = e.x; x < e.x + e.en; x++) out.push({ x, z });
  return out;
}
let IZGARA: Int16Array | null = null;
/** Karenin (sabit listedeki) engelinin sırası; yoksa −1. Durum bakmaz. */
export function devEngelSirasi(x: number, z: number): number {
  if (!haritadaMi(x, z)) return -1;
  if (!IZGARA) {
    IZGARA = new Int16Array(W * D).fill(-1);
    DEV_ENGELLER.forEach((e, i) => { for (const k of devEngelKareleri(e)) if (haritadaMi(k.x, k.z)) IZGARA![kix(k.x, k.z)] = i; });
  }
  return IZGARA[kix(x, z)];
}
/** Kayıttaki durum (karar verilmemişse undefined). */
export const devEngelDurumu = (d: CiftlikDurum, id: string): DevEngelDurum | undefined => d.devEngel?.[id];
/** Engel ŞU AN duruyor mu (karar "var" ya da üstünde iş sürüyor; kararsız ya da kaldırılmış/iptal: hayır). */
export const devEngelAktifMi = (d: CiftlikDurum, id: string) => { const s = devEngelDurumu(d, id); return s === "var" || s === "isleniyor"; };
/** Engelin üstünde Marangoz'un işi var mı (sürüyor ya da sırada). */
export const devEngelIslenirMi = (d: CiftlikDurum, id: string) => devEngelDurumu(d, id) === "isleniyor" && !!d.devEngelIs?.[id];
/** Bu karede ŞU AN duran çok büyük engel (yoksa null). */
export function devEngelKaresi(d: CiftlikDurum, x: number, z: number): DevEngel | null {
  const i = devEngelSirasi(x, z);
  if (i < 0) return null;
  const e = DEV_ENGELLER[i];
  return devEngelAktifMi(d, e.id) ? e : null;
}
export const devEngelVarMi = (d: CiftlikDurum, x: number, z: number) => devEngelKaresi(d, x, z) !== null;
/** Duran engeller (liste sırasıyla). */
export const aktifDevEngeller = (d: CiftlikDurum) => DEV_ENGELLER.filter((e) => devEngelAktifMi(d, e.id));
/** Engelin ortası (dünya). */
export const devEngelOrtasi = (e: DevEngel) => ({ x: e.x + e.en / 2, z: e.z + e.boy / 2 });
/** Yeni oyunun kaydı: hepsi duruyor. */
export const yeniDevEngelKaydi = (): Record<string, DevEngelDurum> => Object.fromEntries(DEV_ENGELLER.map((e) => [e.id, "var" as const]));
/** Kayıttan oku: yalnız bilinen kimlikler ve geçerli değerler (eksik olan kararsız kalır; `devEngelKarar` verir). */
export function devEngelCoz(v: unknown): Record<string, DevEngelDurum> {
  const out: Record<string, DevEngelDurum> = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return out;
  for (const e of DEV_ENGELLER) {
    const s = (v as Record<string, unknown>)[e.id];
    if (s === "var" || s === "isleniyor" || s === "kalkti" || s === "yok") out[e.id] = s;
  }
  return out;
}
/**
 * `d.devEngelIs`i kayıttan okur (`devEngel` okunduktan sonra): yalnız "isleniyor" engellerin işi kalır, anahtar sırası
 * (iş sırası) korunur. Bitiş günü bozuk ya da yoksa iş bugün baştan başlar (`gun + iş günü`).
 */
export function devEngelIsCoz(v: unknown, durum: Record<string, DevEngelDurum>, gun: number): Record<string, DevEngelIs> {
  const out: Record<string, DevEngelIs> = {};
  const ham = v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  for (const id of [...Object.keys(ham), ...DEV_ENGELLER.map((e) => e.id)]) {
    const e = devEngelBul(id);
    if (!e || out[id] || durum[id] !== "isleniyor") continue;
    const b = (ham[id] as { bitisGun?: unknown } | undefined)?.bitisGun;
    out[id] = { bitisGun: typeof b === "number" && Number.isFinite(b) ? Math.floor(b) : gun + DEV_ENGEL_TUR[e.tur].gun };
  }
  return out;
}

// ---- 🪚 Marangoz kaldırır (günlere yayılan iş) ---------------------------------------------------------------
/** İşlenen engelin kaydı: `bitisGun` sabahı biter (bina `yapim.bitisGun` gibi). */
export interface DevEngelIs { bitisGun: number }
/** Neden kaldırtılamaz: "yok" (duran engel değil) · "is" (üstünde iş zaten var) · "para" (altın yetmiyor); null = iş başlar. */
export function devEngelKaldirEngel(d: CiftlikDurum, id: string): null | "yok" | "is" | "para" {
  const e = devEngelBul(id);
  if (!e || !devEngelAktifMi(d, id)) return "yok";
  if (devEngelIslenirMi(d, id)) return "is";
  return d.altin >= DEV_ENGEL_TUR[e.tur].fiyat ? null : "para";
}
/** Binaların sırası (`_ciftlikBina.ts` `BINA_SIRASI`ın aynısı; döngü olmasın diye burada, bekçi eşitliği sınar). */
export const USTA_BINA_SIRASI = ["kumes", "ahir", "agil", "atAhiri"] as const;
/**
 * Yapımı süren ilk bina (usta önce ona bakar; sahnedeki `yapimEsitle` ile aynı sıra); yoksa null. Bina modülünü içe
 * aktarmadan (döngü olmasın) kayda bakar.
 */
const yapimdakiBina = (d: CiftlikDurum) => {
  const l = (d.binalar ?? []).filter((b) => !!b.yapim);
  return l.sort((a, b) => USTA_BINA_SIRASI.indexOf(a.tur) - USTA_BINA_SIRASI.indexOf(b.tur))[0] ?? null;
};
/**
 * 👷 Marangoz BUGÜN nerede çalışıyor: yapımı süren bina varsa orada (bina önce gelir), yoksa sıradaki ilk engel işinde
 * (önce başlatılan). Boşsa null.
 */
export function ustaninIsi(d: CiftlikDurum): { tur: "bina"; bina: string } | { tur: "engel"; id: string } | null {
  const b = yapimdakiBina(d);
  if (b) return { tur: "bina", bina: b.tur };
  const id = Object.keys(d.devEngelIs ?? {}).find((k) => devEngelIslenirMi(d, k));
  return id ? { tur: "engel", id } : null;
}
/**
 * 🪚 Marangoz Usta ŞU AN çiftlikte mi: işi (bina yapımı ya da çok büyük engel) varsa gündüz çiftlikte çalışır; gece ve iş
 * yokken köyde, atölyesinin orada (köyde yürür; tezgâhta çırağı Ali satar). `aksam`: hayvanların içeri girdiği saat
 * (`hayvanIceride`; döngü olmasın diye eşik burada da yazılı).
 */
export const MARANGOZ_AKSAM = 0.72;   // = GECE_ICERI (`_ciftlikBinaIci.ts`; bekçi eşitliği sınar)
export const marangozCiftlikteMi = (d: CiftlikDurum, aksam: number = MARANGOZ_AKSAM) => !!ustaninIsi(d) && d.saat < aksam;
/** Usta BUGÜN bu engelde mi çalışıyor (değilse iş sırada bekliyor). */
export const devEngelCalisiliyorMu = (d: CiftlikDurum, id: string) => { const u = ustaninIsi(d); return u?.tur === "engel" && u.id === id; };
/** İşin kalan günü (sabah biter). İş yoksa 0. */
export const devEngelKalan = (d: CiftlikDurum, id: string) => { const is = d.devEngelIs?.[id]; return is ? Math.max(0, is.bitisGun - d.gun) : 0; };
/**
 * İşin ilerlemesi 0..1 (çalışılmış gün / iş günü; 0 = el değmemiş). Engelin görünüşü buna göre ufalır (`devEngelKutulari`).
 * Bekleyen işin bitiş günü her gün kaydığı için ilerlemesi beklerken artmaz.
 */
export function devEngelIlerleme(d: CiftlikDurum, id: string): number {
  const e = devEngelBul(id), is = d.devEngelIs?.[id];
  if (!e || !is || !devEngelIslenirMi(d, id)) return 0;
  const g = DEV_ENGEL_TUR[e.tur].gun;
  return Math.min(g - 1, Math.max(0, g - (is.bitisGun - d.gun))) / g;
}
/**
 * 👷 İşi BAŞLATIR ("Kaldır"): bedel şimdi düşer, engel "isleniyor" olur, bitiş günü `bugün + iş günü` (usta başka işteyse iş
 * sıraya girer; bitişi beklenen gün kadar kayar: `devEngelGunBitti`). Ödül iş bitince (`devEngelIsBitir`). Engel durur,
 * yürünmez. Başladıysa iş günü, başlamadıysa null.
 */
export function devEngelIsBaslat(d: CiftlikDurum, id: string): { gun: number } | null {
  if (devEngelKaldirEngel(d, id)) return null;
  const e = devEngelBul(id)!, t = DEV_ENGEL_TUR[e.tur];
  d.altin -= t.fiyat;
  d.devEngel = { ...(d.devEngel ?? {}), [id]: "isleniyor" };
  d.devEngelIs = { ...(d.devEngelIs ?? {}), [id]: { bitisGun: d.gun + t.gun } };
  d.sayac.devEngelBasla = (d.sayac.devEngelBasla ?? 0) + 1;
  return { gun: t.gun };
}
/** Sabah biten engel işi ve ödülü (sabah gösterisi kutlar). */
export interface BitenDevEngel { id: string; odun: number; tas: number }
/**
 * 🌅 Bitiş gününe varan işleri bitirir (gün dönümünde `devEngelGunBitti` içinden; kayıt açılırken de): engel "kalkti",
 * odun/taş çocuğa gelir (kaynak sayaçlarına da yazılır), kareler boş çimen olur (ot bekleme süresi bugünden başlar).
 */
export function devEngelIsBitir(d: CiftlikDurum): BitenDevEngel[] {
  const out: BitenDevEngel[] = [];
  for (const [id, is] of Object.entries(d.devEngelIs ?? {})) {
    const e = devEngelBul(id);
    if (!e || d.gun < is.bitisGun) continue;
    const t = DEV_ENGEL_TUR[e.tur];
    d.devEngel = { ...(d.devEngel ?? {}), [id]: "kalkti" };
    const kalan = { ...d.devEngelIs };
    delete kalan[id];
    d.devEngelIs = kalan;
    d.kaynak.odun += t.odun; d.kaynak.tas += t.tas;
    if (t.odun) d.sayac["kaynak:odun"] = (d.sayac["kaynak:odun"] ?? 0) + t.odun;
    if (t.tas) d.sayac["kaynak:tas"] = (d.sayac["kaynak:tas"] ?? 0) + t.tas;
    d.sayac.devEngel = (d.sayac.devEngel ?? 0) + 1;
    for (const k of devEngelKareleri(e)) d.temizGun[`${k.x},${k.z}`] = d.gun;
    out.push({ id, odun: t.odun, tas: t.tas });
  }
  return out;
}
/**
 * 🌅 Gün dönümü (`gunuBitir`, yeni `d.gun` yazıldıktan sonra, BİNA YAPIMLARI BİTMEDEN çağrılır: dün yapımı süren bina
 * hâlâ kayıtta). Tek usta: dün bina yapımı sürdüyse BÜTÜN engel işleri bekledi; yoksa yalnız sıradaki ilk iş ilerledi,
 * ötekiler bekledi. Bekleyen işin bitişi bir gün kayar. Sonra günü gelen işler biter.
 */
export function devEngelGunBitti(d: CiftlikDurum): BitenDevEngel[] {
  const isler = { ...(d.devEngelIs ?? {}) };
  const ids = Object.keys(isler).filter((id) => devEngelIslenirMi(d, id));
  const calisan = yapimdakiBina(d) ? null : ids[0] ?? null;
  for (const id of ids) if (id !== calisan) isler[id] = { bitisGun: isler[id].bitisGun + 1 };
  d.devEngelIs = isler;
  return devEngelIsBitir(d);
}
/**
 * Ustanın engelin yanında durduğu yer (dünya) ve baktığı nokta: önce güneyi (kameraya bakan yüz: çocuk ustayı ve engeli
 * birlikte görür), sonra kuzey, batı, doğu; ilk yürünür nokta (`gecer`: dünya karesi; sahne ana bölgeyi ve bina
 * bahçelerini/çitlerini de dışarıda bırakır). Beşi de kapalıysa engele en yakın yürünür kare (`yakinYurunurKare`, `ana`
 * verilirse ana bölgeye bağlı olan); o da yoksa güney adayı.
 */
export function devEngelUstaYeri(e: DevEngel, gecer: (x: number, z: number) => boolean, ana?: Uint8Array): { x: number; z: number; bakX: number; bakZ: number } {
  const o = devEngelOrtasi(e);
  const aday: Array<[number, number]> = [
    [e.x + Math.min(1, e.en - 1) + 0.5, e.z + e.boy + 0.55], [e.x + e.en - 0.5, e.z + e.boy + 0.55],
    [e.x + 0.5, e.z - 0.55], [e.x - 0.55, e.z + e.boy - 0.5], [e.x + e.en + 0.55, e.z + e.boy - 0.5],
  ];
  const uygun = (kx: number, kz: number) => haritadaMi(kx, kz) && gecer(kx, kz) && (!ana || ana[kix(kx, kz)] === 1);
  for (const [x, z] of aday) if (uygun(Math.floor(x), Math.floor(z))) return { x, z, bakX: o.x, bakZ: o.z };
  // Engelin kendi kareleri `gecer`de zaten kapalı; arama engelin ortasından, en yakın açık kareye.
  const k = yakinYurunurKare(uygun, o.x, o.z, 8, ana);
  if (k) return { x: k.x + 0.5, z: k.z + 0.5, bakX: o.x, bakZ: o.z };
  return { x: aday[0][0], z: aday[0][1], bakX: o.x, bakZ: o.z };
}
/** Açılışta (kayıt okunurken) biten işler: kayda yazılmaz; oyun bir kez okur ve kısa kutlama gösterir. */
const ACILIS_BITEN = new WeakMap<CiftlikDurum, BitenDevEngel[]>();
/** Kayıt okunurken günü geçmiş işleri bitirir ve oyunun kutlaması için saklar (`devEngelAcilistaBiten`). */
export function devEngelAcilisBitir(d: CiftlikDurum): BitenDevEngel[] {
  const l = devEngelIsBitir(d);
  if (l.length) ACILIS_BITEN.set(d, l);
  return l;
}
/** Açılışta biten işleri BİR KEZ verir (sonra boş). */
export function devEngelAcilistaBiten(d: CiftlikDurum): BitenDevEngel[] {
  const l = ACILIS_BITEN.get(d) ?? [];
  ACILIS_BITEN.delete(d);
  return l;
}

// ---- 💬 kısa yazılar (TR / EN) ----------------------------------------------------------------
export const DEV_ENGEL_METIN = {
  /** Vurunca (aletle kırılmaz). */
  /** 🔨 Çiftlikteki boş yapı yeri (kuyu, ambar, kuluçka): köydeki Marangoz kurar (kullanıcı, 24 Kasım 2026). */
  yapiYeri: { tr: "Burayı köyde Marangoz kurar 🪚", en: "The Carpenter in the village builds here 🪚" },
  yapiYerleri: { tr: "Küçük yapılar", en: "Small buildings" },
  yapiYeriNo: { tr: "Yapı yeri", en: "Building spot" },
  ciftciyeGit: { tr: "Çok büyük! Köyde Marangoz'a git 🪚", en: "Too big! Ask the Carpenter in the village 🪚" },
  /** Vurunca, üstünde iş varken. */
  ustaCalisiyor: { tr: "Marangoz bunun üstünde çalışıyor 🔨", en: "The Carpenter is working on it 🔨" },
  /** Düğmede (İngilizcesi kayıtlı tek kelime: düğme sesi `carpenter` kaydını çalar; yeni ses üretmeden). */
  dugme: { tr: "Marangoz kaldırır", en: "Carpenter" },
  /** Marangoz penceresindeki (köy, "🔨 Çiftlik işleri") bölüm başlığı. */
  baslik: { tr: "Çok büyük engeller", en: "Huge obstacles" },
  kaldir: { tr: "Kaldır", en: "Remove" },
  /** Sabah iş bitince. */
  kaldirildi: { tr: "Marangoz kaldırdı!", en: "The Carpenter cleared it!" },
  sonVurulan: { tr: "Az önce vurduğun", en: "The one you just hit" },
  /** Basınca (iş başladı; kutlama yok, kutlama bitince). */
  basladi: (gun: number) => ({ tr: `🪚 Marangoz işe başlıyor · ${gun} gün`, en: `🪚 The Carpenter starts · ${gun} days` }),
  /** Pencerede, bekleyen işin satırında: usta başka işte. */
  sirada: (ikon: string, ad: string, adEn: string) => ({ tr: `⏳ Usta şu an ${ikon} ${ad} işinde, sonra gelir`, en: `⏳ The Carpenter is busy with the ${ikon} ${adEn}, then comes` }),
} as const;

// ---- 🎨 görünüş (kutular; sahne aynı toplu örgüye ekler) ------------------------------------------
/** Yüz yönleri: 0 +X · 1 −X · 2 üst · 3 alt · 4 +Z · 5 −Z. Köşeler engelin sol üst köşesine göre (kare birimi); y zeminden. */
export interface DevKutu { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; doku: (yon: number) => string; tam?: (yon: number) => boolean }
const sabit = (ad: string) => () => ad;
/** `eksen` boyunca iki uç `uc`, öbür yüzler `yan` dokusu. */
const uclar = (yan: string, uc: string, eksen: "x" | "z" | "y") => (yon: number) =>
  (eksen === "x" ? yon <= 1 : eksen === "y" ? yon === 2 || yon === 3 : yon >= 4) ? uc : yan;
const ucMu = (eksen: "x" | "z" | "y") => (yon: number) => (eksen === "x" ? yon <= 1 : eksen === "y" ? yon === 2 : yon >= 4);
/** x ↔ z çevir (dikey gövde): yüzler de yer değiştirir (0↔4, 1↔5). */
function cevir(k: DevKutu): DevKutu {
  const y = (yon: number) => (yon === 0 ? 4 : yon === 1 ? 5 : yon === 4 ? 0 : yon === 5 ? 1 : yon);
  const { doku, tam } = k;
  return { x0: k.z0, x1: k.z1, z0: k.x0, z1: k.x1, y0: k.y0, y1: k.y1, doku: (n) => doku(y(n)), tam: tam && ((n) => tam(y(n))) };
}
function mantar(out: DevKutu[], x: number, y: number, z: number, s = 1) {
  out.push({ x0: x, y0: y, z0: z, x1: x + 0.08 * s, y1: y + 0.14 * s, z1: z + 0.08 * s, doku: sabit("mantar_sap") });
  out.push({ x0: x - 0.07 * s, y0: y + 0.14 * s, z0: z - 0.07 * s, x1: x + 0.15 * s, y1: y + 0.22 * s, z1: z + 0.15 * s, doku: (yon) => (yon === 3 ? "mantar_sap" : "mantar_sapka") });
}
/**
 * Engelin kutuları. Hepsi engelin kendi karelerinin içinde kalır (komşu kareye taşmaz).
 *  · kaya: üç basamaklı dev kaya (≈3 blok), yanlarında yumrular, sırtında ve önünde yosun, dibinde çakıl.
 *  · govde: yere devrilmiş kalın gövde (iki ucu yıllık halka), bir ucunda dikilmiş kök tabağı, sırtında kırık dallar,
 *    yosun ve mantarlar. Dikey (1×N) gövde aynısının çevrilmişi.
 *  · kok: kesilmiş dev ağacın kalın kütüğü (tepesi halka) ve dört yana, köşelere kıvrılarak yere yayılan kökler.
 * 👷 `ilerleme` (0..1, `devEngelIlerleme`): Marangoz'un işi ilerledikçe engel GÜN GÜN ufalır (çocuk işin yürüdüğünü görür):
 *  · kaya: çöker (alçalır), önünde ve sırtında koyu çatlaklar çoğalır, yarıdan sonra tepe taşı kalkar ve gövde ikiye
 *    yarılır; dibinde kırık taş yığını büyür.
 *  · govde: serbest ucundan dilim dilim kesilir (dallar, mantarlar gider), kesilen yerde istif kütükler ve talaş.
 *  · kok: kütük alçalır, dış kökler sökülür, dibinde talaş ve yonga.
 */
export function devEngelKutulari(e: DevEngel, ilerleme = 0): DevKutu[] {
  const p = Math.max(0, Math.min(1, ilerleme));
  const tam = devEngelTamKutulari(e, p);
  return p > 0 ? isliKutular(e, tam, p) : tam;
}
/** Çatlak dokusu (koyu ıslak toprak: kaya üstünde ince koyu çizgi gibi okunur). */
const CATLAK = sabit("islak");
/** Engelin el değmemiş kutuları (`p` yalnız gövdenin kesilen ucunda kullanılır: çevirmeden önce kesilir). */
function devEngelTamKutulari(e: DevEngel, p: number): DevKutu[] {
  const out: DevKutu[] = [];
  const k = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, doku: DevKutu["doku"], tam?: DevKutu["tam"]) => out.push({ x0, y0, z0, x1, y1, z1, doku, tam });
  const E = e.en, B = e.boy;
  if (e.tur === "kaya") {
    k(0.06, 0, 0.08, E - 0.06, 1.5, B - 0.06, sabit("kaya"));
    k(0.3, 1.45, 0.24, E - 0.34, 2.35, B - 0.3, sabit("kaya"));
    k(0.62, 2.3, 0.46, E - 0.8, 2.95, B - 0.62, sabit("kaya"));
    // Yan yumrular (kare içinde: gövdeye yaslı).
    k(0.0, 0, B - 0.7, 0.62, 0.8, B - 0.02, sabit("kaya"));
    k(E - 0.55, 0, 0.02, E - 0.02, 0.95, 0.6, sabit("kaya"));
    // Yosun: sırtta, basamakta ve önde (kameraya bakan yüz).
    k(0.14, 1.5, 0.14, Math.min(E - 0.4, 1.3), 1.535, B - 0.4, sabit("yosun"));
    k(0.7, 2.95, 0.5, E - 1.1, 2.985, B - 0.9, sabit("yosun"));
    k(E * 0.45, 0.12, B - 0.06, E * 0.45 + 0.9, 0.95, B - 0.03, sabit("yosun"));
    // Dipte çakıllar.
    k(0.7, 0, B - 0.2, 0.95, 0.14, B - 0.03, sabit("tas"));
    k(E - 1.0, 0, B - 0.18, E - 0.72, 0.18, B - 0.02, sabit("tas"));
    k(E - 0.3, 0, 0.75, E - 0.03, 0.16, 1.0, sabit("tas"));
    return out;
  }
  if (e.tur === "govde") {
    const L = Math.max(E, B), dikey = B > E;
    const g: DevKutu[] = [];
    const gk = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, doku: DevKutu["doku"], tam?: DevKutu["tam"]) => g.push({ x0, y0, z0, x1, y1, z1, doku, tam });
    // Gövde: x boyunca yatık (dikeyde çevrilir), uçları halka.
    gk(0.04, 0, 0.06, L - 0.55, 1.05, 0.94, uclar("kabuk_yatik", "kutuk_halka", "x"), ucMu("x"));
    // Kök tabağı: gövdenin bir ucunda dikilmiş, topraklı kökler (kare içinde, gövdeden yüksek).
    gk(L - 0.55, 0, 0.0, L - 0.02, 1.75, 1.0, sabit("kutuk_yan"));
    gk(L - 0.5, 1.75, 0.2, L - 0.1, 2.05, 0.8, sabit("kutuk_yan"));
    // Sırtta kırık dallar (tepesi halka) ve yana uzanan kısa dal.
    gk(0.9, 1.05, 0.38, 1.12, 1.75, 0.6, uclar("kutuk_yan", "kutuk_halka", "y"), ucMu("y"));
    gk(L * 0.55, 1.05, 0.44, L * 0.55 + 0.18, 1.45, 0.62, uclar("kutuk_yan", "kutuk_halka", "y"), ucMu("y"));
    gk(1.7, 0.3, 0.9, 1.95, 0.55, 1.0, uclar("kabuk_yatik", "kutuk_halka", "z"), ucMu("z"));
    // Yosun sırtta ve yanda; mantarlar.
    gk(0.15, 1.05, 0.12, L * 0.45, 1.085, 0.7, sabit("yosun"));
    gk(L * 0.4, 0.1, 0.94, L * 0.4 + 1.0, 0.7, 0.97, sabit("yosun"));
    mantar(g, 0.35, 1.085, 0.55, 1.2);
    mantar(g, 0.62, 1.085, 0.3);
    mantar(g, L * 0.7, 0, 0.94 - 0.16, 0.9);
    // 🪚 İş ilerledikçe serbest uçtan (x = 0) kesilir: kesilen kısımdaki parçalar gider ya da kısalır, yerinde istif
    // kütükler (yanları kabuk, uçları halka) ve yerde talaş.
    const kes = p > 0 ? 0.04 + p * (L - 0.6) * 0.8 : 0;
    const kalan = kes ? g.filter((q) => q.x1 > kes + 0.05).map((q) => (q.x0 < kes ? { ...q, x0: kes } : q)) : g;
    if (kes) {
      const n = Math.max(1, Math.floor((kes - 0.12) / 0.32));
      for (let i = 0; i < n; i++) {
        const x0 = 0.08 + i * 0.32;
        kalan.push({ x0, y0: 0, z0: 0.12, x1: x0 + 0.28, y1: 0.3, z1: 0.88, doku: uclar("kabuk_yatik", "kutuk_halka", "z"), tam: ucMu("z") });
        if (i % 2 === 0 && x0 + 0.6 < kes) kalan.push({ x0: x0 + 0.16, y0: 0.3, z0: 0.2, x1: x0 + 0.44, y1: 0.58, z1: 0.8, doku: uclar("kabuk_yatik", "kutuk_halka", "z"), tam: ucMu("z") });
      }
      kalan.push({ x0: 0.05, y0: 0, z0: 0.02, x1: Math.max(0.3, kes), y1: 0.025, z1: 0.98, doku: sabit("tahta") });
    }
    for (const q of kalan) out.push(dikey ? cevir(q) : q);
    return out;
  }
  // Kök (2×2 ya da daha büyük): ortada kalın kütük, dört yana ve köşelere kıvrılan kökler.
  const cx = E / 2, cz = B / 2, r = Math.min(E, B) * 0.23;
  k(cx - r, 0, cz - r, cx + r, 1.45, cz + r, uclar("kutuk_yan", "kutuk_halka", "y"), ucMu("y"));
  // Tepede yosun ve yanından filiz.
  k(cx - r + 0.05, 1.45, cz - r + 0.05, cx, 1.48, cz + 0.05, sabit("yosun"));
  k(cx + r - 0.2, 1.45, cz - 0.1, cx + r - 0.14, 1.75, cz - 0.04, sabit("kutuk_yan"));
  k(cx + r - 0.32, 1.66, cz - 0.14, cx + r - 0.18, 1.72, cz, sabit("filiz"));
  // Ana kökler: dört yana (gövdeye yakın kalın, uca doğru alçalan iki basamak).
  const kok = (x0: number, z0: number, x1: number, z1: number, h: number) => k(Math.max(0.02, x0), 0, Math.max(0.02, z0), Math.min(E - 0.02, x1), h, Math.min(B - 0.02, z1), sabit("kutuk_yan"));
  kok(cx - r - 0.35, cz - 0.18, cx - r, cz + 0.18, 0.6); kok(0, cz - 0.12, cx - r - 0.35, cz + 0.12, 0.34);        // batı
  kok(cx + r, cz - 0.2, cx + r + 0.35, cz + 0.12, 0.56); kok(cx + r + 0.35, cz - 0.3, E, cz - 0.06, 0.3);          // doğu (kıvrık: kuzeye kayar)
  kok(cx - 0.15, cz + r, cx + 0.2, cz + r + 0.35, 0.56); kok(cx + 0.05, cz + r + 0.35, cx + 0.32, B, 0.32);          // güney (kıvrık: doğuya)
  kok(cx - 0.18, cz - r - 0.35, cx + 0.15, cz - r, 0.48); kok(cx - 0.4, 0, cx - 0.14, cz - r - 0.35, 0.22);        // kuzey (kıvrık: batıya)
  // Köşelere kıvrılan ince kökler (basamaklı).
  kok(cx - r - 0.25, cz - r - 0.25, cx - r + 0.05, cz - r + 0.05, 0.36); kok(0.1, 0.18, cx - r - 0.25, cz - r - 0.05, 0.18);
  kok(cx + r - 0.05, cz + r - 0.05, cx + r + 0.25, cz + r + 0.25, 0.36); kok(cx + r + 0.25, cz + r + 0.05, E - 0.12, B - 0.15, 0.18);
  kok(cx + r - 0.05, cz - r - 0.25, cx + r + 0.25, cz - r + 0.05, 0.32); kok(cx + r + 0.2, 0.1, E - 0.1, cz - r - 0.2, 0.16);
  kok(cx - r - 0.25, cz + r - 0.05, cx - r + 0.05, cz + r + 0.25, 0.32); kok(0.14, cz + r + 0.2, cx - r - 0.2, B - 0.08, 0.16);
  // Dibinde yosun ve mantarlar.
  k(cx - r - 0.02, 0.1, cz + r - 0.01, cx + 0.1, 0.6, cz + r + 0.02, sabit("yosun"));
  mantar(out, cx + r + 0.08, 0, cz + r + 0.1, 1.1);
  mantar(out, cx - r - 0.3, 0, cz - r + 0.3);
  return out;
}
/** İşi süren engelin kaya ve kök değişiklikleri (gövde kesimi `devEngelTamKutulari`nda). Hepsi engelin karelerinin içinde. */
function isliKutular(e: DevEngel, tam: DevKutu[], p: number): DevKutu[] {
  const E = e.en, B = e.boy, out: DevKutu[] = [];
  const k = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, doku: DevKutu["doku"], t?: DevKutu["tam"]) => out.push({ x0, y0, z0, x1, y1, z1, doku, tam: t });
  // Yerde kırık parça yığını (sabit yerler; ilerledikçe çoğalır). Önde (kameraya bakan güney kenarı).
  const yigin = (doku: string, n: number, boy: number) => {
    for (let i = 0; i < n; i++) {
      const s = boy * (0.7 + ((i * 0.29) % 1) * 0.6), x = 0.06 + ((i * 0.618) % 1) * (E - 0.12 - s), z = B - 0.04 - s * 0.9 - ((i * 0.37) % 1) * 0.3;
      k(x, 0, z, x + s, s * 0.7, z + s * 0.9, sabit(doku));
    }
  };
  if (e.tur === "kaya") {
    const s = 1 - 0.3 * p, xs = E * 0.52;
    for (const q of tam) {
      // Yarıdan sonra tepe taşı (ve üstündeki yosun) kalkar.
      if (p >= 0.5 && q.y0 >= 2.2) continue;
      const y = { y0: q.y0 * s, y1: q.y1 * s };
      // Yarıdan sonra iri gövde ikiye yarılır (aradaki aralıktan çatlak görünür).
      if (p >= 0.5 && q.doku(2) === "kaya" && q.x0 < xs - 0.1 && q.x1 > xs + 0.1 && q.y1 - q.y0 > 0.6) {
        const a = 0.05 + 0.05 * p;
        out.push({ ...q, ...y, x1: xs - a }, { ...q, ...y, x0: xs + a });
        k(xs - a, y.y0, q.z0 + 0.1, xs + a, y.y1 * 0.92, q.z1 - 0.1, CATLAK);
        continue;
      }
      out.push({ ...q, ...y });
    }
    // Çatlaklar: önde (z = B − 0.06 yüzü) zikzak, sırtta uzun çizgi; ilerledikçe çoğalır.
    const yuz = B - 0.06, h = 1.5 * s;
    const n = Math.ceil(p * 4);
    for (let i = 0; i < n; i++) {
      const x = 0.35 + ((i * 0.53 + 0.2) % 1) * (E - 0.9);
      k(x, h * 0.55, yuz - 0.01, x + 0.06, h - 0.02, yuz + 0.015, CATLAK);
      k(x - 0.14, h * 0.3, yuz - 0.01, x + 0.02, h * 0.58, yuz + 0.015, CATLAK);
      k(x - 0.2, 0.05, yuz - 0.01, x - 0.12, h * 0.33, yuz + 0.015, CATLAK);
      k(x - 0.05, h, 0.3, x + 0.02, h + 0.015, B - 0.3, CATLAK);
    }
    yigin("tas", Math.round(p * 9), 0.2);
    yigin("kaya", Math.round(p * 4), 0.28);
    return out;
  }
  if (e.tur === "govde") {
    out.push(...tam);
    return out;
  }
  // Kök: kütük alçalır, dış kökler (ortadan uzak olanlar) sökülür, mantar ve filiz gider; dipte talaş ve yonga.
  const cx = E / 2, cz = B / 2, uzak = Math.hypot(cx, cz), s = 1 - 0.4 * p;
  for (const q of tam) {
    const mx = (q.x0 + q.x1) / 2, mz = (q.z0 + q.z1) / 2;
    if (q.doku(2) === "mantar_sapka" || q.doku(2) === "mantar_sap" || q.doku(2) === "filiz") continue;
    if (Math.hypot(mx - cx, mz - cz) > uzak * (1 - 0.55 * p) && q.y0 === 0) continue;
    out.push({ ...q, y0: q.y0 * s, y1: q.y1 * s });
  }
  k(0.08, 0, 0.08, E - 0.08, 0.025, B - 0.08, sabit("tahta"));
  yigin("kutuk_yan", Math.round(p * 6), 0.16);
  return out;
}
/** Engelin tepesinin yüksekliği (el değmemiş hâli). */
export const devEngelYuksek = (e: DevEngel) => Math.max(...devEngelKutulari(e).map((q) => q.y1));
/** Hedef simgesinin yüksekliği: kaya ve kökte tepenin üstünde; gövdede gövdenin sırtında (kök tabağının değil: üstten bakan kamerada simge gövdenin üstünde görünsün). */
export const devEngelSimgeYuksek = (e: DevEngel) => (e.tur === "govde" ? 1.45 : devEngelYuksek(e) + 0.4);
