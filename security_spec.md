# Security Specification — THE POWER HOUSE

## 1. Data Invariants
1. **Identity Integrity**: A client `UserProfile` at `/users/{userId}` can only be created or read by `request.auth.uid == userId` or an authorized admin. Self-assignment of `role: "admin"` on `/users/{userId}` is strictly blocked.
2. **Booking Ownership**: Every `/bookings/{bookingId}` document belongs to a single `clientUid` matching `request.auth.uid` on creation. No client can read, list, update, or delete another client's bookings.
3. **Internal Notes Isolation**: `/booking_notes/{bookingId}` is strictly admin-only. Clients have zero read/write access.
4. **File Visibility & Raw Footage Protection**:
   - Client reference uploads (`uploaderRole == "client"`) can only be created when `bookingId` exists and belongs to `request.auth.uid`.
   - `Raw Footage` in `/project_files/{fileId}` is NEVER readable by clients, even if `clientUid` matches.
   - Admin-uploaded `Preview Videos`, `Final Edited Videos`, and `Project Assets` are visible to the owning client ONLY when `isPublished == true`.
5. **Admin Exclusivity**: Only the bootstrapped verified admins (`aruljothiautoconsulting@gmail.com`, `srisabarinathan2007@gmail.com`) or an explicit UID in `/admins/{uid}` can manage `/portfolio`, `/team`, `/booking_notes`, or update any booking status/assignment/publishing flag.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Privilege Escalation on Profile Create**: `{ "uid": "userA", "role": "admin", ... }` -> DENIED (`role` must be `"client"`).
2. **Cross-Client Profile Read**: `userA` reading `/users/userB` -> DENIED.
3. **Shadow Field Injection on Booking**: `{ "clientUid": "userA", "isApproved": true, ... }` -> DENIED (`hasOnly` rejects unknown fields).
4. **Booking Spoofing**: `userA` creating booking with `clientUid: "userB"` -> DENIED.
5. **State Shortcutting by Client**: `userA` updating booking `status` directly to `"Completed"` -> DENIED (clients may only request revision from `"Preview Ready"` to `"Revision Requested"`).
6. **Terminal State Mutation by Client**: `userA` modifying a `"Completed"` booking -> DENIED.
7. **Timestamp Forgery**: Creating booking with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> DENIED.
8. **ID Poisoning**: Document ID > 128 chars or containing `../` or `$` -> DENIED by `isValidId()`.
9. **Client Reading Admin Raw Footage**: `userA` querying `/project_files` where `category == "Raw Footage"` -> DENIED.
10. **Client Reading Unpublished Preview**: `userA` reading `/project_files/{id}` where `uploaderRole == "admin"` and `isPublished == false` -> DENIED.
11. **Orphaned Reference Upload**: `userA` creating `/project_files/{id}` referencing a `bookingId` owned by `userB` -> DENIED by `get()` parent ownership check.
12. **Email Spoof Admin Bypass**: User with `email == "srisabarinathan2007@gmail.com"` and `email_verified == false` attempting admin write -> DENIED.
