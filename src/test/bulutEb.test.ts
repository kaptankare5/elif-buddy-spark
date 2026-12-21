// ☁️ ELİF BA BULUT YEDEĞİ (21 Aralık 2026) — ortak veritabanında HESAP ORTAK, VERİ AYRI.
// Kullanıcı: *"Elifba oyununda Endless Mom'daki elbiseler giyilmesin."* · *"Bir hesap 2 oyunda da
// kullanılabilsin."* · *"hesabı silerken iki uygulama ilerlemesi birden silinmesin ya."*
// Sunucu bellekte taklit edilir (`_sahteBulut.ts`); sınanan, istemcinin kuralı ve akışı.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as B from "@/lib/bulutIlerleme";
import * as K from "@/lib/bulutKayit";
import { setActiveStudentScope } from "@/data/srs";
import { oturumDegisti, girisKarari, ayriTut, hesabaBagla, bekleyenKarar, kararTemizle } from "@/lib/yerelSahip";
import { uygulamaVerisiniSil, hesabiTamamenSil } from "@/lib/hesapSilme";
import { girisDonusAdresi, girisDonusYolu, googleIleGiris, GIRIS_DONUS_MS } from "@/lib/hesap";
import { tempoDigerleriniAyarla } from "@/lib/soruTemposu";
import { SahteBulut, bitir, e } from "./_sahteBulut";

const A = "aaaaaaaa-0000-0000-0000-000000000001";
const Bk = "bbbbbbbb-0000-0000-0000-000000000002";
const QUIZ = "elifba-srs-quiz-guest-v1";
const GAMES = "elifba-srs-games-guest-v1";
const yerel = (k = QUIZ) => JSON.parse(localStorage.getItem(k) || "{}") as Record<string, Record<string, ReturnType<typeof e>>>;
const yerelYaz = (s: object, k = QUIZ) => localStorage.setItem(k, JSON.stringify(s));

let bulut: SahteBulut;
async function giris(uid: string) { bulut.uid = uid; oturumDegisti(uid); await bitir(); }
async function cikis() { oturumDegisti(null); await bitir(); }

beforeEach(() => {
  localStorage.clear();
  setActiveStudentScope(null);
  B.__bulutSifirla();
  K.__kayitSifirla();
  kararTemizle();
  tempoDigerleriniAyarla([]);
  bulut = new SahteBulut();
  B.__bulutIstemci(async () => bulut.istemci());
});
afterEach(() => { B.bulutKullanici(null); });

