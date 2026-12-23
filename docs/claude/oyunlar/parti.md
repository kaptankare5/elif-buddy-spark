# Elifbâ Partisi

> Kök `CLAUDE.md`'den taşındı (10 Aralık 2026, metin değiştirilmeden). `PartyGame.tsx`'e dokunmadan önce oku; ayrıca `kapi-oyunlari.md`.

- "Elifbâ Partisi" (`PartyGame.tsx`, id "party"): **Fall Guys tarzı 3B engel
  parkuru**, 5 botla yarış, tam ekran + dikey + mobil kontroller. R3F DEĞİL,
  **düz three.js** (her karede ~40 hareketli gövde; React ağacına bağlamak
  gereksiz reconcile). Engeller: dönen çekiç, sallanan sarkaç, alçak dönen
  çubuk, yana kayan silindir, çamur. Şiddetsiz: değen karakter takla atıp
  yavaşlar, ölmez/elenmez; ağ yalnız yavaşlatır.
  - ⚠️ **EKSEN KURALI: yarış -Z yönünde koşulur.** Mantıksal `z` 0→len ARTAR
    ama sahneye hep `wz(z) = -z` ile yerleştirilir. Kamerayı +Z'ye baktırmak
    (parkuru +Z'de kurmak) three.js'te görüntüyü AYNALAR: harfler ters okunur,
    "sağ" tuşu ekranda sola gider. Yeni nesnenin z'sini ham koyma, `wz()` kullan;
    lokal +Z'de duran parçanın (çekiç kolu) mantıksal z'si TERS işaretlidir.
  - **10 bölüm** (`LEVELS` tablosu) + bölüm seçme ekranı (`phase: "levels"`);
    engeller reçeteden PROSEDÜREL dizilir. İlerleme `elifba-party-progress-v1`,
    test kilidi (1234) hepsini açar. Bölümü bitirmek sonrakini açar (derece
    şartı yok). Bitiş ekranında "Devamı gelecek" notu var.
  - **Soru kapıları seyrek**: kapılar parkurun iki ucuna YAYILIR ve aralarında
    `PROMPT_LEAD`'den (100 birim) fazla mesafe olmak ZORUNDA — yoksa bir kapıyı
    geçer geçmez sonrakinin sesi çalıp çocuk hiç nefes almıyor. Kapı sayısını
    artırırken `len`'i de artır (kabaca her 150 birime bir kapı).
    Kapı çevresindeki engelsiz pay ASİMETRİK: önü 48, arkası 12 birim
    (simetrik yapılınca kapılar arası tamamen boşalıyor).
  - **Soru sesi ERKEN çalar** (`PROMPT_LEAD` = 100 birim ≈ 9 sn) ve kapıya
    `PROMPT_REPEAT` (30) kalınca bir kez daha — kullanıcı şartı: 40 birimle
    (3.5 sn) çocuk "anca yetişiyordu", bilinmeyen harf + çocuk refleksi
    birleşince imkânsıza yakındı. Gate'teki `said` alanı iki çalmayı ayırır.
    Aynı anda yalnız SIRADAKİ kapı görünür (iki kapı üst üste görününce çocuk
    hangisine cevap vereceğini şaşırıyor).
  - **Kontrol hyper-casual**: canvas'ta parmağı basılı tutup KAYDIRINCA karakter
    parmağı takip eder (`ctrl.dragX`). Subway Surfers gibi "swipe = şerit atla"
    DEĞİL — hareket sürekli. Kaydırmadan kısa dokunuş (<260 ms) = zıpla.
    Düğmeler YÜZER (alt bara sabitlenirse parmak oraya takılıp kaydırma bozulur).
  - **Tek özel güç** (kullanıcı şartı): doğru kapı RASTGELE bir güç verir
    (🚀 roket · ⭐ süper zıplama · 🕸️ ağ · 🛡️ kalkan), slot tektir, yenisi
    eskisinin üstüne yazar. Tek düğmeyle kullanılır. **Güç ışıkla anlatılır**:
    kazanınca karakter parlar (`glowT`), etkinken gövde `emissive` + aura küresi
    + ekran kenarı parıltısı. emissive'i 0.4'ün üstüne çıkarma — karakterin
    kendi rengi kaybolur.
  - **Botlar kapıyı RASTGELE seçer** (kullanıcı şartı). Eskiden `skill`'e göre
    çoğunlukla doğruyu buluyorlardı; çocuk doğru cevap verse bile öne
    geçemiyordu. Bot `skill`'i artık yalnız ENGELDEN KAÇMA (`dodge`) içindir.
  - **Zıplama bir kaçış aracıdır**: normal zıplama tepe ≈4.3 birim, ⭐ kozu
    ≈13 birim. Her engelin `clear` eşiği var (çekiç 4.4, sarkaç 4.2, silindir
    2.4, çubuk 1.5) — üstünden geçilebilir.
  - ⚠️ **TAKLA SONRASI DOKUNULMAZLIK** (`graceT`, `GRACE_TIME` 1.2 sn):
    alçak dönen çubuk (spinner) sürekli döndüğü için çocuk bir kez
    takıldığında ÇIKAMIYORDU — takla 1 sn sürüyor, o sırada ne yön
    değiştirebiliyor ne ZIPLAYABİLİYOR (zıplama `hitT > 0` iken kapalı),
    2.4 birimlik geri itilme çubuğun 8.5 birimlik erişiminden çıkarmıyor.
    Üst üste 4-5 kez düşüyordu. Takladan sonra hiçbir engel çarpmaz;
    karakter yanıp sönerek bunu GÖSTERİR. ⚠️ Görünürlüğün TEK SAHİBİ
    kamera bloğudur — iki ayrı yerde `group.visible` atarsan biri ötekini
    ezer (bir kez oldu).
  - ⚠️ **YARIŞ 3-2-1 SAYIMIYLA BAŞLAR** (`geriSayim`, 3.2 sn): bölüm seçilir
    seçilmez koşuluyordu ve ilk kapının sorusu `step` içinde silahlanıp
    ekran boyanmadan çalıyordu (kullanıcı: "başlayınca ekran gelmeden ses
    geliyor"). Sayım `step`'i geciktirdiği için ses de kendiliğinden
    gecikiyor — ayrı bir ses erteleme koduna gerek yok. ⚠️ Sayım
    `ctrl.running` ile İZLENMEZ, ayrı `basladi` bayrağıyla izlenir:
    duraklatma da `running`'i kapatıyor, tek bayrakla sayım sırasında
    duraklatınca sayaç ilerleyip oyunu KENDİLİĞİNDEN başlatıyordu.
    ⚠️ Sahne sayımdan ÖNCE `yerlestir()` ile kurulur (Yarışı'ndaki
    `placeRacers()` tuzağının aynısı): yer/kamera yalnız `step()` içinde
    yazılıyordu, çocuk sayım boyunca BOŞ yola bakıyordu (ekran görüntüsüyle
    görüldü). Sayı ekranın ortasında değil YOLUN ÜSTÜNDE (`pt-[26vh]`) —
    tam ortada karakterin ve "Sen" etiketinin üzerine biniyordu.
    Bekçi: `gameFeelKapsam.test.ts` → "geri sayım (Parti)".
  - **Görünüm (13 Aralık 2026, Endless Mum'daki Kelime Partisi'nden taşındı; oynanış aynı)**: yol `_partiYol.ts`,
    engel görünüşü `_partiEngel.ts` (yer, hız, çarpışma, `clear` eşikleri PartyGame'de kalır), gök/ışık/sis temadan
    (`_partiTema.ts` → "IŞIK BÜTÇESİ": yarım küre + güneş × dikey pay ≈ π), yol kenarı SAKİN çayır `_partiCevre.ts`
    (palet `_partiCevrePalet.ts`, ağaç kalıpları `_partiCevreParca.ts`; bekçi `partiCevre.test.ts`). Yol kenarı süs
    dizisi (balon, fener, kardan adam, lolipop) KAPALI (`YOL_SUSU = false`); Kar dünyasında yalnız karlı çam ve buz
    sütunu var (süslü çam yok). Soru panoları sisten muaf (`fog: false`). DEV'de `?tema=<ad>` temayı zorlar.
  - **Karakterler kutudan kurulur ve VERİDİR** (`_partiKarakter.ts`, kadro `_partiKadro.ts`): oyuncu `lib/karakter.ts`
    seçiminden Mim (takke, yelek, uzun pantolon) ya da başörtülü Elif (`basortu` + `etek`; saç çizilmez, bacak etek
    renginde, salınım `ETEK_BACAK_SALINIM`). Botlarda kızlar başörtülü ve uzun etekli; kurucuda kol hep bileğe kadar,
    bacak hep giysi renginde (şort/kısa kol çizilemez). Maskot kedi bu uygulamada yok.
  - **DOLAP (15 Aralık 2026, Endless Mum'dan taşındı)**: oyuncunun kıyafeti `src/lib/dolap.ts`'ten (`oyuncuGorunusu`);
    sayfa `/oyunlar/dolap` (`src/pages/Dolap.tsx`), giriş YALNIZ Oyunlar sayfası ve Parti'nin başlangıç ekranı
    (`DolapDugmesi`; oyun sırasında yok). Parçalar öğrenilen harf/hece sayısıyla açılır (`ogrenilenKart.ts`: öğrenme
    anı yazılmış YA DA seviye 3+; yanlışla seviyesi inen kart sayılmaya devam eder, Veli Paneli'nin "Öğrenilen"
    kutusundan farkı bu); giymek BEDAVA, dokununca giyilir. Kıyafet ve örtü renkleri tenden (ve örtü saçtan) uzak. 🧕 Elif'te saç/saç rengi/şapka sekmesi yok, başörtüsü rengi
    var; Mim'de yalnız kısa saç, doğal renk, takke ve kasket. Kulaklık, pelerin, forma numarası yok. Dolaba girmemiş
    Mim dolaptan önceki görünüşüyle, Elif uzun tunikle koşar. Oyuncu bir bota iki bölgeden (baş, gövde, alt) benzerse o botun
    o bölgeleri boyanır; Elif varsayılandan farklı bir örtüyü bir rakip kızın örtüsüne yakın seçerse o kızın örtüsü
    (yalnız rengi) değişir (`partiBotlariAyir`; varsayılanda kadro aynı). Bekçi `dolap.test.ts`. DEV: `?karakter=mim|kiz`,
    `?ogrenilen=N`, `?dokum=1` (bütün parçalar).
  - 🧕 **ELİF'İN ÜÇ HÂLİ (kullanıcı, 23 Aralık 2026: *"İstersen 3 de olsun … İstediğini seçsin"*)**: uzun tunik (açılış, bileğe
    iner, pantolon yok), şalvarlı tunik, uzun etek; hepsi baştan açık. Eski kayıtta (sürümsüz) kıyafeti yazmayan ama dolabını
    açmış Elif yeşil elbisede kalır (`dolapKaydiCoz`). Küp Macerası paketi dolabın KOPYASIYLA derlenir (`macera-yeni`,
    `src/blok/elifba/`): kıyafet değişince orada da yenile ve paketi derle. Bekçiler `dolap.test.ts`, `ortunme.test.ts`.
  - Diğer tuzaklar: kamera oyuncunun ~17 birim gerisinde → geçilen kapı
    gizlenmeli, kameraya yakın yarışmacı `visible=false`; çekiç direği pivotun
    çocuğu OLMAYACAK (yoksa çekiçle döner); yüz düzlemi kapsülün DIŞINDA ve
    -Z'ye bakar; bot şeritleri orta şeridi (oyuncunun) boş bırakır.
