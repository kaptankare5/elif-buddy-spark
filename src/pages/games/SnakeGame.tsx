import { currentGameTitle } from "./gameCopy";
import { useEffect, useRef, useState, useCallback } from "react";
import { useOyunOturumu } from "@/lib/oyunOturumu";
import { ipucu } from "@/lib/klavye";
import { rampa } from "@/lib/zorluk";
import { sfx, titre } from "@/lib/juice";
import { EmojiView } from "@/components/EmojiView";
import { PageHeader } from "@/components/PageHeader";
import { useTamEkranYasami } from "@/hooks/useTamEkranYasami";
import { playItem, playFeedback } from "@/lib/audio";
import { gamePool, shuffle, pickWrongs, oyunYazisi } from "./_shared";
import { vurulanHavuz } from "./_kutsalSoru";
import { useAskLayer } from "./_askUI";
import { okunurAd } from "@/lib/askMode";
import { useRemedyOnGameOver } from "@/lib/remedial";
import { recordLetterMastery } from "@/data/srs";
import { enqueueRetryItem, getGameItemLevel, pickNextGameItem, recordGameAnswer, showHintFor } from "@/lib/gameProgress";
import { useGameMode } from "@/lib/gameMode";
import type { ContentItem } from "@/data/types";
import { cn } from "@/lib/utils";
import { useSarsinti } from "@/lib/gameFeel";
import { Volume2, Eye } from "lucide-react";
import { useOyunSonu } from "@/lib/oyunSonucu";
import { OyunSonuKarti } from "@/components/OyunSonuKarti";
import { kutuIcinde, kutuUzaklik, sikYerlestir, type Cell, type Kutu } from "./_yilanYerlesim";

/**
 * ⚠️ IZGARA KÜÇÜLDÜ, KARE BÜYÜDÜ (26 Kasım 2026, kullanıcı telefonda: "resimlerin
 * içinden geçiyoruz", "yuvarlak içinde kare var gibi"). Eski 14×18 ızgarada kart
 * hücreden 1.5× BÜYÜK çiziliyor ama çarpışma tek hücreydi: yılan kartın
 * çizildiği komşu karelerden geçip gidiyor, kart yerinde kalıyordu. Artık kart
 * `KART`×`KART` karelik bir KUTUDUR ve çizildiği her kare çarpışmadır (çizim =
 * çarpışma). 11×14'te 360×640 telefonda kare ≈24px, kart ≈48px.
 */
const COLS = 11;
const ROWS = 14;
/** Bir resim kartının (ve yazılı şeridin yüksekliğinin) kaç kare olduğu. */
const KART = 2;
/** Yazılı modda bir kelime şeridinin kaç ızgara karesi kapladığı. */
const AD_GENISLIK = 5;
/** Kartın emojisi kart kutusunun kaçı kadar punto (kartı doldursun). */
const GLIF_ORAN = 0.7;
/** Tahta (çerçeve dahil) ekran yüksekliğinin en çok bu kadarı. */
const TAHTA_VH = 55;
/** Tahta çerçevesinin kalınlığı (px) — `border-[6px]` ile aynı. */
const CERCEVE = 6;
// ⚠️ TABAN adım süresi — gerçek süre RAMPA ile KISALIR. Eskiden sabitti:
// yılan baştan sona 3.85 hamle/sn ile gidiyordu, oyun hiç zorlaşmıyordu.
const TICK_MS = 260;
/** Yılan bundan hızlı olmasın — 6 yaşındaki parmak yetişemiyor. */
const TICK_MIN_MS = 110;
const SWIPE_MIN = 24; // px — bu kadar kaydırınca yön değişir

type Dir = { x: number; y: number };

interface FoodLetter {
  pos: Cell;
  item: ContentItem;
}

interface QuizState {
  target: ContentItem;
  options: FoodLetter[];
}

function randCell(
  taken: Cell[], avoid: Cell[] = [], minDist = 0,
  /** Ek kısıt — yedek yolda da uygulanır (bkz. şerit çakışması). */
  uygun: (c: Cell) => boolean = () => true,
): Cell | null {
  for (let tries = 0; tries < 200; tries++) {
    const c = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
    if (taken.some((t) => t.x === c.x && t.y === c.y)) continue;
    if (avoid.some((a) => Math.abs(a.x - c.x) + Math.abs(a.y - c.y) < minDist)) continue;
    if (!uygun(c)) continue;
    return c;
  }
  // yedek: kısıtı koruyan herhangi bir boş kare (ızgarayı sırayla tara —
  // rastgele denemeyi sonsuza kadar sürdürmek oyun döngüsünü kilitler)
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const c = { x, y };
      if (!taken.some((t) => t.x === c.x && t.y === c.y) && uygun(c)) return c;
    }
  }
  // ⚠️ Hiçbir kare uymuyorsa {0,0} DEĞİL `null`: eskiden bütün kısıtları bırakıp
  // kartı yılanın üstüne koyuyordu. Çağıran gevşetir ya da erteler.
  return null;
}

/**
 * Kutu, sol üst köşesi `c` olunca yerleşebilir mi: tahtadan taşmaz, yılanın
 * HİÇBİR karesine binmez (yalnız köşeye bakmak kartı gövdenin üstüne
 * koyuyordu), başa en az `minUzak` uzak durur, `yasak` karelere (başın önü)
 * değmez ve öbür kutularla arasında en az bir kare boşluk kalır.
 */
