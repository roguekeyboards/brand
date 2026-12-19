// Regenerates dist/ and stream/dist/ from tokens.json, the vendored fonts and the stream page
// templates. Run it through `mise run gen`; check-generated (and CI) catch output whose text files
// are out of date, and the tests catch stale images.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { OUTPUT_DIRS, build, readSources } from './assets.js';

const root = join(import.meta.dirname, '..');
const files = build(readSources(root));

for (const dir of OUTPUT_DIRS) {
	rmSync(join(root, dir), { recursive: true, force: true });
}
for (const [name, data] of files) {
	mkdirSync(dirname(join(root, name)), { recursive: true });
	writeFileSync(join(root, name), data);
}
