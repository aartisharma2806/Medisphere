# MediSphere — Database Design & Entity Architecture

This document outlines the relational database architecture for **MediSphere — Hospital Management System**, hosted on **Supabase PostgreSQL**.

---

## 1. Architectural Concept: Identity vs. Application Data

A critical design principle in MediSphere is the **strict separation between authentication identity and application domain data**:

```
+------------------------------------+          +------------------------------------+
|        Supabase Auth Schema        |          |        Public Schema (Hospital)     |
|             (Managed)              |          |             (Application)          |
+------------------------------------+          +------------------------------------+
|  auth.users                        |          |  public.profiles                   |
|  - id (UUID, Primary Key) <-----------------------+ id (UUID, PK, FK -> auth.users)|
|  - email                           |          |   - role (ADMIN, DOCTOR, etc.)     |
|  - encrypted_password              |          |   - first_name, last_name          |
|  - raw_user_meta_data              |          |   - phone_number                   |
|  - created_at                      |          |   - avatar_url                     |
+------------------------------------+          +-----------------+------------------+
                                                                  |
                                       +--------------------------+--------------------------+
                                       |                                                     |
                                       v                                                     v
                        +------------------------------+                      +------------------------------+
                        |  public.doctors              |                      |  public.patients             |
                        |  - id (UUID, PK)             |                      |  - id (UUID, PK)             |
                        |  - user_id (FK -> profiles)  |                      |  - user_id (FK -> profiles)  |
                        |  - license_number            |                      |  - date_of_birth, blood_group|
                        +------------------------------+                      +------------------------------+
```

1. **`auth.users` (Managed by Supabase Auth):**
   - Stores credential records, password hashes, email confirmation states, and third-party OAuth provider tokens (e.g., Google OAuth).
   - Never modified directly by application code or Spring Boot JPA entities.
2. **`public.profiles` (Hospital Application Layer):**
   - Links 1:1 with `auth.users.id` via a foreign key constraint.
   - Stores user names, contact information, profile avatars, and core application role (`ADMIN`, `DOCTOR`, `PATIENT`, `LAB_STAFF`).
   - Allows Spring Boot and PostgreSQL queries to safely join user information without needing administrative access to the `auth` internal schema.

---

## 2. Planned Core Database Entities

### 2.1 User Profiles & Roles (`public.profiles`)
Represents universal attributes for any person authorized to access MediSphere.
- **`id`** (UUID, Primary Key): Directly maps to `auth.users(id)`.
- **`email`** (VARCHAR(255), Unique, Not Null): Synchronized with authentication email.
- **`role`** (VARCHAR(30), Not Null): Enum value (`ADMIN`, `DOCTOR`, `PATIENT`, `LAB_STAFF`).
- **`first_name`** (VARCHAR(100), Not Null)
- **`last_name`** (VARCHAR(100), Not Null)
- **`phone_number`** (VARCHAR(20))
- **`avatar_url`** (TEXT)
- **`is_active`** (BOOLEAN, Default: `true`)
- **`created_at`** (TIMESTAMPTZ, Default: `NOW()`)
- **`updated_at`** (TIMESTAMPTZ, Default: `NOW()`)

---

### 2.2 Departments (`public.departments`)
Hospital clinical and administrative units (e.g., Cardiology, Neurology, Pediatrics, Pathology, Emergency).
- **`id`** (BIGSERIAL / BIGINT, Primary Key)
- **`name`** (VARCHAR(100), Unique, Not Null): e.g., "Cardiology".
- **`code`** (VARCHAR(20), Unique, Not Null): e.g., "CARD-01".
- **`description`** (TEXT)
- **`head_doctor_id`** (UUID, Nullable, FK -> `doctors(id)`)
- **`contact_extension`** (VARCHAR(10))
- **`created_at`** (TIMESTAMPTZ, Default: `NOW()`)

---

