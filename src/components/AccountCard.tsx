// 🔑 Ayarlar → Hesap ve yedek (21 Aralık 2026). Hesap isteğe bağlı, Google (ayar açıksa Apple da), Endless Mum ile ortak
// (veriler ayrı). "Yedekle" burada HEP durur (yedek kartı en çok 3 kez çıkar, bu kart her zaman).
// Durum satırı gerçeği söyler: hesapta mı, yalnız cihazda mı, bağlantı yok mu (`bulutIlerleme.ts`).
import { useEffect, useState } from "react";
import { LogOut, UserCircle2, CloudUpload } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { ParentGate } from "@/components/ParentGate";
import { bulutDinle, bulutDurumu, esitle, silmeSuruyor, tempoHataTuru } from "@/lib/bulutIlerleme";
import { appleIleGiris, cikisOncesiGonder, googleIleGiris } from "@/lib/hesap";
import { NATIVE_AUTH_EVENT, SAGLAYICI_ADI, girisHataMetni, type GirisSaglayici, type GirisSonucu } from "@/lib/nativeAuth";
import { appleGirisAcik } from "@/lib/platformMagaza";
import { AppleGirisDugmesi } from "@/components/AppleGirisDugmesi";
import { bekleyenKarar, kararDinle } from "@/lib/yerelSahip";
import { sahipSorusunuAc } from "@/lib/sahipSorusu";
import { useStudents } from "@/lib/students";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const KAYIT_ADI: Record<string, string> = {
  kayit_ciftlik: "Harf Çiftliği kaydı", kayit_rekor: "rekorlar", kayit_yildiz: "bölüm yıldızları", kayit_bolum: "açılan bölümler",
};

function BulutSatiri() {
  const [, tazele] = useState(0);
  const { active } = useStudents();
  useEffect(() => bulutDinle(() => tazele((n) => n + 1)), []);
  useEffect(() => kararDinle(() => tazele((n) => n + 1)), []);
  const d = bulutDurumu();
  let metin: string;
  const karar = !!bekleyenKarar();
  if (karar) metin = "Bu cihazdaki ilerleme başka bir hesaba ait; karar verilene kadar yedekleme bekliyor.";
  else if (active) metin = `${active.name} seçili: öğrenci ilerlemesi yalnız bu cihazda tutulur, hesaba gitmez.`;
  else if (d.hata) metin = "Hesaba ulaşılamadı. İlerleme cihazda duruyor, internet gelince gönderilir.";
  else if (d.sonEsitleme) {
    const saat = new Date(d.sonEsitleme).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
    metin = `İlerleme hesabında yedekli · son yedek ${saat}`;
  } else metin = "Yedekleniyor…";
  const tempoTur = !active && !d.hata ? tempoHataTuru(d.tempoHata) : null;
  return (
    <>
      <p className="mt-2 text-[11px] font-semibold leading-snug text-muted-foreground" data-test="bulut-durum">
        {metin}
        {/* "Şimdilik sonra" denen hesap sorusu burada bekler (`HesapSahibiSorusu`). */}
        {karar && (
          <>{" "}<button type="button" className="font-extrabold text-primary underline" onClick={sahipSorusunuAc}>Şimdi seç</button></>
        )}
      </p>
      {d.buyukKayit.length > 0 && (
        <p className="mt-1.5 rounded-lg bg-muted px-2 py-1.5 text-[11px] font-semibold leading-snug text-foreground">
          {d.buyukKayit.map((t) => KAYIT_ADI[t] ?? t).join(", ")} hesaba sığmayacak kadar büyük; yalnız bu cihazda duruyor.
        </p>
      )}
      {tempoTur && (
        <p className="mt-1.5 rounded-lg bg-muted px-2 py-1.5 text-[11px] font-semibold leading-snug text-foreground">
          {tempoTur === "kurulum"
            ? "Oyun kayıtları ve atlanan konular hesaba yazılamıyor: hesap sunucusunda kurulum eksik. Öğrenilen harfler yine yedekleniyor."
            : "Oyun kayıtları şu an hesaba gönderilemedi; kendiliğinden yeniden denenecek."}
        </p>
      )}
    </>
  );
}

