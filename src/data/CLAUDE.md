# Veri — konular, imlâ (Diyanet mushafı), harf adları

> Kök `CLAUDE.md`'den taşındı (10 Aralık 2026, metin değiştirilmeden). Bu klasörde dosya okununca kendiliğinden yüklenir. Ekrandaki herhangi bir Arapça dizgiyi değiştirmeden önce de oku.

### Veri: `src/data/topics/elifba.ts`
- İki ayrı bölümleme var: `bolum()` = geleneksel 4'erli ("1. Bölüm" =
  elif be te se) — 1., 3. ve sonraki BÜTÜN konular bunu kullanır.
  `bolumYazilis()` = YALNIZ 2. konu (başta/ortada/sonda): karışabilen
  harfler aynı bölümde ama bölümler EN FAZLA 3 harf — orada bir harf ÜÇ yeni
  şekil demek, 4 harflik bölüm 12 yeni şekle çıkıyordu (13 bölüm: ا ك ل ·
  ب ت ث · ج ح خ · د ذ · ر ز · س ش · ص ض · ط ظ · ع غ · ف ق · م ه · ن ي · و).
  Bölüm ADLARI iki tarafta da sade ("N. Bölüm") — aile etiketi YOK
  (kullanıcı şartı). Harf sırası (LETTERS) hiç değişmedi.
