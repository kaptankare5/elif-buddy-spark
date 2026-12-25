// RÜZGÂR RALLİSİ (`/oyunlar/ralli`) soru ve görünüş ayarları: genel gömülü köprü (`_gomuluSoru.ts`) + bu oyunun kararları.
// Oyun ayrı depoda derlenir (`ada-yarisi`, `npm run build:elifba` → dist-elifba) ve `public/games/ralli/` altına kopyalanır. Endless Mum'da
// aynı oyunun kelimeli paketi var; buradaki paket HASSAS derlemedir (dinî hassasiyet, `src/pages/games/CLAUDE.md`), oradan kopyalanmaz.
//
//  · Yolun üstünde üç levha = TAM üç şık (`tamSik`); tamamlama Elif Ba'nın çeldirici kurallarıyla (`sikTamamla`).
//  · Havuz Elif Ba'nın kendi oyun havuzu (`gamePool`: açık, sesi olan öğeler), levhada uzaktan okunmayan uzun kelime dışında hepsi (`levhadaOkunur`).
//  · Şık resmi uzaktan okunan levha glifi (`levhaResmi`).
import type { ContentItem } from "@/data/types";
import { getTopicById } from "@/data/subjects";
import { levhaResmi } from "@/lib/kartResmi";
import { oyuncuKarakteri } from "@/lib/dolap";
import type { PartiKarakterTanim } from "./_partiKarakter";
import { gomuluSoruYoneticisi } from "./_gomuluSoru";
import { gamePool } from "./_shared";

/** Oyunun görünen adı (liste ve arama metni düz yazar; aynı kaldıklarını `ralli.test.tsx` sınar). */
export const RALLI_AD = { tr: "Rüzgâr Rallisi", en: "Tailwind Rally" } as const;
export const RALLI_ONEK = "ralli";
/** İlerleme kaydındaki oyun kimliği. */
export const RALLI_OYUN_KIMLIGI = "ralli";
/** Oyun → sayfa `{acik}`: yarış ya da bitiş tablosu ekranda; yüzen düğmeler gizlenir (yanlış dokunuş yarıştan çıkarmasın). */
export const RALLI_YARISTA = `endlessmum:${RALLI_ONEK}-yarista`;
/** Oyun → sayfa: paketin kodu çalıştı, sahne kuruluyor (yavaş tablette 20 saniyeyi geçebilir). */
export const RALLI_YUKLENIYOR = `endlessmum:${RALLI_ONEK}-yukleniyor`;
/** Oyun → sayfa `{oran: 0..1}`: açılışın ne kadarı bitti. */
export const RALLI_ILERLEME = `endlessmum:${RALLI_ONEK}-ilerleme`;
/** Oyunun yarış olayı (sayfanın penceresinde `CustomEvent`, `detail` JSON): `{olay: "basladi" | "bitti", neden, sira, sure, …}`. */
export const RALLI_OLCUM = `endlessmum:${RALLI_ONEK}-olcum`;

/** Levhada en çok bu kadar harf (harekeler sayılmaz). */
export const LEVHA_HARF = 4;
/**
 * Uzaktan okunan öğe mi? Levha küçük bir karedir; beş ve daha çok harfli kelime (وَاسْتَغْفِرْهُ …) hızla yaklaşırken okunmuyor
 * (40 piksellik levhada yan yana bakıldı). Neden yalnız OKUNURLUKTUR: Allah lafzı ve Kur'an kelimeleri sorulur, kartın
 * altından geçilir (`_kutsalSoru.ts`, kullanıcı 25 Aralık 2026).
 */
export function levhadaOkunur(o: ContentItem): boolean {
  return (o.emoji ?? "").normalize("NFKD").replace(/[^\u0621-\u064a]|\u0640/g, "").length <= LEVHA_HARF;
}

/** Üç kapıya üç şık gerekir; bu kadarı kalmazsa 1. konunun harfleri sorulur. Oyun havuzu baştan boşsa yine soru yoktur. */
export function ralliHavuzu(hepsi: ContentItem[] = gamePool()): ContentItem[] {
  const uygun = hepsi.filter(levhadaOkunur);
  return uygun.length >= 3 || hepsi.length === 0 ? uygun : (getTopicById("harfler")?.items ?? []).filter((o) => !!o.emoji && !!o.audio);
}

export function ralliSoruYoneticisi(gonder: (veri: Record<string, unknown>) => void) {
  return gomuluSoruYoneticisi({ onek: RALLI_ONEK, gameId: RALLI_OYUN_KIMLIGI, gonder, tamSik: true, havuz: () => ralliHavuzu(), gorsel: (o) => ({ resim: levhaResmi(o.emoji ?? "") }) });
}

/** Sonuna kadar gidilen yarışın süresi (sn); başka olayda ya da bozuk kayıtta null. */
export function ralliBitisSuresi(detay: unknown): number | null {
  try {
    const o = JSON.parse(String(detay)) as { olay?: unknown; neden?: unknown; sure?: unknown };
    return o.olay === "bitti" && o.neden === "bitti" && typeof o.sure === "number" && o.sure > 0 && o.sure < 3600 ? Math.round(o.sure) : null;
  } catch {
    return null;
  }
}

const renk = (n: number) => "#" + (Math.max(0, Math.min(0xffffff, Math.floor(n))) >>> 0).toString(16).padStart(6, "0");

/**
 * Oyunun sürücüsü: Parti'de koşan ve Yarış'ta kartı süren çocukla AYNI görünüş (`oyuncuKarakteri`). 🧕 Elif'te örtü ve etek/tunik gider,
 * saç ya da başlık HİÇ yazılmaz; oyun örtüsü olan sürücünün saçını çizmez.
 */
export function ralliSurucusu(t: PartiKarakterTanim): Record<string, string> {
  const s: Record<string, string> = { ten: renk(t.ten), ust: renk(t.ust), alt: renk(t.alt) };
  if (t.basortu !== undefined) {
    s.ortu = renk(t.basortu);
    s.giysi = !t.tunik ? "etek" : t.uzunTunik ? "uzunTunik" : "salvar";
    return s;
  }
  if (t.yelek !== undefined) s.yelek = renk(t.yelek);
  if (t.sac) s.sac = renk(t.sac.renk);
  if (t.baslik && (t.baslik.tur === "takke" || t.baslik.tur === "kasket")) {
    s.bas = t.baslik.tur;
    s.basRenk = renk(t.baslik.renk);
    if (t.baslik.tur === "takke" && t.baslik.serit !== undefined) s.serit = renk(t.baslik.serit);
  }
  return s;
}

/** Çerçevenin adresi. */
export function ralliAdresi(en: boolean): string {
  return `/games/ralli/index.html?${new URLSearchParams({ dil: en ? "en" : "tr", surucu: JSON.stringify(ralliSurucusu(oyuncuKarakteri())) })}`;
}
