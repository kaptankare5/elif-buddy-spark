// 🗑️ Ayarlar → Hesaptan silme: üç seçenek (kural `lib/hesapSilme.ts`). Yalnız girişliyken görünür.
// Kullanıcı: *"İsteyene hangisini sileceği yazılsın."* Her seçenek ne sildiğini düz Türkçe söyler ve iki
// adımlı kesin onay ister. Sunucu henüz kurulmamışsa ya da internet yoksa dürüst hata verir, HİÇBİR ŞEY
// silinmez (cihazdaki veri dahil).
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDestructive } from "@/components/ConfirmDestructive";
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
    aciklama: "Hesaptaki Endless Mum (ve içindeki Survival) ilerlemesi silinir. Elif Ba verisi ve hesap kalır. Bu cihazdaki Elif Ba ilerlemesine dokunulmaz.",
    son: "Bu işlem geri alınamaz. Endless Mum aboneliği varsa Google Play'den ayrıca iptal edilmelidir.",
  },
  hesap: {
    dugme: "Hesabı tamamen sil",
    baslik: "Hesap tamamen silinsin mi?",
    aciklama: "Hesap, Elif Ba ve Endless Mum'daki bütün verisiyle birlikte silinir; bu cihazdaki Elif Ba ilerlemesi de silinir ve oturum kapanır.",
    son: "Bu işlem geri alınamaz. Endless Mum aboneliği varsa Google Play'den ayrıca iptal edilmelidir.",
  },
};

function hataBildir(r: SilmeSonucu) {
  toast.error(
    r.kurulmamis
      ? "Silinemedi: bu seçenek hesap sunucusunda henüz kurulmadı. Hiçbir şey silinmedi."
      : "Silinemedi: hesaba ulaşılamadı. Hiçbir şey silinmedi; internet bağlantısını kontrol edip yeniden deneyin.",
    { description: r.hata },
  );
}

export function HesapSilmeKarti() {
  const [acik, setAcik] = useState<Secenek | null>(null);
  const [mesgul, setMesgul] = useState(false);

  const sil = async (s: Secenek) => {
    setMesgul(true);
    const r = s === "hesap" ? await hesabiTamamenSil() : await uygulamaVerisiniSil(s);
    setMesgul(false);
    if (!r.ok) { hataBildir(r); return; }
    toast.success(
      s === "elifba" ? "Elif Ba verisi hesaptan ve bu cihazdan silindi."
        : s === "endlessmum" ? "Endless Mum verisi hesaptan silindi."
          : "Hesap silindi.",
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
            onClick={() => setAcik(s)}
            className="w-full rounded-xl border-2 border-destructive/30 bg-destructive/10 py-2 text-sm font-extrabold text-destructive disabled:opacity-60"
          >
            {METIN[s].dugme}
          </button>
        ))}
      </div>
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
