"use strict";

/* ---------- Tamil script -> Tanglish transliteration ---------- */
const TAMIL_VOWELS = {
  "அ": "a", "ஆ": "aa", "இ": "i", "ஈ": "ee", "உ": "u", "ஊ": "oo",
  "எ": "e", "ஏ": "ae", "ஐ": "ai", "ஒ": "o", "ஓ": "oa", "ஔ": "au", "ஃ": "akh",
};
const TAMIL_CONSONANTS = {
  "க": "k", "ங": "ng", "ச": "s", "ஞ": "ny", "ட": "d", "ண": "n",
  "த": "th", "ந": "n", "ப": "p", "ம": "m", "ய": "y", "ர": "r",
  "ல": "l", "வ": "v", "ழ": "zh", "ள": "l", "ற": "r", "ன": "n",
  "ஜ": "j", "ஷ": "sh", "ஸ": "s", "ஹ": "h",
};
const TAMIL_SIGNS = {
  "ா": "aa", "ி": "i", "ீ": "ee", "ு": "u", "ூ": "oo",
  "ெ": "e", "ே": "ae", "ை": "ai", "ொ": "o", "ோ": "oa", "ௌ": "au",
};
const PULLI = "்"; // removes the inherent "a"

function tamilToTanglish(text) {
  const chars = [...text];
  let out = "";
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (TAMIL_VOWELS[ch]) { out += TAMIL_VOWELS[ch]; continue; }
    if (TAMIL_CONSONANTS[ch]) {
      // க்ஷ (ksha) special case
      if (ch === "க" && chars[i + 1] === PULLI && chars[i + 2] === "ஷ") {
        const sign = chars[i + 3];
        if (sign === PULLI) { out += "ksh"; i += 3; }
        else if (TAMIL_SIGNS[sign]) { out += "ksh" + TAMIL_SIGNS[sign]; i += 3; }
        else { out += "ksha"; i += 2; }
        continue;
      }
      const next = chars[i + 1];
      if (next === PULLI) { out += TAMIL_CONSONANTS[ch]; i++; }
      else if (TAMIL_SIGNS[next]) { out += TAMIL_CONSONANTS[ch] + TAMIL_SIGNS[next]; i++; }
      else { out += TAMIL_CONSONANTS[ch] + "a"; }
      continue;
    }
    if (TAMIL_SIGNS[ch] || ch === PULLI) continue; // stray sign
    out += ch;
  }
  // Friendly spelling fixes
  return out
    .replace(/neengkal/g, "neenga")
    .replace(/ungkal/g, "unga")
    .replace(/eengka/g, "inga")
    .replace(/aagal/g, "aaga");
}

/* ---------- Tanglish -> Tamil script transliteration (approximate) ---------- */
const TANGLISH_CONSONANTS = [
  ["ksh", "க்ஷ"], ["zh", "ழ"], ["ng", "ங"], ["ny", "ஞ"], ["ch", "ச"],
  ["sh", "ஷ"], ["th", "த"], ["dh", "த"], ["bh", "ப"], ["gh", "க"],
  ["kh", "க"], ["ph", "ப"], ["k", "க"], ["g", "க"], ["s", "ச"],
  ["j", "ஜ"], ["d", "ட"], ["t", "ட"], ["n", "ன"], ["p", "ப"],
  ["b", "ப"], ["m", "ம"], ["y", "ய"], ["r", "ர"], ["l", "ல"],
  ["v", "வ"], ["w", "வ"], ["h", "ஹ"], ["f", "ஃப"], ["z", "ஜ"],
];
const TANGLISH_VOWELS = [
  ["aa", "ஆ", "ா"], ["ee", "ஈ", "ீ"], ["oo", "ஊ", "ூ"], ["ai", "ஐ", "ை"],
  ["au", "ஔ", "ௌ"], ["ae", "ஏ", "ே"], ["ea", "ஏ", "ே"], ["oa", "ஓ", "ோ"],
  ["a", "அ", ""], ["i", "இ", "ி"], ["u", "உ", "ு"], ["e", "எ", "ெ"], ["o", "ஒ", "ொ"],
];

function matchAt(list, s, i) {
  for (const item of list) if (s.startsWith(item[0], i)) return item;
  return null;
}

function tanglishWordToTamil(word) {
  // "nga" is usually ங்க (neenga = நீங்க), so spell it out for the parser.
  const s = word.toLowerCase().replace(/nga/g, "ngka");
  let out = "", i = 0;
  while (i < s.length) {
    // Word-initial "n" is ந, not ன (naan = நான்).
    if (i === 0 && s[0] === "n" && !s.startsWith("ng") && !s.startsWith("ny")) {
      const vowel = matchAt(TANGLISH_VOWELS, s, 1);
      if (vowel) { out += "ந" + vowel[2]; i = 1 + vowel[0].length; continue; }
    }
    const cons = matchAt(TANGLISH_CONSONANTS, s, i);
    if (cons) {
      i += cons[0].length;
      const vowel = matchAt(TANGLISH_VOWELS, s, i);
      if (vowel) { out += cons[1] + vowel[2]; i += vowel[0].length; }
      else { out += cons[1] + PULLI; }
      continue;
    }
    const vowel = matchAt(TANGLISH_VOWELS, s, i);
    if (vowel) { out += vowel[1]; i += vowel[0].length; continue; }
    out += s[i]; i++;
  }
  return out;
}

