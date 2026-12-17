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
public class SeguridadController : ControllerBase
{
    private readonly AuthYSeguridadRepository _repo;
    private readonly ITenantContext _tenant;

    public SeguridadController(AuthYSeguridadRepository repo, ITenantContext tenant)
    {
        _repo = repo;
        _tenant = tenant;
    }

    [HttpGet("usuarios")]
    [RequirePermission("SEGURIDAD.VER")]
    public async Task<IActionResult> GetUsuarios()
        => Ok(await _repo.GetUsuariosAsync(_tenant.EmpresaId, _tenant.EsSuperAdmin));

    [HttpPost("usuarios")]
    [RequirePermission("SEGURIDAD.EDITAR")]
    public async Task<IActionResult> CreateUsuario([FromBody] UsuarioCreateDto dto)
    {
        var empId = _tenant.EsSuperAdmin && dto.EmpresaId > 0 ? dto.EmpresaId : _tenant.EmpresaId;
        var cleanDto = dto with { EmpresaId = empId, EsSuperAdmin = _tenant.EsSuperAdmin && dto.EsSuperAdmin };
        var id = await _repo.CrearUsuarioAsync(cleanDto);
        return Ok(new { id });
    }

    [HttpPut("usuarios/{id:int}")]
    [RequirePermission("SEGURIDAD.EDITAR")]
    public async Task<IActionResult> UpdateUsuario(int id, [FromBody] UsuarioUpdateDto dto)
    {
        await _repo.ActualizarUsuarioAsync(id, dto);
        return Ok(new { message = "Usuario actualizado." });
    }

    [HttpGet("permisos/matriz")]
    [RequirePermission("SEGURIDAD.VER")]
    public async Task<IActionResult> GetMatriz()
    {
        var (roles, permisos) = await _repo.GetMatrizPermisosAsync(_tenant.EmpresaId);
        return Ok(new { roles, permisos });
    }

    [HttpPost("permisos/toggle")]
    [RequirePermission("SEGURIDAD.EDITAR")]
    public async Task<IActionResult> TogglePermiso([FromBody] TogglePermisoDto dto)
    {
        await _repo.TogglePermisoAsync(_tenant.EmpresaId, dto);
        return Ok(new { message = "Permiso actualizado." });
    }

    [HttpGet("empresas")]
    [RequirePermission("SEGURIDAD.VER")]
    public async Task<IActionResult> GetEmpresas()
    {
        var all = await _repo.GetAllEmpresasAsync();
        return Ok(_tenant.EsSuperAdmin ? all : all.Where(e => e.Id == _tenant.EmpresaId).ToList());
    }

    [HttpPost("empresas")]
    [RequirePermission("SEGURIDAD.EDITAR")]
    public async Task<IActionResult> CreateEmpresa([FromBody] EmpresaCreateDto dto)
    {
        if (!_tenant.EsSuperAdmin) return Forbid();
        var id = await _repo.CrearEmpresaAsync(dto);
        return Ok(new { id });
    }
}
