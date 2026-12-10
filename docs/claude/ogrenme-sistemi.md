# Öğrenme sistemi — beceri katmanı, SRS, kilitler, karışıklık, telafi, oyun modları

> Kök `CLAUDE.md`'den taşındı (10 Aralık 2026, metin değiştirilmeden). Kendiliğinden YÜKLENMEZ — kök CLAUDE.md'deki tabloya göre, bu alana dokunmadan önce oku.

### ⚠️ BECERİ KATMANI (`src/lib/skills.ts`) — yeni müfredatın çekirdeği
"Soru neyi GÖSTERİR" ile "soru neyi ÖLÇER" ayrıdır. `ContentItem.skill`
boşsa beceri = öğe id'si (eski davranış). Cevaptan sonraki HER ŞEY (SRS
seviyesi, karışıklık ısısı, telafi) beceriyle çalışır; soru üretimi
tersine: seçici BECERİ seçer, `pickItemForSkill` o beceriyi taşıyan
öğelerden birini soru yapar. İkisini karıştırmak sessiz hata üretir.
- **3. Harekeler**: 84 hece sorulur, ölçülen **3** şey (`hrk-fetha/esre/otre`).
  Konu 168 değil **6** cevapta biter. `optionCount: 3` — şıklar aynı harfin
  üç harekesi (بَ بِ بُ); 4. şık başka harf olurdu, çocuk harekeye bakmadan
  elerdi. `distractorKey` = harf numarası.
- ⚠️ **"4. Harf + Hareke Alıştırması" SİLİNDİ** (kullanıcı kararı: "harf
  hareke konusunda zaten oyunlar falan var ya, onlar zaten alıştırma").
  75 öğesi vardı, ölçtüğü şey harfin ŞEKLİYDİ (`skill: l2-13-med`).
  ⚠️ ÖLÇÜLEN SONUÇ (silmeden önce kullanıcıya sunuldu, kabul edildi):
  o 51 şekil becerisini ölçen **başka konu yok** → artık **0** yerde ölçülüyor.
  2. konudaki (Yazılışlar) 84 şekil öğretiliyor ama hiç denetlenmiyor.
  Oyun havuzu bu boşluğu KAPATMAZ: `getUnlockedItemIdSet` (unlock.ts:192)
  `noPractice` konuları TAMAMEN atlıyor, yani Yazılışlar'ın 84 öğesi oyunlara
  hiç girmiyor (ölçüldü: test kilidi açıkken bile havuzdaki `l2-*` sayısı 0).
  Oyunlardaki "alıştırma" 3. konunun harekeli heceleridir, şekiller değil.
  Şekiller yine ölçülsün istenirse iki yol var: Yazılışlar'ı alıştırmalı
  konuya çevirmek ya da `getUnlockedItemIdSet`'in `noPractice` süzgecini
  kaldırıp şekilleri oyun havuzuna sokmak (o zaman `sameSound` yüzünden
  yalnız "Şekil Eşleme" modu sorabilir — dört hâl aynı mp3'ü çalıyor).
  Cihazda kalan eski seviyeler `srs.ts`'teki `KALDIRILAN_KONU` ile ayıklanır.
- `distractorKey` kısıtı **sessizce düşmez**: aday azsa ŞIK AZ olur. Eskiden
  düşüyordu ve soru ölçmek istediğini ölçmüyordu (testi var).
- `prereqSkill` + `blameTarget`: bir soru başka bir beceriyi bildiğini
  varsayıyorsa ve o ön koşul **L4** (`PREREQ_LEVEL`) değilse yanlış, ölçülen
  beceriye değil ÖN KOŞULA yazılır — yanlış teşhis koymamak için. L3 yetmez
  ("biliyor ama tereddütlü"). ⚠️ Şu an kullanan konu YOK (4. konu silindi);
  kural ve bekçisi duruyor, testi elde kurulmuş öğeyle çalışıyor.
- `practice: false` = öğe sayfada görünür ama HİÇ SORULMAZ, tamamlanma
  sayımına girmez. Şedde/Med/Tenvin'de yalnız `OGRETME_ORNEKLEMI`
  (Be, Râ, Sin, Mim) sorulur; asıl alıştırma Ekstralar'dır.
  **CEZM İSTİSNA** — orada eb/ib/üb yeni alfabe gibi, 28 harfin hepsi.
- Ekstralar bilet ağırlığı `ekstraAgirlik(f) = 3 + f*2` → L4'te bile
  çekirdekten sık gelir. ⚠️ Çarpan tek başına YETMEZ: en seyrek Ekstra
  (f=1) ×2 = 2 ile çekirdeğin altında kalıyordu, taban şart.
- ⚠️ **KONU KARTLARINDA VE ŞIKLARDA `EmojiView` KULLAN, düz `<span>` DEĞİL.**
  Kullanıcı tespiti: "esre (alt çizgi) ze harfinde gözükmüyordu". `leading`
  satır KUTUSUNU büyütür ama MÜREKKEBİ ortalamaz; ز ر س ش ص gibi taban
  çizgisinin altına inen harflerde esre daha da aşağı düşüyor ve kartın
  altındaki opak etiket bandı (`relative z-10`) üstünü boyuyordu. `EmojiView`
  mürekkebi ölçüp `translateY` ile ortalar (`glifOlcu.ts`) — aynı hata
  oyunlarda da yaşanmıştı, bu kez konu ızgarası ve test şıkları atlanmıştı.
- ⚠️ **FLASHCARD'DA SADE ÇALIŞMA** (`settings.flashcardSade`, varsayılan
  KAPALI): motivasyon ögeleri (seviye rozeti + yıldızlar, oturum sayacı,
  kart üstü seviye) ve SRS'in sürpriz sırası (kurtarma, karışan partner,
  serpiştirilmiş bakım, denetim kartı) kapanır; deste BAŞTAN SONA sırayla
  dönülür. ⚠️ Cevap YİNE SRS'e yazılır — kaldırılan şey motivasyon, kayıt
  değil. Bekçi: `sadeFlashcard.test.ts`.
