import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Capacitor — mağaza uygulamaları (Aralık 2026: önce iOS).
 *
 * ⚠️ `appId` App Store'daki Bundle ID'dir; uygulama mağazaya bir kez çıktıktan
 * sonra DEĞİŞTİRİLEMEZ. Apple Developer hesabında aynı kimlikle bir App ID
 * açılmalı.
 * ⚠️ `webDir` = `vite build` çıktısı. Akış: `npm run build` → `npx cap sync ios`.
 */
const config: CapacitorConfig = {
  appId: "com.elifmim.app",
  appName: "ElifMim",
  webDir: "dist",
  ios: {
    // Çentik/ada altında içerik kalmasın; CSS'teki safe-area boşlukları çalışır.
    contentInset: "never",
  },
};

export default config;
