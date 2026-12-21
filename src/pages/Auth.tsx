import { Navigate } from "react-router-dom";

// Elif Ba'da ayrı giriş sayfası yok (21 Aralık 2026): hesap isteğe bağlı, yalnız Google ile ve
// Ayarlar → "Hesap ve yedek" kartından (veli kapısının arkasında) açılır. E-posta/şifre kaydı yok.
// Eski `/giris` bağlantıları o karta gider.
export default function Auth() {
  return <Navigate to="/ayarlar" replace />;
}
