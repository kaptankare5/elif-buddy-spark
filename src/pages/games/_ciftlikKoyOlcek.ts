// 🏘️ Köyün ARALIKLARI — tek yerden ölçek.
//
// Kullanıcı (12 Kasım 2026): *"Köyde niye her şey dip dibe? Aç aralarını, gezsin biraz oynayan adam."*
// Köy 50×20 hücrelik sıkışık bir ızgaraya dizilmişti: iki ev arasında tek kare, meydan yoktu. Yerleşim
// yeniden elle yazılmadı; eski ızgaradaki her konum bu iki işlevle AÇILIR (x'te 1,4 · z'de 1,5 kat).
// Yapıların KENDİ boyu değişmez (başlangıç köşesi açılır, en/boy aynı kalır), yani aralarındaki boşluk
// büyür. İşlev artan ve eğimi ≥ 1 olduğundan eskiden üst üste binmeyen iki şey yine binmez.
// ⚠️ Yeni bir şey eklerken de ESKİ ızgaradaki yerini yazıp KX/KZ'den geçir: komşularıyla sırası korunur.
export const KOY_OLCEK = { x: 1.4, z: 1.5 } as const;
const ac = (v: number, k: number) => { const t = Math.floor(v); return Math.floor(t * k + 1e-9) + (v - t); };
/** Eski ızgaradaki x → açılmış köydeki x (kesirli kısım korunur). */
export const KX = (x: number) => ac(x, KOY_OLCEK.x);
/** Eski ızgaradaki z → açılmış köydeki z. */
export const KZ = (z: number) => ac(z, KOY_OLCEK.z);
