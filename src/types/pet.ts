export interface Pet {
  id: string;
  name: string;
  age: string;
  size: string;
  temperament: string;
  location: string;
  image?: string;
  accentColor?: 'coral' | 'secondary' | 'primary';
}
