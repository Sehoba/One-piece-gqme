package de.sehoba.grandlinechess;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;

/** Schlanke native Android-Hülle mit sicherer HTTPS-Origin für den WebRTC-Spielclient. */
public class MainActivity extends Activity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private WebView webView;

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(13, 27, 46));
        getWindow().setNavigationBarColor(Color.rgb(13, 27, 46));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(13, 27, 46));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(false);
        webView.setWebChromeClient(new WebChromeClient());
        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");
        webView.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (!"https".equals(url.getScheme()) || !APP_HOST.equals(url.getHost())) return null;
                String path = url.getEncodedPath();
                if (path == null || path.equals("/") || path.isEmpty()) path = "/index.html";
                // Zulässige Vite-Assets bleiben innerhalb des verpackten App-Ordners.
                if (path.contains("..") || path.contains("%") || path.contains("\\")) return null;
                try {
                    String local = path.substring(1);
                    InputStream stream = getAssets().open(local);
                    String mime = local.endsWith(".js") ? "application/javascript" :
                        local.endsWith(".css") ? "text/css" :
                        local.endsWith(".svg") ? "image/svg+xml" :
                        local.endsWith(".png") ? "image/png" :
                        local.endsWith(".json") ? "application/json" : "text/html";
                    return new WebResourceResponse(mime, "UTF-8", stream);
                } catch (IOException e) {
                    return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null,
                        new java.io.ByteArrayInputStream(new byte[0]));
                }
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (APP_HOST.equals(url.getHost())) return false;
                if ("https".equals(url.getScheme())) {
                    startActivity(new Intent(Intent.ACTION_VIEW, url));
                }
                return true;
            }
        });
        // Die Startseite direkt aus der APK laden: kein DNS- oder HTTP-Aufruf nötig.
        // Die HTTPS-Basis hält WebRTC und lokale JS/CSS-Assets auf einer sicheren Origin.
        try (InputStream page = getAssets().open("index.html")) {
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            byte[] buffer = new byte[8192];
            int count;
            while ((count = page.read(buffer)) != -1) bytes.write(buffer, 0, count);
            String html = new String(bytes.toByteArray(), StandardCharsets.UTF_8);
            webView.loadDataWithBaseURL("https://" + APP_HOST + "/", html, "text/html", "UTF-8", null);
        } catch (IOException e) {
            webView.loadDataWithBaseURL("https://" + APP_HOST + "/",
                "<h2>App-Dateien fehlen</h2><p>Bitte die APK erneut installieren.</p>",
                "text/html", "UTF-8", null);
        }
    }

    public class AndroidBridge {
        @JavascriptInterface public void copyText(String text) {
            ClipboardManager manager = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            manager.setPrimaryClip(ClipData.newPlainText("Grand Line Chess", text));
        }

        @JavascriptInterface public void shareText(String text) {
            runOnUiThread(() -> {
                Intent share = new Intent(Intent.ACTION_SEND);
                share.setType("text/plain");
                share.putExtra(Intent.EXTRA_TEXT, text);
                startActivity(Intent.createChooser(share, "Schachduell einladen"));
            });
        }
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
