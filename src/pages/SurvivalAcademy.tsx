import { useEffect, useRef, useState } from "react";
import { GomuluPerde, GOMULU_YUK_SONRASI_MS, GOMULU_ZAMAN_ASIMI_MS } from "@/components/GomuluPerde";
import { Link } from "react-router-dom";
import { Maximize2, Minimize2 } from "lucide-react";
import { RouteHead } from "@/components/RouteHead";
import { oyunMetni } from "@/lib/aramaMetni";
import { primeAudio } from "@/lib/audio";
import { elifbaDili as getGameLang } from "./games/_ciftlikDil";
import { survivalSoruYoneticisi, type SoruDurumu } from "./games/_survivalSoru";
import { tamEkranAc, tamEkranKapat, tarayiciDestekler, tarayiciTamEkranda, yerelMi } from "@/lib/tamEkran";
import { DOLAP_OLAY } from "@/lib/dolap";
import { KARAKTER_OLAY } from "@/lib/karakter";
import { STUDENT_EVENT } from "@/lib/students";
import { survivalGorunusunuYaz } from "@/lib/survivalGorunus";

/** Yatay telefon: ekranın yüksekliği ~300 px'e iniyor; üstteki 52 px'lik başlık
 * oyun alanının altıda birini yiyordu. Bu durumda başlık gizlenir, yerine sol üstte
 * iki küçük yüzen düğme durur. Oyunun kendi HUD'ı da aynı eşiği kullanıyor (hud.ts). */
const KISA_YATAY = "(orientation: landscape) and (max-height: 520px)";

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

type GameWindow = Window & {
  endlessSurvival?: { ready: boolean; dispose: () => void };
};

/** Separate document keeps the imported game's CSS, Three.js and input isolated.
 * Its assets are bundled locally for Capacitor/offline use. Questions (🌳 tree,
 * 🧨 dynamite) are asked through `_survivalSoru.ts`: the game asks, this page
 * picks the card with the shared SRS rules, plays its sound and records the answer. */
