# MediSphere — Authentication & Security Audit Report

## 1. Authentication Architecture

MediSphere uses a hybrid authentication model:
```
React Frontend ──(Credentials / OAuth)──> Supabase Auth (auth.users)
      │                                             │
      │ (Bearer JWT)                                │ (User UUID & Email)
      ▼                                             ▼
Spring Security Resource Server ────────> public.profiles (PostgreSQL)
  (JwtAuthenticationFilter)                 (Trusted Role Claims)
```

1. **Client Identity**: The frontend authenticates through Supabase Auth (email/password or Google OAuth) and receives a signed JWT access token.
2. **Token Transmission**: Every Axios request includes the bearer token in the `Authorization: Bearer <jwt>` HTTP header.
3. **Token Verification**:
   - `SecurityConfig.java` configures an OAuth2 Resource Server.
   - `SupabaseJwtAuthenticationConverter.java` validates the JWT signature against the Supabase JWKS or secret.
   - Crucially, it queries `userRepository.findById(userId)` in `public.profiles` to extract the **trusted backend role**.
   - Frontend-supplied claims or user-editable metadata are **NEVER trusted**.

---

## 2. Role-Based Access Control (RBAC) Audit

### Role Definitions (`UserRole.java`):
- `ADMIN`: System-level administrator.
- `RECEPTIONIST`: Operational desk specialist.
- `DOCTOR`: Healthcare clinical practitioner.
- `LAB_STAFF` / `LABORATORY_STAFF`: Diagnostic laboratory specialist.
- `PATIENT`: Registered healthcare consumer.

### Method Security Matrix:

| Controller | Class-Level `@PreAuthorize` | Permitted Roles | Notes |
|---|---|---|---|
| `ReceptionistController` | `hasAnyRole('RECEPTIONIST', 'ADMIN')` | `RECEPTIONIST`, `ADMIN` | Operational intake, scheduling, queue, bills, staff. |
| `DoctorController` | `hasAnyRole('DOCTOR', 'ADMIN')` | `DOCTOR`, `ADMIN` | Clinical consultations, prescriptions, lab orders. |
| `LaboratoryController` | `hasAnyRole('LAB_STAFF', 'LABORATORY_STAFF', 'ADMIN')` | `LAB_STAFF`, `LABORATORY_STAFF`, `ADMIN` | Diagnostic orders, specimens, bench assays, reports. |
| `PatientController` | `hasAnyRole('PATIENT', 'ADMIN', 'DOCTOR')` | `PATIENT`, `ADMIN`, `DOCTOR` | **FINDING**: Doctors should not access patient self-service endpoints directly; `@PreAuthorize` should be tuned to `hasAnyRole('PATIENT', 'ADMIN')`. |
| `AdminController` | `hasRole('ADMIN')` | `ADMIN` | Legacy endpoints. |

---

## 3. Data Isolation & Tenant Scoping Audit

### A. Patient Data Isolation
- **Rule**: A patient must only be able to view and manage their own medical history, appointments, prescriptions, and lab reports.
- **Current State**:
  - In `PatientController.java`, the profile endpoint derives the patient identity via:
    ```java
    UUID userId = UserPrincipal.getUserId(authentication);
    PatientResponseDto profile = patientService.getOrProvisionPatient(userId, email, null, null);
    ```
  - **Vulnerability / Gap**: Because appointment booking, prescriptions, and lab report endpoints are currently missing from `PatientController`, they must be implemented with strict identity binding:
    - Never accept `patientId` as a client request parameter.
    - Always resolve `Patient patient = patientService.getPatientByUserId(userId);`.
    - Enforce `appointment.getPatient().getId().equals(patient.getId())` on all mutating operations (reschedule, cancel).

### B. Doctor Data Isolation
- **Rule**: Doctors can only modify appointments, write consultations, and issue prescriptions for patients assigned to their care.
- **Audit Result**: **SECURE**.
  - `DoctorService` queries appointments with `findByDoctorIdAndPatientId...`.
  - Consultations and prescriptions strictly record the authenticated doctor's `doctor.getId()`.

### C. Laboratory Data Isolation
- **Rule**: Laboratory technicians can manage diagnostic test orders and specimens, but must NOT view psychotherapy notes or modify clinical prescriptions.
- **Audit Result**: **SECURE**.
  - `LaboratoryController` endpoints are restricted strictly to diagnostic test orders, specimen barcodes, bench analysis findings, and laboratory report certification.
  - No access is granted to doctor consultation clinical notes or medication therapy records.

### D. Receptionist Operational Scope
- **Rule**: Receptionists manage hospital intake, OPD dispatch, doctor schedules, and billing without administrative overreach.
- **Audit Result**: **SECURE**.
  - Receptionists cannot assign the `ADMIN` role to any user (prohibited in `StaffService.validateAndParseRole()`).
  - Receptionists cannot author clinical consultation notes or diagnostic test results.

---

## 4. Vulnerabilities & Security Recommendations

1. **`PatientController` Role Restriction**:
   - Change class-level `@PreAuthorize("hasAnyRole('PATIENT', 'ADMIN', 'DOCTOR')")` to `@PreAuthorize("hasAnyRole('PATIENT', 'ADMIN')")`. Doctors interact with patients through the Doctor workspace (`/api/doctor`), not through the Patient self-service API.
2. **Strict Identity Derivation for Patient Endpoints**:
   - When implementing the missing patient portal endpoints (booking, cancelling, viewing records), the backend must extract `patient_id` solely from the verified JWT `UserPrincipal`. Any attempt to pass an arbitrary `patientId` in JSON or URL query must be ignored or rejected.
3. **Double-Booking Race Condition Prevention**:
   - Ensure `PatientPortalService.bookAppointment()` is `@Transactional` and checks `findOverlappingAppointments` before committing.
4. **Read-Only Enactment for Clinical Records**:
   - The patient portal must never allow editing of consultation notes or prescription details. All patient medical records endpoints must be strictly read-only (`GET`).

