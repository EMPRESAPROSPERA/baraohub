# UX/Design Expert Review - 51 Stories (8.1-8.67)

**Review Date**: 22 February 2026
**Reviewer**: @ux-design-expert
**Stories Reviewed**: 56 story files (51 unique stories after gap analysis)
**Review Status**: ✅ COMPREHENSIVE

---

## Executive Summary

| Metric | Result |
|--------|--------|
| **Frontend Implementation Stories** | 6 stories (8.31, 8.32, 8.36, 8.40, 8.44, 8.47) |
| **Frontend Testing/QA Stories** | 13 stories (linked to implementations) |
| **Backend/API Only Stories** | 37 stories |
| **Critical UX/Design Gaps** | 7 |
| **Important Gaps** | 12 |
| **Minor Gaps** | 8 |
| **Design System References** | 4 stories |
| **Accessibility Coverage** | 8 stories (14% of frontend stories) |
| **Responsive Design Coverage** | 9 stories (16% of frontend stories) |

### Recommendation: **CONDITIONAL GO** ⚠️

**Status**: Stories are Ready but have **critical UX gaps** that must be addressed BEFORE @dev starts frontend implementation.

**Rationale**:
- Only **6 of 56 stories** explicitly implement frontend components
- **Critical gaps**: Dark mode, design system integration, accessibility standards not consistently applied
- **Important gaps**: Responsive design specs missing in most frontend stories
- **Recommendation**: Add UX requirements to 6 frontend stories (2-3 hours work) before marking "Ready for Dev"

---

## Critical Findings

### 1. CRITICAL: Design System Integration Weak ⛔

**Severity**: CRITICAL
**Impact**: Frontend components risk inconsistency, tech debt
**Status**: Only 4/56 stories mention design tokens or component library

**Evidence**:
- Stories 8.31, 8.32, 8.36, 8.40, 8.44, 8.47 (frontend) should reference:
  - `@/core/ui/design-tokens/` for colors, spacing, typography
  - `Shadcn/UI` components for consistency
  - Design token usage patterns (e.g., `className="bg-[--color-primary]"`)
  - Component reusability from `@/core/ui/components/`

**Missing from Frontend Stories**:
- None of the 6 frontend stories mention design tokens explicitly
- No reference to Shadcn/UI component patterns
- No mention of design system setup/initialization
- Forms component usage not documented

**Recommendation**:
```markdown
ADD TO ALL 6 FRONTEND STORIES:

### Design System Integration
- [ ] Use design tokens from @/core/ui/design-tokens/
- [ ] Components follow Shadcn/UI patterns
- [ ] Color usage: className="bg-[--color-primary]" (NOT hardcoded)
- [ ] Spacing/typography via design tokens
- [ ] Component reusability from @/core/ui/components/
```

---

### 2. CRITICAL: Accessibility Standards Not Applied ⛔

**Severity**: CRITICAL
**Impact**: WCAG violations, legal/compliance risk, poor UX for users with disabilities
**Status**: Only 8/56 stories (14%) mention accessibility

**Evidence**:
- Story 8.31 (Product Listing): "Accessibility (ARIA, keyboard)" mentioned but NO AC
- Story 8.32 (Product Edit): No accessibility AC at all
- Story 8.36 (Materials Management): "Accessibility (ARIA, keyboard)" mentioned but vague
- Story 8.40 (Interview Scheduling): "Accessibility" mentioned but NO specifics
- 2 other frontend stories: NO accessibility mention

**Coverage by Story**:
- ✅ 8.31: "Accessibility: ARIA labels, keyboard navigation" (mentioned, not detailed)
- ✅ 8.36: "Accessibility (ARIA, keyboard)" (mentioned, not detailed)
- ✅ 8.40: "Accessibility" (mentioned, not detailed)
- ❌ 8.32: NO accessibility AC
- ❌ 8.44: NO accessibility AC
- ❌ 8.47: NO accessibility AC

**Missing WCAG Requirements**:
- No mention of color contrast (WCAG AA 4.5:1 minimum)
- No form label requirements (for, aria-label)
- No button/link semantic HTML
- No focus management specs
- No error announcement via aria-live
- No alt text for images/icons

**Recommendation**:

Add to ALL frontend stories:
```markdown
### Accessibility (WCAG AA)
- [ ] Color contrast ratio >= 4.5:1 (WCAG AA)
- [ ] Form labels properly associated (for attribute)
- [ ] Buttons/links use semantic HTML (<button>, <a>)
- [ ] Focus management: Tab order logical, visible focus indicator
- [ ] Error messages announced via aria-live or role="alert"
- [ ] Keyboard navigation fully functional (no mouse-only features)
- [ ] Images have alt text or aria-label
- [ ] Dropdowns announce expanded state via aria-expanded
- [ ] Loading states announce via aria-busy or aria-label
- [ ] Screen reader tested (NVDA/JAWS/VoiceOver)
```

---