export default function SurvivalAcademy() {
  const frame = useRef<HTMLIFrameElement>(null);
  const yukSonrasi = useRef<ReturnType<typeof setTimeout>>();
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const en = getGameLang() === "en";
  const [soru, setSoru] = useState<SoruDurumu | null>(null);
  const yonetici = useRef<ReturnType<typeof survivalSoruYoneticisi> | null>(null);
  const kabuk = useRef<HTMLElement>(null);
  const kisaYatay = useKisaYatay();
  const [tam, setTam] = useState(false);
  const [tamDestek, setTamDestek] = useState(yerelMi);

  // 🧱 Elif Ba dolabındaki kıyafetin rengi Survival'ın karakterine geçer (`lib/survivalGorunus.ts`; Elif'te başörtüsü de,
  // saç ve başlık asla): oyun açılırken ve dolap, karakter ya da öğrenci değişince yazılır; oyun `storage` olayıyla hemen giyer.
  useEffect(() => {
    survivalGorunusunuYaz();
    const olaylar = [DOLAP_OLAY, KARAKTER_OLAY, STUDENT_EVENT];
    for (const o of olaylar) window.addEventListener(o, survivalGorunusunuYaz);
    return () => { for (const o of olaylar) window.removeEventListener(o, survivalGorunusunuYaz); };
  }, []);

  // Tam ekran: uygulamada (Capacitor) oyuna girince kendiliğinden açılır — dokunuş
  // gerekmiyor; tarayıcıda ancak düğmeyle (Fullscreen API dokunuş ister).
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
    // Odak düğmede kalırsa oyunun klavye kısayolları (boşluk, WASD) düğmeye gider.
    frame.current?.focus();
  };
  // Başlık yalnız bol yer varken: yatay telefonda ya da tam ekranda yüzen düğmeler.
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
    const soruYon = survivalSoruYoneticisi({
      gonder: (veri) => gameWindow?.postMessage(veri, window.location.origin),
      durum: setSoru,
    });
    yonetici.current = soruYon;
    const receive = (event: MessageEvent) => {
      if (event.source !== gameWindow || event.origin !== window.location.origin) return;
      soruYon.mesaj(event.data);
      if (event.data?.type === "endlessmum:survival-ready") {
        clearTimeout(timer);
        setStatus("ready");
      } else if (event.data?.type === "endlessmum:survival-error") {
        clearTimeout(timer);
        setStatus("error");
      }
    };
    window.addEventListener("message", receive);
    // Also handles a cached document that finished before the effect attached.
    if (gameWindow?.endlessSurvival?.ready) {
      clearTimeout(timer);
      setStatus("ready");
    }
    return () => {
      clearTimeout(timer);
      clearTimeout(yukSonrasi.current);
      soruYon.kapat();
      yonetici.current = null;
      setSoru(null);
      window.removeEventListener("message", receive);
      // Synchronous disposal saves the world before React removes the iframe.
      gameWindow?.endlessSurvival?.dispose();
    };
  }, [attempt]);

  return (
    <main ref={kabuk} className="fixed inset-0 z-50 grid grid-rows-[auto_minmax(0,1fr)] bg-slate-950">
      <RouteHead title={oyunMetni("survival").baslik} description={oyunMetni("survival").aciklama} path="/oyunlar/survival" />
      {kompakt ? <div aria-hidden="true" /> : (
        <header className="flex items-center gap-3 bg-slate-900 px-3 pb-2 text-white" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
          <Link to="/oyunlar" className="rounded-xl bg-white/15 px-3 py-2 text-sm font-bold focus-visible:outline focus-visible:outline-2">
            {en ? "← Games" : "← Oyunlar"}
          </Link>
          <h1 className="min-w-0 flex-1 truncate text-sm font-extrabold">Doğada Elifbâ</h1>
          {tamDugmesi}
        </header>
      )}
      <div className="relative min-h-0">
        <iframe
          key={attempt}
          ref={frame}
          src="/games/survival-academy/index.html?ev=elifba"
          title="Doğada Elifbâ — Blok Dünyası"
          className="block h-full w-full border-0"
          allow="fullscreen; gamepad; autoplay"
          allowFullScreen
          onError={() => setStatus("error")}
          onLoad={() => {
            // Çerçeve yüklendi: paketin kodu ya çalıştı ya inemedi. Kısa sürede "hazır" gelmezse beklemenin anlamı yok.
            clearTimeout(yukSonrasi.current);
            yukSonrasi.current = setTimeout(() => setStatus((s) => (s === "loading" ? "error" : s)), GOMULU_YUK_SONRASI_MS);
            // Dokunuşlar oyunun belgesinde olur, uygulamanın ses kilidi (installAudioUnlock)
            // onları görmez; soru kaydı UYGULAMADA çaldığı için kilidi buradan da aç.
            const w = frame.current?.contentWindow;
            if (!w) return;
            for (const ad of ["pointerdown", "keydown", "touchstart"])
              w.addEventListener(ad, primeAudio, { capture: true, passive: true, once: true });
          }}
        />
        {kompakt && (
          // Yatay/tam ekranda başlığın yerine: sol üst köşe oyunda boş (joystick sol altta,
          // HUD düğmeleri sağ üstte). Yarı saydam — dünyayı örtmesin.
          <div
            className="absolute z-20 flex flex-col gap-2"
            style={{ left: "max(0.5rem, env(safe-area-inset-left))", top: "max(0.5rem, env(safe-area-inset-top))" }}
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
        {soru && (
          <div
            className={`absolute ${kompakt ? "left-14" : "left-2"} top-2 z-10 flex max-w-[min(20rem,calc(100%-1rem))] items-center gap-2 rounded-2xl border-2 border-white/30 bg-slate-900/85 p-2 pr-3 text-white shadow-lg`}
            role="status"
            aria-live="polite"
          >
            {soru.sonuc === null ? (
              <>
                <button
                  type="button"
                  onClick={() => yonetici.current?.tekrarDinlet()}
                  className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-amber-400 text-2xl text-slate-900 active:scale-95 ${soru.sesYok ? "animate-pulse ring-4 ring-white" : ""}`}
                  aria-label={en ? "Listen again" : "Tekrar dinle"}
                >🔊</button>
                <div className="min-w-0 text-sm font-extrabold leading-tight">
                  <div>{soru.tur === "agac" ? "🌳 " : "🐾 "}{en ? "Which one?" : "Hangisi?"}</div>
                  <div className="text-xs font-bold text-white/75">
                    {soru.sesYok ? (en ? "👈 Tap to hear the question" : "👈 Soruyu duymak için dokun") : soru.tur === "agac"
                      ? (en ? "Break the right card: the whole tree falls!" : "Doğru kartı kır: bütün ağaç yıkılır!")
                      : (en ? "Find the right mole: it digs a big hole!" : "Doğru köstebeği bul: toprağı kazar!")}
                  </div>
                </div>
              </>
            ) : (
              <div className="px-2 py-1 text-base font-extrabold">
                {soru.sonuc === "dogru" ? (en ? "✅ Correct!" : "✅ Doğru!") : (en ? "❌ Not this one" : "❌ Bu değildi")}
              </div>
            )}
          </div>
        )}
        {status !== "ready" && (
          <GomuluPerde
            durum={status}
            simge="🏕️"
            hazirlaniyor={en ? "Preparing your world…" : "Dünyan hazırlanıyor…"}
            en={en}
            tekrar={() => { setStatus("loading"); setAttempt((n) => n + 1); }}
          />
        )}
      </div>
    </main>
  );
}
