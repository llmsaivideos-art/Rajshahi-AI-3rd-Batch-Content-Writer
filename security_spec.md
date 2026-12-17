# Security Specification — AI Content Studio

## 1. Data Invariants
1. **Identity Isolation**: A `UserProfile` at `/users/{userId}` can only be read or created by the matching authenticated user (`request.auth.uid == userId`) or an administrator. Non-admins cannot read other users' profiles or emails (PII protection).
2. **No Self-Assigned Admin Privileges**: A user creating their own profile MUST set `role: 'user'` and `status: 'active'` unless they are already a verified administrator. Non-admins can never modify `role` or `status`.
3. **Document Ownership**: A `GenerationDocument` at `/generations/{generationId}` must always carry `userId == request.auth.uid` on creation and can never have `userId` or `createdAt` mutated on update.
4. **Daily Usage Integrity**: A `DailyUsageMetric` at `/usageDaily/{usageId}` must have `userId == request.auth.uid` and strictly formatted `date` (`YYYY-MM-DD`).
5. **Admin-Only Tool Configuration**: Only verified admins (`/admins/{uid}` or bootstrapped verified admin email `llmsaivideos@gmail.com`) can create, update, or delete `/toolConfigs/{toolId}` or `/admins/{adminId}`.
6. **Temporal Integrity & Bounded Payloads**: Every `createdAt` and `updatedAt` must equal `request.time`, and every string field has an explicit `.size()` ceiling.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Promotion on Signup**: User creates `/users/userA` with `role: 'admin'` -> MUST FAIL (`PERMISSION_DENIED`).
2. **Privilege Escalation on Update**: User updates `/users/userA` changing `role` from `'user'` to `'admin'` -> MUST FAIL.
3. **PII Cross-Read**: User B calls `get(/users/userA)` -> MUST FAIL.
4. **Blanket User List Scrape**: Non-admin calls `list(/users)` -> MUST FAIL.
5. **Shadow Field Injection**: User creates `/generations/gen1` with extra `isOfficial: true` field -> MUST FAIL (`hasOnly` check).
6. **Generation Ownership Spoofing**: User A creates `/generations/gen1` with `userId: 'userB'` -> MUST FAIL.
7. **Immutable Field Tampering**: User A updates `/generations/gen1` attempting to modify `createdAt` or `userId` -> MUST FAIL.
8. **ID Poisoning**: User A writes `/generations/` with a 200-character invalid ID containing spaces -> MUST FAIL (`isValidId`).
9. **Timestamp Forgery**: User A creates `/generations/gen1` with a backdated `createdAt` timestamp instead of `request.time` -> MUST FAIL.
10. **Non-Admin Tool Config Mutation**: Standard user writes `/toolConfigs/blog-post-generator` with `enabled: false` -> MUST FAIL.
11. **Unverified Email Spoofing**: Unverified token (`email_verified: false`) claiming admin email attempts admin read -> MUST FAIL.
12. **Generation List Scraping**: User B runs `list(/generations)` without filtering to `userId == userB` -> MUST FAIL.
