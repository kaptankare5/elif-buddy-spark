/**
 * 🌌 Uzay Savaşı'nın HAREKETLİ arka planı — tek tuval, kendi rAF döngüsü.
 *
 * Kullanıcı (26 Kasım 2026): arka plan belirgin biçimde hareket etsin; yıldız katmanları aşağı doğru farklı
 * hızlarda aksın (uçuyormuşuz hissi), ara sıra yavaşça geçen bir gezegen, uzak bir kuyruklu yıldız, süzülen
 * nebula bulutları olsun. Yanıp sönen hiçbir şey yok.
 *
 * ⚠️ PERFORMANS: her karede React render YOK; çizim tek bir `<canvas>`a yapılır. Gradyanlar kare başına
 * üretilmez (`performans.md`): nebula, gezegen ve kuyruklu yıldız bir kez ekran dışı tuvale çizilir, karede
 * yalnız `drawImage` ile konur. Yıldızlar düz dikdörtgen/çizgi (en ucuz çizim).
 *
 * ⚠️ YANIP SÖNME YOK: yıldızların parlaklığı sabittir (pırıltı yok); kuyruklu yıldız ve gezegen yumuşak bir
 * zarfla (sinüs) belirip söner, tek karede açılıp kapanmaz.
 *
 * ⚠️ `prefers-reduced-motion`: akış hızı `hareketKatsayisi()` ile KISILIR (sıfırlanmaz, `oyun-ortak.md`).
 */
import { hareketKatsayisi } from "@/lib/gameFeel";

interface Yildiz { x: number; y: number; r: number; a: number }
interface Katman { hiz: number; yildizlar: Yildiz[]; renk: string; cizgi: boolean }
interface Nebula { img: HTMLCanvasElement; x: number; y: number; hiz: number; salinim: number; faz: number }
interface Gezegen { img: HTMLCanvasElement; x: number; y: number; hiz: number }
interface Kuyruklu { img: HTMLCanvasElement; x: number; y: number; vx: number; vy: number; t: number; sure: number; aci: number }

export interface ArkaPlanAyar {
  /** Akış çarpanı (1 = normal). Oyun hızlandıkça yıldızlar da hızlanır. Her karede okunur. */
  hiz: () => number;
}

/** [a, b) aralığında rastgele sayı — düzensiz gökyüzü (düzenli ızgara desen gibi duruyordu). */
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function tuval(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/** Yumuşak, çok katmanlı bulut (nebula) — bir kez çizilir. */
function nebulaCiz(boy: number, renkler: [string, string]): HTMLCanvasElement {
  const c = tuval(boy, boy * 0.8);
  const g = c.getContext("2d");
  if (!g) return c;
  for (let i = 0; i < 6; i++) {
    const cx = rnd(0.25, 0.75) * c.width;
    const cy = rnd(0.25, 0.75) * c.height;
    const r = rnd(0.22, 0.42) * boy;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    gr.addColorStop(0, i % 2 ? renkler[0] : renkler[1]);
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, c.width, c.height);
  }
  return c;
}

const GEZEGEN_RENK: [string, string, string][] = [
  ["#fde68a", "#f59e0b", "#9a3412"],
  ["#a5f3fc", "#38bdf8", "#1e3a8a"],
  ["#f9a8d4", "#c084fc", "#4c1d95"],
  ["#bbf7d0", "#34d399", "#065f46"],
];

/** Uzak gezegen (bazen halkalı) — bir kez çizilir. */
function gezegenCiz(cap: number): HTMLCanvasElement {
  const halkali = Math.random() < 0.5;
  const c = tuval(cap * 2, cap * 1.4);
  const g = c.getContext("2d");
  if (!g) return c;
  const [acik, orta, koyu] = GEZEGEN_RENK[Math.floor(Math.random() * GEZEGEN_RENK.length)];
  const cx = c.width / 2, cy = c.height / 2, r = cap / 2;
  // hafif hale
  const hale = g.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 1.35);
  hale.addColorStop(0, "rgba(255,255,255,0.18)");
  hale.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = hale;
  g.beginPath(); g.arc(cx, cy, r * 1.35, 0, Math.PI * 2); g.fill();
  const govde = g.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
  govde.addColorStop(0, acik); govde.addColorStop(0.55, orta); govde.addColorStop(1, koyu);
  g.fillStyle = govde;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  // yumuşak şeritler
  g.save();
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip();
  g.globalAlpha = 0.18;
  g.fillStyle = "#ffffff";
  for (let i = -2; i <= 2; i++) g.fillRect(cx - r, cy + i * r * 0.32, r * 2, r * 0.1);
  g.restore();
  if (halkali) {
    g.save();
    g.translate(cx, cy); g.rotate(-0.35);
    g.strokeStyle = "rgba(255,240,200,0.55)";
    g.lineWidth = Math.max(2, r * 0.12);
    g.beginPath(); g.ellipse(0, 0, r * 1.55, r * 0.38, 0, Math.PI * 0.05, Math.PI * 0.95, true); g.stroke();
    g.restore();
  }
  return c;
}

