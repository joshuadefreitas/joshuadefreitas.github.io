#!/usr/bin/env node
/* Static site build: src/pages (recursive) + src/partials/*.html -> built pages at the repo root.
   No dependencies. `node scripts/build.mjs` writes; `--check` verifies the committed output is current.
   The contact address is not stored in the repository: set SITE_EMAIL, or put {"email": "..."} in src/site.local.json
   (git-ignored). Without either, the Email link is built as a visible placeholder and the build says so. */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const site = JSON.parse(readFileSync(join(root, 'src/site.json'), 'utf8'));
const localFile = join(root, 'src/site.local.json');
const email = process.env.SITE_EMAIL || (existsSync(localFile) ? JSON.parse(readFileSync(localFile, 'utf8')).email : '') || '';
const tools = JSON.parse(readFileSync(join(root, 'src/tools.json'), 'utf8'));
const iconFile = (id) => { const g = join(root, 'assets/icons/generic', id + '.svg'); return existsSync(g) ? g : join(root, 'assets/icons', id + '.svg'); };
const symbol = (id) => { const svg = readFileSync(iconFile(id), 'utf8'); const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>[\s\S]*$/, '').replace(/<title>[\s\S]*?<\/title>/, ''); return `<symbol id="i-${id}" viewBox="0 0 24 24">${inner}</symbol>`; };
const eh = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function renderTools() {
  const used = [...new Set(tools.categories.flatMap((c) => c.tools.map((t) => t.icon).filter(Boolean)))].sort();
  let out = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${used.map(symbol).join('')}</svg>\n`;
  tools.categories.forEach((c, i) => {
    out += `<section class="s tcat" id="${c.id}"><div class="wrap grid"><div class="rail"><h2>${eh(c.title)}</h2></div><div>\n<p class="lede">${eh(c.lede)}</p>\n`;
    const order = ['daily', 'regular', 'tried'];
    const list = [...c.tools].sort((x, y) => order.indexOf(x.tier) - order.indexOf(y.tier));
    out += `<ul class="tl">`;
    for (const t of list) {
      const mark = t.icon ? `<svg class="ti" aria-hidden="true" focusable="false"><use href="#i-${t.icon}"/></svg>` : `<span class="ti ti-none" aria-hidden="true">${eh(t.name[0])}</span>`;
      out += `<li class="tool"><span class="tname">${mark}<b>${eh(t.name)}</b></span><span class="tnote">${eh(t.note)}</span></li>`;
    }
    out += `</ul>\n`;
    out += `</div></div></section>\n`;
  });
  return out;
}
const partial = (n) => readFileSync(join(root, 'src/partials', n + '.html'), 'utf8');

/* The design studies. Each is one entry in src/works.json plus its images in assets/art
   (NAME.webp and NAME-s.webp); the build makes its page and places it in the grids. */
const works = JSON.parse(readFileSync(join(root, 'src/works.json'), 'utf8'));
const attr = (x) => eh(x).replace(/"/g, '&quot;');
const srcset = (i) => `/assets/art-red/${i.file}-s.webp 900w, /assets/art-red/${i.file}.webp ${i.w}w`;
const img = (i, { sizes = '100vw', eager = false } = {}) => `<img src="/assets/art-red/${i.file}-s.webp" srcset="${srcset(i)}" sizes="${sizes}" width="${i.w}" height="${i.h}" alt="${attr(i.alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>`;
const picture = (i, o) => (!i.tall ? img(i, o) : `<picture><source media="(max-width:880px)" srcset="/assets/art-red/${i.tall}-s.webp 900w, /assets/art-red/${i.tall}.webp 1600w" sizes="100vw">${img(i, o)}</picture>`);
const lead = (w) => w.poster || w.images[0];
const HOME = [['dependencies', 'w12'], ['order-of-addition', 'w6'], ['defector', 'w6']];
function worksGrid(which) {
  const list = which === 'home' ? HOME.map(([slug, span]) => ({ ...works.find((w) => w.slug === slug), span })) : works;
  const h = which === 'home' ? 'h3' : 'h2';
  const sizes = { w12: '100vw', w8: '(max-width:880px) 100vw, 67vw', w6: '(max-width:880px) 100vw, 50vw', w4: '(max-width:880px) 100vw, 33vw' };
  return '<ul class="works">' + list.map((w) => `<li class="${w.span}"><a href="/design/${w.slug}/"><div class="pic">${img(lead(w), { sizes: sizes[w.span], eager: which === 'all' && w === list[0] })}</div><div class="meta"><${h}>${eh(w.title)}</${h}><span>${eh(w.kind)}</span><p>${eh(w.line)}</p></div></a></li>`).join('') + '</ul>';
}
const LIVE = {
  order: { scripts: ['/assets/js/order.js'], html: () => `<section class="instrument" aria-label="Live computation"><canvas id="order" class="order" role="img" aria-label="Running sums of the same numbers in many orders, fanning out from zero. The line below reports how many different answers resulted."></canvas><noscript><img src="/assets/art-red/order-of-addition-s.webp" alt="Running sums of the same numbers in many orders, fanning out from zero."></noscript><div class="controls"><button class="btn" id="o-again" type="button" hidden>Shuffle again with new numbers</button></div><p class="readout" id="o-readout" role="status"></p></section>` },
  defector: { scripts: ['/assets/js/defector.js'], html: () => partial('defector').trim() },
  plate: { scripts: [], html: () => `<section class="instrument" aria-label="Live computation"><canvas id="plate" class="plate-c" data-seed="overtone" role="img" aria-label="Nodal lines of a vibrating square plate, slowly changing"></canvas><noscript><img src="/assets/art-red/vibrating-plate-s.webp" alt="Nodal lines of a vibrating square plate."></noscript><div class="controls"><button class="btn plate-toggle" type="button" aria-pressed="false">Pause</button></div></section>` },
};
function workPages() {
  return works.map((w, n) => {
    const next = works[(n + 1) % works.length];
    const figure = (i, k) => `<figure class="full">${picture(i, { eager: k === 0 && !w.live })}<figcaption class="wrap"><span class="mono">${eh(i.caption || '')}</span></figcaption></figure>`;
    const still = w.live && w.poster && w.slug === 'defector' ? figure({ ...w.poster, caption: 'The same model after 128 generations on a larger grid, rendered. Height and colour mark cells that have just switched.' }, 1) : '';
    const table = w.encodes.length ? `<section class="wrap block"><h2>What it encodes</h2><div class="scroll" role="region" aria-label="Table: what the picture encodes" tabindex="0"><table class="checked"><tr><th>In the picture</th><th>Meaning</th></tr>${w.encodes.map(([a, b]) => `<tr><td>${eh(a)}</td><td>${eh(b)}</td></tr>`).join('')}</table></div></section>` : '';
    const related = w.related ? `<p class="t"><a class="mono ul more" href="${w.related[0]}">Related: ${eh(w.related[1])} →</a></p>` : '';
    const body = `<div class="stage"><div class="wrap"><header class="open plain"><a class="back mono" href="/design/">← Creative</a><h1>${eh(w.title)}</h1><p class="work-detail-meta">${eh(w.kind)} · ${w.year}</p><p class="dek">${eh(w.line)}</p></header></div>
${w.live ? LIVE[w.live].html() : ''}${(w.images || []).map(figure).join('\n')}${still}
<div class="paper band-pad"><section class="wrap block"><h2>About</h2>${w.about.map((p) => `<p class="t">${eh(p)}</p>`).join('')}${related}</section>
${table}
<section class="wrap block"><h2>Source and method</h2><p class="t">${eh(w.source)}</p><p class="s2">${eh(w.made)}</p></section></div>
<nav class="wrap contact-list" aria-label="Next piece"><a href="/design/${next.slug}/"><span class="mono">Next</span><span>${eh(next.title)}</span></a></nav></div>`;
    const description = `${w.line} By Joshua de Freitas: what it shows and how it was made.`;
    return { meta: { path: `/design/${w.slug}/`, title: `${w.title} — Joshua de Freitas`, description, nav: 'design', scripts: w.live ? LIVE[w.live].scripts : [] }, body, file: join(root, 'src/works.json') };
  });
}



const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fill = (tpl, vars) => tpl.replace(/\{\{\{(\w+)\}\}\}/g, (_, k) => vars[k] ?? '').replace(/\{\{(\w+)\}\}/g, (_, k) => esc(vars[k] ?? ''));
const walk = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : []; });

