// OYUN HİSSİ ("juice") — aynı oyun, daha lezzetli.
//
// Juice = oyun kurallarını DEĞİŞTİRMEDEN geri bildirimi zenginleştirmek:
// toplarken çıt sesi, vuruşta titreşim, doğru cevapta ekranın hafifçe
// sarsılması. Kullanıcı tespiti: "koşu oyununda para toplarken ses çıkmıyor"
// — ölçtük, 15 oyunun 12'sinde HİÇ sfx yoktu ve titreşim hiçbirinde yoktu.
//
// ⚠️ MÜZİK YOK (İslami hassasiyet, audio.ts'teki kuralla aynı): hepsi tek
// atımlık bildirim tonu. Melodi değil, geri bildirim.
//
// ⚠️ SES ÜRETİMİ audio.ts'teki `tone`'dan gelir. Burada ikinci bir
// AudioContext açmak mobil tarayıcıda ses kilidini (autoplay unlock) bozar.
import { tone, gurultu, motor, kayanTon } from "@/lib/audio";
import { titre, type Titresim } from "@/lib/titresim";

export type JuiceSfx =
  | "topla"    // para/harf toplama — seri ile TİZLEŞİR
  | "guc"      // güç kazanma
  | "zipla"     // kısa hop / kanat çırpışı (sık tekrarlanır)
  | "hopla"    // PLATFORM ZIPLAMASI — yukarı süpüren "boing"
  | "yay"      // zıplama yayı: daha yüksek, sonunda titreyen fırlatma
  | "carp"     // engele çarpma
  | "patlat"   // balon/kutu patlatma
  | "kaydir"   // şerit değiştirme / savurma
  | "ates"     // atış (Uzay Savaşı)
  | "seri"     // seri kilometre taşı (5, 10, 15…)
  | "camur"    // çamura basma — ıslak "şlop"
  | "sayim"    // yarış geri sayımı: 3-2-1 (hepsi AYNI perde)
  | "start"    // yarış başlangıcı: tiz uzun düdük + motor kalkışı
  | "bitis"    // bölüm/oyun bitişi
  | "kutlama"  // BÖLÜM TAMAMLANDI — bitiş'ten büyük, "başardın" anı
  | "kilit"    // KİLİT AÇILDI — mekanik, melodik değil
  | "musluk"   // musluk açıldı/kapandı — kısa metalik tıkırtı
  | "sicrama"  // su döküldü/taştı — ıslak sıçrama
  | "hizlan"   // HIZ RAMPASI / turbo — hava hışırtısı + yükselen parıltı
  // 🏎️ Kelime Yarışı sürüş hissi (drift → kıvılcım → mini turbo, çarpışma)
  | "kaymaHop" // drift başı "hop" — kısa lastik cıvıltısı (sık: titremez)
  | "kademe"   // drift kıvılcımı kademe atladı — "tıng", kademeyle tizleşir (`seri` = 1..3)
  | "miniTurbo" // drift bitti, itiş — kısa "fıss" + yükselen ton, kademeyle büyür
  | "tosla"    // iki kart yan yana sürtündü — lastik gibi tok "bonk" (ceza DEĞİL)
  // 🌩️ Somurtkan Bulut (Kelime Macerası bölüm sonu)
  | "gok"      // şimşek ÇAKTI — alçak gürleme (gürültü), korkutucu değil
  | "uyari"    // saldırı UYARISI başladı — iki kısa çınlama
  | "gidik"    // bulut vuruldu (gıdıklandı) — parlak "pıt-pırıl"
  | "hapsu"    // yanlış cevap — bulut hapşırır (ceza değil, komiklik)
  | "dalis"    // bulut ALANA dalıyor — çizgi film düşüş ıslığı
  | "gum"      // bulut yere ÇARPTI — boğuk vuruş + çarpma patlaması + "puf"
  // 🍬 Üçlü Eşleştir (docs/eslestirme-tasarim.md → "Ses")
  | "secim"    // şeker seçildi — minik tık (sık: titremez)
  | "takas"    // iki şeker yer değiştirdi — kısa hışırtı
  | "geriDon"  // geçersiz takas — YUMUŞAK "bıvup" (ceza sesi DEĞİL)
  | "sekerPop" // eşleşme patladı — zincirde pentatonik merdivenle TIRMANIR
  | "sekerTik" // özel taşın vurduğu şeker — kısık, kısa, o da tırmanır
  | "ozelDogdu" // özel şeker doğdu — üç notalık parıltı
  | "roket"    // ok şekeri fırladı — yükselen hava süpürmesi
  | "kutuPatla" // hediye kutusu patladı — pop + konfeti çıtırtısı
  | "kelebek"  // kelebek havalandı — kanat pırpırı
  | "gokkusagi" // gökkuşağı topu — sihirli glissando + çanlar
  | "kombo"    // iki özel şeker birleşti — dolgun akor
  | "karistir" // hamle kalmadı, tahta karıştı — girdap hışırtısı
  | "hedefTik" // siparişe uçan resim panele vardı — "tink"
  | "ovgu";    // zincir övgüsü (Süper!/Harika!) — seviyeyle yükselen üç nota

