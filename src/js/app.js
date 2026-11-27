'use strict';

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------
const settings = {
	sizes: [256, 512, 1024, 2048],
	levels: ['L', 'M', 'Q', 'H'],
	defaults: { size: 1024, ecl: 'M', fg: '#000000', bg: '#ffffff' },
	margin: 4,               // quiet zone in modules, as required by the standard
	debounceMs: 120,
	minContrast: 3,          // below this ratio many phone cameras fail to read the code
	historyMax: 8,
	historyKey: 'qr-history',
	prefsKey: 'qr-prefs',
	thumbSize: 152,
};

// ---------------------------------------------------------------------------
// Language: Italian if the browser is in Italian, English otherwise
// ---------------------------------------------------------------------------
const messages = {
	en: {
		docTitle: 'QR code generator',
		docDescription: 'Make a QR code from a link or text, choose size, colours and error correction, and download it as PNG or SVG. Everything happens in your browser.',
		title: 'QR code generator',
		intro: 'Type a link or some text and the code updates as you write. Nothing leaves your browser.',
		contentLabel: 'Text or link',
		clearText: 'Clear',
		placeholder: 'https://example.com',
		bytes: (n, max) => `${n} / ${max} bytes`,
		previewTitle: 'Preview',
		canvasLabel: 'QR code preview',
		canvasLabelFor: (text) => `QR code for “${text}”`,
		emptyPreview: 'Your QR code will appear here.',
		specVersion: 'Version',
		specModules: 'Modules',
		specLevel: 'Level',
		specPixels: 'Pixels',
		downloadPng: 'Download PNG',
		downloadSvg: 'Download SVG',
		copyImage: 'Copy image',
		copied: 'Image copied. Paste it wherever you need it.',
		copyFailed: 'The browser did not allow copying. Download the PNG instead.',
		downloaded: (name) => `Saved as ${name}`,
		settingsTitle: 'Settings',
		sizeLabel: 'Image size',
		sizeHint: 'Pixels per side of the PNG. The SVG scales to any size.',
		eclLabel: 'Error correction',
		eclHints: {
			L: 'L recovers 7% of a damaged code. Smallest code, fine for screens.',
			M: 'M recovers 15%. A good choice for most uses.',
			Q: 'Q recovers 25%. For stickers and surfaces that get scratched.',
			H: 'H recovers 30%. For outdoor prints or a logo placed on top.',
		},
		colorsLabel: 'Colours',
		fgLabel: 'Code',
		bgLabel: 'Background',
		presetsLabel: 'Ready-made colours',
		presetBlack: 'Black',
		presetBlue: 'Blue ink',
		presetGreen: 'Forest',
		presetRed: 'Brick',
		lowContrast: 'These colours are too close: many phones won’t read the code. Make the code darker or the background lighter.',
		inverted: 'The code is lighter than the background. Some readers can’t scan inverted codes: swap the two colours if you can.',
		tooLong: (n, max, level) => `The text is too long: ${n} bytes, the limit at level ${level} is ${max}. Shorten it or choose a lower level.`,
		historyTitle: 'Recent codes',
		clearHistory: 'Clear history',
		historyEmpty: 'The codes you download or copy are kept here, only in this browser.',
		loadEntry: (text) => `Load “${text}”`,
		deleteEntry: (text) => `Delete “${text}” from recent codes`,
		storageOff: 'Your browser isn’t saving data: recent codes will be lost when you close the page.',
		privacy: 'The QR code is made in your browser: what you type is never sent anywhere.',
		builtBy: 'Built by',
		source: 'Source code',
	},
	it: {
		docTitle: 'Generatore di QR code',
		docDescription: 'Crea un QR code da un link o da un testo, scegli dimensione, colori e correzione degli errori e scaricalo in PNG o SVG. Tutto avviene nel tuo browser.',
		title: 'Generatore di QR code',
		intro: 'Scrivi un link o un testo: il codice si aggiorna mentre scrivi. Niente esce dal tuo browser.',
		contentLabel: 'Testo o link',
		clearText: 'Cancella',
		placeholder: 'https://esempio.it',
		bytes: (n, max) => `${n} / ${max} byte`,
		previewTitle: 'Anteprima',
		canvasLabel: 'Anteprima del QR code',
		canvasLabelFor: (text) => `QR code per “${text}”`,
		emptyPreview: 'Qui comparirà il tuo QR code.',
		specVersion: 'Versione',
		specModules: 'Moduli',
		specLevel: 'Livello',
		specPixels: 'Pixel',
		downloadPng: 'Scarica PNG',
		downloadSvg: 'Scarica SVG',
		copyImage: 'Copia immagine',
		copied: 'Immagine copiata. Incollala dove ti serve.',
		copyFailed: 'Il browser non ha permesso la copia. Scarica il PNG.',
		downloaded: (name) => `Salvato come ${name}`,
		settingsTitle: 'Impostazioni',
		sizeLabel: 'Dimensione immagine',
		sizeHint: 'Pixel per lato del PNG. L’SVG si adatta a qualsiasi dimensione.',
		eclLabel: 'Correzione degli errori',
		eclHints: {
			L: 'L recupera il 7% di un codice rovinato. Codice più piccolo, va bene per gli schermi.',
			M: 'M recupera il 15%. Adatto alla maggior parte degli usi.',
			Q: 'Q recupera il 25%. Per adesivi e superfici che si graffiano.',
			H: 'H recupera il 30%. Per stampe all’aperto o con un logo sopra.',
		},
		colorsLabel: 'Colori',
		fgLabel: 'Codice',
		bgLabel: 'Sfondo',
		presetsLabel: 'Colori pronti',
		presetBlack: 'Nero',
		presetBlue: 'Inchiostro blu',
		presetGreen: 'Bosco',
		presetRed: 'Mattone',
		lowContrast: 'Colori troppo simili: molti telefoni non leggeranno il codice. Scurisci il codice o schiarisci lo sfondo.',
		inverted: 'Il codice è più chiaro dello sfondo. Alcuni lettori non leggono i codici invertiti: se puoi, scambia i due colori.',
		tooLong: (n, max, level) => `Il testo è troppo lungo: ${n} byte, il limite con il livello ${level} è ${max}. Accorcialo o scegli un livello più basso.`,
		historyTitle: 'Codici recenti',
		clearHistory: 'Svuota cronologia',
		historyEmpty: 'Qui trovi i codici che scarichi o copi, salvati solo in questo browser.',
		loadEntry: (text) => `Carica “${text}”`,
		deleteEntry: (text) => `Elimina “${text}” dai codici recenti`,
		storageOff: 'Il browser non sta salvando i dati: i codici recenti andranno persi chiudendo la pagina.',
		privacy: 'Il QR code viene creato nel tuo browser: quello che scrivi non viene inviato da nessuna parte.',
		builtBy: 'Realizzato da',
		source: 'Codice sorgente',
	},
};

