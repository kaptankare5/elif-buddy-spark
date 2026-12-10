# Ses kayıtları — kesim, ölçüm, düzeltme geçmişi

> Kök `CLAUDE.md`'den taşındı (10 Aralık 2026, metin değiştirilmeden). Bu klasörde dosya okununca Claude Code bu dosyayı kendiliğinden yükler. Kayıtlara dokunan her işte (`public/audio/elifba/`, `item.audio`) de oku.

### Ses (EN ÖNEMLİSİ — geçmişte bozuldu)
- Harf/hece sesleri GERÇEK hoca kayıtları: `public/audio/elifba/*.mp3`
  (basic/hareke/cezm/sedde/med/tenvin — 600+ dosya, item.audio alanında).
- ⚠️ **Oyun havuzu YALNIZ sesi olan öğeleri alır** (`gamePool`, `_shared.ts`):
  oyunların sorusu SESLE sorulur, kaydı olmayan öğe `playItem`'da tarayıcı
  TTS'ine düşer ve çoğu cihazda hiç ses çıkmaz → çocuk kapıyı sessizce görür
  ("soru sormadı, sadece cevaplar vardı"). Test kilidi 1234 bütün konuları
  açınca kayıtsız öğeler havuza giriyordu. Kayıtsız öğeler konu sayfasında
  ve Flashcard'da durur (orada soru görseldir). Bekçi: `audioFiles.test.ts`.
  ✅ **ARTIK KAYDI OLMAYAN KART YOK — 667/667 öğe sesli** (bekçi:
  `audioFiles.test.ts`). Çekirdek: basic 28, hareke 84, med 84, tenvin 84,
  sedde 81, cezm 81. Ekstralar (`tools/ses/ekstra.py`, 66 dosya): cezm 14,
  şedde 14, med 14, tenvin 8, `zamir-*` 8, `eliflam-*` 8.
  8. konu (`asar-med-kasr`) bir dönem BOŞTU (0 öğe); "asar med kasr" kaydı
  gelince 8 kartla dolduruldu (`asar-01..08`).
