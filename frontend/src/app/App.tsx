import { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ApiError } from '../shared/api/client';
import { LoadingBlock, ToastProvider } from '../shared/ui';
import { AuthProvider } from '../features/auth/AuthContext';
import { RedirectIfAuthenticated, RequireAuth, RequireRole } from '../features/auth/guards';
import { ErrorBoundary } from './ErrorBoundary';
import { AppLayout, PublicLayout } from './layouts';
import { ThemeProvider } from './theme';

// Carga perezosa por pantalla: el sitio público no descarga el código del panel (ni viceversa).
const HomePage = lazy(() => import('../features/publico/HomePage'));
const DetailPage = lazy(() => import('../features/publico/DetailPage'));
const LoginPage = lazy(() => import('../features/auth/LoginPage'));
const NotFoundPage = lazy(() => import('./NotFoundPage'));
const DashboardPage = lazy(() => import('../features/panel/DashboardPage'));
const SalidasPage = lazy(() => import('../features/salidas/SalidasPage'));
const SalidaFormPage = lazy(() => import('../features/salidas/SalidaFormPage'));
const SalidaDetailPage = lazy(() => import('../features/salidas/SalidaDetailPage'));
const RevisionPage = lazy(() => import('../features/salidas/RevisionPage'));
const CuerposPage = lazy(() => import('../features/cuerpos/CuerposPage'));
const CuerpoFormPage = lazy(() => import('../features/cuerpos/CuerpoFormPage'));
const LocalidadesPage = lazy(() => import('../features/localidades/LocalidadesPage'));
const UsuariosPage = lazy(() => import('../features/usuarios/UsuariosPage'));
const ReportesPage = lazy(() => import('../features/reportes/ReportesPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      refetchOnWindowFocus: false,
      // Los errores 4xx son definitivos (permiso, no existe, datos inválidos): reintentar no ayuda.
      retry: (intentos, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && intentos < 2,
    },
  },
});

const admin = (elemento: React.ReactNode) => <RequireRole roles={['ADMIN']}>{elemento}</RequireRole>;

export function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <BrowserRouter>
              <AuthProvider>
                <Suspense fallback={<LoadingBlock />}>
                  <Routes>
                    {/* Sitio público */}
                    <Route element={<PublicLayout />}>
                      <Route index element={<HomePage />} />
                      <Route path="cuerpos-agua/:id" element={<DetailPage />} />
                    </Route>

                    <Route path="login" element={<RedirectIfAuthenticated><LoginPage /></RedirectIfAuthenticated>} />

                    {/* Panel privado */}
                    <Route path="panel" element={<RequireAuth />}>
                      <Route element={<AppLayout />}>
                        <Route index element={<DashboardPage />} />
                        <Route path="salidas" element={<SalidasPage />} />
                        <Route path="salidas/nueva" element={admin(<SalidaFormPage />)} />
                        <Route path="salidas/:id" element={<SalidaDetailPage />} />
                        <Route path="salidas/:id/editar" element={admin(<SalidaFormPage />)} />
                        <Route path="revision" element={admin(<RevisionPage />)} />
                        <Route path="cuerpos-agua" element={admin(<CuerposPage />)} />
                        <Route path="cuerpos-agua/nuevo" element={admin(<CuerpoFormPage />)} />
                        <Route path="cuerpos-agua/:id" element={admin(<CuerpoFormPage />)} />
                        <Route path="localidades" element={admin(<LocalidadesPage />)} />
                        <Route path="usuarios" element={admin(<UsuariosPage />)} />
                        <Route path="reportes" element={admin(<ReportesPage />)} />
                        <Route path="*" element={<NotFoundPage />} />
                      </Route>
                    </Route>

                    <Route path="*" element={<PublicLayout />}>
                      <Route path="*" element={<NotFoundPage />} />
                    </Route>
                  </Routes>
                </Suspense>
              </AuthProvider>
            </BrowserRouter>
          </ToastProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
