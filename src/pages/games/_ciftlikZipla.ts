// 🦘 Kelime Çiftliği — ZIPLAMA PİLOTU (saf kurallar; React/three yok).
//
// Kullanıcı (9 Kasım 2026): *"Super Mario gibi karakterimse, madende yaratık olsa, kafasına zıplasam —
// zor olur mu? Bir pilot bölüm yapabiliriz. 3+ yaşı geçer mi? Zıplayınca sersemlesin, dumanla yok olsun."*
// ⚠️ ARTIK PİLOT DEĞİL: taşçıklar normal oyunda madenin 2. katından itibaren (dinlenme katları
// hariç) gezer; Deneme menüsündeki senaryo yalnız kestirmedir. Gerekçe ve araştırma:
// docs/ciftlik-zipla-pilot.md; kelime dövüşüne dönüşme planı: docs/ciftlik-ana-plan.md §9.2.
//
// TASARIM (3+ derecesi + "canavar öldürülmez" ev kuralı):
//  · Yaratık "Somurtkan Taşçık": küçük, yuvarlak hatlı, iri gözlü, surat asan bir taş. KORKUTMAZ —
//    PEGI 3'ü 7'ye taşıyan şey vuruş değil KORKU (Google Play'in PEGI 7 tarifi: "korkutucu olabilecek
//    sahne/ses"). Kırmızı göz, hırlama, karanlıktan fırlama YOK.
//  · Kafasına zıplanınca: yassılır ("boing") → başında yıldızlar döner (sersem) → "puf" → taş kabuğu
//    düşer, içinden KRİSTAL KELEBEK çıkıp uçar, bir kristal bırakır. Yok edilmez, DÖNÜŞÜR (Kelime
//    Macerası'nda canavarın kuşa dönüşmesiyle aynı dil).
//  · Yandan değmek ceza DEĞİL: çocuk "hop" diye bir adım geri seker. Can yok, kayıp yok.
//  · 3 yaş için affedici: basma yarıçapı gövdeden geniş, düşerken yakındaki taşçığa MIKNATIS çeker,
//    yerde gölge hep görünür (üstten 3B'de "nereye ineceğim" sorusunun cevabı gölgedir — Mario 3D
//    World'ün de dayanağı).

/** Model ölçeği: taşçık bir hücreyi neredeyse doldurur (yakın kamerada da kafası seçilsin). */
export const TASCIK_OLCEK = 1.35;
/** Yaratık ayarları (hücre = 1 birim). */
export const TASCIK = {
  /** Gezinme hızı (b/sn) — çocuğun yürüyüşünün (3.6) çeyreği: yakalanabilir. */
  hiz: 0.85,
  /** Gövde yüksekliği (birim) — model 0.62 × ölçek. */
  boy: 0.62 * TASCIK_OLCEK,
  /** Kafasına basma: yatay tolerans (gövde yarıçapı ~0.3, 3 yaş için çok daha geniş). */
  basmaYaricap: 0.72,
  /** Yandan değme (yerdeyken). */
  carpmaYaricap: 0.58,
  /** Havadayken bu yakınlıktaki taşçığa mıknatıs çeker. */
  miknatis: 1.3,
  /** Mıknatısın yatay hızı (b/sn). */
  miknatisHiz: 2.4,
  /** Yassı + sersem süresi (sn) — yıldızlar döner. */
  sersemSn: 1.1,
  /** "Puf" (duman) süresi (sn). */
  pufSn: 0.35,
  /** Kelebeğin uçup gitmesi (sn). */
  kelebekSn: 1.8,
};
/**
 * Zıplamanın ilk hızı. Üç tur ölçüldü:
 *  · 6.8 / 18 → tepe 1.28 birim, havada 0.76 sn. Kullanıcı: *"daha yüksek olsun, biraz daha havada
 *    kalsın — bana az geldi."*
 *  · 8.4 / 17 + asılı kalma → tepe ≈ 2.1 birim, 1.2 sn. Kullanıcı: *"zıplama yüksek olunca saçma
 *    olmuş, kayalardan yükseğe zıplıyor."* (Kaya 1 birim; karakter iki katına çıkıyordu.)
 *  · ŞİMDİ: tepe ≈ 1.3 birim (kayanın az üstü, Koca Taşçık'ın kafası 1.09), ama havada ≈ 1.05 sn.
 * ⚠️ İstenen YÜKSEKLİK değil HAVADA KALMA idi: süre tepe çevresindeki ASILI KALMADAN gelir
 * (`ziplaCekimi`; Mario/Celeste'in değişken yerçekimi), yükseklikten değil — çocuk havadayken
 * yönünü değiştirecek vakti yine bulur.
 */
