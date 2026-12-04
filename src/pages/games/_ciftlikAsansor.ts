// 🛗 MADEN ASANSÖRÜ — A2 TAHTA ASANSÖR: 3B çizim ve iniş animasyonu.
//
// Kullanıcı (24 Kasım 2026) örnekleri denedi ve seçti: *"Fotoğrafta verdiğim A2'ye B1 olsun"* — asansörün kendisi
// KALICI olarak A2 (tahta asansör: iki tahta direk, üstte makara, iple asılı tahta platform, kırmızı kol, iki fener;
// eski el vinçli maden kuyuları, Stardew'in maden asansörüne yakın), kat seçme ekranı B1 (pirinç düğme paneli,
// `_ciftlikAsansorSecim.tsx`). Öbür örnekler (A1 kafes, A3 vagon, B2-B5 ekranlar) ve seçim düzeni silindi.
// Asansör iki yerde durur: maden ÖN SALONUNDA (`onSalonKati`, köyden girilen giriş mağarası; `ASANSOR_YERI`, giriş
// merdiveninin yanı) ve madenin içinde 5'in katı katlarda (5, 10, 15… ve 50; `asansorKatiMi`) ÇEŞMENİN yanında
// (`CESME_ASANSOR_YERI`; 24 Kasım 2026, kullanıcı: *"Asansör 5 katta bir olsun … asansör çeşmede olur"*). Madende
// model aynalanır (vinç ve kol çeşmeden öbür yana düşer).
// Kat seçilince ~1,5 sn iniş (ya da çıkış) oynar: çocuk platformla kuyuya iner, sonra kata geçilir.
//
// ⚠️ SAHNEYE DOKUNMAZ: model doğrudan `scene`e eklenir, görünürlük her karede sahnenin açık alanından
// (`magarada`) ve oyunun verdiği `salonda`dan okunur; çocuğun binişi `scene.onBeforeRender` ile yalnız ÇİZİMDE
// taşınır (oyunun konumu değişmez). Oyunun asıl akışı `asansorGit`tir; bu dosya önüne yalnız animasyon koyar.
import * as THREE from "three";
import { ZEMIN_Y } from "./_ciftlikHarita";
import { MAGARA, ASANSOR_YERI, CESME_ASANSOR_YERI, asansorKatiMi } from "./_ciftlikMagara";
import type { CiftlikDurum } from "./_ciftlikMantik";

/** İnişin süresi (sn). Brif: ~1,5 sn, "Geç" yok. */
export const ASANSOR_INIS_SN = 1.5;
/** Model küçültmesi (hücre 1×1; çocuk platforma sığsın). */
export const IC_OLCEK = 0.85;
/**
 * Platformun en üst yüzü (modelin yerelinde): kalas taban 0.14, üstündeki koyu çıtalar 0.145.
 * Kullanıcı (24 Kasım 2026): *"karakter asansörde bastığı yere batıyor … 1 santim yukarıda olmalı"*. Çocuğun ayakkabısı
 * kendi kökünün 0.005 altına iner, durunca gövdesi ±0.008 nefes alır: biniş noktası çıtaların üstüne `AYAK_PAY`
 * (dünya birimi, 1 blok = 1 m) kadar yukarı konur — ayak tabanı platformdan ~1 cm yukarıda kalır, hiç batmaz.
 */
export const PLATFORM_UST = 0.145;
export const AYAK_PAY = 0.025;
export const BINIS_Y = PLATFORM_UST + AYAK_PAY / IC_OLCEK;

/**
 * Asansör örneklerinin (tur 65) tarayıcıda kalmış seçimleri: kalıcı eski anahtar (localStorage) ve deneme oturumu
 * anahtarları (sessionStorage, `ciftlik-asansor-ornek-deneme:<kayıt>`). Seçim düzeni silindi; oyun açılırken temizlenir.
 */
