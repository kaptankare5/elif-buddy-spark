// 🔍 İKİNCİ BAĞIMSIZ DENETİM (21 Aralık 2026, `44048181`) — Elif Ba hesap/yedek işinin kalan açıkları.
// Numaralar denetim listesindeki maddeler. 3-6. maddelerin testleri düzeltmeden ÖNCEKİ kodda kırıldı
// (sınandı). 8. madde bekçidir: o korumalar bozulunca kırılır (bozarak sınandı).
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import * as B from "@/lib/bulutIlerleme";
import * as K from "@/lib/bulutKayit";
import { setActiveStudentScope } from "@/data/srs";
import { oturumDegisti, girisKarari, kararTemizle } from "@/lib/yerelSahip";
import { hesabiTamamenSil, uygulamaVerisiniSil } from "@/lib/hesapSilme";
import { cikisOncesiGonder } from "@/lib/hesap";
import { getOyunKaydi, oyunBitti } from "@/lib/oyunSonucu";
import { getYildiz, setYildiz } from "@/lib/bolumYildiz";
import { addStudent } from "@/lib/students";
import { ogrenciAnahtari } from "@/lib/ogrenciAnahtari";
import { tempoDigerleriniAyarla } from "@/lib/soruTemposu";
import { SahteBulut, bitir, e } from "./_sahteBulut";

const A = "aaaaaaaa-0000-0000-0000-000000000001";
const Bk = "bbbbbbbb-0000-0000-0000-000000000002";
const QUIZ = "elifba-srs-quiz-guest-v1";
const YERLESIM = "elifba-placement-guest-v1";
const yerel = (k = QUIZ) => JSON.parse(localStorage.getItem(k) || "{}") as Record<string, Record<string, ReturnType<typeof e>>>;
const yerelYaz = (s: object, k = QUIZ) => localStorage.setItem(k, JSON.stringify(s));
const json = (k: string) => JSON.parse(localStorage.getItem(k) || "null");
const ciftlik = (xp: number, gun: number) => ({ surum: 4, gun, xp });

let bulut: SahteBulut;
async function giris(uid: string) { bulut.uid = uid; oturumDegisti(uid); await bitir(); }
async function cikis() { oturumDegisti(null); await bitir(); }
const kapi = () => { let ac: () => void = () => {}; const p = new Promise<void>((r) => { ac = r; }); return { p, ac }; };
const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Sunucuya varan ama GEÇ işlenen yazma (`abortSignal` destekli; kesilince istemci hata görür, sunucu yine yazar). */
function gecIslenenYazma(varisMs: number) {
  B.__bulutIstemci(async () => {
    const c = bulut.istemci();
    const from = c.from.bind(c);
    c.from = ((t: string) => {
      const f = from(t);
      const upsert = (v: Record<string, unknown>, o?: { onConflict?: string }) => {
        let sinyal: AbortSignal | undefined;
        const islendi = bekle(varisMs).then(() => f.upsert(v, o));
        const obj = {
          abortSignal(s: AbortSignal) { sinyal = s; return obj; },
          then<A, B2>(res?: (x: { error: { message: string } | null }) => A, rej?: (e: unknown) => B2) {
            return new Promise<{ error: { message: string } | null }>((coz) => {
              sinyal?.addEventListener("abort", () => coz({ error: { message: "AbortError: signal is aborted" } }));
              void islendi.then((x) => coz(x as { error: { message: string } | null }));
            }).then(res, rej);
          },
        };
        return obj;
      };
      return { ...f, upsert };
    }) as B.BulutIstemci["from"];
    return c;
  });
}
const ebSatirlari = () => ({ srs: bulut.srs.filter((r) => r.app === "elifba"), durum: bulut.durum.filter((r) => r.app === "elifba") });

beforeEach(() => {
  localStorage.clear();
  setActiveStudentScope(null);
  B.__bulutSifirla();
  K.__kayitSifirla();
  kararTemizle();
  tempoDigerleriniAyarla([]);
  bulut = new SahteBulut();
  bulut.rpcVar.add("uygulama_verisini_sil");
  B.__bulutIstemci(async () => bulut.istemci());
});
afterEach(() => { B.bulutKullanici(null); setActiveStudentScope(null); });

