// Kelime Macerası'nın ekran yazıları: anahtar → { tr, en }.
//
// ⚠️ İngilizce kipte oyun ekranı İngilizcedir. Türkçe metinler eski sabit metinlerle BİREBİR aynıdır.
// Değişken yerleri `{ad}`, `{n}` gibi yer tutucudur (`maceraMetni(anahtar, { n: 3 })`). Kare döngüsünden yazılan
// metin çağrı anında çevrilir (oyun sırasında dil değişmez). Çoğul gereken yerde tekil/çoğul ayrı anahtardır.

import type { Lang } from "@/data/types";
import { getGameLang } from "./_shared";

type Cift = { tr: string; en: string };

export const MACERA_METIN = {
  // Üst şerit
  puan: { tr: "Puan", en: "Score" },
  can: { tr: "Can", en: "Lives" },
  seri: { tr: "Seri", en: "Streak" },
  bolumSatiri: { tr: "Bölüm {n} • {ad}", en: "Level {n} • {ad}" },
  muzigiAc: { tr: "Müziği aç", en: "Turn music on" },
  muzigiKapat: { tr: "Müziği kapat", en: "Turn music off" },
  // Soru şeridi
  kartinAdiniKir: { tr: "🎯 Harfin adına dokun:", en: "🎯 Touch the card's name:" },
  sesiDinleVur: { tr: "🎯 Sesi dinle, doğru harfe dokun:", en: "🎯 Listen to the sound, touch the right card:" },
  kartiTekrarGoster: { tr: "harfi tekrar göster", en: "show the card again" },
  kartYukarida: { tr: "harf yukarıda", en: "card is above" },
  // Boss göstergeleri
  bulutAdi: { tr: "🌩️ Somurtkan Bulut", en: "🌩️ Grumpy Cloud" },
  isikKaldiBir: { tr: "Bulutun {n} ışığı kaldı", en: "The cloud has {n} light left" },
  isikKaldi: { tr: "Bulutun {n} ışığı kaldı", en: "The cloud has {n} lights left" },
  // Güç rozetleri
  isikRozet: { tr: "✨ Nur {n}s", en: "✨ Light {n}s" },
  // Kontroller
  duraklat: { tr: "Duraklat", en: "Pause" },
  solaYuru: { tr: "Sola yürü", en: "Walk left" },
  sagaYuru: { tr: "Sağa yürü", en: "Walk right" },
  zipla: { tr: "Zıpla", en: "Jump" },
  isikAt: { tr: "Nur ışığı at", en: "Throw light" },
  devamEt: { tr: "Devam Et", en: "Resume" },
  // Pro bölüm
  bolumBasligi: { tr: "{n}. Bölüm", en: "Level {n}" },
  proBolumu: { tr: "{ad} bölümü", en: "{ad} level" },
  // Bölüm seçme
  bolumSec: { tr: "🕌 Bölüm Seç", en: "🏰 Choose a Level" },
  yildizBir: { tr: "{n} yıldız", en: "{n} star" },
  yildiz: { tr: "{n} yıldız", en: "{n} stars" },
  talimat1: { tr: "Sesi dinle, doğru harf bloğuna dokun 🎁", en: "Listen to the sound, tap the right card block 🎁" },
  talimat2: { tr: "◀ ▶ yürü • Zıpla • Camiye ulaş 🕌", en: "◀ ▶ walk • Jump • Reach the castle 🏰" },
  altTalimat: {
    tr: "◀ ▶ yürü • Zıpla • Doğru harfe dokun, ödül kazan, camiye koş! 🕌",
    en: "◀ ▶ walk • Jump • Tap the right card, win a prize, run to the castle! 🏰",
  },
  // Duraklatıldı
  duraklatildi: { tr: "⏸ Duraklatıldı", en: "⏸ Paused" },
  devamIcinDokun: { tr: "Devam için dokun", en: "Tap to continue" },
  // Bölüm tamam
  bolumTamam: { tr: "Bölüm {n} Tamam!", en: "Level {n} Complete!" },
  satoyaUlastin: { tr: "Camiye ulaştın! Puan: {n}", en: "You reached the castle! Score: {n}" },
  altinGuvercin: { tr: "✨🕊️ ALTIN GÜVERCİN buldun! ×{n}", en: "✨🕊️ You found the GOLDEN DOVE! ×{n}" },
  bahceCicek: { tr: "🌸 Bahçende yeni çiçekler açtı!", en: "🌸 New flowers bloomed in your garden!" },
  sonrakiBolum: { tr: "Sonraki Bölüm", en: "Next Level" },
  hepsiniBitirdin: { tr: "🏆 Hepsini bitirdin!", en: "🏆 You finished them all!" },
  bolumler: { tr: "Bölümler", en: "Levels" },
  // Oyun bitti
  oyunBitti: { tr: "Oyun Bitti", en: "Game Over" },
  puanSatiri: { tr: "Puan: {n}", en: "Score: {n}" },
  buluttanDevam: { tr: "🌩️ Buluttan Devam", en: "🌩️ Continue from the Cloud" },
  tekrarDene: { tr: "Tekrar Dene", en: "Try Again" },
  // Pankartlar (oyun sırasında)
  canArti: { tr: "❤️ +1 Can! Süpersin!", en: "❤️ +1 life! Super!" },
  canArtiKisa: { tr: "❤️ +1 Can!", en: "❤️ +1 life!" },
  isikGucu: { tr: "✨ NUR! Dokunduğun canavar güvercin olur 🕊️", en: "✨ LIGHT! Monsters you touch turn into birds 🐦" },
  miknatis: { tr: "🧲 MIKNATIS! Harfler sana gelir", en: "🧲 MAGNET! Cards come to you" },
  puan2x: { tr: "⭐ 2X PUAN!", en: "⭐ 2X POINTS!" },
  dogrusu: { tr: "Doğrusu: {ad} — tekrar gelecek", en: "Answer: {ad} — it will come back" },
  yoruldu: { tr: "💤 Yoruldu! Önce dinle 👂", en: "💤 Sleepy! Listen first 👂" },
  bulutUyandiSoru: { tr: "💤 Bulut uyandı — soru sonra yine gelecek 🔁", en: "💤 The cloud woke up — the question will come back 🔁" },
  bulutUyandi: { tr: "🌩️ SOMURTKAN BULUT uyandı!", en: "🌩️ The GRUMPY CLOUD woke up!" },
  bulutSimsek: { tr: "⚡ Bulut homurdandı: şimşek geliyor!", en: "⚡ The cloud grumbled: lightning is coming!" },
  bulutSonGayret: { tr: "🌪️ Son gayret! Bulut zıplıyor!", en: "🌪️ Last try! The cloud is jumping!" },
  bulutGulumsedi: { tr: "🌈 Somurtkan Bulut gülümsedi!", en: "🌈 The Grumpy Cloud smiled!" },
  gizliBahce: { tr: "🚪 Gizli bahçeyi buldun!", en: "🚪 You found the secret garden!" },
  maceraDevam: { tr: "Maceraya devam! 🏃", en: "Back to the adventure! 🏃" },
  simdiZipla: { tr: "Şimdi doğru harfe zıpla! ⬆️", en: "Now jump to the right card! ⬆️" },
  kartiKacirdin: { tr: "Harfi kaçırdın — tekrar gelecek 🔁", en: "You missed the card — it will come back 🔁" },
  // Tuvale yazılan izler
  tin: { tr: "tın!", en: "ping!" },
  boing: { tr: "BOING!", en: "BOING!" },
  altinArti: { tr: "✨🕊️ ALTIN +25", en: "✨🕊️ GOLD +25" },
  // Bulutun hapşırması (`_bulutCizim.ts`)
  hapsu: { tr: "HAPŞU!", en: "ACHOO!" },
} satisfies Record<string, Cift>;