export const ESKI_ASANSOR_ANAHTARLARI = { kalici: "ciftlik-asansor-ornek-v1", oturumOnEk: "ciftlik-asansor-ornek-deneme" } as const;
export function eskiAsansorSeciminiSil() {
  try { localStorage.removeItem(ESKI_ASANSOR_ANAHTARLARI.kalici); } catch { /* özel pencere */ }
  try {
    const sil: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) { const a = sessionStorage.key(i); if (a && a.startsWith(ESKI_ASANSOR_ANAHTARLARI.oturumOnEk)) sil.push(a); }
    for (const a of sil) sessionStorage.removeItem(a);
  } catch { /* özel pencere */ }
}

// ---- yardımcılar ------------------------------------------------------------------------------
const BIRIM = new THREE.BoxGeometry(1, 1, 1);
type V3 = [number, number, number];

/** Küçük piksel dokusu (blok dünyasıyla aynı keskin görünüş). */
function pikselDoku(renkler: string[], desen: (x: number, y: number) => number, n = 8): THREE.Texture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d");
  if (!g) return null;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = renkler[desen(x, y) % renkler.length]; g.fillRect(x, y, 1, 1); }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const gurultu = (x: number, y: number) => { const f = Math.sin(x * 12.99 + y * 78.23) * 437.5; return f - Math.floor(f); };

class Malzemeler {
  readonly liste: THREE.Material[] = [];
  readonly dokular: THREE.Texture[] = [];
  lambert(renk: number, doku?: THREE.Texture | null, emissive = 0x000000) {
    const m = new THREE.MeshLambertMaterial({ color: renk, map: doku ?? null, emissive });
    this.liste.push(m); return m;
  }
  basit(renk: number) { const m = new THREE.MeshBasicMaterial({ color: renk }); this.liste.push(m); return m; }
  doku(t: THREE.Texture | null) { if (t) this.dokular.push(t); return t; }
  dispose() { this.liste.forEach((m) => m.dispose()); this.dokular.forEach((t) => t.dispose()); }
}
/** Modelin kendi geometrilerini (paylaşılan birim kutu hariç) ve malzemelerini atar. */
function modelAt(G: THREE.Group, M: Malzemeler) {
  return () => {
    G.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry && m.geometry !== BIRIM) m.geometry.dispose(); });
    M.dispose();
  };
}

function kutu(p: THREE.Object3D, mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): THREE.Mesh {
  const m = new THREE.Mesh(BIRIM, mat);
  m.scale.set(Math.max(0.001, x1 - x0), Math.max(0.001, y1 - y0), Math.max(0.001, z1 - z0));
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.userData.paylasik = true;   // birim kutu paylaşılır: sahne atarken de zararsız
  p.add(m);
  return m;
}
const _y = new THREE.Vector3(0, 1, 0);
/** İki nokta arasında kare kesitli kiriş (ip, payanda, ray). */
function kiris(p: THREE.Object3D, mat: THREE.Material, a: V3, b: V3, kalin: number): THREE.Mesh {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const d = B.clone().sub(A), boy = d.length();
  const m = new THREE.Mesh(BIRIM, mat);
  m.scale.set(kalin, Math.max(0.001, boy), kalin);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  if (boy > 1e-6) m.quaternion.setFromUnitVectors(_y, d.normalize());
  m.userData.paylasik = true;
  p.add(m);
  return m;
}
/** Ekseni z olan silindir (çark, makara, tekerlek, tambur). */
function silindirZ(p: THREE.Object3D, mat: THREE.Material, r: number, kalin: number, x: number, y: number, z: number, yuz = 12): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, kalin, yuz).rotateX(Math.PI / 2), mat);
  m.position.set(x, y, z);
  p.add(m);
  return m;
}
/** Kuyu ağzı: kara delik + taş/tahta bilezik. */
function kuyuAgzi(p: THREE.Object3D, M: { kara: THREE.Material; kenar: THREE.Material }, x0: number, z0: number, x1: number, z1: number, kalin = 0.18, boy = 0.2) {
  const delik = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), M.kara);
  delik.position.set((x0 + x1) / 2, 0.014, (z0 + z1) / 2);
  delik.name = "kuyuDelik";   // inen kabin bu kara yüzün altına geçer (kuyunun içi)
  p.add(delik);
  kutu(p, M.kenar, x0 - kalin, 0, z0 - kalin, x1 + kalin, boy, z0);
  kutu(p, M.kenar, x0 - kalin, 0, z1, x1 + kalin, boy, z1 + kalin);
  kutu(p, M.kenar, x0 - kalin, 0, z0, x0, boy, z1);
  kutu(p, M.kenar, x1, 0, z0, x1 + kalin, boy, z1);
}
const yumusak = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
/** Yavaş başlar, hızlanır (iniş: ağır kalkış, sonra kuyuya dalış). */
const hizlanan = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (2 - x * 0.6) / 1.4; };

