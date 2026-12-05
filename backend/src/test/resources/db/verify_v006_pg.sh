#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# MediSphere Phase 6 Migration Verification Harness (PostgreSQL 15 / 16)
# ==============================================================================
# Executes the ACTUAL V006 SQL file against a fresh local PostgreSQL test DB.
# Usage:
#   PG_URL="postgresql://postgres:postgres@localhost:55432/postgres" \
#     bash backend/src/test/resources/db/verify_v006_pg.sh \
#     backend/src/main/resources/db/migration/postgresql/V006__phase6_invoices_payments_notifications.sql
# ==============================================================================

V006_FILE="${1:-backend/src/main/resources/db/migration/postgresql/V006__phase6_invoices_payments_notifications.sql}"
PG_URL="${PG_URL:-postgresql://postgres:postgres@localhost:5432/postgres}"
WORK_DB="medisphere_v006_verify"
BASE_URL="${PG_URL%/*}"
TEST_URL="${BASE_URL}/${WORK_DB}"

if [ ! -f "$V006_FILE" ]; then
    echo "ERROR: V006 SQL file not found at $V006_FILE" >&2
    exit 1
fi

TMP_LOGS=()
cleanup() {
    for f in "${TMP_LOGS[@]:-}"; do
        [ -f "$f" ] && rm -f "$f" || true
    done
}
trap cleanup EXIT

run_psql() {
    local db_url="$1"
    shift
    psql "$db_url" -X -q -v ON_ERROR_STOP=1 "$@"
}

# Run a negative SQL command/script and assert BOTH non-zero exit AND exact expected SQLSTATE/message.
expect_psql_failure() {
    local desc="${1:?desc required}"
    local db_url="${2:?db_url required}"
    local expected_pattern="${3:?expected_pattern required}"
    local sql_input="${4:?sql_input required}"

    local out rc=0
    set +e
    out=$(psql "$db_url" -X -q -v ON_ERROR_STOP=1 --set=VERBOSITY=verbose <<< "$sql_input" 2>&1)
    rc=$?
    set -e

    if [ "$rc" -eq 0 ]; then
        echo "FAILED [$desc]: Statement/commit unexpectedly SUCCEEDED." >&2
        exit 1
    fi
    if ! grep -Fq "$expected_pattern" <<< "$out"; then
        echo "FAILED [$desc]: Rejected (rc=$rc), but output did not match '$expected_pattern'. Output was:" >&2
        echo "$out" >&2
        exit 1
    fi
    echo "PASSED [$desc] (matched '$expected_pattern')"
}

# ==============================================================================
# T0: Negative Pre-Migration Check Tests (Empty Baseline & Trigger Conflict DBs)
# ==============================================================================
PRECHECK_DB="medisphere_v006_precheck_fail"
run_psql "$PG_URL" -c "DROP DATABASE IF EXISTS $PRECHECK_DB;"
run_psql "$PG_URL" -c "CREATE DATABASE $PRECHECK_DB;"
PRECHECK_URL="${BASE_URL}/${PRECHECK_DB}"

run_psql "$PRECHECK_URL" <<'SQL'
CREATE EXTENSION IF NOT EXISTS pgcrypto;
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
END $$;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id UUID PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql AS $$ SELECT NULL::UUID $$;
SQL

expect_psql_failure "T0a Empty DB missing Phase 5 baseline rejects cleanly" \
    "$PRECHECK_URL" \
    "required Phase 5 baseline table public.profiles does not exist" \
    "$(cat "$V006_FILE")"

run_psql "$PG_URL" -c "DROP DATABASE IF EXISTS $PRECHECK_DB;"

# T0b: Phase 5 tables present EXCEPT missing staff FK / trigger conflict check
run_psql "$PG_URL" -c "CREATE DATABASE $PRECHECK_DB;"
run_psql "$PRECHECK_URL" <<'SQL'
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id UUID PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql AS $$ SELECT NULL::UUID $$;
CREATE TABLE public.profiles (id UUID PRIMARY KEY REFERENCES auth.users(id), email TEXT NOT NULL, role VARCHAR(30) NOT NULL, is_active BOOLEAN NOT NULL DEFAULT TRUE);
-- Missing FK on staff.user_id intentionally to prove baseline FK check catches schema drift
CREATE TABLE public.staff (id UUID PRIMARY KEY, user_id UUID NOT NULL UNIQUE, staff_id VARCHAR(30) NOT NULL, role VARCHAR(30) NOT NULL, is_active BOOLEAN NOT NULL);
CREATE TABLE public.doctors (id UUID PRIMARY KEY, user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id), license_number TEXT, specialization TEXT, consultation_fee NUMERIC(10,2));
CREATE TABLE public.patients (id UUID PRIMARY KEY, user_id UUID UNIQUE REFERENCES public.profiles(id), patient_code TEXT);
CREATE TABLE public.appointments (id UUID PRIMARY KEY, appointment_number TEXT, patient_id UUID REFERENCES public.patients(id), doctor_id UUID REFERENCES public.doctors(id), status TEXT);
CREATE TABLE public.consultations (id UUID PRIMARY KEY, patient_id UUID REFERENCES public.patients(id), doctor_id UUID REFERENCES public.doctors(id));
CREATE TABLE public.prescriptions (id UUID PRIMARY KEY, patient_id UUID REFERENCES public.patients(id), doctor_id UUID REFERENCES public.doctors(id));
CREATE TABLE public.lab_reports (id UUID PRIMARY KEY, patient_id UUID REFERENCES public.patients(id), doctor_id UUID REFERENCES public.doctors(id), test_name TEXT, status TEXT);
SQL

expect_psql_failure "T0b Missing staff.user_id FK rejects cleanly" \
    "$PRECHECK_URL" \
    "expected FK public.staff(user_id) -> public.profiles(id) is missing" \
    "$(cat "$V006_FILE")"

run_psql "$PG_URL" -c "DROP DATABASE IF EXISTS $PRECHECK_DB;"

# ==============================================================================
# T1: Bootstrap Fresh Phase 5 Schema & Supabase Test Roles
# ==============================================================================
run_psql "$PG_URL" -c "DROP DATABASE IF EXISTS $WORK_DB;"
run_psql "$PG_URL" -c "CREATE DATABASE $WORK_DB;"

run_psql "$TEST_URL" <<'SQL'
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        CREATE ROLE anon NOLOGIN NOINHERIT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        CREATE ROLE authenticated NOLOGIN NOINHERIT;
    END IF;
END $$;

REVOKE CREATE ON SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;

CREATE SCHEMA auth;
GRANT USAGE ON SCHEMA auth TO authenticated;

CREATE TABLE auth.users (
    id UUID PRIMARY KEY,
    email TEXT UNIQUE NOT NULL
);

CREATE FUNCTION auth.uid() RETURNS UUID
LANGUAGE sql STABLE AS $$
    SELECT NULLIF(pg_catalog.current_setting('request.jwt.claim.sub', true), '')::UUID;
