package com.dguru2033.translatehfh;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.PixelFormat;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.media.Image;
import android.media.ImageReader;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.IBinder;
import android.speech.tts.TextToSpeech;
import android.util.DisplayMetrics;
import android.view.WindowManager;

import android.os.Looper;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;

import java.io.ByteArrayOutputStream;

import org.json.JSONArray;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/**
 * Screen Share Voice: watches the phone screen (with the user's
 * MediaProjection permission), reads subtitle text from the lower
 * half of the screen, translates it, and speaks only the voice.
 * No translation text is shown on screen.
 */
public class ScreenVoiceService extends Service {
    private MediaProjection projection;
    private VirtualDisplay virtualDisplay;
    private ImageReader imageReader;
    private HandlerThread thread;
    private Handler handler;
    private WebView ocrView;
    private boolean ocrReady = false;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private boolean busy = false;
    private String lastSpoken = "";
    private String candidate = "";
    private int candidateCount = 0;
    private int width;
    private int height;
    private int density;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || projection != null) return START_STICKY;
        int resultCode = intent.getIntExtra("resultCode", 0);
        Intent data = intent.getParcelableExtra("data");
        if (data == null) {
            stopSelf();
            return START_NOT_STICKY;
        }

        startForegroundWithNotification();

        WindowManager wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        DisplayMetrics metrics = new DisplayMetrics();
        wm.getDefaultDisplay().getRealMetrics(metrics);
        // Half resolution is enough for subtitles and much lighter.
        width = Math.max(360, metrics.widthPixels / 2);
        height = Math.max(640, metrics.heightPixels / 2);
        density = metrics.densityDpi;

        thread = new HandlerThread("screen-voice");
        thread.start();
        handler = new Handler(thread.getLooper());

        setupOcrView();
        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                tts.setLanguage(new Locale("ta", "IN"));
                ttsReady = true;
            }
        });

        MediaProjectionManager manager =
                (MediaProjectionManager) getSystemService(Context.MEDIA_PROJECTION_SERVICE);
        projection = manager.getMediaProjection(resultCode, data);
        projection.registerCallback(new MediaProjection.Callback() {
            @Override
            public void onStop() {
                stopSelf();
            }
        }, handler);

        imageReader = ImageReader.newInstance(width, height, PixelFormat.RGBA_8888, 2);
        virtualDisplay = projection.createVirtualDisplay(
                "screen-voice", width, height, density,
                DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
                imageReader.getSurface(), null, handler);

        handler.postDelayed(this::captureLoop, 4000);
        return START_STICKY;
    }

    private void startForegroundWithNotification() {
        String channelId = "screen-voice";
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            nm.createNotificationChannel(new NotificationChannel(
                    channelId, "Screen Share Voice", NotificationManager.IMPORTANCE_LOW));
        }
        Notification notification = new Notification.Builder(this, channelId)
                .setContentTitle("Screen Share Voice ON")
                .setContentText("Subtitle-a padichu voice-la translate pesum")
                .setSmallIcon(android.R.drawable.ic_btn_speak_now)
                .build();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(7, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION);
        } else {
            startForeground(7, notification);
        }
    }

    private void captureLoop() {
        if (projection == null) return;
        handler.postDelayed(this::captureLoop, 2500);
        if (busy) return;
        Image image = null;
        try {
            image = imageReader.acquireLatestImage();
            if (image == null) return;
            Bitmap bitmap = imageToBitmap(image);
            if (bitmap == null) return;
            // Subtitles sit in the lower half of the screen.
            int cropTop = (int) (bitmap.getHeight() * 0.62);
            Bitmap lower = Bitmap.createBitmap(
                    bitmap, 0, cropTop,
                    bitmap.getWidth(), bitmap.getHeight() - cropTop);
            if (!ocrReady) return;
            busy = true;
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            lower.compress(Bitmap.CompressFormat.JPEG, 80, out);
            String base64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
            new Handler(Looper.getMainLooper()).post(() ->
                    ocrView.evaluateJavascript(
                            "window.ocrImage('data:image/jpeg;base64," + base64 + "')", null));
            handler.postDelayed(() -> busy = false, 20000);
        } catch (Exception ignored) {
            busy = false;
        } finally {
            if (image != null) image.close();
        }
    }


    /** OCR without ML Kit: Tesseract.js inside a hidden WebView. */
    private void setupOcrView() {
        new Handler(Looper.getMainLooper()).post(() -> {
            ocrView = new WebView(this);
            WebSettings settings = ocrView.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            ocrView.addJavascriptInterface(new OcrBridge(), "AndroidOcr");
            String html = "<html><head><meta charset='utf-8'>"
                    + "<script src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'></script>"
                    + "</head><body><script>"
                    + "let worker=null;"
                    + "async function init(){"
                    + " worker=await Tesseract.createWorker('eng',1,{"
                    + "  workerPath:'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/worker.min.js',"
                    + "  corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@5',"
                    + "  langPath:'https://tessdata.projectnaptha.com/4.0.0'});"
                    + " AndroidOcr.onReady();}"
                    + "window.ocrImage=async function(src){"
                    + " try{ if(!worker) await init();"
                    + "  const r=await worker.recognize(src);"
                    + "  AndroidOcr.onText(r.data.text||'');"
                    + " }catch(e){ AndroidOcr.onText(''); }};"
                    + "init();"
                    + "</script></body></html>";
            ocrView.loadDataWithBaseURL("https://translate.local/", html,
                    "text/html", "UTF-8", null);
        });
    }

    public class OcrBridge {
        @JavascriptInterface
        public void onReady() {
            ocrReady = true;
        }

        @JavascriptInterface
        public void onText(String raw) {
            busy = false;
            String text = subtitleOnly(raw);
            if (text.length() < 8 || text.equalsIgnoreCase(lastSpoken)
                    || similar(text, lastSpoken)) return;
            if (similar(text, candidate)) {
                candidateCount++;
            } else {
                candidate = text;
                candidateCount = 1;
                return;
            }
            if (candidateCount >= 2) {
                lastSpoken = text;
                candidate = "";
                candidateCount = 0;
                translateAndSpeak(text);
            }
        }
    }

    private Bitmap imageToBitmap(Image image) {
        Image.Plane[] planes = image.getPlanes();
        if (planes.length == 0) return null;
        ByteBuffer buffer = planes[0].getBuffer();
        int pixelStride = planes[0].getPixelStride();
        int rowStride = planes[0].getRowStride();
        int rowPadding = rowStride - pixelStride * width;
        Bitmap bitmap = Bitmap.createBitmap(
                width + rowPadding / pixelStride, height, Bitmap.Config.ARGB_8888);
        bitmap.copyPixelsFromBuffer(buffer);
        return Bitmap.createBitmap(bitmap, 0, 0, width, height);
    }

    private String clean(String text) {
        if (text == null) return "";
        return text.replaceAll("\\[[^\\]]*\\]", " ")
                .replaceAll("[<>|_~^`]+", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }


    /** Keep only lines that look like subtitles, not app UI text. */
    private String subtitleOnly(String raw) {
        if (raw == null) return "";
        StringBuilder kept = new StringBuilder();
        for (String line : raw.split("\n")) {
            String t = clean(line);
            if (t.length() < 8) continue;
            int letters = 0;
            int spaces = 0;
            for (char c : t.toCharArray()) {
                if (Character.isLetter(c)) letters++;
                if (c == ' ') spaces++;
            }
            if (letters < t.length() * 0.7 || spaces < 1) continue;
            String low = t.toLowerCase(Locale.ENGLISH);
            if (low.contains("subscribe") || low.contains("views")
                    || low.contains("like") || low.contains("share")
                    || low.contains("comment") || low.contains("download")
                    || low.contains("screen voice") || low.contains("translate")) continue;
            if (kept.length() > 0) kept.append(' ');
            kept.append(t);
        }
        return kept.toString().trim();
    }

    private boolean similar(String a, String b) {
        if (b == null || b.isEmpty()) return false;
        String x = a.toLowerCase(Locale.ENGLISH);
        String y = b.toLowerCase(Locale.ENGLISH);
        return x.contains(y) || y.contains(x);
    }

    /** Tamil script to Tanglish (Roman) so the voice reads Tanglish. */
    private String tamilToTanglish(String tamil) {
        String[] vowels = {"a", "aa", "i", "ee", "u", "oo", "e", "ae", "ai", "o", "oa", "au"};
        String[] signs = {"", "aa", "i", "ee", "u", "oo", "e", "ae", "ai", "o", "oa", "au"};
        String consonants = "\u0b95\u0b99\u0b9a\u0b9e\u0b9f\u0ba3\u0ba4\u0ba8\u0baa\u0bae\u0baf\u0bb0\u0bb2\u0bb5\u0bb4\u0bb3\u0bb1\u0ba9\u0b9c\u0bb7\u0bb8\u0bb9";
        String[] cons = {"k", "ng", "s", "nj", "t", "n", "th", "n", "p", "m",
                "y", "r", "l", "v", "zh", "l", "r", "n", "j", "sh", "s", "h"};
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < tamil.length(); i++) {
            char c = tamil.charAt(i);
            int vi = "\u0b85\u0b86\u0b87\u0b88\u0b89\u0b8a\u0b8e\u0b8f\u0b90\u0b92\u0b93\u0b94".indexOf(c);
            if (vi >= 0) {
                out.append(vowels[vi]);
                continue;
            }
            int ci = consonants.indexOf(c);
            if (ci >= 0) {
                out.append(cons[ci]);
                char next = i + 1 < tamil.length() ? tamil.charAt(i + 1) : 0;
                if (next == '\u0bcd') {
                    i++;
                } else {
                    int si = "\u0bbe\u0bbf\u0bc0\u0bc1\u0bc2\u0bc6\u0bc7\u0bc8\u0bca\u0bcb\u0bcc".indexOf(next);
                    if (si >= 0) {
                        out.append(signs[si + 1]);
                        i++;
                    } else {
                        out.append('a');
                    }
                }
                continue;
            }
            if (c == '\u0b83') {
                out.append("ah");
                continue;
            }
            out.append(c);
        }
        return out.toString();
    }

    private void translateAndSpeak(String text) {
        new Thread(() -> {
            try {
                String url = "https://translate.googleapis.com/translate_a/single"
                        + "?client=gtx&sl=auto&tl=ta&dt=t&q="
                        + URLEncoder.encode(text, "UTF-8");
                HttpURLConnection conn = (HttpURLConnection) new URL(url).openConnection();
                conn.setConnectTimeout(8000);
                conn.setReadTimeout(8000);
                conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Android)");
                StringBuilder body = new StringBuilder();
                try (BufferedReader reader = new BufferedReader(new InputStreamReader(
                        conn.getInputStream(), StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = reader.readLine()) != null) body.append(line);
                }
                JSONArray root = new JSONArray(body.toString());
                JSONArray segments = root.getJSONArray(0);
                StringBuilder tamil = new StringBuilder();
                for (int i = 0; i < segments.length(); i++) {
                    tamil.append(segments.getJSONArray(i).optString(0));
                }
                String spoken = tamilToTanglish(tamil.toString().trim());
                if (!spoken.isEmpty() && ttsReady) {
                    tts.setLanguage(new Locale("en", "IN"));
                    tts.setSpeechRate(0.95f);
                    tts.speak(spoken, TextToSpeech.QUEUE_ADD, null, "screen-line");
                }
            } catch (Exception ignored) {
                // Next subtitle line will be tried again.
            }
        }).start();
    }

    @Override
    public void onDestroy() {
        if (handler != null) handler.removeCallbacksAndMessages(null);
        if (virtualDisplay != null) virtualDisplay.release();
        if (imageReader != null) imageReader.close();
        if (projection != null) {
            projection.stop();
            projection = null;
        }
        if (ocrView != null) {
            new Handler(Looper.getMainLooper()).post(() -> ocrView.destroy());
        }
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        if (thread != null) thread.quitSafely();
        super.onDestroy();
    }
}
