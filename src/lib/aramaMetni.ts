// ARAMA MOTORU METİNLERİ — sayfa başlığı, açıklaması ve dizine giren adresler TEK yerde.
//
// ⚠️ İki yer bu dosyayı okur ve AYNI metni göstermeli:
//   1. Sayfaların `RouteHead`'i (tarayıcıda, JavaScript çalışınca),
//   2. `scripts/on-cizim.ts` (derlemeden sonra her adres için önceden çizilmiş HTML üretir; JavaScript
//      çalıştırmayan okuyucular — Google'ın ilk geçişi, WhatsApp önizlemesi — yalnız bunu görür).
// İkisi ayrı metin gösterirse arama motoru aynı sayfanın iki başlığını görür. Bekçi: `aramaMetni.test.ts`.
// ⚠️ Saf veri modülüdür: React ya da tarayıcı nesnesi içe aktarmaz (betik Node'da çalışır).
// ⚠️ Başlıklarda "Elif Ba" yazımı önde: insanlar böyle arıyor ("elifbâ" değil).
import { elifbaTopics } from "@/data/topics/elifba";
import { SURAS, type EzberSura } from "@/data/ezber";
import type { ContentTopic } from "@/data/types";
import { oyunKapali } from "@/lib/kapaliOyun";

export const SITE = "https://elifmim.com";
export const PAYLASIM_GORSELI = `${SITE}/paylasim.jpg`;

export interface SayfaMetni {
  baslik: string;
  aciklama: string;
}

const KONU_METNI: Record<string, SayfaMetni> = {
  harfler: {
    baslik: "Elif Ba Harfleri ve Okunuşları (Sesli) | ElifMim",
    aciklama: "28 Kur'an harfi, her birinin adı ve gerçek hoca sesiyle okunuşu; ardından alıştırma ve oyunlar. Diyanet Elifbası sırasıyla, reklamsız.",
  },
  yazilislar: {
    baslik: "Harflerin Başta, Ortada, Sonda Yazılışı | ElifMim",
    aciklama: "Her harfin kelime içindeki yazılışları ve bitişmeyen harfler; sesli kartlar, test ve oyunlarla. Çocuklar için, reklamsız.",
  },
  harekeler: {
    baslik: "Harekeler: Üstün, Esre, Ötre (Sesli) | ElifMim",
    aciklama: "Üstün, esre ve ötrenin okunuşu gerçek hoca sesiyle; harekeli hecelerle alıştırma, kısa test ve oyunlar. Reklamsız.",
  },
  cezm: {
    baslik: "Cezm Nedir? Sesli Örneklerle | ElifMim",
    aciklama: "Cezmli harf nasıl okunur: gerçek hoca sesiyle örnek heceler, alıştırma ve test. Çocuklar için, reklamsız.",
  },
  sedde: {
    baslik: "Şedde Nedir? Sesli Örneklerle | ElifMim",
    aciklama: "Şeddeli harf nasıl okunur: gerçek hoca sesiyle örnekler, alıştırma ve test. Çocuklar için, reklamsız.",
  },
  med: {
    baslik: "Med Harfleri: Elif, Vav, Ye | ElifMim",
    aciklama: "Uzatma harfleri ve okunuşları gerçek hoca sesiyle; örnek kelimeler, alıştırma ve test. Çocuklar için, reklamsız.",
  },
  "asar-med-kasr": {
    baslik: "Âsar, Med ve Kasr: Uzatma Kuralları | ElifMim",
    aciklama: "Âsar, med ve kasr işaretleri ve okunuşları; sesli örneklerle alıştırma ve test. Çocuklar için, reklamsız.",
  },
  tenvin: {
    baslik: "Tenvin: İki Üstün, İki Esre, İki Ötre | ElifMim",
    aciklama: "Tenvin nedir, nasıl okunur: gerçek hoca sesiyle örnekler, alıştırma ve test. Çocuklar için, reklamsız.",
  },
  "zamir-lafzatullah": {
    baslik: "Zamir ve Lafzatullah Okunuşu | ElifMim",
    aciklama: "Zamir ve Lafzatullah'ın okunuşu sesli örneklerle; alıştırma ve test. Diyanet Elifbası sırasıyla, reklamsız.",
  },
  "elif-lam-ra": {
    baslik: "Elif-Lâm Takısı ve Râ Harfinin Okunuşu | ElifMim",
    aciklama: "Elif-lâm takısı ve râ harfinin ince-kalın okunuşu sesli örneklerle; alıştırma ve test. Çocuklar için, reklamsız.",
  },
};