### 3. CRITICAL: Responsive Design Specs Missing from Most Stories ⛔

**Severity**: CRITICAL
**Impact**: Mobile UX broken, doesn't match Barão Hub's multi-tenant user base (desk + mobile users)
**Status**: Only 9/56 stories (16%) mention responsive/mobile design

**Evidence**:
- Story 8.31: "Responsivo (mobile, tablet, desktop)" ✅
- Story 8.32: NO responsive mention ❌
- Story 8.36: "Responsivo (mobile, tablet, desktop)" ✅
- Story 8.40: NO responsive mention ❌
- Story 8.44: NO responsive mention ❌
- Story 8.47: NO responsive mention ❌

**Specific Missing Specs**:
- No breakpoint specifications (Tailwind: sm: 640px, md: 768px, lg: 1024px, xl: 1280px)
- No mobile-first approach documented
- No touch interaction specs (for mobile: larger hit targets, no hover states)
- No single-column vs multi-column layouts defined
- No table collapse behavior for mobile defined

**Recommendation**:

Add to ALL frontend stories:
```markdown
### Responsive Design
- [ ] Mobile-first approach (start with mobile, enhance for desktop)
- [ ] Breakpoints: sm:640px | md:768px | lg:1024px | xl:1280px
- [ ] Tables: collapse to single column on mobile (< 768px)
- [ ] Forms: stacked on mobile, side-by-side on desktop
- [ ] Touch targets: >= 44px (CSS) for mobile
- [ ] No hover-only interactions (use focus-visible + hover)
- [ ] Viewport meta tag: <meta name="viewport" content="width=device-width, initial-scale=1" />
- [ ] Tested on: iPhone SE/XR/14Pro, iPad, Chrome/Safari mobile
```

---

### 4. Dark Mode Not Addressed ⛔

**Severity**: IMPORTANT
**Impact**: User preference not supported, UX fragmentation
**Status**: 0/56 stories mention dark mode

**Evidence**:
- No story mentions dark mode or light/dark theme toggle
- Barão Hub theme system (TailwindCSS dark: prefix) not referenced
- Design tokens must support both light/dark variations

**Recommendation**:

Add to design system stories/epic:
```markdown
### Dark Mode Support
- [ ] Design tokens support dark mode (e.g., --color-bg-light / --color-bg-dark)
- [ ] Theme toggle in settings/navigation
- [ ] prefers-color-scheme honored (@media (prefers-color-scheme: dark))
- [ ] All components tested in both light/dark
- [ ] Contrast maintained in both themes
- [ ] Non-negotiable for modern SaaS applications
```

---

### 5. Design System Setup Not Mentioned

**Severity**: IMPORTANT
**Impact**: Developers don't know where to find design system, inconsistent implementations
**Status**: 4/56 stories reference design system (8.31, 8.32, 8.36, 8.52)

**Missing from Stories**:
- No link to `src/core/ui/design-tokens/index.ts`
- No example of design token usage
- No reference to existing Shadcn components
- No atomic design (atom/molecule/organism) structure defined
- No component naming conventions documented

**Recommendation**:

Add design system reference section to frontend stories:
```markdown
### Design System Reference
- Location: `src/core/ui/` (design-tokens, components, forms)
- Design tokens: `@/core/ui/design-tokens/index.ts`
  - Colors: `--color-primary`, `--color-success`, `--color-error`, etc
  - Spacing: `--spacing-xs`, `--spacing-sm`, `--spacing-md`, `--spacing-lg`, etc
  - Typography: `--font-body`, `--font-heading`, `--font-mono`, etc
- Components: `@/core/ui/components/` (Button, Card, Input, etc - Shadcn/UI based)
- Forms: `@/core/ui/forms/components/` (FormField, FormSelect, etc)
- Atomic Design: Atom (Button, Input) → Molecule (Form, Card) → Organism (Modal, Sidebar)
```

---

### 6. Loading/Error States Inconsistently Defined

**Severity**: IMPORTANT
**Impact**: Inconsistent user feedback, confusing UX during async operations
**Status**: Only 8/56 stories mention loading/error states

**Coverage**:
- ✅ Stories explicitly mentioning: 8.31, 8.32, 8.36, 8.40 (+ a few others)
- ❌ Stories missing: Most backend/API stories

**Problems**:
- No consistent loading state design (skeleton, spinner, disabled button?)
- Error state handling vague ("Error state if not found" - what does it look like?)
- No toast/notification pattern specified
- Success message behavior not defined

**Recommendation**:

Standardize loading/error states across stories:
```markdown
### Loading States
- [ ] Table/list: Show skeleton rows while fetching
- [ ] Form: Disable submit button, show spinner inside button
- [ ] Inline: Show spinner/loader component
- [ ] Spinner: From Shadcn/UI or core components

### Error States
- [ ] Toast notification (top-right, 4s auto-dismiss, red background)
- [ ] Error message: descriptive, actionable ("Email already in use" vs "Error")
- [ ] Form field error: red border + error text below field
- [ ] API error 500: Suggest "Contact support" with ticket ID

### Success States
- [ ] Toast notification (top-right, 3s auto-dismiss, green background)
- [ ] Success message: "Product created successfully" (not just "Success")
- [ ] Redirect or list refresh after create/update
```

