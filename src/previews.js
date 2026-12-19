// Builds the StreamElements widget previews: stream/streamelements/preview/{chat,alerts}.html with
// each widget's CSS, JS and the Sora fonts inlined, so they open straight from disk. Run it through
// `mise run preview`. The output is gitignored; the widgets themselves are pasted into StreamElements.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const PREVIEW_DIR = 'stream/streamelements/preview';
export const PREVIEW_OUT_DIR = `${PREVIEW_DIR}/built`;
const WIDGETS_DIR = 'stream/streamelements';
const WEB_FONTS_DIR = 'fonts/web';

// Each widget, with the size of the box it previews in.
export const PREVIEWS = [
	{ name: 'chat', width: 560, height: 800 },
	{ name: 'alerts', width: 900, height: 320 }
];
const FONT_WEIGHTS = [300, 400, 500];
const BACKDROP = '#8e3fa4'; // loud, so the widget's own edges and fades show

/** Reads what buildPreviews needs from the repo at root. */
export function readPreviewSources(root) {
	const read = (path) => readFileSync(join(root, path), 'utf8');
	return {
		widgets: PREVIEWS.map(({ name, width, height }) => ({
			name,
			width,
			height,
			page: read(`${PREVIEW_DIR}/${name}.html`),
			css: read(`${WIDGETS_DIR}/${name}/widget.css`),
			js: read(`${WIDGETS_DIR}/${name}/widget.js`)
		})),
		fonts: new Map(
			FONT_WEIGHTS.map((w) => [w, readFileSync(join(root, WEB_FONTS_DIR, `sora-latin-${w}.woff2`))])
		)
	};
}

/** Returns a Map of file name under PREVIEW_OUT_DIR to its HTML. */
export function buildPreviews({ widgets, fonts }) {
	const faces = [...fonts]
		.map(
			([w, data]) =>
				`@font-face{font-family:'Sora';font-weight:${w};` +
				`src:url(data:font/woff2;base64,${data.toString('base64')}) format('woff2');}`
		)
		.join('');
	return new Map(
		widgets.map(({ name, width, height, page, css, js }) => {
			// The widgets load Sora from Google Fonts in StreamElements; the preview inlines it instead.
			const localCSS = css.replace(/@import url\([^)]*\);\n?/g, '');
			const html = [
				[/<link rel="stylesheet" href="[^"]*fonts\.css" \/>/, `<style>${faces}</style>`],
				[
					`<link rel="stylesheet" href="../${name}/widget.css" />`,
					`<style>${localCSS} html,body{background:${BACKDROP}} ` +
						`body{width:${width}px;height:${height}px;position:relative}</style>`
				],
				[`<script src="../${name}/widget.js"></script>`, `<script>${js}</script>`]
			].reduce((out, [find, replace]) => {
				const next = out.replace(find, () => replace);
				if (next === out) {
					throw new Error(`${PREVIEW_DIR}/${name}.html: can't find ${find}`);
				}
				return next;
			}, page);
			return [`${name}.html`, html];
		})
	);
}

if (import.meta.main) {
	const root = join(import.meta.dirname, '..');
	const out = join(root, PREVIEW_OUT_DIR);
	mkdirSync(out, { recursive: true });
	for (const [name, html] of buildPreviews(readPreviewSources(root))) {
		writeFileSync(join(out, name), html);
		console.log(join(PREVIEW_OUT_DIR, name));
	}
}
