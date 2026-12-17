USE [DB_PRO_QUESERA_BASE];
GO

-- 1. ESTADOS DE LECHE
IF NOT EXISTS (SELECT 1 FROM dbo.TB_ESTADOS_LECHE WHERE Codigo = 'OPTIMA')
    INSERT INTO dbo.TB_ESTADOS_LECHE (Codigo, Nombre, Color) VALUES
    ('OPTIMA', 'Leche Óptima', '#059669'),
    ('NO_OPTIMA', 'Leche No Óptima', '#d97706'),
    ('ACIDA', 'Leche Ácida / Rechazada', '#dc2626');
GO

-- 2. EMPRESAS (TENANTS)
IF NOT EXISTS (SELECT 1 FROM dbo.TB_EMPRESAS WHERE Codigo = 'EMP-CAMPOVERDE')
BEGIN
    INSERT INTO dbo.TB_EMPRESAS (Codigo, Nombre, Rif, Direccion, Telefono, ColorPrimario)
    VALUES
    ('EMP-CAMPOVERDE', 'Lácteos Campo Verde', 'J-40123456-7', 'Zona Industrial Sur, Planta 1', '+58 414-5550101', '#059669'),
    ('EMP-PRADERA', 'Quesera La Pradera', 'J-40987654-3', 'Carretera Nacional Km 14', '+58 412-5550202', '#2563eb');
END
GO

DECLARE @Emp1 INT = (SELECT Id FROM dbo.TB_EMPRESAS WHERE Codigo = 'EMP-CAMPOVERDE');
DECLARE @Emp2 INT = (SELECT Id FROM dbo.TB_EMPRESAS WHERE Codigo = 'EMP-PRADERA');

-- 3. PERMISOS BASE (RBAC)
IF NOT EXISTS (SELECT 1 FROM dbo.TB_PERMISOS)
BEGIN
    INSERT INTO dbo.TB_PERMISOS (Modulo, Accion, Codigo, Descripcion) VALUES
    ('DASHBOARD', 'VER', 'DASHBOARD.VER', 'Ver tablero general'),
    ('ANALISIS', 'VER', 'ANALISIS.VER', 'Ver análisis de leche'),
    ('ANALISIS', 'CREAR', 'ANALISIS.CREAR', 'Registrar análisis de leche'),
    ('ANALISIS', 'EDITAR', 'ANALISIS.EDITAR', 'Editar análisis de leche'),
    ('ANALISIS', 'ELIMINAR', 'ANALISIS.ELIMINAR', 'Eliminar análisis de leche'),
    ('PARAMETROS', 'VER', 'PARAMETROS.VER', 'Ver parámetros de leche'),
    ('PARAMETROS', 'EDITAR', 'PARAMETROS.EDITAR', 'Configurar parámetros de leche'),
    ('PRODUCCION', 'VER', 'PRODUCCION.VER', 'Ver lotes de producción'),
    ('PRODUCCION', 'CREAR', 'PRODUCCION.CREAR', 'Crear lotes de producción'),
    ('PRODUCCION', 'APROBAR', 'PRODUCCION.APROBAR', 'Aprobar lotes e inventario'),
    ('INVENTARIO', 'VER', 'INVENTARIO.VER', 'Ver inventario y kardex'),
    ('INVENTARIO', 'EDITAR', 'INVENTARIO.EDITAR', 'Gestionar inventario e insumos'),
    ('CATALOGOS', 'VER', 'CATALOGOS.VER', 'Ver rutas, productos, insumos y clientes'),
    ('CATALOGOS', 'EDITAR', 'CATALOGOS.EDITAR', 'Crear/editar catálogos'),
    ('VENTAS', 'VER', 'VENTAS.VER', 'Ver ventas y despachos'),
    ('VENTAS', 'CREAR', 'VENTAS.CREAR', 'Registrar ventas y despachos'),
    ('COSTOS', 'VER', 'COSTOS.VER', 'Ver costos y rentabilidad'),
    ('SEGURIDAD', 'VER', 'SEGURIDAD.VER', 'Ver usuarios, roles y empresas'),
    ('SEGURIDAD', 'EDITAR', 'SEGURIDAD.EDITAR', 'Administrar seguridad y permisos');
END

