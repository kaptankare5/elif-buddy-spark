// 🏘️ Kelime Çiftliği — DAĞ KÖYÜ (saf kurallar; React/three yok).
//
// `docs/ciftlik-ana-plan.md` §9.5. Kullanıcı: *"maden farklı bir mekânda değil, evin hemen dibinde…
// bir köy yapabilirsin."* Sonra (12 Kasım 2026): *"keşfedecek alanlar olsun, çok küçük geldi; başka
// insanların evleri de olsun; evdeki müzeyi ayrı bir ev yap."* Köy bu yüzden büyüdü (22×16 → 38×20) ve
// üç mahallesi var:
//   ORTA (meydan)  — Demirci, Manav, Aşçı, kaplıca, Anıt Yolu, kuzeyde maden ağzı
//   BATI (evler)   — üç komşunun evi: kapısını çal, konuş, günde bir küçük hediye al
//   DOĞU           — 🏛️ Müze binası (koleksiyon salonu artık burada), gölet ve kütüklü koru
// Köşelerde dört SAKLI SANDIK var (her biri bir kez): köyü dolaşan çocuk ödüllenir.
// Çiftlikteki satış sandığı her şeyi taban fiyata alır; köydeki alıcılar %25 fazla öder — köye gitmek
// KAZANDIRIR ama zorunlu değildir.
import { HAMAM_ACIK, anahtarCoz, anahtarFiyati, enerjiAzamiD, seviyeOf, YEMEK_SIRASI, YEMEKLER, EKINLER, EKIN_SIRASI, URUNLER, type CiftlikDurum, type UrunId } from "./_ciftlikMantik";
import { anitHucresiMi, ustaYeri, type OnarimId } from "./_ciftlikOnarim";
import { KX, KZ } from "./_ciftlikKoyOlcek";

/** Köyün dünyadaki yeri (öteki ayrı alanlar gibi adanın çok uzağında) ve boyu (hücre). */
// 🌲 Köy doğuya büyüdü (38 → 50): Doğu Korusu. Kullanıcı: *"haritayı büyüt… köyü vesaire"*. Eski her şey yerinde.
// 🏘️ Köy AÇILDI (50×20 → 70×30): her şeyin arası genişledi (`_ciftlikKoyOlcek.ts`).
export const KOY = { x0: 900, z0: 200, gen: 70, uzun: 30 };
/** Güney kenarındaki çıkış açıklığı (yerel x aralığı): buradan çıkan çiftliğe döner. */
export const KOY_CIKIS = { x0: KX(17), x1: KX(17) + 3 };
/**
 * 🚶 Köye varış ve köyden çıkış (kullanıcı, 24 Kasım 2026: *"köyün ortasından başlamasın, yolun devamıymış gibi olsun"*;
 * *"aşağı gidince direkt çiftliğe ulaşıyor, yol bitmeden"*). Kamera güneyde durur: köyün güney kenarı ekranın üstten
 * `KOY_KENAR_ORAN`'ında (≈ %68) kalır, altında çizili çıkış yolu sürer; alt düğmeler (joystick, sepet, eylem) ondan aşağıda.
 * Çiftlikten gelen çocuk o çizili yolda (`KOY_VARIS_BAS`, düğmelerin üstünde) belirir, ekran açılırken otomatik adımla
 * köyün içine (`KOY_VARIS_Z`) yürür, yüzü kuzeye. Çıkan çocuk kenarı geçip `KOY_CIKIS_Z`'ye varınca (düğmelerin üstünde
 * görünür) kısa bir otomatik adım atar, ekran kararır, çiftliğe döner. Varış yeri çıkış tetiğinden 3 blok uzak: döngü olmaz.
 */
export const KOY_KENAR_ORAN = 0.68;
export const KOY_VARIS_Z = KOY.uzun - 1.5;
export const KOY_VARIS_BAS = KOY.uzun + 2;
export const KOY_CIKIS_Z = KOY.uzun + 1.5;
/** Kuzeydeki maden ağzı (2 blok geniş) ve önündeki kare. */
export const KOY_MADEN = { x0: KOY_CIKIS.x0 + 1, x1: KOY_CIKIS.x0 + 2, z: 0 };
export const KOY_MADEN_ONU = { x: KOY_CIKIS.x0 + 2, z: 2.1 };
/** Yatay yolların satırları (batıdan doğuya bütün köyü geçer). */
export const KOY_YOL_SATIRLARI: Array<[number, number]> = [[KZ(5), KZ(5) + 1], [KZ(11), KZ(11) + 1]];

export type KoyTezgah = "demirci" | "manav" | "asci" | "marangoz" | "madenci" | "tohumcu";
/** Sepetten mal ALAN tezgâhlar (ötekiler bir şey yapar ya da satar). */
export type KoyAlici = "manav" | "asci";
export const KOY_TEZGAH_SIRASI: KoyTezgah[] = ["demirci", "manav", "asci", "marangoz", "madenci", "tohumcu"];
/** Tezgâh: `x..x+gen` karelerini kaplar, `z` satırında durur; çocuk GÜNEYİNDEN yaklaşır. */
export const KOY_TEZGAHLARI: Record<KoyTezgah, { ikon: string; ad: string; adEn: string; x: number; z: number; gen: number }> = {
  demirci: { ikon: "⚒️", ad: "Demirci", adEn: "Blacksmith", x: KX(11), z: KZ(4), gen: 3 },
  manav: { ikon: "🥕", ad: "Manav", adEn: "Greengrocer", x: KX(24), z: KZ(10), gen: 3 },
  asci: { ikon: "🍲", ad: "Aşçı", adEn: "Cook", x: KX(11), z: KZ(10), gen: 3 },
  // 🪚 Marangoz Atölyesi (arkasında kendi binası: `KOY_MARANGOZ`) ve ⛏️ maden ağzının yanındaki Madenci.
  marangoz: { ikon: "🪚", ad: "Marangoz", adEn: "Carpenter", x: KX(6), z: KZ(4), gen: 3 },
  madenci: { ikon: "⛏️", ad: "Madenci", adEn: "Miner", x: KOY_CIKIS.x1 + 1, z: KZ(3), gen: 2 },
  // 🌱 Tohumcu: ana caddenin doğu yanında, köyün girişine yakın (kullanıcı: *"tohumları satan kişi köyde olsun"*).
  tohumcu: { ikon: "🌱", ad: "Tohumcu", adEn: "Seed Seller", x: KOY_CIKIS.x1 + 2, z: KZ(11) + 3, gen: 3 },
};
/*
 * 🧑‍🍳 HER TEZGÂHTA CANLI BİR USTA (kullanıcı, 12 Kasım 2026: *"tüm dükkânlarda insanlar olsun, canlı
 * olsun; hareket etsin, ses çıkarsın. Madenci demir dövüyordur… neresi madenci, görsel olarak açıklayıcı
 * yap"*). Usta tezgâhının arkasında durur ve İŞİNİ YAPAR: `tempo` saniyede bir vuruş/sesleniş. `is` true
 * ise kol sallar (çekiç, kazma, testere); değilse müşteriye döner ve arada seslenir (`sozler`).
 */
