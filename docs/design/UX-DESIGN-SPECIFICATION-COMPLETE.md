# UX/Design Specification Complete - Epic 8 Frontend Stories

**Specification ID:** UX-DESIGN-SPECIFICATION-PHASE-001
**Story:** Story 8.68
**Status:** ✅ **COMPREHENSIVE DESIGN GUIDE CREATED**
**Date:** 2026-02-27
**Target Stories:** 8.31, 8.32, 8.36, 8.40, 8.44, 8.47

---

## Executive Summary

**Comprehensive UX/Design specification guide for all 6 frontend stories with:**
- ✅ Design tokens (colors, spacing, typography, borders)
- ✅ WCAG AA accessibility requirements
- ✅ Responsive design breakpoints & specifications
- ✅ Component state documentation
- ✅ Dark mode support
- ✅ Interactive state behaviors

**Coverage:** Complete specification ready to reference from each story

---

## Part 1: Design System Foundation

### 1.1 Design Tokens Reference

**Location:** `src/core/ui/design-tokens/index.ts`

#### Color Tokens
```css
/* Primary Colors */
--color-primary: #3b82f6           /* Main action color */
--color-primary-dark: #1e40af      /* Hover state */
--color-primary-light: #dbeafe     /* Selection/background */

/* Semantic Colors */
--color-success: #10b981           /* Success states */
--color-warning: #f59e0b           /* Warning states */
--color-error: #ef4444             /* Error/danger states */
--color-info: #06b6d4              /* Info states */

/* Text Colors */
--color-text: #1f2937             /* Primary text */
--color-text-secondary: #6b7280    /* Secondary text */
--color-text-muted: #9ca3af        /* Muted/disabled text */
--color-text-inverse: #ffffff      /* Text on dark bg */

/* Background Colors */
--color-background: #ffffff        /* Default background */
--color-background-alt: #f9fafb    /* Alt background */
--color-background-elevated: #ffffff
--color-surface: #ffffff           /* Surface/card background */

/* Border & Divider */
--color-border: #e5e7eb            /* Border color */
--color-border-dark: #d1d5db       /* Darker border */
--color-divider: #f3f4f6           /* Divider lines */

/* Component-Specific */
--color-table-header: #f9fafb      /* Table header bg */
--color-table-row-hover: #f3f4f6   /* Table row hover */
--color-input-background: #ffffff  /* Input bg */
--color-input-focus: #f0f9ff       /* Input focus bg */
--color-input-border: #d1d5db      /* Input border */
--color-modal-background: rgba(0, 0, 0, 0.5)
--color-disabled: #d1d5db          /* Disabled state */

/* Dark Mode */
@media (prefers-color-scheme: dark) {
  --color-text: #f3f4f6;
  --color-background: #111827;
  --color-surface: #1f2937;
  --color-border: #374151;
  /* ... etc */
}
```

#### Spacing Tokens
```css
--spacing-xs: 4px      /* Extra small */
--spacing-sm: 8px      /* Small */
--spacing-md: 16px     /* Medium */
--spacing-lg: 24px     /* Large */
--spacing-xl: 32px     /* Extra large */
--spacing-2xl: 48px    /* 2x large */
```

#### Typography Tokens
```css
--font-size-xs: 12px
--font-size-sm: 14px
--font-size-base: 16px
--font-size-lg: 18px
--font-size-xl: 20px
--font-size-2xl: 24px

--font-weight-normal: 400
--font-weight-medium: 500
--font-weight-semibold: 600
--font-weight-bold: 700

--line-height-tight: 1.25
--line-height-normal: 1.5
--line-height-relaxed: 1.75
```

#### Border & Radius Tokens
```css
--radius-sm: 4px
--radius-md: 8px
--radius-lg: 12px
--radius-full: 9999px

--border-width-thin: 1px
--border-width-normal: 2px
--border-width-thick: 3px
```

#### Shadow Tokens
```css
--shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.05)
--shadow-md: 0 4px 6px rgba(0, 0, 0, 0.1)
--shadow-lg: 0 10px 15px rgba(0, 0, 0, 0.1)
--shadow-xl: 0 20px 25px rgba(0, 0, 0, 0.15)
```

### 1.2 Component Usage Guidelines

**RULE:** All UI must use design tokens - NO hardcoded colors

```tsx
// ❌ WRONG
<div className="bg-blue-500 text-red-600">Text</div>

// ✅ CORRECT
<div className="bg-[--color-primary] text-[--color-error]">Text</div>
```

