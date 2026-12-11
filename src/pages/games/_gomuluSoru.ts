// GÖMÜLÜ OYUN ↔ ÖĞRENME MOTORU köprüsünün ev sahibi tarafı (genel; ilk kullanan Ray Koşusu, `/oyunlar/raylar`).
// Endless Mum'daki aynı adlı dosyanın Elif Ba uyarlaması (dil `elifbaDili`, şık tamamlama Elif Ba'nın çeldirici kurallarıyla).
//
// Kalıp `_survivalSoru.ts`: iframe'deki oyun soru İSTER, soruyu burada öteki oyunlarla AYNI kurallarla kurarız (hedef
// `araSoruHedefi`, çeldiriciler `pickWrongs`, cevap `recordGameAnswer`, tempo `soruIzni` / `soruSoruldu` / `soruCevaplandi`, ses
// `playItem` / `playFeedback`). Oyun yalnız şık kimliklerini ve kart resimlerini görür; harfin adı ekrana YAZILMAZ. Kart resmi
// `kartResmi(emoji)`: Elif Ba'nın kart yazı tipiyle (Amiri Quran) çizilmiş, mürekkebi ölçülüp karta sığdırılmış glif (Survival gibi).
//
// Mesaj adları Survival'ınkiyle aynı biçimde, ön ek oyunun adı (`endlessmum:<onek>-…`); ortak adların anlamı aynıdır. Survival'dan
// farklar (koşu oyunu soruyu bölgeye varmadan HAZIRLAR, bölgede eşzamanlı AÇAR):
//  · `soru-iste` `hazirla: true` taşırsa soru yalnız hazırlanır: hedef ve şıklar seçilir, "soruldu" SAYILMAZ, ses ÇALINMAZ. Oyun
//    `soru-ac {no}` deyince sayılır ve kelime çalınır. `hazirla` yoksa Survival gibi istek = hazırla + aç.
//  · Şık sayısı: oyunun istediği kadar (`enCok`, 2..4; `sikSayisi` verilmezse). `tamSik`: pickWrongs az verirse aynı havuzdan farklı
//    resimli kartlarla tamamlanır (üç şeritli koşu tam üç şık ister); tamamlanamazsa soru yok.
//  · `son-tekrar`: son CEVAPLANAN kartın kelimesi bir kez daha (yanlıştan sonra; kayıt yok). `izin-iste {kaynak}` → `izin`.
//  · `ses-bitti` iki denemede de çalınamadıysa `sesYok: true` taşır (oyun kendi hoparlör balonunu attırır).
// Kaynak/köken denetimi çağıranda (sayfa: `event.source === iframe`, `event.origin === location.origin`).
import type { ContentItem } from "@/data/types";
import { playFeedback, playItem, preloadItems } from "@/lib/audio";
import { araSoruHedefi, enqueueRetryItem, getGameItemLevel, recordGameAnswer } from "@/lib/gameProgress";
import { getGameMode } from "@/lib/gameMode";
import { kartFontunuYukle } from "@/lib/kartYuzu";
import { kartResmi } from "@/lib/kartResmi";
import { sameSound } from "@/lib/confusion";
import { soruIzni, soruSoruldu, soruCevaplandi } from "@/lib/soruTemposu";
import { gamePool, pickWrongs, shuffle } from "./_shared";
import { elifbaDili as getGameLang } from "./_ciftlikDil";

export function gomuluMesaj(onek: string) {
  const p = `endlessmum:${onek}`;
  return {
    hazir: `${p}-ready`, hata: `${p}-error`,
    iste: `${p}-soru-iste`, soru: `${p}-soru`, ac: `${p}-soru-ac`, cevap: `${p}-cevap`, bitti: `${p}-soru-bitti`,
    sesBasladi: `${p}-ses-basladi`, sesBitti: `${p}-ses-bitti`, tekrar: `${p}-tekrar`, sonTekrar: `${p}-son-tekrar`,
    izinIste: `${p}-izin-iste`, izin: `${p}-izin`,
  } as const;
}

/** Oyuna giden şık: kimlik + resim adresi YA DA büyük yazı/glif (`yazi`; Elif Ba gibi glif şıkları için). */
export interface GomuluSecenek { id: string; resim?: string; yazi?: string }

interface Soru { no: number; hedef: ContentItem; secenekler: ContentItem[]; sesYokGosterildi?: boolean }

