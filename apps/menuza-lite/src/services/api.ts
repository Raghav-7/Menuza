import type {
  AnalyticsDays, AnalyticsEvent, AnalyticsSummary, Business, BusinessInput, Category, CategoryInput,
  MenuItem, MenuItemInput, PublicMenu, RestaurantTable, SessionUser,
} from '../types';

export type ApiErrorCode = 'network' | 'auth' | 'conflict' | 'validation' | 'forbidden' | 'not_found' | 'unknown';

/** Every service failure. `message` is written for the restaurant owner and safe to display. */
export class ApiError extends Error {
  constructor(readonly code: ApiErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ApiError';
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Something went wrong. Please try again.';
}

export type ImageKind = 'logo' | 'cover' | 'item';

export interface MenuzaApi {
  readonly mode: 'live' | 'demo';

  auth: {
    getUser(): Promise<SessionUser | null>;
    /** Calls back on every sign-in and sign-out, including in another tab. Returns an unsubscribe function. */
    onChange(callback: (user: SessionUser | null) => void): () => void;
    signUp(input: { email: string; password: string; fullName: string }): Promise<{ needsEmailConfirmation: boolean }>;
    signIn(input: { email: string; password: string }): Promise<void>;
    signOut(): Promise<void>;
    sendPasswordReset(email: string): Promise<void>;
    updatePassword(password: string): Promise<void>;
  };

  business: {
    /** The signed-in owner's restaurant, or null before onboarding. */
    getMine(): Promise<Business | null>;
    create(input: BusinessInput): Promise<Business>;
    update(id: string, patch: Partial<BusinessInput>): Promise<Business>;
    /** The caller's own slug counts as available. */
    isSlugAvailable(slug: string): Promise<boolean>;
  };

  menu: {
    listCategories(businessId: string): Promise<Category[]>;
    createCategory(businessId: string, input: CategoryInput): Promise<Category>;
    updateCategory(id: string, patch: Partial<CategoryInput>): Promise<Category>;
    /** Moves the category's dishes to `moveTo`, or deletes them too when it is null. */
    deleteCategory(id: string, moveTo: string | null): Promise<void>;
    reorderCategories(idsInOrder: string[]): Promise<void>;
    listItems(businessId: string): Promise<MenuItem[]>;
    createItem(businessId: string, input: MenuItemInput): Promise<MenuItem>;
    updateItem(id: string, patch: Partial<MenuItemInput>): Promise<MenuItem>;
    deleteItem(id: string): Promise<void>;
    reorderItems(idsInOrder: string[]): Promise<void>;
  };

  tables: {
    list(businessId: string): Promise<RestaurantTable[]>;
    create(businessId: string, codes: string[]): Promise<RestaurantTable[]>;
    remove(id: string): Promise<void>;
  };

  images: {
    /** Validates, shrinks and stores a picture. Returns the path to save on the record. */
    upload(businessId: string, kind: ImageKind, file: File): Promise<string>;
    /** Best effort: a leftover file never blocks the owner. */
    remove(path: string): Promise<void>;
    url(path: string | null): string | null;
  };

  publicMenu: {
    /** null when there is no published restaurant at this address. Owners also get their own draft. */
    get(slug: string): Promise<PublicMenu | null>;
    /** Never rejects: counting must not break a customer's menu. */
    track(event: AnalyticsEvent): Promise<void>;
  };

  analytics: {
    summary(businessId: string, days: AnalyticsDays): Promise<AnalyticsSummary>;
  };
}
