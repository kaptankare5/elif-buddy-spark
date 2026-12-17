import { useEffect, useState } from "react";

/**
 * Kod bölünmesi sırasında görünen ara ekran.
 *
 * ⚠️ ÇOCUK "BOZULDU" SANMAMALI: boş beyaz ekran yerine uygulamanın kendi
 * rengiyle dönen bir halka duruyor. Capacitor'da paketler yerel diskten
 * geldiği için bu ekran çoğu zaman tek karelik; web'de yavaş bağlantıda büyük
 * oyunlarda (Çiftlik) on saniyeyi geçebiliyor (17 Aralık 2026 ölçümü), o zaman
 * yazı "sürüyor" der. Yeri ve halkası `index.html`'deki açılış perdesiyle
 * AYNIDIR (`#acilis`): biri öbürüne geçerken halka yer değiştirmesin. Birini
 * değiştirirsen öbürünü de değiştir.
 *
 * ⚠️ ART ARDA GELEN YÜKLEME EKRANLARI TEK BEKLEMEDİR: soğuk açılışta sırayla
 * üç ekran gelir (`index.html` perdesi → rota → oyun). Her biri kendi
 * sayacını baştan başlatırsa yazı "uzun sürdü"den "Yükleniyor"a geri döner ve
 * not çok geç çıkar. Bu yüzden beklemenin başı burada, bileşenin dışında tutulur.
 */
const UZUN_SURDU_MS = 8000;
/** Bir yükleme ekranı kalktıktan bu kadar kısa süre sonra gelen yenisi aynı beklemenin devamıdır. */
const ARA_MS = 1500;
let beklemeBasi = Math.round(performance.timeOrigin); // ilk bekleme sayfanın açılışında (index.html perdesiyle) başladı
let sonBitis = Date.now(); // bu dosya çalıştığında index.html perdesi kalkmak üzeredir
let acik = 0; // şu an ekranda duran yükleme ekranı sayısı (rota ekranı kalkmadan oyun ekranı çizilir)

function beklemeBasla(): number {
  const simdi = Date.now();
  if (acik === 0 && simdi - sonBitis > ARA_MS) beklemeBasi = simdi;
  return beklemeBasi;
}

export function SayfaYukleniyor() {
  const [uzun, setUzun] = useState(() => Date.now() - beklemeBasla() >= UZUN_SURDU_MS);
  useEffect(() => {
    const kalan = UZUN_SURDU_MS - (Date.now() - beklemeBasla());
    acik++;
    const t = kalan > 0 ? setTimeout(() => setUzun(true), kalan) : undefined;
    if (kalan <= 0) setUzun(true);
    return () => { clearTimeout(t); acik--; sonBitis = Date.now(); };
  }, []);
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4" aria-busy="true" role="status">
      <div className="flex flex-col items-center gap-4 text-center">
        <div
          className="h-12 w-12 animate-spin rounded-full border-[6px] border-primary/20 border-t-primary motion-reduce:[animation-duration:2.4s]"
          aria-hidden="true"
        />
        <span className="text-base font-bold text-muted-foreground">
          {uzun ? "Biraz uzun sürdü, hâlâ yükleniyor…" : "Yükleniyor…"}
        </span>
      </div>
    </div>
  );
}