export interface AsansorModel {
  grup: THREE.Group;
  /** Binenin ayak noktası (grubun yerelinde; `oyna` güncel tutar). */
  binis: THREE.Object3D;
  /** `t` 0..1 (0 = bekliyor). `yon` 1 iniş, −1 çıkış. */
  oyna(t: number, yon: 1 | -1): void;
  dispose(): void;
}

// ---- A2 · TAHTA ASANSÖR -------------------------------------------------------------------------
/**
 * 📏 KABİN ÖLÇÜLERİ (24 Kasım 2026, kullanıcı: *"Asansöre artık giremiyor; asansör kafasının geçemeyeceği kadar küçük;
 * girip beklediği yerin boyu kısa."*). Ölçüldü (başsız Chromium): eylemle binme BOZUK DEĞİLDİ (🛗 çıkıyor, panel açılıyor,
 * iniş oynuyor, kat değişiyor); bozuk olan görüntüydü. Çocuk şapkasıyla ~1,63 blok; eski modelde ipin kancası platformun
 * 1,2 blok üstünde (çocuğun göğsü), makaranın altı 1,36'da, kanca ipleri platform köşelerine iniyordu: baş, kancanın,
 * iplerin ve makaranın içinden geçiyordu. Şimdi platform dört köşe direkli bir KABİN: tavan çerçevesi ve kanca çocuğun
 * başının en az `BAS_PAY` üstünde, ipler tavanın üstünde, makara ve kiriş daha yukarıda (bekçi: kutu ölçümü).
 */
/** Çocuğun şapka dahil boyu (dünya birimi; ölçüm: kız maskot, tepesi kökünün 1,625 üstü). */
export const COCUK_BOY = 1.63;
/** Başla kabin tavanı arasında en az bu kadar boşluk (dünya; brif: ~0,4 blok). */
export const BAS_PAY = 0.4;
/** Kabin tavan çerçevesinin alt yüzü (modelin yerelinde). */
export const KABIN_UST = 2.85;
/** Platformun yarı eni (x) ve yarı derinliği (z), modelin yerelinde (çocuğun üst gövdesi ~0,43 blok yarıçaplı kutuya sığar). */
export const PLATFORM_YARI = { x: 0.66, z: 0.55 } as const;
/** Kolun z dönüşü (radyan): beklerken ve çekilince (artı = topuz vince doğru). */
export const KOL_BEKLE = 0.15, KOL_CEKIK = -0.55;

/**
 * 🧱 ÇOCUĞUN ÇARPTIĞI PARÇALAR (kullanıcı, 24 Kasım 2026: *"asansörün kenarlarına çarpamıyoruz"*): direkler ve yere
 * inen payandaları, kabinin yan ve arka korkulukları, sağdaki vinç ve kolun taş tabanı. Modelin YERELİNDE (ölçeksiz,
 * `IC_OLCEK` öncesi; x vinç yanı artı, z kabinin önü artı). Kabinin önü AÇIK: çocuk önden girer, içi yürünür.
 * Kutular gövdenin köşe noktalarını yakalayacak kadar kalın (ince direk iki köşe arasından kaçmasın).
 */
