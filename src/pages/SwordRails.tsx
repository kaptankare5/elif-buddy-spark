import { useEffect, useRef, useState } from "react";
import { GomuluPerde, GOMULU_YUK_SONRASI_MS, GOMULU_ZAMAN_ASIMI_MS } from "@/components/GomuluPerde";
import { Link } from "react-router-dom";
import { Maximize2, Minimize2 } from "lucide-react";
import { RouteHead } from "@/components/RouteHead";
import { oyunMetni } from "@/lib/aramaMetni";
import { primeAudio } from "@/lib/audio";
import { elifbaDili as getGameLang } from "./games/_ciftlikDil";
import { gomuluMesaj } from "./games/_gomuluSoru";
import { RAYLAR_ONEK, RAYLAR_OYUN_KIMLIGI, raylarSoruYoneticisi } from "./games/_raylarSoru";
import { useGameSession } from "@/hooks/useGameSession";
import { tamEkranAc, tamEkranKapat, tarayiciDestekler, tarayiciTamEkranda, yerelMi } from "@/lib/tamEkran";

// RAY KOŞUSU: birinci şahıs sonsuz koşu, ayrı depoda (`kosu-oyunu`) derlenir, paketi
// `public/games/sword-rails/` (`npm run build:gomulu` → dist-gomulu/index.html + assets/; kelime kayıtları YOK).
// Kabuk `SurvivalAcademy.tsx`'in kalıbı (iframe, hazır/hata, dispose, tam ekran, ses kilidi). Ortak kabuğa çıkarılmadı:
// Survival sayfasının köşe soru kutusu ve testleri ona özgü; canlı sayfaya bu dalda dokunmamak için ayrı sayfa (rapor S17).
// Soruyu bu sayfa kurar (`_raylarSoru.ts` → `_gomuluSoru.ts`): oyun yalnız şık kimliklerini ve kart resimlerini görür,
// harfin sesini (hoca kaydı) burası çalar, cevabı ilerlemeye "raylar" kimliğiyle burası yazar. Soru balonu ve "doğrusu" kartı oyunun içinde.
// Endless Mum'daki aynı adlı sayfanın Elif Ba uyarlaması. ⚠️ Paket `?hassas=1` ile açılır (dinî hassasiyet, `src/pages/games/CLAUDE.md`):
// doğru cevapta harf panosu patlamaz/dağılmaz, konfeti saçılmaz (parlayıp solar), yanlışta karartılmaz, efektler melodisiz, kalkan
// simgesinde artı biçimli süs yok. Bu parametre kaldırılmaz (bekçi: swordRails.test.tsx).

const KISA_YATAY = "(orientation: landscape) and (max-height: 520px)";
const M = gomuluMesaj(RAYLAR_ONEK);

function useKisaYatay(): boolean {
  const [kisa, setKisa] = useState(() => typeof window !== "undefined" && !!window.matchMedia?.(KISA_YATAY).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(KISA_YATAY);
    if (!mq) return;
    const degisti = () => setKisa(mq.matches);
    degisti();
    mq.addEventListener("change", degisti);
    return () => mq.removeEventListener("change", degisti);
  }, []);
  return kisa;
}

type GameWindow = Window & { endlessRaylar?: { ready: boolean; dispose: () => void } };