export const TEZGAHCILAR: Record<KoyTezgah, { ad: string; tempo: number; is: boolean; ton: number; sapka: string; sapkaEn: number; sapkaBoy: number; sozler: string[]; adEn: string; sozlerEn: string[] }> = {
  demirci: { ad: "Demirci", adEn: "Blacksmith", tempo: 1.25, is: true, ton: 0.02, sapka: "#37474f", sapkaEn: 0.56, sapkaBoy: 0.12, sozler: [], sozlerEn: [] },
  madenci: { ad: "Madenci", adEn: "Miner", tempo: 1.7, is: true, ton: 0.6, sapka: "#fbc02d", sapkaEn: 0.6, sapkaBoy: 0.18, sozler: [], sozlerEn: [] },
  marangoz: { ad: "Marangoz", adEn: "Carpenter", tempo: 2.1, is: true, ton: 0.09, sapka: "#8d5a2b", sapkaEn: 0.62, sapkaBoy: 0.12, sozler: [], sozlerEn: [] },
  manav: { ad: "Manav", adEn: "Greengrocer", tempo: 7, is: false, ton: 0.33, sapka: "#66bb6a", sapkaEn: 0.72, sapkaBoy: 0.1, sozler: ["🥕 Taze taze!", "🍅 Ürününü getir, iyi fiyat veririm!", "🌽 Bugün ne topladın?"], sozlerEn: ["🥕 Fresh, fresh!", "🍅 Bring your crops, I pay a good price!", "🌽 What did you pick today?"] },
  tohumcu: { ad: "Tohumcu", adEn: "Seed Seller", tempo: 7.7, is: false, ton: 0.24, sapka: "#aed581", sapkaEn: 0.74, sapkaBoy: 0.1, sozler: ["🌱 Taze tohum, fidan!", "🌻 Bu mevsim ne ekeceksin?", "🥕 Tohumun bittiyse bana gel!"], sozlerEn: ["🌱 Fresh seeds and young plants!", "🌻 What will you plant this season?", "🥕 Come to me if you have no seeds!"] },
  asci: { ad: "Aşçı", adEn: "Cook", tempo: 8.5, is: false, ton: 0.0, sapka: "#ffffff", sapkaEn: 0.5, sapkaBoy: 0.42, sozler: ["🍲 Sıcak çorba!", "🥧 Pişirdiğini getir, tadına bakayım!", "🧑‍🍳 Mis gibi koktu!"], sozlerEn: ["🍲 Hot soup!", "🥧 Bring your cooking, let me taste it!", "🧑‍🍳 It smells so good!"] },
};
/**
 * Ustanın durduğu yer (yerel): tezgâhın BATI yanı, açık havada. ⚠️ İlk sürümde tezgâhın arkasındaydı:
 * kamera yukarıdan baktığı için tente ustayı tamamen örtüyordu (ekran görüntüsünde hiçbiri görünmedi).
 * İş yapanların önünde bir iş kütüğü durur (`tezgahIsYeri`): örs, cevher taşı, kesilen tomruk.
 */
/** Tezgâhın tentesi/damı (yerel kutu; y köy zemininden). Sahne bunu çizer, bekçi perdeyi bununla sınar. */
export const tezgahTentesi = (id: KoyTezgah) => {
  const t = KOY_TEZGAHLARI[id];
  return { x0: t.x - 0.2, y0: 2.1, z0: t.z - 0.1, x1: t.x + t.gen + 0.2, y1: 2.25, z1: t.z + 1.15 };
};
export const tezgahciYeri = (id: KoyTezgah) => { const t = KOY_TEZGAHLARI[id]; return { x: t.x - 0.5, z: t.z + 0.55 }; };
/**
 * 🏮 Sokak fenerlerinin yeri (köy yereli; direk `x + 0,5`, `z − 0,15`'te durur): iki yolun kuzey kenarında 9 blokta bir,
 * güney çıkışının önü boş. Kamera güneyden baktığı için tezgâhçının hemen güneyindeki direk onun YÜZÜNÜ örtüyordu
 * (Demirci, Aşçı, Manav; canlı kontrol, 19 Aralık 2026): öyle bir direk tezgâhçıdan uzaklaşana dek batıya kayar.
 */
