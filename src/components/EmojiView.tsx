import { useId, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { glifKaydirmaEm, glifOlcumAboneOl, glifOlcumSurumu } from "@/lib/glifOlcu";
import { ALTIGEN, cizimPikselleri, ozelYuzCoz, type CizimTanimi } from "@/lib/kartYuzu";

/**
 * Çizilmiş resim ("cizim:toprak") — satır içi SVG, 16×16 ızgara, 1 em kare.
 * Parçalar ve sıra tuvaldeki `cizimCiz` ile AYNI (`kartYuzu.ts`): gölge,
 * gövde, kırpılmış pikseller + alt karartma, çerçeve, ekler (filiz).
 * Kırpma kimliği `useId` ile: aynı ekranda birden çok kart olabilir.
 */
function CizimSvg({ cizim, className }: { cizim: CizimTanimi; className?: string }) {
  const kimlik = `cizim${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const { x, y, w, h, r } = cizim.govde;
  const t = cizim.cerceve.kalinlik;
  return (
    <svg
      viewBox="0 0 16 16"
      className={cn("inline-block", className)}
      style={{ width: "1em", height: "1em" }}
      data-cizim=""
      aria-hidden
    >
      <defs>
        <clipPath id={kimlik}>
          <rect x={x} y={y} width={w} height={h} rx={r} />
        </clipPath>
      </defs>
      <rect x={x} y={y + cizim.golge.dy} width={w} height={h} rx={r} fill={cizim.golge.renk} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={cizim.zemin} />
      <g clipPath={`url(#${kimlik})`}>
        {cizimPikselleri(cizim).map(([px, py, renk], i) => (
          <rect key={i} x={px} y={py} width={1.04} height={1.04} fill={renk} />
        ))}
        <rect x={x} y={y + h - cizim.alt.h} width={w} height={cizim.alt.h} fill={cizim.alt.renk} />
      </g>
      <rect
        x={x + t / 2} y={y + t / 2} width={w - t} height={h - t} rx={Math.max(0, r - t / 2)}
        fill="none" stroke={cizim.cerceve.renk} strokeWidth={t}
      />
      {cizim.ekler.map(([ex, ey, ew, eh, renk], i) => (
        <rect key={`e${i}`} x={ex} y={ey} width={ew} height={eh} fill={renk} />
      ))}
    </svg>
  );
}

// Renders an emoji or a special "badge" emoji marker.
// Supported markers:
//   "num:11:#f59e0b" -> colored square with the number inside (like keycap)
//   "rect:#f59e0b"   -> colored long rectangle (dikdörtgen)
//   "hex:#a855f7"    -> colored hexagon (altıgen)
// Otherwise renders the string as-is (normal emoji/text).
//
// ARAPÇA: değer Arap harfi içeriyorsa konu sayfalarıyla AYNI hat (font-arabic
// = Amiri Quran) + geniş satır kutusu (leading) uygulanır. Varsayılan dar
// leading'de ع/ح/ج gibi derin çanaklı harflerin altı kırpılıyordu ("harf tam
// gözükmüyor"); leading-[1.6] tüm glifi boyatır. Boyut/renk ebeveynden miras.
// \u kod noktası kaçışlarıyla: Arapça (U+0600-06FF) + Arapça Ek (U+0750-077F)
// + Arapça Genişletilmiş-A (U+08A0-08FF) + Sunum Biçimleri A (U+FB50-FDFF) +
// Sunum Biçimleri B (U+FE70-FEFC, BOM U+FEFF HARİÇ). Literal glif aralığı
// eslint "irregular whitespace" hatası veriyordu (U+FEFF BOM aralığa
// giriyordu) — kod noktası kaçışı hem güvenli hem net.
const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFC]/;