// ---------------------------------------------------------------------------------------------
// Denetim 2, 1. madde (Endless Mum `ae8585ea` ile aynı çözüm): silmeden önce yola çıkmış yazma, silme
// bittikten SONRA sunucuya varıp silineni geri getiriyordu. Kapılar silme BEKLERKEN açılır.
describe("1 · yoldaki yazma silineni geri getiremez", () => {
  const buluttakiCiftlik = () => bulut.durum.filter((r) => r.app === "elifba" && r.tur === "kayit_ciftlik");

  it("asılı çiftlik gönderimi: silme onu bekler, sonra siler; kendi satırı okunsa da çiftlik dönmez", async () => {
    localStorage.setItem(K.CIFTLIK_ANAHTARI, JSON.stringify(ciftlik(500, 40)));
    await giris(A);
    localStorage.setItem(K.CIFTLIK_ANAHTARI, JSON.stringify(ciftlik(520, 41)));
    const k = kapi();
    bulut.upsertKapisi = k.p;
    const it = B.kayitlariBulutaIt(); await bitir();
    B.__silmeBeklemesi(300); // kapı silme BEKLERKEN açılsın (kesme, bekleme başlayınca sayılır)
    let bitti = false;
    const sil = uygulamaVerisiniSil("elifba").then((x) => { bitti = true; return x; });
    await bekle(60);
    expect(bitti, "silme yoldaki gönderimi bekliyor").toBe(false);
    bulut.upsertKapisi = null; k.ac(); await it;
    expect((await sil).ok).toBe(true); await bitir();
    expect(buluttakiCiftlik()).toEqual([]);
    await B.esitle(); await bitir();
    expect(localStorage.getItem(K.CIFTLIK_ANAHTARI), "kendi satırı okundu ama silinmişti").toBeNull();
    expect(buluttakiCiftlik()).toEqual([]);
  });

  it("asılı kart gönderimi: silme onu bekler; kartlar ne bulutta ne cihazda geri gelir", async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    await giris(A);
    yerelYaz({ "elif-be": { elif: e(3, 50), be: e(4, 60) } });
    const k = kapi();
    bulut.rpcKapisi = k.p;
    const it = B.bulutaIt(); await bitir();
    B.__silmeBeklemesi(300); // kapı silme BEKLERKEN açılsın (kesme, bekleme başlayınca sayılır)
    const sil = uygulamaVerisiniSil("elifba");
    await bekle(60);
    bulut.rpcKapisi = null; k.ac(); await it;
    expect((await sil).ok).toBe(true); await bitir();
    expect(ebSatirlari().srs).toEqual([]);
    await B.esitle(); await bitir();
    expect(yerel()).toEqual({});
    expect(ebSatirlari().srs).toEqual([]);
  });

  it("süre sınırında kesilen ama sunucuda GEÇ işlenen gönderim: doğrulama silmesi onu da siler", async () => {
    localStorage.setItem(K.CIFTLIK_ANAHTARI, JSON.stringify(ciftlik(500, 40)));
    await giris(A);
    gecIslenenYazma(100); // sunucu yazmayı 100 ms sonra işler
    B.__silmeBeklemesi(60); // yazma 60 ms'de kesilir, doğrulama silmesi ondan 60 ms sonra
    localStorage.setItem(K.CIFTLIK_ANAHTARI, JSON.stringify(ciftlik(520, 41)));
    const it = B.kayitlariBulutaIt(); await bekle(5);
    expect((await uygulamaVerisiniSil("elifba")).ok).toBe(true);
    await it; await bekle(150); await bitir();
    expect(buluttakiCiftlik()).toEqual([]);
  });

  it("kesilemeyen ve hiç cevap gelmeyen gönderim silmeyi durdurmaz (süre sınırı yarışla)", async () => {
    localStorage.setItem(K.CIFTLIK_ANAHTARI, JSON.stringify(ciftlik(500, 40)));
    await giris(A);
    bulut.upsertKapisi = new Promise<void>(() => {}); // sahte istemcide abortSignal yok
    B.__silmeBeklemesi(25);
    localStorage.setItem(K.CIFTLIK_ANAHTARI, JSON.stringify(ciftlik(520, 41)));
    void B.kayitlariBulutaIt(); await bitir();
    const r = await Promise.race([uygulamaVerisiniSil("elifba"), bekle(1500).then(() => "asili" as const)]);
    expect(r, "silme bitti").not.toBe("asili");
    expect((r as { ok: boolean }).ok).toBe(true);
    bulut.upsertKapisi = null;
  });

  it("silme sürerken yola çıkmak isteyen gönderim hiç gönderilmez", async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    await giris(A);
    yerelYaz({ "elif-be": { elif: e(4, 60) } });
    const once = bulut.istekler.length;
    const k = kapi();
    const sil = B.bulutSilinirken(async () => { await k.p; return 1; });
    expect(await B.bulutaIt()).toBe(0);
    expect(await B.kayitlariBulutaIt()).toBe(0);
    expect(bulut.istekler.length, "silme sürerken istek gitmedi").toBe(once);
    k.ac(); await sil;
  });

  it("işi silmeden önce başlamış ama isteği henüz çıkmamış gönderim de gönderilmez (nesil)", async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    await giris(A);
    yerelYaz({ "elif-be": { elif: e(4, 60) } });
    const once = bulut.istekler.filter((i) => i.ad === "srs_birlestir").length;
    const k = kapi();
    const it = B.bulutaIt(); // istemciyi beklerken silme başlar
    const sil = B.bulutSilinirken(async () => { await k.p; return 1; });
    expect(await it).toBe(0);
    expect(bulut.istekler.filter((i) => i.ad === "srs_birlestir").length).toBe(once);
    k.ac(); await sil;
  });

  it("'kendi satırını oku' işareti silme penceresi kapanınca kurulur", async () => {
    await giris(A);
    const k = kapi();
    const sil = B.bulutSilinirken(async () => { await k.p; return 1; });
    B.kendiSatiriniOku();
    expect(localStorage.getItem(B.KENDI_SATIR_ANAHTARI), "silme sürerken kurulmadı").toBeNull();
    k.ac(); await sil;
    expect(localStorage.getItem(B.KENDI_SATIR_ANAHTARI), "pencere kapanınca kuruldu").not.toBeNull();
  });
});

