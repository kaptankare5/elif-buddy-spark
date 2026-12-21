// 🔍 BAĞIMSIZ DENETİMİN BULDUKLARI (21 Aralık 2026) — Elif Ba hesap/yedek işinin (db6f944f) açıkları.
// Her test, düzeltmeden ÖNCEKİ kodda kırıldı (sınandı); numaralar denetim listesindeki maddeler.
// Sunucu bellekte taklit edilir (`_sahteBulut.ts`).
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import * as B from "@/lib/bulutIlerleme";
import * as K from "@/lib/bulutKayit";
import { setActiveStudentScope } from "@/data/srs";
import { oturumDegisti, ayriTut, bekleyenKarar, kararTemizle, eslenenYereliTemizle } from "@/lib/yerelSahip";
import { uygulamaVerisiniSil, hesabiTamamenSil } from "@/lib/hesapSilme";
import { oyunBitti } from "@/lib/oyunSonucu";
import { setYildiz } from "@/lib/bolumYildiz";
import { tempoDigerleriniAyarla } from "@/lib/soruTemposu";
import { SahteBulut, bitir, e } from "./_sahteBulut";

const A = "aaaaaaaa-0000-0000-0000-000000000001";
const Bk = "bbbbbbbb-0000-0000-0000-000000000002";
const QUIZ = "elifba-srs-quiz-guest-v1";
const YERLESIM = "elifba-placement-guest-v1";
const yerel = (k = QUIZ) => JSON.parse(localStorage.getItem(k) || "{}") as Record<string, Record<string, ReturnType<typeof e>>>;
const yerelYaz = (s: object, k = QUIZ) => localStorage.setItem(k, JSON.stringify(s));
const json = (k: string) => JSON.parse(localStorage.getItem(k) || "null");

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
afterEach(() => { B.bulutKullanici(null); setActiveStudentScope(null); });

// ---------------------------------------------------------------------------------------------
describe("1 · hesap silme isteği Endless Mum'un Edge Function sözleşmesine uyar", () => {
  it("onay gövdesi { onay: 'HESABI_SIL' } gider; işlev gövdesiz isteği reddettiği için eskiden silme hiç olmuyordu", async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    await giris(A);
    bulut.fonksiyonVar.add("hesap-sil");
    const r = await hesabiTamamenSil();
    expect(r.ok, r.hata).toBe(true);
    expect(bulut.istekler.filter((i) => i.tur === "invoke").map((i) => i.args)).toEqual([{ onay: "HESABI_SIL" }]);
    expect(bulut.silinenHesaplar).toEqual([A]);
    expect(bulut.cikislar, "hesap silinince yalnız bu cihazda çıkılır").toEqual(["local"]);
  });
});