// ---------------------------------------------------------------------------------------------
describe("☁️ birleştirme kuralı Endless Mum ile aynı", () => {
  it("toplam cevabı büyük olan kazanır; eşitse son görülme geç olan; birebir aynıysa 'ayni'", () => {
    expect(B.kazanan(undefined, e(1, 1))).toBe("bulut");
    expect(B.kazanan(e(1, 1), undefined)).toBe("yerel");
    expect(B.kazanan(e(3, 1), e(5, 0)), "eski telefon yeniyi ezemez").toBe("bulut");
    expect(B.kazanan(e(5, 0), e(3, 9))).toBe("yerel");
    expect(B.kazanan(e(4, 10), e(4, 20))).toBe("bulut");
    expect(B.kazanan(e(4, 20), e(4, 10))).toBe("yerel");
    expect(B.kazanan(e(4, 20), e(4, 20))).toBe("ayni");
    expect(B.kazanan(e(4, 20), { ...e(4, 20), level: 5 }), "eşit ama farklı → yerel kalır").toBe("yerel");
  });

  it("oyun kayıtları: rekorda iyi olan, yıldız/bölümde büyük olan, çiftlikte ileri olan kalır", () => {
    const r = (enIyi: number, yon: "yuksek" | "dusuk" = "yuksek") => ({ enIyi, yon, oynama: 1, son: 1, birim: "puan" });
    expect(K.rekorBirlestir({ a: r(5) }, [{ a: r(9) }])).toMatchObject({ a: { enIyi: 9 } });
    expect(K.rekorBirlestir({ a: r(5, "dusuk") }, [{ a: r(9, "dusuk") }])).toMatchObject({ a: { enIyi: 5 } });
    const y = { "platform:1": 2 };
    expect(K.enBuyukBirlestir(y, [{ "platform:1": 1 }], 3), "geri gitmez").toBe(y);
    expect(K.enBuyukBirlestir(y, [{ "platform:1": 3 }], 3)).toEqual({ "platform:1": 3 });
    expect(K.ciftlikIlerleme({ surum: 4, gun: 3, xp: 50 })).toEqual([50, 3]);
    expect(K.ciftlikIlerleme({ surum: 5, gun: 3, xp: 50 }), "yeni sürümün kaydı alınmaz").toBeNull();
  });

  // Endless Mum'un çalışan sürümü yan klasördeyse (geliştirme makinesi) işlev gövdeleri BİREBİR karşılaştırılır.
  const EM = join(process.cwd(), "..", "wt-em-yayin", "src", "lib");
  const govde = (kaynak: string, ad: string): string => {
    const i = kaynak.search(new RegExp(`export function ${ad}\\b`));
    if (i < 0) return "";
    let d = 0, j = kaynak.indexOf("{", kaynak.indexOf(")", i));
    for (let k = j; k < kaynak.length; k++) {
      if (kaynak[k] === "{") d++;
      else if (kaynak[k] === "}" && --d === 0) { j = k; break; }
    }
    // Yorumlar karşılaştırılmaz (kural kodda), boşluklar tek boşluğa iner.
    return kaynak.slice(i, j + 1).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\s+/g, " ");
  };
  const EM_VAR = existsSync(join(EM, "bulutIlerleme.ts"));
  // Yan klasör yoksa (CI, başka makine) sessiz geçmesin: atlandığı çıktıda görünür.
  if (!EM_VAR) console.warn("⚠️ ATLANDI: Endless Mum yan klasörü (../wt-em-yayin) yok; kural işlevleri karşılaştırılmadı.");
  it.skipIf(!EM_VAR)("kural işlevleri Endless Mum'daki kopyayla birebir aynı (yan klasör yoksa ATLANDI)", () => {
    const em = readFileSync(join(EM, "bulutIlerleme.ts"), "utf8"), eb = readFileSync("src/lib/bulutIlerleme.ts", "utf8");
    for (const ad of ["kazanan", "yerlesimOzeti", "yerlesimBirlestir"]) expect(govde(eb, ad), ad).toBe(govde(em, ad));
    const emK = readFileSync(join(EM, "bulutKayit.ts"), "utf8"), ebK = readFileSync("src/lib/bulutKayit.ts", "utf8");
    for (const ad of ["ciftlikIlerleme", "rekorBirlestir", "enBuyukBirlestir", "zarfla", "zarfAc", "kayitUygula"]) expect(govde(ebK, ad), ad).toBe(govde(emK, ad));
    expect(govde(eb, "kazanan").length).toBeGreaterThan(100);
  });

  it("çiftlik anahtarı ve kayıt düzeyi oyunun kendisiyle aynı (yanlış anahtar = yedeksiz çiftlik)", () => {
    const m = readFileSync("src/pages/games/_ciftlikMantik.ts", "utf8");
    expect(m).toContain(`KAYIT_ANAHTARI = "${K.CIFTLIK_ANAHTARI}"`);
    expect(m).toMatch(new RegExp(`KAYIT_SURUM: number = ${K.CIFTLIK_DUZEY};`));
  });
});

// ---------------------------------------------------------------------------------------------
describe("☁️ Elif Ba YALNIZ kendi satırını yazar (eb-* / elifba)", () => {
  it("kartlar eb-quiz/eb-games, durum satırları app='elifba' ile gider", async () => {
    yerelYaz({ "elif-be": { elif: e(4, 100), be: e(2, 90) } });
    yerelYaz({ "elif-be": { te: e(1, 80) } }, GAMES);
    localStorage.setItem("elifba-placement-guest-v1", JSON.stringify({ "harf-2": { skipped: true, skippedAt: 5, bc: [] } }));
    localStorage.setItem(K.REKOR_ANAHTARI, JSON.stringify({ balon: { enIyi: 7, yon: "yuksek", oynama: 1, son: 1, birim: "puan" } }));
    await giris(A);
    expect(bulut.srs.map((r) => r.ns).sort()).toEqual(["eb-games", "eb-quiz", "eb-quiz"]);
    expect(new Set(bulut.srs.map((r) => r.app))).toEqual(new Set(["elifba"]));
    expect(bulut.durum.length).toBeGreaterThanOrEqual(2);
    expect(new Set(bulut.durum.map((r) => r.app))).toEqual(new Set(["elifba"]));
    expect(bulut.durum.map((r) => r.tur).sort()).toEqual(expect.arrayContaining(["kayit_rekor", "yerlesim"]));
  });
});

