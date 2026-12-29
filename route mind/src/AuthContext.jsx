import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import { auth, db } from './firebase';
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
  deleteUser,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { setDocument } from './firebase/firestore';
import { USER_ROLES } from './constants/roles';
import { isMockMode } from './constants/app';
import { mockUsers } from './services/mockData';

// Single AuthContext for the app
const AuthContext = createContext();

const SESSION_KEY = 'routemind_auth_session';

const DEMO_ACCOUNTS = {
  'admin@routemind.ai': { role: USER_ROLES.ADMIN, name: 'Admin Operations', uid: 'usr_admin_001' },
  'driver@routemind.ai': { role: USER_ROLES.DRIVER, name: 'Vikram Singh (Driver)', uid: 'usr_driver_001' },
  'salesman@routemind.ai': { role: USER_ROLES.SALESMAN, name: 'Rahul Verma (Sales)', uid: 'usr_sales_001' },
  'customer@routemind.ai': { role: USER_ROLES.CUSTOMER, name: 'Priya Nair (Customer)', uid: 'usr_cust_001' },
};

/** Hook to consume AuthContext. */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

/** Helper to read cached session from localStorage synchronously */
function getCachedSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveCachedSession(user, profile) {
  try {
    if (!user || !profile) {
      localStorage.removeItem(SESSION_KEY);
    } else {
      localStorage.setItem(SESSION_KEY, JSON.stringify({ user, profile }));
    }
  } catch {
    // Ignore storage quota errors
  }
}

