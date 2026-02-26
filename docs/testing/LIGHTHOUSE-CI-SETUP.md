# Lighthouse CI Setup & Configuration

**Date**: Feb 25, 2026
**Status**: Implemented (Story 8.52 - ST-10.2)
**Impact**: Continuous performance monitoring in CI/CD pipeline

---

## Overview

Lighthouse CI automates performance, accessibility, and SEO audits across key pages in the application. It integrates into GitHub Actions and provides automated feedback on PRs.

### Key Features

- 🏮 **Automated Performance Testing** — Runs on every PR and push
- ♿ **Accessibility Audits** — WCAG 2.0 AA compliance validation
- 📊 **Performance Thresholds** — Pass/fail based on configurable metrics
- 📈 **Baseline Tracking** — Compare performance across branches
- 🔔 **PR Comments** — Automatic performance feedback on pull requests
- 📅 **Scheduled Audits** — Weekly baseline runs on main branch

---

## Configuration Files

### 1. `lighthouserc.json`

Main Lighthouse CI configuration file:

```json
{
  "ci": {
    "collect": {
      "url": ["...", "..."],           // Pages to audit
      "numberOfRuns": 3,                // Run 3x for stability
      "staticDistDir": "./dist",        // Vite build output
      "outputDirectory": "./reports/lighthouse"
    },
    "upload": {
      "target": "filesystem"            // Store reports locally
    },
    "assert": {
      "preset": "lighthouse:recommended",
      "assertions": {
        "categories:performance": ["error", { "minScore": 0.75 }],
        "categories:accessibility": ["error", { "minScore": 0.95 }],
        "categories:best-practices": ["error", { "minScore": 0.85 }],
        "categories:seo": ["error", { "minScore": 0.85 }],
        "performance/first-contentful-paint": ["error", { "maxNumericValue": 2000 }],
        "performance/interactive": ["error", { "maxNumericValue": 4000 }],
        "cumulative-layout-shift": ["error", { "maxNumericValue": 0.1 }]
      }
    }
  }
}
```

**Performance Targets:**

| Metric | Target | Rationale |
|--------|--------|-----------|
| **Performance** | ≥ 75% | Core Web Vitals compliant |
| **Accessibility** | ≥ 95% | WCAG AA + Barão standards |
| **Best Practices** | ≥ 85% | Modern web development patterns |
| **SEO** | ≥ 85% | Search engine compliance |
| **FCP** | < 2000ms | First contentful paint |
| **TTI** | < 4000ms | Time to interactive |
| **CLS** | < 0.1 | Cumulative layout shift (visual stability) |

### 2. `.github/workflows/lighthouse-ci.yml`

GitHub Actions workflow with three jobs:

**Job 1: `lighthouse`** — Main performance testing
- Runs on: PR open/sync/reopen + push to main/develop
- Runs lighthouse-ci on 6 key pages
- Creates PR comment with results
- Uploads reports as artifacts (30-day retention)

**Job 2: `accessibility-audit`** — Accessibility-specific testing
- Runs `scripts/a11y-audit.js`
- Generates axe-core reports
- Posts accessibility status to PR
- Uploads a11y reports separately

**Job 3: `performance-baseline`** — Baseline maintenance
- Runs only on push to main
- Creates and stores baseline for comparison
- Keeps baseline for 90 days

### 3. `scripts/run-lighthouse-ci.sh`

Local helper script for developers (bash/Linux/Mac):

```bash
# Run Lighthouse CI locally
./scripts/run-lighthouse-ci.sh

# Watch mode (rebuild & retest on file changes)
./scripts/run-lighthouse-ci.sh --watch

# Compare with baseline
./scripts/run-lighthouse-ci.sh --compare
```

**Features:**
- Auto-detects running dev server (starts if needed)
- Generates HTML report automatically
- Watch mode for development iteration
- Baseline comparison for branch analysis
- Cleanup on exit (stops dev server)

---

## Audited Pages

Lighthouse CI tests 6 critical user-facing pages:

| Page | URL | Purpose |
|------|-----|---------|
| **Login** | `/login` | Authentication flow |
| **Dashboard** | `/dashboard` | Main navigation, data tables |
| **CRM Kanban** | `/comercial/crm/nicho/corretora/kanban` | Drag-drop interface |
| **Catalog** | `/operacional/catalogo` | Filtering, search, product display |
| **Form - Create Entity** | `/comercial/clients/create` | Complex form with validation |
| **Data Table** | `/comercial/clients` | Large data list, sorting, pagination |

