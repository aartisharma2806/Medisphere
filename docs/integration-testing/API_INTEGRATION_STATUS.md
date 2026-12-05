# MediSphere — API Integration Status

## 1. Complete REST API Matrix by Dashboard

### A. Receptionist Dashboard APIs (`/api/receptionist`)

| Endpoint | HTTP | Method | Implementation Status | Frontend Integration |
|---|---|---|---|---|
| `/api/receptionist/dashboard` | `GET` | Aggregated operational stats & live queues | **WORKING** | Connected in `receptionistService.getDashboardOverview()` |
| `/api/receptionist/patients` | `GET` | Search patient directory | **WORKING** | Connected in `PatientManagementPage.jsx` |
| `/api/receptionist/patients/check-duplicates` | `POST` | Check duplicate email/phone | **WORKING** | Connected in `PatientRegistrationPage.jsx` |
| `/api/receptionist/patients` | `POST` | Register new walk-in patient | **WORKING** | Connected in `PatientRegistrationPage.jsx` |
| `/api/receptionist/patients/{id}` | `GET` | Get single patient record | **WORKING** | Connected |
| `/api/receptionist/patients/{id}` | `PUT` | Update patient demographic info | **WORKING** | Connected in `PatientManagementPage.jsx` |
| `/api/receptionist/doctors/availability` | `GET` | Doctor availability roster | **WORKING** | Connected in `DoctorAvailabilityPage.jsx` |
| `/api/receptionist/appointments` | `GET` | Filtered appointment calendar | **WORKING** | Connected in `AppointmentManagementPage.jsx` |
| `/api/receptionist/appointments/{id}` | `GET` | Single appointment details | **WORKING** | Connected |
| `/api/receptionist/appointments/{id}/reschedule` | `PUT` | Reschedule appointment | **WORKING** | Connected in `AppointmentManagementPage.jsx` |
| `/api/receptionist/appointments/{id}/status` | `PUT` | Update appointment status | **WORKING** | Connected |
| `/api/receptionist/appointments/{id}/cancel` | `PUT` | Cancel appointment | **WORKING** | Connected in `AppointmentManagementPage.jsx` |
| `/api/receptionist/appointments/allocate` | `POST` | Allocate patient from queue to doctor | **WORKING** | Connected in `PatientAllocationPage.jsx` |
| `/api/receptionist/queue` | `GET` | Live waiting room queue | **WORKING** | Connected in `PatientQueuePage.jsx` |
| `/api/receptionist/billing` | `GET` | Consultation billing records | **WORKING** | Connected in `BillingCoordinationPage.jsx` |
| `/api/receptionist/billing/{appointmentId}/pay` | `POST` | Record payment for bill | **WORKING** | Connected in `BillingCoordinationPage.jsx` |
| `/api/receptionist/notifications` | `GET` | Operational notifications feed | **WORKING** | Connected in `ReceptionistHeader.jsx` |
| `/api/receptionist/staff` | `GET` | List staff directory | **WORKING** | Connected in `StaffDirectoryPage.jsx` |

---

### B. Doctor Dashboard APIs (`/api/doctor`)

| Endpoint | HTTP | Method | Implementation Status | Frontend Integration |
|---|---|---|---|---|
| `/api/doctor/dashboard` | `GET` | Doctor KPI metrics & today's schedule | **WORKING** | Connected in `doctorService.getDashboardOverview()` |
| `/api/doctor/appointments` | `GET` | Doctor's appointment list with filters | **WORKING** | Connected in `DoctorAppointmentsPage.jsx` |
| `/api/doctor/patients` | `GET` | Assigned patients directory | **WORKING** | Connected in `DoctorPatientsPage.jsx` |
| `/api/doctor/patients/{id}` | `GET` | Patient clinical history | **WORKING** | Connected |
| `/api/doctor/consultations` | `GET` | Doctor's past consultations | **WORKING** | Connected in `DoctorConsultationsPage.jsx` |
| `/api/doctor/consultations` | `POST` | Record SOAP consultation notes | **WORKING** | Connected in `DoctorConsultationsPage.jsx` |
| `/api/doctor/prescriptions` | `GET` | Doctor's prescribed medications | **WORKING** | Connected in `DoctorPrescriptionsPage.jsx` |
| `/api/doctor/prescriptions` | `POST` | Prescribe medication | **WORKING** | Connected in `DoctorPrescriptionsPage.jsx` |
| `/api/doctor/lab-reports` | `GET` | Lab tests ordered by doctor | **WORKING** | Connected in `DoctorLabReportsPage.jsx` |
| `/api/doctor/lab-reports` | `POST` | Order diagnostic lab investigation | **WORKING** | Connected in `DoctorLabReportsPage.jsx` |
| `/api/doctor/schedule` | `GET` | Clinical schedule & availability | **WORKING** | Connected in `DoctorSchedulePage.jsx` |
| `/api/doctor/schedule` | `PUT` | Update schedule & availability | **WORKING** | Connected in `DoctorSchedulePage.jsx` |
| `/api/doctor/notifications` | `GET` | Clinical alerts | **WORKING** | Connected in `DoctorHeader.jsx` |
| `/api/doctor/profile` | `GET` | Physician profile | **WORKING** | Connected in `DoctorProfilePage.jsx` |
| `/api/doctor/profile` | `PUT` | Update physician profile | **WORKING** | Connected in `DoctorProfilePage.jsx` |

