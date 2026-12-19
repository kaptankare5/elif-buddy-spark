// KÜP MACERASI (`/oyunlar/macera`) soru ayarları: genel gömülü köprü (`_gomuluSoru.ts`) + bu oyunun kararları.
// Oyun ayrı depoda derlenir ve `public/games/macera/` altına konur; Elif Ba onu `?gomulu=1&hassas=1` ile açar (Macera.tsx).
// (`_macera*.ts` öbür dosyaları eski Elif Ba Macerası'nındır, `PlatformGame.tsx`; bununla ilgisi yok.)
//
//  · Şık sayısı oyunun istediği kadar (2..4); `tamSik` YOK (oyun az şık da çizebilir).
//  · Şık görseli köprünün öntanımlısı: Elif Ba'nın `kartResmi` glifi.
//  · Havuz Elif Ba'nın kendi oyun havuzu (`gamePool`); Ray Koşusu gibi ek daraltma yok.
import type { ContentItem } from "@/data/types";
import { gomuluSoruYoneticisi } from "./_gomuluSoru";

export const MACERA_ONEK = "macera";
/** İlerleme kaydındaki oyun kimliği. */
export const MACERA_OYUN_KIMLIGI = "macera";

export function maceraSoruYoneticisi(
  gonder: (veri: Record<string, unknown>) => void,
  cevaplandi?: (hedef: ContentItem, dogru: boolean) => void,
) {
  return gomuluSoruYoneticisi({ onek: MACERA_ONEK, gameId: MACERA_OYUN_KIMLIGI, gonder, cevaplandi });
}
