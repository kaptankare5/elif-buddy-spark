# Performans (Capacitor / Play Store hedefli)

> Kök `CLAUDE.md`'den taşındı (10 Aralık 2026, metin değiştirilmeden). Kendiliğinden YÜKLENMEZ — kök CLAUDE.md'deki tabloya göre, bu alana dokunmadan önce oku.

## Performans (Capacitor / Play Store hedefli)

Uygulama **Capacitor ile Play Store'a** çıkacak. Capacitor'da paketler YEREL
diskten okunur — ağ beklemesi yok, darboğaz JS'in AYRIŞTIRILMASI ve pikselin
DOLDURULMASI. Ölçüm araçları `tools/perf/` (README'de tuzaklar yazılı).
⚠️ Capacitor paketi HENÜZ KURULU DEĞİL (`android/` yok, `@capacitor/core` yok);
koddaki Capacitor parçaları (`CapacitorBackHandler`, `purchases.ts`) yoksa
sessizce devre dışı kalıyor. Yükleme boyutu 20 MB (16'sı ses) — 150 MB
sınırının çok altında, ses dosyalarını KÜÇÜLTME.

- ⚠️ **BÜTÜN ROTALAR VE OYUNLAR `React.lazy` İLE BÖLÜNMÜŞ** (Index hariç —
  açılış sayfası beklemesin). Eskiden tek 2.4 MB'lık paket vardı: alfabe
  sayfasını açan çocuk 3B yarış motorunu da indirip ayrıştırıyordu.
  Ölçüm (CPU 4x yavaşlatılmış): açılış JS 2345 → 667 kB, ilk boyanma
  916 → 512 ms, DOMContentLoaded 573 → 153 ms. `manualChunks` three/react/
  supabase'i ayırıyor. **Yeni sayfa eklerken statik import YAZMA.**
- ⚠️ **UYARLANIR ÇÖZÜNÜRLÜK'ÜN İKİ TUZAĞI** (`_perf.ts`) — ikisi de aynı yöne
  bakıyordu: yardıma EN ÇOK muhtaç cihaz yardımı ya çok geç alıyordu ya hiç.
  (1) Pencere KARE sayarsa 10 fps'lik cihaz ilk düzeltmeyi 15 sn sonra alır
  (60 fps'lik 2.5 sn sonra) — pencere SANİYE ile ölçülür.
  (2) "Sekme arkaplanda" koruması `dt > 0.2` iken 5 fps altındaki HER kareyi
  eliyordu, uyarlama hiç devreye girmiyordu. Eşik 1 sn + `document.hidden`.
  Ölçüm: Partisi 10 → 15 fps, Yarışı 4 → 9 fps (canvas 824×1760'ta ÇAKILI
  kalıyorken 412×880'e iniyor). Bekçi: `perfUyarlanir.test.ts`.
- ⚠️ **R3F'te `dpr={[1, 1.75]}` TEK BAŞINA uyarlanır YAPMAZ** — R3F üst ucu
  kullanır, biri `setDpr` çağırana kadar orada kalır. Koşusu'nda tam olarak bu
  vardı. Çözüm `<UyarlanirDpr>` bileşeni; R3F'te `setPixelRatio`/`setSize`
  ÇAĞIRMA (R3F kendi boyutlandırmasını yapıyor, çakışıyor).
- **Dekor InstancedMesh olmalı**: Yarışı'nda ~240 ağaç/kaya tek tek Mesh idi,
  üç yığına indi (çizim çağrısı 206 → 185, üçgen artmadı — dekor düşük
  poligonlu). `frustumCulled = false` şart (örnekler pistin her yerinde).
- ⚠️ **BU SANDBOXTA GPU YOK** (swiftshader = yazılım rasterleştirici): 3B
  fps'i gerçek telefonu TEMSİL ETMEZ (CPU profilinde %83 `(program)`).
  Cihazdan bağımsız ölçüye bak — `tools/perf/3b.mjs`: çizim çağrısı/üçgen
  (Koşusu 121/9.0k · Partisi 207/32k · Yarışı 185/48k). 2B oyunların hepsi
  4x yavaşlatılmış CPU'da 60 fps.
- ⚠️ **OYUNU GERÇEKTEN BAŞLATMADAN ÖLÇME**: Partisi/Yarışı bölüm seçme
  ekranıyla açılıyor, orada rAF boşta dönüyor ve ölçüm "60 fps, min 60"
  diyor — oyun hiç çalışmamış olur.
- HUD'lar 200-250 ms'lik `setInterval` ile güncelleniyor (Koşusu, Macera):
  kasıtlı, her karede React render etmemek için. Bunları rAF'a çevirme.
