import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { DEFAULT_BRANDING, SAMPLE_CATEGORIES, SAMPLE_MENU_ITEMS } from '../data/sampleMenu';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
  storage,
} from '../lib/firebase';
import {
  ID_PATTERN,
  LIMITS,
  SLUG_PATTERN,
  type ActivityEntityType,
  type BrandingInput,
  type CategoryInput,
  type MenuItemInput,
} from '../types/menu';

function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export function slugify(value: string, fallback = 'item'): string {
  const cleaned = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 56);
  return cleaned || fallback;
}

function makeDocId(prefix: string, name: string): string {
  const base = slugify(name, prefix).slice(0, 44);
  const rand = Math.random().toString(36).slice(2, 8);
  const id = `${base}-${rand}`;
  return ID_PATTERN.test(id) ? id.slice(0, LIMITS.ID_MAX) : `${prefix}-${rand}`;
}

export async function checkIsAdminUser(uid: string, email: string | null, emailVerified: boolean): Promise<boolean> {
  if (!uid || !emailVerified) return false;
  if (email && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

async function logActivity(
  action: string,
  entityType: ActivityEntityType,
  entityName: string,
  summary: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const logId = `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `activityLogs/${logId}`;
  try {
    await setDoc(doc(db, 'activityLogs', logId), {
      action: clampString(action, LIMITS.LOG_ACTION_MAX),
      entityType,
      entityName: clampString(entityName || 'Untitled', LIMITS.LOG_ENTITY_MAX),
      summary: clampString(summary, LIMITS.LOG_SUMMARY_MAX),
      actorUid: user.uid,
      actorName: clampString(user.displayName || user.email || 'Admin', LIMITS.ACTOR_NAME_MAX),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Activity log skipped:', error);
  }
}

function sanitizeMenuItemPayload(input: MenuItemInput, uid: string): DocumentData {
  const priceNum = Number(input.price);
  if (!Number.isFinite(priceNum) || priceNum <= 0 || priceNum > LIMITS.ITEM_PRICE_MAX) {
    throw new Error(`Price must be between 1 and ${LIMITS.ITEM_PRICE_MAX.toLocaleString()} ETB.`);
  }
  const name = clampString(input.name, LIMITS.ITEM_NAME_MAX);
  const description = clampString(input.description, LIMITS.ITEM_DESC_MAX);
  if (!name) throw new Error('Item name is required.');
  if (!description) throw new Error('Item description is required.');
  if (!ID_PATTERN.test(input.categoryId)) {
    throw new Error('Please choose a valid category.');
  }

  return {
    name,
    description,
    price: Math.round(priceNum * 100) / 100,
    categoryId: input.categoryId,
    categoryName: clampString(input.categoryName || 'Menu', LIMITS.CATEGORY_NAME_MAX),
    imageUrl: clampString(input.imageUrl || '', LIMITS.ITEM_IMAGE_URL_MAX),
    available: Boolean(input.available),
    featured: Boolean(input.featured),
    published: Boolean(input.published),
    badge: clampString(input.badge || '', LIMITS.ITEM_BADGE_MAX),
    prepTime: clampString(input.prepTime || '', LIMITS.ITEM_PREP_MAX),
    updatedBy: uid,
  };
}

export async function createMenuItem(input: MenuItemInput): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in as an admin to add menu items.');

  const id = makeDocId('item', input.name);
  const path = `menuItems/${id}`;
  const payload = sanitizeMenuItemPayload(input, user.uid);

  try {
    await setDoc(doc(db, 'menuItems', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity('Added item', 'item', payload.name, `Added ${payload.name} (${payload.price} ETB) to ${payload.categoryName}.`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMenuItem(id: string, input: MenuItemInput): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in as an admin to edit menu items.');
  const path = `menuItems/${id}`;
  const payload = sanitizeMenuItemPayload(input, user.uid);

  try {
    await updateDoc(doc(db, 'menuItems', id), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    await logActivity('Updated item', 'item', payload.name, `Updated ${payload.name} (${payload.price} ETB).`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleMenuItemFlag(
  id: string,
  name: string,
  field: 'available' | 'featured' | 'published',
  nextValue: boolean
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in as an admin to update items.');
  const path = `menuItems/${id}`;

  try {
    await updateDoc(doc(db, 'menuItems', id), {
      [field]: nextValue,
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
    const label =
      field === 'available'
        ? nextValue
          ? 'Marked available'
          : 'Marked unavailable'
        : field === 'featured'
          ? nextValue
            ? 'Featured item'
            : 'Removed from featured'
          : nextValue
            ? 'Published item'
            : 'Hidden from menu';
    await logActivity(label, 'item', name, `${label}: ${name}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMenuItem(id: string, name: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in as an admin to delete items.');
  const path = `menuItems/${id}`;

  try {
    await deleteDoc(doc(db, 'menuItems', id));
    await logActivity('Deleted item', 'item', name, `Removed ${name} from the menu.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function sanitizeCategoryPayload(input: CategoryInput): DocumentData {
  const name = clampString(input.name, LIMITS.CATEGORY_NAME_MAX);
  if (!name) throw new Error('Category name is required.');
  const rawSlug = slugify(input.slug || name, 'category');
  const slug = SLUG_PATTERN.test(rawSlug) ? rawSlug.slice(0, LIMITS.CATEGORY_SLUG_MAX) : 'category';
  const sortOrder = Math.max(0, Math.min(LIMITS.CATEGORY_SORT_MAX, Math.round(Number(input.sortOrder) || 0)));

  return {
    name,
    slug,
    description: clampString(input.description || '', LIMITS.CATEGORY_DESC_MAX),
    sortOrder,
    isActive: Boolean(input.isActive),
  };
}

export async function createCategory(input: CategoryInput): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in as an admin to create categories.');
  const payload = sanitizeCategoryPayload(input);
  const id = makeDocId('cat', payload.slug);
  const path = `categories/${id}`;

  try {
    await setDoc(doc(db, 'categories', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity('Added category', 'category', payload.name, `Created category "${payload.name}".`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCategory(id: string, input: CategoryInput): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in as an admin to edit categories.');
  const path = `categories/${id}`;
  const payload = sanitizeCategoryPayload(input);

  try {
    await updateDoc(doc(db, 'categories', id), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    await logActivity('Updated category', 'category', payload.name, `Updated category "${payload.name}".`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCategory(id: string, name: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in as an admin to delete categories.');
  const path = `categories/${id}`;

  try {
    await deleteDoc(doc(db, 'categories', id));
    await logActivity('Deleted category', 'category', name, `Deleted category "${name}".`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveBrandingSettings(input: BrandingInput): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in as an admin to update café branding.');
  const path = 'settings/branding';

  const cafeName = clampString(input.cafeName, LIMITS.BRAND_NAME_MAX);
  const welcomeHeading = clampString(input.welcomeHeading, LIMITS.BRAND_WELCOME_MAX);
  const subtitle = clampString(input.subtitle, LIMITS.BRAND_SUBTITLE_MAX);
  const currency = clampString(input.currency || 'ETB', LIMITS.BRAND_CURRENCY_MAX);

  if (!cafeName || !welcomeHeading || !subtitle) {
    throw new Error('Café name, welcome heading, and subtitle are required.');
  }

  try {
    await setDoc(doc(db, 'settings', 'branding'), {
      cafeName,
      welcomeHeading,
      subtitle,
      currency,
      logoUrl: clampString(input.logoUrl || '', LIMITS.ITEM_IMAGE_URL_MAX),
      heroImageUrl: clampString(input.heroImageUrl || '', LIMITS.ITEM_IMAGE_URL_MAX),
      address: clampString(input.address || '', LIMITS.BRAND_ADDRESS_MAX),
      phone: clampString(input.phone || '', LIMITS.BRAND_PHONE_MAX),
      openingHours: clampString(input.openingHours || '', LIMITS.BRAND_HOURS_MAX),
      wifiNote: clampString(input.wifiNote || '', LIMITS.BRAND_WIFI_MAX),
      instagramHandle: clampString(input.instagramHandle || '', LIMITS.BRAND_IG_MAX),
      menuBaseUrl: clampString(input.menuBaseUrl || '', LIMITS.BRAND_MENU_URL_MAX),
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
    await logActivity('Updated branding', 'branding', cafeName, `Updated café profile and branding settings.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedSampleMenuToFirestore(): Promise<{ categoriesCount: number; itemsCount: number }> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in as an admin to initialize the menu.');

  try {
    // Step 1: Write categories first so referential exists() checks pass cleanly
    const catBatch = writeBatch(db);
    for (const cat of SAMPLE_CATEGORIES) {
      catBatch.set(doc(db, 'categories', cat.id), {
        name: clampString(cat.name, LIMITS.CATEGORY_NAME_MAX),
        slug: slugify(cat.slug, 'category'),
        description: clampString(cat.description || '', LIMITS.CATEGORY_DESC_MAX),
        sortOrder: cat.sortOrder,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await catBatch.commit();

    // Step 2: Write sample menu items referencing committed categories
    const itemBatch = writeBatch(db);
    for (const item of SAMPLE_MENU_ITEMS) {
      itemBatch.set(doc(db, 'menuItems', item.id), {
        name: clampString(item.name, LIMITS.ITEM_NAME_MAX),
        description: clampString(item.description, LIMITS.ITEM_DESC_MAX),
        price: item.price,
        categoryId: item.categoryId,
        categoryName: clampString(item.categoryName, LIMITS.CATEGORY_NAME_MAX),
        imageUrl: clampString(item.imageUrl || '', LIMITS.ITEM_IMAGE_URL_MAX),
        available: item.available,
        featured: item.featured,
        published: true,
        badge: clampString(item.badge || '', LIMITS.ITEM_BADGE_MAX),
        prepTime: clampString(item.prepTime || '', LIMITS.ITEM_PREP_MAX),
        updatedBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await itemBatch.commit();

    // Step 3: Write default branding doc if missing
    const brandingSnap = await getDoc(doc(db, 'settings', 'branding'));
    if (!brandingSnap.exists()) {
      await setDoc(doc(db, 'settings', 'branding'), {
        ...DEFAULT_BRANDING,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
    }

    await logActivity(
      'Seeded sample menu',
      'system',
      'Mojo Mall Café',
      `Initialized ${SAMPLE_CATEGORIES.length} categories and ${SAMPLE_MENU_ITEMS.length} signature items in Cloud Firestore.`
    );

    return { categoriesCount: SAMPLE_CATEGORIES.length, itemsCount: SAMPLE_MENU_ITEMS.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'menuItems');
  }
}

export async function fetchRecentActivityLogs() {
  try {
    const q = query(collection(db, 'activityLogs'), orderBy('createdAt', 'desc'), limit(12));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'activityLogs');
  }
}

export function uploadCafeImage(
  file: File,
  folder: 'menu' | 'branding',
  onProgress?: (percent: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose a valid image file (JPG, PNG, or WebP).'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Image size must be under 5 MB.'));
      return;
    }

    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64);
    const storagePath = `${folder}/${Date.now()}-${cleanName}`;
    const storageRef = ref(storage, storagePath);
    const uploadTask = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error) => {
        if (error.code === 'storage/unauthorized') {
          reject(
            new Error(
              'Firebase Storage rejected this upload. Please deploy storage.rules in Firebase Console or paste a direct image URL.'
            )
          );
          return;
        }
        reject(new Error(error.message || 'Image upload failed.'));
      },
      async () => {
        try {
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(url);
        } catch {
          reject(new Error('Image uploaded, but retrieving its URL failed.'));
        }
      }
    );
  });
}

export function formatPrice(amount: number, currency = 'ETB'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${safe.toLocaleString('en-US', { maximumFractionDigits: 0 })} ${currency}`;
}
