# Oyunlar — ortak kurallar ve dizin

> Bu klasörde dosya okununca Claude Code bu dosyayı kendiliğinden yükler (10 Aralık 2026'da kök `CLAUDE.md`'den
> ayrıldı). Burada YALNIZ her oyunda geçerli kurallar var; oyuna özgü ayrıntı aşağıdaki dosyalarda.

## Hangi oyuna dokunuyorsan önce onu oku

| Oyun | Dosya | Notlar |
|---|---|---|
| Harf Çiftliği | `CiftlikGame.tsx`, `_ciftlik*` | `docs/claude/oyunlar/ciftlik.md` |
| Elif Ba Macerası | `PlatformGame.tsx` | `docs/claude/oyunlar/macera.md` |
| ElifBa Koşusu | `SubwayGame.tsx` | `docs/claude/oyunlar/kosu.md` |
| Elifbâ Partisi | `PartyGame.tsx` | `docs/claude/oyunlar/parti.md` + `kapi-oyunlari.md` |
| Elifbâ Yarışı | `KartGame.tsx` | `docs/claude/oyunlar/yaris.md` + `kapi-oyunlari.md` |
| Hafıza Kartları | `MemoryGame.tsx` | `docs/claude/oyunlar/hafiza.md` |
| Uzay Savaşı, Yılan, Kutu Boşalt, Uçan Kuş, Balon, Quiz | — | ayrı dosyası yok; notları `docs/claude/soru-yontemi.md`'de |

Soru/şık/tabela/şimşek kuran her oyunda `docs/claude/soru-yontemi.md`; ses efekti, titreşim, sarsıntı, kamera ya da
dokunma ekliyorsan `docs/claude/oyun-hissi.md`; SRS'e yazan her şeyde `docs/claude/ogrenme-sistemi.md`.

## Genel
- ⚠️ **OYUN SİLİNİRSE ALTI YER GÜNCELLENİR** (İki Yol Koşusu böyle kaldırıldı,
  kullanıcı isteği): dosyanın kendisi · `Game.tsx` (lazy import + `GAMES`
  dizisi + `case`) · `Games.tsx` (liste) · `SUPER_MODE_GAMES` (gameMode.ts) ·
  `tools/perf/*.mjs` içindeki oyun listeleri · kapsam testlerindeki oyun
  SAYISI (`zorlukKapsam` tam sayı bekliyor). ⚠️ **ÇOCUĞUN CİHAZINDAKİ REKOR
  KENDİLİĞİNDEN SİLİNMEZ**: kayıtlar tek sözlükte oyun id'siyle duruyor ve
  kimse okumadığı için sonsuza kadar orada kalıyordu — `oyunSonucu.ts`
  içindeki `KALDIRILAN` kümesi okuma sırasında bir kez ayıklıyor.
- 14 oyun `src/pages/games/`; kayıt: Game.tsx (route) + Games.tsx (liste,
  Kolay/Zor gruplu) + `SUPER_MODE_GAMES` (gameMode.ts) + Settings metni.

- Arapça glif + `leading-none` = taşma; `leading-[1.5+]` kullan ve cn()
  içinde leading'i text-* SONRASINA koy (tailwind-merge yutar).
- Grid'ler `dir="rtl"` (Arapça sağdan sola).




