# Component Overview

## Services Summary

| Service | Tech | Port | Purpose |
|---------|------|------|---------|
| **Chat API** | Node.js/Express | 3001 | Customer-facing, handles chat channels |
| **AI Service** | Python/FastAPI | 8000 | LLM, RAG, Tool execution |
| **Backend API** | Node.js/Express | 3000 | Staff portal, case management |
| **Frontend** | React/Vite | 5173 | Single app for all staff roles |

---

## Chat API Modules

| Module | Responsibility |
|--------|----------------|
| **Channel Adapters** | Convert channel-specific format to common format |
| **Message Handler** | Process incoming messages |
| **Auth Module** | OTP-based customer authentication |
| **Conversation Manager** | Store and retrieve conversation history |
| **AI Client** | Call AI Service for responses |

---

## AI Service Modules

| Module | Responsibility |
|--------|----------------|
| **LLM Client** | Connect to AWS Bedrock |
| **RAG Engine** | Knowledge base search |
| **Tool Executor** | Execute tools (get_loan_status, create_complaint, etc.) |
| **Synoriq Client** | Fetch data from Synoriq APIs |

---

## Backend API Modules

| Module | Responsibility |
|--------|----------------|
| **Case Module** | CRUD operations, status management |
| **SLA Module** | Calculate deadlines, track breaches |
| **User Module** | Staff management, roles, permissions |
| **Queue Module** | Queue management, assignment |
| **Escalation Module** | Manual and auto escalation |
| **Notification Module** | Email, SMS notifications |
| **Report Module** | Dashboards, exports |
| **Audit Module** | Log all actions |

---

## Frontend Modules

| Module | Responsibility |
|--------|----------------|
| **Auth** | Login, session management |
| **Dashboard** | Role-specific dashboards |
| **Case View** | Case details, conversation, actions |
| **Queue View** | Queue list, case picking |
| **Reports** | Charts, tables, exports |
| **Admin Panel** | Settings, user management, categories |