export const ZIPLA_HIZ = 6.5;
/** Kafaya basınca çocuğun sekmesi (Mario'nun "boing"i). */
export const SEKME_HIZ = 5.4;
export const YER_CEKIMI = 18;
/** Tepe çevresinde (|dikey hız| < `esik`) yerçekimi `carpan` kadar; inişte biraz hızlı (yapışkan durmasın). */
export const ZIPLA_TEPE = { esik: 2.0, carpan: 0.4, inis: 1.1 } as const;
export function ziplaCekimi(vy: number): number {
  if (Math.abs(vy) < ZIPLA_TEPE.esik) return YER_CEKIMI * ZIPLA_TEPE.carpan;
  return vy < 0 ? YER_CEKIMI * ZIPLA_TEPE.inis : YER_CEKIMI;
}

/**
 * 🪨 TAŞÇIK TÜRLERİ (kullanıcı: *"birkaç canavar daha ekle"*). Üçü de aynı ailenin taşı — fark
 * SİLUETTE (boy) ve DAVRANIŞTA, yüzeye serpilmiş süste değil (`docs/ciftlik-karakter-uslubu.md`):
 *  · tascik — Somurtkan Taşçık: ağır ağır gezer.
 *  · cakil  — Çakıl: küçük ve hızlı; yakalamak için önüne zıplamak gerekir.
 *  · koca   — Koca Taşçık: iri ve yavaş; ilk basışta ÇATLAR ve küçülür, ikincide sersemler.
 * Hiçbiri öldürülmez: hepsi sonunda kristal kelebek olur.
 */
export type TascikTuru = "tascik" | "cakil" | "koca" | "dev";
export const TASCIK_TURLERI: Record<TascikTuru, { hiz: number; olcek: number; can: number; ad: string; adEn: string }> = {
  tascik: { hiz: 1, olcek: 1, can: 1, ad: "Somurtkan Taşçık", adEn: "Grumpy Rocklet" },
  cakil: { hiz: 1.7, olcek: 0.72, can: 1, ad: "Çakıl", adEn: "Pebble" },
  koca: { hiz: 0.7, olcek: 1.3, can: 2, ad: "Koca Taşçık", adEn: "Big Rocklet" },
  // ⚔️ Arena patronu: her arena katında bir tane. Üç basış ister (her basışta çatlayıp küçülür); doğru
  // bilinen kelime onu TEK hamlede dönüştürür (`dovusYen`). O da öldürülmez: kelebek olur.
  dev: { hiz: 0.55, olcek: 1.75, can: 3, ad: "Dev Taşçık", adEn: "Giant Rocklet" },
};
/** Kattaki k. taşçığın türü: yeni türler derinde tanışılır (8. kattan Çakıl, 16. kattan Koca). */
export function tascikTuruSec(kat: number, k: number): TascikTuru {
  if (kat % 10 === 7 && k === 0) return "dev";            // arena katının patronu
  if (kat >= 16 && k % 3 === 2) return "koca";
  if (kat >= 8 && k % 3 === 1) return "cakil";
  return "tascik";
}
/** Taşçığın ŞU ANKİ boyu (Koca Taşçık çatlayınca normal boya iner). */
export function tascikOlcegi(t: Pick<Tascik, "tur" | "can">): number {
  const tr = TASCIK_TURLERI[t.tur ?? "tascik"];
  // Her basışta küçülür: tam canda kendi boyu, son canda normal boy.
  const can = Math.max(1, Math.min(tr.can, t.can ?? tr.can));
  return tr.can > 1 ? 1 + (tr.olcek - 1) * ((can - 1) / (tr.can - 1)) : tr.olcek;
}

