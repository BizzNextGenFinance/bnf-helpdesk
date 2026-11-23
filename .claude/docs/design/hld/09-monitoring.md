# Monitoring & Error Tracking

## Monitoring Strategy

| Layer | Tool | Purpose | MVP? |
|-------|------|---------|------|
| **Error Tracking** | Sentry | Crash reports, stack traces | Yes |
| **Application Logs** | Console → CloudWatch | Request logs, debug | Console for MVP |
| **Infrastructure** | CloudWatch | CPU, memory, ECS metrics | Later |

---

## Sentry Integration

Sentry provides real-time error tracking across all services.

```
                              ┌─────────────────┐
                              │     SENTRY      │
                              │                 │
                              │ • Error tracking│
                              │ • Stack traces  │
                              │ • User context  │
                              │ • Release track │
                              │ • Alerts        │
                              └────────┬────────┘
                                       │
           ┌───────────────────────────┼───────────────────────────┐
           │                           │                           │
           ▼                           ▼                           ▼
    ┌─────────────┐            ┌─────────────┐            ┌─────────────┐
    │  Frontend   │            │  Backend    │            │ AI Service  │
    │  (React)    │            │  (Express)  │            │  (FastAPI)  │
    │             │            │             │            │             │
    │ @sentry/    │            │ @sentry/    │            │ sentry-sdk  │
    │ react       │            │ node        │            │ [fastapi]   │
    └─────────────┘            └─────────────┘            └─────────────┘
```

---

## Sentry Integration Points

| Service | Package | Notes |
|---------|---------|-------|
| Frontend (React) | @sentry/react | Browser error tracking |
| Chat API (Express) | @sentry/node | API error tracking |
| Backend API (Express) | @sentry/node | API error tracking |
| AI Service (FastAPI) | sentry-sdk[fastapi] | Python error tracking |

---

## What Sentry Captures

| Data | Description |
|------|-------------|
| **Errors** | Unhandled exceptions with full stack trace |
| **User Context** | Which user encountered the error |
| **Request Data** | URL, headers, body (sanitized) |
| **Breadcrumbs** | Events leading to error |
| **Environment** | Production, staging, development |
| **Release** | Which version had the issue |

---

## MVP Monitoring Checklist

| Item | Tool | MVP? |
|------|------|------|
| Error tracking | Sentry | ✅ Yes |
| Application logs | Console.log | ✅ Yes (basic) |
| Centralized logs | CloudWatch | ❌ Later |
| Infrastructure metrics | CloudWatch | ❌ Later |
| Alerting | Sentry alerts | ✅ Yes |
| APM (performance) | Sentry | ✅ Yes (basic) |

---

## Logging Standards

### Log Levels

| Level | Use |
|-------|-----|
| `error` | Errors that need attention |
| `warn` | Warning situations |
| `info` | Important events (case created, etc.) |
| `debug` | Development debugging |

### Log Format

```json
{
  "timestamp": "2026-11-20T10:30:00Z",
  "level": "info",
  "service": "backend-api",
  "message": "Case created",
  "data": {
    "caseId": "BNF-2026-12345",
    "userId": "user-123"
  }
}
```

---

## Alerts (Sentry)

| Alert | Trigger | Action |
|-------|---------|--------|
| New error | First occurrence | Slack notification |
| High frequency | 10+ in 1 hour | Email + Slack |
| Critical | Unhandled crash | Immediate page |
