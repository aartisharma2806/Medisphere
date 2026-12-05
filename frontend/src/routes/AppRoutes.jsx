import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Layouts
import MainLayout from '../components/layout/MainLayout';
import DashboardLayout from '../components/layout/DashboardLayout';
import AuthLayout from '../components/layout/AuthLayout';

// Common & Auth Pages
import HomePage from '../pages/HomePage';
import LoginPage from '../pages/auth/LoginPage';
import PatientLoginPage from '../pages/auth/PatientLoginPage';
import DoctorLoginPage from '../pages/auth/DoctorLoginPage';
import ReceptionistLoginPage from '../pages/auth/ReceptionistLoginPage';
import LaboratoryLoginPage from '../pages/auth/LaboratoryLoginPage';
import StaffLoginPage from '../pages/auth/StaffLoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';
import OAuthCallbackPage from '../pages/auth/OAuthCallbackPage';
import UnauthorizedPage from '../pages/auth/UnauthorizedPage';
import NotFoundPage from '../pages/NotFoundPage';

// Role Dashboards
import DoctorDashboard from '../pages/doctor/DoctorDashboard';
import DoctorAppointmentsPage from '../pages/doctor/DoctorAppointmentsPage';
import DoctorPatientsPage from '../pages/doctor/DoctorPatientsPage';
import DoctorConsultationsPage from '../pages/doctor/DoctorConsultationsPage';
import DoctorPrescriptionsPage from '../pages/doctor/DoctorPrescriptionsPage';
import DoctorLabReportsPage from '../pages/doctor/DoctorLabReportsPage';
import DoctorSchedulePage from '../pages/doctor/DoctorSchedulePage';
import DoctorNotificationsPage from '../pages/doctor/DoctorNotificationsPage';
import DoctorProfilePage from '../pages/doctor/DoctorProfilePage';
import ReceptionistDashboard from '../pages/receptionist/ReceptionistDashboard';
import ReceptionistProfilePage from '../pages/receptionist/ReceptionistProfilePage';
import PatientRegistrationPage from '../pages/receptionist/PatientRegistrationPage';
import PatientManagementPage from '../pages/receptionist/PatientManagementPage';
import DoctorAvailabilityPage from '../pages/receptionist/DoctorAvailabilityPage';
import AppointmentManagementPage from '../pages/receptionist/AppointmentManagementPage';
import PatientAllocationPage from '../pages/receptionist/PatientAllocationPage';
import PatientQueuePage from '../pages/receptionist/PatientQueuePage';
import BillingCoordinationPage from '../pages/receptionist/BillingCoordinationPage';
import ReceptionistNotificationsPage from '../pages/receptionist/ReceptionistNotificationsPage';
import AddNewStaffPage from '../pages/receptionist/AddNewStaffPage';
import StaffDirectoryPage from '../pages/receptionist/StaffDirectoryPage';
import PatientDashboard from '../pages/patient/PatientDashboard';
import PatientProfileCompletionPage from '../pages/patient/PatientProfileCompletionPage';
import BookAppointmentPage from '../pages/patient/BookAppointmentPage';
import PatientAppointmentsPage from '../pages/patient/PatientAppointmentsPage';
import PatientDoctorsPage from '../pages/patient/PatientDoctorsPage';
import PatientMedicalRecordsPage from '../pages/patient/PatientMedicalRecordsPage';
import PatientPrescriptionsPage from '../pages/patient/PatientPrescriptionsPage';
import PatientLabReportsPage from '../pages/patient/PatientLabReportsPage';
import PatientBillingPage from '../pages/patient/PatientBillingPage';
import PatientNotificationsPage from '../pages/patient/PatientNotificationsPage';
import PatientProfilePage from '../pages/patient/PatientProfilePage';
import LinkWalkInPatientPage from '../pages/patient/LinkWalkInPatientPage';
import LaboratoryDashboard from '../pages/laboratory/LaboratoryDashboard';
import TestRequestsPage from '../pages/laboratory/TestRequestsPage';
import SampleCollectionPage from '../pages/laboratory/SampleCollectionPage';
import PendingTestsPage from '../pages/laboratory/PendingTestsPage';
import InProgressTestsPage from '../pages/laboratory/InProgressTestsPage';
import CompletedTestsPage from '../pages/laboratory/CompletedTestsPage';
import LaboratoryReportsPage from '../pages/laboratory/LaboratoryReportsPage';
import LabPatientRecordsPage from '../pages/laboratory/LabPatientRecordsPage';
import LabNotificationsPage from '../pages/laboratory/LabNotificationsPage';
import LabProfilePage from '../pages/laboratory/LabProfilePage';