const browserLang = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
const lang = browserLang.toLowerCase().startsWith('it') ? 'it' : 'en';
const t = messages[lang];

// ---------------------------------------------------------------------------
// Elements
// ---------------------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const elements = {
	text: $('qrText'),
	clearText: $('clearText'),
	byteCount: $('byteCount'),
	formError: $('formError'),
	label: $('label'),
	canvas: $('qrCanvas'),
	specVersion: $('specVersion'),
	specModules: $('specModules'),
	specLevel: $('specLevel'),
	specPixels: $('specPixels'),
	colorWarning: $('colorWarning'),
	downloadPng: $('downloadPng'),
	downloadSvg: $('downloadSvg'),
	copyImage: $('copyImage'),
	actionStatus: $('actionStatus'),
	sizeBtns: document.querySelectorAll('[data-size]'),
	eclBtns: document.querySelectorAll('[data-ecl]'),
	eclHint: $('eclHint'),
	fg: $('fgColor'),
	bg: $('bgColor'),
	fgHex: $('fgHex'),
	bgHex: $('bgHex'),
	presetBtns: document.querySelectorAll('.preset'),
	historyTitle: $('historyTitle'),
	historyList: $('historyList'),
	historyEmpty: $('historyEmpty'),
	clearHistory: $('clearHistory'),
	storageWarning: $('storageWarning'),
};

// ---------------------------------------------------------------------------
// Storage: every access can throw (private mode, blocked site data)
// ---------------------------------------------------------------------------
const storage = {
	read(key, fallback) {
		try {
			const raw = localStorage.getItem(key);
			return raw ? JSON.parse(raw) : fallback;
		} catch (e) {
			return fallback;
		}
	},
	write(key, value) {
		try {
			localStorage.setItem(key, JSON.stringify(value));
			return true;
		} catch (e) {
			elements.storageWarning.textContent = t.storageOff;
			elements.storageWarning.hidden = false;
			return false;
		}
	},
};

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------
const HEX = /^#[0-9a-f]{6}$/i;

