// Mini Akıl - Statik MP3 ses çalar (+ tarayıcı TTS fallback)
// Sesler build-time ElevenLabs ile üretildi → public/audio/{tr,en}/<sha1>.mp3
import manifest from "../../public/audio/manifest.json";
import type { ContentItem, Lang } from "@/data/types";
import { titre, type Titresim } from "@/lib/titresim";
import { getSettings } from "@/lib/settings";

let activeAudio: HTMLAudioElement | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let currentResolve: (() => void) | null = null;
let currentCleanup: (() => void) | null = null;
let currentTimer: ReturnType<typeof setTimeout> | null = null;
let playToken = 0;
let unlockInstalled = false;

// GECİKME ÇÖZÜMÜ: ses elemanları URL bazında ÖNBELLEKLENİR ve yeniden
// kullanılır. Böylece aynı sesin ikinci ve sonraki çalışları ANINDA olur
// (fetch/decode yok). Durdururken eleman YOK EDİLMEZ (src silinmez), sadece
// duraklatılıp başa sarılır — yüklü kalır. preload="auto" ilk fetch'i erken
// başlatır; `preloadItems` görünen öğeleri önceden ısıtır (ilk tık da anında).
interface CachedAudio { audio: HTMLAudioElement; node?: { src: MediaElementAudioSourceNode; g: GainNode } }
const audioCache = new Map<string, CachedAudio>();

function getCachedAudio(url: string, gain: number): CachedAudio {
  let c = audioCache.get(url);
  if (!c) {
    const audio = new Audio(url);
    audio.preload = "auto";
    audio.setAttribute("playsinline", "true");
    c = { audio };
    if (gain > 1) {
      const ctx = getCtx();
      if (ctx) {
        try {
          const src = ctx.createMediaElementSource(audio);
          const g = ctx.createGain();
          g.gain.value = gain;
          src.connect(g).connect(ctx.destination);
          c.node = { src, g };
        } catch { /* doğrudan çalar */ }
      }
    }
    audioCache.set(url, c);
    if (audioCache.size > 150) {
      const k = audioCache.keys().next().value;
      if (k && k !== url) { try { audioCache.get(k)?.audio.pause(); } catch { /* ignore */ } audioCache.delete(k); }
    }
  } else if (gain > 1) {
    if (c.node) {
      c.node.g.gain.value = gain;
    } else {
      // Preload sırasında gain=1 ile oluşturulmuş Audio elementi sonradan
      // yüksek gain isterse WebAudio katmanını şimdi kur. Önceden bu yol
      // yoktu; preload edilen kısa kelimelerde audioGain sessizce etkisizdi.
      const ctx = getCtx();
      if (ctx) {
        try {
          const src = ctx.createMediaElementSource(c.audio);
          const g = ctx.createGain();
          g.gain.value = gain;
          src.connect(g).connect(ctx.destination);
          c.node = { src, g };
        } catch { /* doğrudan çalar */ }
      }
    }
  }
  return c;
}

/**
 * Kayıt adresi. `?v=` SÜRÜMÜ: kayıtlar aynı dosya adıyla yeniden üretilince eski mp3 tarayıcı/telefon
 * önbelleğinde kalmasın diye. Kasım 2026: İngilizcenin hepsi ve Türkçedeki ElevenLabs kayıtları ticari lisanslı
 * hesapla baştan üretildi → 2. Sesler yeniden üretilirse ARTIR.
 */
const SES_SURUM = 2;
const sesAdresi = (lang: string, key: string) => `/audio/${lang}/${key}.mp3?v=${SES_SURUM}`;

/**
 * Bu öğenin GERÇEK kayıt dosyasının adresi (yoksa null).
 *
 * ⚠️ `item.audio` TEK BAŞINA YETMEZ: yeni müfredatta kartların çoğunun kendi
 * dosya yolu yok, kayıt `speech` + `lang` üzerinden MANİFESTTEN çözülüyor.
 * Aynı hata daha önce oyun havuzunda ve denetim kartında yapılmıştı.
 */
function kayitUrl(it: { audio?: string; speech?: string; lang?: Lang }): string | null {
  if (it.audio) return it.audio;
  if (!it.speech) return null;
  const found = lookupKey(it.speech, it.lang);
  return found ? sesAdresi(found.lang, found.key) : null;
}

/**
 * Görünen öğelerin sesini önceden indir — ilk çalma gecikmesini bitirir.
 *
 * ⚠️ BU İŞLEV BİR DÖNEM HİÇBİR ŞEY YAPMIYORDU: yalnız `it.audio` dolu olanları
 * ısıtıyordu, oysa yeni müfredatta kayıt manifestten geliyor ve o alan boş.
 * Yani kapı oyunlarındaki `preloadItems([target])` çağrısı sessizce ölüydü ve
 * mp3 ancak soru sorulacağı anda inmeye başlıyordu — yavaş bağlantıda ses
 * kapıdan SONRA geliyor, çocuk için soru hiç sorulmamış oluyordu.
 */
export function preloadItems(items: { audio?: string; speech?: string; lang?: Lang; audioGain?: number }[]) {
  for (const it of items) {
    const url = kayitUrl(it);
    const gain = it.audioGain && it.audioGain > 1 ? it.audioGain : 1;
    if (url) { try { getCachedAudio(url, gain); } catch { /* ignore */ } }
  }
}

function cleanupActiveAudio(audio?: HTMLAudioElement | null) {
  const target = audio ?? activeAudio;
  if (!target) return;
  // Önbellekli eleman: yok etme, sadece duraklat + başa sar (yüklü kalsın).
  try { target.pause(); target.currentTime = 0; } catch { /* ignore */ }
  if (!audio || target === activeAudio) activeAudio = null;
}

function finishCurrent() {
  konusmaAltiKis(false);
  if (currentTimer) {
    clearTimeout(currentTimer);
    currentTimer = null;
  }
  const cleanup = currentCleanup;
  currentCleanup = null;
  if (cleanup) {
    try { cleanup(); } catch { /* ignore */ }
  }
  const resolve = currentResolve;
  currentResolve = null;
  if (resolve) {
    try { resolve(); } catch { /* ignore */ }
  }
}

function stopCurrent(invalidate = true) {
  if (invalidate) playToken += 1;
  try {
    cleanupActiveAudio();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  } catch { /* ignore */ }
  activeUtterance = null;
  finishCurrent();
}

function setPlaybackTimeout(token: number, ms = 10000) {
  if (currentTimer) clearTimeout(currentTimer);
  currentTimer = setTimeout(() => {
    if (token === playToken) stopCurrent(false);
  }, ms);
}

/**
 * ⚠️ TÜRKÇEDE `toLowerCase()` YANLIŞ KATLAR — kayıt VAR ama bulunamaz.
 * JS'in yerelsiz küçültmesi noktalı/noktasız İ ayrımını bilmiyor:
 *   "Işık" → düz "işık"  ama doğrusu "ışık"
 *   "İnek" → düz "i̇nek" (i + birleşen nokta!) ama doğrusu "inek"
 * Manifest'te İKİSİ DE var ("Işık", "İnek" — Türkçe harfler konusunun örnek
 * kelimeleri). Bir kart `speech: "ışık"` yazarsa büyük/küçük geri düşüşü
 * tutmaz, öğe "kaydı yok" sayılır: OYUN HAVUZUNDAN DÜŞER (`hasRecording`) ve
 * konu sayfasında robotik TTS'e iner. Bugün böyle bir kart yok, yani hata
 * SESSİZ bekliyordu; üstelik `scripts/ses-liste.ts` de aynı yanlış katlamayı
 * yaptığı için üretici o kelimenin KOPYASINI üretirdi (aynı ses iki dosya).
 * Türkçe metinler `tr` yerel kuralıyla katlanır; İngilizce düz kalır
 * (orada `"I".toLocaleLowerCase("tr")` = "ı" YANLIŞ olurdu).
 */
export function kucultDil(s: string, lang: Lang): string {
  return lang === "tr" ? s.toLocaleLowerCase("tr") : s.toLowerCase();
}

// Case-insensitive lookup cache
const lowerCache: Partial<Record<Lang, Record<string, string>>> = {};
function getLowerMap(lang: Lang): Record<string, string> {
  if (!lowerCache[lang]) {
    const m = (manifest as Record<string, Record<string, string>>)[lang] || {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(m)) out[kucultDil(k, lang)] = v;
    lowerCache[lang] = out;
  }
  return lowerCache[lang]!;
}

function lookupKey(text: string, lang?: Lang): { lang: Lang; key: string } | null {
  const m = manifest as Record<string, Record<string, string>>;
  const langs: Lang[] = lang ? [lang] : (["tr", "en"] as Lang[]);
  for (const l of langs) {
    if (m[l]?.[text]) return { lang: l, key: m[l][text] };
    const lower = getLowerMap(l)[kucultDil(text, l)];
    if (lower) return { lang: l, key: lower };
  }
  return null;
}

function speakWithSynthesis(text: string, lang: Lang | undefined, token: number): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      // ⚠️ Yedek yol YOK (Android WebView'de konuşma sentezi bulunmuyor):
      // kaydı başarısız olan çalma burada BİTER. Eskiden bekleyen çalma
      // 10 sn'lik zaman aşımına kadar "sürüyor" sayılıyordu — o süre boyunca
      // motor konuşma için kısık kalıyor, `await playItem` eden oyun da
      // bekliyordu.
      if (token === playToken) stopCurrent(false);
      resolve();
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === "en" ? "en-US" : "tr-TR";
      utterance.rate = 0.95;

      const settle = () => {
        if (token !== playToken) {
          resolve();
          return;
        }
        activeUtterance = null;
        stopCurrent(false);
      };

      activeUtterance = utterance;
      currentResolve = resolve;
      currentCleanup = () => {
        activeUtterance = null;
      };

      utterance.onend = settle;
      utterance.onerror = settle;
      setPlaybackTimeout(token, 12000);
      konusmaAltiKis(true);
      window.speechSynthesis.speak(utterance);
    } catch {
      stopCurrent(false);
      resolve();
    }
  });
}

// Resolve only when the played audio actually ends (or fails).
// Manifest'te ses varsa önbellekli playUrl ile çalar (anında tekrar);
// yoksa tarayıcı TTS'ine düşer.
export function playSpeech(text: string, lang?: Lang, opts?: { gain?: number; onFail?: () => void }): Promise<void> {
  const found = lookupKey(text, lang);
  if (!found) {
    stopCurrent(true);
    return speakWithSynthesis(text, lang, playToken);
  }
  const url = sesAdresi(found.lang, found.key);
  return playUrl(url, { fallbackText: text, fallbackLang: lang, gain: opts?.gain, onFail: opts?.onFail });
}

/**
 * Bu öğenin GERÇEK kaydı var mı? (manifest'te ya da doğrudan `audio` alanında)
 *
 * ⚠️ Oyun havuzunun kapısı budur: oyunların sorusu SESLE sorulur, kaydı olmayan
 * öğe `playSpeech`te tarayıcı TTS'ine düşer ve çoğu cihazda hiç ses çıkmaz —
 * çocuk şıkları görür ama soruyu duymaz ("soru sormadı, sadece cevaplar
 * vardı"). Kayıtsız öğeler konu sayfasında ve Flashcard'da durur; orada soru
 * GÖRSELDİR, ses yalnız ek bilgidir.
 */
export function hasRecording(item: ContentItem): boolean {
  if (item.audio) return true;
  return lookupKey(item.speech, item.lang) !== null;
}

/**
 * `onFail`: GERÇEK kayıt çalınamadığında (play() reddedildi, dosya hatası →
 * robotik TTS'e düşüldü) haber verir. Oyunlarda soru SESLE sorulduğu için
 * çağıran taraf "soruyu sordum" saymadan önce bunu bilmek zorunda: aksi
 * hâlde çocuk kapıyı sessizce görür ve soru bir daha hiç sorulmaz.
 */
export function playItem(item: ContentItem, opts?: { onFail?: () => void }): Promise<void> {
  // Item'a özel bir ses dosyası varsa (Elifbâ mp3'leri) doğrudan onu çal.
  if (item.audio) {
    return playUrl(item.audio, {
      fallbackText: item.speech, fallbackLang: item.lang, gain: item.audioGain,
      onFail: opts?.onFail,
    });
  }
  return playSpeech(item.speech, item.lang, { gain: item.audioGain });
}

function playUrl(
  url: string,
  opts: { fallbackText?: string; fallbackLang?: Lang; gain?: number; onFail?: () => void },
): Promise<void> {
  stopCurrent(true);
  const token = playToken;
  const gain = opts.gain && opts.gain > 1 ? opts.gain : 1;
  return new Promise<void>((resolve) => {
    try {
      const c = getCachedAudio(url, gain);
      const audio = c.audio;
      activeAudio = audio;
      try { audio.currentTime = 0; } catch { /* ignore */ }
      currentResolve = resolve;
      currentCleanup = () => cleanupActiveAudio(audio); // önbellekli: yalnız duraklat
      const settle = () => {
        if (token !== playToken) { resolve(); return; }
        stopCurrent(false);
      };
      audio.onended = settle;
      audio.onerror = () => {
        if (token !== playToken) { resolve(); return; }
        audioCache.delete(url); // bozuk kaydı at
        try { opts.onFail?.(); } catch { /* ignore */ }
        if (opts.fallbackText) void speakWithSynthesis(opts.fallbackText, opts.fallbackLang, token);
        else settle();
      };
      setPlaybackTimeout(token);
      konusmaAltiKis(true);
      const p = audio.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          // token değiştiyse başka bir ses araya girmiştir — bu bir HATA
          // değil, kasıtlı kesintidir; çağıranı yanıltmamak için haber verme.
          if (token !== playToken) return;
          try { opts.onFail?.(); } catch { /* ignore */ }
          if (opts.fallbackText) void speakWithSynthesis(opts.fallbackText, opts.fallbackLang, token);
          else stopCurrent(false);
        });
      }
    } catch {
      if (opts.fallbackText) void speakWithSynthesis(opts.fallbackText, opts.fallbackLang, token);
      else resolve();
    }
  });
}