- Topic testi ses şartı uygular (oyun havuzu gibi): kaydı olmayan öğe soru
  olmaz. (Şedde/Tenvin/Cezm Ekstraları bir dönem bu yüzden hiç sorulmuyordu;
  kayıtları gelince süzgeç onları kendiliğinden geri aldı.) Flashcard
  süzülmez (soru görsel).
- Maliyet: Elifbâ'yı bitirmek **1334 → 396** doğru cevap (4. konu silinince
  498'den indi; ölçüm: `practiceItems` × beceri × 2).
- ⚠️ `git update-index --cacheinfo` YENİ dosya yolu için `--add` ister;
  onsuz sessizce atlar ve main derlenmez hâlde kalır (bir kez oldu).
- `item.section` = "N. Bölüm" (yukarı bak) veya "Ekstralar"
  (Diyanet PDF alıştırmalarından). CRLF satır sonları — çok satırlı Edit
  eşleşmesi başarısız olursa nedeni bu (tek satır anchor veya node kullan).


### Öğrenme sistemi (bilimsel gerekçeli — koru)
- ⚠️ **MERDİVEN 5 BASAMAKLI ve İKİ HIZLIDIR** (`Level = 1..5`, srs.ts):
  L1→L2→L3 tek doğruyla; **L4 "ÖĞRENDİ"** üst üste 2 doğru + akıcılık (AYNI
  OTURUMDA kazanılabilir); **L5 "USTALAŞTI"** kanıt puanı + `MIN_DAYS` ayrı
  gün. L5 sonradan eklendi: katı kanıt kuralı L3→L4'e konunca çocuk günlerce
  ⭐⭐⭐'te PARK ediyordu — görünen ilerleme durunca uygulama "bir şey olmuyor"
  hissi veriyor (kullanıcı tespiti). Üstelik L3 kurada en aç kovaydı
  (`waterfallWeights`), orada biriken öğe seyrek sorulup soru bütçesi yeni
  harflere kayıyordu (ölçüm: tanıtılan harf 94 → 158 — çocuk bilmediği
  harflere doğru koşuyordu). Ağırlık tablosu bu yüzden monoton inecek şekilde
  yeniden yazıldı; hiçbir seviye açlıktan ölmemeli.
  Eşikler: kilit/bölüm açma **L3+** (değişmedi), `PREREQ_LEVEL` **L4**,
  Veli panelindeki "Ustalaşan" **L5**, Koleksiyon altın kartı ve Bahçe çiçeği
  **L4** (ödül temposu korunsun diye).