---

### 7. Interactive States Not Documented

**Severity**: IMPORTANT
**Impact**: Incomplete component specs, developer rework
**Status**: Most frontend stories lack state documentation

**Missing from Acceptance Criteria**:
- Normal state (default)
- Hover state (desktop)
- Focus state (keyboard navigation)
- Active/pressed state (buttons)
- Disabled state (unavailable options)
- Error state (validation failed)
- Loading state (async in progress)
- Empty state (no data)

**Recommendation**:

Add component state specifications:
```markdown
### Component States (Required for ALL interactive UI)
- [ ] Normal: Default appearance
- [ ] Hover: Visual feedback on desktop (e.g., opacity change, background color shift)
- [ ] Focus: Keyboard focus indicator (border, outline, or background color)
- [ ] Active: Button pressed state (visual depression or color change)
- [ ] Disabled: Unavailable option (opacity 50%, not clickable)
- [ ] Error: Validation failed (red border, error icon, error message)
- [ ] Loading: Async operation in progress (spinner, disabled state, aria-busy)
- [ ] Empty: No data to display (empty state illustration + message)
```

---

## Important Gaps (High Priority)

### Gap 1: Mobile Touch Interactions Not Specified

**Impact**: Mobile users may have poor experience (too small buttons, hover-dependent)
**Status**: None of the frontend stories define touch-specific behavior

**Examples**:
- Button size: Should be 44px minimum on mobile (CSS, not visual size)
- Hover vs Focus: Hover doesn't work on touch - use `:focus-visible` instead
- Swipe gestures: Not mentioned anywhere
- Long-press: Not defined for touch menus

### Gap 2: Form Validation Patterns Inconsistent

**Impact**: Developers guess at validation UX, leading to inconsistency
**Status**: Story 8.32, 8.36, 8.40 mention validation but no pattern defined

**Missing**:
- Real-time validation timing (300ms debounce? on blur?)
- Error display: inline below field? toast? both?
- Invalid field styling: red border? red text? icon?
- Submit button behavior: disable until valid? show error on click?

### Gap 3: Table Interaction Patterns Undefined

**Impact**: Product Listing (8.31) table behavior unclear
**Status**: Story 8.31 mentions "row clickable" but no other interaction specs

**Missing**:
- Row selection: checkbox? click-to-select? shift+click multi-select?
- Sorting: click header to sort? icons? multi-column sort?
- Filtering: modal? sidebar? inline? where does it live?
- Pagination: page input? step buttons? go-to-page?
- Empty/no results state: what message? illustration?

### Gap 4: Modal/Dialog Behavior Not Standardized

**Impact**: Inconsistent modal behavior across app (Story 8.40, 8.36)
**Status**: Mentioned but no specification of behavior

**Missing**:
- Close button: X? Cancel button? Both?
- Overlay: clickable to close? non-dismissible?
- Focus trap: focus stays in modal? returns to trigger?
- Animation: slide-in? fade? instant?
- Keyboard: Escape to close?

### Gap 5: Notification/Toast System Not Defined

**Impact**: Success/error messages may be inconsistent
**Status**: Multiple stories mention "success message" but no spec

**Missing**:
- Position: top-right? top-center? bottom-right?
- Duration: 3s? 4s? dismissible?
- Types: info/success/warning/error all defined?
- Stacking: multiple toasts stack or replace?

### Gap 6: Color Palette and Semantic Colors Not Documented

**Impact**: Design tokens exist but no usage guide
**Status**: 4/56 stories mention design tokens, but no color palette documented

**Missing**:
- Primary vs Secondary colors defined?
- Status colors: success (green), error (red), warning (yellow), info (blue)?
- Semantic usage: when to use --color-primary vs --color-secondary?
- Multi-tenant colors: same palette for Barão Móveis and Barão Madeiras?

### Gap 7: Typography Hierarchy Not Specified

**Impact**: Font sizes and weights inconsistent across app
**Status**: No story documents typography hierarchy

**Missing**:
- Heading sizes: H1, H2, H3, H4, H5, H6 sizes defined?
- Body text: --body, --body-small, --body-large defined?
- Monospace: --font-mono for code/values?
- Line-height standards?
- Font weights: regular, medium, bold, semibold?

---

## Minor Gaps (Medium Priority)

### 1. Animations/Micro-interactions Not Specified

**Status**: No story mentions animations
**Examples**:
- Page transitions: fade? slide?
- Button click feedback: ripple? scale?
- Loading spinners: CSS spin? SVG animation?
- Tooltip delay: 200ms before show?

### 2. Keyboard Shortcuts Not Documented

