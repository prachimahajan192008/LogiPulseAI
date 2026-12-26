# LOGIPULSE AI — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants & Master Source of Truth

1. **Master Root (`users/{userId}`)**:
   - Every authenticated operator owns a single root document at `/users/{userId}` where `userId == request.auth.uid`, `data.uid == request.auth.uid`, and `request.auth.token.email_verified == true`.
   - Subcollections (`private`, `workspace`, `operations`) enforce the **Master Gate**: the parent `/users/{userId}` document MUST exist and its `uid` field MUST match `request.auth.uid`.
2. **PII Isolation (Split Collection)**:
   - Operator email PII is stored exclusively in `/users/{userId}/private/account` and never placed in listable or shared collections. Only the verified owner (`request.auth.uid == userId`) can read or mutate it.
3. **Strict Schema & Action-Based Updates**:
   - Every write enforces `data.keys().hasAll(...)` and `data.keys().hasOnly(...)` on create, and `incoming().diff(existing()).affectedKeys().hasOnly(...)` plus `isValid[Entity](incoming())` on every update.
   - All string fields enforce explicit `.size()` bounds; all IDs match `^[a-zA-Z0-9_\-]+$`.
4. **Temporal Integrity & Immortal Fields**:
   - `createdAt == request.time` on create; `createdAt == existing().createdAt` and `updatedAt == request.time` on update.
   - `uid` and `ownerId` are immutable after creation.
5. **Terminal State Locking**:
   - Once an `OperationRecord` reaches `status == 'completed'`, no subsequent update is permitted.
6. **Query Enforcer**:
   - `allow list` on `/users/{userId}/operations/{operationId}` strictly verifies `resource.data.ownerId == request.auth.uid` and `userId == request.auth.uid`. Root `/users`, `/users/{userId}/private`, and `/users/{userId}/workspace` disallow `list` completely.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Shadow Field Injection on Profile Create**:
   `{ "uid": "user_a", "displayName": "Ops", "roleTitle": "Operations Director", "preferredHub": "PNQ-CHK-01", "isAdmin": true, "createdAt": "<serverTime>", "updatedAt": "<serverTime>" }`
2. **Identity Spoofing on Profile Create**:
   `{ "uid": "user_b", "displayName": "Spoofer", "roleTitle": "Dispatch Lead", "preferredHub": "PNQ-CHK-01", "createdAt": "<serverTime>", "updatedAt": "<serverTime>" }` (sent by `user_a` to `/users/user_a`)
3. **Unverified Email Write Attempt**:
   Valid `UserProfile` payload sent with `auth.token.email_verified = false`.
4. **Cross-User PII Read Attempt**:
   `GET /users/user_b/private/account` requested by authenticated `user_a`.
5. **Resource Exhaustion / Oversized Document ID Poisoning**:
   `CREATE /users/user_a/operations/<150-char-invalid-id!@#>`
6. **String Boundary Overflow ("Denial of Wallet")**:
   `OperationRecord` with `summary` length `500` (> max `400`).
7. **Client-Forged Timestamp on Create**:
   `WorkspaceSettings` with `createdAt` set to a historical timestamp (`createdAt != request.time`).
8. **Immortal Field Mutation on Update**:
   Updating `/users/user_a/workspace/settings` attempting to change `ownerId` or `createdAt`.
9. **Value Poisoning on Allowed Update Key**:
   Updating `/users/user_a/workspace/settings` with `simulationSpeed: 99` (invalid enum value) or `distanceUnit: "lightyears"`.
10. **Terminal State Violation on OperationRecord**:
    Updating `/users/user_a/operations/op_1` from `status: "completed"` back to `status: "active"`.
11. **Orphaned Subcollection Write (Master Gate Bypass)**:
    `CREATE /users/user_ghost/workspace/settings` when parent `/users/user_ghost` does not exist.
12. **Unscoped List Query / Root Enumeration**:
    `LIST /users` or `LIST /users/user_b/operations` requested by `user_a`.
