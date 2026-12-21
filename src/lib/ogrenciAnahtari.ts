// 🧑‍🎓 HOCA MODU — oyun kayıtlarının yerel anahtarı öğrenciye göre ayrılır (21 Aralık 2026).
//
// Rekor (`oyunSonucu.ts`), bölüm yıldızı (`bolumYildiz.ts`) ve açılan bölümler (Macera · Parti · Yarış)
// eskiden cihazda TEK anahtardaydı: öğrencinin oyunu velinin kaydına yazılıyor, veli giriş yapınca
// hesaba gidiyordu. Gizlilik metni "öğrencinin verisi hesaba gitmez" diyor (denetim, 21 Aralık 2026).
// Artık öğrenci seçiliyken kayıt `<anahtar>-ogrenci-<id>`e yazılır (çiftlik zaten böyleydi:
// `CiftlikGame.tsx` → `kayitAnahtari`). Hesaba yalnız ana anahtar gider (`bulutKayit.ts`); "Ayrı tut"
// ve silme yalnız ana anahtarı temizler. Öğrencinin kaydı cihazda kalır.
// ⚠️ Bu değişiklikten önce öğrencinin oynadığı rekor/yıldız ana anahtarda karışık durur; ayırmak
// mümkün değil (kimin oynadığı yazılmamış), olduğu gibi bırakıldı.
import { getActiveStudentScope } from "@/data/srs";

export function ogrenciAnahtari(temel: string): string {
  const s = getActiveStudentScope();
  return s ? `${temel}-ogrenci-${s}` : temel;
}
