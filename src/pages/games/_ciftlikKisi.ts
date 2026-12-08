// 🧑‍🤝‍🧑 Kelime Çiftliği — KÖYÜN İNSANLARI (saf veri; çizim `_ciftlikSahne.ts` → `kisiKur`, yüz `_ciftlikDoku.ts`).
//
// Kullanıcı (12 Kasım 2026): *"Niye bütün satıcılar aynı gözüküyor? Farklı farklı insanlar olsun."*
// Köydeki herkes TEK kalıptan çıkıyordu: aynı beden, aynı gri saçlı bıyıklı yüz; yalnız giysinin tonu ve
// başındaki kutu değişiyordu. Uzaktan bakınca altı satıcı ve beş komşu aynı adamın on bir kopyasıydı.
// Artık her kişinin KENDİ teni, saçı (biçimi ve rengi), yüzü (bıyık · sakal · gözlük · çil · kirpik),
// giysisi (önlük · yelek · etek · fular), başlığı, boyu, eni ve elinde işinin ALETİ var.
// ⚠️ Yeni kişi eklerken öncekilerden en az ÜÇ özelliği farklı olsun (bekçisi var): tek fark renkse
// çocuk onu yine "aynı adam" diye okur.

export type SacBicim = "kisa" | "kel" | "uzun" | "topuz" | "orgu" | "kabarik";
export type Baslik = "yok" | "kasket" | "asci" | "yazma" | "hasir" | "baret" | "bere" | "bant" | "kova";
export type Alet = "cekic" | "kazma" | "testere" | "kepce" | "degnek" | "olta" | "kitap" | "sepet" | "balta" | "fidan" | "dirgen";

export interface Kisi {
  ad: string;
  /** İngilizce adı: meslek çevrilir, özel ad aynı kalır ("Demirci Hasan" → "Blacksmith Hasan"). */
  adEn: string;
  ten: string; sac: string; sacBicim: SacBicim;
  /** Yüz: kadın (kirpik + kırmızı dudak) · bıyık · sakal · gözlük · yaşlı (kırışık, ak kaş) · çil. */
  kadin?: boolean; biyik?: boolean; sakal?: boolean; gozluk?: boolean; yasli?: boolean; cil?: boolean;
  gomlek: string; alt: string;
  etek?: boolean; onluk?: string; yelek?: string; fular?: string;
  /** 🧕 Başörtüsü rengi. Elif Ba kuralı (kullanıcı, 8 Aralık 2026): bütün KADIN karakterler başörtülü — saç hiç
   *  görünmez (model + yüz dokusu), örtü omuza iner; şapka varsa örtünün ÜSTÜNE oturur. Bekçi: `basortu.test.ts`. */
  basortu?: string;
  /** 👷 Yelekte parlak (gümüş) şerit rengi: iş yeleği. */
  yelekSerit?: string;
  /** 👷 Alet kemeri rengi: belde kemer, iki cep, tokası ve yanda asılı küçük çekiç. */
  kemer?: string;
  baslik: Baslik; baslikRenk: string;
  /** Boy ve en çarpanı (1 = çiftçi çocuğun bir tık büyüğü). */
  boy: number; en: number;
  alet?: Alet;
}

export type KisiId =
  | "demirci" | "manav" | "asci" | "marangoz" | "madenci" | "tohumcu"
  | "k_marangoz" | "k_nine" | "k_balikci" | "k_ogretmen" | "k_coban"
  | "muzeci" | "usta" | "oduncu";