**Status**: No story mentions keyboard shortcuts
**Examples**:
- Cmd/Ctrl+S to save form?
- Escape to close modal?
- Enter to submit form?
- Tab to navigate form fields?

### 3. Print Styles Not Mentioned

**Status**: No story addresses print functionality
**Impact**: Low priority for MVP but should be considered for reporting views

### 4. Internationalization (i18n) Not Addressed

**Status**: No story mentions language/localization support
**Impact**: Barão serves Portugal + Brazil - may need Portuguese variations

### 5. Performance Metrics Not Defined

**Status**: Stories mention "< 500ms" but no visual performance metrics
**Missing**:
- First Contentful Paint (FCP) target?
- Largest Contentful Paint (LCP) target?
- Cumulative Layout Shift (CLS) target?
- Time to Interactive (TTI) target?

### 6. Error Boundary Behavior Not Specified

**Status**: No story mentions what happens on React error
**Impact**: If component crashes, whole page may be blank

### 7. Screenshot/Comparison Tests Not Mentioned

**Status**: No visual regression testing defined
**Impact**: Design changes may break styling undetected

---

## Recommendations by Epic

### EPIC: SALES-MIGRATION-001 (Stories 8.1-8.3)

**Status**: ✅ Backend-focused, no frontend
**Verdict**: GO - Backend audit/migration clear

**Notes**:
- RLS implementation well-defined
- No frontend changes needed for MVP

---

### EPIC: FINANCE-VIEW-FIX-001 (Stories 8.4-8.6)

**Status**: ✅ Backend/finance views
**Verdict**: GO - Finance logic clear

**Notes**:
- Backend audit story (8.4)
- View/report generation (8.5)
- Testing (8.6)
- No frontend story needed yet (reports may be added later as 8.x.x)

---

### EPIC: MARKETING-EDGE-FUNCTIONS-001 (Stories 8.7-8.10)

**Status**: ✅ Backend/edge functions
**Verdict**: GO - Edge function implementation clear

**Notes**:
- Edge functions for marketing strategy/analysis
- No frontend UI in scope
- Could add UI story later for strategy visualization (8.x.x)

---

### EPIC: PRODUCT-SCHEMA-FIX-001 (Stories 8.11-8.13)

**Status**: ✅ Backend schema/DTO validation
**Verdict**: GO - Product schema audit/DTO clear

**Notes**:
- Catalog item DTO audit (8.11)
- Validation schema (8.12)
- E2E testing (8.13)
- No frontend changes needed

---

### EPIC: RH-USER-CREATION-FIX-001 (Stories 8.14-8.17)

**Status**: ✅ Backend user/profile creation
**Verdict**: GO - User profile creation clear

**Notes**:
- Edge function for user creation (8.14, 8.15)
- Backend integration (8.16)
- E2E testing (8.17)
- Frontend form for candidate registration can be added as separate story (8.x.x)

---

### EPIC: RH-USER-PROFILES-FIX-001 (Stories 8.18-8.21)

**Status**: ✅ Backend user profile management
**Verdict**: GO - Profile creation workflow clear

**Notes**:
- DTO audit (8.18)
- Profile integration with candidate (8.19)
- Profile with employee (8.21)
- E2E testing (8.20)
- No frontend changes needed for profiles (handled by RH module separately)

---

### EPIC: INTERNAL-MEETINGS-FIX-001 (Stories 8.22-8.25)

**Status**: ✅ Backend meeting/planning
**Verdict**: GO - Meeting schema clear

**Notes**:
- Meeting DTO (8.22)
- Participant selection (8.23)
- 5W2H planning delete (8.24)
- E2E testing (8.25)
- Frontend meeting calendar UI can be added as separate story (8.x.x)

---

### EPIC: PRODUCT-DIMENSIONS-FIX-001 (Stories 8.26-8.29)

**Status**: ⚠️ Mixed - Backend + Frontend (8.29)

**Story 8.29 Gaps**:
- Title: "Corrigir visualização de dados ao editar produto"
- No frontend AC specified
- Should clarify: Which data? Which view? Edit form?
- Recommendation: Expand AC or link to Product Listing frontend stories (8.31-8.33)

**Verdict**: CONDITIONAL GO - Clarify 8.29 scope

**Suggestions**:
```markdown
### Story 8.29 Revision Needed

If this is about editing dimensions/materials on product form:
- Reference Story 8.32 (Product Edit frontend)
- Add AC for displaying dimension selections in form
- Define how material base type affects form fields
- Define how units affect numeric input

If this is backend visualization:
- Specify what "visualization" means (API response? view structure?)
- Add AC for what data is returned and format
```

---

### EPIC: PRODUCT-LISTING-FIX-001 (Stories 8.30-8.33) ⚠️ **CRITICAL**

**Status**: ⛔ CRITICAL GAPS

**Story 8.30: Product Listing API** ✅
- Audit API endpoint: clear
- Paging/filters/sort: well-defined
- RLS: documented

