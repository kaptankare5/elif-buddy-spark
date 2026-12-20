import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Maximize2, Minimize2 } from "lucide-react";
import { iphoneMu, tamEkranAc, tamEkranda, tamEkranGosterilir, tamEkranKapat, TAM_EKRAN_OLAYI } from "@/lib/tamEkran";
import { getGameLang } from "@/pages/games/_shared";

/**
 * ⛶ TAM EKRAN DÜĞMESİ — tam ekran olmadan sığmayan oyunlar için (kullanıcı, 20 Aralık 2026: "bazı oyunlar
 * tam ekran olmadan düzgün olmuyor, gerekli oyunlara tam ekran simgesi ekle; iOS'ta kontrol eden telefonum yok").
 *
 * Nerede ne yapar:
 *  · Android uygulaması (Capacitor): durum ve gezinme çubuğunu gizler/gösterir (yerel `TamEkran` eklentisi).
 *  · Telefon/bilgisayar tarayıcısı, iPad Safari: Fullscreen API — adres çubuğu ve sekmeler kalkar.
 *  · iPhone Safari: Apple öğeleri tam ekran YAPTIRMIYOR (yalnız video). Düğme yine görünür; basınca
 *    "Ana Ekrana Ekle" yolunu anlatan küçük kart açılır. Oradan açılan site adres çubuksuz çalışır.
 *  · Ana ekrandan açılmış site ve iOS uygulaması: zaten tam ekran → düğme HİÇ çizilmez.
 *
 * Görünümü (renk, boyut) çağıran verir: her oyunun kendi düğme dili var.
 */
export function TamEkranDugmesi({ className, ikonSinifi = "h-5 w-5", stil }: {
  className: string;
  ikonSinifi?: string;
  /** Yer (örn. çentik payı `env(safe-area-inset-*)`), sınıfla verilemeyen. */
  stil?: CSSProperties;
}) {
  const [acik, setAcik] = useState(() => tamEkranda());
  const [ipucu, setIpucu] = useState(false);
  const [gorunur] = useState(() => tamEkranGosterilir());
  const en = getGameLang() === "en";

  useEffect(() => {
    const esitle = () => setAcik(tamEkranda());
    document.addEventListener("fullscreenchange", esitle);
    document.addEventListener("webkitfullscreenchange", esitle);
    window.addEventListener(TAM_EKRAN_OLAYI, esitle);
    return () => {
      document.removeEventListener("fullscreenchange", esitle);
      document.removeEventListener("webkitfullscreenchange", esitle);
      window.removeEventListener(TAM_EKRAN_OLAYI, esitle);
    };
  }, []);

  if (!gorunur) return null;

  const degistir = async () => {
    if (acik) { await tamEkranKapat(); setAcik(false); return; }
    // Belgenin KÖKÜ tam ekran yapılır, oyun kutusu değil: kök dışına açılan pencereler (ayar paneli, uyarılar)
    // tam ekranda da görünsün.
    const oldu = await tamEkranAc(document.documentElement);
    setAcik(oldu && tamEkranda());
    if (iphoneMu() && !tamEkranda()) setIpucu(true);
  };

  const ad = acik ? (en ? "Exit full screen" : "Tam ekrandan çık") : (en ? "Full screen" : "Tam ekran");
  return (
    <>
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}   // oyun kabuğunun parmak olayı (pedal, zıplama) sayılmasın
        onClick={(e) => { e.stopPropagation(); void degistir(); }}
        aria-label={ad}
        title={ad}
        data-test="tam-ekran"
        data-tam-ekran={acik ? "1" : "0"}
        className={className}
        style={stil}
      >
        {acik ? <Minimize2 className={ikonSinifi} aria-hidden="true" /> : <Maximize2 className={ikonSinifi} aria-hidden="true" />}
      </button>
      {ipucu && createPortal(<IphoneIpucu en={en} kapat={() => setIpucu(false)} />, document.body)}
    </>
  );
}

function IphoneIpucu({ en, kapat }: { en: boolean; kapat: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={en ? "Full screen on iPhone" : "iPhone'da tam ekran"}
      data-test="iphone-tam-ekran-ipucu"
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/55 p-4"
      // Pencere portalda ama React olayları yine oyun kabuğuna kabarcıklanır (pedal, yön); hiçbiri geçmesin.
      onPointerDown={(e) => e.stopPropagation()}
      onPointerMove={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      onPointerCancel={(e) => e.stopPropagation()}
      onClick={kapat}
    >
      <div className="w-full max-w-sm rounded-3xl bg-card p-5 text-foreground shadow-card" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-extrabold">{en ? "Full screen on iPhone" : "iPhone'da tam ekran"}</h2>
        <p className="mt-2 text-sm font-semibold text-muted-foreground">
          {en
            ? "On iPhone, browsers can't make games full screen. Add the site to your Home Screen once and open it from there: no address bar."
            : "iPhone'da tarayıcılar oyunları tam ekran yapamıyor. Siteyi bir kez ana ekrana ekleyip oradan açın: adres çubuğu çıkmaz."}
        </p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm font-bold">
          <li>{en ? "Tap Share (the square with an arrow). In WhatsApp or Instagram, open the page in Safari first." : "Paylaş'a (oklu kare) dokunun. WhatsApp ya da Instagram içindeyseniz önce sayfayı Safari'de açın."}</li>
          <li>{en ? "Choose \"Add to Home Screen\"." : "\"Ana Ekrana Ekle\"yi seçin."}</li>
          <li>{en ? "Open the game from the new icon." : "Oyunu yeni simgeden açın."}</li>
        </ol>
        <button
          type="button"
          onClick={kapat}
          className="tus tus-zumrut mt-4 h-11 w-full rounded-2xl text-base font-extrabold"
        >
          {en ? "OK" : "Tamam"}
        </button>
      </div>
    </div>
  );
}
