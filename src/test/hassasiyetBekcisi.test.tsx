/**
 * ORTAK BEKÇİ: dinî hassasiyet ve bütün oyunlarda geçerli kararlar (E1, E3, E4, E5, E6; O9, O10, O12).
 * Kurallar ve ayrıklar `_hassasiyet.ts`te. Oyun listesi uygulamadan okunur; yeni oyun kendiliğinden girer.
 *
 * ⚠️ BAKILMAYANLAR (test yeşil diye temiz sayılmaz): görüntü (haça benzeyen pencere çıtası, çit, direk, tabela; resim ve
 * dokuların içi), seslerin kendisi (ezgi, konuşanın cinsiyeti), harfin sahnede nerede durduğu, kodun harfe ne yaptığı
 * (yalnız ekran yazısındaki fiil okunur).
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { Suspense, type ComponentType } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

/** `lazyYukle` sarmalayıcısı: "bekle" iken paket hiç inmez, "hata" iken inemez. Durağan içe aktarılan oyun burada görünmez kalmaz. */
const paket = vi.hoisted(() => ({ hal: "bekle" as "bekle" | "hata" }));
vi.mock("@/lib/lazyYukle", () => ({
  lazyYukle: () => function Paket() {
    if (paket.hal === "hata") throw new Error("paket inemedi");
    throw new Promise(() => {});
  },
}));
vi.mock("@/components/RouteHead", () => ({ RouteHead: () => null }));
vi.mock("@/lib/analytics", async (asil) => ({ ...(await asil<typeof import("@/lib/analytics")>()), startGameSession: async () => null, endGameSession: async () => {} }));

import { GOMULU_ZAMAN_ASIMI_MS } from "@/components/GomuluPerde";
import { HataSiniri } from "@/components/HataSiniri";
import { SayfaYukleniyor } from "@/components/SayfaYukleniyor";
import { flattenItems } from "@/data/subjects";
import { OYUN_BILGISI } from "@/lib/aramaMetni";
import { gameMusic } from "@/lib/gameMusic";
import { setGameMode } from "@/lib/gameMode";
import { KAPALI_OYUNLAR, oyunKapali } from "@/lib/kapaliOyun";
import { UCRETSIZ_BOLUM } from "@/lib/oyunKilidi";
import Game from "@/pages/Game";
import Games from "@/pages/Games";
import { ciftlikMuzik } from "@/pages/games/_ciftlikMuzik";
import { harfYaDaHece, KART_GRUBU, vurulanHavuz } from "@/pages/games/_kutsalSoru";
import { oyunDosyalari } from "./_oyunDosyalari";
import {
  acilanlar, adIhlalleri, AYRIKLAR, gez, GOMULU_SESLER, harfeZarar, ihlaller, kapanis, KONUSMA_YERLERI, KURALLAR, listedekiler, metinler, oku,
  paketleri, SES_KLASORLERI, taranacakDosyalar, type Ayrik, type KuralAdi, type Oyun,
} from "./_hassasiyet";

vi.setConfig({ testTimeout: 120_000 }); // büyük paketler okunuyor; makine doluyken 5 sn yetmeyebilir

/** Listede olmayan ama `/oyunlar/` altında duran sayfa. */
const OYUN_OLMAYAN = new Set(["dolap"]); // karakterin dolabı
const listede = listedekiler();
const oyunlar: Oyun[] = acilanlar().filter((o) => !OYUN_OLMAYAN.has(o.id));
const acikOyunlar = oyunlar.filter((o) => !oyunKapali(o.id));
const baglar = new Map(oyunlar.map((o) => [o.id, kapanis(o.giris)]));

/** Yalnız kapalı oyunların kullandığı dosyalar: oyun açılınca kendiliğinden taranır. */
const yalnizKapalida = (() => {
  const acikta = new Set(acikOyunlar.flatMap((o) => [...baglar.get(o.id)!]));
  return new Set(oyunlar.filter((o) => oyunKapali(o.id)).flatMap((o) => [...baglar.get(o.id)!]).filter((f) => !acikta.has(f)));
})();

