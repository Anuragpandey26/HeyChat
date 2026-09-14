# 7. Online / Offline Presence Flow Diagram

This document visualizes how online and offline presence transitions occur in HeyChat, showing socket connection tracking, database status updates, chat room broadcasts, and cache invalidation routines.

## Dual-Phase Presence Flowchart

```mermaid
flowchart TD
    subgraph ConnectPhase ["Phase A: Socket Connect (Going Online)"]
        A1["Client Establishes WebSocket Connection<br/><code>chat-app-frontend/src/app/socket.js</code>"]
        A2["Handshake Authentication Passes<br/><code>socket.userId = decoded.sub</code>"]
        A3["Update In-Memory Socket Map<br/><code>userSockets.get(userId).add(socket.id)</code>"]
        A4["Invoke handlePresence(userId, true)<br/><code>socket.service.js:115</code>"]
        A5["Update User in Database:<br/><code>prisma.user.update({ where: { id: userId }, data: { isOnline: true, lastSeen: now } })</code>"]
        A6["Query Active Chats for User:<br/><code>prisma.participant.findMany({ userId, role: [MEMBER, ADMIN] })</code>"]
        A7["Broadcast to Each Active Chat Room:<br/><code>io.to(`chat:${chatId}`).emit('user_presence', { userId, isOnline: true, lastSeen })</code>"]
        A8["Invalidate Cached Chat Lists in Database:<br/>- Delete <code>chats:list:${userId}</code><br/>- Delete <code>chats:list:${participantId}</code> for all mutual members"]
        
        A1 --> A2 --> A3 --> A4 --> A5 --> A6 --> A7 --> A8
    end

    subgraph DisconnectPhase ["Phase B: Socket Disconnect (Going Offline)"]
        B1["Client Closes Browser Tab or Network Blip Occurs<br/><code>socket.on('disconnect')</code>"]
        B2["Remove socket.id from userSockets Map<br/><code>userSockets.get(userId).delete(socket.id)</code>"]
        B3{"Does User Still Have Other Open Sockets?<br/><code>userSockets.get(userId).size === 0</code>"}
        B4["User Still Has Another Tab Open<br/>(Remain Online, no DB write)"]
        B5["Last Socket Closed<br/>Delete userId from userSockets Map"]
        B6["Invoke handlePresence(userId, false)<br/><code>socket.service.js:115</code>"]
        B7["Update User in Database:<br/><code>prisma.user.update({ where: { id: userId }, data: { isOnline: false, lastSeen: now } })</code>"]
        B8["Query Active Chats for User<br/><code>prisma.participant.findMany(...)</code>"]
        B9["Broadcast Offline Event to Each Chat Room:<br/><code>io.to(`chat:${chatId}`).emit('user_presence', { userId, isOnline: false, lastSeen })</code>"]
        B10["Invalidate Cached Chat Lists in Database:<br/>Purge self and mutual contacts' cached lists"]

        B1 --> B2 --> B3
        B3 -- "No (Tabs > 0)" --> B4
        B3 -- "Yes (Tabs == 0)" --> B5 --> B6 --> B7 --> B8 --> B9 --> B10
    end
```

## Presence Data Contracts

### 1. Database Model (`User` table in `prisma/schema.prisma`)
```prisma
model User {
  id       String   @id @default(uuid()) @db.Uuid
  isOnline Boolean  @default(false)
  lastSeen DateTime @default(now())
  // ... other fields
}
```

### 2. Socket Event Payload (`user_presence`)
```json
{
  "userId": "3f9c6d32-2d3b-4176-8809-7d8b5a03e33f",
  "isOnline": true,
  "lastSeen": "2026-09-14T08:15:30.000Z"
}
```

## Source References

- [`socket.service.js:58-66`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/shared/services/socket.service.js#L58-L66): Socket registration and connect presence trigger.
- [`socket.service.js:75-86`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/shared/services/socket.service.js#L75-L86): Disconnect listener, socket set cleanup, and offline trigger when count reaches 0.
- [`socket.service.js:115-159`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/shared/services/socket.service.js#L115-L159): `handlePresence()` method handling Postgres updates and mutual cache purges.
- [`ChatList.jsx`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src/features/chats/components/ChatList.jsx) & [`format.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src/shared/utils/format.js): Consumes `isOnline` and formats `lastSeen` via `formatLastSeen()`.
