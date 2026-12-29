package com.dguru2033.translatehfh;

import android.app.Service;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.os.IBinder;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * Floating translate icon that stays on screen over other apps.
 * Tap opens the Translation App, drag moves it, long-press removes it.
 */
public class FloatingService extends Service {
    private WindowManager windowManager;
    private TextView bubble;
    private WindowManager.LayoutParams params;
    private LinearLayout menu;
    private WindowManager.LayoutParams menuParams;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (bubble != null) return START_STICKY;
        windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);

        bubble = new TextView(this);
        bubble.setText("GTranslate");
        bubble.setTextColor(Color.WHITE);
        bubble.setTextSize(14);
        bubble.setTypeface(null, android.graphics.Typeface.BOLD);
        bubble.setPadding(24, 0, 24, 0);
        bubble.setGravity(Gravity.CENTER);
        GradientDrawable bg = new GradientDrawable();
        bg.setCornerRadius(60);
        bg.setColor(Color.parseColor("#1A1A1D"));
        bg.setStroke(4, Color.parseColor("#8587D6"));
        bubble.setBackground(bg);

        float density = getResources().getDisplayMetrics().density;
        int size = (int) (112 * density);
        int height = (int) (48 * density);
        int type = android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O
                ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                : WindowManager.LayoutParams.TYPE_PHONE;
        params = new WindowManager.LayoutParams(
                size, height, type,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
                PixelFormat.TRANSLUCENT);
        params.gravity = Gravity.TOP | Gravity.START;
        params.x = 24;
        params.y = 320;

        bubble.setOnTouchListener(new android.view.View.OnTouchListener() {
            private int startX, startY;
            private float touchX, touchY;
            private long downAt;
            private boolean moved;

            @Override
            public boolean onTouch(android.view.View v, MotionEvent event) {
                switch (event.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        startX = params.x;
                        startY = params.y;
                        touchX = event.getRawX();
                        touchY = event.getRawY();
                        downAt = System.currentTimeMillis();
                        moved = false;
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        int dx = (int) (event.getRawX() - touchX);
                        int dy = (int) (event.getRawY() - touchY);
                        if (Math.abs(dx) > 12 || Math.abs(dy) > 12) moved = true;
                        params.x = startX + dx;
                        params.y = startY + dy;
                        windowManager.updateViewLayout(bubble, params);
                        return true;
                    case MotionEvent.ACTION_UP:
                        long held = System.currentTimeMillis() - downAt;
                        if (!moved && held > 700) {
                            stopSelf(); // long press removes the icon
                        } else if (!moved) {
                            toggleMenu();
                        }
                        return true;
                    default:
                        return false;
                }
            }
        });

        windowManager.addView(bubble, params);
        return START_STICKY;
    }


    private Button menuButton(String label, android.view.View.OnClickListener action) {
        Button button = new Button(this);
        button.setText(label);
        button.setTextColor(Color.WHITE);
        button.setAllCaps(false);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor("#1A1A1D"));
        bg.setCornerRadius(28);
        bg.setStroke(3, Color.parseColor("#8587D6"));
        button.setBackground(bg);
        button.setOnClickListener(action);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.setMargins(0, 6, 0, 6);
        button.setLayoutParams(lp);
        return button;
    }

    private void toggleMenu() {
        if (menu != null) {
            hideMenu();
            return;
        }
        menu = new LinearLayout(this);
        menu.setOrientation(LinearLayout.VERTICAL);
        menu.setPadding(18, 14, 18, 14);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor("#FFFFFF"));
        bg.setCornerRadius(36);
        bg.setStroke(3, Color.parseColor("#8587D6"));
        menu.setBackground(bg);

        TextView title = new TextView(this);
        title.setText("GTranslate");
        title.setTextColor(Color.parseColor("#1A1A1D"));
        title.setTextSize(17);
        title.setTypeface(null, android.graphics.Typeface.BOLD);
        menu.addView(title);

        menu.addView(menuButton("\u25B6  Start — subtitle voice", v -> {
            hideMenu();
            Intent open = new Intent(FloatingService.this, MainActivity.class);
            open.putExtra("action", "start_screen_voice");
            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                    | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            startActivity(open);
        }));
        menu.addView(menuButton("\u25A0  Stop voice", v -> {
            stopService(new Intent(FloatingService.this, ScreenVoiceService.class));
            hideMenu();
        }));
        menu.addView(menuButton("App open pannunga", v -> {
            hideMenu();
            Intent open = new Intent(FloatingService.this, MainActivity.class);
            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                    | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            startActivity(open);
        }));
        menu.addView(menuButton("Icon remove", v -> stopSelf()));

        int type = android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O
                ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                : WindowManager.LayoutParams.TYPE_PHONE;
        menuParams = new WindowManager.LayoutParams(
                (int) (230 * getResources().getDisplayMetrics().density),
                WindowManager.LayoutParams.WRAP_CONTENT, type,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
                PixelFormat.TRANSLUCENT);
        menuParams.gravity = Gravity.TOP | Gravity.START;
        int screenW = getResources().getDisplayMetrics().widthPixels;
        int screenH = getResources().getDisplayMetrics().heightPixels;
        int menuW = (int) (230 * getResources().getDisplayMetrics().density);
        menuParams.x = Math.max(8, Math.min(params.x, screenW - menuW - 8));
        int below = params.y + (int) (64 * getResources().getDisplayMetrics().density);
        menuParams.y = below > screenH - 420 ? Math.max(8, params.y - 420) : below;
        windowManager.addView(menu, menuParams);
    }

    private void hideMenu() {
        if (menu != null && windowManager != null) {
            try {
                windowManager.removeView(menu);
            } catch (Exception ignored) {
            }
            menu = null;
        }
    }

    @Override
    public void onDestroy() {
        hideMenu();
        if (bubble != null && windowManager != null) {
            try {
                windowManager.removeView(bubble);
            } catch (Exception ignored) {
            }
            bubble = null;
        }
        super.onDestroy();
    }
}
