# 2. Backend Architecture Diagram

This document maps the layered backend architecture of HeyChat, detailing both the HTTP REST request pipeline and the real-time Socket.IO event processing pipeline.

## Layered Backend Flow

```mermaid
flowchart TB
    subgraph Clients ["Clients (Browser Instances)"]
        HTTPClient["HTTP Client (Axios)"]
        WSClient1["Socket Client (Sender)"]
        WSClient2["Socket Client (Recipient)"]
    end

    subgraph HTTPPipeline ["HTTP REST Pipeline"]
        direction TB
        AppRouter["App Entry & Route Dispatcher<br/><code>src/app.js</code>"]
        
        subgraph Middlewares ["Shared Middlewares"]
            AuthGuard["authGuard.js"]
            ValidateReq["validateRequest.js (Zod)"]
            RateLimit["rateLimiter.js"]
            UploadMid["uploadMiddleware.js (Multer)"]
        end

        subgraph Routes ["Route Layer (src/modules/*/*.routes.js)"]
            AuthRoutes["auth.routes.js"]
            ChatsRoutes["chats.routes.js"]
            MessagesRoutes["messages.routes.js"]
            UsersRoutes["users.routes.js"]
            StatusRoutes["status.routes.js"]
        end

        subgraph Controllers ["Controller Layer (src/modules/*/*.controller.js)"]
            AuthController["AuthController.js"]
            ChatsController["ChatsController.js"]
            MessagesController["MessagesController.js"]
            UsersController["UsersController.js"]
            StatusController["StatusController.js"]
        end
    end

    subgraph ServiceLayer ["Service Layer (src/modules/*/*.service.js)"]
        AuthService["AuthService.js"]
        ChatsService["ChatsService.js"]
        MessagesService["MessagesService.js"]
        UsersService["UsersService.js"]
        StatusService["StatusService.js"]
        FTSService["fts.service.js"]
        CacheService["cache.service.js"]
    end

    subgraph SocketPipeline ["WebSocket Real-Time Pipeline"]
        SocketService["SocketService (Singleton)<br/><code>shared/services/socket.service.js</code>"]
        SocketAuth["Socket Auth Middleware<br/><code>socket.service.js:34</code>"]
        UserSocketsMap["In-Memory userSockets Map<br/><code>Map<userId, Set<socketId>></code>"]
        
        SocketHandlers["Message Sockets Handlers<br/><code>modules/messages/messages.sockets.js</code><br/>- send_message<br/>- update_tick<br/>- read_conversation<br/>- typing_start / stop<br/>- edit_message<br/>- delete_message<br/>- send_reaction<br/>- cast_vote"]
    end

    subgraph EventLayer ["Internal Event Bus"]
        EventBus["EventEmitter Singleton<br/><code>core/events/eventBus.js</code><br/>- TICK_UPDATED<br/>- MESSAGE_DELETED<br/>- CHAT_DELETED<br/>- CHAT_CREATED<br/>- USER_PROFILE_UPDATED"]
    end

    subgraph DataAccess ["Data Layer"]
        Prisma["Prisma ORM Singleton<br/><code>core/database/prisma.singleton.js</code>"]
        Postgres[("PostgreSQL Database")]
        Storage["StorageFactory / CloudinaryAdapter<br/><code>shared/adapters/storage/</code>"]
    end

    %% HTTP Flow
    HTTPClient --> AppRouter
    AppRouter --> Middlewares
    Middlewares --> Routes
    Routes --> Controllers
    Controllers --> ServiceLayer

    %% Socket Flow
    WSClient1 <-->|"WebSocket Conn"| SocketService
    SocketService --> SocketAuth
    SocketAuth --> UserSocketsMap
    SocketService --> SocketHandlers
    SocketHandlers --> MessagesService
    SocketHandlers --> ServiceLayer

    %% Services to Data Layer
    ServiceLayer --> Prisma
    ServiceLayer --> Storage
    ServiceLayer --> CacheService
    CacheService --> Prisma
    Prisma <--> Postgres

    %% Internal Event Bus Flow
    ServiceLayer -.->|"emit()"| EventBus
    SocketHandlers -.->|"emit()"| EventBus
    EventBus -.->|"on(EVENT)"| SocketService
    SocketService -->|"Broadcast to Rooms (chat:id)"| WSClient2
```

## Layer Mapping

| Layer | Files | Responsibilities |
|---|---|---|
| **Entry & Middlewares** | [`app.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/app.js), [`authGuard.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/shared/middlewares/authGuard.js), [`validateRequest.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/shared/middlewares/validateRequest.js) | Request logging, cookie parsing, CORS, JWT authentication with cache blacklist checks, Zod validation, and rate limiting. |
| **Routes** | `src/modules/*/*.routes.js` | Maps REST endpoints to corresponding controller functions with path-specific middleware chains. |
| **Controllers** | `src/modules/*/*.controller.js` | Unpacks `req.body`, `req.params`, `req.user`, sets HTTPOnly cookies, delegates business logic to services, and formats JSON responses. |
| **Services** | `src/modules/*/*.service.js` | Core business logic, transaction boundaries, hashing, cache invalidation, media processing, and event emission. |
| **Socket Service** | [`socket.service.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/shared/services/socket.service.js) | Socket server initialization, JWT handshake parsing, in-memory connection map maintenance, presence lifecycle, and event bus subscriptions. |
| **Socket Handlers** | [`messages.sockets.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/modules/messages/messages.sockets.js) | Handles incoming events (`send_message`, `update_tick`, `read_conversation`, `typing_start`), validates membership, updates DB, and broadcasts updates. |
| **Event Bus** | [`eventBus.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/core/events/eventBus.js) | Node.js process-level decoupled event bus for triggering socket room broadcasts from asynchronous service methods. |
| **Persistence** | [`prisma.singleton.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/core/database/prisma.singleton.js) | Prisma 7 Client configured with `@prisma/adapter-pg` connection pool. |