/** Modelin Y dönüşü: kameraya bakan yüz, dörtte bir tura yuvarlanır (çizim ve çarpma aynı açıyı kullanır). */
export const asansorDonusu = (kx: number, kz: number, gx: number, gz: number) => Math.round(Math.atan2(kx - gx, kz - gz) / (Math.PI / 2)) * (Math.PI / 2);
/**
 * Dünyadaki nokta (asansör hücresinin ortasına göre `dx`, `dz`) modelin yerelinde nerede: önce dönüş geri alınır, sonra
 * ölçek (`sg` −1: madende aynalı). `asansorEngelMi`ye verilir.
 */
export function asansorYereli(dx: number, dz: number, donus: number, sg: 1 | -1): { lx: number; lz: number } {
  const c = Math.cos(donus), s = Math.sin(donus);
  return { lx: (dx * c - dz * s) / (sg * IC_OLCEK), lz: (dx * s + dz * c) / IC_OLCEK };
}
export function asansorEngelMi(lx: number, lz: number): boolean {
  const ax = Math.abs(lx), az = Math.abs(lz);
  if (ax >= 0.78 && ax <= 1.35 && az <= 0.35) return true;                    // direk + payanda
  if (ax >= 0.6 && ax <= 0.78 && lz >= -0.62 && lz <= 0.55) return true;      // yan korkuluklar
  if (ax >= 0.5 && ax <= 0.82 && lz >= 0.4 && lz <= 0.66) return true;       // ön köşe direkleri (kabinin ağzı)
  if (lz >= -0.62 && lz <= -0.5 && ax <= 0.78) return true;                  // arka korkuluk
  if (lx >= 1.3 && lx <= 2.5 && az <= 0.3) return true;                      // vinç + kol tabanı
  return false;
}