/** Kuyruklu yıldız: baş sağda, kuyruk solda — bir kez çizilir, karede döndürülerek konur. */
function kuyrukluCiz(boy: number): HTMLCanvasElement {
  const c = tuval(boy, boy * 0.14);
  const g = c.getContext("2d");
  if (!g) return c;
  const cy = c.height / 2;
  const kuyruk = g.createLinearGradient(0, 0, c.width, 0);
  kuyruk.addColorStop(0, "rgba(186,230,253,0)");
  kuyruk.addColorStop(0.75, "rgba(186,230,253,0.35)");
  kuyruk.addColorStop(1, "rgba(255,255,255,0.9)");
  g.fillStyle = kuyruk;
  g.beginPath();
  g.moveTo(0, cy);
  g.lineTo(c.width - cy, cy - cy * 0.8);
  g.lineTo(c.width - cy, cy + cy * 0.8);
  g.closePath(); g.fill();
  const bas = g.createRadialGradient(c.width - cy, cy, 0, c.width - cy, cy, cy);
  bas.addColorStop(0, "rgba(255,255,255,1)");
  bas.addColorStop(0.4, "rgba(224,242,254,0.8)");
  bas.addColorStop(1, "rgba(224,242,254,0)");
  g.fillStyle = bas;
  g.beginPath(); g.arc(c.width - cy, cy, cy, 0, Math.PI * 2); g.fill();
  return c;
}

/**
 * Tuvali kurar ve döngüyü başlatır; dönen işlev her şeyi durdurur (efekt temizliği).
 * Tuval, ebeveyninin ölçüsünü alır (ResizeObserver).
 */
