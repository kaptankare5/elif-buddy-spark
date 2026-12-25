// 🌾 KELİME ÇİFTLİĞİ — piksel dokular (tuvalde KODLA üretilir).
//
// Minecraft'ın görsel dili 16×16 piksellik dokular + en yakın komşu
// büyütmedir (bulanıklık yok). Burada hazır doku dosyası YOK: her doku
// tohumlu rastgele + küçük şekil çizicileriyle üretilir. İki sebep:
//  1) telif — hiçbir oyunun dokusu kopyalanmadı, hepsi bize ait;
//  2) paket — 80 doku tek 256×256 atlas, diskte 0 bayt (uygulama zaten 20 MB).
//
// Renk paleti Pokopia'nın pastel/doygun tonuna yakın tutuldu: sarımsı çimen,
// sıcak toprak, şeker pembe/mavi evler. ⚠️ Tuvale YAZI çizilmez (yazı tipi
// bekçisi: tuvale fontla çizen modül fontu önden yüklemek zorunda) — simgeler
// de piksel piksel çizilir.
import type { Kisi } from "./_ciftlikKisi";
import { EKINLER, EKIN_SIRASI, MEYVELER, MEYVE_SIRASI, type EkinId } from "./_ciftlikMantik";

export const PX = 16;
const SUTUN = 16;
export const ATLAS_PX = PX * SUTUN;

type Renk = string;
type Rng = () => number;

function rngOf(tohum: number): Rng {
  let a = (tohum * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 16×16'lık bir kareye çizen küçük yardımcı. */
class Kalem {
  constructor(private ctx: CanvasRenderingContext2D, private ox: number, private oy: number, public r: Rng) {}
  p(x: number, y: number, c: Renk) {
    if (x < 0 || y < 0 || x >= PX || y >= PX) return;
    this.ctx.fillStyle = c;
    this.ctx.fillRect(this.ox + x, this.oy + y, 1, 1);
  }
  sil(x: number, y: number) {
    if (x < 0 || y < 0 || x >= PX || y >= PX) return;
    this.ctx.clearRect(this.ox + x, this.oy + y, 1, 1);
  }
  kutu(x: number, y: number, w: number, h: number, c: Renk) {
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) this.p(x + i, y + j, c);
  }
  sec(renkler: Renk[], agirlik?: number[]): Renk {
    if (!agirlik) return renkler[Math.floor(this.r() * renkler.length)];
    let t = this.r() * agirlik.reduce((a, b) => a + b, 0);
    for (let i = 0; i < renkler.length; i++) { t -= agirlik[i]; if (t <= 0) return renkler[i]; }
    return renkler[renkler.length - 1];
  }
  doldur(renkler: Renk[], agirlik?: number[], x0 = 0, y0 = 0, w = PX, h = PX) {
    for (let x = x0; x < x0 + w; x++) for (let y = y0; y < y0 + h; y++) this.p(x, y, this.sec(renkler, agirlik));
  }
  daire(cx: number, cy: number, r: number, c: Renk | (() => Renk)) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) this.p(x, y, typeof c === "function" ? c() : c);
    }
  }
  /** Bresenham çizgi. */
  cizgi(x0: number, y0: number, x1: number, y1: number, c: Renk) {
    let x = x0, y = y0;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (let k = 0; k < 64; k++) {
      this.p(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x += sx; }
      if (e2 <= dx) { e += dx; y += sy; }
    }
  }
}

// ---- paletler ------------------------------------------------------------
const CIMEN = ["#7fd052", "#70c247", "#8cdb5e", "#62b33f"], CIMEN_A = [0.45, 0.3, 0.15, 0.1];
const TOPRAK = ["#a06d44", "#8f5f39", "#b07c50", "#7d5232"], TOPRAK_A = [0.4, 0.3, 0.2, 0.1];
const TAS = ["#9ea4aa", "#8e949a", "#adb3b9", "#80868c"];
const KUM = ["#f5e2a6", "#ecd38f", "#faecc2", "#e4c87f"];
const YAPRAK = ["#52b852", "#46a64a", "#62c962", "#3c923f"];
const TAHTA = ["#e3b77c", "#d9ac6e", "#ebc28c"];

type Cizer = (k: Kalem) => void;

function tahtaCiz(k: Kalem, renk: Renk[], ek: Renk, kenar?: Renk) {
  for (let y = 0; y < PX; y++) {
    const sira = Math.floor(y / 4);
    const tab = renk[sira % renk.length];
    for (let x = 0; x < PX; x++) k.p(x, y, k.r() < 0.18 ? renk[(sira + 1) % renk.length] : tab);
  }
  for (let s = 0; s < 4; s++) {
    for (let x = 0; x < PX; x++) k.p(x, s * 4 + 3, ek);
    const kes = (s * 5 + 3) % PX;
    for (let y = s * 4; y < s * 4 + 3; y++) k.p(kes, y, ek);
  }
  if (kenar) { for (let i = 0; i < PX; i++) { k.p(i, 0, kenar); k.p(i, PX - 1, kenar); k.p(0, i, kenar); k.p(PX - 1, i, kenar); } }
}

function cicekCiz(k: Kalem, yaprak: Renk, orta: Renk) {
  k.cizgi(8, 15, 8, 7, "#3f9a3a");
  k.kutu(6, 11, 2, 1, "#4fb34a"); k.kutu(9, 12, 2, 1, "#4fb34a"); k.p(5, 10, "#4fb34a"); k.p(11, 11, "#4fb34a");
  for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) k.p(8 + dx, 5 + dy, yaprak);
  k.p(7, 5, yaprak); k.p(9, 5, yaprak); k.p(8, 4, yaprak); k.p(8, 6, yaprak);
  k.p(8, 5, orta);
}

/** Yapraklı ekin gövdesi (yaprak kümeleri). */
function yaprakKumesi(k: Kalem, cx: number, cy: number, r: number, renk: Renk[]) {
  k.daire(cx, cy, r, () => k.sec(renk));
}

const EKIN_YAPRAK: Record<EkinId, Renk[]> = {
  havuc: ["#4caf50", "#5cc25a", "#3d9a40"],
  patates: ["#5aa83a", "#6cbf48", "#4a9230"],
  sogan: ["#73c46c", "#86d17e", "#5fae58"],
  cilek: ["#4fae4a", "#62c25c", "#3f9a3c"],
  domates: ["#4b9f3b", "#5cb34a", "#3b8a2f"],
  biber: ["#4ea83c", "#61bd4e", "#3d9430"],
  misir: ["#6dbb3f", "#80cc52", "#5aa232"],
  brokoli: ["#4f9a46", "#62ad58", "#3f8638"],
  karpuz: ["#4fa84a", "#62bb5c", "#3f9440"],
  bugday: ["#b9c94a", "#c9d65a", "#a3b23c"],
  salatalik: ["#4cae47", "#5fc25a", "#3c973a"],
  pirinc: ["#8fcf5c", "#a2dc6e", "#7bbb4c"],
  uzum: ["#5aa83e", "#6dbb4f", "#4a9232"],
  ananas: ["#3f9a6a", "#52ad7c", "#33865a"],
  mantar: ["#7a5a3a", "#8a6a48", "#6a4a2e"],
  balkabagi: ["#4f9d3e", "#62b050", "#3f8a32"],
  sarimsak: ["#86c97a", "#98d68c", "#72b766"],
  lahana: ["#6abf4b", "#7fd05e", "#57a83c"],
};

