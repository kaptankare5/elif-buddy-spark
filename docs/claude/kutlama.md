# Kutlama ve kilit bildirimleri

> Kök `CLAUDE.md`'den taşındı (10 Aralık 2026, metin değiştirilmeden). Kendiliğinden YÜKLENMEZ — kök CLAUDE.md'deki tabloya göre, bu alana dokunmadan önce oku.

### Kutlama ve kilit bildirimleri (`UnlockCelebration` + `_bolumKutlama`)
- **ÜÇ ÇIKIŞ YOLU BİRDEN** (kullanıcı şartı: "1 2 saniye sonra otomatik
  kapansın veya kapatma tuşu olsun, ya da ikisi de"): kendiliğinden kapanma
  (**2.2 sn**), kapatma düğmesi, ekrana dokunma.
  ⚠️ `ACILIS_KILIDI` (350 ms) şart: kutlama, çocuğun son cevabını verdiği
  dokunuşun ardından açılıyor; o dokunuşun BIRAKMA olayı kutlamayı daha
  görünmeden kapatıyordu.
- ⚠️ **GERİ SAYIM GÖRÜNÜR**: kapatma düğmesinin çevresindeki halka kalan
  süreyi çizer. Çocuk kutlamanın kapanacağını önceden görmeli, yoksa "bir şey
  yapmam mı lazım?" diye bekliyor (Koşusu'nun güç barıyla aynı gerekçe:
  5-8 yaşta rakam okumak ayrı bir iş).
- ⚠️ **SORU SORAN KUTLAMA KENDİLİĞİNDEN KAPANMAZ** (`action` alanı): "sonraki
  konuya geçmek ister misin?" bir bildirim değil TEKLİFtir; 2 saniyede
  kaybolan soru sorulmamış sayılır. Halka da çizilmez. "Şimdi değil" küçük ve
  sade — reddetmek kolay olmalı ama dikkat çekmemeli.
- ⚠️ **"SON BÖLÜM AÇILDI" ≠ "KONU BİTTİ"**: Topic.tsx açılan bölüm sayısı
  artınca "🏆 Konu tamamlandı!" yazıyordu, YANLIŞTI — `getUnlockedSections`
  bir bölümü ÖNCEKİ bölüm ustalaşınca açar, yani son bölüm açıldığında onun
  öğeleri hâlâ L1. Çocuk konuyu bitirmeden tebrik alıyor, gerçek bitişte
  İKİNCİ tebrik geliyordu. Artık bölüm haberi "🔓 Yeni bölüm açıldı"
  (kilit sesi), gerçek bitiş ayrı bir efektte (`isTopicCompleted`).
- ⚠️ **TEKLİF YALNIZ GÖZ ÖNÜNDE BİTİNCE ÇIKAR**: yalnız `isTopicCompleted`e
  bakılsaydı, bitirdiği konuya pekiştirmek için dönen çocuk ikinci kez
  tebrik + zaten geçtiği konuya yönlendirme alırdı. Sayfa açıkken
  "bitmemiş → bitti" geçişi görülmeliydi (`bitmemisGoruldu` ref'i), ayrıca
  öğrenciye özel `elifba-topicdone-*` anahtarıyla bir kez.
- **Oyunlarda** (`_bolumKutlama.tsx`, Macera/Parti/Yarışı ortak):
  "🎉 N. Bölüm tamam!" + açıldıysa alt satırda "🔓 N+1. Bölüm açıldı" ve
  650 ms sonra kilit sesi. ⚠️ İKİ AYRI kutlama açılmaz — 4+ saniye sürerdi,
  "geçmek zorda olmasın" şartına aykırı.
  ⚠️ **"YENİ mi açıldı" AÇMADAN ÖNCE ölçülür** (`oncekiAcik`): `unlockLevel`
  sonrası sorulursa yanıt hep "zaten açıktı" olur ve haber HİÇ verilmez.
  ⚠️ **MACERA'DA KUTLAMA GECİKMELİ**: cami kapısına değince 1.15 sn'lik
  konfeti gösterisi oynuyor; kutlamayı o anda açmak gösterinin üstünü
  örtüyordu. Bilgi hazırlanır, `winT` bitince gösterilir.
  Bekçi: `bolumKutlama.test.ts` (import değil ÇAĞRI arar).
