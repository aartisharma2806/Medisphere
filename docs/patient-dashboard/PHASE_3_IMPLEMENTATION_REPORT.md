# MediSphere — Phase 3: Patient Overview & Appointment Booking Implementation Report

## 1. Executive Summary

**Phase 3** of the MediSphere Patient Health Portal transitions the Patient Overview, Appointment Booking, and My Appointments modules from Phase 2 layout scaffolding to real PostgreSQL-backed REST APIs protected by Supabase JWT verification and strict `ROLE_PATIENT` authorization.

All Phase 3 backend services, frontend portal workflows, security isolations, and unit/integration test fixes have been completed and verified with **45/45 backend tests passing (`BUILD SUCCESS`)** and **0 frontend production build errors**.

---

## 2. Backend Implementation (`Spring Boot 3.3.5` / `Java`)

### 2.1 Strict `ROLE_PATIENT` Security & Patient Isolation
- **`SecurityConfig.java`**: Updated `/api/patient/**` authorization rule to `.requestMatchers("/api/patient/**").hasRole("PATIENT")`, removing prior multi-role fallbacks.
- **`PatientController.java`**: Enforced class-level `@PreAuthorize("hasRole('PATIENT')")`.
- **`PatientPortalService.resolveAuthenticatedPatient(Authentication)`**:
  - Rejects `null` or unauthenticated `Authentication` objects with Spring Security `AccessDeniedException("Authentication required to access Patient Health Portal.")`.
  - Extracts trusted Supabase User UUID exclusively via `UserPrincipal.getUserId(authentication)` from the validated JWT subject (`sub` claim).
  - Resolves (or idempotently auto-provisions) the backend `Patient` record bound to that user ID; never accepts a client-supplied `patientId`.

### 2.2 New REST Endpoints (`/api/patient/**`)

| Endpoint | Method | Role | Description |
| :--- | :---: | :---: | :--- |
| `/api/patient/dashboard` | `GET` | `PATIENT` | Aggregates real DB KPIs (`upcomingAppointmentsCount`, `completedAppointmentsCount`, `activePrescriptionsCount`, `availableLabReportsCount`), `nextUpcomingAppointment`, profile completion flag, and newest-first `recentActivities` feed. |
| `/api/patient/doctors` | `GET` | `PATIENT` | Returns public doctor directory (`PatientDoctorDto`), optional `specialization` filter, stripping private staff PII (salary, home address, personal email/phone). |
| `/api/patient/doctors/{doctorId}/slots` | `GET` | `PATIENT` | Computes open 30-minute consultation slots for the requested `date` (default UTC today), excluding unavailable/off-duty doctors, past slots for today, and slots overlapping any non-`CANCELLED` appointment. |
| `/api/patient/appointments/book` | `POST` | `PATIENT` | Creates a `SCHEDULED` appointment with synchronized concurrency guard, past-date/time rejection, doctor double-booking prevention, and patient overlapping-appointment conflict prevention. |
| `/api/patient/appointments` | `GET` | `PATIENT` | Retrieves appointment history scoped strictly to the authenticated patient (`findByPatientIdOrderByScheduledStartTimeDesc`). |

### 2.3 Slot Calculation & Concurrency Rules
- **Working Hours**: Consistent across `PatientPortalService.STANDARD_SLOTS`, `DoctorService.calculateDailySchedule`, `ReceptionistService.calculateAvailableSlots`, and `DoctorAvailabilityPage.jsx`:
  - Morning session: `09:00 AM` – `01:00 PM` (8 slots: `09:00`, `09:30`, `10:00`, `10:30`, `11:00`, `11:30`, `12:00`, `12:30`)
  - Lunch break: `01:00 PM` – `02:00 PM` (excluded)
  - Afternoon session: `02:00 PM` – `05:00 PM` (6 slots: `14:00`, `14:30`, `15:00`, `15:30`, `16:00`, `16:30`)
  - **Total daily standard capacity**: **14** 30-minute consultation windows.