---

### C. Laboratory Staff Dashboard APIs (`/api/laboratory`)

| Endpoint | HTTP | Method | Implementation Status | Frontend Integration |
|---|---|---|---|---|
| `/api/laboratory/dashboard` | `GET` | Laboratory KPIs, orders today, phlebotomy queue | **WORKING** | Connected in `laboratoryService.getDashboardOverview()` |
| `/api/laboratory/requests` | `GET` | Diagnostic test requests with filters | **WORKING** | Connected in `TestRequestsPage.jsx` |
| `/api/laboratory/requests/{id}` | `GET` | Single test request details | **WORKING** | Connected |
| `/api/laboratory/requests` | `POST` | Create new diagnostic test order | **WORKING** | Connected in `LaboratoryDashboard.jsx` & `TestRequestsPage.jsx` |
| `/api/laboratory/samples/{id}/collect` | `POST` | Log specimen intake & barcode | **WORKING** | Connected in `SampleCollectionPage.jsx` |
| `/api/laboratory/samples/{id}/reject` | `POST` | Log specimen quality rejection | **WORKING** | Connected in `SampleCollectionPage.jsx` |
| `/api/laboratory/tests/{id}/start` | `POST` | Start analyzer bench testing | **WORKING** | Connected in `PendingTestsPage.jsx` |
| `/api/laboratory/tests/{id}/results` | `PATCH` | Record measured findings & abnormal flag | **WORKING** | Connected in `InProgressTestsPage.jsx` |
| `/api/laboratory/reports/{id}/finalize` | `POST` | Finalize & digitally sign lab report | **WORKING** | Connected in `CompletedTestsPage.jsx` |
| `/api/laboratory/reports` | `GET` | Verified diagnostic reports archive | **WORKING** | Connected in `LaboratoryReportsPage.jsx` |
| `/api/laboratory/patients` | `GET` | Patient directory scoped to lab orders | **WORKING** | Connected in `LabPatientRecordsPage.jsx` |
| `/api/laboratory/patients/{patientId}/history` | `GET` | Patient chronological lab history | **WORKING** | Connected in `LabPatientRecordsPage.jsx` |
| `/api/laboratory/notifications` | `GET` | STAT alerts & reminders | **WORKING** | Connected in `LaboratoryHeader.jsx` & `LabNotificationsPage.jsx` |
| `/api/laboratory/profile` | `GET` | Technician profile | **WORKING** | Connected in `LabProfilePage.jsx` |
| `/api/laboratory/profile` | `PUT` | Update technician profile & unit | **WORKING** | Connected in `LabProfilePage.jsx` |

---

### D. Patient Dashboard APIs (`/api/patient`)

| Endpoint | HTTP | Method | Implementation Status | Frontend Integration | Required Action |
|---|---|---|---|---|---|
| `/api/patient/profile` | `GET` | Get verified patient profile | **WORKING** | Connected | None |
| `/api/patient/complete-profile` | `POST` | Complete intake demographics | **WORKING** | Connected in `PatientProfileCompletionPage.jsx` | None |
| `/api/patient/dashboard` | `GET` | Aggregated health portal KPIs | **MOCK / PLACEHOLDER** | Disconnected | **REPLACE with real PatientDashboardDto** |
| `/api/patient/appointments/book` | `POST` | Self-book appointment | **MISSING** | Missing | **IMPLEMENT** |
| `/api/patient/appointments` | `GET` | List patient's appointments | **MISSING** | Missing | **IMPLEMENT** |
| `/api/patient/appointments/{id}/reschedule` | `PUT` | Reschedule patient's appointment | **MISSING** | Missing | **IMPLEMENT** |
| `/api/patient/appointments/{id}/cancel` | `PUT` | Cancel patient's appointment | **MISSING** | Missing | **IMPLEMENT** |
| `/api/patient/doctors` | `GET` | List attending & available doctors | **MISSING** | Missing | **IMPLEMENT** |
| `/api/patient/doctors/{doctorId}/slots` | `GET` | Available slots for a doctor/date | **MISSING** | Missing | **IMPLEMENT** |
| `/api/patient/records` | `GET` | Patient consultation summaries & notes | **MISSING** | Missing | **IMPLEMENT** |
| `/api/patient/prescriptions` | `GET` | Patient prescribed medications | **MISSING** | Missing | **IMPLEMENT** |
| `/api/patient/lab-reports` | `GET` | Patient laboratory test reports | **MISSING** | Missing | **IMPLEMENT** |
| `/api/patient/bills` | `GET` | Patient consultation invoices | **MISSING** | Missing | **IMPLEMENT** |
| `/api/patient/bills/{appointmentId}/pay` | `POST` | Pay appointment bill online | **MISSING** | Missing | **IMPLEMENT** |
| `/api/patient/notifications` | `GET` | Patient health alerts & reminders | **MISSING** | Missing | **IMPLEMENT** |
| `/api/patient/profile` | `PUT` | Update permitted demographic fields | **MISSING** | Missing | **IMPLEMENT** |

