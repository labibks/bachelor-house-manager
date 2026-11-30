
import {
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import MainLayout from "./layouts/MainLayout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import MemberDashboard from "./pages/MemberDashboard";
import Members from "./pages/Members";
import Payments from "./pages/Payments";
import Expenses from "./pages/Expenses";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import RegistrationRequests from "./pages/RegistrationRequests";

// Get Logged-in User
const getAuthData = () => {
  const token =
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

  const savedUser =
    localStorage.getItem("user") ||
    sessionStorage.getItem("user");

  let user = null;

  try {
    user = savedUser ? JSON.parse(savedUser) : null;
  } catch (error) {
    console.error("User Data Error:", error);
  }

  return { token, user };
};

// Check Login
const PrivateRoute = () => {
  const { token, user } = getAuthData();

  if (!token || !user || !user.role) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

// Admin Only
const AdminRoute = () => {
  const { user } = getAuthData();

  if (user?.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

// Role Based Dashboard
const DashboardRedirect = () => {
  const { token, user } = getAuthData();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === "admin") {
    return <Dashboard />;
  }

  if (user.role === "member") {
    return <MemberDashboard />;
  }

  return <Navigate to="/login" replace />;
};

const App = () => {
  const location = useLocation();

  // Recheck authentication whenever route changes
  const { token } = getAuthData();

  return (
    <Routes location={location}>
      {/* Public Pages */}
      <Route
        path="/login"
        element={
          token ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <Login />
          )
        }
      />

      <Route path="/register" element={<Register />} />

      {/* Protected Application */}
      <Route element={<PrivateRoute />}>
        <Route element={<MainLayout />}>
          {/* Role Based Dashboard */}
          <Route
            path="/dashboard"
            element={<DashboardRedirect />}
          />

          {/* Admin and Member */}
          <Route path="/reports" element={<Reports />} />

          {/* Admin Only */}
          <Route element={<AdminRoute />}>
            <Route path="/members" element={<Members />} />

            <Route
              path="/registration-requests"
              element={<RegistrationRequests />}
            />

            <Route path="/payments" element={<Payments />} />

            <Route path="/expenses" element={<Expenses />} />

            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>
      </Route>

      {/* Default Redirect */}
      <Route
        path="/"
        element={<Navigate to="/dashboard" replace />}
      />

      <Route
        path="*"
        element={<Navigate to="/dashboard" replace />}
      />
    </Routes>
  );
};

export default App;