function loadPrefs() {
	const saved = storage.read(settings.prefsKey, {}) || {};
	const d = settings.defaults;
	return {
		size: settings.sizes.includes(saved.size) ? saved.size : d.size,
		ecl: settings.levels.includes(saved.ecl) ? saved.ecl : d.ecl,
		fg: HEX.test(saved.fg) ? saved.fg.toLowerCase() : d.fg,
		bg: HEX.test(saved.bg) ? saved.bg.toLowerCase() : d.bg,
	};
}

const state = { ...loadPrefs(), text: '', qr: null };
let debounceTimer = null;
let statusTimer = null;

function savePrefs() {
	storage.write(settings.prefsKey, { size: state.size, ecl: state.ecl, fg: state.fg, bg: state.bg });
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const encoder = new TextEncoder();
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function shorten(text, max) {
	const oneLine = text.replace(/\s+/g, ' ').trim();
	return oneLine.length > max ? oneLine.slice(0, max - 1) + '…' : oneLine;
}

// "https://www.esempio.it/menu?x=1" → "qr-esempio-it-menu-x-1.png"
function fileName(text, ext) {
	const slug = text
		.replace(/^[a-z][a-z0-9+.-]*:\/\/(www\.)?/i, '')
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 40)
		.replace(/-+$/, '');
	return `qr-${slug || 'code'}.${ext}`;
}

// WCAG relative luminance and contrast ratio
function luminance(hex) {
	const channel = (i) => {
		const v = parseInt(hex.slice(i, i + 2), 16) / 255;
		return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
	};
	return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a, b) {
	const la = luminance(a);
	const lb = luminance(b);
	return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function setStatus(message) {
	clearTimeout(statusTimer);
	elements.actionStatus.textContent = message;
	statusTimer = setTimeout(() => {
		elements.actionStatus.textContent = '';
	}, 5000);
}

function saveBlob(blob, name) {
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;
	link.download = name;
	document.body.appendChild(link);
	link.click();
	link.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
	setStatus(t.downloaded(name));
}

function focusHeading(el) {
	el.setAttribute('tabindex', '-1');
	el.focus();
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
function applyTranslations() {
	document.documentElement.lang = lang;
	document.title = t.docTitle;
	document.querySelectorAll('[data-i18n]').forEach((el) => {
		const value = t[el.dataset.i18n];
		if (typeof value === 'string') el.textContent = value;
	});
	document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
		el.placeholder = t[el.dataset.i18nPlaceholder];
	});
	document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
		el.setAttribute('aria-label', t[el.dataset.i18nAriaLabel]);
	});
	document.querySelectorAll('[data-i18n-content]').forEach((el) => {
		el.setAttribute('content', t[el.dataset.i18nContent]);
	});
}

function syncControls() {
	elements.sizeBtns.forEach((btn) => btn.setAttribute('aria-pressed', String(Number(btn.dataset.size) === state.size)));
	elements.eclBtns.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.ecl === state.ecl)));
	elements.eclHint.textContent = t.eclHints[state.ecl];
	elements.fg.value = state.fg;
	elements.bg.value = state.bg;
	elements.fgHex.textContent = state.fg.toUpperCase();
	elements.bgHex.textContent = state.bg.toUpperCase();
	elements.presetBtns.forEach((btn) => {
		btn.style.setProperty('--fg', btn.dataset.fg);
		btn.style.setProperty('--bg', btn.dataset.bg);
		const active = btn.dataset.fg.toLowerCase() === state.fg && btn.dataset.bg.toLowerCase() === state.bg;
		btn.setAttribute('aria-pressed', String(active));
	});
}

function renderColorWarning() {
	let message = '';
	if (contrast(state.fg, state.bg) < settings.minContrast) message = t.lowContrast;
	else if (luminance(state.fg) > luminance(state.bg)) message = t.inverted;
	elements.colorWarning.textContent = message;
	elements.colorWarning.hidden = !message;
}

function setActionsEnabled(enabled) {
	elements.downloadPng.disabled = !enabled;
	elements.downloadSvg.disabled = !enabled;
	elements.copyImage.disabled = !enabled;
}

