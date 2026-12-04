/**
 * Kelime Çiftliği — ARTÇI BASIŞ ve BİLEREK TAKILIŞ (tur 75, 24 Kasım 2026). Saf modül.
 *
 * Kullanıcı: *"ekrana tak tak tak basıp taş kırıyorsun. Ama sürekli bastığın için fazladan da basıyorsun. Taşı 5
 * kere kırdın, sonra bir tane fazla basıyorsun, bu sefer önündeki toprağa dokunuyor; 'tarla dolu' gibi bildirim
 * çıkıyor ve ok sürekli tohum dükkânını gösteriyor. Sulama sonrası da aynı."*
 *
 * Kural:
 *  - İş BİTTİĞİ an (taş/kütük/ot gitti, ağaç kesildi, sulandı, ekildi, sürüldü, hasat, meyve/bal toplandı) kaydedilir.
 *  - Ardından `ARTCI_MS` içinde gelen basış (dokunuş, düğme, tuş ya da basılı tutmanın tekrarı) BAŞKA bir hedefe
 *    gidiyorsa yok sayılır: ne iş, ne uyarı, ne sayaç. Tarla karesinde hedef = kare + o karedeki iş: sulanan
 *    karenin "bekle"si ya da "tohum yok"u da başka hedef sayılır.
 *  - İstisna, TARLA ZİNCİRİ: biten iş tarla işiyse ve yeni basış da gerçek bir tarla işi yapacaksa (sür → sula →
 *    ek, sıra sıra hasat) geçer; bugünkü akış bozulmaz.
 *  - Çözüm oku yalnız BİLEREK takılışları sayar: yeni basış (tutmanın tekrarı değil), öncekinden en az
 *    `BILEREK_ARA_MS` sonra, son iş bitişinden en az `BILEREK_BITIS_MS` sonra. "Tarla dolu" için son iş bitişinden
 *    `TARLA_DOLU_BITIS_MS` geçmiş olmalı (çocuk gerçekten yeni kare açmaya çalışıyor).
 * Madende uygulanmaz (orada art arda kırmak oyunun kendisi; basılı tutma da taş taş ilerler).
 */

/** İş bitince başka hedefe giden basışların yok sayıldığı süre (ms). */
export const ARTCI_MS = 600;
/** Bilerek sayılan basış, bir önceki basıştan en az bu kadar (ms) sonra gelir. */
export const BILEREK_ARA_MS = 400;
/** Bilerek sayılan takılış, son iş bitişinden en az bu kadar (ms) sonradır. */
export const BILEREK_BITIS_MS = 1000;
/** "Tarla dolu" okunun sayılması için son iş bitişinden geçmesi gereken süre (ms). */
export const TARLA_DOLU_BITIS_MS = 2000;

/** Gerçek tarla işleri (zincire girer). Uyarılar (bekle, tohumYok, kovaBos, tarlaDolu, fiskiyeVar) girmez. */
export const TARLA_ISLERI: ReadonlySet<string> = new Set(["capala", "sula", "ek", "hasat", "fiskiye", "cimen"]);

/** Hedefin anahtarı: aynı anahtar = aynı hedef. Tarla karesinde karenin işi de anahtara girer. */
export function hedefAnahtari(h: { tur: string; [k: string]: unknown }): string {
  if (h.tur === "kare") return `kare:${h.x},${h.z}:${h.eylem}`;
  const ek = ["i", "id", "x", "z", "esya"].filter((k) => h[k] !== undefined).map((k) => String(h[k])).join(",");
  return ek ? `${h.tur}:${ek}` : h.tur;
}
/** Hedef gerçek bir tarla işi mi (zincire girer mi). */
export const tarlaIsiMi = (h: { tur: string; eylem?: unknown }) => (h.tur === "kare" && TARLA_ISLERI.has(String(h.eylem))) || h.tur === "cek";

/** Son biten iş: ne zaman, hangi hedef, tarla işi miydi. */
export interface IsBitti { t: number; anahtar: string; tarla: boolean }

/** Bu basış artçı mı (yok sayılsın mı). */
export function artciMi(son: IsBitti | null, simdi: number, anahtar: string, tarlaIsi: boolean): boolean {
  if (!son || simdi - son.t >= ARTCI_MS) return false;
  if (anahtar === son.anahtar) return false;
  if (son.tarla && tarlaIsi) return false;
  return true;
}

/** Bir takılışın bilerek olup olmadığı. `yeni`: basış yeni mi (tutmanın tekrarı değil). */
export function bilerekMi(k: { simdi: number; yeni: boolean; basis: number; oncekiBasis: number; sonBitis: number; sebep: string }): boolean {
  if (!k.yeni) return false;
  if (k.basis - k.oncekiBasis < BILEREK_ARA_MS) return false;
  const bitistenBeri = k.simdi - k.sonBitis;
  return bitistenBeri >= (k.sebep === "tarlaDolu" ? TARLA_DOLU_BITIS_MS : BILEREK_BITIS_MS);
}
