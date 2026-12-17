import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { useAuthStore } from './store/authStore';
import { AppLayout } from './layout/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { AnalisisLechePage } from './pages/AnalisisLechePage';
import { ParametrosLechePage } from './pages/ParametrosLechePage';
import { ProduccionLotesPage } from './pages/ProduccionLotesPage';
import { InventarioPage } from './pages/InventarioPage';
import { ProductosRecetasPage } from './pages/ProductosRecetasPage';
import { InsumosPage } from './pages/InsumosPage';
import { RutasPage } from './pages/RutasPage';
import { VentasDespachosPage } from './pages/VentasDespachosPage';
import { CostosRentabilidadPage } from './pages/CostosRentabilidadPage';
import { SeguridadPage } from './pages/SeguridadPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster richColors position="top-right" />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="analisis-leche" element={<AnalisisLechePage />} />
            <Route path="parametros" element={<ParametrosLechePage />} />
            <Route path="produccion" element={<ProduccionLotesPage />} />
            <Route path="inventario" element={<InventarioPage />} />
            <Route path="productos" element={<ProductosRecetasPage />} />
            <Route path="insumos" element={<InsumosPage />} />
            <Route path="rutas" element={<RutasPage />} />
            <Route path="ventas" element={<VentasDespachosPage />} />
            <Route path="costos" element={<CostosRentabilidadPage />} />
            <Route path="seguridad" element={<SeguridadPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
