package com.deeplan.app;

import android.graphics.Color;
import android.os.Bundle;
import android.webkit.CookieManager;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Le site a toujours un fond clair : heure et batterie en foncé, même en thème sombre.
        SystemBarStyle clair = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT);
        EdgeToEdge.enable(this, clair, clair);
    }

    @Override
    public void onPause() {
        super.onPause();
        // Android n'écrit les cookies que de temps en temps : sans cela, fermer l'app juste après la
        // connexion déconnecte.
        CookieManager.getInstance().flush();
    }
}
