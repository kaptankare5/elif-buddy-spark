// 👪 Paylaşılan cihaz: cihazdaki ilerleme BAŞKA bir hesaba aitken giriş yapıldı (`lib/yerelSahip.ts`).
// Karar verilene kadar eşitleme BAŞLAMAZ. Seçim veli kapısından geçer ("Bu hesaptan çık" da). Oyun
// sayfasında çizilmez (oyun ortasında hiçbir hesap penceresi çıkmaz); kişi oyundan çıkınca görür.
// Ekranı KİLİTLEMEZ (denetim 2): "Şimdilik sonra" kapatır; karar verilene kadar eşitleme yine durur, soru
// Ayarlar → Hesap kartında bekler ("Şimdi seç") ve uygulama yeniden açılınca yine çıkar (`lib/sahipSorusu.ts`).
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { ParentGate } from "@/components/ParentGate";
import { ayriTut, bekleyenKarar, hesabaBagla, kararDinle, kararTazele } from "@/lib/yerelSahip";
import { sahipSorusuDinle, sahipSorusuErtelendi, sahipSorusunuErtele } from "@/lib/sahipSorusu";

/**
 * "Ayrı tut" yapılamıyor: cihazdaki ilerlemenin bir kısmı hiçbir hesapta yok (önceki hesabın son ilerlemesi
 * ya da soru açıkken / "Şimdilik sonra" sonrası oynananlar). Endless Mum'daki metinle aynı.
 */
const BEKLEYEN_VAR_METNI =
  "Bu cihazdaki ilerlemenin bir kısmı henüz hiçbir hesaba yedeklenmedi (önceki hesabın son ilerlemesi ya da bu soru açıkken oynananlar). Ayrı tutmak onu silerdi: bu hesaba ekleyin ya da önceki hesapla girip internete bağlanın.";

export function HesapSahibiSorusu() {
  const [karar, setKarar] = useState(bekleyenKarar);
  const [secim, setSecim] = useState<null | "ekle" | "ayri" | "cik">(null);
  const [, tazele] = useState(0);
  const { signOut } = useAuth();
  const { pathname } = useLocation();
  useEffect(() => kararDinle(() => setKarar(bekleyenKarar())), []);
  useEffect(() => sahipSorusuDinle(() => tazele((n) => n + 1)), []);
  // Soru açıkken cihazda oynandıysa "Ayrı tut" artık yapılamaz: düğme ve açıklama buna göre değişsin.
  useEffect(() => { kararTazele(); });

  if (!karar || sahipSorusuErtelendi() || /^\/oyunlar\/[^/]+/.test(pathname)) return null;

  const uygula = async () => {
    const s = secim;
    setSecim(null);
    if (s === "cik") {
      if (!(await signOut())) toast.error("Çıkış yapılamadı. Uygulamayı kapatıp yeniden deneyin.");
    } else if (s === "ekle") {
      hesabaBagla(karar.uid);
      toast.success("Bu cihazdaki ilerleme bu hesaba eklendi.");
    } else if (s === "ayri") {
      if (ayriTut(karar.uid)) toast.success("Ayrı tutuldu: bu hesabın ilerlemesi hesaptan geliyor.");
      else toast.error(BEKLEYEN_VAR_METNI + " Hiçbir şey silinmedi.");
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
            <b>Ayrı tut:</b> bu cihazdaki ilerleme silinir, burada bu hesabınki açılır (başka çocuksa). Önceki hesap
            hâlâ varsa ilerlemesi orada kalır.
          </li>
        </ul>
        {!karar.tam && (
          <p className="mb-3 rounded-xl bg-muted p-2 text-[12px] font-semibold leading-snug text-foreground" data-test="bekleyen-var">
            {BEKLEYEN_VAR_METNI}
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
            <button type="button" onClick={() => setSecim("cik")} className="tus tus-beyaz rounded-xl px-4 py-2.5 text-sm font-bold">
              Bu hesaptan çık (hiçbir şey değişmez)
            </button>
          )}
          <button
            type="button"
            onClick={sahipSorusunuErtele}
            className="rounded-xl px-4 py-2 text-xs font-bold text-muted-foreground underline"
          >
            Şimdilik sonra
          </button>
          <p className="text-center text-[11px] leading-snug text-muted-foreground">Seçilene kadar yedekleme durur; soru Ayarlar'da bekler.</p>
        </div>
      </div>
      <ParentGate
        open={secim !== null}
        onPass={() => { void uygula(); }}
        onCancel={() => setSecim(null)}
        title="Veli misin?"
      />
    </div>,
    document.body,
  );
}