/** `/oyunlar/:id` sayfalarının adı ve kısa tanımı (oyun sayfası da bunu kullanır). */
export const OYUN_BILGISI: Record<string, { title: string; desc: string }> = {
  memory: { title: "Hafıza Kartları", desc: "Eşleşen Elifbâ harflerini bul." },
  balloon: { title: "Balon Patlatma", desc: "Doğru harfi patlat, sesini öğren." },
  sorter: { title: "Kutu Boşalt", desc: "Sorulan harfleri seç, kutuyu boşalt." },
  match3: { title: "Üçlü Eşleştir", desc: "3'lü diz, harfleri patlat." },
  triple: { title: "Üçlü Eşle", desc: "3 kartı eşle, sesi duy." },
  quiz: { title: "Hızlı Quiz", desc: "60 saniyede kaç harf bileceksin?" },
  snake: { title: "Yılan Oyunu", desc: "Doğru harfleri ye, büyü." },
  flappy: { title: "Uçan Kuş", desc: "Doğru harfleri yut, sorulara cevap ver." },
  puzzle: { title: "Yapboz", desc: "Parçaları birleştir, harfin sesini duy." },
  runner: { title: "Uzay Savaşı", desc: "Doğru hedefi vur, yanlışı vurma." },
  subway: { title: "ElifBa Koşusu", desc: "3D koşu — doğru harfin rayına geç." },
  platform: { title: "Elif Ba Macerası", desc: "10 bölümlük platform macerası: zıpla, koş, harf topla." },
  party: { title: "Elifbâ Partisi", desc: "5 botla 3B engel parkuru: çekiçten kaç, çubuğu zıpla, doğru harfin kapısından geç." },
  kart: { title: "Elifbâ Yarışı", desc: "5 botla 3B kart yarışı: virajları al, doğru harfin kapısından geç, turbo kap." },
  ralli: { title: "Rüzgâr Rallisi", desc: "Ada ve şehirde 3B araba yarışı: virajlarda kay, duyduğun harfin altından geç." },
  ciftlik: { title: "Harf Çiftliği", desc: "Blok dünyada çiftlik: ek, sula, topla, sat; Pıtırcıklarla dost ol, harflerin sesini dinle." },
  raylar: { title: "Ray Koşusu", desc: "Vagonların üstünde koş, duyduğun harfin panosuna geç." },
  macera: { title: "Küp Macerası", desc: "Küp dünyada zıpla, koş, kutuları aç; duyduğun harfi seç." },
  survival: { title: "Doğada Elifbâ", desc: "Blok dünyasını keşfet, inşa et ve hayatta kal." },
};

/** Arama motoruna açık oyun sayfaları (sırası site haritasının sırasıdır). */
const ARAMA_OYUNLARI = [
  "memory", "balloon", "sorter", "puzzle", "triple", "quiz", "subway", "raylar", "platform", "macera", "party", "kart", "ralli",
  "flappy", "snake", "runner", "match3", "survival",
];

export function anaSayfaMetni(): SayfaMetni {
  return {
    baslik: "ElifMim: Çocuklar için Oyunla Elif Ba Öğrenme",
    aciklama: "Çocuklar Elif Ba'yı oyunlarla öğrenir: 28 harf, harekeler, cezm, şedde, med ve tenvin. Gerçek hoca sesi, Diyanet Elifbası sırası, reklamsız.",
  };
}

export function oyunlarMetni(): SayfaMetni {
  return {
    baslik: "Elif Ba Oyunları: Sesli Harf Oyunları | ElifMim",
    aciklama: "Balon, hafıza, yapboz, quiz, koşu ve yarış oyunlarıyla Kur'an harflerini pekiştir. Gerçek hoca sesi, reklamsız; tarayıcıda açılır.",
  };
}

export function ezberMetni(): SayfaMetni {
  return {
    baslik: "Kısa Sureler ve Dualar: Parça Parça Ezber | ElifMim",
    aciklama: `${SURAS.map((s) => s.title.replace(/ (Sûresi|Duası)$/, "")).join(", ")}: küçük parçalara bölünmüş, Arapça metni ve Türkçe okunuşuyla ezber alıştırması.`,
  };
}

