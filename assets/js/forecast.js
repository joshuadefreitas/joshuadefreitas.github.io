(function () {
  var demo = document.getElementById('forecast-demo'); if (!demo) return;
  var get = function (id) { return document.getElementById('forecast-' + id); };
  var score = function (p, q) { return p * (1 - p) + (q - p) * (q - p); };
  var cost = function (p, q, c) { return q > c ? c * 100 : p * 100; };
  function draw() {
    var p = +get('p').value / 100, c = +get('c').value / 100, a = +get('a').value / 100, b = +get('b').value / 100;
    ['p', 'c', 'a', 'b'].forEach(function (k) { get(k + 'o').value = get(k).value + (k === 'c' ? '' : '%'); });
    [['A', a], ['B', b]].forEach(function (item) { var k = item[0], q = item[1]; get(k + 's').textContent = score(p, q).toFixed(4); get(k + 'd').textContent = q > c ? 'Protect' : 'Do nothing'; get(k + 'x').textContent = cost(p, q, c).toFixed(1); });
    var sd = score(p, a) - score(p, b), cd = cost(p, a, c) - cost(p, b, c);
    get('verdict').textContent = Math.abs(cd) < 1e-9 ? 'Both forecasts lead to the same expected cost.' : Math.abs(sd) < 1e-9 ? 'Equal scores, different expected costs.' : sd * cd > 0 ? 'The more accurate forecast also gives the cheaper decision.' : 'The more accurate forecast leads to the more expensive decision.';
    var X = function (q) { return 45 + q * 510; }, path = '', max = Math.max(score(p, 0), score(p, 1)) * 1.05;
    for (var i = 0; i <= 100; i++) { var q = i / 100; path += (i ? 'L' : 'M') + X(q).toFixed(1) + ' ' + (160 - score(p, q) / max * 120).toFixed(1); }
    var y = function(q) { return 160 - score(p, q) / max * 120; };
    var maxCost = Math.max(p, c) * 1.15, cy = function (q) { return 330 - (cost(p, q, c) / 100) / maxCost * 100; };
    get('chart').innerHTML = '<svg viewBox="0 0 600 380"><text x="45" y="20">Expected Brier score (lower is better)</text><path class="axis" d="M45 35V160H555"/><path class="curve" d="' + path + '"/><circle class="point-a" cx="' + X(a) + '" cy="' + y(a) + '" r="5"/><circle class="point-b" cx="' + X(b) + '" cy="' + y(b) + '" r="5"/><text x="' + X(a) + '" y="' + (y(a)-9) + '">A</text><text x="' + X(b) + '" y="' + (y(b)-9) + '">B</text><text x="45" y="200">Expected cost of the decision</text><path class="axis" d="M45 215V330H555"/><path class="curve" d="M45 ' + cy(0) + 'H' + X(c) + 'V' + cy(1) + 'H555"/><path class="threshold" d="M' + X(c) + ' 215V330"/><circle class="point-a" cx="' + X(a) + '" cy="' + cy(a) + '" r="5"/><circle class="point-b" cx="' + X(b) + '" cy="' + cy(b) + '" r="5"/><text x="45" y="355">0%</text><text x="505" y="355">100%</text></svg>';
  }
  ['p', 'c', 'a', 'b'].forEach(function (k) { get(k).addEventListener('input', draw); }); demo.hidden = false; draw();
})();
