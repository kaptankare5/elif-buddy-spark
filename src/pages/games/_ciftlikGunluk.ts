// 📊 Kelime Çiftliği — OYUN GÜNLÜĞÜ (saf kurallar; React/three yok).
//
// `docs/ciftlik-ana-plan.md` §11.4. Oyunun dengesi botlarla ölçülüyor (`ciftlik.test.ts` → "📊 üç bot"),
// ama botların iş süreleri TAHMİN. Bu günlük GERÇEK oynayışı ölçer: bir oyun günü kaç gerçek saniye
// sürdü, çocuk saat kaçta uyudu, nerede ne kadar durdu, kaç soru gördü. "Sıkıldım, hep uyuyorum"
// diyen oyuncunun günü burada sayıyla görünür ve bot süreleri bundan düzeltilir.
//
// ⚠️ VERİ CİHAZDAN ÇIKMAZ: ayrı bir localStorage anahtarında durur, kayda (`CiftlikDurum`) ve buluta
// GİRMEZ. Deneme menüsünde (veli kapısının arkasında) okunur. Son `GUNLUK_AZAMI` gün tutulur.

export type GunlukYer = "ciftlik" | "ev" | "koy" | "maden" | "orman" | "yayla" | "zindan" | "bulmaca" | "dalis";
export const GUNLUK_YERLER: GunlukYer[] = ["ciftlik", "ev", "koy", "maden", "orman", "yayla", "zindan", "bulmaca", "dalis"];
export const GUNLUK_YER_IKON: Record<GunlukYer, string> = { ciftlik: "🌾", ev: "🏠", koy: "🏘️", maden: "⛏️", orman: "🌲", yayla: "🐑", zindan: "🔦", bulmaca: "🧩", dalis: "🤿" };
/** Kayıt anahtarına eklenir (öğrenciye özel kayıt anahtarıyla birlikte öğrenciye özel olur). */
export const GUNLUK_EK = "-gunluk";
export const GUNLUK_AZAMI = 90;
/** Günün bu oranından önce yatmak "erken uyku" sayılır (0 = 06:00, 1 = 24:00; 0.5 = 15:00). */
export const ERKEN_UYKU = 0.5;

export interface GunKaydi {
  gun: number;
  /** Oynanan gerçek süre (sn): saat akarken geçen süre. */
  sn: number;
  /** Pencere, soru ya da gösteri açıkken geçen süre (sn): saat dururken. */
  durgunSn: number;
  /** Uyunduğu an (0..1). */
  uykuSaat: number;
  /** Saat dolduğu için kendiliğinden mi uyudu? */
  otomatik: boolean;
  /** Nerede kaç saniye (yalnız saat akarken). */
  yer: Partial<Record<GunlukYer, number>>;
  soru: number;
  dogru: number;
  /** Uyurken kalan enerji ve o günün kazancı. */
  enerjiKalan: number;
  kazanc: number;
  /** Gün sonunda madende ulaşılan en derin kat (günler arası fark = o gün inilen kat). */
  enDerin: number;
}

export const gunlukYeni = (gun: number): GunKaydi => ({ gun, sn: 0, durgunSn: 0, uykuSaat: 0, otomatik: false, yer: {}, soru: 0, dogru: 0, enerjiKalan: 0, kazanc: 0, enDerin: 0 });

/** Her karede: `dt` gerçek saniye. Sekme gizliyken çağrılmaz. */
export function gunlukTik(k: GunKaydi, dt: number, yer: GunlukYer, durgun: boolean) {
  if (!(dt > 0)) return;
  if (durgun) { k.durgunSn += dt; return; }
  k.sn += dt;
  k.yer[yer] = (k.yer[yer] ?? 0) + dt;
}
export function gunlukSoru(k: GunKaydi, dogru: boolean) { k.soru++; if (dogru) k.dogru++; }
/** Uyku anında günü kapatır (sayılar yuvarlanır: kayıt küçük kalsın). */
export function gunlukKapat(k: GunKaydi, uykuSaat: number, otomatik: boolean, kazanc: number, enerjiKalan: number, enDerin = 0): GunKaydi {
  const y: GunKaydi["yer"] = {};
  for (const a of GUNLUK_YERLER) if ((k.yer[a] ?? 0) >= 0.5) y[a] = Math.round(k.yer[a]!);
  return { ...k, sn: Math.round(k.sn), durgunSn: Math.round(k.durgunSn), uykuSaat: Math.round(Math.min(1, Math.max(0, uykuSaat)) * 100) / 100, otomatik, kazanc: Math.round(kazanc), enerjiKalan: Math.round(enerjiKalan), enDerin: Math.round(enDerin), yer: y };
}