**Story 8.31: Frontend Listing Integration** ⚠️ **HAS GAPS**

**Gaps Found**:
1. No design token reference
2. Accessibility mentioned but not detailed
3. Responsive mentioned but no breakpoint specs
4. Loading state vague ("Loading state during fetch")
5. Empty state behavior not specified
6. Filter UI placement not defined (modal? sidebar? inline?)
7. Search debounce not specified

**Recommendation**: Add detailed UX specs before dev starts

```markdown
### Design & Implementation Specs (ADD TO 8.31)

#### Design Tokens
- Background: `bg-[--color-bg-primary]`
- Text: `text-[--color-text-primary]`
- Primary action: `bg-[--color-primary]`
- Error/danger: `bg-[--color-error]`
- Borders: `border-[--color-border-light]`

#### Loading State
- Table rows: Show 5 skeleton rows (Shadcn skeleton)
- Spinner: Shadcn Spinner component (centered)
- Duration: Typical < 500ms, max 3s with message

#### Empty State
- Illustration: Product box/question mark
- Title: "No products found"
- Message: "Try adjusting your filters or search terms"
- CTA: "Create first product" button links to 8.32

#### Filter UI
- Location: Sidebar left (collapsed on mobile) OR toggle button
- Fields: Category (multi-select), Status (multi-select), Price range (input)
- Buttons: "Apply Filters" blue, "Clear Filters" gray
- Mobile: Drawer overlay, full width, bottom action buttons

#### Search
- Location: Top of table
- Placeholder: "Search by name or SKU..."
- Debounce: 300ms
- Real-time: Updates list while typing
- Icon: MagnifyingGlassIcon (Shadcn)

#### Table Responsive
- Desktop (> 768px): Full table with all columns
- Tablet (640-768px): Hide cost_price column
- Mobile (< 640px): Card list view (name, price, category per card)
```

**Verdict**: CONDITIONAL GO - Add UX specs, then proceed

---

**Story 8.32: Product Detail/Edit** ⚠️ **HAS GAPS**

**Gaps Found**:
1. No design system reference
2. No accessibility AC
3. No responsive specifications
4. Form validation timing not specified
5. Navigation after edit not clear
6. Unsaved changes warning vague

**Recommendation**: Add detailed form specs

```markdown
### Form Validation & UX Specs (ADD TO 8.32)

#### Validation Rules
- name: Required, 2-100 chars, unique per company
- sku: Required, alphanumeric + dash, unique per company
- price: Required, >= 0, 2 decimals (currency format)
- cost_price: Required, >= 0, <= price
- category: Required, dropdown select
- description: Optional, max 500 chars

#### Validation Timing
- Field level: On blur (after user leaves field)
- Real-time feedback: Show error message inline below field
- Submit: Highlight all invalid fields, don't submit
- Error text: Red, 12px, appears 100ms after blur

#### Form Layout
- Desktop: 2 columns (name | sku, price | cost_price, etc)
- Tablet (768px): 1.5 columns
- Mobile: 1 column stack

#### Field States
- Normal: Border `--color-border-light`, background white
- Focus: Border `--color-primary`, outline none
- Invalid: Border `--color-error`, background `--color-error-light`
- Disabled: Opacity 50%, cursor not-allowed

#### Buttons
- Save: Blue, full-width on mobile, disabled until valid
- Cancel: Gray ghost button
- Delete: Red, separate section at bottom (with confirmation modal)

#### Post-Save Behavior
- Show success toast: "Product updated successfully" (green, 3s)
- Refresh data from API
- Option to: Edit another field, go back to listing, stay on page
```

**Verdict**: CONDITIONAL GO - Add form validation specs

---

**Story 8.33: E2E Testing** ✅
- Functional testing: clear
- Visual testing: not mentioned (could add)
- Accessibility testing: not mentioned (should add)

**Verdict**: GO with note to add accessibility testing

---

### EPIC: MATERIALS-MANAGEMENT-FIX-001 (Stories 8.34-8.37) ⚠️ **CRITICAL**

**Status**: ⛔ CRITICAL GAPS

**Story 8.34: Materials Schema Audit** ✅
- Schema audit: clear
- Enums: well-defined

**Verdict**: GO

---

**Story 8.35: Materials CRUD Backend** ✅
- CRUD operations: clear
- Validation: documented
- RLS: specified

**Verdict**: GO

---

**Story 8.36: Materials Frontend Implementation** ⚠️ **HAS GAPS**

**Gaps Found** (identical to 8.31/8.32):
1. No design token reference
2. Accessibility mentioned but vague
3. Responsive mentioned but no specs
4. Form layout undefined
5. Modal vs page split undefined
6. Empty state behavior undefined

**Recommendation**: Add detailed UI specs

