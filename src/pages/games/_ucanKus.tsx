// UÇAN KUŞ'UN KUŞU — çizilmiş civciv, emoji DEĞİL.
//
// ⚠️ NEDEN ÇİZİM: 🐤 emojisinin AYAKLARI var ve kullanıcı istemedi ("kuş
// oyununda kuşun ayakları olmasın"). Uçan kuşun sarkan bacakları onu
// "uçuyor" değil "yürürken havaya kalkmış" gösteriyor; ayakları silmenin
// emojide yolu yok. İki kazanç daha:
//  · Emoji her cihazda BAŞKA çiziliyor (Noto, Samsung, Apple) — çizim her
//    telefonda aynı kuş.
//  · Noto'nun 🐤'sü SOLA bakıyordu, oyun onu `scaleX(-1)` ile çeviriyordu
//    (ve "+1" izi o aynalı katmanda ters yazılmıştı). Çizim doğrudan SAĞA,
//    uçuş yönüne bakar; ayna gerekmez.
// ⚠️ KANAT ÇIRPIŞLA İNER (`cirpis`): çağıran her çırpışta `key` değiştirip
// bileşeni yeniden kurduğu için kanadın CSS animasyonu da baştan başlar
// (aynı sınıfı yeniden vermek animasyonu tetiklemez). Animasyonun kendisi
// oyunun stil bloğunda (`kus-kanat`).
import { useId } from "react";

export function UcanKus({ boy = "1.4em", cirpis = false, className }: {
  /** Genişlik = yükseklik; varsayılan em, çağıranın puntosuyla büyür.
   *  1.4: gövde çizim kutusunun ~%72'si, emoji ~%90'ı — 1.15 em'de kuş
   *  eski 🐤'den gözle görülür küçük kalıyordu. */
  boy?: string;
  /** Kanat çırpış animasyonu (yalnız oyunda). */
  cirpis?: boolean;
  className?: string;
}) {
  // ⚠️ Gradyan kimliği TEKİL olmalı: oyun ve "Hazır?" katmanı aynı anda iki
  // kuş çizebiliyor; aynı kimlik gizli bir SVG'de tanımlıysa Chrome ötekini
  // boyamıyor. `useId`'nin ":" karakterleri `url(#…)` içinde sorun çıkarır.
  const id = useId().replace(/:/g, "");
  const govde = `kg${id}`;
  const kanat = `kk${id}`;
  // Siluet kuralı (ilk çizim "balığa benziyor" dendi): tek yatay oval +
  // üçgen kuyruk + gövdeye yapışık yassı kanat = balık. Kuşu kuş yapan:
  // gövdeden AYRI yuvarlak BAŞ, sivri GAGA, YUKARI kalkık tüylü KANAT ve
  // ayrı tüylerden YELPAZE kuyruk.
  const kontur = "#b7791f";
  return (
    <svg viewBox="0 0 100 100" width={boy} height={boy} className={className} aria-hidden>
      <defs>
        {/* ⚠️ Kullanıcı birimiyle: baş ve gövde AYNI gradyanı paylaşır, iki
            şekil arasında gölge dikişi görünmez. */}
        <radialGradient id={govde} gradientUnits="userSpaceOnUse" cx="60" cy="36" r="52">
          <stop offset="0" stopColor="#fff6c4" />
          <stop offset="0.4" stopColor="#fde047" />
          <stop offset="1" stopColor="#f2a900" />
        </radialGradient>
        <linearGradient id={kanat} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fcd34d" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
      </defs>

      {/* Kuyruk: üç AYRI tüy yelpazesi (tek üçgen yüzgeç gibi duruyordu) */}
      <g fill="#f59e0b" stroke={kontur} strokeWidth="2.2" strokeLinejoin="round">
        <path d="M30 54 C22 46 13 41 5 41 C9 48 18 54 29 58 Z" />
        <path d="M29 57 C20 55 11 56 4 60 C11 64 20 63 29 61 Z" />
        <path d="M29 60 C22 63 15 68 10 74 C18 74 25 69 31 63 Z" />
      </g>

      {/* Gövde + baş: önce ikisinin KONTURU, sonra dolguları üstüne — iki
          şekil tek siluet olur, aralarında çizgi kalmaz. */}
      <g fill={kontur} stroke={kontur} strokeWidth="5">
        <ellipse cx="46" cy="60" rx="26" ry="21" />
        <circle cx="67" cy="40" r="18" />
      </g>
      <g fill={`url(#${govde})`}>
        <ellipse cx="46" cy="60" rx="26" ry="21" />
        <circle cx="67" cy="40" r="18" />
      </g>
      {/* Karın */}
      <ellipse cx="52" cy="69" rx="16" ry="9" fill="#fff7c2" opacity="0.85" />

      {/* Tepe tüyleri */}
      <path d="M62 24 C58 13 64 10 66 18 C67 9 75 11 70 23 Z" fill="#f59e0b" stroke={kontur} strokeWidth="2" strokeLinejoin="round" />

      {/* Gaga: sivri, iki parça */}
      <path d="M82 36 L98 41 L83 43 Z" fill="#fb923c" stroke="#c2410c" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M83 43 L94 44 L82 48 Z" fill="#f97316" stroke="#c2410c" strokeWidth="1.8" strokeLinejoin="round" />

      {/* Göz + parıltı + yanak */}
      <circle cx="73" cy="36" r="5.5" fill="#1f2937" />
      <circle cx="75" cy="34" r="1.9" fill="#ffffff" />
      <ellipse cx="75" cy="47" rx="5" ry="3" fill="#fb7185" opacity="0.55" />

      {/* Kanat — YUKARI kalkık (kuyruktan ayrı dursun), arka kenarı üç tüy
          ucu; omuzdan döner */}
      <g
        className={cirpis ? "kus-kanat" : undefined}
        style={{ transformBox: "fill-box", transformOrigin: "94% 92%" }}
      >
        <path
          d="M54 55 C52 40 43 24 27 15 C27 21 29 24 32 27 C27 27 24 29 22 31 C27 33 31 34 34 35 C30 37 27 40 25 43 C32 43 38 45 42 48 C46 51 50 54 54 55 Z"
          fill={`url(#${kanat})`}
          stroke={kontur}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path d="M50 50 C46 40 40 32 32 26 M48 52 C43 45 38 41 30 38" fill="none" stroke={kontur} strokeWidth="1.4" strokeLinecap="round" opacity="0.5" />
      </g>
    </svg>
  );
}
