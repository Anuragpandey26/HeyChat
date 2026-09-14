# 3. Authentication & Authorization Flow Diagram

This document details the authentication and authorization lifecycle in HeyChat, showing login, dual-token generation, HTTPOnly cookie storage, authenticated API calls via `authGuard`, and silent token refresh.

## Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Browser
    participant Store as useAuthStore.js
    participant APIClient as apiClient.js (Axios)
    participant AuthCtrl as AuthController.js
    participant AuthSvc as AuthService.js
    participant DB as PostgreSQL (Prisma)
    participant Cache as PostgreSQL (Cache Table)
    participant AuthGuard as authGuard.js

    %% 1. LOGIN
    rect rgb(240, 248, 255)
    Note over User, DB: 1. User Login & Token Generation
    User->>Store: Enter email & password
    Store->>APIClient: POST /api/auth/login { email, password }
    APIClient->>AuthCtrl: Request routed to AuthController.login()
    AuthCtrl->>AuthSvc: login(email, password)
    AuthSvc->>DB: prisma.user.findUnique({ where: { email } })
    DB-->>AuthSvc: Return user record (with passwordHash)
    AuthSvc->>AuthSvc: bcrypt.compare(password, passwordHash)
    AuthSvc->>AuthSvc: generateTokens(userId)
    Note over AuthSvc: Signs 15m Access Token (JWT)<br/>Generates 40-byte random Refresh Token<br/>Computes SHA-256 hash of Refresh Token
    AuthSvc->>DB: prisma.refreshToken.create({ tokenHash, expiresAt: 7d })
    AuthSvc-->>AuthCtrl: { user, accessToken, refreshToken }
    AuthCtrl->>AuthCtrl: setTokenCookies(res, accessToken, refreshToken)
    Note over AuthCtrl: Sets HTTPOnly Cookies:<br/>- accessToken (15m)<br/>- refreshToken (7d)
    AuthCtrl-->>APIClient: HTTP 200 OK + { status: 'success', data: { user, accessToken } }
    APIClient-->>Store: User profile & wrapped keys loaded
    Store->>User: Set authenticated = true & connect socket
    end

    %% 2. PROTECTED REQUEST
    rect rgb(245, 255, 245)
    Note over User, DB: 2. Protected API Request & authGuard Validation
    User->>APIClient: Fetch data (e.g. GET /api/chats)
    APIClient->>AuthGuard: GET /api/chats (Browser sends HTTPOnly cookies)
    AuthGuard->>AuthGuard: Extract accessToken from cookie (or Bearer header)
    AuthGuard->>AuthGuard: verifyAccessToken(token) [Checks JWT signature & exp]
    AuthGuard->>Cache: cacheService.get(`blacklist:${token}`)
    Cache-->>AuthGuard: null (token is not blacklisted)
    AuthGuard->>DB: prisma.user.findUnique({ where: { id: decoded.sub } })
    DB-->>AuthGuard: User profile
    AuthGuard->>AuthGuard: Attach req.user = user
    AuthGuard->>AuthCtrl: next() -> Proceed to Controller
    AuthCtrl-->>User: HTTP 200 OK (Protected Data)
    end

    %% 3. SILENT REFRESH
    rect rgb(255, 250, 240)
    Note over User, DB: 3. Token Expiry & Silent Refresh (Axios Interceptor)
    User->>APIClient: GET /api/messages/123
    APIClient->>AuthGuard: Request with expired accessToken cookie
    AuthGuard->>AuthGuard: verifyAccessToken(token) -> throws ExpiredError
    AuthGuard-->>APIClient: HTTP 401 Unauthorized
    Note over APIClient: apiClient.interceptors.response catches 401<br/>Enqueues failed request in failedQueue<br/>Flags isRefreshing = true
    APIClient->>AuthCtrl: POST /api/auth/refresh (Sends refreshToken cookie)
    AuthCtrl->>AuthSvc: refresh(refreshToken)
    AuthSvc->>AuthSvc: Compute SHA-256 hash of refreshToken
    AuthSvc->>DB: prisma.refreshToken.findFirst({ where: { tokenHash, gt: now } })
    DB-->>AuthSvc: Stored token found
    AuthSvc->>DB: prisma.refreshToken.delete({ where: { id } }) [Rotation]
    AuthSvc->>AuthSvc: generateTokens(userId) [New pair]
    AuthSvc->>DB: prisma.refreshToken.create([New hashed token])
    AuthSvc-->>AuthCtrl: New { accessToken, refreshToken }
    AuthCtrl->>AuthCtrl: setTokenCookies(res, newAccessToken, newRefreshToken)
    AuthCtrl-->>APIClient: HTTP 200 OK + { accessToken }
    Note over APIClient: Replays original GET /api/messages/123<br/>Flushes failedQueue
    APIClient-->>User: HTTP 200 OK
    end

    %% 4. LOGOUT
    rect rgb(255, 240, 245)
    Note over User, DB: 4. Logout & Blacklisting
    User->>APIClient: POST /api/auth/logout
    APIClient->>AuthCtrl: logout()
    AuthCtrl->>AuthSvc: logout(accessToken, refreshToken)
    AuthSvc->>DB: prisma.refreshToken.deleteMany({ where: { tokenHash } })
    AuthSvc->>Cache: cacheService.set(`blacklist:${accessToken}`, true, remainingTtl)
    AuthCtrl->>AuthCtrl: clearTokenCookies(res)
    AuthCtrl-->>APIClient: HTTP 200 OK (Logged out)
    Store->>User: Purge sessionStorage keys & disconnect socket
    end
```

## Source References

- [`auth.controller.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/modules/auth/auth.controller.js): Cookie configuration (`httpOnly`, `sameSite`, `maxAge`), login, refresh, and logout handlers.
- [`auth.service.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/modules/auth/auth.service.js): Bcrypt password comparison, crypto SHA-256 token hashing, token rotation, and JWT issuance.
- [`authGuard.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-backend/src/shared/middlewares/authGuard.js): Express middleware verifying JWT tokens, checking the PostgreSQL `blacklist` table, and loading `req.user`.
- [`apiClient.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src/shared/lib/apiClient.js): Axios response interceptor managing the `failedQueue` and executing automated silent token refresh upon `401 Unauthorized`.
- [`useAuthStore.js`](file:///c:/Users/aN/Desktop/CHATAPP/chat-app-frontend/src/features/auth/store/useAuthStore.js): Client-side session initializer and state manager.