### 2.3 Doctors (`public.doctors`)
Doctor-specific profile and professional credentials.
- **`id`** (UUID, Primary Key, Default: `gen_random_uuid()`)
- **`user_id`** (UUID, Unique, Not Null, FK -> `profiles(id)` ON DELETE CASCADE)
- **`department_id`** (BIGINT, Not Null, FK -> `departments(id)`)
- **`license_number`** (VARCHAR(50), Unique, Not Null): Medical practice license.
- **`specialization`** (VARCHAR(100), Not Null): e.g., "Interventional Cardiologist".
- **`qualification`** (VARCHAR(150), Not Null): e.g., "MBBS, MD (Cardiology)".
- **`consultation_fee`** (DECIMAL(10, 2), Not Null, Default: `0.00`)
- **`biography`** (TEXT)
- **`is_available`** (BOOLEAN, Default: `true`)

---

### 2.4 Patients (`public.patients`)
Hospital patient records containing demographic and medical baseline data.
- **`id`** (UUID, Primary Key, Default: `gen_random_uuid()`)
- **`user_id`** (UUID, Unique, Nullable, FK -> `profiles(id)` ON DELETE SET NULL)
  *(Note: A patient may have an online account or be admitted as an in-person walk-in prior to creating an account).*
- **`patient_code`** (VARCHAR(20), Unique, Not Null): e.g., "PAT-2026-0001".
- **`date_of_birth`** (DATE, Not Null)
- **`gender`** (VARCHAR(20), Not Null): `MALE`, `FEMALE`, `OTHER`.
- **`blood_group`** (VARCHAR(10)): `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`.
- **`address_line`** (TEXT)
- **`emergency_contact_name`** (VARCHAR(100))
- **`emergency_contact_phone`** (VARCHAR(20))
- **`known_allergies`** (TEXT)

---

### 2.5 Appointments (`public.appointments`)
Coordinates consultations between patients and doctors.
- **`id`** (UUID, Primary Key, Default: `gen_random_uuid()`)
- **`appointment_number`** (VARCHAR(30), Unique, Not Null): e.g., "APT-20261018-0012".
- **`patient_id`** (UUID, Not Null, FK -> `patients(id)`)
- **`doctor_id`** (UUID, Not Null, FK -> `doctors(id)`)
- **`department_id`** (BIGINT, Not Null, FK -> `departments(id)`)
- **`scheduled_start_time`** (TIMESTAMPTZ, Not Null)
- **`scheduled_end_time`** (TIMESTAMPTZ, Not Null)
- **`status`** (VARCHAR(30), Not Null): `SCHEDULED`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `NO_SHOW`.
- **`reason_for_visit`** (TEXT)
- **`cancellation_reason`** (TEXT)
- **`created_at`** (TIMESTAMPTZ, Default: `NOW()`)

---

### 2.6 Prescriptions (`public.prescriptions`)
Medical prescriptions generated by attending physicians following a consultation.
- **`id`** (UUID, Primary Key, Default: `gen_random_uuid()`)
- **`prescription_code`** (VARCHAR(30), Unique, Not Null): e.g., "RX-2026-9041".
- **`appointment_id`** (UUID, Unique, Nullable, FK -> `appointments(id)`)
- **`doctor_id`** (UUID, Not Null, FK -> `doctors(id)`)
- **`patient_id`** (UUID, Not Null, FK -> `patients(id)`)
- **`diagnosis`** (TEXT, Not Null)
- **`notes_instructions`** (TEXT)
- **`issued_date`** (TIMESTAMPTZ, Default: `NOW()`)

#### Prescription Items (`public.prescription_items`)
- **`id`** (BIGSERIAL, Primary Key)
- **`prescription_id`** (UUID, Not Null, FK -> `prescriptions(id)` ON DELETE CASCADE)
- **`medicine_name`** (VARCHAR(150), Not Null)
- **`dosage`** (VARCHAR(50), Not Null): e.g., "500 mg"
- **`frequency`** (VARCHAR(50), Not Null): e.g., "Twice daily after meals"
- **`duration`** (VARCHAR(50), Not Null): e.g., "5 days"
- **`special_instructions`** (TEXT)

---