/** `sevin`: kelimesi doğru bilindi — yassılmadan zıplayıp sevinir, sonra dönüşür (üstüne basılmadı). */
export type TascikDurum = "gez" | "sersem" | "sevin" | "puf" | "kelebek" | "gitti";
export interface Tascik {
  id: number;
  x: number; z: number; yon: number;
  durum: TascikDurum;
  /** Durumun içindeki süre (sn). */
  t: number;
  /** Gezinme hedefi ve bekleme. */
  hx: number; hz: number; bekle: number;
  /** Tür (yoksa Somurtkan Taşçık) ve kalan basış (Koca Taşçık 2). */
  tur?: TascikTuru; can?: number;
  /** ⚔️ Harf levhasını tutuyor (soru boyunca): yerinde durur, çarpmaz, üstüne zıplanmaz (`dovusYaklasma`). */
  levha?: boolean;
}

/** Pilot sahası: `gecer(x, z)` yürünür hücreler (tam sayı). Taşçıklar çocuğun girişinden uzakta doğar. */
export function tascikKur(n: number, gecer: (x: number, z: number) => boolean, gen: number, der: number, girisX: number, girisZ: number, rng: () => number = Math.random, turSec: (k: number) => TascikTuru = () => "tascik"): Tascik[] {
  const out: Tascik[] = [];
  const bos: Array<[number, number]> = [];
  for (let z = 1; z < der - 1; z++) for (let x = 1; x < gen - 1; x++) if (gecer(x, z) && Math.hypot(x - girisX, z - girisZ) > 3) bos.push([x, z]);
  for (let k = 0; k < n && bos.length; k++) {
    // Birbirinden en az 2 hücre uzak.
    const uygun = bos.filter(([x, z]) => out.every((t) => Math.hypot(t.x - (x + 0.5), t.z - (z + 0.5)) >= 2));
    const havuz = uygun.length ? uygun : bos;
    const [x, z] = havuz[Math.floor(rng() * havuz.length)];
    const tur = turSec(k);
    out.push({ id: k, x: x + 0.5, z: z + 0.5, yon: rng() * Math.PI * 2, durum: "gez", t: 0, hx: x + 0.5, hz: z + 0.5, bekle: rng(), tur, can: TASCIK_TURLERI[tur].can });
  }
  return out;
}

/** Bir kare: gezen taşçık komşu yürünür hücreye yürür, bekler, döner; sersem/puf/kelebek süreleri işler. */
/**
 * ❤️ KALP (kullanıcı: *"karaktere can ekleyelim; canavar çarpınca… Sakin modda da can olsun ama
 * fazla — çocuk zaten hepsinin kafasına basar"*). Çarpan taşçık bir kalp götürür ve geri sektirir;
 * ardından `dokunulmazSn` boyunca yeniden çarpamaz. Kalpler bitince ÖLÜM YOK: çocuk sersemler, katın
 * girişinde uyanır, kalpleri dolar, hiçbir şey kaybetmez (taşçıklar yerinde kalır). 3+ derecesi için
 * önemli olan da bu: korku, kayıp ve yok olma yok (`docs/ciftlik-zipla-pilot.md`).
 */
export const KALP = { sakin: 6, macera: 4, kahraman: 3, dokunulmazSn: 1.4 } as const;
export const kalpAzami = (mod: "sakin" | "macera" | "kahraman"): number => KALP[mod];
/** Çarpma: kalan kalp ve "bayıldı mı" (0'a indi → girişte uyanır, kalpler dolar). */
export function kalpCarp(kalp: number, azami: number): { kalp: number; bayildi: boolean } {
  const k = Math.max(0, kalp - 1);
  return k === 0 ? { kalp: azami, bayildi: true } : { kalp: k, bayildi: false };
}

/** Taşçık çocuğu bu uzaklıktan fark eder ve ona doğru yürür (hücre). */
export const TASCIK_GORUS = 10;
/** Yön seçerken çocuğa yaklaşan komşuyu seçme olasılığı (1 olsa hep peşinde olurdu — ara sıra oyalanır). */
export const TASCIK_INAT = 0.75;
/**
 * `av` verilirse (çocuğun mağara içi konumu) taşçık ona doğru YAKLAŞIR (kullanıcı: *"canavarlar
 * karaktere gelsin — saldırmak demeyelim, çarpmak"*). Değince yalnız geri sektirir; koşmaz, kovalamaz:
 * yürüyüş hızıyla gelir, çocuk her zaman kaçabilir ya da kafasına zıplayabilir.
 */