// İlk kullanıcı etkileşiminde ses katmanını aç.
export function installAudioUnlock() {
  if (typeof window === "undefined" || unlockInstalled) return;
  unlockInstalled = true;

  const unlock = () => {
    primeAudio();
    window.removeEventListener("pointerdown", unlock, true);
    window.removeEventListener("keydown", unlock, true);
    window.removeEventListener("touchstart", unlock, true);
  };

  window.addEventListener("pointerdown", unlock, { capture: true, passive: true });
  window.addEventListener("keydown", unlock, { capture: true });
  window.addEventListener("touchstart", unlock, { capture: true, passive: true });

  // ⚠️ KİLİT BİR KEZ AÇILIR AMA SES BAĞLAMI SONRADAN YİNE ASKIYA DÜŞEBİLİR: telefon kilitlenip
  // açılınca, uygulama arka plandan dönünce (Android WebView duraklatır, iOS "interrupted" der).
  // İlk dokunuştan sonra dinleyici silindiği için bağlamı yeniden açan kimse kalmıyordu —
  // kullanıcı: *"uyandıktan sonra oyuna girince ses yok, sanki oyunda hiç ses yokmuş gibi"*.
  // Bu dinleyiciler KALICI ve ucuz: yalnız bağlam çalışmıyorsa `resume()` der (sesli öğe yok).
  const yenidenAc = () => {
    const c = _audioCtx;
    if (c && c.state !== "running" && c.state !== "closed") c.resume().catch(() => {});
  };
  window.addEventListener("pointerdown", yenidenAc, { capture: true, passive: true });
  window.addEventListener("touchstart", yenidenAc, { capture: true, passive: true });
  window.addEventListener("keydown", yenidenAc, { capture: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) yenidenAc(); });
}

export function primeAudio() {
  try {
    const ctx = getCtx();
    if (ctx && ctx.state !== "running") ctx.resume().catch(() => {});

    const audio = new Audio();
    audio.preload = "none";
    audio.muted = true;
    audio.setAttribute("playsinline", "true");
    const p = audio.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
    queueMicrotask(() => {
      try {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      } catch { /* ignore */ }
    });
  } catch { /* ignore */ }
}

// Kısa "ding" (doğru) / "buzz" (yanlış) sesi — WebAudio ile sentezlenir.
let _audioCtx: AudioContext | null = null;
/**
 * ⚠️ AYARLARDAKİ "SES EFEKTLERİ" ANAHTARI HİÇBİR ŞEYİ KAPATMIYORDU.
 * `getSettings().sound` yalnız Ayarlar sayfasının kendi `checked` değerinde
 * okunuyordu; `tone`/`gurultu`/`sfx`/`playFeedback` ona hiç bakmıyordu, yani
 * anahtar süsten ibaretti (grep: `.sound` tek yerde geçiyordu). Sürekli çalan
 * bir motor sesi eklemeden ÖNCE bu kapı gerçekten çalışmalı — kapatılamayan
 * bir arka plan sesi kabul edilemez.
 *
 * ⚠️ KAPI YALNIZ EFEKTLERE: `playItem` / `playSpeech` (gerçek hoca kayıtları)
 * ASLA kısılmaz. Oyunların sorusu SESLE soruluyor; onları susturmak oyunu
 * oynanamaz yapar. Anahtarın metni de bunu diyor: "Doğru/yanlış kısa sesler".
 */
function sfxAcik(): boolean {
  try { return getSettings().sound; } catch { return true; }
}

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!_audioCtx || _audioCtx.state === "closed") _audioCtx = new Ctor();
    if (_audioCtx.state !== "running") _audioCtx.resume().catch(() => {});
    return _audioCtx;
  } catch { return null; }
}

/**
 * ⚠️ SÜREKLİ KATMANLAR KONUŞMANIN ALTINA İNER (ducking) — kullanıcı bildirdi:
 * *"2. pist Çöl Virajı, 2. soruda ses gelmedi."* ÖLÇÜLDÜ
 * (`tools/perf/kartSoruSesi.cjs`, 8 pist × 3 koşu): kayıt HER kapıda
 * gerçekten çalıyordu — sorun "çalmıyor" değil "DUYULMUYOR"du. Çöl'de 2. soru
 * 1. kapının doğru cevabının TURBOSU içinde soruluyor, yani motor tam gazda;
 * telefon hoparlörü modelinden geçince konuşma motorun ortalama yalnız
 * +17.5 dB, en kısık kelimede **+11.1 dB** üstündeydi (kulaklıkta +10.6).
 * Çocukta gürültüde konuşma anlama için önerilen fark ≥ +15 dB; kayıtların
 * düzeyi de kendi aralarında 9 dB oynuyor ("sekiz" en kısığı).
 * Çözüm oyunların standart yolu: bütün SÜREKLİ katmanlar (motor, lastik,
 * çim, rüzgâr, su…) hoparlöre TEK ORTAK YOLDAN gider; bir kayıt çalarken bu
 * yol ~10 dB kısılır, bitince yavaşça açılır.
 * ⚠️ KAYITLAR YOLA GİRMEZ: kısılan motordur, soru ASLA kısılmaz (ses
 * ayarındaki kuralla aynı). Tek atımlık efektler de girmez — onlar soruyla
 * ÇAKIŞMASIN diye zamanlanıyor (`efektlerSustu`).
 * ⚠️ Motor SUSMAZ, kısılır: çocuk gaza bastığını duymaya devam etmeli.
 * Bekçi: `kartSoruSesi.test.ts` (sahte bağlamda bağlantıları izler).
 */
const KONUSMA_KISIK = 0.3;   // ≈ −10.5 dB
const KISMA_TAU = 0.04;      // hızlı iner: kaydın ilk hecesi motorun altında kalmasın
const ACMA_TAU = 0.25;       // yavaş çıkar: motor kelimenin arkasından "fırlamasın"
let _surekliYol: GainNode | null = null;
let _surekliYolCtx: AudioContext | null = null;
let konusmaVar = false;
let konusmaBasT = 0;

/** Sürekli katmanların hoparlöre giden ORTAK yolu (bağlam başına bir tane). */
function surekliYol(ctx: AudioContext): AudioNode {
  if (!_surekliYol || _surekliYolCtx !== ctx) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(konusmaVar ? KONUSMA_KISIK : 1, ctx.currentTime);
    g.connect(ctx.destination);
    _surekliYol = g;
    _surekliYolCtx = ctx;
  }
  return _surekliYol;
}

/**
 * Uzun süren arka plan katmanı (Kelime Çiftliği'nin müziği) için ortak bağlam + konuşmanın
 * altına inen ORTAK yol. ⚠️ Müzik de bir efekttir: "Ses Efektleri" kapalıysa null döner.
 * ⚠️ Müzik `ctx.destination`a DEĞİL bu yola bağlanır — kayıt çalınca ~10 dB iner.
 */
export function arkaPlanYolu(): { ctx: AudioContext; yol: AudioNode } | null {
  if (!sfxAcik()) return null;
  const ctx = getCtx();
  return ctx ? { ctx, yol: surekliYol(ctx) } : null;
}
/**
 * Şu an bir kayıt (kelime/soru) çalıyor mu? Müzik bu sırada MELODİ çalmaz (yalnız altlık).
 * ⚠️ 8 sn emniyet: bitişi haber verilmeyen bir çalış (sekmenin askıya alınması, bozuk dosya)
 * bayrağı açık bırakırsa melodi SONSUZA DEK susardı. Kelimeler 0.5-1.5 sn.
 */
export function konusmaSuruyor(): boolean { return konusmaVar && Date.now() - konusmaBasT < 8000; }

/**
 * Konuşma başladı/bitti. Aynı durumu tekrar bildirmek bir şey yapmaz —
 * `playUrl` önceki kaydı durdururken "bitti", hemen ardından "başladı" der;
 * ikisi AYNI ANDA zamanlandığı için ikincisi birincisini siler ve motor
 * iki soru arasında açılıp kapanmaz.
 */
function konusmaAltiKis(var_: boolean) {
  if (var_ === konusmaVar) return;
  konusmaVar = var_;
  if (var_) konusmaBasT = Date.now();
  const g = _surekliYol, ctx = _surekliYolCtx;
  if (!g || !ctx) return;
  try {
    const now = ctx.currentTime;
    g.gain.cancelScheduledValues(now);
    g.gain.setTargetAtTime(var_ ? KONUSMA_KISIK : 1, now, var_ ? KISMA_TAU : ACMA_TAU);
  } catch { /* ignore */ }
}

/**
 * ⚠️ TEK ATIMLIK EFEKTLERİN BİTİŞ ANI — soru onların ÜSTÜNE çalmasın.
 * Kelime Yarışı'nda turun ilk sorusu "🏁 TUR" melodisiyle AYNI KAREDE,
 * yarışın ilk sorusu "BAŞLA!" sesinin (0.75 sn'lik motor kalkışı) içinde
 * çalıyordu. Elle yazılmış bekleme süreleri her yeni efektte eskir; bunun
 * yerine gerçekten ZAMANLANMIŞ son efektin bitişi tutulur.
 */
let efektBitis = 0;
let efektCtx: AudioContext | null = null;
function efektKaydet(ctx: AudioContext, bitis: number) {
  if (efektCtx !== ctx) { efektCtx = ctx; efektBitis = 0; }
  if (bitis > efektBitis) efektBitis = bitis;
}
/** Zamanlanmış bütün efektler bitti mi (+ kulağın ayırması için kısa pay)? */
export function efektlerSustu(pay = 0.12): boolean {
  const ctx = _audioCtx;
  if (!ctx || efektCtx !== ctx) return true;
  return ctx.currentTime >= efektBitis + pay;
}

// ⚠️ juice.ts de kullanıyor — ses üretimi TEK YERDE kalsın, ikinci bir
// AudioContext açmak mobil tarayıcıda ses kilidini bozuyor.
export function tone(freq: number, dur: number, type: OscillatorType, startOffset = 0, gain = 0.18) {
  if (!sfxAcik()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const t0 = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
  efektKaydet(ctx, t0 + dur);
}

/**
 * SÜZÜLMÜŞ GÜRÜLTÜ PATLAMASI — `tone` yalnız osilatör üretiyor, oysa doğadaki
 * seslerin çoğu (çamur, toz, su, rüzgâr) PERİYODİK DEĞİL: gürültüdür.
 * Çamura basma sesi de bir "vızıltı" değil, kesme frekansı hızla süpürülen
 * geniş bantlı gürültüdür — emme/bırakma hareketi filtrenin süpürmesinde.
 *
 * ⚠️ HAZIR SES DOSYASI KULLANILMADI: (1) bu sandbox'tan freesound/pixabay/
 * opengameart'ın hiçbirine erişilemiyor, (2) uygulamanın BÜTÜN oyun sesleri
 * WebAudio ile üretiliyor — tek bir mp3 hem paket boyutu hem lisans/atıf
 * yükü getirirdi. Çamur sesi zaten sentezle çok iyi çıkıyor.
 *
 * ⚠️ Gürültü tamponu BİR KEZ üretilip önbelleğe alınır: her adımda 0.4 sn'lik
 * rastgele dizi doldurmak telefonda kareyi düşürür.
 */
let _gurultuBuf: AudioBuffer | null = null;
function gurultuTamponu(ctx: AudioContext): AudioBuffer {
  if (_gurultuBuf && _gurultuBuf.sampleRate === ctx.sampleRate) return _gurultuBuf;
  // ⚠️ 2 SANİYE (eskiden 0.5): tampon artık DÖNGÜYLE de çalıyor (rüzgâr,
  // lastik cıyaklaması, çim uğultusu). 0.5 sn'lik gürültü saniyede iki kez
  // tekrarlanınca kulak bunu ritmik bir doku olarak yakalıyor — "gürültü"
  // değil "makine" gibi duyuluyor. Tek atımlık kullanımlar zaten
  // tamponun başından okuyor, onlar etkilenmiyor.
  const n = Math.floor(ctx.sampleRate * 2);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  _gurultuBuf = buf;
  return buf;
}

export function gurultu(o: {
  /** Süre (sn). */
  dur: number;
  /** Filtre kesme frekansı: başlangıç → tepe → bitiş (Hz). */
  bas: number; tepe: number; son: number;
  gain?: number;
  /** Rezonans — yüksek Q "ıslak/boğuk" bir renk verir. */
  q?: number;
  startOffset?: number;
}) {
  if (!sfxAcik()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const t0 = ctx.currentTime + (o.startOffset ?? 0);
  const src = ctx.createBufferSource();
  src.buffer = gurultuTamponu(ctx);
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = "lowpass";
  f.Q.value = o.q ?? 6;
  f.frequency.setValueAtTime(o.bas, t0);
  f.frequency.exponentialRampToValueAtTime(Math.max(40, o.tepe), t0 + o.dur * 0.35);
  f.frequency.exponentialRampToValueAtTime(Math.max(40, o.son), t0 + o.dur);
  const g = ctx.createGain();
  const gain = o.gain ?? 0.14;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t0);
  src.stop(t0 + o.dur + 0.02);
  efektKaydet(ctx, t0 + o.dur);
}

/**
 * KAYAN PERDELİ TON ("swoop") — `tone` sabit perdelidir, bu kayar.
 *
 * ⚠️ ZIPLAMA SESİ BİR SÜPÜRMEDİR, İKİ NOTA DEĞİL. Platform oyunlarının
 * imza sesi (Mario'nun "boing"i) hızla YUKARI kayan tek bir perdedir:
 * kulak yükselen perdeyi "yukarı gidiyorum" diye okur, çünkü perde
 * yüksekliği ile mekânsal yükseklik arasındaki eşleme dilden ve kültürden
 * bağımsız (küçük çocuklarda bile ölçülüyor). Sabit perdeli iki ton bu
 * bilgiyi taşımaz, yalnız "bip bip" eder.
 *
 * ⚠️ HAZIR SES DOSYASI YOK, SENTEZ (`gurultu`daki gerekçenin aynısı).
 */
export function kayanTon(o: {
  /** Perde: başlangıç → bitiş (Hz). Yükselirse çıkış, düşerse iniş. */
  bas: number; son: number;
  /** Süre (sn). */
  dur: number;
  type?: OscillatorType;
  gain?: number;
  startOffset?: number;
}) {
  if (!sfxAcik()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const t0 = ctx.currentTime + (o.startOffset ?? 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = o.type ?? "square";
  osc.frequency.setValueAtTime(Math.max(20, o.bas), t0);
  // ⚠️ ÜSTEL rampa: perde kulakta LOGARİTMİKTİR. Doğrusal rampa aynı
  // aralığı kat ederken başta hızlı sonda yavaş DUYULUR, süpürme "kırılır".
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.son), t0 + o.dur);
  const gain = o.gain ?? 0.12;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + o.dur + 0.02);
  efektKaydet(ctx, t0 + o.dur);
}

