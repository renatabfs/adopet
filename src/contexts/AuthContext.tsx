import { createContext, useState, type ReactNode } from 'react';
import { authService } from '../services/authService';
import type { LoginPayload, RegisterPayload, UpdateProfilePayload, User } from '../types/auth';

interface AuthContextData {
  user: User | null;
  isAuthenticated: boolean;
  register: (payload: RegisterPayload) => void;
  login: (payload: LoginPayload) => void;
  updateProfile: (payload: UpdateProfilePayload) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextData | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => authService.getSession());

  function register(payload: RegisterPayload) {
    const newUser = authService.register(payload);
    setUser(newUser);
  }

  function login(payload: LoginPayload) {
    const loggedUser = authService.login(payload);
    setUser(loggedUser);
  }

  function updateProfile(payload: UpdateProfilePayload) {
    if (!user) return;
    const updatedUser = authService.updateProfile(user.id, payload);
    setUser(updatedUser);
  }

  function logout() {
    authService.logout();
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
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
