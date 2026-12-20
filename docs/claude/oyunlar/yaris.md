# Elifbâ Yarışı

> Kök `CLAUDE.md`'den taşındı (10 Aralık 2026, metin değiştirilmeden). `KartGame.tsx`'e dokunmadan önce oku; ayrıca `kapi-oyunlari.md`.

- "Elifbâ Yarışı" (`KartGame.tsx`, id "kart"): **Mario Kart tarzı 3B kart
  yarışı**, 3 pist × 2 tur, 5 bot. Partisi'nden AYRI oyun: orası düz koridorda
  koşu, burası VİRAJ ALMA — pist bir eğri (spline), çime çıkmak yavaşlatır,
  viraja hızlı girmek savurur.
  - ⚠️ **PİST BİR EĞRİDİR**: oyun mantığı iki sayıyla çalışır — `s` (pist
    boyunca mesafe) ve `u` (ortadan yanal sapma). Dünya konumu her karede
    `worldAt(s,u)` ile eğriden hesaplanır. Çarpışma/bot/kapı mantığı düz bir
    koridordaymış gibi basit kalır. Eğri `getSpacedPoints` ile örneklenip
    LOOKUP tablosuna alınır (`getPointAt` her karede çağrılırsa pahalı) —
    eşit aralıklı örnekleme şart, parametrik olursa virajda hız dalgalanır.
  - ⚠️ **`Object3D.lookAt` yerel +Z'yi hedefe çevirir** (KAMERA ve IŞIK'ta −Z!).
    Bu yüzden kart modelinin ÖNÜ +Z'dedir (nose +2.1, spoiler −1.85); model
    −Z'ye bakacak şekilde kurulunca araç bütün yarışı geri geri gidiyordu.
    Aynı sebeple kapı grubu `lookAt(GERİYE)` döner — ileriye baktırılınca pano
    ön yüzü çocuktan uzağa bakıp harfler AYNALANIYOR ve şeritler ters
    sıralanıyordu. `flatOnTrack`'te düzlem `rotation.z = π` alır, yoksa yerdeki
    ok deseninin "yukarısı" geriyi gösterir.
  - ⚠️ **u'nun İŞARETİ**: `normals = UP × teğet` ama ileri bakan sürücünün
    SAĞI `teğet × UP = −normal`'dir. Bu yüzden `worldAt` u'yu **negatif**
    işaretle uygular (`addScaledVector(normal, -u)`) → u pozitif = SAĞ.
    Düzeltilmeden önce parmağı sağa kaydırınca araç sola gidiyordu.
  - Pist KAPALI: `s` sarmalanır (`wrapS`), mesafe karşılaştırmaları iki yönden
    ölçülüp küçüğü alınmalı, yoksa bitiş çizgisi civarında çarpışma kaçar.
  - Araç yerleştirme `placeRacers()` ile AYRI: yalnız `step()` içinde kalırsa
    geri sayım boyunca bütün araçlar sahnenin merkezinde üst üste durur.
  - **Yol düzlemine yatık nesne** (bitiş çizgisi, hız rampası) için `flatOnTrack`
    kullan: grup lookAt ile teğete döner, düzlem grubun İÇİNDE yatırılır.
    Aynı nesnede `rotation.x` + `rotation.z` vermek Euler sırası yüzünden
    nesneyi eğriltiyor.
  - Kapı grubu `lookAt(ileri)` ile döner → grubun yerel **+X = -normal**,
    bu yüzden pano yanal konumu `-laneU(i)`. (Ters kurulunca harf aynalanır.)
  - Görüntü kalitesi: `ACESFilmicToneMapping` + sRGB çıkış + PCFSoft gölge +
    `MeshStandardMaterial` + gradyan gökyüzü kubbesi (ShaderMaterial).
    Gölge kamerası aracı takip eder (tüm pisti kapsayamaz, çözünürlük erir).
  - Çime çıkan oyuncu yavaşça asfalta itilir (`|u| > roadHalf` iken) — küçük
    çocuk pistin dışında takılıp kalmasın; ceza yavaşlık, kilitlenme değil.
  - Şiddetsiz: muz yalnız KAYDIRIR, yıldız yalnız korur. Güçler tek slot ve
    rastgele (🍄 turbo · ⭐ yıldız · 🍌 muz · 🪶 tüy), Partisi'yle aynı kural.
  - ⚠️ **TEKERLEK ÜÇ KATLI KURULUR** (`body → hub → wheel`, ölçüm
    `tools/perf/teker.mjs`). Kullanıcı "sağa sola gidince ön tekerler
    havadaymış gibi" dedi; ÖLÇÜLDÜ: tam savrulmada aks yataydan **35.5°**
    kalkıyor, tekerlek yerden **0.373 birim** (yarıçapının %60'ı)
    yükseliyordu. İKİ AYRI kusur aynı görüntüyü veriyordu:
    (1) **gövde eğimi tekerleği de yatırıyordu** — gerçek araçta gövde
    süspansiyon üzerinde yatar, lastik YERDE kalır; eğim artık `shell`
    düğümünde, tekerlekler `body`nin doğrudan çocuğu.
    (2) **yuvarlanma (X) ile direksiyon (Y) AYNI Euler'deydi** — three.js
    "XYZ" sırasında matris Rx·Ry olur, yani sürekli büyüyen yuvarlanma açısı
    direksiyon EKSENİNİ devirir (Unity forumlarındaki klasik "ön teker
    gimbal" sorunu). Artık göbek yalnız Y, çocuğu olan tekerlek yalnız X.
    Yeni değerler: aks eğimi **0°**, yerden açıklık **0**.
  - ⚠️ **DİREKSİYON AÇISI İKİ KAYNAĞIN TOPLAMI**: (a) sürüş girdisi
    (`drift × STEER_INPUT`, arcade payı — çocuk sağa basınca teker görünür
    biçimde sağa döner), (b) **pistin kavisi**, bisiklet modeliyle
    δ = atan(L·κ). (b) olmadan uzun virajda `drift` sıfır olduğu için teker
    DÜMDÜZ kalıyordu, oysa araç dönüyor. κ, pist boyunca iki kirişin
    arasındaki açıdan ölçülür — **dt gerektirmez**, geri sayımda da doğru.
    Üstüne **Ackermann**: iç teker daha küçük yayı çizdiği için daha çok
    döner (cot δ_dış = cot δ_iç + iz/dingil; iz 2.5, dingil 2.6 → 24°
    ortalamada iç 29.6° · dış 20.2°). Sürücünün elindeki direksiyon da döner.
  - ⚠️ **JANTTA DESEN OLMAZSA DÖNÜŞ GÖRÜNMEZ** (`hubTexture`): lastik de
    göbek de düz silindir, yani dönme eksenine göre TAM SİMETRİK — kod her
    karede döndürüyordu, ekranda hiçbir şey değişmiyordu. Doku PAYLAŞILIR,
    çizim çağrısı artmaz (ölçüldü: 185 çizim / 47.9k üçgen — eskisiyle
    AYNI). ⚠️ Desenin simetri derecesi **strobe sınırını** belirler: `n`
    kollu göbek karede π/n'den fazla dönerse zamansal örtüşmeye girer ve
    tekerlek GERİYE dönüyormuş gibi görünür (wagon-wheel etkisi). Görsel
    açısal hız bu yüzden `π/(HUB_SPOKES·dt)` ile kelepçelenir — dt'ye bağlı
    olduğu için 30 fps'lik cihazda kendiliğinden daha sıkı. Yuvarlanma
    ω = v/yarıçap (arka teker büyük → yavaş döner) ve **dt ile** çarpılır;
    eski sabit `* 0.016` 120 Hz telefonda tekerleği iki kat hızlı
    döndürüyordu. Bekçi: `gameFeelKapsam.test.ts` → "tekerlek (Yarışı)".
  - Botların sürücüsü KUTULARDAN kurulu oyuncak figür (`_kartModel.ts` → `kartKabugu`; Minecraft kutu gövdesi, tek
    32×16 atlas, köşe rengi: kart + sürücü TEK geometri, yarışçı başına tek çizim): iri kafa (figür boyunun ~yarısı),
    ön yüzüne dokuyla çizilmiş sevimli yüz, AÇIK kask (kapalı vizör camı YOK — eski küre modelde kaskın çevresini saran
    cam arkadan bakınca çocuğa dönük görünüp sürücü geri bakıyor sanılıyordu), kulaklık + ponpon (kamera hep arkada,
    sevimlilik arkadan okunmalı), tulum aracın AÇIK tonu (aynı renk olunca gövde kaportaya karışıyor). Bu kasklı figür
    artık YALNIZ BOTLARDA (aşağıdaki madde).
  - ⚠️ **Oyuncunun kartını oyuncunun KENDİ karakteri sürer** (Endless Mum'da kullanıcı, 20 Aralık 2026: *"arabayı
    kullanan bizim karakter olsun ya. Rastgele karakterler değil de."*; 21 Aralık'ta "aynı düzeltmeleri aynen Elif
    Ba'ya da yap"): Mim ya da başörtülü Elif, dolaptaki kıyafetiyle. Görünüş Parti'yle AYNI işlevden gelir
    (`oyuncuKarakteri()`, `lib/dolap.ts`); Parti'nin kurucusu oturtulup kartın geometrisine katılır (`oyuncuKabugu`,
    `_kartSurucu.ts`), ayrı çizim çağrısı yok. Etekli Elif oturunca etek kucağı örter (ayakta duran etek koltuğu
    deliyordu). Direksiyon göğsün hemen önünde, yüzü sürücüye dönük (*"Bu bisiklet değil ki. Direksiyon senin önünde
    olur, sana doğru eğimli olur."*, 21 Aralık 2026); eller simitte; başörtüsüne girmesin diye Endless Mum'dakinden
    0.05 önde. Bekçi `kartSurucu.test.ts`.
  - ⚠️ **Ateş ve duman iki kaynaktan SIRAYLA çıkar** (iki egzoz, iki arka teker): sıra YARIŞÇI ve EFEKT TÜRÜ başına
    tutulur (`surusParcaciklari`, `_kartEfekt.ts`). Önce sıra her çağrıda baştan başlıyordu (`n % 2`, alev hep aynı
    borudan), sonra bütün yarışçı ve efektler tek ortak sayacı paylaştı (aynı karede iki efekt yayan yarışçıda her
    efekt tek yana kilitleniyordu). Bekçi `kartParcacik.test.ts`.
  - Yolun iki yanında beyaz KENAR ÇİZGİSİ (asfalt/kerb sınırı) — hız yaparken
    pistin sınırı yoksa okunmuyor. ⚠️ `buildRibbon` kenarları küçükten büyüğe
    sıralar: ters verilirse (sol taraf −11 → −12.6) üçgen sarımı döner, normal
    aşağı bakar ve şerit YALNIZ BİR TARAFTA görünür.
  - Rakip gizleme ölçütü KAMERAYA MESAFE (< 5 birim); "oyuncunun gerisindeki
    herkes" denince geçilen rakip daha yanı başındayken yok oluyordu.
  - Yarış ekranında sol üstte ÇIKIŞ (X) düğmesi var — yoksa çocuk yarışın
    ortasında oyunlara dönemiyor.
  - `_letterTexture.ts` ortak: harf panosu / isim etiketi / sevimli yüz /
    emoji dokusu. Partisi de bunu kullanır — harfi panoya sığdırma ve yüz
    çizimi tek yerde.
