package com.dguru2033.translatehfh;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.media.projection.MediaProjectionManager;
import android.content.Context;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Locale;

/**
 * Translation App — Android shell around the web app in assets/
 * (index.html, styles.css, app.js, copied from the repository root at
 * build time). Adds native speech recognition and text-to-speech,
 * which Android WebView does not provide to web pages.
 */
public class MainActivity extends Activity {

    private static final int REQUEST_PERMISSIONS = 1;
    private static final int REQUEST_SPEECH = 2;
    private static final int REQUEST_FILE = 3;
    private static final int REQUEST_SCREEN = 4;

    private WebView webView;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private ValueCallback<Uri[]> fileCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(true);
        // The page is a local asset; it loads the OCR library and calls the
        // translation API over HTTPS.
        settings.setAllowUniversalAccessFromFileURLs(true);
        // Never serve a cached copy of the bundled UI: after an APK
        // update the phone must show the new version, not the old one.
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith("https://translate.local/")
                        || url.contains("youtube.com/embed")) {
                    return false; // keep inside the app
                }
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                return true;
            }

            /**
             * Serve the bundled web app from a fake HTTPS origin instead of
             * file://. Camera (getUserMedia), OCR workers and YouTube
             * embeds need a secure context and a real origin; file://
             * breaks all three in Android WebView.
             */
            @Override
            public WebResourceResponse shouldInterceptRequest(
                    WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!"translate.local".equals(uri.getHost())) return null;
                String path = uri.getPath();
                if (path == null || path.equals("/")) path = "/index.html";
                String asset = path.substring(1);
                String mime = "text/plain";
                if (asset.endsWith(".html")) mime = "text/html";
                else if (asset.endsWith(".css")) mime = "text/css";
                else if (asset.endsWith(".js")) mime = "application/javascript";
                try {
                    InputStream stream = getAssets().open(asset);
                    return new WebResourceResponse(mime, "UTF-8", stream);
                } catch (IOException e) {
                    return new WebResourceResponse(
                            "text/plain", "UTF-8", 404, "Not found", null, null);
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                // Camera / microphone for the web page (permissions are also
                // requested from the user below).
                runOnUiThread(() -> request.grant(request.getResources()));
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                fileCallback = callback;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                String[] types = params.getAcceptTypes();
                if (types != null && types.length > 0 && !types[0].isEmpty()) {
                    intent.setType(types[0]);
                } else {
                    intent.setType("*/*");
                }
                startActivityForResult(
                        Intent.createChooser(intent, "Choose a file"), REQUEST_FILE);
                return true;
            }
        });

        webView.addJavascriptInterface(new SpeechBridge(), "AndroidSpeech");
        webView.addJavascriptInterface(new TtsBridge(), "AndroidTTS");
        webView.addJavascriptInterface(new HttpBridge(), "AndroidHttp");
        webView.addJavascriptInterface(new FloatingBridge(), "AndroidFloating");
        webView.addJavascriptInterface(new ScreenBridge(), "AndroidScreenShare");

        tts = new TextToSpeech(this, status -> ttsReady = status == TextToSpeech.SUCCESS);

        requestPermissions(
                new String[]{Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO},
                REQUEST_PERMISSIONS);

        webView.clearCache(true);
        webView.loadUrl("https://translate.local/index.html?v=29");
        handleAction(getIntent());
    }

    /** Called from app.js: window.AndroidSpeech.start("ta-IN") */
    public class SpeechBridge {
        @JavascriptInterface
        public void start(String languageTag) {
            runOnUiThread(() -> {
                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                        RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, languageTag);
                intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "Pesunga…");
                try {
                    startActivityForResult(intent, REQUEST_SPEECH);
                } catch (Exception e) {
                    sendSpeechResult("");
                }
            });
        }
    }

    /** Called from app.js: window.AndroidTTS.speak(text, "ta-IN") */
    public class TtsBridge {
        @JavascriptInterface
        public void speak(String text, String languageTag) {
            if (!ttsReady || text == null || text.trim().isEmpty()) return;
            Locale locale = Locale.forLanguageTag(languageTag);
            if (tts.isLanguageAvailable(locale) >= TextToSpeech.LANG_AVAILABLE) {
                tts.setLanguage(locale);
            }
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "translation");
        }

        /** Queue after the current sentence instead of interrupting it. */
        @JavascriptInterface
        public void speakQueued(String text, String languageTag) {
            if (!ttsReady || text == null || text.trim().isEmpty()) return;
            Locale locale = Locale.forLanguageTag(languageTag);
            if (tts.isLanguageAvailable(locale) >= TextToSpeech.LANG_AVAILABLE) {
                tts.setLanguage(locale);
            }
            tts.speak(text, TextToSpeech.QUEUE_ADD, null, "translation");
        }
    }

    /**
     * Called from app.js: window.AndroidHttp.get(url, callbackId).
     * Native HTTP avoids WebView CORS blocking translation requests.
     * Result returns via window.__httpCallbacks[callbackId](body, error).
     */
    public class HttpBridge {
        @JavascriptInterface
        public void get(String urlString, String callbackId) {
            request(urlString, null, callbackId);
        }

        @JavascriptInterface
        public void post(String urlString, String body, String callbackId) {
            request(urlString, body, callbackId);
        }

        private void request(final String urlString, final String requestBody,
                             final String callbackId) {
            new Thread(() -> {
                String body = null;
                String error = null;
                try {
                    HttpURLConnection conn =
                            (HttpURLConnection) new URL(urlString).openConnection();
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(15000);
                    conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Android)");
                    if (requestBody != null) {
                        conn.setRequestMethod("POST");
                        conn.setDoOutput(true);
                        conn.setRequestProperty("Content-Type", "application/json");
                        java.io.OutputStream out = conn.getOutputStream();
                        out.write(requestBody.getBytes(StandardCharsets.UTF_8));
                        out.close();
                    }
                    int code = conn.getResponseCode();
                    InputStream stream = code >= 200 && code < 300
                            ? conn.getInputStream() : conn.getErrorStream();
                    StringBuilder sb = new StringBuilder();
                    if (stream != null) {
                        BufferedReader reader = new BufferedReader(
                                new InputStreamReader(stream, StandardCharsets.UTF_8));
                        String line;
                        while ((line = reader.readLine()) != null) sb.append(line);
                        reader.close();
                    }
                    if (code >= 200 && code < 300) body = sb.toString();
                    else error = "HTTP " + code;
                } catch (Exception e) {
                    error = e.getMessage() != null ? e.getMessage() : "Network error";
                }
                final String js = "window.__httpCallbacks && window.__httpCallbacks["
                        + JSONObject.quote(callbackId) + "] && window.__httpCallbacks["
                        + JSONObject.quote(callbackId) + "]("
                        + (body == null ? "null" : JSONObject.quote(body)) + ", "
                        + (error == null ? "null" : JSONObject.quote(error)) + ")";
                runOnUiThread(() -> webView.evaluateJavascript(js, null));
            }).start();
        }
    }

    private void sendSpeechResult(String text) {
        String escaped = text.replace("\\", "\\\\").replace("'", "\\'")
                .replace("\n", " ").replace("\r", " ");
        webView.evaluateJavascript(
                "window.__onAndroidSpeech && window.__onAndroidSpeech('" + escaped + "')",
                null);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleAction(intent);
    }

    private void handleAction(Intent intent) {
        if (intent != null && "start_screen_voice".equals(intent.getStringExtra("action"))) {
            intent.removeExtra("action");
            MediaProjectionManager manager = (MediaProjectionManager)
                    getSystemService(Context.MEDIA_PROJECTION_SERVICE);
            startActivityForResult(manager.createScreenCaptureIntent(), REQUEST_SCREEN);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQUEST_SPEECH) {
            String said = "";
            if (resultCode == RESULT_OK && data != null) {
                ArrayList<String> results =
                        data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
                if (results != null && !results.isEmpty()) said = results.get(0);
            }
            sendSpeechResult(said);
        } else if (requestCode == REQUEST_SCREEN) {
            if (resultCode == RESULT_OK && data != null) {
                Intent service = new Intent(this, ScreenVoiceService.class);
                service.putExtra("resultCode", resultCode);
                service.putExtra("data", data);
                if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
                    startForegroundService(service);
                } else {
                    startService(service);
                }
                // Floating icon stays at the side while screen voice runs.
                if (Settings.canDrawOverlays(this)) {
                    startService(new Intent(this, FloatingService.class));
                }
            }
        } else if (requestCode == REQUEST_FILE) {
            Uri[] uris = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                uris = new Uri[]{data.getData()};
            }
            if (fileCallback != null) {
                fileCallback.onReceiveValue(uris);
                fileCallback = null;
            }
        }
    }

    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        super.onDestroy();
    }

    public class FloatingBridge {
        @JavascriptInterface
        public String start() {
            if (!Settings.canDrawOverlays(MainActivity.this)) {
                Intent ask = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:" + getPackageName()));
                startActivity(ask);
                return "permission";
            }
            startService(new Intent(MainActivity.this, FloatingService.class));
            return "started";
        }

        @JavascriptInterface
        public void stop() {
            stopService(new Intent(MainActivity.this, FloatingService.class));
        }
    }

    public class ScreenBridge {
        @JavascriptInterface
        public void start() {
            runOnUiThread(() -> {
                MediaProjectionManager manager = (MediaProjectionManager)
                        getSystemService(Context.MEDIA_PROJECTION_SERVICE);
                startActivityForResult(manager.createScreenCaptureIntent(), REQUEST_SCREEN);
            });
        }

        @JavascriptInterface
        public void stop() {
            stopService(new Intent(MainActivity.this, ScreenVoiceService.class));
        }
    }
}
