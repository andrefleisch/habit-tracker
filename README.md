# Habit Tracker (Fullstack)

Fullstack habit tracker where streak and consistency are **derived from historical events instead of stored counters**.

The goal of this project is to demonstrate backend data correctness and predictable state behavior rather than UI complexity.

---

## Tech Stack

**Backend**

* Node.js
* Express
* SQLite (better-sqlite3)

**Frontend**

* React
* TypeScript
* Vite

---

## Core Idea

The system never stores streak values.

Instead, the backend derives:

* current streak
* best streak
* consistency in a time window

directly from the history of check-ins.

This prevents corruption after:

* duplicated requests
* partial failures
* concurrent calls

The database acts as the source of truth using constraints.

---

## Features

* Create habits
* Check/uncheck any day
* Consistency over N days
* Current streak
* Best streak
* Idempotent operations

---

## Running locally

### 1. Backend

```bash
cd backend
npm install
npm run dev
```

Server runs at:

```
http://localhost:3000
```

---

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at:

```
http://localhost:5173
```

---

## API details

See backend documentation:

`backend/README.md`

---

## Design Decisions

* streak is computed, not stored
* operations are idempotent
* database constraints guarantee correctness
* frontend is reactive and state-driven

---

## Possible extensions

* authentication
* multi-user support
* weekly/monthly reports
* notifications
