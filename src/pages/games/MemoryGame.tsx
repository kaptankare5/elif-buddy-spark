import { currentGameTitle } from "./gameCopy";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { EmojiView } from "@/components/EmojiView";
import { PageHeader } from "@/components/PageHeader";
import { useTamEkranYasami } from "@/hooks/useTamEkranYasami";
import { InGameQuiz } from "@/components/InGameQuiz";
import { soruIzni, soruSoruldu } from "@/lib/soruTemposu";
import { playItem, playFeedback } from "@/lib/audio";
import { cn } from "@/lib/utils";
import { useGameMode } from "@/lib/gameMode";
import { tahtaBoyu } from "@/lib/zorluk";
import { useOyunSonu } from "@/lib/oyunSonucu";
import { useOyunOturumu } from "@/lib/oyunOturumu";
import { gamePool, getGameLang, oyunYazisi, pickCluster, shuffle } from "./_shared";
import { recordGameAnswer } from "@/lib/gameProgress";
import type { ContentItem } from "@/data/types";
import { sfx, titre } from "@/lib/juice";
import { HAFIZA_CSS, HafizaSahne, KartArka } from "./_hafizaSahne";

/**
 * `variant` bir çiftin İKİ YÜZÜdür.
 *
 * SÜPER ÖĞRENME'de (kullanıcı fikri) çift artık iki AYNI glif değil,
 * **ses ↔ resim**tir: "a" kartı harfin GLİFİni gösterir (sessiz), "b" kartı
 * 🔊 simgesidir ve açılınca harfin GERÇEK KAYDINI çalar. Çocuk sesi duyup
 * o harfin nerede olduğunu bulmak zorunda kalır — Kur'an okurken kullandığı
 * eşleştirmenin ta kendisi. Normal (eğlence) modda eski hâli korunur.
 */
interface Card { uid: string; item: ContentItem; flipped: boolean; matched: boolean; variant: "a" | "b"; }

function buildBoard(pairs: number): Card[] {
  const items = pickCluster(gamePool(), pairs);
  const cards: Card[] = [];
  items.forEach((it) => {
    cards.push({ uid: `${it.id}-a`, item: it, flipped: false, matched: false, variant: "a" });
    cards.push({ uid: `${it.id}-b`, item: it, flipped: false, matched: false, variant: "b" });
  });
  return shuffle(cards);
}

const PAIRS = 6;

/**
 * Zorluğa göre çift sayısı: Kolay 4, Orta 6, Zor 8.
 *
 * ⚠️ ÇİFT SAYIYA YUVARLANIR: `tahtaBoyu` tek sayı döndürebiliyor (Kolay'da 5)
 * ve ızgara 3 sütunlu — 10 kart 3+3+3+1 diziliyor, son satırda tek kart
 * kalınca tahta bozuk görünüyor.
 * ⚠️ AŞAĞI yuvarlanır, en yakına DEĞİL: `Math.round(5/2)*2` altı veriyor,
 * yani Kolay ile Orta AYNI tahtayı alıyordu (ölçüldü: 6 · 6 · 8) ve zorluk
 * bu oyunda hiçbir şey değiştirmiyordu.
 */
function ciftSayisi(tur = 0): number {
  // ⚠️ H-2 TUR ZİNCİRİ: Kolay'da 4 çiftle tahta 22 SANİYEDE bitiyordu ve
  // sonrası boştu. Her turda bir çift eklenir; oturum 22 saniye değil birkaç
  // dakika sürer. Tavan 10 — türün kuralı "kart sayısı çocuğun çalışma
  // belleğine göre", sonsuz büyüyen tahta hafıza oyunu olmaktan çıkar.
  const taban = Math.max(4, Math.floor(tahtaBoyu(PAIRS, 4, 8) / 2) * 2);
  return Math.min(10, taban + tur);
}

/** ⚠️ H-1 YILDIZ: kusursuz oyun = çift sayısı kadar hamle. 1.5 katına kadar
 *  3 yıldız, 2 katına kadar 2, sonrası 1. "Bitirdim" ile "iyi bitirdim" ayrı. */
function yildiz(hamle: number, cift: number): number {
  if (hamle <= cift * 1.5) return 3;
  if (hamle <= cift * 2.2) return 2;
  return 1;
}

