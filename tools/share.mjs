// Draws portfolio/public/share.png, the picture shown when the site is shared. Use: node tools/share.mjs <built site folder>
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";

const root = process.argv[2] ?? "portfolio/dist";
const types = { html: "text/html", css: "text/css", js: "text/javascript", svg: "image/svg+xml", woff2: "font/woff2" };
const server = createServer(async (request, response) => {
  const path = request.url.endsWith("/") ? request.url + "index.html" : request.url;
  const body = await readFile(join(root, path)).catch(() => undefined);
  response.writeHead(body ? 200 : 404, { "content-type": types[path.split(".").pop()] ?? "application/octet-stream" }).end(body);
});
await new Promise(done => server.listen(0, "127.0.0.1", done));
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: "reduce" });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.addStyleTag({ content: `
  header,nav,.who,.skip,.cover~*{display:none!important}
  .cover{min-height:0;height:630px;padding:64px 64px 56px;--gutter:64px}
  h1{font-size:150px}
  .stage{grid-area:1/1/4/-1}
  .study{visibility:hidden;height:150px;overflow:hidden}
  .roles{grid-area:4/1/5/-1;font-size:34px}
  .roles::after{content:"leonardotemporal.dev";position:absolute;right:64px;color:var(--accent)}` });
await page.waitForTimeout(900);
await page.screenshot({ path: "portfolio/public/share.png" });
await browser.close();
server.close();
