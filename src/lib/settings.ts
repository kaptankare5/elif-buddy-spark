// Kullanıcı ayarları — ses efektleri, sade Flashcard, maskot.
// ⚠️ Titreşim BURADA DEĞİL (`lib/titresim.ts`). Bir dönem burada da bir
// `vibrate` alanı vardı ve Ayarlar'da ikinci bir "Titreşim" anahtarı onu
// yazıyordu — alanı hiçbir kod okumuyordu. Buraya eklenen her alanı bir yer
// OKUMALI; bekçisi `ayarlarOkunuyor.test.ts`.
import { useEffect, useState } from "react";

export interface AppSettings {
  sound: boolean;     // doğru/yanlış kısa ses efektleri
  /**
   * FLASHCARD'DA SADE ÇALIŞMA (varsayılan kapalı).
   *
   * Normal Flashcard motive edicidir: seviye rozeti + yıldızlar, oturum
   * sayacı ve SRS'in seçtiği sıra (zorlanınca kurtarma kartı, karışan
   * partner, araya serpiştirilmiş eski konu, 20 kartta bir denetim).
   * Sade modda bunların hepsi kapanır: deste BAŞTAN SONA, sırayla ve
   * eksiksiz dönülür. "Bugün şu konuyu bir baştan geçelim" çalışması için.
   * ⚠️ Cevaplar YİNE SRS'e yazılır — motivasyon ögesi kaldırıldı, öğrenme
   * kaydı değil.
   */
  flashcardSade: boolean;
  /**
   * MASKOTUN CİNSİYETİ — "Mimi" (kız kedi) / "Pamuk" (erkek kedi).
   *
   * ⚠️ KULLANICI TESPİTİ VE GEREKÇESİ: "kedi iyi de cinsiyeti kadın gibi;
   * bir de erkek kedi olsun, cinsiyeti seçebilsin — bu sayede çocuğun
   * cinsiyetini de öğrenmiş oluruz." Yani bu alan iki iş birden yapıyor:
   * (1) çocuk kendine benzeyen bir maskot seçiyor (3-8 yaşta özdeşleşme
   * bağlılığı belirgin biçimde artırıyor), (2) uygulama çocuk hakkında tek
   * bir demografik bilgiyi VELİNİN ELİYLE öğreniyor.
   *
   * ⚠️ VARSAYILAN "SEÇİLMEDİ": öntanımlı bir cinsiyet koymak hem çocuğa
   * "asıl olan bu" der hem ölçümü bozar (seçmeyen herkes o kutuya yazılırdı).
   * Seçilmediğinde nötr palet kullanılır.
   */
  maskot: "kiz" | "erkek" | "yok";
  /**
   * Maskot seçimi BİR KEZ soruldu mu?
   *
   * ⚠️ `maskot === "yok"` tek başına yetmiyor: veli "şimdi değil" derse de
   * "yok" kalıyor ve soru her açılışta tekrar çıkardı. Ayrı bayrak, soruyu
   * bir defaya indiriyor; veli sonradan Ayarlar'dan seçebiliyor.
   */
  maskotSoruldu: boolean;
}

const KEY = "elifba-settings-v1";
const EVENT = "elifba-settings-updated";

const DEFAULTS: AppSettings = { sound: true, flashcardSade: false, maskot: "yok", maskotSoruldu: false };

export function getSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return DEFAULTS;
  }
}

export function setSettings(patch: Partial<AppSettings>) {
  const next = { ...getSettings(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT));
}

export function useSettings(): [AppSettings, (p: Partial<AppSettings>) => void] {
  const [s, setS] = useState<AppSettings>(() => getSettings());
  useEffect(() => {
    const h = () => setS(getSettings());
    window.addEventListener(EVENT, h);
    window.addEventListener("storage", h);
    return () => {
      window.removeEventListener(EVENT, h);
      window.removeEventListener("storage", h);
    };
  }, []);
  return [s, setSettings];
}