// ---------------------------------------------------------------------------------------------
describe("3 · hesaba sığmayan kayıt çıkışı 'ulaşılamıyor'a düşürmez; çıkıştan önce gönderme süreli", () => {
  it("256 KB'ı aşan çiftlik: çıkış öncesi gönderme 'tamam' der, ama 'Ayrı tut' o kaydı yine SİLMEZ", async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    localStorage.setItem(K.CIFTLIK_ANAHTARI, JSON.stringify(ciftlik(50, 3)));
    bulut.upsertHatasi.kayit_ciftlik = 'violates check constraint "uygulama_durumu_boyut"';
    await giris(A);
    expect(await cikisOncesiGonder(), "kalıcı sığmama 'ulaşılamadı' değildir").toBe(true);
    await cikis();
    await giris(Bk);
    expect(girisKarari(Bk), "kayıt yalnız bu cihazda: ayrı tutulursa kaybolurdu").toEqual({ tur: "sor", tam: false });
  });

  it("ağ asılı kalırsa çıkış öncesi gönderme süre dolunca 'gönderilemedi' der (çıkış beklemez)", async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    await giris(A);
    const k = kapi();
    bulut.cekmeKapisi = k.p;
    const bas = Date.now();
    expect(await cikisOncesiGonder(150)).toBe(false);
    expect(Date.now() - bas).toBeLessThan(2000);
    bulut.cekmeKapisi = null; k.ac(); await bitir();
  });
});

// ---------------------------------------------------------------------------------------------
describe("4 · kendi satırı okunurken imleç süzgeci kullanılmaz", () => {
  it("imleç kendi satırımızı çoktan geçmişken yerel temizlenirse çiftlik yine iner", async () => {
    localStorage.setItem(K.CIFTLIK_ANAHTARI, JSON.stringify(ciftlik(50, 3)));
    await giris(A);
    await B.esitle(); // kendi satırımız artık imlecin gerisinde
    expect(bulut.durum.some((r) => r.tur === "kayit_ciftlik")).toBe(true);
    B.kendiSatiriniOku();
    localStorage.removeItem(K.CIFTLIK_ANAHTARI);
    await B.esitle();
    expect(json(K.CIFTLIK_ANAHTARI)).toEqual(ciftlik(50, 3));
  });
});

// ---------------------------------------------------------------------------------------------
describe("5 · üst üste iki silme: biri bitince ötekinin penceresi açılmaz", () => {
  it("kısa silme biterken uzun silme sürüyorsa itme yine durur", async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    await giris(A);
    const k = kapi();
    const uzun = B.bulutSilinirken(() => k.p);
    await B.bulutSilinirken(async () => 1);
    yerelYaz({ "elif-be": { elif: e(3, 50), be: e(5, 80) } });
    const once = bulut.istekler.filter((i) => i.ad === "srs_birlestir").length;
    expect(await B.bulutaIt()).toBe(0);
    expect(bulut.istekler.filter((i) => i.ad === "srs_birlestir").length).toBe(once);
    k.ac(); await uzun;
  });
});