// Common Tanglish words whose spelling does not transliterate cleanly.
const TANGLISH_WORDS = {
  venum: "வேண்டும்", vendum: "வேண்டும்", illa: "இல்லை", illai: "இல்லை",
  aama: "ஆமாம்", aamam: "ஆமாம்", seri: "சரி", sari: "சரி", romba: "ரொம்ப",
  eppadi: "எப்படி", epdi: "எப்படி", enna: "என்ன", enga: "எங்கே",
  eppo: "எப்போது", yaaru: "யாரு", yaar: "யார்", ippo: "இப்போது",
  aprom: "அப்புறம்", apram: "அப்புறம்", konjam: "கொஞ்சம்", nalla: "நல்ல",
  periya: "பெரிய", chinna: "சின்ன", pudhu: "புது", pazhaya: "பழைய",
  saapidu: "சாப்பிடு", sapdu: "சாப்பிடு", saapaadu: "சாப்பாடு",
  kelunga: "கேளுங்க", paarunga: "பாருங்க", sollunga: "சொல்லுங்க",
  vaanga: "வாங்க", ponga: "போங்க", irukkinga: "இருக்கீங்க",
  irukken: "இருக்கேன்", irukku: "இருக்கு", theriyum: "தெரியும்",
  theriyadhu: "தெரியாது", mudiyum: "முடியும்", mudiyadhu: "முடியாது",
  enakku: "எனக்கு", unakku: "உனக்கு", ungalukku: "உங்களுக்கு",
  avanga: "அவங்க", ivanga: "இவங்க", naanga: "நாங்க", neenga: "நீங்க",
  naan: "நான்", nee: "நீ", avan: "அவன்", aval: "அவள்",
  vanakkam: "வணக்கம்", nandri: "நன்றி", mannikkavum: "மன்னிக்கவும்",
  kaalai: "காலை", maalai: "மாலை", iravu: "இரவு", innaikku: "இன்னைக்கு",
  naalaikku: "நாளைக்கு", nethu: "நேத்து", veedu: "வீடு", oor: "ஊர்",
  panam: "பணம்", kaasu: "காசு", velai: "வேலை", padippu: "படிப்பு",
};

function tanglishToTamil(text) {
  return text.replace(/[A-Za-z]+/g, (w) =>
    TANGLISH_WORDS[w.toLowerCase()] || tanglishWordToTamil(w));
}

/* ---------- Language detection ---------- */
const TANGLISH_HINTS = /\b(neenga|naa|naan|enna|epdi|eppadi|iruk|venum|vendum|illa|aama|seri|sollu|pannu|po|va|inga|anga|romba|konjam|ippodhu|ippo|aprom|apram|aana|adh|idh|ungal|enakku|unakku|kelunga|paaru|theriyum|mudiyum|saapidu|sapdu)\b/i;

function detectLang(text) {
  if (/[\u0B80-\u0BFF]/.test(text)) return "ta";
  if (TANGLISH_HINTS.test(text)) return "tanglish";
  return "en";
}

/* ---------- Translation (free services, no key) ----------
   Primary: Google Translate's public web endpoint (best quality).
   Fallback: MyMemory, if the primary is unreachable. */
// Inside the Android app, HTTP goes through native code so WebView
// CORS rules can never block translation.
let httpCallbackSeq = 0;
window.__httpCallbacks = {};
function nativeGet(url) {
  return new Promise((resolve, reject) => {
    const id = "cb" + (++httpCallbackSeq);
    const timer = setTimeout(() => {
      delete window.__httpCallbacks[id];
      reject(new Error("Network timeout"));
    }, 20000);
    window.__httpCallbacks[id] = (body, error) => {
      clearTimeout(timer);
      delete window.__httpCallbacks[id];
      if (error) reject(new Error(error));
      else resolve(body);
    };
    window.AndroidHttp.get(url, id);
  });
}

async function getJson(url) {
  if (window.AndroidHttp) return JSON.parse(await nativeGet(url));
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}

function nativePost(url, body) {
  return new Promise((resolve, reject) => {
    const id = "cb" + (++httpCallbackSeq);
    const timer = setTimeout(() => {
      delete window.__httpCallbacks[id];
      reject(new Error("Network timeout"));
    }, 20000);
    window.__httpCallbacks[id] = (responseBody, error) => {
      clearTimeout(timer);
      delete window.__httpCallbacks[id];
      if (error) reject(new Error(error));
      else resolve(responseBody);
    };
    window.AndroidHttp.post(url, body, id);
  });
}
async function postJson(url, payload) {
  const body = JSON.stringify(payload);
  if (window.AndroidHttp && window.AndroidHttp.post) {
    return JSON.parse(await nativePost(url, body));
  }
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}

async function getText(url) {
  if (window.AndroidHttp) return nativeGet(url);
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.text();
}

async function translateViaGoogle(text, from, to) {
  const url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=" +
    from + "&tl=" + to + "&dt=t&q=" + encodeURIComponent(text);
  const data = await getJson(url);
  const translated = (data[0] || []).map((part) => part[0]).join("");
  if (!translated) throw new Error("Empty translation");
  return translated;
}

