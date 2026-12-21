// 🗑️ Ayarlar → Hesaptan silme: üç seçenek (kural `lib/hesapSilme.ts`). Yalnız girişliyken görünür.
// Kullanıcı: *"İsteyene hangisini sileceği yazılsın."* Her seçenek önce VELİ KAPISINDAN geçer (gizlilik
// metni böyle söylüyor), sonra ne sildiğini düz Türkçe söyler ve iki adımlı kesin onay ister. Hata
// olursa nedenini dürüst söyler (henüz kurulmadı / hesap sorusu bekliyor / sunucu hatası); cihazdaki
// veriye ancak sunucu "silindi" deyince dokunulur.
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDestructive } from "@/components/ConfirmDestructive";
import { ParentGate } from "@/components/ParentGate";
import { platform } from "@/lib/platformMagaza";
import { hesabiTamamenSil, uygulamaVerisiniSil, type SilmeSonucu } from "@/lib/hesapSilme";

type Secenek = "elifba" | "endlessmum" | "hesap";

const METIN: Record<Secenek, { dugme: string; baslik: string; aciklama: string; son: string }> = {
  elifba: {
    dugme: "Yalnız Elif Ba verisini sil",
    baslik: "Elif Ba verisi silinsin mi?",
    aciklama: "Hesaptaki Elif Ba ilerlemesi (öğrenilen harfler, atlanan konular, oyun kayıtları) ve bu cihazdaki aynı veri silinir. Endless Mum verisi ve hesap kalır.",
    son: "Bu işlem geri alınamaz. Bu hesapla açık başka bir cihaz kendi kopyasını yeniden gönderebilir.",
  },
  endlessmum: {
    dugme: "Yalnız Endless Mum verisini sil",
    baslik: "Endless Mum verisi silinsin mi?",
    // Sunucunun sildiği (`uygulama_verisini_sil('endlessmum')`, Endless Mum `supabase/hesap-ve-silme.sql`) + Storage.
    aciklama: "Silinir: hesaptaki Endless Mum ve içindeki Survival'ın öğrenme ilerlemesi, oyun kayıtları ve kullanım kayıtları, hesaba yedeklenen Survival dünyaları. Silinmez: hesap, Elif Ba verisi, abonelik ve bu cihazdaki Elif Ba ilerlemesi.",
    son: "Bu işlem geri alınamaz. Endless Mum'un açık olduğu başka bir cihaz kendi kopyasını yeniden gönderebilir; orada da silin.",
  },
  hesap: {
    dugme: "Hesabı tamamen sil",
    baslik: "Hesap tamamen silinsin mi?",
    aciklama: "Hesap, Elif Ba ve Endless Mum'daki bütün verisiyle birlikte silinir; bu cihazdaki Elif Ba ilerlemesi de silinir ve oturum kapanır.",
    // Apple 2.3.10: iOS uygulamasında "Google Play" anılmaz. Abonelik iki mağazadan birinde olabilir.
    get son() {
      return platform() === "ios"
        ? "Bu işlem geri alınamaz. Endless Mum aboneliği varsa alındığı mağazadan ayrıca iptal edilmelidir."
        : "Bu işlem geri alınamaz. Endless Mum aboneliği varsa Google Play'den ayrıca iptal edilmelidir.";
    },
  },
};

/** Silme başarısız: nedeni dürüst söyle. "Hiçbir şey silinmedi" yalnız gerçekten bilindiğinde. */
function silmeHataMetni(r: SilmeSonucu): string {
  if (r.karar) return "Önce bu cihazdaki ilerlemenin hangi hesaba ait olduğu sorusunu cevaplayın; sonra silebilirsiniz.";
  if (r.kurulmamis) return "Silinemedi: bu seçenek hesap sunucusunda henüz kurulmadı. Hiçbir şey silinmedi.";
  if (r.yarim) return "Endless Mum ilerlemesi silindi ama Survival dünyaları silinemedi. Yeniden deneyin.";
  return "Silme tamamlanamadı: hesap sunucusu hata verdi ya da ulaşılamadı. Bu cihazdaki veriye dokunulmadı; biraz sonra yeniden deneyin.";
}
function hataBildir(r: SilmeSonucu) {
  toast.error(silmeHataMetni(r), { description: r.hata });
}

export function HesapSilmeKarti() {
  const [kapi, setKapi] = useState<Secenek | null>(null);
  const [acik, setAcik] = useState<Secenek | null>(null);
  const [mesgul, setMesgul] = useState(false);

  const sil = async (s: Secenek) => {
    setMesgul(true);
    const r = s === "hesap" ? await hesabiTamamenSil() : await uygulamaVerisiniSil(s);
    setMesgul(false);
    if (!r.ok) { hataBildir(r); return; }
    // Cihazdaki ilerleme silinmediyse (silme sürerken oturum kapandı, yerel başka hesabın) yalnız olanı söyle.
    const yerelKaldi = r.yerelSilindi === false ? " Bu cihazdaki ilerleme silinmedi." : "";
    toast.success(
      s === "elifba" ? (yerelKaldi ? `Elif Ba verisi hesaptan silindi.${yerelKaldi}` : "Elif Ba verisi hesaptan ve bu cihazdan silindi.")
        : s === "endlessmum" ? "Endless Mum verisi ve Survival dünyaları hesaptan silindi."
          : `Hesap silindi.${yerelKaldi}`,
    );
  };

  return (
    <div className="mt-6 rounded-2xl border-2 border-border/40 bg-card p-4 shadow-card" data-test="hesap-silme">
      <div className="mb-2 flex items-center gap-3">
        <Trash2 className="h-6 w-6 text-destructive" />
        <h3 className="flex-1 text-base font-extrabold">Hesaptan silme</h3>
      </div>
      <p className="mb-3 text-[11px] leading-snug text-muted-foreground">
        Hesap Elif Ba ve Endless Mum'da ortaktır; veriler ayrı durur. Hangisinin silineceğini seç.
      </p>
      <div className="space-y-2">
        {(Object.keys(METIN) as Secenek[]).map((s) => (
          <button
            key={s}
            type="button"
            disabled={mesgul}
            onClick={() => setKapi(s)}
            className="w-full rounded-xl border-2 border-destructive/30 bg-destructive/10 py-2 text-sm font-extrabold text-destructive disabled:opacity-60"
          >
            {METIN[s].dugme}
          </button>
        ))}
      </div>
      <ParentGate
        open={kapi !== null}
        onPass={() => { setAcik(kapi); setKapi(null); }}
        onCancel={() => setKapi(null)}
        title="Veli misin?"
      />
      {acik && (
        <ConfirmDestructive
          open
          onOpenChange={(v) => { if (!v) setAcik(null); }}
          title={METIN[acik].baslik}
          description={METIN[acik].aciklama}
          finalDescription={METIN[acik].son}
          confirmLabel="Evet, sil"
          onConfirm={() => sil(acik)}
        />
      )}
    </div>
  );
}