export default function SwordRails() {
  // Oyun süresi/oturum kaydı (anonim, yalnız onay verilmişse; `app: "elifba"` analytics.ts'te). Öbür oyunlar bunu `/oyunlar/:id`
  // rotasındaki `Game.tsx` → `TrackedGame` ile alıyor; bu sayfa kendi rotasında olduğu için oradan geçmiyor ve süre hiç yazılmıyordu.
  useGameSession(RAYLAR_OYUN_KIMLIGI);
  const frame = useRef<HTMLIFrameElement>(null);
  const yukSonrasi = useRef<ReturnType<typeof setTimeout>>();
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const en = getGameLang() === "en";
  const ad = en ? "Rails Runner" : "Ray Koşusu";
  const kabuk = useRef<HTMLElement>(null);
  const kisaYatay = useKisaYatay();
  const [tam, setTam] = useState(false);
  const [tamDestek, setTamDestek] = useState(yerelMi);

  useEffect(() => {
    setTamDestek(yerelMi() || tarayiciDestekler(kabuk.current));
    if (yerelMi()) void tamEkranAc(null).then(setTam);
    const esitle = () => { if (!yerelMi()) setTam(tarayiciTamEkranda()); };
    document.addEventListener("fullscreenchange", esitle);
    document.addEventListener("webkitfullscreenchange", esitle);
    return () => {
      document.removeEventListener("fullscreenchange", esitle);
      document.removeEventListener("webkitfullscreenchange", esitle);
      void tamEkranKapat();
    };
  }, []);

  const tamDegistir = async () => {
    if (tam) { await tamEkranKapat(); setTam(false); }
    else setTam(await tamEkranAc(kabuk.current));
    frame.current?.focus();
  };
  const kompakt = kisaYatay || tam;
  const tamDugmesi = tamDestek && (
    <button
      type="button"
      onClick={() => void tamDegistir()}
      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/15 text-white focus-visible:outline focus-visible:outline-2"
      aria-label={tam ? (en ? "Exit full screen" : "Tam ekrandan çık") : (en ? "Full screen" : "Tam ekran")}
      title={tam ? (en ? "Exit full screen" : "Tam ekrandan çık") : (en ? "Full screen" : "Tam ekran")}
      data-test="tam-ekran"
    >
      {tam ? <Minimize2 className="h-5 w-5" aria-hidden="true" /> : <Maximize2 className="h-5 w-5" aria-hidden="true" />}
    </button>
  );

  useEffect(() => {
    const gameWindow = frame.current?.contentWindow as GameWindow | null;
    const timer = setTimeout(() => setStatus("error"), GOMULU_ZAMAN_ASIMI_MS);
    const soruYon = raylarSoruYoneticisi((veri) => gameWindow?.postMessage(veri, window.location.origin));
    const receive = (event: MessageEvent) => {
      if (event.source !== gameWindow || event.origin !== window.location.origin) return;
      soruYon.mesaj(event.data);
      if (event.data?.type === M.hazir) {
        clearTimeout(timer);
        setStatus("ready");
      } else if (event.data?.type === M.hata) {
        clearTimeout(timer);
        setStatus("error");
      }
    };
    window.addEventListener("message", receive);
    if (gameWindow?.endlessRaylar?.ready) {
      clearTimeout(timer);
      setStatus("ready");
    }
    return () => {
      clearTimeout(timer);
      clearTimeout(yukSonrasi.current);
      soruYon.kapat();
      window.removeEventListener("message", receive);
      // ses, döngü ve WebGL bırakılır. React bu temizliği iframe DOM'dan çıktıktan sonra çalıştırır (oyunun pagehide'ı da
      // dispose'u bir kez çağırmış olabilir; ikinci çağrı boştur); oyunun hatası sayfayı düşürmesin.
      try { gameWindow?.endlessRaylar?.dispose(); } catch (e) { console.warn("Ray Koşusu: dispose", e); }
    };
  }, [attempt]);

  return (
    <main ref={kabuk} className="fixed inset-0 z-50 grid grid-rows-[auto_minmax(0,1fr)] bg-slate-950">
      <RouteHead title={oyunMetni("raylar").baslik} description={oyunMetni("raylar").aciklama} path="/oyunlar/raylar" />
      {kompakt ? <div aria-hidden="true" /> : (
        <header className="flex items-center gap-3 bg-slate-900 px-3 pb-2 text-white" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
          <Link to="/oyunlar" className="rounded-xl bg-white/15 px-3 py-2 text-sm font-bold focus-visible:outline focus-visible:outline-2">
            {en ? "← Games" : "← Oyunlar"}
          </Link>
          <h1 className="min-w-0 flex-1 truncate text-sm font-extrabold">{ad}</h1>
          {tamDugmesi}
        </header>
      )}
      <div className="relative min-h-0">
        <iframe
          key={attempt}
          ref={frame}
          src={`/games/sword-rails/index.html?dil=${en ? "en" : "tr"}&hassas=1`}
          title={ad}
          className="block h-full w-full border-0"
          allow="fullscreen; gamepad; autoplay"
          allowFullScreen
          onError={() => setStatus("error")}
          onLoad={() => {
            // Çerçeve yüklendi: paketin kodu ya çalıştı ya inemedi. Kısa sürede "hazır" gelmezse beklemenin anlamı yok.
            clearTimeout(yukSonrasi.current);
            yukSonrasi.current = setTimeout(() => setStatus((s) => (s === "loading" ? "error" : s)), GOMULU_YUK_SONRASI_MS);
            // Dokunuşlar oyunun belgesinde olur; kelime kaydı UYGULAMADA çaldığı için uygulamanın ses kilidini buradan da aç.
            const w = frame.current?.contentWindow;
            if (!w) return;
            for (const ad of ["pointerdown", "keydown", "touchstart"])
              w.addEventListener(ad, primeAudio, { capture: true, passive: true, once: true });
          }}
        />
        {kompakt && (
          // Yatay/tam ekranda başlığın yerine: sağ üst köşe (oyunun kalp ve altın satırı sol üstte; dişli gömülü pakette gizli)
          <div
            className="absolute z-20 flex flex-col gap-2"
            style={{ right: "max(0.5rem, env(safe-area-inset-right))", top: "max(0.5rem, env(safe-area-inset-top))" }}
            data-test="yuzen-dugmeler"
          >
            <Link
              to="/oyunlar"
              className="grid h-10 w-10 place-items-center rounded-xl bg-slate-900/60 text-lg font-bold text-white focus-visible:outline focus-visible:outline-2"
              aria-label={en ? "Back to games" : "Oyunlara dön"}
            >←</Link>
            {tamDugmesi && <div className="rounded-xl bg-slate-900/60">{tamDugmesi}</div>}
          </div>
        )}
        {status !== "ready" && (
          <GomuluPerde
            durum={status}
            simge="🚂"
            hazirlaniyor={en ? "Getting the train ready…" : "Tren hazırlanıyor…"}
            en={en}
            tekrar={() => { setStatus("loading"); setAttempt((n) => n + 1); }}
          />
        )}
      </div>
    </main>
  );
}