export function koySokakFenerleri(): Array<{ x: number; z: number }> {
  const out: Array<{ x: number; z: number }> = [];
  const cikista = (x: number) => x >= KOY_CIKIS.x0 - 1 && x <= KOY_CIKIS.x1 + 1;
  const orter = (x: number, z: number) => KOY_TEZGAH_SIRASI.some((id) => {
    const t = tezgahciYeri(id), dz = z - 0.15 - t.z;
    return Math.abs(x + 0.5 - t.x) < KOY_FENER_ACIKLIK && dz > 0 && dz < 2.5;
  });
  for (const [z] of KOY_YOL_SATIRLARI) for (let x0 = 5; x0 < KOY.gen - 4; x0 += 9) {
    if (cikista(x0)) continue;
    let x = x0;
    while (x > 1 && (orter(x, z) || cikista(x))) x -= 1;
    out.push({ x, z });
  }
  return out;
}
/** Sokak feneri tezgâhçıya yatayda bundan yakın durmaz (blok). */
export const KOY_FENER_ACIKLIK = 1.6;
export const tezgahIsYeri = (id: KoyTezgah) => { const y = tezgahciYeri(id); return { x: y.x, z: y.z + 0.75 }; };
/*
 * 🏡 HER EV AYRI (kullanıcı: *"tüm köy niye birbirinin aynısı gibi? Gerçek görüntülere bak, onlara benzet"*).
 * Anadolu dağ köyü evlerinin ortak dili: moloz TAŞ zemin kat (çoğu kez ahır/depo), üstünde ahşap çatkılı
 * BEYAZ sıvalı yaşam katı, sokağa taşan CUMBA, geniş saçak ve alaturka kiremit çatı; yanında odunluk,
 * saman yığını, bahçe duvarı. Kaynak: Kültür Bakanlığı'nın Yörük Köyü ve Beypazarı evleri yazıları.
 * Her evin biçimi buradan seçilir; çizim `_ciftlikSahne.ts` → `koyEvi`.
 */
export type EvBicimi = "cumbali" | "kutuk" | "balikci" | "bahceli" | "tas" | "ocak" | "sarikat";
export const KOMSU_EV_BICIMI: Record<KomsuId, EvBicimi> = { marangoz: "kutuk", nine: "bahceli", balikci: "balikci", ogretmen: "cumbali", coban: "tas" };
/** `KOY_EVLERI` sırasıyla (tek karelik çeşmeler hariç tutulur). */
export const SUS_EV_BICIMI: EvBicimi[] = ["ocak", "sarikat", "cumbali", "kutuk"];
/** 🌳 Meydan çınarı: köy meydanının ortasındaki ulu ağaç (gövdesi yürünmez, altında sedir). */
export const KOY_CINAR = { x: KX(14), z: KZ(7) + 1 };
/** 🪚 Marangoz Atölyesi'nin binası (tezgâhının hemen arkası). */
export const KOY_MARANGOZ: Dort = { x0: KOY_TEZGAHLARI.marangoz.x, z0: KOY_TEZGAHLARI.marangoz.z - 2, x1: KOY_TEZGAHLARI.marangoz.x + 2, z1: KOY_TEZGAHLARI.marangoz.z - 1 };
/**
 * ♨️ KÖY HAMAMI (eski açık havuzun yerinde, KAPALI bina). Kullanıcı: *"direkt suyun üzerinde yürüyormuş
 * gibi… açık alanda olmasın, soyunma odaları falan olsun; enerji dolduran yer sonradan parayla açılsın,
 * kolay açılmasın, oyunun sonlarına doğru."* Bina yürünmez; kapısından girilir, günde BİR kez enerjiyi
 * doldurur ve bir saat sürer. Dükkândan (Marangoz) açılır: pahalı ve ⭐12.
 */
export const KAPLICA = { x0: KX(23), z0: KZ(3), x1: KX(23) + 3, z1: KZ(3) + 1 };
export const KOY_HAMAM_ONU = { x: KAPLICA.x0 + 2, z: KAPLICA.z1 + 1.8 };
/** Hamamda geçen süre (günün oranı: 1 saat = 1/18). */
export const HAMAM_SURE = 1 / 18;
export interface Dort { x0: number; z0: number; x1: number; z1: number }

// ---- 🏠 komşular (batı mahallesi) -----------------------------------------------------------
export type KomsuId = "marangoz" | "nine" | "balikci" | "ogretmen" | "coban";
export const KOMSU_SIRASI: KomsuId[] = ["marangoz", "nine", "balikci", "ogretmen", "coban"];
/**
 * Komşu: evinin kapısı güney yüzünün ortasında. Her gün İLK ziyarette küçük bir hediye verir
 * (odun · tohum · altın); sözleri güne göre döner. Özgün karakterler (plan §2.1).
 */