-- 4. ROLES POR EMPRESA
IF NOT EXISTS (SELECT 1 FROM dbo.TB_ROLES WHERE EmpresaId = @Emp1 AND Codigo = 'SUPERADMIN')
BEGIN
    INSERT INTO dbo.TB_ROLES (EmpresaId, Codigo, Nombre, Descripcion) VALUES
    (@Emp1, 'SUPERADMIN', 'Super Administrador', 'Acceso total multiempresa'),
    (@Emp1, 'ADMIN', 'Administrador Planta', 'Gestión completa de la quesera'),
    (@Emp1, 'CALIDAD', 'Analista de Calidad', 'Recepción y laboratorio de leche'),
    (@Emp1, 'PRODUCCION', 'Jefe de Producción', 'Lotes, recetas e inventario'),
    (@Emp1, 'VENTAS', 'Ventas y Despachos', 'Clientes y facturación'),
    (@Emp2, 'ADMIN', 'Administrador Planta', 'Gestión completa de la quesera'),
    (@Emp2, 'PRODUCCION', 'Jefe de Producción', 'Lotes, recetas e inventario');
END

DECLARE @RolSuper INT = (SELECT Id FROM dbo.TB_ROLES WHERE EmpresaId = @Emp1 AND Codigo = 'SUPERADMIN');
DECLARE @RolAdmin1 INT = (SELECT Id FROM dbo.TB_ROLES WHERE EmpresaId = @Emp1 AND Codigo = 'ADMIN');
DECLARE @RolAdmin2 INT = (SELECT Id FROM dbo.TB_ROLES WHERE EmpresaId = @Emp2 AND Codigo = 'ADMIN');

-- Asignar todos los permisos a SUPERADMIN y ADMIN
INSERT INTO dbo.TB_ROL_PERMISOS (RolId, PermisoId)
SELECT r.Id, p.Id
FROM dbo.TB_ROLES r
CROSS JOIN dbo.TB_PERMISOS p
WHERE r.Codigo IN ('SUPERADMIN', 'ADMIN')
  AND NOT EXISTS (SELECT 1 FROM dbo.TB_ROL_PERMISOS rp WHERE rp.RolId = r.Id AND rp.PermisoId = p.Id);

-- 5. USUARIOS INICIALES (Password será inicializado/verificado por API con BCrypt: Admin123*)
IF NOT EXISTS (SELECT 1 FROM dbo.TB_USUARIOS WHERE Email = 'admin@quesera.com')
BEGIN
    INSERT INTO dbo.TB_USUARIOS (EmpresaId, RolId, Nombre, Email, PasswordHash, EsSuperAdmin, Activo) VALUES
    (@Emp1, @RolSuper, 'Administrador General', 'admin@quesera.com', 'SEED_PENDING_BCRYPT:Admin123*', 1, 1),
    (@Emp1, @RolAdmin1, 'Carlos Mendoza', 'planta@campoverde.com', 'SEED_PENDING_BCRYPT:Admin123*', 0, 1),
    (@Emp2, @RolAdmin2, 'María Rojas', 'admin@lapradera.com', 'SEED_PENDING_BCRYPT:Admin123*', 0, 1);
END

DECLARE @UserAdmin INT = (SELECT Id FROM dbo.TB_USUARIOS WHERE Email = 'admin@quesera.com');

-- 6. PARÁMETROS DE LECHE ESTÁNDAR
IF NOT EXISTS (SELECT 1 FROM dbo.TB_PARAMETROS_LECHE WHERE EmpresaId = @Emp1)
BEGIN
    INSERT INTO dbo.TB_PARAMETROS_LECHE (
        EmpresaId, Nombre, EsPrincipal,
        AcidezMin, AcidezMax, GrasaMin, GrasaMax, SolidosMin, SolidosMax,
        DensidadMin, DensidadMax, LactosaMin, LactosaMax, TemperaturaMin, TemperaturaMax,
        PuntoCongelacionMin, PuntoCongelacionMax, CloruroMin, CloruroMax,
        ProteinaMin, ProteinaMax, AguaAdicionadaMin, AguaAdicionadaMax,
        KiloMin, KiloMax, UsuarioId
    ) VALUES
    (@Emp1, 'Estándar Quesería Campo Verde', 1, 14, 18, 3.2, 4.8, 8.2, 9.5, 1.028, 1.033, 4.3, 5.2, 4, 10, -0.560, -0.515, 0.08, 0.14, 3.0, 3.8, 0, 0.5, 7.5, 9.5, @UserAdmin),
    (@Emp2, 'Estándar La Pradera', 1, 14, 18, 3.2, 4.8, 8.2, 9.5, 1.028, 1.033, 4.3, 5.2, 4, 10, -0.560, -0.515, 0.08, 0.14, 3.0, 3.8, 0, 0.5, 7.5, 9.5, @UserAdmin);
END

