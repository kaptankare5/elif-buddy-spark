// RAY KOŞUSU (`/oyunlar/raylar`) soru ayarları: genel gömülü köprü (`_gomuluSoru.ts`) + bu oyunun kararları.
// Oyun ayrı depoda derlenir (`kosu-oyunu`, `npm run build:gomulu`) ve `public/games/sword-rails/` altına kopyalanır (klasör adı eski
// çalışma adından; görünen ad "Ray Koşusu"). Endless Mum'da da aynı paket var; Elif Ba onu `?hassas=1` ile açar (SwordRails.tsx).
//
//  · Üç şerit = TAM üç şık (`tamSik`); tamamlama Elif Ba'nın çeldirici kurallarıyla (`sikTamamla`).
//  · Havuz Elif Ba'nın kendi oyun havuzu (`gamePool`: açık, sesi olan öğeler; normal modda yalnız görülmüşler). Endless Mum'daki
//    "başta resimli kartlar" daraltması burada YOK (bütün kartlar harf/hece).
import { gomuluSoruYoneticisi } from "./_gomuluSoru";

export const RAYLAR_ONEK = "raylar";
/** İlerleme kaydındaki oyun kimliği. */
export const RAYLAR_OYUN_KIMLIGI = "raylar";

export function raylarSoruYoneticisi(gonder: (veri: Record<string, unknown>) => void) {
  return gomuluSoruYoneticisi({ onek: RAYLAR_ONEK, gameId: RAYLAR_OYUN_KIMLIGI, gonder, tamSik: true });
}
