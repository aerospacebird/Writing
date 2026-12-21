import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { LearnerTrack, UserProfile } from '../types';
import { auth, googleProvider } from '../lib/firebase';
import { ensureUserProfile, updateUserPreferences } from '../lib/firestoreService';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  authError: string | null;
  signIn: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  savePreferences: (updates: {
    displayName: string;
    learnerTrack: LearnerTrack;
    goalStatement: string;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (nextUser) {
        try {
          const loaded = await ensureUserProfile(
            nextUser.uid,
            nextUser.displayName || nextUser.email?.split('@')[0] || '학습자'
          );
          setProfile(loaded);
        } catch (err) {
          console.error('Failed to load learner profile:', err);
          setAuthError('학습자 프로필을 불러오는 중 문제가 발생했습니다.');
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google sign-in failed:', err);
      setAuthError('로그인 창이 닫혔거나 인증에 실패했습니다. 다시 시도해 주세요.');
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  const refreshProfile = async () => {
    if (!user) return;
    const loaded = await ensureUserProfile(
      user.uid,
      user.displayName || user.email?.split('@')[0] || '학습자'
    );
    setProfile(loaded);
  };

  const savePreferences = async (updates: {
    displayName: string;
    learnerTrack: LearnerTrack;
    goalStatement: string;
  }) => {
    if (!user) return;
    await updateUserPreferences(user.uid, updates);
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            displayName: updates.displayName,
            learnerTrack: updates.learnerTrack,
            goalStatement: updates.goalStatement,
            updatedAtMs: Date.now(),
          }
        : prev
    );
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        authError,
        signIn,
        signOutUser,
        refreshProfile,
        savePreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