/**
 * Motor az yanlış şık verirse eksikler AYNI havuzdan tamamlanır, ama Elif Ba'nın çeldirici kuralları korunur (`pickDistractors`):
 * hedefle AYNI SESİ çalan öğe asla (sorunun iki doğru cevabı olurdu), hedefin çeldirici kısıtı (`distractorKey`, ör. aynı harfin
 * harekeleri) SESSİZCE DÜŞMEZ: tamamlayan aday da aynı kısıtı taşır. Glifi aynı (emoji) olan da girmez. Yetmezse null: soru yok
 * (üç şeritli koşu tam üç şık ister; kısıtı gevşetip ölçülen ekseni bozmaktansa o bölge sorusuz geçer).
 */
export function sikTamamla(havuz: ContentItem[], hedef: ContentItem, yanlis: ContentItem[], gereken: number): ContentItem[] | null {
  // Glifi aynı iki çeldirici de olmaz (ölçüldü: د sorusunda iki ayrı ذ öğesi aynı panoyu iki kez gösteriyordu): ilk görünen kalır.
  const out: ContentItem[] = [];
  for (const o of yanlis) if (o.emoji !== hedef.emoji && !out.some((x) => x.id === o.id || x.emoji === o.emoji)) out.push(o);
  if (out.length >= gereken) return out.slice(0, gereken);
  const aday = hedef.distractorKey ? havuz.filter((o) => o.distractorKey === hedef.distractorKey) : havuz;
  for (const c of shuffle(aday.filter((o) => o.id !== hedef.id))) {
    if (out.length >= gereken) break;
    if (c.emoji === hedef.emoji || sameSound(hedef, c) || out.some((o) => o.id === c.id || o.emoji === c.emoji)) continue;
    out.push(c);
  }
  return out.length >= gereken ? out : null;
}

