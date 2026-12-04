// 🎣 Kelime Çiftliği — BALIK TUTMA MİNİ OYUNU (saf kurallar; React/three yok).
//
// Kullanıcı (31 Ekim 2026): *"Balık oyununu biraz daha şey yap — Stardew
// Valley'deki balık tutma mekaniğini biliyorsun, ona benzer; farklı oltalar,
// oltayı arttırdıkça balığı tutmak kolaylaşır, mesela kapladığı alan artar."*
//
// TÜRÜN ORTAK MEKANİĞİ (Stardew Valley ve ardılları): dikey bir kanalda balık
// inip çıkar; çocuk düğmeyi BASILI TUTUNCA yakalama bölgesi yükselir, bırakınca
// düşer. Balık bölgenin İÇİNDEYKEN dolum çubuğu dolar, dışındayken boşalır;
// dolunca yakalanır. Olta bölgenin BOYUNU belirler (`OLTALAR`, _ciftlikMantik).
//
// ⚠️ 3-11 YAŞ İÇİN YUMUŞATILDI (bekçi BENZETİMLE ölçer, `ciftlik.test.ts`):
//  · Dolum boşalmanın ~2 katı hızlı (balığı kısa süre kaybetmek oyunu bitirmez).
//  · Başlangıç dolumu %30 — ilk saniyede kaybedilmez.
//  · Kaçan balık ceza değil: yem/olta kaybolmaz, "Kaçtı — yine dene".
//  · Sakin balık (zorluk 1) gerçekten sakin: hedef değişimi seyrek, hız düşük.
//  · Zorluk ayarı (Kolay/Orta/Zor) yalnız balığın hızını ölçekler.
// ÖLÇÜLDÜ (çocuk benzeri otomatik oyuncu, 0.33 sn gecikme, %16 göz hatası, Orta):
// sakin balık bambu oltayla %94; balina (zorluk 5) bambu %43 · güçlü %90 · altın %99
// · usta %100. Hiç basmayan ya da hep basan ≤ %24 (bkz. `kenarSabri`).

import { suTuru, type Harita } from "./_ciftlikHarita";
import { ORMAN_KAPISI } from "./_ciftlikOrman";

export interface BalikOyunu {
  /** Balığın kanaldaki yeri (0 dip, 1 tepe). */
  balik: number;
  /** Balığın gitmek istediği yer ve o hedefin süresi. */
  hedef: number;
  hedefKalan: number;
  /** Yakalama bölgesinin ALT kenarı ve hızı. */
  bolge: number;
  bolgeHiz: number;
  /** Dolum 0..1. */
  ilerleme: number;
  sure: number;
  /** Bölgenin kenara yapışık olarak balığı tuttuğu süre (bkz. `BALIK.kenarSabri`). */
  kenarT: number;
  bitti: null | "yakalandi" | "kacti";
}

export interface BalikAyari {
  /** Bölgenin boyu (kanalın oranı) — oltadan. */
  bolgeBoy: number;
  /** Canlının kıpırlığı 1..5. */
  zorluk: number;
  /** Zorluk kademesinin balık hızı çarpanı (kolay 0.8 · orta 1 · zor 1.2). */
  hizCarpani: number;
}

export const BALIK = {
  /** Basılı tutunca bölgeye verilen yukarı ivme / bırakınca yerçekimi (kanal/sn²). */
  itme: 3.6,
  yercekimi: 2.4,
  azamiHiz: 1.35,
  /** Dipte sekme (bölge dibe çarpınca biraz zıplar). */
  sekme: 0.3,
  /** Dolum hızları (birim/sn). */
  dolum: 0.42,
  bosalma: 0.2,
  baslangic: 0.3,
  /** Balığın ilk yeri: kanalın ORTASI (bölge dipte başlar). */
  basYer: 0.42,
  basYerAralik: 0.2,
  /** Balık hız tabanı + zorluk başına artış (kanal/sn). */
  balikHiz: 0.3,
  balikHizArtis: 0.16,
  /**
   * ⚠️ KENARA YAPIŞAN BÖLGEDEN KAÇAR: bölge dipte (hiç basmayan) ya da tavanda
   * (hep basan) durup balığı içinde tutuyorsa balık bu kadar saniye sonra
   * öbür tarafa yüzer. Yoksa en büyük oltayla "hiçbir şey yapmamak" yarı yarıya
   * kazanıyordu (benzetim) — oyun, balığı İZLEMEyi öğretmeliydi.
   */
  kenarSabri: 0.6,
};

export const ZORLUK_HIZ: Record<"kolay" | "orta" | "zor", number> = { kolay: 0.8, orta: 1, zor: 1.2 };

export function balikBaslat(rng: () => number = Math.random): BalikOyunu {
  const b = BALIK.basYer + rng() * BALIK.basYerAralik;
  return { balik: b, hedef: b, hedefKalan: 0, bolge: 0, bolgeHiz: 0, ilerleme: BALIK.baslangic, sure: 0, kenarT: 0, bitti: null };
}

export const balikIcerdeMi = (o: BalikOyunu, bolgeBoy: number) => o.balik >= o.bolge && o.balik <= o.bolge + bolgeBoy;

