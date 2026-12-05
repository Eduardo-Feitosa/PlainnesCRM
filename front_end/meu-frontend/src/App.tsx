import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { DataRefreshProvider } from './contexts/DataRefreshContext';
import PrivateRoute from './components/PrivateRoute';
import AdminRoute from './components/AdminRoute';
import AppLayout from './components/layout/AppLayout';
import CarregandoRota from './components/ui/CarregandoRota';
import './App.css';

const PaginaPrincipal = lazy(() => import('./pages/PaginaPrincipal'));
const Login = lazy(() => import('./pages/Login'));
const Cadastro = lazy(() => import('./pages/Cadastro'));
const RecuperacaoSenha = lazy(() => import('./pages/RecuperacaoSenha'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Clientes = lazy(() => import('./pages/Clientes'));
const Produtos = lazy(() => import('./pages/Produtos'));
const Vendas = lazy(() => import('./pages/Vendas'));
const Relatorios = lazy(() => import('./pages/Relatorios'));
const Tarefas = lazy(() => import('./pages/Tarefas'));
const Equipes = lazy(() => import('./pages/Equipes'));
const Colaboradores = lazy(() => import('./pages/Colaboradores'));
const Configuracoes = lazy(() => import('./pages/Configuracoes'));

const AdminLayout = lazy(() => import('./components/layout/AdminLayout'));
const AdminUsuarios = lazy(() => import('./pages/admin/AdminUsuarios'));
const AdminBloqueios = lazy(() => import('./pages/admin/AdminBloqueios'));
const AdminNotificacoes = lazy(() => import('./pages/admin/AdminNotificacoes'));

function App() {
  return (
    <AuthProvider>
      <DataRefreshProvider>
        <BrowserRouter>
          <Suspense fallback={<CarregandoRota />}>
            <Routes>
              <Route path="/" element={<PaginaPrincipal />} />

              <Route path="/login" element={<Login />} />
              <Route path="/cadastro" element={<Cadastro />} />
              <Route path="/RecuperarSenha" element={<RecuperacaoSenha />} />

              <Route
                element={
                  <PrivateRoute>
                    <AppLayout />
                  </PrivateRoute>
                }
              >
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/clientes" element={<Clientes />} />
                <Route path="/produtos" element={<Produtos />} />
                <Route path="/vendas" element={<Vendas />} />
                <Route path="/tarefas" element={<Tarefas />} />
                <Route path="/equipes" element={<Equipes />} />
                <Route path="/colaboradores" element={<Colaboradores />} />
                <Route path="/relatorios" element={<Relatorios />} />
                <Route path="/configuracoes" element={<Configuracoes />} />
              </Route>

              <Route
                element={
                  <AdminRoute>
                    <AdminLayout />
                  </AdminRoute>
                }
              >
                <Route path="/admin" element={<Navigate to="/admin/usuarios" replace />} />
                <Route path="/admin/usuarios" element={<AdminUsuarios />} />
                <Route path="/admin/bloqueios" element={<AdminBloqueios />} />
                <Route path="/admin/notificacoes" element={<AdminNotificacoes />} />
              </Route>

              <Route path="*" element={<h1 style={{ padding: '2rem', fontFamily: 'Inter, sans-serif' }}>Página não encontrada</h1>} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </DataRefreshProvider>
    </AuthProvider>
  );
}
export default App;