/** `adEn`, `hediyeEn`, `sozlerEn`: İngilizceleri (sözler aynı sırada). */
export const KOMSULAR: Record<KomsuId, { ikon: string; ad: string; adEn: string; ev: Dort; hediye: string; hediyeEn: string; sozler: string[]; sozlerEn: string[] }> = {
  marangoz: {
    ikon: "🪚", ad: "Marangoz Usta", adEn: "Master Carpenter", ev: { x0: KX(2), z0: KZ(2), x1: KX(2) + 2, z1: KZ(2) + 1 }, hediye: "🪵 2 odun", hediyeEn: "🪵 2 wood",
    sozler: ["Kolay gelsin çiftçi! Artan tahtalarımdan al, işine yarar.", "Kümesin kapısını onardın mı? Odun lazım olursa kütükleri kes.", "Orman Kapısı anıtı onarılırsa kütükler iki kat odun verir, bilesin."],
    sozlerEn: ["Good luck with your work, farmer! Take some of my extra wood, it will help you.", "Did you fix the coop door? If you need wood, chop the logs.", "If the Forest Gate monument is fixed, logs give two times more wood, you know."],
  },
  nine: {
    ikon: "🧕", ad: "Gülsüm Nine", adEn: "Granny Gülsüm", ev: { x0: KX(2), z0: KZ(8), x1: KX(2) + 2, z1: KZ(8) + 1 }, hediye: "🥕 1 havuç tohumu", hediyeEn: "🥕 1 carrot seed",
    sozler: ["Hoş geldin yavrum. Bahçemden bir tohum al, toprağına ek.", "Eskiden bu vadide her şeyin adını yüksek sesle söylerdik.", "Doğru bildiğin her kelime bir yıldız olur; anıtları onlar uyandırır."],
    sozlerEn: ["Welcome, my dear. Take a seed from my garden and plant it in your soil.", "Long ago in this valley, we said the name of everything out loud.", "Every word you know becomes a star; the stars wake up the monuments."],
  },
  balikci: {
    ikon: "🎣", ad: "Balıkçı Deniz", adEn: "Fisher Deniz", ev: { x0: KX(2), z0: KZ(14), x1: KX(2) + 2, z1: KZ(14) + 1 }, hediye: "🪙 5 altın", hediyeEn: "🪙 5 gold",
    sozler: ["Merhaba! Göletin başında sabır lazım. Al şunu, yolluk olsun.", "Yağmurlu günde balık daha çok vurur, aklında olsun.", "Köyün doğusundaki gölete gittin mi? Müzenin hemen aşağısında."],
    sozlerEn: ["Hello! At the pond you need to be patient. Take this for the road.", "On a rainy day, you catch more fish. Remember that.", "Did you go to the pond in the east of the village? It is just below the museum."],
  },
  ogretmen: {
    ikon: "📚", ad: "Öğretmen Ayla", adEn: "Teacher Ayla", ev: { x0: KX(6), z0: KZ(8), x1: KX(6) + 2, z1: KZ(8) + 1 }, hediye: "🌟 1 kelime yıldızı", hediyeEn: "🌟 1 word star",
    sozler: ["Hoş geldin! Bugün yeni bir kelime öğrendin mi? Al, bu yıldız senin.", "Bir kelimeyi her gün bir kez doğru bilmek, bir günde on kez bilmekten iyidir.", "Anıtlar yıldız ister. Yıldız da doğru bilinen kelimelerden gelir."],
    sozlerEn: ["Welcome! Did you learn a new word today? Here, this star is yours.", "Knowing a word right once every day is better than ten times in one day.", "The monuments need stars. And stars come from the words you know."],
  },
  coban: {
    ikon: "🐑", ad: "Çoban Kerem", adEn: "Shepherd Kerem", ev: { x0: KX(6), z0: KZ(14), x1: KX(6) + 2, z1: KZ(14) + 1 }, hediye: "🥚 1 yumurta", hediyeEn: "🥚 1 egg",
    sozler: ["Selam çiftçi! Tavuklarım bol yumurtladı, al bir tane.", "Hayvanların tok olursa iki ürün verir. Ambar kurdun mu?", "Yel Değirmeni onarılırsa hayvanların hep tok kalır, duydun mu?"],
    sozlerEn: ["Hi, farmer! My chickens laid lots of eggs, take one.", "If your animals are full, they give two times more. Did you build a silo?", "If the Windmill is fixed, your animals are always full, did you hear?"],
  },
};
export const KOMSU_HEDIYE = { odun: 2, tohum: 1, altin: 5, yildiz: 1, yumurta: 1 } as const;
/** Kapının önünde durulacak nokta (yerel; evin güneyi). */
export const komsuKapisi = (id: KomsuId) => { const e = KOMSULAR[id].ev; return { x: (e.x0 + e.x1 + 1) / 2, z: e.z1 + 1.6 }; };

// ---- 🏛️ müze, gölet, sandıklar (doğu) ------------------------------------------------------
/** Müze binası (kapısı güney yüzünün ortasında; içerisi `_ciftlikMuze` salonu). */
export const KOY_MUZE: Dort = { x0: KX(30), z0: KZ(8), x1: KX(30) + 4, z1: KZ(8) + 1 };
export const KOY_MUZE_ONU = { x: KOY_MUZE.x0 + 2.5, z: KOY_MUZE.z1 + 1.6 };
/** Gölet (yürünmez su). */
export const KOY_GOLET: Dort = { x0: KX(29), z0: KZ(14), x1: KX(29) + 4, z1: KZ(14) + 3 };
/** Süs evleri ve çeşme (yürünmez dikdörtgenler; kareler dahil). Komşu evleri ve müze ayrıca sayılır. */
export const KOY_EVLERI: Dort[] = [
  { x0: KX(10), z0: KZ(1), x1: KX(10) + 2, z1: KZ(1) + 1 },     // Demirci'nin ocağı (tezgâhın arkası)
  { x0: KX(23), z0: KZ(7), x1: KX(23) + 3, z1: KZ(7) + 1 },     // Manav'ın evi
  { x0: KX(10), z0: KZ(7), x1: KX(10) + 3, z1: KZ(7) + 1 },     // Aşçı'nın evi
  { x0: KX(15), z0: KZ(6), x1: KX(15) + 0, z1: KZ(6) + 0 },     // meydan çeşmesi (batı)
  { x0: KX(44), z0: KZ(14), x1: KX(44) + 2, z1: KZ(14) + 1 },   // 🌲 Doğu Korusu: oduncu kulübesi
  { x0: KX(44), z0: KZ(8), x1: KX(44) + 0, z1: KZ(8) + 0 },     // koru çeşmesi
];
/** 📋 Meydandaki istek panosu (çiftlikteki panonun aynısı: siparişler burada da görülür ve teslim edilir). */
export const KOY_PANO = { x: KX(13), z: KZ(13) };
/** Saklı sandıklar: köşelerde, evlerin ve korunun arkasında. Her biri BİR KEZ açılır. */
export const KOY_SANDIKLARI: Array<{ x: number; z: number; altin: number; odun: number; tas: number; yildiz: number }> = [
  { x: KX(1), z: KZ(18), altin: 40, odun: 6, tas: 0, yildiz: 1 },      // güneybatı: balıkçının evinin arkası
  { x: KX(7), z: KZ(1), altin: 30, odun: 0, tas: 8, yildiz: 1 },       // kuzeybatı: kayalığın dibi
  { x: KX(36), z: KZ(1), altin: 60, odun: 10, tas: 0, yildiz: 2 },     // kuzeydoğu: korunun içi
  { x: KX(35), z: KZ(18), altin: 50, odun: 0, tas: 10, yildiz: 2 },    // güneydoğu: göletin ötesi
  { x: KX(48), z: KZ(1), altin: 80, odun: 12, tas: 6, yildiz: 2 },     // 🌲 Doğu Korusu'nun en ucu
];
export const SANDIK_ERISIM = 1.2;

