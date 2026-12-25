/**
 * DİNÎ HASSASİYET VE ORTAK KARARLAR BEKÇİSİ: kurallar, okuma ve ayrıklar (sınamalar `hassasiyetBekcisi.test.tsx`).
 *
 * ⚠️ OYUN LİSTESİ BURADA YAZILMAZ. Oyunlar uygulamanın kendisinden okunur: `Games.tsx` listesi, `Game.tsx`in `case`leri,
 * `App.tsx`in `/oyunlar/…` rotaları, `public/games/` klasörleri. Yeni oyun eklenince kendiliğinden taranır.
 * ⚠️ AYRIK EKLEMEK SON ÇAREDİR ve nedeni yazılır. Artık hiçbir şeyi karşılamayan ayrık testi düşürür: silinir.
 * ⚠️ BU BEKÇİ GÖRÜNTÜYE BAKMAZ: haça benzeyen pencere çıtası, çit, direk ve resimlerin içi gözle denetlenir.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import ts from "typescript";

export const KOK = process.cwd();
const yolu = (f: string) => relative(KOK, f).replace(/\\/g, "/");
export const oku = (f: string) => readFileSync(join(KOK, f), "utf8");

export function gez(klasor: string): string[] {
  const out: string[] = [];
  for (const ad of readdirSync(join(KOK, klasor))) {
    const f = join(KOK, klasor, ad);
    if (statSync(f).isDirectory()) out.push(...gez(yolu(f)));
    else out.push(yolu(f));
  }
  return out;
}

// ------------------------------------------------------------------ KURALLAR

export type KuralAdi = "buyu" | "hac" | "dovus" | "haram" | "muzik" | "satis" | "cocuk" | "baskaOyun" | "fiil";

/** Sözcük başı: önünde harf, rakam, alt çizgi ya da tire yok (`animate-buddy-dance` sınıf adıdır, "dance" sözcüğü değil). */
const bas = (s: string) => `(?<![\\p{L}\\p{N}_-])(?:${s})`;
/** Yalnız bu biçimler (ek almış başka sözcüklerle karışanlar: "büyü" ile "büyük", "rün" ile "ürün"). */
const tam = (s: string) => `(?<![\\p{L}\\p{N}_-])(?:${s})(?![\\p{L}\\p{N}_]|-[a-z])`;
const kur = (...p: string[]) => new RegExp(p.join("|"), "gu");

