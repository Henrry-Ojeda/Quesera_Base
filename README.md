# Quesera_Base (QueseraPro ERP)

Plataforma SaaS multi-tenant para la gestión integral de plantas queseras, inspirada en el dominio funcional de `CAMPO_VERDE` y la arquitectura moderna de `TrazaLac_Base`.

## Stack Tecnológico
- **Base de Datos:** SQL Server (`DB_PRO_QUESERA_BASE`)
- **Backend:** .NET 8 Web API + Dapper + BCrypt + JWT + RBAC Dinámico (`Backend/Quesera.sln`)
- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS v4 + TanStack Query + Zustand + Chart.js (`Frontend-React/`)

## Arranque Rápido Local
1. **Backend API (puerto `5190`):**
   ```powershell
   cd Backend\src\Quesera.API
   dotnet run
   ```
2. **Frontend Web (puerto `3005`):**
   ```powershell
   cd Frontend-React
   npm run dev
   ```
3. Abrir `http://localhost:3005` e iniciar sesión con:
   - **SuperAdmin:** `admin@quesera.com` / `Admin123*`
