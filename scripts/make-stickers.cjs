// Erzeugt Druckvorlagen mit dem App-Logo (Ibu Padi) in aufkleber/:
//   logo.svg          – Vektor, beliebig skalierbar (für Online-Aufkleberdruck)
//   logo-2048.png     – 2048 × 2048 px, transparente Ecken
//   aufkleber-a4.pdf  – Seite 1: 24 Logo-Aufkleber 40 × 40 mm zum Ausschneiden
//                       Seite 2: 21 Etiketten 63,5 × 38,1 mm mit Feldern (passt auf Avery Zweckform L7160 / Herma 4677)
// Aufruf: NODE_PATH=$(npm root -g) node scripts/make-stickers.cjs
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const out = path.join(root, "aufkleber");
const svg = fs.readFileSync(path.join(root, "public/icons/icon.svg"), "utf8").replace(/<title>.*?<\/title>\s*/, "");
const sized = mm => svg.replace("<svg ", `<svg width="${mm}mm" height="${mm}mm" `);

const logos = Array.from({ length: 24 }, () => `<div class="logo">${sized(40)}</div>`).join("");
const label = `<div class="label">
  <div class="l-logo">${sized(22)}</div>
  <div class="l-text">
    <div class="brand">Jangan Lapar Bersama</div>
    <div class="field"><span>Gericht</span><i></i></div>
    <div class="field"><span>Eingefroren</span><i></i></div>
    <div class="field"><span>Essen bis</span><i></i></div>
  </div></div>`;
const labels = Array.from({ length: 21 }, () => label).join("");

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@page { size: A4; margin: 0 }
* { box-sizing: border-box; margin: 0; padding: 0 }
body { font-family: Inter, "DejaVu Sans", sans-serif; color: #0B0F0C }
.page { width: 210mm; height: 297mm; position: relative; page-break-after: always; overflow: hidden }
.page:last-child { page-break-after: auto }
/* Seite 1: 4 × 6 Logos à 40 mm */
.logos { position: absolute; left: 15mm; top: 13.5mm; display: grid;
  grid-template-columns: repeat(4, 40mm); grid-auto-rows: 40mm; column-gap: 6.6667mm; row-gap: 6mm }
.logo svg { display: block }
.hint { position: absolute; left: 15mm; right: 15mm; bottom: 4.5mm; font-size: 7pt; color: #777; text-align: center }
/* Seite 2: Avery Zweckform L7160 (3 × 7, 63,5 × 38,1 mm) */
.labels { position: absolute; left: 7.21mm; top: 15.15mm; display: grid;
  grid-template-columns: repeat(3, 63.5mm); grid-auto-rows: 38.1mm; column-gap: 2.54mm }
.label { display: flex; align-items: center; gap: 2.5mm; padding: 0 3mm 0 2.5mm; border: 0.2mm solid #d4d4d4; border-radius: 2mm; overflow: hidden }
.l-logo svg { display: block }
.l-text { flex: 1; min-width: 0; display: grid; gap: 1.2mm }
.brand { font-size: 6.5pt; font-weight: 700; color: #2C6A48; letter-spacing: .02em; white-space: nowrap }
.field { display: flex; align-items: flex-end; gap: 1mm; font-size: 6.5pt; color: #555 }
.field span { width: 13mm }
.field span { white-space: nowrap }
.field i { flex: 1; border-bottom: 0.25mm solid #0B0F0C; height: 5.5mm }
</style></head><body>
<section class="page"><div class="logos">${logos}</div>
  <p class="hint">Jangan Lapar Bersama · Ibu Padi · Logos 40 × 40 mm · Auf Aufkleberpapier drucken (Skalierung 100 %, „Tatsächliche Größe“) und am grünen Rand ausschneiden.</p></section>
<section class="page"><div class="labels">${labels}</div>
  <p class="hint">Etiketten 63,5 × 38,1 mm, passend für Avery Zweckform L7160 / Herma 4677 (21 pro Blatt). Mit 100 % drucken. Für Tiefkühler: tiefkühlgeeignete Etiketten nehmen.</p></section>
</body></html>`;

(async () => {
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "logo.svg"), svg);
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.setContent(html, { waitUntil: "load" });
  await p.pdf({ path: path.join(out, "aufkleber-a4.pdf"), format: "A4", printBackground: true, preferCSSPageSize: true });
  await p.setViewportSize({ width: 2048, height: 2048 });
  await p.setContent(`<body style="margin:0;background:transparent">${svg.replace("<svg ", '<svg width="2048" height="2048" ')}</body>`);
  await p.screenshot({ path: path.join(out, "logo-2048.png"), omitBackground: true });
  // Vorschau der PDF-Seiten zum Prüfen
  await b.close();
  console.log("fertig:", fs.readdirSync(out).join(", "));
})();
