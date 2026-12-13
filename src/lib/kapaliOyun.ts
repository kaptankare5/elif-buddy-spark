// GEÇİCİ OLARAK KAPATILAN OYUNLAR
//
// ⚠️ SİLME DEĞİL, KAPATMA (kullanıcı şartı: "hafif ağır ile şemsiyeyi şu
// anlık seçilemez yap, ileride belki tekrar açarız"). Oyun dosyaları,
// rotaları, konuları ve kartları YERİNDE duruyor; yalnız çocuğun ulaşabildiği
// KAPILAR kapanıyor. Böylece geri açmak tek satır — aşağıdaki kümeden id'yi
// çıkarmak yeter.
//
// ⚠️ SRS KAYITLARI SİLİNMEZ. Kapalı konudaki öğelerin seviyeleri, aralıkları
// ve karışıklık ısısı localStorage'da olduğu gibi kalıyor; oyun geri açılınca
// çocuk kaldığı yerden devam ediyor. (`oyunSonucu.ts`'teki `KALDIRILAN`
// kümesi KALICI silme içindir — burası ondan farklı, bilerek dokunulmuyor.)
//
// ⚠️ ÜÇ KAPI BİRDEN KAPANMALI, yoksa oyun "kapalı" görünüp yine oynanır:
//   1. `Games.tsx`  → oyun listesinde görünmez
//   2. `Game.tsx`   → adres çubuğuna elle yazılan /oyunlar/<id> geri döner
//   3. `subjects.ts`→ o oyuna yönlendiren KAVRAM KONUSU müfredattan düşer
//      (kavram konuları doğrudan oyuna `Navigate` ediyor — konu açık kalsaydı
//      çocuk dersten girip kapalı oyuna düşerdi)
// Bekçi: `kapaliOyun.test.ts`.

/** Şu an kapalı oyun id'leri. Boş küme = hepsi açık. */
export const KAPALI_OYUNLAR: ReadonlySet<string> = new Set<string>([
  // ElifBa Koşusu (SubwayGame.tsx) — yerine Ray Koşusu (/oyunlar/raylar) geçti (kullanıcı, 13 Aralık 2026:
  // "silme de en azından oyuncunun erişimi kalksın şu anlık"). Geri açmak: bu satırı sil. Bkz. docs/claude/oyunlar/kosu.md.
  "subway",
  // Dinî hassasiyet denetimi (kullanıcı onayı, 13 Aralık 2026): bu üç oyunda harfe zarar veriliyor
  // (harf balonla patlıyor, harfe ateş ediliyor, harf yeniyor). Düzeltilene kadar kapalı; dosyalar duruyor.
  "balloon",    // Balon Patlatma — harfli balon patlar
  "runner",     // Uzay Savaşı    — harfli hedefe ateş edilir
  "snake",      // Yılan Oyunu    — yılan harfi yer
  "terazi",     // Ağır & Hafif   — Tahterevalli
  "semsiye",    // Açık & Kapalı  — Şemsiye
  "saklan",     // Nerede?        — Saklan
  "eslesme",    // Aynı & Farklı  — Ayna İkizler
  "inis",       // Sert & Yumuşak — Yumuşak İniş
  "atesbuz",    // Sıcak & Soğuk  — Ateş mi Buz mu?
  "kalabalik",  // Az & Çok       — Kalabalık
]);

export function oyunKapali(id?: string | null): boolean {
  return !!id && KAPALI_OYUNLAR.has(id);
}

/**
 * Kapalı oyunun eski adresine (/oyunlar/<id>) gelen nereye gitsin. Listede olmayan kapalı oyun /oyunlar'a döner.
 * Yalnız oyun KAPALIYKEN okunur; oyun geri açılınca bu satır kendiliğinden etkisiz kalır.
 */
const KAPALI_OYUN_YERINE: Readonly<Record<string, string>> = {
  subway: "/oyunlar/raylar",
};

export function kapaliOyunYerine(id: string): string {
  return KAPALI_OYUN_YERINE[id] ?? "/oyunlar";
}
