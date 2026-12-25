// ÜÇLÜ EŞLEŞTİR — GERÇEK ZAMANLI MOTOR.
//
// ⚠️ TUR TUR DEĞİL, SÜREKLİ: eski oyun "patlat → bekle → düşür → bekle"
// sırasıyla ilerliyordu; her grup ayrı ayrı vurgulanıp adı söylenene kadar
// tahta donuyordu (tek hamlede 2-3 sn). Türün iyileri (Royal Match) taşları
// FİZİKLE düşürür: her taşın kendi hızı var, sütunlar bağımsız iner,
// zincirler taşlar oturdukça KENDİLİĞİNDEN oluşur ve çocuk bir taraf hâlâ
// düşerken öbür tarafta yeni hamle yapabilir. Bu motor öyle çalışır.
//
// Katmanlar: kurallar `_ucluMantik.ts` (saf), çizim `_ucluCizim.ts`
// (sprite), bu dosya zaman + fizik + etkiler + girdi. React YOK: kare başına
// durum React'e yazılmaz (perf kuralı — Balon/Uzay dersi), yalnız olaylar
// (puan, hamle, eşleşme) dışarı bildirilir.
//
// Ayrıntılı gerekçeler ve süre tablosu: `docs/eslestirme-tasarim.md`.
import {
  SATIR, SUTUN, type Hucre, type OzelTur, type TurIzgara, type Vurus, type Rastgele,
  artiHedefleri, baslangicTahtasi, bosIzgara, cizgiHedefleri, elmasHedefleri, enCokTur,
  eslesmeleriBul, genisArtiHedefleri, hamleBul, karistir, tumTahta, oynanabilirTurler, dolguEslesirMi, tanitGrubuSec,
} from "./_ucluMantik";
import { SEKER_PALET, SPRITE_PAY, type SekerCizer } from "./_ucluCizim";
import { kurdeleEksigi, uzakHucreler, yukEkle, type MotorSoruKipi } from "./_ucluSoru";
import type { Hitstop, Sarsinti } from "@/lib/gameFeel";
import { clamp, easeInCubic, easeOutBack, easeOutCubic, hareketKatsayisi } from "@/lib/gameFeel";
import { KART_TUVAL_AGIRLIK, KART_TUVAL_FONT, kartFontunuYukle } from "@/lib/kartYuzu";

// ⚠️ Tuvale kart fontuyla yazan modül fontu ÖNDEN yükletir (bekçi: yaziTipi.test.ts).
// Övgü yazısındaki ş/ğ Fredoka'da yok — yığındaki Nunito çizer, o da inmeli.
void kartFontunuYukle();

// ------------------------------------------------------------ süreler (sn) ve fizik

/** Takas süresi. Kaynaklar 0.15-0.25 diyor; çocuk elinde KISA olan "hızlı oyun" hissi verir. */
export const TAKAS_SN = 0.15;
/** Geçersiz takasın geri dönüşü. */
export const GERI_SN = 0.15;
/** Patlamadan önceki şişme (beklenti — "bir şey olacak"). */
export const ANT_SN = 0.07;
/** Tanıtılan (kelimesi söylenen) eşleşmede taşlar patlamadan önce bu kadar parlayıp bekler. */
export const TANIT_SN = 0.5;
/** Özel taş doğarken grubun taşları birleşir. */
export const TOPLAN_SN = 0.16;
/** Yerçekimi (hücre/sn²): 1 hücre ≈ 0.17 sn, 7 hücre ≈ 0.45 sn. */
export const YERCEKIMI = 70;
export const AZAMI_HIZ = 17;
/** Roketin hızı (hücre/sn) — 6 hücrelik satır ≈ 0.3 sn. */
export const ROKET_HIZ = 21;
export const KELEBEK_SN = 0.55;
/** Bu kadar arayla oluşan eşleşmeler AYNI zincir halkası sayılır. */
const DALGA_SN = 0.12;
/**
 * Zincir övgüsünün eşikleri (zincir halkası; 1 = oyuncunun hamlesi). Bir hamlede her eşik EN ÇOK
 * BİR KEZ övülür: 3 → "Süper!", 6 → "Harika!" (maskot kutlar), 10 → "Muhteşem!".
 */
export const OVGU_ESIKLERI = [3, 6, 10] as const;
/** Bu zincir halkası hangi övgü seviyesinde (0 = övgü yok). */
export function ovguSeviyesi(zincir: number): number {
  return OVGU_ESIKLERI.filter((e) => zincir >= e).length;
}
/** Parçacık üst sınırı — telefonda sınırsız parçacık kareyi düşürür. */
const AZAMI_PARCACIK = 420;

export type MotorSesi =
  | "secim" | "takas" | "geriDon" | "pop" | "vurus" | "ozelDogdu" | "roket" | "kutu"
  | "kelebek" | "kelebekKon" | "top" | "kombo" | "karistir" | "donustu" | "ovgu" | "hedef";

export interface EslesmeOlayi {
  tur: number;
  adet: number;
  /** 1 = oyuncunun hamlesi, 2+ = zincir halkası. */
  zincir: number;
  oyuncu: boolean;
  /** Patlayan taşların hücre merkezleri (tahta hücre biriminde) — sipariş uçuşu buradan. */
  yerler: Array<{ x: number; y: number }>;
  ozel: OzelTur | null;
  /** Hamlenin ilk `tanitSayisi` eşleşmesi: kabuk kelimeyi söyler, taşlar patlamadan `TANIT_SN` önce parlar. */
  tanit: boolean;
}

export interface MotorOlaylari {
  ses?(s: MotorSesi, seri: number): void;
  eslesme?(e: EslesmeOlayi): void;
  /** Temizlenen taş (her yoldan) — puan. */
  puan?(adet: number): void;
  /** Bir hamle harcandı (geçerli takas ya da özel taşa dokunuş). */
  hamle?(kalan: number): void;
  /** Tahta tamamen durdu (kenar: hareketliden durgana geçiş). */
  sakin?(): void;
  /** Final dizisi bitti. */
  finalBitti?(): void;
  /** Zincir övgüsü (1 Süper … 4 Şahane) — kabuk maskotu oynatır. */
  ovgu?(seviye: number): void;
  /** Oyuncu olgun kurdeleye dokundu — hamle yemez; kabuk soruyu açar. */
  tetik?(r: number, c: number): void;
  /** Yankı taşıyan ödül şekeri çalıştı: kabuk kelimeyi (kimlik) bir kez daha söyler. */
  yanki?(id: string): void;
}

export interface MotorAyari {
  turSayisi: number;
  /** Yeni taşın türü (sipariş ağırlığı burada uygulanır). */
  turSec: () => number;
  hamle: number;
  olaylar: MotorOlaylari;
  sarsinti: Sarsinti;
  hitstop: Hitstop;
  rnd?: Rastgele;
  /** İpucu gelmeden önce durgun geçen süre (sn). */
  ipucuSn?: number;
  /** Zincir övgüsü metni (seviye 1..4). Boşsa çizilmez. */
  ovgu?: (seviye: number) => string;
  /** Başlangıç yağmuru (girişte taşlar yukarıdan döker). Testte kapalı. */
  giris?: boolean;
  /**
   * Tahta dışı soru seçeneği (`_ucluSoru.ts`). Yalnız seçenek şeridi açıkken verilir; verilmezse
   * ("yok") motor kurdelesiz ve yüksüzdür (testlerin eski benzetimi).
   */
  soruKip?: MotorSoruKipi;
  /** Kurdele kiplerinde tahtada tutulan kurdeleli şeker sayısı. */
  kurdeleSayisi?: number;
  /** Hamlenin kaç eşleşmesi tanıtılır (kelime söylenir + parlar). Verilmezse 0: eski davranış. */
  tanitSayisi?: number;
  /** Kabuk kelime söylüyor mu: söylerken hamlenin İKİNCİ tanıtımı verilmez (iki kelime üst üste gelmesin). */
  konusuyor?: () => boolean;
}

interface Tas {
  id: number;
  /** Tür sırası; özel taşta −1. */
  tur: number;
  ozel: OzelTur | null;
  r: number; c: number;
  x: number; y: number;
  vy: number;
  dusuyor: boolean;
  /** >0: dokunulmaz ve yerçekimiyle yer değiştirmez. */
  kilit: number;
  /** Bir etki tarafından vurulmak üzere (ikinci kez vurulmaz). */
  olecek: boolean;
  /** Elle sürülen konum (takas, birleşme, karışma) — fizik dokunmaz. */
  yol: { x0: number; y0: number; x1: number; y1: number; t: number; sure: number; tip: "takas" | "geri" | "toplan" | "karis"; ust: boolean } | null;
  olcek: number; hedefOlcek: number;
  ezil: number; inisT: number;
  dogum: number;
  parla: number;
  /** Tanıtılıyor: patlayana dek parlaması sönmez. */
  isik: boolean;
  sallan: number; sallanX: number; sallanY: number;
  sec: number;
  bekle: number;
  /** Kurdeleli şeker (A/B): kendi türünün şekeri, üstünde fiyonk. Özel taşta sayılmaz (`kurdeleli`). */
  kurdele: boolean;
  /** Ödül şekeri patlayınca söylenecek kelimenin kimliği (yankı). */
  yanki: string | null;
}

/** Kurdele özel şekere takılmaz: özel olmuş taşın bayrağı sayılmaz. */
const kurdeleli = (t: Tas | null | undefined): t is Tas => !!t && t.kurdele && !t.ozel;

interface Hayalet { tur: number; ozel: OzelTur | null; x: number; y: number; t: number; sure: number; olcek: number; tip: "pop" | "sonme" }

type Ucus = {
  tip: "ucus";
  /** Çizilecek şey */
  ne: { kelebek: true; tasidigi: OzelTur | null } | { yuz: number } | { ozel: OzelTur };
  x0: number; y0: number; x1: number; y1: number; kx: number; ky: number;
  t: number; sure: number; boy0: number; boy1: number;
  /** Oyun akışını tutar mı (kelebek uçuşu tutar, sipariş uçuşu tutmaz). */
  tutar: boolean;
  varis: () => void;
};

type Efekt =
  | { tip: "roket"; r: number; c: number; yon: "yatay" | "dikey"; t: number }
  | { tip: "halka"; x: number; y: number; t: number; sure: number; r0: number; r1: number; renk: string; kalin: number }
  | { tip: "flas"; x: number; y: number; t: number; sure: number; boy: number }
  | { tip: "isin"; x0: number; y0: number; x1: number; y1: number; t: number; sure: number }
  | Ucus;

interface Parcacik {
  tip: "parca" | "yildiz" | "konfeti" | "isik";
  x: number; y: number; vx: number; vy: number;
  t: number; omur: number; boy: number; aci: number; va: number; g: number;
  tur: number; renk: string;
}

interface Yazi { metin: string; x: number; y: number; t: number; sure: number; boy: number; renk: string; ovgu: boolean }

interface Takas { A: Tas; B: Tas; geri: boolean; oyuncu: boolean }

let _id = 0;

export class UcluMotor {
  // --- durum
  grid: (Tas | null)[][] = [];
  private hayaletler: Hayalet[] = [];
  private efektler: Efekt[] = [];
  private parcaciklar: Parcacik[] = [];
  private yazilar: Yazi[] = [];
  private takaslar: Takas[] = [];
  private kuyruk: Array<{ t: number; fn: () => void }> = [];
  saat = 0;
  kalanHamle: number;
  /** Quiz/sonuç açıkken girdi kapalı. */
  kilitli = false;
  /**
   * 🎯 BONUS SORU TAHTADA (7 Kasım 2026). Soru eskiden tahtanın üstünü karartan ayrı bir ekrandı —
   * "önce oyun dur, sonra sınav" (kullanıcı: "ders sıkıcı kısım diye kafasında ayrılmasın"). Artık
   * seçenekler tahtanın KENDİ şekerleri: vurgulanır, gerisi kararır; ses bitip `acik` olunca o
   * şekerlerden birine dokunmak cevaptır, doğru şeker oracıkta özel şekere döner.
   */
  soru: {
    hucreler: Hucre[]; acik: boolean;
    sonuc: { secilen: number | null; dogru: number } | null;
    cevap: (i: number) => void;
    /** Tahta dışı soruda şık taşlarının GEÇİCİ yüzleri (taşın `tur`u değişmez); eski soruda null. */
    yuzler: string[] | null;
    /** Açıldıktan sonra bu kadar sn içindeki dokunuş cevap sayılmaz (taş sallanır). */
    bekle: number;
    acikSaat: number;
    yanki: string | null;
  } | null = null;
  /** Kurdele yükü (0-3): ödülü büyütür. */
  yuk = 0;
  /** Kurdeleler olgun (parlıyor): dokununca soru açılır. */
  olgun = false;
  /** Harcanan hamle sayacı ve olgunlaşma anındaki değeri (kendiliğinden açılma için). */
  hamleNo = 0;
  private tetikHamle0 = 0;
  /** Soru kurulmayı bekliyor (tahta dursun diye girdi kapalı). */
  private soruBekliyor = false;
  private zincir = 0;
  /** Bu hamlede tanıtılabilecek kalan eşleşme sayısı. */
  private tanitKalan = 0;
  /** Son tanıtımın parlamasının bittiği an (motor saati): ikinci tanıtım bundan önce verilmez. */
  private tanitBitis = -Infinity;
  /** Bu hamlede verilen en yüksek övgü seviyesi (her eşik bir kez). */
  private ovguSev = 0;
  private sonTespit = -1;
  private kontrol = true;
  private sakinMiydi = false;
  private sakinSure = 0;
  private ipucu: { a: Hucre; b: Hucre; t: number } | null = null;
  private secili: Hucre | null = null;
  private basili: { r: number; c: number; px: number; py: number; kaydi: boolean; ayni: boolean; tetik?: boolean } | null = null;
  private vurusSeri = 0;
  private sonVurusSesi = -1;
  private final: { bonus: number; kaynak: { x: number; y: number } | null; adim: number } | null = null;
  private parildaT = 0;
  // --- çizim
  private g: CanvasRenderingContext2D | null = null;
  private cizer: SekerCizer | null = null;
  dpr = 1;
  /** Tahtanın sol-üst iç köşesi (tuval CSS pikseli) ve hücre boyu. */
  ox = 0; oy = 0; h = 48;
  private W = 0; private H = 0;
  private sx = 0; private sy = 0;
  private readonly rnd: Rastgele;

