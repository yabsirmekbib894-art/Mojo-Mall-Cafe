import type { Timestamp } from 'firebase/firestore';

export const LIMITS = {
  ID_MAX: 128,
  CATEGORY_NAME_MAX: 60,
  CATEGORY_SLUG_MAX: 60,
  CATEGORY_DESC_MAX: 200,
  CATEGORY_SORT_MAX: 1000,
  ITEM_NAME_MAX: 80,
  ITEM_DESC_MAX: 320,
  ITEM_PRICE_MAX: 1000000,
  ITEM_IMAGE_URL_MAX: 1200,
  ITEM_BADGE_MAX: 40,
  ITEM_PREP_MAX: 30,
  BRAND_NAME_MAX: 80,
  BRAND_WELCOME_MAX: 120,
  BRAND_SUBTITLE_MAX: 200,
  BRAND_CURRENCY_MAX: 10,
  BRAND_ADDRESS_MAX: 200,
  BRAND_PHONE_MAX: 40,
  BRAND_HOURS_MAX: 120,
  BRAND_WIFI_MAX: 100,
  BRAND_IG_MAX: 60,
  BRAND_MENU_URL_MAX: 500,
  LOG_ACTION_MAX: 60,
  LOG_ENTITY_MAX: 120,
  LOG_SUMMARY_MAX: 240,
  ACTOR_NAME_MAX: 80,
} as const;

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const SLUG_PATTERN = /^[a-z0-9-]+$/;

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: Timestamp | Date | string | null;
  updatedAt?: Timestamp | Date | string | null;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  categoryId: string;
  categoryName: string;
  imageUrl?: string;
  available: boolean;
  featured: boolean;
  published: boolean;
  badge?: string;
  prepTime?: string;
  updatedBy: string;
  createdAt?: Timestamp | Date | string | null;
  updatedAt?: Timestamp | Date | string | null;
}

export interface BrandingSettings {
  cafeName: string;
  welcomeHeading: string;
  subtitle: string;
  currency: string;
  logoUrl?: string;
  heroImageUrl?: string;
  address?: string;
  phone?: string;
  openingHours?: string;
  wifiNote?: string;
  instagramHandle?: string;
  menuBaseUrl?: string;
  updatedBy: string;
  updatedAt?: Timestamp | Date | string | null;
}

export type ActivityEntityType = 'item' | 'category' | 'branding' | 'system';

export interface ActivityLog {
  id: string;
  action: string;
  entityType: ActivityEntityType;
  entityName: string;
  summary: string;
  actorUid: string;
  actorName: string;
  createdAt?: Timestamp | Date | string | null;
}

export interface MenuItemInput {
  name: string;
  description: string;
  price: number;
  categoryId: string;
  categoryName: string;
  imageUrl: string;
  available: boolean;
  featured: boolean;
  published: boolean;
  badge: string;
  prepTime: string;
}

export interface CategoryInput {
  name: string;
  slug?: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
}

export interface BrandingInput {
  cafeName: string;
  welcomeHeading: string;
  subtitle: string;
  currency: string;
  logoUrl: string;
  heroImageUrl: string;
  address: string;
  phone: string;
  openingHours: string;
  wifiNote: string;
  instagramHandle: string;
  menuBaseUrl: string;
}

export type AppView = 'menu' | 'admin';
export type AdminTab = 'overview' | 'items' | 'categories' | 'branding' | 'preview';
