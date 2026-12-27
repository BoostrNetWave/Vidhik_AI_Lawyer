import React, { useState } from "react";
import { Outlet, useLocation, useNavigate, Navigate } from "react-router-dom";
import Sidebar from "./Components/Sidebar";
import NotificationBell from "./Components/NotificationBell";
import { Menu, X, User, LogOut, Bell, Settings } from "lucide-react";
import { useAuth } from "./context/AuthContext";
import { FeatureAccessProvider, useFeatureAccess, LawyerFeatureKey } from "./context/FeatureAccessContext";
import { ShieldAlert } from "lucide-react";
import { Button } from "./Components/ui/button";
import { Card, CardContent } from "./Components/ui/card";

const ROUTE_FEATURE_MAP: Array<{ prefix: string; key: LawyerFeatureKey }> = [
  { prefix: '/bookings', key: 'bookings' },
  { prefix: '/consultations', key: 'live_consultations' },
  { prefix: '/cases', key: 'case_management' },
  { prefix: '/subscription', key: 'subscription' },
  { prefix: '/payments', key: 'payments' },
  { prefix: '/blog-posts', key: 'blog_posts' },
  { prefix: '/support', key: 'support' },
  { prefix: '/website-content', key: 'website_content' },
];

function AppShell() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { isLawyerFeatureEnabled, loading: featuresLoading } = useFeatureAccess();

  const matchedRule = ROUTE_FEATURE_MAP.find(r => location.pathname.startsWith(r.prefix));
  const isRouteBlocked = Boolean(matchedRule && !featuresLoading && !isLawyerFeatureEnabled(matchedRule.key));

  // Close sidebar on route change (mobile)
  React.useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Don't show header on login/signup/verify-otp pages
  const isAuthPage = location.pathname === '/login' || location.pathname === '/signup' || location.pathname === '/verify-otp' || location.pathname === '/forgot-password';
  const isVerificationPage = location.pathname === '/verification';

  if (isAuthPage) {
    return <Outlet />;
  }

  // Strictly block active lawyer dashboard & services until approved by Admin
  const isLawyerApproved = Boolean(user?.isApproved || user?.verificationStatus === 'APPROVED' || user?.verificationStatus === 'verified');
  if (user && user.role === 'lawyer' && !isLawyerApproved && !isVerificationPage) {
    return <Navigate to="/verification" replace />;
  }

  if (isVerificationPage) {
    return <Outlet />;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 w-full z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-xl font-bold text-primary">Vidhik AI</span>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell />
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
          >
            <Menu size={24} />
          </button>
        </div>
      </div>

      {/* Sidebar Overlay (Mobile) */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar - fixed on the left */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-xl transform transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}
        md:translate-x-0 md:static md:shadow-none md:border-r border-slate-200
      `}>
        <div className="h-full flex flex-col">
          {/* Mobile Close Button */}
          <div className="md:hidden absolute top-4 right-4 z-50">
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full"
            >
              <X size={20} />
            </button>
          </div>

          <Sidebar />
        </div>
      </aside>

      {/* Main content area */}
      <main className="flex-1 w-full md:w-auto p-4 md:p-6 pt-20 md:pt-6 overflow-x-hidden">
        {isRouteBlocked ? (
          <div className="min-h-[70vh] flex items-center justify-center">
            <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-8 text-center space-y-4">
              <div className="mx-auto w-12 h-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">Feature Currently Unavailable</h2>
              <p className="text-sm text-slate-600">
                This feature has been temporarily disabled by the platform administrator.
              </p>
              <Button onClick={() => navigate('/')}>Back to Dashboard</Button>
            </div>
          </div>
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  );
}

function App() {
  return (
    <FeatureAccessProvider>
      <AppShell />
    </FeatureAccessProvider>
  );
}

export default App;