/**
 * ⚠️ SERİ ARTTIKÇA TİZLEŞİR (Mario'nun para sesi kuralı): aynı sesi 40 kez
 * duymak tekdüze; her toplayışta yarım ses yukarı çıkmak "biriktiriyorum"
 * hissi verir. 12 adımda tavan yapar, yoksa duyulamaz frekanslara çıkıyor.
 */
const SERI_TAVAN = 12;
/** Şeker patlamasının merdiveni (yarım ses cinsinden, do majör pentatonik). */
const PENTATONIK = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
function seriPerdesi(seri = 0): number {
  return Math.pow(2, Math.min(seri, SERI_TAVAN) / 24);   // yarım ses = 2^(1/24)… çeyrek ton
}

/**
 * Her ses türünün VARSAYILAN titreşimi.
 *
 * ⚠️ SIK YAPILAN HAREKETLER TİTREMEZ (`zipla`, `kaydir`, `ates`): Uçan Kuş'ta
 * ölçtük, 26 saniyede 62 kanat çırpışı oluyor — her birinde titremek hem
 * rahatsız edici hem pil yakıcı. Titreşim ÖNEMLİ anlara ayrılır.
 * ⚠️ VARSAYILAN sfx'in İÇİNDE: 15 oyunda tek tek `titre()` çağırmak
 * unutulmaya açıktı (ölçtük — 4 oyunda ses vardı, titreşim yoktu).
 */
const VARSAYILAN_TITRESIM: Partial<Record<JuiceSfx, Titresim>> = {
  topla: "hafif",
  // ⚠️ `hopla` TİTREMEZ (`zipla` ile aynı gerekçe): platform oyununda çocuk
  // dakikada onlarca kez zıplıyor, her birinde titremek hem rahatsız edici
  // hem pil yakıcı. `yay` seyrek ve BÜYÜK bir olay — o titrer.
  yay: "basari",
  guc: "basari",
  carp: "sert",
  patlat: "hafif",
  seri: "basari",
  sayim: "hafif",
  start: "basari",
  bitis: "basari",
  kutlama: "basari",
  kilit: "hafif",
  musluk: "hafif",
  sicrama: "sert",
  gok: "sert",
  gidik: "basari",
  gum: "sert",
  hizlan: "hafif",
  // 🏎️ Drift kademesi ve hop SIK (her virajda) → titremez. Mini turbo virajda
  // bir kez, çarpışma seyrek → hafif.
  miniTurbo: "hafif",
  tosla: "hafif",
  // 🍬 Üçlü Eşleştir: patlama/seçim/takas SIK olur, titremez; oyuncunun kendi
  // eşleşmesi oyundan `titresim: "hafif"` ile ayrıca istenir. Özel taşlar titrer.
  ozelDogdu: "orta",
  roket: "orta",
  kutuPatla: "sert",
  kelebek: "hafif",
  gokkusagi: "basari",
  kombo: "sert",
  karistir: "hafif",
  // ⚠️ Çamur TİTREMEZ: çamurun içinde her adımda çalıyor (saniyede ~2-3 kez).
  // "Sık yapılan hareket titremez" kuralı — yukarıdaki nota bak.
};

