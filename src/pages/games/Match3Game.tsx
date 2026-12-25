import { currentGameTitle } from "./gameCopy";
import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import { useOyunOturumu } from "@/lib/oyunOturumu";
import { EmojiView } from "@/components/EmojiView";
import { PageHeader } from "@/components/PageHeader";
import { useTamEkranYasami } from "@/hooks/useTamEkranYasami";
import { Buddy, type BuddyPose } from "@/components/Buddy";
import { playFeedback, playItem, preloadItems } from "@/lib/audio";
import { cn } from "@/lib/utils";
import { createHitstop, createSarsinti } from "@/lib/gameFeel";
import { gamePool, getGameLang, pickCluster, pickWrongs, shuffle } from "./_shared";
import { vurulanHavuz } from "./_kutsalSoru";
import { getZorluk, tahtaBoyu } from "@/lib/zorluk";
import { agirlikliSec, siparisAc, siparisIsle, type Siparis } from "@/lib/siparis";
import { useOyunSonu } from "@/lib/oyunSonucu";
import { OyunSonuKarti } from "@/components/OyunSonuKarti";
import { konusmaKur, soruAyniMi, soruSesiSirasi } from "./_ucluKonusma";
import { getGameMode } from "@/lib/gameMode";
import { sameSound } from "@/lib/confusion";
import { araSoruHedefi, getGameItemLevel, isItemSeen, recordGameAnswer } from "@/lib/gameProgress";
import { huniHemenGonder, huniOyun } from "@/lib/huni";
import {
  ACILIS_BEKLE_SN, OLCUM_APP, SONRA_CIKIS_MS, SORU_ZAMAN_ASIMI_MS, TAHTA_SIK, acilisKarari, hizliYanlis, kanitSikSayisi, kurdeleHedefi, olgunlasmaVakti, planTahtaDisi,
  soruPlaniKur, tahtaKartlari, tanisilacaklar, uzakHucreler, yukOdulu, type AcilisKaynagi, type SoruPlani,
} from "./_ucluSoru";
import { KOLAY_SEVIYE, soruIzni, soruSoruldu, soruCevaplandi, soruZamanAsimi } from "@/lib/soruTemposu";
import { kartFontunuYukle } from "@/lib/kartYuzu";
import type { ContentItem } from "@/data/types";
import { sfx } from "@/lib/juice";
import { UcluMotor, type MotorSesi } from "./_ucluMotor";
import { SEKER_PALET, SekerCizer, renkAta } from "./_ucluCizim";
import { SATIR, SUTUN, hamleBul, type Hucre, type OzelTur } from "./_ucluMantik";

// =============================================================
// Üçlü Eşleştir — "şeker" eşleştirme (match-3), sesli kelime kartlarıyla.
//
// Kullanıcı isteği (Kasım 2026): "Candy Crush gibi olan oyun… asıl iş
// juicy'de ve görsellikte bitiyor — Royal Kingdom'ı falan araştır."
// Araştırma, kararlar, süre tablosu ve kaynaklar: docs/eslestirme-tasarim.md.
//
// Katmanlar: kurallar `_ucluMantik.ts` (saf, testli) · çizim `_ucluCizim.ts`
// (sprite) · zaman/fizik/etki `_ucluMotor.ts` · bu dosya: React kabuğu,
// öğrenme bağlantısı (sipariş, sesli kelime, bonus soru → SRS) ve ses.
//
// ⚠️ ÖĞRENME MOTORU DEĞİŞMEDİ: SRS'e yalnız bonus sorunun cevabı yazılır
// (`recordGameAnswer`, mod kuralı onun içinde; oyun `SUPER_MODE_GAMES`tedir). Eşleşmeler ve sipariş ÖLÇÜM
// DEĞİL, maruz kalmadır: patlayan kartın adı söylenir, sipariş edilen kart
// daha sık doğar (siparis.ts — "KAPI DEĞİL BONUS").
// =============================================================

const TYPES_COUNT = 4;
/** M-2: bir oturumda kaç hamle. Match-3 gerilimi hamle kıtlığından gelir. */
const HAMLE_BUTCESI = 25;
/** Tuvalin oyun alanından taştığı pay (px): kırıntılar çerçevenin dışına saçılabilsin. */
const TASMA = 28;
/** Yatay telefon (öbür oyunların `KISA_YATAY` ölçütüyle aynı): tahta tam boy, paneller yanlarda. */
const KISA_YATAY = "(orientation: landscape) and (max-height: 520px)";

/**
 * Zorluğa göre kart ÇEŞİDİ: Kolay 3, Orta 4, Zor 5.
 *
 * ⚠️ Bu oyunda zorluk HIZ değil ÇEŞİTLİLİK: az çeşitte üçlüler kendiliğinden
 * oluşuyor (kolay — zincirler daha sık), çok çeşitte çocuk aramak zorunda
 * kalıyor. 3'ün altına inilmez — 2 çeşitte tahta kendi kendini patlatıyor.
 */
function cesitSayisi(): number { return tahtaBoyu(TYPES_COUNT, 3, 6); }

/** Durgun tahtada ipucu gelmeden önce geçen süre — küçük çocuğa daha erken. */
const IPUCU_SN = { kolay: 3.5, orta: 5, zor: 6.5 } as const;

const OVGU_TR = ["", "Süper!", "Harika!", "Muhteşem!", "Şahane!"];
const OVGU_EN = ["", "Super!", "Great!", "Awesome!", "Amazing!"];
const ODUL_SIMGE: Record<OzelTur, string> = { roketY: "🚀", roketD: "🚀", kutu: "🎁", kelebek: "🦋", top: "🌈" };

/**
 * Bonus soru — TAHTANIN KENDİ ŞEKERLERİYLE (7 Kasım 2026). `secenekler[i]` tahtadaki `hucreler[i]`
 * şekeridir; ses bitince (`acik`) o şekerlerden birine dokunmak cevaptır. Eskiden tahtanın üstünü
 * kapatan ayrı bir sınav ekranıydı — "oyun durur, ders başlar" ayrımını öğretiyordu.
 */
interface Sinav {
  hedef: ContentItem; secenekler: ContentItem[]; odul: OzelTur; secilen: string | null;
  hucreler: Array<[number, number]>; acik: boolean; acikAt: number;
  /** Ölçüm: tahta dışı soru mu (yoksa eski yol yedeği), hedef açılış anında BİLİNEN kart mıydı. */
  tahtaDisi: boolean; bilinen: boolean;
}

/** Ölçüm olayı (anonim huni tablosu, `app = OLCUM_APP`); ölçüm oyunu asla bozmaz. */
const olc = (olay: string, ayrinti: Record<string, string | number | boolean | null>) => huniOyun(OLCUM_APP, olay, ayrinti);

/** Motorun ses olayı → juice sesi. Etki vuruşları kısık "tık"la, oyuncunun eşleşmesi titreşimle. */
function sesCal(s: MotorSesi, seri: number) {
  switch (s) {
    case "secim": sfx("secim"); break;
    case "takas": sfx("takas"); break;
    case "geriDon": sfx("geriDon"); break;
    case "pop": sfx("sekerPop", { seri, titresim: seri === 0 ? "hafif" : false }); break;
    case "vurus": sfx("sekerTik", { seri: Math.min(9, seri) }); break;
    case "ozelDogdu": sfx("ozelDogdu"); break;
    case "roket": sfx("roket"); break;
    case "kutu": sfx("kutuPatla"); break;
    case "kelebek": sfx("kelebek"); break;
    case "kelebekKon": sfx("sekerPop", { seri: 6, titresim: false }); break;
    case "top": sfx("gokkusagi"); break;
    case "kombo": sfx("kombo"); break;
    case "karistir": sfx("karistir"); break;
    case "donustu": sfx("sekerTik", { seri: Math.min(9, 3 + seri) }); break;
    case "ovgu": sfx("ovgu", { seri }); break;
    case "hedef": sfx("hedefTik"); break;
  }
}

