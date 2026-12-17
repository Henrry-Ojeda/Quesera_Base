# PLAN.md — Quesera_Base (ERP Multi-Tenant de Producción Quesera)

- **Ruta del proyecto:** `C:\Users\Usuario\source\repos\Quesera_Base`
- **Base funcional original:** `C:\Users\Usuario\source\repos\PROYECTO EN CORE\CAMPO_VERDE` (intacto como referencia)
- **Referencia arquitectónica y visual:** `C:\Users\Usuario\source\repos\TrazaLac_Base`
- **Base de datos SQL Server:** `DB_PRO_QUESERA_BASE` en instancia local `Server=.` (`MSSQLSERVER`)

## Decisiones de Arquitectura y Reglas Permanentes
1. **Multi-Tenant SaaS con aislamiento por `EmpresaId`:** Todas las tablas de negocio incluyen `EmpresaId` (`TB_EMPRESAS`). El contexto de tenant se resuelve por JWT (`empresa_id`) y header `X-Tenant-Id` (para usuarios `EsSuperAdmin`).
2. **Seguridad y RBAC Dinámico:** Contraseñas con **BCrypt** (`BCrypt.Net-Next`), autenticación **JWT**, y atributo `[RequirePermission("MODULO.ACCION")]` respaldado por `TB_ROLES`, `TB_PERMISOS` y `TB_ROL_PERMISOS`.
3. **Cero secretos en `appsettings.json`:** Cadena de conexión y clave JWT solo en `appsettings.Development.json` (local) o variables de entorno (`DB_PRO_QUESERA_BASE`, `JWT_KEY`).
4. **Motor de cálculos puro (`Quesera.Core`):** `RendimientoYCostosCalculator.cs` centraliza la evaluación fisicoquímica de leche y el cálculo de rendimiento real (`Lt/Kg`), mermas y costo unitario por Kg.
5. **Frontend moderno estilo TrazaLac:** React 19 + TypeScript + Vite + Tailwind CSS v4 + TanStack Query + Zustand + Chart.js + XLSX, con Sidebar colapsable, selector de Tenant para SuperAdmin, tema Claro/Oscuro, `<DataTable />` con exportación Excel y `<SearchableSelect />`.

## Puertos, Servicios y Comandos Clave
- **SQL Server:** `Server=.;Database=DB_PRO_QUESERA_BASE;Integrated Security=True;TrustServerCertificate=True`
  - Scripts SQL: `Database/01_Schema_DB_PRO_QUESERA_BASE.sql` y `Database/02_Seed_DatosIniciales.sql`
- **Backend API (.NET 8):** `http://localhost:5190` (Swagger en `/swagger`, Health en `/api/health`)
  - Compilar: `cd Backend; dotnet build Quesera.sln`
  - Ejecutar: `cd Backend\src\Quesera.API; dotnet run`
- **Frontend Web (React/Vite):** `http://localhost:3005` (proxy `/api` -> `http://localhost:5190`)
  - Instalar: `cd Frontend-React; npm install`
  - Desarrollo: `cd Frontend-React; npm run dev`
  - Build: `cd Frontend-React; npm run build`

## Credenciales Demo Iniciales (Semilla)
- **SuperAdmin (Multiempresa):** `admin@quesera.com` / `Admin123*`
- **Admin Planta (Campo Verde):** `planta@campoverde.com` / `Admin123*`
- **Admin Planta (La Pradera):** `admin@lapradera.com` / `Admin123*`

## Estado Actual
- ✅ Base de datos `DB_PRO_QUESERA_BASE` creada y poblada con 2 empresas demo (`EMP-CAMPOVERDE`, `EMP-PRADERA`), catálogos, recetas, análisis de leche, lotes, inventario y ventas.
- ✅ Backend `.NET 8` (`Quesera.Core`, `Quesera.Infrastructure`, `Quesera.API`) compilado con 0 errores y 0 advertencias.
- ✅ Frontend `React + TypeScript + Tailwind v4` con 12 vistas operativas (Login, Dashboard, Análisis de Leche, Parámetros de Leche, Producción y Lotes, Inventario y Kardex, Productos y Recetas, Insumos, Rutas, Ventas/Despachos/Clientes, Costos y Rentabilidad, Seguridad/RBAC/Tenants).
- ✅ **Auditoría Global de Seguridad 7 Pilares (`2026-12-16`):** Verificados `0` secretos en frontend, BCrypt + auto-upgrade, CORS estricto por `Cors:AllowedOrigins` y RBAC dinámico; agregados **Rate Limiting por IP** en `/api/auth/login` (`15 req/min` → `429`) y **cabeceras HTTP de seguridad** completas (`nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`) en `Backend/src/Quesera.API/Program.cs`.
- ⏳ Pendiente: Pruebas unitarias xUnit en `Backend/tests`, despliegue en VPS/Vercel cuando el usuario lo solicite, e integración de reportes PDF/impresión de guías de despacho.
