# Mojo Mall Café — Digital Menu & Admin Dashboard

A mobile-first, luxury digital café menu built with React, TypeScript, Vite, Tailwind CSS, Framer Motion, and Firebase (Authentication, Cloud Firestore, and Firebase Storage).

## Features

- **Customer Digital Menu**: Luxury dark-espresso, warm-cream, and gold aesthetic with Ethiopian Birr (`ETB`) pricing, hero photography, featured dishes showcase, instant search, animated category tabs across 14 categories, dish detail sheet/modal, and mobile bottom navigation.
- **Secure Admin Dashboard (`/#admin`)**: Google Sign-In powered admin portal featuring overview KPIs, real-time menu item CRUD, Firebase Storage image uploads, availability/featured/published toggles, category management, café branding & logo settings, recent activity logs, and live mobile/desktop menu preview.
- **Real-Time Firestore Sync**: Public customers browse published dishes and active categories without logging in. Admin edits propagate immediately via Firestore `onSnapshot` listeners.

## Project Structure

- `src/lib/firebase.ts` — Firebase Auth, Firestore (explicit database ID), Storage initialization, connection check, and structured error handling
- `src/services/menuService.ts` — Typed Firestore CRUD, Storage upload helper, activity log writer, and one-click sample menu seeding
- `src/data/sampleMenu.ts` — Default café branding, 14 categories, and 18 sample menu items
- `src/components/customer/CustomerMenu.tsx` — Public mobile-first digital menu
- `src/components/admin/AdminDashboard.tsx` — Secure admin dashboard
- `src/components/admin/ItemModal.tsx` — Add/Edit menu item modal with image upload & validation
- `src/components/common/` — `BrandMark`, `MenuArtwork`, `ErrorBoundary`
- `firestore.rules` & `firebase-blueprint.json` — Hardened Firestore schema and security rules
- `storage.rules` — Firebase Storage rules for `/menu/*` and `/branding/*` uploads

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Build for production:
   ```bash
   npm run build
   ```

## Firebase Configuration & First-Time Setup

This workspace is provisioned with Firebase config in `firebase-applet-config.json` and deployed `firestore.rules`.

For the first live run:
1. Open the app and navigate to **Admin** (`/#admin`).
2. Sign in with the authorized Google admin account.
3. On the **Overview** tab, click **Seed Sample Menu** to publish the 14 categories, 18 starter dishes, and default café branding into Cloud Firestore.
4. To enable direct browser image uploads to Firebase Storage, deploy `storage.rules` from your Firebase CLI:
   ```bash
   firebase deploy --only storage
   ```
   (Until Storage rules are deployed, you can also paste any direct HTTPS image URL inside the item editor.)

## Environment Variables (External Hosting)

See `.env.example` for optional `VITE_FIREBASE_*` overrides if deploying outside AI Studio.

## Deployment

### Firebase Hosting
```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # select dist as public directory, single-page app: Yes
npm run build
firebase deploy --only hosting,firestore:rules,storage
```

### Vercel
1. Push the repository to GitHub.
2. Import it in Vercel with build command `npm run build` and output directory `dist`.
3. Add the `VITE_FIREBASE_*` environment variables from `.env.example` (or keep `firebase-applet-config.json` committed for non-secret client Firebase config).
4. Add your Vercel domain to **Firebase Console → Authentication → Settings → Authorized domains**.
