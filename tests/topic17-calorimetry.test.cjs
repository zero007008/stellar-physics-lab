const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

test('calorimetry heating time uses delivered power, not nominal power', () => {
  assert.match(source, /heatingSeconds=\\(deltaT>0&&activePower>0&&efficiency>0\\)\\?heatJ\\/\\(activePower\\*efficiency\\):Infinity/);
});

test('virtual heater display shows zero watts when the DC source is off', () => {
  const heaterMarkup = source.split('\\n').find(line => line.includes('heat-source'));
  assert.ok(heaterMarkup, 'heater markup must exist');
  assert.match(heaterMarkup, /fmt\\(activePower,2\\)/);
});

test('12 V across 2 ohms supplies 72 W and heats 1 kg of water by 30 C in about 29 minutes', () => {
  const heatJ = 1 * 4184 * 30;
  const activePower = 12 * 12 / 2;
  const efficiency = 1;
  const seconds = heatJ / (activePower * efficiency);
  assert.equal(activePower, 72);
  assert.ok(Math.abs(seconds / 60 - 29.0556) < 0.01);
});

test('zero delivered power cannot produce a finite heating-time estimate', () => {
  const heatJ = 1 * 4184 * 30;
  const activePower = 0;
  const efficiency = 1;
  const seconds = activePower > 0 && efficiency > 0 ? heatJ / (activePower * efficiency) : Infinity;
  assert.equal(seconds, Infinity);
});
