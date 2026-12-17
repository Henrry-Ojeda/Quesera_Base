using Dapper;
using Quesera.Core.DTOs;
using Quesera.Infrastructure.Data;

namespace Quesera.Infrastructure.Repositories;

public class CatalogosRepository
{
    private readonly IDbConnectionFactory _db;

    public CatalogosRepository(IDbConnectionFactory db) => _db = db;

    public async Task<List<EstadoLecheDto>> GetEstadosLecheAsync()
    {
        using var conn = _db.CreateConnection();
        return (await conn.QueryAsync<EstadoLecheDto>("SELECT Id, Codigo, Nombre, Color FROM dbo.TB_ESTADOS_LECHE ORDER BY Id")).ToList();
    }

    // ==================== RUTAS ====================
    public async Task<List<RutaDto>> GetRutasAsync(int empresaId)
    {
        using var conn = _db.CreateConnection();
        return (await conn.QueryAsync<RutaDto>(
            "SELECT Id, EmpresaId, Codigo, Nombre, ChoferHabitual, Zona, Activo FROM dbo.TB_RUTAS WHERE EmpresaId = @EmpresaId ORDER BY Nombre",
            new { EmpresaId = empresaId })).ToList();
    }

    public async Task<int> SaveRutaAsync(int empresaId, int? id, RutaSaveDto dto)
    {
        using var conn = _db.CreateConnection();
        if (id.HasValue && id.Value > 0)
        {
            await conn.ExecuteAsync(@"
                UPDATE dbo.TB_RUTAS SET Codigo = @Codigo, Nombre = @Nombre, ChoferHabitual = @ChoferHabitual, Zona = @Zona, Activo = @Activo
                WHERE Id = @Id AND EmpresaId = @EmpresaId",
                new { Id = id.Value, EmpresaId = empresaId, dto.Codigo, dto.Nombre, dto.ChoferHabitual, dto.Zona, dto.Activo });
            return id.Value;
        }
        return await conn.ExecuteScalarAsync<int>(@"
            INSERT INTO dbo.TB_RUTAS (EmpresaId, Codigo, Nombre, ChoferHabitual, Zona, Activo)
            OUTPUT INSERTED.Id
            VALUES (@EmpresaId, @Codigo, @Nombre, @ChoferHabitual, @Zona, @Activo)",
            new { EmpresaId = empresaId, dto.Codigo, dto.Nombre, dto.ChoferHabitual, dto.Zona, dto.Activo });
    }

