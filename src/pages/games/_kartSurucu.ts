// 🏎️ ELİFBÂ YARIŞI — OYUNCUNUN SÜRÜCÜSÜ: dolaptaki blok çocuk (Mim ya da başörtülü Elif).
//
// Kullanıcı, 20 Aralık 2026: *"arabayı kullanan bizim karakter olsun ya. Rastgele karakterler değil de. Mesela ana
// karakter şu anda kafası başka renk, şapka giyiyor, burada başka."* Renkleri taklit eden ayrı bir figür DEĞİL:
// Parti'nin ve dolabın kullandığı kurucu (`partiKarakterKur`) aynen çalıştırılır, oturtulur ve kartın geometrisine
// katılır. Dolaba eklenen her saç, başlık ve kıyafet burada da kendiliğinden görünür.
//
// ⚠️ ÇİZİM ÇAĞRISI ARTMAZ: karakterin parçaları (gövde, kollar, bacaklar, ayakkabılar) oturuş pozunda tek
// geometriye pişirilir ve kartın kabuğuyla birleşir; oyuncunun kartı yine TEK çizimdir ve güç ışığı (emissive)
// sürücüyü de yakar.
// ⚠️ YÖN: Parti karakterinin önü −Z, kartın önü +Z: karakter Y çevresinde yarım tur döndürülür.
//
// 🧕 ELİF BA (21 Aralık 2026, Endless Mum'dan taşındı): sürücünün görünüşü Parti'dekiyle AYNI işlevden gelir
// (`oyuncuKarakteri()`, `lib/dolap.ts`: Mim ya da başörtülü Elif + dolap; Pro ayrımı yok, dolap herkese açık).
// Endless Mum'daki maskot seçimi burada yok. Etekli Elif oturunca bileğe inen etek koltuğun içinden aşağı sarkardı ve
// bacaklar eteği delerdi: oturuşta etek KUCAĞI örter (bkz. `kucakEtegi`); bacak yine etek renginde, ayakkabı ucu görünür.
import * as THREE from "three";
import { partiKarakterKur, partiKarakterOrtak, KOL_EL_Y, type PartiKarakterTanim } from "./_partiKarakter";
import { BlokYigin } from "./_partiBlok";
import { kartKabugu, direksiyonDugumu, DIREKSIYON, PLAYER_COLOR, ATLAS_DUZ_UV as ATLAS_UV } from "./_kartModel";
import type { KadroBot } from "./_kartBotlar";

/** Kalçanın kartın yerelindeki yeri (koltuk); eski figürün gövdesiyle aynı yer. */
export const KOLTUK = { y: 1.0, z: -0.3 } as const;

/**
 * 🧕 Oturan etekli çocuğun eteği: öne uzanan iki bacağı birlikte örten, kalçanın arkasından bileğe kadar inen tek blok
 * (karakterin yerelinde, bacaklar oturuş pozuna çevrildikten SONRA ölçülür). Ayakta duran bileğe inen etek oturunca
 * koltuğun içinden aşağı sarkıyor, öne uzanan bacaklar onu deliyordu; iki ayrı bacak da pantolon gibi okunur
 * (tesettür: "vücut hatları belli olmaz", `src/pages/games/CLAUDE.md`). Ayakkabılar eteğin ucundan görünür.
 * Uzun tunik de böyledir (tuniğin renginde). Şalvarlı tunikte etek ucu ayaktaki gibi dizin altında biter (`geri`): ötesinde şalvarın bol paçaları bileğe kadar görünür.
 */
function kucakEtegi(legs: readonly THREE.Object3D[], renk: number, geri = 0.04, ust = 0.04): THREE.BufferGeometry {
  const b = new THREE.Box3();
  for (const l of legs) b.union(new THREE.Box3().setFromObject(l.children[0]));   // yalnız bacak (ayakkabı değil)
  // Yanlar gövdenin (0.86) ve belin (0.87) yanından dışarıda: aynı düzlemde iki renk titrerdi.
  const x0 = b.min.x - 0.09, x1 = b.max.x + 0.09;
  const y0 = b.min.y - 0.02, y1 = b.max.y + ust;
  // Önü bileğin hemen gerisinde biter (ayakkabı görünsün); arkası gövdenin (0.31) ve belin arkasından geçer.
  const z0 = b.min.z + geri, z1 = 0.36;
  return new BlokYigin().kutu(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, renk).bitir();
}

