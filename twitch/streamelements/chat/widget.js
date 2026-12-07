// Rogue Keyboards chat box, for a StreamElements custom widget.
// Settings come from the widget's fields (fields.json); defaults below match them.
let cfg = {
	maxMessages: 8,
	hideAfter: 0, // seconds; 0 keeps messages until they scroll off
	fontSize: 24,
	cardOpacity: 88,
	hideCommands: true,
	ignoredUsers: 'streamelements,nightbot',
	showBadges: true,
	twitchNameColors: false
};
let ignored = new Set();
const chat = document.getElementById('chat');

window.addEventListener('onWidgetLoad', (obj) => {
	cfg = { ...cfg, ...(obj.detail.fieldData || {}) };
	ignored = new Set(
		String(cfg.ignoredUsers)
			.split(',')
			.map((s) => s.trim().toLowerCase())
			.filter(Boolean)
	);
	const root = document.documentElement.style;
	root.setProperty('--font-size', `${Number(cfg.fontSize)}px`);
	root.setProperty('--card-opacity', String(Number(cfg.cardOpacity) / 100));
});

window.addEventListener('onEventReceived', (obj) => {
	const { listener, event } = obj.detail;
	if (listener === 'message') addMessage(event.data);
	else if (listener === 'delete-message') removeWhere((el) => el.dataset.msgId === event.msgId);
	else if (listener === 'delete-messages') removeWhere((el) => el.dataset.userId === event.userId);
});

function addMessage(data) {
	if (!data) return;
	const text = String(data.text || '');
	if (cfg.hideCommands && text.startsWith('!')) return;
	if (ignored.has(String(data.nick || data.displayName || '').toLowerCase())) return;

	// /me messages can arrive wrapped as \u0001ACTION ...\u0001, or flagged with isAction.
	const ACTION = '\u0001ACTION ';
	const wrapped = text.startsWith(ACTION);
	const action = wrapped || data.isAction;
	let body = wrapped ? text.slice(ACTION.length) : text;
	if (body.endsWith('\u0001')) body = body.slice(0, -1);
	const badges = data.badges || [];

	const msg = document.createElement('div');
	msg.className = 'msg';
	if (action) msg.classList.add('action');
	if (badges.some((b) => b.type === 'broadcaster')) msg.classList.add('broadcaster');
	msg.dataset.msgId = data.msgId || '';
	msg.dataset.userId = data.userId || '';

	const meta = document.createElement('div');
	meta.className = 'meta';
	if (cfg.showBadges) {
		for (const b of badges) {
			if (!b.url) continue;
			const img = document.createElement('img');
			img.className = 'badge';
			img.src = b.url;
			img.alt = '';
			meta.append(img);
		}
	}
	const name = document.createElement('span');
	name.className = 'name';
	name.textContent = data.displayName || data.nick || '';
	if (cfg.twitchNameColors && data.displayColor) name.style.color = data.displayColor;
	meta.append(name);

	const line = document.createElement('div');
	line.className = 'text';
	line.append(...renderText(body, data.emotes || []));

	msg.append(meta, line);
	chat.append(msg);

	// Keep only the newest messages; the rest have already slid under the fade.
	const all = chat.querySelectorAll('.msg:not(.out)');
	for (let i = 0; i < all.length - Number(cfg.maxMessages); i++) all[i].remove();

	if (Number(cfg.hideAfter) > 0) setTimeout(() => fadeOut(msg), Number(cfg.hideAfter) * 1000);
}

// Builds the message as text nodes and emote images, never as HTML, so chat can't inject markup.
function renderText(text, emotes) {
	const byName = new Map();
	for (const e of emotes) {
		const url = e.urls && (e.urls['4'] || e.urls['2'] || e.urls['1']);
		if (e.name && url) byName.set(e.name, url);
	}
	const out = [];
	let run = '';
	for (const part of text.split(/(\s+)/)) {
		const url = byName.get(part);
		if (!url) {
			run += part;
			continue;
		}
		if (run) out.push(document.createTextNode(run));
		run = '';
		const img = document.createElement('img');
		img.className = 'emote';
		img.src = url;
		img.alt = part;
		out.push(img);
	}
	if (run) out.push(document.createTextNode(run));
	return out;
}

function fadeOut(el) {
	if (!el.isConnected || el.classList.contains('out')) return;
	el.classList.add('out');
	el.addEventListener('animationend', () => el.remove(), { once: true });
}

function removeWhere(test) {
	for (const el of chat.querySelectorAll('.msg')) if (test(el)) el.remove();
}
