# API Design Overview

## API Services

| Service | Base URL | Purpose | Used By |
|---------|----------|---------|---------|
| **Chat API** | `/chat-api/v1` | Customer-facing | WhatsApp, Web Chat |
| **Backend API** | `/api/v1` | Staff-facing | Staff Portal, Admin |

---

## REST vs WebSocket

### Use REST For:

| Category | Examples | Why |
|----------|----------|-----|
| Authentication | Login, OTP, logout | One-time request-response |
| CRUD Operations | Create case, update user | Need confirmation |
| Fetch History | Conversation history, case list | One-time load |
| Reports | Dashboard stats, exports | Heavy data |
| Admin Settings | Categories, SLA config | Infrequent |

### Use WebSocket For:

| Category | Events | Why |
|----------|--------|-----|
| **Chat Messages** | `message:send`, `message:receive` | Real-time |
| **Notifications** | `notification:new` | Push instantly |
| **Typing Indicator** | `typing:start`, `typing:stop` | Real-time feedback |
| **Case Updates** | `case:statusChanged` | Live dashboard |
| **Queue Updates** | `queue:caseAdded` | Live queue stats |
| **SLA Alerts** | `sla:warning`, `sla:breach` | Instant alerts |

---

## WebSocket Events

```
    CLIENT (Staff Portal)  ◄────────────────────►  SERVER (Backend API)
                              Socket.io Connection

    FROM SERVER (Push):                FROM CLIENT (Send):
    • notification:new                 • message:send
    • case:statusChanged               • typing:start
    • case:newMessage                  • typing:stop
    • queue:caseAdded                  • notification:markRead
    • sla:warning
    • sla:breach
```

---

## Chat API Endpoints

### Auth Domain
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/auth/send-otp` | Send OTP |
| POST | `/auth/verify-otp` | Verify OTP |

### Chat Domain
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/chat/message` | Receive message |
| GET | `/chat/conversation/:sessionId` | Get history |
| POST | `/chat/handover` | Request human |

### Complaint Domain
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/complaints/:caseId/status` | Track status |
| POST | `/complaints/:caseId/reopen` | Reopen |
| POST | `/complaints/:caseId/withdraw` | Withdraw |

### Webhook Domain
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/webhook/whatsapp` | WhatsApp incoming |
| GET | `/webhook/whatsapp` | Verification |

---

## Backend API Endpoints

### Auth Domain
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/auth/login` | Staff login |
| POST | `/auth/logout` | Logout |
| POST | `/auth/refresh` | Refresh token |
| GET | `/auth/me` | Current user |

### Case Domain
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/cases` | List cases |
| GET | `/cases/:id` | Get case |
| POST | `/cases` | Create case |
| PATCH | `/cases/:id` | Update case |
| POST | `/cases/:id/pick` | Pick from queue |
| POST | `/cases/:id/resolve` | Resolve |
| POST | `/cases/:id/close` | Close |
| POST | `/cases/:id/reopen` | Reopen |
| POST | `/cases/:id/escalate` | Escalate |
| POST | `/cases/:id/de-escalate` | De-escalate |
| POST | `/cases/:id/reassign` | Reassign |
| POST | `/cases/:id/request-info` | Request info |
| GET | `/cases/:id/history` | Activity history |
| GET | `/cases/:id/sla` | SLA status |

### Conversation Domain
| Method | Type | Purpose |
|--------|------|---------|
| GET | REST | `/cases/:id/conversation` - Get history |
| WS | WebSocket | `message:send` - Staff reply |
| WS | WebSocket | `message:receive` - New message |
| POST | REST | `/cases/:id/conversation/note` - Internal note |

### Queue Domain
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/queues` | List queues |
| GET | `/queues/:id` | Queue details |
| GET | `/queues/:id/cases` | Cases in queue |
| GET | `/queues/my` | My queues |

### User Domain
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/users` | List users |
| GET | `/users/:id` | User details |
| POST | `/users` | Create user |
| PATCH | `/users/:id` | Update user |
| DELETE | `/users/:id` | Deactivate |
| POST | `/users/:id/queues` | Assign to queues |

### Notification Domain
| Method | Type | Purpose |
|--------|------|---------|
| GET | REST | `/notifications` - Get notifications |
| WS | WebSocket | `notification:new` - New notification |
| WS | WebSocket | `notification:markRead` - Mark read |
| GET | REST | `/notifications/templates` - List templates |
| POST | REST | `/notifications/templates` - Create |
| PATCH | REST | `/notifications/templates/:id` - Update |

### Report Domain
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/reports/dashboard` | Dashboard stats |
| GET | `/reports/sla` | SLA report |
| GET | `/reports/agent-performance` | Agent stats |
| GET | `/reports/category-wise` | Category breakdown |
| POST | `/reports/export` | Export CSV/Excel |

### Admin Domain
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/admin/categories` | List categories |
| POST | `/admin/categories` | Create |
| PATCH | `/admin/categories/:id` | Update |
| GET | `/admin/sla-config` | SLA configs |
| PATCH | `/admin/sla-config/:id` | Update SLA |
| GET | `/admin/settings` | System settings |
| PATCH | `/admin/settings` | Update settings |
| GET | `/admin/audit-logs` | Audit logs |

---

## AI Service Endpoints (Internal)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/ai/chat` | Process message |
| POST | `/ai/classify` | Classify category |
| GET | `/ai/knowledge/search` | Search KB |
| POST | `/ai/tools/execute` | Execute tool |

---

## Summary

| Service | REST | WebSocket |
|---------|------|-----------|
| Chat API | ~8 | ~4 |
| Backend API | ~35 | ~10 |
| AI Service | ~4 | - |
| **Total** | **~47** | **~14** |