export function sfx(kind: JuiceSfx, opts?: { seri?: number; titresim?: Titresim | false }) {
  const t = opts?.titresim === undefined ? VARSAYILAN_TITRESIM[kind] : opts.titresim;
  if (t) titre(t);
  const k = seriPerdesi(opts?.seri);
  switch (kind) {
    case "topla":
      tone(1320 * k, 0.05, "triangle", 0, 0.13);
      tone(1980 * k, 0.07, "triangle", 0.04, 0.11);
      break;
    case "guc":
      tone(784, 0.08, "triangle", 0, 0.16);
      tone(1046, 0.08, "triangle", 0.07, 0.16);
      tone(1568, 0.16, "triangle", 0.14, 0.17);
      break;
    case "zipla":
      tone(420, 0.07, "sine", 0, 0.11);
      tone(700, 0.06, "sine", 0.04, 0.09);
      break;
    /**
     * PLATFORM ZIPLAMASI — kullanıcı şartı: "Macera oyununa, Super Mario
     * gibi olan oyuna zıplarken zıplama sesi ekle."
     *
     * ⚠️ OYUNDA ZIPLAMA SESSİZDİ. Ölçüldü: `PlatformGame` yalnız `coin`,
     * `dove` ve `stomp` çalıyordu; oyunun EN SIK yapılan hareketinin hiç
     * karşılığı yoktu — çocuk tuşa basıyor, ekran tepki veriyor, kulak
     * boş kalıyordu.
     *
     * ⚠️ NEDEN `zipla` DEĞİL: o ses iki SABİT perdeli sine (Uçan Kuş'un
     * kanat çırpışı, Köprü, İniş…) ve saniyede birkaç kez çalacak kadar
     * silik. Platform zıplaması TÜRÜN İMZASIDIR ve bilgi taşır: hızla
     * YUKARI kayan perde "yukarı gidiyorum" demektir (bkz. `kayanTon`).
     * Altındaki sine gövdedir — telefon hoparlöründe tek başına kare
     * dalga cılız kalıyor.
     */
    case "hopla":
      // ⚠️ KARE DALGA DEĞİL ÜÇGEN. Mario'nun sesi darbe dalgasıdır ama
      // ÖLÇTÜK: kare dalgayla bu sesin tayf merkezi 4285 Hz çıkıyor, yani
      // uygulamanın EN PARLAK sesi oluyordu — üstelik en sık duyulanı.
      // (Karşılaştırma: `topla` 2666 Hz, `patlat` 623 Hz.) Üçgenle 806 Hz;
      // "zıplama" bilgisini zaten TİMBRE değil SÜPÜRME taşıyor.
      kayanTon({ bas: 300, son: 820, dur: 0.15, type: "triangle", gain: 0.10 });
      kayanTon({ bas: 150, son: 410, dur: 0.17, type: "sine", gain: 0.06 });
      break;
    /**
     * ZIPLAMA YAYI ("BOING!") — normal zıplamanın 2.4 katı yükseğe fırlatır
     * (`SPRING_V`), o yüzden sesi de AYRI olmalı: aynı sesle çalarsa çocuk
     * yaya bastığını kulaktan anlayamaz. Süpürme daha yükseğe çıkar, sonra
     * GERİ SARKAR — çizgi filmlerdeki yay sesinin o titreyen kuyruğu.
     */
    case "yay":
      kayanTon({ bas: 320, son: 1180, dur: 0.12, type: "triangle", gain: 0.11 });
      kayanTon({ bas: 1180, son: 620, dur: 0.20, type: "triangle", gain: 0.07, startOffset: 0.11 });
      kayanTon({ bas: 160, son: 520, dur: 0.14, type: "sine", gain: 0.05 });
      break;
    case "carp":
      tone(190, 0.10, "square", 0, 0.13);
      tone(120, 0.16, "sine", 0.05, 0.12);
      break;
    case "patlat":
      tone(900, 0.04, "square", 0, 0.10);
      tone(300, 0.09, "sine", 0.02, 0.12);
      break;
    case "kaydir":
      tone(560, 0.05, "sine", 0, 0.07);
      tone(760, 0.05, "sine", 0.03, 0.06);
      break;
    case "ates":
      // ⚠️ KISIK ve KISA: oyuncu saniyede birkaç kez ateş ediyor; normal
      // seviyede çalarsa harflerin sesini bastırıyor.
      tone(880, 0.04, "square", 0, 0.05);
      tone(520, 0.05, "square", 0.02, 0.04);
      break;
    case "seri":
      tone(1046, 0.07, "triangle", 0, 0.15);
      tone(1318, 0.07, "triangle", 0.06, 0.15);
      tone(1568, 0.07, "triangle", 0.12, 0.15);
      tone(2093, 0.18, "triangle", 0.18, 0.14);
      break;
    case "camur": {
      /**
       * ÇAMUR "ŞLOP"U — periyodik bir ton DEĞİL, SÜZÜLMÜŞ GÜRÜLTÜ. Çamur
       * sesinin ıslaklığı, ayak gömülüp çıkarken filtre kesme frekansının
       * hızla süpürülmesinden ve yüksek rezonanstan (Q) geliyor. Altta kısa
       * bir hava kabarcığı "blop"u var.
       * ⚠️ Her adım HAFİFÇE FARKLI (`r`): aynı şlop üst üste çalınca mekanik
       * duyuluyor; gerçek çamur her adımda başka ses çıkarır.
       */
      const r = 0.85 + Math.random() * 0.3;
      gurultu({ dur: 0.17, bas: 240 * r, tepe: 900 * r, son: 170, q: 7, gain: 0.11 });
      tone(96 * r, 0.1, "sine", 0.01, 0.09);
      tone(150 * r, 0.07, "sine", 0.05, 0.05);
      break;
    }
    /**
     * ⚠️ YARIŞ BAŞLANGICI İKİ SESTİR, TEK SES DEĞİL. Motor sporlarının
     * (ve atletizmin) evrensel deseni: **aynı perdede N kısa tik, sonra
     * DAHA TİZ ve DAHA UZUN bir işaret**. Perde 3-2-1'de kasten
     * DEĞİŞMEZ — "başla"nın farklı olduğu ancak öncekiler tekdüze olunca
     * anlaşılır; yükselen bir sayım son notayı sıradanlaştırır.
     *
     * Tikin altındaki alçak vuruş telefon hoparlörü içindir: 700 Hz'lik
     * ince bir bip küçük hoparlörde cılız duyuluyor, 180 Hz'lik kısa
     * "tok" ona gövde veriyor. Üstüne çok kısık bir MOTOR BLİBİ — pilotlar
     * ızgarada gazı böyle tıklatır; sesi "geri sayım" değil "YARIŞ geri
     * sayımı" yapan şey bu.
     */
    /**
     * ⚠️ SU DA GÜRÜLTÜDÜR (`camur` ile aynı gerekçe): akan/sıçrayan suyun
     * hiçbir periyodik bileşeni yok. `sicrama` geniş bantla başlayıp
     * alçalan bir süpürme (damlaların dağılması) + iki kısa "tık" damla.
     * Sürekli akış sesi burada DEĞİL, `audio.ts` → `suDongusu` içinde:
     * orası bir olay değil bir DURUM (bkz. motor/rüzgâr katmanları).
     */
    case "sicrama": {
      const r = 0.9 + Math.random() * 0.25;
      gurultu({ dur: 0.42, bas: 2200 * r, tepe: 3000 * r, son: 320, q: 2.4, gain: 0.12 });
      tone(520 * r, 0.07, "sine", 0.06, 0.05);
      tone(380 * r, 0.09, "sine", 0.16, 0.045);
      break;
    }
    /** Musluk kolu: tek, kısa, rezonanslı bir tıkırtı — metal üstüne metal. */
    case "musluk":
      gurultu({ dur: 0.1, bas: 900, tepe: 2400, son: 1100, q: 9, gain: 0.07 });
      tone(1320, 0.05, "square", 0.01, 0.035);
      break;
    case "sayim":
      tone(700, 0.13, "square", 0, 0.10);
      tone(180, 0.09, "sine", 0, 0.10);
      motor({ dur: 0.20, bas: 88, son: 132, gain: 0.045, q: 6, startOffset: 0.02 });
      break;
    /**
     * BAŞLA: tiz + uzun düdük (sayım tikinin bir buçuk oktav üstü), üstüne
     * MOTOR KALKIŞI (perde 110 → 460 Hz, gaz açılıyor) ve kısa bir LASTİK
     * CIYAKLAMASI (yüksek Q'lu gürültü — ıslık gibi, `gurultu`nun çamurda
     * kullanılan hâlinin tiz karşılığı).
     */
    case "start":
      tone(1046, 0.42, "square", 0, 0.13);
      tone(1568, 0.34, "triangle", 0.02, 0.08);
      motor({ dur: 0.75, bas: 110, son: 460, gain: 0.10, q: 7 });
      // ⚠️ CIYAKLAMA ISLIK DEĞİL. Eskiden 2400-3400 Hz'de Q 14 idi; o kadar
      // dar bir bant gürültü değil TİZ BİR DÜDÜK verir ve kullanıcı yarışın
      // sesini "gürültülü" diye bildirdi. Kart lastiği daha alçak ve geniş
      // bantlı sürtünür — `KartGame`'in sürekli lastik katmanıyla aynı
      // bölgede (900-1700 Hz) kalsın ki iki ses aynı araca ait duyulsun.
      gurultu({ dur: 0.34, bas: 1500, tepe: 2200, son: 700, q: 6, gain: 0.04, startOffset: 0.06 });
      break;
    case "bitis":
      tone(659, 0.10, "triangle", 0, 0.17);
      tone(880, 0.10, "triangle", 0.09, 0.17);
      tone(1046, 0.10, "triangle", 0.18, 0.17);
      tone(1318, 0.26, "triangle", 0.27, 0.18);
      break;
    /**
     * KUTLAMA — bölüm tamamlandı.
     *
     * ⚠️ NEDEN ALKIŞ DEĞİL (kullanıcı: "alkış sesi kötü durur, başka biriyle
     * düşün" — haklı, üç ayrı sebep):
     *  1. Gerçek alkış KAYIT ister. Bu uygulamada hazır ses dosyası YOK,
     *     her şey WebAudio ile sentezleniyor (audio.ts'teki kural) ve bu
     *     ortamdan ses bankalarına erişim de kapalı.
     *  2. Sentetik alkış = süzülmüş gürültü patlamaları; telefon
     *     hoparlöründe alkışa değil PARAZİTE/YAĞMURA benziyor.
     *  3. Alkış bir KALABALIK sesidir. Tek başına çalışan çocuğa sahte bir
     *     seyirci eklemek, uygulamanın "kendi rekorun, kıyas yok" ilkesiyle
     *     de çelişir.
     * Yerine ÇAN + KIVILCIM: yükselen dört nota (bitiş'in daha geniş hâli,
     * son nota UZUN) + üstüne serpiştirilmiş kısa tiz "çıt"lar — konfetinin
     * kulaktaki karşılığı. Alttaki alçak vuruş telefon hoparlörüne gövde
     * verir (ince tiz sesler küçük hoparlörde cılız kalıyor).
     * ⚠️ MÜZİK DEĞİL: ölçü/ritim/akort yok, tek atımlık bildirim tonu —
     * `bitis` ve `start` ile aynı aile (bkz. dosya başındaki kural).
     */
    case "kutlama": {
      // gövde: yükselen dört nota, sonuncusu uzun
      tone(523, 0.12, "triangle", 0, 0.17);
      tone(659, 0.12, "triangle", 0.10, 0.17);
      tone(784, 0.12, "triangle", 0.20, 0.17);
      tone(1046, 0.45, "triangle", 0.30, 0.19);
      // alçak vuruş — küçük hoparlörde gövde
      tone(131, 0.22, "sine", 0, 0.13);
      // kıvılcımlar: 7 kısa tiz çıt, düzensiz aralıklarla (ritim OLUŞMASIN)
      const kivilcim = [
        [1568, 0.34], [2093, 0.44], [1760, 0.57], [2637, 0.63],
        [2093, 0.75], [3136, 0.82], [2349, 0.95],
      ] as const;
      for (const [f, t0] of kivilcim) tone(f, 0.06, "sine", t0, 0.055);
      break;
    }
    /**
     * KİLİT AÇILDI — "yeni bölüm/harf açıldı" bildirimi.
     *
     * ⚠️ KUTLAMADAN AYRI DUYULMALI: ikisi arka arkaya çalabiliyor (bölümü
     * bitir → sonraki bölüm açıldı). İkisi de çan olsaydı çocuk tek bir
     * uzun ses duyardı. Bu yüzden kilit MELODİK DEĞİL, MEKANİK: iki kısa
     * "tık" (yüksek Q'lu gürültü = mandal), alçak bir "tok" (kilit dili),
     * sonra yükselen bir parıltı (kapı açıldı). Tek perde bile taşımıyor,
     * dolayısıyla melodiyle karışması mümkün değil.
     */
    /**
     * 🌩️ GÖK GÜRLEMESİ — gürültüdür, ton değil (`camur`daki ilke). Alçak
     * bantta uzun bir "gürrr" + başta kısa bir çatırtı. ⚠️ KISIK: çocuk
     * oyunu; amaç ürkütmek değil, "şimşek çaktı" bilgisini kulağa vermek.
     * Telefon hoparlörü 700 Hz altını basmıyor, o yüzden çatırtı tizde.
     */
    case "gok":
      gurultu({ dur: 0.09, bas: 3200, tepe: 5200, son: 1800, q: 1.5, gain: 0.08 });
      gurultu({ dur: 0.9, bas: 520, tepe: 900, son: 160, q: 1.2, gain: 0.13, startOffset: 0.04 });
      tone(62, 0.5, "sine", 0.05, 0.1);
      break;
    /** Saldırı uyarısı: aynı perdede iki kısa çınlama — "dikkat, geliyor". */
    case "uyari":
      tone(1320, 0.06, "triangle", 0, 0.08);
      tone(1320, 0.06, "triangle", 0.12, 0.08);
      break;
    /** Bulut ışık aldı: yükselen üç parıltı + yumuşak "pıt" — acı değil gıdık. */
    case "gidik":
      tone(880, 0.07, "triangle", 0, 0.12);
      tone(1318, 0.07, "triangle", 0.06, 0.12);
      tone(1760, 0.14, "triangle", 0.12, 0.11);
      gurultu({ dur: 0.12, bas: 1800, tepe: 3400, son: 1200, q: 3, gain: 0.05 });
      break;
    /** Hapşırık: "ha—" (yükselen) + "pşu" (gürültü patlaması). Komik, cezasız. */
    case "hapsu":
      kayanTon({ bas: 380, son: 620, dur: 0.22, type: "triangle", gain: 0.07 });
      gurultu({ dur: 0.22, bas: 2400, tepe: 3600, son: 900, q: 1.5, gain: 0.11, startOffset: 0.24 });
      break;
    /**
     * 🌩️ BULUT ALANA DALIYOR — kullanıcı şartı: "yağmur yağması yerine
     * kendini o alana çarpsın, alana çarpma sesi gelsin". Dalış 0.2 sn
     * kadar sürüyor; bu, çarpmadan HEMEN önceki düşüş ıslığı (çizgi filmin
     * "fiiiuuu"su). Perde AŞAĞI kayar: yukarı süpüren `hopla`nın tersi —
     * kulak yönü sesten okur.
     */
    case "dalis":
      kayanTon({ bas: 1500, son: 520, dur: 0.2, type: "sine", gain: 0.06 });
      gurultu({ dur: 0.2, bas: 2400, tepe: 3000, son: 900, q: 2, gain: 0.035 });
      break;
    /**
     * 🌩️ BULUT YERE ÇARPTI ("güm"). Üç katman, üçü de bir iş görür:
     *  · DÜŞEN VURUŞ (`motor`, testere 160 → 48 Hz): ağırlık. Testerenin
     *    harmonikleri telefon hoparlörünün bastığı banda (~700 Hz+) taşar;
     *    düz sinüs orada HİÇ duyulmazdı (bkz. telefon hoparlörü notu).
     *  · ÇARPMA PATLAMASI (gürültü, kesme 2600 → 150 Hz): çarpmanın kendisi —
     *    parlak başlayıp hemen boğuklaşan gürültü "yere vurdu" der.
     *  · "PUF" (yumuşak, alçak gürültü): bulut PAMUKTUR, taş değil — sesin
     *    sonu tok değil pofuduk. Korkutucu değil, komik-ağır.
     * Alt taban (55 Hz sinüs) yalnız kulaklıkta hissedilir; telefonda iş
     * görmez ama zarar da vermez.
     */
    case "gum":
      motor({ dur: 0.3, bas: 160, son: 48, gain: 0.14, q: 2.5 });
      gurultu({ dur: 0.38, bas: 2600, tepe: 1200, son: 150, q: 1.1, gain: 0.2 });
      tone(55, 0.34, "sine", 0, 0.14);
      gurultu({ dur: 0.26, bas: 900, tepe: 500, son: 200, q: 0.8, gain: 0.08, startOffset: 0.07 });
      break;
    /**
     * 🏁 HIZ RAMPASI / TURBO — kullanıcı şartı: "hızlandırırken bir hızlanma
     * sesi eklesin ama güzel bir ses olsun". Kelime Yarışı'ndaki rampa
     * SESSİZDİ (koşul hiç doğru olmuyordu, bkz. `rampaAdimi`, _kartPist.ts).
     * Hız hissini veren iki şey birlikte: HAVA HIŞIRTISI (gürültünün kesmesi
     * 500 → 4200 Hz'e açılır — rüzgâr birden sertleşir) ve YUKARI SÜPÜREN
     * perde (üçgen, oktav katıyla parıltı). Sonda iki notalık kısa bir
     * "tiring" — rampanın ÖDÜL olduğunu söyler, motor değil.
     * ⚠️ Kare dalga YOK: `hopla`da ölçüldüğü gibi kare dalga tayf merkezini
     * 4 kHz'e fırlatıp uygulamanın en cırlak sesi yapardı.
     */
    case "hizlan":
      gurultu({ dur: 0.5, bas: 500, tepe: 4200, son: 1400, q: 2.2, gain: 0.1 });
      kayanTon({ bas: 330, son: 1320, dur: 0.32, type: "triangle", gain: 0.125 });
      kayanTon({ bas: 660, son: 2640, dur: 0.28, type: "sine", gain: 0.05, startOffset: 0.05 });
      tone(1318, 0.08, "triangle", 0.3, 0.085);
      tone(1976, 0.16, "triangle", 0.36, 0.085);
      break;
    // ---------------------------------------------------------- 🍬 Üçlü Eşleştir
    // ⚠️ TELEFON HOPARLÖRÜ ~700 Hz ALTINI BASMIYOR (hoparlor.mjs): bütün bu
    // seslerin gövdesi 900 Hz üstünde; alçak "güm"ler yalnız kulaklıkta
    // hissedilen EK katmandır.
    case "secim":
      tone(1480, 0.035, "triangle", 0, 0.07);
      tone(2220, 0.025, "sine", 0.012, 0.035);
      break;
    case "takas":
      gurultu({ dur: 0.11, bas: 1100, tepe: 2700, son: 1500, q: 1.4, gain: 0.05 });
      kayanTon({ bas: 780, son: 1200, dur: 0.09, type: "sine", gain: 0.035 });
      break;
    case "geriDon":
      // ⚠️ "Bzzt" DEĞİL: Candy Crush'ın ses tasarımında olumsuz geri bildirim
      // neredeyse yok. Aşağı kayan yumuşak bir "bıvup" — "olmadı, yine dene".
      kayanTon({ bas: 900, son: 600, dur: 0.11, type: "triangle", gain: 0.07 });
      tone(640, 0.06, "sine", 0.1, 0.045);
      break;
    case "sekerPop":
    case "sekerTik": {
      // ⚠️ ZİNCİR PERDEDEN OKUNUR: her halka pentatonik merdivende bir basamak
      // yukarı (yarım ses adımı tekdüze "kayma" gibi; pentatonik her yerde
      // uyumlu, hep "doğru" duyulur). Tavan 9. basamak (~3.5 kHz).
      const basamak = PENTATONIK[Math.min(opts?.seri ?? 0, PENTATONIK.length - 1)];
      const kisik = kind === "sekerTik";
      const f = (kisik ? 1318.5 : 1046.5) * Math.pow(2, basamak / 12);
      tone(f, kisik ? 0.045 : 0.08, "triangle", 0, kisik ? 0.065 : 0.12);
      if (!kisik) tone(f * 2, 0.05, "sine", 0.004, 0.04);
      gurultu({ dur: kisik ? 0.025 : 0.035, bas: 2600, tepe: 5200, son: 2400, q: 0.9, gain: kisik ? 0.03 : 0.05 });
      break;
    }
    case "ozelDogdu":
      tone(1318, 0.07, "triangle", 0, 0.11);
      tone(1760, 0.07, "triangle", 0.05, 0.11);
      tone(2637, 0.16, "triangle", 0.1, 0.1);
      gurultu({ dur: 0.3, bas: 4200, tepe: 7600, son: 5200, q: 1.1, gain: 0.03, startOffset: 0.04 });
      break;
    case "roket":
      gurultu({ dur: 0.34, bas: 800, tepe: 4200, son: 5600, q: 1.3, gain: 0.09 });
      kayanTon({ bas: 620, son: 2480, dur: 0.26, type: "triangle", gain: 0.05 });
      break;
    case "kutuPatla": {
      gurultu({ dur: 0.26, bas: 5200, tepe: 2600, son: 520, q: 0.8, gain: 0.13 });
      tone(165, 0.2, "sine", 0, 0.13);
      tone(988, 0.08, "triangle", 0.02, 0.08);
      // konfeti çıtırtısı: düzensiz aralıklı tiz çıtlar (ritim OLUŞMASIN)
      const kivilcim = [[2349, 0.08], [3136, 0.13], [2637, 0.19], [3520, 0.24], [2093, 0.31]] as const;
      for (const [f, t0] of kivilcim) tone(f, 0.05, "sine", t0, 0.05);
      break;
    }
    case "kelebek":
      for (let i = 0; i < 4; i++) {
        gurultu({ dur: 0.045, bas: 1700, tepe: 2900, son: 2000, q: 2.2, gain: 0.04, startOffset: i * 0.065 });
      }
      kayanTon({ bas: 980, son: 1760, dur: 0.24, type: "sine", gain: 0.035 });
      break;
    case "gokkusagi":
      kayanTon({ bas: 784, son: 3136, dur: 0.42, type: "triangle", gain: 0.06 });
      [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, 0.18, "sine", 0.06 + i * 0.075, 0.05));
      gurultu({ dur: 0.5, bas: 3800, tepe: 7200, son: 4200, q: 1, gain: 0.03 });
      break;
    case "kombo":
      for (const f of [1046, 1318, 1568, 2093]) tone(f, 0.32, "triangle", 0, 0.065);
      tone(131, 0.26, "sine", 0, 0.12);
      gurultu({ dur: 0.3, bas: 4800, tepe: 2400, son: 700, q: 0.8, gain: 0.1 });
      break;
    case "karistir":
      gurultu({ dur: 0.5, bas: 700, tepe: 3200, son: 900, q: 1.5, gain: 0.06 });
      kayanTon({ bas: 660, son: 1320, dur: 0.22, type: "sine", gain: 0.035 });
      kayanTon({ bas: 1320, son: 880, dur: 0.22, type: "sine", gain: 0.03, startOffset: 0.24 });
      break;
    case "hedefTik":
      tone(2093, 0.05, "triangle", 0, 0.08);
      tone(2637, 0.07, "triangle", 0.04, 0.07);
      break;
    case "ovgu": {
      const kok = 784 * Math.pow(2, (Math.min(opts?.seri ?? 0, 4) * 2) / 12);
      tone(kok, 0.08, "triangle", 0, 0.1);
      tone(kok * 1.26, 0.08, "triangle", 0.07, 0.1);
      tone(kok * 1.5, 0.2, "triangle", 0.14, 0.1);
      break;
    }
    // ---------------------------------------------------------- 🏎️ Kelime Yarışı
    // ⚠️ Gövdeleri 700 Hz ÜSTÜNDE (telefon hoparlörü altını basmıyor) ve
    // KISIK: her virajda çalıyorlar, motorun ve soru sesinin önüne geçmemeli.
    // Oyun bunları soru penceresinde ve kayıt çalarken HİÇ çalmaz
    // (`surusSesi`, KartGame).
    case "kaymaHop":
      kayanTon({ bas: 520, son: 780, dur: 0.07, type: "triangle", gain: 0.05 });
      gurultu({ dur: 0.08, bas: 900, tepe: 1700, son: 1100, q: 3, gain: 0.035 });
      break;
    case "kademe": {
      // MAVİ → TURUNCU → MOR: her kademe bir üst nota (re · fa · la), morda
      // oktav üstü bir parıltı daha — "büyüdü" kulakta da okunur.
      const kademe = Math.max(1, Math.min(3, Math.round(opts?.seri ?? 1)));
      const f = [1175, 1397, 1760][kademe - 1];
      tone(f, 0.09, "triangle", 0, 0.075);
      tone(f * 1.5, 0.12, "sine", 0.03, 0.04);
      if (kademe === 3) tone(f * 2, 0.1, "sine", 0.07, 0.035);
      break;
    }
    case "miniTurbo": {
      const kademe = Math.max(1, Math.min(3, Math.round(opts?.seri ?? 1)));
      gurultu({ dur: 0.26 + 0.08 * kademe, bas: 600, tepe: 3000 + 500 * kademe, son: 1200, q: 1.8, gain: 0.06 + 0.015 * kademe });
      kayanTon({ bas: 300 + 40 * kademe, son: 900 + 200 * kademe, dur: 0.22, type: "triangle", gain: 0.075 });
      break;
    }
    case "tosla":
      kayanTon({ bas: 430, son: 250, dur: 0.09, type: "triangle", gain: 0.085 });
      tone(880, 0.035, "sine", 0, 0.035);
      gurultu({ dur: 0.06, bas: 800, tepe: 1500, son: 700, q: 1.5, gain: 0.045 });
      break;
    case "kilit":
      gurultu({ dur: 0.05, bas: 2600, tepe: 4200, son: 2000, q: 12, gain: 0.07 });
      gurultu({ dur: 0.05, bas: 2600, tepe: 4200, son: 2000, q: 12, gain: 0.07, startOffset: 0.09 });
      tone(147, 0.16, "sine", 0.09, 0.14);
      gurultu({ dur: 0.42, bas: 700, tepe: 3600, son: 5200, q: 3, gain: 0.05, startOffset: 0.18 });
      break;
  }
}

