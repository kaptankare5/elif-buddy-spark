# Elif Ba'yı App Store'a koymak (adım adım)

Mac gerekmez: uygulama Codemagic'te derlenir, TestFlight'a oradan gider. Denemek için bir iPhone yeter (arkadaşınınki
olur). Buradaki adımları sen yaparsın; kod tarafı bu dalda (`apple-hazirlik`) hazır.

**Önce Endless Mum'u bitir.** Apple üyeliği, giriş anahtarı ve Supabase ayarı iki uygulamada ORTAK; Endless Mum'un
`docs/apple-yayin.md` belgesindeki adımları yaptıysan burada yarısı hazırdır. Elif Ba'da ödeme olmadığı için RevenueCat,
abonelik ve "Paid Apps" anlaşması YOK.

Sıra: Apple kimliği → Supabase → App Store Connect → Codemagic → TestFlight → inceleme.

---

## 1. Apple Developer

Üyelik (yıllık, gerçek para) bir kez alınır, iki uygulamaya da yeter: https://developer.apple.com/programs/

https://developer.apple.com/account/resources/identifiers → **App ID** ekle:

1. Tür "App", açıklama `Elif Ba`, Bundle ID **`com.elifmim.app`** (Android'dekiyle aynı).
2. "Capabilities" listesinde **Sign in with Apple**'ı işaretle → Edit → **Group with an existing primary App ID** →
   `com.endlessmum.app`. (Böylece iki uygulama Apple'da tek grup sayılır; hesap zaten ortak.)

Yeni Services ID ve yeni giriş anahtarı (`.p8`) AÇMA: giriş Endless Mum için açılan Services ID ile çalışır. İkinci bir
kimlik açılırsa Supabase'e yazılamaz (tek anahtar yeri var) ve hesap silinince Apple yetkisi geri alınamaz.

## 2. Supabase (proje `oyunlar-ortak`)

1. Authentication → Providers → **Apple** Endless Mum için açıldıysa burada yapılacak bir şey yok. Açılmadıysa
   Endless Mum belgesinin 2. ve 3. bölümü. (Oradaki gizli anahtar 6 ayda bir yenilenir; yenilenmezse iki uygulamada
   birden Apple girişi durur.)
2. Authentication → URL Configuration → **Redirect URLs** listesine ekle: `com.elifmim.app://auth/callback`
   (Android uygulamasındaki Google girişi de bunu ister; varsa dokunma).
3. Hesap silinince Apple yetkisinin geri alınması: Endless Mum belgesinin 8. bölümündeki adımlar (tablo, dört gizli
   değer, `hesap-sil` işlevi). Ortaktır, bir kez yapılır. Yapılmadıysa giriş ve silme yine çalışır, yalnız Apple yetkisi
   geri alınmaz; Apple bunu incelemede sorabilir.

## 3. App Store Connect

https://appstoreconnect.apple.com → Apps → "+" → New App:

- Platform iOS, dil Türkçe, Bundle ID `com.elifmim.app`, SKU serbest (ör. `elifba-ios`), fiyat ücretsiz.
- **Ad:** App Store'da aynı adı iki uygulama kullanamaz; "Elif Ba" büyük olasılıkla alınmıştır. Alınmışsa mağaza adı için
  ör. `ElifMim: Elif Ba`. Telefondaki simgenin altında yine "Elif Ba" yazar.
- App Information → **Apple ID** (yalnız rakam) → not al, 4. adımda gerekecek.
- App Store Connect API anahtarı: Endless Mum için alınan anahtar bu uygulamaya da yeter, yenisini alma.

## 4. Codemagic

1. https://codemagic.io → depoyu ekle: `kaptankare5/elif-buddy-spark`. "codemagic.yaml" ile yapılandır'ı seç.
2. Uygulama → Environment variables → iki grup aç (ikisi de açılmazsa derleme başlamaz):

   Grup **`app_store_baglanti`** — dört değer de Endless Mum'dakiyle AYNI (hepsinde **Secure** işaretli):
   `APP_STORE_CONNECT_ISSUER_ID`, `APP_STORE_CONNECT_KEY_IDENTIFIER`, `APP_STORE_CONNECT_PRIVATE_KEY`,
   `CERTIFICATE_PRIVATE_KEY`. Sertifika anahtarını yeniden ÜRETME: Apple dağıtım sertifikası sayısını sınırlar.

   Grup **`elifba_ios`**:
   | Değişken | Değer |
   |---|---|
   | `APP_STORE_APPLE_ID` | 3. adımdaki Apple ID (yalnız rakam; gizli değil) |
   | `VITE_APPLE_GIRIS` | `ios` (YALNIZ 2. adım bittikten sonra ekle; önce eklenirse düğme görünür ama giriş hata verir) |

3. "Start new build" → dal `apple-hazirlik` (birleştikten sonra `main`) → **iOS → TestFlight**. Bitince App Store
   Connect'e kendiliğinden yüklenir; Apple'ın işlemesi biraz sürer. Derleme yalnız elle başlar.

## 5. TestFlight (arkadaşın iPhone'u)

App Store Connect → uygulama → TestFlight → External Testing → yeni grup → derlemeyi ekle → "Public Link"i arkadaşına
gönder. O da App Store'dan **TestFlight**'ı kurup bağlantıyı açar. İlk derleme kısa bir Apple incelemesinden geçer.

Denenecekler:
- Açılış: yeşil ekran ve yıldız; üst çentik ve alt çizgi hiçbir düğmenin üstüne binmiyor.
- Harf sesleri: telefon sessizdeyken de, ses açıkken de.
- Oyunlar: Çiftlik, Parti, Yarış, Küp Macerası, Ray Koşusu, Survival; yan çevirince de.
- **Konu videosu** (içinde video olan konular): oynuyor mu? YouTube bazı uygulamalarda "Hata 153" veriyor.
- Ayarlar → Hesap ve yedek: Google ile giriş, Apple ile giriş; dönünce hesap görünüyor.
- Giriş penceresini giriş yapmadan kapat: düğmeye yeniden basılabiliyor mu?
- Apple ile girişten sonra Ayarlar → Hesaptan silme → Hesabı tamamen sil.

## 6. İncelemeye göndermeden önce

- **Apple ile giriş AÇIK olmalı** (`VITE_APPLE_GIRIS` = `ios`): Google girişi olan uygulama başka bir uygun giriş daha
  sunmak zorunda (kural 4.8). Kapalıyken gönderilirse reddedilir.
- **Gizlilik adresi**: `https://elifmim.com/privacy-policy`. Uygulamanın içindeki metin Apple girişini anlatır ama SİTEDEKİ
  metin, sitede Apple girişi kapalı olduğu sürece anlatmaz. Mağaza sayfası siteye bağlanacağı için göndermeden önce
  sitedeki metin de Apple'ı anmalı (karar: aşağıda).
- **App Privacy formu**: `ios/App/App/PrivacyInfo.xcprivacy` ile aynı: izleme yok; hesap açılırsa ve hesaba bağlı olarak
  e-posta, ad, kullanıcı kimliği, cihaza özgü rastgele numara, oyun kayıtları, günlük soru sayısı ve süre, öğrenme
  durumu; hepsi "App Functionality". Ses, fotoğraf, konum, satın alma YOK. Gömülü YouTube videosu için Apple'ın formdaki
  açıklamasını oku: uygulama içindeki web içeriğinin topladığı veri de sorulur.
- **Yaş derecesi** anketi ve **"Kids" kategorisi** kararı (aşağıda).
- **Avrupa Birliği "trader" sorusu**: App Store Connect sorar; Endless Mum'daki cevabınla aynı olsun.
- **Ekran görüntüleri**: iPhone 6.9 inç; iPad de desteklendiği için iPad 13 inç.
- **İnceleme notu** (App Review Information), hazır metin:
  "Hesap zorunlu değildir, uygulama hesapsız bütünüyle kullanılır. Uygulamada ödeme ve reklam yoktur. Giriş, basit bir
  toplama soran veli kapısının arkasındadır: Ayarlar → Hesap ve yedek. Hesap silme: Ayarlar → Hesaptan silme."

## Karar bekleyenler

1. **Sitedeki gizlilik metni**: (a) sitede de Apple girişini aç (`VITE_APPLE_GIRIS=hepsi` ile derle; metin kendiliğinden
   değişir) ya da (b) sitede düğme açılmadan yalnız metin değişsin (küçük bir kod işi).
2. **Kids kategorisi**: seçilirse kurallar sıkılaşır; gömülü YouTube videoları ve veli kapısı olmayan dış bağlantılar
   sorun olur.

## Teknik notlar (geliştirici için)

- iOS projesi `ios/` altında (Capacitor 8, Swift Package Manager; CocoaPods yok). Eşitleme: `npm run cap:ios`
  (Android'deki `cap:android` ile aynı sıra). Xcode derlemesi yalnız Codemagic'te olur.
- Platform kuralları tek yerde: `src/lib/platformMagaza.ts`. Ayar boşken web, Android ve iOS'ta Apple hiç görünmez.
- Giriş dönüşü `com.elifmim.app://auth/callback` (Info.plist → CFBundleURLTypes, `src/lib/nativeAuth.ts`).
- Apple'ın yenileme jetonu: `src/lib/appleJeton.ts` → `apple_jetonu_kaydet` (sunucu tarafı Endless Mum deposunda).
- iOS'ta "Google Play" ve "Android" anılmaz (Apple 2.3.10): `HesapSilmeKarti.tsx`.
- İzin açıklaması YOK, çünkü uygulama mikrofon, kamera, konum istemiyor. İleride sesli okuma denetimi eklenirse
  `NSMicrophoneUsageDescription` şart; yoksa uygulama o anda kapanır.
- Simge ve açılış resmi `tools/favicon.mjs`'teki çizimle büyük boyda üretildi (App Store simgesinde saydamlık olmaz).
- Bekçiler: `src/test/appleIos.test.tsx`, `src/test/appleJeton.test.ts`.

## Bilinen sınırlar

- **Survival'ın hazır paketi** (`public/games/survival-academy`) kodunda Endless Mum'un Google Play adresini taşıyor, ama
  onu açan düğmeler sakin pakette gizli; ekranda görünmüyor. Paket yenilenince düğmelerin gizli kaldığı denetlenmeli.
- **Apple giriş penceresinde** Elif Ba yerine Endless Mum'un Services ID adı görünebilir (kimlik ortak). Denenmedi.
- **Giriş penceresi vazgeçilip kapatılırsa** düğme, sayfa yeniden açılana kadar basılamaz kalabilir (Android'de ve Endless
  Mum'da da aynı).