function ekinCiz(k: Kalem, tur: EkinId, evre: 1 | 2 | 3, renk: Renk, parca?: "alt" | "ust") {
  const y = EKIN_YAPRAK[tur];
  if (evre === 1) {
    k.cizgi(8, 15, 8, 11, "#5aa83a");
    k.kutu(5, 10, 3, 2, y[1]); k.kutu(9, 9, 3, 2, y[1]); k.p(4, 9, y[0]); k.p(12, 8, y[0]);
    return;
  }
  const sekil = EKINLER[tur].sekil;
  if (sekil === "ot") {
    // Buğday / pirinç: ince uzun saplar, olgunda başaklar.
    for (const x of [2, 4, 6, 8, 10, 12, 14]) {
      const tepe = evre === 3 ? 2 + (x % 3) : 6 + (x % 3);
      k.cizgi(x, 15, x + (x % 4 === 0 ? 1 : 0), tepe, k.sec(y));
      if (evre === 3) { k.kutu(x - (x % 4 === 0 ? 0 : 0), tepe - 1, 2, 3, renk); k.p(x, tepe - 2, renk); }
    }
    return;
  }
  if (sekil === "mantar") {
    // Mantar: yerde iki-üç şapka (olgunda kırmızı benekli).
    const sap = "#f2e6d0";
    const yerler: Array<[number, number, number]> = evre === 3 ? [[5, 9, 3.2], [11, 11, 2.6], [8, 13, 1.8]] : [[6, 11, 2], [11, 12, 1.6]];
    for (const [cx, cy, r] of yerler) {
      k.kutu(Math.round(cx) - 1, Math.round(cy), 2, 15 - Math.round(cy) + 1, sap);
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) for (let yy = Math.floor(cy - r); yy <= cy; yy++) {
        if ((x + 0.5 - cx) ** 2 / (r * r) + ((yy + 0.5 - cy) ** 2) / (r * r * 0.55) <= 1) k.p(x, yy, evre === 3 ? renk : "#b8875a");
      }
      if (evre === 3) { k.p(Math.round(cx) - 1, Math.round(cy - r * 0.5), "#ffffff"); k.p(Math.round(cx) + 1, Math.round(cy - r * 0.3), "#ffffff"); }
    }
    return;
  }
  if (sekil === "kok") {
    if (tur === "sogan" || tur === "sarimsak") {
      for (const x of [5, 7, 9, 11]) k.cizgi(x, 14, x + (x < 8 ? -1 : 1), evre === 3 ? 3 : 6, k.sec(y));
    } else if (tur === "havuc") {
      for (const [x, tx] of [[8, 8], [7, 4], [9, 12], [6, 3], [10, 13]]) k.cizgi(x, 14, tx, evre === 3 ? 3 : 6, y[0]);
      for (let i = 0; i < 18; i++) k.p(3 + Math.floor(k.r() * 11), 3 + Math.floor(k.r() * (evre === 3 ? 9 : 6)) + (evre === 3 ? 0 : 3), y[1]);
    } else {
      yaprakKumesi(k, 8, evre === 3 ? 8 : 10, evre === 3 ? 5 : 3.5, y);
      k.cizgi(8, 15, 8, 11, "#4a8a2a");
    }
    if (evre === 3) {
      if (tur === "havuc") { k.kutu(6, 13, 4, 3, renk); k.kutu(7, 12, 2, 1, renk); k.p(6, 14, "#d9701a"); k.p(9, 15, "#d9701a"); }
      else if (tur === "patates") { k.kutu(3, 14, 3, 2, renk); k.kutu(10, 14, 3, 2, renk); k.p(4, 14, "#e2bb84"); k.p(11, 14, "#e2bb84"); }
      else if (tur === "sarimsak") { k.kutu(5, 12, 6, 4, renk); k.kutu(6, 11, 4, 1, renk); k.cizgi(8, 12, 8, 15, "#d8cdb2"); k.p(6, 12, "#ffffff"); }
      else { k.kutu(5, 12, 6, 4, renk); k.kutu(6, 11, 4, 1, renk); k.p(6, 12, "#d9a2e3"); k.p(7, 12, "#d9a2e3"); }
    }
    return;
  }
  if (sekil === "cali") {
    const boy = evre === 3 ? 6 : 4.5;
    yaprakKumesi(k, 8, 15 - boy, boy, y);
    k.cizgi(8, 15, 8, 12, "#3b7a28");
    if (evre === 3) {
      if (tur === "uzum") {
        for (const [cx, cy] of [[5, 9], [11, 10]]) {
          for (const [dx, dy] of [[0, 0], [2, 0], [1, 1], [-1, 1], [3, 1], [0, 2], [2, 2], [1, 3]]) k.kutu(cx + dx - 1, cy + dy, 1, 1, dy % 2 ? renk : "#a25bc4");
          k.p(cx, cy, "#e3c6f0");
        }
        return;
      }
      if (tur === "salatalik") {
        for (const [x, yy] of [[4, 9], [10, 11], [7, 12]]) { k.kutu(x, yy, 2, 4, renk); k.p(x, yy, "#7fd17a"); }
        return;
      }
      const yerler = tur === "cilek" ? [[4, 11], [10, 12], [7, 8], [12, 9]] : [[5, 9], [10, 8], [7, 12], [11, 12], [4, 13]];
      for (const [x, yy] of yerler) {
        k.kutu(x, yy, 2, 2, renk);
        k.p(x, yy, "#ffffff");
        if (tur === "cilek") k.p(x + 1, yy - 1, "#3f9a3c");
      }
    }
    return;
  }
  if (sekil === "uzun") {
    if (parca === "ust") {
      k.cizgi(8, 15, 8, 5, "#5aa232");
      k.cizgi(8, 10, 3, 6, y[0]); k.cizgi(8, 12, 13, 7, y[1]);
      for (const [x, yy] of [[8, 2], [7, 3], [9, 3], [6, 4], [10, 4], [8, 4]]) k.p(x, yy, "#e8c96a");
      return;
    }
    k.kutu(7, 0, 2, 16, "#5aa232");
    k.cizgi(7, 13, 2, 8, y[0]); k.cizgi(8, 11, 14, 6, y[1]); k.cizgi(7, 6, 3, 2, y[2]); k.cizgi(8, 4, 13, 1, y[0]);
    if (evre === 3) {
      k.kutu(9, 6, 3, 6, renk); k.p(9, 6, "#fff3a6"); k.p(10, 8, "#e0b52a"); k.p(11, 10, "#e0b52a");
      k.cizgi(9, 12, 12, 13, "#7cc04f"); k.cizgi(12, 5, 12, 11, "#7cc04f");
    }
    return;
  }
  if (sekil === "bas") {
    if (tur === "ananas") {
      for (const [x, tx] of [[8, 1], [8, 15], [7, 3], [9, 13], [8, 8]]) k.cizgi(x, 15, tx, evre === 3 ? 10 : 8, k.sec(y));
      if (evre === 3) {
        k.daire(8, 10, 3.2, () => k.sec([renk, "#e09a1a", "#ffd25a"]));
        for (const [x, tx] of [[8, 8], [7, 5], [9, 11]]) k.cizgi(8, 7, tx, 2, k.sec(y));
      }
      return;
    }
    if (tur === "lahana") {
      yaprakKumesi(k, 8, 12, evre === 3 ? 6 : 4, y);
      if (evre === 3) { k.daire(8, 11, 4, () => k.sec([renk, "#8fdc6a", "#a6e88a"])); k.cizgi(8, 8, 8, 13, "#d5f2c0"); }
      return;
    }
    for (const [x, tx] of [[8, 2], [8, 14], [7, 4], [9, 12]]) k.cizgi(x, 15, tx, evre === 3 ? 9 : 11, k.sec(y));
    yaprakKumesi(k, 8, 12, 4, y);
    if (evre === 3) {
      k.daire(8, 7.5, 4.2, () => k.sec([renk, "#3aa346", "#277a30"]));
      k.p(6, 5, "#6fd07a"); k.p(9, 4, "#6fd07a");
    }
    return;
  }
  // blok (karpuz): yere yayılan sarmaşık; olgun meyve ayrı küp.
  k.cizgi(1, 14, 15, 13, "#3f8a3a");
  for (const [x, yy] of [[3, 12], [7, 11], [11, 12], [14, 11]]) yaprakKumesi(k, x, yy, 2, y);
  if (evre === 3) { k.p(5, 14, "#f2d43b"); k.p(12, 14, "#f2d43b"); }
}