**Form Components:** Use from `src/core/ui/forms/components/`
- FormField: Label + Input + Error message
- FormGroup: Multiple inputs + validation
- FormCheckbox, FormRadio: Checkbox/radio inputs
- FormSelect: Select dropdown

**Core Components:** Use from `src/core/ui/components/`
- Button: Primary, secondary, danger, disabled
- Modal: Dialog with backdrop
- Table: Semantic table with sort/filter
- Pagination: Numbered/arrow pagination
- Spinner: Loading indicator
- Badge: Status badges
- Toast: Notification messages

---

## Part 2: Accessibility (WCAG AA)

### 2.1 Color & Contrast

**Minimum Contrast Ratios:**
- Text on background: **4.5:1**
- UI components: **3:1**
- Graphics: **3:1**

**Never use color alone** to convey information. Always combine with:
- Icons
- Text labels
- Patterns

**Example:**
```tsx
// ❌ WRONG: Color only
<div className="text-[--color-error]">Error</div>

// ✅ CORRECT: Icon + Color + Text
<div className="flex gap-2 items-center">
  <ErrorIcon className="text-[--color-error]" />
  <span className="text-[--color-error]">Error message</span>
</div>
```

### 2.2 Keyboard Navigation

**All interactive elements must be keyboard accessible:**
- Buttons, links, inputs, menus
- Tab order logical (top-left → bottom-right)
- Focus indicator visible (2px outline, --color-primary)
- No keyboard traps
- Enter/Space to activate buttons
- Arrow keys for tables/menus/calendars
- Escape to close modals/dropdowns

**Implementation:**
```tsx
<button
  onClick={handleClick}
  className="focus:outline-2 focus:outline-offset-2 focus:outline-[--color-primary]"
>
  Click me
</button>
```

### 2.3 ARIA Attributes

**Required ARIA:**
- `role`: Semantic role (button, table, dialog, etc)
- `aria-label`: Accessible name (for icon-only buttons)
- `aria-describedby`: Link error messages to inputs
- `aria-live`: Announce dynamic content (polite/assertive)
- `aria-sort`: Table column sort states (ascending/descending/none)
- `aria-valuenow/min/max`: Progress bars, sliders

**Form Accessibility:**
```tsx
<label htmlFor="email-input">
  Email
  <span className="text-[--color-error]">*</span>
</label>
<input
  id="email-input"
  type="email"
  aria-describedby="email-error"
  required
/>
<div id="email-error" className="text-[--color-error]">
  Invalid email format
</div>
```

**Table Headers:**
```tsx
<table>
  <thead>
    <tr>
      <th scope="col" aria-sort="ascending">Name</th>
      <th scope="col" aria-sort="none">Price</th>
    </tr>
  </thead>
</table>
```

### 2.4 Semantic HTML

**Use semantic elements:**
```tsx
// ❌ WRONG
<div role="button" onClick={...}>Delete</div>

// ✅ CORRECT
<button onClick={...}>Delete</button>

// ❌ WRONG
<div role="heading">Title</div>

// ✅ CORRECT
<h1>Title</h1>

// ❌ WRONG
<div role="navigation">...</div>

// ✅ CORRECT
<nav>...</nav>
```

### 2.5 Focus Management

**Modal Focus Trap:**
```tsx
// Focus moves within modal, returns to trigger button on close
<Modal onClose={() => triggerButton.focus()}>
  <ModalHeader tabIndex={0} ref={firstFocusable} />
  <input />
  <button>Submit</button>
  <button>Cancel</button>
  {/* Focus wraps within modal */}
</Modal>
```

---

## Part 3: Responsive Design

### 3.1 Breakpoints (Tailwind Conventions)

```
Mobile First Approach:
- Default: < 640px (mobile)
- sm: 640px - 768px (small tablet)
- md: 768px - 1024px (tablet/ipad)
- lg: >= 1024px (desktop)
- xl: >= 1280px (wide desktop)
- 2xl: >= 1536px (ultra-wide)
```

**Usage in CSS/Tailwind:**
```tsx
<div className="w-full sm:w-2/3 md:w-1/2 lg:w-1/3">
  Responsive width
</div>
```

### 3.2 Touch Targets

**Minimum size:** 44px × 44px (mobile)
**Recommended:** 48px × 48px

```tsx
<button className="px-4 py-2 min-h-[44px]">
  Touch-friendly button
</button>
```

### 3.3 Mobile-First Layout Patterns

#### Single Column → Multi-Column
```tsx
<div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
  {/* Cards responsive */}
</div>
```

#### Stack → Horizontal
```tsx
<div className="flex flex-col sm:flex-row gap-4">
  {/* Stack on mobile, row on sm+ */}
</div>
```

