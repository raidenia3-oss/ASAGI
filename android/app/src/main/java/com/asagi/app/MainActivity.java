package com.asagi.app;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;
import com.asagi.brain.AsagiBrainPlugin;
import com.asagi.brain.AsagiControlPlugin;
import com.asagi.brain.AsagiNavegadorPlugin;
import java.util.ArrayList;

public class MainActivity extends BridgeActivity {
    public ArrayList<Class<? extends Plugin>> registerPlugins() {
        ArrayList<Class<? extends Plugin>> plugins = new ArrayList<>();
        plugins.add(AsagiBrainPlugin.class);
        plugins.add(AsagiControlPlugin.class);
        plugins.add(AsagiNavegadorPlugin.class);
        return plugins;
    }
}