export function gomuluSoruYoneticisi(opts: {
  /** Mesaj ön eki (oyunun adı): "raylar" → `endlessmum:raylar-…`. */
  onek: string;
  /** İlerleme kaydındaki oyun kimliği (`recordGameAnswer` → gameId). */
  gameId: string;
  /** Oyuna (iframe) mesaj gönderir. */
  gonder: (veri: Record<string, unknown>) => void;
  /** Havuz (verilmezse `gamePool(getGameLang())`). `sik`: istenen şık sayısı. */
  havuz?: (sik: number) => ContentItem[];
  /** Şık sayısı (kartın seviyesi, oyunun istediği üst sınır) → kaç şık. Verilmezse oyunun istediği kadar. */
  sikSayisi?: (seviye: number, tavan: number) => number;
  /** Tam şık: motor az çeldirici verirse havuzdan tamamla; tamamlanamazsa soru yok. */
  tamSik?: boolean;
  /** Şık görseli (verilmezse `kartResmi(emoji)`). */
  gorsel?: (it: ContentItem) => Omit<GomuluSecenek, "id">;
  /** Cevap kaydedildikten sonra (oyuna özgü sayaçlar). */
  cevaplandi?: (hedef: ContentItem, dogru: boolean) => void;
}) {
  const M = gomuluMesaj(opts.onek);
  let sayac = 0;
  let hazir: Soru | null = null;
  let aktif: Soru | null = null;
  let son: ContentItem | null = null;
  let kapali = false;

  const sor = (a: Soru, deneme = 1) => {
    opts.gonder({ type: M.sesBasladi, no: a.no });
    let olmadi = false;
    void playItem(a.hedef, { onFail: () => { olmadi = true; } }).then(() => {
      if (aktif?.no !== a.no) return;
      if (olmadi && deneme === 1) { setTimeout(() => { if (aktif?.no === a.no) sor(a, 2); }, 500); return; }
      a.sesYokGosterildi = olmadi;
      opts.gonder({ type: M.sesBitti, no: a.no, ...(olmadi ? { sesYok: true } : {}) });
    });
  };

  const disari = (s: Soru): { no: number; hedefId: string; secenekler: GomuluSecenek[] } => ({
    no: s.no,
    hedefId: s.hedef.id,
    secenekler: s.secenekler.map((o) => ({ id: o.id, ...(opts.gorsel ? opts.gorsel(o) : { resim: kartResmi(o.emoji ?? "") }) })),
  });

  const ac = (s: Soru) => {
    hazir = null;
    aktif = s;
    soruSoruldu();
    sor(s);
  };

  async function iste(istekNo: number, enCok: number, yalnizHazirla: boolean) {
    const cevap = (soru: unknown) => opts.gonder({ type: M.soru, istekNo, soru });
    if (aktif) { cevap(null); return; }
    // açılmamış hazır soru varsa YENİ seçim yapılmaz (motorun seçimi tekrar kuyruğundan kart çıkarır; kart kaybolmasın)
    if (hazir) { const h = hazir; if (!yalnizHazirla) ac(h); cevap(disari(h)); return; }
    // hazırlanan soru henüz sorulmadı: izin açılışta (oyun "araya"yı `izin-iste` ile sorar); tek adımlı istek Survival gibi tempoya sorar
    if (!yalnizHazirla && !soruIzni("araya")) { cevap(null); return; }
    const tavan = Math.max(2, Math.min(4, Math.floor(enCok) || 3));
    const havuz = opts.havuz ? opts.havuz(tavan) : gamePool(getGameLang());
    const hedef = araSoruHedefi(havuz);
    if (!hedef) { cevap(null); return; }
    const sik = Math.max(2, Math.min(tavan, Math.floor(opts.sikSayisi ? opts.sikSayisi(getGameItemLevel(hedef), tavan) : tavan) || 2));
    const ilk = pickWrongs(havuz, hedef, sik - 1, { distinctEmoji: true });
    const yanlis = opts.tamSik ? sikTamamla(havuz, hedef, ilk, sik - 1) : ilk;
    if (!yanlis || yanlis.length < 1) { cevap(null); return; }
    const secenekler = shuffle([hedef, ...yanlis]);
    preloadItems([hedef]);
    // font inmeden çizilen kart yedek fontla kalırdı (kartFontunuYukle notu)
    await Promise.race([kartFontunuYukle(), new Promise((r) => setTimeout(r, 1500))]);
    if (kapali || aktif || hazir) { cevap(null); return; }
    const s: Soru = { no: ++sayac, hedef, secenekler };
    if (yalnizHazirla) hazir = s;
    else ac(s);
    cevap(disari(s));
  }

  function cevapla(no: number, secilenId: string) {
    const a = aktif;
    if (!a || a.no !== no) return;
    const dogru = secilenId === a.hedef.id;
    recordGameAnswer(a.hedef, dogru, {
      gameId: opts.gameId,
      chosenId: secilenId,
      shownIds: a.secenekler.map((o) => o.id),
      optionCount: a.secenekler.length,
    });
    if (!dogru && getGameMode() === "super") enqueueRetryItem(a.hedef);
    soruCevaplandi(dogru);
    void playFeedback(dogru);
    son = a.hedef;
    aktif = null;
    try { opts.cevaplandi?.(a.hedef, dogru); } catch { /* oyuna özgü sayaç */ }
  }

  return {
    /** Gelen mesaj bu oyunun mu (ön ek). */
    bizim: (veri: unknown) => typeof (veri as { type?: unknown })?.type === "string" && (veri as { type: string }).type.startsWith(`endlessmum:${opts.onek}-`),
    /** iframe'den gelen mesaj (kaynak/köken denetimi çağıranda). */
    mesaj(veri: unknown) {
      if (kapali) return;
      const d = veri as { type?: string; istekNo?: number; enCok?: number; no?: number; secilenId?: string; hazirla?: boolean; kaynak?: string };
      if (!d || typeof d.type !== "string") return;
      if (d.type === M.iste && typeof d.istekNo === "number") void iste(d.istekNo, d.enCok ?? 3, d.hazirla === true);
      else if (d.type === M.ac && typeof d.no === "number") { if (!aktif && hazir?.no === d.no) ac(hazir); }
      else if (d.type === M.cevap && typeof d.no === "number" && typeof d.secilenId === "string") cevapla(d.no, d.secilenId);
      else if (d.type === M.bitti && typeof d.no === "number") {
        if (aktif?.no === d.no) aktif = null;
        if (hazir?.no === d.no) hazir = null;
      } else if (d.type === M.tekrar && typeof d.no === "number") { if (aktif?.no === d.no) sor(aktif); }
      else if (d.type === M.sonTekrar) { if (son) void playItem(son); }
      else if (d.type === M.izinIste) {
        const kaynak = d.kaynak === "araya" ? "araya" : "kapi";
        opts.gonder({ type: M.izin, kaynak: d.kaynak ?? kaynak, izin: soruIzni(kaynak) });
      }
    },
    /** Açık sorunun kelimesini yeniden çal (sayfadaki düğme için; şimdilik oyunun kendi balonu var). */
    tekrarDinlet() { if (aktif) sor(aktif); },
    kapat() { kapali = true; aktif = null; hazir = null; },
  };
}
