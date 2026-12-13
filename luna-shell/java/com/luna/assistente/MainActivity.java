package com.luna.assistente;

import android.app.Activity;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/**
 * Casca (WebView) do app Luna.
 *
 * Carrega a PWA publicada no GitHub Pages, assim as atualizações chegam
 * sozinhas no celular. Se estiver sem internet, usa a cópia embutida no
 * próprio APK (assets/) para funcionar offline.
 */
public class MainActivity extends Activity {

    private static final String ONLINE_URL = "https://cleberleonheart-maker.github.io/luna-assistente-/";
    private static final String OFFLINE_URL = "file:///android_asset/index.html";
    private static final int REQ_NOTIFICATIONS = 42;

    private WebView web;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        s.setSupportZoom(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            s.setSafeBrowsingEnabled(true);
        }

        // Se a PWA online falhar, cai para a cópia embutida no APK.
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return false;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, android.webkit.WebResourceError error) {
                if (request.isForMainFrame()) {
                    view.loadUrl(OFFLINE_URL);
                }
            }
        });

        // Permite as notificações do navegador quando o app pede permissão.
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        String[] resources = request.getResources();
                        if (resources.length > 0 && "notification".equals(resources[0])) {
                            request.grant(resources);
                        } else {
                            request.deny();
                        }
                    }
                });
            }
        });

        web.setBackgroundColor(0xFF0E0A1A);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);

        // Ponte para os lembretes nativos: a Luna envia os horários e o
        // Android agenda alarmes de verdade (funcionam com o app fechado).
        web.addJavascriptInterface(new LunaBridge(this), "LunaNative");
        ReminderScheduler.createChannel(this);
        ReminderScheduler.restore(this);

        FrameLayout root = new FrameLayout(this);
        root.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        root.addView(web);
        setContentView(root);

        if (savedInstanceState != null) {
            web.restoreState(savedInstanceState);
        } else {
            web.loadUrl(ONLINE_URL);
        }

        askNotificationPermission();
    }

    private void askNotificationPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return;
        if (checkSelfPermission("android.permission.POST_NOTIFICATIONS")
                != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, REQ_NOTIFICATIONS);
        }
    }

    /** Ponte JavaScript <-> Android para os lembretes nativos. */
    public class LunaBridge {
        private final Context context;

        LunaBridge(Context context) {
            this.context = context;
        }

        @JavascriptInterface
        public boolean isNative() {
            return true;
        }

        @JavascriptInterface
        public void setReminders(final String json) {
            // a chamada vem da thread do WebView; o AlarmManager pode ser
            // usado em qualquer thread, mas mantemos a ordem dos alarmes.
            try {
                ReminderScheduler.sync(context, json);
            } catch (Exception ignored) { }
        }
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (web != null) web.saveState(outState);
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
