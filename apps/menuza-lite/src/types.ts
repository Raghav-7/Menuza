export type Role = 'admin' | 'owner' | 'customer';
export type DietType = 'Veg' | 'Non-Veg' | 'Egg';
export type Language = 'en' | 'ta';

export interface Business {
  id: number;
  name: string;
  slug: string;
  owner: number;
  active: boolean;
  template: number;
  scans: number;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'owner';
  business?: number;
  active: boolean;
}

export interface MenuTemplate {
  id: number;
  name: string;
  status: 'Published' | 'Draft';
  valid: boolean;
  html: string;
}

export interface Category {
  id: number;
  en: string;
  ta: string;
}

export interface MenuItem {
  id: number;
  category: number;
  en: string;
  ta: string;
  description: string;
  descriptionTa: string;
  price: number;
  diet: DietType;
  available: boolean;
  views: number;
  ingredients?: string;
  allergens?: string;
  serving?: number;
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
}

export interface Combo {
  id: number;
  name: string;
  items: number[];
  discount: number;
}

export interface ShopProfile {
  name: string;
  description: string;
  address: string;
  phone: string;
  whatsapp: string;
  googleReviewUrl: string;
  hours: string;
}

export interface Branding {
  color: string;
  accent: string;
  title: string;
  tagline: string;
}

export interface MenuzaState {
  businesses: Business[];
  users: User[];
  templates: MenuTemplate[];
  categories: Category[];
  items: MenuItem[];
  combos: Combo[];
  profile: ShopProfile;
  branding: Branding;
}
