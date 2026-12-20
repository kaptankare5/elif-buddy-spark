// ELİFBÂ PARTİSİ — ENGELLERİN VE YOL ÜSTÜ NESNELERİN GÖRÜNÜŞÜ (oyuncak blok üslubu)
//
// ⚠️ YALNIZ GÖRÜNÜŞ: çarpışma, `clear` eşikleri, hız ve zamanlama
// `PartyGame.tsx`'te ve DEĞİŞMEDİ. Buradaki her ölçü o sayılara göre
// seçildi: görünen yer vurur, vuran yer görünür.
//   çekiç   — kafa merkezi koldan 6.9 uzakta, vuruş yarıçapı 2.7, üstü 4.4'ten alçak
//   sarkaç  — top merkezi x = x0 ± 5.8, yarıçap 2.4 (top 2.0 + gövde payı), üstü 4.2'den alçak
//   çubuk   — yarı boyu 8.5, kalınlığı 1.15 payın içinde, üstü 1.5'ten alçak
//   tambur  — yarıçap 2.3 (tambur 1.9 + gövde payı), üstü 2.4'ten alçak
//   çamur   — w × d dikdörtgen
//   duvar   — kalınlık 1.2, üstü 2.3'ten alçak; genişliği `scale.x` ile verilir
//   mantar  — yarıçap 1.7 (+ gövde payı), üstü 2.6'dan alçak
//   trambolin — yarıçap 2.3
//
// ⚠️ ESKİ GÖRÜNÜŞ İKİ YERDE YALAN SÖYLÜYORDU (bu dosyayla düzeldi):
//   · silindir 8.5 birim uzundu ama yalnız ortadaki 2.3'lük daire vuruyordu →
//     artık DİK duran, yana kayan çizgili bir tambur (ayak izi = vuruş dairesi);
//   · sarkaç topu ekranda ±3.7 sallanıyor, vuruş ise ±5.8'e uzanıyordu →
//     ip uzadı (`SARKAC_IP`), top vuruş merkezinin TAM üstünde sallanır
//     (`sarkacAcisi`), yerdeki gölgesi de aynı x'tedir.
//
// ⚠️ ÇİZİM ÇAĞRISI: her engel türünün geometrisi BİR KEZ kurulur (köşe renkli
// blok yığını, `_partiBlok.ts`) ve bütün örnekler tek malzemeyi paylaşır.
// Çekiç 5 → 3, kapanan duvar 4 → 2, bitiş 14 → 2, soru kapısı çerçevesi 5 → 1.
//
// ⚠️ TEHLİKE DİLİ: takla attıran her şey temanın `engel` renklerindedir
// (ana renk + açık bant + koyu ayak) ve yerde koyu bir ayak/ray/gölge taşır;
// ödül ve sekme (trambolin, mantar) kendi sabit renklerindedir.
import * as THREE from "three";
import { BlokYigin, blokMalzeme, ton } from "./_partiBlok";

export interface PartiEngelRenk { ana: number; bant: number; koyu: number }

/** Sarkaç ipinin boyu ve askı yüksekliği (top dinlenirken yerden 2.0'da: 16 − 14). */
export const SARKAC_IP = 14, SARKAC_ASKI_Y = 16;
/** Topun vuruş merkezinin (x0 + sapma) TAM üstünde durması için ip açısı. */
export const sarkacAcisi = (sapma: number): number => Math.asin(Math.max(-1, Math.min(1, sapma / SARKAC_IP)));
/** Yana kayan tamburun yarıçapı (kayarken yuvarlanma açısı = yol / yarıçap). */
export const TAMBUR_R = 1.9;

type Birak = <T extends { dispose(): void }>(x: T) => T;
const bir = <T>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
const karma = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

