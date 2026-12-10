# Tasarım dili ve motivasyon ekranları

> Kök `CLAUDE.md`'den taşındı (10 Aralık 2026, metin değiştirilmeden). Kendiliğinden YÜKLENMEZ — kök CLAUDE.md'deki tabloya göre, bu alana dokunmadan önce oku.

## Tasarım dili ve motivasyon ekranları (Aralık 2026)
Kaynak: `docs/arastirma-duolingo-tasarim-2026-12-03.md` (Duolingo/Rive araştırması).
Kullanıcı şartı: "AI slop olmayan bir tasarım". Rive ŞİMDİLİK YOK (ücretsiz
planda her animasyon Rive logosu oynatıyor, kaldırmak 9 $/ay).
- ⚠️ **DOKUNSAL TUŞ `.tus`** (index.css): düz dolgu + altta koyu kenar,
  `:active`te kenar kadar iner. Renkler `tus-zumrut/altin/gok/gul/beyaz`,
  cevapta `tus-dogru/yanlis`; basılamayan yüzey `.yuzey`.
  ⚠️ GRADYAN + bulanık gölge + her başlıkta emoji = hazır şablon görüntüsü;
  yeni düğmede bunları KULLANMA. `.tus` ile `hover:-translate-y` birlikte
  olmaz (iki hareket birbirini yer).
- ⚠️ **TEST TURLARA BÖLÜNÜR** (`lib/tur.ts`, `TUR_SORU` 10): üstte çıkış +
  tur çubuğu (`TurCubugu`), tur bitince `DersTamam`. Tur YALNIZ GÖRÜNÜM —
  SRS'e ek kayıt yok. Sayaç yalnız ileri (kombo YOK). Ders tamam ekranı
  "N doğru" + süre yazar; yanlış sayısı ve yüzde YAZMAZ (utandırma yok).
  Denetim kartı ve ileri yoklama da tura sayılır.
- ⚠️ **SERİ EKRANI** (`SeriEkrani`): günün ilk turu bitince, GÜNDE BİR KEZ.
  Ayrı anahtar `elifba-streak-gunler-v1` (eski `elifba-streak-v1` biçimi
  DEĞİŞMEDİ). Haftada yalnız gerçekten kayıtlı günler işaretlenir — geçmiş
  UYDURULMAZ (1 günlük af yüzünden "count=5 → 5 gün aktif" yanlış olabilir).
  Kaçırılan gün kırmızı çarpı almaz, boş kalır; seri kırılınca sayaç geri saymaz.
- ⚠️ **KUTLAMA ÜÇ KADEME**: KÜÇÜK = doğru cevap (şıktan halka + Mim zıplar),
  ORTA = tur bitti (Mim dans + `sfx("seri")`, konfeti YOK), BÜYÜK = konu/bölüm
  bitti veya seri dönüm noktası (`SERI_DONUM` 3,7,14,30…) → `Konfeti` +
  `sfx("kutlama")`. Kilit haberi konfeti yağdırmaz. Bekçi: `dersTuru.test.ts`.
- **Mim pozları**: `dance` (tur sonu) ve `think` (yanlışta yargısız "hmm")
  eklendi; hareketin zamanını çağıran verir (`animate-buddy-hop/-dance`).
- ⚠️ **AI SLOP BEKÇİSİ** (`aiSlop.test.ts`, rapor `docs/arastirma-ai-slop-2026-12-04.md`):
  oyun DIŞI sayfa/bileşende `bg-gradient-to-*`, `hover:-translate-y`/`hover:scale`,
  başlıkta süs emoji YASAK; gölge değişkenleri sert kenar (bulanıklık 0).
  `--gradient-*` / `--bg-elifba` adları duruyor ama DÜZ renk. Oyunların içi kapsam dışı.
- Testteki tek dokunuşluk, ONAYSIZ "sıfırla" düğmesi kaldırıldı; konu
  sayfasının altında `ConfirmDestructive` ile duruyor.
