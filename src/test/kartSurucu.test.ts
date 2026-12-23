// 🏎️ Elifbâ Yarışı: oyuncunun kartını dolaptaki çocuk sürer: Mim ya da başörtülü Elif (saçı, takkesi, örtüsü,
// kıyafeti, sırtındaki). Kullanıcı, 20 Aralık 2026 (Endless Mum'da; 21 Aralık'ta "aynı düzeltmeleri aynen Elif Ba'ya da
// yap"): *"arabayı kullanan bizim karakter olsun ya. Rastgele karakterler değil de."* Oyunun çağırdığı `oyuncuKabugu`
// ve `oyuncuKarakteri` (Parti ile aynı işlev) burada aynen çağrılır; Elif Ba dolabının her parçası taranır.
// Direksiyon kart direksiyonudur (yatay dikdörtgen, eller tutamaçta, direksiyonla döner). Kullanıcı, 21 Aralık 2026
// (Elif'in ekran görüntüsüyle): *"Direksiyon sanki full sağa veya sola çevirmişsin de o şekilde tutuyorsun gibi …
// yarış arabalarının direksiyon dikdörtgene benzer bir şeydir."*
import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { oyuncuKabugu, surucuGeometrisi, kabugaKat, KOLTUK } from "@/pages/games/_kartSurucu";
import { geoSekli, titreyenler, type Kutu } from "@/test/_titreme";
import { kartKabugu, direksiyonDugumu, direksiyonCevir, PLAYER_COLOR } from "@/pages/games/_kartModel";
import { MAX_LOCK } from "@/pages/games/_kartSabit";
import { gorunusTanimi, oyuncuGorunusu, oyuncuKarakteri, parcaListede, dolapGiy, DOLAP, type Karakter, type DolapSecim } from "@/lib/dolap";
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
/**
 * Çarpışma taraması için giyimler: TANIMLAR + biçimi değiştiren parçaların bütün birleşimleri. Mim: her saç × başlık
 * (takke, yok, kasket) × her sırt × yelekli/yeleksiz; Elif (başörtüsü + kucak eteği; etekli, uzun tunikli, şalvarlı): her sırt (göğüsteki çanta askısı).
 * Renk değiştiren parçalar (örtü ve saç rengi, öteki kıyafetler) biçimi değiştirmez, TANIMLAR'da birer kez var.
 */
const SIRTLAR = DOLAP.filter((p) => p.tur === "sirt").map((p) => p.id);
const GIYIMLER: Array<[string, PartiKarakterTanim]> = [
  ...TANIMLAR,
  ...DOLAP.filter((p) => p.tur === "sac").flatMap((sac) => ["takke-yesil", "baslik-yok", "kasket"].flatMap((baslik) =>
    SIRTLAR.flatMap((sirt) => ["mim-yesil", "mim-gok"].map((kiyafet) => {
      const s: DolapSecim = { sac: sac.id, baslik, sirt, kiyafet };
      return [`mim ${sac.id} ${baslik} ${sirt} ${kiyafet}`, gorunusTanimi(s, "mim")] as [string, PartiKarakterTanim];
    })))),
  ...SIRTLAR.flatMap((sirt) => ["elif-yesil", "elif-uzun-tunik", "elif-tunik-lila"].map((kiyafet) =>
    [`kiz ${kiyafet} ${sirt}`, gorunusTanimi({ sirt, kiyafet }, "kiz")] as [string, PartiKarakterTanim])),
];

const V = (a: number[]) => new THREE.Vector3(...a);
/**
 * Direksiyonun oyunda ÇİZİLEN geometrisi (eller dahil), kartın yerelinde, oyundaki `direksiyonCevir` dönüşüyle: köşeler,
 * kutular (her biri rengiyle), merkez ve eksen. Direksiyon yalnız kutudan kurulur: kutu sırası = köşe sırası/36.
 */