const KARAR_METNI = "Önce bu cihazdaki ilerlemenin hangi hesaba ait olduğu sorusunu cevaplayın.";

export function AccountCard() {
  const { session, signOut } = useAuth();
  const { active } = useStudents();
  /** Kapıdan sonra başlayacak giriş; kapı kapalıyken null. */
  const [kapi, setKapi] = useState<GirisSaglayici | null>(null);
  // Apple 4.8: Google girişi varsa Apple da sunulur. Ayar kapalıyken metin ve düğmeler eskisi gibi.
  const apple = appleGirisAcik();
  const [cikisSor, setCikisSor] = useState(false);
  /** Çıkıştan önce son ilerleme neden gönderilemedi: öğrenci seçili mi, hesaba mı ulaşılamadı. */
  const [gonderilemedi, setGonderilemedi] = useState<null | "ogrenci" | "ag">(null);
  const [mesgul, setMesgul] = useState(false);
  // Silme sürerken çıkış kapalı (Endless Mum `47d04afe`): oturum kapanırsa silme yarıda bilgisini yitirir.
  const [, tazele] = useState(0);
  useEffect(() => bulutDinle(() => tazele((n) => n + 1)), []);
  const siliniyor = silmeSuruyor();

  // Uygulamada giriş (Google ya da Apple) tarayıcı sekmesinde biter; sonuç gelince (ya da hata olursa) düğme yeniden açılsın.
  useEffect(() => {
    const g = (e: Event) => {
      const d = (e as CustomEvent<GirisSonucu>).detail;
      setMesgul(false);
      if (d && !d.ok) toast.error(girisHataMetni(d));
    };
    window.addEventListener(NATIVE_AUTH_EVENT, g);
    return () => window.removeEventListener(NATIVE_AUTH_EVENT, g);
  }, []);

  const yedekle = async (saglayici: GirisSaglayici) => {
    setKapi(null);
    setMesgul(true);
    const hata = await (saglayici === "apple" ? appleIleGiris() : googleIleGiris());
    if (hata) { toast.error(`${SAGLAYICI_ADI[saglayici]} ile giriş açılamadı: ${hata}`); setMesgul(false); }
  };
  const simdiYedekle = async () => {
    // Yedekleme bu iki durumda BİLEREK durur; "ulaşılamadı" demek yanlış olur.
    if (bekleyenKarar()) { toast.error(KARAR_METNI); return; }
    if (active) {
      toast.error(`${active.name} seçili: öğrenci ilerlemesi hesaba gitmez. Velinin ilerlemesini yedeklemek için önce öğrenci seçimini kaldırın.`);
      return;
    }
    setMesgul(true);
    const ok = await esitle();
    setMesgul(false);
    if (ok && bulutDurumu().buyukKayit.length) toast.success("İlerleme yedeklendi. Yalnız çok büyük olan bir oyun kaydı hesaba sığmadı, bu cihazda duruyor.");
    else if (ok) toast.success("İlerleme hesaba yedeklendi.");
    else toast.error("Şu an hesaba ulaşılamadı. İlerleme cihazda duruyor, internet gelince gönderilir.");
  };
  // İnternet yoksa da oturum bu cihazda kapanır (`lib/cikis.ts`); o da olmazsa söylenir.
  const cikisYap = async () => {
    setGonderilemedi(null);
    if (silmeSuruyor()) return; // "gönderilemedi" sorusu silmeden önce açılmış olabilir
    if (!(await signOut())) toast.error("Çıkış yapılamadı. Uygulamayı kapatıp yeniden deneyin.");
  };
  const cik = async () => {
    setCikisSor(false);
    if (silmeSuruyor()) return;
    // Hesap sorusu bekliyorsa bu hesaba gönderilecek bir şey yok (cihazdaki veri başka hesabın): doğrudan çık.
    if (bekleyenKarar()) { await cikisYap(); return; }
    if (active) { setGonderilemedi("ogrenci"); return; }
    setMesgul(true);
    const ok = await cikisOncesiGonder();
    setMesgul(false);
    if (ok) await cikisYap();
    else setGonderilemedi("ag");
  };

  return (
    <div className="mb-3 rounded-2xl border-2 border-primary/30 bg-card p-4 shadow-card" data-test="hesap-karti">
      <div className="flex items-center gap-3">
        <UserCircle2 className="h-9 w-9 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-extrabold">Hesap ve yedek</h3>
          {session ? (
            <p className="truncate text-xs text-muted-foreground">{session.user.email}</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              {apple
                ? "İlerleme yalnız bu cihazda. Hesabınla yedeklersen telefon değişse de kaybolmaz."
                : "İlerleme yalnız bu cihazda. Google ile yedeklersen telefon değişse de kaybolmaz."}
            </p>
          )}
        </div>
      </div>

      {session ? (
        <>
          <BulutSatiri />
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={mesgul}
              onClick={() => { void simdiYedekle(); }}
              className="tus tus-zumrut flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold disabled:opacity-60"
            >
              <CloudUpload className="h-4 w-4" /> Şimdi yedekle
            </button>
            <button
              type="button"
              disabled={mesgul || siliniyor}
              onClick={() => setCikisSor(true)}
              className="tus tus-beyaz flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-extrabold disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" /> Çıkış
            </button>
          </div>
          {siliniyor && (
            <p className="mt-2 text-[11px] font-bold text-muted-foreground" role="status" data-test="cikis-siliniyor">
              Siliniyor… Bitince çıkış yapabilirsin.
            </p>
          )}
        </>
      ) : (
        <>
          <button
            type="button"
            disabled={mesgul}
            onClick={() => setKapi("google")}
            className="tus tus-zumrut mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-extrabold disabled:opacity-60"
            data-test="yedekle-google"
          >
            <CloudUpload className="h-4 w-4" /> Google ile yedekle
          </button>
          {apple && <AppleGirisDugmesi className="mt-2" disabled={mesgul} onClick={() => setKapi("apple")} />}
          <p className="mt-2 text-[11px] leading-snug text-muted-foreground">
            Hesap Endless Mum ile ortaktır; iki oyunun ilerlemesi hesapta ayrı durur, birbirine karışmaz.
            Hesap zorunlu değil.
          </p>
        </>
      )}

      <ParentGate
        open={kapi !== null}
        onPass={() => { if (kapi) void yedekle(kapi); }}
        onCancel={() => setKapi(null)}
        title="Veli misin?"
        aciklama={`${SAGLAYICI_ADI[kapi ?? "google"]} ile giriş yapılacak; ilerleme hesabına yedeklenir.`}
      />

      <AlertDialog open={cikisSor} onOpenChange={setCikisSor}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Çıkış yapılsın mı?</AlertDialogTitle>
            <AlertDialogDescription>
              Önce son ilerleme hesaba gönderilir. İlerleme bu cihazda da kalır; tekrar giriş yapınca kaldığın yerden sürer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Vazgeç</AlertDialogCancel>
            <AlertDialogAction onClick={() => { void cik(); }}>Evet, çıkış yap</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={gonderilemedi !== null} onOpenChange={(v) => { if (!v) setGonderilemedi(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Son ilerleme gönderilemedi</AlertDialogTitle>
            <AlertDialogDescription>
              {gonderilemedi === "ogrenci"
                ? "Öğrenci seçiliyken yedekleme durur, velinin son ilerlemesi gönderilmemiş olabilir. Önce öğrenci seçimini kaldırırsan gönderilir. Çıkarsan ilerleme bu cihazda kalır ve bu hesapla yeniden girince gönderilir."
                : "Hesaba şu an ulaşılamıyor. Çıkarsan ilerleme bu cihazda kalır ve bu hesapla yeniden girince gönderilir."}{" "}
              Bu cihazda başka bir hesap açılırsa, o ilerleme gönderilene kadar ayrı tutulamaz.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekle</AlertDialogCancel>
            <AlertDialogAction onClick={() => { void cikisYap(); }}>Yine de çık</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