### ⚠️ DİNÎ HASSASİYET — İngilizce uygulamadan (Endless Mum) oyun taşırken
Kullanıcı şartı (8 Aralık 2026): İngilizce uygulamanın oyunları Elif Ba'ya her taşındığında bu bölüm baştan
sona uygulanır. Tam denetim raporu, oyun oyun bulgular ve açık işler: `docs/dini-hassasiyet-denetimi-2026-12-08.md`.
Neden: orada soru kartı İNGİLİZCE RESİMDİ, burada KUR'AN HARFİ oluyor (`kartResmi(item.emoji)` Elifbâ'da
glifi çizer). Resme yapılabilen her şey (kırmak, ezmek, yemek, kafasına basmak) harfe yapılamaz.
- **Kontrol listesi** (her yeni/taşınan oyunda):
  1. Harf/hece/ayet ayak altında, yerde, zeminde yazılı durmaz; üstüne basılmaz, zıplanmaz.
  2. Harf kırılmaz, vurulmaz, ateş edilmez, patlatılmaz, yenmez, fırlatılmaz, araçla ezilmez.
  3. Cevap harfe DOKUNARAK ya da ekrandaki şık panelinden verilir. Harfi TAŞIYAN nesneye zarar vermek
     (kartın yapıştığı taşı kırmak, yaratığın kafasına zıplamak, harfin altındaki diske basmak) cevap olmaz.
  4. Domuz (hayvan ya da et), alkol, kumar/şans çarkı, büyü/sihir/dilek/tılsım, haç/Noel/Cadılar Bayramı,
     put yok. Köpek EVCİL ve EV İÇİNDE olmaz (çoban/bekçi köpeği dışarıda kalabilir — öneri, karar bekliyor).
  5. Müzik ve çalgı sesi (piyano dekoru dahil) varsayılan KAPALI; efekt sesi melodi çalmaz.
  6. Dövüş/öldürme yok; "düşman" ışıkla aydınlanıp beyaz güvercine döner (Macera kuralı).
  7. Cami ve dinî mekânlar oyun mekaniğinin nesnesi olmaz (çarpılmaz, yıkılmaz, üstüne çıkılmaz).
- **Yöntem — harfi koru, eğlenceli fiili NÖTR nesneye taşı**: kazma yine taş kırar, ama harf havada
  durur ve çocuk ona dokunur (köstebek sorusu bunun örneği). Patlama → toplanıp rafa uçma; yemek → vagona
  binme (kervan); ateş → yalnız meteorlara, harf yakalanır. Oyunu silmek son çaredir.
- **Taşırken tarama**: soru kartının NEREYE konduğunu ve cevabın hangi FİİLLE verildiğini kodda izle
  (metin dosyalarındaki ipucu cümleleri en hızlı yol: "kır", "kafasına zıpla", "patlat"). Sonra geniş grep:
  `pig|domuz|dog|köpek|wine|şarap|magic|sihir|büyü|dilek|wish|witch|cadı|skull|ghost|church|cross|
  music|müzik|piyano|dans|hamam|kill|sword|silah|patla|explode|shoot|stomp|🎃|🍹|🐷|🐕`.
  Kod okumakla yetinme: kartın hangi yüze geldiği gibi şeyler OYNAYARAK doğrulanır.
- **Derlenmiş oyun DOĞRUDAN KOPYALANMAZ** (Survival Academy `public/games/` altına derlenmiş paket olarak
  kopyalandı; içinde domuz, kılıç, TNT ve kazmayla kırılan harf plakası kaldı). Düzeltme KAYNAKTA yapılır
  (`C:\Users\G911\Claude Projeleri\Survival Academy\repo`), Elif Ba'ya özel ayarla yeniden derlenir.
  İngilizce uygulamanın kaynağı `Claude Projeleri\Survival Academy\ingilizce` — orası YALNIZ OKUNUR.
- **Şimdiye kadar yapılmış uyarlamalar (örnek olarak kullan)**: Harf Çiftliği'nde hamam kapalı
  (`HAMAM_ACIK = false`), taşçık/gölgecik güvercine döner, "sihirli kova" → "büyük kova", dilek dili yok,
  madende köstebek sorusu, çiftlik müziği varsayılan kapalı (bd71db6, 5dbf842). Macera'da canavar güvercine
  döner, Nur ışığı silah değil, bölüm sonu cami. `gameMusic.ts` varsayılan kapalı. Bahçe'de ödül cami.
  **Ray Koşusu** (`/oyunlar/raylar`, `SwordRails.tsx`; paket ayrı yerel depoda `kosu-oyunu`, `npm run build:gomulu`, buraya
  `public/games/sword-rails/` olarak kopyalanır; düzeltme KAYNAKTA): paket hep `?hassas=1` ile açılır: doğru cevapta harf panosu
  patlamaz/dağılmaz, konfeti yok (yeşil çerçeveyle parlayıp solar), yanlış seçilen karartılmaz, efektler melodisiz (tek perde), kalkan
  simgesinde artı biçimli süs yok. Panolar yolun ÜSTÜNDE asılı, yaklaşınca saydamlaşır (oyuncu altından/içinden geçer; Koşusu gibi).
  Şık resmi Elif Ba'nın `kartResmi` glifi. Denetim ve ölçümler: S18 raporu (`reports/kosu-oyunu-konsept/adim18/` görüntüleri).
