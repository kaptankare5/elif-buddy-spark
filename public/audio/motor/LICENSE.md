# Kart motoru kayıtları — lisans ve köken

Bu klasördeki altı dosya **CC0 1.0 (kamu malı)** — ticari kullanım serbest,
**atıf zorunlu değil**. Yine de köken burada kayıt altına alınıyor.

## step_0.wav … step_5.wav

- **Kaynak:** https://opengameart.org/content/racing-car-engine-sound-loops
- **Yazar:** domasx2
- **Lisans:** CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/
- **Biçim:** WAV, 44.1 kHz, mono, 16 bit, 0.62–0.86 sn
- **Karakter:** banditracer.eu yarış oyunu için hazırlanmış, kusursuz döngülenen
  altı yarış motoru kaydı. Aralarındaki fark yalnız PERDEdir; ayrık devir
  basamakları olarak kullanılmak üzere hazırlanmışlar.

### Kimlik nasıl doğrulandı
Bu oturumdan opengameart.org'a erişilemiyor (kurum egress politikası). Dosyalar
iki ayrı GitHub deposundan alındı ve üç bağımsız kanıt birbirini tuttu:
1. `clhforensics/indygp` deposundaki `LICENSE.md` aynı OGA bağlantısını,
   yazar adını (domasx2) ve **CC0 1.0**'ı belgeliyor.
2. `DwoaC/RickNRollRacing` deposu aynı dosyaları `loop_0..5.wav` adıyla taşıyor.
3. **Dosya boyutları OGA'nın kendi listesiyle BİREBİR aynı**
   (76.3 · 58.9 · 60.3 · 54.5 · 55.8 · 55.6 Kb) — yani bunlar o sayfadaki
   dosyaların ta kendisi.

### Ölçülen değerler (tools/perf/sesTayf.mjs ölçütleriyle)
| dosya | süre | f0 | pürüz | tayf merkezi | crest |
|---|---|---|---|---|---|
| step_0 | 0.864 | 43.5 Hz | 2.21 | 671 Hz | 1.82 |
| step_1 | 0.667 | 61.5 Hz | 2.16 | 525 Hz | 1.89 |
| step_2 | 0.683 | 65.6 Hz | 1.74 | 580 Hz | 1.87 |
| step_3 | 0.616 | 68.8 Hz | 1.50 | 644 Hz | 1.89 |
| step_4 | 0.631 | 72.3 Hz | 1.63 | 596 Hz | 1.88 |
| step_5 | 0.630 | 76.3 Hz | 1.61 | 556 Hz | 1.87 |

⚠️ **crest 1.87 asıl fark**: sentez darbe treninin crest'i ~4.9 idi, yani sivri
bir darbe = VIZILTI. Gerçek kayıt yoğun ve yayvan (1.87) = UĞULTU. Pürüz de
2.2-2.4'ten 1.5-1.6'ya iniyor.

⚠️ **TAYF MERKEZİ TELEFON TABANININ ALTINDA** (525-671 Hz; küçük hoparlör
~700 Hz'in altını basmaz). Bu yüzden kayıtlar 1.0 perdede ÇALINMAZ —
`playbackRate` ile yukarı taşınırlar, merkez de onunla birlikte yükselir.


## sedan_engine_loop.ogg

- **Kaynak:** Freesound #748027 — “Sedan engine loop”
- **Yazar:** Dmitry_mansurev64
- **Lisans:** CC0 1.0
- **Sayfa:** https://freesound.org/people/Dmitry_mansurev64/sounds/748027/
- **Biçim:** Ogg Vorbis, 48 kHz, stereo, 17.009 sn\n- **Projede kullanılan dosya:** Freesound'un aynı kayda ait public HQ preview OGG'si (~233 KB). Orijinal indirme 396.8 KB ve giriş gerektiriyor.
- **Kullanım:** Kart yarışının ana motor loop’u. Hıza göre sınırlı playback-rate
  değişimi uygulanır; dosya bulunamazsa eski `step_0..5.wav` motoruna düşer.

Freesound sayfası dosyanın oyun ve animasyonlarda kullanılabileceğini belirtir;
lisans CC0 olduğundan ticari kullanım ve değiştirme serbest, atıf zorunlu değildir.
