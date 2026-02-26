# QA Testing Procedures — Complete Guide for @qa (Quinn)

**Date**: Feb 25, 2026
**Status**: Framework Complete (Story 8.52 - Option A - Complete ✅)
**Audience**: QA Team (@qa / Quinn)
**Duration**: 2-3 hours per test cycle

---

## Overview

This guide provides comprehensive testing procedures for Barão Hub, covering:
- Accessibility audits (WCAG AA)
- Performance testing (Lighthouse CI)
- E2E user flow testing
- Manual regression testing
- Bug reporting procedures

All testing integrates with the **Development Review Cycle** (DRC) and provides automated feedback for developers.

---

## Quick Start Checklist

### Before Testing Session
- [ ] Development server running (`npm run dev`)
- [ ] Fresh database/test data available
- [ ] Chrome/Firefox browser updated
- [ ] VPN connected (if needed)
- [ ] Test device/environment configured

### Testing Tools Available
- ✅ **Lighthouse CI** — Performance & best practices
- ✅ **Axe Accessibility Audit** — WCAG AA compliance
- ✅ **Playwright/Cypress** — E2E test scenarios
- ✅ **Manual testing** — Edge cases, UX quality
- ✅ **Browser DevTools** — Debugging & inspection

---

## Testing Procedure 1: Accessibility Audit

### When to Run

- [ ] **Every PR** — Run before approval
- [ ] **Weekly** — Full audit on main branch
- [ ] **After design changes** — New layouts, colors, fonts
- [ ] **Before release** — Final accessibility check

### Step 1: Run Accessibility Audit

```bash
# Terminal 1: Start dev server
npm run dev

# Terminal 2: Run accessibility audit
npm run a11y-audit
```

**Expected Output:**
```
🔍 Starting WCAG AA Accessibility Audit

Standard: wcag2aa
Pages: 6

📋 Auditing: Login (/login)
   ✅ Audit complete

📋 Auditing: Dashboard (/dashboard)
   ✅ Audit complete

[... more pages ...]

📊 Summary report saved to: reports/a11y-audit-summary.md
💾 Detailed results saved to: reports/a11y-audit.json
```

### Step 2: Review Report

```bash
# Open markdown summary
cat reports/a11y-audit-summary.md

# Or open JSON for detailed violations
cat reports/a11y-audit.json
```

**Report Structure:**

| Section | Contains |
|---------|----------|
| Summary | Total issues by severity (critical, serious, moderate) |
| Per-Page Results | Issues broken down by page |
| Detailed Issues | Full violation details with remediation help |
| Recommendations | Action items for each issue |
| Compliance | % pages passing WCAG AA |

### Step 3: Evaluate Violations

#### Critical Issues ❌ (MUST FIX)

Examples:
- Missing button labels (screen reader cannot read)
- Form inputs without labels
- Low color contrast < 3:1 (text unreadable)
- Missing alt text on images carrying meaning
- Keyboard navigation broken

**Action**: Return to developer with specific issue + axe violation ID

#### Serious Issues ⚠️ (SHOULD FIX)

Examples:
- Low contrast >= 3:1 but < 4.5:1
- Missing ARIA labels on complex widgets
- Improper heading hierarchy
- Missing form error associations

**Action**: Approve with concerns documented (file technical debt)

#### Moderate Issues 📝 (REVIEW)

Examples:
- Missing landmark regions
- Redundant link text
- Unnecessarily complex page structure

**Action**: Document for future improvement

### Step 4: Report Findings

**Format**: GitHub PR Comment

```markdown
## ♿ Accessibility Audit Results

**Status**: ✅ PASS / ⚠️ ISSUES FOUND

**Summary**:
- Critical Issues: 0
- Serious Issues: 2
- Moderate Issues: 5

**Critical Issues**:
None found ✅

**Serious Issues**:
1. **aria-label-index** (Dashboard page)
   - Issue: Button missing aria-label
   - Fix: Add `aria-label="Close modal"` to button

**Recommendations**:
1. Add missing aria-labels to 3 interactive elements
2. Review heading hierarchy on Kanban page
3. Verify color contrast on new status badges

**Pass Rate**: 4/6 pages (67% critical-only pass)

_Full report: [View detailed HTML report](_)_
```

### Step 5: Verify Fix

After developer fixes issues:

1. Run audit again: `npm run a11y-audit`
2. Compare violations list
3. Verify violations decreased
4. Approve PR if all critical issues fixed

---

## Testing Procedure 2: Performance Testing (Lighthouse CI)

### When to Run

- [ ] **Every PR** — Automated in CI
- [ ] **Local dev** — Before pushing
- [ ] **Before release** — Final performance check
- [ ] **Regression detection** — Compare with baseline

