import { useEffect, useRef, useState } from "react";
import { GomuluPerde, GOMULU_ZAMAN_ASIMI_MS } from "@/components/GomuluPerde";
import { Link } from "react-router-dom";
import { Maximize2, Minimize2 } from "lucide-react";
import { RouteHead } from "@/components/RouteHead";
import { oyunMetni } from "@/lib/aramaMetni";
import { primeAudio } from "@/lib/audio";
import { elifbaDili as getGameLang } from "./games/_ciftlikDil";
import { gomuluMesaj } from "./games/_gomuluSoru";
import { RALLI_AD, RALLI_ILERLEME, RALLI_OLCUM, RALLI_ONEK, RALLI_OYUN_KIMLIGI, RALLI_YARISTA, RALLI_YUKLENIYOR, ralliAdresi, ralliBitisSuresi, ralliSoruYoneticisi } from "./games/_ralliSoru";
import { useGameSession } from "@/hooks/useGameSession";
import { oyunBitti } from "@/lib/oyunSonucu";
import { tamEkranAc, tamEkranKapat, tarayiciDestekler, tarayiciTamEkranda, tarayiciYatay, yatayTut, yerelMi } from "@/lib/tamEkran";

// RÜZGÂR RALLİSİ (`/oyunlar/ralli`): 3B araba yarışı; ayrı depoda derlenir, paketi `public/games/ralli/`. Kabuk `SwordRails.tsx`'in (Ray Koşusu)
// kalıbı: iframe, hazır/hata, dispose, tam ekran, ses kilidi. Soruyu bu sayfa kurar (`_ralliSoru.ts` → `_gomuluSoru.ts`): oyun yalnız şık
// kimliklerini ve kart resimlerini görür, harfin sesini (hoca kaydı) burası çalar, cevabı ilerlemeye "ralli" kimliğiyle burası yazar.
// ⚠️ Paket HASSAS derlemedir (dinî hassasiyet): müzik ve ezgi yok, harf levhası karartılmaz, sürücü Mim ya da başörtülü Elif.
// Kalıptan farkları:
//  · Oyun YATAY oynanır: uygulamada sayfa açıkken ekran yataya sabitlenir, tarayıcıda tam ekrandayken denenir.
//  · Yarış sürerken (`RALLI_YARISTA`) yüzen düğmeler gizlenir: oyun orada kendi duraklatma düğmesini ve haritasını çizer.
//  · Açılış yüzdesi perdede görünür (`RALLI_ILERLEME`); paketin kodu çalıştıysa kısa bekleme süresi uygulanmaz (`RALLI_YUKLENIYOR`).

/**
 * Çerçeve yüklendi ama paketin kodundan ses yok (paket inmedi): hata perdesi yaklaşık 10 sn'de gelir. Ortak süre (20 sn) burada uzun:
 * oyun, kodu çalışır çalışmaz haber verir (`RALLI_YUKLENIYOR`), yavaş cihaz bu süreye takılmaz.
 */
const RALLI_YUK_SONRASI_MS = 9_000;
const KISA_YATAY = "(orientation: landscape) and (max-height: 520px)";
const M = gomuluMesaj(RALLI_ONEK);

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

type GameWindow = Window & { endlessRalli?: { ready: boolean; dispose: () => void } };

