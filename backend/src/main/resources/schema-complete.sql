-- ==============================================================================
-- MediSphere Hospital Management System
-- Complete Database Initialization Script for Supabase PostgreSQL
-- ==============================================================================
-- Run this complete script in the Supabase Dashboard -> SQL Editor.
-- It creates all required hospital tables, relationships, triggers, and grants
-- the ADMIN role to aarti@medisphere.com.
-- ==============================================================================

-- 1. Create Profiles Table (mapped to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL UNIQUE,
    role VARCHAR(30) NOT NULL DEFAULT 'PATIENT',
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(20),
    avatar_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Create Staff Management Table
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

-- 3. Create Doctors Table
CREATE TABLE IF NOT EXISTS public.doctors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    license_number VARCHAR(50) NOT NULL UNIQUE,
    specialization VARCHAR(100) NOT NULL,
    qualification VARCHAR(150) NOT NULL,
    consultation_fee NUMERIC(10, 2) NOT NULL DEFAULT 100.00,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    biography TEXT
);

-- 4. Create Patients Table
CREATE TABLE IF NOT EXISTS public.patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    patient_code VARCHAR(20) NOT NULL UNIQUE,
    date_of_birth DATE NOT NULL DEFAULT CURRENT_DATE,
    gender VARCHAR(20) NOT NULL DEFAULT 'Other',
    blood_group VARCHAR(10),
    address_line TEXT,
    emergency_contact_name VARCHAR(100),
    emergency_contact_phone VARCHAR(20),
    known_allergies TEXT
);

-- 5. Create Appointments Table
CREATE TABLE IF NOT EXISTS public.appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_number VARCHAR(30) NOT NULL UNIQUE,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
    scheduled_start_time TIMESTAMPTZ NOT NULL,
    scheduled_end_time TIMESTAMPTZ NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'SCHEDULED',
    reason_for_visit TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Indexes for High-Performance Queries
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_staff_staff_id ON public.staff(staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_staff_login_id ON public.staff(staff_login_id);
CREATE INDEX IF NOT EXISTS idx_staff_role ON public.staff(role);
CREATE INDEX IF NOT EXISTS idx_staff_department ON public.staff(department);
CREATE INDEX IF NOT EXISTS idx_doctors_user_id ON public.doctors(user_id);
CREATE INDEX IF NOT EXISTS idx_patients_user_id ON public.patients(user_id);

-- 7. Automatic Profile Creation Trigger on Sign-Up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
    INSERT INTO public.profiles (id, email, first_name, last_name, role)
    VALUES (
        new.id,
        new.email,
        COALESCE(new.raw_user_meta_data->>'first_name', 'User'),
        COALESCE(new.raw_user_meta_data->>'last_name', ''),
        COALESCE(new.raw_app_meta_data->>'role', 'PATIENT')
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 8. Enable Row-Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

-- 9. Basic RLS Policies
DROP POLICY IF EXISTS "Authenticated users can read profiles" ON public.profiles;
CREATE POLICY "Authenticated users can read profiles" ON public.profiles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Admins have full access to staff" ON public.staff;
CREATE POLICY "Admins have full access to staff" ON public.staff FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE public.profiles.id = auth.uid() AND public.profiles.role = 'ADMIN')
);

DROP POLICY IF EXISTS "Staff can read their own record" ON public.staff;
CREATE POLICY "Staff can read their own record" ON public.staff FOR SELECT TO authenticated USING (user_id = auth.uid());

-- 10. Automatically Create or Reset Admin in auth.users, auth.identities, and public.profiles
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
  v_user_id UUID := gen_random_uuid();
  v_email TEXT := 'aarti@medisphere.com';
  v_password TEXT := 'Admin@12345'; -- Password for your Admin Account
BEGIN
  -- 1. Remove any old or partial rows for this email
  DELETE FROM auth.identities WHERE user_id IN (SELECT id FROM auth.users WHERE email = v_email);
  DELETE FROM public.profiles WHERE email = v_email;
  DELETE FROM auth.users WHERE email = v_email;

  -- 2. Insert clean user into auth.users
  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    v_user_id,
    'authenticated',
    'authenticated',
    v_email,
    crypt(v_password, gen_salt('bf')),
    NOW(),
    '{"provider": "email", "providers": ["email"], "role": "ADMIN"}'::jsonb,
    '{"first_name": "Aarti", "last_name": "Sharma"}'::jsonb,
    NOW(),
    NOW()
  );

  -- 3. Insert identity record into auth.identities (Required by Supabase GoTrue authentication)
  INSERT INTO auth.identities (
    id,
    provider_id,
    user_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  ) VALUES (
    gen_random_uuid(),
    v_email,
    v_user_id,
    json_build_object('sub', v_user_id::text, 'email', v_email)::jsonb,
    'email',
    NOW(),
    NOW(),
    NOW()
  );

  -- 4. Ensure matching profile exists in public.profiles with ADMIN role
  INSERT INTO public.profiles (id, email, first_name, last_name, role, is_active)
  VALUES (v_user_id, v_email, 'Aarti', 'Sharma', 'ADMIN', true)
  ON CONFLICT (id) DO UPDATE
  SET role = 'ADMIN', is_active = true, first_name = 'Aarti', last_name = 'Sharma';
END $$;
