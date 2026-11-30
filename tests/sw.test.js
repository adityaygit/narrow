const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

global.self = { addEventListener() {}, location: {} };
const { FILES } = require('../sw.js');
const root = path.join(__dirname, '..');

test('service worker caches every file the pages load, and only files that exist', () => {
  for (const page of ['index.html', 'app.html']) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    const refs = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map((m) => m[1])
      .filter((p) => !/\.(html|md)$/.test(p)); // page links, not subresources
    for (const ref of refs) assert.ok(FILES.includes(ref), page + ' loads ' + ref + ' but sw.js does not cache it');
  }
  for (const f of FILES) if (f !== './') assert.ok(fs.existsSync(path.join(root, f)), 'sw.js lists missing file ' + f);
});