export default function Ralli() {
  // Oyun süresi/oturum kaydı (anonim, yalnız onay verilmişse; `app: "elifba"` analytics.ts'te). Öbür oyunlar bunu `/oyunlar/:id`
  // rotasındaki `Game.tsx` → `TrackedGame` ile alıyor; bu sayfa kendi rotasında olduğu için oradan geçmiyor ve süre hiç yazılmıyordu.
  useGameSession(RALLI_OYUN_KIMLIGI);
  const frame = useRef<HTMLIFrameElement>(null);
  const yukSonrasi = useRef<ReturnType<typeof setTimeout>>();
  /** Paketin kodu çalıştığını bildirdi. */
  const calisti = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [oran, setOran] = useState(0);
  const [yarista, setYarista] = useState(false);
  const en = getGameLang() === "en";
  /** Sürücünün görünüşü açılışta bir kez okunur: çerçeve oyun sürerken yeniden yüklenmesin. */
  const [adres] = useState(() => ralliAdresi(en));
  const ad = en ? RALLI_AD.en : RALLI_AD.tr;
  const kabuk = useRef<HTMLElement>(null);
  const kisaYatay = useKisaYatay();
  const [tam, setTam] = useState(false);
  const [tamDestek, setTamDestek] = useState(yerelMi);

  useEffect(() => yatayTut(), []);

  // Sonuna kadar gidilen yarış: en iyi süre rekoru ve günlük seri (cevaplar ayrıca, tek tek yazılır).
  useEffect(() => {
    const olay = (e: Event) => {
      const sure = ralliBitisSuresi((e as CustomEvent).detail);
      if (sure !== null) oyunBitti(RALLI_OYUN_KIMLIGI, sure, { yon: "dusuk", birim: "sn" });
    };
    window.addEventListener(RALLI_OLCUM, olay);
    return () => window.removeEventListener(RALLI_OLCUM, olay);
  }, []);

  useEffect(() => {
    setTamDestek(yerelMi() || tarayiciDestekler(kabuk.current));
    if (yerelMi()) void tamEkranAc(null).then(setTam);
    const esitle = () => {
      if (yerelMi()) return;
      const acik = tarayiciTamEkranda();
      setTam(acik);
      void tarayiciYatay(acik);   // kilit yalnız tam ekrandayken alınabilir
    };
    document.addEventListener("fullscreenchange", esitle);
    document.addEventListener("webkitfullscreenchange", esitle);
    return () => {
      document.removeEventListener("fullscreenchange", esitle);
      document.removeEventListener("webkitfullscreenchange", esitle);
      void tarayiciYatay(false);
      void tamEkranKapat();
    };
  }, []);

  const tamDegistir = async () => {
    if (tam) { await tamEkranKapat(); setTam(false); }
    else setTam(await tamEkranAc(kabuk.current));
    frame.current?.focus();
  };
  const kompakt = kisaYatay || tam;
  /** Yüzen katman: yarış sürerken yok; açılışta ve hata perdesinde hep var (çıkış yolu kapanmasın). */
  const yuzen = kompakt && !(yarista && status === "ready");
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
    calisti.current = false;
    const timer = setTimeout(() => setStatus("error"), GOMULU_ZAMAN_ASIMI_MS);
    const soruYon = ralliSoruYoneticisi((veri) => gameWindow?.postMessage(veri, window.location.origin));
    const receive = (event: MessageEvent) => {
      if (event.source !== gameWindow || event.origin !== window.location.origin) return;
      soruYon.mesaj(event.data);
      if (event.data?.type === M.hazir) {
        clearTimeout(timer);
        setStatus("ready");
      } else if (event.data?.type === M.hata) {
        clearTimeout(timer);
        setStatus("error");
      } else if (event.data?.type === RALLI_YUKLENIYOR) {
        calisti.current = true;
        clearTimeout(yukSonrasi.current);
      } else if (event.data?.type === RALLI_ILERLEME) {
        const o = Number(event.data.oran);
        if (o >= 0 && o <= 1) setOran((e) => Math.max(e, o));
      } else if (event.data?.type === RALLI_YARISTA) setYarista(event.data.acik === true);
    };
    window.addEventListener("message", receive);
    if (gameWindow?.endlessRalli?.ready) {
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
      try { gameWindow?.endlessRalli?.dispose(); } catch (e) { console.warn("Rüzgâr Rallisi: dispose", e); }
    };
  }, [attempt]);

  return (
    <main ref={kabuk} className="fixed inset-0 z-50 grid grid-rows-[auto_minmax(0,1fr)] bg-slate-950">
      <RouteHead title={oyunMetni("ralli").baslik} description={oyunMetni("ralli").aciklama} path="/oyunlar/ralli" />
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
          src={adres}
          title={ad}
          className="block h-full w-full border-0"
          allow="fullscreen; gamepad; autoplay"
          allowFullScreen
          onError={() => setStatus("error")}
          onLoad={() => {
            // Çerçeve yüklendi: paketin kodu ya çalıştı (haberi gelir) ya inemedi. İkisi de gelmezse beklemenin anlamı yok.
            clearTimeout(yukSonrasi.current);
            if (!calisti.current) yukSonrasi.current = setTimeout(() => setStatus((s) => (s === "loading" ? "error" : s)), RALLI_YUK_SONRASI_MS);
            // Dokunuşlar oyunun belgesinde olur; kelime kaydı UYGULAMADA çaldığı için uygulamanın ses kilidini buradan da aç.
            const w = frame.current?.contentWindow;
            if (!w) return;
            for (const ad of ["pointerdown", "keydown", "touchstart"])
              w.addEventListener(ad, primeAudio, { capture: true, passive: true, once: true });
          }}
        />
        {yuzen && (
          // Yatay/tam ekranda başlığın yerine: sağ üst köşe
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
            simge="🏁"
            oran={oran}
            hazirlaniyor={en ? "Getting the cars ready…" : "Arabalar hazırlanıyor…"}
            en={en}
            tekrar={() => { setStatus("loading"); setOran(0); setYarista(false); setAttempt((n) => n + 1); }}
          />
        )}
      </div>
    </main>
  );
}