- ⚠️ **İMLÂ TÜRKİYE (DİYANET) MUSHAFINA GÖRE — Medine imlâsı DEĞİL.**
  Kullanıcı şartı; kaynak `kuran.diyanet.gov.tr`. Dört kural:
  1. **KELİME BAŞINDA hemze ÇİZİLMEZ**: `أَ إِ أُ` değil düz elif + hareke
     `اَ اِ اُ` (`اَنْعَمْتَ` · `اُو۫تُوا` · `الْاَبْتَرُ` · `فَاِنَّ اللّٰهَ`).
     Cezm/şedde ön ekleri bu yüzden düzeltilmişti.
  2. ⚠️ **AMA KELİME İÇİNDE/SONUNDA hemze ÇİZİLİR**: `اِقْرَأْ` · `فَأْتِنَا`
     · `الْمَلَأُ` · `شَانِئَكَ` · `الْمُؤْمِنُونَ`. Kuralı "hemze hiç yok"
     diye genelleştirmek YANLIŞ — bir kez `الْمَلَأُ` → `الْمَلَاُ` yapılıp
     geri alındı. Kürsülü hemzeye (`ؤ ئ ء`) hiç dokunma.
  3. **MED İŞARETİ AYRI HARF DEĞİL**: `آ` (U+0622) kullanılmaz. Uzatma,
     önceki harfin HAREKESİNDEN SONRA gelen `ٓ` (U+0653) ile gösterilir,
     elif düz kalır: `حَٓاجُّوكَ` · `اٰبَٓاؤُ۬نَا` · `الضَّٓالّ۪ينَ`.
     Kullanıcı tespiti buydu: "uzatma var ama fethası yok" — eski `حَآ`
     yazımında fetha ile uzatma tek glife binip fetha kayboluyordu.
     Kelime başı "â" (medd-i bedel) ise elif + hançer elif: `اٰمَنَ`, `اٰ`.
  4. **MED YÂSI: NOKTALI ي + KÜÇÜK ESRE** → `بٖي` (`بِى` de `بِي` de değil).
     Noktasız `ى` yalnız kelime SONUNDA ve "â" okunurken (`وَتَعَالٰى`).
     Uzun **â** ve **û** mushafta zaten NORMAL harekeyle yazılır
     (`مَالِكِ` · `اَعُوذُ` · `يُولَدْ`), yalnız uzun **î** küçük esre alır
     (`الرَّحٖيمِ` · `اَلَّذٖي` · `الْعَالَمٖينَ`). İKİ İSTİSNA:
     · Yâ kendi harekesini taşıyorsa ÜNSÜZDÜR, normal esre doğru: `اِيَّاكَ`.
     · ⚠️ **UZATMA DÜŞÜYORSA normal esre yazılır**: med harfi sâkinle
       karşılaşınca okunmaz. Felak 4 `فِي الْعُقَدِ` (fil-ukad) NORMAL esreli,
       Nâs 6 `فٖي صُدُورِ` küçük esreli — aynı kelime, iki ayrı yazım.
       Bekçi bu yüzden yâdan sonra BOŞLUK varsa karışmaz.
  5. **LAFZATULLAH HEP HANÇER ELİFLİ**: `اللّٰهُ` · `اللّٰهُمَّ` — düz
     `اللَّهُمَّ` yazımı Türk mushafında yok (Âl-i İmrân 26 ile doğrulandı).
  6. **ZAMİR HÂ'SININ İKİ HÂLİ AYRI**: ötreli zamir SADE yazılır (`لَهُ` —
     İhlâs 4, Aʿrâf 70 `وَحْدَهُ`), esreli zamir uzun okunduğu için küçük
     esre alır (`بِه۪` · `رَبِّه۪` · `وَكُتُبِه۪`). Düz `بِهِ` "bihi" diye
     KISA okutur.
  ⚠️ **ÖĞRETME TABLOLARI DA MUSHAF YAZIMIYLA** (kullanıcı şartı: "onlar dahil
  her şey Diyanet/Hayrat Kur'an'ına göre"). Hareke/cezm/şedde/tenvin zaten
  uyuyordu; med tablosunda yalnız uzun î değişti (`بِي` → `ب۪ي`, 28 kart +
  Ekstralar `ف۪ي ذ۪ي ه۪ي`). ⚠️ Bu değişiklik `HARAKA_SUF` tablosuna `۪` da
  eklemeyi ZORUNLU kılar: `medAudio` heceyi harekeden tanıyor, eklenmezse
  28 med kartı sessiz kalır ve ses şartı yüzünden oyun havuzundan düşer.
  7. ⚠️ **ELMAS ÇİZEN İŞARETLERİ KULLANMA** — `۪` (U+06EA) · `۫` (U+06EB) ·
     `۬` (U+06EC). Diyanet sayfalarından kopyalanan metin bunları taşıyor ve
     adları küçük esreye/halkaya benziyor, AMA fontta (Amiri Quran ve
     Scheherazade New'de ölçüldü) **içi boş bir ELMAS ◊** çiziyorlar.
     Kullanıcı ekranda `الضَّٓالّ۪ينَ`in altında ◊ görüp bildirdi. Doğrusu:
     uzun î → `ٖ` (U+0656 alt elif, küçük çizgi) · yazılıp okunmayan harf →
     `۟` (U+06DF küçük yuvarlak sıfır, mushaftaki halka: `اُو۟لٰٓئِكَ`).
  8. **KART TEK BAŞINAYSA `ال` HAREKELİDİR**: mushafta `قَالَ الْمَلَأُ`
     (cümle içi, vasl elifi işaretsiz) ama kart bir başlangıç olduğu için
     `اَلْمَلَأُ` · `اَلضَّٓالّٖينَ` yazılır — `اَلْحَمْدُ`, `اَلشَّمْسُ` ile aynı
     kural. (Şemsî lâm ve lafzatullahın sâkin lâmı mushafta da işaretsizdir,
     onlara dokunma.)
  ⚠️ **FONT YIĞINI KUR'ANİ İŞARETLERE GÖRE SIRALANIR** (`src/index.css`):
  ölçüldü — "Amiri" (Kur'an sürümü DEĞİL) küçük esre/sessiz-harf işaretlerini
  taşımıyor, o fonta düşen kelimede işaret yerine kutu çıkıyor. Üstelik
  `font-arabic-naskh` listesindeki "Scheherazade New" hiçbir yerden
  YÜKLENMİYORDU (index.html'deki Google Fonts bağlantısında yoktu) — telefonda
  kurulu olmadığı için sıra doğrudan Amiri'ye düşüyordu. Şimdi yükleniyor ve
  Amiri her iki listede de EN SONA alındı.
  ⚠️ **KODLAMA DA MUSHAFLA AYNI OLMALI (NFC)**: Unicode kanonik sırası
  hareke → şedde; Diyanet metni öyle kodlanmış (`ض + fetha + şedde`). Şedde
  kartları ters sırada üretiliyordu (81 kart). Ekranda fark YOK — iki kodlama
  piksel piksel aynı çiziliyor (ölçüldü) — ama dizgiler eşit olmadığı için
  karşılaştırma/arama/tekrar-eleme sessizce tutmuyordu.
  Bekçi: `src/test/imla.test.ts` — ekrandaki BÜTÜN Arapça metni (konu
  rozetleri, kartlar, ezber parçaları; 300+ dizgi) sekiz kurala + NFC'ye karşı
  tarar ve kural motorunun kendisini de test eder.
- 28 harf `LETTERS` tablosunda: `cons` (ünsüz) + `thick` (ince/kalin/ra) →
  hareke okunuşları üretilir. Adlar: Vev (Vav değil), Lem (Lam değil), Ye.
  ⚠️ **HARF ADI, HOCANIN SÖYLEDİĞİ AD OLMAK ZORUNDA** — `docs/harf-adlari.md`.
  ط "Tı" ve ظ "Zı" yazıyordu; kullanıcı kulakla yakaladı, `tools/ses/adlar.py`
  ÖLÇTÜ: harf ADI kaydının (`basic-NN.mp3`) ünlü çekirdeği AYNI harfin
  harekeli kayıtlarıyla kıyaslanınca ط→"a" (0.084 ↔ 0.213), ظ→"a"
  (0.031 ↔ 0.167). Artık **Ta** ve **Za**. Yazı ile ses ayrı şey söylerse
  soru ölçmek istediğini ölçmez (çocuk sesi duyup yazılı şıktan seçiyor).
  Literatürde İKİ gelenek var: elifbâ cüzü "tı/zı", Arap alfabesi + DİA
  "HARF" maddesi klasik adlarla "ṭâ'/ẓâ'" — hepsi "a" ile biter; kullanıcının
  "kalınlar sonu a ile bitecek" kuralı ikincisine denk düşüyor.
  ⚠️ **خ İSTİSNA: "Hı" KALIYOR.** Kayıt orada da "ha" diyor ama ح zaten "Ha";
  iki harfe aynı adı yazmak yazılı şıkta sorunun İKİ doğru cevabı olması
  demek. Bekçi: `harfAdlari.test.ts` (tablo kilitli + ad tekrarı yasak).
  ⚠️ Ad `byName` ile ANAHTAR olarak kullanılıyor (hareke alıştırma kelimeleri,
  `writingMnemonics.ts`) — adı değiştirirken oraları da güncelle, yoksa
  kelime kartları sessizce üretilmez.
  ⚠️ **ÜÇ KOVA VAR, İKİ DEĞİL** (`harekeVowels`):
  · `kalin` خ ص ض ط ظ غ ق → **a / ı / u**
  · `ra` **ر ح ع** → **a / i / u** (üstün-ötrede kalın, esrede ince)
  · `ince` gerisi → **e / i / ü**
  ⚠️ **ح ve ع sonradan `ra` kovasına alındı**: tecvidde müsta'liye değiller
  ama Türkçe okuyuşta boğaz harfi oldukları için "e"ye inceltilmez —
  `حَمْد` "hamd" · `الرَّحٖيم` "rahîm" · `عَلَيْهِمْ` "aleyhim" · `عِنْدَ` "inde".
  Önce `ince` idiler, kartlar "he/hi/hü" ve "e/i/ü" diyordu; med tablosunu da
  bozuyordu (`عَا` "ê" çıkıyordu, doğrusu "â").
  ⚠️ **ق'ın `cons`'u "k", "g" DEĞİL**: Diyanet çeviri yazısı `قُلْ` "kul",
  `قَالَ` "kâle" der. "g" iken hem yanlıştı hem de غ ile çakışıyordu
  (ikisi de "ga" veriyordu — yazılı şıkta iki doğru cevap demek).
  ⚠️ **SÂKİN AYN APOSTROFLU**: `اَعْ` = "a'" (düz "a" değil), `اَعَّ` = "a'a".
  Ayn'ın Türkçe karşılığı olmadığı için cezimli hâli düz sesliye dönüyordu ve
  yazılı şıkta elifle ayırt edilemiyordu. Apostrof ikilenmez ("a''a" değil).
- **10 numaralı konu + 1 NUMARASIZ ders konusu** (`yazilis-hafiza`, kullanıcı
  isteği: "hafıza yöntemi... onu ayrı konu olarak al"). Video'lu olanlar
  `topic.video`. ⚠️ **DERS KONUSUNUN İÇERİĞİ AYRI SAYFADA** (`topic.page`):
  Topic.tsx öğe ızgarası çizer, oysa hafıza yöntemi animasyonlu bir derstir
  (`/yazilis-hafiza`); konu açılınca `<Navigate replace>` ile oraya gidilir,
  içerik KOPYALANMAZ. ⚠️ **NUMARASIZ BIRAKILDI**: araya numaralı konu sokmak
  sonraki sekiz başlığı ve testlerde/CLAUDE.md'de onlara yapılan bütün
  atıfları kaydırırdı. Bekçi: `skills.test.ts` → "konu sırası ve numaraları
  tutarlı" (numarasız olabilmenin şartı: `noPractice` + `page`).
- ⚠️ **ALIŞTIRMASIZ KONU "GİRİLİNCE" BİTER** (kullanıcı şartı: "en azından bir
  kere konuya girsin"). `isTopicCompleted` eskiden `noPractice` konularda
  koşulsuz `true` dönüyordu: çocuk Yazılışlar'ı hiç AÇMADAN sonraki konuya
  geçiyordu, müfredatın o adımı fiilen atlanıyordu. Ölçüt tek bir ziyaret
  (`markTopicVisited`, placement.ts — öğrenciye özel anahtarda).
- ⚠️ **İLERLEME EKRANINDA KONU ANLATIMI SATIRI SADEDİR** (kullanıcı şartı:
  "alt tarafını sil, bir sürü şey varsa sadece tamamlandı de"): alıştırmasız
  konuda ölçülen hiçbir şey yok — beş seviye rozeti hep 0 gösteriyordu ve
  açılınca 84 kart dökülüyordu. Artık tek durum rozeti (✓ Tamamlandı /
  Girilmedi) + tek satır.