### Step 1: Review Automated Lighthouse Results

When PR is created, GitHub Actions automatically runs Lighthouse:

1. **Check PR status** — Lighthouse CI passes ✅ or fails ❌
2. **Read PR comment** — Performance scores appear automatically
3. **Review scores** against targets

**Expected PR Comment:**

```markdown
## 📊 Lighthouse CI Results

| Metric | Score | Target |
|--------|-------|--------|
| Performance | 82/100 | ≥75 ✅ |
| Accessibility | 96/100 | ≥95 ✅ |
| Best Practices | 88/100 | ≥85 ✅ |
| SEO | 90/100 | ≥85 ✅ |

**Core Web Vitals**:
- FCP: 1.2s (✅ < 2s)
- LCP: 2.1s (✅ < 2.5s)
- CLS: 0.08 (✅ < 0.1)
```

### Step 2: Evaluate Performance Scores

#### Green (Pass) ✅
- Performance >= 75%
- Accessibility >= 95%
- Best Practices >= 85%
- SEO >= 85%
- No metric degradation vs main

**Action**: Approve, no changes needed

#### Orange (Needs Review) ⚠️
- Score 70-74% (marginal fail)
- Small degradation vs baseline

**Decision**: Approve if:
- Scores acceptable for feature type (new = lower ok)
- Degradation < 5 points
- Plan to optimize in next cycle

**Escalate** if:
- Critical path affected (dashboard, login)
- Accessibility degraded
- Multiple categories failing

#### Red (Fail) ❌
- Performance < 70%
- Accessibility < 90%
- Best Practices < 80%
- Major degradation vs baseline

**Action**: Return to developer with optimization recommendations

### Step 3: Identify Performance Bottlenecks

Use Lighthouse detailed report to find issues:

1. **Click artifact link** in PR comment
2. **Scroll to failing metric section** (e.g., Performance)
3. **Review diagnostics**:
   - "Cumulative Layout Shift items"
   - "Unused JavaScript"
   - "Render-blocking resources"
4. **Map to code change** — Which component caused regression?

### Step 4: Suggest Optimizations

**Common Issues & Fixes**:

| Issue | Cause | Fix |
|-------|-------|-----|
| Large JS bundle | Tree-shaking not working | Remove unused imports |
| Slow LCP | Large images, slow API | Optimize images, lazy-load |
| CLS > 0.1 | Layout shifts during load | Use Skeleton component |
| Slow TTI | Heavy JS parsing | Code splitting, defer non-critical |

### Step 5: Verify Fix

After developer optimizes:

1. **Check latest Lighthouse result** — New PR comment appears
2. **Compare with previous** — Scores should improve
3. **Verify all targets met**
4. **Approve if** all metrics green ✅

---

## Testing Procedure 3: End-to-End Testing

### When to Run

- [ ] **Major feature PR** — All user flows affected
- [ ] **Bug fix** — Verify fix works end-to-end
- [ ] **Regression suite** — Run full suite before release
- [ ] **Browser compatibility** — Test on Chrome, Firefox, Safari

### Step 1: Prepare Test Environment

```bash
# Terminal 1: Start dev server
npm run dev

# Terminal 2: Verify server ready
curl -I http://localhost:5173
# Should return 200 OK
```

### Step 2: Run E2E Tests (Automated)

```bash
# Run all tests
npm run test:e2e

# Run specific test file
npm run test:e2e -- auth.spec.ts

# Run in headed mode (see browser)
npm run test:e2e -- --headed

# Generate report
npm run test:e2e -- --reporter=html
# Open: playwright-report/index.html
```

### Step 3: Analyze Test Results

**All Tests Pass** ✅

```
============================= test session starts ==============================
platform darwin -- Python 3.x.x, ...
collected 18 items

tests/auth.spec.ts ........................                                  [ 50%]
tests/dashboard.spec.ts ...................                                [ 100%]

============================== 18 passed in 12.34s ==============================
```

**Action**: Approve, all tests passing

**Tests Fail** ❌

```
tests/kanban.spec.ts::F3.2: Drag & Drop Card
Error: Timeout waiting for element '.card-item'
  at ...
```

**Action**:
1. Investigate which test failed
2. Check if it's real issue or flaky test
3. Request developer to fix if code issue
4. Rerun if intermittent

### Step 4: Manual Flow Verification

For complex flows, supplement automated tests with manual verification:

#### F3.2: Kanban Drag & Drop (Manual)

1. **Start**: Navigate to Kanban board
2. **Drag card** from "Lead" to "Prospect" column
3. **Observe**:
   - Visual feedback during drag (shadow, opacity)
   - Correct drop position
   - Card stays in new column after drop
