// Bellekte Supabase (yalnız Elif Ba'nın bulut katmanının kullandığı yüzey) + HER İSTEĞİN KAYDI.
// Kural SQL'deki `srs_birlestir`in aynısı; RLS yerine her sorgu çağıranın `uid`iyle süzülür.
// `filtreYoksay`: sunucu app/ns süzgeçlerini UYGULAMAZSA (yanlış kurulmuş görünüm, eski API) istemci
// yine yalnız kendi satırını almalı — ikinci savunma hattını sınamak için.
import type { BulutIstemci } from "@/lib/bulutIlerleme";
import type { LetterSrsEntry } from "@/data/srs";

export type SrsSatir = { user_id: string; ns: string; topic_id: string; item_id: string; entry: LetterSrsEntry; app: string; updated_at: string };
export type DurumSatir = { user_id: string; app: string; cihaz: string; tur: string; veri: unknown; updated_at: string };
export interface Istek { tur: "from" | "rpc" | "invoke"; ad: string; islem?: string; filtre: string[]; args?: Record<string, unknown> }

export const e = (total: number, lastSeen: number, level = 3): LetterSrsEntry =>
  ({ level: level as LetterSrsEntry["level"], correct: total, total, seen: total, lastSeen, totalMs: 0 });

/** supabase-js gibi: cevap `context`te (durum kodu için). */
class FunctionsHttpError extends Error {
  context: { status: number };
  constructor(m: string, status: number) { super(m); this.name = "FunctionsHttpError"; this.context = { status }; }
}

export class SahteBulut {
  uid = "aaaaaaaa-0000-0000-0000-000000000001";
  srs: SrsSatir[] = [];
  durum: DurumSatir[] = [];
  istekler: Istek[] = [];
  /** Tür adına göre upsert hatası (ör. 256 KB). */
  upsertHatasi: Record<string, string> = {};
  /** Bütün isteklere hata (internet yok). */
  hata: string | null = null;
  filtreYoksay = false;
  /** Sunucuda kurulu RPC'ler / Edge Function'lar. */
  rpcVar = new Set(["srs_birlestir"]);
  fonksiyonVar = new Set<string>();
  silinenHesaplar: string[] = [];
  /** `auth.signOut` çağrılarının kapsamı (varsayılan "global"). */
  cikislar: string[] = [];
  /** Doluysa `signOut` hata döndürür (auth-js internet yokken böyle yapar, yerel oturumu SİLMEZ). */
  cikisHatasi: { name: string; message: string } | null = null;
  /** auth-js'in iç `_removeSession`i kaç kez çağrıldı (yerel oturum silindi). */
  yerelOturumSilindi = 0;
  /** Edge Function'ın döndürdüğü durum kodunu zorla (ör. 500). */
  fonksiyonDurumu: number | null = null;
  /** Storage `dunya-kayitlari` kovasındaki nesneler (tam yol: `<uid>/...`). */
  dosyalar: string[] = [];
  /** Sahibine silme izni (RLS) var mı? Yoksa Storage hata VERMEZ, boş liste döner. */
  depoSilmeIzni = true;
  /** Doluysa her SELECT bu söz çözülene dek bekler (silme sırasında süren çekmeyi sınamak için). */
  cekmeKapisi: Promise<void> | null = null;
  /** Doluysa kapı yalnız bu süzgeçten geçen SELECT'leri bekletir (ör. yalnız bir oyun kaydı türü). */
  cekmeKapisiSuzgec: ((i: Istek) => boolean) | null = null;
  /** Doluysa `srs_birlestir` bu söz çözülene dek bekler ve SONRA yazar (ağda asılı kalan gönderim gibi). */
  rpcKapisi: Promise<void> | null = null;
  /** Doluysa her `upsert` bu söz çözülene dek bekler ve SONRA yazar. */
  upsertKapisi: Promise<void> | null = null;
  /** Yalnız SELECT'lere hata (okuma düşer, yazma gider). */
  secimHatasi: string | null = null;
  saat = 1_000;
  ts() { this.saat += 1; return new Date(Date.UTC(2026, 11, 21, 0, 0, 0, this.saat)).toISOString(); }

