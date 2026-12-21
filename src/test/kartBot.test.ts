// 🧕 Elifbâ Yarışı: kız adlı rakipler başörtülü, oyuncuyla aynı adlı rakip yok. Eskiden bütün botlar aynı kasklı
// figürdü, başın yanları ve ensesi SAÇ rengindeydi (Zeynep, Ayşe, Elif, Defne, Mira başı açık okunuyordu); dinî
// hassasiyet kuralı: "Kadın karakterler başörtülü ve tesettürlü" (`src/pages/games/CLAUDE.md`).
// ⚠️ KURAL DENETLENİR, AD VE ÖLÇÜ DEĞİL: kadroya yeni ad, yedeğe başka ad, ele başka boy gelince bekçi kırılmamalı;
// bağlantı kopunca (oyun örtüyü geçirmiyor, eski sabit ad listesine dönüyor, direksiyona ten vermiyor) kırılmalı.
// Oyun modeli `yarisciModeli`nden, kadroyu `yarisKadrosu`ndan alır; burada aynı işlevler çağrılır, oyunun kaynağı da
// o işlevleri çağırıyor mu diye taranır (denetçi bozmaları, 21 Aralık 2026: üç bağlantı bozması 88/88 geçiyordu).
import { describe, it, expect, afterEach } from "vitest";
import * as THREE from "three";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { kartKabugu, SAC, PLAYER_COLOR } from "@/pages/games/_kartModel";
import { yarisciModeli } from "@/pages/games/_kartSurucu";
import { BOTLAR, YEDEK, botKadrosu, yarisKadrosu, type KadroBot } from "@/pages/games/_kartBotlar";
import { geoSekli, titreyenler } from "@/test/_titreme";
import { DOLAP, oyunSecimi, oyuncuKarakteri } from "@/lib/dolap";
import { OYUNCU_GORUNUMLERI, oyuncuGorunumYaz, type OyuncuGorunum } from "@/lib/karakter";

const TEN = new THREE.Color(0xffdcbc);
const ayni = (C: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number, c: THREE.Color) =>
  Math.abs(C.getX(i) - c.r) + Math.abs(C.getY(i) - c.g) + Math.abs(C.getZ(i) - c.b) < 1e-4;
const renkVar = (g: THREE.BufferGeometry, hex: number) => {
  const C = g.getAttribute("color"), c = new THREE.Color(hex);
  for (let i = 0; i < C.count; i++) if (ayni(C, i, c)) return true;
  return false;
};
const SECIMLER = Object.keys(OYUNCU_GORUNUMLERI) as OyuncuGorunum[];
/** Oyuncu `c`yi seçmişken oyunun kuracağı kadro (oyun da `yarisKadrosu`nu çağırır; bekçi aşağıda). */
function secimle<T>(c: OyuncuGorunum, f: () => T): T {
  localStorage.clear();
  oyuncuGorunumYaz(c);
  try { return f(); } finally { localStorage.clear(); }
}
afterEach(() => localStorage.clear());

type Kutu = { b: number; kutu: THREE.Box3; yuzlu: boolean; renkler: THREE.Color[] };
/** Kutu başına 36 köşe (dizinsiz): her kutunun sınırı, renkleri, ön yüzünde yüz dokusu var mı. */
function kutular(g: THREE.BufferGeometry): Kutu[] {
  const P = g.getAttribute("position"), C = g.getAttribute("color"), U = g.getAttribute("uv"), out: Kutu[] = [];
  for (let b = 0; b + 36 <= P.count; b += 36) {
    const k = new THREE.Box3(), renkler: THREE.Color[] = [];
    let yuzlu = false;
    for (let i = b; i < b + 36; i++) {
      k.expandByPoint(new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)));
      if (U.getX(i) > 0.5 + 1e-6) yuzlu = true;
      const c = new THREE.Color(C.getX(i), C.getY(i), C.getZ(i));
      if (!renkler.some((r) => r.equals(c))) renkler.push(c);
    }
    out.push({ b, kutu: k, yuzlu, renkler });
  }
  return out;
}
const renkli = (ks: Kutu[], hex: number) => { const c = new THREE.Color(hex); return ks.filter((k) => k.renkler.some((r) => Math.abs(r.r - c.r) + Math.abs(r.g - c.g) + Math.abs(r.b - c.b) < 1e-4)); };

