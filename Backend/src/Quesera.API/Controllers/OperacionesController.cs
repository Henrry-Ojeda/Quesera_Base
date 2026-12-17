using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Quesera.API.Security;
using Quesera.Core.DTOs;
using Quesera.Core.Interfaces;
using Quesera.Infrastructure.Repositories;

namespace Quesera.API.Controllers;

[ApiController]
[Authorize]
[Route("api")]
public class OperacionesController : ControllerBase
{
    private readonly OperacionesRepository _repo;
    private readonly ITenantContext _tenant;

    public OperacionesController(OperacionesRepository repo, ITenantContext tenant)
    {
        _repo = repo;
        _tenant = tenant;
    }

    [HttpGet("dashboard/resumen")]
    [RequirePermission("DASHBOARD.VER")]
    public async Task<IActionResult> GetDashboard()
        => Ok(await _repo.GetDashboardResumenAsync(_tenant.EmpresaId));

    // ANÁLISIS DE LECHE
    [HttpGet("analisis-leche")]
    [RequirePermission("ANALISIS.VER")]
    public async Task<IActionResult> GetAnalisis([FromQuery] bool soloDisponibles = false)
        => Ok(await _repo.GetAnalisisLecheAsync(_tenant.EmpresaId, soloDisponibles));

    [HttpPost("analisis-leche")]
    [RequirePermission("ANALISIS.CREAR")]
    public async Task<IActionResult> CreateAnalisis([FromBody] AnalisisLecheCreateDto dto)
    {
        var (id, codigo, eval) = await _repo.CrearAnalisisLecheAsync(_tenant.EmpresaId, _tenant.UsuarioId, dto);
        return Ok(new { id, codigoRecepcion = codigo, estadoSugerido = eval.EstadoCodigo, alertas = eval.AlertasFueraDeRango });
    }

    // PRODUCCIÓN & LOTES
    [HttpGet("produccion/lotes")]
    [RequirePermission("PRODUCCION.VER")]
    public async Task<IActionResult> GetLotes()
        => Ok(await _repo.GetLotesAsync(_tenant.EmpresaId));

    [HttpPost("produccion/lotes")]
    [RequirePermission("PRODUCCION.CREAR")]
    public async Task<IActionResult> CreateLote([FromBody] LoteCreateDto dto)
    {
        var (id, codigo) = await _repo.CrearLoteProduccionAsync(_tenant.EmpresaId, _tenant.UsuarioId, dto);
        return Ok(new { id, codigoLote = codigo });
    }

    [HttpPost("produccion/lotes/{id:int}/aprobar")]
    [RequirePermission("PRODUCCION.APROBAR")]
    public async Task<IActionResult> AprobarLote(int id, [FromBody] LoteAprobarDto dto)
    {
        await _repo.AprobarLoteAsync(_tenant.EmpresaId, _tenant.UsuarioId, id, dto);
        return Ok(new { message = "Lote aprobado y contabilizado en inventario." });
    }

    // INVENTARIO
    [HttpGet("inventario")]
    [RequirePermission("INVENTARIO.VER")]
    public async Task<IActionResult> GetInventario()
        => Ok(await _repo.GetInventarioAsync(_tenant.EmpresaId));

    [HttpGet("inventario/kardex-insumos")]
    [RequirePermission("INVENTARIO.VER")]
    public async Task<IActionResult> GetKardexInsumos()
        => Ok(await _repo.GetHistorialInsumosAsync(_tenant.EmpresaId));

    // VENTAS & DESPACHOS
    [HttpGet("ventas")]
    [RequirePermission("VENTAS.VER")]
    public async Task<IActionResult> GetVentas()
        => Ok(await _repo.GetVentasAsync(_tenant.EmpresaId));

    [HttpPost("ventas")]
    [RequirePermission("VENTAS.CREAR")]
    public async Task<IActionResult> CreateVenta([FromBody] VentaCreateDto dto)
    {
        var (id, factura) = await _repo.CrearVentaAsync(_tenant.EmpresaId, _tenant.UsuarioId, dto);
        return Ok(new { id, numeroFactura = factura });
    }

    [HttpPatch("ventas/{id:int}/estado")]
    [RequirePermission("VENTAS.CREAR")]
    public async Task<IActionResult> UpdateEstadoVenta(int id, [FromBody] VentaEstadoDto dto)
    {
        await _repo.ActualizarEstadoVentaAsync(_tenant.EmpresaId, id, dto.Estado);
        return Ok(new { message = "Estado de venta actualizado." });
    }

    // COSTOS & RENTABILIDAD
    [HttpGet("costos/rentabilidad")]
    [RequirePermission("COSTOS.VER")]
    public async Task<IActionResult> GetRentabilidad()
        => Ok(await _repo.GetRentabilidadLotesAsync(_tenant.EmpresaId));
}