function showEmpty() {
	state.qr = null;
	elements.label.classList.add('is-empty');
	elements.label.classList.remove('is-printing');
	elements.canvas.setAttribute('aria-label', t.canvasLabel);
	[elements.specVersion, elements.specModules, elements.specLevel, elements.specPixels].forEach((el) => {
		el.textContent = '–';
	});
	setActionsEnabled(false);
}

function render() {
	clearTimeout(debounceTimer);
	const text = state.text;
	const bytes = encoder.encode(text).length;
	const max = QRCode.getCapacity(QRCode.MAX_VERSION, QRCode.ECL[state.ecl]);
	elements.byteCount.textContent = t.bytes(bytes, max);
	elements.clearText.hidden = text.length === 0;
	renderColorWarning();

	elements.formError.hidden = true;
	elements.text.removeAttribute('aria-invalid');

	if (!text.trim()) {
		showEmpty();
		return;
	}

	let qr;
	try {
		qr = QRCode.generate(text, { ecl: QRCode.ECL[state.ecl] });
	} catch (err) {
		if (err && err.code === 'DATA_TOO_LONG') {
			elements.formError.textContent = t.tooLong(err.bytes, err.max, state.ecl);
			elements.formError.hidden = false;
			elements.text.setAttribute('aria-invalid', 'true');
			showEmpty();
			return;
		}
		throw err;
	}

	const wasEmpty = state.qr === null;
	state.qr = qr;
	QRCode.renderToCanvas(qr, elements.canvas, { size: state.size, margin: settings.margin, foreground: state.fg, background: state.bg });
	elements.canvas.setAttribute('aria-label', t.canvasLabelFor(shorten(text, 80)));
	elements.label.classList.remove('is-empty');

	// The print animation plays only when a code appears, not on every keystroke.
	if (wasEmpty && !reducedMotion()) {
		elements.label.classList.remove('is-printing');
		void elements.label.offsetWidth;
		elements.label.classList.add('is-printing');
	}

	elements.specVersion.textContent = String(qr.version);
	elements.specModules.textContent = `${qr.size}×${qr.size}`;
	elements.specLevel.textContent = state.ecl;
	elements.specPixels.textContent = String(state.size);
	setActionsEnabled(true);
}

function scheduleRender() {
	clearTimeout(debounceTimer);
	debounceTimer = setTimeout(render, settings.debounceMs);
}

// ---------------------------------------------------------------------------
// History (only the settings are stored; thumbnails are redrawn on load)
// ---------------------------------------------------------------------------
function readHistory() {
	const list = storage.read(settings.historyKey, []);
	if (!Array.isArray(list)) return [];
	return list.filter((e) => e && typeof e.text === 'string' && e.text && settings.levels.includes(e.ecl) && HEX.test(e.fg) && HEX.test(e.bg));
}

function addToHistory() {
	const entry = { text: state.text, ecl: state.ecl, size: state.size, fg: state.fg, bg: state.bg };
	const same = (e) => e.text === entry.text && e.ecl === entry.ecl && e.fg === entry.fg && e.bg === entry.bg;
	const list = [entry, ...readHistory().filter((e) => !same(e))].slice(0, settings.historyMax);
	storage.write(settings.historyKey, list);
	renderHistory();
}

function renderHistory() {
	const list = readHistory();
	elements.historyList.replaceChildren();
	elements.historyEmpty.hidden = list.length > 0;
	elements.clearHistory.hidden = list.length === 0;

	list.forEach((entry, index) => {
		const thumb = document.createElement('canvas');
		thumb.setAttribute('aria-hidden', 'true');
		try {
			const qr = QRCode.generate(entry.text, { ecl: QRCode.ECL[entry.ecl] });
			QRCode.renderToCanvas(qr, thumb, { size: settings.thumbSize, margin: 2, foreground: entry.fg, background: entry.bg });
		} catch (e) {
			return; // an entry that no longer encodes is skipped
		}

		const short = shorten(entry.text, 60);
		const item = document.createElement('li');
		item.className = 'history-item';

		const load = document.createElement('button');
		load.type = 'button';
		load.className = 'history-load';
		load.setAttribute('aria-label', t.loadEntry(short));
		load.title = entry.text;

		const caption = document.createElement('span');
		caption.className = 'history-text';
		caption.textContent = short;

		load.append(thumb, caption);
		load.addEventListener('click', () => loadEntry(entry));

		const del = document.createElement('button');
		del.type = 'button';
		del.className = 'history-delete';
		del.setAttribute('aria-label', t.deleteEntry(short));
		del.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
		del.addEventListener('click', () => deleteEntry(index));

		item.append(load, del);
		elements.historyList.append(item);
	});
}