/**
 * MOTOR SESİ — perdesi KAYAN testere dalgası + rezonanslı süzgeç.
 *
 * ⚠️ `tone` yetmez: sabit perdeli bir osilatör "düdük" verir, motor ise
 * perdesi SÜREKLİ değişen ve harmonik açısından zengin bir sestir. Testere
 * dalgası bütün harmonikleri taşır, perdeyi takip eden alçak geçiren süzgeç
 * de onu "boru içinden" duyuluyormuş gibi yuvarlar.
 *
 * ⚠️ İKİ OSİLATÖR, HAFİF DETONE: tek osilatör elektronik/steril çıkıyor.
 * Aralarındaki birkaç Hz'lik fark vuru (beating) üretiyor — kart motorunun
 * o "hırıltılı" dokusu buradan geliyor.
 *
 * ⚠️ HAZIR MP3 YOK: uygulamanın bütün oyun sesleri WebAudio ile üretiliyor
 * (`gurultu`daki gerekçenin aynısı — paket boyutu + lisans yükü, üstelik bu
 * ortamdan ses bankalarının hiçbirine erişilemiyor).
 */
export function motor(o: {
  /** Süre (sn). */
  dur: number;
  /** Perde: başlangıç → bitiş (Hz). Yükselirse gaz, düşerse gaz kesme. */
  bas: number; son: number;
  gain?: number;
  /** Süzgeç rezonansı — yüksek Q daha "borulu/hırıltılı". */
  q?: number;
  startOffset?: number;
}) {
  if (!sfxAcik()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const t0 = ctx.currentTime + (o.startOffset ?? 0);
  const gain = o.gain ?? 0.09;
  const f = ctx.createBiquadFilter();
  f.type = "lowpass";
  f.Q.value = o.q ?? 4;
  // Süzgeç perdeyi TAKİP eder (sabit kesme frekansı gaz açılırken sesi
  // boğuyor): temel frekansın ~5 katı, harmonikler geçsin ama tizlenmesin.
  f.frequency.setValueAtTime(Math.max(80, o.bas * 5), t0);
  f.frequency.exponentialRampToValueAtTime(Math.max(80, o.son * 5), t0 + o.dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.05, o.dur * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
  f.connect(g).connect(ctx.destination);
  for (const detune of [0, 7]) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.detune.value = detune;
    osc.frequency.setValueAtTime(o.bas, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.son), t0 + o.dur);
    osc.connect(f);
    osc.start(t0);
    osc.stop(t0 + o.dur + 0.02);
  }
  efektKaydet(ctx, t0 + o.dur);
}

/**
 * SÜREKLİ SES KATMANI — tek atımlık sfx'in tam tersi.
 *
 * ⚠️ UYGULAMADA HİÇ YOKTU: 15 oyunun sesi de "olay oldu → çıt" biçimindeydi.
 * Oysa yarış/koşu türlerinin ses kimliği SÜREKLİ katmandadır: motor, rüzgâr,
 * lastik. Ölçüldü — bizde bu kategoriden tek bir ses bile yoktu.
 *
 * ⚠️ BU MÜZİK DEĞİLDİR ve müzik yerine de geçmez: melodi, ölçü, akort yok.
 * Aracın/hızın KENDİ sesi, yani oyunun fiziksel geri bildirimi. Uygulamanın
 * "müzik yok" kuralı melodik/ritmik arka plan içindir.
 *
 * ⚠️ PARAMETRE `setTargetAtTime` İLE SÜRÜLÜR: `setValueAtTime` her karede
 * çağrılınca perde basamak basamak zıplıyor ve "fermuar" (zipper) gürültüsü
 * çıkıyor. Üstel yaklaşma hem yumuşak hem ucuz.
 */
export type SurekliSes = {
  /** 0..1 yoğunluk (hız, kayma şiddeti…). */
  ayarla(v: number): void;
  /** Tamamen bırak — düğümler kapanır. */
  dur(): void;
  /** İsteğe bağlı: geçici TAM sessizlik (ör. geliştirici ayar paneli açıkken); `ayarla(0)` rölanti olabilir. */
  sessiz?(v: boolean): void;
};

const SESSIZ: SurekliSes = { ayarla() {}, dur() {} };
const bir = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * GO-KART MOTORU — yarış boyunca çalan, devri hızdan beslenen motor.
 * `motor()` tek atımlıktır (kalkış blibi); bu ise kapatılana kadar çalar.
 *
 * ⚠️ KULLANICI ŞARTI: **"Yarış oyununda ses çok kötü ve gürültülü, araba
 * go kart sesi istiyorum."** Önceki sürüm iki DETONE TESTERE + perdeyi
 * takip eden alçak geçiren süzgeçti; ölçüldü (gerçek grafik
 * `OfflineAudioContext` ile render edilip tayfı alındı):
 *   · zarf modülasyonu (AM) 0.075-0.13 → yani DÜZ BİR DRON. Motorun
 *     kulaktaki imzası perde değil ATEŞLEME DARBESİDİR; her çevrimde bir
 *     "pat". AM'si sıfıra yakın olan ses motor değil vızıltıdır.
 *   · −30 dB üstünde yalnız 7-10 harmonik: süzgeç f0×5'te kesiyordu.
 *   · süzgeç perdeyi TAKİP ettiği için tını bütün devirlerde AYNI,
 *     yalnız transpoze oluyordu — kulak bunu "sentezleyici süpürmesi"
 *     diye duyar, "gaz açılması" diye değil.
 *   · rölantide en güçlü bileşen 32 Hz'deydi (bir oktav alttaki sine):
 *     telefon hoparlörü orayı hiç basmıyor, yalnız tepe değeri yiyordu.
 *
 * YENİ KURULUM — küçük tek silindirli bir kart motorunun fiziği:
 *  1. **ATEŞLEME DARBESİ** (`kartDalgasi`): harmonikleri üstel inen özel
 *     dalga = zaman düzleminde DAR BİR DARBE. Perde = ateşleme frekansı
 *     (66 Hz ≈ rölanti, 250 Hz ≈ tavan devir — kart aralığı).
 *  2. **SABİT EGZOZ FORMANTLARI**: darbe, frekansı DEĞİŞMEYEN iki bant
 *     geçiren süzgeci çınlatır (470 Hz ve 1180 Hz). Egzoz borusunun boyu
 *     devirle değişmediği için gerçekte de sabittir; devir yükselince
 *     formanta ÇARPAN harmonik değişir — kartın o "vaaaa" geçişi budur.
 *  3. **RASP (hırıltı)**: ateşlemeyle KAPILANAN gürültü. Modülasyon aynı
 *     osilatörden alınır, yani gürültü patlamaları darbelerle tam aynı
 *     anda düşer (ayrı bir osilatör kullanılsaydı fazları bağımsız olur,
 *     hırıltı darbelerin arasına kayardı).
 *  4. **TAVAN SÜZGECİ** 2.6 kHz: çocuk kulağı için tepesi yuvarlanır.
 *     Gaz açıldıkça formant 2 ve rasp açılır — parlaklık YÜKle gelir.
 *
 * ⚠️ ARKA PLANDA KALMALI: kazanç tavanı bilerek çok düşük. Bu ses
 * soruların ve harf kayıtlarının ÜSTÜNE binerse oyunun asıl işini bozar.
 * Rölantide daha da kısıktır — hız arttıkça hem tizleşir hem yükselir,
 * yani çocuk gaza bastığını KULAKLA da duyar.
 *
 * ⚠️ HAZIR MP3 YOK: `gurultu`daki gerekçenin aynısı (paket boyutu, lisans,
 * ve bu ortamdan ses bankalarına erişim kapalı).
 */
/** Egzoz borusunun çınlama frekansları — DEVİRLE DEĞİŞMEZ (bkz. yukarı). */
const EGZOZ_1 = 470, EGZOZ_2 = 1180;
/** Darbe ne kadar dar: küçük değer = daha sivri darbe = daha çok harmonik. */
const DARBE_INIS = 0.13, DARBE_HARMONIK = 28;
/**
 * ⚠️ **PÜRÜZ (roughness) DARBE ORANIYLA AYNI ŞEY DEĞİL** — kullanıcı bu sesi
 * *"aşırı berbat"* diye bildirdi ve sebebi ölçüldü (`tools/perf/sesTayf.mjs`,
 * `pürüz` sütunu). İki sayı birden zirvedeydi:
 *  · `harm%` **0.999** — enerjinin tamamı ateşleme frekansının TAM katlarında.
 *    Yani ortada hiç gürültü yok: bu bir motor değil, matematiksel olarak
 *    kusursuz bir TON YIĞINI, yani elektronik bir vızıltı. (Kıyas: kullanıcının
 *    şikâyet ETMEDİĞİ otomobil motoru 0.31-0.88.) Var olan `rasp` katmanı bunu
 *    kurtaramıyordu, çünkü kapısı AYNI osilatörden sürülüyor — gürültü de
 *    kusursuz periyodik olup harmoniklerin üstüne katlanıyordu.
 *  · `pürüz` **2.44** (rölanti) — Zwicker & Fastl: %100 genlik modülasyonlu
 *    bir ses en kaba **~70 Hz** modülasyonda duyulur. Go-kart rölantide tam
 *    orada ateşliyor (66-68 Hz) ve darbe oranı 0.99, yani modülasyon derinliği
 *    ~%100. Önceki tur "darbe oranı motorun imzasıdır" diye o sayıyı 0.37'den
 *    0.99'a ÇIKARMIŞTI; ölçüt doğruydu ama tek başına kullanılınca sesi
 *    duyulabilecek EN SERT noktaya taşıdı.
 *
 * ⚠️ **ÇÖZÜM DARBEYİ YUMUŞATMAK DEĞİL** — darbenin üst harmonikleri (28 × 66 =
 * 1848 Hz) go-kart'ı telefon hoparlöründe AYAKTA TUTAN şey (bkz. otomobil
 * bloğu). Darbe aynen kalır; boşluklar DOLDURULUR ve periyot kusursuz olmaktan
 * çıkarılır:
 *  · `KART_YANMA` — ateşlemeye BAĞLI OLMAYAN sürekli yanma/emiş gürültüsü.
 *    Hem `harm%`i gerçekçi bir yere indirir hem darbeler arasını doldurarak
 *    modülasyon derinliğini, yani pürüzü düşürür. Bandı (1100 Hz) telefonun
 *    bastığı yer olduğu için duyulabilirliği AZALTMAZ, artırır.
 *  · `KART_TITREK` — çevrimden çevrime perde oynaması (sent). Gerçek yanma
 *    metronom değildir; `OscillatorNode` ise kusursuzdur. Harmonikleri
 *    ufacık dağıtmak "elektronik" damgasını kaldıran şeydir.
 *  · `KART_RASP_TABAN` — hırıltı kapısı artık TAM KAPANMIYOR. Sıfır taban
 *    hırıltıyı da kusursuz periyodik yapıyordu.
 */