// ---- atlas listesi -------------------------------------------------------
const DOKULAR: Array<[string, Cizer]> = [
  ["cimen_ust", (k) => { k.doldur(CIMEN, CIMEN_A); for (let i = 0; i < 6; i++) k.p(Math.floor(k.r() * 16), Math.floor(k.r() * 16), "#9be26c"); }],
  ["cimen_yan", (k) => {
    k.doldur(TOPRAK, TOPRAK_A);
    k.doldur(CIMEN, CIMEN_A, 0, 0, 16, 3);
    for (let x = 0; x < 16; x++) if (k.r() < 0.55) k.p(x, 3, k.sec(CIMEN, CIMEN_A));
    for (let x = 0; x < 16; x++) if (k.r() < 0.2) k.p(x, 4, CIMEN[3]);
  }],
  ["toprak", (k) => { k.doldur(TOPRAK, TOPRAK_A); for (let i = 0; i < 5; i++) k.p(Math.floor(k.r() * 16), Math.floor(k.r() * 16), "#b8a58f"); }],
  ["tas", (k) => {
    k.doldur(TAS);
    for (let i = 0; i < 4; i++) { const x = Math.floor(k.r() * 14), y = Math.floor(k.r() * 14); k.cizgi(x, y, x + 2, y + 1, "#727880"); }
  }],
  ["kum", (k) => { k.doldur(KUM); for (let i = 0; i < 4; i++) k.p(Math.floor(k.r() * 16), Math.floor(k.r() * 16), "#d9b96d"); }],
  ["kutuk_yan", (k) => {
    const b = ["#7d5434", "#6c482a", "#8c6142"];
    for (let x = 0; x < 16; x++) { const c = b[(x >> 1) % 3]; for (let y = 0; y < 16; y++) k.p(x, y, k.r() < 0.15 ? b[(x + 1) % 3] : c); }
    for (let i = 0; i < 3; i++) { const x = Math.floor(k.r() * 15), y = Math.floor(k.r() * 13); k.kutu(x, y, 1, 3, "#5a3b22"); }
  }],
  ["kutuk_ust", (k) => {
    for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) {
      const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      k.p(x, y, d > 6.5 ? "#6c482a" : ["#d8b078", "#c79a5e", "#b78a4f"][Math.floor(d) % 3]);
    }
  }],
  ["yaprak", (k) => { k.doldur(YAPRAK); for (let i = 0; i < 26; i++) k.sil(Math.floor(k.r() * 16), Math.floor(k.r() * 16)); }],
  ["elma_yaprak", (k) => {
    k.doldur(YAPRAK);
    for (let i = 0; i < 20; i++) k.sil(Math.floor(k.r() * 16), Math.floor(k.r() * 16));
    for (const [x, y] of [[3, 3], [10, 5], [6, 11], [12, 12]]) { k.kutu(x, y, 2, 2, "#e53935"); k.p(x, y, "#ff8a80"); k.p(x + 1, y - 1, "#6b4729"); }
  }],
  ["tahta", (k) => tahtaCiz(k, TAHTA, "#b7884f")],
  ["cati_gri", (k) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const yy = y % 4, kay = (Math.floor(y / 4) % 2) * 3, xx = (x + kay) % 6;
      const c = yy === 3 ? "#4d5866" : (yy === 0 && xx !== 0) ? "#93a1b2" : xx === 0 ? "#5d6a7a" : "#76859a";
      k.p(x, y, k.r() < 0.06 ? "#8494a8" : c);
    }
  }],
  ["cati", (k) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const yy = y % 4, kay = (Math.floor(y / 4) % 2) * 2, xx = (x + kay) % 4;
      const c = yy === 3 ? "#b84a2b" : (yy === 0 && xx !== 0) ? "#f68a62" : xx === 0 ? "#cf5733" : "#e86a45";
      k.p(x, y, k.r() < 0.06 ? "#f07a52" : c);
    }
  }],
  // ⚠️ ELİF BA: çıtalar ortada kesişip artı (haç gibi) çizmez; pencere üç dikey camdır.
  ["cam", (k) => {
    k.kutu(0, 0, 16, 16, "#c89659");
    k.kutu(1, 1, 14, 14, "#cdefff");
    k.kutu(5, 1, 1, 14, "#c89659"); k.kutu(10, 1, 1, 14, "#c89659");
    for (const [x, y] of [[2, 4], [3, 3], [7, 6], [8, 5], [12, 4], [13, 3], [2, 11], [3, 10]]) k.p(x, y, "#ffffff");
    for (const x of [1, 6, 11]) k.kutu(x, 13, 4, 1, "#a9dcf5");
  }],
  ["kapi_alt", (k) => {
    tahtaCiz(k, ["#a8713e", "#9a6533"], "#7a4c24");
    for (let i = 0; i < 16; i++) { k.p(0, i, "#6e4520"); k.p(15, i, "#6e4520"); }
    k.kutu(11, 6, 2, 2, "#f2c94c"); k.p(11, 6, "#fff2b0");
  }],
  ["kapi_ust", (k) => {
    tahtaCiz(k, ["#a8713e", "#9a6533"], "#7a4c24");
    for (let i = 0; i < 16; i++) { k.p(0, i, "#6e4520"); k.p(15, i, "#6e4520"); k.p(i, 0, "#6e4520"); }
    k.kutu(3, 3, 4, 5, "#cdefff"); k.kutu(9, 3, 4, 5, "#cdefff"); k.p(3, 3, "#ffffff"); k.p(9, 3, "#ffffff");
  }],
  ["yol", (k) => {
    k.doldur(["#d2b98d", "#c3a87b", "#dfc9a1", "#b49a6e"], [0.4, 0.3, 0.2, 0.1]);
    for (let i = 0; i < 6; i++) { const x = Math.floor(k.r() * 15), y = Math.floor(k.r() * 15); k.kutu(x, y, 2, 1, "#a38a62"); }
  }],
  ["tarla", (k) => {
    k.doldur(["#a87a4e", "#9a6c42", "#b6875a", "#8c6038"], [0.4, 0.3, 0.2, 0.1]);
    for (let i = 0; i < 14; i++) k.p(Math.floor(k.r() * 16), Math.floor(k.r() * 16), k.sec(["#7fc24f", "#6aae3f"]));
  }],
  ["surulu", (k) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const sirt = y % 4 === 0 || y % 4 === 1;
      k.p(x, y, sirt ? k.sec(["#93653c", "#875b34"]) : k.sec(["#6f4627", "#63401f", "#7a4f2c"]));
    }
  }],
  ["islak", (k) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const sirt = y % 4 === 0 || y % 4 === 1;
      k.p(x, y, sirt ? k.sec(["#5d3c22", "#55361e"]) : k.sec(["#3f2714", "#462c17", "#4e321b"]));
    }
    for (let i = 0; i < 5; i++) k.p(Math.floor(k.r() * 16), Math.floor(k.r() * 4) * 4, "#8a7766");
  }],
  ["cit", (k) => { k.doldur(["#cfa063", "#bf8f54", "#dcae72"]); for (let y = 0; y < 16; y += 5) k.kutu(0, y, 16, 1, "#a87b45"); }],
  ["cit_beyaz", (k) => { k.doldur(["#fbf8f0", "#efeadc", "#ffffff"]); for (let y = 0; y < 16; y += 5) k.kutu(0, y, 16, 1, "#d8d2c2"); }],
  ["sandik_yan", (k) => { tahtaCiz(k, ["#bb7f40", "#ae7436"], "#7c5126"); k.kutu(0, 5, 16, 2, "#6b4523"); }],
  ["sandik_on", (k) => {
    tahtaCiz(k, ["#bb7f40", "#ae7436"], "#7c5126");
    k.kutu(0, 5, 16, 2, "#6b4523");
    k.kutu(6, 4, 4, 5, "#f4c430"); k.kutu(7, 6, 2, 2, "#8a6a10"); k.p(6, 4, "#fff0a0");
  }],
  ["sandik_ust", (k) => { tahtaCiz(k, ["#c58a4a", "#b67b3d"], "#7c5126", "#6b4523"); }],
  ["tente_k", (k) => { k.doldur(["#ef5656", "#e44b4b", "#f56868"]); for (let x = 0; x < 16; x++) k.p(x, 15, "#c43c3c"); }],
  ["tente_b", (k) => { k.doldur(["#f8f6f0", "#eeece5", "#ffffff"]); for (let x = 0; x < 16; x++) k.p(x, 15, "#d7d4c8"); }],
  ["tezgah", (k) => tahtaCiz(k, ["#efc996", "#e5bc85"], "#c49a62", "#a87d48")],
  ["saman_ust", (k) => {
    k.doldur(["#ecc85e", "#dfb84c", "#f5d77e"]);
    for (let i = 0; i < 10; i++) { const x = Math.floor(k.r() * 14), y = Math.floor(k.r() * 15); k.cizgi(x, y, x + 2, y + 1, "#c99b33"); }
  }],
  ["saman_yan", (k) => {
    for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) k.p(x, y, k.sec(["#ecc85e", "#dfb84c", "#f5d77e"]));
    for (let x = 0; x < 16; x += 3) k.cizgi(x, 0, x, 15, "#d2a740");
    k.kutu(0, 4, 16, 2, "#a8742a"); k.kutu(0, 11, 16, 2, "#a8742a");
  }],
  ["ahir", (k) => tahtaCiz(k, ["#cc473c", "#bd3d33", "#d9574b"], "#9e2f27", "#f3efe4")],
  ["pano", (k) => {
    tahtaCiz(k, ["#c9965a", "#bd8a4f"], "#8f6234", "#6e4520");
    k.kutu(2, 2, 5, 6, "#fffdf3"); k.kutu(9, 3, 5, 5, "#fff3c9"); k.kutu(4, 9, 6, 5, "#e8f6ff");
    for (const [x, y, w] of [[3, 4, 3], [3, 6, 2], [10, 5, 3], [5, 11, 4], [5, 12, 3]]) k.kutu(x, y, w, 1, "#9aa3ad");
    k.p(4, 2, "#e53935"); k.p(11, 3, "#3f7ae0"); k.p(6, 9, "#43a047");
  }],
  ["cicek_k", (k) => cicekCiz(k, "#ff5a6e", "#ffd84a")],
  ["cicek_s", (k) => cicekCiz(k, "#ffd84a", "#ff9a2e")],
  ["cicek_m", (k) => cicekCiz(k, "#6aa8ff", "#ffffff")],
  ["ot", (k) => {
    for (const [x, h] of [[2, 8], [4, 11], [6, 7], [8, 12], [10, 9], [12, 11], [14, 6]]) {
      k.cizgi(x, 15, x + (k.r() < 0.5 ? -1 : 1), 15 - h, k.sec(["#5fb43f", "#6fc54a", "#4f9c36"]));
    }
  }],
  ["kaya", (k) => {
    k.doldur(["#8c9298", "#7f858b"]);
    for (const [cx, cy, r] of [[4, 4, 3], [11, 4, 3.2], [7, 10, 3.4], [13, 12, 2.6], [2, 12, 2.2]]) {
      k.daire(cx, cy, r, () => k.sec(["#aeb4ba", "#a2a8ae", "#b9bfc5"]));
    }
  }],
  ["karpuz_ust", (k) => {
    for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) k.p(x, y, k.sec(["#2f7d32", "#2a7030"]));
    for (let a = 0; a < 6; a++) { const ang = (a / 6) * Math.PI * 2; k.cizgi(8, 8, Math.round(8 + Math.cos(ang) * 7), Math.round(8 + Math.sin(ang) * 7), "#56b85a"); }
    k.p(8, 8, "#6b4729");
  }],
  ["karpuz_yan", (k) => {
    for (let x = 0; x < 16; x++) { const c = (x >> 1) % 2 ? "#2e7d32" : "#5cb85c"; for (let y = 0; y < 16; y++) k.p(x, y, k.r() < 0.12 ? "#3f9a43" : c); }
  }],
  ["ev_mavi", (k) => tahtaCiz(k, ["#3f9fe0", "#3593d6", "#4fadea"], "#2a78b4", "#ffffff")],
  ["ev_yesil", (k) => tahtaCiz(k, ["#5fbf4a", "#54b240", "#6dcb56"], "#3f8f30", "#ffffff")],
  ["ev_pembe", (k) => tahtaCiz(k, ["#ffb6d3", "#ffa9ca", "#ffc4dc"], "#e98bb1", "#ffffff")],
  ["ev_sari", (k) => tahtaCiz(k, ["#ffdb70", "#ffd25a", "#ffe48a"], "#e0b23a", "#ffffff")],
  ["ev_turuncu", (k) => tahtaCiz(k, ["#ff9d4d", "#f78f3d", "#ffab62"], "#d9702a", "#ffffff")],
  ["ev_mor", (k) => tahtaCiz(k, ["#a98ee8", "#9b80de", "#b79cf0"], "#7a62c2", "#ffffff")],
  ["ev_beyaz", (k) => tahtaCiz(k, ["#f4f8ff", "#e8eef8", "#ffffff"], "#c7d2e2", "#9fb6d6")],
  ["ev_lacivert", (k) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const yy = y % 4, kay = (Math.floor(y / 4) % 2) * 2, xx = (x + kay) % 4;
      k.p(x, y, yy === 3 ? "#26326e" : (yy === 0 && xx !== 0) ? "#5262b8" : xx === 0 ? "#2f3c86" : "#3b4aa0");
    }
  }],
  ["ocak_yan", (k) => {
    k.doldur(["#9a8f86", "#8a7f76", "#aaa097"]);
    for (let y = 3; y < 16; y += 4) k.kutu(0, y, 16, 1, "#6f655d");
  }],
  ["ocak_on", (k) => {
    k.doldur(["#9a8f86", "#8a7f76", "#aaa097"]);
    k.kutu(3, 7, 10, 8, "#2a1d16");
    k.kutu(4, 11, 8, 4, "#ff7a1a"); k.kutu(5, 9, 6, 3, "#ffb52e"); k.kutu(7, 8, 2, 2, "#fff0a0");
  }],
  ["ocak_ust", (k) => {
    k.doldur(["#7a706a", "#6c635d"]);
    k.daire(8, 8, 5.5, "#3a3a44"); k.daire(8, 8, 4.5, "#55556a"); k.daire(7, 7, 1.2, "#8a8aa6");
  }],
  ["fener_b", (k) => { k.doldur(["#f6f6f2", "#ecece6", "#ffffff"]); for (let y = 0; y < 16; y += 4) k.kutu(0, y, 16, 1, "#d9d9d2"); }],
  ["fener_k", (k) => { k.doldur(["#e8443a", "#d63a31", "#f05248"]); for (let y = 0; y < 16; y += 4) k.kutu(0, y, 16, 1, "#b82f28"); }],
  ["fener_lamba", (k) => {
    k.kutu(0, 0, 16, 16, "#3a3a44");
    k.kutu(2, 2, 12, 12, "#fff3a0"); k.kutu(4, 4, 8, 8, "#ffffff"); k.kutu(7, 2, 2, 12, "#3a3a44");
  }],
  ["iskele", (k) => tahtaCiz(k, ["#9a6b40", "#8c5f37", "#a8784b"], "#6e4a2a")],
  ["kopru", (k) => tahtaCiz(k, ["#b98552", "#ab7848", "#c7925e"], "#7a5230", "#5e3e22")],
  ["kovan_yan", (k) => {
    for (let y = 0; y < 16; y++) { const c = Math.floor(y / 3) % 2 ? "#e0a72a" : "#f6cf55"; for (let x = 0; x < 16; x++) k.p(x, y, k.r() < 0.1 ? "#d0951f" : c); }
    k.kutu(6, 11, 4, 3, "#3b2a12");
  }],
  ["kovan_ust", (k) => { tahtaCiz(k, ["#c48a4a", "#b67b3d"], "#7c5126", "#6b4523"); }],
  ["fiskiye", (k) => { k.doldur(["#9fb3c2", "#8ea2b2", "#b4c6d3"]); k.kutu(6, 0, 4, 16, "#5f7686"); k.p(7, 2, "#e0f2ff"); }],
  ["balkabagi_ust", (k) => {
    for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) k.p(x, y, k.sec(["#f39c12", "#e68a0c"]));
    k.kutu(7, 6, 2, 4, "#5a7a2a"); k.p(8, 5, "#3f5a1e");
  }],
  ["balkabagi_yan", (k) => {
    for (let x = 0; x < 16; x++) { const c = x % 4 === 0 ? "#d8780a" : "#f39c12"; for (let y = 0; y < 16; y++) k.p(x, y, k.r() < 0.08 ? "#ffb347" : c); }
  }],
  ["fidan", (k) => {
    k.cizgi(8, 15, 8, 6, "#7a5233");
    k.kutu(5, 5, 3, 2, "#62c25c"); k.kutu(9, 4, 3, 2, "#62c25c"); k.kutu(7, 3, 2, 2, "#4fae4a");
    k.kutu(6, 14, 4, 2, "#6b4226");
  }],
  ["fide0", (k) => {
    k.kutu(5, 14, 6, 2, "#6b4226"); k.kutu(6, 13, 4, 1, "#7a4f2c");
    k.p(7, 13, "#f0d9a0"); k.p(9, 14, "#f0d9a0"); k.p(6, 12, "#7fd052");
  }],
];
for (const e of EKIN_SIRASI) {
  const renk = EKINLER[e].renk;
  for (const evre of [1, 2, 3] as const) DOKULAR.push([`ekin_${e}_${evre}`, (k) => ekinCiz(k, e, evre, renk)]);
}
DOKULAR.push(["ekin_misir_3u", (k) => ekinCiz(k, "misir", 3, "#f5d33b", "ust")]);
// Meyve ağacı yaprakları (meyveli hâl): yaprak + meyve rengi benekleri.
for (const m of MEYVE_SIRASI) {
  const r = MEYVELER[m].renk;
  DOKULAR.push([`yaprak_${m}`, (k) => {
    k.doldur(YAPRAK);
    for (let i = 0; i < 18; i++) k.sil(Math.floor(k.r() * 16), Math.floor(k.r() * 16));
    const yerler = m === "muz" ? [[3, 8, 2, 4], [10, 9, 2, 4]] : [[3, 3, 2, 2], [10, 5, 2, 2], [6, 11, 2, 2], [12, 12, 2, 2], [2, 13, 2, 2]];
    for (const [x, y, w, h] of yerler) { k.kutu(x, y, w, h, r); k.p(x, y, "#ffffff"); }
  }]);
}
// ⚠️ MEVSİM DOKULARI: çimen üstü/yanı ve yaprak dört mevsimde ayrı çizilir
// (yaz = temel adlar). Statik örgü mevsim değişince bunlarla yeniden kurulur.
const MEVSIM_CIMEN: Record<0 | 2 | 3, string[]> = {
  0: ["#86d955", "#78cb4b", "#93e264", "#6cbc42"],
  2: ["#b9b94e", "#a9a944", "#c8c35e", "#98973b"],
  3: ["#f4f8ff", "#e6eef8", "#ffffff", "#d8e2ef"],
};
const MEVSIM_YAPRAK: Record<0 | 2 | 3, string[]> = {
  0: ["#5cc25c", "#4fb34f", "#6cd06c", "#ffb7d5"],
  2: ["#e8802a", "#d4602a", "#f2a63a", "#c9452a"],
  3: ["#3e7f4a", "#346f40", "#ffffff", "#e8f0f8"],
};
for (const m of [0, 2, 3] as const) {
  DOKULAR.push([`cimen_ust_m${m}`, (k) => {
    k.doldur(MEVSIM_CIMEN[m], CIMEN_A);
    if (m === 0) for (let i = 0; i < 5; i++) k.p(Math.floor(k.r() * 16), Math.floor(k.r() * 16), k.sec(["#ffd1e6", "#ffffff", "#fff27a"]));
    if (m === 2) for (let i = 0; i < 6; i++) k.p(Math.floor(k.r() * 16), Math.floor(k.r() * 16), k.sec(["#e8802a", "#c9452a"]));
  }]);
  DOKULAR.push([`cimen_yan_m${m}`, (k) => {
    k.doldur(TOPRAK, TOPRAK_A);
    k.doldur(MEVSIM_CIMEN[m], CIMEN_A, 0, 0, 16, 3);
    for (let x = 0; x < 16; x++) if (k.r() < 0.55) k.p(x, 3, k.sec(MEVSIM_CIMEN[m], CIMEN_A));
  }]);
  DOKULAR.push([`yaprak_m${m}`, (k) => {
    k.doldur(MEVSIM_YAPRAK[m], m === 3 ? [0.35, 0.3, 0.2, 0.15] : m === 0 ? [0.35, 0.3, 0.2, 0.15] : undefined);
    for (let i = 0; i < 26; i++) k.sil(Math.floor(k.r() * 16), Math.floor(k.r() * 16));
  }]);
  DOKULAR.push([`elma_yaprak_m${m}`, (k) => {
    k.doldur(MEVSIM_YAPRAK[m]);
    for (let i = 0; i < 20; i++) k.sil(Math.floor(k.r() * 16), Math.floor(k.r() * 16));
    if (m !== 3) for (const [x, y] of [[3, 3], [10, 5], [6, 11], [12, 12]]) { k.kutu(x, y, 2, 2, "#e53935"); k.p(x, y, "#ff8a80"); }
  }]);
}
DOKULAR.push(["ekin_misir_2u", (k) => ekinCiz(k, "misir", 2, "#f5d33b", "ust")]);
// 🍃 Serbest tarlanın YABANİ OTU (`_ciftlikArazi.ts`): çimenden ve çalıdan tek bakışta ayrışsın diye sararmış, uzun,
// tepesi tohumlu saplar (çimen parlak yeşil, çalı pembe benekli koyu yaprak). Listenin SONUNA eklenir: öncekilerin
// sırası (ve tohumlu çizimi) değişmesin.
DOKULAR.push(["yabani_ot", (k) => {
  for (const [x, h] of [[1, 9], [3, 13], [5, 10], [7, 14], [9, 11], [11, 13], [13, 9], [14, 12]]) {
    const ux = x + (k.r() < 0.5 ? -1 : 1), uy = 15 - h;
    k.cizgi(x, 15, ux, uy, k.sec(["#b5a542", "#a39a3c", "#8f9a3a", "#c2b04e"]));
    k.p(ux, uy, "#e9d77a"); k.p(ux, uy + 1, "#d8c05a");
  }
}]);
// 🪵 YERDEKİ KÜTÜK (23 Kasım 2026; kullanıcı: *"bir dala benzemiyor, ağaca benzemiyor"*). Yatık gövdenin kabuğu (lifler
// gövde boyunca: yatay şerit, koyu yarıklar), kesik yüzün yıllık halkaları (açık renk, yuvarlak, kenarı kabuk) ve yosun.
// Listenin SONUNDA: öncekilerin sırası ve tohumlu çizimi değişmez.
DOKULAR.push(["kabuk_yatik", (k) => {
  const b = ["#6a4428", "#5a3920", "#7a5233"];
  for (let y = 0; y < 16; y++) { const c = b[(y >> 1) % 3]; for (let x = 0; x < 16; x++) k.p(x, y, k.r() < 0.12 ? b[(y + 1) % 3] : c); }
  for (let i = 0; i < 4; i++) { const x = Math.floor(k.r() * 12), y = Math.floor(k.r() * 15); k.kutu(x, y, 4, 1, "#3f2814"); }
}]);
DOKULAR.push(["kutuk_halka", (k) => {
  for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) {
    const d = Math.hypot(x - 7.5, y - 7.5);
    k.p(x, y, d > 7 ? "#5a3920" : d > 6.1 ? "#8a5f3a" : ["#f0d3a0", "#d9b47c"][Math.floor(d / 1.5) % 2]);
  }
  k.p(7, 7, "#b88a55"); k.p(8, 8, "#b88a55");
  k.cizgi(8, 8, 12, 4, "#c99e66");                        // kuruma çatlağı
}]);
DOKULAR.push(["yosun", (k) => {
  k.doldur(["#5f9e3a", "#4f8a2f", "#72b347", "#3f7426"], [0.35, 0.3, 0.2, 0.15]);
  for (let i = 0; i < 6; i++) k.p(Math.floor(k.r() * 16), Math.floor(k.r() * 16), "#9fd46a");
}]);
// Kesik kütükten çıkan filizin yaprağı: yosundan açık, taze yeşil.
DOKULAR.push(["filiz", (k) => { k.doldur(["#8ee05a", "#7ccf4a", "#a3ec72"]); k.cizgi(0, 15, 15, 0, "#5fae3a"); }]);