- ⚠️ **EKSTRA KAYITLARINDA PARÇA SAYISI TEK BAŞINA KANIT DEĞİL**: şeddede
  -28 dB/d=0.8 de 14 parça veriyordu ama YANLIŞ 14 — şeddeli kelimeyi
  ortadan bölüp SON kelimeyi tamamen kaçırıyordu (kayıt 31.6 sn, kesim
  28.7'de bitiyor). Hiza **kayma denetimiyle** doğrulanır: ekstranın bir
  hecesi zaten çekirdekte var, ofset 0 ile ±1 arasında uçurum olmalı
  (cezm 6.6 ↔ 36-39, şedde 7.7 ↔ 31-34, med 14.4 ↔ 32-37; rastgele 40).
  Çekirdek karşılığı olmayan Zamir/Elif-Lâm'da HECE↔SÜRE korelasyonu
  kullanıldı (0.953 ve 0.890). Ekstra çekimi çekirdekten 7-19 dB KISIKTI;
  her aile kendi çekirdeğinin seviyesine getirildi, pay 0.10 sn.
- ⚠️ **ÖTÜMSÜZ ÜNSÜZ HECENİN SONUNDAYSA KESİM ONU YUTAR** (kullanıcı: "ek ik
  ük… tam k diyorken yarıda kesiliyor"). `silencedetect` eşiği -25 dB; ünlü
  -15 dB ama patlamalı ünsüzde (ك ت) önce ağız kapanıyor — GERÇEK sessizlik,
  Kef'te **202 ms** — sonra gelen patlama yalnız **-36 dB**, yani eşiğin
  altında kalıp "sessizlik"e dahil ediliyor ve ATILIYOR. Sızmalılarda (ث ف)
  hışırtı -45..-60 dB'de 0.3-0.4 sn sürüyor, eşiğin altına düşer düşmez
  kesiliyor. ÖLÇÜM (cezm, 84 parça, ortanca 0.558 sn): kesikler **Kef 0.386 ·
  Te 0.393 · Se 0.402 · Fe 0.410** — dördü de ötümsüz.
  ⚠️ **YALNIZ CEZM ETKİLENİR**: hece orada ünsüzle BİTİYOR. hareke/med/
  tenvin/şedde'de aynı harf hecenin BAŞINDA (`ke` `kâ` `ken` `ekke`) —
  ölçüldü, Kef'in süresi o ailelerde ortancayla birebir aynı.
  `tools/ses/kuyruk.py` ile onarıldı (iki aşamalı arama, -63 dB).
  ⚠️ **TEK AŞAMALI ARAMA BÜTÜN SETİ BOZAR**: "N ms sessizlik = bitti" kuralı
  320 ms sabırla 84 parçanın 84'ünü uzatıyordu — nefes sesi kuyruk sanılıyor.
  Yalnız KANITI OLAN dört harf onarıldı, kalanlar körlemesine yazılmadı.
  ⚠️ Doğrulama TAYFLA: kurtarılan kuyrukların ağırlık merkezi 1.6-6.2 kHz
  (ünlüler 0.4-1.3 kHz) ve sıra fonetiğe uyuyor — /k/ art damak en pes,
  /θ/ /t/ diş en tiz. Kazanç EKLENMEZ (tepe değerleri aynı kalmalı).
- ⚠️ **"ley" EKSTRASININ SESİ GEÇİCİ OLARAK BİRLEŞTİRİLDİ** (tek istisna;
  kullanıcı onayı "şimdilik yap ama bir ara hatırlat"). Kullanıcı "liy diyor
  sanki" dedi, ÖLÇÜLDÜ: `cezm-ekstra-03.mp3`in tamamında F1 231-306 Hz, yani
  ünlü hiç açılmıyor — aynı kayıttaki öteki "e"ler 578-708 Hz (men 649 ·
  ye' 708 · lem 582 · yes 578). Hiza sorunu DEĞİL (14 kelimenin 13'ü tutuyor)
  ve kesim sınırının dışında da açık ünlü yok. Şimdilik hocanın KENDİ iki
  kaydından birleştirildi: `/l/` ← "le" (hareke-23-fetha) + `"ey"` ←
  cezm-27-e (`tools/ses/birlestir.py`). F1 tepe 577 Hz.
  ⚠️ Ünlüyü ORTALAMAYLA arama: ilk ölçümüm /l/ /m/ /y/ ile başlayan 5 kelimeyi
  yanlışlıkla "uyuşmuyor" saydı — sonorantın düşük F1'i ünlüyü sulandırıyor.
  Doğru ölçüt parçanın TAMAMINDA F1'in ulaştığı EN YÜKSEK değer.
  Takip: `docs/gelecek-ozellikler.md` (doğru kayıt gelince değiştirilecek).
- ⚠️ **ÂSAR KONUSUNDA SÜRE MED TÜRÜNÜ ELE VERİR** — kartlar oradan
  doğrulandı: bedel 1.2 · tabiî 1.4 · muttasıl 3.1-3.5 · **lâzım 5.3** ·
  lâzım+şedde 4.1 sn. Kesimde 9 parça çıkıyordu; şeddeli `حَآجُّوكَ`
  duraklamadan ikiye bölünüyordu (8. ile 9. arası 0.4 sn, ötekiler 1.2-2.3).
  d=0.8 ile 8'e iniyor. Kullanıcı kaydı dinleyip kelimeleri yazdı, ölçüm
  sırayı doğruladı — kelimeler UYDURULMADI.
- ⚠️ **BÜTÜN ÇEKİRDEK KAYITLAR YENİ ÇEKİM** (kullanıcı kararı, 439 dosya):
  hocanın tek parça kayıtlarından (`kaptankare5/sound` → "Dünya 1. ses kuran")
  `tools/ses/` betikleriyle kesildi. Önce hareke/med/tenvin/cezm/şedde (411),
  sonra basic'in 28 harf adı da eklendi ("kaç aydır kullanılan eski sesleri
  sil"). ⚠️ Harf ADLARI için kesim eşiği **-40 dB** (ötekilerde -25):
  yumuşak başlangıçlı adlarda (-25 dB'de) sözün ilk hecesi kesiliyordu.
  Ayrıca **+3.8 dB kazanç** uygulandı — ham kesim -26.8 dBFS ile bütün
  ailelerin altında kalıyordu. Eşleme tahminle değil
  MFCC parmak iziyle doğrulandı (kayma denetimi: ofset 0 → ortalama sıra
  10.7, ±1 → 30-31). Kazanç: eski şedde kayıtları **11 dB kısıktı**
  (−31.9 dBFS), yeni set −20.9 ve bütün aileler 4.6 dB içinde — oyunlarda
  arka arkaya çalarken ses seviyesi artık zıplamıyor.
- **Daima `playItem(item)` kullan** (item.audio'yu çalar). `playSpeech(text)`
  metni `public/audio/manifest.json`'da arar; bulamazsa ROBOTİK tarayıcı
  TTS'ine düşer. Harf sesi için playSpeech KULLANMA. "Tebrikler!" gibi TTS
  kutlamaları kaldırıldı — `playFeedback(true/false)` (ding/buzz) kullan.
