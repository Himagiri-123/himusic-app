package com.himusic.app;

import android.app.Activity;
import android.content.Intent;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.tasks.Task;

/**
 * Optional Google Sign-In (free). Google blocks OAuth inside WebViews, so the sign-in runs natively
 * and hands the web app a Google ID token, which the server verifies.
 * Needs: an Android OAuth client (package com.himusic.app + the keystore's SHA-1) in the same
 * Google Cloud project as the Web client ID passed in from the app.
 */
@CapacitorPlugin(name = "GoogleAuth")
public class GoogleAuthPlugin extends Plugin {
    private GoogleSignInClient client(String webClientId) {
        GoogleSignInOptions gso = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                .requestIdToken(webClientId)
                .requestEmail()
                .requestProfile()
                .build();
        return GoogleSignIn.getClient(getActivity(), gso);
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        String clientId = call.getString("clientId");
        if (clientId == null || clientId.isEmpty()) {
            call.reject("Missing Google client id");
            return;
        }
        try {
            GoogleSignInClient c = client(clientId);
            // always show the account picker (also makes "Switch account" work)
            c.signOut().addOnCompleteListener(t -> startActivityForResult(call, c.getSignInIntent(), "onSignIn"));
        } catch (Exception e) {
            call.reject("Google sign-in unavailable");
        }
    }

    @ActivityCallback
    private void onSignIn(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK) {
            call.reject("cancelled");
            return;
        }
        try {
            Intent data = result.getData();
            Task<GoogleSignInAccount> task = GoogleSignIn.getSignedInAccountFromIntent(data);
            GoogleSignInAccount acc = task.getResult(ApiException.class);
            JSObject out = new JSObject();
            out.put("idToken", acc.getIdToken());
            out.put("name", acc.getDisplayName());
            out.put("picture", acc.getPhotoUrl() != null ? acc.getPhotoUrl().toString() : "");
            call.resolve(out);
        } catch (ApiException e) {
            call.reject(e.getStatusCode() == 12501 ? "cancelled" : "Google sign-in failed (" + e.getStatusCode() + ")");
        } catch (Exception e) {
            call.reject("Google sign-in failed");
        }
    }

    @PluginMethod
    public void signOut(PluginCall call) {
        try {
            GoogleSignInClient c = GoogleSignIn.getClient(getActivity(), GoogleSignInOptions.DEFAULT_SIGN_IN);
            c.signOut().addOnCompleteListener(t -> call.resolve());
        } catch (Exception e) {
            call.resolve();
        }
    }
}
