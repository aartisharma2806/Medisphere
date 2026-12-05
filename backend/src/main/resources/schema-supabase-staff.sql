-- ==============================================================================
-- MediSphere Hospital Management System
-- Supabase Database Migration: Staff Management Table & RLS Policies
-- ==============================================================================
-- Run this script in the Supabase Dashboard -> SQL Editor to create the `staff` table.

-- 1. Create the `staff` table
CREATE TABLE IF NOT EXISTS public.staff (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    staff_id VARCHAR(30) NOT NULL UNIQUE,
    staff_login_id VARCHAR(100) UNIQUE,
    department VARCHAR(100) NOT NULL,
    role VARCHAR(30) NOT NULL,
    invitation_status VARCHAR(30) NOT NULL DEFAULT 'INVITED',
    invited_at TIMESTAMPTZ DEFAULT NOW(),
    activated_at TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Idempotent column addition for existing deployments
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS staff_login_id VARCHAR(100) UNIQUE;

-- 2. Indexes for efficient lookup and search
CREATE INDEX IF NOT EXISTS idx_staff_staff_id ON public.staff(staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_staff_login_id ON public.staff(staff_login_id);
CREATE INDEX IF NOT EXISTS idx_staff_role ON public.staff(role);
CREATE INDEX IF NOT EXISTS idx_staff_department ON public.staff(department);
CREATE INDEX IF NOT EXISTS idx_staff_user_id ON public.staff(user_id);

-- 3. Enable Row-Level Security (RLS)
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies
-- Allow Administrators full read and write access
DROP POLICY IF EXISTS "Admins have full access to staff" ON public.staff;
CREATE POLICY "Admins have full access to staff"
    ON public.staff FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE public.profiles.id = auth.uid()
            AND public.profiles.role = 'ADMIN'
        )
    );

-- Allow Staff members to view their own staff record
DROP POLICY IF EXISTS "Staff can read their own record" ON public.staff;
CREATE POLICY "Staff can read their own record"
    ON public.staff FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());