  istemci(): BulutIstemci {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const db = this;
    const sorgu = (tablo: string, istek: Istek, sil = false) => {
      const kosul: ((r: Record<string, unknown>) => boolean)[] = [];
      let sirala = false; let aralik: [number, number] | null = null;
      const q = {
        eq(k: string, v: string) {
          istek.filtre.push(`eq:${k}=${v}`);
          if (!(db.filtreYoksay && (k === "app" || k === "ns"))) kosul.push((r) => r[k] === v);
          return q;
        },
        gt(k: string, v: string) { istek.filtre.push(`gt:${k}`); kosul.push((r) => String(r[k]) > v); return q; },
        in(k: string, v: readonly string[]) {
          istek.filtre.push(`in:${k}=${[...v].join(",")}`);
          if (!(db.filtreYoksay && k === "ns")) kosul.push((r) => v.includes(String(r[k])));
          return q;
        },
        order() { sirala = true; return q; },
        range(a: number, b: number) { aralik = [a, b]; return q; },
        then(res: (x: { data: unknown[] | null; error: { message: string } | null }) => unknown, rej?: (e: unknown) => unknown) {
          if (db.hata) return Promise.resolve({ data: null, error: { message: db.hata } }).then(res, rej);
          if (!sil && db.secimHatasi) return Promise.resolve({ data: null, error: { message: db.secimHatasi } }).then(res, rej);
          const liste = (tablo === "srs_entries" ? db.srs : tablo === "uygulama_durumu" ? db.durum : []) as unknown as Record<string, unknown>[];
          // RLS: yalnız çağıranın satırları.
          let uyan = liste.filter((r) => r.user_id === db.uid && kosul.every((f) => f(r)));
          if (sil) {
            if (tablo === "srs_entries") db.srs = db.srs.filter((r) => !uyan.includes(r as unknown as Record<string, unknown>));
            else if (tablo === "uygulama_durumu") db.durum = db.durum.filter((r) => !uyan.includes(r as unknown as Record<string, unknown>));
            return Promise.resolve({ data: null, error: null }).then(res, rej);
          }
          if (sirala) uyan = [...uyan].sort((x, y) => `${x.ns}|${x.topic_id}|${x.item_id}`.localeCompare(`${y.ns}|${y.topic_id}|${y.item_id}`));
          // PostgREST gibi: tek istekte en çok 1000 satır.
          uyan = aralik ? uyan.slice(aralik[0], Math.min(aralik[1] + 1, aralik[0] + 1000)) : uyan.slice(0, 1000);
          const sonuc = { data: uyan.map((r) => ({ ...r })), error: null };
          // Kapı: sonuç ŞİMDİ okunur, geç teslim edilir (ağda süren istek gibi — arada silme olsa da eski veri gelir).
          const k = db.cekmeKapisi && (!db.cekmeKapisiSuzgec || db.cekmeKapisiSuzgec(istek)) ? db.cekmeKapisi : null;
          return (k ? k.then(() => sonuc) : Promise.resolve(sonuc)).then(res, rej);
        },
      };
      return q;
    };
    return {
      rpc: async (fn, args) => {
        db.istekler.push({ tur: "rpc", ad: fn, filtre: [], args });
        if (db.hata) return { error: { message: db.hata } };
        if (!db.rpcVar.has(fn)) return { error: { message: `Could not find the function public.${fn} in the schema cache (PGRST202)` } };
        if (fn === "srs_birlestir") {
          if (db.rpcKapisi) await db.rpcKapisi;
          const rows = args._rows as { ns: string; topic_id: string; item_id: string; entry: LetterSrsEntry; app?: string }[];
          for (const r of rows) {
            const i = db.srs.findIndex((x) => x.user_id === db.uid && x.ns === r.ns && x.topic_id === r.topic_id && x.item_id === r.item_id);
            const yeni = { user_id: db.uid, ns: r.ns, topic_id: r.topic_id, item_id: r.item_id, entry: r.entry, app: r.app ?? "survival", updated_at: db.ts() };
            if (i < 0) { db.srs.push(yeni); continue; }
            const eski = db.srs[i].entry;
            const yaz = (r.entry.total ?? 0) > (eski.total ?? 0)
              || ((r.entry.total ?? 0) === (eski.total ?? 0) && (r.entry.lastSeen ?? 0) >= (eski.lastSeen ?? 0));
            if (yaz) db.srs[i] = yeni;
          }
          return { error: null };
        }
        if (fn === "uygulama_verisini_sil") {
          const app = args._app;
          const ns = app === "elifba" ? ["eb-quiz", "eb-games"] : ["quiz", "games"];
          const apps = app === "elifba" ? ["elifba"] : ["endlessmum", "survival"];
          db.srs = db.srs.filter((r) => !(r.user_id === db.uid && ns.includes(r.ns)));
          db.durum = db.durum.filter((r) => !(r.user_id === db.uid && apps.includes(r.app)));
          return { data: { ok: true }, error: null };
        }
        return { error: null };
      },
      from: (t) => ({
        select: () => { const i: Istek = { tur: "from", ad: t, islem: "select", filtre: [] }; db.istekler.push(i); return sorgu(t, i) as never; },
        upsert: async (v) => {
          db.istekler.push({ tur: "from", ad: t, islem: "upsert", filtre: [], args: v });
          if (db.upsertKapisi) await db.upsertKapisi;
          if (db.hata) return { error: { message: db.hata } };
          const r = v as unknown as DurumSatir;
          if (db.upsertHatasi[r.tur]) return { error: { message: db.upsertHatasi[r.tur] } };
          const yeni = { ...r, user_id: db.uid, updated_at: db.ts() };
          const i = db.durum.findIndex((x) => x.user_id === db.uid && x.app === r.app && x.cihaz === r.cihaz && x.tur === r.tur);
          if (i < 0) db.durum.push(yeni); else db.durum[i] = yeni;
          return { error: null };
        },
        delete: () => { const i: Istek = { tur: "from", ad: t, islem: "delete", filtre: [] }; db.istekler.push(i); return sorgu(t, i, true) as never; },
      }),
      functions: {
        invoke: async (ad, o) => {
          const govde = (o as { body?: Record<string, unknown> } | undefined)?.body;
          db.istekler.push({ tur: "invoke", ad, filtre: [], args: govde });
          if (db.hata) return { data: null, error: new Error(db.hata) };
          if (!db.fonksiyonVar.has(ad)) return { data: null, error: new FunctionsHttpError("Edge Function returned a non-2xx status code", 404) };
          if (db.fonksiyonDurumu) return { data: null, error: new FunctionsHttpError("Edge Function returned a non-2xx status code", db.fonksiyonDurumu) };
          // Endless Mum'un `functions/hesap-sil`i gibi: onay gövdesi yoksa 400, hiçbir şey silinmez.
          if (govde?.onay !== "HESABI_SIL") return { data: null, error: new FunctionsHttpError("Edge Function returned a non-2xx status code", 400) };
          db.srs = db.srs.filter((r) => r.user_id !== db.uid);
          db.durum = db.durum.filter((r) => r.user_id !== db.uid);
          db.dosyalar = db.dosyalar.filter((f) => !f.startsWith(`${db.uid}/`));
          db.silinenHesaplar.push(db.uid);
          return { data: { ok: true }, error: null };
        },
      },
      storage: {
        from: (kova: string) => ({
          list: async (yol: string, o: { limit: number; offset: number }) => {
            db.istekler.push({ tur: "from", ad: `storage:${kova}`, islem: "list", filtre: [yol] });
            if (db.hata) return { data: null, error: { message: db.hata } };
            // RLS: yalnız kendi klasörü görünür.
            const onek = `${yol}/`;
            const benim = db.dosyalar.filter((f) => f.startsWith(`${db.uid}/`) && f.startsWith(onek));
            const adlar = new Map<string, { name: string; id: string | null }>();
            for (const f of benim) {
              const kalan = f.slice(onek.length).split("/");
              if (kalan.length > 1) adlar.set(kalan[0], { name: kalan[0], id: null });
              else adlar.set(kalan[0], { name: kalan[0], id: `id-${f}` });
            }
            return { data: [...adlar.values()].slice(o.offset, o.offset + o.limit), error: null };
          },
          remove: async (yollar: string[]) => {
            db.istekler.push({ tur: "from", ad: `storage:${kova}`, islem: "remove", filtre: yollar });
            if (db.hata) return { data: null, error: { message: db.hata } };
            if (!db.depoSilmeIzni) return { data: [], error: null };
            const silinen = yollar.filter((y) => y.startsWith(`${db.uid}/`) && db.dosyalar.includes(y));
            db.dosyalar = db.dosyalar.filter((f) => !silinen.includes(f));
            return { data: silinen.map((name) => ({ name })), error: null };
          },
        }),
      },
      auth: {
        signOut: async (o?: { scope?: string }) => { db.cikislar.push(o?.scope ?? "global"); return { error: db.cikisHatasi }; },
        _removeSession: async () => { db.yerelOturumSilindi++; },
      },
    };
  }
}

/** Bekleyen söz zincirlerini boşalt (eşitleme birkaç await sürer). */
export const bitir = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setTimeout(r, 0)); };
