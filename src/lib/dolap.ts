// DOLAP — çocuğun Parti karakterinin (Mim ya da başörtülü Elif) kıyafeti (oyundan bağımsız kayıt + "seçimden tanım üret").
//
// Endless Mum'daki dolaptan taşındı (mantık aynı; Pro yolu yok). Kullanıcı kararları (Aralık 2026, asıl cümleler):
// · "Elif Bağ'ı da ekle ama İslam koşulları uygun şekilde."
// · "saç falan onları ayarlayabilsin ama yavaş yavaş açalım … bir elbisesi olur, 2 tane elbisesi olur, yavaş yavaş
//   elbiseleri açar. Bir de mümkün olduğunca elbiseler falan açık olmasın. Çok açık saçıklık olmasın."
// · "Elif Ba'da zaten parasız, onda sıkıntı yok" → açılan parçayı HERKES giyer; Pro kilidi, teklif penceresi yok.
//
// 🧕 DİNÎ HASSASİYET (`src/pages/games/CLAUDE.md`):
// · ELİF HER ZAMAN BAŞÖRTÜLÜ; giysisi üst + bileğe inen etek, bileğe inen uzun tunik ya da tunik + bileğe kadar bol şalvar: görünüşünde `sac` ve `baslik` HİÇ olmaz (seçimde yazılı olsa bile
//   `gorunusTanimi` almaz). Saç / saç rengi / şapka sekmesi yerine BAŞÖRTÜSÜ rengi seçilir. Elbiseler uzun kollu ve
//   bileğe inen bol eteklidir (kurucu kol ve bacağı hep giysi rengiyle çizer; `_partiKarakter.ts`).
// · MİM: yalnız KISA saç biçimleri (uzun, topuz, örgü, at kuyruğu yok), doğal saç renkleri, takke renkleri, kasket.
// · İKİSİNDE DE YOK: kulaklık (müzik), pelerin (sihir/kahraman), forma numarası, simge (haç, yıldız, ay), canlı
//   resmi, makyaj; harf ve kutsal metin hiçbir parçada süs olmaz. Sırt çantası olur. Bekçi `dolap.test.ts`.
//
// ⚠️ AÇILMA ÖLÇÜSÜ çocuğun öğrendiği harf/hece sayısıdır (`ogrenilenKart.ts`: öğrenme anı yazılmış YA DA seviye 3+). Açılan parça bir
// daha KİLİTLENMEZ: kayıt gördüğü en yüksek sayıyı tutar (yanlış cevap seviyeyi düşürse de dolap geri almaz).
// Kayıt cihazda, öğrenci başına (`elifba-dolap-v1-<kapsam>`); veritabanına gitmez. Bozuk kayıt varsayılana düşer.
//
// Görünüşü çizen `_partiKarakter.ts`'tir; bu modül yalnız VERİ üretir (three.js içe aktarmaz).
import type { PartiKarakterTanim, SacBicim } from "@/pages/games/_partiKarakter";
import { getActiveStudentScope } from "@/data/srs";
import { ogrenilenKartSayisi } from "@/lib/ogrenilenKart";
import { KIZ_RENK, MIM_RENK, oyuncuGorunumu, type OyuncuGorunum } from "@/lib/karakter";

/** Dolabın sahibi: uygulamanın tek karakter seçimi (`lib/karakter.ts`): "mim" ya da "kiz" (Elif). */
export type Karakter = OyuncuGorunum;
export type DolapTur = "kiyafet" | "basortu" | "sac" | "sacRengi" | "baslik" | "sirt";

type Metin = { tr: string; en: string };
type Baslik = NonNullable<PartiKarakterTanim["baslik"]>;
type Sirt = NonNullable<PartiKarakterTanim["sirt"]>;

export interface DolapParca {
  id: string;
  tur: DolapTur;
  /** Kimin dolabında: Elif ("kiz"), Mim ya da ikisi (sırt çantası). */
  kim: Karakter | "ikisi";
  ad: Metin;
  /** Döşemede gösterilecek renk (renk örneği). */
  ornek: number;
  sac?: SacBicim;
  sacRengi?: number;
  /** Üst (gövde + kollar), alt (Elif'te etek, Mim'de pantolon), Mim'de isteğe bağlı yelek. `tunik`: Elif'te tunik (üst) + bol şalvar (alt); `uzunTunik`: tunik bileğe iner, şalvar yok (alt = etek ucunun koyu tonu). */
  kiyafet?: { ust: number; alt: number; yelek?: number; tunik?: boolean; uzunTunik?: boolean };
  basortu?: number;
  baslik?: Baslik | null;
  sirt?: Sirt | null;
}

const hex = (s: string) => parseInt(s.replace("#", ""), 16);
/** Oyuncunun ayakkabısı (Harf Çiftliği'ndeki Mim/Elif ile aynı kahve). */
const AYAKKABI = 0x5a3a24;