4. **Verify API**:
   - Open Network tab (DevTools F12)
   - Should see PATCH/POST request
   - Request should complete within 500ms
5. **Refresh page**:
   - Navigate away and back
   - Card should still be in new column (persistence)
6. **Test error case**:
   - Mock network failure
   - Drag should fail gracefully
   - Card should return to original position
   - Error message should appear

**Report findings**:
```markdown
✅ Kanban Drag & Drop
- Visual feedback smooth
- Drop targets highlight correctly
- API completes within 400ms
- Persistence verified (refresh test)
- Error rollback works correctly
```

### Step 5: Accessibility Checks During E2E

While running E2E tests, verify accessibility:

- ✅ **Keyboard navigation** — Tab through all interactive elements
- ✅ **Focus indicators** — Blue outline visible on focused elements
- ✅ **ARIA attributes** — Open DevTools, inspect elements
- ✅ **Color contrast** — Use accessibility DevTools extension
- ✅ **Screen reader** — Enable VoiceOver (Mac) or NVDA (Windows)

---

## Testing Procedure 4: Manual Regression Testing

### When to Run

- [ ] **Before release** — Comprehensive regression suite
- [ ] **After breaking changes** — Related functionality testing
- [ ] **Browser/device combination** — Device-specific issues

### Test Matrix

| Device | Browser | OS | Purpose |
|--------|---------|-----|---------|
| Desktop | Chrome 127 | Windows 11 | Primary browser |
| Desktop | Firefox 121 | Windows 11 | Cross-browser |
| Desktop | Safari 17 | macOS | Cross-browser |
| Mobile | Chrome | iOS 17 | Mobile WebKit |
| Mobile | Safari | iOS 17 | Native Safari |
| Mobile | Chrome | Android 14 | Android |

### Regression Test Cases

#### Critical Paths (MUST TEST)
1. **Authentication**: Login → Logout → Login again
2. **Dashboard**: Load → Navigate to all modules → Return
3. **CRM Kanban**: Load → Drag card → Filter → Search
4. **Catalog**: Load → Search → Filter → Pagination
5. **Form Submission**: Load → Fill → Validate → Submit

#### Feature-Specific (DEPENDS ON PR)
- If PR modifies: CRM → Test all Kanban interactions
- If PR modifies: Forms → Test all form validations
- If PR modifies: Performance → Run Lighthouse
- If PR modifies: Navigation → Test all routes

### Test Execution Checklist

```markdown
## Manual Regression Testing

### Device: Desktop Chrome Windows 11

- [ ] Authentication
  - [ ] Login with valid credentials
  - [ ] Login with invalid credentials
  - [ ] Session timeout handling
  - [ ] Logout and re-login

- [ ] Dashboard
  - [ ] All modules visible
  - [ ] Module navigation works
  - [ ] Module links correct
  - [ ] Responsive: resize window

- [ ] CRM Kanban
  - [ ] Board loads with cards
  - [ ] Drag & drop works
  - [ ] Filter works
  - [ ] Search works

- [ ] Catalog
  - [ ] Grid loads
  - [ ] Search filters results
  - [ ] Pagination works
  - [ ] Images load

- [ ] Forms
  - [ ] All fields present
  - [ ] Validation works
  - [ ] Submit succeeds
  - [ ] Error handling works

### Device: Mobile Safari iOS 17

- [ ] Responsive layout
- [ ] Touch interactions work
- [ ] Keyboard handling
- [ ] Viewport meta tags
- [ ] No horizontal scroll

**Overall Result**: ✅ PASS / ❌ FAIL
```

---

## Bug Reporting

### When to File Bug Report

- [ ] Test fails unexpectedly
- [ ] Error message shows in console
- [ ] Visual regression (layout broken)
- [ ] Performance degradation > 10%
- [ ] Accessibility violation found

### Bug Report Template

```markdown
## Bug Report

**Title**: [Clear, specific title]

**Environment**:
- Browser: Chrome 127
- OS: Windows 11
- Page: /comercial/crm/nicho/corretora/kanban
- Step to reproduce: Clear and numbered

**Expected Behavior**:
What should happen?

**Actual Behavior**:
What actually happened?

**Screenshots**:
[Paste screenshot of issue]

**Console Errors**:
```
ERROR: Unexpected token in JSON...
```

**Severity**: Critical / High / Medium / Low
```

### Severity Levels

| Level | Example | Action |
|-------|---------|--------|
| **Critical** ❌ | Feature completely broken | Block PR immediately |
| **High** ⚠️ | Major functionality impaired | Discuss with dev lead |
| **Medium** 📝 | Minor issue, workaround exists | Schedule fix, can merge |
| **Low** 💡 | Cosmetic issue | File as tech debt |