function direksiyonCizimi(ten?: number, steer = 0) {
  const d = direksiyonDugumu(new THREE.MeshBasicMaterial(), ten);
  direksiyonCevir(d, steer);
  d.updateMatrixWorld(true);
  const g = (d.geometry as THREE.BufferGeometry).clone().applyMatrix4(d.matrixWorld);
  const P = g.getAttribute("position"), C = g.getAttribute("color");
  const koseler = Array.from({ length: P.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(P, i));
  const sekil = geoSekli(g);
  expect(sekil.kutular.length * 36, "direksiyon yalnız kutudan kurulmalı").toBe(P.count);
  const kutular = sekil.kutular.map((k, i) => ({ k, renk: new THREE.Color(C.getX(i * 36), C.getY(i * 36), C.getZ(i * 36)).getHex() }));
  const merkez = new THREE.Vector3().setFromMatrixPosition(d.matrixWorld);
  const eksen = new THREE.Vector3(0, 0, 1).transformDirection(d.matrixWorld);
  return { g, koseler, sekil, kutular, merkez, eksen, t: (p: THREE.Vector3) => p.clone().sub(merkez).dot(eksen) };
}
/** Dönmüş kutunun 27 noktası: köşeler, kenar ve yüz ortaları, merkez. */
function noktalar(k: Kutu): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  for (const sx of [-1, 0, 1]) for (const sy of [-1, 0, 1]) for (const sz of [-1, 0, 1]) {
    const p = V(k.merkez!);
    [sx, sy, sz].forEach((s, a) => p.addScaledVector(V(k.eksenler![a]), s * k.yari![a]));
    out.push(p);
  }
  return out;
}
/** Noktanın dönmüş kutuya uzaklığı (içindeyse 0). */
function kutuyaUzaklik(p: THREE.Vector3, k: Kutu): number {
  const d = p.clone().sub(V(k.merkez!));
  return Math.hypot(...k.eksenler!.map((e, a) => Math.max(0, Math.abs(d.dot(V(e))) - k.yari![a])));
}
const icinde = (p: THREE.Vector3, k: Kutu, pay = 1e-3) => k.eksenler!.every((e, a) => Math.abs(p.clone().sub(V(k.merkez!)).dot(V(e))) < k.yari![a] - pay);
const hex2 = (n: number) => new THREE.Color().setHex(n).getHex();
/** Düz, ara açılar, tam sağa ve tam sola (oyunun en büyük teker açısı; görünen dönüş `direksiyonCevir`le sınırlı). */
const DONUSLER = [0, 0.04, -0.04, 0.08, -0.08, 0.12, -0.12, 0.16, -0.16, MAX_LOCK, -MAX_LOCK];
/** İki dönmüş kutunun kesin örtüşme derinliği (ayrık kutu için ≤ 0): ayırıcı eksen sınaması (SAT). */
function ortusme(A: Kutu, B: Kutu): number {
  const d = V(B.merkez!).sub(V(A.merkez!));
  const eks = [...A.eksenler!, ...B.eksenler!].map(V);
  for (const a of A.eksenler!) for (const b of B.eksenler!) { const c = V(a).cross(V(b)); if (c.length() > 1e-6) eks.push(c.normalize()); }
  let en = Infinity;
  for (const L of eks) {
    const ra = A.eksenler!.reduce((t, e, i) => t + A.yari![i] * Math.abs(V(e).dot(L)), 0);
    const rb = B.eksenler!.reduce((t, e, i) => t + B.yari![i] * Math.abs(V(e).dot(L)), 0);
    en = Math.min(en, ra + rb - Math.abs(d.dot(L)));
  }
  return en;
}
const hizaliMi = (k: Kutu) => k.eksenler!.every((e) => e.some((c) => Math.abs(Math.abs(c) - 1) < 1e-3));
/** Giyimlerin sürücü kutuları (bir kez kurulur): hepsi, kolların yenleri dönmüş kutulardır. */
const surucuKutulari = (() => {
  let v: Array<{ ad: string; t: PartiKarakterTanim; kutular: Kutu[] }> | null = null;
  return () => (v ??= GIYIMLER.map(([ad, t]) => { const { geo } = surucuGeometrisi(t); const kutular = geoSekli(geo).kutular; geo.dispose(); return { ad, t, kutular }; }));
})();
/** Kart kabuğunun (sürücüsüz, oyuncunun kartı) dönmüş kutusu: direksiyon mili. */
const milKutulari = () => geoSekli(kartKabugu(PLAYER_COLOR, 0, { surucu: false }).geo).kutular.filter((k) => !hizaliMi(k));

/**
 * Direksiyon + eller her giyim ve her dönüş açısında sürücüyle ve kabukla kesin örtüşme (SAT) taraması: [bulgu, derinlik].
 * Tek ayrık: el ile kendi kolunun yeni (kol ucu elin içine girer; boşluğu öbür test ölçer). Ayar taraması da bunu çağırır.
 */
