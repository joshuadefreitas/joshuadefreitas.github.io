/* The home page's instruments: Madrid time, the plate's depth and the forecast fan with its count. */
(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var clock = document.getElementById('clock');
  if (clock) {
    var tick = function () {
      var o = { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hour12: false };
      if (!still.matches) o.second = '2-digit';
      clock.textContent = new Intl.DateTimeFormat('en-GB', o).format(new Date());
    };
    tick(); setInterval(tick, still.matches ? 30000 : 1000);
  }
  var plate = document.querySelector('.plate-main img'), queued = false;
  function move() {
    queued = false;
    if (still.matches) return;
    if (plate) {
      var r = plate.parentNode.getBoundingClientRect();
      var k = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight));
      plate.style.transform = 'translateY(' + (k * -28).toFixed(1) + 'px) scale(1.07)';
    }
  }
  addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(move); } }, { passive: true });
  move();

  var canvas = document.getElementById('fan');
  if (!canvas) return;
  var $ = function (id) { return document.getElementById(id); };
  var ctx = canvas.getContext('2d'), phi = $('fan-phi'), sig = $('fan-sigma'), hor = $('fan-h-in');
  var out = $('fan-out'), say = $('fan-score');
  var PAST = 72, seed = 11, shocks = [], future = null, hover = -1, outcomes = [], EDGE = 28;
  var Z = { 50: 0.6745, 80: 1.2816, 95: 1.96 }, draws = 0, hits = { 50: 0, 80: 0, 95: 0 };
  function rand() { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }
  function normal() { return Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand()); }
  for (var i = 0; i < PAST; i++) shocks.push(normal());
  // AR(1): the observed series, then the forecast mean and spread for each step ahead.
  function model() {
    var p = phi.value / 100, s = sig.value / 100, h = +hor.value, x = 0, past = [], mean = [], sd = [], v = 0;
    for (var i = 0; i < PAST; i++) { x = p * x + s * shocks[i]; past.push(x); }
    for (var k = 1; k <= h; k++) { v += Math.pow(p, 2 * (k - 1)); x *= p; mean.push(x); sd.push(s * Math.sqrt(v)); }
    return { p: p, s: s, h: h, past: past, mean: mean, sd: sd };
  }
  function css(name) { return getComputedStyle(canvas).getPropertyValue(name).trim(); }
  function draw() {
    var m = model(), w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2), H = m.h;
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h);
    var left = 34, n = PAST + H;
    var max = 3.2;
    m.past.concat(future || [], outcomes).forEach(function (v) { max = Math.max(max, Math.abs(v) + 0.2); });
    m.sd.forEach(function (v, i) { max = Math.max(max, Math.abs(m.mean[i]) + 1.96 * v + 0.2); });
    var X = function (i) { return left + (w - left - EDGE) * i / (n - 1); };
    var Y = function (v) { return h / 2 - 10 - v * (h / 2 - 26) / max; };
    var ink = css('--ink'), ink3 = css('--ink3'), band = css('--silver'), rule = css('--rule'), red = css('--accent');
    ctx.font = '11px "DM Mono", monospace'; ctx.fillStyle = ink3; ctx.strokeStyle = rule; ctx.lineWidth = 1;
    for (var g = -Math.floor(max); g <= Math.floor(max); g++) { ctx.beginPath(); ctx.moveTo(left, Y(g)); ctx.lineTo(w - EDGE, Y(g)); ctx.stroke(); ctx.fillText((g > 0 ? '+' : g < 0 ? '' : ' ') + g, 4, Y(g) + 4); }
    ctx.fillText('observed', X(0), h - 6); ctx.fillText('forecast', Math.min(X(PAST) + 6, w - 62), h - 6);
    [[95, 0.14], [80, 0.22], [50, 0.34]].forEach(function (b) {
      ctx.globalAlpha = b[1]; ctx.fillStyle = band; ctx.beginPath(); ctx.moveTo(X(PAST - 1), Y(m.past[PAST - 1]));
      for (var i = 0; i < H; i++) ctx.lineTo(X(PAST + i), Y(m.mean[i] + Z[b[0]] * m.sd[i]));
      for (var j = H - 1; j >= 0; j--) ctx.lineTo(X(PAST + j), Y(m.mean[j] - Z[b[0]] * m.sd[j]));
      ctx.closePath(); ctx.fill();
    });
    ctx.globalAlpha = 1; ctx.lineJoin = 'round';
    function path(values, start) { ctx.beginPath(); values.forEach(function (v, i) { ctx[i ? 'lineTo' : 'moveTo'](X(start + i), Y(v)); }); ctx.stroke(); }
    ctx.strokeStyle = ink; ctx.lineWidth = 2; path(m.past, 0);
    ctx.setLineDash([7, 3]); ctx.strokeStyle = red; path([m.past[PAST - 1]].concat(m.mean), PAST - 1); ctx.setLineDash([]);
    ctx.strokeStyle = ink3; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(PAST - 1), 8); ctx.lineTo(X(PAST - 1), h - 20); ctx.stroke();
    if (future) { ctx.strokeStyle = ink3; ctx.lineWidth = 1; path(future, PAST - 1); }
    // Outcomes at the horizon, beside the range: a white dot held, a larger red cross missed.
    var held = Z[95] * m.sd[H - 1], mid = m.mean[H - 1];
    [false, true].forEach(function (missed) {
      outcomes.forEach(function (y, k) {
        if ((Math.abs(y - mid) > held) !== missed) return;
        var x = X(n - 1) + 5 + (k % 5) * 4.5, v = Y(y);
        ctx.beginPath();
        if (!missed) { ctx.fillStyle = ink; ctx.arc(x, v, 1.8, 0, 2 * Math.PI); ctx.fill(); return; }
        ctx.strokeStyle = red; ctx.lineWidth = 2; ctx.moveTo(x - 4, v - 4); ctx.lineTo(x + 4, v + 4); ctx.moveTo(x + 4, v - 4); ctx.lineTo(x - 4, v + 4); ctx.stroke();
      });
    });
    if (hover >= 0) { ctx.strokeStyle = ink; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(PAST + hover), 8); ctx.lineTo(X(PAST + hover), h - 20); ctx.stroke(); }
    $('fan-phi-o').textContent = m.p.toFixed(2);
    $('fan-sigma-o').textContent = m.s.toFixed(2);
    $('fan-h-o').textContent = H;
  }
  function read(step) {
    var m = model();
    hover = Math.max(-1, Math.min(m.h - 1, step));
    out.textContent = hover < 0 ? '' : (hover + 1) + (hover ? ' steps' : ' step') + ' ahead: centre ' + m.mean[hover].toFixed(2) + ', 80% between ' + (m.mean[hover] - Z[80] * m.sd[hover]).toFixed(2) + ' and ' + (m.mean[hover] + Z[80] * m.sd[hover]).toFixed(2) + '.';
    draw();
  }
  function score() {
    [50, 80, 95].forEach(function (l) { $('cov' + l).textContent = draws ? Math.round(hits[l] / draws * 100) + '%' : '–'; });
    [].forEach.call(document.querySelectorAll('.n-draws'), function (el) { el.textContent = draws; });
    say.textContent = !draws ? 'Nothing drawn yet.' : draws < 30 ? 'Too few draws to judge the bands. Draw a hundred.' : 'Over ' + draws + ' draws the 80% band held ' + Math.round(hits[80] / draws * 100) + '%. ' + (draws - hits[95]) + ' missed the 95% range.';
  }
  function sample(count) {
    var m = model(), end = m.h - 1;
    for (var k = 0; k < count; k++) {
      var y = m.past[PAST - 1], got = [y];
      for (var t = 0; t < m.h; t++) { y = m.p * y + m.s * normal(); got.push(y); }
      draws++;
      [50, 80, 95].forEach(function (l) { if (Math.abs(y - m.mean[end]) <= Z[l] * m.sd[end]) hits[l]++; });
      future = got; outcomes.push(y); if (outcomes.length > 500) outcomes.shift();
    }
    score(); draw();
  }
  // The count belongs to one model: changing a setting starts it again.
  function reset() { future = null; outcomes = []; hover = -1; draws = 0; hits = { 50: 0, 80: 0, 95: 0 }; out.textContent = ''; score(); draw(); }
  [phi, sig, hor].forEach(function (el) { el.addEventListener('input', reset); });
  $('fan-draw').addEventListener('click', function () { sample(1); });
  $('fan-many').addEventListener('click', function () { sample(100); });
  $('fan-reset').addEventListener('click', reset);
  canvas.addEventListener('pointermove', function (e) {
    var r = canvas.getBoundingClientRect(), n = PAST + +hor.value;
    read(Math.round((e.clientX - r.left - 34) / (r.width - 34 - EDGE) * (n - 1)) - PAST);
  });
  canvas.addEventListener('pointerleave', function () { read(-1); });
  canvas.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(); read(Math.max(0, hover + (e.key === 'ArrowRight' ? 1 : -1)));
  });
  addEventListener('resize', draw);
  draw(); if (document.fonts) document.fonts.ready.then(draw);
})();
(function () {
  var band = document.querySelector('[data-ticker]');
  if (!band) return;
  var button = band.querySelector('button');
  button.addEventListener('click', function () {
    var paused = band.classList.toggle('paused');
    button.setAttribute('aria-pressed', String(paused));
    button.textContent = paused ? 'Play' : 'Pause';
  });
})();