- ⚠️ **HIZLI GEÇİŞ**: harfle İLK KEZ karşılaşıp doğru bilirse doğrudan **L3**
  (öğrenmek değil "zaten biliyormuş" sayılır), ikinci doğruda L4. L5 hızlı
  geçişle VERİLMEZ —
  kanıt kuru + ayrı gün şartı (aşağı bak) her yolda geçerlidir; Flashcard'ın
  `meta.selfReport`'u yalnız "üretim kanıtı" demektir, kestirme değil. Hızlı
  geçişte SÜRE şartı YOK — ölçtük, koyunca bilen ama temkinli çocuğun geçme
  oranı %99'dan %87'ye düşüyor.
- ⚠️ **ŞIK SAYISI KANITI SULANDIRIR** (`sansPayi`/`gerekenUstUste`, srs.ts):
  4 şıkta şans %25, 2 şıkta **%50** — aynı "doğru" iki modda aynı şeyi
  kanıtlamaz. Yeni modlar (Ses Şıkları 3 şık, Şimşek 2 şık) ve Kolay zorluk
  şık sayısını düşürdüğü için ölçüm bozuluyordu. Çözüm SEVİYE CEZASI DEĞİL
  (kullanıcı "3 seviye mi düşsün" diye sordu — yanlış cevabın −2 kuralı
  DEĞİŞMEDİ), **kanıtın ağırlığı**: `sansPayi(n) = log2(n)/2` → 2 şık ½,
  3 şık 0.79, 4+ şık tam. L3→L4 için gereken üst üste doğru da şık sayısına
  bağlı: `gerekenUstUste(n) = ceil(4 / log2(n))` → 4 şıkta 2, 3 şıkta 3,
  2 şıkta 4. (Düz "hepsinde 3" demek yetmiyordu: 2 şık × 3 doğru = 1/8,
  4 şık × 2 doğrudan İKİ KAT kolay.) **Hızlı geçiş yalnız 4+ şıkta**
  (`HIZLI_GECIS_MIN_SIK`) — 2 şıkta yazı-tura ile L3 verilemez; az şıkta
  merdiven tek basamak çıkar.
- ⚠️ Şık sayısı `AnswerMeta.optionCount`; oyunlar vermezse
  `gameProgress.recordGameAnswer` `shownIds.length`'ten türetir ama **en az
  2 öğe şart** — tek elemanlı `shownIds` "1 şık" sanılıp ölçümü bozuyordu.
- ⚠️ Bunun bekçisi `gameProgress.showHintFor`: oyunda ipucu halkası yalnız L1
  VE harf DAHA ÖNCE GÖRÜLMÜŞSE yanar. İlk karşılaşmada parlarsa çocuk harfi
  tanımadan basar ve bilmediği harf L3 olur.
- **Serbest Oyun** (normal mod) havuzu YALNIZ görülmüş harflerdir ve en az
  `FREE_PLAY_MIN_SEEN` (8) harf görülmeden açılmaz — orada ipucu hep açık
  olduğu için ilk karşılaşma yaşanmamalı.