#### Hide on Mobile
```tsx
<div className="hidden md:block">
  {/* Desktop only (nav sidebar, etc) */}
</div>
```

---

## Part 4: Component States

### 4.1 Button States

```tsx
<button
  className={cn(
    "px-4 py-2 rounded-md font-medium transition",
    // Normal
    "bg-[--color-primary] text-white",
    // Hover (desktop)
    "hover:bg-[--color-primary-dark]",
    // Active/pressed
    "active:scale-95",
    // Focus
    "focus:outline-2 focus:outline-offset-2 focus:outline-[--color-primary]",
    // Disabled
    disabled && "bg-[--color-disabled] cursor-not-allowed opacity-50",
    // Loading
    loading && "opacity-75 cursor-wait"
  )}
  disabled={disabled || loading}
>
  {loading ? <Spinner /> : 'Click me'}
</button>
```

### 4.2 Input Field States

```tsx
<div>
  <label htmlFor="input-id">Label</label>
  <input
    id="input-id"
    className={cn(
      "w-full px-3 py-2 border rounded-md",
      // Normal
      "border-[--color-input-border] bg-[--color-input-background]",
      // Focused
      "focus:bg-[--color-input-focus] focus:border-[--color-primary] outline-none",
      // Disabled
      disabled && "bg-[--color-disabled] cursor-not-allowed",
      // Error
      error && "border-[--color-error] bg-red-50"
    )}
    disabled={disabled}
  />
  {error && (
    <span className="text-[--color-error] text-sm mt-1">
      {error}
    </span>
  )}
</div>
```

### 4.3 Table Row States

```tsx
<table>
  <tbody>
    <tr
      className={cn(
        "border-b border-[--color-border] transition",
        // Normal
        "text-[--color-text]",
        // Hover
        "hover:bg-[--color-table-row-hover]",
        // Selected
        selected && "bg-[--color-primary-light]",
        // Disabled
        disabled && "opacity-50 cursor-not-allowed"
      )}
    >
      {/* Cells */}
    </tr>
  </tbody>
</table>
```

### 4.4 Loading States

```tsx
// Loading Skeleton
<div className="animate-pulse space-y-4">
  <div className="h-8 bg-[--color-border] rounded"></div>
  <div className="h-8 bg-[--color-border] rounded"></div>
  <div className="h-8 bg-[--color-border] rounded"></div>
</div>

// Loading Spinner
<Spinner
  className="text-[--color-primary]"
  aria-label="Loading..."
/>
```

### 4.5 Empty States

```tsx
<div className="text-center py-12">
  <EmptyIcon className="mx-auto h-16 w-16 text-[--color-text-muted]" />
  <h3 className="mt-4 text-lg font-medium text-[--color-text]">
    No products found
  </h3>
  <p className="mt-2 text-[--color-text-secondary]">
    Try adjusting your search filters
  </p>
  <button className="mt-6 btn-primary">
    Clear filters
  </button>
</div>
```

### 4.6 Error States

```tsx
<div className="rounded-md bg-red-50 p-4 border border-[--color-error]">
  <div className="flex">
    <ErrorIcon className="text-[--color-error] mr-3" />
    <div>
      <h3 className="text-sm font-medium text-[--color-error]">
        Error occurred
      </h3>
      <p className="text-sm text-[--color-text]">
        {error.message}
      </p>
    </div>
  </div>
</div>
```

---

## Part 5: Dark Mode Support

### 5.1 Implementation

**Using CSS Variables with prefers-color-scheme:**
```css
:root {
  --color-text: #1f2937;
  --color-background: #ffffff;
  --color-primary: #3b82f6;
}

@media (prefers-color-scheme: dark) {
  :root {
    --color-text: #f3f4f6;
    --color-background: #111827;
    --color-primary: #60a5fa;
  }
}
```

### 5.2 Dark Mode Component Usage

```tsx
<div className="bg-[--color-background] text-[--color-text]">
  {/* Automatically switches with system preference */}
</div>
```

### 5.3 Dark Mode Testing

- Verify contrast ratio in both light and dark modes
- Test all component states in both modes
- Ensure images work in both modes (alt text visible)

---

## Part 6: Animation & Interaction States

### 6.1 Transitions

```tsx
<button
  className={cn(
    "transition duration-200",
    "hover:shadow-lg",
    "active:shadow-md"
  )}
>
  Smooth interaction
</button>
```

### 6.2 Disabled State Behavior

