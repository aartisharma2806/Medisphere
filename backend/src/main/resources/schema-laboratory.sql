-- ==============================================================================
-- MediSphere Hospital Management System
-- Diagnostic Laboratory Database Schema (Specimen Tracking, Processing & Reports)
-- ==============================================================================

-- 1. Create or Update Lab Reports Table
CREATE TABLE IF NOT EXISTS public.lab_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
    test_name VARCHAR(150) NOT NULL,
    category VARCHAR(100) DEFAULT 'General Diagnostic',
    status VARCHAR(30) NOT NULL DEFAULT 'ORDERED',
    priority VARCHAR(30) DEFAULT 'ROUTINE',
    specimen_type VARCHAR(100) DEFAULT 'Blood',
    sample_barcode VARCHAR(50),
    sample_status VARCHAR(30) DEFAULT 'PENDING_COLLECTION',
    sample_collected_at TIMESTAMPTZ,
    sample_collected_by VARCHAR(100),
    sample_rejection_reason TEXT,
    result_summary TEXT,
    normal_range VARCHAR(100),
    is_abnormal BOOLEAN DEFAULT FALSE,
    technician_notes TEXT,
    ordered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    finalized_by VARCHAR(100),
    finalized_at TIMESTAMPTZ,
    notes TEXT
);

-- 2. Indexes for Laboratory Search & Filtering
CREATE INDEX IF NOT EXISTS idx_lab_reports_status ON public.lab_reports(status);
CREATE INDEX IF NOT EXISTS idx_lab_reports_sample_status ON public.lab_reports(sample_status);
CREATE INDEX IF NOT EXISTS idx_lab_reports_sample_barcode ON public.lab_reports(sample_barcode);
CREATE INDEX IF NOT EXISTS idx_lab_reports_patient_id ON public.lab_reports(patient_id);
CREATE INDEX IF NOT EXISTS idx_lab_reports_doctor_id ON public.lab_reports(doctor_id);

-- 3. Row-Level Security
ALTER TABLE public.lab_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read lab reports" ON public.lab_reports;
CREATE POLICY "Authenticated users can read lab reports" ON public.lab_reports FOR SELECT TO authenticated USING (true);

