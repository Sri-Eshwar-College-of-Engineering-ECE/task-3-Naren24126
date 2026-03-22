# ⚡ HPTDB — High Performance Transactional Database

A fullstack application demonstrating design and optimization of a high-performance transactional database system.

## Architecture

```
hptdb/
├── backend/        # Node.js + Express + MongoDB
│   └── src/
│       ├── config/     # DB connection (connection pooling)
│       ├── models/     # Transaction, Account, QueryLog
│       ├── controllers/
│       ├── routes/
│       └── middleware/
└── frontend/       # React + Vite + Recharts
    └── src/
        ├── pages/      # Dashboard, Transactions, Accounts, Performance
        ├── components/
        └── api/
```

## Key Features

| Feature | Implementation |
|---|---|
| ACID Transactions | MongoDB sessions with snapshot isolation |
| Optimistic Locking | Version field on Account documents |
| Connection Pooling | maxPoolSize: 50, minPoolSize: 10 |
| Indexing | Compound indexes on hot query paths |
| In-Memory Cache | Hot account cache with 5s TTL |
| Bulk Insert | insertMany with unordered writes |
| Rate Limiting | 500 req/min per IP |
| Compression | gzip via `compression` middleware |
| Query Logging | Execution time tracking per operation |

## Setup

### Prerequisites
- Node.js 18+
- MongoDB running on `localhost:27017`

### Backend
```bash
cd backend
cp .env.example .env      # then fill in your secrets
npm install
npm run dev
# Runs on http://localhost:5000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:5173
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/health | Health check |
| GET | /api/transactions | List with filters & pagination |
| POST | /api/transactions | Create & commit transaction |
| POST | /api/transactions/:id/rollback | Rollback a committed transaction |
| POST | /api/transactions/bulk/insert | Bulk load test |
| GET | /api/accounts | List accounts |
| POST | /api/accounts | Create account |
| POST | /api/accounts/seed/init | Seed 10 test accounts |
| GET | /api/analytics/stats | Aggregated stats |
| GET | /api/analytics/indexes | Index metadata |
| GET | /api/analytics/query-performance | Query execution logs |

## Quick Start

1. Start MongoDB
2. Start backend: `cd backend && npm run dev`
3. Start frontend: `cd frontend && npm run dev`
4. Open http://localhost:5173
5. Click **Seed Accounts** on Dashboard
6. Run a **Bulk Insert** to generate test data
7. Explore Transactions, Accounts, and Performance tabs
