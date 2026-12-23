import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateAuthProfile,
} from "firebase/auth";
import { auth } from "../firebase";
import { setActiveUser } from "../services/api";
import {
  createUserProfile,
  ensureUserProfile,
  formatFirebaseError,
  updateUserProfile as updateFirestoreUserProfile,
} from "../services/userService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const registeringRef = useRef(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setActiveUser(null);
        setUser(null);
        setLoading(false);
        return;
      }

      if (registeringRef.current) {
        return;
      }

      try {
        const profile = await ensureUserProfile(firebaseUser);
        setActiveUser(profile);
        setUser(profile);
      } catch (error) {
        const fallbackUser = {
          _id: firebaseUser.uid,
          uid: firebaseUser.uid,
          name: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "FitTrack Member",
          email: firebaseUser.email || "",
          age: null,
          heightCm: null,
          gender: "prefer-not-to-say",
          isAdmin: false,
          createdAt: new Date().toISOString(),
        };
        setActiveUser(fallbackUser);
        setUser(fallbackUser);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const login = useCallback(async (email, password) => {
    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const profile = await ensureUserProfile(credential.user);
      setActiveUser(profile);
      setUser(profile);
      return profile;
    } catch (error) {
      throw formatFirebaseError(error, "Unable to sign in. Please try again.");
    }
  }, []);

  const register = useCallback(async ({ name, email, password, age, heightCm, gender }) => {
    registeringRef.current = true;
    try {
      const cleanName = String(name || "").trim();
      const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (cleanName) {
        await updateAuthProfile(credential.user, { displayName: cleanName });
      }
      const profile = await createUserProfile(credential.user, {
        name: cleanName,
        email: email.trim(),
        age,
        heightCm,
        gender,
      });
      setActiveUser(profile);
      setUser(profile);
      setLoading(false);
      return profile;
    } catch (error) {
      throw formatFirebaseError(error, "Unable to create your account. Please try again.");
    } finally {
      registeringRef.current = false;
    }
  }, []);

  const loginWithProvider = useCallback(async (provider, fallbackMessage) => {
    registeringRef.current = true;
    try {
      const credential = await signInWithPopup(auth, provider);
      const profile = await ensureUserProfile(credential.user);
      setActiveUser(profile);
      setUser(profile);
      setLoading(false);
      return profile;
    } catch (error) {
      throw formatFirebaseError(error, fallbackMessage);
    } finally {
      registeringRef.current = false;
    }
  }, []);

  const loginWithGoogle = useCallback(() => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    return loginWithProvider(provider, "Unable to sign in with Google. Please try again.");
  }, [loginWithProvider]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setActiveUser(null);
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async ({ name, age, heightCm, gender }) => {
      if (!auth.currentUser) {
        throw formatFirebaseError(null, "Please sign in to update your profile.");
      }
      try {
        const cleanName = String(name || "").trim();
        if (cleanName && cleanName !== auth.currentUser.displayName) {
          await updateAuthProfile(auth.currentUser, { displayName: cleanName });
        }
        const updatedProfile = await updateFirestoreUserProfile(auth.currentUser.uid, {
          name: cleanName,
          age,
          heightCm,
          gender,
        });
        setActiveUser(updatedProfile);
        setUser(updatedProfile);
        return updatedProfile;
      } catch (error) {
        throw formatFirebaseError(error, "Could not update your profile.");
      }
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        loginWithGoogle,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
}