/**
 * Izgara: 12 karta kadar 3 sütun (kart büyük), fazlasında 4 sütun.
 * ⚠️ Genişlik YÜKSEKLİKLE de sınırlanır: 360×640 telefonda 3 sütunlu 12 kart dar ekranda
 * aşağı taşmasın. `UST_PAY` başlık + sayaç kutularının kabaca yüksekliğidir (süper modda
 * yönerge satırı eklenir); kart boyu = (kalan yükseklik − satır boşlukları) / satır.
 */
const IZGARA_BOSLUK = 10;   // gap-2.5
const UST_PAY = 196;
const SUPER_PAY = 56;
function izgaraStili(kartSayisi: number, superMi: boolean): CSSProperties {
  const sutun = kartSayisi <= 12 ? 3 : 4;
  const satir = Math.max(1, Math.ceil(kartSayisi / sutun));
  const pay = UST_PAY + (superMi ? SUPER_PAY : 0) + (satir - 1) * IZGARA_BOSLUK;
  const kart = `((100dvh - ${pay}px) / ${satir})`;
  return {
    gridTemplateColumns: `repeat(${sutun}, minmax(0, 1fr))`,
    maxWidth: `max(240px, calc(${kart} * ${sutun} + ${(sutun - 1) * IZGARA_BOSLUK}px))`,
  };
}