/** Her karakterin dolap sekmeleri (sıra = ekrandaki sıra). Elif'te saç, saç rengi ve şapka YOK. */
export const DOLAP_TURLERI: Record<Karakter, readonly DolapTur[]> = {
  kiz: ["kiyafet", "basortu", "sirt"],
  mim: ["kiyafet", "sac", "sacRengi", "baslik", "sirt"],
};
const BUTUN_TURLER: readonly DolapTur[] = ["kiyafet", "basortu", "sac", "sacRengi", "baslik", "sirt"];

/**
 * Açılma eşikleri (öğrenilen harf/hece sayısı): ilk parça çok erken, sonra seyrekleşir. Her karakterin sırası
 * `ACILMA_SIRASI`'ndadır; i. parça i. eşikte açılır. İçerik ~200 beceri (Harfler 28, sonra harekeler, cezm, şedde, med,
 * tenvin): son eşik içeriğin yarısından azında kalır, hiçbir parça ulaşılmaz değildir (bekçi `dolap.test.ts`).
 * Tahmin; öğrenme motorunun sabitlerine bağlı değildir.
 */
export const ACILMA_ESIKLERI: readonly number[] = [1, 2, 4, 6, 9, 12, 16, 20, 25, 30, 36, 43, 50, 58, 67, 76];

/**
 * ⚠️ RENK KURALI: her kıyafetin üstü ve altı, her örtü TENDEN belirgin uzaktır (RGB uzaklığı ≥ ~90): tene yakın üst
 * (krem, bej, beyaz) kolu ve gövdeyi çıplak gibi okutur; tene ya da saça yakın örtü arkadan açık baş gibi okunur.
 * Tek istisna dolaptan önceki varsayılan krem gömlektir (dolaba girmemiş çocuk bugünkü görünüşle koşar).
 */
const P = (p: DolapParca): DolapParca => p;

