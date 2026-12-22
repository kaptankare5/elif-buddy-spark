import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Capacitor } from "@capacitor/core";

/**
 * Capacitor (Android) donanım geri tuşunu yönetir.
 * - Ana sayfadaysa uygulamadan çıkar.
 * - Başka bir sayfadaysa (oyun dahil, pencere açık olsa da) geçmişte bir adım geri gider: tarayıcının geri
 *   tuşuyla aynı davranış; oyun sökülürken sonucunu kendisi yazar (`oyunSonucu.ts` → `cikistaYaz`).
 * - Geri gidilecek geçmiş yoksa ana sayfaya götürür.
 *
 * Dinleyici BİR KEZ kurulur: her sayfa değişiminde söküp takmak arada geri tuşunu Capacitor'un varsayılanına
 * bırakıyordu. Web'de hiçbir şey yapmaz.
 */
export const CapacitorBackHandler = () => {
  const navigate = useNavigate();
  const gitRef = useRef(navigate);
  useEffect(() => { gitRef.current = navigate; }, [navigate]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let sokuldu = false;
    let sok: (() => void) | undefined;

    void (async () => {
      const { App } = await import("@capacitor/app");
      if (sokuldu) return;
      const tutamac = await App.addListener("backButton", ({ canGoBack }) => {
        const yol = window.location.pathname;
        if (yol === "/" || yol === "") { void App.exitApp(); return; }
        if (canGoBack) gitRef.current(-1);
        else gitRef.current("/", { replace: true });
      });
      sok = () => { void tutamac.remove(); };
      if (sokuldu) sok(); // kurulurken söküldü
    })().catch((e) => console.warn("[Geri tuşu] dinleyici kurulamadı", e));

    return () => { sokuldu = true; sok?.(); };
  }, []);

  return null;
};

export default CapacitorBackHandler;
