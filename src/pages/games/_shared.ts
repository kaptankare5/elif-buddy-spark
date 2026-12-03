import { flattenItems } from "@/data/subjects";
import { getUnlockedItemIdSet } from "@/lib/unlock";
import { pickDistractors, sameSound } from "@/lib/confusion";
import { FREE_PLAY_MIN_SEEN, getGameMode } from "@/lib/gameMode";
import { isItemSeen } from "@/lib/gameProgress";
import type { ContentItem, Lang } from "@/data/types";

export function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

const LANG_KEY = "games-lang";

export function getGameLang(): "tr" | "en" {
  try {
    // Oyunlar sayfasından açılan öğrenme oturumu dili URL'de taşır.
    // Böylece çocuk Türkçe seçip oyuna girdiğinde ilk render bile doğru
    // havuzdan kurulur; useEffect bekleyip bir kare İngilizce göstermez.
    const q = new URLSearchParams(window.location.search).get("lang");
    if (q === "en" || q === "tr") return q;
  } catch { /* SSR/test */ }
  try {
    const v = localStorage.getItem(LANG_KEY);
    if (v === "en" || v === "tr") return v;
  } catch { /* ignore */ }
  return "tr";
}

/**
 * Oyun ekranındaki yazı, oyunun diline göre (`getGameLang`). ⚠️ İngilizce kipte oyun ekranı İngilizcedir
 * (kullanıcı Dolu & Boş'ta Türkçe "Hepsini boşalt" gördü; kapı klipleri Yarış, Parti, Uçan Kuş ve Kutu Boşalt'ta
 * da Türkçe yazı gösterdi). Render sırasında çağrılır; kare döngüsünden yazılan metin ANAHTAR tutup render'da çevrilir.
 * Kavram oyunlarının tablosu ayrıdır (`_kavramMetin.ts`).
 */
export function oyunYazisi(tr: string, en: string, dil: Lang = getGameLang()): string {
  return dil === "en" ? en : tr;
}

/**
 * Hem oyun ekranında hem öteki sayfalarda görünen ortak bileşenler için (kutlama, "büyüğüne göster", telafi kartı).
 * Oyun ekranında (`/oyunlar...`) oyun diline uyar; başka sayfada Türkçe kalır (uygulama arayüzü Türkçedir).
 */
export function ekranYazisi(tr: string, en: string): string {
  let oyunda = false;
  try { oyunda = window.location.pathname.startsWith("/oyunlar"); } catch { /* SSR/test */ }
  return oyunda ? oyunYazisi(tr, en) : tr;
}

export function setGameLang(l: Lang) {
  try { localStorage.setItem(LANG_KEY, l); } catch { /* ignore */ }
  try { window.dispatchEvent(new Event("games-lang-change")); } catch { /* ignore */ }
}

export function setGamePremium(_v: boolean) {
  // Premium ayrımı kaldırıldı — no-op (geriye uyum).
}

// Elifbâ oyunları için havuz: yalnızca AÇILMIŞ konu VE bölümlerdeki, emoji
// (Arapça glif) alanı dolu olan itemlar. Böylece oyunlar da derslerle aynı
// aşamalı müfredatı izler — çocuk oyunda henüz öğrenmediği harfle
// karşılaşmaz (bilişsel yük + başarı hissi). `lang` parametresi tutuluyor
// ama Elifbâda tüm içerik Türkçe okunuş etiketiyle geliyor.
//
// ⚠️ SES ŞARTI: oyunların sorusu SESLE sorulur ("şu sesi duy, kapıyı seç").
// Kaydı olmayan öğe soru olamaz — `playItem` tarayıcı TTS'ine düşer, o da
// çoğu cihazda hiç ses çıkarmaz: çocuk kapıyı sessizce görür, ne sorulduğunu
// bilmez. (Test kilidi 1234 ile bütün konular açılınca kayıtsız 90+ öğe
// havuza giriyordu — "bazı sorularda soru sormadı, sadece cevaplar vardı".)
// Kayıtsız öğeler konu sayfasında/Flashcard'da görünmeye devam eder; orada
// soru GÖRSEL sorulur.
//
// ⚠️ SERBEST OYUN (normal mod) FİLTRESİ: orada ipucu halkası hep açık ve
// cevap SRS'e yazılmaz. Harfi İLK KEZ orada görürse, ipucuna basıp doğru
// yapar ve "zaten biliyormuş" ölçümü çöker. Bu yüzden serbest oyun havuzu
// yalnız DAHA ÖNCE GÖRÜLMÜŞ (seen > 0) harflerdir; ilk karşılaşmalar
// süper mod / Test / Flashcard'a aittir. Kullanıcı kararı.
export function gamePool(_lang?: Lang): ContentItem[] {
  const unlockedIds = getUnlockedItemIdSet();
  const hepsi = flattenItems().filter((it) => !!it.emoji && !!it.audio && unlockedIds.has(it.id));
  if (getGameMode() === "super") return hepsi;
  return hepsi.filter((it) => isItemSeen(it));
}