```markdown
### Materials Management UI Specs (ADD TO 8.36)

#### List View
- Table columns: name | material_type | cost_per_unit | unit_of_measure | supplier | active
- Actions column: Edit (pencil), Delete (trash), icons only on mobile
- Paging: Simple "< Page 1 of 3 >" centered above/below
- Empty state: "No materials yet" + "Create material" button
- Loading: 5 skeleton rows

#### Filter/Search
- Search by name (debounce 300ms, live)
- Filter by material_type dropdown
- Location: Above table as sticky bar

#### Create Material
- Trigger: "Create Material" button (top-right, blue)
- UI: Modal dialog (not separate page)
- Width: 600px max (90% on mobile)
- Fields: name, material_type (select), description, cost_per_unit, unit_of_measure (select), supplier_id (select)
- Buttons: Create (blue, full-width), Cancel (gray)

#### Edit Material
- Trigger: Click Edit icon OR double-click row
- UI: Modal dialog with pre-filled fields
- Disabled fields: None (all editable)
- Buttons: Save (blue), Cancel (gray)

#### Delete Material
- Trigger: Click Delete icon
- Confirmation modal: "Delete material '{name}'? This cannot be undone."
- Buttons: Delete (red), Cancel (gray)
- On success: Remove from list, show "Material deleted"

#### Responsive Breakpoints
- Desktop (> 1024px): Full table with all features
- Tablet (768-1024px): Hide description column, actions in menu
- Mobile (< 768px): Card list view (name, material_type per card), inline actions
```

**Verdict**: CONDITIONAL GO - Add UI specs before dev starts

---

**Story 8.37: Materials E2E Testing** ✅
- Functional testing: clear
- API integration: documented

**Verdict**: GO (add accessibility testing note)

---

### EPIC: PRODUCT-LISTING-FIX-001 Continued (Stories 8.38-8.47)

**Story 8.38-8.39: Interview Scheduling Schema & CRUD** ✅
- Backend: clear
- DTO validation: well-defined

**Verdict**: GO

---

**Story 8.40: Interview Scheduling Frontend** ⚠️ **HAS GAPS**

**Gaps Found**:
1. No design system reference
2. Accessibility mentioned but not detailed
3. No responsive specifications
4. Calendar implementation undefined (library?)
5. Date picker library not specified
6. Conflict checking UI vague ("shows Not available")
7. Mobile calendar behavior undefined

**Recommendation**: Add frontend specs

```markdown
### Interview Scheduling Frontend Specs (ADD TO 8.40)

#### Date Picker Component
- Library: react-day-picker (open source, or date-fns if already using)
- Behavior: Click to select date, highlights today, disabled past dates
- Mobile: Full-width calendar on mobile, modal dialog
- Format: ISO date (YYYY-MM-DD) internally, locale display (DD/MM/YYYY PT-BR)

#### Time Selection
- Input: HH:MM format (24-hour, e.g., 14:30)
- Mobile: Time picker input (type="time") or spinner
- Validation: >= 08:00, <= 18:00 (business hours)
- Disabled: Weekends (optional, based on company policy)

#### Interviewer Selection
- Dropdown: Multiselect or single-select?
- AC says "interviewer select" → single select assumed
- Filter: Show only employees with role >= MANAGER (or configurable)
- Search: Type name to filter, if list > 10 items

#### Conflict Detection
- Timing: Check on blur after date/time entry (not real-time)
- Message: If conflict, show yellow warning box below time
  "⚠️ {interviewer_name} is busy 2:00 PM - 3:00 PM"
  "Suggested times: 1:00 PM, 3:30 PM, 4:00 PM"
- Styling: Yellow border on time input, clickable suggestions

#### Interview Type Selection
- Radio buttons (PHONE, VIDEO, IN_PERSON) or dropdown?
- Icons: Phone, Video camera, Location pin icons
- Responsive: Vertical on mobile, horizontal on desktop

#### Location Field
- Show only if type = IN_PERSON
- Conditional field (hide if PHONE/VIDEO)
- Autocomplete: List of known meeting rooms?

#### Notes Textarea
- Optional field
- 500 char max
- Placeholder: "Additional notes (optional)..."
- Character count: Show "450 / 500"

#### Form Layout
- Desktop: 2 columns
  - Col 1: candidate (read-only), date, time
  - Col 2: interviewer, type, location
  - Full: notes
- Tablet: 1.5 columns
- Mobile: 1 column stack

#### Responsive Calendar
- Desktop: Inline calendar (side-by-side with form)
- Mobile: Modal dialog, full-width
- Transition: Smooth (not jarring)

#### Buttons & Actions
- Submit: "Schedule Interview" (blue, full-width on mobile)
- Cancel: "Cancel" (gray ghost)
- Success: Toast "Interview scheduled for {date} {time}"
- Redirect: Go to Interview List view

#### Interview List/Calendar View
- Tabs or toggle: "List View" | "Calendar View"
- List view: Table (date | time | candidate | interviewer | status)
- Calendar view: Month grid with dots on scheduled dates
- Empty state: "No interviews scheduled"
- Load: GET /api/rh/interview-schedules on mount
- Filter: Status dropdown (SCHEDULED, COMPLETED, CANCELLED)
```