const HAM: ReadonlyArray<DolapParca> = [
  // ---- Elif: üç hâl (kullanıcı, 23 Aralık 2026: "İstersen 3 de olsun … İstediğini seçsin"); dolabın ilk sırası, hepsi baştan açık ----
  // Uzun tunik (varsayılan, en örtülü): bileğe iner, pantolon görünmez. Bacak etek ucunun tonunda (`ton(ust, 0.86)`): yürürken pantolon gibi okunmasın.
  P({ id: "elif-uzun-tunik", tur: "kiyafet", kim: "kiz", ad: { tr: "Uzun tunik", en: "Long tunic" }, ornek: 0xb39ae0, kiyafet: { ust: 0xb39ae0, alt: 0x9a84c1, tunik: true, uzunTunik: true } }),
  P({ id: "elif-tunik-lila", tur: "kiyafet", kim: "kiz", ad: { tr: "Şalvarlı tunik", en: "Tunic and trousers" }, ornek: 0x6a48b0, kiyafet: { ust: 0xb39ae0, alt: 0x6a48b0, tunik: true } }),
  P({ id: "elif-etek-lila", tur: "kiyafet", kim: "kiz", ad: { tr: "Uzun etek", en: "Long skirt" }, ornek: 0x6a48b0, kiyafet: { ust: 0xb39ae0, alt: 0x6a48b0 } }),
  // ---- Elif: elbise (açık renk üst + bileğe inen bol etek; kollar bileğe kadar) ----
  P({ id: "elif-yesil", tur: "kiyafet", kim: "kiz", ad: { tr: "Yeşil", en: "Green" }, ornek: hex(KIZ_RENK.elbise), kiyafet: { ust: hex(KIZ_RENK.gomlek), alt: hex(KIZ_RENK.elbise) } }),
  P({ id: "elif-lacivert", tur: "kiyafet", kim: "kiz", ad: { tr: "Lacivert", en: "Navy" }, ornek: 0x2c3e7a, kiyafet: { ust: 0x2c3e7a, alt: 0x2c3e7a } }),
  P({ id: "elif-tunik-turkuaz", tur: "kiyafet", kim: "kiz", ad: { tr: "Turkuaz tunik", en: "Teal tunic" }, ornek: 0x4fa9a3, kiyafet: { ust: 0x4fa9a3, alt: 0x285a6e, tunik: true } }),
  // Kimlik eski kayıtlar için "mor" kaldı; rengi 23 Aralık 2026'da fuşyaya çekildi ("Uzun etek" ile neredeyse aynıydı).
  P({ id: "elif-mor", tur: "kiyafet", kim: "kiz", ad: { tr: "Fuşya", en: "Fuchsia" }, ornek: 0xb03a86, kiyafet: { ust: 0xd770b0, alt: 0xb03a86 } }),
  P({ id: "elif-gok", tur: "kiyafet", kim: "kiz", ad: { tr: "Mavi", en: "Blue" }, ornek: 0x3a7ca5, kiyafet: { ust: 0x9cc4ec, alt: 0x3a7ca5 } }),
  P({ id: "elif-bordo", tur: "kiyafet", kim: "kiz", ad: { tr: "Bordo", en: "Maroon" }, ornek: 0x8a2d3b, kiyafet: { ust: 0x8a2d3b, alt: 0x8a2d3b } }),
  P({ id: "elif-kahve", tur: "kiyafet", kim: "kiz", ad: { tr: "Kahve", en: "Brown" }, ornek: 0x7a5230, kiyafet: { ust: 0xb07d4f, alt: 0x7a5230 } }),
  P({ id: "elif-gri", tur: "kiyafet", kim: "kiz", ad: { tr: "Gri", en: "Grey" }, ornek: 0x4b5563, kiyafet: { ust: 0xa7adb8, alt: 0x4b5563 } }),
  // ---- Elif: başörtüsü (sade, düz renk) ----
  P({ id: "ortu-gul", tur: "basortu", kim: "kiz", ad: { tr: "Gül", en: "Rose" }, ornek: hex(KIZ_RENK.basortu), basortu: hex(KIZ_RENK.basortu) }),
  P({ id: "ortu-mint", tur: "basortu", kim: "kiz", ad: { tr: "Mint", en: "Mint" }, ornek: 0x9ad4bb, basortu: 0x9ad4bb }),
  P({ id: "ortu-lacivert", tur: "basortu", kim: "kiz", ad: { tr: "Lacivert", en: "Navy" }, ornek: 0x30479a, basortu: 0x30479a }),
  P({ id: "ortu-lila", tur: "basortu", kim: "kiz", ad: { tr: "Lila", en: "Lilac" }, ornek: 0xb39ddb, basortu: 0xb39ddb }),
  P({ id: "ortu-gok", tur: "basortu", kim: "kiz", ad: { tr: "Mavi", en: "Blue" }, ornek: 0x7fb8e0, basortu: 0x7fb8e0 }),
  P({ id: "ortu-gri", tur: "basortu", kim: "kiz", ad: { tr: "Gri", en: "Grey" }, ornek: 0x9ca3af, basortu: 0x9ca3af }),
  P({ id: "ortu-yesil", tur: "basortu", kim: "kiz", ad: { tr: "Yeşil", en: "Green" }, ornek: 0x4f9d77, basortu: 0x4f9d77 }),
  // ---- Mim: kıyafet (uzun kollu üst, uzun pantolon, isteğe bağlı yelek) ----
  P({ id: "mim-yesil", tur: "kiyafet", kim: "mim", ad: { tr: "Yeşil yelek", en: "Green vest" }, ornek: hex(MIM_RENK.yelek), kiyafet: { ust: hex(MIM_RENK.gomlek), alt: hex(MIM_RENK.pantolon), yelek: hex(MIM_RENK.yelek) } }),
  P({ id: "mim-gok", tur: "kiyafet", kim: "mim", ad: { tr: "Mavi", en: "Blue" }, ornek: 0x7fb8e0, kiyafet: { ust: 0x7fb8e0, alt: 0x2c3e7a } }),
  P({ id: "mim-lacivert", tur: "kiyafet", kim: "mim", ad: { tr: "Lacivert yelek", en: "Navy vest" }, ornek: 0x2c3e7a, kiyafet: { ust: 0x9cc4ec, alt: 0x4b5563, yelek: 0x2c3e7a } }),
  P({ id: "mim-turuncu", tur: "kiyafet", kim: "mim", ad: { tr: "Turuncu", en: "Orange" }, ornek: 0xf08a24, kiyafet: { ust: 0xf08a24, alt: 0x374151 } }),
  P({ id: "mim-bordo", tur: "kiyafet", kim: "mim", ad: { tr: "Bordo yelek", en: "Maroon vest" }, ornek: 0x8a2d3b, kiyafet: { ust: 0xa7adb8, alt: 0x3f3f46, yelek: 0x8a2d3b } }),
  P({ id: "mim-kahve", tur: "kiyafet", kim: "mim", ad: { tr: "Kahve yelek", en: "Brown vest" }, ornek: 0x7a5230, kiyafet: { ust: 0xc9962c, alt: 0x2f3e46, yelek: 0x7a5230 } }),
  // ---- Mim: saç biçimi (yalnız kısa) ----
  P({ id: "sac-kisa", tur: "sac", kim: "mim", ad: { tr: "Kısa", en: "Short" }, ornek: hex(MIM_RENK.sac), sac: "kisa" }),
  P({ id: "sac-kabarik", tur: "sac", kim: "mim", ad: { tr: "Kıvırcık", en: "Curly" }, ornek: hex(MIM_RENK.sac), sac: "kabarik" }),
  // ---- Mim: saç rengi (doğal) ----
  P({ id: "renk-kahve", tur: "sacRengi", kim: "mim", ad: { tr: "Kahve", en: "Brown" }, ornek: hex(MIM_RENK.sac), sacRengi: hex(MIM_RENK.sac) }),
  P({ id: "renk-siyah", tur: "sacRengi", kim: "mim", ad: { tr: "Siyah", en: "Black" }, ornek: 0x1b1b24, sacRengi: 0x1b1b24 }),
  P({ id: "renk-kumral", tur: "sacRengi", kim: "mim", ad: { tr: "Kumral", en: "Light brown" }, ornek: 0x8a5a35, sacRengi: 0x8a5a35 }),
  P({ id: "renk-sari", tur: "sacRengi", kim: "mim", ad: { tr: "Sarı", en: "Blond" }, ornek: 0xd4a650, sacRengi: 0xd4a650 }),
  P({ id: "renk-kizil", tur: "sacRengi", kim: "mim", ad: { tr: "Kızıl", en: "Red" }, ornek: 0xa8501f, sacRengi: 0xa8501f }),
  // ---- Mim: başlık (takke renkleri, kasket) ----
  P({ id: "takke-yesil", tur: "baslik", kim: "mim", ad: { tr: "Yeşil takke", en: "Green cap" }, ornek: hex(MIM_RENK.takke), baslik: { tur: "takke", renk: hex(MIM_RENK.takke), serit: hex(MIM_RENK.serit) } }),
  P({ id: "baslik-yok", tur: "baslik", kim: "mim", ad: { tr: "Yok", en: "None" }, ornek: 0xffffff, baslik: null }),
  P({ id: "takke-beyaz", tur: "baslik", kim: "mim", ad: { tr: "Beyaz takke", en: "White cap" }, ornek: 0xf5f2ea, baslik: { tur: "takke", renk: 0xf5f2ea, serit: 0xd8c9a3 } }),
  P({ id: "takke-lacivert", tur: "baslik", kim: "mim", ad: { tr: "Lacivert takke", en: "Navy cap" }, ornek: 0x2c3e7a, baslik: { tur: "takke", renk: 0x2c3e7a, serit: hex(MIM_RENK.serit) } }),
  P({ id: "takke-bordo", tur: "baslik", kim: "mim", ad: { tr: "Bordo takke", en: "Maroon cap" }, ornek: 0x8a2d3b, baslik: { tur: "takke", renk: 0x8a2d3b, serit: hex(MIM_RENK.serit) } }),
  P({ id: "kasket", tur: "baslik", kim: "mim", ad: { tr: "Kasket", en: "Cap" }, ornek: 0x2563eb, baslik: { tur: "kasket", renk: 0x2563eb } }),
  // ---- ikisi: sırt çantası ----
  P({ id: "sirt-yok", tur: "sirt", kim: "ikisi", ad: { tr: "Yok", en: "None" }, ornek: 0xffffff, sirt: null }),
  P({ id: "canta-turkuaz", tur: "sirt", kim: "ikisi", ad: { tr: "Turkuaz çanta", en: "Teal bag" }, ornek: 0x22d3ee, sirt: { tur: "canta", renk: 0x22d3ee, cep: 0xf0788f } }),
  P({ id: "canta-sari", tur: "sirt", kim: "ikisi", ad: { tr: "Sarı çanta", en: "Yellow bag" }, ornek: 0xfbbf24, sirt: { tur: "canta", renk: 0xfbbf24 } }),
  P({ id: "canta-yesil", tur: "sirt", kim: "ikisi", ad: { tr: "Yeşil çanta", en: "Green bag" }, ornek: 0x22c55e, sirt: { tur: "canta", renk: 0x22c55e, cep: 0xfacc15 } }),
  P({ id: "canta-turuncu", tur: "sirt", kim: "ikisi", ad: { tr: "Turuncu çanta", en: "Orange bag" }, ornek: 0xfb923c, sirt: { tur: "canta", renk: 0xfb923c } }),
];

