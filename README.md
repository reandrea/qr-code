# QR code generator

A QR code generator that runs entirely in your browser, designed as a printed sticker label. Built with HTML, Tailwind CSS and plain JavaScript: no frameworks, no backend, no external requests.

Live demo: https://reandrea.github.io/qr-code/

## Features

- The code updates as you type; byte counter with the limit for the chosen level
- PNG at 256, 512, 1024 or 2048 px, pixel-snapped so edges stay sharp
- SVG that scales to any size (one path, `crispEdges`)
- Copy the image to the clipboard, where the browser allows it
- Error correction L, M, Q, H, each explained in plain words
- Custom colours with a warning when contrast is too low or the code is inverted
- Recent codes (last 8) and preferences saved in `localStorage`: nothing is sent anywhere
- Prefill from the address: `?text=`, `?url=` or `?q=`, e.g. `https://reandrea.github.io/qr-code/?url=https%3A%2F%2Fexample.com`
- Italian or English, chosen automatically from the browser language
- Accessible: keyboard friendly, visible focus, screen reader labels, 44px touch targets, respects `prefers-reduced-motion`

## The encoder

`src/js/qrcode.js` is a small dependency-free QR encoder (ISO/IEC 18004): byte mode with UTF-8, versions 1-40, Reed-Solomon error correction, automatic mask selection. The block layout is derived from the raw module count of each version, so the tables cannot go out of sync.

It is tested by decoding every version and every level, filled to capacity, with an independent reader ([jsQR](https://github.com/cozmo/jsQR)):

```bash
npm install
npm test
```

## Run it

Open `index.html` in a browser, or serve the folder with any static server. On GitHub Pages: *Settings → Pages → Deploy from a branch → `main` / root*.

## Edit the styles

The CSS is generated with Tailwind CSS v4 from `src/css/input.css`:

```bash
npm run build:css
```

Fonts (Bricolage Grotesque and JetBrains Mono, SIL Open Font License) are self-hosted in `src/font/`.

## License

MIT