const KART_YANMA = 0.4, KART_TITREK = 70, KART_RASP_TABAN = 0.06;
/** Dar darbenin düşük RMS'ini telafi eden sabit — ölçümle bulundu (aşağı bak). */
const TELAFI = 6;

let _kartDalga: PeriodicWave | null = null;
let _kartDalgaCtx: AudioContext | null = null;

/**
 * ATEŞLEME DARBESİ — harmonikleri `exp(-a·k)` ile inen özel dalga.
 * Zaman düzleminde dar bir tepe (Poisson çekirdeği) verir; testere
 * dalgasının aksine kulağa "sürekli vızıltı" değil "arka arkaya patlama"
 * gelir. Dalga bağlama bağlı olduğu için bağlamla birlikte önbelleklenir.
 */
let _salinimBuf: AudioBuffer | null = null;
/**
 * YAVAŞ SALINIM TAMPONU — ateşleme periyodunu çevrimden çevrime oynatır.
 *
 * ⚠️ Beyaz gürültü doğrudan `detune`a bağlanamaz: süzüldükten sonraki genliği
 * önceden bilinemez, tahminle katsayı verilirse titreşim ya hiç duyulmaz ya da
 * perdeyi dağıtır. Burada gürültü üç kez yumuşatılıp **±1'e normalleştirilir**,
 * böylece bağlanan kazanç DOĞRUDAN "kaç sent" demek olur.
 *
 * ⚠️ Tamponun SONU sıfıra iner: döngü noktasında değer sıçrarsa `detune`
 * bir kare içinde atlar ve tık duyulur.
 */
function salinimTamponu(ctx: AudioContext): AudioBuffer {
  if (_salinimBuf && _salinimBuf.sampleRate === ctx.sampleRate) return _salinimBuf;
  const n = Math.floor(ctx.sampleRate * 3);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const a = Math.exp(-2 * Math.PI * 18 / ctx.sampleRate);
  for (let gecis = 0; gecis < 3; gecis++) {
    let akip = 0;
    for (let i = 0; i < n; i++) { akip = a * akip + (1 - a) * d[i]; d[i] = akip; }
  }
  let tepe = 0;
  for (let i = 0; i < n; i++) tepe = Math.max(tepe, Math.abs(d[i]));
  if (tepe > 0) for (let i = 0; i < n; i++) d[i] /= tepe;
  const kuyruk = Math.floor(ctx.sampleRate * 0.15);
  for (let i = 0; i < kuyruk; i++) d[n - kuyruk + i] *= 1 - i / kuyruk;
  _salinimBuf = buf;
  return buf;
}

function kartDalgasi(ctx: AudioContext): PeriodicWave {
  if (_kartDalga && _kartDalgaCtx === ctx) return _kartDalga;
  const n = DARBE_HARMONIK + 1;
  const re = new Float32Array(n), im = new Float32Array(n);
  // im = 0 (hepsi kosinüs) → bütün harmonikler tek noktada toplanır, yani
  // darbe en sivri hâlinde olur. Faz dağıtılırsa darbe yayılıp dronlaşıyor.
  for (let k = 1; k <= DARBE_HARMONIK; k++) re[k] = Math.exp(-DARBE_INIS * k);
  _kartDalga = ctx.createPeriodicWave(re, im);
  _kartDalgaCtx = ctx;
  return _kartDalga;
}

export function motorDongusu(o?: {
  /** Ateşleme frekansı: rölanti → tavan devir (Hz). */
  bas?: number; tepe?: number; gain?: number;
  /** Egzoz formantının keskinliği. */
  q?: number;
}): SurekliSes {
  if (!sfxAcik()) return SESSIZ;
  const ctx = getCtx();
  if (!ctx) return SESSIZ;
  const bas = o?.bas ?? 68;
  const tepe = o?.tepe ?? 240;
  const tavan = o?.gain ?? 0.045;
  const q = o?.q ?? 1.7;
  const t0 = ctx.currentTime;

  const cikis = ctx.createGain();
  cikis.gain.setValueAtTime(0.0001, t0);
  cikis.gain.linearRampToValueAtTime(tavan * 0.5, t0 + 0.25);
  cikis.connect(surekliYol(ctx));

  // ⚠️ TELAFİ KAZANCI ŞART: darbe dalgası TEPE değerine göre ölçekleniyor
  // (`createPeriodicWave` öyle normalleştirir) ama enerjisi dar bir tepede
  // toplandığı için RMS'i testere dalgasının çok altında. Ölçüldü: aynı
  // `gain` ile yeni motor eskisinden 14 dB kısık çıktı, yani oyunda neredeyse
  // duyulmuyordu. `tavan` oyundaki karışım dengesi olarak kalsın diye telafi
  // AYRI bir düğümde; çağıran taraf sayıyı değiştirmek zorunda değil.
  const telafi = ctx.createGain();
  telafi.gain.setValueAtTime(TELAFI, t0);
  telafi.connect(cikis);

  // Tepeyi yuvarla: sivri darbe treni süzülmeden çocuk kulağına sert gelir.
  const tavanSuzgec = ctx.createBiquadFilter();
  tavanSuzgec.type = "lowpass";
  tavanSuzgec.frequency.setValueAtTime(3400, t0);
  tavanSuzgec.Q.value = 0.7;
  tavanSuzgec.connect(telafi);

  const bant = (hz: number, qq: number, kazanc: number) => {
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(hz, t0);
    f.Q.value = qq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(kazanc, t0);
    f.connect(g).connect(tavanSuzgec);
    return { f, g };
  };
  const formant1 = bant(EGZOZ_1, q, 1);
  const formant2 = bant(EGZOZ_2, q * 0.65, 0.25);
  // Gövde: telefon hoparlörünün basabildiği en alt bölge.
  const govde = ctx.createBiquadFilter();
  govde.type = "lowpass";
  govde.frequency.setValueAtTime(240, t0);
  govde.Q.value = 0.9;
  const govdeG = ctx.createGain();
  govdeG.gain.setValueAtTime(0.85, t0);
  govde.connect(govdeG).connect(tavanSuzgec);

  const osc = ctx.createOscillator();
  osc.setPeriodicWave(kartDalgasi(ctx));
  osc.frequency.setValueAtTime(bas, t0);
  osc.connect(formant1.f);
  osc.connect(formant2.f);
  osc.connect(govde);
  osc.start(t0);

  // TİTREK ATEŞLEME — perde çevrimden çevrime ±KART_TITREK sent gezinir.
  // Gerçek yanma metronom değildir; kusursuz periyot kulağa "elektronik"
  // gelir (ölçüm: harm% 0.999). Tampon ±1'e normalleştirilmiş olduğu için
  // kazanç doğrudan sent cinsindendir.
  const titrek = ctx.createBufferSource();
  titrek.buffer = salinimTamponu(ctx);
  titrek.loop = true;
  const titrekG = ctx.createGain();
  titrekG.gain.setValueAtTime(KART_TITREK, t0);
  titrek.connect(titrekG).connect(osc.detune);
  titrek.start(t0);

  // YANMA/EMİŞ GÜRÜLTÜSÜ — ateşlemeye BAĞLI DEĞİL, sürekli çalar. Darbeler
  // arasını doldurduğu için modülasyon derinliğini (pürüzü) düşürür ve sese
  // gerçek gürültü katar. Bandı telefonun bastığı yerde olduğu için
  // duyulabilirliği de artırır.
  const yanma = ctx.createBufferSource();
  yanma.buffer = gurultuTamponu(ctx);
  yanma.loop = true;
  const yanmaBant = ctx.createBiquadFilter();
  yanmaBant.type = "bandpass";
  yanmaBant.frequency.setValueAtTime(950, t0);
  yanmaBant.Q.value = 0.8;
  // ⚠️ GÜRÜLTÜNÜN TİZ KUYRUĞU AYRICA KESİLİR: bandpass Q 0.8 geniş olduğu
  // için üst ucu 3.4 kHz'lik genel tavana kadar uzanıyor ve ses "makine
  // havası" değil HIŞIRTI gibi duyuluyordu (tayf merkezi 2232 Hz). Q'yu
  // yükseltmek çözüm DEĞİL — dar bantlı gürültü ıslığa dönüyor (lastik
  // cıyaklamasında ölçülen tuzağın aynısı).
  const yanmaTiz = ctx.createBiquadFilter();
  yanmaTiz.type = "lowpass";
  yanmaTiz.frequency.setValueAtTime(2200, t0);
  yanmaTiz.Q.value = 0.7;
  const yanmaG = ctx.createGain();
  yanmaG.gain.setValueAtTime(KART_YANMA, t0);
  yanma.connect(yanmaBant).connect(yanmaTiz).connect(yanmaG).connect(tavanSuzgec);
  yanma.start(t0);

  // RASP — ateşlemeyle kapılanan gürültü. Kapı kazancının KENDİ değeri 0;
  // sesi tamamen modülasyon açıyor, yani gürültü ancak darbe anında duyulur.
  const rasp = ctx.createBufferSource();
  rasp.buffer = gurultuTamponu(ctx);
  rasp.loop = true;
  const raspBant = ctx.createBiquadFilter();
  raspBant.type = "bandpass";
  raspBant.frequency.setValueAtTime(1500, t0);
  raspBant.Q.value = 1;
  const raspKapi = ctx.createGain();
  // ⚠️ TABAN ARTIK SIFIR DEĞİL: kapı tamamen kapanınca hırıltı da kusursuz
  // periyodik oluyor ve gürültü olmaktan çıkıp harmoniklerin üstüne
  // katlanıyordu. Şimdi ducking yapıyor, susmuyor.
  raspKapi.gain.setValueAtTime(KART_RASP_TABAN, t0);
  const raspMod = ctx.createGain();
  raspMod.gain.setValueAtTime(0.10, t0);
  osc.connect(raspMod);
  raspMod.connect(raspKapi.gain);
  rasp.connect(raspBant).connect(raspKapi).connect(tavanSuzgec);
  rasp.start(t0);

  let bitti = false;
  /** 🎚️ Geçici TAM sessizlik (`sessiz`): `ayarla` çıkış kazancını açmaz. */
  let susuk = false;
  let sonK = 0;
  return {
    ayarla(v) {
      if (bitti) return;
      const k = bir(v);
      sonK = k;
      const hz = bas + (tepe - bas) * k;
      const now = ctx.currentTime;
      osc.frequency.setTargetAtTime(hz, now, 0.08);
      // ⚠️ FORMANTLAR YERİNDE KALIR, yalnız AĞIRLIKLARI değişir: gaz
      // açıldıkça üst formant ve hırıltı açılır. Perdeyle birlikte kaydırmak
      // eski sürümün hatasıydı — tını sabit kalıyor, ses "sentez süpürmesi"
      // gibi duyuluyordu.
      formant2.g.gain.setTargetAtTime(0.25 + 0.5 * k, now, 0.12);
      raspMod.gain.setTargetAtTime(0.10 + 0.16 * k, now, 0.12);
      yanmaG.gain.setTargetAtTime(KART_YANMA * (1 + 0.25 * k), now, 0.12);
        cikis.gain.setTargetAtTime(susuk ? 0 : tavan * (0.5 + 0.5 * k), now, 0.12);
    },
    sessiz(v) {
      if (bitti || susuk === v) return;
      susuk = v;
      cikis.gain.setTargetAtTime(v ? 0 : tavan * (0.5 + 0.5 * sonK), ctx.currentTime, 0.12);
    },
    dur() {
      if (bitti) return;
      bitti = true;
      const now = ctx.currentTime;
      cikis.gain.cancelScheduledValues(now);
      cikis.gain.setTargetAtTime(0, now, 0.05);
      try { osc.stop(now + 0.4); } catch { /* */ }
      try { rasp.stop(now + 0.4); } catch { /* */ }
      try { titrek.stop(now + 0.4); } catch { /* */ }
      try { yanma.stop(now + 0.4); } catch { /* */ }
    },
  };
}

/**
 * KART MOTORU — GERÇEK KAYIT (sentez değil).
 *
 * Kullanıcı sentezi iki kez reddetti (*"ses çok kötü ve gürültülü"*, sonra
 * *"aşırı berbat"*) ve hazır kayıt istedi. Kayıtlar bulundu ve ÖLÇÜLDÜ:
 * `public/audio/motor/step_0..5.wav` — **CC0 1.0**, yazar domasx2, banditracer
 * yarış oyunu için hazırlanmış altı döngü. Köken ve doğrulama zinciri
 * `public/audio/motor/LICENSE.md` içinde (dosya boyutları OpenGameArt'ın
 * listesiyle birebir tutuyor).
 *
 * ⚠️ **ASIL FARK `crest`, `harm%` DEĞİLMİŞ.** Sentezi düzeltirken gürültü
 * oranını hedeflemiştim; gerçek kayıt ölçülünce görüldü ki o da harmonik
 * (harm% 0.94-0.98, sentezin 0.999'una yakın). Ayrışan sayı TEPE ÇARPANI:
 * kayıtlar **1.87**, sentezin darbe treni **~4.9**. Sivri darbe kulakta
 * VIZILTI, yoğun ve yayvan dalga UĞULTUdur. Pürüz de 2.2-2.4 → **1.5-1.6**.
 *
 * ⚠️ **KAYITLAR 1.0 PERDEDE ÇALINMAZ.** Altısının tayf merkezi 525-671 Hz,
 * yani küçük telefon hoparlörünün basamadığı bölgenin (~700 Hz) ALTINDA —
 * olduğu gibi çalınsa Honor 9x'te yine "ses gitmiş" olurdu (otomobil
 * motorunda ölçülen tuzağın aynısı). `playbackRate` perdeyi yukarı taşırken
 * tayf merkezini de birlikte taşıyor.
 *
 * ⚠️ **İKİ KOMŞU AYNI PERDEDE ÇALAR.** Basamakların kendi f0'ları farklı
 * (43.5 … 76.3 Hz); her kaynağa AYRI `playbackRate` verilir ki ikisi de
 * hedef perdeye otursun. Böylece çapraz geçiş perdeyi değil yalnız TINIYI
 * değiştirir — örnekleyici sentezlerin standart kuralı. Tek rate verilseydi
 * geçiş anında iki ayrı perde duyulup akort bozuk çıkardı.
 *
 * ⚠️ **ALTI KAYNAK DA BAŞTAN BAŞLAR ve hiç durmaz**, yalnız kazançları
 * değişir: `AudioBufferSourceNode` yeniden başlatılamaz, basamak değişiminde
 * yeni kaynak kurmak tık sesi üretir.
 */
