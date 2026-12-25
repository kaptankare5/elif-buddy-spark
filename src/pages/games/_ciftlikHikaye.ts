// 📖 Kelime Çiftliği — HİKÂYE: "Unutulan Kelimeler" (saf veri ve kurallar; React/three yok).
//
// `docs/ciftlik-ana-plan.md` §7. Kullanıcı: *"Stardew Valley gibi hikâye ve olaylar"*. Özgün öncül:
// Kelime Vadisi'nde her şeyin adı yüksek sesle söylenirdi; kelimeler unutulunca anıtlar ve renkler
// soldu. Çocuk eski çiftliği devralır; doğru bildiği her kelime bir yıldız olur ve yıldızlar anıtları
// uyandırır. İlk sürüm: açılış, köye ilk giriş ve altı anıtın onarım sahneleri (son anıt = bitiş).
//
// ⚠️ Sahneler OYUN GÜNÜNE ve OLAYA bağlıdır, gerçek takvime değil. ⚠️ Her sahne BİR KEZ gösterilir ve
// istenince kapatılır (çocuk hiçbir sahnede kilitlenmez). ⚠️ Kısa: sahne başına en çok 5 replik —
// 3-7 yaşta uzun yazı okunmaz; replikler veliyle birlikte okunacak kadar yalın.
// ⚠️ Dinî motif yok; karakterler ve adlar özgün (plan §2.1).
import { ONARIMLAR, type OnarimId } from "./_ciftlikOnarim";
import { PITIRLER, DOST_SAHNE_ESIKLERI, dostSahneKimligi, type CiftlikDurum } from "./_ciftlikMantik";
export { DOST_SAHNE_ESIKLERI, dostSahneKimligi };
import { PITIR_IDLERI, type PitirId } from "./_ciftlikHarita";

export type KonusanId = "baykus" | "demirci" | "manav" | "asci";
export const KONUSANLAR: Record<KonusanId, { ikon: string; ad: string; adEn: string }> = {
  baykus: { ikon: "🦉", ad: "Bilge Baykuş", adEn: "Wise Owl" },
  demirci: { ikon: "⚒️", ad: "Demirci", adEn: "Blacksmith" },
  manav: { ikon: "🥕", ad: "Manav", adEn: "Greengrocer" },
  asci: { ikon: "🍲", ad: "Aşçı", adEn: "Cook" },
};
export type SahneId = "acilis" | "koy" | `anit:${OnarimId}`;
/** `metinEn`: İngilizcesi (ayrı yazılmış cümle; arayüz `dil`e göre seçer). */
export interface Replik { kim: KonusanId; metin: string; metinEn: string }