export function tascikAdim(t: Tascik, dt: number, gecer: (x: number, z: number) => boolean, rng: () => number = Math.random, av?: { x: number; z: number }) {
  t.t += dt;
  if ((t.durum === "sersem" || t.durum === "sevin") && t.t >= TASCIK.sersemSn) { t.durum = "puf"; t.t = 0; return; }
  if (t.durum === "puf" && t.t >= TASCIK.pufSn) { t.durum = "kelebek"; t.t = 0; return; }
  if (t.durum === "kelebek" && t.t >= TASCIK.kelebekSn) { t.durum = "gitti"; t.t = 0; return; }
  if (t.durum !== "gez" || t.levha) return;
  const dx = t.hx - t.x, dz = t.hz - t.z, m = Math.hypot(dx, dz);
  if (m > 0.04) {
    const a = Math.min(m, dt * TASCIK.hiz * TASCIK_TURLERI[t.tur ?? "tascik"].hiz);
    t.x += (dx / m) * a; t.z += (dz / m) * a;
    t.yon = Math.atan2(dx, dz);
    return;
  }
  t.bekle -= dt;
  if (t.bekle > 0) return;
  t.bekle = 0.3 + rng() * 1.2;
  const cx = Math.floor(t.x), cz = Math.floor(t.z);
  const yonler = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => gecer(cx + a, cz + b));
  if (!yonler.length) return;
  let [a, b] = yonler[Math.floor(rng() * yonler.length)];
  if (av && Math.hypot(av.x - t.x, av.z - t.z) < TASCIK_GORUS && rng() < TASCIK_INAT) {
    let en = Infinity;
    for (const [ya, yb] of yonler) { const u = Math.hypot(cx + ya + 0.5 - av.x, cz + yb + 0.5 - av.z); if (u < en) { en = u; a = ya; b = yb; } }
  }
  t.hx = cx + a + 0.5; t.hz = cz + b + 0.5;
}

/** Kafasına basıldı mı: çocuk DÜŞERKEN, ayağı kafa hizasına inmişken ve yatayda yeterince yakınken. */
export function bastiMi(t: Tascik, ox: number, oz: number, oy: number, vy: number, basma = 1): boolean {
  const ol = tascikOlcegi(t);
  // Küçük türde basma alanı küçülmez (kolaylık tabanı); iri türde gövdeyle büyür.
  return t.durum === "gez" && !t.levha && vy < 0 && oy <= TASCIK.boy * ol + 0.3 && oy > 0.02 && Math.hypot(t.x - ox, t.z - oz) <= TASCIK.basmaYaricap * basma * Math.max(1, ol);
}
/**
 * 🎚️ YARDIM YAŞLA AZALIR (kullanıcı: *"zıplayınca otomatik karakterin üzerine çekiyor ya — yaş
 * arttıkça bunu azaltabiliriz; ama belli bir sınır koymak lazım, kötü hissettirmemeli"*).
 * `miknatis`: çekim yarıçapının ve hızının çarpanı; `basma`: kafaya basma yarıçapının çarpanı.
 * ⚠️ TABAN VAR: en büyük yaşta bile basma alanı gövdeden geniş (0.72·0.75 = 0.54 > gövde ~0.3) ve
 * mıknatıs sıfırlanmaz — yardımın tamamen kalkması "ıskaladım ama neden" hissi verir.
 * Yaş bilinmiyorsa en yardımsever ayar (kimse cezalandırılmaz).
 */
export function ziplaYardimi(yas: number | null | undefined): { miknatis: number; basma: number } {
  if (!yas || yas <= 4) return { miknatis: 1, basma: 1 };
  if (yas <= 6) return { miknatis: 0.8, basma: 0.92 };
  if (yas <= 8) return { miknatis: 0.55, basma: 0.84 };
  return { miknatis: 0.35, basma: 0.75 };
}
/**
 * Çarptıktan sonra taşçık GERİ ÇEKİLİR (22 Kasım 2026, kapı klibi: yerinde duran çocuğa 1,4 sn'de bir üst üste
 * çarpıyor, çocuğun geri sekmesi duvar ya da uçurum yüzünden olmayınca ikisi iç içe kalıyordu). Çocuktan en çok
 * uzaklaşan yürünür komşuya yürür ve orada `CARPMA_SONRASI_BEKLE` sn oyalanır; komşu yoksa yerinde oyalanır.
 */