---

## Release Testing Checklist

### Pre-Release (24 hours before)

- [ ] Run full Lighthouse CI (`npm run lighthouse-ci:local`)
- [ ] Run full E2E test suite (`npm run test:e2e`)
- [ ] Run accessibility audit (`npm run a11y-audit`)
- [ ] Manual regression on all critical paths
- [ ] Test on 3 browsers (Chrome, Firefox, Safari)
- [ ] Test on mobile device (iOS + Android)

### Release Day

- [ ] Final smoke tests (critical flows only)
- [ ] Verify production deployment
- [ ] Check production Lighthouse scores
- [ ] Monitor error tracking (Sentry, etc.)
- [ ] Verify no new bugs reported

### Post-Release (24 hours after)

- [ ] Collect performance metrics
- [ ] Review user feedback
- [ ] Monitor error rates
- [ ] Plan any hotfixes

---

## Performance Targets Summary

### Web Vitals (Core Metrics)

| Metric | Target | Critical |
|--------|--------|----------|
| **FCP** | < 1.8s | < 2.5s |
| **LCP** | < 2.5s | < 4s |
| **CLS** | < 0.1 | < 0.25 |

### Lighthouse Scores

| Category | Target | Pass Threshold |
|----------|--------|-----------------|
| **Performance** | ≥ 75 | ≥ 70 |
| **Accessibility** | ≥ 95 | ≥ 90 |
| **Best Practices** | ≥ 85 | ≥ 80 |
| **SEO** | ≥ 85 | ≥ 80 |

### Accessibility (WCAG 2.0 AA)

| Category | Requirement |
|----------|-----------|
| **Color Contrast** | 4.5:1 (normal text), 3:1 (large text) |
| **Focus Indicators** | Visible outline, min 2px |
| **Touch Targets** | Min 44x44px |
| **Alt Text** | All images with meaning |
| **Form Labels** | All inputs have labels |

---

## Tools & Resources

### Testing Tools

- **Lighthouse CI** — `npm run lighthouse-ci:local`
- **Accessibility Audit** — `npm run a11y-audit`
- **E2E Tests** — `npm run test:e2e`
- **Browser DevTools** — F12 in Chrome/Firefox
- **Accessibility Inspector** — DevTools → Accessibility panel
- **Network Throttling** — DevTools → Network tab (4G throttle)

### Browser Extensions

Recommended for manual testing:

- **Lighthouse** — Google Lighthouse extension
- **axe DevTools** — Accessibility checker
- **WAVE** — WebAIM Accessibility Tool
- **WhatFont** — Font identification
- **ColorContrast** — Color contrast checker

### Documentation

- [Lighthouse Documentation](https://developers.google.com/web/tools/lighthouse)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [Web Vitals](https://web.dev/vitals/)
- [E2E Test Scenarios](./E2E-TEST-SCENARIOS.md)
- [Lighthouse CI Setup](./LIGHTHOUSE-CI-SETUP.md)

---

## Quick Reference: Test Commands

```bash
# Accessibility
npm run a11y-audit

# Performance - Local
npm run lighthouse-ci:local
npm run lighthouse-ci:watch      # Watch mode

# E2E Tests
npm run test:e2e                # All tests
npm run test:e2e -- auth.spec.ts  # Specific file
npm run test:e2e -- --headed    # Headed mode (see browser)

# Development Server
npm run dev

# Build for Testing
npm run build
npm run preview                 # Preview production build
```

---

## Summary

**Testing Framework Complete** ✅

**Three Integrated Testing Layers**:
1. ✅ **Automated Accessibility** — Axe accessibility audit
2. ✅ **Automated Performance** — Lighthouse CI with Web Vitals
3. ✅ **Automated E2E** — Playwright test scenarios
4. ✅ **Manual Testing** — Regression procedures & checklists

**QA Responsibilities**:
- Run and interpret accessibility audits
- Monitor Lighthouse performance scores
- Execute manual regression testing
- Report bugs with clear reproduction steps
- Verify fixes before PR approval

**Success Metrics**:
- ✅ WCAG AA accessibility compliance
- ✅ Performance scores ≥ 75% (all categories)
- ✅ Zero critical/serious accessibility issues
- ✅ E2E tests 100% passing
- ✅ No regressions from baseline

---

**Ready for QA Review** ✅

Contact: @qa (Quinn) for questions
Date Last Updated: Feb 25, 2026

---

*QA Testing Procedures v1.0 — Story 8.52, Option A - Complete*
