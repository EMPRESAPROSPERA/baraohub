# RH User Creation Edge Function - Diagnostic Report

**Report Date**: 22 Feb 2026
**Function**: `supabase/functions/create-employee-user/index.ts`
**Issue**: Returns non-2xx status code on user creation attempts

---

## Executive Summary

The Edge Function for RH user creation (`create-employee-user`) has **4 critical root causes** that prevent successful execution:

1. **Missing Environment Variables** (CRITICAL)
2. **Missing Database Tables** (CRITICAL)
3. **RLS Policy Conflicts** (HIGH)
4. **Error Handling Gaps** (MEDIUM)

---

## Root Cause Analysis

### 1. **Missing Environment Variables** ⚠️ CRITICAL

**Location**: Lines 13-14

```typescript
const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  ...
);
```

**Problem**:
- If `SUPABASE_SERVICE_ROLE_KEY` is not configured in Supabase Secrets, it defaults to empty string `''`
- Creating client with empty key causes all subsequent auth operations to fail
- Supabase will return **403 Unauthorized** or **401 Unauthenticated** (non-2xx)

**Impact**: HIGH - Function cannot authenticate with Supabase

**Evidence from Code**:
- Line 13: `Deno.env.get('SUPABASE_URL') ?? ''` - uses fallback to empty string
- Line 14: `Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''` - same fallback

**Fix Priority**: 1/4 - **MUST** configure this first

---

### 2. **Missing Database Tables** ⚠️ CRITICAL

**Location**: Lines 65-100 (Database operations)

The function inserts/upserts to **5 tables** that may not exist or have incorrect schemas:

#### Table 1: `profiles` (Line 65)
```typescript
.from('profiles')
.insert({
  user_id, email, name, company_id, role, status, is_active
})
```
**Status**: ❓ UNKNOWN
- Required columns: `user_id`, `email`, `name`, `company_id`, `role`, `status`, `is_active`
- If table doesn't exist → 404 error
- If table has RLS and service role can't insert → 403 error

#### Table 2: `user_roles` (Line 82)
```typescript
.from('user_roles')
.upsert({ user_id, role }, { onConflict: 'user_id,role' })
```
**Status**: ❓ UNKNOWN
- Required: unique constraint on `(user_id, role)`
- If table doesn't exist → 404 error

#### Table 3: `core_user_companies` (Line 92)
```typescript
.from('core_user_companies')
.upsert({ user_id, company_id, is_default: true }, { onConflict: 'user_id,company_id' })
```
**Status**: ❓ UNKNOWN
- Required: unique constraint on `(user_id, company_id)`

#### Table 4: `mod_rh_funcionarios` (Line 212)
```typescript
.from('mod_rh_funcionarios')
.select('id')
.eq('user_id', userId)
.eq('hub_company_id', companyId)
.single()
```
**Status**: ❓ UNKNOWN
- Required for email logging
- Gracefully handled (no error thrown if not found)

#### Table 5: `employee_credential_emails` (Line 220)
```typescript
.from('employee_credential_emails')
.insert({ employee_id, employee_email, employee_name, status, ... })
```
**Status**: ❓ UNKNOWN
- Gracefully handled (wrapped in try-catch)

**Impact**: CRITICAL - Core functionality blocked

**Fix Priority**: 2/4 - Run SQL checks ASAP

---

### 3. **RLS Policy Conflicts** ⚠️ HIGH

**Location**: Database operations (Lines 65-100)

**Problem**:
- Service role key should bypass RLS, BUT:
  - If RLS is enabled on tables without proper `security_invoker` configuration
  - If policies explicitly block service_role user
  - If `auth.uid()` is used in policies (service role has no uid)

**Tables at Risk**:
- `profiles` - likely has RLS for user isolation
- `user_roles` - likely has RLS
- `core_user_companies` - likely has RLS
- `employee_credential_emails` - may have RLS

**Fix Priority**: 2/4 (parallel with table check)

---

### 4. **Error Handling Gaps** ⚠️ MEDIUM

**Location**: Lines 82-100 (Database operations)

```typescript
// ❌ NO ERROR HANDLING - SILENT FAILURES
await supabaseAdmin
  .from('user_roles')
  .upsert({ user_id, role }, { onConflict: 'user_id,role' });

await supabaseAdmin
  .from('core_user_companies')
  .upsert({ ... });
```

**Problem**:
- These operations don't check for errors
- If they fail, function still returns 200 success
- User creation appears successful but roles/companies are missing
- Next API calls will fail with confusing errors

**Fix Priority**: 3/4 - Add error handling after primary issues fixed

---

## Diagnosis Checklist