const sayi = (v: unknown, yedek = 0) => (typeof v === "number" && Number.isFinite(v) ? v : yedek);
/** Bozuk kayıt boş günlüğe düşer (asla istisna atmaz). */
export function gunlukOku(ham: string | null): GunKaydi[] {
  if (!ham) return [];
  try {
    const v = JSON.parse(ham) as unknown;
    if (!Array.isArray(v)) return [];
    return v.filter((x): x is Record<string, unknown> => !!x && typeof x === "object" && typeof (x as { gun?: unknown }).gun === "number").map((x) => {
      const yer: GunKaydi["yer"] = {};
      const hy = (x.yer && typeof x.yer === "object" ? x.yer : {}) as Record<string, unknown>;
      for (const a of GUNLUK_YERLER) if (sayi(hy[a]) > 0) yer[a] = sayi(hy[a]);
      return { gun: sayi(x.gun, 1), sn: sayi(x.sn), durgunSn: sayi(x.durgunSn), uykuSaat: sayi(x.uykuSaat), otomatik: x.otomatik === true, yer, soru: sayi(x.soru), dogru: sayi(x.dogru), enerjiKalan: sayi(x.enerjiKalan), kazanc: sayi(x.kazanc), enDerin: sayi(x.enDerin) };
    }).slice(-GUNLUK_AZAMI);
  } catch {
    return [];
  }
}
export const gunlukEkle = (liste: GunKaydi[], k: GunKaydi): GunKaydi[] => [...liste, k].slice(-GUNLUK_AZAMI);

export interface GunlukOzeti { gunSayisi: number; ortDk: number; erkenUykuOran: number; otomatikOran: number; ortSoru: number; dogruOran: number; yerOran: Partial<Record<GunlukYer, number>> }
/** Son `son` günün özeti (boş listede sıfırlar). */
export function gunlukOzet(liste: GunKaydi[], son = 14): GunlukOzeti {
  const a = liste.slice(-son), n = a.length;
  if (!n) return { gunSayisi: 0, ortDk: 0, erkenUykuOran: 0, otomatikOran: 0, ortSoru: 0, dogruOran: 0, yerOran: {} };
  const top = (f: (k: GunKaydi) => number) => a.reduce((t, k) => t + f(k), 0);
  const sn = top((k) => k.sn), soru = top((k) => k.soru);
  const yerOran: GunlukOzeti["yerOran"] = {};
  for (const y of GUNLUK_YERLER) { const t = top((k) => k.yer[y] ?? 0); if (t > 0 && sn > 0) yerOran[y] = t / sn; }
  return {
    gunSayisi: n, ortDk: sn / n / 60,
    erkenUykuOran: a.filter((k) => !k.otomatik && k.uykuSaat < ERKEN_UYKU).length / n,
    otomatikOran: a.filter((k) => k.otomatik).length / n,
    ortSoru: soru / n, dogruOran: soru ? top((k) => k.dogru) / soru : 0, yerOran,
  };
}
/** 0..1 oyun saatini "15:00" biçiminde yazar (gün 06:00-24:00). */
export const gunlukSaatYazi = (s: number) => { const dk = Math.round((6 + 18 * Math.min(1, Math.max(0, s))) * 60); return `${String(Math.floor(dk / 60)).padStart(2, "0")}:${String(dk % 60).padStart(2, "0")}`; };