function direksiyonCarpismalari(): Array<[string, number]> {
  const hatalar = new Map<string, number>();
  const yaz = (k: string, d: number) => hatalar.set(k, Math.max(hatalar.get(k) ?? 0, d));
  const kabuk = geoSekli(kartKabugu(PLAYER_COLOR, 0, { surucu: false }).geo).kutular.filter(hizaliMi);
  for (const steer of DONUSLER) for (const { k: kutu } of direksiyonCizimi(0xffd9b8, steer).kutular) for (const k of kabuk) {
    const d = ortusme(kutu, k);
    if (d > 1e-4) yaz(`dönüş ${steer}: direksiyon kartın kabuğuna giriyor`, d);
  }
  for (const { ad, t, kutular } of surucuKutulari()) {
    for (const steer of DONUSLER) for (const { k: kutu, renk } of direksiyonCizimi(t.ten, steer).kutular) for (const k of kutular) {
      if (renk === hex2(t.ten) && !hizaliMi(k)) continue;
      const d = ortusme(kutu, k);
      if (d > 1e-4) yaz(`${ad} dönüş ${steer}: ${renk === hex2(t.ten) ? "el" : "direksiyon"} sürücünün kutusuna (${k.merkez!.map((v) => v.toFixed(2))}) giriyor`, d);
    }
  }
  return [...hatalar].sort((x, y) => y[1] - x[1]);
}