export const KURALLAR: Record<KuralAdi, { ad: string; soz: RegExp; simge?: RegExp }> = {
  buyu: {
    ad: "büyü, dilek, hayalet",
    soz: kur(
      bas("sihir|sihr|büyücü|büyülü|büyüle|tılsım|dilek|dileğ|efsun|muska|falcı|cadı|hayalet|perili|iksir|simya|sunak|sunağ|lanet|kehanet"),
      tam("büyü(?:sü|ler|leri|nün|yle|den)|peri(?:ler|si)?|rün(?:ü|ün|e|ler|leri|lü)?"),
      tam("magic|magical|wizards?|witch(?:es)?|wish(?:es)?|potions?|curse[ds]?|ghosts?|fairy|fairies|runes?|sorcerer"),
    ),
    simge: /[🔮🪄🧙🧚🧜🧝🧞🧛🧟👻🧿🪬]/gu,
  },
  hac: {
    ad: "haç, Noel, Cadılar Bayramı, başka inanç simgesi",
    soz: kur(
      bas("çarmıh|kilise|noel|paskalya|şeytan|tanrı|putperest"),
      tam("haç(?:ı|lı|lar)?|putlar|melek(?:ler|leri)?|crucifix|church(?:es)?|christmas|xmas|santa|easter|halloween|angels?|devil|demons?|idols?|goddess"),
    ),
    simge: /[🎃🎄🎅🤶☦✝⛪🕎✡🛐👼😇☯🕉💀☠]/gu,
  },
  dovus: {
    ad: "dövüş, silah",
    soz: kur(
      bas("kılıç|kılıc|silah|tabanca|tüfek|tüfeğ|bomba|dövüş|savaş|öldür|düşman|mızrak|mızrağ|dinamit|patlayıcı|ateş et"),
      tam("swords?|weapons?|guns?|kill(?:s|ed|er)?|battles?|fight(?:s|ing|er)?|enem(?:y|ies)|shoot(?:s|ing|er)?|bombs?|dynamite|blaster"),
    ),
    simge: /[⚔🗡🔫💣🏹🧨🔪]/gu,
  },
  haram: {
    ad: "domuz, alkol, kumar",
    soz: kur(
      bas("domuz|şarap|şarab|alkol|kumar|bahis|piyango"),
      tam("bira(?:sı|lar)?|rakı|pigs?|pork|porkchop|bacon|wine|beer|vodka|whisky|casino|poker|roulette|jackpot"),
    ),
    simge: /[🐷🐖🐽🥓🍷🍺🍻🍸🍹🥂🍾🎰🎲🃏]/gu,
  },
  muzik: {
    ad: "müzik, çalgı, dans",
    soz: kur(
      bas("müzik|müziğ|şarkı|melodi|piyano|gitar|davul"),
      tam("ezgi(?:si|yi|ler)?|keman|dans(?:ı|ımı|ını|lar|a)?|music|songs?|melod(?:y|ies)|pianos?|guitars?|violins?|drums?|danc(?:e|es|ing)"),
    ),
    simge: /[🎵🎶🎼🎹🎸🎺🎻🥁🎤💃🕺🎷🪕]/gu,
  },
  satis: {
    ad: "satış, abonelik, reklam",
    soz: kur(
      bas("abone|üyelik|premium|ücretli|uygulama içi satın"),
      tam("reklam(?:ı|lar|ları)?(?!\\s+(?:yok|göstermez|ya da pazarlama))|subscri(?:be|bed|ption|ptions)|purchases?|paywall"),
      "₺|(?<![\\p{L}\\p{N}])[$€]\\s?\\d",
    ),
  },
  cocuk: {
    ad: "yalnız çocuk diye sınırlayan metin",
    soz: kur(
      bas("çocuklar(?:ımız|ınız)? için|çocuklara (?:yönelik|özel|arapça|harf)|çocuklar elif|çocukların (?:oyunu|uygulaması)|en küçükler için|okul öncesi"),
      "(?<![\\p{N}+])\\d+\\s*[-–]\\s*\\d+\\s*yaş",
      tam("(?:for|made for) (?:kids|children|toddlers)|kids(?:'|’)? (?:game|app)|preschoolers?"),
    ),
  },
  baskaOyun: {
    ad: "başka oyunun adı",
    soz: kur(
      bas("minecraft|roblox|super mario|subway surf|tren sörf|temple run|candy crush|fall guys|stumble guys|flappy bird|angry birds|pok[eé]mon|stardew|hay day|fortnite|tetris|pac-?man|enderman|super ?tux|among us|animal crossing|trackmania|royal match|homescapes|brawl stars|geometry dash|crossy road|fruit ninja"),
      tam("mario|luigi|zelda|creeper|lego"),
    ),
  },
  // Harfe zarar veren fiil: `harfeZarar` cümleyi ayrıca okur, buradaki desen yalnız ön elemedir.
  fiil: { ad: "harfe zarar veren fiil", soz: /(?!)/gu },
};

/** Kart, şık ya da harfin kendisi. Burada soru kartının yüzü Kur'an harfidir. */
const HARF = /(?<!\p{L})(?:harf\p{L}*|hece\p{L}*|doğru (?:kart|resm|blo[kğ]|balon|hedef|dinamit|köstebe[kğ]|kutu|levha|pano|şık)\p{L}*|(?:right|correct|wrong) (?:letter|card|block|balloon|target|dynamite|one)|letters?|cards?)(?!\p{L})/u;
/** Kırmak, vurmak, patlatmak, yemek, ezmek, üstüne/kafasına basmak, fırlatmak. "zıpla" yalnız kafaya/üstüne ise. */
const ZARAR = kur(
  tam("kır|kırın|kırar|kırdın|vur|vurun|vurdun|patlat|patlatın|patlattın|yut|yutun|yuttun|ez|ezin|ezdin|parçala|yak|fırlat|tekmele|devir|çiğne"),
  tam("(?:harf|hece|kart)(?:i|ı|leri|ları|in adını|in adini)? ye(?:yin)?|adını ye|kafasına|üstüne bas|üzerine bas"),
  tam("eat|eats|swallow|pop|hit|smash|break|crush|stomp|shoot|burst|kick|jump on|step on"),
);

