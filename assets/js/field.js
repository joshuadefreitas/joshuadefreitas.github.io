/* Behind the home page opening only: two layers of a sparse network, the front one swept by shocks.
   Threshold cascade (Watts, 2002): a node fails once the failed share of its neighbours reaches its own threshold,
   all nodes updating together. The rule is computed as you watch. What is chosen is the load (how low the
   thresholds are) and, for the big events, which small cluster is shocked. Failed nodes then recover.
   Faded softly behind the words, still under reduced motion, stopped off-screen and in hidden tabs. */
(function (root) {
  // One synchronous step: returns the nodes that fail now, given which have already failed.
  function step(neighbours, thresholds, failed) {
    var next = [];
    for (var i = 0; i < neighbours.length; i++) {
      if (failed[i] || !neighbours[i].length) continue;
      var down = 0;
      for (var k = 0; k < neighbours[i].length; k++) if (failed[neighbours[i][k]]) down++;
      if (down / neighbours[i].length >= thresholds[i]) next.push(i);
    }
    return next;
  }
  // A jittered grid keeps the network even; each node links to its three nearest.
  function network(W, H, gap, rand) {
    var cols = Math.max(3, Math.round(W / gap)), rows = Math.max(3, Math.round(H / gap));
    var nodes = [], links = [], nb = [], base = [], seen = {};
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      nodes.push({ x: (x + 0.1 + rand() * 0.8) * W / cols, y: (y + 0.1 + rand() * 0.8) * H / rows });
      nb.push([]); base.push(0.14 + rand() * 0.34);
    }
    nodes.forEach(function (a, i) {
      nodes.map(function (b, j) { return [j, Math.hypot(a.x - b.x, a.y - b.y)]; }).sort(function (p, q) { return p[1] - q[1]; }).slice(1, 4).forEach(function (c) {
        var j = c[0], key = Math.min(i, j) + ':' + Math.max(i, j);
        if (seen[key]) return;
        seen[key] = 1; links.push([i, j]); nb[i].push(j); nb[j].push(i);
      });
    });
    return { nodes: nodes, links: links, nb: nb, base: base };
  }
  // Higher load, lower thresholds.
  function loaded(base, load) { return base.map(function (t) { return t * (1.3 - 0.6 * load); }); }
  // How many nodes a shock to these nodes would bring down, run to the end.
  function reach(nb, th, start) {
    var failed = nb.map(function () { return false; }), count = 0, next = start;
    while (next.length) { for (var i = 0; i < next.length; i++) failed[next[i]] = true; count += next.length; next = step(nb, th, failed); }
    return count;
  }
  // Of several small clusters (a node and its neighbours), the one that would travel furthest.
  function weakest(nb, th, rand, tries) {
    var best = null, most = 0;
    for (var k = 0; k < tries; k++) {
      var i = Math.floor(rand() * nb.length), start = [i].concat(nb[i]), n = reach(nb, th, start);
      if (n > most) { most = n; best = start; }
    }
    return { start: best, size: most };
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { step: step, network: network, loaded: loaded, reach: reach, weakest: weakest }; return; }

  var host = document.querySelector('[data-field]');
  if (!host) return;
  // The accent comes from the stylesheet, as 'r,g,b' for use with any opacity.
  function rgb(name) { var h = getComputedStyle(host).getPropertyValue(name).trim().slice(1); return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }).join(','); }
  var MARK = rgb('--accent'), BRIGHT = rgb('--accent-bright'), DEEP = rgb('--accent-deep');
  // Two canvases: the far layer is drawn once, only the near one is redrawn.
  var far = document.createElement('canvas'), canvas = document.createElement('canvas');
  far.id = 'field-far'; canvas.id = 'field';
  far.setAttribute('aria-hidden', 'true'); canvas.setAttribute('aria-hidden', 'true');
  var back = far.getContext('2d'), ctx = canvas.getContext('2d');
  if (!ctx || !back) return;
  host.prepend(far, canvas);
  // Without a graphics processor the page draws less often, at lower resolution, without the wide wave.
  var soft = (function () {
    var gl = document.createElement('canvas').getContext('webgl'), info = gl && gl.getExtension('WEBGL_debug_renderer_info');
    return !gl || /swiftshader|llvmpipe|software/i.test(String(info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)));
  })();
  var button = document.createElement('button');
  button.type = 'button'; button.className = 'field-toggle';
  host.appendChild(button);

  if (soft) canvas.dataset.soft = '1';
  var STEP = 190, HOLD = 1400, HEAL = 1100, REST = 3400, WAVE = 1700, FRAME = soft ? 120 : 92;
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var net, th = [], failed = [], hit = [], shade = [], quiet = [], waves = [], W = 0, H = 0, dense = 1, glow;
  var slow = 0, recent = 0, gave = false, asleep = false, clock = 0, nextStep = 500, settled = 0, events = 0, last = 0, raf = 0, visible = true, paused = false, dirty = true, frames = 0, cost = 0, worst = 0;
  try { paused = localStorage.getItem('field') === 'paused'; } catch (e) {}

  // 1 in the open, falling smoothly towards a floor behind the words.
  function light(x, y) {
    var d = 1e9;
    for (var i = 0; i < quiet.length; i++) { var q = quiet[i]; d = Math.min(d, Math.hypot(Math.max(q[0] - x, 0, x - q[2]), Math.max(q[1] - y, 0, y - q[3]))); }
    var t = Math.min(1, d / (110 * dense));
    return 0.09 + 0.91 * t * t * (3 - 2 * t);
  }
  function size(c, context) { var k = soft ? 0.6 : 1; c.width = Math.round(W * k); c.height = Math.round(H * k); context.setTransform(k, 0, 0, k, 0, 0); }
  function build() {
    var box = host.getBoundingClientRect();
    W = box.width; H = box.height; dense = W < 700 ? 0.55 : 1;
    size(far, back); size(canvas, ctx);
    quiet = [];
    [].forEach.call(host.querySelectorAll('.strip span, .hero h1 span, .intro, .spec'), function (el) {
      var range = document.createRange(); range.selectNodeContents(el);
      [].forEach.call(range.getClientRects(), function (r) { if (r.width) quiet.push([r.left - box.left - 6, r.top - box.top - 4, r.right - box.left + 6, r.bottom - box.top + 4]); });
    });
    // far layer: finer, denser, dim
    var deep = network(W, H, W < 700 ? 38 : 52, Math.random);
    back.lineWidth = 1; back.fillStyle = '#8b9096';
    deep.links.forEach(function (l) { var p = deep.nodes[l[0]], q = deep.nodes[l[1]]; back.strokeStyle = 'rgba(139,144,150,' + (0.2 * light((p.x + q.x) / 2, (p.y + q.y) / 2)).toFixed(3) + ')'; back.beginPath(); back.moveTo(p.x, p.y); back.lineTo(q.x, q.y); back.stroke(); });
    deep.nodes.forEach(function (n) { back.globalAlpha = 0.34 * light(n.x, n.y); back.fillRect(n.x - 1, n.y - 1, 2, 2); });
    back.globalAlpha = 1;
    net = network(W, H, W < 700 ? 58 : 86, Math.random);
    shade = net.links.map(function (l) { var p = net.nodes[l[0]], q = net.nodes[l[1]]; return Math.min(light(p.x, p.y), light(q.x, q.y), light((p.x + q.x) / 2, (p.y + q.y) / 2), light(p.x * 0.75 + q.x * 0.25, p.y * 0.75 + q.y * 0.25), light(p.x * 0.25 + q.x * 0.75, p.y * 0.25 + q.y * 0.75)); });
    net.nodes.forEach(function (n) { n.a = light(n.x, n.y); });
    glow = document.createElement('canvas'); glow.width = glow.height = 64;
    var g = glow.getContext('2d'), fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, 'rgba(' + BRIGHT + ',.95)'); fade.addColorStop(0.25, 'rgba(' + MARK + ',.5)'); fade.addColorStop(1, 'rgba(' + MARK + ',0)');
    g.fillStyle = fade; g.fillRect(0, 0, 64, 64);
    heal(); events = 0; clock = 0; nextStep = 500; waves = []; dirty = true;
  }
  function heal() { failed = net.nodes.map(function () { return false; }); hit = net.nodes.map(function () { return -1e9; }); settled = 0; }
  function fail(i) { failed[i] = true; hit[i] = clock; }
  // Two events in three run under high load and hit the weakest cluster found; the third is a single small shock.
  function shock() {
    var big = events % 3 !== 2, start;
    events++; heal();
    th = loaded(net.base, big ? 0.75 + Math.random() * 0.25 : 0.2);
    if (big) start = weakest(net.nb, th, Math.random, 14).start;
    if (!start) start = [Math.floor(Math.random() * net.nodes.length)];
    start.forEach(fail);
    var o = net.nodes[start[0]];
    waves.push({ x: o.x, y: o.y, at: clock, big: big });
    nextStep = clock + STEP;
  }
  function advance() {
    waves = waves.filter(function (w) { return clock - w.at < WAVE; });
    if (settled) {
      // recovery, in the order of failure
      var down = 0, age = clock - settled - HOLD;
      net.nodes.forEach(function (n, i) { if (failed[i] && age > HEAL * Math.max(0, 1 - (settled - hit[i]) / 4000)) { failed[i] = false; dirty = true; } if (failed[i]) down++; });
      if (!down && age > HEAL + REST) shock();
      return;
    }
    if (clock < nextStep) return;
    if (!events) { shock(); return; }
    var next = step(net.nb, th, failed);
    next.forEach(fail);
    if (next.length) nextStep = clock + STEP; else settled = clock;
  }
  function front(i) { return failed[i] ? Math.max(0, 1 - (clock - hit[i]) / 1000) : 0; }
  // Strokes and fills of one style are collected and issued once: hundreds of draw calls become a few dozen.
  var batch;
  function path(colour, alpha, width) {
    alpha = Math.round(alpha * 12) / 12;
    if (!alpha) return null;
    var key = colour + ',' + alpha + ',' + width;
    return (batch.get(key) || batch.set(key, { style: 'rgba(' + colour + ',' + alpha.toFixed(3) + ')', width: width, p: new Path2D() }).get(key)).p;
  }
  function line(p, x1, y1, x2, y2) { p.moveTo(x1, y1); p.lineTo(x2, y2); }
  function dot(p, x, y, r) { p.moveTo(x + r, y); p.arc(x, y, r, 0, 2 * Math.PI); }
  function flush() {
    batch.forEach(function (b) {
      if (b.width) { ctx.strokeStyle = b.style; ctx.lineWidth = b.width; ctx.stroke(b.p); }
      else { ctx.fillStyle = b.style; ctx.fill(b.p); }
    });
    batch = new Map();
  }
  function paint() {
    var t0 = performance.now(), p;
    ctx.clearRect(0, 0, W, H);
    batch = new Map();
    // shockwave first, so the network sits on it; drawn in arcs so that it fades behind the words too
    waves.forEach(function (w) {
      var age = clock - w.at, r = 20 + age * (W < 700 ? 0.3 : 0.6), s = Math.sqrt(Math.max(0, 1 - age / WAVE)) * (w.big ? 1 : 0.4);
      for (var k = 0; k < 40; k++) {
        var a = k * Math.PI / 20, mid = a + Math.PI / 40, x = w.x + r * Math.cos(mid), y = w.y + r * Math.sin(mid);
        if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
        var l = light(x, y) * s, sx = w.x + r * Math.cos(a), sy = w.y + r * Math.sin(a);
        if (soft !== true && (p = path(MARK, 0.3 * l, 30))) { p.moveTo(sx, sy); p.arc(w.x, w.y, r, a, a + Math.PI / 20); }
        if (p = path(BRIGHT, 0.95 * l, 3)) { p.moveTo(sx, sy); p.arc(w.x, w.y, r, a, a + Math.PI / 20); }
      }
    });
    flush();
    net.links.forEach(function (l, k) {
      var i = l[0], j = l[1], m = net.nodes[i], q = net.nodes[j], a = shade[k], f = Math.max(front(i), front(j));
      if (!failed[i] && !failed[j]) { if (p = path('195,201,209', 0.42 * a, 1.1)) line(p, m.x, m.y, q.x, q.y); return; }
      if (f > 0) {
        if (p = path(MARK, 0.32 * f * a, 11)) line(p, m.x, m.y, q.x, q.y);
        if (p = path(MARK, (0.45 + 0.55 * f) * a, Math.round(2 + 2.5 * f))) line(p, m.x, m.y, q.x, q.y);
        return;
      }
      // left behind: a heavy link with its middle gone, so broken reads without colour
      var dx = q.x - m.x, dy = q.y - m.y;
      if (p = path(DEEP, 0.9 * a, 3)) { line(p, m.x, m.y, m.x + dx * 0.38, m.y + dy * 0.38); line(p, q.x, q.y, q.x - dx * 0.38, q.y - dy * 0.38); }
    });
    flush();
    net.nodes.forEach(function (n, i) {
      var f = front(i), a = n.a, q;
      if (f > 0) { var r = 14 + 22 * f; ctx.globalAlpha = f * a; ctx.drawImage(glow, n.x - r, n.y - r, 2 * r, 2 * r); ctx.globalAlpha = 1; }
      if (!failed[i]) { if (q = path('232,234,237', 0.9 * a, 0)) dot(q, n.x, n.y, 2.9); return; }
      // failed nodes are hollow, so the state does not rest on colour
      if (q = path(f > 0 ? BRIGHT : MARK, a, 2.2)) dot(q, n.x, n.y, 3.6 + 3 * f);
    });
    flush();
    var ms = performance.now() - t0;
    frames++; recent = frames > 4 ? recent * 0.8 + ms * 0.2 : 0; cost += ms; worst = Math.max(worst, ms); dirty = false;
    canvas.dataset.ms = (cost / frames).toFixed(2); canvas.dataset.worst = worst.toFixed(2); canvas.dataset.frames = String(frames);
    var count = failed.filter(Boolean).length;
    canvas.dataset.failed = String(count); canvas.dataset.share = (count / net.nodes.length).toFixed(2);
  }
  // The still picture: the same model, most of the way through one large event.
  function frozen() {
    heal(); clock = 5000; events = 0; waves = [];
    th = loaded(net.base, 0.85);
    var start = weakest(net.nb, th, Math.random, 20).start || [0], next = start, rounds = [];
    var seen = failed.slice();
    while (next.length) { next.forEach(function (i) { seen[i] = true; }); rounds.push(next); next = step(net.nb, th, seen); }
    var upto = Math.max(1, Math.ceil(rounds.length * 0.55));
    for (var k = 0; k < upto; k++) rounds[k].forEach(function (i) { failed[i] = true; hit[i] = clock - (upto - 1 - k) * STEP * 1.5; });
    paint();
  }
  function running() { return !paused && !gave && !still.matches && visible && !document.hidden; }
  // Wakes at a fixed low rate while something moves, and sleeps until the next event when nothing does.
  function later(ms) { raf = setTimeout(function () { raf = requestAnimationFrame(frame); }, ms); }
  function halt() { clearTimeout(raf); cancelAnimationFrame(raf); raf = 0; }
  function frame(now) {
    raf = 0;
    if (!running()) return;
    var gap = now - last, idle = asleep; last = now;
    clock += idle ? gap : Math.min(gap, 200);
    // A machine that cannot keep up keeps the picture and loses the movement.
    slow = !idle && gap > 180 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 12 || recent > 12) { slow = 0; recent = 0; gave = true; sync(); return; }
    advance();
    var moving = waves.length || failed.some(function (x, i) { return x && clock - hit[i] < 1100; });
    if (moving || dirty) { paint(); dirty = !!moving; }
    var due = !moving && settled ? settled + HOLD - clock : 0;
    if (!moving && settled && due <= 0 && !failed.some(Boolean)) due = settled + HOLD + HEAL + REST - clock;
    asleep = due > FRAME;
    later(Math.max(0, (asleep ? due : FRAME) - 16));
  }
  function sync() {
    button.hidden = still.matches;
    var off = paused || gave;
    button.textContent = off ? 'Play background' : 'Pause background';
    canvas.dataset.state = gave ? 'fallback' : running() ? 'running' : 'still';
    if (running() && !raf) { last = performance.now(); asleep = false; later(0); }
    else if (!running() && raf) halt();
  }
  function reset() { build(); if (still.matches || paused || gave) frozen(); else paint(); sync(); }
  button.addEventListener('click', function () {
    if (gave) { gave = false; paused = false; } else paused = !paused;
    try { localStorage.setItem('field', paused ? 'paused' : 'playing'); } catch (e) {}
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  still.addEventListener('change', reset);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; sync(); }).observe(host);
  var wait = 0, width = 0;
  addEventListener('resize', function () { clearTimeout(wait); wait = setTimeout(function () { if (host.clientWidth !== width) { width = host.clientWidth; reset(); } }, 150); });
  width = host.clientWidth; reset();
  if (document.fonts) document.fonts.ready.then(reset);
})(typeof window !== 'undefined' ? window : this);
