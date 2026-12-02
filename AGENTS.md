# Agent Instructions — FinTechTerms Website

## Environment & Dependencies
- Node.js 24 (`npm ci`, `package-lock.json`, `.nvmrc`), Next.js (App Router, `--webpack`), Supabase/PostgreSQL, Sentry, Playwright E2E.

## Commands
| Task | Command |
|------|---------|
| Run single Jest test | `npx jest path/to/test` |
| Run full unit tests | `npm test` |
| Typecheck | `npm run typecheck` |
| Lint (zero warnings) | `npm run lint` |
| Production build | `npm run build` |
| Guard local secrets | `npm run guard:local-secrets` |
| Technical SEO contract | `npm run audit:seo:technical` |
| Guest / auth E2E tests | `npm run test:e2e:guest` / `npm run test:e2e:auth` |

## External References
| Need | File |
|------|------|
| Overview (TR / RU) | `README.md`, `README.ru.md` |
| Architecture decisions | `docs/ADR.md` |
| Database & operations | `docs/DATABASE.md`, `docs/OPERATIONS.md` |
| Security policy | `docs/SECURITY.md` |
| CI & release gates | `.github/workflows/ci.yml`, `.github/workflows/e2e.yml` |

## Key Conventions & Invariants
- Keep `npm run typecheck`, `npm run lint` (`--max-warnings 0`), `npm test`, and `npm run guard:local-secrets` green before committing.
- `npm run build` enforces `guard:public-site-origin` and prunes server sourcemaps; never disable those guards.
- Preserve trilingual parity (`locales/`: TR/RU/EN) and migration order under `supabase/`.
- Never bypass `scripts/destructive_target_guard.py` or modify production database records directly.
- Never commit secrets or `.env*` files (`.env.example` only); keep `.github/workflows/supabase-keep-alive.yml` compatible (`terms.id`).
