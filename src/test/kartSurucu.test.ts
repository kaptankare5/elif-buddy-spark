// 🏎️ Elifbâ Yarışı: oyuncunun kartını dolaptaki çocuk sürer: Mim ya da başörtülü Elif (saçı, takkesi, örtüsü,
// kıyafeti, sırtındaki). Kullanıcı, 20 Aralık 2026 (Endless Mum'da; 21 Aralık'ta "aynı düzeltmeleri aynen Elif Ba'ya da
// yap"): *"arabayı kullanan bizim karakter olsun ya. Rastgele karakterler değil de."* Oyunun çağırdığı `oyuncuKabugu`
// ve `oyuncuKarakteri` (Parti ile aynı işlev) burada aynen çağrılır; Elif Ba dolabının her parçası taranır.
import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { oyuncuKabugu, surucuGeometrisi, KOLTUK } from "@/pages/games/_kartSurucu";
import { geoSekli, titreyenler } from "@/test/_titreme";
import { kartKabugu, direksiyonDugumu, DIREKSIYON } from "@/pages/games/_kartModel";
import { gorunusTanimi, oyuncuGorunusu, oyuncuKarakteri, parcaListede, dolapGiy, DOLAP, type Karakter } from "@/lib/dolap";
import { oyuncuGorunumYaz } from "@/lib/karakter";
import type { PartiKarakterTanim } from "@/pages/games/_partiKarakter";

const renkleri = (g: THREE.BufferGeometry) => {
  const C = g.getAttribute("color"), s = new Set<string>();
  for (let i = 0; i < C.count; i++) s.add(new THREE.Color(C.getX(i), C.getY(i), C.getZ(i)).getHexString());
  return s;
};
const hex = (n: number) => new THREE.Color(n).getHexString();

// Mim ve Elif'in varsayılanları + dolabın bütün parçalarını giyen tanımlar (her karakterde, dolabındaki her parça bir kez).
const KARAKTERLER: readonly Karakter[] = ["mim", "kiz"];
const TANIMLAR: Array<[string, PartiKarakterTanim]> = KARAKTERLER.flatMap((c) => [
  [`varsayılan ${c}`, gorunusTanimi({}, c)] as [string, PartiKarakterTanim],
  ...DOLAP.filter((p) => parcaListede(p, c)).map((p) => [`${c} giyili ${p.id}`, gorunusTanimi({ [p.tur]: p.id }, c)] as [string, PartiKarakterTanim]),
]);

/** Sürücünün eksene hizalı kutuları (kollar dönük olduğu için atlanır: elin direksiyona değmesi istenir). */
function hizaliKutular(g: THREE.BufferGeometry): THREE.Box3[] {
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), out: THREE.Box3[] = [];
  for (let b = 0; b + 36 <= P.count; b += 36) {
    let hizali = true;
    for (let i = b; i < b + 36 && hizali; i++) {
      const m = Math.max(Math.abs(N.getX(i)), Math.abs(N.getY(i)), Math.abs(N.getZ(i)));
      if (m < 0.999) hizali = false;
    }
    if (!hizali) continue;
    const k = new THREE.Box3();
    for (let i = b; i < b + 36; i++) k.expandByPoint(new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)));
    out.push(k);
  }
  return out;
}