/**
 * Serbest Oyun oynanabilir mi? Havuzda en az FREE_PLAY_MIN_SEEN görülmüş
 * harf olmalı — oyunlar 4 şık gösteriyor, daha azıyla şıklar tekrar eder.
 */
export function freePlaySeenCount(): number {
  const unlockedIds = getUnlockedItemIdSet();
  return flattenItems()
    .filter((it) => !!it.emoji && !!it.audio && unlockedIds.has(it.id) && isItemSeen(it))
    .length;
}

export function canPlayFreeMode(): boolean {
  return freePlaySeenCount() >= FREE_PLAY_MIN_SEEN;
}

export function pickN<T>(arr: T[], n: number): T[] {
  return shuffle(arr).slice(0, Math.min(n, arr.length));
}

/**
 * Oyunlarda hedefin YANINDA görünecek yanlış harfler.
 *
 * Rastgele seçilirse oyun ayrım öğretmez: Elif sorulduğunda ekrana Elif ile
 * hiç benzemeyen harfler gelirse çocuk şekle bakmadan da bulur. Karıştırdığı
 * harf (Lem) ekranda olursa her doğru cevap gerçek bir AYRIM olur ve karışıklık
 * çöze çöze azalır. Önce çocuğun GERÇEKTEN karıştırdıkları (ölçülmüş ısı),
 * sonra a-priori benzerler, sonra rastgele doldurma.
 *
 * `emoji` alanı aynı olanları eleme seçeneği: bazı oyunlar aynı görünen iki
 * öğeyi yan yana koyamaz (çocuk hangisi doğru ayırt edemez).
 */
export function pickWrongs(
  pool: ContentItem[],
  target: ContentItem | null | undefined,
  n: number,
  opts?: { distinctEmoji?: boolean },
): ContentItem[] {
  if (!target) return pickN(pool, n);
  const usable = opts?.distinctEmoji
    ? pool.filter((p) => p.id !== target.id && p.emoji !== target.emoji)
    : pool.filter((p) => p.id !== target.id);
  return pickDistractors(usable, target, n);
}

/**
 * Tahtaya N FARKLI harf koyan oyunlar için (Eşleştirme, Ayıklama, Üçlü, Hafıza):
 * harfler rastgele değil, bir çekirdeğin çevresindeki KARIŞANLARDAN kurulur.
 * Böylece tahtada ج ile ح yan yana bulunur ve her doğru hamle bir ayrımdır.
 */
export function pickCluster(pool: ContentItem[], n: number): ContentItem[] {
  if (pool.length <= n) return shuffle(pool);
  const anchor = pool[Math.floor(Math.random() * pool.length)];
  // Tahtadaki harflerin HİÇBİRİ birbiriyle aynı sesi çalmamalı. "Kutu Boşalt"
  // gibi oyunlarda sorulan harf sesle veriliyor; tahtada aynı sesi çalan iki
  // harf varsa çocuk doğru olanı seçse bile yanlış sayılabiliyor. Çapaya
  // benzememesi yetmez — adaylar BİRBİRİNE de benzememeli, bu yüzden küme
  // teker teker, her adımda kontrol edilerek büyütülür.
  const out: ContentItem[] = [anchor];
  const add = (candidates: ContentItem[]) => {
    for (const c of candidates) {
      if (out.length >= n) return;
      if (out.some((o) => o.id === c.id || sameSound(o, c))) continue;
      out.push(c);
    }
  };
  add(pickWrongs(pool, anchor, n * 3));   // önce karışan harfler (bol aday)
  add(shuffle(pool));                      // kalan boşluğu rastgele doldur
  return shuffle(out);
}
