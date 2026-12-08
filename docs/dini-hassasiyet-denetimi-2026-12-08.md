# Oyunlarda dinî hassasiyet denetimi (8 Aralık 2026)

Salt okuma denetimi; hiçbir oyun değiştirilmedi. Kod okunarak yapıldı, oyunlar çalıştırılıp
gözle doğrulanmadı (belirsizler ayrıca işaretli).

Ölçüt: Elifbâ harfi (Kur'an yazısı) **ayak altında / yerde** mi, **kırılıyor, vuruluyor,
patlatılıyor, yeniyor** mu? Havada/kartta durup çocuğun DOKUNDUĞU harf sorunsuz sayıldı.
Ayrıca: domuz, köpek, alkol, kumar, büyü, müzik/çalgı, dövüş, caminin kullanımı.

## YÜKSEK — harfe doğrudan zarar

| Oyun | Ne oluyor | Yer | En sade çözüm |
|---|---|---|---|
| **Survival Academy** (yeni) | Harf kartı ağaç gövdesine ve DİNAMİT bloğuna yapışıyor, kazmayla KIRILIYOR; doğru kart = "büyük patlama". Kart TNT'nin üst yüzüne de konabiliyor (yere yatık harf). | `SurvivalAcademy.tsx:185-186`, derlenmiş paket `class T4` | Soruyu oyun içi plakadan çıkarıp ekrandaki karta taşımak ya da Elifbâ sorusunu bu oyunda kapatmak |
| **Uzay Savaşı** | Çocuk harf kartına ateş ediyor; gemi harfe çarpınca can gidiyor | `RunnerGame.tsx` ~700-790 | Ateş yerine gemiyle harfi "yakala" |
| **Yılan** | Harf YEM; yılan harfi yiyip uzuyor | `SnakeGame.tsx` ~387-420 | Yem meyve/yıldız olsun; harfe yalnız "ulaşsın", yutmasın |
| **Balon** | Harf balonun içinde, dokununca balon PATLIYOR (parça saçılıyor, ad "Balon Patlatma") | `BalloonGame.tsx` ~164-191, 380-440 | Patlama yerine balon yakalanıp süzülsün |

## ORTA

| Oyun | Ne oluyor | Yer | Çözüm |
|---|---|---|---|
| **Harf Çiftliği** (yeni) — kelime dövüşü | "Doğru resmin kafasına zıpla!": harf, taşçığın başının üstünde; çocuk taşıyanın kafasına basarak cevaplıyor. Normal oyunda maden 2. kattan itibaren çıkıyor. | `CiftlikGame.tsx:5902`, `_ciftlikMetin3.ts:63` | Dövüş sorusunu kapat (maden sorusu zaten köstebekte) |
| **Harf Çiftliği** — altın elma tablası | Harf direkte havada ama cevap yerdeki diske BASARAK veriliyor | `_ciftlikSahne.ts:5653-5690` | Cevabı ekrandaki şık paneline taşı |
| Kutu Boşalt | Doğru cevapta harfli kutu "küçülerek patlıyor" | `SorterGame.tsx` ~348 | Patlama yerine yumuşak sönme |
| Match3 / Üçlü Eşle | Harfli taşlar eşleşince patlıyor | `Match3Game.tsx`, `TripleMatchGame.tsx` | Patlama sesi/parçacığı çıkar, taşlar toplanıp kaybolsun |
| Elif Ba Macerası | Harfler "para" gibi toplanıyor (çoğu havada); bulut savaşında harf kabarcığı ışık topuna dönüşüp buluta FIRLATILIYOR | `PlatformGame.tsx` 1689-1760, ~2150-2200 | Harfi fırlatılan nesne olmaktan çıkar |
| Elif Ba Macerası — cami | Bölüm sonu hedefi cami kapısı, üstüne konfeti | `PlatformGame.tsx` 1116-1180, 2395-2430 | Karar sizin: hedefi nötr kapı/bayrak yapmak ya da öyle bırakmak |
| Yapboz | Havuzda Arapça harf varsa glif parçalanıp karıştırılıyor (≤2 karakterlik öğeler giriyor, yani harf ve hece de giriyor) | `PuzzleGame.tsx:87` | Yapbozda yalnız resim |
| Survival Academy | Kılıç, silah, canavar, TNT; savaş ağırlıklı — "şiddetsiz tasarım" ilkesiyle çelişiyor | derlenmiş paket | Barışçıl kip ya da oyunu kaldırmak |
| Survival Academy | **Domuz** dolaşıyor, "Çiğ/Pişmiş Domuz Eti" eşyası var | derlenmiş paket | Kaynaktan çıkarıp yeniden derlemek gerekiyor (kaynak klasörü bu bilgisayarda yok) |
| Harf Çiftliği | Evcil **köpek** seçilebiliyor, evin içine kadar peşinden geliyor | `_ciftlikMantik.ts:269-273`, `CiftlikGame.tsx:7404-7452` | Evcil listesinden köpeği çıkar (kedi kalsın) |

## DÜŞÜK

- Uçan Kuş: kuş harf kutusuna "çarparak" cevap veriyor; harf kırılmıyor.
- Harf Çiftliği: piyano dekoru melodi çalıyor, müzik ayarına bağlı değil (`CiftlikGame.tsx:712, 4211`);
  🎃 "Hasat Şenliği" (Cadılar Bayramı çağrışımı), 🍹 limonata (kokteyl çağrışımı), pıtırcık "dansı",
  çoban köpeği ve kurt (dışarıda çalışan köpek). `_ciftlikMuzik.ts` başındaki yorum "varsayılan AÇIK"
  diyor, kod KAPALI — yorum yanlış.
- Survival Academy: rün tezgâhı, simya kazanı, "Gök Sunağı" (büyü sözcüğü yok); müzik varsayılanı
  büyük olasılıkla kapalı, dinleyerek doğrulanmadı.
- Kuyruk Atölyesi: harflere göz ve ağız çiziliyor; bazı aileler Kur'an harfini canlı gibi çizmeyi
  sakıncalı bulabilir.
- Harf Bahçem 3B: harf yazısı YOK (çiçekler renkli küp). Cami döndürülebiliyor (yan/ters durabilir);
  istenirse caminin dönüşü kilitlenir.

## Temiz bulunanlar

Koşusu, Partisi, Yarışı (panolar dik, geçince saydamlaşıyor, yola yatık harf yok) · Hafıza · Hızlı Quiz ·
Çiftlik'te köstebek sorusu, şık paneli, hasat ve hayvan soruları (kart havada) · Çiftlik'te hamam kapalı
(ölü kod), domuz/alkol/kumar/büyü yok · Macera canavarları güvercine dönüşüyor · `gameMusic.ts`
varsayılan kapalı · Bahçe'de müzik/yazı/domuz/silah yok.

## Doğrulanmayanlar

- Match3/Üçlü Eşle'de taşın üstünde gerçekten Arapça glif mi çiziliyor (büyük olasılıkla evet).
- Survival Academy'de kartın hangi yüze geldiği ve dokunarak da kırılıp kırılamadığı; domuzun gerçekten doğup doğmadığı.
- Çiftlik insan karakterlerinin kıyafetleri gözle incelenmedi.

## Yeni oyunlar için kontrol listesi (öneri)

1. Harf/hece/ayet ayak altında, yerde, zeminde yazılı durmaz; üstüne basılmaz, zıplanmaz.
2. Harf kırılmaz, vurulmaz, ateş edilmez, patlatılmaz, yenmez, fırlatılmaz, araçla ezilmez.
3. Cevap harfe DOKUNARAK ya da ekrandaki şıkla verilir; harfi taşıyan nesneye zarar vermek cevap olmaz.
4. Domuz, alkol, kumar/şans çarkı, büyü/dilek/tılsım, haç/Noel/Cadılar Bayramı, put yok.
5. Müzik ve çalgı sesi varsayılan kapalı; efekt sesi melodik olmaz.
6. Dövüş/öldürme yok; "düşman" ışıkla güvercine döner.
7. Cami ve dinî mekânlar oyun mekaniğinin nesnesi olmaz (çarpılmaz, yıkılmaz, ters çevrilmez).
