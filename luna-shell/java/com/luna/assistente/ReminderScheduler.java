package com.luna.assistente;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Agendador de lembretes nativos.
 *
 * A Luna (web) envia a lista de horários pela ponte JavaScript. Aqui cada
 * horário vira um alarme do Android (AlarmManager), que dispara mesmo com o
 * app fechado e sem internet. Os alarmes são persistidos para serem
 * reagendados depois de reiniciar o celular.
 */
public final class ReminderScheduler {

    static final String CHANNEL_ID = "luna_reminders";

    private static final String PREFS = "luna_native";
    private static final String KEY_PENDING = "pending";

    private ReminderScheduler() {}

    static void createChannel(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID, "Lembretes da Luna", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("Lembretes que você criou na Luna");
        nm.createNotificationChannel(ch);
    }

    private static PendingIntent pendingIntent(Context ctx, int code, String text) {
        Intent i = new Intent(ctx, ReminderReceiver.class);
        i.setAction("com.luna.assistente.REMINDER");
        i.putExtra("text", text);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(ctx, code, i, flags);
    }

    private static int codeFor(String text, long at) {
        int h = (text + "@" + at).hashCode();
        return h == Integer.MIN_VALUE ? 1 : Math.abs(h);
    }

    private static boolean canExact(Context ctx) {
        if (Build.VERSION.SDK_INT >= 31) {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            return am != null && am.canScheduleExactAlarms();
        }
        return true;
    }

    private static void scheduleOne(Context ctx, int code, long at, String text) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = pendingIntent(ctx, code, text);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                if (canExact(ctx)) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                } else {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                }
            } else {
                am.setExact(AlarmManager.RTC_WAKEUP, at, pi);
            }
        } catch (SecurityException e) {
            try { am.set(AlarmManager.RTC_WAKEUP, at, pi); } catch (Exception ignored) { }
        }
    }

    /** Recebe a lista completa de horários (JSON) e regrava os alarmes. */
    static synchronized void sync(Context ctx, String json) {
        createChannel(ctx);
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        cancelPending(ctx, prefs);

        JSONArray keep = new JSONArray();
        long now = System.currentTimeMillis();
        try {
            JSONArray arr = new JSONArray(json == null ? "[]" : json);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o == null) continue;
                long at = o.optLong("at", 0);
                if (at <= now - 60000L) continue;
                String text = o.optString("text", "Lembrete da Luna");
                int code = codeFor(text, at);
                scheduleOne(ctx, code, at, text);
                JSONObject k = new JSONObject();
                k.put("code", code);
                k.put("text", text);
                k.put("at", at);
                keep.put(k);
            }
        } catch (Exception ignored) { }

        prefs.edit().putString(KEY_PENDING, keep.toString()).apply();
    }

    private static void cancelPending(Context ctx, SharedPreferences prefs) {
        try {
            JSONArray arr = new JSONArray(prefs.getString(KEY_PENDING, "[]"));
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o == null) continue;
                am.cancel(pendingIntent(ctx, o.optInt("code", 0),
                        o.optString("text", "Lembrete da Luna")));
            }
        } catch (Exception ignored) { }
    }

    /** Reagenda os alarmes salvos (após reiniciar o celular ou atualizar o app). */
    static synchronized void restore(Context ctx) {
        createChannel(ctx);
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        long now = System.currentTimeMillis();
        JSONArray keep = new JSONArray();
        try {
            JSONArray arr = new JSONArray(prefs.getString(KEY_PENDING, "[]"));
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o == null) continue;
                long at = o.optLong("at", 0);
                if (at <= now - 60000L) continue;
                String text = o.optString("text", "Lembrete da Luna");
                int code = o.optInt("code", codeFor(text, at));
                scheduleOne(ctx, code, at, text);
                keep.put(o);
            }
        } catch (Exception ignored) { }
        prefs.edit().putString(KEY_PENDING, keep.toString()).apply();
    }
}
