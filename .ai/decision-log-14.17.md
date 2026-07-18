# Decision Log: Story 14.17

**Date:** 2026-07-18

**Agent:** Dex (Dev)

**Mode:** YOLO

**Base commit:** `b6c3b640756bdbd5515cc2f1074042bc3da01373`

## Decisions

1. **Keep one canonical public route shell.** Public authentication routes remain in `PublicAuthShell`; `AppShell` retains protected application routes only.
2. **Mount notifications above route-specific shells.** This makes authentication feedback visible without changing business modules.
3. **Read submitted DOM values through `FormData`.** Password managers may populate visible fields without synchronizing controlled React state.
4. **Provide inline accessible feedback in addition to toast.** Every failed attempt produces a persistent `role="alert"` message.
5. **Bound authentication waits.** Password sign-in is limited to 15 seconds and the Supabase process lock is effectively limited to 5 seconds through an adapter.

## Verification

- `npm test`: 154/154 passed.
- `npm run typecheck`: passed.
- `npm run build`: passed (7,213 modules).
- `npm run lint`: 0 errors; 5,778 preexisting warnings.
- `git diff --check`: passed.
- CodeRabbit: skipped because the installed CLI is signed out and its configured command is no longer supported; manual diff review found no blocking issue.

## Scope and rollback

- No database, migration, RLS, Edge Function, finance, order, Nexus, or company-specific business rule changes.
- Rollback before commit: discard only the files listed in Story 14.17 from this isolated worktree.