// ---------------------------------------------------------------------------------------------
describe("☁️ Elif Ba YALNIZ kendi satırını okur — Endless Mum'un verisi gelmez", () => {
  function emVerisiKoy() {
    // Endless Mum'da aynı hesapta, aynı kimlikli ve DAHA ÇOK çalışılmış kart + Endless Mum'un kayıtları.
    bulut.srs.push({ user_id: A, ns: "quiz", topic_id: "elif-be", item_id: "elif", entry: e(99, 999, 5), app: "endlessmum", updated_at: bulut.ts() });
    bulut.srs.push({ user_id: A, ns: "games", topic_id: "animals", item_id: "cat", entry: e(50, 999, 5), app: "endlessmum", updated_at: bulut.ts() });
    for (const tur of ["kayit_rekor", "kayit_ciftlik", "kayit_yildiz", "yerlesim", "tempo"]) {
      const veri = tur === "kayit_rekor" ? K.zarfla(K.KAYIT_TANIMLARI[1], { balon: { enIyi: 999, yon: "yuksek", oynama: 9, son: 9, birim: "puan" } })
        : tur === "kayit_ciftlik" ? K.zarfla(K.KAYIT_TANIMLARI[0], { surum: 4, gun: 99, xp: 9999, kiyafet: "EM elbisesi" })
          : tur === "kayit_yildiz" ? K.zarfla(K.KAYIT_TANIMLARI[2], { "platform:1": 3 })
            : tur === "yerlesim" ? { "elif-be": { skipped: true, skippedAt: 1 } }
              : { gunler: {} };
      bulut.durum.push({ user_id: A, app: "endlessmum", cihaz: "emcihaz1", tur, veri, updated_at: bulut.ts() });
    }
  }
  function ebVerisiKoy() {
    bulut.srs.push({ user_id: A, ns: "eb-quiz", topic_id: "elif-be", item_id: "be", entry: e(7, 700, 4), app: "elifba", updated_at: bulut.ts() });
    bulut.durum.push({ user_id: A, app: "elifba", cihaz: "ebtablet1", tur: "kayit_rekor", veri: K.zarfla(K.KAYIT_TANIMLARI[1], { kosu: { enIyi: 12, yon: "yuksek", oynama: 2, son: 2, birim: "metre" } }), updated_at: bulut.ts() });
  }
  const kontrol = () => {
    const q = yerel(), g = yerel(GAMES);
    expect(q["elif-be"]?.elif, "EM'in 'quiz' kartı Elif Ba'ya inmedi").toBeUndefined();
    expect(g.animals, "EM'in 'games' kartı inmedi").toBeUndefined();
    expect(q["elif-be"]?.be?.total, "Elif Ba'nın öteki cihazındaki kart geldi").toBe(7);
    const rekor = JSON.parse(localStorage.getItem(K.REKOR_ANAHTARI) || "{}");
    expect(rekor.balon, "EM'in rekoru gelmedi").toBeUndefined();
    expect(rekor.kosu?.enIyi, "Elif Ba'nın rekoru geldi").toBe(12);
    expect(localStorage.getItem(K.CIFTLIK_ANAHTARI), "EM'in çiftliği (kıyafeti) gelmedi").toBeNull();
    expect(localStorage.getItem(K.YILDIZ_ANAHTARI)).toBeNull();
    expect(localStorage.getItem("elifba-placement-guest-v1"), "EM'in atladığı konu gelmedi").toBeNull();
    expect(B.bulutDurumu().digerKaynak, "EM'in temposu sayılmadı").toBe(0);
  };

  it("sunucu süzgeçleri: her kart sorgusu ns ∈ {eb-quiz, eb-games}, her durum sorgusu app = elifba", async () => {
    emVerisiKoy(); ebVerisiKoy();
    await giris(A);
    kontrol();
    const secimler = bulut.istekler.filter((i) => i.tur === "from" && i.islem === "select");
    expect(secimler.length).toBeGreaterThan(0);
    for (const s of secimler) {
      if (s.ad === "srs_entries") expect(s.filtre, "kart sorgusu").toContain("in:ns=eb-quiz,eb-games");
      else expect(s.filtre, `${s.ad} sorgusu`).toContain("eq:app=elifba");
    }
  });

  it("sunucu süzgeci UYGULAMASA bile (ikinci savunma) Endless Mum'un satırı yerele yazılmaz", async () => {
    bulut.filtreYoksay = true;
    emVerisiKoy(); ebVerisiKoy();
    await giris(A);
    kontrol();
  });

  it("çekme sayfalı: 1000 satır sınırını aşan hesapta bütün kartlar gelir", async () => {
    for (let i = 0; i < 2300; i++) {
      bulut.srs.push({ user_id: A, ns: i % 2 ? "eb-games" : "eb-quiz", topic_id: `t${Math.floor(i / 100)}`, item_id: `i${i}`, entry: e(2, 10), app: "elifba", updated_at: bulut.ts() });
    }
    await giris(A);
    const say = (s: Record<string, Record<string, unknown>>) => Object.values(s).reduce((n, t) => n + Object.keys(t).length, 0);
    expect(say(yerel()) + say(yerel(GAMES))).toBe(2300);
  });
});

