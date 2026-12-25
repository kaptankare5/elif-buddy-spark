import { currentGameTitle } from "./gameCopy";
import { useEffect, useRef, useState, useCallback } from "react";
import { useOyunOturumu } from "@/lib/oyunOturumu";
import { ipucu } from "@/lib/klavye";
import { rampa, zorlukAyari, carpmaHakki } from "@/lib/zorluk";
import { getAge } from "@/lib/age";
import { sfx, titre } from "@/lib/juice";
import { PageHeader } from "@/components/PageHeader";
import { useTamEkranYasami } from "@/hooks/useTamEkranYasami";
import { playItem, playFeedback } from "@/lib/audio";
import { gamePool, shuffle, pickWrongs, oyunYazisi } from "./_shared";
import { useAskLayer } from "./_askUI";
import { useRemedyOnGameOver } from "@/lib/remedial";
import { recordLetterMastery } from "@/data/srs";
import { enqueueRetryItem, getGameItemLevel, pickNextGameItem, recordGameAnswer, showHintFor } from "@/lib/gameProgress";
import { useSarsinti } from "@/lib/gameFeel";
import { useGameMode } from "@/lib/gameMode";
import type { ContentItem } from "@/data/types";
import { cn } from "@/lib/utils";
import { Volume2, Eye, Heart } from "lucide-react";
import { useOyunSonu } from "@/lib/oyunSonucu";
import { OyunSonuKarti } from "@/components/OyunSonuKarti";
import { UcanKus } from "./_ucanKus";
import { tepkiPayi, yargiSorusu, yargilanir } from "./_ucusAdalet";

// Oyun alanı normalize edilmiş 0..100 koordinat sisteminde tutulur,
// ekrana % cinsinden basılır → her cihazda akıcı kalır.
const W = 100;
const H = 100;
const GRAVITY = 0.13;
const FLAP = -2.6;
// Yere değince kuş bu hızla geri sıçrar ve bu kadar adım boyunca yeniden can vermez: hiç çırpmayan küçük çocuk
// art arda sekerken üç kalbi birkaç saniyede bitirmesin, çırpmayı denemeye vakti olsun.
const YER_SICRAMA = FLAP * 1.7;
const YER_KORUMA_SN = 2.5;
/** Tavana değen kuş bu AŞAĞI hızla yumuşakça geri seker (ceza yok); tavanda asılı kalmaz. */
export const TAVAN_SEKME = -FLAP / 3;
/** Fizik adımının tavan kısmı: aday konum/hız → tavana değdiyse y=0 ve aşağı sekme hızı. */
// eslint-disable-next-line react-refresh/only-export-components
export function tavanAdimi(y: number, vel: number): { y: number; vel: number } {
  return y < 0 ? { y: 0, vel: TAVAN_SEKME } : { y, vel };
}
const BIRD_X = 18;
// ⚠️ TABAN hız — gerçek hız buna RAMPA çarpanı uygulanır. Eskiden sabitti:
// harf 11.5 birim/sn ile geçiyor, dalga 4.3 saniyede bir geliyordu ve
// hiçbiri skora bağlı değildi — oyunun 1. dakikası 20. dakikasıyla aynıydı.
const LETTER_SPEED = 0.38;     // daha yavaş
const SPAWN_EVERY = 130;       // tick (daha seyrek dalga, üst üste binmesin)
const TICK_MS = 33;
const HIT_R = 7;               // görsel yarıçap
/** Yazılı modda kutu bu oranda GENİŞ olur; çarpışma da yatayda o kadar esner. */
const HIT_X_ESNEK = 2.1;
const HIT_THRESH = 11;         // çarpışma için cömert eşik
const MAX_LETTERS = 6;         // ekranda aynı anda en fazla
const MIN_DY = 22;             // harfler arası minimum dikey mesafe (aynı x'te)
const NEAR_DX = 18;            // yatayca "yakın" sayma eşiği
// quiz kaldırıldı

interface Letter {
  uid: number;
  x: number;
  y: number;
  item: ContentItem;
  isTarget: boolean;
  hit?: boolean;
  missed?: boolean;
  /** Bu kartın yargılanabildiği soru numarası (bkz. `_ucusAdalet.ts`). */
  yargiSoru?: number;
}