/**
 * Göz iki rengi ayırt eder mi: biri gri (doygunluk düşük) öbürü renkliyse; ikisi de griyken açıklıkları 0.3'ten fazla
 * ayrıysa; ikisi de renkliyken TONLARI 30°'den fazla ayrıysa (açıklık farkı yetmez: koyusu da açığı da aynı renk ailesi
 * okunur). ⚠️ Düz RGB uzaklığı yetmez: gül kurusu (0x8c3b55) ile oyuncunun pembe örtüsü (0xef7aa1) RGB'de uzak ama ikisi
 * de "pembe" okunuyordu (denetçi, 21 Aralık 2026).
 */
function ayirtEdilir(a: number, b: number): boolean {
  const A = new THREE.Color(a).getHSL({ h: 0, s: 0, l: 0 }), B = new THREE.Color(b).getHSL({ h: 0, s: 0, l: 0 });
  const gri = (x: { s: number; l: number }) => x.s < 0.2 || x.l < 0.12 || x.l > 0.9;
  if (gri(A) !== gri(B)) return true;
  if (gri(A)) return Math.abs(A.l - B.l) > 0.3;
  const dh = Math.abs(A.h - B.h) * 360;
  return Math.min(dh, 360 - dh) > 30;
}

describe("🧕 kız adlı botlar başörtülü", () => {
  it("cinsiyet veridir: her kız botun örtü rengi var, erkeklerin yok; örtüler birbirinden, tenden ve saçlardan ayrı", () => {
    for (const b of [...BOTLAR, ...YEDEK.kiz, ...YEDEK.erkek]) expect(b.ortu !== undefined, b.ad).toBe(b.kiz);
    expect(BOTLAR.some((b) => b.kiz) && BOTLAR.some((b) => !b.kiz)).toBe(true);
    const ortuler = [...BOTLAR, ...YEDEK.kiz].filter((b) => b.kiz).map((b) => b.ortu!);
    expect(new Set(ortuler).size).toBe(ortuler.length);
    for (const o of ortuler) {
      expect(new THREE.Color(o).getHexString()).not.toBe(TEN.getHexString());
      expect((SAC as readonly number[]).includes(o)).toBe(false);
    }
  });

  // Kız botun başı: yüz (gözler, yanaklar, ağız) açık; saç çizgisi, başın yanları ve çene altı örtülü; ten yalnız ellerde;
  // örtü kaskın ALTINDA. Noktalar başın kendisinden ve yüz dokusunun satırlarından türetilir (atlas 16×16: gözler 6-9.
  // satır, yanak 10-11, ağız 11-12); ölçü değişince bekçi kendini ayarlar.
  it("kız botta ten rengi yalnız ellerde, saç rengi yok; yüz açık, saç çizgisi/yanlar/boyun örtülü; örtü kaskın altında", () => {
    for (const c of SECIMLER) {
      secimle(c, () => yarisKadrosu()).forEach((b, i) => {
        const no = i + 1;
        const g = kartKabugu(b.renk, no, { ortu: b.ortu }).geo.toNonIndexed();
        const ks = kutular(g), ic = ks.map((k) => k.kutu);
        expect(renkVar(g, SAC[no % SAC.length]), `${b.ad}: saç rengi`).toBe(!b.kiz);
        const bas = ks.filter((k) => k.yuzlu);
        expect(bas.length, `${b.ad}: yüzlü tek baş`).toBe(1);
        const B = bas[0].kutu, en = B.max.x - B.min.x, boy = B.max.y - B.min.y;
        const satir = (r: number) => B.max.y - (r / 16) * boy, sutun = (s: number) => ((s - 8) / 16) * en;
        // Ten yalnız iki elde: ikisi aynalı, ikisi de başın altında (yüz ten değil beyaz köşe + yüz dokusudur).
        const tenli = renkli(ks, 0xffdcbc).map((k) => k.kutu);
        expect(tenli.length, `${b.ad}: ten rengi ikiden fazla kutuda`).toBe(2);
        const [e1, e2] = tenli.map((k) => k.getCenter(new THREE.Vector3()));
        expect(Math.abs(e1.x + e2.x) < 1e-4 && Math.abs(e1.y - e2.y) < 1e-4 && Math.abs(e1.z - e2.z) < 1e-4, `${b.ad}: eller aynalı değil`).toBe(true);
        for (const k of tenli) expect(k.max.y <= B.min.y + 1e-6, `${b.ad}: ten rengi başın hizasında`).toBe(true);
        if (!b.kiz) return;
        const on = B.max.z + 0.01;
        for (const [s, r, ne] of [[4.5, 8, "göz"], [11.5, 8, "göz"], [1.5, 11, "yanak"], [14.5, 11, "yanak"], [8, 12.5, "ağız"]] as const) {
          const p = new THREE.Vector3(sutun(s), satir(r), on);
          expect(ic.some((k) => k.containsPoint(p)), `${b.ad}: ${ne} örtünün altında`).toBe(false);
        }
        const kapali = (p: THREE.Vector3, ne: string) => expect(ic.some((k) => k.containsPoint(p)), `${b.ad}: ${ne} açık`).toBe(true);
        for (const r of [0.5, 2, 4]) for (const s of [3, 8, 13]) kapali(new THREE.Vector3(sutun(s), satir(r), on), `saç çizgisi (${s}, ${r})`);
        const ortaY = (B.min.y + B.max.y) / 2;
        for (const sx of [-1, 1]) for (const z of [B.max.z - 0.1, B.min.z + 0.1]) kapali(new THREE.Vector3(sx * (B.max.x + 0.01), ortaY, z), `başın yanı (${sx}, ${z.toFixed(2)})`);
        for (const z of [B.max.z - 0.15, B.min.z + 0.15]) kapali(new THREE.Vector3(0, B.min.y - 0.01, z), `çene altı/boyun (${z.toFixed(2)})`);
        // Örtü kaskın ALTINDA: kask parçaları (kart renginde, başın hizasında) örtünün önündedir; gözlerin üstüne çıkan
        // her örtü parçasının üst kenarını önden bir kask parçası örter (eskiden bant kaskın 14 cm önündeydi).
        const kask = renkli(ks, b.renk).map((k) => k.kutu).filter((k) => k.min.y >= B.min.y);
        const kaskOn = Math.max(...kask.map((k) => k.max.z));
        const gozY = satir(8);
        // Baş kutusu sayılmaz: yanları örtü renginde ama önü yüzdür.
        for (const o of renkli(ks, b.ortu!).filter((k) => !k.yuzlu).map((k) => k.kutu)) {
          expect(o.max.z < kaskOn, `${b.ad}: örtü kaskın önünden taşıyor (${o.max.z.toFixed(2)} ≥ ${kaskOn.toFixed(2)})`).toBe(true);
          if (o.max.y <= gozY || o.max.z <= B.max.z) continue;
          const ortulu = kask.some((k) => k.max.z > o.max.z && k.min.y <= o.max.y && o.max.y <= k.max.y);
          expect(ortulu, `${b.ad}: örtünün üst kenarı (y ${o.max.y.toFixed(2)}) önden kaskla örtülmüyor`).toBe(true);
        }
      });
    }
  });

  it("başörtüsü kartın ve figürün öbür yüzleriyle aynı düzlemde üst üste binmez (titreme)", () => {
    const hatalar: string[] = [];
    for (const b of [...BOTLAR, ...YEDEK.kiz]) {
      const g = kartKabugu(0x22c55e, 1, { ortu: b.ortu }).geo.toNonIndexed();
      for (const t of titreyenler(geoSekli(g))) hatalar.push(`${b.ad}: ${t}`);
      if (!b.kiz) continue;
      // Örtü kutuları AYNI renkteki yüzlerle de çakışmaz: kartın atlası her yüze pah çerçevesini kendi boyunda gerer,
      // aynı düzlemde üst üste binen iki aynı renk yüz de çizgili titrer. Her kutuya ayrı "renk" verilip yeniden bakılır.
      const ortuKutu = new Set(renkli(kutular(g), b.ortu!).map((k) => k.b / 36));
      expect(ortuKutu.size, `${b.ad}: örtü kutusu yok`).toBeGreaterThan(0);
      const sekil = geoSekli(g);
      const ayri = { ...sekil, yuzler: sekil.yuzler.map((y) => ({ ...y, renk: String(y.kutu) })) };
      for (const t of titreyenler(ayri)) {
        const [, a, c] = /kutu (\d+)–(\d+)/.exec(t)!;
        if (ortuKutu.has(+a) || ortuKutu.has(+c)) hatalar.push(`${b.ad} (aynı renk dahil): ${t}`);
      }
    }
    expect(hatalar.slice(0, 12)).toEqual([]);
  });

  // Kartın malzemesi DOKULUDUR (pah atlası her yüzün kenarına kendi boyunda çerçeve gerer): aynı renkli iki yüz de aynı
  // düzlemde üst üste binerse çizgili titrer. Kaskın tepesi ile ensesi aynı genişlikteydi, yan yüzleri ±0.66'da aynı
  // düzlemde titriyordu (Elif Ba'da ölçüldü, 21 Aralık 2026). Botlar oyundaki gibi: her iki seçimin kadrosu (yedek dahil).
  it("her bot (oyundaki rengi ve örtüsüyle) titremez; dokulu tarama: aynı renk de sayılır (kask, başörtüsü)", () => {
    const hatalar: string[] = [];
    for (const c of SECIMLER) {
      secimle(c, () => yarisKadrosu()).forEach((b, i) => {
        for (const t of titreyenler(geoSekli(kartKabugu(b.renk, i + 1, { ortu: b.ortu }).geo, { doku: true }))) hatalar.push(`${c}/${b.ad}: ${t}`);
      });
    }
    expect(hatalar.slice(0, 12)).toEqual([]);
    // Bekçi boş değil: üstleri aynı düzlemde, AYNI renkli iki dokulu kutu dokusuz taramada sayılmaz, dokuluda sayılır;
    // uv'si sabit (tek doku noktası, oyuncunun sürücüsü gibi) olanlar dokuluda da sayılmaz.
    const ikiKutu = (sabitUv: boolean) => {
      const g = [new THREE.BoxGeometry(1, 1, 1), new THREE.BoxGeometry(0.2, 0.6, 0.4).translate(0, 0.2, 0)].map((x) => x.toNonIndexed());
      const out = new THREE.BufferGeometry();
      for (const ad of ["position", "normal", "uv"] as const) {
        const l = [...g[0].getAttribute(ad).array, ...g[1].getAttribute(ad).array];
        out.setAttribute(ad, new THREE.Float32BufferAttribute(sabitUv && ad === "uv" ? l.map(() => 0.25) : l, ad === "uv" ? 2 : 3));
      }
      out.setAttribute("color", new THREE.Float32BufferAttribute(new Array(72 * 3).fill(0.5), 3));
      return out;
    };
    expect(titreyenler(geoSekli(ikiKutu(false)))).toEqual([]);
    expect(titreyenler(geoSekli(ikiKutu(false), { doku: true })).length).toBeGreaterThan(0);
    expect(titreyenler(geoSekli(ikiKutu(true), { doku: true }))).toEqual([]);
  });

  it("örtü çizim çağrısı eklemez: bot yine tek geometri, grup yok", () => {
    const kiz = BOTLAR.find((b) => b.kiz)!;
    expect(kartKabugu(0x22c55e, 1, { ortu: kiz.ortu }).geo.groups.length).toBe(0);
  });
});

