// The StreamElements widgets are pasted into StreamElements by hand, so they carry their own copies of
// the brand colours and the mark. These tests catch a copy that's drifted from tokens.json.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { TOKENS_FILE } from '../src/assets.js';
import { coloursFrom, mark, onDark } from '../src/logo.js';
import { PREVIEWS, buildPreviews, readPreviewSources } from '../src/previews.js';
import { svg } from '../src/scene.js';
import { lookup, parseTokens } from '../src/tokens.js';

const root = join(import.meta.dirname, '..');
const widgets = join(root, 'stream/streamelements');
const tokens = parseTokens(readFileSync(join(root, TOKENS_FILE), 'utf8'));

describe('StreamElements widgets', () => {
	for (const name of ['chat', 'alerts']) {
		it(`${name} uses the brand colours`, () => {
			const css = readFileSync(join(widgets, name, 'widget.css'), 'utf8');
			const colours = Object.fromEntries(
				[...css.matchAll(/^\s*--(\w+):\s*(#[0-9a-f]{6});/gim)].map((m) => [m[1], m[2]])
			);
			assert.ok(Object.keys(colours).length > 0, `${name}: no colours found in :root`);
			for (const [token, value] of Object.entries(colours)) {
				assert.equal(value, lookup(tokens.logo, token), `${name}/widget.css --${token}`);
			}
		});
	}

	it('alerts draws the current mark', () => {
		const js = readFileSync(join(widgets, 'alerts', 'widget.js'), 'utf8');
		const copy = js.match(/<g class="spin">([\s\S]*?)<\/g>/)[1].replaceAll('\n', '');
		const shapes = svg(mark(onDark(coloursFrom(tokens.logo)))).match(/<svg[^>]*>(.*)<\/svg>/)[1];
		assert.equal(copy, shapes, 'update MARK in alerts/widget.js from dist/mark-on-dark.svg');
	});
});

describe('StreamElements previews', () => {
	const built = buildPreviews(readPreviewSources(root));

	for (const { name } of PREVIEWS) {
		it(`inlines everything in ${name}.html`, () => {
			const html = built.get(`${name}.html`);
			assert.doesNotMatch(html, /<link rel="stylesheet"|<script src=|@import/);
			assert.match(html, /base64,d09G/); // a woff2 file starts "wOF2"
		});
	}
});
