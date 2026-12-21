# Hesap ve bulut yedeği (21 Aralık 2026)

> Kendiliğinden YÜKLENMEZ — kök CLAUDE.md'deki tabloya göre, hesap/yedek/Supabase koduna dokunmadan önce oku.
> Plan ve ortak sözleşme: ana klasördeki `reports/plan-2026-12-21-kayit-ve-hesap.md`. Protokolün aslı Endless Mum
> deposunda `docs/ortak-ilerleme.md`.

## Kullanıcı kararları (asıl cümleler)
- *"Bir hesap 2 oyunda da kullanılabilsin."* → aynı Supabase projesi (`oyunlar-ortak`), aynı Google hesabı.
- *"Elifba oyununda Endless Mom'daki elbiseler giyilmesin."* → HESAP ORTAK, VERİ AYRI. Elif Ba, Endless Mum'un oyun
  durumunu, aboneliğini, kozmetiğini, dolabını, profilini ALMAZ.
- *"hesabı silerken iki uygulama ilerlemesi birden silinmesin ya. İsteyene hangisini sileceği yazılsın."* → üç seçenek.
- Hesap zorunlu değil; yalnız Google; yeni e-posta kaydı yok. Yedek kartı oyun sonunda, veli kapısının arkasında.

## Kurallar
- ⚠️ **Bulutta Elif Ba'nın adları**: kartlar `srs_entries.ns = 'eb-quiz' | 'eb-games'` (yerelde `quiz`/`games`;
  eşleme `bulutIlerleme.ts` → `bulutNs`), öteki her şey `uygulama_durumu.app = 'elifba'`. Okurken YALNIZ bunlar istenir
  (sunucu süzgeci) VE istemci yine süzer (`satirGecerli`, `r.app === APP`). Adlar ortak sözleşmedir, değişmez.
- ⚠️ **Endless Mum'un eski tabloları YASAK**: letter_stats, record_letter_answer, game_sessions, screen_views,
  learning_milestones, paywall_events, profiles, subscriptions, user_roles. `analytics.ts` boş işlevdir,
  `useSubscription` sabittir (Elif Ba ücretsiz, `hasSuperMode` true), RevenueCat ve `/abonelik` kalktı. Bekçi
  `bulutEskiTablo.test.tsx` girişli taklitle bütün istekleri sayar; yeni bir Supabase çağrısı eklersen oradaki izin
  listesine bilerek ekle.
- **Birleştirme kuralı Endless Mum ile birebir** (`kazanan`, `rekorBirlestir`, `enBuyukBirlestir`, çiftlik…). Elle
  değiştirme; Endless Mum'da değişirse buraya yeniden kopyala. Bekçi yan klasörde `wt-em-yayin` varsa işlev gövdelerini
  karşılaştırır.
- Local-first: cevap önce cihaza; değişen kartlar 1.5 sn toplanıp gider; arka plana düşerken, sayfa kapanırken ve
  internet geri gelince (`online`) gönderilir. Çekme 1000'lik sayfalarla. Hoca Modu öğrencisi aktifken eşitleme yok.
- **Paylaşılan cihaz** (`yerelSahip.ts`): cihazdaki verinin sahibi (`elifba-yerel-sahip-v1`) + "bulutta tam" özeti.
  Başka hesap girince eşitleme BAŞLAMAZ, `HesapSahibiSorusu` veliye "Bu hesaba ekle / Ayrı tut" sorar. Ayrı tut ancak
  önceki hesabın verisi bulutta tamsa yereli temizler; değilse hiçbir şey silmez. Temizlenen yalnız hesaba eşitlenen
  veridir (dolap, seri, bahçe buluta gitmediği için kalır).
- **Silme** (`hesapSilme.ts`): `rpc('uygulama_verisini_sil', {_app})` ve Edge Function `hesap-sil` Endless Mum
  deposunda yazılıyor; canlıda yoksa ekran dürüst hata verir, cihazdaki veri silinmez. Elif Ba verisi silinince
  cihazdaki eşitlenen veri de silinir (yoksa eşitleme geri yazardı). "Cihazdaki ilerlememi sil" ve konu sıfırlama
  girişliyken önce hesaptaki Elif Ba kopyasını siler.
- Google dönüş adresi `hesap.ts` → `girisDonusAdresi`: elifmim.com / www kendi kökü, geliştirmede yerel, başka her yerde
  `https://elifmim.com`. Supabase izin listesinde yoksa Supabase "Site URL"e (Endless Mum) döner.
- Yedek kartı (`yedekKarti.ts`): hesapsızken 3 oyun bitince, yalnız `/` ve `/oyunlar`'da, "Sonra" → 3 gün, en çok 3 kez.
- Hesaba yeni bir veri türü eşitlenirse gizlilik metni (`PrivacyPolicy.tsx`) de güncellenir.
- Survival sakin paketi (`public/games/survival-academy`) kendi Supabase istemcisini `supabase.auth.token` anahtarıyla
  kurar; Elif Ba'nın oturumunu (`sb-…-auth-token`) görmez. Paket değişirse bunu yeniden denetle.

Bekçiler: `bulutEb.test.ts`, `bulutEskiTablo.test.tsx`, `yedekKarti.test.ts`.