- **Overlap & Status Handling**: Any appointment with `status <> 'CANCELLED'` and half-open interval intersection (`scheduledStartTime < slotEnd && scheduledEndTime > slotStart`) marks the slot unavailable, while back-to-back boundary slots (`09:30–10:00` and `10:30–11:00` around a `10:00–10:30` booking) remain bookable.
- **Double-Booking & Conflict Protection**:
  - `bookAppointment(...)` is `synchronized` at the service boundary and validates both `appointmentRepository.findOverlappingAppointments(doctorId, startTime, endTime)` and `appointmentRepository.findOverlappingPatientAppointments(patientId, startTime, endTime)`.
  - Unique appointment numbers (`APT-XXXXX`) are generated with collision checking (`existsByAppointmentNumber`).

### 2.4 Repositories & DTOs Updated/Created
- **Repositories Updated**:
  - `backend/src/main/java/com/medisphere/repository/AppointmentRepository.java` (added patient-scoped queries and `findOverlappingPatientAppointments`)
  - `backend/src/main/java/com/medisphere/repository/PrescriptionRepository.java` (added `countByPatientIdAndStatus`)
  - `backend/src/main/java/com/medisphere/repository/LabReportRepository.java` (added `countByPatientIdAndStatus`, `countByPatientIdAndStatusIn`)
- **DTOs Created**:
  - `backend/src/main/java/com/medisphere/dto/PatientDashboardDto.java`
  - `backend/src/main/java/com/medisphere/dto/PatientDoctorDto.java`
  - `backend/src/main/java/com/medisphere/dto/DoctorSlotsResponseDto.java`
  - `backend/src/main/java/com/medisphere/dto/PatientBookAppointmentRequestDto.java`
- **Database Schema**: Zero database schema changes (`schema-*.sql` files untouched; uses existing `users`, `patients`, `doctors`, `appointments`, `prescriptions`, `lab_reports` tables).

---

## 3. Frontend Implementation (`React 18` + `Vite 6`)

- **`frontend/src/config/apiConfig.js` & `frontend/src/services/patientService.js`**: Added `getDoctors(specialization)`, `getDoctorSlots(doctorId, date)`, `bookAppointment(bookingData)`, and `getAppointments()` calling `/api/patient/**` via Axios with Supabase JWT Bearer injection.
- **`frontend/src/routes/AppRoutes.jsx`**: Restricted all patient portal routes (`/patient/dashboard`, `/patient/book-appointment`, `/patient/appointments`, `/patient/doctors`, `/patient/medical-records`, `/patient/prescriptions`, `/patient/lab-reports`, `/patient/billing`, `/patient/notifications`, `/patient/profile`, `/patient/complete-profile`) strictly to `[USER_ROLES.PATIENT]`.
- **`frontend/src/components/layout/DashboardLayout.jsx` & `frontend/src/components/common/Sidebar.jsx`**: Removed admin role fallback from `isPatient` (`const isPatient = role === USER_ROLES.PATIENT`).
- **`frontend/src/pages/patient/PatientDashboard.jsx`**: Connected to `GET /api/patient/dashboard` displaying real KPI counts, profile completion alert banner, Next Upcoming Consultation card, quick health services links, Recent Health Activity Timeline, and loading/error/retry states (zero fake data).
- **`frontend/src/pages/patient/BookAppointmentPage.jsx`**: Implemented interactive 4-step booking wizard (1. Filter by specialization & select available doctor → 2. Pick date & discover real-time 30-min slots → 3. Enter optional reason & review summary with conflict error handling and slot auto-refresh → 4. Confirmed reservation view with `APT-XXXXX` reference).
- **`frontend/src/pages/patient/PatientAppointmentsPage.jsx`**: Connected to `GET /api/patient/appointments` with `ALL`, `UPCOMING`, `COMPLETED`, and `CANCELLED` tabs and status badges.

---

## 4. Test Failures Root-Cause Analysis & Corrections