```tsx
// When disabled:
// 1. Pointer: not-allowed
// 2. Opacity: 50%
// 3. No hover effects
// 4. Not focusable (or styled differently)

<button
  disabled={true}
  className="cursor-not-allowed opacity-50 hover:bg-[--color-primary]"
  // ❌ Don't apply hover if disabled
>
  Disabled
</button>
```

### 6.3 Loading State Behavior

```tsx
// When loading:
// 1. Show spinner or animation
// 2. Disable interactions
// 3. Optional: opacity-75
// 4. Clear label or show "Loading..."

<button disabled={loading} className="relative">
  {loading && (
    <span className="absolute inset-0 flex items-center justify-center">
      <Spinner size="sm" />
    </span>
  )}
  <span className={loading ? "invisible" : ""}>
    Submit
  </span>
</button>
```

---

## Part 7: Story-Specific Specifications

### Story 8.31: Product Listing

**Key Components:**
- Product table with sort/filter
- Search input
- Pagination
- Empty state
- Loading skeletons

**Design Tokens Used:**
- --color-primary (sort icons, pagination)
- --color-table-header
- --color-table-row-hover
- --color-border

**Accessibility:**
- Table headers with `<th scope="col">`
- Column sort with `aria-sort="ascending|descending|none"`
- Sortable columns keyboard accessible
- Focus outline on buttons

**Responsive:**
- Mobile: Single column cards instead of table
- Tablet: Two-column layout
- Desktop: Full table

**States:**
- Loading: Skeleton rows
- Empty: Message + action button
- Error: Error message + retry
- Pagination: Prev/next buttons (disabled at start/end)

---

### Story 8.32: Product Edit

**Key Components:**
- Form inputs (text, number, select, textarea)
- Form validation
- Submit/Cancel buttons
- Modal container

**Design Tokens Used:**
- --color-primary (submit button)
- --color-error (validation errors)
- --color-input-border
- --color-input-focus

**Accessibility:**
- All inputs have `<label>`
- Required indicators (not color-only)
- Error messages with `aria-describedby`
- Focus trap in modal
- Tab order: Top to bottom, left to right

**Responsive:**
- Mobile: Single column, full width inputs
- Tablet: Two columns if space
- Desktop: Two-column layout

**States:**
- Pristine: No validation messages
- Touched/Error: Red border + error icon + message
- Valid: Optional checkmark (not required)
- Disabled: Gray bg, cursor-not-allowed
- Loading: Button disabled, shows spinner

---

### Story 8.36: Materials Management

**Key Components:**
- Materials table
- Create/Edit/Delete modal
- Status badges
- Search/filter

**Design Tokens Used:**
- --color-table-header
- --color-error (danger buttons)
- --color-success (status badges)
- --color-border

**Accessibility:**
- Semantic `<table>` structure
- Delete confirmations require keyboard confirmation
- Color + icon for status (not color alone)
- Confirmation modal with `role="alertdialog"`

**Responsive:**
- Mobile: Card layout (one material per card)
- Tablet/Desktop: Table view

**States:**
- Row selected: bg-[--color-primary-light]
- Delete hover: bg-[--color-error] text-white
- Modal open: Focus trap, backdrop
- Loading: Skeleton rows

---

### Story 8.40: Interview Scheduling

**Key Components:**
- Calendar/date picker
- Time input (spinbutton)
- Schedule list/table
- Conflict indicator

**Design Tokens Used:**
- --color-primary (selected dates)
- --color-warning (conflicts)
- --color-success (available)
- --color-border

**Accessibility:**
- Calendar `role="grid"`
- Keyboard navigation: arrow keys to change date
- Time spinbutton with up/down arrow support
- Conflict indicator: icon + text + color
- Conflict alert with `aria-live="polite"`

**Responsive:**
- Mobile: Month view only (no week/day)
- Desktop: Week/day views available

**States:**
- Date available: Normal styling
- Date selected: bg-[--color-primary], text-white
- Date conflict: bg-[--color-warning], icon indicator
- Date past: opacity-50, cursor-not-allowed
- Time input error: border-[--color-error]

---

### Story 8.44: Delete Proposals

**Key Components:**
- Delete confirmation modal
- Warning message
- Cancel/Delete buttons

**Design Tokens Used:**
- --color-error (danger button, border)
- --color-modal-background (backdrop)
- --color-warning (warning text)

**Accessibility:**
- Modal `role="alertdialog"`
- Warning text clearly visible (4.5:1 contrast)
- Focus returns to trigger button
- Delete button clearly marked as danger
- Cancel button easy to access

**Responsive:**
- Modal: 320px min on mobile, 400px tablet, 500px desktop
- Buttons: Stack vertically on mobile

