# Mojo Mall Café — Firestore Security Specification

## 1. Data Invariants

1. **Public Read Scope**: Unauthenticated café customers can read ONLY `categories` where `isActive == true`, `menuItems` where `published == true`, and the non-PII `settings/branding` document.
2. **Admin-Only Writes**: Every `create`, `update`, and `delete` on `categories`, `menuItems`, `settings`, `admins`, and `activityLogs` requires a signed-in Google account with `email_verified == true` that matches either the bootstrapped owner email or an existing document in `/admins/{uid}`.
3. **Referential Integrity**: A `menuItems` document cannot be created unless its `categoryId` references an existing (or atomically created) document in `/categories/{categoryId}`.
4. **Immutable Audit & Ownership Fields**: `createdAt` is locked after creation on all entities; `activityLogs` are append-only (no update or delete).
5. **Server Timestamps**: `createdAt` and `updatedAt` must equal `request.time`.
6. **Strict Schema & Size Guards**: Every document enforces required keys, allowed keys (`hasOnly`), string length bounds matching `firebase-blueprint.json`, numeric price bounds (`0 < price <= 1000000`), and regex-hardened document IDs.
7. **PII Isolation**: `/admins/{uid}` stores admin email addresses and is strictly denied to non-admin reads and list queries.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)

1. **Anonymous item creation** — Unauthenticated POST to `/menuItems/hack-item`.
2. **Unverified email admin spoof** — Signed-in user with `email: "yabsirmekbib894@gmail.com"` and `email_verified: false` writing to `/menuItems/spoof`.
3. **Non-admin customer price tamper** — Signed-in non-admin updating `price` of `/menuItems/special-mojo-burger`.
4. **Unpublished draft leak** — Unauthenticated `get` or `list` query targeting `/menuItems` with `published == false`.
5. **Shadow field injection** — Admin creating a menu item with an extra ghost key `{ isVerified: true }`.
6. **Negative price poisoning** — Admin setting `price: -50` or `price: "free"` on a menu item.
7. **Orphaned category reference** — Admin creating a menu item pointing to `categoryId: "nonexistent-category-id"`.
8. **ID poisoning attack** — Writing to `/menuItems/` with a 200-char or special-character document ID.
9. **Spoofed timestamp** — Admin setting `createdAt` to a past client timestamp instead of `request.time`.
10. **Forged `updatedBy` UID** — Admin writing `updatedBy: "another-user-uid"` instead of `request.auth.uid`.
11. **Self-assigned admin escalation** — Signed-in customer creating `/admins/{theirUid}` with `role: "owner"`.
12. **Audit log tampering** — Admin attempting to `update` or `delete` an entry in `/activityLogs/{logId}`.