export const KISILER: Record<KisiId, Kisi> = {
  // ---- tezgâh sahipleri ----
  demirci: { ad: "Demirci Hasan", adEn: "Blacksmith Hasan", ten: "#d39a6a", sac: "#1f1a17", sacBicim: "kisa", biyik: true, gomlek: "#78858c", alt: "#3b3f45", onluk: "#4e342e", baslik: "bant", baslikRenk: "#c62828", boy: 1.1, en: 1.2, alet: "cekic" },
  madenci: { ad: "Madenci Bekir", adEn: "Miner Bekir", ten: "#f3c9a5", sac: "#c2541c", sacBicim: "kisa", sakal: true, gomlek: "#e0b24a", alt: "#2f5fa8", yelek: "#2f5fa8", baslik: "baret", baslikRenk: "#fbc02d", boy: 0.98, en: 1.1, alet: "kazma" },
  marangoz: { ad: "Çırak Ali", adEn: "Apprentice Ali", ten: "#f6d2ae", sac: "#a9713a", sacBicim: "kabarik", cil: true, gomlek: "#4f9d5a", alt: "#6a4a30", onluk: "#d9c08a", baslik: "yok", baslikRenk: "#000000", boy: 0.9, en: 0.9, alet: "testere" },
  manav: { ad: "Manav Zehra", adEn: "Greengrocer Zehra", ten: "#c98d5e", sac: "#2a1c14", sacBicim: "orgu", kadin: true, basortu: "#3f8f5a", gomlek: "#f08a2b", alt: "#b5541a", etek: true, onluk: "#3f9a4a", baslik: "hasir", baslikRenk: "#e8c96a", boy: 0.97, en: 1.0, alet: "sepet" },
  tohumcu: { ad: "Tohumcu Zeynep", adEn: "Seed Seller Zeynep", ten: "#fbd9bd", sac: "#d2652a", sacBicim: "topuz", kadin: true, basortu: "#ec5fa0", cil: true, gomlek: "#f3d34a", alt: "#4c8a3a", etek: true, yelek: "#4c8a3a", baslik: "yok", baslikRenk: "#000000", boy: 0.93, en: 0.92, alet: "fidan" },
  asci: { ad: "Aşçı Mehmet", adEn: "Cook Mehmet", ten: "#f0c29a", sac: "#3a2a20", sacBicim: "kel", biyik: true, gomlek: "#f7f5ef", alt: "#3a3f52", fular: "#d32f2f", baslik: "asci", baslikRenk: "#ffffff", boy: 1.0, en: 1.34, alet: "kepce" },
  // ---- komşular ----
  // 🪚 Marangoz Usta: köydeki atölyenin ustası (tezgâhta çırağı Ali satar). Binaları o kurar, büyütür, taşır; çok büyük
  // engelleri o kaldırır (kullanıcı, 24 Kasım 2026: "Çiftçinin işlemlerini Marangoz'a taşı; Marangoz köyde olsun").
  // İş günlerinde gündüz çiftlikte işin başındadır: AYNI kişi (aynı çizim), deri önlük, alet kemeri, kasket, elinde çekiç.
  k_marangoz: { ad: "Marangoz Usta", adEn: "Master Carpenter", ten: "#e9b98e", sac: "#ece9e2", sacBicim: "kisa", sakal: true, gozluk: true, yasli: true, gomlek: "#b23b34", alt: "#5a4634", onluk: "#8a5a34", kemer: "#5d3b1e", baslik: "kasket", baslikRenk: "#7a5230", boy: 1.07, en: 1.05, alet: "cekic" },
  k_nine: { ad: "Gülsüm Nine", adEn: "Granny Gülsüm", ten: "#f1cfb2", sac: "#f2f0ec", sacBicim: "topuz", kadin: true, basortu: "#e0559a", gozluk: true, yasli: true, gomlek: "#8e5bb5", alt: "#5d3a80", etek: true, onluk: "#f4e9d2", baslik: "yok", baslikRenk: "#000000", boy: 0.82, en: 1.08, alet: "degnek" },
  k_balikci: { ad: "Balıkçı Deniz", adEn: "Fisher Deniz", ten: "#c9905f", sac: "#e9c46a", sacBicim: "uzun", sakal: true, gomlek: "#f2c230", alt: "#2a4a6b", baslik: "kova", baslikRenk: "#1f6fb5", boy: 1.02, en: 0.98, alet: "olta" },
  k_ogretmen: { ad: "Öğretmen Ayla", adEn: "Teacher Ayla", ten: "#f8d6b8", sac: "#6b3f22", sacBicim: "uzun", kadin: true, basortu: "#5b7fc7", gozluk: true, gomlek: "#2f4f8f", alt: "#7d8794", etek: true, fular: "#f2b84b", baslik: "yok", baslikRenk: "#000000", boy: 0.97, en: 0.9, alet: "kitap" },
  k_coban: { ad: "Çoban Kerem", adEn: "Shepherd Kerem", ten: "#b77c52", sac: "#17120f", sacBicim: "kabarik", gomlek: "#e8dcc0", alt: "#6d5a3c", yelek: "#f3efe4", baslik: "hasir", baslikRenk: "#d9a84a", boy: 1.04, en: 0.96, alet: "degnek" },
  // ---- ötekiler ----
  muzeci: { ad: "Müzeci Bilge", adEn: "Museum Keeper Bilge", ten: "#f3d0b0", sac: "#8d8f98", sacBicim: "topuz", kadin: true, basortu: "#d8c28e", gozluk: true, gomlek: "#7b2d3a", alt: "#3a2a33", etek: true, fular: "#e8d9a8", baslik: "yok", baslikRenk: "#000000", boy: 0.98, en: 0.92, alet: "kitap" },
  usta: { ad: "Yapı Ustası", adEn: "Builder", ten: "#dba678", sac: "#3a2a20", sacBicim: "kisa", biyik: true, gomlek: "#3f7fbf", alt: "#4a4f58", yelek: "#f57c00", baslik: "baret", baslikRenk: "#f57c00", boy: 1.02, en: 1.08, alet: "cekic" },
  oduncu: { ad: "Oduncu Rıza", adEn: "Woodcutter Rıza", ten: "#e2ab7e", sac: "#2b2018", sacBicim: "kisa", sakal: true, gomlek: "#b3312b", alt: "#3d4a3a", baslik: "bere", baslikRenk: "#2e7d32", boy: 1.14, en: 1.26, alet: "balta" },
};
export const KISI_SIRASI = Object.keys(KISILER) as KisiId[];

/** İki kişiyi ayıran özellik sayısı (bekçi ve tasarım denetimi için). */
export function kisiFarki(a: Kisi, b: Kisi): number {
  const anahtarlar: Array<keyof Kisi> = ["ten", "sac", "sacBicim", "kadin", "biyik", "sakal", "gozluk", "yasli", "gomlek", "alt", "etek", "onluk", "yelek", "fular", "baslik", "alet", "kemer", "basortu"];
  let n = 0;
  for (const k of anahtarlar) if ((a[k] ?? false) !== (b[k] ?? false)) n++;
  if (Math.abs(a.boy - b.boy) >= 0.08) n++;
  if (Math.abs(a.en - b.en) >= 0.1) n++;
  return n;
}
