-- ==============================================================================
-- MediSphere Hospital Management System
-- Doctor Clinical Workspace Database Schema (Consultations, Prescriptions, Lab Reports)
-- ==============================================================================

-- 1. Create Consultations Table
CREATE TABLE IF NOT EXISTS public.consultations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
    chief_complaint TEXT,
    symptoms TEXT,
    diagnosis TEXT,
    clinical_notes TEXT,
    treatment_plan TEXT,
    follow_up_instructions TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'COMPLETED',
    consultation_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Create Prescriptions Table
CREATE TABLE IF NOT EXISTS public.prescriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    consultation_id UUID REFERENCES public.consultations(id) ON DELETE SET NULL,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
    medication_name VARCHAR(150) NOT NULL,
    dosage VARCHAR(100) NOT NULL,
    frequency VARCHAR(100) NOT NULL,
    duration VARCHAR(100) NOT NULL,
    instructions TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    prescribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Create Lab Reports Table
CREATE TABLE IF NOT EXISTS public.lab_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
    test_name VARCHAR(150) NOT NULL,
    category VARCHAR(100) DEFAULT 'General Diagnostic',
    status VARCHAR(30) NOT NULL DEFAULT 'COMPLETED',
    result_summary TEXT,
    normal_range VARCHAR(100),
    specimen_type VARCHAR(100),
    ordered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    notes TEXT
);

-- 4. Create Indexes for High-Performance Doctor Lookups
CREATE INDEX IF NOT EXISTS idx_consultations_doctor_id ON public.consultations(doctor_id);
CREATE INDEX IF NOT EXISTS idx_consultations_patient_id ON public.consultations(patient_id);
CREATE INDEX IF NOT EXISTS idx_consultations_appointment_id ON public.consultations(appointment_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_doctor_id ON public.prescriptions(doctor_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_patient_id ON public.prescriptions(patient_id);
CREATE INDEX IF NOT EXISTS idx_lab_reports_doctor_id ON public.lab_reports(doctor_id);
CREATE INDEX IF NOT EXISTS idx_lab_reports_patient_id ON public.lab_reports(patient_id);

-- 5. Enable Row-Level Security (RLS)
ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_reports ENABLE ROW LEVEL SECURITY;

-- 6. RLS Policies
DROP POLICY IF EXISTS "Authenticated users can read consultations" ON public.consultations;
CREATE POLICY "Authenticated users can read consultations" ON public.consultations FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated users can read prescriptions" ON public.prescriptions;
CREATE POLICY "Authenticated users can read prescriptions" ON public.prescriptions FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated users can read lab reports" ON public.lab_reports;
CREATE POLICY "Authenticated users can read lab reports" ON public.lab_reports FOR SELECT TO authenticated USING (true);

