# Security Specification — Educ-Mania Firestore Rules

## 1. Data Invariants
1. **PII Isolation**: `email` and private account settings exist only in `/userPrivate/{userId}`, readable and writable exclusively by the authenticated owner (`request.auth.uid == userId`).
2. **Public Leaderboard Integrity**: `/leaderboard/{userId}` contains no PII and can only be written by the verified owner matching `request.auth.uid == userId`.
3. **Strict Schema Enforcement**: Every write is validated by `isValidAvatar`, `isValidLeaderboard`, or `isValidUserPrivate` helpers using exact key allowlists (`hasAll` + `hasOnly`), string `.size()` limits, numeric bounds, and array size guards.
4. **Immutable Ownership & Timestamps**: `userId`/`ownerId` and `createdAt` cannot change after creation; `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.
5. **No Blanket List Leaks**: `/userPrivate` forbids `list` completely. `/leaderboard` only permits `list` for signed-in users over documents satisfying `resource.data.totalScore >= 0`.

## 2. The Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/write to `/userPrivate/{uid}`.
2. Reading another user's `/userPrivate/{otherUid}`.
3. Listing `/userPrivate` collection.
4. Creating `/leaderboard/{uid}` with `userId` != `request.auth.uid`.
5. Injecting shadow field `isAdmin: true` into `/leaderboard/{uid}`.
6. Updating `/leaderboard/{uid}` with a 500KB string in `name`.
7. Updating `/leaderboard/{uid}` with `totalScore: -999`.
8. Updating `/leaderboard/{uid}` with mutated `createdAt`.
9. Client-spoofed `updatedAt` timestamp not equal to `request.time`.
10. Injecting invalid document ID with spaces/slashes/1.5KB string.
11. Unverified email account attempting writes to `/leaderboard/{uid}` or `/userPrivate/{uid}`.
12. Passing unbounded array (>200 items) in `unlockedCosmetics`.
