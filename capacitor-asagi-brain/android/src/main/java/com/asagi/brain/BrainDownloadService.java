package com.asagi.brain;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;

/**
 * Servicio en PRIMER PLANO para descargar el modelo (~400 MB). Antes la descarga vivía en un hilo
 * normal del plugin y Android lo mataba al apagar la pantalla o cambiar de app, así que la bajada
 * se cortaba y "parecía que no descargaba". Aquí el proceso queda en primer plano (con su
 * notificación) hasta que la descarga termina. El trabajo real lo hace AsagiBrainPlugin
 * (reusa su downloader y sus eventos "descarga"); este servicio solo lo mantiene vivo.
 */
public class BrainDownloadService extends Service {

    private static final String CH = "asagi_descarga";
    private static final int NOTIF_ID = 1041;
    private final Handler main = new Handler(Looper.getMainLooper());
    private boolean arrancado = false;

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(NOTIF_ID, notif(), ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
            } else {
                startForeground(NOTIF_ID, notif());
            }
            if (!arrancado) {
                arrancado = true;
                AsagiBrainPlugin.arrancarDescargaDesdeServicio();
            }
            vigilar();
        } catch (Throwable t) {
            detener();
        }
        return START_NOT_STICKY;
    }

    // Revisa cada 2 s si la descarga sigue; cuando termina (o falla), suelta el primer plano.
    private void vigilar() {
        main.postDelayed(new Runnable() {
            @Override public void run() {
                if (!AsagiBrainPlugin.descargaEnCurso()) { detener(); return; }
                main.postDelayed(this, 2000);
            }
        }, 2500);
    }

    private void detener() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) stopForeground(Service.STOP_FOREGROUND_REMOVE);
            else stopForeground(true);
        } catch (Throwable t) {}
        stopSelf();
    }

    private Notification notif() {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(CH, "Descarga del cerebro", NotificationManager.IMPORTANCE_LOW);
            if (nm != null) nm.createNotificationChannel(ch);
        }
        Notification.Builder b = (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
                ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        return b.setContentTitle("ASAGI está descargando su cerebro")
                .setContentText("Descarga en curso… puedes seguir usando el celular.")
                .setSmallIcon(android.R.drawable.stat_sys_download)
                .setOngoing(true)
                .build();
    }
}