export function tahtaKur(ic: boolean): AsansorModel {
  const M = new Malzemeler();
  const G = new THREE.Group();
  const tahta = M.lambert(0xffffff, M.doku(pikselDoku(["#9a6434", "#87552a", "#ad7440", "#6f431f"], (x, y) => (x % 4 === 3 ? 3 : Math.floor(gurultu(x, y * 3) * 3)))));
  const kalas = M.lambert(0xffffff, M.doku(pikselDoku(["#c08a4e", "#a9763f", "#d39c5c", "#7d5229"], (x, y) => (y % 3 === 2 ? 3 : Math.floor(gurultu(x * 2, y) * 3)))));
  const koyu = M.lambert(0x5b3a1c);
  const ip = M.lambert(0xd9c08e);
  const kirmizi = M.lambert(0xe53935, null, 0x2a0000);
  const gri = M.lambert(0x6d6d6d);
  const tas = M.lambert(0x8a8580);
  const fener = M.basit(0xffb74d);
  const kara = M.basit(0x050508);
  const { x: PX, z: PZ } = PLATFORM_YARI;
  // Ana çatı: kabin tavanı + kanca + ip + makara + kiriş sığsın; yukarı çıkışta (`CIKIS`) kanca makaraya değmesin.
  const H = ic ? 4.0 : 4.4;
  kuyuAgzi(G, { kara, kenar: kalas }, -PX - 0.08, -PZ - 0.08, PX + 0.08, PZ + 0.08, 0.16, 0.12);
  // İki direk, üst kiriş, köşe payandaları.
  const DX = 0.9;
  for (const sx of [-1, 1]) {
    kutu(G, tahta, sx * DX - 0.1, 0, -0.1, sx * DX + 0.1, H, 0.1);
    kiris(G, tahta, [sx * DX, H - 0.55, 0], [sx * (DX - 0.45), H - 0.05, 0], 0.09);
    // ayak payandası (yere)
    kiris(G, tahta, [sx * DX, 0.8, -0.05], [sx * (DX + 0.4), 0, -0.05], 0.09);
  }
  kutu(G, tahta, -DX - 0.22, H - 0.05, -0.13, DX + 0.22, H + 0.17, 0.13);
  // Makara: kirişin altında, ekseni z.
  const MR = 0.2, makY = H - 0.28;
  kutu(G, koyu, -0.05, makY, -0.11, 0.05, H - 0.05, -0.08);
  kutu(G, koyu, -0.05, makY, 0.08, 0.05, H - 0.05, 0.11);
  const makara = new THREE.Group();
  makara.name = "makara";
  makara.position.set(0, makY, 0);
  silindirZ(makara, gri, MR, 0.12, 0, 0, 0, 14);
  for (let i = 0; i < 3; i++) { const k = kutu(makara, koyu, -MR * 0.9, -0.025, 0.055, MR * 0.9, 0.025, 0.075); k.rotation.z = (i * Math.PI) / 3; }
  G.add(makara);
  // KABİN: kalas taban; dört köşe direği tavan çerçevesine çıkar; arkada ve yanlarda bel hizası korkuluk.
  // Kanca tavanın ortasında, üstünde; dört kısa ip tavanın köşelerinden kancaya (hepsi başın üstünde).
  const plat = new THREE.Group();
  plat.name = "kabin";
  kutu(plat, kalas, -PX, 0.02, -PZ, PX, 0.14, PZ);
  for (const x of [-0.3, 0, 0.3]) kutu(plat, koyu, x - 0.012, 0.14, -PZ, x + 0.012, PLATFORM_UST, PZ);
  const TU = KABIN_UST, TK = 0.08;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kutu(plat, tahta, sx * PX - 0.045, 0.14, sz * PZ - 0.045, sx * PX + 0.045, TU + TK, sz * PZ + 0.045);
  kutu(plat, tahta, -PX, 0.72, -PZ - 0.04, PX, 0.8, -PZ + 0.04);
  for (const sx of [-1, 1]) { kutu(plat, tahta, sx * PX - 0.04, 0.72, -PZ, sx * PX + 0.04, 0.8, PZ); kutu(plat, tahta, sx * PX - 0.04, 0.42, -PZ, sx * PX + 0.04, 0.48, PZ); }
  // Tavan çerçevesi: dört kenar + ortadan bir kuşak (kancanın oturduğu).
  for (const sz of [-1, 1]) kutu(plat, tahta, -PX - 0.045, TU, sz * PZ - 0.04, PX + 0.045, TU + TK, sz * PZ + 0.04);
  for (const sx of [-1, 1]) kutu(plat, tahta, sx * PX - 0.04, TU, -PZ, sx * PX + 0.04, TU + TK, PZ);
  kutu(plat, koyu, -PX, TU + 0.01, -0.04, PX, TU + TK - 0.01, 0.04);
  const kancaY = TU + 0.24;
  kutu(plat, koyu, -0.06, kancaY - 0.06, -0.06, 0.06, kancaY + 0.06, 0.06);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kiris(plat, ip, [0, kancaY, 0], [sx * (PX - 0.05), TU + TK, sz * (PZ - 0.05)], 0.03);
  G.add(plat);
  const binis = new THREE.Object3D();
  binis.position.set(0, BINIS_Y, 0.05);
  plat.add(binis);
  const asip = kutu(G, ip, -0.022, 0, -0.022, 0.022, 1, 0.022);
  // Sağda el vinci (tambur, iki ayak); ip makaradan tambura. Kol vinçten AYRI: kendi taş tabanında, vincin dışında.
  // Kullanıcı (24 Kasım 2026): *"Asansörün kolu iyi değil; makaranın içine geçiyor gibi."* — eskiden kolun dibi vincin
  // yarım adım yanındaydı, topuzu tamburun üstüne, sapı ayağın içine giriyordu (bekçi: kutu kesişimi, her karede).
  const vX = DX + 0.7, vY = 0.62;
  const vinc = new THREE.Group();
  vinc.name = "vinc";
  G.add(vinc);
  kutu(vinc, tahta, vX - 0.28, 0, -0.22, vX - 0.2, vY + 0.12, 0.22);
  kutu(vinc, tahta, vX + 0.2, 0, -0.22, vX + 0.28, vY + 0.12, 0.22);
  silindirZ(vinc, ip, 0.15, 0.36, vX, vY, 0, 10).rotation.y = Math.PI / 2;
  kiris(G, ip, [MR, makY, 0], [vX, vY + 0.13, 0], 0.035);
  const kolX = vX + 0.7, tabanUst = 0.24;
  const kolTaban = new THREE.Group();
  kolTaban.name = "kolTaban";
  G.add(kolTaban);
  kutu(kolTaban, tas, kolX - 0.17, 0, -0.17, kolX + 0.17, 0.18, 0.17);
  kutu(kolTaban, gri, kolX - 0.12, 0.18, -0.12, kolX + 0.12, tabanUst, 0.12);
  const kol = new THREE.Group();
  kol.name = "kol";
  kol.position.set(kolX, tabanUst, 0);
  kutu(kol, koyu, -0.05, 0, -0.05, 0.05, 0.06, 0.05);
  kutu(kol, kirmizi, -0.035, 0.06, -0.035, 0.035, 0.68, 0.035);
  const topuz = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), kirmizi);
  topuz.position.y = 0.74;
  kol.add(topuz);
  G.add(kol);
  // İki fener: direklerin önünde.
  const fY = ic ? 2.0 : 2.5;
  for (const sx of [-1, 1]) {
    kutu(G, koyu, sx * DX - 0.03, fY + 0.3, 0.1, sx * DX + 0.03, fY + 0.36, 0.3);
    kutu(G, koyu, sx * DX - 0.1, fY - 0.02, 0.18, sx * DX + 0.1, fY + 0.02, 0.38);
    kutu(G, fener, sx * DX - 0.08, fY + 0.02, 0.2, sx * DX + 0.08, fY + 0.24, 0.36);
    kutu(G, koyu, sx * DX - 0.1, fY + 0.24, 0.18, sx * DX + 0.1, fY + 0.3, 0.38);
  }
  // İniş: kabin (tavanıyla) kuyunun içine tamamen girer. Çıkış: kanca makaraya değmeden kısa bir kalkış.
  const DUSUS = ic ? 3.4 : 3.8, CIKIS = ic ? 0.4 : 0.6;
  const oyna = (t: number, yon: 1 | -1) => {
    // Kol: beklerken vince doğru hafif eğik, çekilince dışa yatar; vince hiç yaklaşmaz.
    kol.rotation.z = KOL_BEKLE + (KOL_CEKIK - KOL_BEKLE) * yumusak(t / 0.16);
    const h = t <= 0.16 ? 0 : hizlanan((t - 0.16) / 0.84);
    const dy = yon === 1 ? -h * DUSUS : h * CIKIS;
    plat.position.y = dy;
    makara.rotation.z = dy / MR;
    const alt = kancaY + 0.06 + dy, ust = makY;
    asip.scale.y = Math.max(0.01, ust - alt);
    asip.position.set(0, (ust + alt) / 2, 0);
  };
  oyna(0, 1);
  return { grup: G, binis, oyna, dispose: modelAt(G, M) };
}
// ---- sahneye bağlama --------------------------------------------------------------------------
/** Sahnenin bu dosyanın kullandığı açık alanları (`CiftlikSahne`; özelleri dokunulmaz). */
interface SahneBag {
  scene: THREE.Scene;
  camera: THREE.Camera;
  magarada: boolean;
  oyuncuX: number; oyuncuZ: number; yon: number;
  oyuncu: { grup: THREE.Object3D; golge: THREE.Object3D };
  /** Kayanın arkasındaki çocuğun silüeti: binişte kapanır (yoksa kuyuya inen çocuk yerin içinden yeşil görünüyordu). */
  gorunurlukAyarla(acik: boolean): void;
  /** 🔒 Tur 65: iniş sürerken çocuk yürümez (sahne `oyuncuIlerlet`), oyun eylem yapmaz (`eylemYap`). */
  girdiKilit: boolean;
}
interface Inis { t0: number; yon: 1 | -1; model: AsansorModel; bitince: () => void; bitti: boolean; siluet: boolean }

