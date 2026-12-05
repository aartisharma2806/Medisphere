# MediSphere — Laboratory Staff Dashboard: Backend Changes

## 1. Overview of Backend Architecture

The backend implementation enhances the Spring Boot service to provide comprehensive laboratory workflow capabilities, specimen tracking, report finalization, and role-based access control.

---

## 2. Entity Enhancements: `LabReport.java`

`backend/src/main/java/com/medisphere/entity/LabReport.java` was augmented with clinical laboratory fields:

| Field | Type | Description |
|---|---|---|
| `priority` | String | Urgency level: `ROUTINE`, `URGENT`, `STAT`. |
| `sampleBarcode` | String | Unique specimen barcode (e.g. `MED-LAB-2026-104921`). |
| `sampleStatus` | String | Specimen status: `PENDING_COLLECTION`, `COLLECTED`, `REJECTED`. |
| `sampleCollectedAt` | LocalDateTime | Timestamp when specimen was obtained. |
| `sampleCollectedBy` | String | Name/ID of phlebotomist or intake specialist. |
| `sampleRejectionReason` | String | Quality issue if rejected (`HEMOLYZED`, `INSUFFICIENT_VOLUME`, etc.). |
| `resultSummary` | String | Formatted laboratory findings and quantitative values. |
| `normalRange` | String | Physiological reference interval. |
| `isAbnormal` | Boolean | Flag indicating critical or out-of-range finding. |
| `technicianNotes` | String | Instrument, methodology, and bench observations. |
| `finalizedBy` | String | Name of pathologist or supervisor certifying the report. |
| `finalizedAt` | LocalDateTime | Timestamp when report was certified and locked. |

---

## 3. Repository Enhancements: `LabReportRepository.java`

Added custom JPQL and query methods:
- `countBySampleStatus(String sampleStatus)`: Counts specimens awaiting collection.
- `countByStatus(String status)`: Counts orders by status (`ORDERED`, `IN_PROGRESS`, `COMPLETED`).
- `countByIsAbnormalTrue()`: Counts critical abnormal flags requiring clinician alerts.
- `countByOrderedAtBetween(LocalDateTime start, LocalDateTime end)`: Measures daily test volume.
- `searchAllLabReports(String search, String status, String category)`: Supports multi-parameter filtering across test name, patient name, doctor, and barcode.
- `findDistinctPatientsWithLabReports(String search)`: Discovers unique patients with laboratory test orders for the patient directory.

---

## 4. DTO Data Contracts: `com.medisphere.dto`

- **`LabDashboardStatsDto`**: Aggregates total requests, pending collection, in-progress assays, completed reports, abnormal flags, today's requests, pending collection queue, and recently completed tests.
- **`LabReportResponseDto`**: Full representation of test order, patient demographics, specimen tracking, and analytical findings.
- **`CreateTestRequestDto`**: Validated order creation input with test name, category, priority, and clinical indications.
- **`SampleCollectionDto`**: Phlebotomy intake input with barcode, container type, notes, and collector name.
- **`SampleRejectionDto`**: Specimen rejection input with standardized rejection reason and clinical notes.
- **`EnterTestResultsDto`**: Bench results recording with summary, reference limits, abnormal toggle, and instrument notes.
- **`LabPatientSummaryDto`**: Directory projection with total test counts, abnormal flags count, and latest test date.
- **`LabNotificationDto`**: Operational alert representation with severity (`CRITICAL`, `WARNING`, `INFO`).
- **`LabStaffProfileDto`**: Technician profile representation with license number, unit, shift, and duty status.

---

## 5. Business Logic: `LaboratoryService.java`

Implemented complete transaction-safe business logic:
- `getDashboardOverview()`: Pulls live statistics, today's orders, pending phlebotomy list, and recent reports.
- `getTestRequests(status, category, search)`: Filtered query for order management.
- `getTestRequestById(id)`: Detailed lookup with 404 validation.
- `createTestRequest(dto)`: Resolves or auto-provisions patient record, associates doctor, assigns default status `ORDERED` and sample status `PENDING_COLLECTION`.
- `collectSample(id, dto)`: Updates sample status to `COLLECTED`, stores barcode and timestamp.
- `rejectSample(id, dto)`: Sets sample status to `REJECTED`, records rejection reason, and notifies clinicians.
- `startTestAnalysis(id)`: Transitions order to `IN_PROGRESS`.
- `recordTestResults(id, dto)`: Stores quantitative findings, reference range, abnormal flag, technician notes, and sets status to `COMPLETED`.
- `finalizeReport(id, finalizedBy)`: Locks report with pathologist signature and timestamp.
- `getCompletedReports(search)`: Returns verified reports repository.
- `getLabPatients(search)`: Scans unique patients with laboratory history.
- `getPatientLabHistory(patientId)`: Retrieves chronological diagnostic timeline for a specific patient.
- `getNotifications()`: Synthesizes live operational notifications based on STAT orders and pending queues.
- `getStaffProfile() / updateStaffProfile()`: Manages technician credentials and operational duty status.

---

## 6. REST Controller: `LaboratoryController.java`

Exposes endpoints under `/api/laboratory/**`, all secured with:
```java
@PreAuthorize("hasAnyRole('LAB_STAFF', 'LABORATORY_STAFF', 'ADMIN')")
```

| Method | Endpoint | Action |
|---|---|---|
| `GET` | `/api/laboratory/dashboard` | Dashboard metrics & feeds |
| `GET` | `/api/laboratory/requests` | List test requests |
| `GET` | `/api/laboratory/requests/{id}` | Get single request |
| `POST` | `/api/laboratory/requests` | Create new diagnostic order |
| `POST` | `/api/laboratory/samples/{id}/collect` | Log specimen collection |
| `POST` | `/api/laboratory/samples/{id}/reject` | Log specimen rejection |
| `POST` | `/api/laboratory/tests/{id}/start` | Start analyzer bench testing |
| `PATCH` | `/api/laboratory/tests/{id}/results` | Record test results |
| `POST` | `/api/laboratory/reports/{id}/finalize` | Finalize & sign report |
| `GET` | `/api/laboratory/reports` | List completed reports |
| `GET` | `/api/laboratory/patients` | Patient directory |
| `GET` | `/api/laboratory/patients/{patientId}/history` | Patient lab history |
| `GET` | `/api/laboratory/notifications` | Operational alerts feed |
| `GET` | `/api/laboratory/profile` | Get staff profile |
| `PUT` | `/api/laboratory/profile` | Update staff profile |

---

## 7. SQL Database Migration: `schema-laboratory.sql`

A comprehensive SQL script was generated in `backend/src/main/resources/schema-laboratory.sql` ensuring that existing Supabase PostgreSQL instances have all required columns, indices, and RLS policies.

