// ☁️ "İlerlemen kaybolmasın" kartı — kullanıcı kararı (plan-2026-12-21-kayit-ve-hesap.md): birkaç oyun
// bitince oyun SONUNDA; "Sonra" → birkaç gün sonra yeniden, en çok 3 kez; oyunun ortasında asla.
import { describe, it, expect, beforeEach } from "vitest";
import {
  EN_COK_GOSTERIM, ERTELEME_GUN, GEREKEN_OYUN, KENDILIGINDEN_SONRA_GUN, kartGosterilsinMi, yedekKartiGosterildi, yedekKartiOku,
  yedekKartiOyunBitti, yedekKartiSonra,
} from "@/lib/yedekKarti";

const GUN = 86_400_000;
const T0 = Date.UTC(2026, 11, 21);
const bag = (o: Partial<Parameters<typeof kartGosterilsinMi>[1]> = {}) => ({ girisli: false, ogrenci: false, yol: "/", simdi: T0, ...o });
const oyunlar = (n: number) => { for (let i = 0; i < n; i++) yedekKartiOyunBitti(); };

beforeEach(() => localStorage.clear());

describe("☁️ yedek kartı ne zaman çıkar", () => {
  it("birkaç oyun bitmeden çıkmaz; bitince ana sayfada ve oyun listesinde çıkar", () => {
    oyunlar(GEREKEN_OYUN - 1);
    expect(kartGosterilsinMi(yedekKartiOku(), bag())).toBe(false);
    oyunlar(1);
    expect(kartGosterilsinMi(yedekKartiOku(), bag())).toBe(true);
    expect(kartGosterilsinMi(yedekKartiOku(), bag({ yol: "/oyunlar" }))).toBe(true);
  });

  it("oyunun içinde, testte, kartlarda ASLA çıkmaz", () => {
    oyunlar(GEREKEN_OYUN + 2);
    for (const yol of ["/oyunlar/balon", "/oyunlar/macera", "/konu/elifba/elif-be", "/konu/elifba/elif-be/flashcard", "/prova", "/ezber/fatiha"]) {
      expect(kartGosterilsinMi(yedekKartiOku(), bag({ yol })), yol).toBe(false);
    }
  });

  it("girişliyken ya da öğrenci seçiliyken çıkmaz", () => {
    oyunlar(GEREKEN_OYUN);
    expect(kartGosterilsinMi(yedekKartiOku(), bag({ girisli: true }))).toBe(false);
    expect(kartGosterilsinMi(yedekKartiOku(), bag({ ogrenci: true }))).toBe(false);
  });

  it("'Sonra' → birkaç gün ve yeni bir oyun bitişi sonra yeniden; en çok 3 kez", () => {
    oyunlar(GEREKEN_OYUN);
    let simdi = T0;
    for (let i = 0; i < EN_COK_GOSTERIM; i++) {
      expect(kartGosterilsinMi(yedekKartiOku(), bag({ simdi })), `${i + 1}. gösterim`).toBe(true);
      yedekKartiSonra(simdi);
      expect(kartGosterilsinMi(yedekKartiOku(), bag({ simdi: simdi + GUN })), "hemen ertesi gün yok").toBe(false);
      simdi += ERTELEME_GUN * GUN + 1;
      expect(kartGosterilsinMi(yedekKartiOku(), bag({ simdi })), "gün doldu ama oyun bitmedi: açılışta çıkmaz").toBe(false);
      oyunlar(1);
    }
    expect(kartGosterilsinMi(yedekKartiOku(), bag({ simdi: simdi + 100 * GUN })), "3 kez 'Sonra' dendi").toBe(false);
  });

  // Denetim (21 Aralık 2026): kart hiç dokunulmazsa her açılışta sonsuza dek görünüyordu.
  it("dokunulmazsa gün başına bir kez sayılır; 3 ayrı gün görülüp dokunulmazsa 'Sonra' sayılır", () => {
    oyunlar(GEREKEN_OYUN);
    let simdi = T0 + 9 * 3_600_000;
    for (let gun = 0; gun < KENDILIGINDEN_SONRA_GUN; gun++) {
      for (let acilis = 0; acilis < 4; acilis++) {
        expect(kartGosterilsinMi(yedekKartiOku(), bag({ simdi })), `${gun + 1}. gün`).toBe(true);
        yedekKartiGosterildi(simdi + acilis * 60_000);
      }
      simdi += GUN;
    }
    expect(yedekKartiOku().sonraSayisi, "aynı günde kaç kez açılsa bir sayılır").toBe(0);
    // Dördüncü gün: kart açılmadan 'Sonra' sayılır.
    yedekKartiGosterildi(simdi);
    expect(yedekKartiOku().sonraSayisi).toBe(1);
    expect(kartGosterilsinMi(yedekKartiOku(), bag({ simdi }))).toBe(false);
  });
});