async function translateViaMyMemory(text, from, to) {
  const url = "https://api.mymemory.translated.net/get?q=" +
    encodeURIComponent(text) + "&langpair=" + from + "|" + to;
  const data = await getJson(url);
  const translated = data && data.responseData && data.responseData.translatedText;
  if (!translated || /MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(translated)) {
    throw new Error("MyMemory limit");
  }
  return translated;
}

async function translateChunk(text, from, to) {
  try {
    return await translateViaGoogle(text, from, to);
  } catch (googleErr) {
    try {
      return await translateViaMyMemory(text, from, to);
    } catch {
      throw new Error("Internet check panni marubadiyum try pannunga. (" + googleErr.message + ")");
    }
  }
}

async function translateText(text, from, to) {
  if (from === to) return text;
  // MyMemory free tier accepts ~500 chars per request; chunk on sentence ends.
  const chunks = [];
  let rest = text.trim();
  while (rest.length > 450) {
    let cut = rest.lastIndexOf(". ", 450);
    if (cut < 100) cut = rest.lastIndexOf(" ", 450);
    if (cut < 100) cut = 450;
    chunks.push(rest.slice(0, cut + 1).trim());
    rest = rest.slice(cut + 1).trim();
  }
  if (rest) chunks.push(rest);
  const parts = [];
  for (const chunk of chunks) parts.push(await translateChunk(chunk, from, to));
  return parts.join(" ");
}

/* ---------- Main translate flow: always produce all three ---------- */
const $ = (id) => document.getElementById(id);
let selectedLang = "auto";
let selectedTone = "casual";
let tanglishVoiceOn = false;
const statusEl = $("status");

function setStatus(msg) { statusEl.textContent = msg || ""; }
window.addEventListener("error", (e) => {
  setStatus("Error: " + (e.message || "edho thappu nadandhuruchu"));
});
setStatus("Ready — type panni Translate pannunga.");
window.addEventListener("unhandledrejection", (e) => {
  setStatus("Error: " + ((e.reason && e.reason.message) || e.reason || "unknown"));
});

async function translateAll(rawText, forcedLang) {
  const text = (rawText || "").trim();
  if (!text) { setStatus("Mudhal-la text type pannunga / pesunga."); return; }
  const lang = forcedLang && forcedLang !== "auto" ? forcedLang : detectLang(text);
  setStatus("Translate pannitu irukku…");
  try {
    let tamil, english;
    if (lang === "ta") {
      tamil = text;
      english = await translateText(text, "ta", "en");
    } else if (lang === "tanglish") {
      tamil = tanglishToTamil(text);
      english = await translateText(tamil, "ta", "en");
    } else {
      english = text;
      tamil = await translateText(text, "en", "ta");
    }
    if (selectedTone === "respectful") {
      tamil = tamil.replace(/நீ(?=[\s,.!?]|$)/g, "நீங்கள்");
    }
    const tanglish = tamilToTanglish(tamil);
    $("outTanglish").textContent = tanglish;
    $("outTamil").textContent = tamil;
    $("outEnglish").textContent = english;
    saveHistory(text, tanglish, tamil, english);
    setStatus("");
    if (tanglishVoiceOn) speakLong(tamil, "ta-IN");
  } catch (err) {
    setStatus("Sorry, translate panna mudiyala: " + err.message);
  }
}

/* ---------- History (browser localStorage only) ---------- */
function saveHistory(input, tanglish, tamil, english) {
  const items = JSON.parse(localStorage.getItem("translation-history") || "[]");
  items.unshift({ input, tanglish, tamil, english, at: new Date().toISOString() });
  localStorage.setItem("translation-history", JSON.stringify(items.slice(0, 20)));
  renderHistory();
}
function renderHistory() {
  const items = JSON.parse(localStorage.getItem("translation-history") || "[]");
  if (!items.length) {
    $("history").innerHTML = '<p class="history-empty">Innum edhuvum translate pannala.</p>';
    return;
  }
  $("history").innerHTML = items.map((it, i) =>
    '<article class="history-card">' +
      '<div class="history-input">' + escapeHtml(it.input) + "</div>" +
      '<div class="history-tanglish">' + escapeHtml(it.tanglish || "") + "</div>" +
      '<div class="history-actions">' +
        '<button data-history-open="' + i + '">Marubadiyum paarunga</button>' +
        '<button data-history-speak="' + i + '">Kelunga</button>' +
        '<button data-history-delete="' + i + '">Delete</button>' +
      "</div></article>"
  ).join("");
}

