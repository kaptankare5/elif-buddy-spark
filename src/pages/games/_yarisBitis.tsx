// 3B YARIŞ BİTİŞ EKRANI — Kelime Yarışı ve Kelime Partisi ortak.
//
// ⚠️ NEDEN: iki oyunun bitişi düz açık mavi zeminde bir emoji + iki sayı
// kutusuydu; bölümün/pistin dünyası (kar, şeker, gece…) bitişte kayboluyordu
// ve kazanılan YILDIZ hiç gösterilmiyordu (yalnız seçme ekranında vardı).
// Oysa yıldız, bölümü tekrar oynamanın tek somut hedefi.
//  · Arka plan = dünyanın rengi (seçme ekranındaki karoyla aynı gradyan).
//  · Kazanılan yıldızlar TEK TEK "pop" eder (sıralı gecikme) — sayı değil an.
//  · Maskot: ilk üçte kutlar, sonrasında cesaret verir (asla üzülmez).
//  · Konfeti ilk üçte (`Konfeti`, hareket azaltmada çizilmez).
// Düğmeler oyundan gelir (`children`): "sonraki bölüm", "tekrar"… oyunun
// kendi kilit kuralları (`bolumProMu`) orada kalır.
import type { ReactNode } from "react";
import { Buddy } from "@/components/Buddy";
import { Konfeti } from "@/components/Konfeti";
import { dereceYildizi } from "@/lib/bolumYildiz";
import { oyunYazisi } from "./_shared";

export function YarisBitis({ sira, baslik, altBaslik, dogru, yanlis, kahraman, not, arkaPlan, children }: {
  sira: number;
  baslik: string;
  altBaslik: string;
  dogru: number;
  yanlis: number;
  /** Maskotun (Mim) yerine çizilecek kahraman (oyuncu Elif'i seçtiyse Elif, `_bitisElifi.tsx`). */
  kahraman?: ReactNode;
  /** Bahçe/yarın teşviki satırı. */
  not?: ReactNode;
  /** Dünyanın CSS gradyanı (seçme ekranı karosuyla aynı). */
  arkaPlan: string;
  children: ReactNode;
}) {
  const yildiz = dereceYildizi(sira);
  return (
    <div className="relative flex flex-1 flex-col items-center justify-center gap-3 overflow-hidden p-6 text-center"
      style={{ backgroundImage: arkaPlan }}>
      {sira <= 3 && <Konfeti />}
      <div className="relative w-full max-w-sm rounded-3xl border-4 border-white/80 bg-card/95 px-5 pb-5 pt-16 shadow-elegant animate-bounce-in">
        <div className="pointer-events-none absolute -top-14 left-1/2 -translate-x-1/2">
          {kahraman ?? <Buddy pose={sira <= 3 ? "celebrate" : "encourage"} size={100} />}
        </div>
        <h2 className="text-2xl font-extrabold text-primary">{baslik}</h2>
        <div className="mt-0.5 text-sm font-bold text-muted-foreground">{altBaslik}</div>
        {/* Kazanılan yıldızlar tek tek belirir; kazanılmayanlar soluk. */}
        <div className="mt-2 flex items-center justify-center gap-1.5" aria-label={oyunYazisi(`${yildiz} yıldız`, `${yildiz} ${yildiz === 1 ? "star" : "stars"}`)}>
          {[0, 1, 2].map((k) => (
            <span
              key={k}
              className={k < yildiz ? "text-4xl animate-bounce-in drop-shadow" : "text-4xl opacity-20 grayscale"}
              style={k < yildiz ? { animationDelay: `${0.25 + k * 0.28}s` } : undefined}
            >
              ⭐
            </span>
          ))}
        </div>
        <div className="mt-3 flex justify-center gap-3">
          <div className="rounded-2xl border-2 border-success/30 bg-success/10 px-4 py-2">
            <div className="text-[10px] font-bold text-muted-foreground">{oyunYazisi("Doğru kapı", "Right gates")}</div>
            <div className="text-2xl font-extrabold text-success">{dogru}</div>
          </div>
          <div className="rounded-2xl border-2 border-destructive/30 bg-destructive/10 px-4 py-2">
            <div className="text-[10px] font-bold text-muted-foreground">{oyunYazisi("Yanlış", "Wrong")}</div>
            <div className="text-2xl font-extrabold text-destructive">{yanlis}</div>
          </div>
        </div>
        {not && (
          <div className="mt-3 rounded-2xl border-2 border-success/30 bg-success/10 px-4 py-2 text-sm font-extrabold text-success">
            {not}
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {children}
        </div>
      </div>
    </div>
  );
}
