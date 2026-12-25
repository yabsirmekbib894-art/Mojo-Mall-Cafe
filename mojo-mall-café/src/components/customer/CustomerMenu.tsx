import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  Home,
  Instagram,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  UtensilsCrossed,
  Wifi,
  X,
} from 'lucide-react';
import type { BrandingSettings, Category, MenuItem } from '../../types/menu';
import { CAFE_ASSETS } from '../../data/sampleMenu';
import { formatPrice } from '../../services/menuService';
import { BrandMark } from '../common/BrandMark';
import { MenuArtwork } from '../common/MenuArtwork';

interface CustomerMenuProps {
  branding: BrandingSettings;
  categories: Category[];
  items: MenuItem[];
  loading: boolean;
  isPreviewData: boolean;
  onOpenAdmin: () => void;
  embeddedPreview?: boolean;
}

export const CustomerMenu: React.FC<CustomerMenuProps> = ({
  branding,
  categories,
  items,
  loading,
  isPreviewData,
  onOpenAdmin,
  embeddedPreview = false,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [mobileTab, setMobileTab] = useState<'home' | 'menu' | 'search'>('home');
  const [heroError, setHeroError] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const menuSectionRef = useRef<HTMLElement>(null);

  const categorySlugById = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach((cat) => {
      map[cat.id] = cat.slug;
    });
    return map;
  }, [categories]);

  const activeCategories = useMemo(
    () =>
      categories
        .filter((cat) => cat.isActive)
        .slice()
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const featuredItems = useMemo(
    () => items.filter((item) => item.published && item.featured).slice(0, 6),
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (!item.published) return false;
      if (availableOnly && !item.available) return false;
      if (activeCategory !== 'all' && item.categoryId !== activeCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.categoryName.toLowerCase().includes(q) ||
        (item.badge && item.badge.toLowerCase().includes(q))
      );
    });
  }, [items, activeCategory, searchQuery, availableOnly]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleJumpToSearch = () => {
    setMobileTab('search');
    menuSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => searchInputRef.current?.focus(), 360);
  };

  const clearFilters = () => {
    setActiveCategory('all');
    setSearchQuery('');
    setAvailableOnly(false);
  };

  const heroSrc = !heroError && branding.heroImageUrl ? branding.heroImageUrl : CAFE_ASSETS.hero;

  return (
    <div className="min-h-screen bg-[#0F0B09] text-[#F5EFE6] flex flex-col overflow-x-hidden pb-16 md:pb-0">
      {/* Top Bar Contract: [Brand title] — [4 nav links] — [1 primary action] */}
      <header
        className={`${
          embeddedPreview ? 'sticky top-0' : 'sticky top-0'
        } z-30 h-14 md:h-[68px] bg-[#0F0B09]/92 backdrop-blur-md border-b border-[#F5EFE6]/10`}
      >
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => {
              setMobileTab('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C99B4E] rounded-md cursor-pointer"
          >
            <BrandMark name={branding.cafeName} logoUrl={branding.logoUrl} size="md" />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#C8BAA6]">
            <button
              type="button"
              onClick={() => scrollToSection('menu-section')}
              className="hover:text-[#F5EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Menu
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('featured-section')}
              className="hover:text-[#F5EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Featured
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('story-section')}
              className="hover:text-[#F5EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Our Story
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('visit-section')}
              className="hover:text-[#F5EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Visit
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {!embeddedPreview && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="px-4 py-2 min-h-[40px] rounded-lg border border-[#C99B4E]/45 text-[#E3C48A] text-xs font-semibold tracking-wide hover:bg-[#C99B4E] hover:text-[#0F0B09] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Admin
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section id="home-section" className="relative min-h-[78vh] sm:min-h-[82vh] flex items-end lg:items-center overflow-hidden">
          <div className="absolute inset-0">
            <img
              src={heroSrc}
              alt={`${branding.cafeName} interior`}
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F0B09] via-[#0F0B09]/60 to-[#0F0B09]/35" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0F0B09]/85 via-[#0F0B09]/40 to-transparent" />
          </div>

          <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-14 sm:py-20 lg:py-24">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-2xl"
            >
              <p className="text-xs sm:text-sm tracking-[0.2em] text-[#E3C48A] font-medium mb-4">
                Mojo Mall Cafe, Mojo City, Ethiopia · Specialty Coffee &amp; Bistro
              </p>
              <h1
                className="font-display font-semibold text-[#FAF6F0] leading-[1.06] tracking-tight"
                style={{ fontSize: 'clamp(2.5rem, 5.4vw, 4.5rem)', textWrap: 'balance' }}
              >
                {branding.welcomeHeading}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#E5DAC9]/90 leading-relaxed max-w-xl">
                {branding.subtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => scrollToSection('menu-section')}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 min-h-[48px] rounded-lg bg-[#C99B4E] text-[#0F0B09] text-sm font-semibold hover:bg-[#D6AF66] active:scale-[0.98] transition-all shadow-lg shadow-black/30 cursor-pointer whitespace-nowrap"
                >
                  View Menu
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Featured Section */}
        {featuredItems.length > 0 && (
          <section id="featured-section" className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 pt-16 sm:pt-20 pb-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#F5EFE6]/10 pb-5 mb-8">
              <div>
                <p className="text-xs tracking-[0.18em] text-[#C99B4E] font-medium mb-1.5">
                  House Signatures
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5EFE6] tracking-tight">
                  Featured Favorites
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearFilters();
                  scrollToSection('menu-section');
                }}
                className="inline-flex items-center gap-1.5 text-sm text-[#E3C48A] hover:text-[#F5EFE6] transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
              >
                Explore full menu
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredItems.slice(0, 6).map((item, idx) => (
                <motion.button
                  key={item.id}
                  type="button"
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.2) }}
                  onClick={() => setSelectedItem(item)}
                  className="group text-left flex flex-col h-full bg-[#16110D] rounded-2xl overflow-hidden border border-[#F5EFE6]/10 hover:border-[#C99B4E]/45 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C99B4E]"
                >
                  <MenuArtwork
                    src={item.imageUrl}
                    alt={item.name}
                    categorySlug={categorySlugById[item.categoryId] || item.categoryId}
                    categoryName={item.categoryName}
                    aspectClass="aspect-[4/3]"
                  />
                  <div className="flex flex-col flex-1 p-5">
                    <div className="flex items-center gap-2 text-xs text-[#A89882] mb-2">
                      <span>{item.categoryName}</span>
                      {item.badge && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#E3C48A] font-medium">{item.badge}</span>
                        </>
                      )}
                      {!item.available && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#D48A7E]">Unavailable</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[#F5EFE6] leading-snug group-hover:text-[#E3C48A] transition-colors">
                      {item.name}
                    </h3>
                    <p className="mt-2 text-sm text-[#B9AA98] leading-relaxed line-clamp-2 flex-1">
                      {item.description}
                    </p>
                    <div className="mt-4 pt-4 border-t border-[#F5EFE6]/8 flex items-center justify-between">
                      <span className="text-base font-semibold text-[#E3C48A] tabular-nums">
                        {formatPrice(item.price, branding.currency)}
                      </span>
                      <span className="text-xs text-[#C8BAA6] group-hover:text-[#F5EFE6] transition-colors">
                        View details
                      </span>
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </section>
        )}

        {/* Full Filterable Menu Section */}
        <section
          id="menu-section"
          ref={menuSectionRef}
          className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-16 sm:py-20"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div>
              <p className="text-xs tracking-[0.18em] text-[#C99B4E] font-medium mb-1.5">
                All-Day Offerings
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#F5EFE6] tracking-tight">
                Our Menu
              </h2>
            </div>

            {/* Search & Availability Controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
              <div className="relative flex-1 sm:w-72 md:w-80">
                <Search className="w-4 h-4 text-[#A89882] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search dishes, coffee, burgers..."
                  aria-label="Search menu items"
                  className="w-full min-h-[44px] pl-10 pr-10 py-2.5 rounded-lg bg-[#16110D] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] placeholder:text-[#877865] focus:outline-none focus:border-[#C99B4E] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-md text-[#B9AA98] hover:text-[#F5EFE6] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setAvailableOnly((prev) => !prev)}
                className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  availableOnly
                    ? 'bg-[#C99B4E]/15 border-[#C99B4E]/60 text-[#E3C48A]'
                    : 'bg-[#16110D] border-[#F5EFE6]/15 text-[#C8BAA6] hover:border-[#F5EFE6]/30'
                }`}
              >
                {availableOnly ? 'Showing Available' : 'Available Only'}
              </button>
            </div>
          </div>

          {/* Horizontal Animated Category Tabs */}
          <div className="border-b border-[#F5EFE6]/10 mb-8 -mx-5 px-5 sm:mx-0 sm:px-0 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1 min-w-max pb-px" role="tablist" aria-label="Menu categories">
              <button
                type="button"
                role="tab"
                aria-selected={activeCategory === 'all'}
                onClick={() => setActiveCategory('all')}
                className={`relative px-4 py-3 min-h-[44px] text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeCategory === 'all' ? 'text-[#E3C48A]' : 'text-[#A89882] hover:text-[#F5EFE6]'
                }`}
              >
                All Items
                {activeCategory === 'all' && (
                  <motion.span
                    layoutId="activeCategoryIndicator"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute left-2 right-2 bottom-0 h-[2px] bg-[#C99B4E]"
                  />
                )}
              </button>

              {activeCategories.map((cat) => {
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`relative px-4 py-3 min-h-[44px] text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive ? 'text-[#E3C48A]' : 'text-[#A89882] hover:text-[#F5EFE6]'
                    }`}
                  >
                    {cat.name}
                    {isActive && (
                      <motion.span
                        layoutId="activeCategoryIndicator"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute left-2 right-2 bottom-0 h-[2px] bg-[#C99B4E]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Results Summary Line */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 text-xs text-[#A89882]">
            <p className="tabular-nums">
              {filteredItems.length} {filteredItems.length === 1 ? 'dish' : 'dishes'}
              {activeCategory !== 'all' &&
                ` in ${activeCategories.find((c) => c.id === activeCategory)?.name || 'category'}`}
              {searchQuery.trim() && ` matching “${searchQuery.trim()}”`}
            </p>
            {(activeCategory !== 'all' || searchQuery || availableOnly) && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-[#E3C48A] hover:text-[#F5EFE6] underline underline-offset-4 cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>

          {/* Loading Skeleton */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-[#16110D] rounded-2xl overflow-hidden border border-[#F5EFE6]/8 animate-pulse"
                >
                  <div className="aspect-[4/3] bg-[#261C15]" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-20 bg-[#261C15] rounded" />
                    <div className="h-6 w-3/4 bg-[#261C15] rounded" />
                    <div className="h-4 w-full bg-[#261C15] rounded" />
                    <div className="h-4 w-2/3 bg-[#261C15] rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-[#16110D] border border-[#F5EFE6]/10 rounded-2xl px-6 py-16 text-center">
              <UtensilsCrossed className="w-8 h-8 text-[#C99B4E]/60 mx-auto mb-3" />
              <h3 className="font-display text-2xl text-[#F5EFE6]">No dishes found</h3>
              <p className="mt-2 text-sm text-[#B9AA98] max-w-sm mx-auto">
                Try searching a different keyword or switching back to all menu categories.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-6 px-5 py-2.5 min-h-[44px] rounded-lg bg-[#C99B4E] text-[#0F0B09] text-sm font-semibold hover:bg-[#D6AF66] transition-colors cursor-pointer"
              >
                Show All Items
              </button>
            </div>
          ) : (
            <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <AnimatePresence mode="popLayout">
                {filteredItems.map((item) => (
                  <motion.button
                    key={item.id}
                    layout
                    type="button"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.2 }}
                    onClick={() => setSelectedItem(item)}
                    className={`group text-left flex flex-col h-full bg-[#16110D] rounded-2xl overflow-hidden border transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C99B4E] ${
                      item.available
                        ? 'border-[#F5EFE6]/10 hover:border-[#C99B4E]/45 hover:-translate-y-0.5'
                        : 'border-[#F5EFE6]/6 opacity-75'
                    }`}
                  >
                    <MenuArtwork
                      src={item.imageUrl}
                      alt={item.name}
                      categorySlug={categorySlugById[item.categoryId] || item.categoryId}
                      categoryName={item.categoryName}
                      aspectClass="aspect-[4/3]"
                      className={!item.available ? 'grayscale-[40%]' : ''}
                    />
                    <div className="flex flex-col flex-1 p-5">
                      <div className="flex items-center gap-2 text-xs text-[#A89882] mb-2 flex-wrap">
                        <span>{item.categoryName}</span>
                        {item.prepTime && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{item.prepTime}</span>
                          </>
                        )}
                        {item.badge && item.available && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#E3C48A] font-medium">{item.badge}</span>
                          </>
                        )}
                        {!item.available && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#D48A7E] font-medium">Unavailable</span>
                          </>
                        )}
                      </div>

                      <h3 className="font-display text-2xl font-semibold text-[#F5EFE6] leading-snug group-hover:text-[#E3C48A] transition-colors">
                        {item.name}
                      </h3>
                      <p className="mt-2 text-sm text-[#B9AA98] leading-relaxed line-clamp-2 flex-1">
                        {item.description}
                      </p>

                      <div className="mt-4 pt-4 border-t border-[#F5EFE6]/8 flex items-center justify-between">
                        <span className="text-base font-semibold text-[#E3C48A] tabular-nums">
                          {formatPrice(item.price, branding.currency)}
                        </span>
                        <span className="text-xs text-[#A89882]">
                          {item.available ? 'Available' : 'Sold out'}
                        </span>
                      </div>
                    </div>
                  </motion.button>
                ))}
              </AnimatePresence>
            </motion.div>
          )}

          {isPreviewData && !embeddedPreview && (
            <div className="mt-10 rounded-xl border border-[#C99B4E]/25 bg-[#16110D] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-[#C8BAA6]">
                Showing starter sample menu preview. Sign in to the Admin Dashboard to publish these items to Cloud Firestore and start editing live.
              </p>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="text-sm font-semibold text-[#E3C48A] hover:text-[#F5EFE6] whitespace-nowrap self-start sm:self-auto cursor-pointer"
              >
                Open Admin
              </button>
            </div>
          )}
        </section>

        {/* Story Section */}
        <section id="story-section" className="border-t border-[#F5EFE6]/10 bg-[#140F0C]">
          <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5">
              <p className="text-xs tracking-[0.18em] text-[#C99B4E] font-medium mb-2">
                Our Craft
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5EFE6] leading-tight">
                Roasted in small batches, served with warmth.
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#B9AA98] leading-relaxed">
                From single-origin Ethiopian macchiatos pulled every morning to wood-fired sourdough pizzas, flame-grilled Mojo burgers, and layered tropical spris smoothies, every plate is prepared fresh to order at Mojo Mall Cafe, Mojo City, Ethiopia.
              </p>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6 border-t lg:border-t-0 lg:border-l border-[#F5EFE6]/10 pt-8 lg:pt-0 lg:pl-10">
              <div>
                <p className="font-display text-3xl text-[#E3C48A] tabular-nums">100%</p>
                <p className="mt-1.5 text-sm font-medium text-[#F5EFE6]">Ethiopian Arabica</p>
                <p className="mt-1 text-xs text-[#A89882] leading-relaxed">
                  Highland beans selected for balanced chocolate and jasmine notes.
                </p>
              </div>
              <div>
                <p className="font-display text-3xl text-[#E3C48A] tabular-nums">{activeCategories.length}</p>
                <p className="mt-1.5 text-sm font-medium text-[#F5EFE6]">Menu Categories</p>
                <p className="mt-1 text-xs text-[#A89882] leading-relaxed">
                  Breakfast plates through evening tenderloin, desserts, and fresh blends.
                </p>
              </div>
              <div>
                <p className="font-display text-3xl text-[#E3C48A] tabular-nums">Daily</p>
                <p className="mt-1.5 text-sm font-medium text-[#F5EFE6]">Baked &amp; Pressed</p>
                <p className="mt-1 text-xs text-[#A89882] leading-relaxed">
                  House pastries, dough, and cold-pressed mango juices made fresh every day.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Visit / Contact Section */}
        <section id="visit-section" className="border-t border-[#F5EFE6]/10">
          <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-14 sm:py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#C99B4E] mt-1 shrink-0" />
              <div>
                <p className="text-xs tracking-[0.14em] text-[#A89882] mb-1">Location</p>
                <p className="text-sm text-[#F5EFE6] leading-relaxed">
                  {branding.address || 'Mojo Mall Cafe, Mojo City, Ethiopia'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-[#C99B4E] mt-1 shrink-0" />
              <div>
                <p className="text-xs tracking-[0.14em] text-[#A89882] mb-1">Hours</p>
                <p className="text-sm text-[#F5EFE6] leading-relaxed">
                  {branding.openingHours || 'Daily · 7:00 AM – 10:30 PM'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-[#C99B4E] mt-1 shrink-0" />
              <div>
                <p className="text-xs tracking-[0.14em] text-[#A89882] mb-1">Contact</p>
                <p className="text-sm text-[#F5EFE6] tabular-nums">
                  {branding.phone || '+251 11 667 4210'}
                </p>
                {branding.instagramHandle && (
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#B9AA98]">
                    <Instagram className="w-3.5 h-3.5" />
                    {branding.instagramHandle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Wifi className="w-4 h-4 text-[#C99B4E] mt-1 shrink-0" />
              <div>
                <p className="text-xs tracking-[0.14em] text-[#A89882] mb-1">Guest Comfort</p>
                <p className="text-sm text-[#F5EFE6] leading-relaxed">
                  {branding.wifiNote || 'Complimentary Wi-Fi available'}
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#F5EFE6]/10 bg-[#0C0907]">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#877865]">
          <p>
            © {new Date().getFullYear()} {branding.cafeName} · {branding.address || 'Mojo Mall Cafe, Mojo City, Ethiopia'} · Prices listed in {branding.currency}.
          </p>
          <div className="flex items-center gap-5">
            {!embeddedPreview && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="hover:text-[#E3C48A] transition-colors cursor-pointer"
              >
                Admin Login
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (56px — stays within 15% mobile sticky cap with 56px header) */}
      {!embeddedPreview && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-[#0F0B09]/95 backdrop-blur-md border-t border-[#F5EFE6]/10 pb-safe"
        >
          <div className="grid grid-cols-4 h-full">
            <button
              type="button"
              onClick={() => {
                setMobileTab('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                mobileTab === 'home' ? 'text-[#E3C48A]' : 'text-[#A89882]'
              }`}
            >
              <Home className="w-[18px] h-[18px]" />
              <span>Home</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileTab('menu');
                scrollToSection('menu-section');
              }}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                mobileTab === 'menu' ? 'text-[#E3C48A]' : 'text-[#A89882]'
              }`}
            >
              <UtensilsCrossed className="w-[18px] h-[18px]" />
              <span>Menu</span>
            </button>
            <button
              type="button"
              onClick={handleJumpToSearch}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                mobileTab === 'search' ? 'text-[#E3C48A]' : 'text-[#A89882]'
              }`}
            >
              <Search className="w-[18px] h-[18px]" />
              <span>Search</span>
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[#A89882] active:text-[#E3C48A] cursor-pointer"
            >
              <ShieldCheck className="w-[18px] h-[18px]" />
              <span>Admin</span>
            </button>
          </div>
        </nav>
      )}

      {/* Dish Detail Modal / Mobile Bottom Sheet */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-5"
            onClick={() => setSelectedItem(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 36 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 36 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full sm:max-w-xl bg-[#16110D] border border-[#F5EFE6]/15 rounded-t-3xl sm:rounded-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="sm:hidden pt-3 pb-1 flex justify-center bg-[#16110D]">
                <div className="w-10 h-1 rounded-full bg-[#F5EFE6]/20" />
              </div>

              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close dish details"
                className="absolute top-3.5 right-3.5 z-10 w-10 h-10 rounded-full bg-[#0F0B09]/75 backdrop-blur-sm border border-[#F5EFE6]/15 text-[#F5EFE6] flex items-center justify-center hover:border-[#C99B4E]/60 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="overflow-y-auto">
                <MenuArtwork
                  src={selectedItem.imageUrl}
                  alt={selectedItem.name}
                  categorySlug={categorySlugById[selectedItem.categoryId] || selectedItem.categoryId}
                  categoryName={selectedItem.categoryName}
                  aspectClass="aspect-[16/10]"
                />
                <div className="p-6 sm:p-7">
                  <div className="flex items-center gap-2 text-xs text-[#A89882] mb-2 flex-wrap">
                    <span>{selectedItem.categoryName}</span>
                    {selectedItem.prepTime && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{selectedItem.prepTime}</span>
                      </>
                    )}
                    {selectedItem.badge && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#E3C48A] font-medium">{selectedItem.badge}</span>
                      </>
                    )}
                  </div>

                  <h3 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5EFE6] leading-tight">
                    {selectedItem.name}
                  </h3>

                  <p className="mt-4 text-sm sm:text-base text-[#C8BAA6] leading-relaxed">
                    {selectedItem.description}
                  </p>

                  <div className="mt-6 pt-5 border-t border-[#F5EFE6]/10 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#A89882]">Price</p>
                      <p className="text-2xl font-semibold text-[#E3C48A] tabular-nums mt-0.5">
                        {formatPrice(selectedItem.price, branding.currency)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-[#A89882]">Availability</p>
                      <p
                        className={`text-sm font-medium mt-0.5 ${
                          selectedItem.available ? 'text-[#C8BAA6]' : 'text-[#D48A7E]'
                        }`}
                      >
                        {selectedItem.available ? 'Available today' : 'Currently unavailable'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="mt-6 w-full min-h-[46px] rounded-lg bg-[#C99B4E] text-[#0F0B09] text-sm font-semibold hover:bg-[#D6AF66] transition-colors cursor-pointer"
                  >
                    Back to Menu
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