$("history").addEventListener("click", (e) => {
  const items = JSON.parse(localStorage.getItem("translation-history") || "[]");
  const openBtn = e.target.closest("[data-history-open]");
  const speakBtn = e.target.closest("[data-history-speak]");
  const deleteBtn = e.target.closest("[data-history-delete]");
  if (openBtn) {
    const it = items[Number(openBtn.dataset.historyOpen)];
    if (!it) return;
    $("inputText").value = it.input;
    updateCharCount();
    $("outTanglish").textContent = it.tanglish || "";
    $("outTamil").textContent = it.tamil || "";
    $("outEnglish").textContent = it.english || "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  } else if (speakBtn) {
    const it = items[Number(speakBtn.dataset.historySpeak)];
    if (it) speak(it.tanglish || it.input, "en-IN");
  } else if (deleteBtn) {
    items.splice(Number(deleteBtn.dataset.historyDelete), 1);
    localStorage.setItem("translation-history", JSON.stringify(items));
    renderHistory();
  }
});
function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
$("clearHistoryBtn").addEventListener("click", () => {
  localStorage.removeItem("translation-history");
  renderHistory();
});
renderHistory();

/* ---------- Tabs ---------- */
$("tabs").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-mode]");
  if (!btn) return;
  document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("active", b === btn));
  ["type", "mic", "photo", "camera", "video", "screen", "youtube"].forEach((mode) => {
    $("panel-" + mode).classList.toggle("hidden", mode !== btn.dataset.mode);
  });
});

/* ---------- Type mode ---------- */
$("translateBtn").addEventListener("click", () =>
  translateAll($("inputText").value, selectedLang));

function wirePills(containerId, attr, onPick) {
  $(containerId).addEventListener("click", (e) => {
    const btn = e.target.closest("button[" + attr + "]");
    if (!btn) return;
    document.querySelectorAll("#" + containerId + " button")
      .forEach((b) => b.classList.toggle("active", b === btn));
    onPick(btn.getAttribute(attr));
  });
}
wirePills("langPills", "data-lang", (v) => { selectedLang = v; });
wirePills("tonePills", "data-tone", (v) => { selectedTone = v; });

function updateCharCount() {
  $("charCount").textContent = $("inputText").value.length + " / 2000 ezhuthu";
}
$("inputText").addEventListener("input", updateCharCount);
updateCharCount();

document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    $("inputText").value = chip.textContent.trim();
    updateCharCount();
    translateAll($("inputText").value, selectedLang);
  });
});

$("tanglishVoice").addEventListener("click", () => {
  tanglishVoiceOn = !tanglishVoiceOn;
  $("tanglishVoice").setAttribute("aria-pressed", String(tanglishVoiceOn));
  $("tanglishVoice").textContent = tanglishVoiceOn ? "ON" : "OFF";
});

/* ---------- Copy + voice playback ---------- */
document.querySelectorAll("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const text = $(btn.dataset.copy).textContent;
    if (!text) return;
    try { await navigator.clipboard.writeText(text); setStatus("Copy aayiduchu."); }
    catch { setStatus("Copy panna mudiyala."); }
  });
});

function speak(text, lang) {
  const clean = text.replace(/<<|>>|<|>/g, " ").replace(/\s+/g, " ").trim();
  if (!clean) return;
  // Inside the Android app, use the phone's native voice.
  if (window.AndroidTTS) { window.AndroidTTS.speak(clean, lang); return; }
  speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(clean);
  utter.lang = lang;
  const voice = speechSynthesis.getVoices().find((v) => v.lang && v.lang.startsWith(lang.slice(0, 2)));
  if (voice) utter.voice = voice;
  speechSynthesis.speak(utter);
}

function speakLong(text, lang) {
  const clean = text.replace(/<<|>>|<|>/g, " ").replace(/\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
  if (!clean) return;
  const sentences = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [clean];
  sentences.forEach((sentence, i) => {
    const part = sentence.trim();
    if (!part) return;
    if (window.AndroidTTS) {
      if (i === 0 || !window.AndroidTTS.speakQueued) window.AndroidTTS.speak(part, lang);
      else window.AndroidTTS.speakQueued(part, lang);
    } else {
      if (i === 0) speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(part);
      utter.lang = lang;
      speechSynthesis.speak(utter);
    }
  });
}

document.querySelectorAll("[data-speak]").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (tanglishVoiceOn && btn.dataset.speak !== "outTanglish") {
      speak($("outTanglish").textContent, "en-IN");
    } else {
      speak($(btn.dataset.speak).textContent, btn.dataset.lang);
    }
  });
});

/* ---------- Mic mode (Web Speech API) ---------- */
$("micBtn").addEventListener("click", () => {
  // Inside the Android app, use the phone's native speech recognition.
  if (window.AndroidSpeech) {
    const lang = $("micLang").value;
    $("micStatus").textContent = "Kekkuren… pesunga.";
    window.__onAndroidSpeech = (said) => {
      if (!said) { $("micStatus").textContent = "Onnum kekkala. Marubadiyum try pannunga."; return; }
      $("micStatus").textContent = "Neenga sonnadhu: " + said;
      $("inputText").value = said;
      translateAll(said, lang.startsWith("ta") ? "ta" : "en");
    };
    window.AndroidSpeech.start(lang);
    return;
  }
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    $("micStatus").textContent = "Indha browser-la mic speech support illa. Chrome-la try pannunga.";
    return;
  }
  const rec = new Recognition();
  rec.lang = $("micLang").value;
  rec.interimResults = false;
  $("micStatus").textContent = "Kekkuren… pesunga.";
  rec.onresult = (event) => {
    const said = event.results[0][0].transcript;
    $("micStatus").textContent = "Neenga sonnadhu: " + said;
    $("inputText").value = said;
    translateAll(said, rec.lang.startsWith("ta") ? "ta" : "en");
  };
  rec.onerror = (event) => {
    $("micStatus").textContent = "Mic error: " + event.error + ". Permission Allow kuduthu try pannunga.";
  };
  rec.start();
});

