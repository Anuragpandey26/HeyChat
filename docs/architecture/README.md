# HeyChat Architecture & System Design Index

This directory contains the permanent, modular architecture documentation and visual diagrams for HeyChat. Each file is dedicated to a single architectural domain with complete Mermaid diagrams, sequence traces, data contracts, and source code references.

---

## Architecture Documents Directory

| Document | Topic | Description |
|---|---|---|
| [**01. System Architecture**](01-system-architecture.md) | High-Level Overview | Overall topology of React 19, Express 5, Socket.IO, PostgreSQL, Cloudinary, in-DB Cache, and JobQueue. |
| [**02. Backend Architecture**](02-backend-architecture.md) | Layered Pipeline | Mapping of HTTP REST pipeline and Socket.IO real-time event pipeline through controllers, services, EventBus, and Prisma. |
| [**03. Authentication Flow**](03-authentication-flow.md) | Auth Lifecycle | User login, dual-token rotation (15m access / 7d refresh), HTTPOnly cookies, `authGuard` validation, and Axios silent refresh. |
| [**04. Send Message Sequence**](04-send-message-sequence.md) | Message Dispatch | TweetNaCl client encryption, socket validation, atomic Prisma transactions, cache invalidation, and recipient room broadcast. |
| [**05. WebSocket Connection Flow**](05-websocket-connection-flow.md) | Connection Lifecycle | Handshake token extraction, in-memory `userSockets` tracking, room joining with DB verification, and disconnect handling. |
| [**06. Read Receipt Flow**](06-read-receipt-flow.md) | Receipt Transitions | Bulk `read_conversation` loops, single-message `update_tick`, EventBus relays, and UI tick state progression (`SENT` $\rightarrow$ `DELIVERED` $\rightarrow$ `SEEN`). |
| [**07. Presence Flow**](07-presence-flow.md) | Online/Offline State | Connect/disconnect triggers, `isOnline` & `lastSeen` database updates, room broadcasts, and multi-tab socket tracking. |
| [**08. Database ER Diagram**](08-database-er-diagram.md) | Data Schema | Complete Entity-Relationship model of all 16 Prisma models with fields, primary/foreign keys, and cardinalities. |
| [**09. Message Lifecycle**](09-message-lifecycle.md) | State Machine | Status transitions, message edits, "Delete for Me" (client `localStorage` & `clearedAt`), and 30-minute "Delete for Everyone". |
| [**10. Deployment Architecture**](10-deployment-architecture.md) | Hosting Topology | Physical runtime deployment connecting browser clients, Node.js server, Supabase PostgreSQL pooler, and Cloudinary CDN. |

---

## Master Consolidated File

For single-document offline review or export, the consolidated master document is available at:
- [`c:\Users\aN\Desktop\CHATAPP\ARCHITECTURE.md`](file:///c:/Users/aN/Desktop/CHATAPP/ARCHITECTURE.md)
