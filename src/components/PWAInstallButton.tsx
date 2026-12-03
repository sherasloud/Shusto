import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ className = '' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`w-full flex items-center justify-center gap-2 rounded-2xl bg-[#009cff] hover:bg-sky-600 px-4 py-3 text-sm font-bold text-white shadow-sm shadow-sky-500/20 active:scale-[0.98] transition-all cursor-pointer ${className}`}
      >
        <Download size={18} />
        <span>Shusto অ্যাপ ইনস্টল করুন</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`w-full flex items-center justify-center gap-2 rounded-2xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-4 py-2.5 text-xs font-bold text-sky-700 transition-all cursor-pointer ${className}`}
        >
          <Smartphone size={16} />
          <span>iPhone / iPad-এ অ্যাপ ইনস্টল করুন</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 text-left">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-slate-900">iPhone / iPad-এ ইনস্টল করুন</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X size={18} />
                </button>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed space-y-1.5">
                <span className="block">১. Safari ব্রাউজারের নিচের/উপরের <strong>Share</strong> আইকনে ট্যাপ করুন।</span>
                <span className="block">২. নিচে স্ক্রল করে <strong>Add to Home Screen</strong> বাটনে চাপুন।</span>
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-2xl bg-[#009cff] hover:bg-sky-600 py-2.5 text-sm font-bold text-white transition-colors cursor-pointer"
              >
                বুঝেছি
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-4 left-4 z-[200] flex items-center gap-2 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-white shadow-lg">
      <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
      <span>অফলাইন মোড — সংরক্ষিত ডেটা দেখানো হচ্ছে</span>
    </div>
  );
};
