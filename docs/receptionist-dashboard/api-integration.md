# MediSphere — API Integration & Service Mapping

## 1. Overview

The redesigned Receptionist Dashboard interacts with the Spring Boot backend through the pre-configured Axios client located at `frontend/src/services/api.js`. Every request automatically attaches the active Supabase JWT Bearer token via Axios interceptors.

---

## 2. API Service Interface (`receptionistService.js`)

| Frontend Method | HTTP Request | Backend Controller Method | UI Module Consuming |
|---|---|---|---|
| `getDashboard()` | `GET /api/receptionist/dashboard` | `ReceptionistController.getDashboardOverview()` | `ReceptionistDashboard.jsx` (KPIs, today's visits) |
| `getPatientQueue(filter)` | `GET /api/receptionist/queue?filter={filter}` | `ReceptionistController.getPatientQueue()` | `ReceptionistDashboard.jsx` (Live Queue column), `PatientQueuePage.jsx` |
| `getDoctorAvailability(date, dept)` | `GET /api/receptionist/doctors/availability` | `ReceptionistController.getDoctorAvailability()` | `ReceptionistDashboard.jsx` (Schedule View), `DoctorAvailabilityPage.jsx`, `PatientAllocationPage.jsx` |
| `searchPatients(query)` | `GET /api/receptionist/patients?query={q}` | `ReceptionistController.searchPatients()` | `ReceptionistDashboard.jsx` (Recent Registrations), `PatientManagementPage.jsx`, `PatientAllocationPage.jsx` |
| `checkDuplicates(email, phone)` | `POST /api/receptionist/patients/check-duplicates` | `ReceptionistController.checkDuplicates()` | `PatientRegistrationPage.jsx` (debounced warning) |
| `registerPatient(data)` | `POST /api/receptionist/patients` | `ReceptionistController.registerPatient()` | `PatientRegistrationPage.jsx` |
| `getPatientById(id)` | `GET /api/receptionist/patients/{id}` | `ReceptionistController.getPatientById()` | `PatientManagementPage.jsx` (Details view) |
| `updatePatientDemographics(id, data)` | `PUT /api/receptionist/patients/{id}` | `ReceptionistController.updatePatientDemographics()` | `PatientManagementPage.jsx` (Edit modal) |
| `getAppointments(filters)` | `GET /api/receptionist/appointments` | `ReceptionistController.getAppointments()` | `AppointmentManagementPage.jsx`, `PatientManagementPage.jsx` (History modal) |
| `allocatePatient(data)` | `POST /api/receptionist/appointments/allocate` | `ReceptionistController.allocatePatient()` | `PatientAllocationPage.jsx` |
| `rescheduleAppointment(id, data)` | `PUT /api/receptionist/appointments/{id}/reschedule` | `ReceptionistController.rescheduleAppointment()` | `AppointmentManagementPage.jsx` |
| `updateAppointmentStatus(id, status)` | `PUT /api/receptionist/appointments/{id}/status` | `ReceptionistController.updateAppointmentStatus()` | `ReceptionistDashboard.jsx` (Quick Call In), `PatientQueuePage.jsx`, `AppointmentManagementPage.jsx` |
| `cancelAppointment(id, reason)` | `PUT /api/receptionist/appointments/{id}/cancel` | `ReceptionistController.cancelAppointment()` | `AppointmentManagementPage.jsx` |
| `getBills(filters)` | `GET /api/receptionist/billing` | `ReceptionistController.getBills()` | `BillingCoordinationPage.jsx` |
| `recordPayment(apptId, data)` | `POST /api/receptionist/billing/{apptId}/pay` | `ReceptionistController.recordPayment()` | `BillingCoordinationPage.jsx` |
| `getNotifications()` | `GET /api/receptionist/notifications` | `ReceptionistController.getNotifications()` | `ReceptionistHeader.jsx` (Bell popover), `ReceptionistNotificationsPage.jsx` |

---

## 3. Data Flow & Security Guarantee

```mermaid
sequenceDiagram
    participant UI as Receptionist UI (React)
    participant Auth as Supabase Client
    participant API as Spring Boot Controller
    participant DB as PostgreSQL (Supabase)

    UI->>Auth: Retrieve active session token
    Auth-->>UI: JWT Access Token
    UI->>API: GET /api/receptionist/dashboard (Bearer JWT)
    API->>API: SupabaseJwtAuthenticationConverter (extract sub/claims)
    API->>DB: Query user profile role in public.profiles
    DB-->>API: User profile (role=RECEPTIONIST, isActive=true)
    API->>DB: Execute operational KPI aggregation queries
    DB-->>API: Query results
    API-->>UI: ApiResponseDto(success=true, data=ReceptionistDashboardDto)
    UI-->>UI: Render updated UI state
```

