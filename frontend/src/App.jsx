import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AppShell } from './components/Navbar';
import { OpportunitiesDirectory } from './pages/OpportunitiesDirectory';
import { OpportunityDetail } from './pages/OpportunityDetail';
import { Profile } from './pages/Profile';
import { OrganizerDashboard } from './pages/OrganizerDashboard';
import { TeamsDirectory } from './pages/TeamsDirectory';
import { TeamDetail } from './pages/TeamDetail';
import { PersonalDashboard } from './pages/PersonalDashboard';
import { AmbassadorCoordinator } from './pages/AmbassadorCoordinator';
import { Recommendations } from './pages/Recommendations';
import { Login } from './pages/Login';
import { Register } from './pages/Register';

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading, role } = useAuth();
  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center font-body text-body-md text-light-on-surface-variant">
        Loading workspace...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export function AppContent() {
  const location = useLocation();
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

  const routes = (
    <Routes>
      <Route path="/" element={<Navigate to="/opportunities" replace />} />
      <Route path="/opportunities" element={<OpportunitiesDirectory />} />
      <Route path="/opportunities/:id" element={<OpportunityDetail />} />

      <Route
        path="/profile"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <Profile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <PersonalDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/teams"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <TeamsDirectory />
          </ProtectedRoute>
        }
      />
      <Route
        path="/teams/:id"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <TeamDetail />
          </ProtectedRoute>
        }
      />
      <Route
        path="/recommendations"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <Recommendations />
          </ProtectedRoute>
        }
      />

      <Route
        path="/organizer"
        element={
          <ProtectedRoute allowedRoles={['organizer']}>
            <OrganizerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staff"
        element={
          <ProtectedRoute allowedRoles={['ambassador', 'coordinator']}>
            <AmbassadorCoordinator />
          </ProtectedRoute>
        }
      />

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="*" element={<Navigate to="/opportunities" replace />} />
    </Routes>
  );

  if (isAuthPage) {
    return (
      <div className="min-h-screen bg-light-background text-light-on-background font-body">
        {routes}
      </div>
    );
  }

  return <AppShell>{routes}</AppShell>;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Router>
          <AppContent />
        </Router>
      </AuthProvider>
    </ToastProvider>
  );
}
