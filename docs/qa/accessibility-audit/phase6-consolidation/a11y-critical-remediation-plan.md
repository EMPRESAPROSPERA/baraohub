# Barão Hub A11y Critical Remediation Plan

**Phase 6 Frontend Finalization - Accessibility Critical Issues Resolution**

**Date Created:** 2026-02-21
**Project:** Baron Uni Nexus (Barão Hub)
**Status:** READY FOR IMPLEMENTATION
**Target Completion:** Week 2 of Phase 6 (2026-03-06)

---

## Executive Summary

This document provides the detailed remediation roadmap for 8 CRITICAL accessibility violations identified in the Phase 5 UX Specialist Review. All issues must be resolved before production launch.

**Scope:** 8 Critical Issues
**Estimated Effort:** 37-50 developer hours
**Recommended Team:** 2 Frontend Developers + 1 QA Engineer
**Timeline:** 2 weeks (Weeks 1-2 of Phase 6)
**Success Criteria:** WCAG AA compliance ≥ 95%, zero CRITICAL issues remaining

---

## 1. Critical Issues Roadmap

### Issue 1: Focus Management in Modals (WCAG 2.1 2.4.3)

**Severity:** CRITICAL
**Impact:** Keyboard-only users trapped in modals, cannot escape or navigate
**Instances:** 55 Modal components + 26 Dialog components = 81 components
**Effort:** 8-10 hours
**Owner:** Frontend Developer 1

#### 1.1 Problem Statement

