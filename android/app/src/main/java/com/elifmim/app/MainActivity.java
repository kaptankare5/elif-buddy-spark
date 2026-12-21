package com.elifmim.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Yerel eklentiler super.onCreate'ten ÖNCE kaydedilmeli (köprü orada kuruluyor).
        registerPlugin(TamEkranPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