/** Cümle cümle bakılır: "Kütüğe vur" ile aynı paragraftaki "doğru harf" birbirine karışmaz. */
export function harfeZarar(metin: string): string[] {
  const out: string[] = [];
  for (const cumle of metin.split(/[.!?;\n•·]|\s—\s/)) {
    const c = kucult(cumle);
    if (!HARF.test(c)) continue;
    for (const m of c.matchAll(ZARAR)) out.push(m[0]);
  }
  return out;
}

/** Türkçe ve İngilizce küçültme birlikte tutmaz ("WITCH" → "wıtch"): harf harf eşlenir, ikisine de bakılır. */
const kucult = (s: string) => s.toLocaleLowerCase("tr");

export function ihlaller(metin: string): Array<{ kural: KuralAdi; soz: string }> {
  const out = new Map<string, { kural: KuralAdi; soz: string }>();
  const ekle = (kural: KuralAdi, soz: string) => out.set(`${kural}|${soz}`, { kural, soz });
  const bicimler = [kucult(metin), metin.toLowerCase()];
  for (const [kural, k] of Object.entries(KURALLAR) as Array<[KuralAdi, (typeof KURALLAR)[KuralAdi]]>) {
    for (const b of bicimler) for (const m of b.matchAll(k.soz)) ekle(kural, m[0].trim());
    if (k.simge) for (const m of metin.matchAll(k.simge)) ekle(kural, m[0]);
  }
  for (const f of harfeZarar(metin)) ekle("fiil", f);
  return [...out.values()];
}

// ------------------------------------------------------------------ METİN OKUMA

export interface Metin {
  dosya: string;
  satir: number;
  metin: string;
  /** Metnin içinde durduğu tablo satırının kimliği (`{ id: "snake", … }` ya da `snake: { … }`). */
  kimlik?: string;
}