    // ==================== PRODUCTOS ====================
    public async Task<List<ProductoDto>> GetProductosAsync(int empresaId)
    {
        using var conn = _db.CreateConnection();
        return (await conn.QueryAsync<ProductoDto>(@"
            SELECT p.Id, p.EmpresaId, p.Codigo, p.Nombre, p.Categoria, p.UnidadMedida,
                   p.LitrosPorUnidadEsperado, p.PrecioVentaUSD, p.StockMinimo, p.Activo,
                   ISNULL((SELECT SUM(i.StockDisponible) FROM dbo.TB_INVENTARIO_PRODUCTO i WHERE i.ProductoId = p.Id AND i.EmpresaId = p.EmpresaId AND i.Aprobado = 1 AND i.Activo = 1), 0) AS StockActual
            FROM dbo.TB_PRODUCTOS p
            WHERE p.EmpresaId = @EmpresaId
            ORDER BY p.Nombre", new { EmpresaId = empresaId })).ToList();
    }

    public async Task<int> SaveProductoAsync(int empresaId, int? id, ProductoSaveDto dto)
    {
        using var conn = _db.CreateConnection();
        if (id.HasValue && id.Value > 0)
        {
            await conn.ExecuteAsync(@"
                UPDATE dbo.TB_PRODUCTOS
                SET Codigo = @Codigo, Nombre = @Nombre, Categoria = @Categoria, UnidadMedida = @UnidadMedida,
                    LitrosPorUnidadEsperado = @LitrosPorUnidadEsperado, PrecioVentaUSD = @PrecioVentaUSD,
                    StockMinimo = @StockMinimo, Activo = @Activo
                WHERE Id = @Id AND EmpresaId = @EmpresaId",
                new { Id = id.Value, EmpresaId = empresaId, dto.Codigo, dto.Nombre, dto.Categoria, dto.UnidadMedida, dto.LitrosPorUnidadEsperado, dto.PrecioVentaUSD, dto.StockMinimo, dto.Activo });
            return id.Value;
        }
        return await conn.ExecuteScalarAsync<int>(@"
            INSERT INTO dbo.TB_PRODUCTOS (EmpresaId, Codigo, Nombre, Categoria, UnidadMedida, LitrosPorUnidadEsperado, PrecioVentaUSD, StockMinimo, Activo)
            OUTPUT INSERTED.Id
            VALUES (@EmpresaId, @Codigo, @Nombre, @Categoria, @UnidadMedida, @LitrosPorUnidadEsperado, @PrecioVentaUSD, @StockMinimo, @Activo)",
            new { EmpresaId = empresaId, dto.Codigo, dto.Nombre, dto.Categoria, dto.UnidadMedida, dto.LitrosPorUnidadEsperado, dto.PrecioVentaUSD, dto.StockMinimo, dto.Activo });
    }

    // ==================== INSUMOS ====================
    public async Task<List<InsumoDto>> GetInsumosAsync(int empresaId)
    {
        using var conn = _db.CreateConnection();
        return (await conn.QueryAsync<InsumoDto>(
            "SELECT Id, EmpresaId, Codigo, Nombre, UnidadMedida, StockActual, StockMinimo, CostoUnitarioUSD, Activo FROM dbo.TB_INSUMOS WHERE EmpresaId = @EmpresaId ORDER BY Nombre",
            new { EmpresaId = empresaId })).ToList();
    }

    public async Task<int> SaveInsumoAsync(int empresaId, int? id, InsumoSaveDto dto)
    {
        using var conn = _db.CreateConnection();
        if (id.HasValue && id.Value > 0)
        {
            await conn.ExecuteAsync(@"
                UPDATE dbo.TB_INSUMOS
                SET Codigo = @Codigo, Nombre = @Nombre, UnidadMedida = @UnidadMedida,
                    StockActual = @StockActual, StockMinimo = @StockMinimo, CostoUnitarioUSD = @CostoUnitarioUSD, Activo = @Activo
                WHERE Id = @Id AND EmpresaId = @EmpresaId",
                new { Id = id.Value, EmpresaId = empresaId, dto.Codigo, dto.Nombre, dto.UnidadMedida, dto.StockActual, dto.StockMinimo, dto.CostoUnitarioUSD, dto.Activo });
            return id.Value;
        }
        return await conn.ExecuteScalarAsync<int>(@"
            INSERT INTO dbo.TB_INSUMOS (EmpresaId, Codigo, Nombre, UnidadMedida, StockActual, StockMinimo, CostoUnitarioUSD, Activo)
            OUTPUT INSERTED.Id
            VALUES (@EmpresaId, @Codigo, @Nombre, @UnidadMedida, @StockActual, @StockMinimo, @CostoUnitarioUSD, @Activo)",
            new { EmpresaId = empresaId, dto.Codigo, dto.Nombre, dto.UnidadMedida, dto.StockActual, dto.StockMinimo, dto.CostoUnitarioUSD, dto.Activo });
    }

    public async Task RegistrarMovimientoInsumoAsync(int empresaId, int? usuarioId, MovimientoInsumoDto dto)
    {
        using var conn = _db.CreateConnection();
        conn.Open();
        using var tx = conn.BeginTransaction();

        var insumo = await conn.QueryFirstOrDefaultAsync<InsumoDto>(
            "SELECT Id, EmpresaId, Codigo, Nombre, UnidadMedida, StockActual, StockMinimo, CostoUnitarioUSD, Activo FROM dbo.TB_INSUMOS WHERE Id = @Id AND EmpresaId = @EmpresaId",
            new { Id = dto.InsumoId, EmpresaId = empresaId }, tx);
        if (insumo == null) throw new InvalidOperationException("Insumo no encontrado.");

        var costoUnit = dto.CostoUnitarioUSD ?? insumo.CostoUnitarioUSD;
        var delta = dto.TipoMovimiento.Equals("ENTRADA", StringComparison.OrdinalIgnoreCase)
            ? Math.Abs(dto.Cantidad)
            : dto.TipoMovimiento.Equals("SALIDA", StringComparison.OrdinalIgnoreCase)
                ? -Math.Abs(dto.Cantidad)
                : dto.Cantidad;

        await conn.ExecuteAsync(
            "UPDATE dbo.TB_INSUMOS SET StockActual = StockActual + @Delta, CostoUnitarioUSD = @CostoUnit WHERE Id = @Id",
            new { Delta = delta, CostoUnit = costoUnit, Id = dto.InsumoId }, tx);

        await conn.ExecuteAsync(@"
            INSERT INTO dbo.TB_HISTORIAL_INSUMOS (EmpresaId, InsumoId, TipoMovimiento, Cantidad, CostoUnitarioUSD, CostoTotalUSD, Observaciones, UsuarioId)
            VALUES (@EmpresaId, @InsumoId, @TipoMovimiento, @Cantidad, @CostoUnit, @CostoTotal, @Observaciones, @UsuarioId)",
            new
            {
                EmpresaId = empresaId,
                dto.InsumoId,
                dto.TipoMovimiento,
                Cantidad = delta,
                CostoUnit = costoUnit,
                CostoTotal = Math.Round(Math.Abs(delta) * costoUnit, 2),
                dto.Observaciones,
                UsuarioId = usuarioId
            }, tx);

        tx.Commit();
    }

    // ==================== RECETAS ====================
    public async Task<List<RecetaItemDto>> GetRecetaProductoAsync(int empresaId, int productoId)
    {
        using var conn = _db.CreateConnection();
        return (await conn.QueryAsync<RecetaItemDto>(@"
            SELECT r.Id, r.ProductoId, r.InsumoId, i.Codigo AS InsumoCodigo, i.Nombre AS InsumoNombre,
                   i.UnidadMedida, i.CostoUnitarioUSD, r.CantidadPorUnidad
            FROM dbo.TB_INSUMOS_POR_PRODUCTO r
            INNER JOIN dbo.TB_INSUMOS i ON i.Id = r.InsumoId
            WHERE r.EmpresaId = @EmpresaId AND r.ProductoId = @ProductoId
            ORDER BY i.Nombre", new { EmpresaId = empresaId, ProductoId = productoId })).ToList();
    }

    public async Task SaveRecetaItemAsync(int empresaId, RecetaSaveDto dto)
    {
        using var conn = _db.CreateConnection();
        await conn.ExecuteAsync(@"
            IF EXISTS (SELECT 1 FROM dbo.TB_INSUMOS_POR_PRODUCTO WHERE EmpresaId = @EmpresaId AND ProductoId = @ProductoId AND InsumoId = @InsumoId)
                UPDATE dbo.TB_INSUMOS_POR_PRODUCTO SET CantidadPorUnidad = @CantidadPorUnidad
                WHERE EmpresaId = @EmpresaId AND ProductoId = @ProductoId AND InsumoId = @InsumoId
            ELSE
                INSERT INTO dbo.TB_INSUMOS_POR_PRODUCTO (EmpresaId, ProductoId, InsumoId, CantidadPorUnidad)
                VALUES (@EmpresaId, @ProductoId, @InsumoId, @CantidadPorUnidad)",
            new { EmpresaId = empresaId, dto.ProductoId, dto.InsumoId, dto.CantidadPorUnidad });
    }

    public async Task DeleteRecetaItemAsync(int empresaId, int id)
    {
        using var conn = _db.CreateConnection();
        await conn.ExecuteAsync("DELETE FROM dbo.TB_INSUMOS_POR_PRODUCTO WHERE Id = @Id AND EmpresaId = @EmpresaId", new { Id = id, EmpresaId = empresaId });
    }

    // ==================== PARÁMETROS DE LECHE ====================
    public async Task<ParametroLecheDto?> GetParametroPrincipalAsync(int empresaId)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryFirstOrDefaultAsync<ParametroLecheDto>(@"
            SELECT TOP 1 Id, EmpresaId, Nombre, EsPrincipal,
                AcidezMin, AcidezMax, AlcoholMin, AlcoholMax, RezazurinaMin, RezazurinaMax,
                GrasaMin, GrasaMax, SolidosMin, SolidosMax, DensidadMin, DensidadMax,
                LactosaMin, LactosaMax, TemperaturaMin, TemperaturaMax,
                PuntoCongelacionMin, PuntoCongelacionMax, CloruroMin, CloruroMax,
                ProteinaMin, ProteinaMax, AguaAdicionadaMin, AguaAdicionadaMax, KiloMin, KiloMax
            FROM dbo.TB_PARAMETROS_LECHE
            WHERE EmpresaId = @EmpresaId
            ORDER BY EsPrincipal DESC, Id DESC", new { EmpresaId = empresaId });
    }

    public async Task SaveParametroLecheAsync(int empresaId, int? usuarioId, ParametroLecheDto dto)
    {
        using var conn = _db.CreateConnection();
        if (dto.Id > 0)
        {
            await conn.ExecuteAsync(@"
                UPDATE dbo.TB_PARAMETROS_LECHE SET
                    Nombre = @Nombre,
                    AcidezMin = @AcidezMin, AcidezMax = @AcidezMax,
                    AlcoholMin = @AlcoholMin, AlcoholMax = @AlcoholMax,
                    RezazurinaMin = @RezazurinaMin, RezazurinaMax = @RezazurinaMax,
                    GrasaMin = @GrasaMin, GrasaMax = @GrasaMax,
                    SolidosMin = @SolidosMin, SolidosMax = @SolidosMax,
                    DensidadMin = @DensidadMin, DensidadMax = @DensidadMax,
                    LactosaMin = @LactosaMin, LactosaMax = @LactosaMax,
                    TemperaturaMin = @TemperaturaMin, TemperaturaMax = @TemperaturaMax,
                    PuntoCongelacionMin = @PuntoCongelacionMin, PuntoCongelacionMax = @PuntoCongelacionMax,
                    CloruroMin = @CloruroMin, CloruroMax = @CloruroMax,
                    ProteinaMin = @ProteinaMin, ProteinaMax = @ProteinaMax,
                    AguaAdicionadaMin = @AguaAdicionadaMin, AguaAdicionadaMax = @AguaAdicionadaMax,
                    KiloMin = @KiloMin, KiloMax = @KiloMax,
                    UsuarioId = @UsuarioId, FechaActualizacion = SYSDATETIME()
                WHERE Id = @Id AND EmpresaId = @EmpresaId",
                new
                {
                    dto.Id, EmpresaId = empresaId, dto.Nombre,
                    dto.AcidezMin, dto.AcidezMax, dto.AlcoholMin, dto.AlcoholMax, dto.RezazurinaMin, dto.RezazurinaMax,
                    dto.GrasaMin, dto.GrasaMax, dto.SolidosMin, dto.SolidosMax, dto.DensidadMin, dto.DensidadMax,
                    dto.LactosaMin, dto.LactosaMax, dto.TemperaturaMin, dto.TemperaturaMax,
                    dto.PuntoCongelacionMin, dto.PuntoCongelacionMax, dto.CloruroMin, dto.CloruroMax,
                    dto.ProteinaMin, dto.ProteinaMax, dto.AguaAdicionadaMin, dto.AguaAdicionadaMax,
                    dto.KiloMin, dto.KiloMax, UsuarioId = usuarioId
                });
        }
        else
        {
            await conn.ExecuteAsync(@"
                INSERT INTO dbo.TB_PARAMETROS_LECHE (
                    EmpresaId, Nombre, EsPrincipal,
                    AcidezMin, AcidezMax, AlcoholMin, AlcoholMax, RezazurinaMin, RezazurinaMax,
                    GrasaMin, GrasaMax, SolidosMin, SolidosMax, DensidadMin, DensidadMax,
                    LactosaMin, LactosaMax, TemperaturaMin, TemperaturaMax,
                    PuntoCongelacionMin, PuntoCongelacionMax, CloruroMin, CloruroMax,
                    ProteinaMin, ProteinaMax, AguaAdicionadaMin, AguaAdicionadaMax, KiloMin, KiloMax, UsuarioId
                ) VALUES (
                    @EmpresaId, @Nombre, 1,
                    @AcidezMin, @AcidezMax, @AlcoholMin, @AlcoholMax, @RezazurinaMin, @RezazurinaMax,
                    @GrasaMin, @GrasaMax, @SolidosMin, @SolidosMax, @DensidadMin, @DensidadMax,
                    @LactosaMin, @LactosaMax, @TemperaturaMin, @TemperaturaMax,
                    @PuntoCongelacionMin, @PuntoCongelacionMax, @CloruroMin, @CloruroMax,
                    @ProteinaMin, @ProteinaMax, @AguaAdicionadaMin, @AguaAdicionadaMax, @KiloMin, @KiloMax, @UsuarioId
                )",
                new
                {
                    EmpresaId = empresaId, dto.Nombre,
                    dto.AcidezMin, dto.AcidezMax, dto.AlcoholMin, dto.AlcoholMax, dto.RezazurinaMin, dto.RezazurinaMax,
                    dto.GrasaMin, dto.GrasaMax, dto.SolidosMin, dto.SolidosMax, dto.DensidadMin, dto.DensidadMax,
                    dto.LactosaMin, dto.LactosaMax, dto.TemperaturaMin, dto.TemperaturaMax,
                    dto.PuntoCongelacionMin, dto.PuntoCongelacionMax, dto.CloruroMin, dto.CloruroMax,
                    dto.ProteinaMin, dto.ProteinaMax, dto.AguaAdicionadaMin, dto.AguaAdicionadaMax,
                    dto.KiloMin, dto.KiloMax, UsuarioId = usuarioId
                });
        }
    }

    // ==================== CLIENTES ====================
    public async Task<List<ClienteDto>> GetClientesAsync(int empresaId)
    {
        using var conn = _db.CreateConnection();
        return (await conn.QueryAsync<ClienteDto>(
            "SELECT Id, EmpresaId, Codigo, Nombre, RifDocumento, Telefono, Direccion, TipoCliente, Activo FROM dbo.TB_CLIENTES WHERE EmpresaId = @EmpresaId ORDER BY Nombre",
            new { EmpresaId = empresaId })).ToList();
    }

    public async Task<int> SaveClienteAsync(int empresaId, int? id, ClienteSaveDto dto)
    {
        using var conn = _db.CreateConnection();
        if (id.HasValue && id.Value > 0)
        {
            await conn.ExecuteAsync(@"
                UPDATE dbo.TB_CLIENTES SET Codigo = @Codigo, Nombre = @Nombre, RifDocumento = @RifDocumento,
                    Telefono = @Telefono, Direccion = @Direccion, TipoCliente = @TipoCliente, Activo = @Activo
                WHERE Id = @Id AND EmpresaId = @EmpresaId",
                new { Id = id.Value, EmpresaId = empresaId, dto.Codigo, dto.Nombre, dto.RifDocumento, dto.Telefono, dto.Direccion, dto.TipoCliente, dto.Activo });
            return id.Value;
        }
        return await conn.ExecuteScalarAsync<int>(@"
            INSERT INTO dbo.TB_CLIENTES (EmpresaId, Codigo, Nombre, RifDocumento, Telefono, Direccion, TipoCliente, Activo)
            OUTPUT INSERTED.Id
            VALUES (@EmpresaId, @Codigo, @Nombre, @RifDocumento, @Telefono, @Direccion, @TipoCliente, @Activo)",
            new { EmpresaId = empresaId, dto.Codigo, dto.Nombre, dto.RifDocumento, dto.Telefono, dto.Direccion, dto.TipoCliente, dto.Activo });
    }
}
