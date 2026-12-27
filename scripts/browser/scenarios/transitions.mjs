// Verifies navigation transitions preserve masthead identity and back-scroll restoration.
import { absolute, session, destroy, navigate, evaluate, click, inject, result } from "../lib/site.mjs";
import { delay } from "../lib/cdp.mjs";
export default async function transitions(ctx) {
  const s = await session(ctx), warnings = [];
  try {
    await inject(ctx, s, `window.__qaVT=[];for(const n of ['pagereveal','pageswap'])addEventListener(n,e=>__qaVT.push([n,!!e.viewTransition]));`);
    await navigate(ctx, s, absolute(ctx, "/software/"));
    await evaluate(ctx, s, "scrollTo(0,400)");
    // Clicking a masthead link scrolls it into view, changing the position being saved.
    // Use an in-page link and measure the actual position immediately before navigation.
    await evaluate(ctx, s, "document.querySelector('.note a[href=\"/systems/\"]').scrollIntoView({block:'center'})");
    const before = await evaluate(ctx, s, "scrollY");
    await click(ctx, s, ".note a[href='/systems/']");
    await delay(500);
    const history = await ctx.cdp.send("Page.getNavigationHistory", {}, s.id);
    await ctx.cdp.send("Page.navigateToHistoryEntry", { entryId: history.entries[history.currentIndex - 1].id }, s.id);
    await delay(1200);
    const mast = await evaluate(ctx, s, "getComputedStyle(document.querySelector('header, .masthead')).viewTransitionName");
    if (mast !== "masthead") warnings.push(`masthead view-transition-name: ${mast}`);
    const support = await evaluate(ctx, s, "({start:!!document.startViewTransition,events:window.__qaVT,scrollY,pathname:location.pathname})");
    if (!support.start) warnings.push("View Transitions unsupported by Chromium");
    if (support.pathname !== '/software/') warnings.push(`back navigation returned to ${support.pathname}`);
    if (Math.abs(support.scrollY - before) > 40) warnings.push(`back scroll restoration differs by ${Math.abs(support.scrollY - before)}px`);
    return result("transitions", warnings.length ? "WARN" : "PASS", warnings.join(" | ") || "transition support and restoration verified", support);
  } finally { await destroy(ctx, s); }
}
