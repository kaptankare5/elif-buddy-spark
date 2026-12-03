// Günlük çalışma serisi (streak) — alışkanlık döngüsü mekaniği.
// Davranış bilimi: görünür, kırılabilir bir seri (🔥) günlük geri dönüşü
// güçlendirir (Duolingo etkisi; hedef gradyanı + kayıptan kaçınma).
// Çocuk dostu kural: seri yalnızca İLERİ gider ya da sıfırlanır; ceza,
// bildirim baskısı veya "seri donduruma satışı" yok.
const KEY = "elifba-streak-v1";
const EVENT = "elifba-streak-updated";

export interface StreakState {
  last: string;   // son aktif gün (YYYY-M-D, yerel saat)
  count: number;  // ardışık gün sayısı
  best: number;   // en iyi seri
}

function dayStr(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function loadState(): StreakState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as StreakState;
      if (typeof p.count === "number" && typeof p.last === "string") {
        return { last: p.last, count: p.count, best: p.best || p.count };
      }
    }
  } catch { /* ignore */ }
  return { last: "", count: 0, best: 0 };
}

function saveState(s: StreakState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    window.dispatchEvent(new Event(EVENT));
  } catch { /* ignore */ }
}

// Her cevapta çağrılır (srs.ts). Aynı gün içinde no-op — ucuz.
//
// AFFEDİCİ SERİ (1 gün otomatik af): çocuk dostu — bir gün kaçırmak seriyi
// SIFIRLAMAZ, sadece o tur büyümez (korunur). İki+ gün kaçırınca sıfırlanır.
// Böylece en büyük churn sebebi (tek gün kaçırıp "her şeyi kaybettim" hissi)
// yok olur. Etik: donduruma "satış" yok; af sessiz ve otomatik. Günlük gelen
// çocuk büyür; bir gün kaçıran korur ama büyümez — düzenliliği ödüllendirir.
export function recordStreakActivity() {
  if (typeof window === "undefined") return;
  const s = loadState();
  const today = dayStr(new Date());
  if (s.last === today) return;
  const yesterday = dayStr(new Date(Date.now() - 86_400_000));
  const twoAgo = dayStr(new Date(Date.now() - 2 * 86_400_000));
  let count: number;
  if (s.last === yesterday) count = s.count + 1;              // günlük → büyü
  else if (s.last === twoAgo && s.count > 0) count = s.count; // 1 gün af → korunur
  else count = 1;                                             // 2+ gün → sıfırla
  // Seri ekranı için: bugünün günü + sayının bugünden ÖNCEKİ değeri (sayaç
  // ekranda oradan yukarı sayar). Sıfırlandıysa önceki 0 — "3 → 1" diye
  // GERİ sayan bir sayaç göstermek ceza gibi durur, yeni seri 0'dan başlar.
  const g = gunOku();
  gunYaz({
    ...g,
    // Önceki aktif gün (`s.last`) GERÇEK kayıttır — eklenince bu sürümden önce
    // başlamış bir serinin dünkü günü de haftada işaretli görünür.
    gunler: [...g.gunler.filter((d) => d !== today && d !== s.last), ...(s.last ? [s.last] : []), today].slice(-14),
    onceki: count === 1 ? 0 : count === s.count ? count : count - 1,
  });
  saveState({ last: today, count, best: Math.max(s.best, count) });
}

// Görüntüleme: son 2 gün içinde aktifse seri yaşıyor (1 gün af penceresi).
export function getStreak(): { count: number; best: number; activeToday: boolean } {
  if (typeof window === "undefined") return { count: 0, best: 0, activeToday: false };
  const s = loadState();
  const today = dayStr(new Date());
  const yesterday = dayStr(new Date(Date.now() - 86_400_000));
  const twoAgo = dayStr(new Date(Date.now() - 2 * 86_400_000));
  if (s.last === today) return { count: s.count, best: s.best, activeToday: true };
  if (s.last === yesterday || s.last === twoAgo) return { count: s.count, best: s.best, activeToday: false };
  return { count: 0, best: s.best, activeToday: false };
}

export const STREAK_EVENT = EVENT;

// ---- SERİ EKRANI (tur bitince, günde bir kez) ----
// ⚠️ AYRI ANAHTAR: `elifba-streak-v1`in biçimi DEĞİŞMEDİ — cihazdaki seriler
// aynen okunur. Bu kayıt yalnız ekranın ihtiyacı: hangi günler aktifti, sayı
// nereden yukarı sayacak, ekran bugün gösterildi mi.
// ⚠️ GEÇMİŞ UYDURULMAZ: bu sürümden önceki günler kayıtlı değil, haftada
// yalnız bugünden sonra gelinen günler işaretlenir. "count = 5 ise önceki 4
// gün aktifti" demek 1 günlük af yüzünden YANLIŞ olabilir (arada boş gün var).
const GUN_KEY = "elifba-streak-gunler-v1";

interface GunKaydi { gunler: string[]; onceki: number; gosterildi: string }

function gunOku(): GunKaydi {
  try {
    const raw = localStorage.getItem(GUN_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<GunKaydi>;
      return {
        gunler: Array.isArray(p.gunler) ? p.gunler.filter((x) => typeof x === "string") : [],
        onceki: typeof p.onceki === "number" ? p.onceki : 0,
        gosterildi: typeof p.gosterildi === "string" ? p.gosterildi : "",
      };
    }
  } catch { /* ignore */ }
  return { gunler: [], onceki: 0, gosterildi: "" };
}

function gunYaz(g: GunKaydi) {
  try { localStorage.setItem(GUN_KEY, JSON.stringify(g)); } catch { /* ignore */ }
}

/** Bugün çalışıldı ve seri ekranı bugün henüz gösterilmedi mi? */
export function seriEkraniBekliyor(): boolean {
  if (typeof window === "undefined") return false;
  if (!getStreak().activeToday) return false;
  return gunOku().gosterildi !== dayStr(new Date());
}

export function seriEkraniGosterildi() {
  gunYaz({ ...gunOku(), gosterildi: dayStr(new Date()) });
}

/** Sayacın ekranda yukarı sayacağı başlangıç (bugünden önceki seri). */
export function seriOnceki(): number {
  return gunOku().onceki;
}

/**
 * Dönüm noktası günleri — BÜYÜK kutlama (konfeti) yalnız bunlarda. Her gün
 * konfeti, konfetiyi değersizleştirir (kutlamayı ölçekle).
 */
export const SERI_DONUM = [3, 7, 14, 30, 50, 100, 200, 365];

export interface HaftaGunu { ad: string; aktif: boolean; bugun: boolean; gelecek: boolean }

const GUN_ADLARI = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

/** Bu haftanın yedi günü, pazartesiden başlayarak. */
export function haftaGunleri(simdi = new Date()): HaftaGunu[] {
  const g = gunOku();
  const bugunIdx = (simdi.getDay() + 6) % 7;
  const bugunAktif = getStreak().activeToday;
  return GUN_ADLARI.map((ad, i) => {
    const gun = dayStr(new Date(simdi.getTime() - (bugunIdx - i) * 86_400_000));
    const bugun = i === bugunIdx;
    return {
      ad,
      bugun,
      gelecek: i > bugunIdx,
      aktif: (bugun && bugunAktif) || (i < bugunIdx && g.gunler.includes(gun)),
    };
  });
}