// Quiz kaldırıldı

let UID = 1;

const FlappyGame = () => {
  // Tam ekran düğmesi başlıkta (kullanıcı, 21 Aralık 2026: her oyunda isteyen tam ekran oynasın). Çıkınca kapanır.
  useTamEkranYasami();
  const oturum = useOyunOturumu();
  // ⚠️ Burada harfin kendisi ÇARPIŞMA ALANI. Yazılı modda kutu genişlemek
  // zorunda (bir ada 14% yetmiyor); o yüzden çarpışma testi yatayda
  // ESNETİLİR (`HIT_X_ESNEK`) — kutu ne kadar genişse çarpışma da o kadar
  // geniş. Yoksa çocuk yazının ortasına nişan almak zorunda kalır ve
  // kenarından geçtiğinde "vurmadım" der.
  // (Kullanıcı şartı: "uçtuğu şeyler yazı olur, harflerden kaçmaz.")
  const ask = useAskLayer({ flashBoy: "min(4.2rem, 17vw)", sesliDestek: false });
  const [mode] = useGameMode();
  const isSuper = mode === "super";
  const [birdY, setBirdY] = useState(40);
  const [vel, setVel] = useState(0);
  const [letters, setLetters] = useState<Letter[]>([]);
  const [target, setTarget] = useState<ContentItem | null>(null);
  const [score, setScore] = useState(0);
  const [eaten, setEaten] = useState(0);
  // Rampa SKORA değil DOĞRU sayısına bağlı (skor seri/bonusla şişebiliyor).
  const [dogru, setDogru] = useState(0);
  const zorluk = useRef(zorlukAyari());
  // ⚠️ CAN KURALI (kullanıcı kararı, `oyun-ortak.md`): can yalnız ÇARPMAYLA (yere değme) gider ve sayısı yaşa göredir
  // (`carpmaHakki`); yanlış kart ve kaçan hedef can götürmez. Eskiden tersiydi: yere değince kalpler doluyken oyun
  // bitiyor, yanlış kart can götürüyordu.
  const [lives, setLives] = useState(() => carpmaHakki(getAge(), zorluk.current.can));
  const canRef = useRef(lives); canRef.current = lives;
  const yerKoruma = useRef(0);
  const [gameOver, setGameOver] = useState(false);
  // ⚠️ SARSINTI OYUN ALANINA, SAYFAYA DEĞİL: skor ve kalp göstergesi
  // okunur kalsın (bkz. gameFeel.ts). Çarpma ve yanlış harf tetikler.
  const { sinif: sarsSinif, sars } = useSarsinti();
  // Kanat çırpışında kuş bir an SIKIŞIR (ezilme-uzama): hareketin
  // başlangıcı görünür olsun — Flappy'de dönüş açısı zaten var ama
  // çırpışın kendisi hiç geri bildirim vermiyordu.
  const [carp, setCarp] = useState(0);
  /**
   * ⚠️ PUAN KAZANMAK GÖRÜNMÜYORDU: skor yukarıdaki sayaçta sessizce
   * artıyordu, oysa çocuğun gözü KUŞTA. Vlambeer'in listesindeki
   * "kalıcılık" maddesi — olayın izi olayın olduğu YERDE kalmalı.
   * Kuşun yanında bir "+1" yükselip söner.
   */
  const [puanPop, setPuanPop] = useState(0);
  const rapor = useOyunSonu("flappy", gameOver, score, { birim: "puan", cikistaYaz: true });
  // Oyun bitince (öldü) bekleyen telafi açılır — oyunun ortasında asla.
  useRemedyOnGameOver(gameOver);
  const [paused, setPaused] = useState(true);

  const tickRef = useRef(0);
  const dogruRef = useRef(0); dogruRef.current = dogru;
  const velRef = useRef(0); velRef.current = vel;
  const yRef = useRef(40); yRef.current = birdY;
  const targetRef = useRef<ContentItem | null>(null); targetRef.current = target;
  const askRef = useRef(ask); askRef.current = ask;
  // Arka arkaya yutulan doğru harfler — ses tizleşir.
  const yutmaSeri = useRef(0);

  const pausedRef = useRef(true); pausedRef.current = paused;

  // Her yeni soru bir numara alır; kartlar hangi soru için yargılanabilir
  // olduklarını bu numarayla taşır (`_ucusAdalet.ts`).
  const soruNoRef = useRef(0);

  const pickTarget = useCallback((silent = false) => {
    const pool = gamePool();
    const item = pickNextGameItem(pool) || pool[0];
    // Numara ile hedef AYNI ANDA değişir: hedef ref'i yalnız render'da
    // güncellenseydi arada bir adım eski hedefle yeni numara görülürdü.
    soruNoRef.current += 1;
    targetRef.current = item;
    setTarget(item);
    if (!silent && !pausedRef.current) void askRef.current.sor(item);
  }, []);

  // İlk hedef — sessiz seç, oyun başlayınca seslendir
  useEffect(() => { pickTarget(true); }, [pickTarget]);

  const flap = useCallback(() => {
    if (gameOver) return;
    if (paused) {
      setPaused(false);
      // ilk uçuşta hedefi seslendir
      if (target) void askRef.current.sor(target);
    }
    sfx("zipla");
    setVel(FLAP);
    setCarp((n) => n + 1);   // çırpış ezilmesi (aşağıdaki animasyon anahtarı)
  }, [gameOver, paused, target]);

  // Klavye / boşluk
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Basılı tutulan tuşun tekrarı çırpma sayılmaz: yoksa kuş tavana yapışık tutulabilir.
      if (e.repeat) return;
      // PC: Space / ↑ / W — üçü de zıplatır (WASD ile ok tuşları aynı işi görsün).
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") { e.preventDefault(); flap(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flap]);

  // Quiz kaldırıldı — artık sadece harf yutma var

  // Ana döngü — requestAnimationFrame + delta-bazlı (mobilde daha akıcı)
  useEffect(() => {
    if (gameOver || paused) return;
    let rafId = 0;
    let last = performance.now();
    let acc = 0;
    const HIT_SQ = HIT_THRESH * HIT_THRESH;
    const TARGET_SQ = (HIT_THRESH + 2) * (HIT_THRESH + 2);
    const NEAR_PLUS_SQ = (HIT_THRESH + 4) * (HIT_THRESH + 4);

    const step = () => {
      tickRef.current += 1;
      const hizCarpani = rampa(dogruRef.current);

      // Bird fizik
      const nv = velRef.current + GRAVITY;
      const ny = yRef.current + nv;
      if (ny > H - 4) {
        const korumada = tickRef.current < yerKoruma.current;
        if (!korumada) {
          sfx("carp"); titre("sert"); sars(); playFeedback(false);
          const kalan = canRef.current - 1;
          canRef.current = kalan;
          setLives(kalan);
          if (kalan <= 0) { setGameOver(true); return true; }
          yerKoruma.current = tickRef.current + Math.round((YER_KORUMA_SN * 1000) / TICK_MS);
        }
        // Geri sıçra (ışınlanma yok: kuş değdiği yerden yukarı fırlar).
        yRef.current = H - 4; velRef.current = YER_SICRAMA;
        setBirdY(H - 4); setVel(YER_SICRAMA);
        return false;
      }
      const t = tavanAdimi(ny, nv);
      yRef.current = t.y; velRef.current = t.vel;
      setBirdY(t.y); setVel(t.vel);

      // Spawn
      // Dalga aralığı da hızla birlikte kısalır; yoksa harfler hızlanıp
      // ekran boşalıyor ve oyun "daha zor" değil "daha tenha" oluyor.
      const dalgaAralik = Math.max(70, Math.round(SPAWN_EVERY / hizCarpani));
      if (tickRef.current % dalgaAralik === 0 && targetRef.current) {
        setLetters((prev) => {
          if (prev.length >= MAX_LETTERS) return prev;
          const nearXs = prev.filter((p) => p.x > 100 - NEAR_DX * 2).map((p) => p.y);
          const allSlots = [15, 35, 55, 75];
          const freeSlots = shuffle(allSlots).filter(
            (s) => nearXs.every((ny2) => Math.abs(ny2 - s) >= MIN_DY),
          );
          if (freeSlots.length === 0) return prev;
          const desired = Math.random() < 0.5 ? 1 : 2;
          const count = Math.min(desired, freeSlots.length, MAX_LETTERS - prev.length);
          const chosenSlots: number[] = [];
          for (const s of freeSlots) {
            if (chosenSlots.every((c) => Math.abs(c - s) >= MIN_DY)) chosenSlots.push(s);
            if (chosenSlots.length === count) break;
          }
          if (chosenSlots.length === 0) return prev;
          const pool = gamePool();
          const a = askRef.current;
          // ⚠️ Yazılı modda çeldirici ADA göre seçilir (yoksa çocuk kelimeyi
          // okumadan seçer) VE aynı adı taşıyan öğe ELENİR: ثَ ile سَ ikisi de
          // "se" okunur; ikisi birden uçarsa sorunun iki doğru cevabı olur.
          const wrongs = a.ayriAdlar(
            a.celdiriciler(pool, targetRef.current, chosenSlots.length - 1),
            chosenSlots.length - 1,
          );
          const items = shuffle([targetRef.current!, ...wrongs]).slice(0, chosenSlots.length);
          if (chosenSlots.length === 1 && Math.random() < 0.5 && wrongs.length === 0) {
            const w = a.ayriAdlar(a.celdiriciler(pool, targetRef.current, 1), 1);
            if (w.length) items[0] = w[0];
          }
          return [
            ...prev,
            ...items.map((it, i) => ({
              uid: UID++,
              x: 110 + i * 28,
              y: chosenSlots[i],
              item: it,
              isTarget: it.id === targetRef.current!.id,
            })),
          ];
        });
      }

      // Hareket + çarpışma (squared distance)
      setLetters((prev) => {
        const curTargetId = targetRef.current?.id;
        const soru = soruNoRef.current;
        const pay = tepkiPayi(LETTER_SPEED * hizCarpani, TICK_MS);
        const moved: Letter[] = [];
        let missedTarget: Letter | null = null;
        for (const l of prev) {
          if (l.hit) continue;
          // "missed" işaretli harfler ekranda dururlar (sol kenarda gözüksünler)
          if (l.missed) { moved.push(l); continue; }
          const nx = l.x - LETTER_SPEED * hizCarpani;
          const yargiSoru = yargiSorusu(nx, BIRD_X, pay, soru, l.yargiSoru);
          if (nx < -8) {
            // ⚠️ YALNIZ YARGILANABİLEN hedef "kaçırıldı" sayılır: soru
            // sorulduğunda kuşun çoktan geçtiği (ya da dibindeki) kart
            // duvara değince can gitmiyordu değil — GİDİYORDU (kullanıcı
            // bildirdi). Böyle kart sessizce çıkar; dalgalar hedefi yine taşır.
            if (l.item.id === curTargetId && yargilanir({ yargiSoru }, soru)) {
              // Hedef karti kaçırdı — sol kenarda kırmızı parlasın, sonra kaybolsun
              missedTarget = { ...l, x: 4, missed: true };
              moved.push(missedTarget);
            }
            continue;
          }
          // Hedef halkası kuşun ARKASINDAKİ karta yanmaz — oraya dönülemez.
          moved.push({ ...l, x: nx, yargiSoru, isTarget: l.item.id === curTargetId && nx > BIRD_X - HIT_THRESH });
        }

        let collidedTarget: Letter | null = null;
        let collidedWrong: Letter | null = null;
        let bestTargetD = Infinity;
        let bestWrongD = Infinity;
        const by = yRef.current;
        for (const l of moved) {
          if (l.missed) continue;
          // Yazılı modda kutu yatayda HIT_X_ESNEK kat geniş: dx'i o oranda
          // küçülterek çarpışma elipsini kutuyla aynı yapıyoruz.
          // Kutu ŞIK BAŞINA ölçülür (bkz. `ask.yaziliMi`): önceki sorunun
          // kartları ekrandayken soru değişebiliyor.
          const dx = (l.x - BIRD_X) / (askRef.current.yaziliMi(l.item) ? HIT_X_ESNEK : 1);
          const dy = l.y - by;
          const d2 = dx * dx + dy * dy;
          if (l.isTarget) {
            // Hedefi yemek her zaman DOĞRU sayılır (yargılanamasa bile — cömert taraf).
            if (d2 < TARGET_SQ && d2 < bestTargetD) { bestTargetD = d2; collidedTarget = l; }
          } else if (yargilanir(l, soru)) {
            // ⚠️ Soru değiştiğinde kuş zaten yöneldiği karta (belki eski
            // sorunun hedefine) çarpacaksa bu YANLIŞ sayılmaz.
            if (d2 < HIT_SQ && d2 < bestWrongD) { bestWrongD = d2; collidedWrong = l; }
          }
        }
        if (collidedTarget) collidedWrong = null;
        if (!collidedTarget && collidedWrong) {
          const nearTarget = moved.find(
            (l) => l.isTarget && !l.missed && Math.abs(l.x - BIRD_X) < 14,
          );
          if (nearTarget) collidedWrong = null;
        }

        let next = moved.filter((l) => l !== collidedTarget && l !== collidedWrong);

        if (collidedTarget) {
          recordLetterMastery(collidedTarget.item.id, true);
          recordGameAnswer(collidedTarget.item, true);
          setDogru((d) => d + 1);
          sfx("topla", { seri: yutmaSeri.current++ });
          playFeedback(true);
          setScore((s) => s + 1);
          setPuanPop((n) => n + 1);
          next = next.filter((l) => {
            if (l.missed) return true;
            const dx = l.x - BIRD_X, dy = l.y - by;
            return dx * dx + dy * dy > NEAR_PLUS_SQ;
          });
          setEaten((e) => e + 1);
          // ⚠️ Kayıt bitmeden yeni hedef seçilmemeli (yazılı modda).
          const cevapJetonu = oturum.jeton();
          void askRef.current.cevapSesi(collidedTarget.item, true)
            .then(() => oturum.zamanla(pickTarget, 250, cevapJetonu));
          return next;
        }
        if (collidedWrong) {
          recordLetterMastery(targetRef.current!.id, false);
          recordGameAnswer(targetRef.current!, false, { chosenId: collidedWrong.item.id });
          if (isSuper) enqueueRetryItem(targetRef.current!);
          yutmaSeri.current = 0;
          titre("hata");
          playFeedback(false);
          // Yanlış harfi sol kenarda kısa süre parlat ki oyuncu görsün
          const flashed: Letter = { ...collidedWrong, x: 10, missed: true };
          next = [...next, flashed];
          const flashedUid = flashed.uid;
          oturum.zamanla(() => {
            setLetters((cur) => cur.filter((l) => l.uid !== flashedUid));
          }, 900);
          // Yanlış kart CAN GÖTÜRMEZ (bilgi hatası cezalandırılmaz); kart kırmızı yanar, yanlış sesi çalar.
          if (isSuper) oturum.zamanla(pickTarget, 300);
        }
        if (missedTarget) {
          recordLetterMastery(targetRef.current!.id, false);
          recordGameAnswer(targetRef.current!, false);
          if (isSuper) enqueueRetryItem(targetRef.current!);
          playFeedback(false);
          const missedUid = missedTarget.uid;
          oturum.zamanla(() => {
            setLetters((cur) => cur.filter((l) => l.uid !== missedUid));
          }, 1000);
          // Kaçan hedef de can götürmez; yeni hedef seçilir.
          oturum.zamanla(pickTarget, 300);
        }
        return next;
      });
      return false;
    };

    const loop = (now: number) => {
      const dt = now - last;
      last = now;
      acc += dt;
      // Sabit adımlı simülasyon — düşük FPS'te bile tutarlı
      let guard = 0;
      while (acc >= TICK_MS && guard < 5) {
        const stop = step();
        acc -= TICK_MS;
        guard++;
        if (stop) return;
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [gameOver, paused, pickTarget, sars]);

  const reset = () => {
    oturum.yeniOturum();
    zorluk.current = zorlukAyari();
    setBirdY(40); setVel(0); setLetters([]); setScore(0); setDogru(0); setLives(carpmaHakki(getAge(), zorluk.current.can));
    setEaten(0); setGameOver(false); setPaused(true);
    UID = 1; tickRef.current = 0; yerKoruma.current = 0;
    oturum.zamanla(pickTarget, 0);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-info/15 to-background">
      <main className="container mx-auto max-w-xl px-4 pb-16">
        <PageHeader title={`🐤 ${currentGameTitle("flappy", "Uçan Kuş")}`} backTo="/oyunlar" centered onReset={reset} tamEkran />

        <div className="mb-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-card p-2 shadow-soft border-2 border-success/30">
            <div className="text-[10px] font-bold text-muted-foreground">{oyunYazisi("Puan", "Score")}</div>
            <div className="text-xl font-extrabold text-success">{score}</div>
          </div>
          <div className="rounded-xl bg-card p-2 shadow-soft border-2 border-destructive/30 flex flex-col items-center">
            <div className="text-[10px] font-bold text-muted-foreground">{oyunYazisi("Can", "Lives")}</div>
            <div className="flex gap-0.5 mt-0.5">
              {Array.from({ length: carpmaHakki(getAge(), zorluk.current.can) }).map((_, i) => (
                <Heart key={i} data-kalp={i < lives ? "dolu" : "bos"} className={cn("h-4 w-4", i < lives ? "fill-destructive text-destructive" : "text-muted")} />
              ))}
            </div>
          </div>
          {/* Yöntem HEDEFE göre (`soruModu`): ilk hedef sessiz seçiliyor, oyun
              başlayana kadar katman hangi kartın sorulacağını bilmiyor. */}
          <button
            onClick={() => ask.tekrar(target)}
            disabled={!target || ask.soruModu(target) === "ustte"}
            className="rounded-xl bg-primary text-primary-foreground p-2 shadow-soft border-2 border-primary font-bold flex items-center justify-center gap-1 disabled:opacity-40"
          >
            {ask.soruModu(target) === "flash" ? <><Eye className="h-4 w-4" /> {oyunYazisi("Göster", "Look")}</> : <><Volume2 className="h-4 w-4" /> {oyunYazisi("Dinle", "Listen")}</>}
          </button>
        </div>

        <div className="rounded-2xl p-3 mb-3 border-2 bg-warning/15 border-warning/50 text-center min-h-[64px]">
          <p className="text-xs font-bold text-muted-foreground">
            {ask.yaziliSoru(target) ? oyunYazisi("🎯 Gördüğün harfin ADINA uç!", "🎯 Fly to the card with this NAME!") : oyunYazisi("🎯 Sesi dinle ve doğru harfe uç!", "🎯 Listen and fly to the right card!")}
          </p>
          {/* ⚠️ SORU SESTİR — YAZIYLA İPUCU VERİLMEZ. Burada bir dönem
              `subLabel` yazıyordu; yeni müfredatta o alan ÇEVİRİ ("Kırmızı")
              ya da örnek kelime ("Apple 🍎") taşıyor, yani okuyabilen çocuğa
              cevabı doğrudan söylüyor ve ölçüm çöküyor. Tabela modunda glif
              zaten asılı; öteki modlarda burası boş kalır. */}
          {ask.tabela(target, { className: "mb-0 mt-1", boy: "text-5xl" })}
        </div>

        <div
          onPointerDown={(e) => { e.preventDefault(); flap(); }}
          className={cn(
            "relative w-full overflow-hidden rounded-3xl shadow-elegant border-[6px] border-sky-300/70 select-none touch-none",
            sarsSinif,
          )}
          style={{
            aspectRatio: "5 / 6", maxHeight: "60vh", margin: "0 auto", contain: "layout paint size",
            // Gerçek bir gökyüzü: üstte doygun mavi, ufka doğru açılır.
            background: "linear-gradient(180deg, hsl(203 92% 72%) 0%, hsl(199 95% 84%) 45%, hsl(48 96% 88%) 78%, hsl(96 55% 72%) 100%)",
          }}
        >
          {/* ⚠️ DEKOR TAMAMEN CSS — ek dosya/doku yok, oyun döngüsüne
              dokunmaz (hepsi `pointer-events-none` ve sabit katman).
              Kullanıcı "çok sade" dedi: gökyüzü, güneş, kayan bulutlar,
              tepeler ve akan çim şeridi eklendi. */}
          <div className="pointer-events-none absolute inset-0">
            {/* güneş + halesi */}
            <div className="absolute right-[12%] top-[8%] h-14 w-14 rounded-full bg-yellow-300 shadow-[0_0_40px_18px_rgba(253,224,71,0.55)]" />
            {/* kayan bulutlar (üç katman, farklı hız = derinlik) */}
            {[
              { t: "14%", s: 1.0, d: "26s", o: 0.95 },
              { t: "32%", s: 0.7, d: "38s", o: 0.75 },
              { t: "52%", s: 1.25, d: "48s", o: 0.6 },
            ].map((c, i) => (
              <div key={i} className="absolute left-full" style={{
                top: c.t, opacity: c.o, transform: `scale(${c.s})`,
                animation: `kus-bulut ${c.d} linear infinite`, animationDelay: `${-i * 9}s`,
              }}>
                <div className="relative h-8 w-24">
                  <div className="absolute inset-x-0 bottom-0 h-5 rounded-full bg-white" />
                  <div className="absolute left-3 bottom-2 h-8 w-8 rounded-full bg-white" />
                  <div className="absolute left-10 bottom-3 h-10 w-10 rounded-full bg-white" />
                </div>
              </div>
            ))}
            {/* uzak tepeler */}
            <div className="absolute inset-x-0 bottom-[9%] h-[22%]">
              <div className="absolute -left-6 bottom-0 h-full w-2/3 rounded-t-[100%] bg-emerald-300/60" />
              <div className="absolute right-[-10%] bottom-0 h-[80%] w-2/3 rounded-t-[100%] bg-emerald-400/55" />
            </div>
            {/* zemin + akan çim */}
            <div className="absolute inset-x-0 bottom-0 h-[9%] bg-gradient-to-b from-emerald-500 to-emerald-700" />
            <div className="absolute inset-x-0 bottom-[9%] h-2 bg-emerald-400" style={{
              backgroundImage: "repeating-linear-gradient(90deg, hsl(140 60% 45%) 0 10px, hsl(140 55% 52%) 10px 20px)",
              animation: "kus-zemin 1.6s linear infinite",
            }} />
          </div>
          <style>{`
            @keyframes kus-bulut { from { transform: translateX(0); } to { transform: translateX(calc(-100vw - 140px)); } }
            @keyframes kus-zemin { from { background-position-x: 0; } to { background-position-x: -20px; } }
            /* Çırpış ezilmesi: önce dikey UZAR (yukarı itiş), sonra hafif
               ezilip yerine oturur. Hacim korunur (sx*sy≈1), yoksa kuş
               şişip sönüyor gibi görünür. */
            @keyframes kus-carp {
              0%   { transform: scale(0.86, 1.18); }
              55%  { transform: scale(1.07, 0.95); }
              100% { transform: scale(1, 1); }
            }
            .kus-carp { display: inline-block; line-height: 0; animation: kus-carp 0.22s cubic-bezier(0.34,1.56,0.64,1); }
            /* Kanat çırpışı: daha da kalkık başlar, İTİŞLE geriye-aşağı iner
               (kanat yukarı-geri baktığı için aşağı = saat yönünün TERSİ),
               yerine döner. Hareket azaltmada oynamaz (süs, bilgi taşımaz). */
            @keyframes kus-kanat {
              0%   { transform: rotate(12deg); }
              45%  { transform: rotate(-60deg); }
              100% { transform: rotate(0deg); }
            }
            .kus-kanat { animation: kus-kanat 0.26s ease-out; }
            @media (prefers-reduced-motion: reduce) { .kus-kanat { animation: none; } }
            /* Puan izi: olayın olduğu yerde yükselip söner. */
            @keyframes kus-puan {
              0%   { transform: translateY(0) scale(0.7); opacity: 0; }
              25%  { transform: translateY(-8px) scale(1.15); opacity: 1; }
              100% { transform: translateY(-34px) scale(1); opacity: 0; }
            }
            .kus-puan { animation: kus-puan 0.75s ease-out both; }
          `}</style>

          {/* Bird */}
          <div
            className="absolute drop-shadow-[0_4px_6px_rgba(0,0,0,0.35)]"
            style={{
              left: `${BIRD_X}%`,
              top: `${birdY}%`,
              width: `${HIT_R * 2}%`,
              height: `${HIT_R * 2}%`,
              transform: "translate3d(-50%, -50%, 0)",
              willChange: "top",
            }}
          >
            {/* ⚠️ KUŞ ÇİZİLMİŞ, EMOJİ DEĞİL (`UcanKus`): 🐤'nün ayakları var
                (kullanıcı istemedi) ve SOLA bakıyordu. Çizim SAĞA bakar, ayna
                yok. Dönüş eskisiyle AYNI görünür: aynalı emojiye verilen
                `rotate(θ)` ekranda `rotate(−θ)` idi, yani yükselirken burun
                yukarı (≈21°), düşerken aşağı (en çok 30°).
                ⚠️ "+1" izi dönen katmanın DIŞINDA kalır — kuşla dönmesin.
                ⚠️ DÖNÜŞ + EZİLME AYRI KATMAN: ezilme dönüş transformuna
                yazılamaz (ikisi çakışır). */}
            <div
              className="flex h-full w-full items-center justify-center text-4xl"
              style={{
                transform: `rotate(${Math.max(-60, Math.min(30, vel * 8))}deg)`,
                willChange: "transform",
              }}
            >
              {/* `key` her çırpışta değişiyor → ezilme ve kanat animasyonu
                  baştan başlıyor; aynı sınıfı tekrar vermek tetiklemez. */}
              <span key={carp} className="kus-carp"><UcanKus cirpis={carp > 0} /></span>
            </div>
            {puanPop > 0 && (
              <span
                key={`p${puanPop}`}
                className="kus-puan pointer-events-none absolute left-full top-0 whitespace-nowrap text-lg font-extrabold text-success drop-shadow"
              >
                +1
              </span>
            )}
          </div>

          {/* Letters */}
          {letters.map((l) => {
            const showRing = l.isTarget && showHintFor(l.item);
            const yaziliKart = ask.yaziliMi(l.item);
            return (
              <div
                key={l.uid}
                className={cn(
                  "absolute flex items-center justify-center font-extrabold border-2 shadow-soft transition-colors",
                  yaziliKart ? "rounded-2xl px-1 leading-tight" : "rounded-full",
                  l.missed
                    ? "bg-destructive text-white border-white ring-4 ring-destructive/40 animate-pulse scale-110 z-20"
                    : showRing
                    ? "bg-warning/30 border-warning text-foreground"
                    : "bg-card border-border text-foreground",
                )}
                style={{
                  left: `${l.x}%`,
                  top: `${l.y}%`,
                  width: `${HIT_R * 2 * (yaziliKart ? HIT_X_ESNEK : 1)}%`,
                  height: `${HIT_R * 2 * (yaziliKart ? 0.72 : 1)}%`,
                  transform: "translate3d(-50%, -50%, 0)",
                  fontSize: yaziliKart ? "min(3.6vw, 15px)" : "min(7.5vw, 32px)",
                  willChange: "left",
                }}
              >
                {ask.sik(l.item)}
              </div>
            );
          })}

          {/* Quiz kaldırıldı */}

          {/* Game over */}
          {gameOver && (
            <OyunSonuKarti skor={score} rapor={rapor} onTekrar={reset} />
          )}

          {paused && !gameOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/80">
              <div className="text-5xl mb-2"><UcanKus /></div>
              <div className="text-xl font-extrabold text-info mb-1">{oyunYazisi("Hazır?", "Ready?")}</div>
              <div className="text-sm font-bold text-muted-foreground">{ipucu(oyunYazisi("Zıplamak için ekrana dokun", "Tap the screen to jump"), oyunYazisi("Zıplamak için Space · ↑ · W", "Jump with Space · ↑ · W"))}</div>
            </div>
          )}
        </div>

        <div className="mt-4 flex justify-center gap-3">
          <button onClick={flap} className="flex-1 max-w-[200px] rounded-2xl bg-primary text-primary-foreground px-6 py-4 font-extrabold shadow-soft active:scale-95">
            🚀 {oyunYazisi("Zıpla", "Jump")}
          </button>
          <button onClick={() => setPaused((p) => !p)} className="w-20 rounded-2xl bg-muted py-4 text-center font-extrabold shadow-soft active:scale-95">
            {paused ? "▶" : "II"}
          </button>
        </div>
      </main>
      {ask.katman}
    </div>
  );
};

export default FlappyGame;
