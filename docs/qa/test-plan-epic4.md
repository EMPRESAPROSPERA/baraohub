# Test Plan — Epic 4: Sales Quotation Integration

**Date:** 2026-02-26
**Tester:** @dev (Claude)
**Status:** Pending Manual Execution

---

## Story 4.1: Catalog Integration with DOF

### Prerequisites
- [ ] Login to Barão Hub
- [ ] Navigate to Catálogo (Madeiras)
- [ ] Create or edit a wood product

### Test Cases

**TC 4.1.1: Product has dof_required flag**
- [ ] Edit product in catalog
- [ ] Verify `dof_required` field exists
- [ ] Set `dof_required = true`
- [ ] Save and reload
- [ ] Confirm flag persists
- **Expected:** Flag saved to DB ✅

**TC 4.1.2: Product appears in quotation selection**
- [ ] Create new quotation
- [ ] In item selection, search for DOF product
- [ ] [ ] Product appears in list
- [ ] Add to quotation
- [ ] Verify `dof_lote_id` field available in quote item
- **Expected:** Product selectable, dof_lote_id populated ✅

---

## Story 4.2: DOF Balance Verification

### Prerequisites
- [ ] At least one DOF carga exists in system (check stock_movements)
- [ ] Quotation in draft with DOF items

### Test Cases

**TC 4.2.1: Display available DOF balance**
- [ ] Open quotation with DOF item
- [ ] Hover/click on product with dof_required=true
- [ ] See balance tooltip or sidebar
- [ ] Balance shows: `Available: {total_remaining_quantity}`
- **Expected:** Balance displayed correctly ✅

**TC 4.2.2: Balance updates after approval**
- [ ] Note current balance: e.g., `50 units`
- [ ] Approve quotation (Story 4.4)
- [ ] Refresh and check balance again
- [ ] Should decrease by quantity used
- **Expected:** Balance decreased ✅

---

## Story 4.3: Quotation Status Workflow

### Test Cases

**TC 4.3.1: Draft → Sent transition**
- [ ] Create quotation (status: draft)
- [ ] Click "Enviar" button
- [ ] Confirm status changes to "sent"
- [ ] Button disappears, new buttons appear ("Aprovar", "Rejeitar")
- **Expected:** Status transition working ✅

**TC 4.3.2: Sent → Approved transition**
- [ ] Quotation in "sent" status
- [ ] Click "Aprovar" button
- [ ] Status changes to "approved"
- [ ] "PDF Aprovado" button appears
- **Expected:** Status transition working ✅

**TC 4.3.3: Sent → Lost (Rejected)**
- [ ] Quotation in "sent" status
- [ ] Click "Rejeitar" button
- [ ] Modal with rejection reason appears (Story 4.5)
- [ ] Select reason and confirm
- [ ] Status changes to "lost"
- **Expected:** Rejection workflow working ✅

---

## Story 4.4: Auto Stock Deduction + DOF FIFO

### Prerequisites
- [ ] Quotation with DOF items in "sent" status
- [ ] DOF cargas available for those products
- [ ] Initial stock movements count noted

### Test Cases

**TC 4.4.1: Approve with sufficient DOF stock**
- [ ] Quotation has 10 units DOF product, 50 units available
- [ ] Click "Aprovar"
- [ ] No dialog appears (stock sufficient)
- [ ] Status → "approved"
- [ ] Check DB: `stock_movements` created with `movement_type='saida'`
- [ ] Check: `dof_cargas.remaining_quantity` decreased by 10
- **Expected:** FIFO allocation successful ✅

**TC 4.4.2: Approve with insufficient DOF stock**
- [ ] Quotation has 100 units DOF product, only 50 available
- [ ] Click "Aprovar"
- [ ] **AlertDialog appears**: "Estoque Insuficiente"
- [ ] Shows: `Produto | Solicitado: 100 | Disponível: 50`
- [ ] Click "Cancelar" → nothing happens
- [ ] Click "Aprovar Mesmo Assim" → venda a descoberto allowed
- **Expected:** Warning dialog working, force-deduct option works ✅

**TC 4.4.3: Idempotency - approve twice**
- [ ] Approve quotation (creates movements)
- [ ] Click "Aprovar" again
- [ ] No new movements created
- [ ] Only one stock_movement per item
- **Expected:** Idempotence working ✅

---

## Story 4.5: Rejection Reason Capture

### Prerequisites
- [ ] Quotation in "sent" status

### Test Cases

**TC 4.5.1: Rejection modal appears**
- [ ] Click "Rejeitar"
- [ ] Modal titled "Motivo da Rejeição" appears
- [ ] Contains Select with 6 options: Preço, Concorrência, Prazo, Qualidade, Cliente desistiu, Outro
- [ ] Contains textarea for optional details
- **Expected:** Modal structure correct ✅

