// 🛗 KAT SEÇME EKRANI — B1 DÜĞME PANELİ (kalıcı).
//
// Kullanıcı (24 Kasım 2026) örnekleri denedi ve seçti: *"Fotoğrafta verdiğim A2'ye B1 olsun"* — kat seçme ekranı
// gerçek asansörün düğme paneli: yuvarlak pirinç düğmeler, üstte kat göstergesi. Yazı yok, sayı ve ikon var (bkz.
// "oyunda az yazı"): ulaşılan duraklar (1. kat + ulaşılmış her 5'in katı) basılır, en derin açık durak parlayıp atar,
// gidilmemiş duraklar gri ve kilitli, bulunduğun kat yeşil halkalı. Madenin içindeyken altta 🏡⬆️ (ön salona çık).
// 24 Kasım 2026 (kullanıcı): "kaldığın kat" (ör. 17) düğmesi KALKTI — durağa varmayan son açık duraktan başlar.
// Aynı gün sonra: *"Asansör 5 katta bir olsun … asansör çeşmede olur"* → duraklar 1, 5, 10, 15…; her durak çeşmeli
// kat olduğu için ⛲ işareti bilgi taşımaz, kaldırıldı; 50 (Kristal Kalbi) 💖 ile işaretli.
// Öbür örnek ekranlar (B2 kuyu, B3 kart, B4 çubuk, B5 kadran) silindi.
import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { asansorDuraklari, ASANSOR_ARALIK, KUYU_SON, MAGARA_KAT } from "./_ciftlikMagara";

export interface Durak {
  kat: number;
  /** Ulaşıldı mı (seçilebilir). */
  acik: boolean;
  /** En derin açık durak — parlar. */
  son: boolean;
  /** Şu an bu kattasın. */
  burada: boolean;
  /** 💖: Kristal Kalbi'nin katı (50). */
  ozel: "" | "💖";
}

/** Gösterilecek duraklar: 1 + 5'in katları; ulaşılanlar açık, sıradakiler gri — 50. kata dek, kuyudaysa biraz ötesi. */
// eslint-disable-next-line react-refresh/only-export-components -- Endless Mum'dan taşındığı gibi (asansör örnek seçimi)
export function asansorDurakListesi(enDerin: number, kat: number | null): Durak[] {
  const acikListe = asansorDuraklari(enDerin);
  const son = acikListe[acikListe.length - 1];
  const acik = new Set(acikListe);
  const sinir = Math.min(KUYU_SON, enDerin < MAGARA_KAT ? MAGARA_KAT : enDerin + 10);
  const hepsi = new Set<number>(acik);
  for (let k = ASANSOR_ARALIK; k <= sinir; k += ASANSOR_ARALIK) hepsi.add(k);
  return [...hepsi].sort((a, b) => a - b).map((k) => ({
    kat: k, acik: acik.has(k), son: k === son, burada: kat === k,
    ozel: k === MAGARA_KAT ? "💖" : "",
  }));
}

/**
 * B1 · DÜĞME PANELİ. `kat`: bulunduğun kat (ön salonda null → göstergede 🏡, ⬆️ düğmesi yok).
 * `onSec(k)`: o kata in; `onSec("yuzey")`: ön salona çık.
 */
export function AsansorPanel({ enDerin, kat, onSec }: { enDerin: number; kat: number | null; onSec: (k: number | "yuzey") => void }) {
  const duraklar = useMemo(() => asansorDurakListesi(enDerin, kat), [enDerin, kat]);
  const icerde = kat !== null;
  return (
    <div data-asansor-ekran="panel" className="mx-auto max-w-[320px] rounded-[1.6rem] border-[5px] border-[#b48a2e] bg-gradient-to-b from-[#4a4a55] to-[#24242b] p-3 shadow-[inset_0_2px_0_rgba(255,255,255,0.15)]">
      <div className="mx-auto mb-3 flex w-36 items-center justify-center gap-2 rounded-xl border-[3px] border-black bg-[#120d05] py-1.5 font-mono text-3xl font-black text-amber-400 [text-shadow:0_0_10px_rgba(255,179,0,0.8)]">
        {icerde ? <>▼ {kat}</> : "🏡"}
      </div>
      <div className="grid grid-cols-4 justify-items-center gap-x-2 gap-y-3">
        {duraklar.map((d) => (
          <button key={d.kat} data-asansor={d.kat} disabled={!d.acik || d.burada} onClick={() => onSec(d.kat)}
            className={cn("relative flex h-[60px] w-[60px] items-center justify-center rounded-full border-4 text-xl font-black shadow-[0_5px_0_rgba(0,0,0,0.55)] transition active:translate-y-1 active:shadow-none",
              !d.acik ? "border-[#3c3c44] bg-[radial-gradient(circle_at_35%_30%,#9a9aa3,#5d5d66_55%,#3c3c44)] text-[#2c2c33]"
                : d.son ? "animate-pulse border-[#8a3b00] bg-[radial-gradient(circle_at_35%_30%,#fff4c2,#ffb300_45%,#c25e00)] text-[#4a1d00] shadow-[0_0_22px_6px_rgba(255,193,7,0.75),0_5px_0_rgba(0,0,0,0.55)]"
                : "border-[#6e5216] bg-[radial-gradient(circle_at_35%_30%,#fff3c4,#e0b64a_45%,#9a7420)] text-[#3f2c05]",
              d.burada && "ring-4 ring-emerald-400")}>
            {d.kat}
            {!d.acik && <span className="absolute -bottom-1 -right-1 text-sm">🔒</span>}
            {/* 💖 kilitliyken de görünür: dipteki hedef baştan belli. */}
            {d.ozel && <span data-asansor-ozel={d.ozel} className="absolute -right-1.5 -top-1.5 text-base">{d.ozel}</span>}
          </button>
        ))}
      </div>
      {icerde && (
        <button data-asansor="yuzey" onClick={() => onSec("yuzey")}
          className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-full border-4 border-[#1f5e2a] bg-[radial-gradient(circle_at_35%_30%,#d9ffd0,#4caf50_50%,#1f6e2c)] text-2xl shadow-[0_5px_0_rgba(0,0,0,0.55)] active:translate-y-1">🏡 ⬆️</button>
      )}
    </div>
  );
}
