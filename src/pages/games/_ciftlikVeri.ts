// 📊 Kelime Çiftliği — OYUN ÖLÇÜMÜ (veri kâtibi). Kullanıcı (22 Kasım 2026): *"kimin kaç yaşında, kim nerede takılıyor,
// neler yapıyor, kim kaçıncı saatte kaç altına ulaşmış ... böyle bilgileri çıkar, neler gerekiyorsa"*.
//
// Gönderim `huniOyun("ciftlik", …)` (`src/lib/huni.ts`): KİMLİK YOK — hesap, e-posta gitmez; tek kimlik huninin rastgele
// cihaz numarası; yaş yalnız bant ("4-5"). Veli veri toplamayı kapattıysa ve geliştirmede hiçbir şey gitmez. Rapor:
// Yönetici → "🌾 Çiftlik oyun verileri" (`src/components/admin/CiftlikVeriPaneli.tsx`).
//
// Oyun yalnız `veriTik`i (saniyede bir) ve kapanırken `veriKapat`ı çağırır; kâtip değişiklikleri kendisi fark eder:
//   oyun_acildi · durum (her 10 AKTİF dakikada) · ilk_hasat · gorev_bitti (görevde geçen aktif dakika) ·
//   maden_kat (katta geçen aktif saniye) · gun_bitti (günün kazancı) · tarla_dolu (sınıra ilk değiş) · oyun_kapandi.
// "Aktif" = sayfa görünür; arka planda geçen süre sayılmaz. Toplam aktif dakika cihazda birikir (`DK_ANAHTARI`).
import { ageBandFor, getAge } from "@/lib/age";
import { GOREVLER, KALDIRILAN_GOREVLER, aktifGorev, gorevKimligi, seviyeOf, tarlaKareSayisi, tarlaSiniri, type CiftlikDurum } from "./_ciftlikMantik";
/** Bugünkü görev listesinin kimlikleri (ilk kullanımda bir kez kurulur). */
let kimlikler: ReadonlySet<string> | null = null;
const GOREV_KIMLIKLERI = () => (kimlikler ??= new Set(GOREVLER.map(gorevKimligi)));

export type VeriGonder = (olay: string, ayrinti: Record<string, string | number | boolean | null>) => void;
export const DK_ANAHTARI = "endlessmum-ciftlik-veri-sn";
/** "durum" olayının aralığı (aktif saniye). */
export const DURUM_ARA_SN = 600;
/** Bir tikte en çok bu kadar saniye sayılır (uyku modundan dönen sekme bir anda saatler eklemesin). */
const TIK_TAVAN_SN = 3;

export interface VeriDurumu {
  /** Cihazdaki toplam aktif saniye (bu oturum dahil). */
  toplamSn: number;
  oturumSn: number;
  sonTikMs: number;
  sonDurumSn: number;
  gorev: number;
  gorevBasSn: number;
  hasatVardi: boolean;
  gun: number;
  gunKazanc: number;
  kat: number | null;
  katBasSn: number;
  tarlaDoluDendi: boolean;
  kapandi: boolean;
}

const yas = () => ageBandFor(getAge());
const dk = (sn: number) => Math.round(sn / 6) / 10;
function oku(): number {
  try { const v = Number(localStorage.getItem(DK_ANAHTARI)); return Number.isFinite(v) && v > 0 ? v : 0; } catch { return 0; }
}
function yaz(sn: number) { try { localStorage.setItem(DK_ANAHTARI, String(Math.round(sn))); } catch { /* özel pencere */ } }

/** Her olayda giden ortak özet (küçük: tablo satırı en çok 2000 bayt). */
export function ozet(d: CiftlikDurum, v: VeriDurumu) {
  return {
    dk: dk(v.toplamSn), gun: d.gun, sv: seviyeOf(d.xp), altin: d.altin, kaz: d.sayac.kazanc ?? 0,
    gorev: d.gorev, tarla: tarlaKareSayisi(d), derin: d.magara.enDerin, mod: d.oyunModu, yas: yas(),
  };
}

export function veriKur(d: CiftlikDurum, gonder: VeriGonder, simdiMs: number): VeriDurumu {
  const toplamSn = oku();
  const v: VeriDurumu = {
    toplamSn, oturumSn: 0, sonTikMs: simdiMs, sonDurumSn: toplamSn, gorev: d.gorev, gorevBasSn: toplamSn,
    hasatVardi: (d.sayac.hasat ?? 0) > 0, gun: d.gun, gunKazanc: d.sayac.kazanc ?? 0, kat: null, katBasSn: toplamSn,
    tarlaDoluDendi: false, kapandi: false,
  };
  gonder("oyun_acildi", ozet(d, v));
  return v;
}

