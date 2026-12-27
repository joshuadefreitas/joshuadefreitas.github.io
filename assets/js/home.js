/* The home page's instruments: Madrid time, the engraved dial, the plate's depth and the forecast fan. */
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
  var dial = document.getElementById('dial-ring'), plate = document.querySelector('.plate-main img'), queued = false;
  function move() {
    queued = false;
    if (still.matches) return;
    if (dial) dial.style.transform = 'rotate(' + (scrollY * 0.12) + 'deg)';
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
  var ctx = canvas.getContext('2d'), phi = document.getElementById('fan-phi'), sig = document.getElementById('fan-sigma');
  var button = document.getElementById('fan-draw'), out = document.getElementById('fan-out');
  var PAST = 72, AHEAD = 36, seed = 11, shocks = [], future = null, hover = -1;
  function rand() { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }
  function normal() { return Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand()); }
  for (var i = 0; i < PAST; i++) shocks.push(normal());
  function series() {
    var x = 0, p = phi.value / 100, s = sig.value / 100, past = [];
    for (var i = 0; i < PAST; i++) { x = p * x + s * shocks[i]; past.push(x); }
    return { p: p, s: s, past: past };
  }
  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  function draw() {
    var m = series(), w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h);
    var left = 34, n = PAST + AHEAD;
    var X = function (i) { return left + (w - left - 8) * i / (n - 1); };
    var Y = function (v) { return h / 2 - 10 - v * (h / 2 - 26) / 3.2; };
    var ink = css('--ink'), ink3 = css('--ink3'), gold = css('--gold'), rule = css('--rule');
    ctx.font = '11px "DM Mono", monospace'; ctx.fillStyle = ink3; ctx.strokeStyle = rule; ctx.lineWidth = 1;
    for (var v = -3; v <= 3; v++) { ctx.beginPath(); ctx.moveTo(left, Y(v)); ctx.lineTo(w - 8, Y(v)); ctx.stroke(); ctx.fillText((v > 0 ? '+' : v < 0 ? '' : ' ') + v, 4, Y(v) + 4); }
    ctx.fillText('observed', X(0), h - 6); ctx.fillText('forecast', X(PAST) + 6, h - 6);
    var mean = [], sd = [], x = m.past[PAST - 1], vsum = 0;
    for (var k = 1; k <= AHEAD; k++) { vsum += Math.pow(m.p, 2 * (k - 1)); x *= m.p; mean.push(x); sd.push(m.s * Math.sqrt(vsum)); }
    [[1.96, 0.16], [1.2816, 0.24], [0.6745, 0.36]].forEach(function (b) {
      ctx.globalAlpha = b[1]; ctx.fillStyle = gold; ctx.beginPath(); ctx.moveTo(X(PAST - 1), Y(m.past[PAST - 1]));
      for (var i = 0; i < AHEAD; i++) ctx.lineTo(X(PAST + i), Y(mean[i] + b[0] * sd[i]));
      for (var j = AHEAD - 1; j >= 0; j--) ctx.lineTo(X(PAST + j), Y(mean[j] - b[0] * sd[j]));
      ctx.closePath(); ctx.fill();
    });
    ctx.globalAlpha = 1; ctx.lineJoin = 'round';
    function path(values, start) { ctx.beginPath(); values.forEach(function (v, i) { var f = i ? 'lineTo' : 'moveTo'; ctx[f](X(start + i), Y(v)); }); ctx.stroke(); }
    ctx.strokeStyle = ink; ctx.lineWidth = 2; path(m.past, 0);
    ctx.setLineDash([5, 4]); ctx.strokeStyle = gold; path([m.past[PAST - 1]].concat(mean), PAST - 1); ctx.setLineDash([]);
    ctx.strokeStyle = ink3; ctx.beginPath(); ctx.moveTo(X(PAST - 1), 8); ctx.lineTo(X(PAST - 1), h - 20); ctx.stroke();
    if (future) {
      var y = m.past[PAST - 1], inside = 0, got = [y];
      for (var t = 0; t < AHEAD; t++) { y = m.p * y + m.s * future[t]; got.push(y); if (Math.abs(y - mean[t]) <= 1.2816 * sd[t]) inside++; }
      ctx.strokeStyle = ink; ctx.lineWidth = 1.5; path(got, PAST - 1);
      out.textContent = inside + ' of ' + AHEAD + ' outcomes fell inside the 80% band.';
    }
    if (hover >= PAST) {
      var q = hover - PAST;
      ctx.strokeStyle = ink; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(hover), 8); ctx.lineTo(X(hover), h - 20); ctx.stroke();
      out.textContent = (q + 1) + ' steps ahead: centre ' + mean[q].toFixed(2) + ', 80% between ' + (mean[q] - 1.2816 * sd[q]).toFixed(2) + ' and ' + (mean[q] + 1.2816 * sd[q]).toFixed(2) + '.';
    }
    document.getElementById('fan-phi-o').textContent = m.p.toFixed(2);
    document.getElementById('fan-sigma-o').textContent = m.s.toFixed(2);
  }
  function reset() { future = null; out.textContent = ''; draw(); }
  phi.addEventListener('input', reset); sig.addEventListener('input', reset);
  button.addEventListener('click', function () { future = []; for (var i = 0; i < AHEAD; i++) future.push(normal()); hover = -1; draw(); });
  canvas.addEventListener('pointermove', function (e) {
    var r = canvas.getBoundingClientRect();
    hover = Math.round((e.clientX - r.left - 34) / (r.width - 42) * (PAST + AHEAD - 1));
    if (hover > PAST + AHEAD - 1) hover = PAST + AHEAD - 1;
    draw();
  });
  canvas.addEventListener('pointerleave', function () { hover = -1; if (!future) out.textContent = ''; draw(); });
  addEventListener('resize', draw);
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  draw(); if (document.fonts) document.fonts.ready.then(draw);
})();
