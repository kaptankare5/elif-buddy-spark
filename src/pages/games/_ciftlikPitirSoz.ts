// 💬 Pıtırcık'ın kısa sözü (saf; React ve three yok).
//
// Kullanıcı (veli, 20 Kas 2026): Pıtırcık'la "Konuş" deyince Pıtırcık bir şey SÖYLESİN; söz konuşma bandına
// girsin. Günün İLK konuşmasında Pıtırcık bantta kendi adıyla tek cümle söyler; ✓ ile pencere ve soru açılır.
// Aynı gün yeniden konuşunca söz yok (küçük çocuğa her konuşmada fazladan dokunuş yüklenmesin).
// Söz gün ve dostluğa göre döner; hiçbir şeyi kilitlemez, ödül vermez. İngilizce sözlerin her kelimesi
// `kelimeBul` ile bulunur (bekçi `ciftlikDilA2.test.ts`), kayıtları `ses:uret` ile üretilir.
import type { PitirId } from "./_ciftlikHarita";

export interface PitirSoz { tr: string; en: string }

/** Misafir (henüz dost değil): çekingen, kendini tanıtır. Dost: yeteneğinden ve çiftlikten söz eder. */
export const PITIR_SOZLERI: Record<PitirId, { misafir: PitirSoz[]; dost: PitirSoz[] }> = {
  damla: {
    misafir: [
      { tr: "Şıp! Merhaba. Ben Damla. Bu tarla susamış mı?", en: "Drip! Hello. I am Damla. Is this field thirsty?" },
      { tr: "Doğru kelimeyi bil, seninle dost olalım.", en: "Know the right word, and we can be friends." },
    ],
    dost: [
      { tr: "Bu sabah ekinleri suladım. Şıp şıp!", en: "This morning I watered the crops. Drip drip!" },
      { tr: "Yağmurlu günleri çok severim.", en: "I love rainy days." },
      { tr: "Çilek var mı? Kırmızı ve sulu olsun!", en: "Do you have a strawberry? A red and juicy one!" },
    ],
  },
  filiz: {
    misafir: [
      { tr: "Merhaba! Ben Filiz. Tohumlarını görebilir miyim?", en: "Hello! I am Filiz. Can I see your seeds?" },
      { tr: "Toprak sıcacık. Burada büyümek güzel.", en: "The soil is warm. It is nice to grow here." },
    ],
    dost: [
      { tr: "Tohumların kulağına fısıldadım. Yakında uyanırlar!", en: "I whispered to the seeds. They will wake up soon!" },
      { tr: "Havuç çıtır çıtır. En sevdiğim!", en: "Carrots are crunchy. My favorite!" },
      { tr: "Bugün ne ekelim?", en: "What will we plant today?" },
    ],
  },
  pofu: {
    misafir: [
      { tr: "Pofff! Ben Pofu. Hayvanların var mı?", en: "Pofff! I am Pofu. Do you have animals?" },
      { tr: "Ben bir bulut kadar yumuşağım.", en: "I am soft like a cloud." },
    ],
    dost: [
      { tr: "Hayvanlarına bugün ben baktım.", en: "I helped your animals today." },
      { tr: "Hayvanlar bugün çok mutlu. Ben de!", en: "The animals are very happy today. Me too!" },
      { tr: "Pofff! Seni görünce zıplıyorum.", en: "Pofff! I jump when I see you." },
    ],
  },
  piril: {
    misafir: [
      { tr: "Işıl ışıl! Ben Pırıl. Parlak şeyleri severim.", en: "Sparkle! I am Pırıl. I love shiny things." },
      { tr: "Senin tarlanda bir parıltı gördüm.", en: "I saw a sparkle in your field." },
    ],
    dost: [
      { tr: "Bugün bir ekini parıl parıl yaptım!", en: "Today I made a crop sparkly!" },
      { tr: "Domates kırmızı ve parlak. Çok güzel!", en: "Tomatoes are red and shiny. So nice!" },
      { tr: "Bir kelime öğrenince gözlerin parlıyor.", en: "Your eyes shine when you learn a word." },
    ],
  },
  kipir: {
    misafir: [
      { tr: "Şlap! Ben Kıpır. Su seviyor musun?", en: "Splash! I am Kıpır. Do you like water?" },
      { tr: "Gölette balıklar fısıldaşıyor.", en: "The fish in the pond whisper." },
    ],
    dost: [
      { tr: "Balıklara seni anlattım. Çabuk gelecekler!", en: "I told the fish about you. They will come fast!" },
      { tr: "Bugün balığa çıkalım!", en: "Let's go fishing today!" },
      { tr: "Ekmek kırıntısı var mı? Şlap!", en: "Do you have a crumb of bread? Splash!" },
    ],
  },
  vizviz: {
    misafir: [
      { tr: "Vızzz! Ben Vızvız. Burada çiçek var mı?", en: "Bzzz! I am Vızvız. Are there flowers here?" },
      { tr: "Bal çok tatlı. Sen de sever misin?", en: "Honey is very sweet. Do you like it too?" },
    ],
    dost: [
      { tr: "Arılarla birlikte çalıştık. Kovan dolu!", en: "I worked with the bees. The beehive is full!" },
      { tr: "Üzüm tatlı ve sulu. Vızzz!", en: "Grapes are sweet and juicy. Bzzz!" },
      { tr: "Çiçekler bugün çok güzel kokuyor.", en: "The flowers smell so nice today." },
    ],
  },
  kartopu: {
    misafir: [
      { tr: "Brr! Ben Kartopu. Beni sen yaptın!", en: "Brr! I am Kartopu. You made me!" },
      { tr: "Kar yağınca çok sevinirim.", en: "I am happy when it snows." },
    ],
    dost: [
      { tr: "Sana tohum getirdim. Kar gibi beyaz değil ama!", en: "I brought you seeds. They are not white like snow!" },
      { tr: "Havuç burnum var. Sende de var mı?", en: "I have a carrot nose. Do you have one too?" },
      { tr: "Kışın birlikte kardan adam yapalım!", en: "Let's make a snowman together in winter!" },
    ],
  },
  aycik: {
    misafir: [
      { tr: "Şşş… Ben Ayçık. Geceleri uyanırım.", en: "Shh… I am Ayçık. I wake up at night." },
      { tr: "Yıldızları sayıyorum. Bir, iki, üç…", en: "I count the stars. One, two, three…" },
    ],
    dost: [
      { tr: "Geceleri ekinlerine göz kulak olurum.", en: "At night I watch your crops." },
      { tr: "Bu gece gökyüzü çok parlak.", en: "Tonight the sky is very bright." },
      { tr: "Uyumadan önce bana iyi geceler de!", en: "Say good night to me before you sleep!" },
    ],
  },
};

/** Günün sözü: dost değilse misafir sözleri, dostsa dost sözleri; gün ve kalple döner (aynı gün aynı söz). */
export function pitirSozu(id: PitirId, dost: boolean, gun: number, kalp: number): PitirSoz {
  const liste = PITIR_SOZLERI[id][dost ? "dost" : "misafir"];
  return liste[((gun + kalp) % liste.length + liste.length) % liste.length];
}
