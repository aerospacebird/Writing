# Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every document lives under `/users/{userId}` and can only be read, listed, created, updated, or deleted when `request.auth != null && request.auth.uid == userId && request.auth.token.email_verified == true`.
2. **No PII Exposure**: `UserProfile` contains no `email`, `phone`, or physical address fields.
3. **Immutable Identity & Timestamps**: `uid` / `ownerId` and `createdAt` can never be mutated on update; `createdAt` and `updatedAt` must equal `request.time`.
4. **Strict Key Allowlists & Size Bounds**: Every `create` verifies `keys().hasAll(...)` and `keys().hasOnly(...)`; every `update` uses action-based `affectedKeys().hasOnly(...)` wrapped by `isValid[Entity](incoming())`.
5. **Bounded Arrays & Safe IDs**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and arrays (`strengths`, `weaknesses`) are bounded (`<= 6` items) with element type checks on index 0 when non-empty.
6. **Terminal State Lock**: A `TrainingDrill` whose `status == 'completed'` cannot be mutated back to `pending`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Identity Spoofing on Essay Create**: `{ ownerId: "victim-uid", ... }` by attacker UID -> `PERMISSION_DENIED`.
2. **Cross-User Profile Read**: `GET /users/victim-uid` by another signed-in user -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: Valid `UserProfile` payload with `email_verified: false` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Profile Create**: `{ ...validProfile, isAdmin: true }` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection on Essay Update**: `{ ...validEssay, extraFlag: true }` -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: `EssayRecord` with `createdAt: Timestamp(2020-01-01)` -> `PERMISSION_DENIED`.
7. **ID Poisoning Attack**: Essay document ID length > 128 or containing `$`/spaces -> `PERMISSION_DENIED`.
8. **Score Range Poisoning**: `EssayRecord` with `overallScore: 150` or `-5` -> `PERMISSION_DENIED`.
9. **Array Overflow Attack**: `EssayRecord` with `strengths` array of length 10 -> `PERMISSION_DENIED`.
10. **Immutable Owner Mutation**: Update `EssayRecord` changing `ownerId` -> `PERMISSION_DENIED`.
11. **Terminal State Reversal**: Update `TrainingDrill` where existing `status == 'completed'` back to `'pending'` -> `PERMISSION_DENIED`.
12. **Denial-of-Wallet Essay Content**: `EssayRecord` with `content` string > 12000 characters -> `PERMISSION_DENIED`.

## 3. Master Source of Truth
- Root document: `/users/{userId}` (owner = `request.auth.uid == userId`).
- Subcollections (`essays`, `drills`, `coachMessages`) require valid `userId` matching `request.auth.uid` and `ownerId == request.auth.uid`, with parent `exists(...)` check on creation.