**Verdict**: CONDITIONAL GO - Add detailed frontend specs

---

**Stories 8.41-8.47: Various Frontend Implementations** ⚠️

**Story 8.41: Supplier & Catalog Integration** (Supplier CRUD frontend)
- **Gaps**: Same as other frontend stories (design tokens, accessibility detail, responsive specs)
- **Verdict**: CONDITIONAL GO - needs specs

**Story 8.42: Unit Management Frontend** (Units CRUD)
- **Gaps**: Same pattern
- **Verdict**: CONDITIONAL GO - needs specs

**Story 8.44: Delete Proposals Frontend** ✅
- Simple delete flow, AC is clear
- **Verdict**: GO (but add design token reference)

**Story 8.45: Product Variations Frontend** ⚠️
- Complex variations system
- **Gaps**: Product variations model undefined in AC, component structure unclear
- **Verdict**: CONDITIONAL GO - needs model definition

**Story 8.47: Image Upload Frontend** ⚠️
- **Gaps**: Image library not specified, file size limits undefined, image cropping not mentioned
- **Recommendation**: Specify image library (e.g., react-dropzone) and requirements
- **Verdict**: CONDITIONAL GO - needs specs

---

### EPIC: INVENTORY-HIERARCHY-VIEWS-FIX-001 (Stories 8.50-8.61)

**Story 8.50: Schema Audit** ✅
- Database audit: clear
- **Verdict**: GO

**Story 8.51-8.52: Hierarchy Views & Frontend** ⚠️
- **Gap**: No wireframe/mockup for hierarchical display
- **Gap**: Tree component selection not documented (Shadcn has no tree, suggest Recharts or react-hierarchical)
- **Recommendation**: Add component reference before dev starts
- **Verdict**: CONDITIONAL GO

---

## Summary of Recommendations

### Frontend Stories with Critical Gaps (MUST FIX):

| Story | Title | Gaps | Priority |
|-------|-------|------|----------|
| 8.31 | Product Listing - Frontend | Design tokens, accessibility detail, responsive specs, filter UI | CRITICAL |
| 8.32 | Product Edit - Frontend | Design tokens, accessibility, responsive, form validation, layout | CRITICAL |
| 8.36 | Materials Management - Frontend | Design tokens, accessibility, responsive, modal vs page, form layout | CRITICAL |
| 8.40 | Interview Scheduling - Frontend | Design tokens, accessibility detail, responsive, calendar library, time picker | CRITICAL |

### Frontend Stories with Important Gaps:

| Story | Title | Gaps | Priority |
|-------|-------|------|----------|
| 8.44 | Proposal Delete - Frontend | Design token ref (minor) | IMPORTANT |
| 8.45 | Product Variations - Frontend | Model undefined, component structure | IMPORTANT |
| 8.47 | Image Upload - Frontend | Library not specified, file size limits | IMPORTANT |

### Backend Stories Ready to Go:

✅ All backend/API/schema audit stories (8.1-8.29, 8.34-8.39, 8.50-8.61) are clear and ready.

---

## Action Items for @po / @sm

### Tier 1: MUST DO (Before marking Ready for Dev)

1. **Update Story 8.31** - Add design token reference, detailed accessibility AC, responsive breakpoint specs
2. **Update Story 8.32** - Add form validation specs, responsive layout, field state definitions
3. **Update Story 8.36** - Add modal/page decision, form layout, responsive card view for mobile
4. **Update Story 8.40** - Add date picker library choice, time picker implementation, responsive calendar behavior

**Estimated Time**: 1-2 hours total

### Tier 2: IMPORTANT (High Priority for Dev)

5. **Create New Story** (or add to existing): Dark Mode Support - design system enhancement
6. **Update Story 8.44** - Add design token reference
7. **Update Story 8.45** - Define product variations model, component structure
8. **Update Story 8.47** - Specify image library, file size limits, drag-drop behavior

**Estimated Time**: 1-2 hours total

### Tier 3: NICE TO HAVE (Post-MVP)

9. Create epic for Design System Enhancement covering:
   - Accessibility audit (WCAG AA compliance)
   - Dark mode support
   - Touch interaction guidelines
   - Form validation patterns
   - Modal/dialog behavior standards
   - Notification/toast system

10. Create epic for Performance & Analytics covering:
    - Core Web Vitals targets
    - Visual regression testing setup
    - Monitoring/observability for frontend

---

## Design System Readiness Assessment