export type DokuAdi = string;
export interface Atlas {
  canvas: HTMLCanvasElement;
  /** [u0, v0, u1, v1] — v yukarı (three.js, flipY). */
  uv: (ad: DokuAdi) => [number, number, number, number];
  /** Doku içinde alt dikdörtgen (piksel), küçük kutular için. */
  uvParca: (ad: DokuAdi, px0: number, py0: number, px1: number, py1: number) => [number, number, number, number];
}

export function atlasKur(): Atlas {
  const canvas = document.createElement("canvas");
  canvas.width = ATLAS_PX; canvas.height = ATLAS_PX;
  const ctx = canvas.getContext("2d");
  const yer = new Map<string, number>();
  DOKULAR.forEach(([ad, ciz], i) => {
    yer.set(ad, i);
    if (!ctx) return;
    const ox = (i % SUTUN) * PX, oy = Math.floor(i / SUTUN) * PX;
    ciz(new Kalem(ctx, ox, oy, rngOf(i + 7)));
  });
  // ⚠️ İÇE PAY: en yakın komşu örneklemede kenar pikseli komşu dokuya
  // taşabiliyor (atlas sızıntısı) — çeyrek piksel içeriden örneklenir.
  const pay = 0.25 / ATLAS_PX;
  const uvParca = (ad: string, px0: number, py0: number, px1: number, py1: number): [number, number, number, number] => {
    const i = yer.get(ad) ?? 0;
    const ox = (i % SUTUN) * PX, oy = Math.floor(i / SUTUN) * PX;
    return [
      (ox + px0) / ATLAS_PX + pay, 1 - (oy + py1) / ATLAS_PX + pay,
      (ox + px1) / ATLAS_PX - pay, 1 - (oy + py0) / ATLAS_PX - pay,
    ];
  };
  return { canvas, uv: (ad) => uvParca(ad, 0, 0, PX, PX), uvParca };
}