class AsansorDenetci {
  private model: AsansorModel | null = null;
  private raf = 0;
  private inis: Inis | null = null;
  private readonly _v = new THREE.Vector3();
  private readonly eskiOnce: THREE.Scene["onBeforeRender"];

  constructor(private readonly s: SahneBag, private readonly durum: () => CiftlikDurum, private readonly salonda: () => boolean) {
    this.eskiOnce = s.scene.onBeforeRender;
    // Biniş: oyunun karakteri ÇİZİMDE platformla birlikte iner (oyunun konumu değişmez).
    s.scene.onBeforeRender = (...a: Parameters<THREE.Scene["onBeforeRender"]>) => {
      this.eskiOnce.apply(s.scene, a);
      const i = this.inis;
      if (!i || i.bitti) return;
      i.model.grup.updateMatrixWorld(true);
      i.model.binis.getWorldPosition(this._v);
      s.oyuncu.grup.position.copy(this._v);
      s.oyuncu.grup.rotation.y = i.model.grup.rotation.y;
      // Kuyunun dibine inen (ya da yukarı çıkıp çerçeveden taşan) çocuk görünmez olur.
      s.oyuncu.grup.visible = this._v.y > ZEMIN_Y - 1.5 && this._v.y < ZEMIN_Y + 2.2;
      // Kabinin tavanı ve kancası başın üstünde; çocuk kabinle birlikte iner (bkz. KABİN ÖLÇÜLERİ).
      s.oyuncu.grup.updateMatrixWorld(true);
      s.oyuncu.golge.visible = false;
    };
    const m = tahtaKur(true);
    this.yerlestir(m, true);
    m.grup.visible = false;
    s.scene.add(m.grup);
    this.model = m;
    const dongu = () => { this.raf = requestAnimationFrame(dongu); this.kare(); };
    this.raf = requestAnimationFrame(dongu);
  }

