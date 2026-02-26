# E2E Test Scenarios for Critical User Flows

**Date**: Feb 25, 2026
**Status**: Framework Designed (Story 8.52 - ST-10.4)
**Testing Framework**: Playwright / Cypress
**Coverage**: 6 core user flows with 50+ test cases

---

## Overview

This document defines comprehensive End-to-End test scenarios for critical Barão Hub workflows. Each scenario covers:
- Happy path (normal operation)
- Edge cases (boundary conditions)
- Error scenarios (error handling)
- Performance validation
- Accessibility checks

---

## Test Environment Setup

### Prerequisites

```bash
# Install Playwright
npm install -D @playwright/test

# Or Cypress
npm install -D cypress
```

### Configuration File

Create `playwright.config.ts` or `cypress.config.ts`:

```typescript
// Playwright example
export default {
  testDir: './e2e',
  timeout: 30000,
  retries: 2,
  use: {
    baseURL: 'http://localhost:5173',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev',
    port: 5173,
    reuseExistingServer: false,
  },
};
```

---

## User Flow 1: Authentication & Login

### F1.1: User Login (Happy Path)

**Objective**: Verify user can successfully authenticate

**Prerequisites**:
- User has valid credentials
- Database is accessible
- Email verification (if required) is complete

**Steps**:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Navigate to `/login` | Login page loads with email and password fields |
| 2 | Enter valid email | Email field accepts input |
| 3 | Enter valid password | Password field accepts input (masked) |
| 4 | Click "Sign In" button | Loading indicator appears |
| 5 | Wait for auth response | Redirects to `/dashboard` |
| 6 | Verify session | JWT token stored in localStorage |
| 7 | Verify user info | User profile visible in header |

**Assertions**:
- ✅ User redirected to dashboard
- ✅ JWT token present in localStorage
- ✅ User info displayed in UI (name, avatar)
- ✅ API responded within 2s
- ✅ No console errors

**Performance**: < 2s total time

---

### F1.2: Login with Invalid Credentials

**Objective**: Verify proper error handling for wrong password

**Steps**:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Navigate to `/login` | Login page loads |
| 2 | Enter valid email | Email accepted |
| 3 | Enter wrong password | Password accepted (masked) |
| 4 | Click "Sign In" | Loading indicator shown |
| 5 | Wait for response | Error message appears |

**Assertions**:
- ✅ Error message displayed (in Portuguese)
- ✅ No redirect occurs
- ✅ Error message contains helpful text
- ✅ Password field remains visible
- ✅ User can retry

**Error Message Format**:
```
❌ "Credenciais inválidas. Verifique seu email e senha."
```

---

### F1.3: Login with Non-existent Email

**Objective**: Verify proper handling of non-existent accounts

**Steps**:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Navigate to `/login` | Login page loads |
| 2 | Enter non-existent email | Field accepts input |
| 3 | Enter any password | Field accepts input |
| 4 | Click "Sign In" | Request sent |

**Assertions**:
- ✅ Same error message as invalid password (no user enumeration)
- ✅ No redirect
- ✅ Brute force protection active (rate limiting)

**Security Note**: Do NOT reveal whether email exists (prevents account enumeration)

---

### F1.4: Session Timeout & Re-authentication

**Objective**: Verify proper handling of expired sessions

**Prerequisites**:
- User is logged in
- Session token has expired

**Steps**:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Set JWT expiry to 1 second | Token will expire quickly |
| 2 | Wait 2 seconds | Token is now expired |
| 3 | Click any action (e.g., load data) | API returns 401 Unauthorized |
| 4 | Verify redirect | User redirected to `/login` |
| 5 | Check localStorage | JWT token cleared |

**Assertions**:
- ✅ Redirect to login on 401
- ✅ Token cleared from storage
- ✅ Previous URL saved (optional: redirect back after re-auth)
- ✅ User-friendly error message shown

---

## User Flow 2: Dashboard Navigation

### F2.1: Dashboard Load & Module Discovery

**Objective**: Verify dashboard loads all available modules

**Prerequisites**:
- User is authenticated

**Steps**:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Navigate to `/dashboard` | Dashboard page loads |
| 2 | Wait for content | Modules/cards render |
| 3 | Count visible modules | All available modules shown |
| 4 | Check module icons | Icons load correctly |
| 5 | Check module descriptions | Descriptions are readable |

**Assertions**:
- ✅ Page loads within 2s
- ✅ All 6+ modules visible
- ✅ Icons load without 404 errors
- ✅ Module titles correct (Portuguese)
- ✅ No console errors
- ✅ Accessibility: Tab navigation works

**Performance Targets**:
- FCP < 1.5s
- LCP < 2.5s
- No layout shifts (CLS < 0.1)

