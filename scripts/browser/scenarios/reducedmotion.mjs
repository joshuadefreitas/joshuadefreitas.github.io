// The site-wide animated environment was removed; verify the replacement remains still under reduced motion.
import { absolute, session, destroy, navigate, evaluate, media, result } from "../lib/site.mjs";
import { delay } from "../lib/cdp.mjs";
export default async function reducedmotion(ctx) {
  const s = await session(ctx), failures = [];
  try {
    await media(ctx, s, { "prefers-reduced-motion": "reduce" });
    for (const page of ["/", "/software/", "/sekiya/"]) {
      await navigate(ctx, s, absolute(ctx, page));
      await delay(2000);
      if (await evaluate(ctx, s, "!!document.querySelector('.env, .env-pause')")) failures.push(`${page}: removed background or its control is present`);
      if (await evaluate(ctx, s, "document.getAnimations().length")) failures.push(`${page}: active animations under reduced motion`);
      const picture = async () => (await ctx.cdp.send("Page.captureScreenshot", { format: "png" }, s.id)).data;
      const first = await picture(); await delay(1500);
      if (first !== await picture()) failures.push(`${page}: picture changes under reduced motion`);
    }
    return result("reducedmotion", failures.length ? "FAIL" : "PASS", failures.join(" | ") || "home, software and sekiya are still under reduced motion");
  } finally { await destroy(ctx, s); }
}
