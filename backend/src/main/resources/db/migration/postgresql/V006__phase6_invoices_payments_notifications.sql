-- ==============================================================================
-- MediSphere Hospital Management System
-- Flyway Migration V006: Phase 6 Billing (Invoices, Payments) & Notifications
-- Target Engine: PostgreSQL 15+ (Supabase Managed PostgreSQL)
-- ==============================================================================
-- IMPORTANT:
--   * Zero `IF NOT EXISTS` silent skips on target tables/indexes/triggers.
--   * Explicit pre-migration baseline validation + conflict detection.
--   * Append-only payments audit ledger + order-independent deferred balance checks.
--   * Hardened SECURITY DEFINER RLS helpers pinned to empty search_path.
-- ==============================================================================

-- ==============================================================================
-- 0. PRE-MIGRATION BASELINE & CONFLICT VERIFICATION
-- ==============================================================================
DO $$
DECLARE
    v_name TEXT;
    v_req_tables TEXT[] := ARRAY[
        'public.profiles',
        'public.staff',
        'public.doctors',
        'public.patients',
        'public.appointments',
        'public.consultations',
        'public.prescriptions',
        'public.lab_reports'
    ];
    v_new_tables TEXT[] := ARRAY[
        'public.invoices',
        'public.payments',
        'public.notifications'
    ];
    v_new_funcs TEXT[] := ARRAY[
        'fn_invoices_prevent_delete',
        'fn_invoices_enforce_immutability',
        'fn_payments_immutable_audit',
        'fn_payments_validate_before_insert',
        'fn_verify_invoice_payment_totals',
        'rls_current_patient_id',
        'rls_has_active_role'
    ];
    v_new_triggers TEXT[] := ARRAY[
        'trg_invoices_prevent_delete',
        'trg_invoices_enforce_immutability',
        'trg_payments_immutable_audit',
        'trg_payments_validate_before_insert',
        'trg_verify_payment_totals_on_payments',
        'trg_verify_payment_totals_on_invoices'
    ];
    v_new_indexes TEXT[] := ARRAY[
        'uq_invoices_id_patient',
        'idx_invoices_patient_date',
        'idx_invoices_patient_status',
        'idx_invoices_retention_until',
        'uq_invoices_active_appointment',
        'idx_payments_invoice_paid_at',
        'idx_payments_patient_paid_at',
        'idx_notifications_patient_created',
        'idx_notifications_patient_unread',
        'idx_notifications_staff_created',
        'uq_notifications_patient_dedup',
        'uq_notifications_staff_dedup'
    ];
    v_fk RECORD;
    v_conflict RECORD;
