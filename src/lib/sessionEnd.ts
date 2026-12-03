// Yüksek notada bitiş — Zeigarnik etkisi: seansı çocuk daha isterken, bir
// başarı anında ve yarını işaret ederek bitir. Yarım kalan iş beyni hafifçe
// meşgul eder → yarın geri dönme isteği artar. Bahçeye (koleksiyon kancası)
// bağlanır: "gel, bahçeni büyüt". Çocuk dostu, pozitif kapanış — suçluluk yok.
const TEASES = [
  "Bahçende yeni çiçekler seni bekliyor 🌸",
  "Yarın gel, bahçeni daha da büyüt! 🌳",
  "Harika iş! Bahçen seninle gurur duyuyor 🌻",
  "Bir sonraki çiçek çok yakın — yarın devam? 🌼",
  "Her gün biraz çalış, bahçen çiçek açsın 🌷",
];

/** Aynı cümlelerin İngilizcesi, aynı sırayla (İngilizce kipte oyun ekranı İngilizcedir). */
const TEASES_EN = [
  "New flowers are waiting in your garden 🌸",
  "Come back tomorrow and grow your garden! 🌳",
  "Great job! Your garden is proud of you 🌻",
  "The next flower is so close — continue tomorrow? 🌼",
  "Practice a little every day and your garden will bloom 🌷",
];

export function gardenTease(dil: "tr" | "en" = "tr"): string {
  const i = Math.floor(Math.random() * TEASES.length);
  return dil === "en" ? TEASES_EN[i] : TEASES[i];
}