/* ---------- OCR (photo, camera, video frame, screen) ---------- */
let tesseractLoading = null;
function loadTesseract() {
  if (window.Tesseract) return Promise.resolve();
  if (tesseractLoading) return tesseractLoading;
  tesseractLoading = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
    const timer = setTimeout(() => reject(new Error("OCR library load aagala")), 30000);
    script.onload = () => { clearTimeout(timer); resolve(); };
    script.onerror = () => { clearTimeout(timer); tesseractLoading = null; reject(new Error("OCR library load aagala")); };
    document.head.appendChild(script);
  });
  return tesseractLoading;
}
async function ocrAndTranslate(source) {
  setStatus("OCR library load aagudhu…");
  try { await loadTesseract(); }
  catch { setStatus("OCR load aagala. Internet check panni marubadiyum try pannunga."); return; }
  setStatus("Text padichitu irukku (OCR)… konjam neram aagum.");
  try {
    const { data } = await Tesseract.recognize(source, "eng+tam", {
      workerPath: "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/worker.min.js",
      corePath: "https://cdn.jsdelivr.net/npm/tesseract.js-core@5",
      langPath: "https://tessdata.projectnaptha.com/4.0.0",
    });
    const text = (data.text || "").replace(/\s+/g, " ").trim();
    if (!text) { setStatus("Text edhuvum theriyala. Clear-aana photo / frame try pannunga."); return; }
    $("inputText").value = text;
    await translateAll(text, "auto");
  } catch (err) {
    setStatus("OCR mudiyala: " + err.message);
  }
}

$("cameraPhotoInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) ocrAndTranslate(URL.createObjectURL(file));
});

$("photoInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  const img = $("photoPreview");
  img.src = url;
  img.classList.remove("hidden");
  ocrAndTranslate(url);
});

function captureFrame(video) {
  const canvas = $("captureCanvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0);
  return canvas;
}

/* Camera */
let cameraStream = null;
$("cameraStartBtn").addEventListener("click", async () => {
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    const video = $("cameraVideo");
    video.srcObject = cameraStream;
    video.classList.remove("hidden");
    $("cameraCaptureBtn").disabled = false;
    $("cameraStopBtn").disabled = false;
  } catch {
    setStatus("Camera open panna mudiyala. Permission Allow kudunga.");
  }
});
$("cameraCaptureBtn").addEventListener("click", () => ocrAndTranslate(captureFrame($("cameraVideo"))));
$("cameraStopBtn").addEventListener("click", () => {
  if (cameraStream) cameraStream.getTracks().forEach((t) => t.stop());
  cameraStream = null;
  $("cameraVideo").classList.add("hidden");
  $("cameraCaptureBtn").disabled = true;
  $("cameraStopBtn").disabled = true;
});

/* Video upload */
$("videoInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const video = $("uploadedVideo");
  video.src = URL.createObjectURL(file);
  video.classList.remove("hidden");
  $("videoCaptureBtn").disabled = false;
});
$("videoCaptureBtn").addEventListener("click", () => ocrAndTranslate(captureFrame($("uploadedVideo"))));

/* Screen share */
let screenStream = null;
$("screenStartBtn").addEventListener("click", async () => {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
    setStatus("Indha browser-la screen share support illa. Screenshot eduthu Photo mode use pannunga.");
    return;
  }
  try {
    screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
    const video = $("screenVideo");
    video.srcObject = screenStream;
    video.classList.remove("hidden");
    $("screenCaptureBtn").disabled = false;
    $("screenStopBtn").disabled = false;
  } catch {
    setStatus("Screen share start aagala.");
  }
});
$("screenCaptureBtn").addEventListener("click", () => ocrAndTranslate(captureFrame($("screenVideo"))));
$("screenStopBtn").addEventListener("click", () => {
  if (screenStream) screenStream.getTracks().forEach((t) => t.stop());
  screenStream = null;
  $("screenVideo").classList.add("hidden");
  $("screenCaptureBtn").disabled = true;
  $("screenStopBtn").disabled = true;
});

