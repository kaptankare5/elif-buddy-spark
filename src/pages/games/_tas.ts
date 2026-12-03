// TAŞ GÖRÜNÜMÜ — eşleştirme oyunlarının (Üçlü Eşleştir, Üçlü Eşle) ortak
// "şeker taşı" zemini.
//
// ⚠️ NEDEN: taşlar beyaz kutulardı; eşleştirme türünün okunan ilk ipucu RENK
// (Candy Crush'tan Mahjong'a hepsi türü renkle de kodlar). Beyaz zeminde çocuk
// her taşın içindeki küçük resmi tek tek okumak zorundaydı.
// ⚠️ RENK TÜRÜN SIRASINDAN GELİR, KİMLİĞİN ÖZETİNDEN (hash) DEĞİL: özetle iki
// tür aynı renge düşebilir — o zaman renk yanlış ipucu olur ("aynı renk ama
// eşleşmedi"). Oyun tahtadaki türleri sabit bir listede tutar; `sira` o
// listedeki yer. Palet tahtadaki en çok tür sayısından (5) büyük.
// ⚠️ ÖĞRENME MOTORUNA DOKUNMAZ: soru hâlâ sesle/hedefle sorulur; renk yalnız
// eşleştirme mekaniğini kolaylaştırır.
import type { CSSProperties } from "react";

const PALET: ReadonlyArray<readonly [string, string, string]> = [
  // [açık, koyu, kenar]
  ["#ffe4e6", "#fda4af", "#fb7185"],   // pembe
  ["#dbeafe", "#93c5fd", "#60a5fa"],   // mavi
  ["#fef3c7", "#fcd34d", "#f59e0b"],   // sarı
  ["#dcfce7", "#86efac", "#4ade80"],   // yeşil
  ["#ede9fe", "#c4b5fd", "#a78bfa"],   // mor
  ["#ffedd5", "#fdba74", "#fb923c"],   // turuncu
  ["#cffafe", "#67e8f9", "#22d3ee"],   // camgöbeği
];

export const TAS_PALET_BOYU = PALET.length;

/** Türün sırasına göre şeker taşı zemini (parlama + alt gölge). */
export function tasStili(sira: number): CSSProperties {
  const [a, b, k] = PALET[((sira % PALET.length) + PALET.length) % PALET.length];
  return {
    background: `radial-gradient(circle at 30% 22%, rgba(255,255,255,0.9), rgba(255,255,255,0) 42%), linear-gradient(160deg, ${a}, ${b})`,
    borderColor: k,
    boxShadow: "inset 0 -4px 0 rgba(0,0,0,0.10), 0 2px 4px rgba(0,0,0,0.12)",
  };
}