### 4.1 Mockito Initialization on Windows (`JDK 25.0.1` / `Mockito 5.11.0`)
- **Finding**: Running Maven tests triggered `ByteBuddyAgent.installExternal` via Windows named pipe (`\\.\pipe\javatool...`), causing test hangs in restricted environments.
- **Fix (test-scoped only)**: Created `backend/src/test/resources/mockito-extensions/org.mockito.plugins.MockMaker` containing `mock-maker-subclass`. All mocked dependencies in unit tests are JPA repository interfaces or non-final service classes, making subclass mock generation 100% compatible without modifying production source code.

### 4.2 Issue 1 — Authentication Context Missing in `PatientPortalServiceTest`
- **Root Cause**: `PatientPortalServiceTest.setUp()` instantiated `new JwtAuthenticationToken(jwt)` (Spring Security's 1-argument constructor), which initializes `authenticated = false` with zero granted authorities (`AuthorityUtils.NO_AUTHORITIES`) and left `SecurityContextHolder` empty. Meanwhile, production authentication via `SupabaseJwtAuthenticationConverter.convert(Jwt)` constructs `new JwtAuthenticationToken(jwt, authorities, jwt.getSubject())` with `ROLE_PATIENT` (setting `authenticated = true`). Consequently, `PatientPortalService.resolveAuthenticatedPatient(...)` rightly rejected calls with `AccessDeniedException("Authentication required to access Patient Health Portal.")`.
- **Correction (`backend/src/test/java/com/medisphere/PatientPortalServiceTest.java`)**:
  - Updated test setup helper `createAuthenticatedPatientToken(...)` to build `JwtAuthenticationToken(jwt, Collections.singletonList(new SimpleGrantedAuthority("ROLE_PATIENT")), userId.toString())` with `aud=authenticated` and `app_metadata={role: "PATIENT"}`, matching production converter behavior.
  - Configured `SecurityContextHolder` (`setSecurityContext` in `@BeforeEach`, `SecurityContextHolder.clearContext()` in `@AfterEach`).
  - Verified principal resolution maps `authPatientA` → `patientA` (`PAT-00001`) and captures `patientA.getId()` on booked appointments (`ArgumentCaptor`).
  - Added dedicated `testUnauthenticatedAccessRejected` verifying `AccessDeniedException` is thrown for both `null` authentication and an unauthenticated 1-arg `JwtAuthenticationToken` across `getDashboard`, `bookAppointment`, and `getMyAppointments`, with `verifyNoInteractions(patientRepository, appointmentRepository)`.
  - Updated `testPatientIsolationOnAppointments` to switch between two distinct authenticated `SecurityContext` principals (`authPatientA` and `authPatientB`) and assert strict data isolation between Patient A (`APT-00088`) and Patient B (`APT-00099`).
- **Additional Integration Coverage (`backend/src/test/java/com/medisphere/SecurityIntegrationTests.java`)**:
  - Added `patientEndpointRejectsUnauthenticated` verifying unauthenticated `GET /api/patient/dashboard` returns `401 Unauthorized`.
  - Added `@MockBean private DoctorService doctorService` (consistent with mocked `StaffService`, `ReceptionistService`, `PatientService`, and `PatientPortalService`) so `doctorEndpointPermitsDoctorRole` exercises controller/security RBAC without attempting a live localhost PostgreSQL connection.

### 4.3 Issue 2 — Doctor Slot Availability Count Mismatch (`testGetDoctorSlotsExcludesBooked`)
- **Root Cause**: The previous test comment assumed 13 total daily slots (`// Standard slots = 13. With 1 booked, available should be 12`). In reality, hospital working hours (`09:00 AM`–`05:00 PM` with `01:00 PM`–`02:00 PM` lunch break) yield **14** standard 30-minute consultation windows (`09:00–12:30` = 8 slots; `14:00–16:30` = 6 slots), identically across `PatientPortalService.STANDARD_SLOTS`, `DoctorService.calculateDailySchedule`, `ReceptionistService.calculateAvailableSlots`, and `DoctorAvailabilityPage.jsx`. With 1 active `"SCHEDULED"` appointment at `10:00 AM`, `14 - 1 = 13` available slots are legitimately returned.
- **Correction**:
  - Updated assertion in `testGetDoctorSlotsExcludesBooked` to expect `13` available slots (`14 - 1`).
  - Added a `"CANCELLED"` appointment fixture at `11:00 AM` to verify cancelled bookings do **not** block slot availability.
  - Explicitly asserted adjacent boundary slots (`"09:30 AM"`, `"10:30 AM"`) and end-of-day slot (`"04:30 PM"`) remain available.

---

## 5. Verification Results

All checks were executed **after** the final edits, with **no production application source code modified** during test fixes.

### 5.1 Targeted Suite: `.\mvnw.cmd -Dtest=PatientPortalServiceTest test`
```text
[INFO] Running com.medisphere.PatientPortalServiceTest
[INFO] Tests run: 10, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 1.350 s -- in com.medisphere.PatientPortalServiceTest
[INFO] BUILD SUCCESS
[INFO] Total time:  4.170 s
```
Verified cases covered:
1. Authenticated patient retrieves real DB-derived dashboard metrics (`testGetDashboardWithRealData`)
2. Unauthenticated (`null` / unauthenticated token) requests are rejected with `AccessDeniedException` (`testUnauthenticatedAccessRejected`)
3. Patient A cannot access Patient B's appointments (`testPatientIsolationOnAppointments`)
4. Successful self-service appointment booking (`testBookAppointmentSuccess`)
5. Past appointment dates are rejected (`testBookAppointmentRejectsPastDate`)
6. Overlapping patient appointments are rejected (`testBookAppointmentRejectsPatientConflict`)
7. Overlapping doctor appointments / double-booking are rejected (`testBookAppointmentRejectsDoctorDoubleBooking`)
8. Active booked slots are excluded while cancelled and adjacent slots remain available (`testGetDoctorSlotsExcludesBooked`)
9. Unavailable/off-duty doctor returns empty slots (`testGetDoctorSlotsWhenDoctorUnavailable`)
10. Doctor directory excludes sensitive staff fields (`testGetDoctorDirectory`)

### 5.2 Full Backend Suite: `.\mvnw.cmd test`

| Test Suite | Run | Failures | Errors | Skipped | Time Elapsed | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `com.medisphere.AdminStaffIntegrationTests` | 8 | 0 | 0 | 0 | 7.348 s | PASSED |
| `com.medisphere.MediSphereApplicationTests` | 1 | 0 | 0 | 0 | 5.939 s | PASSED |
| `com.medisphere.PatientPortalServiceTest` | 10 | 0 | 0 | 0 | 0.279 s | PASSED |
| `com.medisphere.SecurityIntegrationTests` | 17 | 0 | 0 | 0 | 6.306 s | PASSED |
| `com.medisphere.StaffServiceTest` | 9 | 0 | 0 | 0 | 0.079 s | PASSED |
| **Total** | **45** | **0** | **0** | **0** | **32.526 s** | **BUILD SUCCESS** |

### 5.3 Frontend Production Build: `npm run build`
```text
vite v6.4.4 building for production...
✓ 214 modules transformed.
dist/index.html                     0.93 kB │ gzip:   0.51 kB
dist/assets/index-CL78mzRG.css      9.73 kB │ gzip:   2.75 kB
dist/assets/index--ftKdSn7.js   1,179.16 kB │ gzip: 245.63 kB
✓ built in 3.29s
```
**Result**: 0 Errors.

---

## 6. Phase Boundary Notice
Phase 3 scope (Patient Overview KPIs, Doctor Directory, Real-Time Slot Discovery, and Self-Service Appointment Booking) is complete and verified. Phase 4 features (prescriptions view, lab reports view, billing, medical records) remain untouched pending next-phase approval.

