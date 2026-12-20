# ncsender-unit-switch: notes for Claude Code

The unit beside a field as a button, shared by ncSender plugins. The layout
and these rules follow [ncsender-feeds](https://github.com/tmuka/ncsender-feeds)
and ncsender-laser-feeds.

- **Edit `src/unit-switch.js` only.** `dist/` is generated: `npm run build`,
  then `npm test` (which fails when `dist/` is out of date).
- **ES5 only** in `src/unit-switch.js` (it's pasted into `config.html`
  pages).
- **Work expected values out by hand** in new tests (show the arithmetic in
  a comment). Copying the function's output into the test only proves it
  returns what it returns.
- **It only changes what is shown.** A plugin keeps its numbers in mm and
  mm/min and writes its program in the machine's units. Nothing here may
  change a program.
- **Reading typed text is ncsender-unit-input's work** (fractions, units,
  sums). It is passed in (`read`); don't copy its parser here.
- **The README's API list is part of every change** to an export.
- **Releases are a tag** (`vX.Y.Z`). Plugins pin tags or paste `dist/`, so a
  fix on `main` reaches nobody until it is tagged and each plugin takes it.