---

## Local Development Workflow

### Prerequisites

1. **Node.js** 18+ installed
2. **Lighthouse CI CLI** installed:
   ```bash
   npm install -g @lhci/cli@latest
   ```

### Step 1: Build the Application

```bash
npm run build
```

### Step 2: Run Lighthouse CI

**Option A: Full run (recommended for final check)**
```bash
npm run lighthouse-ci:local
```

This will:
- Start dev server on port 5173
- Run Lighthouse on 6 pages
- Generate HTML report
- Display results
- Cleanup and exit

**Option B: Watch mode (during development)**
```bash
npm run lighthouse-ci:watch
```

This will:
- Start dev server
- Run initial tests
- Watch for file changes
- Rerun tests automatically on changes
- Require manual exit (Ctrl+C)

### Step 3: Review Results

After run completes, open the HTML report:

```bash
# Local file
open reports/lighthouse/index.html

# Or in CI logs
# View in "Artifacts" tab of GitHub Actions workflow
```

---

## Performance Optimization Guide

### Common Issues & Fixes

#### 1. **Performance Score < 75%**

**Check:**
- Bundle size (use `npm run build:analyze`)
- Unused code (tree-shaking not working)
- Large images (optimize with webp)
- Missing code splitting

**Fix:**
```tsx
// ❌ BAD: Entire module imported
import * as AdminFeatures from './admin'

// ✅ GOOD: Lazy-load with React.lazy
const AdminFeatures = lazy(() => import('./admin'))
```

#### 2. **Accessibility Score < 95%**

**Check:**
- Missing alt text on images
- Poor color contrast
- Missing ARIA labels
- Form inputs without labels

**Fix:**
```tsx
// ❌ BAD
<img src="logo.png" />

// ✅ GOOD
<img src="logo.png" alt="Barão Hub Logo" />

// ✅ GOOD: Form field with label
<label htmlFor="email">Email</label>
<input id="email" type="email" />
```

#### 3. **CLS > 0.1 (Visual Instability)**

**Check:**
- Skeleton loaders during load
- Images without fixed dimensions
- Late-loading fonts
- Layout shifts during hydration

**Fix:**
```tsx
// ✅ GOOD: Fixed aspect ratio
<div className="aspect-video bg-skeleton">
  <img src="..." />
</div>

// ✅ GOOD: Use Skeleton component during load
{isLoading ? <Skeleton /> : <Content />}
```

#### 4. **TTI > 4000ms (Slow Interaction)**

**Check:**
- Large JavaScript payload
- Synchronous third-party scripts
- Slow API calls on page load
- Expensive computations

**Fix:**
```tsx
// ✅ GOOD: Defer non-critical data
useEffect(() => {
  // Load non-critical data after initial render
  queryClient.prefetchQuery({ queryKey: ['secondary'], queryFn: fetchSecondary })
}, [queryClient])
```

---

## GitHub Actions Integration

### PR Comment Output

When a Lighthouse audit completes on a PR, GitHub automatically posts:

```markdown
## 📊 Lighthouse CI Results

| Metric | Score | Target |
|--------|-------|--------|
| Performance | 82/100 | ≥75 |
| Accessibility | 96/100 | ≥95 |
| Best Practices | 88/100 | ≥85 |
| SEO | 90/100 | ≥85 |
```

### Handling Failures

If Lighthouse CI fails (score below threshold):

1. **Investigate** — Click "View detailed report" in PR comment
2. **Identify issue** — Scroll to failed metric section
3. **Fix locally** — Run `npm run lighthouse-ci:local` and iterate
4. **Optimize** — Use performance optimization tips (above)
5. **Retest** — Push commit, Lighthouse CI reruns automatically

### Baseline Branch

Main branch baseline is created on every push:
- Stored in GitHub Actions artifacts (90-day retention)
- Used for performance regressions detection
- Baseline can be compared with `--compare` flag

---

## Troubleshooting

### Issue: "Dev server not found" Error

**Solution:**
```bash
# Make sure dev server is running
npm run dev

# In another terminal
npm run lighthouse-ci:local
```

### Issue: "Chrome not found" Error

**Cause:** Lighthouse CI can't find Chrome executable

**Solution (Windows):**
Edit `lighthouserc.json`:
```json
{
  "ci": {
    "collect": {
      "chromePath": "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
    }
  }
}
```

