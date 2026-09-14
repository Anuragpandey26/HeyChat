# 6. Read Receipt Flow Diagram

This document details how message delivery and seen receipts are tracked, updated, and broadcast across clients in HeyChat, showing both conversation-level bulk reads and real-time per-message tick updates.

## Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Recipient as User B (Reader)
    participant ChatWin as ChatWindow.jsx / useMessageStore
    participant ClientSocket as socket.js (User B)
    participant ServerSocket as socket.service.js
    participant SocketHandler as messages.sockets.js
    participant DB as PostgreSQL (Receipt Table)
    participant EventBus as core/events/eventBus.js
    participant SenderSocket as socket.js (User A)
    actor Sender as User A (Original Sender)

    %% Flow 1: User opens chat and marks conversation as read
    rect rgb(240, 248, 255)
    Note over Recipient, Sender: Scenario A: User B opens Chat Window (Bulk Read)
    Recipient->>ChatWin: Clicks conversation in sidebar
    ChatWin->>ChatWin: fetchMessages(chatId)
    ChatWin->>ClientSocket: socket.emit('read_conversation', { chatId })
    ClientSocket->>SocketHandler: Dispatched to read_conversation handler

    SocketHandler->>DB: prisma.message.findMany({ where: { chatId, senderId: { not: UserB.id } }, include: receipts })
    DB-->>SocketHandler: Returns all messages sent by User A

    loop For each unread message
        SocketHandler->>DB: prisma.receipt.upsert({<br/>  where: { messageId_recipientId },<br/>  update: { status: 'SEEN' },<br/>  create: { messageId, recipientId: UserB.id, status: 'SEEN' }<br/>})
        SocketHandler->>EventBus: eventBus.emit('TICK_UPDATED', { messageId, chatId, recipientId: UserB.id, status: 'SEEN' })
        EventBus->>ServerSocket: Triggers observer callback
        ServerSocket->>SenderSocket: io.emitToRoom(`chat:${chatId}`, 'tick_updated', { messageId, status: 'SEEN' })
        SenderSocket->>Sender: useSocketMessages catches 'tick_updated'<br/>useMessageStore.updateTick(chatId, messageId, 'SEEN')<br/>ChatBubble updates to blue double ticks (✓✓)
    end

    SocketHandler-->>ClientSocket: callback({ status: 'success' })
    end

    %% Flow 2: User B receives a new message while chat is already open
    rect rgb(245, 255, 240)
    Note over Recipient, Sender: Scenario B: User B receives message while chat window is active
    SenderSocket->>ServerSocket: User A sends new message
    ServerSocket->>ClientSocket: socket.on('receive_message', msg)
    ClientSocket->>ChatWin: useSocketMessages.handleReceiveMessage(msg)
    Note over ChatWin: Verifies msg.senderId !== UserB.id<br/>Immediately marks newly arrived message as read
    ChatWin->>ClientSocket: socket.emit('update_tick', { messageId: msg.id, status: 'SEEN' })
    ClientSocket->>SocketHandler: Dispatched to update_tick handler

    SocketHandler->>DB: prisma.receipt.findUnique({ where: { messageId_recipientId } })
    SocketHandler->>DB: prisma.receipt.update({ where: { messageId_recipientId }, data: { status: 'SEEN' } })
    SocketHandler->>EventBus: eventBus.emit('TICK_UPDATED', { messageId, chatId, status: 'SEEN' })
    EventBus->>ServerSocket: Triggers observer callback
    ServerSocket->>SenderSocket: io.emitToRoom(`chat:${chatId}`, 'tick_updated', { messageId, status: 'SEEN' })
    SenderSocket->>Sender: ChatBubble renders status: 'SEEN'
    end
```

## State Transition Table

| State | Trigger | Stored In | Visual Representation in UI |
|---|---|---|---|
| `SENT` | Message saved in DB during `send_message` | `Receipt.status = 'SENT'` | Single grey checkmark (✓) ([`ChatBubble.jsx`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src/features/messaging/components/ChatBubble.jsx)) |
| `DELIVERED` | Recipient client socket connected to room | `Receipt.status = 'DELIVERED'` | Double grey checkmarks (✓✓) |
| `SEEN` | Recipient opens chat or views live message | `Receipt.status = 'SEEN'` | Double blue checkmarks (✓✓) |

## Source References

- [`useMessageStore.js:12-16`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src/features/messaging/store/useMessageStore.js#L12-L16): Emits `read_conversation` whenever a chat is opened.
- [`useSocketMessages.js:31-37`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src/features/messaging/hooks/useSocketMessages.js#L31-L37): Automated `update_tick` emission for incoming live messages.
- [`messages.sockets.js:296-353`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/modules/messages/messages.sockets.js#L296-L353): Single-message `update_tick` handler.
- [`messages.sockets.js:355-395`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/modules/messages/messages.sockets.js#L355-L395): Conversation-wide `read_conversation` bulk upsert loop.
- [`socket.service.js:90-97`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/shared/services/socket.service.js#L90-L97): EventBus subscription relaying `TICK_UPDATED` into room broadcasts.