// Guard
import ProtectedRoute from './ProtectedRoute';
import { USER_ROLES } from '../utils/constants';

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Pages */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
      </Route>

      {/* Authentication Pages */}
      <Route element={<AuthLayout />}>
        {/* Workspace Hub */}
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Dedicated Workspace Login Pages */}
        <Route path="/patient/login" element={<PatientLoginPage />} />
        <Route path="/doctor/login" element={<DoctorLoginPage />} />
        <Route path="/receptionist/login" element={<ReceptionistLoginPage />} />
        <Route path="/laboratory/login" element={<LaboratoryLoginPage />} />


        {/* General Staff & Auxiliary Auth */}
        <Route path="/staff/login" element={<StaffLoginPage />} />
        <Route path="/auth/register" element={<RegisterPage />} />
        <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
        <Route path="/auth/callback" element={<OAuthCallbackPage />} />
        <Route path="/auth/unauthorized" element={<UnauthorizedPage />} />
      </Route>

      {/* Protected Role-Based Dashboards */}
      <Route element={<DashboardLayout />}>
        {/* Redirect any legacy admin paths to Receptionist */}
        <Route path="/admin/*" element={<Navigate to="/receptionist/dashboard" replace />} />
        <Route path="/admin" element={<Navigate to="/receptionist/dashboard" replace />} />

        {/* Doctor Clinical Workspace */}
        <Route
          path="/doctor/dashboard"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.DOCTOR, USER_ROLES.ADMIN]}>
              <DoctorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/appointments"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.DOCTOR, USER_ROLES.ADMIN]}>
              <DoctorAppointmentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/patients"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.DOCTOR, USER_ROLES.ADMIN]}>
              <DoctorPatientsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/consultations"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.DOCTOR, USER_ROLES.ADMIN]}>
              <DoctorConsultationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/prescriptions"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.DOCTOR, USER_ROLES.ADMIN]}>
              <DoctorPrescriptionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/lab-reports"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.DOCTOR, USER_ROLES.ADMIN]}>
              <DoctorLabReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/schedule"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.DOCTOR, USER_ROLES.ADMIN]}>
              <DoctorSchedulePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/notifications"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.DOCTOR, USER_ROLES.ADMIN]}>
              <DoctorNotificationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/profile"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.DOCTOR, USER_ROLES.ADMIN]}>
              <DoctorProfilePage />
            </ProtectedRoute>
          }
        />

        {/* Receptionist */}
        <Route
          path="/receptionist/dashboard"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <ReceptionistDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/profile"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <ReceptionistProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/patient-registration"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <PatientRegistrationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/patient-management"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <PatientManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/patients"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <PatientManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/doctor-availability"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <DoctorAvailabilityPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/doctor-schedules"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <DoctorAvailabilityPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/doctors"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <DoctorAvailabilityPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/appointments"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <AppointmentManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/patient-allocation"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <PatientAllocationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/queue"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <PatientQueuePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/billing"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <BillingCoordinationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/notifications"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <ReceptionistNotificationsPage />
            </ProtectedRoute>
          }
        />

        {/* Staff Management - Receptionist Operational Administration */}
        <Route
          path="/receptionist/staff"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <StaffDirectoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/staff/add"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <AddNewStaffPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/staff/doctors"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <StaffDirectoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/staff/laboratory"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <StaffDirectoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/staff/receptionists"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <StaffDirectoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/staff/status"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <StaffDirectoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/staff/invitations"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <StaffDirectoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receptionist/staff/audit-logs"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}>
              <StaffDirectoryPage />
            </ProtectedRoute>
          }
        />

        {/* Patient Health Portal (Strictly Patient Role) */}
        <Route
          path="/patient/dashboard"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.PATIENT]}>
              <PatientDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/book-appointment"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.PATIENT]}>
              <BookAppointmentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/appointments"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.PATIENT]}>
              <PatientAppointmentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/doctors"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.PATIENT]}>
              <PatientDoctorsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/medical-records"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.PATIENT]}>
              <PatientMedicalRecordsPage />
            </ProtectedRoute>
          }
        />
        {/* Alias for /patient/records */}
        <Route
          path="/patient/records"
          element={<Navigate to="/patient/medical-records" replace />}
        />
        <Route
          path="/patient/prescriptions"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.PATIENT]}>
              <PatientPrescriptionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/lab-reports"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.PATIENT]}>
              <PatientLabReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/billing"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.PATIENT]}>
              <PatientBillingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/notifications"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.PATIENT]}>
              <PatientNotificationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/profile"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.PATIENT]}>
              <PatientProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/complete-profile"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.PATIENT]}>
              <PatientProfileCompletionPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/link-walkin"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.PATIENT]}>
              <LinkWalkInPatientPage />
            </ProtectedRoute>
          }
        />

        {/* Laboratory Staff Workspace */}
        <Route
          path="/laboratory/dashboard"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.LABORATORY, USER_ROLES.LABORATORY_STAFF, USER_ROLES.ADMIN]}>
              <LaboratoryDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/laboratory/test-requests"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.LABORATORY, USER_ROLES.LABORATORY_STAFF, USER_ROLES.ADMIN]}>
              <TestRequestsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/laboratory/sample-collection"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.LABORATORY, USER_ROLES.LABORATORY_STAFF, USER_ROLES.ADMIN]}>
              <SampleCollectionPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/laboratory/pending-tests"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.LABORATORY, USER_ROLES.LABORATORY_STAFF, USER_ROLES.ADMIN]}>
              <PendingTestsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/laboratory/in-progress-tests"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.LABORATORY, USER_ROLES.LABORATORY_STAFF, USER_ROLES.ADMIN]}>
              <InProgressTestsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/laboratory/completed-tests"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.LABORATORY, USER_ROLES.LABORATORY_STAFF, USER_ROLES.ADMIN]}>
              <CompletedTestsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/laboratory/reports"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.LABORATORY, USER_ROLES.LABORATORY_STAFF, USER_ROLES.ADMIN]}>
              <LaboratoryReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/laboratory/patients"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.LABORATORY, USER_ROLES.LABORATORY_STAFF, USER_ROLES.ADMIN]}>
              <LabPatientRecordsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/laboratory/notifications"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.LABORATORY, USER_ROLES.LABORATORY_STAFF, USER_ROLES.ADMIN]}>
              <LabNotificationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/laboratory/profile"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.LABORATORY, USER_ROLES.LABORATORY_STAFF, USER_ROLES.ADMIN]}>
              <LabProfilePage />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* 404 Catch-All */}
      <Route element={<MainLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
};

export default AppRoutes;
