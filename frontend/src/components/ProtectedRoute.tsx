import React from 'react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { Loader2, ShieldAlert } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: UserRole;
  onNavigateLogin?: () => void;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredRole,
  onNavigateLogin,
}) => {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-[#0b1220]">
        <div className="surya-clay-surface flex flex-col items-center px-8 py-6">
          <Loader2 className="h-8 w-8 animate-spin text-[#0891b2]" strokeWidth={1.5} />
          <p className="mt-3 text-sm font-medium text-slate-600">Verifying authorization...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    if (onNavigateLogin) {
      onNavigateLogin();
      return null;
    }
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
        <div className="surya-clay-surface max-w-md p-8">
          <ShieldAlert className="mx-auto mb-3 h-11 w-11 text-[#d97706]" strokeWidth={1.5} />
          <h2 className="font-display text-xl font-bold text-[#0b1220]">Authentication Required</h2>
          <p className="mt-2 text-sm text-slate-600">
            You must be signed in to access the SURYA Operations Platform.
          </p>
        </div>
      </div>
    );
  }

  if (requiredRole) {
    const roleHierarchy: Record<UserRole, number> = {
      admin: 3,
      operator: 2,
      viewer: 1,
    };

    const userLevel = roleHierarchy[user.role] ?? 0;
    const requiredLevel = roleHierarchy[requiredRole] ?? 1;

    if (userLevel < requiredLevel) {
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
          <div className="surya-clay-surface max-w-md p-8">
            <ShieldAlert className="mx-auto mb-3 h-11 w-11 text-[#e11d48]" strokeWidth={1.5} />
            <h2 className="font-display text-xl font-bold text-[#0b1220]">Access Restricted</h2>
            <p className="mt-2 text-sm text-slate-600">
              This view requires <strong>{requiredRole.toUpperCase()}</strong> privileges. Your
              current role is <strong>{user.role.toUpperCase()}</strong>.
            </p>
          </div>
        </div>
      );
    }
  }

  return <>{children}</>;
};
