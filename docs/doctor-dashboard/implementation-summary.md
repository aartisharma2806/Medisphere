# MediSphere — Doctor Dashboard Implementation (Version 1)

## 1. Architectural Overview & Technology Stack

The Doctor Dashboard for MediSphere Hospital Management System has been implemented as a modern clinical workspace, adhering to the enterprise design system established in Receptionist Dashboard V2 while providing a physician-tailored workflow.

### Preserved Stack:
- **Frontend**: React 18, Vite 6, JavaScript (ES6+), React Router DOM v6, Axios, custom CSS design system with CSS custom properties.
- **Backend**: Java 21, Spring Boot 3.3.5, Spring Data JPA, Spring Security 6 OAuth2 Resource Server.
- **Database & Auth**: Supabase PostgreSQL (`public` schema), Supabase Auth JWT Bearer token validation with Spring Security.

---

## 2. Backend Modules & REST APIs

All endpoints reside under `/api/doctor/**` and enforce `@PreAuthorize("hasAnyRole('DOCTOR', 'ADMIN')")`. All queries are scoped strictly to the authenticated practitioner's record.

### New JPA Entities & Tables:
1. `Consultation.java` (`public.consultations`):
   - Stores appointment link, patient link, doctor link, chief complaint, symptoms, diagnosis, clinical notes, treatment plan, follow-up instructions, consultation date, and status.
2. `Prescription.java` (`public.prescriptions`):
   - Stores consultation link, patient link, doctor link, medication name, dosage, frequency, duration, instructions, and status.
3. `LabReport.java` (`public.lab_reports`):
   - Stores diagnostic test name, category, specimen type, status, result summary, normal reference range, ordered and completed timestamps (read-only for doctors).

### Key Endpoints:
- `GET /api/doctor/dashboard`: Aggregated 4 KPI counts, today's schedule, upcoming queue, recent consultations, prescriptions, lab reports, and slot capacities.
- `GET /api/doctor/appointments`: Search and filter appointments scoped strictly to this doctor.
- `GET /api/doctor/appointments/{id}`: Single appointment with doctor ownership validation.
- `PATCH /api/doctor/appointments/{id}/status`: Updates appointment lifecycle status (`IN_PROGRESS`, `COMPLETED`, `CANCELLED`).
- `GET /api/doctor/patients`: Patient directory of patients treated by or assigned to this doctor.
- `GET /api/doctor/patients/{id}`: Comprehensive clinical history (encounters, consultations, prescriptions, lab results).
- `POST /api/doctor/consultations`: Records or updates clinical notes and updates appointment status.
- `GET /api/doctor/consultations`: Filterable history of past consultations.
- `POST /api/doctor/prescriptions`: Issues a digital prescription.
- `GET /api/doctor/prescriptions`: Filterable prescription history.
- `GET /api/doctor/lab-reports`: Diagnostic lab results (read-only for doctors).
- `GET /api/doctor/schedule`: Practice slots calculation (booked vs available windows).
- `GET /api/doctor/notifications`: Actionable clinical notifications.
- `GET /api/doctor/profile` & `PUT /api/doctor/profile`: Practitioner profile, license, fees, availability, biography.

---

## 3. Frontend Implementation

### Layout & Navigation:
- `Sidebar.jsx`: Scoped for `USER_ROLES.DOCTOR` with 10 navigation items:
  1. Overview (`/doctor/dashboard`)
  2. My Appointments (`/doctor/appointments`)
  3. My Patients (`/doctor/patients`)
  4. Consultations (`/doctor/consultations`)
  5. Prescriptions (`/doctor/prescriptions`)
  6. Lab Reports (`/doctor/lab-reports`)
  7. My Schedule (`/doctor/schedule`)
  8. Notifications (`/doctor/notifications`)
  9. My Profile (`/doctor/profile`)
  10. Logout (bottom action)
- `DoctorHeader.jsx`: Sticky clean header with breadcrumbs, global patient search, notification bell with unread count popover, doctor initials avatar, and profile dropdown.
- `DashboardLayout.jsx`: Switches to full-height Navy Blue Sidebar + DoctorHeader layout for doctor routes.

### Clinical Workspace Pages:
- `DoctorDashboard.jsx`: Personalized greeting (`Good morning/afternoon, Dr. [Name]`), duty status, 4 KPI cards, two-column workspace (`Today's Schedule` with Start Consultation CTA vs `Upcoming Consultations`), recent consultations, lab reports, prescriptions, practice slot summary, and inline consultation/prescription modals.
- `DoctorAppointmentsPage.jsx`: Filterable appointment manager with status updates, cancellation handling, and consultation triggering.
- `DoctorPatientsPage.jsx`: Scoped patient directory with modal displaying full medical history, past diagnoses, and prescriptions.
- `DoctorConsultationsPage.jsx`: Clinical consultation management workspace with diagnosis, symptoms, therapy plans, and follow-ups.
- `DoctorPrescriptionsPage.jsx`: Digital medication authoring and prescription history.
- `DoctorLabReportsPage.jsx`: Read-only diagnostic test orders and results viewer with reference ranges.
- `DoctorSchedulePage.jsx`: Practice schedule navigator with interactive 30-minute slot visualization (09:00 AM - 05:00 PM).
- `DoctorNotificationsPage.jsx`: Operational alert feed.
- `DoctorProfilePage.jsx`: Doctor credentials, license number, consultation fee, biography, and duty availability toggle.
- `doctorService.js`: Pre-configured Axios service with automatic Supabase JWT Bearer token injection.

