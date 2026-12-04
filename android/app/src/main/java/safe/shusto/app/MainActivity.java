package safe.shusto.app;

import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static String pendingAuthUrl = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().addJavascriptInterface(new NativeAuthBridge(), "ShustoNativeAuth");
        }

        handleAuthIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleAuthIntent(intent);
    }

    private void handleAuthIntent(Intent intent) {
        if (intent == null) return;
        Uri data = intent.getData();
        if (data == null) return;

        String scheme = data.getScheme();
        if (scheme != null && scheme.equalsIgnoreCase(getString(R.string.custom_url_scheme))) {
            final String fullUrl = data.toString();
            pendingAuthUrl = fullUrl;
            dispatchAuthUrlToWebView(fullUrl);
        }
    }

    private void dispatchAuthUrlToWebView(final String url) {
        if (this.bridge == null || this.bridge.getWebView() == null) return;
        final WebView webView = this.bridge.getWebView();
        webView.post(() -> {
            String quoted = JSONObject.quote(url);
            String js = "window.dispatchEvent(new CustomEvent('shusto-native-auth', { detail: " + quoted + " }));";
            webView.evaluateJavascript(js, null);
        });
    }

    private class NativeAuthBridge {
        @JavascriptInterface
        public void openExternalAuth(final String url) {
            runOnUiThread(() -> {
                try {
                    Intent customTabIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    Bundle extras = new Bundle();
                    extras.putBinder("android.support.customtabs.extra.SESSION", null);
                    customTabIntent.putExtras(extras);
                    customTabIntent.putExtra("android.support.customtabs.extra.TOOLBAR_COLOR", Color.parseColor("#009cff"));
                    customTabIntent.putExtra("android.support.customtabs.extra.ENABLE_URLBAR_HIDING", true);
                    startActivity(customTabIntent);
                } catch (Exception e) {
                    try {
                        Intent fallback = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                        startActivity(fallback);
                    } catch (Exception ignored) {
                    }
                }
            });
        }

        @JavascriptInterface
        public String consumePendingAuthUrl() {
            String url = pendingAuthUrl;
            pendingAuthUrl = null;
            return url != null ? url : "";
        }
    }
}