/** Şıkkın şeker zemini — tahtadaki taşla AYNI renk (çocuk taşı tanısın). */
function sekerZemin(paletSira: number): React.CSSProperties {
  const r = SEKER_PALET[paletSira] ?? SEKER_PALET[0];
  return {
    background: `radial-gradient(circle at 30% 24%, rgba(255,255,255,0.85), rgba(255,255,255,0) 38%), radial-gradient(circle at 35% 30%, ${r.acik}, ${r.ana} 55%, ${r.koyu})`,
    boxShadow: `inset 0 -6px 0 rgba(0,0,0,0.18), 0 0 0 4px ${r.kenar}, 0 8px 16px rgba(30,0,60,0.35)`,
  };
}

const Match3Game = () => {
  // Tam ekran düğmesi başlıkta (kullanıcı, 21 Aralık 2026: her oyunda isteyen tam ekran oynasın). Çıkınca kapanır.
  useTamEkranYasami();
  const oturum = useOyunOturumu();
  const en = getGameLang() === "en";

  // --- motor ve tuval
  const motorRef = useRef<UcluMotor | null>(null);
  const cizerRef = useRef<SekerCizer | null>(null);
  const alanRef = useRef<HTMLDivElement>(null);
  const tahtaRef = useRef<HTMLDivElement>(null);
  const tuvalRef = useRef<HTMLCanvasElement>(null);
  const hedefRef = useRef<HTMLSpanElement>(null);
  // ⚠️ SARSINTI TRAVMA MODELİYLE ve YALNIZ TAHTADA (gameFeel kuralı): sayfa
  // sarsılmaz, başlık ve hamle sayısı okunur kalır. 2B'de genlik küçük (7px).
  const sarsinti = useRef(createSarsinti(7, 0.012));
  // Donma karesi: kutu ve kombo patlamasında 60-80 ms — "bu ÖNEMLİYDİ".
  const hitstop = useRef(createHitstop());

  /** 🧪 Geliştirmede zamanı elle sürmek için (görsel kayıt kare kare, tekrarlanabilir). */
  const elleRef = useRef(false);
  /**
   * ⚠️ UYARLANIR ÇÖZÜNÜRLÜK (Parti/Yarış'ın `_perf.ts` dersi): tuvalde pahalı
   * olan PİKSEL DOLDURMAK. Kare süresi ölçülür — cihaz sınıfı tahmin edilmez;
   * hareketli anlarda 1 sn'lik pencerenin ortalaması 26 ms'yi aşarsa piksel
   * oranı bir basamak iner (2 → 1.6 → 1.3 → 1). Geri ÇIKMAZ: salınım olmasın.
   * ⚠️ Pencere SANİYEYLE ölçülür, kare sayısıyla değil (yavaş cihaz da çabuk
   * düzelsin) ve arka plandan dönüşteki uzun kare sayılmaz.
   */
  const dprTavan = useRef(2);
  /** Font yüklemesi bir kez beklendi mi (bkz. `yerlesim`: font gelmezse döngüye girmesin). */
  const fontBeklendi = useRef(false);

  // --- oyun durumu
  const turlarRef = useRef<ContentItem[]>([]);
  const renklerRef = useRef<number[]>([]);
  const [turlar, setTurlar] = useState<ContentItem[]>([]);
  const [renkler, setRenkler] = useState<number[]>([]);
  const aktifSiparis = useRef<Siparis | null>(null);
  const [siparis, setSiparis] = useState<Siparis | null>(null);
  const [siparisVurus, setSiparisVurus] = useState(0);
  const [siparisParla, setSiparisParla] = useState(false);
  const tamamRef = useRef(0);
  const [bonus, setBonus] = useState(0);
  const puanRef = useRef(0);
  const gosterilen = useRef(0);
  const [puan, setPuan] = useState(0);
  const [kalan, setKalan] = useState(HAMLE_BUTCESI);
  const hamleSayisi = useRef(0);
  const finalRef = useRef(false);
  const [finalYazi, setFinalYazi] = useState(false);
  const [bitti, setBitti] = useState(false);
  const [sinav, setSinavDurum] = useState<Sinav | null>(null);
  const sinavRef = useRef<Sinav | null>(null);
  const setSinav = useCallback((v: Sinav | null) => { sinavRef.current = v; setSinavDurum(v); }, []);
  const cevaplaRef = useRef<(i: number) => void>(() => {});
  /**
   * MASKOT tahtanın altında oyuna tepki verir: büyük zincirde/komboda/siparişte
   * kutlar, bonus soruda soruyu gösterir. ⚠️ Poz SEYREK değişir (olay başına),
   * kare başına React çalışmaz. Kısa ekranda gizli (sayfa kaymasın).
   */
  const [poz, setPoz] = useState<BuddyPose>("wave");
  const pozT = useRef(0);
  const pozVer = useCallback((p: BuddyPose, ms = 1300) => {
    setPoz(p);
    const id = ++pozT.current;
    oturum.zamanla(() => { if (pozT.current === id) setPoz("idle"); }, ms);
  }, [oturum]);
  /** Havuzda 3 tür yoksa (Serbest Oyun'da az kart görülmüş) oyun kurulamaz. */
  const [yetersiz, setYetersiz] = useState(false);
  const rapor = useOyunSonu("match3", bitti, puan, { birim: "puan" });

  /**
   * 🎀 KURDELELİ SORU (veli seçimi B, `_ucluSoru.ts`): tahtada hep N kurdeleli şeker; kurdeleler BÖLÜM
   * TAKVİMİYLE olgunlaşır (tempoya sorulmaz). Olgun kurdeleye dokunmak soruyu açar ("kapi"); dokunulmazsa
   * `TETIK_HAMLE` sonra tempoya sorulur ("araya"). Bölüm başına sayaçlar (`kur` sıfırlar) ve ölçüm burada.
   */
  const kurdeleRef = useRef({ verilen: 0, olgunHamle: 0, olgunAt: 0, sonArayaHamle: null as number | null, acilan: 0, dogru: 0 });
  /**
   * Kurulmayı bekleyen soru (tahta dursun diye girdi kapalı). `tetik`: dokunulan kurdele. `plan`: BİR
   * KEZ kurulan plan (hedef dahil) — beklerken SRS seçicisi yeniden çağrılmasın. `kaynak`: kapi/araya.
   */
  const bekleyenSoru = useRef<{ tetik: Hucre | null; plan: SoruPlani | null; kaynak: AcilisKaynagi; tahtaDisiYok?: boolean } | null>(null);
  /**
   * Yedek (eski) sorunun planı: BİR KEZ kurulur, soru açılana kadar saklanır — kurulamadığı her denemede
   * `araSoruHedefi` yeniden çağrılıp SRS seçicisinin listeleri kirlenmesin. `kur` ve başarılı açılış siler.
   */
  const yedekPlan = useRef<{ hedef: ContentItem; secenekler: ContentItem[] } | null>(null);
  /** Açılan soruya zaman aşımı kurar (cevapsız soru tahtayı süresiz kilitlemesin). */
  const zamanAsimiRef = useRef<(q: Sinav, j: number) => void>(() => {});
  /** Bu tahtada adı söylenmiş harfler: yeni harf ancak duyulduktan sonra sorulur (`tanisilacaklar`). */
  const duyulan = useRef(new Set<string>());
  /** Sorulan hedefler (kimlik → öğe): ödül şekeri patlayınca kelime yankılanır. */
  const sorulanlar = useRef(new Map<string, ContentItem>());
  /** Ölçüm: son cevap (cevaptan sonraki `SONRA_CIKIS_MS` içinde çıkış sayılır). */
  const sonCevap = useRef<{ t: number; bilinen: boolean } | null>(null);
  const soruDeneRef = useRef<(tetik: Hucre | null, kaynak: AcilisKaynagi) => void>(() => {});
  /** Durgun an: bekleyen soru, takvimdeki olgunlaşma ya da kendiliğinden açılma. */
  const kurdeleSakinRef = useRef<() => void>(() => {});
  const olgunlastirRef = useRef<() => boolean>(() => false);

  // --- kelime sesi: aynı anda tek kayıt, soru varken susar (`_ucluKonusma.ts`)
  const konusma = useRef(konusmaKur<ContentItem>({
    cal: (item) => { duyulan.current.add(item.id); return playItem(item); },
    engel: () => !!sinavRef.current || !!motorRef.current?.soruBekleniyor(),   // motorun `tanit` kararıyla AYNI durum
    simdi: () => performance.now(),
    jeton: () => oturum.jeton(),
    gecerli: (j) => oturum.gecerli(j),
  }));
  const konus = useCallback((item: ContentItem, oncelikli: boolean) => konusma.current.konus(item, oncelikli), []);
  /** Soru sesi: çalan eşleşme kelimesi biter, kısa boşluk, sonra çalar; bekleyen kelime atılır. */
  /** Sessizlik sırasında "Tekrar dinle": soru kelimesi o an çalar, sıradaki çalış iptal (`soruSesiSirasi`). */
  const soruHemen = useRef<{ id: string; h: () => boolean } | null>(null);
  const soruSesiCal = useCallback((q: Sinav, j: number, basladi: () => void): Promise<void> => soruSesiSirasi(konusma.current, {
    bekleMs: 2500,   // takılan kelime en çok bu kadar beklenir
    simdi: () => performance.now(),   // soru kelimesinden önce kısa boşluk (`SORU_BOSLUK_MS`)
    basladi,
    hemenKaydet: (h) => { soruHemen.current = { id: q.hedef.id, h }; },
    zamanla: (fn, ms) => oturum.zamanla(fn, ms, j),
    // ⚠️ Nesne değil KİMLİK: yedek `ac` `setSinav({ ...q })` ile yeni nesne yazar.
    gecerli: () => oturum.gecerli(j) && soruAyniMi(sinavRef.current, q),
    cal: () => playItem(q.hedef),
  }), [oturum]);

  /** Bir DOM öğesinin merkezi, tuvalin CSS pikselinde. */
  const tuvalNoktasi = useCallback((el: Element | null) => {
    const alan = alanRef.current;
    if (!el || !alan) return null;
    const a = alan.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2 - a.left + TASMA, y: r.top + r.height / 2 - a.top + TASMA };
  }, []);

  // --- yerleşim: tuval boyu, tahtanın yeri, sprite'lar
  const yerlesim = useCallback(() => {
    const alan = alanRef.current, tahta = tahtaRef.current, tv = tuvalRef.current, m = motorRef.current;
    if (!alan || !tahta || !tv || !m) return;
    const a = alan.getBoundingClientRect(), t = tahta.getBoundingClientRect();
    if (t.width < 10) return;
    const dpr = Math.min(dprTavan.current, window.devicePixelRatio || 1);
    const W = a.width + TASMA * 2, H = a.height + TASMA * 2;
    tv.style.width = `${W}px`;
    tv.style.height = `${H}px`;
    const pw = Math.round(W * dpr), ph = Math.round(H * dpr);
    if (tv.width !== pw) tv.width = pw;
    if (tv.height !== ph) tv.height = ph;
    const h = t.width / SUTUN;
    let cz = cizerRef.current;
    if (!cz || cz.px !== Math.max(8, Math.round(h * dpr)) || cz.dpr !== dpr || cz.yuzler.length !== turlarRef.current.length) {
      cz = new SekerCizer(h, dpr, turlarRef.current.map((x) => x.emoji ?? ""), renklerRef.current);
      cizerRef.current = cz;
      // ⚠️ Yedek fontla çizilen yüz KALICI olmasın: font gelince yeniden kur.
      // ⚠️ YALNIZ BİR KEZ: yükleme başarısız olsa da söz ÇÖZÜLÜR (`catch`); font hâlâ hazır değilken
      // her kurulum yeniden beklerse çözülmüş söz anında döner ve sonsuz mikro-görev döngüsü oyunu
      // DONDURUR (video çekiminde görüldü). Font gelmezse yedek fontla çizime devam edilir.
      if (!cz.fontHazir && !fontBeklendi.current) {
        fontBeklendi.current = true;
        void kartFontunuYukle().then(() => { cizerRef.current = null; yerlesimRef.current(); });
      }
    }
    m.baglan(tv.getContext("2d"), cz, { ox: t.left - a.left + TASMA, oy: t.top - a.top + TASMA, h, W, H, dpr });
  }, []);
  const yerlesimRef = useRef(yerlesim);
  yerlesimRef.current = yerlesim;

  // --- bonus soru (tahtada)
  const sinavKapat = useCallback((odul?: OzelTur) => {
    motorRef.current?.soruBitir(odul);
    setSinav(null);
  }, [setSinav]);

  /** Ölçüm: soru açıldı (kurdele fırsatı kullanıldı). */
  const acildi = useCallback((kaynak: AcilisKaynagi) => {
    const ku = kurdeleRef.current;
    ku.acilan++;
    olc("kurdele_ac", {
      k: ku.verilen, gecikme_ms: Math.round(performance.now() - ku.olgunAt), kendi: kaynak === "kapi",
      hamle_fark: hamleSayisi.current - ku.olgunHamle,
    });
  }, []);

  /**
   * ESKİ SORU YOLU — YEDEK: tahta dışı soru kurulamazsa (görülmüş tahta dışı kart ya da çeldirici yok)
   * tahtadaki türlerin kendi renkli şekerleriyle, 3 şık. Yalnız olgun kurdele açılırken çağrılır; tempo
   * izni çağıranda alınmıştır ("kapi" dokunuşta, "araya" kendiliğinden açılmada). true: soru açıldı.
   */
  const eskiSoruKur = useCallback((): boolean => {
    const m = motorRef.current;
    if (!m) return false;
    // Oynanabilir harf üçten azsa tahtadaki bütün harfler: yoksa kurdeleye dokunuş boşa gidiyordu (az harfli çocuk). Şıkların
    // tahtada durması yeter, onu `soruKur` sınar.
    const oynanan = m.oynanabilir().map((i) => turlarRef.current[i]).filter(Boolean);
    const olasi = oynanan.length >= 3 ? oynanan : turlarRef.current;
    if (olasi.length < 3) return false;
    // Hedefi SRS seçer (tahtadaki kartlar arasından); doza yaklaşıldıysa bilinen kartlardan. Plan BİR KEZ
    // kurulur: kurulamazsa saklanır, sonraki denemede seçici yeniden çağrılmaz.
    if (!yedekPlan.current) {
      const h = araSoruHedefi(olasi) ?? olasi[Math.floor(Math.random() * olasi.length)];
      yedekPlan.current = { hedef: h, secenekler: shuffle([h, ...pickWrongs(olasi, h, TAHTA_SIK - 1)]) };
    }
    const { hedef, secenekler } = yedekPlan.current;
    const turler = secenekler.map((o) => turlarRef.current.indexOf(o));
    const hucreler = m.soruKur(turler, (i) => cevaplaRef.current(i), ACILIS_BEKLE_SN);
    if (!hucreler) return false;   // bir seçenek tahtada hazır değil: soru sorulmaz (plan saklı)
    yedekPlan.current = null;
    soruSoruldu();
    // Ödül yüke göre (kurdele kuralı; yedek yolda da bedava ödül yok).
    const odul: OzelTur = yukOdulu(m.yuk);
    preloadItems([hedef]);
    const q: Sinav = {
      hedef, secenekler, odul, secilen: null, hucreler: hucreler as Array<[number, number]>, acik: false, acikAt: 0,
      tahtaDisi: false, bilinen: getGameItemLevel(hedef) >= KOLAY_SEVIYE,
    };
    setSinav(q);
    pozVer("point", 2600);
    const j = oturum.jeton();
    // Şıklar SES BİTİNCE açılır (Macera kabarcık dersi); ses gelmezse soru kelimesi başladıktan en geç 2,34 sn sonra.
    const ac = () => {
      if (!oturum.gecerli(j) || sinavRef.current !== q || q.acik) return;
      q.acik = true; q.acikAt = performance.now();
      motorRef.current?.soruAc();
      setSinav({ ...q });
      zamanAsimiRef.current(q, j);
    };
    // Şıkların yedek açılışı soru kelimesi BAŞLAYINCA sayılır (önündeki boşluk değişken: `soruSesiSirasi`).
    oturum.zamanla(() => { void soruSesiCal(q, j, () => oturum.zamanla(ac, 2340, j)).then(() => oturum.zamanla(ac, 250, j)); }, 260, j);
    return true;
  }, [oturum, pozVer, setSinav, soruSesiCal]);

  /**
   * OLGUN KURDELEDEN SORU KUR. Tempo izni ÇAĞIRANDA alınmıştır (dokunuş "kapi", kendiliğinden "araya").
   * Tahta durgun değilse girdi kapanır ve ilk durgun anda yeniden denenir — soru iptal edilmez. Şıklar
   * kurdeleli şekerlerde (dokunulan kurdele ilk şık); hazır kurdele yetmezse o an kurdele takılır.
   */
  const soruDene = useCallback((tetik: Hucre | null, kaynak: AcilisKaynagi) => {
    const m = motorRef.current;
    if (!m || sinavRef.current || finalRef.current || !m.olgun) { bekleyenSoru.current = null; m?.soruBekle(false); return; }
    if (m.kalanHamle <= 0) { bekleyenSoru.current = null; m.soruBekle(false); return; }
    const bek = bekleyenSoru.current;
    const tt = tetik ?? bek?.tetik ?? null;
    const kk = bek?.kaynak ?? kaynak;
    if (!m.sakinMi()) {
      bekleyenSoru.current = { tetik: tt, plan: bek?.plan ?? null, kaynak: kk, tahtaDisiYok: bek?.tahtaDisiYok };
      m.soruBekle(true);
      return;
    }
    // Plan BİR KEZ kurulur; saklı plan ancak tahta dışı şartı bozulduysa yeniden kurulur. Tahta dışı plan bir
    // kez kurulamadıysa (`tahtaDisiYok`) yeniden denenmez: doğrudan yedek yol.
    let plan = bek?.plan && planTahtaDisi(bek.plan, turlarRef.current) ? bek.plan : null;
    if (!plan && !bek?.tahtaDisiYok) {
      const havuz = vurulanHavuz("match3", gamePool()), tahta = turlarRef.current;
      plan = soruPlaniKur({
        havuz, tahta, tanisilacak: tanisilacaklar({ havuz, tahta, duyulan: duyulan.current, goruldu: isItemSeen, seviye: getGameItemLevel }), goruldu: isItemSeen, hedefSec: araSoruHedefi,
        // Veli kararı (27 Kasım 2026): şık sayısı kurdele sayısı kadardır (Kolay 3, öbürü 4); rastgele cevabın tutma
        // şansı düşsün. Zayıf kartta 2'ye inmez (kart seviyesinden bağımsız).
        sikSayisi: () => kurdeleHedefi(getZorluk()),
        yanlisSec: (p, h, n) => pickWrongs(p, h, n, { distinctEmoji: true }), karistir: shuffle,
        tahtayaDus: false,
      });
      // Az harf görmüş çocukta seçici tahtadaki YENİ harfi seçti: soru tahtanın kendi şekerleriyle kurulur (plan saklanır).
      if (plan && !plan.tahtaDisi) { yedekPlan.current = { hedef: plan.hedef, secenekler: plan.secenekler }; plan = null; }
    }
    if (!plan) {
      // Tahta dışı soru kurulamadı: ESKİ yolla (tahtadaki türler) sorulur. Kurulamazsa kurdele olgun kalır,
      // sonraki durgun anda saklı yedek planla yeniden denenir.
      m.soruBekle(false);
      if (eskiSoruKur()) { bekleyenSoru.current = null; acildi(kk); }
      else bekleyenSoru.current = { tetik: null, plan: null, kaynak: kk, tahtaDisiYok: true };
      return;
    }
    const n = plan.secenekler.length;
    const hazir = m.hazirSiradanlar();
    const kur = hazir.filter((x) => x.kurdele).map((x) => x.h);
    const ilk = tt && kur.some((h) => h[0] === tt[0] && h[1] === tt[1]) ? [tt] : [];
    let hucreler: Hucre[] = [...ilk, ...uzakHucreler(kur, n - ilk.length, Math.random, ilk)];
    // Hazır kurdele yetmezse hazır sıradan şekerlere kurdele takılır — ama YALNIZ soru kurulursa.
    const ek = hucreler.length < n
      ? uzakHucreler(hazir.filter((x) => !x.kurdele).map((x) => x.h), n - hucreler.length, Math.random, hucreler) : [];
    hucreler = [...hucreler, ...ek];
    const kurulan = hucreler.length === n
      ? m.soruKurYuzlu(hucreler, plan.secenekler.map((o) => o.emoji ?? ""), (i) => cevaplaRef.current(i), { bekle: ACILIS_BEKLE_SN, yanki: plan.hedef.id })
      : null;
    // Şık yerleşmedi (tahta özel taşla dolu): girdi açılır, sonraki durgun anda yeniden (plan saklı).
    if (!kurulan) { bekleyenSoru.current = { tetik: null, plan, kaynak: kk }; m.soruBekle(false); return; }
    if (ek.length) m.kurdeleTak(ek);
    bekleyenSoru.current = null;
    soruSoruldu();
    acildi(kk);
    const hedef = plan.hedef;
    sorulanlar.current.set(hedef.id, hedef);
    const odul: OzelTur = yukOdulu(m.yuk);
    preloadItems([hedef]);
    const q: Sinav = {
      hedef, secenekler: plan.secenekler, odul, secilen: null, hucreler: kurulan as Array<[number, number]>, acik: false, acikAt: 0,
      tahtaDisi: true, bilinen: getGameItemLevel(hedef) >= KOLAY_SEVIYE,
    };
    setSinav(q);
    pozVer("point", 2600);
    const j = oturum.jeton();
    const ac = () => {
      if (!oturum.gecerli(j) || sinavRef.current !== q || q.acik) return;
      q.acik = true; q.acikAt = performance.now();
      motorRef.current?.soruAc();
      setSinav({ ...q });
      zamanAsimiRef.current(q, j);
    };
    // Şıkların yedek açılışı soru kelimesi BAŞLAYINCA sayılır (önündeki boşluk değişken: `soruSesiSirasi`).
    oturum.zamanla(() => { void soruSesiCal(q, j, () => oturum.zamanla(ac, 2340, j)).then(() => oturum.zamanla(ac, 250, j)); }, 260, j);
  }, [oturum, pozVer, setSinav, eskiSoruKur, acildi, soruSesiCal]);
  soruDeneRef.current = soruDene;

  /**
   * ZAMAN AŞIMI: şıklar açıldıktan `SORU_ZAMAN_ASIMI_MS` sonra cevap yoksa soru kapanır — tahta süresiz
   * kilitli kalmaz. SRS'e YAZILMAZ, ödül yok, yük durur; kurdele söner (o fırsat kullanılmış sayılır).
   */
  zamanAsimiRef.current = (q: Sinav, j: number) => {
    oturum.zamanla(() => {
      // ⚠️ `ac` ekrana KOPYA yazar (`setSinav({ ...q })`): nesne karşılaştırması hiç tutmuyor, soru hiç kapanmıyordu. Açılış
      // anı da aynı olmalı: aynı harf kısa sürede yeniden sorulursa eski sayaç yeni soruyu kapatmasın.
      const acikSoru = sinavRef.current;
      if (!oturum.gecerli(j) || !soruAyniMi(acikSoru, q) || acikSoru?.acikAt !== q.acikAt) return;
      soruZamanAsimi();
      olc("soru_zaman_asimi", { bilinen: q.bilinen });
      sinavKapat();
    }, SORU_ZAMAN_ASIMI_MS, j);
  };

  /** Takvimdeki olgunlaşma (ya da geliştirme kancası): kurdeleler olgunlaşır; olduysa true. */
  olgunlastirRef.current = () => {
    const m = motorRef.current;
    if (!m || m.olgun || finalRef.current) return false;
    m.olgunlas();
    if (!m.olgun) return false;
    const ku = kurdeleRef.current;
    ku.verilen++;
    ku.olgunHamle = hamleSayisi.current;
    ku.olgunAt = performance.now();
    ku.sonArayaHamle = null;
    olc("kurdele_olgun", { hamle: hamleSayisi.current, k: ku.verilen });
    return true;
  };

  /**
   * DURGUN AN (hamle varken): bekleyen soru varsa kurulur; olgun kurdele yoksa takvime bakılır
   * (`olgunlasmaVakti`, tempoya sorulmaz); olgun kurdele dokunulmadan `TETIK_HAMLE` beklediyse hamle
   * başına en çok bir kez tempoya sorulur (`acilisKarari` → "araya"); izin yoksa olgun bekler.
   */
  kurdeleSakinRef.current = () => {
    const m = motorRef.current;
    if (!m || sinavRef.current || finalRef.current) return;
    if (bekleyenSoru.current) { soruDene(null, bekleyenSoru.current.kaynak); return; }
    const ku = kurdeleRef.current, n = hamleSayisi.current;
    if (!m.olgun) {
      if (olgunlasmaVakti(n, ku.verilen)) olgunlastirRef.current();
      return;
    }
    if (acilisKarari({ dokunus: false, olgunHamle: ku.olgunHamle, hamle: n, sonArayaHamle: ku.sonArayaHamle }) === "araya") {
      ku.sonArayaHamle = n;
      if (soruIzni("araya")) soruDene(null, "araya");
    }
  };

  // --- kurulum (ilk açılış, Tekrar, dil değişimi)
  const kur = useCallback(() => {
    // Serbest Oyun kipinin havuzu zaten yalnız görülmüş harflerdir: orada tahta eskisi gibi kurulur.
    const havuz = vurulanHavuz("match3", gamePool());
    const t = getGameMode() === "super"
      ? tahtaKartlari({
        havuz, n: cesitSayisi(), sik: kurdeleHedefi(getZorluk()), goruldu: isItemSeen, kume: pickCluster,
        uyusur: (a, b) => !sameSound(a, b) && a.emoji !== b.emoji,
      })
      : pickCluster(havuz, cesitSayisi());
    turlarRef.current = t;
    const rk = renkAta(t.map((x) => x.emoji ?? ""));
    renklerRef.current = rk;
    setTurlar(t);
    setRenkler(rk);
    const s0 = siparisAc(t);
    aktifSiparis.current = s0;
    setSiparis(s0);
    tamamRef.current = 0; setBonus(0);
    puanRef.current = 0; gosterilen.current = 0; setPuan(0);
    setKalan(HAMLE_BUTCESI);
    hamleSayisi.current = 0;
    kurdeleRef.current = { verilen: 0, olgunHamle: 0, olgunAt: 0, sonArayaHamle: null, acilan: 0, dogru: 0 };
    // Tekrar / dil değişimi oyundan çıkış değildir: son cevabın "çıkış" penceresi kapanır.
    sonCevap.current = null;
    yedekPlan.current = null;
    finalRef.current = false; setFinalYazi(false);
    setBitti(false); setSinav(null);
    konusma.current.sifirla();
    duyulan.current = new Set();
    bekleyenSoru.current = null;
    sorulanlar.current = new Map();
    cizerRef.current = null;
    motorRef.current = null;
    setYetersiz(t.length < 3);
    if (t.length < 3) return;
    preloadItems(t);
    const m = new UcluMotor({
      turSayisi: t.length,
      turSec: () => Math.max(0, t.indexOf(agirlikliSec(t, aktifSiparis.current))),
      hamle: HAMLE_BUTCESI,
      sarsinti: sarsinti.current,
      hitstop: hitstop.current,
      ipucuSn: IPUCU_SN[getZorluk()],
      ovgu: (sev) => (getGameLang() === "en" ? OVGU_EN : OVGU_TR)[sev] ?? "",
      olaylar: {
        ses: sesCal,
        puan: (n) => { puanRef.current += n; },
        hamle: (k) => { hamleSayisi.current++; setKalan(k); },
        eslesme: (e) => {
          const item = turlarRef.current[e.tur];
          if (!item) return;
          // M-1: bu eşleşme siparişi karşıladı mı?
          const so = siparisIsle(aktifSiparis.current, item.id, turlarRef.current);
          aktifSiparis.current = so.siparis;
          if (so.isabet) {
            puanRef.current += e.adet;   // sipariş bonusu (çift puan)
            // Royal Match'in hedef toplama hissi: kazanılan şeyin RESMİ panele
            // uçar, sayaç ancak resim VARINCA düşer — göz neyin nereye gittiğini görür.
            const hedef = tuvalNoktasi(hedefRef.current);
            const mm = motorRef.current;
            if (hedef && mm) {
              e.yerler.slice(0, 3).forEach((p, i) => mm.yuzUcur(e.tur, p, hedef, i * 0.07, () => {
                sesCal("hedef", 0);
                setSiparisVurus((v) => v + 1);
                if (i === 0) setSiparis(aktifSiparis.current);
              }));
            } else setSiparis(so.siparis);
          } else setSiparis(so.siparis);
          if (so.tamam) {
            pozVer("celebrate");
            tamamRef.current += 1;
            setBonus(tamamRef.current);
            setSiparisParla(true);
            oturum.zamanla(() => setSiparisParla(false), 800);
            sfx("seri");
          }
          // Motor `tanit` dediği grupta kartın ADI söylenir (taşlar da parlar): hamle başına en çok iki, aynı anda patlayan
          // gruplardan yalnız biri, ikincisi ilk parlama ve kelime bitince. Öbürleri sessiz patlar. Soruyla çakışmaz
          // (`konusma.engel`). Sipariş isabeti öncelikli.
          if (e.tanit) konus(item, so.isabet);
        },
        sakin: () => {
          const mm = motorRef.current;
          if (!mm) return;
          if (mm.kalanHamle <= 0) {
            if (finalRef.current) return;
            finalRef.current = true;
            setFinalYazi(true);
            pozVer("celebrate", 2600);
            oturum.zamanla(() => setFinalYazi(false), 1500);
            bekleyenSoru.current = null;
            // Açılmadan kalan olgun kurdele SESSİZCE söner: ödül yok, soru yok, SRS'e yazım yok.
            if (mm.olgun) { olc("kurdele_sondu", { k: kurdeleRef.current.verilen }); mm.olgunSondur(); }
            mm.finalBaslat(tamamRef.current + 1, tuvalNoktasi(hedefRef.current));
            return;
          }
          kurdeleSakinRef.current();
        },
        finalBitti: () => {
          // Bölüm bitti: sonuç kartına geçiş "soru sonrası çıkış" sayılmaz.
          sonCevap.current = null;
          const ku = kurdeleRef.current;
          olc("bolum_bitti", { puan: puanRef.current, firsat: ku.verilen, acilan: ku.acilan, dogru: ku.dogru, hamle: hamleSayisi.current });
          oturum.zamanla(() => setBitti(true), 650);
        },
        ovgu: (sev) => { if (sev >= 2) pozVer("celebrate"); },
        // Olgun kurdeleye dokunuldu: çocuğun kendi açtığı kapı ("kapi" — kısılmaz, açılınca sayılır).
        tetik: (r, c) => {
          if (sinavRef.current || finalRef.current || !soruIzni("kapi")) return;
          // Bekleyen soru varken dokunuş yutulmaz: taş sallanır ve bekleyen soru (kendi kaynağıyla) hemen yeniden denenir.
          const bek = bekleyenSoru.current;
          if (bek) motorRef.current?.salla(r, c);
          soruDeneRef.current([r, c], bek ? bek.kaynak : "kapi");
        },
        // Sorudan kazanılan ödül şekeri patladı: kelime bir kez daha (yankı).
        yanki: (id) => { const it = sorulanlar.current.get(id); if (it) konus(it, true); },
      },
      soruKip: "kurdeleYuk",
      kurdeleSayisi: kurdeleHedefi(getZorluk()),
      tanitSayisi: 2,
      konusuyor: () => konusma.current.caliyor(),   // kelime sürerken hamlenin ikinci tanıtımı verilmez
    });
    motorRef.current = m;
    pozVer("wave", 1800);
    requestAnimationFrame(() => yerlesimRef.current());
  }, [konus, oturum, pozVer, setSinav, tuvalNoktasi]);

  useEffect(() => {
    kur();
    const h = () => { oturum.yeniOturum(); kur(); };
    window.addEventListener("games-lang-change", h);
    return () => window.removeEventListener("games-lang-change", h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ölçüm: cevaptan sonraki kısa süre içinde oyundan çıkış (sayfa kapanışı ya da bileşenden ayrılma).
  useEffect(() => {
    const cik = () => {
      const s = sonCevap.current;
      if (!s || performance.now() - s.t > SONRA_CIKIS_MS) return;
      sonCevap.current = null;
      olc("soru_sonra_cikis", { bilinen: s.bilinen });
      huniHemenGonder();
    };
    // Android'de uygulama arka plana gidince sayfa kapanmaz, yalnız gizlenir: o da çıkış sayılır (aynı cevap için bir kez).
    const gizlen = () => { if (document.visibilityState === "hidden") cik(); };
    window.addEventListener("pagehide", cik);
    document.addEventListener("visibilitychange", gizlen);
    return () => { window.removeEventListener("pagehide", cik); document.removeEventListener("visibilitychange", gizlen); cik(); };
  }, []);

  // --- döngü: her kare motor adımı + çizim; puan HUD'u ≤ 11 Hz (React'i her karede çalıştırma)
  useEffect(() => {
    let id = 0, son = performance.now(), puanT = 0, seyrek = 0;
    let pencere = 0, pencereKare = 0;
    const kare = (t: number) => {
      id = requestAnimationFrame(kare);
      const dt = (t - son) / 1000;
      son = t;
      if (document.hidden) return;
      const m = motorRef.current;
      if (!m) return;
      if (!elleRef.current) m.adim(dt);
      // Durgun tahta (yalnız özel taş kanat çırpıyor/top dönüyor) saniyede 20 kez çizilir.
      const hareketli = m.hareketli();
      if (hareketli || elleRef.current || ++seyrek >= 3) { seyrek = 0; m.ciz(); }
      if (hareketli && dt < 1) {
        pencere += dt; pencereKare++;
        if (pencere >= 1) {
          if (pencere / pencereKare > 0.026 && dprTavan.current > 1) {
            dprTavan.current = Math.max(1, +(dprTavan.current - (dprTavan.current > 1.6 ? 0.4 : 0.3)).toFixed(2));
            cizerRef.current = null;
            yerlesimRef.current();
          }
          pencere = 0; pencereKare = 0;
        }
      }
      if (puanRef.current !== gosterilen.current && t - puanT > 90) {
        puanT = t;
        gosterilen.current = puanRef.current;
        setPuan(puanRef.current);
      }
    };
    id = requestAnimationFrame(kare);
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const alan = alanRef.current;
    if (!alan || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => yerlesimRef.current());
    ro.observe(alan);
    return () => ro.disconnect();
  }, []);

  // 🧪 Yalnız geliştirmede: görsel kayıt ve otomatik ölçüm için motor erişimi.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as { __m3?: unknown }).__m3 = {
      motor: () => motorRef.current,
      turlar: () => turlarRef.current,
      /** Zamanı dondur (true) / bırak (false). */
      dondur: (v: boolean) => { elleRef.current = v; },
      /** Kayıt için: o anki siparişin tür sırası. */
      siparisTur: () => turlarRef.current.findIndex((x) => x.id === aktifSiparis.current?.hedef.id),
      /** Kayıt için: siparişi belli bir türe kur. */
      siparisKur: (tur: number) => {
        const hedef = turlarRef.current[tur];
        if (!hedef) return;
        aktifSiparis.current = { hedef, kalan: 2, eslesme: 0 };
        setSiparis(aktifSiparis.current);
      },
      /** Otomatik oyuncu için: şu anki en iyi hamle (ya da null). */
      hamle: () => { const m = motorRef.current; return m ? hamleBul(m.turGoruntu()) : null; },
      /** Donukken `sn` saniye ilerlet (60 Hz adımlarla) ve çiz. */
      ileri: (sn: number) => {
        const m = motorRef.current;
        if (!m) return;
        for (let i = 0; i < Math.round(sn * 60); i++) m.adim(1 / 60);
        m.ciz();
      },
      /** Takvimi beklemeden kurdeleleri şimdi olgunlaştır (true: olgunlaştı). */
      tetikle: () => olgunlastirRef.current(),
      /** Soruyu ŞİMDİ aç, dokunmuş gibi ("kapi"): gerekirse önce olgunlaştırır. true: açıldı ya da durgunluğu bekliyor. */
      soruBaslat: () => {
        const m = motorRef.current;
        if (!m) return false;
        if (!m.olgun) olgunlastirRef.current();
        soruDeneRef.current(null, "kapi");
        return !!sinavRef.current || !!bekleyenSoru.current;
      },
      /** O anki soru: hedef ve şık kimlikleri, şık hücreleri, açık mı, seçilen. */
      soru: () => {
        const q = sinavRef.current;
        return q ? { hedef: q.hedef.id, secenekler: q.secenekler.map((o) => o.id), hucreler: q.hucreler, acik: q.acik, secilen: q.secilen } : null;
      },
      /** Yük, olgunluk, bekleyen soru, olgunlaşmadan bu yana hamle, bölümde verilen/açılan fırsat. */
      durum: () => {
        const m = motorRef.current, ku = kurdeleRef.current;
        return m ? { yuk: m.yuk, olgun: m.olgun, bekleyen: !!bekleyenSoru.current, tetikHamle: m.tetikBekliyor(), verilen: ku.verilen, acilan: ku.acilan } : null;
      },
    };
    return () => { delete (window as unknown as { __m3?: unknown }).__m3; };
  }, []);

  const reset = () => {
    oturum.yeniOturum();
    kur();
  };

  // Tahtadaki seçenek şekerine dokunuldu (motor çağırır; ses bitmeden gelen dokunuşu motor eler).
  cevaplaRef.current = (i: number) => {
    const q = sinavRef.current, m = motorRef.current;
    if (!q || q.secilen || !q.acik || !m) return;
    const opt = q.secenekler[i];
    const dogruI = q.secenekler.findIndex((o) => o.id === q.hedef.id);
    const dogru = i === dogruI;
    recordGameAnswer(q.hedef, dogru, {
      chosenId: opt.id, shownIds: q.secenekler.map((o) => o.id), gameId: "match3",
      optionCount: kanitSikSayisi(q.secenekler.length, q.tahtaDisi),
    });
    soruCevaplandi(dogru, performance.now() - q.acikAt);
    const sure = performance.now() - q.acikAt;
    olc("soru_cevap", {
      dogru, sure_ms: Math.round(sure), hizli_yanlis: hizliYanlis(dogru, sure), bilinen: q.bilinen,
      tahta_disi: q.tahtaDisi, sik: q.secenekler.length,
    });
    if (dogru) kurdeleRef.current.dogru++;
    sonCevap.current = { t: performance.now(), bilinen: q.bilinen };
    void playFeedback(dogru);
    m.soruSonuc(i, dogruI);
    setSinav({ ...q, secilen: opt.id });
    const j = oturum.jeton();
    if (dogru) {
      // Doğru cevap ÖDÜL taşır: dokunulan şeker oracıkta özel şekere döner.
      pozVer("celebrate");
      oturum.zamanla(() => sinavKapat(q.odul), 650, j);
    } else {
      // ⚠️ YANLIŞ CEVAP CEZA DEĞİL: doğru şeker yeşil halkayla gösterilir, kelime bir kez daha
      // dinletilir, oyun kaldığı yerden sürer.
      oturum.zamanla(() => void playItem(q.hedef), 550, j);
      oturum.zamanla(() => sinavKapat(), 1800, j);
    }
  };

  const dokunmaYeri = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };

  const renkSirasi = (item: ContentItem) => renkler[turlar.findIndex((x) => x.id === item.id)] ?? 0;
  const azHamle = kalan <= 5 && !bitti;

  return (
    <div
      className="m3-sayfa min-h-screen"
      style={{
        background:
          "radial-gradient(55% 35% at 12% 8%, rgba(255,255,255,0.6), transparent 70%)," +
          "radial-gradient(45% 30% at 92% 22%, rgba(255,214,240,0.75), transparent 70%)," +
          "radial-gradient(70% 45% at 50% 100%, rgba(255,205,160,0.7), transparent 72%)," +
          "linear-gradient(180deg, #c7b8ff 0%, #f3b4f2 48%, #ffd2d9 100%)",
      }}
    >
      <style>{`
        /* Genişlik ekranın YÜKSEKLİĞİNE de bağlı: yatay/kısa ekranda tahta sığsın, sayfa kaymasın. */
        .m3-tahta { width: min(calc(100% - 40px), calc((100vh - 215px) * ${SUTUN / SATIR})); aspect-ratio: ${SUTUN} / ${SATIR} }
        /* YATAY TELEFON (25 Aralık 2026): tahta tam boy ortada; sipariş, puan, hamle solda, soru şeridi sağda. Eskiden başlık ve
           panel tahtanın üstünde duruyor, taş 22 piksele iniyordu. Dik ekran ve tablet bu kurala girmez. */
        @media ${KISA_YATAY} {
          .m3-sayfa { --m3-boy: calc(100vh - 20px); --m3-boy: calc(100dvh - 20px); --m3-en: calc(var(--m3-boy) * ${SUTUN / SATIR});
            --m3-yan: calc((100vw - var(--m3-en)) / 2 - 24px); position: relative; height: 100vh; height: 100dvh; min-height: 0; overflow: hidden }
          .m3-sayfa main { max-width: none; padding: 0 }
          /* Başlık tahtanın iki yanında kalır; ortası dokunuşu yutmasın. */
          .m3-sayfa header { position: absolute; left: max(12px, env(safe-area-inset-left)); right: max(12px, env(safe-area-inset-right)); top: 0; pointer-events: none }
          .m3-sayfa header > * { pointer-events: auto }
          .m3-sayfa header h1 { display: none }
          .m3-tahta { width: var(--m3-en); margin: 0 auto; top: 10px }
          .m3-panel { position: absolute; left: max(12px, env(safe-area-inset-left)); top: 72px; width: min(var(--m3-yan), 210px); flex-wrap: wrap }
          .m3-panel > button { flex: 1 0 100% }
          .m3-panel > div { flex: 1 1 0; width: auto; min-height: 56px }
          .m3-soru { inset: 0 auto auto calc(100% + 20px); height: 100%; width: var(--m3-yan); margin: 0; align-items: center; justify-content: flex-start }
          .m3-yetersiz { margin: 72px auto 0; max-width: 28rem }
        }
        /* Bonus soru harfi açılırken hafif büyür (yalnız transform/opacity). */
        @keyframes m3-gir { 0% { transform: scale(0.85); opacity: 0 } 100% { transform: scale(1); opacity: 1 } }
        @keyframes m3-nabiz { 0%, 100% { transform: scale(1) } 50% { transform: scale(1.08) } }
        @keyframes m3-final { 0% { transform: scale(0.3) rotate(-8deg); opacity: 0 } 25% { transform: scale(1.15) rotate(-4deg); opacity: 1 }
          80% { transform: scale(1) rotate(-4deg); opacity: 1 } 100% { transform: scale(1.05) rotate(-4deg); opacity: 0 } }
      `}</style>
      <main className="container mx-auto max-w-xl px-3 pb-12">
        <PageHeader title={`🍬 ${currentGameTitle("match3", "Üçlü Eşleştir")}`} backTo="/oyunlar" centered onReset={reset} tamEkran />

        {yetersiz ? (
          <p className="m3-yetersiz mt-10 rounded-2xl bg-white/85 p-5 text-center font-bold text-muted-foreground shadow-card">
            {en ? "Learn a few more cards to play this game." : "Bu oyun için biraz daha harf öğrenmek gerekiyor."}
          </p>
        ) : (
          <div ref={alanRef} className="relative">
            {/* ÜST BİLGİ: sipariş · puan · hamle */}
            <div className="m3-panel relative z-10 flex items-stretch gap-2">
              {/* ⚠️ SORU SÜRERKEN SİPARİŞ GİZLİ ve SESSİZ (3 Aralık 2026, telefon): soru tahta DIŞI kelimeyi sorar,
                  sipariş hep tahtadaki bir kartı. Ekranda "Bul: tren 🔊" dururken soru "doktor" diyordu; panelin
                  hoparlörüne basan çocuk/veli soruyu değil siparişi duyuyordu. Yer tutulur (tahta kaymasın). */}
              <button
                // Kuyruktan geçer: soru kurulu ya da BEKLERKEN susar, soru öncesi boşluk bu kelimeyi de sayar.
                onClick={() => { if (siparis && !sinavRef.current) konus(siparis.hedef, true); }}
                disabled={!!sinav}
                aria-hidden={sinav ? true : undefined}
                className={cn(
                  "flex min-w-0 flex-1 items-center gap-2 rounded-2xl border-2 bg-white/90 px-3 py-1.5 shadow-card transition-transform active:scale-95",
                  siparisParla ? "border-emerald-400 bg-emerald-50" : "border-white",
                )}
                style={sinav ? { visibility: "hidden" } : undefined}
                aria-label={en ? "Listen to the order" : "Siparişi dinle"}
              >
                <Volume2 className="h-5 w-5 shrink-0 text-fuchsia-600" />
                <span className="text-xs font-extrabold text-muted-foreground">{en ? "Find:" : "Bul:"}</span>
                {siparis && (
                  <span
                    ref={hedefRef}
                    key={`v${siparisVurus}`}
                    className={cn("font-display text-3xl leading-[1.5]", siparisVurus > 0 && "animate-juice-pop")}
                  >
                    <EmojiView value={siparis.hedef.emoji ?? ""} />
                  </span>
                )}
                <span className="flex gap-1" aria-label={`${siparis?.kalan ?? 0}`}>
                  {Array.from({ length: siparis?.kalan ?? 0 }).map((_, i) => (
                    <span key={i} className="h-2.5 w-2.5 rounded-full bg-fuchsia-500 shadow-[0_0_0_2px_rgba(255,255,255,0.9)]" />
                  ))}
                </span>
                {bonus > 0 && (
                  <span key={`b${bonus}`} className="ml-auto shrink-0 animate-juice-pop rounded-full bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-700">
                    🚀×{bonus}
                  </span>
                )}
              </button>
              <div className="flex w-[74px] flex-col items-center justify-center rounded-2xl border-2 border-white bg-white/90 shadow-card">
                <div className="text-[10px] font-extrabold text-muted-foreground">{en ? "Score" : "Puan"}</div>
                <div key={puan} className="animate-juice-pop text-xl font-extrabold tabular-nums text-violet-700">{puan}</div>
              </div>
              <div
                className={cn(
                  "flex w-[66px] flex-col items-center justify-center rounded-2xl border-2 shadow-card",
                  azHamle ? "border-orange-300 bg-orange-50" : "border-white bg-white/90",
                )}
              >
                <div className="text-[10px] font-extrabold text-muted-foreground">{en ? "Moves" : "Hamle"}</div>
                <div key={kalan} className={cn("animate-juice-pop text-2xl font-extrabold tabular-nums", azHamle ? "text-orange-600" : "text-fuchsia-700")}>
                  {kalan}
                </div>
              </div>
            </div>

            {/* TAHTA: dokunma katmanı (çizim tuvalde, üstte) */}
            <div
              className="m3-tahta relative mx-auto mb-6 mt-6"
            >
              <div
                ref={tahtaRef}
                className="absolute inset-0 touch-none select-none"
                aria-label={en ? "Match board" : "Eşleştirme tahtası"}
                // ⚠️ DOKUNMA TEPKİSİ `pointerdown`'DA: taş seçmek bir CEVAP değil —
                // parmak değdiği an seçilir/kaydırılır (mobilHis kuralı).
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  const [x, y] = dokunmaYeri(e);
                  motorRef.current?.bas(x, y);
                }}
                onPointerMove={(e) => {
                  if (e.pointerType === "mouse" && e.buttons === 0) return;
                  const [x, y] = dokunmaYeri(e);
                  motorRef.current?.surukle(x, y);
                }}
                onPointerUp={(e) => {
                  const [x, y] = dokunmaYeri(e);
                  motorRef.current?.birak(x, y);
                }}
                onPointerCancel={() => motorRef.current?.birak(-1e4, -1e4)}
              />

              {finalYazi && (
                <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center">
                  <div
                    className="rounded-3xl bg-gradient-to-br from-amber-300 to-pink-400 px-6 py-3 text-center font-display text-3xl font-extrabold text-white shadow-elegant [text-shadow:0_3px_0_rgba(120,20,90,0.45)]"
                    style={{ animation: "m3-final 1.5s ease-out both" }}
                  >
                    🎉 {en ? "Sweet finale!" : "Şeker şenliği!"}
                  </div>
                </div>
              )}

              {/* 🎯 Bonus soru TAHTADA: seçenekler tahtanın kendi şekerleri (vurgu tuvalde). Burada
                  yalnız küçük bir şerit: 🔊 tekrar + ne yapılacağı + ödül. Tahtayı ÖRTMEZ. */}
              {sinav && (
                <div className="m3-soru pointer-events-none absolute inset-x-0 top-full z-40 mt-1.5 flex justify-center" data-test="m3-soru">
                  <div className="pointer-events-auto flex items-center gap-2 rounded-full border-2 border-white bg-white/95 py-1 pl-1 pr-3 shadow-elegant">
                    <button
                      onClick={() => { const s = soruHemen.current; if (!(s && s.id === sinav.hedef.id && s.h())) void playItem(sinav.hedef); }}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-fuchsia-500 text-white shadow-soft active:scale-90"
                      style={sinav.acik ? undefined : { animation: "m3-nabiz 1.4s ease-in-out infinite" }}
                      aria-label={en ? "Listen again" : "Tekrar dinle"}
                    >
                      <Volume2 className="h-5 w-5" />
                    </button>
                    <span className="text-xs font-extrabold text-fuchsia-700">
                      {sinav.secilen
                        ? sinav.secilen === sinav.hedef.id ? (en ? "🎉 Right!" : "🎉 Doğru!") : (en ? "The green one 💚" : "Doğrusu yeşil olan 💚")
                        : sinav.acik ? (en ? "Tap the right sweet 👆" : "Doğru şekere dokun 👆") : (en ? "Listen 👂" : "Önce dinle 👂")}
                    </span>
                    <span className="text-base" aria-hidden>{ODUL_SIMGE[sinav.odul]}</span>
                  </div>
                </div>
              )}
            </div>

            <canvas
              ref={tuvalRef}
              className="pointer-events-none absolute z-20"
              style={{ left: -TASMA, top: -TASMA }}
              aria-hidden
            />
          </div>
        )}

        {!yetersiz && (
          <div className="pointer-events-none mt-1 hidden justify-center [@media(min-height:800px)]:flex" aria-hidden>
            <Buddy pose={poz} size={104} />
          </div>
        )}

        {bitti && (
          <OyunSonuKarti skor={puan} birim={en ? "points" : "puan"} rapor={rapor} onTekrar={reset} />
        )}
      </main>
    </div>
  );
};

export default Match3Game;
