// 🌩️ SOMURTKAN BULUT — ÇİZİM (canvas). Mantık `_bulutBoss.ts`'te.
//
// Yüz her durumda başka bir şey SÖYLER — klasik boss'larda çocuk ne
// olacağını yüzden okur:
//   uyku      kapalı göz + "Zz"          → "henüz başlamadı"
//   saldırı   çatık kaş + somurtma        → "dikkat, kaç"
//   titreme   (kilit)                      → "ŞİMDİ geliyor"
//   yanak     şişik yanak                  → "bir şey tükürecek"
//   yorgun    sarmal göz + esneme + yıldız → "şimdi senin sıran"
//   vuruluyor iri göz                      → ışık topu geliyor
//   vuruldu   >_< + gıdıklanma             → "oldu!" (acı değil gıdık)
//   hapşu     kapalı göz + hapşırık bulutu → yanlış cevap, ceza yok
//   mutlu     ^ ^ + kocaman gülüş          → "kazandın"
// ⚠️ Korkutucu değil: diş, kırmızı göz, keskin hat YOK. 3-8 yaş.
import { maceraMetni } from "./_maceraMetin";
import {
  BULUT_CAN, BULUT_H, BULUT_W, SURE, TOP_UCUS_SN, fazIcin,
  type Bulut, type Tehlike,
} from "./_bulutBoss";

const PUFLAR: [number, number, number][] = [
  [-44, 10, 32], [-20, -14, 38], [14, -18, 36], [42, 4, 32], [-6, 20, 36], [28, 22, 28],
];

function renk(b: Bulut, time: number): { ic: string; dis: string } {
  if (b.durum === "mutlu" || b.durum === "gitti") return { ic: "#ffffff", dis: "#fde7f3" };
  const lit = 1 - b.can / BULUT_CAN;              // ışık aldıkça açılır
  const f = fazIcin(b.can);
  const firtina = f === 1 ? 0 : f === 2 ? 0.25 : 0.4;
  const r = 78 + lit * 90 - firtina * 20, gg = 72 + lit * 88 - firtina * 26, bb = 118 + lit * 80 + firtina * 12;
  const titre = b.titreme > 0 ? Math.sin(time * 40) * 8 : 0;
  return {
    ic: `rgb(${r + 22 + titre | 0}, ${gg + 22 + titre | 0}, ${bb + 18 | 0})`,
    dis: `rgb(${r - 18 | 0}, ${gg - 20 | 0}, ${bb - 12 | 0})`,
  };
}

