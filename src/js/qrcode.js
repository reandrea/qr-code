/**
 * QR code encoder (ISO/IEC 18004), plain JavaScript, no dependencies.
 *
 * - Byte mode with UTF-8, versions 1-40, error correction levels L, M, Q, H
 * - Reed-Solomon error correction over GF(256)
 * - All 8 mask patterns, picked with the penalty rules of the standard
 * - Pixel-snapped canvas rendering and compact SVG output
 *
 * Block structure is derived from two small tables plus the raw module count of each version,
 * so the codeword totals cannot drift out of sync. Verified by test/qrcode.test.js, which decodes
 * every version and level with an independent reader (jsQR).
 *
 * @license MIT
 */
const QRCode = (function () {
	'use strict';

	// Error correction levels, valued as their 2-bit format indicator.
	const ECL = { L: 1, M: 0, Q: 3, H: 2 };
	const ECL_INDEX = { 1: 0, 0: 1, 3: 2, 2: 3 }; // format value → table row (L, M, Q, H)

	// ISO/IEC 18004 Table 9, indexed [level][version]. Index 0 is unused.
	const ECC_CODEWORDS_PER_BLOCK = [
		[-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
		[-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
		[-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
		[-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
	];
	const NUM_ECC_BLOCKS = [
		[-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
		[-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
		[-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
		[-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
	];

	const MIN_VERSION = 1;
	const MAX_VERSION = 40;

	// ─── Version geometry ─────────────────────────────────────────
	function sizeOf(version) {
		return version * 4 + 17;
	}

	// Modules left for data + ECC once function patterns are excluded.
	function rawDataModules(version) {
		let result = (16 * version + 128) * version + 64;
		if (version >= 2) {
			const numAlign = Math.floor(version / 7) + 2;
			result -= (25 * numAlign - 10) * numAlign - 55;
			if (version >= 7) result -= 36;
		}
		return result;
	}

	function totalCodewords(version) {
		return Math.floor(rawDataModules(version) / 8);
	}

	function dataCodewords(version, eclIdx) {
		return totalCodewords(version) - ECC_CODEWORDS_PER_BLOCK[eclIdx][version] * NUM_ECC_BLOCKS[eclIdx][version];
	}

	function charCountBits(version) {
		return version <= 9 ? 8 : 16;
	}

	function alignmentPositions(version) {
		if (version === 1) return [];
		const numAlign = Math.floor(version / 7) + 2;
		const step = Math.floor((version * 8 + numAlign * 3 + 5) / (numAlign * 4 - 4)) * 2;
		const result = [6];
		for (let pos = sizeOf(version) - 7; result.length < numAlign; pos -= step) result.splice(1, 0, pos);
		return result;
	}

	function eclIndex(ecl) {
		const idx = ECL_INDEX[ecl];
		if (idx === undefined) throw new RangeError('Unknown error correction level');
		return idx;
	}

	/** Maximum number of UTF-8 bytes that fit in the given version at the given level. */
	function getCapacity(version, ecl) {
		const bits = dataCodewords(version, eclIndex(ecl)) * 8 - 4 - charCountBits(version);
		return Math.floor(bits / 8);
	}

	// ─── Reed-Solomon over GF(2^8), polynomial 0x11d ──────────────
	const EXP = new Uint8Array(512);
	const LOG = new Uint8Array(256);
	(function () {
		let x = 1;
		for (let i = 0; i < 255; i++) {
			EXP[i] = x;
			LOG[x] = i;
			x <<= 1;
			if (x & 0x100) x ^= 0x11d;
		}
		for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
	})();

	function gfMul(a, b) {
		return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
	}

	const generatorCache = {};
	function rsGenerator(degree) {
		if (generatorCache[degree]) return generatorCache[degree];
		let g = [1];
		for (let i = 0; i < degree; i++) {
			const next = new Array(g.length + 1).fill(0);
			for (let j = 0; j < g.length; j++) {
				next[j] ^= g[j];
				next[j + 1] ^= gfMul(g[j], EXP[i]);
			}
			g = next;
		}
		generatorCache[degree] = g;
		return g;
	}

	function rsRemainder(data, degree) {
		const gen = rsGenerator(degree);
		const buf = data.concat(new Array(degree).fill(0));
		for (let i = 0; i < data.length; i++) {
			const coef = buf[i];
			if (coef === 0) continue;
			for (let j = 1; j < gen.length; j++) buf[i + j] ^= gfMul(gen[j], coef);
		}
		return buf.slice(data.length);
	}

	// ─── Data encoding ────────────────────────────────────────────
	function toUTF8(text) {
		return Array.from(new TextEncoder().encode(String(text)));
	}

	function buildDataCodewords(bytes, version, eclIdx) {
		const capacityBits = dataCodewords(version, eclIdx) * 8;
		const bits = [];
		const push = (value, length) => {
			for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
		};

		push(0b0100, 4); // byte mode
		push(bytes.length, charCountBits(version));
		bytes.forEach((b) => push(b, 8));
		push(0, Math.min(4, capacityBits - bits.length)); // terminator
		while (bits.length % 8 !== 0) bits.push(0);
		for (let pad = 0xec; bits.length < capacityBits; pad ^= 0xec ^ 0x11) push(pad, 8);

		const codewords = [];
		for (let i = 0; i < bits.length; i += 8) {
			let byte = 0;
			for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
			codewords.push(byte);
		}
		return codewords;
	}

	// Split into blocks, append ECC to each, then interleave as the standard requires.
	function addEccAndInterleave(data, version, eclIdx) {
		const numBlocks = NUM_ECC_BLOCKS[eclIdx][version];
		const eccLen = ECC_CODEWORDS_PER_BLOCK[eclIdx][version];
		const raw = totalCodewords(version);
		const numShort = numBlocks - (raw % numBlocks);
		const shortLen = Math.floor(raw / numBlocks); // data + ECC of a short block

		const blocks = [];
		for (let i = 0, k = 0; i < numBlocks; i++) {
			const dataLen = shortLen - eccLen + (i < numShort ? 0 : 1);
			const chunk = data.slice(k, k + dataLen);
			k += dataLen;
			blocks.push({ data: chunk, ecc: rsRemainder(chunk, eccLen) });
		}

		const result = [];
		const maxData = shortLen - eccLen + 1;
		for (let i = 0; i < maxData; i++) {
			blocks.forEach((b) => {
				if (i < b.data.length) result.push(b.data[i]);
			});
		}
		for (let i = 0; i < eccLen; i++) blocks.forEach((b) => result.push(b.ecc[i]));
		return result;
	}

	// ─── Matrix construction ──────────────────────────────────────
	function createGrid(size, value) {
		const grid = [];
		for (let r = 0; r < size; r++) grid.push(new Array(size).fill(value));
		return grid;
	}

	function drawFunctionPatterns(version) {
		const size = sizeOf(version);
		const modules = createGrid(size, 0);
		const isFunction = createGrid(size, false);
		const set = (r, c, dark) => {
			modules[r][c] = dark ? 1 : 0;
			isFunction[r][c] = true;
		};

		// Timing patterns
		for (let i = 0; i < size; i++) {
			set(6, i, i % 2 === 0);
			set(i, 6, i % 2 === 0);
		}

		// Finder patterns with their separators
		[[3, 3], [3, size - 4], [size - 4, 3]].forEach(([cr, cc]) => {
			for (let dr = -4; dr <= 4; dr++) {
				for (let dc = -4; dc <= 4; dc++) {
					const r = cr + dr;
					const c = cc + dc;
					if (r < 0 || r >= size || c < 0 || c >= size) continue;
					const dist = Math.max(Math.abs(dr), Math.abs(dc));
					set(r, c, dist !== 2 && dist !== 4);
				}
			}
		});

		// Alignment patterns (skipping the three that would overlap finders)
		const align = alignmentPositions(version);
		const last = align.length - 1;
		align.forEach((r, i) => {
			align.forEach((c, j) => {
				if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
				for (let dr = -2; dr <= 2; dr++) {
					for (let dc = -2; dc <= 2; dc++) set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
				}
			});
		});

		// Reserve format areas (real bits are written after masking) and the dark module
		for (let i = 0; i <= 8; i++) {
			if (i !== 6) {
				set(8, i, false);
				set(i, 8, false);
			}
		}
		for (let i = 0; i < 8; i++) set(8, size - 1 - i, false);
		for (let i = 0; i < 7; i++) set(size - 1 - i, 8, false);
		set(size - 8, 8, true);

		// Version information (versions 7+)
		if (version >= 7) {
			let rem = version;
			for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
			const bits = (version << 12) | rem;
			for (let i = 0; i < 18; i++) {
				const dark = ((bits >>> i) & 1) === 1;
				const a = size - 11 + (i % 3);
				const b = Math.floor(i / 3);
				set(b, a, dark);
				set(a, b, dark);
			}
		}

		return { size, modules, isFunction };
	}

	// Zig-zag placement from the bottom-right corner, two columns at a time.
	function drawCodewords(qr, codewords) {
		const { size, modules, isFunction } = qr;
		let bit = 0;
		const totalBits = codewords.length * 8;
		for (let right = size - 1; right >= 1; right -= 2) {
			if (right === 6) right = 5;
			for (let vert = 0; vert < size; vert++) {
				for (let j = 0; j < 2; j++) {
					const c = right - j;
					const upward = ((right + 1) & 2) === 0;
					const r = upward ? size - 1 - vert : vert;
					if (isFunction[r][c]) continue;
					if (bit < totalBits) {
						modules[r][c] = (codewords[bit >>> 3] >>> (7 - (bit & 7))) & 1;
						bit++;
					}
					// Remainder bits stay light (0).
				}
			}
		}
	}

	const MASKS = [
		(r, c) => (r + c) % 2 === 0,
		(r) => r % 2 === 0,
		(r, c) => c % 3 === 0,
		(r, c) => (r + c) % 3 === 0,
		(r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
		(r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
		(r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
		(r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
	];

	function applyMask(qr, mask) {
		const fn = MASKS[mask];
		for (let r = 0; r < qr.size; r++) {
			for (let c = 0; c < qr.size; c++) {
				if (!qr.isFunction[r][c] && fn(r, c)) qr.modules[r][c] ^= 1;
			}
		}
	}

	function drawFormatBits(qr, ecl, mask) {
		const data = (ecl << 3) | mask;
		let rem = data;
		for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
		const bits = ((data << 10) | rem) ^ 0x5412;
		const bit = (i) => (bits >>> i) & 1;
		const m = qr.modules;
		const size = qr.size;

		// First copy, around the top-left finder
		for (let i = 0; i <= 5; i++) m[i][8] = bit(i);
		m[7][8] = bit(6);
		m[8][8] = bit(7);
		m[8][7] = bit(8);
		for (let i = 9; i < 15; i++) m[8][14 - i] = bit(i);

		// Second copy, split between the top-right and bottom-left finders
		for (let i = 0; i < 8; i++) m[8][size - 1 - i] = bit(i);
		for (let i = 8; i < 15; i++) m[size - 15 + i][8] = bit(i);
		m[size - 8][8] = 1; // dark module, always on
	}

	// ─── Mask selection (ISO/IEC 18004 §7.8.3) ────────────────────
	function penalty(qr) {
		const { size, modules: m } = qr;
		let score = 0;

		// Rule 1 (runs of 5+) and rule 3 (finder-like 1:1:3:1:1 with 4 light modules on one side)
		const scanLine = (get) => {
			let runColor = -1;
			let runLen = 0;
			for (let i = 0; i < size; i++) {
				const v = get(i);
				if (v === runColor) {
					runLen++;
					if (runLen === 5) score += 3;
					else if (runLen > 5) score += 1;
				} else {
					runColor = v;
					runLen = 1;
				}
			}
			for (let i = 0; i + 7 <= size; i++) {
				if (get(i) && !get(i + 1) && get(i + 2) && get(i + 3) && get(i + 4) && !get(i + 5) && get(i + 6)) {
					const lightBefore = [1, 2, 3, 4].every((k) => i - k < 0 || !get(i - k));
					const lightAfter = [7, 8, 9, 10].every((k) => i + k >= size || !get(i + k));
					if (lightBefore) score += 40;
					if (lightAfter) score += 40;
				}
			}
		};
		for (let r = 0; r < size; r++) scanLine((i) => m[r][i]);
		for (let c = 0; c < size; c++) scanLine((i) => m[i][c]);

		// Rule 2: 2x2 blocks of one colour
		for (let r = 0; r < size - 1; r++) {
			for (let c = 0; c < size - 1; c++) {
				const v = m[r][c];
				if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
			}
		}

		// Rule 4: balance of dark modules
		let dark = 0;
		for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) dark += m[r][c];
		const total = size * size;
		score += Math.max(0, Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;

		return score;
	}

	function cloneQr(qr) {
		return { size: qr.size, modules: qr.modules.map((row) => row.slice()), isFunction: qr.isFunction };
	}

	// ─── Public: generate ─────────────────────────────────────────
	/**
	 * Encode text into a QR matrix.
	 * @param {string} text
	 * @param {{ecl?: number}} [options]
	 * @returns {{matrix: number[][], size: number, version: number, ecl: number, mask: number, bytes: number, capacity: number}}
	 * @throws {RangeError} with code 'DATA_TOO_LONG' when the text does not fit in version 40 at the chosen level
	 */
	function generate(text, options) {
		const ecl = options && options.ecl !== undefined ? options.ecl : ECL.M;
		const eclIdx = eclIndex(ecl);
		const bytes = toUTF8(text);

		let version = MIN_VERSION;
		while (version <= MAX_VERSION && bytes.length > getCapacity(version, ecl)) version++;
		if (version > MAX_VERSION) {
			const err = new RangeError('Data too long for a QR code');
			err.code = 'DATA_TOO_LONG';
			err.max = getCapacity(MAX_VERSION, ecl);
			err.bytes = bytes.length;
			throw err;
		}

		const codewords = addEccAndInterleave(buildDataCodewords(bytes, version, eclIdx), version, eclIdx);
		const base = drawFunctionPatterns(version);
		drawCodewords(base, codewords);

		let best = null;
		let bestMask = 0;
		let bestScore = Infinity;
		for (let mask = 0; mask < 8; mask++) {
			const trial = cloneQr(base);
			applyMask(trial, mask);
			drawFormatBits(trial, ecl, mask);
			const score = penalty(trial);
			if (score < bestScore) {
				best = trial;
				bestMask = mask;
				bestScore = score;
			}
		}

		return {
			matrix: best.modules,
			size: best.size,
			version,
			ecl,
			mask: bestMask,
			bytes: bytes.length,
			capacity: getCapacity(version, ecl),
		};
	}

	// ─── Renderers ────────────────────────────────────────────────
	const HEX = /^#[0-9a-f]{6}$/i;
	function safeColor(value, fallback) {
		return HEX.test(value) ? value : fallback;
	}

	/**
	 * Draw a generated QR on a canvas of exactly `size` pixels.
	 * Module edges are snapped to whole pixels, so there are no blurry seams at any size.
	 */
	function renderToCanvas(qr, canvas, options) {
		const opts = options || {};
		const margin = opts.margin !== undefined ? opts.margin : 4;
		const size = Math.max(1, Math.round(opts.size || 256));
		const total = qr.size + margin * 2;
		const cell = size / total;

		canvas.width = size;
		canvas.height = size;
		const ctx = canvas.getContext('2d');
		ctx.fillStyle = safeColor(opts.background, '#ffffff');
		ctx.fillRect(0, 0, size, size);
		ctx.fillStyle = safeColor(opts.foreground, '#000000');

		const edge = (i) => Math.round((i + margin) * cell);
		for (let r = 0; r < qr.size; r++) {
			const y0 = edge(r);
			const y1 = edge(r + 1);
			for (let c = 0; c < qr.size; c++) {
				if (qr.matrix[r][c] !== 1) continue;
				const x0 = edge(c);
				ctx.fillRect(x0, y0, edge(c + 1) - x0, y1 - y0);
			}
		}
		return canvas;
	}

	/** Build a standalone SVG document: one background rect and one path with horizontal runs. */
	function toSVG(qr, options) {
		const opts = options || {};
		const margin = opts.margin !== undefined ? opts.margin : 4;
		const size = Math.max(1, Math.round(opts.size || 512));
		const total = qr.size + margin * 2;
		let d = '';
		for (let r = 0; r < qr.size; r++) {
			let c = 0;
			while (c < qr.size) {
				if (qr.matrix[r][c] !== 1) {
					c++;
					continue;
				}
				const start = c;
				while (c < qr.size && qr.matrix[r][c] === 1) c++;
				d += `M${start + margin} ${r + margin}h${c - start}v1h-${c - start}z`;
			}
		}
		return (
			`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges">` +
			`<rect width="${total}" height="${total}" fill="${safeColor(opts.background, '#ffffff')}"/>` +
			`<path d="${d}" fill="${safeColor(opts.foreground, '#000000')}"/>` +
			'</svg>'
		);
	}

	return { ECL, generate, getCapacity, renderToCanvas, toSVG, MAX_VERSION };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = QRCode;
