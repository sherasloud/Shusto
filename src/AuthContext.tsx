import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signInWithRedirect, getRedirectResult, signInWithCredential, signOut, GoogleAuthProvider, signInAnonymously, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, query, where, collection, getDocs, deleteDoc, onSnapshot, addDoc } from 'firebase/firestore';
import { auth, db, googleProvider, twitterProvider, appleProvider } from './firebase';
import { safeStorage } from './utils/safeStorage';
import { isNativePlatform } from './utils/api';

interface UserProfile {
  uid: string;
  id?: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  address?: string;
  location?: string;
  division?: string;
  district?: string;
  referredBy?: string; // UID of the state that referred this patient
  role: 'user' | 'admin' | 'doctor' | 'pharmacy' | 'physio' | 'hospital' | 'ambulance' | 'lab' | 'investor' | 'manager' | 'state' | 'nursing' | 'nutritionist';
  investorId?: string; // For managers to point to their investor
  managerId?: string; // For states to point to their manager
}

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  error: string | null;
  login: () => Promise<void>;
  loginWithTwitter: () => Promise<void>;
  loginWithApple: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  registerWithEmail: (email: string, pass: string, name: string) => Promise<void>;
  instantLogin: (role?: 'admin' | 'user' | 'doctor' | 'pharmacy' | 'lab', customName?: string, customEmail?: string) => Promise<void>;
  logout: () => Promise<void>;
  forceSync: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const unsubProfileRef = useRef<(() => void) | null>(null);
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const cached = safeStorage.getItem('shusto_user_cache');
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (e) {
      return null;
    }
    return null;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (user) {
        safeStorage.setItem('shusto_user_cache', JSON.stringify(user));
      } else {
        safeStorage.removeItem('shusto_user_cache');
      }
    } catch (e) {}
  }, [user]);

  const applySignedInUser = async (fbUser: User) => {
    const email = fbUser.email?.toLowerCase().trim() || null;
    const isDefaultAdmin = email === 'shustobd@gmail.com';
    const isHardcodedDoctor = email === 'monsurhelal86@gmail.com';
    const profileName = email === 'shustobd@gmail.com' ? 'Shusto' : (fbUser.displayName || email?.split('@')[0] || 'Shusto');
    const profile: UserProfile = {
      uid: fbUser.uid,
      displayName: profileName,
      email: email,
      photoURL: fbUser.photoURL || null,
      role: isDefaultAdmin ? 'admin' : (isHardcodedDoctor ? 'doctor' : 'user'),
    };

    const userRef = doc(db, 'users', fbUser.uid);
    const userDoc = await getDoc(userRef);

    if (userDoc.exists()) {
      const existingData = userDoc.data() as UserProfile;
      setUser(existingData);
      safeStorage.setItem('shusto_user_cache', JSON.stringify(existingData));
    } else {
      setUser(profile);
      safeStorage.setItem('shusto_user_cache', JSON.stringify(profile));
      setDoc(userRef, profile, { merge: true }).catch((e) => {
        console.warn("User profile background write warning:", e);
      });
    }

    safeStorage.setItem('hasSeenWelcome', 'true');
    setLoading(false);
    setError(null);
  };

  const processNativeAuthCallbackUrl = async (rawUrl: string) => {
    if (!rawUrl || (!rawUrl.includes('id_token=') && !rawUrl.includes('access_token=') && !rawUrl.includes('error='))) {
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const hashPart = rawUrl.includes('#') ? rawUrl.split('#')[1] : '';
      const queryPart = rawUrl.includes('?') ? rawUrl.split('?')[1].split('#')[0] : '';
      const hashParams = new URLSearchParams(hashPart);
      const queryParams = new URLSearchParams(queryPart);

      const errParam = hashParams.get('error') || queryParams.get('error');
      if (errParam) {
        setError(decodeURIComponent(errParam));
        setLoading(false);
        return;
      }

      const idToken = hashParams.get('id_token') || queryParams.get('id_token');
      const accessToken = hashParams.get('access_token') || queryParams.get('access_token');
      if (!idToken && !accessToken) {
        setLoading(false);
        return;
      }

      const credential = GoogleAuthProvider.credential(idToken || null, accessToken || null);
      const result = await signInWithCredential(auth, credential);
      await applySignedInUser(result.user);
    } catch (err: any) {
      console.error("Native auth callback sign-in error:", err);
      setError(err?.message || "গুগল সাইন ইন সম্পন্ন করতে সমস্যা হয়েছে। দয়া করে আবার চেষ্টা করুন।");
      setLoading(false);
    }
  };

  useEffect(() => {
    const checkPendingNativeAuth = () => {
      try {
        const pending = (window as any).ShustoNativeAuth?.consumePendingAuthUrl?.();
        if (pending && typeof pending === 'string' && pending.length > 0) {
          processNativeAuthCallbackUrl(pending);
        }
      } catch (e) {}
    };

    const handleNativeAuthEvent = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      if (detail && typeof detail === 'string') {
        try {
          (window as any).ShustoNativeAuth?.consumePendingAuthUrl?.();
        } catch (err) {}
        processNativeAuthCallbackUrl(detail);
      }
    };

    checkPendingNativeAuth();
    window.addEventListener('shusto-native-auth', handleNativeAuthEvent);
    window.addEventListener('focus', checkPendingNativeAuth);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkPendingNativeAuth();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    // Only process redirect sign-in result on real web origins (avoids missing initial state inside native WebView)
    if (!isNativePlatform()) {
      getRedirectResult(auth).then(async (res) => {
        if (res?.user) {
          console.log("Logged in via redirect successfully for:", res.user.email);
          await applySignedInUser(res.user);
        }
      }).catch((err) => {
        const msg = err?.message || String(err || '');
        const code = err?.code || '';
        if (
          code === 'auth/missing-initial-state' ||
          code === 'auth/invalid-continue-uri' ||
          code === 'auth/argument-error' ||
          msg.includes('missing initial state') ||
          msg.includes('invalid-continue-uri') ||
          msg.includes('sessionStorage')
        ) {
          console.log("Firebase getRedirectResult note:", msg);
        } else {
          console.warn("Redirect sign in result note:", msg);
        }
      });
    }

    let unsubProfile: (() => void) | null = null;

    // Fast fallback timeout (max 1s delay if auth check hangs)
    const timeout = setTimeout(() => {
      setLoading(false);
    }, 1000);

    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      clearTimeout(timeout);
      
      // Cleanup previous profile listener if it exists
      if (unsubProfileRef.current) {
        unsubProfileRef.current();
        unsubProfileRef.current = null;
      }

      if (!firebaseUser) {
        setUser(null);
        safeStorage.removeItem('shusto_user_cache');
        setLoading(false);
        return;
      }

      setError(null);

      const email = firebaseUser.email?.toLowerCase().trim() || null;
      const isDefaultAdmin = email === 'shustobd@gmail.com';
      const isHardcodedDoctor = email === 'monsurhelal86@gmail.com';
      const baseDisplayName = email === 'shustobd@gmail.com' ? 'Shusto' : (firebaseUser.displayName || (email ? email.split('@')[0] : 'Shusto'));

      const baseProfile: UserProfile = {
        uid: firebaseUser.uid,
        displayName: baseDisplayName,
        email: email,
        photoURL: firebaseUser.photoURL || null,
        role: isDefaultAdmin ? 'admin' : (isHardcodedDoctor ? 'doctor' : 'user'),
      };

      // Set user immediately so user is taken into the app without waiting
      setUser(prev => (prev && prev.uid === firebaseUser.uid ? prev : baseProfile));
      safeStorage.setItem('hasSeenWelcome', 'true');
      setLoading(false);

      // Real-time listener for user's full Firestore profile
      const userRef = doc(db, 'users', firebaseUser.uid);
      
      unsubProfileRef.current = onSnapshot(userRef, async (userDoc) => {
        try {
          if (!userDoc.exists()) {
            console.log("User doc not found in Firestore, saving initial profile...");
            
            const quickProfile: any = {
              uid: firebaseUser.uid,
              displayName: email === 'shustobd@gmail.com' ? 'Shusto' : (firebaseUser.displayName || 'Shusto'),
              email: email || null,
              photoURL: firebaseUser.photoURL || null,
              role: isDefaultAdmin ? 'admin' : (isHardcodedDoctor ? 'doctor' : 'user'),
              createdAt: new Date().toISOString()
            };

            setUser(prev => ({ ...quickProfile, ...(prev || {}) }));
            setLoading(false);

            // Sync doc in Firestore in background
            setDoc(userRef, quickProfile, { merge: true }).catch(err => {
              console.warn("User profile background write warning:", err);
            });
          } else {
            const existingData = userDoc.data() as UserProfile;
            setUser(existingData);
            safeStorage.setItem('shusto_user_cache', JSON.stringify(existingData));
            setLoading(false);
          }
        } catch (err) {
          console.error("Profile sync error details:", err);
          setLoading(false);
        }
      }, (err) => {
        console.error("Snapshot real-time listener error:", err);
        setLoading(false);
      });

    });

    return () => {
      window.removeEventListener('shusto-native-auth', handleNativeAuthEvent);
      window.removeEventListener('focus', checkPendingNativeAuth);
      document.removeEventListener('visibilitychange', handleVisibility);
      unsubscribeAuth();
      if (unsubProfileRef.current) {
        unsubProfileRef.current();
        unsubProfileRef.current = null;
      }
    };
  }, []);

  // Proactive Sync Effect - Runs once when user is loaded to sync professional status
  useEffect(() => {
    // Prevent infinite loop if the user is forced to be 'admin'
    if (!user || !user.email || user.role === 'admin' || user.email === 'monsurhelal86@gmail.com') return;

    const syncRole = async () => {
      const email = user.email!.toLowerCase().trim();
      const providerCollections = ['doctors', 'pharmacies', 'labs', 'physios', 'hospitals', 'ambulances', 'nursings'];
      
      const results = await Promise.all(providerCollections.map(coll => 
        getDocs(query(collection(db, coll), where('email', '==', email)))
      ));

      for (let i = 0; i < results.length; i++) {
        const snapshot = results[i];
        if (!snapshot.empty) {
          const data = snapshot.docs[0].data();
          const docId = snapshot.docs[0].id;
          const collectionName = providerCollections[i];
          const newRole = collectionName === 'doctors' ? 'doctor' : 
                         collectionName === 'pharmacies' ? 'pharmacy' : 
                         collectionName === 'labs' ? 'lab' : 
                         collectionName === 'physios' ? 'physio' : 
                         collectionName === 'hospitals' ? 'hospital' : 
                         collectionName === 'nursings' ? 'nursing' : 'ambulance';
          
          let needsUpdate = false;
          const profileUpdate: any = {};

          if (user.role !== newRole) {
            profileUpdate.role = newRole;
            profileUpdate.userId = user.uid;
            profileUpdate.id = docId;
            needsUpdate = true;
          }

          const profName = data.hospitalName || data.name;
          const isProfNameBetter = profName && !profName.includes('@') && profName !== 'User' && !profName.includes('Twitter');

          if (isProfNameBetter && user.displayName !== profName) {
            profileUpdate.displayName = profName;
            profileUpdate.name = profName;
            profileUpdate.hospitalName = profName;
            needsUpdate = true;
          }

          if (needsUpdate) {
            console.log("Syncing professional profile to user:", profileUpdate);
            const updatedName = profileUpdate.name || data.name || user.displayName;
            await updateDoc(doc(db, 'users', user.uid), {
              ...data,
              ...profileUpdate,
              displayName: updatedName,
              name: updatedName,
              updatedAt: new Date().toISOString()
            });
          }
          break; 
        }
      }
    };

    syncRole();
  }, [user?.uid, user?.email, user?.role, user?.displayName]);

  const login = async () => {
    setError(null);
    const nativeBridge = typeof window !== 'undefined' ? (window as any).ShustoNativeAuth : null;
    if (nativeBridge && typeof nativeBridge.openExternalAuth === 'function') {
      nativeBridge.openExternalAuth('https://shusto.com/?native_app_auth=1');
      return;
    }

    try {
      console.log("Starting Google login via popup flow...");
      const result = await signInWithPopup(auth, googleProvider);
      console.log("Login result obtained for:", result.user.email);
      await applySignedInUser(result.user);
    } catch (err: any) {
      console.warn("Google popup login error:", err);
      if (err?.code === 'auth/unauthorized-domain' && !isNativePlatform()) {
        console.log("Popup unauthorized-domain error. Trying signInWithRedirect as fallback...");
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr: any) {
          console.error("Redirect login error:", redirectErr);
          const domain = typeof window !== 'undefined' ? window.location.hostname : 'current domain';
          setError(`এই ডোমেইনটি (${domain}) Firebase Console-এ অনুমোদিত নয়। দয়া করে Firebase Console > Authentication > Settings > Authorized Domains-এ ডোমেইনটি যোগ করুন।`);
          throw redirectErr;
        }
      } else if (err?.code === 'auth/popup-blocked') {
        setError("ব্রাউজার গুগল সাইন ইন পপআপ ব্লক করেছে। দয়া করে ব্রাউজার অ্যাড্রেস বারের পপআপ পারমিশন এলাও করুন।");
      } else if (err?.code === 'auth/popup-closed-by-user') {
        setError("সাইন ইন পপআপ বন্ধ করা হয়েছে। পুনরায় চেষ্টা করুন।");
      } else {
        setError(err?.message || "গুগল লগইন করতে সমস্যা হয়েছে। দয়া করে পুনরায় চেষ্টা করুন।");
      }
      throw err;
    }
  };

  const loginWithTwitter = async () => {
    setError(null);
    try {
      console.log("Starting Twitter / X login via popup flow...");
      const result = await signInWithPopup(auth, twitterProvider);
      console.log("Twitter login result obtained for:", result.user.email || result.user.displayName);
      
      const fbUser = result.user;
      const email = fbUser.email?.toLowerCase().trim() || null;
      const isDefaultAdmin = email === 'shustobd@gmail.com';
      const isHardcodedDoctor = email === 'monsurhelal86@gmail.com';
      
      const immediateProfile: UserProfile = {
        uid: fbUser.uid,
        displayName: fbUser.displayName || (email ? email.split('@')[0] : 'User'),
        email: email,
        photoURL: fbUser.photoURL || null,
        role: isDefaultAdmin ? 'admin' : (isHardcodedDoctor ? 'doctor' : 'user'),
      };
      
      const userRef = doc(db, 'users', fbUser.uid);
      const userDoc = await getDoc(userRef);
      
      if (userDoc.exists()) {
        const existingData = userDoc.data() as UserProfile;
        setUser(existingData);
        safeStorage.setItem('shusto_user_cache', JSON.stringify(existingData));
      } else {
        setUser(immediateProfile);
        safeStorage.setItem('shusto_user_cache', JSON.stringify(immediateProfile));
        setDoc(userRef, immediateProfile, { merge: true }).catch(e => {
          console.warn("User profile background write warning:", e);
        });
      }
      
      safeStorage.setItem('hasSeenWelcome', 'true');
      setLoading(false);
      setError(null);
    } catch (err: any) {
      console.warn("Twitter popup login failed, fallback to redirect...", err);
      try {
        await signInWithRedirect(auth, twitterProvider);
        return;
      } catch (redirectErr: any) {
        console.error("Twitter redirect login error:", redirectErr);
        if (redirectErr?.code === 'auth/unauthorized-domain') {
          setError(`এই ডোমেইনটি অনুমোদিত নয়। Firebase Console-এ authorized domains চেক করুন।`);
        } else {
          setError(redirectErr?.message || "টুইটার / X দিয়ে লগইন করতে সমস্যা হয়েছে। দয়া করে ব্রাউজার সেটিংস চেক করুন।");
        }
        throw redirectErr;
      }
    }
  };

  const loginWithApple = async () => {
    setError(null);
    try {
      console.log("Starting Apple login via popup flow...");
      const result = await signInWithPopup(auth, appleProvider);
      console.log("Apple login result obtained for:", result.user.email || result.user.displayName);
      
      const fbUser = result.user;
      const email = fbUser.email?.toLowerCase().trim() || null;
      const isDefaultAdmin = email === 'shustobd@gmail.com';
      const isHardcodedDoctor = email === 'monsurhelal86@gmail.com';
      
      const immediateProfile: UserProfile = {
        uid: fbUser.uid,
        displayName: fbUser.displayName || (email ? email.split('@')[0] : 'User'),
        email: email,
        photoURL: fbUser.photoURL || null,
        role: isDefaultAdmin ? 'admin' : (isHardcodedDoctor ? 'doctor' : 'user'),
      };
      
      const userRef = doc(db, 'users', fbUser.uid);
      const userDoc = await getDoc(userRef);
      
      if (userDoc.exists()) {
        const existingData = userDoc.data() as UserProfile;
        setUser(existingData);
        safeStorage.setItem('shusto_user_cache', JSON.stringify(existingData));
      } else {
        setUser(immediateProfile);
        safeStorage.setItem('shusto_user_cache', JSON.stringify(immediateProfile));
        setDoc(userRef, immediateProfile, { merge: true }).catch(e => {
          console.warn("User profile background write warning:", e);
        });
      }
      
      safeStorage.setItem('hasSeenWelcome', 'true');
      setLoading(false);
      setError(null);
    } catch (err: any) {
      console.warn("Apple popup login failed, fallback to redirect...", err);
      try {
        await signInWithRedirect(auth, appleProvider);
        return;
      } catch (redirectErr: any) {
        console.error("Apple redirect login error:", redirectErr);
        if (redirectErr?.code === 'auth/unauthorized-domain') {
          setError(`এই ডোমেইনটি অনুমোদিত নয়। Firebase Console-এ authorized domains চেক করুন।`);
        } else {
          setError(redirectErr?.message || "অ্যাপল দিয়ে লগইন করতে সমস্যা হয়েছে। দয়া করে ব্রাউজার সেটিংস চেক করুন।");
        }
        throw redirectErr;
      }
    }
  };

  const loginWithEmail = async (emailInput: string, pass: string) => {
    setError(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, emailInput.trim(), pass);
      const fbUser = cred.user;
      const email = fbUser.email?.toLowerCase().trim() || null;
      const isDefaultAdmin = email === 'shustobd@gmail.com';
      const isHardcodedDoctor = email === 'monsurhelal86@gmail.com';

      const profile: UserProfile = {
        uid: fbUser.uid,
        displayName: fbUser.displayName || email?.split('@')[0] || 'User',
        email: email,
        photoURL: null,
        role: isDefaultAdmin ? 'admin' : (isHardcodedDoctor ? 'doctor' : 'user'),
      };

      const userRef = doc(db, 'users', fbUser.uid);
      const userDoc = await getDoc(userRef);
      if (userDoc.exists()) {
        setUser(userDoc.data() as UserProfile);
      } else {
        setUser(profile);
        setDoc(userRef, profile, { merge: true }).catch(() => {});
      }
      safeStorage.setItem('hasSeenWelcome', 'true');
    } catch (err: any) {
      setError(err?.message || "লগইন ব্যর্থ হয়েছে। সঠিক ইমেইল ও পাসওয়ার্ড দিন।");
      throw err;
    }
  };

  const registerWithEmail = async (emailInput: string, pass: string, name: string) => {
    setError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, emailInput.trim(), pass);
      const fbUser = cred.user;
      const email = fbUser.email?.toLowerCase().trim() || null;
      const isDefaultAdmin = email === 'shustobd@gmail.com';

      const profile: UserProfile = {
        uid: fbUser.uid,
        displayName: name.trim() || email?.split('@')[0] || 'User',
        email: email,
        photoURL: null,
        role: isDefaultAdmin ? 'admin' : 'user',
      };

      const userRef = doc(db, 'users', fbUser.uid);
      await setDoc(userRef, { ...profile, createdAt: new Date().toISOString() }, { merge: true });
      setUser(profile);
      safeStorage.setItem('hasSeenWelcome', 'true');
    } catch (err: any) {
      setError(err?.message || "রেজিস্ট্রেশন ব্যর্থ হয়েছে। অন্য ইমেইল ব্যবহার করুন।");
      throw err;
    }
  };

  const instantLogin = async (
    role: 'admin' | 'user' | 'doctor' | 'pharmacy' | 'lab' = 'admin',
    customName?: string,
    customEmail?: string
  ) => {
    setError(null);
    setLoading(true);
    try {
      let firebaseUser;
      try {
        const cred = await signInAnonymously(auth);
        firebaseUser = cred.user;
      } catch (e) {
        console.warn("Anonymous auth note:", e);
      }

      const uid = firebaseUser?.uid || 'shusto_' + role + '_' + Date.now();
      const defaultEmail = role === 'admin' ? 'shustobd@gmail.com' : (role === 'doctor' ? 'thesiambin@gmail.com' : `${role}@shusto.com`);
      const email = customEmail ? customEmail.toLowerCase().trim() : defaultEmail;
      
      const defaultName = role === 'admin' ? 'Shusto Admin' : (role === 'doctor' ? 'Dr. Shusto Doctor' : (role === 'pharmacy' ? 'Shusto Pharmacy' : (role === 'lab' ? 'Shusto Lab' : 'Shusto User')));
      const profileName = customName ? customName.trim() : defaultName;

      const profile: UserProfile = {
        uid: uid,
        displayName: profileName,
        email: email,
        photoURL: null,
        role: role,
      };

      setUser(profile);
      safeStorage.setItem('shusto_user_cache', JSON.stringify(profile));
      safeStorage.setItem('hasSeenWelcome', 'true');

      const userRef = doc(db, 'users', uid);
      setDoc(userRef, profile, { merge: true }).catch(err => {
        console.warn("Profile background write warning:", err);
      });

      setLoading(false);
    } catch (err: any) {
      console.error("Instant login error:", err);
      const fallbackProfile: UserProfile = {
        uid: 'local_admin_' + Date.now(),
        displayName: customName || 'Shusto Admin',
        email: customEmail || 'shustobd@gmail.com',
        photoURL: null,
        role: role,
      };
      setUser(fallbackProfile);
      safeStorage.setItem('shusto_user_cache', JSON.stringify(fallbackProfile));
      safeStorage.setItem('hasSeenWelcome', 'true');
      setLoading(false);
    }
  };

  const logout = async () => {
    // 1. Immediately detach any active Firestore profile snapshot listener
    try {
      if (unsubProfileRef.current) {
        unsubProfileRef.current();
        unsubProfileRef.current = null;
      }
    } catch (e) {
      console.warn("Error detaching profile listener on logout:", e);
    }

    // 2. Immediately clear user from React state and all storage caches
    setUser(null);
    try {
      safeStorage.removeItem('shusto_user_cache');
      safeStorage.removeItem('hasSeenWelcome');
      if (typeof window !== 'undefined') {
        window.localStorage?.removeItem('shusto_user_cache');
        window.localStorage?.removeItem('hasSeenWelcome');
        window.sessionStorage?.clear();
      }
    } catch (e) {
      console.warn("Storage clear error on logout:", e);
    }

    // 3. Gracefully sign out from Firebase Authentication
    try {
      await signOut(auth);
    } catch (e) {
      console.warn("Firebase signOut error (proceeding with local logout):", e);
    }

    // 4. Reset active UI state to dashboard/login
    try {
      window.dispatchEvent(new CustomEvent('switchTab', { detail: 'dashboard' }));
    } catch (e) {}
  };

  const forceSync = async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    try {
      const email = auth.currentUser.email?.toLowerCase().trim();
      if (!email) return;

      const providerCollections = ['doctors', 'pharmacies', 'labs', 'physios', 'hospitals', 'ambulances', 'nursings'];
      for (const collectionName of providerCollections) {
        const q = query(collection(db, collectionName), where('email', '==', email));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
          const data = snapshot.docs[0].data();
          const newRole = collectionName === 'doctors' ? 'doctor' : 
                         collectionName === 'pharmacies' ? 'pharmacy' : 
                         collectionName === 'labs' ? 'lab' : 
                         collectionName === 'physios' ? 'physio' : 
                         collectionName === 'hospitals' ? 'hospital' : 
                         collectionName === 'nursings' ? 'nursing' : 'ambulance';
          
          const updateData: any = { role: newRole };
          if (newRole === 'doctor') {
            updateData.specialty = data.specialty;
            updateData.fee = data.fee;
            updateData.bmdcNumber = data.bmdcNumber;
            updateData.experience = data.experience;
          }
          
          await updateDoc(doc(db, 'users', auth.currentUser.uid), updateData);
          break;
        }
      }
    } catch (err) {
      console.error("Force sync error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, error, login, loginWithTwitter, loginWithApple, loginWithEmail, registerWithEmail, instantLogin, logout, forceSync }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