export const SAHNELER: Record<SahneId, Replik[]> = {
  acilis: [
    { kim: "baykus", metin: "Hoş geldin! Burası Kelime Vadisi. Bu eski çiftlik artık senin.", metinEn: "Welcome! This is Word Valley. This old farm is yours now." },
    { kim: "baykus", metin: "Eskiden vadide her şeyin adı yüksek sesle söylenirdi. Sonra kelimeler unutuldu; renkler de onlarla birlikte soldu.", metinEn: "Long ago, people in the valley said the name of everything out loud. Then the words were forgotten, and the colors faded with them." },
    { kim: "baykus", metin: "Çayırı otlar ve taşlar sarmış, kümesin kapısı çivilenmiş. İstediğin yeri çapala, tohumunu ek ve sula.", metinEn: "Weeds and stones cover the farm, and the coop door is nailed shut. Dig any place you like, then plant your seed and water it." },
    { kim: "baykus", metin: "Köprüden sonraki yol köye çıkar. Orada altı solgun anıt var. Doğru bildiğin her harf bir yıldız olur; anıtları yıldızlar uyandırır.", metinEn: "The road after the bridge goes up to the village. There are six faded monuments there. Every letter you know becomes a star, and stars wake up the monuments." },
  ],
  koy: [
    { kim: "demirci", metin: "Hey! Yıllardır buraya çiftçi gelmemişti. Ben Demirci. Alet lazım olursa bana gel.", metinEn: "Hey! No farmer has come here for years. I am the Blacksmith. Come to me if you need a tool." },
    { kim: "manav", metin: "Ben Manav. Ürününü bana getir, sandıktan daha iyi fiyat veririm.", metinEn: "I am the Greengrocer. Bring me your crops, I pay a better price than the chest." },
    { kim: "asci", metin: "Pişirdiğini de bana getir! Ben Aşçı'yım.", metinEn: "Bring me your cooking too! I am the Cook." },
    { kim: "demirci", metin: "Yoldaki anıtlara bak: eskiden pırıl pırıldı. İlki Meydan Çeşmesi. Onu onarırsan her sabah sana bir harf yıldızı verir.", metinEn: "Look at the monuments on the road: they used to shine. The first one is the Square Fountain. If you fix it, it gives you a letter star every morning." },
    { kim: "demirci", metin: "Kütükleri kesersen odun olur. Maden kuzeyde, ama kayaları kırmak için biraz güçlenmen lazım.", metinEn: "If you chop the logs, you get wood. The mine is in the north, but you need to get a little stronger to break the rocks." },
  ],
  "anit:cesme": [
    { kim: "baykus", metin: "Duyuyor musun? Su sesi! Meydan Çeşmesi uyandı.", metinEn: "Do you hear that? The sound of water! The Square Fountain woke up." },
    { kim: "asci", metin: "Çeşme akıyor! Her sabah sana bir harf yıldızı getirecek.", metinEn: "The fountain is flowing! It will bring you a letter star every morning." },
    { kim: "baykus", metin: "Bir anıt tamam, beş anıt kaldı. Sıradaki Taş Kemer: taş ve bakır ister.", metinEn: "One monument is done, five are left. Next is the Stone Arch: it needs stone and copper." },
  ],
  "anit:kopru": [
    { kim: "demirci", metin: "Taş Kemer yerine oturdu! Artık arabalar köye rahat gelir. Cevherine daha iyi fiyat veririm.", metinEn: "The Stone Arch is back in place! Now carts can come to the village easily. I pay a better price for your ore." },
    { kim: "baykus", metin: "Kelimeler geri geldikçe yollar da açılıyor. Sıradaki Yol Feneri.", metinEn: "As the words come back, the roads open too. Next is the Road Lamp." },
  ],
  "anit:fener": [
    { kim: "manav", metin: "Fener yandı! Akşamları yol artık aydınlık.", metinEn: "The lamp is on! The road is bright in the evening now." },
    { kim: "baykus", metin: "Işık sana da iyi geldi: artık daha çok iş yapacak gücün var. Sıradaki Orman Kapısı.", metinEn: "The light is good for you too: now you have the energy to do more work. Next is the Forest Gate." },
  ],
  "anit:orman": [
    { kim: "baykus", metin: "Orman Kapısı açıldı. Ağaçlar adlarını hatırladı; kütükler artık iki kat odun verecek.", metinEn: "The Forest Gate is open. The trees remember their names; logs will now give two times more wood." },
    { kim: "demirci", metin: "Bu odunla neler yapılmaz! Sıradaki Yel Değirmeni; o biraz zahmetli.", metinEn: "We can make so many things with this wood! Next is the Windmill; that one is a little hard." },
  ],
  "anit:degirmen": [
    { kim: "asci", metin: "Değirmen dönüyor! Un da var, yem de. Hayvanların artık her sabah tok.", metinEn: "The windmill is turning! We have flour and animal feed. Your animals are full every morning now." },
    { kim: "baykus", metin: "Geriye tek anıt kaldı: Işık Kulesi. Vadinin bütün kelimeleri orada toplanır.", metinEn: "Only one monument is left: the Light Tower. All the words of the valley gather there." },
  ],
  "anit:isik": [
    { kim: "baykus", metin: "Işık Kulesi yandı! Bak, vadinin bütün renkleri geri geldi.", metinEn: "The Light Tower is on! Look, all the colors of the valley are back." },
    { kim: "manav", metin: "Bugün Vadi Şenliği var! Herkes meydanda. Ürünlerine en iyi fiyatı veriyoruz.", metinEn: "Today is the Valley Festival! Everyone is in the village square. We pay the best price for your crops." },
    { kim: "demirci", metin: "Bunu sen yaptın, çiftçi. Her kelimeyi tek tek hatırlattın.", metinEn: "You did this, farmer. You helped us remember every word, one by one." },
    { kim: "baykus", metin: "Vadi artık kelimelerini unutmaz. Çiftliğin, köyün ve maden seni bekliyor: istediğin kadar oyna!", metinEn: "The valley will not forget its words now. Your farm, the village and the mine are waiting for you: play as much as you like!" },
  ],
};
export const SAHNE_REPLIK_AZAMI = 5;

