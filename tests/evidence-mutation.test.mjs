import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
test('mutation exercise detects both missing cases independently', () => {
  const elements = new Map();
  const element = id => {
    if (!elements.has(id)) elements.set(id, { checked:false, addEventListener(event, fn) { this[event]=fn; }});
    return elements.get(id);
  };
  runInNewContext(readFileSync(new URL('../assets/js/evidence-mutation.js', import.meta.url),'utf8'), { document:{getElementById:element} });
  for (const [boundary, variable, expected] of [[false,false,'60%'],[true,false,'80%'],[false,true,'80%'],[true,true,'100%'],[false,false,'60%']]) {
    element('boundary').checked=boundary; element('variable').checked=variable;
    element('boundary').change();
    assert.equal(element('score').textContent, expected);
    assert.equal(Number(element('caught').textContent)+Number(element('missed').textContent),5);
    assert.match(element('matrix-body').innerHTML,/Original: ≥.*?Pass/);
  }
});