function kutuUygun(
  w: number, h: number, dolu: Cell[], bas: Cell | undefined, minUzak: number,
  yasak: Cell[] = [], digerleri: Kutu[] = [],
): (c: Cell) => boolean {
  return (c) => {
    if (c.x + w > COLS || c.y + h > ROWS) return false;
    const k: Kutu = { x: c.x, y: c.y, w, h };
    if (dolu.some((d) => kutuIcinde(k, d))) return false;
    if (yasak.some((d) => kutuIcinde(k, d))) return false;
    if (bas && kutuUzaklik(k, bas) < minUzak) return false;
    const genis: Kutu = { x: k.x - 1, y: k.y - 1, w: k.w + 2, h: k.h + 2 };
    return digerleri.every((o) =>
      o.x + o.w <= genis.x || genis.x + genis.w <= o.x || o.y + o.h <= genis.y || genis.y + genis.h <= o.y);
  };
}

const yemKutusu = (f: FoodLetter): Kutu => ({ x: f.pos.x, y: f.pos.y, w: KART, h: KART });

/** Yazılı şeridin puntosu: kutuya ve ADIN UZUNLUĞUNA göre, taban 11px. */
const seritPunto = (item: ContentItem, kare: number) =>
  Math.max(11, Math.min(kare * KART * 0.42,
    (kare * AD_GENISLIK * 0.9) / Math.max(3, (okunurAd(item) ?? "").length) / 0.56));

const KART_TONU = {
  yem: "bg-white border-amber-400",
  sik: "bg-white border-sky-400",
  ipucu: "bg-yellow-100 border-yellow-400 ring-4 ring-yellow-300 animate-pulse",
} as const;

/**
 * Yem ve şık kartı: kapladığı karelerin İÇİNDE çizilir (taşmaz), yuvarlak
 * köşeli kare; yazılı şıkta şerit. Konum yüzdeyle (ızgara), punto pikselle
 * (ölçülen kare) — punto yüzdeyle verilemez.
 */
function SecenekKarti({ kutu, kare, ton, punto, yazi, gidiyor, children }: {
  kutu: Kutu; kare: number; ton: keyof typeof KART_TONU; punto?: number; yazi?: boolean;
  gidiyor?: boolean; children: React.ReactNode;
}) {
  return (
    <div
      className={cn("pointer-events-none absolute flex items-center justify-center", gidiyor ? "yilan-kart-git" : "animate-bounce-in")}
      style={{
        left: `${(kutu.x / COLS) * 100}%`, top: `${(kutu.y / ROWS) * 100}%`,
        width: `${(kutu.w / COLS) * 100}%`, height: `${(kutu.h / ROWS) * 100}%`,
        padding: kare * 0.08,
      }}
    >
      <div className={cn(
        "flex h-full w-full items-center justify-center border-[3px] shadow-lg",
        yazi ? "rounded-xl px-1 overflow-hidden" : "rounded-[24%]",
        KART_TONU[ton],
      )}>
        <span
          className={cn("font-black text-sky-900", yazi && "truncate")}
          style={{ fontSize: punto ?? kare * KART * GLIF_ORAN, lineHeight: yazi ? 1.15 : 1 }}
        >
          {children}
        </span>
      </div>
    </div>
  );
}

const baslangicYilan = (): Cell[] => [{ x: 3, y: 7 }, { x: 2, y: 7 }, { x: 1, y: 7 }];

/**
 * Gövde kuyruğa doğru İNCELİR (son %40'lık kısımda 1 → 0.62). Eşit kutular
 * dizisi bir tren gibi duruyordu; incelen kuyruk "yılan" okutur. Çarpışma
 * yine tam hücre — yalnız görünüş.
 */
function kuyrukOlcek(i: number, n: number): number {
  if (n <= 3) return 0.92;
  const k = i / (n - 1);
  return k < 0.6 ? 0.92 : 0.92 - ((k - 0.6) / 0.4) * 0.3;
}