// ---------------------------------------------------------------------------------------------
describe("6 · Hoca Modu: güncellemeden önceki kayıtlar öğrenciye bir kez KOPYALANIR", () => {
  beforeEach(() => {
    oyunBitti("balon", 7);
    setYildiz("platform", 1, 3);
    localStorage.setItem(K.BOLUM_ANAHTARLARI.platform, "4");
  });

  it("öğrenci seçilince açılan bölüm, yıldız ve rekor yerinde; ana anahtar da yerinde (taşıma değil)", () => {
    setActiveStudentScope("ogr1");
    expect(getOyunKaydi("balon")?.enIyi).toBe(7);
    expect(getYildiz("platform", 1)).toBe(3);
    expect(localStorage.getItem(ogrenciAnahtari(K.BOLUM_ANAHTARLARI.platform))).toBe("4");
    setActiveStudentScope(null);
    expect(getOyunKaydi("balon")?.enIyi).toBe(7);
    expect(localStorage.getItem(K.BOLUM_ANAHTARLARI.platform)).toBe("4");
  });

  it("kopya öğrenci başına BİR KEZ: kopyadan sonra velinin kazandığı öğrenciye geçmez", () => {
    localStorage.clear();
    setActiveStudentScope("ogr3");
    expect(getOyunKaydi("balon"), "velinin kaydı yoktu").toBeNull();
    setActiveStudentScope(null);
    oyunBitti("balon", 5);
    setYildiz("platform", 2, 2);
    setActiveStudentScope("ogr3");
    expect(getOyunKaydi("balon"), "öğrencinin anahtarı boş ama kopya bir kez yapıldı").toBeNull();
    expect(getYildiz("platform", 2)).toBe(0);
  });

  it("öğrencinin kendi kaydı varsa üstüne yazılmaz; yeni eklenen öğrenciye velinin kaydı kopyalanmaz", () => {
    localStorage.setItem(`${K.REKOR_ANAHTARI}-ogrenci-ogr2`, JSON.stringify({ kosu: { enIyi: 3, yon: "yuksek", oynama: 1, son: 1, birim: "metre" } }));
    setActiveStudentScope("ogr2");
    expect(getOyunKaydi("balon")).toBeNull();
    expect(getOyunKaydi("kosu")?.enIyi).toBe(3);
    setActiveStudentScope(null);
    const yeni = addStudent("Zeynep")!;
    setActiveStudentScope(yeni.id);
    expect(getOyunKaydi("balon"), "yeni öğrenci sıfırdan başlar").toBeNull();
    expect(getYildiz("platform", 1)).toBe(0);
  });
});

