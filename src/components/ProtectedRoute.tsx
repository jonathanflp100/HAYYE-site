import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { HayyeLogo } from './BotanicalDecors';

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-dvh w-full bg-[#EFE7D8] flex justify-center">
        <div className="w-full max-w-[480px] min-h-dvh bg-[#FBF8F2] flex flex-col items-center justify-center p-8">
          <HayyeLogo size="md" />
          <div className="mt-5 w-36 h-1 rounded-full bg-[#F6EFE3] overflow-hidden">
            <div className="h-full w-1/2 bg-[#C9A35A] rounded-full animate-pulse" />
          </div>
          <p className="text-xs text-[#163A2B]/60 mt-3">Preparando seu ambiente...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/boas-vindas" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};
