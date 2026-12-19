package com.luna.assistente;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;

import java.io.File;
import java.io.FileNotFoundException;

/**
 * Provedor minimo para compartilhar arquivos temporarios (a imagem do conselho)
 * com outros apps via Intent ACTION_SEND.
 *
 * Sem ele o Android 7+ bloqueia URIs "file://" (FileUriExposedException) e o
 * compartilhamento falha. Este provedor expoe apenas os arquivos gravados no
 * cache do app (nao e exportado; o acesso externo happens via
 * FLAG_GRANT_READ_URI_PERMISSION no Intent de compartilhamento).
 */
public class ShareProvider extends ContentProvider {

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection,
                        String[] selectionArgs, String sortOrder) {
        return null;
    }

    @Override
    public String getType(Uri uri) {
        String name = uri.getLastPathSegment();
        if (name != null && name.toLowerCase().endsWith(".apk")) {
            return "application/vnd.android.package-archive";
        }
        return "image/png";
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        return null;
    }

    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) {
        return 0;
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) {
        return 0;
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        String name = uri.getLastPathSegment();
        if (name == null || name.isEmpty() || name.contains("..") || name.contains("/")) {
            throw new FileNotFoundException("arquivo invalido");
        }
        File dir = getContext().getCacheDir();
        File file = new File(dir, name);
        if (!file.isFile()) {
            throw new FileNotFoundException("arquivo nao encontrado");
        }
        return ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY);
    }
}
