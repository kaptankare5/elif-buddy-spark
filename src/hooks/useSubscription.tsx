// ⚠️ ELİF BA ÜCRETSİZDİR (kullanıcı kararı: para kazanma yok, hasSuperMode=true sabit).
//
// Endless Mum'dan kalma abonelik katmanı (RevenueCat, `subscriptions` ve `user_roles` tabloları,
// `/abonelik` ödeme sayfası) 21 Aralık 2026'da KALDIRILDI: veritabanı Endless Mum ile ortak olduğu için
// giriş açılınca Endless Mum'un aboneliği ve yönetici rolü Elif Ba'da görünürdü (kullanıcı: "Elifba
// oyununda Endless Mom'daki elbiseler giyilmesin"). Kanca, çağıranlar değişmesin diye aynı şekli verir;
// hiçbir yere istek atmaz. Bölüm kilidi zaten yok (`oyunKilidi.ts` → `UCRETSIZ_BOLUM` boş).

// Geriye dönük uyumluluk için tier alanı kalıyor.
export type PlanTier = "free" | "pro";

interface SubscriptionState {
  isPremium: boolean;
  isAdmin: boolean;
  hasSuperMode: boolean;
  tier: PlanTier;
  loading: boolean;
  refresh: () => Promise<void>;
}

const SABIT: SubscriptionState = Object.freeze({
  isPremium: false,
  isAdmin: false,
  hasSuperMode: true, // Süper Öğrenme ücretsiz — para kazanma planı yok
  tier: "free" as PlanTier,
  loading: false,
  refresh: async () => {},
});

export const useSubscription = (): SubscriptionState => SABIT;
