-- Add superadmin role to user_role enum (first step)
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'superadmin';