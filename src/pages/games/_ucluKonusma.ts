// ÜÇLÜ EŞLEŞTİR — kelime sesi kuyruğu (SAF; ses ve oturum dışarıdan verilir, testte sahte çalar kullanılır).
//
// Kurallar:
//  • Aynı anda TEK kayıt; çalarken gelen kelime tek yerlik bekleyene yazılır (öncelikli olan üstüne yazar).
//  • ⚠️ Soru kurulu / kurulmayı bekliyorken (`engel()`) kelime SÖYLENMEZ ve bekleyen ATILIR: soru sesinden
//    sonra eşleşme kelimesi ("big") çalıp çocuğa soru hedefi yanlış duyuruyordu (3 Aralık 2026, telefon).
//  • Soru sesi `bitince()` ile çalan kelimeyi bekler, üstüne binmez; sonra kısa boşluk (`soruSesiSirasi`).
//  • Sipariş panelinin kelimesi de bu kuyruktan geçer (soru varken susar, boşluk onu da sayar).

export interface KonusmaAyar<T extends { id: string }> {
  /** Kaydı çalar; ses bitince (ya da başarısız olunca) çözülür. */
  cal(item: T): Promise<unknown>;
  /** true: soru kurulu ya da bekliyor; kelime söylenmez. */
  engel(): boolean;
  /** ms cinsinden saat (aynı kelimenin art arda söylenmesini sınırlamak için). */
  simdi(): number;
  /** Oturum (Tekrar / dil değişimi) jetonu: eski oturumun kelimesi yeni oyuna girmez. */
  jeton(): number;
  gecerli(j: number): boolean;
}

export interface Konusma<T extends { id: string }> {
  konus(item: T, oncelikli: boolean): void;
  /** Bekleyen kelimeyi atar (soru kurulurken). */
  sustur(): void;
  /** Çalan kelime bitince çözülür (hiçbiri çalmıyorsa hemen). */
  bitince(): Promise<void>;
  sifirla(): void;
  caliyor(): boolean;
  /** Son söylenen kelimenin başlama ve bitiş anı (`simdi` saatiyle; hiç söylenmediyse -Infinity). */
  sonKelime(): { basla: number; bitis: number };
}

export function konusmaKur<T extends { id: string }>(a: KonusmaAyar<T>): Konusma<T> {
  let caliyor = false;
  let bekleyen: T | null = null;
  let sonId = "";
  let sonBitis = 0;
  let sonBasla = -Infinity, sonBitisGercek = -Infinity;
  let bekleyenler: Array<() => void> = [];
  /** Oturum sayacı: `sifirla`dan ÖNCE başlayan kaydın bitişi yeni oturumun durumuna dokunmaz. */
  let nesil = 0;

  const konus = (item: T, oncelikli: boolean) => {
    if (a.engel()) { bekleyen = null; return; }
    if (caliyor) { if (oncelikli || !bekleyen) bekleyen = item; return; }
    // Aynı kelime art arda patlıyorsa (zincirde üç kez "cat") bir kez söylenir.
    if (!oncelikli && item.id === sonId && a.simdi() - sonBitis < 1400) return;
    caliyor = true;
    sonId = item.id;
    sonBasla = a.simdi();
    const j = a.jeton();
    const n = nesil;
    void a.cal(item).finally(() => {
      if (n !== nesil) return;
      caliyor = false;
      sonBitis = a.simdi();
      sonBitisGercek = sonBitis;
      const b = bekleyen;
      bekleyen = null;
      const ws = bekleyenler; bekleyenler = [];
      ws.forEach((w) => w());
      if (b && a.gecerli(j) && !a.engel()) konus(b, false);
    });
  };

  return {
    konus,
    sustur: () => { bekleyen = null; },
    bitince: () => (caliyor ? new Promise<void>((res) => { bekleyenler.push(res); }) : Promise.resolve()),
    // ⚠️ `sonBasla`/`sonBitisGercek` sıfırlanmaz: bekleme sınırında `sifirla` çağrılsa da o kelime az önce duyuldu.
    sifirla: () => { nesil++; caliyor = false; bekleyen = null; sonId = ""; sonBitis = 0; const ws = bekleyenler; bekleyenler = []; ws.forEach((w) => w()); },
    caliyor: () => caliyor,
    sonKelime: () => ({ basla: sonBasla, bitis: sonBitisGercek }),
  };
}

