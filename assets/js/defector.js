// Spatial prisoner's dilemma after Nowak and May, "Evolutionary games and spatial chaos", Nature 359 (1992).
// Every cell plays its eight neighbours and itself. A cooperator earns 1 per cooperating partner; a defector
// earns b. Then every cell copies the strategy of the highest scorer in its neighbourhood; on a tie between the
// two strategies it keeps its own. Synchronous and deterministic: the symmetry you see is computed.
(function () {
  var canvas = document.getElementById('defector');
  if (!canvas) return;
  var N = 99, ctx = canvas.getContext('2d'), cur = new Uint8Array(N * N), prev = new Uint8Array(N * N), score = new Float64Array(N * N);
  var gen = 0, playing = false, timer = 0, b = 1.85;
  var el = function (id) { return document.getElementById(id); };
  var play = el('d-play'), range = el('d-b'), out = el('d-bv'), readout = el('d-readout');
  // 0 cooperates, 1 defects. Colour: [stayed C, stayed D, just turned D, just turned C]
  var COL = [[22, 25, 24], [112, 119, 117], [197, 245, 0], [241, 242, 236]];
  var img = ctx.createImageData(N, N);
  canvas.width = N; canvas.height = N;

  function reset() { cur.fill(0); cur[(N >> 1) * N + (N >> 1)] = 1; prev.set(cur); gen = 0; }
  function step() {
    var x, y, i, dx, dy, nx, ny, c;
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      c = 0;
      for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) {
        nx = x + dx; ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < N && ny < N && !cur[ny * N + nx]) c++;
      }
      score[y * N + x] = cur[y * N + x] ? b * c : c;
    }
    prev.set(cur);
    var next = new Uint8Array(N * N);
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      i = y * N + x;
      var best = score[i], strategy = prev[i];
      for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) {
        nx = x + dx; ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        var j = ny * N + nx;
        if (score[j] > best + 1e-9) { best = score[j]; strategy = prev[j]; }
        else if (Math.abs(score[j] - best) <= 1e-9 && prev[j] === prev[i]) strategy = prev[i];
      }
      next[i] = strategy;
    }
    cur.set(next); gen++;
  }
  function draw() {
    var cooperating = 0;
    for (var i = 0; i < N * N; i++) {
      var k = cur[i] ? (prev[i] ? 1 : 2) : (prev[i] ? 3 : 0), p = i * 4;
      img.data[p] = COL[k][0]; img.data[p + 1] = COL[k][1]; img.data[p + 2] = COL[k][2]; img.data[p + 3] = 255;
      if (!cur[i]) cooperating++;
    }
    ctx.putImageData(img, 0, 0);
    canvas.dataset.generation = String(gen);
    var text = 'Generation ' + gen + '. ' + Math.round(cooperating / (N * N) * 100) + '% of ' + (N * N).toLocaleString('en-GB') + ' players cooperate at b = ' + b.toFixed(2) + '.';
    if (!playing) readout.textContent = text; else if (gen % 12 === 0) readout.textContent = text;
  }
  function set(on) {
    playing = on; clearInterval(timer);
    play.textContent = on ? 'Pause' : 'Play'; play.setAttribute('aria-pressed', String(on));
    if (on) timer = setInterval(function () { if (document.hidden) return; if (gen >= 400) { set(false); return; } step(); draw(); }, 120);
    else draw();
  }
  function restart(generations) { reset(); for (var i = 0; i < generations; i++) step(); draw(); }
  play.addEventListener('click', function () { set(!playing); });
  el('d-step').addEventListener('click', function () { set(false); step(); draw(); });
  el('d-reset').addEventListener('click', function () { set(false); restart(0); });
  range.addEventListener('input', function () { b = Number(range.value); out.textContent = b.toFixed(2); set(false); restart(30); });
  canvas.addEventListener('click', function (e) {
    var r = canvas.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N);
    if (x < 0 || y < 0 || x >= N || y >= N) return;
    var i = y * N + x; prev[i] = cur[i]; cur[i] = cur[i] ? 0 : 1; draw();
  });
  el('d-controls').hidden = false;
  restart(30);
})();