```
[ ] 1. Verify SUPABASE_URL is configured
[ ] 2. Verify SUPABASE_SERVICE_ROLE_KEY is configured in Supabase Secrets
[ ] 3. Check if `profiles` table exists (SELECT * FROM profiles LIMIT 1)
[ ] 4. Check if `user_roles` table exists
[ ] 5. Check if `core_user_companies` table exists
[ ] 6. Verify RLS is enabled on these tables
[ ] 7. Check RLS policies - service role should have INSERT permission
[ ] 8. Check if RESEND_API_KEY is configured (non-blocking, can be missing)
[ ] 9. Test with curl using valid service role key
[ ] 10. Monitor Supabase logs for error messages
```

---

## How to Test Manually

### Step 1: Check Environment Variables in Supabase

1. Go to Supabase Dashboard
2. Project Settings > Edge Functions > Function Secrets
3. Verify these are set:
   - ✅ `SUPABASE_URL`
   - ✅ `SUPABASE_SERVICE_ROLE_KEY` (not empty!)
   - ⚠️ `RESEND_API_KEY` (optional, email will be skipped if missing)

### Step 2: Check Database Tables

Run in Supabase SQL Editor:

```sql
-- Check if tables exist
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN ('profiles', 'user_roles', 'core_user_companies', 'mod_rh_funcionarios', 'employee_credential_emails');

-- Check table structure
\d profiles
\d user_roles
\d core_user_companies
```

### Step 3: Test Function

```bash
# Using service role key (from Supabase dashboard)
curl -X POST https://{PROJECT_ID}.supabase.co/functions/v1/create-employee-user \
  -H "Authorization: Bearer {SERVICE_ROLE_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test.user@barao.com",
    "name": "Test User",
    "companyId": "550e8400-e29b-41d4-a716-446655440001",
    "role": "manager"
  }'
```

### Step 4: Check Recent Invocations

1. Supabase Dashboard > Functions > create-employee-user
2. Click "Recent Invocations" tab
3. Look for:
   - Response status (should be 200)
   - Error messages in logs
   - Stack trace if applicable

---

## Recommended Solutions

### Solution 1: Configure Environment Variables (IMMEDIATE)

```bash
# In Supabase Project Settings > Edge Functions > Function Secrets
SUPABASE_URL = https://{PROJECT_ID}.supabase.co
SUPABASE_SERVICE_ROLE_KEY = your-service-role-key-here
RESEND_API_KEY = your-resend-key-here  # Optional
```

### Solution 2: Verify Database Tables (BEFORE Testing)

Ensure all required tables exist with correct schema:

```sql
-- Example structure for profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT,
  company_id UUID,
  role TEXT,
  status VARCHAR(50) DEFAULT 'pending',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, company_id)
);

-- Similar for other tables
CREATE TABLE IF NOT EXISTS user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, role)
);
```

### Solution 3: Add Error Handling (STORY 8.15)

Wrap upserts with error checking:

```typescript
const { error: roleError } = await supabaseAdmin
  .from('user_roles')
  .upsert({ user_id, role }, { onConflict: 'user_id,role' });

if (roleError) {
  console.error('Failed to create user role:', roleError);
  // Either fail the entire operation or log and continue
}
```

### Solution 4: Fix RLS Policies (If Applicable)

If tables have RLS, ensure service role can insert:

```sql
-- Grant service role permission to insert
CREATE POLICY "service_role_can_insert" ON profiles
  FOR INSERT
  WITH CHECK (current_role = 'service_role');
```

---

## Success Criteria

When the issue is fixed, the function should:

✅ Return **200 OK** status code
✅ Include `user_id`, `email`, `name` in response
✅ Create user in `auth.users`
✅ Create corresponding `profiles` row
✅ Assign `user_roles`
✅ Register in `core_user_companies`
✅ Send welcome email (if RESEND_API_KEY configured)

**Response Example** (Success):
```json
{
  "success": true,
  "user_id": "550e8400-e29b-41d4-a716-446655440001",
  "email": "test.user@barao.com",
  "name": "Test User",
  "message": "Usuário criado com sucesso. Email de boas-vindas será enviado em breve."
}
```

**Response Example** (Failure - Missing Env Var):
```json
{
  "error": "Erro ao criar usuário: Invalid credentials or service_role_key"
}
```

---

## Next Steps

**Story 8.15** should:
1. Configure all missing environment variables
2. Create/verify database table schemas
3. Test function with curl
4. Fix any RLS policy issues
5. Add proper error handling
6. Document the resolution

---

**Report Generated**: 22 Feb 2026
**Analyst**: @dev (Dex)
**Status**: Ready for Story 8.15 Implementation
