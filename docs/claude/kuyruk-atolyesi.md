# Yazılış Hafıza dersi — Kuyruk Atölyesi

> Kök `CLAUDE.md`'den taşındı (10 Aralık 2026, metin değiştirilmeden). Kendiliğinden YÜKLENMEZ — kök CLAUDE.md'deki tabloya göre, bu alana dokunmadan önce oku.

### Yazılış Hafıza dersi — Kuyruk Atölyesi (`KuyrukAtolyesi.tsx`)
- ⚠️ **DERS, ÖLÇÜM DEĞİL** (kullanıcı şartı: "bu bölüm başka şeylere etki
  etmesin, harflerin seviye tekrar sistemine etki etmesin"). Atölyede SRS'e,
  karışıklık ısısına, oyun rekoruna, yıldıza, günlük seriye YAZAN TEK ÇAĞRI
  YOK; localStorage'a bile yazmaz, bitirilen harfler yalnız bileşen
  state'inde. Tek istisna sayfadaki `markTopicVisited` (ziyaret kaydı, seviye
  değil). Bekçi: `kuyrukAtolyesi.test.ts` — **yorumları ayıklayıp** tarar
  (ilk sürüm kendi açıklama yorumunu yakalayıp yanlış alarm verdi).
- **Renk harften gelir** (`data/harfRenkleri.ts`, 28 harf): Elif sarı, Be
  pembe (kullanıcı örneği). ⚠️ Renkler YALNIZ bu derste; konu/test/oyunlarda
  harf başına renk vermek karışıklık ölçümünü bozar — çocuk şekli değil RENGİ
  ezberler, renksiz kartta tanıyamaz.
- ⚠️ **SAYFADA YALNIZ KUYRUK SİLME OYUNU** (kullanıcı kararı): nokta yöntemi,
  çizgi karşılaştırması, hareke hafızası, "değişmeyen 6 harf" ve pasif izleme
  animasyonu (`TailErase`) sayfadan çıkarıldı. Topic.tsx'teki
  `/yazilis-hafiza#hareke` bağlantısı da kaldırıldı (çapa artık yok);
  harekelerin hafıza ızgarası zaten konu sayfasında satır içi duruyor.
  `DotCompare`/`StrokeCompare`/`EraseGame` bileşenleri DURUYOR — telafi
  ekranı (`RemedyOverlay`) onları kullanıyor.
- ⚠️ **ÖNCE KUTLAMA, SONRA HARFİN SESİ** (`HARF_SESI_GECIKME` 900 ms;
  kullanıcı: "o harfin de sesi çıksın, tebrikler sesinden sonra"). İkisi aynı
  anda çalarsa çan hocanın sesini örter. Harf değişirse bekleyen ses İPTAL
  edilir, yoksa önceki harfin sesi yeni harfin üstüne çalar.