export function partiEngelKur(o: { renk: PartiEngelRenk; birak: Birak; roadHalf: number }) {
  const { birak, roadHalf: R } = o;
  const { ana, bant, koyu } = o.renk;
  const mat = birak(blokMalzeme());
  const golgeMat = birak(new THREE.MeshBasicMaterial({ color: 0x0b1030, transparent: true, opacity: 0.26, depthWrite: false }));
  const golge = (w: number, d: number) => {
    const m = new THREE.Mesh(birak(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)), golgeMat);
    m.renderOrder = 1;
    return m;
  };
  const M = new THREE.Matrix4();

  // ------------------------------------------------------------ çekiç
  const cekicDirekGeo = bir(() => birak(new BlokYigin()
    .kutu(2.2, 0.3, 2.2, 0, 0.15, 0, koyu)
    .kutu(1.5, 0.3, 1.5, 0, 0.45, 0, bant)
    .kutu(0.9, 2.6, 0.9, 0, 1.9, 0, koyu)
    .bitir()));
  const cekicGeo = bir(() => {
    const Y = new BlokYigin()
      .kutu(1.3, 1.2, 1.3, 0, 0, 0, bant)                    // göbek
      .kutu(0.56, 0.56, 4.6, 0, 0, 2.9, koyu)                // kol
      .kutu(2.6, 3.0, 3.2, 0, 0, 6.9, ana);                  // kafa
    for (const s of [-1, 1]) {
      Y.kutu(0.6, 3.2, 3.4, s * 1.6, 0, 6.9, bant);          // vuruş yüzünün bandı
      Y.kutu(0.5, 2.9, 3.1, s * 2.15, 0, 6.9, ana);
    }
    return birak(Y.kutu(1.0, 0.24, 1.0, 0, 1.6, 6.9, koyu).bitir());
  });
  const cekicGolgeGeo = bir(() => birak(new THREE.PlaneGeometry(4.6, 3.2).rotateX(-Math.PI / 2)));
  /** Direk SABİT (pivotun çocuğu olursa çekiçle döner); pivot y = 2.6'ya konur. */
  const cekic = () => {
    const direk = new THREE.Mesh(cekicDirekGeo(), mat);
    const pivot = new THREE.Group();
    pivot.add(new THREE.Mesh(cekicGeo(), mat));
    const g = new THREE.Mesh(cekicGolgeGeo(), golgeMat);
    g.position.set(0, -2.57, 6.9);
    g.renderOrder = 1;
    pivot.add(g);
    return { direk, pivot };
  };

  // ------------------------------------------------------------ sarkaç
  const CATI_X = R + 3.6;
  const sarkacCatiGeo = bir(() => {
    const Y = new BlokYigin();
    for (const s of [-1, 1]) {
      // Direk kirişin ALTINDA biter: kirişin içine girince dış yanı ve önü kirişinkiyle aynı düzlemde titriyordu (denetçi, 20 Aralık 2026).
      Y.kutu(1.0, SARKAC_ASKI_Y + 1, 1.0, s * CATI_X, (SARKAC_ASKI_Y + 1) / 2 - 1, 0, koyu);
      Y.kutu(1.5, 0.5, 1.5, s * CATI_X, -0.75, 0, bant);
      for (const y of [4, 8, 12]) Y.kutu(1.1, 0.6, 1.1, s * CATI_X, y, 0, bant);
    }
    const n = 13, w = (CATI_X * 2 + 1) / n;
    for (let i = 0; i < n; i++) Y.kutu(w, 1.0, 1.0, -CATI_X - 0.5 + (i + 0.5) * w, SARKAC_ASKI_Y + 0.5, 0, i % 2 ? bant : ana);
    return birak(Y.bitir());
  });
  const sarkacGeo = bir(() => birak(new BlokYigin()
    .kutu(0.9, 0.9, 1.3, 0, 0, 0, koyu)                              // askı göbeği
    .kutu(0.3, SARKAC_IP - 1.9, 0.3, 0, -(SARKAC_IP - 1.9) / 2, 0, bant) // ip
    .kutu(0.8, 0.5, 0.8, 0, -SARKAC_IP + 2.1, 0, koyu)
    // blok top (yarıçap 2): çekirdek küp + üç eksende taşan kutu
    .kutu(3.0, 3.0, 3.0, 0, -SARKAC_IP, 0, ana)
    .kutu(4.0, 2.2, 2.2, 0, -SARKAC_IP, 0, ana)
    .kutu(2.2, 4.0, 2.2, 0, -SARKAC_IP, 0, ana)
    .kutu(2.2, 2.2, 4.0, 0, -SARKAC_IP, 0, ana)
    .kutu(3.1, 0.7, 3.1, 0, -SARKAC_IP, 0, bant)                    // kuşak
    .kutu(4.1, 0.7, 2.3, 0, -SARKAC_IP, 0, bant)
    .kutu(2.3, 0.7, 4.1, 0, -SARKAC_IP, 0, bant)
    .bitir()));
  /** Çatı sabit (yol ortasına, y=0); pivot (x0, SARKAC_ASKI_Y); gölge yerde, x'i her karede yazılır. */
  const sarkac = () => {
    const cati = new THREE.Mesh(sarkacCatiGeo(), mat);
    const pivot = new THREE.Group();
    pivot.add(new THREE.Mesh(sarkacGeo(), mat));
    return { cati, pivot, golge: golge(3.8, 3.8) };
  };

  // ------------------------------------------------------------ dönen çubuk
  const cubukTabanGeo = bir(() => birak(new BlokYigin()
    .geo(new THREE.CylinderGeometry(1.9, 1.9, 0.2, 8), M.makeTranslation(0, 0.1, 0), koyu)
    .geo(new THREE.CylinderGeometry(1.3, 1.3, 0.14, 8), M.makeTranslation(0, 0.27, 0), bant)
    .bitir()));
  const cubukGeo = bir(() => {
    // Grup y = 0.9'da durur: çubuk 0.45..1.35 (zıplama eşiği 1.5'in altında).
    const Y = new BlokYigin();
    for (let i = 0; i < 17; i++) Y.kutu(1.0, 0.9, 0.9, -8 + i, 0, 0, i % 2 ? bant : ana);
    Y.kutu(1.5, 1.1, 1.5, 0, 0, 0, koyu).kutu(0.8, 0.12, 0.8, 0, 0.6, 0, bant);
    Y.kutu(0.5, 0.5, 0.5, 0, -0.55, 0, koyu);
    return birak(Y.bitir());
  });
  /** Taban sabit (y=0); çubuk grubu y=0.9'a konur ve `rotation.y` ile döner. */
  const cubuk = () => {
    const taban = new THREE.Mesh(cubukTabanGeo(), mat);
    const grup = new THREE.Group();
    grup.add(new THREE.Mesh(cubukGeo(), mat));
    return { taban, grup };
  };

  // ------------------------------------------------------------ tambur (yana kayan silindir)
  const tamburGeo = bir(() => birak(new BlokYigin()
    // On kenarlı gövde: yan yüzler sırayla ana / bant (dönünce görünür).
    // Gövde kapağın ALTINDA biter (0.15..2.04): yan yüzü kapağın kenarıyla aynı düzlemde üst üste binince titriyordu
    // (silindiri de tarayan bekçi buldu, 21 Aralık 2026).
    .geo(new THREE.CylinderGeometry(TAMBUR_R, TAMBUR_R, 1.89, 10, 1, true), M.makeTranslation(0, 1.095, 0),
      (u) => (Math.floor(u / 2) % 2 ? bant : ana))
    .geo(new THREE.CylinderGeometry(TAMBUR_R, TAMBUR_R, 0.02, 10), M.makeTranslation(0, 2.05, 0), ton(ana, 0.8))
    .geo(new THREE.CylinderGeometry(TAMBUR_R * 1.04, TAMBUR_R * 1.04, 0.18, 10), M.makeTranslation(0, 0.24, 0), koyu)
    .kutu(1.5, 0.2, 1.5, 0, 2.16, 0, koyu, 0, Math.PI / 4)
    .kutu(0.7, 0.14, 0.7, 0, 2.3, 0, bant, 0, Math.PI / 4)
    .bitir()));
  const tamburRayGeo = bir(() => {
    const Y = new BlokYigin().kutu(R * 2 - 0.2, 0.08, 1.1, 0, 0.05, 0, koyu);
    // Şeritler tabandan 0.02 taşar: derinlikleri aynıyken ön/arka yüzleri tabanınkiyle aynı düzlemde titriyordu.
    for (let i = 0; i < 9; i++) Y.kutu(0.5, 0.09, 1.14, -R + 1 + i * (R * 2 - 2) / 8, 0.055, 0, bant);
    return birak(Y.bitir());
  });
  /** Ray sabit (yol ortası, y=0); gövde y=0'da, `position.x` ile kayar. */
  const tambur = () => ({ ray: new THREE.Mesh(tamburRayGeo(), mat), govde: new THREE.Mesh(tamburGeo(), mat) });

  // ------------------------------------------------------------ çamur
  const CAMUR = { koyu: 0x43240f, orta: 0x5e3517, acik: 0x86552a, kenar: 0x744420, parlak: 0xd8b58c, kopuk: 0xf3e2c6 };
  const camurGeolar = new Map<string, THREE.BufferGeometry>();
  /**
   * Çamur birikintisi: çarpışma dikdörtgenini (w × d) DOLDURAN koyu ıslak
   * zemin, çevresinde küçük girintili çıkıntılı topaklar, üstünde açık renkli
   * ıslaklık parıltıları ve yarı batık kabarcık blokları. Düz kahverengi levha
   * "tahta kapak" ya da "delik" gibi okunuyordu.
   */
  const camur = (w: number, d: number) => {
    const anahtar = `${w}:${d}`;
    let g = camurGeolar.get(anahtar);
    if (!g) {
      const Y = new BlokYigin();
      const hw = w / 2, hd = d / 2;
      Y.kutu(w - 0.5, 0.1, d - 0.5, 0, 0.06, 0, CAMUR.orta);
      Y.kutu(w - 1.8, 0.03, d - 1.8, 0, 0.12, 0, CAMUR.koyu);          // ortası daha ıslak, koyu
      // Kenar topakları: dört kenar boyunca küçük bloklar; dış kenar çarpışma sınırına oturur (±0.25).
      let k = 0;
      for (const [yatay, sabit] of [[true, -hd], [true, hd], [false, -hw], [false, hw]] as const) {
        const boy = yatay ? w : d;
        for (let u = -boy / 2 + 0.1; u < boy / 2 - 0.4; k++) {
          const uz = 0.55 + karma(k, 1) * 0.7, en = 0.5 + karma(k, 2) * 0.5, h = 0.12 + karma(k, 3) * 0.24;
          const tasma = (karma(k, 4) - 0.5) * 0.5;
          const iceri = Math.sign(sabit) * (Math.abs(sabit) - en / 2 + 0.1 + tasma);
          const renk = karma(k, 5) < 0.4 ? CAMUR.acik : CAMUR.kenar;
          if (yatay) Y.kutu(uz, h, en, u + uz / 2, h / 2, iceri, renk);
          else Y.kutu(en, h, uz, iceri, h / 2, u + uz / 2, renk);
          u += uz + 0.04;
        }
      }
      // İçeride: ıslaklık parıltıları (yatay açık çizgiler), orta ton lekeler, kabarcıklar.
      for (let i = 0; i < 6; i++) {
        const x = (karma(i, 11) - 0.5) * (w - 3), z = (karma(i, 12) - 0.5) * (d - 2.6);
        // Her parıltının yüksekliği AYRI: rastgele yerleri üst üste düşünce aynı düzlemde iki renk titriyordu.
        const y = 0.15 + i * 0.006;
        Y.kutu(0.9 + karma(i, 13) * 0.9, 0.02, 0.16, x, y, z, CAMUR.parlak);
        Y.kutu(0.35, 0.02, 0.12, x + 0.5, y + 0.003, z + 0.3, CAMUR.kopuk);
      }
      for (let i = 0; i < 6; i++) {
        const x = (karma(i, 31) - 0.5) * (w - 2.4), z = (karma(i, 32) - 0.5) * (d - 2.4);
        Y.kutu(0.8 + karma(i, 33) * 0.8, 0.02, 0.5 + karma(i, 34) * 0.5, x, 0.142, z, CAMUR.acik);
      }
      for (let i = 0; i < 4; i++) {
        const x = (karma(i, 21) - 0.5) * (w - 2.4), z = (karma(i, 22) - 0.5) * (d - 2.4), s = 0.4 + karma(i, 23) * 0.35;
        Y.kutu(s, s * 0.6, s, x, s * 0.2, z, CAMUR.kenar);
        Y.kutu(s * 0.45, 0.04, s * 0.45, x - s * 0.14, s * 0.5 + 0.02, z + s * 0.14, CAMUR.kopuk);
      }
      g = birak(Y.bitir());
      camurGeolar.set(anahtar, g);
    }
    return new THREE.Mesh(g, mat);
  };

  // ------------------------------------------------------------ kapanan duvar
  const duvarGeo = bir(() => {
    // BİRİM genişlik (x: −0.5..+0.5); genişlik `scale.x` ile verilir, bu yüzden
    // desen YATAY katmanlardır (dikey şerit esnerdi). Boşluğa bakan uç +x'tedir.
    const Y = new BlokYigin()
      .kutu(1, 0.22, 1.34, 0, 0.11, 0, koyu)
      .kutu(1, 0.62, 1.2, 0, 0.53, 0, ana)
      .kutu(1, 0.3, 1.24, 0, 0.99, 0, bant)
      .kutu(1, 0.62, 1.2, 0, 1.45, 0, ana)
      .kutu(1, 0.44, 1.34, 0, 1.98, 0, bant);
    // Uç şeridi 5 × 0.45 = 2.25: üstü bandın üstüyle (2.2) aynı düzlemde olunca iki renk titriyordu.
    for (let i = 0; i < 5; i++) Y.kutu(0.07, 0.45, 1.4, 0.5, 0.225 + i * 0.45, 0, i % 2 ? bant : koyu);
    return birak(Y.bitir());
  });
  /** `sag` yanı 180° döner: boşluğa bakan çizgili uç hep ortaya bakar. */
  const duvar = (sag: boolean) => {
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(duvarGeo(), mat));
    if (sag) grp.rotation.y = Math.PI;
    return grp;
  };

  // ------------------------------------------------------------ zıplatan mantar
  const MANTAR = { sap: 0xfff1d6, sapka: 0xf0334a, benek: 0xffffff, alt: 0xffd9a8 };
  const mantarGeo = bir(() => {
    const Y = new BlokYigin()
      .kutu(1.3, 1.1, 1.3, 0, 0.55, 0, MANTAR.sap)
      .kutu(1.7, 0.16, 1.7, 0, 0.08, 0, MANTAR.alt)
      // şapka: artı biçimli üç kutu sekizgene yaklaşır (yarıçap 1.7)
      .kutu(3.4, 0.7, 2.2, 0, 1.45, 0, MANTAR.sapka)
      .kutu(2.2, 0.7, 3.4, 0, 1.45, 0, MANTAR.sapka)
      .kutu(2.9, 0.7, 2.9, 0, 1.45, 0, MANTAR.sapka)
      .kutu(2.5, 0.12, 2.5, 0, 1.06, 0, MANTAR.alt)
      .kutu(2.4, 0.45, 2.4, 0, 2.02, 0, MANTAR.sapka)
      .kutu(2.9, 0.45, 1.6, 0, 2.02, 0, MANTAR.sapka)
      .kutu(1.6, 0.45, 2.9, 0, 2.02, 0, MANTAR.sapka)
      .kutu(1.5, 0.26, 1.5, 0, 2.37, 0, MANTAR.sapka);
    // benekler: üstte ve arkaya (kameraya) bakan yüzlerde
    for (const [x, y, z] of [[0, 2.5, 0], [-0.8, 2.25, 0.5], [0.85, 2.25, -0.4], [0.2, 2.25, -0.9]]) Y.kutu(0.6, 0.06, 0.6, x, y, z, MANTAR.benek);
    for (const [x, y] of [[-0.6, 1.5], [0.7, 1.4]]) Y.kutu(0.55, 0.4, 0.06, x, y, 1.71, MANTAR.benek);
    for (const [z, y] of [[-0.5, 1.5], [0.6, 1.4]]) { Y.kutu(0.06, 0.4, 0.55, 1.71, y, z, MANTAR.benek); Y.kutu(0.06, 0.4, 0.55, -1.71, y, -z, MANTAR.benek); }
    return birak(Y.bitir());
  });
  const mantar = () => {
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(mantarGeo(), mat));
    return grp;
  };

  // ------------------------------------------------------------ trambolin
  const TRAM = { kenar: 0xffd23f, kenar2: 0xffffff, ayak: 0x1d4ed8 };
  const tramKenarGeo = (r: number) => {
    const Y = new BlokYigin(), n = 10, kenar = 2 * r * Math.tan(Math.PI / n) + 0.1;
    for (let i = 0; i < n; i++) {
      // Kutu, on kenarlı yüzün KENAR ortasına oturur (köşesine değil).
      const a = ((i + 0.5) / n) * Math.PI * 2, uz = r * Math.cos(Math.PI / n) + 0.2;
      // Komşu kutular köşede iç içe girer: üstleri aynı yükseklikteyken orada iki renk titriyordu; beyazlar 0.02 yüksek.
      const h = i % 2 ? 0.52 : 0.5;
      Y.kutu(kenar, h, 0.5, Math.sin(a) * uz, 0.05 + h / 2, Math.cos(a) * uz, i % 2 ? TRAM.kenar2 : TRAM.kenar, 0, a);
    }
    Y.geo(new THREE.CylinderGeometry(r + 0.3, r + 0.3, 0.06, n), M.makeTranslation(0, 0.03, 0), TRAM.ayak);
    return birak(Y.bitir());
  };
  let tramKenar: THREE.BufferGeometry | null = null;
  /** Kenar halkası (sabit) köşe renkli; yüz ayrı mesh'tir (basılınca `scale.y` ile ezilir). */
  const trambolinKenar = (r: number) => new THREE.Mesh((tramKenar ??= tramKenarGeo(r)), mat);

  // ------------------------------------------------------------ soru kapısı çerçevesi
  const KAPI = { direk: 0x0f9d8f, tahta: 0x14213d, kiris: 0xffd23f, kiris2: 0xffffff, ayak: 0x0b5d57 };
  const kapiCerceveGeo = bir(() => {
    const Y = new BlokYigin();
    for (let i = 0; i < 4; i++) {
      const x = -R + (i / 3) * R * 2;
      Y.kutu(0.7, 6.4, 0.7, x, 3.2, 0, KAPI.direk);
      Y.kutu(1.1, 0.4, 1.1, x, 0.2, 0, KAPI.ayak);
    }
    // Panoların ARKASINDA koyu tahta: beyaz kart her gökte (gece, altın) kenarlıklı durur.
    for (let i = 0; i < 3; i++) Y.kutu(5.5, 5.5, 0.2, -R + (i + 0.5) * (R * 2 / 3), 3.1, -0.16, KAPI.tahta);
    const n = 6, w = (R * 2 + 0.9) / n;
    for (let i = 0; i < n; i++) Y.kutu(w, 0.9, 0.9, -R - 0.45 + (i + 0.5) * w, 6.85, 0, i % 2 ? KAPI.kiris2 : KAPI.kiris);
    return birak(Y.bitir());
  });
  const kapiCerceve = () => new THREE.Mesh(kapiCerceveGeo(), mat);

  // ------------------------------------------------------------ bitiş: damalı kemer + blok taç
  const bitis = () => {
    const SIYAH = 0x151826, BEYAZ = 0xffffff;
    const Y = new BlokYigin();
    const n = 13, w = (R * 2) / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
      Y.kutu(w, 0.06, 0.7, -R + (i + 0.5) * w, 0.05, -0.35 + j * 0.7, (i + j) % 2 ? SIYAH : BEYAZ);
    }
    const DX = R + 0.45;
    for (const s of [-1, 1]) for (let k = 0; k < 8; k++) Y.kutu(1.3, 1.0, 1.3, s * DX, 0.5 + k, 0, k % 2 ? SIYAH : BEYAZ);
    const m = 14, kw = (DX * 2 + 1.3) / m;
    for (let i = 0; i < m; i++) for (let j = 0; j < 2; j++) {
      Y.kutu(kw, 0.7, 1.1, -DX - 0.65 + (i + 0.5) * kw, 8.35 + j * 0.7, 0, (i + j) % 2 ? SIYAH : BEYAZ);
    }
    const grup = new THREE.Group();
    grup.add(new THREE.Mesh(birak(Y.bitir()), mat));

    const ALTIN = 0xffc928, ALTIN2 = 0xffe680;
    const T = new BlokYigin();
    for (const s of [-1, 1]) { T.kutu(2.6, 0.8, 0.5, 0, 0.4, s * 1.05, ALTIN); T.kutu(0.5, 0.8, 1.6, s * 1.05, 0.4, 0, ALTIN); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) T.kutu(0.5, 0.9, 0.5, sx * 1.05, 1.25, sz * 1.05, ALTIN2);
    for (const s of [-1, 1]) { T.kutu(0.5, 0.5, 0.5, 0, 1.05, s * 1.05, ALTIN2); T.kutu(0.5, 0.5, 0.5, s * 1.05, 1.05, 0, ALTIN2); }
    for (const s of [-1, 1]) {
      T.kutu(0.36, 0.36, 0.12, 0, 0.42, s * 1.32, 0xef3340);
      T.kutu(0.12, 0.36, 0.36, s * 1.32, 0.42, 0, 0x2f7bff);
      T.kutu(0.3, 0.3, 0.12, -0.8, 0.42, s * 1.32, 0x2f7bff); T.kutu(0.3, 0.3, 0.12, 0.8, 0.42, s * 1.32, 0x2ecc71);
    }
    const tac = new THREE.Mesh(birak(T.bitir()), mat);
    tac.position.set(0, 9.9, 0);
    grup.add(tac);
    return { grup, tac };
  };

  // ------------------------------------------------------------ ağ (güç)
  const agGeo = bir(() => {
    const Y = new BlokYigin(), a = 0.5, k = 0.12, AG = 0x38bdf8;
    for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) {
      Y.kutu(a * 2 + k, k, k, 0, s1 * a, s2 * a, AG);
      Y.kutu(k, a * 2 - k, k, s1 * a, 0, s2 * a, 0xffffff);   // köşeler arasında: uçları mavi kirişlerin ucuyla titremesin
      Y.kutu(k, k, a * 2 + k, s1 * a, s2 * a, 0, AG);
    }
    return birak(Y.kutu(0.3, 0.3, 0.3, 0, 0, 0, 0xffffff).bitir());
  });
  const ag = () => new THREE.Mesh(agGeo(), mat);

  return { mat, cekic, sarkac, cubuk, tambur, camur, duvar, mantar, trambolinKenar, kapiCerceve, bitis, ag };
}