// ---------------------------------------------------------------------------------------------
describe("2 · paylaşılan cihaz: aynı hesap geri gelince bu cihazdaki kendi kaydı iner, ezilmez", () => {
  const ciftlik = (xp: number, gun: number) => ({ surum: 4, gun, xp });
  async function aBuCihazdaOynadi() {
    localStorage.setItem(K.CIFTLIK_ANAHTARI, JSON.stringify(ciftlik(5000, 40)));
    localStorage.setItem(YERLESIM, JSON.stringify({ "harf-2": { skipped: true, skippedAt: 5, bc: [] } }));
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    await giris(A);
    expect(bulut.durum.some((r) => r.user_id === A && r.tur === "kayit_ciftlik")).toBe(true);
    await cikis();
  }
  async function bAyriTutar() {
    bulut.srs.push({ user_id: Bk, ns: "eb-quiz", topic_id: "te-se", item_id: "te", entry: e(5, 60), app: "elifba", updated_at: bulut.ts() });
    await giris(Bk);
    expect(bekleyenKarar()?.tam).toBe(true);
    expect(ayriTut(Bk)).toBe(true);
    await bitir();
    expect(localStorage.getItem(K.CIFTLIK_ANAHTARI), "A'nın çiftliği cihazdan kalktı").toBeNull();
    await cikis();
  }

  it("A (xp 5000) → B 'Ayrı tut' → A geri, 'Ayrı tut': A'nın çiftliği ve atladığı konu geri iner", async () => {
    await aBuCihazdaOynadi();
    await bAyriTutar();
    await giris(A);
    expect(bekleyenKarar()?.uid).toBe(A);
    expect(ayriTut(A)).toBe(true);
    await bitir();
    expect(json(K.CIFTLIK_ANAHTARI), "çiftlik bu cihazın kendi satırından geldi").toEqual(ciftlik(5000, 40));
    expect(json(YERLESIM)?.["harf-2"]?.skipped, "atlanan konu da geldi").toBe(true);
    expect(yerel()["elif-be"].elif.total).toBe(3);
    // Sonra yeni bir kayıt itilince A'nın kaydı yerinde (ileride olan kalır).
    await B.esitle();
    const satir = bulut.durum.find((r) => r.user_id === A && r.tur === "kayit_ciftlik");
    expect((satir?.veri as { veri: unknown }).veri).toEqual(ciftlik(5000, 40));
  });

  it("çekme düşerse geri (boş/yeni) yerel kendi satırının ÜSTÜNE yazılmaz; çekme gelince kayıt iner", async () => {
    await aBuCihazdaOynadi();
    await bAyriTutar();
    // A geri döner ama durum satırları okunamıyor (ağ koptu); bu arada çocuk yeni bir çiftlik başlattı.
    bulut.secimHatasi = "fetch failed";
    await giris(A);
    ayriTut(A);
    await bitir();
    localStorage.setItem(K.CIFTLIK_ANAHTARI, JSON.stringify(ciftlik(10, 1)));
    await B.esitle();
    const satir = () => bulut.durum.find((r) => r.user_id === A && r.tur === "kayit_ciftlik");
    expect((satir()?.veri as { veri: unknown }).veri, "A'nın 5000'lik kaydı ezilmedi").toEqual(ciftlik(5000, 40));
    bulut.secimHatasi = null;
    await B.esitle();
    expect(json(K.CIFTLIK_ANAHTARI), "ağ gelince ileri olan (5000) indi").toEqual(ciftlik(5000, 40));
  });

  it("hesap aynı kaldıkça kendi satır okunmaz (her çekmede kendi kopyası boşuna inmesin)", async () => {
    localStorage.setItem(K.CIFTLIK_ANAHTARI, JSON.stringify(ciftlik(50, 3)));
    await giris(A);
    expect(localStorage.getItem(B.KENDI_SATIR_ANAHTARI), "ilk girişteki okuma bitti").toBeNull();
    // Çocuk çiftliği yeniden başlattı (yerel geri): aynı hesapta kendi satırı onu geri ALMAZ.
    localStorage.setItem(K.CIFTLIK_ANAHTARI, JSON.stringify(ciftlik(0, 1)));
    await B.esitle();
    expect(json(K.CIFTLIK_ANAHTARI)).toEqual(ciftlik(0, 1));
  });
});

// ---------------------------------------------------------------------------------------------
describe("4 · 'Yalnız Endless Mum verisi' Survival dünyalarını da siler (Endless Mum gibi)", () => {
  beforeEach(async () => {
    bulut.rpcVar.add("uygulama_verisini_sil");
    bulut.dosyalar = [`${A}/dunya1/parca-0.bin`, `${A}/dunya1/ozet.json`, `${A}/dunya2/parca-0.bin`, `${Bk}/dunya1/parca-0.bin`];
    await giris(A);
  });

  it("kendi klasöründeki bütün dünya dosyaları silinir, başkasınınkine dokunulmaz", async () => {
    const r = await uygulamaVerisiniSil("endlessmum");
    expect(r.ok, r.hata).toBe(true);
    expect(bulut.dosyalar).toEqual([`${Bk}/dunya1/parca-0.bin`]);
  });

  it("silme izni yoksa (Storage boş liste döner) yarım kaldığı söylenir", async () => {
    bulut.depoSilmeIzni = false;
    const r = await uygulamaVerisiniSil("endlessmum");
    expect(r.ok).toBe(false);
    expect(r.yarim).toBe(true);
    expect(r.kurulmamis).toBeFalsy();
  });
});

