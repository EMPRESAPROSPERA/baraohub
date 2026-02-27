-- Cleanup script for internal management data
-- Story 8.24: 5W2H Plans cleanup & delete
-- Run with caution - this permanently removes soft-deleted records

-- 1. Remove orphaned meeting participants (no matching meeting)
DELETE FROM mod_internal_management.meeting_participants mp
WHERE NOT EXISTS (
  SELECT 1 FROM mod_internal_management.meetings m WHERE m.id = mp.meeting_id
);

-- 2. Remove orphaned 5W2H plan items (no matching plan)
DELETE FROM mod_internal_management.plan_5w2h_items pi
WHERE NOT EXISTS (
  SELECT 1 FROM mod_internal_management.plans_5w2h p WHERE p.id = pi.plan_id
);

-- 3. Verify data integrity after cleanup
SELECT 'orphaned_participants' AS check_type, COUNT(*) AS count
FROM mod_internal_management.meeting_participants mp
WHERE NOT EXISTS (
  SELECT 1 FROM mod_internal_management.meetings m WHERE m.id = mp.meeting_id
)
UNION ALL
SELECT 'orphaned_plan_items', COUNT(*)
FROM mod_internal_management.plan_5w2h_items pi
WHERE NOT EXISTS (
  SELECT 1 FROM mod_internal_management.plans_5w2h p WHERE p.id = pi.plan_id
);
-- Expected: all counts = 0
