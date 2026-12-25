// Lists every generated file and builds it from tokens.json, the vendored fonts and the stream page
// templates: the npm package in dist/, and the OBS pages in stream/dist/, which aren't published.
// gen.js writes the output; the tests check what's committed still matches it.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadFont } from './font.js';
import {
	ICON_FRAC,
	backdrop,
	banner,
	coloursFrom,
	favicon16,
	favicon32,
	mark,
	onDark,
	onLight,
	tile,
	wordmark
} from './logo.js';
import { encodePNG, ico } from './png.js';
import { render } from './raster.js';
import { svg } from './scene.js';
import { LOGO, streamLogo } from './stream.js';
import { parseTokens } from './tokens.js';

// Paths within the repo.
export const TOKENS_FILE = 'tokens.json';
export const FONT_FILES = {
	regular: 'fonts/Sora-Regular.ttf',
	light: 'fonts/Sora-Light.ttf',
	extraLight: 'fonts/Sora-ExtraLight.ttf'
};
export const DIST_DIR = 'dist';
export const STREAM_DIST_DIR = 'stream/dist';
/** The folders gen.js owns, each emptied and rewritten on every run. */
export const OUTPUT_DIRS = [DIST_DIR, STREAM_DIST_DIR];
/** The OBS page templates: every .html file here is filled in and written to STREAM_DIST_DIR. */
export const STREAM_PAGES_DIR = 'stream/pages';
const WEB_FONTS_DIR = 'fonts/web';

// The web fonts dist/fonts.css declares, with the weights each page can use.
const WEB_FONTS = [{ family: 'Sora', file: 'sora', weights: [200, 300, 400, 500, 600] }];

/** Reads what build needs from the repo at root. */
export function readSources(root) {
	const webFonts = join(root, WEB_FONTS_DIR);
	const pages = join(root, STREAM_PAGES_DIR);
	return {
		tokensJSON: readFileSync(join(root, TOKENS_FILE), 'utf8'),
		pageTemplates: new Map(
			readdirSync(pages)
				.filter((n) => n.endsWith('.html'))
				.map((n) => [n, readFileSync(join(pages, n), 'utf8')])
		),
		fontData: Object.fromEntries(
			Object.entries(FONT_FILES).map(([key, file]) => [key, readFileSync(join(root, file))])
		),
		webFonts: new Map(readdirSync(webFonts).map((n) => [n, readFileSync(join(webFonts, n))]))
	};
}

