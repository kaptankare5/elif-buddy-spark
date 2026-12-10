# Soru sorma yöntemi (sesli / şekil / şimşek / tabela) ve glif ortalama

> Kök `CLAUDE.md`'den taşındı (10 Aralık 2026, metin değiştirilmeden). Kendiliğinden YÜKLENMEZ — kök CLAUDE.md'deki tabloya göre, bu alana dokunmadan önce oku.

### Soru sorma yöntemi (`src/lib/askMode.ts` + `games/_askUI.tsx`)
Ayarlar → "Oyunda soru yöntemi". Varsayılan **klasik**; ESKİ MOD SİLİNMEDİ.
Mod oyuna GİRERKEN dondurulur (ortasında değişirse şıkların anlamı kayar).
- ⚠️ **OKUMA BİLMEYEN ÇOCUK İÇİN İKİ MOD** (kullanıcı tespiti: "çocuklar
  okuma bilmiyor, o yüzden harfi gösterip şıkları yazılı veremiyoruz"):
  **sesli** "Ses Şıkları" — glif asılı, şıklar 🔊; ilk dokunuş DİNLETİR,
  ikincisi seçer (`ask.onayla`, oyunun seçim işleyicisinin ilk satırı).
  Şık en fazla 3 (`SESLI_SIK`): 4 şık ~6 sn dinleme, çocuk ilkini unutuyor.
  **sekil** "Şekil Eşleme" — harfin BAŞKA hâli asılı (`ـبـ`), şıklar harfler.
  ⚠️ Bunu SES SORAMAZ: bir harfin dört hâli aynı mp3'ü çalıyor (`sameSound`
  onları eliyor), yani 2. konudaki 84 şekil oyunlarda hiç ölçülemiyordu.
  ⚠️ Şekil Eşlemede ÇELDİRİCİLER BAŞKA HARF olmalı — aynı harfin başka
  harekesi gelirse sorunun İKİ doğru cevabı olur (ölçüldü: Quiz'de hedef
  3. konudan gelince çeldiriciler hep aynı harfin harekeleriydi).
  Destek bayrakları: `sesliDestek` / `sekilDestek` — aksiyon oyunlarında şık
  engelin kendisi olduğu için ikisi de klasiğe düşer; Kutu Boşalt'ta tahtayı
  oyun kendi kurduğu için (12 kutu) yine klasik. Kart/Parti `getAskMode()`
  yerine `oyunAskModu()` kullanır: `mode !== "klasik"` diye bakan kod yolları
  yeni modları YAZILI sanıp panolara Latin ad basardı.
- `ask.tekrarVar`: glifin ASILI durduğu modlarda tekrar düğmesi ÖLÜDÜR (ses
  çalmak cevabı vermek olur). Oyunlar mod adına değil buna bakar.
