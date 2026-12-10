# Partisi + Yarışı ortak: geri sayım, kapı soruları, çözünürlük

> Kök `CLAUDE.md`'den taşındı (10 Aralık 2026, metin değiştirilmeden). Parti ya da Yarışı'na dokunmadan önce oku.

- ⚠️ **YARIŞ BAŞLANGIÇ SESİ İKİ SESTİR** (`sfx("sayim")` / `sfx("start")`,
  juice.ts): motor sporlarının evrensel deseni — **aynı perdede üç tik,
  sonra daha TİZ ve UZUN bir işaret**. Sayımda perde kasten DEĞİŞMEZ;
  yükselen bir sayım son notayı sıradanlaştırır, "başla"nın farklı olduğu
  ancak öncekiler tekdüze olunca anlaşılır. Tikin altındaki 180 Hz'lik
  vuruş telefon hoparlörü içindir (ince bir bip küçük hoparlörde cılız
  kalıyor). Sesi "geri sayım" değil "YARIŞ geri sayımı" yapan şey
  **motor**: `motor()` (audio.ts) perdesi KAYAN testere dalgasını perdeyi
  takip eden rezonanslı süzgeçten geçirir, iki osilatör hafif detonedir
  (vuru = hırıltı). Tikte kısık bir gaz blibi (88→132 Hz), başlangıçta
  kalkış (110→460 Hz) + lastik cıyaklaması (yüksek Q'lu `gurultu`).
  Bekçi: `yarisSesi.test.ts` — sahte AudioContext kurup GERÇEKTEN hangi
  osilatörün hangi perdede açıldığını ölçer (dizgi eşleştirmesi değil).
- ⚠️ **GERİ SAYIM SAYACI KELEPÇESİZ SÜREYİ KULLANIR** (Yarışı): fizik dt'si
  `DT_MAX` (0.05) ile kırpılıyor — arka plandan dönüşte tünelleme olmasın
  diye. Sayacı onunla beslemek 20 fps'in ALTINDAKİ cihazda geri sayımı
  YAVAŞLATIYOR: ölçüldü (`tools/perf/sesZaman.mjs`, ~10 fps) tikler 1.0 sn
  yerine 2.0 sn arayla çaldı, "3-2-1" 3.2 yerine **5.8 sn** sürdü.
  `cd -= Math.min(0.5, dtRaw)` — 0.5 tavanı arka plandan dönüşte sayımın
  tek karede bitmesini engeller. (Partisi'nde aynı kalıp duruyor.)
- ⚠️ **UYARLANIR ÇÖZÜNÜRLÜK** (`_perf.ts`, Partisi + Yarışı): Capacitor/
  WebView'de en pahalı şey üçgen değil DOLDURULAN PİKSEL. 2026 telefonlarında
  dpr 2.6-3.5; sabit `setPixelRatio(2)` ile 412×880 ekran 1.45 MP olarak
  çizilir, üstüne PCFSoft gölge + antialias binince kare 16 ms'i aşar.
  `createAdaptiveResolution` kare süresini ÖLÇER (cihaz sınıfı tahmin etmez):
  >22 ms ise oranı 0.25 düşürür, <13 ms ise yükseltir, [1, 2] arası.
- **Yarış süresi**: 3 tur × büyütülmüş pist ≈ 2-2.5 dk (kullanıcı şartı
  "birkaç dakika araba kullansınlar"). Tur sayısı BEDAVA süredir (aynı
  geometri tekrar dönülür); pisti büyütmek yalnız yol şeridinin üçgenini
  artırır (tek mesh). Ölçüm: pist %43 uzayıp turlar 2→3 olunca (toplam
  mesafe ×2.1) çizim çağrısı 216→234, üçgen 46k→51k. Dekor SAMPLES'a bağlı
  olduğu için uzunlukla artmaz.
- **Soru sesi kapı başına TEK KEZ** çalar (Partisi ve Yarışı) — otomatik
  tekrar YOK; kullanıcı şartı: aynı soruyu iki kez sormak (biri uzakta, biri
  kapıya yakın) rahatsız ediyor. Tekrar dinlemek "Hangi kapı? — dinle"
  bandına dokunmakla olur.
- ⚠️ **KAPILAR EĞRİLİĞE GÖRE YERLEŞİR (Yarışı).** Pist boyunca EŞİT bölmek
  kapıyı VİRAJ ÇIKIŞINA düşürebiliyor: çocuk virajı alıyor, şıkları ancak
  ~1 sn kala görüyor. Ölçüm (Yıldız Vadisi 2. kapı, eşit bölmeyle s=420):
  yaklaşımın son 70 biriminde κ=0.019 — pistin en sert virajının %45'i,
  bütün pistlerdeki en kötü değer. Artık kapılar eşit noktadan ±%15 kayarak
  yaklaşımı EN DÜZ yerlere BİRLİKTE yerleştirilir; kapı aralığı eşit aralığın
  %78'inin altına inemez ve ilk 110 birim boş kalır. Sonuç: her pistte her
  kapının yaklaşım κ'sı ≤0.0102 (Yıldız 2. kapı 0.0190→0.0102).
  ⚠️ Ortak arama ŞART — kapılar tek tek en düze kaçınca aralıklar bozuluyor
  (bir denemede 100 birime düşmüştü). Aralık kontrolü de SIRALI dizide
  yapılmalı: pencere sarmalanınca kapılar sıra değiştirip iki kapı 4 birim
  aralığa düştüğü hâlde kontrol "geçti" diyordu.
- ⚠️ **Dekor kapı YAKLAŞIMINA konmaz** (`inGateSight`, 100 birim): 15-31 birim
  yanda duran ~10 birim boyundaki ağaç, virajın içinde kalınca kapıyı tam
  olarak gizliyordu ("viraja girmeden bir yer var, orada da ağaç var").
- ⚠️ **KAPI ARASI NEFES PAYI = kapı aralığı − PROMPT_LEAD.** Bu pay geri
  bildirim melodisinden (~0.65 sn) belirgin biçimde büyük olmalı, yoksa
  sıradaki sorunun sesi geçilen kapının "doğru/yanlış" sesiyle AYNI ANDA
  çalar ve duyulmaz — çocuk için soru hiç sorulmamış olur ("2. harfte ses
  gelmedi, sadece şıklar vardı"). Yarışı'nda pist halka ve kapılar eşit
  bölündüğü için pay pistten piste değişiyordu: Bahçe 366−260=106 (3.5 sn),
  **Çöl 242−260 = NEGATİF**, **Yıldız 280−260=20 (0.7 sn)**. Çözüm
  `PROMPT_GAP` (1.6 sn): kapı cevaplandıktan sonra sıradaki soru bu süre
  dolmadan çalmaz; `nextD < 80` emniyeti bekleme yüzünden sorunun
  ATLANMAMASINI garanti eder. Partisi'nde pay en dar bölümde bile 4.1 sn
  (10. bölüm) olduğu için orada gerekmedi — yeni bölüm/pist eklerken bu
  payı hesapla.
- ⚠️ **SORU "SORULDU" SAYILMASI SESİN GERÇEKTEN ÇALMASINA BAĞLI.** `playItem`
  artık `onFail` alıyor: `play()` reddedilirse (mobil WebView'de olur) ya da
  dosya hatası yüzünden robotik TTS'e düşülürse haber veriyor. Kapı bunu
  duyunca `said`'i sıfırlıyor ve bir kez daha deniyor (en fazla 2). Bu "iki
  kez sormak" DEĞİL — kullanıcı onu istemedi — "bir kez gerçekten sorabilmek".
  Eskiden `said = 1` iyimser konuluyordu: ses çalmasa bile soru sorulmuş
  sayılıp bir daha hiç sorulmuyordu. Kapı silahlanınca `preloadItems([target])`
  ile mp3 önden indiriliyor (yavaş bağlantıda ses kapıdan sonra geliyordu).
- ⚠️ **KAPI SORUSU SIRASI GELİNCE DAĞITILIR** (`armGate`, Partisi + Yarışı).
  Bölüm/yarış kurulurken bütün kapılara birden soru dağıtılamaz: aralarında
  hiç cevap kaydedilmediği için SRS durumu değişmez ve `pickNextGameItem` her
  çağrıda müfredatın ilk görülmemiş harfini (Elif) döndürür → çocuk bütün
  bölüm boyunca tek harf görür. Aynı sebeple **cevap kaydı, sıradaki kapının
  seçilmesinden ÖNCE** gelmeli: Yarışı'nda pist halka olduğu için kapı geçilen
  KAREDE, o kapı `done` işaretlenmeden sıradaki kapı "en yakın" seçilip
  silahlanıyordu (Partisi'nde `find(!done)` dizi sırasıyla baktığı için sorun
  çıkmıyor). Regresyon testi: `src/test/gameGates.test.ts`.