// ---------------------------------------------------------------------------------------------
describe("6 · silme sırasında süren çekme silinen veriyi geri yazmaz", () => {
  it("çekme silmeden önce okunmuş eski kartları yerele ve hesaba geri yazmıyor", async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50), be: e(2, 40) } });
    await giris(A);
    bulut.rpcVar.add("uygulama_verisini_sil");
    let ac: () => void = () => {};
    bulut.cekmeKapisi = new Promise<void>((r) => { ac = r; });
    const es = B.esitle();
    await bitir();
    const sil = uygulamaVerisiniSil("elifba");
    await bitir();
    bulut.cekmeKapisi = null;
    ac();
    const [, r] = await Promise.all([es, sil]);
    await bitir();
    expect(r.ok, r.hata).toBe(true);
    expect(yerel(), "cihazda silinen kart geri gelmedi").toEqual({});
    expect(bulut.srs.filter((x) => x.user_id === A), "hesaba geri yazılmadı").toEqual([]);
    await B.esitle();
    expect(bulut.srs.filter((x) => x.user_id === A)).toEqual([]);
  });

  it("konu sıfırlama: buluttan silme ile yereli sıfırlama aynı pencerede (arada itme yok)", async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50) }, "te-se": { te: e(2, 40) } });
    await giris(A);
    const r = await B.bulutKonuyuSil("quiz", "elif-be", () => {
      const s = yerel(); delete s["elif-be"]; yerelYaz(s);
    });
    expect(r.ok).toBe(true);
    await B.esitle();
    expect(yerel()["elif-be"]).toBeUndefined();
    expect(bulut.srs.map((x) => x.topic_id)).toEqual(["te-se"]);
  });
});

// ---------------------------------------------------------------------------------------------
describe("8 · Hoca Modu öğrencisinin oyun kayıtları hesaba gitmez, silinmez", () => {
  it("öğrenci seçiliyken rekor/yıldız kendi anahtarına yazılır; veli girişinde hesaba yalnız velininki gider", async () => {
    oyunBitti("balon", 7);
    setActiveStudentScope("ogr1");
    oyunBitti("balon", 99);
    setYildiz("platform", 1, 3);
    setActiveStudentScope(null);
    expect(json(K.REKOR_ANAHTARI)?.balon?.enIyi, "velinin rekoru öğrencininkiyle ezilmedi").toBe(7);
    expect(localStorage.getItem(K.YILDIZ_ANAHTARI)).toBeNull();
    await giris(A);
    const rekor = bulut.durum.find((r) => r.tur === "kayit_rekor");
    expect((rekor?.veri as { veri: { balon: { enIyi: number } } }).veri.balon.enIyi).toBe(7);
    expect(bulut.durum.some((r) => r.tur === "kayit_yildiz"), "öğrencinin yıldızı hesaba gitmedi").toBe(false);
  });

  it("öğrenci aktifken hiçbir upsert/RPC gitmez (oyun bitse de)", async () => {
    setActiveStudentScope("ogr1");
    await giris(A);
    oyunBitti("balon", 12);
    setYildiz("party", 2, 2);
    await B.esitle();
    await B.kayitlariBulutaIt();
    expect(bulut.istekler.filter((i) => i.islem === "upsert" || i.tur === "rpc")).toEqual([]);
  });

  it("'Ayrı tut'/silme temizliği öğrencinin kartlarına ve kayıtlarına dokunmaz", () => {
    localStorage.setItem("elifba-srs-quiz-student-ogr1-v1", "{}");
    localStorage.setItem(`${K.REKOR_ANAHTARI}-ogrenci-ogr1`, "{}");
    localStorage.setItem(`${K.YILDIZ_ANAHTARI}-ogrenci-ogr1`, "{}");
    localStorage.setItem(`${K.CIFTLIK_ANAHTARI}-ogrenci-ogr1`, "{}");
    localStorage.setItem(`${K.BOLUM_ANAHTARLARI.platform}-ogrenci-ogr1`, "4");
    localStorage.setItem(K.REKOR_ANAHTARI, "{}");
    eslenenYereliTemizle();
    expect(localStorage.getItem(K.REKOR_ANAHTARI)).toBeNull();
    for (const k of ["elifba-srs-quiz-student-ogr1-v1", `${K.REKOR_ANAHTARI}-ogrenci-ogr1`, `${K.YILDIZ_ANAHTARI}-ogrenci-ogr1`,
      `${K.CIFTLIK_ANAHTARI}-ogrenci-ogr1`, `${K.BOLUM_ANAHTARLARI.platform}-ogrenci-ogr1`]) {
      expect(localStorage.getItem(k), k).not.toBeNull();
    }
  });
});

