// Draws the still images that come from this site's own code: posters of the live studies, the social card
// and the icons. Serve the repository first (npm run serve), then:  node scripts/art/posters.mjs [--base URL]
import { writeFile } from "node:fs/promises";
import { launch, delay } from "../browser/lib/cdp.mjs";
import { absolute, session, destroy, navigate, evaluate, viewport, media } from "../browser/lib/site.mjs";

const base = new URL(process.argv.includes("--base") ? process.argv[process.argv.indexOf("--base") + 1] : "http://127.0.0.1:8750");
const browser = await launch("chromium");
const ctx = { base, cdp: browser.cdp };
const s = await session(ctx);
const png = (data) => Buffer.from(data.split(",")[1], "base64");
try {
  await media(ctx, s, { "prefers-reduced-motion": "reduce" });
  for (const [page, id, file] of [["/design/order-of-addition/", "order", "order-of-addition"], ["/design/vibrating-plate/", "plate", "vibrating-plate"]]) {
    await viewport(ctx, s, 1600, 1000);
    await navigate(ctx, s, absolute(ctx, page));
    await evaluate(ctx, s, `(() => { const c = document.getElementById('${id}'); c.style.cssText = 'width:1600px;height:900px;aspect-ratio:auto;max-width:none'; dispatchEvent(new Event('resize')); })()`);
    await delay(900);
    const data = await evaluate(ctx, s, `(() => { const c = document.getElementById('${id}'), o = document.createElement('canvas'); o.width = 1600; o.height = 900; const x = o.getContext('2d'); x.fillStyle = '#080909'; x.fillRect(0, 0, 1600, 900); x.drawImage(c, 0, 0, 1600, 900); return o.toDataURL('image/png'); })()`);
    await writeFile(`out/${file}.png`, png(data));
  }
  // The social card is the front page itself, held still, without the navigation. Run with a graphics chip for a
  // faithful picture of the background.
  await viewport(ctx, s, 1200, 630);
  await media(ctx, s, { "prefers-reduced-motion": "no-preference", "prefers-color-scheme": "dark" });
  await ctx.cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: "try{sessionStorage.setItem('env-travelled','19')}catch(e){}" }, s.id); // the ink stroke, lit
  await navigate(ctx, s, absolute(ctx, "/"));
  await evaluate(ctx, s, `(() => { document.documentElement.dataset.theme = 'dark'; const st = document.createElement('style'); st.textContent = '.mast nav,.mast .theme,.env-controls,.env-hero .dek,.env-hero .kicker,.skip{display:none!important}.mast{border:0!important;background:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}.mast::before,.mast::after{display:none!important}.env-hero{min-height:560px!important}.env-hero .opening-text{padding-bottom:70px!important}.env-hero .opening-text h1{font-size:76px!important;max-width:9.2em!important}.wordmark{font-size:30px!important}.mast .wrap{padding-top:22px!important}'; document.head.appendChild(st); dispatchEvent(new Event('resize')); return document.fonts.ready.then(() => 1); })()`);
  await delay(2500);
  const card = await ctx.cdp.send("Page.captureScreenshot", { format: "png" }, s.id);
  await writeFile("assets/img/social-card.png", Buffer.from(card.data, "base64"));
  for (const size of [32, 180]) {
    await viewport(ctx, s, size, size);
    await navigate(ctx, s, absolute(ctx, "/assets/mark.svg"));
    await delay(200);
    const shot = await ctx.cdp.send("Page.captureScreenshot", { format: "png" }, s.id);
    await writeFile(`assets/icon-${size}.png`, Buffer.from(shot.data, "base64"));
  }
  console.log("posters, social card and icons written");
} finally {
  await destroy(ctx, s);
  await browser.close();
}
