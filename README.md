# ARA | أرى — Pharmaceutical Inventory Visibility Platform

> Real-time, permission-based inventory visibility for the Saudi pharmaceutical market.

## Architecture

```
ara-platform/
├── ara-api/          Node.js + Express + TypeScript (Backend)
├── ara-web/          React 18 + Vite + TypeScript + Tailwind (Web)
├── ara-mobile/       React Native + Expo Router (iOS + Android)
└── database/
    └── migrations/   Supabase SQL — run in order
        ├── 001_schema.sql    All table definitions
        ├── 002_rls.sql       Row Level Security policies
        ├── 003_triggers.sql  Stale flag + auto-update triggers
        └── 004_seed.sql      Test data (3 companies, 30 products, 3 customers)
```

## Quick Start

### 1. Set up Supabase

1. Create a Supabase project (closest to `me-south-1`)
2. Open the SQL Editor and run migrations **in order**: `001` → `002` → `003` → `004`
3. Copy your credentials

### 2. Configure environment variables

**ara-api:**
```bash
cp ara-api/.env.example ara-api/.env
# Fill in SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
```

**ara-web:**
```bash
cp ara-web/.env.example ara-web/.env
# Fill in VITE_API_URL, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
```

**ara-mobile:**
```bash
# Set EXPO_PUBLIC_API_URL in app.json or .env
```

### 3. Run locally

```bash
# API
cd ara-api && npm install && npm run dev

# Web (new terminal)
cd ara-web && npm install && npm run dev

# Mobile (new terminal)
cd ara-mobile && npm install && npx expo start
```

## User Roles

| Role | Access |
|------|--------|
| `ara_admin` | Full access to all data and companies |
| `pharma_admin` | Own company products + all customers |
| `rep` | Own company products at **assigned** customers only |
| `customer_admin` | Own inventory + locations + manage rep access |

## Key Workflows

### CSV Inventory Upload
1. Customer admin uploads CSV → `POST /inventory/upload`
2. Rows saved to `staging_inventory`
3. Admin clicks Process → `POST /inventory/process`
4. Batch processor resolves SKUs + locations, inserts snapshots
5. PostgreSQL trigger marks previous snapshots `stale = true`
6. Alert check runs — generates `alerts` for low/out-of-stock items

### CSV Format
```csv
external_sku_code,external_sku_name,location_name,quantity,creation_time
PFZ-LIP-20,Lipitor 20mg,Main Pharmacy,45,2026-04-28T10:00:00
```

## Deployment (AWS Bahrain — me-south-1)

| Component | Service |
|-----------|---------|
| API | ECS Fargate |
| Web | S3 + CloudFront |
| Database | Supabase |
| Secrets | AWS Secrets Manager |
| CI/CD | GitHub Actions (`.github/workflows/deploy.yml`) |

## Security

- All endpoints require valid Supabase JWT
- RLS enforced at database level for all tables
- Rate limited: 100 req/min per IP
- HTTPS only in production
- Service role key never exposed to frontend

## Test Data (Seed)

- **Pharma Companies:** Pfizer (PFZ), Novartis (NOV), Roche (RCH)
- **Products:** 10 per company = 30 total
- **Customers:** Habib Sahafa Hospital, Dallah Namar Medical, Salam Pharmacy Chain
- **Locations:** 3 per customer = 9 total