/** Baştan açık olanlar: Elif'in üç hâli, turkuaz tunik, iki elbise ve bir örtü rengi daha; Mim'in varsayılanı ve birkaç parça (ilk gün dolap boş olmasın). */
const BASTAN_ACIK: Record<Karakter, ReadonlySet<string>> = {
  kiz: new Set(["elif-uzun-tunik", "elif-tunik-lila", "elif-etek-lila", "elif-yesil", "elif-lacivert", "elif-tunik-turkuaz", "ortu-gul", "ortu-mint", "sirt-yok"]),
  mim: new Set(["mim-yesil", "mim-gok", "sac-kisa", "renk-kahve", "renk-siyah", "takke-yesil", "baslik-yok", "sirt-yok"]),
};

/** Hangi parça kaçıncı açılır (eşiği `ACILMA_ESIKLERI`'nden). Türler karışık: her adımda başka bir şey gelir. */
const ACILMA_SIRASI: Record<Karakter, readonly string[]> = {
  kiz: [
    "elif-mor", "ortu-lacivert", "canta-turkuaz", "elif-gok", "ortu-lila", "canta-sari", "elif-bordo",
    "ortu-gok", "canta-yesil", "elif-kahve", "ortu-gri", "canta-turuncu", "elif-gri", "ortu-yesil",
  ],
  mim: [
    "mim-lacivert", "takke-beyaz", "canta-turkuaz", "renk-kumral", "kasket", "mim-turuncu", "canta-sari",
    "sac-kabarik", "takke-lacivert", "mim-bordo", "renk-sari", "canta-yesil", "takke-bordo", "mim-kahve",
    "renk-kizil", "canta-turuncu",
  ],
};