const KART_KAYIT = [0, 1, 2, 3, 4, 5].map((i) => `/audio/motor/step_${i}.wav`);
/** Ölçülen ateşleme frekansları (otokorelasyon, `tools/perf/` ölçütleri). */
const KART_KAYIT_F0 = [43.5, 61.5, 65.6, 68.8, 72.3, 76.3];
/**
 * Harmonik üretecin karışım oranı. Ölçüyle seçildi: telefon hoparlörü
 * modelinden geçen ses bu değerle sentez motoruyla aynı düzeye çıkıyor.
 * ⚠️ Yükseltmek sesi "gürültülü" yapar (kullanıcının ilk şikâyeti) —
 * üreteç harmonik katar, fazlası tınıyı cızırtıya çevirir.
 */
const KART_URETEC = 4.5;
/** Telefonun hiç basamadığı dip — orada kalan enerji yalnız yer kaplıyor. */
const KART_HPF = 500;
/** Doğrudan (bas) yolun payı: kayıtların kendi tınısı korunsun diye 0 değil. */
const KART_GOVDE = 0.25;
/** Tayf ameliyatından sonra kaybedilen düzeyi geri veren telafi (ölçüldü). */
const KART_TELAFI = 5;
let _kartBuf: AudioBuffer[] | null = null;
let _kartBufCtx: AudioContext | null = null;
let _kartYukleme: Promise<AudioBuffer[]> | null = null;

function kartKayitlariYukle(ctx: AudioContext): Promise<AudioBuffer[]> {
  if (_kartBuf && _kartBufCtx === ctx) return Promise.resolve(_kartBuf);
  if (_kartYukleme && _kartBufCtx === ctx) return _kartYukleme;
  _kartBufCtx = ctx;
  _kartYukleme = Promise.all(
    KART_KAYIT.map((u) =>
      fetch(u).then((r) => {
        if (!r.ok) throw new Error(`motor kaydı yok: ${u}`);
        return r.arrayBuffer();
      }).then((b) => ctx.decodeAudioData(b)),
    ),
  ).then((bufs) => { _kartBuf = bufs; return bufs; });
  return _kartYukleme;
}

/**
 * Kayıt tabanlı kart motoru. `motorDongusu` ile AYNI arayüz (`SurekliSes`),
 * böylece oyun tarafında tek satır değişiyor.
 *
 * ⚠️ Kayıtlar inemezse (ağ/dosya hatası) SESSİZ KALMAZ — `motorDongusu`
 * sentezine düşer. Oyunun motoru susmasın diye.
 */
export function kartMotorKaydi(o?: {
  bas?: number; tepe?: number; gain?: number;
}): SurekliSes {
  if (!sfxAcik()) return SESSIZ;
  const ctx = getCtx();
  if (!ctx) return SESSIZ;
  const bas = o?.bas ?? 66;
  const tepe = o?.tepe ?? 250;
  const tavan = o?.gain ?? 0.055;
  const t0 = ctx.currentTime;

  const cikis = ctx.createGain();
  // ⚠️ AÇILIŞ RAMPASI YOK, bile bile: `uygula()` kazancı zaten
  // `setTargetAtTime` ile sürüyor ve 0.12 sn'lik zaman sabiti yumuşak bir
  // açılış veriyor. İkisi birlikte kullanılınca otomasyon olayları çakışıyor
  // (zamanlanmış rampanın üstüne hedef yazılıyor) ve kazanç ayarları
  // beklenen etkiyi yapmıyordu — ölçümde 3.9 dB'lik bir değişiklik 0.8 dB
  // olarak görünmüştü.
  cikis.gain.setValueAtTime(0.0001, t0);
  cikis.connect(surekliYol(ctx));

  // Çocuk kulağı için tiz tavanı — kayıtların üst ucu perdeyle birlikte
  // yükseliyor, kelepçesiz bırakılırsa tam gazda cırlak duyuluyor.
  const tiz = ctx.createBiquadFilter();
  tiz.type = "lowpass";
  tiz.frequency.setValueAtTime(5200, t0);
  tiz.Q.value = 0.7;
  tiz.connect(cikis);

  // ⚠️ **HAM KAYIT TELEFONDA DUYULMUYOR — ÖLÇÜLDÜ.** Kayıtlar yakından
  // alınmış yarış arabası sesi, yani BAS AĞIRLIKLI: sürekli hâlde tayf
  // merkezi perde düzeltmesinden SONRA bile 324-546 Hz, küçük telefon
  // hoparlörünün tabanının (~700 Hz) altında. Olduğu gibi bağlanınca küçük
  // hoparlör modelinden geçen ses rölantide **−78.2 dB** çıkıyordu — sentez
  // motorunun (−38.5) **40 dB** altı, yani kullanıcının Honor 9x'te bildirdiği
  // "ses gitmiş" hatasının birebir aynısı. Gerçek kayıt kullanmak tek başına
  // yetmiyor; TAYFI TELEFONUN ÇALIŞTIĞI BANDA taşımak gerekiyor.
  const presence = ctx.createBiquadFilter();
  presence.type = "peaking";
  presence.frequency.setValueAtTime(1350, t0);
  presence.Q.value = 0.9;
  presence.gain.setValueAtTime(9, t0);
  const telafi = ctx.createGain();
  telafi.gain.setValueAtTime(KART_TELAFI, t0);
  presence.connect(telafi).connect(tiz);

  // Telefonun hiç basamadığı dibi at: orada kalan enerji duyulmuyor ama
  // kompresörde/şekillendiricide yer kaplayıp DUYULAN katmanları kısıyor
  // (otomobil motorundaki 15 Hz'lik `sub` ile aynı gerekçe).
  const dip = ctx.createBiquadFilter();
  dip.type = "highpass";
  dip.frequency.setValueAtTime(KART_HPF, t0);
  dip.Q.value = 0.7;
  const govdeG = ctx.createGain();
  govdeG.gain.setValueAtTime(KART_GOVDE, t0);
  dip.connect(govdeG).connect(presence);

  // ⚠️ **HARMONİK ÜRETEÇ (exciter)** — perdeyi KAYBETMEDEN sesi telefon
  // bandına taşır. Alçak gövde bir şekillendiriciden geçirilip harmonikleri
  // üretiliyor, sonra yalnız 700-3500 Hz arası alınıp ana sinyale
  // KARIŞTIRILIYOR. Kulak temel frekansı üst harmoniklerden geri kuruyor
  // (eksik temel / residue perdesi) — gerçek bir arabanın telefondan
  // duyulması da böyle. Bandı yükseltmek yerine harmonik üretmek şart:
  // olmayan enerjiyi süzgeç geçiremez.
  const uretecBant = ctx.createBiquadFilter();
  uretecBant.type = "bandpass";
  uretecBant.frequency.setValueAtTime(320, t0);
  uretecBant.Q.value = 0.6;
  const uretec = ctx.createWaveShaper();
  {
    const n = 2048, egri = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      // Asimetrik yumuşak kırpma: hem TEK hem ÇİFT harmonik üretir.
      // Simetrik olsaydı yalnız tek harmonikler çıkar, ses "klarnet"leşirdi.
      egri[i] = Math.tanh(2.6 * x) * 0.82 + 0.18 * Math.tanh(3.4 * x * x * Math.sign(x));
    }
    uretec.curve = egri;
    uretec.oversample = "2x";
  }
  const uretecUst = ctx.createBiquadFilter();
  uretecUst.type = "bandpass";
  uretecUst.frequency.setValueAtTime(1500, t0);
  uretecUst.Q.value = 0.5;
  const uretecG = ctx.createGain();
  uretecG.gain.setValueAtTime(KART_URETEC, t0);
  uretecBant.connect(uretec).connect(uretecUst).connect(uretecG).connect(presence);

  let bitti = false;
  let kaynaklar: { src: AudioBufferSourceNode; g: GainNode }[] = [];
  let sonK = 0;
  /** 🎚️ Geçici TAM sessizlik (`sessiz`): `ayarla` çıkış kazancını açmaz. */
  let susuk = false;
  let yedek: SurekliSes | null = null;

  const uygula = (k: number) => {
    if (!kaynaklar.length) return;
    const now = ctx.currentTime;
    // Hedef perde ÜSTEL ilerler — perde kulakta logaritmiktir.
    const hedef = bas * Math.pow(tepe / bas, k);
    const p = k * (KART_KAYIT_F0.length - 1);
    const i = Math.min(KART_KAYIT_F0.length - 2, Math.max(0, Math.floor(p)));
    const frac = Math.min(1, Math.max(0, p - i));
    for (let j = 0; j < kaynaklar.length; j++) {
      // Eşit güçlü çapraz geçiş: toplam yükseklik geçiş ortasında çökmesin.
      const g = j === i ? Math.cos(frac * Math.PI / 2)
        : j === i + 1 ? Math.sin(frac * Math.PI / 2) : 0;
      kaynaklar[j].g.gain.setTargetAtTime(g, now, 0.08);
      if (g > 0.001) {
        kaynaklar[j].src.playbackRate.setTargetAtTime(
          hedef / KART_KAYIT_F0[j], now, 0.08);
      }
    }
    // ⚠️ **ÜRETEÇ GAZLA TERS ÇALIŞIR.** Ölçüldü: ham kayıtta rölanti ile tam
    // gaz arasında telefonda **24 dB** fark vardı — rölantide kayıt bas
    // bölgede duruyor, tam gazda `playbackRate` onu telefonun bandına zaten
    // taşıyor. Üstüne bir de "gaz açıldıkça yükselsin" konunca fark
    // katlanıyordu: çocuk başlangıç çizgisinde motoru hiç duymuyor, sonra
    // ses patlıyordu. Üreteç rölantide GÜÇLÜ, tam gazda ZAYIF sürülerek
    // eğri düzleştiriliyor.
    uretecG.gain.setTargetAtTime(
      KART_URETEC * (2.2 - 1.6 * k), now, 0.12);
    // ⚠️ Ham kazanç gazla hafif DÜŞER, çünkü telefonun kendi tepkisi zaten
    // yükseltiyor (perde yukarı → enerji hoparlörün bandına giriyor). İkisi
    // toplanınca kulakta ~9 dB'lik doğal bir yükseliş kalıyor; düşürülmezse
    // tam gazda motor soru sesini bastırıyordu.
    cikis.gain.setTargetAtTime(susuk ? 0 : tavan * (1 - 0.62 * k), now, 0.12);
  };

  kartKayitlariYukle(ctx).then((bufs) => {
    if (bitti) return;
    const now = ctx.currentTime;
    kaynaklar = bufs.map((buf, j) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.playbackRate.setValueAtTime(bas / KART_KAYIT_F0[j], now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, now);
      src.connect(g);
      g.connect(dip);
      g.connect(uretecBant);
      src.start(now);
      return { src, g };
    });
    uygula(sonK);
  }).catch(() => {
    if (bitti) return;
    // Kayıt inmedi → sentez motoruna düş, oyun sessiz kalmasın.
    try { cikis.disconnect(); } catch { /* */ }
    yedek = motorDongusu({ bas, tepe, gain: 0.042 });
    if (susuk) yedek.sessiz?.(true);
    yedek.ayarla(sonK);
  });

  return {
    ayarla(v) {
      if (bitti) return;
      sonK = bir(v);
      if (yedek) { yedek.ayarla(sonK); return; }
      uygula(sonK);
    },
    sessiz(v) {
      if (bitti || susuk === v) return;
      susuk = v;
      if (yedek) { yedek.sessiz?.(v); return; }
      uygula(sonK);   // kayıt henüz inmediyse kazanç zaten ~0; inince `uygula` susuk'a bakar
    },
    dur() {
      if (bitti) return;
      bitti = true;
      if (yedek) { yedek.dur(); return; }
      const now = ctx.currentTime;
      cikis.gain.cancelScheduledValues(now);
      cikis.gain.setTargetAtTime(0, now, 0.05);
      for (const { src } of kaynaklar) {
        try { src.stop(now + 0.4); } catch { /* */ }
      }
      kaynaklar = [];
    },
  };
}

