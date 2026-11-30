// Packs the portrait into ONE self-contained HTML file (photo, settings, code and styles
// inside), ready to send or put online. The person who opens it sees their portrait straight
// away: no photo picker, no set-up.
//
// Usage:  node tools/make-share.js <name> [my-portrait.js]
//   e.g.  node tools/make-share.js sara      → share/sara.html
// Needs Node.js, no packages. Run tools/embed-photo.js first (and set the eyes with C).
// The share/ folder is in .gitignore: these files contain someone's photo.

const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const name = (process.argv[2] || "").toLowerCase().replace(/[^a-z0-9-_]+/g, "-").replace(/^-+|-+$/g, "");
const portraitFile = path.resolve(process.argv[3] || path.join(root, "my-portrait.js"));
if (!name || !fs.existsSync(portraitFile)) {
  console.error("Usage: node tools/make-share.js <name> [my-portrait.js]");
  console.error("First run: node tools/embed-photo.js <photo.jpg>  (this creates my-portrait.js)");
  process.exit(1);
}

const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const portrait = fs.readFileSync(portraitFile, "utf8");
if (!/PORTRAIT_SRC\s*=\s*"data:/.test(portrait)) {
  console.error(`${portraitFile} has no embedded photo. Run tools/embed-photo.js first.`);
  process.exit(1);
}
if (!/eyes\s*:\s*\[\s*\{/.test(portrait)) {
  console.warn("Note: no eye positions set, so blinking and face focus are off.\n" +
               "      Open index.html, press C, click the eyes and chin, paste into my-portrait.js.");
}
// Keep "</script>" inside the code from closing the tag early.
const safe = (js) => js.replace(/<\/script/gi, "<\\/script");

let html = read("index.html")
  .replace(/<link rel="stylesheet" href="style.css" \/>/, () => `<style>\n${read("style.css")}</style>`)
  .replace(/<script src="portrait.js"><\/script>/, () => `<script>\n${safe(read("portrait.js"))}</script>`)
  .replace(/<script src="my-portrait.js"[^>]*><\/script>/, () => `<script>\n${safe(portrait)}</script>`)
  .replace(/<script src="animated-ascii.js"><\/script>/, () => `<script>\n${safe(read("animated-ascii.js"))}</script>`);
if (/src="(portrait|my-portrait|animated-ascii)\.js"|href="style\.css"/.test(html)) {
  console.error("Could not inline every file: index.html has changed. Update tools/make-share.js.");
  process.exit(1);
}

const outDir = path.join(root, "share");
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, `${name}.html`);
fs.writeFileSync(out, html);
console.log(`Wrote share/${name}.html (${Math.round(fs.statSync(out).size / 1024)} KB)`);
console.log("Send this one file, or upload it to any static host to get a link.");