// ---------------------------------------------------------------------------------------------
describe("👪 misafir veri ve başka hesap (paylaşılan cihaz)", () => {
  it("sahibi olmayan (misafir) veri girişte hesaba eklenir", async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    expect(girisKarari(A)).toEqual({ tur: "esitle" });
    await giris(A);
    expect(bulut.srs.find((r) => r.item_id === "elif")?.user_id).toBe(A);
    expect(B.yerelSahibi()?.uid).toBe(A);
    expect(B.yerelSahibi()?.ozet, "başarılı eşitleme 'bulutta tam' özetini yazar").toBe(B.yerelOzet());
  });

  it("başka hesap girince eşitleme BAŞLAMAZ, veliye sorulur; 'Ayrı tut' tam veride yereli B'ninkine çevirir", async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    await giris(A);
    await cikis();
    expect(yerel()["elif-be"].elif.total, "çıkış yerel veriyi silmez").toBe(3);
    // B'nin hesabında kendi ilerlemesi var.
    bulut.srs.push({ user_id: Bk, ns: "eb-quiz", topic_id: "te-se", item_id: "te", entry: e(5, 60), app: "elifba", updated_at: bulut.ts() });
    const once = bulut.istekler.length;
    await giris(Bk);
    expect(bekleyenKarar()).toEqual({ uid: Bk, tam: true });
    expect(bulut.istekler.length, "karar verilmeden B'nin hesabına hiçbir istek gitmez").toBe(once);
    expect(ayriTut(Bk)).toBe(true);
    await bitir();
    expect(yerel()["elif-be"], "A'nın verisi cihazdan kalktı").toBeUndefined();
    expect(yerel()["te-se"].te.total, "B'nin verisi geldi").toBe(5);
    expect(bulut.srs.filter((r) => r.user_id === Bk).map((r) => r.item_id), "A'nın kartı B'ye yazılmadı").toEqual(["te"]);
    expect(bulut.srs.filter((r) => r.user_id === A).map((r) => r.item_id), "A'nın kartı kendi hesabında duruyor").toEqual(["elif"]);
  });

  it("A'nın son ilerlemesi gönderilmeden çıkıldıysa 'Ayrı tut' HİÇBİR ŞEY silmez; 'Bu hesaba ekle' birleştirir", async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    await giris(A);
    await cikis();
    // Çıkıştan sonra (ya da internetsiz) oynandı: yerel, A'nın bulutundaki hâlden ileride.
    yerelYaz({ "elif-be": { elif: e(4, 70) } });
    await giris(Bk);
    expect(bekleyenKarar()).toEqual({ uid: Bk, tam: false });
    expect(ayriTut(Bk)).toBe(false);
    expect(yerel()["elif-be"].elif.total, "veri sessizce kaybolmadı").toBe(4);
    expect(bulut.srs.some((r) => r.user_id === Bk)).toBe(false);
    hesabaBagla(Bk);
    await bitir();
    expect(bulut.srs.find((r) => r.user_id === Bk && r.item_id === "elif")?.entry.total).toBe(4);
    expect(B.yerelSahibi()?.uid).toBe(Bk);
  });

  it("cihazda korunacak veri yoksa başka hesap sorusuz açılır", async () => {
    B.sahibiYaz({ uid: A, ozet: null });
    expect(girisKarari(Bk)).toEqual({ tur: "esitle" });
  });
});

