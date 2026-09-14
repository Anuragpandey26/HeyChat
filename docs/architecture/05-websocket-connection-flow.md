# 5. WebSocket Connection Flow Diagram

This document visualizes the complete WebSocket connection lifecycle in HeyChat, from handshake authentication and connection mapping, through room registration and event distribution, to connection termination.

## Connection Lifecycle Diagram

```mermaid
flowchart TD
    subgraph ClientInit ["1. Client-Side Trigger"]
        LoginSuccess["User Logs In Successfully<br/><code>useAuthStore.login()</code>"]
        ConnectTrigger["connectSocket()<br/><code>chat-app-frontend/src/app/socket.js</code>"]
        SocketConnect["socket.connect()<br/>Sends handshake with cookies / auth token"]
        
        LoginSuccess --> ConnectTrigger
        ConnectTrigger --> SocketConnect
    end

    subgraph HandshakeAuth ["2. Socket.io Handshake Middleware"]
        ServerUse["io.use(middleware)<br/><code>socket.service.js:34-53</code>"]
        ExtractToken["Extract token from:<br/>1. socket.handshake.auth.token<br/>2. socket.handshake.query.token<br/>3. cookie 'accessToken'"]
        VerifyToken["verifyAccessToken(token)<br/><code>jwt.utils.js</code>"]
        AuthCheck{"Token Valid & Unexpired?"}
        RejectConn["Reject Handshake<br/>next(new Error('Invalid token'))"]
        AttachUser["socket.userId = decoded.sub<br/>next() -> Proceed"]

        SocketConnect --> ServerUse
        ServerUse --> ExtractToken
        ExtractToken --> VerifyToken
        VerifyToken --> AuthCheck
        AuthCheck -- No --> RejectConn
        AuthCheck -- Yes --> AttachUser
    end

    subgraph ConnectionReg ["3. Connection Setup & Presence"]
        OnConn["io.on('connection', socket)<br/><code>socket.service.js:55-87</code>"]
        UserSocketsMap["Register in memory Map:<br/><code>userSockets.get(userId).add(socket.id)</code>"]
        PresenceOn["handlePresence(userId, true)<br/>- DB: isOnline = true<br/>- Broadcast user_presence to active chats"]
        DynamicImport["Dynamic Import Handlers:<br/><code>import('messages.sockets.js')</code><br/>registerMessageSockets(this, socket)"]

        AttachUser --> OnConn
        OnConn --> UserSocketsMap
        UserSocketsMap --> PresenceOn
        PresenceOn --> DynamicImport
    end

    subgraph RoomJoin ["4. Room Joining"]
        ClientJoin["Client emits 'join_chats', [chatId1, chatId2]<br/><code>useSocketMessages.js:24</code>"]
        VerifyPart["Verify Active Membership in DB:<br/><code>prisma.participant.findMany({ userId, role: [MEMBER, ADMIN] })</code>"]
        JoinRoom["socket.join(`chat:${chatId}`)<br/>Socket enters channel"]

        DynamicImport --> ClientJoin
        ClientJoin --> VerifyPart
        VerifyPart --> JoinRoom
    end

    subgraph ActiveEvents ["5. Bi-Directional Event Stream"]
        JoinRoom <--> MessagesStream["Real-Time Message Events<br/>- send_message / receive_message<br/>- update_tick / tick_updated<br/>- typing_start / user_typing<br/>- send_reaction / receive_reaction<br/>- cast_vote / poll_updated"]
    end

    subgraph DisconnectFlow ["6. Disconnection"]
        SocketDisconnect["Client Closes Tab or Network Drops<br/>socket.on('disconnect')"]
        RemoveMap["Remove socket.id from userSockets Map<br/><code>userSockets.get(userId).delete(socket.id)</code>"]
        CheckRemaining{"Are userSockets for userId Empty?"}
        KeepOnline["User still has other open tabs<br/>(Stay online)"]
        SetOffline["handlePresence(userId, false)<br/>- DB: isOnline = false, lastSeen = now<br/>- Broadcast user_presence to rooms<br/>- Invalidate cached chat lists"]

        MessagesStream -.-> SocketDisconnect
        SocketDisconnect --> RemoveMap
        RemoveMap --> CheckRemaining
        CheckRemaining -- No --> KeepOnline
        CheckRemaining -- Yes --> SetOffline
    end
```

## Source References

- [`socket.service.js:12-53`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/shared/services/socket.service.js#L12-L53): Handshake authentication and cookie parsing logic.
- [`socket.service.js:55-87`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/shared/services/socket.service.js#L55-L87): Connection registry, in-memory `userSockets` mapping, and presence triggers.
- [`socket.service.js:115-159`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/shared/services/socket.service.js#L115-L159): `handlePresence()` method handling Postgres updates and mutual cache purges.
- [`messages.sockets.js:13-36`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/modules/messages/messages.sockets.js#L13-L36): `join_chats` room verification and subscription.
- [`socket.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src/app/socket.js): Frontend client singleton configured with `autoConnect: false`, `withCredentials: true`, and `transports: ['websocket']`.
