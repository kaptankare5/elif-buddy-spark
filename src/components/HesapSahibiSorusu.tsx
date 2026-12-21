// 👪 Paylaşılan cihaz: cihazdaki ilerleme BAŞKA bir hesaba aitken giriş yapıldı (`lib/yerelSahip.ts`).
// Karar verilene kadar eşitleme BAŞLAMAZ. Seçim veli kapısından geçer. Oyun sayfasında çizilmez
// (oyun ortasında hiçbir hesap penceresi çıkmaz); kişi oyundan çıkınca görür.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { ParentGate } from "@/components/ParentGate";
import { ayriTut, bekleyenKarar, hesabaBagla, kararDinle } from "@/lib/yerelSahip";

export function HesapSahibiSorusu() {
  const [karar, setKarar] = useState(bekleyenKarar);
  const [secim, setSecim] = useState<null | "ekle" | "ayri">(null);
  const { signOut } = useAuth();
  const { pathname } = useLocation();
  useEffect(() => kararDinle(() => setKarar(bekleyenKarar())), []);

  if (!karar || /^\/oyunlar\/[^/]+/.test(pathname)) return null;

  const uygula = () => {
    const s = secim;
    setSecim(null);
    if (s === "ekle") {
      hesabaBagla(karar.uid);
      toast.success("Bu cihazdaki ilerleme bu hesaba eklendi.");
    } else if (s === "ayri") {
      if (ayriTut(karar.uid)) toast.success("Ayrı tutuldu: bu hesabın ilerlemesi hesaptan geliyor.");
      else toast.error("Önceki hesabın son ilerlemesi henüz hesaba gönderilmedi; hiçbir şey silinmedi.");
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-foreground/60 p-4" data-test="hesap-sahibi-sorusu">
      <div className="w-full max-w-sm rounded-3xl border-2 border-primary/30 bg-card p-5 shadow-card">
        <h2 className="mb-2 text-base font-extrabold text-foreground">Bu cihazdaki ilerleme kimin?</h2>
        <p className="text-sm leading-snug text-muted-foreground">
          Bu cihazdaki Elif Ba ilerlemesi <b>başka bir hesaba</b> ait. Ne yapılsın?
        </p>
        <ul className="my-3 list-disc space-y-1 pl-5 text-[12px] leading-snug text-muted-foreground">
          <li><b>Bu hesaba ekle:</b> cihazdaki ilerleme bu hesapla birleşir (aynı çocuksa).</li>
          <li>
            <b>Ayrı tut:</b> önceki hesabın ilerlemesi kendi hesabında kalır, bu cihazda bu hesabın ilerlemesi açılır
            (başka çocuksa).
          </li>
        </ul>
        {!karar.tam && (
          <p className="mb-3 rounded-xl bg-muted p-2 text-[12px] font-semibold leading-snug text-foreground">
            Önceki hesabın son ilerlemesi henüz hesaba gönderilmedi. Ayrı tutmak için önce o hesapla girip internete
            bağlanın; şimdi ayrı tutulursa o ilerleme kaybolurdu.
          </p>
        )}
        <div className="flex flex-col gap-2">
          <button type="button" onClick={() => setSecim("ekle")} className="tus tus-zumrut rounded-xl px-4 py-2.5 text-sm font-extrabold">
            Bu hesaba ekle
          </button>
          {karar.tam ? (
            <button type="button" onClick={() => setSecim("ayri")} className="tus tus-beyaz rounded-xl px-4 py-2.5 text-sm font-bold">
              Ayrı tut
            </button>
          ) : (
            <button type="button" onClick={() => { void signOut(); }} className="tus tus-beyaz rounded-xl px-4 py-2.5 text-sm font-bold">
              Bu hesaptan çık (hiçbir şey değişmez)
            </button>
          )}
        </div>
      </div>
      <ParentGate
        open={secim !== null}
        onPass={uygula}
        onCancel={() => setSecim(null)}
        title="Veli misin?"
      />
    </div>,
    document.body,
  );
}
