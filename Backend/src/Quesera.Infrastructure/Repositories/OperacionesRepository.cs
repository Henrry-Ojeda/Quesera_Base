using Dapper;
using Quesera.Core.DTOs;
using Quesera.Core.Services;
using Quesera.Infrastructure.Data;

namespace Quesera.Infrastructure.Repositories;

public class OperacionesRepository
{
    private readonly IDbConnectionFactory _db;
    private readonly CatalogosRepository _catalogos;

    public OperacionesRepository(IDbConnectionFactory db, CatalogosRepository catalogos)
    {
        _db = db;
        _catalogos = catalogos;
    }

    // ==================== ANÁLISIS DE LECHE ====================
    public async Task<List<AnalisisLecheDto>> GetAnalisisLecheAsync(int empresaId, bool soloDisponibles = false)
    {
        using var conn = _db.CreateConnection();
        var whereDisp = soloDisponibles ? "AND a.LitrosDisponibles > 0" : "";
        return (await conn.QueryAsync<AnalisisLecheDto>($@"
            SELECT a.Id, a.EmpresaId, a.CodigoRecepcion, a.Fecha,
                   a.RutaId, r.Nombre AS RutaNombre, a.Chofer,
                   a.Litros, a.LitrosDisponibles, a.CostoLitroUSD,
                   a.Acidez, a.Alcohol, a.Rezazurina, a.Grasa, a.Solidos, a.Densidad,
                   a.Lactosa, a.Temperatura, a.PuntoCongelacion, a.Cloruro, a.Proteina,
                   a.AguaAdicionada, a.SolidosTotales,
                   a.EstadoLecheId, e.Codigo AS EstadoLecheCodigo, e.Nombre AS EstadoLecheNombre, e.Color AS EstadoLecheColor,
                   a.Observaciones, a.Activo
            FROM dbo.TB_ANALISIS_LECHE a
            INNER JOIN dbo.TB_RUTAS r ON r.Id = a.RutaId
            INNER JOIN dbo.TB_ESTADOS_LECHE e ON e.Id = a.EstadoLecheId
            WHERE a.EmpresaId = @EmpresaId AND a.Activo = 1 {whereDisp}
            ORDER BY a.Fecha DESC, a.Id DESC", new { EmpresaId = empresaId })).ToList();
    }

    public async Task<(int Id, string CodigoRecepcion, EvaluacionLecheResult Evaluacion)> CrearAnalisisLecheAsync(
        int empresaId, int? usuarioId, AnalisisLecheCreateDto dto)
    {
        var param = await _catalogos.GetParametroPrincipalAsync(empresaId);
        var eval = RendimientoYCostosCalculator.EvaluarCalidadLeche(dto, param);

        using var conn = _db.CreateConnection();
        int estadoLecheId;
        if (dto.EstadoLecheId.HasValue && dto.EstadoLecheId.Value > 0)
        {
            estadoLecheId = dto.EstadoLecheId.Value;
        }
        else
        {
            estadoLecheId = await conn.ExecuteScalarAsync<int>(
                "SELECT TOP 1 Id FROM dbo.TB_ESTADOS_LECHE WHERE Codigo = @Codigo", new { Codigo = eval.EstadoCodigo });
        }

        var seq = await conn.ExecuteScalarAsync<int>(
            "SELECT COUNT(1) + 1 FROM dbo.TB_ANALISIS_LECHE WHERE EmpresaId = @EmpresaId", new { EmpresaId = empresaId });
        var codigo = $"REC-{DateTime.Now:yyyy}-{seq:0000}";

        var id = await conn.ExecuteScalarAsync<int>(@"
            INSERT INTO dbo.TB_ANALISIS_LECHE (
                EmpresaId, CodigoRecepcion, Fecha, RutaId, Chofer, Litros, LitrosDisponibles, CostoLitroUSD,
                Acidez, Alcohol, Rezazurina, Grasa, Solidos, Densidad, Lactosa, Temperatura,
                PuntoCongelacion, Cloruro, Proteina, AguaAdicionada, SolidosTotales,
                EstadoLecheId, Observaciones, UsuarioId, Activo
            )
            OUTPUT INSERTED.Id
            VALUES (
                @EmpresaId, @Codigo, @Fecha, @RutaId, @Chofer, @Litros, @Litros, @CostoLitroUSD,
                @Acidez, @Alcohol, @Rezazurina, @Grasa, @Solidos, @Densidad, @Lactosa, @Temperatura,
                @PuntoCongelacion, @Cloruro, @Proteina, @AguaAdicionada, @SolidosTotales,
                @EstadoLecheId, @Observaciones, @UsuarioId, 1
            )",
            new
            {
                EmpresaId = empresaId,
                Codigo = codigo,
                Fecha = dto.Fecha ?? DateTime.Now,
                dto.RutaId,
                dto.Chofer,
                dto.Litros,
                dto.CostoLitroUSD,
                dto.Acidez,
                dto.Alcohol,
                dto.Rezazurina,
                dto.Grasa,
                dto.Solidos,
                dto.Densidad,
                dto.Lactosa,
                dto.Temperatura,
                dto.PuntoCongelacion,
                dto.Cloruro,
                dto.Proteina,
                dto.AguaAdicionada,
                dto.SolidosTotales,
                EstadoLecheId = estadoLecheId,
                dto.Observaciones,
                UsuarioId = usuarioId
            });

        return (id, codigo, eval);
    }

    // ==================== PRODUCCIÓN & LOTES ====================
    public async Task<List<LoteProduccionDto>> GetLotesAsync(int empresaId)
    {
        using var conn = _db.CreateConnection();
        return (await conn.QueryAsync<LoteProduccionDto>(@"
            SELECT l.Id, l.EmpresaId, l.CodigoLote, l.FechaProduccion, l.FechaVencimiento,
                   l.AnalisisLecheId, a.CodigoRecepcion, r.Nombre AS RutaNombre,
                   l.ProductoId, p.Nombre AS ProductoNombre, p.UnidadMedida, p.PrecioVentaUSD,
                   l.EstadoLecheId, e.Nombre AS EstadoLecheNombre,
                   l.LitrosUsados, l.KgEstimados, l.KgReales, l.RendimientoReal, l.MermaKg, l.Estado,
                   l.CostoLecheUSD, l.CostoInsumosUSD, l.CostoManoObraUSD, l.CostoOtrosUSD,
                   l.CostoTotalUSD, l.CostoPorKgUSD, l.Observaciones, l.FechaAprobacion
            FROM dbo.TB_LOTES_PRODUCCION l
            INNER JOIN dbo.TB_ANALISIS_LECHE a ON a.Id = l.AnalisisLecheId
            INNER JOIN dbo.TB_RUTAS r ON r.Id = a.RutaId
            INNER JOIN dbo.TB_PRODUCTOS p ON p.Id = l.ProductoId
            INNER JOIN dbo.TB_ESTADOS_LECHE e ON e.Id = l.EstadoLecheId
            WHERE l.EmpresaId = @EmpresaId AND l.Activo = 1
            ORDER BY l.FechaProduccion DESC, l.Id DESC", new { EmpresaId = empresaId })).ToList();
    }

    public async Task<(int Id, string CodigoLote)> CrearLoteProduccionAsync(int empresaId, int? usuarioId, LoteCreateDto dto)
    {
        using var conn = _db.CreateConnection();
        conn.Open();
        using var tx = conn.BeginTransaction();

        var analisis = await conn.QueryFirstOrDefaultAsync<dynamic>(
            "SELECT Id, LitrosDisponibles, CostoLitroUSD, EstadoLecheId FROM dbo.TB_ANALISIS_LECHE WHERE Id = @Id AND EmpresaId = @EmpresaId AND Activo = 1",
            new { Id = dto.AnalisisLecheId, EmpresaId = empresaId }, tx);
        if (analisis == null) throw new InvalidOperationException("Análisis de leche no encontrado.");
        if ((decimal)analisis.LitrosDisponibles < dto.LitrosUsados)
            throw new InvalidOperationException($"Litros insuficientes. Disponible: {analisis.LitrosDisponibles} L.");

        var producto = await conn.QueryFirstOrDefaultAsync<dynamic>(
            "SELECT Id, Nombre, LitrosPorUnidadEsperado FROM dbo.TB_PRODUCTOS WHERE Id = @Id AND EmpresaId = @EmpresaId",
            new { Id = dto.ProductoId, EmpresaId = empresaId }, tx);
        if (producto == null) throw new InvalidOperationException("Producto no encontrado.");

        var receta = (await conn.QueryAsync<dynamic>(@"
            SELECT r.InsumoId, r.CantidadPorUnidad, i.CostoUnitarioUSD
            FROM dbo.TB_INSUMOS_POR_PRODUCTO r
            INNER JOIN dbo.TB_INSUMOS i ON i.Id = r.InsumoId
            WHERE r.EmpresaId = @EmpresaId AND r.ProductoId = @ProductoId",
            new { EmpresaId = empresaId, ProductoId = dto.ProductoId }, tx)).ToList();

        decimal litrosPorUnidad = (decimal)producto.LitrosPorUnidadEsperado;
        decimal kgEstimados = Math.Round(dto.LitrosUsados / (litrosPorUnidad > 0 ? litrosPorUnidad : 8.5m), 2);
        decimal costoLeche = Math.Round(dto.LitrosUsados * (decimal)analisis.CostoLitroUSD, 2);

        decimal costoInsumos = 0;
        foreach (var item in receta)
        {
            decimal qty = Math.Round((decimal)item.CantidadPorUnidad * kgEstimados, 3);
            costoInsumos += Math.Round(qty * (decimal)item.CostoUnitarioUSD, 2);
        }

        var calc = RendimientoYCostosCalculator.CalcularLote(
            dto.LitrosUsados, litrosPorUnidad, 0, costoLeche, costoInsumos, dto.CostoManoObraUSD, dto.CostoOtrosUSD);

        var seq = await conn.ExecuteScalarAsync<int>(
            "SELECT COUNT(1) + 1 FROM dbo.TB_LOTES_PRODUCCION WHERE EmpresaId = @EmpresaId", new { EmpresaId = empresaId }, tx);
        var codigoLote = $"LOT-{DateTime.Now:yyyy}-{seq:0000}";

        var loteId = await conn.ExecuteScalarAsync<int>(@"
            INSERT INTO dbo.TB_LOTES_PRODUCCION (
                EmpresaId, CodigoLote, FechaProduccion, FechaVencimiento, AnalisisLecheId, ProductoId, EstadoLecheId,
                LitrosUsados, KgEstimados, KgReales, RendimientoReal, MermaKg, Estado,
                CostoLecheUSD, CostoInsumosUSD, CostoManoObraUSD, CostoOtrosUSD, CostoTotalUSD, CostoPorKgUSD,
                Observaciones, UsuarioCreacionId, Activo
            )
            OUTPUT INSERTED.Id
            VALUES (
                @EmpresaId, @CodigoLote, @FechaProduccion, @FechaVencimiento, @AnalisisLecheId, @ProductoId, @EstadoLecheId,
                @LitrosUsados, @KgEstimados, 0, 0, 0, 'PENDIENTE_APROBACION',
                @CostoLecheUSD, @CostoInsumosUSD, @CostoManoObraUSD, @CostoOtrosUSD, @CostoTotalUSD, @CostoPorKgUSD,
                @Observaciones, @UsuarioId, 1
            )",
            new
            {
                EmpresaId = empresaId,
                CodigoLote = codigoLote,
                FechaProduccion = dto.FechaProduccion ?? DateTime.Now,
                FechaVencimiento = dto.FechaVencimiento ?? DateTime.Now.AddDays(30),
                dto.AnalisisLecheId,
                dto.ProductoId,
                EstadoLecheId = (int)analisis.EstadoLecheId,
                dto.LitrosUsados,
                calc.KgEstimados,
                CostoLecheUSD = costoLeche,
                CostoInsumosUSD = costoInsumos,
                dto.CostoManoObraUSD,
                dto.CostoOtrosUSD,
                calc.CostoTotalUSD,
                calc.CostoPorKgUSD,
                dto.Observaciones,
                UsuarioId = usuarioId
            }, tx);

        // Descontar litros del análisis de leche
        await conn.ExecuteAsync(
            "UPDATE dbo.TB_ANALISIS_LECHE SET LitrosDisponibles = LitrosDisponibles - @Litros WHERE Id = @Id",
            new { Litros = dto.LitrosUsados, Id = dto.AnalisisLecheId }, tx);

        // Descontar insumos según receta y registrar en Kardex
        foreach (var item in receta)
        {
            decimal qty = Math.Round((decimal)item.CantidadPorUnidad * kgEstimados, 3);
            if (qty <= 0) continue;
            await conn.ExecuteAsync(
                "UPDATE dbo.TB_INSUMOS SET StockActual = StockActual - @Qty WHERE Id = @Id",
                new { Qty = qty, Id = (int)item.InsumoId }, tx);

            await conn.ExecuteAsync(@"
                INSERT INTO dbo.TB_HISTORIAL_INSUMOS (EmpresaId, InsumoId, LoteId, TipoMovimiento, Cantidad, CostoUnitarioUSD, CostoTotalUSD, Observaciones, UsuarioId)
                VALUES (@EmpresaId, @InsumoId, @LoteId, 'CONSUMO_LOTE', @NegQty, @CostoUnit, @CostoTotal, @Obs, @UsuarioId)",
                new
                {
                    EmpresaId = empresaId,
                    InsumoId = (int)item.InsumoId,
                    LoteId = loteId,
                    NegQty = -qty,
                    CostoUnit = (decimal)item.CostoUnitarioUSD,
                    CostoTotal = Math.Round(qty * (decimal)item.CostoUnitarioUSD, 2),
                    Obs = $"Consumo automático lote {codigoLote}",
                    UsuarioId = usuarioId
                }, tx);
        }

        // Crear registro pendiente en TB_INVENTARIO_PRODUCTO (como CAMPO_VERDE)
        await conn.ExecuteAsync(@"
            INSERT INTO dbo.TB_INVENTARIO_PRODUCTO (
                EmpresaId, LoteId, ProductoId, EstadoLecheId, CantidadEstimada, CantidadReal, StockDisponible,
                Aprobado, Contabilizado, UsuarioCreacionId, Activo
            ) VALUES (
                @EmpresaId, @LoteId, @ProductoId, @EstadoLecheId, @KgEstimados, 0, 0,
                0, 0, @UsuarioId, 1
            )",
            new
            {
                EmpresaId = empresaId,
                LoteId = loteId,
                dto.ProductoId,
                EstadoLecheId = (int)analisis.EstadoLecheId,
                calc.KgEstimados,
                UsuarioId = usuarioId
            }, tx);

        tx.Commit();
        return (loteId, codigoLote);
    }

    public async Task AprobarLoteAsync(int empresaId, int? usuarioId, int loteId, LoteAprobarDto dto)
    {
        if (dto.KgReales <= 0) throw new InvalidOperationException("La cantidad real producida debe ser mayor a 0.");
        using var conn = _db.CreateConnection();
        conn.Open();
        using var tx = conn.BeginTransaction();

        var lote = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT l.Id, l.LitrosUsados, l.CostoLecheUSD, l.CostoInsumosUSD, l.CostoManoObraUSD, l.CostoOtrosUSD,
                   p.LitrosPorUnidadEsperado
            FROM dbo.TB_LOTES_PRODUCCION l
            INNER JOIN dbo.TB_PRODUCTOS p ON p.Id = l.ProductoId
            WHERE l.Id = @Id AND l.EmpresaId = @EmpresaId", new { Id = loteId, EmpresaId = empresaId }, tx);
        if (lote == null) throw new InvalidOperationException("Lote no encontrado.");

        var calc = RendimientoYCostosCalculator.CalcularLote(
            (decimal)lote.LitrosUsados, (decimal)lote.LitrosPorUnidadEsperado, dto.KgReales,
            (decimal)lote.CostoLecheUSD, (decimal)lote.CostoInsumosUSD, (decimal)lote.CostoManoObraUSD, (decimal)lote.CostoOtrosUSD);

        await conn.ExecuteAsync(@"
            UPDATE dbo.TB_LOTES_PRODUCCION
            SET KgReales = @KgReales, RendimientoReal = @RendimientoReal, MermaKg = @MermaKg,
                CostoTotalUSD = @CostoTotalUSD, CostoPorKgUSD = @CostoPorKgUSD,
                Estado = 'APROBADO', UsuarioAprobacionId = @UsuarioId, FechaAprobacion = SYSDATETIME(),
                Observaciones = COALESCE(@Obs, Observaciones)
            WHERE Id = @Id",
            new
            {
                Id = loteId, dto.KgReales, calc.RendimientoReal, calc.MermaKg,
                calc.CostoTotalUSD, calc.CostoPorKgUSD, UsuarioId = usuarioId, Obs = dto.Observaciones
            }, tx);

        await conn.ExecuteAsync(@"
            UPDATE dbo.TB_INVENTARIO_PRODUCTO
            SET CantidadReal = @KgReales, StockDisponible = @KgReales, Aprobado = 1, Contabilizado = 1,
                UsuarioAprobacionId = @UsuarioId, FechaAprobacion = SYSDATETIME()
            WHERE LoteId = @LoteId AND EmpresaId = @EmpresaId",
            new { LoteId = loteId, EmpresaId = empresaId, dto.KgReales, UsuarioId = usuarioId }, tx);

        tx.Commit();
    }

    // ==================== INVENTARIO & KARDEX ====================
    public async Task<List<InventarioProductoDto>> GetInventarioAsync(int empresaId)
    {
        using var conn = _db.CreateConnection();
        return (await conn.QueryAsync<InventarioProductoDto>(@"
            SELECT i.Id, i.LoteId, l.CodigoLote, l.FechaProduccion, l.FechaVencimiento,
                   i.ProductoId, p.Codigo AS ProductoCodigo, p.Nombre AS ProductoNombre, p.UnidadMedida, p.PrecioVentaUSD,
                   e.Nombre AS EstadoLecheNombre, i.CantidadEstimada, i.CantidadReal, i.StockDisponible,
                   l.CostoPorKgUSD, i.Aprobado, i.Contabilizado, i.FechaCreacion, i.FechaAprobacion
            FROM dbo.TB_INVENTARIO_PRODUCTO i
            INNER JOIN dbo.TB_LOTES_PRODUCCION l ON l.Id = i.LoteId
            INNER JOIN dbo.TB_PRODUCTOS p ON p.Id = i.ProductoId
            INNER JOIN dbo.TB_ESTADOS_LECHE e ON e.Id = i.EstadoLecheId
            WHERE i.EmpresaId = @EmpresaId AND i.Activo = 1
            ORDER BY i.Aprobado ASC, i.FechaCreacion DESC", new { EmpresaId = empresaId })).ToList();
    }

    public async Task<List<HistorialInsumoDto>> GetHistorialInsumosAsync(int empresaId)
    {
        using var conn = _db.CreateConnection();
        return (await conn.QueryAsync<HistorialInsumoDto>(@"
            SELECT TOP 150 h.Id, h.InsumoId, i.Nombre AS InsumoNombre, i.UnidadMedida,
                   h.LoteId, l.CodigoLote, h.TipoMovimiento, h.Cantidad,
                   h.CostoUnitarioUSD, h.CostoTotalUSD, h.Observaciones, h.Fecha
            FROM dbo.TB_HISTORIAL_INSUMOS h
            INNER JOIN dbo.TB_INSUMOS i ON i.Id = h.InsumoId
            LEFT JOIN dbo.TB_LOTES_PRODUCCION l ON l.Id = h.LoteId
            WHERE h.EmpresaId = @EmpresaId
            ORDER BY h.Fecha DESC, h.Id DESC", new { EmpresaId = empresaId })).ToList();
    }

    // ==================== VENTAS & DESPACHOS ====================
    public async Task<List<VentaDto>> GetVentasAsync(int empresaId)
    {
        using var conn = _db.CreateConnection();
        var cabeceras = (await conn.QueryAsync<dynamic>(@"
            SELECT v.Id, v.EmpresaId, v.NumeroFactura, v.Fecha, v.ClienteId, c.Nombre AS ClienteNombre,
                   v.Estado, v.TotalKg, v.TotalUSD, v.TotalCostoUSD, v.MargenBrutoUSD, v.Observaciones
            FROM dbo.TB_VENTAS_DESPACHOS v
            INNER JOIN dbo.TB_CLIENTES c ON c.Id = v.ClienteId
            WHERE v.EmpresaId = @EmpresaId AND v.Activo = 1
            ORDER BY v.Fecha DESC, v.Id DESC", new { EmpresaId = empresaId })).ToList();

        var detalles = (await conn.QueryAsync<VentaDetalleDto>(@"
            SELECT d.Id, d.VentaId, d.ProductoId, p.Nombre AS ProductoNombre,
                   d.LoteId, l.CodigoLote, d.CantidadKg, d.PrecioUnitarioUSD, d.SubtotalUSD, d.CostoUnitarioUSD
            FROM dbo.TB_VENTAS_DETALLE d
            INNER JOIN dbo.TB_VENTAS_DESPACHOS v ON v.Id = d.VentaId
            INNER JOIN dbo.TB_PRODUCTOS p ON p.Id = d.ProductoId
            LEFT JOIN dbo.TB_LOTES_PRODUCCION l ON l.Id = d.LoteId
            WHERE v.EmpresaId = @EmpresaId", new { EmpresaId = empresaId })).ToList();

        return cabeceras.Select(c => new VentaDto(
            (int)c.Id, (int)c.EmpresaId, (string)c.NumeroFactura, (DateTime)c.Fecha,
            (int)c.ClienteId, (string)c.ClienteNombre, (string)c.Estado,
            (decimal)c.TotalKg, (decimal)c.TotalUSD, (decimal)c.TotalCostoUSD, (decimal)c.MargenBrutoUSD,
            (string?)c.Observaciones,
            detalles.Where(d => d.VentaId == (int)c.Id).ToList()
        )).ToList();
    }

    public async Task<(int Id, string NumeroFactura)> CrearVentaAsync(int empresaId, int? usuarioId, VentaCreateDto dto)
    {
        if (dto.Items == null || dto.Items.Count == 0)
            throw new InvalidOperationException("Debe agregar al menos un producto a la venta.");

        using var conn = _db.CreateConnection();
        conn.Open();
        using var tx = conn.BeginTransaction();

        var seq = await conn.ExecuteScalarAsync<int>(
            "SELECT COUNT(1) + 1 FROM dbo.TB_VENTAS_DESPACHOS WHERE EmpresaId = @EmpresaId", new { EmpresaId = empresaId }, tx);
        var numFactura = $"FAC-{DateTime.Now:yyyy}-{seq:0000}";

        decimal totalKg = 0, totalUsd = 0, totalCosto = 0;
        var detallesCalculados = new List<(int ProductoId, int? LoteId, decimal CantidadKg, decimal Precio, decimal Subtotal, decimal CostoUnit)>();

        foreach (var item in dto.Items)
        {
            decimal costoUnit = 0;
            if (item.LoteId.HasValue && item.LoteId.Value > 0)
            {
                var inv = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                    SELECT i.Id, i.StockDisponible, l.CostoPorKgUSD
                    FROM dbo.TB_INVENTARIO_PRODUCTO i
                    INNER JOIN dbo.TB_LOTES_PRODUCCION l ON l.Id = i.LoteId
                    WHERE i.LoteId = @LoteId AND i.EmpresaId = @EmpresaId AND i.Aprobado = 1",
                    new { LoteId = item.LoteId.Value, EmpresaId = empresaId }, tx);

                if (inv == null) throw new InvalidOperationException("El lote seleccionado no está aprobado en inventario.");
                if ((decimal)inv.StockDisponible < item.CantidadKg)
                    throw new InvalidOperationException($"Stock insuficiente en el lote. Disponible: {inv.StockDisponible} Kg.");

                costoUnit = (decimal)inv.CostoPorKgUSD;
                await conn.ExecuteAsync(
                    "UPDATE dbo.TB_INVENTARIO_PRODUCTO SET StockDisponible = StockDisponible - @Qty WHERE Id = @Id",
                    new { Qty = item.CantidadKg, Id = (int)inv.Id }, tx);
            }

            var subtotal = Math.Round(item.CantidadKg * item.PrecioUnitarioUSD, 2);
            totalKg += item.CantidadKg;
            totalUsd += subtotal;
            totalCosto += Math.Round(item.CantidadKg * costoUnit, 2);
            detallesCalculados.Add((item.ProductoId, item.LoteId, item.CantidadKg, item.PrecioUnitarioUSD, subtotal, costoUnit));
        }

        var margen = Math.Round(totalUsd - totalCosto, 2);
        var ventaId = await conn.ExecuteScalarAsync<int>(@"
            INSERT INTO dbo.TB_VENTAS_DESPACHOS (
                EmpresaId, NumeroFactura, Fecha, ClienteId, Estado, TotalKg, TotalUSD, TotalCostoUSD, MargenBrutoUSD, Observaciones, UsuarioId, Activo
            )
            OUTPUT INSERTED.Id
            VALUES (
                @EmpresaId, @NumFactura, @Fecha, @ClienteId, @Estado, @TotalKg, @TotalUSD, @TotalCostoUSD, @Margen, @Observaciones, @UsuarioId, 1
            )",
            new
            {
                EmpresaId = empresaId,
                NumFactura = numFactura,
                Fecha = dto.Fecha ?? DateTime.Now,
                dto.ClienteId,
                Estado = string.IsNullOrWhiteSpace(dto.Estado) ? "DESPACHADO" : dto.Estado,
                TotalKg = totalKg,
                TotalUSD = totalUsd,
                TotalCostoUSD = totalCosto,
                Margen = margen,
                dto.Observaciones,
                UsuarioId = usuarioId
            }, tx);

        foreach (var d in detallesCalculados)
        {
            await conn.ExecuteAsync(@"
                INSERT INTO dbo.TB_VENTAS_DETALLE (VentaId, ProductoId, LoteId, CantidadKg, PrecioUnitarioUSD, SubtotalUSD, CostoUnitarioUSD)
                VALUES (@VentaId, @ProductoId, @LoteId, @CantidadKg, @Precio, @Subtotal, @CostoUnit)",
                new { VentaId = ventaId, d.ProductoId, d.LoteId, d.CantidadKg, d.Precio, d.Subtotal, d.CostoUnit }, tx);
        }

        tx.Commit();
        return (ventaId, numFactura);
    }

    public async Task ActualizarEstadoVentaAsync(int empresaId, int ventaId, string estado)
    {
        using var conn = _db.CreateConnection();
        await conn.ExecuteAsync(
            "UPDATE dbo.TB_VENTAS_DESPACHOS SET Estado = @Estado WHERE Id = @Id AND EmpresaId = @EmpresaId",
            new { Id = ventaId, EmpresaId = empresaId, Estado = estado });
    }

    // ==================== COSTOS & RENTABILIDAD ====================
    public async Task<List<RentabilidadLoteDto>> GetRentabilidadLotesAsync(int empresaId)
    {
        using var conn = _db.CreateConnection();
        return (await conn.QueryAsync<RentabilidadLoteDto>(@"
            SELECT l.Id AS LoteId, l.CodigoLote, l.FechaProduccion, p.Nombre AS ProductoNombre,
                   l.LitrosUsados,
                   CASE WHEN l.KgReales > 0 THEN l.KgReales ELSE l.KgEstimados END AS KgReales,
                   l.RendimientoReal,
                   l.CostoLecheUSD, l.CostoInsumosUSD, l.CostoManoObraUSD, l.CostoOtrosUSD,
                   l.CostoTotalUSD, l.CostoPorKgUSD, p.PrecioVentaUSD,
                   CAST((CASE WHEN l.KgReales > 0 THEN l.KgReales ELSE l.KgEstimados END) * p.PrecioVentaUSD AS DECIMAL(12,2)) AS IngresoPotencialUSD,
                   CAST(((CASE WHEN l.KgReales > 0 THEN l.KgReales ELSE l.KgEstimados END) * p.PrecioVentaUSD) - l.CostoTotalUSD AS DECIMAL(12,2)) AS MargenEstimadoUSD,
                   CASE WHEN ((CASE WHEN l.KgReales > 0 THEN l.KgReales ELSE l.KgEstimados END) * p.PrecioVentaUSD) > 0
                        THEN CAST(((((CASE WHEN l.KgReales > 0 THEN l.KgReales ELSE l.KgEstimados END) * p.PrecioVentaUSD) - l.CostoTotalUSD) / ((CASE WHEN l.KgReales > 0 THEN l.KgReales ELSE l.KgEstimados END) * p.PrecioVentaUSD)) * 100 AS DECIMAL(8,2))
                        ELSE 0 END AS MargenPorcentaje
            FROM dbo.TB_LOTES_PRODUCCION l
            INNER JOIN dbo.TB_PRODUCTOS p ON p.Id = l.ProductoId
            WHERE l.EmpresaId = @EmpresaId AND l.Activo = 1
            ORDER BY l.FechaProduccion DESC", new { EmpresaId = empresaId })).ToList();
    }

    // ==================== DASHBOARD ====================
    public async Task<DashboardResumenDto> GetDashboardResumenAsync(int empresaId)
    {
        using var conn = _db.CreateConnection();
        var leche = await conn.QueryFirstAsync<dynamic>(@"
            SELECT
                ISNULL(SUM(a.Litros), 0) AS LitrosMes,
                ISNULL(SUM(a.LitrosDisponibles), 0) AS LitrosDisp,
                ISNULL(SUM(CASE WHEN e.Codigo = 'OPTIMA' THEN a.Litros ELSE 0 END), 0) AS LitrosOptima,
                ISNULL(SUM(CASE WHEN e.Codigo <> 'OPTIMA' THEN a.Litros ELSE 0 END), 0) AS LitrosNoOptima
            FROM dbo.TB_ANALISIS_LECHE a
            INNER JOIN dbo.TB_ESTADOS_LECHE e ON e.Id = a.EstadoLecheId
            WHERE a.EmpresaId = @EmpresaId AND a.Activo = 1 AND a.Fecha >= DATEADD(DAY, -30, SYSDATETIME())",
            new { EmpresaId = empresaId });

        var prod = await conn.QueryFirstAsync<dynamic>(@"
            SELECT
                ISNULL(SUM(CASE WHEN KgReales > 0 THEN KgReales ELSE KgEstimados END), 0) AS KgProd,
                ISNULL(SUM(LitrosUsados), 0) AS LitrosUsados,
                ISNULL(SUM(CostoTotalUSD), 0) AS CostoProd,
                SUM(CASE WHEN Estado = 'PENDIENTE_APROBACION' THEN 1 ELSE 0 END) AS Pendientes
            FROM dbo.TB_LOTES_PRODUCCION
            WHERE EmpresaId = @EmpresaId AND Activo = 1 AND FechaProduccion >= DATEADD(DAY, -30, SYSDATETIME())",
            new { EmpresaId = empresaId });

        var stockTerminado = await conn.ExecuteScalarAsync<decimal>(@"
            SELECT ISNULL(SUM(StockDisponible), 0)
            FROM dbo.TB_INVENTARIO_PRODUCTO
            WHERE EmpresaId = @EmpresaId AND Aprobado = 1 AND Activo = 1", new { EmpresaId = empresaId });

        var insumosBajos = (await conn.QueryAsync<InsumoDto>(@"
            SELECT Id, EmpresaId, Codigo, Nombre, UnidadMedida, StockActual, StockMinimo, CostoUnitarioUSD, Activo
            FROM dbo.TB_INSUMOS
            WHERE EmpresaId = @EmpresaId AND Activo = 1 AND StockActual <= StockMinimo", new { EmpresaId = empresaId })).ToList();

        var ventas = await conn.QueryFirstAsync<dynamic>(@"
            SELECT ISNULL(SUM(TotalUSD), 0) AS TotalVentas, ISNULL(SUM(MargenBrutoUSD), 0) AS Margen
            FROM dbo.TB_VENTAS_DESPACHOS
            WHERE EmpresaId = @EmpresaId AND Activo = 1 AND Estado <> 'ANULADO' AND Fecha >= DATEADD(DAY, -30, SYSDATETIME())",
            new { EmpresaId = empresaId });

        var serieProd = (await conn.QueryAsync<DashboardSerieProductoDto>(@"
            SELECT p.Nombre AS Producto,
                   ISNULL(SUM(CASE WHEN l.KgReales > 0 THEN l.KgReales ELSE l.KgEstimados END), 0) AS KgProducidos,
                   ISNULL(SUM(l.LitrosUsados), 0) AS LitrosUsados,
                   CASE WHEN SUM(CASE WHEN l.KgReales > 0 THEN l.KgReales ELSE l.KgEstimados END) > 0
                        THEN CAST(SUM(l.LitrosUsados) / SUM(CASE WHEN l.KgReales > 0 THEN l.KgReales ELSE l.KgEstimados END) AS DECIMAL(10,2))
                        ELSE 0 END AS Rendimiento
            FROM dbo.TB_LOTES_PRODUCCION l
            INNER JOIN dbo.TB_PRODUCTOS p ON p.Id = l.ProductoId
            WHERE l.EmpresaId = @EmpresaId AND l.Activo = 1
            GROUP BY p.Nombre
            ORDER BY KgProducidos DESC", new { EmpresaId = empresaId })).ToList();

        var alertas = new List<DashboardAlertaDto>();
        if ((int)prod.Pendientes > 0)
            alertas.Add(new DashboardAlertaDto("warning", "Lotes pendientes de aprobación", $"{prod.Pendientes} lote(s) esperan confirmación de peso real en cava."));
        foreach (var ins in insumosBajos)
            alertas.Add(new DashboardAlertaDto("danger", $"Stock bajo: {ins.Nombre}", $"Disponible: {ins.StockActual} {ins.UnidadMedida} (mínimo {ins.StockMinimo})."));

        decimal kgProd = (decimal)prod.KgProd;
        decimal litrosUsados = (decimal)prod.LitrosUsados;
        decimal rendProm = kgProd > 0 ? Math.Round(litrosUsados / kgProd, 2) : 0;

        return new DashboardResumenDto(
            (decimal)leche.LitrosMes,
            (decimal)leche.LitrosDisp,
            (decimal)leche.LitrosOptima,
            (decimal)leche.LitrosNoOptima,
            kgProd,
            rendProm,
            stockTerminado,
            (int)prod.Pendientes,
            insumosBajos.Count,
            (decimal)ventas.TotalVentas,
            (decimal)prod.CostoProd,
            (decimal)ventas.Margen,
            serieProd,
            alertas
        );
    }
}