/* ---------- YouTube: caption fetch + translate + voice ---------- */
function decodeEntities(str) {
  return str.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'");
}
function parseCaptionTracks(xml) {
  const tracks = [];
  const trackRe = /<track\b([^>]*)\/>/g;
  let m;
  while ((m = trackRe.exec(xml)) !== null) {
    const attrs = {};
    const attrRe = /(\w+)="([^"]*)"/g;
    let a;
    while ((a = attrRe.exec(m[1])) !== null) attrs[a[1]] = decodeEntities(a[2]);
    if (attrs.lang_code) tracks.push(attrs);
  }
  return tracks;
}
function pickCaptionTrack(tracks) {
  const byLang = (prefix, kind) => tracks.find((t) =>
    t.lang_code.toLowerCase().startsWith(prefix) && (kind ? t.kind === kind : t.kind !== "asr"));
  return byLang("en") || byLang("en", "asr") || byLang("ta") || byLang("ta", "asr") || tracks[0];
}
function parseJson3Captions(jsonText) {
  const data = JSON.parse(jsonText);
  const lines = [];
  (data.events || []).forEach((ev) => {
    if (!ev.segs) return;
    const text = ev.segs.map((seg) => seg.utf8 || "").join("").replace(/\s+/g, " ").trim();
    if (text) lines.push({ start: (ev.tStartMs || 0) / 1000, text });
  });
  return lines;
}
function parseSrv1Captions(xml) {
  const lines = [];
  const re = /<text\b([^>]*)>([\s\S]*?)<\/text>/g;
  let m;
  while ((m = re.exec(xml)) !== null) {
    const startMatch = m[1].match(/start="([\d.]+)"/);
    const text = decodeEntities(m[2].replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
    if (text) lines.push({ start: startMatch ? parseFloat(startMatch[1]) : 0, text });
  }
  return lines;
}
// Merge short caption fragments into speakable lines of a few seconds.
function mergeCaptionLines(lines) {
  const merged = [];
  let current = null;
  lines.forEach((line) => {
    const clean = line.text.replace(/\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
    if (!clean) return;
    if (!current) { current = { start: line.start, text: clean }; return; }
    const span = line.start - current.start;
    if (span < 4 && (current.text + " " + clean).length <= 110) {
      current.text += " " + clean;
    } else {
      merged.push(current);
      current = { start: line.start, text: clean };
    }
  });
  if (current) merged.push(current);
  return merged;
}
function parseInnertubeTracks(data) {
  const renderer = data && data.captions &&
    data.captions.playerCaptionsTracklistRenderer;
  const tracks = (renderer && renderer.captionTracks) || [];
  return tracks.filter((t) => t.baseUrl && t.languageCode).map((t) => ({
    lang_code: t.languageCode,
    kind: t.kind || "",
    baseUrl: t.baseUrl,
  }));
}
async function fetchInnertubeTracks(videoId) {
  let visitorData = "";
  try {
    const watch = await getText("https://www.youtube.com/watch?v=" + videoId);
    const vm = watch.match(/"visitorData":"([^"]+)"/);
    if (vm) visitorData = vm[1];
  } catch { /* continue without */ }
  const clients = [
    { clientName: "ANDROID_VR", clientVersion: "1.65.10", deviceMake: "Oculus", deviceModel: "Quest 3", androidSdkVersion: 32, hl: "en", gl: "US", visitorData },
    { clientName: "IOS", clientVersion: "20.10.4", deviceModel: "iPhone16,2", hl: "en", gl: "US", visitorData },
    { clientName: "ANDROID", clientVersion: "20.10.38", androidSdkVersion: 30, hl: "en", gl: "US", visitorData },
  ];
  let lastError = null;
  for (const client of clients) {
    try {
      const data = await postJson(
        "https://www.youtube.com/youtubei/v1/player?prettyPrint=false",
        { context: { client }, videoId });
      const tracks = parseInnertubeTracks(data);
      if (tracks.length) return tracks;
      lastError = new Error("no tracks from " + client.clientName);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error("no-captions");
}
function parseVttCaptions(vtt) {
  const lines = [];
  const blocks = vtt.replace(/\r/g, "").split(/\n\n+/);
  blocks.forEach((block) => {
    const rows = block.split("\n").filter((r) => r.trim());
    const timeRow = rows.find((r) => r.includes("-->"));
    if (!timeRow) return;
    const startPart = timeRow.split("-->")[0].trim();
    const parts = startPart.split(":").map(parseFloat);
    let start = 0;
    parts.forEach((n) => { start = start * 60 + (n || 0); });
    const text = rows.filter((r) => r !== timeRow && !/^\d+$/.test(r.trim()) &&
      !r.startsWith("WEBVTT") && !r.startsWith("Kind:") && !r.startsWith("Language:"))
      .join(" ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    if (text) lines.push({ start, text: decodeEntities(text) });
  });
  return lines;
}
function parseTtmlCaptions(xml) {
  const lines = [];
  const re = /<p\b([^>]*)>([\s\S]*?)<\/p>/g;
  let m;
  while ((m = re.exec(xml)) !== null) {
    const begin = m[1].match(/begin="([\d:.]+)"/);
    let start = 0;
    if (begin) begin[1].split(":").forEach((n) => { start = start * 60 + (parseFloat(n) || 0); });
    const text = decodeEntities(m[2].replace(/<br\s*\/>/g, " ").replace(/<[^>]+>/g, ""))
      .replace(/\s+/g, " ").trim();
    if (text) lines.push({ start, text });
  }
  return lines;
}
function parseCaptionBody(body) {
  const text = (body || "").trim();
  if (!text) return [];
  if (text.startsWith("WEBVTT")) return parseVttCaptions(text);
  if (text.includes("<tt") || text.includes("<p ")) return parseTtmlCaptions(text);
  try { return parseJson3Captions(text); } catch { return parseSrv1Captions(text); }
}
// YouTube now gates direct caption downloads behind a proof-of-origin
// token, so public Invidious / Piped instances fetch captions for us.
const INVIDIOUS_INSTANCES = [
  "https://inv.nadeko.net",
  "https://invidious.flokinet.to",
  "https://invidious.nerdvpn.de",
  "https://yt.chocolatemoo53.com",
];
const PIPED_INSTANCES = [
  "https://api.piped.private.coffee",
  "https://pipedapi.kavin.rocks",
  "https://pipedapi.adminforge.de",
];
async function fetchInvidiousCaptions(videoId, progress) {
  for (const instance of INVIDIOUS_INSTANCES) {
    try {
      progress("Caption edukuren (" + instance.replace("https://", "") + ")…");
      const data = await getJson(instance + "/api/v1/captions/" + videoId);
      const captions = (data.captions || []).map((c) => ({
        lang_code: c.language_code || "", kind: /auto/i.test(c.label || "") ? "asr" : "",
        url: c.url, label: c.label,
      })).filter((c) => c.url);
      if (!captions.length) continue;
      const track = pickCaptionTrack(captions);
      const url = track.url.startsWith("http") ? track.url : instance + track.url;
      const lines = parseCaptionBody(await getText(url));
      if (lines.length) return { lines: mergeCaptionLines(lines), lang: track.lang_code || "en" };
    } catch { /* try next instance */ }
  }
  throw new Error("invidious failed");
}
async function fetchPipedCaptions(videoId, progress) {
  for (const instance of PIPED_INSTANCES) {
    try {
      progress("Caption edukuren (" + instance.replace("https://", "") + ")…");
      const data = await getJson(instance + "/streams/" + videoId);
      const subtitles = (data.subtitles || []).map((sub) => ({
        lang_code: sub.code || "", kind: sub.autoGenerated ? "asr" : "", url: sub.url,
      })).filter((sub) => sub.url);
      if (!subtitles.length) continue;
      const track = pickCaptionTrack(subtitles);
      const lines = parseCaptionBody(await getText(track.url));
      if (lines.length) return { lines: mergeCaptionLines(lines), lang: track.lang_code || "en" };
    } catch { /* try next instance */ }
  }
  throw new Error("piped failed");
}

async function fetchYoutubeCaptions(videoId, onProgress) {
  const progress = onProgress || (() => {});
  // InnerTube player API first (Library app vazhi), proxies fallback.
  try {
    progress("YouTube caption edukuren…");
    const tracks = await fetchInnertubeTracks(videoId);
    const track = pickCaptionTrack(tracks);
    progress("Caption kedachuduchu (" + track.lang_code + "), lines edukuren…");
    const url = track.baseUrl.replace(/([?&])fmt=[^&]*/, "$1fmt=json3") +
      (track.baseUrl.includes("fmt=") ? "" : "&fmt=json3");
    let lines = [];
    try { lines = parseJson3Captions(await getText(url)); } catch { lines = []; }
    if (!lines.length) {
      lines = parseSrv1Captions(await getText(track.baseUrl));
    }
    if (lines.length) return { lines: mergeCaptionLines(lines), lang: track.lang_code };
    progress("Caption lines varala, innoru vazhi try pandren…");
  } catch (err) {
    progress("Mudhal vazhi work aagala (" + err.message + "), innoru vazhi try pandren…");
  }
  try { return await fetchInvidiousCaptions(videoId, progress); } catch { /* next */ }
  try { return await fetchPipedCaptions(videoId, progress); } catch { /* next */ }
  // Public timedtext endpoint fallback.
  const listXml = await getText(
    "https://www.youtube.com/api/timedtext?v=" + videoId + "&type=list");
  const tracks = parseCaptionTracks(listXml || "");
  if (!tracks.length) throw new Error("no-captions");
  const track = pickCaptionTrack(tracks);
  let base = "https://www.youtube.com/api/timedtext?v=" + videoId +
    "&lang=" + encodeURIComponent(track.lang_code);
  if (track.kind) base += "&kind=" + encodeURIComponent(track.kind);
  if (track.name) base += "&name=" + encodeURIComponent(track.name);
  let lines = [];
  try { lines = parseJson3Captions(await getText(base + "&fmt=json3")); } catch { lines = []; }
  if (!lines.length) lines = parseSrv1Captions(await getText(base + "&fmt=srv1"));
  if (!lines.length) throw new Error("no-captions");
  return { lines: mergeCaptionLines(lines), lang: track.lang_code };
}

let ytPlayer = null;
let ytSyncTimer = null;
let ytLines = [];
let ytCurrentIndex = -1;
let ytSpokenIndex = -1;

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return m + ":" + String(s).padStart(2, "0");
}
function renderYtLine(index, time) {
  const line = ytLines[index];
  if (!line) return;
  const tanglish = line.tanglish || "Translate aagudhu… konjam wait pannunga.";
  $("youtubeCaptions").innerHTML =
    '<div class="yt-line-card"><small>Ippo varra line · ' + formatTime(time) + "</small>" +
    "<strong>" + escapeHtml(tanglish) + "</strong>" +
    (line.tamil ? "<p>" + escapeHtml(line.tamil) + "</p>" : "") +
    "<small>Original: " + escapeHtml(line.text) + "</small></div>";
  if (line.tanglish) {
    $("outTanglish").textContent = line.tanglish;
    $("outTamil").textContent = line.tamil || "";
    $("outEnglish").textContent = line.text;
  }
}
async function pretranslateYtLines(lang) {
  const from = lang.toLowerCase().startsWith("ta") ? "ta" : "en";
  let done = 0;
  let next = 0;
  async function worker() {
    while (next < ytLines.length) {
      const i = next++;
      const line = ytLines[i];
      try {
        line.tamil = from === "ta" ? line.text : await translateText(line.text, "en", "ta");
        line.tanglish = tamilToTanglish(line.tamil);
      } catch {
        line.tamil = "";
        line.tanglish = line.text;
      }
      done++;
      if (done === 8) setStatus("Ready! Play pannunga — translation time-kku varum.");
      if (i === ytCurrentIndex) renderYtLine(i, line.start);
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  setStatus("Ready! Play pannunga — translation time-kku varum.");
}
function startYtSync() {
  if (ytSyncTimer) clearInterval(ytSyncTimer);
  ytSyncTimer = setInterval(() => {
    if (!ytPlayer || typeof ytPlayer.getCurrentTime !== "function") return;
    let time;
    try { time = ytPlayer.getCurrentTime(); } catch { return; }
    let index = -1;
    for (let i = 0; i < ytLines.length; i++) {
      if (ytLines[i].start <= time) index = i; else break;
    }
    if (index < 0) return;
    if (index !== ytCurrentIndex) {
      ytCurrentIndex = index;
      renderYtLine(index, time);
    }
    const line = ytLines[index];
    if (tanglishVoiceOn && line.tanglish && ytSpokenIndex !== index &&
        time - line.start < 7) {
      ytSpokenIndex = index;
      speak(line.tamil || line.tanglish, "ta-IN");
    }
  }, 500);
}
function loadYtPlayer(videoId) {
  const wrap = $("youtubeWrap");
  wrap.innerHTML = '<div id="ytPlayer"></div>';
  wrap.classList.remove("hidden");
  const create = () => {
    ytPlayer = new window.YT.Player("ytPlayer", {
      videoId,
      playerVars: { cc_load_policy: 1, playsinline: 1 },
      events: { onReady: startYtSync },
    });
  };
  if (window.YT && window.YT.Player) { create(); return; }
  window.onYouTubeIframeAPIReady = create;
  const script = document.createElement("script");
  script.src = "https://www.youtube.com/iframe_api";
  document.head.appendChild(script);
}

$("youtubeBtn").addEventListener("click", async () => {
  const raw = $("youtubeUrl").value.trim();
  const match = raw.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
  if (!match) { setStatus("Correct-aana YouTube link paste pannunga."); return; }
  const videoId = match[1];
  ytLines = [];
  ytCurrentIndex = -1;
  ytSpokenIndex = -1;
  $("youtubeCaptions").innerHTML = "";
  loadYtPlayer(videoId);
  setStatus("Subtitle edukuren… konjam wait pannunga.");
  try {
    const { lines, lang } = await fetchYoutubeCaptions(videoId, (msg) => setStatus(msg));
    ytLines = lines;
    setStatus(lines.length + " lines kedachuduchu. Translation ready aagudhu… Ready aanadhum Play pannunga.");
    renderYtLine(0, 0);
    pretranslateYtLines(lang);
  } catch (err) {
    if (err.message === "no-captions") {
      setStatus("Indha video-ku caption kidaikkala. CC / subtitle irukkura video try pannunga.");
    } else {
      setStatus("YouTube caption edukka mudiyala: " + err.message);
    }
  }
});

/* ---------- Floating icon (APK only) ---------- */
$("floatingIcon").addEventListener("click", () => {
  if (!window.AndroidFloating) {
    setStatus("Floating icon phone app-la dhaan varum. APK install panni try pannunga.");
    return;
  }
  const result = window.AndroidFloating.start();
  if (result === "permission") {
    setStatus("Permission screen varum — 'Display over other apps' Allow kuduthu, app-ku thirumba vandhu marubadiyum ON pannunga.");
  } else {
    setStatus("Floating icon ON aayiduchu. Vera app ponalum icon theriyum, tap panna translate open aagum. Remove panna icon-a long press pannunga.");
  }
});

/* ---------- Screen Share Voice (APK only) ---------- */
let screenVoiceOn = false;
$("screenVoice").addEventListener("click", () => {
  if (!window.AndroidScreenShare) {
    setStatus("Screen Share Voice phone app-la dhaan varum. APK install panni try pannunga.");
    return;
  }
  if (screenVoiceOn) {
    window.AndroidScreenShare.stop();
    screenVoiceOn = false;
    $("screenVoice").textContent = "ON pannunga";
    $("screenVoice").setAttribute("aria-pressed", "false");
    setStatus("Screen Share Voice OFF aayiduchu.");
  } else {
    window.AndroidScreenShare.start();
    screenVoiceOn = true;
    $("screenVoice").textContent = "OFF pannunga";
    $("screenVoice").setAttribute("aria-pressed", "true");
    setStatus("Screen share permission Allow kudunga. Apram video play pannunga — subtitle-a padichu voice mattum pesum, text screen-la varadhu.");
  }
});