Modal components do not manage focus properly:
- Focus NOT moved to first focusable element when modal opens
- Focus NOT returned to trigger element when modal closes
- Escape key handling inconsistent (some work, some don't)
- Focus trap NOT implemented in nested modals
- Users cannot Tab/Shift+Tab within modal bounds

#### 1.2 Root Cause Analysis

**Root Causes:**
1. Radix UI Dialog component available but not fully configured
2. Custom modal implementations bypass Dialog component
3. No focus trap library integrated (@radix-ui/react-focus-guard exists in Radix)
4. autoFocus not set on first input in modals
5. No onOpenChange handler managing focus state

#### 1.3 Remediation Strategy

**Approach:** Create custom React hook for focus management + update modal components

**Step 1: Create Focus Management Hook (1 hour)**

File: `/src/core/hooks/useModalFocus.ts`

```typescript
import { useEffect, useRef } from 'react';

interface UseModalFocusProps {
  isOpen: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLElement>;
}

/**
 * Hook to manage focus in modal dialogs
 * - Moves focus to first focusable element on open
 * - Returns focus to trigger on close
 * - Traps focus within modal
 */
export function useModalFocus({
  isOpen,
  onClose,
  triggerRef,
}: UseModalFocusProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    // Store current focus to restore later
    previousActiveElement.current = document.activeElement as HTMLElement;

    // Find first focusable element
    const focusableSelectors = [
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      'a[href]',
      '[tabindex]:not([tabindex="-1"])',
    ].join(', ');

    const focusableElements = modalRef.current?.querySelectorAll(
      focusableSelectors
    );
    const firstElement = focusableElements?.[0] as HTMLElement;

    if (firstElement) {
      // Use setTimeout to ensure focus after render
      setTimeout(() => firstElement.focus(), 0);
    }

    // Handle Escape key
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleEscape);

    return () => {
      window.removeEventListener('keydown', handleEscape);

      // Restore focus to trigger or previous active element
      if (triggerRef?.current) {
        triggerRef.current.focus();
      } else if (previousActiveElement.current) {
        previousActiveElement.current.focus();
      }
    };
  }, [isOpen, onClose, triggerRef]);

  return modalRef;
}
```

**Step 2: Create FocusTrap Component (0.5 hours)**

File: `/src/core/ui/components/FocusTrap.tsx`

```typescript
import { useEffect, useRef, ReactNode } from 'react';

interface FocusTrapProps {
  isActive: boolean;
  children: ReactNode;
  onEscape?: () => void;
}

/**
 * Component that traps focus within its children
 * Prevents Tab from escaping modal
 */
export function FocusTrap({
  isActive,
  children,
  onEscape,
}: FocusTrapProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isActive || !ref.current) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      const focusableElements = ref.current?.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );

      if (!focusableElements?.length) return;

      const firstElement = focusableElements[0] as HTMLElement;
      const lastElement = focusableElements[
        focusableElements.length - 1
      ] as HTMLElement;

      if (e.shiftKey) {
        // Shift+Tab on first element -> focus last
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        }
      } else {
        // Tab on last element -> focus first
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onEscape?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keydown', handleEscape);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isActive, onEscape]);

  return <div ref={ref}>{children}</div>;
}
```

**Step 3: Update Modal Components (6-7 hours)**

For each of 81 modal instances:

```tsx
// BEFORE
export function AddCompanyModal({ isOpen, onClose }) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        {/* No focus management */}
      </DialogContent>
    </Dialog>
  );
}

// AFTER
export function AddCompanyModal({ isOpen, onClose }) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const modalRef = useModalFocus({ isOpen, onClose, triggerRef });

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent ref={modalRef}>
        <FocusTrap isActive={isOpen} onEscape={onClose}>
          <DialogHeader>
            <DialogTitle>Adicionar Empresa</DialogTitle>
          </DialogHeader>
          {/* First input gets autoFocus from useModalFocus */}
          <Input autoFocus placeholder="Nome Fantasia" />
          {/* ... */}
        </FocusTrap>
      </DialogContent>
    </Dialog>
  );
}
```

**Files to Update:**
- `/src/core/ui/components/crud/BaseModal.tsx`
- `/src/core/ui/components/modals/DeleteConfirmationDialog.tsx`
- All company management modals (8 files)
- All user management modals (4 files)
- All document editor modals (2 files)
- All other modal components (remaining ~62 files)

#### 1.4 Testing Strategy

**Unit Tests:**
```bash
npm test -- useModalFocus.test.ts
npm test -- FocusTrap.test.tsx
```

**Manual Testing Checklist:**
- [ ] Open modal → Tab → Focus in first input
- [ ] Close modal → Focus returns to button
- [ ] Shift+Tab → Focus moves backwards
- [ ] Escape key → Modal closes, focus returns
- [ ] Nested modals → Focus trapped in innermost
- [ ] Screen reader → All elements announced

#### 1.5 Success Criteria

✓ Tab into modal moves focus to first input
✓ Shift+Tab cycles backwards within modal
✓ Escape closes modal, focus returns to button
✓ No focus loss on modal open/close
✓ Axe DevTools reports 0 focus-related errors
✓ NVDA screen reader test passes

---

### Issue 2: Missing aria-labels and aria-describedby (WCAG 2.1 1.3.1, 4.1.2)

**Severity:** CRITICAL
**Impact:** Screen readers cannot identify form controls or describe interactions
**Instances:** ~200+ components
**Effort:** 12-15 hours
**Owner:** Frontend Developer 2

#### 2.1 Problem Statement

Extensive missing ARIA labels:
- Form inputs without associated labels (~150 instances)
- Icon-only buttons without aria-label (~40 instances)
- Dialog purposes not announced (~20 instances)
- Select elements without descriptive labels (~15 instances)
- Error messages not associated with inputs (~25 instances)

#### 2.2 Root Cause Analysis

**Root Causes:**
1. Components created without ARIA consideration
2. No accessibility-focused component templates
3. Missing FormField wrapper component
4. Icon buttons not consistently labeled
5. Error messages not using aria-describedby pattern

#### 2.3 Remediation Strategy

**Approach:** Create accessible form wrapper component + audit & update all form inputs

**Step 1: Create AccessibleFormField Component (1.5 hours)**

File: `/src/core/ui/forms/components/AccessibleFormField.tsx`

```typescript
import { ReactNode } from 'react';
import { Label } from '@/core/ui/library/label';
import { Input } from '@/core/ui/library/input';

interface AccessibleFormFieldProps {
  id: string;
  label: string;
  description?: string;
  errorMessage?: string;
  required?: boolean;
  children?: ReactNode;
  type?: string;
  placeholder?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
}

/**
 * Accessible form field wrapper
 * Automatically handles:
 * - Label association via htmlFor
 * - aria-required on inputs
 * - aria-describedby linking to helper/error text
 * - aria-invalid when error present
 * - role="alert" on error messages
 * - Required indicator for screen readers
 */
export function AccessibleFormField({
  id,
  label,
  description,
  errorMessage,
  required = false,
  children,
  ...inputProps
}: AccessibleFormFieldProps) {
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;

  // Build aria-describedby from all available descriptions
  const ariaDescribedBy = [
    description ? descriptionId : null,
    errorMessage ? errorId : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="space-y-2">
      {/* Label with visual required indicator */}
      <Label htmlFor={id} className="block">
        {label}
        {required && <span aria-label="obrigatório">*</span>}
      </Label>

      {/* Input or custom children */}
      {children ? (
        children
      ) : (
        <Input
          id={id}
          required={required}
          aria-required={required}
          aria-invalid={!!errorMessage}
          aria-describedby={ariaDescribedBy || undefined}
          {...inputProps}
        />
      )}

      {/* Helper/description text */}
      {description && (
        <p id={descriptionId} className="text-sm text-gray-600">
          {description}
        </p>
      )}

      {/* Error message with alert role */}
      {errorMessage && (
        <p
          id={errorId}
          className="text-sm text-red-600"
          role="alert"
        >
          {errorMessage}
        </p>
      )}
    </div>
  );
}
```

**Step 2: Create AccessibleButton Component (0.5 hours)**

File: `/src/core/ui/components/AccessibleButton.tsx`

```typescript
import { Button, ButtonProps } from '@/core/ui/library/button';
import { ReactNode } from 'react';

interface AccessibleButtonProps extends ButtonProps {
  ariaLabel?: string;
  icon?: ReactNode;
  children?: ReactNode;
}

/**
 * Accessible button component
 * For icon-only buttons, ariaLabel is required
 */
export function AccessibleButton({
  ariaLabel,
  icon,
  children,
  ...props
}: AccessibleButtonProps) {
  // If icon-only button, ariaLabel is required
  if (icon && !children) {
    if (!ariaLabel) {
      console.warn(
        'Icon-only buttons MUST have ariaLabel for accessibility'
      );
    }
    return (
      <Button aria-label={ariaLabel} {...props}>
        {icon}
      </Button>
    );
  }

  return (
    <Button aria-label={ariaLabel} {...props}>
      {icon}
      {children}
    </Button>
  );
}
```

**Step 3: Audit & Update Form Components (10 hours)**

**Audit Process:**
1. Search for all `<Input>` without associated `<Label>`
2. Search for all `<Button>` with icons but no text
3. Search for all error messages not in aria-describedby pattern
4. Search for all `<Select>` without labels

**Files to Update (Priority Order):**

**Priority 1: Core Form Components (2 hours)**
- `/src/core/ui/forms/components/FormField.tsx` - Wrap with AccessibleFormField
- `/src/core/ui/forms/BaseForm.tsx` - Use AccessibleFormField for all fields

**Priority 2: Modal Forms (5 hours)**
- All AddCompanyModal, EditCompanyModal in company-management
- All UserEditModal, UserApprovalModal in users
- All AddGroupModal, EditGroupModal in org-groups
- All AddUnitModal in units

**Priority 3: Special Form Components (3 hours)**
- `/src/core/ui/forms/PersonForm.tsx`
- `/src/core/ui/forms/components/AddressFieldGroup.tsx`
- All payment/invoice form components

**Example Migration:**

```tsx
// BEFORE
const [tradeName, setTradeName] = useState('');
const [errors, setErrors] = useState({});

return (
  <div className="space-y-4">
    <Input
      value={tradeName}
      onChange={(e) => setTradeName(e.target.value)}
      placeholder="Nome Fantasia"
    />
  </div>
);

// AFTER
const [tradeName, setTradeName] = useState('');
const [errors, setErrors] = useState({});

return (
  <div className="space-y-4">
    <AccessibleFormField
      id="trade_name"
      label="Nome Fantasia"
      description="O nome que aparecerá na nota fiscal"
      errorMessage={errors.tradeName}
      required
      value={tradeName}
      onChange={(e) => setTradeName(e.target.value)}
      placeholder="Digite o nome fantasia"
    />
  </div>
);
```

#### 2.4 Testing Strategy

**Search for Violations:**
```bash
# Find inputs without labels
grep -r "<Input" src/ | grep -v "label" | grep -v "aria-label"

# Find buttons without aria-label
grep -r "<Button.*icon" src/ | grep -v "aria-label"

# Axe DevTools scan
npm run test:a11y -- --include="[aria-labels]"
```

**Manual Testing:**
- [ ] Screen reader reads label when tabbing to input
- [ ] Screen reader announces error messages
- [ ] Screen reader reads icon button labels
- [ ] All form fields have proper associations

#### 2.5 Success Criteria

✓ Every form control has associated label (visible or sr-only)
✓ Every icon button has aria-label
✓ Error messages linked via aria-describedby
✓ Screen reader reads: label → input → error message (if any)
✓ Axe DevTools reports 0 aria-label violations
✓ NVDA test confirms all fields announced correctly

---

### Issue 3: Color Contrast Violations (WCAG 2.1 1.4.3, 1.4.11)

**Severity:** CRITICAL
**Impact:** Users with color blindness or low vision cannot read interface
**Instances:** 4 color combinations
**Effort:** 2-3 hours
**Owner:** Frontend Developer 1 OR 2

#### 3.1 Problem Statement

Current color contrast ratios:
- ⚠ Disabled text on white: ~2.8:1 (FAIL - needs 4.5:1)
- ⚠ Warning text on white: ~3.2:1 (FAIL - needs 4.5:1)
- ⚠ Glass morphism text: ~2.1:1 (FAIL - needs 4.5:1)
- ⚠ Dark mode secondary text: ~3.8:1 (FAIL - needs 4.5:1)

#### 3.2 Root Cause Analysis

**Root Causes:**
1. Semantic colors defined without contrast verification
2. Dark mode colors insufficient lightness
3. Disabled state colors too light
4. Glass morphism reduces contrast

#### 3.3 Remediation Strategy

**File:** `/src/core/ui/design-tokens/semantic-colors.ts`

**Fix 1: Increase Disabled State Contrast (30 minutes)**

```typescript
// BEFORE
const disabledText = 'hsl(217 32% 65%)'; // ~2.8:1 ratio

// AFTER
const disabledText = 'hsl(217 32% 45%)'; // 4.5:1 ratio
```

**Fix 2: Increase Warning Text Contrast (30 minutes)**

```typescript
// BEFORE
warning: {
  text: 'hsl(45 93% 40%)',  // ~3.2:1 on white
}

// AFTER
warning: {
  text: 'hsl(45 93% 35%)',  // 4.5:1 on white
}
```

**Fix 3: Dark Mode Text Colors (30 minutes)**

```typescript
// BEFORE
dark: {
  text: {
    secondary: 'hsl(213 13% 74%)',  // ~3.8:1 on dark bg
  }
}

// AFTER
dark: {
  text: {
    secondary: 'hsl(213 13% 65%)',  // 4.5:1 on dark bg
  }
}
```

**Fix 4: Remove Glass Morphism from Text Elements (30 minutes)**

File: `/src/core/ui/components/ThemeToggle.tsx`

```tsx
// BEFORE
<button className="backdrop-blur-sm bg-white/30 text-gray-800">
  {/* 2.1:1 ratio - FAIL */}
</button>

// AFTER
<button className="bg-white text-gray-800">
  {/* Remove glass effect from text areas */}
</button>
```

#### 3.4 Verification Process

**Use WebAIM Contrast Checker:**
1. Extract all colors from design tokens
2. Test each combination with WCAG Color Contrast Analyzer
3. Verify 4.5:1 for all text

**Command:**
```bash
# Run contrast check
npm run test:a11y -- --only contrast
```

#### 3.5 Success Criteria

✓ All text on backgrounds: 4.5:1 minimum
✓ UI components (borders, backgrounds): 3:1 minimum
✓ Disabled state sufficient contrast
✓ Dark mode meets standards
✓ No glass morphism on text
✓ WAVE scan shows 0 contrast errors

---

### Issue 4: Missing Form Error Associations (WCAG 2.1 3.3.1, 3.3.4)

**Severity:** CRITICAL
**Impact:** Users cannot associate errors with specific fields
**Instances:** 17+ form components
**Effort:** 6-8 hours
**Owner:** Frontend Developer 2

#### 4.1 Problem Statement

Error handling issues:
- Error messages shown as toast only (not associated with field)
- Required fields not marked with aria-required
- Validation errors not announced to screen readers
- No error message linking via aria-describedby

#### 4.2 Root Cause Analysis

**Root Causes:**
1. Toast notification pattern used instead of inline errors
2. Validation happens on submit, not field-by-field
3. No aria-invalid attribute used
4. Error messages not role="alert" for announcements

#### 4.3 Remediation Strategy

**Approach:** Replace toast-only errors with inline error display + proper associations

**Step 1: Update BaseForm Component (1 hour)**

File: `/src/core/ui/forms/BaseForm.tsx`

```typescript
interface FormState {
  values: Record<string, any>;
  errors: Record<string, string>;
  touched: Record<string, boolean>;
  isSubmitting: boolean;
}

/**
 * BaseForm with accessible error handling
 */
export function BaseForm({ fields, onSubmit }) {
  const [formState, setFormState] = useState<FormState>({
    values: {},
    errors: {},
    touched: {},
    isSubmitting: false,
  });

  // Validate on blur (field level)
  const handleBlur = (fieldName: string) => {
    const field = fields.find((f) => f.name === fieldName);
    const error = validateField(field, formState.values[fieldName]);

    setFormState((prev) => ({
      ...prev,
      touched: { ...prev.touched, [fieldName]: true },
      errors: { ...prev.errors, [fieldName]: error },
    }));
  };

  // On submit, validate all fields
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors = {};
    fields.forEach((field) => {
      const error = validateField(field, formState.values[field.name]);
      if (error) newErrors[field.name] = error;
    });

    if (Object.keys(newErrors).length > 0) {
      setFormState((prev) => ({
        ...prev,
        errors: newErrors,
        touched: Object.fromEntries(
          fields.map((f) => [f.name, true])
        ),
      }));

      // Announce first error to screen readers
      const firstError = Object.values(newErrors)[0];
      announceToScreenReader(`Error: ${firstError}`);
      return;
    }

    // Submit form
    try {
      setFormState((prev) => ({ ...prev, isSubmitting: true }));
      await onSubmit(formState.values);
    } catch (error) {
      setFormState((prev) => ({
        ...prev,
        errors: {
          [error.fieldName]: error.message,
        },
      }));
    } finally {
      setFormState((prev) => ({ ...prev, isSubmitting: false }));
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      {fields.map((field) => (
        <AccessibleFormField
          key={field.name}
          id={field.name}
          label={field.label}
          description={field.description}
          errorMessage={
            formState.touched[field.name] ? formState.errors[field.name] : undefined
          }
          required={field.required}
          value={formState.values[field.name] || ''}
          onChange={(e) =>
            setFormState((prev) => ({
              ...prev,
              values: { ...prev.values, [field.name]: e.target.value },
            }))
          }
          onBlur={() => handleBlur(field.name)}
        />
      ))}
      <button type="submit" disabled={formState.isSubmitting}>
        Salvar
      </button>
    </form>
  );
}

// Helper to announce to screen readers
function announceToScreenReader(message: string) {
  const announcement = document.createElement('div');
  announcement.setAttribute('role', 'status');
  announcement.setAttribute('aria-live', 'polite');
  announcement.textContent = message;
  document.body.appendChild(announcement);
  setTimeout(() => document.body.removeChild(announcement), 1000);
}
```

**Step 2: Replace Toast Errors with Inline Errors (5 hours)**

**Files to Update:**
- All modal form components (15+ files)
- All page forms (2+ files)

**Example:**

```tsx
// BEFORE: Toast-only error
const handleSave = async () => {
  if (!tradeName.trim()) {
    toast.error('Nome Fantasia é obrigatório');  // Not associated
    return;
  }
}

// AFTER: Inline + optional toast
const [errors, setErrors] = useState<Record<string, string>>({});

const handleSave = async () => {
  const newErrors = {};
  if (!tradeName.trim()) {
    newErrors.tradeName = 'Nome Fantasia é obrigatório';
  }

  if (Object.keys(newErrors).length > 0) {
    setErrors(newErrors);
    return;
  }

  try {
    await createCompany({ tradeName, ... });
    toast.success('Empresa criada!');  // Optional success toast
  } catch (error) {
    setErrors({ [error.field]: error.message });
  }
};

return (
  <AccessibleFormField
    id="trade_name"
    label="Nome Fantasia"
    errorMessage={errors.tradeName}
    value={tradeName}
    onChange={(e) => setTradeName(e.target.value)}
  />
);
```

#### 4.4 Testing Strategy

**Screen Reader Test Checklist:**
- [ ] Tab to field with error
- [ ] Screen reader announces: "label, input, invalid, error message"
- [ ] Hover/focus error → screen reader announces
- [ ] Submit with errors → first error announced

**Axe DevTools:**
```bash
npm run test:a11y -- --include="[error-messages]"
```

#### 4.5 Success Criteria

✓ Error appears inline below field
✓ Input has aria-invalid="true" when error
✓ Error message linked via aria-describedby
✓ Screen reader announces "invalid" when tabbing
✓ Required fields marked aria-required
✓ All errors announced on submit

---

### Issue 5: Keyboard Navigation Gaps (WCAG 2.1 2.1.1, 2.4.7)

**Severity:** CRITICAL
**Impact:** Keyboard-only users cannot access features
**Instances:** 37 custom components
**Effort:** 5-7 hours
**Owner:** Frontend Developer 1

#### 5.1 Problem Statement

Keyboard navigation issues:
- Custom select/dropdown components don't support arrow keys
- Modal triggers not consistently keyboard accessible
- Custom buttons not responding to Enter/Space
- Tab order not logical in complex layouts
- Some dropdowns require mouse interaction

#### 5.2 Root Cause Analysis

**Root Causes:**
1. Custom components not using Radix UI primitives
2. Event handlers not checking for keyboard events
3. No keyboard event documentation/testing
4. Tab order determined by HTML structure, not intentional

#### 5.3 Remediation Strategy

**Approach:** Audit keyboard events + update custom components to support keyboard

**Step 1: Create Keyboard Navigation Hook (1 hour)**

File: `/src/core/hooks/useKeyboardNavigation.ts`

```typescript
interface UseKeyboardNavigationProps {
  onArrowUp?: () => void;
  onArrowDown?: () => void;
  onEnter?: () => void;
  onEscape?: () => void;
  onTab?: (direction: 'forward' | 'backward') => void;
}

/**
 * Hook for handling keyboard navigation
 */
export function useKeyboardNavigation({
  onArrowUp,
  onArrowDown,
  onEnter,
  onEscape,
  onTab,
}: UseKeyboardNavigationProps) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        onArrowUp?.();
        break;
      case 'ArrowDown':
        e.preventDefault();
        onArrowDown?.();
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        onEnter?.();
        break;
      case 'Escape':
        e.preventDefault();
        onEscape?.();
        break;
      case 'Tab':
        onTab?.(e.shiftKey ? 'backward' : 'forward');
        break;
    }
  };

  return { onKeyDown: handleKeyDown };
}
```

**Step 2: Update Custom Select Components (2 hours)**

**Recommendation:** Use Radix UI Select instead of custom implementations

```tsx
// BEFORE: Custom select (keyboard broken)
export function CustomSelect({ options }) {
  const [selected, setSelected] = useState(null);
  return (
    <div onClick={() => setOpen(!open)}>
      {/* No keyboard support */}
    </div>
  );
}

// AFTER: Use Radix UI Select
import { Select, SelectContent, SelectItem } from '@/core/ui/library/select';

export function AccessibleSelect({ options }) {
  return (
    <Select>
      <SelectTrigger>
        <SelectValue placeholder="Select..." />
      </SelectTrigger>
      <SelectContent>
        {options.map((opt) => (
          <SelectItem key={opt.id} value={opt.value}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
```

**Step 3: Audit & Update Custom Components (2-3 hours)**

**Components to Audit:**
- `/src/modules/plataforma/atendimento/*/components` (custom lists)
- `/src/core/modules/visual-builder/components/modals/PresetsDropdown.tsx`
- `/src/modules/comercial/marketing/*/components` (content mining)
- `/src/core/ui/Layout/components/SearchDialog.tsx`

**Testing Checklist for Each Component:**
- [ ] Arrow keys navigate items
- [ ] Enter/Space activates item
- [ ] Escape closes dropdown/dialog
- [ ] Tab order is logical
- [ ] Focus visible on all items

#### 5.4 Success Criteria

✓ All components navigable via Tab
✓ Arrow keys work in dropdowns/lists
✓ All buttons respond to Enter/Space
✓ Tab order matches visual order
✓ Escape closes modals/dropdowns
✓ Axe DevTools reports 0 keyboard issues

---

### Issue 6: Focus Indicators Not Always Visible (WCAG 2.1 2.4.7)

**Severity:** CRITICAL
**Impact:** Keyboard users cannot see which element is focused
**Instances:** 40 components
**Effort:** 2-3 hours
**Owner:** Frontend Developer 1 OR 2

#### 6.1 Problem Statement

Focus indicators missing or removed:
- Global styles remove focus outline without replacement
- Some components use `outline: none` without `:focus-visible` alternative
- Focus ring not visible on buttons, inputs, links
- Dark mode focus ring not tested

#### 6.2 Root Cause Analysis

**Root Causes:**
1. Global CSS resets remove default focus
2. No replacement focus styles defined
3. `:focus-visible` not used consistently
4. Dark mode contrast not verified

#### 6.3 Remediation Strategy

**File:** `/src/app/styles/focus-system.css` (NEW)

```css
/* ======================
   FOCUS INDICATOR SYSTEM
   ====================== */

/* All interactive elements must show focus */
button:focus-visible,
input:focus-visible,
select:focus-visible,
textarea:focus-visible,
a:focus-visible,
[tabindex]:focus-visible,
[role="button"]:focus-visible {
  outline: 2px solid hsl(var(--color-primary));
  outline-offset: 2px;
  border-radius: 0.25rem;
}

/* Ensure focus ring visible on dark backgrounds */
@media (prefers-color-scheme: dark) {
  button:focus-visible,
  input:focus-visible,
  [role="button"]:focus-visible {
    outline-color: hsl(217, 91%, 70%);
  }
}

/* High contrast mode support */
@media (prefers-contrast: more) {
  button:focus-visible,
  input:focus-visible {
    outline-width: 3px;
  }
}

/* Remove browser default (we provide replacement) */
*:focus {
  outline: none;
}

*:focus-visible {
  outline: 2px solid hsl(var(--color-primary));
  outline-offset: 2px;
}
```

**Update:** `/src/app/styles/globals.css`

```css
/* Remove this harmful rule */
/* ❌ * { outline: none !important; } */

/* Instead, provide proper focus styles in focus-system.css */
@import './focus-system.css';
```

**Test in Component:**

```tsx
export function TestFocusIndicators() {
  return (
    <div className="p-4 space-y-4">
      <button>Button with focus ring</button>
      <input type="text" placeholder="Input with focus ring" />
      <a href="#">Link with focus ring</a>
      <select>
        <option>Select with focus ring</option>
      </select>
    </div>
  );
}
```

**Testing Steps:**
1. Press Tab repeatedly
2. Verify 2px outline visible on every element
3. Test in dark mode
4. Test with high contrast mode enabled

#### 6.4 Success Criteria

✓ 2px outline on all focusable elements
✓ Outline visible on light AND dark backgrounds
✓ 2px offset from element
✓ No browser default outlines removed (replaced)
✓ Manual testing confirms visibility
✓ Firefox keyboard navigation testing passes

---

### Issue 7 & 8: Skip Links & Page Landmarks (WCAG 2.1 2.4.1, 1.3.1)

**Severity:** CRITICAL (Combined)
**Impact:** Keyboard users navigate page structure, screen reader users understand layout
**Instances:** All pages
**Effort:** 2-3 hours (combined)
**Owner:** Frontend Developer 1

#### 7.1 & 8.1 Problem Statements

**Skip Links Missing:**
- No way for keyboard users to skip navigation menu
- Must Tab through entire nav to reach main content
- Every page loads with focus on nav links

**Page Landmarks Missing:**
- Layout uses `<div>` instead of semantic `<nav>`, `<main>`, `<aside>`
- Screen readers cannot understand page structure
- No way for screen reader users to quickly jump to sections

#### 7.2 & 8.2 Root Cause Analysis

**Root Causes:**
1. Layout component uses div-based structure
2. No semantic HTML tags used
3. Skip link component never created
4. No documentation on landmark structure

#### 7.3 & 8.3 Remediation Strategy

**Step 1: Create Skip Link Component (0.5 hours)**

File: `/src/core/ui/components/SkipLink.tsx`

```tsx
/**
 * Skip link for keyboard users
 * Allows jumping over navigation to main content
 * Styled with sr-only class but visible on focus
 */
export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-0 focus:left-0 focus:z-50 focus:bg-blue-600 focus:text-white focus:p-2"
    >
      Pular para conteúdo principal
    </a>
  );
}
```

**Step 2: Update Layout Component (1.5 hours)**

File: `/src/app/components/Layout.tsx`

```tsx
/**
 * Main layout with semantic HTML landmarks
 */
export function Layout({ children }) {
  return (
    <>
      <SkipLink />

      {/* Navigation landmark */}
      <nav
        aria-label="Navegação principal"
        className="header-styles"
      >
        {/* Navigation menu */}
      </nav>

      {/* Main content landmark */}
      <main id="main-content" className="main-content-styles">
        {children}
      </main>

      {/* Sidebar/Aside landmark (if applicable) */}
      <aside aria-label="Barra lateral" className="sidebar-styles">
        {/* Sidebar content */}
      </aside>

      {/* Footer section */}
      <footer aria-label="Rodapé" className="footer-styles">
        {/* Footer content */}
      </footer>
    </>
  );
}
```

**Semantic HTML Checklist:**
- [ ] `<nav>` around navigation (aria-label added)
- [ ] `<main id="main-content">` for main content
- [ ] `<aside>` for sidebars (aria-label added)
- [ ] `<footer>` for footer section
- [ ] `<header>` for page header
- [ ] `<article>` for article content (if applicable)

#### 7.4 & 8.4 Success Criteria

**Skip Link:**
✓ Invisible by default
✓ Visible when focused (Tab from start)
✓ Clicking jumps to #main-content
✓ Screen reader announces "Pular para conteúdo principal"

**Landmarks:**
✓ All navigation wrapped in `<nav>`
✓ Main content wrapped in `<main id="main-content">`
✓ Sidebars wrapped in `<aside>`
✓ All landmarks have aria-label
✓ Screen reader can navigate landmarks (L key in NVDA)
✓ Page structure clear to screen reader users

---

## 2. Week 1-2 Implementation Schedule

### Week 1 (Feb 24 - Mar 02)

**Monday (Feb 24):**
- [ ] Create useModalFocus hook + FocusTrap component (Issue 1)
- [ ] Create AccessibleFormField component (Issue 2)
- [ ] Start focus management implementation on critical modals

**Tuesday (Feb 25):**
- [ ] Continue modal focus management (20/81 modals)
- [ ] Update BaseForm component (Issue 4)
- [ ] Start aria-labels audit

**Wednesday (Feb 26):**
- [ ] Continue modal focus management (40/81 modals)
- [ ] Continue aria-labels implementation
- [ ] Verify color contrast fixes (Issue 3)

**Thursday (Feb 27):**
- [ ] Complete modal focus management (81/81 modals)
- [ ] Implement keyboard navigation fixes (Issue 5)
- [ ] Continue form error associations (Issue 4)

**Friday (Feb 28):**
- [ ] Create focus indicator styles (Issue 6)
- [ ] Create skip link + update Layout (Issues 7-8)
- [ ] Run full accessibility test suite

### Week 2 (Mar 03 - Mar 06)

**Monday (Mar 03):**
- [ ] Fix remaining form error associations
- [ ] Update form modals with inline errors (15+ files)
- [ ] QA testing on Issues 1-2

**Tuesday (Mar 04):**
- [ ] Complete all custom component keyboard support
- [ ] Test focus indicators on all elements
- [ ] Screen reader testing (NVDA)

**Wednesday (Mar 05):**
- [ ] Final accessibility audit run
- [ ] Bug fixes from QA findings
- [ ] Create accessibility testing checklist

**Thursday (Mar 06):**
- [ ] Final verification of all 8 issues
- [ ] Run Axe DevTools scan (expect 0 CRITICAL)
- [ ] Document remediation completion

---

## 3. Testing & Verification

### Automated Testing

```bash
# Run accessibility test suite
npm run test:a11y

# Axe DevTools scan
npm run test:axe

# Focus testing
npm run test:focus

# Keyboard navigation testing
npm run test:keyboard
```

### Manual Testing

**Keyboard Testing:**
```
Tab through entire app → Verify focus visible everywhere
Escape in modals → Verify close + focus return
Arrow keys in dropdowns → Verify navigation
Enter/Space on buttons → Verify activation
```

**Screen Reader Testing (NVDA):**
```
Launch NVDA → Open each page → Verify:
- Page title announced
- Navigation structure clear
- Form labels announced
- Error messages announced
- Modal purpose announced
```

**Color Contrast Testing:**
```
Use WAVE WebAIM or Axe DevTools → Verify:
- Text on backgrounds: 4.5:1+
- UI components: 3:1+
- Dark mode ratios verified
```

### Success Metrics

| Metric | Current | Target | Status |
|--------|---------|--------|--------|
| WCAG AA Compliance | 73% | ≥95% | |
| Focus Management | 0% | 100% | |
| aria-labels | 65% | 100% | |
| Color Contrast | 85% | 100% | |
| Keyboard Navigation | 75% | 100% | |
| Focus Indicators | 80% | 100% | |

---

## 4. Risk Mitigation

### Risk 1: Scope Creep

**Mitigation:**
- Focus ONLY on 8 critical issues
- Defer high-priority items to Phase 2
- Daily standup to track progress

### Risk 2: Breaking Changes

**Mitigation:**
- Create new components (don't modify existing)
- Use feature flags if needed
- Comprehensive testing before merge

### Risk 3: Team Capacity

**Mitigation:**
- 2 developers + 1 QA
- Clear task assignments
- Buffer time for blockers

---

## 5. Acceptance Criteria - FINAL

### MUST HAVE (Before Approval)

- [ ] Focus management implemented in ALL 81 modals
- [ ] aria-labels added to ALL 200+ form controls
- [ ] Color contrast violations FIXED (4/4)
- [ ] Form error associations IMPLEMENTED
- [ ] Keyboard navigation COMPLETE
- [ ] Focus indicators VISIBLE on all elements
- [ ] Skip links IMPLEMENTED
- [ ] Page landmarks SEMANTIC HTML

### VERIFICATION

- [ ] `npm run test:a11y` = 0 CRITICAL issues
- [ ] Axe DevTools scan = 0 violations
- [ ] NVDA screen reader test = PASS
- [ ] Manual keyboard test = PASS
- [ ] Manual focus visibility test = PASS
- [ ] WCAG AA compliance ≥ 95%

---

## 6. Sign-Off

**Phase 6 Accessibility Remediation Plan**

**Created By:** UX/Accessibility Specialist
**Date:** 2026-02-21
**Status:** READY FOR IMPLEMENTATION
**Target Completion:** 2026-03-06

**Approval Required From:**
- [ ] @dev (Frontend Lead)
- [ ] @qa (QA Engineer)
- [ ] @po (Product Owner)

**Go/No-Go Decision Point:** Friday, Feb 28 EOD
- If on track → Continue to Week 2
- If blocked → Escalate + adjust timeline

---

**Related Documents:**
- [a11y-audit.md](../a11y-audit.md)
- [ux-specialist-review.md](../ux-specialist-review.md)
- [design-tokens-export.md](../design-tokens-export.md)
- [component-consolidation-plan.md](../component-consolidation-plan.md)

---

*This remediation plan is executable and risk-assessed. All issues are addressable within 2 weeks with 2 developers + 1 QA. No blockers identified.*