- **klasik**: sesi duy → glif seç. (Mevcut/varsayılan.)
- **flash** "Şimşek": glif kısa süre parlar söner → şıklar YAZILI AD.
  ⚠️ **SÜRE AYARLANABİLİR** (`FLASH_PRESETS`, Ayarlar: 0.3/0.5/0.8/1.3 sn,
  varsayılan 0.5). Literatür iki AYRI darboğaz diyor: (1) KODLAMA darboğaz
  DEĞİL — yetişkinde tek glif ~50 ms, çocuk 2-3 kat yavaş → ~150 ms, yani
  0.3 sn fazlasıyla yeter; (2) DİKKAT/BAKIŞ asıl sınır — bakışı kaydırmak
  8 yaşında ~411 ms (yetişkin 270), üstelik 6 yaşındaki çocuk TEK ODAKLI
  dikkat kullanıyor, oynarken başka yeri izleyemiyor. Bu yüzden glif
  **oyun görüntüsünün ORTASINDA** belirir ve öncesinde `FLASH_CUE_MS`
  (320) boyunca küçük bir halka bakışı oraya çeker — kenarda beliren
  0.3 sn'lik bir glif çocuğun gözü varmadan sönüyordu.
  ⚠️ Glifin KENDİSİ saydam değil, ALTLIK saydam — harf tanıma parlaklık
  karşıtlığına bağlı (Legge); saydam harf = düşük karşıtlık. Konum üst
  bölge: üste bindirilmiş sabit sembol dikkati tünelliyor (HUD araştırması).
  Süre darboğaz DEĞİL (Sperling: 50 ms'de 9-12 harf); fazladan süre okumak
  için değil BAKIŞI ÇEVİRMEK için.
- **ustte** "Tabela": glif ekranda/kapıda ASILI → şıklar yazılı ad. Bu modda
  SES ÇALINMAZ (adı söylemek = cevabı vermek); "dinle" düğmesi gizlenir.

- **Yazılı şık çeldiricisi** `pickNameWrongs`: ad hedefe EN BENZEYENDEN
  seçilir ("Sin↔Şin", "Sad↔Dad") — yoksa çocuk kelimeyi OKUMADAN ilk harfe
  bakıp seçer. `adZorlugu(level)` KADEMELİ: L1-2 uzak ad (0.15), L3 orta,
  L4+ en yakın ad. Kullanıcının "bear/giraffe → bear/beal" fikri; ama
  UYDURMA AD YOK — sahte harf adı çocuğa yanlış ad öğretme riski taşır.
- ⚠️ **TABELADA DOĞRU CEVAPTA HARFİN SESİ ÇALAR** (`cevapSesi`): şıklar
  LATİN harfle yazılı; çocuk "Dad" yazısını seçip doğru yapsa bile harfin
  nasıl OKUNDUĞUNU duymuyorsa yarım öğreniyor (kullanıcı şartı).
- ⚠️ **ŞİMŞEK/TABELA PLAKASI**: ince SİYAH çerçeve (`border-foreground/75`,
  kullanıcı isteği — şıkların etrafındaki gibi), altlık saydam/glif opak,
  punto `min(...)` ile ekrana göre sınırlı. Sabit `text-[8rem]` Macera gibi
  dar oyun alanlarında soruyu devasa yapıp oyunu kapatıyordu; küçük alanlı
  oyunlar `useAskLayer({ flashBoy })` ile daha da küçültür (ölçüm: Macera'da
  örtme %50 → %31).
- ⚠️ **MACERA'DA TABELA CEVAPTAN SONRA KALKAR** (`setHedefGlif(null)`):
  sonraki soruya kadar asılı kalması hem ekranı meşgul ediyor hem çözülmüş
  soruyu gösteriyordu (kullanıcı şartı).
- ⚠️ **KUTU BOŞALT'TA HEDEF PANELİ HEP DURUR**: `target` null olduğu anlarda
  (tip tamamlandı → yeni hedef seçiliyor) panel yok olup altındaki kutu
  yukarı zıplıyordu. Panel sabit yükseklikte kalır, içeriği "Aferin!" olur.
- ⚠️ **GLİFİN MÜREKKEBİ ÖLÇÜLEREK ORTALANIR** (`src/lib/glifOlcu.ts`).
  `line-height` SATIR KUTUSUNU büyütür, MÜREKKEBİ ORTALAMAZ: ج ح خ çanağı
  taban çizgisinin çok altına iner, ا neredeyse tamamen üstünde kalır.
  Ölçüm (100px punto, 33 glif): 9 glif plakadan taşıyordu (ج ح خ 22.5px),
  merkeze ortalama sapma 42.7px, ج tam 73.5px aşağıdaydı. Canvas
  `actualBoundingBox` ile mürekkep kutusu ölçülüp `translateY(...em)`
  uygulanınca taşma 0, sapma 5px (o 5px KASITLI — kullanıcı "tam ortadan
  çok az üstte olsun" dedi, `YUKARI_PAY`). Kaydırma `em` cinsinden döner,
  punto değişse de çalışır; font yüklenince önbellek bir kez atılır (yedek
  fontla ölçüm yanlış çıkar).
- ⚠️ **KELEPÇE GERÇEK ÖLÇÜMÜ KESİYORDU** (`glifOlcu.ts`): "ölçüm saçmalarsa"
  diye konan ±0.5 em sınırı, ÖLÇÜLDÜ (Amiri Quran, 28 harf + 8 harekeli dizi)
  **36 glifin 14'ünü** kırpıyordu — hem de tam şikâyet edilenleri: ج ح خ
  (0.285 em kayıp) · م (0.235) · ي (0.165) · ع (0.145) · ر (0.120). Gereken
  kaydırma aralığı −0.815 .. −0.177 em; sınır ölçüme dayanarak **1.0 em**
  yapıldı → 0/36. (Araç: `tools/perf/glifKart.mjs --kelepce`.)
- ⚠️ **FONT GELİNCE YENİDEN ÇİZ**: ölçüm fontun yüklü olmasını ister;
  `glifOlcu` font hazır olunca önbelleği atıyordu AMA kimse yeniden
  çizmiyordu, yani font yüklenmeden çizilen bileşen YEDEK FONTLA hesaplanmış
  kaydırmayı ömür boyu taşıyordu (ölçüldü: ح'ye −0.29 em uygulanmış, doğrusu
  −0.785 em). Artık `document.fonts.ready` bir sürüm sayacını artırıyor,
  `EmojiView` `useSyncExternalStore` ile abone.
- ⚠️ **DENETİM KARTI DA ORTAK BİLEŞENİ KULLANIR** (`AuditCard.tsx`): bu kart
  `EmojiView`'e geçirilmemişti, kullanıcı ekran görüntüsüyle bildirdi.
  ÖLÇÜLDÜ (412px ekran, 104px kutu): ح kutunun **27 px altına** taşıyor,
  mürekkep merkezi kutu merkezinin **51.5 px altında** (ر 6.5/40.3) — kutunun
  üst yarısı boş, harf dibe yapışık ve şıkkın üstüne biniyor. Düzeltmeden
  sonra taşma yok, sapma −4.6 px (kasıtlı `YUKARI_PAY`).
  ⚠️ Aynı karttaki ÜÇ ŞIK DA "Bu" yazıyordu: ekranda üç aynı cevap gibi
  duruyordu ve okuma bilmeyen çocuk hangi düğmenin hangi sesi seçtiğini
  çıkaramıyordu. Artık seçme düğmesi ŞIKKIN NUMARASINI taşır (👆 1/2/3),
  solundaki 🔊 ile bağı kurar. Simge ✓ OLAMAZ — kart doğru cevabı zaten
  "✓ Doğru" ile gösteriyor, üç şıkta ✓ görünce hepsi doğruymuş gibi durur.
  Bekçi: `glifOrtalama.test.ts` (üç kural da kilitli).
- ⚠️ **MÜREKKEP ORTALAMASI ARTIK `EmojiView`'İN İÇİNDE.** `glifOlcu.ts` vardı
  ama ortak bileşen kullanmıyordu; her oyun tek tek uygulamak zorundaydı ve
  çoğu unutulmuştu. Kullanıcı iki kez aynı hatayı bildirdi ("uzay oyununda
  ayın, ha gibi harflerin alt kısımları beyaz yuvarlağın dışına çıkıyor").
  ⚠️ ÖLÇÜM `tools/perf/glifKutu.mjs` — gerçek Amiri Quran gömülü, EKRAN
  GÖRÜNTÜSÜNDEN piksel sayımı: 56px dairede 34px puntoda 37 glifin **19'u**
  diskin dışına taşıyordu (en derin 9.6 px). Ortalama → 7, punto 30 → **2**
  (yalnız ötre işareti 3 px değiyor). Uzay Savaşı puntosu 34 → 30.
  ⚠️ **ÖLÇÜT DAİRE, KUTU DEĞİL**: ilk ölçümüm mürekkebi kutunun sınırlarıyla
  kıyaslayıp "taşma yok" demişti — daire alta doğru daralıyor, geniş bir
  çanak kutunun içinde ama diskin DIŞINDA kalabiliyor. Sayı ile görüntü
  çelişince görüntü haklı; araç piksel saymaya çevrildi.
  ⚠️ **DAİRE İÇİNDEKİ GLİF 12px SALINAMAZ**: `animate-float` 56px dairede
  yarıçapın %21'i kadar oynuyor ve glifleri uçta dışarı çıkarıyordu.
  Kutu içindeki glifler `animate-float-az` (4px) kullanır.
  Bekçi: `glifOrtalama.test.ts`.
- ⚠️ **TABELA GLİFİ KIRPILMAMALI.** `leading-[1.35]` + dar `py` ile 33
  glifin 11'i kutunun dışına taşıyordu (ölçüldü): ج ح خ tabanın 12px altına,
  kesreli بِ 9px. Arapça glif taban çizgisinin altına (nokta/kesre) ve
  üstüne (hareke) taşar. Doğrusu `lineHeight: 1.7` + `py-2` → taşma 0.
- **Hangi oyunda ne çalışıyor**: Yarışı, Partisi, Hızlı Quiz, Balon, Uzay
  Savaşı, Uçan Kuş, Kutu Boşalt, Elifbâ Macerası, Yılan.
  Partisi'nde şimşek de 3 şık (şerit kapatmak parkurda engel gibi görünüyor).
  ⚠️ **Kutu Boşalt TERS kurulur**: üstte GLİF asılı, KUTULARDA yazılı ad
  (klasikte tam tersi). ⚠️ **Uçan Kuş'ta harf ÇARPIŞMA ALANI'dır**: yazılı
  kutu genişleyince çarpışma testi de yatayda esner (`HIT_X_ESNEK`), yoksa
  çocuk yazının tam ortasına nişan almak zorunda kalır.
  ⚠️ **Macera ve Koşusu'nda `🎯 Hangisi: {question}` şeridi harfin TÜRKÇE
  ADINI yazar** — yazılı modda bu cevabın ta kendisidir; Macera'da gizlendi.
  ⚠️ **DOĞRU CEVABIN SESİ BİTMEDEN YENİ SORU GELMEZ**: `cevapSesi` artık
  ses bitince çözülen bir söz döndürür, oyunlar onu `await` eder. Önce
  "çal ve unut"tu; oyun kendi zamanlayıcısıyla geçtiği için kayıt yarıda
  kalıyordu (kullanıcı: "ses devam ederken yeni soru gözüküyor").
  ⚠️ **ŞİMŞEK PLAKASININ YERİ OYUNA GÖRE** (`flashYer`): varsayılan `top-20%`
  Yılan'da doğrudan yılanın üstüne düşüyordu. Oyun alanı ekranın üst
  yarısındaysa plaka başlık hizasına çekilir (ölçüm: ızgarayı örtme %0).
  ⚠️ **UZAY SAVAŞI'NDA KUTU PİKSEL, ÇARPIŞMA YÜZDE** — ikisi ÖLÇÜLEREK
  bağlanır (`alanOlcu` + ResizeObserver). Kap 5:6 olduğu için yatay %1 ile
  dikey %1 aynı piksel değil; sabit katsayıyla dönüştürmek tutmuyordu.
  Ölçüm (412px ekran, kap 380×456): yazılı kutunun görsel yarı-eni %14.74,
  çarpışma yarı-eni %12.00 — iki yanda %2.74'lük şerit GÖRÜNÜYOR ama
  VURULMUYORDU. Yeni kutu/boyut eklerken px→% çevrimini ölçümden al.
  ⚠️ **Koşusu'nda tabela YOLUN ÜSTÜNDE, oyun alanının DIŞINDA** (kullanıcı
  şartı "yolu kapatmasın, görsün"); kapı panolarında yazılı ad, `boardTexture`
  yazılı/glif için AYRI önbelleklenir (aynı metin iki farklı fontla çizilir).
  ⚠️ **AYNI YAZILI AD İKİ ŞIKTA OLAMAZ — tahtayı KENDİ kuran her oyunda.**
  `pickNameWrongs` bunu içeride eliyor ama `pickWrongs`/`pickCluster`
  kullanan oyunlar `ask.ayriAdlar` ile ayrıca elemeli: Uçan Kuş, Kutu
  Boşalt, Koşusu, **Yılan** (yazılı moda sonradan açıldığında atlanmıştı).
  `celdiriciler`in YEDEK yolu da ad-tekil olmalı — aday yetmiyorsa
  ŞIK AZ OLSUN, bozuk soru sorma.
  ⚠️ **YILAN'DA PUNTO ÖLÇÜLEN HÜCREYE BAĞLI**: sabit `text-base` (16px) idi
  ama tahta ekrana göre esniyor — 14 sütunlu tahta telefonda ~376px, hücre
  ~27px, yani glif hücrenin ancak %60'ı kadardı ("harfler çok küçük").
  Punto YÜZDEYLE verilemez (`font-size: %` ana öğenin PUNTOSUNA göre çalışır),
  o yüzden hücre ResizeObserver ile ÖLÇÜLÜP piksel olarak bağlanıyor.
  Yem ve sınav şıkları hücreden **1.5× büyük** çizilir — çarpışma yine tek
  hücre; taşma güvenli çünkü şıklar birbirinden en az 4 kare uzağa yerleşiyor.
  ⚠️ **Yılan'da ad tek ızgara karesine sığmaz**: yazılı şık, anchor
  karesinden başlayan `AD_GENISLIK` (5) karelik bir ŞERİTtir; yılan şeridin
  herhangi bir karesinden yiyebilir ve anchor sağ kenara sıkışmaz.
  Koşusu'nda yazılı şık YOK (`useAskLayer({ yaziliDestek: false })` klasiğe
  düşürür) — kapı panoları R3F bileşeni, ayrı bir geçiş ister.
  Uygulanamaz → Hafıza/Eşleştirme/Üçlü/Yapboz (soru zaten görsel,
  "hedef + şık" yapısı yok).
- ⚠️ **AYNI YAZILI AD İKİ ŞIKTA OLAMAZ** (`sameName`, `sameSound`un yazılı
  karşılığı): havuzdaki 443 addan 113'ü çakışıyor — ثَ ile سَ ikisi de "se",
  ذِ ile زِ ikisi de "zi". İkisi birden ekrana gelirse sorunun İKİ doğru
  cevabı olur ve doğru okuyan çocuk yanlış sayılır. `pickNameWrongs` bunu
  zaten eliyor; tahtayı KENDİ kuran oyunlar (Uçan Kuş, Kutu Boşalt)
  `ask.ayriAdlar` ile ayrıca elemek zorunda.
- ⚠️ **KÖR CEVAP SAYILMAZ** (`korCevapMi`, askMode.ts): şimşekte glif
  belirmeden ya da `MIN_ALGI_MS` (150) geçmeden gelen dokunuş harfe
  BAKILMADAN verilmiştir; SRS'e yazılmaz. "Göremedim" ile "bilmiyorum"
  aynı şey değil — kör basışı yanlış saymak harfi −2 seviye düşürüp ölçümü
  bozuyordu. Kural muhafazakâr: glif hiç işaretlenmemişse (klasik/tabela,
  3B kapı oyunları) ASLA devreye girmez.
- **ŞİMŞEK EŞİĞİ KALİBRASYONU** (`components/FlashKalibre.tsx`, Ayarlar →
  şimşek bloğu): 3 süre × 4 soru, karışık sırayla; eşiği (%75) geçen EN KISA
  süreyi önerir. ⚠️ Sorular yalnız çocuğun ZATEN BİLDİĞİ harflerden (L3+)
  seçilir — bilinmeyen harfle ölçüm "kısa sürede bilemedi" der, oysa uzun
  sürede de bilemezdi. SRS'e HİÇBİR ŞEY YAZMAZ.
- **OKUMA ONAYI**: yazılı mod ilk kez seçilirken veliye bir kez sorulur.
  Çocuk Latin harfi okuyamıyorsa mod ölçüm bile yapamaz (her soru rastgele
  işaretlenir, SRS bunu "bilmiyor" sanar).