function loadEntry(entry) {
	Object.assign(state, {
		text: entry.text,
		ecl: entry.ecl,
		size: settings.sizes.includes(entry.size) ? entry.size : state.size,
		fg: entry.fg.toLowerCase(),
		bg: entry.bg.toLowerCase(),
	});
	elements.text.value = entry.text;
	savePrefs();
	syncControls();
	render();
	elements.text.focus({ preventScroll: true });
	elements.label.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' });
}

function deleteEntry(index) {
	const list = readHistory();
	list.splice(index, 1);
	storage.write(settings.historyKey, list);
	renderHistory();
	// Keep keyboard focus inside the list, or move it to the heading once the list is empty.
	const buttons = elements.historyList.querySelectorAll('.history-load');
	const next = buttons[Math.min(index, buttons.length - 1)];
	if (next) next.focus();
	else focusHeading(elements.historyTitle);
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------
function downloadPng() {
	if (!state.qr) return;
	const name = fileName(state.text, 'png');
	elements.canvas.toBlob((blob) => {
		if (!blob) return;
		saveBlob(blob, name);
		addToHistory();
	}, 'image/png');
}

function downloadSvg() {
	if (!state.qr) return;
	const svg = QRCode.toSVG(state.qr, { size: state.size, margin: settings.margin, foreground: state.fg, background: state.bg });
	saveBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), fileName(state.text, 'svg'));
	addToHistory();
}

async function copyImage() {
	if (!state.qr) return;
	try {
		// The blob is passed as a promise so Safari keeps the click as the user gesture.
		const blob = new Promise((resolve, reject) => {
			elements.canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('empty canvas'))), 'image/png');
		});
		await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
		setStatus(t.copied);
		addToHistory();
	} catch (e) {
		setStatus(t.copyFailed);
	}
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------
function bindEvents() {
	elements.text.addEventListener('input', () => {
		state.text = elements.text.value;
		scheduleRender();
	});

	elements.clearText.addEventListener('click', () => {
		elements.text.value = '';
		state.text = '';
		render();
		elements.text.focus();
	});

	elements.sizeBtns.forEach((btn) => btn.addEventListener('click', () => {
		state.size = Number(btn.dataset.size);
		savePrefs();
		syncControls();
		render();
	}));

	elements.eclBtns.forEach((btn) => btn.addEventListener('click', () => {
		state.ecl = btn.dataset.ecl;
		savePrefs();
		syncControls();
		render();
	}));

	const onColor = () => {
		state.fg = elements.fg.value.toLowerCase();
		state.bg = elements.bg.value.toLowerCase();
		savePrefs();
		syncControls();
		render();
	};
	elements.fg.addEventListener('input', onColor);
	elements.bg.addEventListener('input', onColor);

	elements.presetBtns.forEach((btn) => btn.addEventListener('click', () => {
		elements.fg.value = btn.dataset.fg.toLowerCase();
		elements.bg.value = btn.dataset.bg.toLowerCase();
		onColor();
	}));

	elements.downloadPng.addEventListener('click', downloadPng);
	elements.downloadSvg.addEventListener('click', downloadSvg);
	elements.copyImage.addEventListener('click', copyImage);

	elements.clearHistory.addEventListener('click', () => {
		storage.write(settings.historyKey, []);
		renderHistory();
		focusHeading(elements.historyTitle);
	});
}

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
function init() {
	applyTranslations();

	// Copying images needs the async Clipboard API in a secure context.
	const canCopy = window.isSecureContext && navigator.clipboard && typeof navigator.clipboard.write === 'function' && typeof ClipboardItem === 'function';
	elements.copyImage.hidden = !canCopy;
	if (!canCopy) elements.downloadSvg.classList.add('col-span-2');

	// Prefill from the address: ?text=…, ?url=… or ?q=…
	const params = new URLSearchParams(location.search);
	const prefill = params.get('text') || params.get('url') || params.get('q') || '';
	elements.text.value = prefill;
	state.text = prefill;

	syncControls();
	bindEvents();
	render();
	renderHistory();
}

init();