- ⚠️ **KUYRUK RENGİ HARFİN ZITTIDIR** (`kuyrukRengi`, ton +180°): sabit
  kırmızı vurgu, kendi rengi kırmızıya yakın harflerde (Cim #ef4444,
  Nun #dc2626, Ğayn #fb7185, Ra, Ta) kuyruğu görünmez yapıyordu — çocuk neyi
  sileceğini ayırt edemiyordu. Ölçüm: 28 harfin hepsinde ton farkı 180°.
  Üstüne yüksek alfa (0.78-1.0) + hâle (shadowBlur) → "kuyruklar belirgin".
- ⚠️ **SONRAKİ HARFE GEÇİŞ HEM OTOMATİK HEM DÜĞMELİ.** Düğme SIRADAKİ HARFİN
  GLİFİNİ gösterir — okuma bilmeyen çocuk yazıdan değil şekilden anlar; geri
  sayım halkası da çizilir.
  ⚠️ **GERİ SAYIM SESİN BİTİŞİNDEN BAŞLAR, silme anından DEĞİL** (kullanıcı:
  "ayn derken sonraki harfe geçiyor"). Sabit 2.6 sn'lik geçişte, 900 ms
  kutlama gecikmesi düşünce sese yalnız **1.7 sn** kalıyordu; oysa harf adı
  kayıtları **0.73-2.33 sn** arasında (Ğayn 2.325 · Ayn 1.907 · Sad/Nun/Mim
  1.254 · Be 0.758) — uzun adlar yarıda kesiliyordu. Sabit süreyi en uzuna
  göre büyütmek de yanlış: kısa adlarda çocuk 2 sn boşuna bekler. Çözüm
  `playItem`in sözünü beklemek (`onSesBitti`), sonra `OTOMATIK_GECIS`
  (1200 ms) saymak. Ölçüldü: Ğayn'a 3656 ms, Be'ye 2138 ms ayrılıyor.
  ⚠️ `SES_EMNIYET` (4 sn) şart: dosya hiç yüklenemezse söz geç çözülür ve
  geçiş hiç başlamaz — çocuk ekranda kilitli kalırdı.
- ⚠️ **GÖZLER BAŞA TAKILIR, kuyruğa değil**: kuyruk silinince gözler
  kaybolmamalı — "harf hâlâ orada" mesajının taşıyıcısı onlar.
  ⚠️ `headBox`ın ORTASI YETMEZ: ölçüldü, 15 harfin **3'ünde** göz havada
  kalıyordu (Hı, Dad, Lem) — kutuya harfin NOKTASI da giriyor ve kutu ortası
  mürekkebin dışına düşüyor. Doğrusu başın üst bölgesindeki EN GENİŞ mürekkep
  satırını bulup gözleri onun aralığına koymak.
- ⚠️ **YÜZ İKİ ŞEKİL İÇİN AYRI HESAPLANIR** (`lib/harfYuzu.ts`): silme öncesi
  yalın harf (ج) ile sonrası "başta" hâli (ﺟ) FARKLI çizimler; yüz eskisinin
  yerinde bırakılınca dönüşümden sonra surat havada kalıyordu (kullanıcı:
  "silindikten sonraki suratlar düzgün değil"). Dönüşüm boyunca iki yüz
  arasında geçiş yapılır. Ölçüm: **30/30** (15 harf × önce/sonra).
- ⚠️ **AĞIZ DA MÜREKKEBE OTURTULUR, "gözlerin şu kadar altı" DEĞİL**: sabit
  kaydırma MİM'de (م) ağzı halkanın İÇİNDEKİ boşluğa düşürüyordu. Üstelik göz
  hattı seçilirken ALTINDA AĞZA YER KALMASI şart — Mim'de en geniş satır
  halkanın tam ortası olduğu için altında mürekkep kalmıyordu; adaylar skor
  sırasıyla denenip ağza yer bulunan ilk hat seçiliyor.
- ⚠️ **GÖZ BOYU ŞEKLİN BÜTÜNÜNDEN**: satır genişliğine bağlıyken ince gövdeli
  harflerde (Lem, Be, Nun) göz alt sınıra yapışıp minicik kalıyordu. Artık
  `max(bw,bh)×0.11`; ince harfte göz gövdeden taşar (çizgi film gözü,
  kasıtlı). ⚠️ Üst sınır ORANTILI olmalı: sabit 16 px iken sahne büyütülünce
  gözler olduğu yerde kalıp harfe göre küçüldü.
- ⚠️ **GÖZ AÇIKLIĞI MÜREKKEBE TUTUNANA KADAR DARALTILIR**: sahne büyüyünce
  açıklık da büyüdü ve 30 yüzün 4'ünde gözler satırın mürekkebinden dışarı
  çıktı (Sad/Dad/Ayn'ın "başta" hâlleri geniş ve yassı). Ayraç körlemesine
  değil, iki göz de mürekkebin üstünde kalana kadar küçültülür.
- ⚠️ **SAHNE BÜYÜKLÜĞÜ İLE SİLME ZORLUĞU AYNI SORUNUN İKİ YÜZÜ** (kullanıcı:
  "harfler küçük, bayağı büyüt… bir de çok çabuk siliniyor, en azından iki
  kere silsin"). Sahne küçükken kuyruk da küçük oluyor ve tek yatay hamle
  kuyruğun tamamını süpürüyordu. ÖLÇÜLDÜ (15 harf, kuyruk ortasından tek
  soldan-sağa geçiş): **300×190 · font 116 · fırça 17 → tek geçişte %86**
  (eşik %85, yani BİR hamlede bitiyor). **360×270 · font 186 · fırça 16 →
  %36**, yani ~2.4 hamle. Gerçek etkileşimde de doğrulandı: 1. geçiş
  bitirmiyor, 2. geçiş bitiriyor.
- ⚠️ **HER HARF KENDİ ÖLÇÜSÜNE GÖRE BÜYÜTÜLÜP ORTALANIR** (`harfeGoreGeom`):
  sabit taban çizgisiyle harfler sahnenin ortalama **%55'ini** kullanıyordu
  (Sin %41, Sad %43, Be %44) ve dikey merkezleri **0.32-0.66** arasında
  savruluyordu. Ölçüp ölçeklendikten sonra: **%78 kullanım, merkez tam 0.50**.
  ⚠️ "ÖLÇEKLE, SONRA YENİDEN ÖLÇ" YANLIŞ: büyütülen glif ölçüm sırasında
  kanvasın dışına taşıp KIRPILIYOR ve kırpık kutudan hesaplanan merkez yanlış
  çıkıyor (Fe'nin mürekkebi [0,419] okunuyordu, merkez 0.39). Doğrusu
  ANALİTİK: mürekkep kutusunu TABAN ÇİZGİSİNE göre bir kez ölç, ofsetler
  puntoyla doğrusal ölçeklenir — ikinci ölçüm yok, kırpılma imkânsız.
  ⚠️ Sünger boştayken de sahne içine kelepçelenir.
- Baş SİLİNEMEZ (fırça izi kuyruk maskesiyle kesiştirilir); çocuk başı
  ovalarsa "orası kalacak" uyarısı çıkar.
- ⚠️ **16 KART BİRDEN ÇİZİLMEZ**: eskiden `EraseGame` ızgarası 16 ayrı kanvas
  + 16 maske kuruyordu. Tek sahne + renkli harf seçici.