const pages = [];
for (const file of walk(join(root, 'src/pages')).sort()) {
  const raw = readFileSync(file, 'utf8');
  const m = raw.match(/^<!--meta\s*([\s\S]*?)-->\s*/);
  if (!m) throw new Error(`${relative(root, file)}: missing <!--meta {...}--> header`);
  pages.push({ meta: JSON.parse(m[1]), body: raw.slice(m[0].length).replace(/\{\{>\s*([\w-]+)\s*\}\}/g, (_, n) => partial(n).trim()), file });
}

pages.push(...workPages());

const mailto = email ? `mailto:${email}` : 'mailto:set-SITE_EMAIL@invalid';
if (!email) console.warn('warning: SITE_EMAIL is not set; the Email link is a placeholder.');
const nav = (active) => site.nav.map((n) => `<a href="${n.href}"${(n.key === active || (n.key === 'software' && active === 'systems') || (n.key === 'about' && active === 'lab')) ? ' aria-current="page"' : ''}>${n.label}</a>`).join('');
const more = site.more.map((n) => `<a class="ul" href="${n.href}">${n.label}</a>`).join('');
const elsewhere = [`<a class="ul" href="${mailto}">Email</a>`, ...site.social.map((s) => `<a class="ul" href="${s.href}" target="_blank" rel="me noopener noreferrer">${s.label} ↗</a>`)].join('');