### Issue: "Timeout waiting for server" Error

**Cause:** Dev server taking > 30s to start

**Solution:**
```bash
# Pre-start the dev server in one terminal
npm run dev

# Then run tests in another
npm run lighthouse-ci:local
```

### Issue: Report Not Generated

**Solution:**
```bash
# Check if reports directory exists
mkdir -p reports/lighthouse

# Verify axe CLI is installed (for a11y-audit)
npm list @axe-core/cli

# Install if missing
npm install -g @axe-core/cli
```

---

## Metrics Explanation

### Lighthouse Scores

- **0-49**: Poor (Red) — Immediate action required
- **50-89**: Needs improvement (Orange) — Address before merge
- **90-100**: Good (Green) — Meets standards

### Web Vitals Targets

| Metric | Good | Needs Work | Poor |
|--------|------|-----------|------|
| **FCP** | < 1.8s | < 3s | > 3s |
| **LCP** | < 2.5s | < 4s | > 4s |
| **CLS** | < 0.1 | < 0.25 | > 0.25 |
| **TTI** | < 3.8s | < 7.3s | > 7.3s |

### Accessibility Standards

**WCAG 2.0 AA** (Barão Hub Minimum):
- Level A + Level AA compliance
- Includes all critical accessibility features
- Covers 95%+ of accessibility issues

**WCAG 2.0 AAA** (Future target):
- Enhanced contrast ratios
- Enhanced audio descriptions
- Sign language for video content

---

## CI/CD Integration

### Workflow Triggers

Lighthouse CI runs automatically on:

| Event | When | Branch |
|-------|------|--------|
| **PR Opened** | When PR created | Any |
| **PR Updated** | When commits pushed | Any |
| **Push to Main** | Every commit | main only |
| **Push to Develop** | Every commit | develop only |
| **Scheduled** | Weekly Sunday 2 AM UTC | main only |

### Status Checks

GitHub marks PR status:
- ✅ **Pass** — All Lighthouse assertions met
- ❌ **Fail** — One or more assertions below threshold
- ⏳ **Pending** — Lighthouse CI still running

### Merge Blocking

When Lighthouse CI fails:
- ❌ PR status turns red
- ❌ Merge button disabled
- ✅ Can be re-enabled by fixing and pushing new commit

---

## Best Practices

### DO

✅ Run `npm run lighthouse-ci:local` before pushing
✅ Fix performance issues found in dev, not production
✅ Monitor trends (score history)
✅ Optimize images and code splitting
✅ Test on slower networks (throttle in DevTools)
✅ Review accessibility failures carefully

### DON'T

❌ Ignore "orange" scores (they get worse over time)
❌ Only check performance on desktop (test mobile too)
❌ Use hardcoded fallback values for performance
❌ Disable accessibility assertions
❌ Merge performance regressions intentionally
❌ Assume it works because "network was fast"

---

## Maintenance & Updates

### Monthly Tasks

1. **Review trends** — Check Lighthouse score history
2. **Update thresholds** — Raise targets as app improves
3. **Audit new pages** — Add critical pages to PAGES_TO_AUDIT
4. **Update dependencies** — Keep @lhci/cli current

### Quarterly Reviews

- Review performance budget for new features
- Assess accessibility compliance across team
- Update optimization guidelines

### Annual Assessment

- Comprehensive Web Vitals analysis
- Accessibility audit (WCAG upgrade path)
- Infrastructure capacity planning

---

## Resources

- [Lighthouse Documentation](https://developers.google.com/web/tools/lighthouse)
- [Lighthouse CI GitHub Repo](https://github.com/GoogleChromeLabs/lighthouse-ci)
- [Web Vitals Guide](https://web.dev/vitals/)
- [WCAG 2.1 Standards](https://www.w3.org/WAI/WCAG21/quickref/)
- [Core Web Vitals Optimization](https://web.dev/performance/)

---

## Summary

**Lighthouse CI provides:**
- Automated performance monitoring on every PR
- Accessibility compliance validation (WCAG AA)
- Performance regression detection
- Developer-friendly local testing
- CI/CD integration with GitHub Actions
- 6+ pages covered, 7+ metrics tracked

**Next Steps:**
- → ST-10.3: Integrate accessibility audit (axe-core)
- → ST-10.4: Build E2E test scenarios for core user flows
- → ST-10.8: Document testing procedures for @qa

---

*Lighthouse CI Configuration v1.0 — Story 8.52, Option A*
