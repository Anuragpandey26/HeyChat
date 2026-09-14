# 8. Database Entity-Relationship (ER) Diagram

This document visualizes the complete database schema defined in [`prisma/schema.prisma`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/prisma/schema.prisma), showing all 16 models, primary keys, foreign keys, and relational cardinalities.

## Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ RefreshToken : "has"
    User ||--o{ Participant : "joins"
    User ||--o{ Message : "sends"
    User ||--o{ Receipt : "receives"
    User ||--o{ MessageReaction : "reacts"
    User ||--o{ Status : "publishes"
    User ||--o{ StatusView : "views"
    User ||--o{ BlockList : "blocks"
    User ||--o{ BlockList : "blocked by"
    User ||--o{ PollVote : "casts"

    Conversation ||--o| GroupDetails : "configured by"
    Conversation ||--o{ Participant : "contains"
    Conversation ||--o{ Message : "contains"

    Message ||--o{ Receipt : "tracked by"
    Message ||--o{ MessageReaction : "receives"
    Message ||--o{ Poll : "attaches"

    Poll ||--o{ PollOption : "offers"
    PollOption ||--o{ PollVote : "records"

    Status ||--o{ StatusView : "viewed by"

    User {
        Uuid id PK
        VarChar_50 username UK
        VarChar_255 email UK
        VarChar_20 phoneNumber
        VarChar_100 fullName
        VarChar_139 bio
        VarChar_500 profilePictureUrl
        VarChar_255 passwordHash
        VarChar_255 securityQuestionHash
        Text publicKey
        Text wrappedPrivateKey
        Text securityEscrowKey
        Boolean isOnline
        DateTime lastSeen
        DateTime createdAt
    }

    RefreshToken {
        Uuid id PK
        Uuid userId FK
        VarChar_255 tokenHash
        DateTime expiresAt
        DateTime createdAt
    }

    Conversation {
        Uuid id PK
        ChatType chatType "PRIVATE | GROUP"
        DateTime createdAt
    }

    GroupDetails {
        Uuid chatId PK, FK
        VarChar_100 groupName
        Text description
        VarChar_500 groupPhotoUrl
        Boolean onlyAdminsCanSend
    }

    Participant {
        Uuid chatId PK, FK
        Uuid userId PK, FK
        ParticipantRole role "MEMBER | ADMIN | LEFT | REMOVED"
        Boolean isPinned
        DateTime joinedAt
        DateTime leftAt
        DateTime clearedAt
    }

    Message {
        Uuid id PK
        Uuid chatId FK
        Uuid senderId FK
        Text encryptedContent
        VarChar_500 mediaUrl
        MediaType mediaType "TEXT | IMAGE | VIDEO | PDF | LINK | POLL | AUDIO"
        DateTime sentAt
        DateTime editedAt
        Boolean isDeletedEveryone
    }

    Receipt {
        Uuid messageId PK, FK
        Uuid recipientId PK, FK
        ReceiptStatus status "SENT | DELIVERED | SEEN"
        DateTime updatedAt
    }

    MessageReaction {
        Uuid id PK
        Uuid messageId FK
        Uuid userId FK
        VarChar_10 emoji
    }

    BlockList {
        Uuid blockerId PK, FK
        Uuid blockedId PK, FK
        DateTime createdAt
    }

    Poll {
        Uuid id PK
        Uuid messageId FK
        Text encryptedQuestion
    }

    PollOption {
        Uuid id PK
        Uuid pollId FK
        Text encryptedText
    }

    PollVote {
        Uuid optionId PK, FK
        Uuid userId PK, FK
    }

    Status {
        Uuid id PK
        Uuid userId FK
        StatusType statusType "TEXT | IMAGE | VIDEO"
        Text encryptedContent
        VarChar_500 mediaUrl
        VarChar_7 backgroundColor
        DateTime createdAt
        DateTime expiresAt
    }

    StatusView {
        Uuid statusId PK, FK
        Uuid viewerId PK, FK
        Boolean isLiked
        VarChar_10 emoji
        DateTime viewedAt
    }

    Cache {
        VarChar_255 key PK
        Text value
        DateTime expiresAt
    }

    JobQueue {
        Uuid id PK
        VarChar_100 queueName
        Text payload
        VarChar_20 status "PENDING | PROCESSING | COMPLETED | FAILED"
        Int attempts
        Int maxAttempts
        DateTime runAt
        DateTime lockedAt
        Text error
        DateTime createdAt
    }
```

## Model Summary

| Group | Models | Primary Keys | Notes |
|---|---|---|---|
| **Identity & Auth** | `User`, `RefreshToken` | `id` (UUID) | User stores cryptographic credentials (`publicKey`, `wrappedPrivateKey`, `securityEscrowKey`). Cascade delete applies on refresh tokens. |
| **Messaging & Rooms** | `Conversation`, `GroupDetails`, `Participant`, `Message` | `id` (UUID) or composite `[chatId, userId]` | `GroupDetails` is a 1-to-1 extension of `Conversation`. `Participant` tracks roles (`MEMBER`, `ADMIN`, `LEFT`, `REMOVED`) and clear timestamps. |
| **Tracking & Feedback** | `Receipt`, `MessageReaction`, `BlockList` | Composite `[messageId, recipientId]`, `id`, composite `[blockerId, blockedId]` | Receipts handle `SENT`/`DELIVERED`/`SEEN`. BlockList handles bidirectional blocking. |
| **Interactive Elements** | `Poll`, `PollOption`, `PollVote` | `id` or composite `[optionId, userId]` | One-to-many cascading poll hierarchy. PollVotes enforce one vote per option per user. |
| **Ephemeral Updates** | `Status`, `StatusView` | `id` or composite `[statusId, viewerId]` | 24-hour expiration models with like/emoji feedback tracking. |
| **System Infrastructure** | `Cache`, `JobQueue` | `key` (VarChar) / `id` (UUID) | PostgreSQL-based infrastructure models replacing Redis and external message brokers. |

## Source References

- Defined exclusively in [`prisma/schema.prisma`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/prisma/schema.prisma).
