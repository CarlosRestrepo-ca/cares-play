package com.carlosrestrepodev.caresplay;

import android.annotation.SuppressLint;
import android.graphics.Color;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.activity.ComponentActivity;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.SystemBarStyle;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.WebViewAssetLoader;

/**
 * Muestra el juego, que viaja completo dentro de la app (assets/www).
 * No pide permisos y no carga nada de internet.
 */
public class MainActivity extends ComponentActivity {

    private static final String HOST = WebViewAssetLoader.DEFAULT_DOMAIN;
    private static final String INICIO = "https://" + HOST + "/assets/www/index.html";

    private FrameLayout raiz;
    private WebView web;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SystemBarStyle barras = SystemBarStyle.dark(Color.TRANSPARENT);
        EdgeToEdge.enable(this, barras, barras);
        super.onCreate(savedInstanceState);

        raiz = new FrameLayout(this);
        raiz.setBackgroundColor(getColor(R.color.fondo));
        setContentView(raiz);

        // El juego queda entre la barra de estado, la de navegación y la cámara.
        ViewCompat.setOnApplyWindowInsetsListener(raiz, (v, ins) -> {
            Insets s = ins.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            v.setPadding(s.left, s.top, s.right, s.bottom);
            return WindowInsetsCompat.CONSUMED;
        });

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (web == null) { finish(); return; }
                web.evaluateJavascript("!!(window.caresBack && window.caresBack())", r -> {
                    if (!"true".equals(r)) moveTaskToBack(true);
                });
            }
        });

        crearWeb();
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void crearWeb() {
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.fondo));
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setLongClickable(false);
        web.setOnLongClickListener(v -> true);
        web.setHapticFeedbackEnabled(false);

        WebSettings a = web.getSettings();
        a.setJavaScriptEnabled(true);
        a.setDomStorageEnabled(true);      // guarda el progreso en el teléfono
        a.setAllowFileAccess(false);
        a.setAllowContentAccess(false);
        a.setTextZoom(100);                // el tablero no se deforma con letra grande
        a.setSupportZoom(false);

        final WebViewAssetLoader archivos = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                return archivos.shouldInterceptRequest(req.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                return !HOST.equals(req.getUrl().getHost());   // nunca sale del juego
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                // Si Android cierra el motor por falta de memoria, se vuelve a abrir el juego.
                raiz.removeView(v);
                v.destroy();
                crearWeb();
                return true;
            }
        });

        raiz.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl(INICIO);
    }

    @Override
    protected void onPause() {
        if (web != null) web.onPause();   // corta sonido y animaciones
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (web != null) { raiz.removeView(web); web.destroy(); web = null; }
        super.onDestroy();
    }
}
