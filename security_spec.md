# Security Specification — Between Us

## 1. Data Invariants
1. **PII Isolation**: `/users/{uid}` stores the user's email and is strictly readable and writable only by `request.auth.uid == uid`. Partner names and avatars inside `/rooms/{roomId}` contain zero email addresses.
2. **Two-Partner Room Cap**: Every `/rooms/{roomId}` document enforces `memberUids.size() >= 1 && memberUids.size() <= 2`, and `ownerUid == partner1Uid` is immutable.
3. **Verified Email Invites**: `/invites/{inviteId}` documents are visible only to `inviterUid` or the exact lowercased verified email `inviteeEmail == request.auth.token.email.lower()`. Accepting an invite requires `request.auth.token.email_verified == true` and an atomic `writeBatch` updating both the invite (`status: 'accepted'`) and the room (`memberUids` includes caller, `acceptedInviteId == inviteId`).
4. **Master Gate**: Every subcollection under `/rooms/{roomId}` verifies membership in the parent `/rooms/{roomId}` document via `request.auth.uid in get(/databases/$(database)/documents/rooms/$(roomId)).data.memberUids`.
5. **Temporal & Identity Integrity**: All `createdAt` and `updatedAt` timestamps must equal `request.time`. All author UIDs must match `request.auth.uid` on creation and remain immutable on update.
6. **Strict Keys & Size Bounds**: Every create validates `keys().hasAll(...) && keys().hasOnly(...)`. Every update uses `isValid[Entity](incoming())` and `affectedKeys().hasOnly(...)` action branches. Every string and list enforces explicit `.size()` bounds.

## 2. Dirty Dozen Adversarial Payloads
1. Unverified email user attempts to create a room or accept an invite -> DENIED.
2. Stranger reads another user's `/users/{otherUid}` document (PII leak) -> DENIED.
3. Stranger joins `/rooms/{roomId}` without a pending email invite -> DENIED.
4. Third user attempts to join a full room (`memberUids.size() == 2`) -> DENIED.
5. Invite recipient updates invite status to `accepted` without atomically updating the room doc -> DENIED.
6. Room member injects a shadow field (`isAdmin: true`) into a note creation -> DENIED.
7. Room member creates a note spoofing `createdByUid` as their partner's UID -> DENIED.
8. Non-member attempts to `list` `/rooms/{roomId}/notes` -> DENIED.
9. Client submits forged past `createdAt` timestamp on a letter -> DENIED.
10. Attacker passes a 1.5KB junk document ID to `/rooms/{junkId}` -> DENIED.
11. Partner attempts to modify `ownerUid` or `partner1Uid` on room update -> DENIED.
12. Attacker uploads an oversized `>320KB` `imageUrl` string into a memory document -> DENIED.

## 3. Audit Matrix
All 11 collections (`users`, `rooms`, `invites`, `notes`, `letters`, `reminders`, `reasons`, `bucketList`, `memories`, `dailyAnswers`, `notifications`) have dedicated `match` blocks, a default-deny catch-all at the top of `firestore.rules`, `isValidId()` on single-doc ops, `isVerified()` on all writes and invite reads, and bounded array/string validations.
