// SURVIVAL ACADEMY ↔ ÖĞRENME MOTORU köprüsünün ev sahibi tarafı.
//
// Blok oyunu (iframe) ağaçta ya da madende bir soru anı yakalayınca soru
// İSTER; soruyu burada, öteki oyunlarla AYNI kurallarla kurarız:
//  · hedef `pickNextGameItem(gamePool())` — SRS sırası, son sorulanlar elenir,
//    yalnız kaydı olan ve açık öğeler (soru SESLE sorulur);
//  · şık sayısı `sikSayisiIcin` (zorluk + seviye), çeldiriciler `pickWrongs`
//    (aynı konudan, karışanlardan, aynı sesli olan asla);
//  · cevap `recordGameAnswer` (süper modda SRS'e yazılır, karışıklık ısısı
//    her modda), doğru/yanlış sesi `playFeedback` — uygulamanın sesleri.
// Oyunun gördüğü yalnız şık kimlikleri ve kart resimleri; ad YAZILMAZ
// (klasik mod: sesi duy → kartı seç; yazmak harf/sayı kartında cevabı vermek olur).
import type { ContentItem } from "@/data/types";
import { playFeedback, playItem, preloadItems } from "@/lib/audio";
import { araSoruHedefi, enqueueRetryItem, getGameItemLevel, recordGameAnswer } from "@/lib/gameProgress";
import { getGameMode } from "@/lib/gameMode";
import { kartFontunuYukle } from "@/lib/kartYuzu";
import { kartResmi } from "@/lib/kartResmi";
import { sikSayisiIcin } from "@/lib/zorluk";
import { soruIzni, soruSoruldu, soruCevaplandi } from "@/lib/soruTemposu";
import { gamePool, pickWrongs, shuffle } from "./_shared";
import { elifbaDili as getGameLang } from "./_ciftlikDil";

export const SURVIVAL_MESAJ = {
  iste: "endlessmum:survival-soru-iste",
  soru: "endlessmum:survival-soru",
  cevap: "endlessmum:survival-cevap",
  bitti: "endlessmum:survival-soru-bitti",
  sesBitti: "endlessmum:survival-ses-bitti",
  /** Kayıt çalmaya başlıyor: oyun kendi sesini kıssın (kazma/fitil kısa kelimeyi örtüyordu). */
  sesBasladi: "endlessmum:survival-ses-basladi",
  tekrar: "endlessmum:survival-tekrar",
} as const;

export type SoruTuru = "agac" | "dinamit";
export interface SoruDurumu {
  no: number; tur: SoruTuru; sonuc: "dogru" | "yanlis" | null;
  /** Kayıt iki denemede de çalınamadı (ör. tarayıcı izin vermedi): 🔊 "dokun" diye yanıp söner. */
  sesYok?: boolean;
}

interface Aktif { no: number; tur: SoruTuru; hedef: ContentItem; secenekler: ContentItem[]; sesYokGosterildi?: boolean }

/** Cevaptan sonra köşe kutusunun ✅/❌ ile kalma süresi (ms). */
export const SONUC_MS = 1400;

