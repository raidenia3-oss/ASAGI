package com.asagi.brain;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.PixelFormat;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.media.Image;
import android.media.ImageReader;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.util.DisplayMetrics;
import android.view.WindowManager;

import java.io.File;
import java.io.FileOutputStream;
import java.nio.ByteBuffer;

/**
 * Servicio en primer plano que toma UNA foto de la pantalla con MediaProjection y la guarda como
 * JPEG en los archivos de la app. Android 14 exige un servicio foreground de tipo mediaProjection
 * antes de crear la proyeccion; por eso la captura vive aqui y no en el plugin. Al terminar avisa
 * a AsagiPantallaPlugin.entregar(ruta, error) y se detiene.
 */
public class CapturaPantallaService extends Service {

    private static final String CH = "asagi_captura";
    private static final int NOTIF_ID = 1037;

    private MediaProjection proj;
    private VirtualDisplay vd;
    private ImageReader reader;
    private boolean entregado = false;
    private final Handler main = new Handler(Looper.getMainLooper());

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(NOTIF_ID, notif(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION);
            } else {
                startForeground(NOTIF_ID, notif());
            }
            if (intent == null) { fin(null, "Captura sin datos."); return START_NOT_STICKY; }
            int code = intent.getIntExtra("code", 0);
            Intent data = intent.getParcelableExtra("data");
            MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(Context.MEDIA_PROJECTION_SERVICE);
            proj = mpm == null ? null : mpm.getMediaProjection(code, data);
            if (proj == null) { fin(null, "No se pudo iniciar la proyeccion."); return START_NOT_STICKY; }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                proj.registerCallback(new MediaProjection.Callback() {}, main);   // obligatorio en Android 14
            }
            capturar();
        } catch (Throwable t) {
            fin(null, "Error de captura: " + t.getMessage());
        }
        return START_NOT_STICKY;
    }

    private void capturar() {
        WindowManager wm = (WindowManager) getSystemService(Context.WINDOW_SERVICE);
        DisplayMetrics dm = new DisplayMetrics();
        wm.getDefaultDisplay().getRealMetrics(dm);
        final int w = dm.widthPixels, h = dm.heightPixels, dpi = dm.densityDpi;
        reader = ImageReader.newInstance(w, h, PixelFormat.RGBA_8888, 2);
        vd = proj.createVirtualDisplay("asagi-cap", w, h, dpi,
                DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, reader.getSurface(), null, main);
        reader.setOnImageAvailableListener(new ImageReader.OnImageAvailableListener() {
            @Override public void onImageAvailable(ImageReader r) {
                r.setOnImageAvailableListener(null, null);   // solo el primer cuadro
                Image img = null;
                try {
                    img = r.acquireLatestImage();
                    if (img == null) { fin(null, "No llego imagen de la pantalla."); return; }
                    Image.Plane[] planes = img.getPlanes();
                    ByteBuffer buf = planes[0].getBuffer();
                    int pixelStride = planes[0].getPixelStride();
                    int rowStride = planes[0].getRowStride();
                    int rowPadding = rowStride - pixelStride * w;
                    Bitmap full = Bitmap.createBitmap(w + rowPadding / pixelStride, h, Bitmap.Config.ARGB_8888);
                    full.copyPixelsFromBuffer(buf);
                    Bitmap shot = (rowPadding == 0) ? full : Bitmap.createBitmap(full, 0, 0, w, h);
                    File out = new File(getExternalFilesDir(null), "asagi-pantalla.jpg");
                    FileOutputStream fos = new FileOutputStream(out);
                    shot.compress(Bitmap.CompressFormat.JPEG, 80, fos);
                    fos.flush();
                    fos.close();
                    fin(out.getAbsolutePath(), null);
                } catch (Throwable t) {
                    fin(null, "No pude guardar la captura: " + t.getMessage());
                } finally {
                    if (img != null) img.close();
                }
            }
        }, main);
    }

    private void fin(final String ruta, final String error) {
        if (!entregado) {
            entregado = true;
            main.post(new Runnable() { @Override public void run() { AsagiPantallaPlugin.entregar(ruta, error); } });
        }
        try { if (vd != null) vd.release(); } catch (Throwable t) {}
        try { if (reader != null) reader.close(); } catch (Throwable t) {}
        try { if (proj != null) proj.stop(); } catch (Throwable t) {}
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) stopForeground(Service.STOP_FOREGROUND_REMOVE);
            else stopForeground(true);
        } catch (Throwable t) {}
        stopSelf();
    }

    private Notification notif() {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(CH, "Captura de pantalla", NotificationManager.IMPORTANCE_LOW);
            if (nm != null) nm.createNotificationChannel(ch);
        }
        Notification.Builder b = (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
                ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        return b.setContentTitle("ASAGI está mirando la pantalla")
                .setContentText("Tomando una captura…")
                .setSmallIcon(android.R.drawable.ic_menu_camera)
                .setOngoing(true)
                .build();
    }
}
