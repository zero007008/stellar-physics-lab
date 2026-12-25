const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const js = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

test('all internal navigation targets exist and IDs are unique', () => {
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map(match => match[1]);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  const targets = [...html.matchAll(/href="#([^"]+)"/g)].map(match => match[1]);
  const missing = [...new Set(targets.filter(target => !ids.includes(target)))];
  assert.deepEqual(duplicates, []);
  assert.deepEqual(missing, []);
});

test('the hero communicates the updated physics-lab purpose', () => {
  assert.ok(html.includes('Turn equations<br>into <span class="gradient-text">experiments.</span>'));
  assert.ok(html.includes('COURSE-ALIGNED INTERACTIVE PHYSICS'));
  assert.ok(html.includes('LIVE MODEL / 01'));
  assert.ok(html.includes('<strong>F = ma</strong>'));
});

test('the visual system includes responsive dark surfaces and motion tokens', () => {
  assert.ok(css.includes('--lime:#d4ff78'));
  assert.ok(css.includes('--blue:#79ddff'));
  assert.ok(css.includes('Space Grotesk'));
  assert.ok(css.includes('@media(max-width:680px)'));
  assert.ok(css.includes('@keyframes stellar-orbit'));
  assert.ok(css.includes('@keyframes stellar-scan'));
});

test('reduced-motion preferences disable decorative motion and reveal transitions', () => {
  assert.ok(css.includes('@media(prefers-reduced-motion:reduce)'));
  assert.ok(css.includes('.reveal{opacity:1;transform:none'));
  assert.ok(js.includes('prefers-reduced-motion'));
});

test('mobile navigation exposes and updates its expanded state', () => {
  assert.ok(html.includes('id="mainNavigation"'));
  assert.ok(html.includes('aria-controls="mainNavigation"'));
  assert.ok(html.includes('aria-expanded="false"'));
  assert.ok(js.includes('function setNavigationOpen(isOpen)'));
  assert.ok(js.includes("menuToggle.setAttribute('aria-expanded', String(isOpen))"));
  assert.ok(js.includes("event.key === 'Escape'"));
  assert.ok(js.includes('menuToggle.focus()'));
});

test('all lab and course tabs have corresponding model handlers', () => {
  const labTabs = [...html.matchAll(/data-tab="([^"]+)"/g)].map(match => match[1]);
  const courseTabs = [...html.matchAll(/data-course="([^"]+)"/g)].map(match => match[1]);
  for (const tab of labTabs) assert.ok(js.includes(tab + ': {title:'), 'missing lab handler for ' + tab);
  for (const tab of courseTabs) assert.ok(js.includes(tab), 'missing course handler for ' + tab);
  assert.equal(labTabs.length, 3);
  assert.equal(courseTabs.length, 4);
});