  /**
   * Modeli bulunduğun yerin asansör hücresine koyar: salonda `ASANSOR_YERI` (vinç sağda), madende çeşmenin yanı
   * `CESME_ASANSOR_YERI` (model aynalı: vinç ve kol çeşmeden uzak yana düşer).
   */
  private yerlestir(m: AsansorModel, salonda: boolean) {
    const y = salonda ? ASANSOR_YERI : CESME_ASANSOR_YERI;
    m.grup.position.set(MAGARA.x0 + y.x + 0.5, ZEMIN_Y, MAGARA.z0 + y.z + 0.5);
    m.grup.scale.set(salonda ? IC_OLCEK : -IC_OLCEK, IC_OLCEK, IC_OLCEK);
  }
  /** Asansör görünür mü: ön salonda ya da madende 5'in katı katlarda (`katUret` ile aynı kural: `asansorKatiMi`). */
  private gorunur() {
    if (!this.s.magarada) return false;
    if (this.salonda()) return true;
    const k = this.durum().magara.kat;
    return k !== null && asansorKatiMi(k);
  }

  private kare() {
    const m = this.model;
    if (m) {
      m.grup.visible = this.gorunur();
      if (m.grup.visible && !this.inis) this.yerlestir(m, this.salonda());
      if (m.grup.visible) {
        // Kameraya bakan yüz: madende dik ekranda kamera doğudan bakar (dörtte bir tura yuvarlanır).
        const c = this.s.camera.position, g = m.grup.position;
        m.grup.rotation.y = asansorDonusu(c.x, c.z, g.x, g.z);
      }
    }
    const i = this.inis;
    if (i && !i.bitti) {
      const t = Math.min(1, (performance.now() - i.t0) / (ASANSOR_INIS_SN * 1000));
      i.model.oyna(t, i.yon);
      if (t >= 1) {
        // Kat geçişi BİR kez (tur 65): `bitti` önce yazılır, kilit geçişten SONRA açılır (arada eylem/yürüme yok).
        i.bitti = true;
        this.inis = null;
        this.s.oyuncu.golge.visible = true;
        this.s.oyuncu.grup.visible = true;
        this.s.gorunurlukAyarla(i.siluet);
        // Madenden bu arada çıkıldıysa (gece bitti, pencere) geçiş yapılmaz.
        try { if (this.s.magarada) i.bitince(); } finally { this.s.girdiKilit = false; }
        i.model.oyna(0, 1);
      }
    }
  }

