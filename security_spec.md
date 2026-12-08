# Firestore Security Specification

## 1. Data Invariants
1. `contactMessages/{messageId}`: Can be created by visitors with strictly validated keys, `status == 'new'`, and `createdAt == request.time`. Only verified admins can read, update, or delete messages (PII protection).
2. `certificates/{certId}`, `newsItems/{newsId}`, `mediaResources/{mediaId}`: Publicly readable on `data.html` (no PII fields), writable strictly by verified admins (`isAdmin()`) with `ownerId == request.auth.uid`, valid ID format, strict string length limits, and `createdAt == request.time`.
3. `userAccounts/{accountId}`: Read/write restricted strictly to the owning authenticated user (`accountId == request.auth.uid`) or verified admin (`isAdmin()`). Users cannot assign `role: 'admin'`; `role` must equal `'member'`.
4. `admins/{adminId}`: Read restricted to self or verified bootstrap admin; client writes forbidden.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Shadow field `isAdmin: true` on `contactMessages` create -> `PERMISSION_DENIED` (blocked by `hasOnly`).
2. Oversized `message` (>2000 chars) on `contactMessages` -> `PERMISSION_DENIED`.
3. Invalid `status: 'resolved'` on `contactMessages` create -> `PERMISSION_DENIED`.
4. Unauthenticated `list` or `get` on `contactMessages` -> `PERMISSION_DENIED`.
5. Non-admin authenticated `get` on another user's `userAccounts/{otherId}` -> `PERMISSION_DENIED`.
6. Self-assigned `role: 'admin'` on `userAccounts` create -> `PERMISSION_DENIED`.
7. Unverified email spoofing bootstrap admin email (`email_verified: false`) -> `PERMISSION_DENIED`.
8. Non-admin `create` on `certificates` -> `PERMISSION_DENIED`.
9. Oversized document ID (`>128` chars or special chars) on `certificates` -> `PERMISSION_DENIED`.
10. Client-forged `createdAt` timestamp != `request.time` -> `PERMISSION_DENIED`.
11. Oversized `fileSizeBytes` (>20MB / 20971520) on `mediaResources` -> `PERMISSION_DENIED`.
12. Ghost field injection on `certificates` update -> `PERMISSION_DENIED`.
