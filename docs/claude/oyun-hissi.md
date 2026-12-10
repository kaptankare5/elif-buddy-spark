# Oyun hissi — ses efektleri, titreşim, sarsıntı, kamera, mobil dokunuş

> Kök `CLAUDE.md`'den taşındı (10 Aralık 2026, metin değiştirilmeden). Kendiliğinden YÜKLENMEZ — kök CLAUDE.md'deki tabloya göre, bu alana dokunmadan önce oku.

### Oyun hissi — juice (`src/lib/juice.ts` + `src/lib/titresim.ts`)
- ⚠️ **KULLANICI TESPİTİ: "koşu oyununda para toplarken ses çıkmıyor".**
  Ölçüldü: 15 oyunun 12'sinde HİÇ sfx yoktu, titreşim HİÇBİRİNDE yoktu.
  Şimdi hepsinde var (bekçi `juiceKapsam.test.ts`; gerçekten ÇALDIĞINI ölçen
  araç `tools/perf/juice.mjs` — WebAudio'nun `createOscillator`'ını sayıyor).
- `sfx(kind, { seri, titresim })`: topla · guc · zipla · carp · patlat ·
  kaydir · ates · seri · bitis · **kutlama** · **kilit**. **Müzik YOK**
  (audio.ts'teki kuralla aynı), hepsi tek atımlık bildirim tonu.
- ⚠️ **BÖLÜM BİTİŞİ "DOĞRU CEVAP" SESİYLE AYNIYDI**: Macera/Parti/Yarışı'nın
  üçünde de bölüm bitince çalan tek şey `playFeedback(true)` idi — bir soruyu
  bilmekle bir bölümü bitirmek kulakta AYNI şey. Kullanıcı istedi: "bir
  bölümü bitirirse alkış sesi falan olsun".
  ⚠️ **ALKIŞ DEĞİL, ÇAN + KIVILCIM** (kullanıcı zaten şüphelenmişti: "alkış
  sesi kötü durur, başka biriyle düşün"). Üç sebep: (1) gerçek alkış KAYIT
  ister, burada hazır ses dosyası yok ve ses bankalarına erişim kapalı;
  (2) sentetik alkış = süzülmüş gürültü patlamaları, telefon hoparlöründe
  alkışa değil PARAZİTE benziyor; (3) alkış bir KALABALIK sesi — tek başına
  çalışan çocuğa sahte seyirci eklemek "kendi rekorun, kıyas yok" ilkesiyle
  çelişir. `kutlama` = yükselen dört nota (son nota uzun) + alçak vuruş +
  7 düzensiz aralıklı tiz "kıvılcım" (konfetinin kulaktaki karşılığı).
- ⚠️ **`kilit` MELODİK OLAMAZ**: "bölüm bitti" ile "yeni bölüm açıldı" arka
  arkaya çalıyor; ikisi de çan olsaydı çocuk tek uzun ses duyardı. Kilit
  MEKANİK: iki kısa mandal tıkırtısı (yüksek Q'lu gürültü) + alçak "tok" +
  yükselen parıltı. Hiç nota taşımaz. Bekçi `yarisSesi.test.ts` sahte
  AudioContext ile ölçer (kutlama nota ağırlıklı, kilit gürültü ağırlıklı).
- ⚠️ **SERİ ARTTIKÇA TİZLEŞİR** (Mario'nun para kuralı): aynı "çıt"ı 40 kez
  duymak tekdüze; yükselen perde "biriktiriyorum" hissi verir. 12 adımda
  tavan (yoksa duyulamaz frekansa çıkıyor). Koşusu'nda seri 1.2 sn
  dokunulmazsa sıfırlanır — ayrı toplanan paralar tek seri sayılmasın.
- ⚠️ **TİTREŞİM `sfx`'İN İÇİNDE, çağrı yerlerinde DEĞİL**: 15 oyunda tek tek
  `titre()` yazmak unutulmaya açıktı (ölçtük — 4 oyunda ses vardı, titreşim
  yoktu). `playSfx` de aynı sebeple kendi titriyor.
- ⚠️ **SIK YAPILAN HAREKET TİTREMEZ** (`zipla`/`kaydir`/`ates`): Uçan Kuş'ta
  26 saniyede 62 kanat çırpışı ölçüldü — her birinde titremek rahatsız edici
  ve pil yakıcı. Titreşim önemli anlara ayrılır. Süreler 8-34 ms.
- ⚠️ **HAFIZA'DA ISKA "hata" DEĞİL "hafif"**: orada ıska konumu unutmaktır,
  harfi bilmemek değil — sert geri bildirim yanlış ders verir (SRS kuralıyla
  aynı gerekçe).
- `titresim.ts` AYRI modül: hem `audio.ts` (playSfx) hem `juice.ts`
  kullanıyor, juice zaten audio'dan `tone` alıyor — aynı dosyaya koymak
  döngüsel import üretiyordu. Ayarlar'dan kapatılabilir.
- Sarsıntı/pop animasyonları `tailwind.config.ts`'te (`juice-shake`,
  `juice-pop`) — **transform ile**, `top/left` ile değil (yeniden yerleşim
  tetikleyip zaten kasan cihazda kareyi düşürüyor).


### Ses üretimi — gürültü ilkesi (`audio.ts`'teki `gurultu`)
- ⚠️ **HAZIR SES DOSYASI YOK, HEPSİ SENTEZ.** Uygulamanın bütün OYUN sesleri
  WebAudio ile üretiliyor (gerçek hoca kayıtları ayrı konu). Tek bir sfx
  mp3'ü hem paket boyutu hem lisans/atıf yükü demek; ayrıca bu ortamdan
  freesound/pixabay/opengameart/kenney'in hiçbirine erişilemiyor (egress
  kapalı) — indirmek mümkün değil.
- ⚠️ **SES AYARI HİÇBİR ŞEYİ KAPATMIYORDU** (Ayarlar → "Ses Efektleri").
  `getSettings().sound` bütün kod tabanında TEK yerde okunuyordu: Ayarlar
  sayfasının kendi `checked` değerinde. `tone`/`gurultu`/`motor`/`sfx`/
  `playFeedback` ona hiç bakmıyordu — anahtar süsten ibaretti, kapatan veli
  hiçbir fark duymuyordu. Artık kapı `sfxAcik()` ile `tone`, `gurultu`,
  `motor` ve sürekli katmanların içinde. ⚠️ **KAPI YALNIZ EFEKTLERE**:
  `playItem`/`playSpeech` (gerçek hoca kayıtları) ASLA kısılmaz — oyunların
  sorusu SESLE sorulur, onları susturmak oyunu oynanamaz yapar.
  Bekçi: `sesAyari.test.ts` (sahte AudioContext ile osilatör sayar).
- ⚠️ **TEK MELODİK KATMAN: `gameMusic.ts` — VARSAYILAN KAPALI.** Macera'da
  pentatonik bir ambiyans çalıyordu ve varsayılan AÇIKTI, yani "müzik yok"
  kuralının dışında kalmış tek yerdi. Kullanıcı kararı (dinî hassasiyet:
  "elifbâ harfiyle müzik iyi olmayabilir, kutsal olduğunu düşünenler var"):
  **kod ve düğme kalsın, varsayılan kapalı olsun**. Anahtarın üç hâli var,
  göç kendiliğinden doğru: yok → sessiz (yeni varsayılan) · "1" → sessiz
  (eskiden bilerek kapatanlar) · "0" → çalar (bu sürümden sonra bilerek
  açanlar). ⚠️ Sessizken `start()` erken döner — AudioContext bile açılmaz;
  eskiden grafik kurulup kazanç 0'a çekiliyordu, yani kimsenin duymadığı iş
  sürekli dönüyordu. Bu yüzden Macera'daki efektin bağımlılıklarına
  `musicMuted` EKLENDİ: oyun ortasında açan için `start()` yeniden
  çağrılmalı. Ayrıca Ayarlar'daki ses anahtarı kapalıysa müzik de çalmaz.
  Bekçi: `sesAyari.test.ts` → "oyun müziği (Macera)".
- ⚠️ **SÜREKLİ SES KATMANI** (`motorDongusu` / `gurultuDongusu`, `SurekliSes`):
  uygulamada HİÇ YOKTU — 15 oyunun sesi de "olay oldu → çıt" biçimindeydi.
  Oysa hız türlerinin ses kimliği DURUM sesidir: motor, lastik, zemin,
  rüzgâr. Kullanıcı bunu yarışta istedi ("arka planda sesi az motor sesi");
  aynı boşluk üç hız oyununda da vardı.
  · **Yarışı**: motor (perde hızdan, 66→250 Hz) + lastik cıyaklaması
    (bandpass, yalnız |drift| > 0.35) + çim uğultusu (pist dışında).
  · **Koşusu / Partisi**: rüzgâr; Koşusu'nda kenar hız çizgileriyle AYNI
    sayıdan beslenir — göz ve kulak aynı şeyi söyler.
  ⚠️ **MÜZİK DEĞİL**: melodi/ölçü/akort yok, aracın ve hızın kendi sesi.
  "Müzik yok" kuralı melodik/ritmik arka plan içindir.
  ⚠️ Parametreler `setTargetAtTime` ile sürülür (`setValueAtTime` her karede
  çağrılınca "fermuar" gürültüsü çıkıyor) ve güncelleme HER KAREDE DEĞİL
  HUD temposunda (7 Hz) yapılır — zaman sabiti 0.08 sn olduğu için kulak
  farkı duymuyor, 60 Hz'de her karede beş otomasyon olayı yazmak gereksiz.
  ⚠️ Gürültü tamponu döngü için **2 sn**'ye çıkarıldı: 0.5 sn'lik gürültü
  saniyede iki kez tekrarlanınca kulak onu ritmik bir doku olarak yakalıyor.
  ⚠️ Katmanlar oyundan çıkarken `dur()` ile bırakılmalı, yoksa ses sürer.
  Bekçi: `gameFeelKapsam.test.ts` → "sürekli ses katmanı (hız oyunları)".
- ⚠️ **`tone` YETMEZ, DOĞADAKİ SESLER PERİYODİK DEĞİL**: çamur, toz, su,
  rüzgâr gürültüdür. `gurultu({dur, bas, tepe, son, q})` beyaz gürültüyü
  kesme frekansı SÜPÜRÜLEN alçak geçiren süzgeçten geçirir; ıslaklık yüksek
  Q'dan (rezonans) gelir. Gürültü tamponu bir kez üretilip önbelleğe alınır —
  her seferinde 0.5 sn'lik rastgele dizi doldurmak telefonda kareyi düşürür.
- Parti'de çamur: her adımda `sfx("camur")` + AYAK ÇAMURA BULANIR + yerde
  ayak izi + sıçrayan damlalar. Hepsi tek sayıya bağlı: `yogunluk`
  (= kalan çamurlu adım / `IZ_ADIM`), çamurun içinde 1, çıkınca adım adım 0.
  ⚠️ **AYAKLARIN AYRI MALZEMESİ VAR** (`ayakMat`/`ayakDeriMat`): ayakkabı
  gövdeyle aynı malzemeyi paylaşıyordu, çamuru boyamak gövdeyi ve bereyi de
  karartırdı. Kopya malzeme sayesinde yalnız ayak kirlenir.
  ⚠️ **İZ KOYUDAN AÇIĞA GİDER** (kullanıcı şartı: "ilk adım koyu iken adım
  attıkça rengi açılsın"): izin başlangıç opaklığı ve boyu yoğunlukla
  ölçeklenir, damla sayısı da azalır (3 → 1).
  ⚠️ **ZAMAN SOLMASI GECİKMELİ** (ilk %65 tam koyulukta durur): doğrusal
  solmada ilk iz hem EN KOYU hem EN ESKİ olduğu için en çok soluyor ve
  bütün izler birbirine benziyordu — adım gradyanı ekranda kayboluyordu.
  ⚠️ İz, çamurdan ÇIKTIKTAN sonra da `IZ_ADIM` (5) adım devam eder — asıl
  bilgi orada; içindeyken zaten yavaşlıyor. Ses yalnız çamurun İÇİNDE çalar.
  ⚠️ İz/damla HAVUZDAN gelir (her adımda mesh yaratmak WebView'de çöp
  toplayıcıyı tetikler) ve yalnız OYUNCU iz bırakır — 5 bot da bıraksa ekran
  çamur içinde kalır. Zıplarken iz basılmaz. ⚠️ Çamur TİTREŞMEZ (~3 adım/sn).


### Görsel oyun hissi (`src/lib/gameFeel.ts`)
`juice.ts` KULAĞA ve ELE hitap eder (ses + titreşim); `gameFeel.ts` GÖZE.
⚠️ Ölçüldü: ses katmanı 15 oyunun hepsindeydi ama görsel taraf boştu —
`SARSINTI_SINIFI` dışa aktarılmıştı ve HİÇBİR oyun kullanmıyordu (ölü kod).
Kaynaklar: Swink *Game Feel*, Vlambeer *Art of Screenshake*, Jonasson & Purho
*Juice it or lose it*, Eiserloh *Juicing Your Cameras*.
- ⚠️ **SARSINTI TRAVMANIN KARESİYLE** (`createSarsinti`): `sarsıntı = travma²`.
  Doğrusal olsaydı küçük olaylar (iniş) gözü tırmalar, sert olaylar (çarpma)
  yeterince ayrışmazdı; kare alınca ikisi TEK sayıyla ayarlanıyor. Gürültü
  rastgele değil farklı frekanslı SİNÜS karışımı (rastgele sayı her karede
  zıpladığı için "kar gürültüsü" gibi görünüyordu).
- ⚠️ **SARSINTI OYUN ALANINA, SAYFAYA DEĞİL** ve genlik KÜÇÜK (2B'de 7px):
  çocukta bütün sayfayı sarsmak yazıyı okunmaz yapıyor, mide bulandırıyor.
- ⚠️ **DONMA KARESİ 60-80 ms** (`createHitstop`, Vlambeer): vuruş anında oyun
  durur — bu minik sürtünme "bu ÖNEMLİYDİ" diyor. Çocukta üst sınır 0.1 sn
  (uzun donmayı "takıldı" sanıyor). ⚠️ **SIRA**: `sarsinti.guncelle(gerçekDt)`
  ÖNCE, `step(hitstop.suz(dt))` SONRA — donmada sarsıntı da donarsa ekran
  "kilitlendi" gibi görünür ve etki tamamen kaybolur.
- ⚠️ **3B'de SARSINTI TAKİPTEN SONRA EKLENİR**: kamera `lerp`/`damp` ile
  hedefe çekiliyor; sarsıntıyı önce yazarsan bir sonraki karede yumuşatma
  onu geri emiyor ve ekranda hiçbir şey görünmüyor.
- ⚠️ **CSS ANİMASYONU AYNI SINIFLA YENİDEN TETİKLENMEZ** — `data-` özniteliği
  değiştirmek de yetmez. `key` değiştirilir (Yılan'ın başı, Uçan Kuş'un
  çırpışı, Uzay Savaşı'nın namlu parlaması böyle çalışıyor).
- ⚠️ **MACERA'DA ZIPLAMA ARTIK ASİMETRİK** (Mario/Celeste): çıkışta normal,
  TEPEDE 0.55× (asılı kalma), İNİŞTE 2×. Sekmeli zaman (0.1 sn) ve tampon
  (0.12 sn) zaten vardı. ⚠️ Bölüm tasarımı bozulmasın diye ÖLÇÜLDÜ
  (`tools/perf/zipla.mjs`): tepe 113.3→116.9 px, havada 0.692→0.737 sn,
  yatay atlama 173→184 px, tepede asılı kalma 0.138→0.250 sn — ÜÇÜ DE
  BÜYÜDÜ, hiçbir blok ulaşılmaz olmuyor. (Elle hesap "havada kalma kısalır"
  demişti, YANLIŞTI: apex çarpanı inişin ilk bölümünü de yavaşlatıyor.)
- ⚠️ **EZİLME-UZAMA HACMİ KORUR** (`ezilmeUzama`, sx·sy ≈ 1) ve ölçek AYAKTAN
  uygulanır — tepeden ölçeklenen karakter zemine gömülüyor.
- ⚠️ **HIZ HİSSİ GÖRÜNTÜDEN GELİR**: Koşusu 13→24 birime hızlanıyordu ama
  kamera hep aynı açıyla bakıyordu. Artık görüş açısı (FOV) hızla açılıyor
  (64°→73°), çarpmada travmayla BÜZÜLÜYOR. Partisi ve Yarışı'nda da aynı.
  ⚠️ 9°'den fazlası küçük ekranda harfleri kenara itip okunmaz yapıyor.
  ⚠️ **KOŞUSU'NDA KAMERA YANAL TAKİP ETMEZ ve ASLA YATMAZ** (kullanıcı
  tespiti: "sağa sola giderken kameranın oynaması gözü çok yoruyor"). İki
  sebep: (1) göz hareketi sahnedeki SABİT referansa tutunarak çözüyor, kamera
  kayınca o referans kayboluyor; (2) ufuk eğilmesi (roll) en güçlü vestibüler
  çakışma ekseni — çakışma, simüle edilen hareketin karmaşıklığıyla artıyor.
  Yerine: karakterin kendi yatışı + gövde dönüşü + yanal esnemesi, kenar HIZ
  ÇİZGİLERİ (saf CSS/DOM, 3B sahneye çizim çağrısı eklemez, yalnız kenarlarda
  — ortada trenler ve harf panoları var), şerit/zıplama/kayma sesleri.
  Kalan tek kamera hareketi ÇARPMA sarsıntısı (kullanıcı onu beğendi) ve
  onun da DÖNME bileşeni Partisi/Yarışı dahil sıfırlandı.
  Bekçi: `gameFeelKapsam.test.ts` → "kamera konforu".
- Her oyunun mekanizması ayrı (tür tür seçildi): Macera ezilme+donma+sarsıntı,
  3B'ler FOV+sarsıntı, Uçan Kuş çırpış ezilmesi, Uzay Savaşı namlu parlaması +
  geri tepme, Balon gerçek patlama halkası, Match3 zincir rozeti, Hafıza
  eşleşme "pop"u / ıska sarsıntısı, Kutu Boşalt küçülerek patlayan kutu,
  Yapboz oturan parça, Quiz son 10 saniyede atan sayaç.
  Bekçi: `gameFeelKapsam.test.ts` (ÇAĞRI arar, import değil).


### Mobil his katmanı (Capacitor hedefli) — `docs/game-feel.md`
Her oyunun hangi oyuna benzediği, o türün imza teknikleri ve neyin BİLEREK
alınmadığı orada yazılı (Mario'nun kayganlığı, MK'nin drift kademeleri…).
- ⚠️ **`click` PARMAĞIN KALKMASINI BEKLER.** Ölçüm: oyun dosyalarında 69
  `onClick`'e karşı 19 `onPointerDown`; dokunmayla oynanan oyunların hiçbirinde
  `pointerdown` yoktu. İki kademeli çözüm: cevap SAYILMAYAN dokunuşlar
  (Hafıza kartı, Match3/Üçlü taşı, Yapboz parçası) → `onPointerDown`; cevap
  SAYILANLAR (balon, kutu, quiz şıkkı) → commit `click`te KALIR (kaydırırken
  kazara cevap verilmesin) ama `active:` basılma tepkisi eklendi — `:active`
  parmak değdiği an tetiklenir, JS beklemez. Bekçi: `mobilHis.test.ts`.
- ⚠️ **iOS'TA TİTREŞİM HİÇ ÇALIŞMIYORDU**: `navigator.vibrate` iOS Safari ve
  WebView'de YOK — bütün dokunsal katman iPhone'da sessizce kayboluyordu.
  `titresim.ts` artık katmanlı: (1) `window.Capacitor.Plugins.Haptics`
  (impact LIGHT/MEDIUM/HEAVY + notification SUCCESS/ERROR), (2) yoksa
  `navigator.vibrate`, (3) o da yoksa sessiz. ⚠️ **npm bağımlılığı YOK** —
  `purchases.ts` ile aynı köprü deseni; paket kurulu değilken 2. katmana
  düşer. Çağrı `void`: haptik sözünü beklemek kareye native köprü gecikmesi
  bindirir.
- ⚠️ **`prefers-reduced-motion` SAYGI GÖRÜR** (`hareketKatsayisi()`, 0.25):
  benzetim baş dönmesi insanların üçte birine kadarını etkiliyor ve FOV
  oynaması bilinen tetikleyici (Xbox erişilebilirlik kılavuzu). Travma
  sarsıntısı, üç 3B oyunun FOV'u ve DOM sarsıntısı kısılır — SIFIRLANMAZ,
  yoksa oyun "tepki vermiyor" hissi veriyor. Önbellek testte
  `__resetHareket()` ile atılır.
- Tür imzası olarak eklenenler: Yılan kareler ARASINDA kayar (ızgara yalnız
  mantık; `transform` geçişi, süre TIK SÜRESİYLE aynı kaynaktan), Match3'te
  düşen taşlar ALTTAN yukarı KADEMELİ gecikmeyle iner, Uzay Savaşı'nda namlu
  parlaması + geri tepme, Uçan Kuş'ta çırpış ezilmesi + "+1" izi, Balon
  şişerek patlar (eskiden `opacity-0`), Kutu Boşalt küçülerek patlar, Yapboz
  oturan parçayı poplar, Quiz son 5 sn'de saniyede bir TIK sesi çalar
  (Kahoot'un geri sayım müziğinin müziksiz karşılığı), Parti'de çarpma anında
  ezilme (Fall Guys: "paçavralığı kaybedersen mizahı kaybedersin").
