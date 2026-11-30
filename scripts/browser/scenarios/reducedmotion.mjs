// Verifies the living background holds still under reduced motion and when paused, and moves otherwise.
import { absolute, session, destroy, navigate, evaluate, media, inject, result } from "../lib/site.mjs";
import { delay } from "../lib/cdp.mjs";
export default async function reducedmotion(ctx) {
  const s = await session(ctx), failures = [];
  const picture = async () => (await ctx.cdp.send("Page.captureScreenshot", { format: "png" }, s.id)).data;
  const changes = async () => { const first = await picture(); await delay(1500); return first !== await picture(); };
  try {
    await inject(ctx, s, "try{localStorage.removeItem('env-paused')}catch(e){}");
    await media(ctx, s, { "prefers-reduced-motion": "reduce" });
    await navigate(ctx, s, absolute(ctx, "/")); await delay(2000);
    if (!await evaluate(ctx, s, "!!document.querySelector('.env.live')")) failures.push("background did not start");
    if (await changes()) failures.push("picture changes under reduced motion");
    if (await evaluate(ctx, s, "!!document.querySelector('.env-pause')")) failures.push("pause control offered although nothing moves");
    if (await evaluate(ctx, s, "document.getAnimations().length")) failures.push("active animations under reduced motion");
    await media(ctx, s, { "prefers-reduced-motion": "no-preference" });
    await navigate(ctx, s, absolute(ctx, "/")); await delay(9000);
    if (await evaluate(ctx, s, "!!document.querySelector('.env[data-governor]')")) return result("reducedmotion", failures.length ? "FAIL" : "WARN", failures.join(" | ") || "motion not checked: this machine draws too slowly and the background stood down");
    if (!await changes()) failures.push("background does not move");
    await evaluate(ctx, s, "document.querySelector('.env-pause')?.click()"); await delay(1000);
    if (await changes()) failures.push("picture changes while paused");
    await evaluate(ctx, s, "document.querySelector('.env-pause')?.click()");
    return result("reducedmotion", failures.length ? "FAIL" : "PASS", failures.join(" | ") || "still under reduced motion and when paused");
  } finally { await destroy(ctx, s); }
}