/** AuthProvider manages authentication, user profiles, and session state. */
export function AuthProvider({ children }) {
  const cached = useMemo(() => getCachedSession(), []);
  const [firebaseUser, setFirebaseUser] = useState(cached?.user || null);
  const [profile, setProfile] = useState(cached?.profile || null);
  const [loading, setLoading] = useState(!cached);
  const [authError, setAuthError] = useState(null);
  const profileRef = useRef(cached?.profile || null);

  profileRef.current = profile;

  // Load existing profile or safely create a new one with audit fields.
  const getOrCreateProfile = async (user) => {
    if (!db) {
      return {
        uid: user.uid,
        name: user.displayName || user.email?.split('@')[0] || 'User',
        email: user.email,
        role: USER_ROLES.CUSTOMER,
        status: 'active',
      };
    }

    const userRef = doc(db, 'users', user.uid);
    // Attempt to fetch existing profile with proper error handling
    try {
      const snap = await getDoc(userRef);
      if (snap && snap.exists()) {
        return snap.data();
      }
    } catch (e) {
      console.error('Failed to fetch profile:', e);
      setAuthError('Unable to load your profile. Please contact support.');
      throw e;
    }

    // New profile creation strictly as customer with audit fields
    const newProfile = {
      uid: user.uid,
      name: user.displayName || user.email?.split('@')[0] || 'User',
      email: user.email,
      role: USER_ROLES.CUSTOMER,
      requestedRole: null,
      provider: user.providerData?.[0]?.providerId || 'password',
      photoURL: user.photoURL || null,
      status: 'active',
    };

    try {
      await setDocument('users', user.uid, newProfile);
    } catch (e) {
      console.error('Failed to create profile:', e);
      setAuthError('Failed to create your profile. Please try again later.');
      // Remove orphaned Auth user if profile creation fails
      try {
        // deleteUser imported from firebase/auth not currently imported; add import at top
        await deleteUser(user);
      } catch (delErr) {
        console.error('Cleanup deleteUser failed:', delErr);
      }
      throw e;
    }
    return newProfile;
  };

  // Listen to Firebase auth state changes in live mode.
  useEffect(() => {
    if (isMockMode || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      try {
        if (user) {
          setFirebaseUser(user);
          const prof = await getOrCreateProfile(user);
          setProfile(prof);
          saveCachedSession({ uid: user.uid, email: user.email, displayName: user.displayName }, prof);
        } else {
          setFirebaseUser(null);
          setProfile(null);
          saveCachedSession(null, null);
        }
      } catch (err) {
        console.error('Failed to sync auth profile:', err);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Authentication actions
  const register = async (name, email, password, selectedRole) => {
    setLoading(true);
    const requested = (selectedRole && selectedRole.toLowerCase() !== USER_ROLES.CUSTOMER) ? selectedRole.toLowerCase() : null;
    try {
      if (isMockMode || !auth) {
        const uid = `usr_${Date.now()}`;
        const mockUser = { uid, email, displayName: name };
        const mockProfile = {
          uid,
          name: name || email.split('@')[0],
          email: email.trim(),
          role: USER_ROLES.CUSTOMER,
          requestedRole: requested,
          provider: 'password',
          photoURL: null,
          status: 'active',
        };
        setFirebaseUser(mockUser);
        setProfile(mockProfile);
        saveCachedSession(mockUser, mockProfile);
        return { user: mockUser };
      }
      // Live mode – create Firebase auth user then profile
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const fbUser = cred.user;
      const profileData = {
        uid: fbUser.uid,
        name: name || fbUser.email?.split('@')[0] || 'User',
        email: fbUser.email,
        role: USER_ROLES.CUSTOMER,
        requestedRole: requested,
        provider: fbUser.providerData?.[0]?.providerId || 'password',
        photoURL: fbUser.photoURL || null,
        status: 'active',
      };
      await setDocument('users', fbUser.uid, profileData);
      setFirebaseUser(fbUser);
      setProfile(profileData);
      saveCachedSession({ uid: fbUser.uid, email: fbUser.email, displayName: fbUser.displayName }, profileData);
      return { user: fbUser };
    } catch (err) {
      console.error('Register error:', err);
      setAuthError(err.message || 'Registration failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    setLoading(true);
    const normalizedEmail = email.toLowerCase().trim();

    try {
      // Mock mode authentication
      if (isMockMode || !auth) {
        const byEmail = mockUsers.find(
          (u) => u.email.toLowerCase() === normalizedEmail
        );
        if (byEmail) {
          if (password && byEmail.password !== password) {
            throw new Error('Incorrect email or password.');
          }
        }
        const demo = !byEmail ? DEMO_ACCOUNTS[normalizedEmail] : null;

        if (!byEmail && !demo) {
          throw new Error('Incorrect email or password.');
        }

        const resolvedUser = byEmail || {
          id: demo.uid,
          name: demo.name,
          email: normalizedEmail,
          role: demo.role,
          active: true,
        };

        const mockUser = {
          uid: resolvedUser.id || resolvedUser.uid,
          email: resolvedUser.email,
          displayName: resolvedUser.name,
        };
        const mockProfile = {
          uid: resolvedUser.id || resolvedUser.uid,
          name: resolvedUser.name,
          email: resolvedUser.email,
          role: resolvedUser.role,
          requestedRole: resolvedUser.requestedRole || null,
          isDemo: true,
          status: 'active',
          active: resolvedUser.active !== false,
          createdAt: resolvedUser.createdAt || new Date().toISOString(),
        };

        setFirebaseUser(mockUser);
        setProfile(mockProfile);
        saveCachedSession(mockUser, mockProfile);
        return { user: mockUser };
      }

      // Live mode authentication
      const res = await signInWithEmailAndPassword(auth, email.trim(), password);
      const prof = await getOrCreateProfile(res.user);
      setFirebaseUser(res.user);
      setProfile(prof);
      saveCachedSession({ uid: res.user.uid, email: res.user.email, displayName: res.user.displayName }, prof);
      return res;
    } catch (err) {
      console.error('Login error:', err);
      setAuthError(err.message || 'Login failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const googleLogin = async () => {
    if (isMockMode || !auth) {
      throw new Error('Google sign-in is only available in live mode with Firebase configured.');
    }
    const provider = new GoogleAuthProvider();
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      const prof = await getOrCreateProfile(user);
      setFirebaseUser(user);
      setProfile(prof);
      saveCachedSession({ uid: user.uid, email: user.email, displayName: user.displayName }, prof);
      return user;
    } catch (err) {
      console.error('Google login error:', err);
      setAuthError(err.message || 'Google sign-in failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      if (!isMockMode && auth) {
        await signOut(auth).catch(() => {});
      }
      setFirebaseUser(null);
      setProfile(null);
      saveCachedSession(null, null);
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (email) => {
    if (isMockMode || !auth) {
      return true;
    }
    return sendPasswordResetEmail(auth, email);
  };

  const updateProfile = async (updates) => {
    if (!firebaseUser) return;
    const newProf = { ...(profile || {}), ...updates };
    setProfile(newProf);
    saveCachedSession(firebaseUser, newProf);

    if (!isMockMode && db) {
      try {
        await setDocument('users', firebaseUser.uid, updates);
      } catch (err) {
        console.error('Update profile error:', err);
        setAuthError(err.message || 'Profile update failed');
        throw err;
      }
    }
  };

  // Combine Firebase user and Firestore profile for consumer components.
  const appUser = useMemo(() => {
    if (!firebaseUser) return null;
    return {
      ...firebaseUser,
      ...profile,
      name: profile?.name || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
      avatar: profile?.photoURL || firebaseUser.photoURL || null,
      role: profile?.role || USER_ROLES.CUSTOMER,
      requestedRole: profile?.requestedRole || null,
    };
  }, [firebaseUser, profile]);

  const computedRole = profile?.role || null;

  const value = {
    authError,
    clearAuthError: () => setAuthError(null),
    user: appUser,
    profile,
    role: computedRole,
    loading,
    isAuthenticated: !!firebaseUser,
    register,
    login,
    googleLogin,
    logout,
    resetPassword,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
