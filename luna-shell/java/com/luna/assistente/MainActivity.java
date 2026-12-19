package com.luna.assistente;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.ValueCallback;
import android.util.Base64;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;

/**
 * Casca (WebView) do app Luna.
 *
 * Carrega a PWA publicada no GitHub Pages, assim as atualizações chegam
 * sozinhas no celular. Se estiver sem internet, usa a cópia embutida no
 * próprio APK (assets/) para funcionar offline.
 */
public class MainActivity extends Activity {

    private static final String ONLINE_URL = "https://angelsivafenix-ai.github.io/assistente-luna/";
    private static final String OFFLINE_URL = "file:///android_asset/index.html";
    private static final int REQ_NOTIFICATIONS = 42;
    private static final int REQ_FILE_CHOOSER = 43;

    private WebView web;
    private ValueCallback<Uri[]> filePathCallback;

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
        // Zoom desligado: o zoom do WebView Android intercepta o toque e
        // impede que os cliques na barra lateral e nos cards cheguem ao JS.
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            s.setSafeBrowsingEnabled(true);
        }

        // Se a PWA online falhar, cai para a cópia embutida no APK.
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl() != null ? request.getUrl().toString() : "";
                if (isApkUrl(url)) {
                    downloadOrOpen(url);
                    return true;
                }
                // Links externos (YouTube, etc.) abrem no navegador do Android,
                // não dentro do WebView (evita tela branca).
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    openExternal(url);
                    return true;
                }
                return false;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, android.webkit.WebResourceError error) {
                if (request.isForMainFrame()) {
                    view.loadUrl(OFFLINE_URL);
                }
            }
        });

        // Links de download (APK) dentro do app viram download de verdade.
        web.setDownloadListener(new android.webkit.DownloadListener() {
            @Override
            public void onDownloadStart(String url, String userAgent, String contentDisposition, String mimetype, long contentLength) {
                // arquivos "blob:"/"data:" são gerados pela própria página
                // (exportação de backup): o save nativo cuida deles.
                if (url == null || url.startsWith("blob:") || url.startsWith("data:")) return;
                downloadOrOpen(url);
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

            // Sem isso o seletor de arquivo do WebView nunca abre:
            // "Importar backup" e a foto do perfil não funcionariam no APK.
            @Override
            public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> callback,
                                             FileChooserParams fileChooserParams) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                try {
                    MainActivity.this.startActivityForResult(Intent.createChooser(intent, "Escolher arquivo"), REQ_FILE_CHOOSER);
                } catch (Exception e) {
                    filePathCallback = null;
                    Toast.makeText(MainActivity.this, "Não foi possível abrir o seletor de arquivos.", Toast.LENGTH_LONG).show();
                    return false;
                }
                return true;
            }
        });

        web.setBackgroundColor(0xFF0E0A1A);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        // Sem zoom por duplo toque: em WebView Android o gesto de zoom
        // "engole" os cliques da barra lateral e dos cards.
        web.setOnLongClickListener(new View.OnLongClickListener() {
            @Override
            public boolean onLongClick(View v) {
                return true;
            }
        });
        web.setHorizontalScrollBarEnabled(false);
        // Garante que o WebView não fique "embaixo" de nenhum overlay do app.
        web.setZ(10f);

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
            // Ajusta a escala ao tamanho real da tela (evita a página
            // "encolher" e ficar com os alvos de toque fora de posição).
            web.setInitialScale(100);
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

    private boolean isApkUrl(String url) {
        return url != null && url.toLowerCase().endsWith(".apk");
    }

    /** Baixa o APK pelo DownloadManager (aparece em Downloads) ou abre no navegador. */
    private void downloadOrOpen(final String url) {
        if (url == null || url.trim().isEmpty()) return;
        if (!isApkUrl(url)) {
            openExternal(url.trim());
            return;
        }
        try {
            DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url.trim()));
            String fileName = url.trim();
            int slash = fileName.lastIndexOf('/');
            if (slash >= 0) fileName = fileName.substring(slash + 1);
            if (fileName.isEmpty()) fileName = "luna-atualizacao.apk";
            request.setTitle(fileName);
            request.setDescription("Atualização da Luna");
            request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName);
            DownloadManager dm = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
            if (dm == null) throw new IllegalStateException("sem DownloadManager");
            dm.enqueue(request);
            Toast.makeText(this, "Download da atualização iniciado", Toast.LENGTH_LONG).show();
        } catch (Exception e) {
            openExternal(url.trim());
        }
    }

    private void openExternal(String url) {
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(intent);
        } catch (Exception ignored) { }
    }

    /** Grava um arquivo na pasta Downloads (MediaStore no Android 10+). */
    private boolean writeToDownloads(String fileName, String content) {
        try {
            byte[] bytes = content.getBytes("UTF-8");
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                android.content.ContentValues values = new android.content.ContentValues();
                values.put(android.provider.MediaStore.Downloads.DISPLAY_NAME, fileName);
                values.put(android.provider.MediaStore.Downloads.MIME_TYPE, "application/json");
                values.put(android.provider.MediaStore.Downloads.IS_PENDING, 1);
                Uri item = getContentResolver().insert(
                        android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (item == null) return false;
                java.io.OutputStream os = getContentResolver().openOutputStream(item);
                if (os == null) return false;
                os.write(bytes);
                os.flush();
                os.close();
                values.clear();
                values.put(android.provider.MediaStore.Downloads.IS_PENDING, 0);
                getContentResolver().update(item, values, null, null);
                return true;
            }
            // Android 9 ou anterior: pasta Downloads do app (sem permissão extra)
            java.io.File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            if (dir == null) dir = getFilesDir();
            if (!dir.exists() && !dir.mkdirs()) return false;
            java.io.File file = new java.io.File(dir, fileName);
            java.io.FileOutputStream fos = new java.io.FileOutputStream(file);
            fos.write(bytes);
            fos.flush();
            fos.close();
            return true;
        } catch (Exception e) {
            return false;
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

        /** Versão do APK instalada no aparelho (ex.: 1.7.3). */
        @JavascriptInterface
        public String getAppVersion() {
            try {
                PackageInfo info = context.getPackageManager().getPackageInfo(context.getPackageName(), 0);
                return info.versionName != null ? info.versionName : "";
            } catch (Exception e) {
                return "";
            }
        }

        /** Abre um link no navegador/gerenciador de downloads do Android. */
        @JavascriptInterface
        public void openUrl(final String url) {
            if (url == null || url.trim().isEmpty()) return;
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    downloadOrOpen(url.trim());
                }
            });
        }

        /**
         * Grava um arquivo de texto (backup JSON) na pasta Downloads.
         * O WebView não consegue baixar arquivos "blob:", então a página
         * envia o conteúdo para cá.
         */
        @JavascriptInterface
        public boolean saveTextFile(final String fileName, final String content) {
            if (fileName == null || fileName.trim().isEmpty() || content == null) return false;
            String safeName = fileName.trim().replaceAll("[^A-Za-z0-9._-]", "_");
            if (!safeName.toLowerCase().endsWith(".json")) safeName = safeName + ".json";
            try {
                boolean ok = writeToDownloads(safeName, content);
                final boolean saved = ok;
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        Toast.makeText(MainActivity.this,
                                saved ? "Backup salvo na pasta Downloads" : "Não foi possível salvar o arquivo",
                                Toast.LENGTH_LONG).show();
                    }
                });
                return ok;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void setReminders(final String json) {
            // a chamada vem da thread do WebView; o AlarmManager pode ser
            // usado em qualquer thread, mas mantemos a ordem dos alarmes.
            try {
                ReminderScheduler.sync(context, json);
            } catch (Exception ignored) { }
        }

        /**
         * Compartilha uma imagem (PNG em base64) pelo menu nativo do Android
         * (WhatsApp, Instagram, Google Fotos, etc.). O WebView nao tem
         * navigator.share, entao gravamos a imagem no cache e disparamos um
         * ACTION_SEND com permissao de leitura via ShareProvider.
         *
         * @return true se o menu de compartilhamento foi aberto.
         */
        @JavascriptInterface
        public boolean shareImage(final String base64Image, final String mimeType, final String subject) {
            if (base64Image == null || base64Image.trim().isEmpty()) return false;
            try {
                byte[] bytes = Base64.decode(base64Image.trim(), Base64.DEFAULT);
                String mime = (mimeType == null || mimeType.trim().isEmpty()) ? "image/png" : mimeType.trim();
                String ext = (mime.contains("jpeg") || mime.contains("jpg")) ? ".jpg" : ".png";
                final String fileName = "luna-conselho-" + System.currentTimeMillis() + ext;
                File file = new File(context.getCacheDir(), fileName);
                FileOutputStream fos = new FileOutputStream(file);
                fos.write(bytes);
                fos.flush();
                fos.close();

                Uri uri = Uri.parse("content://com.luna.assistente.share/" + fileName);

                Intent share = new Intent(Intent.ACTION_SEND);
                share.setType(mime);
                share.putExtra(Intent.EXTRA_STREAM, uri);
                share.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                if (subject != null && !subject.trim().isEmpty()) {
                    share.putExtra(Intent.EXTRA_TEXT, subject.trim());
                }

                final Intent chooser = Intent.createChooser(share, "Compartilhar conselho");
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            context.startActivity(chooser);
                        } catch (Exception e) {
                            Toast.makeText(MainActivity.this,
                                    "Nao foi possivel abrir o compartilhamento", Toast.LENGTH_LONG).show();
                        }
                    }
                });
                return true;
            } catch (Exception e) {
                return false;
            }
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
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQ_FILE_CHOOSER) return;
        if (filePathCallback == null) return;
        Uri[] result = null;
        if (resultCode == RESULT_OK && data != null && data.getData() != null) {
            result = new Uri[]{ data.getData() };
        }
        filePathCallback.onReceiveValue(result);
        filePathCallback = null;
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
