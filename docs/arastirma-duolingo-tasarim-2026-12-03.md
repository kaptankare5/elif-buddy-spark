# Duolingo gibi tasarım ve animasyon araştırması (3 Aralık 2026)

**Soru:** Elif Ba'nın tasarımını üst düzeye çıkarmak için Duolingo'dan neyi, hangi teknikle alalım? Duolingo'nun
animasyon aracı (Rive) bize uyar mı, kaç MB tutar, ne kadar tutar?

**Bağlı karar:** hangi animasyon tekniğine geçileceği (yeni kütüphane ve ücret) ve hangi motivasyon ekranlarının
ekleneceği.

## 1. Kaynaklar

| # | Kaynak | Tarih | Tür | Durum |
|---|---|---|---|---|
| K1 | Duolingo blogu, "world-character-visemes" (Duolingo'nun kendi yazısı) | 10 Kasım 2022 — ESKİ, ama teknik karar kısmı eskimez | birincil | doğrulandı (sayfa okundu) |
| K2 | Rive blogu, Duolingo Lily görüntülü arama | gövdede 20 Mart 2025 (meta 2 Aralık 2026, büyük olasılıkla tarama tarihi) | birincil (Rive'ın kendisi, satıcı) | doğrulandı |
| K3 | Rive belgeleri: çalışma zamanı boyutları | "Ocak 2026" | birincil | doğrulandı |
| K4 | Rive belgeleri: React'te WASM ön yükleme | tarihsiz | birincil | doğrulandı |
| K5 | Rive belgeleri: CLI genel bakış, komutlar, RML | tarihsiz | birincil | doğrulandı |
| K6 | rive.app/pricing | meta 2 Aralık 2026 | birincil | doğrulandı |
| V1 | YouTube, Rive: "Rive CLI Quick Start Tutorial" (bLzJjyT6jcY) | 27 Kasım 2026 | birincil (Rive) | Gemini izletti, doğrulanmadı |
| V2 | YouTube, Charmotion: "Rive vs Lottie vs GIF vs Video" (0CvE-TKKT-M) | Ekim 2026 | **satıcı videosu** (charmotion.app satıyor) | Gemini izletti, doğrulanmadı |
| V3 | YouTube, Charmotion: "App Mascot Animation: States, Loading, Errors…" (VsIpE0ht_Dk) | 30 Ekim 2026 | **satıcı videosu** | Gemini izletti, doğrulanmadı |
| V4 | YouTube, Howard Chiam: Duolingo seri animasyonu Temmuz/Ekim/Kasım 2026 (Shorts, EE9k03XmhFY) | 17 Kasım 2026 | kullanıcı ekran kaydı | Gemini izletti, doğrulanmadı |
| — | YouTube, Charmotion: "How does Duolingo animate its characters?" (Shorts) | Ekim 2026 | satıcı | **izletilemedi** (Vertex 429 kota) |

## 2. Bulgular

### Duolingo neyi, neden kullanıyor (K1, K2)
- Karakter animasyonu **Rive**. Seçme gerekçesi (K1): dosyalar küçük, Android/iOS/Web'de çalışıyor, oyun motoru
  gerektirmiyor, animatörden mühendise devir kolay. Asıl kilit: **durum makinesi** — kod hangi durumun
  oynayacağını ve geçişleri seçiyor, animasyonlar elle pişirilmiş klip değil, anlık harmanlanıyor.
- Her karakter için 20+ ağız şekli; ağız ve gövde durumları aynı anda çalışıyor; boşta göz kırpma, baş sallama;
  doğru/yanlış cevaba ayrı tepki durumu.
- Lily: 8 baş × 8 gövde hareketi → 64 doğal duruş çeşidi; **tek dosya 1 MB'tan küçük** (K2).
- Duolingo'nun kalitesi FORMATTAN değil **animatör ekibinden** geliyor (K1/K2'de haftalık teslim döngüsü,
  ayrı teknik animasyon ekibi). Format yalnız küçük boyut ve kodla yönetilebilirlik sağlıyor.

### Boyut (K3, V2)
- Rive web çalışma zamanı (lite): **222 KB** sıkıştırılmış (707 KB açık); tam sürüm 567 KB. Büyüğü WASM.
- `.riv` dosyaları KB düzeyinde: V2/V3'te 17 durumlu maskot **37-40 KB**; aynı içerik GIF olarak 8 MB.
- V2'nin kendi uyarısı: tek basit döngü için MP4 bile Rive+çalışma zamanından küçük olabilir; boyut
  kıyaslamalarında tarafsız veri az; Rive daha fazla bellek kullanıyor (Callstack 2023 testi, eski).

### Para ve lisans (K6, K5)
- Çalışma zamanları MIT, telif yok.
- **Ücretsiz planda dışa aktarılan her `.riv` Rive açılış ekranı (splash) oynatır.** Kaldırmak için Cadet
  planı **9 $/ay** (kullanıcı başı).
- Rive CLI yerel önizleme/test hesapsız ve sınırsız; `.riv` yayımlamak hesap ister, ücretsizde ayda 50 yayın.

### Yeni: Rive CLI + RML (K5, V1) — yapay zekâ ajanı `.riv` yazabiliyor
- 27 Kasım 2026'da tanıtılan araç: animasyonu XML benzeri bir metinle (RML) + Luau betiğiyle tarif edip `.riv`
  derliyor. Videoda kodlama ajanı (Codex; Claude da anılıyor) kare ekran görüntüsü alıp kendi işini denetliyor.
- **Teknik önizleme**; videoda kurulum macOS'ta `curl … | sh`. Windows kurulumu okuduğum sayfalarda yazmıyor
  (yalnız Windows'ta parola deposundan söz ediliyor). Kullanım verisi varsayılan olarak gönderiliyor (kapatılabilir).
- Belgenin kendi uyarısı: temiz derleme, dosyanın doğru göründüğünü kanıtlamaz.

### Motivasyon ekranları (V3, V4)
- V4 (Duolingo seri ekranı, 2026): sayı bir artarken alev yanar, kıvılcım fırlar, fanfar çalar; altında haftanın
  günleri tik tik; tek bir büyük düğme.
- V3'ün çocuk uygulaması kuralları (satıcı videosu, ama bizim kurallarımızla örtüşüyor):
  yanlışta utandırma yok, nazik "hayır" tepkisi; doğruda kısa "evet"; ders sonunda büyük kutlama;
  **kutlamayı ölçekle** (her soruda konfeti yorar); seri kaçırınca suçluluk yok; maskot tek sinyal olmasın;
  `prefers-reduced-motion`'a uy.

## 3. Bizde var / yok

| Duolingo'daki | Bizde | Durum | Önerim |
|---|---|---|---|
| Karakter animasyonu (Rive, durum makinesi) | Mim: `Buddy.tsx`, SVG + CSS; doğru cevapta "İşte bu!" balonu | FARKLI | Önce Mim'e kod ile durumlar (boşta, sevinç, nazik hmm, dans); Rive sonra, isteğe bağlı |
| Ders = kısa tur (≈10-15 soru) + "Ders tamam" ekranı | Test **sonsuz**, bitişi yok | YOK | Tur + bitiş ekranı. Duolingo'nun ana döngüsü bu |
| Tur içi ilerleme çubuğu | Üstte seviye kovaları var, tur çubuğu yok | YOK | Tur çubuğu, doğru cevapta parlayarak dolar |
| Seri ekranı (alev, sayı artışı, hafta tikleri) | "Bugün başla, serini kur" rozeti; seri sayacı var | FARKLI | Günün ilk turundan sonra seri ekranı; kaçırma cezasız (zaten kuralımız) |
| Kutlamayı ölçekleme | Konfeti, kutlama sesi, bölüm kutlaması var | VAR (kısmen) | Üç kademe: soru (küçük), tur (orta), konu/seri dönüm noktası (büyük) |
| Kalın 3B "basılan" düğme (Duolingo'nun imza düğmesi) | Düz yuvarlak kartlar | YOK | Şıklara ve ana düğmelere alt kenarlı basılma düğmesi |
| Üst üste doğru (kombo) | — | YOK / **BİZE UYMAZ** (hatayla sıfırlanan sayaç kuralımıza aykırı) | Kombo yerine "bu turda N doğru" — yalnız ileri gider |
| Rekor/lig, başkasıyla kıyas | Kendi rekoru | BİZE UYMAZ | Kıyas yok kuralı (CLAUDE.md) |
| Müzik | Yok | BİZE UYMAZ | "Müzik yok" kuralı |

## 4. Bulamadıklarım
- Duolingo'nun ders sonu ekranını anlatan birincil (Duolingo'nun kendi) 2026 kaynağı.
- Rive CLI'nin Windows'ta kurulduğuna dair belge; kendim denemedim.
- "Duolingo yeni seri animasyonuyla 7. gün tutmada +%1.7" sayısı yalnız satıcı videosunda (V3) geçiyor,
  aslını görmedim.
- Charmotion'ın Duolingo şortu kota hatası yüzünden izletilemedi.
