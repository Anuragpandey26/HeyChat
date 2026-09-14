# 1. System Architecture Diagram

This document details the high-level system architecture of HeyChat, showing how the React frontend, Express REST API, Socket.IO server, database layer, storage adapter, and internal messaging components interact based on the actual repository source code.

## Architecture Diagram

```mermaid
flowchart TB
    subgraph ClientLayer ["Client Layer (Browser)"]
        ReactApp["React 19 SPA (Vite)<br/><code>chat-app-frontend/src</code>"]
        ZustandStores["Zustand Stores<br/><code>features/*/store/</code>"]
        TweetNaCl["TweetNaCl Crypto Box<br/><code>shared/lib/crypto.js</code>"]
        AxiosClient["Axios API Client<br/><code>shared/lib/apiClient.js</code>"]
        SocketClient["Socket.io Client<br/><code>app/socket.js</code>"]

        ReactApp --> ZustandStores
        ZustandStores --> TweetNaCl
        ZustandStores --> AxiosClient
        ZustandStores --> SocketClient
    end

    subgraph BackendLayer ["Backend Application Server (Node.js ESM)"]
        ExpressApp["Express 5 REST API<br/><code>src/app.js</code>"]
        SocketServer["Socket.io Server<br/><code>shared/services/socket.service.js</code>"]
        EventBus["Node.js EventBus Singleton<br/><code>core/events/eventBus.js</code>"]
        QueueWorker["Job Queue Polling Worker<br/><code>shared/services/queue.service.js</code>"]
        CacheService["Cache Service<br/><code>shared/services/cache.service.js</code>"]
        StorageAdapter["Storage Adapter (Cloudinary/Mock)<br/><code>shared/adapters/storage/</code>"]
        PrismaClient["Prisma 7 Client Singleton<br/><code>core/database/prisma.singleton.js</code>"]

        ExpressApp --> PrismaClient
        ExpressApp --> CacheService
        ExpressApp --> StorageAdapter
        ExpressApp --> EventBus

        SocketServer --> PrismaClient
        SocketServer --> CacheService
        SocketServer --> EventBus

        EventBus --> SocketServer
        QueueWorker --> PrismaClient
    end

    subgraph ExternalServices ["External Infrastructure & Persistence"]
        PostgreSQL[("PostgreSQL Database (Supabase)<br/><code>prisma/schema.prisma</code><br/>- Users & Auth<br/>- Chats & Messages<br/>- Receipts & Polls<br/>- Statuses<br/>- 'Cache' Table<br/>- 'JobQueue' Table")]
        Cloudinary["Cloudinary CDN<br/><code>cloudinary v2 SDK</code><br/>- Images, Videos, Audio, Docs"]
    end

    %% Client to Server interactions
    AxiosClient -->|"HTTP/REST (Cookies & JSON)<br/>/api/auth, /api/chats, /api/messages, etc."| ExpressApp
    SocketClient <-->|"WebSocket Full-Duplex<br/>send_message, update_tick, presence, etc."| SocketServer

    %% Server to External interactions
    PrismaClient <-->|"pg.Pool / TCP Conn"| PostgreSQL
    StorageAdapter <-->|"HTTPS Upload/Delete Streams"| Cloudinary
```

## Component Reference Table

| Component | Source Path | Role & Responsibilities |
|---|---|---|
| **React Frontend** | [`chat-app-frontend/src`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src) | Single-page UI with React 19, TailwindCSS, Zustand state stores, and Lucide icons. |
| **TweetNaCl Crypto** | [`crypto.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src/shared/lib/crypto.js) | Client-side key generation, key wrapping (SHA-512 + secretbox), and 1-on-1 NaCl box encryption/decryption. |
| **Express API** | [`app.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/app.js) | Express 5 application mounting auth, user, chat, message, and status REST endpoints. |
| **Socket.IO Service** | [`socket.service.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/shared/services/socket.service.js) | Manages WebSocket connections, room distribution (`chat:{id}`), and online presence tracking in memory. |
| **Event Bus** | [`eventBus.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/core/events/eventBus.js) | Decoupled Node.js `EventEmitter` instance coordinating async notifications between services and socket rooms. |
| **Cache System** | [`cache.service.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/shared/services/cache.service.js) | PostgreSQL-backed key/value cache stored in the `Cache` table for chat lists and token blacklisting. |
| **Job Queue** | [`queue.service.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/shared/services/queue.service.js) | Polling background worker using `FOR UPDATE SKIP LOCKED` on the `JobQueue` table (e.g. for status purging). |
| **Storage Adapter** | [`CloudinaryAdapter.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/shared/adapters/storage/CloudinaryAdapter.js) | Streams multimedia files to Cloudinary and handles asset destruction. |
| **Database** | [`schema.prisma`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/prisma/schema.prisma) | PostgreSQL database accessed via Prisma client with connection pooling via `@prisma/adapter-pg`. |
