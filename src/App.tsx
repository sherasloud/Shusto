import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './AuthContext';
import { LanguageProvider } from './LanguageContext';
import { APIProvider } from '@vis.gl/react-google-maps';
import { Login } from './components/Login';
import { Sidebar } from './components/Sidebar';
import { Home } from './components/Home';
import { MedicineStore } from './components/MedicineStore';
import { Prescriptions } from './components/Prescriptions';
import { DoctorDirectory } from './components/DoctorDirectory';
import { DoctorProfile } from './components/DoctorProfile';
import { LabTests } from './components/LabTests';
import { AdminDashboard } from './components/AdminDashboard';
import { DoctorDashboard } from './components/DoctorDashboard';
import { PharmacyDashboard } from './components/PharmacyDashboard';
import { PhysioDashboard } from './components/PhysioDashboard';
import { HospitalDashboard } from './components/HospitalDashboard';
import { AmbulanceDashboard } from './components/AmbulanceDashboard';
import { LabDashboard } from './components/LabDashboard';
import { InvestorDashboard } from './components/InvestorDashboard';
import { ServiceDirectory } from './components/ServiceDirectory';
import { GenericProviderDashboard } from './components/GenericProviderDashboard';
import { Wallet } from './components/Wallet';
import { Profile } from './components/Profile';
import { PrivacyPolicy } from './components/PrivacyPolicy';
import { AboutUs } from './components/AboutUs';
import { Settings } from './components/Settings';
import { MySQLMigrationHub } from './components/MySQLMigrationHub';
import { VideoCall } from './components/VideoCall';
import { MyOrders } from './components/MyOrders';
import { Messages } from './components/Messages';
import { BottomNav } from './components/BottomNav';
import { Welcome } from './components/Welcome';
import { ShopRegistration } from './components/ShopRegistration';
import { OfflineIndicator } from './components/PWAInstallButton';
import { NativeAuthBridge, isNativeAppAuthRelay } from './components/NativeAuthBridge';
import { isNativePlatform } from './utils/api';
import { collection, query, where, onSnapshot, doc, updateDoc, getDocs, limit, setDoc } from 'firebase/firestore';
import { MEDICINE_PRESETS } from './constants/medicinesData';
import { LAB_SERVICES_PRESETS, PHYSIO_SERVICES_PRESETS } from './constants';
import { db } from './firebase';
import { AlertCircle, Phone, PhoneOff, Video, Shield, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

function AuthHandlerRecovery() {
  const [stalled, setStalled] = useState(false);

  useEffect(() => {
    let active = true;
    const recover = async () => {
      try {
        const key = 'shusto_sw_auth_recovered';
        const alreadyTried = sessionStorage.getItem(key) === window.location.href;
        if ('serviceWorker' in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          if (regs.length > 0 && !alreadyTried) {
            sessionStorage.setItem(key, window.location.href);
            await Promise.all(regs.map((r) => r.unregister()));
            window.location.reload();
            return;
          }
        }
      } catch (e) {
        console.warn('Auth handler SW recovery notice:', e);
      }
      setTimeout(() => {
        if (active) setStalled(true);
      }, 2500);
    };
    recover();
    return () => { active = false; };
  }, []);

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white p-6">
      <div className="text-center max-w-xs space-y-3">
        <div className="w-8 h-8 border-2 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs text-slate-300">Authenticating...</p>
        {stalled && (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-2 px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold rounded-xl cursor-pointer"
          >
            পুনরায় চেষ্টা করুন (Retry)
          </button>
        )}
      </div>
    </div>
  );
}
import { 
  startIncomingCallAlert, 
  stopIncomingCallAlert, 
  requestCallNotificationPermission,
  showAppNotification
} from './utils/callNotification';
import { safeStorage } from './utils/safeStorage';