/** Yerdeki uyarı gölgesi (çarpma / ezme). Bulut KİLİTLENİNCE koyulaşır ve atar. */
export function golgeCiz(g: CanvasRenderingContext2D, b: Bulut, zemin: number, time: number) {
  if (b.golgeX === null || b.golgeK <= 0) return;
  const k = b.golgeK;
  g.save();
  g.fillStyle = `rgba(30, 27, 75, ${0.12 + 0.45 * k})`;
  g.beginPath();
  g.ellipse(b.golgeX, zemin + 3, (BULUT_W / 2) * (0.7 + 0.3 * k), 9, 0, 0, Math.PI * 2);
  g.fill();
  if (b.titreme > 0) {
    const nabiz = 0.5 + 0.5 * Math.sin(time * 18);
    g.strokeStyle = `rgba(250, 204, 21, ${0.5 + 0.4 * nabiz})`;
    g.lineWidth = 3;
    g.setLineDash([8, 6]);
    g.beginPath();
    g.ellipse(b.golgeX, zemin + 3, BULUT_W / 2 + 6, 12, 0, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
  }
  g.restore();
}

export function bulutCiz(g: CanvasRenderingContext2D, b: Bulut, time: number, oyuncuX: number) {
  if (b.durum === "gitti") return;
  const cx = b.x + BULUT_W / 2, cy = b.y + BULUT_H / 2;
  // Dinlenme köşesinde (yerde) ezik oturur ve nefes alır.
  const yerde = b.durum === "yorgun" || b.durum === "uyku" || b.durum === "hapsu"
    || b.durum === "vuruluyor" || b.durum === "vuruldu";
  const mutlu = b.durum === "mutlu";
  const { ic, dis } = renk(b, time);
  g.save();
  // titreme (kilit) — küçük, hızlı
  const tx = b.titreme > 0 ? Math.sin(time * 55) * 2.2 : 0;
  g.translate(cx + tx, cy);
  // yerdeyken ezik (tabandan), vurulunca zıplar
  if (yerde) {
    const nefes = Math.sin(time * 2.2) * 0.03;
    g.translate(0, BULUT_H / 2);
    g.scale(1.08 + nefes, 0.88 - nefes);
    g.translate(0, -BULUT_H / 2);
  }
  if (b.vurT > 0) {
    const k = b.vurT / 0.6;
    g.scale(1 + 0.12 * k, 1 - 0.1 * k);
  }
  // ÇARPMA: dalarken boyuna UZAR (hız), yere değince TABANDAN yayvanlaşır
  // (pamuk gibi — taş değil). Hacim korunur: sx·sy ≈ 1.
  const daliyor = b.durum === "saldiri" && b.saldiri === "carpma" && b.evre === 2;
  if (daliyor) g.scale(0.9, 1.12);
  if (b.ezik > 0) {
    const e = b.ezik;
    g.translate(0, BULUT_H / 2);
    g.scale(1 + 0.24 * e, 1 / (1 + 0.24 * e));
    g.translate(0, -BULUT_H / 2);
  }
  if (mutlu) g.globalAlpha = Math.max(0, Math.min(1, (SURE.mutlu - b.durumT) / 1.2));

  // gövde
  for (let i = 0; i < PUFLAR.length; i++) {
    const [px, py, pr0] = PUFLAR[i];
    const yanakBuyu = b.yanak > 0 && (i === 0 || i === 3) ? 1 + 0.18 * b.yanak : 1;
    const pr = pr0 * yanakBuyu;
    const wob = Math.sin(time * 1.7 + i * 1.3) * 2.5;
    const gr = g.createRadialGradient(px - pr * 0.3, py + wob - pr * 0.35, 3, px, py + wob, pr);
    gr.addColorStop(0, ic);
    gr.addColorStop(1, dis);
    g.fillStyle = gr;
    g.beginPath();
    g.arc(px, py + wob, pr, 0, Math.PI * 2);
    g.fill();
  }
  // vurulma parlaması
  if (b.vurT > 0) {
    g.globalAlpha = Math.min(1, b.vurT / 0.6) * 0.75;
    g.fillStyle = "#fffbeb";
    for (const [px, py, pr] of PUFLAR) { g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = mutlu ? g.globalAlpha : 1;
  }
  // fırtına kıvılcımları (faz 2-3, saldırıdayken)
  if (b.durum === "saldiri" && fazIcin(b.can) >= 2 && Math.sin(time * 7.3) > 0.55) {
    g.strokeStyle = "#fde047";
    g.lineWidth = 2.5;
    g.lineCap = "round";
    const yan = Math.sin(time * 3.1) > 0 ? 1 : -1;
    g.beginPath();
    g.moveTo(yan * 58, -20); g.lineTo(yan * 70, -6); g.lineTo(yan * 62, -4); g.lineTo(yan * 74, 12);
    g.stroke();
  }

  yuzCiz(g, b, time, oyuncuX - cx);
  g.restore();

  // dalış: bulutun ÜSTÜNDE hız çizgileri (nereden geldiğini göz okusun)
  if (daliyor) {
    g.save();
    g.strokeStyle = "rgba(255, 255, 255, 0.8)";
    g.lineWidth = 3;
    g.lineCap = "round";
    for (const dx of [-40, -12, 16, 42]) {
      g.beginPath();
      g.moveTo(cx + dx, b.y - 6);
      g.lineTo(cx + dx, b.y - 34 - (dx % 3) * 4);
      g.stroke();
    }
    g.restore();
  }

  // uyku: Zz — yorgun: dönen yıldızlar
  if (b.durum === "uyku") zzCiz(g, cx + 30, b.y + 4, time);
  if (b.durum === "yorgun") yildizlarCiz(g, cx, b.y + 10, time);
  if (b.durum === "hapsu") hapsuCiz(g, cx, cy, b.hapsuT / SURE.hapsu);
}

function yuzCiz(g: CanvasRenderingContext2D, b: Bulut, time: number, bakis: number) {
  const d = b.durum;
  const gozY = -4;
  const gozDx = 20;
  g.lineCap = "round";
  g.lineJoin = "round";
  const kontur = "#1e1b4b";

  const kapaliGoz = (sx: number, ters = false) => {
    g.strokeStyle = kontur;
    g.lineWidth = 3.2;
    g.beginPath();
    if (ters) g.arc(sx, gozY + 4, 7, Math.PI * 1.15, Math.PI * 1.85);   // ^ gülen
    else g.arc(sx, gozY - 3, 7, Math.PI * 0.15, Math.PI * 0.85);        // ‿ uyuyan
    g.stroke();
  };
  const acikGoz = (sx: number, r = 8, bebek = 3.6) => {
    g.fillStyle = "#ffffff";
    g.beginPath(); g.ellipse(sx, gozY, r, r * 1.1, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = kontur; g.lineWidth = 2; g.stroke();
    const bx = Math.max(-1, Math.min(1, bakis / 160)) * (r - bebek - 1);
    g.fillStyle = kontur;
    g.beginPath(); g.arc(sx + bx, gozY + 1, bebek, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath(); g.arc(sx + bx - 1.2, gozY - 0.6, 1.2, 0, Math.PI * 2); g.fill();
  };
  const kas = (egim: number) => {
    g.strokeStyle = kontur;
    g.lineWidth = 3.4;
    g.beginPath();
    g.moveTo(-gozDx - 9, gozY - 14 - egim); g.lineTo(-gozDx + 7, gozY - 12 + egim);
    g.moveTo(gozDx + 9, gozY - 14 - egim); g.lineTo(gozDx - 7, gozY - 12 + egim);
    g.stroke();
  };
  const yanakAl = (a: number) => {
    g.fillStyle = `rgba(251, 113, 133, ${a})`;
    g.beginPath(); g.ellipse(-gozDx - 10, gozY + 14, 8, 4.5, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(gozDx + 10, gozY + 14, 8, 4.5, 0, 0, Math.PI * 2); g.fill();
  };

  switch (d) {
    case "uyku":
      kapaliGoz(-gozDx); kapaliGoz(gozDx);
      g.strokeStyle = kontur; g.lineWidth = 2.5;
      g.beginPath(); g.arc(0, gozY + 16, 4, 0, Math.PI * 2); g.stroke();
      break;
    case "giris":
      if (b.durumT < 0.8) {
        kapaliGoz(-gozDx); kapaliGoz(gozDx);
        g.strokeStyle = kontur; g.lineWidth = 2.5;
        g.beginPath(); g.ellipse(0, gozY + 17, 6, 8, 0, 0, Math.PI * 2); g.stroke();   // esneme
      } else {
        acikGoz(-gozDx); acikGoz(gozDx); kas(2);
        g.strokeStyle = kontur; g.lineWidth = 3;
        g.beginPath(); g.arc(0, gozY + 26, 9, Math.PI * 1.2, Math.PI * 1.8); g.stroke();
      }
      break;
    case "saldiri":
    case "toparlan": {
      const f = fazIcin(b.can);
      if (b.durum === "saldiri" && b.saldiri === "carpma" && (b.evre === 2 || b.ezik > 0.3)) {
        // "güüm!": gözler sıkı sıkı yumuk, ağız yuvarlak — komik, korkutucu değil
        g.strokeStyle = kontur; g.lineWidth = 3.2;
        g.beginPath();
        g.moveTo(-gozDx - 7, gozY - 6); g.lineTo(-gozDx + 5, gozY); g.lineTo(-gozDx - 7, gozY + 6);
        g.moveTo(gozDx + 7, gozY - 6); g.lineTo(gozDx - 5, gozY); g.lineTo(gozDx + 7, gozY + 6);
        g.stroke();
        g.fillStyle = kontur;
        g.beginPath(); g.ellipse(0, gozY + 20, 6, 7, 0, 0, Math.PI * 2); g.fill();
        break;
      }
      acikGoz(-gozDx); acikGoz(gozDx);
      kas(f === 3 ? 4 : f === 2 ? 3 : 2);
      if (b.yanak > 0.2) {
        // şişik yanak: ağız küçük "o"
        yanakAl(0.35 + 0.4 * b.yanak);
        g.fillStyle = kontur;
        g.beginPath(); g.arc(0, gozY + 19, 4 + 2 * b.yanak, 0, Math.PI * 2); g.fill();
      } else {
        g.strokeStyle = kontur; g.lineWidth = 3;
        g.beginPath(); g.arc(0, gozY + 27, 10, Math.PI * 1.2, Math.PI * 1.8); g.stroke();   // somurtma
      }
      break;
    }
    case "yorgun": {
      // sarmal (dönen) gözler
      for (const sx of [-gozDx, gozDx]) {
        g.strokeStyle = kontur; g.lineWidth = 2.2;
        g.beginPath();
        const don = time * 5;
        for (let a = 0; a < Math.PI * 4; a += 0.3) {
          const r = 1 + a * 0.62;
          const x = sx + Math.cos(a + don) * r, y = gozY + Math.sin(a + don) * r;
          if (a === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.stroke();
      }
      // esneyen ağız
      g.fillStyle = "#4c1d95";
      g.beginPath(); g.ellipse(0, gozY + 20, 7, 9 + Math.sin(time * 2) * 2, 0, 0, Math.PI * 2); g.fill();
      yanakAl(0.3);
      break;
    }
    case "vuruluyor":
      acikGoz(-gozDx, 9.5, 3); acikGoz(gozDx, 9.5, 3);
      g.fillStyle = kontur;
      g.beginPath(); g.ellipse(0, gozY + 20, 5, 6, 0, 0, Math.PI * 2); g.fill();
      break;
    case "vuruldu": {
      // >_< gıdıklandı
      g.strokeStyle = kontur; g.lineWidth = 3.2;
      g.beginPath();
      g.moveTo(-gozDx - 7, gozY - 6); g.lineTo(-gozDx + 5, gozY); g.lineTo(-gozDx - 7, gozY + 6);
      g.moveTo(gozDx + 7, gozY - 6); g.lineTo(gozDx - 5, gozY); g.lineTo(gozDx + 7, gozY + 6);
      g.stroke();
      g.beginPath();
      for (let i = 0; i <= 6; i++) {
        const x = -12 + i * 4, y = gozY + 18 + (i % 2 ? 3 : -1);
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
      yanakAl(0.55);
      break;
    }
    case "hapsu":
      kapaliGoz(-gozDx); kapaliGoz(gozDx);
      g.fillStyle = kontur;
      g.beginPath(); g.ellipse(0, gozY + 19, 8, 5, 0, 0, Math.PI * 2); g.fill();
      break;
    case "mutlu":
    case "gitti":
      kapaliGoz(-gozDx, true); kapaliGoz(gozDx, true);
      g.fillStyle = "#be185d";
      g.beginPath(); g.arc(0, gozY + 14, 13, 0.05 * Math.PI, 0.95 * Math.PI); g.closePath(); g.fill();
      g.fillStyle = "#fb7185";
      g.beginPath(); g.arc(0, gozY + 22, 6, 0, Math.PI); g.fill();
      yanakAl(0.6);
      break;
  }
}

function zzCiz(g: CanvasRenderingContext2D, x: number, y: number, time: number) {
  g.save();
  g.fillStyle = "#e0e7ff";
  g.font = "bold 16px system-ui, sans-serif";
  g.textAlign = "center";
  for (let i = 0; i < 3; i++) {
    const p = (time * 0.5 + i / 3) % 1;
    g.globalAlpha = Math.sin(p * Math.PI);
    g.fillText("z", x + p * 22 + i * 4, y - p * 34);
  }
  g.restore();
}

function yildizlarCiz(g: CanvasRenderingContext2D, x: number, y: number, time: number) {
  g.save();
  for (let i = 0; i < 3; i++) {
    const a = time * 3 + (i * Math.PI * 2) / 3;
    const sx = x + Math.cos(a) * 34, sy = y + Math.sin(a) * 8;
    g.fillStyle = "#fde047";
    g.strokeStyle = "#b45309";
    g.lineWidth = 1;
    g.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? 3 : 7;
      const aa = -Math.PI / 2 + (k * Math.PI) / 5;
      const px = sx + Math.cos(aa) * r, py = sy + Math.sin(aa) * r;
      if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
    g.stroke();
  }
  g.restore();
}

function hapsuCiz(g: CanvasRenderingContext2D, x: number, y: number, k: number) {
  // k: 1 → 0; hapşırığın küçük buluşları sağa savrulur
  g.save();
  g.globalAlpha = Math.max(0, Math.min(1, k * 1.6));
  g.fillStyle = "rgba(226, 232, 240, 0.9)";
  for (let i = 0; i < 4; i++) {
    const d = (1 - k) * 60 + i * 12;
    g.beginPath(); g.arc(x - 30 - d, y + 16 - i * 4, 7 - i, 0, Math.PI * 2); g.fill();
  }
  // ⚠️ Beyaz kontur şart: gökyüzünün üstünde koyu yazı SOLARKEN okunmuyordu.
  g.font = "900 16px system-ui, sans-serif";
  g.textAlign = "center";
  g.lineJoin = "round";
  g.lineWidth = 4;
  g.strokeStyle = "#ffffff";
  const ty = y - BULUT_H / 2 - 10 - (1 - k) * 12;
  const hapsu = maceraMetni("hapsu");
  g.strokeText(hapsu, x, ty);
  g.fillStyle = "#4338ca";
  g.fillText(hapsu, x, ty);
  g.restore();
}

/** Kabarcıktan buluta uçan ışık topu. */
export function isikTopuCiz(g: CanvasRenderingContext2D, b: Bulut, time: number) {
  const it = b.isikTopu;
  if (!it) return;
  const p = Math.min(1, it.t / TOP_UCUS_SN);
  const e = p * p * (3 - 2 * p);
  const hx = b.x + BULUT_W / 2, hy = b.y + BULUT_H / 2;
  g.save();
  for (let i = 4; i >= 0; i--) {
    const q = Math.max(0, e - i * 0.07);
    const x = it.sx + (hx - it.sx) * q, y = it.sy + (hy - it.sy) * q - Math.sin(q * Math.PI) * 40;
    g.globalAlpha = i === 0 ? 1 : 0.35 - i * 0.05;
    const r = (i === 0 ? 13 : 10 - i) * (1 + Math.sin(time * 20) * 0.08);
    const gr = g.createRadialGradient(x, y, 1, x, y, r);
    gr.addColorStop(0, "#fffbeb");
    gr.addColorStop(0.6, "#fcd34d");
    gr.addColorStop(1, "rgba(245, 158, 11, 0)");
    g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, r * 1.6, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

export function tehlikeCiz(g: CanvasRenderingContext2D, h: Tehlike, time: number, zemin: number) {
  g.save();
  switch (h.tur) {
    case "simsek": {
      const cx = h.x + h.w / 2;
      if (h.t < h.uyari) {
        // UYARI: sütun hafif sarı + yerde yanıp sönen işaret; sona yaklaştıkça hızlanır
        const kalan = 1 - h.t / h.uyari;
        const hiz = 8 + (1 - kalan) * 18;
        const yanip = 0.5 + 0.5 * Math.sin(h.t * hiz);
        g.fillStyle = `rgba(253, 224, 71, ${0.08 + 0.12 * yanip})`;
        g.fillRect(h.x, 0, h.w, zemin);
        g.strokeStyle = `rgba(234, 179, 8, ${0.45 + 0.4 * yanip})`;
        g.lineWidth = 2;
        g.setLineDash([10, 8]);
        g.beginPath(); g.moveTo(h.x + 2, 0); g.lineTo(h.x + 2, zemin);
        g.moveTo(h.x + h.w - 2, 0); g.lineTo(h.x + h.w - 2, zemin); g.stroke();
        g.setLineDash([]);
        g.fillStyle = `rgba(250, 204, 21, ${0.55 + 0.45 * yanip})`;
        g.beginPath(); g.ellipse(cx, zemin + 2, h.w / 2 + 4, 7, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#78350f";
        g.font = "bold 16px system-ui, sans-serif";
        g.textAlign = "center";
        g.fillText("!", cx, zemin - 8);
      } else {
        // ÇAKMA: parlak zikzak + ışık sütunu
        const a = 1 - (h.t - h.uyari) / Math.max(0.01, h.omur - h.uyari);
        g.globalAlpha = Math.max(0, a);
        g.fillStyle = "rgba(254, 249, 195, 0.45)";
        g.fillRect(h.x - 4, 0, h.w + 8, zemin);
        const zig = (lw: number, c: string) => {
          g.strokeStyle = c;
          g.lineWidth = lw;
          g.beginPath();
          const n = 7;
          for (let i = 0; i <= n; i++) {
            const y = (zemin / n) * i;
            const x = cx + (i === 0 || i === n ? 0 : ((h.id * 7 + i * 13) % 17 - 8) * 1.4);
            if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
          }
          g.stroke();
        };
        zig(9, "#facc15");
        zig(3.5, "#ffffff");
        g.fillStyle = "#fef08a";
        g.beginPath(); g.ellipse(cx, zemin, h.w / 2 + 10, 9, 0, 0, Math.PI * 2); g.fill();
      }
      break;
    }
    case "top": {
      const x = h.x + h.w / 2, y = h.y + h.h / 2, r = h.w / 2;
      g.translate(x, y);
      g.rotate((h.x / r) * Math.sign(h.vx || 1) * 0.9);
      g.fillStyle = "#4c1d95";
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.beginPath(); g.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.55, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = "#6d28d9";
      g.beginPath(); g.arc(0, 0, r * 0.75, 0, Math.PI * 2); g.fill();
      g.rotate(-(h.x / r) * Math.sign(h.vx || 1) * 0.9);
      // gözler dönmez — yuvarlanan top yine de bakar
      g.fillStyle = "#ffffff";
      g.beginPath(); g.arc(-4, -2, 3, 0, Math.PI * 2); g.arc(4, -2, 3, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#1e1b4b";
      g.beginPath(); g.arc(-4 + Math.sign(h.vx) * 1.2, -1.5, 1.4, 0, Math.PI * 2); g.arc(4 + Math.sign(h.vx) * 1.2, -1.5, 1.4, 0, Math.PI * 2); g.fill();
      break;
    }
    case "dalga": {
      const x = h.x + h.w / 2, y = zemin;
      if (h.t < h.uyari) {
        // yerinde kabaran toz — "birazdan yuvarlanacak"
        const k = h.t / h.uyari;
        g.fillStyle = `rgba(168, 162, 158, ${0.5 + 0.3 * k})`;
        for (let i = 0; i < 3; i++) {
          g.beginPath(); g.arc(x - 8 + i * 8, y - 4 - k * 6, 4 + k * 5, 0, Math.PI * 2); g.fill();
        }
      } else {
        g.fillStyle = "rgba(168, 162, 158, 0.85)";
        g.strokeStyle = "rgba(87, 83, 78, 0.8)";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(h.x, y);
        g.quadraticCurveTo(x, y - h.h * 1.4, h.x + h.w, y);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = "rgba(214, 211, 209, 0.7)";
        g.beginPath(); g.arc(x - Math.sign(h.vx) * 12, y - 6, 5, 0, Math.PI * 2); g.fill();
      }
      break;
    }
  }
  g.restore();
  void time;
}

/** Final: bulutun açtığı gökkuşağı (şatoya doğru). */
export function gokkusagiCiz(g: CanvasRenderingContext2D, cx: number, zemin: number, r: number, alpha: number) {
  if (alpha <= 0) return;
  const bantlar = ["#ef4444", "#f97316", "#facc15", "#22c55e", "#3b82f6", "#8b5cf6"];
  g.save();
  g.globalAlpha = Math.min(1, alpha) * 0.8;
  g.lineWidth = 9;
  bantlar.forEach((c, i) => {
    g.strokeStyle = c;
    g.beginPath();
    g.arc(cx, zemin, r - i * 9, Math.PI, 0);
    g.stroke();
  });
  g.restore();
}

/**
 * Cevap kabarcığı: sabun köpüğü gibi saydam, içinde kart. Durum:
 * good → yeşil halo, bad → kırmızı halo (ve sallanma çizen tarafta).
 * `hazir` false iken (ağızdan çıkıyor / soru soruluyor) kabarcık İNCE KESİK
 * çizgili ve soluktur: "henüz değil" — kart yine de görünür, çocuk soruyu
 * dinlerken şıklara bakabilsin. Hazır olunca dolgun, parlak kontur.
 */
export function kabarcikCiz(
  g: CanvasRenderingContext2D, x: number, y: number, boy: number, kart: CanvasImageSource,
  time: number, durum?: "good" | "bad" | "fade", ipucu = false, hazir = true,
) {
  const cx = x + boy / 2, cy = y + boy / 2, r = boy / 2 + 6;
  g.save();
  if (!hazir) g.globalAlpha *= 0.72;
  if (ipucu) {
    const n = 1 + Math.sin(time * 5) * 0.06;
    g.strokeStyle = "rgba(250, 204, 21, 0.95)";
    g.lineWidth = 5;
    g.beginPath(); g.arc(cx, cy, (r + 6) * n, 0, Math.PI * 2); g.stroke();
  }
  const gr = g.createRadialGradient(cx - r * 0.35, cy - r * 0.4, 2, cx, cy, r);
  gr.addColorStop(0, "rgba(255, 255, 255, 0.85)");
  gr.addColorStop(0.55, durum === "good" ? "rgba(187, 247, 208, 0.75)" : durum === "bad" ? "rgba(254, 202, 202, 0.75)" : "rgba(224, 231, 255, 0.55)");
  gr.addColorStop(1, durum === "good" ? "rgba(34, 197, 94, 0.7)" : durum === "bad" ? "rgba(239, 68, 68, 0.7)" : "rgba(165, 180, 252, 0.7)");
  g.fillStyle = gr;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "rgba(255, 255, 255, 0.95)";
  g.lineWidth = hazir ? 3 : 1.6;
  if (!hazir) g.setLineDash([5, 5]);
  g.stroke();
  g.setLineDash([]);
  const ic = boy * 0.8;
  g.drawImage(kart, cx - ic / 2, cy - ic / 2, ic, ic);
  // parıltı
  g.fillStyle = "rgba(255, 255, 255, 0.85)";
  g.beginPath(); g.ellipse(cx - r * 0.45, cy - r * 0.5, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2); g.fill();
  g.restore();
}
