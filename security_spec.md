# Security Specification: ERMS

## Data Invariants
1. A file must belong to a valid category (ESTABLISHMENT or REGISTRY).
2. Only owners or members of the assigned team can view a file.
3. Only Super Admin or the designated Registrar/Establishment Officer can approve files.
4. Every write must generate an entry in the file's history subcollection (audited via client-side logic + rule enforcement where possible).
5. User roles are immutable by the user themselves.

## The "Dirty Dozen" Payloads (Deny Cases)
1. **Identity Spoofing**: User A trying to create a file with `ownerId: UserB`.
2. **Role Escalation**: Staff user trying to update their own `role` to `SUPER_ADMIN`.
3. **Ghost Field Injection**: Adding `isVerified: true` to a file record to bypass approval.
4. **Orphaned File**: Creating a file without a valid `ownerId`.
5. **Cross-Team Access**: User in Team A trying to read a file assigned to Team B.
6. **Terminal State Bypass**: Trying to change a `REJECTED` file back to `PENDING` without permission.
7. **Size Poisoning**: Uploading a file name with 10MB of text.
8. **Invalid ID**: Using `/files/../../etc/passwd` as a file ID.
9. **PII Leak**: Non-admin user trying to list all user emails.
10. **Timestamp Fraud**: Setting a `createdAt` in the future.
11. **Action-Gaps**: Updating a file's `status` and `fileUrl` in a single request when only `status` update is allowed for that role.
12. **Anonymous Write**: Trying to upload a file without being logged in.

## Test Runner (firestore.rules.test.ts)
(To be implemented if environment supports testing, otherwise verified via logic audit)