/** Köydeki alıcılar taban fiyatın bu kadarını öder; 🗼 Işık Kulesi onarılınca `KOY_FAZLA_SENLIK`. */
export const KOY_FAZLA = 1.25;
export const KOY_FAZLA_SENLIK = 1.5;
export const koyFazla = (d: CiftlikDurum) => (d.onarim.includes("isik") ? KOY_FAZLA_SENLIK : KOY_FAZLA);
/** Kaplıcada saniyede dolan enerji (evdeki masa 0,5; uyku tam). */
export const KAPLICA_DOLUM_SN = 3;

const icinde = (d: Dort, x: number, z: number) => x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1;
/** (x, z) hücresi köyün içinde mi (kenar duvarları hariç). */
export const koydeMi = (x: number, z: number) => x >= 0 && z >= 0 && x < KOY.gen && z < KOY.uzun;
/** Yürünmez yapılar: süs evleri, komşu evleri, müze, gölet. */
export const koyYapilari = (): Dort[] => [...KOY_EVLERI, ...KOMSU_SIRASI.map((k) => KOMSULAR[k].ev), KOY_MUZE, KOY_GOLET, ...(HAMAM_ACIK ? [KAPLICA] : []), KOY_MARANGOZ, { x0: KOY_CINAR.x, z0: KOY_CINAR.z, x1: KOY_CINAR.x, z1: KOY_CINAR.z }];
/** Hücre yürünür mü: içeride, yapı/tezgâh/anıt/sandık değil. Kaplıca yürünür. */
export function koyGecer(x: number, z: number): boolean {
  if (!koydeMi(x, z)) return false;
  if (koyYapilari().some((e) => icinde(e, x, z))) return false;
  for (const id of KOY_TEZGAH_SIRASI) { const t = KOY_TEZGAHLARI[id]; if (z === t.z && x >= t.x && x < t.x + t.gen) return false; }
  if (anitHucresiMi(x, z)) return false;
  if (KOY_SANDIKLARI.some((s) => s.x === x && s.z === z)) return false;
  if (x === KOY_PANO.x && z === KOY_PANO.z) return false;
  // Kuzey sırası kayalık (maden ağzı da orada): yürünmez, ağza ÖNÜNDEN yaklaşılır.
  if (z === 0) return false;
  return true;
}
export const kaplicadaMi = (x: number, z: number) => x >= KAPLICA.x0 && x < KAPLICA.x1 + 1 && z >= KAPLICA.z0 && z < KAPLICA.z1 + 1;
/** (x, z) yerel noktası hamamın kapısının önünde mi. */
export const hamamKapisinda = (x: number, z: number) => HAMAM_ACIK && x > KAPLICA.x0 + 0.8 && x < KAPLICA.x1 + 0.2 && z > KAPLICA.z1 + 0.8 && z < KAPLICA.z1 + 2.6;
export const hamamVarMi = (d: CiftlikDurum) => HAMAM_ACIK && !!d.esya.hamam;
export const hamamBugunKullanildiMi = (d: CiftlikDurum) => d.sayac.hamamGun === d.gun;
/** Hamama gir: enerji dolar, bir saat geçer; günde bir kez. Dolan enerjiyi döndürür (kullanılamadıysa 0). */
export function hamamKullan(d: CiftlikDurum): number {
  if (!hamamVarMi(d) || hamamBugunKullanildiMi(d)) return 0;
  const once = d.enerji.deger;
  d.enerji.deger = enerjiAzamiD(d);
  d.sayac.hamamGun = d.gun;
  d.saat = Math.min(0.97, d.saat + HAMAM_SURE);
  return Math.max(0.01, d.enerji.deger - once);
}
/** Tezgâhın önünde durulacak nokta (yerel, tezgâhın güneyi). */
export const tezgahOnu = (id: KoyTezgah) => { const t = KOY_TEZGAHLARI[id]; return { x: t.x + t.gen / 2, z: t.z + 1.6 }; };
/** (x, z) yerel noktası hangi komşunun kapısının önünde (yoksa null). */
export function komsuKapisinda(x: number, z: number): KomsuId | null {
  for (const id of KOMSU_SIRASI) {
    const e = KOMSULAR[id].ev;
    if (x > e.x0 - 0.2 && x < e.x1 + 1.2 && z > e.z1 + 0.8 && z < e.z1 + 2.5) return id;
  }
  return null;
}
export const muzeKapisinda = (x: number, z: number) => x > KOY_MUZE.x0 + 0.8 && x < KOY_MUZE.x1 + 0.2 && z > KOY_MUZE.z1 + 0.8 && z < KOY_MUZE.z1 + 2.5;
/** (x, z) yerel noktasına en yakın, erişimdeki AÇILMAMIŞ sandık (yoksa −1). */
export function yakinSandik(d: CiftlikDurum, x: number, z: number): number {
  let en = -1, enU = SANDIK_ERISIM;
  KOY_SANDIKLARI.forEach((s, i) => {
    if (d.koyGezi.sandik.includes(i)) return;
    const u = Math.hypot(s.x + 0.5 - x, s.z + 0.5 - z);
    if (u < enU) { enU = u; en = i; }
  });
  return en;
}