- 🧕 **KADIN KARAKTERLER BAŞÖRTÜLÜ** (kullanıcı, 8 Aralık 2026). Harf Çiftliği köylüleri: `Kisi.basortu` (renk)
  verilen kişide saç HİÇ çizilmez (3B model `kisiKur` + yüz dokusu `kisiYuzDokusu`), örtü başı, enseyi, yüzün
  yanlarını ve çene altını sarar, omza iner; şapka örtünün üstüne oturur; fular çizilmez. Beş kadın: Zehra yeşil,
  Zeynep (Tohumcu) pembe, Gülsüm Nine gül, Ayla mavi, Bilge bej. Simgeler: 👵 → 🧕, 👩‍🍳 → 🍲. Öteki oyunlarda kadın karakter
  YOK (tarandı). Yeni kadın karakter ya da emoji eklenirken aynı kural; bekçi `basortu.test.ts` başı açık kadın
  emojisini (👵 👩 💃 👸 👰) bütün kaynakta yasaklar.
  ⚠️ **TESETTÜR** (kullanıcı: "el, ayak ve yüz harici açık olmaz, pantolon da sıkıntı, vücut hatları belli olmaz"):
  başörtülü kişide kollar bileğe kadar, bacak ten DEĞİL etek renginde ve ince, `uzunEtekEkle` bol A kesim etek bileğe iner.
- 🧒 **OYUNCU KARAKTERİ = MİM (erkek) ya da BAŞÖRTÜLÜ ELİF (kız)** (`lib/karakter.ts`, kullanıcı 8 Aralık 2026). Uygulamaya
  İLK GİRİŞTE ana sayfada sorulur (`KarakterSecimPenceresi`, kapatma düğmesi yok — tek dokunuşla seçilir), Ayarlar →
  "Karakterin" satırından değişir; Harf Çiftliği (görevlerdeki 🧒 düğmesi de var, oyuna doğrudan gelinmişse orada sorulur)
  ve ElifBa Koşusu bu TEK seçimi okur. Anahtar `elifba-karakter-v1` (öğrenciye özel), kimlikler `mim`/`kiz`. YALNIZ
  görünüm, kayda dokunmaz. Tohumcu köylünün adı bu yüzden Elif → Zeynep oldu (oyunda iki Elif olmasın).
  Seçim resimleri `public/karakter/*.png`, çiftlik modelinden `node tools/karakterResim.mjs public/karakter` ile üretilir.
  ⚠️ **KOŞUDA ETEK**: kullanıcı "kadın etekli, koşarken göze hoş gözükmeyebilir" diye çekindi. Çözüm aşağı genişleyen ÇAN
  etek (açık uçlu silindir 0.31→0.5) + bacak salınımı `ETEK_SALINIM` (0.45) ile küçültülür: ayak eteği delmez, yalnız
  ayakkabı uçları görünür; zıplarken etek havalanmaz (gövdeye bağlı). Başörtüsü yüzü açık bırakan küre + omza inen örtü.
  Bekçi `karakter.test.ts`.
- **Kullanıcı kararları (8 Aralık 2026)**: Macera'nın sonundaki cami hedef olarak KALIR. Kuyruk Atölyesi'ndeki harf
  yüzleri KALIR. Survival Academy'ye DOKUNMA — kullanıcı kaynağında domuzu kaldırmış, Elif Ba kopyasını kendisi ayarlayacak.
- **Ters yön de geçerli**: Elif Ba'dan İngilizce uygulamaya bir şey götürülürken DİNÎ öğe çıkarılır
  (cami → saat kulesi/kale, şadırvan → düz fıskiye). Bahçe böyle istendi (8 Aralık 2026).


