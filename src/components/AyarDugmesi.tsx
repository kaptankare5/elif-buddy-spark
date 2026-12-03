// AYAR PANELİ DÜĞMESİ — Elif Ba'da yok.
//
// Endless Mum'da yöneticinin oyun ayarlarını (hız, boyut…) canlı değiştirip
// buluta öneri olarak kaydettiği bir geliştirici aracıydı. Bulut tarafı
// Elif Ba'da olmadığı için düğme hiç çizilmez; oyunlar aynı imzayla çağırır.
import type { CSSProperties } from "react";

export function AyarDugmesi(_props: {
  oyun: string; konum?: string; yer?: () => CSSProperties | null;
}) {
  return null;
}