// ---------------------------------------------------------------------------------------------
// Bekçiler: buluttaki veri yereldekinden FARKLI (başka cihazdan) — geri yazma olursa görünür.
describe("8 · silme sırasında süren işler — korumaların bekçileri", () => {
  async function baskaCihazVerisi() {
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    localStorage.setItem(K.CIFTLIK_ANAHTARI, JSON.stringify(ciftlik(50, 3)));
    await giris(A);
    // Girişten SONRA başka cihazdan gelen veri: yerelde yok.
    bulut.srs.push({ user_id: A, ns: "eb-quiz", topic_id: "te-se", item_id: "te", entry: e(9, 900), app: "elifba", updated_at: bulut.ts() });
    bulut.durum.push({ user_id: A, app: "elifba", cihaz: "tablet2", tur: "kayit_ciftlik", veri: K.zarfla(K.KAYIT_TANIMLARI[0], ciftlik(900, 60)), updated_at: bulut.ts() });
  }

  it("kart çekmesindeki nesil denetimi: silmeden önce okunan kartlar silinen yerele yazılmaz", async () => {
    await baskaCihazVerisi();
    // Silme çekmeleri BEKLEMEZ (yalnız yazmaları bekler): çekmeyi nesil denetimi korur.
    const k = kapi();
    bulut.cekmeKapisi = k.p;
    bulut.cekmeKapisiSuzgec = (i) => i.ad === "srs_entries";
    const cek = B.buluttanBirlestir();
    await bitir();
    expect((await uygulamaVerisiniSil("elifba")).ok).toBe(true);
    bulut.cekmeKapisi = null; k.ac();
    await cek; await bitir();
    expect(yerel(), "başka cihazın kartı silinen yerele gelmedi").toEqual({});
    expect(ebSatirlari().srs, "hesaba geri yazılmadı").toEqual([]);
  });

  it("kayıt çekmesindeki nesil denetimi: silmeden önce okunan çiftlik silinen yerele yazılmaz", async () => {
    await baskaCihazVerisi();
    const k = kapi();
    bulut.cekmeKapisi = k.p;
    bulut.cekmeKapisiSuzgec = (i) => i.filtre.includes("eq:tur=kayit_ciftlik");
    const cek = B.kayitlariBuluttanCek();
    await bitir();
    expect((await uygulamaVerisiniSil("elifba")).ok).toBe(true);
    bulut.cekmeKapisi = null; k.ac();
    await cek; await bitir();
    expect(localStorage.getItem(K.CIFTLIK_ANAHTARI), "başka cihazın çiftliği gelmedi").toBeNull();
  });

  // Yeni düzen (denetim 2, 1. madde): silme yalnız YOLDAKİ YAZMALARI bekler (`yazmaGonder` kümesi). Kapı
  // silme beklerken açılır.
  it("silme yoldaki gönderimin bitmesini bekler: gönderim silmeden ÖNCE varır, silme onu da siler", async () => {
    await baskaCihazVerisi();
    yerelYaz({ "elif-be": { elif: e(3, 50), be: e(4, 60) } });
    const k = kapi();
    bulut.rpcKapisi = k.p;
    const it = B.bulutaIt();
    await bitir();
    const sil = uygulamaVerisiniSil("elifba");
    await bitir();
    bulut.rpcKapisi = null; k.ac();
    await Promise.all([it, sil]); await bitir();
    expect(ebSatirlari().srs, "gönderim silinenleri geri yazmadı").toEqual([]);
  });

  it("yerleşim yazma beklemesi: kendi satırı okunamadan farklı yerel bayraklar onun üstüne yazılmaz", async () => {
    localStorage.setItem(YERLESIM, JSON.stringify({ "harf-2": { skipped: true, skippedAt: 5, bc: [] } }));
    await giris(A);
    expect(bulut.durum.some((r) => r.tur === "yerlesim")).toBe(true);
    B.kendiSatiriniOku();
    localStorage.setItem(YERLESIM, JSON.stringify({ "harf-5": { skipped: true, skippedAt: 9, bc: [] } }));
    bulut.secimHatasi = "fetch failed";
    await B.esitle();
    const satir = bulut.durum.find((r) => r.tur === "yerlesim");
    expect(Object.keys(satir!.veri as object), "kendi satırı ezilmedi").toEqual(["harf-2"]);
  });
});

// ---------------------------------------------------------------------------------------------
describe("üçüncü denetim · hesap silinince oturum internet olmasa da kapanır", () => {
  it("hesap silindi ama çıkış isteği sunucuya ulaşmadı: oturum yine bu cihazda kapanır (yerelOturumuKapat)", async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    await giris(A);
    bulut.fonksiyonVar.add("hesap-sil");
    bulut.cikisHatasi = { name: "AuthRetryableFetchError", message: "Failed to fetch" };
    expect((await hesabiTamamenSil()).ok).toBe(true);
    expect(bulut.cikislar).toEqual(["local"]);
    expect(bulut.yerelOturumSilindi, "yerel oturum silindi").toBe(1);
  });
});