describe("🧒 kadro: oyuncuyla aynı adlı rakip yok, adlar ve renkler ayrı", () => {
  // Kural her olası oyuncu adıyla denenir: seçilebilen karakterler, kadrodaki her ad (büyük/küçük harfle) ve yedekler.
  const ADLAR = [...new Set([
    ...SECIMLER.map((c) => OYUNCU_GORUNUMLERI[c].ad),
    ...BOTLAR.flatMap((b) => [b.ad, b.ad.toLocaleUpperCase("tr")]),
    ...[...YEDEK.kiz, ...YEDEK.erkek].map((b) => b.ad), "Kimse",
  ])];
  const kurallar = (oyuncu: string, kadro: KadroBot[], sayi: number) => {
    const k = (s: string) => s.toLocaleLowerCase("tr");
    expect(kadro.length, oyuncu).toBe(sayi);
    expect(kadro.map((b) => k(b.ad)), `${oyuncu}: oyuncunun adı kadroda`).not.toContain(k(oyuncu));
    expect(new Set(kadro.map((b) => k(b.ad))).size, `${oyuncu}: aynı ad iki botta`).toBe(sayi);
    kadro.forEach((b, i) => {
      expect(b.kiz, `${oyuncu}: ${i}. sıranın cinsi değişti`).toBe(BOTLAR[i].kiz);
      expect(b.ortu !== undefined, `${oyuncu}: ${b.ad} örtü`).toBe(b.kiz);
    });
    expect(new Set(kadro.map((b) => b.renk)).size, `${oyuncu}: iki bot aynı kart renginde`).toBe(sayi);
    expect(kadro.map((b) => b.renk), `${oyuncu}: bot oyuncunun renginde`).not.toContain(PLAYER_COLOR);
    const o = kadro.filter((b) => b.kiz).map((b) => b.ortu);
    expect(new Set(o).size, `${oyuncu}: iki kız bot aynı örtüde`).toBe(o.length);
  };

  it("her olası oyuncu adında: oyuncunun adı yok, adlar benzersiz, cins ve örtü yerinde, kart ve örtü renkleri ayrı", () => {
    for (const ad of ADLAR) for (const sayi of [BOTLAR.length, 4]) kurallar(ad, botKadrosu(ad, sayi), sayi);
  });

  it("yedek kalmasa da ÇÖKMEZ: ad benzersiz kalır, oyuncunun adı yine yok", () => {
    const bos = { kiz: [], erkek: [] };
    for (const ad of ADLAR) kurallar(ad, botKadrosu(ad, BOTLAR.length, bos), BOTLAR.length);
    // Yedeğin adı da kadroda varsa atlanır, sıradaki denenir; o da yoksa ek gelir.
    const ayniAd = { kiz: BOTLAR.filter((b) => b.kiz).map((b) => ({ ...b, renk: 0x111111 })), erkek: [] };
    for (const ad of ADLAR) kurallar(ad, botKadrosu(ad, BOTLAR.length, ayniAd), BOTLAR.length);
  });

  // Yerine gelen bot çıkanın kartını ve örtüsünü devralmaz: Elif seçen çocukta yedek, Elif botun pembe kartını ve gül
  // kurusu örtüsünü alınca oyuncunun pembe örtüsüne çok yakın duruyordu (denetçi, 21 Aralık 2026).
  it("yedek botun kart ve örtü rengi oyuncudan, dolaptaki örtülerden ve öbür botlardan belirgin ayrı", () => {
    const dolapOrtu = DOLAP.filter((p) => p.tur === "basortu" && p.basortu !== undefined).map((p) => p.basortu!);
    expect(dolapOrtu.length).toBeGreaterThan(0);
    for (const [tur, liste] of Object.entries(YEDEK)) {
      liste.forEach((y, i) => {
        const kartlar = [PLAYER_COLOR, ...BOTLAR.map((_, j) => botKadrosu("Kimse")[j].renk), ...liste.filter((_, j) => j !== i).map((x) => x.renk)];
        for (const r of kartlar) expect(ayirtEdilir(y.renk, r), `${tur} yedek ${y.ad}: kartı #${r.toString(16)} gibi`).toBe(true);
        if (!y.kiz) return;
        const ortuler = [...dolapOrtu, ...BOTLAR.filter((b) => b.kiz).map((b) => b.ortu!), ...liste.filter((_, j) => j !== i).map((x) => x.ortu!)];
        for (const r of ortuler) expect(ayirtEdilir(y.ortu!, r), `${tur} yedek ${y.ad}: örtüsü #${r.toString(16)} gibi`).toBe(true);
      });
    }
    // Ölçüt boş değil: eski devralma (gül kurusu) oyuncunun gül örtüsüyle ayırt edilmez sayılır.
    expect(ayirtEdilir(0x8c3b55, 0xef7aa1)).toBe(false);
  });
});