export const CARPMA_SONRASI_BEKLE = 1.6;
export function carpmaSonrasi(t: Tascik, ox: number, oz: number, gecer: (x: number, z: number) => boolean) {
  const cx = Math.floor(t.x), cz = Math.floor(t.z);
  let en = Math.hypot(cx + 0.5 - ox, cz + 0.5 - oz), hx = cx + 0.5, hz = cz + 0.5;
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (!gecer(cx + a, cz + b)) continue;
    const u = Math.hypot(cx + a + 0.5 - ox, cz + b + 0.5 - oz);
    if (u > en) { en = u; hx = cx + a + 0.5; hz = cz + b + 0.5; }
  }
  t.hx = hx; t.hz = hz; t.bekle = CARPMA_SONRASI_BEKLE;
}
/** Yandan değdi mi (yerde ya da kafa hizasının altında). */
export function degdiMi(t: Tascik, ox: number, oz: number, oy: number): boolean {
  const ol = tascikOlcegi(t);
  return t.durum === "gez" && !t.levha && oy < TASCIK.boy * ol * 0.5 && Math.hypot(t.x - ox, t.z - oz) <= TASCIK.carpmaYaricap * ol;
}
/**
 * Havadayken mıknatıs: en yakın gezen taşçık (yatay `miknatis` içinde) — yoksa null. ⚠️ Bütün zıplama
 * boyunca çeker, yalnız düşüşte değil: yalnız düşüşte çekince kaçan taşçığa 0.9 birimden zıplayan
 * çocuk yetişemiyordu (bekçi benzetimi yakaladı). Sarı halka da zıplar zıplamaz "buraya ineceksin" der.
 */
export function miknatisHedefi(liste: readonly Tascik[], ox: number, oz: number, oy: number, _vy: number, carpan = 1): Tascik | null {
  if (oy <= 0.02) return null;
  let en: Tascik | null = null, enU = TASCIK.miknatis * carpan;
  for (const t of liste) {
    if (t.durum !== "gez" || t.levha) continue;
    const u = Math.hypot(t.x - ox, t.z - oz);
    if (u <= enU) { en = t; enU = u; }
  }
  return en;
}
/**
 * ⚔️ KELİME DÖVÜŞÜ (`docs/ciftlik-ana-plan.md` §9.2). Kullanıcı: *"zıplarken kafasında 5 yazan ve 6
 * yazan olur; doğru olana zıplarsa…"* — soru SESLE sorulur.
 * ⚠️ ELİF BA (25 Aralık 2026, harfe saygı): kart yaratığın KAFASINDA değil, yanında tuttuğu direkli LEVHADA; harfi
 * taşıyana zıplanmaz, basılmaz, vurulmaz. Levhalı yaratık durup bekler, çocuk ona VARIR (`dovusTemas`) ya da
 * yakındaki karta dokunur. Harfsiz taşçıklar eskisi gibi gezer, çarpar ve kafalarına zıplanır.
 *  · Kartlar ses bitmeden açılmaz; ses biterken yanında durulan kart kilitlidir (`dovusKilidi`, köstebek kuralı).
 *  · DOĞRU karta varış: kart parlayıp yükselir, yaratık sevinip dönüşür, ötekiler `sersemSn` durur, fazladan kristal; 3. doğruda +1 kalp.
 *  · YANLIŞ karta varış: HASAR YOK, yaratık dönüşmez; doğru kart yeşil yanar, kelime yeniden söylenir.
 *  · Soru sorulamıyorsa (soru temposu izin vermedi) yaratıklar eskisi gibi basınca dönüşür.
 */