// ---------------------------------------------------------------------------------------------
describe("🗑️ silme: üç seçenek, sunucu yoksa hiçbir şey silinmez", () => {
  beforeEach(async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    localStorage.setItem(K.REKOR_ANAHTARI, JSON.stringify({ balon: { enIyi: 7, yon: "yuksek", oynama: 1, son: 1, birim: "puan" } }));
    bulut.srs.push({ user_id: A, ns: "quiz", topic_id: "animals", item_id: "cat", entry: e(9, 9), app: "endlessmum", updated_at: bulut.ts() });
    await giris(A);
  });

  it("RPC henüz kurulmamışsa: dürüst hata, cihazdaki veri yerinde", async () => {
    const r = await uygulamaVerisiniSil("elifba");
    expect(r.ok).toBe(false);
    expect(r.kurulmamis).toBe(true);
    expect(yerel()["elif-be"].elif.total).toBe(3);
    expect(localStorage.getItem(K.REKOR_ANAHTARI)).not.toBeNull();
  });

  it("Elif Ba verisi silinince hesaptaki Elif Ba satırları ve cihazdaki eşitlenen veri gider; Endless Mum'unki kalır", async () => {
    bulut.rpcVar.add("uygulama_verisini_sil");
    const r = await uygulamaVerisiniSil("elifba");
    expect(r.ok).toBe(true);
    expect(bulut.srs.map((x) => x.ns)).toEqual(["quiz"]);
    expect(yerel()).toEqual({});
    expect(localStorage.getItem(K.REKOR_ANAHTARI)).toBeNull();
    await B.esitle();
    expect(bulut.srs.filter((x) => x.ns.startsWith("eb-")), "silinen veri geri yazılmadı").toEqual([]);
    expect(bulut.istekler.filter((i) => i.tur === "rpc" && i.ad === "uygulama_verisini_sil").map((i) => i.args)).toEqual([{ _app: "elifba" }]);
  });

  it("Endless Mum verisi silinince cihazdaki Elif Ba verisine dokunulmaz", async () => {
    bulut.rpcVar.add("uygulama_verisini_sil");
    const r = await uygulamaVerisiniSil("endlessmum");
    expect(r.ok).toBe(true);
    expect(yerel()["elif-be"].elif.total).toBe(3);
    expect(bulut.srs.every((x) => x.ns.startsWith("eb-"))).toBe(true);
  });

  it("hesap silme fonksiyonu yoksa: hata, hiçbir şey silinmez; varsa hesap ve cihazdaki Elif Ba verisi gider", async () => {
    const r = await hesabiTamamenSil();
    expect(r.ok).toBe(false);
    expect(yerel()["elif-be"].elif.total).toBe(3);
    expect(B.bulutDurumu().uid).toBe(A);
    bulut.fonksiyonVar.add("hesap-sil");
    const r2 = await hesabiTamamenSil();
    expect(r2.ok).toBe(true);
    expect(bulut.silinenHesaplar).toEqual([A]);
    expect(yerel()).toEqual({});
    expect(B.yerelSahibi()).toBeNull();
    expect(B.bulutDurumu().uid).toBeNull();
  });

  it("konu sıfırlama: hesaptaki o konunun Elif Ba kartları silinir, buluttan geri gelmez", async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50) }, "te-se": { te: e(2, 40) } });
    await B.esitle();
    const r = await B.bulutKonuyuSil("quiz", "elif-be");
    expect(r.ok).toBe(true);
    expect(bulut.srs.map((x) => `${x.ns}/${x.topic_id}`).sort()).toEqual(["eb-quiz/te-se", "quiz/animals"]);
    yerelYaz({ "te-se": { te: e(2, 40) } });
    await B.esitle();
    expect(yerel()["elif-be"], "sıfırlanan konu geri gelmedi").toBeUndefined();
  });
});