// ---- gezi durumu: açılan sandıklar ve bugünkü ziyaretler --------------------------------------
export interface KoyGezi { sandik: number[]; zGun: number; ziyaret: string[] }
export const yeniKoyGezi = (): KoyGezi => ({ sandik: [], zGun: 0, ziyaret: [] });
export function koyGeziCoz(v: unknown): KoyGezi {
  const g = yeniKoyGezi();
  if (!v || typeof v !== "object") return g;
  const o = v as Partial<KoyGezi>;
  if (Array.isArray(o.sandik)) g.sandik = [...new Set(o.sandik.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < KOY_SANDIKLARI.length))];
  g.zGun = typeof o.zGun === "number" && o.zGun > 0 ? Math.floor(o.zGun) : 0;
  if (Array.isArray(o.ziyaret)) g.ziyaret = [...new Set(o.ziyaret.filter((k): k is string => (KOMSU_SIRASI as string[]).includes(k as string)))];
  return g;
}
/** Sandığı aç (bir kez): altın, odun, taş ve yıldız verir. Açıldıysa ödülü döner. */
export function koySandikAc(d: CiftlikDurum, i: number): (typeof KOY_SANDIKLARI)[number] | null {
  const s = KOY_SANDIKLARI[i];
  if (!s || d.koyGezi.sandik.includes(i)) return null;
  d.koyGezi.sandik.push(i);
  d.altin += s.altin;
  d.kaynak.odun += s.odun; d.kaynak.tas += s.tas; d.kaynak.yildiz += s.yildiz;
  d.sayac.koySandik = (d.sayac.koySandik ?? 0) + 1;
  return s;
}
/** Komşuyu ziyaret et: bugünün sözü ve (günün ilk ziyaretiyse) hediyesi. */
export function komsuZiyaret(d: CiftlikDurum, id: KomsuId): { soz: string; sozEn: string; hediye: boolean } {
  const g = d.koyGezi, k = KOMSULAR[id];
  if (g.zGun !== d.gun) { g.zGun = d.gun; g.ziyaret = []; }
  const ilk = !g.ziyaret.includes(id);
  if (ilk) {
    g.ziyaret.push(id);
    if (id === "marangoz") d.kaynak.odun += KOMSU_HEDIYE.odun;
    else if (id === "nine") d.tohum.havuc = (d.tohum.havuc ?? 0) + KOMSU_HEDIYE.tohum;
    else if (id === "ogretmen") d.kaynak.yildiz += KOMSU_HEDIYE.yildiz;
    else if (id === "coban") d.sepet.yumurta = (d.sepet.yumurta ?? 0) + KOMSU_HEDIYE.yumurta;
    else d.altin += KOMSU_HEDIYE.altin;
    d.sayac.komsu = (d.sayac.komsu ?? 0) + 1;
  }
  const i = (d.gun + KOMSU_SIRASI.indexOf(id)) % k.sozler.length;
  return { soz: k.sozler[i], sozEn: k.sozlerEn[i] ?? k.sozler[i], hediye: ilk };
}
export const komsuBugunZiyaretMi = (d: CiftlikDurum, id: KomsuId) => d.koyGezi.zGun === d.gun && d.koyGezi.ziyaret.includes(id);

/** Bu sepet anahtarını hangi alıcı alır: yemekleri Aşçı, geri kalan her şeyi Manav. */
export function koyAlicisi(anahtar: string): KoyAlici {
  return (YEMEK_SIRASI as readonly string[]).includes(anahtarCoz(anahtar).urun) ? "asci" : "manav";
}
/** Alıcının o an sepetten alacağı şeyin değeri (satmadan): düğme etiketinde gösterilir. */
export function koyDegeri(d: CiftlikDurum, tezgah: KoyAlici): { altin: number; adet: number } {
  let altin = 0, adet = 0;
  for (const a of Object.keys(d.sepet)) {
    const n = d.sepet[a] ?? 0;
    if (n <= 0 || koyAlicisi(a) !== tezgah) continue;
    altin += Math.round(anahtarFiyati(a) * koyFazla(d)) * n; adet += n;
  }
  return { altin, adet };
}
/** Alıcı kendi malının hepsini %25 fazlasına alır. Kazanılan altını ve adedi döndürür. */
export function koySat(d: CiftlikDurum, tezgah: KoyAlici): { altin: number; adet: number } {
  const r = koyDegeri(d, tezgah);
  if (!r.adet) return r;
  for (const a of Object.keys(d.sepet)) if ((d.sepet[a] ?? 0) > 0 && koyAlicisi(a) === tezgah) delete d.sepet[a];
  d.altin += r.altin;
  d.bugunKazanc += r.altin;
  d.sayac.kazanc = (d.sayac.kazanc ?? 0) + r.altin;
  d.sayac.satis = (d.sayac.satis ?? 0) + 1;
  return r;
}
/*
 * 🛒 TEZGÂHTA GERÇEK ALIŞVERİŞ (kullanıcı, 12 Kasım 2026: *"Aşçıdır vesaire, onlarla normal ticaret
 * yapabilelim. Kapısının önüne gelip tek tuşla alışveriş gibi bir şey olmasın; Tohumcuyla nasıl alışveriş
 * yapıyorsak onlarla da öyle."*). Manav ve Aşçı eskiden tek tuştu: yaklaş, bas, sepetteki her şey gitti.
 * Çocuk ne sattığını görmüyor, bir şeyi siparişe saklayamıyordu. Artık pencere açılır:
 *   SAT — sepetteki her kalem ayrı satır: tanesinin fiyatı, "1 sat" ve "hepsi".
 *   AL  — satıcının bugünkü VİTRİNİ: üç mal, her birinden günde `VITRIN_STOK` tane.
 * Vitrin fiyatı satış fiyatının en az iki katıdır (al-sat kazandırmaz); mallar güne göre döner.
 */
