import { Suspense, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import lazyRetry from './utils/lazyRetry';
import { useAuth } from './AuthContext'; // Corrected path
import RoleProtectedRoute from './RoleProtectedRoute'; // Corrected path
import AuthLayout from './components/layout/AuthLayout';
import SidebarLayout from './components/layout/SidebarLayout';
import FullScreenLoader from './components/common/LoadingScreen'; // Corrected path
import { SidebarProvider } from './context/SidebarContext';
import SplashScreen from './components/pwa/SplashScreen';

import { USER_ROLES } from './constants/roles';

// Auth pages
const Login = lazyRetry(() => import('./pages/auth/Login'));
const Register = lazyRetry(() => import('./pages/auth/Register'));
const ForgotPassword = lazyRetry(() => import('./pages/auth/ForgotPassword'));
const CompleteGoogleProfile = lazyRetry(() => import('./pages/auth/CompleteGoogleProfile'));

// Public pages
const Landing = lazyRetry(() => import('./pages/Landing'));
const NotFound = lazyRetry(() => import('./pages/NotFound'));
const Unauthorized = lazyRetry(() => import('./pages/Unauthorized'));

// Admin pages
const AdminDashboard = lazyRetry(() => import('./pages/admin/Dashboard'));
const AdminAnalytics = lazyRetry(() => import('./pages/admin/Analytics'));
const AdminSalesmen = lazyRetry(() => import('./pages/admin/Salesmen'));
const AdminCustomers = lazyRetry(() => import('./pages/admin/Customers'));
const AdminRoutes = lazyRetry(() => import('./pages/admin/Routes'));
const AdminAlgorithmBenchmark = lazyRetry(() => import('./pages/admin/AlgorithmBenchmark'));
const AdminAssignments = lazyRetry(() => import('./pages/admin/Assignments'));
const AdminReports = lazyRetry(() => import('./pages/admin/Reports'));
const AdminAttendance = lazyRetry(() => import('./pages/admin/Attendance'));
const AdminNotifications = lazyRetry(() => import('./pages/admin/Notifications'));
const AdminAIInsights = lazyRetry(() => import('./pages/admin/AIInsights'));
const AdminSettings = lazyRetry(() => import('./pages/admin/Settings'));
const AdminPendingRoles = lazyRetry(() => import('./pages/admin/PendingRoleRequests'));
const AdminSearch = lazyRetry(() => import('./pages/admin/Search'));
const AdminVehicles = lazyRetry(() => import('./pages/admin/Vehicles'));
const AdminTasks = lazyRetry(() => import('./pages/admin/Tasks'));
const AdminDeliveries = lazyRetry(() => import('./pages/admin/Deliveries'));
const DriverDetail = lazyRetry(() => import('./pages/admin/DriverDetail'));
const CustomerDetail = lazyRetry(() => import('./pages/admin/CustomerDetail'));
const AdminChat = lazyRetry(() => import('./pages/admin/Chat'));
const AdminEmergency = lazyRetry(() => import('./pages/admin/Emergency'));

// Driver pages
const DriverDashboard = lazyRetry(() => import('./pages/driver/Dashboard'));
const DriverRoutes = lazyRetry(() => import('./pages/driver/Routes'));
const DriverNavigation = lazyRetry(() => import('./pages/driver/Navigation'));
const DriverDeliveries = lazyRetry(() => import('./pages/driver/Deliveries'));
const DriverLiveGPS = lazyRetry(() => import('./pages/driver/LiveGPS'));
const DriverUploadProof = lazyRetry(() => import('./pages/driver/UploadProof'));
const DriverAttendance = lazyRetry(() => import('./pages/driver/Attendance'));
const DriverHistory = lazyRetry(() => import('./pages/driver/History'));
const DriverNotifications = lazyRetry(() => import('./pages/driver/Notifications'));
const DriverProfile = lazyRetry(() => import('./pages/driver/Profile'));

// Salesman pages
const SalesmanDashboard = lazyRetry(() => import('./pages/salesman/Dashboard'));
const SalesmanCustomers = lazyRetry(() => import('./pages/salesman/Customers'));
const SalesmanRoutesPage = lazyRetry(() => import('./pages/salesman/Routes'));
const SalesmanOrders = lazyRetry(() => import('./pages/salesman/Orders'));
const SalesmanLiveGPS = lazyRetry(() => import('./pages/salesman/LiveGPS'));
const SalesmanNotifications = lazyRetry(() => import('./pages/salesman/Notifications'));
const SalesmanProfile = lazyRetry(() => import('./pages/salesman/Profile'));
const SalesmanChat = lazyRetry(() => import('./pages/salesman/Chat'));
const SalesmanSOS = lazyRetry(() => import('./pages/salesman/SOS'));

// Customer pages
const CustomerDashboard = lazyRetry(() => import('./pages/customer/Dashboard'));
const CustomerETA = lazyRetry(() => import('./pages/customer/ETA'));
const CustomerOrders = lazyRetry(() => import('./pages/customer/Orders'));
const CustomerNotifications = lazyRetry(() => import('./pages/customer/Notifications'));
const CustomerProfile = lazyRetry(() => import('./pages/customer/Profile'));
const CustomerSupport = lazyRetry(() => import('./pages/customer/Support'));
const CustomerMessages = lazyRetry(() => import('./pages/customer/Messages'));

const getDashboardRouteByRole = (role) => {
  switch (role) {
    case 'admin': return '/admin';
    case 'driver': return '/driver';
    case 'salesman': return '/salesman';
    case 'customer': return '/customer';
    default: return '/customer';
  }
};

function RootRedirect() {
  const { isAuthenticated, role, loading } = useAuth();
  if (loading) {
    return <FullScreenLoader />;
  }
  if (isAuthenticated && role) {
    return <Navigate to={getDashboardRouteByRole(role)} replace />;
  }
  return <Navigate to="/login" replace />;
}

function AuthRedirect() {
  const { isAuthenticated, role, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!loading) {
      if (isAuthenticated && role) {
        const dashboardRoute = getDashboardRouteByRole(role);
        if (['/', '/login', '/register'].includes(location.pathname)) {
          navigate(dashboardRoute, { replace: true });
        }
      } else if (!isAuthenticated) {
        if (!['/', '/login', '/register', '/landing', '/forgot-password', '/complete-profile'].includes(location.pathname)) {
          navigate('/login', { replace: true });
        }
      }
    }
  }, [isAuthenticated, role, loading, navigate, location.pathname]);

  return null;
}

