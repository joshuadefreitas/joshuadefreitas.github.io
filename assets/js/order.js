// Order of addition. The same 4,096 numbers, added in 32-bit floating point in many different orders.
// Each line follows one order: how far its running sum has drifted from the same running sum in 64-bit,
// measured in units in the last place of the final total. Where a line ends is the answer that order gives.
(function () {
  var canvas = document.getElementById('order');
  if (!canvas) return;
  var N = 4096, ORDERS = 220, STEP = 16, seed = 7;
  var readout = document.getElementById('o-readout'), again = document.getElementById('o-again');
  var runs, ordered, ulp, spread, distinct;

  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function walk(values) {
    var s = 0, d = 0, path = new Float32Array(N / STEP + 1);
    for (var i = 0; i < N; i++) {
      s = Math.fround(s + values[i]); d += values[i];
      if ((i + 1) % STEP === 0) path[(i + 1) / STEP] = s - d;
    }
    return { path: path, sum: s };
  }
  function compute() {
    var R = rng(seed), base = new Float32Array(N), i, k;
    // positive numbers across five orders of magnitude
    for (i = 0; i < N; i++) base[i] = Math.fround(Math.pow(10, R() * 5 - 2) * (0.5 + R()));
    var total = 0; for (i = 0; i < N; i++) total += base[i];
    ulp = Math.pow(2, Math.floor(Math.log2(Math.abs(total))) - 23);
    runs = []; var seen = {}, lo = Infinity, hi = -Infinity, work = Float32Array.from(base);
    for (k = 0; k < ORDERS; k++) {
      for (i = N - 1; i > 0; i--) { var j = R() * (i + 1) | 0, t = work[i]; work[i] = work[j]; work[j] = t; }
      var r = walk(work); runs.push(r); seen[r.sum] = 1;
      var end = (r.sum - total) / ulp; lo = Math.min(lo, end); hi = Math.max(hi, end);
    }
    ordered = walk(Float32Array.from(base).sort()); // smallest first
    ordered.end = (ordered.sum - total) / ulp;
    distinct = Object.keys(seen).length; spread = [lo, hi];
  }
  function draw() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), r = canvas.getBoundingClientRect(), W = r.width, H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    var c = canvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = '#08080a'; c.fillRect(0, 0, W, H);
    var max = 1;
    runs.concat([ordered]).forEach(function (run) { for (var i = 0; i < run.path.length; i++) max = Math.max(max, Math.abs(run.path[i] / ulp)); });
    var left = W * 0.03, right = W * 0.84, mid = H / 2, sy = (H * 0.45) / max, n = N / STEP;
    var X = function (i) { return left + (right - left) * i / n; }, Y = function (v) { return mid - v / ulp * sy; };
    c.strokeStyle = 'rgba(215,218,222,.38)'; c.lineWidth = 1; c.beginPath(); c.moveTo(left, mid); c.lineTo(W * 0.985, mid); c.stroke();
    c.strokeStyle = 'rgba(215,218,222,.2)'; c.lineWidth = 0.7;
    runs.forEach(function (run) { c.beginPath(); c.moveTo(X(0), Y(0)); for (var i = 1; i <= n; i++) c.lineTo(X(i), Y(run.path[i])); c.stroke(); });
    c.strokeStyle = getComputedStyle(canvas).getPropertyValue('--accent').trim(); c.lineWidth = 2.8; c.beginPath(); c.moveTo(X(0), Y(0)); for (var i = 1; i <= n; i++) c.lineTo(X(i), Y(ordered.path[i])); c.stroke();
    // where they land: a count of the final answers
    var bins = {}, top = 1;
    runs.forEach(function (run) { var v = run.sum; bins[v] = (bins[v] || 0) + 1; top = Math.max(top, bins[v]); });
    c.fillStyle = '#f5f5f4';
    Object.keys(bins).forEach(function (v) {
      var y = Y(Number(v) - (runs[0].sum - runs[0].path[n]));
      c.fillRect(right + 10, y - 1.2, (W * 0.985 - right - 10) * bins[v] / top, 2.4);
    });
    c.fillStyle = '#9aa0a8'; c.font = '11px "DM Mono", ui-monospace, monospace';
    c.fillText('0', left, mid - 7); c.fillText('+' + Math.round(max) + ' ulp', left, mid - H * 0.45 + 4); c.fillText('−' + Math.round(max) + ' ulp', left, mid + H * 0.45 + 4);
    canvas.dataset.distinct = String(distinct);
    if (readout) readout.textContent = ORDERS + ' random orders of the same ' + N.toLocaleString('en-GB') + ' numbers gave ' + distinct + ' different answers, from ' + signed(spread[0]) + ' to ' + signed(spread[1]) + ' units in the last place from the 64-bit total. Added smallest first (the heavy red line), the answer is ' + signed(ordered.end) + '.';
  }
  function signed(v) { var x = Math.round(v * 10) / 10; return (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x); }
  compute(); draw();
  if (again) { again.hidden = false; again.addEventListener('click', function () { seed += 1; compute(); draw(); }); }
  var wait = 0; addEventListener('resize', function () { clearTimeout(wait); wait = setTimeout(draw, 150); });
  if (document.fonts) document.fonts.ready.then(draw);
})();
