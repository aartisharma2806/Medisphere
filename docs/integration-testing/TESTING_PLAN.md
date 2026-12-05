# MediSphere — Master Integration & Testing Plan

## 1. Testing Strategy Overview

This Master Testing Plan defines the test execution methodology for MediSphere across all four dashboards, backend REST APIs, authentication security, and end-to-end hospital workflows.

---

## 2. Test Execution Levels

```
Level 1: Build & Compilation Verification (Vite Frontend Build + Maven Backend Compilation)
  │
Level 2: Unit & Security Access Control Tests (Spring Security MockMvc RBAC)
  │
Level 3: Component & Dashboard Navigation Verification (Route protection, Sidebars, Headers)
  │
Level 4: API Endpoint Contract & Data Isolation Tests (REST API Verification)
  │
Level 5: End-to-End Clinical Lifecycle Verification (10-Step Workflow Execution)
```

---

## 3. Test Cases Specification

### Suite 1: Build & Compilation Verification
- **TC-BLD-01**: Execute `npm run build` in `frontend/`. Must compile with 0 syntax or bundling errors.
- **TC-BLD-02**: Execute `.\mvnw.cmd test-compile -DskipTests` in `backend/`. All 91 Java source files must compile with 0 errors.

### Suite 2: Authentication & RBAC Boundary Tests
- **TC-SEC-01**: Anonymous request to protected endpoints (`/api/doctor/*`, `/api/patient/*`, `/api/receptionist/*`, `/api/laboratory/*`) must return `HTTP 401 Unauthorized`.
- **TC-SEC-02**: User with `ROLE_PATIENT` requesting `/api/doctor/*` or `/api/receptionist/*` must return `HTTP 403 Forbidden`.
- **TC-SEC-03**: User with `ROLE_DOCTOR` requesting `/api/laboratory/samples/{id}/collect` must return `HTTP 403 Forbidden`.
- **TC-SEC-04**: Patient identity validation: Authenticated patient A requesting data or rescheduling an appointment belonging to patient B must be denied (`HTTP 403 / 404`).

### Suite 3: Dashboard Layout & Navigation Tests
- **TC-NAV-01**: Receptionist Login (`/receptionist/login`) lands on `/receptionist/dashboard` with `ReceptionistHeader` and 10 Receptionist sidebar items.
- **TC-NAV-02**: Doctor Login (`/doctor/login`) lands on `/doctor/dashboard` with `DoctorHeader` and 9 Doctor sidebar items.
- **TC-NAV-03**: Laboratory Login (`/laboratory/login`) lands on `/laboratory/dashboard` with `LaboratoryHeader` and 10 Laboratory sidebar items.
- **TC-NAV-04**: Patient Login (`/patient/login`) lands on `/patient/dashboard` with `PatientHeader` and 10 Patient sidebar items.
- **TC-NAV-05**: Deprecated Admin route: Accessing `/admin/*` must cleanly redirect to `/receptionist/dashboard`. No admin link or option on `HomePage.jsx`.

### Suite 4: End-to-End Clinical Lifecycle Tests (10 Steps)
- **TC-E2E-01 (Step 1)**: Register new patient via frontend or Supabase Auth. Verify user created in `public.profiles` with `ROLE_PATIENT` and patient created in `public.patients` with unique `PAT-XXXXX`.
- **TC-E2E-02 (Step 2)**: Patient self-books appointment via `/patient/book-appointment`. Verify slot availability validation and double-booking prevention.
- **TC-E2E-03 (Step 3 & 4)**: Receptionist reviews appointment in `/receptionist/appointments`, checks doctor availability in `/receptionist/doctor-availability`, and confirms OPD allocation.
- **TC-E2E-04 (Step 5)**: Assigned doctor views appointment on `/doctor/dashboard` and `/doctor/appointments`.
- **TC-E2E-05 (Step 6)**: Doctor starts consultation, enters clinical SOAP notes (diagnosis, chief complaint, treatment plan), and marks appointment `COMPLETED`.
- **TC-E2E-06 (Step 7)**: Doctor prescribes medication via `/doctor/prescriptions` and orders diagnostic test via `/doctor/lab-reports`.
- **TC-E2E-07 (Step 8)**: Laboratory technician views order on `/laboratory/test-requests`, logs specimen intake with barcode on `/laboratory/sample-collection`, moves to bench on `/laboratory/pending-tests`, and enters results on `/laboratory/in-progress-tests`.
- **TC-E2E-08 (Step 9)**: Pathologist reviews findings and finalizes report on `/laboratory/completed-tests`.
- **TC-E2E-09 (Step 10)**: Patient logs in to `/patient/prescriptions` to view prescribed medication and prints prescription; views finalized lab report on `/patient/lab-reports` and prints report.
- **TC-E2E-10**: Patient views consultation bill on `/patient/billing` and records payment.

---

## 4. Environment & Execution Guidelines

1. **Production Build Requirement**: Prior to merging any phase, execute `npm run build` to verify frontend bundle integrity.
2. **Backend Compilation Requirement**: Run `.\mvnw.cmd test-compile -DskipTests` to confirm zero compilation errors.
3. **Sandbox Offline Safety**: Integration tests must not depend on live un-mocked external network endpoints (e.g. Supabase Admin API or external Resend SMTP) so that tests execute deterministically without timeout.