const KART_SEDAN_URL = "/audio/motor/sedan_engine_loop.ogg";
let _kartSedanBuf: AudioBuffer | null = null;
let _kartSedanCtx: AudioContext | null = null;
let _kartSedanYukleme: Promise<AudioBuffer> | null = null;

function kartSedanYukle(ctx: AudioContext): Promise<AudioBuffer> {
  if (_kartSedanBuf && _kartSedanCtx === ctx) return Promise.resolve(_kartSedanBuf);
  if (_kartSedanYukleme && _kartSedanCtx === ctx) return _kartSedanYukleme;
  _kartSedanCtx = ctx;
  _kartSedanYukleme = fetch(KART_SEDAN_URL)
    .then((r) => {
      if (!r.ok) throw new Error(`sedan motor kaydı yok: ${KART_SEDAN_URL}`);
      return r.arrayBuffer();
    })
    .then((b) => ctx.decodeAudioData(b))
    .then((buf) => { _kartSedanBuf = buf; return buf; });
  return _kartSedanYukleme;
}

/**
 * Freesound #748027 — "Sedan engine loop" için tek-kayıt motor katmanı.
 *
 * Orijinal dosya CC0'dır ve 17 sn stereo OGG'dir. Tek kayıt olduğu için
 * aşırı pitch-shift yapmıyoruz: 0.88× → 1.36×. Bu aralık devir hissi verir
 * ama sesi çizgi-film motoruna çevirecek kadar inceltmez.
 *
 * Dosya henüz projede yoksa / decode edilemezse mevcut altı-kademeli CC0
 * kart motoruna otomatik düşer. Böylece eksik asset oyunu sessiz bırakmaz.
 */
export function kartSedanMotorKaydi(o?: {
  gain?: number;
  minRate?: number;
  maxRate?: number;
}): SurekliSes {
  if (!sfxAcik()) return SESSIZ;
  const ctx = getCtx();
  if (!ctx) return SESSIZ;

  const tavan = o?.gain ?? 0.055;
  const minRate = o?.minRate ?? 0.98;
  const maxRate = o?.maxRate ?? 1.48;
  const t0 = ctx.currentTime;

  const cikis = ctx.createGain();
  cikis.gain.setValueAtTime(0.0001, t0);

  // Küçük telefon hoparlöründe motor tamamen alta gömülmesin ama cırlamasın.
  const hpf = ctx.createBiquadFilter();
  hpf.type = "highpass";
  hpf.frequency.setValueAtTime(110, t0);
  hpf.Q.value = 0.65;

  const presence = ctx.createBiquadFilter();
  presence.type = "peaking";
  presence.frequency.setValueAtTime(1050, t0);
  presence.Q.value = 0.8;
  presence.gain.setValueAtTime(3.5, t0);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.frequency.setValueAtTime(5200, t0);
  lpf.Q.value = 0.7;

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.setValueAtTime(-18, t0);
  comp.knee.setValueAtTime(12, t0);
  comp.ratio.setValueAtTime(3, t0);
  comp.attack.setValueAtTime(0.008, t0);
  comp.release.setValueAtTime(0.18, t0);

  hpf.connect(presence).connect(lpf).connect(comp).connect(cikis).connect(surekliYol(ctx));

  let bitti = false;
  let sonK = 0;
  /** 🎚️ Geliştirici ayar paneli açıkken motor TAM susar (`ayarla(0)` rölantidir, sessizlik değil). */
  let susuk = false;
  let src: AudioBufferSourceNode | null = null;
  let yedek: SurekliSes | null = null;

  const uygula = (k: number) => {
    if (!src) return;
    const now = ctx.currentTime;
    const rate = minRate * Math.pow(maxRate / minRate, k);
    src.playbackRate.setTargetAtTime(rate, now, 0.10);
    // Hızlandıkça biraz canlanır; soru seslerini bastıracak kadar yükselmez.
    cikis.gain.setTargetAtTime(susuk ? 0 : tavan * (0.72 + 0.28 * k), now, 0.12);
    // Tam gazda tizler biraz açılır, rölantide daha yumuşaktır.
    lpf.frequency.setTargetAtTime(3900 + 1500 * k, now, 0.14);
  };

  kartSedanYukle(ctx).then((buf) => {
    if (bitti) return;
    const now = ctx.currentTime;
    src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.setValueAtTime(minRate, now);
    src.connect(hpf);
    src.start(now);
    uygula(sonK);
  }).catch(() => {
    if (bitti) return;
    try { cikis.disconnect(); } catch { /* ignore */ }
    yedek = kartMotorKaydi({ bas: 66, tepe: 250, gain: 0.036 });
    if (susuk) yedek.sessiz?.(true);
    yedek.ayarla(sonK);
  });

  return {
    ayarla(v) {
      if (bitti) return;
      sonK = bir(v);
      if (yedek) { yedek.ayarla(sonK); return; }
      uygula(sonK);
    },
    sessiz(v) {
      if (bitti || susuk === v) return;
      susuk = v;
      // Yedek zincir (`kartMotorKaydi` → `motorDongusu`) de TAM susar; `ayarla(0)` rölanti olurdu.
      if (yedek) { yedek.sessiz?.(v); return; }
      uygula(sonK);
    },
    dur() {
      if (bitti) return;
      bitti = true;
      if (yedek) { yedek.dur(); return; }
      const now = ctx.currentTime;
      cikis.gain.cancelScheduledValues(now);
      cikis.gain.setTargetAtTime(0, now, 0.05);
      if (src) {
        try { src.stop(now + 0.35); } catch { /* ignore */ }
        src = null;
      }
    },
  };
}

/**
 * OTOMOBİL MOTORU — dört silindirli benzinli motor hissi.
 *
 * Önceki `motorDongusu` go-kart için tasarlanmış darbe/formant senteziydi;
 * Gaz Ver oyununda fazla mekanik ve vızıltılı kalıyordu. Bu sürüm otomobil
 * motorunda duyulan üç katmanı birlikte kurar:
 *  1) 4-zamanlı / 4-silindir ateşleme frekansı + zengin ama yumuşak harmonikler,
 *  2) sabit egzoz/karoser rezonansları,
 *  3) gazla açılan emiş + mekanik hava gürültüsü.
 *
 * Hız yükseldikçe yalnız PERDE değil, parlaklık ve emiş de artar. Bu yüzden
 * ses "bir osilatörü hızlandırıyorum" yerine yüklenen bir motor gibi değişir.
 */
let _arabaDalga: PeriodicWave | null = null;
let _arabaDalgaCtx: AudioContext | null = null;

/**
 * ⚠️ **HARMONİK SAYISI TELEFONUN BASABİLDİĞİ BANDA GÖRE SEÇİLİR, KULAĞA GÖRE
 * DEĞİL.** Kullanıcı bildirdi: *"Honor 9x telefonla denedim araba sesi gitmiş
 * gibiydi ya da sesi azalmış."* ÖLÇÜLDÜ (`tools/perf/hoparlor.mjs`, sesi
 * küçük hoparlör modelinden geçirip iki RMS'i kıyaslar): araba motoru
 * telefonda rölantide **−83.5 dB** çıkıyordu — "doğru cevap" ding'inin
 * **50 dB** altı, yani hiç yok.
 *
 * Sebep tek bir çarpma: dalganın harmoniği **20** taneydi ve 4 silindirli bir
 * motor rölantide saniyede 30 kez ateşliyor (900 rpm / 60 × 2). 20 × 30 Hz =
 * dalganın EN ÜST frekansı **600 Hz** — küçük telefon hoparlörü ise ~700 Hz'in
 * altını hiç basmıyor. Yani rölantide üretilen sesin TAMAMI hoparlörün
 * çalışmadığı bölgedeydi; süzgeçler olmayan enerjiyi geçiremez. (Go-kart'ın
 * aynı yerde sağ kalmasının sebebi de bu: 28 harmonik × 66 Hz = 1848 Hz.)
 *
 * ⚠️ **ÇÖZÜM "HEPSİNİ AÇMAK" DEĞİL, İKİ EĞİMLİ SIRT**: harmonikleri düz
 * bırakmak jiletten bir darbe treni verir — kullanıcının go-kart'ta zaten
 * reddettiği "mekanik/vızıltılı" ses (bkz. bu bloğun üstü). Bu yüzden tayf
 * iki terimin toplamı:
 *  · **gövde** `exp(-0.16k)/k^0.35` — ilk harmonikler, otomobilin dolgun ve
 *    yumuşak alt ucu. Kulaklıkta/tablette duyulan karakter budur.
 *  · **taşıyıcı sırtı** `0.16·exp(-0.016k)` — çok yavaş inen uzun bir kuyruk.
 *    Tek işi rölantide bile telefon bandına (700 Hz – 4.5 kHz) taşıyıcı
 *    koymak; tınıyı SABİT FREKANSLI süzgeçler (formantlar + `post`) biçimler.
 * Rölantide k=150 → 4500 Hz. Tam gazda üst harmonikler Nyquist'i aşıyor,
 * `OscillatorNode` onları kendiliğinden eliyor (band-limited olmak zorunda).
 *
 * ⚠️ Perde bilgisi KAYBOLMUYOR: telefon 30 Hz'i basmasa da kulak, aralıklı
 * duran üst harmoniklerden ateşleme periyodunu geri kuruyor (eksik temel /
 * residue perdesi). Gerçek bir arabanın telefondan duyulması da böyle.
 */
const ARABA_HARMONIK = 150;
/** `post` süzgecinin rölanti tavanı — telefon bandını kesmeyecek kadar açık. */
const ARABA_TAVAN = 2600;
/**
 * Tepeye göre normalleştirilen dalganın kaybettiği RMS'i geri verir — go-kart'ın
 * `TELAFI`siyle aynı iş. Değer ÖLÇÜLDÜ, seçilmedi: uzun harmonik kuyruğu dalgayı
 * sivrilttiği için tepe-normalize RMS 0.267 → 0.115'e düşüyor, yani **7.3 dB**.
 * ⚠️ Eksik sesi buradan kapatma: bu düğüm kompresörden ÖNCE, fazlası sesi
 * yükseltmez yalnız sıkıştırır (ölçüldü: +6 dB giriş → +3.4 dB çıkış) ve gazın
 * dinamiğini düzler. Karışım dengesi çağıranın `gain`idir.
 */
const ARABA_TELAFI = 2.3;

function arabaMotorDalgasi(ctx: AudioContext): PeriodicWave {
  if (_arabaDalga && _arabaDalgaCtx === ctx) return _arabaDalga;

  const re = new Float32Array(ARABA_HARMONIK + 1);
  const im = new Float32Array(ARABA_HARMONIK + 1);
  for (let k = 1; k <= ARABA_HARMONIK; k++) {
    // Gövde: alt harmonikler, otomobilin dolgun alt ucu.
    const govde = Math.exp(-0.16 * k) / Math.pow(k, 0.35);
    // Taşıyıcı sırtı: telefon hoparlörünün bastığı banda kadar uzanan kuyruk.
    const tasiyici = 0.16 * Math.exp(-0.016 * k);
    const amp = govde + tasiyici;
    // Tam faz hizası "testere/synth" gibi duyulur. Sabit küçük faz sapmaları
    // motorun her harmonikte aynı anda parlamasını kırar.
    // ⚠️ Uzun kuyrukta faz dağıtmak AYRICA şart: hepsi hizalı olsaydı 150
    // harmonik tek noktada toplanıp jilet gibi bir darbe olurdu (tepe yükselir,
    // `createPeriodicWave` tepeye göre normalleştirdiği için RMS düşer).
    const faz = k <= 3 ? 0 : Math.sin(k * 12.9898) * 0.72;
    re[k] = amp * Math.cos(faz);
    im[k] = amp * Math.sin(faz);
  }
  _arabaDalga = ctx.createPeriodicWave(re, im, { disableNormalization: false });
  _arabaDalgaCtx = ctx;
  return _arabaDalga;
}

