// 🔑 Google girişinden dönünce girişin başlatıldığı sayfaya git (kural `lib/hesap.ts` → `girisDonusYolu`).
// Dönüş sitenin köküne gelir; not yoksa ya da eskiyse hiçbir şey yapmaz.
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { girisDonusYolu } from "@/lib/hesap";

export function GirisDonusu() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const girisli = !!session;
  useEffect(() => {
    if (!girisli) return;
    const yol = girisDonusYolu();
    if (yol && yol !== `${pathname}${search}`) navigate(yol, { replace: true });
    // Yalnız giriş anında bakılır; sayfa değişimi yeniden tetiklemez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [girisli]);
  return null;
}