export type MaceraAnahtar = keyof typeof MACERA_METIN;

/** Bölüm temalarının adları (`THEMES` sırasıyla). */
export const TEMA_ADLARI: ReadonlyArray<Cift> = [
  { tr: "Çayır", en: "Meadow" },
  { tr: "Orman", en: "Forest" },
  { tr: "Sahil", en: "Beach" },
  { tr: "Çöl", en: "Desert" },
  { tr: "Gün Batımı", en: "Sunset" },
  { tr: "Kar", en: "Snow" },
  { tr: "Gece", en: "Night" },
  { tr: "Şeker", en: "Candy" },
  { tr: "Uzay", en: "Space" },
  { tr: "Gökkuşağı", en: "Rainbow" },
];

export function temaAdi(sira: number, dil: Lang = getGameLang()): string {
  const t = TEMA_ADLARI[sira];
  return t ? t[dil === "en" ? "en" : "tr"] : "";
}

/** Seçici: dile göre metni verir, `{ad}` gibi yer tutucuları doldurur. */
export function maceraMetni(
  anahtar: MaceraAnahtar,
  degerler?: Record<string, string | number>,
  dil: Lang = getGameLang(),
): string {
  const g: Cift = MACERA_METIN[anahtar];
  const s = dil === "en" ? g.en : g.tr;
  if (!degerler) return s;
  return s.replace(/\{(\w+)\}/g, (e, k: string) => (k in degerler ? String(degerler[k]) : e));
}
