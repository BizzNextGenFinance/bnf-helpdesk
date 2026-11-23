# BNF Helpdesk

AI-First Customer Service & Complaint Management Platform for Business NextGen Finance (BNF).

## Tech Stack

- **Backend:** Node.js + Express + TypeScript + Sequelize
- **AI Engine:** Python + FastAPI + LangChain + AWS Bedrock
- **Frontend:** React + Vite + TypeScript + Tailwind
- **Database:** PostgreSQL
- **Cache/Queue:** Redis + BullMQ
- **Real-time:** Socket.io

## Prerequisites

- Node.js >= 18
- Python >= 3.11
- Docker & Docker Compose
- Git

## Quick Start

### 1. Start Databases

```bash
# Start PostgreSQL and Redis
npm run docker:dev
```

### 2. Install Dependencies

```bash
# Install all dependencies
npm run install:all

# Or manually:
cd backend && npm install
cd ../frontend && npm install
cd ../ai-engine && pip install -r requirements.txt
```

### 3. Setup Environment

```bash
# Backend
cp backend/.env.example backend/.env

# AI Engine
cp ai-engine/.env.example ai-engine/.env
```

### 4. Run Development Servers

```bash
# Run backend and frontend together
npm run dev

# Or run individually:
npm run dev:backend  # http://localhost:3000
npm run dev:frontend # http://localhost:5173
npm run dev:ai       # http://localhost:8000
```

## Project Structure

```
bnf-helpdesk/
├── backend/           # Node.js + Express API
│   ├── src/
│   │   ├── config/    # Environment, database, logger
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── models/
│   │   ├── interfaces/
│   │   ├── middlewares/
│   │   ├── routes/
│   │   ├── events/
│   │   └── utils/
│   └── tests/
├── ai-engine/         # Python + FastAPI
│   ├── app/
│   │   ├── api/
│   │   ├── services/
│   │   ├── prompts/
│   │   └── core/
│   └── tests/
├── frontend/          # React + Vite
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── hooks/
│       ├── services/
│       └── store/
└── docker-compose.yml
```

## API Endpoints

### Backend (Port 3000)

- `GET /health` - Health check with DB/Redis status
- `GET /live` - Liveness probe
- `GET /ready` - Readiness probe
- `GET /api/v1` - API info

### AI Engine (Port 8000)

- `GET /api/v1/health` - Health check
- `POST /api/v1/chat` - Process chat message
- `POST /api/v1/chat/classify` - Classify intent

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Run backend + frontend |
| `npm run docker:dev` | Start PostgreSQL + Redis |
| `npm run docker:down` | Stop containers |
| `npm run lint` | Lint all projects |
| `npm run build` | Build all projects |
| `npm run test` | Run tests |

## Documentation

- Design docs: `.claude/docs/design/`
- Implementation roadmap: `.claude/docs/implementation/00-roadmap.md`