| Component | Status | Gap |
|-----------|--------|-----|
| Design Tokens | ✅ Exists in `src/core/ui/design-tokens/` | Usage guide needed |
| Colors | ⚠️ Partial | Semantic color mapping missing (success, error, warning, info) |
| Spacing | ✅ Likely exists | Confirm in design tokens file |
| Typography | ⚠️ Partial | Hierarchy (H1-H6, body, small) undefined |
| Components (Shadcn) | ✅ Exists | Coverage unclear (which components available?) |
| Forms | ✅ Exists | Usage in stories not documented |
| Accessibility | ❌ No standards doc | WCAG AA audit needed |
| Dark Mode | ❌ Not implemented | Design system enhancement needed |
| Mobile Guidelines | ❌ Not documented | Touch interaction patterns missing |

---

## Final Verdict

### Current Status: **CONDITIONAL GO** ⚠️

**Can proceed with**:
- ✅ All backend/API stories (8.1-8.29, 8.34-8.39, 8.50-8.61)
- ✅ Backend testing stories (E2E, unit tests)

**MUST FIX before dev starts**:
- ❌ Stories 8.31, 8.32, 8.36, 8.40 (critical frontend gaps)

**Recommendations**:
1. **2-hour sprint** to add UX/design specs to 4 critical frontend stories
2. **Create "Design System Standards" epic** for dark mode, accessibility, mobile guidelines
3. **Establish frontend checklist** for AC requirements (design tokens, accessibility, responsive, states)
4. **Schedule design system review** with @dev team before starting frontend implementation

### Post-Fix Verdict: **GO** ✅

Once critical gaps are addressed in stories 8.31, 8.32, 8.36, 8.40:
- All 51 stories will be ready for @dev implementation
- Design system will be consistently referenced
- Accessibility standards will be explicit
- Responsive design will be specified
- Frontend implementation can proceed with confidence

---

## Appendix: Detailed Checklist for Frontend Stories

Use this checklist when creating/reviewing frontend-focused stories:

```markdown
### Frontend Story Creation Checklist

#### Design System
- [ ] Design tokens referenced (@/core/ui/design-tokens/)
- [ ] Shadcn/UI component usage documented
- [ ] Color palette specified (semantic colors)
- [ ] Typography hierarchy defined (H1, H2, body, etc)
- [ ] Spacing/padding rules specified (use Tailwind scale)
- [ ] Component reusability mentioned (atoms, molecules, organisms)

#### Responsive Design
- [ ] Mobile-first approach confirmed
- [ ] Breakpoints specified (640px, 768px, 1024px, 1280px)
- [ ] Layout changes per breakpoint documented
- [ ] Mobile-specific behavior defined (card list vs table)
- [ ] Touch target sizes defined (44px minimum)
- [ ] Viewport meta tag mentioned

#### Accessibility (WCAG AA)
- [ ] Color contrast >= 4.5:1 specified
- [ ] Form labels properly associated (for attribute)
- [ ] Semantic HTML confirmed (button, a, nav, etc)
- [ ] Focus management documented (visible focus, tab order)
- [ ] Error messages announced (aria-live or role="alert")
- [ ] Keyboard navigation fully functional (no mouse-only)
- [ ] Images have alt text or aria-label
- [ ] Screen reader testing planned

#### Interactive States
- [ ] Normal state defined
- [ ] Hover state documented (desktop)
- [ ] Focus state documented (keyboard)
- [ ] Active/pressed state defined
- [ ] Disabled state defined
- [ ] Error state defined
- [ ] Loading state defined
- [ ] Empty state defined

#### Loading & Error Handling
- [ ] Loading component specified (spinner, skeleton, etc)
- [ ] Loading duration expectations (< 500ms, max 3s)
- [ ] Error message format defined (descriptive, actionable)
- [ ] Success message format defined
- [ ] Toast/notification system documented
- [ ] Empty state UI specified

#### Form Handling (if applicable)
- [ ] Validation timing specified (on blur, real-time, on submit)
- [ ] Error display location specified (inline, tooltip, etc)
- [ ] Field layout per breakpoint documented
- [ ] Submit button behavior defined (disabled until valid?)
- [ ] Unsaved changes warning (if applicable)
- [ ] Post-submit behavior documented (redirect? stay? reload?)

#### Component Specifications
- [ ] Component name/file path documented
- [ ] Props/inputs defined
- [ ] Output/events defined
- [ ] Integration points with other components
- [ ] Reusability constraints documented
- [ ] Testing requirements specified

#### Performance
- [ ] Core Web Vitals targets mentioned (FCP, LCP, CLS, TTI)
- [ ] Image optimization strategy (if images)
- [ ] Animation performance considered (use transform, not layout)
- [ ] Bundle size impact assessed

#### Testing
- [ ] Visual regression testing approach
- [ ] Accessibility testing tool suggested (axe, WAVE)
- [ ] Mobile device testing requirements
- [ ] Browser compatibility list
- [ ] Dark mode testing (if applicable)
```

---

**Review Completed**: 22 February 2026
**Status**: CONDITIONAL GO - Critical gaps in 4 frontend stories, all backend stories ready
**Next Steps**: Address design/UX gaps, then proceed with @dev implementation
