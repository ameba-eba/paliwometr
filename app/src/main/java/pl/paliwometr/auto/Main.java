package pl.paliwometr.auto;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

public class Main extends Activity {
    private static final String BASE = "https://appassets.androidplatform.net/";
    private static final int CAMERA = 1, PICK = 2, EXPORT = 3;
    private WebView web;
    private ValueCallback<Uri[]> pending;
    private String backup;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        web = new WebView(this);
        web.setBackgroundColor(0xff000000);
        frame.addView(web);
        setContentView(frame);
        frame.setOnApplyWindowInsetsListener((view, insets) -> {
            view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith(BASE)) {
                    String path = url.substring(BASE.length());
                    if (path.matches("[a-zA-Z0-9._-]+")) {
                        String mime = path.endsWith(".js") ? "application/javascript"
                            : path.endsWith(".html") ? "text/html" : "text/css";
                        try {
                            return new WebResourceResponse(mime, "UTF-8", getAssets().open(path));
                        } catch (IOException ignored) {
                            // Return an empty response for missing assets.
                        }
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", null);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (pending != null) pending.onReceiveValue(null);
                pending = callback;
                try {
                    if (params.isCaptureEnabled()) {
                        File photo = new File(getCacheDir(), Photo.NAME);
                        if (photo.exists() && !photo.delete()) throw new IOException();
                        Intent camera = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                        camera.putExtra(MediaStore.EXTRA_OUTPUT, Photo.URI);
                        camera.setClipData(ClipData.newRawUri("photo", Photo.URI));
                        camera.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                            | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                        startActivityForResult(camera, CAMERA);
                    } else {
                        String[] types = params.getAcceptTypes();
                        boolean json = types.length > 0 && "application/json".equals(types[0]);
                        Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                        pick.addCategory(Intent.CATEGORY_OPENABLE);
                        pick.setType(json ? "*/*" : "image/*");
                        startActivityForResult(pick, PICK);
                    }
                } catch (IOException | RuntimeException error) {
                    pending = null;
                    callback.onReceiveValue(null);
                    message("Nie udało się otworzyć aparatu lub pliku.");
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Backup(), "Backup");
        web.loadUrl(BASE + "index.html");
    }

    public class Backup {
        @JavascriptInterface
        public void save(String json) {
            runOnUiThread(() -> {
                if (backup != null || json == null || json.length() > 4000000) return;
                backup = json;
                Intent create = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                create.addCategory(Intent.CATEGORY_OPENABLE);
                create.setType("application/json");
                create.putExtra(Intent.EXTRA_TITLE, "Paliwometr-" + LocalDate.now() + ".json");
                try {
                    startActivityForResult(create, EXPORT);
                } catch (RuntimeException error) {
                    backup = null;
                    message("Nie można wybrać miejsca zapisu.");
                }
            });
        }
    }

    private void writeBackup(Uri destination, String json) {
        try {
            try (OutputStream out = getContentResolver().openOutputStream(destination, "wt")) {
                if (out == null) throw new IOException();
                out.write(json.getBytes(StandardCharsets.UTF_8));
            }
            message("Zapisano kopię danych.");
        } catch (IOException | RuntimeException error) {
            message("Nie udało się zapisać kopii.");
        }
    }

    private void message(String text) {
        runOnUiThread(() -> Toast.makeText(Main.this, text, Toast.LENGTH_LONG).show());
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (uri != null && !"content".equals(uri.getScheme())) uri = null;
        if (code == EXPORT) {
            String json = backup;
            backup = null;
            Uri target = uri;
            if (json != null && target != null) new Thread(() -> writeBackup(target, json)).start();
        } else if (pending != null && (code == PICK || code == CAMERA)) {
            if (code == CAMERA) {
                uri = result == RESULT_OK && new File(getCacheDir(), Photo.NAME).length() > 0
                    ? Photo.URI : null;
            }
            ValueCallback<Uri[]> callback = pending;
            pending = null;
            callback.onReceiveValue(uri == null ? null : new Uri[]{uri});
        }
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.backApp && backApp()", value -> {
            if (!"true".equals(value)) moveTaskToBack(true);
        });
    }
}
