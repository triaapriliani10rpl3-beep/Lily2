# LILY STORAGE — Security Specification (Phase 0)

## 1. Data Invariants
1. **User Profile & RBAC Integrity**: A user cannot self-assign `role: 'admin'` or elevate `allowedBuckets` during registration or profile updates. Only an existing verified Admin or the bootstrapped admin email (`triaapriliani10rpl3@gmail.com` with `email_verified == true`) can create or modify roles and bucket permissions.
2. **PII Isolation**: User email addresses and profile metadata in `/users/{userId}` can only be read (`get`) by the profile owner or an Admin; `list` on `/users` is strictly restricted to Admins.
3. **Bucket Existence & Access Gate**: Every folder (`/folders/{folderId}`) and file (`/files/{fileId}`) must reference an existing bucket in `/buckets/{bucketId}`, and the caller must either be an Admin or hold that `bucketId` in their `users/{uid}.allowedBuckets` list.
4. **Ownership & Immutability**: `uid`, `createdAt`, `createdBy`, `uploaderId`, `bucketId`, and `userId` are immutable after document creation. Timestamps (`createdAt`, `updatedAt`) must match `request.time`.
5. **Verified Identity Enforcement**: All write operations require `request.auth != null` and `request.auth.token.email_verified == true`.
6. **No Shadow Fields or Oversized Strings**: Every collection enforces strict `keys().hasAll(...)` and `keys().hasOnly(...)` schema validation plus bounded string lengths and regex ID validation (`^[a-zA-Z0-9_\-]+$`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Privilege Escalation on Registration**: Creating `/users/{uid}` with `role: 'admin'` by a non-bootstrapped user -> `PERMISSION_DENIED`.
2. **Self-Role Update Attack**: Updating own `/users/{uid}` with `affectedKeys: ['role']` -> `PERMISSION_DENIED`.
3. **Ghost Field Shadow Write**: Creating a file doc with an extra unexpected key `isVerifiedAdmin: true` -> `PERMISSION_DENIED`.
4. **Spoofed Unverified Email Admin**: Token has `email: 'triaapriliani10rpl3@gmail.com'` with `email_verified: false` -> `PERMISSION_DENIED`.
5. **PII Blanket Read**: Non-admin user calls `get` or `list` on `/users/{otherUid}` -> `PERMISSION_DENIED`.
6. **Unauthorized Bucket List Scraping**: Non-admin user queries `/buckets` without `allowedBuckets` restriction -> `PERMISSION_DENIED`.
7. **Orphan Folder Injection**: Creating `/folders/{id}` pointing to non-existent `bucketId: 'ghost-bucket'` -> `PERMISSION_DENIED`.
8. **Cross-User File Hijack**: User A attempts to create `/files/{id}` with `uploaderId: 'user-B'` -> `PERMISSION_DENIED`.
9. **ID Poisoning / DoW**: Creating `/folders/{id}` with 2KB document ID or special characters `../admin` -> `PERMISSION_DENIED`.
10. **Fake Timestamp Injection**: Creating `/files/{id}` with `createdAt` set to a past client date instead of `request.time` -> `PERMISSION_DENIED`.
11. **Unauthorized File Delete**: Non-admin User B attempts to delete User A's file in a shared bucket -> `PERMISSION_DENIED`.
12. **Audit Log Tampering**: Non-admin user attempts to update or delete an entry in `/activityLogs/{logId}` -> `PERMISSION_DENIED`.
