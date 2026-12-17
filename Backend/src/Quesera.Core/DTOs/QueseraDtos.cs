namespace Quesera.Core.DTOs;

// ==================== AUTH & TENANTS ====================
public record LoginRequest(string Email, string Password, int? EmpresaId);

public record EmpresaDto(
    int Id, string Codigo, string Nombre, string? Rif, string? Direccion,
    string? Telefono, string ColorPrimario, string? LogoUrl, bool Activo
);

public record EmpresaCreateDto(
    string Codigo, string Nombre, string? Rif, string? Direccion,
    string? Telefono, string ColorPrimario = "#059669", bool Activo = true
);

public record UsuarioSesionDto(
    int Id, int EmpresaId, string EmpresaNombre, string EmpresaCodigo, string ColorPrimario,
    int RolId, string RolCodigo, string RolNombre,
    string Nombre, string Email, bool EsSuperAdmin, List<string> Permisos
);

public record LoginResponse(string Token, UsuarioSesionDto Usuario, List<EmpresaDto> EmpresasDisponibles);

// ==================== CATÁLOGOS ====================
public record EstadoLecheDto(int Id, string Codigo, string Nombre, string Color);

public record RutaDto(int Id, int EmpresaId, string Codigo, string Nombre, string? ChoferHabitual, string? Zona, bool Activo);
public record RutaSaveDto(string Codigo, string Nombre, string? ChoferHabitual, string? Zona, bool Activo = true);

public record ProductoDto(
    int Id, int EmpresaId, string Codigo, string Nombre, string Categoria,
    string UnidadMedida, decimal LitrosPorUnidadEsperado, decimal PrecioVentaUSD,
    decimal StockMinimo, bool Activo, decimal StockActual = 0
);
public record ProductoSaveDto(
    string Codigo, string Nombre, string Categoria, string UnidadMedida,
    decimal LitrosPorUnidadEsperado, decimal PrecioVentaUSD, decimal StockMinimo, bool Activo = true
);

public record InsumoDto(
    int Id, int EmpresaId, string Codigo, string Nombre, string UnidadMedida,
    decimal StockActual, decimal StockMinimo, decimal CostoUnitarioUSD, bool Activo
);
public record InsumoSaveDto(
    string Codigo, string Nombre, string UnidadMedida,
    decimal StockActual, decimal StockMinimo, decimal CostoUnitarioUSD, bool Activo = true
);
public record MovimientoInsumoDto(int InsumoId, string TipoMovimiento, decimal Cantidad, decimal? CostoUnitarioUSD, string? Observaciones);

public record RecetaItemDto(int Id, int ProductoId, int InsumoId, string InsumoCodigo, string InsumoNombre, string UnidadMedida, decimal CostoUnitarioUSD, decimal CantidadPorUnidad);
public record RecetaSaveDto(int ProductoId, int InsumoId, decimal CantidadPorUnidad);

public record ParametroLecheDto(
    int Id, int EmpresaId, string Nombre, bool EsPrincipal,
    decimal? AcidezMin, decimal? AcidezMax,
    decimal? AlcoholMin, decimal? AlcoholMax,
    decimal? RezazurinaMin, decimal? RezazurinaMax,
    decimal? GrasaMin, decimal? GrasaMax,
    decimal? SolidosMin, decimal? SolidosMax,
    decimal? DensidadMin, decimal? DensidadMax,
    decimal? LactosaMin, decimal? LactosaMax,
    decimal? TemperaturaMin, decimal? TemperaturaMax,
    decimal? PuntoCongelacionMin, decimal? PuntoCongelacionMax,
    decimal? CloruroMin, decimal? CloruroMax,
    decimal? ProteinaMin, decimal? ProteinaMax,
    decimal? AguaAdicionadaMin, decimal? AguaAdicionadaMax,
    decimal? KiloMin, decimal? KiloMax
);

public record ClienteDto(int Id, int EmpresaId, string Codigo, string Nombre, string? RifDocumento, string? Telefono, string? Direccion, string TipoCliente, bool Activo);
public record ClienteSaveDto(string Codigo, string Nombre, string? RifDocumento, string? Telefono, string? Direccion, string TipoCliente, bool Activo = true);

// ==================== ANÁLISIS DE LECHE ====================
public record AnalisisLecheDto(
    int Id, int EmpresaId, string CodigoRecepcion, DateTime Fecha,
    int RutaId, string RutaNombre, string? Chofer,
    decimal Litros, decimal LitrosDisponibles, decimal CostoLitroUSD,
    decimal? Acidez, string? Alcohol, string? Rezazurina,
    decimal? Grasa, decimal? Solidos, decimal? Densidad,
    decimal? Lactosa, decimal? Temperatura, decimal? PuntoCongelacion,
    decimal? Cloruro, decimal? Proteina, decimal? AguaAdicionada, decimal? SolidosTotales,
    int EstadoLecheId, string EstadoLecheCodigo, string EstadoLecheNombre, string EstadoLecheColor,
    string? Observaciones, bool Activo
);

public record AnalisisLecheCreateDto(
    DateTime? Fecha, int RutaId, string? Chofer, decimal Litros, decimal CostoLitroUSD,
    decimal? Acidez, string? Alcohol, string? Rezazurina,
    decimal? Grasa, decimal? Solidos, decimal? Densidad,
    decimal? Lactosa, decimal? Temperatura, decimal? PuntoCongelacion,
    decimal? Cloruro, decimal? Proteina, decimal? AguaAdicionada, decimal? SolidosTotales,
    int? EstadoLecheId, string? Observaciones
);