BEGIN
    -- 0.1 Confirm required Supabase roles, auth.users, auth.uid(), and gen_random_uuid()
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        RAISE EXCEPTION 'Pre-migration check failed: role "anon" does not exist.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        RAISE EXCEPTION 'Pre-migration check failed: role "authenticated" does not exist.';
    END IF;
    IF to_regclass('auth.users') IS NULL THEN
        RAISE EXCEPTION 'Pre-migration check failed: table auth.users does not exist.';
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
         WHERE n.nspname = 'auth' AND p.proname = 'uid'
    ) THEN
        RAISE EXCEPTION 'Pre-migration check failed: function auth.uid() does not exist.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'gen_random_uuid') THEN
        RAISE EXCEPTION 'Pre-migration check failed: function gen_random_uuid() is unavailable.';
    END IF;

    -- 0.2 Confirm all Phase 1-5 baseline tables exist
    FOREACH v_name IN ARRAY v_req_tables LOOP
        IF to_regclass(v_name) IS NULL THEN
            RAISE EXCEPTION 'Pre-migration check failed: required Phase 5 baseline table % does not exist.', v_name;
        END IF;
    END LOOP;

    -- 0.3 Confirm expected columns on all Phase 5 baseline tables
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = 'profiles'
           AND column_name IN ('id', 'email', 'role', 'is_active')
         GROUP BY table_schema, table_name HAVING COUNT(*) = 4
    ) THEN
        RAISE EXCEPTION 'Pre-migration check failed: public.profiles missing required columns (id, email, role, is_active).';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = 'staff'
           AND column_name IN ('id', 'user_id', 'staff_id', 'role', 'is_active')
         GROUP BY table_schema, table_name HAVING COUNT(*) = 5
    ) THEN
        RAISE EXCEPTION 'Pre-migration check failed: public.staff missing required columns (id, user_id, staff_id, role, is_active).';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = 'doctors'
           AND column_name IN ('id', 'user_id', 'license_number', 'specialization', 'consultation_fee')
         GROUP BY table_schema, table_name HAVING COUNT(*) = 5
    ) THEN
        RAISE EXCEPTION 'Pre-migration check failed: public.doctors missing required columns.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = 'patients'
           AND column_name IN ('id', 'user_id', 'patient_code')
         GROUP BY table_schema, table_name HAVING COUNT(*) = 3
    ) THEN
        RAISE EXCEPTION 'Pre-migration check failed: public.patients missing required columns (id, user_id, patient_code).';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = 'appointments'
           AND column_name IN ('id', 'appointment_number', 'patient_id', 'doctor_id', 'status')
         GROUP BY table_schema, table_name HAVING COUNT(*) = 5
    ) THEN
        RAISE EXCEPTION 'Pre-migration check failed: public.appointments missing required columns.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = 'consultations'
           AND column_name IN ('id', 'patient_id', 'doctor_id')
         GROUP BY table_schema, table_name HAVING COUNT(*) = 3
    ) THEN
        RAISE EXCEPTION 'Pre-migration check failed: public.consultations missing required columns (id, patient_id, doctor_id).';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = 'prescriptions'
           AND column_name IN ('id', 'patient_id', 'doctor_id')
         GROUP BY table_schema, table_name HAVING COUNT(*) = 3
    ) THEN
        RAISE EXCEPTION 'Pre-migration check failed: public.prescriptions missing required columns (id, patient_id, doctor_id).';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = 'lab_reports'
           AND column_name IN ('id', 'patient_id', 'doctor_id', 'test_name', 'status')
         GROUP BY table_schema, table_name HAVING COUNT(*) = 5
    ) THEN
        RAISE EXCEPTION 'Pre-migration check failed: public.lab_reports missing required columns (id, patient_id, doctor_id, test_name, status).';
    END IF;

    -- 0.4 Confirm Primary Keys across all Phase 5 baseline tables
    FOR v_name IN SELECT unnest(ARRAY['profiles', 'staff', 'doctors', 'patients', 'appointments', 'consultations', 'prescriptions', 'lab_reports']) LOOP
        IF NOT EXISTS (
            SELECT 1
              FROM pg_constraint c
              JOIN pg_class t     ON t.oid = c.conrelid
              JOIN pg_namespace n ON n.oid = t.relnamespace
              JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = c.conkey[1]
             WHERE c.contype = 'p'
               AND pg_catalog.array_length(c.conkey, 1) = 1
               AND n.nspname = 'public'
               AND t.relname = v_name
               AND a.attname = 'id'
        ) THEN
            RAISE EXCEPTION 'Pre-migration check failed: public.%(id) primary key is missing.', v_name;
        END IF;
    END LOOP;

    -- 0.5 Confirm expected Foreign Keys across Phase 5 domain tables
    FOR v_fk IN
        SELECT * FROM (VALUES
            ('public', 'profiles',      'id',         'auth',   'users',    'id'),
            ('public', 'staff',         'user_id',    'public', 'profiles', 'id'),
            ('public', 'doctors',       'user_id',    'public', 'profiles', 'id'),
            ('public', 'patients',      'user_id',    'public', 'profiles', 'id'),
            ('public', 'appointments',  'patient_id', 'public', 'patients', 'id'),
            ('public', 'appointments',  'doctor_id',  'public', 'doctors',  'id'),
            ('public', 'consultations', 'patient_id', 'public', 'patients', 'id'),
            ('public', 'consultations', 'doctor_id',  'public', 'doctors',  'id'),
            ('public', 'prescriptions', 'patient_id', 'public', 'patients', 'id'),
            ('public', 'prescriptions', 'doctor_id',  'public', 'doctors',  'id'),
            ('public', 'lab_reports',   'patient_id', 'public', 'patients', 'id'),
            ('public', 'lab_reports',   'doctor_id',  'public', 'doctors',  'id')
        ) AS expected(src_schema, src_tbl, src_col, dst_schema, dst_tbl, dst_col)
    LOOP
        IF NOT EXISTS (
            SELECT 1
              FROM pg_constraint c
              JOIN pg_class src      ON src.oid = c.conrelid
              JOIN pg_namespace sn   ON sn.oid = src.relnamespace
              JOIN pg_class dst      ON dst.oid = c.confrelid
              JOIN pg_namespace dn   ON dn.oid = dst.relnamespace
              JOIN pg_attribute sa   ON sa.attrelid = src.oid AND sa.attnum = c.conkey[1]
              JOIN pg_attribute da   ON da.attrelid = dst.oid AND da.attnum = c.confkey[1]
             WHERE c.contype = 'f'
               AND pg_catalog.array_length(c.conkey, 1) = 1
               AND sn.nspname = v_fk.src_schema AND src.relname = v_fk.src_tbl AND sa.attname = v_fk.src_col
               AND dn.nspname = v_fk.dst_schema AND dst.relname = v_fk.dst_tbl AND da.attname = v_fk.dst_col
        ) THEN
            RAISE EXCEPTION 'Pre-migration check failed: expected FK %.%(%) -> %.%(%) is missing.',
                v_fk.src_schema, v_fk.src_tbl, v_fk.src_col,
                v_fk.dst_schema, v_fk.dst_tbl, v_fk.dst_col;
        END IF;
    END LOOP;

    -- 0.6 Confirm 1:1 unique keys on staff(user_id), doctors(user_id), and patients(user_id)
    FOR v_name IN SELECT unnest(ARRAY['staff', 'doctors', 'patients']) LOOP
        IF NOT EXISTS (
            SELECT 1
              FROM pg_index ix
              JOIN pg_class t     ON t.oid = ix.indrelid
              JOIN pg_namespace n ON n.oid = t.relnamespace
              JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(ix.indkey)
             WHERE ix.indisunique = TRUE
               AND ix.indnkeyatts = 1
               AND n.nspname = 'public'
               AND t.relname = v_name
               AND a.attname = 'user_id'
        ) THEN
            RAISE EXCEPTION 'Pre-migration check failed: unique constraint/index on public.%(user_id) is missing.', v_name;
        END IF;
    END LOOP;

    -- 0.7 Confirm RLS state on Phase 5 baseline tables
    FOR v_name IN SELECT unnest(ARRAY['profiles', 'staff', 'doctors', 'patients', 'appointments', 'consultations', 'prescriptions', 'lab_reports']) LOOP
        IF NOT EXISTS (
            SELECT 1 FROM pg_class t JOIN pg_namespace n ON n.oid = t.relnamespace
             WHERE n.nspname = 'public' AND t.relname = v_name AND t.relrowsecurity = TRUE
        ) THEN
            RAISE EXCEPTION 'Pre-migration check failed: expected RLS enabled on public.%.', v_name;
        END IF;
    END LOOP;

    -- 0.8 Confirm none of the target Phase 6 tables exist
    FOREACH v_name IN ARRAY v_new_tables LOOP
        IF to_regclass(v_name) IS NOT NULL THEN
            RAISE EXCEPTION 'Pre-migration check failed: target table % already exists.', v_name;
        END IF;
    END LOOP;

    -- 0.9 Confirm none of the Phase 6 triggers exist on any relation in public schema
    SELECT t.tgname, n.nspname || '.' || c.relname AS rel_fullname
      INTO v_conflict
      FROM pg_trigger t
      JOIN pg_class c     ON c.oid = t.tgrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE NOT t.tgisinternal
       AND n.nspname = 'public'
       AND t.tgname = ANY (v_new_triggers)
     LIMIT 1;
    IF FOUND THEN
        RAISE EXCEPTION 'Pre-migration check failed: trigger % already exists on relation %.',
            v_conflict.tgname, v_conflict.rel_fullname;
    END IF;

    -- 0.10 Confirm none of the Phase 6 functions or indexes already exist in public schema
    FOREACH v_name IN ARRAY v_new_funcs LOOP
        IF EXISTS (
            SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
             WHERE n.nspname = 'public' AND p.proname = v_name
        ) THEN
            RAISE EXCEPTION 'Pre-migration check failed: function public.% already exists.', v_name;
        END IF;
    END LOOP;

    SELECT c.relname AS idx_name
      INTO v_conflict
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public'
       AND c.relkind IN ('i', 'I')
       AND c.relname = ANY (v_new_indexes)
     LIMIT 1;
    IF FOUND THEN
        RAISE EXCEPTION 'Pre-migration check failed: index public.% already exists.', v_conflict.idx_name;
    END IF;
