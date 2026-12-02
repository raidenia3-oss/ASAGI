package com.asagi.brain;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.media.projection.MediaProjectionManager;
import android.os.Build;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Plugin "AsagiPantalla": deja que ASAGI tome una foto de la pantalla del celular con
 * MediaProjection (lo que JARVIS llama "ver la pantalla"). El usuario aprueba el permiso del
 * sistema cada vez (Android revoca el token tras cada sesion en 14+). La captura real la hace
 * CapturaPantallaService, que corre en primer plano (obligatorio en Android 14) y devuelve la
 * ruta del JPEG. No hay captura silenciosa: siempre sale el dialogo de Android + una notificacion.
 */
@CapacitorPlugin(name = "AsagiPantalla")
public class AsagiPantallaPlugin extends Plugin {

    private static PluginCall pendiente;   // la llamada en curso; la resuelve el servicio

    @PluginMethod
    public void disponible(PluginCall call) {
        JSObject r = new JSObject();
        r.put("ok", Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP);
        call.resolve(r);
    }

    @PluginMethod
    public void capturar(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) {
            call.reject("Este Android no soporta captura de pantalla.");
            return;
        }
        MediaProjectionManager mpm = (MediaProjectionManager) getContext().getSystemService(Context.MEDIA_PROJECTION_SERVICE);
        if (mpm == null) { call.reject("Sin servicio de proyeccion."); return; }
        startActivityForResult(call, mpm.createScreenCaptureIntent(), "trasPermiso");
    }

    @ActivityCallback
    private void trasPermiso(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result == null || result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            call.reject("Permiso de pantalla denegado.");
            return;
        }
        pendiente = call;
        Intent i = new Intent(getContext(), CapturaPantallaService.class);
        i.putExtra("code", result.getResultCode());
        i.putExtra("data", result.getData());
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) getContext().startForegroundService(i);
            else getContext().startService(i);
        } catch (Throwable t) {
            pendiente = null;
            call.reject("No pude iniciar la captura: " + t.getMessage());
        }
    }

    /** Lo llama CapturaPantallaService al terminar (siempre en el hilo principal). */
    static void entregar(String ruta, String error) {
        PluginCall call = pendiente;
        pendiente = null;
        if (call == null) return;
        if (error != null) { call.reject(error); return; }
        JSObject r = new JSObject();
        r.put("ruta", ruta);
        call.resolve(r);
    }
}
