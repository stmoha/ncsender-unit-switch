// speed and length: the expected values are worked out by hand in the
// comments, not copied from the functions.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const U = require('../dist/unit-switch.cjs');
const { speed, length } = U;

// A stand-in for ncsender-unit-input's parseUnitValue(text, imperial, kind):
// a bare number is itself; one with a unit is turned into the machine's
// (inches when imperial), to 4 decimals of an inch or 3 of a mm.
const MM = { length: { mm: 1, in: 25.4, '"': 25.4 }, feed: { 'mm/min': 1, ipm: 25.4, 'mm/s': 60, 'in/s': 1524 } };
function read(text, imperial, kind) {
  const m = /^\s*(-?\d+(?:\.\d+)?)\s*([a-z"\/]*)\s*$/.exec(String(text));
  if (!m) return null;
  if (!m[2]) return Number(m[1]);
  const per = MM[kind][m[2]];
  if (!per) return null;
  return parseFloat((Number(m[1]) * per / (imperial ? 25.4 : 1)).toFixed(imperial ? 4 : 3));
}

test('speeds: a tap goes through the four, from whichever is shown', () => {
  assert.deepEqual(speed.UNITS.map((u) => u.id), ['in/min', 'in/s', 'mm/s', 'mm/min']);
  assert.equal(speed.next('in/min'), 'in/s');
  assert.equal(speed.next('mm/min'), 'in/min');
  // Nothing chosen, or a name not known: the machine's own.
  assert.equal(speed.unitOf('', true).id, 'in/min');
  assert.equal(speed.unitOf(undefined, false).id, 'mm/min');
  assert.equal(speed.unitOf('furlongs', false).id, 'mm/min');
  assert.equal(speed.next('', false), 'in/min');
});

test('speeds: mm a minute as each unit shows it', () => {
  // 1500 mm/min is 25 mm/s; 1500 / 25.4 = 59.06 in/min, shown whole;
  // 1500 / 1524 = 0.98425 in/s, three decimals under 1.
  assert.equal(speed.shown(1500, 'mm/min'), 1500);
  assert.equal(speed.shown(1500, 'mm/s'), 25);
  assert.equal(speed.shown(1500, 'in/min'), 59);
  assert.equal(speed.shown(1500, 'in/s'), 0.984);
  // 820 mm/min is 13.666 mm/s: one decimal from 10 to 100.
  assert.equal(speed.shown(820, 'mm/s'), 13.7);
  // 150 mm/min is 5.9055 in/min: one decimal under 10.
  assert.equal(speed.shown(150, 'in/min'), 5.9);
});

test('speeds: what is shown, as the F of a program', () => {
  // 25 mm/s is 1500 mm/min; in an inch program 1500 / 25.4 = 59.0551.
  assert.equal(speed.toProgram(25, 'mm/s', false), 1500);
  assert.equal(speed.toProgram(25, 'mm/s', true), 59.0551);
  // 2 in/s is 120 in/min, or 3048 mm/min.
  assert.equal(speed.toProgram(2, 'in/s', true), 120);
  assert.equal(speed.toProgram(2, 'in/s', false), 3048);
  // And back: F3048 of a mm program is 2 in/s, F120 of an inch one 50.8 mm/s.
  assert.equal(speed.fromProgram(3048, 'in/s', false), 2);
  assert.ok(Math.abs(speed.fromProgram(120, 'mm/s', true) - 50.8) < 1e-9);
  // A field's least, 1 mm/min, in mm/s: 1 / 60 = 0.0167.
  assert.equal(speed.limit(1, 'mm/s', false), 0.0167);
});

test('speeds: typed with no unit it is the unit shown; with one, what it says', () => {
  assert.equal(speed.bare(read, '20'), true);
  assert.equal(speed.bare(read, '100ipm'), false);
  // 20, with mm/s shown: 1200 mm/min; in an inch program 1200 / 25.4 = 47.2441.
  assert.equal(speed.parse(read, '20', 'mm/s', false), 1200);
  assert.equal(speed.parse(read, '20', 'mm/s', true), 47.2441);
  // 100ipm is 100 in/min whatever is shown: 2540 mm/min.
  assert.equal(speed.parse(read, '100ipm', 'mm/s', false), 2540);
  assert.equal(speed.parse(read, '100ipm', 'mm/s', true), 100);
  assert.equal(speed.parse(read, 'fast', 'mm/s', true), null);
});

test('speeds: a message about a speed is said in the unit shown', () => {
  // 1 mm/min is 0.0167 mm/s, shown to three decimals: 0.017.
  assert.equal(speed.words('Feed Rate must be at least 1 mm/min', 'mm/s', false), 'Feed Rate must be at least 0.017 mm/s');
  // 500 in/min is 8.333 in/s: two decimals from 1 to 10.
  assert.equal(speed.words('at most 500 in/min', 'in/s', true), 'at most 8.33 in/s');
});

test('lengths: inches and mm, the machine\'s own unless another is chosen', () => {
  assert.deepEqual(length.UNITS.map((u) => u.id), ['in', 'mm']);
  assert.equal(length.next('in'), 'mm');
  assert.equal(length.next('mm'), 'in');
  assert.equal(length.unitOf('', true).id, 'in');
  assert.equal(length.unitOf(undefined, false).id, 'mm');
  assert.equal(length.next('', true), 'mm');
  assert.equal(length.inches('mm', true), false);
  assert.equal(length.inches('', true), true);
});

test('lengths: mm as a field shows it, and back without drifting', () => {
  // 6 mm is 0.23622 in, shown to 4 decimals; 165.1 mm is 6.5 in.
  assert.equal(length.shown(6, 'in'), 0.2362);
  assert.equal(length.shown(165.1, 'in'), 6.5);
  assert.equal(length.shown(6.35, 'mm'), 6.35);
  assert.equal(length.shown(1 / 3, 'mm'), 0.333);
  // 0.2362 in is 5.99948 mm, but 6 shows as the same 0.2362: 6 it is.
  assert.equal(length.toMm(0.2362, 'in'), 6);
  // A real inch size is exact: 0.25 in is 6.35 mm, 6.5 in is 165.1.
  assert.equal(length.toMm(0.25, 'in'), 6.35);
  assert.equal(length.toMm(6.5, 'in'), 165.1);
  assert.equal(length.toMm(12.7, 'mm'), 12.7);
  // There and back, for sizes a ruler is given in.
  for (const mm of [1, 2.5, 3, 10, 25.4, 150, 300, 304.8]) assert.equal(length.toMm(length.shown(mm, 'in'), 'in'), mm, mm + ' mm');
  for (const inch of [0.0625, 0.125, 0.5, 1, 6, 12]) assert.equal(length.shown(length.toMm(inch, 'in'), 'in'), inch, inch + ' in');
});

test('lengths: typed with no unit it is the unit shown; with one, what it says', () => {
  // 150, with mm shown on an inch machine: 150 mm.
  assert.equal(length.parse(read, '150', 'mm', true), 150);
  // 6, with inches shown on a mm machine: 152.4 mm.
  assert.equal(length.parse(read, '6', 'in', false), 152.4);
  // 6mm typed where inches are shown is still 6 mm; 0.25in where mm are, 6.35.
  assert.equal(length.parse(read, '6mm', 'in', true), 6);
  assert.equal(length.parse(read, '0.25in', 'mm', true), 6.35);
  assert.equal(length.parse(read, 'long', 'mm', true), null);
});

test('lengths: a size said in a sentence', () => {
  assert.equal(length.text(165.1, 'in'), '6.500');
  assert.equal(length.text(165.1, 'mm'), '165.1');
  assert.equal(length.text(100, '', true), '3.937');
});

test('the button: markup, its tip, its style', () => {
  const b = U.button({ unit: 'mm/s', kind: 'speed', tip: 'Say "hi" <now>' });
  assert.ok(b.startsWith('<button type="button" class="nc-unit-switch" data-kind="speed" title="Say &#34;hi&#34; &#60;now&#62;"'));
  assert.ok(b.includes('<span>mm/s</span><svg') && b.endsWith('</button>'));
  assert.ok(!b.includes('data-scope'));
  assert.ok(U.button({ unit: 'mm', kind: 'length', scope: 'ruler', tip: '' }).includes(' data-kind="length" data-scope="ruler" '));
  // After mm/s come mm/min, then round again: in/min, in/s.
  assert.equal(U.tip(speed.UNITS, 'mm/s', 'Speeds'),
    'Speeds are in mm/s. Click to change them to mm/min (then in/min, in/s). The numbers are converted, and the program stays the same.');
  assert.equal(U.tip(length.UNITS, 'in', 'Lengths on this tab'),
    'Lengths on this tab are in inches. Click to change them to mm. The numbers are converted, and the program stays the same.');
  assert.equal(U.tip(length.UNITS, 'mm', 'Lengths'), 'Lengths are in mm. Click to change them to inches. The numbers are converted, and the program stays the same.');
  assert.ok(U.css('.my-plugin').startsWith('.my-plugin button.nc-unit-switch {'));
  assert.ok(U.css().startsWith('button.nc-unit-switch {'));
});

test('the pasted script gives a page the same things', () => {
  const page = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'dist', 'unit-switch.global.js'), 'utf8') + '\nthis.out = NcUnitSwitch;', page);
  assert.deepEqual(Object.keys(page.out).sort(), Object.keys(U).sort());
  assert.equal(page.out.length.shown(25.4, 'in'), 1);
  assert.equal(page.out.speed.shown(1500, 'mm/s'), 25);
});