END $$;


-- ==============================================================================
-- 1. INVOICES TABLE (`public.invoices`)
-- ==============================================================================
CREATE TABLE public.invoices (
    id                        UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number            VARCHAR(40)    NOT NULL UNIQUE,
    patient_id                UUID           NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
    appointment_id            UUID           REFERENCES public.appointments(id) ON DELETE RESTRICT,
    doctor_id                 UUID           REFERENCES public.doctors(id) ON DELETE SET NULL,
    invoice_date              TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    due_date                  TIMESTAMPTZ,
    consultation_charges      NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    laboratory_charges        NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    other_charges             NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    other_charges_description TEXT,
    tax_amount                NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    total_amount              NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    amount_paid               NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    outstanding_balance       NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    payment_status            VARCHAR(30)    NOT NULL DEFAULT 'UNPAID',
    notes                     TEXT,
    cancelled_at              TIMESTAMPTZ,
    cancel_reason             TEXT,
    voided_at                 TIMESTAMPTZ,
    void_reason               TEXT,
    archived_at               TIMESTAMPTZ,
    retention_until           DATE           NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '7 years')::DATE,
    created_by_user_id        UUID           REFERENCES public.profiles(id) ON DELETE SET NULL,
    updated_by_user_id        UUID           REFERENCES public.profiles(id) ON DELETE SET NULL,
    last_adjusted_at          TIMESTAMPTZ,
    adjustment_reason         TEXT,
    created_at                TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at                TIMESTAMPTZ    NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_invoices_id_patient UNIQUE (id, patient_id),

    CONSTRAINT chk_invoices_non_negative_amounts CHECK (
        consultation_charges >= 0.00
        AND laboratory_charges >= 0.00
        AND other_charges >= 0.00
        AND tax_amount >= 0.00
        AND total_amount >= 0.00
        AND amount_paid >= 0.00
        AND outstanding_balance >= 0.00
    ),

    CONSTRAINT chk_invoices_total_consistency CHECK (
        total_amount = consultation_charges + laboratory_charges + other_charges + tax_amount
    ),

    CONSTRAINT chk_invoices_balance_consistency CHECK (
        amount_paid <= total_amount
        AND outstanding_balance = total_amount - amount_paid
    ),

    -- Agreed financial lifecycle & zero-value policy:
    --   * Zero-value invoices (total_amount = 0.00) MUST have status 'PAID'.
    --   * CANCELLED and VOID strictly require total_amount > 0.00 AND amount_paid = 0.00.
    CONSTRAINT chk_invoices_status_consistency CHECK (
        payment_status IN ('UNPAID', 'PARTIALLY_PAID', 'PAID', 'CANCELLED', 'VOID')
        AND (
            (payment_status = 'UNPAID'
                AND total_amount > 0.00
                AND amount_paid = 0.00
                AND cancelled_at IS NULL
                AND voided_at IS NULL)
            OR (payment_status = 'PARTIALLY_PAID'
                AND total_amount > 0.00
                AND amount_paid > 0.00
                AND amount_paid < total_amount
                AND cancelled_at IS NULL
                AND voided_at IS NULL)
            OR (payment_status = 'PAID'
                AND amount_paid = total_amount
                AND cancelled_at IS NULL
                AND voided_at IS NULL)
            OR (payment_status = 'CANCELLED'
                AND total_amount > 0.00
                AND amount_paid = 0.00
                AND cancelled_at IS NOT NULL
                AND voided_at IS NULL)
            OR (payment_status = 'VOID'
                AND total_amount > 0.00
                AND amount_paid = 0.00
                AND voided_at IS NOT NULL
                AND COALESCE(LENGTH(TRIM(void_reason)), 0) > 0
                AND cancelled_at IS NULL)
        )
    )
);