export function survivalSoruYoneticisi(opts: {
  /** Oyuna (iframe) mesaj gönderir. */
  gonder: (veri: Record<string, unknown>) => void;
  /** Köşe kutusunun durumu (null = kutu yok). */
  durum: (d: SoruDurumu | null) => void;
}) {
  let sayac = 0;
  let aktif: Aktif | null = null;
  let sonucZamanlayici: ReturnType<typeof setTimeout> | undefined;

  const temizle = () => {
    aktif = null;
    clearTimeout(sonucZamanlayici);
    opts.durum(null);
  };

  const sor = (a: Aktif, deneme = 1) => {
    opts.gonder({ type: SURVIVAL_MESAJ.sesBasladi, no: a.no });
    let olmadi = false;
    void playItem(a.hedef, { onFail: () => { olmadi = true; } }).then(() => {
      if (aktif?.no !== a.no) return;
      if (olmadi && deneme === 1) { setTimeout(() => { if (aktif?.no === a.no) sor(a, 2); }, 500); return; }
      if (olmadi) opts.durum({ no: a.no, tur: a.tur, sonuc: null, sesYok: true });
      else if (deneme > 1 || a.sesYokGosterildi) opts.durum({ no: a.no, tur: a.tur, sonuc: null });
      a.sesYokGosterildi = olmadi;
      opts.gonder({ type: SURVIVAL_MESAJ.sesBitti, no: a.no });
    });
  };

  async function iste(istekNo: number, tur: SoruTuru, enCok: number, ogretici = false) {
    const cevap = (soru: unknown) => opts.gonder({ type: SURVIVAL_MESAJ.soru, istekNo, soru });
    if (aktif) { cevap(null); return; }
    // 🧠 Soru temposu (`soruTemposu.ts`): izin yoksa soru yok — ağaç/dinamit sorusuz devam eder.
    // Açılış öğreticisinin ağacı (`ogretici`) oturum başı beklemesine takılmaz: çocuğa ilk ağaçta soru gösterilir
    // (kullanıcı, 1 Aralık 2026: "ağaç kessin, soru sorsun"). Öbür bütün istekler tempoya sorar.
    if (!soruIzni(ogretici ? "kapi" : "araya")) { cevap(null); return; }
    const havuz = gamePool(getGameLang());
    const hedef = araSoruHedefi(havuz);
    if (!hedef) { cevap(null); return; }
    const sik = sikSayisiIcin(getGameItemLevel(hedef), Math.max(2, Math.min(4, Math.floor(enCok) || 2)));
    const yanlis = pickWrongs(havuz, hedef, sik - 1, { distinctEmoji: true });
    if (yanlis.length < 1) { cevap(null); return; }
    const secenekler = shuffle([hedef, ...yanlis]);
    preloadItems([hedef]);
    // font inmeden çizilen kart yedek fontla kalırdı (kartFontunuYukle notu)
    await Promise.race([kartFontunuYukle(), new Promise((r) => setTimeout(r, 1500))]);
    const no = ++sayac;
    aktif = { no, tur, hedef, secenekler };
    soruSoruldu();
    clearTimeout(sonucZamanlayici);
    opts.durum({ no, tur, sonuc: null });
    cevap({ no, hedefId: hedef.id, secenekler: secenekler.map((o) => ({ id: o.id, resim: kartResmi(o.emoji ?? "") })) });
    sor(aktif);
  }

  function cevapla(no: number, secilenId: string) {
    const a = aktif;
    if (!a || a.no !== no) return;
    const dogru = secilenId === a.hedef.id;
    recordGameAnswer(a.hedef, dogru, {
      gameId: "survival",
      chosenId: secilenId,
      shownIds: a.secenekler.map((o) => o.id),
      optionCount: a.secenekler.length,
    });
    if (!dogru && getGameMode() === "super") enqueueRetryItem(a.hedef);
    soruCevaplandi(dogru);
    void playFeedback(dogru);
    aktif = null;
    opts.durum({ no, tur: a.tur, sonuc: dogru ? "dogru" : "yanlis" });
    clearTimeout(sonucZamanlayici);
    sonucZamanlayici = setTimeout(() => { if (!aktif) opts.durum(null); }, SONUC_MS);
  }

  return {
    /** iframe'den gelen mesaj (kaynak/köken denetimi çağıranda). */
    mesaj(veri: unknown) {
      const d = veri as { type?: string; istekNo?: number; tur?: SoruTuru; enCok?: number; no?: number; secilenId?: string; ogretici?: boolean };
      if (!d || typeof d.type !== "string") return;
      if (d.type === SURVIVAL_MESAJ.iste && typeof d.istekNo === "number")
        void iste(d.istekNo, d.tur === "dinamit" ? "dinamit" : "agac", d.enCok ?? 4, d.ogretici === true);
      else if (d.type === SURVIVAL_MESAJ.cevap && typeof d.no === "number" && typeof d.secilenId === "string")
        cevapla(d.no, d.secilenId);
      else if (d.type === SURVIVAL_MESAJ.bitti && typeof d.no === "number") { if (aktif?.no === d.no) temizle(); }
      else if (d.type === SURVIVAL_MESAJ.tekrar && typeof d.no === "number") { if (aktif?.no === d.no) sor(aktif); }
    },
    /** Köşedeki 🔊 düğmesi. */
    tekrarDinlet() { if (aktif) sor(aktif); },
    kapat() { clearTimeout(sonucZamanlayici); aktif = null; },
  };
}
