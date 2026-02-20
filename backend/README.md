# Habit Tracker API

REST API for tracking daily habits with backend-side streak and consistency computation.

This project focuses on backend correctness instead of UI.  
The API guarantees deterministic behavior through database constraints and idempotent operations.

It was built to practice real backend concerns:

- state derived from historical data (streaks)
- idempotent write operations
- validation and error boundaries
- persistence integrity enforced by the database

---

## Tech Stack

- Node.js
- Express
- SQLite (better-sqlite3)

No ORM by design to keep data invariants explicit and visible.

---

## Running locally

```bash
npm install
npm run dev
```

Server runs at:

```
http://localhost:3000
```

---

## Data Model

### Table: habitos

| field        | type       | description |
| ------------ | ---------- | ----------- |
| id           | INTEGER PK | identifier  |
| nome         | TEXT       | habit name  |
| data_criacao | TEXT       | timestamp   |

### Table: habito_checks

| field        | type              | description |
| ------------ | ----------------- | ----------- |
| id           | INTEGER PK        |             |
| id_habito    | INTEGER FK        |             |
| dia          | TEXT (YYYY-MM-DD) | civil day   |
| data_criacao | TEXT              | timestamp   |

### Database Guarantees

- `UNIQUE(id_habito, dia)` prevents duplicate check-ins
- `ON DELETE CASCADE` keeps relational integrity
- Dates stored as civil day instead of timestamp

---

## Endpoints

### Health

```bash
curl http://localhost:3000/health
```

---

### Create habit

```bash
curl -X POST http://localhost:3000/habitos \
  -H "Content-Type: application/json" \
  -d '{"nome":"Ler"}'
```

Response: `201`

---

### List habits

```bash
curl http://localhost:3000/habitos
```

---

### Delete habit

```bash
curl -i -X DELETE http://localhost:3000/habitos/1
```

Response: `204`

---

### Check today

```bash
curl -i -X POST http://localhost:3000/habitos/1/check \
  -H "Content-Type: application/json" \
  -d '{}'
```

Response: `201` or `204` if already checked

---

### Check specific day

```bash
curl -i -X POST http://localhost:3000/habitos/1/check \
  -H "Content-Type: application/json" \
  -d '{"dia":"2026-02-18"}'
```

---

### Uncheck day

```bash
curl -i -X DELETE "http://localhost:3000/habitos/1/check?dia=2026-02-18"
```

Response: `204` (idempotent)

---

### Stats

```bash
curl "http://localhost:3000/habitos/1/stats?dias=30"
```

Example response:

```json
{
  "diasConsistencia": 30,
  "checksPeriodo": 12,
  "consistencia": 0.4,
  "streakAtual": 3,
  "melhorStreak": 7
}
```

---

## Backend Guarantees

### Idempotency

Duplicate check-ins do not change system state.  
The database constraint `UNIQUE(id_habito, dia)` acts as the source of truth.

### Derived State

Streaks and consistency are computed on demand from historical records instead of stored counters.

### Day-level Time Modeling

Dates are stored as civil days (`YYYY-MM-DD`) to avoid timezone drift and off-by-one errors.

### Database as Validator

Relational constraints enforce correctness instead of relying on application flags.

---

## Error Handling

Errors are centralized in a global middleware.

| status | meaning            |
| ------ | ------------------ |
| 400    | validation error   |
| 404    | resource not found |
| 500    | unexpected failure |

---

## Design Choices

**SQLite**  
Zero-setup persistence with deterministic local reproduction.

**No ORM**  
Explicit queries to keep invariants visible and controlled.

**Derived metrics instead of stored counters**  
Prevents corruption after partial failures.

**Idempotent writes**  
Repeated requests converge to the same final state.

---

## Possible Extensions

- authentication
- multiple users
- weekly goals
- monthly reports
- frontend client
