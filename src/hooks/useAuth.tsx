import { createContext, useContext, useEffect, useMemo, useRef, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { setActiveSrsUser } from "@/data/srs";
import { oturumDegisti } from "@/lib/yerelSahip";
import { installNativeAuthListener } from "@/lib/nativeAuth";
import { oturumdanAppleJetonu } from "@/lib/appleJeton";
import { yerelOturumuKapat, type CikisAuth } from "@/lib/cikis";

// 🔑 Elif Ba hesabı (21 Aralık 2026): isteğe bağlı, Google (ayar açıksa Apple da), Endless Mum ile ORTAK hesap.
// Giriş/çıkışta yalnız Elif Ba'nın bulut yedeği çalışır (`bulutIlerleme.ts`); Endless Mum'un
// aboneliği, profili, kozmetiği, istatistiği OKUNMAZ. Cihazdaki verinin sahibi başka hesapsa
// eşitleme başlamadan veliye sorulur (`yerelSahip.ts`, ekran `HesapSahibiSorusu`).

interface AuthCtx {
  user: User | null;
  session: Session | null;
  loading: boolean;
  /** Yalnız BU cihazda çıkar, internet yoksa da (`lib/cikis.ts`). Döner: oturum kapandı mı. */
  signOut: () => Promise<boolean>;
}

const Ctx = createContext<AuthCtx>({ user: null, session: null, loading: true, signOut: async () => false });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const prevUidRef = useRef<string | null>(null);

  useEffect(() => {
    let disposed = false;
    // Uygulama (Android, iOS): giriş dönüşü (`com.elifmim.app://auth/callback`) burada oturuma çevrilir; web'de boş.
    let disposeNativeAuth: (() => void) | undefined;
    void installNativeAuthListener().then((dispose) => {
      if (disposed) dispose();
      else disposeNativeAuth = dispose;
    });
    const apply = (s: Session | null) => {
      const newUid = s?.user?.id ?? null;
      if (newUid !== prevUidRef.current) {
        setActiveSrsUser(newUid);
        oturumDegisti(newUid);
        prevUidRef.current = newUid;
      }
      setSession(s);
      setLoading(false);
    };
    const { data: sub } = supabase.auth.onAuthStateChange((olay, s) => {
      if (disposed) return;
      oturumdanAppleJetonu(olay, s); // yalnız Apple girişinden dönünce bir şey yapar
      apply(s);
    });
    void supabase.auth.getSession()
      .then(({ data }) => { if (!disposed) apply(data.session); })
      .catch(() => { if (!disposed) setLoading(false); });
    return () => {
      disposed = true;
      disposeNativeAuth?.();
      sub.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthCtx>(() => ({
    user: session?.user ?? null,
    session,
    loading,
    // ⚠️ YALNIZ BU CİHAZ: varsayılan kapsam "global" hesabın BÜTÜN oturumlarını kapatır — hesap Endless
    // Mum ile ortak olduğu için Elif Ba'dan çıkmak Endless Mum'daki oturumu da düşürürdü (denetim).
    // İnternet yoksa auth-js hata döndürür ve yerel oturumu silmez: o zaman yalnız bu cihazda kapatılır.
    signOut: async () => {
      const r = await yerelOturumuKapat(supabase.auth as unknown as CikisAuth);
      if (r.hata) console.warn("[Auth] çıkış sunucuya bildirilemedi; oturum bu cihazda kapatıldı", r.hata);
      return r.ok;
    },
  }), [session, loading]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