$$;
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;

CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL UNIQUE,
    role VARCHAR(30) NOT NULL DEFAULT 'PATIENT',
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE public.staff (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    staff_id VARCHAR(30) NOT NULL UNIQUE,
    role VARCHAR(30) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE public.doctors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    license_number VARCHAR(50) NOT NULL UNIQUE,
    specialization VARCHAR(100) NOT NULL,
    qualification VARCHAR(150) NOT NULL,
    consultation_fee NUMERIC(10, 2) NOT NULL DEFAULT 100.00
);

CREATE TABLE public.patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    patient_code VARCHAR(20) NOT NULL UNIQUE,
    date_of_birth DATE NOT NULL DEFAULT CURRENT_DATE,
    gender VARCHAR(20) NOT NULL DEFAULT 'Other'
);

CREATE TABLE public.appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_number VARCHAR(30) NOT NULL UNIQUE,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
    scheduled_start_time TIMESTAMPTZ NOT NULL,
    scheduled_end_time TIMESTAMPTZ NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'SCHEDULED'
);

CREATE TABLE public.consultations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
    status VARCHAR(30) NOT NULL DEFAULT 'COMPLETED'
);

CREATE TABLE public.prescriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    consultation_id UUID REFERENCES public.consultations(id) ON DELETE SET NULL,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE'
);

CREATE TABLE public.lab_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
    test_name VARCHAR(150) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'ORDERED'
);

-- Enable Phase 5 RLS matching schema-complete.sql, schema-doctor.sql & schema-laboratory.sql
ALTER TABLE public.profiles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctors       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patients      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_reports   ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read profiles"
    ON public.profiles FOR SELECT TO authenticated USING (true);
-- Note: public.patients intentionally has RLS enabled with 0 PostgREST policies.

-- Test-only ACL on existing Phase 5 tables so `authenticated` passes table GRANT checks
-- and actually evaluates PostgreSQL RLS on `public.patients` (yielding 0 rows via RLS,
-- NOT failing prematurely on missing GRANT SELECT). `anon` retains zero privileges.
REVOKE ALL ON public.profiles, public.patients FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.profiles, public.patients TO authenticated;
SQL
echo "PASSED [T1 Bootstrap Fresh Phase 5 Schema & Supabase Roles]"

# ==============================================================================
# T2: Execute ACTUAL V006 SQL + Conflict Re-Run Rejection Test
# ==============================================================================
run_psql "$TEST_URL" -f "$V006_FILE"
echo "PASSED [T2a Actual V006 migration applied cleanly]"

expect_psql_failure "T2b Unexpected second V006 execution aborts cleanly on existing table check" \
    "$TEST_URL" \
    "target table public.invoices already exists" \
    "$(cat "$V006_FILE")"

# ==============================================================================
# T3: Seed Users, Patients, Staff & Baseline Test Invoices
# ==============================================================================
run_psql "$TEST_URL" <<'SQL'
INSERT INTO auth.users (id, email) VALUES
    ('11111111-1111-1111-1111-111111111111', 'pata@test.local'),
    ('22222222-2222-2222-2222-222222222222', 'patb@test.local'),
    ('33333333-3333-3333-3333-333333333333', 'rec@test.local'),
    ('33333333-3333-3333-3333-333333333339', 'rec_inactive@test.local'),
    ('44444444-4444-4444-4444-444444444444', 'lab@test.local'),
    ('55555555-5555-5555-5555-555555555555', 'doc@test.local');

INSERT INTO public.profiles (id, email, role, first_name, last_name, is_active) VALUES
    ('11111111-1111-1111-1111-111111111111', 'pata@test.local',         'PATIENT',      'Alice', 'Pat', TRUE),
    ('22222222-2222-2222-2222-222222222222', 'patb@test.local',         'PATIENT',      'Bob',   'Pat', TRUE),
    ('33333333-3333-3333-3333-333333333333', 'rec@test.local',          'RECEPTIONIST', 'Rita',  'Rec', TRUE),
    ('33333333-3333-3333-3333-333333333339', 'rec_inactive@test.local', 'RECEPTIONIST', 'Old',   'Rec', FALSE),
    ('44444444-4444-4444-4444-444444444444', 'lab@test.local',          'LAB_STAFF',    'Leo',   'Lab', TRUE),
    ('55555555-5555-5555-5555-555555555555', 'doc@test.local',          'DOCTOR',       'Dana',  'Doc', TRUE);

INSERT INTO public.patients (id, user_id, patient_code) VALUES
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'PAT-A'),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'PAT-B');