describe("🏎️ oyuncunun sürücüsü dolaptaki çocuk", () => {
  it("direksiyon göğsün hemen önünde, yüzü sürücüye dönük; eller simidin iki yanında; simit gövdeye girmez", () => {
    // Kullanıcı, 21 Aralık 2026: "Bu bisiklet değil ki. Direksiyon senin önünde olur, sana doğru eğimli olur."
    const d = direksiyonDugumu(new THREE.MeshBasicMaterial());
    d.updateMatrixWorld(true);
    const merkez = new THREE.Vector3().setFromMatrixPosition(d.matrixWorld);
    const eksen = new THREE.Vector3(0, 0, 1).transformDirection(d.matrixWorld);   // simidin ekseni (mil yönü)
    const yuz = eksen.clone().negate();                                            // simidin sürücüye bakan yüzü
    const enine = new THREE.Vector3(1, 0, 0).transformDirection(d.matrixWorld);
    const ust = new THREE.Vector3().crossVectors(eksen, enine).normalize();
    // Yüz geriye (sürücüye) ve yukarı bakar; ne dik duvar ne yatay tepsi.
    expect(yuz.z, "simidin yüzü sürücüye bakmıyor").toBeLessThan(-0.5);
    expect(yuz.y, "simit sürücüye doğru yatık değil").toBeGreaterThan(0.25);
    expect(yuz.y, "simit yatay tepsi gibi").toBeLessThan(0.85);
    // Mil öne ve aşağı iner, kartın burnuna girer.
    const milUcu = merkez.clone().addScaledVector(eksen, DIREKSIYON.mil);
    expect(eksen.z).toBeGreaterThan(0);
    expect(milUcu.y, "mil kartın tabanına ulaşmıyor").toBeLessThan(1.0);

    for (const [ad, t] of TANIMLAR) {
      const { geo, eller } = surucuGeometrisi(t);
      const kutular = hizaliKutular(geo);
      // Göğsün önü: simidin yüksekliğinde, ortada duran kutuların en öndeki yüzü.
      const gogus = Math.max(...kutular.filter((k) => k.min.x < 0 && k.max.x > 0 && k.min.y < merkez.y && k.max.y > merkez.y).map((k) => k.max.z));
      expect(merkez.z - gogus, `${ad}: simit göğsün önünde, yakınında değil`).toBeGreaterThan(0.08);
      expect(merkez.z - gogus, `${ad}: simit göğsten uzak`).toBeLessThan(0.45);
      // Simit (iki yüzü, kenarı ve içi) sürücünün gövdesine, başına, bacaklarına girmez.
      for (const yaricap of [0, DIREKSIYON.r / 2, DIREKSIYON.r]) for (let a = 0; a < 16; a++) for (const kal of [-0.04, 0.04]) {
        const p = merkez.clone().addScaledVector(enine, Math.cos(a / 16 * Math.PI * 2) * yaricap)
          .addScaledVector(ust, Math.sin(a / 16 * Math.PI * 2) * yaricap).addScaledVector(eksen, kal);
        const ic = kutular.find((k) => k.clone().expandByScalar(-0.01).containsPoint(p));
        expect(ic, `${ad}: simit sürücünün içinde (${p.toArray().map((v) => v.toFixed(2))})`).toBeUndefined();
      }
      // Eller simidin kenarında, biri sağda biri solda.
      expect(Math.sign(eller[0].x) * Math.sign(eller[1].x)).toBe(-1);
      for (const el of eller) {
        const v = el.clone().sub(merkez), duz = v.clone().addScaledVector(eksen, -v.dot(eksen));
        const kenar = merkez.clone().addScaledVector(duz.normalize(), DIREKSIYON.r);
        expect(el.distanceTo(kenar), `${ad}: el simidin kenarında değil`).toBeLessThan(0.12);
      }
      geo.dispose();
    }
  });

  it("dolaptaki görünüşün renkleri kartta: ten, üst, alt, saç, başlık, başörtüsü, yelek, sırt", () => {
    expect(TANIMLAR.some(([, t]) => t.basortu !== undefined && t.etek), "Elif taranmıyor").toBe(true);
    for (const [ad, t] of TANIMLAR) {
      const r = renkleri(oyuncuKabugu(0x22c55e, 0, t).geo);
      const beklenen = [t.ten, t.ust, t.alt, t.sac?.renk, t.baslik && "renk" in t.baslik ? t.baslik.renk : undefined,
        t.basortu, t.yelek, t.sirt && "renk" in t.sirt && t.sirt.tur !== "numara" ? t.sirt.renk : undefined];
      for (const b of beklenen) if (b !== undefined) expect(r.has(hex(b)), `${ad}: ${b.toString(16)} yok`).toBe(true);
    }
  });

  it("kasklı figür yalnız botlarda: oyuncunun kartı = sürücüsüz kabuk + çocuk", () => {
    const bot = kartKabugu(0x22c55e, 0).geo, bos = kartKabugu(0x22c55e, 0, { surucu: false }).geo;
    expect(bos.index!.count).toBeLessThan(bot.index!.count);
    const t = gorunusTanimi({}, "mim");
    const oyuncu = oyuncuKabugu(0x22c55e, 0, t).geo;
    // Kabuk dizinsize açılır (üçgen başına 3 köşe); fazlası sürücünün.
    expect(oyuncu.getAttribute("position").count).toBeGreaterThan(bos.index!.count);
    // Botun kaskı (gövde renginde tepe) ve ponponu oyuncuda yok: kabuğun gövde rengi yalnız kabuk kutularında.
    expect(renkleri(oyuncu).has(hex(0xfff7ed))).toBe(false);
  });

  it("sürücü ile kartın görünen yüzleri aynı düzlemde üst üste binmez (titreme)", () => {
    const hatalar: string[] = [];
    for (const [ad, t] of TANIMLAR) for (const b of titreyenler(geoSekli(oyuncuKabugu(0x22c55e, 0, t).geo))) hatalar.push(`${ad}: ${b}`);
    expect(hatalar.slice(0, 12)).toEqual([]);
  });

  it("sırttaki çanta koltuğun üstünden arkadan görünür (Mim'de ve başörtülü Elif'te)", () => {
    // Koltuk sırtının üstü: sürücüsüz kabukta, çocuğun arkasındaki dar bölgenin en yüksek noktası.
    const bos = kartKabugu(0x22c55e, 0, { surucu: false }).geo, B = bos.getAttribute("position");
    let koltukUst = -Infinity;
    for (let i = 0; i < B.count; i++) {
      if (B.getZ(i) > -1.1 && B.getZ(i) < KOLTUK.z - 0.3 && Math.abs(B.getX(i)) < 0.7) koltukUst = Math.max(koltukUst, B.getY(i));
    }
    // Elif Ba'da pelerin yok (dolap kuralı); çanta iki karakterde de var.
    for (const [c, id] of [["mim", "canta-turkuaz"], ["kiz", "canta-turkuaz"], ["kiz", "canta-sari"]] as const) {
      const t = gorunusTanimi({ sirt: id }, c);
      expect(t.sirt?.tur, id).toBe("canta");
      const renk = new THREE.Color(t.sirt && "renk" in t.sirt ? t.sirt.renk! : 0);
      const g = oyuncuKabugu(0x22c55e, 0, t).geo, P = g.getAttribute("position"), C = g.getAttribute("color");
      let ust = -Infinity;
      for (let i = 0; i < P.count; i++) {
        if (Math.abs(C.getX(i) - renk.r) + Math.abs(C.getY(i) - renk.g) + Math.abs(C.getZ(i) - renk.b) < 1e-4) ust = Math.max(ust, P.getY(i));
      }
      expect(ust - koltukUst, `${c} ${id}: koltuğun üstünden çıkan boy`).toBeGreaterThan(0.4);
    }
  });

  it("sürücü Parti'deki oyuncuyla aynı işlevden: seçilen karakter (Mim / Elif) + giydiği dolap", () => {
    // Elif Ba'da Pro ayrımı yok: açılan parçayı herkes giyer (`lib/dolap.ts`). Oyun `oyuncuKarakteri()`'ni çağırır.
    localStorage.clear();
    try {
      oyuncuGorunumYaz("kiz");
      dolapGiy({ basortu: "ortu-mint", sirt: "sirt-yok" }, "kiz");
      expect(oyuncuKarakteri()).toEqual(oyuncuGorunusu("kiz"));
      expect(oyuncuKarakteri().basortu).toBe(DOLAP.find((p) => p.id === "ortu-mint")!.basortu);
      expect(oyuncuKarakteri().sac, "Elif'in saçı çizilmez").toBeUndefined();
      expect(oyuncuKarakteri().etek).toBe(true);
      oyuncuGorunumYaz("mim");
      dolapGiy({ baslik: "baslik-yok" }, "mim");
      expect(oyuncuKarakteri()).toEqual(oyuncuGorunusu("mim"));
      expect(oyuncuKarakteri().basortu).toBeUndefined();
      expect(oyuncuKarakteri().baslik).toBeUndefined();
    } finally {
      localStorage.clear();
    }
  });

  it("🧕 etekli Elif oturunca etek kucağı örter: iki bacağın arası açık değil, etek koltuğun altına sarkmaz", () => {
    for (const [ad, t] of TANIMLAR.filter(([, x]) => x.etek)) {
      const { geo } = surucuGeometrisi(t);
      const kutular = hizaliKutular(geo);
      // Kucak boyunca (kalçanın önünden dizlere) ortadaki dikey çizgi: üstünde bir blok olmalı (yoksa iki bacak
      // pantolon gibi ayrı görünür). Bacakların arasında 0.1 birimlik boşluk var.
      for (const z of [KOLTUK.z + 0.2, KOLTUK.z + 0.4, KOLTUK.z + 0.6]) {
        const ust = kutular.filter((k) => k.min.x < 0 && k.max.x > 0 && k.min.z < z && k.max.z > z && k.max.y < KOLTUK.y + 0.6);
        expect(ust.length, `${ad}: z ${z.toFixed(2)}'de bacakların arası açık`).toBeGreaterThan(0);
      }
      // Etek koltuğun (kalçanın) çok altına inmez: ayakta duran etek oturunca kartın tabanını deliyordu.
      const P = geo.getAttribute("position");
      let enAlt = Infinity;
      for (let i = 0; i < P.count; i++) enAlt = Math.min(enAlt, P.getY(i));
      expect(enAlt, `${ad}: etek koltuğun altına sarkıyor`).toBeGreaterThan(KOLTUK.y - 0.35);
      geo.dispose();
    }
  });

  it("çocuk koltukta oturur: kartın içinde, başı eski figürün boyunda, önü kartın önüne bakar", () => {
    for (const [ad, t] of TANIMLAR) {
      const g = oyuncuKabugu(0x22c55e, 0, t).geo;
      const bos = kartKabugu(0x22c55e, 0, { surucu: false }).geo;
      const n0 = bos.index!.count, P = g.getAttribute("position");
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (let i = n0; i < P.count; i++) for (let a = 0; a < 3; a++) {
        min[a] = Math.min(min[a], P.getComponent(i, a)); max[a] = Math.max(max[a], P.getComponent(i, a));
      }
      expect(min[1], `${ad}: kartın tabanının altına iniyor`).toBeGreaterThan(0.4);
      expect(max[1], `${ad}: başı çok yüksek`).toBeLessThan(4.0);
      expect(max[1], `${ad}: başı çok alçak`).toBeGreaterThan(2.8);
      expect(Math.max(-min[0], max[0]), `${ad}: kartın yanından taşıyor`).toBeLessThan(1.35);
      expect(min[2], `${ad}: kartın arkasından taşıyor`).toBeGreaterThan(-2.0);
      expect(max[2], `${ad}: kartın önünden taşıyor`).toBeLessThan(2.4);
    }
    // Yüz (göz) kartın ÖNÜNE bakar: yüz kutuları başın +Z yarısında.
    const t = gorunusTanimi({}, "kiz");
    expect(KOLTUK.z).toBeLessThan(0);
    const g = oyuncuKabugu(0x22c55e, 0, t).geo, P = g.getAttribute("position"), C = g.getAttribute("color");
    const goz = new THREE.Color(0x2a2233);
    let gozZ = 0, n = 0;
    for (let i = 0; i < P.count; i++) {
      if (Math.abs(C.getX(i) - goz.r) + Math.abs(C.getY(i) - goz.g) + Math.abs(C.getZ(i) - goz.b) < 1e-4) { gozZ += P.getZ(i); n++; }
    }
    expect(n).toBeGreaterThan(0);
    expect(gozZ / n).toBeGreaterThan(KOLTUK.z);
  });
});