/** Bir zaman adımı. `basili`: çocuk düğmeye basıyor mu. */
export function balikAdim(o: BalikOyunu, dt: number, basili: boolean, a: BalikAyari, rng: () => number = Math.random) {
  if (o.bitti) return;
  o.sure += dt;
  // Balık: arada bir yeni hedef seçer, ona hız sınırıyla gider. Kıpır balık
  // daha sık ve daha UZAĞA hedef seçer.
  o.hedefKalan -= dt;
  if (o.hedefKalan <= 0) {
    const sicrama = 0.25 + 0.12 * a.zorluk;
    o.hedef = Math.min(0.97, Math.max(0.03, o.balik + (rng() * 2 - 1) * sicrama));
    o.hedefKalan = (1.6 - a.zorluk * 0.22) * (0.6 + rng() * 0.8);
  }
  const hiz = (BALIK.balikHiz + BALIK.balikHizArtis * (a.zorluk - 1)) * a.hizCarpani;
  const fark = o.hedef - o.balik;
  o.balik += Math.sign(fark) * Math.min(Math.abs(fark), hiz * dt);
  // Bölge: basınca yükselir, bırakınca düşer, dipte seker, tepede durur.
  o.bolgeHiz += (basili ? BALIK.itme : -BALIK.yercekimi) * dt;
  o.bolgeHiz = Math.max(-BALIK.azamiHiz, Math.min(BALIK.azamiHiz, o.bolgeHiz));
  o.bolge += o.bolgeHiz * dt;
  const tavan = 1 - a.bolgeBoy;
  if (o.bolge < 0) { o.bolge = 0; o.bolgeHiz = -o.bolgeHiz * BALIK.sekme; if (Math.abs(o.bolgeHiz) < 0.05) o.bolgeHiz = 0; }
  if (o.bolge > tavan) { o.bolge = tavan; o.bolgeHiz = Math.min(0, o.bolgeHiz); }
  // Kenara yapışık bölge balığı tutuyorsa balık öbür tarafa kaçar.
  const icerde = balikIcerdeMi(o, a.bolgeBoy);
  const kenarda = o.bolge <= 0.001 || o.bolge >= tavan - 0.001;
  o.kenarT = icerde && kenarda ? o.kenarT + dt : 0;
  if (o.kenarT > BALIK.kenarSabri) {
    o.kenarT = 0;
    o.hedef = o.bolge <= 0.001
      ? Math.min(0.97, a.bolgeBoy + 0.12 + rng() * 0.25)
      : Math.max(0.03, tavan - 0.12 - rng() * 0.25);
    o.hedefKalan = 1.2;
  }
  // Dolum.
  o.ilerleme += (icerde ? BALIK.dolum : -BALIK.bosalma) * dt;
  if (o.ilerleme >= 1) { o.ilerleme = 1; o.bitti = "yakalandi"; }
  else if (o.ilerleme <= 0) { o.ilerleme = 0; o.bitti = "kacti"; }
}

// 🌉 OLTANIN SUYU (kullanıcı, 24 Kasım 2026, telefon ekran görüntüsü: evin batısındaki orman köprüsünün başında suya
// bakınca balık tutuluyordu, şamandıra köprünün ÜSTÜNE düşüyordu — *"hata bence; sonuçta iskeleye düşüyor"*).
// Kural: köprünün ya da tahtanın altındaki su balık suyu DEĞİLDİR. Köprüye bakan çocuğun düğmesi köprünün kendi işidir
// ("Orman"; Doğu Adası köprüsünde düğme çıkmaz, yürür geçer); köprünün YANINDAN suya bakınca balık tutulur ve şamandıra
// açık suya düşer. Doğu Adası iskelesi kara karesidir (yanlarındaki ve ucundaki su açık su): orada balık ve dalış bugünkü
// gibi.
/** Orman köprüsünün tahtası batıya bu kadar uzanır (sahnedeki çizim `kx - 2.6 … kx + 0.3`, `_ciftlikSahne.ts`). */
export const ORMAN_KOPRU_BOY = 2.6;
/** Orman köprüsünün altındaki kare mi (batı kıyısı, `ORMAN_KAPISI` satırı). */
export const ormanKoprusuKaresiMi = (x: number, z: number) =>
  z === ORMAN_KAPISI.z && x >= Math.floor(ORMAN_KAPISI.x - ORMAN_KOPRU_BOY) && x <= ORMAN_KAPISI.x;
/** Balık tutulan su: `suTuru` (köy köprüsünün kareleri zaten sayılmaz) eksi orman köprüsünün altı. */
export function oltaSuyu(h: Harita, x: number, z: number): "gol" | "deniz" | null {
  if (ormanKoprusuKaresiMi(x, z)) return null;
  return suTuru(h, x, z);
}
/** Şamandıranın biraz açıktaki yeri (bakış yönünde `uzak` kare); orası aynı türden açık su değilse hedef karenin ortası. */
export function samandiraYeri(h: Harita, px: number, pz: number, yon: number, hedef: { x: number; z: number; yer: "gol" | "deniz" }, uzak = 1.7): { x: number; z: number } {
  const bx = px + Math.sin(yon) * uzak, bz = pz + Math.cos(yon) * uzak;
  return oltaSuyu(h, Math.floor(bx), Math.floor(bz)) === hedef.yer ? { x: bx, z: bz } : { x: hedef.x, z: hedef.z };
}