/** Saniyede bir. `yer`: çocuk nerede ("ciftlik", "maden", "koy"…); `gorunur`: sayfa görünür mü. */
export function veriTik(v: VeriDurumu, d: CiftlikDurum, gonder: VeriGonder, simdiMs: number, gorunur: boolean, yer: string) {
  const ds = Math.max(0, Math.min(TIK_TAVAN_SN, (simdiMs - v.sonTikMs) / 1000));
  v.sonTikMs = simdiMs;
  if (!gorunur || v.kapandi) return;
  v.toplamSn += ds; v.oturumSn += ds;
  if (Math.floor(v.toplamSn / 30) !== Math.floor((v.toplamSn - ds) / 30)) yaz(v.toplamSn);
  // İlk hasat (yeni oyuncu: kayıt açıldığında hiç hasat yoktu).
  if (!v.hasatVardi && (d.sayac.hasat ?? 0) > 0) { v.hasatVardi = true; gonder("ilk_hasat", ozet(d, v)); }
  // Görevler: biten her görev, kaç aktif dakikada bittiğiyle.
  // ⚠️ `d.gorev` yalnız BUGÜNKÜ listedeki bitmiş görevleri sayar: kimlik, bitiş sırasıyla o görevlerden alınır (bilerek
  // kaldırılan görevler — `KALDIRILAN_GOREVLER`, ör. kopru@1 — ve listede olmayan eski kimlikler sayılmaz, sıra kaymaz).
  const biten = v.gorev < d.gorev ? d.gorevBitti.filter((k) => !KALDIRILAN_GOREVLER.has(k) && GOREV_KIMLIKLERI().has(k)) : [];
  while (v.gorev < d.gorev) {
    const g = GOREVLER[v.gorev];
    gonder("gorev_bitti", { ...ozet(d, v), id: biten[v.gorev] ?? (g ? gorevKimligi(g) : String(v.gorev)), sira: v.gorev, sure: dk(v.toplamSn - v.gorevBasSn) });
    v.gorev++; v.gorevBasSn = v.toplamSn;
  }
  if (d.gorev < v.gorev) { v.gorev = d.gorev; v.gorevBasSn = v.toplamSn; }     // deneme menüsü / kayıt geri yüklendi
  // Gün bitti: günün kazancı.
  if (d.gun !== v.gun) {
    const kaz = d.sayac.kazanc ?? 0;
    if (d.gun > v.gun) gonder("gun_bitti", { ...ozet(d, v), gunKaz: kaz - v.gunKazanc });
    v.gun = d.gun; v.gunKazanc = kaz;
  }
  // Maden: kat değişince önceki katta geçen aktif saniye.
  const kat = yer === "maden" ? d.magara.kat : null;
  if (kat !== v.kat) {
    if (v.kat !== null) gonder("maden_kat", { dk: dk(v.toplamSn), kat: v.kat, sn: Math.round(v.toplamSn - v.katBasSn), indi: kat !== null && kat > v.kat, yas: yas() });
    v.kat = kat; v.katBasSn = v.toplamSn;
  }
  // Tarla sınırına ilk dayanış (kaç dakikada, hangi çapayla).
  if (!v.tarlaDoluDendi && tarlaKareSayisi(d) >= tarlaSiniri(d)) { v.tarlaDoluDendi = true; gonder("tarla_dolu", { ...ozet(d, v), sinir: tarlaSiniri(d) }); }
  // Her 10 aktif dakikada bir durum fotoğrafı.
  if (v.toplamSn - v.sonDurumSn >= DURUM_ARA_SN) { v.sonDurumSn = v.toplamSn; gonder("durum", { ...ozet(d, v), yer }); }
}

/** Oyun kapanırken (sayfa gizlendi/kapandı, oyundan çıkıldı): nerede ve hangi görevde bırakıldı. Bir kez. */
export function veriKapat(v: VeriDurumu, d: CiftlikDurum, gonder: VeriGonder, yer: string) {
  if (v.kapandi) return;
  v.kapandi = true;
  yaz(v.toplamSn);
  // Kilit kuralı "8'den 6"dan beri görevler sırasız biter: bırakılan görev = o an gösterilen görev (sayıdan bulunmaz).
  const g = aktifGorev(d);
  gonder("oyun_kapandi", { ...ozet(d, v), yer, oturum: dk(v.oturumSn), aktifGorev: g ? gorevKimligi(g) : null, kat: d.magara.kat ?? null });
}
/** Sayfa yeniden görünür olunca (sekme geri geldi) kâtip yeniden açılır: sonraki kapanış da yazılır. */
export function veriDevam(v: VeriDurumu, simdiMs: number) { v.kapandi = false; v.sonTikMs = simdiMs; }