const paketMetni = (ad: string) => gez(`public/games/${ad}`).filter((f) => f.endsWith(".js")).map(oku).join("\n");
/** Ayrıkları ayakta tutan gerçekler. */
const KOSULLAR: Record<string, () => boolean> = {
  muzikKapali: () => { localStorage.clear(); return gameMusic.isMuted() && ciftlikMuzik.duzey() === 0; },
  ucretliBolumYok: () => Object.keys(UCRETSIZ_BOLUM).length === 0,
  ralliHassas: () => /data-ac="hayalet"\]`\)\)\w+\.textContent=`Rekor arabası`/.test(paketMetni("ralli")),
  maceraHassas: () => /\/games\/macera\/index\.html\?[^"`]*hassas=1/.test(oku("src/pages/Macera.tsx")),
  survivalElifba: () => {
    const p = paketMetni("survival-academy");
    return /\/games\/survival-academy\/index\.html\?ev=elifba"/.test(oku("src/pages/SurvivalAcademy.tsx"))
      && p.includes("paket:sakin") && !p.includes("paket:asil") && !p.includes("dovus-dali-var") && p.includes("yankı çan");
  },
};

type Bulgu = { dosya: string; satir: number; kural: KuralAdi; soz: string; metin: string };
const karsilar = (a: Ayrik, b: Bulgu) => a.kural === b.kural && b.dosya.startsWith(a.dosya) && (a.soz === "*" || a.soz.includes(b.soz));
const bulgular: Bulgu[] = [];
let okunan = 0;

beforeAll(() => {
  for (const f of taranacakDosyalar()) {
    if (yalnizKapalida.has(f)) continue;
    for (const m of metinler(f)) {
      okunan++;
      if (m.kimlik && KAPALI_OYUNLAR.has(m.kimlik)) continue;
      for (const i of ihlaller(m.metin)) bulgular.push({ dosya: f, satir: m.satir, ...i, metin: m.metin.replace(/\s+/g, " ").slice(0, 120) });
    }
  }
  for (const f of gez("public")) for (const i of adIhlalleri(f)) bulgular.push({ dosya: f, satir: 0, ...i, metin: "(dosya adı)" });
}, 600_000);
afterEach(() => { cleanup(); vi.useRealTimers(); });

const acikBulgular = (kural: KuralAdi) => {
  const sahip = (f: string) => oyunlar.filter((o) => baglar.get(o.id)!.has(f) || paketleri(baglar.get(o.id)!).some((p) => f.startsWith(`public/games/${p}/`))).map((o) => o.id);
  return bulgular.filter((b) => b.kural === kural && !AYRIKLAR.some((a) => karsilar(a, b)))
    .map((b) => `${b.dosya}:${b.satir} [${b.soz}] ${b.metin} (${sahip(b.dosya).slice(0, 4).join(", ") || "uygulama"})`);
};

describe("oyun listesi uygulamadan", () => {
  it("listedeki her oyun açılır, açılan her oyun listededir", () => {
    expect(listede.length).toBeGreaterThan(10);
    expect(oyunlar.map((o) => o.id).sort()).toEqual([...listede].sort());
    expect(oyunlar.filter((o) => !o.giris)).toEqual([]);
  });
  it("okunan liste ekrandakiyle aynı", () => {
    setGameMode("normal");
    render(<MemoryRouter><Games /></MemoryRouter>);
    const ekranda = screen.getAllByRole("link").map((a) => /^\/oyunlar\/([\w-]+)$/.exec(a.getAttribute("href") ?? "")?.[1]).filter((id): id is string => !!id && !OYUN_OLMAYAN.has(id));
    expect(ekranda.sort()).toEqual(acikOyunlar.map((o) => o.id).sort());
  });
  it("her oyun dosyası ve her hazır paket bir oyuna bağlı", () => {
    const bagli = new Set([...baglar.values()].flatMap((k) => [...k]));
    expect(oyunDosyalari().filter((f) => !bagli.has(`src/pages/games/${f}`))).toEqual([]);
    expect(readdirSync("public/games").sort()).toEqual(paketleri(bagli).sort());
  });
});

describe("metin, simge ve dosya adı", () => {
  it("tarama gerçekten okuyor", () => {
    expect(okunan).toBeGreaterThan(5000);
    for (const o of acikOyunlar) expect(taranacakDosyalar(), o.id).toContain(o.giris);
  });
  it.each(Object.entries(KURALLAR).map(([k, v]) => [v.ad, k as KuralAdi] as const))("%s yok", (_ad, kural) => {
    expect(acikBulgular(kural)).toEqual([]);
  });
  it("ayrıkların hepsi gerekli: karşıladığı bir şey kalmayan satır silinir", () => {
    const bayat = AYRIKLAR.flatMap((a) => a.soz === "*"
      ? (bulgular.some((b) => karsilar(a, b)) ? [] : [`${a.kural} ${a.dosya}`])
      : a.soz.filter((s) => !bulgular.some((b) => karsilar({ ...a, soz: [s] }, b))).map((s) => `${a.kural} ${a.dosya} "${s}"`));
    expect(bayat).toEqual([]);
  });
  it("ayrıkların nedeni yazılı, dayandığı koşul hâlâ doğru", () => {
    for (const a of AYRIKLAR) {
      expect(a.neden.length, a.dosya).toBeGreaterThan(15);
      if (a.soz === "*") expect(a.kosul, `${a.dosya}: bütün kelimelere izin koşulsuz verilmez`).toBeTruthy();
      if (a.kosul) expect(KOSULLAR[a.kosul]?.(), `${a.kosul} (${a.dosya})`).toBe(true);
    }
  });
});