// Titreşim ayrı modülde (döngüsel import olmasın — audio.ts de kullanıyor).
export { titresimAcik, setTitresimAcik } from "@/lib/titresim";
export { titre } from "@/lib/titresim";
export type { Titresim } from "@/lib/titresim";

// ------------------------------------------------------------ ekran sarsıntısı

/**
 * Kısa ekran sarsıntısı için CSS sınıfı üretir.
 *
 * ⚠️ TRANSFORM İLE, layout ile DEĞİL: `top/left` oynatmak her karede yeniden
 * yerleşim tetikliyor ve zaten kasan cihazda kareyi düşürüyor. `translate`
 * yalnız derleme (composite) katmanında çalışır.
 * ⚠️ Sarsıntı OYUN ALANINA uygulanır, `body`'ye değil: bütün sayfayı
 * sarsmak yazıyı okunmaz yapıyor ve mide bulandırıyor (kullanıcı çocuk).
 */
// ⚠️ TEK KAYNAK: görsel taraf `gameFeel.ts`'e taşındı (travma modeli, donma
// karesi, ezilme-uzama, parçacıklar). Burası yalnız geriye dönük yeniden
// dışa aktarım — eskiden burada tanımlıydı ve HİÇBİR oyun kullanmıyordu.
export { SARSINTI_SINIFI, useSarsinti, createSarsinti, createHitstop } from "@/lib/gameFeel";