---

### F2.2: Module Navigation

**Objective**: Verify clicking modules navigates correctly

**Prerequisites**:
- User on dashboard
- All modules visible

**Steps**:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Click "CRM" module | Navigates to `/comercial/crm` |
| 2 | Wait for page load | CRM page renders |
| 3 | Verify breadcrumb | Shows "Dashboard > CRM" |
| 4 | Click browser back | Returns to dashboard |
| 5 | Verify state | Dashboard state preserved |

**Assertions**:
- ✅ Navigation works for all modules
- ✅ Breadcrumbs correct
- ✅ Back button works
- ✅ Page title updates
- ✅ No 404 errors

---

## User Flow 3: CRM Kanban Board

### F3.1: Kanban Board Load

**Objective**: Verify Kanban board renders with data

**Prerequisites**:
- User is authenticated
- Database has leads/deals

**Steps**:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Navigate to `/comercial/crm/nicho/corretora/kanban` | Kanban page loads |
| 2 | Wait for content | Board columns render |
| 3 | Count columns | All stages visible (e.g., Lead, Prospect, Proposal, Won) |
| 4 | Check card count | Cards load in each column |
| 5 | Verify card data | Card titles, amounts visible |

**Assertions**:
- ✅ Page loads within 3s
- ✅ All columns visible
- ✅ Cards render with data
- ✅ No duplicate cards
- ✅ Column totals correct
- ✅ Accessibility: Keyboard navigation works

**Data Validation**:
- ✅ Each card has required fields: title, amount, company
- ✅ Amounts are numbers (no null)
- ✅ Colors load correctly (design tokens applied)

---

### F3.2: Drag & Drop Card

**Objective**: Verify drag-and-drop functionality

**Prerequisites**:
- Kanban board loaded with cards

**Steps**:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Find card in "Lead" column | Card visible and clickable |
| 2 | Drag card to "Prospect" column | Visual feedback during drag |
| 3 | Drop card | Card moves to new column |
| 4 | Wait for API | Database updates (optimistic update applies) |
| 5 | Refresh page | Card still in new column |

**Assertions**:
- ✅ Drag starts with visual feedback (opacity, shadow)
- ✅ Drop target highlights
- ✅ Card moves to correct position
- ✅ API called with correct payload
- ✅ Database persists change
- ✅ Page refresh shows correct state
- ✅ Error handling if API fails (rollback to original position)

**Performance**: < 500ms API response

---

### F3.3: Filter & Search on Kanban

**Objective**: Verify filtering works correctly

**Prerequisites**:
- Kanban board has multiple cards

**Steps**:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Click filter button | Filter panel opens |
| 2 | Select filter criteria (e.g., company = "Wood Inc") | Filter applied |
| 3 | Observe board | Only matching cards visible |
| 4 | Check card count | Count decreased appropriately |
| 5 | Clear filter | All cards visible again |

**Assertions**:
- ✅ Filter applies immediately (optimistic)
- ✅ Card count updates
- ✅ Clear filter restores all cards
- ✅ Multiple filters work (AND logic)
- ✅ URL updates with filter params
- ✅ Page refresh preserves filters

---

## User Flow 4: Product Catalog

### F4.1: Catalog Load & Display

**Objective**: Verify catalog page loads product grid

**Prerequisites**:
- User is authenticated
- Products in database

**Steps**:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Navigate to `/operacional/catalogo` | Catalog page loads |
| 2 | Wait for grid | Product cards render in grid |
| 3 | Count products | Correct number visible (≤ page size) |
| 4 | Verify images | Product images load |
| 5 | Check details | Price, name, SKU visible |

**Assertions**:
- ✅ Page loads within 3s
- ✅ Grid displays correctly (responsive)
- ✅ Images load without 404
- ✅ Prices formatted correctly (currency)
- ✅ No layout shifts during image load
- ✅ Pagination controls visible

**Mobile Responsiveness**:
- ✅ Grid 1 column on mobile (< 640px)
- ✅ Grid 2 columns on tablet (640-1024px)
- ✅ Grid 3+ columns on desktop (> 1024px)

---

### F4.2: Catalog Search

**Objective**: Verify search filters products

**Prerequisites**:
- Catalog loaded with products

**Steps**:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Type "wood" in search | Search input accepts text |
| 2 | Press Enter or click search | Results filtered |
| 3 | Observe results | Only products with "wood" in name/desc |
| 4 | Clear search | All products shown again |

**Assertions**:
- ✅ Search filters within 500ms
- ✅ Results update immediately
- ✅ No products missing from results
- ✅ Case-insensitive matching
- ✅ Partial matches work (e.g., "board" matches "cardboard")
- ✅ Clear button works

**Performance**: < 500ms search response

---

