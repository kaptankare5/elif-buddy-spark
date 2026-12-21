# Elifbâ (elif-buddy-spark)

Çocuklara Kur'an harflerini öğreten React uygulaması. Vite + React 18 + TS +
Tailwind + shadcn + Supabase (Lovable ile oluşturuldu). Dev: `npm run dev`
(port 8080, `.claude/launch.json` var).

**DOĞRULAMA — dikkat:** `npx tsc --noEmit` HİÇBİR ŞEYİ denetlemez! Kök
`tsconfig.json` `"files": []` + yalnız project reference içeriyor, o yüzden
sessizce boş geçer. Doğrusu: **`npx tsc -p tsconfig.app.json --noEmit`**
(+ `npx eslint src/` + `npx vitest run`). Şu anki taban:
**tsc 0 hata · vitest 734 geçti / 2 atlandı · eslint 25 sorun (4 hata,
21 uyarı)** (21 Aralık 2026) — bu sayıların ÜSTÜNE çıkan her şey senin getirdiğin yeni
hatadır. (Eskiden `src/lib/mcp/` yüzünden 4 tsc hatası vardı, artık yok.)

## Bu dosya nasıl düzenli (10 Aralık 2026)
Bu kök dosya HER oturumda baştan sona yüklenir, o yüzden kısa tutuldu (eskiden 1692 satırdı). Hiçbir not
silinmedi; ayrıntılar metni değiştirilmeden taşındı:
- **Klasörün kendi CLAUDE.md'si** — Claude Code o klasörde bir dosya okuyunca KENDİLİĞİNDEN yükler:
  `src/data/CLAUDE.md` (konular, imlâ, harf adları) · `src/pages/games/CLAUDE.md` (oyunların ortak kuralları,
  dinî hassasiyet, oyun dizini) · `tools/ses/CLAUDE.md` (kayıtların kesimi ve ölçümü).
- **`docs/claude/*.md`** — kendiliğinden YÜKLENMEZ. Aşağıdaki tabloya göre, o alana dokunmadan ÖNCE oku.
Yeni not yazarken: her işte gereken kural buraya ve kısa; bir alana özgü ayrıntı o alanın dosyasına.

| Dokunduğun yer | Önce oku |
|---|---|
| `srs.ts`, `skills.ts`, `unlock.ts`, `questionSource.ts`, `confusion*.ts`, `remedial.ts`, `gameMode.ts`, `gameProgress.ts`, `students.ts`, Topic testi, Flashcard | `docs/claude/ogrenme-sistemi.md` |
| `askMode.ts`, `_askUI.tsx`, şık/çeldirici seçimi, sesli·şekil·şimşek·tabela modları, `glifOlcu.ts`, `EmojiView` | `docs/claude/soru-yontemi.md` |
| `juice.ts`, `titresim.ts`, `audio.ts`'teki sentez sesleri, `gameFeel.ts`, kamera, sarsıntı, dokunma tepkisi | `docs/claude/oyun-hissi.md` |
| Bir oyunun kendisi | `src/pages/games/CLAUDE.md` → oyun dizini |
| Bahçe (`Bahce.tsx`, `_bahce3b.ts`, `bahceDuzen.ts`) | `docs/claude/bahce.md` |
| `UnlockCelebration`, `_bolumKutlama`, konu/bölüm bitiş haberleri | `docs/claude/kutlama.md` |
| `KuyrukAtolyesi.tsx`, `harfYuzu.ts`, Yazılış Hafıza sayfası | `docs/claude/kuyruk-atolyesi.md` |
| Düğme, ekran, tur/ders tamam/seri ekranı, Mim pozları | `docs/claude/tasarim.md` |
| Paket bölme, uyarlanır çözünürlük, 3B ölçüm, `tools/perf/` | `docs/claude/performans.md` |
| Supabase ayrıntısı, eski Lovable/git düzeni | `docs/claude/git-dagitim.md` |
| Hesap, Google girişi, bulut yedeği, silme, `bulutIlerleme.ts`, `yerelSahip.ts`, eski tablolar | `docs/claude/hesap-ve-yedek.md` |