  /** Asansör görünüyorsa iniş oynatır ve `true` döner (bitince `bitince`). Görünmüyorsa `false`: çağıran doğrudan gider. */
  git(kat: number | "yuzey", bitince: () => void): boolean {
    if (this.inis) return true;               // iniş sürüyor: ikinci dokunuş yutulur
    const m = this.model;
    if (!m || !this.gorunur()) return false;
    this.yerlestir(m, this.salonda());
    m.grup.visible = true;
    const simdiki = this.salonda() ? 0 : this.durum().magara.kat ?? 0;
    const yon: 1 | -1 = kat === "yuzey" || kat < simdiki ? -1 : 1;
    // Çocuk asansörün önüne yürümüş gibi: kamera modele kayar; yüzü kameraya.
    m.grup.updateMatrixWorld(true);
    m.binis.getWorldPosition(this._v);
    this.s.oyuncuX = this._v.x; this.s.oyuncuZ = this._v.z;
    this.s.yon = m.grup.rotation.y;
    const siluet = (this.s as unknown as { gorunurluk?: boolean }).gorunurluk !== false;
    this.s.gorunurlukAyarla(false);
    this.inis = { t0: performance.now(), yon, model: m, bitince, bitti: false, siluet };
    this.s.girdiKilit = true;
    return true;
  }
  /** İniş sürüyor mu (oyun girdiyi ve eylemi bununla da keser). */
  get iniyor() { return !!this.inis && !this.inis.bitti; }

  birak() {
    cancelAnimationFrame(this.raf);
    if (this.inis) { this.inis = null; this.s.girdiKilit = false; }
    this.s.scene.onBeforeRender = this.eskiOnce;
    if (this.model) { this.s.scene.remove(this.model.grup); this.model.dispose(); }
    this.model = null;
    if (etkin === this) etkin = null;
  }
}

let etkin: AsansorDenetci | null = null;

/** 🔒 Asansör inişi sürüyor mu (tur 65): sürerken yürüme, eylem düğmesi ve ikinci kat seçimi kapalı. */
export const asansorIniyor = () => !!etkin?.iniyor;

/** CiftlikGame sahneyi kurunca bağlar; dönen `birak` söker. `salonda`: çocuk maden ön salonunda mı. */
export function asansorBagla(s: SahneBag, durum: () => CiftlikDurum, salonda: () => boolean): { birak: () => void } {
  etkin?.birak();
  etkin = new AsansorDenetci(s, durum, salonda);
  const d = etkin;
  return { birak: () => d.birak() };
}

/**
 * Pencereden kat seçildi: asansör görünüyorsa önce iniş oynar (pencere hemen kapanır), sonra oyunun kendi `git`i
 * çağrılır. Asansör görünmüyorsa (deneme kısayolu gibi) doğrudan `git`.
 */
export function asansorIleGit(kat: number | "yuzey", git: (k: number | "yuzey") => void, kapat: () => void) {
  if (etkin && etkin.git(kat, () => git(kat))) { kapat(); return; }
  git(kat);
}
