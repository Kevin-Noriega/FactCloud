import { Routes, Route } from "react-router-dom";
import { useAuth } from "./hooks/useAuth";
import { SignalRProvider } from "./contexts/SignalRContext";
import ScrollToHash from "./components/ScrollToHash";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "bootstrap/dist/css/bootstrap.min.css";
import "./index.css";

import MainLayout from "./layouts/MainLayout";
import AdminLayout from "./layouts/AdminLayout";
import AuthLayout from "./layouts/Auth";
import PublicLayout from "./layouts/PublicLayout";
import RegisterLayout from "./layouts/registerLayout";
import { AdminRoute } from "./components/AdminRoute";
import { PosRoutes } from "./routes/PosRoutes";

// Admin pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsuarios from "./pages/admin/AdminUsuarios";
import AdminClientes from "./pages/admin/AdminClientes";
import AdminFacturas from "./pages/admin/AdminFacturas";
import AdminProductos from "./pages/admin/AdminProductos";
import AdminConfiguracion from "./pages/admin/AdminConfiguracion";
import AdminPlanes from "./pages/admin/AdminPlanes";
import AdminAuditoria from "./pages/admin/AdminAuditoria";
import AdminSuscripciones from "./pages/admin/AdminSuscripciones";
import FacturaDocumento from "./components/factura/FacturaDocumento";
import Home from "./pages/Home";
import Planes from "./pages/PlanesPage";
import SobreNosotros from "./pages/SobreNosotros";
import ComoFunciona from "./pages/ComoFunciona";
import DIAN from "./pages/DIAN";
import Soporte from "./pages/Soporte";
import Login from "./pages/Login";
import PSEResultado from "./pages/PSEResultado";
import Registro from "./pages/Registro";
import Dashboard from "./pages/Dashboard";
import Clientes from "./pages/Clientes";
import Productos from "./components/ProductosServicios/Productos";
import Facturas from "./components/ventas/documentosVenta/Facturas";
import FacturaDetalle from "./components/ventas/documentosVenta/FacturaDetalle";
import NuevaFactura from "./pages/NuevaFactura";
import NuevoDocumentoSoporte from "./pages/NuevoDocumentoSoporte";
import NuevaNotaCredito from "./pages/NuevaNotaCredito";
import NuevaNotaDedito from "./pages/NuevaNotaDebito";
import Ventas from "./pages/Ventas";
import ComprasGastos from "./pages/ComprasGastos";
import DocumentoSoporte from "./components/comprasGastos/DocumentoSoporte";
import Reportes from "./pages/Reportes";
import Perfil from "./pages/Perfil";
import NuevoProducto_Servicio from "./pages/NuevoProducto_Servicio";
import ImportarProductosExcel from "./components/ProductosServicios/ImportarProductoExcel";
import Tienda from "./pages/Tienda";
import Checkout from "./pages/Checkout";
import { ProtectedLayout } from "./components/ProtectedLayout";
import HabilitacionDian from "./components/dashboard/Habilitacion/HabilitacionDian";
import NuevoClienteEmpresa from "./components/Clientes/NuevoClienteEmpresa";
import HabilitacionDSE from "./components/dashboard/Habilitacion/HabilitacionDSE";
import ReportsDashboard from "./features/reports/pages/ReportsDashboard";
import VentasPorClientePage from "./features/reports/pages/VentasPorClientePage";
import VentasPorVendedorPage from "./features/reports/pages/VentasPorVendedorPage";
import VentasPorProductoPage from "./features/reports/pages/VentasPorProductoPage";
import ComparativoVentasMesPage from "./features/reports/pages/ComparativoVentasMesPage";
import HabilitacionFacturacionFE from "./components/dashboard/Habilitacion/HabilitacionFacturacionFE";
import Impuestos from "./pages/Impuestos";
import PerfilCliente from "./pages/PerfilCliente";
import CuentasContables from "./pages/CuentasContables";
import NominaElectronica from "./pages/NominaElectronica";
import PosLogin from "./pages/pos/PosLogin";
const NotFound = () => (
  <div className="text-center py-5">
    <h1 className="display-1 text-danger">404</h1>
    <p className="lead">Página no encontrada.</p>
    <a href="/" className="btn btn-primary mt-3">
      Volver al Inicio
    </a>
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 5 * 60 * 1000, retry: 2 },
  },
});