/** Bütün dolap, sabit sırada (tür tür; iki karakterin parçaları birlikte). */
export const DOLAP: ReadonlyArray<DolapParca> = HAM;

const PARCA = new Map(DOLAP.map((p) => [p.id, p]));
export const dolapParcasi = (id: string | undefined): DolapParca | undefined => (id ? PARCA.get(id) : undefined);

/** ⚠️ TEK GİRİŞ: bozuk karakter değeri çökertmez, Mim'e düşer (uygulamanın varsayılanı). */
const kar = (k: Karakter): Karakter => (k === "kiz" ? "kiz" : "mim");

/** Saf: parça bu karakterin dolabında mı? (Elif'e saç ve şapka hiç listelenmez.) */
export function parcaListede(p: DolapParca, k: Karakter): boolean {
  const c = kar(k);
  return (p.kim === "ikisi" || p.kim === c) && DOLAP_TURLERI[c].includes(p.tur);
}

/** Saf: bu karakterde parça kaç öğrenilmiş harf/hecede açılır (0 = baştan; dolapta değilse sonsuz). */
export function parcaEsigi(p: DolapParca, k: Karakter): number {
  const c = kar(k);
  if (!parcaListede(p, c)) return Number.POSITIVE_INFINITY;
  if (BASTAN_ACIK[c].has(p.id)) return 0;
  const i = ACILMA_SIRASI[c].indexOf(p.id);
  return i >= 0 && i < ACILMA_ESIKLERI.length ? ACILMA_ESIKLERI[i] : Number.POSITIVE_INFINITY;
}

/** Bu karakterin dolabındaki parçalar (sabit sırada). */
export function karakterParcalari(k: Karakter): DolapParca[] {
  return DOLAP.filter((p) => parcaListede(p, k));
}

/**
 * Saf denetim: hiç açılamayacak parçalar, sırada adı geçip o karakterin dolabında olmayan kimlikler ve sırada iki kez
 * geçenler (üçü de boş olmalı). Sırada olmayan parça o çocuğa SONSUZA DEK kilitli görünürdü.
 */
export function dolapEksikleri(): { acilmayan: string[]; bilinmeyen: string[]; ikinci: string[] } {
  const acilmayan: string[] = [], bilinmeyen: string[] = [], ikinci: string[] = [];
  for (const k of ["kiz", "mim"] as const) {
    for (const p of karakterParcalari(k)) if (!Number.isFinite(parcaEsigi(p, k))) acilmayan.push(`${k}:${p.id}`);
    const sira = ACILMA_SIRASI[k];
    sira.forEach((id, i) => {
      const p = PARCA.get(id);
      if (!p || !parcaListede(p, k) || BASTAN_ACIK[k].has(id)) bilinmeyen.push(`${k}:${id}`);
      if (sira.indexOf(id) !== i) ikinci.push(`${k}:${id}`);
    });
  }
  return { acilmayan, bilinmeyen, ikinci };
}

/** Seçim: her tür için bir parça kimliği; verilmeyen tür karakterin varsayılanıdır. */
export type DolapSecim = Partial<Record<DolapTur, string>>;

/** Varsayılan görünüş (bekçi `dolap.test.ts`): Mim dolaptan önceki gibi; Elif uzun tunikle açılır (kullanıcı, 23 Aralık 2026; önce `ESKI_ELIF_KIYAFET`ti). */
const VARSAYILAN: Record<Karakter, DolapSecim> = {
  kiz: { kiyafet: "elif-uzun-tunik", basortu: "ortu-gul", sirt: "sirt-yok" },
  mim: { kiyafet: "mim-yesil", sac: "sac-kisa", sacRengi: "renk-kahve", baslik: "takke-yesil", sirt: "sirt-yok" },
};

export function varsayilanSecim(k: Karakter): DolapSecim {
  return { ...VARSAYILAN[kar(k)] };
}

/** Saf: bu parça, bu kadar öğrenilmiş harf/heceyle bu çocuğa açık mı? (Kendi varsayılanının parçası hep açık.) */
export function parcaAcikMi(p: DolapParca, ogrenilen: number, k: Karakter): boolean {
  return parcaListede(p, k) && (parcaEsigi(p, k) <= ogrenilen || VARSAYILAN[kar(k)][p.tur] === p.id);
}