-- 7. RUTAS
IF NOT EXISTS (SELECT 1 FROM dbo.TB_RUTAS WHERE EmpresaId = @Emp1)
BEGIN
    INSERT INTO dbo.TB_RUTAS (EmpresaId, Codigo, Nombre, ChoferHabitual, Zona) VALUES
    (@Emp1, 'RUT-01', 'Ruta Norte - El Vigía', 'José Ramírez', 'Zona Norte'),
    (@Emp1, 'RUT-02', 'Ruta Sur - Santa Bárbara', 'Luis Paredes', 'Zona Sur'),
    (@Emp1, 'RUT-03', 'Ruta Este - Caja Seca', 'Pedro Morales', 'Zona Este'),
    (@Emp2, 'RUT-01', 'Ruta Valle Alto', 'Andrés Silva', 'Valle Alto');
END

-- 8. PRODUCTOS
IF NOT EXISTS (SELECT 1 FROM dbo.TB_PRODUCTOS WHERE EmpresaId = @Emp1)
BEGIN
    INSERT INTO dbo.TB_PRODUCTOS (EmpresaId, Codigo, Nombre, Categoria, UnidadMedida, LitrosPorUnidadEsperado, PrecioVentaUSD, StockMinimo) VALUES
    (@Emp1, 'PRD-001', 'Queso Blanco Duro', 'Quesos Frescos', 'Kg', 8.50, 6.20, 50),
    (@Emp1, 'PRD-002', 'Queso Semiduro Paisa', 'Quesos Frescos', 'Kg', 8.00, 6.80, 40),
    (@Emp1, 'PRD-003', 'Queso Mozzarella', 'Pasta Hilada', 'Kg', 9.20, 7.90, 30),
    (@Emp1, 'PRD-004', 'Queso Guayanés', 'Pasta Hilada', 'Kg', 7.80, 7.20, 25),
    (@Emp1, 'PRD-005', 'Requesón / Ricotta', 'Subproductos', 'Kg', 12.00, 3.80, 20),
    (@Emp2, 'PRD-001', 'Queso Llanero Artesanal', 'Quesos Frescos', 'Kg', 8.30, 6.00, 30);
END

-- 9. INSUMOS
IF NOT EXISTS (SELECT 1 FROM dbo.TB_INSUMOS WHERE EmpresaId = @Emp1)
BEGIN
    INSERT INTO dbo.TB_INSUMOS (EmpresaId, Codigo, Nombre, UnidadMedida, StockActual, StockMinimo, CostoUnitarioUSD) VALUES
    (@Emp1, 'INS-001', 'Cuajo Líquido Enzimático', 'Lt', 45.000, 10.000, 18.5000),
    (@Emp1, 'INS-002', 'Sal Refinada Industrial', 'Kg', 320.000, 50.000, 0.4500),
    (@Emp1, 'INS-003', 'Cloruro de Calcio', 'Kg', 28.000, 8.000, 3.2000),
    (@Emp1, 'INS-004', 'Bolsas Empaque al Vacío 1Kg', 'Und', 1500.000, 300.000, 0.1200),
    (@Emp1, 'INS-005', 'Cultivo Láctico Mesófilo', 'Gr', 450.000, 100.000, 0.3500),
    (@Emp2, 'INS-001', 'Cuajo Líquido', 'Lt', 20.000, 5.000, 18.0000);
END

-- 10. RECETAS (INSUMOS POR PRODUCTO)
DECLARE @Prod1 INT = (SELECT Id FROM dbo.TB_PRODUCTOS WHERE EmpresaId = @Emp1 AND Codigo = 'PRD-001');
DECLARE @Prod2 INT = (SELECT Id FROM dbo.TB_PRODUCTOS WHERE EmpresaId = @Emp1 AND Codigo = 'PRD-002');
DECLARE @Prod3 INT = (SELECT Id FROM dbo.TB_PRODUCTOS WHERE EmpresaId = @Emp1 AND Codigo = 'PRD-003');
DECLARE @InsCuajo INT = (SELECT Id FROM dbo.TB_INSUMOS WHERE EmpresaId = @Emp1 AND Codigo = 'INS-001');
DECLARE @InsSal INT = (SELECT Id FROM dbo.TB_INSUMOS WHERE EmpresaId = @Emp1 AND Codigo = 'INS-002');
DECLARE @InsCloruro INT = (SELECT Id FROM dbo.TB_INSUMOS WHERE EmpresaId = @Emp1 AND Codigo = 'INS-003');
DECLARE @InsBolsa INT = (SELECT Id FROM dbo.TB_INSUMOS WHERE EmpresaId = @Emp1 AND Codigo = 'INS-004');