**States:**
- Hover on Delete: Darker red
- Hover on Cancel: Gray darker
- Focus: Clear outline on both
- Loading: Delete button shows spinner

---

### Story 8.47: Image Upload

**Key Components:**
- Drag-drop zone
- File input (hidden)
- Image gallery/preview
- Upload progress
- Delete buttons

**Design Tokens Used:**
- --color-primary (progress bar, hover)
- --color-input-background (drop zone)
- --color-error (error messages, delete)
- --color-border

**Accessibility:**
- Drag-drop zone keyboard accessible (button to open picker)
- File input properly labeled (hidden)
- Preview images with alt text
- Delete buttons individually labeled (`aria-label="Delete image 1 of 5"`)
- Upload progress with `aria-valuenow/min/max`

**Responsive:**
- Mobile: Drag-drop zone full width
- Gallery: 1 column on mobile, 2 tablet, 3+ desktop
- Delete buttons: Large touch targets

**States:**
- Dragging: Highlight border, bg-[--color-input-focus]
- Uploading: Show progress bar, disable interactions
- Error: Show error message, red border
- Complete: Show preview, delete button

---

## Part 8: Implementation Checklist

### For Each Story (8.31, 8.32, 8.36, 8.40, 8.44, 8.47):

- [ ] Design Tokens section added to story
  - List tokens used
  - Include colors, spacing, typography
  - Reference src/core/ui/design-tokens/index.ts

- [ ] Accessibility section added
  - WCAG AA compliance checklist
  - Keyboard navigation requirements
  - ARIA attributes specified
  - Semantic HTML specified

- [ ] Responsive Design section added
  - Breakpoint specifications
  - Layout changes at each breakpoint
  - Touch target sizes
  - Mobile-first approach

- [ ] Component States section added
  - Normal state
  - Hover state
  - Active/focused state
  - Disabled state
  - Loading state
  - Error state
  - Empty state (if applicable)

- [ ] Dark Mode support documented
  - All tokens work in both light and dark
  - No hardcoded colors

- [ ] Interactive behavior documented
  - Transitions/animations
  - Focus management
  - Keyboard shortcuts (if any)
  - State changes

---

## Part 9: Common Pitfalls to Avoid

### 1. Hardcoded Colors
```tsx
// ❌ WRONG
<div className="bg-blue-500 text-red-600">Bad</div>

// ✅ CORRECT
<div className="bg-[--color-primary] text-[--color-error]">Good</div>
```

### 2. Color-Only Indicators
```tsx
// ❌ WRONG
<span className="text-[--color-error]">Error</span>

// ✅ CORRECT
<span className="flex gap-1 items-center text-[--color-error]">
  <ErrorIcon /> Error
</span>
```

### 3. Missing Focus Outline
```tsx
// ❌ WRONG
<button>Submit</button>

// ✅ CORRECT
<button className="focus:outline-2 focus:outline-offset-2 focus:outline-[--color-primary]">
  Submit
</button>
```

### 4. Missing Labels
```tsx
// ❌ WRONG
<input type="email" placeholder="Email" />

// ✅ CORRECT
<label htmlFor="email">Email</label>
<input id="email" type="email" placeholder="you@example.com" />
```

### 5. No Keyboard Navigation
```tsx
// ❌ WRONG
<div onClick={handleDelete}>Delete</div>

// ✅ CORRECT
<button onClick={handleDelete}>Delete</button>
```

### 6. Inconsistent Spacing
```tsx
// ❌ WRONG
<div className="p-7 m-11 gap-3">Inconsistent</div>

// ✅ CORRECT
<div className="p-[--spacing-lg] m-[--spacing-lg] gap-[--spacing-md]">
  Consistent
</div>
```

---

## Summary

This design specification provides a complete foundation for implementing:
- **Design Tokens:** 50+ CSS variables covering all aspects
- **Accessibility:** WCAG AA compliance checklist
- **Responsiveness:** Mobile-first breakpoints
- **Component States:** All interactive states documented
- **Dark Mode:** Full support built-in
- **Story Specifics:** Detailed specs for each of the 6 stories

---

## How to Use This Document

1. **For Story Authors:** Reference relevant section when creating story
2. **For Developers:** Follow the component state examples and design tokens
3. **For QA:** Use accessibility checklist to validate implementation
4. **For Designers:** Reference as design system source of truth

---

**Status:** ✅ **COMPLETE & COMPREHENSIVE**
**Prepared by:** Claude Code (Haiku 4.5)
**Mode:** YOLO (Autonomous)
**Date:** 2026-02-27
