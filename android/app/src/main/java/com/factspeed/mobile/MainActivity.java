package com.factspeed.mobile;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void load() {
        // Plugin local « AppUpdate » : mise à jour de l'application par
        // elle-même (inactif dans la variante « play », voir AppUpdatePlugin).
        // Il faut l'ajouter AVANT la création du pont.
        initialPlugins.add(AppUpdatePlugin.class);
        super.load();
    }
}
