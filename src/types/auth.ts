export interface User {
    id: string;
    name: string;
    email: string;
    phone?: string;
    city?: string;
    about?: string;
    avatar?: string;
  }
  
  export interface StoredUser extends User {
    passwordHash: string;
  }
  
  export interface RegisterPayload {
    name: string;
    email: string;
    password: string;
  }
  
  export interface LoginPayload {
    email: string;
    password: string;
  }
  
  export interface UpdateProfilePayload {
    name: string;
    phone?: string;
    city?: string;
    about?: string;
    avatar?: string;
  }