### 2.7 Laboratory Tests Catalog (`public.laboratory_tests`)
Catalog of diagnostic tests offered by hospital laboratories.
- **`id`** (BIGSERIAL, Primary Key)
- **`test_code`** (VARCHAR(30), Unique, Not Null): e.g., "LAB-CBC-001".
- **`name`** (VARCHAR(150), Not Null): e.g., "Complete Blood Count (CBC)".
- **`category`** (VARCHAR(50), Not Null): e.g., "Hematology", "Biochemistry", "Pathology".
- **`description`** (TEXT)
- **`standard_fee`** (DECIMAL(10, 2), Not Null, Default: `0.00`)
- **`reference_range_guidelines`** (TEXT)
- **`is_active`** (BOOLEAN, Default: `true`)

---

### 2.8 Laboratory Test Orders & Results (`public.laboratory_results`)
Orders for laboratory tests and their diagnostic outcomes.
- **`id`** (UUID, Primary Key, Default: `gen_random_uuid()`)
- **`order_number`** (VARCHAR(30), Unique, Not Null): e.g., "LAB-ORD-2026-5501".
- **`patient_id`** (UUID, Not Null, FK -> `patients(id)`)
- **`doctor_id`** (UUID, Nullable, FK -> `doctors(id)`): Ordering physician.
- **`test_id`** (BIGINT, Not Null, FK -> `laboratory_tests(id)`)
- **`technician_id`** (UUID, Nullable, FK -> `profiles(id)`): Lab staff member processing test.
- **`sample_collected_at`** (TIMESTAMPTZ)
- **`status`** (VARCHAR(30), Not Null): `PENDING_SAMPLE`, `PROCESSING`, `COMPLETED`, `CANCELLED`.
- **`result_summary`** (TEXT)
- **`quantitative_value`** (VARCHAR(100)): e.g., "14.2 g/dL".
- **`reference_range`** (VARCHAR(100)): e.g., "13.5 - 17.5 g/dL".
- **`is_abnormal`** (BOOLEAN, Default: `false`)
- **`report_attachment_url`** (TEXT): Link to stored diagnostic PDF report.
- **`completed_at`** (TIMESTAMPTZ)

---

### 2.9 Medical Records (`public.medical_records`)
Unified longitudinal clinical timeline for a patient.
- **`id`** (UUID, Primary Key, Default: `gen_random_uuid()`)
- **`patient_id`** (UUID, Not Null, FK -> `patients(id)`)
- **`doctor_id`** (UUID, Nullable, FK -> `doctors(id)`)
- **`record_type`** (VARCHAR(50), Not Null): `CONSULTATION_NOTE`, `DISCHARGE_SUMMARY`, `SURGERY_NOTE`, `LAB_REPORT`.
- **`title`** (VARCHAR(200), Not Null)
- **`clinical_notes`** (TEXT, Not Null)
- **`attachment_url`** (TEXT)
- **`recorded_at`** (TIMESTAMPTZ, Default: `NOW()`)

---

## 3. Entity Relationship Summary

```
[auth.users] (Supabase Identity)
      | 1:1
      v
[public.profiles] (Role: ADMIN, DOCTOR, PATIENT, LAB_STAFF)
      |
      +---- 1:1 ----> [public.doctors] <----+
      |                      |              | (prescribes)
      |                      | 1:N          |
      |                      v              |
      |             [public.appointments]   |
      |                      ^              |
      |                      | 1:N          |
      +---- 1:1 ----> [public.patients] ----+----> [public.prescriptions]
                             |                           | 1:N
                             |                           v
                             |                  [public.prescription_items]
                             |
                             +---- 1:N ----> [public.laboratory_results]
                             |                      ^
                             |                      | N:1
                             |             [public.laboratory_tests]
                             |
                             +---- 1:N ----> [public.medical_records]
```

---

## 4. Migration & Next Steps Notice
- This design defines the target schema for subsequent phases.
- **No migrations or database tables are executed in Phase 1.**
- In Phase 2 and 3, SQL migration scripts will be staged to create these tables, indexes, and foreign keys systematically.