// Arrows are the pointers of the page: wrap them (in text only) so the stylesheet can colour them.
const arrows = (h) => h.split(/(<script[\s\S]*?<\/script>|<svg[\s\S]*?<\/svg>|<[^>]+>)/).map((part, i) => (i % 2 ? part : part.replace(/[←→↓↗]/g, '<span class="ar">$&</span>'))).join('');
const outputs = new Map();
const withMail = (b) => b.replace(/\{\{\{mailto\}\}\}/g, mailto).replace(/\{\{\{tools\}\}\}/g, () => renderTools()).replace(/\{\{\{works:(\w+)\}\}\}/g, (_, n) => worksGrid(n));
for (const { meta, body, file } of pages) {
  if (!meta.path || !meta.title || !meta.description) throw new Error(`${relative(root, file)}: meta needs path, title, description`);
  const canonical = site.url + (meta.stub || meta.path);
  const jsonld = (meta.jsonld || []).map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n');
  const head = fill(partial('head'), {
    styles: (meta.styles || []).map((u) => `<link rel="stylesheet" href="${attr(u)}">`).join("\n"),
    title: meta.title, description: meta.description, canonical, ogTitle: meta.ogTitle || meta.title, ogType: meta.ogType || 'website',
    ogImage: site.url + (meta.ogImage || site.ogImage), italic: meta.italic ? '<link rel="preload" href="/assets/fonts/newsreader-italic-var.woff2" as="font" type="font/woff2" crossorigin>' : '', robots: meta.noindex ? '<meta name="robots" content="noindex">\n' : '', jsonld,
  });
  let html;
  if (meta.stub) {
    html = `<!doctype html>\n<html lang="en">\n<head>\n${head}\n<meta http-equiv="refresh" content="0; url=${meta.stub}">\n</head>\n<body>\n<p><a href="${meta.stub}">This essay has moved.</a></p>\n</body>\n</html>\n`;
  } else {
    const mast = fill(partial('masthead'), { nav: nav(meta.nav) });
    const foot = fill(partial('footer'), { elsewhere, more });
    html = `<!doctype html>\n<html lang="en">\n<head>\n${head}\n</head>\n<body${meta.path === '/' ? ' class="has-env-hero"' : ''}>\n${meta.progress ? '<div class="progress" id="progress" aria-hidden="true"></div>\n' : ''}${mast}\n<main id="main" tabindex="-1">\n${arrows(withMail(body.trim()))}\n</main>\n${arrows(foot)}\n${[...(meta.scripts || [])].map((u) => `<script src="${u}" defer></script>`).join('\n')}\n</body>\n</html>\n`;
  }
  outputs.set(meta.path.endsWith('/') ? meta.path + 'index.html' : meta.path, html);
}
const urls = pages.filter(({ meta }) => !meta.noindex && !meta.stub).map(({ meta }) => site.url + meta.path).sort();
outputs.set('/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
outputs.set('/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);


let stale = 0;
for (const [path, content] of outputs) {
  const dest = join(root, path.replace(/^\//, ''));
  if (check) { const norm = (x) => x.replace(/mailto:[^"']*/g, 'mailto:~'); if (!existsSync(dest) || norm(readFileSync(dest, 'utf8')) !== norm(content)) { console.error('out of date:', path); stale++; } } // the contact address is configured locally, so it is ignored when comparing
  else { mkdirSync(dirname(dest), { recursive: true }); writeFileSync(dest, content); }
}
if (check) { if (stale) process.exit(1); console.log(`build is current (${outputs.size} files)`); }
else console.log(`built ${outputs.size} files`);
