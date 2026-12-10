# Git / dağıtım — tam notlar (eski Lovable düzeni dahil)

> Kök `CLAUDE.md`'den taşındı (10 Aralık 2026, metin değiştirilmeden). Kendiliğinden YÜKLENMEZ — kök CLAUDE.md'deki tabloya göre, bu alana dokunmadan önce oku. Lovable artık kullanılmıyor; commit-tree / cerrahi alım notları ESKİ düzenin, geçmiş olarak duruyor.

## Git / dağıtım
- ⚠️ **LOVABLE ARTIK KULLANILMIYOR** (kullanıcı, 8 Aralık 2026: "Ben artık Lovable'ı kullanmıyorum").
  **GitHub'a push YAYIN DEĞİLDİR**: elifmim.com yalnız `npx vite build && npx wrangler deploy` ile güncellenir.
  Kullanıcı "push et, internetten bakalım" dedi; push + yalnız önizleme sürümü (`wrangler versions upload`)
  yapıldı, kullanıcı siteye bakıp "internet sitesinde yok" dedi — "internetten bakalım" = elifmim.com'a yayın.
  Aşağıdaki Lovable notları (araya commit atar, commit-tree yöntemi, cerrahi alım) ESKİ düzene aittir;
  main dalın atasıysa düz ileri push (`git push origin HEAD:main`) yeterli.
- ⚠️ **YAYIN CLOUDFLARE, VERİTABANI ORTAK** (Aralık 2026, Endless Mum ile aynı düzen):
  web `npx vite build && npx wrangler deploy` (`wrangler.jsonc`; önizleme
  elifmim.endless-mum.workers.dev). Supabase artık `oyunlar-ortak`
  (`xokzwpcgxuauwwogznzn`, Endless Mum + Survival ile ORTAK) — eski Lovable
  Cloud projesi (`hylmebpxmnjhjnlsyfdj`) bırakıldı, verisi taşınmadı (kullanıcı
  kararı: kullanan yoktu, giriş zaten kapalı). Olay tablolarında `app` sütununun
  varsayılanı 'endlessmum': Elif Ba her yazışta `app: UYGULAMA` ("elifba",
  analytics.ts) ve RPC'de `_app` verir. SQL: `supabase/oyunlar-ortak-elifba.sql`
  (kullanıcı kendi panosunda çalıştırır). Konu kimlikleri Endless Mum'unkilerle
  çakışmaz, `letter_stats` etiketsiz paylaşılır. `deney-tts` fonksiyonu yeni
  projede kurulu olmayabilir.
- Repo: kaptankare5/elif-buddy-spark; `main` = Lovable'ın da yazdığı canlı
  dal. Lovable araya commit atar — push öncesi `git fetch` + kontrol et.
- main'e gönderim yöntemi (kabul görmüş): yerelde commit →
  `git commit-tree HEAD^{tree} -p origin/main` ile ileri commit → push
  (force-push YOK, geçmiş korunur).
- ⚠️ **DALDA OLAN CANLIDA YOK DEMEKTİR.** Dal ile main AYRI: dala commit
  atmak uygulamayı güncellemez, Lovable **main'i** yayınlar. Bir kez
  442 ses dosyası dalda hazır dururken kullanıcı eski sesleri duydu ve
  "yapmadın" sandı. İş bitti demeden önce
  `git diff --name-status origin/main HEAD` ile bak.
- ⚠️ **main'i dala MERGE ETME.** main'in ağacı zaten bu dalın kopyasıdır
  (commit-tree ile gidiyor) ama git bunu bilmez: `git merge origin/main`
  12 sahte çakışma üretti (bütün oyun dosyaları). Doğrusu CERRAHİ ALIM —
  `git diff --name-status <main'e-en-son-gönderdiğim-commit> origin/main`
  ile Lovable'ın DOKUNDUĞU dosyaları bul, yalnız onları
  `git checkout origin/main -- <yol>` ile al.
- ⚠️ **`commit-tree HEAD^{tree}` DALIN AĞACINI OLDUĞU GİBİ KOYAR** — main'de
  olup dalda olmayan dosya SESSİZCE SİLİNİR, main'de DEĞİŞMİŞ bir dosya da
  sessizce ESKİ hâline döner.
  ⚠️ **`grep '^D'` YETMEZ — bir kez tam olarak bundan dolayı Lovable'ın işi
  ezildi.** Yalnız silinenlere bakıyordum; Lovable araya 5 commit atıp şedde
  okunuşlarını düzeltmişti (`ebbe/ibbe/übbe`), benim ağacım onları `M` olarak
  geri aldı. Doğru emniyet, göndermeden HEMEN önce:
  `git fetch origin main && git diff --name-status HEAD origin/main`
  çıktısı BOŞ olmalı. Boş değilse önce cerrahi alım yap
  (`git checkout origin/main -- <yol>`), testleri çalıştır, sonra gönder.
- ⚠️ **Depo shallow klonlanıyor** (`.git/shallow` var, main'in geçmişi 96
  commit). Ortak ata bulunamadığı için git "refusing to merge unrelated
  histories" der; gerekirse `git fetch --unshallow origin`.
- gh CLI yok; PR gerekirse GitHub REST API + `git credential fill` token'ı.
- `.claude/` commit'lenmez. Commit mesajları Türkçe özet + madde.