describe("harfe hangi fiille dokunuluyor", () => {
  const IZINLI = /(?<!\p{L})(?:dokun|seç|bul|eşle|diz|topla|geç|birleştir|dinle|bil|uç|yakala|sürükle)\p{L}*/u;
  it.each(acikOyunlar.map((o) => o.id))("%s: tanıtım cümlesi harfe zarar vermeyen bir fiil söyler", (id) => {
    const b = OYUN_BILGISI[id];
    expect(b, "aramaMetni.ts'te tanıtımı yok").toBeTruthy();
    expect(harfeZarar(b.desc)).toEqual([]);
    expect(b.desc.toLocaleLowerCase("tr")).toMatch(id === "survival" ? /./ : IZINLI); // Doğada Elifbâ'nın tanıtımı harften söz etmiyor
  });
});

describe("Allah lafzı, esmâ ve âyet parçası: karta vurulan oyunda sorulmaz, içinden geçilende sorulur", () => {
  const iskelet = (s: string) => s.normalize("NFKD").replace(/[^\u0621-\u064a]/g, "").replace(/\u0640/g, "");
  const kutsal = flattenItems().filter((o) => /لله|اله|^رب|رحم|^هو$/.test(iskelet(o.emoji ?? "")) || o.section === "Ekstralar" || iskelet(o.emoji ?? "").length > 2);
  const grup = (id: string) => (KART_GRUBU as Record<string, { grup: string; neden: string }>)[id];
  /** Oyunun soruyu aldığı dosyalar ve süzgecin orada kullanılıp kullanılmadığı. */
  const suzer = (o: Oyun) => [...baglar.get(o.id)!].filter((f) => /\.tsx?$/.test(f)).some((f) => oku(f).includes(`vurulanHavuz("${o.id}", gamePool(`));
  const hatalar = (liste: Oyun[]) => liste.flatMap((o) => {
    const g = grup(o.id);
    if (!g?.neden) return [`${o.id}: _kutsalSoru.ts'te grubu ve nedeni yazılı değil`];
    if (g.grup === "vurulur" && !suzer(o)) return [`${o.id}: karta vuruluyor ama havuzu süzülmüyor`];
    if (g.grup === "gecilir" && suzer(o)) return [`${o.id}: kartın içinden geçiliyor, süzgeç gereksiz`];
    return [];
  });
  it("süzgeç hepsini keser; azalan havuz harflerle tamamlanır, boş havuz boş kalır", () => {
    expect(kutsal.length).toBeGreaterThan(50);
    expect(kutsal.filter(harfYaDaHece).map((o) => `${o.id} ${o.emoji}`)).toEqual([]);
    const dolan = vurulanHavuz("ciftlik", kutsal);
    expect(dolan.length).toBeGreaterThanOrEqual(4);
    expect(dolan.every(harfYaDaHece)).toBe(true);
    expect(vurulanHavuz("ciftlik", [])).toEqual([]);
    const harf = flattenItems().filter(harfYaDaHece).slice(0, 2);
    expect(vurulanHavuz("match3", harf), "süzülen yoksa havuza dokunulmaz").toEqual(harf);
  });
  it("her oyunun grubu yazılı; vurulan süzer, geçilen süzmez; listede bayat oyun yok", () => {
    expect(hatalar(oyunlar)).toEqual([]);
    expect(Object.keys(KART_GRUBU).sort()).toEqual(oyunlar.map((o) => o.id).sort());
  });
  it("vurulan oyunun dosyasında süzgeçten kaçan havuz çağrısı yok", () => {
    const kacan = oyunlar.filter((o) => grup(o.id).grup === "vurulur").flatMap((o) => {
      const sahibi = [...baglar.get(o.id)!].filter((f) => /\.tsx?$/.test(f) && oku(f).includes(`vurulanHavuz("${o.id}"`));
      return sahibi.flatMap((f) => [...oku(f).matchAll(/^.*\bgamePool\(.*$/gm)].map((m) => m[0].trim()).filter((l) => !/^(?:\/\/|\*|import)/.test(l) && !/vurulanHavuz\("/.test(l)).map((l) => `${f}: ${l}`));
    });
    expect(kacan).toEqual([]);
  });
  it("bozma: grubunu yazmayan yeni oyun ve süzgeci unutulan vurulan oyun düşer", () => {
    const yeni = { ...oyunlar.find((o) => o.id === "quiz")!, id: "yeni-oyun" };
    baglar.set(yeni.id, baglar.get("quiz")!);
    expect(hatalar([yeni])).toHaveLength(1);
    const cift = baglar.get("ciftlik")!;
    baglar.set("ciftlik", new Set([...cift].filter((f) => !f.endsWith("_ciftlikSoru.ts"))));
    expect(hatalar(oyunlar.filter((o) => o.id === "ciftlik"))).toHaveLength(1);
    baglar.set("ciftlik", cift); baglar.delete(yeni.id);
  });
});

describe("ses", () => {
  it.each(Object.keys(SES_KLASORLERI))("%s: onaylı kayıtlar; yeni ya da değişen kayıt dinlenmeden girmez", (k) => {
    const dosyalar = gez(k).filter((f) => !f.endsWith(".md")).sort();
    const h = createHash("sha256");
    for (const f of dosyalar) h.update(f).update(readFileSync(f));
    expect({ adet: dosyalar.length, ozet: h.digest("hex").slice(0, 16) }).toEqual({ adet: SES_KLASORLERI[k].adet, ozet: SES_KLASORLERI[k].ozet });
  });
  it("başka yerde ses dosyası, paketlerde onaysız gömülü ses yok", () => {
    const ses = [...gez("public"), ...gez("src")].filter((f) => /\.(mp3|ogg|wav|m4a|aac|flac|opus|webm|midi?)$/i.test(f));
    expect(ses.filter((f) => !Object.keys(SES_KLASORLERI).some((k) => f.startsWith(`${k}/`)))).toEqual([]);
    const gomulu = gez("public/games").filter((f) => /\.(js|html|css|json)$/.test(f))
      .flatMap((f) => [...oku(f).matchAll(/data:audio\/[\w-]+;base64,[A-Za-z0-9+/=]+/g)].map((m) => createHash("sha256").update(m[0]).digest("hex").slice(0, 16)));
    expect(gomulu.sort()).toEqual(Object.keys(GOMULU_SESLER).sort());
  });
  it("konuşma üreten yeni yer yok; listede bayat yer de yok", () => {
    const yerler = [...taranacakDosyalar().filter((f) => f.startsWith("src/")), ...gez("supabase/functions").filter((f) => f.endsWith(".ts"))]
      .filter((f) => /new SpeechSynthesisUtterance|text-to-speech|VOICE_ID|voice_id/.test(oku(f)));
    expect(yerler.sort()).toEqual(Object.keys(KONUSMA_YERLERI).sort());
  });
  it("müzik baştan kapalı", () => { expect(KOSULLAR.muzikKapali()).toBe(true); });
});

describe("açılış göstergesi ve hatada yeniden deneme", () => {
  const TEKRAR = /^(?:Yeniden|Tekrar) dene$/;
  const sayfalar = import.meta.glob<{ default: ComponentType }>("/src/pages/*.tsx");

  it.each(oyunlar.filter((o) => !o.ayriSayfa && !oyunKapali(o.id)).map((o) => o.id))("%s: paket inerken gösterge, inemezse yeniden dene", (id) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const ac = () => render(
      <MemoryRouter initialEntries={[`/oyunlar/${id}`]}>
        <HataSiniri><Suspense fallback={<div>dış</div>}><Routes><Route path="/oyunlar/:gameId" element={<Game />} /></Routes></Suspense></HataSiniri>
      </MemoryRouter>);
    paket.hal = "bekle";
    ac();
    expect(screen.getByRole("status")).toHaveTextContent(/yükleniyor/i);
    cleanup();
    paket.hal = "hata";
    ac();
    expect(screen.getByRole("button", { name: TEKRAR })).toBeInTheDocument();
  });

  it.each(oyunlar.filter((o) => o.ayriSayfa).map((o) => [o.id, o.giris]))("%s: gömülü oyun gösterge açar, haber gelmezse yeniden dene çıkar ve çalışır", async (_id, giris) => {
    const Sayfa = (await sayfalar[`/${giris}`]()).default;
    vi.useFakeTimers();
    render(<MemoryRouter><Sayfa /></MemoryRouter>);
    const cerceve = document.querySelector("iframe");
    expect(cerceve).not.toBeNull();
    expect(screen.getByRole("status").textContent).toMatch(/hazırlanıyor|yükleniyor/i);
    act(() => { vi.advanceTimersByTime(GOMULU_ZAMAN_ASIMI_MS + 1); });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: TEKRAR }));
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(document.querySelector("iframe")).not.toBe(cerceve);
  });

  it("uygulamada her oyunun rotası gösterge ve hata sınırının içinde, paketi ayrı iner", () => {
    const app = oku("src/App.tsx");
    expect(app).toMatch(/<RotaHataSiniri>\s*<Suspense fallback=\{<SayfaYukleniyor \/>\}>\s*<Routes>/);
    expect(app.indexOf("</Routes>")).toBeGreaterThan(Math.max(...[...app.matchAll(/path="\/oyunlar/g)].map((m) => m.index!)));
    for (const o of oyunlar.filter((x) => x.ayriSayfa)) expect(app, o.id).toMatch(new RegExp(`lazyYukle\\(\\(\\) => import\\("\\./${o.giris.slice(4).replace(".", "\\.")}"\\)\\)`));
    render(<SayfaYukleniyor />);
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("gömülü oyun Elif Ba kipinde açılır", async () => {
    for (const o of oyunlar.filter((x) => x.ayriSayfa)) {
      const Sayfa = (await sayfalar[`/${o.giris}`]()).default;
      render(<MemoryRouter><Sayfa /></MemoryRouter>);
      const adres = new URL(document.querySelector("iframe")!.src);
      const kip = adres.searchParams.get("hassas") === "1" || adres.searchParams.get("ev") === "elifba";
      expect(kip || (adres.pathname.startsWith("/games/ralli/") && KOSULLAR.ralliHassas()), `${o.id}: ${adres.pathname}${adres.search}`).toBe(true);
      cleanup();
    }
  });
});

describe("bekçinin kendisi", () => {
  const YAKALAR: Array<[KuralAdi, string]> = [
    ["buyu", "Sihirli kova"], ["buyu", "Bir dilek tut"], ["buyu", "WITCH hat"], ["buyu", "Ateş Rünü"], ["buyu", "büyüsü bozuldu"], ["buyu", "🪄"],
    ["hac", "Haçlı kalkan"], ["hac", "Noel ağacı"], ["hac", "Merry Christmas"], ["hac", "🎄"], ["dovus", "Kılıcını al"], ["dovus", "Düşmanı bul"], ["dovus", "🏹"],
    ["haram", "Çiğ Domuz Eti"], ["haram", "🎰"], ["muzik", "Şarkı söyle"], ["muzik", "🎸"], ["satis", "Premium'a geç"], ["satis", "Yalnız ₺49"], ["satis", "Abonelik al"],
    ["cocuk", "Çocuklar için oyun"], ["cocuk", "3-8 yaş"], ["cocuk", "games for kids"], ["baskaOyun", "Minecraft gibi"], ["baskaOyun", "Subway Surfers"],
    ["fiil", "Doğru harfi kır!"], ["fiil", "Harfleri ye, büyü"], ["fiil", "doğru bloğa vur"], ["fiil", "Doğru harfin kafasına zıpla"], ["fiil", "Pop the correct balloon"],
  ];
  it.each(YAKALAR)("%s yakalar: %s", (kural, metin) => { expect(ihlaller(metin).map((i) => i.kural)).toContain(kural); });
  it.each(["Büyük kova", "Ürün topla, köy büyüsün", "Yavaş git", "Kütüğe vur. Doğru harfe dokun", "Reklamsız", "Reklam yok", "Biraz uzun sürdü", "Doğru harfe zıpla", "7+ yaş", "Put the letter in the box", "Birazdan", "Uçan Kuş", "Gümüş", "kırmızı harf"])(
    "masum metni geçirir: %s", (m) => { expect(ihlaller(m)).toEqual([]); });
  it("dosya adını da okur", () => {
    expect(adIhlalleri("public/audio/muzik/ana-sarki.mp3").map((i) => i.kural)).toContain("muzik");
    expect(adIhlalleri("public/games/x/resim/noelAgaci.png").map((i) => i.kural)).toContain("hac");
    expect(adIhlalleri("public/audio/tr/3c1128835a96883f.mp3")).toEqual([]);
  });
  it("yorumu ve kimliği metin saymaz, yazıyı kaçırmaz", () => {
    expect(metinler("a.tsx", 'const a = "kilic"; // kılıç\nconst b = <p>Kılıç</p>;').map((m) => m.metin)).toEqual(["Kılıç"]);
    expect(metinler("b.html", '<title>Sword</title><!-- haç --><p>Merhaba</p>').map((m) => m.metin)).toEqual(["Sword", "Merhaba"]);
  });
});