// ---- tekil dokular (yüzler, simgeler, su) ----------------------------------
function tekKanvas(boy: number, ciz: (k: Kalem, ctx: CanvasRenderingContext2D) => void, tohum = 1): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = boy; c.height = boy;
  const ctx = c.getContext("2d");
  if (ctx) ciz(new Kalem(ctx, 0, 0, rngOf(tohum)), ctx);
  return c;
}

export function suDokusu(): HTMLCanvasElement {
  return tekKanvas(16, (k) => {
    k.doldur(["#5cc0ec", "#52b4e4", "#66caf2", "#4aa9dc"], [0.35, 0.3, 0.2, 0.15]);
    for (let i = 0; i < 5; i++) { const x = Math.floor(k.r() * 13), y = Math.floor(k.r() * 16); k.kutu(x, y, 3, 1, "#a8e2fa"); }
  }, 99);
}

/** Büyük, parlak gözlü chibi yüz (Pokopia'nın sevimli dili). */
export type YuzTuru =
  | "oyuncu" | "oyuncuKiz" | "dukkanci"
  | "damla" | "filiz" | "pofu" | "piril" | "kipir" | "vizviz" | "kartopu" | "aycik"
  | "tavuk" | "inek" | "koyun" | "at" | "kedi" | "kopek"
  | "tilki" | "tavsan" | "ayi" | "kus" | "baykus" | "karga"
  | "tascik" | "tascikSersem" | "tascikHamle";
