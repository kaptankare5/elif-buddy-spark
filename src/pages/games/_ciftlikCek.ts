// 💪 Dev ürün çekişinin SAF kuralı (sahne three.js taşır; bekçi bunu hafif modülden okur).
/**
 * 💪 DEV ÜRÜN ÇEKİŞİ — çocuk nerede durur. Kullanıcı (Kasım 2026): *"karakter üstteyse bir anda
 * önüne ışınlanıyor… çekerek alıyormuş hissiyatını istiyorum; arkasını döndüğünden ne yaptığını
 * tam göremiyoruz."* Eskiden hep ürünün GÜNEYİNE konuyordu (sırtı kameraya): eller ve çekme
 * hareketi gövdenin arkasında kalıyordu. Çekme PROFİLDEN okunur ("Dev Şalgam" masalının bütün
 * resimleri yandandır): gövde geriye yatar, kollar uzanır, ürün ona eğilir — ve yanda dururken
 * dev ürün de çocuğu örtmez.
 * SIRA: yakın olduğu yan → öbür yan → güney → kuzey → hiçbiri boş değilse OLDUĞU YER (hasat
 * edebildiğine göre durduğu yer geçilirdir; çekiş hiçbir durumda iptal olmaz).
 */
export const CEK_DURUS = { yan: 1.25, guney: 1.9, kuzey: 1.25, kaySn: 0.16 } as const;
export function cekYeri(ox: number, oz: number, ux: number, uz: number, gecer: (x: number, z: number) => boolean): { x: number; z: number } {
  const yakin = ox >= ux ? 1 : -1;
  const adaylar = [
    { x: ux + yakin * CEK_DURUS.yan, z: uz },
    { x: ux - yakin * CEK_DURUS.yan, z: uz },
    { x: ux, z: uz + CEK_DURUS.guney },
    { x: ux, z: uz - CEK_DURUS.kuzey },
  ];
  return adaylar.find((a) => gecer(a.x, a.z)) ?? { x: ox, z: oz };
}
