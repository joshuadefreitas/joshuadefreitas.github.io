/* Braess's paradox on the symmetric textbook network. Model taken from the author's own routing
   interactive: two roads cost traffic / 100 minutes, two cost 45, and the shortcut costs nothing. */
(function (root) {
  var FIXED = 45, SCALE = 100;
  // Flows are { top, bottom, middle }; middle is the route that uses the shortcut.
  function averageTime(f) {
    var sa = f.top + f.middle, bt = f.bottom + f.middle, n = f.top + f.bottom + f.middle;
    var total = f.top * (sa / SCALE + FIXED) + f.bottom * (FIXED + bt / SCALE) + f.middle * (sa + bt) / SCALE;
    return n ? total / n : 0;
  }
  // Wardrop equilibrium: no driver can do better by changing route.
  function equilibrium(n, open) {
    if (!open || n > 9000) return { top: n / 2, bottom: n / 2, middle: 0 };
    if (n <= 4500) return { top: 0, bottom: 0, middle: n };
    return { top: n - 4500, bottom: n - 4500, middle: 9000 - n };
  }
  // The split that minimises total driver-minutes.
  function optimum(n, open) {
    if (!open || n > 4500) return { top: n / 2, bottom: n / 2, middle: 0 };
    if (n <= 2250) return { top: 0, bottom: 0, middle: n };
    return { top: n - 2250, bottom: n - 2250, middle: 4500 - n };
  }
  var model = { averageTime: averageTime, equilibrium: equilibrium, optimum: optimum };
  if (typeof module !== 'undefined' && module.exports) { module.exports = model; return; }
  root.Braess = model;

  var box = document.getElementById('braess');
  if (!box) return;
  var $ = function (id) { return document.getElementById(id); };
  var n = $('road-n'), open = $('road-s');
  function mins(x) { return (Math.abs(x - Math.round(x)) < 0.05 ? Math.round(x) : x.toFixed(1)) + ' min'; }
  function draw() {
    var cars = +n.value, on = open.checked, f = equilibrium(cars, on);
    var withIt = averageTime(equilibrium(cars, true)), without = averageTime(equilibrium(cars, false));
    var loads = { sa: f.top + f.middle, at: f.top, sb: f.bottom, bt: f.bottom + f.middle, ab: f.middle };
    Object.keys(loads).forEach(function (k) { $('e-' + k).style.strokeWidth = (2 + loads[k] / 8000 * 18).toFixed(1); });
    box.classList.toggle('closed', !on);
    $('ab-lab').textContent = on ? '0 min' : 'closed';
    $('road-n-o').textContent = cars.toLocaleString('en-GB');
    $('road-open').textContent = mins(withIt);
    $('road-shut').textContent = mins(without);
    $('road-opt-l').textContent = 'Best for the group, shortcut ' + (on ? 'open' : 'closed');
    $('road-opt').textContent = mins(averageTime(optimum(cars, on)));
    var d = withIt - without, size = mins(Math.abs(d)).replace(' min', ' minutes'), head = 'At ' + cars.toLocaleString('en-GB') + ' drivers ';
    $('road-say').textContent = (Math.abs(d) < 0.05 ? head + 'the shortcut changes nothing.' : head + 'the shortcut makes every journey ' + size + (d > 0 ? ' slower.' : ' faster.')) + (on ? '' : ' It is closed now.');
  }
  n.addEventListener('input', draw); open.addEventListener('change', draw); draw();
})(typeof window !== 'undefined' ? window : this);