export const DOVUS = {
  /** Soru için en az bu kadar gezen yaratık gerekir (tek şıklı soru olmaz). */
  enAz: 2,
  /** En çok bu kadar kart (3 kart ≈ 3 sn dinleme; fazlası küçük çocukta unutulur). */
  azamiKart: 3,
  /** Kata girince ilk sorudan önceki süre, sorular arası ve doğru cevaptan sonraki (zincir) bekleme. */
  ilkMs: 3500, araMs: 9000, zincirMs: 2500,
  /** Doğru cevapta öteki kartlı yaratıkların durduğu süre (sn). */
  sersemSn: 2.2,
  /** Art arda bu kadar doğru bir kalp verir. */
  kalpZinciri: 3,
  /**
   * Kart yalnız bu uzaklıktaki (hücre) yaratığa verilir: kat 18×14 ve kamera yakın — uzaktaki kart
   * ekran dışında kalır, çocuk şıkların hepsini göremez (tarayıcıda görüldü). Yaratıklar zaten
   * çocuğa doğru yürür; ikisi yaklaşınca soru gelir.
   */
  gorus: 6,
  /** Levha yaratığın yanında bu kadar ötede (blok). */
  levhaYan: 0.66,
  /** Çocuk yaratığa ya da levhaya bundan çok yaklaşamaz: harfe ve taşıyana değmez, üstüne inmez. */
  engel: 0.9,
  /** Bu kadar yaklaşan VARMIŞ sayılır; kilit `kilitBirak`ta kalkar; dokunuş `dokun`a kadar cevaptır. */
  varis: 1.3, kilitBirak: 1.65, dokun: 2,
  /** Levhalı yaratıklar arası (blok): önce geniş, olmazsa dar aralık; en darında yalnız iki kart, levhalar ters yanda. */
  araliklar: [2.2, 1.5, 0.95],
  /** Bütün kartların ekranda olacağı an en çok bu kadar beklenir (ms). */
  ekranBekleMs: 10000,
} as const;
/** Kart taşıyacak yaratıklar: çocuğa EN YAKIN `n` gezen yaratık (uzaktaki ekran dışında kalabilir). */
export function dovusKartlilari(liste: readonly Tascik[], ox: number, oz: number, n: number, gorus = Infinity): number[] {
  const yakin = liste.filter((t) => t.durum === "gez")
    .map((t) => ({ id: t.id, x: t.x, z: t.z, u: Math.hypot(t.x - ox, t.z - oz) }))
    .filter((t) => t.u <= gorus)
    .sort((a, b) => a.u - b.u || a.id - b.id);
  let sec: typeof yakin = [];
  for (const ara of DOVUS.araliklar) {
    sec = [];
    const enCok = ara < 1.2 ? Math.min(n, DOVUS.enAz) : n;
    for (const t of yakin) if (sec.length < enCok && sec.every((o) => Math.hypot(o.x - t.x, o.z - t.z) >= ara)) sec.push(t);
    if (sec.length >= DOVUS.enAz) break;
  }
  return sec.map((t) => t.id);
}
/** Levhalı yaratık: durduğu yer (x, z) ve levhanın ona göre yeri (dx, dz). */
export interface Levhali { x: number; z: number; dx: number; dz: number }
/**
 * Levhalar yaratıkların hangi yanında: ekranın sağı (`sag`, birim yön) yeğlenir; orası kayaysa, çocuk oradaysa ya da öbür
 * yaratığın / levhanın dibiyse sol yan. İki yan da sıkışıksa ferah olanı.
 */
