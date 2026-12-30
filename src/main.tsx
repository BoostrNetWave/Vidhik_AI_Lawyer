// src/main.tsx
import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";
import App from "./App";
import "./index.css";
import { ToastProvider } from "./context/ToastContext";
import { ConfirmationProvider } from "./context/ConfirmationContext";

// Pages
import DashboardPage from "./Pages/DashboardPage";
import ProfilePage from "./Pages/ProfilePage";
import BookingManagementPage from "./Pages/BookingManagementPage";
import PaymentPage from "./Pages/PaymentPage";
import BlogPostsPage from "./Pages/BlogPostsPage";
import SupportPage from "./Pages/SupportPage";
import CreateBlogPage from "./Pages/CreateBlogPage";
import EditBlogPage from "./Pages/EditBlogPage";
import ViewBlogPage from "./Pages/ViewBlogPage";
import SettingsPage from "./Pages/SettingsPage";
import Login from "./Pages/Login";
import Signup from "./Pages/Signup";
import VerifyOTP from "./Pages/VerifyOTP";
import ForgotPassword from "./Pages/ForgotPassword";
import PolicyPage from "./Pages/PolicyPage";
import CasesPage from "./Pages/CasesPage";
import ConsultationMeeting from "./Pages/ConsultationMeeting";
import SubscriptionPage from "./Pages/SubscriptionPage";
import ConsultationsPage from "./Pages/ConsultationsPage";
import ConsultationRoom from "./Pages/ConsultationRoom";
import WebsiteContentPage from "./Pages/WebsiteContentPage";
import VerificationOnboardingPage from "./Pages/VerificationOnboardingPage";
import DocumentViewPage from "./Pages/DocumentViewPage";
import { AuthProvider } from "./context/AuthContext";
import { LawyerFeatureGuard } from "./context/FeatureAccessContext";
import ProtectedRoute from "./Components/ProtectedRoute";

const router = createBrowserRouter([
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/signup",
    element: <Signup />,
  },
  {
    path: "/verify-otp",
    element: <VerifyOTP />,
  },
  {
    path: "/forgot-password",
    element: <ForgotPassword />,
  },
  {
    path: "/privacy-policy",
    element: <PolicyPage type="privacy" />,
  },
  {
    path: "/privacy",
    element: <PolicyPage type="privacy" />,
  },
  {
    path: "/terms",
    element: <PolicyPage type="terms" />,
  },
  {
    path: "/terms-and-conditions",
    element: <PolicyPage type="terms" />,
  },
  {
    path: "/uploads/:filename",
    element: <DocumentViewPage />,
  },
  {
    path: "/uploads/*",
    element: <DocumentViewPage />,
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <App />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "profile", element: <ProfilePage /> },
      { path: "bookings", element: <LawyerFeatureGuard featureKey="bookings"><BookingManagementPage /></LawyerFeatureGuard> },
      { path: "payments", element: <LawyerFeatureGuard featureKey="payments"><PaymentPage /></LawyerFeatureGuard> },
      { path: "blog-posts", element: <LawyerFeatureGuard featureKey="blog_posts"><BlogPostsPage /></LawyerFeatureGuard> },
      { path: "blogs/create", element: <LawyerFeatureGuard featureKey="blog_posts"><CreateBlogPage /></LawyerFeatureGuard> },
      { path: "blogs/view/:id", element: <LawyerFeatureGuard featureKey="blog_posts"><ViewBlogPage /></LawyerFeatureGuard> },
      { path: "blogs/edit/:id", element: <LawyerFeatureGuard featureKey="blog_posts"><EditBlogPage /></LawyerFeatureGuard> },
      { path: "support", element: <LawyerFeatureGuard featureKey="support"><SupportPage /></LawyerFeatureGuard> },
      { path: "settings", element: <SettingsPage /> },
      { path: "subscription", element: <LawyerFeatureGuard featureKey="subscription"><SubscriptionPage /></LawyerFeatureGuard> },
      { path: "cases", element: <LawyerFeatureGuard featureKey="case_management"><CasesPage /></LawyerFeatureGuard> },
      { path: "cases/:id", element: <LawyerFeatureGuard featureKey="case_management"><CasesPage /></LawyerFeatureGuard> },
      { path: "cases/:id/meet", element: <LawyerFeatureGuard featureKey="case_management"><ConsultationMeeting /></LawyerFeatureGuard> },
      { path: "cases/:id/consultation", element: <LawyerFeatureGuard featureKey="case_management"><ConsultationMeeting /></LawyerFeatureGuard> },
      { path: "consultations", element: <LawyerFeatureGuard featureKey="live_consultations"><ConsultationsPage /></LawyerFeatureGuard> },
      { path: "consultations/:id/meet", element: <LawyerFeatureGuard featureKey="live_consultations"><ConsultationRoom /></LawyerFeatureGuard> },
      { path: "consultations/:id/consultation", element: <LawyerFeatureGuard featureKey="live_consultations"><ConsultationRoom /></LawyerFeatureGuard> },
      { path: "consultation-room/:id", element: <LawyerFeatureGuard featureKey="live_consultations"><ConsultationRoom /></LawyerFeatureGuard> },
      { path: "website-content", element: <LawyerFeatureGuard featureKey="website_content"><WebsiteContentPage /></LawyerFeatureGuard> },
      { path: "verification", element: <VerificationOnboardingPage /> },
      { path: "uploads/:filename", element: <DocumentViewPage /> },
      { path: "uploads/*", element: <DocumentViewPage /> },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
], {
  basename: "/lawyer"
});

const rootElement = document.getElementById("root");
if (rootElement) {
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <AuthProvider>
        <ToastProvider>
          <ConfirmationProvider>
            <RouterProvider router={router} />
          </ConfirmationProvider>
        </ToastProvider>
      </AuthProvider>
    </React.StrictMode>
  );
}
