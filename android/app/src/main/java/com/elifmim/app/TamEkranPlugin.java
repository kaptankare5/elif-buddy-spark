package com.elifmim.app;

import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Tam ekran (oyunlar; Endless Mum ile aynı eklenti): durum ve gezinme çubuklarını gizler, kenardan
 * kaydırınca geçici görünürler. Web'in Fullscreen API'si Capacitor'da çalışmıyor
 * (BridgeWebChromeClient tam ekran isteğini anında geri kapatıyor), o yüzden yerel.
 * JS tarafı: src/lib/tamEkran.ts.
 */
@CapacitorPlugin(name = "TamEkran")
public class TamEkranPlugin extends Plugin {

    private boolean acik = false;

    @PluginMethod
    public void ac(PluginCall call) {
        acik = true;
        getActivity().runOnUiThread(() -> {
            uygula();
            call.resolve();
        });
    }

    @PluginMethod
    public void kapat(PluginCall call) {
        acik = false;
        getActivity().runOnUiThread(() -> {
            uygula();
            call.resolve();
        });
    }

    /** Uygulama arka plandan dönünce sistem çubukları geri gelir; tam ekranı yeniden kur. */
    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (acik) getActivity().runOnUiThread(this::uygula);
    }

    private void uygula() {
        Window pencere = getActivity().getWindow();
        WindowInsetsControllerCompat denetci = WindowCompat.getInsetsController(pencere, pencere.getDecorView());
        if (acik) {
            denetci.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            denetci.hide(WindowInsetsCompat.Type.systemBars());
        } else {
            denetci.show(WindowInsetsCompat.Type.systemBars());
        }
    }
}