IF NOT EXISTS (SELECT 1 FROM dbo.TB_INSUMOS_POR_PRODUCTO WHERE EmpresaId = @Emp1)
BEGIN
    INSERT INTO dbo.TB_INSUMOS_POR_PRODUCTO (EmpresaId, ProductoId, InsumoId, CantidadPorUnidad) VALUES
    (@Emp1, @Prod1, @InsCuajo, 0.0080),
    (@Emp1, @Prod1, @InsSal, 0.0350),
    (@Emp1, @Prod1, @InsCloruro, 0.0020),
    (@Emp1, @Prod1, @InsBolsa, 1.0000),
    (@Emp1, @Prod2, @InsCuajo, 0.0085),
    (@Emp1, @Prod2, @InsSal, 0.0280),
    (@Emp1, @Prod2, @InsBolsa, 1.0000),
    (@Emp1, @Prod3, @InsCuajo, 0.0100),
    (@Emp1, @Prod3, @InsSal, 0.0200),
    (@Emp1, @Prod3, @InsBolsa, 1.0000);
END

-- 11. CLIENTES
IF NOT EXISTS (SELECT 1 FROM dbo.TB_CLIENTES WHERE EmpresaId = @Emp1)
BEGIN
    INSERT INTO dbo.TB_CLIENTES (EmpresaId, Codigo, Nombre, RifDocumento, Telefono, Direccion, TipoCliente) VALUES
    (@Emp1, 'CLI-001', 'Distribuidora El Mercadito C.A.', 'J-31223344-5', '+58 414-2223344', 'Av. Bolívar, Centro', 'Mayorista'),
    (@Emp1, 'CLI-002', 'Supermercados La Estrella', 'J-30998877-1', '+58 424-8887766', 'CC Metropolitano Local 12', 'Cadena Retail'),
    (@Emp1, 'CLI-003', 'Charcutería Don Pedro', 'V-14556677-0', '+58 412-5556677', 'Calle 8 con Av. 4', 'Minorista');
END

-- 12. ANÁLISIS DE LECHE, LOTES, INVENTARIO Y VENTAS DEMO (EMP-1)
DECLARE @Ruta1 INT = (SELECT Id FROM dbo.TB_RUTAS WHERE EmpresaId = @Emp1 AND Codigo = 'RUT-01');
DECLARE @Ruta2 INT = (SELECT Id FROM dbo.TB_RUTAS WHERE EmpresaId = @Emp1 AND Codigo = 'RUT-02');
DECLARE @EstOptima INT = (SELECT Id FROM dbo.TB_ESTADOS_LECHE WHERE Codigo = 'OPTIMA');
DECLARE @EstNoOptima INT = (SELECT Id FROM dbo.TB_ESTADOS_LECHE WHERE Codigo = 'NO_OPTIMA');