// ---------------------------------------------------------------------------------------------
// Üçüncü denetimin iki bulgusu (Endless Mum `47d04afe` ile aynı çözüm):
//  F · silme sürerken oturum kapanırsa: yerel silinen hesabınsa yine temizlenir, başkasınınsa dokunulmaz.
//  D · 20 sn'lik kesme yazmanın başından değil, silme beklemeye başlayınca işler.
describe("üçüncü denetim · silme sürerken oturum kapanırsa; kesme yalnız silme beklerken", () => {
  const CIFTLIK = K.CIFTLIK_ANAHTARI;
  const buluttakiCiftlik = () => bulut.durum.filter((r) => r.app === "elifba" && r.tur === "kayit_ciftlik");

  it("F: silme sürerken silmeSuruyor; oturum kapansa da silinen hesabın cihazdaki verisi temizlenir, yeniden girişte hesaba dönmez", async () => {
    B.__silmeBeklemesi(300);
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    localStorage.setItem(CIFTLIK, JSON.stringify(ciftlik(500, 40)));
    await giris(A);
    localStorage.setItem(CIFTLIK, JSON.stringify(ciftlik(520, 41)));
    const k = kapi();
    bulut.upsertKapisi = k.p;
    const it0 = B.kayitlariBulutaIt(); await bitir();
    const sil = uygulamaVerisiniSil("elifba"); await bitir();
    expect(B.silmeSuruyor(), "silme sürüyor (çıkış kapalı olmalı)").toBe(true);
    await cikis(); // oturum yine de kapandı (ör. başka sekme)
    bulut.upsertKapisi = null; k.ac(); await it0;
    const r = await sil;
    expect(r.ok).toBe(true);
    expect(r.yerelSilindi).toBe(true);
    expect(B.silmeSuruyor()).toBe(false);
    expect(yerel()).toEqual({});
    expect(localStorage.getItem(CIFTLIK)).toBeNull();
    await giris(A); await bekle(50); await bitir();
    expect(ebSatirlari().srs, "silinen kartlar hesaba dönmedi").toEqual([]);
    expect(buluttakiCiftlik(), "silinen çiftlik hesaba dönmedi").toEqual([]);
  });

  it("F: 'yalnız Elif Ba' silinirken oturum kapandı ve yerel başka hesabın: yerele dokunulmaz", async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    await giris(A);
    const sil = uygulamaVerisiniSil("elifba");
    B.sahibiYaz({ uid: Bk, ozet: null });
    B.bulutKullanici(null);
    const r = await sil;
    expect(r.ok).toBe(true);
    expect(r.yerelSilindi).toBe(false);
    expect(yerel()["elif-be"]?.elif, "başka hesabın yereli yerinde").toBeTruthy();
  });

  it("F: hesap silinirken oturum kapandı: yerel silinen hesabınsa temizlenir, başkasınınsa dokunulmaz", async () => {
    bulut.fonksiyonVar.add("hesap-sil");
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    await giris(A);
    let sil = hesabiTamamenSil();
    B.bulutKullanici(null);
    let r = await sil;
    expect(r.ok).toBe(true);
    expect(r.yerelSilindi, "kendi yereli").toBe(true);
    expect(yerel()).toEqual({});
    expect(B.yerelSahibi()).toBeNull();

    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    bulut = new SahteBulut(); bulut.fonksiyonVar.add("hesap-sil");
    await giris(A);
    sil = hesabiTamamenSil();
    B.sahibiYaz({ uid: Bk, ozet: null });
    B.bulutKullanici(null);
    r = await sil;
    expect(r.ok).toBe(true);
    expect(r.yerelSilindi, "başka hesabın yereli").toBe(false);
    expect(yerel()["elif-be"]?.elif).toBeTruthy();
    expect(B.yerelSahibi()?.uid, "başka hesabın sahip kaydı yerinde").toBe(Bk);
  });

  it("D: silme yokken yavaş yazma kesilmez; süre sınırından uzun sürse de yedeklenir", async () => {
    B.__silmeBeklemesi(30);
    localStorage.setItem(CIFTLIK, JSON.stringify(ciftlik(500, 40)));
    await giris(A);
    localStorage.setItem(CIFTLIK, JSON.stringify(ciftlik(520, 41)));
    gecIslenenYazma(80); // yavaş ağ: sınırın iki katından uzun
    const n = await B.kayitlariBulutaIt();
    expect(n).toBeGreaterThan(0);
    expect(JSON.stringify(buluttakiCiftlik()[0]?.veri)).toContain('"xp":520');
  });

  it("D: kesme silmenin beklemeye başladığı andan sayılır (yazma eskiden başlamış olsa da)", async () => {
    B.__silmeBeklemesi(60);
    localStorage.setItem(CIFTLIK, JSON.stringify(ciftlik(500, 40)));
    await giris(A);
    gecIslenenYazma(60_000);
    localStorage.setItem(CIFTLIK, JSON.stringify(ciftlik(520, 41)));
    let yazmaBitti = false;
    const it0 = B.kayitlariBulutaIt().finally(() => { yazmaBitti = true; });
    await bekle(100);
    expect(yazmaBitti, "yazma sınırdan uzun süredir yolda; silme yokken kesilmedi").toBe(false);
    const t0 = Date.now();
    expect((await uygulamaVerisiniSil("elifba")).ok).toBe(true);
    expect(Date.now() - t0, "silme önce süre sınırı kadar bekledi").toBeGreaterThanOrEqual(55);
    await it0;
    expect(yazmaBitti).toBe(true);
  });
});