const SnakeGame = () => {
  // Tam ekran düğmesi başlıkta (kullanıcı, 21 Aralık 2026: her oyunda isteyen tam ekran oynasın). Çıkınca kapanır.
  useTamEkranYasami();
  const oturum = useOyunOturumu();
  // `oturum` her çizimde yeni nesne; `zamanla` kararlı (tık döngüsü yeniden kurulmasın).
  const { zamanla } = oturum;
  // ⚠️ YAZILI MOD: kullanıcı şartı "yılan harfleri yesin". Bir harf adı
  // tek ızgara karesine (ekranın ~1/14'ü) sığmadığı için yazılı şık, anchor
  // karesinden başlayarak `AD_GENISLIK` kare boyunca uzanan bir ŞERİT olur;
  // yılan şeridin HERHANGİ bir karesinden girerek yiyebilir (bkz. `vurdu`).
  // ⚠️ Şimşek plakası VARSAYILAN yerinde (top-20%) doğrudan yılanın üstüne
  // düşüyordu — oyun alanı burada ekranın neredeyse tamamı. Başlık şeridinin
  // hizasına çekildi (kullanıcı bildirdi).
  const ask = useAskLayer({ flashBoy: "min(3.8rem, 15vw)", sesliDestek: false });
  const [mode] = useGameMode();
  const isSuper = mode === "super";

  const [snake, setSnake] = useState<Cell[]>(baslangicYilan);
  const [dir, setDir] = useState<Dir>({ x: 1, y: 0 });
  const dirRef = useRef(dir);
  dirRef.current = dir;
  const [food, setFood] = useState<FoodLetter | null>(null);
  const [quiz, setQuiz] = useState<QuizState | null>(null);
  const [eaten, setEaten] = useState(0);
  const [score, setScore] = useState(0);
  // ⚠️ SARSINTI OYUN ALANINA, SAYFAYA DEĞİL (gameFeel.ts): skor ve kalpler
  // okunur kalsın; çocukta bütün sayfayı sarsmak mide bulandırıyor.
  const { sinif: sarsSinif, sars } = useSarsinti();
  // Rampa DOĞRU sayısına bağlı (yem yemek değil, sınavı geçmek hızlandırır).
  const [dogru, setDogru] = useState(0);
  /**
   * ⚠️ TIK SÜRESİ TEK KAYNAKTAN: hem `setInterval` hem gövdenin kayma
   * geçişi buna bakar. İkisi ayrı hesaplanırsa yılan ya duraklıyor ya
   * lastik gibi geriliyor — hız rampası ilerledikçe fark büyüyor.
   */
  const tikSuresi = Math.max(TICK_MIN_MS, Math.round(TICK_MS / rampa(dogru)));
  /**
   * ⚠️ HARFLER ÇOK KÜÇÜKTÜ (kullanıcı bildirdi). Sebep: punto SABİTTİ
   * (`text-base` = 16px) ama tahta ekrana göre esniyor. Ölçüldü: 14 sütunlu
   * tahta telefonda ~376px, yani hücre ~27px — glif hücrenin ancak %60'ı
   * kadardı ve Arapça glifin mürekkebi zaten kutusundan küçük.
   * ⚠️ Punto YÜZDEYLE verilemez: `font-size: %` ana öğenin PUNTOSUNA göre
   * çalışır, kutu genişliğine göre değil. O yüzden hücre boyu ÖLÇÜLÜP
   * piksel olarak bağlanıyor (Uzay Savaşı'ndaki `alanOlcu` ile aynı ilke).
   */
  const tahtaRef = useRef<HTMLDivElement>(null);
  const [kare, setKare] = useState(24);
  useEffect(() => {
    const el = tahtaRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      if (w > 0) setKare(w / COLS);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [gameOver, setGameOver] = useState(false);
  const rapor = useOyunSonu("snake", gameOver, score, { birim: "puan" });
  // Oyun bitince (öldü) bekleyen telafi açılır — oyunun ortasında asla.
  useRemedyOnGameOver(gameOver);
  const [paused, setPaused] = useState(true);

  // İpucu halkası: yalnız L1'de VE harf daha önce görülmüşse (ilk
  // karşılaşma dürüst yoklama olmalı — bkz. gameProgress.showHintFor).
  const showHint = showHintFor(quiz?.target);

  /** Yılanın ŞU ANKİ kareleri: ertelenen yerleşim eski görüntüye göre yer seçmesin. */
  const snakeRef = useRef(snake);
  snakeRef.current = snake;
  const tikRef = useRef(tikSuresi);
  tikRef.current = tikSuresi;

  const newFood = useCallback(function yemKoy(occupied: Cell[]) {
    const head = occupied[0];
    // Yem de KART×KART kutudur: yılanın hiçbir karesine binmez, başa en az 2 kare uzak
    // (yer yoksa uzaklık bırakılır; yılana binmek hiç bırakılmaz).
    const pos = randCell(occupied, [], 0, kutuUygun(KART, KART, occupied, head, 2))
      ?? randCell(occupied, [], 0, kutuUygun(KART, KART, occupied, head, 1));
    if (!pos) {
      // Tahtada yer yok: bir adım sonra yılanın yeni hâliyle yeniden dene.
      zamanla(() => yemKoy(snakeRef.current), tikRef.current);
      return;
    }
    const pool = vurulanHavuz("snake", gamePool());
    const item = pickNextGameItem(pool) || pool[0];
    setFood({ pos, item });
  }, [zamanla]);

  const askRef = useRef(ask); askRef.current = ask;
  // Arka arkaya yenen doğru harfler serisi — ses her seferinde tizleşir.
  const yemeSeri = useRef(0);
  /**
   * ⚠️ YEME ANI SESSİZ BİR BÜYÜMEYDİ: yılan bir kare uzuyordu, o kadar.
   * Oyunun ÖDÜL anıydı ve hiç kutlanmıyordu. Artık baş bir kez "pop"
   * yapıyor (`yeme` her yemede artıyor, `key` animasyonu yeniden başlatıyor).
   */
  const [yeme, setYeme] = useState(0);

  /** Şıkkın kapladığı kareler — çizim ve çarpışma BUNU kullanır. */
  const secenekKutusu = useCallback((o: FoodLetter): Kutu => ({
    x: o.pos.x, y: o.pos.y, w: askRef.current.yaziliMi(o.item) ? AD_GENISLIK : KART, h: KART,
  }), []);
  /**
   * Yenen kart (doğru da yanlış da) bir an yerinde küçülüp solar: çocuk
   * yediğini görür, kart yılanın altında ya da içinden geçilmiş gibi kalmaz.
   */
  const [gidenler, setGidenler] = useState<{ n: number; kutu: Kutu; item: ContentItem; sik: boolean }[]>([]);
  const gidenSayac = useRef(0);
  const kartGitti = useCallback((kutu: Kutu, item: ContentItem, sik: boolean) => {
    const n = ++gidenSayac.current;
    setGidenler((g) => [...g, { n, kutu, item, sik }]);
    zamanla(() => setGidenler((g) => g.filter((x) => x.n !== n)), 360);
  }, [zamanla]);

  /** "Hazır mısın?" ekranı açık mı (açılışta ve "Tekrar"dan sonra). Açıkken soru SESSİZ kurulur. */
  const hazirEkrani = useRef(true);
  const startQuiz = useCallback(function soruKur(occupied: Cell[]) {
    const pool = vurulanHavuz("snake", gamePool());
    const target = pickNextGameItem(pool) || pool[0];
    // ⚠️ Yazılı modda çeldirici ADA göre seçilmeli VE aynı adı taşıyamaz:
    // ثَ ile سَ ikisi de "se" okunur; iki şerit de "se" yazarsa sorunun İKİ
    // doğru cevabı olur ve doğru okuyan çocuk yanlış sayılır. Yılan yazılı
    // moda sonradan açıldığında bu süzgeç atlanmıştı.
    const a0 = askRef.current;
    // ⚠️ Karar HEDEFE göre (`yaziliSoru`), bir önceki soruya göre değil:
    // yazılı modda adı olmayan kart (sayı, harf) klasik soruya düşer.
    const yaziliSoru = a0.yaziliSoru(target);
    const wrong = yaziliSoru
      ? a0.ayriAdlar(a0.celdiriciler(pool, target, 1), 1)[0]
      : pickWrongs(pool, target, 1)[0];
    // Şık başına genişlik (çizim ve çarpışmayla aynı ölçü, bkz. `secenekKutusu`).
    const items = shuffle([target, wrong].filter(Boolean) as ContentItem[]);
    const en = (it: ContentItem) => (a0.yaziliMi(it) ? AD_GENISLIK : KART);
    // ⚠️ YERLEŞİM TEK SAF İŞLEVDE (`sikYerlestir`): yılanın her karesi dolu, başın
    // önü ve çevresi boş, iki kutu arasında boşluk, yazılı şeritler ayrı SATIR
    // ARALIĞINDA (aynı satırda duran iki şerit üst üste biniyor ve `findIndex`
    // o kareyi hep birinci şık sayıyordu — SRS'te −2 seviye). Yer yoksa kısıtlar
    // kademeli gevşer; şıklar birbirine ve yılana HİÇ binmez.
    const yerler = sikYerlestir({
      cols: COLS, rows: ROWS, enler: items.map(en), h: KART,
      dolu: occupied, bas: occupied[0], yon: dirRef.current, yazili: yaziliSoru,
    });
    if (!yerler) {
      // Hiçbir kademede yer yok: soru sessizce bozuk kurulmaz, bir adım sonra
      // yılanın yeni hâliyle yeniden denenir (soru sesi de o zaman çalar).
      setQuiz(null);
      setFood(null);
      zamanla(() => soruKur(snakeRef.current), tikRef.current);
      return;
    }
    setQuiz({ target, options: items.map((item, i) => ({ pos: yerler[i], item })) });
    setFood(null);
    if (!hazirEkrani.current) void askRef.current.sor(target);
  }, [zamanla]);

  // Init — süper modda direkt quiz başlasın
  useEffect(() => {
    const initial = baslangicYilan();
    if (isSuper) startQuiz(initial); else newFood(initial);
  }, [isSuper, newFood, startQuiz]);

  // Keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const d = dirRef.current;
      // ⚠️ e.key DEĞİL e.code: e.key klavye düzenine göre değişir, WASD
      // Türkçe F klavyede başka harf verir. e.code fiziksel tuşu söyler.
      const yukari = e.code === "ArrowUp" || e.code === "KeyW";
      const asagi = e.code === "ArrowDown" || e.code === "KeyS";
      const sol = e.code === "ArrowLeft" || e.code === "KeyA";
      const sag = e.code === "ArrowRight" || e.code === "KeyD";
      if (yukari || asagi || sol || sag) e.preventDefault();
      if (yukari && d.y === 0) setDir({ x: 0, y: -1 });
      else if (asagi && d.y === 0) setDir({ x: 0, y: 1 });
      else if (sol && d.x === 0) setDir({ x: -1, y: 0 });
      else if (sag && d.x === 0) setDir({ x: 1, y: 0 });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ⚠️ Soru, çocuk OYNAMAYA BAŞLAYINCA duyulur — YALNIZ o zaman. Hazır ekranı açıkken kurulan soru sessiz kurulur
  // (`startQuiz` sormaz); "Başla"ya basınca bir kez sorulur. Önce arkada sorulup çıkışta yeniden dinletiliyordu:
  // çocuk aynı kelimeyi oyun başlamadan ve başlayınca iki kez duyuyordu (kullanıcı, 27 Kasım 2026). Oyun içi
  // duraklatmada tekrarlanmaz.
  useEffect(() => {
    if (paused || !hazirEkrani.current) return;
    hazirEkrani.current = false;
    if (quiz) void askRef.current.sor(quiz.target);
  }, [paused, quiz]);

  // Game tick
  useEffect(() => {
    if (gameOver || paused) return;
    const id = setInterval(() => {
      setSnake((prev) => {
        const head = prev[0];
        const d = dirRef.current;
        const next: Cell = { x: head.x + d.x, y: head.y + d.y };
        if (next.x < 0 || next.x >= COLS || next.y < 0 || next.y >= ROWS) {
          setGameOver(true);
          sfx("carp"); titre("sert"); sars(); yemeSeri.current = 0;
          playFeedback(false);
          return prev;
        }
        if (prev.some((c) => c.x === next.x && c.y === next.y)) {
          setGameOver(true);
          sfx("carp"); titre("sert"); sars(); yemeSeri.current = 0;
          playFeedback(false);
          return prev;
        }

        const newSnake = [next, ...prev];
        let grew = false;

        if (quiz) {
          // Şık bir KUTUDUR (resim KART×KART, yazılı şerit AD_GENISLIK×KART):
          // yılan kutunun herhangi bir karesine girerse o şıkkı yemiş sayılır.
          // Çizilen kutuyla AYNI ölçü (`secenekKutusu`) — çizim = çarpışma.
          const hitIdx = quiz.options.findIndex((o) => kutuIcinde(secenekKutusu(o), next));
          if (hitIdx >= 0) {
            const opt = quiz.options[hitIdx];
            const correct = opt.item.id === quiz.target.id;
            // Yenen kart yerinde KALMAZ: küçülüp solar (yanlışsa da).
            kartGitti(secenekKutusu(opt), opt.item, true);
            recordLetterMastery(quiz.target.id, correct);
            recordGameAnswer(quiz.target, correct, {
              chosenId: opt.item.id, shownIds: quiz.options.map((o) => o.item.id),
            });
            if (correct) {
              grew = true;
              setScore((s) => s + 5);
              setDogru((d) => d + 1);
              sfx("topla", { seri: yemeSeri.current++ });
              setYeme((n) => n + 1);
              playFeedback(true);
              // Kayıt bitmeden yeni soru sorulmasın (yazılı modda).
              const cevapJetonu = oturum.jeton();
              const bitince = askRef.current.cevapSesi(quiz.target, true);
              setQuiz(null);
              setEaten(0);
              // Süper modda her zaman quiz; normalde yiyeceğe dön
              void bitince.then(() => {
                if (!oturum.gecerli(cevapJetonu)) return;
                if (isSuper) startQuiz(newSnake);
                else newFood(newSnake);
              });
            } else {
              yemeSeri.current = 0;
              titre("hata");
              playFeedback(false);
              // ⚠️ YANLIŞ KART OYUNU BİTİRMEZ (şiddetsiz ve cezasız: yanlış
              // cevap can götürmez, `oyun-ortak.md`). Eskiden normal modda
              // `setGameOver` + `return prev` idi: yılan kartın önünde donuyor,
              // kart yerinde kalıyordu. Artık iki modda da yılan yoluna devam
              // eder, kart küçülüp kaybolur ve aynı soru yeniden sorulur.
              enqueueRetryItem(quiz.target);
              setQuiz(null);
              oturum.zamanla(() => startQuiz(newSnake), 200);
            }
          }
        } else if (food && kutuIcinde(yemKutusu(food), next)) {
          grew = true;
          // Yem hemen kalkar: 4. yemden sonraki duraklamada başın altında kalıyordu.
          kartGitti(yemKutusu(food), food.item, false);
          setFood(null);
          setScore((s) => s + 1);
          // Gerçek hoca sesi: item.audio mp3'ünü çal (playSpeech metni manifest'te
          // aramayıp robotik TTS'e düşürüyordu).
          playItem(food.item);
          const newEaten = eaten + 1;
          setEaten(newEaten);
          if (newEaten >= 4) {
            setPaused(true);
            oturum.zamanla(() => { setPaused(false); startQuiz(newSnake); }, 1600);
          } else {
            oturum.zamanla(() => newFood(newSnake), 0);
          }
        }

        if (!grew) newSnake.pop();
        return newSnake;
      });
    }, tikSuresi);
    return () => clearInterval(id);
    // `dogru` bağımlılıkta: doğru cevap sayısı artınca interval YENİDEN kurulur
    // ve yılan hızlanır. setInterval süresi kurulduktan sonra değiştirilemez.
  }, [gameOver, paused, food, quiz, eaten, newFood, startQuiz, isSuper, dogru, sars, tikSuresi, kartGitti, secenekKutusu]);

  const reset = () => {
    oturum.yeniOturum();
    const initial = baslangicYilan();
    setSnake(initial);
    setDir({ x: 1, y: 0 });
    setEaten(0);
    setScore(0);
    setDogru(0);
    setGameOver(false);
    setPaused(true);
    hazirEkrani.current = true;
    setQuiz(null);
    setFood(null);
    setGidenler([]);
    if (isSuper) startQuiz(initial); else newFood(initial);
  };

  const turn = useCallback((nd: Dir) => {
    if (gameOver) return;
    if (paused) setPaused(false);
    const d = dirRef.current;
    if ((nd.x !== 0 && d.x === 0) || (nd.y !== 0 && d.y === 0)) setDir(nd);
  }, [gameOver, paused]);

  // Swipe (touch + pointer) — board üzerinde kaydırma ile yön değiştir
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0]; touchStartRef.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s = touchStartRef.current; if (!s) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - s.x; const dy = t.clientY - s.y;
    const ax = Math.abs(dx); const ay = Math.abs(dy);
    if (Math.max(ax, ay) < SWIPE_MIN) {
      // basit dokunuş → başlat / duraklat
      if (paused && !gameOver) setPaused(false);
      touchStartRef.current = null;
      return;
    }
    if (ax > ay) turn({ x: dx > 0 ? 1 : -1, y: 0 });
    else turn({ x: 0, y: dy > 0 ? 1 : -1 });
    touchStartRef.current = null;
  };

  const cellSize = (axis: "w" | "h") => `${100 / (axis === "w" ? COLS : ROWS)}%`;

  return (
    <div className="h-screen overflow-hidden flex flex-col relative bg-gradient-to-b from-sky-200 via-emerald-100 to-emerald-200">
      {/* Cute background bubbles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-10 -left-10 h-48 w-48 rounded-full bg-white/40 blur-2xl" />
        <div className="absolute top-20 -right-16 h-56 w-56 rounded-full bg-warning/30 blur-3xl" />
        <div className="absolute bottom-10 -left-20 h-64 w-64 rounded-full bg-success/30 blur-3xl" />
      </div>

      <main className="container mx-auto max-w-xl px-3 flex-1 flex flex-col min-h-0 relative z-10">
        <PageHeader title={`🐍 ${currentGameTitle("snake", "Yılan")}`} backTo="/oyunlar" centered onReset={reset} tamEkran />

        <div className="mb-2 grid grid-cols-3 gap-2 text-center shrink-0">
          <div className="rounded-2xl bg-white/90 backdrop-blur p-2 shadow-card border-2 border-success/40">
            <div className="text-[10px] font-extrabold text-success/80 uppercase tracking-wider">⭐ {oyunYazisi("Puan", "Score")}</div>
            <div className="text-xl font-black text-success leading-tight">{score}</div>
          </div>
          <div className="rounded-2xl bg-white/90 backdrop-blur p-2 shadow-card border-2 border-info/40">
            <div className="text-[10px] font-extrabold text-info/80 uppercase tracking-wider">{isSuper ? oyunYazisi("Mod", "Mode") : `🍎 ${oyunYazisi("Yenen", "Eaten")}`}</div>
            <div className="text-xl font-black text-info leading-tight">{isSuper ? "⚡" : eaten}</div>
          </div>
          <button
            onClick={() => ask.tekrar(quiz?.target)}
            disabled={!quiz || ask.mode === "ustte"}
            className="rounded-2xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground p-2 shadow-card border-2 border-primary-foreground/40 font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-40 active:scale-95 transition-bouncy"
          >
            {ask.mode === "flash" ? <><Eye className="h-5 w-5" /> {oyunYazisi("Göster", "Look")}</> : <><Volume2 className="h-5 w-5" /> {oyunYazisi("Dinle", "Listen")}</>}
          </button>
        </div>

        <div className={cn(
          "rounded-2xl p-2.5 mb-2 border-2 text-center shrink-0 transition-colors shadow-soft",
          quiz
            ? "bg-gradient-to-r from-warning/30 to-warning/20 border-warning"
            : "bg-white/80 backdrop-blur border-success/40",
        )}>
          {quiz ? (
            <>
              <p className="text-xs font-extrabold text-foreground">
                {ask.yazili ? oyunYazisi("🎯 Gördüğün harfin ADINI ye!", "🎯 Eat the card with this NAME!") : oyunYazisi("🎯 Sesi dinle, doğru harfi ye!", "🎯 Listen and eat the right card!")}
              </p>
              {/* Tabela modunda glif burada ASILI durur; şeritlerde adı yazar. */}
              {ask.tabela(quiz.target, { className: "mb-0 mt-1", boy: "text-4xl" })}
            </>
          ) : (
            <p className="text-xs font-extrabold text-foreground">{oyunYazisi("🐍 Harfleri ye — 4 harfte bir sınav", "🐍 Eat the cards — a quiz every 4 cards")}</p>
          )}
        </div>

        {/* ⚠️ ÇERÇEVE DIŞTA, IZGARA İÇTE: eskiden tek kutuda `aspect-ratio` +
            `maxHeight: 55vh` + `maxWidth: min(100%, 55vh)` vardı. Kısa telefonda
            (360×640) yükseklik 55vh'ye kırpılıyor, genişlik kırpılmıyordu: kareler
            dikdörtgen oluyor, yüzdeyle çizilen yılan ile pikselle çizilen kart
            ayrışıyordu. Artık genişlik yükseklik sınırından HESAPLANIR, iç kutu
            tam COLS:ROWS oranındadır (kareler kare). */}
        <div
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          className={cn(
            "rounded-3xl shadow-elegant border-success/60 overflow-hidden mx-auto select-none touch-none shrink-0",
            sarsSinif,
          )}
          style={{
            borderWidth: CERCEVE,
            width: `min(100%, calc((${TAHTA_VH}vh - ${2 * CERCEVE}px) * ${COLS} / ${ROWS} + ${2 * CERCEVE}px))`,
          }}
        >
        <div
          ref={tahtaRef}
          className="relative w-full overflow-hidden"
          style={{
            aspectRatio: `${COLS} / ${ROWS}`,
            /**
             * ⚠️ İKİ TONLU ÇİM DAMASI (türün tanınan zemini): soluk nane
             * yeşili düz zemin + ince beyaz ızgara ekranda "boş kutu" gibi
             * duruyordu ve yılanın kaç kare ilerleyeceği okunmuyordu. Dama
             * her kareyi GÖSTERİR — çocuk dönüş anını kareden planlar.
             * Tek `conic-gradient`, ek düğüm yok. Karo iki hücre boyunda.
             */
            background: `conic-gradient(#a7d948 25%, #8ecc39 0 50%, #a7d948 0 75%, #8ecc39 0) 0 0 / ${200 / COLS}% ${200 / ROWS}%`,
          }}
        >

          {snake.map((c, i) => {
            const isHead = i === 0;
            const d = dirRef.current;
            const rotate = d.x === 1 ? 0 : d.x === -1 ? 180 : d.y === -1 ? -90 : 90;
            return (
              <div
                key={i}
                className={cn(
                  "absolute left-0 top-0 flex items-center justify-center yilan-parca",
                  // ⚠️ YILAN MAVİ, ZEMİN YEŞİL: yeşil yılan yeşil çimde
                  // kayboluyordu (karşıtlık). Baş koyu, gövde açık tonda.
                  isHead
                    ? "bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-[35%] shadow-lg ring-2 ring-emerald-700/30 z-10"
                    : "bg-gradient-to-br from-emerald-300 to-emerald-500 rounded-[40%] shadow-sm",
                )}
                style={{
                  width: cellSize("w"), height: cellSize("h"),
                  /**
                   * ⚠️ YILAN ARTIK KAYIYOR, IŞINLANMIYOR. Eskiden `left/top`
                   * yüzdesi her tıkta bir kare zıplıyordu — modern Snake
                   * yeniden yapımlarının hepsinde gövde kareler ARASINDA
                   * yumuşatılır (lerp), ızgara yalnız mantıktır.
                   * ⚠️ `translate` ile, `left/top` ile DEĞİL: yüzdesel
                   * translate elemanın KENDİ kutusuna göre çalışıyor ve bir
                   * hücre tam bir kutu — yani `x*100%` doğrudan hücre
                   * numarası. Üstelik yalnız derleme katmanında çalışır,
                   * `left/top` her karede yeniden yerleşim tetikliyordu.
                   * ⚠️ Süre TIK SÜRESİYLE AYNI ve `linear`: kısa olursa
                   * yılan durup zıplıyor, uzun olursa bir sonraki tıkın
                   * gerisinde kalıp lastik gibi geriliyor.
                   */
                  transform: `translate3d(${c.x * 100}%, ${c.y * 100}%, 0)`
                    + (isHead ? ` rotate(${rotate}deg) scale(1.1)` : ` scale(${kuyrukOlcek(i, snake.length)})`),
                  transitionDuration: `${tikSuresi}ms`,
                }}
              >
                {/* Yeme nabzı AYRI KATMANDA: gövdenin kayma geçişini
                    bozmasın diye halka kendi anahtarıyla yeniden takılıyor
                    (aynı düğümde aynı sınıf animasyonu tetiklemiyor). */}
                {isHead && yeme > 0 && (
                  <span key={`n${yeme}`} className="yilan-nabiz pointer-events-none absolute inset-0 rounded-[35%]" />
                )}
                {/* Dil YOK: kullanıcı "hoş durmuyor" dedi (27 Kasım 2026). */}
                {isHead && (
                  <div className="flex items-center gap-[15%] text-[8px] leading-none">
                    <span className="h-[28%] w-[28%] rounded-full bg-white relative">
                      <span className="absolute inset-[20%] rounded-full bg-black" />
                    </span>
                    <span className="h-[28%] w-[28%] rounded-full bg-white relative">
                      <span className="absolute inset-[20%] rounded-full bg-black" />
                    </span>
                  </div>
                )}
              </div>
            );
          })}
          <style>{`
            /* Yeme "pop"u: baş bir an şişip yerine oturur. Yılanın kendi
               dönüş transformu dış div'de olduğu için ölçek AYRI katmanda
               (::after değil, kendi transform'u ile çakışmasın diye
               animasyon yalnız scale kullanır ve rotate korunur). */
            @keyframes yilan-yedi {
              0%   { box-shadow: 0 0 0 0 rgba(250,204,21,0.85); }
              100% { box-shadow: 0 0 0 14px rgba(250,204,21,0); }
            }
            /* Gövde kayması — yalnız transform, derleme katmanında. */
            .yilan-parca { transition-property: transform; transition-timing-function: linear; }
            .yilan-nabiz { animation: yilan-yedi 0.34s ease-out; }
            /* Yenen harf yerinde küçülüp solar (yılan içinden geçmiş gibi kalmaz). */
            @keyframes yilan-harf-git { to { transform: scale(0.2); opacity: 0; } }
            .yilan-harf-git { animation: yilan-harf-git 0.32s ease-in forwards; }
            /* Azaltılmış hareket: küçülme kısılır, kısa solma kalır (sıfırlanmaz). */
            @keyframes yilan-harf-git-az { to { transform: scale(0.9); opacity: 0; } }
            @media (prefers-reduced-motion: reduce) {
              .yilan-harf-git { animation: yilan-harf-git-az 0.2s ease-out forwards; }
            }
          `}</style>
          {/**
            * ⚠️ KART = KUTUSU, TAŞMAZ. Eskiden yem ve şıklar hücreden 1.5×
            * büyük YUVARLAK çiziliyor, çarpışma tek hücreydi: yılan kartın
            * çizildiği komşu karelerden geçiyor, kart yerinde kalıyordu
            * ("resimlerin içinden geçiyoruz"). Artık kart kapladığı karelerin
            * içinde çizilir; görünen her parçası çarpışmadır. Kart yuvarlak
            * köşeli KARE resim kartıdır, emoji kartı doldurur (daire içinde
            * kare emoji "yuvarlak içinde kare" gibi duruyordu).
            */}
          {food && (
            <SecenekKarti key={`y${food.pos.x}-${food.pos.y}`} kutu={yemKutusu(food)} kare={kare} ton="yem">
              <EmojiView value={food.item.emoji} />
            </SecenekKarti>
          )}
          {quiz && quiz.options.map((opt, i) => {
            const isCorrect = opt.item.id === quiz.target.id;
            // Şerit mi kart mı ŞIK BAŞINA (çarpışmayla aynı ölçü).
            const yaziliSerit = ask.yaziliMi(opt.item);
            const kutu = secenekKutusu(opt);
            return (
              <SecenekKarti
                key={i}
                kutu={kutu}
                kare={kare}
                ton={isCorrect && showHint ? "ipucu" : "sik"}
                // ⚠️ PUNTO ÖLÇÜLEN HÜCREYE BAĞLI, sabit değil. Yazılı şeritte
                // punto hem kutuya hem ADIN UZUNLUĞUNA göre sınırlanır ("Peltek
                // Se" gibi uzun ad taşmasın), taban 11px. Uzunluk ADIN
                // kendisinden (`String(ask.sik(...))` "[object Object]" ölçüyordu).
                punto={yaziliSerit ? seritPunto(opt.item, kare) : undefined}
                yazi={yaziliSerit}
              >
                {ask.sik(opt.item)}
              </SecenekKarti>
            );
          })}
          {gidenler.map((g) => {
            const yazi = g.sik && ask.yaziliMi(g.item);
            return (
              <SecenekKarti
                key={`g${g.n}`} kutu={g.kutu} kare={kare} ton={g.sik ? "sik" : "yem"} gidiyor
                yazi={yazi} punto={yazi ? seritPunto(g.item, kare) : undefined}
              >
                {g.sik ? ask.sik(g.item) : <EmojiView value={g.item.emoji} />}
              </SecenekKarti>
            );
          })}
          {!gameOver && paused && (
            <button
              onClick={() => setPaused(false)}
              className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-white/70 to-emerald-100/80 backdrop-blur-sm"
            >
              <div className="text-7xl mb-3 animate-bounce">🐍</div>
              <div className="text-2xl font-black text-success mb-2 drop-shadow-sm">{oyunYazisi("Hazır mısın?", "Ready?")}</div>
              <div className="text-xs font-extrabold text-muted-foreground px-6 text-center max-w-[80%]">
                {ipucu(oyunYazisi("Ekrana parmağını sürükle ↑↓←→", "Swipe the screen ↑↓←→"), oyunYazisi("Ok tuşları veya W A S D", "Arrow keys or W A S D"))}
              </div>
              <div className="mt-4 px-6 py-2.5 rounded-full bg-gradient-to-r from-success to-primary text-white font-black text-sm shadow-elegant">
                {oyunYazisi("▶ Başla!", "▶ Go!")}
              </div>
            </button>
          )}
        </div>
        </div>

        {/* Sadece duraklat/devam et — yön kontrolü kaydırarak yapılır */}
        <div className="mt-2 flex justify-center select-none shrink-0">
          <button
            onClick={() => setPaused((p) => !p)}
            className="px-6 h-11 rounded-full bg-white/90 backdrop-blur shadow-card border-2 border-success/40 text-sm font-black text-success active:scale-90 transition-bouncy"
          >
            {paused ? oyunYazisi("▶ Başlat", "▶ Start") : oyunYazisi("❚❚ Duraklat", "❚❚ Pause")}
          </button>
        </div>
      </main>
      {/* ⚠️ Oyun sonu kartı tahtanın DIŞINDA: çarpınca tahtaya sarsıntı (transform) uygulanır ve
          `fixed` kart o an tahtanın kutusuna hapsolup kırpılıyordu (360 px telefonda görüldü). */}
      {gameOver && (
        <OyunSonuKarti skor={score} rapor={rapor} onTekrar={reset} />
      )}
      {ask.katman}
    </div>
  );
};

export default SnakeGame;
