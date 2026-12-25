const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const start = source.indexOf('function readNumber(id)');
const end = source.indexOf("$('calculateOhm').addEventListener", start);
assert.ok(start >= 0 && end > start, 'calculator helper source must exist');
const calculatorSource = source.slice(start, end);

function runCalculator(values, formula = 'ohm', ids = ['calcV', 'calcI', 'calcR']) {
  const elements = Object.fromEntries(ids.map((id, index) => [id, { value: values[index], textContent: '', innerHTML: '' }]));
  elements.result = { value: '', textContent: '', innerHTML: '' };
  const sandbox = { $: id => elements[id], Number };
  vm.runInNewContext(calculatorSource, sandbox);
  sandbox.calculatePair(ids, formula, 'result');
  return elements.result;
}

test('Ohm calculator derives resistance from valid voltage and current', () => {
  assert.match(runCalculator(['12', '0.5', '']).innerHTML, /Resistance = 24/);
});

test('Ohm calculator rejects malformed non-empty third input', () => {
  assert.match(runCalculator(['12', '0.5', 'invalid']).textContent, /finite, non-negative/);
});

test('calculator rejects negative input', () => {
  assert.match(runCalculator(['12', '-0.5', '']).textContent, /finite, non-negative/);
});

test('calculator rejects Infinity input', () => {
  assert.match(runCalculator(['12', 'Infinity', '']).textContent, /finite, non-negative/);
});

test('Ohm calculator rejects zero current when deriving resistance', () => {
  assert.match(runCalculator(['12', '0', '']).textContent, /Current must be greater than zero/);
});

test('Ohm calculator rejects zero resistance when deriving current', () => {
  assert.match(runCalculator(['12', '', '0']).textContent, /Resistance must be greater than zero/);
});

test('speed calculator derives speed from distance and time', () => {
  assert.match(runCalculator(['100', '20', ''], 'speed', ['calcD', 'calcT', 'calcS']).innerHTML, /Speed = 5/);
});

test('speed calculator rejects zero time when deriving speed', () => {
  assert.match(runCalculator(['100', '0', ''], 'speed', ['calcD', 'calcT', 'calcS']).textContent, /Time must be greater than zero/);
});

test('calculator requires exactly two entered values', () => {
  assert.match(runCalculator(['12', '', '']).textContent, /exactly two/);
});

test('calculator rejects finite inputs whose result overflows to Infinity', () => {
  assert.match(runCalculator(['', '1e308', '1e308']).textContent, /outside the supported numeric range/);
});
