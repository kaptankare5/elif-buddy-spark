// Runs before `vite dev` and `vite build` (predev/prebuild hooks); writes public/sitemap.xml.
//
// ⚠️ Adres listesi `src/lib/aramaMetni.ts` → `aramaSayfalari()`'dan gelir: önceden çizim
// (`scripts/on-cizim.ts`) de aynı listeyi kullanır. Giriş, ayarlar, ilerleme, prova, kart sayfaları gibi
// arama motorunda aranmayacak adresler oraya bilerek konmadı; buraya da elle eklenmez.

import { writeFileSync } from "fs";
import { resolve } from "path";
import { SITE, aramaSayfalari, type AramaSayfasi } from "../src/lib/aramaMetni.ts";

const today = new Date().toISOString().split("T")[0];

function oncelik(p: AramaSayfasi): { changefreq: string; priority: string; lastmod?: string } {
  switch (p.tur) {
    case "ana": return { changefreq: "weekly", priority: "1.0" };
    case "oyunlar": case "ezber": case "yazilis-hafiza": return { changefreq: "weekly", priority: "0.8" };
    case "konu": return { changefreq: "weekly", priority: "0.9", lastmod: today };
    case "sure": case "oyun": return { changefreq: "weekly", priority: "0.7", lastmod: today };
    case "gizlilik": return { changefreq: "yearly", priority: "0.3" };
  }
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const sayfalar = aramaSayfalari();
const urls = sayfalar.map((p) => {
  const o = oncelik(p);
  return [
    `  <url>`,
    `    <loc>${escapeXml(`${SITE}${p.yol}`)}</loc>`,
    o.lastmod ? `    <lastmod>${o.lastmod}</lastmod>` : null,
    `    <changefreq>${o.changefreq}</changefreq>`,
    `    <priority>${o.priority}</priority>`,
    `  </url>`,
  ].filter(Boolean).join("\n");
});

writeFileSync(
  resolve("public/sitemap.xml"),
  [`<?xml version="1.0" encoding="UTF-8"?>`, `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`, ...urls, `</urlset>`].join("\n"),
);
console.log(`sitemap.xml written (${sayfalar.length} entries)`);
