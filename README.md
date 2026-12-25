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

## Android APK

This repository also contains a real Android project in `android/`
(a native shell around the web app, with phone speech recognition
and text-to-speech), so an installable APK can be built two ways:

**Option 1 — GitHub builds it for you (easiest)**
Every push to `main` runs the **Build APK** workflow in the
**Actions** tab. When it finishes, open the run and download the
`translation-app-debug-apk` artifact — inside the zip is
`app-debug.apk`, ready to install on an Android phone
(allow “install unknown apps” for your browser/file manager).
You can also start it manually: **Actions → Build APK → Run workflow**.

**Option 2 — Android Studio**
Open the `android/` folder in Android Studio, let it sync, then
**Build → Build App Bundle(s) / APK(s) → Build APK(s)**.
The web files (`index.html`, `styles.css`, `app.js`) are copied
into the app automatically at build time.

Note: this is a *debug* APK for testing and sharing with friends.
Publishing on the Play Store needs a signed release build (`.aab`)
and a Play Console developer account.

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