const YUZ_TEN: Record<YuzTuru, string> = {
  oyuncu: "#fcd9b8", oyuncuKiz: "#fcd9b8", dukkanci: "#f7cfa8",
  damla: "#5ec8ff", filiz: "#8fdc6a", pofu: "#fff6fb", piril: "#ffcf3f",
  kipir: "#ff9a5c", vizviz: "#ffd54a", kartopu: "#f2f8ff", aycik: "#b9a6ff",
  tavuk: "#fbfbf6", inek: "#fbfbf6", koyun: "#3a3232", at: "#a8693a", kedi: "#f2a65a", kopek: "#d9b07a",
  tilki: "#ee8434", tavsan: "#f1ebe4", ayi: "#9a6a3e", kus: "#5aaee8", baykus: "#a8794c",
  karga: "#2f3342",
  tascik: "#9c9eac", tascikSersem: "#9c9eac", tascikHamle: "#9c9eac",
};
/**
 * 🧑 Köy insanının YÜZÜ (`_ciftlikKisi.ts`): ten, saç perçemi, göz, kirpik/dudak, bıyık, sakal, gözlük,
 * kırışık ve çil kişiye göre çizilir. Eskiden herkes `dukkanci` yüzünü (gri saç + gri bıyık) taşıyordu.
 */
