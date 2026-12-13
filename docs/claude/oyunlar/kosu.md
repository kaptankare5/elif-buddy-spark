# ElifBa Koşusu

> Kök `CLAUDE.md`'den taşındı (10 Aralık 2026, metin değiştirilmeden). `SubwayGame.tsx`'e dokunmadan önce oku.

⚠️ **KAPALI (13 Aralık 2026, kullanıcı: "silme de en azından oyuncunun erişimi kalksın")**: `src/lib/kapaliOyun.ts` → `KAPALI_OYUNLAR` içinde `"subway"`; listede, sitemap'te yok, `/oyunlar/subway` → `/oyunlar/raylar` (Ray Koşusu yerini aldı). Kod, kayıt ve rekorlar duruyor.
**Geri açmak**: `KAPALI_OYUNLAR`'dan `"subway"` satırını sil — liste, rota ve sitemap kendiliğinden açılır (`KAPALI_OYUN_YERINE`'deki satır kapalı değilken etkisiz).

- "ElifBa Koşusu" (`SubwayGame.tsx`, id "subway"): R3F 3D koşu.
  ⚠️ **Hız rampası SKORA değil DOĞRU SAYISINA bağlı** (`SPEED_FULL` = 40).
  Eskiden `BASE + score*0.05` idi; doğru cevap 10-20 puan (2X ile 40)
  getirdiği için çocuk 6-11 doğruda tavan hıza çıkıyordu ("hemen
  hızlanıyor"). Skor seri bonusu ve 2X ile şiştiği için kötü ölçüttü.
  Şimdi 10 doğruda 14.8 (eskiden 23.0), tavan 40 doğruda. Arapça
  harfler canvas dokusuyla (troika değil), pano dokusu ölçüp sığdırır
  (derin çanaklı harfler kesilmez), fog'dan muaf. Tasarım:
  `docs/tren-sorfu-tasarim.md`. rAF arka planda kısılır — DT_MAX kelepçesi var.
  ⚠️ **GÜÇ SÜRESİ RAKAMLA DEĞİL AZALAN BARLA** (`GUCLER`, sol alt köşe):
  eskiden sağ üstte "🚀 4s" yazıyordu — 5-8 yaşta rakam okumak ayrı bir iş,
  üstelik çocuk koşarken köşedeki iki karakteri okuyup saniyeye çeviremiyor.
  Doluluk = kalan süre, okuma gerektirmez. **Tek bar yeter**: `onGate` yeni
  gücü yalnız üçü de bitmişken veriyor, aynı anda en fazla bir güç etkin.
  ⚠️ Barın genişliği CSS geçişiyle yumuşatılır: HUD 200 ms'de bir güncelleniyor
  (kasıtlı — her karede React render etmemek için), geçiş olmadan çubuk
  saniyede 5 kez ZIPLAYARAK kısalıyor.
  ⚠️ **GÜÇ BİTMEDEN KARAKTER "NEFES ALIR"** (`nefesSaydamligi`, gameFeel.ts —
  ortak katmanda, Parti/Yarışı da kullanabilsin diye). Kullanıcı şartı:
  "bara bakmasa bile anlasın". Koşu oyununda göz YOLDA olmak zorunda; köşedeki
  çubuğu izlemek engel kaçırmak demek, o yüzden uyarı çocuğun zaten baktığı
  yerde de veriliyor. Son `GUC_UYARI` (1.6 sn) boyunca saydamlık kosinüsle
  **4 kez** 1 → 0.35 → 1 gider (ölçüldü: 2.82 sn'de başlıyor, dipler 0.38 ·
  0.37 · 0.35 · 0.35, tam bitişte 1.00). ⚠️ İki ucu da 1 olmalı — bitişte
  yarı saydam kalırsa çocuk gücün sürdüğünü sanır. ⚠️ SERT yanıp sönme
  DEĞİL: sert `visible` yanıp sönmesi bu oyunda zaten "hasar aldım"
  (`ghostT`); iki durum aynı işareti verirse ayırt edilemez.
  ⚠️ Malzemelerin `transparent`ı MOUNT'ta açılır — çalışma anında değiştirmek
  three.js'te shader'ı yeniden derletir, tam da gücün bittiği anda kare düşer.
  ⚠️ **EKRANDA YÖN TUŞU YOK** (kullanıcı şartı: "en alttaki renkli yön
  tuşlarını kaldır"). Bütün hareketler oyun alanının KENDİSİNDEN yapılıyor:
  kaydırma (sağa/sola şerit · yukarı zıpla · aşağı kay) ve kısa dokunuş
  (sol/sağ üçte bir şerit, ORTA soruyu tekrar dinletir), masaüstünde ok
  tuşları/WASD. Hiçbir işlem yalnız tuşlara bağlı değildi, o yüzden
  kaldırmak bir yeteneği götürmedi. Geri koyma.