  constructor(readonly ayar: MotorAyari) {
    this.rnd = ayar.rnd ?? Math.random;
    this.kalanHamle = ayar.hamle;
    this.yeniTahta(ayar.giris ?? true);
  }

  // ============================================================ kurulum

  private tasYap(tur: number, r: number, c: number, y = r): Tas {
    return {
      id: ++_id, tur, ozel: null, r, c, x: c, y, vy: 0, dusuyor: y < r, kilit: 0, olecek: false,
      yol: null, olcek: 1, hedefOlcek: 1, ezil: 0, inisT: 9, dogum: 1, parla: 0, isik: false,
      sallan: 0, sallanX: 0, sallanY: 0, sec: 0, bekle: 0, kurdele: false, yanki: null,
    };
  }

  /** Yeni tahta: eşleşmesiz, en az bir hamlesi olan. `giris`: taşlar yukarıdan yağar. */
  yeniTahta(giris: boolean) {
    const tg = baslangicTahtasi(this.ayar.turSayisi, this.ayar.turSec, this.rnd);
    this.tahtaKur(tg, [], giris);
  }

  /**
   * Tahtayı verilen türlerle kurar (testler ve görsel kayıt için de).
   * @param ozeller bu hücrelere özel taş konur
   */
  tahtaKur(tg: TurIzgara, ozeller: Array<{ r: number; c: number; ozel: OzelTur }>, giris = false) {
    this.grid = Array.from({ length: SATIR }, () => Array<Tas | null>(SUTUN).fill(null));
    this.hayaletler = []; this.efektler = []; this.parcaciklar = []; this.yazilar = [];
    this.takaslar = []; this.kuyruk = []; this.secili = null; this.basili = null; this.ipucu = null;
    for (let r = 0; r < SATIR; r++) {
      for (let c = 0; c < SUTUN; c++) {
        // Giriş yağmuru: sütun sütun dalga (soldan sağa 0.05 sn arayla).
        const y = giris ? r - SATIR - 0.6 - c * 0.42 : r;
        const t = this.tasYap(Math.max(0, tg[r][c]), r, c, y);
        this.grid[r][c] = t;
      }
    }
    for (const o of ozeller) {
      const t = this.grid[o.r]?.[o.c];
      if (t) { t.ozel = o.ozel; t.tur = -1; }
    }
    this.kurdeleDagit();
    this.kontrol = true;
    this.sakinMiydi = false;
  }

  // ============================================================ kurdele ve yük (tahta dışı soru)

  private get kip(): MotorSoruKipi { return this.ayar.soruKip ?? "yok"; }
  private kurdeleHedef(): number {
    return this.kip === "kurdeleYuk" ? Math.max(0, this.ayar.kurdeleSayisi ?? 4) : 0;
  }
  private kurdeleSay(): number {
    let n = 0;
    for (const s of this.grid) for (const t of s) if (kurdeleli(t)) n++;
    return n;
  }