## Her işte geçerli kurallar (özet — ayrıntı ve gerekçe ilgili dosyada)
**Ses**
- Harf/hece sesleri gerçek hoca kayıtları (`public/audio/elifba/`, `item.audio`); kayıtlara dokunma.
  Daima `playItem(item)`; harf sesi için `playSpeech` KULLANMA (robotik TTS'e düşer). Kutlamada TTS yok,
  `playFeedback(true/false)`.
- Oyun havuzu YALNIZ sesi olan öğeleri alır (`gamePool`); şu an 667/667 öğe sesli (bekçi `audioFiles.test.ts`).
- "ley" ekstrasının sesi geçici birleştirme — doğru kayıt gelince değiştirilecek, kullanıcıya hatırlat
  (`docs/gelecek-ozellikler.md`).
- Ayarlar'daki ses anahtarı YALNIZ efektleri kısar, hoca kayıtlarını asla. Müzik yok; `gameMusic` varsayılan kapalı.

**Arapça yazı**
- İmlâ Türkiye (Diyanet) mushafına göre, Medine imlâsı değil; ekrandaki herhangi bir Arapça dizgiyi değiştirmeden
  önce `src/data/CLAUDE.md` (sekiz kural + NFC). Bekçi `imla.test.ts`.
- Harf adı = hocanın söylediği ad (Ta, Za; خ "Hı" istisna) — `docs/harf-adlari.md`, bekçi `harfAdlari.test.ts`.
- Kartlarda ve şıklarda glif için `EmojiView`, düz `<span>` değil (mürekkebi ölçüp ortalar).
- Arapça glif + `leading-none` = taşma; `leading-[1.5+]` ve `cn()` içinde leading'i text-* SONRASINA koy;
  ızgaralar `dir="rtl"`.

**Öğrenme sistemi (bilimsel gerekçeli — koru)**
- Merdiven L1-L5; yanlış = **−2 seviye** (kullanıcı şartı, değişmez). Kilit/bölüm açma L3+, L4 "öğrendi",
  L5 "ustalaştı" (kanıt kuru + 5 ayrı gün).
- "Soru neyi GÖSTERİR" ile "neyi ÖLÇER" ayrı (beceri katmanı) — karıştırmak sessiz hata üretir.
- Normal oyun modunda cevap SRS'e yazılmaz; varsayılan süper mod. Karışıklık ölçümü moddan bağımsız.
- Aynı sesli öğe çeldirici olamaz (`sameSound`), aynı yazılı ad iki şıkta olamaz (`sameName`).
- Test kilidi 1234 yalnız paneli açar; bölüm kilidini ölçerken "tüm konuları aç" KAPALI olmalı.
- Kuyruk Atölyesi ders, ölçüm değil — hiçbir kayda yazmaz.

**Dinî hassasiyet** (tam liste ve yöntem `src/pages/games/CLAUDE.md`)
- Harf ayak altına/kazma altına konmaz; harfe vurulmaz, ateş edilmez, ezilmez, yenmez. Domuz, alkol, kumar,
  büyü/dilek, haç/Noel, müzik yok. Kadın karakterler başörtülü ve tesettürlü; oyuncu karakteri Mim ya da Elif.

**Arayüz ve oyun ilkeleri**
- Sayaçlar hatayla sıfırlanmaz; rekor çocuğun kendi rekorudur, başkasıyla kıyas yok.
- AI slop yok: oyun dışında `bg-gradient-to-*`, `hover:-translate-y`/`hover:scale`, başlıkta süs emoji yasak;
  düğmeler `.tus` (bekçi `aiSlop.test.ts`).
- Bütün rotalar ve oyunlar `React.lazy`; yeni sayfada statik import yazma.
- Bu ortamda GPU yok: 3B fps'i gerçek telefonu temsil etmez, çizim çağrısı/üçgen say (`tools/perf/3b.mjs`).

### ⚠️ TÜRKÇE EKLER ELLE YAZILMAZ (`src/lib/turkce.ts`)
Ekranda **"çanakı sil"** yazıyordu; doğrusu "çanağı". Şablonda `${ad}ı` demek
iki kuralı birden atlamak: ünlü uyumu (çanak→ı, kuyruk→u) ve ünsüz yumuşaması
(k→ğ). `belirtmeHali()` / `iyelikBelirtme()` kullan. Aynı hata üç bileşende
birden vardı (KuyrukAtolyesi, TailErase, EraseGame). Bekçi kaynakta elle
yazılmış eki arar.

## Git / yayın
- **GitHub'a push YAYIN DEĞİLDİR.** elifmim.com yalnız `npx vite build && npx wrangler deploy` ile güncellenir;
  kullanıcı "internetten bakalım" derse bu yayın demektir.
- Lovable artık kullanılmıyor. main dalın atasıysa düz ileri push (`git push origin HEAD:main`); force-push yok.
  Göndermeden önce `git fetch` + `git merge-base --is-ancestor origin/main HEAD`.
- **Arama görünürlüğü** (Aralık 2026; Google'da sitenin hiç sayfası yoktu): `vite.config.ts`teki `aramaSayfalari` eklentisi
  derlemeden önce `scripts/generate-sitemap.ts`i, sonra `scripts/on-cizim.ts`i çalıştırır (yayın `npx vite build` ile
  yapıldığı için npm betiği değil eklenti). Her arama adresi `dist/<yol>.html` olur: kendi başlığı, canonical'ı ve `#root`
  içinde kısa metin (React ilk çizimde siler). Adres listesi ve metinler TEK yerde: `src/lib/aramaMetni.ts`; sayfaların
  `RouteHead`'i aynı işlevleri çağırır. `index.html`deki arama etiketleri `data-rh="true"` taşır (çift etiket olmasın).
- Supabase: ortak `oyunlar-ortak` projesi; hesap Endless Mum ile ORTAK, veri AYRI: Elif Ba yalnız `eb-*` ns ve
  `app = "elifba"` yazar/okur, Endless Mum'un eski tablolarına dokunmaz (ayrıntı `docs/claude/hesap-ve-yedek.md`).
- Depo shallow klon; gh CLI yok (gerekirse REST API + `git credential fill`). `.claude/` commit'lenmez.
  Commit mesajları Türkçe özet + madde.

## Gelecek özellikler
`docs/gelecek-ozellikler.md` — yapılmamış ama kararı verilmiş işler.
En önemlisi **sesli okuma denetimi** ("harfi gör, SÖYLE"): uygulamadaki
bütün ölçüm alımlama yönünde (sesi duy → harfi seç), Elifbâ kitabı ise
tersini istiyor. Üretim kanıtı şu an yalnız Flashcard'ın kendi beyanına
dayanıyor. Tuzaklar orada yazılı (tarayıcı konuşma tanıma hece tanımıyor,
çocuk sesi ≠ yetişkin sesi, eşik kalibre edilmeli, ses cihazdan çıkmamalı).

## Kullanıcı tercihleri
- Türkçe iletişim; çocuk odaklı UI (büyük dokunma alanları, ses öncelikli);
  para kazanma yok (hasSuperMode=true sabit); gerçek ses kayıtlarına dokunma.
