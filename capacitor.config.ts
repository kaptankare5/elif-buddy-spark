import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Capacitor yapılandırması (Endless Mum kalıbı). Elif Ba Google Play'e bu paketle çıkacak.
 *
 * ⚠️ `webDir` vite'ın çıktısıdır: önce derle, sonra `cap sync`. `npm run cap:android` ikisini sırayla yapar.
 * ⚠️ `androidScheme: "https"`: Supabase oturumu WebView'da tarayıcıyla aynı kurallara uysun.
 */
const config: CapacitorConfig = {
  appId: "com.elifmim.app",
  appName: "Elif Ba",
  webDir: "dist",
  android: {
    adjustMarginsForEdgeToEdge: "auto",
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