CREATE INDEX idx_invoices_patient_date
    ON public.invoices (patient_id, invoice_date DESC);

CREATE INDEX idx_invoices_patient_status
    ON public.invoices (patient_id, payment_status);

CREATE INDEX idx_invoices_retention_until
    ON public.invoices (retention_until);

CREATE UNIQUE INDEX uq_invoices_active_appointment
    ON public.invoices (appointment_id)
    WHERE appointment_id IS NOT NULL AND payment_status NOT IN ('CANCELLED', 'VOID');


-- ==============================================================================
-- 2. PAYMENTS TABLE (`public.payments` — Append-Only Financial Audit Ledger)
-- ==============================================================================
CREATE TABLE public.payments (
    id                  UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_number      VARCHAR(40)    NOT NULL UNIQUE,
    invoice_id          UUID           NOT NULL,
    patient_id          UUID           NOT NULL,
    payment_method      VARCHAR(30)    NOT NULL,
    payment_reference   VARCHAR(100),
    amount              NUMERIC(12, 2) NOT NULL,
    paid_at             TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    recorded_by_user_id UUID           REFERENCES public.profiles(id) ON DELETE SET NULL,
    notes               TEXT,
    created_at          TIMESTAMPTZ    NOT NULL DEFAULT NOW(),

    -- Single non-redundant composite FK enforcing invoice existence,
    -- exact patient match, and RESTRICT on invoice (and transitively patient) delete.
    CONSTRAINT fk_payments_invoice_patient
        FOREIGN KEY (invoice_id, patient_id)
        REFERENCES public.invoices(id, patient_id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_payments_positive_amount CHECK (amount > 0.00),

    CONSTRAINT chk_payments_valid_method CHECK (
        payment_method IN ('CASH', 'CARD', 'UPI', 'INSURANCE', 'BANK_TRANSFER')
    )
);

CREATE INDEX idx_payments_invoice_paid_at
    ON public.payments (invoice_id, paid_at DESC);

CREATE INDEX idx_payments_patient_paid_at
    ON public.payments (patient_id, paid_at DESC);


-- ==============================================================================
-- 3. NOTIFICATIONS TABLE (`public.notifications`)
-- ==============================================================================
CREATE TABLE public.notifications (
    id                UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id        UUID         REFERENCES public.patients(id) ON DELETE CASCADE,
    staff_user_id     UUID         REFERENCES public.profiles(id) ON DELETE CASCADE,
    recipient_role    VARCHAR(30)  NOT NULL DEFAULT 'PATIENT',
    category          VARCHAR(40)  NOT NULL,
    event_type        VARCHAR(60)  NOT NULL,
    deduplication_key VARCHAR(150),
    severity          VARCHAR(20)  NOT NULL DEFAULT 'INFO',
    title             VARCHAR(200) NOT NULL,
    message           TEXT         NOT NULL,
    reference_id      UUID,
    reference_type    VARCHAR(40),
    is_read           BOOLEAN      NOT NULL DEFAULT FALSE,
    read_at           TIMESTAMPTZ,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_notifications_owner_scope CHECK (
        (recipient_role = 'PATIENT' AND patient_id IS NOT NULL AND staff_user_id IS NULL)
        OR
        (recipient_role IN ('DOCTOR', 'RECEPTIONIST', 'LAB_STAFF', 'LABORATORY_STAFF', 'ADMIN')
         AND patient_id IS NULL AND staff_user_id IS NOT NULL)
    ),

    CONSTRAINT chk_notifications_category CHECK (
        category IN ('APPOINTMENT', 'LAB_REPORT', 'BILLING', 'PRESCRIPTION', 'ANNOUNCEMENT')
    ),

    CONSTRAINT chk_notifications_severity CHECK (
        severity IN ('INFO', 'SUCCESS', 'WARNING', 'DANGER')
    ),

    CONSTRAINT chk_notifications_read_state CHECK (
        (is_read = FALSE AND read_at IS NULL)
        OR (is_read = TRUE AND read_at IS NOT NULL)
    )
);

CREATE INDEX idx_notifications_patient_created
    ON public.notifications (patient_id, created_at DESC)
    WHERE recipient_role = 'PATIENT';

CREATE INDEX idx_notifications_patient_unread
    ON public.notifications (patient_id, created_at DESC)
    WHERE recipient_role = 'PATIENT' AND is_read = FALSE;

CREATE INDEX idx_notifications_staff_created
    ON public.notifications (staff_user_id, created_at DESC)
    WHERE staff_user_id IS NOT NULL;

CREATE UNIQUE INDEX uq_notifications_patient_dedup
    ON public.notifications (patient_id, deduplication_key)
    WHERE patient_id IS NOT NULL AND deduplication_key IS NOT NULL;

CREATE UNIQUE INDEX uq_notifications_staff_dedup
    ON public.notifications (staff_user_id, deduplication_key)
    WHERE staff_user_id IS NOT NULL AND deduplication_key IS NOT NULL;


-- ==============================================================================
-- 4. FINANCIAL IMMUTABILITY, VALIDATION & DEFERRED CONSISTENCY TRIGGERS
-- ==============================================================================
-- Explicit SQLSTATEs emitted by Phase 6 triggers:
--   P0101 = Overpayment or already settled invoice payment rejection
--   P0102 = Payment rejected on CANCELLED / VOID invoice
--   P0103 = Payment rejected on zero-value invoice
--   P0104 = Cross-patient payment mismatch
--   P0105 = Append-only / hard-delete violation on invoices or payments
--   P0106 = Post-issuance invoice immutability / partial-paid void/cancel violation
--   P0107 = Deferred commit-time ledger balance mismatch

CREATE FUNCTION public.fn_invoices_prevent_delete()
RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'Hard deletion of invoice % is prohibited; use CANCELLED/VOID (when unpaid) or archived_at retention.',
        OLD.invoice_number USING ERRCODE = 'P0105';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_invoices_prevent_delete
    BEFORE DELETE ON public.invoices
    FOR EACH ROW EXECUTE FUNCTION public.fn_invoices_prevent_delete();

CREATE FUNCTION public.fn_invoices_enforce_immutability()
RETURNS trigger AS $$
DECLARE
    v_charges_changed BOOLEAN;
BEGIN
    IF OLD.id IS DISTINCT FROM NEW.id THEN
        RAISE EXCEPTION 'Cannot modify immutable invoice primary key on %.',
            OLD.invoice_number USING ERRCODE = 'P0106';
    END IF;

    IF OLD.patient_id IS DISTINCT FROM NEW.patient_id THEN
        RAISE EXCEPTION 'Cannot reassign patient_id on existing invoice %.',
            OLD.invoice_number USING ERRCODE = 'P0106';
    END IF;

    IF OLD.payment_status IN ('VOID', 'CANCELLED')
       AND NEW.payment_status IS DISTINCT FROM OLD.payment_status THEN
        RAISE EXCEPTION 'Closed invoice % (%) cannot transition to %.',
            OLD.invoice_number, OLD.payment_status, NEW.payment_status USING ERRCODE = 'P0106';
    END IF;

    v_charges_changed :=
        (OLD.consultation_charges IS DISTINCT FROM NEW.consultation_charges)
        OR (OLD.laboratory_charges IS DISTINCT FROM NEW.laboratory_charges)
        OR (OLD.other_charges IS DISTINCT FROM NEW.other_charges)
        OR (OLD.tax_amount IS DISTINCT FROM NEW.tax_amount)
        OR (OLD.total_amount IS DISTINCT FROM NEW.total_amount);

    IF OLD.payment_status IN ('PAID', 'CANCELLED', 'VOID') AND v_charges_changed THEN
        RAISE EXCEPTION 'Charges on % invoice % are locked; issue a supplemental invoice for new charges.',
            OLD.payment_status, OLD.invoice_number USING ERRCODE = 'P0106';
    END IF;

    IF OLD.amount_paid > 0.00 THEN
        IF NEW.payment_status IN ('CANCELLED', 'VOID') THEN
            RAISE EXCEPTION 'Cannot cancel or void invoice % while payments (amount_paid = %) exist.',
                OLD.invoice_number, OLD.amount_paid USING ERRCODE = 'P0106';
        END IF;

        IF NEW.total_amount < OLD.amount_paid THEN
            RAISE EXCEPTION 'Cannot reduce total_amount (%) of invoice % below already-paid amount (%).',
                NEW.total_amount, OLD.invoice_number, OLD.amount_paid USING ERRCODE = 'P0106';
        END IF;

        IF v_charges_changed THEN
            IF COALESCE(LENGTH(TRIM(NEW.adjustment_reason)), 0) = 0 THEN
                RAISE EXCEPTION 'Modifying charges on partially paid invoice % requires a non-empty adjustment_reason.',
                    OLD.invoice_number USING ERRCODE = 'P0106';
            END IF;
            NEW.last_adjusted_at := NOW();
        END IF;
    ELSIF v_charges_changed THEN
        NEW.last_adjusted_at := NOW();
    END IF;

    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_invoices_enforce_immutability
    BEFORE UPDATE ON public.invoices
    FOR EACH ROW EXECUTE FUNCTION public.fn_invoices_enforce_immutability();

CREATE FUNCTION public.fn_payments_immutable_audit()
RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'Payments ledger row % is append-only and cannot be modified or deleted.',
        OLD.id USING ERRCODE = 'P0105';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_payments_immutable_audit
    BEFORE UPDATE OR DELETE ON public.payments
    FOR EACH ROW EXECUTE FUNCTION public.fn_payments_immutable_audit();

-- Supports BOTH payment-first and invoice-update-first statement orders within one tx.
CREATE FUNCTION public.fn_payments_validate_before_insert()
RETURNS trigger AS $$
DECLARE
    v_patient_id    UUID;
    v_status        VARCHAR(30);
    v_total         NUMERIC(12, 2);
    v_existing_paid NUMERIC(12, 2);
BEGIN
    SELECT patient_id, payment_status, total_amount
      INTO v_patient_id, v_status, v_total
      FROM public.invoices
     WHERE id = NEW.invoice_id
       FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Target invoice % does not exist.', NEW.invoice_id USING ERRCODE = 'P0104';
    END IF;

    IF v_patient_id IS DISTINCT FROM NEW.patient_id THEN
        RAISE EXCEPTION 'Cross-patient payment rejected: payment patient % does not match invoice patient %.',
            NEW.patient_id, v_patient_id USING ERRCODE = 'P0104';
    END IF;

    IF v_status IN ('CANCELLED', 'VOID') THEN
        RAISE EXCEPTION 'Cannot record payment against invoice % with status %.',
            NEW.invoice_id, v_status USING ERRCODE = 'P0102';
    END IF;

    IF v_total <= 0.00 THEN
        RAISE EXCEPTION 'Zero-value invoice % (total_amount = %) cannot receive payments.',
            NEW.invoice_id, v_total USING ERRCODE = 'P0103';
    END IF;

    SELECT COALESCE(SUM(amount), 0.00)
      INTO v_existing_paid
      FROM public.payments
     WHERE invoice_id = NEW.invoice_id;

    IF v_existing_paid >= v_total THEN
        RAISE EXCEPTION 'Invoice % is already fully settled by recorded payments (% of %).',
            NEW.invoice_id, v_existing_paid, v_total USING ERRCODE = 'P0101';
    END IF;

    IF (v_existing_paid + NEW.amount) > v_total THEN
        RAISE EXCEPTION 'Overpayment rejected on invoice %: existing payments (%) + new payment (%) exceeds total (%).',
            NEW.invoice_id, v_existing_paid, NEW.amount, v_total USING ERRCODE = 'P0101';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_payments_validate_before_insert
    BEFORE INSERT ON public.payments
    FOR EACH ROW EXECUTE FUNCTION public.fn_payments_validate_before_insert();

CREATE FUNCTION public.fn_verify_invoice_payment_totals()
RETURNS trigger AS $$
DECLARE
    v_invoice_id UUID;
    v_inv_paid   NUMERIC(12, 2);
    v_inv_total  NUMERIC(12, 2);
    v_inv_bal    NUMERIC(12, 2);
    v_sum_paid   NUMERIC(12, 2);
BEGIN
    IF TG_TABLE_NAME = 'payments' THEN
        v_invoice_id := NEW.invoice_id;
    ELSE
        v_invoice_id := NEW.id;
    END IF;

    SELECT amount_paid, total_amount, outstanding_balance
      INTO v_inv_paid, v_inv_total, v_inv_bal
      FROM public.invoices
     WHERE id = v_invoice_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Ledger verification failed: invoice % not found at commit.',
            v_invoice_id USING ERRCODE = 'P0107';
    END IF;

    SELECT COALESCE(SUM(amount), 0.00)
      INTO v_sum_paid
      FROM public.payments
     WHERE invoice_id = v_invoice_id;

    IF v_inv_paid IS DISTINCT FROM v_sum_paid THEN
        RAISE EXCEPTION 'Ledger mismatch at commit for invoice %: invoice.amount_paid (%) <> SUM(payments.amount) (%).',
            v_invoice_id, v_inv_paid, v_sum_paid USING ERRCODE = 'P0107';
    END IF;

    IF v_inv_bal IS DISTINCT FROM (v_inv_total - v_sum_paid) THEN
        RAISE EXCEPTION 'Balance mismatch at commit for invoice %: outstanding_balance (%) <> (% - %).',
            v_invoice_id, v_inv_bal, v_inv_total, v_sum_paid USING ERRCODE = 'P0107';
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_verify_payment_totals_on_payments
    AFTER INSERT ON public.payments
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION public.fn_verify_invoice_payment_totals();

CREATE CONSTRAINT TRIGGER trg_verify_payment_totals_on_invoices
    AFTER INSERT OR UPDATE ON public.invoices
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION public.fn_verify_invoice_payment_totals();


-- ==============================================================================
-- 5. HARDENED RLS OWNERSHIP HELPERS, GRANTS & LEAST-PRIVILEGE POLICIES
-- ==============================================================================
CREATE FUNCTION public.rls_current_patient_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT p.id
      FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.user_id
     WHERE p.user_id = (SELECT auth.uid())
       AND pr.is_active = TRUE
       AND pr.role = 'PATIENT'
     LIMIT 1;
$$;

CREATE FUNCTION public.rls_has_active_role(p_allowed_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT (SELECT auth.uid()) IS NOT NULL
       AND p_allowed_roles IS NOT NULL
       AND EXISTS (
           SELECT 1
             FROM public.profiles pr
            WHERE pr.id = (SELECT auth.uid())
              AND pr.is_active = TRUE
              AND pr.role = ANY (p_allowed_roles)
       );
$$;

REVOKE ALL ON FUNCTION public.rls_current_patient_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rls_current_patient_id() TO authenticated;

REVOKE ALL ON FUNCTION public.rls_has_active_role(TEXT[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rls_has_active_role(TEXT[]) TO authenticated;

REVOKE ALL ON public.invoices, public.payments, public.notifications FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.invoices, public.payments, public.notifications TO authenticated;

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients can view own invoices"
    ON public.invoices
    FOR SELECT
    TO authenticated
    USING (
        patient_id = (SELECT public.rls_current_patient_id())
    );

CREATE POLICY "Authorized billing staff can view invoices"
    ON public.invoices
    FOR SELECT
    TO authenticated
    USING (
        (SELECT public.rls_has_active_role(ARRAY['RECEPTIONIST', 'ADMIN']))
    );

CREATE POLICY "Patients can view own payments"
    ON public.payments
    FOR SELECT
    TO authenticated
    USING (
        patient_id = (SELECT public.rls_current_patient_id())
    );

CREATE POLICY "Authorized billing staff can view payments"
    ON public.payments
    FOR SELECT
    TO authenticated
    USING (
        (SELECT public.rls_has_active_role(ARRAY['RECEPTIONIST', 'ADMIN']))
    );

CREATE POLICY "Patients can view own patient notifications"
    ON public.notifications
    FOR SELECT
    TO authenticated
    USING (
        recipient_role = 'PATIENT'
        AND staff_user_id IS NULL
        AND patient_id = (SELECT public.rls_current_patient_id())
    );

CREATE POLICY "Staff can view own staff notifications"
    ON public.notifications
    FOR SELECT
    TO authenticated
    USING (
        recipient_role <> 'PATIENT'
        AND patient_id IS NULL
        AND staff_user_id = (SELECT auth.uid())
        AND (SELECT public.rls_has_active_role(ARRAY['DOCTOR', 'RECEPTIONIST', 'LAB_STAFF', 'LABORATORY_STAFF', 'ADMIN']))
    );


-- ==============================================================================
-- 6. POST-CREATION SECURITY DEFINER & OWNERSHIP VERIFICATION
-- ==============================================================================
DO $$
DECLARE
    v_fn           RECORD;
    v_sp_count     INT;
    v_sp_val       TEXT;
    v_has_bypass   BOOLEAN;
    v_can_sel_pat  BOOLEAN;
    v_can_sel_prof BOOLEAN;
BEGIN
    FOR v_fn IN
        SELECT p.oid,
               n.nspname || '.' || p.proname AS fqname,
               p.proowner,
               r.rolname AS owner_name,
               r.rolsuper,
               r.rolbypassrls,
               p.prosecdef,
               p.proconfig
          FROM pg_proc p
          JOIN pg_namespace n ON n.oid = p.pronamespace
          JOIN pg_roles r     ON r.oid = p.proowner
         WHERE n.nspname = 'public'
           AND p.proname IN ('rls_current_patient_id', 'rls_has_active_role')
    LOOP
        IF NOT v_fn.prosecdef THEN
            RAISE EXCEPTION 'Security check failed: % must be SECURITY DEFINER.', v_fn.fqname;
        END IF;

        IF v_fn.proconfig IS NULL THEN
            RAISE EXCEPTION 'Security check failed: % has NULL proconfig (missing pinned search_path).', v_fn.fqname;
        END IF;

        SELECT COUNT(*),
               COALESCE(MIN(pg_catalog.btrim(COALESCE(cfg.option_value, ''), ' "')), '')
          INTO v_sp_count, v_sp_val
          FROM pg_catalog.pg_options_to_table(v_fn.proconfig) cfg
         WHERE cfg.option_name = 'search_path';

        IF v_sp_count <> 1 OR v_sp_val <> '' THEN
            RAISE EXCEPTION 'Security check failed: % must pin exactly one empty search_path (found count=%, val="%").',
                v_fn.fqname, v_sp_count, v_sp_val;
        END IF;

        v_has_bypass   := (v_fn.rolsuper OR v_fn.rolbypassrls);
        v_can_sel_pat  := pg_catalog.has_table_privilege(v_fn.proowner, 'public.patients', 'SELECT');
        v_can_sel_prof := pg_catalog.has_table_privilege(v_fn.proowner, 'public.profiles', 'SELECT');

        IF NOT (
            v_has_bypass
            OR (
                v_can_sel_pat AND v_can_sel_prof
                AND EXISTS (
                    SELECT 1 FROM pg_class pt JOIN pg_namespace pn ON pn.oid = pt.relnamespace
                     WHERE pn.nspname = 'public' AND pt.relname = 'patients'
                       AND pt.relowner = v_fn.proowner AND pt.relforcerowsecurity = FALSE
                )
                AND EXISTS (
                    SELECT 1 FROM pg_class prt JOIN pg_namespace prn ON prn.oid = prt.relnamespace
                     WHERE prn.nspname = 'public' AND prt.relname = 'profiles'
                       AND prt.relowner = v_fn.proowner AND prt.relforcerowsecurity = FALSE
                )
            )
        ) THEN
            RAISE EXCEPTION 'Security check failed: owner % of % lacks BYPASSRLS and does not own non-forced public.patients/public.profiles.',
                v_fn.owner_name, v_fn.fqname;
        END IF;

        IF pg_catalog.has_function_privilege('anon', v_fn.oid, 'EXECUTE') THEN
            RAISE EXCEPTION 'Security check failed: anon must not have EXECUTE on %.', v_fn.fqname;
        END IF;

        IF pg_catalog.pg_has_role('anon', v_fn.proowner, 'MEMBER')
           OR pg_catalog.pg_has_role('authenticated', v_fn.proowner, 'MEMBER') THEN
            RAISE EXCEPTION 'Security check failed: untrusted role is a member of function owner %.', v_fn.owner_name;
        END IF;
    END LOOP;
END $$;

