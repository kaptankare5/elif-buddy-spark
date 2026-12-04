/**
 * OKUNUR METİN — Elif Ba sürümü (Harf Çiftliği için Endless Mum'dan uyarlandı).
 *
 * Endless Mum'da bu bileşen İngilizce okuma metnini kelime kelime dokunulur yapıyordu (sözlük +
 * resimli kart + kelime sahnesi). Elif Ba'nın dili YALNIZ Türkçe ve İngilizce sözlüğü yok: Türkçe
 * kipte orijinal bileşen de zaten `tr`yi düz metin olarak gösteriyordu. Bu yüzden yalnız o yol
 * kaldı; imza aynı tutuldu ki taşınan oyun kodu değişmeden derlensin.
 */
export interface OkunurMetinProps {
  /** İngilizce metin — Elif Ba'da gösterilmez (dil hep Türkçe). */
  en?: string;
  tr: string;
  dil?: string;
  kilitli?: boolean;
  boyut?: "kucuk" | "orta" | "buyuk";
  className?: string;
}

export function OkunurMetin({ tr, className }: OkunurMetinProps) {
  return className ? <span className={className}>{tr}</span> : <>{tr}</>;
}