export default function App() {
  return (
    <>
      <SplashScreen />
      <Suspense fallback={<FullScreenLoader />}>
        <AuthRedirect />
        <Routes>
        {/* Root redirect */}
        <Route path="/" element={<RootRedirect />} />

        {/* Auth pages (public) */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/complete-profile" element={<CompleteGoogleProfile />} />
        </Route>
        
        {/* Landing (public) */}
        <Route path="/landing" element={<Landing />} />

        {/* 403 Forbidden */}
        <Route path="/403" element={<Unauthorized />} />
        <Route path="/unauthorized" element={<Unauthorized />} />

        {/* Admin routes */}
        <Route path="/admin" element={<RoleProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}><SidebarProvider><SidebarLayout /></SidebarProvider></RoleProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="analytics" element={<AdminAnalytics />} />
          <Route path="salesmen" element={<AdminSalesmen />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="routes" element={<AdminRoutes />} />
          <Route path="benchmark" element={<AdminAlgorithmBenchmark />} />
          <Route path="assignments" element={<AdminAssignments />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="attendance" element={<AdminAttendance />} />
          <Route path="notifications" element={<AdminNotifications />} />
          <Route path="ai-insights" element={<AdminAIInsights />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="search" element={<AdminSearch />} />
          <Route path="vehicles" element={<AdminVehicles />} />
          <Route path="tasks" element={<AdminTasks />} />
          <Route path="deliveries" element={<AdminDeliveries />} />
          <Route path="chat" element={<AdminChat />} />
          <Route path="emergency" element={<AdminEmergency />} />
          <Route path="drivers/:driverId" element={<DriverDetail />} />
          <Route path="customers/:customerId" element={<CustomerDetail />} />
        </Route>

        {/* Driver routes */}
        <Route path="/driver" element={<RoleProtectedRoute allowedRoles={[USER_ROLES.DRIVER, USER_ROLES.SALESMAN, USER_ROLES.ADMIN]}><SidebarProvider><SidebarLayout /></SidebarProvider></RoleProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DriverDashboard />} />
          <Route path="routes" element={<DriverRoutes />} />
          <Route path="navigation" element={<DriverNavigation />} />
          <Route path="deliveries" element={<DriverDeliveries />} />
          <Route path="live-gps" element={<DriverLiveGPS />} />
          <Route path="proof" element={<DriverUploadProof />} />
          <Route path="attendance" element={<DriverAttendance />} />
          <Route path="history" element={<DriverHistory />} />
          <Route path="notifications" element={<DriverNotifications />} />
          <Route path="profile" element={<DriverProfile />} />
        </Route>

        {/* Customer routes */}
        <Route path="/customer" element={<RoleProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.ADMIN]}><SidebarProvider><SidebarLayout /></SidebarProvider></RoleProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<CustomerDashboard />} />
          <Route path="eta" element={<CustomerETA />} />
          <Route path="orders" element={<CustomerOrders />} />
          <Route path="notifications" element={<CustomerNotifications />} />
          <Route path="chat" element={<CustomerMessages />} />
          <Route path="profile" element={<CustomerProfile />} />
          <Route path="support" element={<CustomerSupport />} />
        </Route>

        {/* Salesman routes */}
        <Route path="/salesman" element={<RoleProtectedRoute allowedRoles={[USER_ROLES.SALESMAN, USER_ROLES.ADMIN]}><SidebarProvider><SidebarLayout /></SidebarProvider></RoleProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<SalesmanDashboard />} />
          <Route path="customers" element={<SalesmanCustomers />} />
          <Route path="routes" element={<SalesmanRoutesPage />} />
          <Route path="orders" element={<SalesmanOrders />} />
          <Route path="notifications" element={<SalesmanNotifications />} />
          <Route path="live-gps" element={<SalesmanLiveGPS />} />
          <Route path="chat" element={<SalesmanChat />} />
          <Route path="sos" element={<SalesmanSOS />} />
          <Route path="profile" element={<SalesmanProfile />} />
        </Route>

        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
    </>
  );
}