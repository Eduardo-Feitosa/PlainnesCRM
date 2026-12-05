import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) =>
{
  const { autenticado, usuario, carregando } = useAuth();
  const location = useLocation();

  if (carregando)
  {
    return null;
  }

  if (!autenticado)
  {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (usuario?.role === 'admin' && location.pathname !== '/configuracoes')
  {
    return <Navigate to="/admin/usuarios" replace />;
  }

  return <>{children}</>;
};

export default PrivateRoute;