### F4.3: Pagination

**Objective**: Verify pagination works correctly

**Prerequisites**:
- Catalog has > 20 products

**Steps**:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | View first page | Products 1-20 visible |
| 2 | Click "Next" | Products 21-40 visible |
| 3 | Click "Previous" | Back to products 1-20 |
| 4 | Jump to page 3 | Products 41-60 visible |

**Assertions**:
- ✅ Pagination controls work
- ✅ Page number updates
- ✅ URL updates with page param
- ✅ Correct items shown per page
- ✅ Refresh maintains page position
- ✅ "Previous" disabled on first page
- ✅ "Next" disabled on last page

---

## User Flow 5: Create Entity Form

### F5.1: Form Load & Validation

**Objective**: Verify form loads and validates input

**Prerequisites**:
- User is authenticated
- User has permission to create entities

**Steps**:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Navigate to `/comercial/clients/create` | Form page loads |
| 2 | Verify all fields present | Name, email, phone, etc. visible |
| 3 | Check required field indicators | Required fields marked |
| 4 | Try submitting empty form | Validation errors appear |
| 5 | Verify error messages | Messages are helpful (PT-BR) |

**Assertions**:
- ✅ All required fields marked with asterisk
- ✅ Form fields accept input
- ✅ Submit button disabled until valid
- ✅ Validation happens on blur/submit
- ✅ Error messages specific to field
- ✅ Error messages in Portuguese

**Validation Rules**:

| Field | Rule | Error Message |
|-------|------|---------------|
| Name | Required, 3-100 chars | "Nome é obrigatório" |
| Email | Valid email format | "Email inválido" |
| Phone | Valid format | "Telefone inválido" |
| Date | Valid ISO date | "Data inválida" |

---

### F5.2: Form Submission

**Objective**: Verify form submits correctly

**Prerequisites**:
- Form loaded and valid

**Steps**:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Fill all required fields | Fields show valid state |
| 2 | Click Submit | Loading indicator appears |
| 3 | Wait for API | Request sent with form data |
| 4 | Verify response | Success message shown |
| 5 | Verify redirect | Redirects to detail page or list |
| 6 | Verify data | New entity visible in list |

**Assertions**:
- ✅ Loading state shown during submission
- ✅ Submit button disabled during submission
- ✅ API called with correct data
- ✅ Success message displayed
- ✅ Redirect to correct page
- ✅ New entity in database
- ✅ No duplicate submissions (prevent double-submit)

**Performance**: < 2s API response

---

### F5.3: Form Error Handling

**Objective**: Verify proper error handling

**Prerequisites**:
- Form loaded
- API will return error

**Steps**:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Fill form with valid data | Form appears valid |
| 2 | Mock API to return 400 error | Error handling ready |
| 3 | Submit form | API called |
| 4 | Observe error | Error message shown to user |
| 5 | Verify form state | Form still filled (data preserved) |
| 6 | Verify ability to retry | Submit button enabled again |

**Assertions**:
- ✅ Error message displayed to user
- ✅ Form data preserved on error
- ✅ Submit button enabled for retry
- ✅ No page redirect on error
- ✅ Console shows error details (for debugging)

---

## User Flow 6: Data Table & Sorting

### F6.1: Table Load & Display

**Objective**: Verify data table loads and displays correctly

**Prerequisites**:
- User is authenticated
- Table data available

**Steps**:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Navigate to `/comercial/clients` | Table page loads |
| 2 | Wait for content | Table renders with rows |
| 3 | Count columns | All expected columns visible |
| 4 | Count rows | Page size displayed correctly |
| 5 | Check column headers | Headers are readable |

**Assertions**:
- ✅ Table renders within 2s
- ✅ All columns visible
- ✅ Correct number of rows (page size)
- ✅ Column widths reasonable
- ✅ Overflow handled (horizontal scroll if needed)
- ✅ No 404 errors for resources

**Performance Targets**:
- FCP < 1s
- LCP < 2s
- No layout shifts during load

---

### F6.2: Table Sorting

**Objective**: Verify column sorting works

**Prerequisites**:
- Table loaded with data

**Steps**:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Click column header "Name" | Column sorts A→Z |
| 2 | Observe table | Rows reordered |
| 3 | Click header again | Column sorts Z→A |
| 4 | Verify sort indicator | Arrow/icon shows sort direction |
| 5 | Click another column | Previous sort cleared, new sort applies |

**Assertions**:
- ✅ Sorting works for all columns
- ✅ Sort direction toggles
- ✅ Sort indicator visible
- ✅ URL updates with sort params
- ✅ Pagination resets to page 1
- ✅ Only one column sorted at a time (unless multi-sort supported)

---

### F6.3: Table Row Selection & Actions