export function arabaMotorDongusu(o?: {
  /** Yaklaşık rölanti / üst devir. */
  idleRpm?: number;
  maxRpm?: number;
  /** Genel ses seviyesi. */
  gain?: number;
}): SurekliSes {
  if (!sfxAcik()) return SESSIZ;
  const ctx = getCtx();
  if (!ctx) return SESSIZ;

  const idleRpm = o?.idleRpm ?? 900;
  const maxRpm = o?.maxRpm ?? 5600;
  const masterGain = o?.gain ?? 0.055;
  const t0 = ctx.currentTime;

  // Son çıkış: soft clip + değişken LPF + kompresör.
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, t0);

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-18, t0);
  compressor.knee.setValueAtTime(18, t0);
  compressor.ratio.setValueAtTime(3.2, t0);
  compressor.attack.setValueAtTime(0.006, t0);
  compressor.release.setValueAtTime(0.16, t0);

  // ⚠️ TAVAN 1450 Hz İDİ: dalga zenginleştirilse bile bu süzgeç telefonun
  // çalıştığı bandın TAM ALTINDA kapanıyor, yani yeni taşıyıcıları kesip
  // atardı. Rölantide 2600, tam gazda 5200 Hz — parlaklık yine YÜKle geliyor
  // (motor hissi orada), ama açık uç artık hoparlörün bandını kapsıyor.
  const post = ctx.createBiquadFilter();
  post.type = "lowpass";
  post.frequency.setValueAtTime(ARABA_TAVAN, t0);
  post.Q.setValueAtTime(0.55, t0);

  const drive = ctx.createWaveShaper();
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    curve[i] = Math.tanh(x * 1.7);
  }
  drive.curve = curve;
  drive.oversample = "2x";

  // ⚠️ TELAFİ KAZANCI ŞART (go-kart'taki `TELAFI` ile aynı gerekçe):
  // `createPeriodicWave` dalgayı TEPE değerine göre normalleştirir, uzun
  // harmonik kuyruğu olan bir darbenin RMS'i ise tepesinin çok altında kalır.
  // Bu yüzden araba motoru KULAKLIKTA BİLE go-kart'ın 12.5 dB altındaydı
  // (ölçüldü: −48.3 dB / −35.3 dB) — telafi düğümü hiç konmamıştı.
  const telafi = ctx.createGain();
  telafi.gain.setValueAtTime(ARABA_TELAFI, t0);

  drive.connect(telafi).connect(post).connect(compressor).connect(master).connect(surekliYol(ctx));

  // 4 silindir / 4 zaman: ateşleme frekansı = RPM/60 × 2.
  const fire = ctx.createOscillator();
  fire.setPeriodicWave(arabaMotorDalgasi(ctx));
  fire.frequency.setValueAtTime((idleRpm / 60) * 2, t0);

  const fireGain = ctx.createGain();
  fireGain.gain.setValueAtTime(0.34, t0);
  fire.connect(fireGain);

  // Direkt gövde.
  const dry = ctx.createGain();
  dry.gain.setValueAtTime(0.22, t0);
  fireGain.connect(dry).connect(drive);

  // Egzoz/karoser rezonansları. Frekanslar sabit kalır; motor devri değişince
  // hangi harmonik bu bantlara denk geliyorsa o öne çıkar.
  const band = (hz: number, q: number, gain: number) => {
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(hz, t0);
    f.Q.setValueAtTime(q, t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    fireGain.connect(f).connect(g).connect(drive);
    return g;
  };
  // ⚠️ **MERDİVEN TERSTEN KURULMUŞTU**: en yüksek kazanç 185 Hz'deydi (0.68),
  // en kısığı 1120 Hz'de (0.12) — yani enerjinin çoğu telefonun basamadığı
  // yere, en azı basabildiği yere konuyordu. Frekanslar da aşağı çekilmişti.
  // Yeni yerleşim: gövde bandı DURUYOR (kulaklıkta/tablette otomobil hissini
  // o veriyor) ama kazancı düştü; asıl "egzoz sesi" 900 Hz'e, hırıltı 1750'ye
  // taşındı ve ikisi karışımın en yükseği oldu.
  // ⚠️ Egzoz Q'su 1.7 → 1.25: 900 Hz'de dar bir tepe "honk" gibi duyuluyor;
  // otomobili go-kart'tan ayıran şey tam da bandın GENİŞ olması.
  const lowBody = band(185, 1.15, 0.30);
  const exhaust = band(900, 1.25, 0.80);
  const bark = band(1750, 1.1, 0.34);

  // Alt gövde: kulaklıkta/tablette rölanti "boş" duyulmasın.
  // ⚠️ TELEFONDA HİÇBİR İŞE YARAMAZ, üstelik BEDELİ VAR: rölantide bu sine
  // `idleRpm/60` = **15 Hz**, yani insan işitme tabanının (20 Hz) altında —
  // hiçbir cihazda ses değil. Buna karşılık `tanh` şekillendiricisinde ve
  // kompresörde yer kaplayıp DUYULAN katmanları kısıyordu. Kazanç 0.085 →
  // 0.03: gövde hissi kalsın, tepe payını yemesin.
  const sub = ctx.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime((idleRpm / 60), t0);
  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.03, t0);
  sub.connect(subGain).connect(drive);

  // Emiş + mekanik hava. Gürültü tek kaynaktan iki farklı banda ayrılır.
  const noise = ctx.createBufferSource();
  noise.buffer = gurultuTamponu(ctx);
  noise.loop = true;

  const intakeF = ctx.createBiquadFilter();
  intakeF.type = "lowpass";
  intakeF.frequency.setValueAtTime(520, t0);
  intakeF.Q.setValueAtTime(0.75, t0);
  const intakeG = ctx.createGain();
  intakeG.gain.setValueAtTime(0.006, t0);
  noise.connect(intakeF).connect(intakeG).connect(drive);

  const mechF = ctx.createBiquadFilter();
  mechF.type = "bandpass";
  mechF.frequency.setValueAtTime(2100, t0);
  mechF.Q.setValueAtTime(0.65, t0);
  const mechG = ctx.createGain();
  mechG.gain.setValueAtTime(0.002, t0);
  noise.connect(mechF).connect(mechG).connect(drive);

  fire.start(t0);
  sub.start(t0);
  noise.start(t0);

  // Yumuşak rölanti girişi.
  master.gain.linearRampToValueAtTime(masterGain * 0.42, t0 + 0.18);

  let bitti = false;
  return {
    ayarla(v) {
      if (bitti) return;
      const k = bir(v);
      const now = ctx.currentTime;

      // RPM eğrisi doğrusal değil: alt devirlerde daha çok ayrıntı, üstte
      // daha sıkı artış. Hafif mikro-jitter sentez hissini kırar.
      const rpmK = Math.pow(k, 0.82);
      const rpm = idleRpm + (maxRpm - idleRpm) * rpmK;
      const jitter = 1
        + Math.sin(now * 7.1) * 0.0018
        + Math.sin(now * 3.7 + 1.2) * 0.0024;
      const fireHz = (rpm / 60) * 2 * jitter;

      fire.frequency.setTargetAtTime(fireHz, now, 0.07);
      sub.frequency.setTargetAtTime(fireHz * 0.5, now, 0.09);

      // Hızla birlikte sesin "yükü" ve parlaklığı açılır.
      fireGain.gain.setTargetAtTime(0.31 + 0.16 * k, now, 0.10);
      lowBody.gain.setTargetAtTime(0.30 - 0.06 * k, now, 0.12);
      exhaust.gain.setTargetAtTime(0.74 + 0.30 * k, now, 0.12);
      bark.gain.setTargetAtTime(0.26 + 0.42 * k * k, now, 0.10);
      subGain.gain.setTargetAtTime(0.032 - 0.012 * k, now, 0.12);

      intakeF.frequency.setTargetAtTime(520 + 1500 * k, now, 0.11);
      intakeG.gain.setTargetAtTime(0.005 + 0.045 * k * k, now, 0.11);
      mechF.frequency.setTargetAtTime(1800 + 1400 * k, now, 0.12);
      mechG.gain.setTargetAtTime(0.002 + 0.012 * k, now, 0.12);
      post.frequency.setTargetAtTime(ARABA_TAVAN + 2600 * k, now, 0.10);
      master.gain.setTargetAtTime(masterGain * (0.42 + 0.58 * k), now, 0.12);
    },
    dur() {
      if (bitti) return;
      bitti = true;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(0.0001, now, 0.045);
      try { fire.stop(now + 0.35); } catch { /* ignore */ }
      try { sub.stop(now + 0.35); } catch { /* ignore */ }
      try { noise.stop(now + 0.35); } catch { /* ignore */ }
    },
  };
}

/**
 * MİYAV — maskot kediye dokununca (kullanıcı şartı: "üstüne basınca da miyav
 * falan desin, kedi sesi çıkarsın").
 *
 * ⚠️ HAZIR SES DOSYASI YOK, SENTEZ (uygulamanın genel kuralı, bkz. `gurultu`):
 * bu ortamdan ses bankalarına erişilemiyor ve tek bir mp3 hem paket boyutu
 * hem lisans/atıf yükü demek.
 *
 * ⚠️ MİYAV BİR NOTA DEĞİL, İKİ ÜNLÜNÜN GEÇİŞİDİR. "mi-yav" derken ağız
 * kapalıdan açığa gider; kulağın kedi diye tanıdığı şey perde değil, o
 * geçişte İKİNCİ FORMANTIN (F2) tepeden dibe düşmesidir. Bu yüzden ses
 * testere dalgası + İKİ bant geçiren süzgeç: F1 hafif açılıp kapanıyor,
 * F2 2100 Hz'den 900'e SÜPÜRÜLÜYOR. Tek süzgeçle denendi, "miyav" değil
 * "biiip" gibi duyuluyordu.
 *
 * ⚠️ TİTREŞİM (vibrato) ŞART: düz perdeli bir miyav elektronik kalıyor.
 * 17 Hz'lik küçük bir perde salınımı sesi CANLI yapıyor — kedinin ses
 * telindeki doğal dalgalanmanın karşılığı.
 */