const MemoryGame = () => {
  // Tam ekran düğmesi başlıkta (kullanıcı, 21 Aralık 2026: her oyunda isteyen tam ekran oynasın). Çıkınca kapanır.
  useTamEkranYasami();
  const [mode] = useGameMode();
  const isSuper = mode === "super";
  /** Gecikmeli işler oturuma bağlı: "Tekrar" ve yeni tahta eski zamanlayıcıları ve bekleyen sesi iptal eder. */
  const oturum = useOyunOturumu();
  const [tur, setTur] = useState(0);
  const [cards, setCards] = useState<Card[]>(() => buildBoard(ciftSayisi(0)));
  /**
   * ⚠️ EŞLEŞME BİR OLAYDI AMA GÖRÜNMÜYORDU: tutturulan çift sessizce
   * `opacity-60`'a düşüyordu — oyunun EN İYİ anı en sönük geri bildirimi
   * alıyordu. Artık çift bir kez "pop" yapıyor. Iska ise SARSILIYOR ama
   * hafifçe: burada ıska konumu unutmaktır, harfi bilmemek değil (ses
   * katmanında da aynı ilke: `titre("hafif")`, "hata" değil).
   */
  const [popUid, setPopUid] = useState<string[]>([]);
  const [sarsUid, setSarsUid] = useState<string[]>([]);
  /** `will-change` yalnız dönüş sürerken: yüzü değişen kartlar ~450 ms "dönüyor" sayılır. */
  const [donenUid, setDonenUid] = useState<string[]>([]);
  const donenZaman = useRef<Map<string, number>>(new Map());
  const oncekiAcik = useRef<Record<string, boolean>>({});
  const [first, setFirst] = useState<Card | null>(null);
  const [busy, setBusy] = useState(false);
  const [moves, setMoves] = useState(0);
  const eslesmeSeri = useRef(0);
  const [showQuiz, setShowQuiz] = useState(false);
  const matchCountRef = useRef(0); // normal modda 3 eşleşmede 1 gerçek test
  /** Süper modda kartlar ses↔resim çifti olur (yukarıdaki nota bak). */
  const sesliEslestirme = isSuper;
  /**
   * Hangi SES kartları daha önce açıldı?
   *
   * ⚠️ İLERLEME SAYIMININ ANAHTARI (kullanıcı kuralı): seviye yalnız çocuk
   * bir harfin SES kartını İLK DEFA açıp doğru resmi bulduğunda artar.
   * Gerekçe: o an gerçek bir geri getirme yaşanır — sesi duyar, o harfin
   * hangi karede olduğunu HATIRLAMAK zorundadır (resmi daha önce açıp
   * yerini öğrenmiştir). TERSİ SAYILMAZ: önce resmi açıp sonra sesi bulmak
   * yalnızca konum hafızasıdır, harf bilgisi gerektirmez. İkinci ve sonraki
   * açılışlar da sayılmaz — kart artık bilinen bir yerdedir.
   */
  const acilanSesler = useRef<Set<string>>(new Set());
  /**
   * Bu denemede AÇILAN İLK KART, daha önce hiç açılmamış bir SES kartı mıydı?
   * ⚠️ Bunu ayrı tutmak ŞART: kartı açar açmaz `acilanSesler`e eklediğimiz
   * için eşleşme anında "daha önce açılmış mıydı" sorusu artık cevaplanamaz.
   */
  const ilkKartYeniSes = useRef(false);

  /** H-2: aynı oturumda bir sonraki tahta — bir çift daha büyük. */
  const sonrakiTur = () => {
    oturum.yeniOturum();
    setPopUid([]); setSarsUid([]); setDonenUid([]); donenZaman.current.clear();
    const t = tur + 1;
    setTur(t);
    setCards(buildBoard(ciftSayisi(t))); setFirst(null); setBusy(false); setMoves(0);
    matchCountRef.current = 0; setShowQuiz(false); acilanSesler.current = new Set();
    eslesmeSeri.current = 0;
  };

  const won = useMemo(() => cards.length > 0 && cards.every((c) => c.matched), [cards]);
  const ciftAdet = cards.length / 2;
  /**
   * ⚠️ REKOR **HAMLE DEĞİL TAHTA SAYISI** — ölçüldü, hamle rekoru bu oyunda
   * ADALETSİZ: `sonrakiTur` her turda tahtayı bir çift büyütüyor (4 → 10) ve
   * daha çok çift zorunlu olarak daha çok hamle demek. Yani 1. turun rekoru
   * (4 çift, ~6 hamle) asla kırılamıyordu; çocuk 9 çiftlik tahtayı kusursuz
   * bitirse bile kart ona "rekorun 6" diyordu — en iyi oynadığı turda
   * başarısız hissettiriliyordu. Tahta sayısı ise boyuttan bağımsız
   * karşılaştırılabilir ve oturum uzunluğunu ölçer. Tek tahtanın KALİTESİ
   * zaten ⭐ ile gösteriliyor, o iş rekorun işi değil.
   */
  const rapor = useOyunSonu("memory", won, tur + 1, { yon: "yuksek", birim: "tahta" });

  const reset = () => {
    oturum.yeniOturum();
    setPopUid([]); setSarsUid([]); setDonenUid([]); donenZaman.current.clear();
    eslesmeSeri.current = 0;
    setTur(0);
    setCards(buildBoard(ciftSayisi(0))); setFirst(null); setBusy(false); setMoves(0);
    matchCountRef.current = 0; setShowQuiz(false); acilanSesler.current = new Set();
  };

  /** Bu kart harfin SESİNİ mi taşıyor? (süper modda "b" yüzü) */
  const sesKarti = (c: Card) => sesliEslestirme && c.variant === "b";

  /**
   * ⚠️ SES BEKLENİR AMA TAHTAYI KİLİTLEYEMEZ.
   *
   * `await playItem(...)` kaydı yüklenemeyen bir öğede reddedebiliyor ya da
   * hiç çözülmeyebiliyor. Burada bu ölümcüldü: `flip` içinde await'in
   * ardından `setFirst(c)` ve `setBusy(false)` var — ses takılırsa ilk kart
   * hiç kaydedilmiyor, `busy` açık kalıyor ve TAHTA DONUYOR. Aynı tuzağa
   * tanıtım kartında da düşmüştük. Hata yutulur, akış devam eder.
   */
  const sesCal = async (it: ContentItem) => {
    try { await playItem(it); } catch { /* kayıt çalmasa da oyun aksamaz */ }
  };

  /**
   * Kimlik listesine kısa süreli ekle: her çağrı KENDİ zamanlayıcısıyla yalnız kendi kimliklerini
   * siler (950 ms içinde gelen ikinci eşleşme ilk çiftin sınıfını erken silmesin).
   */
  const geciciEkle = (set: (f: (u: string[]) => string[]) => void, ids: string[], ms: number) => {
    set((u) => [...u.filter((x) => !ids.includes(x)), ...ids]);
    oturum.zamanla(() => set((u) => u.filter((x) => !ids.includes(x))), ms);
  };

  const flip = async (c: Card) => {
    if (busy || c.flipped || c.matched) return;
    const j = oturum.jeton();
    sfx("kaydir");   // kart çevirme — dokunuşun karşılığı olsun
    const updated = cards.map((x) => x.uid === c.uid ? { ...x, flipped: true } : x);
    setCards(updated);

    if (!first) {
      setBusy(true);
      // Ses↔resim modunda GLİF kartı SESSİZ açılır — sesi çalmak cevabı
      // vermek olurdu. Yalnız 🔊 kartı harfin kaydını çalar.
      if (!sesliEslestirme || sesKarti(c)) await sesCal(c.item);
      if (!oturum.gecerli(j)) return;
      // Sayım bayrağını EKLEMEDEN ÖNCE oku (yukarıdaki nota bak).
      ilkKartYeniSes.current = sesKarti(c) && !acilanSesler.current.has(c.uid);
      if (sesKarti(c)) acilanSesler.current.add(c.uid);
      setFirst(c);
      setBusy(false);
      return;
    }
    setMoves((m) => m + 1);
    setBusy(true);
    if (sesKarti(c)) acilanSesler.current.add(c.uid);
    const isMatch = first.item.id === c.item.id;
    if (sesliEslestirme) {
      // ⚠️ YALNIZ GERÇEK GERİ GETİRME SAYILIR (yukarıdaki nota bak):
      // ilk kart SES kartıysa, o ses İLK DEFA açılmışsa ve eşleşme
      // tutmuşsa. Yanlış eşleşme SRS'e YAZILMAZ: hafıza oyununda ıska
      // çoğu zaman konumu unutmaktır, harfi bilmemek değil — buna −2
      // seviye yazmak ölçtüğümüz şeyi bozar.
      if (ilkKartYeniSes.current && isMatch) {
        recordGameAnswer(c.item, true, { chosenId: c.item.id });
      }
      ilkKartYeniSes.current = false;
    }
    if (isMatch) {
      // Eşleşme serisi: arka arkaya tutturunca ses tizleşir.
      sfx("topla", { seri: eslesmeSeri.current++ });
      titre("basari");
      setCards((cs) => cs.map((x) => x.item.id === c.item.id ? { ...x, matched: true, flipped: true } : x));
      geciciEkle(setPopUid, [first.uid, c.uid], 950);
      await sesCal(c.item);
      if (!oturum.gecerli(j)) return;
      setFirst(null); setBusy(false);
      if (!isSuper) {
        matchCountRef.current += 1;
        // 🧠 Ara sınav oyunu keser: uygulama genelindeki soru temposuna uyar (izin yoksa oyun sürer).
        if (matchCountRef.current % 3 === 0 && soruIzni("araya")) { soruSoruldu(); setShowQuiz(true); }
      }
    } else {
      eslesmeSeri.current = 0;
      titre("hafif");   // ⚠️ "hata" DEĞİL: hafıza oyununda ıska konumu unutmaktır,
                        // harfi bilmemek değil — sert geri bildirim yanlış ders verir.
      // Yanlış eşleşmede doğru harfin sesi yine de duyulsun (öğretici an);
      // ses↔resim modunda ikinci kart glifse onun kaydını çalıyoruz.
      geciciEkle(setSarsUid, [first.uid, c.uid], 950);
      await sesCal(c.item);
      if (!oturum.gecerli(j)) return;
      setCards((cs) => cs.map((x) => (x.uid === first.uid || x.uid === c.uid) ? { ...x, flipped: false } : x));
      setFirst(null); setBusy(false);
    }
  };

  const zamanla = oturum.zamanla;
  useEffect(() => {
    const degisen: string[] = [];
    const yeni: Record<string, boolean> = {};
    cards.forEach((c) => {
      const acik = c.flipped || c.matched;
      yeni[c.uid] = acik;
      if (oncekiAcik.current[c.uid] !== undefined && oncekiAcik.current[c.uid] !== acik) degisen.push(c.uid);
    });
    oncekiAcik.current = yeni;
    if (degisen.length === 0) return;
    setDonenUid((d) => [...d.filter((u) => !degisen.includes(u)), ...degisen]);
    // ⚠️ Her kimlik KENDİ zamanlayıcısıyla temizlenir: efektin temizliğinde tek zamanlayıcı
    // iptal edilince hızlı ardışık açılışta önceki kimlikler listede kalıp kalıcı will-change alıyordu.
    for (const uid of degisen) {
      const eski = donenZaman.current.get(uid);
      if (eski !== undefined) window.clearTimeout(eski);
      const id = zamanla(() => {
        donenZaman.current.delete(uid);
        setDonenUid((d) => d.filter((u) => u !== uid));
      }, 480);
      donenZaman.current.set(uid, id);
    }
  }, [cards, zamanla]);

  useEffect(() => {
    if (won) { sfx("bitis"); titre("basari"); playFeedback(true); }
  }, [won]);

  // Dil değişince sıfırla; olay dinleyicisi bir kez kurulur, GÜNCEL `reset`i ref'ten okur.
  const resetRef = useRef(reset);
  resetRef.current = reset;
  useEffect(() => {
    const h = () => resetRef.current();
    window.addEventListener("games-lang-change", h);
    return () => window.removeEventListener("games-lang-change", h);
  }, []);

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden">
      <style>{HAFIZA_CSS}</style>
      <HafizaSahne />
      <main className="container relative z-10 mx-auto flex max-w-xl flex-1 flex-col px-4 pb-10">
        <PageHeader title={`🧠 ${currentGameTitle("memory", "Hafıza Harfleri")}`} backTo="/oyunlar" centered onReset={reset} tamEkran />

        {sesliEslestirme && (
          <p className="mb-3 rounded-2xl border-2 border-info/40 bg-info/10 px-3 py-2 text-center text-xs font-bold text-foreground">
            {getGameLang() === "tr" ? <>🔊 kartını aç, sesi dinle — o harfin <b>resmini</b> bul!</> : <>Open a 🔊 card, listen — find the <b>picture</b> of that card!</>}
          </p>
        )}

        <div className="mb-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-card p-3 text-center shadow-card border-2 border-primary/30">
            <div className="text-xs text-muted-foreground font-bold">{oyunYazisi("Hamle", "Moves")}</div>
            <div className="text-2xl font-extrabold text-primary">{moves}</div>
          </div>
          <div className="rounded-2xl bg-card p-3 text-center shadow-card border-2 border-success/30">
            <div className="text-xs text-muted-foreground font-bold">{oyunYazisi("Kalan", "Left")}</div>
            <div className="text-2xl font-extrabold text-success">{cards.filter((c) => !c.matched).length / 2}</div>
          </div>
        </div>

        {won && (
          <div className="rounded-3xl bg-card p-6 mb-4 text-center shadow-card border-4 border-success/40 animate-bounce-in">
            <div className="text-3xl mb-1 tracking-widest">
              {"⭐".repeat(yildiz(moves, ciftAdet))}
              <span className="opacity-25">{"⭐".repeat(3 - yildiz(moves, ciftAdet))}</span>
            </div>
            <p className="text-lg font-extrabold">{oyunYazisi("Hepsini buldun!", "You found them all!")}</p>
            <p className="text-sm font-bold text-muted-foreground">
              {oyunYazisi(`${moves} hamle · ${tur + 1}. tahta`, `${moves} ${moves === 1 ? "move" : "moves"} · board ${tur + 1}`)}
              {rapor?.rekor && <span className="ml-1 text-warning">· 🏆 {oyunYazisi("rekor!", "record!")}</span>}
              {!rapor?.rekor && rapor?.oncekiEnIyi != null && (
                <span className="ml-1">· {oyunYazisi(`rekorun ${rapor.oncekiEnIyi} tahta`, `your record ${rapor.oncekiEnIyi} ${rapor.oncekiEnIyi === 1 ? "board" : "boards"}`)}</span>
              )}
            </p>
            <div className="mt-3 flex flex-col gap-2">
              <button onClick={sonrakiTur} className="rounded-full bg-primary px-5 py-3 font-extrabold text-primary-foreground shadow-card active:scale-95">
                ▶️ {oyunYazisi(`Bir tahta daha (${ciftSayisi(tur + 1)} çift)`, `One more board (${ciftSayisi(tur + 1)} pairs)`)}
              </button>
              <button onClick={reset} className="rounded-full border-2 border-border bg-muted/40 px-5 py-2 text-sm font-extrabold text-muted-foreground active:scale-95">
                {oyunYazisi("Baştan başla", "Start over")}
              </button>
            </div>
          </div>
        )}

        {/* ⚠️ SERBEST OYUN'da havuz yalnız GÖRÜLMÜŞ harflerden kurulur; hiç
            ilerleme yoksa `pickCluster` boş dönüyor ve tahta 0 kartla
            açılıyordu — çocuk bomboş bir ekran görüyor, oyun bozuk sanıyor.
            Sebebi söyleyip çıkış yolu gösteriyoruz. */}
        {cards.length < 4 && (
          <div className="rounded-3xl border-4 border-warning/40 bg-card p-6 text-center shadow-card">
            <div className="mb-2 text-5xl">🌱</div>
            <p className="text-base font-extrabold text-foreground">{oyunYazisi("Henüz yeterli harf yok", "Not enough cards yet")}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {getGameLang() === "tr" ? <>Serbest Oyun yalnız <b>daha önce gördüğün</b> harfleri kullanır.</> : <>Free Play only uses cards you have <b>already seen</b>.</>}
              {oyunYazisi("Önce birkaç harf öğren, sonra buraya dön.", "Learn a few cards first, then come back.")}
            </p>
            <Link to="/" className="mt-3 inline-block rounded-full bg-primary px-5 py-2 font-bold text-primary-foreground shadow-card">
              {oyunYazisi("Derslere git", "Go to lessons")}
            </Link>
          </div>
        )}

        <div className="flex flex-1 items-center justify-center py-2">
        <div
          className="hf-sahne grid w-full gap-2.5"
          style={izgaraStili(cards.length, sesliEslestirme)}
        >
          {cards.map((c) => {
            const acik = c.flipped || c.matched;
            return (
            <button
              key={c.uid}
              // ⚠️ DOKUNMA TEPKİSİ `pointerdown`'DA: `click` parmağın
              // KALKMASINI bekliyor; kart çevirme cevap sayılmaz, SRS bedeli yok.
              onPointerDown={() => flip(c)}
              aria-label={acik ? (sesKarti(c) ? oyunYazisi("ses harfi", "sound card") : c.item.label) : oyunYazisi("kapalı harf", "face-down card")}
              className={cn(
                "hf-btn aspect-square",
                popUid.includes(c.uid) && "hf-oturma",
                sarsUid.includes(c.uid) && "hf-sallan",
              )}
            >
              {/* Kalın alt gölge = basılabilir tuş; basınca `hf-tus` çöker. */}
              <div className="hf-tus h-full w-full">
              <div className={cn(
                "hf-gol h-full w-full rounded-2xl",
                c.matched ? "shadow-[0_5px_0_#16a34a]" : "shadow-[0_5px_0_#6d28d9]",
              )}>
                <div className={cn("hf-ic relative h-full w-full", acik && "hf-acik", donenUid.includes(c.uid) && "hf-doner")}>
                  {/* arka yüz: desenli, ortada gülen yıldız */}
                  <div className="hf-yuz absolute inset-0 overflow-hidden rounded-2xl border-[3px] border-white/80">
                    <KartArka />
                  </div>
                  {/* ön yüz: resim ya da ses kartı; eşleşince yeşil kenar + ✓ */}
                  <div className={cn(
                    "hf-yuz hf-on absolute inset-0 flex items-center justify-center rounded-2xl border-[3px]",
                    c.matched
                      ? "border-success bg-success/15"
                      : sesKarti(c) ? "border-info/50 bg-info/10" : "border-primary/40 bg-card",
                  )}>
                    {sesKarti(c)
                      ? <span className="hf-ses" aria-hidden>🔊</span>
                      : <span className="hf-emoji"><EmojiView value={c.item.emoji} /></span>}
                    {c.matched && (
                      <span aria-hidden className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-success text-xs font-black text-success-foreground shadow-soft">✓</span>
                    )}
                  </div>
                </div>
              </div>
              </div>
            </button>
            );
          })}
        </div>
        </div>
      </main>
      {showQuiz && <InGameQuiz onDone={() => setShowQuiz(false)} />}
    </div>
  );
};

export default MemoryGame;
