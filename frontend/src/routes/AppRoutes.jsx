import React from 'react';
import { Routes, Route } from 'react-router-dom';

// Layouts
import MainLayout from '../components/layout/MainLayout';
import DashboardLayout from '../components/layout/DashboardLayout';
import AuthLayout from '../components/layout/AuthLayout';

// Common & Auth Pages
import HomePage from '../pages/HomePage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import UnauthorizedPage from '../pages/auth/UnauthorizedPage';
import NotFoundPage from '../pages/NotFoundPage';

// Role Dashboards
import AdminDashboard from '../pages/admin/AdminDashboard';
import DoctorDashboard from '../pages/doctor/DoctorDashboard';
import PatientDashboard from '../pages/patient/PatientDashboard';
import LaboratoryDashboard from '../pages/laboratory/LaboratoryDashboard';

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
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/register" element={<RegisterPage />} />
        <Route path="/auth/unauthorized" element={<UnauthorizedPage />} />
      </Route>

      {/* Protected Role-Based Dashboards */}
      <Route element={<DashboardLayout />}>
        {/* Admin / Receptionist */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* Doctor */}
        <Route
          path="/doctor/dashboard"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.DOCTOR]}>
              <DoctorDashboard />
            </ProtectedRoute>
          }
        />

        {/* Patient */}
        <Route
          path="/patient/dashboard"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.PATIENT]}>
              <PatientDashboard />
            </ProtectedRoute>
          }
        />

        {/* Laboratory Staff */}
        <Route
          path="/laboratory/dashboard"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.LABORATORY]}>
              <LaboratoryDashboard />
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