export function uzayArkaPlanKur(canvas: HTMLCanvasElement, ayar: ArkaPlanAyar): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  let W = 0, H = 0;
  let katmanlar: Katman[] = [];
  let nebulalar: Nebula[] = [];
  let gezegen: Gezegen | null = null;
  let kuyruklu: Kuyruklu | null = null;
  // İlk gezegen ve kuyruklu yıldız erken gelsin ki çocuk ilk dakikada görsün.
  let gezegenBekle = 4;
  let kuyrukluBekle = 6;

  const katmanKur = () => {
    const alan = (W * H) / (360 * 480);
    const yap = (adet: number, rMin: number, rMax: number, aMin: number): Yildiz[] =>
      Array.from({ length: Math.round(adet * alan) }, () => ({
        x: Math.random() * W, y: Math.random() * H, r: rnd(rMin, rMax), a: rnd(aMin, 1),
      }));
    // Uzak: çok, küçük, yavaş · orta · yakın: az, iri, hızlı ve hafif çizgi (hız hissi).
    katmanlar = [
      { hiz: 0.035, yildizlar: yap(70, 0.5, 1.0, 0.35), renk: "#c7d2fe", cizgi: false },
      { hiz: 0.09, yildizlar: yap(34, 0.9, 1.6, 0.5), renk: "#e0e7ff", cizgi: false },
      { hiz: 0.24, yildizlar: yap(14, 1.3, 2.2, 0.65), renk: "#ffffff", cizgi: true },
    ];
  };
  const nebulaKur = () => {
    const boy = Math.max(W, H) * 0.9;
    nebulalar = [
      { img: nebulaCiz(boy, ["rgba(168,85,247,0.22)", "rgba(236,72,153,0.14)"]), x: -0.2, y: 0.05, hiz: 0.012, salinim: 0.04, faz: 0 },
      { img: nebulaCiz(boy * 0.8, ["rgba(56,189,248,0.18)", "rgba(99,102,241,0.16)"]), x: 0.45, y: 0.55, hiz: 0.016, salinim: 0.05, faz: 2 },
      { img: nebulaCiz(boy * 0.7, ["rgba(45,212,191,0.12)", "rgba(168,85,247,0.12)"]), x: 0.1, y: -0.7, hiz: 0.012, salinim: 0.03, faz: 4 },
    ];
  };

  const olc = () => {
    const p = canvas.parentElement;
    if (!p) return;
    // ⚠️ İÇ KUTU (kenarlık hariç): tuval `absolute inset-0` ile kenarlığın içine yerleşir; dış ölçü alınınca
    // kenarlık kadar taşıp kırpılıyordu.
    const pw = p.clientWidth, ph = p.clientHeight;
    if (pw <= 0 || ph <= 0) return;
    const yeniW = Math.round(pw), yeniH = Math.round(ph);
    if (yeniW === W && yeniH === H) return;
    W = yeniW; H = yeniH;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    katmanKur();
    nebulaKur();
  };
  olc();
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(olc) : null;
  if (ro && canvas.parentElement) ro.observe(canvas.parentElement);

  let raf = 0;
  let son = performance.now();
  let zaman = 0;

  const kare = (simdi: number) => {
    raf = requestAnimationFrame(kare);
    const dt = Math.min(0.05, (simdi - son) / 1000);
    son = simdi;
    if (W === 0) { olc(); return; }
    const k = Math.max(0.2, ayar.hiz()) * hareketKatsayisi();
    zaman += dt;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // 1) Nebula — en arkada, çok yavaş aşağı süzülür, hafifçe yana salınır.
    for (const n of nebulalar) {
      n.y += n.hiz * k * dt;
      const nh = n.img.height / H;
      if (n.y > 1.1) n.y = -nh - 0.1;
      const sx = (n.x + Math.sin(zaman * 0.07 + n.faz) * n.salinim) * W;
      ctx.drawImage(n.img, sx, n.y * H);
    }

    // 2) Uzak gezegen — ara sıra, ekranı çok yavaş (≈35-45 sn) geçer.
    if (!gezegen) {
      gezegenBekle -= dt * Math.max(0.5, k);
      if (gezegenBekle <= 0) {
        const cap = rnd(0.16, 0.26) * W;
        const img = gezegenCiz(cap);
        const solda = Math.random() < 0.5;
        gezegen = { img, x: solda ? rnd(-0.15, 0.2) : rnd(0.55, 0.85), y: -img.height / H - 0.02, hiz: rnd(0.024, 0.03) };
      }
    } else {
      gezegen.y += gezegen.hiz * k * dt;
      ctx.drawImage(gezegen.img, gezegen.x * W, gezegen.y * H);
      if (gezegen.y * H > H + 10) { gezegen = null; gezegenBekle = rnd(18, 30); }
    }

    // 3) Yıldız katmanları — paralaks: yakın katman uzaktakinden ~7 kat hızlı.
    for (const kt of katmanlar) {
      const dy = kt.hiz * H * k * dt;
      ctx.fillStyle = kt.renk;
      ctx.strokeStyle = kt.renk;
      for (const y of kt.yildizlar) {
        y.y += dy;
        if (y.y > H + 4) { y.y = -4; y.x = Math.random() * W; }
        ctx.globalAlpha = y.a;
        if (kt.cizgi) {
          // hızla uzayan ince iz: hız hissi verir, yanıp sönmez
          const boy = 2 + kt.hiz * H * k * 0.06;
          ctx.lineWidth = y.r;
          ctx.beginPath(); ctx.moveTo(y.x, y.y - boy); ctx.lineTo(y.x, y.y); ctx.stroke();
        } else {
          ctx.fillRect(y.x - y.r / 2, y.y - y.r / 2, y.r, y.r);
        }
      }
    }
    ctx.globalAlpha = 1;

    // 4) Uzak kuyruklu yıldız — üst yarıda çapraz, ≈4-5 sn'de geçer, yumuşak belirip söner.
    if (!kuyruklu) {
      kuyrukluBekle -= dt;
      if (kuyrukluBekle <= 0) {
        const soldan = Math.random() < 0.5;
        const boy = rnd(0.28, 0.4) * W;
        const sure = rnd(4, 5.5);
        const vx = (soldan ? 1 : -1) * W * rnd(0.22, 0.3);
        const vy = H * rnd(0.04, 0.08);
        kuyruklu = {
          img: kuyrukluCiz(boy), sure, t: 0, vx, vy,
          x: soldan ? rnd(-0.05, 0.25) * W : rnd(0.75, 1.05) * W,
          y: rnd(0.06, 0.32) * H,
          aci: Math.atan2(vy, vx),
        };
      }
    } else {
      const kq = kuyruklu;
      // ⚠️ Kuyruklu yıldız reduced-motion'da da gerçek süresinde geçer ama yolu kısalır (hız k ile çarpılır).
      kq.t += dt;
      kq.x += kq.vx * k * dt;
      kq.y += kq.vy * k * dt;
      const u = Math.min(1, kq.t / kq.sure);
      ctx.globalAlpha = Math.sin(u * Math.PI) * 0.85;   // 0 → 1 → 0, yumuşak zarf
      ctx.save();
      ctx.translate(kq.x, kq.y);
      ctx.rotate(kq.aci);
      ctx.drawImage(kq.img, -kq.img.width, -kq.img.height / 2);
      ctx.restore();
      ctx.globalAlpha = 1;
      if (kq.t >= kq.sure) { kuyruklu = null; kuyrukluBekle = rnd(12, 20); }
    }
  };
  raf = requestAnimationFrame(kare);

  return () => {
    cancelAnimationFrame(raf);
    ro?.disconnect();
  };
}