// ---------------------------------------------------------------------------------------------
describe("☁️ ufak kurallar", () => {
  it("256 KB'ı aşan oyun kaydı kalıcı hata: kart söyler, aynı içerik yeniden gönderilmez", async () => {
    localStorage.setItem(K.CIFTLIK_ANAHTARI, JSON.stringify({ surum: 4, gun: 3, xp: 50 }));
    bulut.upsertHatasi.kayit_ciftlik = 'new row for relation "uygulama_durumu" violates check constraint "uygulama_durumu_boyut"';
    await giris(A);
    expect(B.bulutDurumu().buyukKayit).toEqual(["kayit_ciftlik"]);
    const say = () => bulut.istekler.filter((i) => i.islem === "upsert" && (i.args as { tur?: string }).tur === "kayit_ciftlik").length;
    const once = say();
    // Kalıcı sığmama "gönderilemedi" sayılmaz (denetim 2: her çıkış "ulaşılamadı" diyordu); kayıt cihazda
    // kaldığını sahip kaydı taşır, "Ayrı tut" onu silmez (`bulutEbDenetim2.test.ts`).
    expect(await B.esitle()).toBe(true);
    expect(B.yerelSahibi()?.sigmayan).toEqual(["kayit_ciftlik"]);
    expect(say()).toBe(once);
  });

  it("öğrenci (Hoca Modu) aktifken hiçbir şey gitmez", async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    setActiveStudentScope("ogr1");
    await giris(A);
    expect(bulut.istekler.filter((i) => i.tur === "rpc")).toEqual([]);
    setActiveStudentScope(null);
  });

  it("Google dönüş adresi: elifmim.com kendi kökü, geliştirmede yerel, başka her yerde elifmim.com", () => {
    expect(girisDonusAdresi({ hostname: "elifmim.com", origin: "https://elifmim.com" }, false)).toBe("https://elifmim.com");
    expect(girisDonusAdresi({ hostname: "www.elifmim.com", origin: "https://www.elifmim.com" }, false)).toBe("https://www.elifmim.com");
    expect(girisDonusAdresi({ hostname: "localhost", origin: "http://localhost:8080" }, true)).toBe("http://localhost:8080");
    expect(girisDonusAdresi({ hostname: "localhost", origin: "https://localhost" }, false), "uygulama içi (Capacitor)").toBe("https://elifmim.com");
    expect(girisDonusAdresi({ hostname: "elifmim.endless-mum.workers.dev", origin: "https://elifmim.endless-mum.workers.dev" }, false)).toBe("https://elifmim.com");
  });

  it("Google dönüşünden sonra girişin başlatıldığı sayfaya dönülür (bir kez, tazeyse, yalnız site içi yol)", async () => {
    const yonlendir: string[] = [];
    const istemci = { auth: { signInWithOAuth: async (o: { options: { redirectTo: string } }) => { yonlendir.push(o.options.redirectTo); return { error: null }; } } };
    expect(await googleIleGiris(istemci, "/ayarlar")).toBeNull();
    expect(yonlendir).toHaveLength(1);
    expect(girisDonusYolu()).toBe("/ayarlar");
    expect(girisDonusYolu(), "bir kez okunur").toBeNull();
    await googleIleGiris(istemci, "//kotu.example.com/x");
    expect(girisDonusYolu(), "site dışı yol alınmaz").toBeNull();
    await googleIleGiris(istemci, "/oyunlar");
    expect(girisDonusYolu(Date.now() + GIRIS_DONUS_MS + 1), "eski not kullanılmaz").toBeNull();
  });
});