export const VITRIN_STOK = 3;
export const VITRIN_KAT = 2.2;
/** Alıcının sepetten alacağı kalemler (anahtar, adet, tanesinin köy fiyatı). */
export function koySepeti(d: CiftlikDurum, tezgah: KoyAlici): Array<{ anahtar: string; adet: number; birim: number }> {
  const r: Array<{ anahtar: string; adet: number; birim: number }> = [];
  for (const a of Object.keys(d.sepet)) {
    const n = d.sepet[a] ?? 0;
    if (n > 0 && koyAlicisi(a) === tezgah) r.push({ anahtar: a, adet: n, birim: Math.round(anahtarFiyati(a) * koyFazla(d)) });
  }
  return r;
}
/** Tek kalemden `adet` tane sat (fazlası istenirse eldeki kadar). Kazanılan altını döndürür. */
export function koySatBir(d: CiftlikDurum, tezgah: KoyAlici, anahtar: string, adet: number): number {
  const var_ = d.sepet[anahtar] ?? 0;
  const n = Math.min(var_, Math.max(0, Math.floor(adet)));
  if (n <= 0 || koyAlicisi(anahtar) !== tezgah) return 0;
  const kazanc = Math.round(anahtarFiyati(anahtar) * koyFazla(d)) * n;
  if (var_ - n <= 0) delete d.sepet[anahtar]; else d.sepet[anahtar] = var_ - n;
  d.altin += kazanc;
  d.bugunKazanc += kazanc;
  d.sayac.kazanc = (d.sayac.kazanc ?? 0) + kazanc;
  d.sayac.satis = (d.sayac.satis ?? 0) + 1;
  return kazanc;
}
/** Bugünkü vitrin: Aşçı'da üç yemek, Manav'da üç ürün (seviyene uygun olanlardan, güne göre döner). */
export function koyVitrin(d: CiftlikDurum, tezgah: KoyAlici): Array<{ urun: UrunId; fiyat: number; kalan: number }> {
  const sev = seviyeOf(d.xp);
  const havuz: UrunId[] = tezgah === "asci"
    ? [...YEMEK_SIRASI].sort((a, b) => YEMEKLER[a].fiyat - YEMEKLER[b].fiyat).filter((y) => YEMEKLER[y].seviye <= Math.max(4, sev + 1))
    : EKIN_SIRASI.filter((e) => EKINLER[e].seviye <= Math.max(2, sev));
  if (!havuz.length) return [];
  const bas = (d.gun * 2 + (tezgah === "asci" ? 1 : 0)) % havuz.length;
  const sec: UrunId[] = [];
  for (let i = 0; i < havuz.length && sec.length < 3; i++) { const u = havuz[(bas + i) % havuz.length]; if (!sec.includes(u)) sec.push(u); }
  const bugun = d.sayac.vitrinGun === d.gun;
  return sec.map((urun) => ({ urun, fiyat: Math.max(2, Math.round(URUNLER[urun].fiyat * VITRIN_KAT)), kalan: VITRIN_STOK - (bugun ? d.sayac[`vitrin:${tezgah}:${urun}`] ?? 0 : 0) }));
}
/** Vitrinden bir tane al: sepete girer. Olmazsa sebebi döner. */
export function koyAl(d: CiftlikDurum, tezgah: KoyAlici, urun: UrunId): "tamam" | "altin" | "stok" | "yok" {
  const v = koyVitrin(d, tezgah).find((x) => x.urun === urun);
  if (!v) return "yok";
  if (v.kalan <= 0) return "stok";
  if (d.altin < v.fiyat) return "altin";
  if (d.sayac.vitrinGun !== d.gun) {
    for (const k of Object.keys(d.sayac)) if (k.startsWith("vitrin:")) delete d.sayac[k];
    d.sayac.vitrinGun = d.gun;
  }
  d.altin -= v.fiyat;
  d.sepet[urun] = (d.sepet[urun] ?? 0) + 1;
  d.sayac[`vitrin:${tezgah}:${urun}`] = (d.sayac[`vitrin:${tezgah}:${urun}`] ?? 0) + 1;
  return "tamam";
}
/** Kaplıcada `sn` saniye durmak: enerji dolar (azamiyi aşmaz). Dolan miktarı döndürür.
 *  ⚠️ Yalnız hamam AÇIKSA (eski açık havuzun kuralı; oyun artık `hamamKullan` kullanır). */
export function kaplicaDinlen(d: CiftlikDurum, sn: number): number {
  if (!hamamVarMi(d)) return 0;
  const once = d.enerji.deger;
  d.enerji.deger = Math.min(enerjiAzamiD(d), once + Math.max(0, sn) * KAPLICA_DOLUM_SN);
  return d.enerji.deger - once;
}

// ---- 🚶 köyde yürüyen komşular ---------------------------------------------------------------
/*
 * Kullanıcı: *"başka insanlar da olsun"*. Her komşu evinin kapısından çıkar, yolu izleyerek köyde bir
 * yere gider, orada biraz durur ve geri döner. Yol bir kırık çizgidir (yerel nokta listesi); konum
 * yalnız ZAMANDAN hesaplanır (kayıt tutulmaz, her cihazda aynı). Komşuyla kapısında da yolda da
 * konuşulur. ⚠️ Yolların her noktası yürünür hücrede olmalı (bekçisi var).
 */
export const KOMSU_HIZ = 1.1;
export const KOMSU_BEKLE_SN = 5;
// Yollar kapıdan başlar ve SABİTLERDEN kurulur (köy açılınca elle yazılmış koordinatlar kapıdan kopmuştu).
const YOL1 = KOY_YOL_SATIRLARI[0][0] + 0.6, YOL2 = KOY_YOL_SATIRLARI[1][0] + 0.6, ARA = KOY_YOL_SATIRLARI[1][1] + 1.5;
const kapiN = (id: KomsuId): [number, number] => { const k = komsuKapisi(id); return [k.x, k.z]; };
export const KOMSU_YOLLARI: Record<KomsuId, Array<[number, number]>> = {
  marangoz: [kapiN("marangoz"), [kapiN("marangoz")[0], YOL1], [KOY_TEZGAHLARI.demirci.x + 1.5, YOL1]],                         // Demirci'nin tezgâhına
  nine: [kapiN("nine"), [kapiN("nine")[0], YOL2], [KOY_PANO.x + 0.5, YOL2], [KOY_PANO.x + 0.5, YOL2 + 1.1]],                    // panoya
  balikci: [kapiN("balikci"), [KX(5.5), kapiN("balikci")[1]], [KX(5.5), ARA], [KOY_GOLET.x0 - 1.5, ARA], [KOY_GOLET.x0 - 1.5, KOY_GOLET.z0 + 1.5]],   // gölete
  ogretmen: [kapiN("ogretmen"), [kapiN("ogretmen")[0], YOL2], [KOY_MUZE_ONU.x, YOL2], [KOY_MUZE_ONU.x, KOY_MUZE.z1 + 1.8]],     // müzeye
  coban: [kapiN("coban"), [KX(9.5), kapiN("coban")[1]], [KX(9.5), ARA], [KOY_CIKIS.x0 + 1.5, ARA], [KOY_CIKIS.x0 + 1.5, KZ(7) + 0.5]],               // Anıt Yolu'na
};
/** Kırık çizgi yolun boyu (blok). */
export const yolBoyu = (yol: ReadonlyArray<readonly [number, number]>) => yol.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - yol[i][0], p[1] - yol[i][1]), 0);
/**
 * Kırık çizgi üstünde baştan `mesafe` blok ötedeki nokta ve o parçanın yönü (dx, dz; birim değil).
 * Yürüyen komşular ve ara sahnede yürüyen kişiler (`_ciftlikOlay.ts`) AYNI işlevle yürür.
 */
