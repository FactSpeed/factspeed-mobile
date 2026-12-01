package com.factspeed.mobile;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Mise à jour de l'application par elle-même (APK installé directement, hors
 * Google Play). L'application télécharge la nouvelle version, contrôle son
 * empreinte SHA-256, puis lance l'installateur d'Android : un seul geste pour
 * l'utilisateur, et les données sont conservées (Android n'installe par-dessus
 * l'app existante qu'une version signée avec la MÊME clé).
 *
 * Sécurité :
 *   • téléchargement en HTTPS depuis factspeed.com ou les serveurs de
 *     publication GitHub uniquement (liste fermée, vérifiée au départ ET sur
 *     l'adresse finale après redirection) ;
 *   • empreinte SHA-256 exigée et comparée : un fichier corrompu ou remplacé
 *     est supprimé, jamais proposé à l'installation ;
 *   • Android refuse de toute façon une signature différente de la clé de
 *     l'éditeur.
 *
 * ⚠️ Google Play interdit l'auto-mise à jour d'une application diffusée par le
 * Store : la permission REQUEST_INSTALL_PACKAGES n'existe que dans la variante
 * « sideload » (src/sideload/AndroidManifest.xml). Dans la variante « play »,
 * la permission est absente et ce plugin répond qu'il est inactif.
 */
@CapacitorPlugin(name = "AppUpdate")
public class AppUpdatePlugin extends Plugin {

    private static final Set<String> HOTES_AUTORISES = new HashSet<>(Arrays.asList(
        "factspeed.com",
        "www.factspeed.com",
        "github.com",
        "raw.githubusercontent.com",
        "objects.githubusercontent.com",
        "release-assets.githubusercontent.com"
    ));
    private static final String NOMBRE_FICHIER = "FactSpeed-Mobile.apk";

    private final ExecutorService filTelechargement = Executors.newSingleThreadExecutor();
    private final AtomicBoolean enCours = new AtomicBoolean(false);
    private volatile boolean annule = false;

    private File fichierMiseAJour() {
        return new File(new File(getContext().getCacheDir(), "update"), NOMBRE_FICHIER);
    }

    private static boolean urlAutorisee(String adresse) {
        if (adresse == null) {
            return false;
        }
        try {
            URL url = new URL(adresse);
            return "https".equals(url.getProtocol()) && HOTES_AUTORISES.contains(url.getHost().toLowerCase());
        } catch (Exception e) {
            return false;
        }
    }

    private static String hex(byte[] octets) {
        StringBuilder s = new StringBuilder(octets.length * 2);
        for (byte b : octets) {
            s.append(String.format("%02x", b));
        }
        return s.toString();
    }

    private static final String PERMISSION_INSTALL = "android.permission.REQUEST_INSTALL_PACKAGES";

    /** Vrai si le MANIFESTE de cette installation déclare REQUEST_INSTALL_PACKAGES
     *  (variante « sideload »). On lit le manifeste installé lui-même : ne PAS
     *  utiliser PackageManager.checkPermission, qui répond « non accordé » pour
     *  cette permission (elle dépend d'un réglage utilisateur sous Android 8+) —
     *  mesuré sur émulateur Android 16 le 1/12/2026 : la mise à jour intégrée ne
     *  s'activait jamais. */
    private boolean permissionDeclaree() {
        try {
            PackageInfo info = getContext().getPackageManager()
                .getPackageInfo(getContext().getPackageName(), android.content.pm.PackageManager.GET_PERMISSIONS);
            if (info.requestedPermissions != null) {
                for (String p : info.requestedPermissions) {
                    if (PERMISSION_INSTALL.equals(p)) {
                        return true;
                    }
                }
            }
        } catch (Exception e) {
            // manifeste illisible : on considère la permission absente
        }
        return false;
    }

    /** Vrai si cette installation peut installer des mises à jour (variante
     *  « sideload » ET, sous Android 8+, autorisation « sources inconnues »
     *  accordée à l'application par l'utilisateur). */
    private boolean peutInstaller() {
        if (!permissionDeclaree()) {
            return false; // variante « play » : jamais de mise à jour hors Store
        }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            return true; // Android 7 : réglage global, demandé par le système à l'installation
        }
        try {
            return getContext().getPackageManager().canRequestPackageInstalls();
        } catch (Exception e) {
            return false;
        }
    }

    @PluginMethod
    public void getVersion(PluginCall call) {
        try {
            PackageInfo info = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            long code = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P ? info.getLongVersionCode() : info.versionCode;
            JSObject r = new JSObject();
            r.put("version", info.versionName);
            r.put("versionCode", code);
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Version de l'application illisible : " + e.getMessage());
        }
    }

    /** La mise à jour intégrée existe-t-elle dans cette installation ? */
    @PluginMethod
    public void estActive(PluginCall call) {
        JSObject r = new JSObject();
        r.put("active", permissionDeclaree());
        call.resolve(r);
    }

    @PluginMethod
    public void peutInstaller(PluginCall call) {
        JSObject r = new JSObject();
        r.put("autorise", peutInstaller());
        call.resolve(r);
    }

    /** Ouvre l'écran « Installer des applications inconnues » de cette
     *  application (Android 8+). L'utilisateur revient avec « Retour ». */
    @PluginMethod
    public void ouvrirReglageInstallation(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            call.reject("Ce réglage n'existe pas sur cette version d'Android");
            return;
        }
        try {
            Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
            getActivity().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            // Certains constructeurs refusent l'URI « package: » : écran général
            try {
                getActivity().startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES));
                call.resolve();
            } catch (Exception e2) {
                call.reject("Impossible d'ouvrir le réglage « Installer des applications inconnues »");
            }
        }
    }

    @PluginMethod
    public void annulerTelechargement(PluginCall call) {
        annule = true;
        call.resolve();
    }

    /** Télécharge la mise à jour, contrôle son empreinte. Progression envoyée
     *  à l'événement « downloadProgress » { recu, total }. */
    @PluginMethod
    public void telecharger(PluginCall call) {
        String adresse = call.getString("url");
        String empreinte = call.getString("sha256");
        if (!urlAutorisee(adresse)) {
            call.reject("Adresse de téléchargement refusée : HTTPS depuis factspeed.com ou les serveurs GitHub uniquement");
            return;
        }
        if (empreinte == null || !empreinte.matches("[0-9a-fA-F]{64}")) {
            call.reject("Empreinte de contrôle absente ou invalide — téléchargement refusé");
            return;
        }
        if (!enCours.compareAndSet(false, true)) {
            call.reject("Un téléchargement est déjà en cours");
            return;
        }
        annule = false;
        String attendue = empreinte.toLowerCase();
        filTelechargement.execute(() -> {
            try {
                telecharger(call, adresse, attendue);
            } finally {
                enCours.set(false);
            }
        });
    }

    private void telecharger(PluginCall call, String adresse, String empreinteAttendue) {
        HttpURLConnection connexion = null;
        try {
            connexion = (HttpURLConnection) new URL(adresse).openConnection();
            connexion.setInstanceFollowRedirects(true);
            connexion.setConnectTimeout(20000);
            connexion.setReadTimeout(30000);
            connexion.setRequestProperty("User-Agent", "FactSpeed-Mobile");
            int code = connexion.getResponseCode();
            if (code != 200) {
                call.reject("Téléchargement refusé par le serveur (HTTP " + code + ")");
                return;
            }
            // Redirection suivie : l'adresse d'arrivée doit être autorisée aussi.
            if (!urlAutorisee(connexion.getURL().toString())) {
                call.reject("Redirection vers un serveur non autorisé — téléchargement refusé");
                return;
            }
            long total = connexion.getContentLength();
            File apk = fichierMiseAJour();
            File dossier = apk.getParentFile();
            if (!dossier.exists() && !dossier.mkdirs()) {
                call.reject("Impossible de préparer le dossier de mise à jour");
                return;
            }
            MessageDigest controle = MessageDigest.getInstance("SHA-256");
            boolean abandonne = false;
            try (InputStream entree = connexion.getInputStream(); FileOutputStream sortie = new FileOutputStream(apk)) {
                byte[] tampon = new byte[64 * 1024];
                long recu = 0;
                long derniereNotification = 0;
                int n;
                while ((n = entree.read(tampon)) != -1) {
                    if (annule) {
                        abandonne = true;
                        break;
                    }
                    sortie.write(tampon, 0, n);
                    controle.update(tampon, 0, n);
                    recu += n;
                    long maintenant = System.currentTimeMillis();
                    if (maintenant - derniereNotification >= 250) {
                        derniereNotification = maintenant;
                        notifier(recu, total);
                    }
                }
                sortie.getFD().sync();
            }
            if (abandonne) {
                apk.delete();
                call.reject("Téléchargement annulé");
                return;
            }
            String empreinte = hex(controle.digest());
            if (!empreinte.equals(empreinteAttendue)) {
                apk.delete();
                call.reject("Fichier téléchargé corrompu ou remplacé (empreinte différente) — mise à jour abandonnée");
                return;
            }
            notifier(apk.length(), apk.length());
            JSObject r = new JSObject();
            r.put("ok", true);
            r.put("taille", apk.length());
            r.put("sha256", empreinte);
            call.resolve(r);
        } catch (Exception e) {
            File apk = fichierMiseAJour();
            if (apk.exists()) {
                apk.delete();
            }
            call.reject("Téléchargement impossible : " + e.getMessage());
        } finally {
            if (connexion != null) {
                connexion.disconnect();
            }
        }
    }

    private void notifier(long recu, long total) {
        JSObject p = new JSObject();
        p.put("recu", recu);
        p.put("total", total);
        notifyListeners("downloadProgress", p);
    }

    /** Lance l'installateur d'Android sur le fichier téléchargé.
     *  Répond { ok:false, raison:"autorisation" } si l'utilisateur doit d'abord
     *  autoriser « sources inconnues » (ouvrirReglageInstallation). */
    @PluginMethod
    public void installer(PluginCall call) {
        File apk = fichierMiseAJour();
        if (!apk.exists() || apk.length() == 0) {
            call.reject("Aucune mise à jour téléchargée");
            return;
        }
        if (!peutInstaller()) {
            JSObject r = new JSObject();
            r.put("ok", false);
            r.put("raison", "autorisation");
            call.resolve(r);
            return;
        }
        try {
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(uri, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(i);
            JSObject r = new JSObject();
            r.put("ok", true);
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Impossible de lancer l'installation : " + e.getMessage());
        }
    }

    @Override
    protected void handleOnDestroy() {
        annule = true;
        filTelechargement.shutdownNow();
        super.handleOnDestroy();
    }
}