INSERT INTO public.invoices (id, invoice_number, patient_id, consultation_charges, total_amount, outstanding_balance, payment_status)
VALUES
    ('aaaa0010-0000-0000-0000-000000000010', 'INV-ROLLBACK-01', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 100.00, 100.00, 100.00, 'UNPAID'),
    ('aaaa0011-0000-0000-0000-000000000011', 'INV-CANCEL-01',   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',  80.00,  80.00,  80.00, 'UNPAID'),
    ('aaaa0012-0000-0000-0000-000000000012', 'INV-VOID-01',     'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',  90.00,  90.00,  90.00, 'UNPAID'),
    ('aaaa0013-0000-0000-0000-000000000013', 'INV-PART-A',      'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 100.00, 100.00, 100.00, 'UNPAID'),
    ('cccc0001-0000-0000-0000-000000000001', 'INV-CONC-01',     'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 100.00, 100.00, 100.00, 'UNPAID'),
    ('cccc0002-0000-0000-0000-000000000002', 'INV-CONC-02',     'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 100.00, 100.00, 100.00, 'UNPAID'),
    ('cccc0003-0000-0000-0000-000000000003', 'INV-CONC-03',     'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 100.00, 100.00, 100.00, 'UNPAID');
SQL
echo "PASSED [T3 Seed Test Fixtures]"

# ==============================================================================
# T4: Valid Financial Workflows (Both Orderings, Partial, Multiple, Full, Zero, Cancel/Void)
# ==============================================================================
run_psql "$TEST_URL" <<'SQL'
-- T4a: Payment-first full settlement ($100)
BEGIN;
INSERT INTO public.invoices (id, invoice_number, patient_id, consultation_charges, total_amount, outstanding_balance, payment_status)
VALUES ('aaaa0001-0000-0000-0000-000000000001', 'INV-ORDER-A', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 100.00, 100.00, 100.00, 'UNPAID');
INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
VALUES ('PAY-ORDER-A', 'aaaa0001-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'CARD', 100.00);
UPDATE public.invoices SET amount_paid = 100.00, outstanding_balance = 0.00, payment_status = 'PAID'
 WHERE id = 'aaaa0001-0000-0000-0000-000000000001';
COMMIT;

-- T4b: Invoice-update-first final settlement ($150)
BEGIN;
INSERT INTO public.invoices (id, invoice_number, patient_id, consultation_charges, total_amount, outstanding_balance, payment_status)
VALUES ('aaaa0002-0000-0000-0000-000000000002', 'INV-ORDER-B', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 150.00, 150.00, 150.00, 'UNPAID');
UPDATE public.invoices SET amount_paid = 150.00, outstanding_balance = 0.00, payment_status = 'PAID'
 WHERE id = 'aaaa0002-0000-0000-0000-000000000002';
INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
VALUES ('PAY-ORDER-B', 'aaaa0002-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'UPI', 150.00);
COMMIT;

-- T4c: Partial payment ($40) + Second partial ($35) on INV-PART-A -> stays PARTIALLY_PAID ($75 paid / $25 due)
BEGIN;
INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
VALUES ('PAY-P1', 'aaaa0013-0000-0000-0000-000000000013', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'CASH', 40.00);
UPDATE public.invoices SET amount_paid = 40.00, outstanding_balance = 60.00, payment_status = 'PARTIALLY_PAID'
 WHERE id = 'aaaa0013-0000-0000-0000-000000000013';
COMMIT;

BEGIN;
INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
VALUES ('PAY-P2', 'aaaa0013-0000-0000-0000-000000000013', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'CARD', 35.00);
UPDATE public.invoices SET amount_paid = 75.00, outstanding_balance = 25.00, payment_status = 'PARTIALLY_PAID'
 WHERE id = 'aaaa0013-0000-0000-0000-000000000013';
COMMIT;

-- T4d: Multiple payments completing Patient B invoice ($40 + $60 = $100 PAID)
INSERT INTO public.invoices (id, invoice_number, patient_id, consultation_charges, laboratory_charges, total_amount, outstanding_balance, payment_status)
VALUES ('bbbb0001-0000-0000-0000-000000000001', 'INV-PAT-B', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 50.00, 50.00, 100.00, 100.00, 'UNPAID');

BEGIN;
INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
VALUES ('PAY-B1', 'bbbb0001-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'CASH', 40.00);
UPDATE public.invoices SET amount_paid = 40.00, outstanding_balance = 60.00, payment_status = 'PARTIALLY_PAID'
 WHERE id = 'bbbb0001-0000-0000-0000-000000000001';
COMMIT;

BEGIN;
INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
VALUES ('PAY-B2', 'bbbb0001-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'INSURANCE', 60.00);
UPDATE public.invoices SET amount_paid = 100.00, outstanding_balance = 0.00, payment_status = 'PAID'
 WHERE id = 'bbbb0001-0000-0000-0000-000000000001';
COMMIT;

-- T4e: Zero-value invoice valid strictly with PAID
INSERT INTO public.invoices (id, invoice_number, patient_id, consultation_charges, total_amount, amount_paid, outstanding_balance, payment_status)
VALUES ('aaaa0009-0000-0000-0000-000000000009', 'INV-ZERO-OK', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 0.00, 0.00, 0.00, 0.00, 'PAID');

-- T4f: Unpaid positive-total CANCELLED and VOID transitions succeed
UPDATE public.invoices SET payment_status = 'CANCELLED', cancelled_at = NOW(), cancel_reason = 'Patient no-show'
 WHERE id = 'aaaa0011-0000-0000-0000-000000000011';

UPDATE public.invoices SET payment_status = 'VOID', voided_at = NOW(), void_reason = 'Duplicate draft'
 WHERE id = 'aaaa0012-0000-0000-0000-000000000012';
SQL
echo "PASSED [T4 Valid Billing Statement Orders, Partial/Multi/Full, Zero-Value, Cancel/Void]"

# ==============================================================================
# T5: False-Positive-Immune Negative Tests (Exact SQLSTATE Assertions Outside EXCEPTION Block)
# ==============================================================================
run_psql "$TEST_URL" <<'SQL'
DO $$
DECLARE
    v_rejected BOOLEAN;
BEGIN
    -- T5a-1: Zero-value invoice cannot be UNPAID (23514)
    v_rejected := FALSE;
    BEGIN
        INSERT INTO public.invoices (invoice_number, patient_id, total_amount, outstanding_balance, payment_status)
        VALUES ('INV-ZERO-UNPAID', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 0.00, 0.00, 'UNPAID');
    EXCEPTION WHEN SQLSTATE '23514' THEN
        v_rejected := TRUE;
    END;
    IF NOT v_rejected THEN RAISE EXCEPTION 'ASSERTION FAILED [T5a-1]: Zero-value UNPAID succeeded unexpectedly.'; END IF;

    -- T5a-2: Zero-value invoice cannot be CANCELLED (23514)
    v_rejected := FALSE;
    BEGIN
        INSERT INTO public.invoices (invoice_number, patient_id, total_amount, outstanding_balance, payment_status, cancelled_at, cancel_reason)
        VALUES ('INV-ZERO-CANCEL', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 0.00, 0.00, 'CANCELLED', NOW(), 'Zero');
    EXCEPTION WHEN SQLSTATE '23514' THEN
        v_rejected := TRUE;
    END;
    IF NOT v_rejected THEN RAISE EXCEPTION 'ASSERTION FAILED [T5a-2]: Zero-value CANCELLED succeeded unexpectedly.'; END IF;

    -- T5a-3: Zero-value invoice cannot be VOID (23514)
    v_rejected := FALSE;
    BEGIN
        INSERT INTO public.invoices (invoice_number, patient_id, total_amount, outstanding_balance, payment_status, voided_at, void_reason)
        VALUES ('INV-ZERO-VOID', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 0.00, 0.00, 'VOID', NOW(), 'Zero');
    EXCEPTION WHEN SQLSTATE '23514' THEN
        v_rejected := TRUE;
    END;
    IF NOT v_rejected THEN RAISE EXCEPTION 'ASSERTION FAILED [T5a-3]: Zero-value VOID succeeded unexpectedly.'; END IF;

    -- T5b: Zero-value invoice cannot receive payment (P0103)
    v_rejected := FALSE;
    BEGIN
        INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
        VALUES ('PAY-ZERO-FAIL', 'aaaa0009-0000-0000-0000-000000000009', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'CASH', 1.00);
    EXCEPTION WHEN SQLSTATE 'P0103' THEN
        v_rejected := TRUE;
    END;
    IF NOT v_rejected THEN RAISE EXCEPTION 'ASSERTION FAILED [T5b]: Zero-value invoice payment succeeded unexpectedly.'; END IF;

    -- T5c: Settled PAID invoice rejects subsequent payment (P0101)
    v_rejected := FALSE;
    BEGIN
        INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
        VALUES ('PAY-SETTLED-FAIL', 'aaaa0001-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'CARD', 5.00);
    EXCEPTION WHEN SQLSTATE 'P0101' THEN
        v_rejected := TRUE;
    END;
    IF NOT v_rejected THEN RAISE EXCEPTION 'ASSERTION FAILED [T5c]: Payment on settled invoice succeeded unexpectedly.'; END IF;

    -- T5d: Ordinary overpayment on partially paid invoice ($75 paid of $100, try $30 -> P0101)
    v_rejected := FALSE;
    BEGIN
        INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
        VALUES ('PAY-OVER-FAIL', 'aaaa0013-0000-0000-0000-000000000013', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'CASH', 30.00);
    EXCEPTION WHEN SQLSTATE 'P0101' THEN
        v_rejected := TRUE;
    END;
    IF NOT v_rejected THEN RAISE EXCEPTION 'ASSERTION FAILED [T5d]: Overpayment succeeded unexpectedly.'; END IF;

    -- T5e: Cross-patient payment rejected (P0104)
    v_rejected := FALSE;
    BEGIN
        INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
        VALUES ('PAY-XPAT-FAIL', 'aaaa0013-0000-0000-0000-000000000013', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'CASH', 10.00);
    EXCEPTION WHEN SQLSTATE 'P0104' THEN
        v_rejected := TRUE;
    END;
    IF NOT v_rejected THEN RAISE EXCEPTION 'ASSERTION FAILED [T5e]: Cross-patient payment succeeded unexpectedly.'; END IF;

    -- T5f: Payment rejected on CANCELLED and VOID invoices (P0102)
    v_rejected := FALSE;
    BEGIN
        INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
        VALUES ('PAY-CANCEL-FAIL', 'aaaa0011-0000-0000-0000-000000000011', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'CASH', 10.00);
    EXCEPTION WHEN SQLSTATE 'P0102' THEN
        v_rejected := TRUE;
    END;
    IF NOT v_rejected THEN RAISE EXCEPTION 'ASSERTION FAILED [T5f-cancel]: Payment on CANCELLED invoice succeeded unexpectedly.'; END IF;

    v_rejected := FALSE;
    BEGIN
        INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
        VALUES ('PAY-VOID-FAIL', 'aaaa0012-0000-0000-0000-000000000012', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'CASH', 10.00);
    EXCEPTION WHEN SQLSTATE 'P0102' THEN
        v_rejected := TRUE;
    END;
    IF NOT v_rejected THEN RAISE EXCEPTION 'ASSERTION FAILED [T5f-void]: Payment on VOID invoice succeeded unexpectedly.'; END IF;

    -- T5g: Partially paid invoice cannot be CANCELLED, edited without adjustment_reason, hard-deleted, or payment updated
    v_rejected := FALSE;
    BEGIN
        UPDATE public.invoices SET payment_status = 'CANCELLED', cancelled_at = NOW(), cancel_reason = 'Illegal cancel'
         WHERE id = 'aaaa0013-0000-0000-0000-000000000013';
    EXCEPTION WHEN SQLSTATE 'P0106' THEN
        v_rejected := TRUE;
    END;
    IF NOT v_rejected THEN RAISE EXCEPTION 'ASSERTION FAILED [T5g-cancel]: Partially paid invoice cancelled unexpectedly.'; END IF;

    v_rejected := FALSE;
    BEGIN
        UPDATE public.invoices SET laboratory_charges = 20.00, total_amount = 120.00, outstanding_balance = 45.00
         WHERE id = 'aaaa0013-0000-0000-0000-000000000013';
    EXCEPTION WHEN SQLSTATE 'P0106' THEN
        v_rejected := TRUE;
    END;
    IF NOT v_rejected THEN RAISE EXCEPTION 'ASSERTION FAILED [T5g-adj]: Partially paid invoice edited without adjustment_reason.'; END IF;

    v_rejected := FALSE;
    BEGIN
        DELETE FROM public.invoices WHERE id = 'aaaa0013-0000-0000-0000-000000000013';
    EXCEPTION WHEN SQLSTATE 'P0105' THEN
        v_rejected := TRUE;
    END;
    IF NOT v_rejected THEN RAISE EXCEPTION 'ASSERTION FAILED [T5g-del]: Invoice hard delete succeeded unexpectedly.'; END IF;

    v_rejected := FALSE;
    BEGIN
        UPDATE public.payments SET amount = 1.00 WHERE payment_number = 'PAY-P1';
    EXCEPTION WHEN SQLSTATE 'P0105' THEN
        v_rejected := TRUE;
    END;
    IF NOT v_rejected THEN RAISE EXCEPTION 'ASSERTION FAILED [T5g-pay-upd]: Payment row updated unexpectedly.'; END IF;
END $$;
SQL

# T5h: Partially paid invoice CANNOT transition to VOID (real transaction -> P0106, state preserved)
expect_psql_failure "T5h Partially paid invoice VOID transition rejected (P0106)" \
    "$TEST_URL" \
    "P0106" \
    "BEGIN;
     UPDATE public.invoices
        SET payment_status = 'VOID',
            voided_at = NOW(),
            void_reason = 'Illegal void on partially paid invoice'
      WHERE id = 'aaaa0013-0000-0000-0000-000000000013';
     COMMIT;"

run_psql "$TEST_URL" <<'SQL'
DO $$
DECLARE v_st VARCHAR(30); v_paid NUMERIC(12,2); v_bal NUMERIC(12,2); v_va TIMESTAMPTZ; v_vr TEXT;
BEGIN
    SELECT payment_status, amount_paid, outstanding_balance, voided_at, void_reason
      INTO v_st, v_paid, v_bal, v_va, v_vr
      FROM public.invoices WHERE id = 'aaaa0013-0000-0000-0000-000000000013';
    IF v_st <> 'PARTIALLY_PAID' OR v_paid <> 75.00 OR v_bal <> 25.00 OR v_va IS NOT NULL OR v_vr IS NOT NULL THEN
        RAISE EXCEPTION 'ASSERTION FAILED [T5h-state]: Partial invoice corrupted after rejected VOID (%, %, %, %, %)',
            v_st, v_paid, v_bal, v_va, v_vr;
    END IF;
END $$;
SQL
echo "PASSED [T5 Negative Constraint, Zero-Value, Overpayment, Cross-Patient & Partial VOID Tests]"

# ==============================================================================
# T6: Deferred Constraint Trigger Tests (ACTUAL COMMIT ATTEMPTS, NOT ROLLBACK!)
# ==============================================================================
expect_psql_failure "T6a Deferred COMMIT rejects inconsistent invoice INSERT without payment (P0107)" \
    "$TEST_URL" \
    "P0107" \
    "BEGIN;
     INSERT INTO public.invoices (invoice_number, patient_id, consultation_charges, total_amount, amount_paid, outstanding_balance, payment_status)
     VALUES ('INV-BAD-INS', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 50.00, 50.00, 20.00, 30.00, 'PARTIALLY_PAID');
     COMMIT;"

expect_psql_failure "T6b Deferred COMMIT rejects invoice UPDATE without payment (P0107)" \
    "$TEST_URL" \
    "P0107" \
    "BEGIN;
     UPDATE public.invoices
        SET amount_paid = 25.00, outstanding_balance = 75.00, payment_status = 'PARTIALLY_PAID'
      WHERE invoice_number = 'INV-ROLLBACK-01';
     COMMIT;"

expect_psql_failure "T6c Deferred COMMIT rejects payment INSERT when invoice balance is not updated (P0107)" \
    "$TEST_URL" \
    "P0107" \
    "BEGIN;
     INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
     VALUES ('PAY-UNSYNCED', 'aaaa0010-0000-0000-0000-000000000010', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'CASH', 25.00);
     COMMIT;"

# T6d: Explicit ROLLBACK leaves 0 persisted rows & balance untouched; verify T6a-c persisted 0 corruption
run_psql "$TEST_URL" <<'SQL'
BEGIN;
INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
VALUES ('PAY-EXPLICIT-RB', 'aaaa0010-0000-0000-0000-000000000010', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'CASH', 25.00);
UPDATE public.invoices SET amount_paid = 25.00, outstanding_balance = 75.00, payment_status = 'PARTIALLY_PAID'
 WHERE id = 'aaaa0010-0000-0000-0000-000000000010';
ROLLBACK;

DO $$
DECLARE v_cnt INT; v_paid NUMERIC(12,2); v_bal NUMERIC(12,2); v_st VARCHAR(30);
BEGIN
    SELECT COUNT(*) INTO v_cnt FROM public.invoices WHERE invoice_number = 'INV-BAD-INS';
    IF v_cnt <> 0 THEN RAISE EXCEPTION 'ASSERTION FAILED [T6a]: Rejected INV-BAD-INS persisted!'; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.payments WHERE invoice_id = 'aaaa0010-0000-0000-0000-000000000010';
    IF v_cnt <> 0 THEN RAISE EXCEPTION 'ASSERTION FAILED [T6c/d]: Uncommitted/rolled-back payment persisted!'; END IF;

    SELECT amount_paid, outstanding_balance, payment_status INTO v_paid, v_bal, v_st
      FROM public.invoices WHERE id = 'aaaa0010-0000-0000-0000-000000000010';
    IF v_paid <> 0.00 OR v_bal <> 100.00 OR v_st <> 'UNPAID' THEN
        RAISE EXCEPTION 'ASSERTION FAILED [T6b/d]: INV-ROLLBACK-01 corrupted (paid=%, bal=%, status=%)', v_paid, v_bal, v_st;
    END IF;
END $$;
SQL
echo "PASSED [T6 Deferred Trigger COMMIT Abort & Rollback Persistence Verification]"

# ==============================================================================
# T7: Two-Session Concurrent Payment Races (Explicit Exit Status Verification)
# ==============================================================================
run_concurrent_overpay_race() {
    local label="${1:?label required}"
    local s1_sql="${2:?s1_sql required}"
    local s2_sql="${3:?s2_sql required}"

    local s1_log s2_log s1_pid s1_rc=0 s2_rc=0
    s1_log=$(mktemp)
    s2_log=$(mktemp)
    TMP_LOGS+=("$s1_log" "$s2_log")

    set +e
    psql "$TEST_URL" -X -q -v ON_ERROR_STOP=1 --set=VERBOSITY=verbose <<< "$s1_sql" >"$s1_log" 2>&1 &
    s1_pid=$!

    sleep 0.5
    psql "$TEST_URL" -X -q -v ON_ERROR_STOP=1 --set=VERBOSITY=verbose <<< "$s2_sql" >"$s2_log" 2>&1
    s2_rc=$?

    wait "$s1_pid"
    s1_rc=$?
    set -e

    if [ "$s1_rc" -ne 0 ]; then
        echo "FAILED [$label]: Background Session 1 failed unexpectedly (rc=$s1_rc). Output:" >&2
        cat "$s1_log" >&2
        exit 1
    fi
    if [ "$s2_rc" -eq 0 ]; then
        echo "FAILED [$label]: Competing Session 2 unexpectedly SUCCEEDED instead of rejecting overpayment." >&2
        cat "$s2_log" >&2
        exit 1
    fi
    if ! grep -Fq "P0101" "$s2_log"; then
        echo "FAILED [$label]: Competing Session 2 failed (rc=$s2_rc) with unexpected error instead of P0101:" >&2
        cat "$s2_log" >&2
        exit 1
    fi
    echo "PASSED [$label] (Session 1 rc=0; Competing Session 2 rejected with P0101)"
}

# T7a: Payment-first competing $60 vs $60 on $100 INV-CONC-01
run_concurrent_overpay_race "T7a Concurrent payment-first race" \
"BEGIN;
 INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
 VALUES ('PAY-CONC-S1', 'cccc0001-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'CARD', 60.00);
 SELECT pg_sleep(2);
 UPDATE public.invoices SET amount_paid = 60.00, outstanding_balance = 40.00, payment_status = 'PARTIALLY_PAID'
  WHERE id = 'cccc0001-0000-0000-0000-000000000001';
 COMMIT;" \
"BEGIN;
 INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
 VALUES ('PAY-CONC-S2', 'cccc0001-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'CARD', 60.00);
 UPDATE public.invoices SET amount_paid = 100.00, outstanding_balance = 0.00, payment_status = 'PAID'
  WHERE id = 'cccc0001-0000-0000-0000-000000000001';
 COMMIT;"

# T7b: Invoice-update-first competing $100 vs $100 on $100 INV-CONC-02
run_concurrent_overpay_race "T7b Concurrent invoice-update-first race" \
"BEGIN;
 UPDATE public.invoices SET amount_paid = 100.00, outstanding_balance = 0.00, payment_status = 'PAID'
  WHERE id = 'cccc0002-0000-0000-0000-000000000002';
 SELECT pg_sleep(2);
 INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
 VALUES ('PAY-CONC2-S1', 'cccc0002-0000-0000-0000-000000000002', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'UPI', 100.00);
 COMMIT;" \
"BEGIN;
 UPDATE public.invoices SET amount_paid = 100.00, outstanding_balance = 0.00, payment_status = 'PAID'
  WHERE id = 'cccc0002-0000-0000-0000-000000000002';
 INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
 VALUES ('PAY-CONC2-S2', 'cccc0002-0000-0000-0000-000000000002', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'UPI', 100.00);
 COMMIT;"

# T7c: Two concurrent valid non-overpaying payments ($40 + $60 = $100) using lock-first + additive update
S3_LOG=$(mktemp); S4_LOG=$(mktemp)
TMP_LOGS+=("$S3_LOG" "$S4_LOG")
S3_RC=0; S4_RC=0
set +e
psql "$TEST_URL" -X -q -v ON_ERROR_STOP=1 --set=VERBOSITY=verbose <<'SQL' >"$S3_LOG" 2>&1 &
BEGIN;
INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
VALUES ('PAY-CONC3-S1', 'cccc0003-0000-0000-0000-000000000003', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'CASH', 40.00);
SELECT pg_sleep(1.5);
UPDATE public.invoices
   SET amount_paid = amount_paid + 40.00,
       outstanding_balance = total_amount - (amount_paid + 40.00),
       payment_status = CASE WHEN total_amount - (amount_paid + 40.00) = 0.00 THEN 'PAID' ELSE 'PARTIALLY_PAID' END
 WHERE id = 'cccc0003-0000-0000-0000-000000000003';
COMMIT;
SQL
S3_PID=$!

sleep 0.4
psql "$TEST_URL" -X -q -v ON_ERROR_STOP=1 --set=VERBOSITY=verbose <<'SQL' >"$S4_LOG" 2>&1 &
BEGIN;
INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount)
VALUES ('PAY-CONC3-S2', 'cccc0003-0000-0000-0000-000000000003', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'CARD', 60.00);
UPDATE public.invoices
   SET amount_paid = amount_paid + 60.00,
       outstanding_balance = total_amount - (amount_paid + 60.00),
       payment_status = CASE WHEN total_amount - (amount_paid + 60.00) = 0.00 THEN 'PAID' ELSE 'PARTIALLY_PAID' END
 WHERE id = 'cccc0003-0000-0000-0000-000000000003';
COMMIT;
SQL
S4_PID=$!

wait "$S3_PID"; S3_RC=$?
wait "$S4_PID"; S4_RC=$?
set -e

if [ "$S3_RC" -ne 0 ] || [ "$S4_RC" -ne 0 ]; then
    echo "FAILED [T7c Concurrent non-overpaying \$40 + \$60]: S3_RC=${S3_RC}, S4_RC=${S4_RC}" >&2
    cat "$S3_LOG" >&2; cat "$S4_LOG" >&2
    exit 1
fi
echo 'PASSED [T7c Concurrent valid non-overpaying $40 + $60 sessions both exited 0]'

# Post-concurrency exact ledger assertions
run_psql "$TEST_URL" <<'SQL'
DO $$
DECLARE
    v_cnt INT; v_sum NUMERIC(12,2); v_paid NUMERIC(12,2); v_bal NUMERIC(12,2); v_st VARCHAR(30);
BEGIN
    SELECT COUNT(*), COALESCE(SUM(amount), 0.00) INTO v_cnt, v_sum
      FROM public.payments WHERE invoice_id = 'cccc0001-0000-0000-0000-000000000001';
    SELECT amount_paid, outstanding_balance, payment_status INTO v_paid, v_bal, v_st
      FROM public.invoices WHERE id = 'cccc0001-0000-0000-0000-000000000001';
    IF v_cnt <> 1 OR v_sum <> 60.00 OR v_paid <> 60.00 OR v_bal <> 40.00 OR v_st <> 'PARTIALLY_PAID' THEN
        RAISE EXCEPTION 'ASSERTION FAILED [INV-CONC-01]: cnt=%, sum=%, paid=%, bal=%, status=%', v_cnt, v_sum, v_paid, v_bal, v_st;
    END IF;

    SELECT COUNT(*), COALESCE(SUM(amount), 0.00) INTO v_cnt, v_sum
      FROM public.payments WHERE invoice_id = 'cccc0002-0000-0000-0000-000000000002';
    SELECT amount_paid, outstanding_balance, payment_status INTO v_paid, v_bal, v_st
      FROM public.invoices WHERE id = 'cccc0002-0000-0000-0000-000000000002';
    IF v_cnt <> 1 OR v_sum <> 100.00 OR v_paid <> 100.00 OR v_bal <> 0.00 OR v_st <> 'PAID' THEN
        RAISE EXCEPTION 'ASSERTION FAILED [INV-CONC-02]: cnt=%, sum=%, paid=%, bal=%, status=%', v_cnt, v_sum, v_paid, v_bal, v_st;
    END IF;

    SELECT COUNT(*), COALESCE(SUM(amount), 0.00) INTO v_cnt, v_sum
      FROM public.payments WHERE invoice_id = 'cccc0003-0000-0000-0000-000000000003';
    SELECT amount_paid, outstanding_balance, payment_status INTO v_paid, v_bal, v_st
      FROM public.invoices WHERE id = 'cccc0003-0000-0000-0000-000000000003';
    IF v_cnt <> 2 OR v_sum <> 100.00 OR v_paid <> 100.00 OR v_bal <> 0.00 OR v_st <> 'PAID' THEN
        RAISE EXCEPTION 'ASSERTION FAILED [INV-CONC-03]: cnt=%, sum=%, paid=%, bal=%, status=%', v_cnt, v_sum, v_paid, v_bal, v_st;
    END IF;
END $$;
SQL
echo "PASSED [T7 Post-Concurrency Ledger Assertions]"

# ==============================================================================
# T8: Notification ON CONFLICT DO NOTHING Deduplication & Ownership Scope
# ==============================================================================
run_psql "$TEST_URL" <<'SQL'
BEGIN;
INSERT INTO public.notifications (patient_id, recipient_role, category, event_type, deduplication_key, title, message)
VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'PATIENT', 'BILLING', 'INVOICE_CREATED', 'INVOICE_CREATED:aaaa0001', 'Invoice Ready', 'INV-ORDER-A ready'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'PATIENT', 'BILLING', 'INVOICE_CREATED', 'INVOICE_CREATED:bbbb0001', 'Invoice Ready', 'INV-PAT-B ready')
ON CONFLICT (patient_id, deduplication_key) WHERE patient_id IS NOT NULL AND deduplication_key IS NOT NULL DO NOTHING;

-- Duplicate retry for Patient A inside active transaction must succeed cleanly without 25P02 abort
INSERT INTO public.notifications (patient_id, recipient_role, category, event_type, deduplication_key, title, message)
VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'PATIENT', 'BILLING', 'INVOICE_CREATED', 'INVOICE_CREATED:aaaa0001', 'Invoice Ready', 'Duplicate ignored')
ON CONFLICT (patient_id, deduplication_key) WHERE patient_id IS NOT NULL AND deduplication_key IS NOT NULL DO NOTHING;

INSERT INTO public.notifications (staff_user_id, recipient_role, category, event_type, deduplication_key, title, message)
VALUES
  ('33333333-3333-3333-3333-333333333333', 'RECEPTIONIST', 'BILLING',    'DESK_ALERT', 'DESK_ALERT:1', 'Desk Alert', 'Check desk'),
  ('44444444-4444-4444-4444-444444444444', 'LAB_STAFF',    'LAB_REPORT', 'LAB_ALERT',  'LAB_ALERT:1',  'STAT Sample', 'Urgent lab')
ON CONFLICT (staff_user_id, deduplication_key) WHERE staff_user_id IS NOT NULL AND deduplication_key IS NOT NULL DO NOTHING;

INSERT INTO public.notifications (staff_user_id, recipient_role, category, event_type, deduplication_key, title, message)
VALUES ('44444444-4444-4444-4444-444444444444', 'LAB_STAFF', 'LAB_REPORT', 'LAB_ALERT', 'LAB_ALERT:1', 'STAT Sample', 'Duplicate ignored')
ON CONFLICT (staff_user_id, deduplication_key) WHERE staff_user_id IS NOT NULL AND deduplication_key IS NOT NULL DO NOTHING;
COMMIT;

DO $$
DECLARE v_cnt INT;
BEGIN
    SELECT COUNT(*) INTO v_cnt FROM public.notifications;
    IF v_cnt <> 4 THEN RAISE EXCEPTION 'ASSERTION FAILED [T8]: Expected 4 deduplicated notifications, found %.', v_cnt; END IF;
END $$;
SQL
echo "PASSED [T8 Notification ON CONFLICT DO NOTHING Deduplication]"

# ==============================================================================
# T9: RLS Isolation vs ACL Permission Denied + Function Security Catalog Checks
# ==============================================================================
run_psql "$TEST_URL" <<'SQL'
-- T9a: Patient A (`authenticated`) sees ONLY Patient A records (patients RLS returns 0 rows cleanly)
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
DO $$
DECLARE
    v_pat_rows INT; v_inv_a INT; v_inv_other INT; v_pay_a INT; v_pay_other INT; v_not_a INT; v_not_other INT;
    v_helper_pid UUID;
BEGIN
    SELECT COUNT(*) INTO v_pat_rows FROM public.patients; -- Passes ACL, filtered to 0 via RLS
    SELECT public.rls_current_patient_id() INTO v_helper_pid;
    SELECT COUNT(*) INTO v_inv_a     FROM public.invoices WHERE patient_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    SELECT COUNT(*) INTO v_inv_other FROM public.invoices WHERE patient_id <> 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    SELECT COUNT(*) INTO v_pay_a     FROM public.payments WHERE patient_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    SELECT COUNT(*) INTO v_pay_other FROM public.payments WHERE patient_id <> 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    SELECT COUNT(*) INTO v_not_a     FROM public.notifications WHERE patient_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' AND recipient_role = 'PATIENT';
    SELECT COUNT(*) INTO v_not_other FROM public.notifications WHERE patient_id IS DISTINCT FROM 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' OR recipient_role <> 'PATIENT';

    IF v_pat_rows <> 0 THEN RAISE EXCEPTION 'ASSERTION FAILED [T9a]: public.patients leaked % rows!', v_pat_rows; END IF;
    IF v_helper_pid IS DISTINCT FROM 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::UUID THEN RAISE EXCEPTION 'ASSERTION FAILED [T9a]: helper returned %', v_helper_pid; END IF;
    IF v_inv_a <> 7 OR v_inv_other <> 0 THEN RAISE EXCEPTION 'ASSERTION FAILED [T9a invoices]: own=%, other=%', v_inv_a, v_inv_other; END IF;
    IF v_pay_a <> 4 OR v_pay_other <> 0 THEN RAISE EXCEPTION 'ASSERTION FAILED [T9a payments]: own=%, other=%', v_pay_a, v_pay_other; END IF;
    IF v_not_a <> 1 OR v_not_other <> 0 THEN RAISE EXCEPTION 'ASSERTION FAILED [T9a notifs]: own=%, other=%', v_not_a, v_not_other; END IF;
END $$;
COMMIT;

-- T9b: Patient B (`authenticated`) sees ONLY Patient B records
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
DO $$
DECLARE v_inv_b INT; v_inv_other INT; v_pay_b INT; v_not_b INT; v_not_other INT;
BEGIN
    SELECT COUNT(*) INTO v_inv_b     FROM public.invoices WHERE patient_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
    SELECT COUNT(*) INTO v_inv_other FROM public.invoices WHERE patient_id <> 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
    SELECT COUNT(*) INTO v_pay_b     FROM public.payments WHERE patient_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
    SELECT COUNT(*) INTO v_not_b     FROM public.notifications WHERE patient_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' AND recipient_role = 'PATIENT';
    SELECT COUNT(*) INTO v_not_other FROM public.notifications WHERE patient_id IS DISTINCT FROM 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' OR recipient_role <> 'PATIENT';

    IF v_inv_b <> 4 OR v_inv_other <> 0 THEN RAISE EXCEPTION 'ASSERTION FAILED [T9b invoices]: own=%, other=%', v_inv_b, v_inv_other; END IF;
    IF v_pay_b <> 6 THEN RAISE EXCEPTION 'ASSERTION FAILED [T9b payments]: own=%', v_pay_b; END IF;
    IF v_not_b <> 1 OR v_not_other <> 0 THEN RAISE EXCEPTION 'ASSERTION FAILED [T9b notifs]: own=%, other=%', v_not_b, v_not_other; END IF;
END $$;
COMMIT;

-- T9c: Active Receptionist sees authorized billing records & only own RECEPTIONIST notification
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', true);
DO $$
DECLARE v_inv_tot INT; v_pay_tot INT; v_not_rec INT; v_not_other INT; v_pid UUID;
BEGIN
    SELECT public.rls_current_patient_id() INTO v_pid;
    SELECT COUNT(*) INTO v_inv_tot   FROM public.invoices;
    SELECT COUNT(*) INTO v_pay_tot   FROM public.payments;
    SELECT COUNT(*) INTO v_not_rec   FROM public.notifications WHERE staff_user_id = '33333333-3333-3333-3333-333333333333';
    SELECT COUNT(*) INTO v_not_other FROM public.notifications WHERE staff_user_id IS DISTINCT FROM '33333333-3333-3333-3333-333333333333';

    IF v_pid IS NOT NULL THEN RAISE EXCEPTION 'ASSERTION FAILED [T9c]: Receptionist got patient UUID %', v_pid; END IF;
    IF v_inv_tot <> 11 OR v_pay_tot <> 10 THEN RAISE EXCEPTION 'ASSERTION FAILED [T9c billing]: inv=%, pay=%', v_inv_tot, v_pay_tot; END IF;
    IF v_not_rec <> 1 OR v_not_other <> 0 THEN RAISE EXCEPTION 'ASSERTION FAILED [T9c notifs]: own=%, other=%', v_not_rec, v_not_other; END IF;
END $$;
COMMIT;

-- T9d: Inactive Receptionist (`is_active = FALSE`) sees 0 rows via RLS
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333339', true);
DO $$
DECLARE v_inv INT; v_pay INT; v_not INT;
BEGIN
    SELECT COUNT(*) INTO v_inv FROM public.invoices;
    SELECT COUNT(*) INTO v_pay FROM public.payments;
    SELECT COUNT(*) INTO v_not FROM public.notifications;
    IF v_inv <> 0 OR v_pay <> 0 OR v_not <> 0 THEN
        RAISE EXCEPTION 'ASSERTION FAILED [T9d]: Inactive Receptionist saw rows (% / % / %)', v_inv, v_pay, v_not;
    END IF;
END $$;
COMMIT;

-- T9e: Active Lab Staff sees 0 invoices/payments via RLS & ONLY own LAB_STAFF notification
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', true);
DO $$
DECLARE v_inv INT; v_pay INT; v_not_lab INT; v_not_other INT;
BEGIN
    SELECT COUNT(*) INTO v_inv FROM public.invoices;
    SELECT COUNT(*) INTO v_pay FROM public.payments;
    SELECT COUNT(*) INTO v_not_lab   FROM public.notifications WHERE staff_user_id = '44444444-4444-4444-4444-444444444444';
    SELECT COUNT(*) INTO v_not_other FROM public.notifications WHERE staff_user_id IS DISTINCT FROM '44444444-4444-4444-4444-444444444444';
    IF v_inv <> 0 OR v_pay <> 0 THEN RAISE EXCEPTION 'ASSERTION FAILED [T9e billing]: inv=%, pay=%', v_inv, v_pay; END IF;
    IF v_not_lab <> 1 OR v_not_other <> 0 THEN RAISE EXCEPTION 'ASSERTION FAILED [T9e notifs]: own=%, other=%', v_not_lab, v_not_other; END IF;
END $$;
COMMIT;

-- T9f: Function security catalog verification using pg_options_to_table(proconfig)
DO $$
DECLARE
    v_fn       RECORD;
    v_sp_count INT;
    v_sp_val   TEXT;
BEGIN
    FOR v_fn IN
        SELECT p.oid, n.nspname || '.' || p.proname AS fqname, r.rolname AS owner_name,
               r.rolsuper, r.rolbypassrls, p.prosecdef, p.proconfig
          FROM pg_proc p
          JOIN pg_namespace n ON n.oid = p.pronamespace
          JOIN pg_roles r ON r.oid = p.proowner
         WHERE n.nspname = 'public' AND p.proname IN ('rls_current_patient_id', 'rls_has_active_role')
    LOOP
        IF NOT v_fn.prosecdef THEN RAISE EXCEPTION 'Function % is not SECURITY DEFINER', v_fn.fqname; END IF;

        SELECT COUNT(*), COALESCE(MIN(pg_catalog.btrim(COALESCE(cfg.option_value, ''), ' "')), '')
          INTO v_sp_count, v_sp_val
          FROM pg_catalog.pg_options_to_table(v_fn.proconfig) cfg
         WHERE cfg.option_name = 'search_path';
        IF v_sp_count <> 1 OR v_sp_val <> '' THEN
            RAISE EXCEPTION 'Function % missing pinned empty search_path (count=%, val=%)', v_fn.fqname, v_sp_count, v_sp_val;
        END IF;

        IF v_fn.owner_name <> current_user THEN
            RAISE EXCEPTION 'Function % owned by % instead of migration owner %', v_fn.fqname, v_fn.owner_name, current_user;
        END IF;
        IF NOT (v_fn.rolsuper OR v_fn.rolbypassrls) THEN
            RAISE EXCEPTION 'Migration owner % does not hold BYPASSRLS in test DB', v_fn.owner_name;
        END IF;
        IF pg_catalog.has_function_privilege('anon', v_fn.oid, 'EXECUTE') THEN
            RAISE EXCEPTION 'anon must not execute %', v_fn.fqname;
        END IF;
        IF NOT pg_catalog.has_function_privilege('authenticated', v_fn.oid, 'EXECUTE') THEN
            RAISE EXCEPTION 'authenticated missing EXECUTE on %', v_fn.fqname;
        END IF;
    END LOOP;
END $$;
SQL
echo "PASSED [T9a-f RLS Isolation vs Filtered 0-Row Results & Function Security]"

# T9g: ACL Permission Denied Checks (`SQLSTATE 42501 permission denied`)
expect_psql_failure "T9g-1 anon SELECT invoices denied (42501)" "$TEST_URL" "42501" \
    "BEGIN; SET LOCAL ROLE anon; SELECT * FROM public.invoices; COMMIT;"
expect_psql_failure "T9g-2 anon SELECT payments denied (42501)" "$TEST_URL" "42501" \
    "BEGIN; SET LOCAL ROLE anon; SELECT * FROM public.payments; COMMIT;"
expect_psql_failure "T9g-3 anon SELECT notifications denied (42501)" "$TEST_URL" "42501" \
    "BEGIN; SET LOCAL ROLE anon; SELECT * FROM public.notifications; COMMIT;"
expect_psql_failure "T9g-4 anon EXECUTE rls_current_patient_id denied (42501)" "$TEST_URL" "42501" \
    "BEGIN; SET LOCAL ROLE anon; SELECT public.rls_current_patient_id(); COMMIT;"
expect_psql_failure "T9g-5 anon EXECUTE rls_has_active_role denied (42501)" "$TEST_URL" "42501" \
    "BEGIN; SET LOCAL ROLE anon; SELECT public.rls_has_active_role(ARRAY['PATIENT']); COMMIT;"
expect_psql_failure "T9g-6 authenticated direct UPDATE notifications denied (42501)" "$TEST_URL" "42501" \
    "BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true); UPDATE public.notifications SET is_read = TRUE, read_at = NOW(); COMMIT;"
expect_psql_failure "T9g-7 authenticated direct INSERT payments denied (42501)" "$TEST_URL" "42501" \
    "BEGIN; SET LOCAL ROLE authenticated; INSERT INTO public.payments (payment_number, invoice_id, patient_id, payment_method, amount) VALUES ('PAY-HACK', 'aaaa0013-0000-0000-0000-000000000013', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'CASH', 1); COMMIT;"
expect_psql_failure "T9g-8 authenticated ALTER FUNCTION denied (42501)" "$TEST_URL" "42501" \
    "BEGIN; SET LOCAL ROLE authenticated; ALTER FUNCTION public.rls_current_patient_id() SET search_path = public; COMMIT;"
expect_psql_failure "T9g-9 authenticated REPLACE FUNCTION denied (42501)" "$TEST_URL" "42501" \
    "BEGIN; SET LOCAL ROLE authenticated; CREATE OR REPLACE FUNCTION public.rls_current_patient_id() RETURNS UUID LANGUAGE sql AS \$\$ SELECT NULL::UUID \$\$; COMMIT;"
expect_psql_failure "T9g-10 authenticated DROP FUNCTION denied (42501)" "$TEST_URL" "42501" \
    "BEGIN; SET LOCAL ROLE authenticated; DROP FUNCTION public.rls_has_active_role(TEXT[]); COMMIT;"
expect_psql_failure "T9g-11 anon ALTER FUNCTION denied (42501)" "$TEST_URL" "42501" \
    "BEGIN; SET LOCAL ROLE anon; ALTER FUNCTION public.rls_current_patient_id() SET search_path = public; COMMIT;"

run_psql "$PG_URL" -c "DROP DATABASE IF EXISTS $WORK_DB;"
echo "ALL V006 POSTGRESQL HARNESS CHECKS COMPLETED SUCCESSFULLY"