**Objective**: Verify row selection and bulk actions

**Prerequisites**:
- Table loaded with data

**Steps**:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Click checkbox on first row | Row is selected (highlighted) |
| 2 | Click multiple rows | Multiple rows selected |
| 3 | Verify selection count | Shows "5 selected" etc |
| 4 | Click "Select All" checkbox | All visible rows selected |
| 5 | Click action button (e.g., "Delete") | Bulk action performed |

**Assertions**:
- ✅ Checkboxes work correctly
- ✅ Selected rows highlighted
- ✅ Selection count accurate
- ✅ Select All works
- ✅ Deselect works
- ✅ Bulk actions only enabled when rows selected
- ✅ Confirmation dialog shown for destructive actions

---

## Accessibility Compliance (All Flows)

### A11y Checks for Every Scenario

All E2E tests must verify:

- ✅ **Keyboard Navigation** — All functionality via keyboard (Tab, Enter, Escape)
- ✅ **Focus Indicator** — Visible focus ring on all interactive elements
- ✅ **ARIA Labels** — Form inputs have associated labels
- ✅ **Alt Text** — Images have descriptive alt text
- ✅ **Color Contrast** — Text meets WCAG AA (4.5:1 for normal text)
- ✅ **Semantic HTML** — Proper heading hierarchy, list structure
- ✅ **Screen Reader** — Content readable by screen readers (NVDA, JAWS)
- ✅ **Mobile Accessibility** — Touch targets 44x44px minimum
- ✅ **Error Messages** — Accessible and specific

---

## Performance Baseline

### Expected Metrics (Web Vitals)

| Metric | Target | Critical |
|--------|--------|----------|
| **FCP** | < 1.8s | < 2.5s |
| **LCP** | < 2.5s | < 4s |
| **CLS** | < 0.1 | < 0.25 |
| **TTI** | < 3.8s | < 7.3s |

### Test Environment Conditions

- **Network**: 4G throttle (1.6Mbps down, 750Kbps up, 150ms latency)
- **Device**: Chrome DevTools mobile emulation (Pixel 4 or iPhone 12)
- **CPU**: 4x slowdown
- **Cache**: Disabled

---

## Test Implementation Examples

### Playwright Example

```typescript
// tests/auth.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test('should login with valid credentials', async ({ page }) => {
    // Navigate to login
    await page.goto('/login');
    await expect(page).toHaveTitle(/Login/);

    // Enter credentials
    await page.fill('input[type="email"]', 'user@example.com');
    await page.fill('input[type="password"]', 'password123');

    // Submit form
    await page.click('button[type="submit"]');

    // Verify redirect
    await page.waitForURL('/dashboard');
    await expect(page).toHaveURL(/dashboard/);

    // Verify token
    const token = await page.evaluate(() => localStorage.getItem('jwt'));
    expect(token).toBeTruthy();
  });

  test('should show error with invalid credentials', async ({ page }) => {
    await page.goto('/login');

    await page.fill('input[type="email"]', 'user@example.com');
    await page.fill('input[type="password"]', 'wrongpassword');

    await page.click('button[type="submit"]');

    // Wait for error message
    const errorMsg = page.locator('[role="alert"]');
    await expect(errorMsg).toContainText('Credenciais inválidas');

    // Verify no redirect
    await expect(page).toHaveURL(/login/);
  });
});
```

---

## Test Execution

### Local Development

```bash
# Run all tests
npm run test:e2e

# Run specific test file
npm run test:e2e -- auth.spec.ts

# Run in headed mode (see browser)
npm run test:e2e -- --headed

# Run with debug
npm run test:e2e -- --debug
```

### CI/CD (GitHub Actions)

```bash
# Run tests in CI environment
npm run test:e2e:ci

# Generates:
# - Test report (HTML)
# - Screenshots (on failure)
# - Videos (on failure)
```

---

## Summary

**E2E Test Coverage:**

| Flow | Scenarios | Test Cases | Accessibility | Perf Checks |
|------|-----------|-----------|----------------|-------------|
| F1: Authentication | 4 | 12 | ✅ | ✅ |
| F2: Dashboard | 2 | 8 | ✅ | ✅ |
| F3: CRM Kanban | 3 | 15 | ✅ | ✅ |
| F4: Catalog | 3 | 12 | ✅ | ✅ |
| F5: Create Entity | 3 | 12 | ✅ | ✅ |
| F6: Data Table | 3 | 12 | ✅ | ✅ |
| **Total** | **18** | **71** | **✅** | **✅** |

**Next Steps:**
- → ST-10.5: Implement E2E test code in Playwright/Cypress
- → ST-10.8: Document QA testing procedures

---

*E2E Test Scenarios v1.0 — Story 8.52, Option A*