function AppContent() {
  const { user, loading, error } = useAuth();

  // Auto-seed Firestore collections if empty once on startup so Firebase has real documents
  useEffect(() => {
    const autoSeedFirestore = async () => {
      try {
        const medsSnap = await getDocs(query(collection(db, 'medicines'), limit(1)));
        if (medsSnap.empty) {
          for (let i = 0; i < MEDICINE_PRESETS.length; i++) {
            const med = MEDICINE_PRESETS[i];
            await setDoc(doc(db, 'medicines', `med_${i}`), med);
          }
        }
        const labsSnap = await getDocs(query(collection(db, 'labTests'), limit(1)));
        if (labsSnap.empty) {
          for (let i = 0; i < LAB_SERVICES_PRESETS.length; i++) {
            const lab = LAB_SERVICES_PRESETS[i];
            await setDoc(doc(db, 'labTests', `lab_${i}`), lab);
          }
        }
        const physioSnap = await getDocs(query(collection(db, 'physioServices'), limit(1)));
        if (physioSnap.empty) {
          for (let i = 0; i < PHYSIO_SERVICES_PRESETS.length; i++) {
            const p = PHYSIO_SERVICES_PRESETS[i];
            await setDoc(doc(db, 'physioServices', `physio_${i}`), p);
          }
        }
      } catch (e) {
        console.warn("Auto-seed Firestore check:", e);
      }
    };
    autoSeedFirestore();

    
  }, []);

  const isPrivacyPath = () => {
    const path = window.location.pathname.toLowerCase();
    const params = new URLSearchParams(window.location.search);
    return (
      path.includes('privacy') || 
      path.includes('terms') || 
      path.includes('policy') || 
      params.get('tab') === 'privacy' || 
      params.get('privacy') === 'true'
    );
  };

  const isAboutPath = () => {
    const path = window.location.pathname.toLowerCase();
    const params = new URLSearchParams(window.location.search);
    return (
      path.includes('about') || 
      path.includes('founder') || 
      path.includes('ceo') || 
      params.get('tab') === 'about' || 
      params.get('about') === 'true'
    );
  };

  const isSettingsPath = () => {
    const path = window.location.pathname.toLowerCase();
    const params = new URLSearchParams(window.location.search);
    return (
      path.includes('settings') || 
      params.get('tab') === 'settings'
    );
  };

  const [activeTab, setActiveTab] = useState(() => {
    if (isPrivacyPath()) {
      return 'privacy';
    }
    if (isAboutPath()) {
      return 'about';
    }
    if (isSettingsPath()) {
      return 'settings';
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment')) {
      return 'wallet';
    }
    return 'dashboard';
  });

  useEffect(() => {
    const handleLocationChange = () => {
      if (isPrivacyPath()) {
        setActiveTab('privacy');
      } else if (isAboutPath()) {
        setActiveTab('about');
      } else if (isSettingsPath()) {
        setActiveTab('settings');
      }
    };
    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [incomingCall, setIncomingCall] = useState<{ 
    id: string; 
    channel: string; 
    doctorId: string; 
    doctorName?: string;
    appointmentId?: string;
  } | null>(null);
  const [activeCallSession, setActiveCallSession] = useState<{
    id: string;
    channel: string;
    doctorId: string;
    doctorName?: string;
    appointmentId?: string;
  } | null>(null);
  const [hasSeenWelcome, setHasSeenWelcome] = useState(() => {
    try {
      return safeStorage.getItem('hasSeenWelcome') === 'true';
    } catch (e) {
      return true;
    }
  });

  const [doctorProfileId, setDoctorProfileId] = useState<string | null>(null);

  useEffect(() => {
    const handleSwitchTab = (e: any) => {
      if (typeof e.detail === 'object' && e.detail.tab === 'doctorProfile') {
        setDoctorProfileId(e.detail.doctorId);
        setActiveTab('dashboard'); // Stay on dashboard
      } else {
        setDoctorProfileId(null);
        setActiveTab(e.detail);
      }
    };
    window.addEventListener('switchTab', handleSwitchTab);
    return () => window.removeEventListener('switchTab', handleSwitchTab);
  }, []);

  // Request browser push notification permission on login/mount
  useEffect(() => {
    if (user) {
      requestCallNotificationPermission().catch(() => {});
    }
  }, [user]);

  // Listen for incoming calls for patients
  useEffect(() => {
    if (!user || user.role !== 'user') return;

    const q = query(
      collection(db, 'callSessions'),
      where('patientId', '==', user.uid),
      where('status', '==', 'waiting')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const callDoc = snapshot.docs[0];
        const callData = callDoc.data();
        const callObj = { 
          id: callDoc.id,
          channel: callData.channelName, 
          doctorId: callData.doctorId,
          doctorName: callData.doctorName,
          appointmentId: callData.appointmentId
        };
        setIncomingCall(callObj);
        startIncomingCallAlert(callData.doctorName);
      } else {
        setIncomingCall(null);
        stopIncomingCallAlert();
      }
    }, (err) => {
      console.error("[App] Incoming call snapshot error:", err);
    });

    return () => {
      unsubscribe();
      stopIncomingCallAlert();
    };
  }, [user]);

  // 1. Patient Notification: "Doctor Accepted your Appointment!"
  const initialPatientApptsLoaded = React.useRef(false);
  const knownConfirmedApptIds = React.useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!user || user.role !== 'user') return;

    const q = query(
      collection(db, 'appointments'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!initialPatientApptsLoaded.current) {
        // Record existing confirmed appointments on initial load
        snapshot.docs.forEach((docSnap) => {
          const data = docSnap.data();
          if (data.status === 'confirmed') {
            knownConfirmedApptIds.current.add(docSnap.id);
          }
        });
        initialPatientApptsLoaded.current = true;
        return;
      }

      // Check doc changes for new confirmation
      snapshot.docChanges().forEach((change) => {
        const data = change.doc.data();
        const apptId = change.doc.id;

        if (data.status === 'confirmed' && !knownConfirmedApptIds.current.has(apptId)) {
          knownConfirmedApptIds.current.add(apptId);

          const docName = data.doctorName ? `Dr. ${data.doctorName}` : 'ডাক্তার';
          showAppNotification({
            title: '🎉 Doctor Accepted your Appointment!',
            body: `${docName} আপনার অ্যাপয়েন্টমেন্ট গ্রহণ করেছেন! ভিডিও কলের জন্য প্রস্তুত থাকুন।`,
            tag: `appt-confirmed-${apptId}`
          });
        }
      });
    }, (err) => {
      console.warn("Patient appointments notification listener error:", err);
    });

    return () => unsubscribe();
  }, [user]);

  // 2. Doctor Notification: "New Appointment Request!"
  const initialDoctorApptsLoaded = React.useRef(false);
  const knownPendingApptIds = React.useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!user || user.role !== 'doctor') return;

    const q = query(
      collection(db, 'appointments'),
      where('targetId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!initialDoctorApptsLoaded.current) {
        snapshot.docs.forEach((docSnap) => {
          knownPendingApptIds.current.add(docSnap.id);
        });
        initialDoctorApptsLoaded.current = true;
        return;
      }

      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          const data = change.doc.data();
          const apptId = change.doc.id;

          if (!knownPendingApptIds.current.has(apptId) && data.status === 'pending') {
            knownPendingApptIds.current.add(apptId);

            const patientName = data.userName || 'একজন রোগী';
            showAppNotification({
              title: '📋 New Appointment Request!',
              body: `${patientName} নতুন অ্যাপয়েন্টমেন্ট বুকিং অনুরোধ পাঠিয়েছেন। কনফার্ম করতে ক্লিক করুন।`,
              tag: `appt-new-${apptId}`
            });
          }
        }
      });
    }, (err) => {
      console.warn("Doctor appointments notification listener error:", err);
    });

    return () => unsubscribe();
  }, [user]);

  // Listen to active call session status to gracefully exit if doctor ends the call
  useEffect(() => {
    if (!activeCallSession) return;

    const unsubDoc = onSnapshot(doc(db, 'callSessions', activeCallSession.id), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.status === 'ended' || data.status === 'declined') {
          setActiveCallSession(null);
        }
      } else {
        setActiveCallSession(null);
      }
    }, (err) => {
      console.error("[App] Active call session listener error:", err);
    });

    return () => unsubDoc();
  }, [activeCallSession]);

  const handleAcceptCall = async () => {
    if (!incomingCall) return;
    const callToJoin = { ...incomingCall };
    stopIncomingCallAlert();
    setIncomingCall(null);
    setActiveCallSession(callToJoin);

    try {
      await updateDoc(doc(db, 'callSessions', callToJoin.id), { 
        status: 'active',
        patientJoinedCall: true,
        joinedAt: new Date().toISOString()
      });

      if (callToJoin.appointmentId) {
        await updateDoc(doc(db, 'appointments', callToJoin.appointmentId), { 
          patientJoinedCall: true 
        });
      }
    } catch (e) {
      console.error("Error updating call session to active:", e);
    }
  };

  const handleDeclineCall = async () => {
    if (!incomingCall) return;
    const callId = incomingCall.id;
    stopIncomingCallAlert();
    setIncomingCall(null);

    try {
      await updateDoc(doc(db, 'callSessions', callId), { 
        status: 'declined',
        declinedAt: new Date().toISOString()
      });
    } catch (e) {
      console.error("Error declining call session:", e);
    }
  };

  if (window.location.pathname.startsWith('/__/')) {
    return <AuthHandlerRecovery />;
  }

  const isAuthDomain = window.location.hostname === 'auth.shusto.com';
  const isAuthHandlerPath = window.location.pathname.includes('/__/auth/');

  if (isAuthDomain && !isAuthHandlerPath) {
    if (!user) {
      return (
        <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900/90 backdrop-blur-xl border border-sky-500/30 rounded-[32px] p-8 text-center shadow-[0_0_50px_rgba(14,165,233,0.15)] text-white">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-tr from-sky-600 to-cyan-400 rounded-2xl mb-6 shadow-lg shadow-sky-500/20">
              <ShieldCheck size={40} className="text-white" />
            </div>
            <h1 className="text-2xl font-black mb-2 tracking-tight">Shusto Auth Portal</h1>
            <p className="text-slate-400 text-sm mb-6">নিরাপদে গুগল একাউন্টের মাধ্যমে লগইন করতে নিচে ক্লিক করুন।</p>
            <Login />
          </div>
        </div>
      );
    } else {
      return (
        <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 text-white text-center">
          <div className="max-w-md w-full bg-slate-900/90 border border-sky-500/30 rounded-[32px] p-8 shadow-xl">
            <div className="w-16 h-16 bg-sky-500/20 text-sky-400 rounded-full flex items-center justify-center mx-auto mb-4 border border-sky-500/30">
              <ShieldCheck size={32} />
            </div>
            <h2 className="text-2xl font-bold mb-2">স্বাগতম, {user.displayName || user.email}!</h2>
            <p className="text-slate-400 text-sm mb-6">আপনি সফলভাবে Shusto Auth পোর্টালে লগইন করেছেন।</p>
            <a
              href="https://shusto.com"
              className="w-full py-4 px-6 bg-gradient-to-r from-sky-500 to-cyan-500 text-white rounded-2xl font-bold block shadow-lg shadow-sky-500/20 hover:scale-105 transition-all text-center"
            >
              মূল সাইটে প্রবেশ করুন (Shusto.com)
            </a>
          </div>
        </div>
      );
    }
  }

  if (loading && user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-sky-500/20 border-t-sky-500 rounded-full animate-spin" />
          <p className="text-slate-500 font-medium">Shusto App লোড হচ্ছে...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-4">
          <AlertCircle size={32} />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">সংযোগ সমস্যা</h2>
        <p className="text-slate-500 mb-6 max-w-xs">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="px-8 py-3 bg-sky-500 text-white font-bold rounded-2xl shadow-lg shadow-sky-500/20"
        >
          আবার চেষ্টা করুন
        </button>
      </div>
    );
  }

  if (!user) {
    if (activeTab === 'privacy' || isPrivacyPath()) {
      return (
        <div className="min-h-screen bg-slate-50 py-6 px-4">
          <PrivacyPolicy onBack={() => { window.location.href = '/'; }} />
        </div>
      );
    }
    if (activeTab === 'about' || isAboutPath()) {
      return (
        <div className="min-h-screen bg-slate-50">
          <AboutUs onBack={() => { window.location.href = '/'; }} />
        </div>
      );
    }
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center border border-slate-100">
          <Login />
        </div>
      </div>
    );
  }

  // Active Video Call Room for Patient
  if (activeCallSession) {
    return (
      <VideoCall 
        channelName={activeCallSession.channel} 
        role="host" 
        patientId={user.uid}
        patientName={user.displayName || 'Patient'}
        onEnd={async () => {
          const callId = activeCallSession.id;
          setActiveCallSession(null);
          try {
            await updateDoc(doc(db, 'callSessions', callId), { status: 'ended' });
          } catch (e) {
            console.error("Error ending call session:", e);
          }
        }} 
      />
    );
  }

  const renderContent = () => {
    // If not on dashboard, show the selected tab for everyone
    if (activeTab !== 'dashboard') {
      switch (activeTab) {
        case 'profile': return <Profile onOpenAbout={() => setActiveTab('about')} onOpenSettings={() => setActiveTab('settings')} />;
        case 'settings': return <Settings onBack={() => setActiveTab('dashboard')} onNavigate={(tab) => setActiveTab(tab)} />;
        case 'mysql-migration': return <MySQLMigrationHub onClose={() => setActiveTab('settings')} />;
        case 'about': return <AboutUs onBack={() => setActiveTab('dashboard')} />;
        case 'messages': return <Messages />;
        case 'orders': return <MyOrders />;
        case 'new-shop': return <ShopRegistration />;
        case 'privacy': return <PrivacyPolicy onBack={() => setActiveTab('dashboard')} />;
        case 'medicine': return <MedicineStore />;
        case 'prescriptions': return <Prescriptions />;
        case 'doctors': return <DoctorDirectory />;
        case 'lab': return <ServiceDirectory type="lab" title="ল্যাব টেস্ট ও সেন্টার" description="আপনার নিকটস্থ ডায়াগনস্টিক সেন্টার খুঁজুন এবং টেস্ট বুক করুন।" />;
        case 'wallet': return <Wallet />;
        case 'physio': return <ServiceDirectory type="physio" title="ফিজিওথেরাপি সেন্টার" description="আপনার সুস্থতার জন্য বিশেষজ্ঞ ফিজিওথেরাপিস্টদের সাথে যোগাযোগ করুন।" />;
        case 'hospital': return <ServiceDirectory type="hospital" title="হাসপাতাল" description="সেরা মানের হাসপাতাল এবং ক্লিনিকাল সেন্টার খুঁজুন।" />;
        case 'ambulance': return <ServiceDirectory type="ambulance" title="অ্যাম্বুলেন্স সার্ভিস" description="জরুরী অ্যাম্বুলেন্স সেবা ২৪/৭ পাওয়া যাচ্ছে।" />;
        case 'nursing': return <ServiceDirectory type="nursing" title="নার্সিং সার্ভিস" description="বিশেষজ্ঞ নার্স ও স্বাস্থ্যকর্মীদের সেবা নিন আপনার ঘরেই।" />;
        case 'nutritionist': return <ServiceDirectory type="nutritionist" title="পুষ্টিবিদ (Nutritionist)" description="বিশেষজ্ঞ পুষ্টিবিদদের পরামর্শ নিন এবং আপনার ডায়েট প্ল্যান তৈরি করুন।" />;
        default: break;
      }
    }

    // Role-based dashboard routing (when activeTab is 'dashboard')
    if (user.role === 'admin') return <AdminDashboard />;
    if (user.role === 'doctor') return <DoctorDashboard />;
    if (user.role === 'pharmacy') return <PharmacyDashboard />;
    if (user.role === 'physio') return <PhysioDashboard />;
    if (user.role === 'hospital') return <HospitalDashboard />;
    if (user.role === 'ambulance') return <AmbulanceDashboard />;
    if (user.role === 'lab') return <LabDashboard />;
    if (user.role === 'nursing') return <GenericProviderDashboard type="nursing" title="নার্সিং ড্যাশবোর্ড" description="আপনার নার্সিং সার্ভিসের অনুরোধ এবং প্রোফাইল ম্যানেজ করুন।" />;
    if (user.role === 'nutritionist') return <GenericProviderDashboard type="nutritionist" title="পুষ্টিবিদ ড্যাশবোর্ড" description="আপনার রোগীদের ডায়েট চার্ট এবং অ্যাপয়েন্টমেন্ট ম্যানেজ করুন।" />;
    if (user.role === 'investor') return <InvestorDashboard />;
    
    // Default patient dashboard
    return <Home />;
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
      />
      
      {/* WhatsApp / Messenger Style Incoming Call Modal Overlay */}
      <AnimatePresence>
        {incomingCall && (
          <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
            {/* Backdrop with ripple glow */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-2xl"
            />

            <motion.div 
              initial={{ opacity: 0, scale: 0.85, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: 30 }}
              className="relative w-full max-w-sm bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 text-white rounded-[40px] p-8 shadow-[0_0_60px_rgba(14,165,233,0.3)] border border-sky-500/30 overflow-hidden"
            >
              {/* Background ambient pulse circles */}
              <div className="absolute -top-24 -left-24 w-48 h-48 bg-sky-500/20 rounded-full blur-3xl pointer-events-none animate-pulse" />
              <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-sky-500/20 rounded-full blur-3xl pointer-events-none animate-pulse" />

              <div className="flex flex-col items-center text-center relative z-10">
                {/* Pulsing Avatar with Waves */}
                <div className="relative mb-6">
                  <div className="absolute inset-0 rounded-full bg-sky-500/30 animate-ping duration-1000 scale-125" />
                  <div className="absolute -inset-3 rounded-full bg-sky-500/20 animate-pulse" />
                  <div className="w-24 h-24 bg-gradient-to-tr from-sky-600 to-cyan-400 rounded-full flex items-center justify-center shadow-xl relative z-10 border-4 border-slate-900">
                    <Video size={42} className="text-white animate-pulse" />
                  </div>
                  <div className="absolute bottom-0 right-0 w-6 h-6 bg-sky-500 border-2 border-slate-900 rounded-full z-20" />
                </div>

                <div className="inline-flex items-center gap-2 px-3 py-1 bg-sky-500/10 border border-sky-500/30 rounded-full mb-3">
                  <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping" />
                  <p className="text-sky-400 text-[11px] font-bold uppercase tracking-widest">ইনকামিং ভিডিও কল...</p>
                </div>

                <h3 className="text-2xl font-black tracking-tight text-white mb-1">
                  Dr. {incomingCall.doctorName || 'Consultant'}
                </h3>
                <p className="text-slate-400 text-sm font-medium mb-8">
                  ডাক্তার আপনার সাথে ভিডিও কনসালটেশনে কথা বলতে চাচ্ছেন
                </p>

                {/* Call Action Buttons */}
                <div className="flex items-center justify-between gap-6 w-full px-2">
                  {/* Decline Button */}
                  <div className="flex flex-col items-center gap-2">
                    <button 
                      onClick={handleDeclineCall}
                      className="w-16 h-16 bg-rose-600/90 hover:bg-rose-600 text-white rounded-full flex items-center justify-center shadow-lg shadow-rose-600/30 hover:scale-105 active:scale-95 transition-all"
                      title="কেটে দিন"
                    >
                      <PhoneOff size={28} />
                    </button>
                    <span className="text-xs font-semibold text-rose-300">কেটে দিন</span>
                  </div>

                  {/* Accept Button */}
                  <div className="flex flex-col items-center gap-2">
                    <button 
                      onClick={handleAcceptCall}
                      className="w-16 h-16 bg-sky-500 hover:bg-sky-400 text-white rounded-full flex items-center justify-center shadow-lg shadow-sky-500/40 hover:scale-110 active:scale-95 transition-all animate-bounce"
                      title="কল ধরুন"
                    >
                      <Phone size={28} className="animate-pulse" />
                    </button>
                    <span className="text-xs font-bold text-sky-400">কল রিসিভ করুন</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <main className="flex-1 lg:ml-72 p-4 md:p-8 lg:p-12 pb-32 lg:pb-12 overflow-x-hidden">
        <div className="max-w-7xl mx-auto">
          {doctorProfileId ? (
            <DoctorProfile doctorId={doctorProfileId} onBack={() => setDoctorProfileId(null)} />
          ) : (
            renderContent()
          )}
        </div>
      </main>

      <BottomNav 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        onMenuClick={() => setIsSidebarOpen(true)} 
      />
    </div>
  );
}

export default function App() {
  const API_KEY = (import.meta as any).env.VITE_GOOGLE_MAPS_PLATFORM_KEY || '';

  useEffect(() => {
    // Capture referral code from URL safely
    try {
      const params = new URLSearchParams(window.location.search);
      const referralUID = params.get('ref');
      if (referralUID) {
        safeStorage.setSessionItem('shusto_referral', referralUID);
      }
    } catch (e) {}
  }, []);

  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/__/')) {
    return <AuthHandlerRecovery />;
  }

  if (!isNativePlatform() && isNativeAppAuthRelay()) {
    return <NativeAuthBridge />;
  }

  const content = (
    <LanguageProvider>
      <AuthProvider>
        <AppContent />
        <OfflineIndicator />
      </AuthProvider>
    </LanguageProvider>
  );

  if (API_KEY) {
    return (
      <APIProvider apiKey={API_KEY} version="weekly">
        {content}
      </APIProvider>
    );
  }

  return content;
}
