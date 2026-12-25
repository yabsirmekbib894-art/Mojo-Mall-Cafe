import { useCallback, useEffect, useState } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'framer-motion';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { DEFAULT_BRANDING, SAMPLE_CATEGORIES, SAMPLE_MENU_ITEMS } from './data/sampleMenu';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './lib/firebase';
import { checkIsAdminUser } from './services/menuService';
import type { AppView, BrandingSettings, Category, MenuItem } from './types/menu';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { CustomerMenu } from './components/customer/CustomerMenu';
import { AdminDashboard } from './components/admin/AdminDashboard';

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

function readInitialView(): AppView {
  if (typeof window === 'undefined') return 'menu';
  return window.location.hash.toLowerCase().includes('admin') ? 'admin' : 'menu';
}

export default function App() {
  const [view, setView] = useState<AppView>(readInitialView);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [liveBranding, setLiveBranding] = useState<BrandingSettings | null>(null);
  const [liveCategories, setLiveCategories] = useState<Category[]>([]);
  const [liveItems, setLiveItems] = useState<MenuItem[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [itemsLoaded, setItemsLoaded] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3600);
  }, []);

  // Sync URL hash with view switcher
  useEffect(() => {
    const onHashChange = () => setView(readInitialView());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = useCallback((nextView: AppView) => {
    setView(nextView);
    if (typeof window !== 'undefined') {
      window.location.hash = nextView === 'admin' ? '#admin' : '';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // Boot connection check & Auth state listener
  useEffect(() => {
    testConnection();
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const adminFlag = await checkIsAdminUser(
          currentUser.uid,
          currentUser.email,
          currentUser.emailVerified
        );
        setIsAdmin(adminFlag);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Public real-time branding listener
  useEffect(() => {
    const brandingRef = doc(db, 'settings', 'branding');
    const unsubscribe = onSnapshot(
      brandingRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data() as Partial<BrandingSettings>;
          const normalizedAddress =
            !data.address || data.address === 'Ground Floor Atrium, Mojo Mall, Addis Ababa'
              ? DEFAULT_BRANDING.address
              : data.address;
          setLiveBranding({ ...DEFAULT_BRANDING, ...data, address: normalizedAddress });
        } else {
          setLiveBranding(null);
        }
      },
      (error) => {
        console.warn('Branding read skipped:', error.message);
      }
    );
    return unsubscribe;
  }, []);

  // Real-time categories & menu items listeners (public published vs full admin view)
  useEffect(() => {
    if (!authReady) return;

    const categoriesQuery = isAdmin
      ? query(collection(db, 'categories'), limit(100))
      : query(collection(db, 'categories'), where('isActive', '==', true), limit(60));

    const itemsQuery = isAdmin
      ? query(collection(db, 'menuItems'), limit(200))
      : query(collection(db, 'menuItems'), where('published', '==', true), limit(150));

    const unsubCategories = onSnapshot(
      categoriesQuery,
      (snapshot) => {
        const rows = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Category, 'id'>),
        }));
        rows.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
        setLiveCategories(rows);
        setCategoriesLoaded(true);
      },
      (error) => {
        setCategoriesLoaded(true);
        handleFirestoreError(error, OperationType.LIST, 'categories');
      }
    );

    const unsubItems = onSnapshot(
      itemsQuery,
      (snapshot) => {
        const rows = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MenuItem, 'id'>),
        }));
        rows.sort((a, b) => {
          if (a.featured !== b.featured) return a.featured ? -1 : 1;
          return a.name.localeCompare(b.name);
        });
        setLiveItems(rows);
        setItemsLoaded(true);
      },
      (error) => {
        setItemsLoaded(true);
        handleFirestoreError(error, OperationType.LIST, 'menuItems');
      }
    );

    return () => {
      unsubCategories();
      unsubItems();
    };
  }, [authReady, isAdmin]);

  const handleSignIn = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const handleSignOut = async () => {
    await signOut(auth);
    notify('Signed out of admin session.', 'success');
  };

  const loading = !categoriesLoaded || !itemsLoaded;
  const isUsingPreviewFallback = !loading && liveCategories.length === 0 && liveItems.length === 0;

  const effectiveBranding = liveBranding || DEFAULT_BRANDING;
  const effectiveCategories = isUsingPreviewFallback ? SAMPLE_CATEGORIES : liveCategories;
  const effectiveItems = isUsingPreviewFallback ? SAMPLE_MENU_ITEMS : liveItems;

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        {view === 'admin' ? (
          <AdminDashboard
            user={user}
            authReady={authReady}
            isAdmin={isAdmin}
            branding={effectiveBranding}
            categories={effectiveCategories}
            items={effectiveItems}
            isUsingPreviewFallback={isUsingPreviewFallback}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onBackToMenu={() => navigateTo('menu')}
            onNotify={notify}
          />
        ) : (
          <CustomerMenu
            branding={effectiveBranding}
            categories={effectiveCategories}
            items={effectiveItems}
            loading={loading}
            isPreviewData={isUsingPreviewFallback}
            onOpenAdmin={() => navigateTo('admin')}
          />
        )}

        {/* Toast Feedback */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 18 }}
              transition={{ duration: 0.2 }}
              role="status"
              className={`fixed z-50 bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:w-96 rounded-xl px-4 py-3 border shadow-xl flex items-start gap-3 ${
                toast.tone === 'success'
                  ? 'bg-[#1B140E] border-[#C99B4E]/45 text-[#F5EFE6]'
                  : 'bg-[#2C1714] border-[#D48A7E]/45 text-[#F7D1CB]'
              }`}
            >
              {toast.tone === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-[#C99B4E] shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-[#D48A7E] shrink-0 mt-0.5" />
              )}
              <p className="text-sm flex-1 leading-snug">{toast.message}</p>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
                className="text-[#A89882] hover:text-[#F5EFE6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </MotionConfig>
    </ErrorBoundary>
  );
}
