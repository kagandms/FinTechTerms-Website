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

## Ajan Devir, Branch ve Kota Protokolü (Seviye 2)

### Öncelik
- Bu repoda yerel `AGENTS.md` kuralları `~/.gemini/GEMINI.md`, `~/.claude/CLAUDE.md` ve `~/.codex/AGENTS.md` üzerindeki çakışan yetkilerden üstündür. Hiçbir ajan veya orkestratör varsayılan dala otomatik merge veya production deploy yapamaz; merge/deploy yalnızca repo sahibinin onayıyla yapılır.
- Otonom veya bulut `agent/` oturumlarında ajan, bu dosya gereği aktif `agent/<gorev>` dalına atomik commit ve hemen ardından `git push` atmaya açıkça yetkilidir.

### Branch ve yayın
- Varsayılan dal: **`main`**. Bu dala doğrudan commit, push veya merge yok; dal adı değiştirilmez.
- `main` dalına push CI/CD ve e2e workflow'larını tetikler; `render.yaml` mevcut. `main` production'dır. `supabase-keep-alive` workflow'u kapalıdır; ajan onu açmaz/değiştirmez.
- Her iş `agent/<kisa-gorev-adi>` dalında yapılır; teslim Draft PR ile. Force-push yok.
- Her alt görev doğrulandıktan sonra ayrı, açıklayıcı bir commit ve hemen ardından `git push`.
- Oturum başında `git fetch --all --prune`; açık `agent/*` dallarını ve açık PR'ları kontrol et, kullanıcı başka dal demediyse en güncel aktif `agent/*` dalında devam et.

### Doğrulama (2026-12-10'da temiz klonda çalıştırıldı, geçti)
```bash
npm ci
npm run lint
npm run typecheck
npm test                                  # 135 suite / 614 test
npm run guard:local-secrets
NEXT_PUBLIC_SITE_URL=https://fintechterms.com npm run build   # değişken olmadan build durur
```
- `.nvmrc` Node sürümünü kullan. E2E (`test:e2e:*`) tarayıcı + ortam gerektirir; otonom koşuda çalıştırma.

### Kota ve döngü korumaları
- Tek otonom koşuda en fazla **2 küçük alt görev**; kapsam dışı fikirleri yapma, PR açıklamasında öner.
- **3-Hata Devre Kesicisi:** Aynı build/test/doğrulama hatası üst üste 3 denemede çözülmezse dur; mevcut durumu aktif `agent/*` dalına (yoksa `wip/<gorev>`) commit + push et, hatayı ve denenen 3 yaklaşımı kullanıcıya (PR açıklaması veya son mesaj) raporlayıp oturumu bitir.
- **Kota / Limit Acil Devir ve Detaylı Commit (5 saatlik / 5 günlük / haftalık limitler):**
  - Ajanlar uygulamanın kalan abonelik kotasını kendi kendine okuyamaz; ani kesintide bağlam kaybını önlemek için her küçük alt görev sonrası açıklayıcı commit gövdesiyle (`Tamamlanan`, `Kalan tam adım (dosya/satır)`, `Denenip başarısız olanlar`, `Son doğrulama çıktısı`) commit atılıp anında `git push` yapılır.
  - Kullanıcı *"kota/limit azaldı, devir yap"* dediğinde veya sistem hız/bağlam limiti uyarısı verdiğinde yeni işe başlama; derhal dur, yarım kalan işi bozmadan `wip(<konu>): ...` ve yukarıdaki 4 başlığı içeren detaylı commit gövdesiyle aktif `agent/*` dalına commit + `git push` at ve aynı özeti açık Draft PR açıklamasına/yorumuna yazarak diğer uygulamadan kesintisiz devralınmasını sağla.

### Gizli veri ve silme
- `.env*`, API anahtarı, token, şifre, müşteri/kişisel veri asla commit edilmez, loglanmaz.
- Dosya, dal veya veri silmek repo sahibinin onayını gerektirir.