describe("🏎️ oyuncunun sürücüsü dolaptaki çocuk", () => {
  it("direksiyon kart direksiyonu: YATAY dikdörtgen, yüzü sürücüye dönük ve eğik, göğsün önünde; hiçbir açıda sürücüye ve kabuğa girmez", () => {
    const { koseler: K, merkez, eksen, g } = direksiyonCizimi();
    const yuz = eksen.clone().negate();                                            // sürücüye bakan yüz
    expect(yuz.z, "direksiyonun yüzü sürücüye bakmıyor").toBeLessThan(-0.5);
    expect(yuz.y, "direksiyon sürücüye doğru yatık değil").toBeGreaterThan(0.25);
    expect(yuz.y, "direksiyon yatay tepsi gibi").toBeLessThan(0.85);
    // Biçim (eller dahil): kartın yan ekseni (X) boyunca uzun, direksiyon düzleminde yukarı doğru kısa.
    const ust = new THREE.Vector3().crossVectors(eksen, new THREE.Vector3(1, 0, 0)).normalize();
    const genis = Math.max(...K.map((p) => p.x)) - Math.min(...K.map((p) => p.x));
    const yuksek = Math.max(...K.map((p) => p.dot(ust))) - Math.min(...K.map((p) => p.dot(ust)));
    expect(genis, `direksiyon yatay dikdörtgen değil (en ${genis.toFixed(2)}, boy ${yuksek.toFixed(2)})`).toBeGreaterThan(yuksek * 1.6);
    expect(Math.abs(Math.max(...K.map((p) => p.x)) + Math.min(...K.map((p) => p.x))), "direksiyon ortalı değil").toBeLessThan(1e-3);
    expect(titreyenler(geoSekli(g)), "direksiyonun kendi yüzleri titriyor").toEqual([]);

    for (const { ad, kutular } of surucuKutulari()) {
      // Göğsün önü: direksiyonun yüksekliğinde, ortada duran kutuların en öndeki yüzü.
      const gogus = Math.max(...kutular.filter(hizaliMi).filter((k) => k.min[0] < 0 && k.max[0] > 0 && k.min[1] < merkez.y && k.max[1] > merkez.y).map((k) => k.max[2]));
      expect(merkez.z - gogus, `${ad}: direksiyon göğsün önünde, yakınında değil`).toBeGreaterThan(0.08);
      expect(merkez.z - gogus, `${ad}: direksiyon göğsten uzak`).toBeLessThan(0.45);
    }
    // 🧕 Elif'in başörtüsü (boyun kısmı çenenin önüne iner), kucak eteği ve çanta askısı dahil; kesin (SAT).
    expect(direksiyonCarpismalari().map(([k, d]) => `${d.toFixed(4)} ${k}`).slice(0, 12)).toEqual([]);
  }, 180_000);

  it("direksiyon gerçekten döner ve doğru yöne: sola (steer > 0) dönerken üstü sürücünün soluna (+X) gider", () => {
    // Oyunda steer > 0 = sola (bkz. `direksiyonCevir`, `rotation.z = −steer·k`).
    const ust = (steer: number) => {
      const d = direksiyonDugumu(new THREE.MeshBasicMaterial());
      direksiyonCevir(d, steer);
      d.updateMatrixWorld(true);
      return new THREE.Vector3(0, 1, 0).transformDirection(d.matrixWorld);
    };
    const duz = ust(0);
    expect(Math.abs(duz.x), "düz giderken direksiyon eğri").toBeLessThan(1e-6);
    for (const s of [MAX_LOCK, MAX_LOCK / 2]) {
      expect(ust(s).x, `sola (steer ${s}) dönerken direksiyonun üstü sola gitmiyor`).toBeGreaterThan(0);
      expect(ust(-s).x, `sağa (steer ${-s}) dönerken direksiyonun üstü sağa gitmiyor`).toBeLessThan(0);
    }
    // Tam dönüşte görünen dönüş en az ~0.25 rad (sıfıra ya da göze görünmeyecek kadar küçüğe sınırlanmaz).
    expect(duz.angleTo(ust(MAX_LOCK)), "direksiyon tam dönüşte yeterince dönmüyor").toBeGreaterThan(0.25);
    expect(duz.angleTo(ust(-MAX_LOCK)), "direksiyon tam dönüşte yeterince dönmüyor").toBeGreaterThan(0.25);
  });

  // ⚠️ KOL SABİT, EL DİREKSİYONLA DÖNER: düz gidişte kol elin ortasına uzanır (yen ele 1.7 cm), tam dönüşte el yay
  // çizip kolun ucundan en çok 4.7 cm ayrılır (ölçüldü, 21 Aralık 2026). Eli büyütmek boşluğu kapatıyordu (0.28'de
  // 2.6 cm) ama el çantanın askısına giriyordu; kolu direksiyonla döndürmek ayrı iş. Sınır ölçümün hemen üstünde: boşluk
  // büyürse bekçi kırılır.
  it("eller iki yan tutamacın ortasında, sol-sağ ayna simetrik; kollar ortada buluşmaz; her açıda el tutamaçta, kolun ucundan en çok 4.8 cm ayrı", () => {
    for (const [ad, tn] of TANIMLAR) {
      const { geo, eller } = surucuGeometrisi(tn);
      // Kolların ulaştığı yer: biri sağda biri solda, ayna simetrik.
      expect(Math.sign(eller[0].x) * Math.sign(eller[1].x), `${ad}: iki kol aynı yanda`).toBe(-1);
      expect(Math.abs(eller[0].x + eller[1].x), `${ad}: kollar simetrik değil (x)`).toBeLessThan(1e-3);
      expect(Math.abs(eller[0].y - eller[1].y) + Math.abs(eller[0].z - eller[1].z), `${ad}: kollar simetrik değil (y, z)`).toBeLessThan(1e-3);
      // Yenler: kolların dönmüş kutuları (her yanda ele en yakın olanı); hiçbir noktası ortaya ya da öbür yana geçmez.
      const kutular = geoSekli(geo).kutular;
      const donmus = kutular.filter((k) => !hizaliMi(k));
      const yenler = eller.map((el) => donmus.reduce((a, b) => (kutuyaUzaklik(el, a) <= kutuyaUzaklik(el, b) ? a : b)));
      // El tektir: kolun kendi eli (Parti kurucusunun) çizilmez, el direksiyonda; kolun ucunda sürücünün kutusu yok.
      for (const el of eller) expect(Math.min(...kutular.map((k) => kutuyaUzaklik(el, k))), `${ad}: kolun ucunda ikinci el`).toBeGreaterThan(0.05);
      yenler.forEach((yen, i) => { for (const p of noktalar(yen)) expect(p.x * Math.sign(eller[i].x), `${ad}: kol ortaya geçiyor`).toBeGreaterThan(0.02); });
      for (const steer of DONUSLER) {
        const D = direksiyonCizimi(tn.ten, steer);
        const yumruk = D.kutular.filter((x) => x.renk === hex2(tn.ten)).map((x) => x.k);
        const tutamaclar = D.kutular.filter((x) => x.renk !== hex2(tn.ten)).map((x) => x.k);
        expect(yumruk.length, `${ad}: direksiyonda iki el yok`).toBe(2);
        const [a, b] = yumruk.map((k) => V(k.merkez!));
        if (steer === 0) {
          // Düz gidişte eller iki yanda (ortada değil), ayna simetrik.
          expect(Math.abs(a.x + b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z), `${ad}: eller simetrik değil`).toBeLessThan(1e-3);
          expect(Math.min(Math.abs(a.x), Math.abs(b.x)), `${ad}: eller ortada`).toBeGreaterThan(0.25);
        }
        for (const y of yumruk) {
          const c = V(y.merkez!);
          // El bir tutamacı kavrar: elin ortası direksiyonun bir parçasının içinde.
          expect(tutamaclar.some((k) => icinde(c, k)), `${ad} (dönüş ${steer}): el direksiyonu tutmuyor`).toBe(true);
          // Aynı yandaki kolun yeni elden kopmaz (yukarıdaki not: kol sabit, el döner; sınır ölçüme göre).
          const i = Math.sign(c.x) === Math.sign(eller[0].x) ? 0 : 1;
          const bosluk = Math.min(...noktalar(yenler[i]).map((p) => kutuyaUzaklik(p, y)));
          expect(bosluk, `${ad} (dönüş ${steer}): kol ile el arası boşluk`).toBeLessThan(0.048);
          if (steer === 0) expect(eller[i].distanceTo(c), `${ad}: kol elin yerine uzanmıyor`).toBeLessThan(0.05);
        }
      }
      geo.dispose();
    }
  }, 30_000); // her giyim × her açı: yük altında vitest'in 5 sn'lik sınırını aşabiliyor

  it("direksiyonun mili kartın kabuğunda, direksiyonla dönmez: ortasından öne-aşağı uzanır, ucu burnun içinde biter, sürücüye girmez", () => {
    // Denetçi, 21 Aralık 2026: simidin ekseni boyunca inen eski mil iki ayakkabının iç üst köşesine ~0.03 giriyordu.
    const { merkez, eksen } = direksiyonCizimi();
    const miller = milKutulari();
    expect(miller.length, "direksiyonun mili yok (kabukta dönmüş kutu yok)").toBe(1);
    const mil = miller[0];
    // Uzun ekseni ve iki ucunun ortası.
    const a = mil.yari!.indexOf(Math.max(...mil.yari!)), e = V(mil.eksenler![a]);
    const uclar = [1, -1].map((s) => V(mil.merkez!).addScaledVector(e, s * mil.yari![a]));
    const [bas, uc] = uclar[0].distanceTo(merkez) < uclar[1].distanceTo(merkez) ? uclar : [uclar[1], uclar[0]];
    expect(bas.distanceTo(merkez), "mil direksiyonun ortasından çıkmıyor").toBeLessThan(0.05);
    const yon = uc.clone().sub(bas);
    expect(yon.length(), "mil direksiyondan dışarı uzanmıyor").toBeGreaterThan(0.5);
    expect(yon.z, "mil öne uzanmıyor (sürücüye dönük)").toBeGreaterThan(0);
    expect(yon.y, "mil aşağı inmiyor").toBeLessThan(0);
    expect(yon.clone().normalize().dot(eksen), "mil direksiyonun ekseninden çok sapıyor").toBeGreaterThan(0.9);
    // Milin ucu (kapağının bütün köşeleri) kart kabuğunun eksene hizalı bir kutusunun İÇİNDE: havada kalmaz.
    const kabuk = geoSekli(kartKabugu(PLAYER_COLOR, 0, { surucu: false }).geo).kutular.filter(hizaliMi);
    const enine = [0, 1, 2].filter((i) => i !== a);
    for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) {
      const p = uc.clone().addScaledVector(V(mil.eksenler![enine[0]]), s1 * mil.yari![enine[0]]).addScaledVector(V(mil.eksenler![enine[1]]), s2 * mil.yari![enine[1]]);
      const ic = kabuk.find((k) => [0, 1, 2].every((x) => p.getComponent(x) > k.min[x] + 1e-3 && p.getComponent(x) < k.max[x] - 1e-3));
      expect(ic, `milin ucu (${p.toArray().map((v) => v.toFixed(3))}) kartın içinde değil: havada`).toBeDefined();
    }
    // Mil sürücünün hiçbir kutusuyla (dönmüş kollar, ayakkabılar, kucak eteği dahil) örtüşmez (kesin, SAT); dönmediği
    // için tek açı yeter.
    const hatalar: string[] = [];
    for (const { ad, kutular } of surucuKutulari()) for (const k of kutular) {
      const d = ortusme(mil, k);
      if (d > 1e-4) hatalar.push(`${d.toFixed(3)} ${ad}: mil sürücünün kutusuna (${k.merkez!.map((v) => v.toFixed(2))}) giriyor`);
    }
    expect(hatalar.slice(0, 12)).toEqual([]);
    // Direksiyonun kendisi milsizdir: hiçbir parçası eksen boyunca ±0.3'ten öteye uzanmaz (dönen mil yok).
    const D = direksiyonCizimi();
    expect(Math.max(...D.koseler.map((p) => Math.abs(D.t(p)))), "direksiyonla dönen bir mil var").toBeLessThan(0.3);
  }, 60_000);

  it("dolaptaki görünüşün renkleri kartta: ten, üst, alt, saç, başlık, başörtüsü, yelek, sırt", () => {
    expect(TANIMLAR.some(([, t]) => t.basortu !== undefined && t.etek), "Elif taranmıyor").toBe(true);
    for (const [ad, t] of TANIMLAR) {
      const r = renkleri(oyuncuKabugu(0x22c55e, 0, t).geo);
      // Ten: kolların eli artık direksiyonda; ten rengi yüzde ve direksiyonun ellerinde.
      expect(renkleri(direksiyonDugumu(new THREE.MeshBasicMaterial(), t.ten).geometry as THREE.BufferGeometry).has(hex(t.ten)), `${ad}: direksiyonda el yok`).toBe(true);
      const beklenen = [t.ust, t.alt, t.sac?.renk, t.baslik && "renk" in t.baslik ? t.baslik.renk : undefined,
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

  // Kartın malzemesi DOKULUDUR (pah atlası her yüzün kenarına kendi boyunda çerçeve gerer): aynı renkli iki yüz de aynı
  // düzlemde üst üste binerse titrer (`geoSekli(…, { doku: true })`).
  it("sürücü ile kartın görünen yüzleri aynı düzlemde üst üste binmez (titreme; dokulu: aynı renk de sayılır)", () => {
    const hatalar: string[] = [];
    for (const [ad, t] of TANIMLAR) for (const b of titreyenler(geoSekli(oyuncuKabugu(PLAYER_COLOR, 0, t).geo, { doku: true }))) hatalar.push(`${ad}: ${b}`);
    // Direksiyon ayrı ağdır ama aynı malzemeyle kartın içinde durur: kabukla birlikte, her açıda taranır (Mim ve Elif).
    const ikisi = ["varsayılan mim", "varsayılan kiz", "kiz giyili elif-tunik-lila"].map((x) => TANIMLAR.find(([ad]) => ad === x)!);
    for (const [ad, t] of ikisi) for (const steer of [0, MAX_LOCK / 2, MAX_LOCK, -MAX_LOCK]) {
      const d = direksiyonDugumu(new THREE.MeshBasicMaterial(), t.ten);
      direksiyonCevir(d, steer);
      d.updateMatrixWorld(true);
      const g = kabugaKat(oyuncuKabugu(PLAYER_COLOR, 0, t).geo, (d.geometry as THREE.BufferGeometry).clone().applyMatrix4(d.matrixWorld));
      for (const b of titreyenler(geoSekli(g, { doku: true }))) hatalar.push(`${ad} + direksiyon (dönüş ${steer}): ${b}`);
    }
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
      expect(oyuncuKarakteri().uzunTunik).toBe(true);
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
    for (const [ad, t] of TANIMLAR.filter(([, x]) => x.etek || x.tunik)) {
      const { geo } = surucuGeometrisi(t);
      const kutular = geoSekli(geo).kutular.filter(hizaliMi);
      // Kucak boyunca (kalçanın önünden dizlere) ortadaki dikey çizgi: üstünde bir blok olmalı (yoksa iki bacak
      // pantolon gibi ayrı görünür). Bacakların arasında 0.1 birimlik boşluk var.
      // Şalvarlı tunik dizin altında biter (ötesi iki bol şalvar paçası): son ölçü onda biraz geride.
      for (const z of [KOLTUK.z + 0.2, KOLTUK.z + 0.4, KOLTUK.z + (t.tunik && !t.uzunTunik ? 0.5 : 0.6)]) {
        const ust = kutular.filter((k) => k.min[0] < 0 && k.max[0] > 0 && k.min[2] < z && k.max[2] > z && k.max[1] < KOLTUK.y + 0.6);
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