### Kalıcılık katmanı (`oyunSonucu.ts` · `siparis.ts` · `gorevler.ts` · `bolumYildiz.ts`)
Ölçüldü (`tools/perf/yogunluk.mjs`): 15 oyunun 12'si oturumlar arasında HİÇBİR
ŞEY kaydetmiyordu; öğrenme yoğunluğu 154 ↔ 1 soru/dk arasında değişiyordu.
- ⚠️ **REKOR KENDİ REKORUDUR** — başka çocukla sıralama YOK. 5-8 yaşta
  karşılaştırma yetkinlik hissini zedeliyor. `oyunBitti()` her oyun bitiminde
  tek satırla çağrılır, **günlük seriyi de besler**: seri yalnız SRS cevabıyla
  ilerliyordu, normal modda oyun oynayan çocuğun serisi hiç ilerlemiyordu.
- ⚠️ **SKORUN YÖNÜ SAKLANIR** (`yuksek`/`dusuk`): kimi oyunda AZ iyi (hamle,
  süre), ötekilerde ÇOK iyi (puan). Tek alan ikisini tutamaz — "en iyi 40
  hamle" çıkar.
- ⚠️ **BÜTÜN OYUNLAR KAYIT YAZAR — bekçisi `kalicilik.test.ts`.** Paket ilk
  yazıldığında üçü dışarıda kalmıştı: Kutu Boşalt'ta `useOyunSonu` İMPORT
  EDİLMİŞ ama hiç ÇAĞRILMAMIŞTI (ölü import; eslint bunu yakalamıyor), Üçlü
  Eşle ve Yapboz'da hiç yoktu. Zararı yalnız "rekor yok" değil: **günlük seri
  de beslenmiyor**. Test import değil ÇAĞRI arar.
