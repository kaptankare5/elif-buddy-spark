// 🧑‍🎓 HOCA MODU — oyun kayıtlarının yerel anahtarı öğrenciye göre ayrılır (21 Aralık 2026).
//
// Rekor (`oyunSonucu.ts`), bölüm yıldızı (`bolumYildiz.ts`) ve açılan bölümler (Macera · Parti · Yarış)
// eskiden cihazda TEK anahtardaydı: öğrencinin oyunu velinin kaydına yazılıyor, veli giriş yapınca
// hesaba gidiyordu. Gizlilik metni "öğrencinin verisi hesaba gitmez" diyor (denetim, 21 Aralık 2026).
// Artık öğrenci seçiliyken kayıt `<anahtar>-ogrenci-<id>`e yazılır (çiftlik zaten böyleydi:
// `CiftlikGame.tsx` → `kayitAnahtari`). Hesaba yalnız ana anahtar gider (`bulutKayit.ts`); "Ayrı tut"
// ve silme yalnız ana anahtarı temizler. Öğrencinin kaydı cihazda kalır.
// ⚠️ Bu değişiklikten önce öğrencinin oynadığı rekor/yıldız/bölüm ana anahtarda karışık durur; ayırmak
// mümkün değil (kimin oynadığı yazılmamış). Öğrenci güncellemeden sonra bunları kaybolmuş görmesin diye
// (kullanıcı kararı, 21 Aralık 2026: "kimse geri gitmez"): bir öğrencinin anahtarı İLK kez istendiğinde,
// kendi anahtarı BOŞ olan kayıtlar ana anahtardan o öğrenciye BİR KEZ KOPYALANIR. Kopya taşıma değildir,
// ana anahtar yerinde kalır. Öğrenci başına bir işaret (`KOPYA_ISARETI`); bu sürümden sonra eklenen
// öğrenci kopya almaz (`yeniOgrenciIsaretle`, `students.addStudent`) — velinin ilerlemesiyle başlamasın.
import { getActiveStudentScope } from "@/data/srs";
import { BOLUM_ANAHTARLARI, REKOR_ANAHTARI, YILDIZ_ANAHTARI } from "@/lib/bulutKayit";

/** Öğrenciye kopyalanan ana anahtarlar (çiftlik ve tempo öğrenciye zaten ayrıydı: kopya yok). */
const KOPYALANAN: readonly string[] = [REKOR_ANAHTARI, YILDIZ_ANAHTARI, ...Object.values(BOLUM_ANAHTARLARI)];
export const KOPYA_ISARETI = "elifba-ogrenci-kayit-kopya-v1";

function isaretler(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KOPYA_ISARETI) || "[]") as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch { return []; }
}
function isaretle(id: string) {
  const l = isaretler();
  if (l.includes(id)) return;
  try { localStorage.setItem(KOPYA_ISARETI, JSON.stringify([...l, id])); } catch { /* */ }
}
/** Bu sürümden sonra eklenen öğrenci: velinin kaydı ona kopyalanmasın (sıfırdan başlar). */
export function yeniOgrenciIsaretle(id: string) { isaretle(id); }

function birKezKopyala(id: string) {
  if (typeof localStorage === "undefined" || isaretler().includes(id)) return;
  for (const k of KOPYALANAN) {
    try {
      const hedef = `${k}-ogrenci-${id}`;
      if (localStorage.getItem(hedef) !== null) continue;
      const v = localStorage.getItem(k);
      if (v !== null) localStorage.setItem(hedef, v);
    } catch { /* kota dolu: kopya yarım kalsa da oyun açılsın */ }
  }
  isaretle(id);
}

export function ogrenciAnahtari(temel: string): string {
  const s = getActiveStudentScope();
  if (!s) return temel;
  birKezKopyala(s);
  return `${temel}-ogrenci-${s}`;
}
