// 🔍 İKİNCİ BAĞIMSIZ DENETİM (21 Aralık 2026, `44048181`) — Elif Ba hesap/yedek işinin kalan açıkları.
// Numaralar denetim listesindeki maddeler. 3-6. maddelerin testleri düzeltmeden ÖNCEKİ kodda kırıldı
// (sınandı). 8. madde bekçidir: o korumalar bozulunca kırılır (bozarak sınandı).
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import * as B from "@/lib/bulutIlerleme";
import * as K from "@/lib/bulutKayit";
import { setActiveStudentScope } from "@/data/srs";
import { oturumDegisti, girisKarari, kararTemizle } from "@/lib/yerelSahip";
import { uygulamaVerisiniSil } from "@/lib/hesapSilme";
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
    B.__silmeBeklemesi(0); // silme süren çekmeyi beklemesin: yalnız nesil denetimi korusun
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
    B.__silmeBeklemesi(0);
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

  it("silme, süren gönderimin bitmesini bekler: gönderim silmeden ÖNCE varır, silme onu da siler", async () => {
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
