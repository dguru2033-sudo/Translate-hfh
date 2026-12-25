package com.dguru2033.translatehfh;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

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

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith("file://") || url.contains("youtube.com/embed")) {
                    return false; // keep inside the app
                }
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                return true;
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

        tts = new TextToSpeech(this, status -> ttsReady = status == TextToSpeech.SUCCESS);

        requestPermissions(
                new String[]{Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO},
                REQUEST_PERMISSIONS);

        webView.loadUrl("file:///android_asset/index.html");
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
    }

    private void sendSpeechResult(String text) {
        String escaped = text.replace("\\", "\\\\").replace("'", "\\'")
                .replace("\n", " ").replace("\r", " ");
        webView.evaluateJavascript(
                "window.__onAndroidSpeech && window.__onAndroidSpeech('" + escaped + "')",
                null);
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
}
