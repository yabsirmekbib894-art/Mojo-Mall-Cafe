import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Database,
  Eye,
  EyeOff,
  FolderKanban,
  ImagePlus,
  LayoutDashboard,
  Loader2,
  LogOut,
  Monitor,
  Palette,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Smartphone,
  Star,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import {
  LIMITS,
  type ActivityLog,
  type AdminTab,
  type BrandingInput,
  type BrandingSettings,
  type Category,
  type CategoryInput,
  type MenuItem,
  type MenuItemInput,
} from '../../types/menu';
import {
  createCategory,
  createMenuItem,
  deleteCategory,
  deleteMenuItem,
  fetchRecentActivityLogs,
  formatPrice,
  saveBrandingSettings,
  seedSampleMenuToFirestore,
  toggleMenuItemFlag,
  updateCategory,
  updateMenuItem,
  uploadCafeImage,
} from '../../services/menuService';
import { BrandMark } from '../common/BrandMark';
import { MenuArtwork } from '../common/MenuArtwork';
import { CustomerMenu } from '../customer/CustomerMenu';
import { ItemModal } from './ItemModal';

interface AdminDashboardProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  branding: BrandingSettings;
  categories: Category[];
  items: MenuItem[];
  isUsingPreviewFallback: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBackToMenu: () => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