export const sahneGorulduMu = (d: CiftlikDurum, id: string) => d.gorulenSahne.includes(id);
/** Sahne ilk kez mi gösteriliyor? Öyleyse görüldü yazar ve true döner. */
export function sahneGor(d: CiftlikDurum, id: string): boolean {
  if (d.gorulenSahne.includes(id)) return false;
  d.gorulenSahne.push(id);
  return true;
}
/** Açılış sahnesi yalnız GERÇEKTEN yeni oyunda (1. gün, hiç tecrübe yok) gösterilir. */
export const acilisGerekli = (d: CiftlikDurum) => d.gun === 1 && d.xp === 0 && !sahneGorulduMu(d, "acilis");
export const anitSahnesi = (id: OnarimId): SahneId => `anit:${id}`;
export const SAHNE_SIRASI: SahneId[] = ["acilis", "koy", ...ONARIMLAR.map((o) => anitSahnesi(o.id))];

// ---- 💞 DOSTLUK SAHNELERİ (kalp olayları) --------------------------------------------------
/*
 * `docs/ciftlik-ana-plan.md` §8.3. Her Pıtırcık'la dostluk üç eşikte kısa bir sahne açar: 3. kalp (dost
 * oldunuz), 7. kalp (sırrını anlatır), 10. kalp (en iyi dost). Sahne o Pıtırcığın kendi sesiyle yazılır
 * (yeteneği ve sevdiği şeyle bağlantılı). Bir kez gösterilir, kapatılabilir; ödül ve yetenekler
 * `KALP_OLAYLARI`nda olduğu gibi kalır — sahne yalnız hikâyedir.
 */
