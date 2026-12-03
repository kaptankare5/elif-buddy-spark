# "AI slop" tasarımdan kurtulma araştırması (4 Aralık 2026)

**Soru:** Bir sitenin "yapay zekâ yapmış" gibi görünmesinin işaretleri neler, nasıl kurtulunur?
**Bağlı karar:** Elif Ba'nın oyun dışındaki bütün sayfalarının görsel dili.

## 1. Kaynaklar

| # | Kaynak | Tarih | Kim / satış | Durum |
|---|---|---|---|---|
| K1 | Anthropic, "Improving frontend design through Skills" (claude.com) | 12 Kasım 2025 — ESKİ, ama ilke eskimiyor | Anthropic'in kendi yazısı; Claude ürünlerini tanıtıyor | doğrulandı (sayfa okundu) |
| K2 | 925Studios, "AI Slop Fonts and Gradients" | sayfada iki tarih: 14 Haziran 2026 / 3 Aralık 2026 | tasarım ajansı, hizmet satıyor | doğrulandı |
| K3 | Noqode (Amaury de Luca), "AI slop design: 10 signs" | 28 Ekim 2026 | Webflow ajansı, hizmet satıyor | doğrulandı |
| — | 925Studios ve Sailop'un yüzdeli "denetim" yazıları | 2026 | satıcı | yalnız arama özeti, okunmadı |

Üç kaynağın üçü de bir şey satıyor; işaret listeleri birbirini tutuyor ama yüzdeli istatistiklere dayanılmadı.

## 2. İşaretler ve bizdeki durum

| Kaynağın dediği | Kaynak | Bizde (önce) | Durum | Yapılan |
|---|---|---|---|---|
| Inter / Roboto / sistem fontu | K1 K2 | Fredoka (yuvarlak, çocuk fontu) | VAR DEĞİL | Dokunulmadı; bilinçli seçim |
| Mor/indigo gradyan | K1 K2 K3 | Uzay Savaşı kartı indigo→fuşya; 23 dosyada 40 iki renkli gradyan | VARDI | Hepsi düz renk; gradyan değişkenleri düz renge çevrildi |
| Gradyanlı "başla" düğmesi | K2 | Konu, Ayarlar, Ezber, Premium düğmeleri | VARDI | Dokunsal tuş (`.tus`) |
| Her bilgi için kart, kart içinde kart, hepsi aynı ağırlıkta | K3 | Her blok bulanık gölgeli beyaz kart | VARDI | Gölgeler sert alt kenar; basılabilen tuş ile düz yüzey ayrıldı |
| Amaçsız süs: cam efekti, parlayan kenar, üstüne gelince büyüyen kart, kaydırınca beliren öğe | K3 | 20 yerde "üstüne gelince yukarı kalk", sıralı zıplayarak giren kartlar, buzlu cam rozetler | VARDI | Kaldırıldı. Kalan hareket bir şey anlatıyor: basılma, doğru/yanlış, kutlama |
| Her başlıkta emoji / ikon yığını | (bizim gözlem, K3'ün "marka yok" maddesiyle örtüşüyor) | Bütün sayfa başlıklarında emoji, ana sayfada emojili rozetler | VARDI | Başlıklardan çıktı; oyun kartlarındaki emoji duruyor (okuma bilmeyen çocuk için resim) |
| Yazı gölgesi / bulanık parıltı | K3 | `text-shadow-soft` | VARDI | Kaldırıldı |
| Genel, boş metin ("Build faster") | K2 K3 | "⚡ Süper Öğrenme Modu — sıkı çalış!" | VARDI | "Her doğru cevap harfin seviyesine sayılır" |
| Uydurma sayı ve yorum | K3 | Yok | YOK | — |
| Markaya özgü hiçbir şey yok | K2 K3 | Mim, Arapça hat, yıldız deseni, zümrüt/altın | VAR DEĞİL | Korundu ve öne çıktı |
| Düz renk zemin de "slop" sayılır, katmanlı arka plan kullan | K1 | — | BİZE UYMAZ | K1 sanat yönü serbest bir sayfa için yazılmış. Çocuk uygulamasında sade zemin okunurluğu artırıyor; desen yalnız ana sayfanın başlığında |
| Açılışta sıralı (staggered) belirme animasyonu | K1 | — | BİZE UYMAZ | K3 tam tersini söylüyor (amaçsız belirme). Çocuk her sayfada beklemesin diye eklenmedi |
| WCAG kontrast ve azaltılmış hareket | K3 | Hareket azaltma zaten vardı | VAR | Yeni animasyonlar da `prefers-reduced-motion`'a uyuyor |

## 3. Ölçüm (öncesi → sonrası, oyun dışı sayfalar)
- İki renkli gradyan: 40 → 0 (yalnız işlevsel tek istisna: nokta karşılaştırmasının çizilen alt çizgisi)
- "Üstüne gelince kalk/büyü": 20 → 0
- Başlıkta emoji: 17 → 0
- Bulanık gölge: 3 değişken (88 kullanım) → sert kenar
Bekçi: `src/test/aiSlop.test.ts`.

## 4. Bulamadıklarım
- Son bir ayın YouTube videolarına bu turda bakılmadı; kaynaklar yazılı.
- Yüzdeli "120 sayfa denetledik" türü sayıları kendim doğrulamadım.
- Oyunların içi (sahneler, oyun içi düğmeler) bu taramanın dışında.