- ⚠️ `pickNextGameItem` (gameProgress.ts) **son 4 sorulanı havuzdan eler**.
  Seçici SRS durumuna bakar; normal modda cevap SRS'e yazılmadığı için durum
  hiç değişmiyor ve her çağrı aynı harfi döndürüyordu ("sürekli aynı soruyu
  soruyor"). Tampon seçimi moddan bağımsız ilerletir.
- ⚠️ **KANIT KURU** (`MASTERY`, srs.ts + `AnswerMeta.evidence`): bütün doğru
  cevaplar eşit değil ama hiçbiri DEĞERSİZ değil. **L5** bir puan eşiğidir:
  `NEEDED 3`; `"production"` (Flashcard: harfi gör → adını söyle) **1 puan**,
  `"recognition"` (varsayılan — oyun/test, şıktan seçme) **½ puan**. Ayrıca
  `MIN_DAYS 5` TABANI var: puan yetse bile 5 ayrı gün şart — üretim yolu 3
  günde eşiği geçiyor ama 3 hatırlama yarı ömrü ancak ~10 güne çıkarıyor,
  sonra takvim aralığı 21-60 güne fırlayınca harf unutuluyordu (ölçüm: yalnız
  Flashcard oynayan çocukta rozetin **%33'ü yalandı**, taban konunca **%0**).
  Rawson & Dunlosky da "3 doğru + 3 kez ARALIKLI yeniden öğrenme" diyor; puan
  eşiği tek başına onların yalnız ilk yarısıydı. Yani
  Flashcard 5 ayrı günde, oyun/test 6 ayrı günde L5 verir; karışık oynanırsa
  puanlar TOPLANIR. Yanlış cevap biriken puanı yarıya indirir (`WRONG_DECAY`).
  Kur'un gerekçesi: (1) 4 şıkta şansla %25 tutturulur ve çocuk bilmediği harfi
  ELEYEREK de bulur; (2) YÖN TERS — Elifbâ kitabı "harfi gör, söyle" der, test
  "sesi duy, harfi seç" der; bu iki yön ayrı öğrenilir. Gerçek gözlem: çocuk
  1 saatte bütün harfleri L4 yaptı, kitaptan sorulunca 2 harfi bilemedi.
  ⚠️ Önce **sert tavan** konmuştu (oyun ASLA ustalık veremez); kullanıcı itiraz
  etti — "ters yönde de olsa sürekli maruz kalırsa öğrenir, 2-3 kat zaman
  ister ama öğrenir" — literatür de doğruluyor (alımlama ve üretim pratiği
  ikisi de her yöne aktarılıyor, üretim daha az tekrarla). Tavan yerine KUR:
  oyun daha uzun yoldan aynı yere varır. Ölçüm (40 gün × 30 soru × 6 çocuk):
  ⭐ yalan oranı Karışık %16.3 → **%5.0** (MIN_DAYS tabanıyla daha da aşağı).
  ⚠️ **GÜNÜN EN İYİ KANITI SAYILIR, İLK KANITI DEĞİL** (`dayEvidence`):
  puan günde bir kez birikiyor, dolayısıyla hangi cevabın sayılacağını SIRA
  belirliyordu — sabah Şimşek'te (2 şık, ¼ puan) doğru yapan çocuk öğleden
  sonra Flashcard'da harfi ÜRETSE bile gün ¼ ile kapanıyordu. Artık fark
  ekleniyor; zayıf cevap güçlüyü DÜŞÜRMEZ. (Kullanıcı sorusu "L4→L5'te de
  şık sayısı var mı" — var: `sansPayi` tanıma puanını ölçekliyor, yalnız
  2 şıkla oynayan çocuk eşiğe 6 değil 12 ayrı günde varır. Bekçi:
  `gunlukKanit.test.ts`.)
  ⚠️ `MASTERY.EPS` kayan nokta içindir: `6 × ½ = 1.9999…` eşiği tam sınırda
  bloke ediyordu.
- ⚠️ **ARALIKLI TEKRAR TAKVİMİ** (`SPACING`, srs.ts): **AYNI GÜN SAYILMAZ.**
  Basamak yalnız FARKLI BİR GÜNDE verilen doğru cevapla ilerler; aynı
  oturumda üst üste doğru yapmak L4 vermez (güne yayılan tekrar tek seferde
  tekrarın 3 katı kalıcılık veriyor — 5. sınıf ölçümü). Flashcard'ın tek
  dokunuşta ustalığı bu yüzden kaldırıldı; ilk doğru L3, ikincisi L4,
  L5 kanıt kuruyla (yukarı bak) en erken 5. AYRI günde.
  Basamaklar `1 → 3 → 7 → 21 → 60 → 150 → 365` gün (Cepeda 2008: 1 hafta
  için sürenin %20-40'ı, 1 yıl için %5-10'u). Son basamağı geçen öğe
  **MEZUN** olur (`GRADUATED_STEP`), bir daha programa girmez — Bahrick:
  yılı devirmiş bilgi 30 yıl sabit kalıyor ("permastore").
- ⚠️ **VADE SIRASI**: hatırlama olasılığı `DESIRED_RETENTION` (0.90) altına
  düşen öğe KURAYA GİRMEZ, doğrudan öne alınır (`isDue`, `DUE_SHARE` 0.7).
  Eskiden vade yalnız bir bilet çarpanıydı (en fazla ×3) ve 170 öğelik
  havuzda unutulmuş öğe kurayı kaybediyordu → "L3+ ama unutmuş" sayısı
  şişiyordu. Kalan %30 yeni öğe tanıtımına bırakılır, yoksa biriken bakım
  borcu öğrenmeyi durdurur. Karışıklık çarpanı vade sırasında DA uygulanır
  (yoksa karıştırılan harf sık gelmeyi bırakıyor — testi var).
- `DESIRED_RETENTION` (0.90) ile Wilson'ın **%85 başarı oranı** AYRI
  şeylerdir: biri tekrarların SEYREKLİĞİNİ, öteki soruların ZORLUĞUNU
  ayarlar. Çocukta hedefi düşürmüyoruz; iş yükü kazancı `INTERVAL_SCALE`
  ile aralık uzatmaktan gelir (Bahrick: 13 tekrar × 56 gün = 26 tekrar ×
  14 gün). İngilizce'de kelime sayısı büyüyünce tek sayıyla yük yarıya
  iner. Ölçüm: sahte ustalık karışık senaryoda 55 → 19.
- SRS `src/data/srs.ts`: L1-5. Yanlış = **-2 seviye** (kullanıcı şartı,
  değişmez). L3→L4 = üst üste 2 doğru (`consecutiveCorrect`), L4→L5 = kanıt
  kuru. Seçici: görülmemişler müfredat sırasıyla, art arda aynı öğe yok,
  ağırlıklar L1 %46 → L5 %8 (%85 başarı kuralı, monoton iniş).
- ⚠️ **ALIŞTIRMASIZ KONUDA BÖLÜM KİLİDİ YOK** (kullanıcı tespiti: "orada
  zaten alıştırma yok, ne işe yarayacak"). Kapının şartı "bu bölümdeki her
  öğeyi L3'e çıkar"; `noPractice` konuda hiçbir öğe SORULMADIĞI için seviye
  asla yükselmiyor ve 1. bölümden sonrası ASLA açılmıyordu. ÖLÇÜLDÜ (gerçek
  oyuncu kurulumu, test kilidi KAPALI): Yazılışlar'da çocuk 84 şeklin yalnız
  **9**'unu görebiliyordu; kalan 12 bölüm "Alıştırma yaparak öğrenince
  açılır" yazan kilitli kutulardı — o konuda alıştırma olmadığı için
  uyulması İMKÂNSIZ bir yönerge. Üstelik konu "bir kez girilince"
  tamamlandığından çocuk 75 şekli hiç görmeden geçiyordu. Bölüm rozeti
  (☆ 0/9) da gizlendi: ölçtüğü şey orada yok. ⚠️ Muafiyet YALNIZ
  `noPractice`e; alıştırmalı konuda kilit aynen duruyor (bekçisi var).
  ⚠️ Bu hata test kilidi (1234) AÇIKKEN GÖRÜNMEZ — o bayrak bütün bölümleri
  açıyor. Bölüm kilidi ölçülürken bayrak KAPALI olmalı.
- Bölüm kilidi `src/lib/unlock.ts`: konu içi section'lar sıralı açılır.
  Açılma şartı İKİ tane: (1) bölümdeki tüm öğeler L3+, (2) bölüm içinde
  sıcak karışıklık kalmamış (`hotPairInSection`, eşik 0.6). Eskiler açık
  kalır. `isTopicCompleted` de aynı iki şarta bakar.
  Test/Flashcard/oyun havuzu (`gamePool`) YALNIZ açık öğeleri sorar
  (`getUnlockedItemsOf` / `getUnlockedItemIdSet`).
- Konu kilidi: konudaki tüm öğeler L3+ → sonraki konu.
- ⚠️ **TEST PANELİNDE İKİ AYRI ANAHTAR VAR** (`src/lib/testUnlock.ts`,
  Ayarlar → Test Paneli): kod **1234** yalnız PANELİ açar, hiçbir şeyi
  açmaz. İçinde bağımsız iki anahtar: **🔓 tüm konuları aç** (unlock.ts +
  Macera/Parti/Yarış bölüm sayıları) ve **🐞 debug göstergeleri**
  (`LevelBadge`, `DebugHud`, Macera blok seviyesi). Eskiden tek düğmeydi;
  kullanıcı şartı: "tüm konuları açınca normal oyuncu gibi test edemiyorum"
  — HUD'ı açmak isteyen veli kilitleri de açmış oluyordu. Getter'lar PANELE
  de bakar (paneli kapatmak ikisini birden etkisiz kılar) ve eski tek
  anahtarlı cihazlar için göç var. Bekçi: `testPaneli.test.ts`.
- Soru kaynağı `src/lib/questionSource.ts` (Topic testi): retry / bakım /
  frontier önceliği. Yanlış harf en fazla **BİR kez** tekrar sorulur (eskiden
  sınırsızdı → çocuk aynı harfte kilitlenip bakım kanalına hiç sıra
  gelmiyordu). **Zorlanma bandında bakım, retry'nin önüne geçer** — kolay
  soru konu içinde yok, önceki konunun bilinen harflerindedir. Flashcard'da
  da aynı kurtarma karşıtlık zincirinin önünde. Bakım sorusunun ÇELDİRİCİLERİ
  de yalnız açık bölümlerden gelir.


### Karışan harfler (`confusables.ts` + `confusion.ts`)
- `confusables.ts` = STATİK bilgi (import etmez, yapraktır): rasm öbekleri
  (ب/ت/ث/ن/ي…, ا/ل, ك/ل, م/ه) **ve** aynı harfin başta/ortada/sonda hâlleri
  (`l2-NN-init|med|fin`) da karışan sayılır.
- `confusion.ts` = ÖLÇÜLEN karışıklık ısısı (0..1, localStorage, öğrenciye
  özel, yarı ömür 21 gün). Yanlış şık seçimi +0.34; şık bilinmiyorsa
  a-priori partnerlere +0.12; partner ortadayken **üst üste 3 doğru** ayrım
  → −0.5. Harf ısısı BÜTÜN hâllere/harekelere taşınır (Elif↔Lem ısınınca
  `l2-01-fin` de ısınır), form ısısı yalnız o harfin hâlleri arasında kalır.
- **AYNI SESLİ öğe asla çeldirici olamaz** (`sameSound`): sorular sesle
  sorulur, Fe'nin yalın/başta/ortada/sonda hâllerinin dördü de
  `basic-20.mp3` çalar → ikisi şıkka girerse sorunun İKİ doğru cevabı olur.
  `pickDistractors` ve `pickCluster` bunu eler (küme üyeleri birbirine de
  benzemez). Sonuç: sesle sorulan çoktan seçmeliyle form ayrımı SORULAMAZ.
- Isının üç etkisi: **sıklık** (srs.ts biletinde `1 + 1.6·ısı`),
  **birliktelik** (`pickDistractors` → oyunlarda `pickWrongs`/`pickCluster`),
  **ardışıklık** (`pickContrastId` → Flashcard'da partner hemen sonra gelir,
  zincir en fazla 3).
- Katman sırası tek yönlü: `confusables → confusion → srs/sayfalar/oyunlar`.
  `pickDistractors` **confusion.ts'ten** gelir (confusables'ta değil).
- Ölçüm noktaları: Topic testi (`choose`), `gameProgress.recordGameAnswer`
  (`chosenId`/`shownIds` meta'sı — moddan bağımsız her cevapta işler),
  Flashcard (ardışık kart partnerse doğru cevap = ayrım).
- Debug HUD'da "Karışıklık Isısı" bölümü çifti okunur gösterir (Elif↔Lem).


### Telafi (`src/lib/remedial.ts` + `RemedyOverlay`)
- **Nokta grupları İKİŞERLİ** (`DOT_GROUPS`, writingMnemonics.ts): tek bir
  "Diş Kardeşler" listesi (be te se nun ye) çocuğa somut ayrım vermiyordu
  (kullanıcı: "yeterince açıklayıcı değil"). Artık AYNI NOKTA SAYISINDAKİ
  ikili karşı karşıya: **Nun–Be** (1 nokta, üstte/altta), **Ye–Te**
  (2 nokta, altta/üstte), **Şın–Peltek Se** (3 nokta, ikisi de üstte →
  ayrım DİŞ sayısında; bu yüzden `sharedNote` alanı var, alt şerit
  "iskeleti aynı" demez).
- ⚠️ **ÇİZGİ YÖNTEMİ — Elif ile Lem** (`STROKE_PAIRS`, `StrokeCompare`):
  ikisinin de NOKTASI YOK, ikisi de düz dikey çizgi → nokta yöntemi işe
  yaramaz. Ayırt edici kural: **Elif'ten sonra çizgi BİTER (sola bağlanmaz),
  Lem'den sonra DEVAM EDER.** Kart yalnız BAŞTA ve ORTADA hâllerini
  karşılaştırır — Lem'in SONDA (ﻞ) ve YALIN (ل) hâlinde derin çanak var,
  orada karışmaz (kullanıcı kararı). Üç yerde görünür: Yazılış Hafıza
  sayfası (nokta bölümünün altında), konu girişindeki önizleme (4. karo),
  telafi ekranı (`kind: "cizgi"`).
- ⚠️ **FORM KISITI** (`FORM_RESTRICTED`, confusables.ts): Elif↔Lem yalnız
  Lem'in `init`/`med` hâlinde karışan sayılır. `baseConfusable` bunu uygular
  → çeldirici seçimi ve MISS_SOFT yayılımı da otomatik uyar. `remedial.ts`
  "cizgi" dersini `baseConfusable` üzerinden kapıya bağlar — yalnız harf
  numarasına bakmak YETMEZ, yoksa Lem'in çanaklı hâlinde de çizgi dersi
  açılıyordu (testi var).
- ⚠️ Şın İKİ grupta: `sin` (aynı iskelet) ve `nokta-3` (aynı nokta sayısı).
  Bu yüzden `Remedy.partner` var — telafi ekranı çocuğun GERÇEKTEN
  karıştırdığı harfle aynı gruptakini seçer, yoksa `find` ilk grubu verip
  alakasız karşılaştırma gösteriyordu.
- Yalnız `l2-*` (başta/ortada/sonda) hatalarında; harfin hafıza yöntemi
  tam ekran açılır. Yöntem HATANIN EKSENİNE göre: farklı harf karıştırdıysa
  nokta (`DotCompare`, hata yapılan hâlle açılır), aynı harfin başka hâliyle
  karıştırdıysa kuyruk (`EraseGame`) ya da "hiç değişmez".
- **Her yanlışta çıkmaz**: ısı ≥ 0.5 (tek hata yetmez) + aynı harf 30 dk,
  herhangi bir telafi 4 dk soğuma + seansta en fazla 3.
- Test/Flashcard'da hemen; OYUNLARDA ASLA ortada — `queueRemedy` ile
  kuyruğa alınır, `useRemedyOnGameOver` (ölünce/süre bitince) ya da
  Game.tsx unmount'ta (bitişi olmayan oyunlar) açılır.


### Oyun modları (`src/lib/gameMode.ts`)
- Varsayılan **süper** ("super"); kullanıcı Ayarlar'dan normale döner.
- Süper: her oyun cevabı SRS'e sayılır; ipucu halkası yalnız L1'de.
- Normal: SADECE eğlence — oyun cevabı SRS'e HİÇ yazılmaz
  (`recordGameAnswer` erken döner). Eskiden her 3 cevaptan 1'i sayılıp
  "📝 Test sorusu sayıldı" bildirimi çıkıyordu; **kullanıcı şartıyla
  kaldırıldı** (çocuk hangi cevabın sayıldığını bilemediği için ilerleme
  rastlantısal görünüyor, oyun "düzgün test etmiyor" hissi veriyordu).
  Karışıklık ölçümü moddan bağımsız çalışmaya devam eder — o seviye değil,
  neyin neyle karıştırıldığı bilgisidir. Hafıza'da her 3 eşleşmede
  `InGameQuiz` (gerçek çoktan seçmeli, `recordInGameTest` her zaman sayar)
  çıkar; Balon/Koşu'da doğru cevapta ışık + ipucu halkası hep görünür.
- Topic Test + Flashcard recordSrsAnswer'ı doğrudan çağırır → hep sayılır;
  testte yanlış cevaplanan soru bir kez tekrar sorulur (questionSource.ts).


### Hoca Modu (`src/lib/students.ts`)
- Cihazda öğrenci profilleri; `setActiveStudentScope` (srs.ts) localStorage
  anahtarını `elifba-srs-{ns}-student-{id}-v1` yapar → seviye/kilit/ilerleme
  öğrenciye özel, geçişte kaldığı yerden. Öğrenci aktifken buluta YAZILMAZ.
- UI: `StudentSwitcher` (PageHeader + Index sağ üst), yönetim Ayarlar →
  Hoca Modu. Öğrenci yoksa düğme görünmez.
