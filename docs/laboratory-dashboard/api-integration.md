# MediSphere — Laboratory Staff Dashboard: API Integration Guide

## 1. Authentication & Security

All Laboratory REST endpoints require a valid Supabase JWT bearer token in the `Authorization` header:

```http
Authorization: Bearer <supabase_jwt_token>
```

Spring Security validates this token via `JwtAuthenticationFilter` and extracts role claims. Access to `/api/laboratory/**` requires one of the following authorities:
- `ROLE_LAB_STAFF`
- `ROLE_LABORATORY_STAFF`
- `ROLE_ADMIN`

---

## 2. API Endpoints Reference

### A. Dashboard Overview
- **Endpoint**: `GET /api/laboratory/dashboard`
- **Response**: `ApiResponse<LabDashboardStatsDto>`
```json
{
  "success": true,
  "data": {
    "totalRequests": 18,
    "samplesAwaitingCollection": 5,
    "testsInProgress": 4,
    "reportsCompleted": 9,
    "criticalAbnormalFlags": 1,
    "todayRequests": [ ... ],
    "pendingCollectionQueue": [ ... ],
    "recentlyCompleted": [ ... ]
  }
}
```

### B. Test Requests Management
- **List Requests**: `GET /api/laboratory/requests?status=ORDERED&category=Hematology&search=John`
- **Get Request Details**: `GET /api/laboratory/requests/{id}`
- **Create Request**: `POST /api/laboratory/requests`
  ```json
  {
    "patientName": "Eleanor Vance",
    "testName": "Complete Blood Count (CBC)",
    "category": "Hematology",
    "priority": "ROUTINE",
    "specimenType": "Blood (EDTA)",
    "orderingDoctorName": "Dr. Sarah Mitchell",
    "clinicalNotes": "Evaluation for persistent fatigue"
  }
  ```

### C. Phlebotomy & Specimen Intake
- **Collect Specimen**: `POST /api/laboratory/samples/{id}/collect`
  ```json
  {
    "sampleBarcode": "MED-LAB-2026-894102",
    "sampleType": "Blood (EDTA / Lavender Top)",
    "collectedBy": "Aarti Sharma",
    "notes": "Venipuncture completed without incident"
  }
  ```
- **Reject Specimen**: `POST /api/laboratory/samples/{id}/reject`
  ```json
  {
    "rejectionReason": "INSUFFICIENT_VOLUME",
    "notes": "Quantity not sufficient for full panel analysis"
  }
  ```

### D. Analyzer Bench Testing & Results
- **Start Analysis**: `POST /api/laboratory/tests/{id}/start`
  - Moves status from `ORDERED` to `IN_PROGRESS`.
- **Record Results**: `PATCH /api/laboratory/tests/{id}/results`
  ```json
  {
    "resultSummary": "WBC: 6.8 x10^9/L, RBC: 4.8 x10^12/L, Hemoglobin: 14.6 g/dL, Platelets: 245 x10^9/L",
    "normalRange": "4.5 - 11.0 x10^9/L",
    "isAbnormal": false,
    "technicianNotes": "Sysmex XN-1000 automated hematology analyzer"
  }
  ```
  - Moves status from `IN_PROGRESS` to `COMPLETED`.

### E. Verification & Final Reports
- **Finalize Report**: `POST /api/laboratory/reports/{id}/finalize?finalizedBy=Dr.+Marcus+Vance`
  - Locks report, sets `finalizedAt` timestamp, and archives for clinical chart access.
- **List Verified Reports**: `GET /api/laboratory/reports?search=Vance`

### F. Patient Laboratory Directory
- **List Patients**: `GET /api/laboratory/patients?search=John`
- **Patient Lab History**: `GET /api/laboratory/patients/{patientId}/history`
  - Returns chronological timeline of diagnostic investigations for the selected patient.

### G. Operational Alerts & Profile
- **Get Notifications**: `GET /api/laboratory/notifications`
- **Get Profile**: `GET /api/laboratory/profile`
- **Update Profile**: `PUT /api/laboratory/profile`
  ```json
  {
    "firstName": "Aarti",
    "lastName": "Sharma",
    "phone": "+1 (555) 382-9102",
    "department": "Hematology & Clinical Biochemistry",
    "licenseNumber": "ASCP-MLS-902481",
    "shift": "Day Shift (07:00 - 15:30)",
    "isOnDuty": true
  }
  ```

