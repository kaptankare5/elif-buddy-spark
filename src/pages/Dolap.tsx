// DOLAP — çocuk Parti karakterinin (Mim ya da başörtülü Elif) kıyafetini seçer (`src/lib/dolap.ts`).
//
// ⚠️ ÖĞRENEREK AÇILIR, GİYMEK BEDAVA (kullanıcı: "Elif Ba'da zaten parasız"): açık parçaya dokunmak onu GİYDİRİR ve
// kaydeder (ayrı "Giy" adımı yok: Endless Mum'da o adım yalnız Pro kapısı içindi). Kilitli parça sallanır.
// 🧕 Elif'te saç, saç rengi ve şapka sekmesi YOK; yerine başörtüsü rengi (`DOLAP_TURLERI`).
// ⚠️ OYUN SIRASINDA DOLAP YOK: giriş yalnız Oyunlar sayfasından ve Parti'nin başlangıç ekranından.
// ⚠️ OKUMADAN: döşemeler karakterin kendisidir (o parçayla); kilitli parça gri + kilit + küçük ilerleme çubuğu.
// Rota `/oyunlar/dolap`: ekran yazısı oyun diline uyar (`ekranYazisi`).
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Backpack, Check, GraduationCap, Lock, Palette, Scissors, Shirt } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { useStudents } from "@/lib/students";
import { oyuncuGorunumu, useKarakterSecimi } from "@/lib/karakter";
import { ekranYazisi } from "@/pages/games/_shared";
import {
  canliOnizleme, karakterResimleri, resimCiziciniBirak, UC_DORTTE_ARKA, UC_DORTTE_ON,
} from "@/pages/games/_dolapOnizleme";
import {
  acilmaSayisi, DOLAP_TUR_ADI, DOLAP_TURLERI, dolapAcildi, dolapGiy, dolapKaydiOku, gecerliSecim, gorunusTanimi, karakterParcalari,
  parcaAcikMi, parcaEsigi, varsayilanSecim,
  type DolapParca, type DolapSecim, type DolapTur, type Karakter,
} from "@/lib/dolap";
import { cn } from "@/lib/utils";

/** Sekme simgesi: lucide simgesi ya da (başörtüsü için) içerik emojisi. */
const SEKME_SIMGE: Record<DolapTur, typeof Shirt | string> = {
  kiyafet: Shirt, basortu: "🧕", sac: Scissors, sacRengi: Palette, baslik: GraduationCap, sirt: Backpack,
};

const hexCss = (n: number) => `#${n.toString(16).padStart(6, "0")}`;

/** Geri dönüş yalnız uygulamanın oyun sayfalarına (açık yönlendirme yok). */
function geriYolu(q: URLSearchParams): string {
  const g = q.get("geri") ?? "";
  return /^\/oyunlar(\/[a-z0-9-]+)?$/.test(g) ? g : "/oyunlar";
}