// ---------------------------------------------------------------------------------------------
describe("9 · 'henüz kurulmadı' yalnız gerçekten yoksa (404 / işlev bulunamadı)", () => {
  beforeEach(async () => { yerelYaz({ "elif-be": { elif: e(3, 50) } }); await giris(A); });

  it("Edge Function 404 → kurulmamış; 500 → kurulmamış DEĞİL (genel hata)", async () => {
    const r = await hesabiTamamenSil();
    expect(r.ok).toBe(false);
    expect(r.kurulmamis).toBe(true);
    bulut.fonksiyonVar.add("hesap-sil");
    bulut.fonksiyonDurumu = 500;
    const r2 = await hesabiTamamenSil();
    expect(r2.ok).toBe(false);
    expect(r2.kurulmamis, "500 kurulum eksiği değil").toBeFalsy();
    expect(yerel()["elif-be"].elif.total, "cihazdaki veriye dokunulmadı").toBe(3);
  });

  it("RPC'de izin/bağlantı hatası kurulmamış sayılmaz", async () => {
    bulut.rpcVar.add("uygulama_verisini_sil");
    bulut.hata = "permission denied for function uygulama_verisini_sil";
    const r = await uygulamaVerisiniSil("elifba");
    expect(r.ok).toBe(false);
    expect(r.kurulmamis).toBeFalsy();
    bulut.hata = null;
    bulut.rpcVar.delete("uygulama_verisini_sil");
    expect((await uygulamaVerisiniSil("elifba")).kurulmamis, "PGRST202 kurulmamış").toBe(true);
  });
});

// ---------------------------------------------------------------------------------------------
describe("ufak · karar beklerken ve test boşlukları", () => {
  it("hesap sorusu cevaplanmadan silme isteği gitmez ve nedeni 'karar' olur", async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    await giris(A);
    await cikis();
    yerelYaz({ "elif-be": { elif: e(4, 70) } });
    await giris(Bk);
    expect(bekleyenKarar()).not.toBeNull();
    bulut.rpcVar.add("uygulama_verisini_sil");
    const once = bulut.istekler.length;
    const r = await uygulamaVerisiniSil("elifba");
    expect(r.ok).toBe(false);
    expect(r.karar).toBe(true);
    expect(bulut.istekler.length).toBe(once);
    expect(yerel()["elif-be"].elif.total, "A'nın verisi silinmedi").toBe(4);
  });

  it("'Cihazdaki ilerlememi sil' hesaptan YALNIZ Elif Ba'yı siler: süzgeç düşse Endless Mum'un kartları giderdi", async () => {
    yerelYaz({ "elif-be": { elif: e(3, 50) } });
    localStorage.setItem(YERLESIM, JSON.stringify({ "harf-2": { skipped: true, skippedAt: 5, bc: [] } }));
    bulut.srs.push({ user_id: A, ns: "quiz", topic_id: "animals", item_id: "cat", entry: e(9, 9), app: "endlessmum", updated_at: bulut.ts() });
    bulut.durum.push({ user_id: A, app: "endlessmum", cihaz: "em1", tur: "yerlesim", veri: {}, updated_at: bulut.ts() });
    await giris(A);
    const r = await B.bulutIlerlemeyiSil();
    expect(r.ok).toBe(true);
    expect(bulut.srs.map((x) => x.ns)).toEqual(["quiz"]);
    expect(bulut.durum.filter((x) => x.tur === "yerlesim").map((x) => x.app)).toEqual(["endlessmum"]);
    const silmeler = bulut.istekler.filter((i) => i.islem === "delete");
    expect(silmeler.find((i) => i.ad === "srs_entries")?.filtre).toContain("in:ns=eb-quiz,eb-games");
    expect(silmeler.find((i) => i.ad === "uygulama_durumu")?.filtre).toContain("eq:app=elifba");
  });
});
