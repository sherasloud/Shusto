import React, { useEffect, useState } from 'react';
import { getRedirectResult, GoogleAuthProvider, OAuthCredential, signInWithPopup, signInWithRedirect } from 'firebase/auth';
import { ShieldCheck, ExternalLink, AlertTriangle, RefreshCw } from 'lucide-react';
import { auth, googleProvider } from '../firebase';

export const NATIVE_AUTH_RELAY_KEY = 'shusto_native_app_auth';

export function isNativeAppAuthRelay(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('native_app_auth') === '1') {
      sessionStorage.setItem(NATIVE_AUTH_RELAY_KEY, '1');
      return true;
    }
    return sessionStorage.getItem(NATIVE_AUTH_RELAY_KEY) === '1';
  } catch {
    return false;
  }
}

export function NativeAuthBridge() {
  const [status, setStatus] = useState<'ready' | 'signing_in' | 'redirecting' | 'error'>('ready');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deepLinkUrl, setDeepLinkUrl] = useState<string | null>(null);

  const buildDeepLink = (cred: OAuthCredential | null): string | null => {
    if (!cred) return null;
    const hash = new URLSearchParams();
    if (cred.idToken) hash.set('id_token', cred.idToken);
    if (cred.accessToken) hash.set('access_token', cred.accessToken);
    if (!hash.toString()) return null;
    return `safe.shusto.app://auth-callback#${hash.toString()}`;
  };

  const completeAndReturnToApp = (cred: OAuthCredential | null) => {
    const url = buildDeepLink(cred);
    if (!url) {
      setErrorMsg('গুগল সাইন ইন টোকেন পাওয়া যায়নি। দয়া করে আবার চেষ্টা করুন।');
      setStatus('error');
      return;
    }
    try {
      sessionStorage.removeItem(NATIVE_AUTH_RELAY_KEY);
    } catch {}
    setDeepLinkUrl(url);
    setStatus('redirecting');
    window.location.replace(url);
  };

  useEffect(() => {
    let mounted = true;
    getRedirectResult(auth)
      .then((res) => {
        if (!mounted || !res) return;
        const cred = GoogleAuthProvider.credentialFromResult(res);
        completeAndReturnToApp(cred);
      })
      .catch((err: any) => {
        if (!mounted) return;
        const code = err?.code || '';
        const msg = err?.message || '';
        if (code && !msg.includes('missing initial state')) {
          setErrorMsg(msg || 'গুগল অথেনটিকেশনে সমস্যা হয়েছে।');
          setStatus('error');
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleContinueWithGoogle = async () => {
    if (status === 'signing_in') return;
    setErrorMsg(null);
    setStatus('signing_in');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const cred = GoogleAuthProvider.credentialFromResult(result);
      completeAndReturnToApp(cred);
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        try {
          sessionStorage.setItem(NATIVE_AUTH_RELAY_KEY, '1');
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr: any) {
          setErrorMsg(redirectErr?.message || 'গুগল সাইন ইন শুরু করতে সমস্যা হয়েছে।');
          setStatus('error');
          return;
        }
      }
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('সাইন ইন পপআপ বন্ধ করা হয়েছে। আবার চেষ্টা করুন।');
      } else {
        setErrorMsg(err?.message || 'গুগল সাইন ইন ব্যর্থ হয়েছে। আবার চেষ্টা করুন।');
      }
      setStatus('error');
    }
  };

  const handleCancelToWeb = () => {
    try {
      sessionStorage.removeItem(NATIVE_AUTH_RELAY_KEY);
    } catch {}
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-sm w-full bg-white rounded-3xl shadow-xl p-8 text-center border border-slate-100 space-y-5">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-2xl overflow-hidden border border-slate-100 shadow-sm mx-auto">
          <img src="/pwa-192x192.png" alt="Shusto" className="w-full h-full object-cover" />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-slate-900">Shusto Safe Login</h1>
          <p className="text-xs text-slate-500 mt-1.5">
            অ্যাপে নিরাপদে প্রবেশ করতে আপনার Google অ্যাকাউন্ট নির্বাচন করুন।
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs text-left flex items-start gap-2">
            <AlertTriangle size={16} className="shrink-0 mt-0.5 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {status === 'redirecting' && deepLinkUrl ? (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-2xl p-3">
              লগইন সফল হয়েছে! এখন Shusto অ্যাপে ফিরে যাওয়া হচ্ছে...
            </p>
            <a
              href={deepLinkUrl}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-6 bg-[#009cff] hover:bg-sky-600 text-white rounded-2xl font-bold shadow-md text-sm transition-all"
            >
              <span>Shusto অ্যাপে ফিরে যান</span>
              <ExternalLink size={16} />
            </a>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleContinueWithGoogle}
            disabled={status === 'signing_in'}
            className="w-full flex items-center justify-center gap-3 py-3.5 px-6 bg-slate-900 hover:bg-slate-800 disabled:opacity-70 text-white rounded-2xl font-bold shadow-md active:scale-[0.98] transition-all text-sm cursor-pointer"
          >
            {status === 'signing_in' ? (
              <RefreshCw size={18} className="animate-spin" />
            ) : (
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
            )}
            <span>{status === 'signing_in' ? 'সাইন ইন হচ্ছে...' : 'Continue with Google'}</span>
          </button>
        )}

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck size={13} className="text-sky-500" />
            Secure OAuth
          </span>
          <button
            type="button"
            onClick={handleCancelToWeb}
            className="text-slate-500 hover:text-slate-700 underline cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
