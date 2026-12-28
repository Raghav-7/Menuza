import type {
  AnalyticsSummary, Business, BusinessInput, Category, CategoryInput, MenuItem, MenuItemInput, PublicBusiness,
  PublicItem, PublicMenu, RestaurantTable,
} from '../../types';
import type { AnalyticsJson, BusinessRow, CategoryRow, ItemRow, PublicMenuJson, TableRow } from './database.types';

function toPublicBusiness(row: PublicMenuJson['business']): PublicBusiness {
  return {
    id: row.id, slug: row.slug, name: row.name, description: row.description, descriptionTa: row.description_ta,
    address: row.address, phone: row.phone, whatsapp: row.whatsapp, openingHours: row.opening_hours,
    logoPath: row.logo_path, coverPath: row.cover_path, defaultLanguage: row.default_language,
    theme: row.theme, status: row.status,
  };
}
export const toBusiness = (row: BusinessRow): Business => ({ ...toPublicBusiness(row), ownerId: row.owner_id });

export const toCategory = (row: CategoryRow): Category => ({
  id: row.id, businessId: row.business_id, nameEn: row.name_en, nameTa: row.name_ta,
  position: row.position, enabled: row.enabled,
});

function toPublicItem(row: PublicMenuJson['items'][number]): PublicItem {
  return {
    id: row.id, categoryId: row.category_id, nameEn: row.name_en, nameTa: row.name_ta,
    descriptionEn: row.description_en, descriptionTa: row.description_ta, price: Number(row.price),
    foodType: row.food_type, available: row.available, imagePath: row.image_path,
    ingredients: row.ingredients, allergens: row.allergens, servingG: row.serving_g, calories: row.calories,
    proteinG: row.protein_g, carbsG: row.carbs_g, fatG: row.fat_g,
  };
}
export const toItem = (row: ItemRow): MenuItem => ({
  ...toPublicItem(row), businessId: row.business_id, position: row.position,
});

export const toTable = (row: TableRow): RestaurantTable => ({ id: row.id, businessId: row.business_id, code: row.code });

export const toPublicMenu = (json: PublicMenuJson): PublicMenu => ({
  business: toPublicBusiness(json.business),
  categories: json.categories.map((row) => ({ id: row.id, nameEn: row.name_en, nameTa: row.name_ta })),
  items: json.items.map(toPublicItem),
});

export const toAnalytics = (json: AnalyticsJson): AnalyticsSummary => ({
  menuOpens: json.menu_opens, itemViews: json.item_views, whatsappClicks: json.whatsapp_clicks,
  openedIn: json.opened_in, switchedTo: json.switched_to, series: json.series,
  topItems: json.top_items.map((row) => ({ itemId: row.item_id, nameEn: row.name_en, views: row.views })),
  tables: json.tables.map((row) => ({ code: row.code, opens: row.opens, whatsappClicks: row.whatsapp_clicks })),
});

const BUSINESS_COLUMNS = {
  slug: 'slug', name: 'name', description: 'description', descriptionTa: 'description_ta', address: 'address',
  phone: 'phone', whatsapp: 'whatsapp', openingHours: 'opening_hours', logoPath: 'logo_path', coverPath: 'cover_path',
  defaultLanguage: 'default_language', theme: 'theme', status: 'status',
} as const satisfies Record<keyof BusinessInput, keyof BusinessRow>;

const CATEGORY_COLUMNS = {
  nameEn: 'name_en', nameTa: 'name_ta', enabled: 'enabled',
} as const satisfies Record<keyof CategoryInput, keyof CategoryRow>;

const ITEM_COLUMNS = {
  categoryId: 'category_id', nameEn: 'name_en', nameTa: 'name_ta', descriptionEn: 'description_en',
  descriptionTa: 'description_ta', price: 'price', foodType: 'food_type', available: 'available',
  imagePath: 'image_path', ingredients: 'ingredients', allergens: 'allergens', servingG: 'serving_g',
  calories: 'calories', proteinG: 'protein_g', carbsG: 'carbs_g', fatG: 'fat_g',
} as const satisfies Record<keyof MenuItemInput, keyof ItemRow>;

type Renamed<T, M extends Record<keyof T, string>> = { [K in keyof T as M[K]]: T[K] };

/** Renames known fields only, so a stray property can never reach the database. */
function rename<T extends object, M extends Record<keyof T, string>>(columns: M, value: Partial<T>): Partial<Renamed<T, M>> {
  const entries = (Object.keys(columns) as (keyof T)[])
    .filter((field) => value[field] !== undefined)
    .map((field) => [columns[field], value[field]]);
  return Object.fromEntries(entries) as Partial<Renamed<T, M>>;
}

export const businessColumns = (value: Partial<BusinessInput>) => rename<BusinessInput, typeof BUSINESS_COLUMNS>(BUSINESS_COLUMNS, value);
export const categoryColumns = (value: Partial<CategoryInput>) => rename<CategoryInput, typeof CATEGORY_COLUMNS>(CATEGORY_COLUMNS, value);
export const itemColumns = (value: Partial<MenuItemInput>) => rename<MenuItemInput, typeof ITEM_COLUMNS>(ITEM_COLUMNS, value);