/** Renders every asset. Returns a Map of repo-relative path (under one of OUTPUT_DIRS) to Buffer. */
export function build({ tokensJSON, pageTemplates, fontData, webFonts }) {
	const tokens = parseTokens(tokensJSON);
	const c = coloursFrom(tokens.logo);
	const fonts = Object.fromEntries(
		Object.entries(fontData).map(([key, data]) => [key, loadFont(data)])
	);
	const appIcon = tile(c, ICON_FRAC, 'Rogue Keyboards');
	const discord = tile(c, ICON_FRAC, 'Rogue Keyboards Discord avatar');
	const twitch = banner(fonts, c, 1200, 480, 520, 'Rogue Keyboards Twitch profile banner');
	const player = banner(fonts, c, 1920, 1080, 760, 'Rogue Keyboards Twitch video player banner');
	// Atlassian fills a wide, short strip with this and crops the overflow; the shape varies with the page
	// width, so the wordmark leaves room above and below.
	const atlassian = banner(fonts, c, 3200, 400, 600, 'Rogue Keyboards Atlassian profile header');
	// Trello's lists fill the board from the top left, so the wordmark sits bottom right. The test board is
	// light so it can't be mistaken for the real one.
	const trello = (p, fill, label) => backdrop(fonts, p, fill, 2560, 1440, 440, 180, label);
	const trelloBoard = trello(onDark(c), c.navy, 'Rogue Keyboards Trello background');
	const trelloTest = trello(onLight(c), c.light, 'Rogue Keyboards Trello test background');
	const stream = {
		logo: streamLogo(c, true, 'Rogue Keyboards'),
		logoClear: streamLogo(c, false, 'Rogue Keyboards')
	};
	const scenes = {
		wordmarkOnDark: wordmark(fonts, onDark(c)),
		wordmarkOnLight: wordmark(fonts, onLight(c)),
		markOnDark: mark(onDark(c)),
		markOnLight: mark(onLight(c))
	};

	const files = new Map([['tokens.css', Buffer.from(tokensCSS(tokens))]]);

	const svgs = {
		'wordmark-on-dark.svg': scenes.wordmarkOnDark,
		'wordmark-on-light.svg': scenes.wordmarkOnLight,
		'mark-on-dark.svg': scenes.markOnDark,
		'mark-on-light.svg': scenes.markOnLight,
		'favicon.svg': favicon32(c),
		'discord-avatar.svg': discord,
		'twitch-banner.svg': twitch,
		'twitch-player-banner.svg': player,
		'atlassian-header.svg': atlassian,
		'trello-background.svg': trelloBoard,
		'trello-background-test.svg': trelloTest,
		'stream-logo.svg': stream.logo,
		'stream-logo-clear.svg': stream.logoClear
	};
	for (const [name, scene] of Object.entries(svgs)) {
		files.set(name, Buffer.from(svg(scene)));
	}

	const pngs = [
		['wordmark-on-dark.png', scenes.wordmarkOnDark, 1200],
		['wordmark-on-light.png', scenes.wordmarkOnLight, 1200],
		['mark-on-dark.png', scenes.markOnDark, 512],
		['mark-on-light.png', scenes.markOnLight, 512],
		['favicon-16.png', favicon16(c), 16],
		['favicon-32.png', favicon32(c), 32],
		['apple-touch-icon.png', appIcon, 180],
		['icon-192.png', appIcon, 192],
		['icon-512.png', appIcon, 512],
		['discord-avatar.png', discord, 1024],
		['twitch-banner.png', twitch, 1200],
		['twitch-player-banner.png', player, 1920],
		['atlassian-header.png', atlassian, 3200],
		['trello-background.png', trelloBoard, 2560],
		['trello-background-test.png', trelloTest, 2560],
		['stream-logo.png', stream.logo, LOGO.size],
		['stream-logo-clear.png', stream.logoClear, LOGO.size]
	];
	for (const [name, scene, px] of pngs) {
		files.set(name, encodePNG(render(scene, px)));
	}

	const favicon48 = encodePNG(render(favicon32(c), 48)); // only needed inside the .ico
	files.set(
		'favicon.ico',
		ico(files.get('favicon-16.png'), files.get('favicon-32.png'), favicon48)
	);

	files.set('fonts.css', Buffer.from(fontsCSS()));
	for (const [name, data] of webFonts) {
		files.set(`fonts/${name}`, data);
	}

	const wordmarkSVG = svg(scenes.wordmarkOnDark);
	const pages = new Map(
		[...pageTemplates].map(([name, template]) => [
			name,
			streamPage(`${STREAM_PAGES_DIR}/${name}`, template, c, wordmarkSVG, webFonts)
		])
	);

	return new Map([
		...[...files].map(([name, data]) => [`${DIST_DIR}/${name}`, data]),
		...[...pages].map(([name, html]) => [`${STREAM_DIST_DIR}/${name}`, Buffer.from(html)])
	]);
}

// Fills in an OBS page: the holding screens, the sound test intro or the noise suppression dock. Each
// has to work as a lone file, so the fonts and the wordmark go inside it.
function streamPage(path, template, c, wordmarkSVG, webFonts) {
	const font = (weight) => webFonts.get(`sora-latin-${weight}.woff2`).toString('base64');
	const values = {
		FONT: font(300),
		FONT_300: font(300),
		FONT_400: font(400),
		WORDMARK: wordmarkSVG.trim().replace(/ width="[^"]*" height="[^"]*"/, ''), // the page sizes it
		NAVY: c.navy,
		WHITE: c.white,
		AMBER: c.amber,
		MIST: c.mist
	};
	return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
		if (values[key] === undefined) {
			throw new Error(`${path}: unknown placeholder {{${key}}}`);
		}
		return values[key];
	});
}

// Declares the web fonts, with URLs relative to dist/fonts.css, so a bundler resolves them.
function fontsCSS() {
	const faces = WEB_FONTS.flatMap(({ family, file, weights }) =>
		weights.map(
			(weight) =>
				`@font-face {\n\tfont-family: '${family}';\n\tfont-style: normal;\n\tfont-display: swap;\n` +
				`\tfont-weight: ${weight};\n\tsrc: url('./fonts/${file}-latin-${weight}.woff2') format('woff2');\n}\n`
		)
	);
	return `/* Generated by \`mise run gen\`. Do not edit. Licensed under the SIL Open Font License; see fonts/. */\n${faces.join('\n')}`;
}

// Renders the tokens as CSS custom properties: theme tokens under their own names (--accent), logo
// colours prefixed (--logo-amber).
function tokensCSS({ logo, theme }) {
	const lines = (palette, prefix) =>
		palette.map(({ name, value }) => `\t--${prefix}${name}: ${value};\n`).join('');
	return (
		'/* Generated from tokens.json by `mise run gen`. Do not edit. */\n:root {\n' +
		`${lines(theme, '')}\n${lines(logo, 'logo-')}}\n`
	);
}