// ==================== PRODUCCIÓN & LOTES ====================
public record LoteProduccionDto(
    int Id, int EmpresaId, string CodigoLote, DateTime FechaProduccion, DateTime? FechaVencimiento,
    int AnalisisLecheId, string CodigoRecepcion, string RutaNombre,
    int ProductoId, string ProductoNombre, string UnidadMedida, decimal PrecioVentaUSD,
    int EstadoLecheId, string EstadoLecheNombre,
    decimal LitrosUsados, decimal KgEstimados, decimal KgReales,
    decimal RendimientoReal, decimal MermaKg, string Estado,
    decimal CostoLecheUSD, decimal CostoInsumosUSD, decimal CostoManoObraUSD,
    decimal CostoOtrosUSD, decimal CostoTotalUSD, decimal CostoPorKgUSD,
    string? Observaciones, DateTime? FechaAprobacion
);

public record LoteCreateDto(
    int AnalisisLecheId, int ProductoId, decimal LitrosUsados,
    DateTime? FechaProduccion, DateTime? FechaVencimiento,
    decimal CostoManoObraUSD, decimal CostoOtrosUSD,
    string? Observaciones
);

public record LoteAprobarDto(decimal KgReales, string? Observaciones);

// ==================== INVENTARIO ====================
public record InventarioProductoDto(
    int Id, int LoteId, string CodigoLote, DateTime FechaProduccion, DateTime? FechaVencimiento,
    int ProductoId, string ProductoCodigo, string ProductoNombre, string UnidadMedida, decimal PrecioVentaUSD,
    string EstadoLecheNombre, decimal CantidadEstimada, decimal CantidadReal, decimal StockDisponible,
    decimal CostoPorKgUSD, bool Aprobado, bool Contabilizado, DateTime FechaCreacion, DateTime? FechaAprobacion
);

public record HistorialInsumoDto(
    int Id, int InsumoId, string InsumoNombre, string UnidadMedida,
    int? LoteId, string? CodigoLote, string TipoMovimiento,
    decimal Cantidad, decimal CostoUnitarioUSD, decimal CostoTotalUSD,
    string? Observaciones, DateTime Fecha
);

// ==================== VENTAS & DESPACHOS ====================
public record VentaDetalleDto(
    int Id, int VentaId, int ProductoId, string ProductoNombre,
    int? LoteId, string? CodigoLote, decimal CantidadKg,
    decimal PrecioUnitarioUSD, decimal SubtotalUSD, decimal CostoUnitarioUSD
);

public record VentaDto(
    int Id, int EmpresaId, string NumeroFactura, DateTime Fecha,
    int ClienteId, string ClienteNombre, string Estado,
    decimal TotalKg, decimal TotalUSD, decimal TotalCostoUSD, decimal MargenBrutoUSD,
    string? Observaciones, List<VentaDetalleDto> Detalles
);

public record VentaItemCreateDto(int ProductoId, int? LoteId, decimal CantidadKg, decimal PrecioUnitarioUSD);
public record VentaCreateDto(int ClienteId, DateTime? Fecha, string Estado, string? Observaciones, List<VentaItemCreateDto> Items);
public record VentaEstadoDto(string Estado);

// ==================== COSTOS & DASHBOARD ====================
public record RentabilidadLoteDto(
    int LoteId, string CodigoLote, DateTime FechaProduccion, string ProductoNombre,
    decimal LitrosUsados, decimal KgReales, decimal RendimientoReal,
    decimal CostoLecheUSD, decimal CostoInsumosUSD, decimal CostoManoObraUSD, decimal CostoOtrosUSD,
    decimal CostoTotalUSD, decimal CostoPorKgUSD, decimal PrecioVentaUSD,
    decimal IngresoPotencialUSD, decimal MargenEstimadoUSD, decimal MargenPorcentaje
);

public record DashboardResumenDto(
    decimal LitrosRecibidosMes,
    decimal LitrosDisponiblesPlanta,
    decimal LitrosOptimosMes,
    decimal LitrosNoOptimosMes,
    decimal KgProducidosMes,
    decimal RendimientoPromedioLtPorKg,
    decimal StockTerminadoTotalKg,
    int LotesPendientesAprobacion,
    int InsumosStockBajo,
    decimal VentasMesUSD,
    decimal CostoProduccionMesUSD,
    decimal MargenBrutoMesUSD,
    List<DashboardSerieProductoDto> ProduccionPorProducto,
    List<DashboardAlertaDto> Alertas
);

public record DashboardSerieProductoDto(string Producto, decimal KgProducidos, decimal LitrosUsados, decimal Rendimiento);
public record DashboardAlertaDto(string Tipo, string Titulo, string Detalle);

// ==================== SEGURIDAD ====================
public record UsuarioListDto(int Id, int EmpresaId, string EmpresaNombre, int RolId, string RolCodigo, string RolNombre, string Nombre, string Email, bool EsSuperAdmin, bool Activo, DateTime? UltimoAcceso);
public record UsuarioCreateDto(int EmpresaId, int RolId, string Nombre, string Email, string Password, bool EsSuperAdmin = false, bool Activo = true);
public record UsuarioUpdateDto(int RolId, string Nombre, string? Password, bool Activo);
public record RolDto(int Id, int EmpresaId, string Codigo, string Nombre, string? Descripcion, bool Activo, List<int> PermisoIds);
public record PermisoDto(int Id, string Modulo, string Accion, string Codigo, string? Descripcion);
public record TogglePermisoDto(int RolId, int PermisoId, bool Asignar);
