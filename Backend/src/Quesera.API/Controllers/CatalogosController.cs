using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Quesera.API.Security;
using Quesera.Core.DTOs;
using Quesera.Core.Interfaces;
using Quesera.Infrastructure.Repositories;

namespace Quesera.API.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class CatalogosController : ControllerBase
{
    private readonly CatalogosRepository _repo;
    private readonly ITenantContext _tenant;

    public CatalogosController(CatalogosRepository repo, ITenantContext tenant)
    {
        _repo = repo;
        _tenant = tenant;
    }

    [HttpGet("estados-leche")]
    public async Task<IActionResult> GetEstadosLeche() => Ok(await _repo.GetEstadosLecheAsync());

    // RUTAS
    [HttpGet("rutas")]
    [RequirePermission("CATALOGOS.VER")]
    public async Task<IActionResult> GetRutas() => Ok(await _repo.GetRutasAsync(_tenant.EmpresaId));

    [HttpPost("rutas")]
    [RequirePermission("CATALOGOS.EDITAR")]
    public async Task<IActionResult> CreateRuta([FromBody] RutaSaveDto dto)
        => Ok(new { id = await _repo.SaveRutaAsync(_tenant.EmpresaId, null, dto) });

    [HttpPut("rutas/{id:int}")]
    [RequirePermission("CATALOGOS.EDITAR")]
    public async Task<IActionResult> UpdateRuta(int id, [FromBody] RutaSaveDto dto)
        => Ok(new { id = await _repo.SaveRutaAsync(_tenant.EmpresaId, id, dto) });

    // PRODUCTOS
    [HttpGet("productos")]
    [RequirePermission("CATALOGOS.VER")]
    public async Task<IActionResult> GetProductos() => Ok(await _repo.GetProductosAsync(_tenant.EmpresaId));

    [HttpPost("productos")]
    [RequirePermission("CATALOGOS.EDITAR")]
    public async Task<IActionResult> CreateProducto([FromBody] ProductoSaveDto dto)
        => Ok(new { id = await _repo.SaveProductoAsync(_tenant.EmpresaId, null, dto) });

    [HttpPut("productos/{id:int}")]
    [RequirePermission("CATALOGOS.EDITAR")]
    public async Task<IActionResult> UpdateProducto(int id, [FromBody] ProductoSaveDto dto)
        => Ok(new { id = await _repo.SaveProductoAsync(_tenant.EmpresaId, id, dto) });

    // INSUMOS
    [HttpGet("insumos")]
    [RequirePermission("CATALOGOS.VER")]
    public async Task<IActionResult> GetInsumos() => Ok(await _repo.GetInsumosAsync(_tenant.EmpresaId));

    [HttpPost("insumos")]
    [RequirePermission("CATALOGOS.EDITAR")]
    public async Task<IActionResult> CreateInsumo([FromBody] InsumoSaveDto dto)
        => Ok(new { id = await _repo.SaveInsumoAsync(_tenant.EmpresaId, null, dto) });

    [HttpPut("insumos/{id:int}")]
    [RequirePermission("CATALOGOS.EDITAR")]
    public async Task<IActionResult> UpdateInsumo(int id, [FromBody] InsumoSaveDto dto)
        => Ok(new { id = await _repo.SaveInsumoAsync(_tenant.EmpresaId, id, dto) });

    [HttpPost("insumos/movimiento")]
    [RequirePermission("INVENTARIO.EDITAR")]
    public async Task<IActionResult> RegistrarMovimientoInsumo([FromBody] MovimientoInsumoDto dto)
    {
        await _repo.RegistrarMovimientoInsumoAsync(_tenant.EmpresaId, _tenant.UsuarioId, dto);
        return Ok(new { message = "Movimiento registrado." });
    }

    // RECETAS
    [HttpGet("productos/{productoId:int}/receta")]
    [RequirePermission("CATALOGOS.VER")]
    public async Task<IActionResult> GetReceta(int productoId)
        => Ok(await _repo.GetRecetaProductoAsync(_tenant.EmpresaId, productoId));

    [HttpPost("recetas")]
    [RequirePermission("CATALOGOS.EDITAR")]
    public async Task<IActionResult> SaveReceta([FromBody] RecetaSaveDto dto)
    {
        await _repo.SaveRecetaItemAsync(_tenant.EmpresaId, dto);
        return Ok(new { message = "Insumo guardado en receta." });
    }

    [HttpDelete("recetas/{id:int}")]
    [RequirePermission("CATALOGOS.EDITAR")]
    public async Task<IActionResult> DeleteReceta(int id)
    {
        await _repo.DeleteRecetaItemAsync(_tenant.EmpresaId, id);
        return Ok(new { message = "Insumo eliminado de la receta." });
    }

    // PARÁMETROS DE LECHE
    [HttpGet("parametros-leche")]
    [RequirePermission("PARAMETROS.VER")]
    public async Task<IActionResult> GetParametros()
        => Ok(await _repo.GetParametroPrincipalAsync(_tenant.EmpresaId));

    [HttpPut("parametros-leche")]
    [RequirePermission("PARAMETROS.EDITAR")]
    public async Task<IActionResult> SaveParametros([FromBody] ParametroLecheDto dto)
    {
        await _repo.SaveParametroLecheAsync(_tenant.EmpresaId, _tenant.UsuarioId, dto);
        return Ok(new { message = "Parámetros de calidad actualizados." });
    }

    // CLIENTES
    [HttpGet("clientes")]
    [RequirePermission("CATALOGOS.VER")]
    public async Task<IActionResult> GetClientes() => Ok(await _repo.GetClientesAsync(_tenant.EmpresaId));

    [HttpPost("clientes")]
    [RequirePermission("CATALOGOS.EDITAR")]
    public async Task<IActionResult> CreateCliente([FromBody] ClienteSaveDto dto)
        => Ok(new { id = await _repo.SaveClienteAsync(_tenant.EmpresaId, null, dto) });

    [HttpPut("clientes/{id:int}")]
    [RequirePermission("CATALOGOS.EDITAR")]
    public async Task<IActionResult> UpdateCliente(int id, [FromBody] ClienteSaveDto dto)
        => Ok(new { id = await _repo.SaveClienteAsync(_tenant.EmpresaId, id, dto) });
}
