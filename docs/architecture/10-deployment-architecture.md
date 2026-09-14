# 10. Deployment & Infrastructure Architecture Diagram

This document visualizes the runtime infrastructure and deployment topology of HeyChat, based directly on the application configuration and environment variables.

## Deployment Topology

```mermaid
flowchart TB
    subgraph ClientDevices ["Client Tier"]
        DesktopBrowser["Desktop Web Browser<br/>(Chrome / Safari / Edge / Firefox)"]
        MobileBrowser["Mobile Web Browser<br/>(iOS Safari / Android Chrome)"]
    end

    subgraph CDNFrontend ["Frontend Hosting Tier"]
        ViteHost["Frontend Static Host (Vercel / Netlify / Vite Server)<br/>- React 19 Bundle (SPA)<br/>- TailwindCSS Stylesheet<br/>- Lucide Icons Assets<br/><code>VITE_API_URL</code> & <code>VITE_SOCKET_URL</code>"]
    end

    subgraph AppServerTier ["Backend Compute Tier (Node.js ESM)"]
        subgraph ServerInstance ["Single Server Instance / Container (e.g. Render / Railway / VM)"]
            ExpressProcess["Express 5 HTTP Server<br/>Port: 3000 (<code>PORT</code>)"]
            SocketIOServer["Socket.io WebSocket Server<br/>(In-Memory userSockets Map)"]
            QueueRunner["Job Queue Polling Worker<br/>(Polls PostgreSQL every 5s)"]
            EventBusProc["Internal EventEmitter<br/>(In-process pub/sub)"]

            ExpressProcess --- SocketIOServer
            ExpressProcess --- QueueRunner
            ExpressProcess --- EventBusProc
        end
    end

    subgraph DatabaseTier ["Database Tier (Supabase AWS ap-southeast-1)"]
        PgBouncer["Supabase Transaction Pooler (PgBouncer)<br/>Host: <code>aws-1-ap-southeast-1.pooler.supabase.com</code><br/>Port: <code>6543</code> (<code>DATABASE_URL</code>)"]
        DirectPostgres["Direct PostgreSQL Instance<br/>Port: <code>5432</code> (<code>DIRECT_URL</code>)<br/>- Relational Tables<br/>- In-DB Cache Table<br/>- In-DB JobQueue Table<br/>- pg_trgm Extension (FTS)"]

        PgBouncer --> DirectPostgres
    end

    subgraph MediaStorageTier ["Media Storage Tier (Cloudinary CDN)"]
        CloudinaryCDN["Cloudinary Cloud Media Service<br/>Cloud: <code>drsrnw6mg</code><br/>- /images/ (Avatars, Chat Photos)<br/>- /videos/ (Chat Videos)<br/>- /audios/ (Voice Notes)<br/>- /docs/ (PDFs)<br/>- /status_images/ (24h Statuses)"]
    end

    %% Network Connections
    DesktopBrowser -->|"HTTPS (Static Assets)"| ViteHost
    MobileBrowser -->|"HTTPS (Static Assets)"| ViteHost

    DesktopBrowser <-->|"HTTPS REST / HTTPOnly Cookies"| ExpressProcess
    MobileBrowser <-->|"HTTPS REST / HTTPOnly Cookies"| ExpressProcess

    DesktopBrowser <-->|"WSS (WebSocket Full-Duplex)"| SocketIOServer
    MobileBrowser <-->|"WSS (WebSocket Full-Duplex)"| SocketIOServer

    ExpressProcess <-->|"Prisma Client via @prisma/adapter-pg (TCP 6543)"| PgBouncer
    QueueRunner <-->|"SQL Polling queries (TCP 6543)"| PgBouncer

    ExpressProcess <-->|"Multer Memory Stream (HTTPS)"| CloudinaryCDN
    DesktopBrowser -.->|"Direct CDN Asset Load (HTTPS)"| CloudinaryCDN
    MobileBrowser -.->|"Direct CDN Asset Load (HTTPS)"| CloudinaryCDN
```

## Infrastructure Environment Configurations

| Environment Variable | Target Service | Function |
|---|---|---|
| `PORT` | Node.js Express | Local server listening port (Default: `3000`). |
| `DATABASE_URL` | Supabase PgBouncer | PostgreSQL connection pooler URI on port `6543` with `?pgbouncer=true` ([`env.config.js:9`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/core/config/env.config.js#L9)). |
| `DIRECT_URL` | Direct PostgreSQL | Direct database connection URI on port `5432` for Prisma migrations ([`env.config.js:10`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/core/config/env.config.js#L10)). |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary Storage | Cloudinary bucket identifier (`drsrnw6mg`) ([`env.config.js:20`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/core/config/env.config.js#L20)). |
| `CLOUDINARY_API_KEY` | Cloudinary Storage | API key for authenticated media uploads ([`env.config.js:21`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/core/config/env.config.js#L21)). |
| `CLOUDINARY_API_SECRET` | Cloudinary Storage | API secret for authenticated asset management ([`env.config.js:22`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/core/config/env.config.js#L22)). |
| `FRONTEND_URL` | CORS Configuration | Whitelisted production origin for cross-origin credentials ([`env.config.js:23`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/core/config/env.config.js#L23)). |
| `VITE_API_URL` | Client Axios | Base REST API endpoint (`http://localhost:3000/api` in dev) ([`apiClient.js:3`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src/shared/lib/apiClient.js#L3)). |
| `VITE_SOCKET_URL` | Client Socket.IO | Base WebSocket endpoint (`http://localhost:3000` in dev) ([`socket.js:3`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src/app/socket.js#L3)). |
