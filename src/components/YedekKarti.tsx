// ☁️ "İlerlemen kaybolmasın" kartı — kural ve gerekçe `lib/yedekKarti.ts`te.
// Oyun bitince, oyun DIŞI sayfada (ana sayfa / oyun listesi), hesapsız veliye. Google düğmesi veli
// kapısından geçer. Ekranı kaplamaz: alt menünün üstünde küçük bir şerit.
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { ParentGate } from "@/components/ParentGate";
import { googleIleGiris } from "@/lib/hesap";
import { NATIVE_AUTH_EVENT } from "@/lib/nativeAuth";
import { OYUN_SONUC_EVENT } from "@/lib/oyunSonucu";
import { getActiveStudentScope } from "@/data/srs";
import { kartGosterilsinMi, yedekKartiGosterildi, yedekKartiOku, yedekKartiOyunBitti, yedekKartiSonra } from "@/lib/yedekKarti";

export function YedekKarti() {
  const { session, loading } = useAuth();
  const { pathname } = useLocation();
  const [durum, setDurum] = useState(yedekKartiOku);
  const [kapi, setKapi] = useState(false);
  const [mesgul, setMesgul] = useState(false);

  // Hesapsızken biten oyunları say (rekor kaydı her oyun sonunda bu olayı yayar).
  useEffect(() => {
    const f = () => { if (!session) setDurum(yedekKartiOyunBitti()); };
    window.addEventListener(OYUN_SONUC_EVENT, f);
    return () => window.removeEventListener(OYUN_SONUC_EVENT, f);
  }, [session]);

  const goster = !loading && kartGosterilsinMi(durum, {
    girisli: !!session, ogrenci: !!getActiveStudentScope(), yol: pathname, simdi: Date.now(),
  });
  // Görüldüğü gün sayılır; dokunulmadan birkaç gün görülürse "Sonra" sayılıp kalkar (`yedekKarti.ts`).
  useEffect(() => {
    if (!goster) return;
    const yeni = yedekKartiGosterildi();
    setDurum((eski) => (JSON.stringify(eski) === JSON.stringify(yeni) ? eski : yeni));
  }, [goster]);

  // Uygulamada Google girişi tarayıcı sekmesinde biter; sonuç gelince (ya da hata olursa) düğme yeniden açılsın.
  useEffect(() => {
    const g = (e: Event) => {
      const d = (e as CustomEvent<{ ok: boolean; message?: string }>).detail;
      setMesgul(false);
      if (d && !d.ok) toast.error(d.message || "Google girişi tamamlanamadı.");
    };
    window.addEventListener(NATIVE_AUTH_EVENT, g);
    return () => window.removeEventListener(NATIVE_AUTH_EVENT, g);
  }, []);

  if (!goster && !kapi) return null;

  const yedekle = async () => {
    setKapi(false);
    setMesgul(true);
    const hata = await googleIleGiris();
    // Başarılıysa sayfa Google'a yönlenir; buraya yalnız hata dönerse gelinir.
    if (hata) { toast.error(`Google ile giriş açılamadı: ${hata}`); setMesgul(false); }
  };

  return (
    <>
      {goster && (
        <div
          className="fixed inset-x-0 z-40 px-3"
          style={{ bottom: "calc(4.25rem + env(safe-area-inset-bottom))" }}
          data-test="yedek-karti"
        >
          <div className="yuzey mx-auto flex max-w-xl flex-col gap-2 rounded-2xl border-2 border-primary/30 bg-card p-3 shadow-card">
            <p className="text-sm font-extrabold text-foreground">İlerlemen kaybolmasın</p>
            <p className="text-[11px] font-semibold leading-snug text-muted-foreground">
              Veli: Google hesabınla yedeklersen telefon değişse de kaldığı yerden sürer.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDurum(yedekKartiSonra())}
                className="tus tus-beyaz flex-1 rounded-xl px-3 py-2 text-sm font-bold"
              >
                Sonra
              </button>
              <button
                type="button"
                disabled={mesgul}
                onClick={() => setKapi(true)}
                className="tus tus-zumrut flex-[2] rounded-xl px-3 py-2 text-sm font-extrabold disabled:opacity-60"
              >
                Google ile yedekle
              </button>
            </div>
          </div>
        </div>
      )}
      <ParentGate
        open={kapi}
        onPass={() => { void yedekle(); }}
        onCancel={() => setKapi(false)}
        title="Veli misin?"
        aciklama="Google ile giriş yapılacak; ilerleme hesabına yedeklenir. Aynı hesap Endless Mum'da da geçer, iki oyunun verisi ayrı durur."
      />
    </>
  );
}