export type DostEsik = (typeof DOST_SAHNE_ESIKLERI)[number];
export const DOST_SAHNELERI: Record<PitirId, Record<DostEsik, string[]>> = {
  damla: {
    3: ["Şıp! Artık dostuz. Her sabah ekinlerini ben sularım, sen uyu.", "Çilek getirirsen çok sevinirim. Kırmızı ve sulu olanından!"],
    7: ["Bir sır vereyim mi? Ben bir yağmur bulutundan düştüm.", "Vadi kelimelerini unutunca bulutlar da ağlamayı unuttu. Sen hatırlattıkça yağmur geri geliyor."],
    10: ["Sen benim en iyi dostumsun! Seninle her damla bir sevinç.", "Tarlanın en susuz köşesini bile bulurum artık. Söz!"],
  },
  filiz: {
    3: ["Merhaba dostum! Ben tohumların kulağına fısıldarım, erken uyansınlar diye.", "Havuç en sevdiğim. Çıtır çıtır!"],
    7: ["Toprağın altında neler oluyor biliyor musun? Kökler birbirine haber gönderir.", "Bir kelimeyi doğru söylediğinde tohumlar da duyuyor. O yüzden hızlı büyüyorlar."],
    10: ["En iyi dostum! Senin tarlan vadinin en yeşil yeri oldu.", "Birlikte ektiğimiz her şey kök saldı. Dostluğumuz da."],
  },
  pofu: {
    3: ["Pofff! Dost olduk. Sabahları yumurtaları ve sütü ben toplarım.", "Hayvanlar beni sever: yumuşacığım, bulut gibi."],
    7: ["Ben eskiden gökte bir buluttum. Bir gün aşağıdaki kuzuları merak ettim, indim.", "Burada kalmaya karar verdim. Çünkü burada arkadaş var."],
    10: ["Sen benim en iyi dostumsun! Hayvanların da öyle diyor.", "Artık bazen fazladan ürün bulacaksın. Onlar da seni seviyor."],
  },
  piril: {
    3: ["Işıl ışıl bir merhaba! Dost olduk. Ürünlerine parıltı serperim.", "Domatesi çok severim. Güneş gibi kırmızı!"],
    7: ["Parıltı nereden geliyor biliyor musun? Doğru söylenen kelimelerden.", "Anıtlar söndüğünde ben de küçücük kalmıştım. Sen geldin, yeniden parladım."],
    10: ["En iyi dostum! Sen vadinin en parlak yıldızısın.", "Bundan sonra parıltılı ürün daha da sık çıkacak. Hediyem olsun."],
  },
  kipir: {
    3: ["Fış fış! Dostuz artık. Sen oltayı at, ben balıklara haber veririm.", "Ekmek kırıntısına bayılırım."],
    7: ["Gölün dibinde eski bir çan var. Suyun altından bile sesi gelir.", "Derler ki o çan vadinin ilk kelimesini söylemiş. Ben her gece dinlerim."],
    10: ["Sen benim en iyi dostumsun! Balıklar bile adını biliyor.", "Oltanda yeşil bölge artık daha büyük. Kaçırma!"],
  },
  vizviz: {
    3: ["Vızz! Dost olduk. Kovanların artık her gün bal verecek.", "Üzüm getirirsen senin için en neşeli zıplayışımı yaparım."],
    7: ["Arılar yön tarifini dönerek verir, biliyor muydun?", "Ben de sana bir sevinç öğreteyim: doğru harfi bulunca iki kere zıpla!"],
    10: ["En iyi dostum! Kovandaki herkes seni tanıyor.", "Kovanların artık iki bal verecek. Çalışkan çiftçiye çalışkan arılar."],
  },
  kartopu: {
    3: ["Brr, merhaba! Dost olduk. Her sabah kapına tohum bırakırım.", "Havuç burnumu görüyor musun? En sevdiğim şey o."],
    7: ["Beni sen yaptın, hiç gitmem. Çünkü dostluk erimez.", "Yazın bir gölgede dinlenirim. Sen tarlana bak, ben tohumlarına."],
    10: ["Sen benim en iyi dostumsun! Kalbim sıcacık oldu, ama erimedim.", "Artık her sabah üç tohum getireceğim."],
  },
  aycik: {
    3: ["Şşş, iyi geceler dostum. Geceleri bir ekinini parlatırım.", "Çilek ve bal severim. Gece atıştırması!"],
    7: ["Geceleri vadiyi yukarıdan izlerim. Anıtların ışığı uzaktan yıldız gibi görünür.", "Altısı da yanarsa gökyüzünde yeni bir takımyıldız olacak. Bekliyorum."],
    10: ["En iyi dostum! Sen uyurken ben nöbetteyim.", "Artık iki ekinini birden parlatacağım. İyi uykular."],
  },
};
/** `DOST_SAHNELERI`in İngilizcesi: aynı anahtarlar, aynı sırada aynı sayıda replik (bekçi `ciftlikDilA2.test.ts`). */
export const DOST_SAHNELERI_EN: Record<PitirId, Record<DostEsik, string[]>> = {
  damla: {
    3: ["Drip! We are friends now. I water your crops every morning, you sleep.", "I am very happy if you bring a strawberry. A red and juicy one!"],
    7: ["Can I tell you a secret? I fell from a rain cloud.", "When the valley forgot its words, the clouds forgot how to cry. As you help them remember, the rain comes back."],
    10: ["You are my best friend! With you, every drop is a joy.", "Now I can find even the driest corner of your field. I promise!"],
  },
  filiz: {
    3: ["Hello, friend! I whisper in the ears of the seeds, so they wake up early.", "Carrots are my favorite. Crunchy, crunchy!"],
    7: ["Do you know what happens under the soil? Roots send news to each other.", "When you say a word right, the seeds hear it too. That is why they grow fast."],
    10: ["My best friend! Your field is now the greenest place in the valley.", "Everything we planted together has roots now. Our friendship too."],
  },
  pofu: {
    3: ["Pofff! We are friends. In the morning I collect the eggs and the milk.", "Animals love me: I am soft, like a cloud."],
    7: ["Long ago I was a cloud in the sky. One day I wanted to see the lambs below, so I came down.", "I decided to stay here. Because here I have friends."],
    10: ["You are my best friend! Your animals say so too.", "Now you will sometimes find extra produce. They love you too."],
  },
  piril: {
    3: ["A sparkly hello! We are friends. I put sparkles on your crops.", "I love tomatoes. Red like the sun!"],
    7: ["Do you know where sparkles come from? From words said right.", "When the monuments went dark, I was very small. You came, and now I shine again."],
    10: ["My best friend! You are the brightest star in the valley.", "From now on, sparkly crops will come more often. It is my gift."],
  },
  kipir: {
    3: ["Splash splash! We are friends now. You throw the fishing rod, I tell the fish.", "I love bread crumbs."],
    7: ["There is an old bell at the bottom of the lake. You can hear it even under the water.", "They say that bell said the first word of the valley. I listen to it every night."],
    10: ["You are my best friend! Even the fish know your name.", "The green zone on your fishing rod is bigger now. Do not miss it!"],
  },
  vizviz: {
    3: ["Bzzz! We are friends. Your beehives will give honey every day now.", "If you bring grapes, I will do my happiest jump for you."],
    7: ["Bees show the way by turning around, did you know?", "Let me teach you a happy thing too: when you find the right letter, jump two times!"],
    10: ["My best friend! Everyone in the beehive knows you.", "Your beehives will give two jars of honey now. Busy bees for a busy farmer."],
  },
  kartopu: {
    3: ["Brr, hello! We are friends. Every morning I leave seeds at your door.", "Do you see my carrot nose? It is my favorite thing."],
    7: ["You made me, so I do not go away. Because friendship does not melt.", "In summer I rest in the shade. You look after your field, I look after your seeds."],
    10: ["You are my best friend! My heart is warm, but I did not melt.", "Now I will bring three seeds every morning."],
  },
  aycik: {
    3: ["Shh, good night, friend. At night I make one of your crops shine.", "I love strawberries and honey. A night snack!"],
    7: ["At night I watch the valley from above. From far away, the lights of the monuments look like stars.", "If all six light up, there will be a new group of stars in the sky. I am waiting."],
    10: ["My best friend! While you sleep, I keep watch.", "Now I will make two of your crops shine at once. Sleep well."],
  },
};
/**
 * Oynanmayı bekleyen dostluk sahneleri: dost Pıtırcığın kalbi eşiğe varmış ama sahne henüz görülmemiş (eşik
 * sırasıyla, sonra Pıtırcık sırasıyla). "Görüldü" sahne gerçekten BAŞLAYINCA yazılır (ana oturum kararı, 20 Kas
 * 2026): oyun sahne oynamadan kapanırsa sahne sonraki açılışta yine oynar. Kayıttan türer, ayrı kuyruk tutulmaz.
 */