export function miyav(o?: { perde?: number; sure?: number; gain?: number }) {
  if (!sfxAcik()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const t0 = ctx.currentTime;
  const sure = o?.sure ?? 0.52;
  const p = o?.perde ?? 1;
  const tavan = o?.gain ?? 0.16;

  // Ses kaynağı: testere (ses teli) — perde önce yükselir, sonra düşer.
  const osc = ctx.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(430 * p, t0);
  osc.frequency.linearRampToValueAtTime(760 * p, t0 + sure * 0.28);
  osc.frequency.linearRampToValueAtTime(390 * p, t0 + sure);

  // Vibrato
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 17;
  const lfoG = ctx.createGain();
  lfoG.gain.value = 16 * p;
  lfo.connect(lfoG).connect(osc.frequency);

  const cikis = ctx.createGain();
  cikis.gain.setValueAtTime(0.0001, t0);
  cikis.gain.exponentialRampToValueAtTime(tavan, t0 + 0.05);
  cikis.gain.setValueAtTime(tavan, t0 + sure * 0.55);
  cikis.gain.exponentialRampToValueAtTime(0.0001, t0 + sure);
  cikis.connect(ctx.destination);
  efektKaydet(ctx, t0 + sure);

  // İki formant. F2'nin düşüşü "…yav" hecesini yapan şey.
  const formant = (bas: number, son: number, q: number, kazanc: number) => {
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = q;
    f.frequency.setValueAtTime(bas, t0);
    f.frequency.linearRampToValueAtTime(son, t0 + sure);
    const g = ctx.createGain();
    g.gain.value = kazanc;
    osc.connect(f).connect(g).connect(cikis);
  };
  formant(760, 620, 7, 1);
  formant(2100, 900, 9, 0.72);

  osc.start(t0); lfo.start(t0);
  osc.stop(t0 + sure + 0.05); lfo.stop(t0 + sure + 0.05);
}

/**
 * MIRLAMA — kedi sevilirken (kullanıcı şartı: "siler gibi parmağıyla ileri
 * geri yaparsa onu sevebilsin").
 *
 * ⚠️ MIRLAMA MELODİ DEĞİL, GENLİK TİTREŞİMİDİR: gerçek kedi 25-30 Hz'de
 * nefesini kesip açıyor. Yani doğru sentez "alçak bir nota" değil, alçak
 * geçirenden süzülmüş gürültünün 27 Hz'lik bir LFO ile KESİLMESİ. Nota
 * denendi, mırlama değil uğultu oldu.
 * ⚠️ "Müzik yok" kuralını çiğnemez: perde, ölçü ve akort taşımıyor —
 * hayvanın kendi sesi, tıpkı `motorDongusu`nun aracın sesi olması gibi.
 */
export function mirlamaDongusu(o?: { gain?: number }): SurekliSes {
  if (!sfxAcik()) return SESSIZ;
  const ctx = getCtx();
  if (!ctx) return SESSIZ;
  const t0 = ctx.currentTime;
  const tavan = o?.gain ?? 0.09;

  const src = ctx.createBufferSource();
  src.buffer = gurultuTamponu(ctx);
  src.loop = true;

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 210;
  lp.Q.value = 6;

  // Titreşim kapısı: 27 Hz'de açılıp kapanan kazanç.
  const kapi = ctx.createGain();
  kapi.gain.value = 0.5;
  const lfo = ctx.createOscillator();
  lfo.type = "sine";
  lfo.frequency.value = 27;
  const lfoG = ctx.createGain();
  lfoG.gain.value = 0.45;
  lfo.connect(lfoG).connect(kapi.gain);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(tavan, t0 + 0.25);

  src.connect(lp).connect(kapi).connect(g).connect(surekliYol(ctx));
  src.start(t0); lfo.start(t0);

  let bitti = false;
  return {
    ayarla(v) {
      if (bitti) return;
      const k = bir(v);
      const now = ctx.currentTime;
      g.gain.setTargetAtTime(tavan * (0.35 + 0.65 * k), now, 0.15);
      lp.frequency.setTargetAtTime(180 + 90 * k, now, 0.15);
    },
    dur() {
      if (bitti) return;
      bitti = true;
      const now = ctx.currentTime;
      g.gain.cancelScheduledValues(now);
      g.gain.setTargetAtTime(0, now, 0.12);
      try { src.stop(now + 0.6); lfo.stop(now + 0.6); } catch { /* */ }
    },
  };
}

/**
 * GÜRÜLTÜ DÖNGÜSÜ — rüzgâr, lastik cıyaklaması, çim uğultusu.
 * Yoğunluk 0 iken TAMAMEN sessizdir, yani "kayarken cıyakla, düz giderken
 * sus" gibi kapılar ayrı bir mantık istemez.
 */
export function gurultuDongusu(o: {
  tip?: BiquadFilterType; bas: number; tepe: number; q?: number; gain: number;
}): SurekliSes {
  if (!sfxAcik()) return SESSIZ;
  const ctx = getCtx();
  if (!ctx) return SESSIZ;
  const t0 = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = gurultuTamponu(ctx);
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = o.tip ?? "lowpass";
  f.Q.value = o.q ?? 3;
  f.frequency.setValueAtTime(o.bas, t0);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  src.connect(f).connect(g).connect(surekliYol(ctx));
  src.start(t0);

  let bitti = false;
  return {
    ayarla(v) {
      if (bitti) return;
      const k = bir(v);
      const now = ctx.currentTime;
      f.frequency.setTargetAtTime(o.bas + (o.tepe - o.bas) * k, now, 0.1);
      g.gain.setTargetAtTime(Math.max(0.0001, o.gain * k), now, 0.12);
    },
    dur() {
      if (bitti) return;
      bitti = true;
      const now = ctx.currentTime;
      g.gain.cancelScheduledValues(now);
      g.gain.setTargetAtTime(0, now, 0.05);
      try { src.stop(now + 0.4); } catch { /* */ }
    },
  };
}

/**
 * SU SESİ — DOLAN BARDAĞIN PERDESİ YÜKSELİR.
 *
 * ⚠️ KULLANICI ŞARTI: "su bardağı doldurma oyununa ses koy, su sesi vs."
 * sonra da: **"ses su doldurma gibi değil ve frekansı daha belirgin
 * değişsin"**.
 *
 * ⚠️ İLK SÜRÜM SÜZÜLMÜŞ GÜRÜLTÜYDÜ ve SU GİBİ ÇIKMADI. Sebep akustik:
 * akan suyun sesi TISLAMA DEĞİL, **KABARCIKTIR**. Bir su kütlesinin
 * içindeki hava kabarcığı, yarıçapıyla belirlenen bir frekansta çınlayan
 * bir rezonatördür (Minnaert 1933: f ≈ 3.26/r Hz·m) ve kabarcık büzülürken
 * perdesi YÜKSELİR — "blup"un o küçük yukarı kayması budur. Musluktan akan
 * su saniyede onlarca kabarcık üretir; kulağın "su" dediği şey bu kabarcık
 * YAĞMURUDUR. Süzülmüş beyaz gürültü ise yağmura/parazite benziyor, çünkü
 * hiç ayrık olay içermiyor.
 * Bu yüzden ses artık ÜÇ katmandan kuruluyor ve ağırlık kabarcıklarda:
 *   1. KABARCIK YAĞMURU (baskın) — saniyede ~22 kısa, perdesi yükselen
 *      sinüs. Zamanlama WebAudio saatine göre ÖNDEN planlanır (`PLAN_*`),
 *      çünkü `setInterval` tek başına 10-20 ms sapıyor ve düzensiz aralık
 *      kabarcığı "tıkırtı"ya çeviriyor.
 *   2. AKIŞ TISLAMASI — sütunun suya çarpması (gürültü, kısık).
 *   3. GÖVDE REZONANSI — bardaktaki hava sütunu (yüksek Q'lu dar bant).
 *
 * ⚠️ PERDE ÜÇ OKTAV SÜPÜRÜR (220 → 1760 Hz), gerçek bir bardaktan daha
 * geniş. Kullanıcı "daha belirgin değişsin" dedi: ilk sürüm 380→1450 Hz
 * (1.9 oktav) ve gürültü içine gömülüydü, yani değişim ÖLÇÜLEBİLİR ama
 * DUYULABİLİR değildi. Kabarcık perdesi doluluğu doğrudan taşıdığı için
 * artık süpürme sesin ÖN PLANINDA.
 *
 * Bu bir süs değil ÖLÇÜ ALETİ: çocuk "doldu"yu yeşil bandı izlemeden de
 * duyabiliyor (çift kodlama).
 *
 * ⚠️ HAZIR SES DOSYASI YOK (`gurultu`daki gerekçenin aynısı): bütün oyun
 * sesleri WebAudio ile üretiliyor.
 * ⚠️ MÜZİK DEĞİL: melodi/ölçü yok, akan suyun kendi sesi.
 */
export type SuSesi = SurekliSes & {
  /** Bardağın doluluğu 0..1 — perde buradan gelir. */
  seviye(v: number): void;
  /** Tek iri "blup" — su yüzeye çarparken çıkan büyük kabarcık. */
  blup(): void;
};

const SESSIZ_SU: SuSesi = { ayarla() {}, seviye() {}, blup() {}, dur() {} };

/** Kabarcık planlayıcısı: her `PLAN_ARA` ms'de `PLAN_UFUK` sn'lik pencere. */
const PLAN_ARA = 70, PLAN_UFUK = 0.22;
/** Akarken saniyede kaç kabarcık. */
const KABARCIK_HIZ = 22;
/** Doluluk → perde: 220 Hz (boş) … 1760 Hz (dolu) = 3 oktav. */
const suPerdesi = (dolu: number) => 220 * Math.pow(2, 3 * bir(dolu));

export function suDongusu(o?: { gain?: number }): SuSesi {
  if (!sfxAcik()) return SESSIZ_SU;
  const ctx = getCtx();
  if (!ctx) return SESSIZ_SU;
  const tavan = o?.gain ?? 0.09;
  const t0 = ctx.currentTime;

  // Ortak çıkış — yoğunluk (musluk açık mı) bu düğümde.
  const ana = ctx.createGain();
  ana.gain.setValueAtTime(0.0001, t0);
  ana.connect(surekliYol(ctx));

  // --- 2) akış tıslaması + 3) gövde rezonansı (gürültü katmanları) ---
  const src = ctx.createBufferSource();
  src.buffer = gurultuTamponu(ctx);
  src.loop = true;

  const tisla = ctx.createBiquadFilter();
  tisla.type = "bandpass";
  tisla.Q.value = 0.8;
  tisla.frequency.setValueAtTime(1800, t0);
  const gT = ctx.createGain();
  gT.gain.value = 0.35;                      // kabarcıkların ARKASINDA kalsın
  src.connect(tisla).connect(gT).connect(ana);

  const rez = ctx.createBiquadFilter();
  rez.type = "bandpass";
  // ⚠️ Q 9 → 18: dar bant ne kadar dar olursa "boru içinde" tonu o kadar
  // belirgin; 9'da rezonans gürültüden ayrışmıyordu.
  rez.Q.value = 18;
  rez.frequency.setValueAtTime(suPerdesi(0), t0);
  const gR = ctx.createGain();
  gR.gain.value = 2.2;                       // dar bant çok enerji süzüyor
  src.connect(rez).connect(gR).connect(ana);

  src.start(t0);

  let bitti = false;
  let dolu = 0;
  let yogunluk = 0;
  let sonrakiKabarcik = t0;

  /**
   * TEK KABARCIK: kısa, perdesi YÜKSELEN sinüs (Minnaert).
   * ⚠️ Perde düşerse ses "damlıyor" değil "boşalıyor" gibi duyuluyor —
   * yön yanlış olunca kulak suyu tanımıyor.
   */
  const kabarcik = (t: number, f: number, sure: number, kazanc: number) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.exponentialRampToValueAtTime(f * (1.25 + Math.random() * 0.5), t + sure);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(kazanc, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    osc.connect(g).connect(ana);
    osc.start(t);
    osc.stop(t + sure + 0.02);
  };

  const planla = () => {
    if (bitti) return;
    const simdi = ctx.currentTime;
    if (yogunluk <= 0.01) { sonrakiKabarcik = Math.max(sonrakiKabarcik, simdi); return; }
    if (sonrakiKabarcik < simdi) sonrakiKabarcik = simdi;
    const perde = suPerdesi(dolu);
    while (sonrakiKabarcik < simdi + PLAN_UFUK) {
      // Perde dağılımı GENİŞ: hepsi aynı frekansta olsaydı ses "sinyal"e
      // benzerdi; su bir dağılımdır.
      const f = perde * (0.7 + Math.random() * 1.1);
      kabarcik(sonrakiKabarcik, f, 0.022 + Math.random() * 0.03, 0.05 * yogunluk);
      // Aralık da rastgele — düzenli aralık metronom gibi duyuluyor.
      sonrakiKabarcik += (0.6 + Math.random() * 0.8) / KABARCIK_HIZ;
    }
  };
  const zaman = setInterval(planla, PLAN_ARA);

  return {
    ayarla(v) {
      if (bitti) return;
      yogunluk = bir(v);
      ana.gain.setTargetAtTime(Math.max(0.0001, tavan * yogunluk), ctx.currentTime, 0.05);
    },
    seviye(v) {
      if (bitti) return;
      dolu = bir(v);
      const now = ctx.currentTime;
      const perde = suPerdesi(dolu);
      // ⚠️ `setTargetAtTime` ŞART: seviye her karede yazılıyor,
      // `setValueAtTime` ile basamaklanan filtre "fermuar" gürültüsü çıkarır.
      rez.frequency.setTargetAtTime(perde, now, 0.06);
      tisla.frequency.setTargetAtTime(1500 + 1600 * dolu, now, 0.08);
    },
    blup() {
      if (bitti) return;
      // Yüzeye çarpan İRİ kabarcık — dalga halkasıyla aynı anda.
      const t = ctx.currentTime;
      kabarcik(t, suPerdesi(dolu) * 0.55, 0.1, 0.09);
      kabarcik(t + 0.012, suPerdesi(dolu) * 0.9, 0.06, 0.05);
    },
    dur() {
      if (bitti) return;
      bitti = true;
      clearInterval(zaman);
      const now = ctx.currentTime;
      ana.gain.cancelScheduledValues(now);
      ana.gain.setTargetAtTime(0, now, 0.06);
      try { src.stop(now + 0.4); } catch { /* */ }
    },
  };
}

// Doğru-cevap melodileri — monotonluğu kırmak için varyasyon (1000. dinleyişte
// de taze kalsın). Hepsi kısa/majör/parlak; rastgele seçilir. Nadiren (%8)
// "özel" arpej çalar — değişken sürpriz, ama HER doğru cevap yine ödüllenir.
// Yanlış sesi SABİT kalır: olumsuz sinyalin tutarlılığı öğretici (karışmaz).
const SUCCESS_MELODIES: Array<Array<[number, number, number, number]>> = [
  // [freq, dur, startOffset, gain]
  [[880, 0.12, 0, 0.2], [1318, 0.16, 0.09, 0.2]],                       // klasik ding
  [[784, 0.1, 0, 0.18], [988, 0.1, 0.08, 0.18], [1318, 0.16, 0.16, 0.2]], // yükselen üçlü
  [[1046, 0.09, 0, 0.18], [1568, 0.18, 0.08, 0.2]],                     // parlak beşli
  [[659, 0.09, 0, 0.16], [880, 0.09, 0.07, 0.18], [1108, 0.14, 0.14, 0.2]], // majör arpej
  [[988, 0.08, 0, 0.16], [784, 0.08, 0.07, 0.16], [1175, 0.16, 0.14, 0.2]],  // zıplayan
];
const SUCCESS_SPECIAL: Array<[number, number, number, number]> = [
  [659, 0.09, 0, 0.18], [830, 0.09, 0.08, 0.18], [988, 0.09, 0.16, 0.19],
  [1318, 0.22, 0.24, 0.22], [1975, 0.3, 0.34, 0.14],
];

export async function playFeedback(positive: boolean) {
  if (positive) {
    const notes = Math.random() < 0.08
      ? SUCCESS_SPECIAL
      : SUCCESS_MELODIES[Math.floor(Math.random() * SUCCESS_MELODIES.length)];
    for (const [f, d, o, g] of notes) tone(f, d, "triangle", o, g);
  } else {
    tone(220, 0.18, "square", 0, 0.14);
    tone(160, 0.22, "square", 0.08, 0.12);
  }
}

// Kısa oyun sfx — müzik yerine tek atımlık tonlar (İslami hassasiyet: müzik
// yok, sadece bildirim/geri bildirim sesleri). Coin: parlak iki nota;
// stomp: yumuşak "puf"; hurt: alçak buzz.
// ⚠️ TİTREŞİM BURADAN GELİR: playSfx zaten 3B oyunların her önemli anında
// (para, çarpma, güç) çağrılıyor. Titreşimi 24 çağrı yerine tek yere koymak
// hem bir yeri atlamayı imkânsız kılıyor hem de ses↔dokunuş eşleşmesini
// tutarlı tutuyor.
const SFX_TITRESIM: Record<string, Titresim> = {
  coin: "hafif", stomp: "sert", hurt: "sert", dove: "orta",
};

export function playSfx(kind: "coin" | "stomp" | "hurt" | "dove") {
  titre(SFX_TITRESIM[kind] ?? "hafif");
  if (kind === "coin") {
    tone(1320, 0.06, "triangle", 0, 0.16);
    tone(1760, 0.10, "triangle", 0.05, 0.16);
  } else if (kind === "stomp") {
    tone(180, 0.09, "square", 0, 0.14);
    tone(110, 0.12, "sine", 0.05, 0.12);
  } else if (kind === "dove") {
    tone(1174, 0.09, "triangle", 0, 0.16);
    tone(1568, 0.10, "triangle", 0.07, 0.16);
    tone(2093, 0.14, "triangle", 0.15, 0.14);
  } else {
    tone(200, 0.14, "square", 0, 0.14);
  }
}

