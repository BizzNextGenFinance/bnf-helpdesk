import { useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import styled from "styled-components";
import { initAuth } from "./common/redux/actions/authActions";

import Toast from "./common/components/Toast";
import Sidebar from "./common/components/Sidebar";
import { H2, Body1 } from "./common/components/global-styled-components";

import Login from "./pages/Login";
import SetPassword from "./pages/SetPassword";
import AdminDashboard from "./pages/AdminDashboard";
import AgentDashboard from "./pages/AgentDashboard";
import AgentOverview from "./pages/AgentDashboard/AgentOverview";
import GRODashboard from "./pages/GRODashboard";
import GROOverview from "./pages/GRODashboard/GROOverview";
import UserManagement from "./pages/UserManagement";
import QueueManagement from "./pages/QueueManagement";
import CategoryManagement from "./pages/CategoryManagement";
import SlaConfiguration from "./pages/SlaConfiguration";
import TemplateManagement from "./pages/TemplateManagement";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import WebChat from "./pages/WebChat";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import KnowledgeBase from "./pages/KnowledgeBase";
import KnowledgeBaseView from "./pages/KnowledgeBase/KnowledgeBaseView";
import Profile from "./pages/Profile";
import ExecutiveDashboard from "./pages/ExecutiveDashboard";

const AppContainer = styled.div`
  min-height: 100vh;
  background: var(--Color-Background-Root);
`;

const MainLayout = styled.div`
  display: flex;
  min-height: 100vh;
`;

const Content = styled.main`
  flex: 1;
  margin-left: ${({ $sidebarCollapsed }) => $sidebarCollapsed ? "var(--Sidebar-Width-Collapsed)" : "var(--Sidebar-Width)"};
  padding: var(--Space-6) var(--Space-8);
  min-height: 100vh;
  transition: margin-left 0.2s ease;
`;

const PlaceholderPage = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
  text-align: center;
`;

const PlaceholderTitle = styled(H2)`
  margin-bottom: var(--Space-2);
`;

const PlaceholderDescription = styled(Body1)`
  color: var(--Color-Text-Subtle);
`;

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Normalize role to uppercase for comparison
  const userRole = user?.role?.toUpperCase();
  const normalizedAllowedRoles = allowedRoles.map(r => r.toUpperCase());

  if (normalizedAllowedRoles.length > 0 && !normalizedAllowedRoles.includes(userRole)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};

const AuthenticatedLayout = ({ children, variant }) => {
  const location = useLocation();
  const sidebarCollapsed = useSelector((state) => state.ui.sidebarCollapsed);

  // Determine sidebar variant from current route
  const getSidebarVariant = () => {
    if (variant) return variant;
    if (location.pathname.startsWith("/admin")) return "admin";
    if (location.pathname.startsWith("/gro")) return "gro";
    if (location.pathname.startsWith("/agent")) return "agent";
    return "agent";
  };

  return (
    <MainLayout>
      <Sidebar variant={getSidebarVariant()} />
      <Content $sidebarCollapsed={sidebarCollapsed}>{children}</Content>
    </MainLayout>
  );
};

const HomeRedirect = () => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Normalize role to uppercase
  const role = user?.role?.toUpperCase();

  switch (role) {
    case "ADMIN":
      return <Navigate to="/admin" replace />;
    case "GRO":
      return <Navigate to="/gro" replace />;
    default:
      return <Navigate to="/agent" replace />;
  }
};

const StatusPage = ({ title, description }) => (
  <PlaceholderPage>
    <PlaceholderTitle>{title}</PlaceholderTitle>
    <PlaceholderDescription>{description}</PlaceholderDescription>
  </PlaceholderPage>
);

const LoadingScreen = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: var(--Color-Background-Root);
  color: var(--Color-Text-Subtle);
  font-size: var(--Font-Size-LG);
`;

function App() {
  const dispatch = useDispatch();
  const { isInitialized } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(initAuth());
  }, [dispatch]);

  // Show loading while checking auth status
  if (!isInitialized) {
    return <LoadingScreen>Loading...</LoadingScreen>;
  }

  return (
    <AppContainer>
      <Toast />
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/set-password" element={<SetPassword />} />
        <Route path="/chat" element={<WebChat />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />

        {/* Home Redirect */}
        <Route path="/" element={<HomeRedirect />} />

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AuthenticatedLayout>
                <AdminDashboard />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AuthenticatedLayout>
                <UserManagement />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/queues"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AuthenticatedLayout>
                <QueueManagement />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/categories"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AuthenticatedLayout>
                <CategoryManagement />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/sla"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AuthenticatedLayout>
                <SlaConfiguration />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/templates"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AuthenticatedLayout>
                <TemplateManagement />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/settings"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AuthenticatedLayout>
                <Settings />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/knowledge"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AuthenticatedLayout>
                <KnowledgeBase />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/profile"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AuthenticatedLayout>
                <Profile />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/executive"
          element={
            <ProtectedRoute allowedRoles={["admin", "supervisor", "gro"]}>
              <AuthenticatedLayout>
                <ExecutiveDashboard />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />

        {/* Agent Routes */}
        <Route
          path="/agent"
          element={
            <ProtectedRoute allowedRoles={["agent", "gro", "admin"]}>
              <AuthenticatedLayout>
                <AgentOverview />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/agent/cases"
          element={
            <ProtectedRoute allowedRoles={["agent", "gro", "admin"]}>
              <AuthenticatedLayout>
                <AgentDashboard />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/agent/knowledge"
          element={
            <ProtectedRoute allowedRoles={["agent", "supervisor", "gro", "admin"]}>
              <AuthenticatedLayout>
                <KnowledgeBaseView />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/agent/profile"
          element={
            <ProtectedRoute allowedRoles={["agent", "supervisor", "gro", "admin"]}>
              <AuthenticatedLayout>
                <Profile />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />

        {/* GRO Routes */}
        <Route
          path="/gro"
          element={
            <ProtectedRoute allowedRoles={["gro", "admin"]}>
              <AuthenticatedLayout>
                <GROOverview />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/gro/cases"
          element={
            <ProtectedRoute allowedRoles={["gro", "admin"]}>
              <AuthenticatedLayout>
                <AgentDashboard />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/gro/knowledge"
          element={
            <ProtectedRoute allowedRoles={["gro", "admin"]}>
              <AuthenticatedLayout>
                <KnowledgeBaseView />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/gro/profile"
          element={
            <ProtectedRoute allowedRoles={["gro", "admin"]}>
              <AuthenticatedLayout>
                <Profile />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />

        {/* Error Pages */}
        <Route
          path="/unauthorized"
          element={<StatusPage title="403 - Access Denied" description="You do not have permission to access this page." />}
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AppContainer>
  );
}

export default App;
