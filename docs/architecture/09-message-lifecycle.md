# 9. Message Lifecycle State Machine Diagram

This document visualizes the complete lifecycle of a message in HeyChat: delivery/seen tick transitions and content mutations including edits, client-side deletions, and global purges.

## State Diagram

```mermaid
stateDiagram-v2
    [*] --> DRAFT : User types in ChatInput.jsx

    DRAFT --> SENT : socket.emit('send_message')<br/>Saved in DB with Receipt(status: 'SENT')
    
    SENT --> DELIVERED : Recipient socket connected<br/>Receipt status updated to 'DELIVERED'
    
    DELIVERED --> SEEN : Recipient opens chat / view triggered<br/>Receipt status updated to 'SEEN'
    SENT --> SEEN : Chat already active on recipient screen<br/>Direct jump to 'SEEN'

    %% Mutations Branch
    state ActiveMessage {
        [*] --> Unmodified
        Unmodified --> EDITED : socket.emit('edit_message')<br/>(Sender updates encryptedContent & editedAt)
        EDITED --> EDITED : Subsequent edits allowed
    }

    SEEN --> ActiveMessage
    DELIVERED --> ActiveMessage
    SENT --> ActiveMessage

    %% Deletion Branches
    state Deletions {
        ActiveMessage --> DELETED_FOR_ME : "Delete For Me"<br/>1. Whole chat: Participant.clearedAt = now<br/>2. Single message: Saved in browser localStorage
        
        ActiveMessage --> DELETED_FOR_EVERYONE : socket.emit('delete_message')<br/>- Allowed within 30 min for Sender<br/>- Allowed anytime for Group Admin
    }

    DELETED_FOR_EVERYONE --> PURGED : 1. DB: encryptedContent = '', mediaUrl = null<br/>2. DB: isDeletedEveryone = true<br/>3. Cloudinary: Asset deleted<br/>4. Socket: Broadcast 'message_deleted'

    PURGED --> [*]
    DELETED_FOR_ME --> [*]
```

## Detailed Lifecycle Transitions

### 1. Delivery & Seen Progression
- **SENT**: Message created inside [`messages.sockets.js:104-146`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/modules/messages/messages.sockets.js#L104-L146). Initial `Receipt` rows inserted with `status = 'SENT'`. Rendered in UI as a single grey checkmark.
- **DELIVERED**: Triggered when the recipient client receives the message socket packet and acknowledges delivery.
- **SEEN**: Triggered when the recipient opens the chat window ([`useMessageStore.js:14-16`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src/features/messaging/store/useMessageStore.js#L14-L16)) or receives a message while the chat is already open ([`useSocketMessages.js:31-37`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src/features/messaging/hooks/useSocketMessages.js#L31-L37)). `Receipt.status` is updated to `'SEEN'` and double blue ticks appear on the sender's screen.

### 2. Message Editing
- Handled via `edit_message` socket event ([`messages.sockets.js:410-432`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/modules/messages/messages.sockets.js#L410-L432)).
- Enforces that only the original sender can edit their message.
- Updates `encryptedContent` and sets `editedAt = new Date()`.
- Broadcasts `message_edited` to `chat:${chatId}` so all active participants see the revised text and an "(edited)" badge.

### 3. Deletion Mechanisms

#### A. Delete For Everyone
- **Authorization**: Allowed if `senderId === userId` (and elapsed time $\le 30$ minutes), or if the requester is an active `ADMIN` of the group conversation ([`messages.service.js:278-316`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/modules/messages/messages.service.js#L278-L316)).
- **Database Modification**:
  ```javascript
  await prisma.message.update({
    where: { id: messageId },
    data: {
      isDeletedEveryone: true,
      encryptedContent: '',
      mediaUrl: null,
    },
  });
  ```
- **Storage Cleanup**: If `mediaUrl` was attached, the file is deleted from Cloudinary via `this.storage.delete(message.mediaUrl)`.
- **Broadcast**: Emits `MESSAGE_DELETED` on `eventBus`, which broadcasts `message_deleted` to the room. The frontend replaces content with *"This message was deleted"*.

#### B. Delete For Me
- **Entire Conversation**: Sets `Participant.clearedAt = new Date()` in PostgreSQL ([`chats.service.js:605-616`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/modules/chats/chats.service.js#L605-L616)). When loading history, the server filters out messages where `sentAt <= clearedAt`.
- **Individual Message**: **Client-side only**. Implemented in [`useMessageStore.js:104-122`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src/features/messaging/store/useMessageStore.js#L104-L122) by appending `messageId` to `localStorage.getItem('deleted_messages:${currentUserId}')`.
