// 🍎 PLATFORM KURALLARI — iOS (App Store) ile Android/web'in ayrıldığı TEK yer (Endless Mum `platformMagaza.ts` kalıbı).
// Elif Ba'da ödeme yok; burada yalnız giriş ayarı ve platform adı durur. Kullanıcının adımları: `docs/apple-yayin.md`.
//
// Apple İnceleme Kuralı 4.8: uygulama Google girişi sunuyorsa Apple ile giriş de sunulur. Apple sağlayıcısı Supabase'de
// açılana kadar düğme GÖRÜNMEZ: ayar `VITE_APPLE_GIRIS` (boş = kapalı, "ios" = yalnız iOS uygulaması, "hepsi" = her yer).
// Ayar boşken web ve Android'de hiçbir şey değişmez (bekçi `appleIos.test.tsx`).
import { Capacitor } from "@capacitor/core";

export type Platform = "ios" | "android" | "web";

export function platform(): Platform {
  const p = Capacitor.getPlatform();
  return p === "ios" || p === "android" ? p : "web";
}

/** Apple ile giriş düğmesi bu platformda görünür mü? Bilinmeyen değer = kapalı. */
export function appleGirisAcik(o: { ayar?: string; platform?: Platform } = {}): boolean {
  const ayar = String(o.ayar ?? import.meta.env.VITE_APPLE_GIRIS ?? "").trim().toLowerCase();
  if (ayar === "hepsi") return true;
  if (ayar === "ios") return (o.platform ?? platform()) === "ios";
  return false;
}