IF NOT EXISTS (SELECT 1 FROM dbo.TB_ANALISIS_LECHE WHERE EmpresaId = @Emp1)
BEGIN
    INSERT INTO dbo.TB_ANALISIS_LECHE (
        EmpresaId, CodigoRecepcion, Fecha, RutaId, Chofer, Litros, LitrosDisponibles, CostoLitroUSD,
        Acidez, Alcohol, Rezazurina, Grasa, Solidos, Densidad, Lactosa, Temperatura,
        PuntoCongelacion, Cloruro, Proteina, AguaAdicionada, SolidosTotales, EstadoLecheId, Observaciones, UsuarioId
    ) VALUES
    (@Emp1, 'REC-2026-001', DATEADD(DAY, -2, SYSDATETIME()), @Ruta1, 'José Ramírez', 2550, 850, 0.44, 15.5, 'Negativo', 'Azul (Grado 1)', 3.85, 8.70, 1.0310, 4.65, 6.2, -0.535, 0.10, 3.35, 0.0, 12.55, @EstOptima, 'Leche fría de excelente calidad', @UserAdmin),
    (@Emp1, 'REC-2026-002', DATEADD(DAY, -1, SYSDATETIME()), @Ruta2, 'Luis Paredes', 1800, 1000, 0.43, 16.2, 'Negativo', 'Azul (Grado 1)', 3.60, 8.50, 1.0305, 4.55, 7.1, -0.530, 0.11, 3.22, 0.0, 12.10, @EstOptima, 'Recepción normal turno mañana', @UserAdmin),
    (@Emp1, 'REC-2026-003', SYSDATETIME(), @Ruta1, 'José Ramírez', 950, 950, 0.38, 19.4, 'Leve', 'Lila (Grado 2)', 3.10, 8.05, 1.0275, 4.20, 11.8, -0.505, 0.15, 2.95, 1.2, 11.15, @EstNoOptima, 'Acidez elevada, destinar a subproductos o pasteurización inmediata', @UserAdmin);

    DECLARE @Ana1 INT = (SELECT Id FROM dbo.TB_ANALISIS_LECHE WHERE EmpresaId = @Emp1 AND CodigoRecepcion = 'REC-2026-001');
    DECLARE @Ana2 INT = (SELECT Id FROM dbo.TB_ANALISIS_LECHE WHERE EmpresaId = @Emp1 AND CodigoRecepcion = 'REC-2026-002');

    INSERT INTO dbo.TB_LOTES_PRODUCCION (
        EmpresaId, CodigoLote, FechaProduccion, FechaVencimiento, AnalisisLecheId, ProductoId, EstadoLecheId,
        LitrosUsados, KgEstimados, KgReales, RendimientoReal, MermaKg, Estado,
        CostoLecheUSD, CostoInsumosUSD, CostoManoObraUSD, CostoOtrosUSD, CostoTotalUSD, CostoPorKgUSD,
        Observaciones, UsuarioCreacionId, UsuarioAprobacionId, FechaAprobacion
    ) VALUES
    (@Emp1, 'LOT-2026-0001', DATEADD(DAY, -2, SYSDATETIME()), DATEADD(DAY, 28, SYSDATETIME()), @Ana1, @Prod1, @EstOptima,
        1700, 200.00, 204.50, 8.313, -4.50, 'APROBADO',
        748.00, 58.65, 65.00, 22.00, 893.65, 4.3699,
        'Excelente rendimiento en tina 1', @UserAdmin, @UserAdmin, DATEADD(DAY, -1, SYSDATETIME())),
    (@Emp1, 'LOT-2026-0002', DATEADD(DAY, -1, SYSDATETIME()), DATEADD(DAY, 29, SYSDATETIME()), @Ana2, @Prod2, @EstOptima,
        800, 100.00, 96.00, 8.333, 4.00, 'PENDIENTE_APROBACION',
        344.00, 29.10, 40.00, 15.00, 428.10, 4.4594,
        'Pendiente pesaje final de cava', @UserAdmin, NULL, NULL);

    DECLARE @Lote1 INT = (SELECT Id FROM dbo.TB_LOTES_PRODUCCION WHERE EmpresaId = @Emp1 AND CodigoLote = 'LOT-2026-0001');
    DECLARE @Lote2 INT = (SELECT Id FROM dbo.TB_LOTES_PRODUCCION WHERE EmpresaId = @Emp1 AND CodigoLote = 'LOT-2026-0002');

    INSERT INTO dbo.TB_INVENTARIO_PRODUCTO (
        EmpresaId, LoteId, ProductoId, EstadoLecheId, CantidadEstimada, CantidadReal, StockDisponible,
        Aprobado, Contabilizado, UsuarioCreacionId, UsuarioAprobacionId, FechaAprobacion
    ) VALUES
    (@Emp1, @Lote1, @Prod1, @EstOptima, 200.00, 204.50, 124.50, 1, 1, @UserAdmin, @UserAdmin, DATEADD(DAY, -1, SYSDATETIME())),
    (@Emp1, @Lote2, @Prod2, @EstOptima, 100.00, 96.00, 96.00, 0, 0, @UserAdmin, NULL, NULL);

    DECLARE @Cli1 INT = (SELECT Id FROM dbo.TB_CLIENTES WHERE EmpresaId = @Emp1 AND Codigo = 'CLI-001');
    INSERT INTO dbo.TB_VENTAS_DESPACHOS (
        EmpresaId, NumeroFactura, Fecha, ClienteId, Estado, TotalKg, TotalUSD, TotalCostoUSD, MargenBrutoUSD, Observaciones, UsuarioId
    ) VALUES
    (@Emp1, 'FAC-2026-0001', DATEADD(HOUR, -12, SYSDATETIME()), @Cli1, 'PAGADO', 80.00, 496.00, 349.59, 146.41, 'Despacho cava refrigerada #2', @UserAdmin);

    DECLARE @Venta1 INT = SCOPE_IDENTITY();
    INSERT INTO dbo.TB_VENTAS_DETALLE (VentaId, ProductoId, LoteId, CantidadKg, PrecioUnitarioUSD, SubtotalUSD, CostoUnitarioUSD) VALUES
    (@Venta1, @Prod1, @Lote1, 80.00, 6.20, 496.00, 4.3699);
END
GO
