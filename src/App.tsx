import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Tracking from './pages/Tracking';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import AdminAnalytics from './pages/AdminAnalytics';
import CustomerDashboard from './pages/CustomerDashboard';
import DriverDashboard from './pages/DriverDashboard';
import BranchManagerDashboard from './pages/BranchManagerDashboard';
import ManagerDashboard from './pages/ManagerDashboard';
import FleetManagement from './pages/FleetManagement';
import VehicleDetail from './pages/VehicleDetail';
import Services from './pages/Services';
import Pricing from './pages/Pricing';
import About from './pages/About';
import Contact from './pages/Contact';
import DemoPortal from './pages/DemoPortal';
import Logo from './components/Logo';

function ProtectedRoute({ children, role }: { children: React.ReactNode, role?: string | string[] }) {
  const { user, isLoading } = useAuth();

  if (isLoading) return <div className="h-screen flex items-center justify-center bg-[#EEF4F5] text-[#1F292B] font-semibold">Initiating Session...</div>;
  if (!user) return <Navigate to="/login" replace />;
  
  if (role) {
    const roles = Array.isArray(role) ? role : [role];
    if (!roles.includes(user.role)) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <>{children}</>;
}

function DashboardRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  
  if (user.role === 'admin') return <Navigate to="/admin" />;
  if (user.role === 'manager') return <Navigate to="/manager" />;
  if (user.role === 'branch_manager') return <Navigate to="/branch-manager" />;
  if (user.role === 'driver') return <Navigate to="/driver" />;
  return <Navigate to="/my-account" />;
}

function MainApp() {
  return (
    <div className="min-h-screen flex flex-col font-sans">
      <Navbar />
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/track" element={<Tracking />} />
          <Route path="/track/:trackingNumber" element={<Tracking />} />
          <Route path="/services" element={<Services />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/demo" element={<DemoPortal />} />
          <Route path="/dashboard" element={<DashboardRedirect />} />
          <Route 
            path="/my-account" 
            element={
              <ProtectedRoute role="user">
                <CustomerDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/driver" 
            element={
              <ProtectedRoute role="driver">
                <DriverDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/manager" 
            element={
              <ProtectedRoute role="manager">
                <ManagerDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/branch-manager" 
            element={
              <ProtectedRoute role="branch_manager">
                <BranchManagerDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin" 
            element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/analytics" 
            element={
              <ProtectedRoute role="admin">
                <AdminAnalytics />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/fleet" 
            element={
              <ProtectedRoute role={['admin', 'manager', 'branch_manager']}>
                <FleetManagement />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/vehicle/:id" 
            element={
              <ProtectedRoute role={['admin', 'manager', 'branch_manager', 'driver']}>
                <VehicleDetail />
              </ProtectedRoute>
            } 
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="bg-[#0B3033] text-white py-12 px-5 sm:py-16 sm:px-8 border-t border-white/10">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6 md:gap-10 text-center md:text-left">
          <div className="flex items-center space-x-3">
            <Logo size="sm" showText={false} variant="dark" />
            <span className="text-[12px] font-bold tracking-widest text-white">Townstarcourier Services</span>
          </div>
          <p className="text-[12px] font-medium text-white/75 tracking-tight">&copy; 2026 Townstarcourier Services. All rights reserved.</p>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 sm:gap-x-8 text-[12px] font-semibold text-white/80">
            <a href="#" className="py-1.5 hover:text-[#F26D0E] transition-colors">Privacy Information</a>
            <a href="#" className="py-1.5 hover:text-[#F26D0E] transition-colors">Terms of Service</a>
            <a href="#" className="py-1.5 hover:text-[#F26D0E] transition-colors">Global Support</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <Router>
          <MainApp />
        </Router>
      </AuthProvider>
    </LanguageProvider>
  );
}