export function kisiYuzDokusu(k: Kisi): HTMLCanvasElement {
  return tekKanvas(16, (c) => {
    c.kutu(0, 0, 16, 16, k.ten);
    const goz = "#2a2438";
    // saç perçemi (kel: yalnız şakaklar; yazma/aşçı şapkası zaten üstünü örter)
    // 🧕 başörtülü: saç yerine yüzü çerçeveleyen örtü (alın bandı + iki yanak kenarı)
    if (k.basortu) { c.kutu(0, 0, 16, 3, k.basortu); c.kutu(0, 3, 2, 13, k.basortu); c.kutu(14, 3, 2, 13, k.basortu); }
    else if (k.sacBicim === "kel") { c.kutu(0, 2, 2, 4, k.sac); c.kutu(14, 2, 2, 4, k.sac); }
    else {
      c.kutu(0, 0, 16, k.sacBicim === "kabarik" ? 4 : 3, k.sac);
      c.kutu(0, 3, 2, k.sacBicim === "uzun" || k.sacBicim === "orgu" ? 13 : 3, k.sac);
      c.kutu(14, 3, 2, k.sacBicim === "uzun" || k.sacBicim === "orgu" ? 13 : 3, k.sac);
      if (k.sacBicim === "kabarik") { c.p(3, 4, k.sac); c.p(7, 4, k.sac); c.p(11, 4, k.sac); }
      else c.kutu(k.kadin ? 9 : 5, 3, 3, 1, k.sac);
    }
    // gözler (+ kadınlarda kirpik, yaşlılarda ak kaş)
    c.kutu(4, 7, 2, 3, goz); c.kutu(10, 7, 2, 3, goz); c.p(4, 7, "#ffffff"); c.p(10, 7, "#ffffff");
    if (k.kadin) { c.p(3, 6, goz); c.p(12, 6, goz); }
    c.kutu(4, 5, 2, 1, k.yasli ? "#e6e2da" : k.sac); c.kutu(10, 5, 2, 1, k.yasli ? "#e6e2da" : k.sac);
    if (k.yasli) { c.p(2, 9, "rgba(120,70,40,0.45)"); c.p(13, 9, "rgba(120,70,40,0.45)"); c.kutu(6, 4, 4, 1, "rgba(120,70,40,0.3)"); }
    // yanaklar, çil
    c.p(3, 11, "#ffa3b4"); c.p(12, 11, "#ffa3b4");
    if (k.cil) for (const [x, y] of [[5, 10], [7, 10], [9, 10], [11, 10], [6, 11], [10, 11]]) c.p(x, y, "rgba(150,80,40,0.55)");
    // ağız
    if (k.kadin) { c.kutu(7, 12, 2, 1, "#d6455a"); c.p(6, 12, "#e98a98"); c.p(9, 12, "#e98a98"); }
    else { c.kutu(7, 12, 2, 1, "#b0584e"); c.p(6, 11, "#b0584e"); c.p(9, 11, "#b0584e"); }
    if (k.sakal) {
      c.kutu(2, 11, 12, 5, k.sac); c.kutu(2, 9, 2, 2, k.sac); c.kutu(12, 9, 2, 2, k.sac);
      c.kutu(6, 12, 4, 1, "#7a3b34");
    }
    if (k.biyik) { c.kutu(4, 11, 8, 1, k.sac); c.kutu(3, 12, 3, 1, k.sac); c.kutu(10, 12, 3, 1, k.sac); }
    if (k.gozluk) {
      const cam = "#3a2f2a";
      c.kutu(3, 6, 4, 1, cam); c.kutu(3, 10, 4, 1, cam); c.kutu(3, 6, 1, 5, cam); c.kutu(6, 6, 1, 5, cam);
      c.kutu(9, 6, 4, 1, cam); c.kutu(9, 10, 4, 1, cam); c.kutu(9, 6, 1, 5, cam); c.kutu(12, 6, 1, 5, cam);
      c.kutu(7, 7, 2, 1, cam); c.p(5, 7, "rgba(255,255,255,0.75)"); c.p(11, 7, "rgba(255,255,255,0.75)");
    }
  });
}
/** @param ortu yalnız `oyuncuKiz`: yüzü çerçeveleyen başörtüsünün rengi (dolapta giyilen). */
export function yuzDokusu(tur: YuzTuru, ortu = "#ef7aa1"): HTMLCanvasElement {
  return tekKanvas(16, (k) => {
    const ten = YUZ_TEN[tur];
    k.kutu(0, 0, 16, 16, ten);
    const goz = "#2a2438";
    const iriGoz = (x: number) => { k.kutu(x, 6, 3, 4, goz); k.p(x, 6, "#ffffff"); k.p(x + 1, 7, "#ffffff"); k.p(x + 2, 9, "#4a4060"); };
    // 🧕 Başörtülü kız (`lib/karakter.ts`): saç yok; yüzü örtü çerçeveler, kirpikli gözler.
    if (tur === "oyuncuKiz") {
      k.kutu(0, 0, 16, 3, ortu); k.kutu(0, 3, 2, 13, ortu); k.kutu(14, 3, 2, 13, ortu);
      k.kutu(4, 7, 2, 3, goz); k.kutu(10, 7, 2, 3, goz); k.p(4, 7, "#ffffff"); k.p(10, 7, "#ffffff");
      k.p(3, 6, goz); k.p(12, 6, goz);
      k.p(3, 11, "#ffa3b4"); k.p(12, 11, "#ffa3b4");
      k.kutu(7, 12, 2, 1, "#c0504d"); k.p(6, 11, "#c0504d"); k.p(9, 11, "#c0504d");
      return;
    }
    if (tur === "oyuncu" || tur === "dukkanci") {
      // oyuncu = Mim: saçı Buddy/Bahçe ile aynı kahve (`MIM_RENK.sac`)
      const sac = tur === "oyuncu" ? "#5a4632" : "#c7c7c7";
      k.kutu(0, 0, 16, 3, sac); k.kutu(0, 3, 2, 3, sac); k.kutu(14, 3, 2, 3, sac); k.kutu(5, 3, 3, 1, sac);
      k.kutu(4, 7, 2, 3, goz); k.kutu(10, 7, 2, 3, goz); k.p(4, 7, "#ffffff"); k.p(10, 7, "#ffffff");
      k.p(3, 11, "#ffa3b4"); k.p(12, 11, "#ffa3b4");
      if (tur === "dukkanci") { k.kutu(5, 11, 6, 1, "#9b9b9b"); k.kutu(4, 12, 2, 1, "#9b9b9b"); k.kutu(10, 12, 2, 1, "#9b9b9b"); }
      else { k.kutu(7, 12, 2, 1, "#c0504d"); k.p(6, 11, "#c0504d"); k.p(9, 11, "#c0504d"); }
      return;
    }
    if (tur === "tavuk" || tur === "inek" || tur === "koyun" || tur === "at") {
      const g = tur === "koyun" ? "#f5f2ea" : goz;
      k.kutu(3, 6, 2, 2, g); k.kutu(11, 6, 2, 2, g); k.p(3, 6, tur === "koyun" ? goz : "#ffffff"); k.p(11, 6, tur === "koyun" ? goz : "#ffffff");
      if (tur === "inek") { k.kutu(0, 0, 5, 4, "#2b2b2b"); k.kutu(12, 1, 4, 3, "#2b2b2b"); }
      if (tur === "koyun") k.kutu(0, 0, 16, 3, "#f5f2ea");
      if (tur === "at") { k.kutu(5, 0, 6, 3, "#5a3420"); k.kutu(6, 3, 4, 13, "#fff3e6"); k.p(6, 13, "#5a3420"); k.p(9, 13, "#5a3420"); }
      return;
    }
    if (tur === "kedi" || tur === "kopek") {
      iriGoz(3); iriGoz(10);
      if (tur === "kedi") {
        k.kutu(5, 11, 6, 4, "#fff3e6");
        for (const y of [1, 3]) { k.kutu(0, y, 3, 1, "#c97a33"); k.kutu(13, y, 3, 1, "#c97a33"); }
        k.p(7, 11, "#ff7f9a"); k.p(8, 11, "#ff7f9a");
        k.p(6, 13, "#5a3040"); k.p(9, 13, "#5a3040"); k.p(7, 12, "#5a3040"); k.p(8, 12, "#5a3040");
      } else {
        k.kutu(4, 11, 8, 5, "#f3e2c4");
        k.kutu(6, 11, 4, 2, "#3a2a24");
        k.kutu(7, 14, 2, 2, "#ff7f9a");
        k.kutu(0, 0, 3, 8, "#9a6a3a"); k.kutu(13, 0, 3, 8, "#9a6a3a");
      }
      return;
    }
    if (tur === "tilki" || tur === "tavsan" || tur === "ayi" || tur === "kus" || tur === "baykus") {
      // Fısıltı Ormanı hayvanları: hepsi sevimli, iri gözlü (korkutucu ayı yok).
      if (tur === "tilki") { k.kutu(2, 10, 12, 6, "#fff3e6"); k.kutu(0, 0, 3, 4, "#5a3020"); k.kutu(13, 0, 3, 4, "#5a3020"); }
      if (tur === "ayi") { k.kutu(4, 10, 8, 6, "#dcb88c"); }
      if (tur === "baykus") {
        for (const x of [1, 9]) { k.kutu(x, 4, 6, 6, "#fff6dc"); }
        k.kutu(2, 0, 3, 3, "#6e4a2c"); k.kutu(11, 0, 3, 3, "#6e4a2c");
        for (const x of [2, 10]) { k.kutu(x + 1, 5, 3, 4, goz); k.p(x + 1, 5, "#ffffff"); }
        k.kutu(7, 9, 2, 3, "#f5a623");
        return;
      }
      iriGoz(3); iriGoz(10);
      if (tur === "kus") { k.kutu(6, 10, 4, 2, "#f5a623"); k.p(7, 12, "#e08a10"); k.p(8, 12, "#e08a10"); return; }
      k.kutu(1, 11, 2, 1, "#ff9fb8"); k.kutu(13, 11, 2, 1, "#ff9fb8");
      if (tur === "tavsan") { k.kutu(7, 10, 2, 1, "#ff8fb0"); k.p(7, 12, "#5a3040"); k.p(8, 12, "#5a3040"); }
      else { k.kutu(7, 10, 2, 2, "#3a2a24"); k.p(6, 13, "#5a3040"); k.p(9, 13, "#5a3040"); }
      return;
    }
    if (tur === "tascik" || tur === "tascikSersem") {
      // 🪨 Somurtkan Taşçık (zıplama pilotu): SEVİMLİ surat asma — iri açık gözler, yanağı şişkin,
      // kaşlar hafif İÇE eğik (kızgın değil "küs"). Kırmızı göz / diş / kaşlar sert YOK (korku → PEGI 7).
      for (const [x, y] of [[1, 2], [12, 1], [6, 14], [14, 12]]) k.p(x, y, "#868898");
      k.kutu(1, 12, 3, 1, "#ffb3c4"); k.kutu(12, 12, 3, 1, "#ffb3c4");
      if (tur === "tascik") {
        for (const x of [3, 10]) { k.kutu(x, 6, 3, 4, "#f7f5ef"); k.kutu(x + 1, 7, 2, 3, "#2a2438"); k.p(x + 1, 7, "#ffffff"); }
        k.kutu(3, 4, 3, 1, "#4a4c5c"); k.p(5, 5, "#4a4c5c"); k.kutu(10, 4, 3, 1, "#4a4c5c"); k.p(10, 5, "#4a4c5c");
        k.kutu(6, 12, 4, 1, "#4a3a48"); k.p(5, 13, "#4a3a48"); k.p(10, 13, "#4a3a48");
      } else {
        // Sersem: sarmal (×) gözler, dalgalı ağız.
        for (const x of [3, 10]) { k.p(x, 6, "#2a2438"); k.p(x + 2, 6, "#2a2438"); k.p(x + 1, 7, "#2a2438"); k.p(x, 8, "#2a2438"); k.p(x + 2, 8, "#2a2438"); }
        for (let x = 5; x <= 10; x++) k.p(x, x % 2 ? 12 : 13, "#4a3a48");
      }
      return;
    }
    if (tur === "tascikHamle") {
      // 💥 Çarpma hamlesi: "hıh!" — sıkılmış (> <) gözler, şişkin pembe yanak, yuvarlak açık ağız. Çizgi film
      // gayreti; sert kaş, diş, kırmızı göz YOK (korku → PEGI 7).
      for (const [x, y] of [[1, 2], [12, 1], [6, 14], [14, 12]]) k.p(x, y, "#868898");
      k.kutu(1, 11, 3, 2, "#ffb3c4"); k.kutu(12, 11, 3, 2, "#ffb3c4");
      k.kutu(3, 6, 2, 1, "#2a2438"); k.kutu(4, 7, 2, 1, "#2a2438"); k.kutu(3, 8, 2, 1, "#2a2438");
      k.kutu(11, 6, 2, 1, "#2a2438"); k.kutu(10, 7, 2, 1, "#2a2438"); k.kutu(11, 8, 2, 1, "#2a2438");
      k.kutu(7, 11, 2, 2, "#4a3a48"); k.p(7, 12, "#ff9fb8");
      return;
    }
    if (tur === "karga") {
      // 🐦‍⬛ Karga: koyu yüzde AÇIK göz akı (koyu tende siyah göz kaybolurdu), parlak göz bebeği.
      // Gaga ÇİZİLMEZ — 3B kutu olarak yüzden öne çıkar.
      for (const x of [2, 10]) { k.kutu(x, 5, 4, 4, "#f4f1e8"); k.kutu(x + 1, 6, 2, 3, "#14141c"); k.p(x + 1, 6, "#ffffff"); }
      k.kutu(1, 2, 14, 1, "#3c4155");
      return;
    }
    if (tur === "kipir") {
      // Pullu balık yüzü: alın pulları, yuvarlak göz, "o" ağız.
      for (let x = 1; x < 15; x += 3) { k.p(x, 2, "#ffb98a"); k.p(x + 1, 3, "#ffb98a"); }
      iriGoz(3); iriGoz(10);
      k.kutu(7, 11, 2, 2, "#5a3040"); k.p(7, 11, "#ff9fb8");
      k.kutu(1, 11, 2, 1, "#ff6f8a"); k.kutu(13, 11, 2, 1, "#ff6f8a");
      return;
    }
    if (tur === "vizviz") {
      // Çizgili arı: iki kahverengi şerit, anten kökleri.
      k.kutu(0, 3, 16, 2, "#3a2a1a"); k.kutu(0, 13, 16, 2, "#3a2a1a");
      k.p(4, 0, "#3a2a1a"); k.p(11, 0, "#3a2a1a"); k.p(4, 1, "#3a2a1a"); k.p(11, 1, "#3a2a1a");
      iriGoz(3); iriGoz(10);
      k.kutu(1, 11, 2, 1, "#ff9fb8"); k.kutu(13, 11, 2, 1, "#ff9fb8");
      k.p(7, 11, "#5a3040"); k.p(8, 12, "#5a3040"); k.p(9, 11, "#5a3040");
      return;
    }
    if (tur === "kartopu") {
      // Kardan dost: kömür gözler, havuç burun, gülümseyen taş ağız.
      for (const [x, y] of [[2, 3], [13, 4], [5, 1], [10, 2]]) k.p(x, y, "#dce9f8");
      k.kutu(4, 6, 2, 2, goz); k.kutu(10, 6, 2, 2, goz); k.p(4, 6, "#ffffff"); k.p(10, 6, "#ffffff");
      k.kutu(7, 9, 3, 2, "#ff8a2a"); k.p(10, 10, "#ff8a2a");
      for (const x of [5, 7, 9, 11]) k.p(x, 13 - (x === 5 || x === 11 ? 1 : 0), "#3a3a44");
      k.kutu(1, 11, 2, 1, "#ffb3c6"); k.kutu(13, 11, 2, 1, "#ffb3c6");
      return;
    }
    if (tur === "aycik") {
      // Hilal değil: alnında küçük bir yıldız (dinî motif yok), uykulu yarım göz.
      k.p(7, 1, "#fff6b0"); k.p(8, 1, "#fff6b0"); k.p(7, 2, "#fff6b0"); k.p(8, 2, "#fff6b0"); k.p(6, 2, "#fff6b0"); k.p(9, 2, "#fff6b0"); k.p(7, 3, "#fff6b0"); k.p(8, 3, "#fff6b0"); k.p(7, 0, "#fff6b0");
      for (const x of [3, 10]) { k.kutu(x, 7, 3, 3, goz); k.kutu(x, 7, 3, 1, "#8f7ad9"); k.p(x + 1, 8, "#ffffff"); }
      k.kutu(1, 11, 2, 1, "#ff9fd0"); k.kutu(13, 11, 2, 1, "#ff9fd0");
      k.p(7, 12, "#5a3040"); k.p(8, 12, "#5a3040");
      return;
    }
    // Pıtırcıklar: parlak alın, iri göz, al yanak, küçük ağız.
    for (const [x, y] of [[2, 2], [3, 1], [4, 1], [2, 3]]) k.p(x, y, "#ffffff");
    iriGoz(3); iriGoz(10);
    k.kutu(1, 11, 2, 1, "#ff9fb8"); k.kutu(13, 11, 2, 1, "#ff9fb8");
    k.p(7, 11, "#5a3040"); k.p(8, 12, "#5a3040"); k.p(9, 11, "#5a3040");
    if (tur === "piril") { k.kutu(0, 0, 16, 2, "#e0a91f"); }
  }, tur.length + tur.charCodeAt(0));
}