- ⚠️ **SERİ İKİ YERDEN BESLENİR**: `oyunBitti()` ve `setYildiz()`. Macera ile
  Parti rekor yazmaz, yalnız yıldız yazar; seri yalnız `oyunBitti`ye bağlıyken
  bütün gün Macera oynayan çocuğun serisi HİÇ ilerlemiyordu (normal modda oyun
  cevabı SRS'e de yazılmaz). `setYildiz` seriyi ERKEN DÖNÜŞTEN ÖNCE besler —
  bölümü daha kötü bitirmek de "bugün oynadım"dır.
- ⚠️ **BİTİŞİ OLMAYAN OYUNDA KANCA İŞLEMEZ**: `useOyunSonu` bir `bitti`
  bayrağının kenarını bekler. Kutu Boşalt'ta (tahta boşalınca yenisi kurulur)
  kayıt ELDEN `oyunBitti()` ile yazılır.
- ⚠️ **REKORUN ÖLÇEĞİ DEĞİŞİRSE ESKİ KAYIT ATILIR** (`yon`+`birim` uyuşmazlığı,
  `oyunBitti`). Hafıza'nın rekoru "en az hamle"den "en çok tahta"ya geçti;
  eski kayıt aynı anahtarda kalsaydı 6 HAMLElik rekor yeni ölçekte "6 tahta"
  diye okunup çocuktan 7 tahta bitirmesini isteyecekti. Ölçek değişince kayıt
  ilk oyun gibi baştan başlar (oynama sayacı korunur).
- ⚠️ **HAFIZA'NIN REKORU HAMLE DEĞİL TAHTA SAYISIDIR**: `sonrakiTur` her turda
  tahtayı bir çift büyütüyor (4 → 10) ve daha çok çift zorunlu olarak daha çok
  hamle demek. Hamle rekoru olsaydı 1. turun rekoru (4 çift) ASLA kırılamazdı;
  çocuk 9 çiftlik tahtayı kusursuz bitirse bile "rekorun 6" yazacaktı — en iyi
  oynadığı turda başarısız hissedecekti. Tek tahtanın KALİTESİ ⭐ ile gösterilir,
  o rekorun işi değil.
- ⚠️ İlk oyunda "rekor kırdın" YAZILMAZ; kıyaslanacak şey yokken bunu demek
  sonraki gerçek rekoru değersizleştirir.
- ⚠️ **SİPARİŞ KAPI DEĞİL BONUS** (`siparis.ts`, Üçlü Eşleştir + Üçlü Eşle).
  O iki oyun eşleşmeyi `item.id` eşitliğiyle buluyordu: tek harf bilmeyen çocuk
  ikisini de kusursuz oynayabiliyordu (çikolata kaplı brokoli). Sipariş ŞART
  olsaydı iğne aramaya dönerdi (kullanıcı sorusu: "tek tane varsa 2 saat arar
  mı"). Bu yüzden: her eşleşme yine sayılır · sipariş edilen harfin doğma
  ağırlığı ×2.5 (match-3 türünün kendi çözümü) · `SIPARIS_SABIR` (8) EŞLEŞMEDE
  tutmazsa KENDİLİĞİNDEN başka harfe döner · hedef küçük (2 tane).
  ⚠️ Sabrın birimi **eşleşme**, hamle DEĞİL (`Siparis.eslesme`): `siparisIsle`
  yalnız eşleşmede çağrılıyor. 12'yken 25 hamlelik oyunda sipariş neredeyse
  hiç dönmüyordu — adı vardı, işlevi yoktu.
  Ağırlık daha yükseğe çekilmez: tahtayı tek harfle doldurmak üçlüleri
  kendiliğinden oluşturur, düşünmek kalmaz.
- ⚠️ **SAYAÇLAR HATAYLA SIFIRLANMAZ** (kullanıcı itirazı): Kutu Boşalt'ın
  sayacı "hatasız zincir" diye adlandırılmıştı. Burası ÖĞRENME uygulaması —
  yanlış cevap ölçüm verisidir (SRS seviyeyi, karışıklık ısısını ondan
  besliyor); hatayı görünür biçimde cezalandıran sayaç çocuğu emin olmadığında
  denemekten caydırır ve yıldız kuralıyla da çelişir ("kazanılanı kaybetme
  korkusu tekrar oynamayı engelliyor"). Sayaç artık boşaltılan kutu sayısı,
  yalnız İLERİ gider. (Not: `tahtaHatasizRef` hiçbir yerde `false`
  yapılmıyordu — etiket yanlıştı, davranış zaten kümülatifti.)
- ⚠️ **GÖREVLER KAÇIRMA CEZASIZ** (`gorevler.ts`, Koşusu): gün değişince
  yenilenir, "kaybettin" hissi verilmez. Mesafe görevi oyun BİTİNCE işlenir —
  `gorevIlerlet` localStorage'a yazıyor, saniyede 60 kez yazmak telefonu kilitler.
- ⚠️ **YILDIZ PERFORMANSA BAKAR** (`bolumYildiz.ts`, Macera/Parti/Yarışı):
  yoksa yine tek bit olur. Bölüm AÇILMASI dereceye bağlı DEĞİL (kullanıcı
  şartı: sonuncu da olsa devam edebilmeli). Yıldız geriye gitmez — kazanılanı
  kaybetme korkusu tekrar oynamayı engelliyor.
- ⚠️ **REKOR RENDER SIRASINDA OKUNMAZ**: `getOyunKaydi()` düz localStorage
  okuması yapar; Yarışı'nın pist listesi her render'da 3 pist × 2 kez okuyup
  JSON ayrıştırıyordu ve yeni rekor kartlara yansımıyordu. Bileşenlerde
  `useOyunKayitlari()` kancası kullan (olay dinler).
- ⚠️ **UZAY SAVAŞI'NDA HEDEF EKRANDA OLMAK ZORUNDA**: ekranda hedef yokken bile
  doğru harf yalnız %55 olasılıkla gönderiliyordu; çocuk "şın'ı vur" duyup şın'ı
  hiç göremeden bekliyordu (ölçüm: ilk soru 22.9 sn).


### Zorluk ve klavye (`src/lib/zorluk.ts` + `src/lib/klavye.ts`)
- ⚠️ **OYUNLAR SABİT HIZDA GİTMEZ** (kullanıcı tespiti: "hep aynı hızda
  geliyorlar, tek düze"). `rampa(dogruSayisi)` başlangıç hızından tavana
  **KAREKÖK** eğrisiyle çıkar — doğrusal rampa ilk 5 soruda hiç fark
  ettirmeyip sonra duvara çarpıyordu; karekök erken hissettirir, geç
  boğar. Ölçüt SKOR DEĞİL **doğru sayısı** (skor seri bonusu/2X ile şişer;
  Koşusu'nda bu yüzden `SPEED_FULL` doğruya bağlanmıştı).
- **Üç kademe** `ZORLUKLAR` (kolay/orta/zor): `baslangic`, `tavan`,
  `tavanDogru` (tavana kaç doğruda varılır), `can`, `sik`, `sure`, `tahta`.
  **Varsayılan KOLAY** (kullanıcı şartı — çocuklar hep kolayla başlasın).
- ⚠️ **ZORLUK HER OYUNDA AYNI ŞEY DEĞİL — ÜÇ EKSEN.** 14 oyunun hepsi bağlı
  (bekçi: `zorlukKapsam.test.ts`; bir dönem yalnız 6'sı bağlıydı ve Ayarlar'daki
  düğme çalışıyormuş gibi duruyordu).
  · **HIZ** (Koşusu, Macera, Parti, Yarışı, Balon, Kuş, Yılan, Uzay):
    hız bandı + `can`. Koşusu'nda **Orta kademe eski ayarı BİREBİR korur**
    (13.0 → 24.0, 40 doğruda; 10 doğruda 14.8) — zorluk yalnız bandın uçlarını
    kaydırır, kullanıcının onayladığı t² eğrisine DOKUNMAZ.
  · **SÜRE** (`sureIcin`, Hızlı Quiz): Kolay 90 sn · Orta 60 · Zor 45. Kolayda
    süre UZAR — hız çarpanının TERSİ yönde, ikisini aynı alandan türetme.
  · **TAHTA** (`tahtaBoyu`; Hafıza, Üçlü Eşleştir, Üçlü Eşle, Kutu Boşalt,
    Yapboz): zorluk hız değil HAFIZA YÜKÜ. Hafıza 4/6/8 çift, Üçlü Eşleştir
    3/4/5 çeşit, Kutu Boşalt 3/4/5 tip. Yapbozda **yaş TABAN, zorluk ±1
    basamak** (yaşı silip yalnız zorluğa bakmak 4 yaşındakini 16 parçaya atıyordu).
  ⚠️ **ALT SINIR ŞART**: 2 çeşitli eşleştirme tahtası kendi kendini patlatır.
  ⚠️ **HAFIZA'DA YUVARLAMA AŞAĞI**: en yakına yuvarlayınca Kolay ile Orta AYNI
  tahtayı alıyordu (6·6·8) ve zorluk hiçbir şey değiştirmiyordu. Çift sayı da
  şart — 3 sütunlu ızgarada 10 kart son satırda tek kart bırakıyor.
- ⚠️ `sikSayisiIcin(seviye, tavan)` şık sayısını **yalnız L1-L2'de** düşürür:
  yeni harfte az şık yardımdır, bilinen harfte ölçümü sulandırmak olur
  (yukarıdaki `sansPayi` bunu zaten cezalandırıyor, ikisi birlikte çalışır).
- **PC'de oynanır** (`klavye.ts`): WASD **ve** yön tuşları birlikte (basit
  oyunlarda ikisi de), boşluk = zıpla/ateş, şıklar için **1-9**
  (`useSecenekTuslari`, Digit + Numpad). Tuş kodu `e.code` ile okunur —
  `e.key` Türkçe klavyede farklı harf verir. `pcMi()` =
  `matchMedia("(pointer: fine)")`; ipucu metni `ipucu(dokunmatik, klavye)`
  ile cihaza göre yazılır (telefonda "SPACE" yazmak kafa karıştırıyor).


### Sayfa kaydırma kilidi (`src/hooks/useLockBodyScroll.ts`)
- ⚠️ **SAYAÇLI OLMAK ZORUNDA.** Kanca ÜÇ yerden çağrılıyor ve iç içe geçiyor:
  `Game.tsx` (rota sarmalayıcısı) + `PartyGame` + `KartGame`. Her çağrı kendi
  "önceki değer"ini saklayınca (deneyle bulundu, `kaydirmaKilidi.test.tsx`):
  içteki prev="" saklayıp kilidi kurar, dıştaki prev="hidden" saklar; içteki
  tek başına kapanınca kilit OYUN SÜRERKEN çözülür, dıştaki kapanınca
  "hidden" geri yazılıp **kilit TAKILI KALIR**. Kullanıcı bildirdi:
  "oyundan geriye bastım, oyunlar ekranı yukarı aşağı gitmiyordu; sayfayı
  yenileyince düzeldi". İlk giren kurar, SON çıkan geri yükler.