// Desteklenen işaretler:
//   "num:11:#f59e0b" -> içinde sayı olan renkli kare (keycap emoji gibi)
//   "rect:#f59e0b"   -> renkli uzun dikdörtgen
//   "hex:#a855f7"    -> renkli altıgen
//   "cizim:toprak"   -> çizilmiş piksel resim (SVG; `CIZIMLER`)
// Diğer her şey olduğu gibi çizilir (emoji, harf, hece).
// ⚠️ Ayrıştırma `lib/kartYuzu.ts`'te — TUVALE çizen kod da aynı işaretleri
// anlamak zorunda (`ozelYuzCiz`); iki ayrı ayrıştırıcı biri güncellenip öteki
// geride kalınca kodu ekrana basıyordu.
//
// ⚠️ MÜREKKEP ORTALAMASI BURADA (bkz. `glifOlcu.ts`). `line-height` satır
// KUTUSUNU büyütür ama mürekkebi ORTALAMAZ: bir dairenin ya da kutunun
// içindeki "g", "y", "Q" gibi alt uzantılı harfler ile emoji'lerin taban
// çizgisine göre dağılımı birbirinden çok farklı. Ölçülmeden çizildiklerinde
// kimi glif kutunun dışına taşar, kimi tepede asılı kalır. Kaydırma `em`
// cinsinden döndüğü için punto değişse de çalışır.
/**
 * `fit`: değeri SABİT BİR KUTUYA sığdırmak gerektiğinde (oyun taşları,
 * tepsi gözleri). Havuzda tek harfler de var, harekeli/med'li diziler de
 * (كَانَ gibi 4 glif) — hepsine aynı font boyutu verilince uzun olanlar
 * kutunun dışına taşıyordu. Ölçek ebeveynin font boyutuna GÖRECELİdir
 * (em), böylece kutu büyüdükçe harf de büyür.
 */
// Ölçekler TAHMİN DEĞİL: Amiri Quran'da canvas measureText ile gerçek mürekkep
// oranları ölçüldü (mürekkep yüksekliği ÷ font boyutu):
//   tek glif 0.70–0.96 (en derin ع), harekeli/şeddeli diziler 1.10–1.52 (رَبِّ).
// Genişlikte: tek glif ≤0.74, 5 glif ≤1.24 em.
// Buradaki k'lar, mürekkep kutunun ~%70'ini dolduracak biçimde seçildi:
// harf kutuyu dolduracak kadar büyük, ama kuyruğu kesilmeyecek kadar küçük.
function fitScale(value: string): number {
  const n = [...value].length;
  if (n <= 1) return 1.25;
  if (n === 2) return 0.95;
  if (n === 3) return 0.9;
  if (n <= 5) return 0.82;
  return 0.68;
}