**TC 4.5.2: Save rejection reason**
- [ ] Select "Preço" from dropdown
- [ ] Add note: "Cliente encontrou melhor preço"
- [ ] Click "Confirmar Rejeição"
- [ ] Status → "lost"
- [ ] Check DB: `lost_reason='price'`, `lost_notes='Cliente encontrou...'`
- **Expected:** Reason persisted to DB ✅

**TC 4.5.3: Validation for "Outro"**
- [ ] Select "Outro"
- [ ] Try to confirm without filling notes
- [ ] Alert: "Por favor, detalhe o motivo"
- [ ] Fill notes, confirm
- [ ] Status → "lost"
- **Expected:** Validation working ✅

---

## Story 4.6: N8N Notifications

### Prerequisites
- [ ] N8N webhook configured in `.env`: `VITE_N8N_QUOTATION_WEBHOOK_URL=...`
- [ ] Browser console accessible

### Test Cases

**TC 4.6.1: Approval triggers notification**
- [ ] Open browser console (F12 → Console tab)
- [ ] Approve quotation (Story 4.4)
- [ ] Look for console log: `[notifyN8nQuotation] 📤 Sending approved notification...`
- [ ] Log: `✅ Notification sent successfully`
- **Expected:** Notification logged, no errors ✅

**TC 4.6.2: Rejection triggers notification**
- [ ] Open browser console
- [ ] Reject quotation with reason (Story 4.5)
- [ ] Look for console log: `[notifyN8nQuotation] 📤 Sending rejected notification...`
- [ ] Payload includes: `lost_reason`, `lost_notes`
- [ ] Log: `✅ Notification sent successfully`
- **Expected:** Notification logged, no errors ✅

**TC 4.6.3: Webhook failure doesn't block action**
- [ ] Disable network (or configure invalid webhook URL)
- [ ] Approve quotation
- [ ] Status still changes to "approved" (not blocked by webhook failure)
- [ ] Check console: error logged but action succeeded
- **Expected:** Fire-and-forget pattern working ✅

---

## Story 4.7: Formal PDF with Sequential Number

### Prerequisites
- [ ] Quotation in "approved" status
- [ ] No prior PDF generated

### Test Cases

**TC 4.7.1: Generate PDF button appears**
- [ ] Quotation status: "approved"
- [ ] Row actions show "PDF Aprovado" button
- [ ] Button labeled clearly, icon is FileDown
- **Expected:** Button visible for approved quotes ✅

**TC 4.7.2: Generate sequential number**
- [ ] Click "PDF Aprovado"
- [ ] PDF dialog/download appears
- [ ] Filename: `ORC-2026-0001.pdf` (first in year)
- [ ] Check DB: `document_number = 'ORC-2026-0001'`
- **Expected:** Sequential number generated ✅

**TC 4.7.3: PDF content correct**
- [ ] Open downloaded PDF
- [ ] Verify contains:
  - [ ] Document number (top right)
  - [ ] Company name/logo
  - [ ] "ORÇAMENTO APROVADO" title
  - [ ] Client name, phone, email
  - [ ] Date, validity
  - [ ] Items table: product, qty, unit, price, total
  - [ ] Subtotal, discount (if any), total
  - [ ] Payment terms
  - [ ] Green badge: "✓ ORÇAMENTO APROVADO"
- **Expected:** All content present and formatted ✅

**TC 4.7.4: Idempotency - generate twice**
- [ ] Generate PDF (gets ORC-2026-0001)
- [ ] Click "PDF Aprovado" again
- [ ] Download again
- [ ] Filename still: `ORC-2026-0001.pdf` (not ORC-2026-0002)
- [ ] Same number used (not regenerated)
- **Expected:** Idempotence working ✅

---

## Summary

| Story | Test Cases | Status | Issues |
|-------|-----------|--------|--------|
| 4.1 | 2 | 🔲 Pending | — |
| 4.2 | 2 | 🔲 Pending | — |
| 4.3 | 3 | 🔲 Pending | — |
| 4.4 | 3 | 🔲 Pending | — |
| 4.5 | 3 | 🔲 Pending | — |
| 4.6 | 3 | 🔲 Pending | — |
| 4.7 | 4 | 🔲 Pending | — |
| **Total** | **20** | 🔲 | — |

---

## Test Execution Notes

**Date Tested:** _______________
**Tester:** _______________
**Environment:** [dev/staging/prod]
**Pass Rate:** ___ / 20 (___%)

**Critical Issues Found:**
- [ ] (list critical issues)

**Non-Critical Issues:**
- [ ] (list minor issues)

**Sign-off:** Approved ☐ / Rejected ☐
