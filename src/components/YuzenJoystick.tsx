// 🕹️ Yüzen joystick'in görünümü + ipucu halkası. Kurallar `src/lib/yuzenJoystick.ts`,
// kanca `src/hooks/useYuzenJoystick.ts`, nasıl eklenir `.claude/skills/yuzen-joystick`.
import { cn } from "@/lib/utils";
import type { JoyGorunum } from "@/hooks/useYuzenJoystick";
import { JOY_YARICAP } from "@/lib/yuzenJoystick";

/** Halkanın görünür çapı (px) `JOY_YARICAP`ta; yarıçap değişince halka da aynı oranda büyür. */
const HALKA_PX = 128;

/**
 * Parmağın değdiği yerde beliren halka + topuz. Dokunuşu YAKALAMAZ
 * (`pointer-events-none`): sürüklemeyi altındaki yüzey yönetir. Kabın
 * `relative`/`fixed` olması yeter; konum ekran (client) pikseliyle verilir,
 * bu yüzden kap ekranın sol üstünden başlamalı (`fixed inset-0` gibi).
 * `yaricap` kancaya verilen yarıçapla AYNI olmalı (verilmezse `JOY_YARICAP`): topuz halkanın dışına taşmasın,
 * küçük yarıçapta da halka topuzun gidebildiği yeri göstersin. Topuz parmak boyudur, ölçeklenmez.
 */
export function YuzenJoystick({ joy, yaricap }: { joy: JoyGorunum | null; yaricap?: number }) {
  if (!joy) return null;
  const boy = yaricap != null && yaricap !== JOY_YARICAP ? (HALKA_PX * yaricap) / JOY_YARICAP : undefined;
  return (
    <div className="pointer-events-none absolute z-10 h-32 w-32 rounded-full border-4 border-white/70 bg-black/20 backdrop-blur-sm"
      style={{ left: joy.tx, top: joy.ty, transform: "translate(-50%, -50%)", ...(boy ? { width: boy, height: boy } : null) }}>
      <div
        className="absolute left-1/2 top-1/2 h-14 w-14 rounded-full border-4 border-white bg-white/85 shadow-card"
        style={{ transform: `translate(calc(-50% + ${joy.kx}px), calc(-50% + ${joy.ky}px))` }}
      />
    </div>
  );
}

/**
 * Sol alttaki kesik çizgili İPUCU halkası: çocuğa "buradan sürükle" der ama
 * dokunuşu YAKALAMAZ — ekranın her yerinden sürüklemek zaten çalışır. Joystick
 * açıkken (ya da `gizli`) söner.
 */
export function JoystickIpucu({ gizli, className }: { gizli?: boolean; className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none relative h-32 w-32 shrink-0 rounded-full border-4 border-dashed border-white/50 bg-black/10 transition-opacity",
      gizli ? "opacity-0" : "opacity-70", className)}>
      <div className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white/70 bg-white/50 text-2xl">👆</div>
    </div>
  );
}