/** Saf: seçimi temizler (bilinmeyen kimlik ya da yanlış türdeki parça atılır → o tür varsayılana döner). */
export function secimiTemizle(s: unknown): DolapSecim {
  const out: DolapSecim = {};
  if (!s || typeof s !== "object") return out;
  for (const tur of BUTUN_TURLER) {
    const id = (s as Record<string, unknown>)[tur];
    if (typeof id === "string" && PARCA.get(id)?.tur === tur) out[tur] = id;
  }
  return out;
}

/**
 * Saf: GEÇERLİ seçim = kaydedilen seçimden yalnız bu çocuğun dolabında olan ve AÇIK parçalar (kilitli, bilinmeyen ya
 * da öbür karakterin parçası varsayılana döner). Elif ↔ Mim değişince öbürünün parçası giyili kalmasın.
 */
export function gecerliSecim(secim: DolapSecim, ogrenilen: number, k: Karakter): DolapSecim {
  const out: DolapSecim = {};
  const temiz = secimiTemizle(secim);
  for (const tur of DOLAP_TURLERI[kar(k)]) {
    const p = dolapParcasi(temiz[tur]);
    if (p && parcaAcikMi(p, ogrenilen, k)) out[tur] = p.id;
  }
  return out;
}

/** Saf: kayda yazılacak seçim = geçerli seçimin yalnız karakterin varsayılanından FARKLI türleri. */
export function kayitSecimi(secim: DolapSecim, ogrenilen: number, k: Karakter): DolapSecim {
  const g = gecerliSecim(secim, ogrenilen, k), v = VARSAYILAN[kar(k)];
  const out: DolapSecim = {};
  for (const tur of DOLAP_TURLERI[kar(k)]) if (g[tur] && g[tur] !== v[tur]) out[tur] = g[tur];
  return out;
}

/** Saf: açık parçaların kimlikleri = f(öğrenilen sayı, karakter). */
export function acikParcalar(ogrenilen: number, k: Karakter): string[] {
  return karakterParcalari(k).filter((p) => parcaAcikMi(p, ogrenilen, k)).map((p) => p.id);
}

/** Saf: bu karakterin sıradaki (henüz açılmamış) eşiği; hepsi açıksa null. */
export function siradakiEsik(ogrenilen: number, k: Karakter): number | null {
  const n = ACILMA_SIRASI[kar(k)].length;
  return ACILMA_ESIKLERI.slice(0, n).find((e) => e > ogrenilen) ?? null;
}

/** Bu karakterin son parçasının açıldığı eşik (bekçi: içeriğin makul bir bölümünde kalmalı). */
export function sonEsik(k: Karakter): number {
  return Math.max(0, ...karakterParcalari(k).map((p) => parcaEsigi(p, k)));
}

/**
 * Saf: seçimin GÖRÜNÜŞÜ. Verilmeyen tür karakterin varsayılanıdır; karakterin dolabında olmayan tür (Elif'te saç,
 * saç rengi, şapka) seçimde yazılı olsa da ALINMAZ.
 */
export function gorunusTanimi(secim: DolapSecim, k: Karakter): PartiKarakterTanim {
  const c = kar(k);
  const al = (tur: DolapTur): DolapParca => {
    const p = PARCA.get(secim[tur] ?? "");
    return p && p.tur === tur && parcaListede(p, c) ? p : PARCA.get(VARSAYILAN[c][tur]!)!;
  };
  const kiy = al("kiyafet").kiyafet!, sirt = al("sirt").sirt;
  if (c === "kiz") {
    // 🧕 Elif: başörtüsü + bileğe inen etek ya da tunik (uzun ya da şalvarlı); saç ve başlık alanı HİÇ yok.
    const t: PartiKarakterTanim = {
      ten: hex(KIZ_RENK.ten), ust: kiy.ust, alt: kiy.alt, ayakkabi: AYAKKABI,
      basortu: al("basortu").basortu!, ...(kiy.tunik ? { tunik: true, ...(kiy.uzunTunik && { uzunTunik: true }) } : { etek: true }), yuz: { yanak: 0xffa3b5 },
    };
    if (sirt) t.sirt = sirt;
    return t;
  }
  const t: PartiKarakterTanim = {
    ten: hex(MIM_RENK.ten), ust: kiy.ust, alt: kiy.alt, ayakkabi: AYAKKABI,
    sac: { renk: al("sacRengi").sacRengi!, bicim: al("sac").sac! },
  };
  if (kiy.yelek !== undefined) t.yelek = kiy.yelek;
  const bas = al("baslik").baslik;
  if (bas) t.baslik = bas;
  if (sirt) t.sirt = sirt;
  return t;
}

// ---------------- kayıt (cihazda, öğrenci başına) ----------------

