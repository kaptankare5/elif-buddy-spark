// 🚪 Kelime Çiftliği — köy binalarının İÇİNİN çizimi (`_ciftlikIcMekan.ts` verisinden).
//
// Her oda aynı kabukla kurulur (zemin dokusu, üç duvar, pencereler, güneyde kapı eşiği) ama zemini,
// duvar rengi ve EŞYASI odaya göre değişir; eşyaların hepsi kutulardan yapılmış küçük modellerdir.
// Geometri ve malzemeler bu gruba aittir: oda kapanınca sahne hepsini boşaltır.
import * as THREE from "three";
import { esyaBoyu, icGiris, type IcEsya, type IcOda, type IcZemin } from "./_ciftlikIcMekan";

const ZEMIN_RENK: Record<IcZemin, [string, string, string]> = {
  tahta: ["#c9955a", "#b98448", "rgba(90,55,25,0.45)"],
  koyuTahta: ["#8f6a45", "#805c3a", "rgba(50,30,15,0.5)"],
  parke: ["#e0b77a", "#d3a868", "rgba(120,80,40,0.4)"],
  tas: ["#a6a39c", "#96938c", "rgba(60,60,60,0.45)"],
  karo: ["#f4ead8", "#d9644e", "rgba(90,60,40,0.35)"],
  // 🐔 çiftlik binaları: samanlı zemin ve sıkıştırılmış toprak (`_ciftlikBinaIci.ts`)
  saman: ["#d9b35e", "#efd27a", "rgba(150,105,35,0.55)"],
  toprak: ["#9a7350", "#c9a15a", "rgba(70,45,25,0.45)"],
};

