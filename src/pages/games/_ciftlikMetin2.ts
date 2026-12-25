// Kelime Çiftliği ekran yazıları — Kol C2 (`CiftlikGame.tsx` içinde `eylemYap`'tan JSX dönüşüne kadar):
// `bildir`, `ucur`, sabah gösterisi yazıları, HUD düğme adı. Anahtar → { tr, en } ya da şablon işlevi.
//
// ⚠️ SAF: dil burada ÇÖZÜLMEZ (`getGameLang` yok). Arayüz `m2(M2.x, lang)` ile seçer.
// Türkçe metinler eski satır içi metinlerle BİREBİR aynıdır. Özel adlar (Damla, Ayçık, Pofu, Kartopu, Çomar,
// Boz) çevrilmez. İngilizce şablonlar kendi söz dizimiyle yazılır; çoğul `n === 1`'de tekil.
import type { Lang } from "@/data/types";
import type { IkiDil } from "./_ciftlikDil";

/** Dile göre metin. */
export function m2(x: IkiDil, dil: Lang): string {
  return dil === "en" ? x.en : x.tr;
}

/** İngilizce tekil/çoğul. */
const cg = (n: number, tek: string, cok: string) => (n === 1 ? tek : cok);

export const M2 = {
  // ---- tarla ----
  fiskiyeSular: { tr: "⛲ Her sabah çevresini sular", en: "⛲ Waters around it every morning" },
  fiskiyeVar: { tr: "⛲ Çevresindeki 8 kareyi sular", en: "⛲ Waters the 8 squares around it" },
  onceDinle: { tr: "👂 Önce dinle", en: "👂 Listen first" },
  tarlaDolu: { tr: "🔒 Tarla dolu: daha iyi çapa lazım", en: "🔒 The field is full: you need a better hoe" },
  cimenIpucu: { tr: "🌿 Boş toprağa dokun: çimen olur, tarlada yer açılır", en: "🌿 Tap empty soil: it turns to grass, and your field gets room" },
  bitkiYoruldu: { tr: "🌿 Bitki yoruldu — yeni tohum ek", en: "🌿 The plant is tired — plant a new seed" },
  yarinBuyur: { tr: "🌕 Yarın büyür", en: "🌕 It grows tomorrow" },
  cevreTertemiz: { tr: "Çevre tertemiz: tarlan büyüdü!", en: "All clean around: your field got bigger!" },
  engelBalta: { tr: " (bakır balta ister)", en: " (needs a copper axe)" },
  engelKazma: { tr: " (bakır kazma ister)", en: " (needs a copper pickaxe)" },
  surulmez: (n: number, liste: string): IkiDil => ({
    tr: `Burası sürülmez. Tarlanın büyümesine ${n} engel kaldı: ${liste}. Marangoz parayla da temizler`,
    en: `You cannot dig here. ${n} ${cg(n, "thing is", "things are")} in the way of a bigger field: ${liste}. The Carpenter can clear it for coins too`,
  }),
  tarlaDisi: { tr: "Burası tarlanın dışında", en: "This is outside your field" },
  tohumBitti: { tr: "Tohumun bitti — dükkândan tohum al", en: "You have no seeds — buy seeds at the shop" },
  kovaBos: { tr: "Kova boş! Gölün kıyısına git ve doldur 💧", en: "The bucket is empty! Go to the lake and fill it 💧" },
  tarlaBuyudu: { tr: "Tarlan büyüdü! Yeni karelere ekebilirsin", en: "Your field got bigger! You can plant in new squares" },
  tarlaKalan: (n: number): IkiDil => ({
    tr: `Tarlanın büyümesine ${n} kare kaldı`,
    en: `${n} more ${cg(n, "square", "squares")} until your field grows`,
  }),
  tarlaKaresi: { tr: "🟫 Tarla karesi!", en: "🟫 Field square!" },
  tarlaKaresiKalan: (n: number): IkiDil => ({ tr: `🟫 Tarla karesi! (${n} kaldı)`, en: `🟫 Field square! (${n} left)` }),
  baltaLazim: { tr: "🔒 Bakır balta lazım — köydeki Demirci yapar", en: "🔒 You need a copper axe — the village Blacksmith makes it" },
  kazmaLazim: { tr: "🔒 Bakır kazma lazım — köydeki Demirci yapar", en: "🔒 You need a copper pickaxe — the village Blacksmith makes it" },
  // 📏 Büyük (gümüş) ve dev (altın) kütük / kaya (tur 61): kısa.
  ustAletLazim: (alet: "balta" | "kazma", kademe: 3 | 4): IkiDil => ({
    tr: `🔒 ${kademe === 3 ? "Gümüş" : "Altın"} ${alet === "balta" ? "balta" : "kazma"} lazım`,
    en: `🔒 You need a ${kademe === 3 ? "silver" : "gold"} ${alet === "balta" ? "axe" : "pickaxe"}`,
  }),

  // ---- ev ----
  evHosgeldin: { tr: "Evine hoş geldin! Eşyaların önüne git, düğmeye bas", en: "Welcome home! Go to a thing and press the button" },
  muzeKapiKapali: (esik: number, ad: string, n: number): IkiDil => ({
    tr: `Bu kapı henüz kapalı. Müze köyde; ${esik} bağıştan sonra ${ad} evine kestirme açar (${n}/${esik})`,
    en: `This door is still closed. The museum is in the village; after ${esik} ${cg(esik, "gift", "gifts")}, ${ad} opens a shortcut to your home (${n}/${esik})`,
  }),
  koleksiyonIlk: { tr: "Koleksiyon salonu! Ortadaki masada elindekileri bağışla — vitrinde belirir", en: "Collection hall! Give your things at the middle table — they appear in the glass case" },
  koleksiyon: (n: number, top: number): IkiDil => ({ tr: `Koleksiyon salonu · ${n}/${top}`, en: `Collection hall · ${n}/${top}` }),
  hediyeYarin: { tr: "🎁 Yarın yine gel", en: "🎁 Come back tomorrow" },
  hediye: (altin: number, adet: number, ikon: string): IkiDil => ({
    tr: `Hediye: +${altin} 🪙 ve ${adet} ${ikon} tohumu!`,
    en: `Gift: +${altin} 🪙 and ${adet} ${ikon} ${cg(adet, "seed", "seeds")}!`,
  }),
  akvaryum: (n: number): IkiDil => ({ tr: `🐠 ${n} dostun yüzüyor`, en: `🐠 ${n} ${cg(n, "friend is", "friends are")} swimming` }),
  balikTut: { tr: "🎣 Balık tut, burada yüzsün", en: "🎣 Catch a fish, it will swim here" },
  cicekSevindi: { tr: "🪴 Çiçeğin sevindi", en: "🪴 Your flower is happy" },
  afiyet: (ikon: string): IkiDil => ({ tr: `😋 ${ikon} Afiyet olsun!`, en: `😋 ${ikon} Enjoy your meal!` }),
  mutfakta: { tr: "🍳 Mutfakta yemek yap, burada ye", en: "🍳 Cook in the kitchen, eat here" },

  // ---- hazine, keşif ----
  hazineTohum: (adet: number, ikon: string): IkiDil => ({ tr: `✖ ${adet} ${ikon} tohumu!`, en: `✖ ${adet} ${ikon} ${cg(adet, "seed", "seeds")}!` }),
  hazineAltin: (n: number): IkiDil => ({ tr: `✖ Hazine! +${n} 🪙`, en: `✖ Treasure! +${n} 🪙` }),

  // ---- yayla, kurt ----
  yaylaYol: (liste: string): IkiDil => ({ tr: `Sürüyü çayıra götür! Yolda: ${liste}`, en: `Take the flock to the meadow! On the way: ${liste}` }),
  suruHuy: (ikonlar: string): IkiDil => ({ tr: `Sürün: ${ikonlar} — Çomar yardım eder`, en: `Your flock: ${ikonlar} — Çomar helps` }),
  yaylaTamam: { tr: "Bütün sürü yaylada! Yarın sabah 2'şer yün verecekler", en: "The whole flock is in the high meadow! Tomorrow morning they will give 2 wool each" },
  kurtDost: { tr: "Boz artık senin dostun — sürünün bekçisi!", en: "Boz is your friend now — the guard of your flock!" },
  kurtYedi: { tr: "Kurt yemini yedi… Bir dahaki gece sana yaklaşacak!", en: "The wolf ate the food… Next night it will come close to you!" },
  kurtYemSay: (n: number, top: number): IkiDil => ({
    tr: `Kurt yemini aldı, sürüyü rahat bıraktı (${n}/${top})`,
    en: `The wolf took the food and left the flock alone (${n}/${top})`,
  }),
  kurtGitti: { tr: "Kurt gitti! Sürün güvende — yarın 2'şer ürün", en: "The wolf is gone! Your flock is safe — 2 each tomorrow" },
  kurtKacti: (n: number): IkiDil => ({ tr: `🔦 Kaçtı! (${n}/3)`, en: `🔦 It ran away! (${n}/3)` }),

  // ---- orman, gölge, koru, pınar ----
  ormanKapali: { tr: "Panodaki 🧺 Köy Sepetleri → Tarla Odası'nı doldur: orman açılır", en: "Fill 🧺 Village Baskets → Field Room on the board: the forest opens" },
  ormanGiris: { tr: "Fısıltı Ormanı! Hayvanlar ürkek: yanına git ve DUR 🤫", en: "Whisper Forest! The animals are shy: go near them and STOP 🤫" },
  baykusBekliyor: { tr: "Bilge Baykuş yaşlı ağaçta seni bekliyor", en: "The Wise Owl is waiting for you in the old tree" },
  /** Bilge Baykuş'un tanışma SÖZÜ (konuşma bandında; ad `KONUSANLAR.baykus`, ödül bandın hediye rozetinde). */
  baykusSelam: { tr: "Hu hu! Ormana hoş geldin", en: "Hoo hoo! Welcome to the forest" },
  derinKapali: { tr: "Kayalar yolu kapatıyor — Köy Sepetleri'nde Ahır Odası'nı doldur", en: "Rocks block the way — fill the Barn Room in Village Baskets" },
  buyukGolgeDost: { tr: "🕊️ Büyük Gölge aydınlandı, güvercin olup uçtu!", en: "🕊️ The Big Shadow lit up and flew away as a dove!" },
  golgeDost: { tr: "🕊️ Aydınlandı, güvercin oldu!", en: "🕊️ It lit up and became a dove!" },
  buyukGolgeAltin: (n: number): IkiDil => ({ tr: `Büyük Gölge aydınlandı! +${n} 🪙`, en: `The Big Shadow lit up! +${n} 🪙` }),
  pinar: (n: number): IkiDil => ({ tr: `Işık Pınarı parladı! ✨+${n}`, en: `The Light Spring is shining! ✨+${n}` }),
  hayvanKacisYavas: (ikon: string): IkiDil => ({ tr: `💨 ${ikon} Yavaş gel, yanında dur 🤫`, en: `💨 ${ikon} Come slowly, stand next to it 🤫` }),
  hayvanKacti: (ikon: string): IkiDil => ({ tr: `💨 ${ikon} Kaçtı! Yavaş gel`, en: `💨 ${ikon} It ran away! Come slowly` }),
  yeniDefter: (ad: string): IkiDil => ({ tr: `Yeni: ${ad}! Deftere yazıldı 📖`, en: `New: ${ad}! Added to your book 📖` }),
  gorundu: (ad: string): IkiDil => ({ tr: `${ad} sana göründü`, en: `You saw the ${ad}` }),
  yoruldun: { tr: "Yoruldun… ormanda uyandın. Topladığın ✨ seninle — istersen yine gir!", en: "You got tired… you woke up in the forest. Your ✨ is still with you — go in again if you like!" },
  merdivenAcildi: { tr: "Merdiven açıldı!", en: "The stairs are open!" },
  hepsiDostMerdiven: { tr: "Hepsi dost oldu! Merdiven açıldı", en: "They are all friends! The stairs are open" },
  golgeSon: (altin: number, toz: number): IkiDil => ({
    tr: `Gölge Mağarası'nın sonuna vardın! +${altin} 🪙 · ✨+${toz}`,
    en: `You reached the end of the Shadow Cave! +${altin} 🪙 · ✨+${toz}`,
  }),
  golgeKat: (kat: number, isik: boolean): IkiDil => ({
    tr: `${kat}. kat${isik ? " · sonunda ışık kapısı ❓" : ""}`,
    en: `Floor ${kat}${isik ? " · a light door at the end ❓" : ""}`,
  }),
  atesbocekleri: { tr: "Bütün ateşböcekleri kavanozda! Yarın yenileri gelir", en: "All the fireflies are in the jar! New ones come tomorrow" },

  // ---- deniz, mercan ----
  denizanasi: (n: number, yeni: boolean): IkiDil => ({
    tr: `Denizanaları göç ediyor… ne güzel! +${n} 🪙${yeni ? " · Deftere yazıldı 📖" : ""}`,
    en: `The jellyfish are moving… how pretty! +${n} 🪙${yeni ? " · Added to your book 📖" : ""}`,
  }),
  maskeDukkanda: (sev: number): IkiDil => ({ tr: `Dükkânda dalış maskesi var (⭐${sev})`, en: `The shop has a diving mask (⭐${sev})` }),
  mercanKoy: { tr: "Mercan Koyu rengarenk! Canlıların yanına yüz, adlarını öğren", en: "Coral Cove is full of color! Swim to the sea animals and learn their names" },
  mercanIlk: { tr: "Mercan Koyu! Çöpleri topla, solgun mercanlar renklensin. Canlıların yanına yüz", en: "Coral Cove! Pick up the trash so the pale corals get their color back. Swim to the sea animals" },
  toplandi: (ikon: string): IkiDil => ({ tr: `${ikon} Toplandı!`, en: `${ikon} Picked up!` }),
  mercanIyilesti: (n: number): IkiDil => ({ tr: `Mercan iyileşti, balıklar geri geldi! +${n} 🪙`, en: `The coral is well again, the fish came back! +${n} 🪙` }),
  mercanTertemiz: { tr: "Mercan Koyu tertemiz! +150 🪙", en: "Coral Cove is all clean! +150 🪙" },
  samandira: { tr: "Şamandıra batınca düğmeye bas: ÇEK!", en: "When the float goes down, press the button: PULL!" },
  balikKacti: { tr: "💨 Kaçtı — yine dene!", en: "💨 It got away — try again!" },

  // ---- taş bahçesi ----
  tasBahceIlk: { tr: "Taş Bahçesi! Taşa doğru yürü, kayar. Bütün 🌸 tablalara taş koy → kapı açılır", en: "Stone Garden! Walk into a stone and it slides. Put a stone on every 🌸 plate → the door opens" },
  tasBahceOda: (no: number): IkiDil => ({ tr: `Taş Bahçesi · ${no}. oda`, en: `Stone Garden · room ${no}` }),
  /** 🪨↺ Oda çözülemez olunca (kısa: büyük düğme zaten ↺ Baştan). */
  tasSikistiSimdi: { tr: "Taş sıkıştı! Baştan başla ↺", en: "The stone is stuck! Start again ↺" },
  tasSikisti: { tr: "Taş köşeye sıkışırsa ↺ ile odayı baştan kur", en: "If a stone gets stuck in a corner, press ↺ to start the room again" },
  oda: (no: number, soru: boolean): IkiDil => ({
    tr: `${no}. oda${soru ? " · kapısı soru soracak ❓" : ""}`,
    en: `Room ${no}${soru ? " · its door asks a question ❓" : ""}`,
  }),
  sonOda: { tr: "Taş Bahçesi'nin son odasını geçtin!", en: "You passed the last room of the Stone Garden!" },
  /** 🦉 Günün iki odası bitti: baykuş yarının havasını söyler (kısa; sulama ipucuyla). */
  baykusHava: (h: "gunes" | "yagmur" | "kar"): IkiDil => h === "yagmur"
    ? { tr: "🦉 Yarın 🌧️ yağmur var: tarlayı sulamana gerek yok!", en: "🦉 Rain 🌧️ tomorrow: no need to water your field!" }
    : h === "kar" ? { tr: "🦉 Yarın ❄️ kar yağacak!", en: "🦉 Snow ❄️ tomorrow!" }
    : { tr: "🦉 Yarın ☀️ güneşli: kovanı doldur!", en: "🦉 Sunny ☀️ tomorrow: fill your bucket!" },
  bahceYarin: { tr: "🦉 Bugünlük bu kadar. Yarın yeni odalar!", en: "🦉 That's all for today. New rooms tomorrow!" },

  // ---- köy ----
  koyGirisCesme: { tr: "Dağ Köyü! Maden kuzeyde; kütükleri 🪓 kes, anıtları 🗿 onar", en: "Mountain Village! The mine is in the north; chop 🪓 the logs, fix 🗿 the monuments" },
  koyGirisSolgun: { tr: "Dağ Köyü solgun… Yoldaki 🗿 anıtları onar; kütükleri 🪓 kes, maden kuzeyde", en: "The Mountain Village is pale… Fix the 🗿 monuments on the road; chop 🪓 the logs, the mine is in the north" },
  koyYolGiris: { tr: "Dağ Köyü! Ustalar, komşular ve maden burada", en: "Mountain Village! The craftsmen, neighbors and the mine are here" },
  buyukKutuk: { tr: "🔒 Büyük kütük: bakır balta lazım (Demirci)", en: "🔒 Big log: you need a copper axe (Blacksmith)" },
  agacDevrildi: (n: number): IkiDil => ({
    tr: `Ağaç devrildi: +${n} odun. Yerinde fidan kaldı, birkaç güne yine büyür`,
    en: `The tree is down: +${n} wood. A young tree is left, it grows again in a few days`,
  }),
  hazirsin: { tr: "🩱 Hazırsın!", en: "🩱 You are ready!" },
  hamamKapali: (sev: number, fiyat: number): IkiDil => ({
    tr: `Hamam kapalı. Marangoz açar: ⭐${sev}. seviye, 🪙 ${fiyat} ve malzeme ister`,
    en: `The bathhouse is closed. The Carpenter opens it: it needs level ⭐${sev}, 🪙 ${fiyat} and materials`,
  }),
  hamamYarin: { tr: "Bugün yıkandın. Hamam yarın yine açık", en: "You had a bath today. The bathhouse is open again tomorrow" },
  hamamDinlendin: { tr: "Sıcak havuzda dinlendin: enerjin doldu! (bir saat geçti)", en: "You rested in the warm pool: your energy is full! (one hour went by)" },
  /** Müzeci'nin karşılaması (konuşma bandında; ad bantta ayrıca yazar). */
  muzeIlkSoz: { tr: "Hoş geldin! Elindekileri ortadaki masaya bağışla, vitrinde senin adınla dursun", en: "Welcome! Give your things at the middle table, they will stay in the glass case with your name" },
  muzeYineSoz: (n: number): IkiDil => ({
    tr: `Yine hoş geldin! ${n} eserin vitrinde`,
    en: `Welcome back! You have ${n} ${cg(n, "thing", "things")} on show`,
  }),
  /** Adıyla birlikte (bant dışı yerler için). */
  muzeYine: (ad: string, n: number): IkiDil => ({
    tr: `${ad}: Yine hoş geldin! ${n} eserin vitrinde`,
    en: `${ad}: Welcome back! You have ${n} ${cg(n, "thing", "things")} on show`,
  }),
  sakliSandik: { tr: "Saklı sandık", en: "Hidden chest" },
  sakliSandikOdul: (odul: string, n: number, top: number): IkiDil => ({
    tr: `Saklı sandık! ${odul} · ${n}/${top} bulundu`,
    en: `Hidden chest! ${odul} · ${n}/${top} found`,
  }),
  anitOnarildi: (ad: string, odul: string): IkiDil => ({ tr: `${ad} onarıldı! ${odul}`, en: `The ${ad} is fixed! ${odul}` }),
  ustaBitti: (ad: string): IkiDil => ({ tr: `Usta işini bitirdi: ${ad} hazır! Köye git, gör`, en: `The builder is done: the ${ad} is ready! Go to the village and see` }),
  ustaCalisiyor: (n: number): IkiDil => ({ tr: `Usta çalışıyor: ${n} gün kaldı`, en: `The builder is working: ${n} ${cg(n, "day", "days")} left` }),

  // ---- maden ----
  madenAcildi: { tr: "Maden açıldı! İçeride cevher ve kristaller var", en: "The mine is open! There are ores and crystals inside" },
  seviyedeAcilir: (sev: number): IkiDil => ({ tr: `🔒 ⭐${sev} olunca açılır`, en: `🔒 Opens at ⭐${sev}` }),
  madenKat: (kat: number): IkiDil => ({ tr: `Kristal Mağarası · ${kat}. kat`, en: `Crystal Cave · floor ${kat}` }),
  merdiven: { tr: "⬇️ Merdiven!", en: "⬇️ Stairs!" },
  inmekIcin: { tr: "⬇️ İnmek için bir daha bas", en: "⬇️ Press again to go down" },
  dipsizKuyu: { tr: "Bu merdiven Dipsiz Kuyu'ya iner. Önce Kristal Kalbi'ne dokun", en: "These stairs go down to the Deep Well. First touch the Crystal Heart" },
  kuyuDibi: { tr: "Kuyunun dibi! Daha aşağısı yok", en: "The bottom of the well! You cannot go down more" },
  magaraDibi: { tr: "Mağaranın dibi! Kristal Kalbi burada", en: "The bottom of the cave! The Crystal Heart is here" },
  yeniBolge: (ikon: string, ad: string): IkiDil => ({ tr: `${ikon} Yeni bölge: ${ad}! Taşlar daha sert`, en: `${ikon} New area: ${ad}! The stones are harder` }),
  sandikKati: (kat: number): IkiDil => ({ tr: `${kat}. kat — 🎁 hazine sandığı + ⛲ çeşme`, en: `Floor ${kat} — 🎁 treasure chest + ⛲ fountain` }),
  dinlenmeKati: (kat: number): IkiDil => ({ tr: `${kat}. kat — çeşmeye dokun, kristal hediye eder`, en: `Floor ${kat} — touch the fountain, it gives you a crystal` }),
  katAd: (kat: number, bicim: string): IkiDil => ({ tr: `${kat}. kat${bicim ? ` — ${bicim}` : ""}`, en: `Floor ${kat}${bicim ? ` — ${bicim}` : ""}` }),
  sandikAcildi: { tr: "🎁 Bu sandık açıldı", en: "🎁 This chest is already open" },
  hazineSandigi: { tr: "Hazine sandığı", en: "Treasure chest" },
  sandikHazine: (n: number): IkiDil => ({ tr: `🎁 Hazine! +${n} 🪙`, en: `🎁 Treasure! +${n} 🪙` }),
  cesmeHediye: { tr: "⛲ Çeşme kristal hediye etti!", en: "⛲ The fountain gave you a crystal!" },
  cesmeYarin: { tr: "⛲ Yarın yine hediye eder", en: "⛲ It gives a gift again tomorrow" },
  kalbi: { tr: "Kristal Kalbi! Artık her sabah bir kristal getirecek", en: "The Crystal Heart! Now it will bring a crystal every morning" },
  parilti: { tr: "✨ Parıltı Böceği!", en: "✨ Sparkle Bug!" },
  kelebek: { tr: "🕊️ Güvercin oldu, uçtu!", en: "🕊️ It became a dove and flew away!" },
  boing: { tr: "⭐ Boing!", en: "⭐ Boing!" },
  catladi: { tr: "✨ Tık! Bir daha zıpla", en: "✨ Tap! Jump again" },
  basinDondu: { tr: "Başın döndü! Girişte dinlendin — kalplerin doldu", en: "You got dizzy! You rested at the entrance — your hearts are full" },
  hopKafasina: { tr: "⬆️ Hop! Kafasına zıpla", en: "⬆️ Hop! Jump on its head" },
  tascikCikti: (ad: string): IkiDil => ({ tr: `${ad} çıktı! Kafasına zıpla`, en: `A ${ad} came out! Jump on its head` }),
  arena: { tr: "Kalabalık kat", en: "Busy floor" },
  arenaTemiz: (n: number, yildiz: number): IkiDil => ({
    tr: `Hepsi güvercin olup uçtu! +${n} kristal ve +${yildiz} 🌟`,
    en: `They all flew away as doves! +${n} ${cg(n, "crystal", "crystals")} and +${yildiz} 🌟`,
  }),
  hepsiKelebek: { tr: "Hepsi güvercin olup uçtu! Şimdi kazabilirsin ⛏️", en: "They all flew away as doves! Now you can dig ⛏️" },
  dalga: (n: number): IkiDil => ({ tr: `Hepsi güvercin oldu! ${n}. dalga geliyor`, en: `They all became doves! Wave ${n} is coming` }),

  // ---- yapılar, bahçe, kovan, elma ----
  kovaDoldu: { tr: "💧 Kova doldu!", en: "💧 The bucket is full!" },
  kovaZatenDolu: { tr: "💧 Kova zaten dolu", en: "💧 The bucket is already full" },
  saman: (n: number, var_: number, azami: number): IkiDil => ({ tr: `🌾 +${n} saman (${var_}/${azami})`, en: `🌾 +${n} hay (${var_}/${azami})` }),
  samanBilgi: { tr: "Sabah hayvanlar samanı yer ve 2'şer ürün verir!", en: "In the morning the animals eat the hay and give 2 each!" },
  ambarDolu: { tr: "🌾 Ambar dolu!", en: "🌾 The barn is full!" },
  samanAz: (var_: number, azami: number): IkiDil => ({ tr: `🌾 ${var_}/${azami} saman — buğday getir`, en: `🌾 ${var_}/${azami} hay — bring wheat` }),
  civciv: { tr: "🐣 Üç günde bir civciv çıkar", en: "🐣 A chick hatches every three days" },
  fidanDikildi: (ad: string): IkiDil => ({ tr: `🌱 ${ad} fidanı dikildi`, en: `🌱 ${ad} tree planted` }),
  fidanAl: { tr: "Dükkândan meyve fidanı al 🌳", en: "Buy a young fruit tree at the shop 🌳" },
  meyveDusuyor: { tr: "🍃 Meyveler düşüyor — altına koş!", en: "🍃 The fruit is falling — run under it!" },
  meyveSoru: {
    tr: "Meyveler süzülüyor! Halkaya koş, sepetle yakala — 🤢 ve 🪵 tutma. Altın meyvenin sorusu da var",
    en: "The fruit is floating down! Run to the ring, catch it with your basket — do not catch 🤢 and 🪵. The golden fruit has a question too",
  },
  meyveSorusuz: {
    tr: "Meyveler süzülüyor! Halkaya koş, sepetle yakala — 🤢 çürüğü ve 🪵 dalı tutma",
    en: "The fruit is floating down! Run to the ring, catch it with your basket — do not catch the 🤢 rotten one or the 🪵 stick",
  },
  agacBuyuyor: { tr: "🌳 Ağaç büyüyor — meyve yolda", en: "🌳 The tree is growing — fruit is coming" },
  kovanKuruldu: { tr: "🐝 Kovan kuruldu! Bal yapacaklar", en: "🐝 The beehive is ready! They will make honey" },
  kovanAl: { tr: "Dükkânın Alet bölümünden arı kovanı al 🐝", en: "Buy a beehive in the Tools part of the shop 🐝" },
  arilarBal: { tr: "🐝 Arılar bal yapıyor", en: "🐝 The bees are making honey" },
  elmaDusuyor: { tr: "🍎 Elmalar düşüyor — altına koş!", en: "🍎 The apples are falling — run under them!" },
  elmaSoru: {
    tr: "Elmalar süzülüyor! Halkaya koş, sepetle yakala — 🤢 çürüğü ve 🪵 dalı tutma. Sonra altın elmanın sorusu var",
    en: "The apples are floating down! Run to the ring, catch them with your basket — do not catch the 🤢 rotten one or the 🪵 stick. Then the golden apple has a question",
  },
  elmaSorusuz: {
    tr: "Elmalar süzülüyor! Halkaya koş, sepetle yakala — 🤢 çürüğü ve 🪵 dalı tutma",
    en: "The apples are floating down! Run to the ring, catch them with your basket — do not catch the 🤢 rotten one or the 🪵 stick",
  },
  elmaYakinda: { tr: "🍎 Yakında yine olur", en: "🍎 More will grow soon" },
  mutluOldu: { tr: "💗 Mutlu oldu!", en: "💗 So happy!" },
  curuk: { tr: "Iyy! 🤢 çürük — tutma onu", en: "Yuck! 🤢 rotten — do not catch it" },
  dal: { tr: "Tok! 🪵 kuru dal — tutma onu", en: "Bonk! 🪵 dry stick — do not catch it" },
  havaSeri: (n: number, ikon: string, seri: number): IkiDil => ({ tr: `✨ +${n} ${ikon} · seri ×${seri}`, en: `✨ +${n} ${ikon} · streak ×${seri}` }),
  sepette: (n: number, ikon: string): IkiDil => ({ tr: `✨ Sepette! +${n} ${ikon}`, en: `✨ In the basket! +${n} ${ikon}` }),
  altinMeyve: (altin: boolean, ikon: string, n: number): IkiDil => ({
    tr: `🌟 ${altin ? "Altın " : ""}${ikon} ×${n}!`,
    en: `🌟 ${altin ? "Golden " : ""}${ikon} ×${n}!`,
  }),
  karga: (n: number): IkiDil => ({ tr: `🐦 Kuş! +${n} 🪙`, en: `🐦 Bird! +${n} 🪙` }),
  tavuklarKumeste: (n: number): IkiDil => ({ tr: `Bütün tavuklar kümeste! +${n} 🥚`, en: `All the chickens are in the coop! +${n} 🥚` }),
  kumese: { tr: "🐔 Kümese!", en: "🐔 To the coop!" },

  // ---- şenlik, etkinlik, günün keşfi ----
  bugunEtkinlik: (ad: string, ipucu: string): IkiDil => ({ tr: `Bugün ${ad}! ${ipucu}`, en: `Today: ${ad}! ${ipucu}` }),
  etkinlikBasladi: (ad: string, ipucu: string): IkiDil => ({ tr: `${ad} başladı! ${ipucu}`, en: `${ad} has started! ${ipucu}` }),
  kesifDuyur: (ikonlar: string): IkiDil => ({
    tr: `Adada ${ikonlar} belirdi, bir de ✖ hazine var — dolaş, bul!`,
    en: `${ikonlar} appeared on the island, and a ✖ treasure too — walk around and find them!`,
  }),
  senlikBugun: (ad: string, n: number, ikon: string): IkiDil => ({
    tr: `Bugün ${ad}! Adaya ${n} ${ikon} saklandı — bul! 🔍`,
    en: `Today: ${ad}! ${n} ${ikon} ${cg(n, "is", "are")} hidden on the island — find ${cg(n, "it", "them")}! 🔍`,
  }),
  pitirDans: { tr: "Pıtırcıklar meydanda neşeyle zıplıyor · Panoda şenlik siparişi var", en: "The Pıtırcıks are jumping for joy in the square · There is a festival order on the board" },
  hepsiniBuldun: (n: number): IkiDil => ({ tr: `Hepsini buldun! Şenlik ödülü +${n} 🪙`, en: `You found them all! Festival prize +${n} 🪙` }),
  yumurtaDustu: { tr: "🥚 Düştü! Al, yavaş devam", en: "🥚 It fell! Pick it up, go slowly" },
  kasikDustu: (n: number): IkiDil => ({ tr: ` (${n} kez düştü)`, en: ` (it fell ${n} ${cg(n, "time", "times")})` }),
  hicDusmedi: { tr: " — hiç düşmedi!", en: " — it never fell!" },
  labirentBuldun: (n: number): IkiDil => ({ tr: ` · 🌰 ${n} buldun`, en: ` · 🌰 you found ${n}` }),
  labirentCikti: { tr: "Labirentten çıktın — istersen tezgâhtan yine gir", en: "You left the maze — go in again from the stall if you like" },
  kestaneBuldun: { tr: "🌰 Buldun! +5 🪙", en: "🌰 Found it! +5 🪙" },
  kardanSus: (sus: string): IkiDil => ({ tr: ` · süs: ${sus}`, en: ` · decoration: ${sus}` }),
  kardanSussuz: { tr: " · havuç ve yün getirsen süslerdin", en: " · bring a carrot and wool to decorate it" },
  /** Kardan adam gösterisinde dost Pıtırcığın sözü (konuşma bandında `OkunurMetin` ile okunur). */
  kardanGosteri: { tr: "Bak, böyle yuvarlanır! Hadi, sen de yap!", en: "Look, you roll it like this! Now you try!" },
  /** Kardan adam canlanıp Kartopu olunca ilk sözü (özel ad değişmez). */
  kartopuMerhaba: { tr: "Merhaba! Ben Kartopu!", en: "Hi! I'm Kartopu!" },
  /** Kışın serbest kardan adam bitti (küçük ödül). */
  kardanSerbestBitti: (altin: number): IkiDil => ({ tr: `Kardan adam yaptın! +${altin} 🪙`, en: `You made a snowman! +${altin} 🪙` }),
  /** Kardan adam başlarken tek ve kısa bildirim. */
  kardanBasla: { tr: "Topları kaideye götür", en: "Take the balls to the base" },

  // ---- sabah gösterisi ----
  fiskiyeSuluyor: { tr: "⛲ Fıskiyeler tarlayı suluyor", en: "⛲ The sprinklers are watering the field" },
  kareSulandi: (n: number): IkiDil => ({ tr: `⛲ ${n} kare sulandı`, en: `⛲ ${n} ${cg(n, "square", "squares")} watered` }),
  damlaSuluyor: (i: number, n: number): IkiDil => ({ tr: `💧 Damla tarlayı suluyor ${i}/${n}`, en: `💧 Damla is watering the field ${i}/${n}` }),
  damlaSuladi: (n: number): IkiDil => ({ tr: `💧 Damla ${n} ekini suladı!`, en: `💧 Damla watered ${n} ${cg(n, "plant", "plants")}!` }),
  aycikOlgunlastiriyor: { tr: "🌕 Ayçık bir ekini olgunlaştırıyor", en: "🌕 Ayçık is making a plant ripe" },
  olgunlasti: { tr: "✨ Olgunlaştı, parlıyor!", en: "✨ Ripe and shining!" },
  aycikOlgunlastirdi: { tr: "🌕 Ayçık bir ekini olgunlaştırdı ✨", en: "🌕 Ayçık made a plant ripe ✨" },
  pofuTopluyor: (i: number, n: number): IkiDil => ({ tr: `☁️ Pofu ürünleri topluyor ${i}/${n}`, en: `☁️ Pofu is collecting the produce ${i}/${n}` }),
  kartopuTohum: { tr: "⛄ Kartopu sana tohum getirdi", en: "⛄ Kartopu brought you seeds" },

  // ---- uyku, gece, HUD ----
  pitirGeldi: (ad: string): IkiDil => ({ tr: `${ad} çiftliğe geldi!`, en: `${ad} came to the farm!` }),
  geceOldu: { tr: "Gece oldu — yıldızlar parlıyor ✨", en: "It is night — the stars are shining ✨" },
  yildizMeyvesi: (kaynak: string): IkiDil => ({
    tr: `Yıldız meyvesi! ${kaynak} — azami enerjin kalıcı büyüdü`,
    en: `Star fruit! ${kaynak} — your top energy is bigger forever`,
  }),
  cek: { tr: "ÇEK!", en: "PULL!" },
  bekle: { tr: "Bekle…", en: "Wait…" },
};
