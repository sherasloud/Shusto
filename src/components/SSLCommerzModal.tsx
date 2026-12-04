import React, { useState } from 'react';
import { X, ExternalLink, ShieldCheck, RefreshCw } from 'lucide-react';
import { Browser } from '@capacitor/browser';
import { isNativePlatform } from '../utils/api';

interface SSLCommerzModalProps {
  isOpen: boolean;
  gatewayUrl: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function SSLCommerzModal({ isOpen, gatewayUrl, onClose, onSuccess }: SSLCommerzModalProps) {
  const [loading, setLoading] = useState(true);

  if (!isOpen || !gatewayUrl) return null;

  // On native Android/iOS app, use Capacitor Browser (Chrome Custom Tabs / SFSafariViewController) inside the app seamlessly
  React.useEffect(() => {
    if (isNativePlatform() && gatewayUrl) {
      Browser.open({ url: gatewayUrl, toolbarColor: '#0f172a' }).catch(() => {});
    }
  }, [gatewayUrl]);

  if (isNativePlatform()) {
    return (
      <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
        <div className="bg-white rounded-3xl p-6 text-center max-w-xs space-y-4 shadow-2xl">
          <div className="w-12 h-12 bg-sky-50 text-sky-500 rounded-full flex items-center justify-center mx-auto">
            <ShieldCheck size={24} />
          </div>
          <h3 className="font-bold text-slate-900 text-base">SSLCommerz পেমেন্ট ব্রাউজার</h3>
          <p className="text-xs text-slate-500">আপনার মোবাইল ব্রাউজারে সিকিউর পেমেন্ট উইন্ডো খোলা হয়েছে। পেমেন্ট সম্পন্ন করে অ্যাপে ফিরে আসুন।</p>
          <div className="flex gap-2">
            <button
              onClick={() => Browser.open({ url: gatewayUrl, toolbarColor: '#0f172a' }).catch(() => {})}
              className="flex-1 py-3 bg-sky-500 text-white font-bold rounded-xl text-xs"
            >
              আবার খুলুন
            </button>
            <button
              onClick={onClose}
              className="flex-1 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl text-xs"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl h-[90vh] max-h-[750px] bg-white rounded-[32px] shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center border border-sky-500/30">
              <ShieldCheck size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight">SSLCommerz Secure Payment</h3>
              <p className="text-[10px] text-slate-400">অফিসিয়াল পেমেন্ট গেটওয়ে</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={gatewayUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold rounded-xl inline-flex items-center gap-1 transition-all"
            >
              <span>ব্রাউজারে খুলুন</span>
              <ExternalLink size={12} />
            </a>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* iFrame Container */}
        <div className="relative flex-1 bg-slate-50 w-full overflow-hidden">
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white z-10">
              <RefreshCw size={28} className="text-sky-500 animate-spin" />
              <p className="text-xs font-semibold text-slate-500">পেমেন্ট গেটওয়ে লোড হচ্ছে...</p>
            </div>
          )}
          <iframe
            src={gatewayUrl}
            title="SSLCommerz Payment Gateway"
            className="w-full h-full border-0"
            onLoad={() => setLoading(false)}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
          />
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>পেমেন্ট সম্পন্ন হলে ওয়ালেট স্বয়ংক্রিয়ভাবে আপডেট হবে।</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-xl transition-all"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );
}