export interface DolapKaydi {
  /**
   * Giyilen (kalıcı) seçim, KARAKTER BAŞINA: Elif ile Mim'in kıyafet ve çanta türleri aynı addadır; tek sözlükte
   * Mim'e geçip dönen çocuğun Elif kıyafeti silinirdi.
   */
  secim: Record<Karakter, DolapSecim>;
  /** Görülen en yüksek öğrenilmiş sayı: açılan parça geri kilitlenmesin. */
  enCok: number;
  /** Dolap son açıldığında kaç parça açıktı, KARAKTER BAŞINA (yeni parça işareti için; iki dolabın boyu farklı). */
  gorulen: Record<Karakter, number>;
}

/** ⚠️ `students.ts` (öğrenci silme) ve `srs.ts` (`clearLocalProgress`) bu öneki içe aktarmadan siler: değişirse orada da. */
const ANAHTAR_ON = "elifba-dolap-v1-";
export const DOLAP_OLAY = "elifba-dolap-degisti";

export function dolapAnahtari(kapsam: string | null = getActiveStudentScope()): string {
  return ANAHTAR_ON + (kapsam ?? "ben");
}

/**
 * ⚠️ VARSAYILAN DEĞİŞTİ (23 Aralık 2026): kayda yalnız varsayılandan farklı tür yazılır; o günden önceki kayıtta Elif'in kıyafeti
 * YOKSA çocuk yeşil elbiseyle oynuyordu. Elif'in dolabını açmış çocukta (sürümsüz kayıt) yeşil elbise olduğu gibi kalır.
 */
const KAYIT_SURUMU = 2;
const ESKI_ELIF_KIYAFET = "elif-yesil";

const sayi = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);
const bosKayit = (): DolapKaydi => ({ secim: { kiz: {}, mim: {} }, enCok: 0, gorulen: { kiz: 0, mim: 0 } });

/** Saf: ham kayıt metnini okur; bozuksa boş kayıt. */
export function dolapKaydiCoz(ham: string | null): DolapKaydi {
  try {
    const v = JSON.parse(ham ?? "null") as unknown;
    if (!v || typeof v !== "object" || Array.isArray(v)) return bosKayit();
    const o = v as Record<string, unknown>;
    const s = (o.secim && typeof o.secim === "object" ? o.secim : {}) as Record<string, unknown>;
    // Eski kayıtta `gorulen` tek sayıydı: iki karaktere de o sayı verilir (nokta yanlışlıkla yanmasın).
    const g = o.gorulen && typeof o.gorulen === "object" ? (o.gorulen as Record<string, unknown>) : { kiz: o.gorulen, mim: o.gorulen };
    const kiz = secimiTemizle(s.kiz), gorulen = { kiz: sayi(g.kiz), mim: sayi(g.mim) };
    if (sayi(o.surum) < KAYIT_SURUMU && !kiz.kiyafet && (gorulen.kiz > 0 || Object.keys(kiz).length > 0)) kiz.kiyafet = ESKI_ELIF_KIYAFET;
    return { secim: { kiz, mim: secimiTemizle(s.mim) }, enCok: sayi(o.enCok), gorulen };
  } catch {
    return bosKayit();
  }
}

const kopya = (k: DolapKaydi): DolapKaydi => ({
  ...k, secim: { kiz: { ...k.secim.kiz }, mim: { ...k.secim.mim } }, gorulen: { ...k.gorulen },
});

/**
 * ⚠️ BELLEK YEDEĞİ: localStorage yazılamazsa (kota, gizli pencere) son yazılan kayıt bu oturumda bellekte durur:
 * çocuk giydiğiyle en azından bu oturumda koşar, yeni parça noktası da sönük kalır.
 */
const bellek = new Map<string, DolapKaydi>();

/**
 * Öğrenci silme (`students.ts`) ve ilerleme sıfırlama (`srs.ts`) bu olayla bellek yedeğini de temizler (o modüller
 * dolabı içe aktarmaz: döngü olmasın). `detail` silinen anahtar; yoksa bütün yedek.
 */
export const DOLAP_SIL_OLAY = "elifba-dolap-sil";
if (typeof window !== "undefined") {
  window.addEventListener(DOLAP_SIL_OLAY, (e) => {
    const anahtar = (e as CustomEvent<string | null>).detail;
    if (anahtar) bellek.delete(anahtar); else bellek.clear();
  });
}

export function dolapKaydiOku(): DolapKaydi {
  const anahtar = dolapAnahtari();
  const b = bellek.get(anahtar);
  if (b) return kopya(b);
  let ham: string | null = null;
  try { ham = localStorage.getItem(anahtar); } catch { /* gizli pencere */ }
  return dolapKaydiCoz(ham);
}

function dolapKaydiYaz(k: DolapKaydi): void {
  const anahtar = dolapAnahtari();
  try {
    localStorage.setItem(anahtar, JSON.stringify({ ...k, surum: KAYIT_SURUMU }));
    bellek.delete(anahtar);                       // yazılabildi: tek doğru kaynak yine localStorage
  } catch {
    bellek.set(anahtar, kopya(k));                // kota / gizli pencere: bu oturum bellekten sürer
  }
  try { window.dispatchEvent(new Event(DOLAP_OLAY)); } catch { /* SSR */ }
}