export default function Dolap() {
  const navigate = useNavigate();
  const [q] = useSearchParams();
  const { active } = useStudents();
  useKarakterSecimi();                      // karakter değişince sayfa yenilensin

  // 🧪 YALNIZ GELİŞTİRMEDE: `?karakter=mim|kiz`, `?ogrenilen=N` (kaydedilmez), `?dokum=1` (bütün parçalar).
  const dev = import.meta.env.DEV;
  const devKarakter = dev ? q.get("karakter") : null;
  const karakter: Karakter = devKarakter === "mim" || devKarakter === "kiz" ? devKarakter : oyuncuGorunumu();
  const devOgrenilen = dev && q.get("ogrenilen") != null ? Math.max(0, Number(q.get("ogrenilen")) || 0) : null;
  const dokum = dev && q.get("dokum") === "1";

  // Öğrenci değişince o çocuğun dolabı okunur (kayıt öğrenci başınadır).
  const kapsam = active?.id ?? "ben";
  // ⚠️ İLK ÇİZİMDE HAZIR: açılma sayısı 0'dan başlayınca ilk kare varsayılan görünüşle çiziliyor, sonra ikinci kez
  // çiziliyordu. Okuma ilk render'da (yazmadan) yapılır; yazan `dolapAcildi` efekttedir ve aynı sayıyı döndürür.
  const [kayit, setKayit] = useState(() => dolapKaydiOku());
  const [acilma, setAcilma] = useState(() => acilmaSayisi());
  useEffect(() => {
    setAcilma(dolapAcildi(karakter));
    setKayit(dolapKaydiOku());
  }, [kapsam, karakter]);
  const n = devOgrenilen ?? acilma;

  // Giyilen = oyunda görünen (kilitli parça süzülmüş). Seçimin METNİNE bağlı: kayıt yeniden okununca (aynı seçim)
  // yeni nesne doğmasın, önizleme ve döşemeler boşuna yeniden çizilmesin.
  const kayitSecim = JSON.stringify(kayit.secim[karakter] ?? {});
  const giyilen = useMemo<DolapSecim>(
    () => ({ ...varsayilanSecim(karakter), ...gecerliSecim(JSON.parse(kayitSecim) as DolapSecim, n, karakter) }),
    [kayitSecim, n, karakter],
  );

  const sekmeler = DOLAP_TURLERI[karakter];
  const [sekme, setSekme] = useState<DolapTur>("kiyafet");
  useEffect(() => { if (!sekmeler.includes(sekme)) setSekme("kiyafet"); }, [sekmeler, sekme]);
  const [sallanan, setSallanan] = useState<{ id: string; k: number } | null>(null);
  const [giydi, setGiydi] = useState(0);

  // ---- canlı önizleme ----
  const tuval = useRef<HTMLCanvasElement>(null);
  const onizleme = useRef<ReturnType<typeof canliOnizleme> | null>(null);
  useEffect(() => {
    if (!tuval.current || dokum) return;
    try { onizleme.current = canliOnizleme(tuval.current); } catch { onizleme.current = null; }
    return () => { onizleme.current?.birak(); onizleme.current = null; };
  }, [dokum]);
  useEffect(() => { onizleme.current?.goster(gorunusTanimi(giyilen, karakter)); }, [giyilen, karakter, dokum]);

  // ---- döşeme resimleri: o parça giyilene takılmış hâliyle karakterin kendisi ----
  const parcalar = useMemo(() => karakterParcalari(karakter).filter((p) => p.tur === sekme), [sekme, karakter]);
  const [resimler, setResimler] = useState<Record<string, string>>({});
  // Yalnız sekmenin DIŞINDAKİ seçimler döşemeyi değiştirir (aynı sekmede seçim değişince yeniden çizme).
  const disSecim = sekmeler.filter((t) => t !== sekme).map((t) => giyilen[t]).join("|");
  const giyilenRef = useRef(giyilen);
  giyilenRef.current = giyilen;
  useEffect(() => {
    if (dokum) return;
    const d = giyilenRef.current;
    const urls = karakterResimleri(parcalar.map((p) => gorunusTanimi({ ...d, [sekme]: p.id }, karakter)), {
      boy: 180, aci: sekme === "sac" || sekme === "sirt" ? UC_DORTTE_ARKA : UC_DORTTE_ON, tut: true, alcak: sekme === "kiyafet" && karakter === "kiz",
    });
    setResimler(Object.fromEntries(parcalar.map((p, i) => [p.id, urls[i] ?? ""])));
  }, [parcalar, sekme, karakter, dokum, disSecim]);
  // Döşeme çizicisinin tek bağlamı sayfa kapanınca bırakılır.
  useEffect(() => () => resimCiziciniBirak(), []);

  const sec = (p: DolapParca) => {
    if (!parcaAcikMi(p, n, karakter)) {
      setSallanan((s) => ({ id: p.id, k: (s?.k ?? 0) + 1 }));
      return;
    }
    if (giyilen[p.tur] === p.id) return;
    dolapGiy({ ...giyilen, [p.tur]: p.id }, karakter);
    setKayit(dolapKaydiOku());
    setGiydi((g) => g + 1);
  };

  if (dokum) return <DolapDokumu />;

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto max-w-md px-4 pb-10">
        <PageHeader title={ekranYazisi("Dolap", "Wardrobe")} onBack={() => navigate(geriYolu(q))} centered />

        <div className="relative h-[36vh] min-h-[220px] max-h-[330px] overflow-hidden rounded-3xl yuzey bg-sky-50">
          <canvas ref={tuval} className="h-full w-full" aria-label={ekranYazisi("Karakterin", "Your character")} />
          {giydi > 0 && (
            <span key={giydi} className="pointer-events-none absolute right-3 top-3 animate-juice-pop rounded-full bg-success p-2 text-success-foreground">
              <Check className="h-6 w-6" />
            </span>
          )}
        </div>

        <div className={cn("mt-4 grid gap-1.5", sekmeler.length === 3 ? "grid-cols-3" : "grid-cols-5")} role="tablist">
          {sekmeler.map((t) => {
            const Simge = SEKME_SIMGE[t];
            return (
              <button
                key={t}
                role="tab"
                aria-selected={sekme === t}
                onClick={() => setSekme(t)}
                className={cn("flex flex-col items-center gap-0.5 rounded-2xl py-2 tus tus-ince", sekme === t ? "tus-zumrut" : "tus-beyaz")}
              >
                {typeof Simge === "string"
                  ? <span className="text-2xl leading-none" aria-hidden>{Simge}</span>
                  : <Simge className="h-6 w-6" />}
                <span className="text-[10px] font-extrabold leading-tight">{ekranYazisi(DOLAP_TUR_ADI[t].tr, DOLAP_TUR_ADI[t].en)}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2.5" role="tabpanel">
          {parcalar.map((p) => {
            const acik = parcaAcikMi(p, n, karakter);
            const secili = giyilen[p.tur] === p.id;
            const esik = parcaEsigi(p, karakter);
            const oran = Number.isFinite(esik) && esik > 0 ? Math.min(1, n / esik) : 0;
            const ad = ekranYazisi(p.ad.tr, p.ad.en);
            return (
              <button
                key={p.id}
                onClick={() => sec(p)}
                aria-label={acik ? ad : `${ad} 🔒`}
                aria-pressed={secili}
                className={cn(
                  "relative flex flex-col items-center rounded-2xl p-1.5 tus tus-ince tus-beyaz",
                  // ⚠️ `.tus` gölgesi Tailwind halkasını (ring) eziyor: giyili parça dış çizgiyle işaretlenir
                  // (`KarakterSecimi.tsx` ile aynı).
                  secili && "outline outline-4 outline-offset-2 outline-emerald-600",
                )}
              >
                <div key={sallanan?.id === p.id ? sallanan.k : 0} className={cn("relative w-full", sallanan?.id === p.id && "animate-juice-shake")}>
                  {resimler[p.id]
                    ? <img src={resimler[p.id]} alt="" draggable={false} className={cn("aspect-square w-full", !acik && "opacity-40 grayscale")} />
                    : (
                      // WebGL yoksa: renk örneği + ad (döşeme boş kalmasın).
                      <div className={cn("flex aspect-square w-full flex-col items-center justify-center gap-1", !acik && "opacity-40")}>
                        <span className="h-10 w-10 rounded-full border-2 border-border" style={{ backgroundColor: hexCss(p.ornek) }} />
                        <span className="text-center text-[11px] font-extrabold leading-tight">{ad}</span>
                      </div>
                    )}
                  {resimler[p.id] && (p.tur === "sacRengi" || p.tur === "kiyafet" || p.tur === "basortu") && (
                    <span className="absolute bottom-1 left-1 h-4 w-4 rounded-full border-2 border-white" style={{ backgroundColor: hexCss(p.ornek) }} />
                  )}
                  {!acik && (
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="rounded-full bg-white/90 p-1.5"><Lock className="h-5 w-5 text-muted-foreground" /></span>
                    </span>
                  )}
                </div>
                {!acik && (
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
                    <div className="h-full rounded-full bg-success" style={{ width: `${Math.round(oran * 100)}%` }} />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}

/** 🧪 Geliştirme dökümü: Elif'in ve Mim'in BÜTÜN parçaları ayrı ayrı, yan yana (kullanıcı işaretlesin). */
function DolapDokumu() {
  const [satirlar, setSatirlar] = useState<{ baslik: string; resimler: { id: string; url: string }[] }[]>([]);
  useEffect(() => {
    const grup = (baslik: string, k: Karakter, tur: DolapTur, aci = UC_DORTTE_ON) => {
      const parcalar = karakterParcalari(k).filter((p) => p.tur === tur);
      const urls = karakterResimleri(parcalar.map((p) => gorunusTanimi({ [p.tur]: p.id }, k)), { boy: 160, aci });
      return { baslik, resimler: parcalar.map((p, i) => ({ id: p.id, url: urls[i] ?? "" })) };
    };
    setSatirlar([
      grup("Elif · kıyafet (önden)", "kiz", "kiyafet"),
      grup("Elif · kıyafet (arkadan)", "kiz", "kiyafet", UC_DORTTE_ARKA),
      grup("Elif · başörtüsü (önden)", "kiz", "basortu"),
      grup("Elif · başörtüsü (arkadan)", "kiz", "basortu", UC_DORTTE_ARKA),
      grup("Elif · çanta (arkadan)", "kiz", "sirt", UC_DORTTE_ARKA),
      grup("Mim · kıyafet (önden)", "mim", "kiyafet"),
      grup("Mim · saç (önden)", "mim", "sac"),
      grup("Mim · saç (arkadan)", "mim", "sac", UC_DORTTE_ARKA),
      grup("Mim · saç rengi", "mim", "sacRengi"),
      grup("Mim · başlık", "mim", "baslik"),
      grup("Mim · çanta (arkadan)", "mim", "sirt", UC_DORTTE_ARKA),
    ]);
  }, []);
  return (
    <div className="min-h-screen bg-sky-50 p-2">
      {satirlar.map((s) => (
        <div key={s.baslik} className="mb-1">
          <div className="text-[11px] font-extrabold">{s.baslik}</div>
          <div className="flex flex-wrap">
            {s.resimler.map((r) => (
              <figure key={r.id} className="m-0 w-[80px] text-center">
                <img src={r.url} alt="" className="h-[80px] w-[80px]" />
                <figcaption className="text-[10px] font-bold leading-none">{r.id.replace(/^[a-z]+-/, "")}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