export function yolUstunde(yol: ReadonlyArray<readonly [number, number]>, mesafe: number): { x: number; z: number; dx: number; dz: number } {
  let kalan = Math.min(yolBoyu(yol), Math.max(0, mesafe));
  for (let i = 1; i < yol.length; i++) {
    const [ax, az] = yol[i - 1], [bx, bz] = yol[i], s = Math.hypot(bx - ax, bz - az);
    if (kalan <= s || i === yol.length - 1) {
      const k = s > 0 ? Math.min(1, kalan / s) : 0;
      return { x: ax + (bx - ax) * k, z: az + (bz - az) * k, dx: bx - ax, dz: bz - az };
    }
    kalan -= s;
  }
  return { x: yol[0][0], z: yol[0][1], dx: 0, dz: 0 };
}
/** `t` saniyesinde komşunun yerel konumu, yönü ve yürüyüp yürümediği. */
export function komsuKonumu(id: KomsuId, t: number): { x: number; z: number; yon: number; yuruyor: boolean } {
  const yol = KOMSU_YOLLARI[id], L = yolBoyu(yol), gidis = L / KOMSU_HIZ;
  const tur = 2 * (gidis + KOMSU_BEKLE_SN);
  // Her komşu ayrı zamanda yola çıkar.
  let u = (((t + KOMSU_SIRASI.indexOf(id) * 7.3) % tur) + tur) % tur;
  let ileri = true, mesafe: number;
  if (u < KOMSU_BEKLE_SN) mesafe = 0;                                   // kapıda bekler
  else if ((u -= KOMSU_BEKLE_SN) < gidis) mesafe = u * KOMSU_HIZ;       // gider
  else if ((u -= gidis) < KOMSU_BEKLE_SN) mesafe = L;                   // varınca bekler
  else { mesafe = L - (u - KOMSU_BEKLE_SN) * KOMSU_HIZ; ileri = false; } // döner
  const yuruyor = mesafe > 1e-6 && mesafe < L - 1e-6;
  const p = yolUstunde(yol, mesafe), y = ileri ? 1 : -1;
  return { x: p.x, z: p.z, yon: yuruyor ? Math.atan2(p.dx * y, p.dz * y) : 0, yuruyor };
}
/*
 * 🧍 KİŞİLERİN İÇİNE YÜRÜNMEZ (17 Kasım 2026, kapı klibinde çocuk Aşçı'nın içinden geçiyordu). Köydeki
 * her insan — tezgâh ustaları, yürüyen komşular, anıtı onaran usta — ve ustaların iş kütüğü gövdesi
 * kadar yer kaplar. İç mekândaki ev sahibi zaten engeldir (`icNoktaGecer`); köy aynı kuralı izler.
 * Sahnenin çarpışması ve bekçi bu iki işlevi çağırır. Bir kişi çocuğun üstüne yürürse sıkışma
 * emniyeti (`sikisti`) çocuğu bırakır.
 */
export const KOY_KISI_YARICAP = 0.38;
/**
 * Ara sahnenin SÜRDÜĞÜ kişinin anlık yerel konumu (`KisiSurucu.poz`; kimlikler sahnedeki gibi: tezgâh adı,
 * `k_<komşu>`, `usta`). Sürülen kişi kendi yerinde değil BULUNDUĞU yerde engeldir: tezgâhtaki boş yer çocuğu
 * durdurmaz, yürüyen kişinin içinden geçilmez.
 */
export type SurulenKonum = (id: string) => { x: number; z: number } | undefined;
/** `t` anında köydeki kişilerin (ve iş kütüklerinin) yerel konumları. `insaat`: süren onarım (usta orada). */
export function koyKisiEngelleri(t: number, insaat: OnarimId | null = null, surulen?: SurulenKonum): Array<{ x: number; z: number; r: number }> {
  const r: Array<{ x: number; z: number; r: number }> = [];
  for (const id of KOY_TEZGAH_SIRASI) {
    const y = surulen?.(id) ?? tezgahciYeri(id);
    r.push({ x: y.x, z: y.z, r: KOY_KISI_YARICAP });
    if (TEZGAHCILAR[id].is) { const w = tezgahIsYeri(id); r.push({ x: w.x, z: w.z, r: 0.3 }); }
  }
  for (const id of KOMSU_SIRASI) { const k = surulen?.(`k_${id}`) ?? komsuKonumu(id, t); r.push({ x: k.x, z: k.z, r: KOY_KISI_YARICAP }); }
  if (insaat) { const u = surulen?.("usta") ?? ustaYeri(insaat); r.push({ x: u.x, z: u.z, r: KOY_KISI_YARICAP }); }
  return r;
}
/** `r` yarıçaplı gövde (x, z) yerel noktasında bir kişiye değer mi. */
export function koyKisiyeDeger(x: number, z: number, r: number, t: number, insaat: OnarimId | null = null, surulen?: SurulenKonum): boolean {
  return koyKisiEngelleri(t, insaat, surulen).some((k) => Math.hypot(x - k.x, z - k.z) < r + k.r);
}
/** Tezgâhın sahibi yerinde mi (ara sahnede ya da dönüş yürüyüşündeyse değil): tezgâh penceresi ancak o zaman açılır. */
export const tezgahciYerindeMi = (id: KoyTezgah, surulen?: SurulenKonum) => !surulen?.(id);
/** (x, z) yerel noktasına `t` anında en yakın yürüyen komşu (erişimde değilse null). */
export function yakinKomsu(x: number, z: number, t: number, erisim = 1.15): KomsuId | null {
  let en: KomsuId | null = null, enU = erisim;
  for (const id of KOMSU_SIRASI) { const k = komsuKonumu(id, t), u = Math.hypot(k.x - x, k.z - z); if (u < enU) { enU = u; en = id; } }
  return en;
}