/** Açılmayı belirleyen sayı: şimdiki öğrenilen sayı ile görülen en yüksek sayının büyüğü. */
export function acilmaSayisi(k: DolapKaydi = dolapKaydiOku(), simdiki = ogrenilenKartSayisi()): number {
  return Math.max(k.enCok, simdiki);
}

/** Saf: dolap son açıldığından beri yeni parça açıldı mı? (Hiç açılmadıysa da evet: çocuk dolabı bulsun.) */
export function yeniParcaKarari(k: DolapKaydi, ogrenilen: number, c: Karakter): boolean {
  return acikParcalar(Math.max(k.enCok, ogrenilen), c).length > k.gorulen[kar(c)];
}

/** Dolap düğmesindeki küçük nokta (oyun sırasında değil; düğmeler oyun dışındadır). Herkeste yanar. */
export function yeniParcaVar(c: Karakter): boolean {
  return yeniParcaKarari(dolapKaydiOku(), ogrenilenKartSayisi(), c);
}

/** Dolap açıldı: en yüksek sayıyı ve görülen parça sayısını yazar; açılma sayısını döndürür. */
export function dolapAcildi(c: Karakter): number {
  const k = dolapKaydiOku();
  const n = acilmaSayisi(k);
  const gorulen = acikParcalar(n, c).length;
  if (n !== k.enCok || gorulen !== k.gorulen[kar(c)]) dolapKaydiYaz({ ...k, enCok: n, gorulen: { ...k.gorulen, [kar(c)]: gorulen } });
  return n;
}

/** Giy: seçim kalıcı olur. Kayda yalnız açık ve karakterin varsayılanından FARKLI türler yazılır (`kayitSecimi`). */
export function dolapGiy(secim: DolapSecim, c: Karakter): void {
  const k = dolapKaydiOku();
  const n = acilmaSayisi(k);
  dolapKaydiYaz({ ...k, secim: { ...k.secim, [kar(c)]: kayitSecimi(secim, n, c) }, enCok: n });
}

/** Bu çocuğun giydiği (geçerli) seçim: kayıttan, kilitli ve öbür karakterin parçaları süzülmüş. */
export function giyilenSecim(c: Karakter, k: DolapKaydi = dolapKaydiOku(), ogrenilen = acilmaSayisi(k)): DolapSecim {
  return gecerliSecim(k.secim[kar(c)], ogrenilen, c);
}

/** Oyunun okuduğu: bu çocuğun Parti'de koşan görünüşü (kilitli parça varsayılana döner). */
export function oyuncuGorunusu(c: Karakter): PartiKarakterTanim {
  return gorunusTanimi(giyilenSecim(c), c);
}

/**
 * Oyuncunun görünüşü: Mim ya da başörtülü Elif (`lib/karakter.ts`), kıyafeti DOLAPTAN (hiç dolaba girmemiş çocukta
 * varsayılan görünüş). Parti'de koşan, Parti'nin başlangıç ekranındaki resim ve Yarış'ta kartı süren çocuk
 * BU işlevden çıkar (21 Aralık 2026'da `PartyGame.tsx`'ten taşındı: iki oyunun çocuğu aynı olsun, kopya mantık olmasın).
 * 🧪 YALNIZ GELİŞTİRMEDE: `?karakter=mim|kiz` seçimi zorlar.
 */
export function oyuncuKarakteri(): PartiKarakterTanim {
  return oyuncuGorunusu(oyunSecimi());
}

/**
 * Oyunda çizilen karakter (Mim ya da Elif): `oyuncuKarakteri` ile AYNI seçim; Yarış rakip adlarını buna göre ayıklar
 * (oyuncu Elif'se pistte "Elif" adlı bot olmaz). 🧪 YALNIZ GELİŞTİRMEDE: `?karakter=mim|kiz` seçimi zorlar.
 */
export function oyunSecimi(): Karakter {
  let g = oyuncuGorunumu();
  if (import.meta.env.DEV) {
    const k = new URLSearchParams(window.location.search).get("karakter");
    if (k === "mim" || k === "kiz") g = k;
  }
  return g;
}

/** Dolap ekranındaki kısa sekme adları. */
export const DOLAP_TUR_ADI: Record<DolapTur, Metin> = {
  kiyafet: { tr: "Kıyafet", en: "Clothes" },
  basortu: { tr: "Başörtüsü", en: "Headscarf" },
  sac: { tr: "Saç", en: "Hair" },
  sacRengi: { tr: "Saç rengi", en: "Hair colour" },
  baslik: { tr: "Başlık", en: "Hat" },
  sirt: { tr: "Çanta", en: "Bag" },
};
