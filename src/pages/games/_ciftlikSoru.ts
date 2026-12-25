// 🌾 KELİME ÇİFTLİĞİ ↔ ÖĞRENME MOTORU köprüsü.
//
// Soru öteki oyunlarla AYNI kurallarla kurulur (`_survivalSoru.ts` ile aynı):
//  · hedef `pickNextGameItem(gamePool())` — SRS sırası, son sorulanlar elenir,
//    yalnız kaydı olan ve açık öğeler (soru SESLE sorulur);
//  · şık sayısı `sikSayisiIcin` (zorluk + seviye), çeldiriciler `pickWrongs`
//    (aynı konudan, karışanlardan; aynı sesli olan asla);
//  · cevap `recordGameAnswer` (süper modda SRS'e yazılır, karışıklık ısısı her
//    modda), yanlışta süper modda `enqueueRetryItem`, ses `playFeedback`.
// Kartın ADI YAZILMAZ (klasik mod: sesi duy → resmi seç).
//
// ⚠️ ŞIKLAR SES BİTMEDEN AÇILMAZ (Macera'nın kabarcık dersi — ölçülmüştü:
// 33 sorunun 33'ü kazara cevaplanıyordu). Açılış = max(şıkların belirmesi,
// sesin bitişi + BAKIŞ); ses hiç bitmezse en geç AZAMI. "🔊 Dinle" tekrarı
// çalan sesi keser — yalnız EN SON çalışın bitişi sayılır (`sesNo`).
// ⚠️ BEKLEME KISA, KORUMA DOKUNUŞTA (kullanıcı: *"maden kazarken soruya 2 sn basamıyoruz,
// çok sinir bozucu; ama parmağımız oradaysa o da sorun"*). Ölçüldü: görünme → açılış 1.54 sn
// (tarayıcı), telefonda ses gecikmesiyle ~2 sn. Uzun bekleme kazara cevabı TEK BAŞINA
// önlemiyordu; asıl koruma iki kural: (1) TAZE DOKUNUŞ — yalnız şıklar AÇILDIKTAN SONRA
// başlayan basış sayılır (`tazeDokunusMu`), soruyu açan vuruşta basılı kalan parmak cevap
// veremez; (2) kart sırası eylem düğmesinin ÜSTÜNDE durur, düğmeye art arda vuran çocuğun
// parmağı karta değil (o an kapalı) tuvale düşer. Bu ikisiyle bakış payı 600 → 150 ms,
// süzülme 800 → 400 ms indi: çocuk kelimeyi duyar duymaz seçebilir.
import type { ContentItem, Lang } from "@/data/types";
import { flattenItems } from "@/data/subjects";
import { hasRecording, playFeedback, playItem, preloadItems } from "@/lib/audio";
import { araSoruHedefi, enqueueRetryItem, getGameItemLevel, recordGameAnswer } from "@/lib/gameProgress";
import { getGameMode } from "@/lib/gameMode";
import { sikSayisiIcin } from "@/lib/zorluk";
import { gamePool, pickWrongs, shuffle } from "./_shared";
import { vurulanHavuz } from "./_kutsalSoru";
import { elifbaDili as getGameLang } from "./_ciftlikDil";

export const OYUN_ID = "ciftlik";
/** Kartların ekrana süzülme süresi (ms) — bu bitmeden şık açılmaz. */
export const SORU_CIKIS_MS = 400;
/** Ses bittikten sonra şıklara bakma payı (ms). */
export const SORU_BAKIS_MS = 150;
/** Ses hiç bitmezse (kayıt inmedi vb.) en geç bu sürede açılır (ms). */
export const SORU_AZAMI_MS = 2500;
/** Cevaptan sonra sonucun ekranda kalma süresi (ms). */
export const SORU_SONUC_MS = 1700;

export interface CiftlikSorusu { hedef: ContentItem; secenekler: ContentItem[] }

/** Şıklar ne zaman açılır? Saf işlev — bekçi bunu sınar. */
export function soruAcikMi(o: { simdi: number; baslangic: number; sesBitis: number | null }): boolean {
  if (o.simdi - o.baslangic >= SORU_AZAMI_MS) return true;
  if (o.sesBitis === null) return false;
  return o.simdi - o.baslangic >= SORU_CIKIS_MS && o.simdi - o.sesBitis >= SORU_BAKIS_MS;
}

/**
 * TAZE DOKUNUŞ: basış ancak şıklar açıldıktan SONRA başladıysa cevaptır. Soruyu açan vuruşta
 * basılı kalan (ya da kilitliyken basılan) parmak kalktığında cevap sayılmaz.
 */
export function tazeDokunusMu(basma: number, acilis: number | null): boolean {
  return acilis !== null && basma >= acilis;
}

/** Soru kur; havuz yetmezse null (oyun soru olmadan sürer). */
export function soruKur(lang: Lang = getGameLang(), enCok = 4): CiftlikSorusu | null {
  const havuz = vurulanHavuz("ciftlik", gamePool(lang));
  const hedef = araSoruHedefi(havuz);
  if (!hedef) return null;
  const sik = sikSayisiIcin(getGameItemLevel(hedef), Math.max(2, Math.min(4, enCok)));
  const yanlis = pickWrongs(havuz, hedef, sik - 1, { distinctEmoji: true });
  if (yanlis.length < 1) return null;
  preloadItems([hedef]);
  return { hedef, secenekler: shuffle([hedef, ...yanlis]) };
}

/** Cevabı yaz + doğru/yanlış sesi. Doğruysa true. */
export function cevapYaz(s: CiftlikSorusu, secilenId: string): boolean {
  const dogru = secilenId === s.hedef.id;
  recordGameAnswer(s.hedef, dogru, {
    gameId: OYUN_ID,
    chosenId: secilenId,
    shownIds: s.secenekler.map((o) => o.id),
    optionCount: s.secenekler.length,
  });
  if (!dogru && getGameMode() === "super") enqueueRetryItem(s.hedef);
  void playFeedback(dogru);
  return dogru;
}

/**
 * Soru sesini çalar; ilk deneme başarısızsa (WebView `play()` reddi) bir kez
 * daha dener. Sonuç: çalındı mı.
 */
export async function soruSesiCal(s: CiftlikSorusu): Promise<boolean> {
  for (let deneme = 1; deneme <= 2; deneme++) {
    let olmadi = false;
    await playItem(s.hedef, { onFail: () => { olmadi = true; } });
    if (!olmadi) return true;
    if (deneme === 1) await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

/**
 * KELİMEYİ BAĞLAMDA DUYMA: havuç toplayınca "carrot". Ürünün simgesiyle aynı
 * resmi taşıyan, seçili dildeki, KAYDI OLAN müfredat kartı. SRS'e yazılmaz —
 * soru değil, maruz kalma. Yoksa null (sessiz).
 */
const _kelimeOnbellek = new Map<string, ContentItem | null>();
export function urunKelimesi(ikon: string, lang: Lang = getGameLang()): ContentItem | null {
  const k = `${lang}|${ikon}`;
  if (_kelimeOnbellek.has(k)) return _kelimeOnbellek.get(k) ?? null;
  const it = flattenItems().find((i) => i.lang === lang && i.emoji === ikon && hasRecording(i)) ?? null;
  _kelimeOnbellek.set(k, it);
  return it;
}
