# Security Specification — Senior Citizen Care 360°

## Data Invariants
1. **Default Deny**: All unmatched paths deny read and write (`allow read, write: if false`).
2. **Strict Ownership**: A senior citizen (`seniorId == request.auth.uid`) owns `/senior_profiles/{seniorId}` and all subcollections.
3. **Zero Assumed Family Access**: Family members can only read or write a senior's data when `/family_connections/{seniorId}_{familyUid}` exists with `status == 'active'` and the exact category permission (`permissions[category] == true`).
4. **View-Only vs Permitted-Edit**: Family members with `accessLevel == 'view'` cannot create, update, or delete medical records, vitals, medications, eye records, or appointments.
5. **Instant Revocation**: Changing `family_connections/{seniorId}_{familyUid}.status` to `'revoked'` immediately terminates all subcollection access via the Master Gate `get()` lookup.
6. **Atomic Invitation Acceptance**: Accepting a `family_invitations/{invitationId}` document requires matching verified email, `status == 'pending'`, non-expired `expiresAt`, and atomic creation (`existsAfter`) of the matching `family_connections` document with verbatim permission values.
7. **Server Timestamps & Immutability**: `createdAt` and `updatedAt` must equal `request.time`; `ownerUid`, `seniorId`, and `createdAt` cannot be modified after creation.
8. **PII Isolation**: `/users/{userId}` and `/senior_profiles/{seniorId}` never allow blanket reads.

## The Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection on User Create**: Including `isAdmin: true` in `/users/{uid}` -> DENIED (`hasOnly`).
2. **Identity Spoofing on Senior Profile**: Creating `/senior_profiles/{otherUid}` with `ownerUid: request.auth.uid` -> DENIED (`seniorId == request.auth.uid`).
3. **Unauthorized Family Read**: Family user reading `/senior_profiles/{seniorId}/medications` without an active `family_connections` doc -> DENIED.
4. **Revoked Family Read**: Family user reading `/senior_profiles/{seniorId}/health_measurements` after connection `status == 'revoked'` -> DENIED.
5. **Permission Escalation on Invite Accept**: Family member creating `family_connections` with `accessLevel: 'edit'` when invitation specified `'view'` -> DENIED.
6. **Expired Invitation Acceptance**: Accepting a `family_invitations` doc where `request.time >= expiresAt` -> DENIED.
7. **Email Spoofing**: Accepting an invitation with unverified email (`email_verified == false`) or mismatched email -> DENIED.
8. **View-Only Family Write**: Family user with `accessLevel == 'view'` creating a `health_measurements` doc -> DENIED.
9. **Family Self-Modification of Permissions**: Family user attempting to update `permissions` on `family_connections` -> DENIED (only senior can update).
10. **ID Poisoning**: Creating a document with a 500-character or symbol-injected document ID -> DENIED (`isValidId`).
11. **Timestamp Forgery**: Submitting `createdAt` in the past or future instead of `request.time` -> DENIED.
12. **Terminal State Violation**: Re-opening an `'accepted'` or `'revoked'` invitation back to `'pending'` -> DENIED.
