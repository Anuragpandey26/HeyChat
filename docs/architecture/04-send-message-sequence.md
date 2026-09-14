# 4. Send Message Sequence Diagram

This sequence diagram depicts the exact path of sending a message in HeyChat: from client-side composition and NaCl box encryption, through Socket.IO transmission, backend permission and block checks, database persistence in a transaction, cache invalidation, and room broadcasting to the recipient.

## Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor UserA as User A (Sender)
    participant ChatInput as ChatInput.jsx
    participant Crypto as crypto.js (TweetNaCl)
    participant ClientSocket as socket.js (Client)
    participant ServerSocket as socket.service.js
    participant SocketHandler as messages.sockets.js
    participant DB as PostgreSQL (Prisma $transaction)
    participant Cache as PostgreSQL (Cache Table)
    participant UserBSocket as Recipient Socket
    actor UserB as User B (Recipient)

    %% Step 1: Client composition and encryption
    rect rgb(240, 248, 255)
    Note over UserA, Crypto: 1. Message Composition & E2EE Encryption
    UserA->>ChatInput: Types message text and hits "Send"
    alt Is Private Chat
        ChatInput->>Crypto: encryptMessage(text, recipientPublicKey, senderPrivateKey)
        Note over Crypto: nacl.box(UTF8(text), nonce, recipientKey, senderKey)<br/>Prepends nonce, Base64 encodes
        Crypto-->>ChatInput: Returns encryptedContent (Base64 ciphertext)
    else Is Group Chat
        Note over ChatInput: Plaintext transmission (MVP design)
    end
    ChatInput->>ClientSocket: socket.emit('send_message', { chatId, encryptedContent, mediaType: 'TEXT' }, callback)
    end

    %% Step 2: Server validation & permission checks
    rect rgb(255, 250, 240)
    Note over ClientSocket, SocketHandler: 2. WebSocket Validation & Authorization
    ClientSocket->>ServerSocket: Inbound 'send_message' event
    ServerSocket->>SocketHandler: Dispatched to registerMessageSockets handler
    SocketHandler->>DB: prisma.participant.findUnique({ where: { chatId_userId } })
    DB-->>SocketHandler: Sender membership verified (MEMBER or ADMIN)
    SocketHandler->>DB: prisma.conversation.findUnique({ where: { id: chatId }, include: participants })
    DB-->>SocketHandler: Conversation details returned

    alt Group Chat with restricted sending
        Note over SocketHandler: If onlyAdminsCanSend and sender != ADMIN -> callback({ status: 'error' })
    end

    alt Private Chat Block Check
        SocketHandler->>DB: prisma.blockList.findFirst({ blockerId, blockedId in either direction })
        DB-->>SocketHandler: Return block record (if any)
        Note over SocketHandler: If blocked -> aborts with error callback
    end
    end

    %% Step 3: Database Transaction
    rect rgb(245, 255, 245)
    Note over SocketHandler, DB: 3. Atomic Database Persistence
    SocketHandler->>DB: prisma.$transaction(async (tx) => { ... })
    Note over DB: tx.message.create({<br/>  chatId, senderId: UserA.id,<br/>  encryptedContent, mediaType<br/>})
    Note over DB: tx.receipt.createMany({<br/>  data: otherParticipants.map(p => ({<br/>    messageId: msg.id,<br/>    recipientId: p.userId,<br/>    status: 'SENT'<br/>  }))<br/>})
    DB-->>SocketHandler: Transaction committed successfully
    end

    %% Step 4: Cache Invalidation & ACK
    rect rgb(255, 245, 245)
    Note over SocketHandler, Cache: 4. Cache Invalidation & Sender Acknowledgment
    loop For each participant in conversation
        SocketHandler->>Cache: cacheService.delete(`chats:list:${participant.userId}`)
    end
    SocketHandler-->>ClientSocket: callback({ status: 'success', data: responseMsg })
    ClientSocket-->>ChatInput: Clears input box & displays message locally
    end

    %% Step 5: Broadcast to Recipient
    rect rgb(240, 255, 255)
    Note over SocketHandler, UserB: 5. Real-Time Room Broadcast & Notification
    SocketHandler->>ServerSocket: io.emitToRoom(`chat:${chatId}`, 'receive_message', responseMsg)
    ServerSocket->>UserBSocket: Emits 'receive_message' to User B
    
    alt In-App Notification Triggered
        SocketHandler->>ServerSocket: io.emitToUser(UserB.id, 'receive_notification', { type: 'MESSAGE', ... })
        ServerSocket->>UserBSocket: Emits 'receive_notification'
    end

    UserBSocket->>UserB: useSocketMessages hook receives 'receive_message'
    Note over UserB: useMessageStore decrypts message using:<br/>decryptMessage(ciphertext, senderPublicKey, UserB.privateKey)<br/>Displays message in ChatWindow
    
    UserBSocket->>ServerSocket: socket.emit('update_tick', { messageId, status: 'SEEN' })
    end
```

## Key Code Locations

- **Encryption Call**: [`ChatInput.jsx:367-369`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src/features/messaging/components/ChatInput.jsx#L367-L369)
- **Encryption Algorithm**: [`crypto.js:188-207`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src/shared/lib/crypto.js#L188-L207) (`nacl.box` Curve25519 + XSalsa20 + Poly1305)
- **Socket Event Listener**: [`messages.sockets.js:39-293`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/modules/messages/messages.sockets.js#L39-L293) (`send_message`)
- **Prisma Atomic Transaction**: [`messages.sockets.js:104-146`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/modules/messages/messages.sockets.js#L104-L146)
- **Client Receipt & Decryption**: [`useSocketMessages.js:27-38`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src/features/messaging/hooks/useSocketMessages.js#L27-L38) & [`useMessageStore.js:74-87`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src/features/messaging/store/useMessageStore.js#L74-L87)
