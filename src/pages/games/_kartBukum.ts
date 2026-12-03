// 🌍 KELİME YARIŞI — DÜNYA BÜKÜLMESİ ("küçük gezegen" / oyuncak masası).
//
// Araştırma (`docs/yaris-tasarim.md`): Animal Crossing'in "yuvarlanan kütük"
// hilesi, takip kamerasının bile "küçük bir dünya" okunmasını sağlayan EN
// UCUZ tek numara — tepe noktası gölgelendiricisinde uzaktaki her şey
// mesafenin karesiyle aşağı iner, ufuk kıvrılır. Yan faydası: uzaktaki
// arazi ufkun ardına düşer, parça akışının kenarı görünmez.
//
// ⚠️ OYUN MANTIĞI DÜZ KALIR: yalnız GÖRÜNTÜ bükülür. Kapı, kart, yol hepsi
// AYNI bükülmeyi almak ZORUNDA — biri unutulursa o nesne uzakta havada
// asılı kalır (yol aşağı iner, kapı inmez). Bu yüzden tek kaynak: her
// malzeme `bukumEkle` ile, kendi gölgelendiricileri `BUKUM_GLSL` ile.
// ⚠️ Gökyüzü kubbesi, güneş ve yıldızlar BÜKÜLMEZ: sonsuzdalar; bükülseler
// ufkun altına batarlar.
import * as THREE from "three";

/** Bükülme katsayısı (birim⁻¹). 100 birim ilerideki nokta ~2 birim iner. */
export const BUKUM = { value: 0.0002 };

/** Görünüş uzayında bükülme: `mvPosition` hesaplandıktan hemen sonra. */
export const BUKUM_GLSL = "mvPosition.y -= bukum * dot(mvPosition.xz, mvPosition.xz);";

/**
 * Hazır three.js malzemesine bükülme ekler (Standard, Basic, Lambert,
 * Points; Sprite ayrı yolla). Varsa önceki `onBeforeCompile`'ı korur
 * (plastik malzemenin kenar ışığı gibi).
 */
export function bukumEkle<T extends THREE.Material>(m: T): T {
  const onceki = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    onceki.call(m, s, r);
    s.uniforms.bukum = BUKUM;
    let v = "uniform float bukum;\n" + s.vertexShader;
    if (v.includes("#include <project_vertex>")) {
      v = v.replace("#include <project_vertex>", `#include <project_vertex>\n\t${BUKUM_GLSL}\n\tgl_Position = projectionMatrix * mvPosition;`);
    } else {
      // Sprite: merkez noktası `mvPosition`'da, köşe ofsetleri eklendikten sonra.
      v = v.replace("gl_Position = projectionMatrix * mvPosition;", `${BUKUM_GLSL}\n\tgl_Position = projectionMatrix * mvPosition;`);
    }
    s.vertexShader = v;
  };
  // ⚠️ Önbellek anahtarı ÖNCEKİ kancanın kodundan: varsayılan anahtar
  // `onBeforeCompile.toString()` ve artık hepsinde bu kapanış — kenar
  // ışıklı plastik ile düz malzeme aynı derlenmiş programı paylaşırdı.
  const oncekiKod = onceki.toString();
  m.customProgramCacheKey = () => oncekiKod + "|bukum";
  return m;
}