/** Oturan şalvarlı tunik: `geri` = ucu ile bilek arası (buradan ayakkabıya şalvar görünür); `ust` = bol şalvarın üstündeki pay (fazlası direksiyona girer). */
const TUNIK_KUCAK = { geri: 0.16, ust: 0.015 } as const;

/**
 * Oturan sürücünün geometrisi, KARTIN yerel uzayında (+Z ön): köşe renkli, dizinsiz; konum, normal, renk ve
 * (kartın atlası için sabit) uv taşır. Kurucunun bütün geçici geometri ve malzemeleri burada atılır.
 * ELLER BURADA YOK: direksiyonla dönsünler diye direksiyonun geometrisindedir (`direksiyonDugumu(mat, ten)`); kollar
 * omuzdan tutamaçların ortasına uzanır. `eller`: kolların elin ortasına uzandığı nokta (kartın yerelinde), bekçi ölçer.
 */
export function surucuGeometrisi(t: PartiKarakterTanim): { geo: THREE.BufferGeometry; eller: THREE.Vector3[] } {
  const atilacak: Array<{ dispose(): void }> = [];
  const birak = <T extends { dispose(): void }>(x: T): T => { atilacak.push(x); return x; };
  // Etekli (tunikli) çocuk ayakta duran eteği olmadan kurulur; oturuşa göre eteği aşağıda `kucakEtegi` ekler.
  const k = partiKarakterKur(t, { ortak: partiKarakterOrtak(birak), birak, oturan: true });
  // Oturuş: bacaklar öne uzanır (karakterin önü −Z).
  for (const l of k.legs) l.rotation.x = Math.PI / 2;
  k.group.remove(k.golge);
  if (t.etek || t.tunik) {
    k.group.updateMatrixWorld(true);
    k.group.add(new THREE.Mesh(birak(t.tunik && !t.uzunTunik ? kucakEtegi(k.legs, t.ust, TUNIK_KUCAK.geri, TUNIK_KUCAK.ust) : kucakEtegi(k.legs, t.tunik ? t.ust : t.alt)), k.bodyMat));
  }
  const kalcaY = k.legs[0].position.y;
  const kartaGec = new THREE.Matrix4().makeTranslation(0, KOLTUK.y - kalcaY, KOLTUK.z)
    .multiply(new THREE.Matrix4().makeRotationY(Math.PI));
  // Kollar direksiyonun iki yan tutamacına uzanır: kol, omuzdan elin ortasına (tutamacın ortasından `elGeri` kadar
  // sürücüye doğru, direksiyonun eğimiyle) çevrilir.
  const karaktere = kartaGec.clone().invert();
  const elYeri = (yan: number) => new THREE.Vector3(yan * DIREKSIYON.en / 2, 0, -DIREKSIYON.elGeri)
    .applyAxisAngle(new THREE.Vector3(1, 0, 0), DIREKSIYON.egim).add(new THREE.Vector3(0, DIREKSIYON.y, DIREKSIYON.z));
  // Bilek: kolun kendi ekseni çevresindeki dönüşü serbesttir; yenin DAR yanı (yerel x) göğse bakacak biçimde seçilir
  // (yalnız kolu çevirince yen göğse giriyordu, Endless Mum'da denetçi, 21 Aralık 2026).
  const gogse = new THREE.Vector3(0, 0, 1);   // karakterin +Z'si kartın −Z'si: elden göğse doğru
  for (const a of k.arms) {
    const yan = a.position.x > 0 ? -1 : 1;   // karakter yarım tur döner: karakterin +x'i kartın −x'i
    const tutus = elYeri(yan).applyMatrix4(karaktere);
    const y = a.position.clone().sub(tutus).normalize();                        // kolun yerel +Y'si: elden omza
    const x = gogse.clone().addScaledVector(y, -gogse.dot(y)).normalize();
    a.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)));
  }
  k.group.updateMatrixWorld(true);
  const eller = k.arms.map((a) => new THREE.Vector3(0, KOL_EL_Y, 0).applyMatrix4(a.matrixWorld).applyMatrix4(kartaGec));

  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  const m = new THREE.Matrix4();
  k.group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const kaynak = o.geometry as THREE.BufferGeometry;
    const g = kaynak.index ? kaynak.toNonIndexed() : kaynak.clone();
    // Kolun el kutusu (kolun yerelinde ortası (0, KOL_EL_Y, 0)) atlanır: el direksiyonun geometrisinde.
    const atla = k.arms.includes(o.parent!) ? elKutusu(g) : null;
    g.applyMatrix4(m.multiplyMatrices(kartaGec, o.matrixWorld));
    const P = g.getAttribute("position"), N = g.getAttribute("normal"), C = g.getAttribute("color");
    // Köşe rengi yoksa (bacak, ayakkabı) malzemenin rengi; ikisi de doğrusal renk uzayında.
    const renk = (o.material as THREE.MeshLambertMaterial).color;
    for (let i = 0; i < P.count; i++) {
      if (atla && i >= atla[0] && i < atla[1]) continue;
      pos.push(P.getX(i), P.getY(i), P.getZ(i));
      nor.push(N.getX(i), N.getY(i), N.getZ(i));
      if (C) col.push(C.getX(i), C.getY(i), C.getZ(i));
      else col.push(renk.r, renk.g, renk.b);
    }
    g.dispose();
  });
  for (const x of atilacak) x.dispose();

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  const uv = new Float32Array((pos.length / 3) * 2);
  for (let i = 0; i < uv.length; i += 2) { uv[i] = ATLAS_UV[0]; uv[i + 1] = ATLAS_UV[1]; }
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return { geo, eller };
}

