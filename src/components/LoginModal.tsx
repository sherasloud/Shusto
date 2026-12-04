import React, { useState } from 'react';
import { GoogleAuthProvider, signInWithPopup, signInWithRedirect } from 'firebase/auth';
import { ShieldCheck, AlertTriangle, RefreshCw, X } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { isNativePlatform } from '../utils/api';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function LoginModal({ isOpen, onClose, onSuccess }: LoginModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    if (isLoading) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      // Direct clean popup sign-in without double redirection
      const result = await signInWithPopup(auth, googleProvider);
      if (result?.user) {
        onSuccess();
        onClose();
      }
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr: any) {
          setErrorMsg(redirectErr?.message || 'গুগল সাইন ইন শুরু করতে সমস্যা হয়েছে।');
        }
      } else if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('সাইন ইন পপআপ বন্ধ করা হয়েছে। আবার চেষ্টা করুন।');
      } else {
        setErrorMsg(err?.message || 'গুগল সাইন ইন ব্যর্থ হয়েছে। আবার চেষ্টা করুন।');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm bg-white rounded-[32px] p-8 shadow-2xl border border-slate-100 text-center space-y-6">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
        >
          <X size={20} />
        </button>

        <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-2xl overflow-hidden border border-slate-100 shadow-sm mx-auto">
          <img src="/pwa-192x192.png" alt="Shusto" className="w-full h-full object-cover" />
        </div>

        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Shusto Login</h2>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
            নিরাপদে গুগল একাউন্টের মাধ্যমে লগইন করতে নিচে ক্লিক করুন।
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs text-left flex items-start gap-2">
            <AlertTriangle size={16} className="shrink-0 mt-0.5 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-3 py-3.5 px-6 bg-slate-900 hover:bg-slate-800 disabled:opacity-70 text-white rounded-2xl font-bold shadow-md active:scale-[0.98] transition-all text-sm cursor-pointer"
        >
          {isLoading ? (
            <RefreshCw size={18} className="animate-spin" />
          ) : (
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
          )}
          <span>{isLoading ? 'সাইন ইন হচ্ছে...' : 'Continue with Google'}</span>
        </button>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck size={13} className="text-sky-500" />
          <span>১০০% নিরাপদ ও বিশ্বস্ত অথেনটিকেশন</span>
        </div>
      </div>
    </div>
  );
}