/**
 * Soru kelimesinden önceki BOŞLUK (3 Aralık 2026, telefon): tahtadaki kelime soru kelimesine yapışık geliyordu ("on
 * sekiz… kış"). Soru kelimesi hiçbir kelimenin ÜSTÜNE binmez; son eşleşme kelimesi BİTTİKTEN `SORU_BOSLUK_MS` sonra
 * başlar. Çalan kelime kesilmez (kesmek yarım hece bırakır). "Harf başladıktan 2,2 sn" kuralı kaldırıldı: kullanıcı
 * telefonda sessizliği "bayağı uzun" buldu (tetikten soru kelimesine ortalama ~1,8 sn).
 */
export const SORU_BOSLUK_MS = 350;

/** Aynı soru mu? Nesne kimliğine DEĞİL hedef kimliğine bakar (`setSinav({...q})` yeni nesne yazar) ve cevaplanmamış olmalı. */
export function soruAyniMi(cur: { hedef: { id: string }; secilen: unknown } | null, q: { hedef: { id: string } }): boolean {
  return !!cur && cur.hedef.id === q.hedef.id && !cur.secilen;
}

/**
 * Soru sesinin sırası: çalan eşleşme kelimesi biter (en çok `bekleMs`; kayıt takılırsa kelime bırakılır ve soru YİNE
 * çalar), sonra `SORU_BOSLUK_MS` boşluk, sonra soru kelimesi. Bekleyen kelime atılır. `gecerli`
 * çalmadan hemen önce hâlâ aynı soru mu der. `hemenKaydet`: beklerken çocuk "Tekrar dinle"ye basarsa soru
 * kelimesi O AN çalar ve sıradaki çalış iptal olur (aynı kelime iki kez duyulmasın).
 */
export function soruSesiSirasi<T extends { id: string }>(
  k: Konusma<T>,
  o: {
    bekleMs: number; zamanla(fn: () => void, ms: number): void; gecerli(): boolean; cal(): Promise<unknown>;
    /** Saat (ms, `konusmaKur`un `simdi`siyle aynı): boşluk bundan hesaplanır. ZORUNLU: yoksa boşluk sessizce kalkardı. */
    simdi(): number;
    /** Soru kelimesi çalmaya başlarken (şıkların yedek açılışı buradan sayılır). */
    basladi?(): void;
    /** `hemen()`: soru kelimesi henüz çalmadıysa şimdi çalar ve true döner; çaldıysa false (çağıran kendisi çalar). */
    hemenKaydet?(hemen: () => boolean): void;
  },
): Promise<void> {
  k.sustur();
  return new Promise<void>((res) => {
    let bitti = false, caldi = false;
    const cal = () => {
      if (caldi) return;
      caldi = true;
      if (!o.gecerli()) { res(); return; }
      o.basladi?.();
      void o.cal().finally(() => res());
    };
    o.hemenKaydet?.(() => { if (caldi) return false; bitti = true; cal(); return true; });
    const git = (zamanAsimi: boolean) => {
      if (bitti) return;
      bitti = true;
      const t = o.simdi(), s = k.sonKelime();
      const bitis = zamanAsimi ? t : s.bitis;
      const bekle = Math.max(0, bitis + SORU_BOSLUK_MS - t);
      if (bekle > 0) o.zamanla(cal, bekle); else cal();
    };
    void k.bitince().then(() => git(false));
    o.zamanla(() => { if (!bitti) { k.sifirla(); git(true); } }, o.bekleMs);
  });
}