function App() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          backgroundColor: "#f8f9fa",
        }}
      >
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Verificando sesión...</span>
        </div>
        <p style={{ marginTop: "1rem", color: "#6c757d" }}>
          Restaurando sesión...
        </p>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <SignalRProvider>
        <ScrollToHash />
        <Routes>
          {/* Rutas Públicas */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/planes" element={<Planes />} />
            <Route path="/sobreNosotros" element={<SobreNosotros />} />
            <Route path="/comoFunciona" element={<ComoFunciona />} />
            <Route path="/dian" element={<DIAN />} />
            <Route path="/soporte" element={<Soporte />} />
          </Route>
          {/* Rutas de Autenticación (redirige si ya logueado?) */}
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<Login />} />
          </Route>
          {/* Rutas de Registro/Checkout */}
          <Route element={<RegisterLayout />}>
            <Route path="/registro" element={<Registro />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/pse/resultado" element={<PSEResultado />} />
          </Route>
          {/* Rutas Protegidas */}
          <Route element={<ProtectedLayout />}>
            <Route element={<MainLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/clientes" element={<Clientes />} />
              <Route
                path="/nuevo-cliente"
                element={<NuevoClienteEmpresa />}
              />{" "}
              {/* Corregido path */}
              <Route path="/productos" element={<Productos />} />
              <Route
                path="/crearProducto"
                element={<NuevoProducto_Servicio />}
              />
              <Route
                path="/crearProducto/editar/:id"
                element={<NuevoProducto_Servicio />}
              />
              <Route
                path="/productos/importar-excel"
                element={<ImportarProductosExcel />}
              />
              <Route path="/ventas" element={<Ventas />} />
              <Route path="/nueva-factura" element={<NuevaFactura />} />
              <Route path="/facturas/:id" element={<FacturaDocumento />} />
              <Route
                path="/nuevo-documento-soporte"
                element={<NuevoDocumentoSoporte />}
              />
              <Route
                path="/nueva-nota-credito"
                element={<NuevaNotaCredito />}
              />
              <Route path="/nueva-nota-debito" element={<NuevaNotaDedito />} />
              <Route path="/habilitacion-dian" element={<HabilitacionDian />} />
              <Route path="/habilitacionDSE" element={<HabilitacionDSE />} />
              <Route
                path="/habilitacion-dian/factura-electronica"
                element={<HabilitacionFacturacionFE />}
              />
              <Route
                path="/habilitacion-dian/habilitacionDSE"
                element={<HabilitacionDSE />}
              />
              <Route
                path="/habilitacion-dian/documento-soporte"
                element={<HabilitacionDSE />}
              />
              <Route path="/compras-gastos" element={<ComprasGastos />} />
              <Route path="/nomina" element={<NominaElectronica />} />
              <Route path="/facturas" element={<Facturas />} />
              {/* <Route path="/facturas/:id" element={<FacturaDetalle />} /> */}
              <Route path="/documentoSoporte" element={<DocumentoSoporte />} />
              <Route path="/reportes" element={<ReportsDashboard />} />
              <Route
                path="/reportes/ventas-cliente"
                element={<VentasPorClientePage />}
              />
              <Route
                path="/reportes/ventas-vendedor"
                element={<VentasPorVendedorPage />}
              />
              <Route
                path="/reportes/ventas-producto"
                element={<VentasPorProductoPage />}
              />
              <Route
                path="/reportes/comparativo-mensual"
                element={<ComparativoVentasMesPage />}
              />
              {/* Fallbacks for unfinished reports */}
              <Route
                path="/reportes/ventas-cliente-producto"
                element={<ReportsDashboard />}
              />
              <Route
                path="/reportes/ventas-vendedor-producto"
                element={<ReportsDashboard />}
              />
              <Route path="/perfil" element={<Perfil />} />
              <Route path="/tienda" element={<Tienda />} />
              <Route path="/tienda/:categoria" element={<Tienda />} />
              <Route path="/impuestos" element={<Impuestos />} />
              <Route path="/perfil-cliente/:id" element={<PerfilCliente />} />
              <Route path="/cuentas-contables" element={<CuentasContables />} />
            </Route>
          </Route>
          {/* Ruta POS */}
          <Route path="/pos-login" element={<PosLogin />} />
          <Route element={<ProtectedLayout />}>
            <Route path="/pos/*" element={<PosRoutes />} />
          </Route>
          {/* ── Rutas Administrador ── */}
          <Route element={<AdminRoute />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/usuarios" element={<AdminUsuarios />} />
              <Route path="/admin/clientes" element={<AdminClientes />} />
              <Route path="/admin/facturas" element={<AdminFacturas />} />
              <Route path="/admin/productos" element={<AdminProductos />} />
              <Route path="/admin/planes" element={<AdminPlanes />} />
              <Route
                path="/admin/suscripciones"
                element={<AdminSuscripciones />}
              />
              <Route path="/admin/auditoria" element={<AdminAuditoria />} />
              <Route
                path="/admin/configuracion"
                element={<AdminConfiguracion />}
              />
            </Route>
          </Route>
          {/* 404 Global */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </SignalRProvider>
    </QueryClientProvider>
  );
}

export default App;