/** Ekrana çıkmayan dizgi: kimlik, dosya yolu, sınıf adı, gölgelendirici. JSX metni hiçbir zaman kod sayılmaz. */
const kodMu = (s: string) => /^[a-z0-9@./#_-][\w.\-:/#@?=&%]*$/.test(s) || /gl_FragColor|gl_Position|#include <|\b(?:uniform|varying) /.test(s);
/** Pakete gömülü resim ve ikili veri (base64) metin değildir. */
const veriAt = (s: string) => s.replace(/[A-Za-z0-9+/=]{80,}/g, " ");

function kaynakMetinleri(dosya: string, icerik: string): Metin[] {
  const tur = dosya.endsWith("x") ? ts.ScriptKind.TSX : /js$/.test(dosya) ? ts.ScriptKind.JS : ts.ScriptKind.TS;
  const k = ts.createSourceFile(dosya, icerik, ts.ScriptTarget.Latest, false, tur);
  const out: Metin[] = [];
  const kucukDosya = icerik.length < 1_000_000;
  const git = (n: ts.Node, kimlik?: string) => {
    let kim = kimlik;
    if (ts.isObjectLiteralExpression(n)) {
      const id = n.properties.find((p): p is ts.PropertyAssignment => ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && p.name.text === "id");
      if (id && ts.isStringLiteralLike(id.initializer)) kim = id.initializer.text;
    } else if (ts.isPropertyAssignment(n) && ts.isObjectLiteralExpression(n.initializer) && ts.isIdentifier(n.name)) kim = n.name.text;
    const jsx = n.kind === ts.SyntaxKind.JsxText;
    if (jsx || ts.isStringLiteralLike(n) || ts.isTemplateHead(n) || ts.isTemplateMiddleOrTemplateTail(n)) {
      const metin = veriAt((n as ts.LiteralLikeNode).text).trim();
      if (metin && (jsx || !kodMu(metin))) out.push({ dosya, satir: kucukDosya ? k.getLineAndCharacterOfPosition(Math.max(0, n.end - 1)).line + 1 : 0, metin, kimlik: kim });
    }
    ts.forEachChild(n, (c) => git(c, kim));
  };
  git(k);
  return out;
}

function htmlMetinleri(dosya: string, icerik: string): Metin[] {
  const h = icerik.replace(/<!--[\s\S]*?-->/g, " ").replace(/<style[\s\S]*?<\/style>/gi, " ");
  const out: Metin[] = [];
  const ekle = (metin: string) => { if (metin.trim()) out.push({ dosya, satir: 0, metin: metin.trim() }); };
  for (const m of h.matchAll(/(?:content|title|alt|aria-label|placeholder)="([^"]*)"/g)) ekle(m[1]);
  for (const m of h.matchAll(/<script(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/gi)) for (const x of kaynakMetinleri("satir-ici.js", m[1])) ekle(x.metin);
  for (const m of h.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) ekle(m[1]);
  for (const s of h.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, "\n").split("\n")) ekle(s);
  return out;
}

function jsonMetinleri(dosya: string, icerik: string): Metin[] {
  const out: Metin[] = [];
  const git = (v: unknown) => {
    if (typeof v === "string") { if (!kodMu(v)) out.push({ dosya, satir: 0, metin: v }); }
    else if (v && typeof v === "object") Object.values(v).forEach(git);
  };
  git(JSON.parse(icerik));
  return out;
}

export function metinler(dosya: string, icerik: string = oku(dosya)): Metin[] {
  if (/\.html$/.test(dosya)) return htmlMetinleri(dosya, icerik);
  if (/\.json$/.test(dosya)) return jsonMetinleri(dosya, icerik);
  if (/\.(txt|md)$/.test(dosya)) return icerik.split("\n").map((metin, i) => ({ dosya, satir: i + 1, metin })).filter((m) => m.metin.trim());
  return kaynakMetinleri(dosya, icerik);
}

/** Metni taranan bütün dosyalar: uygulamanın kaynağı, açılış sayfası, `public/` altındaki sayfalar ve hazır oyun paketleri. */
export function taranacakDosyalar(): string[] {
  const kaynak = gez("src").filter((f) => /\.tsx?$/.test(f) && !f.startsWith("src/test/") && !f.endsWith(".d.ts"));
  const acik = gez("public").filter((f) => /\.(html|json|txt|js|mjs)$/.test(f) && f !== "public/audio/manifest.json");
  return [...kaynak, "index.html", ...acik];
}

/** Dosya adında Türkçe harf kullanılmaz ("kilic.png"): kısa kökler ayrıca aranır. */
const AD_KOKLERI: Partial<Record<KuralAdi, RegExp>> = {
  buyu: /\b(?:buyucu|buyulu|buyu|sihir\w*|tilsim|cadi|rune?|iksir\w*|sunak)\b/g,
  hac: /\b(?:hac|hacli|noel\w*|seytan|putlar)\b/g,
  dovus: /\b(?:kilic\w*|silah\w*|dovus\w*|savas\w*|dusman\w*|mizrak|tufek)\b/g,
  haram: /\b(?:domuz\w*|sarap)\b/g,
  muzik: /\b(?:muzik\w*|sarki\w*|ezgi)\b/g,
};

/** Dosya ve klasör adları (resim, ses, paket): adın her parçası ayrı sözcüktür. */
export function adIhlalleri(f: string): Array<{ kural: KuralAdi; soz: string }> {
  const ad = f.replace(/^public\//, "").replace(/\.\w+$/, "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_./]+/g, " ");
  const kokler = (Object.entries(AD_KOKLERI) as Array<[KuralAdi, RegExp]>).flatMap(([kural, re]) => [...ad.toLowerCase().matchAll(re)].map((m) => ({ kural, soz: m[0] })));
  return [...ihlaller(ad).filter((i) => i.kural !== "fiil"), ...kokler];
}

// ------------------------------------------------------------------ UYGULAMANIN OYUNLARI

export interface Oyun {
  id: string;
  /** Oyunu açan bileşenin dosyası. */
  giris: string;
  /** Kendi rotası var (`App.tsx`), yoksa `Game.tsx`in içinde açılır. */
  ayriSayfa: boolean;
}

const lazyDosyalari = (dosya: string) =>
  new Map([...oku(dosya).matchAll(/const (\w+) = (\w+)\(\(\) => import\("([^"]+)"\)\)/g)].map((m) => [m[1], { sarici: m[2], dosya: coz(m[3], dosya)! }]));

function coz(yol: string, nereden: string): string | null {
  const taban = yol.startsWith("@/") ? join(KOK, "src", yol.slice(2)) : yol.startsWith(".") ? resolve(KOK, dirname(nereden), yol) : null;
  if (!taban) return null;
  for (const ek of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    try { if (statSync(taban + ek).isFile()) return yolu(taban + ek); } catch { /* öbür uzantı */ }
  }
  return null;
}

/** Oyunlar sayfasındaki liste (kapalı oyunlar dahil). */
export const listedekiler = (): string[] => {
  const s = oku("src/pages/Games.tsx");
  const dizi = s.slice(s.indexOf("const GAMES"), s.indexOf("\n];"));
  return [...dizi.matchAll(/^\s*\{ id: "([\w-]+)"/gm)].map((m) => m[1]);
};

/** `/oyunlar/…` altındaki kendi rotası olan sayfalar ve `Game.tsx`in açtığı oyunlar. */
export function acilanlar(): Oyun[] {
  const app = oku("src/App.tsx"), game = oku("src/pages/Game.tsx");
  const appLazy = lazyDosyalari("src/App.tsx"), gameLazy = lazyDosyalari("src/pages/Game.tsx");
  return [
    ...[...app.matchAll(/path="\/oyunlar\/([\w-]+)" element=\{<(\w+)/g)].map((m) => ({ id: m[1], giris: appLazy.get(m[2])?.dosya ?? "", ayriSayfa: true })),
    ...[...game.matchAll(/case "([\w-]+)": return <(\w+)/g)].map((m) => ({ id: m[1], giris: gameLazy.get(m[2])?.dosya ?? "", ayriSayfa: false })),
  ];
}

/** Dosyanın içe aktardığı bütün uygulama dosyaları (kendisi dahil). */
export function kapanis(giris: string): Set<string> {
  const gorulen = new Set<string>();
  const git = (f: string) => {
    if (gorulen.has(f)) return;
    gorulen.add(f);
    if (!/\.tsx?$/.test(f)) return;
    for (const m of oku(f).matchAll(/(?:from\s+|import\s+|import\()\s*["']([^"']+)["']/g)) { const c = coz(m[1], f); if (c) git(c); }
  };
  git(giris);
  return gorulen;
}

/** Oyunun açtığı hazır paketler (`public/games/<ad>`). */
export const paketleri = (dosyalar: Iterable<string>): string[] =>
  [...new Set([...dosyalar].filter((f) => /\.tsx?$/.test(f)).flatMap((f) => [...oku(f).matchAll(/["'`]\/games\/([\w-]+)\//g)].map((m) => m[1])))];

// ------------------------------------------------------------------ AYRIKLAR

export interface Ayrik {
  kural: KuralAdi;
  /** Dosya yolunun başı ya da tamamı. */
  dosya: string;
  /** Yakalanan sözcükler; `"*"` yalnız `kosul` ile birlikte kullanılır. */
  soz: string[] | "*";
  neden: string;
  /** Ayrığı ayakta tutan gerçek; bozulursa ayrık geçersizdir. */
  kosul?: string;
}

/**
 * Bilerek izin verilenler. `kosul` adları `hassasiyetBekcisi.test.tsx` içindeki `KOSULLAR`da sınanır.
 * "KARAR BEKLİYOR" yazanlar temiz sayılmaz: ihlal duruyor, düzeltmesi ses, içerik ya da oyun kararı istiyor.
 */
export const AYRIKLAR: Ayrik[] = [
  // --- KARAR BEKLİYOR ---
  { kural: "fiil", dosya: "src/pages/games/_ciftlikMetin3.ts", soz: ["kafasına", "jump on"], neden: "KARAR BEKLİYOR: Harf Çiftliği'nin kelime dövüşü; kart taşçığın başında, cevap kafasına zıplayarak veriliyor. Metin oyunu doğru anlatıyor, değişmesi gereken oyunun kendisi." },
  { kural: "fiil", dosya: "src/pages/SurvivalAcademy.tsx", soz: ["kır", "break"], neden: "KARAR BEKLİYOR: Doğada Elifbâ'nın ağaç sorusunda harf kartı gövdede durur ve kırılarak seçilir; düzeltme oyunun kaynağında." },
  { kural: "fiil", dosya: "public/games/survival-academy/", soz: ["kır"], neden: "KARAR BEKLİYOR: aynı soru (ağaç ve köstebek), paketin içindeki yazısı." },
  { kural: "muzik", dosya: "src/pages/games/_ciftlikMantik.ts", soz: ["piyano", "piano", "🎹"], neden: "KARAR BEKLİYOR: çiftlik evindeki piyano dokununca ezgi çalıyor (`SES.piyano`), müzik ayarına bağlı değil." },
  { kural: "muzik", dosya: "src/pages/games/_ciftlikEv.ts", soz: ["🎹"], neden: "KARAR BEKLİYOR: aynı piyano." },
  { kural: "hac", dosya: "src/pages/games/_ciftlikMantik.ts", soz: ["🎃"], neden: "KARAR BEKLİYOR: balkabağı ekininin simgesi; düz balkabağı emojisi yok, çizim ister. Oyundaki balkabağı yüzsüz bloktur." },
  { kural: "cocuk", dosya: "src/pages/PrivacyPolicy.tsx", soz: ["çocuklara yönelik", "çocuklar için"], neden: "KARAR BEKLİYOR: gizlilik politikasının yasal beyanı; mağaza formlarıyla birlikte değişir." },
  { kural: "cocuk", dosya: "src/lib/aramaMetni.ts", soz: ["çocuklara yönelik"], neden: "KARAR BEKLİYOR: gizlilik sayfasının arama metni, politikayla aynı sözü söyler." },
  { kural: "cocuk", dosya: "public/games/survival-academy/", soz: ["en küçükler için"], neden: "KARAR BEKLİYOR: paketin dünya kurma ekranı; düzeltme oyunun kaynağında." },
  { kural: "muzik", dosya: "src/pages/games/_ciftlikHikaye.ts", soz: ["dans", "dansımı", "dance"], neden: "KARAR BEKLİYOR: Pıtırcığın dönüp zıplaması \"dans\" diye anlatılıyor; müzik çalmıyor." },
  { kural: "muzik", dosya: "src/pages/games/_ciftlikMantik.ts", soz: ["dans", "dance"], neden: "KARAR BEKLİYOR: aynı Pıtırcık dansı (8. kalp ödülü)." },
  { kural: "muzik", dosya: "src/pages/games/_ciftlikMetin2.ts", soz: ["dans", "dancing"], neden: "KARAR BEKLİYOR: aynı Pıtırcık dansı (şenlik günü)." },

  // --- Bilerek ---
  { kural: "muzik", dosya: "src/pages/games/CiftlikGame.tsx", soz: ["🎵"], kosul: "muzikKapali", neden: "Müzik düğmesi: müzik baştan kapalı, yalnız bilerek açılır." },
  { kural: "muzik", dosya: "src/pages/games/_ciftlikMetin3.ts", soz: ["müzik", "music"], kosul: "muzikKapali", neden: "Aynı düğmenin adı." },
  { kural: "muzik", dosya: "src/pages/games/PlatformGame.tsx", soz: ["🎵"], kosul: "muzikKapali", neden: "Müzik düğmesi: müzik baştan kapalı." },
  { kural: "muzik", dosya: "src/pages/games/_maceraMetin.ts", soz: ["müziğ", "music"], kosul: "muzikKapali", neden: "Aynı düğmenin adı." },
  { kural: "satis", dosya: "src/components/BuyugunuCagir.tsx", soz: ["üyelik"], kosul: "ucretliBolumYok", neden: "Endless Mum'dan kalan pencere: ücretli bölüm listesi boş olduğu için hiç açılmaz." },
  { kural: "satis", dosya: "src/components/HesapSilmeKarti.tsx", soz: ["abone"], neden: "Hesap silme uyarısı: ortak hesaptaki Endless Mum aboneliğinin ayrıca iptal edileceğini söyler, satış değil." },
  { kural: "cocuk", dosya: "src/lib/askMode.ts", soz: ["çocuklar için"], neden: "Şimşek süresinin yaşa göre önerisi, uygulamayı sınırlamıyor." },
  { kural: "cocuk", dosya: "src/pages/games/_ciftlikMod.ts", soz: ["3-7 yaş"], neden: "Çiftlik kiplerinin yaş önerisi: liste 7+ ve 11+ ile sürer." },
  { kural: "dovus", dosya: "src/lib/deney.ts", soz: ["🔪"], neden: "Aktarım deneyinin (araştırma aracı) \"bıçak\" kelimesi; oyunlarda yok." },
  { kural: "muzik", dosya: "src/pages/games/_ciftlikDeneme.ts", soz: ["🎶", "dans"], neden: "Deneme menüsü: yalnız test kilidi açıkken görünür." },
  { kural: "dovus", dosya: "src/pages/games/_ciftlikDeneme.ts", soz: ["🧨", "savaş", "⚔", "dövüş"], neden: "Deneme menüsü: yalnız test kilidi açıkken görünür." },
  { kural: "hac", dosya: "src/pages/games/_ciftlikDeneme.ts", soz: ["☠"], neden: "Deneme menüsü: yalnız test kilidi açıkken görünür." },
  { kural: "cocuk", dosya: "src/pages/games/_ciftlikDeneme.ts", soz: ["3-4 yaş"], neden: "Deneme menüsü: yalnız test kilidi açıkken görünür." },
  { kural: "fiil", dosya: "src/pages/games/_ciftlikDeneme.ts", soz: ["kafasına"], neden: "Deneme menüsünde kelime dövüşünün tarifi (yukarıdaki karar)." },

  // --- Hazır paketler (kaynakları ayrı depolarda) ---
  { kural: "buyu", dosya: "public/games/ralli/", soz: ["hayalet", "ghost"], kosul: "ralliHassas", neden: "Hassas derleme düğmenin yazısını açılışta \"Rekor arabası\" yapar; İngilizcesi \"Best run\"." },
  { kural: "baskaOyun", dosya: "public/games/macera/", soz: ["supertux"], neden: "Emeği geçenler: uyarlanan ölçülerin GPL atfı, kaldırılamaz." },
  { kural: "baskaOyun", dosya: "public/games/macera/", soz: ["mario"], neden: "Geliştirici göz ayarı panelinin seçenek adı; oyuncu görmez. Kaynakta adı değişince satır silinir." },
  { kural: "cocuk", dosya: "public/games/macera/", soz: ["3-6 yaş"], neden: "Yaş kipi düğmesinin açıklaması; hassas kipte yaş sorulmaz." },
  { kural: "dovus", dosya: "public/games/macera/", soz: ["🗡", "🏹", "kılıç"], kosul: "maceraHassas", neden: "Büyük kipin jokerleri; hassas kip oyunu hep küçük kipte açar, orada yalnız parıltı çıkar." },
  { kural: "buyu", dosya: "public/games/sword-rails/", soz: ["iksir", "rün", "rünü", "sunağ", "simya", "hayalet"], neden: "Survival ile ortak eşya tablosunun adları; koşu yalnız çizimleri kullanır, ad yazmaz." },
  { kural: "dovus", dosya: "public/games/sword-rails/", soz: ["dinamit", "tabanca", "patlayıcı", "kılıç", "savaş"], neden: "Aynı ortak tablo." },
  { kural: "haram", dosya: "public/games/sword-rails/", soz: ["domuz"], neden: "Aynı ortak tablo." },
  { kural: "dovus", dosya: "public/games/sword-rails/", soz: ["sword"], neden: "Paketin çalışma adı (klasör ve çerçeve başlığı): görünen ad Ray Koşusu. Kaynakta değişince satır silinir." },
  ...(["buyu", "hac", "dovus", "haram", "muzik"] as const).map((kural): Ayrik => ({
    kural, dosya: "public/games/survival-academy/", soz: "*", kosul: "survivalElifba",
    neden: "Paket Endless Mum'la ortak: sakin derleme dövüşü atar, `?ev=elifba` yasak kelimeli eşyayı ve cümleyi oyuncuya göstermez. Görünmediği oyunun deposunda sınanır (`elifba-dogrula`, `elifba-paket-dogrula`).",
  })),
  { kural: "satis", dosya: "public/games/survival-academy/", soz: ["$1", "subscribe", "subscribed"], neden: "Veritabanı kitaplığının iletileri." },
];

/** Allah lafzı, esmâ ve âyet parçaları soru havuzundan henüz ayıklanmayan oyunlar. */
export const KUTSAL_SORU_KARARI = {
  neden: "KARAR BEKLİYOR: 11 Aralık'ta soruldu, cevap yok (kararlar/elifba.md, \"Kesinleşmemiş\"). Yeni oyun bu listeye eklenmez, süzgeçle (`yarisaUygun`) başlar.",
  oyunlar: ["memory", "sorter", "puzzle", "triple", "quiz", "ciftlik", "survival", "raylar", "platform", "macera", "party", "kart", "flappy", "match3"],
};

/** Konuşmayı üreten yerler. Listede olmayan yeni bir yer testi düşürür. */
export const KONUSMA_YERLERI: Record<string, string> = {
  "src/lib/audio.ts": "Kaydı olmayan yazı için cihazın kendi sesi (yedek yol). KARAR BEKLİYOR: cihazın sesi kadın olabilir, seçilmiyor.",
  "src/lib/deney.ts": "Aktarım deneyi (araştırma aracı, Ayarlar'da test kilidi arkasında), oyun değil.",
  "supabase/functions/deney-tts/index.ts": "KARAR BEKLİYOR: aynı deneyin üretim işlevi KADIN sesi kullanıyor (Matilda).",
};

/**
 * Ses klasörlerinin onaylı hâli. Kayıt eklenir ya da değişirse özet tutmaz: yeni kaydın erkek sesi olduğu DİNLENİP yazılır.
 * `perde`: kayıtların orta perdesi, Hz (25 Aralık 2026 ölçümü; erkek konuşması çoğunlukla 85-180). Ölçümdür, dinleme değildir.
 */
export const SES_KLASORLERI: Record<string, { adet: number; ozet: string; not: string }> = {
  "public/audio/elifba": { adet: 516, ozet: "3144a442c276856a", not: "Hoca kayıtları; perde 152" },
  "public/audio/tr": { adet: 218, ozet: "0ed7079e749367bb", not: "Türkçe kelime kayıtları; perde 148" },
  "public/audio/en": { adet: 65, ozet: "ae8395688563e393", not: "İngilizce kelime kayıtları; perde 137" },
  "public/audio/motor": { adet: 7, ozet: "be7982fe07f7dc62", not: "Araba motoru; konuşma ve ezgi değil" },
};

/** Paketlerin içine gömülü sesler (veri adresinin özeti). */
export const GOMULU_SESLER: Record<string, string> = {
  "d6c3fc9e482600d2": "Rüzgâr Rallisi: araba motoru (kaynakta `ses/motor/sedan.mp3`).",
};