  /** Tahtadaki kurdele sayısını hedefe tamamlar (birbirinden uzak sıradan şekerlere; `yalnizHazir`: oyun ortasında oturmuş taşlara). */
  private kurdeleDagit(yalnizHazir = false) {
    const N = this.kurdeleHedef();
    if (!N) return;
    const sabit: Hucre[] = [], aday: Hucre[] = [];
    for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) {
      const t = this.grid[r][c];
      if (!t || t.ozel) continue;
      if (kurdeleli(t)) sabit.push([r, c]);
      else if (!yalnizHazir || this.hazir(t)) aday.push([r, c]);
    }
    for (const [r, c] of uzakHucreler(aday, N - sabit.length, this.rnd, sabit)) this.grid[r][c]!.kurdele = true;
  }

  /** Yeni doğan taşlardan eksik kadarı kurdele alır (hedef aşılmaz; finalde doğmaz). */
  private yenilereKurdele(yeniler: Tas[]) {
    const N = this.kurdeleHedef();
    if (!N || this.final || !yeniler.length) return;
    let eksik = kurdeleEksigi(this.kurdeleSay(), N, yeniler.length);
    const havuz = yeniler.slice();
    while (eksik-- > 0 && havuz.length) havuz.splice(Math.floor(this.rnd() * havuz.length), 1)[0].kurdele = true;
  }

  /** Dokununca soru açan taş mı (olgun kurdele)? */
  private tetikMi(t: Tas | null | undefined): boolean {
    if (!this.hazir(t) || this.soru || this.soruBekliyor) return false;
    return this.kip === "kurdeleYuk" && this.olgun && kurdeleli(t);
  }

  /** Kurdeleler olgunlaşır (bölüm takvimi kabukta, `_ucluSoru.olgunlasmaVakti`): parlar, hoparlör belirir; soru henüz açılmaz. */
  olgunlas() {
    if (this.kip !== "kurdeleYuk" || this.olgun || this.final) return;
    this.olgun = true;
    this.tetikHamle0 = this.hamleNo;
  }
  /** Olgunluk açılmadan söner (bölüm bitiyor): ödül yok, soru yok. */
  olgunSondur() { this.olgun = false; }
  /** Olgunlaşmadan bu yana harcanan hamle (olgun değilse null). */
  tetikBekliyor(): number | null {
    return this.kip === "kurdeleYuk" && this.olgun ? this.hamleNo - this.tetikHamle0 : null;
  }
  /** Soru için hazır, sıradan (özel olmayan) taşlar. */
  hazirSiradanlar(): Array<{ h: Hucre; kurdele: boolean }> {
    const out: Array<{ h: Hucre; kurdele: boolean }> = [];
    for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) {
      const t = this.grid[r][c];
      if (this.hazir(t) && !t.ozel) out.push({ h: [r, c], kurdele: kurdeleli(t) });
    }
    return out;
  }
  /** Soru anında hazır kurdele yetmezse sıradan şekere o an kurdele takılır. */
  kurdeleTak(hs: readonly Hucre[]) {
    for (const [r, c] of hs) {
      const t = this.grid[r]?.[c];
      if (t && !t.ozel) { t.kurdele = true; t.parla = Math.max(t.parla, 0.6); }
    }
  }
  /** Soru kurulmayı bekliyor: girdi kapanır ki tahta dursun (true) / bekleme bitti (false). */
  soruBekle(v: boolean) {
    if (this.soru) return;
    this.soruBekliyor = v;
    this.kilitli = v;
    if (v) { this.secili = null; this.ipucu = null; this.basili = null; }
  }
  soruBekleniyor(): boolean { return this.soruBekliyor; }
  /** Dokunuşa görünür "duydum" tepkisi: taş kısa bir sallanır (bekleyen soru varken olgun kurdeleye dokunuş). */
  salla(r: number, c: number) { const t = this.grid[r]?.[c]; if (t) { t.sallan = 0.22; t.sallanX = 1; t.sallanY = 0; } }
  /** Test/kayıt için: hücredeki taşın kurdele ve yankı bilgisi. */
  isaretBilgi(r: number, c: number): { kurdele: boolean; yanki: string | null } | null {
    const t = this.grid[r]?.[c];
    return t ? { kurdele: kurdeleli(t), yanki: t.yanki } : null;
  }

  /** Tuval ve yerleşim. Hücre ya da dpr değişince sprite'lar yeniden kurulur. */
  baglan(g: CanvasRenderingContext2D | null, cizer: SekerCizer | null, yer: { ox: number; oy: number; h: number; W: number; H: number; dpr: number }) {
    this.g = g;
    this.cizer = cizer;
    this.ox = yer.ox; this.oy = yer.oy; this.h = yer.h; this.W = yer.W; this.H = yer.H; this.dpr = yer.dpr;
  }

  // ============================================================ zaman

  private zamanla(sn: number, fn: () => void) {
    const t = this.saat + Math.max(0, sn);
    let i = this.kuyruk.length;
    while (i > 0 && this.kuyruk[i - 1].t > t) i--;
    this.kuyruk.splice(i, 0, { t, fn });
  }

  /**
   * Bir kare. ⚠️ SIRA ÖNEMLİ (gameFeel kuralı): sarsıntı GERÇEK süreyle
   * güncellenir, oyun DONMA KARESİNDEN süzülmüş süreyle — donarken sarsıntı
   * da dursaydı ekran "kilitlendi" gibi görünürdü.
   */
  adim(dtGercek: number) {
    const dtG = Math.min(0.05, Math.max(0, dtGercek));
    this.ayar.sarsinti.guncelle(dtG);
    const dt = this.ayar.hitstop.suz(dtG);
    if (dt <= 0) return;
    this.saat += dt;

    while (this.kuyruk.length && this.kuyruk[0].t <= this.saat) this.kuyruk.shift()!.fn();

    this.yollariIlerlet(dt);
    this.yercekimi();
    this.fizik(dt);
    if (this.kontrol) { this.kontrol = false; this.tespit(); }
    this.efektleriIlerlet(dt);
    this.parcaciklariIlerlet(dt);
    this.tasAnimleri(dt);
    this.durgunluk(dt);
  }

  // ============================================================ yollar (takas, birleşme, karışma)

  private yollariIlerlet(dt: number) {
    for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) {
      const t = this.grid[r][c];
      if (!t?.yol) continue;
      const y = t.yol;
      y.t = Math.min(y.sure, y.t + dt);
      const k = y.t / y.sure;
      const e = y.tip === "toplan" ? easeInCubic(k) : y.tip === "karis" ? easeOutBack(k, 1.2) : k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      t.x = y.x0 + (y.x1 - y.x0) * e;
      t.y = y.y0 + (y.y1 - y.y0) * e;
      if (y.tip === "toplan") t.olcek = 1 - 0.4 * k;
      if (y.tip === "karis") t.olcek = 0.75 + 0.25 * Math.abs(2 * k - 1);
      // "toplan" yolu sonunda BEKLER: taşları `ozelDogur` kaldırır (yol bir kare önce bitip taş yerçekimine girmesin).
      if (y.t >= y.sure && y.tip !== "toplan") {
        t.yol = null;
        if (y.tip === "karis") { t.olcek = 1; t.kilit = Math.max(0, t.kilit - 1); t.x = t.c; t.y = t.r; this.kontrol = true; }
        if (y.tip === "takas" || y.tip === "geri") { t.x = t.c; t.y = t.r; }
      }
    }
    // Takas çiftleri: ikisinin de yolu bitince sonuç.
    for (let i = this.takaslar.length - 1; i >= 0; i--) {
      const tk = this.takaslar[i];
      if (tk.A.yol || tk.B.yol) continue;
      this.takaslar.splice(i, 1);
      this.takasBitti(tk);
    }
  }

  // ============================================================ yerçekimi + doğum

  /** Bu taş yerçekimiyle yer değiştirebilir mi? (kilitli/yolda olan "destek"tir) */
  private oynar(t: Tas) { return t.kilit === 0 && !t.yol; }

  /** Sütunları sıkıştırır ve tepeye yeni taş doğurur (mantık; görsel düşüş `fizik`te). */
  private yercekimi() {
    const yeniler: Tas[] = [];
    const bosTepe: number[] = [];
    for (let c = 0; c < SUTUN; c++) {
      let w = SATIR - 1;
      for (let r = SATIR - 1; r >= 0; r--) {
        const t = this.grid[r][c];
        if (!t) continue;
        if (!this.oynar(t)) { w = r - 1; continue; }
        if (r !== w) {
          this.grid[w][c] = t; this.grid[r][c] = null;
          t.r = w;
          t.dusuyor = true;
        }
        w--;
      }
      bosTepe.push(w);
    }
    // ⚠️ SAKİN DOLGU (3 Aralık 2026, kullanıcı: "sürekli patlıyor… nadir olursa güzel; bir anlamı olsun").
    // Yeni taş, doğduğu yerde kendiliğinden eşleşme KURMAYAN türden seçilir. Rastgele dolgu Kolay'da
    // (3 tür, 6×8) dakikada ~55-70 kendiliğinden zincir ve ~25-33 kendiliğinden özel taş doğuruyordu:
    // patlamaların çoğu çocuğun hamlesinden gelmiyordu. Zincir yine olur (düşen ESKİ taşlar
    // eşleşebilir) ama artık hamlenin sonucudur. Sipariş ağırlığı korunur: önce `turSec` denenir.
    // Mantık ızgarası son yerleri tutar (düşmekte olan taş varacağı hücrededir); kilitli/özel taş eşleşmez.
    const tg = bosIzgara();
    for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) {
      const t = this.grid[r][c];
      if (t && t.ozel === null && t.kilit === 0 && !t.olecek) tg[r][c] = t.tur;
    }
    const n = this.ayar.turSayisi;
    for (let c = 0; c < SUTUN; c++) {
      const w = bosTepe[c];
      if (w < 0) continue;
      // Tepedeki boşluğa yeni taşlar: sütunun en üstteki taşının da üstünden,
      // birer hücre arayla — aynı yerçekimiyle düşüp aralarını korurlar.
      let tepe = 0;
      for (let r = w + 1; r < SATIR; r++) { const t = this.grid[r][c]; if (t) { tepe = Math.min(tepe, t.y); break; } }
      const bas = Math.min(-1, tepe - 1);
      for (let k = 0; k <= w; k++) {
        const r = w - k;
        let tur = this.ayar.turSec();
        for (let d = 0; d < 3 && dolguEslesirMi(tg, r, c, tur); d++) tur = this.ayar.turSec();
        if (dolguEslesirMi(tg, r, c, tur)) {
          const bas0 = Math.floor(this.rnd() * n);
          for (let i = 0; i < n; i++) { const a = (bas0 + i) % n; if (!dolguEslesirMi(tg, r, c, a)) { tur = a; break; } }
        }
        tg[r][c] = tur;
        const t = this.tasYap(tur, r, c, bas - k);
        this.grid[r][c] = t;
        yeniler.push(t);
      }
    }
    this.yenilereKurdele(yeniler);
  }

  private fizik(dt: number) {
    for (let c = 0; c < SUTUN; c++) {
      let altY = SATIR;
      let altVy = 0;
      for (let r = SATIR - 1; r >= 0; r--) {
        const t = this.grid[r][c];
        if (!t) continue;
        if (t.yol) { altY = t.y; altVy = 0; continue; }
        if (!t.dusuyor && t.y < r) { t.dusuyor = true; t.vy = 0; }
        if (t.dusuyor) {
          if (t.bekle > 0) { t.bekle -= dt; altY = t.y; altVy = 0; continue; }
          t.vy = Math.min(AZAMI_HIZ, t.vy + YERCEKIMI * dt);
          t.y += t.vy * dt;
          if (t.y > altY - 1) { t.y = altY - 1; t.vy = Math.min(t.vy, altVy); }
          if (t.y >= r) {
            t.y = r;
            t.dusuyor = false;
            // ⚠️ EZİLME ÇARPMA HIZINA BAĞLI: uzaktan düşen taş daha çok ezilir
            // (yalnız sabit bir zıplama her inişi aynı gösterir — kulağa
            // tekdüze tık gibi, göze cansız).
            t.ezil = clamp(t.vy / 15, 0.05, 0.2) * hareketKatsayisi();
            t.inisT = 0;
            t.vy = 0;
            this.kontrol = true;
          }
        }
        altY = t.y;
        altVy = t.vy;
      }
    }
  }

  // ============================================================ eşleşme tespiti

  /** Eşleşmeye katılabilen taşların tür görüntüsü. */
  turGoruntu(): TurIzgara {
    const tg = bosIzgara();
    for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) {
      const t = this.grid[r][c];
      if (t && t.ozel === null && !t.dusuyor && !t.yol && t.kilit === 0 && t.y === r) tg[r][c] = t.tur;
    }
    return tg;
  }

  private tespit(tercih: Hucre[] = [], oyuncu = false): number {
    const gruplar = eslesmeleriBul(this.turGoruntu(), tercih);
    if (!gruplar.length) return 0;
    if (oyuncu) { this.zincir = 1; this.ovguSev = 0; this.tanitKalan = this.ayar.tanitSayisi ?? 0; }
    else if (this.saat - this.sonTespit > DALGA_SN) this.zincir++;
    this.sonTespit = this.saat;
    const zincir = Math.max(1, this.zincir);
    // Aynı anda patlayan gruplardan YALNIZ BİRİ tanıtılır (kelime + parlama): oyuncunun takasında çocuğun İLK dokunduğu
    // taşın grubu (`tercih[0]`: takasın başladığı taş, yeni yerinde), değilse kural (`tanitGrubuSec`). Öbürleri hemen patlar.
    const aday = this.tanitKalan > 0 ? tanitGrubuSec(gruplar, oyuncu ? tercih : []) : -1;
    gruplar.forEach((g, i) => this.grupIsle(g, zincir, oyuncu, i === aday));
    this.ses("pop", zincir - 1);
    // Övgü (nota + "Süper!") her zincir halkasında DEĞİL, zincir bir eşiği geçince ve her eşikte
    // bir kez (3 Aralık 2026): her halkada çalınca Kolay'da dakikada ~55-70 kez duyuluyordu.
    const sev = ovguSeviyesi(zincir);
    if (sev > this.ovguSev) { this.ovguSev = sev; this.ovgu(sev); }
    return gruplar.length;
  }

  private grupIsle(g: ReturnType<typeof eslesmeleriBul>[number], zincir: number, oyuncu: boolean, aday: boolean) {
    const taslar = g.hucreler.map(([r, c]) => this.grid[r][c]!).filter(Boolean);
    for (const t of taslar) t.kilit++;
    const yerler = taslar.map((t) => ({ x: t.c + 0.5, y: t.r + 0.5 }));
    const ort = { x: yerler.reduce((a, p) => a + p.x, 0) / yerler.length, y: yerler.reduce((a, p) => a + p.y, 0) / yerler.length };
    // Tanıtım: soru kurulu/bekliyorsa ve finalde yok (sesler üst üste binmesin); sayaç yine de düşmez.
    // Hamlenin İKİNCİ tanıtımı ancak ilk parlama bitip kelime de sustuktan sonraki bir dalgada: zincir sütunları farklı
    // karelerde oturur, tek karede seçmek yetmiyordu (iki parlama + iki kelime 0,5 sn içinde üst üste geliyordu).
    const ilkTanit = this.tanitKalan >= (this.ayar.tanitSayisi ?? 0);
    const serbest = ilkTanit || (this.saat >= this.tanitBitis && !(this.ayar.konusuyor?.() ?? false));
    const tanit = aday && serbest && this.tanitKalan > 0 && !this.final && !this.soru && !this.soruBekliyor;   // kabuk engeliyle AYNI durum
    if (tanit) { this.tanitKalan--; this.tanitBitis = this.saat + TANIT_SN; }
    this.ayar.olaylar.eslesme?.({ tur: g.tur, adet: taslar.length, zincir, oyuncu, yerler, ozel: g.ozel, tanit });
    // B: oyuncunun KENDİ hamlesiyle patlayan her kurdele ortak yüke +1 (zincir halkası sayılmaz).
    if (this.kip === "kurdeleYuk" && oyuncu && !this.final) this.yuk = yukEkle(this.yuk, taslar.filter(kurdeleli).length);

    // Finalde yeni özel taş doğmaz (final sonlu kalsın) — taşlar sıradan patlar.
    // ⚠️ Özel taş YALNIZ oyuncunun kendi takasından doğar (3 Aralık 2026, kullanıcı: "nadir olursa
    // güzel; bir anlamı olsun"). Zincirden doğan özel taş çocuğun bulduğu bir şey değildi ve
    // patlaması yeni zincir → yeni özel taş döngüsü kuruyordu (Kolay'da dakikada ~25-33).
    // Zincirdeki dörtlü/beşli sıradan patlar; puan aynıdır (taş sayısı).
    if (g.ozel && g.yer && !this.final && oyuncu) {
      const merkez = this.grid[g.yer[0]][g.yer[1]]!;
      const ozel = g.ozel;
      // Tanıtılan dörtlü/beşli de ÖNCE `TANIT_SN` parlar (kelime o sırada söylenir), SONRA özel taşa toplanır
      // (kullanıcı, 3 Aralık 2026: taşlar parlamadan jokere dönüşüyordu). `olecek`: bekleyen taşı başka bir özel
      // taş vurup patlatmasın; yoksa merkez tahtadan silinir ve doğacak özel taş kaybolur.
      for (const t of taslar) {
        t.olecek = true;
        if (tanit) { t.isik = true; t.hedefOlcek = 1.2; }
      }
      const topla = () => {
        for (const t of taslar) {
          t.isik = false; t.hedefOlcek = 1;
          t.yol = { x0: t.x, y0: t.y, x1: merkez.c, y1: merkez.r, t: 0, sure: TOPLAN_SN, tip: "toplan", ust: false };
          t.parla = 0.6;
        }
        this.zamanla(TOPLAN_SN, () => this.ozelDogur(taslar, merkez, ozel));
      };
      if (tanit) this.zamanla(TANIT_SN, topla); else topla();
    } else {
      // olecek (tanıtılsın ya da tanıtılmasın): beklerken özel taş bu taşı vurup İKİ KEZ patlatmasın, puan iki kez sayılmasın.
      for (const t of taslar) { t.hedefOlcek = 1.2; t.parla = 0.55; t.olecek = true; if (tanit) t.isik = true; }
      this.zamanla(tanit ? TANIT_SN : ANT_SN, () => {
        for (const t of taslar) { t.isik = false; this.patlat(t, 1); }
        this.ayar.olaylar.puan?.(taslar.length);
      });
    }
    this.yaziEkle(`+${taslar.length}`, ort.x, ort.y - 0.1, g.tur);
  }

  /** Toplanan grup: merkez özel taşa döner, öbürleri tahtadan kalkar. */
  private ozelDogur(taslar: Tas[], merkez: Tas, ozel: OzelTur) {
    for (const t of taslar) {
      t.yol = null;
      if (t !== merkez) this.gridSil(t);
    }
    merkez.olecek = false;
    merkez.kilit = Math.max(0, merkez.kilit - 1);
    merkez.ozel = ozel; merkez.tur = -1;
    merkez.x = merkez.c; merkez.y = merkez.r;
    merkez.olcek = 1; merkez.hedefOlcek = 1;
    merkez.dogum = 0; merkez.parla = 1;
    this.efektler.push({ tip: "flas", x: merkez.c + 0.5, y: merkez.r + 0.5, t: 0, sure: 0.3, boy: 2.4 });
    this.efektler.push({ tip: "halka", x: merkez.c + 0.5, y: merkez.r + 0.5, t: 0, sure: 0.35, r0: 0.2, r1: 1.3, renk: "#fff6c8", kalin: 0.16 });
    this.yildizSac(merkez.c + 0.5, merkez.r + 0.5, 9, 3.2);
    this.ses("ozelDogdu", 0);
    this.ayar.olaylar.puan?.(taslar.length);
    this.kontrol = true;
  }

  private gridSil(t: Tas) {
    if (this.grid[t.r]?.[t.c] === t) this.grid[t.r][t.c] = null;
  }

  /** Sıradan taşı patlat: hayalet + kırıntı + parıltı + halka. */
  private patlat(t: Tas, guc: number) {
    this.gridSil(t);
    const x = t.x + 0.5, y = t.y + 0.5;
    this.hayaletler.push({ tur: t.tur, ozel: t.ozel, x: t.x, y: t.y, t: 0, sure: 0.17, olcek: t.olcek, tip: "pop" });
    const az = hareketKatsayisi() < 1 ? 0.5 : 1;
    const renk = SEKER_PALET[this.cizer?.renkler[t.tur] ?? 0] ?? SEKER_PALET[0];
    for (let i = 0; i < Math.round(6 * az * guc); i++) {
      const a = this.rnd() * Math.PI * 2, v = 2.4 + this.rnd() * 3.4;
      this.parcacik({ tip: "parca", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2.2, omur: 0.45 + this.rnd() * 0.3, boy: 0.2 + this.rnd() * 0.16, va: (this.rnd() - 0.5) * 18, g: 24, tur: t.tur, renk: renk.ana });
    }
    for (let i = 0; i < Math.round(2 * az); i++) {
      const a = this.rnd() * Math.PI * 2, v = 0.6 + this.rnd() * 1.2;
      this.parcacik({ tip: "yildiz", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, omur: 0.32 + this.rnd() * 0.2, boy: 0.34 + this.rnd() * 0.3, va: 0, g: 0, tur: t.tur, renk: "#fff" });
    }
    this.efektler.push({ tip: "halka", x, y, t: 0, sure: 0.26, r0: 0.2, r1: 0.78, renk: renk.acik, kalin: 0.13 });
    this.efektler.push({ tip: "flas", x, y, t: 0, sure: 0.16, boy: 1.4 });
  }

  // ============================================================ girdi

  /** Takas edilebilir / dokunulabilir mi? */
  private hazir(t: Tas | null | undefined): t is Tas {
    return !!t && !t.dusuyor && !t.yol && t.kilit === 0 && !t.olecek && t.y === t.r;
  }

  private girdiAcik() { return !this.kilitli && this.kalanHamle > 0 && !this.final; }

  private hucreAl(px: number, py: number): Hucre | null {
    const c = Math.floor(px / this.h), r = Math.floor(py / this.h);
    return r >= 0 && r < SATIR && c >= 0 && c < SUTUN ? [r, c] : null;
  }

  /** Parmak/fare değdi (tahta CSS pikseli, tahtanın sol-üst iç köşesine göre). */
  bas(px: number, py: number) {
    this.ipucu = null; this.sakinSure = 0;
    if (this.soru) {
      // Soru sürerken tahta yalnız cevap alır: açılmadan (ses bitmeden) gelen dokunuş sayılmaz.
      const q = this.soru, h = this.hucreAl(px, py);
      if (!h || !q.acik || q.sonuc) return;
      const i = q.hucreler.findIndex(([r, c]) => r === h[0] && c === h[1]);
      // Şıklar açıldıktan hemen sonraki dokunuş (ses biterken basılmış parmak) cevap sayılmaz: taş sallanır.
      if (q.bekle > 0 && this.saat - q.acikSaat < q.bekle) {
        const t = i >= 0 ? this.grid[h[0]][h[1]] : null;
        if (t) { t.sallan = 0.22; t.sallanX = 1; t.sallanY = 0; }
        return;
      }
      if (i >= 0) q.cevap(i);
      return;
    }
    if (this.soruBekliyor) {
      // Soru tahtanın durmasını bekliyor: olgun kurdeleye dokunuş yutulmaz, taş sallanır
      // ("duydum"); bekleyen soru tahta durunca kendisi açılır.
      const h = this.hucreAl(px, py);
      const t = h ? this.grid[h[0]][h[1]] : null;
      if (t && this.olgun && kurdeleli(t)) { t.sallan = 0.22; t.sallanX = 1; t.sallanY = 0; }
      return;
    }
    if (!this.girdiAcik()) return;
    const h = this.hucreAl(px, py);
    if (!h) return;
    const [r, c] = h;
    const t = this.grid[r][c];
    this.basili = { r, c, px, py, kaydi: false, ayni: false };
    if (!this.hazir(t)) return;
    // Seçili komşuya dokunuş = takas (dokun-dokun yolu; 3 yaş sürüklemeyi zor yapıyor). Olgun
    // kurdeleye de: seçim varken dokunuş TAKAS'tır, soru açmaz.
    if (this.secili && komsu(this.secili, h)) {
      const s = this.secili;
      this.secili = null;
      this.basili.kaydi = true;
      this.takasBaslat(s, h, true);
      return;
    }
    // Olgun kurdele: seçim yokken dokunuş soruyu açar (bırakınca; hamle
    // yemez, takas başlatmaz). Kaydırırsa sıradan taş gibi takas edilir.
    if (this.tetikMi(t)) { this.secili = null; this.basili.tetik = true; return; }
    if (t.ozel) return;    // özel taş: bırakınca çalışır (kaydırma da olabilir)
    if (this.secili && this.secili[0] === r && this.secili[1] === c) { this.basili.ayni = true; return; }
    this.secili = h;
    this.ses("secim", 0);
  }

  surukle(px: number, py: number) {
    const b = this.basili;
    if (!b || b.kaydi || !this.girdiAcik()) return;
    const dx = px - b.px, dy = py - b.py;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < this.h * 0.34) return;
    const hedef: Hucre = Math.abs(dx) > Math.abs(dy) ? [b.r, b.c + Math.sign(dx)] : [b.r + Math.sign(dy), b.c];
    b.kaydi = true;
    this.secili = null;
    if (hedef[0] < 0 || hedef[0] >= SATIR || hedef[1] < 0 || hedef[1] >= SUTUN) return;
    this.takasBaslat([b.r, b.c], hedef, true);
  }

  birak(px: number, py: number) {
    const b = this.basili;
    this.basili = null;
    if (!b || b.kaydi || !this.girdiAcik()) return;
    const t = this.grid[b.r][b.c];
    if (b.tetik) {
      const h = this.hucreAl(px, py);
      if (h && h[0] === b.r && h[1] === b.c && this.tetikMi(t)) this.ayar.olaylar.tetik?.(b.r, b.c);
      return;
    }
    if (t?.ozel && this.hazir(t)) {
      const h = this.hucreAl(px, py);
      if (!h || h[0] !== b.r || h[1] !== b.c) return;
      // ⚠️ ÖZEL TAŞ TEK DOKUNUŞLA ÇALIŞIR (Royal Match'in çocuğa uygun kuralı).
      this.secili = null;
      this.hamleHarca();
      this.ozelCalistir(t, null);
      return;
    }
    if (b.ayni) this.secili = null;
  }

  // ============================================================ takas

  private takasBaslat(a: Hucre, b: Hucre, oyuncu: boolean) {
    const A = this.grid[a[0]][a[1]], B = this.grid[b[0]][b[1]];
    if (!this.hazir(A) || !this.hazir(B)) return;
    this.grid[a[0]][a[1]] = B; this.grid[b[0]][b[1]] = A;
    A.r = b[0]; A.c = b[1]; B.r = a[0]; B.c = a[1];
    A.yol = { x0: A.x, y0: A.y, x1: A.c, y1: A.r, t: 0, sure: TAKAS_SN, tip: "takas", ust: true };
    B.yol = { x0: B.x, y0: B.y, x1: B.c, y1: B.r, t: 0, sure: TAKAS_SN, tip: "takas", ust: false };
    this.takaslar.push({ A, B, geri: false, oyuncu });
    this.ses("takas", 0);
  }

  private takasBitti(tk: Takas) {
    const { A, B } = tk;
    if (tk.geri) {
      // Geçersiz takas: yerine döndü, kısa bir "hayır" sallanması.
      for (const t of [A, B]) { t.sallan = 0.22; t.sallanX = (A.c - B.c) * (t === A ? 1 : -1); t.sallanY = (A.r - B.r) * (t === A ? 1 : -1); }
      return;
    }
    if (A.ozel || B.ozel) {
      this.hamleHarca();
      if (A.ozel && B.ozel) this.kombo(A, B);
      else {
        const S = A.ozel ? A : B, N = A.ozel ? B : A;
        this.ozelCalistir(S, N.tur);
      }
      return;
    }
    const n = this.tespit([[A.r, A.c], [B.r, B.c]], true);
    const ilgili = A.kilit > 0 || B.kilit > 0;
    if (n > 0 && ilgili) { this.hamleHarca(true); return; }
    // ⚠️ GEÇERSİZ TAKAS HAMLE YEMEZ ve CEZA SESİ ÇALMAZ: Candy Crush'ın ses
    // tasarımında olumsuz geri bildirim neredeyse hiç yok; 3-11 yaşta "bzzt"
    // denemekten caydırır. Taşlar yumuşakça geri döner, o kadar.
    this.grid[A.r][A.c] = B; this.grid[B.r][B.c] = A;
    const ar = A.r, ac = A.c;
    A.r = B.r; A.c = B.c; B.r = ar; B.c = ac;
    A.yol = { x0: A.x, y0: A.y, x1: A.c, y1: A.r, t: 0, sure: GERI_SN, tip: "geri", ust: true };
    B.yol = { x0: B.x, y0: B.y, x1: B.c, y1: B.r, t: 0, sure: GERI_SN, tip: "geri", ust: false };
    this.takaslar.push({ A, B, geri: true, oyuncu: tk.oyuncu });
    this.ses("geriDon", 0);
  }

  private hamleHarca(zincirSifir = false) {
    this.kalanHamle = Math.max(0, this.kalanHamle - 1);
    this.hamleNo++;
    if (zincirSifir) this.zincir = 1; else { this.zincir = 0; this.tanitKalan = this.ayar.tanitSayisi ?? 0; }   // özel taş hamlesi de tanıtım hakkı yeniler
    this.ovguSev = 0;
    this.vurusSeri = 0;
    this.ayar.olaylar.hamle?.(this.kalanHamle);
  }

  // ============================================================ özel taşlar

  private ses(s: MotorSesi, seri: number) { this.ayar.olaylar.ses?.(s, seri); }

  /**
   * Bir hücreyi vur: sıradan taş `gecikme` sonra patlar, özel taş ÇALIŞIR
   * (zincirleme). Vurulmak üzere olan taş kilitlenir — üstündekiler o patlayana
   * kadar destek alır, oyuncu ona dokunamaz.
   */
  private vur(r: number, c: number, gecikme: number) {
    const t = this.grid[r]?.[c];
    if (!t || t.olecek) return;
    t.olecek = true;
    t.kilit++;
    this.zamanla(gecikme, () => {
      if (this.grid[t.r]?.[t.c] !== t) return;
      if (t.ozel) { this.ozelCalistir(t, null); return; }
      this.patlat(t, 0.8);
      this.ayar.olaylar.puan?.(1);
      // Etki vuruşlarının sesi: kısa, kısık ve YÜKSELEN — roket satırı süpürürken
      // "pıt-pıt-pıt" diye tırmanır. Aynı karede onlarca vuruş tek seste toplanır.
      if (this.saat - this.sonVurusSesi > 0.035) {
        this.sonVurusSesi = this.saat;
        this.ses("vurus", this.vurusSeri++);
      }
    });
  }

  /** Özel taşı çalıştır. `tur`: gökkuşağı topu bir taşla takas edildiyse o türü alır. */
  private ozelCalistir(t: Tas, tur: number | null) {
    const { r, c } = t;
    const ozel = t.ozel!;
    this.yankiCal(t);
    t.kilit++;
    this.gridSil(t);
    this.hayaletler.push({ tur: -1, ozel, x: t.x, y: t.y, t: 0, sure: 0.22, olcek: 1.1, tip: "sonme" });
    this.ozelEtki(r, c, ozel, tur);
  }

  /** Sorudan kazanılmış ödül şekeri çalışınca kelime bir kez daha söylenir (yankı). */
  private yankiCal(t: Tas) {
    if (!t.yanki) return;
    const id = t.yanki;
    t.yanki = null;
    this.ayar.olaylar.yanki?.(id);
  }

  /** Bir hücrede özel taş etkisi (taşın kendisi zaten kalktı). */
  private ozelEtki(r: number, c: number, ozel: OzelTur, tur: number | null) {
    const x = c + 0.5, y = r + 0.5;
    switch (ozel) {
      case "roketY": case "roketD": {
        const yon = ozel === "roketY" ? "yatay" : "dikey";
        for (const v of cizgiHedefleri(r, c, yon)) this.vur(v.r, v.c, v.d / ROKET_HIZ);
        this.efektler.push({ tip: "roket", r, c, yon, t: 0 });
        this.efektler.push({ tip: "flas", x, y, t: 0, sure: 0.22, boy: 2.2 });
        this.ses("roket", 0);
        this.ayar.sarsinti.ekle(0.28);
        break;
      }
      case "kutu": this.kutuPatlat(r, c, 2); break;
      case "kelebek": this.kelebekUcur(r, c, [null]); break;
      case "top": this.topCalistir(r, c, tur ?? enCokTur(this.turGoruntuGenis())); break;
    }
  }

  /** Bütün sıradan taşların türü (oturmamışlar dahil) — topun hedef türü için. */
  private turGoruntuGenis(): TurIzgara {
    const tg = bosIzgara();
    for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) {
      const t = this.grid[r][c];
      if (t && t.ozel === null && !t.olecek) tg[r][c] = t.tur;
    }
    return tg;
  }

  private kutuPatlat(r: number, c: number, yaricap: number) {
    const x = c + 0.5, y = r + 0.5;
    for (const v of elmasHedefleri(r, c, yaricap)) this.vur(v.r, v.c, 0.05 + v.d * 0.05);
    this.efektler.push({ tip: "flas", x, y, t: 0, sure: 0.3, boy: 2.8 + yaricap });
    this.efektler.push({ tip: "halka", x, y, t: 0, sure: 0.34, r0: 0.3, r1: yaricap + 0.9, renk: "#ffd1ef", kalin: 0.32 });
    this.efektler.push({ tip: "halka", x, y, t: -0.06, sure: 0.4, r0: 0.2, r1: yaricap + 0.4, renk: "#fff3a6", kalin: 0.18 });
    this.konfetiSac(x, y, yaricap >= 3 ? 46 : 28, 6 + yaricap);
    this.yildizSac(x, y, 8, 4);
    this.ses("kutu", 0);
    this.ayar.sarsinti.ekle(0.42 + yaricap * 0.1);
    this.ayar.hitstop.vur(yaricap >= 3 ? 0.08 : 0.06);
  }

  /** Kelebek: komşu 4 taşı alır, sonra her uçuş ayrı bir hedefe gider. `yukler` uçuş başına taşınan özel taş. */
  private kelebekUcur(r: number, c: number, yukler: Array<OzelTur | null>) {
    for (const v of elmasHedefleri(r, c, 1)) this.vur(v.r, v.c, 0.05);
    this.efektler.push({ tip: "flas", x: c + 0.5, y: r + 0.5, t: 0, sure: 0.2, boy: 1.8 });
    const secilen = new Set<Tas>();
    for (const yuk of yukler) {
      const hedef = this.kelebekHedefi(r, c, secilen);
      if (!hedef) { if (yuk) this.ozelEtki(r, c, yuk, null); continue; }
      secilen.add(hedef);
      hedef.olecek = true; hedef.kilit++;
      const x0 = c + 0.5, y0 = r + 0.5, x1 = hedef.c + 0.5, y1 = hedef.r + 0.5;
      const yan = (this.rnd() < 0.5 ? -1 : 1) * (1.2 + this.rnd());
      this.efektler.push({
        tip: "ucus", ne: { kelebek: true, tasidigi: yuk },
        x0, y0, x1, y1, kx: (x0 + x1) / 2 + yan, ky: Math.min(y0, y1) - 1.6,
        t: 0, sure: KELEBEK_SN, boy0: 1.1, boy1: 1.0, tutar: true,
        varis: () => {
          if (this.grid[hedef.r]?.[hedef.c] !== hedef) return;
          this.ses("kelebekKon", 6);
          if (yuk) {
            this.gridSil(hedef);
            this.hayaletler.push({ tur: hedef.tur, ozel: hedef.ozel, x: hedef.x, y: hedef.y, t: 0, sure: 0.17, olcek: 1, tip: "pop" });
            this.ozelEtki(hedef.r, hedef.c, yuk, null);
          } else if (hedef.ozel) {
            this.ozelCalistir(hedef, null);
          } else {
            this.patlat(hedef, 1.2);
            this.ayar.olaylar.puan?.(1);
          }
        },
      });
    }
    this.ses("kelebek", 0);
  }

  /**
   * Kelebeğin hedefi: uzaktaki bir taş. Tahtada özel taş varsa ⅓ olasılıkla
   * ONU seçer — zincirleme patlama türün en büyük hazzı.
   */
  private kelebekHedefi(r: number, c: number, haric: Set<Tas>): Tas | null {
    const aday: Tas[] = [], ozel: Tas[] = [];
    for (let rr = 0; rr < SATIR; rr++) for (let cc = 0; cc < SUTUN; cc++) {
      const t = this.grid[rr][cc];
      if (!t || t.olecek || t.kilit > 0 || haric.has(t)) continue;
      if (Math.abs(rr - r) + Math.abs(cc - c) <= 1) continue;
      if (t.ozel) ozel.push(t); else if (Math.abs(rr - r) + Math.abs(cc - c) >= 2) aday.push(t);
    }
    if (ozel.length && this.rnd() < 0.34) return ozel[Math.floor(this.rnd() * ozel.length)];
    if (!aday.length) return ozel[0] ?? null;
    // Uzak olan biraz daha olası: uçuş görünsün.
    const agirlik = aday.map((t) => 1 + Math.abs(t.r - r) + Math.abs(t.c - c));
    let k = this.rnd() * agirlik.reduce((a, b) => a + b, 0);
    for (let i = 0; i < aday.length; i++) { k -= agirlik[i]; if (k <= 0) return aday[i]; }
    return aday[aday.length - 1];
  }

  private topCalistir(r: number, c: number, tur: number, donusum: OzelTur | null = null) {
    const x = c + 0.5, y = r + 0.5;
    const hedefler: Tas[] = [];
    for (let rr = 0; rr < SATIR; rr++) for (let cc = 0; cc < SUTUN; cc++) {
      const t = this.grid[rr][cc];
      if (t && t.ozel === null && t.tur === tur && !t.olecek) hedefler.push(t);
    }
    hedefler.sort((a, b) => Math.hypot(a.r - r, a.c - c) - Math.hypot(b.r - r, b.c - c));
    this.efektler.push({ tip: "flas", x, y, t: 0, sure: 0.4, boy: 3 });
    this.ses("top", 0);
    this.ayar.sarsinti.ekle(0.3);
    hedefler.forEach((t, i) => {
      t.olecek = true; t.kilit++;
      const gec = 0.1 + i * (donusum ? 0.06 : 0.035);
      this.efektler.push({ tip: "isin", x0: x, y0: y, x1: t.c + 0.5, y1: t.r + 0.5, t: -gec + 0.06, sure: 0.24 });
      this.zamanla(gec, () => {
        if (this.grid[t.r]?.[t.c] !== t) return;
        if (donusum) {
          // Dönüşüm: taş özel taşa döner, hepsi döndükten sonra sırayla çalışır.
          t.ozel = donusum === "roketY" || donusum === "roketD" ? (this.rnd() < 0.5 ? "roketY" : "roketD") : donusum;
          t.tur = -1; t.dogum = 0; t.parla = 1;
          this.ses("donustu", i);
        } else {
          this.patlat(t, 1);
          this.ayar.olaylar.puan?.(1);
          if (this.saat - this.sonVurusSesi > 0.03) { this.sonVurusSesi = this.saat; this.ses("vurus", this.vurusSeri++); }
        }
      });
    });
    if (donusum) {
      const son = 0.1 + hedefler.length * 0.06 + 0.3;
      hedefler.forEach((t, i) => this.zamanla(son + i * 0.1, () => {
        if (this.grid[t.r]?.[t.c] === t && t.ozel) this.ozelCalistir(t, null);
      }));
    }
  }

  /** İki özel taş birleşti — merkez A'nın yeni hücresi (çocuğun kaydırdığı yer). */
  private kombo(A: Tas, B: Tas) {
    const r = A.r, c = A.c, x = c + 0.5, y = r + 0.5;
    const a = A.ozel!, b = B.ozel!;
    for (const t of [A, B]) {
      this.yankiCal(t);
      t.kilit++;
      this.gridSil(t);
      this.hayaletler.push({ tur: -1, ozel: t.ozel, x: t.x, y: t.y, t: 0, sure: 0.22, olcek: 1.2, tip: "sonme" });
    }
    const has = (o: OzelTur) => a === o || b === o;
    const roket = (o: OzelTur) => o === "roketY" || o === "roketD";
    this.ses("kombo", 0);
    // Eski `ovgu(4)` zincir 4 = seviye 3'tü ("Muhteşem!"); ardından gelen zincir daha küçük övgü vermesin.
    this.ovguSev = 3;
    this.ovgu(3);
    this.ayar.hitstop.vur(0.07);
    this.efektler.push({ tip: "flas", x, y, t: 0, sure: 0.35, boy: 3.4 });
    if (a === "top" && b === "top") {
      for (const v of tumTahta(r, c)) this.vur(v.r, v.c, 0.12 + v.d * 0.05);
      this.efektler.push({ tip: "halka", x, y, t: 0, sure: 0.7, r0: 0.3, r1: 9, renk: "#ffffff", kalin: 0.45 });
      this.konfetiSac(x, y, 70, 9);
      this.ayar.sarsinti.ekle(0.9);
      this.ayar.hitstop.vur(0.1);
      return;
    }
    if (has("top")) {
      const diger = a === "top" ? b : a;
      this.topCalistir(r, c, enCokTur(this.turGoruntuGenis()), diger);
      return;
    }
    if (roket(a) && roket(b)) {
      for (const v of artiHedefleri(r, c)) this.vur(v.r, v.c, v.d / ROKET_HIZ);
      this.efektler.push({ tip: "roket", r, c, yon: "yatay", t: 0 }, { tip: "roket", r, c, yon: "dikey", t: 0 });
      this.ses("roket", 0);
      this.ayar.sarsinti.ekle(0.5);
      return;
    }
    if ((roket(a) && b === "kutu") || (a === "kutu" && roket(b))) {
      for (const v of genisArtiHedefleri(r, c)) this.vur(v.r, v.c, 0.04 + v.d / ROKET_HIZ);
      for (let k = -1; k <= 1; k++) {
        if (r + k >= 0 && r + k < SATIR) this.efektler.push({ tip: "roket", r: r + k, c, yon: "yatay", t: 0 });
        if (c + k >= 0 && c + k < SUTUN) this.efektler.push({ tip: "roket", r, c: c + k, yon: "dikey", t: 0 });
      }
      this.ses("roket", 0);
      this.ayar.sarsinti.ekle(0.7);
      return;
    }
    if (a === "kutu" && b === "kutu") { this.kutuPatlat(r, c, 3); return; }
    if (a === "kelebek" && b === "kelebek") { this.kelebekUcur(r, c, [null, null, null]); return; }
    // kelebek + roket/kutu: kelebek öbürünü sırtında götürür
    this.kelebekUcur(r, c, [a === "kelebek" ? b : a]);
  }

  // ============================================================ dışarıdan istekler

  /**
   * Ödül: rastgele bir sıradan taşa uçup onu özel taşa çevirir (sınavda doğru
   * cevap). Kaynak tuval CSS pikselinde (sınav kartının yeri).
   */
  odulOzel(ozel: OzelTur, kaynakPx: { x: number; y: number }) {
    const aday: Tas[] = [];
    for (const satir of this.grid) for (const t of satir) if (t && !t.ozel && this.hazir(t)) aday.push(t);
    if (!aday.length) return;
    const t = aday[Math.floor(this.rnd() * aday.length)];
    t.kilit++;
    const x0 = (kaynakPx.x - this.ox) / this.h, y0 = (kaynakPx.y - this.oy) / this.h;
    this.efektler.push({
      tip: "ucus", ne: { ozel }, x0, y0, x1: t.c + 0.5, y1: t.r + 0.5,
      kx: (x0 + t.c + 0.5) / 2, ky: Math.min(y0, t.r) - 1.5,
      t: 0, sure: 0.6, boy0: 1.6, boy1: 1.0, tutar: true,
      varis: () => {
        if (this.grid[t.r]?.[t.c] !== t) return;
        t.kilit = Math.max(0, t.kilit - 1);
        t.ozel = ozel; t.tur = -1; t.dogum = 0; t.parla = 1;
        this.efektler.push({ tip: "halka", x: t.c + 0.5, y: t.r + 0.5, t: 0, sure: 0.35, r0: 0.2, r1: 1.4, renk: "#fff6c8", kalin: 0.16 });
        this.yildizSac(t.c + 0.5, t.r + 0.5, 10, 3.5);
        this.ses("ozelDogdu", 0);
      },
    });
  }

  /**
   * Bonus soruyu tahtada kur: her tür için bir sıradan, hazır şeker seçer (birbirinden olabildiğince
   * uzak). Bir tür tahtada yoksa null (soru sorulmaz). Seçilenler soru boyunca kilitlenir.
   */
  soruKur(turler: number[], cevap: (i: number) => void, bekle = 0): Hucre[] | null {
    if (this.soru) return null;
    const secilen: Hucre[] = [];
    for (const tur of turler) {
      let en: Hucre | null = null, enUzak = -1;
      for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) {
        const t = this.grid[r][c];
        if (!t || t.tur !== tur || t.ozel || !this.hazir(t)) continue;
        const uzak = secilen.length ? Math.min(...secilen.map(([a, b]) => Math.abs(a - r) + Math.abs(b - c))) : 99 - Math.abs(r - SATIR / 2);
        if (uzak > enUzak) { enUzak = uzak; en = [r, c]; }
      }
      if (!en) return null;
      secilen.push(en);
    }
    for (const [r, c] of secilen) this.grid[r][c]!.kilit++;
    this.soru = { hucreler: secilen, acik: false, sonuc: null, cevap, yuzler: null, bekle, acikSaat: 0, yanki: null };
    this.kilitli = true; this.secili = null; this.ipucu = null; this.soruBekliyor = false;
    return secilen;
  }

  /**
   * TAHTA DIŞI SORU: şıklar VERİLEN hücrelere kurulur ve her şık taşı soru boyunca `yuzler[i]`
   * GEÇİCİ yüzünü gösterir (taşın türü değişmez: eşleşme ve kaskad bozulmaz). Hücre hazır sıradan
   * şeker olmalı; biri değilse null (soru sorulmaz).
   */
  soruKurYuzlu(hucreler: readonly Hucre[], yuzler: readonly string[], cevap: (i: number) => void,
    o: { bekle?: number; yanki?: string | null } = {}): Hucre[] | null {
    if (this.soru || hucreler.length < 2 || hucreler.length !== yuzler.length) return null;
    const gor = new Set<string>();
    for (const [r, c] of hucreler) {
      const t = this.grid[r]?.[c];
      if (!this.hazir(t) || t.ozel || gor.has(`${r},${c}`)) return null;
      gor.add(`${r},${c}`);
    }
    const secilen = hucreler.map(([r, c]) => [r, c] as Hucre);
    for (const [r, c] of secilen) this.grid[r][c]!.kilit++;
    this.soru = {
      hucreler: secilen, acik: false, sonuc: null, cevap, yuzler: yuzler.slice(),
      bekle: Math.max(0, o.bekle ?? 0), acikSaat: 0, yanki: o.yanki ?? null,
    };
    this.kilitli = true; this.secili = null; this.ipucu = null; this.soruBekliyor = false;
    return secilen;
  }
  /** Ses bitti: dokunuş artık cevaptır. */
  soruAc() { if (this.soru && !this.soru.sonuc && !this.soru.acik) { this.soru.acik = true; this.soru.acikSaat = this.saat; } }
  soruSonuc(secilen: number | null, dogru: number) {
    const q = this.soru;
    if (!q) return;
    q.sonuc = { secilen, dogru };
    // Tahta dışı soruda yanlışsa doğru şık kısa süre parlar (yeşil halkanın yanında).
    if (q.yuzler && secilen !== dogru) { const [r, c] = q.hucreler[dogru]; const t = this.grid[r]?.[c]; if (t) t.parla = 1; }
  }
  /**
   * Soru kapanır; `odul` verilirse DOĞRU şeker oracıkta özel şekere döner ve yük sıfırlanır.
   * Yanlışta hiçbir şey kaybolmaz: yük yerinde, ödül yok.
   */
  soruBitir(odul?: OzelTur) {
    const q = this.soru;
    if (!q) return;
    for (const [r, c] of q.hucreler) { const t = this.grid[r]?.[c]; if (t) t.kilit = Math.max(0, t.kilit - 1); }
    if (odul && q.sonuc && q.sonuc.secilen === q.sonuc.dogru) {   // bedava ödül yok: motor da korur
      const [r, c] = q.hucreler[q.sonuc.dogru];
      const t = this.grid[r]?.[c];
      if (t && !t.ozel) {
        t.ozel = odul; t.tur = -1; t.dogum = 0; t.parla = 1;
        t.kurdele = false; t.yanki = q.yanki;
        this.efektler.push({ tip: "halka", x: c + 0.5, y: r + 0.5, t: 0, sure: 0.35, r0: 0.2, r1: 1.4, renk: "#fff6c8", kalin: 0.16 });
        this.yildizSac(c + 0.5, r + 0.5, 10, 3.5);
        this.ses("ozelDogdu", 0);
      }
      this.yuk = 0;
    }
    // ⚠️ YANLIŞTA HİÇBİR ŞEY KAYBOLMAZ: yük korunur. Soru bitince olgunluk söner (takvimdeki sonraki fırsat yeniden açar).
    if (this.kip === "kurdeleYuk") this.olgun = false;
    // Ödül şekeri kurdelesini bıraktı: hedef sayı (N) hemen başka bir sıradan şekerle tamamlanır.
    this.kurdeleDagit(true);
    this.soru = null;
    this.kilitli = false;
    this.soruBekliyor = false;
  }
  /** Soru sürerken tahta nabız atan halkalar için çizilmeye devam etsin. */
  soruVar(): boolean { return !!this.soru; }

  /**
   * Siparişe uçuş: patlayan taşın RESMİ panele uçar (Royal Match'in hedef
   * toplama hissi — kazandığın şey nereye gittiğini görür). Oyunu tutmaz.
   */
  yuzUcur(tur: number, from: { x: number; y: number }, hedefPx: { x: number; y: number }, gecikme: number, varis: () => void) {
    const x1 = (hedefPx.x - this.ox) / this.h, y1 = (hedefPx.y - this.oy) / this.h;
    this.efektler.push({
      tip: "ucus", ne: { yuz: tur }, x0: from.x, y0: from.y, x1, y1,
      kx: from.x + (x1 - from.x) * 0.2 + (this.rnd() - 0.5) * 1.5, ky: Math.min(from.y, y1) - 1.2,
      t: -gecikme, sure: 0.62, boy0: 1.25, boy1: 0.7, tutar: false, varis,
    });
  }

  /**
   * FİNAL — hamleler bitince: tahtadaki özel taşlar sırayla patlar, sonra
   * siparişlerden kazanılan BONUS roketler panelden tahtaya uçup patlar.
   * ⚠️ Kazanılan her sipariş finalde bir roket demek: öğrenme (sesi duyup
   * aranan kartı bulmak) oyunun en büyük şenliğine bağlanır.
   */
  finalBaslat(bonus: number, kaynakPx: { x: number; y: number } | null) {
    this.final = { bonus, kaynak: kaynakPx, adim: 0 };
    // Finalde soru yok: olgunluk biter (kurdele yeni doğmaz).
    this.olgun = false;
    if (this.soruBekliyor) { this.soruBekliyor = false; this.kilitli = false; }
    this.secili = null;
    this.ipucu = null;
    // ⚠️ Final adımı "durgunluğa GEÇİŞ" anında atılır; tahta zaten durgunken
    // başlatılırsa geçiş bir daha hiç gelmezdi (benzetimde final hiç bitmedi).
    this.sakinMiydi = false;
  }

  /** Sınav şıkları için: tek takasla 3'lenebilen türler. */
  oynanabilir(): number[] { return oynanabilirTurler(this.turGoruntu()); }

  // ============================================================ durgunluk: ipucu, karıştırma, final

  /** Oyunu tutan hiçbir şey kalmadı mı? (parçacık/yazı tutmaz) */
  sakinMi(): boolean {
    if (this.kuyruk.length || this.takaslar.length) return false;
    if (this.efektler.some((e) => e.tip === "ucus" && e.tutar)) return false;
    for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) {
      const t = this.grid[r][c];
      if (!t || t.dusuyor || t.yol || t.kilit > 0 || t.y !== r) return false;
    }
    return true;
  }

  /**
   * Ekranda bir şey OYNUYOR mu? Hiçbir şey oynamıyorsa kabuk çizimi seyreltir
   * (pil + ısı: durgun tahtayı saniyede 60 kez çizmenin anlamı yok).
   * Tek bir göz kırpma parıltısı tam hızı gerektirmez.
   */
  hareketli(): boolean {
    return !this.sakinMi() || this.parcaciklar.length > 1 || this.efektler.length > 0
      || this.hayaletler.length > 0 || this.yazilar.length > 0 || !!this.secili || !!this.ipucu || !!this.basili || !!this.soru
      || this.soruBekliyor;
  }

  private durgunluk(dt: number) {
    const sakin = this.sakinMi();
    if (!sakin) { this.sakinMiydi = false; this.sakinSure = 0; this.ipucu = null; return; }
    if (!this.sakinMiydi) {
      this.sakinMiydi = true;
      this.sakinSure = 0;
      // Hamle kaldı mı? Yoksa karıştır (özel taş varsa ona dokunmak hamledir).
      const ozelVar = this.grid.some((s) => s.some((t) => t?.ozel));
      if (!ozelVar && !this.final && !hamleBul(this.turGoruntu())) { this.karistir(); return; }
      this.ayar.olaylar.sakin?.();
      if (this.final) this.finalAdim();
      return;
    }
    this.sakinSure += dt;
    if (this.final) return;
    // İpucu: durgun ve dokunulmamış tahtada bir hamle kendini gösterir.
    if (!this.ipucu && !this.kilitli && this.kalanHamle > 0 && this.sakinSure > (this.ayar.ipucuSn ?? 5)) {
      const h = hamleBul(this.turGoruntu(), (r, c) => !!this.grid[r][c]?.ozel);
      if (h) this.ipucu = { a: h.a, b: h.b, t: 0 };
    }
    if (this.ipucu) this.ipucu.t += dt;
  }

  private karistir() {
    const tg = this.turGoruntu();
    const yol = karistir(tg, this.rnd);
    this.ses("karistir", 0);
    if (!yol) { this.yeniTahta(false); return; }
    const eski = this.grid.map((s) => s.slice());
    for (const { from, to } of yol) {
      const t = eski[from[0]][from[1]]!;
      this.grid[to[0]][to[1]] = t;
      t.r = to[0]; t.c = to[1];
      t.kilit++;
      t.yol = { x0: t.x, y0: t.y, x1: t.c, y1: t.r, t: 0, sure: 0.55, tip: "karis", ust: false };
    }
    this.yildizSac(SUTUN / 2, SATIR / 2, 14, 4);
  }

  /**
   * ⚠️ FİNAL KISA VE SINIRLI: ilk sürüm özel taşları BİRER BİRER, her birinin
   * ardından tahtanın durmasını bekleyerek patlatıyordu; 3 türlü tahtada her
   * patlama yeni özel taş doğurduğu için benzetimde final bir dakikayı aştı.
   * Şimdi: tahtadaki bütün özel taşlar kısa aralıklarla birlikte patlar, bonus
   * roketler uçup kendiliğinden ateşlenir, final sırasında YENİ özel taş
   * doğmaz (`grupIsle`) ve en çok 4 tur sürer — birkaç saniyelik bir şenlik.
   */
  private finalAdim() {
    const f = this.final!;
    if (++f.adim > 4) { this.finalBitir(); return; }
    const ozeller: Tas[] = [];
    for (const s of this.grid) for (const t of s) if (t?.ozel && this.hazir(t)) ozeller.push(t);
    for (let i = ozeller.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [ozeller[i], ozeller[j]] = [ozeller[j], ozeller[i]]; }
    let gec = 0.3;
    ozeller.forEach((t, i) => {
      t.kilit++;   // ateşlenene kadar durgunluk sayılmasın, oyuncu dokunamasın
      this.zamanla(gec + i * 0.16, () => {
        t.kilit = Math.max(0, t.kilit - 1);
        if (this.grid[t.r]?.[t.c] === t && t.ozel) this.ozelCalistir(t, null);
      });
    });
    gec += ozeller.length * 0.16;
    let bonusVar = false;
    if (f.bonus > 0) {
      const aday: Tas[] = [];
      for (const s of this.grid) for (const t of s) if (t && !t.ozel && this.hazir(t)) aday.push(t);
      const n = Math.min(f.bonus, aday.length, 8);
      f.bonus = 0;
      bonusVar = n > 0;
      const k = f.kaynak ?? { x: this.ox + (SUTUN * this.h) / 2, y: this.oy - this.h };
      const x0 = (k.x - this.ox) / this.h, y0 = (k.y - this.oy) / this.h;
      for (let i = 0; i < n; i++) {
        const t = aday.splice(Math.floor(this.rnd() * aday.length), 1)[0];
        t.kilit++;
        const oz: OzelTur = this.rnd() < 0.5 ? "roketY" : "roketD";
        this.efektler.push({
          tip: "ucus", ne: { ozel: oz }, x0, y0, x1: t.c + 0.5, y1: t.r + 0.5,
          kx: (x0 + t.c + 0.5) / 2 + (this.rnd() - 0.5) * 3, ky: Math.min(y0, t.r) - 2,
          t: -(gec + i * 0.14), sure: 0.5, boy0: 0.9, boy1: 1.0, tutar: true,
          varis: () => {
            if (this.grid[t.r]?.[t.c] !== t) return;
            t.ozel = oz; t.tur = -1; t.dogum = 0; t.parla = 1;
            this.ses("donustu", i);
            this.zamanla(0.32 + (n - i) * 0.08, () => {
              t.kilit = Math.max(0, t.kilit - 1);
              if (this.grid[t.r]?.[t.c] === t && t.ozel) this.ozelCalistir(t, null);
            });
          },
        });
      }
    }
    if (!ozeller.length && !bonusVar) this.finalBitir();
  }

  private finalBitir() {
    this.final = null;
    this.ayar.olaylar.finalBitti?.();
  }

  // ============================================================ efektler, parçacıklar, taş animleri

  private ovgu(sev: number) {
    const metin = this.ayar.ovgu?.(sev);
    this.ses("ovgu", sev);
    this.ayar.olaylar.ovgu?.(sev);
    // Finalde kabuğun "şenlik" bandı var; ikinci bir yazı onun üstüne binerdi.
    if (!metin || this.final) return;
    // Aynı anda tek övgü: yenisi eskisinin yerini alır (üst üste yazı okunmaz).
    this.yazilar = this.yazilar.filter((y) => !y.ovgu);
    this.yazilar.push({ metin, x: SUTUN / 2, y: SATIR * 0.42, t: 0, sure: 1.05, boy: 0.9 + sev * 0.12, renk: "#ffd23f", ovgu: true });
  }

  private yaziEkle(metin: string, x: number, y: number, tur: number) {
    const renk = SEKER_PALET[this.cizer?.renkler[tur] ?? 0]?.ana ?? "#fff";
    this.yazilar.push({ metin, x, y, t: 0, sure: 0.75, boy: 0.5, renk, ovgu: false });
  }

  private parcacik(p: Omit<Parcacik, "t" | "aci">) {
    if (this.parcaciklar.length >= AZAMI_PARCACIK) this.parcaciklar.shift();
    this.parcaciklar.push({ ...p, t: 0, aci: this.rnd() * Math.PI * 2 });
  }

  private yildizSac(x: number, y: number, n: number, hiz: number) {
    const az = hareketKatsayisi() < 1 ? 0.5 : 1;
    for (let i = 0; i < Math.round(n * az); i++) {
      const a = this.rnd() * Math.PI * 2, v = hiz * (0.4 + this.rnd() * 0.6);
      this.parcacik({ tip: "yildiz", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, omur: 0.4 + this.rnd() * 0.35, boy: 0.35 + this.rnd() * 0.35, va: 0, g: 2, tur: 0, renk: "#fff" });
    }
  }

  private konfetiSac(x: number, y: number, n: number, hiz: number) {
    const az = hareketKatsayisi() < 1 ? 0.5 : 1;
    for (let i = 0; i < Math.round(n * az); i++) {
      const a = this.rnd() * Math.PI * 2, v = hiz * (0.3 + this.rnd() * 0.7);
      const renk = SEKER_PALET[Math.floor(this.rnd() * SEKER_PALET.length)].ana;
      this.parcacik({ tip: "konfeti", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, omur: 0.9 + this.rnd() * 0.6, boy: 0.12 + this.rnd() * 0.1, va: (this.rnd() - 0.5) * 16, g: 9, tur: 0, renk });
    }
  }

  private efektleriIlerlet(dt: number) {
    for (let i = this.efektler.length - 1; i >= 0; i--) {
      const e = this.efektler[i];
      e.t += dt;
      if (e.tip === "roket") {
        // İz boyunca kıvılcım bırakır.
        const d = e.t * ROKET_HIZ;
        if (d < Math.max(SUTUN, SATIR) + 1 && this.rnd() < 0.9) {
          for (const s of [-1, 1]) {
            const x = e.yon === "yatay" ? e.c + 0.5 + s * d : e.c + 0.5;
            const y = e.yon === "dikey" ? e.r + 0.5 + s * d : e.r + 0.5;
            if (x > -0.5 && x < SUTUN + 0.5 && y > -0.5 && y < SATIR + 0.5) {
              this.parcacik({ tip: "yildiz", x, y, vx: (this.rnd() - 0.5) * 1.5, vy: (this.rnd() - 0.5) * 1.5, omur: 0.28, boy: 0.3 + this.rnd() * 0.25, va: 0, g: 0, tur: 0, renk: "#fff" });
            }
          }
        }
        if (d > Math.max(SUTUN, SATIR) + 2.5) this.efektler.splice(i, 1);
        continue;
      }
      if (e.tip === "ucus") {
        if (e.t >= e.sure) { this.efektler.splice(i, 1); e.varis(); continue; }
        if (e.t > 0 && this.rnd() < 0.7) {
          const p = ucusNokta(e, e.t / e.sure);
          this.parcacik({ tip: "yildiz", x: p.x, y: p.y, vx: (this.rnd() - 0.5), vy: (this.rnd() - 0.5) + 0.5, omur: 0.3, boy: 0.25 + this.rnd() * 0.2, va: 0, g: 0, tur: 0, renk: "#fff" });
        }
        continue;
      }
      if (e.t >= e.sure) this.efektler.splice(i, 1);
    }
    for (let i = this.hayaletler.length - 1; i >= 0; i--) {
      const h = this.hayaletler[i];
      h.t += dt;
      if (h.t >= h.sure) this.hayaletler.splice(i, 1);
    }
    for (let i = this.yazilar.length - 1; i >= 0; i--) {
      const y = this.yazilar[i];
      y.t += dt;
      if (y.t >= y.sure) this.yazilar.splice(i, 1);
    }
  }

  private parcaciklariIlerlet(dt: number) {
    const ps = this.parcaciklar;
    let j = 0;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      p.t += dt;
      if (p.t >= p.omur) continue;
      p.vy += p.g * dt;
      if (p.tip === "konfeti") { p.vx *= 1 - 1.8 * dt; p.vy *= 1 - 1.2 * dt; p.x += Math.sin(p.t * 9 + p.aci) * 0.6 * dt; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.aci += p.va * dt;
      ps[j++] = p;
    }
    ps.length = j;
    // Arada bir tahtadaki bir şeker göz kırpar (parıltı) — durgun tahta da yaşasın.
    this.parildaT -= dt;
    if (this.parildaT <= 0) {
      this.parildaT = 0.7 + this.rnd() * 0.9;
      const r = Math.floor(this.rnd() * SATIR), c = Math.floor(this.rnd() * SUTUN);
      const t = this.grid[r][c];
      if (t && !t.dusuyor && hareketKatsayisi() >= 1) {
        this.parcacik({ tip: "yildiz", x: c + 0.3, y: r + 0.3, vx: 0, vy: 0, omur: 0.5, boy: 0.42, va: 0, g: 0, tur: 0, renk: "#fff" });
      }
    }
  }

  private tasAnimleri(dt: number) {
    for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) {
      const t = this.grid[r][c];
      if (!t) continue;
      if (!t.yol) t.olcek += (t.hedefOlcek - t.olcek) * (1 - Math.exp(-28 * dt));
      t.inisT += dt;
      if (t.dogum < 1) t.dogum = Math.min(1, t.dogum + dt / 0.3);
      if (t.isik) t.parla = 0.85;
      else if (t.parla > 0) t.parla = Math.max(0, t.parla - dt * 3.2);
      if (t.sallan > 0) t.sallan = Math.max(0, t.sallan - dt);
      const secili = !!this.secili && this.secili[0] === r && this.secili[1] === c;
      t.sec += ((secili ? 1 : 0) - t.sec) * (1 - Math.exp(-18 * dt));
    }
  }

  // ============================================================ çizim

  /** Bir kare çiz. Tuval ya da sprite yoksa (test) hiçbir şey yapmaz. */
  ciz() {
    const g = this.g, z = this.cizer;
    if (!g || !z) return;
    const d = this.dpr, k = d * this.h;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, this.W * d, this.H * d);
    const s = this.ayar.sarsinti.ofset();
    this.sx = s.x; this.sy = s.y;
    const X0 = d * (this.ox + s.x), Y0 = d * (this.oy + s.y);
    const zaman = this.saat;

    // --- tahta
    const th = z.tahta(SUTUN, SATIR, this.h);
    const p = th.pay * d;
    g.drawImage(th.c, X0 - p - p / 2, Y0 - p - p / 3);

    // --- seçim ve ipucu haleleri (taşların altında, toplanır karışım)
    g.globalCompositeOperation = "lighter";
    for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) {
      const t = this.grid[r][c];
      if (!t) continue;
      let hale = t.sec * (0.65 + 0.2 * Math.sin(zaman * 7));
      if (this.ipucuIcinde(t)) hale = Math.max(hale, 0.45 + 0.3 * Math.sin(zaman * 6));
      if (t.ozel) hale = Math.max(hale, 0.22 + 0.12 * Math.sin(zaman * 4 + t.id));
      // B: olgun kurdeleler "dokun bana" diye nefes alır (sert yanıp sönme değil).
      if (this.olgun && kurdeleli(t)) hale = Math.max(hale, 0.5 + 0.22 * Math.sin(zaman * 4 + t.id));
      // Parlama taşın ARKASINDA hale olur (yüzün üstüne ışık eklenmez: bkz. `tasCiz`).
      if (t.parla > 0.01) hale = Math.max(hale, Math.min(1, t.parla * 1.15));
      if (hale > 0.01) this.sprite(z.isik(), t.x + 0.5, t.y + 0.5, 1.7, 1, 1, 0, hale);
    }
    g.globalCompositeOperation = "source-over";

    // --- taşlar (tahtanın içine kırpılı: tepeden doğanlar çerçevenin arkasından iner)
    g.save();
    g.setTransform(k, 0, 0, k, X0, Y0);
    g.beginPath();
    g.rect(-0.05, -0.02, SUTUN + 0.1, SATIR + 0.6);
    g.clip();
    const ustte: Tas[] = [];
    for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) {
      const t = this.grid[r][c];
      if (!t) continue;
      if (t.yol?.ust || t.sec > 0.05) { ustte.push(t); continue; }
      this.tasCiz(t, zaman);
    }
    for (const t of ustte) this.tasCiz(t, zaman);
    g.restore();

    // --- 🎯 bonus soru tahtada: seçenekler dışı kararır, seçenekler halkayla öne çıkar
    const q = this.soru;
    if (q) {
      g.save();
      g.setTransform(k, 0, 0, k, X0, Y0);
      // ⚠️ `sprite()` son taşın saydamlığını `globalAlpha`da bırakıyor: sıfırlanmazsa karartma ve
      // halkalar o saydamlıkla çizilir (tarayıcıda görüldü — halkalar kahverengi, tahta kararmıyordu).
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
      g.beginPath();
      g.rect(-0.12, -0.12, SUTUN + 0.24, SATIR + 0.24);
      for (const [r, c] of q.hucreler) g.rect(c + 0.02, r + 0.02, 0.96, 0.96);
      g.fillStyle = "rgba(30,11,61,0.58)";
      g.fill("evenodd");
      q.hucreler.forEach(([r, c], i) => {
        const son = q.sonuc;
        const renk = son
          ? i === son.dogru ? "#34d399" : i === son.secilen ? "#fb7185" : "rgba(255,255,255,0.3)"
          : q.acik ? "#fde047" : "rgba(255,255,255,0.75)";
        const nabiz = q.acik && !son ? 0.05 + 0.05 * Math.sin(zaman * 6 + i * 1.7) : 0;
        g.lineWidth = son && i === son.dogru ? 0.13 : 0.09;
        g.strokeStyle = renk;
        g.setLineDash(!q.acik && !son ? [0.16, 0.11] : []);
        g.beginPath();
        const x = c + 0.03 - nabiz, y = r + 0.03 - nabiz, w = 0.94 + 2 * nabiz;
        if (typeof g.roundRect === "function") g.roundRect(x, y, w, w, 0.24); else g.rect(x, y, w, w);
        g.stroke();
      });
      g.setLineDash([]);
      g.restore();
    }

    // --- hayaletler (patlayan taşın son anı)
    for (const h of this.hayaletler) {
      const kk = h.t / h.sure;
      let olc: number, alfa: number;
      if (h.tip === "pop") {
        olc = h.olcek * (kk < 0.3 ? 1 + 0.2 * (kk / 0.3) : 1.2 * (1 - easeInCubic((kk - 0.3) / 0.7)));
        alfa = 1 - Math.max(0, kk - 0.5) * 2;
      } else { olc = h.olcek * (1 + kk * 0.8); alfa = 1 - kk; }
      const img = h.ozel ? z.ozel(h.ozel) : z.tas(h.tur);
      this.sprite(img, h.x + 0.5, h.y + 0.5, SPRITE_PAY, olc, olc, 0, Math.max(0, alfa));
      if (h.tip === "pop" && kk < 0.5) {
        g.globalCompositeOperation = "lighter";
        this.sprite(img, h.x + 0.5, h.y + 0.5, SPRITE_PAY, olc, olc, 0, 0.6 * (1 - kk * 2));
        g.globalCompositeOperation = "source-over";
      }
    }

    // --- efektler
    for (const e of this.efektler) this.efektCiz(e, zaman);

    // --- parçacıklar: önce düz karışımlılar, sonra TEK geçişte toplanır karışımlı
    // parıltılar (karışım kipini parçacık başına açıp kapatmamak için).
    for (const pc of this.parcaciklar) {
      const kk = pc.t / pc.omur;
      if (pc.tip === "parca") {
        this.sprite(z.parca(pc.tur), pc.x, pc.y, pc.boy * 1.6, 1, 1, pc.aci, 1 - kk * kk);
      } else if (pc.tip === "konfeti") {
        g.globalAlpha = kk > 0.75 ? (1 - kk) * 4 : 1;
        const cos = Math.cos(pc.aci), sin = Math.sin(pc.aci);
        const flip = Math.abs(Math.sin(pc.t * 11 + pc.aci));
        g.setTransform(cos * k, sin * k, -sin * k * flip, cos * k * flip, X0 + pc.x * k, Y0 + pc.y * k);
        g.fillStyle = pc.renk;
        g.fillRect(-pc.boy, -pc.boy * 0.5, pc.boy * 2, pc.boy);
      }
    }
    g.globalCompositeOperation = "lighter";
    for (const pc of this.parcaciklar) {
      if (pc.tip !== "yildiz") continue;
      const kk = pc.t / pc.omur;
      const olc = Math.sin(Math.PI * Math.min(1, kk * 1.15));
      this.sprite(z.yildiz(), pc.x, pc.y, pc.boy, olc, olc, pc.aci * 0.2, 0.95);
    }
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;

    // --- yazılar (puan izleri, övgü)
    for (const y of this.yazilar) this.yaziCiz(y);

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
  }

  private ipucuIcinde(t: Tas) {
    const i = this.ipucu;
    return !!i && ((i.a[0] === t.r && i.a[1] === t.c) || (i.b[0] === t.r && i.b[1] === t.c));
  }

  /** Hücre biriminde (cx, cy) merkezli sprite. */
  private sprite(img: CanvasImageSource, cx: number, cy: number, boy: number, sx: number, sy: number, aci: number, alfa: number) {
    const g = this.g!;
    const d = this.dpr, k = d * this.h;
    const X = d * (this.ox + this.sx) + cx * k, Y = d * (this.oy + this.sy) + cy * k;
    const cos = Math.cos(aci), sin = Math.sin(aci);
    g.globalAlpha = clamp(alfa, 0, 1);
    g.setTransform(cos * sx * k, sin * sx * k, -sin * sy * k, cos * sy * k, X, Y);
    g.drawImage(img, -boy / 2, -boy / 2, boy, boy);
  }

  private tasCiz(t: Tas, zaman: number) {
    const z = this.cizer!;
    let cx = t.x + 0.5, cy = t.y + 0.5;
    let olc = t.olcek * (1 + 0.12 * t.sec);
    let sx = 1, sy = 1, aci = 0;
    // iniş ezilmesi: sönümlü yay
    if (t.inisT < 0.4 && t.ezil > 0) {
      const e = t.ezil * Math.exp(-t.inisT * 15) * Math.cos(t.inisT * 32);
      sx = 1 + e; sy = 1 - e;
    }
    // düşerken hızla incelir-uzar
    if (t.dusuyor && t.vy > 4) { sy = 1 + Math.min(0.1, t.vy * 0.006); sx = 1 / sy; }
    // takasta öndeki taş büyür, arkadaki küçülür (derinlik)
    if (t.yol && (t.yol.tip === "takas" || t.yol.tip === "geri")) {
      const k = Math.sin(Math.PI * (t.yol.t / t.yol.sure));
      olc *= t.yol.ust ? 1 + 0.14 * k : 1 - 0.1 * k;
    }
    if (t.sallan > 0) {
      const k = t.sallan / 0.22;
      const s = Math.sin((1 - k) * Math.PI * 5) * 0.08 * k;
      cx += t.sallanX * s; cy += t.sallanY * s;
    }
    if (this.ipucuIcinde(t)) {
      // İki kısa dürtme, sonra mola: "beni şuraya kaydır".
      const i = this.ipucu!;
      const faz = i.t % 1.6;
      const s = faz < 0.6 ? Math.sin((faz / 0.6) * Math.PI * 2) * 0.09 * hareketKatsayisi() : 0;
      const diger = i.a[0] === t.r && i.a[1] === t.c ? i.b : i.a;
      cx += (diger[1] - t.c) * Math.abs(s); cy += (diger[0] - t.r) * Math.abs(s);
    }
    if (t.sec > 0.05) cy += Math.sin(zaman * 6) * 0.035 * t.sec;
    // Tanıtılan taş nabız atar ("bak, bu!"): parlama yüzü örtmez, büyüklük ve hale konuşur.
    if (t.isik) olc *= 1 + 0.06 * Math.sin(zaman * 14) * hareketKatsayisi();
    if (t.dogum < 1) { const e = easeOutBack(t.dogum, 2.2); olc *= Math.max(0.05, e); }
    // ezilme taşın ALTINDAN uygulanır: yere gömülmesin
    cy += (1 - sy) * 0.42 * olc;

    let img: CanvasImageSource;
    const gecici = this.geciciYuz(t);
    if (gecici !== null) img = z.gecici(gecici);
    else if (t.ozel === "top") {
      this.sprite(z.topRenk(), cx, cy, SPRITE_PAY, olc * sx, olc * sy, zaman * 1.6, 1);
      img = z.ozel("top");
    } else if (t.ozel === "kelebek") {
      const evre = Math.floor(zaman * 7 + t.id) % 6;
      img = z.ozel("kelebek", [0, 0, 0, 1, 2, 1][evre]);
      cy += Math.sin(zaman * 3 + t.id) * 0.03;
    } else if (t.ozel) {
      img = z.ozel(t.ozel);
      if (t.ozel === "kutu") aci = Math.sin(zaman * 5 + t.id) * 0.05 * hareketKatsayisi();
    } else img = z.tas(t.tur);
    this.sprite(img, cx, cy, SPRITE_PAY, olc * sx, olc * sy, aci, 1);
    if (this.kip !== "yok") this.isaretCiz(t, cx, cy, olc, sx, sy, gecici !== null);
    if (t.sec > 0.05) {
      // ⚠️ SEÇİM HALKASI: büyüme tek başına 3 yaş için belirsiz ("seçtim mi?").
      const g = this.g!, k = this.dpr * this.h;
      g.setTransform(k, 0, 0, k, this.dpr * (this.ox + this.sx), this.dpr * (this.oy + this.sy));
      g.globalAlpha = 0.95 * t.sec;
      g.lineWidth = 0.075;
      g.strokeStyle = "#ffffff";
      g.beginPath();
      g.arc(cx, cy, 0.52 * olc + 0.02 * Math.sin(zaman * 8), 0, Math.PI * 2);
      g.stroke();
      g.globalAlpha = 1;
    }
    // ⚠️ PARLAMA YÜZÜ SİLMEZ (3 Aralık 2026, telefon): eskiden taşın kendisi "lighter" ile üstüne yeniden
    // çiziliyordu; beyaz-yeşil taşta "13" okunmaz oluyordu. Şimdi: arkada hale (`ciz`) + kenarda halka, yüz dokunulmaz.
    if (t.parla > 0.05) {
      const g = this.g!, k = this.dpr * this.h;
      g.setTransform(k, 0, 0, k, this.dpr * (this.ox + this.sx), this.dpr * (this.oy + this.sy));
      g.globalAlpha = clamp(t.parla, 0, 1);
      g.lineWidth = 0.09;
      g.strokeStyle = "#fff3a6";
      g.beginPath();
      g.arc(cx, cy, 0.55 * olc, 0, Math.PI * 2);
      g.stroke();
      g.globalAlpha = 1;
    }
  }

  /** Soru sürerken bu taşın geçici yüzü (yoksa null). Şık taşları kilitli, hücreleri değişmez. */
  private geciciYuz(t: Tas): string | null {
    const q = this.soru;
    if (!q?.yuzler) return null;
    const i = q.hucreler.findIndex(([r, c]) => r === t.r && c === t.c);
    return i >= 0 ? q.yuzler[i] ?? null : null;
  }

  /** Kurdele fiyonku, olgun kurdelede hoparlör işareti ve yük noktaları. */
  private isaretCiz(t: Tas, cx: number, cy: number, olc: number, sx: number, sy: number, soruda: boolean) {
    const z = this.cizer!, g = this.g!;
    const kurdeleTas = kurdeleli(t);
    if (kurdeleTas) this.sprite(z.kurdele(), cx, cy, SPRITE_PAY, olc * sx, olc * sy, 0, 1);
    if (!soruda && this.olgun && kurdeleTas) {
      const nb = 1 + 0.08 * Math.sin(this.saat * 5 + t.id) * hareketKatsayisi();
      // Sol üst KÖŞEDE ve küçük: yüzü kapatmasın (fiyonk üst ortada).
      this.sprite(z.hoparlor(), cx - 0.4 * olc, cy - 0.4 * olc, 0.32 * nb, 1, 1, 0, 1);
    }
    const n = kurdeleTas ? this.yuk : 0;
    if (n > 0) {
      const k = this.dpr * this.h;
      g.setTransform(k, 0, 0, k, this.dpr * (this.ox + this.sx), this.dpr * (this.oy + this.sy));
      g.globalAlpha = 1;
      for (let i = 0; i < n; i++) {
        const x = cx + (i - (n - 1) / 2) * 0.2 * olc, y = cy + 0.4 * olc;
        g.beginPath(); g.arc(x, y, 0.085 * olc, 0, Math.PI * 2);
        g.fillStyle = "#ffffff"; g.fill();
        g.beginPath(); g.arc(x, y, 0.06 * olc, 0, Math.PI * 2);
        g.fillStyle = "#f59e0b"; g.fill();
      }
    }
  }

  private efektCiz(e: Efekt, zaman: number) {
    const g = this.g!, z = this.cizer!;
    const d = this.dpr, k = d * this.h;
    const X0 = d * (this.ox + this.sx), Y0 = d * (this.oy + this.sy);
    if (e.t < 0) return;
    g.globalAlpha = 1;
    if (e.tip === "flas") {
      const kk = e.t / e.sure;
      g.globalCompositeOperation = "lighter";
      this.sprite(z.isik(), e.x, e.y, e.boy * (0.7 + 0.5 * easeOutCubic(kk)), 1, 1, 0, 0.9 * (1 - kk));
      g.globalCompositeOperation = "source-over";
      return;
    }
    if (e.tip === "halka") {
      const kk = e.t / e.sure;
      const r = e.r0 + (e.r1 - e.r0) * easeOutCubic(kk);
      g.setTransform(k, 0, 0, k, X0, Y0);
      g.globalAlpha = (1 - kk) * 0.9;
      g.lineWidth = Math.max(0.01, e.kalin * (1 - kk));
      g.strokeStyle = e.renk;
      g.beginPath();
      g.arc(e.x, e.y, r, 0, Math.PI * 2);
      g.stroke();
      g.globalAlpha = 1;
      return;
    }
    if (e.tip === "roket") {
      const dd = e.t * ROKET_HIZ;
      g.setTransform(k, 0, 0, k, X0, Y0);
      g.globalCompositeOperation = "lighter";
      for (const s of [-1, 1]) {
        const x0 = e.c + 0.5, y0 = e.r + 0.5;
        const x1 = e.yon === "yatay" ? x0 + s * dd : x0, y1 = e.yon === "dikey" ? y0 + s * dd : y0;
        const kuyruk = Math.max(0, dd - 3.2);
        const xk = e.yon === "yatay" ? x0 + s * kuyruk : x0, yk = e.yon === "dikey" ? y0 + s * kuyruk : y0;
        const gr = g.createLinearGradient(xk, yk, x1, y1);
        gr.addColorStop(0, "rgba(255,120,200,0)");
        gr.addColorStop(0.6, "rgba(255,190,90,0.55)");
        gr.addColorStop(1, "rgba(255,255,255,0.95)");
        g.strokeStyle = gr;
        g.lineCap = "round";
        g.lineWidth = 0.44;
        g.beginPath(); g.moveTo(xk, yk); g.lineTo(x1, y1); g.stroke();
        g.lineWidth = 0.16;
        g.strokeStyle = "rgba(255,255,255,0.9)";
        g.beginPath(); g.moveTo((xk + x1 * 2) / 3, (yk + y1 * 2) / 3); g.lineTo(x1, y1); g.stroke();
        this.sprite(z.isik(), x1, y1, 1.5, 1, 1, 0, 0.95);
        this.sprite(z.yildiz(), x1, y1, 0.9, 1, 1, zaman * 8, 1);
        g.setTransform(k, 0, 0, k, X0, Y0);
      }
      g.globalCompositeOperation = "source-over";
      return;
    }
    if (e.tip === "isin") {
      const kk = e.t / e.sure;
      if (kk >= 1) return;
      g.setTransform(k, 0, 0, k, X0, Y0);
      g.globalCompositeOperation = "lighter";
      const uzun = Math.min(1, kk * 3);
      const x1 = e.x0 + (e.x1 - e.x0) * uzun, y1 = e.y0 + (e.y1 - e.y0) * uzun;
      // Şimşek gibi kırık çizgi; her karede biraz titrer.
      const nx = -(e.y1 - e.y0), ny = e.x1 - e.x0;
      const nl = Math.hypot(nx, ny) || 1;
      for (const [w, renk] of [[0.3, "rgba(150,220,255,0.45)"], [0.11, "rgba(255,255,255,0.95)"]] as const) {
        g.lineWidth = w * (1 - kk * 0.6);
        g.strokeStyle = renk;
        g.beginPath();
        g.moveTo(e.x0, e.y0);
        for (let i = 1; i < 6; i++) {
          const f = i / 6;
          const j = (Math.sin(zaman * 60 + i * 7.3 + e.x1 * 3) * 0.18) * (1 - kk);
          g.lineTo(e.x0 + (x1 - e.x0) * f + (nx / nl) * j, e.y0 + (y1 - e.y0) * f + (ny / nl) * j);
        }
        g.lineTo(x1, y1);
        g.stroke();
      }
      g.globalCompositeOperation = "source-over";
      return;
    }
    if (e.tip === "ucus") {
      const kk = Math.min(1, e.t / e.sure);
      const pt = ucusNokta(e, easeInOut(kk));
      const boy = e.boy0 + (e.boy1 - e.boy0) * kk;
      const ne = e.ne;
      if ("kelebek" in ne) {
        const evre = Math.floor(e.t * 22) % 4;
        const yon = e.x1 >= e.x0 ? 0.25 : -0.25;
        this.sprite(z.ozel("kelebek", [0, 1, 2, 1][evre]), pt.x, pt.y, SPRITE_PAY * boy, 1, 1, yon, 1);
        if (ne.tasidigi) this.sprite(z.ozel(ne.tasidigi), pt.x, pt.y + 0.35, SPRITE_PAY * 0.55, 1, 1, 0, 1);
      } else if ("yuz" in ne) {
        g.globalCompositeOperation = "lighter";
        this.sprite(z.isik(), pt.x, pt.y, 1.3 * boy, 1, 1, 0, 0.55);
        g.globalCompositeOperation = "source-over";
        this.sprite(z.tas(ne.yuz), pt.x, pt.y, SPRITE_PAY * boy, 1, 1, Math.sin(kk * 9) * 0.15, 1);
      } else {
        g.globalCompositeOperation = "lighter";
        this.sprite(z.isik(), pt.x, pt.y, 1.6 * boy, 1, 1, 0, 0.7);
        g.globalCompositeOperation = "source-over";
        this.sprite(z.ozel(ne.ozel), pt.x, pt.y, SPRITE_PAY * boy, 1, 1, kk * Math.PI * 2, 1);
      }
    }
  }

  private yaziCiz(y: Yazi) {
    const g = this.g!;
    const d = this.dpr;
    const kk = y.t / y.sure;
    const px = this.ox + this.sx + y.x * this.h, py0 = this.oy + this.sy + y.y * this.h;
    let olc = 1, alfa = 1, dy = 0, aci = 0;
    if (y.ovgu) {
      const giris = Math.min(1, y.t / 0.22);
      olc = 0.3 + 0.7 * easeOutBack(giris, 2.4);
      if (kk > 0.7) { alfa = 1 - (kk - 0.7) / 0.3; dy = -(kk - 0.7) * this.h * 1.2; }
      aci = -0.06 * hareketKatsayisi();
    } else {
      dy = -easeOutCubic(kk) * this.h * 0.75;
      alfa = kk > 0.6 ? 1 - (kk - 0.6) / 0.4 : 1;
      olc = kk < 0.15 ? 0.6 + 0.4 * (kk / 0.15) * 1.2 : 1;
    }
    const boy = Math.round(this.h * y.boy);
    g.setTransform(d * olc * Math.cos(aci), d * olc * Math.sin(aci), -d * olc * Math.sin(aci), d * olc * Math.cos(aci), d * px, d * (py0 + dy));
    g.globalAlpha = clamp(alfa, 0, 1);
    g.font = `${KART_TUVAL_AGIRLIK} ${boy}px ${KART_TUVAL_FONT}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    if (y.ovgu) {
      g.lineWidth = boy * 0.34;
      g.strokeStyle = "#4c1d95";
      g.strokeText(y.metin, 0, boy * 0.06);
      g.lineWidth = boy * 0.18;
      g.strokeStyle = "#ffffff";
      g.strokeText(y.metin, 0, 0);
      const gr = g.createLinearGradient(0, -boy / 2, 0, boy / 2);
      gr.addColorStop(0, "#fff6a8"); gr.addColorStop(0.5, "#ffd23f"); gr.addColorStop(1, "#ff8c1a");
      g.fillStyle = gr;
      g.fillText(y.metin, 0, 0);
    } else {
      g.lineWidth = boy * 0.26;
      g.strokeStyle = "#ffffff";
      g.strokeText(y.metin, 0, 0);
      g.fillStyle = y.renk;
      g.fillText(y.metin, 0, 0);
    }
    g.globalAlpha = 1;
  }

  // ============================================================ ölçüm/test yardımcıları

  /** Test için: tahtanın kurallara uyduğunu denetler (aynı taş iki hücrede yok, konumlar tutarlı). */
  tutarliMi(): string | null {
    const gor = new Set<number>();
    for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) {
      const t = this.grid[r][c];
      if (!t) continue;
      if (gor.has(t.id)) return `taş ${t.id} iki hücrede`;
      gor.add(t.id);
      if (t.r !== r || t.c !== c) return `taş ${t.id} hücresini bilmiyor (${t.r},${t.c}) ≠ (${r},${c})`;
      // Elle sürülen taş (takas/birleşme/karışma) yolun ortasında meşru olarak her yerde olabilir.
      if (t.yol) continue;
      if (Math.abs(t.x - c) > 1e-6) return `taş ${t.id} yatayda kaymış`;
      if (t.y > r + 1e-6) return `taş ${t.id} hücresinin altına düşmüş`;
    }
    return null;
  }

  /** Test/kayıt için: hücredeki taş. */
  tasBilgi(r: number, c: number): { tur: number; ozel: OzelTur | null } | null {
    const t = this.grid[r]?.[c];
    return t ? { tur: t.tur, ozel: t.ozel } : null;
  }

  /** Test için dışarıdan takas (oyuncu gibi). */
  takasDene(a: Hucre, b: Hucre) { if (this.girdiAcik()) this.takasBaslat(a, b, true); }
  /** Test için: olgun kurdeleye dokunup bırakma (oyuncu gibi). */
  tetikDokun(r: number, c: number) { this.bas(c * this.h + this.h / 2, r * this.h + this.h / 2); this.birak(c * this.h + this.h / 2, r * this.h + this.h / 2); }
  /** Test için dışarıdan özel taşa dokunuş. */
  dokun(r: number, c: number) {
    const t = this.grid[r]?.[c];
    if (!this.girdiAcik() || !t?.ozel || !this.hazir(t)) return;
    this.hamleHarca();
    this.ozelCalistir(t, null);
  }
}

function komsu(a: Hucre, b: Hucre) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1; }

function easeInOut(k: number) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }

function ucusNokta(e: Ucus, k: number) {
  const a = 1 - k;
  return {
    x: a * a * e.x0 + 2 * a * k * e.kx + k * k * e.x1,
    y: a * a * e.y0 + 2 * a * k * e.ky + k * k * e.y1,
  };
}

export type { Vurus };