function formatLogTime(value: ActivityLog['createdAt']): string {
  if (!value) return 'Just now';
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof value.toDate === 'function') {
    return value.toDate().toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  const d = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  authReady,
  isAdmin,
  branding,
  categories,
  items,
  isUsingPreviewFallback,
  onSignIn,
  onSignOut,
  onBackToMenu,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [signingIn, setSigningIn] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  // Item filters & modal
  const [itemSearch, setItemSearch] = useState('');
  const [itemCategoryFilter, setItemCategoryFilter] = useState('all');
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [confirmDeleteItemId, setConfirmDeleteItemId] = useState<string | null>(null);

  // Category state
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder, setCatOrder] = useState('1');
  const [catActive, setCatActive] = useState(true);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [savingCategory, setSavingCategory] = useState(false);
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);

  // Branding state
  const [brandForm, setBrandForm] = useState<BrandingInput>({
    cafeName: branding.cafeName,
    welcomeHeading: branding.welcomeHeading,
    subtitle: branding.subtitle,
    currency: branding.currency,
    logoUrl: branding.logoUrl || '',
    heroImageUrl: branding.heroImageUrl || '',
    address: branding.address || '',
    phone: branding.phone || '',
    openingHours: branding.openingHours || '',
    wifiNote: branding.wifiNote || '',
    instagramHandle: branding.instagramHandle || '',
    menuBaseUrl: branding.menuBaseUrl || '',
  });
  const [savingBrand, setSavingBrand] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);

  // Preview mode state
  const [previewDevice, setPreviewDevice] = useState<'mobile' | 'desktop'>('mobile');

  useEffect(() => {
    setBrandForm({
      cafeName: branding.cafeName,
      welcomeHeading: branding.welcomeHeading,
      subtitle: branding.subtitle,
      currency: branding.currency,
      logoUrl: branding.logoUrl || '',
      heroImageUrl: branding.heroImageUrl || '',
      address: branding.address || '',
      phone: branding.phone || '',
      openingHours: branding.openingHours || '',
      wifiNote: branding.wifiNote || '',
      instagramHandle: branding.instagramHandle || '',
      menuBaseUrl: branding.menuBaseUrl || '',
    });
  }, [branding]);

  useEffect(() => {
    if (!user || !isAdmin) return;
    let active = true;
    setLogsLoading(true);
    fetchRecentActivityLogs()
      .then((logs) => {
        if (active) setActivityLogs(logs as ActivityLog[]);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLogsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, isAdmin, items.length, categories.length]);

  const sortedCategories = useMemo(
    () => categories.slice().sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const categorySlugById = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach((cat) => {
      map[cat.id] = cat.slug;
    });
    return map;
  }, [categories]);

  const stats = useMemo(() => {
    const totalItems = items.length;
    const totalCategories = categories.length;
    const availableCount = items.filter((i) => i.available).length;
    const unavailableCount = totalItems - availableCount;
    const featuredCount = items.filter((i) => i.featured).length;
    return { totalItems, totalCategories, availableCount, unavailableCount, featuredCount };
  }, [items, categories]);

  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return items.filter((item) => {
      if (itemCategoryFilter !== 'all' && item.categoryId !== itemCategoryFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.categoryName.toLowerCase().includes(q)
      );
    });
  }, [items, itemSearch, itemCategoryFilter]);

  const refreshLogs = async () => {
    if (!isAdmin) return;
    try {
      const logs = await fetchRecentActivityLogs();
      setActivityLogs(logs as ActivityLog[]);
    } catch {
      // ignore
    }
  };

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      await onSignIn();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Sign-in failed.', 'error');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSeedMenu = async () => {
    setSeeding(true);
    try {
      const result = await seedSampleMenuToFirestore();
      onNotify(`Published ${result.categoriesCount} categories and ${result.itemsCount} items to Firestore.`, 'success');
      await refreshLogs();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to initialize menu.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveItem = async (input: MenuItemInput, editingId: string | null) => {
    if (isUsingPreviewFallback) {
      throw new Error('Please click "Initialize Menu in Firestore" on the Overview tab first so categories exist in the database.');
    }
    if (editingId) {
      await updateMenuItem(editingId, input);
      onNotify(`Updated "${input.name}".`, 'success');
    } else {
      await createMenuItem(input);
      onNotify(`Added "${input.name}" to the menu.`, 'success');
    }
    await refreshLogs();
  };

  const handleToggleItem = async (item: MenuItem, field: 'available' | 'featured' | 'published') => {
    if (isUsingPreviewFallback) {
      onNotify('Initialize the menu in Firestore first to edit live items.', 'error');
      return;
    }
    try {
      await toggleMenuItemFlag(item.id, item.name, field, !item[field]);
      onNotify(`Updated ${item.name}.`, 'success');
      await refreshLogs();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update item.', 'error');
    }
  };

  const handleDeleteItem = async (item: MenuItem) => {
    if (isUsingPreviewFallback) {
      onNotify('Initialize the menu in Firestore first.', 'error');
      return;
    }
    try {
      await deleteMenuItem(item.id, item.name);
      setConfirmDeleteItemId(null);
      onNotify(`Deleted "${item.name}".`, 'success');
      await refreshLogs();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not delete item.', 'error');
    }
  };

  const resetCategoryForm = () => {
    setEditingCategoryId(null);
    setCatName('');
    setCatDesc('');
    setCatOrder(String(sortedCategories.length + 1));
    setCatActive(true);
  };

  const handleEditCategory = (cat: Category) => {
    setEditingCategoryId(cat.id);
    setCatName(cat.name);
    setCatDesc(cat.description || '');
    setCatOrder(String(cat.sortOrder));
    setCatActive(cat.isActive);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) {
      onNotify('Category name is required.', 'error');
      return;
    }
    setSavingCategory(true);
    const payload: CategoryInput = {
      name: catName.trim(),
      description: catDesc.trim(),
      sortOrder: Number(catOrder) || 0,
      isActive: catActive,
    };
    try {
      if (editingCategoryId && !isUsingPreviewFallback) {
        await updateCategory(editingCategoryId, payload);
        onNotify(`Updated category "${payload.name}".`, 'success');
      } else {
        await createCategory(payload);
        onNotify(`Created category "${payload.name}".`, 'success');
      }
      resetCategoryForm();
      await refreshLogs();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not save category.', 'error');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    const linkedCount = items.filter((i) => i.categoryId === cat.id).length;
    if (linkedCount > 0) {
      onNotify(`Move or delete the ${linkedCount} item(s) in "${cat.name}" first.`, 'error');
      setConfirmDeleteCatId(null);
      return;
    }
    try {
      await deleteCategory(cat.id, cat.name);
      setConfirmDeleteCatId(null);
      onNotify(`Deleted category "${cat.name}".`, 'success');
      await refreshLogs();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not delete category.', 'error');
    }
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBrand(true);
    try {
      await saveBrandingSettings(brandForm);
      onNotify('Café branding saved and published.', 'success');
      await refreshLogs();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save branding.', 'error');
    } finally {
      setSavingBrand(false);
    }
  };

  const handleBrandImageUpload = async (file: File, target: 'logoUrl' | 'heroImageUrl') => {
    if (target === 'logoUrl') setUploadingLogo(true);
    else setUploadingHero(true);
    try {
      const url = await uploadCafeImage(file, 'branding');
      setBrandForm((prev) => ({ ...prev, [target]: url }));
      onNotify(target === 'logoUrl' ? 'Logo uploaded. Save branding to apply.' : 'Hero image uploaded. Save branding to apply.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    } finally {
      if (target === 'logoUrl') setUploadingLogo(false);
      else setUploadingHero(false);
    }
  };

  // Auth loading state
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0F0B09] text-[#F5EFE6] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm text-[#C8BAA6]">
          <Loader2 className="w-4 h-4 animate-spin text-[#C99B4E]" />
          Checking admin session…
        </div>
      </div>
    );
  }

  // Unauthenticated Login Gate
  if (!user) {
    return (
      <div className="min-h-screen bg-[#0F0B09] text-[#F5EFE6] flex flex-col">
        <header className="h-16 px-5 sm:px-8 border-b border-[#F5EFE6]/10 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex items-center gap-2 text-sm text-[#C8BAA6] hover:text-[#F5EFE6] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Menu
          </button>
          <BrandMark name={branding.cafeName} logoUrl={branding.logoUrl} size="sm" />
        </header>

        <main className="flex-1 flex items-center justify-center p-5">
          <div className="w-full max-w-md bg-[#16110D] border border-[#F5EFE6]/10 rounded-2xl p-8 text-center">
            <p className="text-xs tracking-[0.2em] text-[#C99B4E] font-medium mb-2">
              Management Portal
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5EFE6]">
              Admin Sign In
            </h1>
            <p className="mt-3 text-sm text-[#B9AA98] leading-relaxed">
              Sign in with your verified Google admin account to manage menu items, pricing in ETB, categories, food photos, and café branding.
            </p>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="mt-7 w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-lg bg-[#C99B4E] text-[#0F0B09] text-sm font-semibold hover:bg-[#D6AF66] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {signingIn && <Loader2 className="w-4 h-4 animate-spin" />}
              Continue with Google
            </button>

            <p className="mt-5 text-xs text-[#877865] leading-relaxed">
              Public customers never need to sign in to view the digital menu.
            </p>
          </div>
        </main>
      </div>
    );
  }

  // Signed-in non-admin gate
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#0F0B09] text-[#F5EFE6] flex flex-col">
        <header className="h-16 px-5 sm:px-8 border-b border-[#F5EFE6]/10 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex items-center gap-2 text-sm text-[#C8BAA6] hover:text-[#F5EFE6] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Menu
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 text-sm text-[#C8BAA6] hover:text-[#F5EFE6] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </header>
        <main className="flex-1 flex items-center justify-center p-5">
          <div className="w-full max-w-md bg-[#16110D] border border-[#F5EFE6]/10 rounded-2xl p-8 text-center">
            <ShieldAlert className="w-10 h-10 text-[#D48A7E] mx-auto mb-3" />
            <h1 className="font-display text-3xl font-semibold text-[#F5EFE6]">Admin Access Required</h1>
            <p className="mt-3 text-sm text-[#B9AA98] leading-relaxed">
              Signed in as <span className="text-[#F5EFE6] font-medium">{user.email}</span>. This account is not currently listed as an administrator for {branding.cafeName}.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onSignOut}
                className="w-full min-h-[44px] rounded-lg bg-[#C99B4E] text-[#0F0B09] text-sm font-semibold hover:bg-[#D6AF66] cursor-pointer"
              >
                Switch Google Account
              </button>
              <button
                type="button"
                onClick={onBackToMenu}
                className="w-full min-h-[44px] rounded-lg border border-[#F5EFE6]/15 text-[#F5EFE6] text-sm hover:border-[#C99B4E]/50 cursor-pointer"
              >
                View Public Menu
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'items', label: 'Menu Items', icon: UtensilsCrossed },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'branding', label: 'Branding', icon: Palette },
    { id: 'preview', label: 'Live Preview', icon: Eye },
  ];

  return (
    <div className="min-h-screen bg-[#0F0B09] text-[#F5EFE6] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 flex-col bg-[#140F0C] border-r border-[#F5EFE6]/10 min-h-screen sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-[#F5EFE6]/10">
          <BrandMark name={branding.cafeName} logoUrl={branding.logoUrl} size="sm" />
          <p className="mt-1.5 text-xs text-[#A89882]">Admin Dashboard</p>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 min-h-[42px] rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#C99B4E]/15 text-[#E3C48A]'
                    : 'text-[#B9AA98] hover:text-[#F5EFE6] hover:bg-[#1D1611]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#F5EFE6]/10 space-y-3">
          <div className="text-xs">
            <p className="text-[#F5EFE6] font-medium truncate">{user.displayName || 'Admin'}</p>
            <p className="text-[#877865] truncate">{user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToMenu}
              className="flex-1 px-3 py-2 rounded-lg border border-[#F5EFE6]/15 text-xs text-[#E5DAC9] hover:border-[#C99B4E]/50 cursor-pointer whitespace-nowrap"
            >
              Public Menu
            </button>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out"
              className="p-2 rounded-lg border border-[#F5EFE6]/15 text-[#B9AA98] hover:text-[#F5EFE6] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile/Tablet Header */}
        <header className="lg:hidden sticky top-0 z-20 bg-[#140F0C]/95 backdrop-blur-md border-b border-[#F5EFE6]/10">
          <div className="px-4 h-14 flex items-center justify-between gap-3">
            <BrandMark name={branding.cafeName} logoUrl={branding.logoUrl} size="sm" />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onBackToMenu}
                className="px-3 py-1.5 min-h-[36px] rounded-lg border border-[#F5EFE6]/15 text-xs text-[#E5DAC9] cursor-pointer whitespace-nowrap"
              >
                View Menu
              </button>
              <button
                type="button"
                onClick={onSignOut}
                aria-label="Sign out"
                className="w-9 h-9 rounded-lg border border-[#F5EFE6]/15 text-[#B9AA98] flex items-center justify-center cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-1 px-3 pb-2 overflow-x-auto no-scrollbar">
            {navItems.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-2 min-h-[38px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'bg-[#C99B4E] text-[#0F0B09]' : 'text-[#B9AA98] bg-[#1D1611]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-7 lg:p-10 max-w-6xl w-full mx-auto">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs tracking-[0.18em] text-[#C99B4E] font-medium mb-1">
                    Dashboard Overview
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5EFE6]">
                    {branding.cafeName}
                  </h1>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingItem(null);
                      setItemModalOpen(true);
                    }}
                    disabled={isUsingPreviewFallback}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg bg-[#C99B4E] text-[#0F0B09] text-sm font-semibold hover:bg-[#D6AF66] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    Add Menu Item
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('preview')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg border border-[#F5EFE6]/15 text-[#F5EFE6] text-sm font-medium hover:border-[#C99B4E]/50 cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-4 h-4 text-[#C99B4E]" />
                    Live Preview
                  </button>
                </div>
              </div>

              {isUsingPreviewFallback && (
                <div className="rounded-2xl border border-[#C99B4E]/40 bg-[#1B140E] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <Database className="w-5 h-5 text-[#E3C48A] shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-base font-semibold text-[#F5EFE6]">
                        Initialize your Cloud Firestore menu
                      </h2>
                      <p className="mt-1 text-sm text-[#C8BAA6] max-w-xl">
                        Your database is connected and empty. Seed all 14 starter categories and 18 Mojo Mall Café signature dishes to begin editing live prices, availability, and photography.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSeedMenu}
                    disabled={seeding}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-[#C99B4E] text-[#0F0B09] text-sm font-semibold hover:bg-[#D6AF66] disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {seeding && <Loader2 className="w-4 h-4 animate-spin" />}
                    {seeding ? 'Publishing…' : 'Seed Sample Menu'}
                  </button>
                </div>
              )}

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                  { label: 'Total Menu Items', value: stats.totalItems },
                  { label: 'Categories', value: stats.totalCategories },
                  { label: 'Available Items', value: stats.availableCount },
                  { label: 'Unavailable', value: stats.unavailableCount },
                  { label: 'Featured Dishes', value: stats.featuredCount },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="bg-[#16110D] border border-[#F5EFE6]/10 rounded-xl p-5"
                  >
                    <p className="text-xs text-[#A89882]">{metric.label}</p>
                    <p className="mt-2 font-display text-4xl font-semibold text-[#F5EFE6] tabular-nums">
                      {metric.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Recent Updates */}
              <div className="bg-[#16110D] border border-[#F5EFE6]/10 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                    Recent Menu Updates
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('items')}
                    className="text-xs text-[#E3C48A] hover:text-[#F5EFE6] cursor-pointer"
                  >
                    Manage all items
                  </button>
                </div>

                {logsLoading ? (
                  <p className="text-sm text-[#A89882] py-4">Loading recent updates…</p>
                ) : activityLogs.length === 0 ? (
                  <p className="text-sm text-[#A89882] py-4">
                    No updates recorded yet. Seed the sample menu or add your first dish to see live activity here.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#F5EFE6]/8">
                    {activityLogs.map((log) => (
                      <li key={log.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <div>
                          <p className="text-sm text-[#F5EFE6]">{log.summary}</p>
                          <p className="text-xs text-[#877865] mt-0.5">
                            {log.action} · {log.actorName}
                          </p>
                        </div>
                        <span className="text-xs text-[#A89882] tabular-nums whitespace-nowrap">
                          {formatLogTime(log.createdAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* MENU ITEMS TAB */}
          {activeTab === 'items' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs tracking-[0.18em] text-[#C99B4E] font-medium mb-1">Catalog Management</p>
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5EFE6]">
                    Menu Items
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingItem(null);
                    setItemModalOpen(true);
                  }}
                  disabled={isUsingPreviewFallback}
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-[#C99B4E] text-[#0F0B09] text-sm font-semibold hover:bg-[#D6AF66] disabled:opacity-50 cursor-pointer whitespace-nowrap self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" />
                  Add Item
                </button>
              </div>

              {isUsingPreviewFallback && (
                <div className="rounded-xl border border-[#C99B4E]/35 bg-[#1B140E] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-sm text-[#C8BAA6]">
                    Showing preview menu. Click Seed Sample Menu to write these items to Firestore so you can edit them.
                  </p>
                  <button
                    type="button"
                    onClick={handleSeedMenu}
                    disabled={seeding}
                    className="px-4 py-2 min-h-[40px] rounded-lg bg-[#C99B4E] text-[#0F0B09] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    {seeding ? 'Publishing…' : 'Seed Sample Menu'}
                  </button>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#A89882] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={itemSearch}
                    onChange={(e) => setItemSearch(e.target.value)}
                    placeholder="Search menu items..."
                    className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-lg bg-[#16110D] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] placeholder:text-[#877865] focus:outline-none focus:border-[#C99B4E]"
                  />
                </div>
                <select
                  value={itemCategoryFilter}
                  onChange={(e) => setItemCategoryFilter(e.target.value)}
                  className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#16110D] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#C99B4E] sm:w-52"
                >
                  <option value="all">All Categories</option>
                  {sortedCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-3">
                {filteredItems.map((item) => (
                  <div
                    key={item.id}
                    className="bg-[#16110D] border border-[#F5EFE6]/10 rounded-xl p-4 flex flex-col md:flex-row md:items-center gap-4"
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <MenuArtwork
                        src={item.imageUrl}
                        alt={item.name}
                        categorySlug={categorySlugById[item.categoryId] || item.categoryId}
                        categoryName={item.categoryName}
                        aspectClass="aspect-[4/3]"
                        className="w-24 shrink-0 rounded-lg border border-[#F5EFE6]/10"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs text-[#A89882] flex-wrap">
                          <span>{item.categoryName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#E3C48A] font-semibold tabular-nums">
                            {formatPrice(item.price, branding.currency)}
                          </span>
                          {!item.published && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#D48A7E]">Hidden</span>
                            </>
                          )}
                        </div>
                        <h3 className="font-display text-xl font-semibold text-[#F5EFE6] truncate mt-0.5">
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#B9AA98] line-clamp-1 mt-0.5">{item.description}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 md:justify-end">
                      <button
                        type="button"
                        onClick={() => handleToggleItem(item, 'available')}
                        className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap ${
                          item.available
                            ? 'border-[#C99B4E]/45 bg-[#C99B4E]/12 text-[#E3C48A]'
                            : 'border-[#D48A7E]/40 bg-[#3B1E1A]/35 text-[#F2B7AE]'
                        }`}
                      >
                        {item.available ? 'Available' : 'Unavailable'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleItem(item, 'featured')}
                        title={item.featured ? 'Remove from featured' : 'Feature on homepage'}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg text-xs border cursor-pointer whitespace-nowrap ${
                          item.featured
                            ? 'border-[#C99B4E]/50 text-[#E3C48A]'
                            : 'border-[#F5EFE6]/12 text-[#A89882] hover:text-[#F5EFE6]'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${item.featured ? 'fill-current' : ''}`} />
                        {item.featured ? 'Featured' : 'Feature'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleItem(item, 'published')}
                        title={item.published ? 'Hide from public menu' : 'Publish to public menu'}
                        className="p-2 min-w-[36px] min-h-[36px] rounded-lg border border-[#F5EFE6]/12 text-[#B9AA98] hover:text-[#F5EFE6] flex items-center justify-center cursor-pointer"
                      >
                        {item.published ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>

                      <button
                        type="button"
                        disabled={isUsingPreviewFallback}
                        onClick={() => {
                          setEditingItem(item);
                          setItemModalOpen(true);
                        }}
                        aria-label={`Edit ${item.name}`}
                        className="p-2 min-w-[36px] min-h-[36px] rounded-lg border border-[#F5EFE6]/12 text-[#C8BAA6] hover:border-[#C99B4E]/50 hover:text-[#E3C48A] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      {confirmDeleteItemId === item.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item)}
                            className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#9F3F34] text-white text-xs font-medium cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteItemId(null)}
                            className="px-2.5 py-1.5 min-h-[36px] rounded-lg border border-[#F5EFE6]/15 text-xs text-[#B9AA98] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isUsingPreviewFallback}
                          onClick={() => setConfirmDeleteItemId(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="p-2 min-w-[36px] min-h-[36px] rounded-lg border border-[#F5EFE6]/12 text-[#B9AA98] hover:border-[#D48A7E]/50 hover:text-[#F2B7AE] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {filteredItems.length === 0 && (
                  <div className="bg-[#16110D] border border-[#F5EFE6]/10 rounded-xl p-10 text-center text-sm text-[#A89882]">
                    No items match your current filter.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CATEGORIES TAB */}
          {activeTab === 'categories' && (
            <div className="space-y-8">
              <div>
                <p className="text-xs tracking-[0.18em] text-[#C99B4E] font-medium mb-1">Menu Structure</p>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5EFE6]">
                  Categories
                </h1>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <form
                  onSubmit={handleSaveCategory}
                  className="lg:col-span-4 bg-[#16110D] border border-[#F5EFE6]/10 rounded-2xl p-6 space-y-4"
                >
                  <h2 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                    {editingCategoryId ? 'Edit Category' : 'Add New Category'}
                  </h2>

                  <div>
                    <label className="block text-xs text-[#C8BAA6] mb-1.5">Category Name</label>
                    <input
                      type="text"
                      required
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                      maxLength={LIMITS.CATEGORY_NAME_MAX}
                      placeholder="e.g., Signature Coffee"
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] placeholder:text-[#6E6050] focus:outline-none focus:border-[#C99B4E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#C8BAA6] mb-1.5">Short Description</label>
                    <textarea
                      rows={2}
                      value={catDesc}
                      onChange={(e) => setCatDesc(e.target.value)}
                      maxLength={LIMITS.CATEGORY_DESC_MAX}
                      placeholder="Optional subtitle"
                      className="w-full px-3.5 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] placeholder:text-[#6E6050] focus:outline-none focus:border-[#C99B4E] resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#C8BAA6] mb-1.5">Display Order</label>
                      <input
                        type="number"
                        min={0}
                        max={LIMITS.CATEGORY_SORT_MAX}
                        value={catOrder}
                        onChange={(e) => setCatOrder(e.target.value)}
                        className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] tabular-nums focus:outline-none focus:border-[#C99B4E]"
                      />
                    </div>
                    <label className="flex items-end pb-2.5 gap-2.5 cursor-pointer text-sm text-[#E5DAC9]">
                      <input
                        type="checkbox"
                        checked={catActive}
                        onChange={(e) => setCatActive(e.target.checked)}
                        className="accent-[#C99B4E] w-4 h-4"
                      />
                      Active
                    </label>
                  </div>

                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="submit"
                      disabled={savingCategory}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#C99B4E] text-[#0F0B09] text-sm font-semibold hover:bg-[#D6AF66] disabled:opacity-50 cursor-pointer"
                    >
                      {savingCategory && <Loader2 className="w-4 h-4 animate-spin" />}
                      {editingCategoryId ? 'Update' : 'Add Category'}
                    </button>
                    {editingCategoryId && (
                      <button
                        type="button"
                        onClick={resetCategoryForm}
                        className="px-4 min-h-[44px] rounded-lg border border-[#F5EFE6]/15 text-sm text-[#B9AA98] cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                <div className="lg:col-span-8 bg-[#16110D] border border-[#F5EFE6]/10 rounded-2xl divide-y divide-[#F5EFE6]/8">
                  {sortedCategories.map((cat) => {
                    const count = items.filter((i) => i.categoryId === cat.id).length;
                    return (
                      <div key={cat.id} className="p-4 sm:px-6 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2.5">
                            <span className="text-xs font-mono text-[#A89882] tabular-nums w-6">
                              {String(cat.sortOrder).padStart(2, '0')}
                            </span>
                            <h3 className="font-display text-xl font-semibold text-[#F5EFE6] truncate">
                              {cat.name}
                            </h3>
                            <span className="text-xs text-[#A89882] tabular-nums">
                              · {count} {count === 1 ? 'item' : 'items'}
                            </span>
                            {!cat.isActive && (
                              <span className="text-xs text-[#D48A7E]">· Hidden</span>
                            )}
                          </div>
                          {cat.description && (
                            <p className="text-xs text-[#B9AA98] mt-1 pl-8 truncate">{cat.description}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isUsingPreviewFallback}
                            onClick={() => handleEditCategory(cat)}
                            aria-label={`Edit ${cat.name}`}
                            className="p-2 min-w-[36px] min-h-[36px] rounded-lg border border-[#F5EFE6]/12 text-[#C8BAA6] hover:border-[#C99B4E]/50 hover:text-[#E3C48A] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {confirmDeleteCatId === cat.id ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteCategory(cat)}
                              className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#9F3F34] text-white text-xs font-medium cursor-pointer"
                            >
                              Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isUsingPreviewFallback}
                              onClick={() => setConfirmDeleteCatId(cat.id)}
                              aria-label={`Delete ${cat.name}`}
                              className="p-2 min-w-[36px] min-h-[36px] rounded-lg border border-[#F5EFE6]/12 text-[#B9AA98] hover:border-[#D48A7E]/50 hover:text-[#F2B7AE] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* BRANDING TAB */}
          {activeTab === 'branding' && (
            <div className="space-y-6 max-w-3xl">
              <div>
                <p className="text-xs tracking-[0.18em] text-[#C99B4E] font-medium mb-1">Identity &amp; Storefront</p>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5EFE6]">
                  Branding &amp; Logo
                </h1>
              </div>

              <form
                onSubmit={handleSaveBranding}
                className="bg-[#16110D] border border-[#F5EFE6]/10 rounded-2xl p-6 sm:p-8 space-y-5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#C8BAA6] mb-1.5">Café Name</label>
                    <input
                      type="text"
                      required
                      value={brandForm.cafeName}
                      onChange={(e) => setBrandForm({ ...brandForm, cafeName: e.target.value })}
                      maxLength={LIMITS.BRAND_NAME_MAX}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#C99B4E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#C8BAA6] mb-1.5">Currency Code</label>
                    <input
                      type="text"
                      required
                      value={brandForm.currency}
                      onChange={(e) => setBrandForm({ ...brandForm, currency: e.target.value.toUpperCase() })}
                      maxLength={LIMITS.BRAND_CURRENCY_MAX}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#C99B4E]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#C8BAA6] mb-1.5">Hero Welcome Heading</label>
                  <input
                    type="text"
                    required
                    value={brandForm.welcomeHeading}
                    onChange={(e) => setBrandForm({ ...brandForm, welcomeHeading: e.target.value })}
                    maxLength={LIMITS.BRAND_WELCOME_MAX}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#C99B4E]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#C8BAA6] mb-1.5">Subtitle</label>
                  <input
                    type="text"
                    required
                    value={brandForm.subtitle}
                    onChange={(e) => setBrandForm({ ...brandForm, subtitle: e.target.value })}
                    maxLength={LIMITS.BRAND_SUBTITLE_MAX}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#C99B4E]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#F5EFE6]/10">
                  <div>
                    <label className="block text-xs text-[#C8BAA6] mb-1.5">Logo Image URL</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={brandForm.logoUrl}
                        onChange={(e) => setBrandForm({ ...brandForm, logoUrl: e.target.value })}
                        placeholder="Optional custom logo URL"
                        className="flex-1 min-h-[42px] px-3 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-xs text-[#F5EFE6] focus:outline-none focus:border-[#C99B4E]"
                      />
                      <label className="px-3 min-h-[42px] rounded-lg border border-[#C99B4E]/45 text-[#E3C48A] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#C99B4E]/15 whitespace-nowrap">
                        {uploadingLogo ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
                        Upload
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => e.target.files?.[0] && handleBrandImageUpload(e.target.files[0], 'logoUrl')}
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-[#C8BAA6] mb-1.5">Hero Banner Image URL</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={brandForm.heroImageUrl}
                        onChange={(e) => setBrandForm({ ...brandForm, heroImageUrl: e.target.value })}
                        placeholder="Hero photograph URL"
                        className="flex-1 min-h-[42px] px-3 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-xs text-[#F5EFE6] focus:outline-none focus:border-[#C99B4E]"
                      />
                      <label className="px-3 min-h-[42px] rounded-lg border border-[#C99B4E]/45 text-[#E3C48A] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#C99B4E]/15 whitespace-nowrap">
                        {uploadingHero ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
                        Upload
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => e.target.files?.[0] && handleBrandImageUpload(e.target.files[0], 'heroImageUrl')}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#F5EFE6]/10">
                  <div>
                    <label className="block text-xs text-[#C8BAA6] mb-1.5">Location / Address</label>
                    <input
                      type="text"
                      value={brandForm.address}
                      onChange={(e) => setBrandForm({ ...brandForm, address: e.target.value })}
                      maxLength={LIMITS.BRAND_ADDRESS_MAX}
                      placeholder="Mojo Mall Cafe, Mojo City, Ethiopia"
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#C99B4E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#C8BAA6] mb-1.5">Opening Hours</label>
                    <input
                      type="text"
                      value={brandForm.openingHours}
                      onChange={(e) => setBrandForm({ ...brandForm, openingHours: e.target.value })}
                      maxLength={LIMITS.BRAND_HOURS_MAX}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#C99B4E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#C8BAA6] mb-1.5">Phone Number</label>
                    <input
                      type="text"
                      value={brandForm.phone}
                      onChange={(e) => setBrandForm({ ...brandForm, phone: e.target.value })}
                      maxLength={LIMITS.BRAND_PHONE_MAX}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] tabular-nums focus:outline-none focus:border-[#C99B4E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#C8BAA6] mb-1.5">Instagram Handle</label>
                    <input
                      type="text"
                      value={brandForm.instagramHandle}
                      onChange={(e) => setBrandForm({ ...brandForm, instagramHandle: e.target.value })}
                      maxLength={LIMITS.BRAND_IG_MAX}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#C99B4E]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#C8BAA6] mb-1.5">Public Menu Base URL</label>
                  <input
                    type="text"
                    value={brandForm.menuBaseUrl}
                    onChange={(e) => setBrandForm({ ...brandForm, menuBaseUrl: e.target.value })}
                    maxLength={LIMITS.BRAND_MENU_URL_MAX}
                    placeholder="https://mojomallcafe.com"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] font-mono focus:outline-none focus:border-[#C99B4E]"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingBrand}
                    className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-lg bg-[#C99B4E] text-[#0F0B09] text-sm font-semibold hover:bg-[#D6AF66] disabled:opacity-50 cursor-pointer"
                  >
                    {savingBrand ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    Save Branding
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* LIVE PREVIEW TAB */}
          {activeTab === 'preview' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs tracking-[0.18em] text-[#C99B4E] font-medium mb-1">Customer View</p>
                  <h1 className="font-display text-3xl font-semibold text-[#F5EFE6]">Live Menu Preview</h1>
                </div>
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#16110D] border border-[#F5EFE6]/10 self-start">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                      previewDevice === 'mobile' ? 'bg-[#C99B4E] text-[#0F0B09]' : 'text-[#B9AA98]'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    Mobile
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                      previewDevice === 'desktop' ? 'bg-[#C99B4E] text-[#0F0B09]' : 'text-[#B9AA98]'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    Desktop
                  </button>
                </div>
              </div>

              <div className="flex justify-center">
                <div
                  className={`border border-[#F5EFE6]/15 rounded-2xl overflow-hidden bg-[#0F0B09] shadow-2xl transition-all duration-300 ${
                    previewDevice === 'mobile' ? 'w-full max-w-[400px] h-[720px] overflow-y-auto' : 'w-full h-[760px] overflow-y-auto'
                  }`}
                >
                  <CustomerMenu
                    branding={branding}
                    categories={categories}
                    items={items}
                    loading={false}
                    isPreviewData={isUsingPreviewFallback}
                    onOpenAdmin={() => setActiveTab('overview')}
                    embeddedPreview
                  />
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      <ItemModal
        open={itemModalOpen}
        editingItem={editingItem}
        categories={sortedCategories}
        currency={branding.currency}
        onClose={() => {
          setItemModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItem}
      />
    </div>
  );
};
