// 👪 Hesap sahibi sorusunun "Şimdilik sonra" durumu (`components/HesapSahibiSorusu.tsx`). Endless Mum'daki
// `src/lib/sahipSorusu.ts`in kopyası (denetim 2, 21 Aralık 2026: soru ekranı kilitliyordu).
// Yalnız bellekte: uygulama yeniden açılınca soru yine çıkar; yeni bir girişte (yeni karar) erteleme
// sıfırlanır (`yerelSahip.kararBekle`). Ertelenmişken eşitleme yine DURUR (karar yok); soru Ayarlar →
// Hesap kartında bekler ("Şimdi seç" → `sahipSorusunuAc`).
let ertelendi = false;
const dinleyiciler = new Set<() => void>();
const yay = () => { for (const f of dinleyiciler) f(); };

export function sahipSorusuErtelendi(): boolean { return ertelendi; }
export function sahipSorusunuErtele() { ertelendi = true; yay(); }
export function sahipSorusunuAc() { ertelendi = false; yay(); }
export function sahipSorusuDinle(f: () => void): () => void { dinleyiciler.add(f); return () => { dinleyiciler.delete(f); }; }
