# Bahçe (3B blok adacık)

> Kök `CLAUDE.md`'den taşındı (10 Aralık 2026, metin değiştirilmeden). Kendiliğinden YÜKLENMEZ — kök CLAUDE.md'deki tabloya göre, bu alana dokunmadan önce oku.

### Bahçe (`Bahce.tsx`)
- ⚠️ **BAHÇE 3B BLOK ADACIK** (`_bahce3b.ts`, kullanıcı 4 Aralık 2026: "Minecraft gibi 3B olsun, içinde
  gezebilelim"). Düz three.js; her usta harf küp çiçek, L3 filiz, biten konu ağaç, ustalıkla kelebek. Sahne
  yalnız GÖSTERİR — içerik yine `buildGarden` ile SRS'ten türetilir, sahne hiçbir yere yazmaz.
  · Bütün küpler TEK `InstancedMesh` (667 çiçek × ~7 küp). Çiçeğin yeri öğe kimliğinin karmasından
    (`cicekHucreleri`, 900 hücre): aynı harf hep aynı yerde, iki çiçek üst üste binmez.
  · İki kip: genel bakış (ada ağır ağır döner, sürükleyince çevrilir) ve **Bahçede gez** (parmağın bastığı yer
    yön çubuğu; PC'de WASD/ok). Gezerken kamera yönü SABİT ve yüksekte; yürüme alanı ağaç halkasının içinde
    biter (kamera yaprağa gömülüyordu).
  · ⚠️ Açılma animasyonu GERÇEK süreyle sayılır (`zaman += min(dtHam, 0.25)`), fizik dt'siyle değil: 7 fps'lik
    önizlemede çiçekler dakikalarca açmıyordu. Çok çiçek birden açarsa toplam gecikme 3 sn ile sınırlı.
  · `?bahce=dolu` YALNIZ geliştirmede dolu bahçe gösterir (görsel denetim, kayda dokunmaz).
  ⚠️ **ÖDÜL EŞYALARI VE DÜZEN** (`lib/bahceDuzen.ts`, kullanıcı 8 Aralık 2026: "ödüllerden biri cami olsun… yerlerini
  değiştirebilsin, ama hiç uğraşmak istemiyorsa da güzel yerleşsin"). HANGİ eşyanın açık olduğu ustalaşılan harf
  sayısından TÜRETİLİR (`ODULLER` merdiveni: yol 2 · bank 5 · fener 8 · … · **cami 28** · … 170) — ayrı "kazanılan
  ödül" kaydı yok. Her eşyanın ELLE TASARLANMIŞ varsayılan yeri var (cami arkada, yol Mim'den camiye, şadırvan
  avluda, banklar yola dönük); çocuk "Düzenle" ile taşır/döndürürse YALNIZ taşıdığı eşya kaydedilir
  (`elifba-bahce-duzen-v1`, öğrenciye özel; seviyeye dokunmaz). Biten konu ağaçları da taşınabilir (`agac-N`).
  ⚠️ Katı eşyalar iç içe giremez, Mim'in doğduğu orta kare boş kalır; DÜZ eşyalar (yol, kaldırım) her şeyin altına
  girer. Kayıtlı yer artık uygun değilse eşya varsayılanına döner (`duzenUygula`). Çiçekler eşya izlerinin
  altına düşmez (`cicekHucreleri(tohum, ayrik)`) — eşya taşınınca bazı çiçekler yer değiştirir, bu kabul edildi.
  ⚠️ Gök Survival Academy'nin Derin Diyar gölgelendiricisinden (ufuk→tepe eğrisi + güneş hâlesi + pus), adacık
  gökte yüzer (katmanlı kaya, uzak adacıklar, bulut denizi). Gölge haritası `autoUpdate = false`: yalnız bir şey
  değişince çizilir; bu yüzden Mim ve kelebekler gölge düşürmez (yuvarlak gölge lekesi var).
  ⚠️ `.tus` sınıfı `position: relative` koyar — mutlak konumlu düğmeyi bir `div` ile sar (tam ekran düğmesi
  sol üste kaymıştı). Tam ekran: kutu `fixed inset-0` + tarayıcının kendi tam ekranı (iPhone'da yalnız kutu büyür).
  Geliştirmede `?evre=noon|morning|evening|night` saati zorlar.
  Bekçi: `bahce3b.test.ts`. Aşağıdaki `drawKid` notu eski 2B sahneye aittir; Mim artık blok model, palet aynı.
- ⚠️ **BAHÇEDEKİ ÇOCUK = ANA SAYFADAKİ MİM** (kullanıcı isteği: "bahçeye ana
  sayfadaki çocuğu ekle"). Eskiden turuncu tişörtlü, mavi şortlu BAŞKA bir
  çocuk çiziliyordu; iki ayrı çocuk çocuğun gözünde iki ayrı kişi demek.
  `drawKid` artık `components/Buddy.tsx`'in kanvas karşılığı — zümrüt yelek,
  altın şeritli takke, aynı palet, kırpan gözler, sulama kabı.
  ⚠️ SVG üste BİNDİRİLMEDİ: Mim sahnenin İÇİNDE (çimenin üstünde, gölgesiyle,
  gece/gündüz ışığıyla) durmalı; bindirilmiş bir SVG sahneye ait görünmez.
