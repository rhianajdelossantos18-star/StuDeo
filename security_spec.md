# StuDeo Firestore Security Specification

## 1. Data Invariants
1. **Verified Real Accounts Only**: All reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
2. **Anonymous Public Profiles**: `/users/{userId}` stores zero personal PII (no email, no real name). Only the owner (`request.auth.uid == userId`) can read or modify `/users/{userId}` and its private subcollections (`events`, `todos`, `notes`, `postVotes`, `savedPosts`).
3. **Restricted Avatar Set**: `avatarId` and `authorAvatarId` must strictly be one of `['pen', 'highlighter', 'mug', 'calculator', 'book']`.
4. **Community Authorship & Integrity**: Community `/posts` and `/posts/{postId}/comments` enforce `authorId == request.auth.uid` on creation, verify parent `/users/{uid}` (and `/posts/{postId}` for comments) exists, allow only the author to delete, and restrict non-author updates strictly to bounded vote increments (`[-2, 2]`) or comment count increments (`+1`).
5. **Temporal & Volumetric Integrity**: All `createdAt`/`updatedAt` timestamps equal `request.time`, all keys are strictly allowlisted, and every string/integer field has explicit bounds.