export function yazilisHafizaMetni(): SayfaMetni {
  return {
    baslik: "Yazılış Hafıza Yöntemi: Başta, Ortada, Sonda | ElifMim",
    aciklama: "Arap harflerinin başta, ortada ve sonda hallerini ezberlemeden öğren: değişmeyen 6 harf, kuyruk silme kuralı ve nokta yöntemi.",
  };
}

export function konuMetni(t: ContentTopic): SayfaMetni {
  return KONU_METNI[t.id] ?? {
    baslik: `${t.title.replace(/^\d+\.\s*/, "")} — Elif Ba | ElifMim`,
    aciklama: `${t.title.replace(/^\d+\.\s*/, "")}: ${t.description}. Gerçek hoca sesiyle alıştırma, test ve oyunlar; reklamsız.`,
  };
}

export function oyunMetni(id: string): SayfaMetni {
  const o = OYUN_BILGISI[id] ?? { title: "Oyun", desc: "ElifMim oyunu." };
  return {
    baslik: `${o.title}: Elif Ba Oyunu | ElifMim`,
    aciklama: `${o.desc} Kur'an harflerini oynayarak tekrar et; tarayıcıda açılır, indirme gerekmez.`,
  };
}

export function suraMetni(s: EzberSura): SayfaMetni {
  return {
    baslik: `${s.title} Ezberle: Arapça ve Okunuşu | ElifMim`,
    aciklama: `${s.title} küçük parçalara bölünmüş hâlde: Arapça metni, Türkçe okunuşu ve "devamını getir" alıştırması. Çocuklar için, reklamsız.`,
  };
}

export type AramaSayfasi =
  | { yol: string; tur: "ana" }
  | { yol: string; tur: "oyunlar" }
  | { yol: string; tur: "ezber" }
  | { yol: string; tur: "yazilis-hafiza" }
  | { yol: string; tur: "konu"; konu: ContentTopic }
  | { yol: string; tur: "sure"; sure: EzberSura }
  | { yol: string; tur: "oyun"; oyun: string }
  | { yol: string; tur: "gizlilik" };

/**
 * Arama motoruna açık bütün adresler: site haritası ve önceden çizim bu listeden gelir.
 * ⚠️ Giriş, ayarlar, ilerleme, prova, bahçe, koleksiyon, abonelik ve kart (flashcard) adresleri BİLEREK yok.
 * Kendi sayfasına yönlenen konu (`page`, ör. Yazılış Hafıza) da yok; o sayfanın kendisi listede.
 */
export function aramaSayfalari(): AramaSayfasi[] {
  const liste: AramaSayfasi[] = [
    { yol: "/", tur: "ana" },
    { yol: "/oyunlar", tur: "oyunlar" },
    { yol: "/ezber", tur: "ezber" },
    { yol: "/yazilis-hafiza", tur: "yazilis-hafiza" },
  ];
  for (const t of elifbaTopics) {
    if (t.page) continue;
    liste.push({ yol: `/konu/elifba/${t.id}`, tur: "konu", konu: t });
  }
  for (const s of SURAS) liste.push({ yol: `/ezber/${s.id}`, tur: "sure", sure: s });
  for (const id of ARAMA_OYUNLARI) {
    if (!oyunKapali(id)) liste.push({ yol: `/oyunlar/${id}`, tur: "oyun", oyun: id });
  }
  liste.push({ yol: "/privacy-policy", tur: "gizlilik" });
  return liste;
}

export function sayfaMetni(p: AramaSayfasi): SayfaMetni {
  switch (p.tur) {
    case "ana": return anaSayfaMetni();
    case "oyunlar": return oyunlarMetni();
    case "ezber": return ezberMetni();
    case "yazilis-hafiza": return yazilisHafizaMetni();
    case "konu": return konuMetni(p.konu);
    case "sure": return suraMetni(p.sure);
    case "oyun": return oyunMetni(p.oyun);
    case "gizlilik": return {
      baslik: "Gizlilik Politikası — ElifMim",
      aciklama: "ElifMim'in çocuklara yönelik gizlilik politikası: hangi verileri işliyoruz, nasıl saklıyoruz ve haklarınız.",
    };
  }
}
