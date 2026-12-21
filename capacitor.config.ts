import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Capacitor yapılandırması (Endless Mum kalıbı). Elif Ba Google Play'e ve App Store'a bu paketle çıkacak.
 *
 * ⚠️ `webDir` vite'ın çıktısıdır: önce derle, sonra `cap sync`. `npm run cap:android` / `cap:ios` ikisini sırayla yapar.
 * ⚠️ `androidScheme: "https"`: Supabase oturumu WebView'da tarayıcıyla aynı kurallara uysun.
 */
const config: CapacitorConfig = {
  appId: "com.elifmim.app",
  appName: "Elif Ba",
  webDir: "dist",
  android: {
    adjustMarginsForEdgeToEdge: "auto",
  },
  // iOS (App Store; derleme Codemagic'te, adımlar docs/apple-yayin.md). Girişin dönüşü `com.elifmim.app://auth/callback`
  // şemasıyla gelir (Info.plist → CFBundleURLTypes).
  ios: {
    // WebView ekranın tamamını kaplar; çentik payını CSS `env(safe-area-inset-*)` verir (index.html viewport-fit=cover).
    contentInset: "never",
    // Bağlantıya uzun basınca açılan önizleme çocuk uygulamasında kapalı.
    allowsLinkPreview: false,
  },
  server: {
    androidScheme: "https",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      showSpinner: false,
    },
  },
};

export default config;
