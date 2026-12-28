export type Language = 'en' | 'ta';
export type FoodType = 'veg' | 'non_veg' | 'egg';
export type Theme = 'teal' | 'coffee' | 'leaf' | 'chilli';
export type BusinessStatus = 'draft' | 'published';

export interface TimeRange { open: string; close: string }
/** Seven days, Sunday first. An empty day is closed. */
export type OpeningHours = TimeRange[][];

export interface PublicBusiness {
  id: string;
  slug: string;
  name: string;
  description: string;
  descriptionTa: string;
  address: string;
  phone: string;
  /** International format, digits only. */
  whatsapp: string;
  openingHours: OpeningHours;
  logoPath: string | null;
  coverPath: string | null;
  defaultLanguage: Language;
  theme: Theme;
  status: BusinessStatus;
}
export type Business = PublicBusiness & { ownerId: string };
export type BusinessInput = Omit<PublicBusiness, 'id'>;

export interface PublicCategory { id: string; nameEn: string; nameTa: string }
export interface Category extends PublicCategory { businessId: string; position: number; enabled: boolean }
export type CategoryInput = Pick<Category, 'nameEn' | 'nameTa' | 'enabled'>;

export interface PublicItem {
  id: string;
  categoryId: string;
  nameEn: string;
  nameTa: string;
  descriptionEn: string;
  descriptionTa: string;
  price: number;
  foodType: FoodType;
  available: boolean;
  imagePath: string | null;
  ingredients: string;
  allergens: string;
  servingG: number | null;
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
}
export interface MenuItem extends PublicItem { businessId: string; position: number }
export type MenuItemInput = Omit<PublicItem, 'id'>;

export interface RestaurantTable { id: string; businessId: string; code: string }

/** What a customer receives. Hidden categories and their dishes are already left out. */
export interface PublicMenu {
  business: PublicBusiness;
  categories: PublicCategory[];
  items: PublicItem[];
}

export type AnalyticsEvent = {
  businessId: string;
  language: Language;
  tableCode: string | null;
} & ({ type: 'menu_open' | 'language_select' | 'whatsapp_click' } | { type: 'item_view'; itemId: string });

/** null = since the beginning; the series is then empty. */
export type AnalyticsDays = 1 | 7 | 30 | null;
export interface AnalyticsSummary {
  menuOpens: number;
  itemViews: number;
  whatsappClicks: number;
  openedIn: Record<Language, number>;
  switchedTo: Record<Language, number>;
  /** bucket is "HH:MM" for one day, "YYYY-MM-DD" otherwise. */
  series: { bucket: string; opens: number }[];
  topItems: { itemId: string; nameEn: string; views: number }[];
  tables: { code: string; opens: number; whatsappClicks: number }[];
}

export interface SessionUser { id: string; email: string; fullName: string }