/** İnek gövdesi: beyaz üstüne siyah benekler. */
export function inekDokusu(): HTMLCanvasElement {
  return tekKanvas(16, (k) => {
    k.doldur(["#fbfbf6", "#f2f2ec"]);
    for (const [cx, cy, r] of [[4, 4, 3], [12, 10, 3.5], [3, 13, 2], [12, 2, 2]]) k.daire(cx, cy, r, "#2b2b2b");
  }, 5);
}

export function yildizDokusu(): HTMLCanvasElement {
  return tekKanvas(16, (k) => {
    for (let i = 1; i < 15; i++) { k.p(7, i, "#fff1a0"); k.p(8, i, "#fff1a0"); k.p(i, 7, "#fff1a0"); k.p(i, 8, "#fff1a0"); }
    k.kutu(6, 6, 4, 4, "#ffffff");
    for (const [x, y] of [[4, 4], [11, 4], [4, 11], [11, 11], [5, 5], [10, 5], [5, 10], [10, 10]]) k.p(x, y, "#ffd84a");
  }, 3);
}

/** Olta şamandırası (kırmızı-beyaz). */
export function samandiraDokusu(): HTMLCanvasElement {
  return tekKanvas(16, (k) => {
    k.daire(8, 9, 5, "#ffffff");
    for (let x = 3; x <= 13; x++) for (let y = 4; y <= 8; y++) if ((x + 0.5 - 8) ** 2 + (y + 0.5 - 9) ** 2 <= 25) k.p(x, y, "#ef3b3b");
    k.kutu(7, 1, 2, 4, "#3a3a44"); k.p(6, 6, "#ffb3b3");
  }, 11);
}

export function kalpDokusu(): HTMLCanvasElement {
  return tekKanvas(16, (k) => {
    const s = ["  XX   XX  ", " XXXX XXXX ", "XXXXXXXXXXX", "XXXXXXXXXXX", " XXXXXXXXX ", "  XXXXXXX  ", "   XXXXX   ", "    XXX    ", "     X     "];
    s.forEach((sat, y) => [...sat].forEach((ch, x) => { if (ch === "X") k.p(x + 2, y + 3, "#ff4d6d"); }));
    k.p(4, 4, "#ffffff"); k.p(3, 5, "#ffc2cf");
  }, 4);
}

/** Konuşma balonu + ünlem (misafir Pıtırcık'ın üstünde). */
export function balonDokusu(): HTMLCanvasElement {
  return tekKanvas(16, (k) => {
    k.kutu(2, 1, 12, 11, "#ffffff"); k.kutu(1, 2, 14, 9, "#ffffff");
    k.kutu(6, 12, 3, 1, "#ffffff"); k.p(6, 13, "#ffffff");
    k.kutu(7, 3, 2, 5, "#ff7a1a"); k.kutu(7, 9, 2, 2, "#ff7a1a");
  }, 6);
}

/** Görev oku: sarı, kalın kenarlı, aşağı bakan. */
export function okDokusu(): HTMLCanvasElement {
  return tekKanvas(16, (k) => {
    const s = ["   OOOOOOO    ", "   OYYYYYO    ", "   OYYYYYO    ", "   OYYYYYO    ", "OOOOYYYYYOOOO ", "OYYYYYYYYYYYO ", " OYYYYYYYYYO  ", "  OYYYYYYYO   ", "   OYYYYYO    ", "    OYYYO     ", "     OYO      ", "      O       "];
    s.forEach((sat, y) => [...sat].forEach((ch, x) => {
      if (ch === "O") k.p(x + 1, y + 2, "#7a4b00");
      if (ch === "Y") k.p(x + 1, y + 2, y < 5 ? "#ffe066" : "#ffcc33");
    }));
  }, 8);
}

/** Yumuşak ışık lekesi (fener, Pırıl) — doğrusal süzgeçle kullanılır. */
export function isikDokusu(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 64;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,240,190,1)");
    g.addColorStop(0.35, "rgba(255,210,120,0.5)");
    g.addColorStop(1, "rgba(255,180,80,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  }
  return c;
}

export function golgeDokusu(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 32; c.height = 32;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "rgba(0,0,0,0.42)");
    g.addColorStop(0.6, "rgba(0,0,0,0.22)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32);
  }
  return c;
}
// 🐾 Binaların KAPI ÖNÜ (hayvan yeri, `binaOnKaresiMi`): ana yoldan ve sürülü topraktan ayrı renk (kullanıcı, 23 Kasım 2026:
// "başka bir renk ekle"). Sarımsı, saman serpilmiş, toynak izli toprak. Listenin SONUNA: öncekilerin çizimi değişmesin.
DOKULAR.push(["hayvan_yolu", (k) => {
  k.doldur(["#e2c178", "#d6b36a", "#ebcd88", "#c9a45c"], [0.4, 0.3, 0.2, 0.1]);
  for (let i = 0; i < 9; i++) { const x = Math.floor(k.r() * 14), y = 1 + Math.floor(k.r() * 13); k.cizgi(x, y, x + 2, y + (k.r() < 0.5 ? 1 : -1), k.sec(["#f3dc8e", "#b8923f"])); }
  for (const [x, y] of [[3, 4], [10, 11], [12, 3]]) { k.kutu(x, y, 2, 2, "#a8854a"); k.p(x + 1, y, "#c9a45c"); }
}]);
// 🥾 KÖY PATİKASI (`KOY_PATIKASI`): ana yolun çakılından ve hayvan yolunun saman sarısından ayrı, koyu kahve ezilmiş
// toprak; ortası ayak izinden açık, kenarlarında çimen tutamları, arada çakıl taşı. Listenin SONUNA.
DOKULAR.push(["patika", (k) => {
  k.doldur(["#8a6a44", "#7d5f3c", "#96754d", "#6f5434"], [0.4, 0.3, 0.2, 0.1]);
  for (let y = 0; y < 16; y++) for (let x = 5; x < 11; x++) if (k.r() < 0.35) k.p(x, y, k.sec(["#a3825a", "#9a7a52"]));
  for (let i = 0; i < 6; i++) { const x = k.r() < 0.5 ? Math.floor(k.r() * 2) : 14 + Math.floor(k.r() * 2), y = Math.floor(k.r() * 15); k.p(x, y, "#6aa84f"); k.p(x, y + 1, "#5b9443"); }
  for (const [x, y] of [[4, 3], [11, 9], [7, 13]]) { k.p(x, y, "#b9b3a6"); k.p(x + 1, y, "#9d978b"); }
}]);
// 🍄 DEV KÜTÜĞÜN MANTARI (tur 61, `_ciftlikKutukBicim.ts`): krem sap ve kırmızı, beyaz benekli şapka. Listenin SONUNA.
DOKULAR.push(["mantar_sap", (k) => { k.doldur(["#f3e7cf", "#e8d9bb", "#fbf1de"]); }]);
DOKULAR.push(["mantar_sapka", (k) => {
  k.doldur(["#d8322a", "#c4261f", "#e2443a"], [0.5, 0.3, 0.2]);
  for (const [x, y] of [[2, 3], [9, 2], [6, 8], [12, 10], [3, 12], [13, 4]]) k.kutu(x, y, 2, 2, "#fff6ea");
}]);