function zeminDokusu(m: IcOda): THREE.CanvasTexture {
  const PX = 48, c = document.createElement("canvas");
  c.width = m.gen * PX; c.height = m.der * PX;
  const g = c.getContext("2d");
  const [a, b, cizgi] = ZEMIN_RENK[m.zemin];
  if (g) {
    if (m.zemin === "saman" || m.zemin === "toprak") {
      // Taban rengi + dağınık saman çöpleri (toprakta seyrek): tohumlu, her açılışta aynı.
      g.fillStyle = a; g.fillRect(0, 0, c.width, c.height);
      let t = 7;
      const r = () => (t = (t * 9301 + 49297) % 233280) / 233280;
      const n = m.gen * m.der * (m.zemin === "saman" ? 26 : 9);
      g.lineWidth = 2.5; g.lineCap = "round";
      for (let i = 0; i < n; i++) {
        const x = r() * c.width, y = r() * c.height, L = PX * (0.12 + r() * 0.22), an = r() * Math.PI;
        g.strokeStyle = r() < 0.55 ? b : cizgi;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * L, y + Math.sin(an) * L); g.stroke();
      }
    } else if (m.zemin === "karo" || m.zemin === "tas") {
      const K = m.zemin === "karo" ? PX / 2 : PX * 0.75;
      for (let z = 0; z * K < c.height; z++) for (let x = 0; x * K < c.width; x++) {
        g.fillStyle = (x + z) % 2 ? a : b;
        g.fillRect(x * K, z * K, K, K);
        g.strokeStyle = cizgi; g.lineWidth = 1.5; g.strokeRect(x * K + 0.5, z * K + 0.5, K - 1, K - 1);
      }
    } else {
      // tahta: batı–doğu uzanan kalaslar, şaşırtmalı ek yerleri
      const H = PX / 2;
      for (let z = 0; z * H < c.height; z++) {
        g.fillStyle = z % 2 ? a : b; g.fillRect(0, z * H, c.width, H);
        g.strokeStyle = cizgi; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(0, z * H + 0.5); g.lineTo(c.width, z * H + 0.5); g.stroke();
        for (let x = (z % 3) * PX * 0.9 + PX; x < c.width; x += PX * 2.7) { g.beginPath(); g.moveTo(x, z * H); g.lineTo(x, z * H + H); g.stroke(); }
      }
    }
    // kapı paspası
    const gx = icGiris(m);
    g.fillStyle = "#7a5230"; g.fillRect((gx - 0.1) * PX, c.height - PX * 0.7, PX * 1.2, PX * 0.55);
    g.strokeStyle = "#e8c98a"; g.lineWidth = 3; g.strokeRect((gx - 0.02) * PX, c.height - PX * 0.63, PX * 1.04, PX * 0.41);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/** Çizim eki: alınmamış eşyaların yerdeki boş yerleri ([x0, z0, x1, z1], oda yereli). */
export interface IcCizimEk { bosYerler?: ReadonlyArray<readonly [number, number, number, number]> }
/**
 * Odayı `G` grubuna çizer (yerel: x 0…gen, z 0…der, y yukarı). Döner: titreşen ateşler (fener alevi de), yuva rafındaki
 * yuvaların yumurta yeri, fenerlerin lamba yeri (oda yereli).
 */
export function icMekanCiz(G: THREE.Group, m: IcOda, ek: IcCizimEk = {}): { atesler: THREE.Mesh[]; yuvalar: THREE.Vector3[]; isiklar: THREE.Vector3[] } {
  const matlar = new Map<string, THREE.MeshLambertMaterial>();
  const duz = (renk: string) => { let x = matlar.get(renk); if (!x) { x = new THREE.MeshLambertMaterial({ color: renk }); matlar.set(renk, x); } return x; };
  const kutu = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, renk: string) => {
    const k = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), duz(renk));
    k.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    G.add(k);
    return k;
  };
  const atesler: THREE.Mesh[] = [];
  const yuvalar: THREE.Vector3[] = [], isiklar: THREE.Vector3[] = [];
  const ates = (x: number, y: number, z: number, boy: number) => {
    for (const [r, s, dy] of [["#ff7a1a", 1, 0], ["#ffd23f", 0.6, 0.06]] as const) {
      const a = new THREE.Mesh(new THREE.BoxGeometry(boy * s, boy * 1.2 * s, boy * 0.6 * s), new THREE.MeshBasicMaterial({ color: r }));
      a.position.set(x, y + boy * 0.6 * s + dy, z);
      G.add(a); atesler.push(a);
    }
  };
  const { gen, der } = m, YUK = 3.0;
  const AHSAP = "#8a5a36", KOYU = "#4a2f22", ACIK = "#c99862", DEMIR = "#5f6a72", TAS = "#8f8c86", KREM = "#f4ecd8";

  // ---- zemin, duvarlar, pencereler, kapı eşiği ----
  const zemin = new THREE.Mesh(new THREE.PlaneGeometry(gen, der), new THREE.MeshBasicMaterial({ map: zeminDokusu(m) }));
  zemin.rotation.x = -Math.PI / 2; zemin.position.set(gen / 2, 0.002, der / 2);
  G.add(zemin);
  kutu(-0.4, 0, -0.4, gen + 0.4, YUK, 0, m.duvar);
  kutu(-0.4, 0, -0.02, gen + 0.4, 0.3, 0.06, m.supurgelik);
  for (const [x0, x1] of [[-0.4, 0], [gen, gen + 0.4]] as const) {
    kutu(x0, 0, 0, x1, YUK, der, m.duvar);
    kutu(x0 - 0.04, 0, 0, x1 + 0.04, 0.3, der, m.supurgelik);
  }
  // güney duvarı alçak kalır (kamera oradan bakar); kapı boşluğunun iki yanında söve
  const gx = icGiris(m);
  kutu(-0.4, 0, der, gx - 0.1, 0.5, der + 0.3, m.duvar);
  kutu(gx + 1.1, 0, der, gen + 0.4, 0.5, der + 0.3, m.duvar);
  kutu(gx - 0.22, 0, der - 0.05, gx - 0.06, 1.1, der + 0.35, KOYU);
  kutu(gx + 1.06, 0, der - 0.05, gx + 1.22, 1.1, der + 0.35, KOYU);
  // kuzey duvarında iki pencere (gündüz ışığı) + perde
  for (const px of [gen * 0.22, gen * 0.78]) {
    kutu(px - 0.62, 1.35, -0.03, px + 0.62, 2.45, 0.05, KOYU);
    kutu(px - 0.52, 1.45, -0.02, px + 0.52, 2.35, 0.07, "#bfe6ff");
    kutu(px - 0.03, 1.45, -0.02, px + 0.03, 2.35, 0.09, KOYU);
    kutu(px - 0.52, 1.87, -0.02, px + 0.52, 1.93, 0.09, KOYU);
    kutu(px - 0.74, 2.45, 0, px + 0.74, 2.56, 0.14, m.supurgelik);
  }
  // tavan kirişleri (duvarların üstünde, odayı "kutu" olmaktan çıkarır)
  kutu(-0.4, YUK - 0.18, -0.4, gen + 0.4, YUK, -0.1, KOYU);

  // ---- eşyalar ----
  const esya = (s: IcEsya) => {
    const [w, h] = esyaBoyu(s), x = s.x, z = s.z, r = s.renk ?? AHSAP, cx = x + w / 2, cz = z + h / 2;
    switch (s.tur) {
      case "yatak":
        kutu(x, 0, z, x + w, 0.34, z + h, AHSAP); kutu(x + 0.05, 0.34, z + 0.05, x + w - 0.05, 0.5, z + h - 0.05, "#fbf7ee");
        kutu(x + 0.05, 0.5, z + 0.7, x + w - 0.05, 0.58, z + h - 0.05, r); kutu(x + 0.2, 0.5, z + 0.14, x + w - 0.2, 0.64, z + 0.56, "#ffffff");
        kutu(x, 0, z - 0.08, x + w, 0.95, z + 0.06, KOYU); break;
      case "masa":
        kutu(x, 0.62, z, x + w, 0.72, z + h, ACIK);
        for (const [ax, az] of [[x + 0.08, z + 0.08], [x + w - 0.2, z + 0.08], [x + 0.08, z + h - 0.2], [x + w - 0.2, z + h - 0.2]]) kutu(ax, 0, az, ax + 0.12, 0.62, az + 0.12, AHSAP);
        kutu(cx - 0.18, 0.72, cz - 0.14, cx + 0.18, 0.76, cz + 0.14, "#fbf7ee"); kutu(cx + 0.3, 0.72, cz - 0.08, cx + 0.44, 0.88, cz + 0.06, "#4aa3df"); break;
      case "sandalye":
        kutu(x + 0.05, 0.36, z + 0.05, x + w - 0.05, 0.44, z + h - 0.05, ACIK);
        for (const [ax, az] of [[x + 0.07, z + 0.07], [x + w - 0.15, z + 0.07], [x + 0.07, z + h - 0.15], [x + w - 0.15, z + h - 0.15]]) kutu(ax, 0, az, ax + 0.08, 0.36, az + 0.08, AHSAP);
        kutu(x + 0.05, 0.44, z + 0.05, x + w - 0.05, 0.95, z + 0.13, AHSAP); break;
      case "sedir":
        kutu(x, 0, z, x + w, 0.36, z + h, AHSAP); kutu(x, 0.36, z, x + w, 0.5, z + h, r); kutu(x, 0.5, z, x + w, 0.92, z + 0.2, r);
        for (let i = 0; i < 3; i++) kutu(x + 0.15 + i * 0.75, 0.5, z + 0.22, x + 0.65 + i * 0.75, 0.82, z + 0.4, i % 2 ? "#fbe7b0" : "#fbf7ee"); break;
      case "hali":
        kutu(x, 0.004, z, x + w, 0.03, z + h, r); kutu(x + 0.18, 0.03, z + 0.18, x + w - 0.18, 0.04, z + h - 0.18, "#fbe7b0"); kutu(x + 0.32, 0.04, z + 0.32, x + w - 0.32, 0.05, z + h - 0.32, r);
        kutu(cx - 0.3, 0.05, cz - 0.3, cx + 0.3, 0.06, cz + 0.3, "#fbe7b0"); break;
      case "post":
        kutu(x + 0.2, 0.004, z, x + w - 0.2, 0.07, z + h, r); kutu(x, 0.004, z + 0.25, x + w, 0.07, z + h - 0.25, r); kutu(cx - 0.3, 0.004, z - 0.25, cx + 0.3, 0.09, z + 0.1, r); break;
      case "somine":
        kutu(x, 0, z, x + w, 1.5, z + h, TAS); kutu(x - 0.12, 1.5, z, x + w + 0.12, 1.66, z + h + 0.14, KOYU); kutu(x + 0.3, 1.66, z, x + w - 0.3, 3.0, z + h - 0.1, TAS);
        kutu(x + 0.28, 0.02, z + h - 0.05, x + w - 0.28, 0.95, z + h + 0.02, "#241a16");
        kutu(x + 0.4, 0.02, z + h - 0.02, x + w - 0.4, 0.16, z + h + 0.18, AHSAP); ates(cx, 0.14, z + h + 0.06, 0.42);
        kutu(x - 0.1, 0, z + h, x + w + 0.1, 0.06, z + h + 0.45, "#6f6c66"); break;
      case "soba":
        kutu(x + 0.05, 0.1, z + 0.05, x + w - 0.05, 0.85, z + h - 0.05, "#3a3836"); kutu(x, 0.85, z, x + w, 0.93, z + h, "#2a2826");
        for (const [ax, az] of [[x + 0.06, z + 0.06], [x + w - 0.16, z + 0.06], [x + 0.06, z + h - 0.16], [x + w - 0.16, z + h - 0.16]]) kutu(ax, 0, az, ax + 0.1, 0.1, az + 0.1, "#2a2826");
        kutu(cx - 0.09, 0.93, z + 0.1, cx + 0.09, 3.0, z + 0.28, "#3a3836"); kutu(cx - 0.16, 0.3, z + h - 0.06, cx + 0.16, 0.56, z + h - 0.03, "#ff8a2a");
        ates(cx, 0.3, z + h - 0.03, 0.16); kutu(cx - 0.16, 0.93, cz - 0.1, cx + 0.16, 1.1, cz + 0.2, "#c9d2d8"); break;
      case "raf": case "peynir": {
        kutu(x, 0, z, x + w, 1.8, z + 0.1, KOYU); kutu(x, 0, z, x + 0.08, 1.8, z + h, AHSAP); kutu(x + w - 0.08, 0, z, x + w, 1.8, z + h, AHSAP);
        for (const y of [0.45, 0.95, 1.45]) {
          kutu(x, y, z, x + w, y + 0.07, z + h, AHSAP);
          for (let i = 0; i < 4; i++) {
            const ix = x + 0.2 + i * (w - 0.4) / 3.6;
            if (s.tur === "peynir") kutu(ix, y + 0.07, z + 0.1, ix + 0.3, y + 0.25, z + h - 0.08, i % 2 ? "#f5d33b" : "#ffe9a3");
            else kutu(ix, y + 0.07, z + 0.14, ix + 0.2, y + 0.3 + (i % 2) * 0.08, z + h - 0.12, (i + Math.round(y * 2)) % 3 === 0 ? "#fbf7ee" : r);
          }
        }
        break;
      }
      case "kitaplik": {
        kutu(x, 0, z, x + w, 2.1, z + h, AHSAP);
        const RENK = ["#c2362f", "#2f6fb5", "#3f9a4a", "#f2b84b", "#8e5bb5", "#e07b39"];
        for (let k = 0; k < 4; k++) {
          const y = 0.12 + k * 0.5;
          kutu(x + 0.07, y, z + 0.08, x + w - 0.07, y + 0.4, z + h + 0.01, KOYU);
          for (let i = 0; i < 8; i++) kutu(x + 0.11 + i * (w - 0.24) / 8, y, z + 0.14, x + 0.11 + (i + 0.82) * (w - 0.24) / 8, y + 0.26 + ((i * 7 + k * 3) % 4) * 0.03, z + h + 0.03, RENK[(i + k * 2) % RENK.length]);
        }
        break;
      }
      case "dolap": kutu(x, 0, z, x + w, 1.9, z + h, AHSAP); kutu(cx - 0.02, 0.1, z + h, cx + 0.02, 1.8, z + h + 0.02, KOYU); kutu(cx - 0.14, 0.9, z + h, cx - 0.08, 1.0, z + h + 0.05, "#e3b655"); kutu(cx + 0.08, 0.9, z + h, cx + 0.14, 1.0, z + h + 0.05, "#e3b655"); break;
      case "sandik": kutu(x, 0, z, x + w, 0.46, z + h, AHSAP); kutu(x - 0.03, 0.46, z - 0.03, x + w + 0.03, 0.62, z + h + 0.03, KOYU); kutu(cx - 0.08, 0.34, z + h, cx + 0.08, 0.52, z + h + 0.04, "#e3b655");
        kutu(x + 0.12, 0, z + h, x + 0.2, 0.46, z + h + 0.02, DEMIR); kutu(x + w - 0.2, 0, z + h, x + w - 0.12, 0.46, z + h + 0.02, DEMIR); break;
      case "tezgah":
        kutu(x, 0, z, x + w, 0.84, z + h, r); kutu(x - 0.06, 0.84, z - 0.06, x + w + 0.06, 0.94, z + h + 0.06, ACIK);
        for (let i = 0; i < Math.floor(w); i++) kutu(x + 0.12 + i, 0.1, z + h, x + 0.88 + i, 0.74, z + h + 0.03, KOYU);
        // terazi + kasa defteri: buranın bir dükkân olduğunu söyler
        kutu(x + 0.3, 0.94, cz - 0.1, x + 0.36, 1.3, cz - 0.04, DEMIR); kutu(x + 0.08, 1.26, cz - 0.09, x + 0.58, 1.3, cz - 0.05, DEMIR);
        kutu(x + 0.04, 1.08, cz - 0.16, x + 0.24, 1.12, cz + 0.02, "#e3b655"); kutu(x + 0.42, 1.08, cz - 0.16, x + 0.62, 1.12, cz + 0.02, "#e3b655");
        kutu(x + w - 0.7, 0.94, cz - 0.16, x + w - 0.3, 1.0, cz + 0.16, "#fbf7ee"); break;
      case "kasa":
        kutu(x, 0, z, x + w, 0.42, z + h, ACIK); kutu(x, 0.14, z - 0.01, x + w, 0.2, z + h + 0.01, AHSAP); kutu(x, 0.3, z - 0.01, x + w, 0.36, z + h + 0.01, AHSAP);
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) kutu(x + 0.08 + i * 0.22, 0.42, z + 0.08 + j * 0.22, x + 0.28 + i * 0.22, 0.56 + ((i + j) % 2) * 0.06, z + 0.28 + j * 0.22, r); break;
      case "cuval": kutu(x + 0.05, 0, z + 0.05, x + w - 0.05, 0.62, z + h - 0.05, "#c9a878"); kutu(x + 0.12, 0.62, z + 0.12, x + w - 0.12, 0.72, z + h - 0.12, r); kutu(cx - 0.08, 0.3, z + h - 0.06, cx + 0.08, 0.46, z + h - 0.03, "#8a5a2c"); break;
      case "fici": case "balikFici":
        kutu(x + 0.06, 0, z + 0.06, x + w - 0.06, 0.86, z + h - 0.06, AHSAP); kutu(x + 0.02, 0.16, z + 0.02, x + w - 0.02, 0.24, z + h - 0.02, DEMIR); kutu(x + 0.02, 0.62, z + 0.02, x + w - 0.02, 0.7, z + h - 0.02, DEMIR);
        kutu(x + 0.12, 0.86, z + 0.12, x + w - 0.12, 0.9, z + h - 0.12, s.tur === "balikFici" ? "#3d8fc9" : (s.renk ?? KOYU));
        if (s.tur === "balikFici") { kutu(cx - 0.2, 0.9, cz - 0.05, cx + 0.14, 1.0, cz + 0.07, "#9fb6c4"); kutu(cx + 0.14, 0.88, cz - 0.09, cx + 0.26, 1.02, cz + 0.11, "#9fb6c4"); }
        break;
      case "ors": kutu(x + 0.15, 0, z + 0.05, x + w - 0.15, 0.5, z + h - 0.05, KOYU); kutu(x + 0.1, 0.5, z + 0.1, x + w - 0.1, 0.62, z + h - 0.1, DEMIR); kutu(x, 0.62, z + 0.08, x + w + 0.2, 0.82, z + h - 0.08, "#3d454b");
        kutu(cx - 0.06, 0.82, cz - 0.05, cx + 0.3, 0.88, cz + 0.05, "#ff8a2a"); break;
      case "kor":
        kutu(x, 0, z, x + w, 0.8, z + h, "#6f6c66"); kutu(x + 0.15, 0.8, z + 0.15, x + w - 0.15, 0.9, z + h - 0.15, "#2a2019"); kutu(x + 0.25, 0.9, z + 0.25, x + w - 0.25, 0.96, z + h - 0.25, "#ff5a1a");
        ates(cx, 0.9, cz, 0.5); kutu(x, 1.9, z - 0.1, x + w, 2.2, z + h, "#4a4744"); kutu(x + 0.3, 2.2, z - 0.1, x + w - 0.3, 3.0, z + h - 0.3, "#4a4744");
        kutu(x + w, 0.3, z + 0.2, x + w + 0.5, 0.9, z + 0.8, AHSAP); kutu(x + w + 0.5, 0.5, z + 0.4, x + w + 0.62, 0.62, z + 0.6, KOYU); break;
      case "aletlik":
        kutu(x, 1.0, z, x + w, 2.0, z + 0.06, AHSAP);
        for (let i = 0; i < 4; i++) { const ax = x + 0.2 + i * (w - 0.4) / 3; kutu(ax - 0.03, 1.1, z + 0.06, ax + 0.03, 1.8, z + 0.1, ACIK); kutu(ax - 0.12, 1.66 - (i % 2) * 0.08, z + 0.06, ax + 0.12, 1.84 - (i % 2) * 0.08, z + 0.13, i % 2 ? "#b8c0c8" : DEMIR); }
        break;
      case "firin":
        kutu(x, 0, z, x + w, 1.5, z + h, "#b9876a"); kutu(x + 0.1, 1.5, z, x + w - 0.1, 1.8, z + h - 0.1, "#a57458"); kutu(x + 0.4, 1.8, z, x + w - 0.4, 3.0, z + 0.5, "#a57458");
        kutu(x + 0.35, 0.5, z + h - 0.04, x + w - 0.35, 1.15, z + h + 0.02, "#241a16"); ates(cx, 0.5, z + h - 0.01, 0.3);
        kutu(x + 0.2, 0.36, z + h, x + w - 0.2, 0.46, z + h + 0.3, "#8f8c86"); kutu(cx - 0.22, 0.46, z + h + 0.04, cx + 0.22, 0.6, z + h + 0.26, "#d9a55a"); break;
      case "ocak":
        kutu(x, 0, z, x + w, 0.84, z + h, "#8f8c86"); kutu(x, 0.84, z, x + w, 0.9, z + h, "#3a3836"); kutu(x + 0.2, 0.1, z + h - 0.02, x + w - 0.2, 0.5, z + h + 0.02, "#241a16"); ates(cx, 0.12, z + h + 0.01, 0.2);
        kutu(cx - 0.34, 0.9, cz - 0.3, cx + 0.34, 1.32, cz + 0.3, "#4a4f58"); kutu(cx - 0.3, 1.32, cz - 0.26, cx + 0.3, 1.36, cz + 0.26, "#e8a04a");
        kutu(cx - 0.44, 1.2, cz - 0.05, cx - 0.34, 1.26, cz + 0.05, "#2a2826"); kutu(cx + 0.34, 1.2, cz - 0.05, cx + 0.44, 1.26, cz + 0.05, "#2a2826"); break;
      case "odun":
        for (let k = 0; k < 3; k++) for (let i = 0; i < 4 - k; i++) { kutu(x + 0.05 + k * 0.17 + i * 0.33, k * 0.26, z, x + 0.33 + k * 0.17 + i * 0.33, k * 0.26 + 0.26, z + h, i % 2 ? "#8a5a36" : "#9c6a40"); kutu(x + 0.09 + k * 0.17 + i * 0.33, k * 0.26 + 0.04, z + h, x + 0.29 + k * 0.17 + i * 0.33, k * 0.26 + 0.22, z + h + 0.02, "#e2c08a"); }
        break;
      case "isTezgahi":
        kutu(x, 0.74, z, x + w, 0.88, z + h, ACIK); for (const ax of [x + 0.08, x + w - 0.24]) { kutu(ax, 0, z + 0.08, ax + 0.16, 0.74, z + 0.24, AHSAP); kutu(ax, 0, z + h - 0.24, ax + 0.16, 0.74, z + h - 0.08, AHSAP); }
        kutu(x + 0.1, 0.2, z + 0.1, x + w - 0.1, 0.26, z + h - 0.1, AHSAP); kutu(x + 0.2, 0.88, cz - 0.12, x + w - 0.5, 0.96, cz + 0.12, "#e2c08a");
        kutu(x + w - 0.4, 0.88, z + 0.1, x + w - 0.1, 1.08, z + 0.34, DEMIR); kutu(x + 0.3, 0.96, cz - 0.02, x + 0.9, 1.0, cz + 0.2, "#b8c0c8"); kutu(x + 0.2, 0.96, cz + 0.02, x + 0.34, 1.06, cz + 0.16, KOYU); break;
      case "tahta": for (let k = 0; k < 4; k++) kutu(x + (k % 2) * 0.08, k * 0.12, z + (k % 2) * 0.05, x + w - (k % 2 ? 0 : 0.1), k * 0.12 + 0.11, z + h - (k % 2 ? 0.05 : 0), k % 2 ? "#e2c08a" : "#d6ae72"); break;
      case "ag": {
        const ip = "#e8e0c8";
        for (let i = 0; i <= 6; i++) kutu(x + i * w / 6 - 0.012, 1.0, z, x + i * w / 6 + 0.012, 2.2, z + 0.03, ip);
        for (let j = 0; j <= 4; j++) kutu(x, 1.0 + j * 0.3 - 0.012, z, x + w, 1.0 + j * 0.3 + 0.012, z + 0.03, ip);
        for (let i = 0; i < 4; i++) kutu(x + 0.2 + i * 0.5, 2.2, z, x + 0.34 + i * 0.5, 2.34, z + 0.1, i % 2 ? "#e53935" : "#ffffff");
        break;
      }
      case "kayik":
        kutu(x, 0.25, z, x + w, 0.6, z + h, r); kutu(x + 0.12, 0.42, z + 0.12, x + w - 0.12, 0.62, z + h - 0.12, "#e2c08a"); kutu(x - 0.25, 0.4, z + 0.25, x, 0.66, z + h - 0.25, r);
        kutu(x + 0.7, 0.55, z + 0.1, x + 0.9, 0.62, z + h - 0.1, AHSAP); kutu(x + 1.4, 0.55, z + 0.1, x + 1.6, 0.62, z + h - 0.1, AHSAP); kutu(x, 0.6, z - 0.02, x + w, 0.66, z + 0.06, "#ffffff"); kutu(x, 0.6, z + h - 0.06, x + w, 0.66, z + h + 0.02, "#ffffff");
        kutu(x + 0.3, 0, z + 0.15, x + 0.5, 0.25, z + h - 0.15, AHSAP); kutu(x + w - 0.5, 0, z + 0.15, x + w - 0.3, 0.25, z + h - 0.15, AHSAP); break;
      case "oltalik":
        kutu(x, 0, z, x + w, 0.3, z + h, AHSAP);
        for (let i = 0; i < 3; i++) { kutu(x + 0.18 + i * 0.3, 0.3, z + 0.16, x + 0.22 + i * 0.3, 2.2, z + 0.2, "#c9a15a"); kutu(x + 0.14 + i * 0.3, 0.7, z + 0.2, x + 0.26 + i * 0.3, 0.82, z + 0.3, i === 1 ? "#e53935" : DEMIR); }
        break;
      case "karatahta":
        kutu(x - 0.08, 1.0, z, x + w + 0.08, 2.3, z + 0.05, AHSAP); kutu(x, 1.08, z + 0.03, x + w, 2.22, z + 0.07, "#2f5d47"); kutu(x - 0.08, 0.96, z, x + w + 0.08, 1.02, z + 0.16, AHSAP);
        kutu(x + 0.2, 1.9, z + 0.07, x + 0.9, 1.96, z + 0.08, "#ffffff"); kutu(x + 0.2, 1.7, z + 0.07, x + 1.3, 1.76, z + 0.08, "#ffffff"); kutu(x + 0.2, 1.5, z + 0.07, x + 0.7, 1.56, z + 0.08, "#ffe36b");
        kutu(x + w - 0.6, 1.4, z + 0.07, x + w - 0.2, 1.8, z + 0.08, "#ffb3c7"); kutu(x + 0.3, 1.02, z + 0.04, x + 0.5, 1.07, z + 0.12, "#ffffff"); break;
      case "sira":
        kutu(x, 0.5, z, x + w, 0.58, z + 0.45, ACIK); kutu(x + 0.05, 0, z + 0.05, x + 0.13, 0.5, z + 0.4, AHSAP); kutu(x + w - 0.13, 0, z + 0.05, x + w - 0.05, 0.5, z + 0.4, AHSAP);
        kutu(x + 0.1, 0.3, z + 0.5, x + w - 0.1, 0.36, z + h, AHSAP); kutu(x + 0.14, 0, z + 0.54, x + 0.22, 0.3, z + h - 0.04, KOYU); kutu(x + w - 0.22, 0, z + 0.54, x + w - 0.14, 0.3, z + h - 0.04, KOYU);
        kutu(x + 0.3, 0.58, z + 0.1, x + 0.66, 0.61, z + 0.36, "#fbf7ee"); break;
      case "kure":
        kutu(cx - 0.18, 0, cz - 0.18, cx + 0.18, 0.06, cz + 0.18, KOYU); kutu(cx - 0.03, 0.06, cz - 0.03, cx + 0.03, 0.75, cz + 0.03, AHSAP);
        { const k = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), duz("#3d8fc9")); k.position.set(cx, 0.98, cz); G.add(k); }
        kutu(cx - 0.12, 0.98, cz + 0.2, cx + 0.1, 1.12, cz + 0.27, "#4f9d5a"); kutu(cx - 0.27, 0.86, cz - 0.08, cx - 0.2, 1.0, cz + 0.1, "#4f9d5a"); break;
      case "dokuma":
        kutu(x, 0, z, x + 0.12, 1.7, z + 0.12, AHSAP); kutu(x + w - 0.12, 0, z, x + w, 1.7, z + 0.12, AHSAP); kutu(x, 0, z + h - 0.12, x + 0.12, 0.9, z + h, AHSAP); kutu(x + w - 0.12, 0, z + h - 0.12, x + w, 0.9, z + h, AHSAP);
        kutu(x, 1.6, z, x + w, 1.7, z + 0.12, KOYU); kutu(x, 0.8, z + h - 0.12, x + w, 0.9, z + h, KOYU);
        for (let i = 0; i < 9; i++) kutu(x + 0.16 + i * (w - 0.34) / 8, 0.85, z + 0.06, x + 0.18 + i * (w - 0.34) / 8, 1.62, z + h - 0.06, "#fbf7ee");
        kutu(x + 0.14, 0.86, z + h - 0.5, x + w - 0.14, 0.9, z + h - 0.1, "#e0559a"); kutu(x + 0.14, 0.9, z + h - 0.36, x + w - 0.14, 0.92, z + h - 0.26, "#f5d33b"); break;
      case "yun":
        kutu(x + 0.04, 0, z + 0.04, x + w - 0.04, 0.34, z + h - 0.04, "#c48a4a");
        for (const [ax, az, rr] of [[0.2, 0.2, r], [0.48, 0.24, "#fbf7ee"], [0.3, 0.48, r]] as const) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), duz(rr)); k.position.set(x + ax, 0.42, z + az); G.add(k); }
        break;
      case "saksi":
        kutu(x + 0.08, 0, z + 0.08, x + w - 0.08, 0.3, z + h - 0.08, "#b5653a"); kutu(x + 0.04, 0.3, z + 0.04, x + w - 0.04, 0.36, z + h - 0.04, "#9c5530");
        kutu(cx - 0.03, 0.36, cz - 0.03, cx + 0.03, 0.72, cz + 0.03, "#4c8a3a"); kutu(cx - 0.18, 0.5, cz - 0.04, cx + 0.18, 0.56, cz + 0.04, "#6fc15a"); kutu(cx - 0.13, 0.72, cz - 0.13, cx + 0.13, 0.9, cz + 0.13, r); kutu(cx - 0.05, 0.9, cz - 0.05, cx + 0.05, 0.94, cz + 0.05, "#fff59d"); break;
      case "gugum":
        kutu(x + 0.08, 0, z + 0.08, x + w - 0.08, 0.6, z + h - 0.08, "#c9d2d8"); kutu(x + 0.16, 0.6, z + 0.16, x + w - 0.16, 0.78, z + h - 0.16, "#aab4bb"); kutu(x + 0.12, 0.78, z + 0.12, x + w - 0.12, 0.84, z + h - 0.12, "#8a949b"); kutu(x + 0.04, 0.44, cz - 0.04, x + 0.08, 0.6, cz + 0.04, "#8a949b"); break;
      case "tablo": kutu(x - 0.06, 1.5, z, x + w + 0.06, 2.3, z + 0.05, "#e3b655"); kutu(x, 1.56, z + 0.03, x + w, 2.24, z + 0.07, "#bfe6ff"); kutu(x, 1.56, z + 0.04, x + w, 1.84, z + 0.08, r); kutu(x + w - 0.3, 2.0, z + 0.04, x + w - 0.12, 2.16, z + 0.08, "#ffe36b"); break;
      // ---- 🐔 çiftlik binaları: sabit eşya ----
      case "yuvaRafi": {
        // Ayaklı raf + üstünde üç ağzı açık yuva kutusu (içi saman), arkada pano. ⚠️ Yuvaların üstü AÇIK: kamera güneyden
        // yukarıdan bakar, saçak yuvadaki yumurtayı örtüyordu (ekran görüntüsü).
        for (const ax of [x + 0.05, x + w - 0.15]) kutu(ax, 0, z + 0.05, ax + 0.1, 0.8, z + h - 0.05, KOYU);
        kutu(x, 0.8, z, x + w, 0.9, z + h, AHSAP);
        const nw = (w - 0.2) / 3;
        for (let i = 0; i < 3; i++) {
          const nx = x + 0.1 + i * nw;
          kutu(nx + 0.03, 0.9, z + 0.05, nx + nw - 0.03, 1.25, z + 0.14, ACIK);
          kutu(nx + 0.03, 0.9, z + 0.05, nx + 0.09, 1.25, z + h - 0.04, ACIK); kutu(nx + nw - 0.09, 0.9, z + 0.05, nx + nw - 0.03, 1.25, z + h - 0.04, ACIK);
          kutu(nx + 0.09, 0.9, z + 0.14, nx + nw - 0.09, 1.0, z + h - 0.04, "#e8c35a");
          kutu(nx + 0.03, 0.9, z + h - 0.1, nx + nw - 0.03, 0.96, z + h - 0.04, AHSAP);
          yuvalar.push(new THREE.Vector3(nx + nw / 2, 1.06, z + h * 0.55));
        }
        kutu(x, 0.9, z, x + w, 1.5, z + 0.06, KOYU); kutu(x - 0.05, 1.5, z, x + w + 0.05, 1.56, z + 0.22, KOYU); break;
      }
      case "tunek":
        // Merdiven gibi üç tünek çubuğu (arkadan öne alçalır) + altta tepsi.
        kutu(x, 0, z, x + w, 0.04, z + h, "#b9a37a");
        for (const [k, y] of [[0, 1.25], [1, 0.85], [2, 0.45]] as const) {
          const zz = z + 0.15 + k * 0.32;
          kutu(x, y, zz - 0.05, x + w, y + 0.08, zz + 0.05, ACIK);
          for (const ax of [x + 0.04, x + w - 0.12]) kutu(ax, 0, zz - 0.04, ax + 0.08, y, zz + 0.04, AHSAP);
        }
        break;
      case "yemKabi":
        kutu(x + 0.04, 0, z + 0.04, x + w - 0.04, 0.12, z + h - 0.04, "#9aa3a8"); kutu(x + 0.08, 0.1, z + 0.08, x + w - 0.08, 0.14, z + h - 0.08, "#e8c35a");
        kutu(x + 0.17, 0.12, z + 0.17, x + w - 0.17, 0.6, z + h - 0.17, "#c9d2d8"); kutu(x + 0.13, 0.6, z + 0.13, x + w - 0.13, 0.66, z + h - 0.13, "#8a949b"); break;
      case "saman": case "samanYigini": {
        const buyuk = s.tur === "samanYigini", kat = buyuk ? 4 : 3, yk = buyuk ? 0.34 : 0.26;
        for (let k = 0; k < kat; k++) { const p = k * (buyuk ? 0.14 : 0.12); kutu(x + p, k * yk, z + p, x + w - p, (k + 1) * yk, z + h - p, k % 2 ? "#f0d276" : "#e2b84f"); }
        for (let i = 0; i < 5; i++) kutu(x + 0.1 + i * (w - 0.3) / 4, kat * yk - 0.05, cz - 0.02 + (i % 2) * 0.1, x + 0.14 + i * (w - 0.3) / 4, kat * yk + 0.12, cz + 0.02 + (i % 2) * 0.1, "#f7e08f");
        if (buyuk) { kutu(x + w - 0.1, 0, z + h - 0.12, x + w - 0.04, 1.7, z + h - 0.06, AHSAP); for (let i = 0; i < 3; i++) kutu(x + w - 0.2 + i * 0.08, 1.7, z + h - 0.11, x + w - 0.17 + i * 0.08, 1.95, z + h - 0.07, DEMIR); }
        break;
      }
      case "bolme":
        // İnek bölmesinin ara tahtası: iki ucunda dikme, iki yatay kalas.
        kutu(x, 0, z + h - 0.14, x + w, 1.15, z + h, KOYU); kutu(x, 0, z, x + w, 1.15, z + 0.1, KOYU);
        kutu(x + 0.02, 0.3, z, x + w - 0.02, 0.48, z + h, AHSAP); kutu(x + 0.02, 0.78, z, x + w - 0.02, 0.96, z + h, AHSAP); break;
      case "yemlik":
        kutu(x, 0, z, x + w, 0.55, z + h, AHSAP); kutu(x + 0.06, 0.5, z + 0.06, x + w - 0.06, 0.62, z + h - 0.06, "#e8c35a");
        kutu(x, 0.55, z + h - 0.06, x + w, 0.62, z + h, KOYU); break;
      case "samanBalya":
        kutu(x, 0, z, x + w, 0.45, z + h, "#e2b84f"); kutu(x + 0.1, 0.45, z + 0.06, x + w - 0.25, 0.9, z + h - 0.06, "#ecc75e");
        for (const bx of [x + 0.3, x + w - 0.4]) kutu(bx, 0, z - 0.01, bx + 0.06, 0.45, z + h + 0.01, "#9c6a40");
        kutu(x + 0.4, 0.45, z + 0.05, x + 0.46, 0.9, z + h - 0.05, "#9c6a40"); break;
      case "suTeknesi":
        kutu(x, 0, z, x + w, 0.5, z + h, TAS); kutu(x + 0.08, 0.4, z + 0.08, x + w - 0.08, 0.47, z + h - 0.08, "#4aa3df");
        kutu(x - 0.03, 0.48, z - 0.03, x + w + 0.03, 0.54, z + h + 0.03, "#7d7a74"); break;
      case "atBolmesi":
        // Duvarda saman ızgarası + altında yemlik.
        kutu(x, 0, z, x + w, 0.7, z + h, AHSAP); kutu(x + 0.06, 0.65, z + 0.06, x + w - 0.06, 0.78, z + h - 0.06, "#e8c35a");
        for (let i = 0; i < 7; i++) kutu(x + 0.1 + i * (w - 0.24) / 6, 0.78, z, x + 0.15 + i * (w - 0.24) / 6, 1.3, z + 0.1, KOYU);
        kutu(x, 1.3, z, x + w, 1.36, z + 0.12, KOYU); kutu(x + 0.1, 0.78, z + 0.02, x + w - 0.1, 1.1, z + 0.08, "#f0d276"); break;
      // ---- 🪙 çiftlik binaları: altınla alınanlar ----
      case "fener":
        // Direkli fener: kolunun ucunda camlı lamba, içinde titreyen alev (gece odayı ısıtır).
        kutu(x + 0.1, 0, z + 0.1, x + w - 0.1, 0.06, z + h - 0.1, KOYU); kutu(cx - 0.04, 0, cz - 0.04, cx + 0.04, 1.55, cz + 0.04, KOYU);
        kutu(cx - 0.04, 1.5, cz - 0.04, cx + 0.3, 1.56, cz + 0.04, KOYU); kutu(cx + 0.21, 1.4, cz - 0.02, cx + 0.25, 1.5, cz + 0.02, DEMIR);
        kutu(cx + 0.1, 1.06, cz - 0.12, cx + 0.36, 1.1, cz + 0.12, DEMIR); kutu(cx + 0.1, 1.36, cz - 0.12, cx + 0.36, 1.4, cz + 0.12, DEMIR);
        for (const [ax, az] of [[cx + 0.1, cz - 0.12], [cx + 0.32, cz - 0.12], [cx + 0.1, cz + 0.08], [cx + 0.32, cz + 0.08]]) kutu(ax, 1.1, az, ax + 0.04, 1.36, az + 0.04, DEMIR);
        { const cam = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.25, 0.2), new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.45, depthWrite: false })); cam.position.set(cx + 0.23, 1.23, cz); G.add(cam); }
        ates(cx + 0.23, 1.1, cz, 0.13);
        isiklar.push(new THREE.Vector3(cx + 0.23, 1.25, cz)); break;
      case "yuvaOrtusu": {
        // Yuva rafının arka panosuna serilen renkli örtü ve rafın önünden sarkan çizgili saçak (yuvaların ağzı açık kalır).
        const R = ["#e0559a", "#f5d33b", "#3d8fc9", "#3fb24a", "#f28c28"];
        for (let i = 0; i < 5; i++) {
          kutu(x - 0.05 + i * (w + 0.1) / 5, 1.56, z, x - 0.05 + (i + 1) * (w + 0.1) / 5, 1.62, z + 0.26, R[i]);
          kutu(x + i * w / 5, 1.2, z + 0.06, x + (i + 1) * w / 5, 1.5, z + 0.09, R[(i + 3) % 5]);
          kutu(x + i * w / 5, 0.58, z + h, x + (i + 1) * w / 5, 0.9, z + h + 0.04, R[(i + 2) % 5]);
        }
        break;
      }
      case "ruzgarGulu":
        // Duvarda horozlu rüzgârgülü: direk, ok ve kırmızı horoz.
        kutu(cx - 0.03, 1.4, z, cx + 0.03, 2.62, z + 0.06, DEMIR); kutu(x, 2.28, z + 0.02, x + w, 2.34, z + 0.08, DEMIR);
        kutu(x + w - 0.14, 2.22, z + 0.02, x + w, 2.4, z + 0.08, "#e3b655"); kutu(x, 2.22, z + 0.02, x + 0.1, 2.4, z + 0.08, "#e3b655");
        kutu(cx - 0.26, 2.4, z + 0.03, cx + 0.2, 2.64, z + 0.09, "#c2362f"); kutu(cx - 0.4, 2.46, z + 0.03, cx - 0.24, 2.8, z + 0.09, "#f2b84b");
        kutu(cx + 0.12, 2.6, z + 0.03, cx + 0.28, 2.78, z + 0.09, "#c2362f"); kutu(cx + 0.15, 2.78, z + 0.03, cx + 0.25, 2.85, z + 0.09, "#e53935");
        kutu(cx + 0.28, 2.66, z + 0.03, cx + 0.36, 2.7, z + 0.09, "#f2b84b"); break;
      case "inekCani":
        kutu(cx - 0.22, 2.0, z, cx + 0.22, 2.06, z + 0.12, KOYU); kutu(cx - 0.05, 1.62, z + 0.06, cx + 0.05, 2.0, z + 0.1, "#8a5a2c");
        kutu(cx - 0.18, 1.94, z + 0.06, cx + 0.18, 2.04, z + 0.14, "#e53935");
        kutu(cx - 0.16, 1.32, z + 0.04, cx + 0.16, 1.64, z + 0.2, "#e3b655"); kutu(cx - 0.2, 1.28, z + 0.03, cx + 0.2, 1.34, z + 0.23, "#c99a2e");
        kutu(cx - 0.04, 1.2, z + 0.1, cx + 0.04, 1.28, z + 0.16, KOYU); break;
      case "ahirTabelasi":
        kutu(x, 1.9, z, x + w, 2.6, z + 0.06, AHSAP); kutu(x + 0.06, 1.96, z + 0.04, x + w - 0.06, 2.54, z + 0.08, KREM);
        kutu(x - 0.04, 2.6, z, x + w + 0.04, 2.66, z + 0.1, "#c0392b");
        kutu(cx - 0.3, 2.1, z + 0.07, cx + 0.2, 2.34, z + 0.1, "#fbf7ee"); kutu(cx - 0.2, 2.16, z + 0.08, cx - 0.05, 2.28, z + 0.11, "#2b2b2b");
        kutu(cx + 0.05, 2.12, z + 0.08, cx + 0.15, 2.22, z + 0.11, "#2b2b2b"); kutu(cx + 0.18, 2.2, z + 0.07, cx + 0.38, 2.4, z + 0.1, "#fbf7ee");
        kutu(cx + 0.3, 2.28, z + 0.08, cx + 0.35, 2.33, z + 0.11, "#2b2b2b"); kutu(cx + 0.33, 2.2, z + 0.08, cx + 0.4, 2.25, z + 0.11, "#ffb3c7");
        for (const lx of [cx - 0.25, cx - 0.1, cx + 0.05, cx + 0.15]) kutu(lx, 2.0, z + 0.07, lx + 0.05, 2.1, z + 0.1, "#fbf7ee"); break;
      case "nalTablosu":
        kutu(x, 1.5, z, x + w, 2.3, z + 0.06, KOYU); kutu(x + 0.05, 1.55, z + 0.04, x + w - 0.05, 2.25, z + 0.08, AHSAP);
        for (let i = 0; i < 3; i++) {
          const hx = x + 0.14 + i * (w - 0.28) / 3;
          kutu(hx, 1.72, z + 0.06, hx + 0.05, 2.04, z + 0.11, DEMIR); kutu(hx + 0.17, 1.72, z + 0.06, hx + 0.22, 2.04, z + 0.11, DEMIR);
          kutu(hx, 1.67, z + 0.06, hx + 0.22, 1.73, z + 0.11, DEMIR); kutu(hx + 0.08, 2.08, z + 0.06, hx + 0.14, 2.14, z + 0.11, "#e3b655");
        }
        break;
      case "eyerAskisi":
        kutu(x + 0.08, 0, z + 0.08, x + w - 0.08, 0.06, z + h - 0.08, KOYU); kutu(cx - 0.05, 0, cz - 0.05, cx + 0.05, 0.9, cz + 0.05, AHSAP);
        kutu(x + 0.05, 0.9, cz - 0.08, x + w - 0.05, 0.98, cz + 0.08, AHSAP);
        kutu(x + 0.02, 0.98, z + 0.06, x + w - 0.02, 1.12, z + h - 0.06, "#8a3b1e"); kutu(x + 0.06, 1.12, cz - 0.18, x + 0.22, 1.24, cz + 0.18, "#8a3b1e");
        kutu(x + 0.02, 0.66, z + 0.04, x + w - 0.02, 1.0, z + 0.1, "#6e2f17"); kutu(x + 0.02, 0.66, z + h - 0.1, x + w - 0.02, 1.0, z + h - 0.04, "#6e2f17");
        kutu(cx - 0.08, 0.5, z + h - 0.06, cx + 0.08, 0.58, z + h, DEMIR); kutu(cx - 0.02, 0.58, z + h - 0.06, cx + 0.02, 0.68, z + h - 0.02, "#6e2f17"); break;
      case "yeleFircasi":
        kutu(x + 0.05, 0.4, z + 0.05, x + w - 0.05, 0.48, z + h - 0.05, ACIK);
        for (const [ax, az] of [[x + 0.07, z + 0.07], [x + w - 0.15, z + 0.07], [x + 0.07, z + h - 0.15], [x + w - 0.15, z + h - 0.15]]) kutu(ax, 0, az, ax + 0.08, 0.4, az + 0.08, AHSAP);
        kutu(cx - 0.18, 0.48, cz - 0.07, cx + 0.18, 0.56, cz + 0.07, "#8a5a2c"); kutu(cx - 0.16, 0.56, cz - 0.06, cx + 0.16, 0.62, cz + 0.06, "#f4ecd8");
        kutu(cx - 0.05, 0.56, cz - 0.13, cx + 0.05, 0.68, cz - 0.05, "#e0559a"); kutu(cx - 0.15, 0.58, cz - 0.12, cx + 0.15, 0.64, cz - 0.07, "#e0559a"); break;
    }
  };
  for (const s of m.esyalar) esya(s);
  // 🪙 Alınmamış eşyanın yeri: yerde soluk, kesik çizgili çerçeve (yazı yok; önünde durunca düğme fiyatı söyler).
  if (ek.bosYerler?.length) {
    const cizgi = new THREE.MeshBasicMaterial({ color: "#fffbe8", transparent: true, opacity: 0.55, depthWrite: false });
    const parca = (x0: number, z0: number, x1: number, z1: number) => {
      const k = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.012, z1 - z0), cizgi);
      k.position.set((x0 + x1) / 2, 0.012, (z0 + z1) / 2); G.add(k);
    };
    const KES = 0.18, BOS = 0.12, KAL = 0.05;
    for (const [x0, z0, x1, z1] of ek.bosYerler) {
      for (let t = x0; t < x1; t += KES + BOS) { const u = Math.min(x1, t + KES); parca(t, z0, u, z0 + KAL); parca(t, z1 - KAL, u, z1); }
      for (let t = z0 + KAL; t < z1 - KAL; t += KES + BOS) { const u = Math.min(z1 - KAL, t + KES); parca(x0, t, x0 + KAL, u); parca(x1 - KAL, t, x1, u); }
    }
  }
  // duvar rengine göre krem tavan pervazı (üst kenar okunur olsun)
  kutu(-0.4, YUK, -0.4, gen + 0.4, YUK + 0.08, -0.02, KREM);
  return { atesler, yuvalar, isiklar };
}
