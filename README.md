# Translation App — English · தமிழ் · Tanglish

A simple, free translation app that works in any modern browser.
Type, speak, or point your camera at text — and get the result in
**Tanglish**, **Tamil (தமிழ்)** and **English** at the same time.

No account, no API key, no install needed.

## Features

- **Type** — auto-detects English, Tamil script, or Tanglish input
- **Mic-la pesunga** — speak in Tamil or English (Web Speech API)
- **Photo / Screenshot** — OCR reads text from an uploaded image (Tesseract.js, English + Tamil)
- **Camera Live** — capture a frame from your camera and translate the text in it
- **Video Upload** — capture a frame to translate visible subtitles
- **Screen Share** — capture shared-screen text (where the browser supports it)
- **YouTube Link** — embed and watch a video; paste its subtitle text into Type mode to translate
- Copy buttons and **Kelunga** (listen) voice playback for every result
- Tanglish voice toggle, casual/respectful tone choice, saved history (in your browser only)

## Colours

Charcoal Black `#1A1A1D` · Periwinkle Purple `#8587D6` · Pure White `#FFFFFF` · Soft Light Grey `#EAECEF`
(includes a dark-mode version of the same combination)

## How to run

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Camera, microphone and screen-share need a secure context
(`https://` or `localhost`) and your permission in the browser.

You can also publish it free with GitHub Pages:
**Settings → Pages → Deploy from a branch → `main` / root**.

## How it works

- English ⇄ Tamil translation uses the free
  [MyMemory translation API](https://mymemory.translated.net/doc/spec.php)
  (no key required; the free tier has a daily character limit).
- Tanglish ⇄ Tamil script conversion is done locally in `app.js`
  with transliteration rules, so it is approximate for some spellings.
- OCR runs in the browser with [Tesseract.js](https://tesseract.projectnaptha.com/).
- Speech recognition and playback use the browser's Web Speech API.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure and all seven modes |
| `styles.css` | Styling (light + dark) |
| `app.js` | Translation, transliteration, mic, OCR, camera, video, screen, YouTube |

## Privacy

Nothing is stored on a server. History is kept only in your own
browser's local storage, and text you translate is sent to the
MyMemory API to be translated.
