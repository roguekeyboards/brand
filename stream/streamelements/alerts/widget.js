// Rogue Keyboards alerts, for a StreamElements custom widget. Shows one alert at a time from a queue:
// the card comes in, the mark spins once like a coin, the name types out behind the amber block cursor,
// holds, erases, and the card goes. Settings come from the widget's fields (fields.json).
let cfg = {
	duration: 7, // seconds each alert is on screen
	showMessages: true,
	currency: '$',
	minBits: 1,
	scale: 100,
	alignH: 'center', // start, center or end
	alignV: 'center',
	follows: true,
	subs: true,
	cheers: true,
	tips: true,
	raids: true
};

const stage = document.getElementById('stage');
const queue = [];
let running = false;

window.addEventListener('onWidgetLoad', (obj) => {
	cfg = { ...cfg, ...(obj.detail.fieldData || {}) };
	const root = document.documentElement.style;
	root.setProperty('--scale', String(Number(cfg.scale) / 100));
	root.setProperty('--align-h', cfg.alignH);
	root.setProperty('--align-v', cfg.alignV);
	// Scale towards the aligned corner, so a smaller alert still hugs it.
	const edge = { start: 'left', center: 'center', end: 'right' };
	const vEdge = { start: 'top', center: 'center', end: 'bottom' };
	root.setProperty('--origin', `${vEdge[cfg.alignV] || 'center'} ${edge[cfg.alignH] || 'center'}`);
});

window.addEventListener('onEventReceived', (obj) => {
	const alert = describe(obj.detail.listener, obj.detail.event || {});
	if (!alert) return;
	queue.push(alert);
	if (!running) run();
});

const plural = (n, word) => `${n} ${word}${Number(n) === 1 ? '' : 's'}`;
const TIERS = { 2000: 'tier 2', 3000: 'tier 3', prime: 'prime' };

// Turns a StreamElements event into the alert's label, name and optional message.
function describe(listener, e) {
	const name = e.name || '';
	const message = cfg.showMessages ? e.message || '' : '';
	switch (listener) {
		case 'follower-latest':
			return cfg.follows && { label: 'new follower', name };
		case 'subscriber-latest': {
			if (!cfg.subs || e.isCommunityGift) return null; // the bulk gift's own alert covers these
			const tier = TIERS[e.tier] ? ` · ${TIERS[e.tier]}` : '';
			if (e.bulkGifted)
				return { label: `gifted ${plural(e.amount, 'sub')}`, name: e.sender || name };
			if (e.gifted) return { label: `gift sub from ${e.sender || 'someone'}${tier}`, name };
			if (Number(e.amount) > 1)
				return { label: `resubscribed · ${plural(e.amount, 'month')}${tier}`, name, message };
			return { label: `new subscriber${tier}`, name, message };
		}
		case 'cheer-latest':
			if (!cfg.cheers || Number(e.amount) < Number(cfg.minBits)) return null;
			return { label: `cheered ${plural(e.amount, 'bit')}`, name, message };
		case 'tip-latest':
			return (
				cfg.tips && { label: `tipped ${cfg.currency}${Number(e.amount).toFixed(2)}`, name, message }
			);
		case 'raid-latest':
			return cfg.raids && { label: `raiding with ${plural(e.amount, 'viewer')}`, name };
		default:
			return null;
	}
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function run() {
	running = true;
	while (queue.length) {
		// One alert going wrong mustn't stop the queue, or every alert after it would be lost.
		try {
			await show(queue.shift());
		} catch (err) {
			console.error('alert failed:', err);
		}
		await wait(500);
	}
	running = false;
}

async function show({ label, name, message }) {
	await document.fonts.ready;
	const card = build(label, message);
	const typed = card.querySelector('.typed');
	const cursor = card.querySelector('.cursor');
	const line = card.querySelector('.line');
	stage.replaceChildren(card);

	// Size the line for the finished name first, so typing doesn't make the card grow.
	typed.textContent = name;
	line.style.width = `${line.offsetWidth}px`;
	typed.textContent = '';

	const total = Math.max(3, Number(cfg.duration)) * 1000;
	const start = performance.now();
	setTimeout(() => spin(card.querySelector('.spin')), 200);

	await wait(520);
	cursor.classList.remove('blink');
	for (const ch of name) {
		typed.textContent += ch;
		await wait(ch === ' ' ? 180 : 55 + Math.random() * 75); // uneven, like a person typing
	}
	cursor.classList.add('blink');

	const erase = name.length * 30;
	await wait(Math.max(800, total - (performance.now() - start) - erase - 380));
	cursor.classList.remove('blink');
	while (typed.textContent) {
		typed.textContent = typed.textContent.slice(0, -1);
		await wait(30);
	}
	card.classList.add('out');
	await wait(380);
	card.remove();
}

// The mark from the brand repo (dist/mark-on-dark.svg), with its ring and dots grouped so they spin together.
const MARK = `<svg class="mark" viewBox="0 0 92 92" aria-hidden="true"><g class="spin">
<path fill="#f4f5f7" d="M92 46 C92 71.41 71.41 92 46 92 C20.59 92 0 71.41 0 46 C0 20.59 20.59 0 46 0 C71.41 0 92 20.59 92 46 Z M86.5 46 C86.5 23.63 68.37 5.5 46 5.5 C23.63 5.5 5.5 23.63 5.5 46 C5.5 68.37 23.63 86.5 46 86.5 C68.37 86.5 86.5 68.37 86.5 46 Z"/>
<circle cx="46" cy="36" r="7" fill="#e8a33d"/><circle cx="28" cy="56" r="7" fill="#f4f5f7"/><circle cx="46" cy="56" r="7" fill="#f4f5f7"/><circle cx="64" cy="56" r="7" fill="#f4f5f7"/>
</g></svg>`;

// Viewer-supplied text (label, message) only ever goes in through textContent.
function build(label, message) {
	const card = document.createElement('div');
	card.className = 'alert';
	card.innerHTML = `${MARK}<div class="copy"><div class="label"></div>
<div class="line"><span class="typed"></span><span class="cursor blink"></span></div><div class="detail"></div></div>`;
	card.querySelector('.label').textContent = label;
	card.querySelector('.detail').textContent = message || '';
	return card;
}

// Spins the mark once around its vertical axis, flat like a coin, as the holding screen's o does.
const SPIN_MS = 1400;
const AXIS = 46;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
function spin(g) {
	const t0 = performance.now();
	(function frame(now) {
		const t = Math.min((now - t0) / SPIN_MS, 1);
		const sx = Math.cos(ease(t) * 2 * Math.PI);
		g.setAttribute('transform', `translate(${AXIS} 0) scale(${sx} 1) translate(${-AXIS} 0)`);
		if (t < 1 && g.isConnected) requestAnimationFrame(frame);
		else g.removeAttribute('transform');
	})(t0);
}
