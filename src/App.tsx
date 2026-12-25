import { Suspense, useEffect, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { lazyYukle } from "@/lib/lazyYukle";
import { testToolsEnabled } from "@/lib/testUnlock";
import Index from "./pages/Index.tsx";
const Topic = lazyYukle(() => import("./pages/Topic.tsx"));
const Flashcard = lazyYukle(() => import("./pages/Flashcard.tsx"));
const Games = lazyYukle(() => import("./pages/Games.tsx"));
const Game = lazyYukle(() => import("./pages/Game.tsx"));
const SurvivalAcademy = lazyYukle(() => import("./pages/SurvivalAcademy.tsx"));
const SwordRails = lazyYukle(() => import("./pages/SwordRails.tsx"));
const Macera = lazyYukle(() => import("./pages/Macera.tsx"));
const Ralli = lazyYukle(() => import("./pages/Ralli.tsx"));
const Dolap = lazyYukle(() => import("./pages/Dolap.tsx"));
const Progress = lazyYukle(() => import("./pages/Progress.tsx"));
const Settings = lazyYukle(() => import("./pages/Settings.tsx"));
const Olcum = lazyYukle(() => import("./pages/Olcum.tsx"));
const Deney = lazyYukle(() => import("./pages/Deney.tsx"));
const Ezber = lazyYukle(() => import("./pages/Ezber.tsx"));
const EzberCalis = lazyYukle(() => import("./pages/EzberCalis.tsx"));
const Bahce = lazyYukle(() => import("./pages/Bahce.tsx"));
const Koleksiyon = lazyYukle(() => import("./pages/Koleksiyon.tsx"));
const YazilisHafiza = lazyYukle(() => import("./pages/YazilisHafiza.tsx"));
const Prova = lazyYukle(() => import("./pages/Prova.tsx"));
const Veli = lazyYukle(() => import("./pages/Veli.tsx"));
const Auth = lazyYukle(() => import("./pages/Auth.tsx"));
const PrivacyPolicy = lazyYukle(() => import("./pages/PrivacyPolicy.tsx"));
const NotFound = lazyYukle(() => import("./pages/NotFound.tsx"));
import { AuthProvider } from "@/hooks/useAuth";
import { BottomNav } from "@/components/BottomNav";
import { DebugHud } from "@/components/DebugHud";
import { RemedyOverlay } from "@/components/mnemonics/RemedyOverlay";
import { SkipOffer } from "@/components/SkipOffer";
import { HesapSahibiSorusu } from "@/components/HesapSahibiSorusu";
import { YedekKarti } from "@/components/YedekKarti";
import { GirisDonusu } from "@/components/GirisDonusu";
import { CapacitorBackHandler } from "@/components/CapacitorBackHandler";

import { SayfaYukleniyor } from "@/components/SayfaYukleniyor";
import { HataSiniri } from "@/components/HataSiniri";

import { installAudioUnlock } from "@/lib/audio";

const queryClient = new QueryClient();

// Hata sınırı adres değişince sıfırlanır; alt menü (BottomNav) sınırın DIŞINDA kalır.
function RotaHataSiniri({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <HataSiniri sifirlaAnahtari={pathname}>{children}</HataSiniri>;
}

const AppShell = () => {
  useEffect(() => {
    installAudioUnlock();
  }, []);

  return (
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <CapacitorBackHandler />
            <RotaHataSiniri>
            <Suspense fallback={<SayfaYukleniyor />}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/giris" element={<Auth />} />
              <Route path="/konu/:subjectId/:topicId" element={<Topic />} />
              <Route path="/konu/:subjectId/:topicId/flashcard" element={<Flashcard />} />
              <Route path="/oyunlar" element={<Games />} />
              {/* Survival Academy'nin SAKİN sürümü (dövüşsüz hazır paket): public/games/survival-academy. */}
              <Route path="/oyunlar/survival" element={<SurvivalAcademy />} />
              {/* Ray Koşusu: ayrı depoda (kosu-oyunu) derlenen koşu oyunu, public/games/sword-rails. :gameId'den ÖNCE. */}
              <Route path="/oyunlar/raylar" element={<SwordRails />} />
              {/* Küp Macerası: ayrı depoda derlenen 2B platform oyunu, public/games/macera. Eski platform (Elif Ba Macerası) yerinde. :gameId'den ÖNCE. */}
              <Route path="/oyunlar/macera" element={<Macera />} />
              {/* Rüzgâr Rallisi: ayrı depoda derlenen 3B araba yarışı, public/games/ralli. Eski kart (Elifbâ Yarışı) yerinde. :gameId'den ÖNCE. */}
              <Route path="/oyunlar/ralli" element={<Ralli />} />
              {/* Dolap: Parti karakterinin kıyafeti (öğrendikçe açılır). :gameId'den ÖNCE. */}
              <Route path="/oyunlar/dolap" element={<Dolap />} />
              <Route path="/oyunlar/:gameId" element={<Game />} />
              <Route path="/ezber" element={<Ezber />} />
              <Route path="/ezber/:suraId" element={<EzberCalis />} />
              <Route path="/bahce" element={<Bahce />} />
              <Route path="/koleksiyon" element={<Koleksiyon />} />
              <Route path="/yazilis-hafiza" element={<YazilisHafiza />} />
              <Route path="/prova" element={<Prova />} />
              <Route path="/prova/:suraId" element={<Prova />} />
              <Route path="/veli" element={<Veli />} />
              <Route path="/ilerleme" element={<Progress />} />
              <Route path="/ayarlar" element={<Settings />} />
              <Route path="/olcum" element={<Olcum />} />
              {/* Araştırma aracı: oyuncuya kapalı, yalnız geliştirme ve iç denemede açılır. */}
              <Route path="/deney" element={testToolsEnabled() ? <Deney /> : <Navigate to="/" replace />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/gizlilik" element={<PrivacyPolicy />} />
              {/* Kalkan sayfalar (21 Aralık 2026: abonelik, yönetici, şifre sıfırlama). Eski bağlantılar
                  ve oyunlardaki `/abonelik?oyun=…` (Elif Ba'da ücretli bölüm yok, açılmaz) boş sayfaya düşmesin. */}
              <Route path="/abonelik" element={<Navigate to="/" replace />} />
              <Route path="/admin" element={<Navigate to="/" replace />} />
              <Route path="/sifre-sifirla" element={<Navigate to="/ayarlar" replace />} />

              <Route path="*" element={<NotFound />} />
            </Routes>
            </Suspense>
            </RotaHataSiniri>
            <BottomNav />
            <DebugHud />
            <RemedyOverlay />
            <SkipOffer />
            {/* ☁️ Hesap: paylaşılan cihaz sorusu ve yedek kartı (oyun ortasında çıkmazlar). */}
            <HesapSahibiSorusu />
            <YedekKarti />
            <GirisDonusu />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AppShell />
  </QueryClientProvider>
);

export default App;