describe("🔌 oyunun bağlantısı (KartGame → kadro → model)", () => {
  it("oyuncunun seçimine göre kadro: seçilen karakterin adı yok, kız botlar örtülü, erkekler saçlı, her bot kendi kartında", () => {
    const mat = new THREE.MeshBasicMaterial();
    for (const c of SECIMLER) {
      secimle(c, () => {
        expect(OYUNCU_GORUNUMLERI[oyunSecimi()].ad).toBe(OYUNCU_GORUNUMLERI[c].ad);
        const kadro = yarisKadrosu(9);
        expect(kadro.map((b) => b.ad)).not.toContain(OYUNCU_GORUNUMLERI[c].ad);
        kadro.forEach((b, i) => {
          const m = yarisciModeli(i + 1, { bot: b }, mat);
          expect(m.direksiyon, `${b.ad}: botta ayrı direksiyon`).toBeNull();
          expect(m.renk).toBe(b.renk);
          expect(renkVar(m.kabuk, b.renk), `${c}/${b.ad}: kart kendi renginde değil`).toBe(true);
          if (b.kiz) expect(renkVar(m.kabuk, b.ortu!), `${c}/${b.ad}: başı açık (örtü geçmedi)`).toBe(true);
          expect(renkVar(m.kabuk, SAC[(i + 1) % SAC.length]), `${c}/${b.ad}: saç`).toBe(!b.kiz);
        });
        // Oyuncu: dolaptaki çocuk + elleri çocuğun teninde olan direksiyon.
        const tanim = oyuncuKarakteri();
        // Kız oyuncunun (varsayılan) örtüsü hiçbir kız botun örtüsüyle karışmaz: yedek bot çıkanın örtüsünü devralınca
        // gül kurusu, oyuncunun pembe örtüsünün yanında duruyordu.
        if (tanim.basortu !== undefined) {
          for (const b of kadro.filter((x) => x.kiz)) expect(ayirtEdilir(b.ortu!, tanim.basortu), `${c}: ${b.ad}'nın örtüsü oyuncununki gibi`).toBe(true);
        }
        const o = yarisciModeli(0, { oyuncu: tanim }, mat);
        expect(o.renk).toBe(PLAYER_COLOR);
        expect(o.direksiyon, `${c}: oyuncuda direksiyon yok`).not.toBeNull();
        expect(renkVar(o.direksiyon!.geometry, tanim.ten), `${c}: direksiyondaki eller çocuğun teninde değil`).toBe(true);
      });
    }
  });

  // Oyunun kaynağı: kadroyu ve modeli YALNIZ bu işlevlerden alır. Eskiden oyun `kartKabugu`/`direksiyonDugumu`yu kendisi
  // çağırıyordu; örtüyü geçirmemek, sabit ad listesine dönmek, direksiyona teni vermemek hiçbir bekçiye takılmıyordu.
  it("KartGame kadroyu `yarisKadrosu`ndan, modeli `yarisciModeli`nden alır, botun tanımını olduğu gibi geçirir", () => {
    const kaynak = readFileSync(join(process.cwd(), "src/pages/games/KartGame.tsx"), "utf8");
    for (const yasak of ["kartKabugu", "oyuncuKabugu", "direksiyonDugumu", "botKadrosu", "BOTLAR", "BOT_COLORS"]) {
      expect(new RegExp(`\\b${yasak}\\b`).test(kaynak), `KartGame ${yasak}'yı doğrudan kullanıyor`).toBe(false);
    }
    expect(/const botlar = yarisKadrosu\(RACERS - 1\);/.test(kaynak), "kadro yarisKadrosu'ndan değil").toBe(true);
    expect(/makeRacer\(i \+ 1, botlar\[i\]\.ad, false, [^;]*, botlar\[i\]\);/.test(kaynak), "bota kadrodaki tanımı geçmiyor").toBe(true);
    expect(/yarisciModeli\(id, [^;]*\{ oyuncu: oyuncuKarakteri\(\) \}[^;]*\{ bot \}[^;]*\);/.test(kaynak), "model yarisciModeli'nden değil").toBe(true);
    expect((kaynak.match(/\byarisciModeli\(/g) ?? []).length).toBe(1);
    expect(/shell\.add\(model\.direksiyon\)/.test(kaynak), "direksiyon kabuğa eklenmiyor").toBe(true);
  });
});
