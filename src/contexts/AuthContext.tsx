import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  User as FirebaseUser,
  signOut
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  query, 
  limit, 
  getDocs 
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

export type UserRole = 'Administrador' | 'HSEQ' | 'Ingeniería' | 'Vigilancia' | 'Pendiente';
export type UserStatus = 'Aprobado' | 'Pendiente' | 'Inactivo';

export interface UserProfile {
  uid: string;
  email: string | null;
  name: string;
  position: string;
  role: UserRole;
  status: UserStatus;
  age?: number;
  birthDate?: string;
  signatureUrl?: string;
  createdAt: string;
}

interface AuthContextType {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (uid: string) => {
    const docRef = doc(db, 'user_profiles', uid);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      setProfile(docSnap.data() as UserProfile);
    } else {
      // Si el usuario existe en Auth pero no tiene perfil (ej: registro inicial)
      setProfile(null);
    }
  };

  const refreshProfile = async () => {
    if (user) await fetchProfile(user.uid);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        await fetchProfile(currentUser.uid);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

/**
 * Función para registrar el perfil inicial tras la creación del usuario en Firebase Auth
 */
export async function createInitialProfile(user: FirebaseUser, name: string) {
  // Verificar si es el primer usuario en el sistema
  const q = query(collection(db, 'user_profiles'), limit(1));
  const querySnapshot = await getDocs(q);
  const isFirstUser = querySnapshot.empty;

  const initialProfile: UserProfile = {
    uid: user.uid,
    email: user.email,
    name: name,
    position: isFirstUser ? 'Administrador Maestro' : 'Pendiente de asignar',
    role: isFirstUser ? 'Administrador' : 'Pendiente',
    status: isFirstUser ? 'Aprobado' : 'Pendiente',
    createdAt: new Date().toISOString()
  };

  await setDoc(doc(db, 'user_profiles', user.uid), initialProfile);
  return initialProfile;
}
