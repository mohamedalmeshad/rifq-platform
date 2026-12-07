import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_HOME_PATHS } from '../utils/formatters';
import rifqLogo from '../assets/rifq_logo.svg';

const FullScreenLoader = () => (
  <div className="min-h-screen w-full bg-[#F7F9F8] flex flex-col items-center justify-center gap-4">
    <div className="w-16 h-16 rounded-2xl bg-white border border-[#E6ECEA] shadow-card p-2.5 flex items-center justify-center animate-pulse">
      <img src={rifqLogo} alt="شعار منصة رفق" className="w-full h-full object-contain" />
    </div>
    <p className="text-sm font-medium text-slate-600">جارٍ التحقق من الجلسة...</p>
  </div>
);

export const ProtectedRoute = () => {
  const { isAuthenticated, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return <FullScreenLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};

export const RoleRoute = ({ allowedRoles = [], children }) => {
  const { user, isInitializing } = useAuth();

  if (isInitializing) {
    return <FullScreenLoader />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    const fallback = ROLE_HOME_PATHS[user.role] || '/login';
    return <Navigate to={fallback} replace />;
  }

  return children || <Outlet />;
};

export const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated, isInitializing, homePath } = useAuth();

  if (isInitializing) {
    return <FullScreenLoader />;
  }

  if (isAuthenticated) {
    return <Navigate to={homePath} replace />;
  }

  return children || <Outlet />;
};

export const RoleHomeRedirect = () => {
  const { isAuthenticated, isInitializing, homePath } = useAuth();

  if (isInitializing) {
    return <FullScreenLoader />;
  }

  return <Navigate to={isAuthenticated ? homePath : '/login'} replace />;
};
