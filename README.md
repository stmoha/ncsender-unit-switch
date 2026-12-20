# ncsender-unit-switch

The unit beside a field, as a button, for ncSender plugins. Tap it and the
field is shown and typed in another unit, whatever units the machine uses:

- **speeds** go through `in/min`, `in/s`, `mm/s` and `mm/min`;
- **lengths** go between `in` and `mm`.

Only what is shown changes. A plugin keeps its numbers in mm and mm/min, and
writes its program in the machine's own units, as before. So a metric ruler
can be set up in mm on a machine that runs in inches.

It began as QuickLaser's speed-unit button. Laid out like
[ncsender-feeds](https://github.com/tmuka/ncsender-feeds) and
[ncsender-unit-input](https://github.com/tmuka/ncsender-unit-input) (Tony
Muka), so a plugin uses them the same way. Reading what was typed (`1/4"`,
`6mm`, `100ipm`) stays ncsender-unit-input's work: its `parseUnitValue` is
passed in where one is needed.

## Use

Bundled plugins, pinned to a release tag in `package.json`:

```json
"ncsender-unit-switch": "github:stmoha/ncsender-unit-switch#v0.1.0"
```

```js
import { length, speed, label, relabel, onTap, tip, addCss } from 'ncsender-unit-switch';
import { parseUnitValue } from 'ncsender-unit-input';

let unit = '';                 // nothing chosen yet: the machine's own
const imperial = true;         // the machine's units, from ncSender
const kept = { width: 150 };   // the plugin's own numbers, in mm
const opts = () => ({ unit: length.unitOf(unit, imperial).id, kind: 'length',
  tip: tip(length.UNITS, length.unitOf(unit, imperial).id, 'Lengths') });

addCss(document, '.my-plugin');
label(root.querySelector('label[for="width"]'), 'Width', opts());
input.value = length.shown(kept.width, unit, imperial);          // 5.9055

onTap(root, (kind) => {
  if (kind !== 'length') return;
  const mm = length.parse(parseUnitValue, input.value, unit, imperial);
  unit = length.next(unit, imperial);                             // 'mm'
  if (mm != null) input.value = length.shown(mm, unit, imperial); // 150
  relabel(root, opts());
});
```

Plugins without a build: paste `dist/unit-switch.global.js` into
`config.html`; it sets `window.NcUnitSwitch` with the same things. Node
tests: `require('ncsender-unit-switch')`.

A plugin takes a new version only when it releases: pin a tag, never fetch
this at run time.

## API

`imperial` is the machine's units throughout. A unit id that is empty or not
known means the machine's own.

### `length`: inches and mm

- `UNITS`: `[{ id: 'in', … }, { id: 'mm', … }]` with `mm` (mm in one),
  `places` (decimals a field shows: 4 and 3), `step` and `fine` (what - and +
  move by), `note` (decimals in a sentence).
- `ownId(imperial)`, `unitOf(id, imperial)`, `next(id, imperial)`,
  `inches(id, imperial)`.
- `shown(mm, id, imperial)`: mm as a field shows it. 6 mm is `0.2362`.
- `toMm(value, id, imperial)`: what a field shows, in mm, as the shortest mm
  number that shows the same: `0.2362` in comes back as 6, not 5.99948, and
  `0.25` in is 6.35.
- `parse(read, text, id, imperial)`: typed text in mm, or `null`. A number
  alone is in the unit shown; one with its unit (`1/4"`, `6mm`) is what it
  says. `read` is ncsender-unit-input's `parseUnitValue`.
- `text(mm, id, imperial)`: a size for a sentence: `6.500`, `165.1`.
- `round(value, id, imperial)`.

### `speed`: in/min, in/s, mm/s and mm/min

A program's F is its own units a minute (G94 with G20 or G21): "the
program's units" below.

- `UNITS` with `mm` (mm/min in one), `step`, `second`.
- `ownId(imperial)`, `unitOf(id, imperial)`, `next(id, imperial)`.
- `shown(mmPerMin, id, imperial)`: 1500 mm/min is `25` in mm/s.
- `toProgram(value, id, imperial)` and `fromProgram(value, id, imperial)`:
  between what is shown and the program's units a minute.
- `limit(value, id, imperial)`: a field's least or most, in the unit shown.
- `parse(read, text, id, imperial)`: typed text in the program's units a
  minute, or `null`. `bare(read, text)`: whether it was typed with no unit.
- `words(message, id, imperial)`: a message about a speed ("… at least 1
  mm/min"), with its numbers in the unit shown.
- `round(value, unit)`, `tidy(value, imperial)`.

### The button

- `button({ unit, kind, scope, tip })`: its markup. `kind` is what it
  switches (`'speed'`, `'length'`); `scope` says which fields, where a page
  has more than one set (a tab's name).
- `label(el, name, opts)`: a field's label as its name and the button.
- `relabel(root, opts)`: brings every button of that kind (and scope) up to
  date after a change.
- `onTap(root, (kind, scope, button) => …)`: one listener for all of them.
- `tip(units, id, what)`: what a tap will do, as a sentence.
- `css(scope)` and `addCss(document, scope)`: the button's style, under a
  selector of the page's own so it outranks the page's button styles. It
  uses `--color-accent` and `--color-text-primary`.

## Changing it

```bash
npm test          # dist/ is current, then all tests
npm run build     # rewrites dist/
```

No dependencies to install; Node 18 or later. Edit `src/unit-switch.js`
only.

GPL-3.0, like ncsender-feeds and the plugins it is for.