export function levhalar(yer: ReadonlyArray<{ x: number; z: number }>, sag: { x: number; z: number }, ox: number, oz: number, gecer: (x: number, z: number) => boolean): Levhali[] {
  const out: Levhali[] = [];
  yer.forEach((t, i) => {
    const adaylar = [1, -1].map((k) => {
      const dx = sag.x * k * DOVUS.levhaYan, dz = sag.z * k * DOVUS.levhaYan, x = t.x + dx, z = t.z + dz;
      const uzak = (p: { x: number; z: number }) => Math.hypot(p.x - x, p.z - z);
      const yakin = Math.min(1.15, ...yer.filter((_, j) => j !== i).map(uzak), ...out.map((l) => uzak({ x: l.x + l.dx, z: l.z + l.dz })));
      return { l: { x: t.x, z: t.z, dx, dz }, puan: yakin - (gecer(Math.floor(x), Math.floor(z)) ? 0 : 1) - (uzak({ x: ox, z: oz }) > DOVUS.engel ? 0 : 0.5) + (k > 0 ? 0.05 : 0) };
    });
    out.push((adaylar[1].puan > adaylar[0].puan ? adaylar[1] : adaylar[0]).l);
  });
  return out;
}
/** Çocuğun levhalı yaratığa uzaklığı: yaratığın kendisi ya da levhası, hangisi yakınsa. */
export const levhaUzak = (l: Levhali, ox: number, oz: number) => Math.min(Math.hypot(l.x - ox, l.z - oz), Math.hypot(l.x + l.dx - ox, l.z + l.dz - oz));
/** Çocuk hangi levhalı yaratığa vardı (en yakını); yoksa −1. */
export function dovusTemas(yer: readonly Levhali[], ox: number, oz: number): number {
  let en = -1, enU: number = DOVUS.varis;
  yer.forEach((l, n) => { const u = levhaUzak(l, ox, oz); if (u <= enU) { enU = u; en = n; } });
  return en;
}
/** Kartlar açılırken yanında durulan yaratık, çocuk uzaklaşana dek kilitli kalır (dinlemeden varılan cevap değildir). */
export function dovusKilidi(kilit: ReadonlySet<number>, yer: readonly Levhali[], ox: number, oz: number): Set<number> {
  return new Set([...kilit].filter((n) => yer[n] && levhaUzak(yer[n], ox, oz) < DOVUS.kilitBirak));
}
/**
 * Harfe değilmez: çocuk (yerde de havada da) levhalı yaratığa ve levhasına `DOVUS.engel`den çok yaklaşamaz; çemberin
 * kenarından kayar. Soru kurulurken zaten içerideyse ışınlanmaz, yumuşakça dışarı itilir (`it` blok). Kaya varsa
 * (`carpar`) yerinde kalır. Dönen, çocuğun yeni yeri.
 */
export function dovusYaklasma(yer: readonly Levhali[], eski: { x: number; z: number }, yeni: { x: number; z: number }, it: number, carpar: (x: number, z: number) => boolean): { x: number; z: number } {
  const nokta = yer.flatMap((l) => [{ x: l.x, z: l.z }, { x: l.x + l.dx, z: l.z + l.dz }]);
  const u = (p: { x: number; z: number }, q: { x: number; z: number }) => Math.hypot(p.x - q.x, p.z - q.z);
  const sinir = nokta.map((q) => Math.min(DOVUS.engel, u(eski, q) + it));
  let p = { x: yeni.x, z: yeni.z };
  if (nokta.every((q, i) => u(p, q) >= sinir[i])) return p;
  for (let k = 0; k < 4; k++) nokta.forEach((q, i) => {
    const m = u(p, q);
    if (m >= sinir[i]) return;
    const a = m > 1e-4 ? { x: (p.x - q.x) / m, z: (p.z - q.z) / m } : { x: 0, z: 1 };
    p = { x: q.x + a.x * sinir[i], z: q.z + a.z * sinir[i] };
  });
  return !carpar(p.x, p.z) && nokta.every((q, i) => u(p, q) >= Math.min(sinir[i], u(eski, q)) - 1e-3) ? p : { x: eski.x, z: eski.z };
}
/** Doğru cevap: yaratık kaç canı olursa olsun sevinip dönüşür (Koca Taşçık'ı bilgi tek hamlede yener). */
export function dovusYen(t: Tascik) { t.can = 1; t.durum = "sevin"; t.t = 0; }
/** Doğru cevapta öteki yaratık bir süre yerinde durur. */
export function dovusDurdur(t: Tascik) { if (t.durum === "gez") { t.bekle = DOVUS.sersemSn; t.hx = t.x; t.hz = t.z; } }

/** Kafaya basıldı: taşçık yassılır ve sersemler. */
export function bas(t: Tascik): boolean {
  // Koca Taşçık ilk basışta ÇATLAR: küçülür, bir an durur, gezmeye devam eder (false = henüz sersemlemedi).
  if ((t.can ?? 1) > 1) { t.can = (t.can ?? 1) - 1; t.bekle = 0.9; t.hx = t.x; t.hz = t.z; return false; }
  t.durum = "sersem"; t.t = 0;
  return true;
}

/**
 * Zıplama + düşüş (saf): `vy` ilk hız, `dt` adım. Bekçi için: aynı yerçekimiyle tepe ve havada kalma süresi.
 */
export function ziplamaTepe(v0 = ZIPLA_HIZ, g = YER_CEKIMI) { return (v0 * v0) / (2 * g); }
export function havadaSure(v0 = ZIPLA_HIZ, g = YER_CEKIMI) { return (2 * v0) / g; }
