// Druckfertige PDFs für Online-Druckereien: quadratisches Logo mit 2 mm Beschnitt rundum,
// Grün vollflächig bis in den Beschnitt (die Druckerei schneidet Format und runde Ecken).
// Aufruf: NODE_PATH=$(npm root -g) node scripts/make-print-files.cjs
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const src = fs.readFileSync(path.join(root, "public/icons/icon.svg"), "utf8").replace(/<title>.*?<\/title>\s*/, "");
const BLEED = 2;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  for (const mm of [80, 100]) {
    const page = mm + 2 * BLEED, u = 512 / mm * BLEED;            // Beschnitt in SVG-Einheiten
    const svg = src
      .replace(/viewBox="[^"]*"/, `viewBox="${-u} ${-u} ${512 + 2 * u} ${512 + 2 * u}"`)
      .replace(/<rect width="512" height="512" rx="112" fill="([^"]+)"\/>/, (_, c) => `<rect x="${-u}" y="${-u}" width="${512 + 2 * u}" height="${512 + 2 * u}" fill="${c}"/>`)
      .replace("<svg ", `<svg width="${page}mm" height="${page}mm" `);
    await p.setContent(`<!doctype html><html><head><style>@page{size:${page}mm ${page}mm;margin:0}html,body{margin:0}svg{display:block}</style></head><body>${svg}</body></html>`);
    const file = path.join(root, "aufkleber", `druck-${mm / 10}x${mm / 10}cm-mit-2mm-beschnitt.pdf`);
    await p.pdf({ path: file, width: `${page}mm`, height: `${page}mm`, printBackground: true, pageRanges: "1" });
    console.log(path.basename(file));
  }
  await b.close();
})();
