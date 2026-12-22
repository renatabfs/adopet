import { createContext, useEffect, useState, type ReactNode } from 'react';
import { authService } from '../services/authService';
import { supabase } from '../services/supabase';
import type { LoginPayload, RegisterPayload, RegisterResult, UpdateProfilePayload, User } from '../types/auth';

interface AuthContextData {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
  register: (payload: RegisterPayload) => Promise<RegisterResult>;
  login: (payload: LoginPayload) => Promise<void>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextData | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadInitialSession() {
      try {
        const currentUser = await authService.getSession();
        const adminStatus = currentUser
          ? await authService.checkIsAdmin(currentUser.id)
          : false;
        if (mounted) {
          setUser(currentUser);
          setIsAdmin(adminStatus);
        }
      } catch {
        if (mounted) {
          setUser(null);
          setIsAdmin(false);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadInitialSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event) => {
      if (event === 'SIGNED_OUT') {
        setUser(null);
        setIsAdmin(false);
      } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        try {
          const currentUser = await authService.getSession();
          const adminStatus = currentUser
            ? await authService.checkIsAdmin(currentUser.id)
            : false;
          if (mounted) {
            setUser(currentUser);
            setIsAdmin(adminStatus);
          }
        } catch {
          if (mounted) {
            setUser(null);
            setIsAdmin(false);
          }
        }
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function register(payload: RegisterPayload): Promise<RegisterResult> {
    const result = await authService.register(payload);
    if (result.user) {
      setUser(result.user);
      setIsAdmin(await authService.checkIsAdmin(result.user.id));
    }
    return result;
  }

  async function login(payload: LoginPayload) {
    const loggedUser = await authService.login(payload);
    const adminStatus = await authService.checkIsAdmin(loggedUser.id);
    setUser(loggedUser);
    setIsAdmin(adminStatus);
  }

  async function updateProfile(payload: UpdateProfilePayload) {
    if (!user) return;
    const updatedUser = await authService.updateProfile(user.id, payload);
    setUser(updatedUser);
  }

  async function logout() {
    await authService.logout();
    setUser(null);
    setIsAdmin(false);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isAdmin,
        loading,
        register,
        login,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
