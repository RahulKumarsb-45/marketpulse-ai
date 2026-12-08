# PostgreSQL Production Deployment Guide

**ORM:** Prisma (`backend/prisma/schema.prisma`)  
**Migrations Directory:** `backend/prisma/migrations/` (6 additive migrations through `sec06_token_version`)

---

## 1. Connection String & Pooling
- **Required Format:**
  ```text
  postgresql://<user>:<password>@<host>:5432/<database>?schema=public&sslmode=require&connection_limit=10
  ```
- **Pooling:** Set `connection_limit` based on your PostgreSQL plan's max connections (e.g., `10` for a single Render instance, or use PgBouncer transaction pooling with `?pgbouncer=true&connection_limit=10` if scaling).

---

## 2. Safe Migration Deployment Process
Run migrations **only** with `migrate deploy` (never `migrate dev` or `migrate reset` in production):

```bash
cd backend
npx prisma migrate deploy
```

1. Take a pre-migration database snapshot/backup.
2. Run `npx prisma migrate status` to inspect pending migrations.
3. Run `npx prisma migrate deploy` to apply pending migrations cleanly without data loss.

---

## 3. Backup & Restore Strategy
- **Automated Backups:** Enable daily automated snapshots + Point-in-Time Recovery (PITR) / WAL archiving on your managed PostgreSQL provider.
- **Manual Pre-Release Backup:**
  ```bash
  pg_dump --format=custom --no-owner --no-privileges "$DATABASE_URL" -f marketpulse_backup_$(date +%Y%m%d_%H%M%S).dump
  ```
- **Restore Procedure:**
  ```bash
  pg_restore --clean --if-exists --no-owner --no-privileges -d "$DATABASE_URL" marketpulse_backup_YYYYMMDD_HHMMSS.dump
  ```
- Verify restore integrity by running `npx prisma migrate status` and checking row counts on `User`, `Workspace`, `Campaign`, and `Experiment`.
