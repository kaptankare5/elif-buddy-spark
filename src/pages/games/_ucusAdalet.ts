// UÇAN KUŞ — SORU DEĞİŞİNCE EKRANDAKİ KARTLARIN ADALETİ
//
// ⚠️ KULLANICI BİLDİRDİ: "ekranda H kartı var, ben H'yi geçmişim; tam o
// sırada H'yi sorarsa H duvara değiyor ve canım gidiyor — ama ona
// yetişemem ki, çoktan geçmiş."
// KÖK: kartın hedef olup olmadığı her karede O ANKİ sorudan yeniden
// hesaplanıyordu. Soru değişince kuşun ARKASINDAKİ (ya da burnunun
// dibindeki) kart da geriye dönük hedef oluyor, sol kenardan çıkınca
// "kaçırdın" sayılıp can götürüyordu.
// Aynı kökün ikinci yüzü: yanlış karta çarpınca (süper mod) soru değişiyor;
// çocuğun zaten yöneldiği, az önce DOĞRU olan kart bir anda "yanlış harf"
// oluyor ve ona çarpmak ikinci canı da götürüyordu.
//
// KURAL: bir kart, bir soru için ancak o soru sürerken kuşun en az TEPKİ
// PAYI kadar önündeyken görüldüyse YARGILANIR. Yargılanmayan kart:
//   · hedefse ve kaçarsa CAN GİTMEZ, SRS'e yanlış YAZILMAZ (soru yeni
//     dalgayla yine gelir — dalgalar hedefi her zaman taşır),
//   · hedefse ve yenirse yine DOĞRU sayılır (cömert taraf),
//   · yanlış kartsa ona çarpmak YANLIŞ sayılmaz.
// ⚠️ PAY MESAFE DEĞİL SÜRE: kartlar doğru sayısıyla hızlanıyor (Kolay'ın
// başında ~8.6, Zor'un tavanında ~27.6 birim/sn). Sabit mesafe hızlıda
// yetmez, yavaşta gereksiz cömert olurdu. 2 sn = soru sesi (~0.8 sn) +
// kuşu başka şeride taşımak (birkaç çırpış).
// ⚠️ Kural yalnız MESAFEYE bakar, kartın kimliğine değil: "bu soru
// başladığında ya da kart doğduğunda, çocuğun ona karar verecek vakti var
// mıydı?" Kart soldan sağa hiç gitmediği için bir kez payın içine giren
// kart o soru için bir daha yargılanabilir olamaz.

export const TEPKI_SN = 2.0;

/** Tepki payı (dünya birimi): tik başına kart hızından, süreyle. */
export function tepkiPayi(birimPerTik: number, tikMs: number): number {
  return TEPKI_SN * (1000 / tikMs) * birimPerTik;
}

/**
 * Kartın hangi soru için yargılanabilir olduğunu günceller: kart şu an
 * kuşun en az `pay` kadar önündeyse bu soru için yargılanır; değilse önceki
 * değer kalır (başka bir soruya aitse bu soruda yargılanmaz).
 */
export function yargiSorusu(x: number, kusX: number, pay: number, soru: number, onceki?: number): number | undefined {
  return x >= kusX + pay ? soru : onceki;
}

/** Bu kart şu anki soru için yargılanabilir mi? */
export function yargilanir(kart: { yargiSoru?: number }, soru: number): boolean {
  return kart.yargiSoru === soru;
}