export function bekleyenDostSahneleri(d: CiftlikDurum): Array<{ id: PitirId; esik: DostEsik }> {
  const out: Array<{ id: PitirId; esik: DostEsik }> = [];
  for (const esik of DOST_SAHNE_ESIKLERI) for (const id of PITIR_IDLERI) {
    const p = d.pitir[id];
    if (p?.durum === "dost" && p.kalp >= esik && !sahneGorulduMu(d, dostSahneKimligi(id, esik))) out.push({ id, esik });
  }
  return out;
}
/** Bu kalp sayısı bir sahne eşiği mi (öyleyse sahnenin kimliği). */
export function dostSahnesi(id: PitirId, kalp: number): string | null {
  return (DOST_SAHNE_ESIKLERI as readonly number[]).includes(kalp) ? dostSahneKimligi(id, kalp as DostEsik) : null;
}
/** `adEn`/`metinEn`: İngilizcesi (arayüz `dil`e göre seçer). */
export interface SahneSatiri { ikon: string; ad: string; adEn: string; metin: string; metinEn: string }
/** Sahne kimliğinden replikler: sabit sahneler (`SAHNELER`) ya da dostluk sahneleri. Bilinmeyen kimlikte boş. */
export function sahneSatirlari(id: string): SahneSatiri[] {
  if (id.startsWith("dost:")) {
    const [, pid, esik] = id.split(":");
    const p = PITIRLER[pid as PitirId], s = DOST_SAHNELERI[pid as PitirId]?.[Number(esik) as DostEsik];
    const en = DOST_SAHNELERI_EN[pid as PitirId]?.[Number(esik) as DostEsik];
    // Pıtırcık adı özel addır: iki dilde aynı.
    return p && s ? s.map((metin, i) => ({ ikon: p.ikon, ad: p.ad, adEn: p.ad, metin, metinEn: en?.[i] ?? metin })) : [];
  }
  const s = SAHNELER[id as SahneId];
  return s ? s.map((r) => ({ ikon: KONUSANLAR[r.kim].ikon, ad: KONUSANLAR[r.kim].ad, adEn: KONUSANLAR[r.kim].adEn, metin: r.metin, metinEn: r.metinEn })) : [];
}
