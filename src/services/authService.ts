import type {
    LoginPayload,
    RegisterPayload,
    StoredUser,
    UpdateProfilePayload,
    User,
  } from '../types/auth';
  
  const USERS_KEY = '@adopet:users';
  const SESSION_KEY = '@adopet:session';
  
  function obfuscatePassword(password: string): string {
    return btoa(unescape(encodeURIComponent(password)));
  }
  
  function getStoredUsers(): StoredUser[] {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw) as StoredUser[];
    } catch {
      return [];
    }
  }
  
  function saveStoredUsers(users: StoredUser[]): void {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }
  
  function toPublicUser(stored: StoredUser): User {
    const { passwordHash: _, ...user } = stored;
    return user;
  }
  
  export const authService = {
    getSession(): User | null {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      try {
        return JSON.parse(raw) as User;
      } catch {
        return null;
      }
    },
  
    register(payload: RegisterPayload): User {
      const users = getStoredUsers();
      const exists = users.some((u) => u.email.toLowerCase() === payload.email.toLowerCase());
  
      if (exists) {
        throw new Error('Já existe uma conta cadastrada com este e-mail.');
      }
  
      const newUser: StoredUser = {
        id: crypto.randomUUID(),
        name: payload.name,
        email: payload.email,
        passwordHash: obfuscatePassword(payload.password),
      };
  
      saveStoredUsers([...users, newUser]);
      const publicUser = toPublicUser(newUser);
      localStorage.setItem(SESSION_KEY, JSON.stringify(publicUser));
      return publicUser;
    },
  
    login(payload: LoginPayload): User {
      const users = getStoredUsers();
      const found = users.find((u) => u.email.toLowerCase() === payload.email.toLowerCase());
  
      if (!found || found.passwordHash !== obfuscatePassword(payload.password)) {
        throw new Error('E-mail ou senha inválidos.');
      }
  
      const publicUser = toPublicUser(found);
      localStorage.setItem(SESSION_KEY, JSON.stringify(publicUser));
      return publicUser;
    },
  
    updateProfile(userId: string, payload: UpdateProfilePayload): User {
      const users = getStoredUsers();
      const index = users.findIndex((u) => u.id === userId);
  
      if (index === -1) {
        throw new Error('Usuário não encontrado.');
      }
  
      const updated: StoredUser = {
        ...users[index],
        ...payload,
      };
  
      users[index] = updated;
      saveStoredUsers(users);
  
      const publicUser = toPublicUser(updated);
      localStorage.setItem(SESSION_KEY, JSON.stringify(publicUser));
      return publicUser;
    },
  
    logout(): void {
      localStorage.removeItem(SESSION_KEY);
    },
  };