export function EmojiView({ value, className, fit }: { value?: string; className?: string; fit?: boolean }) {
  /**
   * ⚠️ FONT GELİNCE YENİDEN ÇİZ. Ölçüm fontun yüklü olmasını gerektiriyor;
   * yüklenmeden çizilen glif YEDEK FONTLA hesaplanmış kaydırmayı ömür boyu
   * taşıyordu (ölçüldü: ح'ye −0.29 em uygulanmış, doğrusu −0.785 em → harf
   * kutunun 31 px altında). `glifOlcu` font hazır olunca sürümü artırıyor,
   * burada ona abone olup bir kez yeniden çiziyoruz.
   * Kanca KOŞULSUZ çağrılır (kancalar erken dönüşten önce gelmeli).
   */
  useSyncExternalStore(glifOlcumAboneOl, glifOlcumSurumu, () => 0);

  if (!value) return null;

  if (ARABIC_RE.test(value)) {
    /**
     * ⚠️ MÜREKKEP ORTALAMASI (bkz. `glifOlcu.ts`). `leading` satır kutusunu
     * büyütür ama mürekkebi ORTALAMAZ; Arapçada mürekkebin taban çizgisine
     * göre dağılımı harften harfe uçurum kadar değişiyor.
     *
     * ⚠️ ÖLÇÜLDÜ (`tools/perf/glifKutu.mjs`, gerçek Amiri Quran, Uzay
     * Savaşı'nın 56px dairesi + 34px punto): mürekkebin merkezi dairenin
     * merkezinden **9.8 px'e kadar AŞAĞIDA** kalıyordu ve **37 glifin
     * 17'si diskin dışına taşıyordu** (en derin 15.3 px) — kullanıcı
     * "ayın, ha gibi harflerin alt kısımları beyaz yuvarlağın dışına
     * çıkıyor" diye bildirdi. Mürekkep ortalanınca taşma 0.
     *
     * ⚠️ Ölçüt DAİRE, kutu değil: daire alta doğru daralıyor, geniş bir
     * çanak kutunun içinde ama diskin dışında kalabiliyor.
     */
    const kaydirma = glifKaydirmaEm(value);
    return (
      <span
        dir="rtl"
        className={cn(
          "font-arabic inline-block",
          // fit modunda leading ölçülen en derin mürekkebi (1.52) rahat
          // kapsar; kutuda `overflow-hidden` KULLANMA — ح ج ع gibi harflerin
          // kuyruğu kesilip "harfin yarısı görünmüyor" hâline geliyor.
          fit ? "leading-[1.7] max-w-full whitespace-nowrap" : "leading-[1.6]",
          className,
        )}
        style={{
          ...(fit ? { fontSize: `${fitScale(value)}em` } : null),
          transform: `translateY(${kaydirma.toFixed(4)}em)`,
        }}
      >
        {value}
      </span>
    );
  }

  const ozel = ozelYuzCoz(value);
  if (ozel?.tur === "num") {
    // ⚠️ ÇAĞIRANIN PUNTO SINIFI DIŞ KATMANDA, çipin ölçüsü İÇ KATMANDA.
    // Eskiden ikisi aynı öğedeydi: `className="text-3xl"` + satır içi
    // `fontSize: 0.78em` — satır içi stil sınıfı EZİYOR, çip `text-3xl`
    // yerine EBEVEYNİN puntosuna (16px) göre çiziliyordu. ÖLÇÜLDÜ (konu
    // sayfası, 412px): 7️⃣ ~36px, "11" çipi ~13px — 11-20 sayılar Konu,
    // Flashcard ve oyun şıklarında minicikti. Bekçi: `kartYuzu.test.ts`.
    return (
      <span
        className={cn("inline-flex items-center justify-center leading-none", className)}
      >
        <span
          className="inline-flex aspect-square items-center justify-center rounded-[0.2em] font-black text-white"
          style={{
            backgroundColor: ozel.renk,
            // ⚠️ 0.92 em, 0.78 DEĞİL: 1-10 tuş kapağı emojisi (7️⃣) ~1.05 em'lik
            // gövde çiziyor; 0.78'lik çip 11'den sonra kartları gözle görülür
            // biçimde küçültüyordu (100px puntoda 7️⃣ ~105px, çip 78px).
            // 1 em'i aşmaz — emojiye göre boyutlanmış kutulara sığar.
            width: "0.92em",
            height: "0.92em",
            boxShadow: "inset 0 -0.075em 0 rgba(0,0,0,0.25)",
          }}
        >
          <span style={{ fontSize: "0.55em", lineHeight: 1 }}>{ozel.sayi}</span>
        </span>
      </span>
    );
  }

  if (ozel?.tur === "rect") {
    return (
      <span
        className={cn("inline-block rounded-[0.15em]", className)}
        style={{
          backgroundColor: ozel.renk,
          width: "1em",
          height: "0.5em",
          boxShadow: "inset 0 -0.05em 0 rgba(0,0,0,0.2)",
        }}
        aria-hidden
      />
    );
  }

  if (ozel?.tur === "hex") {
    return (
      <svg
        viewBox="0 0 100 100"
        className={cn("inline-block", className)}
        style={{ width: "1em", height: "1em" }}
        aria-hidden
      >
        <polygon
          points={ALTIGEN.map(([x, y]) => `${x},${y}`).join(" ")}
          fill={ozel.renk}
          stroke="rgba(0,0,0,0.18)"
          strokeWidth="3"
        />
      </svg>
    );
  }

  if (ozel?.tur === "cizim") return <CizimSvg cizim={ozel.cizim} className={className} />;

  const kaydirma = glifKaydirmaEm(value);
  return (
    <span
      className={cn(
        "inline-block",
        fit ? "max-w-full whitespace-nowrap leading-[1.15]" : "leading-[1.15]",
        className,
      )}
      style={{
        ...(fit ? { fontSize: `${fitScale(value)}em` } : null),
        transform: `translateY(${kaydirma.toFixed(4)}em)`,
      }}
    >
      {value}
    </span>
  );
}