/** Kol geometrisinde ortası elin yerinde olan 36 köşelik kutunun köşe aralığı (yoksa null). */
function elKutusu(g: THREE.BufferGeometry): [number, number] | null {
  const P = g.getAttribute("position");
  for (let b = 0; b + 36 <= P.count; b += 36) {
    let x = 0, y = 0, z = 0;
    for (let i = b; i < b + 36; i++) { x += P.getX(i) / 36; y += P.getY(i) / 36; z += P.getZ(i) / 36; }
    if (Math.abs(x) + Math.abs(y - KOL_EL_Y) + Math.abs(z) < 1e-4) return [b, b + 36];
  }
  return null;
}

/** OYUNCUNUN kartı: sürücüsüz kabuk + dolaptaki çocuk, tek geometri (oyun ve bekçi bunu çağırır). */
export function oyuncuKabugu(renk: number, no: number, t: PartiKarakterTanim): { geo: THREE.BufferGeometry } {
  return { geo: kabugaKat(kartKabugu(renk, no, { surucu: false }).geo, surucuGeometrisi(t).geo) };
}

/** Kabuk (dizinli) + sürücü (dizinsiz) → tek dizinsiz geometri; ikisi de atılır. */
export function kabugaKat(kabuk: THREE.BufferGeometry, surucu: THREE.BufferGeometry): THREE.BufferGeometry {
  const a = kabuk.index ? kabuk.toNonIndexed() : kabuk;
  const parcalar = [a, surucu];
  const geo = new THREE.BufferGeometry();
  for (const ad of ["position", "normal", "uv", "color"] as const) {
    const diziler = parcalar.map((g) => g.getAttribute(ad).array as Float32Array);
    const l = new Float32Array(diziler.reduce((t, d) => t + d.length, 0));
    let i = 0;
    for (const d of diziler) { l.set(d, i); i += d.length; }
    geo.setAttribute(ad, new THREE.BufferAttribute(l, a.getAttribute(ad).itemSize));
  }
  geo.computeBoundingSphere();
  if (a !== kabuk) a.dispose();
  kabuk.dispose();
  surucu.dispose();
  return geo;
}

/**
 * Bir yarışçının modeli: oyun (`KartGame.makeRacer`) ve bekçi (`kartBot.test.ts`) bunu çağırır, bağlantı tek yerde.
 * Oyuncu: kendi kartı (yeşil) + dolaptaki çocuk + elleri (çocuğun teniyle) tutan direksiyon. Bot: kadrodaki kart rengi,
 * kız botta başörtüsü (`ortu` kabuğa geçer). Direksiyon verilen malzemeyi (kartın malzemesi) kullanır.
 */
export function yarisciModeli(no: number, kim: { oyuncu: PartiKarakterTanim } | { bot: KadroBot }, mat: THREE.Material):
  { kabuk: THREE.BufferGeometry; direksiyon: THREE.Mesh | null; renk: number } {
  if ("oyuncu" in kim) {
    return { kabuk: oyuncuKabugu(PLAYER_COLOR, no, kim.oyuncu).geo, direksiyon: direksiyonDugumu(mat, kim.oyuncu.ten), renk: PLAYER_COLOR };
  }
  return { kabuk: kartKabugu(kim.bot.renk, no, { ortu: kim.bot.ortu }).geo, direksiyon: null, renk: kim.bot.renk };
}
