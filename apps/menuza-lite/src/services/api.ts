import type {
  AdminOverview, AnalyticsDays, AnalyticsEvent, AnalyticsSummary, Business, BusinessInput, Category, CategoryInput, Combo, ComboInput,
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

/** Old addresses stay reserved for printed codes, so their number is limited. */
export const MAX_OLD_ADDRESSES = 10;
export const TOO_MANY_ADDRESSES = `You have already changed your web address ${MAX_OLD_ADDRESSES} times. Choose one you used before, or contact Menuza.`;

export interface MenuzaApi {
  readonly mode: 'live' | 'demo';

  auth: {
    getUser(): Promise<SessionUser | null>;
    /** Calls back on every sign-in and sign-out, including in another tab. Returns an unsubscribe function. */
    onChange(callback: (user: SessionUser | null) => void): () => void;
    signUp(input: { email: string; password: string; fullName: string }): Promise<{ needsEmailConfirmation: boolean }>;
    /** Sends the sign-up link again. Never says whether the address has an account. */
    resendConfirmation(email: string): Promise<void>;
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
    /** The caller's own address, and those they used before, count as available. */
    isSlugAvailable(slug: string): Promise<boolean>;
  };

  menu: {
    listCategories(businessId: string): Promise<Category[]>;
    createCategory(businessId: string, input: CategoryInput): Promise<Category>;
    updateCategory(id: string, patch: Partial<CategoryInput>): Promise<Category>;
    /**
     * Moves the category's dishes, or deletes exactly as many as the owner was told about.
     * Rejects with "conflict" if that number is no longer right.
     */
    deleteCategory(id: string, dishes: { moveTo: string } | { deleteCount: number }): Promise<void>;
    reorderCategories(idsInOrder: string[]): Promise<void>;
    listItems(businessId: string): Promise<MenuItem[]>;
    /** Give the same `id` when trying again after a lost connection: it never adds the dish twice. */
    createItem(businessId: string, input: MenuItemInput, id?: string): Promise<MenuItem>;
    updateItem(id: string, patch: Partial<MenuItemInput>): Promise<MenuItem>;
    deleteItem(id: string): Promise<void>;
    reorderItems(idsInOrder: string[]): Promise<void>;
    listCombos(businessId: string): Promise<Combo[]>;
    /** The same `id` makes trying again safe, as for a dish. */
    createCombo(businessId: string, input: ComboInput, id?: string): Promise<Combo>;
    updateCombo(id: string, patch: Partial<ComboInput>): Promise<Combo>;
    deleteCombo(id: string): Promise<void>;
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
    /** An address the restaurant used before works too: printed QR codes may still hold it. */
    get(slug: string): Promise<PublicMenu | null>;
    /** Never rejects: counting must not break a customer's menu. */
    track(event: AnalyticsEvent): Promise<void>;
  };

  analytics: {
    summary(businessId: string, days: AnalyticsDays): Promise<AnalyticsSummary>;
  };

  /** For the Menuza team. Everyone else gets "forbidden" from the database, whatever the page shows. */
  admin: {
    isAdmin(): Promise<boolean>;
    overview(): Promise<AdminOverview>;
    setSuspended(businessId: string, suspended: boolean): Promise<void>;
  };
}
